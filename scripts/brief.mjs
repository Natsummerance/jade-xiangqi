const piece = {
  K: "将帅·宫内直一步",
  A: "士·斜一步",
  B: "象·田字不塞眼",
  N: "马·日字不蹩腿",
  R: "车·直线",
  C: "炮·隔一子吃",
  P: "兵卒·前行过河可横",
};
const xy = (i) => "abcdefghi"[i % 9] + (9 - Math.floor(i / 9));
const names = { K: "将", A: "士", B: "象", N: "马", R: "车", C: "炮", P: "卒" };
const label = (p) =>
  p
    ? (p.endsWith("?") ? "暗" : "") +
      (p[0] === "r" ? "红" : "黑") +
      ((p[0] === "r" && { K: "帅", A: "仕", B: "相", P: "兵" }[p[1]]) ||
        names[p[1]] ||
        p[1])
    : "";
export function brief(s, forecast, compact = false) {
  const {
    turn,
    rev,
    session,
    mode,
    variant,
    paused,
    check,
    winner,
    legal,
    board,
  } = s;
  const canMove = !s.cpu && !paused && !winner;
  const text = ([a, b]) =>
    label(board[a]) +
    xy(a) +
    (a === b ? "翻开" : "→" + xy(b) + (board[b] ? "吃" + label(board[b]) : ""));
  const lines = (forecast?.lines || []).map(({ mv, score, reply, visits }) => ({
    id: legal.findIndex((v) => v[0] === mv[0] && v[1] === mv[1]) + 1,
    move: text(mv),
    score,
    reply: reply ? xy(reply[0]) + xy(reply[1]) : undefined,
    visits,
  }));
  const result = {
    session,
    rev,
    mode,
    variant,
    turn,
    check,
    winner,
    paused,
    drawReason: s.drawReason || undefined,
    canMove,
    ply: s.history.length,
    last: s.history.slice(-2).map((h) => h.piece + " " + xy(h.from) + xy(h.to)),
    best: lines,
    depth: forecast?.depth,
    analysisMs: forecast?.ms,
    action:
      "Use xiangqi_play with side, rev, id (1-based index for this revision). Higher score favors mover. Never play the other color.",
  };
  if (compact) return result;
  const groups = new Map();
  legal.forEach(([a, b], i) => {
    if (!groups.has(a)) groups.set(a, []);
    groups
      .get(a)
      .push(
        i +
          1 +
          "=" +
          (a === b ? "翻" : xy(b) + (board[b] ? "×" + label(board[b]) : "")),
      );
  });
  const material = (side) =>
    board
      .filter((p) => p?.[0] === side)
      .map((p) => (p.endsWith("?") ? "?" : p[1]))
      .sort()
      .join("");
  return {
    ...result,
    layout: "a..i 从左到右，红方在下。大写红小写黑，? 仅标识暗子原位。",
    rows: Array.from(
      { length: 10 },
      (_, y) =>
        9 -
        y +
        " " +
        board
          .slice(y * 9, y * 9 + 9)
          .map((p) =>
            !p
              ? "."
              : (p[0] === "r" ? p[1] : p[1].toLowerCase()) +
                (p.endsWith("?") ? "?" : ""),
          )
          .join(" "),
    ),
    pieces: { r: material("r"), b: material("b") },
    moves: [...groups].map(
      ([a, m]) => label(board[a]) + xy(a) + " " + m.join(" "),
    ),
    captured: Object.fromEntries(
      ["r", "b"].map((side) => [
        side,
        s.history
          .filter((h) => h.captured?.[0] === side)
          .map((h) => (h.captured.endsWith("?") ? "?" : h.captured[1]))
          .join(""),
      ]),
    ),
    rules:
      variant === "custom"
        ? s.rules
        : variant === "hidden" || variant === "flip"
          ? {
              ...piece,
              covered: variant === "flip" ? "原地揭子耗一手" : "按原位走后揭子",
              revealed: "揭后归真实阵营，士象不限区域",
            }
          : piece,
  };
}
