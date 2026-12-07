import type { Step } from "./common";

/** Public moves are authoritative. Never infer a revealed character from its starting square. */
export function performanceFor(m: Step) {
  const code = m.revealed || m.piece;
  const role = "KABNRCP".includes(code[1])
    ? code[1]
    : ({ X: "A", Y: "N", Z: "C" } as Record<string, string>)[code[1]] || "P";
  const casting = code[0] + role;
  const reveal = !!m.revealed;
  const take = !!m.captured;
  return {
    code,
    casting,
    voice: casting + (take ? "-capture" : ""),
    portrait: take || reveal || !!m.check,
    // An unrevealed disc can break into lacquer fragments, never a fictitious victim.
    defender: m.captured?.endsWith("?") ? null : m.captured || null,
    duration:
      (take
        ? casting[1] === "C"
          ? 3920
          : casting[1] === "R"
            ? 3660
            : 3030
        : m.check
          ? 2190
          : reveal
            ? 1960
            : 1610) + (reveal ? 510 : 0),
    turn: reveal ? 510 : 0,
  };
}

export type Cue = "voice" | "reveal" | "charge" | "check" | "fall" | "shatter";
export type Direction = {
  watch?: boolean;
  mate?: boolean;
  king?: number;
  checkTitle?: string;
  cue?: (name: Cue) => void;
};
