// Build only the browser engine, without the application, private media,
// Vite's /api proxy or a running Rust server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { build } from "vite";

test(
  "Static site: independent Rust matches, replay after reload, AI, hints and variants",
  { timeout: 60000 },
  async (t) => {
    const web = fileURLToPath(new URL("../", import.meta.url));
    const outDir = await mkdtemp(join(tmpdir(), "jade-static-"));
    t.after(() => rm(outDir, { recursive: true, force: true }));
    await build({
      root: web,
      logLevel: "error",
      configFile: false,
      publicDir: false,
      build: {
        outDir,
        rollupOptions: {
          input: join(web, "src/standalone.ts"),
          preserveEntrySignatures: "strict",
          output: { entryFileNames: "play.js" },
        },
      },
    });
    const requests = [];
    const server = createServer(async (req, res) => {
      requests.push(req.url);
      if (req.url === "/") {
        res.setHeader("Content-Type", "text/html");
        return res.end(
          '<!doctype html><link rel="icon" href="data:,"><script type="module">import {standaloneApi} from "/play.js"; window.api=standaloneApi;</script>',
        );
      }
      if (!/^\/(assets\/)?[\w.-]+\.(js|wasm)$/.test(req.url)) {
        res.writeHead(404);
        return res.end();
      }
      try {
        const data = await readFile(join(outDir, req.url));
        res.setHeader(
          "Content-Type",
          req.url.endsWith(".js") ? "text/javascript" : "application/wasm",
        );
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end();
      }
    }).listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "chrome",
    });
    t.after(() => browser.close());
    const context = await browser.newContext();
    const errors = [];
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url);
    const call = (action, params = {}, tab = page) =>
      tab.evaluate(([a, p]) => window.api(a, p), [action, params]);
    const play = (game, [from, to]) =>
      call("move", { from, to, rev: game.rev });
    const start = (config) => call("start", { config });
    const poll = (g) => call("state", { since: g.rev });
    const initial = await call("state");
    assert.equal(initial.legal.length, 44);
    assert.deepEqual(await poll(initial), { same: true });
    let g = await start({ mode: "pvp", variant: "standard" });
    await assert.rejects(play(g, [0, 1]), /Illegal move/);
    g = await play(g, [58, 49]);
    await assert.rejects(play({ ...g, rev: g.rev - 1 }, [1, 20]), /stale/);
    assert.equal(g.history.length, 1);
    const opened = context.waitForEvent("page");
    await page.evaluate(() => {
      window.open("/", "_blank");
    });
    const other = await opened;
    await other.waitForFunction(() => !!window.api);
    assert.equal((await call("state", {}, other)).history.length, 0);
    const fresh = await call(
      "start",
      { config: { mode: "pvp", variant: "flip" } },
      other,
    );
    assert.equal(fresh.variant, "flip");
    await page.reload();
    const resumed = await call("state");
    assert.equal(resumed.rev, g.rev);
    assert.deepEqual(resumed.history, g.history);
    assert.deepEqual(resumed.board, g.board);
    const paused = await call("pause", { paused: true });
    assert.equal(paused.paused, true);
    await assert.rejects(play(paused, paused.legal[0]), /paused/);
    await call("pause", { paused: false });
    assert.equal((await call("undo")).history.length, 0);
    assert.equal((await call("resign")).winner, "b");
    for (const variant of ["hidden", "flip"]) {
      g = await start({ variant, mode: "pvp" });
      assert.equal(g.board.filter((p) => p?.endsWith("?")).length, 30);
      assert.equal(g.deal, undefined);
      assert.equal(g.checkpoint, undefined);
      const move = g.legal.find(
        ([f, t]) =>
          g.board[f].endsWith("?") && (f === t) === (variant === "flip"),
      );
      const reveal = await play(g, move);
      assert.match(reveal.history[0].revealed, /^[rb][ABNRCP]$/);
      await page.reload();
      assert.deepEqual((await call("state")).board, reveal.board);
      const rewind = await call("undo");
      assert.deepEqual((await play(rewind, move)).board, reveal.board);
    }
    const board = Array(90).fill(null);
    board[4] = "bK";
    board[85] = "rK";
    board[49] = "rX";
    board[31] = "bP"; // Keep the generals separated when X leaves the file.
    g = await start({
      mode: "pvp",
      variant: "custom",
      board,
      rules: {
        pieces: {
          X: {
            move: "V",
            vectors: [
              [1, 2],
              [-1, 2],
            ],
          },
        },
      },
    });
    assert.equal(g.legal.filter(([from]) => from === 49).length, 2);
    g = await start({ mode: "pve", side: "r", variant: "standard", level: 2 });
    const suggestion = await call("hint");
    assert.equal(suggestion.rev, g.rev);
    assert.ok(
      g.legal.some(
        ([f, t]) => f === suggestion.hint[0] && t === suggestion.hint[1],
      ),
    );
    g = await play(g, suggestion.hint);
    assert.equal(g.cpu, true);
    await assert.rejects(call("hint"), /hint unavailable/);
    await assert.rejects(play(g, g.legal[0]), /computer turn/);
    await page.waitForTimeout(2120);
    // A stale poll must not advance the engine.
    assert.equal((await call("state", { since: g.rev - 1 })).rev, g.rev);
    const reply = await poll(g);
    assert.equal(reply.history.length, 2);
    assert.equal(reply.cpu, false);
    assert.equal((await call("undo")).history.length, 0);
    g = await start({ mode: "cvc", level: 1 });
    await page.waitForTimeout(2000);
    g = await poll(g);
    assert.equal(g.history.length, 1);
    assert.equal(g.cpu, true);
    assert.equal((await call("undo")).paused, true);
    assert.equal((await call("state", {}, other)).variant, "flip");
    assert.ok(requests.some((url) => url.endsWith(".wasm")));
    assert.ok(!requests.includes("/api"));
    assert.deepEqual(errors, []);
  },
);
