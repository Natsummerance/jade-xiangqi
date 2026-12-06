import * as T from "three";
import { pi } from "./atelier";

interface Ritual {
  burst: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  sun: boolean;
  kind: number;
  seal: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  pulse: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  trails: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  sparks: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  seeds: Float32Array;
}
const rituals = new WeakMap<T.Group, Ritual>();
const tau = 2 * pi;
const N = 97,
  sections = 40,
  ribbons = 6;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function etching(sun: boolean, kind: number) {
  const pos: number[] = [],
    idx: number[] = [];
  function arc(r: number, w: number, start = 0, end = tau, n = 96) {
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n,
        x = Math.sin(a),
        z = Math.cos(a),
        u = pos.length / 3;
      pos.push((r - w) * x, 0, (r - w) * z, (r + w) * x, 0, (r + w) * z);
      if (i < n) idx.push(u, u + 1, u + 2, u + 2, u + 1, u + 3);
    }
  }
  arc(0.839, 0.008);
  arc(0.798, 0.004);
  arc(0.524, 0.009);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    // Trigrams, bound to the moving token's outer circle.
    for (let j = 0; j < 3; j++) {
      const r = 0.579 + j * 0.076;
      if (i & (1 << j)) arc(r, 0.017, a - 0.199, a + 0.199, 6);
      else {
        arc(r, 0.017, a - 0.199, a - 0.037, 3);
        arc(r, 0.017, a + 0.037, a + 0.199, 3);
      }
    }
    arc(0.946, 0.029, a - 0.014, a + 0.014, 1);
    arc(0.915, 0.008, a + 0.051, a + 0.732, 12);
    for (let j = 0; j < 6; j++)
      arc(0.876, 0.014, a + 0.09 + j * 0.12, a + 0.098 + j * 0.12, 1);
    arc(0.432, 0.017, a - 0.285, a + 0.168, 7);
  }
  for (let i = 0; i < kind + 3; i++) {
    const a = (i * tau) / (kind + 3),
      u = pos.length / 3;
    for (const [angle, r] of [
      [a, 0.416],
      [a + 0.22, 0.237],
      [a, 0.089],
      [a - 0.22, 0.237],
    ])
      pos.push(Math.sin(angle) * r, 0, Math.cos(angle) * r);
    idx.push(u, u + 1, u + 2, u + 2, u + 3, u);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: sun ? 0xffca57 : 0x73fff1,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
}

function streaks(sun: boolean) {
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(
    new Float32Array(ribbons * (sections + 1) * 3 * 3),
    3,
  );
  const c = new T.Color(),
    col: number[] = [],
    idx: number[] = [];
  for (let j = 0; j < ribbons; j++)
    for (let i = 0; i <= sections; i++) {
      const t = i / sections;
      c.setHex(
        j % 2 === 0 ? (sun ? 0xff631e : 0x16aeed) : sun ? 0xffdc63 : 0x77ffca,
      );
      col.push(0, 0, 0, c.r * t, c.g * t, c.b * t, 0, 0, 0);
      if (i < sections) {
        const u = (j * (sections + 1) + i) * 3;
        idx.push(
          u,
          u + 1,
          u + 3,
          u + 1,
          u + 4,
          u + 3,
          u + 1,
          u + 2,
          u + 4,
          u + 2,
          u + 5,
          u + 4,
        );
      }
    }
  geo.setAttribute("position", pos.setUsage(T.DynamicDrawUsage));
  geo.setIndex(idx);
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
function motes(sun: boolean) {
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(N * 3), 3).setUsage(
      T.DynamicDrawUsage,
    ),
  );
  geo.setAttribute(
    "radius",
    new T.BufferAttribute(new Float32Array(N), 1).setUsage(T.DynamicDrawUsage),
  );
  // World-space point diameters take the renderer's actual viewport into account.
  const mat = new T.ShaderMaterial({
    uniforms: {
      color: { value: new T.Color(sun ? 0xff9129 : 0x1ce6f8) },
      scale: { value: 500 },
    },
    vertexShader: `
      attribute float radius;
      uniform float scale;
      void main(){
        vec4 view = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(radius*scale*projectionMatrix[1][1]/max(.01,gl_Position.w),0.,224.);
      }`,
    fragmentShader: `
      uniform vec3 color;
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float d=length(p);
        if(d>1.)discard;
        float flare=pow(max(0.,1.-sqrt(p.x*p.y)*3.),4.)*(1.-d);
        float glow=pow(1.-d,4.);
        float core=pow(1.-d,12.);
        gl_FragColor=vec4(mix(color,vec3(1.),core),.8*glow+flare+core);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const o = new T.Points(geo, mat),
    view = new T.Vector4();
  o.frustumCulled = false;
  o.onBeforeRender = (renderer) => {
    mat.uniforms.scale.value = renderer.getCurrentViewport(view).w * 0.5;
  };
  return o;
}

/** A cut-paper sunburst in the vertical plane of contact. */
function chrysanthemum(sun: boolean) {
  const pos: number[] = [],
    colors: number[] = [];
  const core = new T.Color(sun ? 0xffda69 : 0xacffff);
  const rim = new T.Color(sun ? 0xff6330 : 0x008eb2);
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32;
    const h = 0.62 + 0.456 * (0.5 + 0.5 * Math.sin(i * 97.432));
    const w = i % 4 === 0 ? 0.043 : 0.018;
    const radial = (angle: number, r: number, c: T.Color) => {
      pos.push(0, r * Math.sin(angle), r * Math.cos(angle));
      colors.push(c.r, c.g, c.b);
    };
    radial(a, 0.091 + 0.166 * (i % 3), core);
    radial(a + w, h * 0.58, core);
    radial(a, h, rim);
    radial(a, h, rim);
    radial(a - w, h * 0.62, core);
    radial(a, 0.091 + 0.166 * (i % 3), core);
    if (i % 2 === 0) {
      radial(a, 0.419, rim);
      radial(a + 0.17, 0.464, core);
      radial(a + 0.029, 0.463, core);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const b = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  b.position.set(0, 0.812, 0.546);
  return b;
}

export function createFX(code: string): T.Group {
  const sun = code[0] === "r",
    kind = Math.max(0, "KABNRCP".indexOf(code[1]));
  const seal = etching(sun, kind),
    pulse = new T.Mesh(
      new T.RingGeometry(0.955, 1, 80),
      new T.MeshBasicMaterial({
        color: sun ? 0xffd975 : 0x7feaff,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        toneMapped: false,
        blending: T.AdditiveBlending,
      }),
    );
  pulse.rotation.x = -pi / 2;
  seal.position.y = 0.042;
  pulse.position.y = 0.072;
  const sparks = motes(sun),
    trails = streaks(sun),
    root = new T.Group();
  root.name = "aura:" + code;
  const burst = chrysanthemum(sun);
  root.add(seal, trails, pulse, sparks, burst);
  // Fixed seeds keep sparks locked to the same frame when a replay is paused.
  const seeds = new Float32Array(N * 3);
  let state = (kind + 1) * 123789 + (sun ? 319 : 79);
  for (let i = 0; i < seeds.length; i++) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    seeds[i] = state / 4294967296;
  }
  rituals.set(root, { sun, kind, seal, pulse, sparks, trails, seeds, burst });
  poseFX(root, 0, false);
  return root;
}

export function poseFX(
  root: T.Group,
  progress: number,
  capture: boolean,
): void {
  const fx = rituals.get(root);
  if (!fx) return;
  const { sun, kind, seal, pulse, sparks, trails, seeds, burst } = fx;
  const t = clamp(progress),
    dir = sun ? 1 : -1;
  const power = clamp(t * 6) * clamp((1 - t) * 6),
    flash = Math.exp(-(((t - 0.653) / 0.048) ** 2));
  const wave = clamp((t - 0.621) / 0.334);
  const bloom = clamp((t - 0.616) / 0.187);
  burst.visible = capture && bloom > 0 && bloom < 1;
  burst.scale.setScalar(0.12 + 0.977 * (1 - (1 - bloom) ** 3));
  burst.material.opacity = Math.sin(pi * bloom ** 0.548);
  burst.rotation.x = dir * bloom * 0.296;
  seal.scale.setScalar(
    (0.65 + kind * 0.012 + 0.055 * Math.sin(t * pi)) * (0.65 + 0.35 * power) +
      (capture ? 0.096 * flash : 0),
  );
  seal.rotation.y = t * pi * dir;
  seal.material.opacity = 0.827 * power;
  pulse.material.opacity = (capture ? 1 : 0.54) * Math.sin(pi * wave ** 0.56);
  pulse.scale.setScalar(
    0.125 + (capture ? 1.419 : 0.86) * (1 - (1 - wave) ** 3),
  );
  const line = trails.geometry.getAttribute("position") as T.BufferAttribute;
  trails.material.opacity = power * (capture ? 0.88 : 0.71);
  for (let j = 0; j < ribbons; j++)
    for (let i = 0; i <= sections; i++) {
      const u = i / sections,
        a =
          dir * (t * tau * (1.19 + kind * 0.055) + u * (j % 2 ? 2.47 : 3.58)) +
          (tau * j) / ribbons;
      const w = (j % 2 ? 0.041 : 0.093) * Math.sin(pi * u ** 1.65) * power;
      let r =
        0.496 +
        0.059 * Math.cos(t * 10 + j) +
        0.096 * (1 - u) +
        (capture ? 0.372 * flash : 0);
      const x = Math.sin(a),
        z = Math.cos(a);
      let y =
        0.166 +
        0.816 * u +
        0.371 * Math.sin(a + j * 0.347) * u +
        (j % 3) * 0.089;
      if (kind === 0) {
        y = 0.185 + u * 0.68 + (j % 3) * 0.186 + 0.143 * Math.sin(2 * a);
        r += 0.049 * Math.sin(5 * a);
      }
      if (kind === 1) {
        r += 0.119 * Math.sin(3 * a);
        y = 0.362 + 0.412 * u + 0.419 * Math.sin(a + j * 0.22);
      }
      if (kind === 2) {
        y *= 0.72;
        r += 0.046 * Math.cos(4 * a);
      }
      if (kind === 3) {
        y += u * 0.26;
        r -= 0.146 * u;
      }
      if (kind === 4) {
        y = 0.11 + 0.143 * (j % 3) + 0.163 * u + 0.122 * Math.sin(2 * a);
        r += 0.124 * (1 - u);
      }
      if (kind === 5) {
        r += 0.15 * (1 - u);
        y = 0.069 + u * (1.19 + 0.31 * Math.sin(a));
      }
      if (kind === 6) {
        r -= 0.05 * u;
        y *= 0.818;
      }
      const b = (j * (sections + 1) + i) * 3;
      line.setXYZ(b, x * (r - w), y - w, z * (r - w));
      line.setXYZ(b + 1, x * r, y, z * r);
      line.setXYZ(b + 2, x * (r + w), y + w, z * (r + w));
    }
  line.needsUpdate = true;
  const pos = sparks.geometry.getAttribute("position") as T.BufferAttribute;
  const radius = sparks.geometry.getAttribute("radius") as T.BufferAttribute;
  for (let i = 0; i < N - 1; i++) {
    const k = seeds[i * 3],
      m = seeds[i * 3 + 1],
      n = seeds[i * 3 + 2];
    const erupt = capture && i >= 44;
    const p = erupt
      ? clamp((t - 0.62 - m * 0.055) * 3.6)
      : (m + t * (0.956 + n)) % 1;
    const a = tau * k + (erupt ? 0 : dir * (t * 2.9 + p * 0.42));
    const r = erupt
      ? 0.137 + (1 - (1 - p) ** 3) * (0.558 + 0.714 * n)
      : 0.308 + n * 0.418 + 0.076 * Math.cos(p * 6);
    const h = erupt
      ? 0.394 + (0.645 + n * 1.147) * Math.sin(p * pi)
      : 0.044 + 1.793 * p;
    pos.setXYZ(i, r * Math.sin(a), h, r * Math.cos(a));
    radius.setX(
      i,
      power * (0.076 + 0.184 * n) * (erupt ? 1.55 : 1) * Math.sin(p * pi),
    );
  }
  pos.setXYZ(N - 1, 0, 0.624, 0.382);
  radius.setX(N - 1, (capture ? 3.5 : 1.02) * flash * power);
  radius.needsUpdate = pos.needsUpdate = true;
  sparks.visible = power > 0.005;
}
