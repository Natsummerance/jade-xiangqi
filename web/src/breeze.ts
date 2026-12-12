// Menus have their own low-frequency clock. No second WebGL context is
// allocated while the match board is resident in the background.
const { sin, cos, PI } = Math;
const wrap = (v: number) => v - Math.floor(v);
const seed = (i: number) => wrap(sin(17.141 * i + 53) * 12917.807);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let run: ((on: boolean) => void) | undefined;
export function breeze(scene: HTMLElement, visible: boolean) {
  if (!run) run = create(scene);
  run(visible);
}
function create(scene: HTMLElement) {
  const art = document.createElement("canvas");
  art.className = "autumn";
  art.ariaHidden = "true";
  const c = art.getContext("2d");
  if (!c) return () => {};
  const ctx = c;
  const leaves = Array.from({ length: 22 }, (_, i) => ({
    s: seed(i),
    a: seed(i + 38),
    b: seed(i + 44),
    i,
  }));
  let raf = 0,
    active = false,
    prev = 0,
    t = 0,
    width = 0,
    height = 0,
    wind = 0,
    pointer = 0;
  scene.addEventListener(
    "pointermove",
    (e) => {
      if (e.isPrimary) pointer = Math.max(-1, Math.min(1, e.movementX / 30));
    },
    { passive: true },
  );
  function leaf(x: number, y: number, r: number, phase: number, idx: number) {
    const roll = cos(phase),
      bank = sin(phase * 0.68);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(phase * 0.57 + bank * 0.3);
    ctx.scale(r, r);
    // Two curved halves twist independently about a narrow midrib.
    for (const d of [-1, 1]) {
      const arc = d * 0.52 * roll + 0.09 * bank;
      ctx.beginPath();
      ctx.moveTo(-0.97, 0);
      ctx.bezierCurveTo(-0.45, arc * 0.55, -0.42, arc * 1.43, 0.1, arc);
      ctx.quadraticCurveTo(0.57, arc * 0.72, 1.03, 0.17 * bank);
      ctx.quadraticCurveTo(-0.19, -0.19 * bank, -0.97, 0);
      ctx.fillStyle =
        idx % 4
          ? d * roll > 0
            ? "#c2461e"
            : "#8e2818"
          : d * roll > 0
            ? "#f6be5d"
            : "#c67729";
      ctx.fill();
    }
    ctx.strokeStyle = "#ffdb85";
    ctx.lineWidth = 0.052;
    ctx.beginPath();
    ctx.moveTo(-1.2, 0.035);
    ctx.quadraticCurveTo(-0.18, -0.18 * bank, 0.96, 0.14 * bank);
    ctx.stroke();
    ctx.restore();
  }
  function crane(x: number, y: number, scale: number, flap: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const d of [1, -1]) {
      const wing = d * flap;
      ctx.beginPath();
      ctx.moveTo(-0.14, 0);
      ctx.quadraticCurveTo(0.03, -0.42 * wing - 0.13, 0.53 * d, -0.61 * wing);
      ctx.quadraticCurveTo(0.92 * d, -0.8 * wing, 1.4 * d, -0.58 * wing - 0.09);
      ctx.quadraticCurveTo(
        0.76 * d,
        -0.52 * wing,
        0.5 * d,
        -0.43 * wing + 0.04,
      );
      ctx.lineTo(0.07, 0.1);
      ctx.fillStyle = d === 1 ? "#483228" : "#77503a";
      ctx.fill();
    }
    ctx.lineWidth = 0.11;
    ctx.strokeStyle = "#422d25";
    ctx.beginPath();
    ctx.moveTo(-0.65, 0.21);
    ctx.quadraticCurveTo(-0.18, 0.08, 0.17, -0.03);
    ctx.quadraticCurveTo(0.42, -0.29, 0.65, -0.2);
    ctx.stroke();
    ctx.restore();
  }
  function paint(now: number) {
    raf = 0;
    if (!active || document.hidden || reduced.matches || !scene.isConnected)
      return;
    raf = requestAnimationFrame(paint);
    if (now - prev < 32) return;
    const dt = Math.min(0.067, (now - prev) / 1000);
    prev = now;
    if (
      document.querySelector("dialog[open]") ||
      document.body.classList.contains("cinema")
    )
      return;
    t += dt;
    if (!art.isConnected) scene.prepend(art);
    const w = scene.clientWidth,
      h = scene.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      const ratio = Math.min(1.65, devicePixelRatio, 1900 / Math.max(w, h));
      art.width = Math.round(w * ratio);
      art.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    ctx.clearRect(0, 0, w, h);
    wind += (pointer - wind) * 0.07;
    pointer *= 0.96;
    const small = h > w * 0.98,
      unit = Math.min(w, h);
    // A flock crosses the sun in staggered pairs, then banks into mist.
    for (let i = 0; i < 9; i++) {
      const trail = Math.ceil(i / 2),
        side = i % 2 ? 1 : -1;
      const u = wrap(0.38 + t * 0.037 - (trail + 0.4 * seed(i)) * 0.039);
      const x = w * ((small ? -0.05 : 0.26) + u * (small ? 0.53 : 0.325));
      const y =
        h *
        ((small ? 0.147 : 0.184) -
          u * 0.127 +
          sin(t * 0.66 + side) * 0.014 +
          trail * side * 0.017 +
          seed(i) * 0.014);
      ctx.globalAlpha = 0.82 * Math.min(1, u * 6, (1 - u) * 9);
      crane(
        x,
        y,
        unit * (0.0072 + 0.007 * seed(i + 10)),
        sin(t * (3.12 + seed(i) * 1.47) + i * 2.31),
      );
    }
    // Long gold filaments skim the ridge on the rising gust.
    for (let k = 0; k < 5; k++) {
      const u = wrap(t * 0.115 + k * 0.196);
      const x = (1.17 - u * 0.9) * w,
        y =
          h * ((small ? 0.22 : 0.46) + 0.12 * sin(4 * u + k * 0.4) + 0.026 * k);
      const ink = ctx.createLinearGradient(x - w * 0.24, 0, x + w * 0.28, 0);
      ink.addColorStop(0, "#ffe09b00");
      ink.addColorStop(0.55, "#fff0b9");
      ink.addColorStop(1, "#ffc67500");
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.38 * sin(PI * u);
      ctx.lineWidth = 0.8 + (k % 2) * 0.7;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.24, y);
      ctx.bezierCurveTo(
        x,
        y + h * 0.07,
        x,
        y - h * 0.09,
        x + w * 0.28,
        y - h * 0.13,
      );
      ctx.stroke();
    }
    for (const { s, a, b, i } of leaves) {
      const u = wrap(s + t * (0.043 + a * 0.065));
      const x =
        w * (1.12 - u * 1.27 + 0.082 * sin(10 * u + b * 8) + 0.037 * wind);
      const y =
        h *
        (-0.22 +
          1.34 * u +
          0.37 * (b - 0.46) +
          0.074 * sin(t * 1.2 + a * 9) +
          0.063 * cos(u * 15));
      const inText = small ? y > h * 0.44 : x < w * 0.395;
      ctx.globalAlpha =
        Math.min(1, u * 9, (1 - u) * 9) * (inText ? 0.19 : 0.55 + 0.39 * a);
      leaf(
        x,
        y,
        (0.007 + 0.021 * a * a) * unit,
        9 * b + t * (1.7 + 2 * s) + wind * 0.38,
        i,
      );
    }
    ctx.globalAlpha = 1;
  }
  const start = () => {
    cancelAnimationFrame(raf);
    art.hidden = reduced.matches;
    prev = 0;
    if (active && !document.hidden && !reduced.matches)
      raf = requestAnimationFrame(paint);
  };
  document.addEventListener("visibilitychange", start);
  reduced.addEventListener("change", start);
  return (on: boolean) => {
    active = on;
    start();
  };
}
