import { BoardWorker } from "./board-worker";
import { notation, rewind, type Board, type Step } from "./common";
import type { RecordFile } from "./salon";
import { t, button as b } from "./ui";
import type { Pair } from "./training";

type Line = {
  mv: Pair;
  score: number;
  reply?: Pair;
  pv?: Pair[];
  forcedWinPlies?: number;
};
type Result = { depth: number; lines: Line[] };

export function turnAt(r: RecordFile, n: number) {
  return (
    r.history[n]?.piece[0] ||
    (n
      ? r.history[n - 1].piece[0] === "r"
        ? "b"
        : "r"
      : r.config?.turn || "r")
  );
}
export const canStudy = (r: RecordFile) =>
  (!r.config?.variant || r.config.variant === "standard") &&
  !r.history.some((m) => m.revealed || m.piece.endsWith("?"));
function describe(board: Board, [from, to]: Pair) {
  return notation({ piece: board[from]!, from, to });
}
function scoreLabel(score: number) {
  return Math.abs(score) > 900000
    ? (score < 0 ? "−" : "+") + "♚"
    : (score > 0 ? "+" : "") + String(score);
}
// Each position is reconstructed as a fresh standard match. Scores are
// relative to the side to play. The graph uses a fixed red perspective.
export class Coach {
  private worker = new BoardWorker();
  private cache = new Map<number, Result>();
  private record?: RecordFile;
  private version = 0;
  private frame = 0;
  private pick = 0;
  private preview = 0;
  private sample: number[] = [];
  private failed = false;
  active = false;
  constructor(private refresh: (draw?: boolean) => void) {}
  close() {
    this.version++;
    this.worker.dispose();
    this.active = false;
    this.preview = 0;
  }
  select(i: number) {
    if (this.cache.get(this.frame)?.lines[i]) {
      this.pick = i;
      this.preview = 0;
      this.refresh();
    }
  }
  private line() {
    return this.active
      ? this.cache.get(this.frame)?.lines[this.pick]
      : undefined;
  }
  seek(n: number) {
    if (Number.isInteger(n) && n >= 0 && n <= (this.line()?.pv?.length ?? 0)) {
      this.preview = n;
      this.refresh();
    }
  }
  // Work entirely on the disposable board returned by rewind. The score sheet
  // and the live session must stay at their real ply even at the end of a line.
  position(record: RecordFile, frame: number) {
    const board = rewind(record.board, record.history, frame);
    const line = this.line(),
      path = line?.pv ?? [];
    let last: Step | undefined = record.history[frame - 1];
    const n = Math.min(this.preview, path.length);
    for (let j = 0; j < n; j++) {
      const [from, to] = path[j];
      last = { from, to, piece: board[from]!, captured: board[to] };
      board[to] = board[from];
      board[from] = null;
    }
    const turn = turnAt(record, frame);
    return {
      board,
      last,
      arrow: n ? (path[n] ?? null) : (line?.mv ?? null),
      turn: n % 2 ? (turn === "r" ? "b" : "r") : turn,
    };
  }
  private async analyse(
    r: RecordFile,
    index: number,
    ms: number,
    version: number,
  ) {
    const board = rewind(r.board, r.history, index);
    const turn = turnAt(r, index);
    if (!board.includes("rK") || !board.includes("bK")) {
      this.cache.set(index, { depth: 0, lines: [] });
      this.refresh(false);
      return;
    }
    await this.worker.request("start", {
      config: { board, turn, mode: "pvp", variant: "standard" },
    });
    if (version !== this.version) return;
    const { forecast } = await this.worker.request("forecast", { ms });
    if (version === this.version) {
      this.cache.set(index, forecast);
      this.refresh(index === this.frame);
    }
  }
  private full = new Set<number>();
  async show(r: RecordFile, n: number, scan = false) {
    this.close();
    if (r !== this.record) {
      this.cache.clear();
      this.full.clear();
      this.record = r;
      this.sample = [];
    }
    this.frame = n;
    this.pick = 0;
    this.preview = 0;
    this.failed = false;
    this.active = true;
    const version = this.version;
    if (scan) {
      const last = r.history.length;
      const count = Math.min(20, last);
      this.sample = Array.from({ length: count + 1 }, (_, i) =>
        Math.round((i * last) / Math.max(1, count)),
      );
    }
    this.refresh();
    try {
      if (!this.full.has(n)) {
        await this.analyse(r, n, 320, version);
        if (version !== this.version) return;
        this.full.add(n);
      }
      if (this.sample.length)
        for (const i of this.sample) {
          if (this.cache.has(i)) continue;
          if (version !== this.version) return;
          await this.analyse(r, i, 95, version);
        }
    } catch {
      if (version === this.version) {
        this.failed = true;
        this.refresh();
      }
    }
  }
  html(r: RecordFile, n: number) {
    if (r !== this.record || !this.active || this.frame !== n) return "";
    const result = this.cache.get(n);
    const board = rewind(r.board, r.history, n);
    const moves = (result?.lines || [])
      .slice(0, 3)
      .map((x, i) => {
        const copy = board.slice();
        const [from, to] = x.mv;
        copy[to] = board[from];
        copy[from] = null;
        return (
          '<button data-do="candidate:' +
          i +
          '" aria-pressed="' +
          (this.pick === i) +
          '"><b>' +
          describe(board, x.mv) +
          "</b><span>" +
          (x.reply ? "→ " + describe(copy, x.reply) : "") +
          "</span><strong>" +
          (x.forcedWinPlies
            ? t("killIn").replace(
                "{n}",
                String(Math.ceil(x.forcedWinPlies / 2)),
              )
            : scoreLabel(x.score)) +
          "</strong></button>"
        );
      })
      .join("");
    const pv = this.line()?.pv ?? [];
    const scratch = board.slice();
    const variations = pv
      .map(([from, to], i) => {
        const name = describe(scratch, [from, to]);
        scratch[to] = scratch[from];
        scratch[from] = null;
        return (
          '<button data-do="forecast:' +
          (i + 1) +
          '" aria-pressed="' +
          (this.preview === i + 1) +
          '">' +
          (i + 1) +
          " " +
          name +
          "</button>"
        );
      })
      .join("");
    const bars = this.sample
      .map((i) => {
        const p = this.cache.get(i);
        const score =
          (p?.lines[0]?.score ??
            (p && i > 0 && r.history[i - 1].check ? -1000000 : 0)) *
          (turnAt(r, i) === "r" ? 1 : -1);
        return (
          '<button data-do="sample:' +
          i +
          '" ' +
          (p ? "" : "disabled") +
          ' aria-label="' +
          t("ply") +
          " " +
          i +
          '" title="' +
          i +
          " · " +
          scoreLabel(score) +
          '" class="' +
          (score >= 0 ? "red" : "black") +
          (n === i ? " here" : "") +
          '"><i style="height:' +
          (p ? Math.max(4, Math.abs(Math.tanh(score / 450)) * 49) : 0) +
          '%"></i></button>'
        );
      })
      .join("");
    return (
      '<div class="judgment"><small>' +
      t(turnAt(r, n) === "r" ? "redTurn" : "blackTurn") +
      " · " +
      (result
        ? t("searchDepth").replace("{n}", String(result.depth || 0))
        : "…") +
      '</small><div class="top-lines" dir="ltr">' +
      (moves ||
        (!result && !this.failed
          ? "…"
          : t(this.failed ? "loadFailed" : "finale"))) +
      "</div>" +
      (variations
        ? '<div class="pv-path"><small>' +
          t("linePreview") +
          '</small><button data-do="forecast:0" aria-pressed="' +
          (this.preview === 0) +
          '">' +
          t("basePosition") +
          "</button>" +
          variations +
          "</div>"
        : "") +
      (bars
        ? '<div class="swing" dir="ltr">' +
          bars +
          "</div><small>" +
          t("trendHelp") +
          "</small>"
        : b("scan", "History", t("scanGame"))) +
      "</div>"
    );
  }
}
