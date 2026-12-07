import * as T from "three";

export const pi = Math.PI;
export type V = [number, number, number];
export type Paint = keyof typeof red;
const red = {
  coat: 0xb6211b,
  shade: 0x5c1620,
  silk: 0xff5526,
  metal: 0xffbf51,
  light: 0xffe29a,
  bronze: 0xac581f,
  ink: 0x21162a,
  hair: 0x341624,
  porcelain: 0xffe2a5,
  jade: 0x16877b,
  fire: 0xffe070,
  glow: 0xff5517,
  boot: 0x452231,
  dark: 0x170e1d,
  white: 0xfff4ca,
};
const black = {
  coat: 0x153657,
  shade: 0x10162f,
  silk: 0x168d99,
  metal: 0xcf9955,
  light: 0xffdf9f,
  bronze: 0x845239,
  ink: 0x111326,
  hair: 0xe3efff,
  porcelain: 0x80d3d2,
  jade: 0x22c6ac,
  fire: 0x93ffff,
  glow: 0x23decf,
  boot: 0x242838,
  dark: 0x070b1b,
  white: 0xf1faff,
};
export const sides = [-1, 1] as const;
const ball = new T.SphereGeometry(1, 32, 20);
const medium = new T.SphereGeometry(1, 20, 14);
const accent = new T.SphereGeometry(1, 13, 9);
const bead = new T.SphereGeometry(1, 9, 6);
const crystal = new T.OctahedronGeometry(1, 0);
const cube = new T.BoxGeometry(1, 1, 1);
const origin: V = [0, 0, 0];
const unit: V = [1, 1, 1];
type Batch = { pos: number[]; norm: number[]; col: number[]; idx: number[] };
const fresh = (): Batch => ({ pos: [], norm: [], col: [], idx: [] });
const vertex = new T.Vector3();
const quaternion = new T.Quaternion();
const spin = new T.Euler();
const transform = new T.Matrix4();
const normal = new T.Matrix3();
const scale = new T.Vector3();

/** Assemble the enamel, gilding and light of each articulated joint into at most three draws. */
export class Atelier {
  readonly root = new T.Group();
  private table = new Map<T.Group, Batch[]>();
  private palette: Record<Paint, T.Color>;
  readonly mats = [
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.47,
      metalness: 0.1,
      side: T.DoubleSide,
    }),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.29,
      metalness: 0.54,
      side: T.DoubleSide,
    }),
    new T.ShaderMaterial({
      vertexColors: true,
      toneMapped: false,
      side: T.DoubleSide,
      vertexShader: `
        varying vec3 radiance;
        void main(){
          vec4 eye = modelViewMatrix * vec4(position,1.);
          vec3 n = normalize(normalMatrix * normal);
          float edge = pow(1.-abs(dot(n,normalize(-eye.xyz))),2.);
          float glint = pow(max(0.,dot(n,normalize(vec3(-.5,.62,1.)))),12.);
          radiance = color*(.79+.37*n.y)+(.57*edge+.93*glint)*mix(color,vec3(1.),.64);
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        varying vec3 radiance;
        void main(){
          gl_FragColor=vec4(radiance,1.);
          #include <colorspace_fragment>
        }`,
    }),
  ];
  constructor(readonly sun: boolean) {
    this.palette = Object.fromEntries(
      Object.entries(sun ? red : black).map(([k, c]) => [k, new T.Color(c)]),
    ) as Record<Paint, T.Color>;
  }
  joint(parent: T.Group, name: string, at: V = origin) {
    const g = new T.Group();
    g.name = name;
    g.position.set(...at);
    parent.add(g);
    this.table.set(g, [fresh(), fresh(), fresh()]);
    return g;
  }
  pour(
    g: T.Group,
    p: Paint,
    geo: T.BufferGeometry,
    at: V = origin,
    size: V = unit,
    angle: V = origin,
  ) {
    const type =
      p === "fire" || p === "glow"
        ? 2
        : p === "metal" || p === "light" || p === "bronze" || p === "jade"
          ? 1
          : 0;
    const c = this.palette[p],
      b = this.table.get(g)![type];
    transform.compose(
      vertex.set(...at),
      quaternion.setFromEuler(spin.set(...angle)),
      scale.set(...size),
    );
    normal.getNormalMatrix(transform);
    const pos = geo.getAttribute("position"),
      norm = geo.getAttribute("normal");
    const base = b.pos.length / 3;
    for (let i = 0; i < pos.count; ++i) {
      vertex.fromBufferAttribute(pos, i).applyMatrix4(transform);
      b.pos.push(vertex.x, vertex.y, vertex.z);
      vertex.fromBufferAttribute(norm, i).applyMatrix3(normal).normalize();
      b.norm.push(vertex.x, vertex.y, vertex.z);
      b.col.push(c.r, c.g, c.b);
    }
    if (geo.index)
      for (let i = 0; i < geo.index.count; ++i)
        b.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < pos.count; ++i) b.idx.push(base + i);
  }
  finish() {
    for (const [g, batches] of this.table) {
      batches.forEach((b, i) => {
        if (!b.pos.length) return;
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(b.pos, 3));
        geo.setAttribute("normal", new T.Float32BufferAttribute(b.norm, 3));
        geo.setAttribute("color", new T.Float32BufferAttribute(b.col, 3));
        geo.setIndex(b.idx);
        const mesh = new T.Mesh(geo, this.mats[i]);
        mesh.castShadow = i !== 2;
        mesh.receiveShadow = i !== 2;
        g.add(mesh);
      });
    }
    return this.root;
  }
  oval(g: T.Group, p: Paint, at: V, r: V, ang: V = origin) {
    const diameter = Math.max(...r);
    this.pour(
      g,
      p,
      diameter < 0.055
        ? bead
        : diameter < 0.095
          ? accent
          : diameter < 0.174
            ? medium
            : ball,
      at,
      r,
      ang,
    );
  }
  gem(g: T.Group, p: Paint, at: V, r: V, ang: V = origin) {
    this.pour(g, p, crystal, at, r, ang);
  }
  block(g: T.Group, p: Paint, at: V, d: V, ang: V = origin) {
    this.pour(g, p, cube, at, d, ang);
  }
  hoop(
    g: T.Group,
    p: Paint,
    at: V,
    r: number,
    w: number,
    angle: V = origin,
    aspect: V = unit,
    arc = 2 * pi,
  ) {
    this.pour(
      g,
      p,
      new T.TorusGeometry(
        r,
        w,
        w < 0.008 ? 6 : 9,
        r > 0.18 ? 56 : r > 0.06 ? 32 : 20,
        arc,
      ),
      at,
      aspect,
      angle,
    );
  }
  band(
    g: T.Group,
    p: Paint,
    at: V,
    bottom: number,
    top: number,
    height: number,
    aspect: V = unit,
    ang: V = origin,
    n = 20,
  ) {
    this.pour(
      g,
      p,
      new T.CylinderGeometry(
        top,
        bottom,
        height,
        n === 20 && Math.max(top, bottom) > 0.12 ? 42 : n,
      ),
      at,
      aspect,
      ang,
    );
  }
  /** Tapered strips use a parallel-transport frame to avoid kinks in whiskers and hems. */
  curl(
    g: T.Group,
    p: Paint,
    points: V[],
    start: number,
    end = start,
    flatten: V = unit,
    steps = 10,
  ) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    const positions: number[] = [],
      idx: number[] = [],
      n = start > 0.023 ? 10 : start > 0.01 ? 8 : 6;
    const arc = path.getPoints(steps);
    const tangent = new T.Vector3(),
      a = new T.Vector3(),
      b = new T.Vector3();
    for (let i = 0; i <= steps; i++) {
      tangent
        .subVectors(arc[Math.min(steps, i + 1)], arc[Math.max(0, i - 1)])
        .normalize();
      if (i === 0)
        a.set(
          Math.abs(tangent.x) < 0.8 ? 1 : 0,
          Math.abs(tangent.x) < 0.8 ? 0 : 1,
          0,
        );
      b.crossVectors(tangent, a).normalize();
      a.crossVectors(b, tangent).normalize();
      const w = start + (end - start) * (i / steps);
      for (let k = 0; k < n; k++) {
        const theta = (k * 2 * pi) / n,
          cx = Math.cos(theta) * w,
          cy = Math.sin(theta) * w;
        positions.push(
          arc[i].x + (a.x * cx + b.x * cy) * flatten[0],
          arc[i].y + (a.y * cx + b.y * cy) * flatten[1],
          arc[i].z + (a.z * cx + b.z * cy) * flatten[2],
        );
        if (i < steps) {
          const u = i * n + k,
            v = i * n + ((k + 1) % n);
          idx.push(u, v, u + n, v, v + n, u + n);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    this.pour(g, p, geo);
  }
  /** Convex or concave cut-out, with a rolled edge and a lacquered face. */
  panel(
    g: T.Group,
    p: Paint,
    at: V,
    xy: [number, number][],
    depth: number,
    ang: V = origin,
  ) {
    const shape = new T.Shape(xy.map(([x, y]) => new T.Vector2(x, y)));
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: depth > 0.026 ? 3 : 1,
    });
    geo.translate(0, 0, -depth / 2);
    this.pour(g, p, geo, at, unit, ang);
  }
  /** A pleated mantle riding on its own shoulder pivot. */
  mantle(
    g: T.Group,
    p: Paint,
    y: number,
    width: number,
    height: number,
    back: number,
  ) {
    const pos: number[] = [],
      idx: number[] = [],
      n = 56,
      m = 20;
    const edge: V[] = [];
    for (let j = 0; j <= m; j++) {
      const t = j / m;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 - 1;
        const x = width * u * (0.58 + 0.42 * t);
        const z =
          -back * t * t -
          0.16 * (1 - u * u) -
          0.032 * Math.cos(5 * pi * u) * (0.25 + t);
        const v =
          y -
          height * t +
          0.09 * t * t * Math.cos(pi * u * 2) +
          0.06 * t * u * u;
        pos.push(x, v, z);
        if (i < n && j < m) {
          const k = j * (n + 1) + i;
          idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
        }
        if (j === m) edge.push([x, v, z]);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    this.pour(g, p, geo);
    this.curl(g, "metal", edge, 0.013, 0.013, unit, 32);
  }
}
