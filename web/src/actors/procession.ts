import type { Group } from "three";
import { Atelier, sides, pi, type V } from "./atelier";
import { sin, cos, tau, flume, line, rosette, pendant, skin } from "./filigree";

export function wheel(s: Atelier, g: Group, d: number) {
  const ang: V = [0, pi / 2, 0];
  for (const r of [0.089, 0.128, 0.15, 0.198]) {
    s.hoop(
      g,
      r === 0.128 ? "bronze" : "light",
      [d * 0.032, 0, 0],
      r,
      r === 0.128 ? 0.007 : 0.004,
      ang,
    );
  }
  s.band(
    g,
    "coat",
    [d * 0.038, 0, 0],
    0.078,
    0.078,
    0.062,
    [1, 1, 1],
    [0, 0, pi / 2],
  );
  rosette(s, g, [d * 0.073, 0, 0], 0.067, d, 8);
  for (let j = 0; j < 20; j++) {
    const a = (tau * j) / 20;
    const pos = (r: number, x: number): V => [x * d, r * cos(a), r * sin(a)];
    s.block(g, "boot", pos(0.218, 0), [0.046, 0.012, 0.035], [a, 0, 0]);
    s.gem(
      g,
      j % 2 ? "light" : "jade",
      pos(0.18, 0.051),
      [0.009, 0.01, 0.014],
      [a, 0, 0],
    );
    if (j % 2 === 1) continue;
    s.gem(g, "metal", pos(0.128, 0.028), [0.014, 0.042, 0.029], [a, 0, 0]);
    s.gem(g, "silk", pos(0.126, 0.039), [0.007, 0.027, 0.014], [a, 0, 0]);
  }
}
export function lacquer(s: Atelier, g: Group) {
  // Alcoves at either end, and continuous enamel edging along both sides.
  for (const j of [-0.145, -0.1, -0.053, 0.015]) {
    s.block(
      g,
      j === -0.1 ? "light" : "metal",
      [0, j, 0],
      [0.754, 0.011, 0.904],
    );
  }
  for (const d of sides) {
    for (let j = -3; j <= 3; j++) {
      const z = j * 0.118;
      s.gem(g, "metal", [d * 0.376, -0.064, z], [0.019, 0.046, 0.062]);
      s.gem(g, "coat", [d * 0.386, -0.064, z], [0.015, 0.032, 0.043]);
      s.gem(g, "light", [d * 0.398, -0.064, z], [0.007, 0.015, 0.019]);
    }
    for (let j = -2; j <= 2; j++) {
      s.block(g, "shade", [j * 0.131, -0.067, 0.45 * d], [0.122, 0.129, 0.04]);
      s.hoop(g, "metal", [j * 0.131, -0.066, 0.476 * d], 0.048, 0.006);
      s.gem(g, "light", [j * 0.131, -0.066, 0.48 * d], [0.031, 0.048, 0.016]);
      s.gem(g, "jade", [j * 0.131, -0.066, 0.49 * d], [0.016, 0.025, 0.014]);
    }
    for (const f of sides) {
      const x = d * 0.344,
        z = f * 0.427;
      s.band(g, "bronze", [x, -0.031, z], 0.037, 0.037, 0.229);
      s.band(g, "metal", [x, 0.086, z], 0.047, 0.042, 0.022);
      s.oval(g, "light", [x, 0.124, z], [0.028, 0.038, 0.028]);
      pendant(s, g, [x, -0.134, z + f * 0.031], 0.141);
    }
    for (let j = 0; j < 3; j++) {
      line(
        s,
        g,
        j === 1 ? "light" : "bronze",
        (t) => [
          d * (0.342 - 0.089 * t),
          0.046 + 0.055 * j + 0.041 * sin(pi * t),
          -0.422 + 0.668 * t,
        ],
        0.012,
        0.009,
      );
    }
  }
}
export function beard(s: Atelier, g: Group) {
  const lion = s.sun;
  const tuft = s.joint(g, "beard", [0, -0.201, 0.198]);
  for (let j = -5; j <= 5; j++) {
    const u = j / 5,
      l = 0.214 - 0.116 * u * u;
    flume(
      s,
      tuft,
      j % 2 ? "bronze" : lion ? "porcelain" : "jade",
      [
        [0.113 * u, 0.039, 0.007],
        [0.145 * u, -0.034, 0.046],
        [u * 0.178, -l * 0.774, 0.059],
        [0.153 * u, -l, 0.141],
      ],
      0.045,
      [u * 0.59, -0.08, 1],
      j % 2 ? "metal" : "light",
      11,
    );
  }
  for (const d of sides) {
    const pt = (x: number, y: number, z: number): V => [d * x, y, z];
    // Lacquered lower lids and the concentric ring around the iris.
    s.hoop(
      g,
      "bronze",
      pt(0.138, 0.052, 0.26),
      0.089,
      0.009,
      [0, d * 0.17, 0],
      [1, 1.07, 1],
    );
    s.hoop(
      g,
      "metal",
      pt(0.127, 0.046, 0.303),
      0.049,
      0.005,
      [0, d * 0.14, 0],
      [0.94, 1.076, 1],
    );
    s.oval(g, "jade", pt(0.128, 0.044, 0.311), [0.024, 0.033, 0.012]);
    s.oval(g, "dark", pt(0.129, 0.043, 0.322), [0.014, 0.027, 0.007]);
    s.oval(g, "white", pt(0.112, 0.073, 0.32), [0.011, 0.013, 0.009]);
    for (let i = 0; i < 3; i++) {
      line(
        s,
        g,
        i === 1 ? "metal" : "ink",
        (u) =>
          pt(
            0.078 + 0.113 * u,
            0.024 - 0.071 * sin(u * pi) - i * 0.009,
            0.281 - 0.011 * u,
          ),
        0.005,
        0.002,
        9,
      );
      flume(
        s,
        g,
        lion ? "white" : "metal",
        [
          pt(0.016, 0.118 + i * 0.016, 0.239),
          pt(0.116, 0.164 + i * 0.024, 0.257),
          pt(0.206 + i * 0.028, 0.169 + i * 0.022, 0.224),
          pt(0.291 + i * 0.023, 0.193 + i * 0.034, 0.177),
        ],
        0.031,
        [d * 0.44, 0.2, 1],
        lion ? "metal" : "jade",
        11,
      );
      flume(
        s,
        g,
        i === 1 ? "silk" : "metal",
        [
          pt(0.131, -0.092 - i * 0.017, 0.262),
          pt(0.207, -0.058 - i * 0.029, 0.216),
          pt(0.284, -0.025 - i * 0.042, 0.142),
          pt(0.345, -0.002 - i * 0.048, 0.093),
        ],
        0.024,
        [d * 0.5, 0, 1],
        lion ? "light" : "jade",
        10,
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3;
      s.oval(
        g,
        "bronze",
        pt(0.098 + 0.031 * cos(a), -0.081 + 0.029 * sin(a), 0.304),
        [0.004, 0.005, 0.007],
      );
    }
    for (let i = 0; i < 4; i++) {
      const q = i * 0.018;
      s.curl(
        g,
        i % 2 ? "metal" : "white",
        [
          pt(0.081, -0.079 - q, 0.298),
          pt(0.192, -0.103 - q, 0.317),
          pt(0.294, -0.038 - q, 0.294),
          pt(0.392 + q, 0.018 - 2 * q, 0.205),
        ],
        0.006,
        0.001,
        [1, 1, 1],
        16,
      );
    }
    s.oval(
      g,
      "boot",
      pt(0.038, -0.024, 0.343),
      [0.026, 0.015, 0.005],
      [0, d * 0.29, d * 0.26],
    );
    s.curl(
      g,
      "jade",
      [
        pt(0.013, 0.149, 0.239),
        pt(0.029, 0.21, 0.187),
        pt(0.075, 0.238, 0.142),
      ],
      0.009,
      0.002,
    );
    if (lion) {
      line(
        s,
        g,
        "light",
        (u) =>
          pt(
            0.23 + 0.084 * cos(u * tau),
            0.189 + 0.094 * sin(u * tau),
            0.088 - 0.018 * cos(u * tau),
          ),
        0.009,
        0.009,
        27,
      );
      line(
        s,
        g,
        "metal",
        (u) =>
          pt(
            0.235 + 0.053 * cos(1.6 * tau * u) * (1 - u),
            0.186 + 0.07 * sin(1.6 * tau * u) * (1 - u),
            0.106,
          ),
        0.007,
        0.002,
        26,
      );
    } else {
      for (let i = 0; i < 3; i++)
        flume(
          s,
          g,
          i === 2 ? "light" : "jade",
          [
            pt(0.157, 0.092, 0.087),
            pt(0.213 + i * 0.035, 0.182, 0.04),
            pt(0.281 + i * 0.019, 0.208 + i * 0.032, -0.016),
            pt(0.324 + i * 0.017, 0.241 + 0.051 * i, -0.137),
          ],
          0.048,
          [d * 0.6, 0, 1],
          "metal",
          11,
        );
    }
  }
  // The mask carries its prize on a hinged, braided brass ring.
  line(
    s,
    g,
    "light",
    (u) => [
      (0.09 + 0.013 * cos(16 * tau * u)) * sin(tau * u),
      -0.196 + (0.09 + 0.013 * cos(16 * tau * u)) * cos(tau * u),
      0.276 + 0.016 * sin(16 * tau * u),
    ],
    0.004,
    0.004,
    118,
  );
}
export function lionMane(s: Atelier, g: Group) {
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      pt = (l: number, w: number, h: number): V => [
        l * sin(a) + w * cos(a),
        l * cos(a) - w * sin(a),
        h,
      ];
    // Paired cloud-shaped curls follow the mane around the crown.
    for (let k = 0; k < 2; k++) {
      const q = k * 0.046;
      flume(
        s,
        g,
        k ? "silk" : i % 2 ? "shade" : "coat",
        [
          pt(0.238, 0, -0.093),
          pt(0.309, 0.025, -0.14 - q),
          pt(0.39, 0.063, -0.103 - q),
          pt(0.417, 0.122, -0.044 - q),
          pt(0.438, 0.116, 0.014 - q),
        ],
        k ? 0.056 : 0.082,
        [sin(a), cos(a), 0.56],
        i % 2 ? "light" : "metal",
        14,
      );
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      x = 0.309 * sin(a),
      y = 0.288 * cos(a);
    line(
      s,
      g,
      "coat",
      (t) => [
        x + 0.063 * (1 - t) * sin(t * tau * 1.76),
        y + 0.064 * (1 - t) * cos(t * tau * 1.76),
        0.065 + 0.022 * t,
      ],
      0.015,
      0.006,
      32,
    );
    line(
      s,
      g,
      "light",
      (t) => [
        x + 0.059 * (1 - t) * sin(t * tau * 1.76),
        y + 0.059 * (1 - t) * cos(t * tau * 1.76),
        0.078 + 0.016 * t,
      ],
      0.005,
      0.002,
      36,
    );
    s.gem(g, i % 2 ? "jade" : "metal", [x, y, 0.087], [0.018, 0.023, 0.014]);
  }
}
export function banner(s: Atelier, g: Group, d: number) {
  const sheet = (u: number, v: number, off = 0): V => {
    const x = 0.315 * u + 0.069 * Math.pow(v, 4) * u;
    return [
      d * x,
      0.933 - 0.455 * v - 0.071 * u * v + 0.028 * sin(pi * u * 2 + v * 3.1) * u,
      -x * 0.25 + u * 0.065 * sin(2.5 * pi * u - v * 2.5) + off,
    ];
  };
  skin(s, g, "coat", 34, 22, sheet);
  for (const d of sides) {
    for (let i = 0; i < 3; i++) {
      const v = (d > 0 ? 1 : 0) - d * 0.036 * i;
      line(
        s,
        g,
        i === 1 ? "light" : "metal",
        (u) => sheet(u, v, 0.003),
        i === 1 ? 0.003 : 0.006,
        undefined,
        26,
      );
      line(
        s,
        g,
        i === 1 ? "light" : "metal",
        (u) => sheet(v, u, 0.003),
        i === 1 ? 0.003 : 0.006,
        undefined,
        26,
      );
    }
  }
  for (const side of sides) {
    line(
      s,
      g,
      "metal",
      (u) =>
        sheet(
          0.51 + 0.29 * cos(tau * u),
          0.51 + 0.253 * sin(tau * u),
          side * 0.006,
        ),
      0.007,
      0.007,
      40,
    );
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6;
      line(
        s,
        g,
        "light",
        (u) =>
          sheet(
            0.51 + 0.252 * u * cos(a + u * 2),
            0.51 + 0.207 * u * sin(a + u * 2),
            side * 0.007,
          ),
        0.009,
        0.002,
        16,
      );
    }
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.887 - 0.123 * j;
    s.band(g, "metal", [0, y, 0], 0.022, 0.022, 0.029);
  }
  for (let k = 0; k < 3; k++)
    line(
      s,
      g,
      "light",
      (t) =>
        sheet(
          0.083 + 0.826 * t,
          0.878 - 0.023 * k + 0.024 * cos(6 * pi * t),
          0.004,
        ),
      0.003,
      0.002,
      21,
    );
  for (let j = 0; j < 2; j++)
    pendant(s, g, sheet(0.94 - 0.26 * j, 1, 0), 0.162 - 0.057 * j);
}
export function tower(s: Atelier, g: Group, i: number, y: number) {
  const w = 0.332 - 0.057 * i;
  for (let j = 0; j < 4; j++) {
    const a = (tau * j) / 4;
    const p = (x: number, v: number, z: number): V => [
      cos(a) * x + sin(a) * z,
      v + y,
      -0.096 + cos(a) * z - sin(a) * x,
    ];
    const roof = (u: number, v: number, h = 0): V => {
      const l = w * (1 - 0.62 * v),
        t = 2 * u - 1;
      return p(
        l * t,
        0.166 + 0.112 * v * v + 0.071 * Math.pow(t, 4) * (1 - v) + h,
        l,
      );
    };
    skin(s, g, "ink", 22, 9, roof);
    for (let l = 0; l < 13; l++) {
      line(
        s,
        g,
        l === 0 || l === 12 ? "metal" : "coat",
        (t) => roof(l / 12, t, 0.003),
        l === 0 ? 0.011 : 0.006,
        0.004,
        8,
      );
    }
    line(s, g, "jade", (u) => roof(u, 0, 0.005), 0.012, 0.012, 17);
    line(s, g, "metal", (u) => roof(u, 0, -0.017), 0.006, 0.006, 17);
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.044;
      s.block(
        g,
        j % 2 ? "metal" : "jade",
        p(x, 0.016, w * 0.534),
        [0.009, 0.154, 0.019],
        [0, a, 0],
      );
    }
    for (const v of [-0.059, 0.067, 0.101])
      s.block(
        g,
        "metal",
        p(0, v, w * 0.533),
        [w * 1.089, 0.011, 0.013],
        [0, a, 0],
      );
    const corner = roof(0, 0, 0.009);
    s.gem(g, "light", corner, [0.019, 0.057, 0.019]);
    pendant(s, g, [corner[0], corner[1] - 0.052, corner[2]], 0.12);
  }
}
/** Segment the guardian's back as tortoise scutes or lion-dance scales. */
export function carapace(s: Atelier, g: Group) {
  const pos = (a: number, lat: number, off = 0): V => [
    (0.37 + off) * cos(lat) * sin(a),
    0.143 + (0.249 + off) * sin(lat),
    -0.05 + (0.397 + off) * cos(lat) * cos(a),
  ];
  const rows = s.sun ? 4 : 2,
    cols = s.sun ? 18 : 12;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const angle = (tau * (i + 0.5 * (j % 2))) / cols,
        base = -0.15 + j * (s.sun ? 0.251 : 0.453);
      const patch = (u: number, v: number, off = 0): V =>
        pos(
          angle + ((u - 0.5) * tau) / cols,
          base +
            (s.sun ? 0.291 : 0.461) * (v - 0.5) +
            0.125 * Math.abs(2 * u - 1),
          0.004 + off + 0.008 * sin(u * pi) * sin(v * pi),
        );
      skin(s, g, i % 2 ? "coat" : s.sun ? "silk" : "shade", 8, 5, patch);
      line(s, g, "metal", (t) => patch(t, 0, 0.004), 0.006, 0.006, 9);
      if (s.sun) {
        line(s, g, "bronze", (t) => patch(t, 0.22, 0.005), 0.004, 0.004, 7);
        s.gem(
          g,
          "light",
          patch(0.5, 0.42, 0.011),
          [0.009, 0.018, 0.008],
          [0, angle, 0],
        );
      }
    }
}
export function brow(s: Atelier, g: Group) {
  if (s.sun) {
    for (const d of sides) {
      for (let j = 0; j < 5; j++) {
        flume(
          s,
          g,
          j % 2 ? "silk" : "light",
          [
            [d * 0.049, 0.191, 0.201],
            [d * (0.056 + j * 0.022), 0.253, 0.162],
            [d * (0.042 + j * 0.038), 0.32 - 0.013 * j, 0.118],
            [d * (0.012 + j * 0.061), 0.416 - 0.035 * j, 0.097],
          ],
          0.036,
          [0, 0.59, 1],
          j % 2 ? "metal" : "bronze",
          11,
        );
      }
      for (let j = 0; j < 3; j++) {
        s.curl(
          g,
          "bronze",
          [
            [d * (0.061 + 0.019 * j), 0.229, 0.184],
            [d * (0.089 + 0.021 * j), 0.204, 0.203],
            [d * (0.129 + 0.029 * j), 0.191, 0.178],
          ],
          0.009,
          0.002,
        );
      }
    }
    s.oval(g, "metal", [0, 0.322, 0.164], [0.062, 0.071, 0.036]);
    s.oval(g, "jade", [0, 0.324, 0.182], [0.047, 0.056, 0.029]);
    s.hoop(g, "light", [0, 0.325, 0.193], 0.049, 0.006);
  }
}
export function throne(s: Atelier, g: Group) {
  if (s.sun) {
    // Small rear pavilion, chased rail and braided silk loops between two banners.
    for (let i = 0; i < 3; i++) {
      const z = -0.298 - 0.021 * i;
      line(
        s,
        g,
        i === 1 ? "light" : "metal",
        (t) => [
          (t - 0.5) * 0.499,
          0.868 - 0.056 * i - 0.062 * sin(pi * t),
          z - 0.067 * sin(pi * t),
        ],
        0.007,
        0.007,
        27,
      );
    }
    for (let j = -4; j <= 4; j++) {
      const x = 0.051 * j,
        q = cos(j * 0.323);
      s.oval(
        g,
        j % 2 ? "light" : "jade",
        [x, 0.835 - 0.059 * q, -0.331 - 0.055 * q],
        [0.011, 0.015, 0.01],
      );
      if (j % 2 === 0)
        pendant(s, g, [x, 0.774 - 0.051 * q, -0.379], 0.101 + 0.053 * q);
    }
    for (const d of sides) {
      for (let j = 0; j < 6; j++) {
        line(
          s,
          g,
          j % 2 ? "metal" : "silk",
          (u) => [
            d * (0.247 + 0.071 * u + 0.023 * j),
            0.819 + 0.092 * cos(u * 1.6 * pi) - 0.026 * j,
            -0.333 - 0.197 * u,
          ],
          0.009,
          0.001,
          17,
        );
      }
    }
  } else {
    for (let j = -1; j <= 1; j++) {
      const y = 0.943 + 0.038 * j;
      s.band(
        g,
        "metal",
        [0, y, -0.096],
        0.126 - 0.02 * j,
        0.112 - 0.024 * j,
        0.014,
      );
    }
    rosette(s, g, [0, 1.023, -0.013], 0.046, 0, 6);
  }
}
