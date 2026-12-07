import * as T from "three";

const { PI, sin, cos, acos, atan2, hypot } = Math;
const { clamp, smoothstep } = T.MathUtils;
type Joints = Map<string, { object: T.Group }>;
const curve = (t: number, a: number, b: number) => smoothstep(t, a, b);
const wave = (p: number, a: number, b: number, c: number, d: number) =>
  curve(p, a, b) * (1 - curve(p, c, d));
const bell = (t: number, center: number, width: number) =>
  Math.exp(-(((t - center) / width) ** 2));
const q = new T.Quaternion(),
  toe = new T.Quaternion(),
  euler = new T.Euler();

/** Solve each boot from the intended stage mark in the character's local frame.
 * The bind offsets account for the shallow bend modelled into the knee.
 */
function plant(
  j: Joints,
  d: number,
  side: number,
  forward: number,
  height: number,
  roll: number,
) {
  const body = j.get("body")!.object,
    leg = j.get("leg" + d)!.object;
  const knee = j.get("knee" + d)?.object,
    ankle = j.get("ankle" + d)?.object;
  if (!knee || !ankle) return;
  const x = d * side - body.position.x,
    z = forward - body.position.z;
  const yaw = body.rotation.y;
  const dx = cos(yaw) * x - sin(yaw) * z - leg.position.x,
    dz = sin(yaw) * x + cos(yaw) * z - leg.position.z;
  const dy = leg.position.y + body.position.y - 0.102 - height;
  const a = knee.position.length(),
    b = ankle.position.length();
  const distance = clamp(
    hypot(dx, dy, dz),
    Math.abs(a - b) + 0.003,
    a + b - 0.00001,
  );
  const flex = acos(
    clamp((distance * distance - a * a - b * b) / (2 * a * b), -1, 1),
  );
  const offset = atan2(knee.position.z, -knee.position.y);
  leg.rotation.set(
    -atan2(dz, hypot(dy, dx)) -
      atan2(b * sin(flex), a + b * cos(flex)) +
      offset,
    0,
    atan2(dx, dy),
    "ZXY",
  );
  knee.rotation.x = flex - offset + atan2(ankle.position.z, -ankle.position.y);
  q.copy(body.quaternion)
    .multiply(leg.quaternion)
    .multiply(knee.quaternion)
    .invert();
  toe.setFromEuler(euler.set(roll, d * 0.126, 0, "YXZ"));
  ankle.quaternion.copy(q).multiply(toe);
}

/** Stage choreography borrowed from opera: stillness, circular travelling poses,
 * an accented silhouette, then a different settling time for silk and body. */
export function opera(
  j: Joints,
  k: string,
  sun: boolean,
  t: number,
  phase: string,
) {
  const get = (name: string) => j.get(name)!.object;
  const body = get("body"),
    upper = get("upper"),
    head = get("head"),
    cape = get("cape"),
    skirt = j.get("skirt")?.object;
  const soldier = k === "P",
    scholar = k === "A",
    dir = sun ? 1 : -1,
    attack = phase === "execute";
  if (phase === "death") {
    const recoil = wave(t, 0, 0.13, 0.24, 0.82);
    upper.rotation.y += dir * 0.37 * recoil;
    body.position.z -= 0.081 * recoil;
    cape.rotation.x += 0.52 * recoil;
    return;
  }
  if (!attack) {
    const f = t * (sun ? 2 : 2.5),
      pace = sin(PI * f * 2),
      weight = sin(PI * t);
    const leap = wave(t, 0.14, 0.41, 0.49, 0.79);
    const glide = scholar ? 0.194 : !sun && soldier ? 0.127 : 0;
    body.position.y = weight * (-0.033 - 0.021 * pace * pace) + glide * leap;
    body.position.x = 0.035 * pace * weight;
    body.rotation.y = 0.138 * pace * weight;
    upper.rotation.y -= 0.297 * pace * weight;
    cape.rotation.x += 0.31 * leap + 0.061 * sin(PI * 9 * t) * weight;
    cape.rotation.z += 0.084 * sin(PI * 6 * t) * weight;
    head.rotation.y += 0.124 * pace * weight;
    if (skirt) skirt.rotation.x -= 0.22 * Math.abs(pace) * weight;
    for (const d of [-1, 1]) {
      const lift = Math.max(0, d * cos(2 * PI * f)) * weight;
      plant(
        j,
        d,
        0.126 + 0.031 * weight,
        d * 0.127 * pace * weight,
        glide * leap + 0.096 * lift,
        lift * 0.25,
      );
    }
    return;
  }

  const load = wave(t, 0.012, 0.258, 0.331, 0.515);
  const open = wave(t, 0.044, 0.232, 0.783, 0.993);
  const pivot = wave(t, 0.252, 0.421, 0.689, 0.951);
  const drop = wave(t, 0.404, 0.541, 0.596, 0.822);
  const stamp = bell(t, 0.578, 0.052);
  const extend = wave(t, 0.365, 0.534, 0.607, 0.906);
  const after = wave(t, 0.55, 0.664, 0.696, 0.947);
  const silk = wave(t, 0.446, 0.672, 0.712, 0.986);
  const weight = soldier ? 1 : scholar ? 0.81 : 0.76;
  const lead = dir;
  // The scholar turns in the air; the spirit leaves a delayed side-to-side echo.
  const spin = scholar
    ? curve(t, 0.138, 0.521)
    : !sun && soldier
      ? curve(t, 0.202, 0.51)
      : 0;
  const float =
    (scholar ? 0.254 : !sun && soldier ? 0.187 : 0) *
    wave(t, 0.12, 0.289, 0.371, 0.531);
  const yaw = dir * (0.29 * load - 0.443 * extend + 0.055 * after);
  body.rotation.y = yaw + dir * 2 * PI * spin;
  body.position.y =
    float -
    weight *
      (0.096 * load +
        0.046 * open +
        0.073 * drop +
        0.034 * stamp +
        0.026 * after);
  body.position.z = weight * (-0.074 * load + 0.093 * extend + 0.014 * after);
  body.position.x = dir * weight * (0.043 * load - 0.044 * drop);
  upper.rotation.x =
    -0.125 * load + 0.25 * extend + 0.082 * stamp - 0.027 * after;
  upper.rotation.z = dir * (0.101 * load - 0.158 * drop + 0.061 * after);
  upper.rotation.y = dir * (0.4 * load - 0.326 * extend + 0.076 * after);
  head.rotation.y = -(yaw + upper.rotation.y) * 0.85;
  head.rotation.x =
    0.105 * load - 0.113 * extend - 0.148 * stamp + 0.08 * after;
  cape.rotation.x += 0.21 * load + 0.274 * pivot + 0.33 * silk;
  cape.rotation.y = dir * (-0.45 * load + 0.81 * silk);
  cape.rotation.z += 0.183 * dir * sin(PI * t * 3) * open;
  if (skirt) {
    skirt.rotation.x -= 0.24 * open + 0.178 * load;
    skirt.rotation.z += dir * 0.18 * pivot;
    skirt.scale.y *= 1 - 0.28 * load - 0.255 * drop - 0.078 * after;
  }
  for (const d of [-1, 1]) {
    const front = d === lead;
    const lift = front
      ? wave(t, 0.164, 0.318, 0.33, 0.479)
      : wave(t, 0.585, 0.69, 0.723, 0.848);
    const footZ = front
      ? 0.141 * pivot - 0.042 * load
      : -0.112 * open + 0.064 * after;
    const footY = float + lift * (front ? (soldier ? 0.182 : 0.11) : 0.048);
    plant(
      j,
      d,
      0.126 + 0.065 * open + 0.028 * drop,
      footZ,
      footY,
      lift * (front ? 0.32 : -0.097),
    );
    const arm = get("arm" + d),
      elbow = get("elbow" + d),
      wrist = get("wrist" + d);
    if (soldier) {
      // Staggered accents follow a drum cadence. The opposite sleeve counters the arc.
      const spiral = wave(t, 0.022, 0.185, 0.246, 0.423);
      const reach = wave(t, 0.312, 0.543, 0.591, 0.807);
      const crest = wave(t, 0.206, 0.364, 0.411, 0.567);
      const echo = wave(t, 0.555, 0.711, 0.724, 0.942);
      const base = sun ? -0.17 : 0;
      arm.rotation.x = front
        ? -0.35 * spiral - 1.67 * crest - 0.86 * reach + 0.036 * echo
        : -1.096 * spiral + 0.21 * crest - 0.155 * reach - 0.712 * echo;
      arm.rotation.y =
        d *
        (base +
          (front
            ? 0.46 * spiral + 0.51 * crest - 0.185 * reach
            : -0.49 * spiral + 0.19 * reach - 0.18 * echo));
      arm.rotation.z =
        d *
        (front
          ? 0.567 * spiral + 0.34 * crest - 0.123 * reach + 0.331 * echo
          : 0.164 * spiral + 0.637 * reach + 0.081 * echo);
      elbow.rotation.x = front
        ? -0.39 * spiral - 0.26 * crest + 0.17 * reach
        : -0.467 * spiral - 0.14 * reach;
      wrist.rotation.y = d * (0.38 * spiral - 0.26 * reach + 0.155 * echo);
      wrist.rotation.z += d * (0.113 * spiral + 0.18 * crest - 0.21 * echo);
    } else {
      elbow.rotation.x -= 0.21 * load + 0.12 * after;
      arm.rotation.z += d * (scholar ? 0.432 : 0.18) * pivot;
      wrist.rotation.y += d * (0.32 * pivot - 0.52 * drop);
    }
  }
}

export function guardPose(root: T.Group, t: number) {
  const lean = wave(t, 0.104, 0.321, 0.57, 0.677);
  if (!lean) return;
  const upper = root.getObjectByName("upper")!,
    head = root.getObjectByName("head")!;
  upper.rotation.x -= lean * 0.094;
  head.rotation.x += lean * 0.151;
  for (const d of [-1, 1]) {
    const arm = root.getObjectByName("arm" + d);
    if (arm) {
      arm.rotation.x -= 0.536 * lean;
      arm.rotation.z += d * 0.157 * lean;
    }
  }
}
