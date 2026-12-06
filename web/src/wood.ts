import * as T from "three";
import { glyph } from "./common";
const tau = Math.PI * 2;
export function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  draw(a.getContext("2d")!);
  const m = new T.CanvasTexture(a);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 8;
  return m;
}
function grain(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  col: number[],
  power: number,
  seed: number,
) {
  let s = seed;
  const rand = () =>
    ((s = (Math.imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296;
  const tex = c.createImageData(w, h),
    d = tex.data;
  const stripes = Array.from({ length: h * 2 }, () => rand() * 2 - 1);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      let a =
        y +
        h * 0.3 +
        Math.sin(x * 0.006 + y * 0.003) * h * 0.012 +
        Math.sin(x * 0.0013 + y * 0.011) * h * 0.018 +
        Math.sin(x * 0.012 + y * 0.04) * h * 0.001;
      let b =
        a * 0.16 +
        3 * Math.sin(x * 0.002 + a * 0.033) +
        Math.sin(x * 0.007 + a * 0.023);
      let f = a % 1,
        line = stripes[Math.floor(a)] * (1 - f) + stripes[Math.ceil(a)] * f;
      let v =
        power *
        (line * 5 +
          (rand() - 0.5) * 13 +
          Math.sin(b) * 2.7 +
          Math.sin(b * 0.22) * 4 -
          Math.pow(Math.abs(Math.cos(b * 0.43)), 12) * 6);
      for (let j = 0; j < 3; j++) d[i + j] = col[j] + v;
      d[i + 3] = 255;
    }
  c.putImageData(tex, 0, 0);
}
export function boardArt() {
  const u = 200,
    w = 1880,
    h = 2080;
  return paint(w, h, (c) => {
    grain(c, w, h, [229, 178, 109], 1.1, 497);
    let g = c.createRadialGradient(
      w * 0.43,
      h * 0.4,
      w * 0.25,
      w * 0.5,
      h * 0.5,
      w * 0.74,
    );
    g.addColorStop(0, "#fff0b958");
    g.addColorStop(0.76, "#bf672118");
    g.addColorStop(0.95, "#77331566");
    g.addColorStop(1, "#5a270d8f");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.translate(140, 140);
    function line(x: number, y: number, a: number, b: number, width = 4.5) {
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(x * u, y * u);
      c.lineTo(a * u, b * u);
      c.stroke();
    }
    // The pale lower lip of a recessed line catches the light.
    for (let p = 0; p < 2; p++) {
      c.save();
      c.translate(0, p === 0 ? 3 : 0);
      c.strokeStyle = p ? "#5b301a" : "#ffeab6";
      for (let y = 0; y <= 9; y++) line(0, y, 8, y);
      for (let x = 0; x <= 8; x++) {
        line(x, 0, x, x === 0 || x === 8 ? 9 : 4);
        line(x, 5, x, 9);
      }
      for (let y of [0, 7]) {
        line(3, y, 5, y + 2);
        line(5, y, 3, y + 2);
      }
      c.lineWidth = 7;
      c.strokeRect(-14, -14, 1628, 1828);
      for (let y of [2, 3, 6, 7])
        for (let x of y === 2 || y === 7 ? [1, 7] : [0, 2, 4, 6, 8])
          for (let a of [-1, 1])
            for (let b of [-1, 1]) {
              if (x + a < 0 || x + a > 8) continue;
              line(
                x + a * 0.058,
                y + b * 0.19,
                x + a * 0.058,
                y + b * 0.058,
                5.5,
              );
              line(
                x + a * 0.058,
                y + b * 0.058,
                x + a * 0.19,
                y + b * 0.058,
                5.5,
              );
            }
      c.restore();
    }
    // Mountain washes inside the river
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.moveTo(0, 996);
      for (let i = 0; i <= 1600; i++) {
        let t = i + j * 153;
        let y =
          958 -
          j * 10 -
          32 * Math.sin(t * 0.013) -
          10 * Math.sin(t * 0.044) -
          4 * Math.cos(t * 0.14) -
          2 * Math.cos(t * 0.39) -
          25 * Math.sin(t * 0.006);
        c.lineTo(i, Math.max(y, 812));
      }
      c.lineTo(1600, 996);
      c.fillStyle = "rgba(112,63,24,.048)";
      c.fill();
    }
    c.font = "140px Brush";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let [i, ch] of Array.from("楚河汉界").entries()) {
      c.fillStyle = "#ffde9d";
      c.fillText(ch, [278, 491, 1109, 1322][i], 914);
      c.fillStyle = "#57301b";
      c.fillText(ch, [278, 491, 1109, 1322][i], 910);
    }
    for (let j of [1, 2]) {
      c.strokeStyle = "#663314";
      c.lineWidth = j === 1 ? 4 : 2;
      c.strokeRect(-127 + j * 9, -127 + j * 9, 1854 - j * 18, 2054 - j * 18);
    }
    // Inlaid meander edging and corner joints
    for (let k = 0; k < 4; k++) {
      c.save();
      c.translate(k === 1 || k === 2 ? 1600 : 0, k >= 2 ? 1800 : 0);
      c.rotate((k * Math.PI) / 2);
      let len = k % 2 === 0 ? 1600 : 1800;
      c.strokeStyle = "#753914";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-89, -89);
      c.lineTo(len + 89, -89);
      c.stroke();
      for (let x = -100; x < len + 100; x += 50) {
        c.beginPath();
        c.moveTo(x, -105);
        c.lineTo(x + 39, -105);
        c.lineTo(x + 39, -76);
        c.lineTo(x + 12, -76);
        c.lineTo(x + 12, -94);
        c.lineTo(x + 27, -94);
        c.stroke();
      }
      c.restore();
    }
  });
}
export function face(code: string) {
  let hidden = code.endsWith("?"),
    red = code[0] === "r",
    dark = red ? "#ae1d0c" : "#18191a";
  return paint(384, 384, (c) => {
    grain(
      c,
      384,
      384,
      hidden ? [99, 49, 24] : [246, 209, 154],
      0.66,
      code.charCodeAt(1) * 131 + code.charCodeAt(0),
    );
    c.translate(192, 192);
    let g = c.createRadialGradient(-38, -50, 20, 0, 0, 194);
    g.addColorStop(0, "#fff6d328");
    g.addColorStop(0.69, "#fff2cd10");
    g.addColorStop(0.84, "#a04b1930");
    g.addColorStop(0.94, "#ffedad65");
    g.addColorStop(1, "#682402a0");
    c.fillStyle = g;
    c.fillRect(-192, -192, 384, 384);
    function ring(r: number, w: number, color: string) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    ring(179, 6, "#985325");
    ring(171, 4, "#ffe3ac");
    ring(158, 7, hidden ? "#e6ac60" : dark);
    ring(146, 3, hidden ? "#e9b461" : dark);
    if (hidden) {
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12);
        c.strokeStyle = "#dda150";
        c.strokeRect(10, 10, 80, 80);
      }
      ring(43, 8, "#f2b65d");
      return;
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    let ch = glyph(code);
    c.font = "254px Brush, serif";
    c.fillStyle = "#fff4c9";
    c.fillText(ch, 1, 20, 264);
    c.lineWidth = 3;
    c.strokeStyle = red ? "#7f1c0d" : "#29190e";
    c.strokeText(ch, 0, 14, 264);
    c.fillStyle = dark;
    c.fillText(ch, 0, 14, 264);
  });
}
export function shadow() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#240b02e0");
    g.addColorStop(0.59, "#220e049e");
    g.addColorStop(0.72, "#2f10046d");
    g.addColorStop(0.86, "#33160628");
    g.addColorStop(1, "#36110000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
