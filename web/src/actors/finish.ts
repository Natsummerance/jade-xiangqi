import * as T from "three";

// A small object-space weave, enamel glints and a coloured grazing reflection.
// Sampling in bind coordinates keeps the fabric attached to animated joints.
export function dressMaterial(m: T.Material, sun: boolean) {
  if (!(m instanceof T.MeshStandardMaterial)) return;
  const alloy = m.metalness > 0.3,
    portrait = !!m.userData.portrait;
  m.customProgramCacheKey = () => ["silk-v2", sun, alloy, portrait].join("-");
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 weaveAt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n weaveAt=position;",
      );
    shader.fragmentShader =
      "varying vec3 weaveAt;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
   #include <color_fragment>
   vec3 uvw=weaveAt*vec3(1.,1.2,.85);
   float grain=fract(sin(dot(floor(uvw*730.),vec3(.173,.715,.487)))*3748.182);
   float thread=sin(dot(uvw,vec3(309.,427.,165.)))*sin(dot(uvw,vec3(-241.,419.,301.)));
   float w=1.-smoothstep(.0008,.006,length(fwidth(uvw)));
   diffuseColor.rgb*=1.+${portrait ? "0." : "1."}*w*((grain-.5)*.07+thread*${alloy ? ".023" : ".066"});
  `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
    vec3 eye=normalize(vViewPosition);
    float silhouette=pow(clamp(1.-abs(dot(normal,eye)),0.,1.),3.);
    vec3 rimTint=${sun ? "vec3(1.,.39,.115)" : "vec3(.13,.73,1.)"};
    float rimLight=smoothstep(-.34,.91,dot(normal,normalize(vec3(-.94,.4,-.1))));
    outgoingLight+=rimTint*silhouette*(.027+.39*rimLight);
    ${
      alloy
        ? `float shimmer=pow(max(0.,dot(reflect(-eye,normal),normalize(vec3(.42,.77,.36)))),14.);
    outgoingLight+=shimmer*(.18+diffuseColor.rgb*.49);`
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
