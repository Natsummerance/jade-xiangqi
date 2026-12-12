import * as T from "three";
import { sides } from "./atelier";

// Our court actors share a 1.60 high stage. All scales on the spine,
// shoulders and leg chain remain 1, so turning never changes bone length.
// Tailor the existing costume meshes in their individual bind frames.
function tailor(bone: T.Object3D, x: number, y: number, z: number) {
  for (const part of bone.children)
    if (part instanceof T.Mesh) part.scale.set(x, y, z);
}

export function stature(body: T.Group, kind: string, sun: boolean) {
  const get = (n: string) => body.getObjectByName(n)!;
  const small = (kind === "A" && sun) || (kind === "P" && !sun);
  const king = kind === "K";
  const width = small ? 0.557 : king ? 0.675 : 0.621;
  const upper = get("upper"),
    head = get("head");
  upper.position.y = 0.968;
  tailor(upper, width, 0.915, 0.639);
  // Pull in the waist underneath the sash and round the upper chest.
  for (const part of upper.children)
    if (part instanceof T.Mesh) {
      const p = part.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i),
          breast = Math.sin(Math.max(0, Math.min(1, y / 0.457)) * Math.PI);
        const waist = Math.exp(-(((y - 0.083) / 0.098) ** 2));
        p.setX(i, p.getX(i) * (1 - (small ? 0.144 : 0.105) * waist));
        p.setZ(i, p.getZ(i) * (1 - 0.134 * waist + 0.047 * breast));
      }
      part.geometry.computeVertexNormals();
    }
  head.position.set(0, 0.526, 0.018);
  head.scale.setScalar(small ? 0.51 : 0.483);
  for (const part of head.children)
    if (part instanceof T.Mesh && !part.material.userData.portrait) {
      part.scale.set(kind === "P" && sun ? 0.72 : 0.842, 0.933, 0.93);
      part.position.y += kind === "P" && sun ? 0.033 : 0.004;
    }
  const cape = get("cape");
  cape.scale.set(0.71, 1.158, 0.861);
  cape.position.set(0, 0.368, -0.061);
  const skirt = get("skirt");
  skirt.position.y = 0.95;
  skirt.scale.set(width + 0.011, kind === "P" ? 1.12 : 1.23, 0.722);
  const halo = get("halo");
  if (halo) {
    halo.scale.setScalar(0.633);
    halo.position.set(0, 0.486, -0.213);
  }
  const drum = get("drumShell");
  if (drum) {
    drum.scale.setScalar(0.535);
    get("drum").position.set(0, -0.025, 0.196);
  }
  for (let i = -2; i <= 2; i++) {
    const tail = get("tail" + i);
    if (tail) {
      tail.position.y = 0.733;
      tail.scale.setScalar(0.841);
    }
  }
  for (const d of sides) {
    const leg = get("leg" + d),
      knee = get("knee" + d),
      foot = get("ankle" + d);
    leg.position.set(d * (small ? 0.081 : 0.089), 0.814, 0);
    knee.position.set(0, -0.379, 0.012);
    foot.position.set(0, -0.348, -0.012);
    tailor(leg, 0.783, 0.379 / 0.215, 0.825);
    tailor(knee, 0.737, 0.348 / 0.221, 0.731);
    tailor(foot, 0.593, 0.853, 0.86);
    foot.userData.sole = 0.087;

    const arm = get("arm" + d),
      elbow = get("elbow" + d),
      wrist = get("wrist" + d);
    const stream = get("stream" + d);
    stream.position.set(d * 0.142, 0.325, -0.068);
    stream.scale.setScalar(0.826);
    arm.position.set(d * (small ? 0.15 : king ? 0.185 : 0.171), 0.327, 0);
    elbow.position.set(d * 0.028, -0.286, 0.035);
    wrist.position.set(-d * 0.012, -0.194, 0.172);
    // Forearm meshes were drawn on a bent axis. Shorten their radius
    // perpendicular to it, extend only in the direction of the hand.
    for (const part of arm.children)
      if (part instanceof T.Mesh) {
        // Stretch the sleeve only below the deltoid, never the shoulder cap.
        const g = part.geometry;
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          const r = T.MathUtils.smoothstep(-y, 0.021, 0.126);
          p.setXYZ(
            i,
            p.getX(i) * 0.648,
            y * (0.68 + 0.825 * r),
            p.getZ(i) * 0.685,
          );
        }
        g.computeVertexNormals();
      }
    const axis = new T.Vector3(0, -0.145, 0.133).normalize();
    const fit = new T.Matrix4().makeScale(0.628, 0.671, 0.671);
    for (let i = 1; i <= 2; i++)
      for (let j = 1; j <= 2; j++)
        fit.elements[4 * i + j] +=
          0.653 * axis.getComponent(i) * axis.getComponent(j);
    for (const o of elbow.children)
      if (o instanceof T.Mesh) o.geometry.applyMatrix4(fit);
    wrist.scale.setScalar(0.771);
    elbow.rotation.x = 0.338;
    wrist.rotation.x = 0.103;
    const plate = get("pauldron" + d);
    if (plate) plate.scale.set(0.49, 0.551, 0.629);
    const tuft = get("tuft" + d);
    tuft.scale.setScalar(king ? 0.566 : 0.502);
    const grip = get("grip" + d);
    grip.scale.setScalar(0.748);
    grip.position.multiplyScalar(0.748);
    grip.position.y -= 0.038;
    grip.position.z += 0.016;
  }
}

// A travelling wave is a linear combination of two quadrature shapes.
// It is zero at the clasp. The depth and colour passes use the same morph.
export function cutMantle(cape: T.Object3D) {
  for (const part of cape.children)
    if (part instanceof T.Mesh) {
      const g = part.geometry,
        p = g.attributes.position;
      g.morphTargetsRelative = true;
      g.morphAttributes.position = [0, Math.PI / 2].map((offset) => {
        const data = new Float32Array(3 * p.count);
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i),
            x = p.getX(i);
          const w = T.MathUtils.smoothstep(-y, 0.041, 0.881);
          const a = offset + 7.1 * y + 2.6 * x;
          data[3 * i] = w * 0.057 * Math.sin(a);
          data[3 * i + 1] = w * 0.041 * Math.cos(a + 6.3 * x);
          data[3 * i + 2] = w * 0.108 * Math.sin(a - 0.47);
        }
        return new T.BufferAttribute(data, 3);
      });
      part.updateMorphTargets();
    }
}
