import { test } from "node:test";
import assert from "node:assert/strict";
import { build, preview } from "vite";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

test(
  "clean static release: safe assets, intro, settings, in-tab continuation, keyboard and touch layouts",
  { timeout: 60000 },
  async (t) => {
    const web = fileURLToPath(new URL("../", import.meta.url));
    const outDir = await mkdtemp(join(tmpdir(), "jade-site-"));
    t.after(() => rm(outDir, { recursive: true, force: true }));
    process.env.VITE_STANDALONE = "1";
    process.env.JADE_PUBLISH_DUBS = "0";
    await build({
      root: web,
      logLevel: "error",
      build: { outDir, emptyOutDir: true },
    });
    const files = await readdir(outDir, { recursive: true });
    for (const tile of [
      "court-v1.bin",
      "court-v1.webp",
      "cadet-v1.webp",
      "sovereign-v1.webp",
    ])
      assert.ok(files.includes("art/" + tile), tile);
    assert.ok(files.includes("fonts/jade-brush.woff2"));
    assert.ok(files.some((f) => f.endsWith(".wasm")));
    assert.ok(files.includes("audio/voice/rP.mp3"));
    assert.deepEqual(
      files.filter((p) => /private|audio\/game|\.ttf$|\.wav$|\.map$/.test(p)),
      [],
    );
    const srv = await preview({
      root: web,
      logLevel: "error",
      build: { outDir },
      preview: { host: "127.0.0.1", port: 0 },
    });
    t.after(() => srv.httpServer.close());
    const br = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "chrome",
      args: ["--enable-unsafe-swiftshader"],
    });
    t.after(() => br.close());
    const p = await br.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(13000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.url().includes("/api")) errors.push(r.url());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.goto("http://127.0.0.1:" + srv.httpServer.address().port + "/", {
      waitUntil: "domcontentloaded",
    });
    const launch = (k) =>
      p
        .locator('[data-launch="' + k + '"]')
        .first()
        .tap();
    const press = (k) =>
      p
        .locator('[data-do="' + k + '"]')
        .last()
        .tap();
    await p.keyboard.press("Space");
    await p.waitForSelector("#loading", { state: "detached" });
    assert.equal(await p.locator("main").isVisible(), false);
    await p.waitForSelector(".autumn");
    const wind = () =>
      p
        .locator(".autumn")
        .evaluate((el) => el.toDataURL("image/jpeg", 0.15).slice(-18000));
    const first = await wind();
    await p.waitForTimeout(280);
    assert.notEqual(await wind(), first);
    await launch("theatre");
    await press("gallery");
    assert.equal(await p.locator("[data-figure]").count(), 14);
    await p.locator('[data-figure="bP"]').tap();
    await p.locator('[data-pose="execute"]').tap();
    const glow = p.locator('[data-orbit="aura"]');
    await glow.tap();
    assert.equal(await glow.getAttribute("aria-pressed"), "true");
    await p.locator(".scrub input").evaluate((el) => {
      el.value = "652";
      el.dispatchEvent(new Event("input"));
    });
    await p.locator('[data-orbit="near"]').tap();
    await p.waitForTimeout(450);
    assert.equal(await p.locator(".scrub input").inputValue(), "652");
    assert.ok(
      await p
        .locator("dialog.gallery")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.locator('[data-orbit="back"]').tap();
    await p.waitForSelector(".cast-list");
    await press("close");
    await launch("settings");
    await p.selectOption("#battleVoice", "stock-fr");
    await press("audition");
    await press("close");
    await launch("new");
    await press("mode:pvp");
    await press("start");
    await p.waitForSelector("main canvas");
    await press("home");
    await p.reload();
    await p.keyboard.press("Escape");
    await p.waitForSelector("#loading", { state: "detached" });
    await p.waitForSelector('[data-launch="resume"]');
    await launch("settings");
    assert.equal(await p.locator("#battleVoice").inputValue(), "stock-fr");
    await press("close");
    await p.setViewportSize({ width: 812, height: 375 });
    await p.keyboard.press("Home");
    await p.keyboard.press("Enter");
    await p.waitForSelector("main canvas");
    assert.deepEqual(errors, []);
  },
);
