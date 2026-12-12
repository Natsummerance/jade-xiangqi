import type { Group } from "three";
import { Atelier, sides, type V } from "../atelier";
import { Relief, clamp, sin, cos, tau } from "./relief";
const pi = Math.PI;
export function groom(
  s: Atelier,
  head: Group,
  code: string,
  skin: (x: number, y: number) => number,
) {
  const woman = code === "bP" || code === "rA",
    old = code === "bK",
    king = code.endsWith("K"),
    fox = code === "bP";
  const tone = fox
      ? 0x7089a3
      : old
        ? 0x444c68
        : code === "rA"
          ? 0x220f25
          : 0x100e1c,
    glint = fox ? 0xe2f7ff : old ? 0xb5c4da : s.sun ? 0x382135 : 0x1e2742;
  let seed = 17641 + code.charCodeAt(1) * 153;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const d of sides) {
    const pivot: V = [d * 0.062, 0.035, 0.18];
    const brow = new Relief(s.joint(head, "brow" + d, pivot), pivot);
    const arch = (u: number, v: number, extra = 0): V => {
      const x = d * (0.019 + 0.094 * u);
      const tilt = woman
        ? fox
          ? 0.018
          : 0.009
        : king
          ? 0.027
          : code === "bA"
            ? 0.017
            : 0.022;
      const y =
        (woman ? 0.032 : 0.025) +
        tilt * u +
        0.006 * sin(pi * u) -
        0.008 * u ** 5 +
        v *
          (0.27 + 0.73 * sin(pi * u ** 0.77)) *
          (1 - u ** 5) *
          (woman ? 0.0039 : 0.0061);
      return [x, y, skin(x, y) + 0.001 + extra];
    };
    brow.surface(
      48,
      6,
      (u, v) => arch(u, 2 * v - 1),
      (u, v) =>
        brow.tint(
          fox ? 0x534159 : 0x2a1824,
          fox ? 0x67546a : 0x462539,
          Math.max(0, 0.85 - u * 3) + 0.17 * v,
        ),
    );
    for (let i = 0; i < 67; i++) {
      const u = rand() * 0.82,
        v = rand() * 2 - 1;
      brow.lock(
        [
          arch(u, v),
          arch(u + 0.065, v + 0.18, 0.0006),
          arch(u + 0.161, v * 0.82 + 0.04, 0.0001),
        ],
        0.00059,
        tone,
        tone,
        { n: 5 },
      );
    }
    brow.bake("brows", 0.79);
    const eyeX = code === "rK" ? 0.061 : code === "rP" ? 0.0585 : 0.0565;
    const lids = s.joint(head, "lid" + d, [d * eyeX, 0, 0.181]);
    const lash = new Relief(lids, [d * eyeX, 0, 0.181]);
    const eyelid = (t: number, off = 0): V => {
      const x = d * (eyeX - 0.031 + 0.067 * t);
      const a = code === "bP" || code === "rP" ? 0.159 : 0.106;
      const y =
        -0.0055 +
        (Math.abs(x) - eyeX) * a +
        (woman ? 0.0195 : 0.015) * sin(pi * t) +
        off;
      const z = skin(x, y + 0.0035);
      const delta = Math.abs(x) - eyeX;
      return [x, y, Math.max(0.192 - 0.005 * t - 10 * delta ** 2, z) + 0.001];
    };
    lash.surface(
      42,
      4,
      (t, v) =>
        eyelid(
          t,
          (v - 0.38) *
            (0.002 + 0.004 * sin(pi * t * 0.85)) *
            (woman ? 1 : 0.81),
        ),
      0x24101c,
    );
    const tail = eyelid(0.81);
    lash.lock(
      [
        eyelid(0.67),
        tail,
        [d * 0.095, tail[1] - 0.0005, 0.175],
        [d * (woman ? 0.114 : 0.105), tail[1] + (woman ? 0.01 : 0.003), 0.157],
      ],
      woman ? 0.0033 : 0.002,
      0x190f19,
      0x522833,
      { n: 14 },
    );
    for (let i = 0; i < 32; i++) {
      const t = (i + rand()) / 35;
      const [x, y, z] = eyelid(t);
      const h = (0.003 + 0.005 * t + 0.002 * rand()) * (woman ? 1 : 0.64);
      lash.lock(
        [
          [x, y, z - 0.001],
          [x + d * h * 0.38, y + 0.001, z + 0.004],
          [x + d * h, y + h * 0.51, z + 0.006],
        ],
        0.00069,
        0x190e18,
        0x361b24,
        { n: 4 },
      );
    }
    // Ink wing, lower corner and a narrow warm waterline.
    const corner = (u: number, shift: number): V => {
      const x = d * (eyeX + 0.039 * u),
        y = -0.013 + 0.018 * u * u + shift;
      return [
        x,
        y,
        Math.max(0.189 - 0.017 * u * u, skin(x, y - 0.002)) + 0.001,
      ];
    };
    lash.lock(
      [corner(0.37, 0), corner(0.69, 0), corner(0.9, 0), eyelid(1)],
      0.00093,
      0x944d48,
      0x25121c,
      { n: 14, root: 0.04 },
    );
    lash.bake("brows", 0.78);
    if (fox || code === "rP") {
      const mark = new Relief(head);
      for (let j = 0; j < (fox ? 2 : d === 1 ? 1 : 0); j++) {
        const arc = Array.from({ length: 10 }, (_, i): V => {
          const u = i / 9,
            x = d * ((fox ? 0.078 : 0.089) + 0.038 * u + 0.006 * j);
          const y =
            (fox ? -0.032 - 0.012 * j : -0.05) +
            u * (fox ? 0.016 : 0.041) +
            0.005 * u * u;
          return [x, y, skin(x, y) + 0.00057];
        });
        mark.lock(
          arc,
          fox ? 0.00236 : 0.0012,
          fox ? 0x337b89 : 0x8a4337,
          fox ? 0x103348 : 0x733c38,
          { flat: 0.38, root: 0.02, n: 11 },
        );
      }
      mark.bake("brows", 0.69);
    }
    const wisp = s.joint(head, "wisp" + d, [d * 0.13, 0.09, 0.075]);
    const ear = s.joint(head, "earring" + d, [d * 0.152, -0.075, 0.036]);
    if (woman) {
      for (let k = 0; k < 5; k++)
        s.oval(
          ear,
          k % 2 ? "light" : "metal",
          [0, -k * 0.015, 0],
          [0.006, 0.008, 0.006],
        );
      s.gem(ear, "jade", [0, -0.086, 0], [0.011, 0.022, 0.011]);
      s.hoop(
        ear,
        "metal",
        [0, -0.081, 0],
        0.018,
        0.0019,
        [0, d * 0.7, 0],
        [0.87, 1.61, 1],
      );
    }
    const wisps = new Relief(wisp, [d * 0.13, 0.09, 0.075]);
    for (let i = 0; i < (woman ? 60 : 39); i++) {
      const f = i / (woman ? 60 : 39),
        x = d * (0.126 + 0.022 * f),
        z = 0.113 - 0.053 * f;
      const length =
        (woman ? 0.245 : king ? 0.157 : 0.103) * (0.6 + 0.46 * rand());
      const path: V[] = [
        [d * (0.076 + 0.029 * f), 0.137 - 0.021 * f, 0.121],
        [x, 0.077, z + 0.017],
        [x + d * 0.011, 0.034, z + 0.006],
        [x + d * 0.007, 0.038 - length * 0.49, z - 0.016],
        [x + d * (0.028 * rand() - 0.015), 0.037 - length, z + 0.012 * rand()],
      ];
      wisps.lock(
        path,
        i % 7 === 0 ? 0.0062 : 0.00155,
        tone,
        i % 4 ? glint : tone,
        { n: 12, flat: 0.5, bend: 1.15 },
      );
    }
    // Face-framing locks, kept in a separate pivot from the crown.
    const sweep = fox ? -1 : code === "rP" || code === "bA" ? 1 : -1;
    for (let j = 0; j < (woman ? 5 : 3); j++) {
      const tall = sweep === d;
      const yEnd =
        (woman
          ? tall
            ? -0.325
            : -0.249
          : king
            ? -0.148
            : tall
              ? -0.193
              : -0.112) +
        0.019 * j;
      for (let k = 0; k < 12; k++) {
        const u = k / 12,
          wave = 0.012 * j;
        const path: V[] = [
          [d * (0.027 + wave), 0.18, 0.157],
          [d * (0.087 + wave * 0.46), 0.129, 0.188 - wave * 0.45],
          [
            d * (0.102 + 0.022 * u + wave * 0.36),
            0.081 + 0.003 * j,
            0.17 - wave * 0.51,
          ],
          [d * (0.132 + wave * 0.5), 0.008 + 0.02 * u, 0.139 - wave],
          [d * (0.132 + wave * 0.61), yEnd * 0.47, 0.122 + 0.018 * u - wave],
          [
            d * (0.128 + 0.003 * u + wave * 0.57),
            yEnd * 0.74,
            0.134 + 0.012 * u - wave,
          ],
          [
            d * (0.122 + wave * 0.36 - 0.008 * u),
            yEnd - 0.049 * u,
            0.149 + 0.022 * u,
          ],
        ];
        wisps.lock(
          path,
          k === 0 ? 0.009 : k === 4 ? 0.005 : 0.00128,
          tone,
          k % 3 === 1 ? glint : tone,
          { n: 22, end: 0.004, groove: k === 0, bend: 0.88, flat: 0.42 },
        );
      }
    }
    wisps.bake("locks", 0.41);
  }
  const cap = new Relief(head);
  // Side-parted comb lines leave the temples exposed near the ear, then
  // sweep up and back toward a knot. Tiny scallops break up the hairline.
  const edge = (a: number) => {
    const q = 1 - cos(a);
    return (
      0.106 +
      0.014 * sin(a * 5) ** 2 -
      0.052 * clamp(q * 1.95) -
      0.064 * clamp((q - 0.42) * 2.7) -
      0.128 * clamp((q - 1.035) * 2.6) +
      0.003 * sin(17 * a)
    );
  };
  const shell = (a: number, t: number, lift: number): V => {
    const lo = edge(a),
      theta = Math.acos((lo - 0.01) / 0.23) * (1 - t),
      y = 0.01 + 0.23 * cos(theta);
    const u = sin(theta);
    const z = 0.004 + (woman ? 0.214 : 0.225) * u * cos(a);
    const x = 0.17 * u * sin(a);
    return [
      x * (1 + lift),
      y + 0.028 * t * t + lift * 0.127 * (1 - u * 0.8),
      z * (1 + lift) - 0.075 * t * t,
    ];
  };
  cap.surface(122, 26, (u, v) => shell(u * tau, v, 0), tone, true);
  for (let i = 0; i < 424; i++) {
    const a = ((i + rand() * 0.7) / 424) * tau;
    const drift = (woman ? 0.43 : 0.19) * sin(a) + 0.093 * sin(3 * a + 1.49);
    const hairline = (rand() - 0.71) * 0.041;
    const lift = 0.012 + 0.093 * rand();
    const pts = Array.from({ length: 10 }, (_, j): V => {
      const u = j / 9;
      return shell(
        a + drift * u + 0.028 * sin(7 * u + i * 0.43),
        hairline + (1 - hairline) * u,
        lift * sin(u * 2.6) + 0.005,
      );
    });
    cap.lock(
      pts,
      i % 5 ? 0.00143 : 0.0059,
      tone,
      rand() < 0.38 ? tone : glint,
      { n: 15, root: 0.06, end: 0.22, flat: 0.69, bend: 0.31 },
    );
  }
  for (const d of sides) {
    for (let i = 0; i < 30; i++) {
      const f = i / 30;
      const a = d * (0.015 + f * 0.91);
      const p = shell(a, 0, 0.015);
      const top = shell(a + 0.22 * d, 0.51, 0.082);
      const fling: V = [p[0] * 0.72, p[1] - 0.006 * rand(), p[2] * 1.018];
      if (Math.abs(a) < 0.98) fling[2] = skin(fling[0], fling[1]) - 0.001;
      cap.lock(
        [fling, p, [p[0] + d * 0.009, p[1] + 0.019, p[2] - 0.006], top],
        0.00064,
        glint,
        tone,
        { n: 9, root: 0.02 },
      );
    }
  }
  // Small clusters with common roots, split ends and an offset parting.
  for (const d of sides) {
    const part = fox ? -0.37 : woman ? 0.32 : old ? -0.12 : 0.21;
    for (let j = 0; j < 6; j++) {
      const base = part + d * (0.03 + 0.055 * j),
        wave = Math.sin(j * 8.3);
      for (let k = 0; k < 14; k++) {
        const t = (k + rand()) / 14;
        const root = shell(base + 0.06 * t, 0.3 + 0.04 * t, 0.065);
        const mid = shell(base + d * 0.123, 0.047 + 0.091 * t, 0.042);
        const x = d * (0.095 + 0.024 * rand()) + 0.011 * part;
        const y = (woman ? 0.077 : 0.09) + wave * 0.008 - 0.02 * t;
        const tail: V = [x, y, Math.max(0.151, skin(x, y)) + 0.01];
        const free = woman && d * part < 0 && j < 2;
        const tip: V = free
          ? [
              d * (0.11 + 0.017 * t),
              -0.071 - 0.056 * t + 0.016 * wave,
              0.147 + 0.019 * t,
            ]
          : [d * 0.156, -0.002 + 0.018 * wave + 0.054 * t, 0.075];
        const bend: V = [
          (mid[0] + x) * 0.5,
          y + 0.027 * t + 0.012 + 0.011 * wave,
          (woman ? 0.207 : 0.217) - 0.016 * t,
        ];
        cap.lock(
          [root, mid, bend, tail, [x + d * 0.021, y - 0.027, 0.147], tip],
          k % 4 ? 0.00078 : 0.0039,
          k % 3 ? tone : glint,
          glint,
          { n: 19, flat: 0.52, root: 0.16, end: 0.01, bend: 0.5 },
        );
      }
    }
  }
  if (!king) {
    const side = fox || code === "bA" ? -1 : 1;
    const lengths = woman
      ? [0.086, 0.077]
      : code === "bA"
        ? [0.063, 0.088]
        : [0.056, 0.036, 0.023];
    for (let i = 0; i < lengths.length; i++)
      for (let k = 0; k < 14; k++) {
        const f = (k + rand()) / 14,
          d = side,
          root = 0.006 + 0.019 * i;
        const pt: V[] = [
          [-d * 0.033, 0.197, 0.148],
          [d * (root - 0.022 + 0.019 * f), 0.163, 0.196],
          [d * (root + 0.016 * f), 0.105 + 0.011 * f, 0.221 - 0.009 * i],
          [
            d * (root + 0.008 + 0.013 * f),
            0.077 + 0.005 * f,
            0.217 - 0.008 * i,
          ],
          [
            d * (root + 0.026 + f * 0.014),
            lengths[i] - 0.008 * f,
            0.209 - 0.005 * i,
          ],
        ];
        cap.lock(pt, k % 5 ? 0.00106 : 0.0068, k % 4 ? tone : glint, tone, {
          root: 0.38,
          n: 18,
          bend: 0.61,
          flat: 0.51,
        });
      }
  }
  if (woman) {
    // Tiny painted huadian: each petal follows the curvature of the brow.
    for (const d of [-1, 0, 1]) {
      const petal = (t: number): V => {
        const x = d * 0.012 * t,
          y = 0.057 + t * (d ? 0.009 : 0.024);
        return [x, y, skin(x, y) + 0.00085];
      };
      cap.lock(
        [petal(0), petal(0.49), petal(1)],
        d ? 0.0017 : 0.0039,
        fox ? 0x18665a : 0x900615,
        fox ? 0x31adae : 0xde2913,
        { n: 11, flat: 0.5, root: 0.05 },
      );
    }
  }
  cap.bake("locks", 0.54);
  const trail = s.joint(head, "mane", [0, 0.117, -0.139]);
  const fall = new Relief(trail);
  const long = fox || code === "rA" || old;
  for (let i = 0; i < (long ? 160 : 74); i++) {
    const f = i / (long ? 160 : 74),
      d = i % 2 ? 1 : -1;
    const a = f * 2.93 + 0.1;
    const r = 0.097 + 0.046 * rand(),
      x = d * r * Math.abs(cos(a)),
      z = -r * sin(a);
    const lim = (long ? 0.68 : 0.315) * (0.66 + rand() * 0.55);
    fall.lock(
      [
        [0, 0.054, 0.02],
        [x * 0.77, 0.006, 0.028 + z * 0.5],
        [x, -0.12, z + 0.022],
        [x * 1.07, -0.52 * lim - 0.047, z + 0.011],
        [x * 0.92 + d * 0.016, -lim * 0.83, z - 0.07],
        [x + d * 0.026, -lim, z - 0.104],
      ],
      i % 4 ? 0.003 : 0.015,
      tone,
      i % 5 ? glint : tone,
      { n: 14, flat: 0.63, bend: 1 },
    );
  }
  fall.bake("locks", 0.54);
}
