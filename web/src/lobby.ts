import { breeze } from "./breeze";
import "./lobby.css";
import { $, t, prefs, icon, dlg, sounds } from "./ui";
import type { Game } from "./common";

const scene = $<HTMLElement>("#lobby");
const intro = $<HTMLElement>("#loading");
export const inLobby = () => document.body.classList.contains("in-lobby");
let skipped = false;
let loaded = false;
let last: string | undefined;
const opening = performance.now();
const short = matchMedia("(prefers-reduced-motion: reduce)").matches;
const leaveIntro = () => {
  if (!loaded || !intro.isConnected) return;
  intro.classList.add("lift");
  intro.inert = true;
  scene.inert = !inLobby();
  setTimeout(() => intro.remove(), short ? 0 : 390);
};
function skip() {
  skipped = true;
  leaveIntro();
}
intro.addEventListener("click", skip);
export function welcome(quick: boolean) {
  loaded = true;
  intro.querySelector("small")!.textContent = t("skip");
  const remaining =
    quick || skipped || short
      ? 0
      : Math.max(0, 2110 - (performance.now() - opening));
  if (remaining) setTimeout(leaveIntro, remaining);
  else leaveIntro();
}
export function failed() {
  intro.classList.add("failed");
  intro.innerHTML =
    "<p>" + t("loadFailed") + "</p><button>" + t("retry") + "</button>";
  intro.querySelector("button")!.onclick = () => location.reload();
}
const item = (
  id: string,
  title: string,
  glyph: Parameters<typeof icon>[0],
  cl = "",
) =>
  '<button data-launch="' +
  id +
  '" class="' +
  cl +
  '">' +
  icon(glyph) +
  "<span>" +
  t(title) +
  '</span><i aria-hidden="true"></i></button>';
const utility = (
  action: string,
  i: Parameters<typeof icon>[0],
  label = action,
) =>
  '<button data-launch="' +
  action +
  '" title="' +
  t(label) +
  '" aria-label="' +
  t(label) +
  '">' +
  icon(i) +
  "</button>";

export function paintLobby(g?: Game) {
  const resume =
    g &&
    !g.winner &&
    (g.history.length > 0 ||
      g.rev > 1 ||
      g.variant !== "standard" ||
      g.mode !== "pve" ||
      !!g.config.board);
  const selected = scene.contains(document.activeElement)
    ? (document.activeElement as HTMLElement).dataset.launch
    : null;
  scene.setAttribute("aria-label", t("menu"));
  const motes = Array.from(
    { length: 28 },
    (_, i) =>
      '<i style="--x:' +
      ((83 * i + 29) % 100) +
      "%;--y:" +
      ((57 * i + 5) % 100) +
      "%;--d:" +
      ((i % 7) + 8) +
      "s;--s:-" +
      i * 0.82 +
      's"></i>',
  ).join("");
  if (!scene.firstElementChild)
    scene.innerHTML =
      '<div class="world" aria-hidden="true"></div><div class="sparks" aria-hidden="true">' +
      motes +
      "</div>";
  scene
    .querySelectorAll(".lobby-tools,.court,.song")
    .forEach((el) => el.remove());
  scene.insertAdjacentHTML(
    "beforeend",
    '<div class="lobby-tools">' +
      utility("music", prefs.music ? "Music2" : "Music") +
      utility("how", "CircleHelp") +
      utility("settings", "Settings") +
      "</div>" +
      '<div class="court"><div class="wordmark" dir="ltr"><h1 aria-label="弈山河"><span>弈</span><span>山</span><span>河</span></h1><i>象棋</i></div>' +
      '<div class="roman" lang="en" dir="ltr">JADE XIANGQI</div>' +
      '<div class="paths" role="group" aria-label="' +
      t("menu") +
      '">' +
      (resume
        ? item("resume", "resumeGame", "Play", "major") +
          item("new", "new", "Plus")
        : item("new", "start", "Play", "major")) +
      item("online", "online", "Users") +
      item("journey", "journey", "Compass", "journey-link") +
      item("puzzles", "puzzles", "Mountain") +
      item("records", "records", "ScrollText") +
      item("theatre", "theatre", "Swords") +
      item("culture", "culture", "BookOpen") +
      '</div></div><button class="song" data-launch="music" aria-label="' +
      t("music") +
      '" aria-pressed="' +
      prefs.music +
      '"><span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
      t("music" + prefs.track) +
      "</button>",
  );
  if (selected)
    scene
      .querySelector<HTMLButtonElement>('[data-launch="' + selected + '"]')
      ?.focus({ preventScroll: true });
}
export function lobby(on: boolean, g: Game) {
  document.body.classList.toggle("in-lobby", on);
  $("main").inert = $("header").inert = on;
  scene.inert = !on || !loaded;
  breeze(scene, on);
  if (on) {
    paintLobby(g);
    if (loaded)
      scene
        .querySelector<HTMLButtonElement>(".major")
        ?.focus({ preventScroll: true });
  }
}
export function rememberLobby(b: HTMLButtonElement) {
  if (b.dataset.launch) last = b.dataset.launch;
}
export function focusLobby() {
  if (inLobby() && !dlg.open && last)
    scene
      .querySelector<HTMLButtonElement>('[data-launch="' + last + '"]')
      ?.focus({ preventScroll: true });
}
export function menuKeys(e: KeyboardEvent) {
  if (intro.isConnected && !intro.inert) {
    if (e.key === "Enter" || e.key === "Escape" || e.key === " ") {
      e.preventDefault();
      skip();
    }
    return true;
  }
  if (!inLobby() || document.body.classList.contains("cinema")) return false;
  const list = Array.from(
    scene.querySelectorAll<HTMLButtonElement>(".paths button"),
  );
  if (!list.length) return true;
  const current = list.indexOf(document.activeElement as HTMLButtonElement);
  const step = ["ArrowDown", "ArrowRight"].includes(e.key)
    ? 1
    : ["ArrowUp", "ArrowLeft"].includes(e.key)
      ? -1
      : 0;
  if (step || ["Home", "End"].includes(e.key)) {
    e.preventDefault();
    const to =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? list.length - 1
          : current === -1
            ? step > 0
              ? 0
              : list.length - 1
            : (current + step + list.length) % list.length;
    list[to].focus();
    if (!e.repeat) sounds.play("select");
  } else if (e.key === "Enter" && !scene.contains(document.activeElement)) {
    e.preventDefault();
    list[0].click();
  }
  return true;
}
