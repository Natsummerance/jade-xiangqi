import { lineUrl, casts } from "./dubbing";
import {
  createElement,
  BookOpen,
  House,
  ScrollText,
  Swords,
  Settings,
  Volume2,
  VolumeX,
  Music,
  Music2,
  Maximize,
  Minimize,
  X,
  Lightbulb,
  Undo2,
  Flag,
  RotateCw,
  RefreshCw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Play,
  Pause,
  CircleHelp,
  SkipForward,
  NotebookPen,
  Earth,
  ArrowLeftRight,
  Layers,
  LibraryBig,
  Bot,
  Users,
  SlidersHorizontal,
  Crown,
  Save,
  Download,
  StepBack,
  StepForward,
  Compass,
  Mountain,
  History,
  Plus,
  CircleUserRound,
  Timer,
  Grid3x3,
  Eye,
  Leaf,
  Rotate3D,
  LockKeyhole,
  Feather,
  Map,
  BookMarked,
} from "lucide";
import zh from "./zh.json";
const icons = {
  BookOpen,
  House,
  ScrollText,
  Swords,
  Settings,
  Volume2,
  VolumeX,
  Music,
  Music2,
  Maximize,
  Minimize,
  X,
  Lightbulb,
  Undo2,
  Flag,
  RotateCw,
  RefreshCw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Play,
  Pause,
  CircleHelp,
  SkipForward,
  NotebookPen,
  Earth,
  ArrowLeftRight,
  Layers,
  LibraryBig,
  Bot,
  Users,
  SlidersHorizontal,
  Crown,
  Save,
  Download,
  StepBack,
  StepForward,
  Compass,
  Mountain,
  History,
  Plus,
  CircleUserRound,
  Timer,
  Grid3x3,
  Eye,
  Leaf,
  Rotate3D,
  LockKeyhole,
  Feather,
  Map,
  BookMarked,
};
export const $ = <E extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<E>(s)!;
export const icon = (i: keyof typeof icons) =>
  createElement(icons[i]).outerHTML;
export const languages: Record<string, string> = {
  zh: "简体中文",
  tw: "繁體中文",
  en: "English",
  fr: "Français",
  ru: "Русский",
  it: "Italiano",
  es: "Español",
  ja: "日本語",
  de: "Deutsch",
  ar: "العربية",
};
export const prefs = {
  lang: "zh",
  music: true,
  sound: true,
  voice: true,
  battleVoice: "ink",
  film: !matchMedia("(prefers-reduced-motion)").matches,
  angle: 24,
  speed: 1,
  volume: 0.55,
  track: 1,
  ...JSON.parse(localStorage.getItem("jadePrefs") || "{}"),
};
if (!casts.some((n) => n.id === prefs.battleVoice))
  prefs.battleVoice = casts[0].id;
const files = import.meta.glob("./*.json", {
  eager: true,
  import: "default",
}) as Record<string, Record<string, string>>;
export function t(k: string): string {
  return (
    files["./" + prefs.lang + ".json"]?.[k] || zh[k as keyof typeof zh] || k
  );
}
export function han() {
  return ["zh", "tw", "ja"].includes(prefs.lang);
}
export const savePrefs = () =>
  localStorage.setItem("jadePrefs", JSON.stringify(prefs));
export const button = (
  id: string,
  i: keyof typeof icons | null,
  text = "",
  cls = "",
  extra = "",
) =>
  '<button type="button" data-do="' +
  id +
  '" class="' +
  cls +
  '" ' +
  extra +
  ">" +
  (i ? icon(i) : "") +
  (text ? "<span>" + text + "</span>" : "") +
  "</button>";
export const tool = (id: string, i: keyof typeof icons, key = id) =>
  button(
    id,
    i,
    "",
    "tool",
    'title="' + t(key) + '" aria-label="' + t(key) + '"',
  );
export function opts(key: string, list: string[], selected: string) {
  return list
    .map((i) =>
      button(key + ":" + i, null, t(i), i === selected ? "chosen" : ""),
    )
    .join("");
}
export function select(
  key: string,
  list: string[],
  val: string,
  format: (v: string) => string = t,
) {
  return (
    '<select id="' +
    key +
    '">' +
    list
      .map(
        (i) =>
          '<option value="' +
          i +
          '" ' +
          (i === val ? "selected" : "") +
          ">" +
          format(i) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
export const label = (k: string, v: string) =>
  "<label><span>" + t(k) + "</span>" + v + "</label>";
export const toggle = (key: string, val: boolean, title = key) =>
  label(
    title,
    '<input type="checkbox" id="' + key + '" ' + (val ? "checked" : "") + ">",
  );
export const dlg = $<HTMLDialogElement>("dialog");
export function modal(name: string, body: string, cls = "") {
  const keep = dlg.open ? dlg.scrollTop : 0;
  dlg.className = cls;
  dlg.innerHTML =
    '<div class="modalHead"><h2>' +
    name +
    "</h2>" +
    tool("close", "X") +
    "</div>" +
    body;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = keep;
}
let to = 0;
export function toast(text: string) {
  $("#toast").textContent = text;
  $("#toast").classList.add("on");
  clearTimeout(to);
  to = window.setTimeout(() => $("#toast").classList.remove("on"), 2800);
}
const music = new Audio();
let spoken: HTMLAudioElement | undefined;
// Start network I/O while a piece is selected, without playing anything
// until the choreographed cue. Keep just a few recent short clips.
const standby = new globalThis.Map<string, HTMLAudioElement>();

let synth: AudioContext | undefined;
let bufferedVoice: AudioBufferSourceNode | undefined;
const samples = new globalThis.Map<string, AudioBuffer>();
function prepareSounds() {
  if (!window.AudioContext) return;
  try {
    const ctx = (synth ??= new AudioContext({ latencyHint: "interactive" }));
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    for (const name of ["capture", "move", "check", "flip"]) {
      void fetch("/audio/" + name + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => samples.set(name, buffer))
        .catch(() => {});
    }
  } catch {
    /* Streaming audio remains available if Web Audio is unavailable. */
  }
}
export const sounds = {
  ready: false,
  reading: false,
  primeVoice(name: string) {
    if (!prefs.voice || !prefs.volume || this.reading) return;
    const url = lineUrl(name, prefs.battleVoice);
    if (!url || standby.has(url)) return;
    const audio = new Audio(url);
    audio.preload = "auto";
    audio.onerror = () => {
      if (standby.get(url) === audio) standby.delete(url);
    };
    if (standby.size >= 8) standby.delete(standby.keys().next().value!);
    standby.set(url, audio);
  },
  stopVoice() {
    bufferedVoice?.stop();
    bufferedVoice = undefined;
    spoken?.pause();
    spoken = undefined;
  },
  narration(active: boolean) {
    this.reading = active;
    if (active) this.stopVoice();
    this.bg();
  },
  bg() {
    if (!prefs.music) {
      music.pause();
      return;
    }
    if (!this.ready) return;
    music.volume = prefs.volume * (this.reading ? 0.085 : 0.45);
    const src = "/audio/bgm-" + prefs.track + ".mp3";
    if (!music.src.endsWith(src)) music.src = src;
    if (music.paused) music.play().catch(() => {});
  },
  chimes() {
    if (!synth || !prefs.sound || !prefs.volume || !this.ready) return;
    const start = synth.currentTime;
    for (const [i, f] of [
      73.42, 146.83, 293.66, 440, 587.33, 880, 1174.66, 1760,
    ].entries()) {
      const when = start + 0.013 * i * i;
      const osc = synth.createOscillator(),
        level = synth.createGain();
      osc.frequency.setValueAtTime(f, when);
      osc.frequency.exponentialRampToValueAtTime(
        f * (i < 2 ? 0.54 : 1.003),
        when + 0.66,
      );
      level.gain.setValueAtTime(0, when);
      level.gain.linearRampToValueAtTime(
        prefs.volume * (i < 2 ? 0.31 : 0.09),
        when + 0.009,
      );
      level.gain.exponentialRampToValueAtTime(0.00001, when + 1.62);
      osc.connect(level).connect(synth.destination);
      osc.start(when);
      osc.stop(when + 1.64);
    }
  },
  swell(sun: boolean) {
    if (!prefs.sound || !prefs.volume || !this.ready || !synth) return;
    if (synth.state === "suspended") void synth.resume().catch(() => {});
    const t = synth.currentTime;
    for (const f of sun ? [92, 138, 276] : [73.42, 146.83, 220]) {
      const v = synth.createOscillator(),
        gain = synth.createGain();
      v.type = "sine";
      v.frequency.setValueAtTime(f, t);
      v.frequency.exponentialRampToValueAtTime(
        f * 3.98,
        t + 0.53 / prefs.speed,
      );
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(
        0.058 * prefs.volume,
        t + 0.29 / prefs.speed,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62 / prefs.speed);
      v.connect(gain).connect(synth.destination);
      v.start(t);
      v.stop(t + 0.64 / prefs.speed);
    }
  },
  play(name: string, voice = false, preview = false) {
    if (!preview && !(voice ? prefs.voice : prefs.sound)) return;
    const buffer = !voice && samples.get(name);
    if (synth?.state === "running" && buffer) {
      const t = synth.currentTime;
      const source = synth.createBufferSource(),
        mix = synth.createGain();
      source.buffer = buffer;
      mix.gain.value = prefs.volume;
      source.connect(mix).connect(synth.destination);
      source.start(t);
      if (name === "capture") {
        const drum = synth.createOscillator(),
          gain = synth.createGain();
        drum.frequency.setValueAtTime(136, t);
        drum.frequency.exponentialRampToValueAtTime(45, t + 0.119);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.32, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        drum.connect(gain).connect(mix);
        drum.start(t);
        drum.stop(t + 0.33);
      }
      return;
    }
    const url = voice
      ? lineUrl(name, prefs.battleVoice)
      : "/audio/" + name + ".mp3";
    if (!url || (voice && this.reading)) return;
    const audio = (voice && standby.get(url)) || new Audio(url);
    if (voice) {
      standby.delete(url);
      this.stopVoice();
      spoken = audio;
    }
    audio.volume = prefs.volume;
    audio.play().catch(async (error) => {
      // Some mobile browsers require a new audio element to start inside
      // the tap itself. The stage cues arrive later, after camera motion.
      const ctx = synth;
      if (error?.name !== "NotAllowedError" || ctx?.state !== "running") return;
      try {
        const response = await fetch(url);
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        if (voice && (spoken !== audio || this.reading)) return;
        const source = ctx.createBufferSource();
        const volume = ctx.createGain();
        volume.gain.value = prefs.volume;
        source.buffer = buffer;
        source.connect(volume).connect(ctx.destination);
        if (voice) bufferedVoice = source;
        source.start();
      } catch {
        /* A missing sound must not interrupt a move. */
      }
    });
  },
};
music.onended = () => {
  prefs.track = (prefs.track % 3) + 1;
  sounds.bg();
  savePrefs();
  dispatchEvent(new Event("jade-track"));
};
function unlock() {
  if (!sounds.ready) {
    sounds.ready = true;
    prepareSounds();
  }
  if (synth?.state === "suspended") void synth.resume().catch(() => {});
  sounds.bg();
}
for (const event of ["keydown", "pointerdown", "touchend", "click"])
  addEventListener(event, unlock, { once: true, passive: true });
