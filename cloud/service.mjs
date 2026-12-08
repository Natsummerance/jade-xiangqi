const utf = new TextEncoder(),
  decode = new TextDecoder();
const hex = (b) =>
  Array.from(new Uint8Array(b), (i) => i.toString(16).padStart(2, "0")).join(
    "",
  );
const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (t) =>
  hex(await crypto.subtle.digest("SHA-256", utf.encode(t)));
async function password(pass, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    utf.encode(pass),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        iterations: 100000,
        salt: utf.encode(salt),
      },
      key,
      256,
    ),
  );
}
function game(wasm, request, saved) {
  const api = new WebAssembly.Instance(wasm, {
    env: {
      now_ms: () => performance.now(),
      seed_random: (i, n) =>
        crypto.getRandomValues(new Uint8Array(api.memory.buffer, i, n)),
    },
  }).exports;
  const bytes = utf.encode(JSON.stringify({ request, saved }));
  const offset = api.reserve(bytes.length);
  new Uint8Array(api.memory.buffer, offset, bytes.length).set(bytes);
  const len = api.dispatch();
  const reply = JSON.parse(
    decode.decode(new Uint8Array(api.memory.buffer, api.response(), len)),
  );
  if (!reply.data || !reply.checkpoint) fail("illegal", 409);
  return reply;
}
function fail(error, status = 400) {
  throw Object.assign(new Error(error), { status });
}
function send(data, status = 200, cookie) {
  const headers = {
    "cache-control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (cookie) headers["set-cookie"] = cookie;
  return Response.json(data, { status, headers });
}
const cookie = (s, ttl) =>
  "__Host-jade=" +
  s +
  "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" +
  ttl;
const username = (x) =>
  typeof x === "string" ? x.normalize("NFKC").trim().toLowerCase() : "";
export async function handle(req, db, wasm) {
  try {
    const origin = req.headers.get("Origin");
    if (
      req.method !== "POST" ||
      !/^application\/json\b/i.test(req.headers.get("Content-Type") || "") ||
      (origin && origin !== new URL(req.url).origin)
    )
      fail("origin", 403);
    if (Number(req.headers.get("Content-Length")) > 4096) fail("size", 413);
    const txt = await req.text();
    if (txt.length > 4096) fail("size", 413);
    const input = JSON.parse(txt);
    if (!input || typeof input !== "object" || Array.isArray(input))
      fail("badJSON");
    const { op, pass, id, rev } = input,
      now = Date.now();
    const bind = (sql, ...args) => db.prepare(sql).bind(...args);
    const one = (...a) => bind(...a).first(),
      run = (...a) => bind(...a).run(),
      list = async (...a) => (await bind(...a).all()).results;
    const peer = username(input.name);
    const ticket = await hash(
      (req.headers.get("Cookie") || "").match(
        /(?:^|;\s*)__Host-jade=([a-f0-9]{64})(?:;|$)/,
      )?.[1] || "",
    );
    if (op === "signup" || op === "login") {
      if (
        !/^[\p{L}\p{N}_-]{2,24}$/u.test(peer) ||
        typeof pass !== "string" ||
        pass.length < 10 ||
        pass.length > 128
      )
        fail("credentials");
      const ip = await hash(req.headers.get("CF-Connecting-IP") || "local");
      const rate = await one(
        "INSERT INTO attempts VALUES (?,?,1) ON CONFLICT(ip) DO UPDATE SET n=CASE WHEN seen<? THEN 1 ELSE n+1 END,seen=CASE WHEN seen<? THEN ? ELSE seen END RETURNING n",
        ip,
        now,
        now - 600000,
        now - 600000,
        now,
      );
      if (rate.n > 24) fail("rate", 429);
      const u = await one("SELECT * FROM members WHERE name=?", peer);
      const salt = u?.salt || secret(),
        test = await password(pass, salt);
      if (op === "signup") {
        const a = await run(
          "INSERT OR IGNORE INTO members VALUES(?,?,?)",
          peer,
          salt,
          test,
        );
        if (!a.meta.changes) fail("taken", 409);
      } else if (!u || u.pass !== test) fail("badLogin", 401);
      const token = secret();
      await db.batch([
        bind("DELETE FROM tokens WHERE expires<? OR token=?", now, ticket),
        bind(
          "INSERT INTO tokens VALUES(?,?,?)",
          await hash(token),
          peer,
          now + 7 * 86400000,
        ),
        bind("DELETE FROM attempts WHERE seen<?", now - 86400000),
      ]);
      return send({ name: peer }, 200, cookie(token, 604800));
    }
    if (op === "logout") {
      await run("DELETE FROM tokens WHERE token=?", ticket);
      return send({}, 200, cookie("", 0));
    }
    const me = (
      await one(
        "SELECT name FROM tokens WHERE token=? AND expires>?",
        ticket,
        now,
      )
    )?.name;
    if (!me) fail("login", 401);
    const friend = async () =>
      !!(await one(
        "SELECT 1 FROM friends WHERE accepted=1 AND ((a=? AND b=?) OR (a=? AND b=?))",
        me,
        peer,
        peer,
        me,
      ));
    if (op === "lobby") {
      const [friends, rooms, books] = await Promise.all([
        list("SELECT a,b,accepted FROM friends WHERE a=? OR b=?", me, me),
        list(
          "SELECT id,red,black,status,updated FROM rooms WHERE (red=? OR black=? OR id IN (SELECT room FROM watchers WHERE name=?)) AND (status!='queue' OR updated>?) ORDER BY updated DESC LIMIT 60",
          me,
          me,
          me,
          now - 120000,
        ),
        list(
          "SELECT id,red,black,saved FROM books JOIN rooms ON rooms.id=books.room WHERE owner=? ORDER BY saved DESC LIMIT 200",
          me,
        ),
      ]);
      return send({ me, friends, rooms, books });
    }
    if (op === "add") {
      if (
        peer === me ||
        !(await one("SELECT 1 FROM members WHERE name=?", peer))
      )
        fail("unknown");
      const [a, b] = [me, peer].sort();
      await run(
        "INSERT OR IGNORE INTO friends(a,b,accepted) VALUES(?,?,?)",
        a,
        b,
        me === a ? -1 : -2,
      );
      return send({});
    }
    if (op === "accept" || op === "decline") {
      const [a, b] = [me, peer].sort();
      const res = await run(
        (op === "accept"
          ? "UPDATE friends SET accepted=1"
          : "DELETE FROM friends") + " WHERE a=? AND b=? AND accepted=?",
        a,
        b,
        me === a ? -2 : -1,
      );
      if (!res.meta.changes) fail("forbidden", 403);
      return send({});
    }
    if (op === "invite" || op === "random") {
      if (op === "invite" && !(await friend())) fail("friendOnly", 403);
      const current = await one(
        "SELECT id FROM rooms WHERE (red=? OR black=?) AND (status='play' OR (status='queue' AND updated>?)) LIMIT 1",
        me,
        me,
        now - 120000,
      );
      if (current) return send(current);
      const rid = crypto.randomUUID();
      if (op === "invite") {
        const prev = await one(
          "SELECT id FROM rooms WHERE red=? AND black=? AND status='invite'",
          me,
          peer,
        );
        if (prev) return send(prev);
        await run(
          "INSERT INTO rooms VALUES(?,?,?,'invite',1,NULL,NULL,?)",
          rid,
          me,
          peer,
          now,
        );
        return send({ id: rid });
      }
      const { data, checkpoint } = game(wasm, {
        action: "start",
        config: { mode: "pvp", variant: "standard" },
      });
      // D1 executes the pair atomically, so two simultaneous arrivals cannot miss each other.
      const result = await db.batch([
        bind(
          "UPDATE rooms SET black=?,status='play',position=?,checkpoint=?,rev=2,updated=? WHERE id=(SELECT id FROM rooms WHERE status='queue' AND red<>? AND updated>? ORDER BY updated LIMIT 1) AND NOT EXISTS(SELECT 1 FROM rooms WHERE (red=? OR black=?) AND (status='play' OR (status='queue' AND updated>?))) RETURNING id",
          me,
          JSON.stringify(data),
          JSON.stringify(checkpoint),
          now,
          me,
          now - 120000,
          me,
          me,
          now - 120000,
        ),
        bind(
          "INSERT INTO rooms SELECT ?,?,NULL,'queue',1,NULL,NULL,? WHERE NOT EXISTS (SELECT 1 FROM rooms WHERE (red=? OR black=?) AND (status='play' OR (status='queue' AND updated>?)))",
          rid,
          me,
          now,
          me,
          me,
          now - 120000,
        ),
      ]);
      return send(
        result[0].results[0] ||
          (await one(
            "SELECT id FROM rooms WHERE (red=? OR black=?) AND (status='play' OR (status='queue' AND updated>?)) ORDER BY updated DESC LIMIT 1",
            me,
            me,
            now - 120000,
          )),
      );
    }
    if (typeof id !== "string" || id.length > 64) fail("room");
    const row = await one("SELECT * FROM rooms WHERE id=?", id);
    if (!row) fail("room", 404);
    const role = row.red === me ? "r" : row.black === me ? "b" : null;
    if (
      !role &&
      !(await one("SELECT 1 FROM watchers WHERE room=? AND name=?", id, me))
    )
      fail("forbidden", 403);
    if (op === "cancel" && role) {
      await run(
        "DELETE FROM rooms WHERE id=? AND status IN ('queue','invite')",
        id,
      );
      return send({});
    }
    if (op === "join" && role === "b" && row.status === "invite") {
      const { data, checkpoint } = game(wasm, {
        action: "start",
        config: { mode: "pvp", variant: "standard" },
      });
      const a = await run(
        "UPDATE rooms SET status='play',rev=2,position=?,checkpoint=?,updated=? WHERE id=? AND status='invite' AND NOT EXISTS (SELECT 1 FROM rooms WHERE status='play' AND (red IN (?,?) OR black IN (?,?)))",
        JSON.stringify(data),
        JSON.stringify(checkpoint),
        now,
        id,
        me,
        row.red,
        me,
        row.red,
      );
      if (!a.meta.changes) fail("busy", 409);
      await run(
        "DELETE FROM rooms WHERE status='queue' AND red IN (?,?)",
        me,
        row.red,
      );
      return send({ id });
    }
    if (!row.position) fail("pending", 409);
    if (op === "watch" && role && (await friend())) {
      await run("INSERT OR IGNORE INTO watchers VALUES(?,?)", id, peer);
      return send({});
    }
    if (op === "save" && role && row.status === "done") {
      await run("INSERT OR REPLACE INTO books VALUES(?,?,?)", me, id, now);
      return send({});
    }
    if (op === "state" && input.since === row.rev) return send({ same: true });
    let data = JSON.parse(row.position);
    if (op === "move" || op === "resign") {
      if (
        !role ||
        row.status !== "play" ||
        (op === "move" && data.turn !== role)
      )
        fail("forbidden", 403);
      if (rev !== row.rev) fail("stale", 409);
      if (
        op === "move" &&
        ![input.from, input.to].every(
          (n) => Number.isInteger(n) && n >= 0 && n < 90,
        )
      )
        fail("illegal");
      const elapsed = Math.max(0, now - row.updated);
      const checkpoint = JSON.parse(row.checkpoint);
      checkpoint.clock[data.turn === "r" ? 0 : 1] += elapsed;
      let cp = checkpoint;
      if (op === "resign") {
        data.winner = role === "r" ? "b" : "r";
        data.legal = [];
        data.rev++;
        data.clock = checkpoint.clock;
      } else {
        const result = game(
          wasm,
          { action: "move", rev, from: input.from, to: input.to },
          checkpoint,
        );
        data = result.data;
        cp = result.checkpoint;
      }
      const a = await run(
        "UPDATE rooms SET position=?,checkpoint=?,rev=?,status=?,updated=? WHERE id=? AND rev=? AND status='play'",
        JSON.stringify(data),
        JSON.stringify(cp),
        data.rev,
        data.winner ? "done" : "play",
        now,
        id,
        rev,
      );
      if (!a.meta.changes) fail("stale", 409);
    } else if (op === "state") {
      if (!data.winner)
        data.clock[data.turn === "r" ? 0 : 1] += Math.max(0, now - row.updated);
    } else fail("forbidden", 403);
    return send({
      ...data,
      arena: { id, red: row.red, black: row.black, role },
    });
  } catch (e) {
    if (e.status) return send({ error: e.message }, e.status);
    if (e instanceof SyntaxError) return send({ error: "badJSON" }, 400);
    console.error(e.name, e.message?.split(":")[0]);
    return send({ error: "server" }, 500);
  }
}
