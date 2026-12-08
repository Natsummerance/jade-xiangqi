import { t, modal, dlg, button as b, prefs } from "./ui";
import { glyph, type Board, type Step, type Game } from "./common";
export const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export type RecordFile = {
  board: Board;
  history: Step[];
  name: string;
  config?: Game["config"];
};
export function trophies(h: Step[]) {
  return (
    '<button data-do="captures" class="lost-pieces" aria-label="' +
    t("taken") +
    '">' +
    ["r", "b"]
      .map((side) => {
        const pieces = h.flatMap((m) =>
          m.captured?.startsWith(side) ? [glyph(m.captured)] : [],
        );
        return (
          '<span class="' +
          side +
          '"><small>' +
          t(side === "r" ? "red" : "black") +
          " −" +
          pieces.length +
          "</small><strong>" +
          [...new Set(pieces)]
            .map((x) => {
              const n = pieces.filter((v) => v === x).length;
              return x + (n > 1 ? "<sub>" + n + "</sub>" : "");
            })
            .join("") +
          "</strong></span>"
        );
      })
      .join("") +
    "</button>"
  );
}
export function captures(h: Step[]) {
  modal(
    t("taken"),
    ["r", "b"]
      .map((side) => {
        const pieces = h.flatMap((m, i) =>
          m.captured?.startsWith(side)
            ? [
                b(
                  "seek:" + (i + 1),
                  null,
                  "<i>" + glyph(m.captured) + "</i> " + (i + 1),
                  side,
                ),
              ]
            : [],
        );
        return (
          "<h3>" +
          t(side === "r" ? "red" : "black") +
          " · " +
          pieces.length +
          '</h3><div class="spoils">' +
          (pieces.join("") || t("none")) +
          "</div>"
        );
      })
      .join(""),
  );
}
export async function classics(view: (r: RecordFile) => void) {
  modal(
    t("classics"),
    '<div class="shelf"><div class="fields"><select aria-label="' +
      t("classics") +
      '"></select><input type="search" placeholder="' +
      t("search") +
      '"></div><div class="folio"></div><div class="leaves"></div></div>',
    "wide",
  );
  const root = dlg.querySelector<HTMLElement>(".shelf")!;
  const items = (await import("./data/classics.json")).default as [
    string,
    string,
    string,
    number[],
  ][];
  const filter = root.querySelector("select")!,
    q = root.querySelector("input")!,
    grid = root.querySelector<HTMLElement>(".folio")!,
    pages = root.querySelector<HTMLElement>(".leaves")!;
  const counts = new Map<string, number>();
  for (const [book] of items) counts.set(book, (counts.get(book) || 0) + 1);
  filter.add(new Option(t("allBooks") + " · " + items.length, ""));
  for (const [book, n] of [...counts].sort((a, b) => b[1] - a[1]))
    filter.add(new Option(book + " · " + n, book));
  let page = 0;
  function draw() {
    const query = q.value.trim().toLowerCase();
    const rows = items.filter(
      ([book, title]) =>
        (!filter.value || filter.value === book) &&
        (book + title).toLowerCase().includes(query),
    );
    const range = rows.slice(page * 12, page * 12 + 12);
    grid.innerHTML =
      range
        .map(
          ([book, title, , moves], i) =>
            '<button data-line="' +
            i +
            '"><small>' +
            esc(book) +
            " · " +
            moves.length / 2 +
            " " +
            t("ply") +
            "</small><span>" +
            esc(title) +
            "</span></button>",
        )
        .join("") || t("none");
    pages.innerHTML =
      "<button " +
      (!page ? "disabled" : "") +
      ">‹ " +
      t("prev") +
      "</button><span>" +
      (page + 1) +
      " / " +
      Math.max(1, Math.ceil(rows.length / 12)) +
      "</span><button " +
      ((page + 1) * 12 >= rows.length ? "disabled" : "") +
      ">" +
      t("next") +
      " ›</button>";
    pages.querySelectorAll("button").forEach(
      (btn, i) =>
        (btn.onclick = () => {
          page += i ? 1 : -1;
          draw();
        }),
    );
    grid.querySelectorAll("button").forEach(
      (btn, i) =>
        (btn.onclick = () => {
          const [book, title, layout, moves] = range[i];
          const board: Board = Array.from(layout, (k) =>
            k === "."
              ? null
              : (k === k.toUpperCase() ? "r" : "b") + k.toUpperCase(),
          );
          const history: Step[] = [];
          for (let j = 0; j < moves.length; j += 2) {
            const from = moves[j],
              to = moves[j + 1],
              piece = board[from]!;
            history.push({ from, to, piece, captured: board[to] });
            board[to] = piece;
            board[from] = null;
          }
          view({ name: book + " · " + title, board, history });
        }),
    );
  }
  filter.onchange = q.oninput = () => {
    page = 0;
    draw();
  };
  draw();
}
export async function peace() {
  if (!prefs.film || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  const el = document.createElement("button");
  el.className = "peace";
  el.innerHTML = "<span>和</span><small>" + t("draw") + "</small>";
  document.body.append(el);
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 1900);
    el.onclick = () => {
      clearTimeout(timer);
      resolve();
    };
  });
  el.remove();
}
