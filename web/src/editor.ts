import { glyph, kinds, standard, type Config } from "./common";
import { modal, button as b, select, label, toggle, t, dlg, toast } from "./ui";
let piece = "rP",
  kind = "P",
  cfg: Config;
export function edit(config: Config) {
  cfg = structuredClone(config);
  cfg.variant = "custom";
  cfg.board ??= standard.slice();
  cfg.rules ??= { check: true, facing: true, pieces: {} };
  cfg.rules.pieces ??= {};
  for (const k of kinds) {
    cfg.rules.pieces[k] ??= { move: k };
    cfg.rules.pieces[k].move ??= k;
  }
  cfg.turn ??= "r";
  piece = "rP";
  kind = "P";
  editor();
}
function editor() {
  const rules = cfg.rules!,
    ps = rules.pieces,
    r = ps[kind],
    options = Object.keys(ps);
  const palette = ["r", "b"]
    .map(
      (s) =>
        '<div class="palette">' +
        options
          .map((k) =>
            b(
              "ink:" + s + k,
              null,
              glyph(s + k),
              s + " " + (piece === s + k ? "chosen" : ""),
            ),
          )
          .join("") +
        "</div>",
    )
    .join("");
  const grid =
    '<div class="matrix">' +
    cfg
      .board!.map((c, i) =>
        b("square:" + i, null, c ? glyph(c) : "·", c?.[0] || "blank"),
      )
      .join("") +
    "</div>";
  const directions = (
    r.vectors || [
      [1, 2],
      [-1, 2],
    ]
  )
    .map((v) => v.join(","))
    .join("\n");
  modal(
    t("edit"),
    '<div class="editor"><section>' +
      palette +
      '<div class="buttons">' +
      b("ink:off", null, t("erase"), piece === "off" ? "chosen" : "") +
      b("wipe", null, t("clear")) +
      b("reset", null, t("reset")) +
      "</div>" +
      grid +
      "</section><section><p>" +
      t("customInfo") +
      "</p>" +
      label(
        "first",
        select("turn", ["r", "b"], cfg.turn!, (k) =>
          t(k === "r" ? "red" : "black"),
        ),
      ) +
      toggle("facing", rules.facing !== false) +
      toggle("safe", rules.check !== false) +
      "<hr>" +
      label("kind", select("kind", options, kind)) +
      b("more", "Plus", t("add"), "border") +
      label(
        "movement",
        select("move", [...kinds, "Q", "D", "S", "V"], r.move, (k) =>
          t(k === "V" ? "vector" : k),
        ),
      ) +
      label(
        "zone",
        select(
          "zone",
          ["auto", "all", "palace", "home", "away"],
          r.zone || "auto",
        ),
      ) +
      ("RCDQ".includes(r.move)
        ? label(
            "range",
            select("range", Array.from("123456789"), String(r.range || 9)),
          )
        : "") +
      ("RNBQD".includes(r.move) ? toggle("leap", !!r.leap) : "") +
      (r.move === "P" ? toggle("backward", !!r.backward) : "") +
      (r.move === "V"
        ? "<p>" +
          t("coord") +
          '</p><textarea id="vector" rows="4">' +
          directions +
          "</textarea>"
        : "") +
      "</section></div>" +
      b("done", "Check", t("save"), "primary"),
    "wide",
  );
}
export function editorChange(el: HTMLInputElement) {
  let k = el.id,
    v = el.value,
    r = cfg.rules!.pieces[kind];
  if (k === "kind") kind = v;
  if (k === "move" || k === "zone") r[k] = v;
  if (k === "turn") cfg.turn = v;
  if (k === "range") r.range = +v;
  if (k === "safe" || k === "facing")
    cfg.rules![k === "safe" ? "check" : "facing"] = el.checked;
  if (k === "leap" || k === "backward") r[k] = el.checked;
  if (k === "vector") {
    const vectors = v
      .trim()
      .split("\n")
      .map((l) =>
        l
          .trim()
          .split(/[,，\s]+/)
          .map(Number),
      );
    if (
      vectors.length > 32 ||
      vectors.some(
        (p) =>
          p.length !== 2 ||
          Math.abs(p[0]) > 8 ||
          p.every((n) => n === 0) ||
          p.some((n) => !Number.isInteger(n) || Math.abs(n) > 9),
      )
    ) {
      el.setCustomValidity(t("invalid"));
      el.reportValidity();
      return;
    }
    el.setCustomValidity("");
    r.vectors = vectors;
    return;
  }
  editor();
}
export function editorClick(k: string, v: string, done: (c: Config) => void) {
  const ps = cfg.rules!.pieces;
  if (k === "ink") {
    piece = v;
    if (piece !== "off") kind = piece[1];
  }
  if (k === "square") {
    cfg.board![+v] = piece === "off" || cfg.board![+v] === piece ? null : piece;
  }
  if (k === "wipe") cfg.board = Array(90).fill(null);
  if (k === "reset") {
    edit({ ...cfg, board: standard.slice(), rules: undefined });
    return;
  }
  if (k === "more") {
    let next = Array.from("XYZDEFGHIJLMOQSTUVW").find((c) => !ps[c]);
    if (!next) return;
    ps[next] = { move: "Q" };
    kind = next;
    piece = "r" + next;
  }
  if (k === "done") {
    if (
      ["rK", "bK"].some(
        (k) => cfg.board!.filter((c) => c === k).length !== 1,
      ) ||
      dlg.querySelector("textarea")?.checkValidity() === false
    ) {
      toast(t("invalid"));
      return;
    }
    for (let r of Object.values(ps))
      if (r.move === "V")
        r.vectors ??= [
          [1, 2],
          [-1, 2],
        ];
    localStorage.setItem(
      "jadeRules",
      JSON.stringify({ rules: cfg.rules, board: cfg.board, turn: cfg.turn }),
    );
    done(cfg);
    return;
  }
  editor();
}
