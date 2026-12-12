import { chromium } from "playwright-core";
import { build } from "esbuild";
import {
  writeFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";
import test from "node:test";
import { strict as assert } from "node:assert";

const web = fileURLToPath(new URL("../", import.meta.url));
const out = process.env.JADE_SHOTS;
const width = Number(process.env.JADE_WIDTH) || 1024;
const height = Number(process.env.JADE_HEIGHT) || 640;
const scenes = [
  {
    id: "strike",
    piece: "rP",
    from: 49,
    to: 40,
    captured: "bP",
    shots: [
      ["portrait", 0.325],
      ["sweep", 0.539],
      ["impact", 0.658],
      ["fall", 0.738],
    ],
  },
  {
    id: "unmask",
    piece: "rP?",
    from: 54,
    to: 45,
    revealed: "bR",
    shots: [
      ["flip", 0.12],
      ["rook", 0.47],
      ["ride", 0.645],
    ],
  },
  {
    id: "turn",
    piece: "bN?",
    from: 7,
    to: 7,
    revealed: "rN",
    shots: [["horse", 0.62]],
  },
  {
    id: "blind",
    piece: "rC?",
    from: 64,
    to: 1,
    revealed: "bA",
    captured: "bN?",
    shots: [["scholar", 0.432]],
  },
  {
    id: "alert",
    piece: "rR",
    from: 19,
    to: 22,
    check: true,
    shots: [["check", 0.736]],
  },
  {
    id: "reverse",
    piece: "bR",
    from: 64,
    to: 67,
    check: true,
    shots: [["counter", 0.775]],
  },
  {
    id: "guard",
    piece: "bP",
    from: 40,
    to: 49,
    captured: "rP",
    shots: [
      ["fox", 0.318],
      ["night", 0.614],
    ],
  },
  {
    id: "sun",
    piece: "rC",
    from: 67,
    to: 40,
    captured: "bP",
    shots: [["sky", 0.49]],
  },
  {
    id: "moon",
    piece: "bC",
    from: 22,
    to: 49,
    captured: "rP",
    shots: [["storm", 0.51]],
  },
  {
    id: "rush",
    piece: "rR",
    from: 67,
    to: 40,
    captured: "bP",
    shots: [["outside", 0.893]],
  },
  {
    id: "hidden-rush",
    piece: "rP?",
    from: 22,
    to: 49,
    revealed: "bR",
    captured: "rP?",
    shots: [["hidden-outside", 0.906]],
  },
  {
    id: "defeat",
    piece: "rR",
    from: 28,
    to: 1,
    check: true,
    mate: true,
    shots: [
      ["warning", 0.486],
      ["kneel", 0.754],
      ["ashes", 0.83],
    ],
  },
  {
    id: "direct",
    piece: "bR",
    from: 58,
    to: 85,
    captured: "rK",
    shots: [["taken", 0.81]],
  },
  {
    id: "skip-ending",
    piece: "bR",
    from: 61,
    to: 88,
    check: true,
    mate: true,
    skip: true,
    shots: [],
  },
  {
    id: "still",
    piece: "bP?",
    from: 31,
    to: 31,
    revealed: "rB",
    film: false,
    shots: [],
  },
  {
    id: "skip",
    piece: "bR?",
    from: 8,
    to: 35,
    revealed: "rC",
    captured: "rP",
    check: true,
    skip: true,
    shots: [],
  },
];

test(
  "Reveals, real actor rigs, finishers, check cut-ins and camera restoration",
  { timeout: 180000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "jade-cinema-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    if (out) mkdirSync(out, { recursive: true });
    const src = `
 import {preparePortraits} from './src/actors/life'
 import {Table} from './src/board'
 import {standard} from './src/common'
 import {performanceFor} from './src/performance'
 import {approachPose,createActor,poseActor} from './src/actors'
 const el=document.querySelector('main')
 window.boot=async()=>{
   await document.fonts.load('36px Brush')
   await preparePortraits('${pathToFileURL(join(web, "public/art")).href}/')
   const table=new Table(el,()=>{})
   table.renderer.setPixelRatio(1)
   const original=table.scene.children.length
   const rigInfo={}
   for (const side of ['r','b'])for(const k of 'KABNRCP'){
    const code=side+k
    const actor=createActor(code)
    let count=0,draws=0,joints=0
    actor.traverse(n=>{if(n.geometry){count+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;draws++}else joints++})
    rigInfo[code]={count,draws,joints}
    if("KAP".includes(k)){
      const face=actor.getObjectByName("expression")
      if(!face?.material.map||face.morphTargetInfluences?.length!==3)throw Error(code+' portrait pack missing')
      const body=actor.getObjectByName('body')
      if(body.scale.x!==1||body.scale.y!==1||body.scale.z!==1)throw Error(code+' distorted spine')
      for(const d of [-1,1]){
        const fingers=actor.getObjectByName('fingers'+d)
        if(fingers?.morphTargetInfluences?.length!==1)throw Error(code+' hand controls missing')
        const bone=name=>actor.getObjectByName(name+d).position.length()
        const thigh=bone('knee'),leg=thigh+bone('ankle')
        const arm=bone('elbow')+bone('wrist')
        if(arm/leg<.71||arm/leg>.83||thigh/leg<.49||thigh/leg>.55)throw Error(code+' limb proportions')
      }
      poseActor(actor,0,'move')
      const rest=face.morphTargetInfluences[0]
      poseActor(actor,.741,'move')
      if(face.morphTargetInfluences[0]-rest<.85)throw Error(code+' blink')
      actor.scale.setScalar(0)
      poseActor(actor,0,'execute')
      actor.traverse(o=>{
        if(o.geometry?.attributes.position.array.some(v=>!Number.isFinite(v)))throw Error(code+' invalid vertices at zero scale')
      })
      actor.scale.setScalar(1)
      for(const d of [-1,1])for(const name of ['eye','knee','ankle','elbow','wrist','handTip']){
        if(!actor.getObjectByName(name+d))throw Error(code+' missing '+name+d)
      }
    }
    for(const u of [.217,.278,.336]){
      const mark=phase=>{
        approachPose(actor,phase,Math.max(0,(phase-.278)/.672))
        actor.updateMatrixWorld();const data=[]
        actor.traverse(o=>data.push(...o.matrixWorld.elements,...(o.morphTargetInfluences??[])))
        return data
      }
      const a=mark(u-.00001),b=mark(u+.00001)
      if(b.some((v,i)=>!Number.isFinite(v)||Math.abs(v-a[i])>.01))throw Error(code+' jumps at '+u)
    }
    for(const phase of ['move','execute','death']){
     const sample=()=>{poseActor(actor,.51,phase);actor.updateMatrixWorld();let data=[];actor.traverse(o=>data.push(...o.matrixWorld.elements,...(o.morphTargetInfluences??[])));return data}
     const before=sample();poseActor(actor,.81,'death');const after=sample()
     if(after.some((x,i)=>!Number.isFinite(x)||Math.abs(x-before[i])>1e-6))throw Error(code+' rig drift')
    }
   }
   let step,resolve,pending,cues=[],impacts=0,victim,attacker
   table.run=(_,fn)=>{step=fn;return new Promise(r=>{resolve=r})}
   window.begin=(m)=>{
    const board=standard.map(c=>m.revealed&&c&&c[1]!=='K'?c+'?':c)
    if(m.id==='strike'||m.id==='guard'){board[31]=null;board[58]=null}
    board[m.from]=m.piece
    if(m.from!==m.to)board[m.to]=m.captured||null
    table.film=m.film!==false;table.finish=!!m.skip;table.flip=m.id==='reverse'
    table.show(board)
    victim=table.pucks.getObjectByName(String(m.to))?.children[0]
    attacker='actor:'+(m.revealed||m.piece)
    cues=[];impacts=0
    pending=table.motion(m,()=>impacts++,{king:m.piece[0]==='r'?4:85,mate:m.mate,checkTitle:'将军',cue:n=>cues.push(n)})
    const {voice,defender}=performanceFor(m)
    return {voice,defender}
   }
   window.at=t=>{
    step(t);table.draw()
    const disc=victim?.getWorldPosition(victim.position.clone())
    return {height:table.scene.getObjectByName(attacker)?.position.y,outside:disc&&(Math.abs(disc.x)>4.91||Math.abs(disc.z)>5.41)&&victim.scale.x>.1,phase:document.querySelector('.ink-cut')?.dataset.phase,visible:table.scene.children.filter(o=>o.visible).map(o=>o.name).filter(Boolean),calls:table.renderer.info.render.calls}
   }
   window.finish=async()=>{
    step(1);resolve();await pending
    if(original!==table.scene.children.length||document.querySelector('.ink-cut')||table.camera.position.distanceTo(table.eye)>.001||table.renderer.domElement.parentElement!==el)throw Error('failed to restore board')
    return {cues,impacts}
   }
   return rigInfo
 }`;
    await build({
      stdin: { contents: src, resolveDir: web, loader: "ts" },
      bundle: true,
      outfile: join(dir, "probe.js"),
    });
    const css = readFileSync(join(web, "src/style.css"), "utf8").replaceAll(
      "url(/",
      "url(" + pathToFileURL(join(web, "public")).href + "/",
    );
    writeFileSync(
      join(dir, "probe.html"),
      "<!doctype html><style>" +
        css +
        '</style><main style="width:76vw;height:93vh"></main><script src="probe.js"></script>',
    );
    const browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "chrome",
      args: [
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--allow-file-access-from-files",
      ],
    });
    t.after(() => browser.close());
    const p = await browser.newPage({ viewport: { width, height } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(pathToFileURL(join(dir, "probe.html")).href);
    const info = await p.evaluate(() => window.boot());
    console.log("Rig measurements", info);
    if (out)
      writeFileSync(join(out, "rigs.json"), JSON.stringify(info, null, 2));
    for (const m of scenes) {
      const { voice, defender } = await p.evaluate((m) => window.begin(m), m);
      const role = m.revealed ?? m.piece;
      assert.equal(voice, role + (m.captured ? "-capture" : ""));
      if (m.captured?.endsWith("?")) assert.equal(defender, null);
      for (const [name, time] of m.shots) {
        const f = await p.evaluate((t) => window.at(t), time);
        if (name === "flip")
          assert.equal(
            f.visible.some((c) => c.startsWith("actor:")),
            false,
          );
        else if ((m.mate || m.captured?.[1] === "K") && name !== "warning") {
          assert.equal(f.phase, "farewell");
          assert.ok(
            f.visible.includes("farewell:" + (role[0] === "r" ? "bK" : "rK")),
          );
        } else if (m.check) {
          assert.equal(f.phase, "check");
          assert.ok(
            f.visible.includes("actor:" + (role[0] === "r" ? "bK" : "rK")),
          );
        } else {
          assert.ok(f.visible.includes("actor:" + role), JSON.stringify(f));
          assert.ok(f.visible.includes("aura:" + role));
          assert.ok(!f.visible.some((n) => n.includes("?")));
        }
        if (name.endsWith("outside")) assert.equal(f.outside, true);
        if (["sky", "storm"].includes(name))
          assert.ok(f.height > 1.9, JSON.stringify(f));
        if (out) await p.screenshot({ path: join(out, name + ".png") });
      }
      const state = await p.evaluate(() => window.finish());
      assert.equal(state.impacts, 1);
      for (const cue of ["fall", "shatter"])
        assert.equal(
          state.cues.filter((x) => x === cue).length,
          !m.skip && (m.mate || m.captured?.[1] === "K") ? 1 : 0,
        );
      if (m.skip) assert.deepEqual(state.cues, []);
      else {
        assert.equal(state.cues.filter((x) => x === "voice").length, 1);
        assert.equal(
          state.cues.filter((x) => x === "reveal").length,
          m.revealed ? 1 : 0,
        );
        assert.equal(
          state.cues.filter((x) => x === "check").length,
          m.check ? 1 : 0,
        );
      }
      console.log(m.id, role, state);
    }
    assert.deepEqual(errors, []);
  },
);
