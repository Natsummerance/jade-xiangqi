import { Atelier, pi, sides, type Paint, type V } from "./atelier";
import type { Group } from "three";

/** Inlaid eye, raised cheek and overhanging brow on a guardian mask. */
function eyes(s: Atelier, g: Group, x: number, y: number, z: number) {
  for (const d of sides) {
    const r: V = [0, 0.431 * d, 0.323 * d];
    s.oval(g, "ink", [x * d, y, z], [0.082, 0.051, 0.022], r);
    s.oval(g, "fire", [x * d, y, z + 0.009], [0.053, 0.029, 0.021], r);
    s.oval(g, "dark", [x * d, y, z + 0.03], [0.009, 0.024, 0.005], r);
    s.curl(
      g,
      "metal",
      [
        [d * (x - 0.067), y + 0.028, z + 0.03],
        [x * d, y + 0.067, z + 0.025],
        [d * (x + 0.068), y + 0.094, z - 0.015],
        [d * (x + 0.11), y + 0.148, z - 0.042],
      ],
      0.023,
      0.003,
    );
    s.gem(g, "bronze", [x * d, y - 0.061, z], [0.047, 0.018, 0.018], r);
  }
}
function steed(s: Atelier, head: Group, upper: Group, body: Group) {
  const skin: Paint = s.sun ? "porcelain" : "coat";
  s.oval(upper, skin, [0, 0.221, 0.202], [0.219, 0.433, 0.236], [0.465, 0, 0]);
  s.oval(head, skin, [0, 0, 0.023], [0.186, 0.204, 0.273], [0.28, 0, 0]);
  s.oval(head, skin, [0, -0.1, 0.21], [0.135, 0.144, 0.23], [0.512, 0, 0]);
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
  eyes(s, head, 0.129, 0.062, 0.161);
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
  const mane = s.joint(upper, "mane", [0, 0.431, 0.18]);
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      y = 0.316 - 0.6 * t,
      z = 0.091 - 0.41 * t;
    s.curl(
      mane,
      i % 3 === 1 ? "silk" : s.sun ? "coat" : "jade",
      [
        [0, y, z],
        [0, y + 0.086, z - 0.14],
        [0.043 * Math.sin(i), y + 0.149, z - 0.265],
        [0.059 * Math.cos(i), y + 0.22, z - 0.364],
      ],
      0.098,
      0.002,
      [0.95, 0.84, 1],
    );
  }
  const tail = s.joint(body, "tail", [0, 0.723, -0.423]);
  for (let i = -2; i <= 2; i++) {
    s.curl(
      tail,
      i % 2 ? "silk" : s.sun ? "coat" : "jade",
      [
        [0, 0, 0],
        [i * 0.04, 0.136, -0.14],
        [i * 0.081, 0.036, -0.3],
        [i * 0.1, -0.273, -0.392],
        [i * 0.081, -0.366 + i * 0.052, -0.548],
      ],
      0.055,
      0.003,
    );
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
    s.oval(
      ear,
      "silk",
      [d * 0.178, -0.029, 0.053],
      [0.14, 0.226, 0.032],
      [0, 0.237 * d, 0.401 * d],
    );
    for (let i = 0; i < 4; i++) {
      s.curl(
        ear,
        "metal",
        [
          [d * 0.046, 0.023, 0.12],
          [d * (0.138 + i * 0.026), 0.039 - i * 0.054, 0.092],
          [d * (0.286 - i * 0.032), 0.119 - i * 0.09, 0.021],
        ],
        0.012,
        0.002,
      );
    }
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
  s.curl(
    trunk,
    hide,
    [
      [0, 0.041, -0.01],
      [0, -0.161, 0.132],
      [0, -0.357, 0.161],
      [0, -0.493, 0.298],
      [0, -0.421, 0.444],
      [0, -0.328, 0.475],
    ],
    0.116,
    0.043,
  );
  for (let i = 0; i < 4; i++)
    s.hoop(
      trunk,
      i === 2 ? "metal" : "bronze",
      [0, -0.17 - i * 0.047, 0.132 + 0.011 * i],
      0.087 - i * 0.005,
      0.009,
      [1.32, 0, 0],
    );
  s.oval(trunk, "bronze", [0, -0.328, 0.475], [0.047, 0.029, 0.047]);
  eyes(s, head, 0.158, 0.005, 0.236);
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
  for (const d of sides) {
    for (const f of sides) {
      const limb = s.joint(body, (f === 1 ? "front" : "hind") + d, [
        d * w * 0.675,
        0.532,
        0.298 * f,
      ]);
      const dx = horse ? 0.073 : 0.118;
      s.band(limb, hide, [0, -0.173, 0], dx * 0.75, dx * 1.22, 0.452);
      s.oval(limb, hide, [0, -0.009, 0], [dx * 1.28, 0.207, dx * 1.46]);
      s.band(limb, "metal", [0, -0.392, 0], dx * 0.948, dx * 0.945, 0.069);
      s.band(
        limb,
        "boot",
        [0, -0.476, 0.014],
        dx * 1.172,
        dx * 0.83,
        0.109,
        [1, 1, 1.25],
      );
      s.band(
        limb,
        "bronze",
        [0, -0.506, 0.013],
        dx * 1.19,
        dx * 1.167,
        0.025,
        [1, 1, 1.26],
      );
    }
    s.panel(
      upper,
      "bronze",
      [d * (w + 0.052), 0.048, -0.131],
      [
        [-0.226, 0.134],
        [0.208, 0.15],
        [0.19, -0.159],
        [0, -0.296],
        [-0.215, -0.138],
      ],
      0.021,
      [0, (d * pi) / 2, 0],
    );
    s.panel(
      upper,
      "coat",
      [d * (w + 0.072), 0.048, -0.131],
      [
        [-0.201, 0.122],
        [0.184, 0.12],
        [0.16, -0.14],
        [0, -0.252],
        [-0.194, -0.12],
      ],
      0.01,
      [0, (d * pi) / 2, 0],
    );
    s.hoop(upper, "metal", [d * (w + 0.084), 0.02, -0.131], 0.089, 0.012, [
      0,
      (d * pi) / 2,
      0,
    ]);
    s.gem(upper, "jade", [d * (w + 0.09), 0.02, -0.131], [0.042, 0.069, 0.052]);
    s.gem(
      upper,
      "metal",
      [d * (w + 0.07), -0.277, -0.131],
      [0.027, 0.058, 0.032],
    );
  }
  s.oval(
    upper,
    "shade",
    [0, horse ? 0.221 : 0.306, -0.164],
    [w + 0.038, 0.127, 0.236],
  );
  if (horse) steed(s, head, upper, body);
  else {
    elephant(s, head);
    const shrine = s.joint(upper, "shrine", [0, 0.412, -0.184]);
    s.band(shrine, "metal", [0, 0, 0], 0.217, 0.2, 0.068);
    for (let i = 0; i < 8; i++) {
      const a = (pi * i) / 4;
      s.oval(
        shrine,
        s.sun ? "silk" : "jade",
        [0.132 * Math.sin(a), 0.06, 0.132 * Math.cos(a)],
        [0.082, 0.053, 0.106],
        [0, a, 0],
      );
    }
    s.oval(shrine, "fire", [0, 0.125, 0], [0.097, 0.102, 0.097]);
    s.hoop(shrine, "metal", [0, 0.134, 0], 0.191, 0.013);
    s.hoop(shrine, "light", [0, 0.134, 0], 0.207, 0.007);
  }
}
