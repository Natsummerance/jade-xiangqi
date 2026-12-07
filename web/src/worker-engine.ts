import engineUrl from "./standalone-engine.wasm?url";

type Engine = {
  memory: WebAssembly.Memory;
  reserve: (length: number) => number;
  dispatch: () => number;
  response: () => number;
};
type Call = {
  id: number;
  saveKey: string | null;
  request: Record<string, unknown>;
};
type Result = { data?: unknown; error?: string; checkpoint?: unknown };
const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function wasm() {
  const resource = await fetch(engineUrl);
  if (!resource.ok) throw new Error("Game engine unavailable");
  let api: Engine;
  const { instance } = await WebAssembly.instantiate(
    await resource.arrayBuffer(),
    {
      env: {
        now_ms: () => performance.now(),
        seed_random: (ptr: number, len: number) => {
          crypto.getRandomValues(new Uint8Array(api.memory.buffer, ptr, len));
        },
      },
    },
  );
  api = instance.exports as unknown as Engine;
  return (request: Call["request"], saved: unknown): Result => {
    const input = encoder.encode(JSON.stringify({ request, saved }));
    const ptr = api.reserve(input.byteLength);
    new Uint8Array(api.memory.buffer, ptr, input.byteLength).set(input);
    const len = api.dispatch();
    // dispatch can grow the WASM memory, invalidating the input view.
    const bytes = new Uint8Array(api.memory.buffer, api.response(), len);
    return JSON.parse(decoder.decode(bytes));
  };
}

// One save per tab. Only the worker handles the private blind deal; the
// interface receives public positions. A browser player still owns local
// storage, so this is suitable for local play, not adversarial online play.
const store = "boards";
function openSave(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("jade-xiangqi-browser-v1", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore(store).createIndex("updated", "updated");
    open.onerror = open.onblocked = () =>
      reject(new Error("Save storage unavailable"));
    open.onsuccess = () => resolve(open.result);
  });
}

function restore(db: IDBDatabase, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    const saves = tx.objectStore(store);
    const saved = saves.get(key);
    // Expire abandoned tab records rather than accumulating closed games.
    const oldest = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const old = saves
      .index("updated")
      .openKeyCursor(IDBKeyRange.upperBound(oldest));
    old.onsuccess = () => {
      const entry = old.result;
      if (!entry) return;
      if (entry.primaryKey !== key) saves.delete(entry.primaryKey);
      entry.continue();
    };
    tx.oncomplete = () => resolve(saved.result?.game);
    tx.onabort = () => reject(tx.error);
  });
}

function persist(db: IDBDatabase, key: string, game: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put({ updated: Date.now(), game }, key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

async function setup(key: string | null) {
  const run = await wasm();
  let saved: unknown;
  let db: IDBDatabase | undefined;
  if (key) {
    try {
      db = await openSave();
      saved = await restore(db, key);
    } catch {
      db?.close();
      db = undefined;
    }
  }
  return async (request: Call["request"]) => {
    const { data, error, checkpoint } = run(request, saved);
    saved = undefined;
    if (key && db && checkpoint) {
      try {
        await persist(db, key, checkpoint);
      } catch {
        // Storage quotas never roll back a legal move in the live match.
        db.close();
        db = undefined;
      }
    }
    return { data, error };
  };
}

let ready: ReturnType<typeof setup> | undefined;
let queue = Promise.resolve();
self.onmessage = ({ data: { id, saveKey, request } }: MessageEvent<Call>) => {
  queue = queue.then(async () => {
    try {
      const api = await (ready ??= setup(saveKey));
      const result = await api(request);
      self.postMessage({ id, ...result });
    } catch (e) {
      ready = undefined;
      self.postMessage({ id, error: String(e) });
    }
  });
};
