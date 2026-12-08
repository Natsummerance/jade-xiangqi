import { memoryDB, wasm } from "./test-db.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "./service.mjs";
function arena() {
  const sql = memoryDB();
  return async (name) => {
    let cookie = "";
    async function request(op, params = {}, code = 200) {
      const resp = await handle(
        new Request("https://arena.test/arena", {
          method: "POST",
          headers: {
            cookie,
            "Content-Type": "application/json",
            origin: "https://arena.test",
          },
          body: JSON.stringify({ op, ...params }),
        }),
        sql,
        wasm,
      );
      const v = await resp.json();
      assert.equal(resp.status, code, name + " " + op + " " + v.error);
      if (resp.headers.has("set-cookie"))
        cookie = resp.headers.get("set-cookie").split(";")[0];
      return v;
    }
    await request("lobby", {}, 401);
    await request("signup", { name, pass: "local-test-only" });
    return request;
  };
}
test("Friends, invitation, revisions, read-only spectator, private archive and login", async () => {
  const user = arena(),
    a = await user("小红"),
    b = await user("小黑"),
    c = await user("观众");
  await a("invite", { name: "小黑" }, 403);
  for (const [name, other] of [
    ["小黑", b],
    ["观众", c],
  ]) {
    await a("add", { name });
    await a("accept", { name }, 403);
    await other("accept", { name: "小红" });
  }
  const { id } = await a("invite", { name: "小黑" });
  await b("join", { id });
  const state = await a("state", { id });
  assert.equal(state.turn, "r");
  assert.equal(state.arena.role, "r");
  await c("state", { id }, 403);
  await a("watch", { id, name: "观众" });
  assert.equal((await c("state", { id })).arena.role, null);
  const play = { id, rev: state.rev, from: 64, to: 67 };
  await c("move", play, 403);
  await b("move", play, 403);
  await a("move", { ...play, to: 2 }, 409);
  await a("move", { ...play, rev: 0 }, 409);
  const next = await a("move", play);
  assert.equal(next.turn, "b");
  assert.equal(next.history.length, 1);
  assert.equal((await c("state", { id, since: next.rev })).same, true);
  await b("save", { id }, 403);
  await c("resign", { id, rev: next.rev }, 403);
  await b("resign", { id, rev: next.rev });
  assert.equal((await a("state", { id })).winner, "r");
  await a("save", { id });
  await a("save", { id });
  assert.equal((await a("lobby")).books.length, 1);
  assert.equal((await b("lobby")).books.length, 0);
  await c("save", { id }, 403);
  await a("logout");
  await a("lobby", {}, 401);
  await a("login", { name: "小红", pass: "invalid-pass" }, 401);
  await a("login", { name: "小红", pass: "local-test-only" });
  assert.equal((await a("lobby")).books[0].id, id);
});
test("Random match is unique, no self-play, cancellation", async () => {
  const u = arena(),
    a = await u("one"),
    b = await u("two");
  const queued = await a("random");
  assert.equal(queued.id, (await a("random")).id);
  await a("cancel", queued);
  const wait = await a("random"),
    other = await b("random");
  assert.equal(wait.id, other.id);
  assert.notEqual(wait.id, queued.id);
  assert.equal((await b("state", other)).arena.black, "two");
  assert.equal((await a("lobby")).rooms.length, 1);
});
