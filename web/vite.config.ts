import { defineConfig } from "vite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const site = process.env.VITE_STANDALONE === "1";
const publishDubs = process.env.JADE_PUBLISH_DUBS !== "0";
const dir = fileURLToPath(new URL("./public/", import.meta.url));
const all = existsSync(dir)
  ? readdirSync(dir, { recursive: true, encoding: "utf8" }).map((p) =>
      p.replaceAll("\\", "/"),
    )
  : [];
const clips = publishDubs
  ? all
      .filter((p) => p.startsWith("audio/game/"))
      .map((p) => p.slice("audio/game/".length))
      .filter(
        (p) =>
          /^(?:cast\/(?:ink|bell|jade|rain|rouge|dawn)\/[rb][KABNRCP](?:-capture|-fall)?|history\/(?:ink|bell|jade|rain|rouge|dawn)\/(?:text)?(?:bronze|court|manual|origins|plum|river))\.mp3$/.test(
            p,
          ) ||
          (!site && /^voice\/[rb][KABNRCP](?:-capture|-fall)?\.mp3$/.test(p)),
      )
      .map((p) => p.slice(0, -4))
      .sort()
  : [];
const hasCast = clips.some((k) => k.startsWith("cast/"));
export default defineConfig({
  define: {
    __JADE_DUBS__: JSON.stringify(clips),
    __JADE_AUDIO_BASE__: JSON.stringify("/audio/game/"),
  },
  build: { copyPublicDir: false },
  plugins: [
    {
      name: "jade-release-files",
      apply: "build",
      generateBundle() {
        // Never copy the recording workspace, even if it contains drafts or metadata.
        const files = all.filter(
          (p) =>
            /^(?:seal\.svg|art\/(?:(?:black|red|mountains|empire|company|cadet-v1|sovereign-v1|court-v1)\.webp|court-v1\.bin)|fonts\/(?:jade-brush\.woff2|OFL\.txt)|audio\/(?:bgm-[123]|move|capture|check|flip|select|shuffle|undo|win)\.mp3)$/.test(
              p,
            ) ||
            ((!hasCast || !site) &&
              /^audio\/voice\/[rb][KABNRCP](?:-capture)?\.mp3$/.test(p)),
        );
        files.push(...clips.map((k) => "audio/game/" + k + ".mp3"));
        for (const p of files)
          this.emitFile({
            type: "asset",
            fileName: p,
            source: readFileSync(dir + p),
          });
      },
    },
  ],
  server: {
    host: "127.0.0.1",
    proxy: { "/api": { target: "http://127.0.0.1:3210" } },
  },
});
