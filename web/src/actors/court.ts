import { Atelier, pi, sides, type V, type Paint } from "./atelier";
import type { Group } from "three";

function face(s: Atelier, g: Group, mask: boolean, old: boolean) {
  const brow: Paint = mask ? "metal" : "ink";
  s.oval(g, "hair", [0, 0.04, -0.045], [0.239, 0.262, 0.221]);
  s.oval(g, mask ? "ink" : "porcelain", [0, 0, 0.008], [0.222, 0.237, 0.215]);
  s.gem(
    g,
    mask ? "light" : "bronze",
    [0, -0.048, 0.221],
    [0.024, 0.044, 0.019],
  );
  s.curl(
    g,
    mask ? "silk" : "shade",
    [
      [-0.053, -0.112, 0.194],
      [0, -0.12, 0.203],
      [0.053, -0.112, 0.194],
    ],
    0.008,
  );
  for (const d of sides) {
    s.oval(
      g,
      brow,
      [0.102 * d, 0.069, 0.209],
      [0.097, 0.024, 0.022],
      [0, 0.28 * d, 0.28 * d],
    );
    s.oval(
      g,
      "dark",
      [d * 0.092, 0.018, 0.214],
      [0.066, 0.033, 0.015],
      [0, 0.29 * d, 0.16 * d],
    );
    s.oval(
      g,
      mask ? "fire" : "white",
      [d * 0.091, 0.017, 0.222],
      [0.051, 0.019, 0.014],
      [0, 0.29 * d, 0.16 * d],
    );
    if (!mask)
      s.oval(g, "ink", [d * 0.083, 0.017, 0.235], [0.018, 0.022, 0.01]);
    s.curl(
      g,
      mask ? "bronze" : "hair",
      [
        [d * 0.184, 0.115, 0.122],
        [d * 0.216, -0.021, 0.105],
        [d * 0.195, -0.215, 0.112],
        [d * 0.252, -0.29, 0.15],
      ],
      0.042,
      0.002,
    );
    s.hoop(g, "metal", [d * 0.227, -0.07, 0.02], 0.035, 0.009);
    s.gem(g, "jade", [0.226 * d, -0.138, 0.037], [0.025, 0.054, 0.025]);
    if (old) {
      s.curl(
        g,
        "hair",
        [
          [0, -0.091, 0.213],
          [0.067 * d, -0.089, 0.219],
          [0.141 * d, -0.133, 0.197],
          [0.189 * d, -0.098, 0.181],
        ],
        0.028,
        0.005,
      );
      s.curl(
        g,
        "hair",
        [
          [d * 0.094, -0.153, 0.148],
          [d * 0.086, -0.264, 0.219],
          [d * 0.057, -0.394, 0.225],
          [d * 0.083, -0.485, 0.205],
        ],
        0.065,
        0.002,
      );
    }
  }
  if (old) {
    s.curl(
      g,
      "hair",
      [
        [0, -0.176, 0.159],
        [0, -0.276, 0.214],
        [0, -0.412, 0.252],
        [0, -0.52, 0.211],
      ],
      0.083,
      0.003,
    );
    s.band(g, "metal", [0, -0.335, 0.23], 0.097, 0.112, 0.032, [1, 1, 0.53]);
  }
}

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
    s.oval(head, "coat", [-0.183, 0.196, 0.056], [0.085, 0.08, 0.075]);
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.32;
      const fan = s.joint(right, "fan" + i, [0, -0.37, 0.24]);
      fan.rotation.z = a;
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
    s.curl(
      left,
      "silk",
      [
        [0, -0.36, 0.11],
        [-0.15, -0.55, 0.073],
        [-0.087, -0.715, -0.068],
        [-0.18, -0.84, -0.15],
      ],
      0.045,
      0.001,
      [1.5, 1, 0.4],
    );
  } else {
    s.band(head, "ink", [0, 0.24, -0.03], 0.336, 0.102, 0.24, [1, 1, 1]);
    s.band(head, "metal", [0, 0.122, -0.03], 0.346, 0.335, 0.033);
    s.band(head, "shade", [0, 0.358, -0.03], 0.101, 0.035, 0.106);
    s.oval(head, "jade", [0, 0.432, -0.03], [0.048, 0.048, 0.048]);
    const astrolabe = s.joint(left, "astrolabe", [0, -0.34, 0.297]);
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
    for (let i = 0; i < 11; i++) {
      const a = (i * 2 * pi) / 11;
      s.oval(
        right,
        i % 2 ? "jade" : "metal",
        [0.081 * Math.sin(a), -0.461 + 0.146 * Math.cos(a), 0.172],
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
    s.oval(head, "coat", [0, 0.164, -0.016], [0.269, 0.198, 0.251]);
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
    // A festival drum and a pair of felt-tipped beaters.
    const drum = s.joint(upper, "drum", [0, -0.01, 0.305]);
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
    s.hoop(drum, "coat", [0, 0, 0.115], 0.096, 0.012);
    s.gem(drum, "coat", [0, 0, 0.119], [0.068, 0.068, 0.012]);
    arms.forEach((arm, i) => {
      const d = i * 2 - 1;
      s.curl(
        arm,
        "bronze",
        [
          [d * 0.04, -0.434, 0.105],
          [0, -0.351, 0.168],
          [-d * 0.107, -0.164, 0.367],
        ],
        0.018,
      );
      s.oval(arm, "silk", [-d * 0.112, -0.159, 0.387], [0.055, 0.054, 0.055]);
    });
  } else {
    for (const d of sides) {
      s.panel(
        head,
        "porcelain",
        [d * 0.147, 0.143, 0.015],
        [
          [-0.095, 0],
          [d * 0.131, 0.268],
          [0.088, -0.021],
        ],
        0.076,
        [0.11, 0, -d * 0.06],
      );
      s.gem(
        head,
        "shade",
        [0.189 * d, 0.23, 0.078],
        [0.046, 0.122, 0.031],
        [0, 0, -0.5 * d],
      );
      s.panel(
        head,
        "white",
        [0, 0, 0.179],
        [
          [0, 0.095],
          [0.218 * d, 0.145],
          [0.199 * d, -0.045],
          [0, -0.203],
          [0.065 * d, -0.029],
        ],
        0.04,
        [0, d * 0.34, 0],
      );
      s.curl(
        head,
        "silk",
        [
          [0.029 * d, 0.061, 0.229],
          [0.109 * d, 0.106, 0.214],
          [0.184 * d, 0.138, 0.187],
        ],
        0.012,
        0.002,
      );
      s.gem(
        head,
        "fire",
        [0.1 * d, 0.012, 0.237],
        [0.069, 0.022, 0.009],
        [0, 0.24 * d, 0.285 * d],
      );
    }
    s.gem(head, "dark", [0, -0.106, 0.255], [0.046, 0.026, 0.017]);
    for (let i = -2; i <= 2; i++) {
      const tail = s.joint(body, "tail" + i, [0, 0.41, -0.154]);
      const k = i / 2;
      s.curl(
        tail,
        i % 2 ? "silk" : "porcelain",
        [
          [0, 0, 0],
          [0.31 * k, 0.049, -0.27],
          [0.493 * k, 0.375, -0.315],
          [0.443 * k, 0.669 - 0.105 * k * k, -0.288],
        ],
        0.067,
        0.091,
      );
      s.curl(
        tail,
        "white",
        [
          [0.443 * k, 0.645 - 0.105 * k * k, -0.288],
          [0.512 * k, 0.838 - 0.123 * k * k, -0.391],
          [0.594 * k, 0.946 - 0.09 * k * k, -0.328],
        ],
        0.093,
        0.002,
      );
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
    aide = kind === "A",
    common = !king && !aide;
  const upper = s.joint(body, "upper", [0, 0.66, 0]);
  const head = s.joint(upper, "head", [0, 0.61, 0.022]);
  const cape = s.joint(upper, "cape", [0, 0.401, -0.088]);
  if (!common || s.sun)
    s.mantle(
      cape,
      king ? "shade" : "coat",
      0,
      aide ? 0.465 : 0.398,
      0.879,
      0.362,
    );
  if (king || aide) {
    const halo = s.joint(upper, "halo", [0, 0.562, -0.262]);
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
  const arms: Group[] = [];
  s.band(upper, "coat", [0, 0.199, 0], 0.193, 0.267, 0.398, [1, 1, 0.733]);
  s.band(upper, "shade", [0, 0.405, 0], 0.194, 0.134, 0.125, [1, 1, 0.765]);
  s.band(upper, "metal", [0, -0.008, 0], 0.216, 0.214, 0.09, [1, 1, 0.799]);
  s.gem(upper, "jade", [0, -0.008, 0.181], [0.077, 0.063, 0.021]);
  s.band(
    body,
    common ? "shade" : "coat",
    [0, 0.382, 0],
    common ? 0.26 : 0.346,
    0.19,
    0.518,
    [1, 1, 0.78],
  );
  s.band(
    body,
    "metal",
    [0, 0.14, 0],
    common ? 0.268 : 0.348,
    common ? 0.26 : 0.339,
    0.03,
    [1, 1, 0.78],
  );
  for (const d of sides) {
    const leg = s.joint(body, "leg" + d, [d * 0.126, 0.374, 0]);
    s.band(leg, "boot", [0, -0.163, 0], 0.082, 0.093, 0.301);
    s.oval(leg, "ink", [0, -0.309, 0.031], [0.102, 0.064, 0.149]);
    s.oval(leg, "bronze", [0, -0.343, 0.038], [0.104, 0.031, 0.147]);
    s.curl(
      upper,
      "light",
      [
        [0.158 * d, 0.415, 0.133],
        [0.108 * d, 0.32, 0.18],
        [-0.074 * d, 0.102, 0.164],
      ],
      0.022,
      0.013,
    );
    s.curl(
      body,
      "bronze",
      [
        [0.069 * d, 0.639, 0.151],
        [0.103 * d, 0.363, 0.211],
        [0.164 * d, 0.14, common ? 0.165 : 0.237],
      ],
      0.012,
    );
    const arm = s.joint(upper, "arm" + d, [d * 0.269, 0.333, 0]);
    arms.push(arm);
    s.oval(
      arm,
      "coat",
      [d * 0.041, -0.163, 0.068],
      [0.119, 0.221, 0.115],
      [-0.434, 0, d * 0.161],
    );
    s.band(
      arm,
      "metal",
      [0.061 * d, -0.263, 0.132],
      aide ? 0.154 : 0.113,
      0.104,
      0.097,
      [1, 1, 1],
      [-0.523, 0, -d * 0.177],
    );
    s.oval(arm, "porcelain", [0.037 * d, -0.346, 0.185], [0.068, 0.084, 0.071]);
    if (aide) {
      s.band(
        arm,
        "silk",
        [d * 0.064, -0.344, 0.12],
        0.167,
        0.132,
        0.153,
        [0.88, 1, 1],
        [-0.523, 0, -d * 0.177],
      );
    } else {
      for (let k = 0; k < 3; k++) {
        s.oval(
          arm,
          k === 1 ? "metal" : "bronze",
          [d * (0.059 - k * 0.014), -0.084 + k * 0.052, 0],
          [0.157, 0.07, 0.183],
          [0, 0, 0.253 * d],
        );
      }
      s.gem(arm, "light", [d * 0.053, 0.004, 0.177], [0.047, 0.068, 0.02]);
    }
  }
  if (!aide) {
    const badge: V = [0, 0.206, 0.182];
    s.hoop(upper, "metal", badge, 0.087, 0.017);
    s.gem(upper, "jade", badge, [0.066, 0.077, 0.044]);
  }
  face(s, head, !s.sun && !aide, king);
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
    s.gem(decree, "light", [0, 0.073, 0.04], [0.028, 0.057, 0.022]);
  } else if (aide) scholar(s, head, arms[1], arms[0]);
  else footman(s, head, upper, arms, body);
}
