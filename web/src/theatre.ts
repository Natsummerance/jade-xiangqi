import { glyph, kinds, standard, type Step, type Board } from "./common";
import { names } from "./ink";
import { t, button, han } from "./ui";

export function theatreCards() {
  const cards = Array.from("rb", (side, row) =>
    Array.from(kinds, (k, col) => {
      const code = side + k;
      const who = t(side === "r" ? "red" : "black") + " · " + t(k);
      return button(
        "perform:" + code,
        null,
        '<i aria-hidden="true">' +
          glyph(code) +
          '</i><span aria-hidden="true" style="background-position:' +
          (col * 100) / 6 +
          "% " +
          row * 100 +
          '%"></span><strong>' +
          (han() ? names[code] : t(k)) +
          "</strong>",
        "cast-card camp-" + side,
        'aria-label="' + who + '"',
      );
    }).join(""),
  ).join("");
  return (
    button("gallery", "Rotate3D", t("gallery"), "gallery-entry") +
    '<p class="theatre-note">' +
    t("theatreHelp") +
    '</p><div class="cast-list">' +
    cards +
    '</div><div class="buttons excerpts">' +
    button("perform:hidden", "Rotate3D", t("hidden")) +
    button("perform:flip", "RotateCw", t("flip")) +
    button("perform:check", "Swords", t("check")) +
    button("perform:fall-b", null, "将 · " + t("finale")) +
    button("perform:fall-r", null, "帅 · " + t("finale")) +
    "</div>"
  );
}

// Rehearsal positions are independent of the server. They never contain a secret deal.
export function excerpt(id: string): {
  board: Board;
  step: Step;
  king?: number;
  mate?: boolean;
} {
  if (id === "flip" || id === "hidden") {
    const board = standard.map((c) => (c && c[1] !== "K" ? c + "?" : c));
    const turn = id === "flip";
    return {
      board,
      step: {
        piece: "rP?",
        from: 54,
        to: turn ? 54 : 45,
        revealed: turn ? "rN" : "bR",
      },
    };
  }
  if (id.startsWith("fall-")) {
    const black = id === "fall-b",
      board: Board = Array(90).fill(null);
    const cell = (i: number) => (black ? i : 89 - i);
    const role = (c: string) => (black ? c : (c[0] === "b" ? "r" : "b") + c[1]);
    for (const [at, c] of [
      [4, "bK"],
      [86, "rK"],
      [28, "rR"],
      [16, "rR"],
      [21, "bA"],
    ] as const)
      board[cell(at)] = role(c);
    return {
      board,
      step: { piece: role("rR"), from: cell(28), to: cell(1), check: true },
      king: cell(4),
      mate: true,
    };
  }
  if (id === "check") {
    const board = standard.slice();
    board[19] = "rR";
    board[81] = null;
    return {
      board,
      step: { piece: "rR", from: 19, to: 22, check: true },
      king: 4,
    };
  }
  const red = id[0] === "r";
  const positions: Record<string, [number, number]> = {
    K: [85, 76],
    A: [84, 76],
    B: [83, 63],
    N: [57, 40],
    R: [67, 40],
    C: [67, 40],
    P: [49, 40],
  };
  const [from, to] = positions[id[1]].map((x) => (red ? x : 89 - x));
  const board = standard.map((code, i) =>
    code && (i < 9 || i > 80) && code !== id ? code : null,
  );
  const captured = red ? "bP" : "rP";
  board[from] = id;
  board[to] = captured;
  if (id[1] === "C") board[red ? 49 : 40] = red ? "rP" : "bP";
  if (id[1] !== "P" && id[1] !== "C" && id[1] !== "R")
    board[red ? 31 : 58] = red ? "bN" : "rN";
  return { board, step: { from, to, piece: id, captured } };
}
