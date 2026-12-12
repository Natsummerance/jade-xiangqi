type Reply = { id: number; data?: any; error?: string };

// A null key makes the worker disposable. Practice and analysis never open
// the live game's IndexedDB checkpoint, native API or network room.
export class BoardWorker {
  constructor(private readonly saveKey: string | null = null) {}
  private waiting = new Map<
    number,
    { resolve: (value: any) => void; reject: (err: Error) => void }
  >();
  private engine: Worker | undefined;
  private serial = 0;

  private createWorker() {
    const worker = new Worker(new URL("./worker-engine.ts", import.meta.url), {
      type: "module",
      name: "jade-xiangqi",
    });
    worker.onmessage = ({ data: { id, data, error } }: MessageEvent<Reply>) => {
      const cb = this.waiting.get(id);
      if (!cb) return;
      this.waiting.delete(id);
      if (error) cb.reject(new Error(error));
      else cb.resolve(data);
    };
    worker.onerror = (event) => {
      for (const cb of this.waiting.values())
        cb.reject(new Error(event.message || "Engine failed"));
      this.waiting.clear();
      this.dispose();
    };
    return worker;
  }

  request(action: string, params: object = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      const worker = (this.engine ??= this.createWorker());
      const id = ++this.serial;
      worker.postMessage({
        id,
        saveKey: this.saveKey,
        request: { action, ...params },
      });
      this.waiting.set(id, { resolve, reject });
    });
  }

  dispose() {
    this.engine?.terminate();
    this.engine = undefined;
    for (const cb of this.waiting.values())
      cb.reject(new DOMException("Closed", "AbortError"));
    this.waiting.clear();
  }
}
