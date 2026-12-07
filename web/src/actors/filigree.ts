import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  CatmullRomCurve3,
  type Group,
} from "three";
import { Atelier, pi, sides, type Paint, type V } from "./atelier";

export const tau = 2 * pi;
export const { sin, cos } = Math;
type Surface = (u: number, v: number) => V;
/** Ornament and its seam use the same parametric surface, even on a curved back. */
export function skin(
  s: Atelier,
  g: Group,
  col: Paint,
  nu: number,
  nv: number,
  at: Surface,
  wrap = false,
) {
  const p: number[] = [],
    ix: number[] = [],
    cols = wrap ? nu : nu + 1;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i < cols; i++) {
      p.push(...at(i / nu, j / nv));
      if (j < nv && i < nu) {
        const a = j * cols + i,
          b = j * cols + ((i + 1) % cols);
        ix.push(a, b, a + cols, b, b + cols, a + cols);
      }
    }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(p, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  s.pour(g, col, geo);
}
export function line(
  s: Atelier,
  g: Group,
  c: Paint,
  f: (u: number) => V,
  r: number,
  end = r,
  n = 14,
) {
  s.curl(
    g,
    c,
    Array.from({ length: n + 1 }, (_, i) => f(i / n)),
    r,
    end,
    [1, 1, 1],
    n,
  );
}
/** A concave section flowing into a convex one, without an ellipsoid seam. */
export function loft(
  s: Atelier,
  g: Group,
  c: Paint,
  sections: [number, number, number, number][],
  forward = false,
  n = 28,
) {
  const spine = new CatmullRomCurve3(
    sections.map(([axis, mid, rx]) => new Vector3(axis, mid, rx)),
  );
  const widths = new CatmullRomCurve3(
    sections.map(([axis, mid, , r]) => new Vector3(axis, mid, r)),
  );
  const m = 4 * (sections.length - 1),
    points = spine.getPoints(m),
    sizes = widths.getPoints(m);
  skin(
    s,
    g,
    c,
    n,
    m,
    (u, v) => {
      const i = Math.round(m * v),
        q = points[i],
        x = sin(u * tau) * q.z,
        r = cos(u * tau) * sizes[i].z;
      return forward ? [x, q.y + r, q.x] : [x, q.x, q.y + r];
    },
    true,
  );
}
/** Tapered locks, crests and petals. Ridges follow the bent profile, not a flat decal. */
export function flume(
  s: Atelier,
  g: Group,
  c: Paint,
  path: V[],
  width: number,
  normal: V,
  edge: Paint,
  quality = 13,
) {
  const curve = new CatmullRomCurve3(path.map((p) => new Vector3(...p)));
  const face = new Vector3(...normal).normalize(),
    q = quality;
  const frames = curve.getPoints(q).map((p, i) => {
    const t = i / q,
      d = curve.getTangent(t);
    const b = d.clone().cross(face).normalize(),
      a = b.clone().cross(d).normalize();
    const w =
      width *
      (0.045 + 0.97 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.64)) *
      (1 - 0.39 * t);
    return (u: number, z: number) =>
      p
        .clone()
        .addScaledVector(b, u * w)
        .addScaledVector(a, z * w)
        .toArray() as V;
  });
  skin(
    s,
    g,
    c,
    10,
    q,
    (u, t) => frames[Math.round(t * q)](sin(tau * u), cos(tau * u) * 0.427),
    true,
  );
  for (const d of sides) {
    line(
      s,
      g,
      d < 0 ? edge : c,
      (t) => frames[Math.round(t * q)](d * 0.31, 0.414),
      width * 0.081,
      0.0009,
      q,
    );
  }
}
/** A circular brocade appliqué facing +z, or the side of a saddle (+/-x). */
export function rosette(
  s: Atelier,
  g: Group,
  at: V,
  r: number,
  side = 0,
  petals = 8,
) {
  const local = (x: number, y: number, z: number): V =>
    side
      ? [at[0] + z * r * side, at[1] + y * r, at[2] + x * r]
      : [at[0] + x * r, at[1] + y * r, at[2] + z * r];
  const ang: V = [0, (side * pi) / 2, 0];
  s.hoop(g, "bronze", at, r, 0.074 * r, ang);
  for (let i = 0; i < petals; i++) {
    const a = (i * tau) / petals,
      pt = (l: number, w: number, h: number) =>
        local(l * sin(a) + w * cos(a), l * cos(a) - w * sin(a), h);
    skin(s, g, i % 2 ? "metal" : "light", 6, 8, (u, v) =>
      pt(
        0.14 + 0.82 * v,
        (u - 0.5) * 0.51 * sin(pi * v),
        0.09 + 0.13 * sin(pi * v) * sin(pi * u),
      ),
    );
  }
  s.oval(g, "metal", local(0, 0, 0.09), [0.38 * r, 0.38 * r, 0.157 * r], ang);
  s.gem(g, "jade", local(0, 0, 0.21), [0.29 * r, 0.347 * r, 0.23 * r], ang);
}
export function pendant(s: Atelier, g: Group, [x, y, z]: V, h: number) {
  s.oval(g, "metal", [x, y, z], [0.018, 0.022, 0.018]);
  s.gem(g, "jade", [x, y - h * 0.21, z], [0.027, h * 0.18, 0.027]);
  s.band(g, "light", [x, y - h * 0.42, z], 0.023, 0.017, 0.019);
  for (let j = 0; j < 7; j++) {
    const a = (tau * j) / 7;
    s.curl(
      g,
      j % 3 ? "silk" : "coat",
      [
        [x + 0.011 * sin(a), y - h * 0.44, z + 0.011 * cos(a)],
        [x + 0.016 * sin(a), y - h * 0.68, z + 0.016 * cos(a)],
        [x + 0.026 * sin(a), y - h, z + 0.026 * cos(a) - h * 0.16],
      ],
      0.008,
      0.006,
      [1, 1, 1],
      5,
    );
  }
}
