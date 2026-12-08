import { t, modal, dlg } from "./ui";
import { esc, type RecordFile } from "./salon";
import type { Game } from "./common";
export async function online(op: string, values: object = {}) {
  const res = await fetch("/arena", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, ...values }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("unavailable");
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
type Room = {
  id: string;
  red: string;
  black: string;
  status: string;
  saved?: number;
  updated: number;
};
type Hall = {
  me: string;
  friends: { a: string; b: string; accepted: number }[];
  rooms: Room[];
  books: Room[];
};
const control = (op: string, label = op, id = "", peer = "") =>
  '<button type="button" data-net="' +
  op +
  '" data-id="' +
  esc(id) +
  '" data-peer="' +
  esc(peer) +
  '">' +
  t(label) +
  "</button>";
export function arena(
  enter: (g: Game | null) => Promise<void>,
  view: (r: RecordFile) => void,
) {
  modal(
    t("online"),
    '<section class="arena"><p>⋯</p></section><div class="net-status" role="status"></div>',
    "wide",
  );
  const root = dlg.querySelector<HTMLElement>(".arena")!;
  const message = dlg.querySelector<HTMLElement>(".net-status")!;
  const toast = (s: string) => {
    message.textContent = s;
  };
  const active = () => dlg.open && root.isConnected;
  let afterPoll: (() => Promise<void>) | null = null,
    polling = false;
  let busy = false,
    waiting = "",
    timer = 0,
    logged = false,
    last = "";
  const login = () => {
    logged = false;
    last = "";
    root.innerHTML =
      '<form class="login"><p>' +
      t("credentials") +
      '</p><input name="user" autocomplete="username" placeholder="' +
      t("account") +
      '" required minlength="2" maxlength="24"><input name="pass" type="password" autocomplete="current-password" placeholder="' +
      t("password") +
      '" minlength="10" maxlength="128" required><div class="netline">' +
      control("login") +
      control("signup") +
      "</div></form>";
    root.querySelector("form")!.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void execute("login");
      }
    };
    root.querySelector("form")!.onsubmit = (e) => {
      e.preventDefault();
      root.querySelector<HTMLButtonElement>("button")!.click();
    };
  };
  const refresh = async () => {
    const data: Hall = await online("lobby");
    if (!active()) return;
    if (
      waiting &&
      data.rooms.some((r) => r.id === waiting && r.status === "play")
    ) {
      await openGame(waiting);
      return;
    }
    const { me, friends, rooms, books } = data;
    if (!logged) {
      root.innerHTML =
        '<div class="netline"><strong>' +
        esc(me) +
        "</strong>" +
        control("random") +
        control("logout") +
        '</div><div class="netline"><input name="peer" autocomplete="off" maxlength="24" placeholder="' +
        t("account") +
        '">' +
        control("add", "addFriend") +
        '</div><div class="hall"></div>';
      logged = true;
    }
    if (waiting && !rooms.some((r) => r.id === waiting)) waiting = "";
    if (last === JSON.stringify(data)) return;
    last = JSON.stringify(data);
    const ongoing = rooms.find(
      (r) => r.status === "play" && [r.red, r.black].includes(me),
    );
    const row = (label: string, buttons: string) =>
      '<div class="netline"><span>' + label + "</span>" + buttons + "</div>";
    const players = (r: Room) => esc(r.red) + " · " + esc(r.black || "…");
    const friendList = friends.map((f) => {
      const peer = f.a === me ? f.b : f.a,
        invited = f.accepted === (f.a === me ? -2 : -1);
      return row(
        esc(peer),
        f.accepted === 1
          ? ongoing
            ? peer === ongoing.red || peer === ongoing.black
              ? ""
              : control("watch", "inviteWatch", ongoing.id, peer)
            : control("invite", "challenge", "", peer)
          : invited
            ? control("accept", "accept", "", peer) +
              control("decline", "decline", "", peer)
            : t("pending"),
      );
    });
    const roomList = rooms.map((r) => {
      const spectator = ![r.red, r.black].includes(me);
      let buttons = control(
        "open",
        r.status === "done" ? "replay" : spectator ? "spectate" : "resumeGame",
        r.id,
      );
      if (r.status === "invite" || r.status === "queue") {
        buttons =
          (r.status === "invite" && r.black === me
            ? control("join", "accept", r.id)
            : t("pending")) + control("cancel", "cancel", r.id);
      } else if (r.status === "done" && !spectator)
        buttons += control("save", "saveCloud", r.id);
      return row(
        players(r) +
          "<small>" +
          new Date(r.updated).toLocaleString() +
          "</small>",
        buttons,
      );
    });
    const section = (k: string, rows: string[]) =>
      "<h3>" + t(k) + "</h3>" + (rows.join("") || "<p>" + t("none") + "</p>");
    root.querySelector(".hall")!.innerHTML =
      section("friends", friendList) +
      section("rooms", roomList) +
      section(
        "cloudBooks",
        books.map((r) =>
          row(
            players(r) +
              "<small>" +
              new Date(r.saved!).toLocaleString() +
              "</small>",
            control("book", "replay", r.id),
          ),
        ),
      );
  };
  async function openGame(id: string) {
    const game: Game = await online("state", { id });
    if (!active()) return;
    if (game.winner)
      view({
        board: game.board,
        history: game.history,
        name: game.arena!.red + " · " + game.arena!.black,
      });
    else await enter(game);
  }
  async function execute(op: string, id = "", name = "") {
    if (!active()) return;
    if (busy) {
      if (op !== "lobby" && polling && !afterPoll)
        afterPoll = () => execute(op, id, name);
      return;
    }
    polling = op === "lobby";
    if (!polling) toast("");
    busy = true;
    try {
      const field = (k: string) =>
        root.querySelector<HTMLInputElement>('[name="' + k + '"]')?.value || "";
      if (op === "login" || op === "signup") {
        if (!root.querySelector("form")!.reportValidity()) return;
        await online(op, { name: field("user"), pass: field("pass") });
      } else if (op === "logout") {
        await online(op);
        login();
        await enter(null);
        return;
      } else if (op === "open" || op === "book") {
        await openGame(id);
        return;
      } else if (op === "join") {
        await online(op, { id });
        await openGame(id);
        return;
      } else if (op !== "lobby") {
        const response = await online(op, { id, name: name || field("peer") });
        if (op === "random" || op === "invite") waiting = response.id;
        if (op === "add")
          root.querySelector<HTMLInputElement>("[name=peer]")!.value = "";
        if (op === "watch" || op === "save" || op === "add")
          toast(t(op === "save" ? "saved" : "sent"));
      }
      await refresh();
    } catch (err) {
      const k = (err as Error).message;
      if (k === "login") login();
      else if (!logged && op === "lobby") {
        root.innerHTML =
          "<p>" +
          t("unavailable") +
          '</p><a href="https://xiangqi.iphone5.cn/#online" target="_blank" rel="noopener">xiangqi.iphone5.cn ↗</a>';
      } else
        toast(
          k === "taken"
            ? t("takenName")
            : t(
                [
                  "credentials",
                  "taken",
                  "badLogin",
                  "unknown",
                  "busy",
                  "rate",
                ].includes(k)
                  ? k
                  : "error",
              ),
        );
    } finally {
      busy = false;
      polling = false;
      clearTimeout(timer);
      if (afterPoll) {
        const follow = afterPoll;
        afterPoll = null;
        void follow();
        return;
      }
      if (active() && logged)
        timer = window.setTimeout(
          () => execute("lobby"),
          waiting ? 1800 : 4000,
        );
    }
  }
  root.onclick = (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>(
      "[data-net]",
    );
    if (button)
      void execute(button.dataset.net!, button.dataset.id, button.dataset.peer);
  };
  void execute("lobby");
}
