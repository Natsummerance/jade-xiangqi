import { defineConfig } from "vite";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL("./public/audio/private", import.meta.url));
const clips = existsSync(dir)
  ? readdirSync(dir, { recursive: true, encoding: "utf8" })
      .map((p) => p.replaceAll("\\", "/"))
      .filter((p) =>
        /^(voice\/[rb][KABNRCP](-capture|-fall)?|history\/[a-z]+\/[a-z]+)\.mp3$/.test(
          p,
        ),
      )
      .map((p) => p.slice(0, -4))
      .sort()
  : [];
export default defineConfig({
  define: { __JADE_DUBS__: JSON.stringify(clips) },
  server: {
    host: "127.0.0.1",
    proxy: { "/api": { target: "http://127.0.0.1:3210" } },
  },
});
