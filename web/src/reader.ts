import "./reader.css";
import { narrators, narrationUrl } from "./dubbing";
import { chaptersFor } from "./chronicles";
import { passagesFor } from "./chronicles/folios";
import yue from "./chronicles/yue.json";
import {
  editionLabels,
  escapeText,
  followNote,
  studyPage,
} from "./reader-study";
import { dlg, icon, languages, modal, prefs, sounds, t } from "./ui";

const names: Record<string, string> = { ...languages, yue: "粵語" };
const cantonese: Record<string, { story: string; recital: string }> = yue;
const labels: Record<string, string[]> = {
  zh: [
    "朗读声线",
    "开始朗读",
    "暂停朗读",
    "上一章",
    "下一章",
    "朗读进度",
    "朗读速度",
    "正在载入录音…",
    "本章暂无这条声线的录音",
    "录音暂时无法播放，请重试",
    "章节目录",
  ],
  tw: [
    "朗讀聲線",
    "開始朗讀",
    "暫停朗讀",
    "上一章",
    "下一章",
    "朗讀進度",
    "朗讀速度",
    "正在載入錄音…",
    "本章尚無這條聲線的錄音",
    "錄音暫時無法播放，請重試",
    "章節目錄",
  ],
  en: [
    "Narrator",
    "Read aloud",
    "Pause narration",
    "Previous chapter",
    "Next chapter",
    "Listening progress",
    "Reading speed",
    "Loading audio…",
    "No recording for this voice",
    "Audio unavailable. Please try again.",
    "Chapters",
  ],
  fr: [
    "Voix",
    "Écouter",
    "Mettre en pause",
    "Chapitre précédent",
    "Chapitre suivant",
    "Progression de la lecture",
    "Vitesse de lecture",
    "Chargement de l’audio…",
    "Pas d’enregistrement pour cette voix",
    "Lecture impossible. Réessayez.",
    "Sommaire",
  ],
  ru: [
    "Голос",
    "Слушать",
    "Приостановить",
    "Предыдущая глава",
    "Следующая глава",
    "Ход чтения",
    "Скорость чтения",
    "Загрузка аудио…",
    "Нет записи этим голосом",
    "Не удалось воспроизвести запись. Повторите попытку.",
    "Главы",
  ],
  it: [
    "Voce",
    "Ascolta",
    "Pausa",
    "Capitolo precedente",
    "Capitolo successivo",
    "Avanzamento",
    "Velocità di lettura",
    "Caricamento audio…",
    "Voce non disponibile per questo brano",
    "Audio non disponibile. Riprova.",
    "Capitoli",
  ],
  es: [
    "Voz",
    "Escuchar",
    "Pausar",
    "Capítulo anterior",
    "Capítulo siguiente",
    "Progreso de la lectura",
    "Velocidad de lectura",
    "Cargando audio…",
    "Sin grabación con esta voz",
    "No se pudo reproducir el audio. Vuelve a intentarlo.",
    "Capítulos",
  ],
  ja: [
    "朗読音声",
    "朗読を再生",
    "一時停止",
    "前の章",
    "次の章",
    "再生位置",
    "再生速度",
    "音声を読み込み中…",
    "この声での録音はありません",
    "音声を再生できません。もう一度お試しください。",
    "目次",
  ],
  de: [
    "Stimme",
    "Vorlesen",
    "Pausieren",
    "Vorheriges Kapitel",
    "Nächstes Kapitel",
    "Wiedergabeposition",
    "Lesetempo",
    "Audio wird geladen…",
    "Keine Aufnahme mit dieser Stimme",
    "Wiedergabe fehlgeschlagen. Bitte erneut versuchen.",
    "Kapitel",
  ],
  ar: [
    "صوت الراوي",
    "استمع",
    "إيقاف مؤقت",
    "الفصل السابق",
    "الفصل التالي",
    "موضع الاستماع",
    "سرعة القراءة",
    "جارٍ تحميل الصوت…",
    "لا يتوفر تسجيل بهذا الصوت",
    "تعذّر تشغيل التسجيل. حاول مجددًا.",
    "الفصول",
  ],
};

const speechNames: Record<string, string[]> = {
  zh: ["普通话", "粤语", "法语", "英语"],
  tw: ["普通話", "粵語", "法語", "英語"],
  en: ["Mandarin", "Cantonese", "French", "English"],
  fr: ["mandarin", "cantonais", "français", "anglais"],
  ru: ["путунхуа", "кантонский", "французский", "английский"],
  it: ["mandarino", "cantonese", "francese", "inglese"],
  es: ["mandarín", "cantonés", "francés", "inglés"],
  ja: ["標準中国語", "広東語", "フランス語", "英語"],
  de: ["Mandarin", "Kantonesisch", "Französisch", "Englisch"],
  ar: ["الماندرين", "الكانتونية", "الفرنسية", "الإنجليزية"],
};
export const language = (code: string) =>
  (speechNames[prefs.lang] || speechNames.en)[
    ["zh", "yue", "fr", "en"].indexOf(code)
  ] || code;

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const time = (s: number) => pad(s / 60) + ":" + pad(s % 60);
const clamp = (p: number) =>
  Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 0;
const key = "jadeChronicle";
const speeds = [0.75, 1, 1.25, 1.5, 2];
type Bookmark = {
  chapter?: string;
  study?: boolean;
  voice?: string;
  speed?: number;
  positions?: Record<string, number>;
};
function recall(): Bookmark {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}") || {};
  } catch {
    return {};
  }
}
let cleanup: (() => void) | undefined;

export function openReader(start?: {
  chapter: number;
  edition: "story" | "text";
}) {
  cleanup?.();
  const [
    narrator,
    listen,
    pause,
    prev,
    next,
    position,
    rate,
    loading,
    missing,
    failed,
    toc,
  ] = labels[prefs.lang] || labels.en;
  const chapters = chaptersFor(prefs.lang);
  const saved = recall();
  const editions = editionLabels(prefs.lang);
  const initial =
    start && Number.isInteger(start.chapter) && chapters[start.chapter]
      ? start
      : undefined;
  let study = initial ? initial.edition === "text" : saved.study === true;
  const trackId = () => (study ? "text" : "") + chapters[index].id;
  const positions: Record<string, number> = { ...saved.positions };
  let index =
    initial?.chapter ??
    Math.max(
      0,
      chapters.findIndex((c) => c.id === saved.chapter),
    );
  const control = (
    action: string,
    name: string,
    glyph: Parameters<typeof icon>[0],
  ) =>
    `<button type="button" data-read="${action}" aria-label="${escapeText(name)}" title="${escapeText(name)}">${icon(glyph)}</button>`;
  modal(
    t("history"),
    `
    <section class="folio-list" aria-label="${toc}">
      ${chapters
        .map(
          (
            chapter,
            i,
          ) => `<button type="button" data-chapter="${i}" aria-controls="folio-page">
        <i aria-hidden="true">${pad(i + 1)}</i><span><small>${escapeText(chapter.period)}</small>
        <strong>${escapeText(chapter.title)}</strong></span>
      </button>`,
        )
        .join("")}
    </section>
    <div class="folio-leaf">
      <div class="folio-modes">
        <button type="button" data-edition="story" aria-controls="folio-page">${icon("BookOpen")}${editions.story}</button>
        <button type="button" data-edition="text" aria-controls="folio-page">${icon("ScrollText")}${editions.study}</button>
      </div>
      <article id="folio-page" tabindex="0" aria-labelledby="folio-title"></article>
    </div>
    <section class="folio-player" aria-label="${narrator}">
      <label class="folio-voice">${icon("Volume2")}<span><bdi>Fish Drama 3</bdi> · ${escapeText(t("synthetic"))}</span>
        <select aria-label="${narrator}"></select>${icon("ChevronDown")}
      </label>
      <div class="folio-controls">
        ${control("prev", prev, "StepBack")}${control("toggle", listen, "Play")}${control("next", next, "StepForward")}
      </div>
      <div class="folio-track">
        <div class="folio-panel"><span role="status" aria-live="polite"></span><bdi dir="ltr" class="folio-time"></bdi></div>
        <input type="range" aria-label="${position}" min="0" max="1000" step="1" value="0" dir="ltr">
      </div>
      <label class="folio-rate"><select aria-label="${rate}" title="${rate}" dir="ltr">
        ${speeds.map((s) => `<option value="${s}">${s}×</option>`).join("")}
      </select>${icon("ChevronDown")}</label>
    </section>`,
    "folio",
  );
  const find = <E extends HTMLElement = HTMLElement>(selector: string) =>
    dlg.querySelector<E>(selector)!;
  find(".modalHead h2").id = "folio-label";
  dlg.setAttribute("aria-labelledby", "folio-label");
  const list = find(".folio-list");
  const entries = Array.from(list.querySelectorAll("button"));
  const page = find("#folio-page");
  const storyButton = find<HTMLButtonElement>('[data-edition="story"]');
  const studyButton = find<HTMLButtonElement>('[data-edition="text"]');
  const select = find<HTMLSelectElement>(".folio-voice select");
  for (const voice of narrators)
    select.add(new Option(voice.name + " · " + language(voice.lang), voice.id));
  if (narrators.some((v) => v.id === saved.voice)) select.value = saved.voice!;

  const speed = find<HTMLSelectElement>(".folio-rate select");
  const progress = find<HTMLInputElement>(".folio-track input");
  const status = find(".folio-track [role=status]");
  const clock = find(".folio-time");
  const before = find<HTMLButtonElement>('[data-read="prev"]');
  const after = find<HTMLButtonElement>('[data-read="next"]');
  const toggle = find<HTMLButtonElement>('[data-read="toggle"]');
  speed.value = String(speeds.includes(saved.speed ?? 0) ? saved.speed : 1);
  const controller = new AbortController();
  const { signal } = controller;
  let media: HTMLAudioElement | undefined;
  let request = 0;
  let ratio = 0;
  let active = false;
  // Keep the user's play/pause intent across consecutive asynchronous voice changes.
  let resumeOnLoad = false;
  let transcript = false;
  const write = () => {
    positions[trackId()] = ratio;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          chapter: chapters[index].id,
          study,
          voice: select.value,
          speed: +speed.value,
          positions,
        }),
      );
    } catch {
      /* Private browsing may block storage. */
    }
  };
  const readout = () => {
    const duration = media?.duration;
    const known = !!duration && Number.isFinite(duration);
    progress.disabled = !known;
    progress.value = String(ratio * 1000);
    progress.style.setProperty("--listened", ratio * 100 + "%");
    clock.textContent = known
      ? time(duration * ratio) + " / " + time(duration)
      : "–:––";
    progress.setAttribute("aria-valuetext", clock.textContent);
  };
  const playing = (on: boolean) => {
    if (active === on) return;
    active = on;
    sounds.narration(on);
    toggle.innerHTML = icon(on ? "Pause" : "Play");
    toggle.title = on ? pause : listen;
    toggle.setAttribute("aria-label", toggle.title);
  };
  const release = () => {
    const old = media;
    media = undefined;
    if (old) {
      old.pause();
      old.removeAttribute("src");
      old.load();
    }
    playing(false);
  };
  const play = async () => {
    const current = media;
    if (!current) return;
    resumeOnLoad = true;
    if (current.error) current.load();
    try {
      await current.play();
    } catch (error) {
      if (
        current === media &&
        !(error instanceof DOMException && error.name === "AbortError")
      ) {
        resumeOnLoad = false;
        playing(false);
        status.textContent = failed;
      }
    }
  };
  const load = async (resume = false) => {
    const serial = ++request;
    release();
    readout();
    const kind = study ? editions.excerpt : editions.full;
    const title = study
      ? passagesFor(prefs.lang)[index].work
      : chapters[index].title;
    const caption = kind + " · " + title;
    toggle.disabled = true;
    status.textContent = loading;
    const src = await narrationUrl(select.value, trackId()).catch(() => null);
    if (signal.aborted || request !== serial) return;
    if (!src) {
      resumeOnLoad = false;
      status.textContent = kind + " · " + missing;
      return;
    }
    toggle.disabled = false;
    const audio = (media = new Audio());
    audio.preload = "metadata";
    audio.volume = prefs.volume;
    audio.defaultPlaybackRate = audio.playbackRate = +speed.value;
    audio.onloadedmetadata = () => {
      if (audio !== media) return;
      if (Number.isFinite(audio.duration) && ratio > 0)
        audio.currentTime = ratio * audio.duration;
      status.textContent = caption;
      readout();
    };
    audio.ontimeupdate = () => {
      if (audio !== media || !Number.isFinite(audio.duration)) return;
      ratio = clamp(audio.currentTime / audio.duration);
      readout();
    };
    audio.onplay = () => {
      if (audio !== media) return;
      resumeOnLoad = true;
      status.textContent = caption;
      playing(true);
    };
    audio.onpause = () => {
      if (audio !== media) return;
      resumeOnLoad = false;
      playing(false);
      write();
    };
    audio.onended = () => {
      if (audio !== media) return;
      ratio = 0;
      resumeOnLoad = false;
      playing(false);
      readout();
      write();
    };
    audio.onerror = () => {
      if (audio !== media) return;
      resumeOnLoad = false;
      playing(false);
      status.textContent = failed;
    };
    audio.src = src;
    if (resume) void play();
  };
  const renderChapter = (preserve = false) => {
    const i = index;
    const voice = narrators.find((v) => v.id === select.value);
    const original = voice?.lang;
    const speech =
      original === "fr" || original === "en" || original === "yue"
        ? original
        : prefs.lang === "tw"
          ? "tw"
          : "zh";
    if (speech === prefs.lang) transcript = false;
    const language = transcript ? speech : prefs.lang;
    const other = transcript ? prefs.lang : speech;
    const edition = language === "yue" ? "tw" : language;
    const chapter =
      chaptersFor(edition).find((c) => c.id === chapters[i].id) ?? chapters[i];
    const passage = study ? passagesFor(edition)[i] : undefined;
    const script = study
      ? speech === "yue"
        ? cantonese[chapter.id].recital
        : passagesFor(speech)[i].narration
      : "";
    // The Cantonese recordings include their own spoken chapter titles.
    if (language === "yue" && !study) {
      const story = cantonese[chapter.id].story;
      const end = story.indexOf("。");
      const text = story.slice(end + 1);
      const split = text.indexOf("。", Math.floor(text.length * 0.38)) + 1;
      chapter.title = story.slice(0, end);
      chapter.body = [text.slice(0, split), text.slice(split)].filter(Boolean);
    }
    const heading = passage
      ? `<bdi dir="ltr" lang="zh-Hant">${escapeText(passage.work)}</bdi>`
      : escapeText(chapter.title);
    const sources = passage?.sources ?? chapter.sources;
    const scrolled = preserve
      ? clamp(
          page.scrollTop / Math.max(1, page.scrollHeight - page.clientHeight),
        )
      : 0;
    page.lang = language === "tw" ? "zh-Hant" : language;
    page.dir = language === "ar" ? "rtl" : "ltr";
    page.classList.toggle(
      "folio-cjk",
      ["zh", "tw", "ja", "yue"].includes(language),
    );
    page.classList.toggle("folio-annotated", study);
    page.innerHTML = `<div class="folio-scene" data-scene="${i % 3}">
      <div class="folio-eyebrow"><bdi dir="ltr">${pad(i + 1)} / ${pad(chapters.length)}</bdi><i></i>${escapeText(chapter.period)}${speech === prefs.lang ? "" : `<button type="button" class="folio-transcript" title="${names[other]}">${icon("ArrowLeftRight")}<bdi>${names[other]}</bdi></button>`}</div>
      <h3 id="folio-title" aria-live="polite">${heading}</h3>
      ${passage ? `<p class="folio-attribution">${escapeText(passage.attribution)}</p>` : ""}
    </div>
    ${
      passage
        ? studyPage(passage, edition, {
            lang: speech,
            name: names[speech],
            script,
            open: transcript,
          })
        : `<div class="folio-prose">${chapter.body.map((para) => "<p>" + escapeText(para) + "</p>").join("")}</div>`
    }
    <div class="folio-sources"><strong>${icon("BookOpen")}${escapeText(t("source"))}</strong>
    ${sources.map((source) => `<a rel="noopener noreferrer" target="_blank" href="${escapeText(source.url)}">${escapeText(source.label)}${icon("ChevronRight")}</a>`).join("")}</div>`;
    page.scrollTop =
      scrolled * Math.max(0, page.scrollHeight - page.clientHeight);
  };
  page.addEventListener(
    "click",
    (e) => {
      const target = e.target as Element;
      if (!target.closest(".folio-transcript")) return followNote(page, target);
      transcript = !transcript;
      renderChapter(true);
      page
        .querySelector<HTMLElement>(".folio-transcript")
        ?.focus({ preventScroll: true });
    },
    { signal },
  );
  const show = (i: number) => {
    index = i;
    ratio = clamp(positions[trackId()] || 0);
    studyButton.setAttribute("aria-pressed", String(study));
    storyButton.setAttribute("aria-pressed", String(!study));
    entries.forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    entries[i].scrollIntoView({ block: "nearest", inline: "nearest" });
    before.disabled = i === 0;
    after.disabled = i === chapters.length - 1;
    renderChapter();
    void load(resumeOnLoad);
  };
  const jump = (i: number, toStudy = study) => {
    if ((i === index && toStudy === study) || !chapters[i]) return;
    write();
    study = toStudy;
    show(i);
    write();
  };
  storyButton.onclick = () => jump(index, false);
  studyButton.onclick = () => jump(index, true);
  list.addEventListener(
    "click",
    (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (b) jump(Number(b.dataset.chapter));
    },
    { signal },
  );
  list.addEventListener(
    "keydown",
    (e) => {
      const dir = document.documentElement.dir === "rtl" ? -1 : 1;
      const current = entries.indexOf(e.target as HTMLButtonElement);
      if (current < 0) return;
      const destinations: Record<string, number> = {
        ArrowUp: current - 1,
        ArrowDown: current + 1,
        ArrowLeft: current - dir,
        ArrowRight: current + dir,
        Home: 0,
        End: entries.length - 1,
      };
      if (!(e.key in destinations)) return;
      e.preventDefault();
      const to = destinations[e.key];
      if (entries[to]) {
        jump(to);
        entries[to].focus({ preventScroll: true });
      }
    },
    { signal },
  );
  before.onclick = () => jump(index - 1);
  after.onclick = () => jump(index + 1);
  toggle.onclick = () => {
    if (media?.paused) void play();
    else {
      resumeOnLoad = false;
      media?.pause();
    }
  };
  progress.oninput = () => {
    if (!media || !Number.isFinite(media.duration)) return;
    ratio = clamp(progress.valueAsNumber / 1000);
    media.currentTime = ratio * media.duration;
    readout();
  };
  progress.onchange = write;
  speed.onchange = () => {
    if (media) media.defaultPlaybackRate = media.playbackRate = +speed.value;
    write();
  };
  select.onchange = () => {
    write();
    renderChapter(true);
    void load(resumeOnLoad);
  };
  const observer = new MutationObserver(() => {
    if (!dlg.contains(page)) close();
  });
  function close() {
    if (signal.aborted) return;
    controller.abort();
    observer.disconnect();
    write();
    release();
    dlg.removeAttribute("aria-labelledby");
    cleanup = undefined;
  }
  cleanup = close;
  dlg.addEventListener("close", close, { signal });
  window.addEventListener("pagehide", write, { signal });
  observer.observe(dlg, { childList: true });
  show(index);
}
