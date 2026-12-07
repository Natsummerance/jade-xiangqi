import { necklace, legs, brocade } from "./regalia";
import {
  tau,
  loft,
  skin,
  sin,
  cos,
  rosette,
  pendant,
  flume,
  line,
} from "./filigree";
import { Atelier, pi, sides, type Paint, type V } from "./atelier";
import { CatmullRomCurve3, Vector3, type Group } from "three";

function face(s: Atelier, g: Group, x: number, y: number, z: number) {
  for (const d of sides) {
    const side = (a: number, b: number, c: number): V => [
      d * (x + a),
      y + b,
      z + c - 0.54 * a,
    ];
    const r: V = [0, d * 0.47, d * 0.25];
    s.oval(g, "dark", side(0, 0, 0.012), [0.082, 0.046, 0.027], r);
    s.oval(
      g,
      "porcelain",
      side(0.003, -0.004, 0.018),
      [0.067, 0.033, 0.028],
      r,
    );
    s.oval(
      g,
      s.sun ? "bronze" : "silk",
      side(-0.004, 0, 0.033),
      [0.032, 0.034, 0.02],
      r,
    );
    s.oval(g, "fire", side(-0.005, 0, 0.041), [0.024, 0.028, 0.016], r);
    s.oval(g, "dark", side(-0.007, 0, 0.053), [0.012, 0.023, 0.01], r);
    s.oval(g, "white", side(-0.015, 0.012, 0.062), [0.008, 0.008, 0.006]);
    for (let i = 0; i < 3; i++) {
      const up = i * 0.011;
      s.curl(
        g,
        i === 0 ? "dark" : i === 1 ? "metal" : "bronze",
        [
          side(-0.06, -0.008 + up, 0.03),
          side(-0.025, 0.022 + up, 0.053),
          side(0.019, 0.033 + up, 0.048),
          side(0.065, 0.034 + up, 0.031),
          side(0.097, 0.071 + up, 0.021),
        ],
        i === 0 ? 0.006 : 0.008,
        0.001,
      );
    }
    s.curl(
      g,
      "metal",
      [
        side(-0.061, -0.013, 0.023),
        side(-0.028, -0.039, 0.043),
        side(0.021, -0.034, 0.043),
        side(0.068, 0.001, 0.022),
      ],
      0.004,
      0.001,
    );
    for (let j = 0; j < 3; j++) {
      flume(
        s,
        g,
        j === 0 ? "metal" : j === 1 ? "coat" : "silk",
        [
          side(-0.046 + j * 0.022, 0.049, 0.028),
          side(0.031 + j * 0.023, 0.084 - j * 0.009, 0.043),
          side(0.08 + j * 0.023, 0.112 - j * 0.014, 0.019),
          side(0.124 + j * 0.014, 0.169 - j * 0.035, -0.019),
        ],
        0.023,
        [d * 0.55, 0.2, 1],
        j ? "metal" : "light",
        10,
      );
      s.curl(
        g,
        j === 0 ? "bronze" : "metal",
        [
          side(-0.031 + j * 0.014, -0.053 - j * 0.017, 0.018),
          side(0.021 + j * 0.017, -0.065 - j * 0.012, 0.031),
          side(0.072 + j * 0.016, -0.037 + j * 0.006, 0.016),
        ],
        0.007,
        0.002,
      );
    }
  }
}
function bridle(s: Atelier, g: Group) {
  const hide: Paint = s.sun ? "porcelain" : "coat";
  // Rounded lower lip and separate lower jaw, with rolled nostrils and a narrow mouth crease.
  s.oval(g, hide, [0, -0.189, 0.237], [0.112, 0.081, 0.143], [0.23, 0, 0]);
  s.oval(g, "ink", [0, -0.223, 0.354], [0.113, 0.041, 0.089]);
  s.oval(g, "boot", [0, -0.239, 0.348], [0.105, 0.036, 0.086]);
  for (const d of sides) {
    const p = (x: number, y: number, z: number): V => [x * d, y, z];
    s.hoop(
      g,
      "hair",
      p(0.066, -0.165, 0.431),
      0.023,
      0.005,
      [-0.15, d * 0.418, d * 0.35],
      [1, 0.81, 0.7],
    );
    s.curl(
      g,
      "ink",
      [
        p(0.001, -0.232, 0.443),
        p(0.065, -0.228, 0.426),
        p(0.104, -0.221, 0.385),
        p(0.116, -0.194, 0.343),
      ],
      0.004,
      0.0015,
    );
    s.curl(
      g,
      "bronze",
      [
        p(0.037, -0.121, 0.434),
        p(0.076, -0.127, 0.435),
        p(0.102, -0.148, 0.418),
      ],
      0.004,
      0.001,
    );
    for (let j = 0; j < 3; j++) {
      s.curl(
        g,
        "light",
        [
          p(0.086, -0.183 - 0.007 * j, 0.411),
          p(0.121, -0.19 - 0.014 * j, 0.437),
          p(0.158 + 0.017 * j, -0.178 - 0.021 * j, 0.421 - 0.01 * j),
        ],
        0.0025,
        0.0005,
      );
      s.curl(
        g,
        "light",
        [
          p(0.119 + j * 0.008, 0.14, -0.003),
          p(0.123 + j * 0.009, 0.217, -0.002 - j * 0.003),
          p(0.146 + j * 0.006, 0.277, -0.042),
        ],
        0.004,
        0.001,
      );
    }
    s.curl(
      g,
      "metal",
      [
        p(0.045, 0.111, 0.189),
        p(0.076, 0.051, 0.227),
        p(0.062, -0.014, 0.276),
        p(0.028, -0.035, 0.327),
      ],
      0.009,
      0.005,
    );
    s.curl(
      g,
      "bronze",
      [p(0.01, 0.117, 0.228), p(0.028, 0.032, 0.265), p(0.024, -0.028, 0.309)],
      0.012,
      0.004,
    );

    s.oval(g, "coat", p(0.185, -0.074, 0.068), [0.016, 0.048, 0.048]);
    rosette(s, g, p(0.208, -0.074, 0.068), 0.034, d, 6);
    pendant(s, g, p(0.19, -0.12, 0.067), 0.098);
    for (let j = 0; j < 5; j++) {
      const u = (j + 0.2) / 5;
      s.oval(
        g,
        "light",
        p(0.139 + 0.044 * u, -0.136 + 0.084 * u, 0.331 - 0.196 * u),
        [0.006, 0.008, 0.008],
        [0, (d * pi) / 2, 0],
      );
    }
    for (let i = 0; i < 3; i++) {
      const k = i * 0.034;
      flume(
        s,
        g,
        i === 1 ? "silk" : "coat",
        [
          p(0.012 + k, 0.172, 0.012),
          p(0.028 + k, 0.221, 0.052),
          p(0.078 + k, 0.188, 0.107),
          p(0.129 + k, 0.144, 0.087),
        ],
        0.026,
        [0, 1, 1],
        "metal",
        9,
      );
    }
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.401;
    s.oval(
      g,
      "light",
      [0.135 * sin(a), -0.111 + 0.047 * cos(a), 0.298 + 0.066 * cos(a)],
      [0.009, 0.008, 0.008],
    );
  }
  if (s.sun)
    line(
      s,
      g,
      "bronze",
      (t) => [
        0.049 * (1 - t) * sin(tau * 6 * t),
        0.17 + 0.264 * t + 0.003 * cos(6 * tau * t),
        0.129 + 0.091 * t + 0.048 * (1 - t) * cos(6 * tau * t),
      ],
      0.006,
      0.0015,
      80,
    );
}
function horseHair(s: Atelier, upper: Group, body: Group) {
  const mane = s.joint(upper, "mane", [0, 0.431, 0.18]);
  const strands = (i: number): Paint =>
    i % 3 === 0
      ? "silk"
      : s.sun
        ? i % 3 === 1
          ? "coat"
          : "shade"
        : i % 3 === 1
          ? "jade"
          : "coat";
  for (let i = 0; i < 11; i++) {
    const u = i / 10,
      y = 0.24 - 0.51 * u,
      z = 0.107 - 0.289 * u;
    const length = 0.224 + 0.121 * sin(pi * u) + 0.045 * cos(7 * u);
    flume(
      s,
      mane,
      strands(i),
      [
        [0, y, z],
        [0.041 * sin(i), y + 0.111, z - 0.138],
        [0.03 * cos(i), y + 0.117, z - 0.237],
        [0.015 * sin(i), y + 0.235 - 0.126 * u, z - length - 0.08],
      ],
      0.12,
      [0, 1, 0.15],
      "metal",
      16,
    );
    for (const d of sides) {
      const offset = 0.084 + 0.026 * u;
      flume(
        s,
        mane,
        strands(i + 2),
        [
          [d * 0.021, y - 0.043, z],
          [d * offset, y + 0.037, z - 0.14],
          [d * (offset + 0.022), y + 0.105, z - length * 0.765],
          [
            d * (offset + 0.027 * cos(i)),
            y + 0.17 + 0.024 * cos(i),
            z - length - 0.06,
          ],
        ],
        0.061,
        [d, 0.14, 0.21],
        i % 4 === 0 ? "light" : "silk",
        14,
      );
    }
  }
  const tail = s.joint(body, "tail", [0, 0.723, -0.423]);
  for (let i = -5; i <= 5; i++) {
    const a = i / 5,
      x = 0.192 * a;
    flume(
      s,
      tail,
      strands(i + 6),
      [
        [0, 0, 0],
        [0.41 * x, 0.181, -0.141],
        [0.82 * x, 0.124 + 0.04 * cos(i), -0.296],
        [x, -0.114 + 0.062 * a, -0.396],
        [0.81 * x, -0.251 + 0.069 * a - 0.053 * cos(i), -0.521],
        [0.76 * x, -0.221 + 0.081 * a, -0.614 + 0.046 * a * a],
      ],
      0.069,
      [a, 1, -0.42],
      i % 2 ? "silk" : "metal",
      18,
    );
  }
  s.band(
    tail,
    "metal",
    [0, 0.047, -0.063],
    0.078,
    0.079,
    0.033,
    [1, 1, 1],
    [-0.63, 0, 0],
  );
}
function steed(s: Atelier, head: Group, upper: Group, body: Group) {
  const skin: Paint = s.sun ? "porcelain" : "coat";
  s.oval(upper, skin, [0, 0.221, 0.202], [0.219, 0.433, 0.236], [0.465, 0, 0]);
  loft(
    s,
    head,
    skin,
    [
      [-0.225, 0.052, 0.041, 0.041],
      [-0.183, 0.049, 0.107, 0.11],
      [-0.097, 0.034, 0.181, 0.174],
      [0.008, 0.004, 0.192, 0.194],
      [0.101, -0.012, 0.177, 0.178],
      [0.173, -0.038, 0.147, 0.161],
      [0.239, -0.083, 0.133, 0.14],
      [0.334, -0.139, 0.112, 0.111],
      [0.376, -0.148, 0.085, 0.063],
    ],
    true,
  );

  s.oval(head, "boot", [0, -0.17, 0.357], [0.134, 0.095, 0.09]);
  s.hoop(
    head,
    "metal",
    [0, -0.12, 0.295],
    0.145,
    0.017,
    [0.43, 0, 0],
    [0.929, 0.716, 1],
  );
  for (const d of sides) {
    s.oval(
      head,
      "ink",
      [0.071 * d, -0.162, 0.426],
      [0.026, 0.019, 0.011],
      [0, 0.408 * d, 0.192 * d],
    );
    s.oval(
      head,
      skin,
      [d * 0.124, 0.19, -0.052],
      [0.06, 0.129, 0.05],
      [-0.293, 0, -0.244 * d],
    );
    s.oval(
      head,
      "bronze",
      [d * 0.13, 0.205, -0.015],
      [0.027, 0.074, 0.022],
      [-0.293, 0, -0.244 * d],
    );
    s.curl(
      head,
      "bronze",
      [
        [d * 0.12, -0.135, 0.34],
        [d * 0.178, -0.053, 0.132],
        [d * 0.184, 0.001, -0.042],
        [d * 0.133, 0.156, -0.148],
      ],
      0.017,
    );
    s.hoop(head, "metal", [d * 0.188, -0.074, 0.068], 0.048, 0.011, [
      0,
      (d * pi) / 2,
      0,
    ]);
    s.curl(
      upper,
      "bronze",
      [
        [d * 0.185, 0.464, 0.451],
        [d * 0.279, 0.136, 0.265],
        [d * 0.293, 0.043, -0.127],
        [d * 0.162, 0.16, -0.317],
      ],
      0.014,
    );
    if (!s.sun) {
      s.curl(
        head,
        "metal",
        [
          [d * 0.065, 0.116, 0.05],
          [d * 0.159, 0.286, -0.016],
          [d * 0.188, 0.362, -0.142],
          [d * 0.14, 0.393, -0.29],
        ],
        0.042,
        0.001,
      );
      s.curl(
        head,
        "light",
        [
          [d * 0.144, 0.26, -0.009],
          [d * 0.206, 0.31, -0.073],
          [d * 0.257, 0.401, -0.101],
        ],
        0.024,
        0.001,
      );
      s.curl(
        head,
        "jade",
        [
          [d * 0.074, -0.188, 0.41],
          [d * 0.193, -0.182, 0.473],
          [d * 0.325, -0.103, 0.392],
          [d * 0.328, 0.024, 0.234],
        ],
        0.017,
        0.001,
      );
    }
  }
  face(s, head, 0.129, 0.062, 0.161);
  s.gem(head, "metal", [0, 0.122, 0.219], [0.069, 0.109, 0.042], [0.455, 0, 0]);
  s.gem(head, "jade", [0, 0.124, 0.246], [0.033, 0.06, 0.027], [0.455, 0, 0]);
  if (s.sun)
    s.curl(
      head,
      "metal",
      [
        [0, 0.17, 0.129],
        [0, 0.314, 0.183],
        [0, 0.452, 0.214],
      ],
      0.049,
      0.001,
    );
  bridle(s, head);
  horseHair(s, upper, body);
}

function sculptTrunk(s: Atelier, g: Group, hide: Paint) {
  const f = new CatmullRomCurve3(
    [
      [0, 0.063, -0.011],
      [0, -0.046, 0.077],
      [0, -0.16, 0.132],
      [0, -0.3, 0.149],
      [0, -0.439, 0.209],
      [0, -0.488, 0.309],
      [0, -0.421, 0.437],
      [0, -0.328, 0.478],
    ].map((v) => new Vector3(...v)),
  );
  const section = (u: number, t: number, piping = 0): V => {
    const a = tau * u;
    const p = f.getPoint(t),
      tan = f.getTangent(t);
    const r =
      0.118 -
      0.077 * Math.pow(t, 0.73) +
      0.003 * sin(23 * tau * t) +
      piping +
      0.005 * Math.pow(t, 30);
    return [r * sin(a), p.y + r * cos(a) * tan.z, p.z - r * cos(a) * tan.y];
  };
  skin(s, g, hide, 32, 132, section, true);
  // The rings turn with the trunk tangent, and catch the light on the outside of the curl.
  for (let j = 3; j < 22; j++) {
    const t = (j + 0.17) / 23;
    line(s, g, hide, (u) => section(u, t, 0.0009), 0.0024, 0.0024, 28);
  }
  for (const t of [0.247, 0.276, 0.833, 0.85, 0.978]) {
    line(
      s,
      g,
      t === 0.247 || t === 0.833 ? "bronze" : "metal",
      (u) => section(u, t, 0.004),
      0.006,
      0.006,
      30,
    );
  }
  s.oval(g, hide, [0, -0.327, 0.478], [0.048, 0.018, 0.047], [-0.33, 0, 0]);
  for (const d of sides) {
    s.oval(
      g,
      "ink",
      [d * 0.017, -0.314, 0.473],
      [0.012, 0.005, 0.018],
      [-0.33, 0, 0],
    );
    s.curl(
      g,
      "metal",
      [
        [0.043 * d, 0.053, 0.103],
        [0.043 * d, 0.009, 0.139],
        [0, -0.079, 0.196],
      ],
      0.008,
      0.001,
    );
  }
}
function earFan(s: Atelier, g: Group, d: number) {
  const center: V = [0.162 * d, -0.02, 0.065];
  const f = (u: number, v: number, w = 0): V => {
    const a = u * tau,
      q = (1 + 0.056 * sin(a * 5 + 0.53) + 0.024 * sin(a * 10)) * v;
    const x = 0.172 * sin(a) * q,
      y = 0.257 * cos(a) * q;
    return [
      d * (0.162 + 0.945 * x - 0.34 * y),
      -0.02 + 0.352 * x + 0.946 * y,
      0.091 - 0.239 * x - 0.038 * v * v + 0.016 * v * sin(7 * a) + w,
    ];
  };
  skin(s, g, s.sun ? "coat" : "silk", 100, 14, f, true);
  for (const r of [1, 0.947, 0.77])
    line(
      s,
      g,
      r === 1 ? "metal" : r === 0.77 ? "bronze" : "light",
      (t) => f(t, r, 0.004),
      r === 1 ? 0.011 : 0.004,
      undefined,
      85,
    );
  for (let i = 0; i < 13; i++) {
    const a = (i - 0.06) / 13;
    line(
      s,
      g,
      i % 3 ? "light" : "metal",
      (u) => f(a + 0.043 * sin(u * pi), 0.26 + 0.484 * u, 0.004),
      0.006,
      0.001,
      15,
    );
    s.gem(
      g,
      i % 2 ? "jade" : "metal",
      f(a, 0.862, 0.012),
      [0.011, 0.018, 0.012],
      [0, 0, -a * tau * d],
    );
  }
  rosette(s, g, [center[0], center[1], 0.104], 0.063);
}
function headgear(s: Atelier, g: Group) {
  for (const d of sides) {
    for (let j = 0; j < 4; j++) {
      const a = j * 0.14;
      flume(
        s,
        g,
        j % 2 ? "metal" : "coat",
        [
          [0.127 * d, 0.126, 0.209],
          [d * (0.174 + a * 0.09), 0.171 + a * 0.063, 0.138],
          [d * (0.226 + a * 0.123), 0.173 + a * 0.176, 0.083],
          [d * (0.223 + a * 0.141), 0.221 + a * 0.15, -0.038],
        ],
        0.041,
        [d * 0.57, 0.473, 0.7],
        "light",
        12,
      );
    }
    line(
      s,
      g,
      "metal",
      (u) => [
        d * (0.046 + 0.233 * u),
        0.214 - 0.101 * u + 0.036 * sin(pi * u),
        0.188 - 0.126 * u,
      ],
      0.012,
      0.009,
    );
    for (let j = 0; j < 8; j++) {
      const u = (j + 0.5) / 8;
      s.oval(
        g,
        j % 2 ? "light" : "jade",
        [
          d * (0.046 + 0.233 * u),
          0.214 - 0.101 * u + 0.036 * sin(pi * u),
          0.2 - 0.126 * u,
        ],
        [0.013, 0.016, 0.012],
      );
    }
    for (let j = 0; j < 3; j++) {
      const a = 0.58 + j * 0.074;
      s.hoop(
        g,
        j === 2 ? "light" : "bronze",
        [d * (0.178 + 0.008 * j), -0.192 - j * 0.021, 0.214 + 0.027 * j],
        (s.sun ? 0.045 : 0.065) - j * 0.002,
        0.009,
        [a, d * 0.241, 0],
      );
    }
    line(
      s,
      g,
      "metal",
      (u) => [
        d * (0.247 + 0.064 * sin(pi * u)),
        -0.077 - 0.25 * u,
        0.148 - 0.159 * u,
      ],
      0.012,
      0.005,
    );
    pendant(s, g, [d * 0.282, -0.307, 0.009], 0.126);
  }
  for (let j = -1; j <= 1; j++) {
    s.curl(
      g,
      j === 0 ? "jade" : "light",
      [
        [j * 0.093, 0.14, 0.259],
        [j * 0.061, 0.087, 0.295],
        [j * 0.025, 0.016, 0.312],
      ],
      0.008,
      0.002,
    );
  }
  if (s.sun) {
    for (let i = 0; i < 18; i++) {
      let a = (i * tau) / 18;
      s.curl(
        g,
        "metal",
        [
          [0.171 * sin(a), 0.259, 0.171 * cos(a)],
          [0.124 * sin(a), 0.307, 0.128 * cos(a)],
          [0.043 * sin(a), 0.379, 0.043 * cos(a)],
        ],
        0.009,
        0.004,
      );
      s.gem(
        g,
        i % 2 ? "jade" : "light",
        [0.184 * sin(a), 0.257, 0.184 * cos(a)],
        [0.009, 0.017, 0.009],
      );
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      const x = 0.092 * i;
      s.gem(
        g,
        "glow",
        [x, 0.221 - i * i * 0.015, 0.187],
        [0.018, 0.045, 0.019],
        [0, 0, -i * 0.25],
      );
      line(
        s,
        g,
        "light",
        (u) => [
          x + 0.051 * sin(tau * u),
          0.226 - i * i * 0.015 + 0.106 * cos(tau * u),
          0.153,
        ],
        0.005,
        0.005,
        23,
      );
    }
  }
}
function lotusShrine(s: Atelier, g: Group) {
  // Two overlapping rows of folded lotus petals, with an enamel ridge on each blade.
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 12; i++) {
      const a = ((i + row * 0.5) * tau) / 12,
        r = sin(a),
        z = cos(a),
        l = 0.206 - 0.088 * row;
      flume(
        s,
        g,
        row ? "metal" : s.sun ? "coat" : "silk",
        [
          [r * 0.038, 0.029, z * 0.038],
          [r * l * 0.624, 0.039, z * l * 0.624],
          [r * l, 0.103 + row * 0.046, z * l],
          [r * l * 1.078, 0.146 + row * 0.065, z * l * 1.078],
        ],
        0.068 - 0.017 * row,
        [r, 0.041, z],
        row ? "light" : "metal",
        14,
      );
    }
  s.oval(g, "fire", [0, 0.202, 0], [0.072, 0.082, 0.072]);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    s.gem(
      g,
      i % 2 ? "jade" : "light",
      [0.216 * sin(a), 0.006, 0.216 * cos(a)],
      [0.018, 0.028, 0.011],
      [0, a, 0],
    );
    const u = ((i + 0.5) * tau) / 24;
    s.oval(
      g,
      i % 3 ? "metal" : "glow",
      [0.215 * sin(u), 0.163 + 0.215 * cos(u), -0.035],
      [0.011, 0.011, 0.011],
    );
  }
  for (const r of [0.207, 0.223]) {
    s.hoop(g, "metal", [0, 0.163, -0.035], r, 0.007);
  }
  for (const d of sides) {
    for (let j = 0; j < 4; j++) {
      const a = 0.187 + j * 0.351;
      flume(
        s,
        g,
        j % 2 ? "light" : "metal",
        [
          [d * 0.221 * sin(a), 0.163 + 0.221 * cos(a), -0.033],
          [d * 0.242 * sin(a + 0.071), 0.163 + 0.246 * cos(a + 0.071), -0.037],
          [d * 0.267 * sin(a - 0.012), 0.163 + 0.27 * cos(a - 0.012), -0.028],
        ],
        0.024,
        [0, 0, 1],
        "metal",
        9,
      );
    }
  }
}
function elephant(s: Atelier, head: Group) {
  const hide: Paint = s.sun ? "porcelain" : "ink";
  s.oval(head, hide, [0, 0, 0], [0.308, 0.298, 0.285]);
  for (const d of sides) {
    const ear = s.joint(head, "ear" + d, [d * 0.184, 0.057, -0.036]);
    s.oval(
      ear,
      hide,
      [d * 0.166, -0.025, 0],
      [0.196, 0.291, 0.077],
      [0, 0.237 * d, 0.401 * d],
    );
    earFan(s, ear, d);
    const hook = s.sun ? 0.226 : 0.342;
    s.curl(
      head,
      "white",
      [
        [0.151 * d, -0.117, 0.163],
        [0.211 * d, -0.302, 0.337],
        [hook * d, -0.278, 0.516],
        [0.289 * d, -0.129, 0.601],
        [0.268 * d, -0.054, 0.629],
      ],
      s.sun ? 0.049 : 0.069,
      0.003,
    );
    s.oval(head, "bronze", [d * 0.161, -0.138, 0.196], [0.079, 0.062, 0.071]);
    s.hoop(head, "metal", [d * 0.359, -0.255, -0.013], 0.046, 0.013);
    s.gem(head, "jade", [d * 0.36, -0.334, -0.013], [0.031, 0.057, 0.031]);
  }
  const trunk = s.joint(head, "trunk", [0, -0.056, 0.196]);
  sculptTrunk(s, trunk, hide);
  headgear(s, head);
  face(s, head, 0.158, 0.005, 0.236);
  s.panel(
    head,
    "metal",
    [0, 0.115, 0.244],
    [
      [0, 0.135],
      [-0.144, 0.064],
      [0, -0.193],
      [0.144, 0.064],
    ],
    0.009,
    [-0.496, 0, 0],
  );
  s.gem(head, "coat", [0, 0.105, 0.264], [0.096, 0.126, 0.044], [0.28, 0, 0]);
  s.gem(head, "fire", [0, 0.086, 0.303], [0.035, 0.064, 0.014], [0.28, 0, 0]);
  if (!s.sun) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.092;
      s.gem(
        head,
        "metal",
        [x, 0.225 - i * i * 0.015, 0.093],
        [0.089, 0.191 - i * i * 0.016, 0.073],
        [0, 0, -0.25 * i],
      );
      s.gem(
        head,
        "jade",
        [x, 0.219 - i * i * 0.015, 0.148],
        [0.049, 0.111 - i * i * 0.009, 0.048],
        [0, 0, -0.25 * i],
      );
    }
  } else {
    s.band(head, "metal", [0, 0.254, 0.009], 0.189, 0.164, 0.045);
    s.oval(head, "coat", [0, 0.282, 0.016], [0.148, 0.098, 0.152]);
    s.gem(head, "light", [0, 0.387, 0.017], [0.064, 0.106, 0.062]);
  }
}

export function beast(s: Atelier, body: Group, kind: string) {
  const horse = kind === "N";
  const hide: Paint = s.sun ? "porcelain" : horse ? "coat" : "ink";
  const upper = s.joint(body, "upper", [0, horse ? 0.757 : 0.683, 0]);
  const head = s.joint(
    upper,
    "head",
    horse ? [0, 0.512, 0.321] : [0, 0.299, 0.417],
  );
  const w = horse ? 0.225 : 0.314;
  s.oval(upper, hide, [0, 0, 0], [w + 0.046, horse ? 0.269 : 0.358, 0.52]);
  s.oval(upper, hide, [0, 0.031, -0.263], [w + 0.044, 0.261, 0.315]);
  legs(s, body, horse, hide);
  brocade(s, upper, horse);
  necklace(s, upper, horse);
  if (horse) steed(s, head, upper, body);
  else {
    elephant(s, head);
    const shrine = s.joint(upper, "shrine", [0, 0.412, -0.184]);
    s.band(shrine, "metal", [0, 0, 0], 0.217, 0.2, 0.068);
    lotusShrine(s, shrine);
  }
}
