import { stature, cutMantle } from "./actors/stature";
import { adorn, bindSilk, fitSilk, silk, gust, crest } from "./actors/chasing";
import { opera } from "./actors/opera";
import { dressMaterial } from "./actors/finish";
import * as T from "three";
import { Atelier, pi, sides } from "./actors/atelier";
import { court } from "./actors/court";
import { beast } from "./actors/beasts";
import { relic } from "./actors/relics";
export { createFX, poseFX } from "./actors/ritual";

type Phase = "move" | "execute" | "death";
interface Joint {
  object: T.Group;
  at: T.Vector3;
  turn: T.Euler;
  size: T.Vector3;
}
interface Rig {
  sun: boolean;
  kind: string;
  links: Map<string, Joint>;
  face?: T.Mesh;
  cloth: number[][];
  hands: T.Mesh[];
}
const rigs = new WeakMap<T.Group, Rig>();
const prototypes = new Map<string, T.Group>();
const classes: Record<string, string> = { X: "A", Y: "N", Z: "C" };

function sculpt(sun: boolean, kind: string) {
  const s = new Atelier(sun);
  const fate = s.joint(s.root, "fate");
  const body = s.joint(fate, "body");
  if (kind === "N" || kind === "B") beast(s, body, kind);
  else if (kind === "R" || kind === "C") relic(s, body, kind);
  else court(s, body, kind);
  const upper = body.getObjectByName("upper") as T.Group;
  adorn(s, upper, kind);
  silk(s, upper, kind);
  if ("KAP".includes(kind))
    for (const d of sides) {
      const arm = body.getObjectByName("arm" + d) as T.Group;
      crest(s, s.joint(arm, "tuft" + d), d, kind);
    }
  const root = s.finish();
  if (upper.getObjectByName("expression")) {
    stature(body, kind, sun);
    cutMantle(upper.getObjectByName("cape")!);
  }
  return root;
}

/** Every instance owns its GPU resources. Unuploaded templates are shared across turns. */
export function createActor(code: string): T.Group {
  const sun = code[0] === "r",
    kind = "KABNRCP".includes(code[1]) ? code[1] : classes[code[1]] || "P";
  const key = (sun ? "r" : "b") + kind;
  let prototype = prototypes.get(key);
  if (!prototype) {
    prototype = sculpt(sun, kind);
    prototypes.set(key, prototype);
  }
  const root = prototype.clone();
  root.name = "actor:" + code;
  const links = new Map<string, Joint>(),
    materials = new Map<T.Material, T.Material>();
  root.traverse((o) => {
    if (o instanceof T.Group && o !== root)
      links.set(o.name, {
        object: o,
        at: o.position.clone(),
        turn: o.rotation.clone(),
        size: o.scale.clone(),
      });
    if (o instanceof T.Mesh) {
      o.geometry = o.geometry.clone();
      if (!materials.has(o.material)) {
        const copy = o.material.clone();
        dressMaterial(copy, sun);
        materials.set(o.material, copy);
      }
      o.material = materials.get(o.material)!;
    }
  });
  bindSilk(root);
  const cloth: number[][] = [];
  for (const part of links.get("cape")?.object.children ?? [])
    if (part instanceof T.Mesh && part.morphTargetInfluences)
      cloth.push(part.morphTargetInfluences);
  rigs.set(root, {
    kind,
    sun,
    links,
    cloth,
    hands: sides
      .map((d) => root.getObjectByName("fingers" + d) as T.Mesh)
      .filter(Boolean),
    face: root.getObjectByName("expression") as T.Mesh | undefined,
  });
  poseActor(root, 0, "move");
  return root;
}

function bell(t: number, center: number, width: number) {
  return Math.exp(-(((t - center) / width) ** 2));
}

/** Pose from the bind pose on every tick, so slow motion and scrubbing are deterministic. */
export function poseActor(root: T.Group, progress: number, phase: Phase): void {
  const rig = rigs.get(root);
  if (!rig) return;
  const { kind: k, sun, links } = rig;
  for (const { object, at, turn, size } of links.values()) {
    object.position.copy(at);
    object.rotation.copy(turn);
    object.scale.copy(size);
  }
  const at = (name: string) => links.get(name)!.object;
  const body = at("body"),
    upper = at("upper"),
    head = at("head"),
    fate = at("fate");
  const t = T.MathUtils.clamp(progress, 0, 1);
  const fall = phase === "death",
    strike = phase === "execute",
    walk = phase === "move";
  const dir = sun ? 1 : -1;
  const beat = Math.sin(pi * t);
  const stride = walk ? Math.sin(pi * t * (sun ? 4 : 6)) : 0;
  const lunge = strike ? bell(t, 0.554, 0.141) : 0,
    prep = strike ? bell(t, 0.247, 0.177) : 0;
  const gather = walk ? beat * 0.23 : prep;
  const turn = dir * Math.sin(pi * t * 2);
  const impact = fall
    ? bell(t, 0.161, 0.146) * T.MathUtils.smoothstep(t, 0, 0.099)
    : 0;
  const fade = fall ? T.MathUtils.smoothstep(t, 0.325, 1) : 0;
  const sweep = walk ? 0.28 * turn : dir * (prep - 0.86 * lunge);
  const snap = lunge - 0.58 * prep;
  const bob = walk ? stride * stride : 0;
  const stagger = fall ? T.MathUtils.smoothstep(t, 0.08, 0.83) : 0;

  body.position.y += 0.043 * bob + 0.024 * gather + 0.065 * impact;
  upper.rotation.x += 0.073 * beat + 0.262 * snap - 0.254 * impact;
  upper.rotation.y += sweep * 0.229;
  head.rotation.x -= 0.065 * beat + 0.134 * prep + 0.144 * impact;
  head.rotation.y -= 0.18 * sweep;
  if (k === "K" || k === "A" || k === "P") {
    for (const hand of rig.hands) {
      const hold = hand.userData.hold;
      const curl =
        hold + (0.914 - hold) * (0.29 * prep + 0.51 * lunge) + 0.038 * beat;
      hand.morphTargetInfluences![0] = curl * (1 - 0.88 * stagger);
    }
    const air = 0.26 + 0.31 * beat + 0.29 * lunge + 0.27 * impact;
    const wave = 2 * pi * t * (walk ? 1.22 : 1.64);
    for (const curl of rig.cloth) {
      curl[0] = air * Math.cos(wave);
      curl[1] = air * Math.sin(wave);
    }
    // Two distinct facial beats: gather the brows, then blink on recoil.
    const close = fall
      ? Math.max(impact, stagger)
      : strike
        ? bell(t, 0.327, 0.042) * 0.82
        : bell(t, 0.741, 0.029);
    for (const d of sides) {
      const eye = links.get("eye" + d)?.object,
        brow = links.get("brow" + d)?.object;
      if (eye) {
        if (rig.face) {
          const glance = walk
            ? 0.047 * turn
            : dir * (0.135 * bell(t, 0.314, 0.14) - 0.081 * lunge);
          eye.rotation.y += glance - d * 0.039;
          eye.rotation.x += 0.049 * prep + 0.096 * impact;
          eye.position.z -= 0.0063 * T.MathUtils.smoothstep(close, 0.54, 0.915);
        } else eye.scale.y *= 1 - 0.953 * close;
      }
      const iris = at("iris" + d);
      if (!rig.face)
        iris.position.x += 0.0034 * dir * (lunge - prep) + 0.0016 * turn;
      iris.position.y -= 0.0017 * (impact + gather);
      iris.scale.x *= 1 - 0.044 * gather;
      const fringe = at("wisp" + d);
      fringe.rotation.x +=
        0.048 * beat +
        0.128 * bell(t, 0.615, 0.097) * (strike ? 1 : 0) -
        0.039 * stride;
      fringe.rotation.z += d * (0.051 * beat + 0.139 * gather) + 0.055 * sweep;
      const ear = at("earring" + d);
      ear.rotation.x += 0.3 * stride + 0.42 * prep - 0.48 * lunge;
      ear.rotation.z += 0.26 * sweep + d * 0.12 * beat;
      if (brow && rig.face) {
        brow.position.y -= 0.0026 * prep + 0.0014 * lunge;
        brow.rotation.z += d * (0.084 * prep + 0.023 * lunge - 0.055 * impact);
      } else if (brow) {
        brow.rotation.z +=
          d * (0.147 * gather + 0.092 * lunge - 0.15 * stagger);
        brow.position.y += 0.008 * beat - 0.009 * prep;
      }
    }
    if (rig.face?.morphTargetInfluences) {
      const weights = rig.face.morphTargetInfluences;
      weights[0] = close * 1.02;
      weights[1] =
        (k === "K" ? 0.23 : k === "A" ? 0.05 : 0.143) +
        0.51 * prep +
        0.24 * lunge +
        0.18 * impact;
      weights[2] = (k === "P" ? 0.16 : 0.087) * lunge + 0.152 * impact;
      for (const d of sides) {
        const lid = at("lid" + d);
        lid.position.y -= close * 0.017 + 0.0015 * prep;
        lid.scale.y *= 1 - 0.54 * close;
        lid.position.z += close * 0.001;
      }
      const mane = at("mane");
      mane.rotation.x = 0.095 + 0.128 * gather + 0.26 * lunge - 0.078 * stride;
      mane.rotation.z = 0.092 * turn + 0.16 * sweep;
      mane.rotation.y = 0.38 * sweep;
    } else {
      const mouth = at("mouth");
      mouth.scale.y = 1 + 0.42 * impact + 0.52 * lunge - 0.11 * prep;
      mouth.position.y -= 0.0056 * lunge;
    }
    const cape = at("cape");
    cape.rotation.x +=
      0.22 * beat + 0.093 * stride + 0.327 * lunge - 0.14 * fade;
    cape.rotation.z += 0.16 * sweep;
    for (const d of sides) {
      const arm = at("arm" + d);
      arm.rotation.x += 0.269 * d * stride;
      arm.rotation.z += d * (0.111 * beat + 0.19 * gather);
      if (k === "K") {
        // The scarlet emperor raises his decree. The sea king calls up both arms.
        const right = d === dir;
        arm.rotation.x -= right
          ? 1.357 * gather + 0.665 * lunge
          : 0.24 * gather + 0.294 * lunge;
        arm.rotation.z += d * (sun ? 0.295 * lunge : 0.86 * lunge);
        if (!sun) arm.rotation.x -= 0.463 * beat;
      } else if (k === "A") {
        arm.rotation.x -= 0.56 * beat + 0.34 * gather;
        arm.rotation.z += d * (0.466 * gather - 0.527 * lunge);
        arm.rotation.y += d * (0.323 * snap + 0.109 * beat);
        if (sun && d === 1) {
          arm.rotation.x -= 0.446 * lunge;
          for (let i = 0; i < 9; i++)
            at("fan" + i).rotation.z *= 1 - 0.64 * gather + 0.18 * lunge;
        }
      } else if (sun) {
        arm.rotation.x -=
          Math.max(0, stride * d) * 0.944 + 0.759 * gather - 0.432 * lunge;
        arm.rotation.y -= d * (0.179 + 0.389 * lunge + 0.16 * bob);
        at("drum").scale.setScalar(1 + 0.076 * bob + 0.129 * lunge);
      } else {
        arm.rotation.x -= 0.645 * gather + 1.044 * lunge + 0.116 * beat;
        arm.rotation.z += d * (0.719 * gather - 0.41 * lunge);
      }
      const elbow = links.get("elbow" + d)?.object,
        wrist = links.get("wrist" + d)?.object;
      if (elbow)
        elbow.rotation.x -=
          0.16 * beat + 0.25 * gather + 0.13 * d * stride - 0.23 * lunge;
      if (wrist) {
        wrist.rotation.x += 0.21 * snap + 0.17 * stride;
        wrist.rotation.z += d * (0.13 * beat + 0.37 * lunge - 0.22 * prep);
      }
      arm.rotation.z += d * (impact * 0.824 - stagger * 0.419);
      arm.rotation.x += stagger * 0.321;
    }
    if (k !== "P") {
      at("halo").rotation.z += dir * t * (walk ? pi / 4 : pi);
      at("halo").scale.multiplyScalar(1 + 0.175 * lunge + 0.048 * beat);
      if (k === "K") {
        upper.rotation.y -= 0.274 * sweep;
        head.rotation.x += 0.109 * snap;
      } else {
        upper.rotation.y += 0.562 * sweep;
        if (!sun) at("astrolabe").rotation.z -= pi * 2 * t;
      }
    } else if (!sun) {
      for (let i = -2; i <= 2; i++) {
        const tail = at("tail" + i);
        tail.rotation.z +=
          0.187 * Math.sin(pi * t * 3 + i * 0.529) + i * 0.088 * snap;
        tail.rotation.x += 0.09 * stride - 0.176 * lunge;
      }
      body.rotation.y += 0.431 * sweep;
    }
    opera(links, k, sun, t, phase);
  } else if (k === "B" || k === "N") {
    const horse = k === "N";
    const lift = horse ? (sun ? 0.136 : 0.196) * beat : 0.077 * beat;
    body.position.y += lift + 0.11 * prep + 0.048 * stagger;
    body.rotation.x -=
      (horse ? 0.189 : 0.061) * beat +
      (horse ? 0.297 : 0.101) * prep -
      0.097 * lunge;
    upper.rotation.x += 0.091 * snap;
    for (const d of sides) {
      const front = at("front" + d),
        hind = at("hind" + d);
      front.rotation.x -=
        d * stride * (horse ? 0.624 : 0.309) +
        (horse ? 0.877 : 0.402) * gather +
        0.47 * lunge +
        0.488 * stagger;
      hind.rotation.x +=
        d * stride * (horse ? 0.622 : 0.28) + 0.166 * gather - 0.23 * stagger;
      const knee = links.get("frontKnee" + d)?.object,
        back = links.get("hindKnee" + d)?.object;
      if (knee)
        knee.rotation.x +=
          (horse ? 0.51 : 0.17) *
          (Math.max(0, d * stride) + gather + 0.37 * lunge);
      if (back)
        back.rotation.x -=
          (horse ? 0.43 : 0.14) *
          (Math.max(0, -d * stride) + 0.55 * gather + 0.46 * lunge);
      front.position.y += Math.max(0, d * stride) * 0.067;
      hind.position.y += Math.max(0, -d * stride) * 0.067;
      if (!horse)
        at("ear" + d).rotation.y +=
          d * (0.26 * stride - 0.37 * snap - 0.372 * impact);
    }
    if (horse) {
      at("mane").rotation.x += 0.09 * stride + 0.185 * snap;
      at("tail").rotation.y += 0.382 * turn;
      at("tail").rotation.x += 0.241 * beat + 0.202 * snap;
      head.rotation.x += 0.127 * stride + 0.211 * lunge;
      if (!sun) body.rotation.y += sweep * 0.35;
    } else {
      at("shrine").rotation.y += dir * t * pi;
      at("trunk").rotation.x -=
        0.36 * beat + 0.793 * gather + 0.358 * lunge + 0.244 * impact;
      at("trunk").rotation.y += 0.446 * turn;
      head.rotation.z += sun ? 0.185 * sweep : 0.073 * stride;
      if (!sun) head.rotation.x += 0.41 * snap;
    }
  } else if (k === "R") {
    for (const d of sides) {
      for (const f of sides)
        at("wheel" + d + ":" + f).rotation.x += t * pi * (sun ? 5 : 4);
      if (sun)
        at("pennant" + d).rotation.x -=
          0.127 * beat + 0.094 * stride + 0.24 * lunge;
    }
    const beard = links.get("beard")?.object;
    if (beard) {
      beard.rotation.x += 0.13 * Math.sin(t * 20) + 0.34 * snap;
      beard.rotation.z += 0.15 * sweep;
    }
    head.rotation.x += sun ? 0.256 * stride + 0.332 * snap : 0.237 * snap;
    head.position.z += (sun ? 0.194 : 0.241) * lunge;
    body.rotation.z += sun ? 0.082 * stride : 0.061 * turn;
    upper.position.y += sun ? 0.071 * gather : 0.121 * gather;
    if (!sun) upper.rotation.y += 0.296 * sweep;
  } else {
    body.position.y += beat * (sun ? 0.163 : 0.233);
    head.position.y += 0.082 * beat + 0.116 * gather;
    const crest = links.get("crest")?.object,
      incense = links.get("incense")?.object;
    if (crest) crest.rotation.x += 0.21 * beat + 0.137 * stride + 0.31 * snap;
    if (incense) incense.rotation.y += pi * t * (1.6 + 0.55 * prep);
    at("orb").scale.setScalar(1 + 0.49 * gather + 0.652 * lunge + 0.105 * beat);
    at("orb").position.z += 0.306 * lunge;
    if (sun) {
      for (const d of sides) {
        const wing = at("wing" + d);
        wing.rotation.z +=
          d * (0.378 * Math.sin(4 * pi * t) + 0.416 * prep - 0.451 * lunge);
        wing.rotation.y += d * (0.241 * beat - 0.461 * lunge);
        wing.rotation.x -= 0.185 * snap;
      }
      head.rotation.x += 0.233 * snap;
    } else {
      for (let i = 0; i < 3; i++) {
        const gyre = at("gyre" + i);
        gyre.rotation.set(
          0.276 + i * 0.771 + t * pi * (i + 1),
          0.38 + i * 0.946 - t * pi * 2,
          0.19 + i * 0.115 + snap,
        );
        gyre.scale.setScalar(1 + 0.117 * gather - 0.218 * lunge);
      }
    }
  }
  if (fall) {
    // The defeated silhouette changes before it retreats into the board.
    if (k === "K") {
      at("halo").position.y += 0.434 * stagger;
      at("halo").rotation.x -= 1.2 * stagger;
      head.rotation.x += 0.638 * stagger;
      upper.rotation.x += 0.36 * stagger;
    } else if (k === "A") {
      at("halo").scale.multiplyScalar(1 + 0.42 * stagger);
      at("arm" + dir).rotation.x -= 1.016 * stagger;
      at("cape").rotation.y += dir * 0.918 * stagger;
      if (sun)
        for (let i = 0; i < 9; i++)
          at("fan" + i).rotation.z *= 1 - 0.97 * stagger;
      else at("astrolabe").position.y += 0.381 * stagger;
    } else if (k === "P") {
      head.rotation.z += dir * 0.394 * impact;
      if (sun) {
        at("drum").rotation.z += pi * stagger;
        at("drum").position.z += 0.174 * stagger;
      } else
        for (let i = -2; i <= 2; i++)
          at("tail" + i).rotation.x -= 0.991 * stagger;
    } else if (k === "R") {
      for (const d of sides)
        for (const f of sides) {
          const wheel = at("wheel" + d + ":" + f);
          wheel.position.x += d * 0.203 * stagger;
          wheel.rotation.z += d * 1.143 * stagger;
        }
      head.rotation.x += 0.611 * stagger;
    } else if (k === "C") {
      at("orb").position.y += 0.562 * stagger;
      at("orb").scale.multiplyScalar(1 + 0.92 * impact - 0.777 * stagger);
      if (sun)
        for (const d of sides) at("wing" + d).rotation.z -= d * 0.887 * stagger;
      else
        for (let i = 0; i < 3; i++)
          at("gyre" + i).scale.multiplyScalar(1 + i * 0.346 * stagger);
    } else if (k === "N") {
      body.rotation.x -= 0.383 * impact;
      head.rotation.x += 0.318 * stagger;
      at("tail").rotation.x += 0.437 * stagger;
    } else if (k === "B") {
      head.rotation.x += 0.412 * stagger;
      at("shrine").position.y += 0.423 * stagger;
      at("trunk").rotation.x -= 0.793 * impact;
    }
    const collapse: Record<string, number> = {
      K: 0.23,
      A: 0.71,
      B: 0.325,
      N: 0.63,
      R: 0.845,
      C: 0.48,
      P: 0.54,
    };
    fate.rotation.z = dir * stagger * (collapse[k] ?? 0.45);
    fate.rotation.x = -impact * 0.17 - stagger * (sun ? 0.216 : 0.397);
    fate.rotation.y += dir * fade * (k === "C" ? 2 * pi : pi * 0.52);
    const size = 1 - fade;
    fate.scale.set(
      Math.max(0.0001, size),
      Math.max(0.0001, (1 - 0.629 * stagger) * size),
      Math.max(0.0001, size),
    );
    fate.position.y = Math.max(0, 0.088 * impact + 0.244 * fade);
  }
  gust(at, k, t, lunge + impact, stagger);
  fitSilk(root);
}

// Cross-fade the arrival and the anticipation on the rig, before sampling the
// close-up camera. Slerp also avoids wobbling the fan and halo through zero.
const arrivals = new WeakMap<
  T.Group,
  { p: T.Vector3; q: T.Quaternion; s: T.Vector3 }[]
>();
export function approachPose(root: T.Group, t: number, local: number) {
  const blend = T.MathUtils.smoothstep(t, 0.217, 0.336);
  if (blend >= 1) {
    poseActor(root, local, "execute");
    return;
  }
  poseActor(root, t / 0.313, "move");
  if (blend <= 0) return;
  const { links, face, cloth, hands } = rigs.get(root)!;
  const fists = hands.map((h) => h.morphTargetInfluences![0]);
  const drape = cloth[0]?.slice();
  const weights = face?.morphTargetInfluences;
  const start = weights?.slice();
  let cache = arrivals.get(root);
  if (!cache) {
    cache = Array.from(links, () => ({
      p: new T.Vector3(),
      q: new T.Quaternion(),
      s: new T.Vector3(),
    }));
    arrivals.set(root, cache);
  }
  let i = 0;
  for (const { object: o } of links.values()) {
    const a = cache[i++];
    a.p.copy(o.position);
    a.q.copy(o.quaternion);
    a.s.copy(o.scale);
  }
  poseActor(root, local, "execute");
  hands.forEach((h, i) => {
    const w = h.morphTargetInfluences!;
    w[0] = T.MathUtils.lerp(fists[i], w[0], blend);
  });
  if (drape)
    for (const curl of cloth)
      for (let k = 0; k < 2; k++)
        curl[k] = T.MathUtils.lerp(drape[k], curl[k], blend);
  if (weights && start)
    for (let j = 0; j < weights.length; j++)
      weights[j] = T.MathUtils.lerp(start[j], weights[j], blend);
  i = 0;
  for (const { object: o } of links.values()) {
    const a = cache[i++];
    o.position.lerp(a.p, 1 - blend);
    o.quaternion.slerp(a.q, 1 - blend);
    o.scale.lerp(a.s, 1 - blend);
  }
  fitSilk(root);
}
