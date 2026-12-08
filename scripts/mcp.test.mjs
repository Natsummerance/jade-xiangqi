// Integration test: build the Rust binary first. Never connects to the default game.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const executable = join(
  root,
  "target",
  "release",
  process.platform === "win32" ? "jade-xiangqi.exe" : "jade-xiangqi",
);

async function reservePort() {
  const sock = createServer();
  sock.listen(0, "127.0.0.1");
  await once(sock, "listening");
  const port = sock.address().port;
  await new Promise((resolve) => sock.close(resolve));
  assert.notEqual(port, 3210);
  return String(port);
}

test(
  "MCP and the browser API share one isolated Rust match",
  { timeout: 30000 },
  async (t) => {
    const port = await reservePort();
    function start(command, args) {
      const proc = spawn(command, args, {
        cwd: root,
        env: { ...process.env, JADE_PORT: port },
        stdio: ["pipe", "pipe", "inherit"],
      });
      t.after(() => {
        proc.stdin.end();
        proc.kill();
      });
      return proc;
    }
    const server = start(executable, []);
    const [banner] = await Promise.race([
      once(server.stdout, "data"),
      once(server, "error").then(([e]) => Promise.reject(e)),
    ]);
    assert.ok(banner.toString().includes(":" + port));
    const peer = start(process.execPath, ["scripts/mcp.mjs"]);
    const lines = createInterface({ input: peer.stdout });
    let serial = 0;
    const pending = new Map();
    lines.on("line", (line) => {
      const p = JSON.parse(line);
      assert.equal(p.jsonrpc, "2.0");
      assert.ok(pending.has(p.id), "unexpected stdout message");
      pending.get(p.id)(p);
      pending.delete(p.id);
    });
    const send = (msg) =>
      peer.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
    const rpc = (method, params = {}) =>
      new Promise((resolve) => {
        const id = ++serial;
        pending.set(id, resolve);
        send({ id, method, params });
      });
    const invoke = async (name, args = {}, expectedError = false) => {
      const packet = await rpc("tools/call", {
        name: "xiangqi_" + name,
        arguments: args,
      });
      assert.ok(!packet.error, JSON.stringify(packet.error));
      const { result } = packet;
      assert.equal(!!result.isError, expectedError, result.content[0].text);
      if (expectedError) return result.content[0].text;
      assert.deepEqual(
        result.structuredContent,
        JSON.parse(result.content[0].text),
      );
      return result.structuredContent;
    };
    const init = await rpc("initialize", {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "test", version: "1" },
    });
    assert.equal(init.result.protocolVersion, "2025-11-25");
    send({ method: "notifications/initialized" });
    assert.deepEqual((await rpc("ping")).result, {});
    assert.equal((await rpc("tools/list")).result.tools.length, 11);
    assert.equal((await rpc("bad/method")).error.code, -32601);
    const current = await invoke("state");
    assert.equal(current.board.length, 90);
    assert.equal(current.legal.length, 44);
    assert.equal(current.canMove, true);
    assert.deepEqual((await invoke("legal", { from: 54 })).legal, [[54, 45]]);
    const turn = await invoke("turn", { ms: 65 });
    assert.equal(turn.rev, current.rev);
    assert.equal(turn.rows.length, 10);
    assert.ok(turn.best[0].id > 0 && turn.moves.length > 0);
    await invoke("play", { rev: current.rev, side: "b", id: 1 }, true);
    const hint = await invoke("hint");
    assert.ok(current.legal.some((m) => m.join() === hint.hint.join()));
    assert.equal(hint.rev, current.rev);
    const rev = current.rev;
    await invoke("move", { rev, from: 54, to: 99 }, true);
    await invoke("move", { rev, from: 54, to: 54 }, true);
    await invoke("move", { from: 54, to: 45 }, true);
    await invoke("move", { rev, from: 54, to: 45, action: "start" }, true);
    const after = await invoke("move", { rev, from: 54, to: 45 });
    assert.equal(after.cpu, true);
    assert.equal(after.board[45], "rP");
    assert.equal(after.ply, 1);
    const mirrored = await fetch(`http://127.0.0.1:${port}/api`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"action":"state"}',
    }).then((r) => r.json());
    assert.deepEqual(mirrored.board, after.board);
    assert.match(await invoke("undo", { rev }, true), /stale/);
    await invoke("move", { rev: after.rev, from: 27, to: 36 }, true);
    const reply = await invoke("wait", { rev: after.rev, timeoutMs: 10000 });
    assert.equal(reply.ply, 2);
    assert.equal(reply.canMove, true);
    const back = await invoke("undo", { rev: reply.rev });
    assert.deepEqual(back.board, current.board);
    assert.deepEqual(await invoke("wait", { rev: back.rev, timeoutMs: 0 }), {
      same: true,
      rev: back.rev,
    });
    const pendingWait = invoke("wait", { rev: back.rev, timeoutMs: 2500 });
    const paused = await invoke("pause", { rev: back.rev, paused: true });
    assert.equal((await pendingWait).paused, true);
    await invoke("move", { rev: paused.rev, from: 54, to: 45 }, true);
    const resumed = await invoke("pause", { rev: paused.rev, paused: false });
    assert.equal((await invoke("resign", { rev: resumed.rev })).winner, "b");
    let g = await invoke("state");
    g = await invoke("start", { rev: g.rev, mode: "pvp", variant: "flip" });
    assert.equal(g.board.filter((c) => c?.endsWith("?")).length, 30);
    assert.ok(!Object.hasOwn(g, "deal"));
    const [from, to] = g.legal.find(([a, b]) => a === b);
    g = await invoke("move", { rev: g.rev, from, to });
    assert.ok(!g.board[from].endsWith("?"));
    assert.equal(g.turn, "b");
    await invoke("hint", {}, true);
    g = await invoke("start", { rev: g.rev, mode: "pvp", variant: "hidden" });
    assert.equal(g.board[54], "rP?");
    g = await invoke("move", { rev: g.rev, from: 54, to: 45 });
    assert.ok(g.history[0].revealed);
    const board = Array(90).fill(null);
    board[4] = "bK";
    board[85] = "rK";
    board[49] = "rX";
    g = await invoke("start", {
      rev: g.rev,
      mode: "pvp",
      variant: "custom",
      board,
      rules: { pieces: { X: { move: "V", vectors: [[0, 1]] } } },
    });
    assert.ok(g.legal.some(([a, b]) => a === 49 && b === 40));
    g = await invoke("start", { rev: g.rev, mode: "cvc", level: 1 });
    assert.equal(g.canMove, false);
    await invoke("move", { rev: g.rev, from: 54, to: 45 }, true);
    g = await invoke("pause", { rev: g.rev, paused: true });
    assert.equal(g.paused, true);
  },
);
