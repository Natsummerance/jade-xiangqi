import * as T from "three";

// An original interlocked lozenge jacquard. Generate once in linear space,
// with mipmaps so its hammered grain doesn't sparkle during a fast pan.
let brocade: T.DataTexture | undefined;
function weave() {
  if (brocade) return brocade;
  const n = 512,
    data = new Uint8Array(n * n * 4);
  const { abs, sin, cos, PI, hypot } = Math;
  let seed = 23;
  const ridge = (d: number, w: number) => Math.max(0, 1 - abs(d) / w);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + y * n) * 4;
      const a = (x / n) * 4,
        b = (y / n) * 4;
      const u = abs(a - Math.round(a)),
        v = abs(b - Math.round(b));
      const r = hypot(u, v),
        theta = Math.atan2(v, u);
      const jade = ridge(u + v - 0.48, 0.024) + ridge(u + v - 0.412, 0.014);
      const petal =
        ridge(r - 0.19 - 0.086 * cos(theta * 4), 0.026) +
        ridge(r - 0.067, 0.028);
      const wire = Math.min(1, jade + 0.9 * petal);
      const weft =
        sin(((PI * 92 * a) / n) * 128) * cos(((PI * 92 * b) / n) * 128);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = wire * 255;
      data[i + 1] = 128 + weft * 85;
      data[i + 2] = seed >>> 24;
      data[i + 3] = 255;
    }
  const map = (brocade = new T.DataTexture(data, n, n));
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
export function dressMaterial(m: T.Material, sun: boolean) {
  if (!(m instanceof T.MeshStandardMaterial)) return;
  const alloy = m.metalness > 0.3,
    portrait = m.userData.portrait || "",
    complexion = portrait === "lotus" || portrait === "sandal",
    skin = portrait === "skin" || complexion,
    hair = portrait === "locks" || portrait === "brows",
    eye = portrait === "iris" || portrait === "cornea",
    fabric = !portrait && !alloy;
  m.customProgramCacheKey = () => ["relief5", sun, alloy, portrait].join("-");
  m.onBeforeCompile = (shader) => {
    shader.uniforms.jadeTextile = { value: weave() };
    shader.vertexShader =
      "varying vec3 weaveAt; varying vec3 axis;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n weaveAt=position;axis=normal;",
      );
    shader.fragmentShader =
      "uniform sampler2D jadeTextile;varying vec3 weaveAt;varying vec3 axis;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
     #include <color_fragment>
     vec3 uvw=weaveAt*${alloy ? "2.5" : skin ? "1.35" : portrait ? "7.5" : "2.25"};
     vec3 wt=pow(abs(axis),vec3(5.));
     wt/=max(dot(wt,vec3(1.)),.0001);
     vec3 dye=texture2D(jadeTextile,uvw.xy).rgb*wt.z+texture2D(jadeTextile,uvw.zy).rgb*wt.x+texture2D(jadeTextile,uvw.xz).rgb*wt.y;
     float grain=dye.b-.5;
     float thread=dye.g-.5;
     float emboss=dye.r;
     ${
       fabric
         ? `
      float rich=smoothstep(.06,.34,max(diffuseColor.r,diffuseColor.b)-min(diffuseColor.g,diffuseColor.r));
      diffuseColor.rgb*=1.+.31*thread+.105*grain;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.89+vec3(.32,.181,.073),emboss*(.08+rich*.32));`
         : alloy
           ? `
      diffuseColor.rgb*=(.86+.10*grain-.12*emboss)*vec3(1.,.98,.94);`
           : skin
             ? `
      vec3 basis = diffuse * vColor.rgb;
      float feminine=${portrait === "lotus" ? "1." : "0."};
      diffuseColor.rgb=mix(basis,diffuseColor.rgb,.398);
      vec2 faceUV=vec2(abs(weaveAt.x),weaveAt.y);
      float medial=smoothstep(.112,.174,weaveAt.z);
      vec2 shadow=vec2((faceUV.x-.069)/.045,(faceUV.y-.005-(faceUV.x-.058)*.236)/.017);
      vec2 lipUV=vec2(faceUV.x/mix(.049,.041,feminine),(faceUV.y+mix(.123,.103,feminine)-.003*pow(faceUV.x/.044,2.))/mix(.011,.013,feminine));
      float stain=(1.-smoothstep(.54,1.24,length(lipUV)))*medial;
      float line=(1.-smoothstep(.02,.23,abs(lipUV.y)))*(1.-smoothstep(.72,1.09,lipUV.x))*medial;
      diffuseColor.rgb*=1.-vec3(.21,.51,.44)*exp(-dot(shadow,shadow))*medial;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.632,.068,.11)*(.95+.21*smoothstep(0.,.7,-lipUV.y)),stain*(.44+.455*feminine));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.013,.042),.76*line);
      diffuseColor.rgb*=1.+.022*grain;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,.82,.79),smoothstep(.008,.123,abs(weaveAt.x))*.32);`
             : hair
               ? `
      diffuseColor.rgb*=1.+.17*thread+.085*grain;`
               : ""
     }
   `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
     #include <normal_fragment_maps>
     // Surface gradient in the deformed tangent plane, without a UV seam.
     vec3 jx=dFdx(-vViewPosition),jy=dFdy(-vViewPosition);
     vec3 j1=cross(jy,normal),j2=cross(normal,jx);
     float det=dot(jx,j1);
     float relief=${alloy ? "-.00044*emboss+.00012*grain" : fabric ? ".00065*emboss+.00025*thread+.00014*grain" : hair ? ".00024*thread" : skin ? ".000038*grain" : "0."};
     vec3 grad=sign(det)*(dFdx(relief)*j1+dFdy(relief)*j2);
     normal=normalize(normal-grad/max(abs(det),.00000001));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
     vec3 eyeVec=normalize(vViewPosition);
     float silhouette=pow(clamp(1.-abs(dot(normal,eyeVec)),0.,1.),3.);
     vec3 rimTint=${sun ? "vec3(1.,.49,.19)" : "vec3(.21,.83,1.)"};
     float rimLight=smoothstep(-.34,.91,dot(normal,normalize(vec3(-.94,.4,-.1))));
     outgoingLight+=rimTint*silhouette*(${skin || hair ? ".006+.168" : ".021+.417"}*rimLight);
     vec3 reflected=reflect(-eyeVec,normal);
     ${
       alloy
         ? `
       float lightStrip=smoothstep(.68,.99,reflected.y)*.69+.54*pow(max(0.,1.-abs(reflected.y+.22)),16.);
       float glint=pow(max(0.,dot(reflected,normalize(vec3(.4,.8,.41)))),46.);
       outgoingLight+=(lightStrip+glint*.76)*(.028+diffuseColor.rgb*.32)*(1.-emboss*.41);`
         : skin
           ? `
       float frontKey=dot(normal,normalize(vec3(-.61,.52,.9)));
       float wash=smoothstep(-.36,.44,frontKey);
       outgoingLight=mix(outgoingLight,diffuseColor.rgb*mix(vec3(.62,.454,.5),vec3(1.06,1.04,1.12),wash),.33);
       float wrap=pow(1.-clamp(dot(normal,eyeVec),0.,1.),2.);
       outgoingLight+=diffuseColor.rgb*vec3(.14,.095,.082)*(.15+wrap);
       outgoingLight+=vec3(.25,.078,.04)*wrap*.133;`
           : hair
             ? `
       outgoingLight+=rimTint*diffuseColor.rgb*.26*pow(max(0.,1.-abs(reflected.y-.27)),9.)*(1.+thread);`
             : eye
               ? `
       outgoingLight=mix(outgoingLight,diffuseColor.rgb,.72);
       ${portrait === "cornea" ? "outgoingLight=vec3(1.0);" : ""}
       outgoingLight+=vec3(.55,.65,.76)*pow(max(0.,dot(reflected,normalize(vec3(-.65,.53,.65)))),42.)*.71;`
               : ""
     }
     #include <opaque_fragment>
   `,
        );
  };
}

/** Camera-relative soft boxes keep eyes readable through an orbit. */
export class StageLights {
  private rim = new T.DirectionalLight();
  private key = new T.DirectionalLight(0xffedd6);
  private bounce = new T.PointLight(0xffb861, 0, 3.1, 1.4);
  private shade = new T.Mesh(
    new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2),
    new T.ShadowMaterial({
      opacity: 0.37,
      depthWrite: false,
      transparent: true,
    }),
  );
  private oldShadow: boolean;
  private base: T.DirectionalLight[] = [];
  private ambient: T.HemisphereLight[] = [];
  private ground: T.MeshBasicMaterial[] = [];
  private target = new T.Object3D();
  constructor(
    private world: T.Scene,
    private gl: T.WebGLRenderer,
    private red: boolean,
  ) {
    this.oldShadow = gl.shadowMap.enabled;
    this.base = world.children.filter(
      (c): c is T.DirectionalLight => c instanceof T.DirectionalLight,
    );
    this.ambient = world.children.filter(
      (c): c is T.HemisphereLight => c instanceof T.HemisphereLight,
    );
    world.traverse((o) => {
      if (
        o instanceof T.Mesh &&
        o.material instanceof T.MeshBasicMaterial &&
        o.material.map &&
        !o.material.transparent
      )
        this.ground.push(o.material);
    });
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFShadowMap;
    this.shade.receiveShadow = true;
    this.shade.position.y = 0.005;
    this.shade.renderOrder = -4;
    this.rim.color.setHex(red ? 0xffba52 : 0x5fe3ff);
    this.bounce.color.setHex(red ? 0xff7520 : 0x28edf7);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.camera.left = this.key.shadow.camera.bottom = -2.6;
    this.key.shadow.camera.right = this.key.shadow.camera.top = 2.6;
    this.key.shadow.camera.near = 0.2;
    this.key.shadow.camera.far = 14;
    this.key.shadow.normalBias = 0.007;
    this.key.shadow.bias = -0.00035;
    this.key.shadow.radius = 3;
    this.key.target = this.rim.target = this.target;
    world.add(this.key, this.rim, this.target, this.bounce, this.shade);
  }
  apply(
    center: T.Vector3,
    yaw: number,
    amount: number,
    flash: number,
    cut: number,
  ) {
    this.target.position.copy(center);
    this.target.position.y = 0.8;
    this.key.position
      .set(4.7 * Math.sin(yaw - 0.67), 5.8, 4.7 * Math.cos(yaw - 0.67))
      .add(center);
    this.rim.position
      .set(4 * Math.sin(yaw + 2.33), 3.6, 4 * Math.cos(yaw + 2.33))
      .add(center);
    this.bounce.position.copy(center).y = 0.62;
    this.key.intensity = amount * (2.44 + 0.5 * cut);
    this.rim.intensity = amount * (3.35 + cut * 1.12);
    this.bounce.intensity = amount * (0.11 + flash * 1.95);
    this.base.forEach(
      (l, i) => (l.intensity = (i ? 0.72 : 2.05) * (1 - 0.88 * amount)),
    );
    this.ambient.forEach(
      (l) => (l.intensity = 1.72 - amount * (0.52 + cut * 0.35)),
    );
    this.shade.material.opacity = 0.32 * amount;
    for (const mat of this.ground) {
      mat.color.setRGB(
        1 - amount * (0.58 + 0.35 * cut),
        1 - amount * (0.64 + 0.31 * cut),
        1 - amount * (0.61 + 0.32 * cut),
      );
      if (!this.red) mat.color.r *= 1 - 0.26 * amount;
    }
  }
  dispose() {
    this.apply(this.target.position, 0, 0, 0, 0);
    this.world.remove(this.key, this.rim, this.target, this.bounce, this.shade);
    this.shade.geometry.dispose();
    this.shade.material.dispose();
    this.key.shadow.dispose();
    this.gl.shadowMap.enabled = this.oldShadow;
  }
}
