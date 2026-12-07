// Exercise the production table in a separate match, using the browser's GPU.
// Report animation-frame intervals, not a GPU benchmark or a fixed FPS gate.
import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const snapshots = process.env.JADE_SHOTS;
if (snapshots) mkdirSync(snapshots, { recursive: true });
const sock = createServer().listen(0, "127.0.0.1");
await once(sock, "listening");
const port = sock.address().port;
await new Promise((resolve) => sock.close(resolve));
assert.notEqual(port, 3210);
const proc = spawn(
  join(
    root,
    "target/release/jade-xiangqi" +
      (process.platform === "win32" ? ".exe" : ""),
  ),
  [],
  { cwd: root, env: { ...process.env, JADE_PORT: String(port) } },
);
let browser;
try {
  await once(proc.stdout, "data");
  const base = "http://127.0.0.1:" + port;
  const state = async () =>
    await (
      await fetch(base + "/api", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: '{"action":"state"}',
      })
    ).json();
  const initial = await state();
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    args: process.platform === "darwin" ? ["--use-angle=metal"] : [],
  });
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(base + "/#theatre");
  await p.waitForSelector(".cast-card");
  const save = async (name) => {
    if (snapshots) await p.screenshot({ path: join(snapshots, name + ".png") });
  };
  console.log(
    await p.evaluate(() => {
      const gl = document.querySelector("#stage canvas").getContext("webgl2");
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return [
        gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
        innerWidth,
        innerHeight,
      ];
    }),
  );
  await p.mouse.move(0, 0);
  await p.evaluate(async () => {
    const portraits = new Image();
    portraits.src = "/art/company.webp";
    await portraits.decode();
    await document.fonts.ready;
  });
  await save("theatre");
  const roles = await p
    .locator('[data-do^="perform:"]')
    .evaluateAll((nodes) => nodes.map((n) => n.dataset.do.split(":")[1]));
  assert.equal(roles.length, 19);
  for (const id of roles) {
    const button = p.locator('[data-do="perform:' + id + '"]');
    await p.evaluate(() => {
      window.framesForScene = [];
      function sample(now) {
        if (document.querySelector(".cinemaView")) {
          window.framesForScene.push(now);
        } else if (window.framesForScene.length) return;
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    await button.click();
    await p.waitForSelector(".ink-cut");
    await button.waitFor({ state: "visible" });
    const samples = await p.evaluate(() => window.framesForScene);
    assert.ok(samples.length > 2, id + " did not render");
    const gaps = samples
      .slice(1)
      .map((x, i) => x - samples[i])
      .sort((a, b) => a - b);
    const fps = (1000 * gaps.length) / (samples.at(-1) - samples[0]);
    console.log(
      id,
      samples.length,
      "frames",
      fps.toFixed(1),
      "fps, p95",
      gaps[Math.floor(gaps.length * 0.95)].toFixed(1),
      "ms, max",
      gaps.at(-1).toFixed(1),
      "ms",
    );
  }
  if (snapshots) {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator("dialog").evaluate((el) => (el.scrollTop = 0));
    await save("mobile");
    await p.locator('[data-do="perform:rP"]').click();
    await p.waitForSelector('[data-phase="portrait"]');
    await p.waitForTimeout(355);
    await save("vertical");
    await p.waitForSelector('[data-phase="impact"]');
    await save("vertical-impact");
    await p.waitForSelector(".cast-card");
  }
  const last = await state();
  assert.equal(initial.rev, last.rev);
  assert.deepEqual(initial.board, last.board);
  assert.deepEqual(errors, []);
  console.log("All 19 scenes returned without changing the match.");
} finally {
  await browser?.close();
  proc.kill();
}
