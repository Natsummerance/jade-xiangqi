import { build } from "esbuild";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

async function bundle(voices) {
  const result = await build({
    stdin: {
      contents: `
        export { chaptersFor } from "./src/chronicles";
        export { passagesFor } from "./src/chronicles/folios";
        export { default as yue } from "./src/chronicles/yue.json";
        export * from "./src/dubbing";
      `,
      resolveDir: fileURLToPath(new URL("../", import.meta.url)),
    },
    define: { __JADE_DUBS__: JSON.stringify(voices) },
    write: false,
    format: "esm",
    bundle: true,
  });
  return import(
    "data:text/javascript;base64," +
      Buffer.from(result.outputFiles[0].text).toString("base64")
  );
}

test("Every language pairs the six stories with the same source texts and linked word notes", async () => {
  const { chaptersFor, passagesFor, yue } = await bundle([]);
  const ids = ["origins", "river", "court", "bronze", "manual", "plum"];
  const sources = passagesFor("zh");
  for (const lang of [
    "zh",
    "tw",
    "en",
    "fr",
    "ru",
    "it",
    "es",
    "ja",
    "de",
    "ar",
  ]) {
    const stories = chaptersFor(lang);
    const readings = passagesFor(lang);
    assert.deepEqual(
      stories.map((c) => c.id),
      ids,
    );
    assert.equal(readings.length, ids.length);
    for (const [i, item] of readings.entries()) {
      const story = stories[i];
      const label = lang + " / " + story.id;
      assert.equal(story.body.length, 2, label);
      assert.ok(yue[story.id].recital && yue[story.id].story, label);
      assert.equal(item.original, sources[i].original, label);
      assert.ok(
        item.analysis && item.translation && item.attribution && item.narration,
        label,
      );
      assert.ok(item.notes.length >= 3, label);
      for (const note of item.notes) {
        assert.ok(item.original.includes(note.term) && note.explanation, label);
      }
      for (const entry of [item, story]) {
        assert.ok(entry.sources.length >= 2, label);
        for (const source of entry.sources)
          assert.equal(new URL(source.url).protocol, "https:", label);
      }
    }
  }
});

test("Local audio takes precedence and absent clips never fetch a missing private file", async () => {
  const stock = await bundle([]);
  assert.equal(stock.lineUrl("bC-capture"), "/audio/voice/bC-capture.mp3");
  assert.equal(stock.lineUrl("rK-fall"), null);
  assert.equal(await stock.narrationUrl("ink", "origins"), null);
  const local = await bundle([
    "voice/rK-fall",
    "voice/bC-capture",
    "history/ink/origins",
    "history/ink/textorigins",
  ]);
  assert.equal(local.narrators.length, 6);
  assert.equal(new Set(local.narrators.map((v) => v.id)).size, 6);
  for (const key of ["rK-fall", "bC-capture"])
    assert.equal(local.lineUrl(key), "/audio/private/voice/" + key + ".mp3");
  assert.equal(local.lineUrl("bN"), "/audio/voice/bN.mp3");
  for (const key of ["origins", "textorigins"])
    assert.equal(
      await local.narrationUrl("ink", key),
      "/audio/private/history/ink/" + key + ".mp3",
    );
  assert.equal(await local.narrationUrl("bell", "textorigins"), null);
});

test("battle and defeat lines stay in the selected voice for both sides", async () => {
  const ids = ["ink", "bell", "jade", "rain", "rouge", "dawn"];
  const d = await bundle(
    ids.flatMap((id) =>
      ["bK", "rP", "bK-capture", ...(id === "bell" ? ["rK-fall"] : [])].map(
        (k) => "cast/" + id + "/" + k,
      ),
    ),
  );
  assert.deepEqual(
    d.casts.map((n) => n.id),
    ids,
  );
  for (const id of ids) {
    const root = "/audio/private/cast/" + id + "/";
    for (const side of "rb")
      for (const role of "KABNRCP") {
        const key = side + role;
        const action = d.lineUrl(key, id);
        assert.ok([root + "bK.mp3", root + "rP.mp3"].includes(action));
        if (key === "rP" || key === "bK")
          assert.equal(action, root + key + ".mp3");
        assert.equal(d.lineUrl(key + "-capture", id), root + "bK-capture.mp3");
      }
    for (const side of "rb")
      assert.equal(
        d.lineUrl(side + "K-fall", id),
        id === "bell" ? root + "rK-fall.mp3" : null,
      );
  }
});
