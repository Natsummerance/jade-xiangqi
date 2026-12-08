import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
export const wasm = new WebAssembly.Module(
  readFileSync(new URL("../web/src/standalone-engine.wasm", import.meta.url)),
);
export function memoryDB() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const sql = {
    prepare(s) {
      const q = db.prepare(s);
      return {
        bind(...args) {
          return {
            first: async () => q.get(...args),
            all: async () => ({ results: q.all(...args) }),
            run: async () => ({ meta: q.run(...args) }),
          };
        },
      };
    },
    batch: (arr) => Promise.all(arr.map((s) => s.all())),
  };
  return sql;
}
