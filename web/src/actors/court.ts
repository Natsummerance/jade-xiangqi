import { Atelier, pi, sides } from "./atelier";
import type { Group } from "three";

import {
  dress,
  diadem,
  mandorla,
  jadeSeal,
  fanSilk,
  silkStream,
  zodiac,
  drumArt,
  foxTail,
  foxEar,
  sunChime,
} from "./costume";
import { portrait3d } from "./life";
import { portrait } from "./portrait";
function crown(s: Atelier, head: Group) {
  if (s.sun) {
    // Mianguan, with seven bead curtains which move with the sovereign's gaze.
    s.band(head, "ink", [0, 0.212, -0.03], 0.22, 0.175, 0.175, [1, 1, 0.84]);
    s.band(head, "metal", [0, 0.143, -0.02], 0.24, 0.23, 0.046, [1, 1, 0.9]);
    s.block(
      head,
      "bronze",
      [0, 0.31, -0.007],
      [0.56, 0.058, 0.505],
      [-0.055, 0, 0],
    );
    s.block(
      head,
      "ink",
      [0, 0.345, -0.009],
      [0.53, 0.026, 0.48],
      [-0.055, 0, 0],
    );
    s.gem(head, "jade", [0, 0.383, 0], [0.093, 0.055, 0.133]);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.079;
      s.curl(
        head,
        "metal",
        [
          [x, 0.34, 0.252],
          [x, 0.241, 0.258],
          [x, 0.138 - 0.013 * Math.abs(i), 0.26],
        ],
        0.005,
      );
      for (let j = 0; j < 4; j++)
        s.oval(
          head,
          j % 2 ? "light" : "silk",
          [x, 0.292 - 0.05 * j - 0.008 * Math.abs(i), 0.26],
          [0.018, 0.021, 0.017],
        );
    }
    for (const d of sides) {
      s.curl(
        head,
        "metal",
        [
          [0.13 * d, 0.163, 0.16],
          [0.235 * d, 0.18, 0.102],
          [0.31 * d, 0.233, 0.048],
          [0.355 * d, 0.229, 0.004],
        ],
        0.045,
        0.003,
      );
      s.gem(head, "coat", [0.135 * d, 0.185, 0.174], [0.042, 0.058, 0.022]);
    }
  } else {
    s.band(head, "shade", [0, 0.151, -0.026], 0.246, 0.19, 0.133, [1, 1, 0.91]);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.087;
      s.gem(
        head,
        "metal",
        [x, 0.217 - Math.abs(x) * 0.42, 0.2 - i * i * 0.014],
        [0.065, 0.15, 0.049],
        [0.12, 0.26 * i, -i * 0.21],
      );
      s.gem(
        head,
        "jade",
        [x, 0.192 - Math.abs(x) * 0.42, 0.237 - i * i * 0.014],
        [0.037, 0.089, 0.019],
        [0.12, 0.26 * i, -i * 0.21],
      );
    }
    for (const d of sides) {
      s.curl(
        head,
        "bronze",
        [
          [0.107 * d, 0.16, 0.002],
          [0.298 * d, 0.268, -0.028],
          [0.322 * d, 0.413, -0.079],
          [0.294 * d, 0.553, 0.008],
        ],
        0.083,
        0.003,
      );
      s.curl(
        head,
        "metal",
        [
          [0.205 * d, 0.22, 0.023],
          [0.333 * d, 0.301, 0.012],
          [0.438 * d, 0.42, -0.052],
        ],
        0.039,
        0.002,
      );
      s.curl(
        head,
        "jade",
        [
          [0.188 * d, 0.23, -0.01],
          [0.251 * d, 0.368, -0.051],
          [0.204 * d, 0.477, -0.039],
        ],
        0.029,
        0.001,
      );
    }
  }
}

function scholar(s: Atelier, head: Group, right: Group, left: Group) {
  if (s.sun) {
    s.oval(head, "ink", [0, 0.246, -0.079], [0.143, 0.135, 0.13]);
    s.band(head, "metal", [0, 0.326, -0.076], 0.108, 0.094, 0.028);
    s.curl(
      head,
      "light",
      [
        [-0.247, 0.285, -0.058],
        [0, 0.296, -0.044],
        [0.244, 0.307, -0.039],
      ],
      0.012,
    );
    s.gem(head, "jade", [0.23, 0.304, -0.039], [0.037, 0.037, 0.037]);

    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.32;
      const fan = s.joint(right, "fan" + i, [0, -0.37, 0.24]);
      fan.rotation.z = a;
      fanSilk(s, fan, i);
      s.panel(
        fan,
        i % 2 ? "porcelain" : "white",
        [0, 0, 0.002 * i],
        [
          [0, 0],
          [-0.055, 0.293],
          [0, 0.36],
          [0.053, 0.293],
        ],
        0.01,
      );
      s.gem(fan, "coat", [0, 0.256, 0.018 + 0.002 * i], [0.024, 0.055, 0.014]);
      s.block(
        fan,
        "bronze",
        [0.011, 0.104, 0.038],
        [0.009, 0.279, 0.014],
        [0, 0, -0.14],
      );
    }
    s.gem(right, "jade", [0, -0.372, 0.301], [0.043, 0.043, 0.032]);
    silkStream(s, left);
  } else {
    s.band(head, "ink", [0, 0.24, -0.03], 0.336, 0.102, 0.24, [1, 1, 1]);
    s.band(head, "metal", [0, 0.122, -0.03], 0.346, 0.335, 0.033);
    s.band(head, "shade", [0, 0.358, -0.03], 0.101, 0.035, 0.106);
    s.oval(head, "jade", [0, 0.432, -0.03], [0.048, 0.048, 0.048]);
    const astrolabe = s.joint(left, "astrolabe", [0, -0.34, 0.297]);
    zodiac(s, astrolabe);
    s.hoop(astrolabe, "metal", [0, 0, 0], 0.174, 0.015);
    s.hoop(astrolabe, "jade", [0, 0, 0], 0.141, 0.008);
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4;
      s.gem(
        astrolabe,
        "light",
        [0.157 * Math.sin(a), 0.157 * Math.cos(a), 0.006],
        [0.017, 0.041, 0.022],
        [0, 0, -a],
      );
    }
    s.oval(astrolabe, "glow", [0, 0, 0], [0.066, 0.066, 0.066]);
    const rosary = (a: number): [number, number, number] => [
      0.081 * Math.sin(a),
      -0.461 + 0.146 * Math.cos(a),
      0.172 + 0.076 * Math.pow((1 + Math.cos(a)) * 0.5, 4),
    ];
    s.curl(
      right,
      "bronze",
      Array.from({ length: 23 }, (_, i) => rosary((i * pi) / 11)),
      0.004,
      0.004,
      undefined,
      32,
    );
    for (let i = 0; i < 11; i++) {
      s.oval(
        right,
        i % 2 ? "jade" : "metal",
        rosary((i * 2 * pi) / 11),
        [0.027, 0.028, 0.026],
      );
    }
  }
}

function footman(
  s: Atelier,
  head: Group,
  upper: Group,
  arms: Group[],
  body: Group,
) {
  if (s.sun) {
    s.oval(head, "coat", [0, 0.188, -0.016], [0.269, 0.198, 0.251]);
    s.band(
      head,
      "metal",
      [0, 0.124, -0.017],
      0.275,
      0.265,
      0.036,
      [1, 1, 0.962],
    );
    s.band(head, "bronze", [0, 0.339, -0.025], 0.082, 0.044, 0.112);
    s.gem(head, "light", [0, 0.144, 0.236], [0.068, 0.08, 0.026]);
    s.gem(head, "coat", [0, 0.152, 0.257], [0.039, 0.052, 0.018]);
    for (let i = -2; i <= 2; i++)
      s.curl(
        head,
        i % 2 ? "silk" : "coat",
        [
          [0, 0.39, -0.025],
          [i * 0.029, 0.512, -0.087],
          [i * 0.045, 0.493, -0.25],
          [i * 0.05, 0.293 - i * i * 0.025, -0.395],
        ],
        0.046,
        0.005,
      );
    // A ceremonial sun drum with matching, hand-carried solar chimes.
    const pulse = s.joint(upper, "drum", [0, 0.028, 0.296]);
    const drum = s.joint(pulse, "drumShell");
    drum.scale.setScalar(0.892);
    s.band(
      drum,
      "coat",
      [0, 0, 0],
      0.244,
      0.244,
      0.196,
      [1, 1, 1],
      [pi / 2, 0, 0],
    );
    s.band(
      drum,
      "porcelain",
      [0, 0, 0.102],
      0.212,
      0.212,
      0.015,
      [1, 1, 1],
      [pi / 2, 0, 0],
    );
    for (const d of sides)
      s.hoop(drum, "metal", [0, 0, d * 0.093], 0.23, 0.021);
    for (let i = 0; i < 12; i++)
      s.oval(
        drum,
        "bronze",
        [0.184 * Math.cos((i * pi) / 6), 0.184 * Math.sin((i * pi) / 6), 0.11],
        [0.014, 0.014, 0.014],
      );
    drumArt(s, drum);
    s.hoop(drum, "coat", [0, 0, 0.115], 0.096, 0.012);
    s.gem(drum, "coat", [0, 0, 0.119], [0.068, 0.068, 0.012]);
    arms.forEach((arm, i) => sunChime(s, arm, i * 2 - 1));
  } else {
    for (const d of sides) foxEar(s, head, d);
    for (let i = -2; i <= 2; i++) {
      const tail = s.joint(body, "tail" + i, [0, 0.41, -0.154]);
      foxTail(s, tail, i);
    }
    s.oval(arms[0], "glow", [-0.046, -0.253, 0.249], [0.079, 0.092, 0.079]);
    s.hoop(
      arms[0],
      "metal",
      [-0.046, -0.253, 0.249],
      0.109,
      0.009,
      [0.42, 0, 0],
    );
  }
}

export function court(s: Atelier, body: Group, kind: string) {
  const king = kind === "K",
    aide = kind === "A";
  const upper = s.joint(body, "upper", [0, 0.66, 0]);
  const head = s.joint(upper, "head", [0, 0.61, 0.022]);
  const cape = s.joint(upper, "cape", [0, 0.401, -0.088]);
  if (king || aide) {
    const halo = s.joint(upper, "halo", [0, 0.562, -0.262]);
    mandorla(s, halo, king);
    s.hoop(halo, "metal", [0, 0, 0], 0.402, 0.015);
    s.hoop(halo, s.sun ? "light" : "glow", [0, 0, 0], 0.429, 0.007);
    for (let j = 0; j < 16; j++) {
      const a = (j * pi) / 8;
      s.gem(
        halo,
        j % 2 ? "jade" : "metal",
        [0.411 * Math.sin(a), 0.411 * Math.cos(a), 0],
        [0.018, j % 2 ? 0.033 : 0.081, 0.019],
        [0, 0, -a],
      );
    }
  }
  const arms = dress(s, body, upper, cape, kind);
  if (!portrait3d(s, head, kind)) portrait(s, head, kind);
  diadem(s, head, kind);
  if (king) {
    crown(s, head);
    const decree = s.joint(arms[1], "decree", [0, -0.315, 0.22]);
    s.block(
      decree,
      "jade",
      [0, 0.064, 0],
      [0.098, 0.26, 0.051],
      [-0.245, 0, 0.24],
    );
    jadeSeal(s, decree);
    s.gem(decree, "light", [0, 0.073, 0.04], [0.028, 0.057, 0.022]);
  } else if (aide) scholar(s, head, arms[1], arms[0]);
  else footman(s, head, upper, arms, body);
}
