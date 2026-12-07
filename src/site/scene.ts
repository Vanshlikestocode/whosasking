import * as T from "three";
import { BOX, PAGE, drawBack, drawInk, drawPage, drawWood } from "./art.ts";

const PW = 3, PH = (PW * PAGE.H) / PAGE.W, MID = PH / 2 + 0.28;
const DAY = new T.Color("#ffee22"), NIGHT = new T.Color("#1b0a44");
export type Hooks = { onBox: () => void; onHover: (over: boolean) => void };
type Key = { p: [number, number, number]; t: [number, number, number]; turn: number; night: number };
// p = camera, t = what it looks at, both measured from the set piece
const WIDE: Key[] = [
  { p: [-1.9, 2.7, 9.4], t: [-1.95, 2.2, 0], turn: -0.3, night: 0 },
  { p: [-1.1, 3.0, 5.9], t: [-1.15, 2.95, 0], turn: -0.16, night: 1 },
  { p: [-0.95, 3.75, 4.7], t: [-1.0, 3.65, 0], turn: -0.1, night: 1 },
  { p: [-0.5, 2.5, 8.6], t: [-0.9, 1.9, 0], turn: Math.PI - 0.5, night: 1 },
  { p: [-2.6, 3.2, 11], t: [-2.4, 2.3, 0], turn: Math.PI * 2 - 0.3, night: 0 },
];
const TALL: Key[] = [
  { p: [0, 3.6, 13.6], t: [0, 3.5, 0], turn: -0.26, night: 0 },
  { p: [0, 4.2, 12], t: [0, 4.1, 0], turn: -0.1, night: 1 },
  { p: [0, 4.4, 8.4], t: [0, 4.3, 0], turn: -0.08, night: 1 },
  { p: [0.4, 4.4, 15], t: [0.3, 4.1, 0], turn: Math.PI - 0.45, night: 1 },
  { p: [0, 4.2, 16], t: [0, 4.1, 0], turn: Math.PI * 2 - 0.3, night: 0 },
];
const TALL_CAUGHT: Pick<Key, "p" | "t"> = { p: [0.3, 1.2, 20], t: [0.3, -0.75, 0] }; // set up top, warning below
const tex = (c: HTMLCanvasElement) => {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export class Stage {
  private r: T.WebGLRenderer;
  private s = new T.Scene();
  private cam = new T.PerspectiveCamera(36, 1, 0.1, 80);
  private set = new T.Group();
  private page: T.ShaderMaterial;
  private cyc: T.MeshStandardMaterial;
  private back: T.MeshBasicMaterial;
  private cable: T.ShaderMaterial;
  private key = new T.DirectionalLight("#fff6df", 3.1);
  private hemi = new T.HemisphereLight("#fff9d8", "#fff06a", 1.5);
  private lamp = new T.PointLight("#7a3cff", 0, 9, 1.6);
  private work = new T.SpotLight("#cbbcff", 0, 20, 0.7, 0.8, 1.2);
  private ray = new T.Raycaster();
  private ptr = new T.Vector2(0.3, 0.1);
  private hit: T.Mesh;
  private target = 0;
  private at = 0;
  private turn = -0.3;
  private vt = 0;
  private night = 0;
  private caught = false;
  private lampTo = new T.Vector2(0.5, 0.62);
  private lastMove = -9;
  private raf = 0;
  private clock = new T.Clock();
  private tall = false;
  private pos = new T.Vector3();
  private look = new T.Vector3();
  private on = true;
  private over = false;
  private off: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, private hooks: Hooks, private still: boolean, host: string, notes: { at: [number, number]; t: string }[], backLines: string[], private stencil: string) {
    const r = (this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.NeutralToneMapping;
    const s = this.s;
    s.add(this.set, this.key, this.key.target, this.hemi, this.lamp, this.work, this.work.target);
    this.key.position.set(-5, 8.5, 7);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.radius = 7;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    Object.assign(this.key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -4, near: 1, far: 30 });
    this.work.position.set(3.6, 4.4, -2);

    // the studio sweep: floor running up into wall
    const g = new T.PlaneGeometry(70, 1, 1, 60), p = g.attributes.position, R = 4;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + 0.5) * 40;
      const floor = 18, arc = (R * Math.PI) / 2;
      let y = 0, z = 14 - t;
      if (t > floor) { const a = Math.min((t - floor) / R, Math.PI / 2); z = 14 - floor - Math.sin(a) * R; y = R - Math.cos(a) * R; }
      if (t > floor + arc) y = R + (t - floor - arc);
      p.setXYZ(i, p.getX(i), y, z);
    }
    g.computeVertexNormals();
    this.cyc = new T.MeshStandardMaterial({ color: DAY, roughness: 0.95, side: T.DoubleSide, toneMapped: false });
    const sweep = new T.Mesh(g, this.cyc);
    sweep.receiveShadow = true;
    s.add(sweep);

    this.page = new T.ShaderMaterial({
      uniforms: { uDay: { value: tex(drawPage(host)) }, uInk: { value: tex(drawInk(host, notes)) }, uLamp: { value: new T.Vector2(0.5, 0.6) }, uNight: { value: 0 }, uT: { value: 0 }, uFlash: { value: 0 } },
      side: T.DoubleSide,
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP; uniform float uT;
        void main(){ vUv=uv; vec3 q=position; float c=max(0.,(uv.x*.55+uv.y)-1.28); float b=max(0.,.07-uv.y-uv.x*.25);
          float a=c*c*(7.5+.5*sin(uT*1.3)); q.z+=a; q.x-=a*.55; q.y-=a*.5; q.z+=b*b*30.*(1.+.15*sin(uT*1.7+2.));
          vN=normalize(normalMatrix*normalize(vec3(-c*6.,-c*5.,1.))); vec4 m=modelViewMatrix*vec4(q,1.); vP=m.xyz; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP; uniform sampler2D uDay,uInk; uniform vec2 uLamp; uniform float uNight,uT,uFlash;
        void main(){ vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); vec3 d=gl_FrontFacing?texture2D(uDay,vUv).rgb:vec3(.82,.78,.68);
          float ndl=clamp(dot(n,normalize(vec3(-.5,.62,.75))),0.,1.); vec3 v=normalize(-vP); float sp=pow(max(dot(reflect(-normalize(vec3(-.3,.5,.8)),n),v),0.),38.)*.16;
          vec3 c=d*(.42+.72*ndl)+sp; vec3 dark=d*vec3(.13,.07,.36);
          c=mix(c,dark,uNight);
          vec2 q=(vUv-uLamp)*vec2(1.,${(PAGE.H / PAGE.W).toFixed(3)}); float r=length(q); float m=smoothstep(.42,.06,r); float rim=smoothstep(.03,.0,abs(r-.33));
          vec3 uv=d*vec3(.34,.14,.95)*.75+vec3(.08,.0,.28);
          if(gl_FrontFacing){ c=mix(c,uv,m*.94); c+=rim*vec3(.28,.1,.7)*(.35+.3*uNight); float ink=texture2D(uInk,vUv).r; c+=ink*vec3(.72,1.,.12)*(m*1.35+uNight*.16+uFlash); }
          gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
        }`.replace("#include <colorspace_fragment>", "\n#include <colorspace_fragment>\n"),
    });
    const sheet = (this.hit = new T.Mesh(new T.PlaneGeometry(PW, PH, 60, 80), this.page));
    sheet.position.set(0, MID, 0.075);
    sheet.frustumCulled = false;
    this.set.add(sheet);

    const wood = tex(drawWood());
    wood.wrapS = wood.wrapT = T.RepeatWrapping;
    const ply = new T.MeshStandardMaterial({ map: wood, roughness: 0.82 });
    const timber = new T.MeshStandardMaterial({ map: wood, color: "#e9c592", roughness: 0.8 });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material = timber, rx = 0) => {
      const b = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      b.rotation.x = rx;
      b.castShadow = b.receiveShadow = true;
      this.set.add(b);
      return b;
    };
    box(PW, PH, 0.1, 0, MID, 0, ply);
    for (const x of [-PW / 2 + 0.1, PW / 2 - 0.1]) {
      box(0.17, PH, 0.16, x, MID, -0.13);
      box(0.17, 0.15, 1.9, x, 0.26, -1);
      const len = Math.hypot(3.1, 1.6);
      box(0.15, len, 0.13, x, 1.75, -1.05, timber, Math.atan2(1.6, 3.1));
      for (const z of [-0.1, -1.8]) {
        const w = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.1, 24), new T.MeshStandardMaterial({ color: "#22202a", roughness: 0.5 }));
        w.rotation.z = Math.PI / 2;
        w.position.set(x, 0.13, z);
        w.castShadow = true;
        this.set.add(w);
      }
      const bag = new T.Mesh(new T.SphereGeometry(0.36, 28, 20), new T.MeshStandardMaterial({ color: "#4a1fd1", roughness: 0.95 }));
      bag.scale.set(0.8, 0.42, 1.25);
      bag.position.set(x, 0.48, -1.5);
      bag.castShadow = true;
      this.set.add(bag);
    }
    box(PW, 0.15, 0.15, 0, PH + 0.2, -0.12);
    box(PW, 0.15, 0.15, 0, 0.38, -0.12);
    this.back = new T.MeshBasicMaterial({ map: tex(drawBack(backLines, stencil)), transparent: true });
    const st = new T.Mesh(new T.PlaneGeometry(PW - 0.5, PH - 0.6), this.back);
    st.position.set(0, MID, -0.056);
    st.rotation.y = Math.PI;
    this.set.add(st);

    // the cable: from behind the password box to a stranger's jar
    const by = MID + PH / 2 - ((BOX.y + BOX.h / 2) / PAGE.H) * PH;
    const curve = new T.CatmullRomCurve3([[0, by, -0.05], [0, by - 0.05, -0.35], [-0.3, by - 0.9, -0.7], [-0.5, 0.2, -0.95], [-1.2, 0.07, -1.3], [-2.0, 0.09, -0.9], [-2.4, 0.1, -1.1], [-2.5, 0.9, -1.1], [-2.5, 1.18, -1.1], [-2.5, 0.8, -1.1]].map((v) => new T.Vector3(...(v as [number, number, number]))));
    this.cable = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uOn: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){vUv=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv; varying vec3 vN; uniform float uT,uOn; void main(){ float l=.35+.65*max(vN.y*.6+vN.z*.5,0.); vec3 c=vec3(.5,.02,.1)*l+vec3(.06,0.,.02); float w=fract(vUv.x*5.-uT*.8); float k=smoothstep(.0,.08,w)*smoothstep(.3,.08,w); c=mix(c,vec3(.8,1.,.2),k*uOn); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
    });
    const tube = new T.Mesh(new T.TubeGeometry(curve, 160, 0.042, 12), this.cable);
    tube.castShadow = true;
    this.set.add(tube);
    const hole = new T.Mesh(new T.TorusGeometry(0.12, 0.045, 14, 32), new T.MeshStandardMaterial({ color: "#1d1530", roughness: 0.4 }));
    hole.position.set(0, by, -0.07);
    this.set.add(hole);
    const jar = new T.Mesh(new T.CylinderGeometry(0.52, 0.46, 1.15, 48, 1, true), new T.MeshPhysicalMaterial({ color: "#d9f5ff", transparent: true, opacity: 0.32, roughness: 0.06, side: T.DoubleSide, clearcoat: 1 }));
    jar.position.set(-2.5, 0.6, -1.1);
    jar.castShadow = true;
    this.set.add(jar);
    const slips: T.Mesh[] = [];
    for (let i = 0; i < 26; i++) {
      const m = new T.Mesh(new T.PlaneGeometry(0.34, 0.13), new T.MeshStandardMaterial({ color: i % 3 ? "#fffbe6" : "#ffd9e6", side: T.DoubleSide, roughness: 0.9 }));
      const a = i * 2.4;
      m.position.set(-2.5 + Math.cos(a) * 0.24, 0.08 + i * 0.026, -1.1 + Math.sin(a) * 0.24);
      m.rotation.set(-1.4 + Math.sin(i) * 0.5, a, Math.cos(i) * 0.6);
      m.castShadow = true;
      slips.push(m);
      this.set.add(m);
    }

    // work light on a stand, and floor marks
    const black = new T.MeshStandardMaterial({ color: "#2a2433", roughness: 0.45, metalness: 0.3 });
    const lampG = new T.Group();
    const pole = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 3.6), black);
    pole.position.y = 1.9;
    const head = new T.Mesh(new T.CylinderGeometry(0.32, 0.46, 0.5, 32, 1, true), black);
    head.position.y = 3.75;
    head.rotation.set(1.15, 0, -0.7);
    const glow = new T.Mesh(new T.CircleGeometry(0.4, 32), new T.MeshBasicMaterial({ color: "#fffdf0" }));
    glow.position.set(0, -0.2, 0);
    glow.rotation.x = Math.PI / 2;
    head.add(glow);
    lampG.add(pole, head);
    for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1), black); l.position.set(Math.cos(i * 2.1) * 0.32, 0.35, Math.sin(i * 2.1) * 0.32); l.rotation.set(Math.sin(i * 2.1) * -0.75, 0, Math.cos(i * 2.1) * 0.75); lampG.add(l); }
    lampG.traverse((o) => (o.castShadow = true));
    lampG.position.set(3.5, 0, -1.6);
    s.add(lampG);
    const tape = new T.MeshStandardMaterial({ color: "#4a1fd1", roughness: 0.7 });
    for (const [x, z, a] of [[-3, 2.6, 0.7], [-3, 2.6, -0.85], [2.8, 2.2, 0.75], [2.8, 2.2, -0.8]]) { const m = new T.Mesh(new T.PlaneGeometry(0.9, 0.13), tape); m.rotation.set(-Math.PI / 2, 0, a); m.position.set(x, 0.006, z); m.receiveShadow = true; s.add(m); }

    const on = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void, el: EventTarget = window) => { el.addEventListener(t, f as EventListener, { passive: true }); this.off.push(() => el.removeEventListener(t, f as EventListener)); };
    const move = (e: PointerEvent) => { this.ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); this.lastMove = this.clock.elapsedTime; this.kick(); };
    on("pointermove", move);
    on("pointerdown", move);
    on("resize", () => this.size());
    const click = () => { if (this.point() === "box") this.hooks.onBox(); };
    canvas.addEventListener("click", click);
    this.off.push(() => canvas.removeEventListener("click", click));
    const vis = () => (document.hidden ? this.pause() : this.play());
    document.addEventListener("visibilitychange", vis);
    this.off.push(() => document.removeEventListener("visibilitychange", vis));
    this.size();
    this.settle();
    this.play();
  }

  private size() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.tall = w / h < 0.95;
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.fov = w / h < 1.35 && !this.tall ? 44 : 36;
    this.cam.updateProjectionMatrix();
    this.kick();
  }
  private keyAt(x: number): Key {
    const K = this.tall ? TALL : WIDE, i = Math.min(Math.floor(x), K.length - 2), f = x - i, e = f * f * (3 - 2 * f), a = K[i], b = K[i + 1];
    const m = (p: number, q: number) => p + (q - p) * e;
    return { p: a.p.map((v, j) => m(v, b.p[j])) as Key["p"], t: a.t.map((v, j) => m(v, b.t[j])) as Key["t"], turn: m(a.turn, b.turn), night: m(a.night, b.night) };
  }
  private settle() {
    const k = this.keyAt(this.target);
    this.at = this.target;
    this.pos.set(...k.p);
    this.look.set(...k.t);
    this.turn = k.turn;
    this.night = k.night;
  }
  private point(): "box" | "page" | null {
    this.ray.setFromCamera(this.ptr, this.cam);
    const h = this.ray.intersectObject(this.hit)[0];
    if (!h?.uv) return null;
    this.lampTo.copy(h.uv);
    const x = h.uv.x * PAGE.W, y = (1 - h.uv.y) * PAGE.H;
    return Math.abs(((this.turn % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI) > 1.6 && x > BOX.x && x < BOX.x + BOX.w && y > BOX.y && y < BOX.y + BOX.h ? "box" : "page";
  }
  /** Password box position on screen, for a real button laid over it. */
  boxOnScreen() {
    const a = this.hit.localToWorld(new T.Vector3((BOX.x / PAGE.W - 0.5) * PW, (0.5 - BOX.y / PAGE.H) * PH, 0)).project(this.cam);
    const b = this.hit.localToWorld(new T.Vector3(((BOX.x + BOX.w) / PAGE.W - 0.5) * PW, (0.5 - (BOX.y + BOX.h) / PAGE.H) * PH, 0)).project(this.cam);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    return { x: ((a.x + 1) / 2) * w, y: ((1 - a.y) / 2) * h, w: ((b.x - a.x) / 2) * w, h: ((a.y - b.y) / 2) * h };
  }
  scroll(x: number) { this.target = Math.max(0, Math.min(x, WIDE.length - 1)); this.kick(); }
  setCaught(v: boolean) {
    this.caught = v;
    this.page.uniforms.uFlash.value = v ? 1.2 : 0;
    this.kick();
  }
  setPage(host: string, notes: { at: [number, number]; t: string }[], back: string[]) {
    const swap = (u: { value: T.Texture }, c: HTMLCanvasElement) => { u.value.dispose(); u.value = tex(c); };
    swap(this.page.uniforms.uDay as { value: T.Texture }, drawPage(host));
    swap(this.page.uniforms.uInk as { value: T.Texture }, drawInk(host, notes));
    this.back.map?.dispose();
    this.back.map = tex(drawBack(back, this.stencil));
    this.kick();
  }
  private kick() { if (this.still && this.on && !this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.frame(1); }); }
  play() {
    this.on = true;
    if (this.still) return this.kick();
    if (this.raf) return;
    this.clock.getDelta();
    const loop = () => { this.raf = requestAnimationFrame(loop); this.frame(Math.min(this.clock.getDelta(), 0.05)); };
    loop();
  }
  pause() { this.on = false; cancelAnimationFrame(this.raf); this.raf = 0; }

  private frame(dt: number) {
    const t = this.still ? 0 : this.clock.elapsedTime;
    const ease = (k: number) => (this.still ? 1 : 1 - Math.exp(-dt * k));
    this.at += (this.target - this.at) * ease(5);
    const k = this.keyAt(this.at);
    const hero = this.at < 0.45;
    if (this.tall && this.caught && hero) Object.assign(k, TALL_CAUGHT);
    const goTurn = this.caught && hero ? Math.PI - 0.42 : k.turn + (hero ? Math.sin(t * 0.6) * 0.025 : 0);
    if (this.still) this.turn = goTurn;
    else { this.vt += ((goTurn - this.turn) * 34 - this.vt * 7.4) * dt; this.turn += this.vt * dt; }
    this.night += ((this.caught && hero ? 1 : k.night) - this.night) * ease(6);
    const u = this.page.uniforms;
    u.uFlash.value *= this.still ? 0 : Math.exp(-dt * 4);
    this.set.rotation.y = this.turn;
    // Looking in with a hand on the camera
    const sway = this.still ? 0 : 1;
    this.pos.lerp(new T.Vector3(k.p[0] + this.ptr.x * 0.35 * sway, k.p[1] + this.ptr.y * 0.16 * sway + Math.sin(t * 0.5) * 0.03, k.p[2]), ease(4));
    this.look.lerp(new T.Vector3(...k.t), ease(4));
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.look);
    this.cam.updateMatrixWorld();
    this.set.updateMatrixWorld();
    const what = this.point();
    const over = what === "box" && hero && !this.caught;
    if (over !== this.over) this.hooks.onHover((this.over = over));
    if (!what || t - this.lastMove > 4) this.lampTo.set(0.5 + Math.sin(t * 0.55) * 0.3, this.at > 1.5 ? 0.92 : this.at > 0.5 ? 0.76 + Math.sin(t * 0.8) * 0.08 : 0.55 + Math.sin(t * 0.37) * 0.35);
    u.uLamp.value.lerp(this.lampTo, ease(9));
    u.uNight.value = this.night;
    u.uT.value = t;
    this.cable.uniforms.uT.value = t;
    this.cable.uniforms.uOn.value = this.night;
    // cross over through dark, so yellow never turns to mud on the way to violet
    const n = this.night;
    if (n < 0.5) this.cyc.color.copy(DAY).lerp(NIGHT, n * n * 4 * 0.75).lerp(NIGHT, n > 0.35 ? (n - 0.35) * 6 : 0);
    else this.cyc.color.copy(NIGHT);
    this.cyc.emissive.copy(this.cyc.color);
    this.cyc.emissiveIntensity = 0.3;
    this.key.intensity = 2.5 - this.night * 2.35;
    this.hemi.intensity = 1.5 - this.night * 1.22;
    this.hemi.color.set("#fff9d8").lerp(new T.Color("#8b5cff"), this.night);
    this.hemi.groundColor.set("#fff06a").lerp(new T.Color("#2a0f66"), this.night);
    this.work.intensity = this.night * 120;
    this.work.target.position.set(0, 1.6, 0);
    this.work.position.set(this.tall ? 1.5 : 2.6, 4.6, 5);
    const lp = this.hit.localToWorld(new T.Vector3((u.uLamp.value.x - 0.5) * PW, (u.uLamp.value.y - 0.5) * PH, 1));
    this.lamp.position.copy(lp);
    this.lamp.intensity = 5 + this.night * 14;
    this.r.render(this.s, this.cam);
  }
  dispose() {
    this.pause();
    this.off.forEach((f) => f());
    this.s.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x?.dispose?.()); });
    this.r.dispose();
  }
}
