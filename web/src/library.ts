import data from "./data/library.json";
// Square 0 is the top-left intersection. par counts Red's moves, including mate.
// The engine regression suite reads this exact fixture and tries every defence.
type Library = {
  studies: { name: string; en: string; par: number; at: [number, string][] }[];
  openings: { name: string; en: string; moves: number[][] }[];
};

const library = data as Library;

export const puzzles = library.studies.map(({ name, en, par, at }) => {
  const board = Array<string | null>(90).fill(null);
  for (const [index, piece] of at) board[index] = piece;
  return { name, en, board, par };
});
export const openings = library.openings;
