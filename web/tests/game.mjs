import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import test from "node:test";
const locales = "zh tw en fr ru it es ja de ar".split(" ");
const dict = (l) =>
  JSON.parse(
    readFileSync(new URL("../src/" + l + ".json", import.meta.url), "utf8"),
  );
test("all ten languages have the same keys and placeholders", () => {
  const zh = dict("zh");
  for (const l of locales) {
    const data = dict(l);
    assert.deepEqual(Object.keys(data).sort(), Object.keys(zh).sort());
    for (const [k, v] of Object.entries(data)) {
      assert.ok(v.trim(), l + "/" + k);
      assert.equal(v.includes("{n}"), zh[k].includes("{n}"));
    }
  }
});
test(
  "WebGL match, both kinds of blind play, editor, studies, playback, AI and language controls",
  { timeout: 120000 },
  async (t) => {
    const sock = createServer();
    sock.listen(0, "127.0.0.1");
    await once(sock, "listening");
    const port = sock.address().port;
    await new Promise((r) => sock.close(r));
    const root = fileURLToPath(new URL("../../", import.meta.url));
    const proc = spawn(
      root +
        "target/release/jade-xiangqi" +
        (process.platform === "win32" ? ".exe" : ""),
      [],
      { env: { ...process.env, JADE_PORT: String(port) }, cwd: root },
    );
    t.after(() => proc.kill());
    await once(proc.stdout, "data");
    const br = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "chrome",
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    });
    t.after(() => br.close());
    const p = await br.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.setDefaultTimeout(13000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    const base = "http://127.0.0.1:" + port;
    const api = async (action = "state", data = {}) => {
      let res = await fetch(base + "/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...data }),
      });
      assert.ok(res.ok);
      return res.json();
    };
    const click = (k) =>
      p
        .locator('[data-do="' + k + '"]')
        .last()
        .click();
    const wait = (k) =>
      p
        .locator('[data-do="' + k + '"]')
        .last()
        .waitFor({ state: "visible" });
    const snap = async (label) => {
      if (process.env.JADE_SHOTS)
        await p.screenshot({
          path: process.env.JADE_SHOTS + "/" + label + ".png",
        });
    };
    await p.goto(base);
    await p.waitForSelector("canvas");
    await p.waitForSelector("#loading", { state: "detached" });
    await snap("start");
    const startRev = (await api()).rev;
    await click("settings");
    await click("theatre");
    assert.equal(await p.locator(".cast-card").count(), 14);
    await snap("theatre");
    await click("perform:hidden");
    await p.waitForSelector('.ink-cut[data-casting="bR"]');
    await p.keyboard.press("Space");
    await wait("perform:check");
    await click("perform:check");
    await p.waitForSelector('.ink-cut[data-phase="check"]');
    await wait("perform:check");
    await click("close");
    assert.equal((await api()).rev, startRev);
    console.log(
      "Showcase, reveal, skip and check returned to the original game",
    );
    await click("hint");
    await p.waitForSelector("#toast.on");
    await snap("hint");
    await p.mouse.click(598, 573);
    await p.mouse.click(598, 504);
    await wait("skip");
    await sleep(645);
    await snap("cinematic");
    await wait("seek:2");
    let g = await api();
    assert.equal(g.history.length, 2);
    assert.equal(g.history[0].from, 58);
    await click("undo");
    await p.waitForSelector(".vacant");
    assert.equal((await api()).history.length, 0);
    console.log("Human move, hint, animation, CPU response and paired undo OK");
    const start = async (mode, variant) => {
      await click("new");
      await click("mode:" + mode);
      await click("variant:" + variant);
      await click("start");
      await p.waitForSelector("dialog", { state: "hidden" });
      await sleep(150);
    };
    await start("pvp", "standard");
    await p.mouse.click(827, 641);
    await p.mouse.click(814, 177);
    await wait("skip");
    await sleep(1210);
    await snap("capture");
    await wait("seek:1");
    assert.equal((await api()).history[0].captured, "bN");
    await click("records");
    await click("save");
    await click("saved:0");
    await click("next");
    await click("live");
    await click("records");
    await click("opening:0");
    await click("last");
    await snap("replay");
    await click("live");
    console.log("Real capture, save and playback OK");
    // The centre file occasionally reveals a cannon that mates immediately.
    // An outside pawn isolates reveal/ownership from the end-of-game dialog.
    await start("pvp", "hidden");
    await sleep(1820);
    await snap("hidden");
    await p.mouse.click(290, 573);
    await p.mouse.click(294, 504);
    const revealed = await p.locator(".ink-cut").getAttribute("data-casting");
    await wait("seek:1");
    g = await api();
    assert.equal(g.history[0].revealed, g.board[45]);
    assert.equal(revealed, g.board[45]);
    assert.ok(g.history[0].revealed);
    await start("pvp", "flip");
    await sleep(1820);
    await p.mouse.click(290, 573);
    const flipped = await p.locator(".ink-cut").getAttribute("data-casting");
    await wait("seek:1");
    g = await api();
    assert.equal(g.history[0].from, g.history[0].to);
    assert.equal(flipped, g.history[0].revealed);
    assert.ok(g.history[0].revealed);
    console.log("Both hidden games OK");
    await click("new");
    await click("variant:custom");
    await click("edit");
    await click("more");
    await click("square:49");
    await snap("editor");
    await p.selectOption("#move", "V");
    await p.fill("#vector", "1,2\n-1,2");
    await click("done");
    await click("start");
    await p.waitForSelector("dialog", { state: "hidden" });
    g = await api();
    assert.equal(g.board[49], "rX");
    assert.equal(g.legal.filter((m) => m[0] === 49).length, 2);
    await click("puzzles");
    await snap("puzzles");
    await click("puzzle:0");
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.equal((await api()).board.filter(Boolean).length, 5);
    // A move from another local client must also trigger the royal cut-in.
    const mate = await api("move", { from: 28, to: 1 });
    assert.ok(mate.history[0].check && mate.winner === "r");
    await p.waitForSelector('.ink-cut[data-phase="check"]');
    await wait("again");
    await click("close");
    console.log("Engine checkmate triggered the check scene before the result");
    await click("settings");
    for (const l of locales) {
      await p.selectOption("#lang", l);
      assert.ok((await p.locator("h2").innerText()).includes(dict(l).settings));
    }
    await snap("arabic");
    await p.selectOption("#lang", "zh");
    await click("close");
    await start("cvc", "standard");
    await wait("seek:1");
    await click("pause");
    await sleep(200);
    assert.ok((await api()).paused);
    await click("pause");
    await sleep(200);
    assert.ok(!(await api()).paused);
    await p.setViewportSize({ width: 390, height: 844 });
    await sleep(200);
    await snap("phone");
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    console.log(
      "Editor, puzzles, 10 languages, autoplay, pause/resume and mobile layout OK",
    );
    assert.deepEqual(errors, []);
  },
);
