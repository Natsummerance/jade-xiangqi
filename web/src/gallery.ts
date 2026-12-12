import { swordWind } from "./actors/current";
import * as T from "three";
import { createActor, poseActor, createFX, poseFX } from "./actors";
import { names } from "./ink";
import { kinds, glyph } from "./common";
import { t, dlg, han, modal, icon } from "./ui";
import "./gallery.css";

// The display stage owns its own renderer and never moves the live board.
export function gallery(back: () => void) {
  const roster = ["r", "b"]
    .map(
      (side) =>
        '<div class="jade-side ' +
        side +
        '">' +
        Array.from(
          kinds,
          (k) =>
            '<button data-figure="' +
            side +
            k +
            '" aria-label="' +
            t(side === "r" ? "red" : "black") +
            " " +
            t(k) +
            '">' +
            glyph(side + k) +
            "</button>",
        ).join("") +
        "</div>",
    )
    .join("");
  modal(
    t("gallery"),
    '<div class="salon-3d"><div class="revolve"><canvas aria-label="' +
      t("orbit") +
      '"></canvas><div class="figure-label"><small></small><strong></strong></div><div class="lens"><button data-orbit="reset" aria-label="' +
      t("reset") +
      '">' +
      icon("RotateCw") +
      '</button><button data-orbit="near">' +
      icon("Eye") +
      t("detail") +
      '</button><button data-orbit="aura" aria-pressed="false">' +
      t("lightFx") +
      '</button></div></div><div class="revolve-side"><div class="jade-cast">' +
      roster +
      '</div><div class="movement">' +
      (["move", "execute", "death"] as const)
        .map(
          (k) =>
            '<button data-pose="' + k + '">' + t("pose_" + k) + "</button>",
        )
        .join("") +
      '</div><div class="scrub"><button data-orbit="play"></button><input type="range" aria-label="' +
      t("replay") +
      '" min="0" max="1000" value="120"><button data-orbit="slow" dir="ltr">1×</button></div><small>' +
      t("orbit") +
      '</small><button data-orbit="back">' +
      icon("ChevronLeft") +
      t("theatre") +
      "</button></div></div>",
    "wide gallery",
  );
  dlg.scrollTop = 0;
  const pane = dlg.querySelector<HTMLElement>(".salon-3d")!;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    pane.querySelector<T>(selector)!;
  const canvas = find<HTMLCanvasElement>("canvas"),
    scrub = find<HTMLInputElement>("input");
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.04, 20);
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const key = new T.DirectionalLight(0xfff1d9, 2.32),
    rim = new T.DirectionalLight(0xffb974, 3.8),
    fill = new T.HemisphereLight(0xfffdf0, 0xffd7bf, 1.27);
  key.position.set(-2.34, 4.36, 3.7);
  rim.position.set(1.32, 2.15, -2.75);
  world.add(key, rim, fill);
  const root = new T.Group();
  const plinth = new T.Mesh(
    new T.CylinderGeometry(0.71, 0.764, 0.11, 88),
    new T.MeshStandardMaterial({ color: 0x452b20, roughness: 0.42 }),
  );
  plinth.position.y = -0.07;
  root.add(plinth);
  for (const r of [0.717, 0.678, 0.463]) {
    const edge = new T.Mesh(
      new T.TorusGeometry(r, 0.007, 8, 96),
      new T.MeshStandardMaterial({
        color: 0xf0bb68,
        metalness: 0.45,
        roughness: 0.25,
      }),
    );
    edge.rotation.x = 1.571;
    edge.position.y = -0.009;
    root.add(edge);
  }
  world.add(root);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gleam = new T.PointLight(0xffa043, 0, 3.6);
  gleam.position.set(-0.45, 0.78, 0.69);
  root.add(gleam);
  let wind: ReturnType<typeof swordWind>;
  let aura: T.Group | undefined,
    lit = false;
  let current: T.Group | undefined,
    code = "rK",
    yaw = 0.31,
    pitch = 0.1,
    zoom = 1,
    target = 1,
    phase = 0.12,
    pose: "move" | "execute" | "death" = "move",
    speed = 1,
    playing = !reduce,
    raf = 0,
    prev = 0,
    drag = -1,
    x = 0,
    y = 0,
    dirty = true,
    age = 0;
  const dispose = (g: T.Group) => {
    g.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose();
        for (const mat of [o.material].flat()) mat.dispose();
      }
    });
  };
  const button = () => {
    const b = find('[data-orbit="play"]');
    b.innerHTML = icon(playing ? "Pause" : "Play");
    b.ariaLabel = t(playing ? "pause" : "continue");
  };
  const lights = (select: string, attr: string, val: string) => {
    for (const el of pane.querySelectorAll(select))
      el.setAttribute("aria-pressed", String(el.getAttribute(attr) === val));
  };
  const load = (next: string) => {
    if (current) {
      root.remove(current);
      dispose(current);
    }
    if (aura) {
      root.remove(aura);
      dispose(aura);
    }
    code = next;
    aura = createFX(code);
    root.add(aura);
    gleam.color.setHex(code[0] === "r" ? 0xffa043 : 0x46faff);
    current = createActor(code);
    wind = swordWind(current, code);
    if (target > 1.75) target = wind ? 4.57 : 2.63;
    root.add(current);
    phase = 0.12;
    dirty = true;
    const red = code[0] === "r";
    find(".revolve").classList.toggle("night", !red);
    rim.color.setHex(red ? 0xffc46a : 0x7ceeff);
    plinth.material.color.setHex(red ? 0x53251a : 0x163333);
    find(".figure-label small").textContent =
      t(red ? "red" : "black") + " · " + t(code[1]);
    find(".figure-label strong").textContent = han()
      ? names[code]
      : glyph(code);
    lights("[data-figure]", "data-figure", code);
  };
  const size = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    gl.setPixelRatio(
      Math.min(2, Math.max(1.25, devicePixelRatio), 1420 / Math.max(w, h)),
    );
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    dirty = true;
  };
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  const center = new T.Vector3(),
    head = new T.Vector3();
  let drift = 0;
  const frame = (now: number) => {
    if (!pane.isConnected || !dlg.open) {
      stop();
      return;
    }
    raf = requestAnimationFrame(frame);
    if (now - prev < 1000 / 48 || document.hidden || !current) return;
    const dt = Math.min(0.06, (now - prev) / 1000);
    prev = now;
    if (!playing && !dirty) return;
    if (playing && drag < 0) {
      age += dt;
      phase = (phase + (dt * speed) / 3.55) % 1;
    }
    zoom += reduce ? target - zoom : (target - zoom) * 0.24;
    dirty = Math.abs(target - zoom) > 0.001;
    scrub.value = String(Math.round(phase * 1000));
    // Ease the looping pose back in. Manual scrubbing always shows the full frame.
    canvas.style.opacity = String(
      playing && !reduce
        ? T.MathUtils.smoothstep(phase, 0, 0.048) *
            (1 - T.MathUtils.smoothstep(phase, 0.95, 1))
        : 1,
    );
    poseActor(current, phase, pose);
    wind?.(lit && pose === "execute" ? phase : 0);
    if (aura) {
      aura.visible = lit;
      if (lit)
        poseFX(
          aura,
          wind && pose === "execute" ? 0.278 + phase * 0.672 : phase,
          pose === "execute",
        );
      gleam.intensity = lit
        ? 0.19 +
          (pose === "execute" ? 1.26 : 0.24) *
            Math.exp(-(((phase - (wind ? 0.554 : 0.65)) / 0.084) ** 2))
        : 0;
    }
    if (playing && drag < 0 && !reduce) drift = 0.14 * Math.sin(age * 0.65);
    root.rotation.y = yaw + drift;
    current.getObjectByName("head")!.getWorldPosition(head);
    center
      .set(0, 0.858, 0)
      .lerp(
        head,
        Math.min(wind ? 0.978 : 0.956, (zoom - 1) * (wind ? 0.37 : 0.65)),
      );
    const dist = (4.02 * Math.max(1, 0.93 / cam.aspect)) / zoom;
    cam.position
      .copy(center)
      .add(new T.Vector3(0, dist * Math.sin(pitch), dist * Math.cos(pitch)));
    cam.lookAt(center);
    gl.render(world, cam);
  };
  const controller = new AbortController();
  function stop() {
    if (controller.signal.aborted) return;
    controller.abort();
    cancelAnimationFrame(raf);
    observer.disconnect();
    dispose(root);
    gl.dispose();
    gl.forceContextLoss();
  }
  dlg.addEventListener("close", stop, {
    once: true,
    signal: controller.signal,
  });
  pane.onclick = (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>("button");
    if (!btn) return;
    const { orbit, figure, pose: kind } = btn.dataset;
    dirty = true;
    if (figure) load(figure);
    if (kind) {
      pose = kind as typeof pose;
      phase = 0;
      playing = true;
      lights("[data-pose]", "data-pose", kind);
      button();
    }
    if (orbit === "back") {
      stop();
      back();
      return;
    }
    if (orbit === "aura") {
      lit = !lit;
      btn.setAttribute("aria-pressed", String(lit));
    }
    if (orbit === "play") {
      playing = !playing;
      button();
    }
    if (orbit === "slow") {
      speed = speed === 1 ? 0.35 : speed === 0.35 ? 0.15 : 1;
      btn.textContent = speed + "×";
    }
    if (orbit === "near") {
      target = target > 1.75 ? 1 : wind ? 4.57 : 2.63;
      pitch = target > 1 ? 0.028 : 0.12;
    }
    if (orbit === "reset") {
      age = drift = 0;
      yaw = 0.31;
      pitch = 0.1;
      target = 1;
    }
  };
  scrub.oninput = () => {
    phase = scrub.valueAsNumber / 1000;
    playing = false;
    dirty = true;
    button();
  };
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
    x = e.clientX;
    y = e.clientY;
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag) return;
    yaw += (e.clientX - x) * 0.012;
    pitch = T.MathUtils.clamp(pitch + (e.clientY - y) * 0.007, -0.46, 0.96);
    x = e.clientX;
    y = e.clientY;
    dirty = true;
  };
  canvas.onlostpointercapture = () => {
    drag = -1;
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    target = T.MathUtils.clamp(
      target * Math.exp(-e.deltaY * 0.002),
      0.82,
      wind ? 6.8 : 3.5,
    );
    dirty = true;
  };
  size();
  load("rK");
  lights("[data-pose]", "data-pose", pose);
  button();
  raf = requestAnimationFrame(frame);
}
