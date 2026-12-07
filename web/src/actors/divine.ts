import * as T from "three";

const { sin, cos, PI } = Math;
const { smoothstep } = T.MathUtils;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const rnd = (k: number) => {
  const x = sin(387.7 * k + 15.37) * 2826.1;
  return x - Math.floor(x);
};
const N = 48;
const V = T.Vector3;

/** One dynamic strip for the core and six streamers. The tapered highlights
 * run with the brush stroke rather than with the camera or frame rate. */
class Stream {
  mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private attr: T.BufferAttribute;
  private p = new V();
  constructor(sun: boolean) {
    const g = new T.BufferGeometry(),
      tex: number[] = [],
      indices: number[] = [];
    for (let j = 0; j < 7; j++)
      for (let i = 0; i <= N; i++) {
        const a = 2 * (i + j * (N + 1));
        tex.push(i / N, 0, i / N, 1);
        if (i < N) indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    this.attr = new T.BufferAttribute(
      new Float32Array(tex.length * 1.5),
      3,
    ).setUsage(T.DynamicDrawUsage);
    g.setIndex(indices);
    g.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
    g.setAttribute("position", this.attr);
    const m = new T.ShaderMaterial({
      depthWrite: false,
      side: T.DoubleSide,
      transparent: true,
      uniforms: {
        t: { value: 0 },
        power: { value: 1 },
        hot: { value: new T.Color(sun ? 0xffc421 : 0x4cfff7) },
        cold: { value: new T.Color(sun ? 0xff2206 : 0x1745fa) },
      },
      vertexShader: `
      varying vec2 tex;
      void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec2 tex; uniform float t,power;uniform vec3 hot,cold;
      void main(){
        float d=tex.x,y=tex.y;
        float wav=sin(d*25.-t*47.)*.028+sin(d*71.-t*63.)*.012;
        float v=abs((y-.5+wav)*2.);
        float silk=pow(abs(sin(v*18.+d*6.-t*26.)),6.);
        float line=1.-smoothstep(.015,.23,v);
        float grain=(.7+.3*silk)*(.82+.18*sin(t*83.+v*17.-d*33.));
        vec3 col=mix(cold,hot,clamp((1.-v)*grain+.37*d,0.,1.));
        gl_FragColor=vec4(mix(col,vec3(1.,1.,.95),line),power*pow(d,.54)*(1.-smoothstep(.57,1.,v))*(.62+line*.32+silk*.19));
        #include <colorspace_fragment>
      }`,
    });
    this.mesh = new T.Mesh(g, m);
    this.mesh.name = "comet-stream";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }
  update(
    t: number,
    intensity: number,
    scale: number,
    coil: number,
    curve: (u: number, v: T.Vector3) => void,
  ) {
    const o = this.mesh;
    o.visible = intensity > 0.001;
    if (!o.visible) return;
    o.material.uniforms.t.value = t;
    o.material.uniforms.power.value = intensity;
    const p = this.p,
      attr = this.attr;
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        v = 1 - u;
      curve(u, p);
      for (let j = 0; j < 7; j++) {
        const n = 2 * (j * (N + 1) + i);
        const a = j * 2.4 + v * coil * 7.5 + t * coil * 24;
        const width =
          scale *
          (j === 0 ? 0.287 : 0.027 + 0.031 * rnd(j)) *
          (0.11 + 0.89 * sin(PI * u * 0.93));
        const spread = j
          ? scale * (0.18 + 0.43 * rnd(j)) * (0.51 + v * 0.86)
          : 0;
        const x = p.x + spread * cos(a),
          y = p.y + spread * sin(a),
          z = p.z + (j ? 0.26 * v * sin(a * 2) : 0);
        // Bias towards a world-up strip, but include the other two axes so that
        // neither the diving comet nor the rising disc becomes edge on.
        attr.setXYZ(n, x + width * 0.34, y + width, z + width * 0.76);
        attr.setXYZ(n + 1, x - width * 0.34, y - width, z - width * 0.76);
      }
    }
    attr.needsUpdate = true;
  }
}

function iris(sun: boolean) {
  const n = sun ? 16 : 12,
    positions: number[] = [],
    colors: number[] = [];
  const hot = new T.Color(sun ? 0xffd75b : 0x62ffef),
    rim = new T.Color(sun ? 0xff3407 : 0x314dff);
  const vertex = (a: number, r: number, c: T.Color) => {
    positions.push(sin(a) * r, cos(a) * r, 0);
    colors.push(c.r, c.g, c.b);
  };
  for (let j = 0; j < n; j++) {
    const a = (2 * PI * j) / n;
    // The red crest unfurls like plumage; the blue crest is a compass rose.
    const skew = sun ? 0.31 : 0;
    for (const [rad, angle] of [
      [1, 0.145],
      [0.85, 0.088],
    ]) {
      vertex(a, 0.6, rim);
      vertex(a - angle * 0.46, 0.76, hot);
      vertex(a + skew, rad, hot);
      vertex(a, 0.6, rim);
      vertex(a + angle, 0.72, hot);
      vertex(a + skew, rad, rim);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
}

/** Effects use board units in a frame centred on the landing square (+Z is
 * travel). No combat state, wall time, or frame history enters the simulation. */
export class DivineEffects {
  root = new T.Group();
  private plume: Stream;
  private crest: ReturnType<typeof iris>;
  private rings: T.Mesh<T.TorusGeometry, T.MeshBasicMaterial>[] = [];
  private core = new T.Group();
  private glow: T.Sprite;
  private stars: T.InstancedMesh<T.OctahedronGeometry, T.MeshBasicMaterial>;
  private pen = new T.Object3D();
  private dir: number;
  constructor(
    private sun: boolean,
    sky: boolean,
  ) {
    this.dir = sun ? 1 : -1;
    this.root.name = sky ? "celestial-descent" : "gate-crash";
    this.plume = new Stream(sun);
    this.crest = iris(sun);
    this.crest.name = "wind-crest";
    this.root.add(this.plume.mesh, this.crest, this.core);
    // A soft local halo avoids a full-frame bloom pass.
    const size = 128,
      c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!,
      light = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, "#ffffff");
    light.addColorStop(0.19, sun ? "#ffe87cfb" : "#7afffdfc");
    light.addColorStop(0.4, sun ? "#ff81078c" : "#18f3fb91");
    light.addColorStop(0.7, sun ? "#ff24032f" : "#4154fe2c");
    light.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, size, size);
    const fog = new T.CanvasTexture(c);
    fog.colorSpace = T.SRGBColorSpace;
    this.glow = new T.Sprite(
      new T.SpriteMaterial({
        map: fog,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.glow.scale.setScalar(1.58);
    this.core.add(this.glow);
    if (sky) {
      const gem = new T.Mesh(
        new T.IcosahedronGeometry(0.189, 2),
        new T.MeshBasicMaterial({ color: sun ? 0xfff0a8 : 0xcfffff }),
      );
      this.core.add(gem);
      this.core.name = "falling-star";
    }
    for (let i = 0; i < 4; i++) {
      const ring = new T.Mesh(
        new T.TorusGeometry(
          1,
          i === 0 ? 0.024 : 0.012,
          5,
          80,
          i === 0 ? PI * 2 : PI * 1.61,
        ),
        new T.MeshBasicMaterial({
          color: sun
            ? i % 2
              ? 0xff7621
              : 0xffdf75
            : i % 2
              ? 0x498aff
              : 0x9effff,
          transparent: true,
          depthWrite: false,
        }),
      );
      this.rings.push(ring);
      this.root.add(ring);
    }
    this.stars = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
      152,
    );
    this.stars.name = "wind-brush";
    const colors = sun
      ? [0xff370b, 0xff920e, 0xffdf61, 0xfffcdf]
      : [0x5245ff, 0x16dfff, 0x72ffdf, 0xf9ffff];
    for (let i = 0; i < this.stars.count; i++)
      this.stars.setColorAt(i, new T.Color(colors[i % colors.length]));
    this.stars.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.stars.frustumCulled = false;
    this.root.add(this.stars);
  }

  skyfall(t: number, source: T.Vector3, side: number) {
    const wind =
      smoothstep(t, 0.277, 0.446) * (1 - smoothstep(t, 0.661, 0.778));
    const lift =
      smoothstep(t, 0.303, 0.431) * (1 - smoothstep(t, 0.692, 0.806));
    const phase = clamp((t - 0.422) / 0.227);
    const q = phase * (0.72 + 0.28 * phase),
      wake = smoothstep(t, 0.62, 0.764);
    const path = (p: number, v: T.Vector3) => {
      const s = sin(PI * p);
      v.set(
        source.x * (1 - p) + 0.23 * this.dir * s,
        source.y * (1 - p) + 0.68 * p + (this.sun ? 1.41 : 1.1) * s,
        source.z * (1 - p),
      );
    };
    this.core.visible = wind > 0.001;
    path(q, this.core.position);
    this.core.scale.setScalar(
      (0.85 + sin(t * 120) * 0.035 + 0.29 * sin(phase * PI) + 0.92 * wake) *
        wind,
    );
    this.plume.update(
      t,
      wind * smoothstep(t, 0.423, 0.479),
      this.sun ? 1.06 : 0.98,
      this.dir,
      (u, o) => path(Math.max(0, q - (1 - u) * 0.72 * (1 - wake)), o),
    );
    this.crest.position.copy(source);
    this.crest.position.x -= side * 0.48;
    this.crest.position.z -= 0.52;
    this.crest.rotation.set(-0.08, side * 0.92, this.dir * t * 4);
    this.crest.scale.setScalar(lift * 1.16);
    this.crest.material.opacity = 0.71 * lift;
    for (const [i, ring] of this.rings.entries()) {
      const seed = i * 2.4;
      ring.position.copy(this.core.position);
      ring.rotation.set(
        this.sun ? 0.43 * sin(seed + t * 27) : i * 0.86 + t * 8,
        this.sun ? 0.38 * cos(seed + t * 27) : seed + t * 4.85,
        t * 17 + seed,
      );
      ring.scale.setScalar((0.202 + i * 0.046) * wind * (1 + wake * 3));
      ring.material.opacity = wind * (1 - wake);
    }
    this.draw(wind, (i, r, s, h, pen) => {
      const a = 2 * PI * (s * 3 + t * this.dir * 1.2),
        d = (r + t * 2.7) % 1;
      if (i < 52) {
        // Falling sparks from the levitating oracle stay separate from the comet.
        pen.position.copy(source);
        pen.position.x += cos(a) * (0.42 + h * 0.44);
        pen.position.z += sin(a) * (0.42 + h * 0.44) - 0.35;
        pen.position.y -= d * (0.56 + source.y * 0.83);
        const f = sin(PI * d) * (0.45 + h * 0.96);
        pen.scale.set(0.018 * f, 0.095 * f, 0.018 * f);
        pen.rotation.set(0, 0, 0.11 * sin(a));
      } else {
        path(Math.max(0, q - d * 0.6 * (1 - wake)), pen.position);
        const dist = (0.13 + 0.68 * d * h) * (0.4 + 0.6 * phase);
        pen.position.x += cos(a) * dist;
        pen.position.y += sin(a) * dist;
        pen.position.z += r * 0.13;
        const size = sin(PI * d) * (0.33 + 0.95 * h) * (0.38 + phase * 0.8);
        pen.scale.set(0.018 * size, 0.047 * size, 0.025 * size);
        pen.rotation.set(a, r, t * 12);
      }
    });
  }

  charge(
    t: number,
    z: number,
    air: number,
    disc: (p: number, out: T.Vector3) => void,
  ) {
    const sprint =
      smoothstep(t, 0.304, 0.471) * (1 - smoothstep(t, 0.65, 0.72));
    const arc = smoothstep(t, 0.649, 0.695) * (1 - smoothstep(t, 0.881, 0.946));
    const emit = Math.max(sprint, arc);
    const heat = smoothstep(t, 0.371, 0.494) * (1 - smoothstep(t, 0.64, 0.683));
    this.core.visible = emit > 0.001;
    this.core.position.set(0, 0.64, z + 0.57);
    const kick =
      smoothstep(t, 0.635, 0.651) * (1 - smoothstep(t, 0.664, 0.719));
    this.core.scale.setScalar(0.4 * heat + kick * 1.27);
    this.crest.position.set(0, 0.74, z - 0.48);
    this.crest.scale.setScalar(0.97 * heat);
    this.crest.rotation.z = this.dir * (t * 9 + heat * 2);
    this.crest.material.opacity = 0.67 * heat;
    for (const [i, ring] of this.rings.entries()) {
      const age = (t * 8 + i / 4) % 1;
      const pulse = sin(PI * age) * sprint;
      ring.scale.setScalar(0.48 + 0.53 * age);
      ring.position.set(0, 0.61, z + 0.06 - age * 2.6);
      ring.rotation.set(0, 0, i * 1.27 + this.dir * t * 27);
      ring.material.opacity = 0.65 * pulse;
    }
    this.plume.update(
      t,
      Math.max(heat, arc * 0.98),
      air > 0 ? 0.82 : 1.01,
      0.19 * this.dir,
      (u, v) => {
        if (air > 0) disc(Math.max(0, air - (1 - u) * 0.48), v);
        else
          v.set(0, 0.45 + 0.15 * sin(t * 16 + u * 7), z - 0.13 - (1 - u) * 3.8);
      },
    );
    this.draw(emit, (i, r, s, h, pen) => {
      const d = (r + t * (1.6 + h * 1.9)) % 1,
        a = 2 * PI * s;
      const f = sin(PI * d);
      if (air > 0) {
        disc(Math.max(0, air - d * 0.44), pen.position);
        pen.position.x += cos(a) * (0.49 + d * 0.69) * h;
        pen.position.y += sin(a) * (0.49 + d * 0.69) * h;
        const width = f * (0.006 + 0.019 * h);
        pen.scale.set(width, width, 0.12 * f * (0.42 + h));
        pen.rotation.set(0.85 - air * 1.64, 0.11 * sin(a), 0);
      } else {
        const radius = 0.46 + 0.46 * h + 0.35 * d;
        pen.position.set(
          cos(a) * radius,
          0.71 + sin(a) * radius,
          z + 0.24 - d * (3.97 + s * 2.53),
        );
        const width = (0.008 + 0.015 * r) * f;
        pen.scale.set(width, width, (this.sun ? 0.64 : 0.86) * (0.41 + h) * f);
        pen.rotation.set(-0.04 * sin(a), 0.046 * cos(a), 0);
      }
    });
  }

  private draw(
    power: number,
    place: (
      i: number,
      r: number,
      s: number,
      h: number,
      pen: T.Object3D,
    ) => void,
  ) {
    const o = this.stars,
      pen = this.pen;
    o.visible = power > 0.001;
    if (!o.visible) return;
    for (let i = 0; i < o.count; i++) {
      place(i, rnd(i + 9), rnd(i * 5 + 13), rnd(i * 2 + 64), pen);
      pen.scale.multiplyScalar(power);
      pen.updateMatrix();
      o.setMatrixAt(i, pen.matrix);
    }
    o.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.stars.dispose();
  }
}
