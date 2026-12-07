import type { Passage } from "./chronicles/folios";
import { icon } from "./ui";

const editions: Record<string, string[]> = {
  zh: [
    "棋史故事",
    "原典研读",
    "故事全文",
    "节选赏读",
    "原文",
    "白话译文",
    "字词笺注",
    "考辨",
    "返回原文",
    "朗读稿",
  ],
  tw: [
    "棋史故事",
    "原典研讀",
    "故事全文",
    "節選賞讀",
    "原文",
    "白話譯文",
    "字詞箋注",
    "考辨",
    "返回原文",
    "朗讀稿",
  ],
  en: [
    "Story",
    "Original texts",
    "Full story",
    "Excerpt & commentary",
    "Original text",
    "Translation",
    "Word notes",
    "Historical context",
    "Back to the text",
    "Transcript",
  ],
  fr: [
    "Récit",
    "Textes anciens",
    "Récit intégral",
    "Extrait commenté",
    "Texte original",
    "Traduction",
    "Notes de vocabulaire",
    "Éclairage historique",
    "Retour au texte",
    "Transcription",
  ],
  ru: [
    "История",
    "Первоисточники",
    "Весь рассказ",
    "Отрывок с разбором",
    "Оригинал",
    "Перевод",
    "Словарь",
    "Исторический контекст",
    "К оригиналу",
    "Текст записи",
  ],
  it: [
    "Storia",
    "Testi antichi",
    "Racconto integrale",
    "Brano commentato",
    "Testo originale",
    "Traduzione",
    "Note lessicali",
    "Contesto storico",
    "Torna al testo",
    "Trascrizione",
  ],
  es: [
    "Relato",
    "Textos antiguos",
    "Relato completo",
    "Pasaje comentado",
    "Texto original",
    "Traducción",
    "Notas léxicas",
    "Contexto histórico",
    "Volver al texto",
    "Transcripción",
  ],
  ja: [
    "象棋の物語",
    "原典を読む",
    "物語の全文",
    "抜粋と解説",
    "原文",
    "現代語訳",
    "語釈",
    "考証",
    "原文に戻る",
    "朗読原稿",
  ],
  de: [
    "Erzählung",
    "Quellenlektüre",
    "Ganze Erzählung",
    "Auszug mit Erläuterung",
    "Originaltext",
    "Übersetzung",
    "Worterklärungen",
    "Historische Einordnung",
    "Zurück zum Text",
    "Lesetext",
  ],
  ar: [
    "القصة",
    "قراءة في المصادر",
    "القصة كاملة",
    "مقتطف وشرح",
    "النص الأصلي",
    "الترجمة",
    "شرح المفردات",
    "السياق التاريخي",
    "العودة إلى النص",
    "نص التسجيل",
  ],
};
export function editionLabels(lang: string) {
  const [
    story,
    study,
    full,
    excerpt,
    original,
    translation,
    notes,
    analysis,
    back,
    script,
  ] = editions[lang] || editions.en;
  return {
    story,
    study,
    full,
    excerpt,
    original,
    translation,
    notes,
    analysis,
    back,
    script,
  };
}

export const escapeText = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// Each headword gets one mark, in reading order. Keep punctuation and line
// breaks untouched and preserve a readable passage if a gloss spans variants.
function annotate(passage: Passage, back: string) {
  const { original, notes } = passage;
  const terms = notes
    .map(({ term }, i) => ({ i, term, start: original.indexOf(term) }))
    .filter(({ start, term }) => start >= 0 && term)
    .sort((a, b) => a.start - b.start || b.term.length - a.term.length);
  let part = "",
    cursor = 0;
  const linked = new Map<number, number>();
  for (const { i, start, term } of terms) {
    if (start < cursor) continue;
    const number = linked.size + 1;
    linked.set(i, number);
    part += escapeText(original.slice(cursor, start));
    part += `<button class="folio-gloss" type="button" data-gloss="${i}" aria-describedby="folio-note-${i}">${escapeText(term)}<sup aria-hidden="true" data-number="${number}"></sup></button>`;
    cursor = start + term.length;
  }
  part += escapeText(original.slice(cursor));
  const glossary = Array.from(new Set([...linked.keys(), ...notes.keys()]))
    .map((i) => {
      const { term, explanation } = notes[i];
      const headword = `<bdi lang="zh-Hant" dir="ltr">${escapeText(term)}</bdi>`;
      const termLink = linked.has(i)
        ? `<button type="button" data-refer="${i}" title="${back}" aria-label="${back} · ${escapeText(term)}"><sup aria-hidden="true">${linked.get(i)}</sup>${headword}${icon("RotateCw")}</button>`
        : headword;
      return `<div><dt>${termLink}</dt><dd id="folio-note-${i}">${escapeText(explanation)}</dd></div>`;
    })
    .join("");
  return { part, glossary };
}

export function studyPage(
  passage: Passage,
  lang: string,
  recording: { lang: string; name: string; script: string; open: boolean },
) {
  const l = editionLabels(lang);
  const { part, glossary } = annotate(passage, l.back);
  const { lang: speech, name, script, open } = recording;
  const transcript = script
    ? `<details${open ? " open" : ""}><summary>${icon("Volume2")}${l.script} · <bdi>${name}</bdi>${icon("ChevronDown")}</summary><p dir="ltr" lang="${speech === "tw" ? "zh-Hant" : speech}">${escapeText(script)}</p></details>`
    : "";
  return `<section class="folio-study">
    <div class="folio-fragment">
      <h4>${l.original}</h4>
      <blockquote lang="zh-Hant" dir="ltr">${part}</blockquote>
    </div>
    ${open ? transcript : ""}
    <h4>${l.translation}</h4>
    <p>${escapeText(passage.translation)}</p>
    <h4>${l.notes}</h4>
    <dl>${glossary}</dl>
    <h4>${l.analysis}</h4>
    <p>${escapeText(passage.analysis)}</p>
    ${open ? "" : transcript}
  </section>`;
}

export function followNote(page: HTMLElement, origin: Element) {
  const mark = origin.closest<HTMLElement>("[data-gloss], [data-refer]");
  if (!mark) return;
  const { gloss, refer } = mark.dataset;
  const destination = page.querySelector<HTMLElement>(
    gloss !== undefined ? `[data-refer="${gloss}"]` : `[data-gloss="${refer}"]`,
  );
  if (!destination) return;
  destination.focus({ preventScroll: true });
  destination.scrollIntoView({ block: "center", inline: "nearest" });
}
