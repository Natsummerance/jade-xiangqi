import * as T from "three";
import { Atelier, type V, sides } from "./atelier";
import { Relief, cos, sin, clamp, pulse, tau } from "./portrait/relief";
import { groom } from "./portrait/groom";

const cast = ["rK", "bK", "rA", "bA", "rP", "bP"];
const eyes = [0.06122, 0.05685, 0.05632, 0.05619, 0.05846, 0.05742];
type FaceData = {
  index: Uint16Array;
  uv: Uint16Array;
  heads: Int16Array[];
  poses: Float32Array[];
  skins: T.Texture[];
  palm: Int16Array;
  handIndex: Uint16Array;
};
let data: FaceData | undefined, ready: Promise<void> | undefined;
function parse(bytes: ArrayBuffer, skins: T.Texture[]): FaceData {
  const header = new DataView(bytes);
  if (header.getUint32(0) !== 0x4a485131) throw Error("Unknown head pack");
  const n = header.getUint32(4, true),
    m = header.getUint32(8, true);
  let at = 12;
  const index = new Uint16Array(bytes, at, m);
  at += 2 * m;
  const uv = new Uint16Array(bytes, at, 2 * n);
  at += 4 * n;
  const heads = cast.map(() => {
    const a = new Int16Array(bytes, at, 3 * n);
    at += 6 * n;
    return a;
  });
  const poses = Array.from({ length: 3 }, () => {
    const a = new Float32Array(3 * n);
    let count = header.getUint32(at, true);
    at += 4;
    while (count--) {
      const id = header.getUint16(at, true);
      at += 2;
      for (let i = 0; i < 3; i++, at += 2)
        a[id * 3 + i] = header.getInt16(at, true) / 96000;
    }
    return a;
  });
  const handCount = header.getUint32(at, true),
    handSize = header.getUint32(at + 4, true);
  at += 8;
  const handIndex = new Uint16Array(bytes, at, handSize);
  at += 2 * handSize;
  const palm = new Int16Array(bytes, at, handCount * 3);
  at += 6 * handCount;
  if (at !== bytes.byteLength) throw Error("Invalid head pack");
  return { index, uv, heads, poses, skins, palm, handIndex };
}
export function preparePortraits(base = "/art/") {
  if (!ready)
    ready = (async () => {
      const loader = new T.TextureLoader();
      const [bytes, ...skins] = await Promise.all([
        fetch(base + "court-v1.bin").then((r) => {
          if (!r.ok && r.status !== 0) throw Error("Head pack unavailable");
          return r.arrayBuffer();
        }),
        ...["cadet", "sovereign", "court"].map((k) =>
          loader.loadAsync(base + k + "-v1.webp"),
        ),
      ]);
      for (const map of skins) {
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 4;
      }
      data = parse(bytes, skins);
    })();
  return ready;
}

// Keep the brows, markings and the hairline on the underlying sculpt, not on
// a planar face card. Only front-facing samples participate in this lookup.
function depthField(p: Float32Array, ids: Uint16Array) {
  const bins: number[][] = Array.from({ length: 64 * 64 }, () => []);
  const grid = (x: number) =>
    Math.min(63, Math.max(0, Math.floor(32 + x * 120)));
  for (let i = 0; i < ids.length; i += 3) {
    const a = 3 * ids[i],
      b = 3 * ids[i + 1],
      c = 3 * ids[i + 2];
    if (Math.max(p[a + 2], p[b + 2], p[c + 2]) < 0.026) continue;
    const x0 = grid(Math.min(p[a], p[b], p[c])),
      x1 = grid(Math.max(p[a], p[b], p[c]));
    const y0 = grid(Math.min(p[a + 1], p[b + 1], p[c + 1])),
      y1 = grid(Math.max(p[a + 1], p[b + 1], p[c + 1]));
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) bins[x + y * 64].push(i);
  }
  return (x: number, y: number) => {
    let z = 0;
    for (const i of bins[grid(x) + 64 * grid(y)]) {
      const a = 3 * ids[i],
        b = 3 * ids[i + 1],
        c = 3 * ids[i + 2];
      const u = p[b] - p[a],
        v = p[b + 1] - p[a + 1],
        r = p[c] - p[a],
        s = p[c + 1] - p[a + 1],
        det = u * s - r * v;
      if (Math.abs(det) < 1e-11) continue;
      const f = ((x - p[a]) * s - (y - p[a + 1]) * r) / det,
        g = ((y - p[a + 1]) * u - (x - p[a]) * v) / det;
      if (f >= 0 && g >= 0 && f + g <= 1)
        z = Math.max(z, p[a + 2] * (1 - f - g) + p[b + 2] * f + p[c + 2] * g);
    }
    return z;
  };
}

function eyeBall(s: Atelier, head: T.Group, d: number, slot: number) {
  const radius = [0.0468, 0.0463, 0.0452, 0.0468, 0.0467, 0.0455][slot];
  const x = d * eyes[slot],
    y = 0.0014,
    z = 0.145;
  const eye = s.joint(head, "eye" + d, [x, y, z]);
  const iris = s.joint(eye, "iris" + d);
  const r = new Relief(iris);
  const edge = slot === 2 || slot === 5 ? 0.0194 : 0.0157;
  const point = (a: number, h: number, offset = 0): V => [
    h * cos(a),
    h * sin(a),
    Math.sqrt(Math.max(0, radius * radius - h * h)) + offset,
  ];
  r.oval(
    [0, 0, 0],
    [radius, radius, radius],
    (_u, _v, x, y, z) => {
      const t = clamp(0.92 - 11 * Math.abs(x) - 14 * Math.max(y, 0));
      return r
        .tint(0x956876, 0xfffbff, t)
        .multiplyScalar(
          (0.84 + z * 6) * (0.9 - clamp((y + 0.001) * 120) * 0.42),
        );
    },
    0,
    48,
  );
  const hue = [0xd57925, 0x70b7d3, 0xa94734, 0x397186, 0x945826, 0x26a9b0][
    slot
  ];
  r.surface(
    144,
    17,
    (u, v) => point(-tau * u, v * edge, 0.00059),
    (u, v) => {
      const fibres =
        sin(tau * u * 61 + v * 1.44) +
        0.6 * sin(tau * u * 104) +
        0.47 * cos(tau * u * 39 - v * 4);
      if (v < 0.51) return 0x090607;
      return r
        .tint(
          0x100d22,
          hue,
          (0.42 + 0.113 * fibres + 0.05 * sin(15 * v)) * clamp((1 - v) * 5),
        )
        .multiplyScalar(1 - 0.875 * sin(-u * tau));
    },
    true,
  );
  r.bake("iris", 0.22);
  const wet = new Relief(iris);
  wet.oval(
    [-0.006, 0.003, radius + 0.00067],
    [0.00325, 0.00271, 0.0011],
    0xfffffd,
    0,
    10,
  );
  wet.oval(
    [0.006, -0.005, radius + 0.00013],
    [0.00136, 0.0009, 0.00065],
    0xc6e7f6,
    0,
    8,
  );
  wet.bake("cornea", 0.09);
}

export function portrait3d(s: Atelier, head: T.Group, kind: string) {
  if (!data) return false;
  const code = (s.sun ? "r" : "b") + kind,
    slot = cast.indexOf(code);
  const girl = slot === 2 || slot === 5;
  const p = Float32Array.from(data.heads[slot], (v) => v / 96000);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(p, 3));
  geo.setAttribute("uv", new T.BufferAttribute(data.uv, 2, true));
  geo.setIndex(new T.BufferAttribute(data.index, 1));
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = data.poses.map(
    (a) => new T.BufferAttribute(a, 3),
  );
  geo.computeVertexNormals();
  const colors = new Float32Array(p.length);
  const c = new T.Color();
  for (let i = 0; i < p.length; i += 3) {
    const x = Math.abs(p[i]),
      y = p[i + 1],
      z = p[i + 2];
    const f = clamp((z - 0.075) * 14),
      socket = pulse((x - eyes[slot]) / 0.043) * pulse((y - 0.008) / 0.024);
    const cheeks = pulse((x - 0.09) / 0.049) * pulse((y + 0.055) / 0.032);
    const tint = cheeks * (girl ? 0.36 : 0.165);
    const occlusion = clamp(
      1 -
        0.265 * socket * f -
        0.24 * clamp((y - 0.045) * 10) -
        0.46 * clamp((-y - 0.153) * 12) -
        0.16 * clamp((0.105 - z) * 8),
    );
    c.setRGB(
      1.035 + 0.13 * tint,
      0.96 - 0.41 * tint,
      0.929 - 0.26 * tint,
    ).multiplyScalar(occlusion);
    c.toArray(colors, i);
  }
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  const m = new T.MeshStandardMaterial({
    color: [0xe7c1a5, 0xefe1d8, 0xf8e6df, 0xece0d4, 0xe4c6b2, 0xeee3e7][slot],
    vertexColors: true,
    map: data.skins[girl ? 2 : slot < 2 ? 1 : 0],
    roughness: 0.555,
  });
  m.userData.portrait = girl ? "lotus" : "sandal";
  const mesh = new T.Mesh(geo, m);
  mesh.name = "expression";
  mesh.castShadow = mesh.receiveShadow = true;
  head.add(mesh);
  const mouth = new Relief(head);
  mouth.oval(
    [0, girl ? -0.104 : -0.116, 0.167],
    [0.039, 0.015, 0.012],
    0x39151b,
    0,
    25,
  );
  mouth.bake("inner", 0.71);
  const front = depthField(p, data.index);
  for (const d of sides) eyeBall(s, head, d, slot);
  groom(s, head, code, front);
  return true;
}

// Curl the four fingers along a diminishing-radius arc past the knuckles.
// The thumb opposes them; the heel stays fixed in the wrist's bind frame.
export function palm3d(s: Atelier, wrist: T.Group, d: number, kind: string) {
  if (!data) return false;
  const bare = kind === "A" || (!s.sun && kind === "P");
  const holding =
    kind === "K"
      ? d === 1
      : kind === "P"
        ? s.sun || d === -1
        : s.sun
          ? d === 1
          : d === -1;
  const p = Float32Array.from(data.palm, (v) => v / 96000);
  const delta = new Float32Array(p.length),
    color = new Float32Array(p.length);
  const base = new T.Color(
    bare ? (s.sun ? 0xf2c4aa : 0xefd2c2) : s.sun ? 0x431d25 : 0x172333,
  );
  for (let j = 0; j < p.length; j += 3) {
    const x = p[j],
      y = p[j + 1],
      z = p[j + 2];
    const thumb = clamp((-x - 0.025) * 36) * clamp((z - 0.007) * 57);
    const run = Math.max(0, -y - 0.086 + 0.19 * x);
    const angle = Math.min(2.42, run * (22 + 40 * x));
    const r = angle ? run / angle : 0;
    p[j] = x * d;
    delta[j] = d * thumb * 0.032;
    delta[j + 1] =
      (run - r * Math.sin(angle) + z * Math.sin(angle)) * (1 - thumb);
    delta[j + 2] =
      (r - z) * (1 - Math.cos(angle)) * (1 - thumb) + thumb * 0.015;
    const light =
      0.74 + 0.23 * clamp((-y + 0.004) / 0.068) + 0.065 * cos(93 * x);
    color[j] = light * base.r;
    color[j + 1] = light * base.g;
    color[j + 2] = light * base.b;
  }
  const idx = data.handIndex.slice();
  if (d > 0)
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i];
      idx[i] = idx[i + 2];
      idx[i + 2] = a;
    }
  const g = new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(idx, 1));
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setAttribute("color", new T.BufferAttribute(color, 3));
  g.computeVertexNormals();
  g.morphTargetsRelative = true;
  g.morphAttributes.position = [new T.BufferAttribute(delta, 3)];
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.67,
    side: T.DoubleSide,
  });
  m.userData.portrait = bare ? "palm" : "leather";
  const mesh = new T.Mesh(g, m);
  mesh.rotation.x = -0.636;
  mesh.name = "fingers" + d;
  mesh.userData.hold = holding
    ? kind === "P" && !s.sun
      ? 0.41
      : 0.895
    : 0.222;
  mesh.receiveShadow = mesh.castShadow = true;
  wrist.add(mesh);
  return true;
}
