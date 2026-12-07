import * as T from "three";
import { DivineEffects } from "./divine";

const { sin, cos, PI, min, max } = Math;
const { lerp, smoothstep: step } = T.MathUtils;
const V = T.Vector3;
const clamp = (p: number) => max(0, min(1, p));
const band = (t: number, a: number, b: number, c: number, d: number) =>
  step(t, a, b) * (1 - step(t, c, d));

/** The two long-range set pieces keep their own blocking, but share the
 * parent's clock, hit stop, portrait, sound, check and interruption handling. */
export class Flight {
  readonly sky: boolean;
  readonly effects: DivineEffects;
  readonly length: number;
  private bearing: number;
  private reach: number;
  private reverse: number;
  private local = new V();
  private light = new V();
  private offset = 0;
  private airborne = 0;
  private height = 0;
  private ahead = new V();
  private warm: boolean;
  constructor(
    code: string,
    a: T.Vector3,
    private b: T.Vector3,
    private axis: T.Vector3,
    private side: number,
  ) {
    this.sky = code[1] === "C";
    this.warm = code[0] === "r";
    this.effects = new DivineEffects(this.warm, this.sky);
    this.length = a.distanceTo(b);
    this.bearing = Math.atan2(axis.x, axis.z);
    this.effects.root.position.copy(b);
    this.effects.root.rotation.y = this.bearing;
    // Intersect the actual direction of travel with both pairs of board edges.
    // This works for a flipped board and for diagonal custom movement as well.
    const edge = (p: number, d: number, r: number) =>
      Math.abs(d) < 0.00001 ? Infinity : (Math.sign(d) * r - p) / d;
    this.reach = min(edge(b.x, axis.x, 4.91), edge(b.z, axis.z, 5.41)) + 2.57;
    const room = min(edge(a.x, -axis.x, 4.91), edge(a.z, -axis.z, 5.41)) - 0.54;
    this.reverse = max(0, min(room, max(0.31, 2.1 - this.length)));
  }

  private flight = (p: number, out: T.Vector3) => {
    const sail = 4 * p * (1 - p),
      rise = 1.51 + min(1.36, this.reach * 0.16);
    const z = this.reach * p * (1.19 - 0.19 * p);
    out.set(
      0.19 * sin(p * PI) * (this.warm ? 1 : -1),
      rise * sail - 1.17 * p ** 8,
      z,
    );
  };

  block(t: number, pos: T.Vector3, target: T.Vector3, wide: number) {
    if (this.sky) {
      const float = band(t, 0.182, 0.412, 0.746, 0.922);
      const glide = step(t, 0.686, 0.915);
      const cast = band(t, 0.315, 0.426, 0.564, 0.804);
      // Maintain the line of sight past the intervening piece. The oracle
      // stays on its own file in the air until the falling star lands.
      this.height =
        float * (this.warm ? 2.16 : 2.37) + 0.12 * cast * sin(t * 21);
      this.offset = (-this.length - 0.24 * cast) * (1 - glide);
      pos.copy(this.b).addScaledVector(this.axis, this.offset);
      target
        .copy(this.b)
        .addScaledVector(this.axis, 0.27 * step(t, 0.652, 0.767));
      return this.height;
    }
    const travel = clamp((t - 0.383) / 0.267);
    const dash = travel ** 2 * (1.39 - 0.39 * travel);
    const contact = 0.79 + 0.15 * wide;
    const reverse = this.reverse * step(t, 0.211, 0.389);
    this.offset =
      lerp(-this.length - reverse, -contact, dash) *
      (1 - step(t, 0.647, 0.781));
    this.offset += 0.195 * band(t, 0.667, 0.739, 0.76, 0.846);
    pos.copy(this.b).addScaledVector(this.axis, this.offset);
    this.airborne = clamp((t - 0.65) / 0.282);
    this.flight(this.airborne, this.local);
    target.copy(this.b).addScaledVector(this.axis, this.local.z);
    target.x += cos(this.bearing) * this.local.x;
    target.z -= sin(this.bearing) * this.local.x;
    target.y = this.local.y;
    return (0.018 + 0.018 * sin(t * 97)) * band(t, 0.32, 0.493, 0.643, 0.691);
  }

  // Keep the shadow on the board. A real wooden disc carries the flight,
  // including for hidden victims whose identity has never been disclosed.
  toss(
    t: number,
    victim: T.Object3D,
    defender: T.Group | null,
    target: T.Vector3,
  ) {
    const p = this.airborne;
    const turn = step(t, 0.652, 0.713);
    const disc = victim.children[0];
    const fade = 1 - step(t, 0.899, 0.939);
    const wood = defender ? 1 - band(t, 0, 0.181, 0.654, 0.706) : 1;
    victim.scale.setScalar(1);
    victim.position.copy(this.b);
    victim.children[1].scale.setScalar(1 - step(t, 0.653, 0.721));
    disc.position.copy(target).sub(this.b);
    disc.rotation.set(
      p * PI * (this.warm ? 2.91 : -2.05),
      (this.bearing + this.side * 1.36) * turn,
      0.21 * turn + 0.29 * sin(p * PI * 2),
      "YXZ",
    );
    disc.scale.setScalar(wood * (1 + 0.49 * turn) * fade);
    if (defender) {
      defender.visible = t < 0.714;
      defender.scale.multiplyScalar(1 - turn);
      defender.rotation.x = -0.81 * turn;
      defender.position.y += 0.06 * turn;
    }
  }

  pose(t: number, actor: T.Group, fx: T.Group) {
    if (this.sky) {
      const gather = band(t, 0.213, 0.39, 0.434, 0.551);
      const launch = band(t, 0.41, 0.454, 0.506, 0.645);
      actor.rotation.x =
        0.22 * launch -
        0.22 * gather +
        0.42 * band(t, 0.708, 0.786, 0.816, 0.917);
      actor.rotation.z = this.side * (0.124 * gather - 0.161 * launch);
      const orb = actor.getObjectByName("orb")!;
      if (this.warm)
        orb.scale.multiplyScalar(
          1 - 0.29 * band(t, 0.065, 0.122, 0.294, 0.383),
        );
      orb
        .getWorldPosition(this.local)
        .sub(this.b)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, -this.bearing);
      this.effects.skyfall(t, this.local, this.side);
      fx.position.copy(this.b);
      fx.visible = t > 0.304 && t < 0.946;
      fx.scale.setScalar(step(t, 0.304, 0.446) * (1 - step(t, 0.843, 0.946)));
      return;
    }
    const run = band(t, 0.341, 0.518, 0.649, 0.724);
    actor.rotation.y = this.bearing + this.side * 0.315 * (1 - run);
    actor.rotation.x =
      -0.132 * band(t, 0.285, 0.381, 0.411, 0.459) +
      0.09 * run -
      0.18 * band(t, 0.649, 0.687, 0.703, 0.775);
    actor.rotation.z = 0.058 * sin(t * 36) * run;
    const body = actor.getObjectByName("body")!;
    if (this.warm) {
      for (const d of [-1, 1])
        actor.getObjectByName("pennant" + d)!.rotation.x -=
          run * (0.52 + 0.15 * sin(t * 48 + d));
    } else {
      body.rotation.y += sin(t * 32) * run * 0.08;
    }
    for (const d of [-1, 1])
      for (const f of [-1, 1]) {
        const wheel = actor.getObjectByName("wheel" + d + ":" + f)!;
        wheel.rotation.x = (this.offset + this.length) / 0.222;
      }
    this.effects.charge(t, this.offset, this.airborne, this.flight);
  }

  // Lens distances are computed from the extent projected perpendicular
  // to the camera; on phones the action runs diagonally into depth.
  shot(
    t: number,
    aspect: number,
    look: T.Vector3,
    pos: T.Vector3,
    target: T.Vector3,
  ) {
    const tall = aspect < 0.91;
    const anchor = step(t, 0.21, 0.331);
    if (this.sky) {
      const follow = step(t, 0.496, 0.652);
      const dive = band(t, 0.47, 0.661, 0.728, 0.904);
      const opening = band(t, 0.244, 0.39, 0.503, 0.653);
      const yaw = tall
        ? 0.62 - 0.184 * opening
        : 1.03 + 0.348 * opening + 0.337 * dive;
      const pitch = 0.282 - 0.172 * opening + 0.28 * dive;
      const width = 2.73 + Math.abs(this.offset) * sin(yaw);
      const high =
        2.97 + this.height + Math.abs(this.offset) * sin(pitch) * cos(yaw);
      const broad = 4.84 * max(high, width / aspect);
      const punch =
        max(1, 0.96 / aspect) * (11.34 + 1.03 * step(t, 0.684, 0.811));
      const distance = lerp(
        lerp(max(1, 0.86 / aspect) * 12.15, broad, anchor),
        punch,
        follow,
      );
      look.copy(pos).lerp(this.b, lerp(0.5 * anchor, 1, follow));
      look.y = lerp(0.92 + this.height * (1 - 0.47 * anchor), 0.87, follow);
      this.light.copy(pos).lerp(this.b, step(t, 0.442, 0.623));
      return {
        yaw: this.bearing + this.side * yaw,
        pitch,
        distance,
        bank: this.side * (0.081 * opening - 0.069 * dive),
        light: this.light,
      };
    }
    const run = band(t, 0.345, 0.519, 0.596, 0.648);
    const pursuit = step(t, 0.645, 0.81);
    const launch = step(t, 0.652, 0.758);
    const yaw =
      lerp(tall ? 0.77 : 1.27, tall ? 0.62 : 1.54, pursuit) - 0.24 * run;
    const pitch = lerp(0.359, 0.145, run) + 0.141 * pursuit;
    const separation = pos.distanceTo(target);
    const discovery = band(t, 0.205, 0.309, 0.369, 0.51);
    const ahead = lerp(
      min(1.05, -this.offset * 0.425),
      -this.offset * 0.494,
      discovery,
    );
    look.copy(pos).addScaledVector(this.axis, ahead);
    look.y = 0.786 - 0.101 * run;
    this.ahead.copy(pos).lerp(target, 0.652);
    this.ahead.y = 0.688 + max(0, target.y) * 0.56;
    look.lerp(this.ahead, launch);
    this.light.copy(pos).lerp(this.b, step(t, 0.53, 0.647));
    const pull = max(
      (2.97 + max(0, target.y) * 0.86) * 4.81,
      ((2.51 + separation * sin(yaw) * 0.91) * 4.61) / aspect,
    );
    const normal = max(1, (tall ? 0.94 : 1.04) / aspect) * (13.52 + 0.62 * run);
    const opening = lerp(
      normal,
      max(normal, (4.96 * (2.34 - this.offset * sin(yaw))) / aspect),
      discovery,
    );
    return {
      yaw: this.bearing + this.side * yaw,
      pitch,
      distance: lerp(opening, pull, launch),
      bank: this.side * (0.079 * run - 0.084 * launch),
      light: this.light,
    };
  }
}
