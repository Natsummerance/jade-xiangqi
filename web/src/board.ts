import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { boardArt, face, shadow } from "./wood";
import { createActor, poseActor, createFX, poseFX } from "./actors";
import type { Board, Step } from "./common";
const V = T.Vector3,
  tau = Math.PI * 2;
const smooth = (t: number) => {
  t = Math.min(1, Math.max(t, 0));
  return t * t * (3 - 2 * t);
};
const geo = (r: number) => new T.CircleGeometry(r, 80).rotateX(-Math.PI / 2);
const surface = (color: number) =>
  new T.MeshStandardMaterial({ color, roughness: 0.51 });
function mesh(g: T.BufferGeometry, m: T.Material, parent: T.Object3D, y = 0) {
  const o = new T.Mesh(g, m);
  o.position.y = y;
  parent.add(o);
  return o;
}
export class Table {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(14, 1, 0.1, 160);
  renderer: T.WebGLRenderer;
  pucks = new T.Group();
  marks = new T.Group();
  coins = new Map<string, T.Group>();
  shadows = shadow();
  busy = false;
  flip = false;
  angle = 24;
  speed = 1;
  film = true;
  finish = false;
  aim = new V();
  eye = new V();
  plane = new T.Plane(new V(0, 1, 0), -0.1);
  ray = new T.Raycaster();
  board: Board = [];
  selected = -1;
  constructor(
    readonly el: HTMLElement,
    readonly pick: (i: number) => void,
  ) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    }));
    el.append(renderer.domElement);
    renderer.setPixelRatio(
      Math.min(Math.max(1.6, window.devicePixelRatio || 1), 2),
    );
    const sun = new T.DirectionalLight(0xfff1d9, 2.05);
    sun.position.set(-5, 10, -5);
    const rim = new T.DirectionalLight(0xffefcf, 0.72);
    rim.position.set(4, 2, 3);
    this.scene.add(
      this.pucks,
      this.marks,
      sun,
      rim,
      new T.HemisphereLight(0xfffaff, 0xc29979, 1.72),
    );
    const slab = (
      w: number,
      h: number,
      y: number,
      th: number,
      color: number,
      bevel = 0.06,
    ) =>
      mesh(
        new RoundedBoxGeometry(w, th, h, 4, bevel),
        surface(color),
        this.scene,
        y,
      );
    slab(9.78, 10.78, -0.29, 0.28, 0x331608, 0.11);
    slab(9.79, 10.79, -0.196, 0.047, 0xd69b4c);
    slab(9.82, 10.82, -0.115, 0.17, 0x602708, 0.08);
    slab(9.69, 10.69, -0.042, 0.071, 0xeead58);
    slab(9.58, 10.58, -0.026, 0.05, 0x50200d);
    mesh(
      new T.PlaneGeometry(9.4, 10.4).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: boardArt() }),
      this.scene,
      0.002,
    );
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    let down = -1;
    el.addEventListener("pointerdown", (e) => {
      down = this.at(e);
      if (down !== -1) el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      const i = this.at(e);
      el.style.cursor =
        i !== -1 && (this.board[i] || this.selected >= 0)
          ? "pointer"
          : "default";
    });
    el.addEventListener("pointerup", (e) => {
      if (this.busy || e.button !== 0) return;
      const i = this.at(e);
      if (i < 0) {
        this.pick(-1);
        return;
      }
      if (i >= 0 && down >= 0) {
        if (i !== down && this.board[down] && this.selected !== down)
          this.pick(down);
        this.pick(i);
      }
      down = -1;
    });
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      this.pick(-1);
    });
  }
  at(e: PointerEvent) {
    const r = this.el.getBoundingClientRect();
    this.ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.x) / r.width) * 2 - 1,
        1 - ((e.clientY - r.y) / r.height) * 2,
      ),
      this.camera,
    );
    const p = this.ray.ray.intersectPlane(this.plane, new V());
    if (!p) return -1;
    let x = Math.round(p.x + 4),
      y = Math.round(p.z + 4.5);
    return x >= 0 && x < 9 && y >= 0 && y < 10
      ? this.flip
        ? 89 - x - y * 9
        : x + y * 9
      : -1;
  }
  point(i: number) {
    if (this.flip) i = 89 - i;
    return new V((i % 9) - 4, 0, Math.floor(i / 9) - 4.5);
  }
  resize() {
    const w = this.el.clientWidth,
      h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    const a = (this.angle * Math.PI) / 180,
      ratio = w / h;
    this.camera.aspect = ratio;
    this.camera.updateProjectionMatrix();
    const dist = Math.max(
      (5.43 * Math.cos(a) + 0.47 * Math.sin(a)) / 0.121,
      5.02 / (ratio * 0.122) + 5.5 * Math.sin(a),
    );
    this.aim.set(0, 0, 0.18 * Math.sin(a) * 2 + 0.08);
    this.eye.set(0, Math.cos(a) * dist, Math.sin(a) * dist).add(this.aim);
    this.home();
  }
  home() {
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.aim);
    this.draw();
  }
  draw() {
    this.renderer.render(this.scene, this.camera);
  }
  coin(code: string) {
    let key = code.endsWith("?") ? "xx?" : code;
    let cache = this.coins.get(key);
    if (cache) return cache.clone();
    const g = new T.Group(),
      dis = new T.Group();
    g.add(dis);
    // Turned boxwood. Each lathed band has a distinct polished edge.
    const lathe = (pts: number[][], color: number) =>
      mesh(
        new T.LatheGeometry(
          pts.map(([x, y]) => new T.Vector2(x, y)),
          72,
        ),
        surface(color),
        dis,
      );
    lathe(
      [
        [0, 0.007],
        [0.37, 0.007],
        [0.409, 0.019],
        [0.432, 0.045],
        [0.433, 0.153],
        [0.426, 0.177],
        [0.407, 0.195],
        [0, 0.195],
      ],
      0xa3541e,
    );
    lathe(
      [
        [0.43, 0.058],
        [0.437, 0.068],
        [0.437, 0.086],
        [0.43, 0.1],
      ],
      0xe4a65d,
    );
    lathe(
      [
        [0.43, 0.139],
        [0.435, 0.154],
        [0.429, 0.18],
        [0.413, 0.204],
        [0.39, 0.211],
        [0.365, 0.204],
      ],
      0xf6c37e,
    );
    mesh(
      geo(0.402),
      new T.MeshBasicMaterial({ map: face(code), side: T.DoubleSide }),
      dis,
      0.214,
    );
    const sh = mesh(
      new T.PlaneGeometry(1.28, 1.28).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        transparent: true,
        map: this.shadows,
        depthWrite: false,
      }),
      g,
      0.008,
    );
    sh.position.x = 0.032;
    sh.position.z = 0.042;
    sh.renderOrder = -3;
    this.coins.set(key, g);
    return g.clone();
  }
  show(
    board: Board,
    selected = -1,
    legal: number[][] = [],
    last?: Step,
    hint?: number[] | null,
  ) {
    this.board = board;
    this.selected = selected;
    this.pucks.clear();
    this.marks.children.forEach((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose();
        m.material.dispose();
      }
    });
    this.marks.clear();
    const ring = (
      i: number,
      r: number,
      w: number,
      color: number,
      opacity = 1,
      y = 0.021,
    ) => {
      let o = mesh(
        new T.RingGeometry(r - w, r, 64).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthWrite: false,
        }),
        this.marks,
      );
      o.position.copy(this.point(i)).y = y;
    };
    if (last)
      for (let i of [last.from, last.to]) {
        ring(i, 0.478, 0.047, 0x9b3616, 0.82);
        ring(i, 0.445, 0.43, 0xc3470e, 0.17);
      }
    board.forEach((c, i) => {
      if (c) {
        let g = this.coin(c);
        g.name = String(i);
        g.position.copy(this.point(i));
        this.pucks.add(g);
        if (i === selected || i === hint?.[0]) {
          g.children[0].position.y = 0.1;
          ring(i, 0.499, 0.058, 0xfff4bd);
          ring(i, 0.54, 0.045, 0xac3017);
        }
      }
    });
    for (const [f, i] of legal)
      if (f === selected) {
        if (board[i]) ring(i, 0.482, 0.059, 0xc42411, 1, 0.23);
        else {
          ring(i, 0.152, 0.151, 0x12695b);
          ring(i, 0.184, 0.032, 0xffe7ac);
        }
      }
    if (hint) {
      let a = this.point(hint[0]),
        b = this.point(hint[1]),
        len = a.distanceTo(b);
      ring(hint[1], 0.49, 0.066, 0x087c71, 1, 0.25);
      if (len > 0.1) {
        const v = b.clone().sub(a).normalize();
        const line = mesh(
          new T.CylinderGeometry(0.045, 0.045, len - 0.45, 12),
          new T.MeshBasicMaterial({ color: 0x0a7466 }),
          this.marks,
        );
        line.position.copy(a).lerp(b, 0.5).y = 0.37;
        line.quaternion.setFromUnitVectors(new V(0, 1, 0), v);
        const head = mesh(
          new T.ConeGeometry(0.15, 0.32, 16),
          new T.MeshBasicMaterial({ color: 0x0a7466 }),
          this.marks,
        );
        head.position.copy(b).addScaledVector(v, -0.21).y = 0.37;
        head.quaternion.copy(line.quaternion);
      }
    }
    this.draw();
  }
  run(ms: number, fn: (t: number) => void) {
    this.busy = true;
    this.finish = false;
    return new Promise<void>((resolve, reject) => {
      let start = performance.now();
      const tick = (now: number) => {
        let t = this.finish
          ? 1
          : Math.min(1, Math.max(0, ((now - start) * this.speed) / ms));
        try {
          fn(t);
          this.draw();
        } catch (err) {
          this.busy = false;
          reject(err);
          return;
        }
        if (t < 1) requestAnimationFrame(tick);
        else {
          this.busy = false;
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });
  }
  async shuffle(board: Board) {
    this.show(board);
    const stagger = this.pucks.children.map(() => Math.random() * 0.14);
    const tops = this.pucks.children.map((g) => {
      const c = board[+g.name]!;
      if (!c.endsWith("?")) return null;
      const top = this.coin(c.slice(0, 2)).children[0];
      g.add(top);
      return top;
    });
    await this.run(this.film ? 1570 : 410, (t) => {
      this.pucks.children.forEach((g, j) => {
        let i = +g.name,
          p = this.point(i);
        let q = smooth((t - stagger[j]) / 0.86);
        if (board[i]?.endsWith("?")) {
          const turn = smooth(q / 0.32);
          const top = tops[j]!;
          top.visible = turn < 0.5;
          top.rotation.x = turn * Math.PI;
          g.children[0].visible = !top.visible;
          const k = Math.sin(q * Math.PI);
          g.position.copy(p).multiplyScalar(1 - k * 0.94);
          g.position.x += Math.cos(j * 1.72 + tau * q) * k * 1.55;
          g.position.z += Math.sin(j * 1.72 + tau * q) * k * 1.55;
          g.position.y = k * (0.6 + (j % 7) * 0.29);
          g.children[0].rotation.x =
            (turn - 1) * Math.PI + smooth((q - 0.3) / 0.66) * tau;
        } else {
          g.scale.setScalar(smooth((t - 0.76) / 0.24));
          g.position.y = (1 - g.scale.x) * 1.8;
        }
      });
    });
  }
  async motion(m: Step, impact: () => void) {
    const a = this.point(m.from),
      b = this.point(m.to),
      taking = !!m.captured;
    const token = this.pucks.getObjectByName(String(m.from))!;
    const victim = taking
      ? this.pucks.getObjectByName(String(m.to))
      : undefined;
    const cinematic = this.film && m.from !== m.to;
    const actor = cinematic ? createActor(m.piece) : null;
    const other = cinematic && m.captured ? createActor(m.captured) : null;
    const fx = cinematic ? createFX(m.piece) : null;
    const objects = [actor, other, fx].filter(Boolean) as T.Group[];
    for (const o of objects) this.scene.add(o);
    const delta = b.clone().sub(a),
      length = delta.length(),
      axis = delta.normalize();
    const heading = Math.atan2(axis.x, axis.z),
      side = heading > 0 ? -1 : 1;
    const wide = [m.piece, m.captured].filter(
      (piece) => piece && "BN".includes(piece[1]),
    ).length;
    const gap = 1.108 + 0.201 * wide;
    const replacement = m.revealed ? this.coin(m.revealed) : null;
    if (replacement) {
      this.pucks.add(replacement);
      replacement.visible = false;
      replacement.position.copy(b);
    }
    let struck = false;
    const fly = m.piece[1] === "N" ? 0.61 : m.piece[1] === "R" ? 0.025 : 0.103;
    const home = this.eye.clone().sub(this.aim);
    const homePitch = Math.atan2(home.y, home.z);
    const homeDistance = home.length();
    const pos = new V(),
      look = new V(),
      target = new V(),
      framing = new V(),
      close = new V();
    const startPitch = this.angle === 0 ? Math.PI / 2 - 0.001 : homePitch;
    const frame = this.el.getBoundingClientRect();
    const canvas = this.renderer.domElement;
    const width = window.innerWidth,
      height = window.innerHeight;
    const fit = Math.max(1, (taking ? 1.03 : 0.857) / (width / height));
    const dpr = this.renderer.getPixelRatio();
    if (cinematic) {
      // Preserve the projection of the resting board as we expand the render area.
      // The player and the contact point then travel to the centre of the viewport.
      document.body.classList.add("cinema");
      document.body.append(canvas);
      canvas.classList.add("cinemaView");
      this.renderer.setPixelRatio(Math.min(1.5, dpr));
      this.renderer.setSize(width, height, false);
    }
    try {
      await this.run(
        cinematic ? (taking ? 2380 : 1680) : m.revealed ? 570 : 330,
        (t) => {
          // A brief hold on contact leaves enough time to read the answer and the recoil.
          if (cinematic && taking)
            t -= 0.61 * (t - 0.65) * Math.exp(-(((t - 0.65) / 0.075) ** 2));
          const p = smooth((t - 0.1) / 0.565),
            arc = Math.sin(p * Math.PI);
          const hit = smooth((t - 0.487) / 0.157);
          const recoil = smooth((t - 0.643) / 0.133);
          const land = smooth((t - 0.72) / 0.224);
          const approach = smooth((t - 0.085) / 0.438);
          const flash = Math.exp(-(((t - 0.657) / 0.04) ** 2));
          const power = smooth(t / 0.16) * (1 - smooth((t - 0.797) / 0.18));
          pos.lerpVectors(a, b, p);
          target.copy(b);
          if (cinematic && taking) {
            // Approach the front of the defender before committing the final step.
            // Even on adjacent intersections there must be room for both silhouettes.
            const brace = (0.113 + 0.049 * wide) * smooth((t - 0.113) / 0.285);
            const distance = gap + brace - (0.284 - 0.034 * wide) * hit;
            const remaining =
              (length * (1 - approach) + distance * approach) * (1 - land);
            pos.copy(b).addScaledVector(axis, -remaining);
            target.addScaledVector(axis, brace + 0.457 * recoil);
          }
          const elevation =
            (cinematic && taking ? Math.sin(approach * Math.PI) : arc) * fly;
          if (t >= 0.65 && !struck) {
            struck = true;
            impact();
          }
          token.position.copy(pos);
          if (actor && fx) {
            token.children[0].scale.setScalar(Math.max(0.001, 1 - power));
            if (victim) {
              victim.children[0].scale.setScalar(1 - smooth(t / 0.182));
              victim.position.copy(target);
              victim.scale.setScalar(1 - smooth((t - 0.668) / 0.242));
            }
            actor.position.copy(pos).y += elevation;
            actor.scale.setScalar(power);
            actor.rotation.y = heading + (taking ? side * 0.315 * power : 0);
            if (taking && t > 0.278)
              poseActor(actor, (t - 0.278) / 0.672, "execute");
            else poseActor(actor, taking ? t / 0.278 : t, "move");
            if (other) {
              other.position.copy(target).y +=
                0.127 * Math.sin(Math.PI * smooth((t - 0.65) / 0.227));
              other.scale.setScalar(smooth(t / 0.182));
              other.rotation.y = heading + Math.PI - side * 0.365 * power;
              poseActor(other, (t - 0.646) / 0.299, "death");
            }
            fx.position.copy(pos);
            fx.rotation.y = heading;
            poseFX(fx, t, taking);
            // Orbit over the near shoulder for a move. Frame both figures broadside on contact.
            const zoom = smooth(t / 0.262) * (1 - smooth((t - 0.752) / 0.248));
            const viewHeight = T.MathUtils.lerp(frame.height, height, zoom);
            const viewWidth = T.MathUtils.lerp(frame.width, width, zoom);
            this.camera.setViewOffset(
              viewWidth,
              viewHeight,
              -frame.x * (1 - zoom),
              -frame.y * (1 - zoom),
              width,
              height,
            );
            const yaw =
              heading + side * (taking ? 1.074 + 0.687 * t : 0.472 + 0.753 * t);
            look.copy(pos);
            if (taking)
              look.addScaledVector(
                axis,
                Math.min(1.39, pos.distanceTo(target)) * 0.477 * (1 - land),
              );
            look.y += 0.745 + elevation * (taking ? 0.524 : 0.823);
            const pitch = T.MathUtils.lerp(
              startPitch,
              taking ? 0.536 - 0.157 * hit : 0.623 - 0.172 * p,
              zoom,
            );
            const cinematicDistance =
              fit *
              (taking
                ? 15.5 + 0.893 * wide - 1.44 * hit + 1.012 * recoil
                : 12.62 + 0.7 * arc);
            const distance = T.MathUtils.lerp(
              homeDistance,
              cinematicDistance,
              zoom,
            );
            framing.lerpVectors(this.aim, look, zoom);
            close
              .set(
                Math.cos(pitch) * Math.sin(yaw * zoom),
                Math.sin(pitch),
                Math.cos(pitch) * Math.cos(yaw * zoom),
              )
              .multiplyScalar(distance);
            if (taking) {
              framing.y += Math.sin(t * 182) * flash * 0.047;
              close.multiplyScalar(1 - 0.046 * flash);
            }
            this.camera.position.copy(framing).add(close);
            this.camera.lookAt(framing);
          } else {
            token.position.y = elevation;
            if (victim) victim.scale.setScalar(1 - smooth((t - 0.57) / 0.3));
          }
          if (replacement) {
            const q = smooth(
              (t - (cinematic ? 0.76 : 0.4)) / (cinematic ? 0.24 : 0.6),
            );
            token.visible = q < 0.5;
            replacement.visible = !token.visible;
            token.children[0].rotation.z = q * Math.PI;
            replacement.children[0].rotation.z = (q - 1) * Math.PI;
            replacement.position.y = 0.38 * Math.sin(q * Math.PI);
          }
        },
      );
    } finally {
      for (const o of objects) {
        this.scene.remove(o);
        o.traverse((c) => {
          if (
            c instanceof T.Mesh ||
            c instanceof T.Points ||
            c instanceof T.Sprite ||
            c instanceof T.Line
          ) {
            c.geometry?.dispose();
            for (const m of [c.material].flat()) {
              m.map?.dispose();
              m.dispose();
            }
          }
        });
      }
      if (cinematic) {
        this.camera.clearViewOffset();
        document.body.classList.remove("cinema");
        canvas.classList.remove("cinemaView");
        this.el.append(canvas);
        this.renderer.setPixelRatio(dpr);
        this.resize();
      } else this.home();
    }
  }
}
