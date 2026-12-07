import type { Group } from "three";
import { Atelier, type Paint, type V, sides, pi } from "./atelier";
import {
  sin,
  cos,
  tau,
  loft,
  skin,
  line,
  rosette,
  pendant,
  flume,
} from "./filigree";

/** The fore and hind hocks use opposite bends, each foot has a separate weight-bearing shape. */
export function legs(s: Atelier, body: Group, horse: boolean, hide: Paint) {
  for (const d of sides)
    for (const f of sides) {
      const upper = s.joint(body, (f > 0 ? "front" : "hind") + d, [
        d * (horse ? 0.154 : 0.208),
        0.532,
        0.298 * f,
      ]);
      const knee = s.joint(upper, (f > 0 ? "frontKnee" : "hindKnee") + d, [
        0,
        -0.197,
        0.049 * f,
      ]);
      if (horse) {
        loft(
          s,
          upper,
          hide,
          [
            [-0.27, 0.042 * f, 0.023, 0.024],
            [-0.217, 0.053 * f, 0.058, 0.059],
            [-0.15, 0.026 * f, 0.06, 0.061],
            [-0.045, -0.009 * f, 0.094, 0.089],
            [0.058, -0.022 * f, 0.114, 0.128],
            [0.146, -0.05 * f, 0.117, 0.133],
            [0.221, -0.052 * f, 0.092, 0.106],
            [0.268, -0.052 * f, 0.037, 0.049],
          ],
          false,
          22,
        );
        loft(
          s,
          knee,
          hide,
          [
            [-0.25, -0.013 * f, 0.052, 0.05],
            [-0.206, -0.033 * f, 0.059, 0.058],
            [-0.172, -0.037 * f, 0.052, 0.051],
            [-0.108, -0.038 * f, 0.041, 0.044],
            [-0.046, -0.019 * f, 0.044, 0.048],
            [0.006, 0.002 * f, 0.055, 0.053],
            [0.042, 0.003 * f, 0.038, 0.035],
          ],
          false,
          20,
        );
        for (const j of sides) {
          s.curl(
            upper,
            hide,
            [
              [d * 0.095, 0.114, 0.058 * j],
              [d * 0.086, -0.004, 0.029 * j],
              [d * 0.051, -0.133, 0.027 * f + 0.021 * j],
              [d * 0.04, -0.196, 0.05 * f],
            ],
            0.017,
            0.007,
          );
          s.curl(
            knee,
            hide,
            [
              [0.041 * j, 0.006, 0.009],
              [0.035 * j, -0.106, -0.041 * f],
              [0.033 * j, -0.182, -0.041 * f],
            ],
            0.013,
            0.009,
          );
        }
        loft(
          s,
          knee,
          "boot",
          [
            [-0.33, 0.005, 0.09, 0.104],
            [-0.307, 0.012, 0.088, 0.109],
            [-0.273, 0.005, 0.079, 0.095],
            [-0.246, -0.012 * f, 0.065, 0.082],
            [-0.222, -0.019 * f, 0.06, 0.063],
          ],
          false,
          22,
        );
        s.band(
          knee,
          "bronze",
          [0, -0.321, 0.011],
          0.092,
          0.089,
          0.021,
          [1, 1, 1.22],
        );
        s.band(
          knee,
          "metal",
          [0, -0.238, -0.009 * f],
          0.074,
          0.068,
          0.025,
          [1, 1, 1.13],
        );
        s.band(knee, "shade", [0, -0.181, -0.033 * f], 0.066, 0.061, 0.074);
        for (const y of [-0.148, -0.196])
          s.band(knee, "light", [0, y, -0.033 * f], 0.067, 0.067, 0.008);
        s.gem(
          knee,
          "metal",
          [0, -0.18, 0.035 - 0.033 * f + 0.035],
          [0.029, 0.039, 0.017],
        );
        s.gem(
          knee,
          "jade",
          [0, -0.18, 0.077 - 0.033 * f],
          [0.016, 0.021, 0.018],
        );
        for (let j = -1; j <= 1; j++)
          s.curl(
            knee,
            j ? "silk" : "metal",
            [
              [j * 0.023, -0.131, -0.075],
              [j * 0.03, -0.175, -0.099],
              [j * 0.037, -0.218, -0.142],
            ],
            0.017,
            0.001,
          );
      } else {
        loft(
          s,
          upper,
          hide,
          [
            [-0.31, 0.043 * f, 0.082, 0.097],
            [-0.212, 0.045 * f, 0.112, 0.115],
            [-0.114, 0.029 * f, 0.121, 0.124],
            [0.016, 0.008 * f, 0.141, 0.144],
            [0.147, -0.02 * f, 0.156, 0.168],
            [0.293, -0.044 * f, 0.121, 0.14],
          ],
          false,
          24,
        );
        loft(
          s,
          knee,
          hide,
          [
            [-0.33, 0, 0.123, 0.154],
            [-0.257, 0.006, 0.129, 0.154],
            [-0.19, -0.023 * f, 0.108, 0.131],
            [-0.125, -0.034 * f, 0.098, 0.114],
            [0.001, 0, 0.107, 0.111],
            [0.056, 0, 0.08, 0.096],
          ],
          false,
          24,
        );
        for (let j = -2; j <= 2; j++) {
          const a = j * 0.527;
          s.oval(
            knee,
            "porcelain",
            [0.108 * sin(a), -0.291, 0.012 + 0.132 * cos(a)],
            [0.031, 0.038, 0.02],
            [0, a, 0],
          );
        }
        s.band(
          knee,
          "metal",
          [0, -0.176, -0.029 * f],
          0.123,
          0.113,
          0.074,
          [1, 1, 1.15],
        );
        s.band(
          knee,
          "coat",
          [0, -0.176, -0.029 * f],
          0.124,
          0.116,
          0.048,
          [1, 1, 1.155],
        );
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * tau;
          s.gem(
            knee,
            j % 2 ? "light" : "jade",
            [0.121 * sin(a), -0.177, 0.143 * cos(a) - 0.029 * f],
            [0.015, 0.021, 0.009],
            [0, a, 0],
          );
        }
        for (let j = 0; j < 3; j++) {
          line(
            s,
            knee,
            hide,
            (t) => [
              d * 0.106 * cos(2.7 * t - 1.13),
              -0.023 - j * 0.029 + 0.008 * cos(pi * t),
              -0.016 * f + 0.112 * sin(2.7 * t - 1.13),
            ],
            0.009,
            0.006,
            10,
          );
        }
      }
    }
}
export function brocade(s: Atelier, upper: Group, horse: boolean) {
  const w = horse ? 0.225 : 0.314;
  const high = horse ? 0.283 : 0.367;
  for (const d of sides) {
    // A continuous saddle cloth covering the spine, draping into a scalloped skirt.
    const cloth = (u: number, v: number, offset = 0): V => {
      const a = (Math.min(v / 0.585, 1) * pi) / 2;
      const fold = 0.011 * sin(19 * u + 2.7 * v) * v;
      const hem = 0.232 + 0.074 * sin(u * pi) + 0.028 * cos(4 * pi * u);
      return [
        d *
          (w + 0.073 + offset + fold + 0.027 * Math.max(v - 0.585, 0)) *
          sin(a),
        (high + 0.022 + offset + 0.015 * sin(u * pi)) * cos(a) -
          hem * Math.max(0, (v - 0.585) / 0.415),
        -0.183 + (u - 0.5) * (0.56 - 0.093 * v) + 0.016 * sin(pi * u),
      ];
    };
    skin(s, upper, "shade", 22, 24, cloth);
    for (let j = 0; j < 3; j++) {
      const inset = 0.031 * j;
      const col = j === 0 ? "metal" : j === 1 ? "coat" : "light";
      line(
        s,
        upper,
        col,
        (t) => cloth(t, 1 - inset, 0.005),
        j === 0 ? 0.012 : 0.005,
        undefined,
        26,
      );
      for (const k of sides)
        line(
          s,
          upper,
          col,
          (t) => cloth(k > 0 ? 1 - inset : inset, t, 0.005),
          j === 0 ? 0.012 : 0.005,
          undefined,
          20,
        );
    }
    for (let j = 0; j < 10; j++) {
      const u = 0.071 + 0.095 * j;
      s.gem(upper, "light", cloth(u, 0.902, 0.012), [0.008, 0.013, 0.014]);
    }
    // Layered state medallion, with translucent-looking cuts in the gilded lotus.
    const placed = (v: V): V => [
      d * (w + 0.092 + v[2]),
      v[1] - 0.041,
      v[0] - 0.132,
    ];
    for (const [scale, color, depth] of [
      [1, "bronze", 0],
      [0.917, "light", 0.011],
      [0.877, "coat", 0.018],
    ] as const) {
      s.panel(
        upper,
        color,
        placed([0, 0, depth]),
        Array.from({ length: 36 }, (_, i) => {
          const a = (i / 36) * tau,
            r = scale * (1 + 0.084 * cos(a * 6));
          return [0.152 * r * sin(a), 0.173 * r * cos(a)];
        }),
        0.009,
        [0, (d * pi) / 2, 0],
      );
    }
    rosette(s, upper, placed([0, 0, 0.045]), 0.122, d, 10);
    for (const k of sides) {
      line(
        s,
        upper,
        "metal",
        (t) =>
          placed([
            k * (0.131 + 0.066 * sin(t * pi)),
            -0.014 + 0.121 * cos(t * pi),
            0.013,
          ]),
        0.008,
        0.002,
      );
      s.gem(
        upper,
        "jade",
        placed([k * 0.164, -0.025, 0.028]),
        [0.015, 0.035, 0.027],
      );
    }
    for (let i = -1; i <= 1; i++)
      pendant(
        s,
        upper,
        cloth(0.5 + i * 0.317, 0.986, 0.007),
        i ? 0.087 : 0.137,
      );
    // Muscular chest guard with a nested chevron pattern around each shoulder.
    const edge = (u: number, v: number, off = 0): V => {
      const a = u * 1.68;
      return [
        d * (w + 0.063 + off) * sin(a),
        0.101 - 0.168 * v - 0.142 * cos(a) + 0.022 * cos(u * tau),
        0.147 + (0.371 + off - 0.035 * v) * cos(a),
      ];
    };
    skin(s, upper, "coat", 26, 8, edge);
    for (const k of [0, 0.1, 0.91, 1])
      line(
        s,
        upper,
        k === 0.1 || k === 0.91 ? "light" : "metal",
        (t) => edge(t, k, 0.003),
        k === 0 || k === 1 ? 0.013 : 0.005,
        undefined,
        18,
      );
    for (let j = 1; j <= 7; j++) {
      const u = j / 8;
      line(
        s,
        upper,
        j % 2 ? "bronze" : "metal",
        (t) => edge(u + 0.044 * sin(pi * t), 0.14 + 0.73 * t, 0.005),
        0.008,
        0.005,
        7,
      );
      s.gem(upper, "light", edge(u, 0.43, 0.009), [0.011, 0.013, 0.014]);
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.127 - i * 0.064;
      const ax = (i + 1) * 0.012;
      s.curl(
        upper,
        "bronze",
        [
          [d * (w + 0.061), y, -0.277],
          [d * (w + 0.012), y + 0.007, -0.435],
          [d * (0.14 - ax), y - 0.051, -0.541],
          [d * 0.074, y - 0.055, -0.568],
        ],
        0.018,
        0.012,
      );
      for (let j = 0; j < 4; j++) {
        const u = (j + 0.5) / 4;
        s.gem(
          upper,
          "light",
          [d * (0.101 + 0.177 * u), y - 0.055 * (1 - u), -0.568 + 0.12 * u * u],
          [0.013, 0.014, 0.017],
        );
      }
    }
  }
  rosette(s, upper, [0, -0.112, 0.531], 0.098);
  pendant(s, upper, [0, -0.211, 0.528], 0.129);
  if (horse) {
    s.band(
      upper,
      "bronze",
      [0, 0.286, -0.177],
      0.222,
      0.224,
      0.052,
      [1.03, 1, 0.87],
    );
    s.oval(upper, "coat", [0, 0.301, -0.177], [0.215, 0.065, 0.204]);
    for (const d of sides) {
      for (const [t, c] of [
        [0, "bronze"],
        [0.013, "light"],
      ] as const)
        line(
          s,
          upper,
          c,
          (u) => [
            0.195 * cos(pi * u),
            0.315 + (0.104 + t) * sin(pi * u),
            -0.17 + d * (0.173 + t) * sin(pi * u),
          ],
          0.014 - t * 0.48,
          undefined,
          16,
        );
      for (let i = 0; i < 6; i++) {
        const u = (i + 0.5) / 6;
        s.oval(
          upper,
          "metal",
          [d * 0.207, 0.302, -0.332 + 0.284 * u],
          [0.011, 0.012, 0.012],
        );
      }
    }
  }
}
export function necklace(s: Atelier, g: Group, horse: boolean) {
  for (const d of sides) {
    if (horse) {
      // Two rows of plaited silk crossing the throat.
      for (let k = 0; k < 2; k++) {
        line(
          s,
          g,
          k ? "metal" : "coat",
          (t) => [
            d * (0.238 * sin(t * pi * 0.51) + 0.003 * cos(19 * pi * t)),
            0.076 + 0.129 * t + 0.006 * k,
            0.532 - 0.031 * t - 0.205 * t * t + 0.004 * sin(19 * pi * t),
          ],
          0.008,
          0.006,
          41,
        );
      }
      for (let j = 0; j < 5; j++) {
        const t = (0.4 + j) / 5;
        s.gem(
          g,
          j % 2 ? "light" : "jade",
          [
            d * 0.239 * sin(t * pi * 0.51),
            0.072 + 0.129 * t,
            0.544 - 0.031 * t - 0.205 * t * t,
          ],
          [0.012, 0.021, 0.011],
        );
      }
    } else {
      for (let j = 0; j < 6; j++) {
        const a = j * 0.149;
        const p = (r: number, y: number, z: number): V => [d * r, y, z];
        flume(
          s,
          g,
          j % 2 ? "bronze" : "metal",
          [
            p(0.222 + a * 0.108, 0.123, 0.278),
            p(0.236 + a * 0.119, 0.063, 0.346 - 0.157 * a),
            p(0.263 + a * 0.11, -0.018, 0.355 - 0.223 * a),
            p(0.316 + a * 0.064, -0.106, 0.398 - 0.294 * a),
          ],
          0.029,
          [d * 0.67, 0, 0.73],
          j % 2 ? "silk" : "jade",
          13,
        );
      }
      rosette(s, g, [0.355 * d, 0.004, 0.213], 0.051, d, 6);
      line(
        s,
        g,
        "light",
        (t) => [
          d * (0.306 + 0.056 * sin(t * pi)),
          0.117 - 0.309 * t,
          0.226 - 0.061 * t,
        ],
        0.011,
        0.008,
        22,
      );
      for (let j = 0; j < 7; j++) {
        const t = (0.5 + j) / 7;
        s.oval(
          g,
          j % 2 ? "metal" : "jade",
          [
            d * (0.317 + 0.059 * sin(t * pi)),
            0.117 - 0.309 * t,
            0.226 - 0.061 * t,
          ],
          [0.018, 0.018, 0.018],
        );
      }
    }
  }
}
