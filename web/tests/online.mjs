// Run real frontend and Worker service in isolated browser profiles with an ephemeral SQLite database.
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { build, preview } from "vite";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { memoryDB, wasm } from "../../cloud/test-db.mjs";
import { handle } from "../../cloud/service.mjs";

test(
  "two browsers play, save privately, branch and load a classic",
  { timeout: 90000 },
  async (t) => {
    const db = memoryDB();
    const root = fileURLToPath(new URL("../", import.meta.url));
    const outDir = await mkdtemp(join(tmpdir(), "jade-arena-"));
    t.after(() => rm(outDir, { recursive: true, force: true }));
    process.env.VITE_STANDALONE = "1";
    await build({
      root,
      logLevel: "error",
      build: { outDir, emptyOutDir: true },
    });
    const server = await preview({
      root,
      logLevel: "error",
      build: { outDir },
      preview: { host: "127.0.0.1", port: 0 },
    });
    t.after(() => server.httpServer.close());
    const base = "http://127.0.0.1:" + server.httpServer.address().port;
    const browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "chrome",
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    });
    t.after(() => browser.close());
    const errors = [];
    const make = async (name) => {
      const p = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(12000);
      let cookie = "";
      await p.route("**/arena", async (route) => {
        const req = route.request();
        const resp = await handle(
          new Request(req.url(), {
            method: "POST",
            headers: {
              cookie,
              "Content-Type": "application/json",
              origin: base,
            },
            body: req.postData(),
          }),
          db,
          wasm,
        );
        if (resp.headers.has("set-cookie"))
          cookie = resp.headers.get("set-cookie").split(";")[0];
        await route.fulfill({
          status: resp.status,
          contentType: "application/json",
          body: await resp.text(),
        });
      });
      await p.goto(base + "/#online");
      await p.fill("input[name=user]", name);
      await p.fill("input[name=pass]", "test-only-123");
      await p.click("[data-net=signup]");
      await p.waitForSelector("[data-net=random]");
      return p;
    };
    const [a, b] = await Promise.all([make("红测试"), make("黑测试")]);
    await a.fill("[name=peer]", "黑测试");
    await a.click("[data-net=add]");
    await b.click("[data-net=accept]");
    await a.click("[data-net=invite]");
    await b.click("[data-net=join]");
    for (const p of [a, b]) await p.waitForSelector("#rail [data-do=online]");
    await a.mouse.click(598, 573);
    await a.mouse.click(598, 504);
    await b.waitForSelector('.score [data-do="seek:1"]');
    await b.click("[data-do=resign]");
    await b.click("[data-do=yes]");
    await a.click("dialog [data-do=saveCloud]");
    await a.click("[data-net=book]");
    await a.click("[data-do=next]");
    await a.click("[data-do=branch]");
    await a.click('[data-do="mode:pvp"]');
    await a.click("[data-do=start]");
    await a.waitForSelector("dialog", { state: "hidden" });
    await a.click("header [data-do=records]");
    await a.click("[data-do=classics]");
    await a.fill(".shelf input", "气吞关右");
    await a.click(".folio button");
    await a.click("[data-do=next]");
    await a.click("[data-do=next]");
    await a.click("[data-do=captures]");
    assert.ok(await a.locator(".spoils button").count());
    assert.deepEqual(errors, []);
  },
);
