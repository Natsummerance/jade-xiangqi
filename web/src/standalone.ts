// A static deployment owns a Rust match in a dedicated Web Worker. No game
// data is sent to a remote API or to another visitor's browser.
type Reply = { id: number; data?: any; error?: string };
const waiting = new Map<
  number,
  { resolve: (value: any) => void; reject: (err: Error) => void }
>();
let engine: Worker | undefined;
let serial = 0;

function tabKey() {
  try {
    // window.open can copy the opener's sessionStorage. Reuse the old key
    // only for a refresh/history navigation, never a newly opened copy.
    const nav = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    const name = "jade.board.tab.v1";
    const key = sessionStorage.getItem(name);
    if (
      key &&
      (nav?.type === "reload" ||
        nav?.type === "back_forward" ||
        (!nav && !window.opener))
    )
      return key;
    const fresh = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    sessionStorage.setItem(name, fresh);
    return fresh;
  } catch {
    // Restrictive privacy settings must not disable play.
    return null;
  }
}

const saveKey = tabKey();
function createWorker() {
  const worker = new Worker(new URL("./worker-engine.ts", import.meta.url), {
    type: "module",
    name: "jade-xiangqi",
  });
  worker.onmessage = ({ data: { id, data, error } }: MessageEvent<Reply>) => {
    const cb = waiting.get(id);
    if (!cb) return;
    waiting.delete(id);
    if (error) cb.reject(new Error(error));
    else cb.resolve(data);
  };
  worker.onerror = (event) => {
    for (const cb of waiting.values())
      cb.reject(new Error(event.message || "Engine failed"));
    waiting.clear();
    worker.terminate();
    engine = undefined;
  };
  return worker;
}

export function standaloneApi(
  action: string,
  params: object = {},
): Promise<any> {
  return new Promise((resolve, reject) => {
    const worker = (engine ??= createWorker());
    const id = ++serial;
    worker.postMessage({ id, saveKey, request: { action, ...params } });
    waiting.set(id, { resolve, reject });
  });
}
