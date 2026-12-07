// The build indexes only finished audio. No source recordings, transcripts,
// profile keys or external paths are sent to the browser.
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
export const hasLocalCast = Array.from(installed).some((key) =>
  key.startsWith("voice/"),
);
function audio(key: string) {
  return installed.has(key) ? "/audio/private/" + key + ".mp3" : null;
}
export async function narrationUrl(voiceId: string, chapterId: string) {
  return audio("history/" + voiceId + "/" + chapterId);
}
export function lineUrl(name: string) {
  return (
    audio("voice/" + name) ??
    (name.endsWith("-fall") ? null : "/audio/voice/" + name + ".mp3")
  );
}
