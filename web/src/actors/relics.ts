import { Atelier, pi, sides } from "./atelier";
import type { Group } from "three";

function guardian(s: Atelier, g: Group) {
  // A temple-lion mask with scalloped mane, or a jade tortoise with a tiered pavilion.
  const lion = s.sun;
  s.oval(g, lion ? "coat" : "silk", [0, 0, 0], [0.304, 0.283, 0.243]);
  for (const d of sides) {
    if (lion) {
      s.oval(
        g,
        "bronze",
        [0.235 * d, 0.177, 0.014],
        [0.114, 0.121, 0.071],
        [0, 0, -d * 0.446],
      );
      s.oval(g, "silk", [0.242 * d, 0.189, 0.063], [0.071, 0.079, 0.04]);
    } else {
      s.curl(
        g,
        "bronze",
        [
          [0.124 * d, 0.101, 0.017],
          [0.294 * d, 0.201, -0.007],
          [0.289 * d, 0.299, -0.091],
        ],
        0.069,
        0.003,
      );
      s.curl(
        g,
        "jade",
        [
          [0.075 * d, -0.123, 0.31],
          [0.234 * d, -0.189, 0.343],
          [0.357 * d, -0.087, 0.181],
          [0.385 * d, 0.104, 0.149],
        ],
        0.016,
        0.002,
      );
    }
    s.oval(g, "light", [d * 0.139, 0.052, 0.217], [0.107, 0.107, 0.056]);
    s.oval(g, "ink", [d * 0.132, 0.046, 0.259], [0.079, 0.088, 0.049]);
    s.oval(g, "fire", [d * 0.122, 0.048, 0.297], [0.039, 0.049, 0.016]);
    s.oval(g, "white", [d * 0.109, 0.073, 0.311], [0.012, 0.013, 0.008]);
    s.curl(
      g,
      lion ? "white" : "metal",
      [
        [d * 0.029, 0.12, 0.243],
        [d * 0.147, 0.183, 0.248],
        [d * 0.264, 0.143, 0.187],
        [d * 0.34, 0.215, 0.155],
      ],
      0.051,
      0.004,
    );
    s.oval(
      g,
      lion ? "porcelain" : "jade",
      [0.078 * d, -0.082, 0.229],
      [0.122, 0.083, 0.079],
    );
    s.gem(g, "white", [0.119 * d, -0.158, 0.246], [0.033, 0.067, 0.022]);
  }
  s.oval(g, "ink", [0, -0.161, 0.191], [0.172, 0.095, 0.097]);
  s.oval(g, "dark", [0, -0.029, 0.303], [0.09, 0.057, 0.043]);
  s.hoop(g, "metal", [0, -0.196, 0.276], 0.09, 0.02);
  s.gem(g, "glow", [0, -0.208, 0.279], [0.047, 0.047, 0.047]);
  s.gem(g, "metal", [0, 0.168, 0.22], [0.063, 0.092, 0.029]);
  s.gem(g, "jade", [0, 0.17, 0.243], [0.03, 0.047, 0.02]);
  if (lion)
    for (let i = 0; i < 14; i++) {
      const a = (pi * i) / 7,
        x = 0.309 * Math.sin(a),
        y = 0.288 * Math.cos(a);
      s.oval(
        g,
        i % 2 ? "silk" : "bronze",
        [x, y, -0.031],
        [0.098, 0.092, 0.102],
      );
      s.hoop(g, "metal", [x, y, 0.054], 0.052, 0.012);
    }
}
function carriage(s: Atelier, body: Group) {
  const upper = s.joint(body, "upper", [0, 0.473, 0]);
  s.block(upper, "bronze", [0, -0.086, 0], [0.74, 0.128, 0.893]);
  s.block(upper, "coat", [0, -0.014, 0], [0.708, 0.095, 0.862]);
  for (const d of sides) {
    for (const f of sides) {
      const hub = s.joint(body, "wheel" + d + ":" + f, [
        d * 0.37,
        0.223,
        0.268 * f,
      ]);
      s.hoop(hub, "ink", [0, 0, 0], 0.183, 0.041, [0, pi / 2, 0]);
      s.hoop(hub, "metal", [d * 0.035, 0, 0], 0.181, 0.015, [0, pi / 2, 0]);
      s.band(
        hub,
        "bronze",
        [0, 0, 0],
        0.085,
        0.085,
        0.099,
        [1, 1, 1],
        [0, 0, pi / 2],
      );
      s.gem(hub, "jade", [d * 0.055, 0, 0], [0.052, 0.055, 0.055]);
      for (let i = 0; i < 5; i++)
        s.block(
          hub,
          "metal",
          [0, 0, 0],
          [0.033, 0.347, 0.016],
          [(pi * i) / 5, 0, 0],
        );
    }
    if (s.sun) {
      const silk = s.joint(upper, "pennant" + d, [d * 0.246, 0.092, -0.29]);
      s.band(silk, "bronze", [0, 0.472, 0], 0.022, 0.012, 0.998);
      s.gem(silk, "light", [0, 1.008, 0], [0.041, 0.084, 0.041]);
      s.panel(
        silk,
        "coat",
        [0, 0.932, 0],
        [
          [0, 0],
          [d * 0.239, -0.025],
          [d * 0.199, -0.328],
          [d * 0.273, -0.565],
          [d * 0.045, -0.455],
          [0, -0.458],
        ],
        0.016,
        [0, d * 0.312, 0],
      );
      s.curl(
        silk,
        "metal",
        [
          [0, 0.892, 0.021],
          [d * 0.132, 0.881, -0.012],
          [d * 0.206, 0.863, -0.045],
        ],
        0.012,
      );
      s.gem(
        silk,
        "light",
        [d * 0.112, 0.701, -0.006],
        [0.055, 0.111, 0.018],
        [0, d * 0.312, 0],
      );
    }
  }
  s.oval(upper, "shade", [0, 0.143, -0.05], [0.368, 0.248, 0.394]);
  if (!s.sun) {
    for (let i = 0; i < 2; i++) {
      const y = 0.346 + 0.276 * i;
      s.band(
        upper,
        "coat",
        [0, y, -0.096],
        0.258 - i * 0.046,
        0.241 - i * 0.041,
        0.245,
        [1, 1, 1],
        [0, pi / 4, 0],
        4,
      );
      for (const d of sides) {
        for (const f of sides)
          s.band(
            upper,
            "metal",
            [(0.177 - 0.031 * i) * d, y, -0.096 + f * (0.177 - 0.031 * i)],
            0.019,
            0.018,
            0.255,
          );
        s.block(
          upper,
          "glow",
          [d * 0.071, y, 0.079 - i * 0.029],
          [0.066, 0.13, 0.013],
        );
      }
      s.band(
        upper,
        "jade",
        [0, y + 0.143, -0.096],
        0.478 - i * 0.086,
        0.437 - i * 0.075,
        0.037,
        [1, 1, 1],
        [0, pi / 4, 0],
        4,
      );
      s.band(
        upper,
        "ink",
        [0, y + 0.223, -0.096],
        0.461 - i * 0.082,
        0.179 - i * 0.057,
        0.139,
        [1, 1, 1],
        [0, pi / 4, 0],
        4,
      );
      for (const d of sides)
        for (const f of sides)
          s.gem(
            upper,
            "metal",
            [
              d * (0.321 - 0.064 * i),
              0.177 + y,
              f * (0.321 - 0.064 * i) - 0.096,
            ],
            [0.027, 0.061, 0.032],
          );
    }
    s.gem(upper, "metal", [0, 0.997, -0.096], [0.103, 0.161, 0.103]);
    s.oval(upper, "glow", [0, 1.134, -0.096], [0.044, 0.044, 0.044]);
  }
  const head = s.joint(
    upper,
    "head",
    s.sun ? [0, 0.391, 0.219] : [0, 0.178, 0.347],
  );
  if (!s.sun) head.scale.setScalar(0.804);
  guardian(s, head);
}

function cauldron(s: Atelier, body: Group) {
  const upper = s.joint(body, "upper", [0, 0.392, 0]);
  const head = s.joint(upper, "head", [0, 0.679, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i * pi * 2) / 3,
      x = Math.sin(a),
      z = Math.cos(a);
    s.curl(
      body,
      "bronze",
      [
        [0.191 * x, 0.289, 0.191 * z],
        [0.243 * x, 0.093, 0.243 * z],
        [0.287 * x, 0.045, 0.287 * z],
      ],
      0.065,
      0.04,
    );
    s.oval(body, "metal", [0.287 * x, 0.037, 0.287 * z], [0.063, 0.036, 0.063]);
  }
  s.oval(upper, "coat", [0, 0, 0], [0.309, 0.286, 0.309]);
  for (const d of sides)
    s.hoop(upper, "metal", [d * 0.309, 0.161, 0], 0.109, 0.027);
  s.band(upper, "bronze", [0, 0.186, 0], 0.217, 0.324, 0.074);
  s.band(upper, "metal", [0, 0.228, 0], 0.339, 0.337, 0.032);
  s.band(upper, "shade", [0, 0.248, 0], 0.326, 0.224, 0.032);
  s.hoop(upper, "metal", [0, -0.064, 0], 0.297, 0.017, [pi / 2, 0, 0]);
  for (let i = 0; i < 10; i++) {
    const a = (pi * i) / 5;
    s.gem(
      upper,
      "metal",
      [0.303 * Math.sin(a), 0.036, 0.303 * Math.cos(a)],
      [0.07, 0.093, 0.028],
      [0, a, 0],
    );
    s.gem(
      upper,
      "jade",
      [0.329 * Math.sin(a), 0.036, 0.329 * Math.cos(a)],
      [0.039, 0.062, 0.019],
      [0, a, 0],
    );
  }
  const orb = s.joint(head, "orb", [
    0,
    s.sun ? 0.017 : 0.008,
    s.sun ? 0.291 : 0,
  ]);
  s.oval(orb, "glow", [0, 0, 0], [0.134, 0.134, 0.134]);
  s.gem(orb, "fire", [0, 0, 0.061], [0.111, 0.16, 0.083]);
  if (s.sun) {
    s.oval(head, "coat", [0, -0.092, 0], [0.184, 0.294, 0.185], [-0.224, 0, 0]);
    s.oval(head, "silk", [0, 0.148, 0.061], [0.139, 0.149, 0.154]);
    s.gem(head, "metal", [0, 0.14, 0.211], [0.086, 0.076, 0.139], [0.28, 0, 0]);
    for (const d of sides) {
      s.oval(head, "dark", [d * 0.084, 0.18, 0.171], [0.04, 0.032, 0.026]);
      s.oval(head, "fire", [d * 0.087, 0.181, 0.192], [0.024, 0.021, 0.01]);
      s.curl(
        head,
        "metal",
        [
          [d * 0.035, 0.231, 0.046],
          [d * 0.085, 0.31, -0.021],
          [d * 0.114, 0.408, -0.157],
          [d * 0.083, 0.486, -0.202],
        ],
        0.036,
        0.002,
      );
      const wing = s.joint(head, "wing" + d, [d * 0.116, -0.073, 0]);
      for (let i = 0; i < 7; i++) {
        const k = i / 6;
        const plume = s.joint(wing, "plume" + d + ":" + i, [
          d * 0.04 * k,
          0,
          -0.052 * k,
        ]);
        plume.rotation.z = -d * (0.407 + k * 1.502);
        const L = 0.616 - 0.192 * k;
        s.panel(
          plume,
          i % 2 ? "coat" : "silk",
          [0, 0, 0],
          [
            [0, 0],
            [-0.08, L * 0.46],
            [-0.046, L * 0.795],
            [0.068 * d, L],
            [0.085, L * 0.421],
            [0.026, 0],
          ],
          0.029,
        );
        s.curl(
          plume,
          "light",
          [
            [0, 0.033, 0.024],
            [0, L * 0.53, 0.025],
            [d * 0.055, L * 0.96, 0.022],
          ],
          0.011,
          0.001,
        );
        s.gem(plume, "metal", [0, L * 0.463, 0.025], [0.033, 0.072, 0.012]);
      }
    }
    for (let i = -2; i <= 2; i++)
      s.curl(
        upper,
        i % 2 ? "silk" : "coat",
        [
          [0, 0.361, -0.082],
          [i * 0.071, 0.394, -0.269],
          [i * 0.146, 0.279, -0.467],
          [i * 0.151, 0.097, -0.553],
        ],
        0.046,
        0.002,
      );
  } else {
    for (let i = 0; i < 3; i++) {
      const gyre = s.joint(head, "gyre" + i, [0, 0, 0]);
      s.hoop(
        gyre,
        i === 1 ? "jade" : "metal",
        [0, 0, 0],
        0.28 + 0.064 * i,
        0.018,
      );
      for (let j = 0; j < 8; j++) {
        const a = (j * pi) / 4,
          r = 0.281 + 0.064 * i;
        s.gem(
          gyre,
          j % 2 ? "light" : "glow",
          [r * Math.sin(a), r * Math.cos(a), 0],
          [0.024, 0.052, 0.024],
          [0, 0, -a],
        );
      }
    }
    for (const d of sides) {
      s.curl(
        upper,
        "bronze",
        [
          [0.21 * d, 0.184, 0.049],
          [0.409 * d, 0.39, 0.003],
          [0.464 * d, 0.702, -0.033],
          [0.393 * d, 0.97, -0.102],
        ],
        0.056,
        0.004,
      );
      for (let i = 0; i < 4; i++) {
        const y = 0.367 + 0.117 * i;
        s.curl(
          upper,
          i % 2 ? "jade" : "metal",
          [
            [d * 0.392, y, -0.012],
            [d * 0.509, y + 0.058, -0.045],
            [d * (0.566 - 0.018 * i), y + 0.153, -0.065],
          ],
          0.042,
          0.001,
        );
      }
    }
    s.gem(upper, "jade", [0, 1.159, 0], [0.061, 0.13, 0.061]);
  }
}

export function relic(s: Atelier, body: Group, kind: string) {
  if (kind === "R") carriage(s, body);
  else cauldron(s, body);
}
