import { chapters } from "./chronicles";
import { openReader, language } from "./reader";
import { hasLocalCast, casts } from "./dubbing";
import { theatreCards, excerpt } from "./theatre";
import { performanceFor } from "./performance";
import "./style.css";
import {
  lobby,
  inLobby,
  paintLobby,
  welcome,
  failed,
  menuKeys,
  rememberLobby,
  focusLobby,
} from "./lobby";
import { Table } from "./board";
import {
  standard,
  notation,
  glyph,
  type Game,
  type Board,
  type Config,
  type Step,
} from "./common";
import {
  $,
  button as b,
  t,
  han,
  icon,
  tool,
  select,
  label,
  opts,
  toggle,
  languages,
  prefs,
  savePrefs,
  sounds,
  modal,
  dlg,
  toast,
} from "./ui";
import { edit, editorChange, editorClick } from "./editor";
import { puzzles, openings } from "./library";
import { arena, online } from "./arena";
import {
  trophies,
  captures,
  classics,
  peace,
  esc,
  type RecordFile,
} from "./salon";
import {
  robot,
  decide,
  robotPanel,
  stopRobot,
  modelSetup,
  transcript,
} from "./model";
import "./salon.css";
import { preparePortraits } from "./actors/life";
import { gallery } from "./gallery";
import { Journey } from "./journey";
import { Coach, canStudy } from "./coach";
let journey: Journey;
const coach = new Coach((draw = true) => {
  if (!review || journey?.active || !coach.active || table.busy) return;
  const slot = document.querySelector<HTMLElement>(".coach-slot");
  if (slot) slot.innerHTML = coach.html(review, frame);
  if (draw) redraw();
});
const studyAllowed = () =>
  !!review && (!g.arena || !!g.winner) && canStudy(review);
function coachActions() {
  if (!studyAllowed()) return "";
  return (
    '<div class="coach-actions">' +
    b(
      "guess",
      "Eye",
      t("guessMove"),
      "",
      frame === review!.history.length ? "disabled" : "",
    ) +
    b(
      "coach",
      "Compass",
      t(coach.active ? "records" : "analyse"),
      coach.active ? "studying" : "",
    ) +
    "</div>"
  );
}
let g: Game,
  draft: Config,
  selected = -1,
  hint: number[] | null = null,
  table: Table,
  working = false,
  changingPlayback = false,
  received = Date.now(),
  page = "";
const controlled = (c: string) =>
  !g.arena && g.session === robot.session && robot.side === c;
function hall() {
  page = "online";
  arena(async (game) => {
    if (working || table.busy) return;
    working = true;
    try {
      const n = game || (await localApi("state"));
      dlg.close();
      coach.close();
      review = null;
      stopRobot();
      lobby(!game, n);
      await update(n);
      redraw();
      rail();
    } finally {
      working = false;
    }
  }, view);
}
let review: RecordFile | null = null,
  frame = 0;
const mine = (): RecordFile[] =>
  JSON.parse(localStorage.getItem("jadeHistory") || "[]");
const name = (o: { en: string; name: string }) => {
  const i = puzzles.findIndex((p) => p.name === o.name);
  return i >= 0
    ? t("study" + (i + 1))
    : t("opening" + (openings.findIndex((p) => p.name === o.name) + 1));
};
const fmt = (ms: number) =>
  [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
    .map((i) => String(i).padStart(2, "0"))
    .join(":");
const moveText = (m: Step) =>
  han() ? notation(m) : m.piece[1] + " " + square(m.from) + "–" + square(m.to);
const square = (i: number) => "abcdefghi"[i % 9] + (9 - Math.floor(i / 9));
const side = (x: string) => t(x === "r" ? "red" : "black");
function tick() {
  if (!g) return;
  for (let i of [0, 1]) {
    const el = $("#time" + i);
    if (el)
      el.textContent = fmt(
        g.clock[i] +
          (g.rev !== 1 && !g.winner && !g.paused && g.turn === (i ? "b" : "r")
            ? Date.now() - received
            : 0),
      );
  }
}
function header() {
  document.documentElement.lang = prefs.lang === "tw" ? "zh-Hant" : prefs.lang;
  if (table) table.el.setAttribute("aria-label", t("boardKeys"));
  document.documentElement.dir = prefs.lang === "ar" ? "rtl" : "ltr";
  document.body.classList.toggle("western", !han());
  $("header").innerHTML =
    '<button class="logo" data-do="home">弈山河<i>象棋</i></button><nav>' +
    '<span class="dojo-nav">' +
    b("dojo:return", "ChevronLeft", t("back")) +
    "<span></span></span>" +
    b("live", "Swords", t("play"), "active") +
    b("puzzles", "Mountain", t("puzzles")) +
    b("records", "ScrollText", t("records")) +
    b("culture", "BookOpen", t("culture")) +
    '</nav><div class="utilities">' +
    tool("home", "House", "menu") +
    tool("music", prefs.music ? "Music2" : "Music") +
    tool("sound", prefs.sound ? "Volume2" : "VolumeX") +
    tool("full", document.fullscreenElement ? "Minimize" : "Maximize") +
    tool("settings", "Settings") +
    "</div>";
  $("#tools").innerHTML =
    tool("view", "Rotate3D", "perspective") +
    tool("rotate", "RefreshCw") +
    tool("how", "CircleHelp", "how");
  $("[data-do=music]").classList.toggle("off", !prefs.music);
  if (inLobby() && g) paintLobby(g);
  if (journey?.active) journey.heading();
}
function player(c: string) {
  const cpu = g.mode === "cvc" || (g.mode === "pve" && g.side !== c);
  const on = c === g.turn && !g.winner && !g.paused;
  const who = g.arena
    ? esc(c === "r" ? g.arena.red : g.arena.black)
    : controlled(c)
      ? t("modelPlayer")
      : cpu
        ? t(c === "b" ? "zhuge" : "zhao")
        : g.mode === "pve"
          ? t("me")
          : side(c);
  return (
    '<div class="player ' +
    c +
    (on ? " on" : "") +
    '"><div class="portrait"><img alt="" src="/art/' +
    (c === "r" ? "red" : "black") +
    '.webp"><i>' +
    glyph(c + "K") +
    '</i></div><div class="who"><strong>' +
    who +
    "</strong><small>" +
    (controlled(c)
      ? side(c) + " · AI"
      : cpu
        ? t("cpu") + " · " + t("l" + g.level)
        : side(c) + " · " + t("human")) +
    '</small></div><div class="clock"><span id="time' +
    (c === "r" ? 0 : 1) +
    '"></span>' +
    (on
      ? "<small><i></i>" +
        (cpu || controlled(c) ? t("thinking") : t("turn")) +
        "</small>"
      : "") +
    "</div></div>"
  );
}
function moveList(h: Step[], count = h.length) {
  return (
    '<div class="list">' +
    (h.length
      ? h
          .map(
            (m, i) =>
              (i % 2
                ? ""
                : "<em>" + String(i / 2 + 1).padStart(2, "0") + "</em>") +
              b(
                "seek:" + String(i + 1),
                null,
                moveText(m),
                (i === count - 1 ? "latest " : "") + m.piece[0],
              ),
          )
          .join("")
      : '<div class="vacant">' +
        icon("Feather") +
        "<span>" +
        t("empty") +
        "</span></div>") +
    "</div>"
  );
}
function rail() {
  if (journey?.active) return journey.render();
  const { mode, turn, history: h } = g;
  let puzzle = puzzles.find(
    (o) => JSON.stringify(o.board) === JSON.stringify(g.config.board),
  );
  const watch = mode === "cvc";
  let title = g.arena
    ? t(g.arena.role ? "online" : "spectate")
    : robot.session === g.session
      ? t("modelPlayer")
      : puzzle
        ? name(puzzle)
        : t(mode);
  const status = g.winner
    ? g.winner === "draw"
      ? t("draw")
      : side(g.winner) + " " + t("wins")
    : g.paused
      ? t("paused")
      : g.check
        ? t("check")
        : t(turn === "r" ? "redTurn" : "blackTurn");
  $("#rail").innerHTML =
    '<section class="panel"><div class="inset"></div><div class="corners"><i></i><i></i><i></i><i></i></div>' +
    (review
      ? "<h2>" +
        esc(review.name) +
        '</h2><div class="ruleline">' +
        t("replay") +
        " · " +
        '<input id="ply" aria-label="' +
        t("ply") +
        '" type="number" inputmode="numeric" min="0" max="' +
        review.history.length +
        '" value="' +
        frame +
        '"> / ' +
        review.history.length +
        "</div>" +
        trophies(review.history.slice(0, frame)) +
        (coach.active
          ? '<div class="coach-slot">' + coach.html(review, frame) + "</div>"
          : moveList(review.history, frame)) +
        coachActions() +
        '<div class="actions">' +
        b("first", "StepBack", "") +
        b("prev", "ChevronLeft", t("prev")) +
        b("next", "ChevronRight", t("next")) +
        b("last", "StepForward", "") +
        "</div>" +
        b("branch", "Swords", t("branch"), "primary") +
        b("live", "ArrowLeftRight", t("back"), "return-live")
      : '<button class="head" data-do="' +
        (g.arena ? "online" : "new") +
        '">' +
        title +
        icon("ChevronDown") +
        '</button><div class="ruleline">' +
        (puzzle ? t("par").replace("{n}", String(puzzle.par)) : t(g.variant)) +
        "</div>" +
        player(table.flip ? "r" : "b") +
        trophies(h) +
        (robot.session === g.session && !g.arena ? robotPanel() : "") +
        '<div class="score"><div class="scoretop">' +
        icon("ScrollText") +
        "<strong>" +
        t("moves") +
        "</strong><span>" +
        String(Math.ceil(h.length / 2)).padStart(2, "0") +
        " " +
        t("round") +
        "</span></div>" +
        moveList(h) +
        "</div>" +
        player(table.flip ? "b" : "r") +
        (g.arena
          ? '<div class="actions">' +
            b("records", "ScrollText", t("records")) +
            (g.arena.role
              ? g.winner
                ? b("saveCloud", "Save", t("saveCloud"))
                : b("resign", "Flag", t("resign"))
              : b("liveLocal", "House", t("back"))) +
            "</div>" +
            b("online", "Users", t("online"), "primary")
          : '<div class="actions">' +
            b("undo", "Undo2", t("undo"), " ", !h.length ? "disabled" : "") +
            (mode === "pve"
              ? b(
                  "hint",
                  "Lightbulb",
                  t("hint"),
                  "",
                  g.cpu || g.paused || g.winner ? "disabled" : "",
                )
              : b(
                  "pause",
                  g.paused ? "Play" : "Pause",
                  g.paused ? t("continue") : t("pause"),
                )) +
            (watch
              ? b("records", "ScrollText", t("records"))
              : b(
                  "resign",
                  "Flag",
                  t("resign"),
                  "",
                  g.cpu || g.winner || g.paused ? "disabled" : "",
                )) +
            "</div>" +
            b("new", "RefreshCw", t("new"), "primary"))) +
    "</section>";
  const seek = document.querySelector<HTMLInputElement>("#ply");
  if (seek) {
    seek.onchange = () => {
      if (review && Number.isInteger(seek.valueAsNumber))
        view(review, seek.valueAsNumber);
    };
    seek.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === "Enter") seek.blur();
    };
  }
  const list = $(".list");
  if (review) {
    const latest = $(".latest");
    if (latest && list)
      list.scrollTop = latest.offsetTop - list.clientHeight * 0.5;
  } else list.scrollTop = list.scrollHeight;
  $("#caption").innerHTML = review
    ? ""
    : g.paused
      ? b("pause", "Play", t("continue"))
      : g.check || g.winner
        ? "<strong>" + status + "</strong>"
        : "";
  tick();
}
function redraw() {
  if (journey?.active) return journey.draw();
  if (review) {
    const { board, last, arrow } = coach.position(review, frame);
    table.show(board, -1, [], last, arrow);
  } else table.show(g.board, selected, g.legal, g.history.at(-1), hint);
}
async function api(action: string, params: object = {}) {
  if (g?.arena && action !== "start")
    return online(action, { ...params, id: g.arena.id });
  if (g?.arena && action === "start")
    params = { ...params, rev: (await localApi("state")).rev };
  return localApi(action, params);
}
async function localApi(action: string, params: object = {}) {
  if (import.meta.env.VITE_STANDALONE === "1")
    return (await import("./standalone")).standaloneApi(action, params);
  const r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  return data;
}
function configure() {
  table.angle = prefs.angle;
  table.speed = prefs.speed;
  table.film = prefs.film;
  table.resize();
}
async function present(
  board: Board,
  m: Step,
  king?: number,
  watch = false,
  mate = false,
) {
  table.show(board);
  $("#toast").classList.remove("on");
  $("#caption").innerHTML =
    (watch && !g.winner ? b("pause", "Pause", t("pause")) : "") +
    (table.film ? b("skip", "SkipForward", t("skip")) : "");
  const plan = performanceFor(m);
  const lost =
    m.captured?.[1] === "K" ? m.captured : mate ? board[king ?? -1] : null;
  sounds.primeVoice(plan.voice);
  if (lost) sounds.primeVoice(lost + "-fall");
  let alarm = false;
  await table.motion(m, () => sounds.play(m.captured ? "capture" : "move"), {
    watch,
    king,
    mate,
    checkTitle: t("check"),
    cue: (event) => {
      if (event === "voice") sounds.play(plan.voice, true);
      if (event === "reveal") sounds.play("flip");
      if (event === "check") {
        sounds.play("check");
        alarm = true;
      }
      if (event === "fall" && lost) sounds.play(lost + "-fall", true);
      if (event === "shatter") sounds.chimes();
      if (event === "charge") sounds.swell(plan.code[0] === "r");
    },
  });
  return alarm;
}
function theatre() {
  page = "theatre";
  modal(t("theatre"), theatreCards(), "wide theatre");
}
async function perform(id: string) {
  if (working || table.busy) return;
  const { board, step, king, mate } = excerpt(id);
  const scroll = dlg.scrollTop;
  const { film, flip } = table;
  working = true;
  dlg.close();
  try {
    $("main").inert = false;
    table.film = true;
    table.flip = false;
    await present(board, step, king, false, mate);
  } finally {
    working = false;
    $("main").inert = inLobby();
    table.film = film;
    table.flip = flip;
    redraw();
    rail();
    theatre();
    dlg
      .querySelector<HTMLButtonElement>('[data-do="perform:' + id + '"]')
      ?.focus({ preventScroll: true });
    dlg.scrollTop = scroll;
  }
}
async function update(n: Game) {
  const changedRoom = g?.arena?.id !== n.arena?.id;
  if (!changedRoom && g && g.rev === n.rev && g.session === n.session) return;
  received = Date.now();
  const prev = g,
    newGame = changedRoom || !g || g.session !== n.session;
  g = n;
  selected = -1;
  hint = null;
  if (newGame) {
    coach.close();
    review = null;
    table.flip = g.arena?.role === "b" || (g.mode === "pve" && g.side === "b");
  }
  if (review) return;
  if (dlg.open || inLobby()) {
    if (inLobby() && prev) paintLobby(g);
    redraw();
    rail();
    return;
  }
  const m = g.history.at(-1);
  if (prev && newGame && (g.variant === "hidden" || g.variant === "flip")) {
    rail();
    sounds.play("shuffle");
    await table.shuffle(g.board);
  } else if (
    !newGame &&
    !g.paused &&
    prev &&
    m &&
    g.history.length === prev.history.length + 1 &&
    prev.board[m.from] === m.piece
  ) {
    let alarm = false;
    try {
      alarm = await present(
        prev.board,
        m,
        g.board.indexOf(g.turn + "K"),
        g.mode === "cvc",
        !!(m.check && g.winner && g.winner !== "draw" && g.turn !== g.winner),
      );
    } catch (e) {
      console.warn("Animation skipped", e);
      table.film = false;
    }
    if (g.winner && g.winner !== "draw") sounds.play("win");
    else if (g.check && !alarm) sounds.play("check");
  }
  redraw();
  rail();
  if (prev && g.winner === "draw" && !dlg.open) await peace();
  if (prev && g.winner && !dlg.open) result();
}
// The native computer keeps playing while a film is on screen. A pause
// must reach the engine now, even if rendering still owns the board.
async function playback() {
  if (
    changingPlayback ||
    g.mode !== "cvc" ||
    g.winner ||
    journey.active ||
    review ||
    g.arena
  )
    return;
  changingPlayback = true;
  const session = g.session,
    paused = !g.paused;
  if (table.busy) {
    sounds.stopVoice();
    table.finish = true;
  }
  try {
    let snapshot: Game = g;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        snapshot = await localApi("pause", { paused, rev: snapshot.rev });
        break;
      } catch (e) {
        if (!(e instanceof Error) || e.message !== "stale" || attempt) throw e;
        snapshot = await localApi("state");
        if (snapshot.session !== session || snapshot.winner) return;
        if (snapshot.paused === paused) break;
      }
    }
    while (working || table.busy)
      await new Promise((resolve) => setTimeout(resolve, 16));
    if (g.session === session && !g.arena && snapshot.rev > g.rev)
      await update(snapshot);
  } catch {
    toast(t("error"));
  } finally {
    changingPlayback = false;
  }
}
async function action(a: string, data: object = {}) {
  if (working || table.busy) return;
  working = true;
  try {
    if (a === "hint")
      $("#caption").innerHTML = "<strong>" + t("thinking") + "</strong>";
    let n = await api(a, { rev: g?.rev, ...data });
    if (a === "hint") {
      if (n.rev !== g.rev || !n.hint) return;
      selected = -1;
      hint = n.hint;
      redraw();
      toast(
        moveText({ piece: g.board[hint![0]]!, from: hint![0], to: hint![1] }),
      );
    } else {
      if (a === "start" || a === "resign") dlg.close();
      if (a === "start") {
        stopRobot();
        lobby(false, n);
      }
      if (a === "undo") sounds.play("undo");
      await update(n);
    }
  } catch (e) {
    toast(a === "start" ? t("invalid") : t("error"));
    console.error(e);
  } finally {
    working = false;
    if (a === "hint") rail();
  }
}
function pick(i: number) {
  if (journey?.pending) return;
  if (journey?.active) return journey.pick(i);
  if (
    !g ||
    working ||
    review ||
    table.busy ||
    g.paused ||
    g.winner ||
    g.cpu ||
    controlled(g.turn) ||
    (g.arena && g.arena.role !== g.turn) ||
    dlg.open
  )
    return;
  if (i >= 0 && g.legal.some(([f, to]) => f === selected && to === i)) {
    action("move", { from: selected, to: i });
    return;
  }
  if (i >= 0 && g.legal.some(([f, to]) => f === i && to === i)) {
    action("move", { from: i, to: i });
    return;
  }
  selected = i !== selected && g.legal.some(([f]) => i === f) ? i : -1;
  hint = null;
  if (selected !== -1) {
    sounds.play("select");
    const piece = g.board[selected];
    if (piece && !piece.endsWith("?")) {
      const { casting } = performanceFor({
        piece,
        from: selected,
        to: selected,
      });
      sounds.primeVoice(casting);
      sounds.primeVoice(casting + "-capture");
    }
  }
  redraw();
}
function result() {
  page = "result";
  modal(
    g.winner === "draw" ? t("draw") : side(g.winner!) + " " + t("wins"),
    (g.drawReason
      ? '<p class="draw-reason">' + t("draw_" + g.drawReason) + "</p>"
      : "") +
      '<div class="buttons">' +
      (g.arena?.role
        ? b("saveCloud", "Save", t("saveCloud"))
        : b("save", "BookMarked", t("saveGame"))) +
      b("replay", "History", t("replay")) +
      "</div>" +
      (g.arena
        ? b("online", "Users", t("online"), "primary")
        : b("again", "RefreshCw", t("again"), "primary")),
  );
}
function setup() {
  page = "setup";
  const { variant: v, level: l, mode: m, side: s } = draft;
  modal(
    t("new"),
    "<h3>" +
      t("mode") +
      '</h3><div class="buttons modes">' +
      (["pve", "pvp", "cvc"] as const)
        .map((mode, i) =>
          b(
            "mode:" + mode,
            (["Bot", "Users", "Eye"] as const)[i],
            t(mode),
            m === mode ? "chosen" : "",
          ),
        )
        .join("") +
      '</div><div class="buttons network-options">' +
      b("model", "Bot", t("modelPlayer")) +
      b("online", "Users", t("online")) +
      "</div><h3>" +
      (draft.board && v === "standard" ? t("branch") + " · " : "") +
      t("rules") +
      '</h3><div class="buttons">' +
      opts("variant", ["standard", "hidden", "flip", "custom"], v) +
      "</div><p>" +
      t(v + "Info") +
      "</p>" +
      (v === "custom"
        ? b("edit", "SlidersHorizontal", t("edit"), "border")
        : "") +
      (m !== "pvp"
        ? "<h3>" +
          t("level") +
          '</h3><div class="buttons">' +
          opts("level", ["l1", "l2", "l3", "l4", "l5"], "l" + l) +
          "</div>"
        : "") +
      (m === "pve"
        ? "<h3>" +
          t("side") +
          '</h3><div class="buttons">' +
          opts("side", ["red", "black"], s === "r" ? "red" : "black") +
          "</div>"
        : "") +
      b("start", "Swords", t("start"), "primary"),
    "setup",
  );
}
function settings() {
  page = "settings";
  modal(
    t("settings"),
    label(
      "language",
      select("lang", Object.keys(languages), prefs.lang, (k) => languages[k]),
    ) +
      toggle("film", prefs.film, "fx") +
      '<div class="buttons">' +
      b("theatre", "Swords", t("theatre"), "chosen") +
      "</div>" +
      label(
        "speed",
        select(
          "speed",
          ["0.75", "1", "1.5", "2", "3"],
          String(prefs.speed),
          (v) => v + " ×",
        ),
      ) +
      label(
        "perspective",
        '<input id="angle" type="range" min="0" max="50" value="' +
          prefs.angle +
          '">',
      ) +
      "<hr>" +
      toggle("sound", prefs.sound) +
      toggle("voice", prefs.voice) +
      '<div class="battle-cast">' +
      label(
        "battleVoice",
        select(
          "battleVoice",
          casts.map((n) => n.id),
          prefs.battleVoice,
          (id) => {
            const n = casts.find((v) => v.id === id)!;
            return language(n.lang) + " · " + n.name;
          },
        ),
      ) +
      tool("audition", "Play", "audition") +
      "</div>" +
      (hasLocalCast
        ? '<small class="voice-credit">Fish Drama 3 · ' +
          t("synthetic") +
          "</small>"
        : "") +
      toggle("music", prefs.music) +
      label(
        "track",
        select("track", ["1", "2", "3"], String(prefs.track), (v) =>
          t("music" + v),
        ),
      ) +
      label(
        "volume",
        '<input id="volume" type="range" min="0" max="100" value="' +
          Math.round(prefs.volume * 100) +
          '">',
      ),
    "settings",
  );
}
function records() {
  page = "records";
  modal(
    t("records"),
    '<div class="buttons">' +
      b("replay", "History", t("current")) +
      b("save", "Save", t("saveGame")) +
      b("download", "Download", t("export")) +
      '</div><div class="buttons network-options">' +
      b("classics", "LibraryBig", t("classics"), "chosen") +
      b("online", "LockKeyhole", t("cloudBooks")) +
      "</div><h3>" +
      t("opening") +
      '</h3><div class="catalog">' +
      openings.map((o, i) => b("opening:" + i, "BookOpen", name(o))).join("") +
      "</div><h3>" +
      t("mine") +
      '</h3><div class="catalog">' +
      (mine()
        .map((o, i) => b("saved:" + i, "ScrollText", esc(o.name)))
        .join("") || "<p>" + t("none") + "</p>") +
      "</div>",
  );
}
const record = (): RecordFile => ({
  board: g.board,
  config: g.config,
  history: g.history,
  name: new Date().toLocaleString(document.documentElement.lang),
});
function view(r: RecordFile, n = 0) {
  dlg.close();
  lobby(false, g);
  if (review !== r) coach.close();
  review = r;
  frame = Math.min(r.history.length, Math.max(n, 0));
  if (coach.active) void coach.show(r, frame);
  redraw();
  rail();
}
function showOpening(i: number) {
  const o = openings[i],
    board = standard.slice();
  const history = o.moves.map(([from, to]) => {
    let piece = board[from]!,
      captured = board[to];
    board[to] = piece;
    board[from] = null;
    return { from, to, piece, captured };
  });
  view({ board, history, name: name(o) });
}
function info() {
  page = "info";
  modal(
    t("how"),
    ["moveHelp", "standardInfo", "hiddenInfo", "flipInfo"]
      .map(
        (k, i) =>
          "<h3>" +
          t(["standard", "play", "hidden", "flip"][i]) +
          "</h3><p>" +
          t(k) +
          "</p>",
      )
      .join(""),
  );
}
document.addEventListener("click", async (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>(
    "[data-do],[data-launch]",
  );
  if (!btn) return;
  rememberLobby(btn);
  let [k, v] = (btn.dataset.do || btn.dataset.launch)!.split(":");
  if (btn.dataset.launch && k !== "music") sounds.play("select");
  if (k === "close") {
    if (page === "editor") {
      setup();
      return;
    }
    dlg.close();
    return;
  }
  if (k === "pause" && g.mode === "cvc") return playback();
  if (changingPlayback) return;
  if (k === "skip") {
    sounds.stopVoice();
    table.finish = true;
    return;
  }
  if (table.busy) {
    sounds.stopVoice();
    table.finish = true;
    return;
  }
  if (k === "dojo") {
    if (!working) await journey.command(v);
    return;
  }
  if (journey.pending) return;
  if (journey.active) {
    if (k === "home") {
      journey.exit(false);
      if (journey.active) return;
    } else if (
      ![
        "music",
        "view",
        "rotate",
        "full",
        "sound",
        "settings",
        "audition",
        "how",
      ].includes(k)
    )
      return;
  }
  if (dlg.open && page === "editor") {
    editorClick(k, v, (c) => {
      draft = c;
      setup();
    });
    return;
  }
  switch (k) {
    case "journey":
      page = "journey";
      await journey.open();
      break;
    case "coach":
      if (!review || !studyAllowed()) return;
      if (coach.active) coach.close();
      else void coach.show(review, frame);
      rail();
      redraw();
      break;
    case "scan":
      if (review && studyAllowed()) void coach.show(review, frame, true);
      break;
    case "sample":
      if (review && studyAllowed()) view(review, +v);
      break;
    case "forecast":
      if (review && coach.active) coach.seek(+v);
      break;
    case "candidate":
      coach.select(+v);
      break;
    case "guess":
      if (!working && review && studyAllowed()) {
        coach.close();
        await journey.guess(review, frame);
      }
      break;
    case "online":
      hall();
      break;
    case "liveLocal":
      await update(await localApi("state"));
      break;
    case "saveCloud":
      if (g.arena)
        try {
          await online("save", { id: g.arena.id });
          toast(t("saved"));
          hall();
        } catch {
          toast(t("error"));
        }
      break;
    case "model":
      page = "model";
      modelSetup(localApi, async (c) => {
        const before = g;
        await action("start", {
          config: {
            mode: "pvp",
            variant: "standard",
            ...(draft?.variant === "standard" && draft.board
              ? { board: draft.board, turn: draft.turn }
              : {}),
          },
        });
        if (g === before) return -1;
        table.flip = c.side === "r";
        setTimeout(() => {
          rail();
          redraw();
        }, 0);
        return g.session;
      });
      break;
    case "commentary":
      page = k;
      transcript();
      break;
    case "captures":
      page = k;
      captures(review ? review.history.slice(0, frame) : g.history);
      break;
    case "classics":
      page = k;
      await classics(view).catch(() => toast(t("error")));
      break;
    case "branch": {
      if (!review) break;
      const { board, turn } = coach.position(review, frame);
      if (
        board.some((p) => p?.endsWith("?")) ||
        !board.includes("rK") ||
        !board.includes("bK")
      ) {
        toast(t("invalid"));
        break;
      }
      const custom = review.config?.variant === "custom";
      draft = {
        mode: "pve",
        variant: custom ? "custom" : "standard",
        board,
        turn,
        level: 4,
        side: turn,
        ...(custom ? { rules: review.config!.rules } : {}),
      };
      setup();
      break;
    }
    case "home":
      if (working) return;
      sounds.stopVoice();
      lobby(true, g);
      break;
    case "audition":
      sounds.play("rK", true, true);
      break;
    case "resume":
    case "live":
      lobby(false, g);
      coach.close();
      review = null;
      redraw();
      rail();
      break;
    case "new":
      draft = {
        variant: g.variant,
        mode: g.mode,
        side: g.side,
        level: g.level,
        ...(g.variant === "custom"
          ? {
              board: g.config.board,
              rules: g.config.rules,
              turn: g.config.turn,
            }
          : {}),
      };
      setup();
      break;
    case "again": {
      const role = robot.session === g.session ? robot.side : "";
      await action("start", { config: g.config });
      if (role) {
        robot.session = g.session;
        robot.side = role;
        table.flip = role === "r";
        redraw();
        rail();
      }
      break;
    }
    case "mode":
      draft.mode = v;
      setup();
      break;
    case "variant":
      draft = {
        variant: v,
        mode: draft.mode,
        level: draft.level,
        side: draft.side,
        ...(v === "custom"
          ? JSON.parse(localStorage.getItem("jadeRules") || "{}")
          : {}),
      };
      setup();
      break;
    case "side":
      draft.side = v[0];
      setup();
      break;
    case "level":
      draft.level = +v.slice(1);
      setup();
      break;
    case "edit":
      page = "editor";
      edit(draft);
      break;
    case "start":
      if (draft.variant === "custom" && !draft.rules) {
        page = "editor";
        edit(draft);
      } else await action("start", { config: draft });
      break;
    case "gallery":
      page = "gallery";
      gallery(theatre);
      break;
    case "theatre":
      theatre();
      dlg.scrollTop = 0;
      break;
    case "perform":
      await perform(v);
      break;
    case "settings":
      settings();
      break;
    case "music":
    case "sound":
      prefs[k] = !prefs[k];
      if (k === "sound") prefs.voice = prefs.sound;
      if (!prefs.voice) sounds.stopVoice();
      savePrefs();
      sounds.bg();
      header();
      break;
    case "full":
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      break;
    case "view":
      prefs.angle = prefs.angle === 0 ? 24 : 0;
      configure();
      savePrefs();
      break;
    case "rotate":
      table.flip = !table.flip;
      redraw();
      rail();
      break;
    case "hint":
    case "undo":
      await action(k);
      break;
    case "pause":
      await action("pause", { paused: !g.paused });
      break;
    case "resign":
      page = "resign";
      modal(
        t("resign"),
        "<p>" +
          t("lost") +
          '</p><div class="buttons">' +
          b("close", null, t("cancel")) +
          b("yes", "Flag", t("confirm"), "chosen") +
          "</div>",
      );
      break;
    case "yes":
      await action("resign");
      break;
    case "puzzles":
      page = k;
      modal(
        t(k),
        b(
          "journey",
          "Compass",
          t("journey") + " · " + t("dailyThree"),
          "dojo-shortcut",
        ) +
          '<div class="studies">' +
          puzzles
            .map((o, i) =>
              b(
                "puzzle:" + i,
                null,
                "<i>" +
                  String(i + 1).padStart(2, "0") +
                  "</i><strong>" +
                  name(o) +
                  "</strong><small>" +
                  t("par").replace("{n}", String(o.par)) +
                  "</small>",
              ),
            )
            .join("") +
          "</div>",
        "wide",
      );
      break;
    case "puzzle":
      await action("start", {
        config: {
          mode: "pve",
          side: "r",
          level: 4,
          variant: "standard",
          board: puzzles[+v].board,
        },
      });
      break;
    case "records":
      records();
      break;
    case "save":
      localStorage.setItem(
        "jadeHistory",
        JSON.stringify([record(), ...mine()].slice(0, 60)),
      );
      records();
      toast(t("saved"));
      break;
    case "download": {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(record())], { type: "application/json" }),
      );
      a.download = "xiangqi-" + Date.now() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 500);
      break;
    }
    case "opening":
      showOpening(+v);
      break;
    case "saved":
      view(mine()[+v]);
      break;
    case "seek":
      view(review || record(), +v);
      break;
    case "first":
    case "last":
    case "prev":
    case "next":
      if (review)
        view(
          review,
          k === "first"
            ? 0
            : k === "last"
              ? review.history.length
              : frame + (k === "prev" ? -1 : 1),
        );
      break;
    case "replay":
      view(record());
      break;
    case "culture":
      page = "reader";
      openReader();
      break;
    case "how":
      info();
      break;
  }
});
function primeShowcase(e: Event) {
  const id = (e.target as Element)
    .closest<HTMLButtonElement>("[data-do^='perform:']")
    ?.dataset.do?.slice(8);
  if (!id || page !== "theatre") return;
  const demo = excerpt(id);
  sounds.primeVoice(performanceFor(demo.step).voice);
  if (demo.mate && demo.king !== undefined)
    sounds.primeVoice(demo.board[demo.king] + "-fall");
}
for (const trigger of ["pointerover", "focusin"])
  dlg.addEventListener(trigger, primeShowcase);
dlg.addEventListener("change", (e) => {
  const el = e.target as HTMLInputElement;
  if (page === "editor") {
    editorChange(el);
    return;
  }
  if (page !== "settings") return;
  const key = el.id;
  prefs[key] =
    el.type === "checkbox"
      ? el.checked
      : key === "lang" || key === "battleVoice"
        ? el.value
        : key === "volume"
          ? +el.value / 100
          : +el.value;
  if (key === "track") prefs.music = true;
  if (key === "battleVoice" || key === "voice") sounds.stopVoice();
  savePrefs();
  configure();
  sounds.bg();
  header();
  rail();
  if (key === "lang" || key === "track") settings();
});
dlg.addEventListener("click", (e) => {
  if (e.target === dlg) {
    const r = dlg.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dlg.close();
  }
});
addEventListener("jade-track", () => {
  if (inLobby()) paintLobby(g);
});
document.addEventListener("fullscreenchange", header);
addEventListener("keydown", (e) => {
  if (dlg.open || menuKeys(e) || !table || !g) return;
  if (
    e.key === " " &&
    table.busy &&
    g.mode === "cvc" &&
    !journey.active &&
    !review &&
    !g.winner
  ) {
    e.preventDefault();
    if (!e.repeat) void playback();
    return;
  }
  if ((e.key === " " || e.key === "Escape") && table.busy) {
    e.preventDefault();
    sounds.stopVoice();
    table.finish = true;
    return;
  }
  if (journey.pending) return;
  // With the board focused, arrows inspect the displayed variation. Outside
  // the board they still step through the actual score sheet.
  if (table.keyboard(e)) return;
  if (journey.active) {
    if (e.key === "Escape") journey.exit();
    if (e.key === "h" && !e.repeat)
      document
        .querySelector<HTMLButtonElement>('[data-do="dojo:hint"]')
        ?.click();
    return;
  }
  if (e.key === "Escape") {
    coach.close();
    review = null;
    pick(-1);
    redraw();
    rail();
  }
  if (
    !review &&
    g.mode === "cvc" &&
    e.key === " " &&
    !g.winner &&
    document.activeElement?.tagName !== "BUTTON"
  ) {
    e.preventDefault();
    if (!e.repeat) void playback();
    return;
  }
  if (review && e.key.startsWith("Arrow"))
    view(review, frame + (e.key === "ArrowRight" ? 1 : -1));
  if (g && !review && g.mode === "pve" && e.key === "h") action("hint");
});
async function boot() {
  const [data] = await Promise.all([
    api("state"),
    document.fonts.load("40px Brush"),
    preparePortraits().catch((e) => console.warn("Using carved portraits", e)),
  ]);
  table = new Table($("#stage"), pick);
  let returnLobby = false;
  journey = new Journey(
    table,
    () => {
      returnLobby = inLobby();
      dlg.close();
      lobby(false, g);
    },
    () => {
      redraw();
      rail();
      lobby(returnLobby, g);
    },
    present,
  );
  configure();
  header();
  await update(data);
  await table.prepareStage().catch((e) => console.warn("Stage warm-up", e));
  const direct = /^#(?:play$|history(?:\/|$)|theatre$|gallery$)/.test(
    location.hash,
  );
  lobby(!direct, g);
  welcome(direct || /^#(?:journey$|trial\/)/.test(location.hash));
  const linkedStage = () => {
    if (working || table.busy || journey.active || journey.pending) return;
    const trial = /^#trial\/(\d+)(\/mirror)?$/.exec(location.hash);
    if (location.hash === "#journey" || trial) {
      page = "journey";
      void journey.open(trial ? Number(trial[1]) : undefined, !!trial?.[2]);
    } else if (location.hash === "#classics") {
      page = "classics";
      void classics(view).catch(() => toast(t("error")));
    } else if (location.hash === "#online") hall();
    else if (location.hash === "#theatre") theatre();
    else if (location.hash === "#gallery") {
      page = "gallery";
      gallery(theatre);
    } else {
      const link = /^#history(?:\/([a-z]+)(?:\/(text|story))?)?$/.exec(
        location.hash,
      );
      if (!link) return;
      const chapter = chapters.findIndex((c) => c.id === link[1]);
      page = "reader";
      openReader(
        chapter < 0
          ? undefined
          : {
              chapter,
              edition: link[2] === "text" ? "text" : "story",
            },
      );
    }
  };
  linkedStage();
  window.addEventListener("hashchange", linkedStage);
  dlg.addEventListener("close", () => {
    if (page === "settings") sounds.stopVoice();
    focusLobby();
    if (
      !working &&
      (location.hash === "#journey" ||
        /^#trial\/\d+(?:\/mirror)?$/.test(location.hash) ||
        location.hash === "#classics" ||
        location.hash === "#online" ||
        location.hash === "#theatre" ||
        location.hash === "#gallery" ||
        /^#history(?:\/|$)/.test(location.hash))
    )
      history.replaceState(null, "", location.pathname + location.search);
  });
  setInterval(tick, 500);
  let poll = false,
    lastNet = 0;
  setInterval(async () => {
    if (
      journey.active ||
      journey.pending ||
      changingPlayback ||
      working ||
      table.busy ||
      poll ||
      document.hidden ||
      inLobby()
    )
      return;
    const before = g;
    const valid = () =>
      !journey.active &&
      !journey.pending &&
      g === before &&
      !working &&
      !table.busy &&
      !dlg.open &&
      !review &&
      !inLobby() &&
      !document.hidden &&
      !g.paused &&
      !g.winner &&
      controlled(g.turn);
    if (valid())
      void decide(localApi, g, valid, (from, to) =>
        action("move", { from, to }),
      );
    if (
      g.arena &&
      (g.winner ||
        (dlg.open && page === "online") ||
        Date.now() - lastNet < 1550)
    )
      return;
    if (g.arena) lastNet = Date.now();
    poll = true;
    const rev = g.rev;
    try {
      const data = await api("state", { since: g.rev });
      if (
        !data.same &&
        !changingPlayback &&
        !working &&
        !table.busy &&
        !inLobby() &&
        !journey.active &&
        !journey.pending &&
        before === g &&
        rev === g.rev
      ) {
        working = true;
        try {
          await update(data);
        } finally {
          working = false;
        }
      }
    } catch {
      toast(t("error"));
    } finally {
      poll = false;
    }
  }, 380);
}
boot().catch((e) => {
  failed();
  console.error(e);
});
