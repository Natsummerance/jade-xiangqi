#!/usr/bin/env node
// The Rust process owns the board, the hidden deal and all computer decisions.
import { brief, xy } from "./brief.mjs";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";

const port = process.env.JADE_PORT ?? "3210";
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  console.error("JADE_PORT must be an integer in 1..65535");
  process.exit(1);
}
const endpoint = `http://127.0.0.1:${port}/api`;
const versions = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const object = (properties, required = []) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const integer = (minimum, maximum, description) => ({
  type: "integer",
  minimum,
  maximum,
  description,
});
const choice = (values, description) => ({
  type: "string",
  enum: values,
  description,
});
const rev = integer(
  1,
  Number.MAX_SAFE_INTEGER,
  "Revision from the last snapshot. Refresh on stale.",
);
const square = integer(
  0,
  89,
  "Square = row * 9 + file. Row 0 is Black's back rank. Leftmost file is 0 when viewed from Red.",
);
const side = choice(["r", "b"], "r = Red, b = Black.");
const options = {
  mode: choice(
    ["pve", "pvp", "cvc"],
    "Player versus engine, two local players, or engine versus engine.",
  ),
  variant: choice(
    ["standard", "hidden", "flip", "custom"],
    "Standard, move then reveal, flip in place, or custom.",
  ),
  side: { ...side, description: "Player color in PvE. Defaults to Red." },
  turn: { ...side, description: "Side to play first. Defaults to Red." },
  level: integer(1, 5, "Computer strength, 1 (beginner) to 5 (strongest)."),
  board: {
    type: "array",
    minItems: 90,
    maxItems: 90,
    items: { type: ["string", "null"], pattern: "^[rb][A-Z]$" },
    description:
      "Optional custom position, one code or null per square; exactly one rK and one bK.",
  },
  rules: {
    type: "object",
    description:
      "Optional rules with facing, check and pieces. The Rust engine validates piece definitions. See docs/mcp.md.",
  },
};
const write = (p = {}) => object({ rev, ...p }, ["rev", ...Object.keys(p)]);
function tool(name, description, inputSchema, readOnly = true) {
  return {
    name: "xiangqi_" + name,
    description,
    inputSchema,
    annotations: {
      readOnlyHint: readOnly,
      destructiveHint: !readOnly,
      idempotentHint: readOnly,
      openWorldHint: false,
    },
  };
}
const analysisOptions = {
  ms: integer(15, 1600, "Search budget, default 70 ms compact or 140 ms full"),
  count: integer(1, 12, "Ranked candidates (default 4 compact or 5 full)"),
  compact: { type: "boolean" },
};
const tools = [
  tool(
    "turn",
    "Recommended first call. Compact board, numbered legal moves by piece, check, search forecasts and predicted replies. Set waitFor to your color to wait for a human move in PvP, compact=true for just ranked choices.",
    object({
      waitFor: side,
      timeoutMs: integer(0, 30000, "Wait up to 20 seconds by default"),
      session: integer(1, Number.MAX_SAFE_INTEGER, "Optional match guard"),
      ...analysisOptions,
    }),
  ),
  tool(
    "play",
    "Commit ONE move for your side and rev. Supply exactly one of id or ucci (e.g. h2e2). Optional waitNextMs returns next turn in the same call. Never retry a committed move.",
    object(
      {
        rev,
        side,
        id: integer(1, 8100, "Numbered move for this revision"),
        ucci: {
          type: "string",
          pattern: "^[a-i][0-9][a-i][0-9]$",
          description: "Four coordinates, a0 is Red's left corner",
        },
        session: integer(1, Number.MAX_SAFE_INTEGER, "Match guard"),
        waitNextMs: integer(
          0,
          24000,
          "After moving wait for opponent and return next, default off",
        ),
        ...analysisOptions,
      },
      ["rev", "side"],
    ),
    false,
  ),
  tool(
    "quick",
    "Only when explicitly delegating the move to the engine. Choose and play ONE top-ranked legal move for the specified player. Requires current session, side and rev. Never starts a game.",
    object(
      {
        session: integer(1, Number.MAX_SAFE_INTEGER, "Match from turn"),
        side,
        rev,
        ms: analysisOptions.ms,
      },
      ["session", "side", "rev"],
    ),
    false,
  ),
  tool(
    "state",
    "Read the shared game, board, legal [from,to] pairs, check, winner, clock and revision. History is limited to the last 16 plies unless fullHistory is true.",
    object({ fullHistory: { type: "boolean" } }),
  ),
  tool(
    "legal",
    "List public legal [from,to] moves, optionally for just one source. canMove is false during a CPU turn, a pause or after game over.",
    object({ from: square }),
  ),
  tool(
    "wait",
    "Wait for the shared game to change since rev, e.g. for the built-in computer to reply. Returns a new snapshot, or {same:true,rev} on timeout.",
    object(
      { rev, timeoutMs: integer(0, 30000, "Default 8000 milliseconds.") },
      ["rev"],
    ),
  ),
  tool(
    "start",
    "Replace the current match. Defaults to standard PvE, human Red, difficulty 2. Use only when a new game is intended.",
    object({ rev, ...options }, ["rev"]),
    false,
  ),
  tool(
    "move",
    "Play a legal player move. In flip mode use identical from and to to reveal a piece. Never plays for the built-in computer.",
    write({ from: square, to: square }),
    false,
  ),
  tool(
    "pause",
    "Pause the shared match (true), or resume it (false).",
    write({ paused: { type: "boolean" } }),
    false,
  ),
  tool(
    "undo",
    "Take back a turn. In PvE also rewinds the computer's reply. In computer-vs-computer mode this pauses play.",
    write(),
    false,
  ),
  tool(
    "hint",
    "Ask the built-in engine for a [from,to] suggestion in PvE on the player's turn. Use the returned rev if playing the hint.",
    object({}),
  ),
  tool(
    "resign",
    "Resign for the active player and end this match.",
    write(),
    false,
  ),
];

const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
function validate(value, schema, path = "arguments") {
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  const type =
    value === null
      ? "null"
      : Array.isArray(value)
        ? "array"
        : Number.isSafeInteger(value)
          ? "integer"
          : typeof value;
  if (!types.includes(type))
    throw new Error(`${path}: expected ${types.join(" or ")}`);
  if (schema.enum && !schema.enum.includes(value))
    throw new Error(`${path}: expected ${schema.enum.join(", ")}`);
  if (type === "integer" && (value < schema.minimum || value > schema.maximum))
    throw new Error(`${path}: out of range`);
  if (
    type === "string" &&
    schema.pattern &&
    !new RegExp(schema.pattern).test(value)
  )
    throw new Error(`${path}: invalid format`);
  if (type === "array") {
    if (value.length < schema.minItems || value.length > schema.maxItems)
      throw new Error(`${path}: expected 90 squares`);
    value.forEach((v, i) => validate(v, schema.items, `${path}[${i}]`));
  }
  if (type === "object" && schema.properties) {
    for (const key of schema.required)
      if (!Object.hasOwn(value, key))
        throw new Error(`${path}.${key}: required`);
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(schema.properties, key))
        throw new Error(`${path}.${key}: unexpected property`);
      validate(value[key], schema.properties[key], `${path}.${key}`);
    }
  }
}

async function api(body, signal) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  }).catch((e) => {
    if (signal.aborted) throw e;
    throw new Error(
      `Game service unavailable at ${endpoint}. Start the Rust server and check JADE_PORT.`,
    );
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error ?? "Game server rejected the request");
  return result;
}

function snapshot(state, full = false) {
  // Omit the initial board copy and explicitly forward only public fields.
  const {
    rev,
    session,
    mode,
    variant,
    level,
    turn,
    side,
    board,
    legal,
    rules,
    clock,
    check,
    paused,
    cpu,
    winner,
    drawReason,
    history,
  } = state;
  return {
    rev,
    session,
    mode,
    variant,
    level,
    turn,
    side,
    board,
    legal,
    rules,
    clock,
    check,
    paused,
    cpu,
    winner,
    drawReason,
    canMove: !cpu && !paused && !winner,
    ply: history.length,
    history: full ? history : history.slice(-16),
  };
}
// A single bridge may serve multiple clients. Cache only analysis of the
// public position, never a write or a pending request tied to another client.
let cached;
async function rank(s, args, signal) {
  const ms = args.ms ?? (args.compact ? 70 : 140),
    count = args.count ?? (args.compact ? 4 : 5);
  const key = JSON.stringify([
    s.session,
    s.rev,
    s.turn,
    s.board,
    s.variant,
    s.rules,
    s.history.length,
    ms,
    count,
  ]);
  if (cached?.key === key && performance.now() - cached.at < 4000)
    return cached.value;
  const f = await api({ action: "forecast", ms, count }, signal);
  if (f.rev !== s.rev) throw Error("stale");
  cached = { key, value: f.forecast, at: performance.now() };
  return f.forecast;
}
async function turn(s, args, signal) {
  const until = performance.now() + (args.timeoutMs ?? 20000),
    session = args.session ?? s.session;
  while (
    args.waitFor &&
    (s.turn !== args.waitFor || s.cpu) &&
    !s.winner &&
    !s.paused &&
    s.session === session
  ) {
    const left = until - performance.now();
    if (left <= 0) return { same: true, rev: s.rev, turn: s.turn, session };
    await delay(Math.min(95, left), undefined, { signal });
    const v = await api({ action: "state", since: s.rev }, signal);
    if (!v.same) s = v;
  }
  if (s.session !== session)
    return { changedSession: true, session: s.session, rev: s.rev };
  const forecast =
    !s.cpu && !s.paused && !s.winner ? await rank(s, args, signal) : undefined;
  return brief(s, forecast, args.compact);
}

async function call(name, args, signal) {
  const spec = tools.find((t) => t.name === name);
  if (!spec) throw new RpcError(-32602, "Unknown tool");
  validate(args, spec.inputSchema);
  const action = name.slice("xiangqi_".length);
  const { rev, ...rest } = args;
  switch (action) {
    case "turn":
      return turn(await api({ action: "state" }, signal), args, signal);
    case "quick":
    case "play": {
      const s = await api({ action: "state" }, signal);
      if (rev !== s.rev) throw Error("stale");
      if (args.session !== undefined && s.session !== args.session)
        throw Error("changed session");
      if (args.side !== s.turn || s.cpu || s.winner || s.paused)
        throw Error("wrong side or inactive");
      let move;
      if (action === "quick") {
        const ranked = await rank(s, { ms: args.ms ?? 70, count: 1 }, signal);
        const top = ranked.lines[0]?.mv;
        move = s.legal.find(([a, b]) => a === top?.[0] && b === top[1]);
      } else {
        if ((args.id === undefined) === (args.ucci === undefined))
          throw Error("supply exactly one of id or ucci");
        move = args.ucci
          ? s.legal.find(([a, b]) => xy(a) + xy(b) === args.ucci)
          : s.legal[args.id - 1];
      }
      if (!move) throw Error("invalid move id or coordinates");
      const n = await api(
        { action: "move", rev, from: move[0], to: move[1] },
        signal,
      );
      const receipt = {
        committed: true,
        rev: n.rev,
        session: n.session,
        turn: n.turn,
        winner: n.winner,
        drawReason: n.drawReason,
        check: n.check,
        last: n.history.at(-1),
        ucci: xy(move[0]) + xy(move[1]),
      };
      if (args.waitNextMs && !n.winner) {
        try {
          receipt.next = await turn(
            n,
            {
              ...args,
              compact: args.compact ?? true,
              session: n.session,
              timeoutMs: args.waitNextMs,
              waitFor: args.side,
            },
            signal,
          );
        } catch {
          // The move already committed. The caller must never replay it on a follow-up error.
          receipt.next = { refresh: true };
        }
      }
      return receipt;
    }
    case "state":
      return snapshot(await api({ action }, signal), args.fullHistory);
    case "legal": {
      const state = snapshot(await api({ action: "state" }, signal));
      const { rev, turn, canMove, paused, cpu, winner, legal } = state;
      return {
        rev,
        turn,
        canMove,
        paused,
        cpu,
        winner,
        legal: legal.filter(
          ([from]) => args.from === undefined || from === args.from,
        ),
      };
    }
    case "wait": {
      const deadline = performance.now() + (args.timeoutMs ?? 8000);
      while (true) {
        const state = await api({ action: "state", since: rev }, signal);
        if (!state.same) return snapshot(state);
        const left = deadline - performance.now();
        if (left <= 0) return { same: true, rev };
        await delay(Math.min(220, left), undefined, { signal });
      }
    }
    case "hint":
      return api({ action }, signal);
    case "start":
      return snapshot(await api({ action, rev, config: rest }, signal));
    default:
      return snapshot(await api({ action, ...args }, signal));
  }
}

class RpcError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const pending = new Map();
let version;
const send = (packet) =>
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...packet }) + "\n");
async function dispatch(method, params, signal) {
  if (method === "ping") return {};
  if (method === "initialize") {
    const requested = params.protocolVersion;
    if (typeof requested !== "string")
      throw new RpcError(-32602, "Missing protocolVersion");
    version = versions.includes(requested) ? requested : versions[0];
    return {
      protocolVersion: version,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "jade-xiangqi", version: "0.3.0" },
      instructions:
        "Use xiangqi_turn for numbered legal moves and predictions, then xiangqi_play with side, session, rev and id. Set waitNextMs=15000 to get the next turn inline. Use xiangqi_quick only for explicit engine delegation. For raw data use xiangqi_state. Coordinates are 0..89, row-major with Black at top. K general, A guard, B elephant, N horse, R chariot, C cannon, P pawn. A trailing ? is a hidden piece showing its slot only. Use legal moves and the returned rev. Wait for CPU turns.",
    };
  }
  if (!version) throw new RpcError(-32002, "Initialize the MCP session first");
  if (method === "tools/list") return { tools };
  if (method !== "tools/call") throw new RpcError(-32601, "Method not found");
  try {
    const result = await call(
      params.name,
      params.arguments === undefined ? {} : params.arguments,
      signal,
    );
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
      ...(version >= "2025-06-18" ? { structuredContent: result } : {}),
    };
  } catch (e) {
    if (e instanceof RpcError) throw e;
    return { isError: true, content: [{ type: "text", text: e.message }] };
  }
}

async function receive(line) {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    return send({ id: null, error: { code: -32700, message: "Parse error" } });
  }
  if (
    !isObject(message) ||
    message.jsonrpc !== "2.0" ||
    typeof message.method !== "string" ||
    (Object.hasOwn(message, "id") &&
      typeof message.id !== "string" &&
      !Number.isSafeInteger(message.id))
  ) {
    return send({
      id: null,
      error: { code: -32600, message: "Invalid Request" },
    });
  }
  const { id, method, params = {} } = message;
  if (id === undefined) {
    if (method === "notifications/cancelled")
      pending.get(params?.requestId)?.abort();
    return;
  }
  if (pending.has(id))
    return send({
      id,
      error: { code: -32600, message: "Duplicate active request id" },
    });
  const ctrl = new AbortController();
  pending.set(id, ctrl);
  try {
    if (!isObject(params))
      throw new RpcError(-32602, "Expected named parameters");
    const result = await dispatch(method, params, ctrl.signal);
    if (!ctrl.signal.aborted) send({ id, result });
  } catch (e) {
    if (!ctrl.signal.aborted)
      send({
        id,
        error: {
          code: e instanceof RpcError ? e.code : -32603,
          message: e.message,
        },
      });
  } finally {
    pending.delete(id);
  }
}
const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on("line", (line) => {
  if (line.trim()) void receive(line);
});
