import wasm from "../web/src/standalone-engine.wasm";
import { handle } from "./service.mjs";
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/arena")
      return handle(request, env.DB, wasm);
    return env.ASSETS.fetch(request);
  },
};
