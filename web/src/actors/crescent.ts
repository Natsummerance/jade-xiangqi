import * as T from "three";
import { poseActor } from "../actors";
const V = T.Vector3,
  clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const sine = (t: number) => Math.sin(Math.PI * t);
const rnd = (i: number) => {
  const n = Math.sin(i * 135.3 + 0.431) * 7215.62;
  return n - Math.floor(n);
};
const frames = 54,
  steps = 48;

// Sample actual joint transforms once. The curved streamers can then be scrubbed
// or skipped without reconstructing a frame-by-frame simulation.
function track(actor: T.Group, d: number, kind: string, attack: boolean) {
  const anchor = (
    {
      P: "handTip" + d,
      A: "handTip" + d,
      K: "handTip" + d,
      B: "trunk",
      N: "front" + d,
      C: "wing" + d,
      R: "wheel" + d + ":1",
    } as Record<string, string>
  )[kind];
  const joint =
    actor.getObjectByName(anchor) ||
    actor.getObjectByName("arm" + d) ||
    actor.getObjectByName("orb") ||
    actor.getObjectByName("head")!;
  const path: T.Vector3[] = [];
  for (let i = 0; i <= frames; i++) {
    poseActor(actor, i / frames, attack ? "execute" : "move");
    const tip = new V();
    if (joint.name.startsWith("arm")) tip.set(0, -0.38, 0.24);
    if (joint.name.startsWith("front")) tip.set(0, -0.45, 0.07);
    if (joint.name.startsWith("wing")) tip.set(d * 0.55, 0.35, 0);
    if (joint.name === "trunk") tip.set(d * 0.07, -0.241, 0.35);
    path.push(joint.localToWorld(tip));
  }
  poseActor(actor, 0, "move");
  return new T.CatmullRomCurve3(path);
}
function streamer(sun: boolean, d: number) {
  const g = new T.BufferGeometry(),
    uv: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const n = i * 2;
    uv.push(i / steps, 0, i / steps, 1);
    if (i < steps) idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  g.setIndex(idx);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array((steps + 1) * 6), 3).setUsage(
      T.DynamicDrawUsage,
    ),
  );
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      time: { value: 0 },
      strength: { value: 0 },
      ink: { value: new T.Color(sun ? 0xfa2808 : 0x046fdb) },
      gold: { value: new T.Color(sun ? 0xffc432 : 0x29fdea) },
    },
    vertexShader:
      "varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
   varying vec2 tex; uniform float time,strength;uniform vec3 ink,gold;
   void main(){
     float x=tex.x,y=tex.y;
     float brush=sin(x*26.-time*14.)*.013+sin(x*83.+y*4.)*.006;
     float edge=y+brush;
     float core=1.-smoothstep(.008,.07,abs(edge-.91));
     float filaments=pow(abs(sin(edge*47.+.37*sin(x*31.-time*9.))),13.);
     float tail=pow(sin(3.14159*x),.4);
     vec3 color=mix(ink,gold,smoothstep(.12,.94,edge))+.5*filaments*gold;
     gl_FragColor=vec4(mix(color,vec3(1.,1.,.97),core),strength*tail*(.14+.69*y+.17*filaments));
     #include <colorspace_fragment>
   }`,
  });
  const o = new T.Mesh(g, mat);
  o.name = "streamer:" + d;
  o.frustumCulled = false;
  o.renderOrder = 4;
  return o;
}
// A shallow, torn silk wave expands from the contact mark. It stays on the board
// even when the defeated character is carried backwards.
function echo(sun: boolean) {
  const material = new T.ShaderMaterial({
    uniforms: {
      age: { value: 0 },
      glint: { value: new T.Color(sun ? 0xffbb42 : 0x39edde) },
    },
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 p; void main(){p=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
   varying vec2 p;uniform float age;uniform vec3 glint;
   void main(){
     float a=atan(p.y,p.x),r=length(p);
     float fiber=sin(17.*a-6.*age)*.012+sin(47.*a+age*10.)*.008+sin(101.*a)*.006;
     float edge=.84-(1.-age)*(1.-age)*.78;
     float stroke=abs(r-edge-fiber);
     float light=1.-smoothstep(.002,.032,stroke);
     float haze=1.-smoothstep(.01,.16,stroke);
     float hint=1.-smoothstep(.002,.016,abs(r-edge*.77+fiber*.6));
     float grain=smoothstep(-.6,.6,sin(a*5.-age*3.)+.65*sin(a*43.));
     float mask=light*(.46+.5*grain)+hint*grain*.7+.25*haze;
     vec3 c=mix(glint,vec3(1.,.984,.88),light*.76);
     gl_FragColor=vec4(c,mask*smoothstep(0.,.073,age)*(1.-smoothstep(.36,.98,age)));
     #include <colorspace_fragment>
   }`,
  });
  const o = new T.Mesh(
    new T.PlaneGeometry(4.67, 4.67).rotateX(-Math.PI / 2),
    material,
  );
  o.name = "silk-wave";
  o.position.set(0, 0.037, -0.374);
  return o;
}
export class Flourish {
  root = new T.Group();
  private streamers: ReturnType<typeof streamer>[] = [];
  private curves: T.CatmullRomCurve3[] = [];
  private wave: ReturnType<typeof echo>;
  private flare: T.InstancedMesh;
  private ash: T.InstancedMesh;
  private pen = new T.Object3D();
  private sun: boolean;
  private kind: string;
  constructor(
    readonly actor: T.Group,
    code: string,
    private attack: boolean,
  ) {
    this.sun = code[0] === "r";
    this.kind = code[1];
    this.wave = echo(this.sun);
    this.root.add(this.wave);
    this.root.name = "flourish:" + code;
    for (const d of [1, -1]) {
      const sash = streamer(this.sun, d);
      this.streamers.push(sash);
      this.root.add(sash);
      this.curves.push(track(actor, d, this.kind, attack));
    }
    this.flare = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      126,
    );
    this.ash = new T.InstancedMesh(
      new T.TetrahedronGeometry(1),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
      88,
    );
    for (const o of [this.flare, this.ash]) {
      o.frustumCulled = false;
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      const colors = this.sun
        ? [0xffb626, 0xff541c, 0xffe491, 0xffffdb]
        : [0x0b97ff, 0x3eebef, 0x9fe5ff, 0xffffff];
      for (let i = 0; i < o.count; i++)
        o.setColorAt(
          i,
          new T.Color(o === this.ash && i % 4 === 0 ? 0x28132a : colors[i % 4]),
        );
      this.root.add(o);
    }
  }
  pose(t: number, local: number, center: T.Vector3, heading: number) {
    const sun = this.sun,
      sgn = sun ? 1 : -1,
      kind = this.kind,
      attack = this.attack;
    this.root.position.copy(center);
    this.root.rotation.y = heading;
    const q = smooth((t - 0.381) / 0.305);
    const star = sine(clamp((t - 0.392) / 0.397));
    const entry = smooth((t - 0.09) / 0.2) * (1 - smooth((t - 0.73) / 0.16));
    for (let j = 0; j < 2; j++) {
      const d = j ? -1 : 1,
        o = this.streamers[j],
        path = this.curves[j];
      o.position
        .copy(this.actor.position)
        .sub(center)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, -heading);
      o.rotation.y = this.actor.rotation.y - heading;
      const power = attack ? star : entry * 0.79;
      o.visible = power > 0.01;
      if (!o.visible) continue;
      o.material.uniforms.strength.value = power;
      o.material.uniforms.time.value = t;
      const pos = o.geometry.getAttribute("position") as T.BufferAttribute;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps,
          phase = Math.max(0.0001, local - (1 - f) * (attack ? 0.43 : 0.23));
        const tip = path.getPoint(phase);
        const v = 1 - f;
        const a = (q - 0.5) * 3.72 + v * 2.32 + j * 0.61;
        const r = power * (0.62 + 0.1 * j) * Math.pow(v, 0.61);
        const y =
          kind === "R" ? 0.1 : kind === "N" ? 0.4 : kind === "B" ? 0.31 : 0.67;
        const x = tip.x + d * r * (1 + 0.61 * Math.sin(a));
        const z =
          tip.z + v * power * ((attack ? 0.62 : -0.34) + 0.48 * Math.cos(a));
        const h = tip.y + r * y * Math.sin(a + d * sgn * 0.42);
        const width =
          (attack ? 0.29 : 0.073) * sine(f) * power * (j ? 0.78 : 1);
        pos.setXYZ(i * 2, x, h - width, z - width * 0.51);
        pos.setXYZ(
          i * 2 + 1,
          x + d * width * 0.63,
          h + width,
          z + width * 0.31,
        );
      }
      pos.needsUpdate = true;
    }
    const pulse = clamp((t - 0.644) / 0.241);
    this.wave.visible = attack && pulse > 0 && pulse < 1;
    this.wave.material.uniforms.age.value = pulse;
    const erupt = clamp((t - 0.621) / 0.314);
    for (const o of [this.ash, this.flare]) {
      const isAsh = o === this.ash;
      o.visible = attack && erupt > 0 && erupt < 1;
      if (!o.visible) continue;
      for (let i = 0; i < o.count; i++) {
        const seed = rnd(i + 11),
          n = rnd(i * 3 + 7),
          a = i * 2.39996 + sgn * 0.34;
        const age = clamp((erupt - rnd(i + 3) * 0.19) / (1 - rnd(i) * 0.22));
        const s = Math.pow(sine(age), 0.52) * (0.43 + 0.74 * seed);
        const radius = (isAsh ? 0.39 : 0.67) + (isAsh ? 1.03 : 1.86) * n;
        const r = radius * (1 - (1 - age) ** (isAsh ? 1.43 : 2.6));
        const pen = this.pen;
        pen.position.set(
          (seed - 0.5) * r * 1.43,
          0.81 +
            r * Math.sin(a) +
            (isAsh ? 0.58 * age - 1.04 * age * age : 0.09),
          r * Math.cos(a) + (isAsh ? 0.18 : -0.44),
        );
        pen.rotation.set(
          isAsh ? age * 19 * seed : -a,
          isAsh ? age * (5 + (i % 10)) : 0.49 * (seed - 0.5),
          isAsh ? age * 11 : 0,
        );
        if (isAsh) pen.scale.set(0.032 * s, 0.024 * s, 0.073 * s);
        else
          pen.scale.set(0.012 * s, 0.012 * s, (0.031 + 0.192 * (1 - age)) * s);
        pen.updateMatrix();
        o.setMatrixAt(i, pen.matrix);
      }
      o.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    this.flare.dispose();
    this.ash.dispose();
  }
}
