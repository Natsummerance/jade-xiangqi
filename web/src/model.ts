import { t, dlg, modal, toast, button as b, prefs } from "./ui";
import { esc } from "./salon";
import { notation, type Game } from "./common";
type Options = {
  base: string;
  key: string;
  model: string;
  side: string;
  effort: string;
  local: boolean;
};
type API = (action: string, params?: object) => Promise<any>;
type Line = { mv: number[]; score: number; reply?: number[] };
const native = import.meta.env.VITE_STANDALONE !== "1";
let config: Options = {
  base: "http://127.0.0.1:8000/v1",
  key: "",
  model: "",
  side: "b",
  effort: "fast",
  local: native,
};
export const robot = {
  session: -1,
  side: "",
  output: "",
  busy: false,
  log: [] as string[],
};
export function stopRobot() {
  robot.session = -1;
  robot.side = "";
  robot.output = "";
  robot.log = [];
}
export function robotPanel() {
  return (
    '<button data-do="commentary" class="commentary" aria-live="polite"><b>' +
    esc(config.model) +
    "</b><span>" +
    esc(robot.output || t("modelText")) +
    "</span></button>"
  );
}
export function transcript() {
  modal(
    esc(config.model),
    "<p>" +
      t("modelText") +
      "</p>" +
      robot.log
        .map((text) => '<p class="quote">' + esc(text) + "</p>")
        .join(""),
  );
}
async function call(api: API, c: Options, prompt?: string) {
  if (c.local)
    return api(prompt ? "modelTurn" : "modelList", {
      model: c.model,
      effort: c.effort,
      prompt,
    });
  const url = new URL(
    c.base.replace(/\/+$/, "") + (prompt ? "/chat/completions" : "/models"),
  );
  if (
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["[::1]", "localhost", "127.0.0.1"].includes(url.hostname))
    )
  )
    throw Error("url");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (c.key) headers.Authorization = "Bearer " + c.key;
  const body = prompt
    ? JSON.stringify({
        model: c.model,
        messages: [{ role: "user", content: prompt }],
        stream: false,
        ...(c.effort === "fast"
          ? { max_tokens: 180 }
          : {
              reasoning_effort: c.effort,
              max_completion_tokens: (
                { low: 384, medium: 768, high: 1536 } as Record<string, number>
              )[c.effort],
            }),
      })
    : undefined;
  const r = await fetch(url, {
    method: prompt ? "POST" : "GET",
    body,
    headers,
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(prompt ? 40000 : 8500),
  });
  if (!r.ok) throw Error("provider");
  const data = await r.json();
  return prompt
    ? { content: data.choices[0].message.content }
    : { models: data.data.map((m: { id: string }) => m.id) };
}
export function modelSetup(api: API, begin: (c: Options) => Promise<number>) {
  const option = (id: string, values: string[], value: string) =>
    '<select id="' +
    id +
    '">' +
    values
      .map(
        (v) =>
          '<option value="' +
          v +
          '" ' +
          (v === value ? "selected" : "") +
          ">" +
          t(v) +
          "</option>",
      )
      .join("") +
    "</select>";
  modal(
    t("modelPlayer"),
    '<section class="models">' +
      (native
        ? option(
            "provider",
            ["localMLX", "compatible"],
            config.local ? "localMLX" : "compatible",
          )
        : "") +
      '<div class="endpoint"><input type="url" id="endpoint" aria-label="API URL" placeholder="https://…/v1"><input type="password" id="apiKey" placeholder="API Key" autocomplete="off"><p>' +
      t("keyInfo") +
      "</p></div>" +
      '<div class="netline"><input id="modelId" placeholder="Model ID" list="discovered"><datalist id="discovered"></datalist><button id="models">' +
      t("discover") +
      '</button></div><p id="status" role="status"></p><h3>' +
      t("side") +
      " · " +
      t("modelPlayer") +
      '</h3><div class="fields">' +
      option(
        "agentSide",
        ["red", "black"],
        config.side === "r" ? "red" : "black",
      ) +
      option("effort", ["fast", "low", "medium", "high"], config.effort) +
      "</div><p>" +
      t("modelText") +
      "</p>" +
      b("modelStart", "Bot", t("start"), "primary") +
      "</section>",
  );
  const root = dlg.querySelector<HTMLElement>(".models")!;
  const get = (id: string) => root.querySelector<HTMLInputElement>("#" + id)!;
  get("endpoint").value = config.base;
  get("modelId").value = config.model;
  const local = () => native && get("provider").value === "localMLX";
  const change = () =>
    (root.querySelector<HTMLElement>(".endpoint")!.hidden = local());
  if (native) get("provider").onchange = change;
  change();
  get("endpoint").oninput = () => {
    get("apiKey").value = "";
    get("modelId").value = "";
  };
  const read = (): Options => ({
    base: get("endpoint").value.trim(),
    key: get("apiKey").value,
    model: get("modelId").value.trim(),
    side: get("agentSide").value[0] === "r" ? "r" : "b",
    effort: get("effort").value,
    local: local(),
  });
  get("models").onclick = async () => {
    get("models").disabled = true;
    get("status").textContent = "…";
    try {
      const { models } = await call(api, read());
      const names: string[] = models.filter(
        (k: unknown) => typeof k === "string",
      );
      get("discovered").replaceChildren(...names.map((s) => new Option(s, s)));
      if (!names.includes(get("modelId").value))
        get("modelId").value =
          names.find((s) => /flash/i.test(s)) || names[0] || "";
      get("status").textContent = t("discover") + " · " + names.length;
      const picker = document.createElement("select");
      picker.setAttribute("aria-label", "Model ID");
      picker.add(new Option("Model ID", ""));
      names.forEach((s) => picker.add(new Option(s, s)));
      picker.onchange = () => {
        if (picker.value) get("modelId").value = picker.value;
      };
      get("status").append(picker);
    } catch {
      get("status").textContent = t("modelUnavailable");
    } finally {
      get("models").disabled = false;
    }
  };
  root.querySelector<HTMLButtonElement>("[data-do=modelStart]")!.onclick =
    async () => {
      const chosen = read();
      if (!chosen.model) {
        get("modelId").focus();
        return;
      }
      const session = await begin(chosen);
      if (session < 0) return;
      config = chosen;
      robot.side = chosen.side;
      robot.session = session;
    };
}
const xy = (n: number) => "abcdefghi"[n % 9] + (9 - Math.floor(n / 9));
export async function decide(
  api: API,
  g: Game,
  valid: () => boolean,
  play: (from: number, to: number) => Promise<void>,
) {
  if (robot.busy) return;
  robot.busy = true;
  const start = performance.now();
  try {
    const { rev, forecast } = await api("forecast", { ms: 145, count: 6 });
    if (!valid() || rev !== g.rev) return;
    const lines: Line[] = forecast.lines;
    if (!lines.length) return;
    const board = Array.from(
      { length: 10 },
      (_, y) =>
        9 -
        y +
        " " +
        g.board
          .slice(9 * y, 9 * y + 9)
          .map((p) => (!p ? "." : p[0] === "r" ? p[1] : p[1].toLowerCase()))
          .join(""),
    ).join("\n");
    const choices = lines
      .map(
        ({ mv: [from, to], score, reply }, i) =>
          i +
          1 +
          " " +
          notation({ piece: g.board[from]!, from, to }) +
          " " +
          xy(from) +
          xy(to) +
          " score=" +
          score +
          (reply ? " reply=" + reply.map(xy).join("") : ""),
      )
      .join("\n");
    const prompt =
      "中国象棋。你执" +
      (g.turn === "r" ? "红" : "黑") +
      "。上黑下红，红大写黑小写，列 a-i。K将 A士 B象 N马 R车 C炮 P兵。仅从合法候选中选一着，分数越高对己方越好，reply 是推测应手。首字符必须为候选编号数字，再写一句简短公开棋评，语言 " +
      prefs.lang +
      "。只回复编号加一句面向观众的短评，别复述坐标、score 或 reply，不输出推理过程。\n" +
      board +
      "\n" +
      choices +
      "\n现在落子，示例格式「2 控制中路，方便后续出车」。";
    let text = "",
      index = -1;
    try {
      const response = await call(api, config, prompt);
      if (typeof response.content === "string")
        text = response.content
          .replace(/^[\s\S]*?<\/(?:think|analysis)>/i, "")
          .split(/<(?:think|analysis)\b/i)[0]
          .trim()
          .slice(0, 600);
      index = Number(text.match(/^\s*#?([1-6])(?!\d)/)?.[1]) - 1;
    } catch {}
    if (!valid()) return;
    if (!lines[index]) {
      index = 0;
      text = t("fallback") + " " + text;
    }
    const [from, to] = lines[index].mv;
    robot.output =
      text + " · " + ((performance.now() - start) / 1000).toFixed(1) + "s";
    robot.log.unshift(g.history.length + 1 + " · " + robot.output);
    await play(from, to);
  } catch {
    if (valid()) toast(t("modelUnavailable"));
  } finally {
    robot.busy = false;
  }
}
