import { glyph, type Board } from "./common";
import { t } from "./ui";

export type Pair = [number, number];
export type Trial = [string, string, string, Pair[]];
let book: Trial[] = [];
let tiers: number[][] = [];
export async function catalogue() {
  if (!book.length) {
    book = (await import("./data/journey.json")).default as Trial[];
    tiers = [[], [], []];
    book.forEach((x, i) => tiers[Math.floor(x[3].length / 2)].push(i));
  }
  return book;
}
export const decode = (layout: string): Board =>
  Array.from(layout, (x) =>
    x === "." ? null : (x === x.toUpperCase() ? "r" : "b") + x.toUpperCase(),
  );
export function day(d = new Date()) {
  return Math.floor(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000,
  );
}
export function daily(date = day()) {
  return tiers.map((v, i) => v[(date + 107 * i) % v.length]);
}
export function fresh(tier: number, last = -1) {
  const all = tiers[tier].filter((x) => x !== last);
  const clean = all.filter((x) => !progress.best[x]);
  const pool = clean.length ? clean : all;
  return pool[Math.floor(Math.random() * pool.length)];
}
type Progress = {
  best: Record<number, number>;
  errors: number[];
  days: Record<number, number[]>;
  memory: number;
};
const key = "jade.training.v1";
const progress: Progress = { best: {}, errors: [], days: {}, memory: 0 };
function load() {
  try {
    const p = JSON.parse(localStorage.getItem(key) || "null");
    if (
      !p ||
      typeof p.best !== "object" ||
      !p.best ||
      !Array.isArray(p.errors) ||
      !p.days ||
      typeof p.days !== "object"
    )
      return;
    if (!Object.values(p.days).every(Array.isArray)) return;
    Object.assign(progress, {
      best: p.best,
      errors: p.errors.filter(Number.isInteger),
      days: p.days,
      memory: Number(p.memory) || 0,
    });
  } catch {
    /* Keep practicing in memory when storage is unavailable. */
  }
}
load();
export function stats() {
  load();
  const date = day();
  const today = progress.days[date] || [];
  let d = date - (today.length === 3 ? 0 : 1),
    streak = 0;
  while (progress.days[d--]?.length === 3) streak++;
  const errors = progress.errors.filter((id) => book[id]);
  return {
    today,
    streak,
    errors,
    count: Object.keys(progress.best).length,
    best: progress.best,
    memory: progress.memory,
  };
}
export function mark(
  id: number,
  grade: number,
  started: number,
  memory = false,
) {
  load();
  if (memory) progress.memory++;
  else {
    progress.errors = progress.errors.filter((x) => x !== id);
    if (grade < 3) progress.errors.push(id);
    if (grade) {
      progress.best[id] = Math.max(grade, progress.best[id] || 0);
      if (daily(started).includes(id)) {
        const set = (progress.days[started] ??= []);
        if (!set.includes(id)) set.push(id);
      }
    }
  }
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    /* Best effort in private browsing. */
  }
}
export const numbered = (name: string, n: number) =>
  t(name).replace("{n}", String(n));
export const seal = (n: number) =>
  '<span class="seals" aria-label="' +
  n +
  '/3">' +
  [1, 2, 3]
    .map((j) => '<i class="' + (j <= n ? "lit" : "") + '"></i>')
    .join("") +
  "</span>";
export function miniature(board: Board) {
  let line =
    "M0 0H160V180H0Z M60 0L100 40M100 0L60 40M60 140L100 180M100 140L60 180";
  for (let i = 20; i < 180; i += 20) line += "M0 " + i + "h160";
  for (let i = 20; i < 160; i += 20) line += "M" + i + " 0v80m0 20v80";
  return (
    '<svg aria-hidden="true" class="mini" viewBox="-14 -14 188 208" dir="ltr"><path d="' +
    line +
    '" fill="none" stroke="#876135" stroke-width=".75"/><g font-size="11" fill="#684120" text-anchor="middle"><text x="38" y="94">楚 河</text><text x="122" y="94">漢 界</text></g>' +
    board
      .map((p, i) =>
        !p
          ? ""
          : '<g transform="translate(' +
            (i % 9) * 20 +
            "," +
            Math.floor(i / 9) * 20 +
            ')" color="' +
            (p[0] === "r" ? "#a52510" : "#12322e") +
            '"><circle r="10" cy=".8" fill="#994d1d"/><circle r="9.25" fill="#ffdf9e" stroke="currentColor"/><text y="5" font-size="15" text-anchor="middle" fill="currentColor">' +
            glyph(p) +
            "</text></g>",
      )
      .join("") +
    "</svg>"
  );
}
