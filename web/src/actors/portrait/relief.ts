import * as T from "three";
import type { V } from "../atelier";

export const tau = 2 * Math.PI;
export const sin = Math.sin;
export const cos = Math.cos;
export const clamp = (a: number) => Math.max(0, Math.min(1, a));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const pulse = (x: number) => Math.exp(-x * x);
export type Pigment = number | T.Color;
type Sample = (u: number, v: number) => V;
type Glaze =
  | Pigment
  | ((u: number, v: number, x: number, y: number, z: number) => Pigment);

/** A single indexed surface per animated joint. Points are in the head's bind frame. */
export class Relief {
  private p: number[] = [];
  private c: number[] = [];
  private indices: number[] = [];
  private swatches = new Map<number, T.Color>();
  constructor(
    private joint: T.Group,
    private origin: V = [0, 0, 0],
  ) {}
  color(h: Pigment): T.Color {
    if (typeof h !== "number") return h;
    let c = this.swatches.get(h);
    if (!c) {
      c = new T.Color(h);
      this.swatches.set(h, c);
    }
    return c;
  }
  tint(a: Pigment, b: Pigment, t: number) {
    return this.color(a).clone().lerp(this.color(b), clamp(t));
  }
  surface(w: number, h: number, fn: Sample, glaze: Glaze, wrap = false) {
    const k = this.p.length / 3,
      stride = wrap ? w : w + 1;
    const [ox, oy, oz] = this.origin;
    for (let j = 0; j <= h; j++) {
      const v = j / h;
      for (let i = 0; i < stride; i++) {
        const u = i / w,
          [x, y, z] = fn(u, v);
        const c = this.color(
          typeof glaze === "function" ? glaze(u, v, x, y, z) : glaze,
        );
        this.p.push(x - ox, y - oy, z - oz);
        this.c.push(c.r, c.g, c.b);
        if (j < h && i < w) {
          const a = k + j * stride + i,
            b = i === stride - 1 ? a + 1 - stride : a + 1;
          this.indices.push(a, b, a + stride, b, b + stride, a + stride);
        }
      }
    }
  }
  oval(at: V, r: V, c: Glaze, ang = 0, n = 10) {
    const [x, y, z] = at,
      ca = cos(ang),
      sa = sin(ang);
    this.surface(
      n,
      Math.ceil(n * 0.62),
      (u, v) => {
        const a = tau * u,
          b = (v - 0.5) * Math.PI;
        const dx = r[0] * cos(b) * sin(a),
          dy = r[1] * sin(b);
        return [
          x + dx * ca - dy * sa,
          y + dx * sa + dy * ca,
          z + r[2] * cos(b) * cos(a),
        ];
      },
      c,
      true,
    );
  }
  /** Turned, tapering locks use a parallel-transport tangent frame.
   * A small corrugation along the shaft makes strands catch separate highlights. */
  lock(
    path: V[],
    r: number,
    ink: Pigment,
    tip: Pigment = ink,
    opts: {
      end?: number;
      root?: number;
      flat?: number;
      groove?: boolean;
      n?: number;
      bend?: number;
    } = {},
  ) {
    const {
      end = 0.018,
      root = 0.67,
      flat = 0.68,
      groove = false,
      n = 11,
      bend = 0,
    } = opts;
    const spline = new T.CatmullRomCurve3(path.map((q) => new T.Vector3(...q)));
    const axis = spline.getPoints(n);
    let a = new T.Vector3(1, 0, 0);
    const tangent = new T.Vector3(),
      b = new T.Vector3();
    const frames = axis.map((o, i) => {
      tangent
        .subVectors(axis[Math.min(n, i + 1)], axis[Math.max(i - 1, 0)])
        .normalize();
      if (Math.abs(a.dot(tangent)) > 0.965) a.set(0, 1, 0);
      b.crossVectors(tangent, a).normalize();
      a.crossVectors(b, tangent).normalize();
      return [a.clone(), b.clone()];
    });
    const count = groove ? 12 : r > 0.009 ? 8 : 5;
    this.surface(
      count,
      n,
      (u, v) => {
        const i = Math.round(v * n),
          o = axis[i],
          [a, b] = frames[i];
        const k = u * tau + bend * v;
        const width =
          (mix(root, end, v) + 0.53 * sin(v * Math.PI)) *
          r *
          (groove ? 1 + 0.065 * cos(k * 5 + v * 2) : 1);
        const x = cos(k) * width,
          y = sin(k) * width * flat;
        return [
          o.x + a.x * x + b.x * y,
          o.y + a.y * x + b.y * y,
          o.z + a.z * x + b.z * y,
        ];
      },
      (u, v) =>
        this.tint(
          ink,
          tip,
          0.06 + 0.62 * v + 0.18 * sin(v * Math.PI),
        ).multiplyScalar(
          groove
            ? 0.83 +
                0.17 * cos(tau * u * 5 + v * 2) +
                0.06 * cos(tau * u * 3 + v * 2)
            : 1,
        ),
      true,
    );
  }
  bake(name: string, rough = 0.63) {
    if (!this.p.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: rough,
      metalness: 0,
      side: T.DoubleSide,
    });
    m.userData.portrait = true;
    const mesh = new T.Mesh(geo, m);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.joint.add(mesh);
  }
}
