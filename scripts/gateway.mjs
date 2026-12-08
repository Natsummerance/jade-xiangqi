// Loopback-only stateless MCP endpoint. An initialized local bridge is shared
// by clients, with independent request IDs and cancellation on disconnect.
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
const port = Number(process.env.JADE_GATEWAY_PORT || 3211);
const bridge = spawn(
  process.execPath,
  [fileURLToPath(new URL("./mcp.mjs", import.meta.url))],
  { stdio: ["pipe", "pipe", "inherit"] },
);
const send = (msg) =>
  bridge.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
send({
  id: 0,
  method: "initialize",
  params: { protocolVersion: "2025-06-18" },
});
let serial = 0;
const waiting = new Map();
createInterface({ input: bridge.stdout }).on("line", (line) => {
  const reply = JSON.parse(line);
  waiting.get(reply.id)?.(reply);
});
bridge.on("exit", () => process.exit(1));
process.on("exit", () => bridge.kill());
http
  .createServer(async (req, res) => {
    const end = (status, body = "") => {
      if (!res.writableEnded)
        res
          .writeHead(status, {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          })
          .end(body);
    };
    if (
      !["127.0.0.1:" + port, "localhost:" + port].includes(req.headers.host) ||
      req.headers.origin
    )
      return end(403);
    if (req.url !== "/mcp") return end(404);
    if (req.method !== "POST") return end(405);
    if (!/^application\/json\b/i.test(req.headers["content-type"] || ""))
      return end(415);
    try {
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 131072) return end(413);
      }
      const msg = JSON.parse(body);
      if (msg?.jsonrpc !== "2.0" || typeof msg.method !== "string")
        return end(400);
      if (!("id" in msg)) return end(202);
      if (waiting.size >= 32) return end(429);
      const id = ++serial;
      const cleanup = () => {
        if (waiting.delete(id))
          send({
            method: "notifications/cancelled",
            params: { requestId: id },
          });
      };
      const timer = setTimeout(() => {
        cleanup();
        end(504);
      }, 48000);
      res.on("close", () => {
        clearTimeout(timer);
        cleanup();
      });
      waiting.set(id, (r) => {
        waiting.delete(id);
        clearTimeout(timer);
        if (req.headers["mcp-protocol-version"] === "2024-11-05" && r.result)
          delete r.result.structuredContent;
        end(200, JSON.stringify({ ...r, id: msg.id }));
      });
      send({ ...msg, id });
    } catch {
      end(400);
    }
  })
  .listen(port, "127.0.0.1");
