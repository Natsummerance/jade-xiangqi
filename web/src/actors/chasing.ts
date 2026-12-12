import * as T from "three";
import { Atelier, pi, sides, type V, type Paint } from "./atelier";
import { skin, rosette, tau } from "./filigree";
const { sin, cos } = Math;
// Convex enamel cells with raised wire partitions and curled ends. Surfaces
// and rims are evaluated in the same local frame to follow each joint.
function feather(
  s: Atelier,
  g: T.Group,
  origin: V,
  angle: number,
  r: number,
  d: number,
  index: number,
) {
  const c = cos(angle),
    h = sin(angle);
  const at = (u: number, v: number, z = 0): V => {
    const width = 0.21 * (0.04 + sin(pi * v) ** 0.72) * (u * 2 - 1);
    const x = v + 0.15 * sin(pi * v),
      y = width + 0.18 * v * v;
    return [
      origin[0] + d * r * (c * x - h * y),
      origin[1] + r * (h * x + c * y),
      origin[2] + r * (0.12 * sin(pi * u) * sin(pi * v) - 0.35 * v * v + z),
    ];
  };
  skin(
    s,
    g,
    index % 3 === 0 ? "jade" : index % 3 === 1 ? "coat" : "shade",
    8,
    15,
    at,
  );
  for (const edge of [0, 0.5, 1])
    s.curl(
      g,
      edge === 0.5 ? "metal" : "light",
      Array.from({ length: 8 }, (_, i) => at(edge, i / 7, 0.012)),
      r * (edge === 0.5 ? 0.013 : 0.023),
      0.00065,
      undefined,
      13,
    );
  for (const side of sides)
    for (let i = 1; i <= 4; i++) {
      const a = 0.1 + i * 0.123;
      s.curl(
        g,
        "metal",
        [
          at(0.5, a, 0.008),
          at(0.5 + 0.28 * side, a + 0.072, 0.01),
          at(0.5 + 0.47 * side, a + 0.19, 0.01),
        ],
        0.0012,
        0.0003,
        undefined,
        5,
      );
    }
}
export function crest(s: Atelier, g: T.Group, d: number, kind: string) {
  const lord = kind === "K";
  for (let j = 0; j < 5; j++) {
    const r =
      (lord ? 0.203 : kind === "P" ? 0.149 : 0.126) *
      (1 - 0.16 * Math.abs(2 - j));
    feather(
      s,
      g,
      [d * 0.094, 0.064 + j * 0.012, 0.108 - 0.019 * j],
      -0.08 + j * 0.235,
      r,
      d,
      j + (s.sun ? 0 : 1),
    );
  }
  const mid: V = [d * 0.071, 0.064, 0.158];
  rosette(s, g, mid, lord ? 0.068 : 0.055, 0, s.sun ? 9 : 6);
  // A double rope edge, with the counter-wound thread crossing over and under.
  for (const dir of sides) {
    const path = Array.from({ length: 49 }, (_, i): V => {
      const a = (i * tau) / 48,
        r = (lord ? 0.067 : 0.055) + dir * 0.0017 * sin(12 * a);
      return [
        mid[0] + r * cos(a),
        mid[1] + r * sin(a),
        mid[2] + 0.006 + dir * 0.0018 * cos(12 * a),
      ];
    });
    s.curl(
      g,
      dir === 1 ? "metal" : "light",
      path,
      0.0021,
      0.0021,
      undefined,
      86,
    );
  }
}
// A silk streamer has a continuous centreline. Rebuild the frame from
// arc lengths instead of scaling the cloth: raised edges never detach.
export function silk(s: Atelier, host: T.Group, kind: string) {
  const animal = "BN".includes(kind),
    artifact = "RC".includes(kind);
  for (const d of sides) {
    const at: V = animal
      ? [d * (kind === "N" ? 0.239 : 0.315), 0.171, -0.144]
      : artifact
        ? [
            d * (kind === "R" ? 0.32 : 0.231),
            kind === "R" ? 0.345 : 0.263,
            -0.159,
          ]
        : [d * 0.223, 0.354, -0.09];
    const knot = s.joint(host, "stream" + d, at);
    const len = kind === "K" ? 0.87 : animal ? 0.61 : artifact ? 0.57 : 0.72;
    const col: Paint = s.sun ? "coat" : "jade";
    s.hoop(knot, "metal", [0, 0, 0], 0.042, 0.006, [0.47, 0, 0]);
    for (let row = 0; row < 2; row++) {
      let prev = knot;
      const steps = 7,
        size = (len * (row ? 0.76 : 1)) / steps;
      for (let i = 0; i < steps; i++) {
        const j = s.joint(
          prev,
          "fold" + d + ":" + row + ":" + i,
          i ? [0, -size, 0] : [0, -0.029, 0],
        );
        const at = (u: number, v: number, z = 0): V => {
          const f = (i + v) / steps;
          return [
            (u - 0.5) *
              (0.055 + 0.043 * sin(pi * f) + 0.025 * f) *
              (row ? 0.67 : 1),
            -v * size,
            (0.003 + 0.007 * f) * sin(u * 13 + f * 15) + z,
          ];
        };
        skin(s, j, row ? "shade" : col, 14, 6, at);
        for (const edge of [0.06, 0.94])
          skin(s, j, "metal", 2, 6, (u, v) =>
            at(edge + 0.036 * (u - 0.5), v, 0.0014),
          );
        if (!row) {
          for (const side of sides)
            skin(s, j, "light", 2, 9, (u, v) =>
              at(
                0.5 + side * (0.22 * sin(pi * v) + 0.019 * (u - 0.5)),
                v,
                0.0018,
              ),
            );
          if (i === steps - 1)
            for (let k = 0; k < 9; k++) {
              const p = at(k / 8, 1);
              s.curl(
                j,
                k % 2 ? "metal" : col,
                [
                  p,
                  [p[0], p[1] - 0.019, p[2]],
                  [
                    p[0] * 1.26,
                    p[1] - 0.055 + 0.007 * sin(k * 2),
                    p[2] + 0.008 * sin(k),
                  ],
                ],
                0.0028,
                0.0004,
                undefined,
                5,
              );
            }
        }
        prev = j;
      }
    }
  }
}
// Batches merge each stream's panels after posing (see bindSilk).
export function gust(
  get: (name: string) => T.Group,
  kind: string,
  t: number,
  force: number,
  bow: number,
) {
  for (const d of sides)
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 7; i++) {
        const link = get("fold" + d + ":" + row + ":" + i);
        const w = t * tau * 1.42 - i * 0.84 + d * 0.54 + row * 0.7;
        const swing = 0.12 * sin(w) + 0.045 * sin(w * 2.17);
        link.rotation.set(
          (i ? 0 : 0.48 + row * 0.39) +
            swing +
            force * (i ? 0.042 : 0.48) -
            bow * 0.07,
          0.114 * cos(w + 0.3) * d + (i === 0 ? d * 0.21 : 0),
          d *
            ((i ? -0.035 : kind === "R" ? 0.42 : 0.59) +
              0.16 * cos(w * 0.89) +
              0.052 * force),
        );
      }
    }
}
type Panel = {
  frame: T.Group;
  positions: T.BufferAttribute;
  normals: T.BufferAttribute;
  start: number;
  distance: number;
};
type Batch = { panels: Panel[]; out: T.BufferGeometry; host: T.Group };
const batches = new WeakMap<T.Group, Batch[]>();
export function bindSilk(root: T.Group) {
  const host = root.getObjectByName("upper") as T.Group;
  const items: Batch[] = [];
  for (let material = 0; material < 2; material++) {
    const panels: Panel[] = [],
      pos: number[] = [],
      norm: number[] = [],
      color: number[] = [],
      index: number[] = [];
    let mat: T.Material | undefined;
    for (const d of sides)
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < 7; i++) {
          const g = host.getObjectByName(
            "fold" + d + ":" + row + ":" + i,
          ) as T.Group;
          const m = g.children.find(
            (o) =>
              o instanceof T.Mesh &&
              Number(o.material.metalness > 0.3) === material,
          ) as T.Mesh | undefined;
          if (!m) continue;
          const geo = m.geometry;
          const start = pos.length / 3;
          mat = m.material as T.Material;
          pos.push(...geo.attributes.position.array);
          norm.push(...geo.attributes.normal.array);
          color.push(...geo.attributes.color.array);
          for (const j of geo.index!.array) index.push(start + j);
          const distance = i
            ? -g.position.y
            : -g.children.find((x) => x instanceof T.Group)!.position.y;
          panels.push({
            frame: g,
            positions: geo.attributes.position as T.BufferAttribute,
            normals: geo.attributes.normal as T.BufferAttribute,
            start,
            distance,
          });
          g.remove(m);
          geo.dispose();
        }
    if (!mat) continue;
    const out = new T.BufferGeometry();
    out.setIndex(index);
    for (const [name, data] of [
      ["position", pos],
      ["normal", norm],
      ["color", color],
    ] as const) {
      const a = new T.Float32BufferAttribute(data, 3);
      if (name !== "color") a.setUsage(T.DynamicDrawUsage);
      out.setAttribute(name, a);
    }
    const mesh = new T.Mesh(out, mat);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.name = "silk";
    host.add(mesh);
    items.push({ panels, out, host });
  }
  batches.set(root, items);
}
const v = new T.Vector3(),
  w = new T.Vector3(),
  inverse = new T.Matrix4(),
  m = new T.Matrix4(),
  last = new T.Matrix4(),
  rot = new T.Matrix3(),
  rot0 = new T.Matrix3();
export function fitSilk(root: T.Group) {
  const items = batches.get(root);
  if (!items?.length) return;
  const host = items[0].host;
  for (const d of sides)
    host.getObjectByName("stream" + d)!.updateWorldMatrix(true, true);
  // At the ends of the reveal, the entire actor can have zero scale.
  // Inverting that transform would write 0/0 into every silk panel.
  if (Math.abs(host.matrixWorld.determinant()) < 1e-12) return;
  inverse.copy(host.matrixWorld).invert();
  for (const { panels, out } of items) {
    const p = out.attributes.position,
      n = out.attributes.normal;
    for (const { frame, positions, normals, start, distance } of panels) {
      m.multiplyMatrices(inverse, frame.matrixWorld);
      last.multiplyMatrices(inverse, frame.parent!.matrixWorld);
      last.setPosition(m.elements[12], m.elements[13], m.elements[14]);
      rot.setFromMatrix4(m);
      rot0.setFromMatrix4(last);
      for (let i = 0; i < positions.count; i++) {
        const f = Math.min(1, Math.max(0, -positions.getY(i) / distance));
        v.fromBufferAttribute(positions, i);
        w.copy(v);
        v.applyMatrix4(last).lerp(w.applyMatrix4(m), f);
        p.setXYZ(start + i, v.x, v.y, v.z);
        v.fromBufferAttribute(normals, i);
        w.copy(v);
        v.applyMatrix3(rot0).lerp(w.applyMatrix3(rot), f).normalize();
        n.setXYZ(start + i, v.x, v.y, v.z);
      }
    }
    p.needsUpdate = n.needsUpdate = true;
  }
}

// Nested brocade collar, pleated scallops, throat toggle and horse caparison.
// The three layers share a cut, so the gold thread follows every raised fold.
export function adorn(s: Atelier, upper: T.Group, kind: string) {
  if ("KAP".includes(kind)) {
    const collar = (u: number, v: number, offset = 0): V => {
      const a = (u - 0.5) * 3.85,
        y = 0.354 + 0.066 * v - 0.041 * cos(a);
      const r = 0.197 - 0.041 * v + 0.004 * sin(34 * a) * sin(pi * v) + offset;
      return [r * sin(a), y, 0.027 + 0.821 * r * cos(a)];
    };
    skin(s, upper, "shade", 88, 10, collar);
    for (const v of [0.075, 0.18, 0.89])
      skin(s, upper, v === 0.89 ? "light" : "metal", 88, 2, (u, w) =>
        collar(u, v + 0.051 * w, 0.002),
      );
    for (let i = 0; i < 21; i++)
      for (const d of sides)
        skin(s, upper, i % 3 ? "metal" : "silk", 2, 10, (u, v) =>
          collar(
            (i + 0.5 + 0.35 * d * sin(pi * v) + 0.044 * (u - 0.5)) / 21,
            0.21 + 0.61 * v,
            0.0025,
          ),
        );
    rosette(s, upper, [0, 0.332, 0.198], 0.035, 0, 6);
  } else if (kind === "B" || kind === "N") {
    const horse = kind === "N",
      x = horse ? 0.284 : 0.366;
    for (const d of sides) {
      for (let i = 0; i < 7; i++) {
        const z = -0.41 + 0.076 * i;
        const curve = (u: number, v: number, h = 0): V => [
          d *
            (x +
              0.016 +
              0.014 * sin(pi * v) +
              0.012 * sin(pi * u) -
              0.029 * v * v +
              h -
              0.043 * (i / 6 - 0.51) ** 2),
          0.042 -
            v * (horse ? 0.21 : 0.274) -
            0.038 * sin(u * pi) -
            0.063 * sin((pi * i) / 6),
          z + 0.079 * u,
        ];
        skin(s, upper, i % 2 === 0 ? "shade" : "coat", 12, 14, curve);
        for (const e of [0.12, 0.89])
          skin(s, upper, "metal", 12, 2, (u, v) =>
            curve(u, e + 0.037 * v, 0.002),
          );
        for (const j of sides)
          skin(s, upper, "light", 2, 14, (u, v) =>
            curve(
              0.5 + 0.375 * j * sin(pi * v) + 0.035 * (u - 0.5),
              0.16 + 0.69 * v,
              0.002,
            ),
          );
        const p = curve(0.5, 0.97);
        s.oval(upper, "metal", p, [0.012, 0.012, 0.012]);
        s.gem(
          upper,
          i % 2 ? "jade" : "light",
          [p[0], p[1] - 0.031, p[2]],
          [0.012, 0.024, 0.012],
        );
      }
    }
  } else if (kind === "R") {
    for (const d of sides)
      for (const f of sides) {
        const hub = upper.parent!.getObjectByName(
          "wheel" + d + ":" + f,
        ) as T.Group;
        rosette(s, hub, [0.112 * d, 0, 0], 0.069, d, 12);
        for (let j = 0; j < 16; j++) {
          const a = (tau * j) / 16;
          const sweep = (u: number, v: number): V => {
            const r = 0.092 + v * 0.073,
              b = a + 0.159 * sin(v * pi) + u * 0.135;
            return [
              d * (0.049 + 0.011 * sin(v * pi) * sin(u * pi)),
              r * sin(b),
              r * cos(b),
            ];
          };
          skin(s, hub, j % 2 ? "bronze" : "metal", 5, 9, sweep);
        }
      }
  } else {
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      const scale = (u: number, v: number, offset = 0): V => {
        const b = a + (u - 0.5) * 0.248 * (0.12 + 0.86 * sin(pi * v) ** 0.56),
          r = 0.253 + 0.048 * v + 0.024 * sin(pi * u) * sin(pi * v) + offset;
        return [
          r * sin(b),
          0.135 + 0.144 * v - 0.024 * cos(u * tau),
          r * cos(b),
        ];
      };
      skin(s, upper, i % 2 ? "jade" : "shade", 8, 10, scale);
      for (const e of [0.086, 0.89])
        skin(s, upper, "metal", 2, 12, (u, v) =>
          scale(e + 0.034 * u, v, 0.002),
        );
      s.gem(upper, "light", scale(0.5, 0.55, 0.007), [0.009, 0.018, 0.009]);
    }
  }
}
