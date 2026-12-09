// «La Reina de Inglaterra te puede salvar la vida» — la ley de Ohm (V = R · I) con la regla de Adrián (Élite Bomberos),
// 8 dic. Escena REALISTA de día, después de la tormenta: la calle mojada; una farola caída en la acera (se partió por la
// base) y su cable roto metido en un charco junto al bordillo, echando chispas. La acera está cortada con cinta y la gente
// pasa por la calzada: un vecino viene mirando el móvil, mete el pie en el charco y el bombero que vigila le para del
// brazo. Encima, la regla y sus letras sobre lo real: V (el cable: 230 V, no cambia), R (la del vecino: 1.600 Ω seco →
// 800 Ω húmedo) e I (¿cuánta le atraviesa?). Curiosos tras la cinta, en la otra acera y en un balcón; la autobomba con las
// luces. Sin desenfoque, sin estelas, sin brillos; la cámara no para. Todo es función pura de t (render a trozos).
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm2 = (x, y) => 0.55 * vn(x * 1.7, y * 1.7) + 0.3 * vn(x * 4.1 + 3.1, y * 4.1 + 1.7) + 0.15 * vn(x * 9.3 + 7.7, y * 9.3 + 2.9);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.95 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 600);

// ------------------------------------------------------------------ el mundo
// Marco (como el litio): la calle a lo largo de X, calzada z ∈ [−3,5, 3,5], aceras (a 0,14 m) z ∈ [−6,5, −3,5] y
// [3,5, 6,5], fachadas en z = ±6,5. La farola cayó a lo largo de la acera de z < 0; su cable cruza el bordillo y acaba en
// el charco de la calzada, junto al bordillo. El vecino viene por la calzada desde +X (la acera está cortada).
// el sol (53° de alto) viene de −X y algo de +Z: ilumina de frente al vecino (que anda hacia −X) y la sombra de los
// edificios de +Z se queda en su acera; la calle y el charco, al sol
const SY = 0.14, FZ = -6.5, HDRI_ROT = 4.122;
const PORTAL = V(-2.9, SY, FZ);
const BASE = V(0.95, SY, -3.98);                  // la base de la farola, en la acera junto al bordillo
const FDIR = V(-0.99, 0, -0.14).normalize();      // hacia dónde cayó
const FLEN = 5.4;
const CEND = V(0.62, 0.034, -2.92);               // la punta del cable (asoma del agua)
const WY = 0.016;                                 // nivel del agua del charco
const ZW = -2.7;                                  // el vecino viene por la calzada, pegado al bordillo
const B1POS = V(1.9, SY, -4.45);                  // el bombero que vigila la farola, en la acera (dentro de la cinta)
const B2POS = V(-0.7, SY, -5.35);                 // el de la emisora (avisando a la compañía eléctrica), junto a la farola
const ABPOS = V(14.5, 0, 1.75);                   // la autobomba, en el otro carril, mirando a −X
const PUD = { cx: -0.43, cz: -3.15, rx: 2.85, rz: 0.95 };
const PRECT = { x0: -3.7, z0: -3.44, w: 6.5, d: 1.5 };   // el rectángulo del charco (máscara)
const V_ANDAR = 0.62, AMP = 0.78, CICLO = 1.32 * AMP;   // paseo lento, mirando el móvil
let E, AB, B1, B2, C0, VEC = null, CH, CHI, SAL, FAR;
const CUR = [];
let AZUL = [], LUZAZUL = null;
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
const enCuerpo = (P, w) => { P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true); return P.mesh.worldToLocal(w.clone()); };
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
function caja(w, h, d, mat, x, y, z, m = 1, padre = scene) { const g2 = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g2, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; padre.add(b); return b; }
const charcoF = (x, z) => 1 - Math.hypot((x - PUD.cx) / PUD.rx, (z - PUD.cz) / PUD.rz) + 0.16 * (fbm2(x * 0.8, z * 0.8) - 0.5);

// ------------------------------------------------------------------ andar (la pose «andando» del kit con amplitud: 0 = de pie)
const n3 = (x, y, z) => V(x, y, z).normalize();
const LIMB = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
function andar(P, fase, amp, o = {}) {
  P.reset(); P.pose = 'andando';
  const L = LIMB('L'), Rr = LIMB('R'), A = (n, d) => P.apuntar(n, d);
  const s = Math.sin(fase * 2 * Math.PI) * amp, c = Math.cos(fase * 2 * Math.PI), sep = 0.03 + 0.03 * (1 - amp);
  const pierna = (a, k, sg, Lm, lado) => {
    A(Lm.ul, n3(sg * sep, -Math.cos(a), Math.sin(a))); A(Lm.ll, n3(sg * sep * 0.5, -Math.cos(a - k), Math.sin(a - k)));
    A([`foot.${lado}`], n3(sg * 0.06, -Math.sin(a - k) * 0.3 - 0.2, 1));
  };
  pierna(0.38 * s, (Math.max(0, -c) * 0.7 + 0.08) * amp, 1, L, 'L'); pierna(-0.38 * s, (Math.max(0, c) * 0.7 + 0.08) * amp, -1, Rr, 'R');
  const fw = 0.05 + 0.3 * amp, sb = s * (o.brazos ?? 1);
  A(L.ua, n3(0.12, -1, -0.45 * sb)); A(Rr.ua, n3(-0.12, -1, 0.45 * sb));
  A(L.la, n3(0.06, -1, -0.45 * sb + fw)); A(Rr.la, n3(-0.06, -1, 0.45 * sb + fw));
  A(['wrist.L'], n3(0.03, -1, -0.4 * sb + fw)); A(['wrist.R'], n3(-0.03, -1, 0.4 * sb + fw));
  P.puño('L', 0.4); P.puño('R', 0.4);
  P.girar('spine05', 0.04 * amp, 0.08 * s, 0); P.bone.root.position.y += (Math.abs(c) * 0.025 - 0.015) * amp;
  if (o.torso) { P.girar('spine03', 0, o.torso * 0.45, 0); P.girar('spine05', 0, o.torso * 0.55, 0); }
  if (o.cabeza) { P.girar('neck01', o.cabeza[1] * 0.4, o.cabeza[0] * 0.4, 0); P.girar('head', o.cabeza[1] * 0.6, o.cabeza[0] * 0.6, 0); }
  P.apoyar(o.suelo ?? 0);
}
// el móvil en la mano s, con la pantalla hacia la cara (como la pose «movil» del kit, pero andando)
function movilEnMano(P, s = 'R') {
  if (!P.movil) return;
  P.mesh.updateMatrixWorld(true);
  const w = P.bone[`wrist.${s}`].getWorldPosition(V()), f = P.bone[`finger3-1.${s}`].getWorldPosition(V()); P.mesh.worldToLocal(w); P.mesh.worldToLocal(f);
  const h = P.bone.head.getWorldPosition(V()); P.mesh.worldToLocal(h);
  P.movil.removeFromParent(); P.mesh.add(P.movil); P.movil.visible = true;
  P.movil.position.copy(f).addScaledVector(f.clone().sub(w).normalize(), 0.02);
  P.movil.lookAt(P.mesh.localToWorld(h.clone().setY(P.movil.position.y + 0.12)));
}

// ------------------------------------------------------------------ la farola caída
async function makeFarola() {
  const G = new THREE.Group();
  const pint = new THREE.MeshStandardMaterial({ color: 0x3b3f43, metalness: 0.55, roughness: 0.42 });
  const galv = new THREE.MeshStandardMaterial({ color: 0x9a9ea2, metalness: 0.85, roughness: 0.38 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9, side: THREE.DoubleSide });
  const add = (geo, m, padre = G) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  // la base: placa de anclaje con 4 pernos y tuercas, y el arranque del fuste roto (borde dentado)
  const B = new THREE.Group(); B.position.copy(BASE); G.add(B);
  add(new THREE.BoxGeometry(0.3, 0.02, 0.3), galv, B).position.y = 0.01;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const p = add(new THREE.CylinderGeometry(0.011, 0.011, 0.075, 12), galv, B); p.position.set(a * 0.115, 0.045, b * 0.115);
    const n = add(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 6), galv, B); n.position.set(a * 0.115, 0.029, b * 0.115);
  }
  { const geo = new THREE.CylinderGeometry(0.07, 0.072, 0.1, 28, 1, true), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, 0.05 - 0.035 * (0.5 + 0.5 * Math.sin(a * 5 + 1.3)) * (0.6 + 0.4 * hash2(i, 3)) - 0.02 * hash2(i, 7)); }
    geo.computeVertexNormals(); const st = add(geo, pint, B); st.material = pint.clone(); st.material.side = THREE.DoubleSide; st.position.y = 0.07; }
  add(new THREE.CircleGeometry(0.066, 24).rotateX(-Math.PI / 2), negro, B).position.y = 0.0215;      // el tubo por donde sube el cable
  // la farola (la misma que las de la calle), tumbada a lo largo de la acera: se partió por la base y cayó hacia −X
  const F = await R.objeto('street_lamp_01'), piv = new THREE.Group();
  const ey = FDIR.clone(), ez = V(0, 1, 0), ex = ey.clone().cross(ez).normalize();
  piv.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez));     // su «arriba» a lo largo del suelo
  piv.position.copy(BASE).addScaledVector(FDIR, 0.3); piv.add(F); G.add(piv);
  piv.updateMatrixWorld(true); { const bb = new THREE.Box3().setFromObject(piv); piv.position.y += SY - bb.min.y + 0.002; }
  // cristales del farol por el suelo, junto a la cabeza
  const P1 = BASE.clone().addScaledVector(FDIR, 0.3 + 3.55), lado = V(0, 1, 0).cross(FDIR).normalize();
  const vid = new THREE.MeshPhysicalMaterial({ color: 0xdde4ea, roughness: 0.08, transparent: true, opacity: 0.6 });
  const rn = mulberry(41);
  for (let i = 0; i < 26; i++) { const p = P1.clone().addScaledVector(FDIR, -0.4 + rn() * 1.0).addScaledVector(lado, (rn() - 0.5) * 1.2); const s = 0.012 + rn() * 0.03;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(s, 3).rotateX(-Math.PI / 2), vid); sh.position.set(p.x, SY + 0.003, p.z); sh.rotation.y = rn() * 6; G.add(sh); }
  return { G, P1 };
}

// ------------------------------------------------------------------ el cable roto: de la base, por la acera y el bordillo, al charco
function makeCable() {
  const G = new THREE.Group(), r = 0.0095;
  const goma = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  // sale del tubo de la base, hace un bucle, baja a la acera, cruza el bordillo por encima (sin atravesarlo), baja por su
  // cara a la cuneta y se mete en el charco
  const c0 = BASE.clone().add(V(0, 0.02, 0));
  const pts = [c0, V(0.96, 0.27, -3.95), V(0.92, 0.22, -3.84), V(0.88, SY + r, -3.74), V(0.82, 0.15 + r, -3.62), V(0.79, 0.15 + r, -3.5),
    V(0.775, 0.15 + r * 0.7, -3.425 + r * 0.7), V(0.765, 0.12, -3.425 + r), V(0.752, 0.05, -3.425 + r), V(0.735, r + 0.001, -3.37),
    V(0.7, r, -3.22), V(0.66, r + 0.003, -3.06), CEND.clone()];
  const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 220, r, 12, false), goma); tubo.castShadow = tubo.receiveShadow = true; G.add(tubo);
  // la punta: se acaba la funda y salen los cuatro hilos (marrón, negro, gris, azul) con el cobre pelado
  const fin = curva.getPoint(1), dir = curva.getTangent(1).normalize(), up = V(0, 1, 0), side = up.clone().cross(dir).normalize();
  const cols = [0x6b3a1e, 0x151515, 0x7d7f82, 0x2756a8], cobre = new THREE.MeshStandardMaterial({ color: 0xc46d3b, metalness: 1, roughness: 0.32 });
  const tips = [];
  cols.forEach((c, i) => {
    const a = (i - 1.5) * 0.32, d = dir.clone().applyAxisAngle(up, a), q = [fin.clone(), fin.clone().addScaledVector(d, 0.035).addScaledVector(side, 0.004 * (i - 1.5)).add(V(0, 0.004, 0)), fin.clone().addScaledVector(d, 0.07).add(V(0, 0.002 + 0.003 * (i % 2), 0))];
    const cu = new THREE.CatmullRomCurve3(q);
    const h = new THREE.Mesh(new THREE.TubeGeometry(cu, 12, 0.0032, 8, false), new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })); h.castShadow = true; G.add(h);
    const e = cu.getPoint(1), ed = cu.getTangent(1);
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0018, 0.016, 8), cobre); cb.position.copy(e).addScaledVector(ed, 0.008); cb.quaternion.setFromUnitVectors(V(0, 1, 0), ed); G.add(cb);
    tips.push(e.clone().addScaledVector(ed, 0.016));
  });
  return { G, curva, tips };
}

// ------------------------------------------------------------------ el charco: espejo (Reflector) con borde irregular y ondas
function makeCharco() {
  const W = PRECT.w, D = PRECT.d, cw = 1024, ch = Math.round(1024 * D / W);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x2 = c.getContext('2d'); const im = x2.createImageData(cw, ch);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const x = PRECT.x0 + (i + 0.5) / cw * W, z = PRECT.z0 + (j + 0.5) / ch * D, f = charcoF(x, z), o = (j * cw + i) * 4;
    im.data[o] = Math.round(255 * sm(0.0, 0.35, f)); im.data[o + 3] = Math.round(255 * sm(-0.012, 0.022, f));
  }
  x2.putImageData(im, 0, 0);
  const mask = new THREE.CanvasTexture(c); mask.flipY = false; mask.colorSpace = THREE.NoColorSpace; mask.minFilter = THREE.LinearFilter; mask.generateMipmaps = false;
  const RIP = []; for (let i = 0; i < 6; i++) RIP.push(new THREE.Vector4(0, 0, -99, 0));
  const shader = {
    name: 'Charco',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMask: { value: mask }, uTime: { value: 0 },
      uRip: { value: RIP }, uRect: { value: new THREE.Vector4(PRECT.x0, PRECT.z0, W, D) } },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform sampler2D uMask; uniform float uTime; uniform vec4 uRip[6]; uniform vec4 uRect;
      varying vec4 vUv; varying vec3 vW;
      float ola(vec2 p, vec4 r){ float age = uTime - r.z; if (age < 0.0 || r.w <= 0.0) return 0.0;
        float d = distance(p, r.xy), x = d - age * 0.34; return r.w * sin(x * 72.0) * exp(-x * x * 300.0) * exp(-age * 1.7) / (1.0 + d * 5.0); }
      float altura(vec2 p){ float h = 0.0; for (int i = 0; i < 6; i++) h += ola(p, uRip[i]);
        return h + 0.00005 * sin(p.x * 9.0 + uTime * 1.1) * sin(p.y * 7.0 - uTime * 0.8); }
      void main(){
        vec2 muv = vec2((vW.x - uRect.x) / uRect.z, (vW.z - uRect.y) / uRect.w);
        vec4 m = texture2D(uMask, muv); if (m.a < 0.004) discard;
        float e = 0.003, h0 = altura(vW.xz); vec2 sl = vec2(altura(vW.xz + vec2(e, 0.0)) - h0, altura(vW.xz + vec2(0.0, e)) - h0) / e;
        vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y)), Vd = normalize(cameraPosition - vW);
        float ct = clamp(dot(N, Vd), 0.0, 1.0), F = 0.02 + 0.98 * pow(1.0 - ct, 5.0);
        float k = clamp(max(F, mix(0.55, 0.97, pow(1.0 - ct, 1.6))), 0.0, 1.0);
        vec4 uvp = vUv; uvp.xy += sl * 0.3 * vUv.w;
        vec3 refl = texture2DProj(tDiffuse, uvp).rgb * mix(0.82, 0.92, m.r);
        gl_FragColor = vec4(mix(color, refl, 0.94), m.a * k);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
  const geo = new THREE.PlaneGeometry(W, D);
  const M = new Reflector(geo, { shader, textureWidth: 540, textureHeight: 960, clipBias: 0.002, multisample: 0, color: 0x101112 });
  M.rotation.x = -Math.PI / 2; M.position.set(PRECT.x0 + W / 2, WY, PRECT.z0 + D / 2);
  M.material.transparent = true; M.material.depthWrite = false; M.renderOrder = 2;
  return { M, set(t, rip) { M.material.uniforms.uTime.value = t; for (let i = 0; i < 6; i++) { const r = rip[i]; if (r) RIP[i].set(r[0], r[1], r[2], r[3]); else RIP[i].set(0, 0, -99, 0); } } };
}

// ------------------------------------------------------------------ chispas y gotas (puntos redondos, sin estelas)
// (de lejos, cada chispa ocupa al menos uMin píxeles: si no, a 6 m desaparecerían)
const PT_V = `uniform float uMin; attribute vec3 aCol; attribute float aSize; attribute float aA; varying vec3 vC; varying float vA;
  void main(){ vC = aCol; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(aSize * (900.0 / -mv.z), uMin); gl_Position = projectionMatrix * mv; }`;
const PT_F = `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
  gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.3, r)); }`;
function puntos(n, aditivo, uMin = 2.5) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uMin: { value: uMin } }, vertexShader: PT_V, fragmentShader: PT_F, transparent: true, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
  const P = new THREE.Points(geo, m); P.frustumCulled = false; P.renderOrder = 3; return P;
}
// las chispas: ráfagas (más seguidas al principio, el gancho); cada una con su destello y sus chispas balísticas
const BURSTS = [];
{ const rn = mulberry(11); BURSTS.push({ t: -0.18, d: 0.34, n: 50, s: 4242 });     // el primer fotograma ya chisporrotea
  let tb = 0.16; while (tb < 60) { const h = tb < 4.3; tb += h ? 0.3 + rn() * 0.45 : 0.8 + rn() * 1.9; BURSTS.push({ t: tb, d: 0.06 + rn() * 0.16, n: (h ? 30 : 12) + Math.floor(rn() * 18), s: 1 + Math.floor(rn() * 99999) }); } }
function makeChispas() {
  const N = 520, P = puntos(N, true), G = new THREE.Group(); G.add(P);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.9, 3.4), toneMapped: false }));
  G.add(fl);
  // el arco ilumina el aire de alrededor: un halo pequeño (sprite) que solo existe mientras hay destello
  const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hx = hc.getContext('2d'), hg = hx.createRadialGradient(64, 64, 0, 64, 64, 64);
  hg.addColorStop(0, 'rgba(235,245,255,1)'); hg.addColorStop(0.18, 'rgba(170,205,255,0.55)'); hg.addColorStop(0.5, 'rgba(120,160,255,0.12)'); hg.addColorStop(1, 'rgba(120,160,255,0)');
  hx.fillStyle = hg; hx.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true }));
  halo.renderOrder = 4; G.add(halo);
  const luz = new THREE.PointLight(0xcfe0ff, 0, 3.5, 2); luz.position.copy(CEND).add(V(0, 0.08, 0)); G.add(luz);
  const pa = P.geometry.attributes;
  // destello: 0..1 en el instante t (parpadeo dentro de cada ráfaga)
  const destello = t => { let k = 0; for (const b of BURSTS) { if (t < b.t - 0.01 || t > b.t + b.d) continue; const f = hash2(Math.floor(t * 60), b.s); k = Math.max(k, f > 0.3 ? 0.55 + 0.45 * f : 0.12); } return k; };
  return { G, destello, set(t) {
    let n = 0;
    for (const b of BURSTS) {
      if (b.t > t + 0.01 || t > b.t + b.d + 0.7) continue;
      const rn = mulberry(b.s);
      for (let i = 0; i < b.n && n < N; i++) {
        const t0 = b.t + rn() * b.d, a = rn() * 6.283, h = 0.3 + rn() * 1.0, vy = 0.9 + rn() * 1.8, life = 0.2 + rn() * 0.42, sz = 0.6 + rn() * 0.7;
        const dt = t - t0; if (dt < 0 || dt > life) continue;
        const y = CEND.y + 0.01 + vy * dt - 4.9 * dt * dt; if (y < WY) continue;
        const k = dt / life;
        pa.position.setXYZ(n, CEND.x + Math.cos(a) * h * dt, y, CEND.z + Math.sin(a) * h * dt);
        pa.aCol.setXYZ(n, 1.6, mx(1.45, 0.75, k), mx(1.1, 0.25, k)); pa.aSize.setX(n, 0.027 * sz * (1 - 0.45 * k)); pa.aA.setX(n, 1 - k * k); n++;
      }
    }
    for (let i = n; i < N; i++) pa.aA.setX(i, 0);
    pa.position.needsUpdate = pa.aCol.needsUpdate = pa.aSize.needsUpdate = pa.aA.needsUpdate = true;
    const d = destello(t); fl.visible = halo.visible = d > 0.05; fl.position.copy(CEND).add(V(0.01, 0.014, 0)); fl.scale.setScalar(0.008 + 0.013 * d);
    halo.position.copy(fl.position); halo.scale.setScalar(0.05 + 0.1 * d); halo.material.opacity = 0.85 * d;
    luz.intensity = 9 * d;
  } };
}
// las gotas que salpica el pie del vecino al pisar el charco (y al sacarlo)
function makeSalpica() {
  const N = 90, P = puntos(N, false, 1.6), pa = P.geometry.attributes;
  let EV = [];
  return { G: P, eventos(L) { EV = L; }, set(t) {
    let n = 0;
    for (const ev of EV) {
      const dt0 = t - ev.t; if (dt0 < 0 || dt0 > 1.2) continue;
      const rn = mulberry(ev.s);
      for (let i = 0; i < ev.n && n < N; i++) {
        const a = rn() * 6.283, h = (0.25 + rn() * 0.9) * ev.f, vy = (0.5 + rn() * 1.3) * ev.f, sz = 0.6 + rn() * 0.8, t0 = rn() * 0.05;
        const dt = dt0 - t0; if (dt < 0) continue;
        const y = WY + 0.02 + vy * dt - 4.9 * dt * dt; if (y < WY) continue;
        pa.position.setXYZ(n, ev.p.x + Math.cos(a) * h * dt, y, ev.p.z + Math.sin(a) * h * dt);
        pa.aCol.setXYZ(n, 0.78, 0.82, 0.86); pa.aSize.setX(n, 0.006 * sz); pa.aA.setX(n, 0.75); n++;
      }
    }
    for (let i = n; i < N; i++) pa.aA.setX(i, 0);
    pa.position.needsUpdate = pa.aCol.needsUpdate = pa.aSize.needsUpdate = pa.aA.needsUpdate = true;
  } };
}

// ------------------------------------------------------------------ portal, cinta y emisora
function makePortal() {
  const G = new THREE.Group(), x0 = PORTAL.x, z0 = FZ;
  const piedra = R.pbr('caliza', { color: 0xd9d2c3, rep: [1, 1] });
  const alu = new THREE.MeshStandardMaterial({ color: 0x3b3833, metalness: 0.85, roughness: 0.38 });
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x1b2229, roughness: 0.03, metalness: 0.9 });
  const W = 1.7, Hh = 2.75;
  caja(0.26, Hh + 0.36, 0.16, piedra, x0 - W / 2 - 0.13, SY + (Hh + 0.36) / 2, z0 + 0.08, 0.6, G);
  caja(0.26, Hh + 0.36, 0.16, piedra, x0 + W / 2 + 0.13, SY + (Hh + 0.36) / 2, z0 + 0.08, 0.6, G);
  caja(W + 0.52, 0.36, 0.18, piedra, x0, SY + Hh + 0.18, z0 + 0.09, 0.6, G);
  caja(W + 0.7, 0.1, 0.5, piedra, x0, SY + 0.05, z0 + 0.25, 0.6, G);
  caja(W, Hh, 0.04, cristal, x0, SY + 0.1 + Hh / 2, z0 + 0.03, 1, G);
  for (const dx of [-W / 2 + 0.025, 0, W / 2 - 0.025]) caja(0.05, Hh, 0.06, alu, x0 + dx, SY + 0.1 + Hh / 2, z0 + 0.05, 1, G);
  caja(W, 0.05, 0.06, alu, x0, SY + 0.1 + 2.2, z0 + 0.05, 1, G);
  return G;
}
let CINTA = null;
function cintaTex() {
  if (CINTA) return CINTA;
  const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x2 = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); }
  CINTA = new THREE.CanvasTexture(c); CINTA.colorSpace = THREE.SRGBColorSpace; CINTA.wrapS = THREE.RepeatWrapping; return CINTA;
}
// cinta por una línea de postes (cada vértice, un poste con su pie)
function cordon(L) {
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 }), pie = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  for (const p of L) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, p.y + 0.5, p.z); m.castShadow = true; scene.add(m);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 20), pie); b.position.set(p.x, p.y + 0.02, p.z); b.castShadow = b.receiveShadow = true; scene.add(b); }
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], len = a.distanceTo(b), t = cintaTex().clone(); t.repeat.set(len * 3, 1); t.needsUpdate = true;
    const mid = a.clone().lerp(b, 0.5).add(V(0, -0.05, 0)), curva = new THREE.QuadraticBezierCurve3(a.clone().add(V(0, 0.98, 0)), mid.add(V(0, 0.98, 0)), b.clone().add(V(0, 0.98, 0)));
    const N = 16, pos = [], uv = [], idx = [];
    for (let k = 0; k <= N; k++) { const p = curva.getPoint(k / N); pos.push(p.x, p.y + 0.035, p.z, p.x, p.y - 0.035, p.z); uv.push(k / N, 1, k / N, 0); if (k < N) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); m.castShadow = true; scene.add(m);
  }
}
function makeEmisora() {
  const G = new THREE.Group(), n = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.55 });
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.12, 0.034), n); c.castShadow = true; G.add(c);
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.07, 8), n); a.position.set(0.015, 0.095, 0); G.add(a);
  return G;
}

// ------------------------------------------------------------------ build
let FARO, CAB, BALC = null;
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: HDRI_ROT, sombraTam: 30 });
  E.seguir(V(1.5, 0, -2.5));
  await R.cargarCuerpos();
  // suelo MOJADO: más oscuro y brillante (el cielo se refleja), bordillos y aceras (calle de barrio, sin raya central)
  const asf = R.pbr('asfalto', { rep: [1, 1], color: 0x767676, rough: 0.4 }), acera = R.pbr('acera', { rep: [1, 1], color: 0xa29e97, rough: 0.52 });
  plano(160, 7, asf, 0, 0, 0, 3.5);
  plano(160, 3, acera, 0, SY, -5, 2.0); plano(160, 3, acera, 0, SY, 5, 2.0);
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xa9a59e, rough: 0.55 });
  caja(160, 0.15, 0.25, bord, 0, 0.075, -3.55, 0.8); caja(160, 0.15, 0.25, bord, 0, 0.075, 3.55, 0.8);
  // fachadas: revoco PBR, ventanas que reflejan el cielo, balcones, bajos con persiana
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 });
  const marco = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.5, metalness: 0.6 });
  const pers = R.pbr('chapa', { sinColor: true, rep: [1, 1], color: 0xb4b6b8, metal: 0.7, rough: 0.6 });
  const fach = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('fachada2', { color: 0xe8d9cf }), R.pbr('fachada', { color: 0xd9c3a3 }), R.pbr('ladrillo', {})];
  const losa = R.pbr('hormigon', { color: 0xd8d4cc });
  const BALX = 0.4;   // el balcón de la vecina que mira (primer piso, encima de la farola caída)
  const edificio = (x0, w, h, z, dir, k) => {
    const m = fach[k % fach.length];
    caja(w, h, 10, m, x0 + w / 2, h / 2, z - dir * 5, 3);
    for (let px = x0 + 1.6; px < x0 + w - 1; px += 3.2) {
      const libre = !(dir > 0 && Math.abs(px - PORTAL.x) < 2.6);
      if (libre) { if ((Math.floor(px) + k) % 3) caja(2.4, 2.6, 0.06, pers, px, 1.5, z + dir * 0.03, 2.6); else caja(2.4, 2.6, 0.06, cristal, px, 1.5, z + dir * 0.03, 1); }
      for (let py = 4.6; py < h - 1.5; py += 3.1) {
        caja(1.3, 1.9, 0.08, marco, px, py, z + dir * 0.02, 1);
        caja(1.1, 1.7, 0.1, cristal, px, py, z + dir * 0.025, 1);
        const forzado = dir > 0 && py < 5 && !BALC && Math.abs(px - BALX) < 1.65;
        if (forzado || (Math.floor(px * 0.7 + py) + k) % 2 === 0) {
          caja(1.9, 0.12, 0.8, losa, px, py - 1.0, z + dir * 0.4, 1); caja(1.9, 0.9, 0.03, hierro, px, py - 0.5, z + dir * 0.79, 1);
          if (forzado) BALC = { x: px, y: py - 1.0 + 0.06, z: z + dir * 0.32 };
        }
      }
    }
  };
  let x = -70, k = 0; while (x < 70) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, 6.5, -1, k); x += w; k++; }
  x = -70; k = 2; while (x < 70) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, FZ, 1, k); x += w; k++; }
  scene.add(makePortal());
  // farolas en pie y objetos de la calle (la de la base rota, en el suelo)
  const add = async (n, px, pz, ry = 0, s = 1, py = SY) => { const o = await R.objeto(n); o.position.set(px, py, pz); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  for (const lx of [-16, -32, 14, 30]) await add('street_lamp_01', lx, 6.1, Math.PI);
  for (const lx of [-17, 19, 36]) await add('street_lamp_01', lx, -6.1, 0);
  await add('potted_plant_02', PORTAL.x - 1.75, -6.15, 0); await add('metal_trash_can', 5.6, -6.12, 0.3);
  await add('fire_hydrant', -9.2, -3.92, 0.4); await add('utility_box_01', -6.5, 6.1, Math.PI); await add('power_box_01', -11, -6.2, 0);
  await add('modular_street_seating', 11.5, 5.4, 0); await add('potted_plant_02', 4.2, 6.1, 0);
  // la farola caída, el cable y el charco
  FARO = await makeFarola(); scene.add(FARO.G);
  CAB = makeCable(); scene.add(CAB.G);
  CH = makeCharco(); scene.add(CH.M);
  CHI = makeChispas(); scene.add(CHI.G);
  SAL = makeSalpica(); scene.add(SAL.G);
  // la autobomba con las luces (el azul destella: función de t)
  AB = R.autobomba({ luces: true }); AB.position.copy(ABPOS); AB.rotation.y = Math.PI; scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.updateMatrixWorld(true);
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 18, 2); LUZAZUL.position.copy(AB.localToWorld(V(3.75, 3.2, 0))); scene.add(LUZAZUL);
  // la cinta: la acera cortada alrededor de la farola (de la fachada al bordillo y a lo largo del bordillo)
  cordon([V(-6.3, SY, -6.25), V(-6.3, SY, -3.84), V(-1.4, SY, -3.84), V(3.55, SY, -3.84), V(3.55, SY, -6.25)]);
  // curiosos: tras la cinta a los dos lados, en la otra acera y uno en el balcón
  const C = [[61, 'movil', 4.4, -4.4], [62, 'manos_boca', 5.1, -5.5], [63, 'brazos_cruzados', 5.9, -4.6], [64, 'movil', 6.9, -5.7],
    [73, 'movil', -7.1, -4.5], [66, 'señalando', -7.9, -5.6],
    [68, 'movil', -3.1, 4.5], [69, 'brazos_cruzados', -1.9, 5.3], [70, 'manos_boca', -0.6, 4.6], [71, 'movil', 1.0, 5.2], [72, 'señalando', 2.3, 4.5], [74, 'movil', 3.6, 5.3]];
  const foco = V(1.2, 0.3, -3.0);
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, SY, pz); mirar(c, foco.x + 0.3 * ((s % 3) - 1), foco.z);
    const dd = V(foco.x - px, 0.25, foco.z - pz).normalize(); c.G.updateMatrixWorld(true); dd.applyQuaternion(c.G.quaternion.clone().invert());
    c.posar(pose, { hacia: pose === 'señalando' ? dd : V(0.2, -0.15, 1), cabeza: [0.1 * ((s % 3) - 1), 0.08] }); scene.add(c.G); CUR.push(c);
  }
  if (BALC) { const c = R.curioso({ seed: 95, cuerpo: 'mujer' }); c.G.position.set(BALC.x, BALC.y, BALC.z); mirar(c, foco.x, foco.z);
    c.posar('manos_boca', { cabeza: [0, 0.35] }); scene.add(c.G); CUR.push(c); }
  // el vecino que viene por la calzada mirando el móvil (chaqueta roja: se le sigue bien entre la gente)
  C0 = R.curioso({ seed: 87, cuerpo: 'hombre', abrigo: true, arriba: 0x9e2622, abajo: 0x2b3954, zapatos: 0xe9e9e6 });
  C0.G.position.set(8, 0, ZW); C0.G.rotation.y = -Math.PI / 2; scene.add(C0.G);
  // el bombero que vigila la farola (sin ERA) y el de la emisora
  B1 = R.bombero({ traje: 'marino', cuerpo: 'hombre_alto' }); B1.G.position.copy(B1POS); scene.add(B1.G);
  B2 = R.bombero({ traje: 'marino', cuerpo: 'hombre_ancho' }); B2.G.position.copy(B2POS); scene.add(B2.G);
  mirar(B2, 1.4, -3.2);
  B2.posar('depie', { cabeza: [0.1, 0.2] });
  B2.ik('L', V(0.07, B2.info.H * 0.86, B2.info.cz + 0.13), V(1, -0.4, -0.2)); B2.puño('L', 0.8);
  { const em = makeEmisora(); B2.pegar(em, 'wrist.L', V(0, 0.09, 0.02), new THREE.Euler(0, 0, 0)); }
}

// ------------------------------------------------------------------ tiempos, personas y cámara
let T = {}, SH = [], HELP = {}, SPL = null, VEC0X = 8;
// fotogramas clave suaves: [[t, [valores…]], …] → los valores en t (cada clave entra en «d» segundos)
function kf(t, L, d = 0.4) { let v = L[0][1]; for (let i = 1; i < L.length; i++) { const k = e2(pr(t, L[i][0], d)); if (k <= 0) break; v = v.map((a, j) => mx(a, L[i][1][j], k)); } return v; }
function vecino(t) {
  // x del cuerpo (anda hacia −X), amplitud de la zancada y fase. Al mojarse se queda clavado a media zancada (el pie
  // izquierdo en el agua) y, cuando el bombero se lo indica, da dos pasos cortos hacia atrás y sale del charco
  const ts = T.splash;
  if (t < ts) { const x = SPL.xb + V_ANDAR * (ts - t); return { x, amp: AMP, fase: 0.25 - (x - SPL.xb) / CICLO }; }
  const k0 = e2(pr(t, ts, 0.3));
  let x = SPL.xb - 0.03 * k0, amp = mx(AMP, 0.58, k0), fase = 0.25;
  if (t > T.atras) { const kb = e2(pr(t, T.atras, 1.0)); x += 0.5 * kb; amp = mx(0.58, 0.5, kb) * (1 - e2(pr(t, T.atras + 0.85, 0.4))); fase = 0.25 - 0.75 * kb; }
  return { x, amp, fase };
}
function posarVecino(t) {
  const v = vecino(t);
  C0.G.position.set(v.x, 0, ZW); C0.G.rotation.y = -Math.PI / 2;
  // a dónde mira: el móvil → el bombero (a su derecha) → su pie en el agua → el bombero → al salir, sus pies → el bombero
  const [yaw, pitch, torso] = kf(t, [[-9, [0, 0.42, 0]], [T.mira, [-0.95, -0.04, -0.4]], [T.cuerpo, [-0.25, 0.55, -0.15]],
    [T.mitad3 - 0.1, [-0.95, -0.02, -0.4]], [T.atras - 0.1, [-0.3, 0.45, -0.1]], [T.atras + 1.0, [-0.85, 0.0, -0.35]]], 0.38);
  andar(C0, v.fase, v.amp, { cabeza: [yaw, pitch], torso });
  // el móvil en la mano izquierda: delante del pecho mientras anda; al oír el grito, la baja
  const H = C0.info.H, cz = C0.info.cz, kb = e2(pr(t, T.mira, 0.5));
  C0.ik('L', V(0.07 + 0.05 * kb, mx(H * 0.74, H * 0.53, kb), cz + mx(0.3, 0.12, kb)), V(1, -0.5, -0.3)); C0.puño('L', 0.75);
  movilEnMano(C0, 'L');
}
function posarBombero1(t) {
  // vigila la base de la farola; al oír el chapoteo se gira hacia el vecino, da un paso hacia la cinta y le para con la mano
  // («¡quieto!»), sin tocarle; luego le señala el cable; al final baja el brazo cuando el vecino sale del agua
  const ts = T.splash, H = B1.info.H, cz = B1.info.cz;
  const kt = e2(pr(t, ts + 0.08, 0.4)), ks = pr(t, ts + 0.12, 0.55);
  const p = B1POS.clone().lerp(V(B1POS.x - 0.04, SY, B1POS.z + 0.26), e2(ks));
  B1.G.position.copy(p);
  const a0 = Math.atan2(BASE.x + 0.1 - B1POS.x, BASE.z + 0.15 - B1POS.z), a1 = Math.atan2(SPL.xb - 0.05 - p.x, ZW - p.z);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  B1.G.rotation.y = a0 + da * kt;
  const cab = [0, mx(0.5, 0.06, kt)];
  if (ks > 0 && ks < 1) andar(B1, 0.5 * ks, 0.5 * Math.sin(Math.PI * ks), { cabeza: cab });
  else B1.posar('depie', { cabeza: cab });
  // «¡Quieto!»: el brazo derecho extendido hacia él, la palma por delante
  const kp = e2(pr(t, ts + 0.1, 0.3)) * (1 - e2(pr(t, T.señala, 0.45)));
  if (kp > 0.001) {
    B1.ik('R', V(-0.14, mx(H * 0.58, H * 0.79, kp), cz + mx(0.1, 0.5, kp)), V(-1, -0.7, 0));
    B1.apuntar(['wrist.R'], n3(-0.1, mx(-1, 1, kp), 0.25)); B1.puño('R', 0.08);
  }
  // le señala el cable con la izquierda
  const kl = e2(pr(t, T.señala, 0.45)) * (1 - e2(pr(t, T.atras + 0.9, 0.5)));
  if (kl > 0.001) {
    B1.G.updateMatrixWorld(true);
    const sh = B1.mundo('upperarm01.L'), d = CEND.clone().sub(sh).normalize().applyQuaternion(B1.G.quaternion.clone().invert());
    const dd = n3(0.1, -1, 0.05).lerp(d, kl).normalize(), L = LIMB('L');
    B1.apuntar(L.ua, dd); B1.apuntar(L.la, dd); B1.apuntar(['wrist.L'], dd); B1.puño('L', 0.9 * kl, true);
  }
}
function setupTimes() {
  T = { ...CUE, end: END };
  T.splash = T.humedo + 0.05; T.mira = T.splash + 0.45; T.señala = T.y4 + 0.5; T.atras = T.compartir + 0.1;
  // dónde pisa: el pie izquierdo (delante en la fase 0,25) entra 12 cm en el charco al decir «húmedo»
  SPL = { xb: 0, p: V() }; VEC0X = V_ANDAR * T.splash;
  posarVecino(T.splash - 0.001); C0.G.updateMatrixWorld(true);
  const off = C0.mundo('foot.L').sub(C0.G.position);
  const zf = ZW + off.z; let xin = 3.5; while (xin > -2 && charcoF(xin, zf) < 0.1) xin -= 0.005;
  SPL.xb = xin - off.x; VEC0X = SPL.xb + V_ANDAR * T.splash;
  posarVecino(T.splash + 0.5); C0.G.updateMatrixWorld(true);
  { const f = C0.mundo('foot.L'), r = C0.mundo('foot.R'); SPL.p.set(f.x, WY, f.z); SPL.pr = V(r.x, 0, r.z); }
  SAL.eventos([{ t: T.splash, p: SPL.p.clone(), n: 46, f: 1, s: 7 }, { t: T.atras + 0.2, p: SPL.p.clone(), n: 22, f: 0.6, s: 9 }]);
  HELP = { V, look, lookAt, apunta, lerpA, CEND, BASE, SPL, B1: () => B1.mundo('head'), C0: () => C0.mundo('spine03'), C0G: () => C0.G.position.clone() };
  SH = [];
  // 0 · GANCHO: a ras del agua, el cable que chisporrotea en el charco delante y, al fondo, el vecino que viene mirando el
  //     móvil; el dron retrocede y sube despacio mientras él se acerca (las chispas y el vecino no se mueven del sitio en pantalla)
  shot(-1, t => { const u = pr(t, 0, T.viva + 0.15), k = 0.25 * u + 0.75 * e3(u);
    return lookAt(V(mx(-0.9, -2.0, k), mx(0.3, 0.55, k), mx(-2.45, -2.25, k)), V(mx(4.2, 4.0, k), mx(0.12, 0.25, k), mx(-3.4, -3.25, k)), mx(50, 46, k)); }, 'gancho', true);
  // 1 · «Viva la Reina de Inglaterra: V = R · I»: detrás del vecino, que anda hacia el charco y el cable sin levantar la vista
  shot(T.viva - 0.25, t => { const mxp = C0.G.position.x, k = e2(pr(t, T.viva - 0.25, T.los3 - T.viva));
    return lookAt(V(mxp + mx(4.6, 4.3, k), mx(4.3, 4.1, k), mx(-0.8, -0.9, k)), V(mxp - mx(3.5, 3.35, k), 0.0, -3.0), 46); }, 'regla', true);
  // 2 · «Los voltios no cambian… húmedo, tu cuerpo resiste la mitad»: desde la calzada (+Z); el vecino entra por la derecha,
  //     mete el pie en el charco y el bombero, detrás de la cinta, le para
  shot(T.los3 - 0.25, t => { const k = e2(pr(t, T.los3 - 0.25, T.splash + 0.2 - T.los3)), k2 = e2(pr(t, T.splash + 0.2, T.y4 - T.splash));
    const P = V(mx(-4.7, -4.3, k), mx(1.9, 1.85, k), mx(-1.0, -1.1, k)).add(V(0.35 * k2, -0.05 * k2, -0.1 * k2));
    return lookAt(P, V(1.7, 0.4, -3.0), 46); }, 'pisa', true);
  // 3 · la pregunta: el dron sube y gira despacio; abajo el vecino clavado en el charco, el cable y el bombero
  shot(T.y4 - 0.2, t => { const k = e2(pr(t, T.y4 - 0.2, T.compartir - T.y4)), f = V(1.2, 0.3, -3.05), a = mx(-0.5, -0.15, k), r = mx(5.8, 6.2, k);
    return apunta(V(f.x + r * Math.sin(a), mx(4.9, 5.4, k), f.z + r * Math.cos(a)), f, 0.25, 46); }, 'pregunta');
  // 4 · ¡mándaselo! y la venta: el vecino sale del charco y el dron se va calle arriba
  shot(T.compartir - 0.2, t => { const k = e3(pr(t, T.compartir - 0.2, T.end - T.compartir)), f = V(mx(1.3, -1.0, k), mx(0.45, 1.2, k), -3.1);
    return lookAt(V(mx(0.74, -6.0, k), mx(3.4, 9.5, k), mx(2.5, 5.0, k)), f, mx(46, 50, k)); }, 'cierre');
}
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag, corte = false) { SH.push({ t0, fn, tag, corte }); }
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
// cámara en P; «foco» sale «despl» por debajo del centro (fracción de media pantalla)
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
function ondas(t) {
  // las ondas del charco: las últimas ráfagas de chispas (en la punta del cable) y los pasos del vecino
  const L = [];
  for (let i = BURSTS.length - 1; i >= 0 && L.length < 4; i--) if (BURSTS[i].t <= t && t - BURSTS[i].t < 2.6) L.push([CEND.x, CEND.z, BURSTS[i].t, 0.0011]);
  L.push([SPL.p.x, SPL.p.z, T.splash, 0.0042]);
  L.push([SPL.p.x, SPL.p.z, T.atras + 0.2, 0.0022]);
  return L;
}
function animar(t) {
  posarVecino(t); posarBombero1(t);
  CHI.set(t); SAL.set(t); CH.set(t, ondas(t));
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); });
  if (LUZAZUL) LUZAZUL.intensity = 9 * Math.max(f, f2 * 0.6);
}
const MOVE = 0.7;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0 && !s.corte) { const a = SH[i - 1].fn(s.t0), d = Math.hypot(a[0] - v[0], a[1] - v[1], a[2] - v[2]); if (d < 5) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(a, v, u); } }
  return v;
}
const _m = new THREE.Matrix4();
function update(t) {
  animar(t);
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
// cada letra de la regla tiene su color en todo el vídeo: V (tensión) oro, R (resistencia) azul agua, I (intensidad) rojo
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', SAND2 = '#E9D3A0';
const LCOL = { V: GOLD2, R: CYAN2, I: RED2 };
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470, CHIPY = 478;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function captions(t) {
  const C = [
    [['SI', 'QUIERES', 'SER', 'BOMBERO'], ['BOMBERO'], -1, T.reina1 - 0.12, GOLD2],
    [['LA', 'REINA', 'DE', 'INGLATERRA'], ['REINA', 'INGLATERRA'], T.reina1 - 0.12, T.puede - 0.12, GOLD2],
    [['TE', 'PUEDE', 'SALVAR', 'LA', 'VIDA'], ['VIDA'], T.puede - 0.12, T.viva - 0.2, RED2],
    [['LOS', 'VOLTIOS', 'NO', 'CAMBIAN'], ['NO', 'CAMBIAN'], T.los3 - 0.15, T.pero3 - 0.1, GOLD2],
    [['HÚMEDO:', 'RESISTE', 'LA', 'MITAD'], ['HÚMEDO:', 'MITAD'], T.pero3 - 0.1, T.y4 - 0.2, CYAN2],
    [['¿Y', 'LA', 'CORRIENTE?'], ['CORRIENTE?'], T.y4 - 0.2, T.c - 0.05, RED2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.c - 0.05, T.compartir - 0.3, GOLD2],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col, 100);
}
// LA REGLA (arriba): «VIVA LA REINA DE INGLATERRA» con la V, la R y la I de color; al decir cada letra, sale de su palabra y
// vuela a la fórmula «V = R · I», con su nombre debajo. Al empezar «Los voltios…» la frase se va y la fórmula se encoge a
// una ficha que se queda arriba hasta la venta (y crece un poco la letra de la que se habla)
function regla(t) {
  const t0 = T.viva - 0.15, tEnd = T.compartir - 0.3;
  if (t < t0 || t > tEnd) return;
  const ka = win(t, t0, tEnd);
  const pal = [['VIVA', 'V', T.viva], ['LA', null, T.viva + 0.22], ['REINA', 'R', T.reina2], ['DE', null, T.reina2 + 0.2], ['INGLATERRA', 'I', T.inglaterra2]];
  const PY = 540, px0 = 92;
  g.save();
  g.font = `400 ${px0}px Bebas`;
  const sp0 = g.measureText(' ').width, ws0 = pal.map(p => g.measureText(p[0]).width), tot0 = ws0.reduce((a, b) => a + b, 0) + sp0 * (pal.length - 1);
  const s0 = Math.min(1, 930 / tot0), px = px0 * s0, sp = sp0 * s0, ws = ws0.map(w => w * s0), tot = tot0 * s0;
  const kf = 1 - e2(pr(t, T.los3 - 0.2, 0.35));
  const up = e3(pr(t, T.los3 - 0.1, 0.55));
  const FPX = 150, fs = mx(1, 0.44, up), fy = mx(735, CHIPY, up);
  const form = { V: -250, '=': -125, R: 0, '·': 125, I: 250 };
  if (kf > 0.01) { g.globalAlpha = ka * kf; rr(540 - tot / 2 - 36, PY - px * 0.72, tot + 72, px * 1.32, 26); g.fillStyle = 'rgba(8,10,14,0.86)'; g.fill(); }
  const kfo = e2(pr(t, T.v2 - 0.2, 0.3));
  if (kfo > 0.01) {
    g.globalAlpha = ka * kfo;
    const w = 660 * fs, h = (FPX * 1.12 + 62 * (1 - up)) * fs;
    rr(540 - w / 2, fy - FPX * 0.62 * fs, w, h, 30 * fs); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  }
  const pulso = L => L === 'V' ? win(t, T.voltios - 0.1, T.pero3) : L === 'R' ? win(t, T.humedo - 0.1, T.mitad3 + 0.5) : win(t, T.corriente - 0.1, T.atraviesa + 0.8);
  let x = 540 - tot / 2;
  pal.forEach(([w, ini, tw], i) => {
    const aw = pr(t, tw - 0.12, 0.18);
    if (aw > 0) {
      g.font = `400 ${px}px Bebas`; const wi = ini ? g.measureText(ini).width : 0, by = PY + px * 0.36;
      const tl = ini === 'V' ? T.v2 : ini === 'R' ? T.r2 : T.i2, ku = ini ? e3(pr(t, tl - 0.18, 0.45)) : 0;
      g.globalAlpha = ka * aw * kf;
      txt(ini ? w.slice(1) : w, x + wi, by, px, '#FFFFFF', 400, 'left', 'Bebas');
      if (ini) {
        g.globalAlpha = ka * aw * kf * (1 - 0.55 * ku);
        txt(ini, x, by, px, LCOL[ini], 400, 'left', 'Bebas'); g.fillStyle = LCOL[ini]; g.fillRect(x, by + 10, wi, 7);
        if (ku > 0) {
          const lp = mx(px, FPX * fs, ku), lx = mx(x + wi / 2, 540 + form[ini] * fs, ku), ly = mx(PY, fy, ku) - 70 * Math.sin(Math.PI * ku), pz = 1 + 0.2 * pulso(ini);
          g.globalAlpha = ka;
          g.save(); g.translate(lx, ly); g.scale(pz, pz); txt(ini, 0, lp * 0.36, lp, LCOL[ini], 400, 'center', 'Bebas'); g.restore();
        }
      }
    }
    x += ws[i] + sp;
  });
  for (const [sg, ts] of [['=', T.igual], ['·', T.por2]]) {
    const k = pr(t, ts - 0.1, 0.2); if (k <= 0) continue;
    g.globalAlpha = ka * k; txt(sg, 540 + form[sg] * fs, fy + FPX * fs * 0.36, FPX * fs, '#FFFFFF', 400, 'center', 'Bebas');
  }
  for (const [n, L, tn] of [['TENSIÓN', 'V', T.v2], ['RESISTENCIA', 'R', T.r2], ['INTENSIDAD', 'I', T.i2]]) {
    const k = pr(t, tn + 0.2, 0.25) * (1 - up); if (k <= 0.01) continue;
    g.globalAlpha = ka * k; txt(n, 540 + form[L] * fs, fy + 100, 38, '#D7DCE3', 400, 'center', 'Bebas');
  }
  g.restore();
}
// rótulo con flecha a un punto del mundo; la caja no sube de «ymin» (no tapa la ficha de arriba ni las tarjetas)
function rotulo(a, world, dx, dy, ymin, dibuja, xmax = 880, ymax = 1330) {
  if (a <= 0.01 || !world) return null;
  const p = proj(world); if (!p.ok) return null;
  const bx = cl(p.x + dx, 200, xmax), by = cl(p.y + dy, ymin, ymax);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke();
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  dibuja(bx, by); g.restore(); return { x: bx, y: by };
}
function caja2D(x, y, w, h, col) { rr(x - w / 2, y - h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); }
function rayo(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(6, -26); g.lineTo(-12, 4); g.lineTo(0, 4); g.lineTo(-6, 26); g.lineTo(14, -6); g.lineTo(2, -6); g.closePath(); g.fillStyle = col; g.fill(); g.restore(); }
// trozos de texto de colores, en una línea (Bebas; «Ω» con Inter, que sí la tiene)
function trozos(L, px) { let w = 0; for (const [s, , f] of L) { g.font = f ? `800 ${px * 0.78}px Inter` : `400 ${px}px Bebas`; w += g.measureText(s).width; } return w; }
function pintaTrozos(L, x, y, px) { for (const [s, col, f] of L) { const fp = f ? px * 0.78 : px; g.font = f ? `800 ${fp}px Inter` : `400 ${fp}px Bebas`; g.fillStyle = col; g.textAlign = 'left'; g.fillText(s, x, y - (f ? 2 : 0)); x += g.measureText(s).width; } }
function etiquetas(t) {
  // mientras la fórmula está grande (hasta que sube a la ficha) los rótulos van por debajo de ella
  const fin = T.compartir - 0.3, ymin = t > T.y4 - 0.35 ? 950 : t < T.los3 + 0.45 ? 930 : 600;
  // V: el cable (230 V); «V =» al decir la V; «NO CAMBIA» al decir «no cambian»
  rotulo(win(t, 0.9, fin), CEND.clone().add(V(0, 0.012, 0)), -170, -230, ymin, (x, y) => {
    const L = t > T.v2 - 0.05 ? [['V', GOLD2], [' = 230 V', '#FFFFFF']] : [['230 V', '#FFFFFF']], tw = trozos(L, 66), w = tw + 104;
    caja2D(x, y, w, 92, GOLD2); rayo(x - w / 2 + 38, y, 1.05, GOLD2); pintaTrozos(L, x - w / 2 + 72, y + 24, 66);
    const kn = e2(pr(t, T.cambian - 0.3, 0.3));
    if (kn > 0) { g.globalAlpha *= kn; rr(x - 112, y + 54, 224, 52, 14); g.fillStyle = GOLD2; g.fill(); txt('NO CAMBIA', x, y + 93, 42, '#141006', 400, 'center', 'Bebas'); }
  }, 880, 1250);
  // R: el vecino. 1.600 Ω seco → al pisar el agua, HÚMEDO → mientras dice «resiste la mitad» baja a 800 Ω (÷2)
  const aR = win(t, T.r2 - 0.12, fin);
  if (aR > 0.01) rotulo(aR, C0.mundo('spine03'), 210, -150, ymin, (x, y) => {
    const mostrar = t > T.los3 - 0.1, moj = t > T.splash;
    const kn = e2(pr(t, T.resiste - 0.1, T.mitad3 - T.resiste + 0.1)), val = Math.round(mx(1600, 800, kn) / 10) * 10;
    const num = val >= 1000 ? `${Math.floor(val / 1000)}.${String(val % 1000).padStart(3, '0')}` : String(val);
    const L = mostrar ? [['R', CYAN2], [` = ${num} `, '#FFFFFF'], ['Ω', '#FFFFFF', 1]] : [['R', CYAN2]], tw = trozos(L, 66), w = tw + 60;
    caja2D(x, y, w, 92, CYAN2); pintaTrozos(L, x - tw / 2, y + 24, 66);
    if (mostrar) { const tag = moj ? 'HÚMEDO' : 'SECO', tc = moj ? CYAN2 : SAND2; g.font = '400 42px Bebas'; const wt = g.measureText(tag).width + 44;
      rr(x - wt / 2, y + 54, wt, 52, 14); g.fillStyle = tc; g.fill(); txt(tag, x, y + 93, 42, '#071016', 400, 'center', 'Bebas'); }
    const kd = pr(t, T.mitad3 - 0.1, 0.35);
    if (kd > 0) { const s = bk(kd); g.save(); g.translate(x + w / 2 + 18, y - 50); g.scale(s, s); g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fillStyle = RED2; g.fill(); txt('÷2', 0, 20, 56, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  }, 845);
  // I: la corriente que le atravesaría: del cable, por el agua, entra por el pie mojado, sube por la pierna, cruza la cadera y
  // baja por la otra pierna al suelo (flecha discontinua que avanza)
  const aI = win(t, T.y4 - 0.1, fin);
  if (aI > 0.01) {
    const cad = C0.mundo('upperleg01.L').lerp(C0.mundo('upperleg01.R'), 0.5), pR = C0.mundo('foot.R');
    const W = [CEND.clone().add(V(0, 0.01, 0)), SPL.p.clone().add(V(0, 0.005, 0)), C0.mundo('foot.L'), C0.mundo('lowerleg01.L'), cad, C0.mundo('lowerleg01.R'), pR, V(pR.x, 0.005, pR.z)];
    const P = W.map(proj); if (P.every(p => p.ok)) {
      const segL = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); segL.push(d); tot += d; }
      let lim = tot * e2(pr(t, T.y4 - 0.05, 0.8));
      g.save(); g.globalAlpha = aI; g.lineCap = 'round'; g.lineJoin = 'round';
      g.setLineDash([20, 14]); g.lineDashOffset = -t * 90; g.strokeStyle = RED2; g.lineWidth = 9;
      g.beginPath(); g.moveTo(P[0].x, P[0].y);
      for (let i = 1; i < P.length && lim > 0; i++) { const k = Math.min(1, lim / segL[i - 1]); g.lineTo(mx(P[i - 1].x, P[i].x, k), mx(P[i - 1].y, P[i].y, k)); lim -= segL[i - 1]; }
      g.stroke(); g.setLineDash([]);
      const pc = proj(cad), q = 1 + 0.07 * Math.sin(t * 8) * pr(t, T.y4, 0.3);
      const bx = cl(pc.x - 200, 140, 940), by = cl(pc.y + 30, ymin, 1330);
      g.save(); g.translate(bx, by); g.scale(q, q);
      const L = [['I', RED2], [' = ?', '#FFFFFF']], tw = trozos(L, 70); caja2D(0, 0, tw + 64, 96, RED2); pintaTrozos(L, -tw / 2, 25, 70);
      g.restore(); g.restore();
    }
  }
}
const LETC = { A: '#2DD4BF', B: '#FF8A3D', C: '#F0457A' };
function card(y, L, text, a) {
  if (a <= 0.01) return;
  const s = 0.8 + 0.2 * bk(cl(a)), w = 900, h = 104;
  g.save(); g.globalAlpha = cl(a); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 66, 0, 42, 0, 7); g.fillStyle = LETC[L]; g.fill();
  txt(L, -w / 2 + 66, 21, 62, '#0A0C10', 400, 'center', 'Bebas');
  txt(text, -w / 2 + 132, 22, 60, '#F4F6F8', 400, 'left', 'Bebas');
  g.restore();
}
// el fondo se oscurece para la venta (el dron sigue detrás)
function velo(t) {
  const a = e2(pr(t, T.descripcion - 0.15, 0.45)); if (a <= 0) return;
  g.save(); g.globalAlpha = a; const sg = g.createLinearGradient(0, 0, 0, H2);
  sg.addColorStop(0, 'rgba(4,6,9,0.5)'); sg.addColorStop(0.45, 'rgba(4,6,9,0.72)'); sg.addColorStop(1, 'rgba(4,6,9,0.62)');
  g.fillStyle = sg; g.fillRect(0, 0, W2, H2); g.restore();
}
// LA VENTA: la página del temario con la regla → la placa de ÉLITE BOMBEROS → 75 €/mes, todo en PDF desde el minuto 1
function temario(t) {
  const a = win(t, T.descripcion - 0.1, T.end + 1) * (1 - e2(pr(t, T.marca - 0.25, 0.4)));
  if (a <= 0.01) return;
  const s = 0.75 + 0.25 * bk(pr(t, T.descripcion - 0.1, 0.5));
  g.save(); g.globalAlpha = a;
  txt('ESTA Y MUCHAS REGLAS MÁS', 540, 520, 84, GOLD2, 400, 'center', 'Bebas');
  g.translate(540, 1000); g.rotate(-0.035); g.scale(s, s);
  const w = 640, h = 820;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; rr(-w / 2, -h / 2, w, h, 18); g.fillStyle = '#F7F5EF'; g.fill(); g.shadowBlur = 0;
  rr(-w / 2, -h / 2, w, 92, 18); g.fillStyle = '#20252C'; g.fill(); g.fillRect(-w / 2, -h / 2 + 60, w, 32);
  txt('TEMARIO · ELECTRICIDAD', -w / 2 + 36, -h / 2 + 62, 44, '#FFFFFF', 400, 'left', 'Bebas');
  g.fillStyle = '#D23A2A'; rr(w / 2 - 110, -h / 2 + 22, 80, 48, 8); g.fill(); txt('PDF', w / 2 - 70, -h / 2 + 58, 36, '#FFFFFF', 400, 'center', 'Bebas');
  txt('LEY DE OHM', -w / 2 + 36, -h / 2 + 170, 60, '#1E232A', 400, 'left', 'Bebas');
  const linea = (y, f) => { g.fillStyle = '#C9C6BE'; rr(-w / 2 + 36, y, (w - 72) * f, 14, 7); g.fill(); };
  [0.95, 0.88, 0.92, 0.6].forEach((f, i) => linea(-h / 2 + 205 + i * 34, f));
  const kb = e2(pr(t, T.reglas - 0.15, 0.4));
  { const by = -h / 2 + 370, bh = 240; rr(-w / 2 + 26, by, w - 52, bh, 16); g.fillStyle = `rgba(255,200,61,${0.25 + 0.55 * kb})`; g.fill(); g.lineWidth = 5; g.strokeStyle = '#E2A21F'; g.stroke();
    txt('REGLA MNEMOTÉCNICA', -w / 2 + 50, by + 56, 40, '#7A4E00', 400, 'left', 'Bebas');
    txt('«VIVA LA REINA DE INGLATERRA»', 0, by + 128, 50, '#1E232A', 400, 'center', 'Bebas');
    txt('V = R · I', 0, by + 205, 74, '#1E232A', 400, 'center', 'Bebas'); }
  [0.9, 0.97, 0.7, 0.93, 0.85, 0.5].forEach((f, i) => linea(-h / 2 + 650 + i * 30, f));
  g.restore();
}
function venta(t) {
  const a = pr(t, T.marca - 0.1, 0.35);
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const hg = g.createRadialGradient(540, 860, 50, 540, 860, 620); hg.addColorStop(0, 'rgba(255,122,47,0.4)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.fillRect(0, 300, W2, 1200);
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.1, 0.55)));
  g.save(); g.translate(540, 820); g.scale(s, s);
  g.font = '400 132px Bebas'; const tw = g.measureText('ÉLITE BOMBEROS').width, pw = tw + 100, ph = 200;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.shadowColor = 'rgba(255,122,47,0.9)'; g.shadowBlur = 60; g.fill(); g.shadowBlur = 0;
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, 48, 132, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  const la = e2(pr(t, T.marca + 0.5, 0.4)); g.globalAlpha = a * la;
  txt('Temario resumido, organizado y actualizado.', 540, 1010 + 20 * (1 - la), 46, '#EEF2F6', 800, 'center');
  const pa = pr(t, T.prueba - 0.05, 0.45);
  if (pa > 0) {
    const ps = bk(pa); g.globalAlpha = a * cl(pa * 2);
    g.save(); g.translate(540, 1190); g.scale(ps, ps);
    rr(-300, -86, 600, 172, 86); g.fillStyle = '#FF7A2F'; g.shadowColor = 'rgba(255,122,47,0.8)'; g.shadowBlur = 40; g.fill(); g.shadowBlur = 0;
    txt('75 €/MES', 0, 40, 120, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
    const kp = e2(pr(t, T.todo - 0.1, 0.4)); g.globalAlpha = a * kp;
    g.save(); g.translate(540, 1370);
    g.font = '400 60px Bebas'; const lt = 'TODO EL TEMARIO EN PDF · DESDE EL MINUTO 1', wt = g.measureText(lt).width, w = wt + 150;
    rr(-w / 2, -56, w, 112, 28); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 4; g.strokeStyle = GOLD2; g.stroke();
    g.fillStyle = '#D23A2A'; rr(-w / 2 + 28, -34, 64, 68, 8); g.fill(); txt('PDF', -w / 2 + 60, 12, 30, '#FFFFFF', 400, 'center', 'Bebas');
    txt(lt, 40, 21, 60, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
    g.globalAlpha = a * pr(t, T.minuto, 0.4);
    txt('elitebomberos.com · enlace en la bio', 540, 1500, 42, '#D5DBE4', 700, 'center');
  }
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    captions(t);
    etiquetas(t);
    regla(t);
    const q1 = T.compartir - 0.2;
    card(600, 'A', 'LA MITAD', win(t, T.a - 0.05, q1));
    card(715, 'B', 'LA MISMA', win(t, T.b - 0.05, q1));
    card(830, 'C', 'EL DOBLE', win(t, T.c - 0.05, q1));
    share(t);
    velo(t);
    temario(t);
    venta(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, get H() { return HELP; }, get E() { return E; }, get T() { return T; }, get C0() { return C0; }, get B1() { return B1; }, get B2() { return B2; }, get SPL() { return SPL; }, CEND, BASE, BURSTS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    await build();
    await R.listo();
    setupTimes();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'ohm: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
