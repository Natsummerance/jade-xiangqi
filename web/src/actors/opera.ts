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
  const dy =
    leg.position.y + body.position.y - (ankle.userData.sole ?? 0.102) - height;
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
  // Contrapposto, with separate intervals for heel strike and toe-off.
  // Sides use the same handedness as the performance that follows.
  const hip = (d: number) => Math.abs(get("leg" + d).position.x);
  const stance = (d: number) => hip(d) + (soldier ? 0.041 : 0.024);
  if (phase === "death") {
    const recoil = wave(t, 0, 0.13, 0.24, 0.82);
    const brace = 1 - curve(t, 0.09, 0.39);
    body.position.y -= 0.082 * brace;
    body.rotation.y = -dir * 0.242 * brace;
    upper.rotation.x += 0.163 * brace;
    upper.rotation.y += dir * (0.307 * brace + 0.42 * recoil);
    body.position.z -= 0.098 * recoil;
    head.rotation.y -= dir * (0.15 + 0.34 * wave(t, 0.05, 0.19, 0.22, 0.65));
    cape.rotation.x += 0.44 * wave(t, 0.034, 0.26, 0.33, 0.89);
    for (const d of [-1, 1]) {
      const recoilArm = wave(t, 0.035, 0.203, 0.301, 0.68);
      plant(
        j,
        d,
        stance(d) + 0.048 * brace,
        (d === dir ? 0.169 : -0.167) * brace,
        0,
        0,
      );
      get("arm" + d).rotation.x -= (d === dir ? 0.343 : 0.188) * brace;
      get("arm" + d).rotation.y -= d * 0.471 * brace;
      get("elbow" + d).rotation.x -=
        0.321 + 0.434 * recoilArm + (d === dir ? 0.58 : 0.342) * brace;
      get("wrist" + d).rotation.y +=
        d * 0.59 * wave(t, 0.1, 0.32, 0.415, 0.897);
      get("arm" + d).rotation.z += d * (0.087 + 0.14 * recoilArm);
    }
    return;
  }
  if (!attack) {
    const f = t * (soldier ? 2 : 1.5),
      phase = f * 2 * PI;
    const pace = sin(phase),
      weight = sin(PI * t) ** 2;
    const leap = wave(t, 0.17, 0.416, 0.475, 0.774);
    const glide = scholar ? 0.105 : !sun && soldier ? 0.091 : 0;
    const rest = 1 - weight;
    const settle = bell(t, 0.787, 0.068) * glide;
    const hipSwing = sin(phase - 0.36) * weight;
    const turn = (scholar ? 0.395 : soldier ? 0.254 : 0.233) * dir * rest;
    body.position.y =
      -0.026 -
      0.038 * weight +
      0.025 * weight * cos(2 * phase) +
      glide * leap -
      0.36 * settle;
    body.position.z = -0.014 * rest + 0.032 * weight;
    body.position.x = -0.037 * hipSwing + 0.032 * dir * rest;
    body.rotation.y = turn - 0.177 * hipSwing;
    upper.rotation.y = -0.29 * turn + 0.287 * weight * sin(phase - 0.724);
    upper.rotation.x =
      0.036 * rest + (soldier ? 0.166 : 0.094) * weight + 0.49 * settle;
    upper.rotation.z = dir * 0.053 * rest + 0.068 * weight * cos(phase - 0.25);
    cape.rotation.x = 0.08 + 0.257 * leap + 0.047 * sin(phase - 0.9) * weight;
    cape.rotation.z = 0.139 * sin(phase - 0.79) * weight - 0.127 * turn;
    head.rotation.y =
      -(body.rotation.y + upper.rotation.y) * 0.87 - 0.087 * dir * weight;
    head.rotation.x =
      0.045 - 0.73 * upper.rotation.x + 0.031 * sin(phase - 0.39);
    head.rotation.z = -upper.rotation.z * 0.73;
    if (skirt) {
      skirt.rotation.x = -0.08 - 0.19 * weight * pace ** 2;
      skirt.rotation.y = 0.06 * hipSwing;
    }
    for (const d of [-1, 1]) {
      const front = d === dir;
      const rise = Math.max(0, d * cos(phase));
      const lift = rise ** 2 * weight;
      const stride = soldier ? 0.192 : 0.132;
      const reach = d * stride * pace * weight;
      plant(
        j,
        d,
        stance(d) + weight * 0.014,
        reach + (front ? 0.097 : -0.081) * rest,
        glide * leap + lift * 0.108,
        lift * (0.167 - 0.231 * d * pace),
      );
      const arm = get("arm" + d),
        elbow = get("elbow" + d),
        wrist = get("wrist" + d);
      const carried = scholar ? d === 1 : soldier ? d === -1 : d === 1;
      const swing = weight * d * sin(phase - 0.42);
      arm.rotation.x =
        (carried ? (soldier && sun ? -0.08 : -0.33) : 0.14) * rest +
        (carried ? 0.13 : 0.405) * swing -
        0.137 * weight;
      arm.rotation.y =
        d * (carried ? (soldier && sun ? -0.24 : -0.61) : -0.12) +
        0.132 * weight * cos(phase - 0.3);
      arm.rotation.z =
        d * ((carried ? 0.182 : 0.109) + 0.054 * weight * (1 + cos(phase)));
      elbow.rotation.x = carried
        ? (sun && soldier ? -0.51 : -0.71) - 0.162 * weight * cos(phase)
        : -0.104 - 0.459 * weight + 0.13 * swing;
      elbow.rotation.y = -d * (carried ? 0.31 : 0.2);
      wrist.rotation.x =
        (carried ? 0.167 : 0.25) + 0.19 * weight * d * sin(phase - 0.93);
      wrist.rotation.z =
        d * (carried ? 0.11 : -0.047) + 0.087 * weight * cos(phase - 1.12);
      wrist.rotation.y = d * (carried ? 0.198 : -0.38);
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
  const recover = bell(t, 0.706, 0.069);
  const drive = wave(t, 0.289, 0.477, 0.544, 0.858);
  const coil = wave(t, 0.036, 0.196, 0.264, 0.438);
  const yaw = dir * (0.341 * coil - 0.517 * drive + 0.086 * recover);
  body.rotation.y = yaw + dir * 2 * PI * spin;
  body.position.y =
    float -
    0.032 -
    weight *
      (0.108 * load +
        0.046 * open +
        0.086 * drop +
        0.034 * stamp +
        0.026 * after);
  body.position.z = weight * (-0.097 * load + 0.139 * drive + 0.053 * after);
  body.position.x = dir * weight * (-0.067 * load + 0.058 * drive);
  upper.rotation.x =
    -0.125 * load + 0.25 * extend + 0.082 * stamp - 0.027 * after;
  upper.rotation.z = dir * (0.101 * load - 0.158 * drop + 0.061 * after);
  upper.rotation.y = dir * (0.486 * load - 0.324 * extend + 0.118 * after);
  head.rotation.y =
    -(yaw + upper.rotation.y) * 0.818 +
    dir * (0.196 * wave(t, 0.259, 0.372, 0.462, 0.55) - 0.09 * recover);
  head.rotation.z = -0.573 * upper.rotation.z;
  head.rotation.x =
    0.105 * load - 0.113 * extend - 0.148 * stamp + 0.08 * after;
  cape.rotation.x =
    0.066 + 0.139 * load + 0.1 * pivot + 0.358 * silk - 0.069 * recover;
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
      : wave(t, 0.481, 0.575, 0.672, 0.854);
    const footZ = front
      ? (soldier ? 0.341 : 0.261) * pivot - 0.042 * load
      : -(soldier ? 0.219 : 0.174) * open + 0.084 * after;
    const footY = float + lift * (front ? (soldier ? 0.182 : 0.11) : 0.048);
    plant(
      j,
      d,
      stance(d) + 0.047 * open + 0.027 * drop,
      footZ,
      footY,
      lift * (front ? 0.32 : -0.097),
    );
    const arm = get("arm" + d),
      elbow = get("elbow" + d),
      wrist = get("wrist" + d);
    // Momentum travels through the shoulder, then elbow, then fingertips.
    // The opposite arm folds back into guard as the leading arm extends.
    const wind = wave(t, 0.07, 0.257, 0.293, 0.459);
    const raise = wave(t, 0.196, 0.356, 0.397, 0.522);
    const swing = wave(t, 0.307, 0.492, 0.574, 0.856);
    const reach = wave(t, 0.431, 0.549, 0.586, 0.798);
    const flick = wave(t, 0.487, 0.562, 0.589, 0.735);
    const rebound = bell(t, 0.618, 0.043);
    const relax = 1 - wave(t, 0, 0.163, 0.749, 1);
    const arc = scholar ? 1.07 : soldier ? 0.62 : 0.34;
    if (front) {
      arm.rotation.set(
        -0.29 * relax +
          0.25 * wind -
          (soldier ? 1.32 : 0.87) * raise -
          (soldier ? 1.664 : scholar ? 1.465 : 1.548) * swing +
          (soldier ? 0.168 : -0.233) * recover,
        d * (-0.21 * relax + 0.28 * wind + 0.37 * raise + 0.407 * reach),
        d * (0.205 + 0.369 * wind + arc * raise + 0.154 * reach + 0.34 * after),
      );
      elbow.rotation.x =
        -0.492 * relax -
        0.83 * wind -
        0.671 * raise +
        0.494 * reach -
        0.274 * rebound -
        0.43 * after;
      elbow.rotation.y = d * (-0.213 * relax - 0.458 * wind + 0.274 * reach);
      wrist.rotation.y =
        d * (-0.46 * wind + 0.368 * raise - 0.213 * flick + 0.34 * rebound);
      wrist.rotation.z =
        d *
        (0.13 * relax +
          0.39 * wind -
          0.296 * raise +
          0.24 * flick -
          0.237 * recover);
      wrist.rotation.x = 0.073 - 0.29 * raise + 0.148 * flick - 0.263 * rebound;
    } else {
      arm.rotation.set(
        -0.562 * wind - 0.455 * raise + 0.362 * swing - 0.421 * after,
        d * (-0.36 - 0.32 * wind + 0.62 * swing),
        d * (0.15 + 0.17 * wind + arc * 0.65 * swing + 0.195 * recover),
      );
      elbow.rotation.x = -0.28 - 0.36 * wind - 0.505 * swing - 0.131 * after;
      elbow.rotation.y = d * (-0.294 - 0.495 * wind + 0.327 * raise);
      wrist.rotation.z = d * (-0.256 * wind + 0.343 * after);
      wrist.rotation.y = d * (-0.266 + 0.37 * wind - 0.301 * after);
      if (scholar) {
        arm.rotation.z += d * 0.821 * swing;
        arm.rotation.x -= 0.68 * after;
      } else if (!soldier) {
        arm.rotation.x -= 0.724 * wind + 0.342 * reach;
        elbow.rotation.x -= 0.49 * after;
      }
    }
  }
}

export function guardPose(root: T.Group, t: number) {
  const lean = wave(t, 0.173, 0.476, 0.571, 0.713);
  if (!lean) return;
  const upper = root.getObjectByName("upper")!,
    head = root.getObjectByName("head")!;
  upper.rotation.x -= lean * 0.056;
  head.rotation.x += lean * 0.151;
  for (const d of [-1, 1]) {
    const arm = root.getObjectByName("arm" + d);
    if (arm) {
      arm.rotation.x -= 0.312 * lean;
      arm.rotation.z += d * 0.157 * lean;
    }
  }
}
