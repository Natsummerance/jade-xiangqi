import { glyph } from "./common";

export const names: Record<string, string> = {
  rK: "帝临九霄",
  bK: "玄海归墟",
  rA: "流霞千羽",
  bA: "斗转星移",
  rB: "山河万象",
  bB: "雪岭梵音",
  rN: "踏火追风",
  bN: "夜渡银河",
  rR: "醒狮破阵",
  bR: "玄甲巡天",
  rC: "朱雀燎原",
  bC: "星渊潮汐",
  rP: "惊雷战鼓",
  bP: "幻月狐火",
};
const ease = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
const rnd = (i: number) => {
  const f = Math.sin(i * 97.4 + 1.43) * 42319.33;
  return f - Math.floor(f);
};
const pi = Math.PI;
// The ink mask is transparent around a live 3D close-up, not a portrait sprite.
export class InkCut {
  readonly canvas = document.createElement("canvas");
  readonly ctx = this.canvas.getContext("2d")!;
  readonly red: boolean;
  readonly accent: string;
  readonly edge: string;
  readonly ink = "#100f19";
  readonly ivory = "#fff3cc";
  readonly w: number;
  readonly h: number;
  private dots: CanvasPattern;
  constructor(
    readonly code: string,
    readonly width: number,
    readonly height: number,
  ) {
    this.red = code[0] === "r";
    this.accent = this.red ? "#ca201c" : "#006a78";
    this.edge = this.red ? "#ffb73b" : "#4ceadf";
    const density = Math.min(1.5, window.devicePixelRatio || 1);
    const scale = 900 / height;
    this.w = width * scale;
    this.h = 900;
    this.canvas.width = width * density;
    this.canvas.height = height * density;
    this.canvas.className = "ink-cut";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.dataset.casting = code;
    const tile = document.createElement("canvas");
    tile.width = 12;
    tile.height = 12;
    const z = tile.getContext("2d")!;
    z.fillStyle = this.ink;
    z.beginPath();
    z.arc(3, 3, 2.4, 0, 2 * pi);
    z.arc(9, 9, 2.4, 0, 2 * pi);
    z.fill();
    this.dots = this.ctx.createPattern(tile, "repeat")!;
    this.ctx.scale(density / scale, density / scale);
    document.body.append(this.canvas);
  }
  dispose() {
    this.canvas.remove();
  }
  private polygon(points: number[], fill: string | CanvasPattern) {
    const c = this.ctx;
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
  }
  private rays(
    x: number,
    y: number,
    progress: number,
    intensity: number,
    impact = false,
  ) {
    const c = this.ctx,
      max = Math.hypot(this.w, 900);
    c.save();
    c.translate(x, y);
    const r = Math.min(470, this.w * 0.41);
    for (let i = 0; i < 110; i++) {
      const a = pi * 2 * rnd(i + 47);
      c.save();
      c.rotate(a);
      const start =
        r *
        (0.67 +
          rnd(i) * 0.95 -
          (impact ? 0.29 : 0) -
          ((progress * 2 + rnd(2 * i)) % 1) * 0.168);
      const thickness = (1 + 8 * rnd(i * 7)) * (impact ? 1.7 : 1);
      c.globalAlpha = intensity * (0.22 + 0.72 * rnd(i * 3));
      this.polygon(
        [start, 0, max, -thickness * 4.8, max, thickness * 3],
        i % 6 === 0 ? this.edge : i % 4 === 0 ? this.ink : this.ivory,
      );
      c.restore();
    }
    c.restore();
  }
  private slash(p: number) {
    const c = this.ctx,
      w = this.w;
    c.save();
    c.translate(0, 450);
    c.rotate(-0.12);
    const d = (1 - p) * 1.85 * w;
    this.polygon(
      [
        -d - w * 0.3,
        -640,
        -d + w * 0.86,
        -600,
        -d + w * 0.58,
        -318,
        -d + w * 0.79,
        -378,
        -d + w * 0.32,
        60,
        -d + w * 0.52,
        -14,
        -d + w * 0.23,
        740,
        -d - w * 0.3,
        740,
      ],
      this.ink,
    );
    this.polygon(
      [
        -d - w * 0.32,
        -660,
        -d + w * 0.72,
        -620,
        -d + w * 0.44,
        -78,
        -d + w * 0.53,
        -181,
        -d + 0.13 * w,
        730,
        -d - w * 0.31,
        740,
      ],
      this.accent,
    );
    c.globalAlpha = 0.41;
    this.polygon(
      [
        -d - w * 0.28,
        -520,
        -d + w * 0.42,
        -512,
        -d + w * 0.19,
        612,
        -d - w * 0.13,
        562,
      ],
      this.dots,
    );
    c.globalAlpha = 1;
    this.polygon(
      [-d + w * 0.62, -574, -d + w * 0.72, -612, -d + w * 0.372, 62],
      this.edge,
    );
    this.polygon(
      [-d - 0.15 * w, 275, -d + 0.394 * w, 158, -d - 0.15 * w, 345],
      this.ink,
    );
    this.polygon(
      [-d - 0.2 * w, 237, -d + 0.51 * w, 81, -d - 0.12 * w, 256],
      this.ivory,
    );
    c.restore();
  }
  private title(progress: number, check: string, reveal: boolean) {
    const c = this.ctx,
      w = this.w,
      t = ease(progress / 0.155) * (1 - ease((progress - 0.81) / 0.19));
    if (t <= 0) return;
    const portrait = w < 810;
    c.save();
    if (portrait) {
      // Keep the mask below the actor's eyes, including on a tall phone.
      c.translate(-(1 - t) * w * 1.2, 0);
      this.polygon(
        [
          0,
          557,
          0.78 * w,
          492,
          0.55 * w,
          546,
          w,
          513,
          0.83 * w,
          626,
          w,
          603,
          w,
          706,
          0,
          847,
        ],
        this.ink,
      );
      this.polygon(
        [
          0,
          574,
          0.64 * w,
          521,
          0.42 * w,
          571,
          w,
          534,
          w,
          617,
          0.86 * w,
          665,
          0.97 * w,
          642,
          0.68 * w,
          737,
          0,
          823,
        ],
        this.accent,
      );
      c.globalAlpha = 0.36;
      this.polygon([0, 644, 0.85 * w, 539, 0.64 * w, 705, 0, 822], this.dots);
      c.globalAlpha = 1;
      this.polygon([0, 562, w * 0.72, 503, w * 0.16, 573], this.edge);
      this.polygon([w, 549, w, 574, w * 0.51, 590], this.ivory);
      this.polygon([0, 753, w * 0.73, 702, 0, 778], this.ink);
    } else this.slash(t);
    const word = check
      ? "将军"
      : reveal
        ? glyph(this.code)
        : names[this.code] || glyph(this.code);
    const spacing = word.length === 4 ? 165 : 193;
    c.translate(
      w * (portrait ? 0.458 : 0.208) - (1 - t) * w * 0.42,
      portrait ? 642 : 430,
    );
    c.rotate(-0.16);
    const scale = portrait
      ? Math.min(w / 818, 0.715)
      : Math.min(w / 1310, 1.35);
    c.scale(scale, scale);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    const fontsize =
      word.length === 1
        ? portrait
          ? 218
          : 327
        : word.length === 2
          ? 204
          : 151;
    c.font = fontsize + "px Brush,serif";
    for (let i = 0; i < word.length; i++) {
      const slide = ease((progress - 0.04 - i * 0.042) / 0.18);
      if (slide <= 0) continue;
      c.save();
      c.globalAlpha = slide;
      const row = i % 2,
        col = i < 2 ? 1 : 0;
      const x = portrait
        ? (i - (word.length - 1) / 2) * (word.length === 2 ? 202 : 152)
        : word.length === 4
          ? (col - 0.5) * 146
          : word.length === 2
            ? (i - 0.5) * 85
            : 0;
      const y = portrait
        ? i % 2
          ? -9
          : 9
        : word.length === 4
          ? (row - 0.5) * spacing + (col ? 0 : 76)
          : word.length === 2
            ? (i - 0.5) * spacing
            : 0;
      c.translate(x - 184 * (1 - slide) + 20 * progress, y);
      c.rotate((i % 2 ? 0.09 : -0.07) + 0.28 * (1 - slide));
      c.scale(1 + 0.5 * (1 - slide), 1 + 0.35 * (1 - slide));
      c.lineWidth = 15;
      c.strokeStyle = this.ink;
      c.strokeText(word[i], -7, 9);
      c.fillStyle = this.edge;
      c.fillText(word[i], -6, 9);
      c.lineWidth = 6;
      c.strokeText(word[i], 0, 0);
      c.fillStyle = this.ivory;
      c.fillText(word[i], 0, 0);
      c.restore();
    }
    c.save();
    if (portrait) c.translate(0, 155);
    else
      c.translate(word.length === 4 ? 6 : -16, word.length === 4 ? 272 : 216);
    c.rotate(0.047);
    const sub =
      (check === "将军" || check === "將軍" ? "CHECK" : check) ||
      (reveal ? (this.red ? "红 方" : "黑 方") : glyph(this.code));
    c.font = portrait ? "bold 39px Brush,serif" : "bold 32px Brush, serif";
    const size = Math.min(300, Math.max(82, c.measureText(sub).width + 40));
    this.polygon(
      [-size / 2, -27, size / 2 + 9, -25, size / 2 - 10, 22, -size / 2 - 9, 26],
      this.ink,
    );
    c.fillStyle = this.edge;
    c.fillText(sub, 0, 2, size - 12);
    c.restore();
    c.restore();
  }
  paint(
    time: number,
    close: number,
    impact: number,
    check: string,
    reveal: boolean,
    hasCut: boolean,
  ) {
    const c = this.ctx,
      w = this.w;
    c.clearRect(0, 0, w, 900);
    this.canvas.dataset.phase = check
      ? "check"
      : close > 0 && close < 1
        ? "portrait"
        : impact > 0.5
          ? "impact"
          : reveal
            ? "reveal"
            : "action";
    if (impact > 0.001) {
      this.rays(0.5 * w, 430, time, impact, true);
      c.save();
      c.globalCompositeOperation = "screen";
      const glow = c.createRadialGradient(w * 0.5, 435, 0, w * 0.5, 435, 380);
      glow.addColorStop(0, this.ivory);
      glow.addColorStop(0.18, this.edge);
      glow.addColorStop(1, "#00000000");
      c.fillStyle = glow;
      c.globalAlpha = impact * 0.46;
      c.fillRect(0, 0, w, 900);
      c.restore();
    }
    if (hasCut && close > 0 && close < 1) {
      const f = ease(close / 0.14) * (1 - ease((close - 0.78) / 0.22));
      this.rays(
        w * (w < 800 ? 0.53 : 0.644),
        w < 800 ? 312 : 401,
        close,
        0.59 * f,
      );
      c.save();
      c.globalAlpha = f;
      this.polygon([0, 0, w, 0, w, 68, 0, 222], this.ink);
      this.polygon([0, 900, w, 900, w, 685, 0, 843], this.ink);
      this.polygon([0, 222, w * 0.85, 90, 0, 233], this.edge);
      this.polygon([w, 662, w, 698, w * 0.41, 790], this.accent);
      this.polygon([w, 725, w, 731, w * 0.4, 792], this.ivory);
      for (let i = 0; i < 65; i++) {
        const x = rnd(i) * w,
          y = (i % 2 ? 858 : 194) - (144 * x) / w + Math.sin(i * 36) * 26;
        const l = 12 + rnd(i + 5) * 53;
        this.polygon(
          [x, y, x + l, y - l * 0.12, x + 15, y + 3],
          i % 2 ? this.edge : this.ink,
        );
      }
      c.restore();
      this.title(close, check, reveal);
    }
  }
}
