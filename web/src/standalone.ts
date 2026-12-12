// Local play stays in this tab. Online games use arena.ts and a separate server match.
import { BoardWorker } from "./board-worker";
function tabKey() {
  try {
    // window.open can copy the opener's sessionStorage. Reuse the old key
    // only for a refresh/history navigation, never a newly opened copy.
    const nav = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    const name = "jade.board.tab.v1";
    const key = sessionStorage.getItem(name);
    if (
      key &&
      (nav?.type === "reload" ||
        nav?.type === "back_forward" ||
        (!nav && !window.opener))
    )
      return key;
    const fresh = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    sessionStorage.setItem(name, fresh);
    return fresh;
  } catch {
    // Restrictive privacy settings must not disable play.
    return null;
  }
}

const live = new BoardWorker(tabKey());
export const standaloneApi = live.request.bind(live);
