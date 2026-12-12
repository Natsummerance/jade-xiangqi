import * as T from "three";
import { poseActor, poseFX } from "../actors";
import type { InkCut } from "../ink";

const { smoothstep: step, clamp, lerp } = T.MathUtils;
const { sin, cos, PI } = Math;
const V = T.Vector3;
const random = (i: number) => {
  const a = sin(i * 249.81 + 125.76) * 8154.12;
  return a - Math.floor(a);
};
const bell = (t: number, m: number, s: number) =>
  Math.exp(-(((t - m) / s) ** 2));

// The last court salute. A single clock drives the broken mandorla, the
// character's last gesture, the advancing edge of light and the released leaves.
export class Farewell {
  readonly root = new T.Group();
  readonly duration = 3770;
  private ash = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    640,
  );
  private halo = new T.InstancedMesh(
    new T.TorusGeometry(0.49, 0.012, 6, 7, PI / 15),
    new T.MeshBasicMaterial(),
    28,
  );
  private pen = new T.Object3D();
  private edge = { value: -1 };
  private origins: T.Vector3[] = [];
  private spot = new V();
  private dir: number;
  private hue: string;
  private joints: Record<string, T.Object3D> = {};
  constructor(
    private king: T.Group,
    private ward: T.Group,
    private red: boolean,
  ) {
    this.dir = red ? 1 : -1;
    this.hue = red ? "#ffba58" : "#6ff6ff";
    this.root.name = "farewell:" + (red ? "rK" : "bK");
    const meshes: T.Mesh[] = [],
      mats = new Set<T.Material>();
    const hot = red ? "vec3(1.,.43,.06)" : "vec3(.06,.86,1.)";
    king.traverse((n) => {
      if (n.name) this.joints[n.name] = n;
      if (!(n instanceof T.Mesh)) return;
      meshes.push(n);
      if (mats.has(n.material)) return;
      const m = n.material as T.Material;
      mats.add(m);
      const base = m.onBeforeCompile.bind(m),
        key = m.customProgramCacheKey();
      m.customProgramCacheKey = () => key + "-farewell-" + this.dir;
      m.onBeforeCompile = (s, r) => {
        base(s, r);
        s.uniforms.lineY = this.edge;
        s.vertexShader =
          "varying vec3 etched;\n" +
          s.vertexShader.replace(
            /void\s+main\s*\(\s*\)\s*\{/,
            "$&\n etched=(modelMatrix*vec4(position,1.)).xyz;",
          );
        s.fragmentShader =
          "varying vec3 etched; uniform float lineY;\n" +
          s.fragmentShader.replace(
            "#include <colorspace_fragment>",
            `
          float d=etched.y-lineY+.039*sin(21.*etched.x+etched.y*11.)+.02*sin(26.*etched.z+etched.x*63.);
          d+=.023*fract(7415.18*sin(dot(floor(etched*130.),vec3(.123,.768,.61))));
          if(d<0.)discard;
          gl_FragColor.rgb+=${hot}*(1.-smoothstep(0.,.075,d))*1.6;
          #include <colorspace_fragment>`,
          );
      };
    });
    this.poseKing(0.72);
    king.updateMatrixWorld();
    const usable = meshes.filter(
      (m) =>
        !m.parent?.name.startsWith("halo") &&
        m.geometry.attributes.position.count > 90,
    );
    const palette = red
      ? [0xffd467, 0xb72d14, 0xfffdc9, 0xed6d23]
      : [0x76ffff, 0x146783, 0xf7ffe1, 0x43affa];
    for (let i = 0; i < this.ash.count; i++) {
      const m = usable[Math.floor(random(i + 17) * usable.length)];
      const attr = m.geometry.attributes.position;
      this.origins.push(
        new V()
          .fromBufferAttribute(attr, Math.floor(random(i + 59) * attr.count))
          .applyMatrix4(m.matrixWorld),
      );
      this.ash.setColorAt(i, new T.Color(palette[i % 4]));
    }
    for (let i = 0; i < this.halo.count; i++)
      this.halo.setColorAt(i, new T.Color(palette[i % 3]));
    for (const o of [this.ash, this.halo]) {
      o.frustumCulled = false;
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.root.add(o);
    }
    poseActor(king, 0, "move");
  }
  private poseKing(t: number) {
    const j = this.joints,
      d = this.dir;
    poseActor(this.king, 0.08 + 0.017 * sin(t * 10), "move");
    const recoil = bell(t, 0.334, 0.055),
      sink = step(t, 0.373, 0.558),
      bow = step(t, 0.48, 0.687),
      dim = step(t, 0.367, 0.485);
    const bend = step(t, 0.356, 0.59);
    j.body.position.y = -0.022 - 0.27 * sink;
    j.body.position.z = -0.077 * sink;
    j.body.rotation.y = d * (0.14 * recoil - 0.217 * bow);
    j.upper.rotation.x = -0.21 * recoil + 0.56 * bow;
    j.upper.rotation.z = d * (0.09 * recoil + 0.114 * bow);
    j.head.rotation.x =
      0.158 - 0.28 * step(t, 0.04, 0.26) - 0.157 * recoil + 0.61 * bow;
    j.head.rotation.y = d * (0.37 * recoil - 0.18 * bow);
    j.halo.rotation.z = d * (0.83 * t + recoil * 0.191);
    j.halo.scale.multiplyScalar(1 - step(t, 0.361, 0.416));
    j.cape.rotation.x += 0.44 * recoil + 0.57 * sink;
    j.skirt.scale.y *= 1 - 0.39 * sink;
    const weights = (j.expression as T.Mesh | undefined)?.morphTargetInfluences;
    const close = step(t, 0.36, 0.516);
    if (weights) {
      weights[0] = close;
      weights[1] = 0.22 + recoil * 0.34;
    }
    for (const side of [-1, 1]) {
      if (weights) {
        j["lid" + side].position.y -= close * 0.017;
        j["lid" + side].scale.y *= 1 - 0.54 * close;
        j["eye" + side].position.z -= close * 0.0063;
      } else j["eye" + side].scale.y = 1 - 0.975 * close;
      j["arm" + side].rotation.z += side * (0.49 * recoil + 0.16 * sink);
      j["arm" + side].rotation.x +=
        -0.43 * recoil - (side === d ? 0.76 : 0.36) * bend + 0.4 * bow;
      j["elbow" + side].rotation.x -= (side === d ? 0.72 : 0.23) * sink;
      j["leg" + side].rotation.x = -(side === d ? 1.5 : 0.704) * sink;
      j["knee" + side].rotation.x = (side === d ? 1.96 : 2.14) * sink;
      j["ankle" + side].rotation.x = -(side === d ? 0.44 : 0.27) * sink;
    }
    j.decree.rotation.z += d * (0.22 * dim + 1.32 * bow);
    this.edge.value = -0.185 + 2.03 * step(t, 0.567, 0.875);
    for (const o of this.king.children) o.visible = t < 0.886;
  }
  private leaves(t: number) {
    const p = this.pen,
      dir = this.dir;
    this.halo.visible = t > 0.345 && t < 0.759;
    if (this.halo.visible)
      for (let i = 0; i < this.halo.count; i++) {
        const a = (2 * PI * i) / this.halo.count,
          n = random(i + 42),
          q = step(t, 0.347 + n * 0.028, 0.69 + n * 0.07);
        const r = (0.51 + n * 0.71) * (1 - (1 - q) ** 2);
        p.position.set(
          cos(a) * r,
          1.22 + sin(a) * r + 0.179 * sin(q * PI) - q * q * 1.23,
          -0.21 + q * (n - 0.35),
        );
        p.rotation.set(q * (3 + 3 * n), q * 6 * dir, a + q * (n - 0.5) * 5);
        p.scale.setScalar(step(t, 0.345, 0.378) * (1 - q * q));
        p.updateMatrix();
        this.halo.setMatrixAt(i, p.matrix);
      }
    this.halo.instanceMatrix.needsUpdate = true;
    this.ash.visible = t > 0.56 && t < 1;
    if (!this.ash.visible) return;
    for (let i = 0; i < this.origins.length; i++) {
      const n = random(13 + i),
        s = random(61 + i),
        src = this.origins[i];
      const delta = this.edge.value - src.y + 0.075 * n;
      const age = clamp(delta / (1.17 + s) + step(t, 0.86, 1), 0, 1);
      const a = dir * age * 3.41 + i * 2.39996,
        spread = (0.45 + s) * age;
      p.position.copy(src);
      p.position.x += spread * cos(a) + dir * age ** 2 * 0.72;
      p.position.y += age * (1.31 + n) + 0.08 * sin(a * 2.31) * age;
      p.position.z += spread * sin(a);
      p.rotation.set(age * 11, n * 14 + age * 17, a);
      const size = (0.007 + n * 0.019) * (1 - age) * step(delta, 0, 0.063);
      p.scale.set(size * 0.51, size * (0.65 + 1.7 * s), size * 0.34);
      p.updateMatrix();
      this.ash.setMatrixAt(i, p.matrix);
    }
    this.ash.instanceMatrix.needsUpdate = true;
  }
  frame(
    u: number,
    point: T.Vector3,
    aspect: number,
    layer: InkCut,
    warning: string,
    checking: boolean,
  ) {
    const enter = step(u, 0, 0.107),
      exit = step(u, 0.872, 1),
      zoom = enter * (1 - exit);
    const fracture = bell(u, 0.37, 0.034),
      kneel = step(u, 0.363, 0.619);
    this.root.visible = true;
    this.root.position.copy(point);
    this.king.position.copy(point);
    this.king.rotation.y = 0.135 * this.dir;
    this.king.scale.setScalar(enter);
    this.king.visible = u < 0.886;
    this.root.rotation.y = this.king.rotation.y;
    this.poseKing(u);
    this.leaves(u);
    this.ward.visible = u < 0.89;
    this.ward.position.copy(point);
    poseFX(this.ward, clamp(u * 1.12, 0, 1), false);
    this.ward.scale.set(1.2 + fracture, 0.31 + 0.17 * fracture, 1.2 + fracture);
    const vertical = aspect < 0.9;
    const portrait = step(u, 0.04, 0.152) * (1 - step(u, 0.268, 0.38));
    const yaw = this.dir * (0.62 - 0.94 * u + 0.12 * fracture);
    this.spot.copy(point).y =
      1.003 - 0.42 * kneel + 0.448 * portrait + 0.314 * step(u, 0.655, 0.899);
    const distance =
      Math.max(1, (vertical ? 0.741 : 0.786) / aspect) *
      lerp(10.1 + 1.86 * kneel, 3.174, portrait);
    layer.paint(
      1,
      checking ? clamp(u / 0.32, 0, 1) : 0,
      fracture * 0.77,
      checking && u < 0.32 ? warning : "",
      false,
      checking,
    );
    if (u >= 0.32 || !checking) this.inscription(u, layer, vertical);
    return {
      zoom,
      look: this.spot,
      yaw,
      distance,
      pitch: 0.07 + 0.28 * kneel + 0.23 * step(u, 0.716, 0.974),
      x: vertical ? 0 : 0.131 * portrait,
      y: vertical ? -0.104 * zoom : 0,
      bank: -this.dir * (0.057 * portrait + 0.041 * fracture),
      flash: fracture,
      portrait,
    };
  }
  private inscription(t: number, layer: InkCut, vertical: boolean) {
    layer.canvas.dataset.phase = "farewell";
    const c = layer.ctx,
      w = layer.w;
    const fade = step(t, 0.339, 0.568) * (1 - step(t, 0.859, 0.998));
    c.save();
    c.globalAlpha = fade;
    const vignette = c.createRadialGradient(
      w * 0.5,
      430,
      130,
      w * 0.5,
      430,
      Math.hypot(w, 900) * 0.54,
    );
    vignette.addColorStop(0, "#0c101400");
    vignette.addColorStop(1, "#100e18ee");
    c.fillStyle = vignette;
    c.fillRect(0, 0, w, 900);
    c.translate(vertical ? 0.5 * w : 0.158 * w, vertical ? 668 : 326);
    const size = vertical ? Math.min(w * 0.26, 103) : Math.min(w * 0.103, 143);
    c.font = size + "px Brush,serif";
    c.textBaseline = "middle";
    c.textAlign = "center";
    // Use the same calligraphic forms as the engraved discs. The traditional
    // variants are absent from the bundled font and fall back to system type.
    const word = this.red ? "帅殒" : "将殒";
    c.save();
    if (vertical) {
      c.translate(-size * 0.58, 0);
      c.rotate(-Math.PI * 0.5);
    }
    c.rotate(0.072);
    c.scale(size, size);
    const stroke = step(t, 0.369, 0.583);
    const end = -0.77 + 2.68 * stroke;
    // Brush hairs break apart toward the lower end of the stroke.
    for (let j = 0; j < 67; j++) {
      const x = random(j + 53) - 0.5;
      c.globalAlpha = fade * (0.17 + 0.49 * random(j + 1));
      c.fillStyle = j % 13 ? "#131a19" : "#373026";
      c.beginPath();
      c.moveTo(x * 1.43 - 0.025, -0.67 + random(j + 22) * 0.34);
      c.lineTo(x * 1.43 + 0.055, -0.73 + random(j + 13) * 0.22);
      c.quadraticCurveTo(
        x * 1.61 + 0.07,
        0.41 * stroke,
        x * 1.18 + 0.029,
        end - 0.29 * random(j),
      );
      c.lineTo(x * 1.12 - 0.021, end + 0.09 * random(j + 76));
      c.quadraticCurveTo(
        x * 1.43 - 0.08,
        0.41 * stroke,
        x * 1.43 - 0.025,
        -0.64,
      );
      c.fill();
    }
    c.restore();
    for (let i = 0; i < 2; i++) {
      const v = step(t, 0.43 + i * 0.078, 0.554 + i * 0.078);
      c.globalAlpha = v * fade;
      c.save();
      c.translate(
        vertical ? (i - 0.5) * size * 1.096 : 0,
        vertical ? 0 : i * size * 1.07 - 19 * (1 - v),
      );
      c.rotate((i ? -0.092 : 0.102) * v);
      c.shadowColor = "#090c0f";
      c.shadowBlur = 13;
      c.lineJoin = "round";
      c.strokeStyle = "#14140f";
      c.lineWidth = 0.031 * size;
      c.strokeText(word[i], 0, 0);
      c.fillStyle = "#1d0b09";
      c.fillText(word[i], 3, 4);
      c.fillStyle = i ? this.hue : "#fff1c9";
      c.fillText(word[i], 0, 0);
      c.restore();
    }
    c.restore();
  }
  dispose() {
    this.ash.dispose();
    this.halo.dispose();
  }
}
