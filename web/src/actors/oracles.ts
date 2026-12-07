import type { Group } from "three";
import { Atelier, sides, pi, type V } from "./atelier";
import { sin, cos, tau, flume, line, rosette, skin } from "./filigree";

export function enamel(s: Atelier, g: Group, body: Group) {
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3;
    for (let j = -1; j <= 1; j++) {
      const b = a + j * 0.118;
      s.oval(
        body,
        "bronze",
        [0.327 * sin(b), 0.039, 0.327 * cos(b)],
        [0.019, 0.022, 0.048],
        [0, b, 0],
      );
    }
    for (let j = 0; j < 2; j++)
      s.hoop(
        body,
        "light",
        [
          (0.238 - j * 0.011) * sin(a),
          0.102 + 0.02 * j,
          (0.238 - j * 0.011) * cos(a),
        ],
        0.059,
        0.006,
        [pi / 2, 0, 0],
      );
  }
  for (const [y, r] of [
    [-0.211, 0.212],
    [-0.164, 0.261],
    [0.136, 0.276],
    [0.194, 0.328],
    [0.238, 0.341],
  ]) {
    s.hoop(g, y > 0.18 ? "light" : "metal", [0, y, 0], r, 0.006, [
      pi / 2,
      0,
      0,
    ]);
  }
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) * tau) / 10;
    const crest = (side: number, t: number): V => {
      const v = a + 0.089 * sin((t * 3 * pi) / 2) * side;
      const r = 0.318 - 0.036 * t * t;
      return [r * sin(v), 0.002 + t * 0.14, r * cos(v)];
    };
    for (const d of sides)
      line(s, g, "metal", (t) => crest(d, t), 0.006, 0.002, 10);
    s.oval(
      g,
      "light",
      [0.308 * sin(a), -0.032, 0.308 * cos(a)],
      [0.011, 0.016, 0.011],
    );
    s.gem(
      g,
      "metal",
      [0.279 * sin(a), -0.126, 0.279 * cos(a)],
      [0.041, 0.062, 0.016],
      [0, a, 0],
    );
    s.gem(
      g,
      "silk",
      [0.291 * sin(a), -0.126, 0.291 * cos(a)],
      [0.023, 0.031, 0.012],
      [0, a, 0],
    );
  }
  for (let i = 0; i < 26; i++) {
    const a = (i * tau) / 26;
    s.gem(
      g,
      i % 2 ? "jade" : "light",
      [0.339 * sin(a), 0.218, 0.339 * cos(a)],
      [0.015, 0.019, 0.012],
      [0, a, 0],
    );
  }
  // A pierced crown with a dark interior gives the enamel basin a visible lip.
  s.band(g, "ink", [0, 0.262, 0], 0.234, 0.232, 0.016);
  s.hoop(g, "metal", [0, 0.27, 0], 0.243, 0.008, [pi / 2, 0, 0]);
  for (let j = 0; j < 3; j++)
    s.hoop(
      g,
      j % 2 ? "light" : "fire",
      [0, 0.274, 0],
      0.09 + 0.046 * j,
      0.004,
      [pi / 2, 0, 0],
    );
}
export function bird(s: Atelier, g: Group) {
  const crown = s.joint(g, "crest", [0, 0.224, 0.044]);
  for (let i = -2; i <= 2; i++) {
    const u = i / 2;
    flume(
      s,
      crown,
      i % 2 ? "metal" : "silk",
      [
        [0.017 * u, 0, 0],
        [0.094 * u, 0.105, -0.009],
        [0.163 * u, 0.209, -0.107],
        [0.191 * u, 0.346 - 0.129 * Math.abs(u), -0.27],
      ],
      0.042,
      [u * 0.2, 0.4, 1],
      "light",
      13,
    );
    s.gem(
      crown,
      "jade",
      [0.184 * u, 0.294 - 0.112 * Math.abs(u), -0.215],
      [0.012, 0.021, 0.014],
    );
  }
  for (const d of sides) {
    for (let j = 0; j < 3; j++) {
      flume(
        s,
        g,
        j === 0 ? "light" : j === 1 ? "bronze" : "coat",
        [
          [d * 0.039, 0.189, 0.184],
          [d * 0.099, 0.219, 0.161],
          [d * 0.145, 0.255 + 0.019 * j, 0.098],
          [d * (0.185 + j * 0.026), 0.235 + 0.034 * j, 0.042],
        ],
        0.026,
        [d * 0.45, 0.3, 1],
        "metal",
        9,
      );
    }
    s.oval(g, "dark", [0.091 * d, 0.183, 0.197], [0.013, 0.018, 0.008]);
    s.oval(g, "white", [0.086 * d, 0.192, 0.203], [0.005, 0.005, 0.003]);
    s.curl(
      g,
      "bronze",
      [
        [0.018 * d, 0.126, 0.334],
        [0.061 * d, 0.116, 0.249],
        [0.078 * d, 0.105, 0.203],
      ],
      0.005,
      0.002,
    );
    for (let j = 0; j < 5; j++) {
      const y = 0.141 - j * 0.036;
      flume(
        s,
        g,
        j % 2 ? "coat" : "silk",
        [
          [0.072 * d, y, 0.121],
          [0.114 * d, y - 0.034, 0.077],
          [0.153 * d, y - 0.039, 0.021],
          [d * 0.197, y - 0.026, -0.046],
        ],
        0.04,
        [d, 0.48, 0.14],
        "metal",
        9,
      );
    }
  }
  for (let j = 0; j < 4; j++)
    for (let i = -2; i <= 2; i++) {
      const a = 0.492 * (i + (j % 2) * 0.5);
      const at = (r: number, h: number): V => [
        r * sin(a),
        h,
        r * cos(a) - 0.016,
      ];
      const y = 0.036 - j * 0.061;
      flume(
        s,
        g,
        j % 2 ? "silk" : "coat",
        [at(0.163, y), at(0.197, y - 0.047), at(0.191, y - 0.092)],
        0.046,
        [sin(a), 0, cos(a)],
        "metal",
        7,
      );
    }
}
export function plume(s: Atelier, g: Group, d: number, i: number) {
  const u = i / 6,
    L = 0.647 - 0.188 * u;
  // Curved vanes with cut edges. Each long pinion carries a shorter overlapping covert.
  const feather = (w: number, t: number, off = 0): V => {
    const cuts = 1 - 0.11 * Math.pow(Math.max(0, sin(26 * pi * t + 2 * w)), 3);
    const radius = 0.101 * (1 - 0.29 * t) * Math.pow(sin(pi * t), 0.711) * cuts;
    return [
      d * (0.081 * t * t + 0.011 * sin(pi * t)) + (2 * w - 1) * radius,
      L * t,
      0.074 * sin(pi * t) -
        0.037 * t * t +
        0.022 * sin(pi * w) * sin(pi * t) +
        off,
    ];
  };
  skin(s, g, i % 2 ? "coat" : "silk", 7, 37, feather);
  line(s, g, "metal", (t) => feather(0.5, t, 0.004), 0.009, 0.002, 21);
  for (const side of sides) {
    line(
      s,
      g,
      i % 2 ? "silk" : "light",
      (t) => feather(side < 0 ? 0 : 1, t, 0.002),
      0.004,
      0.001,
      16,
    );
    for (let j = 0; j < 5; j++) {
      const h = 0.29 + 0.105 * j;
      line(
        s,
        g,
        j % 2 ? "bronze" : "metal",
        (t) => feather(0.5 + side * 0.46 * t, h + 0.16 * t, 0.003),
        0.003,
        0.0004,
        6,
      );
    }
  }
  flume(
    s,
    g,
    i % 2 ? "metal" : "coat",
    [
      [0, 0, 0.035],
      [0, L * 0.24, 0.113],
      [0.017 * d, L * 0.421, 0.128],
      [0.051 * d, L * 0.574, 0.116],
    ],
    0.072,
    [0, 0, 1],
    i % 2 ? "silk" : "light",
    12,
  );
  s.gem(
    g,
    "jade",
    [0.021 * d, L * 0.383, 0.158],
    [0.021, 0.049, 0.011],
    [0, 0, -d * 0.16],
  );
}
export function celestial(s: Atelier, upper: Group) {
  const flower = s.joint(upper, "incense", [0, 0.275, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      r = sin(a),
      z = cos(a);
    flume(
      s,
      flower,
      i % 2 ? "jade" : "bronze",
      [
        [0.014 * r, 0.008, 0.014 * z],
        [0.091 * r, 0.048, 0.091 * z],
        [0.165 * r, 0.161, 0.165 * z],
        [0.14 * r, 0.223, 0.14 * z],
      ],
      0.047,
      [r, 0.25, z],
      "light",
      11,
    );
  }
  s.oval(flower, "glow", [0, 0.129, 0], [0.077, 0.112, 0.077]);
  for (const d of sides) {
    for (let j = 0; j < 5; j++) {
      const y = 0.314 + 0.103 * j;
      flume(
        s,
        upper,
        j % 2 ? "jade" : "metal",
        [
          [d * 0.37, y, 0.005],
          [d * 0.458, y + 0.033, 0.06],
          [d * 0.501, y + 0.121, 0.023],
          [d * (0.527 - 0.006 * j), y + 0.189, -0.044],
        ],
        0.032,
        [d * 0.42, 0, 1],
        "light",
        9,
      );
    }
    line(
      s,
      upper,
      "metal",
      (u) => [
        d * (0.438 - 0.075 * cos(tau * u)),
        0.667 + 0.44 * (u - 0.5),
        0.013 * sin(tau * u * 2),
      ],
      0.009,
      0.004,
      38,
    );
  }
}
export function stars(s: Atelier, g: Group, i: number) {
  const r = 0.28 + 0.064 * i;
  s.hoop(g, "light", [0, 0, 0], r - 0.023, 0.004);
  for (let j = 0; j < 24; j++) {
    const a = ((j + 0.5) * tau) / 24;
    s.block(
      g,
      j % 3 ? "metal" : "jade",
      [(r - 0.01) * sin(a), (r - 0.01) * cos(a), 0],
      [0.008, j % 3 ? 0.033 : 0.061, 0.016],
      [0, 0, -a],
    );
    if ((j + i) % 4 === 0)
      s.oval(
        g,
        "fire",
        [(r + 0.026) * sin(a), (r + 0.026) * cos(a), 0],
        [0.011, 0.011, 0.011],
      );
  }
}
export function heavens(s: Atelier, orb: Group, upper: Group) {
  // A model of the ecliptic carried with the luminous centre as it rises out of the lotus.
  for (let j = 0; j < 4; j++) {
    const a = (j * pi) / 2;
    const gleam = (u: number, v: number): V => {
      const b = a + u * 1.927 + 0.029 * v * sin(pi * u),
        h = pi * (u - 0.5) * 0.931;
      return [0.137 * cos(h) * sin(b), 0.137 * sin(h), 0.137 * cos(h) * cos(b)];
    };
    line(s, orb, "light", (u) => gleam(u, 0), 0.003, 0.0015, 22);
    for (let k = 1; k <= 3; k++) {
      const u = 0.25 * k;
      s.gem(orb, "metal", gleam(u, 0), [0.009, 0.014, 0.009]);
      s.oval(orb, "fire", gleam(u + 0.071, 0), [0.005, 0.005, 0.005]);
    }
  }
  for (const d of sides) {
    const center: V = [d * 0.297, 0.202, 0];
    rosette(s, upper, center, 0.049, 0, 7);
    // The bronze winding has its own relief, with inlaid turquoise buds on the outside.
    for (let j = 0; j < 4; j++) {
      const stem = (t: number): V => [
        d * (0.218 + 0.245 * Math.sin(1.483 * t)),
        0.223 + 0.581 * t,
        0.046 - 0.096 * t,
      ];
      const p = stem(j / 4);
      line(
        s,
        upper,
        "light",
        (t) => {
          const [x, v, z] = stem((j + t) / 4),
            r = 0.051 - 0.008 * j;
          return [x + d * r * cos(3 * tau * t), v, z + r * sin(3 * tau * t)];
        },
        0.004,
        0.002,
        48,
      );
      s.oval(
        upper,
        "jade",
        [p[0], p[1], p[2] + 0.047 - 0.008 * j],
        [0.016, 0.026, 0.013],
      );
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 0.13;
      flume(
        s,
        upper,
        j % 2 ? "metal" : "jade",
        [
          [0, 1.071, 0],
          [d * (0.069 + 0.087 * a), 1.126, -0.017],
          [d * (0.116 + 0.115 * a), 1.139 + a * 0.19, -0.015],
          [d * (0.137 + 0.164 * a), 1.194 + a * 0.212, -0.044],
        ],
        0.028,
        [0, 0.3, 1],
        "light",
        12,
      );
    }
  }
  for (const i of [0, 1, 2]) {
    s.hoop(
      upper,
      "metal",
      [0, 1.16, 0],
      0.056 + i * 0.013,
      0.005,
      [0, (i * pi) / 3, 0.55],
      [0.93, 1.42, 1],
    );
  }
  s.hoop(upper, "light", [0, 1.162, 0], 0.074, 0.004);
  s.hoop(
    upper,
    "metal",
    [0, 1.162, 0],
    0.094,
    0.005,
    [0, 0, pi / 4],
    [0.92, 1.32, 1],
  );
}
export function kingfisher(s: Atelier, g: Group) {
  // The bill has distinct convex upper and lower halves with a narrow dark seam.
  for (const d of sides) {
    skin(s, g, d === 1 ? "metal" : "bronze", 13, 14, (u, t) => {
      const l = 1 - t;
      return [
        0.072 * l * cos(pi * u),
        0.129 - 0.048 * t * t + d * (0.006 + 0.053 * l * sin(pi * u)),
        0.186 + 0.139 * t,
      ];
    });
    s.oval(g, "dark", [0.034 * d, 0.157, 0.233], [0.009, 0.006, 0.013]);
    s.oval(g, "metal", [0.033 * d, 0.226, 0.184], [0.008, 0.011, 0.006]);
    for (let j = 0; j < 3; j++) {
      s.curl(
        g,
        j === 1 ? "light" : "bronze",
        [
          [0.006 * d, 0.236, 0.176],
          [d * (0.011 + j * 0.012), 0.268, 0.131],
          [d * (0.024 + j * 0.021), 0.287, 0.069],
        ],
        0.006,
        0.0008,
      );
    }
  }
  s.oval(g, "ink", [0, 0.121, 0.227], [0.057, 0.012, 0.084], [0.34, 0, 0]);
  s.gem(g, "jade", [0, 0.243, 0.164], [0.016, 0.027, 0.015]);
  s.curl(
    g,
    "metal",
    [
      [0, 0.21, 0.195],
      [0, 0.251, 0.177],
      [0, 0.295, 0.115],
    ],
    0.011,
    0.008,
  );
  rosette(s, g, [0, 0.253, 0.181], 0.027, 0, 6);
}
