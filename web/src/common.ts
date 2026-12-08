export type Board = (string | null)[];
export type Step = {
  check?: boolean;
  from: number;
  to: number;
  piece: string;
  captured?: string | null;
  revealed?: string | null;
};
export type Rule = {
  move: string;
  zone?: string;
  range?: number;
  leap?: boolean;
  backward?: boolean;
  vectors?: number[][];
};
export type Rules = {
  check?: boolean;
  facing?: boolean;
  pieces: Record<string, Rule>;
};
export type Config = {
  variant: string;
  mode: string;
  side: string;
  level: number;
  board?: Board;
  turn?: string;
  rules?: Rules;
};
export type Game = {
  arena?: { id: string; red: string; black: string; role: string | null };
  drawReason?: string;
  board: Board;
  turn: string;
  side: string;
  winner: string | null;
  check: boolean;
  mode: string;
  variant: string;
  level: number;
  cpu: boolean;
  legal: number[][];
  paused: boolean;
  history: Step[];
  clock: number[];
  rev: number;
  session: number;
  config: Config;
};
export const kinds = "KABNRCP";
export function glyph(c: string) {
  if (c.endsWith("?")) return "暗";
  return (
    (c[0] === "r" ? "帅仕相马车炮兵" : "将士象马车炮卒")[kinds.indexOf(c[1])] ||
    c[1] ||
    ""
  );
}
export const standard: Board = Array.from(
  "RNBAKABNR........._C_____C_P_P_P_P_P".replaceAll(".", "_").padEnd(54, "_") +
    "P_P_P_P_P_C_____C__________RNBAKABNR",
  (x, i) => (x === "_" ? null : (i < 45 ? "b" : "r") + x),
);
export const notation = (m: Step) => {
  const red = m.piece[0] === "r";
  const num = (n: number) => (red ? "〇一二三四五六七八九"[n] : String(n));
  const col = (i: number) => num(red ? 9 - (i % 9) : (i % 9) + 1);
  const dy = (Math.floor(m.to / 9) - Math.floor(m.from / 9)) * (red ? -1 : 1);
  if (m.from === m.to)
    return "翻" + col(m.from) + "·" + glyph(m.revealed || m.piece);
  return (
    glyph(m.piece) +
    col(m.from) +
    (dy === 0 ? "平" : dy > 0 ? "进" : "退") +
    (dy && m.from % 9 === m.to % 9 ? num(Math.abs(dy)) : col(m.to))
  );
};
export function rewind(board: Board, h: Step[], n: number) {
  const b = board.slice();
  for (let i = h.length - 1; i >= n; i--) {
    let m = h[i];
    b[m.to] = m.captured || null;
    b[m.from] = m.piece;
  }
  return b;
}
