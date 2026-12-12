import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { createServer } from "node:net";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
async function unusedPort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise((ok) => server.close(ok));
  return port;
}
const gamePort = await unusedPort();
let gateway = await unusedPort();
while (gateway === gamePort) gateway = await unusedPort();
const env = {
  ...process.env,
  JADE_PORT: String(gamePort),
  JADE_GATEWAY_PORT: String(gateway),
};
delete env.JADE_RESTORE;
const game = spawn(
  root +
    "target/release/jade-xiangqi" +
    (process.platform === "win32" ? ".exe" : ""),
  [],
  { env, cwd: root },
);
await Promise.race([
  once(game.stdout, "data"),
  once(game, "exit").then(() => {
    throw Error("game unavailable");
  }),
]);
const child = spawn(process.execPath, [root + "scripts/gateway.mjs"], {
  env,
  stdio: "inherit",
});
const send = async (url, params) => {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return r.json();
};
let id = 0;
const tool = async (name, args) => {
  const result = await send("http://127.0.0.1:" + gateway + "/mcp", {
    jsonrpc: "2.0",
    id: ++id,
    method: "tools/call",
    params: { name, arguments: args },
  });
  if (result.result?.isError || !result.result)
    throw Error(JSON.stringify(result).slice(0, 180));
  return (
    result.result.structuredContent || JSON.parse(result.result.content[0].text)
  );
};
try {
  await sleep(230);
  await send("http://127.0.0.1:" + gamePort + "/api", {
    action: "start",
    config: { mode: "pvp", variant: "standard" },
  });
  let times = [],
    size = [];
  for (let i = 0; i < 24; i++) {
    const t = performance.now();
    const turn = await tool("xiangqi_turn", {
      compact: true,
      ms: Number(process.env.JADE_BENCH_MS || 70),
      count: 5,
    });
    if (turn.winner) break;
    size.push(JSON.stringify(turn).length);
    const ok = await tool("xiangqi_play", {
      side: turn.turn,
      rev: turn.rev,
      id: turn.best[0].id,
    });
    if (ok.rev !== turn.rev + 1) throw Error("stale");
    times.push(Math.round(performance.now() - t));
  }
  times.sort((a, b) => a - b);
  console.log(
    "benchmark",
    JSON.stringify({
      plies: times.length,
      median: times[times.length >> 1],
      p95: times[Math.floor(times.length * 0.95)],
      max: times.at(-1),
      chars: Math.round(size.reduce((i, j) => i + j, 0) / size.length),
    }),
  );
} finally {
  child.kill();
  game.kill();
}
