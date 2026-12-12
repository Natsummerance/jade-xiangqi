import * as T from "three";

// Arc length along the field of motion and distance from its leading edge
// are independent. The bright edge arrives at the defending piece at .554,
// while the strands behind it spread into a looser, dry brush texture.
export function swordWind(actor: T.Group, code: string) {
  const kind = code[1];
  if (!"KAP".includes(kind)) return;
  const sun = code[0] === "r",
    sign = sun ? 1 : -1;
  const court = kind === "K",
    fan = kind === "A",
    fox = kind === "P" && !sun;
  const group = new T.Group();
  group.name = "wind:" + code;
  actor.add(group);
  const age = { value: 0 };
  const flick = { value: 0 };
  for (let j = 0; j < 3; j++) {
    const geometry = new T.PlaneGeometry(1, 1, 90, 9);
    const { position, uv } = geometry.attributes;
    const turn = (fan ? 1.24 : fox ? -0.82 : court ? 0.35 : -0.49) * sign;
    const length = fan ? 4.59 : fox ? 3.86 : 2.694;
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      const a = (u - 0.85) * length - 0.136 * j;
      const taper = Math.sin(Math.PI * u) ** 0.6;
      const r =
        (court ? 0.874 : fan ? 0.936 : 0.837) +
        j * 0.081 +
        0.037 * Math.sin(a * 6 + j) -
        (1 - v) * taper * (j ? 0.045 : 0.306);
      const dy = -Math.sin(a) * r;
      const cross = sign * (0.24 * Math.sin(u * 4.3) - 0.071 * j);
      position.setXYZ(
        i,
        Math.cos(turn) * cross - Math.sin(turn) * dy,
        Math.sin(turn) * cross + Math.cos(turn) * dy,
        Math.cos(a) * r,
      );
    }
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        age,
        flick,
        thread: { value: j },
        ink: { value: new T.Color(sun ? 0xb8140b : 0x044f91) },
        light: { value: new T.Color(sun ? 0xffc455 : 0x60fcff) },
      },
      vertexShader: `
        uniform float age,thread;
        varying vec2 st;
        void main(){
          st=uv;
          vec3 p=position;
          float phi=(age-.554)*-5.8;
          p.yz=mat2(cos(phi),-sin(phi),sin(phi),cos(phi))*p.yz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `
        uniform float age,flick,thread;
        uniform vec3 ink,light;
        varying vec2 st;
        void main(){
          float edge = (age-.326)*4.13-thread*.067;
          float envelope=smoothstep(0.,.061,edge-st.x)*(1.-smoothstep(.31,1.07,edge-st.x));
          float v=st.y+.013*sin(47.*st.x+thread*8.)+.005*cos(103.*st.x);
          float dry=sin(127.*v+2.5*sin(21.*st.x)+sin(44.*st.x-age*53.));
          float core=1.-smoothstep(.012,.07+thread*.13,abs(v-.922));
          float silk=pow(max(0.,dry),6.);
          vec3 col=mix(ink,light,.16+.78*st.y);
          col=mix(col,vec3(1.,1.,.93),core*.97);
          float alpha=envelope*smoothstep(.01,.27,st.x)*(1.-smoothstep(.94,1.,st.x));
          alpha*=flick*min(1.,.051+.48*st.y*st.y+.23*silk+core*.59);
          gl_FragColor=vec4(col,alpha);
          #include <colorspace_fragment>
        }`,
    });
    const rush = new T.Mesh(geometry, mat);
    rush.position.set(-sign * 0.077, court ? 1.14 : fan ? 1.01 : 0.957, 0.053);
    rush.rotation.z = sign * (j - 1) * 0.129;
    rush.renderOrder = 3;
    group.add(rush);
  }
  group.visible = false;
  return (phase: number) => {
    group.visible = phase > 0.326 && phase < 0.85;
    if (!group.visible) return;
    age.value = phase;
    flick.value =
      T.MathUtils.smoothstep(phase, 0.326, 0.463) *
      (1 - T.MathUtils.smoothstep(phase, 0.579, 0.811));
    group.position.z = 0.34 * T.MathUtils.smoothstep(phase, 0.53, 0.723);
  };
}
