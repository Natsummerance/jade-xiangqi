// The build indexes only finished audio. No source recordings, transcripts,
// profile keys or external paths are sent to the browser.
declare const __JADE_AUDIO_BASE__: string;
const base =
  typeof __JADE_AUDIO_BASE__ === "undefined"
    ? "/audio/private/"
    : __JADE_AUDIO_BASE__;
declare const __JADE_DUBS__: string[];
const installed = new Set<string>(
  typeof __JADE_DUBS__ === "undefined" ? [] : __JADE_DUBS__,
);
export const narrators = [
  { id: "ink", name: "碑文节目·男旁白", lang: "zh" },
  { id: "bell", name: "普通话男声二", lang: "zh" },
  { id: "jade", name: "花样年华", lang: "yue" },
  { id: "rain", name: "重庆森林", lang: "yue" },
  { id: "rouge", name: "坏血", lang: "fr" },
  { id: "dawn", name: "现代启示录", lang: "en" },
];
const indexed = narrators.filter((n) =>
  Array.from(installed).some((k) => k.startsWith("cast/" + n.id + "/")),
);
export const hasLocalCast = indexed.length > 0;
// The source-only edition ships stock voices. Each set stays in one language.
const stock = [
  { id: "stock-yue", lang: "yue", name: "I", roles: ["rK", "rC", "rP", "bB"] },
  {
    id: "stock-yue2",
    lang: "yue",
    name: "II",
    roles: ["rA", "rN", "bR", "bP"],
  },
  { id: "stock-fr", lang: "fr", name: "Serena", roles: ["rB"] },
  { id: "stock-en", lang: "en", name: "Ryan", roles: ["rR"] },
];
export const casts = hasLocalCast ? indexed : stock;
function audio(key: string) {
  return installed.has(key) ? base + key + ".mp3" : null;
}
export async function narrationUrl(voiceId: string, chapterId: string) {
  return audio("history/" + voiceId + "/" + chapterId);
}
// A missing move can only borrow a take of the same kind from the
// selected speaker. An absent defeat line leaves the musical sting alone.
export function lineUrl(name: string, id?: string) {
  if (id) {
    const pack = stock.find((n) => n.id === id);
    const suffix = name.slice(2);
    if (pack) {
      if (suffix === "-fall") return null;
      const role = pack.roles.includes(name.slice(0, 2))
        ? name.slice(0, 2)
        : pack.roles[name.charCodeAt(1) % pack.roles.length];
      return "/audio/voice/" + role + suffix + ".mp3";
    }
    const prefix = "cast/" + id + "/";
    const exact = audio(prefix + name);
    if (exact) return exact;
    const choices = [...installed]
      .filter(
        (k) => k.startsWith(prefix) && k.slice(prefix.length + 2) === suffix,
      )
      .sort();
    if (!choices.length) return null;
    return audio(
      choices[
        (name.charCodeAt(1) + (name[0] === "b" ? 1 : 0)) % choices.length
      ],
    );
  }
  return (
    audio("voice/" + name) ??
    (name.endsWith("-fall") ? null : "/audio/voice/" + name + ".mp3")
  );
}
