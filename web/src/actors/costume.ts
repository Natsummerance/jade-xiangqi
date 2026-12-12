import { palm3d } from "./life";
/** Cut the robe from curved panels and lay the braid back onto the same surface.
 * Coordinates are local to each articulated joint. All trims share the three
 * enamel / gilding / light batches of the underlying figure. */
import {
  CatmullRomCurve3,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
} from "three";
import { Atelier, pi, sides, type V, type Paint } from "./atelier";

const sin = Math.sin,
  cos = Math.cos,
  tau = 2 * pi;
type Surface = (u: number, v: number) => V;
const line = (n: number, f: (t: number) => V) =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));
function cloth(
  s: Atelier,
  g: Group,
  p: Paint,
  n: number,
  m: number,
  f: Surface,
) {
  const pos: number[] = [],
    tri: number[] = [];
  for (let j = 0; j <= m; j++) {
    for (let i = 0; i <= n; i++) {
      pos.push(...f(i / n, j / m));
      if (i < n && j < m) {
        const a = j * (n + 1) + i,
          b = a + n + 1;
        tri.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  s.pour(g, p, geo);
}

function stitch(
  s: Atelier,
  g: Group,
  p: Paint,
  w: number,
  n: number,
  path: (t: number) => V,
) {
  s.curl(g, p, line(n, path), w, w, undefined, n);
}
function circ(
  s: Atelier,
  g: Group,
  p: Paint,
  at: V,
  r: number,
  depth: number,
  w: number,
) {
  stitch(s, g, p, w, 30, (t) => [
    at[0] + r * sin(t * tau),
    at[1],
    at[2] + depth * cos(t * tau),
  ]);
}

/** Pierced quatrefoil settings, on the breast, waist, cuff and boot. */
function mount(
  s: Atelier,
  g: Group,
  at: V,
  r: number,
  p: Paint,
  turn = 0,
  petals = 6,
) {
  const [x, y, z] = at;
  const P = (u: number, v: number, h: number): V => [
    x + r * (cos(turn) * u + sin(turn) * h),
    y + r * v,
    z + r * (cos(turn) * h - sin(turn) * u),
  ];
  s.oval(
    g,
    "bronze",
    P(0, 0, -0.045),
    [r * 0.98, r * 0.97, r * 0.25],
    [0, turn, 0],
  );
  for (let j = 0; j < petals; j++) {
    const a = (tau * j) / petals;
    s.gem(
      g,
      j % 2 ? "metal" : "light",
      P(sin(a) * 0.77, cos(a) * 0.77, 0.16),
      [r * 0.24, r * 0.52, r * 0.19],
      [0, turn, -a],
    );
  }
  s.hoop(g, "metal", P(0, 0, 0.245), r * 0.611, r * 0.088, [0, turn, 0]);
  s.oval(g, p, P(0, 0, 0.218), [r * 0.53, r * 0.57, r * 0.27], [0, turn, 0]);
  s.gem(
    g,
    "light",
    P(-0.155, 0.234, 0.469),
    [r * 0.074, r * 0.139, r * 0.07],
    [0, turn, -0.5],
  );
}

function knot(
  s: Atelier,
  g: Group,
  at: V,
  drop: number,
  p: Paint,
  sway: number,
) {
  const [x, y, z] = at;
  for (const d of sides) {
    s.curl(
      g,
      "metal",
      [
        [x, y, z],
        [x + d * 0.026, y - 0.032, z + 0.006],
        [x, y - 0.056, z + 0.015],
        [x - d * 0.023, y - 0.031, z + 0.01],
        [x, y, z + 0.005],
      ],
      0.005,
      0.005,
      undefined,
      13,
    );
  }
  s.oval(g, p, [x, y - 0.028, z + 0.018], [0.015, 0.017, 0.012]);
  s.band(g, "metal", [x, y - 0.064, z + 0.009], 0.017, 0.011, 0.02);
  for (let i = -3; i <= 3; i++) {
    s.curl(
      g,
      i === 0 ? "metal" : p,
      [
        [x + 0.003 * i, y - 0.069, z + 0.012],
        [
          x + 0.006 * i + sway * 0.32,
          y - 0.075 - 0.41 * drop,
          z + 0.018 - 0.003 * i * i,
        ],
        [
          x + 0.009 * i + sway,
          y - 0.07 - drop + 0.002 * i * i,
          z + 0.038 - 0.003 * i * i,
        ],
      ],
      0.0065,
      0.002,
      undefined,
      6,
    );
  }
}
function mantle(s: Atelier, g: Group, kind: string) {
  const royal = kind === "K",
    aide = kind === "A";
  const width = royal ? 0.488 : aide ? 0.495 : 0.4,
    height = royal ? 0.914 : aide ? 0.868 : 0.74;
  const clothAt = (a: number, t: number, lift = 0): V => {
    const edge = Math.abs(a);
    const flare = sin((t * pi) / 2);
    const x =
      width * a * (0.423 + 0.577 * flare) + 0.031 * t * t * sin(5 * a + t * 3);
    const hem = 0.057 * Math.cos(a * 2 * pi) + 0.039 * Math.cos(a * 5 * pi);
    const y = -height * t + t * t * (hem + 0.113 * edge * edge);
    const z =
      -0.122 -
      (royal ? 0.38 : 0.34) * t * t +
      0.093 * edge * edge -
      (0.018 + 0.023 * t) * cos(pi * (a * 5 + 0.13 * t)) -
      0.054 * sin(t * pi) -
      lift;
    return [x, y, z];
  };
  cloth(s, g, royal ? "shade" : "coat", 66, 18, (u, t) =>
    clothAt(u * 2 - 1, t),
  );
  for (const d of sides) {
    stitch(s, g, "metal", 0.009, 20, (t) => clothAt(d, t));
    stitch(s, g, "light", 0.0035, 20, (t) => clothAt(0.934 * d, t, 0.001));
    stitch(s, g, royal ? "metal" : "silk", 0.006, 26, (t) =>
      clothAt(d * (0.45 + 0.25 * Math.sin(pi * t)), t, 0.003),
    );
    // Woven cloud border sits on the ripples, including the reverse of the cape.
    stitch(s, g, royal ? "metal" : "light", 0.004, 38, (t) =>
      clothAt(d * t, 0.878 + 0.019 * cos(6 * pi * t), 0.003),
    );
    stitch(s, g, "bronze", 0.007, 28, (t) => clothAt(d * t, 0.932, 0.004));
  }
  stitch(s, g, "metal", 0.011, 64, (t) => clothAt(2 * t - 1, 1));
  // A raised flame or moonburst on the great mantle, visible during the orbit.
  if (kind !== "P") {
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4;
      const motif = (u: number, t: number) => {
        const x = 0.079 * sin(pi * t) * (2 * u - 1),
          y = 0.064 + 0.415 * t;
        return clothAt(
          y * sin(a) + x * cos(a),
          0.47 + 0.365 * (y * cos(a) - x * sin(a)),
          0.014,
        );
      };
      cloth(s, g, i % 2 ? "bronze" : "metal", 6, 17, motif);
      stitch(s, g, "light", 0.002, 15, (t) => motif(0.5, t));
    }
  }
}

function boots(s: Atelier, body: Group, d: number, kind: string) {
  const leg = s.joint(body, "leg" + d, [d * 0.126, 0.538, 0]);
  const knee = s.joint(leg, "knee" + d, [0, -0.215, 0.012]);
  const foot = s.joint(knee, "ankle" + d, [0, -0.221, -0.012]);
  const clothColor: Paint = kind === "A" ? "coat" : "shade";
  // Upper breeches, padded knee and strapped gaiters overlap at the pivots.
  s.oval(leg, clothColor, [0, -0.093, 0.006], [0.097, 0.172, 0.103]);
  s.oval(leg, clothColor, [0, -0.154, 0.002], [0.091, 0.093, 0.102]);
  for (let i = 0; i < 3; i++)
    circ(
      s,
      leg,
      i === 2 ? "metal" : i === 1 ? "shade" : "bronze",
      [0, -0.103 - i * 0.038, 0.007],
      0.096 - 0.003 * i,
      0.102 - 0.002 * i,
      0.005,
    );
  for (const sign of sides)
    stitch(s, leg, "bronze", 0.003, 11, (t) => [
      sign * (0.067 + 0.02 * sin(t * pi)),
      0.016 - t * 0.204,
      0.062 + 0.004 * sin(3 * t * pi),
    ]);
  s.oval(knee, "boot", [0, -0.004, 0], [0.088, 0.085, 0.091]);
  s.band(
    knee,
    "boot",
    [0, -0.12, -0.006],
    0.068,
    0.087,
    0.196,
    [1, 1, 1.088],
    [0.067, 0, 0],
  );
  s.oval(knee, "boot", [0, -0.079, -0.021], [0.083, 0.102, 0.088]);
  for (let j = 0; j < 3; j++) {
    const y = -0.058 - 0.055 * j;
    s.band(
      knee,
      j === 0 ? "metal" : "bronze",
      [0, y, -0.011],
      0.092 - j * 0.007,
      0.095 - j * 0.007,
      0.015,
      [1, 1, 1.087],
      [d * 0.098, 0, d * (j % 2 ? -0.097 : 0.058)],
    );
  }
  s.oval(knee, "bronze", [0, -0.016, 0.068], [0.074, 0.084, 0.035]);
  mount(s, knee, [0, -0.012, 0.096], 0.046, "coat");
  s.oval(foot, "boot", [0, 0.003, -0.008], [0.076, 0.063, 0.078]);
  // Heel, instep and rising toe sit on a single broad, flat bottom.
  const last = (u: number, t: number): V => {
    const a = tau * u,
      toe = t ** 6;
    const width =
      0.099 *
      (0.91 + 0.095 * sin(pi * t)) *
      (0.024 + 0.976 * Math.pow(Math.max(0, sin(pi * t)), 0.279));
    const base = -0.028 + 0.005 * t + 0.033 * toe;
    const thick =
      0.057 - 0.015 * t + 0.012 * cos(2 * pi * t) * Math.exp(-t * 4);
    return [
      width * sin(a) + 0.021 * d * t,
      base + thick * cos(a),
      -0.097 + 0.288 * t,
    ];
  };
  cloth(s, foot, "ink", 26, 18, last);
  for (const sign of sides) {
    stitch(s, foot, "metal", 0.005, 15, (t) => last(sign * 0.26, t));
    stitch(s, foot, "bronze", 0.007, 15, (t) => last(sign * 0.337, t));
  }
  // The outsole flattens under the heel and swoops up under the toe.
  const sole = (u: number, t: number): V => {
    const a = tau * u;
    return [
      0.099 * sin(a) * (1 - 0.052 * t) + d * 0.006,
      -0.057 - 0.045 * t + 0.025 * Math.max(0, cos(a)) ** 6,
      0.138 * cos(a) + 0.034,
    ];
  };
  cloth(s, foot, "boot", 30, 4, sole);
  cloth(s, foot, "bronze", 30, 4, (u, t) => {
    const [x, y, z] = sole(u, 1);
    return [
      x * (1 - t) + d * 0.006 * t,
      y * (1 - t) - 0.102 * t,
      z * (1 - t) + 0.034 * t,
    ];
  });
  stitch(s, foot, "metal", 0.0034, 32, (t) => sole(t, 0.599));
  s.curl(
    foot,
    "metal",
    [
      [0.018 * d, -0.039, 0.136],
      [0.02 * d, -0.006, 0.183],
      [0.032 * d, 0.027, 0.2],
      [0.045 * d, 0.045, 0.18],
    ],
    0.015,
    0.002,
  );
}
function skirt(s: Atelier, body: Group, kind: string) {
  const scholar = kind === "A",
    royal = kind === "K";
  const width = royal ? 0.343 : scholar ? 0.364 : 0.252;
  const height = royal ? 0.489 : scholar ? 0.505 : 0.31;
  const at = (a: number, t: number, shell = 0): V => {
    const wave = 0.018 * t * sin(16 * a + 0.65 * t) + 0.007 * t * cos(8 * a);
    const r = 0.192 + (width - 0.192) * t + 0.009 * sin(t * pi) + wave + shell;
    const vent =
      (scholar ? 0.114 : royal ? 0.096 : 0.061) *
      Math.exp(-Math.pow((Math.abs(sin(a)) - 0.51) / 0.24, 2)) *
      Math.max(0, cos(a)) *
      t ** 1.7;
    return [
      sin(a) * r,
      0.648 - height * t - 0.017 * t * t * cos(8 * a) + vent,
      cos(a) * r * 0.79 - 0.01 * t,
    ];
  };
  cloth(s, body, royal ? "shade" : scholar ? "coat" : "ink", 96, 15, (u, v) =>
    at(u * tau, v),
  );
  for (let j = 0; j < 2; j++)
    stitch(s, body, j ? "bronze" : "metal", j ? 0.005 : 0.009, 94, (t) =>
      at(t * tau, 1 - j * 0.079, 0.004),
    );
  // Overlapping silk gores have independent hemlines and piped seams.
  const panels = scholar ? 7 : 9;
  for (let i = 0; i < panels; i++) {
    const mid = (tau * i) / panels,
      span = pi / panels;
    const point = (u: number, t: number): V => {
      const skew = (scholar ? 0.235 : 0.072) * (1 - t);
      const a = mid + span * u + skew;
      const stop = i === 0 ? 0.988 : scholar ? 0.87 : 0.812;
      const fall = stop - t * t * Math.pow(Math.abs(u), 1.5) * 0.113;
      return at(
        a,
        fall * t,
        0.013 + 0.011 * (1 - u * u) + 0.006 * Math.cos(t * 2.5 * pi + i),
      );
    };
    cloth(
      s,
      body,
      i === 0
        ? royal
          ? "coat"
          : "shade"
        : i % 2
          ? scholar
            ? "silk"
            : "coat"
          : "shade",
      8,
      10,
      (u, v) => point(2 * u - 1, v),
    );
    stitch(s, body, "metal", 0.0055, 9, (t) => point(2 * t - 1, 1));
    if (i <= 2 || i >= panels - 2) {
      for (const d of sides)
        stitch(s, body, "metal", 0.004, 10, (t) => point(d, t));
      stitch(s, body, "light", 0.003, 9, (t) => point(t * 1.77 - 0.885, 0.931));
    }
  }
  // Floating interlocked scales on the two side panels.
  if (!scholar) {
    for (const d of sides)
      for (let j = 0; j < 4; j++)
        for (let l = 0; l < 4; l++) {
          const a = d * (0.47 + l * 0.258 + 0.085 * (j % 2)),
            t = 0.098 + j * 0.138;
          const panel = (u: number, v: number): V =>
            at(
              a + d * u * 0.124,
              t + v * (0.171 - 0.046 * u * u),
              0.033 + 0.013 * v + 0.008 * (1 - u * u),
            );
          cloth(
            s,
            body,
            (j + l) % 3 === 1 ? "coat" : s.sun ? "shade" : "silk",
            5,
            3,
            (u, v) => panel(u * 2 - 1, v),
          );
          stitch(s, body, "bronze", 0.0042, 5, (q) => panel(q * 2 - 1, 1));
          const loc = panel(0, 0.73);
          s.gem(body, "light", loc, [0.006, 0.009, 0.006]);
        }
  }
  const center = (t: number) => at(0, t, 0.038);
  const start = center(0.476);
  mount(s, body, start, royal ? 0.063 : 0.046, s.sun ? "jade" : "metal");
  for (const d of sides) {
    const tie = (u: number, t: number): V => {
      const [x, y, z] = at(
        d * (0.19 + 0.45 * t + 0.073 * u),
        t * (scholar ? 0.96 : 0.754),
        0.04,
      );
      return [
        x + d * 0.014 * sin(4.1 * t),
        y + 0.036 * Math.abs(u) * t,
        z + 0.027 * t * t,
      ];
    };
    cloth(s, body, royal ? "bronze" : s.sun ? "silk" : "jade", 4, 15, (u, t) =>
      tie(2 * u - 1, t),
    );
    stitch(s, body, "light", 0.0037, 13, (t) => tie(d, t));
    if (royal || scholar) {
      const [x, y, z] = tie(0, 0.535);
      knot(
        s,
        body,
        [x, y, z + 0.006],
        0.091,
        scholar ? "jade" : "silk",
        0.041 * d,
      );
    }
  }
}

function vest(s: Atelier, upper: Group, kind: string) {
  const aide = kind === "A";
  const cut = (a: number, t: number, lift = 0): V => {
    const r =
      0.189 +
      (0.073 * t - 0.004) * (0.79 + 0.21 * sin(t * pi)) +
      0.014 * sin(t * pi) +
      lift;
    const pleat =
      (0.006 * sin(a * 15 + t * 9) + 0.003 * sin(a * 29 - t * 6)) * sin(pi * t);
    return [
      (r + pleat) * sin(a),
      t * 0.395 - t ** 5 * (0.031 * cos(a) ** 2 + 0.013),
      (r * 0.74 + pleat) * cos(a) + 0.008 * sin(pi * t),
    ];
  };
  cloth(s, upper, "coat", 122, 27, (a, t) => cut(tau * a, t));
  // The shoulder seam runs back into a pleated standing collar. Its fronts
  // descend to the crossed lapels, following the clavicles instead of a ring.
  const yoke = (a: number, t: number, lift = 0): V => {
    const front = Math.pow(0.5 + 0.5 * cos(a), 6);
    const r =
      0.241 - 0.144 * t + 0.005 * sin(25 * a + 7 * t) * sin(pi * t) + lift;
    const h =
      0.395 -
      (1 - t) * (0.031 * cos(a) ** 2 + 0.013) +
      0.077 * t -
      0.085 * front * t +
      0.006 * sin(9 * a) * sin(pi * t);
    return [
      r * sin(a),
      h,
      (r * (0.74 + 0.24 * t) + 0.012 * t) * cos(a) + 0.008 * t,
    ];
  };
  for (const d of sides)
    s.oval(
      upper,
      "coat",
      [d * 0.215, 0.321, 0],
      [0.112, 0.067, 0.124],
      [0, 0, -d * 0.32],
    );
  cloth(s, upper, "coat", 132, 21, (u, t) => yoke(tau * u, t));
  s.band(upper, "ink", [0, 0.451, 0.002], 0.084, 0.077, 0.139, [1, 1, 0.97]);
  for (const d of sides) {
    const fold = (u: number, v: number): V => {
      const a = d * (pi - (pi + 0.42) * u);
      const p = 0.106 + v * 0.046 + 0.005 * sin(v * 10) + 0.006 * sin(u * 9);
      const h =
        0.48 - 0.047 * v - 0.025 * Math.pow(u, 3) - 0.126 * Math.pow(u, 9);
      return [
        p * sin(a),
        h,
        (p + 0.006 + 0.038 * Math.pow(u, 7)) * cos(a) +
          0.013 +
          (d > 0 ? 0.009 : 0) * u,
      ];
    };
    cloth(s, upper, aide ? "porcelain" : "coat", 68, 14, fold);
    for (const v of [0.015, 0.12, 0.65, 0.79, 0.94]) {
      stitch(
        s,
        upper,
        v === 0.65 ? "bronze" : v === 0.015 ? "light" : "metal",
        v === 0.65 ? 0.0042 : 0.00186,
        53,
        (u) => fold(u, v),
      );
    }
    stitch(s, upper, "light", 0.0011, 132, (u) =>
      fold(u, 0.39 + 0.19 * sin(41 * pi * u)),
    );
    stitch(s, upper, "metal", 0.0013, 132, (u) =>
      fold(u, 0.39 - 0.19 * sin(41 * pi * u)),
    );
    for (let j = 1; j <= 14; j++) {
      const t = j / 15;
      s.gem(
        upper,
        j % 3 ? "bronze" : "jade",
        fold(t, 0.39),
        [0.0034, 0.005, 0.0036],
      );
    }
  }
  for (const d of sides) {
    const lapel = (u: number, t: number): V => {
      const theta = d * (0.98 - 1.49 * t + u * 0.153);
      return cut(
        theta,
        1 - 0.856 * t,
        0.014 +
          (d === 1 ? 0.013 : 0) +
          0.007 * (1 - u * u) +
          0.004 * cos(5 * u + 9 * t),
      );
    };
    cloth(
      s,
      upper,
      aide ? (s.sun ? "white" : "porcelain") : "shade",
      7,
      12,
      (u, v) => lapel(2 * u - 1, v),
    );
    for (const e of sides)
      stitch(s, upper, e > 0 ? "metal" : "light", 0.005, 14, (t) =>
        lapel(e, t),
      );
    for (const e of sides)
      stitch(s, upper, "bronze", 0.0017, 23, (t) => lapel(e * 0.71, t));
    stitch(s, upper, "metal", 0.0014, 93, (t) =>
      lapel(0.33 * sin(24 * pi * t), t),
    );
    if (!aide) {
      // Each overlapping scale has a convex spine, rolled lower lip and two
      // tie holes. The top course rises towards the shoulder.
      for (let row = 0; row < 5; row++)
        for (let i = 0; i < 7; i++) {
          const theta = 0.29 + 0.197 * i + 0.064 * (row % 2);
          const f = (u: number, v: number, bias = 0) => {
            const a = theta + 0.102 * u;
            const h = 0.742 + 0.216 * sin(a) ** 2 - 0.146 * row;
            const rib = 0.0035 * cos(u * 4.7) + 0.006 * (1 - u * u);
            return cut(
              d * a,
              h - v * (0.195 - 0.052 * u * u),
              0.031 + 0.019 * v + rib - 0.002 * row + bias,
            );
          };
          cloth(
            s,
            upper,
            (row + i) % 5 === 0 ? "bronze" : row % 3 === 0 ? "ink" : "shade",
            10,
            7,
            (u, v) => f(2 * u - 1, v),
          );
          stitch(s, upper, "metal", 0.0026, 9, (t) => f(2 * t - 1, 1));
          stitch(s, upper, "bronze", 0.00135, 8, (t) =>
            f(2 * t - 1, 0.846, 0.001),
          );
          for (const e of sides)
            s.oval(
              upper,
              "light",
              f(e * 0.67, 0.49, 0.001),
              [0.0026, 0.0036, 0.0032],
            );
          s.gem(
            upper,
            i % 3 ? "metal" : "jade",
            f(0, 0.62, 0.001),
            [0.0045, 0.009, 0.0045],
          );
        }
    }
  }
  // The layered sash wraps behind the back, rather than a flat buckle cutout.
  s.band(upper, "ink", [0, 0.01, 0], 0.21, 0.21, 0.1, [1, 1, 0.8]);
  for (let i = 0; i < 3; i++)
    circ(
      s,
      upper,
      i === 1 ? "silk" : "metal",
      [0, -0.03 + i * 0.041, 0],
      0.21,
      0.169,
      i === 1 ? 0.013 : 0.007,
    );
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.302;
    s.block(
      upper,
      i % 2 === 0 ? "metal" : "bronze",
      [0.211 * sin(a), 0.011, 0.17 * cos(a)],
      [0.037, 0.061, 0.012],
      [0, a, 0],
    );
    s.gem(
      upper,
      "jade",
      [0.223 * sin(a), 0.01, 0.18 * cos(a)],
      [0.013, 0.024, 0.007],
      [0, a, 0],
    );
  }
  mount(s, upper, [0, 0.015, 0.187], 0.058, "jade");
  if (aide) {
    for (const d of sides) {
      stitch(s, upper, "metal", 0.0048, 10, (t) =>
        cut(
          d * (1.238 - 0.96 * t),
          0.922 - 0.58 * t - 0.036 * sin(t * pi),
          0.031,
        ),
      );
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.65) / 5.5;
        s.oval(
          upper,
          i % 2 ? "jade" : "light",
          cut(
            d * (1.238 - 0.96 * t),
            0.922 - 0.58 * t - 0.036 * sin(t * pi),
            0.034,
          ),
          [0.01, 0.014, 0.01],
        );
      }
    }
  } else mount(s, upper, [0, 0.224, 0.199], 0.079, "jade", 0, 8);
}

function shoulders(s: Atelier, arm: Group, d: number, kind: string) {
  const officer = kind === "K";
  const darkFox = kind === "P" && !s.sun;
  // Each curved shoulder tile has a convex crown, stepped return and rolled rim.
  for (let j = 0; j < 3; j++) {
    const point = (a: number, t: number): V => {
      const r = 0.084 + 0.049 * sin(pi * 0.7 * t) + 0.006 * j;
      return [
        d * (0.052 - 0.013 * j + 0.036 * t + r * sin(a)),
        0.049 +
          0.047 * j -
          0.1 * t -
          0.031 * Math.abs(cos(a)) * t +
          0.033 * sin(a) * t,
        r * 1.128 * cos(a),
      ];
    };
    cloth(
      s,
      arm,
      j === 2 ? "shade" : j === 1 ? "bronze" : "ink",
      29,
      7,
      (u, t) => point(u * tau, t),
    );
    for (const k of [0, 1])
      stitch(s, arm, k === 0 ? "light" : "bronze", k ? 0.004 : 0.008, 32, (t) =>
        point(t * tau, 1 - k * 0.24),
      );
    for (let m = 0; m < 8; m++) {
      const p = point((m - 2) * 0.461, 0.77);
      s.oval(arm, j === 2 ? "bronze" : "metal", p, [0.009, 0.009, 0.009]);
    }
  }
  s.oval(arm, "bronze", [0.031 * d, 0.093, 0], [0.11, 0.065, 0.123]);
  if (darkFox) {
    for (let j = -3; j <= 3; j++) {
      const z = j * 0.038;
      s.curl(
        arm,
        j % 2 ? "white" : "porcelain",
        [
          [d * 0.022, 0.072, z * 0.72],
          [d * 0.122, 0.105, z],
          [d * 0.183, 0.098, z * 1.13],
          [d * (0.21 + 0.028 * cos(j)), 0.14 - 0.021 * j * j, z * 1.38],
        ],
        0.044,
        0.001,
        undefined,
        9,
      );
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      const z = j * 0.046;
      s.curl(
        arm,
        j % 2 ? "light" : "metal",
        [
          [d * 0.012, 0.12, z * 0.4],
          [d * 0.094, 0.155, z * 0.6],
          [d * 0.17, 0.125, z],
          [
            d * (officer ? 0.253 : 0.205),
            0.145 + 0.015 * j - 0.019 * j * j,
            z * 1.42,
          ],
        ],
        0.031,
        0.001,
        [1, 0.61, 1],
        9,
      );
    }
  }
  mount(
    s,
    arm,
    [d * 0.104, 0.037, 0.158],
    officer ? 0.061 : 0.051,
    officer ? "jade" : "coat",
    d * 0.343,
  );
  if (officer) {
    for (const j of [-1, 1])
      knot(s, arm, [d * 0.18, -0.03, 0.061 * j], 0.063, "silk", d * 0.018);
  }
}

/** Retain the carved mitten for offline play if the mesh pack fails. */
function hand(s: Atelier, wrist: Group, d: number, kind: string) {
  if (!palm3d(s, wrist, d, kind)) {
    const flowing = kind === "A" || (!s.sun && kind === "P");
    const lining: Paint = flowing ? "porcelain" : "boot";
    s.oval(
      wrist,
      lining,
      [0, -0.037, 0.03],
      [0.059, 0.069, 0.046],
      [-0.56, 0, 0],
    );
    s.oval(
      wrist,
      flowing ? "white" : "bronze",
      [0, -0.035, 0.012],
      [0.062, 0.057, 0.036],
      [-0.37, 0, 0],
    );
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.026 * d;
      const h = 1 - 0.07 * Math.abs(j - 1) - 0.154 * (j === 3 ? 1 : 0);
      const k = j * 0.004;
      const at: V = [x, -0.075 + k, 0.041];
      const fold: V = [x * 1.11, -0.115 * h, 0.067];
      const end: V = [x * 0.98, -(flowing ? 0.128 : 0.093) * h, 0.089 + k];
      s.curl(wrist, lining, [at, fold, end], 0.015, 0.012, undefined, 7);
      s.oval(wrist, lining, end, [0.012, 0.014, 0.013]);
      s.oval(
        wrist,
        flowing ? "porcelain" : "metal",
        [fold[0], fold[1] - 0.004, fold[2] - 0.006],
        [0.013, 0.012, 0.014],
      );
      s.gem(
        wrist,
        j === 1 ? "jade" : "bronze",
        [x, at[1] + 0.011, 0.019],
        [0.012, 0.02, 0.011],
      );
    }
    s.curl(
      wrist,
      lining,
      [
        [-d * 0.042, -0.014, 0.045],
        [-d * 0.062, -0.034, 0.067],
        [-d * 0.049, -0.054, 0.089],
        [-d * 0.027, -0.067, 0.102],
      ],
      0.023,
      0.015,
      undefined,
      9,
    );
    s.oval(wrist, lining, [-d * 0.027, -0.067, 0.102], [0.017, 0.017, 0.016]);
  }
  s.band(
    wrist,
    "metal",
    [0, -0.005, 0.002],
    0.059,
    0.064,
    0.02,
    [1, 1, 0.87],
    [-0.62, 0, 0],
  );
  s.joint(wrist, "handTip" + d, [0, -0.101, 0.103]);
}
function sleeve(s: Atelier, upper: Group, d: number, kind: string) {
  const arm = s.joint(upper, "arm" + d, [d * 0.269, 0.333, 0]);
  const elbow = s.joint(arm, "elbow" + d, [d * 0.051, -0.19, 0.047]);
  const wrist = s.joint(elbow, "wrist" + d, [-d * 0.018, -0.145, 0.133]);
  const aide = kind === "A";
  const cut = (a: number, t: number): V => {
    const radius =
      (aide ? 0.092 : 0.083) +
      0.018 * sin(pi * t) +
      0.008 * sin(5 * a - 3 * t) * sin(t * pi) +
      0.012 * sin(4 * pi * t);
    return [
      d * 0.052 * t + sin(a) * radius,
      0.038 - t * 0.242 + cos(a) * radius * 0.216,
      0.05 * t + cos(a) * radius,
    ];
  };
  cloth(s, arm, "coat", 32, 16, (u, v) => cut(tau * u, v));
  s.oval(elbow, "shade", [0, 0.007, 0.006], [0.084, 0.079, 0.084]);
  if (!aide) {
    const pauldron = s.joint(arm, "pauldron" + d, [d * 0.009, 0.005, 0]);
    pauldron.scale.set(0.83, 0.77, 0.91);
    shoulders(s, pauldron, d, kind);
  } else {
    s.oval(arm, "coat", [d * 0.012, 0.022, 0], [0.105, 0.106, 0.115]);
    for (let j = 0; j < 4; j++) {
      const h = j * 0.014;
      s.curl(
        arm,
        j % 2 ? "light" : "metal",
        [
          [0, 0.08, -0.066],
          [d * 0.087, 0.091 - h, -0.041],
          [d * (0.124 - 0.006 * j), 0.02 - h, 0.031],
          [d * 0.09, -0.033 - h, 0.094],
          [0.037 * d, -0.056 - h, 0.122],
        ],
        0.01,
        0.003,
        undefined,
        9,
      );
    }
    mount(s, arm, [d * 0.061, -0.001, 0.105], 0.044, "jade", d * 0.37);
  }
  // The forearm profile bends towards the viewer. A court sleeve has a longer
  // pendant underside, while a field cuff is shallow enough to show the hand.
  const cuff = (a: number, t: number, lift = 0): V => {
    const flounce = aide ? 0.059 * t * t : 0.015 * sin(pi * t);
    const r =
      0.084 - 0.021 * t + flounce + 0.007 * t * sin(7 * a - t * 2) + lift;
    const slack = aide ? 0.111 * t * t * (1 - cos(a)) * 0.5 : 0;
    return [
      d * (-0.018 * t) + sin(a) * r,
      -0.143 * t + cos(a) * r * 0.646 - slack,
      0.129 * t + cos(a) * r * 0.746 - slack * 0.3,
    ];
  };
  cloth(s, elbow, aide ? "silk" : "boot", 36, 12, (u, t) => cuff(u * tau, t));
  for (let j = 0; j < 3; j++) {
    const t = 0.9 - j * 0.325;
    stitch(
      s,
      elbow,
      j === 1 ? "bronze" : "metal",
      j === 0 ? 0.011 : 0.006,
      32,
      (q) => cuff(tau * q, t, 0.002),
    );
  }
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.786;
    const seg = (u: number, v: number) =>
      cuff(
        a + 0.334 * u,
        0.178 + (0.594 - 0.122 * u * u) * v,
        0.003 + 0.004 * (1 - u * u),
      );
    cloth(s, elbow, j % 2 ? "coat" : "shade", 6, 4, (u, v) =>
      seg(u * 2 - 1, v),
    );
    stitch(s, elbow, "metal", 0.004, 7, (v) => seg(v * 2 - 1, 1));
    s.gem(elbow, "light", seg(0, 0.68), [0.008, 0.011, 0.007], [-0.62, a, 0]);
  }
  if (aide) {
    for (const q of [-0.991, -0.7])
      stitch(s, elbow, "light", 0.0042, 30, (t) => cuff(tau * t, -q, 0.003));
    knot(s, elbow, cuff((-pi / 2) * d, 0.92, 0.01), 0.128, "silk", 0.042 * d);
  }
  hand(s, wrist, d, kind);
  // Legacy accessories were modelled relative to the upper arm. This inverse
  // bind translation leaves the grip in place and makes it follow both pivots.
  return s.joint(wrist, "grip" + d, [-d * 0.033, 0.335, -0.18]);
}

export function dress(
  s: Atelier,
  body: Group,
  upper: Group,
  cape: Group,
  kind: string,
) {
  if (kind !== "P" || s.sun) mantle(s, cape, kind);
  vest(s, upper, kind);
  const overskirt = s.joint(body, "skirt", [0, 0.637, 0]);
  const panels = s.joint(overskirt, "panels", [0, -0.637, 0]);
  skirt(s, panels, kind);
  const grips: Group[] = [];
  for (const d of sides) {
    boots(s, body, d, kind);
    grips.push(sleeve(s, upper, d, kind));
  }
  return grips;
}

/** Dress-specific details carried on the same local joints as the silhouette. */
export function diadem(s: Atelier, head: Group, kind: string) {
  if (kind === "K") {
    if (s.sun) {
      // Black lacquer canopy with a stepped gold fret, two bead curtains and a
      // peony lotus setting on the very top, readable from the high camera.
      for (const d of sides) {
        for (let j = 0; j < 2; j++) {
          const h = 0.29 + 0.042 * j;
          s.block(
            head,
            "light",
            [0, h + d * 0.014, 0.247 * d - 0.007],
            [0.559, 0.007, 0.009],
            [-0.055, 0, 0],
          );
          s.block(
            head,
            "metal",
            [0.279 * d, h, -0.007],
            [0.009, 0.007, 0.493],
            [-0.055, 0, 0],
          );
        }
        for (let j = -4; j <= 4; j++) {
          s.gem(
            head,
            "jade",
            [j * 0.06, 0.31 + d * 0.014, 0.25 * d - 0.007],
            [0.022, 0.018, 0.009],
          );
          s.gem(
            head,
            "metal",
            [0.283 * d, 0.31 + j * 0.003, j * 0.054 - 0.008],
            [0.009, 0.014, 0.019],
          );
        }
        for (const j of [-1, 1]) {
          const k = 0.235 * j;
          s.block(
            head,
            "light",
            [0.247 * d, 0.364 + k * 0.055, -0.008 + k * 0.89],
            [0.01, 0.011, 0.045],
          );
          s.block(
            head,
            "light",
            [0.218 * d, 0.364 + k * 0.055, -0.008 + k * 0.966],
            [0.063, 0.011, 0.009],
          );
        }
        knot(s, head, [d * 0.244, 0.191, 0.081], 0.09, "silk", d * 0.015);
      }
      for (let j = -3; j <= 3; j++) {
        const x = j * 0.071;
        s.curl(
          head,
          "bronze",
          [
            [x, 0.297, -0.257],
            [x, 0.213, -0.275],
            [x, 0.122, -0.274],
          ],
          0.004,
          0.004,
          undefined,
          5,
        );
        for (let m = 0; m < 3; m++)
          s.oval(
            head,
            m === 1 ? "metal" : "jade",
            [x, 0.259 - 0.056 * m, -0.273],
            [0.014, 0.02, 0.014],
          );
      }
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        s.gem(
          head,
          i % 2 ? "metal" : "light",
          [0.133 * sin(a), 0.366 + 0.007 * cos(a), 0.14 * cos(a)],
          [0.041, 0.014, 0.067],
          [-0.055, a, 0],
        );
      }
      s.hoop(head, "metal", [0, 0.372, 0], 0.102, 0.008, [
        pi / 2 - 0.055,
        0,
        0,
      ]);
    } else {
      // The moon crown separates into metal ribs inset with polished stones.
      for (let j = 0; j < 3; j++)
        circ(
          s,
          head,
          j === 0 ? "metal" : "bronze",
          [0, 0.112 + 0.031 * j, -0.02],
          0.249 - j * 0.012,
          0.228 - j * 0.012,
          0.006,
        );
      for (let j = -2; j <= 2; j++) {
        const x = 0.087 * j;
        s.oval(
          head,
          "jade",
          [x, 0.198 - Math.abs(x) * 0.41, 0.246 - j * j * 0.014],
          [0.02, 0.046, 0.02],
          [0.12, 0.26 * j, -0.21 * j],
        );
        s.gem(
          head,
          "light",
          [x, 0.246 - Math.abs(x) * 0.41, 0.254 - j * j * 0.014],
          [0.007, 0.032, 0.011],
          [0.12, 0.26 * j, -0.21 * j],
        );
        s.oval(
          head,
          "metal",
          [x, 0.173 - Math.abs(x) * 0.42, 0.26 - j * j * 0.014],
          [0.009, 0.012, 0.011],
        );
      }
      for (const d of sides) {
        for (let i = 0; i < 3; i++)
          s.curl(
            head,
            i === 1 ? "metal" : "jade",
            [
              [0.162 * d, 0.178, 0.062],
              [d * (0.267 + 0.009 * i), 0.248, 0.031 + i * 0.003],
              [d * (0.319 + 0.008 * i), 0.349, 0.002],
              [0.316 * d, 0.446, -0.029],
            ],
            0.009,
            0.001,
            undefined,
            11,
          );
        for (let i = 0; i < 6; i++) {
          const x = 0.207 + 0.095 * Math.sin(0.159 + 0.36 * i),
            y = 0.216 + 0.033 * i;
          s.gem(
            head,
            i % 2 ? "light" : "jade",
            [d * x, y, 0.038 - 0.017 * i],
            [0.016, 0.027, 0.012],
            [0, 0, -0.32 * d],
          );
        }
        knot(s, head, [d * 0.229, 0.17, 0.086], 0.125, "porcelain", d * 0.04);
      }
    }
  } else if (kind === "A" && s.sun) {
    // An open peony, smaller side flowers, coiled comb and hanging seed pearls.
    const flower = (x: number, y: number, z: number, r: number) => {
      for (let row = 0; row < 2; row++) {
        const n = 9 - 3 * row;
        for (let i = 0; i < n; i++) {
          const a = (i * tau) / n + 0.248 * row;
          const f = (u: number, t: number): V => {
            const l = (0.14 + 0.92 * t) * (1 - row * 0.31) * r;
            const w =
              r * (0.19 + 0.187 * sin(t * pi)) * u * (1 - 0.55 * t ** 6);
            const h =
              r *
              (0.22 +
                0.32 * t +
                0.19 * cos(1.55 * pi * t) +
                0.27 * u * u +
                0.214 * row);
            return [
              x + l * sin(a) + w * cos(a),
              y + l * cos(a) - w * sin(a),
              z + h,
            ];
          };
          cloth(s, head, row ? "silk" : "coat", 6, 7, (u, t) =>
            f(2 * u - 1, t),
          );
          stitch(s, head, row ? "porcelain" : "metal", 0.0018, 6, (u) =>
            f(2 * u - 1, 1),
          );
        }
      }
      s.oval(
        head,
        "metal",
        [x, y, z + 0.769 * r],
        [0.247 * r, 0.236 * r, 0.197 * r],
      );
      for (let i = 0; i < 7; i++)
        s.oval(
          head,
          "light",
          [
            x + 0.219 * r * sin((i * tau) / 7),
            y + 0.219 * r * cos((i * tau) / 7),
            z + 0.844 * r,
          ],
          [0.005, 0.005, 0.008],
        );
    };
    // The branched pin goes through the bun. Set the flowers on cupped
    // calyces so that even the back view shows a continuous connection.
    const sprig = (x: number, y: number, z: number, r: number) => {
      s.curl(
        head,
        "metal",
        [
          [x * 0.26, 0.287, -0.061],
          [x * 0.76, y + 0.024, 0.009],
          [x, y, z - 0.019],
          [x, y, z + 0.51 * r],
        ],
        0.011,
        0.006,
      );
      s.oval(
        head,
        "bronze",
        [x, y, z + 0.292 * r],
        [0.467 * r, 0.461 * r, 0.224 * r],
      );
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6;
        s.oval(
          head,
          i % 2 ? "metal" : "jade",
          [x + 0.34 * r * sin(a), y + 0.34 * r * cos(a), z + 0.29 * r],
          [0.141 * r, 0.385 * r, 0.09 * r],
          [0.14 * cos(a), -0.14 * sin(a), -a],
        );
      }
      flower(x, y, z, r);
    };
    sprig(-0.18, 0.206, 0.12, 0.104);
    sprig(-0.252, 0.286, 0.064, 0.056);
    sprig(0.169, 0.249, 0.085, 0.055);
    s.curl(
      head,
      "metal",
      [
        [-0.181, 0.212, 0.143],
        [-0.239, 0.202, 0.097],
        [-0.28, 0.221, 0.097],
      ],
      0.008,
      0.005,
    );
    for (let j = -4; j <= 4; j++) {
      const x = 0.026 * j;
      s.curl(
        head,
        j % 2 ? "hair" : "ink",
        [
          [x, 0.19, 0.024],
          [x * 1.11, 0.285, 0.044 - j * j * 0.003],
          [x, 0.365 - 0.0025 * j * j, -0.031],
          [x * 0.85, 0.355, -0.154],
          [x, 0.15, -0.191],
        ],
        0.012,
        0.012,
        undefined,
        11,
      );
    }
    for (let i = 0; i < 2; i++)
      circ(
        s,
        head,
        i ? "metal" : "jade",
        [0, 0.287 + i * 0.042, -0.08],
        0.14 - i * 0.03,
        0.123 - i * 0.027,
        0.006,
      );
    for (let i = 0; i < 3; i++) {
      const x = -0.241 - 0.017 * i,
        y = 0.202 + 0.008 * i;
      s.curl(
        head,
        "metal",
        [
          [x, y, 0.097],
          [x - 0.02, y - 0.109, 0.091],
          [x - 0.008, y - 0.213 + 0.021 * i, 0.116],
        ],
        0.0025,
        0.0025,
        undefined,
        8,
      );
      for (let j = 0; j < 4; j++)
        s.oval(
          head,
          j === 3 ? "jade" : "light",
          [
            x - 0.01 - 0.009 * sin((j * pi) / 3),
            y - 0.063 - 0.047 * j + 0.007 * i * j,
            0.105,
          ],
          [0.008, 0.012, 0.008],
        );
    }
  } else if (kind === "A") {
    const point = (a: number, t: number): V => [
      sin(a) * (0.105 + 0.236 * t),
      0.359 - 0.239 * t,
      -0.03 + cos(a) * (0.105 + 0.236 * t),
    ];
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24;
      stitch(
        s,
        head,
        i % 3 === 0 ? "metal" : "coat",
        i % 3 === 0 ? 0.0045 : 0.003,
        9,
        (t) => point(a, t),
      );
      if (i % 3 !== 0) continue;
      const f = (u: number, v: number) =>
        point(a + 0.104 * u, 0.64 + 0.224 * v - 0.139 * u * u);
      cloth(s, head, "bronze", 5, 4, (u, v) => f(2 * u - 1, v));
      stitch(s, head, "light", 0.003, 9, (t) => f(2 * t - 1, 1));
      s.oval(head, "jade", point(a, 0.715), [0.019, 0.019, 0.019]);
    }
    for (const t of [0.14, 0.257, 0.894, 0.931]) {
      stitch(s, head, t === 0.257 ? "jade" : "metal", 0.005, 38, (u) =>
        point(u * tau, t),
      );
    }
    mount(s, head, [0, 0.175, 0.277], 0.037, "jade");
    s.band(head, "metal", [0, 0.393, -0.03], 0.077, 0.055, 0.023);
    for (const d of sides) {
      const x = 0.315 * d;
      s.curl(
        head,
        "metal",
        [
          [x, 0.125, 0.052],
          [x - 0.014 * d, 0.036, 0.048],
          [0.298 * d, -0.089, 0.047],
        ],
        0.005,
        0.005,
      );
      for (let i = 0; i < 5; i++)
        s.oval(
          head,
          i % 2 ? "jade" : "light",
          [x - 0.004 * d * i, 0.1 - 0.045 * i, 0.053],
          [0.012, 0.016, 0.012],
        );
      knot(s, head, [d * 0.298, -0.091, 0.047], 0.103, "silk", d * 0.041);
    }
  } else if (s.sun) {
    const bowl = (a: number, t: number, h = 0): V => [
      sin(a) * (0.269 + h) * cos(1.289 * t),
      0.188 + (0.198 + h) * sin(1.289 * t),
      -0.016 + cos(a) * (0.251 + h) * cos(1.289 * t),
    ];
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      stitch(s, head, "bronze", 0.006, 12, (t) => bowl(a, t, 0.002));
      stitch(s, head, "light", 0.0026, 12, (t) => bowl(a + 0.019, t, 0.003));
      const leaf = (u: number, t: number) =>
        bowl(
          a + pi / 12 + u * (0.09 + 0.09 * sin(pi * t)) * (1 - 0.93 * t ** 3),
          0.016 + 0.416 * t,
          0.003,
        );
      cloth(s, head, "shade", 5, 7, (u, t) => leaf(2 * u - 1, t));
      for (const d of sides)
        stitch(s, head, "metal", 0.0028, 9, (t) => leaf(d, t));
      s.gem(
        head,
        "metal",
        bowl(a + pi / 12, 0.168, 0.008),
        [0.014, 0.032, 0.013],
        [0.218, a + pi / 12, 0],
      );
    }
    for (let i = 0; i < 26; i++) {
      const a = (tau * i) / 26;
      s.oval(
        head,
        "bronze",
        [0.273 * sin(a), 0.128, 0.26 * cos(a) - 0.017],
        [0.008, 0.01, 0.008],
      );
    }
    for (const y of [0.107, 0.146, 0.17, 0.19])
      circ(
        s,
        head,
        y === 0.17 ? "shade" : "metal",
        [0, y, -0.016],
        0.269,
        0.256,
        0.005,
      );
    for (let j = -4; j <= 4; j++) {
      const d = j * 0.019;
      s.curl(
        head,
        j % 2 ? "metal" : "silk",
        [
          [d * 0.24, 0.382, -0.04],
          [d * 1.45, 0.497, -0.082],
          [d * 1.5, 0.483, -0.26],
          [d * 1.47, 0.288 - 0.005 * j * j, -0.392],
          [d * 1.88, 0.212 - 0.004 * j * j, -0.439],
        ],
        0.014,
        0.001,
        undefined,
        17,
      );
    }
    for (const d of sides)
      knot(s, head, [d * 0.265, 0.126, -0.018], 0.138, "coat", d * 0.023);
    mount(s, head, [0, 0.161, 0.239], 0.048, "coat");
  } else {
    // Billowing cyan ear tufts and carved forehead crescent.
    for (const d of sides) {
      s.curl(
        head,
        "light",
        [
          [0.081 * d, 0.158, 0.074],
          [0.149 * d, 0.229, 0.083],
          [0.248 * d, 0.369, 0.054],
        ],
        0.008,
        0.002,
      );
      s.curl(
        head,
        "light",
        [
          [0.206 * d, 0.138, 0.066],
          [0.234 * d, 0.229, 0.068],
          [0.267 * d, 0.387, 0.044],
        ],
        0.008,
        0.002,
      );
      for (let j = 0; j < 7; j++) {
        const x = 0.16 + j * 0.009;
        s.curl(
          head,
          j % 2 ? "white" : "porcelain",
          [
            [x * d, 0.137, 0.068],
            [d * (x + 0.004), 0.182 + 0.023 * cos(j), 0.103],
            [d * (x + 0.021), 0.228 + 0.024 * sin(j * 1.51), 0.074],
          ],
          0.012,
          0.001,
          undefined,
          8,
        );
      }
      s.hoop(head, "metal", [0.245 * d, 0.153, 0.065], 0.037, 0.006, [
        0.12,
        0.4 * d,
        0,
      ]);
      knot(s, head, [0.254 * d, 0.128, 0.06], 0.095, "jade", 0.025 * d);
    }
  }
}

export function mandorla(s: Atelier, g: Group, king: boolean) {
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4;
    const point = (u: number, r: number, h = 0): V => [
      sin(a + u) * r,
      cos(a + u) * r,
      h,
    ];
    for (const d of sides) {
      stitch(s, g, "metal", 0.0047, 16, (t) =>
        point(d * (0.012 + 0.359 * t), 0.393 - 0.031 * sin(pi * t), 0.002),
      );
      stitch(s, g, king ? "bronze" : "jade", 0.003, 13, (t) =>
        point(d * (0.047 + 0.305 * t), 0.433 + 0.019 * sin(pi * t), 0.002),
      );
      s.gem(
        g,
        "light",
        point(0.081 * d, 0.405, 0.007),
        [0.009, 0.036, 0.009],
        [0, 0, -a - 0.35 * d],
      );
    }
    if (king) {
      for (let i = 0; i < 3; i++) {
        const a0 = 0.207 + 0.183 * i;
        s.oval(
          g,
          i === 1 ? "jade" : "metal",
          point(a0, 0.408, 0.009),
          [0.012, 0.012, 0.01],
        );
      }
    }
  }
}

export function jadeSeal(s: Atelier, g: Group) {
  // Carved rim and hanging cords of the imperial tablet.
  const offset = (x: number, y: number, h: number): V => [
    0.971 * x - 0.238 * y,
    0.064 + 0.23 * x + 0.942 * y + 0.242 * h,
    -0.057 * x - 0.236 * y + 0.97 * h,
  ];
  for (const d of sides) {
    stitch(s, g, "metal", 0.005, 8, (t) =>
      offset(0.045 * d, 0.13 * (2 * t - 1), 0.027),
    );
    stitch(s, g, "metal", 0.005, 6, (t) =>
      offset(0.045 * (2 * t - 1), 0.127 * d, 0.027),
    );
    stitch(s, g, "light", 0.0026, 12, (t) =>
      offset(d * (0.023 + 0.01 * sin(t * pi * 4)), 0.103 * (2 * t - 1), 0.028),
    );
    s.gem(
      g,
      "light",
      offset(0, d * 0.089, 0.03),
      [0.017, 0.02, 0.009],
      [-0.245, 0, 0.24],
    );
  }
  knot(s, g, offset(0.04, -0.118, 0.019), 0.078, "silk", 0.043);
}

/** Double-faced silk held between thumb and forefinger, with a split end. */
export function silkStream(s: Atelier, g: Group) {
  const path = new CatmullRomCurve3([
    new Vector3(-0.032, -0.404, 0.252),
    new Vector3(-0.129, -0.478, 0.19),
    new Vector3(-0.184, -0.59, 0.063),
    new Vector3(-0.135, -0.745, -0.039),
    new Vector3(-0.201, -0.861, -0.151),
    new Vector3(-0.33, -0.934, -0.17),
  ]);
  const edge = (u: number, t: number): V => {
    const center = path.getPoint(t);
    const turn = 0.86 * cos(2 * pi * t) + 0.9 * t;
    const w = (0.021 + 0.049 * sin(pi * t * 0.75)) * u;
    const v = 0.008 * u * u * sin(pi * t);
    return [
      center.x + w * cos(turn),
      center.y - 0.011 * u + 0.072 * t ** 7 * (1 - Math.abs(u)),
      center.z + w * sin(turn) + v,
    ];
  };
  cloth(s, g, "silk", 10, 32, (u, t) => edge(u * 2 - 1, t));
  for (const d of sides) {
    stitch(s, g, "metal", 0.0035, 32, (t) => edge(d, t));
    stitch(s, g, "shade", 0.0028, 32, (t) => edge(0.82 * d, t));
    stitch(s, g, "light", 0.0028, 12, (t) => edge(d * t, 1));
    stitch(s, g, "metal", 0.0025, 24, (t) =>
      edge(d * 0.51 * sin(t * pi * 4), 0.32 + 0.6 * t),
    );
  }
}

export function fanSilk(s: Atelier, fan: Group, i: number) {
  const z = 0.015 + 0.002 * i;
  for (const d of sides) {
    s.curl(
      fan,
      "metal",
      [
        [0.004 * d, 0.046, z],
        [0.027 * d, 0.151, z],
        [0.053 * d, 0.289, z],
        [0, 0.357, z],
      ],
      0.003,
      0.002,
      undefined,
      12,
    );
    for (let j = 0; j < 3; j++) {
      const y = 0.174 + 0.029 * j;
      s.curl(
        fan,
        "coat",
        [
          [0, y - 0.026, z],
          [d * (0.02 + 0.002 * j), y + 0.002, z],
          [d * (0.024 + 0.005 * j), y + 0.014, z],
        ],
        0.0037,
        0.001,
        undefined,
        7,
      );
    }
  }
  s.oval(fan, "jade", [0, 0.316, z + 0.004], [0.01, 0.014, 0.006]);
}

export function zodiac(s: Atelier, g: Group) {
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24;
    s.block(
      g,
      j % 3 === 0 ? "light" : "bronze",
      [0.148 * sin(a), 0.148 * cos(a), -0.004],
      [0.005, j % 3 === 0 ? 0.068 : 0.038, 0.005],
      [0, 0, -a],
    );
    if (j % 3 === 0)
      s.oval(
        g,
        "jade",
        [0.12 * sin(a), 0.12 * cos(a), 0],
        [0.011, 0.011, 0.011],
      );
  }
  for (const d of sides) {
    s.hoop(g, "light", [0, 0, 0], 0.119, 0.005, [0.233, 0.79 * d, 0]);
  }
}

export function drumArt(s: Atelier, g: Group) {
  // A lacquer sun rosette and silk tensioning braids around the barrel.
  const at = (a: number, r: number, z: number): V => [
    sin(a) * r,
    cos(a) * r,
    z,
  ];
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18;
    const leaf = (u: number, t: number) =>
      at(
        a + t * 0.193 + 0.142 * u * (0.083 + 0.917 * sin(t * pi)),
        0.094 + 0.076 * t,
        0.115 + 0.009 * (1 - u * u) * sin(pi * t),
      );
    cloth(s, g, i % 2 ? "metal" : "coat", 6, 8, (u, t) => leaf(2 * u - 1, t));
    stitch(s, g, "bronze", 0.0022, 9, (t) => leaf(1, t));
    for (const d of sides) {
      const path = (t: number) =>
        at(a + d * 0.172 * t, 0.247, -0.091 + 0.182 * t);
      stitch(s, g, "metal", 0.004, 6, path);
    }
  }
  for (const r of [0.173, 0.199, 0.214])
    s.hoop(g, r === 0.199 ? "metal" : "bronze", [0, 0, 0.111], r, 0.003);
  mount(s, g, [0, 0, 0.128], 0.067, "coat", 0, 8);
  for (const d of sides) {
    knot(s, g, [d * 0.184, -0.16, 0.083], 0.08, "silk", d * 0.031);
  }
}

/** A continuous tapered ruff with independent silk locks drawn along the grain.
 * Tangent frames prevent the white tips detaching when the tails fan outward. */
export function foxTail(s: Atelier, tail: Group, i: number) {
  const k = i / 2;
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0.009, -0.011),
    new Vector3(0.211 * k, 0.008, -0.184),
    new Vector3(0.388 * k, 0.09, -0.319 - 0.038 * cos(k * pi)),
    new Vector3(0.507 * k, 0.272, -0.419 + 0.085 * k * k),
    new Vector3(0.54 * k, 0.488 - 0.109 * k * k, -0.375 + 0.078 * k * k),
    new Vector3(0.489 * k, 0.669 - 0.12 * k * k, -0.342),
    new Vector3(0.528 * k, 0.858 - 0.131 * k * k, -0.434),
    new Vector3(0.625 * k, 0.991 - 0.143 * k * k, -0.368),
  ]);
  const frame = curve.computeFrenetFrames(66, false),
    arc = curve.getSpacedPoints(66);
  const sample = (angle: number, t: number, lift = 0): V => {
    const q = Math.max(0, Math.min(1, t)) * 66,
      j = Math.min(65, Math.floor(q)),
      f = q - j;
    const c = arc[j].clone().lerp(arc[j + 1], f);
    const n = frame.normals[j].clone().lerp(frame.normals[j + 1], f);
    const b = frame.binormals[j].clone().lerp(frame.binormals[j + 1], f);
    const a = angle + 0.784 * t + 0.024 * cos(7 * t + 2 * k);
    const r =
      (0.061 + 0.018 * t + 0.029 * Math.sin(t * pi)) *
        (1 - 0.988 * t ** 8) *
        (1 + 0.033 * sin(9 * a + t * 2.2) + 0.014 * cos(14 * a + 0.19)) +
      lift;
    c.addScaledVector(n, r * sin(a)).addScaledVector(b, 0.952 * r * cos(a));
    return [c.x, c.y, c.z];
  };
  const main: Paint = i % 2 ? "silk" : "porcelain";
  const boundary = (a: number) =>
    0.677 + 0.027 * cos(6 * a) + 0.012 * sin(9 * a);
  cloth(s, tail, main, 32, 29, (u, t) =>
    sample(tau * u, boundary(tau * u) * t),
  );
  cloth(s, tail, "white", 32, 15, (u, t) =>
    sample(tau * u, boundary(tau * u) + (1 - boundary(tau * u)) * t),
  );
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10 + 0.071 * i;
    const pos = (u: number, t: number) =>
      sample(
        a + 0.232 * u * (0.042 + sin(pi * t)),
        0.325 + 0.43 * t + 0.033 * cos(4 * a),
        0.012 * sin(pi * t) * (1 - u * u),
      );
    cloth(
      s,
      tail,
      j % 3 === 0 ? main : i % 2 ? "porcelain" : "silk",
      4,
      11,
      (u, t) => pos(u * 2 - 1, t),
    );
    const end = (u: number, t: number) =>
      sample(
        a + 0.244 * u * (0.024 + sin(pi * t)),
        0.615 + 0.322 * t + 0.03 * sin(3 * a),
        0.005 + 0.013 * sin(pi * t) * (1 - u * u),
      );
    cloth(s, tail, "white", 4, 10, (u, t) => end(u * 2 - 1, t));
    stitch(s, tail, j % 2 ? "white" : "porcelain", 0.0016, 13, (t) =>
      sample(a, 0.472 + 0.447 * t, 0.01 + 0.006 * sin(pi * t)),
    );
  }
}
export function foxEar(s: Atelier, head: Group, d: number) {
  const ear = (a: number, t: number): V => {
    const r = (1 - t) ** 0.77;
    return [
      d * (0.143 + 0.131 * t + 0.092 * r * sin(a)),
      0.141 + 0.265 * t - 0.027 * r * sin(a),
      -0.012 + 0.055 * t + 0.079 * r * cos(a) - 0.014 * sin(4 * t),
    ];
  };
  cloth(s, head, "white", 32, 17, (u, t) => ear(u * tau, t));
  const inner = (u: number, t: number): V => {
    const [x, y, z] = ear(0.806 * u, 0.063 + 0.751 * t);
    return [x, y, z + 0.004];
  };
  cloth(s, head, "shade", 12, 12, (u, t) => inner(2 * u - 1, t));
  for (const sign of sides)
    stitch(s, head, "porcelain", 0.005, 13, (t) => inner(sign, t));
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.152;
    s.curl(
      head,
      j % 2 ? "white" : "porcelain",
      [
        inner(a, 0.005),
        inner(a, 0.205),
        inner(a * 0.72, 0.322 + 0.073 * sin(j * 1.14)),
      ],
      0.01,
      0.001,
      undefined,
      7,
    );
  }
}

/** Twin solar chimes sit in cupped palms. The short silk tails echo the long
 * scene-space arc that the motion system derives from the fingertip joints. */
export function sunChime(s: Atelier, g: Group, d: number) {
  const at: V = [d * 0.04, -0.411, 0.302];
  const [x, y, z] = at;
  s.hoop(g, "metal", at, 0.071, 0.007, [0.87, 0.22 * d, 0]);
  s.hoop(g, "light", at, 0.047, 0.003, [0.21, -0.52 * d, 0]);
  s.oval(g, "fire", at, [0.035, 0.038, 0.036]);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    s.gem(
      g,
      "silk",
      [x + 0.071 * cos(a), y + 0.042 * sin(a), z + 0.048 * sin(a)],
      [0.008, 0.02, 0.01],
      [0.87, 0.22 * d, -a],
    );
  }
  const f = (u: number, t: number): V => [
    x +
      d * (0.068 + 0.138 * t - 0.083 * t * t) +
      0.026 * u * (1 - 0.79 * t) * cos(5 * t),
    y + 0.035 - 0.168 * t - 0.035 * sin(pi * t) + 0.02 * u * sin(pi * t),
    z - 0.006 - 0.204 * t + 0.021 * u * cos(4 * t),
  ];
  cloth(s, g, "silk", 5, 12, (u, t) => f(u * 2 - 1, t));
  stitch(s, g, "metal", 0.003, 14, (t) => f(1, t));
}
