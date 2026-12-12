import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { once } from "node:events";
const catalogue = JSON.parse(
  await readFile(new URL("../src/data/journey.json", import.meta.url), "utf8"),
);
test(
  "Daily trials, mirrored mate, recall, coach and guessing preserve the original match",
  { timeout: 110000 },
  async (t) => {
    const root = fileURLToPath(new URL("../../", import.meta.url));
    const socket = createServer();
    socket.listen(0, "127.0.0.1");
    await once(socket, "listening");
    const port = socket.address().port;
    await new Promise((r) => socket.close(r));
    const game = spawn(
      root +
        "target/release/jade-xiangqi" +
        (process.platform === "win32" ? ".exe" : ""),
      [],
      { env: { ...process.env, JADE_PORT: String(port) }, cwd: root },
    );
    t.after(() => game.kill());
    await once(game.stdout, "data");
    const origin = "http://127.0.0.1:" + port + "/";
    const state = async () =>
      (
        await fetch(origin + "api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "state" }),
        })
      ).json();
    const before = await state();
    const browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "chrome",
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    });
    t.after(() => browser.close());
    const p = await browser.newPage({
      viewport: { width: 1024, height: 700 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(14000);
    await p.addInitScript(() =>
      localStorage.setItem(
        "jadePrefs",
        JSON.stringify({
          film: false,
          angle: 0,
          sound: false,
          music: false,
          speed: 2,
        }),
      ),
    );
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (k) =>
      p
        .locator('[data-do="' + k + '"]')
        .last()
        .click();
    const training = () => p.waitForSelector(".training-card");
    const done = () => p.waitForSelector(".training-body>.seals");
    const progress = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("jade.training.v1")));
    // Interact solely via the board's keyboard surface, including black orientation.
    const choose = async (squares, black = false) =>
      p.evaluate(
        ({ squares, black }) => {
          const stage = document.querySelector("#stage");
          stage.focus();
          const key = (k) =>
            stage.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: k,
                bubbles: true,
                cancelable: true,
              }),
            );
          for (const square of squares) {
            key("ArrowLeft");
            key("ArrowRight");
            const label = document.querySelector(".board-cursor").textContent;
            const from =
              "abcdefghi".indexOf(label[0]) + 9 * (9 - Number(label[1]));
            if (!Number.isInteger(from)) throw Error(label);
            const dx = (square % 9) - (from % 9),
              dy = Math.floor(square / 9) - Math.floor(from / 9);
            for (let j = 0; j < Math.abs(dx); j++)
              key(dx > 0 !== black ? "ArrowRight" : "ArrowLeft");
            for (let j = 0; j < Math.abs(dy); j++)
              key(dy > 0 !== black ? "ArrowDown" : "ArrowUp");
            const expect =
              "abcdefghi"[square % 9] + (9 - Math.floor(square / 9));
            if (
              !document
                .querySelector(".board-cursor")
                .textContent.startsWith(expect)
            )
              throw Error("Cursor missed " + expect);
            key("Enter");
          }
        },
        { squares, black },
      );
    await p.goto(origin + "#journey");
    await p.waitForSelector(".trial");
    const ids = await p
      .locator(".trial>button:first-child")
      .evaluateAll((list) =>
        list.map((el) => Number(el.dataset.do.split("-")[1])),
      );
    assert.equal(ids.length, 3);
    const black = (id) =>
      /[a-z]/.test(catalogue[id][2][catalogue[id][3][0][0]]);
    await click("dojo:daily-" + ids[0]);
    await training();
    await click("dojo:hint");
    await click("dojo:hint");
    assert.deepEqual((await progress()).errors, [ids[0]]);
    await click("dojo:again");
    await p.waitForSelector('[data-do="dojo:hint"]:has-text("提示")');
    await choose(catalogue[ids[0]][3][0], black(ids[0]));
    await done();
    assert.deepEqual((await progress()).errors, []);
    assert.equal((await progress()).best[ids[0]], 3);
    await click("dojo:mirror");
    await p.waitForSelector(".training-title:has-text('镜像')");
    await choose(
      catalogue[ids[0]][3][0].map((x) => x + 8 - 2 * (x % 9)),
      black(ids[0]),
    );
    await done();
    await click("dojo:return");
    await click("dojo:daily-" + ids[1]);
    for (const i of [1, 2]) {
      const id = ids[i];
      await p.waitForSelector(
        '.training-title span:has-text("0 / ' + (i + 1) + '")',
      );
      for (let n = 0; n <= i; n++) {
        await choose(catalogue[id][3][n * 2], black(id));
        await p.waitForSelector(
          '.training-title span:has-text("' + (n + 1) + " / " + (i + 1) + '")',
        );
      }
      await done();
      if (i === 1) await click("dojo:next");
    }
    await click("dojo:return");
    await p.waitForSelector('.dojo-banner:has-text("3 / 3")');
    const readBoard = () =>
      p.evaluate(() => {
        const stage = document.querySelector("#stage");
        stage.focus();
        const key = (key) =>
          stage.dispatchEvent(
            new KeyboardEvent("keydown", {
              key,
              bubbles: true,
              cancelable: true,
            }),
          );
        for (let i = 0; i < 10; i++) {
          key("ArrowUp");
          key("ArrowLeft");
        }
        const pieces = [];
        const read = () => document.querySelector(".board-cursor").textContent;
        const flipped = read().startsWith("i0");
        for (let y = 0; y < 10; y++) {
          for (let x = 0; x < 9; x++) {
            const [file, side, glyph] = read().split(" ");
            const index =
              "abcdefghi".indexOf(file[0]) + 9 * (9 - Number(file[1]));
            pieces[index] = side ? side + glyph : "";
            if (x < 8) key(y % 2 ? "ArrowLeft" : "ArrowRight");
          }
          key("ArrowDown");
        }
        return { pieces, flipped };
      });
    await click("dojo:memory");
    await p.waitForSelector(".recall-clock");
    const full = await readBoard();
    await click("dojo:hide");
    await p.waitForSelector(".token");
    await click("dojo:peek");
    await p.waitForSelector(".recall-clock");
    await click("dojo:hide");
    const partial = await readBoard();
    const missing = full.pieces.flatMap((x, i) =>
      x !== partial.pieces[i] ? [i] : [],
    );
    assert.equal(missing.length, 5);
    while (missing.length) {
      const piece = await p
        .locator(".token")
        .evaluate((el) => el.classList[1] + el.textContent);
      const i = missing.findIndex((n) => full.pieces[n] === piece);
      assert.ok(i >= 0);
      await choose(missing.splice(i, 1), full.flipped);
    }
    await done();
    assert.equal((await progress()).memory, 1);
    await click("dojo:solve");
    await p.waitForSelector('[data-do="dojo:hint"]');
    await click("dojo:return");
    await click("close");
    await p.locator('[data-launch="records"]').click();
    await click("opening:0");
    await click("coach");
    await p.waitForSelector(".top-lines button");
    await click("candidate:1");
    assert.equal(
      await p.locator('[data-do="candidate:1"]').getAttribute("aria-pressed"),
      "true",
    );
    const actual = await readBoard();
    await click("forecast:1");
    assert.notDeepEqual((await readBoard()).pieces, actual.pieces);
    assert.equal(await p.locator("#ply").inputValue(), "0");
    await click("forecast:0");
    assert.deepEqual((await readBoard()).pieces, actual.pieces);
    await click("scan");
    await p.waitForSelector('[data-do="sample:2"]:enabled');
    await click("sample:2");
    await click("guess");
    await training();
    await choose([88, 69]);
    await p.waitForSelector('.training-title span:has-text("1 / 4")');
    await click("dojo:return");
    assert.equal(await p.locator("#ply").inputValue(), "2");
    const after = await state();
    assert.equal(before.rev, after.rev);
    assert.deepEqual(before.board, after.board);
    assert.deepEqual(errors, []);
  },
);
