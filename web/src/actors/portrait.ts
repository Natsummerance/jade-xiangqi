import { type Group } from "three";
import { Atelier, sides, type V } from "./atelier";
import { Relief, sin, cos, tau, clamp, pulse, mix } from "./portrait/relief";

/** y, half breadth, foremost and rearmost z. Separate lower face and neurocranium profiles. */
const skull = [
  [-0.235, 0.002, 0.102, 0.1],
  [-0.231, 0.038, 0.132, 0.069],
  [-0.216, 0.075, 0.158, 0.018],
  [-0.182, 0.123, 0.179, -0.047],
  [-0.142, 0.161, 0.192, -0.105],
  [-0.099, 0.181, 0.201, -0.156],
  [-0.05, 0.197, 0.208, -0.19],
  [0, 0.205, 0.21, -0.205],
  [0.047, 0.209, 0.215, -0.211],
  [0.107, 0.198, 0.204, -0.205],
  [0.154, 0.174, 0.174, -0.18],
  [0.197, 0.134, 0.127, -0.143],
  [0.223, 0.091, 0.086, -0.109],
  [0.24, 0.037, 0.027, -0.062],
  [0.244, 0.002, -0.015, -0.017],
];
const pillars = {
  rK: {
    skin: 0xe5a678,
    flush: 0xb95741,
    hair: 0x231928,
    ray: 0x713b32,
    iris: 0xf59432,
  },
  bK: {
    skin: 0xa3c3d0,
    flush: 0x557192,
    hair: 0x8eafc4,
    ray: 0xe9ffff,
    iris: 0x16fff0,
  },
  rA: {
    skin: 0xffcfaf,
    flush: 0xfb7f6b,
    hair: 0x211629,
    ray: 0x793b4d,
    iris: 0xe2772d,
  },
  bA: {
    skin: 0xf3b992,
    flush: 0xbb5d4a,
    hair: 0x10132a,
    ray: 0x3d5271,
    iris: 0x389589,
  },
  rP: {
    skin: 0xf0a472,
    flush: 0xc95d41,
    hair: 0x48202a,
    ray: 0x893c2b,
    iris: 0xf27c21,
  },
  bP: {
    skin: 0xf8d5ca,
    flush: 0xec7890,
    hair: 0x97bacc,
    ray: 0xf2feff,
    iris: 0x14dbdc,
  },
};
const ink = 0x201421;
function skullSection(y: number, broad: number) {
  let i = 0;
  while (i < skull.length - 2 && y > skull[i + 1][0]) i++;
  const a = skull[Math.max(0, i - 1)],
    b = skull[i],
    c = skull[i + 1],
    d = skull[Math.min(i + 2, skull.length - 1)];
  const h = c[0] - b[0],
    f = clamp((y - b[0]) / h),
    k = f * (1 - f);
  function interpolate(j: number) {
    return (
      mix(b[j], c[j], f * f * (3 - 2 * f)) +
      k *
        h *
        (((1 - f) * (c[j] - a[j])) / (c[0] - a[0]) -
          (f * (d[j] - b[j])) / (d[0] - b[0]))
    );
  }
  const width = interpolate(1) * (1 + broad * pulse((y + 0.151) / 0.082));
  return [width, interpolate(2), interpolate(3)];
}

export function portrait(s: Atelier, head: Group, kind: string): void {
  const key = ((s.sun ? "r" : "b") + kind) as keyof typeof pillars;
  const { skin, flush, hair, ray, iris } = pillars[key];
  const king = kind === "K",
    lady = key === "rA",
    fox = key === "bP",
    cadet = key === "rP",
    frost = key === "bK";
  const young = fox || lady;
  const broad = king ? 0.128 : cadet ? 0.083 : young ? -0.11 : -0.021;
  const R = new Relief(head);
  const eyeY = king ? 0.009 : young ? -0.001 : 0.006;
  const blush = young ? 0.54 : king ? 0.29 : 0.39;
  // The ridgeline, tip of the nose, cheek and eye socket are part of the face surface.
  // Sampling the same relief for the lids and lips keeps both in contact in profile.
  function skinZ(x: number, y: number, section = skullSection(y, broad)) {
    const [w, f, b] = section;
    const u = Math.abs(x),
      v = Math.min(u / w, 1);
    const mid = (f + b) * 0.5;
    const base = mid + (f - mid) * Math.sqrt(Math.max(0, 1 - v * v));
    const eye = pulse((u - 0.092) / 0.052) * pulse((y - eyeY) / 0.039);
    const rim =
      pulse((u - 0.089) / 0.082) * pulse((y - 0.047 - u * 0.083) / 0.033);
    const cheek = pulse((u - 0.109) / 0.062) * pulse((y + 0.055) / 0.044);
    const ridge =
      pulse(x / (0.021 + 0.013 * pulse((y - 0.041) / 0.038))) *
      pulse((y + 0.028) / 0.077);
    const tip = pulse(x / 0.023) * pulse((y + 0.063) / 0.02);
    const ala = pulse((u - 0.024) / 0.014) * pulse((y + 0.071) / 0.014);
    const lips = pulse((u - 0.006) / 0.062) * pulse((y + 0.119) / 0.027);
    const chin = pulse(x / 0.073) * pulse((y + 0.186) / 0.038);
    return (
      base +
      clamp((1 - v) * 10) *
        (0.009 * rim -
          0.01 * eye +
          0.012 * cheek +
          (0.029 * ridge + 0.032 * tip + 0.018 * ala) *
            (king ? 1.15 : young ? 0.77 : 0.96) +
          0.013 * lips +
          0.011 * chin)
    );
  }
  const front = (x: number, y: number, d = 0): V => [x, y, skinZ(x, y) + d];
  R.surface(
    168,
    104,
    (u, v) => {
      // Concentrate angular samples across the face, using fewer on the covered occiput.
      const a = 2 * u - 1,
        theta = Math.PI * a * (0.65 + 0.35 * a * a);
      const y = mix(
        -0.235,
        0.244,
        0.48 * v + 0.52 * (0.5 - 0.5 * cos(v * Math.PI)),
      );
      const section = skullSection(y, broad);
      const [w, f, b] = section,
        x = sin(theta) * w;
      return [
        x,
        y,
        cos(theta) > 0
          ? skinZ(x, y, section)
          : (b + f) * 0.5 + (f - b) * 0.5 * cos(theta),
      ];
    },
    (_u, _v, x, y, z) => {
      const r = Math.abs(x),
        ch = pulse((r - 0.125) / 0.055) * pulse((y + 0.062) / 0.042);
      const eye = pulse((r - 0.085) / 0.067) * pulse((y - 0.012) / 0.036);
      const nose = pulse(r / 0.039) * pulse((y + 0.07) / 0.025);
      const chin = pulse(r / 0.048) * pulse((y + 0.153) / 0.012);
      return R.tint(
        skin,
        flush,
        ch * blush + eye * 0.53 + nose * 0.37 + chin * 0.28,
      ).multiplyScalar(
        1 -
          eye * 0.19 -
          0.22 * pulse((y - 0.127) / 0.041) -
          clamp((0.14 - z) * 1.78) * 0.69,
      );
    },
    true,
  );

  for (const d of sides) {
    // Ear shell, antihelix, concha and lobe.
    R.oval(
      [0.201 * d, -0.049, 0.018],
      [0.04, 0.069, 0.034],
      R.tint(skin, flush, 0.31),
      -d * 0.32,
      17,
    );
    R.oval(
      [0.227 * d, -0.039, 0.036],
      [0.012, 0.042, 0.018],
      R.tint(flush, ink, 0.18),
      -d * 0.312,
    );
    R.lock(
      [
        [0.204 * d, -0.096, 0.049],
        [0.233 * d, -0.068, 0.038],
        [0.249 * d, -0.031, 0.023],
        [0.246 * d, -0.007, 0.022],
        [0.228 * d, 0.007, 0.032],
        [0.204 * d, -0.008, 0.037],
      ],
      0.009,
      skin,
      skin,
      { root: 1, end: 0.63, n: 14 },
    );
    R.lock(
      [
        [0.224 * d, -0.062, 0.046],
        [0.233 * d, -0.045, 0.036],
        [0.234 * d, -0.026, 0.032],
        [0.215 * d, -0.023, 0.038],
      ],
      0.007,
      skin,
      skin,
    );
    R.oval([d * 0.215, -0.059, 0.047], [0.011, 0.016, 0.011], skin);
    R.oval([d * 0.199, -0.096, 0.035], [0.018, 0.024, 0.018], skin);
    if (young || frost) {
      s.oval(head, "metal", [d * 0.211, -0.095, 0.056], [0.013, 0.013, 0.011]);
      s.hoop(head, "light", [d * 0.221, -0.113, 0.053], 0.02, 0.0037, [
        0,
        0.4 * d,
        0,
      ]);
      s.curl(
        head,
        "metal",
        [
          [d * 0.23, -0.132, 0.061],
          [d * 0.247, -0.144, 0.081],
          [d * 0.262, -0.163, 0.095],
        ],
        0.003,
      );
      s.oval(head, "light", [d * 0.262, -0.164, 0.095], [0.006, 0.006, 0.006]);
      s.gem(head, "jade", [d * 0.262, -0.19, 0.095], [0.013, 0.029, 0.012]);
      s.oval(head, "light", [d * 0.262, -0.22, 0.095], [0.006, 0.006, 0.006]);
    }
    // Rounded nostril wings with a recessed warm seam.
    const wing = young ? 0.017 : 0.022;
    const shade = R.tint(flush, ink, 0.56);
    R.lock(
      [
        front(d * wing * 0.43, -0.082, 0.001),
        front(d * wing, -0.079, 0.0024),
        front(d * wing * 1.32, -0.078, 0.0014),
      ],
      king ? 0.0037 : 0.0025,
      shade,
      flush,
      { root: 0.25, end: 0.18, n: 7 },
    );
    if (cadet && d === 1)
      for (let i = 0; i < 3; i++) {
        const x = 0.111 + 0.012 * i;
        R.oval(
          front(x, -0.047 - (i % 2) * 0.006, 0.002),
          [0.002, 0.0021, 0.0016],
          R.tint(flush, ink, 0.58),
        );
      }
    if (king) {
      R.lock(
        [
          front(d * 0.031, -0.076, 0.0007),
          front(d * 0.049, -0.087, 0.0012),
          front(d * 0.065, -0.111, 0.001),
        ],
        0.0022,
        R.tint(flush, ink, 0.27),
        flush,
      );
    }
    // Elliptic cornea with pointed corners, a lid line and a separately clipped iris.
    const inner = 0.031,
      length = young ? 0.132 : 0.128;
    const h = king ? 0.017 : cadet ? 0.023 : fox ? 0.025 : lady ? 0.029 : 0.021;
    const rising = fox
      ? 0.03
      : lady
        ? 0.016
        : cadet
          ? 0.017
          : king
            ? 0.025
            : 0.012;
    const eyeOrigin: V = [d * 0.092, eyeY, 0.189];
    const socket = s.joint(head, "eye" + d, eyeOrigin);
    const eye = new Relief(socket, eyeOrigin);
    const lens = new Relief(s.joint(socket, "iris" + d), eyeOrigin);
    const center = (u: number) => eyeY + (u - 0.46) * rising;
    const open = (u: number) => Math.pow(Math.max(0, 4 * u * (1 - u)), 0.82);
    const lid = (u: number, upper: boolean) =>
      center(u) + open(u) * (upper ? 1.08 : -0.91) * h;
    function eyePt(u: number, y: number, dz: number): V {
      const x = d * (inner + u * length),
        k = (y - center(u)) / h;
      return front(x, y, 0.006 + (0.015 * open(u) - 0.006 * k * k) + dz);
    }
    const eyeWhite = fox ? 0xfffaff : 0xfff5de;
    eye.surface(
      24,
      7,
      (u, v) => eyePt(u, mix(lid(u, false), lid(u, true), v), 0),
      (_u, v) => eye.tint(eyeWhite, 0xa28384, 0.52 * v ** 3),
    );
    const cx = young ? 0.445 : 0.449,
      cy = eyeY + 0.002,
      ry = h * 1.23,
      rx = ry * 0.913;
    function disc(
      size: number,
      depth: number,
      paint: (u: number, v: number) => number | ReturnType<typeof eye.tint>,
    ) {
      lens.surface(
        48,
        14,
        (u, v) => {
          const a = u * 2 - 1,
            q = cx + a * ((rx * size) / length),
            g = ry * size * Math.sqrt(1 - a * a);
          return eyePt(
            q,
            mix(
              Math.max(lid(q, false), cy - g),
              Math.min(lid(q, true), cy + g),
              v,
            ),
            depth,
          );
        },
        paint,
      );
    }
    disc(1.07, 0.0012, () => ink);
    disc(0.94, 0.0022, (u, v) =>
      eye
        .tint(iris, ink, 0.05 + 0.86 * v)
        .multiplyScalar(1.11 + 0.25 * cos(80 * u)),
    );
    // Striated, convex iris. The spokes are clipped to the curved lids.
    const radial = (angle: number, r: number, dz: number) => {
      const q = cx + (rx * r * cos(angle)) / length;
      const y = cy + ry * r * sin(angle);
      return eyePt(q, Math.min(lid(q, true), Math.max(lid(q, false), y)), dz);
    };
    for (let j = 0; j < 62; j++) {
      const a = (tau * j) / 62;
      lens.surface(
        2,
        4,
        (u, v) =>
          radial(
            a + 0.045 * (u - 0.5) + 0.067 * sin(4 * v + j),
            0.46 + v * (0.31 + 0.094 * sin(13 * j)),
            0.00265 + 0.00022 * sin(Math.PI * v),
          ),
        (u, v) => eye.tint(iris, j % 2 ? 0xffd97f : ink, 0.48 * (1 - v)),
      );
    }
    disc(0.52, 0.0032, () => 0x100f19);
    const glint = eyePt(cx - 0.058 * d, cy + ry * 0.25, 0.004);
    lens.oval(glint, [0.0065, 0.0065, 0.0025], 0xfffefa);
    lens.oval(
      eyePt(cx + 0.07 * d, cy - ry * 0.42, 0.004),
      [0.0028, 0.0028, 0.002],
      0xffebc9,
    );
    lens.bake("iris", 0.205);
    for (const top of [false, true]) {
      const line = (q: number, offset: number) =>
        eyePt(q, lid(q, top) + offset, 0.0021);
      eye.lock(
        [0.08, 0.22, 0.39, 0.58, 0.74, 0.87, 0.94].map((q) =>
          line(q, top ? -0.001 : 0.001),
        ),
        top ? 0.0011 : 0.0014,
        top ? ink : 0xf1c991,
        eyeWhite,
        { n: 21, root: 0.12, end: 0.05 },
      );
      const count = top ? (young ? 14 : 10) : 6;
      for (let j = 0; j < count; j++) {
        const q = 0.32 + (0.62 * j) / count;
        const offset =
          (top ? 1 : -1) * (0.0028 + 0.008 * q * q) * (young ? 1.32 : 0.8);
        eye.lock(
          [
            line(q, 0),
            eyePt(q + 0.018, lid(q, top) + offset * 0.44, 0.0038),
            eyePt(q + 0.041, lid(q, top) + offset, 0.005),
          ],
          top ? 0.00145 : 0.00082,
          ink,
          hair,
          { n: 4, root: 0.8, end: 0.04 },
        );
      }
    }
    for (const top of [false, true]) {
      eye.surface(
        26,
        3,
        (u, v) => {
          const y = lid(u, top),
            width =
              (0.004 + open(u) * (top ? (young ? 0.01 : 0.008) : 0.001)) *
              mix(0.53, 1.05, u);
          const p = eyePt(u, y, 0.002);
          return [
            p[0],
            p[1] + (top ? 1 : -1) * (v - 0.33) * width,
            p[2] + sin(v * Math.PI) * 0.002,
          ];
        },
        top ? ink : eye.tint(ink, flush, 0.38),
      );
    }
    const outer = eyePt(0.925, lid(0.925, true), 0.002);
    eye.lock(
      [
        outer,
        front(d * 0.162, eyeY + rising * 0.57, 0.008),
        front(d * (young ? 0.184 : 0.175), eyeY + rising * 0.78 + 0.005, 0.005),
      ],
      young ? 0.0067 : 0.004,
      ink,
    );
    if (young)
      for (let i = 0; i < 3; i++) {
        const u = 0.773 + 0.057 * i;
        eye.lock(
          [
            eyePt(u, lid(u, true), 0.002),
            front(d * (0.148 + 0.009 * i), lid(u, true) + 0.006, 0.012),
            front(
              d * (0.157 + 0.011 * i),
              lid(u, true) + 0.013 + 0.003 * i,
              0.007,
            ),
          ],
          0.0027,
          ink,
        );
      }
    eye.bake("cornea", 0.395);
    const fold = [0.06, 0.3, 0.57, 0.81, 0.92].map((u) =>
      front((inner + u * length) * d, lid(u, true) + 0.013, 0.002),
    );
    R.lock(fold, 0.0029, R.tint(flush, ink, 0.33), flush, { root: 0.3, n: 14 });
    const browOrigin: V = [d * 0.092, 0.063, 0.19],
      brow = new Relief(s.joint(head, "brow" + d, browOrigin), browOrigin);
    const browY = (u: number) =>
      eyeY +
      (king ? 0.034 : young ? 0.06 : cadet ? 0.038 : 0.049) +
      (king ? 0.034 : cadet ? 0.023 : fox ? 0.033 : 0.021) * sin(2.52 * u) +
      0.011 * u;
    const browColor = frost ? 0x365469 : fox ? 0x585470 : hair;
    brow.surface(
      22,
      5,
      (u, v) => {
        const x = d * (0.022 + 0.153 * u),
          width =
            (king ? 0.027 : young ? 0.012 : 0.02) *
            (0.72 + sin(3.62 * u) * 0.33) *
            (1 - u ** 3) *
            clamp(0.23 + 9 * u);
        return front(
          x,
          browY(u) + (v - 0.5) * width,
          0.003 + sin(v * Math.PI) * 0.006 * (1 - u),
        );
      },
      browColor,
    );
    for (let i = 0; i < (king ? 5 : 3); i++) {
      const u = 0.25 + 0.12 * i;
      brow.lock(
        [
          front(d * (0.024 + 0.151 * u), browY(u), 0.008),
          front(d * (0.08 + 0.019 * i), browY(u) + 0.009, 0.006),
          front(d * (0.098 + 0.019 * i), browY(u) + 0.011, 0.003),
        ],
        king ? 0.0035 : 0.002,
        browColor,
      );
    }
    for (let j = 0; j < 32; j++) {
      const u = 0.012 + (0.82 * j) / 32,
        y = ((j % 3) - 1) * 0.003;
      brow.lock(
        [0, 0.055, 0.127].map((a, i) =>
          front(
            d * (0.022 + 0.15 * (u + a)),
            browY(u + a) + y + (i - 1) * 0.004,
            0.007 + 0.002 * sin(Math.PI * u),
          ),
        ),
        0.00125,
        browColor,
        R.tint(hair, ray, 0.47),
        { n: 6, end: 0.048 },
      );
    }
    brow.bake("brows");
    const pend = s.joint(head, "earring" + d, [0.222 * d, -0.042, 0.002]);
    s.hoop(pend, "metal", [0, -0.025, 0], 0.022, 0.0035, [0, 0.59 * d, 0]);
    const drops = young ? 5 : king ? 2 : 3;
    for (let i = 0; i < drops; i++)
      s.oval(
        pend,
        i % 2 ? "jade" : "light",
        [0, -0.052 - i * 0.011, 0],
        [0.0056, 0.0061, 0.0056],
      );
    s.gem(
      pend,
      fox ? "fire" : "jade",
      [0, -0.068 - drops * 0.011, 0],
      [0.011, 0.021, 0.012],
    );
    const strand = s.joint(head, "wisp" + d, [d * 0.178, 0.126, 0.118]);
    const fine = new Relief(strand);
    for (let j = 0; j < 14; j++) {
      const f = j / 14,
        drop = young ? 0.296 : king ? 0.19 : 0.23;
      const wave = Array.from({ length: 7 }, (_, i): V => {
        const q = i / 6;
        return [
          d * (0.034 * q + 0.009 * sin(5 * q + f) + 0.018 * f - 0.023 * q * q),
          -drop * q * (0.76 + 0.22 * f + 0.048 * sin(4 * j)),
          0.003 + 0.025 * q + 0.028 * sin(3 * q) - 0.032 * f,
        ];
      });
      fine.lock(
        wave,
        j % 3 ? 0.0026 : 0.0052,
        hair,
        R.tint(hair, ray, 0.48 + 0.36 * f),
        { n: 15, root: 0.69, end: 0.022, flat: 0.38, groove: true },
      );
    }
    fine.bake("locks", 0.42);
    if (king)
      for (let i = 0; i < 2; i++)
        R.lock(
          [
            front(d * 0.111, -0.024 - i * 0.008, 0.002),
            front(d * 0.141, -0.016 - i * 0.009, 0.0018),
            front(d * 0.165, -0.011 - i * 0.012, 0.001),
          ],
          0.0024,
          R.tint(flush, ink, 0.28),
          flush,
        );
  }
  // Two curved lips and a fine separation line following the central bow.
  const lip = young ? 0xb5233a : frost ? 0x523949 : 0x934134;
  const lipWidth = young ? 0.045 : king ? 0.059 : 0.05;
  function mouth(u: number) {
    const a = 2 * u - 1;
    return (
      -0.125 +
      (fox ? 0.011 : lady ? 0.005 : king ? -0.006 : cadet ? -0.003 : 0.002) *
        a *
        a +
      (fox ? 0.004 * a : 0)
    );
  }
  const lipPivot: V = [0, -0.125, 0.175];
  const lips = new Relief(s.joint(head, "mouth", lipPivot), lipPivot);
  for (const top of [false, true])
    lips.surface(
      24,
      5,
      (u, v) => {
        const x = (u * 2 - 1) * lipWidth;
        const h =
          (young ? 0.012 : 0.009) *
          sin(Math.PI * u) *
          (top ? 1 - 0.26 * cos(4 * Math.PI * u) : -0.88);
        return front(
          x,
          mouth(u) + h * v,
          0.001 + 0.0043 * sin(Math.PI * v) * sin(Math.PI * u),
        );
      },
      top ? lip : R.tint(lip, skin, young ? 0.31 : 0.48),
    );
  lips.lock(
    [0, 0.19, 0.43, 0.5, 0.57, 0.81, 1].map((q) =>
      front((q * 2 - 1) * lipWidth, mouth(q), 0.004),
    ),
    0.0035,
    ink,
    ink,
    { root: 0.43, end: 0.4, n: 18 },
  );
  lips.bake("lip", 0.37);

  // Symmetric forehead blossoms, rivulets of jade and fox-red temple markings.
  if (fox || lady) {
    const rouge = fox ? 0xbf2340 : 0xcb2333;
    for (let j = -1; j <= 1; j++)
      R.lock(
        [
          front(0, 0.069, 0.002),
          front(j * 0.014, 0.084, 0.004),
          front(j * 0.023, 0.095 + (j === 0 ? 0.021 : 0), 0.002),
        ],
        0.006,
        rouge,
        rouge,
        { root: 0.27 },
      );
    s.oval(head, "metal", front(0, 0.062, 0.004), [0.005, 0.005, 0.004]);
    for (const d of sides)
      for (let i = 0; i < (fox ? 3 : 1); i++) {
        R.lock(
          [
            front(d * 0.162, -0.018 - i * 0.018, 0.003),
            front(d * 0.137, -0.034 - i * 0.013, 0.003),
            front(d * (0.087 + 0.015 * i), -0.048 - i * 0.014, 0.001),
          ],
          fox ? 0.006 : 0.002,
          rouge,
          rouge,
          { root: 0.26 },
        );
      }
  }
  if (key === "bA") {
    // A tiny gilded constellation on the stargazer's cheek.
    const chart = [
      front(0.082, -0.054, 0.0018),
      front(0.115, -0.042, 0.002),
      front(0.127, -0.063, 0.0018),
      front(0.149, -0.051, 0.0018),
    ];
    for (let i = 0; i < chart.length - 1; i++)
      s.curl(head, "metal", [chart[i], chart[i + 1]], 0.0013);
    for (const [i, pt] of chart.entries())
      s.oval(head, i === 1 ? "jade" : "light", pt, [0.0048, 0.0048, 0.0035]);
  }
  R.bake("skin");
  hairStyle(s, head, key, hair, ray);
}

function hairStyle(
  s: Atelier,
  head: Group,
  key: string,
  hair: number,
  ray: number,
) {
  const H = new Relief(head);
  const king = key.endsWith("K"),
    lady = key === "rA",
    fox = key === "bP",
    cadet = key === "rP";
  function cap(a: number, v: number): V {
    const at = Math.abs(a),
      low = 0.152 - 0.31 * clamp((at - 0.64) / 1.45) + 0.024 * sin(a * 3);
    const y = mix(low, 0.243, v);
    const [w, fr, bk] = skullSection(y, 0);
    const k = 1 - v ** 5,
      r = (fr - bk) / 2;
    return [
      (w + 0.017 * k) * sin(a),
      y + 0.007 * v,
      (fr + bk) / 2 + (r + 0.023 * k) * cos(a) - 0.009,
    ];
  }
  H.surface(
    58,
    16,
    (u, v) => cap((u - 0.5) * tau, v),
    (u, v) => H.tint(hair, ray, 0.04 + 0.11 * v + 0.08 * cos(47 * tau * u)),
    true,
  );
  // Sweep ribbons from the parting over the crown, with thinner individual flyaways.
  for (const d of sides) {
    for (let i = 0; i < 15; i++) {
      const a = 0.11 + i * 0.203;
      const path = [0.015, 0.27, 0.53, 0.78, 1].map((t): V => {
        const p = cap((a + 0.17 * sin(Math.PI * t) + 0.076 * t) * d, t);
        const back = clamp((a - 1.12) * 0.88);
        p[1] -=
          back *
          (1 - t) ** 3 *
          (lady ? 0.179 : cadet ? 0.047 : fox ? 0.081 : 0.077);
        p[2] -= (lady ? 0.009 : -0.017) * back * (1 - t) ** 2;
        p[0] += d * 0.019 * back * cos(2 * i) * (1 - t) ** 3;
        return p;
      });
      H.lock(path, 0.033 + (i % 3) * 0.0035, hair, ray, {
        root: 0.035,
        end: 0.13,
        flat: 0.77,
        groove: true,
        n: 12,
        bend: 0.3,
      });
      if (i > 2)
        for (let j = 0; j < 3; j++) {
          const silk = path.map(([x, y, z], k): V => [
            x * 1.046 + d * 0.006 * sin(j * 2 + k),
            y + 0.005 * j - 0.019 * (1 - k / 4) ** 3,
            z * 1.05 + 0.008 * cos(k + j),
          ]);
          H.lock(silk, 0.00175 + 0.0004 * j, hair, H.tint(hair, ray, 0.66), {
            root: 0.047,
            end: 0.11,
            n: 10,
            bend: 0.29,
          });
        }
      if (i > 5) {
        const medium = path.map(([x, y, z], j): V => [
          x * 0.94 - d * 0.009,
          y + 0.021 * (1 - j / 4),
          z * 0.91 + 0.005,
        ]);
        H.lock(medium, 0.046, hair, H.tint(hair, ray, 0.51), {
          root: 0.024,
          end: 0.06,
          flat: 0.9,
          n: 9,
        });
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.18 + i * 0.008;
      const lower =
        (lady ? 0.341 : cadet ? 0.118 : fox ? 0.238 : king ? 0.224 : 0.185) -
        i * (cadet ? 0.009 : 0.024);
      H.lock(
        [
          [d * (0.095 + i * 0.016), 0.192, 0.107 - i * 0.019],
          [d * (x - 0.015), 0.094, 0.135 - i * 0.015],
          [d * x, -0.012, 0.115 - i * 0.01],
          [d * (x + 0.005 * i), -lower * 0.61, 0.107 - i * 0.014],
          [
            d * (0.161 + i * (cadet ? 0.021 : 0.031)),
            -lower,
            0.139 - i * 0.027,
          ],
        ],
        0.024 + 0.0035 * i,
        hair,
        i % 2 ? ray : H.tint(hair, ray, 0.5),
        { groove: true, flat: 0.79, n: 15, bend: 0.58 },
      );
    }
    if (!king) {
      for (let i = 0; i < 4; i++) {
        const extent = 0.041 * i;
        const rise = fox ? 0.052 : cadet ? 0.097 : 0.109;
        H.lock(
          [
            [d * (0.019 + extent * 0.27), 0.207, 0.116],
            [d * (0.032 + extent * 0.68), 0.171, 0.163 - extent * 0.26],
            [d * (0.072 + extent * 0.78), 0.123, 0.185 - 0.4 * extent],
            [
              d * (0.092 + extent * 0.72),
              rise - 0.014 * i,
              0.199 - 0.58 * extent,
            ],
          ],
          0.025 + 0.0029 * i,
          hair,
          i === 2 ? ray : H.tint(hair, ray, 0.43),
          { root: 0.42, groove: true, n: 14, bend: 0.54 },
        );
      }
    }
    if (key === "bA") {
      // A narrower beard and split whiskers distinguish the astrologer from the cadet.
      for (let i = 0; i < 4; i++) {
        const x = 0.009 * i;
        H.lock(
          [
            [d * x, -0.184, 0.165],
            [d * (x + 0.009), -0.21, 0.176],
            [d * (x * 0.8 + 0.003), -0.253, 0.181],
            [d * (x * 0.53 + 0.009), -0.302 + 0.008 * i, 0.188 + 0.003 * i],
          ],
          0.012,
          hair,
          H.tint(hair, ray, 0.62),
          { root: 0.17, n: 10, groove: true },
        );
      }
      for (let i = 0; i < 2; i++)
        H.lock(
          [
            [d * 0.002, -0.097, 0.21],
            [d * 0.03, -0.103, 0.215],
            [d * 0.061, -0.115 - 0.005 * i, 0.199],
            [d * 0.088, -0.112 - 0.018 * i, 0.184],
          ],
          0.006,
          hair,
          ray,
          { root: 0.18, flat: 1, n: 11 },
        );
    }
    if (king) {
      const long = key === "bK" ? 0.57 : 0.483;
      for (let i = 0; i < 5; i++) {
        const x = 0.009 + 0.017 * i;
        H.lock(
          [
            [d * x, -0.156 + i * 0.002, 0.184 - x * 0.21],
            [d * (x + 0.012), -0.185, 0.194 - x * 0.22],
            [d * x, -0.213, 0.207 - x * 0.47],
            [d * (x - 0.02), -0.263 + 0.007 * i, 0.252 - x * 0.39],
          ],
          0.013,
          hair,
          H.tint(hair, ray, 0.43),
          { root: 0.36, groove: true, n: 11 },
        );
      }
      for (let i = 0; i < 8; i++) {
        const x = 0.016 * i;
        H.lock(
          [
            [d * x, -0.167 + x * 0.21, 0.161 - x * 0.27],
            [d * x * 1.04, -0.237 + x * 0.28, 0.217 - x * 0.53],
            [d * x * 0.8, -0.329 + x * 0.3, 0.238 - x * 0.37],
            [
              d * (x * 0.88 + 0.014 * sin(i * 2.3)),
              -long + x * 0.86 + 0.025 * (i % 3),
              0.217 - x * 0.27 + 0.017 * cos(i),
            ],
          ],
          0.022 + i * 0.001,
          hair,
          H.tint(hair, ray, 0.48 + 0.45 * (i % 2)),
          { groove: true, n: 15, flat: 0.92, bend: 0.94 },
        );
      }
      for (let i = 0; i < 4; i++) {
        H.lock(
          [
            [d * 0.001, -0.091 - i * 0.004, 0.205],
            [d * 0.035, -0.096 - i * 0.005, 0.22],
            [d * 0.091, -0.123 - i * 0.006, 0.201],
            [d * 0.142, -0.136 - i * 0.01, 0.176],
            [d * (0.179 + 0.008 * i), -0.105 - i * 0.014, 0.181 + 0.007 * i],
          ],
          0.011,
          hair,
          i % 2 ? ray : H.tint(hair, ray, 0.4),
          { root: 0.19, groove: true, n: 15, flat: 1 },
        );
      }
    }
  }
  if (king) {
    // Curved base beneath the beard, so small spaces between the locks do not expose the neck.
    H.surface(
      20,
      7,
      (u, v) => {
        const t = 2 * u - 1;
        return [
          t * (0.089 + 0.017 * v),
          -0.157 - 0.113 * v + 0.019 * t * t,
          0.186 +
            0.041 * v -
            t * t * (0.042 + 0.015 * v) -
            0.017 * (1 - v) ** 4,
        ];
      },
      H.tint(hair, ray, 0.21),
    );
  }
  if (key === "rK") {
    s.band(
      head,
      "bronze",
      [0, -0.305, 0.22],
      0.108,
      0.114,
      0.036,
      [1, 1, 0.52],
    );
    for (const y of [-0.285, -0.325])
      s.band(head, "metal", [0, y, 0.22], 0.118, 0.118, 0.006, [1, 1, 0.49]);
    s.gem(head, "jade", [0, -0.305, 0.279], [0.023, 0.024, 0.009]);
  }
  H.bake("locks", 0.49);
}
