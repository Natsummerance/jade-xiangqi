import {
  type Board,
  type Game,
  type Step,
  rewind,
  glyph,
  notation,
} from "./common";
import { $, button as b, t, dlg, toast, modal, sounds, icon } from "./ui";
import { esc, type RecordFile } from "./salon";
import { BoardWorker } from "./board-worker";
import type { Table } from "./board";
import {
  catalogue,
  day,
  daily,
  decode,
  stats,
  fresh,
  numbered,
  seal,
  mark,
  miniature,
  type Trial,
  type Pair,
} from "./training";
import "./journey.css";

type Mode = "daily" | "memory" | "drill" | "errors" | "guess";
const seat = (p: string) => t(p === "r" ? "redTurn" : "blackTurn");
const pieceName = (p: string) =>
  t(p[0] === "r" ? "red" : "black") + " " + glyph(p);
const moveCount = (line: Pair[]) => Math.ceil(line.length / 2);
const rank = (x: Trial) => numbered("killIn", moveCount(x[3]));
const tool = (
  id: string,
  ico: Parameters<typeof icon>[0],
  label: string,
  cls = "",
) => b("dojo:" + id, ico, t(label), cls);
const flipFile = (x: number) => x + 8 - 2 * (x % 9);
const random = (v: number[]) => v[Math.floor(v.length * Math.random())];
const tierName = ["firstPass", "secondPass", "thirdPass"];
// Nothing in this module calls the player's match API. Returning restores
// the exact review frame, camera orientation and unfinished selection.
export class Journey {
  active = false;
  pending = false;
  private worker = new BoardWorker();
  private trials: Trial[] = [];
  private id = -1;
  private date = 0;
  private mode: Mode = "daily";
  private oldFlip = false;
  private start: Board = [];
  private line: Pair[] = [];
  private title = "";
  private game?: Game;
  private selected = -1;
  private misses = 0;
  private helps = 0;
  private hint = 0;
  private msg = "";
  private done = false;
  private holes: number[] = [];
  private found = 0;
  private timer = 0;
  private looking = false;
  private mirrored = false;
  constructor(
    private table: Table,
    private enter: () => void,
    private leave: () => void,
    private present: (
      board: Board,
      m: Step,
      king?: number,
      watch?: boolean,
      mate?: boolean,
    ) => Promise<boolean>,
  ) {}
  async open(link?: number, mirror = false) {
    if (this.pending || this.active) return;
    this.pending = true;
    modal(t("journey"), '<p role="status">…</p>', "wide dojo");
    try {
      this.trials = await catalogue();
      if (!dlg.open || !dlg.classList.contains("dojo")) return;
      this.date = day();
      const s = stats(),
        ids = daily(this.date);
      const cards = ids
        .map((id, i) => {
          const entry = this.trials[id],
            board = decode(entry[2]),
            passed = s.today.includes(id);
          return (
            '<article class="trial' +
            (passed ? " passed" : "") +
            '"><button data-do="dojo:daily-' +
            id +
            '"><div class="trial-label"><strong>' +
            t(tierName[i]) +
            "</strong>" +
            seal(passed ? s.best[id] : 0) +
            "</div>" +
            miniature(board) +
            '<span class="win-in">' +
            (passed ? icon("Check") : "") +
            seat(board[entry[3][0][0]]![0]) +
            " · " +
            rank(entry) +
            "</span><small>" +
            esc(entry[0]) +
            "</small></button>" +
            tool("drill-" + i, "RotateCw", "practiceMore", "drill") +
            "</article>"
          );
        })
        .join("");
      const date = new Date();
      modal(
        t("journey"),
        '<div class="dojo-banner"><div><time dir="ltr">' +
          [date.getFullYear(), date.getMonth() + 1, date.getDate()]
            .map((n) => String(n).padStart(2, "0"))
            .join(" · ") +
          "</time><h3>" +
          t("dailyThree") +
          "</h3></div><div><strong>" +
          s.today.length +
          " / 3</strong><small>" +
          numbered("streak", s.streak) +
          "</small></div></div>" +
          '<div class="trials">' +
          cards +
          '</div><div class="paths-extra">' +
          '<button data-do="dojo:memory">' +
          icon("Eye") +
          "<span>" +
          t("memoryGame") +
          " · " +
          s.memory +
          "<small>" +
          t("recallIntro") +
          "</small></span>" +
          icon("ChevronRight") +
          "</button>" +
          '<button data-do="dojo:errors" ' +
          (!s.errors.length ? "disabled" : "") +
          ">" +
          icon("BookMarked") +
          "<span>" +
          t("mistakes") +
          " · " +
          s.errors.length +
          "<small>" +
          t("reviewHelp") +
          "</small></span>" +
          icon("ChevronRight") +
          "</button></div>" +
          '<div class="overall"><span>' +
          t("finishedTrials") +
          " <b>" +
          s.count +
          " / " +
          this.trials.length +
          '</b></span><progress max="' +
          this.trials.length +
          '" value="' +
          s.count +
          '"></progress></div>',
        "wide dojo",
      );
      dlg.scrollTop = 0;
    } catch {
      if (dlg.classList.contains("dojo")) {
        dlg.close();
        toast(t("loadFailed"));
      }
      return;
    } finally {
      this.pending = false;
    }
    if (link !== undefined && this.trials[link])
      await this.launch(link, "drill", mirror);
  }
  async guess(r: RecordFile, frame: number) {
    if (this.active || this.pending || !r.history[frame]) return;
    this.mode = "guess";
    this.id = -1;
    this.title = r.name + " · " + (frame + 1);
    this.start = rewind(r.board, r.history, frame);
    this.line = r.history.slice(frame, frame + 9).map((m) => [m.from, m.to]);
    await this.begin();
  }
  private async launch(id: number, mode: Mode, mirror = false) {
    const data = this.trials[id];
    if (!data) return;
    this.id = id;
    this.mode = mode;
    this.mirrored = mirror;
    this.title = data[0] + " · " + data[1];
    const original = decode(data[2]);
    this.start = mirror
      ? original.map((_, i) => original[flipFile(i)])
      : original;
    this.line = mirror
      ? data[3].map(([f, d]) => [flipFile(f), flipFile(d)])
      : data[3];
    await this.begin();
  }
  private memoryTrial() {
    return random(
      this.trials.flatMap((x, i) =>
        i !== this.id && x[2].replaceAll(".", "").length >= 8 ? [i] : [],
      ),
    );
  }
  private async begin() {
    if (this.pending) return;
    clearInterval(this.timer);
    this.pending = true;
    const turn = this.start[this.line[0][0]]![0];
    try {
      const game: Game = await this.worker.request("start", {
        config: { board: this.start, turn, mode: "pvp", variant: "standard" },
      });
      if (
        !this.active &&
        (!dlg.open || !dlg.classList.contains("dojo")) &&
        this.mode !== "guess"
      ) {
        this.worker.dispose();
        return;
      }
      if (!this.active) {
        this.oldFlip = this.table.flip;
        this.active = true;
        document.body.classList.add("in-training");
        this.enter();
      }
      this.game = game;
      this.selected = -1;
      this.misses = this.helps = this.hint = this.found = 0;
      this.msg = "";
      this.done = this.looking = false;
      this.table.flip = turn === "b";
      if (this.mode === "memory") {
        const available = this.start.flatMap((p, i) =>
          p && p[1] !== "K" ? [i] : [],
        );
        this.holes = [];
        while (this.holes.length < 5 && available.length)
          this.holes.push(
            available.splice(
              Math.floor(Math.random() * available.length),
              1,
            )[0],
          );
        this.observe(10);
      }
      this.render();
      this.draw();
      this.table.el.focus({ preventScroll: true });
    } catch {
      this.failed();
    } finally {
      this.pending = false;
    }
  }
  private failed() {
    this.pending = false;
    if (this.active) this.exit(false);
    if (dlg.classList.contains("dojo")) dlg.close();
    toast(t("loadFailed"));
  }
  exit(hub = true) {
    if (!this.active || this.table.busy || this.pending) return;
    clearInterval(this.timer);
    sounds.stopVoice();
    this.worker.dispose();
    this.game = undefined;
    this.active = false;
    this.table.flip = this.oldFlip;
    document.body.classList.remove("in-training");
    this.leave();
    if (hub && this.mode !== "guess") void this.open();
  }
  private observe(seconds: number) {
    clearInterval(this.timer);
    this.looking = true;
    const until = performance.now() + 1000 * seconds;
    this.timer = window.setInterval(() => {
      const left = Math.max(0, until - performance.now());
      const clock = $<HTMLProgressElement>(".recall-clock");
      if (clock) clock.value = left / 1000;
      if (!left) this.hide();
    }, 100);
  }
  private hide() {
    clearInterval(this.timer);
    this.looking = false;
    this.msg = "";
    this.draw();
    this.render();
  }
  private mistake(help = false) {
    if (help) this.helps++;
    else this.misses++;
    if (this.id >= 0 && this.mode !== "memory") mark(this.id, 0, this.date);
  }
  private grade() {
    return this.helps ? 1 : this.misses ? 2 : 3;
  }
  private complete() {
    this.done = true;
    this.msg = "";
    if (this.id >= 0)
      mark(this.id, this.grade(), this.date, this.mode === "memory");
    sounds.play("win");
  }
  private memoryPick(i: number) {
    if (this.looking || i < 0) return;
    const expected = this.start[this.holes[this.found]];
    const at = this.holes.indexOf(i, this.found);
    if (at >= 0 && this.start[i] === expected) {
      const k = this.found++;
      [this.holes[k], this.holes[at]] = [this.holes[at], this.holes[k]];
      this.msg = "";
      sounds.play("move");
      if (this.found === this.holes.length) this.complete();
    } else {
      this.mistake();
      this.msg = t("wrongSquare");
    }
    this.draw();
    this.render();
  }
  pick(i: number) {
    const game = this.game;
    if (!game || this.pending || this.table.busy || this.done || dlg.open)
      return;
    if (this.mode === "memory") return this.memoryPick(i);
    if (game.legal.some(([f, d]) => f === this.selected && d === i)) {
      const [from, to] = this.line[game.history.length];
      if (from === this.selected && to === i) {
        void this.play();
        return;
      }
      this.mistake();
      this.msg = t(this.mode === "guess" ? "notBook" : "tryTactic");
      this.selected = -1;
      this.render();
    } else {
      this.selected =
        i !== this.selected && game.legal.some(([f]) => f === i) ? i : -1;
      if (this.selected !== -1) sounds.play("select");
    }
    this.draw();
  }
  private async play() {
    this.pending = true;
    this.msg = "";
    this.hint = 0;
    this.selected = -1;
    let failed = false;
    try {
      for (let i = 0; i < 2; i++) {
        const prev: Game = this.game!;
        const [from, to] = this.line[prev.history.length];
        const next: Game = await this.worker.request("move", {
          from,
          to,
          rev: prev.rev,
        });
        this.game = next;
        const step = next.history.at(-1)!;
        const film = this.table.film;
        const mate = !!(next.winner && next.winner !== "draw" && step.check);
        try {
          this.table.film = film && mate;
          await this.present(
            prev.board,
            step,
            next.board.indexOf(next.turn + "K"),
            false,
            mate,
          );
        } catch (e) {
          console.warn("Training animation skipped", e);
        } finally {
          this.table.film = film;
        }
        this.draw();
        if (next.history.length === this.line.length) {
          this.complete();
          break;
        }
        if (i === 0) await new Promise((r) => setTimeout(r, 190));
      }
    } catch {
      failed = true;
    } finally {
      this.pending = false;
    }
    if (failed) this.failed();
    else this.render();
  }
  draw() {
    if (!this.game || this.table.busy) return;
    if (this.mode === "memory") {
      const board = this.start.slice();
      if (!this.looking)
        for (const i of this.holes.slice(this.found)) board[i] = null;
      this.table.show(board);
      return;
    }
    const g = this.game;
    this.table.show(
      g.board,
      this.selected,
      g.legal,
      g.history.at(-1),
      this.hint === 2 ? this.line[g.history.length] : null,
    );
  }
  heading() {
    const title = document.querySelector<HTMLElement>(".dojo-nav>span");
    if (title)
      title.textContent =
        this.mode === "memory" && !this.done ? t("memoryGame") : this.title;
  }
  render() {
    this.heading();
    if (!this.game) return;
    const h = this.game.history,
      memory = this.mode === "memory",
      guess = this.mode === "guess",
      total = memory ? this.holes.length : moveCount(this.line);
    const count = memory ? this.found : Math.ceil(h.length / 2);
    const status = t(
      memory
        ? "memoryGame"
        : guess
          ? "guessMove"
          : this.mode === "errors"
            ? "mistakes"
            : this.mirrored
              ? "mirror"
              : this.mode === "drill"
                ? "practiceMore"
                : "dailyThree",
    );
    const target =
      memory && !this.done && !this.looking
        ? this.start[this.holes[this.found]]
        : null;
    const name = this.done
      ? t("cleared")
      : memory
        ? this.looking
          ? t("studyBoard")
          : pieceName(target!)
        : seat(this.game.turn) +
          (guess ? "" : " · " + rank(this.trials[this.id]));
    const instruction =
      this.msg ||
      (this.done
        ? numbered("misses", this.misses) +
          " · " +
          numbered("helps", this.helps)
        : memory
          ? t(this.looking ? "recallIntro" : "placeTarget")
          : t(guess ? "guessHelp" : this.hint ? "followHint" : "findMate"));
    const solved =
      this.mode === "daily" &&
      daily(this.date).every((x) => stats().today.includes(x));
    const canNext =
      !guess &&
      !solved &&
      (this.mode !== "errors" || stats().errors.some((x) => x !== this.id));
    const title = memory && !this.done ? "" : esc(this.title);
    const source =
      memory && !this.done && target
        ? '<span class="token ' + target[0] + '">' + glyph(target) + "</span>"
        : "";
    const moves = h
      .map((m) => '<span class="' + m.piece[0] + '">' + notation(m) + "</span>")
      .join("");
    const primary = this.done
      ? canNext
        ? tool("next", "ChevronRight", "nextTrial", "main-try")
        : tool("return", "Check", solved ? "dailyWin" : "back", "main-try")
      : memory
        ? this.looking
          ? tool("hide", "Play", "hideNow", "main-try")
          : tool("peek", "Eye", "peek", "main-try")
        : tool(
            "hint",
            "Lightbulb",
            this.hint ? "showPath" : "hint",
            "main-try",
          );
    $("#caption").innerHTML = "";
    $("#rail").innerHTML =
      '<section class="training-card"><div class="training-title">' +
      icon(memory ? "Eye" : guess ? "ScrollText" : "Compass") +
      "<strong>" +
      status +
      '</strong><span dir="ltr">' +
      count +
      " / " +
      total +
      '</span></div><div class="training-body"><small>' +
      title +
      '</small><div class="trial-track">' +
      Array.from(
        { length: total },
        (_, j) => '<i class="' + (j < count ? "lit" : "") + '"></i>',
      ).join("") +
      '</div><div class="trial-summary" aria-live="polite">' +
      source +
      "<div><h3>" +
      name +
      '</h3><p class="' +
      (this.msg ? "warn" : "") +
      '">' +
      instruction +
      "</p></div></div>" +
      (this.done
        ? seal(this.grade())
        : this.looking
          ? '<progress aria-label="' +
            t("studyBoard") +
            '" class="recall-clock" max="' +
            (this.helps ? 3 : 10) +
            '" value="' +
            (this.helps ? 3 : 10) +
            '"></progress>'
          : "") +
      (moves ? '<div class="trial-log" dir="ltr">' + moves + "</div>" : "") +
      '</div><div class="training-actions">' +
      primary +
      tool("again", "RotateCw", "restart") +
      (this.done && memory
        ? tool("solve", "Swords", "findFinish")
        : this.done && !memory && !guess
          ? tool("mirror", "ArrowLeftRight", "mirror")
          : !guess && !memory
            ? tool("share", "Feather", "shareTrial")
            : "") +
      (this.done && !canNext
        ? ""
        : tool("return", "ChevronLeft", guess ? "back" : "journey")) +
      "</div></section>";
  }
  async command(action: string) {
    if (this.pending || this.table.busy) return;
    const [key, n] = action.split("-");
    if (!this.active) {
      if (!dlg.open || !dlg.classList.contains("dojo")) return;
      if (key === "daily") await this.launch(+n, "daily");
      if (key === "memory") await this.launch(this.memoryTrial(), "memory");
      if (key === "errors") await this.launch(stats().errors[0], "errors");
      if (key === "drill") await this.launch(fresh(+n), "drill");
      return;
    }
    if (key === "return") return this.exit();
    if (key === "again") return this.begin();
    if (key === "solve") return this.launch(this.id, "drill");
    if (key === "mirror") return this.launch(this.id, "drill", !this.mirrored);
    if (key === "next" && this.done) {
      if (this.mode === "memory")
        return this.launch(this.memoryTrial(), "memory");
      if (this.mode === "daily") {
        const next = daily(this.date).find((x) => !stats().today.includes(x));
        if (next === undefined) return this.exit();
        return this.launch(next, "daily");
      }
      if (this.mode === "errors") {
        const next = stats().errors.find((x) => x !== this.id);
        if (next === undefined) return this.exit();
        return this.launch(next, "errors");
      }
      return this.launch(fresh(moveCount(this.line) - 1, this.id), "drill");
    }
    if (key === "share") {
      const url = new URL(location.href);
      url.search = "";
      url.hash = "trial/" + this.id + (this.mirrored ? "/mirror" : "");
      try {
        await navigator.clipboard.writeText(url.href);
        toast(t("copied"));
      } catch {
        modal(
          t("shareTrial"),
          '<input readonly aria-label="' +
            t("shareTrial") +
            '" value="' +
            esc(url.href) +
            '">',
        );
        dlg.querySelector("input")?.select();
      }
    }
    if (this.done) return;
    if (key === "hide") this.hide();
    if (key === "peek") {
      this.mistake(true);
      this.msg = "";
      this.observe(3);
      this.draw();
      this.render();
    }
    if (key === "hint") {
      if (this.hint < 2) this.mistake(true);
      this.hint = Math.min(2, this.hint + 1);
      this.msg = "";
      this.selected = this.line[this.game!.history.length][0];
      this.draw();
      this.render();
    }
  }
}
