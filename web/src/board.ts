import { swordWind } from "./actors/current";
import { Farewell } from "./actors/farewell";
import { Flight } from "./actors/flight";
import { guardPose } from "./actors/opera";
import { performanceFor, type Cue, type Direction } from "./performance";
import { Flourish } from "./actors/crescent";
import { StageLights } from "./actors/finish";
import { InkCut } from "./ink";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { boardArt, face, shadow } from "./wood";
import {
  approachPose,
  createActor,
  poseActor,
  createFX,
  poseFX,
} from "./actors";
import { glyph, type Board, type Step } from "./common";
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
function release(group: T.Group) {
  const materials = new Set<T.Material>();
  group.traverse((o) => {
    if (
      o instanceof T.Mesh ||
      o instanceof T.Points ||
      o instanceof T.Sprite ||
      o instanceof T.Line
    ) {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) materials.add(m);
    }
  });
  for (const m of materials) {
    if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  }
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
  private cursor = document.createElement("span");
  private cell = 67;
  private cursorOn = false;
  keyboard(e: KeyboardEvent) {
    if (
      this.busy ||
      document.activeElement !== this.el ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return false;
    const delta: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -9,
      ArrowDown: 9,
    };
    if (!Object.hasOwn(delta, e.key) && e.key !== "Enter" && e.key !== " ")
      return false;
    e.preventDefault();
    const d = (this.flip ? -1 : 1) * (delta[e.key] || 0);
    if (!this.cursorOn) {
      this.cursorOn = true;
      this.cell = this.selected >= 0 ? this.selected : this.flip ? 22 : 67;
    }
    const next = this.cell + d;
    if (
      next >= 0 &&
      next < 90 &&
      (Math.abs(d) !== 1 || Math.floor(next / 9) === Math.floor(this.cell / 9))
    )
      this.cell = next;
    this.positionCursor();
    if (!d && !e.repeat) this.pick(this.cell);
    return true;
  }
  private positionCursor() {
    this.cursor.hidden = !this.cursorOn || this.busy;
    if (this.cursor.hidden) return;
    const v = this.point(this.cell).project(this.camera);
    const radius = this.point(this.cell)
      .add(new V(0.52, 0, 0))
      .project(this.camera);
    this.cursor.style.left = (v.x + 1) * 50 + "%";
    this.cursor.style.top = (1 - v.y) * 50 + "%";
    this.cursor.style.width = Math.abs(radius.x - v.x) * 100 + "%";
    const piece = this.board[this.cell];
    const label =
      "abcdefghi"[this.cell % 9] +
      (9 - Math.floor(this.cell / 9)) +
      " " +
      (piece ? piece[0] + " " + glyph(piece) : "");
    if (this.cursor.textContent !== label) this.cursor.textContent = label;
  }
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
    el.tabIndex = 0;
    this.cursor.className = "board-cursor";
    this.cursor.setAttribute("role", "status");
    el.append(this.cursor);
    el.addEventListener("blur", () => {
      this.cursorOn = false;
      this.positionCursor();
    });
    el.addEventListener("focus", () => {
      if (el.matches(":focus-visible")) {
        this.cell = this.selected >= 0 ? this.selected : this.flip ? 22 : 67;
        this.cursorOn = true;
        this.positionCursor();
      }
    });
    let down = -1;
    el.addEventListener("pointercancel", () => {
      down = -1;
    });
    el.addEventListener("lostpointercapture", () => {
      down = -1;
    });
    el.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || this.busy || e.button !== 0) return;
      this.cursorOn = false;
      this.positionCursor();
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
      if (!e.isPrimary || this.busy || e.button !== 0) return;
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
    this.positionCursor();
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
  // Prime both palettes and the instanced burst before the first live camera move.
  // A small scissor keeps the hidden pass cheap while using the real framebuffer.
  async prepareStage() {
    if (!this.film) return;
    const renderer = this.renderer;
    const lights = new StageLights(this.scene, renderer, true);
    const lead = createActor("rP"),
      rival = createActor("bP"),
      aura = createFX("rP");
    const sparks = new Flourish(lead, "rP", true);
    const group = new T.Group();
    group.add(lead, rival, aura, sparks.root);
    poseFX(aura, 0.68, true);
    sparks.pose(0.68, 0.58, new V(), 0);
    this.scene.add(group);
    const old = renderer.getScissor(new T.Vector4());
    const test = renderer.getScissorTest();
    try {
      await renderer.compileAsync(this.scene, this.camera);
      renderer.setScissor(0, 0, 2, 2);
      renderer.setScissorTest(true);
      this.draw();
    } finally {
      renderer.setScissor(old);
      renderer.setScissorTest(test);
      this.scene.remove(group);
      lights.dispose();
      sparks.dispose();
      release(group);
      this.draw();
    }
  }
  run(ms: number, fn: (t: number) => void, accents: number[] = []) {
    this.busy = true;
    this.el.setAttribute("aria-busy", "true");
    this.finish = false;
    return new Promise<void>((resolve, reject) => {
      let nextAccent = 0,
        previous: number | undefined,
        elapsed = 0,
        slow = 0,
        grace = 270;
      const film = this.renderer.domElement.classList.contains("cinemaView");
      const initial = this.renderer.getPixelRatio();
      const tick = (now: number) => {
        const delta = previous === undefined ? 0 : Math.max(0, now - previous);
        previous = now;
        // A pipeline compilation must not skip the anticipation or the contact.
        // With a backgrounded tab, always catch up to the server on resume.
        const hold =
          film && delta < 1000 ? Math.min(grace, Math.max(0, delta - 80)) : 0;
        grace -= hold;
        elapsed += delta - hold;
        if (film) {
          slow = delta > 29 && delta < 300 ? slow + 1 : Math.max(0, slow - 1);
          const ratio = this.renderer.getPixelRatio();
          if (
            delta > 156 &&
            ratio > initial * 0.6 &&
            document.visibilityState === "visible"
          ) {
            this.renderer.setPixelRatio(initial * 0.58);
            slow = 0;
          } else if (slow >= 5 && ratio > initial * 0.66) {
            this.renderer.setPixelRatio(Math.max(initial * 0.66, ratio * 0.81));
            slow = 0;
          }
        }
        let t = this.finish ? 1 : Math.min(1, (elapsed * this.speed) / ms);
        // A stalled GPU can jump across an entire royal cut. Keep one visible
        // frame at each dramatic accent, without slowing a normal cadence.
        if (!this.finish && !document.hidden && t >= accents[nextAccent]) {
          const cue = accents[nextAccent++];
          if ((t - cue) * ms > 72) {
            t = cue;
            elapsed = (ms * cue) / this.speed;
          }
        }
        try {
          fn(t);
          this.draw();
        } catch (err) {
          this.busy = false;
          this.el.setAttribute("aria-busy", "false");
          reject(err);
          return;
        }
        if (t < 1) requestAnimationFrame(tick);
        else {
          this.busy = false;
          this.el.setAttribute("aria-busy", "false");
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
  async motion(m: Step, impact: () => void, direction: Direction = {}) {
    const plan = performanceFor(m);
    const a = this.point(m.from),
      b = this.point(m.to),
      taking = !!m.captured;
    const token = this.pucks.getObjectByName(String(m.from));
    if (!token) throw new Error("Missing piece at " + m.from);
    const victim = taking
      ? this.pucks.getObjectByName(String(m.to))
      : undefined;
    const cinematic = this.film;
    const actor = cinematic ? createActor(plan.code) : null;
    const other =
      cinematic && plan.defender ? createActor(plan.defender) : null;
    const fx = cinematic ? createFX(plan.casting) : null;
    const takenKing = m.captured?.[1] === "K";
    const loss = takenKing || !!direction.mate;
    const kingIndex = takenKing ? m.to : (direction.king ?? -1);
    const kingToken =
      kingIndex >= 0
        ? this.pucks.getObjectByName(String(kingIndex))
        : undefined;
    const kingCode = kingIndex >= 0 ? this.board[kingIndex] : null;
    const alarm = !!(
      cinematic &&
      (m.check || loss) &&
      kingToken &&
      kingCode?.[1] === "K"
    );
    const king = alarm ? createActor(kingCode!) : null;
    const ward = alarm ? createFX(kingCode!) : null;
    const funeral =
      loss && king && ward ? new Farewell(king, ward, kingCode === "rK") : null;
    const lastSquare = funeral ? this.point(kingIndex) : null;
    const flourish = actor ? new Flourish(actor, plan.casting, taking) : null;
    const head = actor?.getObjectByName("head");
    const human = !!actor?.getObjectByName("expression");
    const wind = actor && taking ? swordWind(actor, plan.casting) : undefined;
    const delta = b.clone().sub(a),
      length = delta.length();
    const axis = length > 0 ? delta.normalize() : new V(0, 0, 1);
    const heading = Math.atan2(axis.x, axis.z),
      side = heading > 0 ? -1 : 1;
    const flight =
      cinematic && taking && "CR".includes(plan.casting[1])
        ? new Flight(plan.casting, a, b, axis, side)
        : null;
    const objects = [
      actor,
      other,
      fx,
      flourish?.root,
      king,
      ward,
      flight?.effects.root,
      funeral?.root,
    ].filter(Boolean) as T.Group[];
    for (const o of objects) {
      this.scene.add(o);
      o.visible = false;
    }
    const wide = [plan.casting, plan.defender].filter(
      (c) => c && "BN".includes(c[1]),
    ).length;
    const gap = 1.133 + 0.206 * wide;
    const replacement = m.revealed ? this.coin(m.revealed) : null;
    if (replacement) {
      this.pucks.add(replacement);
      replacement.visible = false;
    }
    let struck = false;
    const played = new Set<Cue>();
    const cue = (n: Cue) => {
      if (!played.has(n)) {
        played.add(n);
        direction.cue?.(n);
      }
    };
    const fly =
      plan.casting[1] === "N" ? 0.57 : plan.casting[1] === "R" ? 0.025 : 0.103;
    const home = this.eye.clone().sub(this.aim);
    const startPitch =
      this.angle === 0 ? Math.PI / 2 - 0.001 : Math.atan2(home.y, home.z);
    const homeDistance = home.length();
    const pos = new V(),
      look = new V(),
      target = new V(),
      framing = new V(),
      close = new V();
    const frame = this.el.getBoundingClientRect(),
      canvas = this.renderer.domElement;
    const width = innerWidth,
      height = innerHeight,
      aspect = width / height;
    const fit = Math.max(1, (taking ? 1.065 : 0.811) / aspect);
    const dpr = this.renderer.getPixelRatio();
    const layer = cinematic ? new InkCut(plan.casting, width, height) : null;
    const lights = cinematic
      ? new StageLights(this.scene, this.renderer, plan.casting[0] === "r")
      : null;
    if (cinematic) {
      document.body.classList.add("cinema");
      document.body.append(canvas);
      canvas.classList.add("cinemaView");
      this.renderer.setPixelRatio(
        Math.min(1.5, dpr, Math.sqrt(3400000 / (width * height))),
      );
      this.renderer.setSize(width, height, false);
    }
    // One clock covers the reveal, main performance and alarm. One skip releases all three.
    const turn = cinematic ? plan.turn : replacement ? 280 : 0;
    const play = cinematic ? plan.duration - plan.turn : 330;
    const end = turn + play,
      total = end + (funeral?.duration ?? (alarm ? 1370 : 0));
    const camera = (
      zoom: number,
      at: T.Vector3,
      yaw: number,
      pitch: number,
      distance: number,
      offsetX = 0,
      offsetY = 0,
      bank = 0,
    ) => {
      this.camera.setViewOffset(
        T.MathUtils.lerp(frame.width, width, zoom),
        T.MathUtils.lerp(frame.height, height, zoom),
        -frame.x * (1 - zoom) - width * offsetX,
        -frame.y * (1 - zoom) - height * offsetY,
        width,
        height,
      );
      framing.lerpVectors(this.aim, at, zoom);
      pitch = T.MathUtils.lerp(startPitch, pitch, zoom);
      close
        .set(
          Math.cos(pitch) * Math.sin(yaw * zoom),
          Math.sin(pitch),
          Math.cos(pitch) * Math.cos(yaw * zoom),
        )
        .multiplyScalar(T.MathUtils.lerp(homeDistance, distance, zoom));
      this.camera.position.copy(framing).add(close);
      this.camera.lookAt(framing);
      this.camera.rotateZ(bank);
    };
    try {
      await this.run(
        direction.watch && !funeral
          ? Math.min(2400 * this.speed, total)
          : total,
        (progress) => {
          const ms = total * progress;
          const skipped = this.finish;
          const q = turn ? smooth(ms / turn) : 1;
          if (replacement) {
            const f = smooth((q - 0.045) / 0.83);
            token.visible = f < 0.5;
            replacement.visible = !token.visible;
            token.children[0].rotation.z = f * Math.PI;
            replacement.children[0].rotation.z = (f - 1) * Math.PI;
            const rise = Math.sin(Math.PI * f) * 0.471;
            token.position.copy(a).y = rise;
            replacement.position.copy(a).y = rise;
            if (f >= 0.5 && !skipped) cue("reveal");
          }
          if (ms < turn) {
            if (cinematic) {
              const z = 0.54 * smooth(q);
              camera(z, a, 0, 0.989, 10);
              lights?.apply(a, 0, z, Math.sin(q * Math.PI) * 0.5, 0);
            }
            return;
          }
          if (!skipped) cue("voice");
          let t = Math.max(0, Math.min(1, (ms - turn) / play));
          if (cinematic && taking)
            t -=
              (human ? 0.933 : 0.84) *
              (t - 0.65) *
              Math.exp(-(((t - 0.65) / 0.047) ** 2));
          const disc = replacement || token;
          const p = smooth((t - 0.1) / 0.565),
            arc = Math.sin(p * Math.PI);
          const hit = smooth((t - 0.487) / 0.157);
          const recoil = smooth((t - 0.643) / 0.133);
          const land = smooth((t - 0.72) / 0.224);
          const approach = smooth((t - 0.085) / 0.438);
          const flash = Math.exp(
            -(((t - 0.652) / (human ? 0.0085 : 0.017)) ** 2),
          );
          const power = smooth(t / 0.158) * (1 - smooth((t - 0.797) / 0.18));
          pos.lerpVectors(a, b, p);
          target.copy(b);
          if (cinematic && taking && !flight) {
            const brace = (0.113 + 0.049 * wide) * smooth((t - 0.113) / 0.285);
            const remaining =
              (length * (1 - approach) +
                (gap + brace - (0.284 - 0.034 * wide) * hit) * approach) *
              (1 - land);
            pos.copy(b).addScaledVector(axis, -remaining);
            target.addScaledVector(axis, brace + 0.457 * recoil);
          }
          const elevation = flight
            ? flight.block(t, pos, target, wide)
            : (cinematic && taking ? Math.sin(approach * Math.PI) : arc) * fly;
          if (cinematic && taking && t >= 0.394 && !skipped) cue("charge");
          if (t >= 0.65 && !struck) {
            struck = true;
            impact();
          }
          disc.position.copy(pos);
          if (actor && fx && flourish && lights && layer) {
            const alert = alarm && ms >= end;
            actor.visible =
              fx.visible =
              flourish.root.visible =
                !alert && power > 0.001;
            if (flight) flight.effects.root.visible = !alert && power > 0.001;
            disc.children[0].scale.setScalar(Math.max(0.001, 1 - power));
            if (victim) {
              victim.children[0].scale.setScalar(
                1 - smooth((t - (other ? 0 : 0.63)) / (other ? 0.182 : 0.14)),
              );
              victim.position.copy(target);
              victim.scale.setScalar(1 - smooth((t - 0.668) / 0.242));
            }
            if (other) other.visible = !alert && t < 0.95;
            if (funeral) funeral.root.visible = false;
            if (king && ward && kingToken) {
              king.visible = ward.visible = alert;
              if (alert) {
                if (!skipped && m.check && !takenKing) cue("check");
                const u = (ms - end) / (total - end);
                if (funeral && lastSquare) {
                  if (!skipped && u >= 0.186) cue("fall");
                  if (!skipped && u >= 0.368) cue("shatter");
                  // The captured disc may have flown outside the board. The last
                  // image is a memory at the royal square, never its displaced position.
                  kingToken.visible = false;
                  if (takenKing)
                    disc.children[0].scale.setScalar(
                      1 - smooth(u / 0.11) * (1 - smooth((u - 0.876) / 0.124)),
                    );
                  const f = funeral.frame(
                    u,
                    lastSquare,
                    aspect,
                    layer,
                    direction.checkTitle || "CHECK",
                    !!m.check && !takenKing,
                  );
                  camera(
                    f.zoom,
                    f.look,
                    f.yaw,
                    f.pitch,
                    f.distance,
                    f.x,
                    f.y,
                    f.bank,
                  );
                  lights.apply(lastSquare, f.yaw, f.zoom, f.flash, f.portrait);
                  return;
                }
                const reveal =
                  smooth(u / 0.17) * (1 - smooth((u - 0.768) / 0.232));
                const climax = Math.exp(-(((u - 0.254) / 0.101) ** 2));
                const k = kingToken.position;
                kingToken.children[0].scale.setScalar(
                  Math.max(0.001, 1 - reveal),
                );
                king.position.copy(k);
                king.scale.setScalar(reveal);
                king.rotation.y = kingCode === "rK" ? -0.23 : 0.19;
                poseActor(king, u * 0.845, "move");
                const upper = king.getObjectByName("upper")!,
                  face = king.getObjectByName("head")!;
                upper.rotation.y -= 0.33 * (1 - u);
                face.rotation.y += 0.314 * (1 - u);
                face.rotation.x +=
                  0.22 -
                  0.41 * smooth(u / 0.321) +
                  0.126 * smooth((u - 0.6) / 0.34);
                for (const d of [-1, 1]) {
                  king.getObjectByName("arm" + d)!.rotation.z +=
                    d * 0.33 * reveal;
                }
                ward.position.copy(k);
                poseFX(ward, u, false);
                ward.scale.set(
                  1.28 + 0.38 * climax,
                  0.48,
                  1.28 + 0.38 * climax,
                );
                const vertical = aspect < 0.9;
                look.copy(k).y = 1.105 + 0.225 * climax;
                const z = smooth(u / 0.159) * (1 - smooth((u - 0.731) / 0.269));
                const yaw = king.rotation.y + 0.68 - u * 0.89;
                camera(
                  z,
                  look,
                  yaw,
                  0.094 + 0.17 * u,
                  Math.max(1, 0.69 / aspect) *
                    (9.16 + 1.41 * u - 4.174 * climax),
                  vertical ? 0 : 0.143 * z,
                  vertical ? -0.108 * z : 0,
                  -0.07 * z,
                );
                lights.apply(k, yaw, z, climax, 0.75 * z);
                layer.paint(
                  1,
                  u,
                  climax * 0.52,
                  direction.checkTitle || "CHECK",
                  false,
                  true,
                );
                return;
              }
            }
            actor.position.copy(pos).y += elevation;
            actor.scale.setScalar(power);
            actor.rotation.y = heading + (taking ? side * 0.315 * power : 0);
            const local = taking
              ? Math.max(0, Math.min(1, (t - 0.278) / 0.672))
              : t;
            wind?.(local);
            if (taking) approachPose(actor, t, local);
            else poseActor(actor, t, "move");
            if (other) {
              other.position.copy(target).y +=
                0.143 * Math.sin(Math.PI * smooth((t - 0.65) / 0.227));
              other.scale.setScalar(smooth(t / 0.182));
              other.rotation.y = heading + Math.PI - side * 0.365 * power;
              poseActor(other, (t - 0.65) / 0.299, "death");
              guardPose(other, t);
            }
            fx.position.copy(pos);
            fx.rotation.y = heading;
            poseFX(fx, t, taking);
            if (flight) {
              flight.pose(t, actor, fx);
              if (victim && !flight.sky) flight.toss(t, victim, other, target);
              if (flight.sky)
                disc.children[1].scale.setScalar(
                  1 - 0.7 * smooth(elevation / 2),
                );
            }
            flourish.pose(t, local, taking ? b : pos, heading);
            const u = plan.portrait
              ? Math.max(
                  0,
                  Math.min(
                    1,
                    flight ? (t - 0.114) / 0.214 : (t - 0.185) / 0.263,
                  ),
                )
              : 0;
            const cut = smooth(u / 0.151) * (1 - smooth((u - 0.801) / 0.199));
            const z =
              (turn
                ? 0.54 + 0.46 * smooth(t / (flight ? 0.15 : 0.241))
                : smooth(t / (flight ? 0.145 : 0.262))) *
              (1 - smooth(flight ? (t - 0.874) / 0.126 : (t - 0.752) / 0.248));
            let yaw =
              heading + side * (taking ? 1.074 + 0.687 * t : 0.308 + 0.818 * t);
            look.copy(pos);
            if (taking)
              look.addScaledVector(
                axis,
                Math.min(1.39, pos.distanceTo(target)) * 0.477 * (1 - land),
              );
            look.y += 0.81 + elevation * (taking ? 0.524 : 0.823);
            let pitch = taking ? 0.5 - 0.183 * hit : 0.496 - 0.157 * p;
            let distance =
              fit *
              (taking
                ? 14.7 + 0.89 * wide - 1.05 * hit + 0.97 * recoil
                : 11.48 + 0.64 * arc);
            let roll = 0;
            if (human && taking) {
              // Hold the line of action. Ride the low step, then turn into the
              // two-shot as the forward foot lands. No axis crossing on a spin.
              const gather = smooth((t - 0.348) / 0.173);
              const slide = smooth((t - 0.474) / 0.238);
              const close = gather * (1 - smooth((t - 0.679) / 0.188));
              pitch -= close * (0.341 - 0.137 * slide);
              yaw += side * close * (-0.261 + 0.384 * slide);
              distance -= fit * close * (2.44 + 1.52 * hit);
              look.y += close * (0.132 - 0.079 * hit);
              roll = side * close * (-0.082 + 0.088 * slide);
            }
            const shot = flight?.shot(t, aspect, look, pos, target);
            if (shot) {
              yaw = shot.yaw;
              pitch = shot.pitch;
              distance = shot.distance;
            }
            if (taking) {
              // Impact motion runs on the unwarped clock, independent of the held poses.
              const dt = ms - turn - play * 0.65;
              const jolt = dt >= 0 ? Math.exp(-dt / 82) : 0;
              look.y += Math.sin(dt * 0.074) * jolt * 0.059;
              look.addScaledVector(axis, 0.055 * jolt * Math.sin(dt * 0.093));
              distance *= 1 - 0.069 * flash;
            }
            if (cut > 0 && head) {
              const eye = head.getWorldPosition(new V());
              eye.y -= human ? 0.016 : 0.041;
              let portraitYaw = actor.rotation.y + side * (0.51 - 0.475 * u);
              if (human) {
                const front = head.getWorldDirection(new V());
                const aim =
                  Math.atan2(front.x, front.z) + side * (0.56 - 0.43 * u);
                const delta = aim - portraitYaw;
                portraitYaw += Math.atan2(Math.sin(delta), Math.cos(delta));
                eye.addScaledVector(front, 0.04);
              }
              look.lerp(eye, cut);
              yaw = T.MathUtils.lerp(yaw, portraitYaw, cut);
              pitch = T.MathUtils.lerp(
                pitch,
                human ? 0.018 + 0.048 * u : 0.048 + 0.092 * u,
                cut,
              );
              const dolly = human
                ? 2.416 - 0.52 * u
                : ("RNB".includes(plan.casting[1]) ? 5.82 : 4.44) - 0.94 * u;
              distance = T.MathUtils.lerp(
                distance,
                dolly * Math.max(1, 0.95 / aspect),
                cut,
              );
              // Let the foreground shoulder leave through the same screen edge it
              // entered. It remains part of the shot throughout the camera move.
              if (other) {
                const slide = -side * cut * cut * (0.82 + 0.29 * wide);
                other.position.x += Math.cos(yaw) * slide;
                other.position.z -= Math.sin(yaw) * slide;
              }
            }
            const vertical = aspect < 0.9;
            camera(
              z,
              look,
              yaw,
              pitch,
              distance,
              vertical ? 0 : 0.136 * cut,
              vertical ? -0.125 * cut : 0,
              roll * (1 - cut) +
                0.046 * cut +
                side * flash * (human ? 0.034 : 0.054) +
                (shot?.bank ?? 0) * (1 - cut) * z,
            );
            lights.apply(shot?.light ?? pos, yaw, z, flash, cut);
            layer.paint(
              t,
              u,
              taking ? flash : 0,
              "",
              !!m.revealed,
              plan.portrait,
            );
          } else {
            disc.position.y = elevation;
            if (victim) victim.scale.setScalar(1 - smooth((t - 0.57) / 0.3));
          }
        },
        !alarm
          ? []
          : funeral && m.check && !takenKing
            ? [
                (end + 0.185 * (total - end)) / total,
                (end + 0.51 * (total - end)) / total,
              ]
            : [(end + (funeral ? 0.51 : 0.275) * (total - end)) / total],
      );
    } finally {
      layer?.dispose();
      lights?.dispose();
      flourish?.dispose();
      flight?.effects.dispose();
      funeral?.dispose();
      for (const o of objects) {
        this.scene.remove(o);
        release(o);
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
