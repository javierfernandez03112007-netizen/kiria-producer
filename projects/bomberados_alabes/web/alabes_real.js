// «¿Cóncavo o convexo?» — LOS ÁLABES (Adrián, ficha «MIERCOLES 23» en Notion): la regla «CON BESO = CONVEXO» y la venta del
// temario Élite (75 €). Una sola cámara que no para, sin cortes:
//  1 · ARRANQUE: DENTRO de la bomba de la autobomba, como si fueras el agua: oscuro, metálico, burbujas; los álabes de bronce
//      barren hacia la cámara. «💧 DENTRO DE LA BOMBA». (Primer fotograma = portada.)
//  2 · «este álabe»: la cámara se pone delante de su cara convexa y gira con él; sus dos caras se marcan al oírlas
//      (A · CÓNCAVO, B · CONVEXO), la flecha «SENTIDO DE GIRO» (antihorario visto de frente, como en la imagen de Adrián) y
//      «💬 COMENTA A o B · RESPUESTA AL FINAL».
//  3 · la cámara sale CON EL AGUA por la voluta, el conducto y la boca del costado del módulo (purgan la bomba: sale un chorro)
//      y rodea la autobomba en la calle: la bomba se ve girar por su tapa transparente; un bombero llega al panel; curiosos
//      detrás del cordón (vivos). Una mano grande de plástico: «REGLA MNEMOTÉCNICA: UN BESO EN LA MANO».
//  4 · la mano enseña la palma, hueca: «PALMA = CÓNCAVA ✗ NO TIENE SENTIDO».
//  5 · gira, el beso cae en el dorso («CON BESO 💋 = CONVEXO ✓») y la mano SE TRANSFORMA en el álabe, que vuela a la bomba;
//      las caras convexas se encienden empujando el agua hacia fuera; el agua corre por la manguera hasta la lanza y el
//      bombero echa agua al humo. «B · CONVEXO ✓».
//  6 · el móvil ENTERO: una pregunta tipo examen, y dentro del mismo móvil se abre el temario Élite por la página de la bomba.
//  7 · placa ÉLITE BOMBEROS, «TEMARIO PREPARADO PARA QUE NO SE TE ESCAPE NADA» y 75 €.
// Cámara a ≥ 2,5 m de las personas (fuera de la bomba). Nada atraviesa nada. Sin desenfoque, estelas ni brillos.
// TODO es función pura de t (cada máquina empieza en un fotograma distinto).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { construirCalle, cordon, hP, SY, BALC, yPiso } from '../../bomberados_diametros/web/calle.js';
import { Manguera, racor, orientaRacor, GB, makeLanza } from '../../bomberados_diametros/web/equipo.js';
import { makeHumo } from '../../bomberados_diametros/web/humo.js';
import { angMix } from '../../bomberados_diametros/web/mov.js';
import { makeBomba, B as BB, enAlabe, caraAlabe, radioVoluta, thetaC } from './bomba.js';
import { makeMano, LV, HV } from './mano.js';
import { keysCamara } from './camara.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, UP = V(0, 1, 0);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.03, 4000);
scene.add(cam);                                   // el móvil y el velo van colgados de la cámara

// ------------------------------------------------------------------ el mundo (metros): fachada en z = 0, portal en x = 0
// la autobomba, en diagonal en la calzada, con el morro hacia la fachada (a la izquierda del portal) y la trasera (el módulo de
// la bomba, con su tapa transparente) hacia la otra acera: desde allí se ven a la vez la bomba, el portal y el humo.
const ABP = V(-4.22, 0, 8.63), AROT = Math.PI / 2 + 25 * Math.PI / 180;
const BPOS = V(-4.39, 1.25, 0.62);                // la bomba en el marco de la autobomba (su frente mira hacia atrás)
const VENT = V(BALC.x, yPiso(BALC.f) + 1.2, 0.2); // la balconera del 2.º que echa humo
const BLANCO = V(0.0, yPiso(BALC.f) + 1.0, 0.55); // adonde apunta el chorro (la balconera)
const gP = (x, z) => hP(x, z);
let E, AB, CALLE, HUMO, BOM, MANO, PH, VELO, LZ, MA, RCA, CHP, CHL, SPL, LAB2, FUERA = [], FRENTE = null;
let BP, BL;
const CUR = [];
let AZUL = [], LUZAZUL = null;
const M_B = new THREE.Matrix4();                  // marco de la bomba → mundo
const P2W = (x, y, z) => V(x, y, z).applyMatrix4(M_B);
const A2W = (x, y, z) => AB.localToWorld(V(x, y, z));
const DIRB = v => v.clone().transformDirection(M_B);
const Q_B = new THREE.Quaternion(), Q_Bi = new THREE.Quaternion(), M_Bi = new THREE.Matrix4();
const HPp = V(0.48, 0.68, 1.85);                  // centro de la mano (marco de la bomba): delante de la tapa, a la derecha
const MANO_P = V();

// ------------------------------------------------------------------ las personas
async function personas() {
  await R.cargarCuerpos();
  BP = R.bombero({ cuerpo: 'hombre', visera: false });                              // el del panel de la bomba
  BL = R.bombero({ cuerpo: 'hombre_alto', era: true, casco: 0xd9d6cf });             // el de la lanza, junto al portal
  for (const P of [BP, BL]) { scene.add(P.G); P.posar('depie'); }
  // curiosos a la derecha del portal, detrás de un cordón, de cara a la calle (miran el humo, la autobomba, el chorro)
  cordon(scene, [V(1.25, SY, 2.3), V(2.6, SY, 2.3), V(3.95, SY, 2.3), V(5.2, SY, 2.3)]);
  const C = [
    [1.85, 1.35, 'movil', 31, { cuerpo: 'mujer', pelo_largo: true }, [-0.5, 7.0]],
    [2.75, 1.75, 'señalando', 42, { arriba: 0x8a2f2a }, [-1.0, 6.0]],
    [3.55, 1.2, 'manos_boca', 64, { cuerpo: 'mujer' }, [-1.5, 8.0]],
    [4.4, 1.65, 'brazos_cruzados', 53, { abrigo: true }, [-2.0, 9.0]],
  ];
  C.forEach(([x, z, pose, seed, o, f], i) => {
    const P = R.curioso({ seed, ...o }); P.G.position.set(x, gP(x, z), z); scene.add(P.G);
    P.G.rotation.y = Math.atan2(f[0] - x, f[1] - z);
    P.G.updateMatrixWorld(true);
    const opc = {};
    if (pose === 'señalando') { const d = P.mesh.worldToLocal(VENT.clone()).sub(V(0, 1.45, 0)).normalize(); opc.hacia = d; }
    P.vida = { pose, opc, x, z, yaw: P.G.rotation.y, seed, i };
    CUR.push(P);
  });
}

// ------------------------------------------------------------------ el chorro de agua (tubo por una parábola) y sus gotas
const MAT_AGUA = () => new THREE.MeshPhysicalMaterial({ color: 0xdcecf6, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6, depthWrite: false });
let _vetas = null;
function texVetas() {               // vetas blancas a lo largo del chorro (agua con aire): color y opacidad a la vez
  if (_vetas) return _vetas;
  const W = 128, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = 'rgb(150,150,150)'; x.fillRect(0, 0, W, H);
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 140; i++) {
    const cx = r() * W, cy = r() * H, L = 30 + r() * 190, w = 1.5 + r() * 5, claro = r() < 0.72;
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) {
      const gr = x.createLinearGradient(0, cy + oy - L / 2, 0, cy + oy + L / 2), col = claro ? '255,255,255' : '40,40,40', a = claro ? 0.55 + 0.4 * r() : 0.45;
      gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = gr; x.fillRect(cx + ox - w / 2, cy + oy - L / 2, w, L);
    }
  }
  _vetas = new THREE.CanvasTexture(c); _vetas.wrapS = _vetas.wrapT = THREE.RepeatWrapping; return _vetas;
}
class Chorro {
  constructor(o = {}) {
    const NS = this.NS = o.NS ?? 64, NR = this.NR = o.NR ?? 12;
    this.r0 = o.r0 ?? 0.02; this.r1 = o.r1 ?? 0.05;
    this.pos = new Float32Array(NS * (NR + 1) * 3); this.nor = new Float32Array(NS * (NR + 1) * 3);
    const idx = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.uv = new Float32Array(NS * (NR + 1) * 2); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, MAT_AGUA()); this.mesh.material.map = texVetas(); this.mesh.material.alphaMap = texVetas(); this.mesh.frustumCulled = false; this.mesh.renderOrder = 25; this.mesh.castShadow = false;
    if (o.espuma) { const m = this.mesh.material; m.color.setHex(0xffffff); m.opacity = 1.0; m.roughness = 0.55; m.clearcoat = 0.2; m.envMapIntensity = 0.7; }
    this.NG = o.NG ?? 70; this.gs = o.gotas ?? 0.012;
    this.gotas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), MAT_AGUA(), this.NG); this.gotas.frustumCulled = false; this.gotas.count = 0; this.gotas.castShadow = false;
    this.gotas.material.opacity = 0.8;
  }
  add(scene) { scene.add(this.mesh, this.gotas); return this; }
  // O origen, D dirección (unitaria), v (m/s); el agua sale desde t0 hasta t1 (luego el final se despega); tmax: vuelo máximo
  set(t, O, D, v, t0, t1, tmax, camP, o = {}) {
    const g = V(0, -9.8, 0), NS = this.NS, NR = this.NR;
    const tf = cl(t - t0, 0, tmax), tc = t1 == null ? 0 : cl(t - t1, 0, tf);
    const vis = tf > tc + 0.004; this.mesh.visible = vis;
    const en = (tau, out) => out.copy(O).addScaledVector(D, v * tau).addScaledVector(g, 0.5 * tau * tau);
    if (vis) {
      const p = V(), tg = V(), sd = V(), up = V(), pp = V(1, 0, 0);
      for (let i = 0; i < NS; i++) {
        const tau = mx(tc, tf, i / (NS - 1)); en(tau, p);
        tg.copy(D).multiplyScalar(v).addScaledVector(g, tau).normalize();
        sd.crossVectors(tg, UP); if (sd.lengthSq() < 1e-6) sd.copy(pp); sd.normalize(); pp.copy(sd); up.crossVectors(sd, tg).normalize();
        const kk = tau / tmax, r = mx(this.r0, this.r1, Math.sqrt(kk)) * (1 + 0.12 * Math.sin(tau * 37 + t * 23)) * (i === 0 && tc > 0 ? 0.3 : 1) * (i === NS - 1 ? 0.55 : 1);
        for (let j = 0; j <= NR; j++) {
          const a = j / NR * TAU, c = Math.cos(a), s = Math.sin(a), q = (i * (NR + 1) + j) * 3;
          const ry = r * (1 + 0.15 * Math.sin(a * 3 + tau * 19 + t * 11));
          this.pos[q] = p.x + (sd.x * c + up.x * s) * ry; this.pos[q + 1] = p.y + (sd.y * c + up.y * s) * ry; this.pos[q + 2] = p.z + (sd.z * c + up.z * s) * ry;
          this.nor[q] = sd.x * c + up.x * s; this.nor[q + 1] = sd.y * c + up.y * s; this.nor[q + 2] = sd.z * c + up.z * s;
          const qu = (i * (NR + 1) + j) * 2; this.uv[qu] = j / NR * 2; this.uv[qu + 1] = (t - tau) * v / 0.45;   // las vetas viajan con el agua
        }
      }
      const G = this.mesh.geometry; G.attributes.position.needsUpdate = true; G.attributes.normal.needsUpdate = true; G.attributes.uv.needsUpdate = true;
    }
    // gotas: nacen a lo largo del chorro con una velocidad de lado; las que quedarían pegadas a la cámara no se ven
    let n = 0; const m = new THREE.Matrix4(), p = V(), sp = o.spray ?? 1;
    for (let i = 0; i < this.NG && vis; i++) {
      const per = 0.5 + rnd(i * 3.1) * 0.4, fase = rnd(i * 7.7) * per, a = ((t - t0 + fase) % per + per) % per;   // edad
      const tb = t - a;                                                     // cuándo nació
      if (tb < t0 || (t1 != null && tb > t1) || a > tmax) continue;
      const tau0 = rnd(i * 1.3) * Math.min(tmax, tb - t0 + 0.0001 > tmax ? tmax : tmax);
      const tau = Math.min(tmax, tau0 + a);
      if (tau > tf) continue;
      en(tau, p);
      const lat = V(rnd(i * 2.1) - 0.5, rnd(i * 4.3) - 0.3, rnd(i * 5.9) - 0.5).multiplyScalar(0.9 * sp * (0.4 + tau / tmax));
      p.addScaledVector(lat, a);
      if (camP && p.distanceTo(camP) < 0.08) continue;
      const s = this.gs * (0.5 + rnd(i * 9.9));
      m.makeScale(s, s * 1.4, s).setPosition(p); this.gotas.setMatrixAt(n++, m);
    }
    this.gotas.count = n; this.gotas.instanceMatrix.needsUpdate = true; this.gotas.visible = n > 0;
  }
}

// ------------------------------------------------------------------ el móvil (el de diametros, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.07;
function makePhone() {
  const G = new THREE.Group(); G.scale.setScalar(PH_S);
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.13, 0.085, 6, 0.11), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.85, roughness: 0.28 })));
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.012, 2.142, 0.06, 6, 0.112), new THREE.MeshStandardMaterial({ color: 0x5b5f66, metalness: 1, roughness: 0.22 })));
  const c = lienzo(SCR_W, SCR_H), x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const s = new THREE.Shape(), w = 0.93, h = 2.02, r = 0.08;
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ShapeGeometry(s, 6), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const scr = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); scr.position.z = 0.0435; G.add(scr);
  const gc = lienzo(64, 128), gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 64, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#000'); gr.addColorStop(1, '#000'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 128);
  const glare = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: new THREE.CanvasTexture(gc) }));
  glare.position.z = 0.0445; glare.renderOrder = 60; G.add(glare);
  G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.material.fog = false; } });
  return { group: G, tex, x };
}
function texCielo() {
  const c = lienzo(16, 512), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5e8fcb'); gr.addColorStop(0.3, '#8fb4dd'); gr.addColorStop(0.47, '#cfdbe6'); gr.addColorStop(0.5, '#dde3e7'); gr.addColorStop(1, '#9a9a96');
  x.fillStyle = gr; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ------------------------------------------------------------------ build
let CIELO = null, SOL0 = 1;
const FONDO_DENTRO = new THREE.Color(0x164a5a), NIEBLA_FUERA = new THREE.Color(0xc9d1d8), NIEBLA_DENTRO = new THREE.Color(0x164a5a);
const W = {};
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 46, sombraRes: 4096 });
  const quiero = Math.atan2(0.55, 0.83), az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;    // el sol por delante de la fachada, algo a la derecha
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(-1, 0, 9));
  SOL0 = E.sol.intensity;
  scene.fog = new THREE.FogExp2(0xc9d1d8, 0.0042);
  CIELO = texCielo(); scene.background = CIELO;
  CALLE = await construirCalle(scene, renderer);
  AB = R.autobomba({ luces: true }); AB.position.copy(ABP); AB.rotation.y = AROT; scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  BOM = makeBomba(); BOM.G.position.copy(BPOS); BOM.G.rotation.y = -Math.PI / 2; AB.add(BOM.G);
  FRENTE = new THREE.PointLight(0xffe6c2, 0, 0.9, 2); FRENTE.castShadow = false; scene.add(FRENTE);   // la luz que va con la cámara dentro
  AB.updateMatrixWorld(true); M_B.copy(BOM.G.matrixWorld);
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 16, 2); LUZAZUL.position.copy(A2W(3.75, 3.2, 0)); scene.add(LUZAZUL);
  // las bocas: la de purga (por donde sale la cámara) y la de la manguera de ataque (45), en el costado derecho del módulo
  W.boca = P2W(BB.XO + 0.09, BB.YO, BB.ZO); W.nBoca = DIRB(V(1, 0, 0)).normalize();
  W.tapa = P2W(0, 0, BB.ZW); W.nTapa = DIRB(V(0, 0, 1)).normalize();
  Q_B.setFromRotationMatrix(M_B); Q_Bi.copy(Q_B).invert(); M_Bi.copy(M_B).invert();
  // la boca de la manguera de ataque: en el costado derecho de la autobomba, bajo la persiana de atrás (sale hacia +z)
  { const alu = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.38 });
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 24).rotateX(Math.PI / 2), alu); t.position.set(-3.68, 0.95, 1.3); t.castShadow = true; AB.add(t);
    const br = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 10, 28), alu); br.position.set(-3.68, 0.95, 1.255); AB.add(br);
    const ll = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.03), new THREE.MeshStandardMaterial({ color: 0xb5150f, roughness: 0.4, metalness: 0.2 })); ll.position.set(-3.68, 1.1, 1.3); ll.castShadow = true; AB.add(ll); }
  AB.updateMatrixWorld(true);
  W.bocaA = A2W(-3.68, 0.95, 1.35); W.nBocaA = V(0, 0, 1).transformDirection(AB.matrixWorld).normalize();
  MANO_P.copy(P2W(HPp.x, HPp.y, HPp.z));
  // la manguera de ataque (45, roja), su racor en la boca y la lanza del bombero
  MA = new Manguera(new THREE.MeshStandardMaterial({ color: 0xc2381c, roughness: 0.72 }), 45, { nombre: 'm45' }); scene.add(MA.mesh);
  RCA = racor(45, true); scene.add(RCA);
  LZ = makeLanza(1); scene.add(LZ);
  CHP = new Chorro({ r0: 0.036, r1: 0.075, NG: 70, gotas: 0.012, espuma: true }).add(scene);   // la purga (agua con aire: blanca)
  CHL = new Chorro({ r0: 0.024, r1: 0.13, NG: 90, gotas: 0.022, espuma: true }).add(scene);        // el chorro de la lanza
  SPL = new Chorro({ r0: 0.01, r1: 0.01, NG: 40, gotas: 0.03 }).add(scene);         // salpicaduras en la balconera
  await personas();
  HUMO = makeHumo({ scene, hueco: { x: BALC.x, y0: yPiso(BALC.f) + 0.02, y1: yPiso(BALC.f) + BALC.h, w: BALC.w, z: 0 }, sol: E.dir, n: 48, vida: 6.5, viento: V(0.3, 0, 0.12) });
  MANO = makeMano(); MANO.G.visible = false; scene.add(MANO.G); MANO.G.add(MANO.labios);
  LAB2 = new THREE.Mesh(MANO.labios.geometry, MANO.labios.material); LAB2.matrixAutoUpdate = false; LAB2.visible = false; LAB2.renderOrder = 5; BOM.IMP.add(LAB2);
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}

// ------------------------------------------------------------------ tiempos (todo colgado de las cues)
let T = {}, TL = {}, KEYS = [], HELP = {}, LIN = null;
const nrm = w => w.toLowerCase().normalize('NFC').replace(/[^0-9a-záéíóúñü]/g, '');
// la hora de una palabra de la voz (línea l, k-ésima vez que sale); si no está, def
function wt(l, w, k = 1, def = 0) { if (!LIN || !LIN[l - 1]) return def; let c = 0; for (const x of LIN[l - 1].words) if (nrm(x.w) === nrm(w) && ++c === k) return x.start - 0.03; return def; }
// el giro del rodete: velocidad (vueltas/s) por tramos suaves; el ángulo, integrado en una tabla (1 ms)
let TH0 = 0, THT = null;
const TT0 = -3, TDT = 0.001;
function omega(t) {
  const tr = [[-99, 0.2], [TL.a1 - 0.25, 0.2], [TL.b0, 0.015], [TL.b1 - 0.2, 0.015], [TL.c1 - 0.3, 0.7], [TL.c1 + 0.8, 1.6],
    [TL.vuela0 - 1.2, 1.6], [TL.vuela0 - 0.3, 0.12], [TL.vuela1 + 0.1, 0.12], [TL.glow + 0.2, 0.3], [TL.llena + 0.8, 0.3], [TL.chorro + 0.6, 1.2], [999, 1.2]];
  let i = 0; while (i < tr.length - 2 && t > tr[i + 1][0]) i++;
  const [ta, wa] = tr[i], [tb, wb] = tr[i + 1];
  let w = mx(wa, wb, e2(pr(t, ta, Math.max(1e-3, tb - ta))));
  // corrección de fase (para que el álabe 0 llegue a su sitio cuando la mano-álabe lo alcanza): un bulto suave
  const a = TL.c1 + 1.0, b = TL.vuela0 - 1.3; if (t > a && t < b) w += BUMP * 2 * Math.sin(Math.PI * (t - a) / (b - a)) ** 2 / (b - a);
  return w;
}
let BUMP = 0;
function tablaGiro() {
  const n = Math.ceil((T.end + 3 - TT0) / TDT); THT = new Float64Array(n + 1); let a = 0;
  for (let i = 0; i <= n; i++) { THT[i] = a; a += TAU * omega(TT0 + i * TDT) * TDT; }
}
function TH(t) { const f = (t - TT0) / TDT, i = Math.max(0, Math.min(THT.length - 2, Math.floor(f))); return TH0 + mx(THT[i], THT[i + 1], cl(f - i)); }
const MEDIO = thetaC(0.13);                         // la mitad del álabe 0 está a TH + MEDIO
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// la cámara del tramo 2 (marco de la bomba): encima de la mitad del álabe 0, inclinada hacia la cara que se nombra
let UPB = null;
const alfaB = t => -0.5 * sm(T.concavo - 0.6, T.concavo + 0.05, t) + 1.0 * sm(T.convexo2 - 0.45, T.convexo2 + 0.25, t);
function camBp(t) {
  const a = enAlabe(0, 0.5, TH(t)), M = a.p.clone().setZ(0.028), al = alfaB(t);
  const d = a.N.clone().multiplyScalar(Math.sin(al)).add(V(0, 0, Math.cos(al)));
  return { p: M.clone().addScaledVector(d, 0.166), f: M, fov: 72 };
}
function camB(t) { const c = camBp(t); return { p: P2W(c.p.x, c.p.y, c.p.z), f: P2W(c.f.x, c.f.y, c.f.z), fov: c.fov, up: DIRB(UPB) }; }
// el camino de salida (marco de la bomba): por la voluta en sentido antihorario hasta abajo, el conducto y la boca;
// mirando hacia atrás (de donde viene el agua), con «arriba» hacia la tapa y, ya en el conducto, hacia arriba de verdad
function caminoSalida() {
  const c0 = camBp(TL.b1), D0 = c0.f.clone().sub(c0.p).normalize();
  const ph0 = Math.atan2(c0.p.y, c0.p.x), ph1 = ph0 + ((1.5 * Math.PI - ph0) % TAU + TAU) % TAU;
  const r0 = Math.hypot(c0.p.x, c0.p.y), L = [], N = 22, t0 = TL.b1, t1 = TL.c1 + 0.1, Z = V(0, 0, 1), Y = V(0, 1, 0);
  for (let i = 1; i <= N; i++) {
    const u = i / N, t = mx(t0, t1, u);
    let p, D, up;
    if (u <= 0.62) {
      const k = u / 0.62, kk = e2(k), ph = mx(ph0, ph1, kk), f = ((ph + Math.PI / 2) / TAU % 1 + 1) % 1;
      const rc = 0.5 * (0.212 + radioVoluta(k > 0.97 ? 1 : f));
      const r = mx(r0, rc, sm(0, 0.35, k)), z = mx(c0.p.z, BB.ZO, sm(0.1, 0.9, k));
      p = V(r * Math.cos(ph), r * Math.sin(ph), z);
      const atras = V(Math.sin(ph), -Math.cos(ph), 0), dentro = V(-Math.cos(ph), -Math.sin(ph), 0);
      const Dv = atras.clone().multiplyScalar(0.78).addScaledVector(dentro, 0.62).addScaledVector(Z, -0.24).normalize();   // mirando también al rodete
      D = D0.clone().lerp(Dv, sm(0.0, 0.3, k)).normalize();
      up = UPB.clone().lerp(Z, sm(0.0, 0.3, k)).normalize();
    } else {
      const k = (u - 0.62) / 0.38; p = V(mx(0.0, BB.XO + 0.14, k), BB.YO, BB.ZO);
      const ph = 1.5 * Math.PI, Dv = V(Math.sin(ph), -Math.cos(ph), 0).multiplyScalar(0.78).addScaledVector(V(0, 1, 0), 0.62).addScaledVector(Z, -0.24).normalize();
      D = Dv.lerp(V(-1, 0, 0), sm(0, 0.6, k)).normalize();
      up = Z.clone().lerp(Y, sm(0.15, 0.85, k)).normalize();
    }
    L.push({ t, p: P2W(p.x, p.y, p.z), f: P2W(p.x + D.x * 0.2, p.y + D.y * 0.2, p.z + D.z * 0.2), fov: mx(70, 62, u), up: DIRB(up) });
  }
  return L;
}
function setupTimes() {
  T = { ...CUE, end: END };
  TL.a1 = T.alabe - 0.4;                                          // fin del tramo 1 (los álabes barren hacia la cámara)
  TL.b0 = T.alabe + 0.3;                                          // la cámara encima del álabe 0
  TL.b1 = T.comenta + 0.45;                                       // empieza a salir con el agua
  TL.mid = 0.5 * (TL.b0 + TL.b1);
  TL.c1 = T.final + 0.5;                                          // pasa por la boca del costado
  TL.purga0 = TL.c1 + 0.3; TL.purga1 = T.regla + 1.15;            // el chorro de la purga
  TL.bp0 = TL.c1 + 0.3; TL.bp1 = TL.bp0 + 2.6;                    // el bombero llega al panel
  TL.mano0 = wt(3, 'piensa', 1, T.beso3 - 0.75) - 0.05;           // aparece la mano
  TL.palma0 = T.palma - 0.5;                                      // enseña la palma
  TL.dorso0 = T.conbeso - 0.62;                                   // gira: el dorso
  TL.beso0 = T.conbeso - 0.32; TL.beso1 = T.conbeso + 0.06;       // el beso vuela y cae en el dorso
  TL.morf0 = T.alabes5 - 0.2; TL.morf1 = TL.morf0 + 0.6;          // la mano se transforma en álabe
  TL.vuela0 = TL.morf1 - 0.05; TL.vuela1 = TL.vuela0 + 0.7;       // y vuela a su sitio (delante de la tapa, en perspectiva)
  TL.glow = TL.vuela1 - 0.1;                                      // las caras convexas se encienden
  TL.llena = Math.max(TL.vuela1 + 0.05, T.agua5 - 0.15);          // la manguera se llena (9 m/s)
  TL.ph0 = T.detras + 0.3;                                        // el móvil sube
  TL.aviso = T.estudiado - 0.7; TL.pdf = T.estudiado + 0.35;      // el aviso del temario y el PDF
  TL.placa = T.elite - 0.3;
  TL.chorro = TL.llena + 1.2;
  // el giro: en el tramo 2 la mitad del álabe 0 pasa por 133° (arriba a la izquierda); cuando la mano-álabe llega, por −26°
  BUMP = 0; tablaGiro(); TH0 = 0;
  TH0 = 133 * Math.PI / 180 - MEDIO - TH(TL.mid);
  const err = wrap(-26 * Math.PI / 180 - (TH(TL.vuela1) + MEDIO));
  BUMP = (err < -1.0 ? err + TAU : err) / TAU; tablaGiro();
  { const a = enAlabe(0, 0, TH(TL.mid)).p, b = enAlabe(0, 1, TH(TL.mid)).p; UPB = b.sub(a).normalize(); }
  HELP = { V, T, TL, P2W, A2W, DIRB };
  // la manguera de ataque: su recorrido (para saber cuándo llega el agua a la lanza)
  animBL(TL.llena);
  mangueraAtaque(TL.llena + 0.01, true);
  TL.chorro = TL.llena + MA.L / 9 + 0.12;
  KEYS = keysCamara(T, TL, { P: P2W, D: (x, y, z) => DIRB(V(x, y, z)), V, B: camB, salida: caminoSalida, HP: HPp });
}

// ------------------------------------------------------------------ la cámara
function hermite(t, get) {
  const K = KEYS, n = K.length;
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, u = (t - t0) / h;
  const sl = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return get(K[b]).clone().sub(get(K[a])).multiplyScalar(1 / (K[b][0] - K[a][0])); };
  const p0 = get(K[i]), p1 = get(K[i + 1]), m0 = sl(i).multiplyScalar(h), m1 = sl(i + 1).multiplyScalar(h);
  if (u < 0) return p0.clone().addScaledVector(m0, u);
  if (u > 1) return p1.clone().addScaledVector(m1, u - 1);
  const u2 = u * u, u3 = u2 * u;
  return p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(m0, u3 - 2 * u2 + u).addScaledVector(p1, -2 * u3 + 3 * u2).addScaledVector(m1, u3 - u2);
}
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
function camVec(t) {
  const P = hermite(t, k => k[1]), Fo = hermite(t, k => k[2]), s = hermite(t, k => V(k[3], k[4], 0));
  const v = apunta(P, Fo, s.x, s.y), u = hermite(t, k => k[5] || UP);
  v.push(u.x, u.y, u.z); return v;
}
// dentro (1) … fuera (0) de la bomba
const kDentro = t => 1 - sm(TL.c1 - 0.3, TL.c1 + 0.3, t);

// ------------------------------------------------------------------ la bomba: giro, caras encendidas, burbujas y luces
const C_A = new THREE.Color(0x2fc6ff), C_B = new THREE.Color(0xffb21e), C_OK = new THREE.Color(0xffc23a);
function animBomba(t) {
  const th = TH(t); BOM.IMP.rotation.z = th;
  // el álabe 0 se esconde mientras la mano-álabe llega a su sitio (la mano ocupa su lugar y luego se va)
  BOM.ALABES[0].visible = !(t > TL.vuela1 - 0.12 && t < TL.vuela1 + 0.02);
  const kA = sm(T.concavo - 0.1, T.concavo + 0.25, t) * (1 - sm(TL.b1, TL.b1 + 0.6, t));
  const kB = sm(T.convexo2 - 0.1, T.convexo2 + 0.25, t) * (1 - sm(TL.b1, TL.b1 + 0.6, t));
  const kG = sm(TL.glow, TL.glow + 0.35, t) * (1 - sm(TL.ph0 + 1.0, TL.ph0 + 1.8, t));
  for (let j = 0; j < BB.NV; j++) {
    const mv = BOM.MCONVEXA[j], mc = BOM.MCONCAVA[j];
    const pul = 0.8 + 0.2 * Math.sin(t * 9 + j);
    const gB = j === 0 ? kB : 0;
    mv.emissive.copy(C_B).multiplyScalar(0.55 * gB).lerp(C_OK, kG > 0 ? 1 : 0); mv.emissiveIntensity = Math.max(gB * 0.9, kG * 1.25 * pul);
    if (kG <= 0) mv.emissive.copy(C_B).multiplyScalar(0.55);
    mc.emissive.copy(C_A).multiplyScalar(0.5); mc.emissiveIntensity = j === 0 ? kA * 0.9 : 0;
  }
  // luces: dentro, una luz fría por delante del rodete; fuera, la de la caja para verla por la tapa
  const kd = kDentro(t);
  BOM.LUZ.intensity = mx(0.35, 1.6, kd); BOM.LUZ2.intensity = mx(0.18, 0.7, kd);
  // burbujas: por los canales entre álabes (giran con el rodete y salen hacia fuera) y por la voluta; sprites que miran a la cámara
  const m = new THREE.Matrix4(), p = V(); let n = 0;
  const camL = cam.position.clone().applyMatrix4(M_Bi), qL = Q_Bi.clone().multiply(cam.quaternion), sc = V();
  const grande = sm(TL.glow - 0.2, TL.glow + 0.3, t) * (1 - sm(TL.ph0, TL.ph0 + 1, t));
  const fuera = 1 - kd;
  for (let i = 0; i < BOM.NBU; i++) {
    let s = (0.0012 + 0.0026 * rnd(i * 5.3)) * mx(1, 3.4, Math.max(grande, fuera * 0.6));
    if (i < 62) {
      const per = 1.3 + rnd(i * 1.7) * 1.2, a = (((t + rnd(i * 2.9) * per) / per) % 1 + 1) % 1;
      const r = mx(BB.R1 * 1.1, BB.R2 * 1.05, Math.pow(a, 0.85)), j = i % BB.NV;
      // por delante de la cara convexa (la que empuja), a lo largo del canal
      const ang = th + j * TAU / BB.NV + Math.PI / BB.NV * (0.35 + 0.6 * rnd(i * 3.3)) + thetaC(r) + 0.06 * Math.sin(t * 2.3 + i);
      const z = 0.006 + rnd(i * 8.1) * 0.05;
      p.set(r * Math.cos(ang), r * Math.sin(ang), z);
      s *= sm(0, 0.12, a) * (1 - sm(0.88, 1, a));
    } else {
      const ang = rnd(i * 4.4) * TAU + th * 0.45, f = ((ang + Math.PI / 2) / TAU % 1 + 1) % 1, ro = radioVoluta(f);
      const r = mx(0.212, ro - 0.012, rnd(i * 6.1)), z = mx(BB.ZB + 0.012, BB.ZW - 0.015, rnd(i * 2.2));
      p.set(r * Math.cos(ang), r * Math.sin(ang), z);
    }
    if (s < 1e-5 || p.distanceTo(camL) < 0.012) continue;
    m.compose(p, qL, sc.set(s, s, s)); BOM.BUR.setMatrixAt(n++, m);
  }
  BOM.BUR.count = n; BOM.BUR.instanceMatrix.needsUpdate = true;
  // los manómetros: la aguja sube con el giro
  BOM.G.traverse(o => { if (o.name === 'aguja') o.rotation.z = mx(-0.6, -2.2, sm(TL.c1 - 0.5, TL.c1 + 1.5, t)) + 0.03 * Math.sin(t * 7 + o.position.x * 30); });
}

// ------------------------------------------------------------------ la mano: dónde flota, cómo gira, el beso y el álabe
// la mano (marco: X dedos, Y dorso, Z a lo ancho) flota de pie, con los dedos hacia arriba, delante de la tapa; «psi» gira
// sobre el eje de los dedos: 0 la palma a la cámara … π el dorso a la cámara
const MANO_S = 0.72;
const _m1 = new THREE.Matrix4();
let QM0 = null;
function quatMano(psi, cab = 0) {
  if (!QM0) {
    const c = V(0.3 - HPp.x, 0, 3.1 - HPp.z).normalize(), X = V(0, 1, 0), Y = c.clone().negate(), Z = V().crossVectors(X, Y);
    QM0 = Q_B.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(_m1.makeBasis(X, Y, Z)));
  }
  return QM0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), psi)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), cab));
}
// el álabe 0 (en el mundo) para la mano: origen en la entrada del álabe a media altura, ejes (T, N, Z), escala (sl, sl, sh)
const SL = (BB.R2 - BB.R1) / Math.cos(Math.atan(1.033)) / LV, SH = 0.066 / HV;
function marcoAlabe(th) {
  const a = enAlabe(0, 0, th);
  const q = Q_B.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(_m1.makeBasis(a.T, a.N, V(0, 0, 1))));
  return { p: P2W(a.p.x, a.p.y, HV / 2 * SH), q };
}
const M_HV0 = new THREE.Matrix4();                // mano → rodete (el álabe 0 sin girar): para dejar el beso en el álabe
function animMano(t) {
  const vis = t > TL.mano0 - 0.05 && t < TL.vuela1;
  MANO.G.visible = vis;
  LAB2.visible = t >= TL.vuela1;
  if (!vis) return;
  const kin = bk(pr(t, TL.mano0, 0.55));
  const r1 = e3(pr(t, TL.palma0, 0.6)), r2 = e3(pr(t, TL.dorso0, 0.55)), r3 = e3(pr(t, TL.morf0, TL.morf1 - TL.morf0));
  const psi = mx(mx(mx(2.45, 0.42, r1), Math.PI - 0.28, r2), Math.PI - 0.75, r3) + 0.05 * Math.sin(t * 1.3);
  const cab = Math.cos(psi) * 0.1 + 0.04 * Math.sin(t * 0.9);
  const kM = e3(pr(t, TL.morf0, TL.morf1 - TL.morf0)); MANO.set(kM);
  const q = quatMano(psi, cab), s = MANO_S * kin;
  // gira alrededor de su centro (a media mano), no de la muñeca
  const cen = V(0.48, -0.03, 0).applyQuaternion(q).multiplyScalar(s);
  const pos = MANO_P.clone().add(V(0, 0.025 * Math.sin(t * 1.1), 0)).sub(cen);
  // el vuelo: a una copia del álabe 0 escalada desde la cámara (en pantalla coincide con él y queda delante de la tapa)
  const kv = e3(pr(t, TL.vuela0, TL.vuela1 - TL.vuela0));
  if (kv > 0) {
    const ma = marcoAlabe(TH(t)), C = cam.position, zc = C.clone().applyMatrix4(M_Bi).z;
    const sg = 1 - (BB.ZW + 0.05) / Math.max(0.6, zc);
    const pA = C.clone().lerp(ma.p, sg);
    MANO.G.position.copy(pos.clone().lerp(pA, kv).add(V(0, 0.18 * Math.sin(Math.PI * kv), 0)));
    const ks = e3(pr(t, TL.vuela0, 0.42 * (TL.vuela1 - TL.vuela0) / 0.7));   // encoge antes de tumbarse: así cabe en el plano
    MANO.G.quaternion.copy(q).slerp(ma.q, e3(pr(kv, 0.15, 0.75)));
    MANO.G.scale.set(mx(s, sg * SL, ks), mx(s, sg * SL, ks), mx(s, sg * SH, ks));
  } else { MANO.G.position.copy(pos); MANO.G.quaternion.copy(q); MANO.G.scale.setScalar(Math.max(1e-3, s)); }
  // el beso: vuela desde la cámara y cae en el dorso; luego va pegado (y se queda en el álabe 0)
  const kb = pr(t, TL.beso0, TL.beso1 - TL.beso0);
  MANO.labios.visible = t > TL.beso0;
  if (MANO.labios.visible) {
    MANO.beso(0.3, 0.02, 1, -1);
    if (kb < 1) {
      MANO.G.updateMatrixWorld(true);
      const fin = MANO.labios.position.clone().applyMatrix4(MANO.G.matrixWorld);
      const ini = cam.position.clone().lerp(fin, 0.4).add(V(0, -0.2, 0));
      const w = ini.lerp(fin, e2(kb)).add(V(0, 0.1 * Math.sin(Math.PI * kb), 0));
      MANO.labios.position.copy(MANO.G.worldToLocal(w));
      MANO.labios.scale.setScalar(mx(2.4, 1, e2(kb)) * (1 + 0.25 * Math.sin(Math.PI * kb)));
    } else MANO.labios.scale.setScalar((1 + 0.35 * Math.exp(-(t - TL.beso1) * 9) * Math.sin((t - TL.beso1) * 30)) * mx(1, 1.7, kv));
    if (kv > 0) {   // el beso en el álabe de verdad (para cuando la mano desaparezca)
      const a = enAlabe(0, 0, 0);
      M_HV0.compose(V(a.p.x, a.p.y, HV / 2 * SH), new THREE.Quaternion().setFromRotationMatrix(_m1.makeBasis(a.T, a.N, V(0, 0, 1))), V(SL, SL, SH));
      MANO.labios.updateMatrix(); LAB2.matrix.multiplyMatrices(M_HV0, MANO.labios.matrix); LAB2.matrixWorldNeedsUpdate = true;
    }
  }
}

// ------------------------------------------------------------------ las personas
const cabezaDe = P => P.G.position.clone().add(V(0, P.info.H * 0.93, 0));
// el del panel: llega andando por el costado izquierdo de la autobomba y se pone a los mandos (a la izquierda de la tapa)
let BP_RUTA = null, BP_FIN = null;
function animBP(t) {
  if (!BP_RUTA) {
    const a = P2W(-2.75, 0, -1.9), b = P2W(-2.6, 0, -0.6), c = P2W(-2.4, 0, 0.25), fin = P2W(-2.12, 0, BB.ZW + 0.42);
    const mira = P2W(-1.62, 0, BB.ZW);
    BP_FIN = { x: fin.x, z: fin.z, yaw: Math.atan2(mira.x - fin.x, mira.z - fin.z) };
    BP_RUTA = [{ t: -5, x: a.x, z: a.z }, { t: TL.bp0, x: a.x, z: a.z }, { t: TL.bp0 + 1.0, x: b.x, z: b.z }, { t: TL.bp0 + 1.8, x: c.x, z: c.z }, { t: TL.bp1, x: BP_FIN.x, z: BP_FIN.z }, { t: TL.bp1 + 30, x: BP_FIN.x, z: BP_FIN.z }];
  }
  const mira = P2W(-1.5, 0.3, BB.ZW);
  if (t < TL.bp1 + 0.1) { R.recorrido(BP, BP_RUTA, t, { suelo: 0, mirar: mira, kMirar: 1, seed: 5, vivo: 1 }); BP.G.position.y = gP(BP.G.position.x, BP.G.position.z); }
  else {
    BP.G.position.set(BP_FIN.x, gP(BP_FIN.x, BP_FIN.z), BP_FIN.z); BP.G.rotation.y = BP_FIN.yaw; BP.G.updateMatrixWorld(true);
    const palanca = BP.mesh.worldToLocal(P2W(-1.75, -0.02, BB.ZW + 0.07));
    const k = sm(TL.bp1 + 0.1, TL.bp1 + 0.7, t) * (1 - sm(TL.llena - 0.7, TL.llena - 0.2, t)) + sm(TL.llena - 0.2, TL.llena + 0.3, t);
    BP.mezclar(cl(k), () => BP.posar('depie'), () => BP.posar('sujetar', { manos: palanca, ancho: 0.12 }), { apoyar: true });
    BP.vivo(t, { k: 0.8, seed: 5, mirar: t < TL.llena + 0.6 ? P2W(-1.3, 0.48, BB.ZW) : cabezaDe(BL), kMirar: 1 });
  }
}
// el de la lanza: junto al portal, apunta a la balconera; abre cuando llega el agua
const BL_POS = V(-0.55, 0, 6.15);
function animBL(t) {
  BL.G.position.set(BL_POS.x, gP(BL_POS.x, BL_POS.z), BL_POS.z);
  const yaw = Math.atan2(BLANCO.x - BL_POS.x, BLANCO.z - BL_POS.z); BL.G.rotation.y = yaw; BL.G.updateMatrixWorld(true);
  const sube = sm(TL.chorro - 0.9, TL.chorro - 0.2, t);
  const dW = BLANCO.clone().sub(V(BL_POS.x, 1.25, BL_POS.z)).normalize(), dB = dW.clone().applyAxisAngle(UP, -yaw);
  const baja = V(dB.x * 0.6, -0.25, dB.z).normalize();
  const hacia = baja.lerp(dB.clone().add(V(0, 0.06, 0)), sube).normalize();
  BL.posar('lanza', { hacia });
  BL.vivo(t, { k: 0.3, seed: 9, mirar: VENT, kMirar: 1 });
  BL.G.updateMatrixWorld(true); BL.mesh.updateMatrixWorld(true);
  const ag = BL.agarreMundo(), a = ag.a, b = ag.b, d = a.clone().sub(b).normalize();
  const c0 = b.clone().addScaledVector(d, -0.12), c1 = a.clone().addScaledVector(d, 0.22);
  LZ.position.copy(c0).lerp(c1, 0.5); LZ.quaternion.setFromUnitVectors(V(0, 0, 1), d); LZ.updateMatrixWorld(true);
}
function mirarCur(i, t) {
  const S = [
    [-9, () => (i % 2 ? VENT.clone() : A2W(-2.0, 2.0, 0))],
    [TL.c1 + 0.3 + 0.2 * i, () => (i === 1 ? VENT.clone() : W.boca.clone())],
    [TL.purga1 + 0.4 * i, () => (i % 2 ? cabezaDe(BL) : VENT.clone())],
    [TL.chorro - 0.3 + 0.15 * i, () => BLANCO.clone()],
  ];
  let k = 0; while (k + 1 < S.length && S[k + 1][0] <= t) k++;
  const b = S[k][1](), u = k > 0 ? sm(S[k][0], S[k][0] + 0.55, t) : 1;
  return u >= 1 ? b : S[k - 1][1]().lerp(b, u);
}
// las personas que quedan lejos del encuadre no se dibujan en el mapa de sombras (función pura del encuadre: igual en todas las
// máquinas); su sombra tampoco podría entrar en el plano
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere();
function sombrasGente() {
  cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  for (const P of [BP, BL, ...CUR]) {
    _sp.center.setFromMatrixPosition(P.G.matrixWorld); _sp.center.y += 0.9; _sp.radius = 4.0;
    const on = _fr.intersectsSphere(_sp);
    P.G.traverse(o => { if (o.isMesh) { if (o.userData.cs0 === undefined) o.userData.cs0 = o.castShadow; o.castShadow = on && o.userData.cs0; } });
  }
}
function animCur(t) {
  CUR.forEach(P => {
    const v = P.vida, m = mirarCur(v.i, t);
    P.G.position.set(v.x, gP(v.x, v.z), v.z);
    P.G.rotation.y = v.pose === 'movil' ? angMix(v.yaw, Math.atan2(m.x - v.x, m.z - v.z), 0.75) : v.yaw;
    P.posar(v.pose, { ...v.opc });
    P.vivo(t, { seed: v.seed, mirar: m, kMirar: 0.9 });
  });
}

// ------------------------------------------------------------------ la manguera de ataque: de la boca del costado a la lanza
const A3 = v => [v.x, v.y, v.z];
function mangueraAtaque(t, soloLargo = false) {
  const nB = W.nBocaA, o = W.bocaA.clone(), o1 = o.clone().addScaledVector(nB, 0.2).setY(o.y - 0.12), o2 = o.clone().addScaledVector(nB, 0.42).setY(0.3);
  const g0 = o.clone().addScaledVector(nB, 0.7);
  const cola = LZ.localToWorld(LZ.userData.cola.clone()), dL = V(0, 0, 1).applyQuaternion(LZ.quaternion);
  const e = cola.clone().addScaledVector(dL, -0.05), m = cola.clone().addScaledVector(dL, -0.3), gq = cola.clone().addScaledVector(dL, -0.75);
  const pts = [A3(o), A3(o1), A3(o2), [g0.x, g0.z], [-0.75, 10.6], [-0.45, 9.4], [-0.2, 8.3], [-0.25, 7.3], [gq.x, gq.z], A3(m), A3(e)];
  const P = (s, L) => { const fr = (t - TL.llena) * 9; if (fr <= 0) return 0; return sm(fr, fr - 0.7, s); };
  MA.set(pts, soloLargo ? () => 1 : P);
  if (!soloLargo) { orientaRacor(RCA, MA.ini.p, MA.ini.d, GB); }
}

// ------------------------------------------------------------------ la pantalla del móvil: la pregunta, el aviso y el PDF
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function cabecera(x, titulo, dcha) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 56, SCR_W, 84);
  T2(x, titulo, 36, 112, 50, '#fff', 'left');
  if (dcha) T2(x, dcha, SCR_W - 34, 108, 26, 'rgba(255,255,255,0.75)', 'right', 'Inter', 700);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 138, SCR_W, 2);
}
function barraEstado(x) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SCR_W, 56);
  T2(x, '9:41', 44, 36, 24, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(SCR_W - 120 + i * 10, 33 - i * 4, 7, 7 + i * 4);
  rrx(x, SCR_W - 72, 18, 40, 20, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(SCR_W - 69, 21, 29, 14);
}
// 1 · una pregunta tipo examen sobre los álabes (las opciones: las dos caras de la ficha)
const OPC = [['A', 'CON EL LADO CÓNCAVO'], ['B', 'CON EL LADO CONVEXO']];   // solo las dos caras de la ficha: nada inventado
function pantallaExamen(x, t) {
  x.fillStyle = '#16181c'; x.fillRect(0, 0, SCR_W, SCR_H);
  const t0 = TL.ph0;
  T2(x, 'PREGUNTA 14 DE 100', 40, 196, 34, 'rgba(255,255,255,0.6)', 'left');
  rrx(x, 40, 214, SCR_W - 80, 10, 5); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fill(); rrx(x, 40, 214, (SCR_W - 80) * 0.14, 10, 5); x.fillStyle = '#FF7A1A'; x.fill();
  // el reloj de la pregunta corre
  const seg = Math.max(0, 30 - Math.floor(Math.max(0, t - t0) * 1.6));
  rrx(x, SCR_W - 160, 160, 120, 46, 23); x.fillStyle = seg < 10 ? '#E5483B' : 'rgba(255,255,255,0.14)'; x.fill(); T2(x, `00:${String(seg).padStart(2, '0')}`, SCR_W - 100, 194, 32, '#fff', 'center', 'Inter', 700);
  x.font = '400 52px Bebas'; const L = envolver(x, 'LOS ÁLABES DEL RODETE DE UNA BOMBA CENTRÍFUGA IMPULSAN EL AGUA…', SCR_W - 90);
  L.forEach((l, i) => T2(x, l, 40, 300 + i * 58, 52, '#fff', 'left'));
  const y0 = 300 + L.length * 58 + 40;
  OPC.forEach(([le, s], i) => {
    const y = y0 + i * 128, k = pr(t, t0 + 0.5 + i * 0.12, 0.3); if (k <= 0) return;
    x.save(); x.globalAlpha = k; x.translate((1 - e2(k)) * 40, 0);
    rrx(x, 40, y, SCR_W - 80, 108, 22); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.18)'; x.stroke();
    x.beginPath(); x.arc(96, y + 54, 30, 0, TAU); x.fillStyle = '#2a2d33'; x.fill(); T2(x, le, 96, y + 70, 44, '#fff');
    x.font = '400 40px Bebas'; const l2 = envolver(x, s, SCR_W - 220); l2.forEach((q, j) => T2(x, q, 148, y + 66 + (j - (l2.length - 1) / 2) * 42, 40, '#fff', 'left'));
    x.restore();
  });
  cabecera(x, 'TEST · TIPO EXAMEN', 'BOMBAS');
}
// 2 · el aviso: «TEMARIO ÉLITE · BOMBAS» baja desde arriba; un toque lo abre
function aviso(x, t) {
  const k = e3(pr(t, TL.aviso, 0.35)) * (1 - e3(pr(t, TL.pdf, 0.3))); if (k <= 0) return;
  x.save(); x.translate(0, mx(-200, 0, k));
  rrx(x, 20, 70, SCR_W - 40, 150, 28); x.fillStyle = 'rgba(40,43,50,0.97)'; x.fill();
  rrx(x, 44, 98, 92, 92, 20); x.fillStyle = '#E5483B'; x.fill(); T2(x, 'PDF', 90, 160, 42, '#fff');
  T2(x, 'TEMARIO ÉLITE BOMBEROS', 158, 138, 38, '#fff', 'left'); T2(x, 'TEMA: BOMBAS · LOS ÁLABES', 158, 184, 32, 'rgba(255,255,255,0.7)', 'left');
  const kt = pr(t, TL.pdf - 0.25, 0.35);
  if (kt > 0 && kt < 1) { x.beginPath(); x.arc(SCR_W * 0.6, 145, 20 + 60 * kt, 0, TAU); x.fillStyle = `rgba(255,255,255,${0.45 * (1 - kt)})`; x.fill(); }
  x.restore();
}
// 3 · el PDF del temario por la página de la bomba: el rodete visto de frente, el sentido de giro y la cara convexa
function rodete2D(x, cx, cy, R0, ang) {
  x.save(); x.translate(cx, cy);
  x.beginPath(); x.arc(0, 0, R0, 0, TAU); x.fillStyle = '#eef0f3'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#9aa0a8'; x.stroke();
  for (let j = 0; j < 6; j++) {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20, r = mx(0.31, 0.99, u) * R0, th = -(ang + j * TAU / 6 + (-1.033 * Math.log(r / (0.31 * R0)))); pts.push([r * Math.cos(th), r * Math.sin(th)]); }
    x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.lineWidth = 9; x.strokeStyle = j === 0 ? '#c8935a' : '#8a8f96'; x.lineCap = 'round'; x.stroke();
    if (j === 0) { // la cara convexa marcada (por delante, en el sentido de giro)
      x.save(); x.beginPath(); pts.forEach(([px, py], i) => { const r = Math.hypot(px, py), a = Math.atan2(py, px) - 0.07; (i ? x.lineTo : x.moveTo).call(x, r * Math.cos(a), r * Math.sin(a)); }); x.lineWidth = 7; x.strokeStyle = '#1aa35a'; x.stroke(); x.restore();
    }
  }
  x.beginPath(); x.arc(0, 0, R0 * 0.24, 0, TAU); x.fillStyle = '#c9ccd1'; x.fill();
  // la flecha del sentido de giro (antihorario)
  x.beginPath(); x.arc(0, 0, R0 * 1.16, 0.55 * Math.PI, 1.25 * Math.PI); x.lineWidth = 8; x.strokeStyle = '#2f7de1'; x.stroke();
  const a1 = 1.25 * Math.PI, hx = R0 * 1.16 * Math.cos(a1), hy = R0 * 1.16 * Math.sin(a1);
  x.save(); x.translate(hx, hy); x.rotate(a1 + Math.PI / 2 + Math.PI); x.beginPath(); x.moveTo(0, -20); x.lineTo(16, 10); x.lineTo(-16, 10); x.closePath(); x.fillStyle = '#2f7de1'; x.fill(); x.restore();
  x.restore();
}
function pantallaPDF(x, ox, t) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#2a2d33'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  const X0 = 16, Y0 = 154, Wp = SCR_W - 32, Hp = SCR_H - 170;
  x.fillStyle = '#ffffff'; x.fillRect(X0, Y0, Wp, Hp);
  T2(x, 'ÉLITE BOMBEROS · TEMARIO', X0 + 24, Y0 + 44, 28, '#8a8f96', 'left');
  T2(x, 'BOMBAS CENTRÍFUGAS', X0 + 24, Y0 + 108, 60, '#121417', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(X0 + 24, Y0 + 122, 156, 6);
  T2(x, 'EL RODETE Y SUS ÁLABES', X0 + 24, Y0 + 172, 34, '#3c4148', 'left');
  rodete2D(x, X0 + Wp / 2, Y0 + 470, 200, t * 1.2);
  T2(x, 'SENTIDO DE GIRO', X0 + 60, Y0 + 270, 28, '#2f7de1', 'left');
  rrx(x, X0 + 24, Y0 + 740, Wp - 48, 250, 18); x.fillStyle = '#eaf7ef'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1aa35a'; x.stroke();
  T2(x, 'LOS ÁLABES IMPULSAN EL AGUA', X0 + Wp / 2, Y0 + 806, 42, '#121417');
  T2(x, 'CON EL LADO CONVEXO', X0 + Wp / 2, Y0 + 862, 54, '#0b7a43');
  T2(x, 'REGLA: CON BESO 💋 = CONVEXO', X0 + Wp / 2, Y0 + 940, 40, '#3c4148');
  cabecera(x, 'TEMARIO ÉLITE', 'PDF');
  x.restore();
}
function pintarPantalla(t) {
  const x = PH.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const kp = e3(pr(t, TL.pdf, 0.45));
  if (kp < 1) { pantallaExamen(x, t); aviso(x, t); }
  if (kp > 0) { if (kp < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(SCR_W * (1 - kp) - 18, 56, 18, SCR_H); } pantallaPDF(x, SCR_W * (1 - kp), t); }
  barraEstado(x);
  PH.tex.needsUpdate = true;
}
// el móvil: entra desde abajo y queda ENTERO (58 % del alto); con la placa, más pequeño y abajo
function colocarMovil(t) {
  const vis = t > TL.ph0 - 0.25;
  PH.group.visible = vis; if (!vis) return;
  const kin = e3(pr(t, TL.ph0, 0.75)), kfin = e3(pr(t, TL.placa, 0.6));
  const tf = Math.tan(cam.fov * Math.PI / 360), frac = mx(0.58, 0.34, kfin), ys = mx(1010, 1352, kfin);
  const hPh = PH_H * PH_S, d = hPh / (frac * 2 * tf), fh = 2 * d * tf;
  const yT = (960 - ys) / 1920 * fh;
  PH.group.position.set(0, mx(-(fh / 2 + hPh * 0.62), yT, kin), -d);
  const dr = Math.sin(t * 0.9) * 0.022 * (1 - kfin);
  PH.group.rotation.set(mx(-0.4, 0.035, kin) + dr * 0.5, mx(0.5, -0.075, kin) * (1 - 0.8 * kfin) + dr, mx(0.1, 0, kin));
}
function colocarVelo(t) {
  const op = t > TL.ph0 - 0.25 ? 0.64 * e2(pr(t, TL.ph0 - 0.25, 0.8)) : 0;
  VELO.visible = op > 0.004; if (!VELO.visible) return;
  const tf = Math.tan(cam.fov * Math.PI / 360), hv = 2 * 0.9 * tf * 1.15; VELO.scale.set(hv * W2 / H2 * 1.15, hv, 1); VELO.material.opacity = op;
}

// ------------------------------------------------------------------ fotograma
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
const _m = new THREE.Matrix4();
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]);
  const upv = v.length > 9 ? V(v[7], v[8], v[9]).normalize() : V(0, 1, 0);
  _m.lookAt(cam.position, V(v[3], v[4], v[5]), upv); cam.quaternion.setFromRotationMatrix(_m);
  // dentro de la bomba: plano cercano muy cerca, niebla de agua (azul), fondo oscuro
  const kd = window.CAM_OVR ? (window.KD ?? kDentro(t)) : kDentro(t);
  if (FRENTE) { FRENTE.position.copy(cam.position).addScaledVector(V(0, 0, 1).applyQuaternion(cam.quaternion), 0.02); FRENTE.intensity = (window.FRENTE_I ?? 0.8) * Math.pow(kd, 2); }
  cam.fov = v[6]; cam.near = mx(0.03, 0.0022, sm(0.05, 0.6, kd)); cam.far = kd > 0.5 ? 60 : 4000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.fog.density = mx(0.0042, 2.4, Math.pow(kd, 0.5)); scene.fog.color.copy(NIEBLA_FUERA).lerp(NIEBLA_DENTRO, sm(0.0, 0.7, kd));
  scene.background = kd > 0.5 ? FONDO_DENTRO : CIELO;
  { const fuera = !(kd > 0.9999 && t < TL.c1); for (const o of FUERA) o.visible = fuera; }   // dentro de la bomba no se ve nada de fuera
  BOM.materiales.hierro.envMapIntensity = mx(1, 0.45, kd); BOM.materiales.hierroOsc.envMapIntensity = mx(1, 0.35, kd);
  E.sol.intensity = SOL0 * mx(1, 0.12, kd); scene.environmentIntensity = mx(1, 0.55, kd);
  // la bomba, la mano, las personas
  animBomba(t);
  animBP(t); animBL(t); animCur(t); sombrasGente();
  mangueraAtaque(t);
  animMano(t);
  // los chorros: la purga (por la boca del costado) y la lanza (a la balconera)
  CHP.set(t, W.boca.clone().addScaledVector(W.nBoca, -0.03), W.nBoca, 3.3, TL.purga0, TL.purga1, 0.52, cam.position, { spray: 0.7 });
  { const a = LZ.localToWorld(LZ.userData.punta.clone()), d = V(0, 0, 1).applyQuaternion(LZ.quaternion), v0 = 15.5;
    const th = Math.max(0.2, (BLANCO.z + 0.35 - a.z) / (d.z * v0));
    CHL.set(t, a, d, v0, TL.chorro, null, cl(th, 0.2, 1.2), cam.position, { spray: 1.2 });
    const imp = a.clone().addScaledVector(d, v0 * th).add(V(0, -4.9 * th * th, 0));
    SPL.set(t, imp, V(0, 0.3, 1).normalize(), 2.2, TL.chorro + th, null, 0.35, cam.position, { spray: 3.5 }); SPL.mesh.visible = false;
    W.impacto = imp; W.tChorro = th; }
  // las luces azules, el fuego de dentro y el humo (baja cuando le llega el agua)
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); }); if (LUZAZUL) LUZAZUL.intensity = 8 * Math.max(f, f2 * 0.6) * (1 - kd);
  const apaga = 1 - 0.6 * sm(TL.chorro + 0.4, TL.chorro + 2.5, t);
  const fl = (0.55 + 0.25 * Math.sin(t * 9.1) + 0.15 * Math.sin(t * 23.7 + 1.3) + 0.08 * Math.sin(t * 41.3)) * apaga;
  CALLE.brillo.material.opacity = 0.32 * fl; CALLE.luzB.intensity = 6 * fl;
  HUMO.set(t, cam, mx(1, 0.55, sm(TL.chorro + 0.3, TL.chorro + 3.0, t)));
  colocarMovil(t);
  colocarVelo(t);
  if (PH.group.visible) pintarPantalla(t);
  cam.updateMatrixWorld(true);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84', BLUE2 = '#3D8BFF';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
const TY = 1470;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
// un bloque de renglones donde cada palabra aparece al oírla (la caja y el sitio de cada palabra no se mueven)
function bloque(t, a, renglones, o = {}) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  const L = renglones.map(rg => { g.font = `400 ${rg.px}px Bebas`; const sp = g.measureText(' ').width, ws = rg.w.map(([p]) => g.measureText(p).width); return { ...rg, sp, ws, W: ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1) }; });
  const Wm = Math.max(...L.map(l => l.W)), es = Wm > 940 ? 940 / Wm : 1;
  const lh = L.map(l => l.px * 1.12 * es), h = lh.reduce((p, q) => p + q, 0) + 30 * es, w = Wm * es + 76;
  const y = o.top !== undefined ? o.top + h / 2 : o.y;
  const t0 = Math.min(...renglones.flatMap(rg => rg.w.map(q => q[1])));
  const s = 0.9 + 0.1 * bk(pr(t, t0, 0.35)); g.translate(o.x ?? 540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  if (o.borde) { g.lineWidth = 5; g.strokeStyle = o.borde; g.stroke(); }
  let yy = -h / 2 + 15 * es;
  L.forEach((l, j) => {
    const px = l.px * es, base = yy + px * 0.92; let x = -l.W * es / 2;
    l.w.forEach(([p, tp], i) => {
      const k = pr(t, tp, 0.16), ww = l.ws[i] * es;
      if (k > 0) { g.save(); g.globalAlpha *= k; const kk = l.key && l.key.includes(p), col = kk ? l.kcol : l.col;
        txt(p, x, base + (1 - e2(k)) * 12, px, col, 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, base + px * 0.14, ww, 8); } g.restore(); }
      x += ww + l.sp * es;
    });
    yy += lh[j];
  });
  g.restore();
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function cruz(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, -13); g.lineTo(13, 13); g.moveTo(13, -13); g.lineTo(-13, 13); g.stroke(); g.restore(); }
function rotulo(a, world, dx, dy, w, h, dibuja, ymax = 1300) {
  if (a <= 0.01 || !world) return null;
  let p = world.isVector3 ? proj(world) : world; if (!p.ok) return null;
  const bx = cl(p.x + dx, w / 2 + 26, W2 - w / 2 - 26), by = cl(p.y + dy, 480 + h / 2, ymax - h / 2);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  if (p.y < 470 && by > p.y) { const s = (470 - p.y) / (by - p.y); p = { x: p.x + (bx - p.x) * s, y: 470 }; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); }
  else { g.beginPath(); g.arc(p.x, p.y, 22, 0, 7); g.stroke(); }
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 24, p.y + Math.sin(ang) * 24); g.lineTo(bx, by); g.stroke(); }
  g.translate(bx, by); dibuja(); g.restore(); return { x: bx, y: by };
}
function etiqueta(texto, col, px = 60) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 70, h = px * 1.42;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return w; }
function pastilla(x, y, texto, col, colT = '#0A0C10', px = 50) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56, h = px * 1.3; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = col; g.fill(); txt(texto, x, y + px * 0.36, px, colT, 400, 'center', 'Bebas'); }
// la etiqueta de una cara: la letra en su pastilla y el nombre
function cara(letra, nombre, col, k = 1) {
  g.save(); g.scale(mx(0.7, 1, bk(k)), mx(0.7, 1, bk(k)));
  g.font = '400 66px Bebas'; const tw = g.measureText(nombre).width, w = tw + 150, h = 98;
  rr(-w / 2, -h / 2, w, h, 26); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 52, 0, 32, 0, TAU); g.fillStyle = col; g.fill(); txt(letra, -w / 2 + 52, 20, 54, '#0A0C10', 400, 'center', 'Bebas');
  txt(nombre, -w / 2 + 100, 24, 66, '#FFFFFF', 400, 'left', 'Bebas');
  g.restore();
}
// la flecha «SENTIDO DE GIRO»: un arco alrededor del eje (en la bomba), antihorario, hasta delante del álabe 0
function flechaGiro(t, a) {
  if (a <= 0.01) return;
  // hacia dónde se mueve en pantalla la mitad del álabe 0 (el rodete gira en sentido antihorario)
  const th = TH(t) + MEDIO, r = 0.15, z = 0.06;
  const q0 = proj(P2W(r * Math.cos(th), r * Math.sin(th), z)), q1 = proj(P2W(r * Math.cos(th + 0.08), r * Math.sin(th + 0.08), z));
  if (!q0.ok || !q1.ok) return;
  let dx = q1.x - q0.x, dy = q1.y - q0.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const cx = 540, cy = 1590, Lh = 190 * cl(a * 1.4), px = -dy, py = dx, s = py < 0 ? 1 : -1;   // la panza del arco hacia arriba
  const P = []; for (let i = 0; i <= 24; i++) { const u = -1 + 2 * i / 24, b = 46 * (1 - u * u) * s; P.push([cx + dx * Lh * u + px * b, cy + dy * Lh * u + py * b]); }
  g.save(); g.globalAlpha = cl(a); g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = 26; g.strokeStyle = 'rgba(8,10,14,0.6)'; g.stroke();
  g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = 15; g.strokeStyle = BLUE2; g.stroke();
  const [ax, ay] = P[24], [bx, by] = P[21], an = Math.atan2(ay - by, ax - bx);
  g.save(); g.translate(ax, ay); g.rotate(an); g.beginPath(); g.moveTo(38, 0); g.lineTo(-12, -30); g.lineTo(-12, 30); g.closePath(); g.fillStyle = BLUE2; g.fill(); g.restore();
  g.translate(cx, cy + 205); etiqueta('↺ SENTIDO DE GIRO', BLUE2, 52);
  g.restore();
}
function placa(t) {
  const a = pr(t, TL.placa, 0.3); if (a <= 0) return;
  const s = mx(0.6, 1, bk(pr(t, TL.placa, 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, 566); g.scale(s, s);
  let px = 132; g.font = `400 ${px}px Bebas`; let tw = g.measureText('ÉLITE BOMBEROS').width;
  if (tw > 860) { px = Math.floor(px * 860 / tw); g.font = `400 ${px}px Bebas`; tw = g.measureText('ÉLITE BOMBEROS').width; }
  const pw = tw + 110, ph = px * 1.42;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  bloque(t, pr(t, T.temario - 0.15, 0.25), [
    { px: 54, col: '#FFFFFF', key: ['TEMARIO'], kcol: GOLD2, w: [['TEMARIO', T.temario - 0.1], ['PREPARADO', wt(7, 'preparado', 1, T.temario + 0.6) - 0.06], ['PARA', wt(7, 'para', 1, T.escape - 1.4) - 0.06], ['QUE', wt(7, 'que', 1, T.escape - 0.95) - 0.06]] },
    { px: 54, col: '#FFFFFF', key: ['NADA'], kcol: GOLD2, w: [['NO', wt(7, 'no', 1, T.escape - 0.72) - 0.06], ['SE', wt(7, 'se', 1, T.escape - 0.48) - 0.06], ['TE', wt(7, 'te', 1, T.escape - 0.24) - 0.06], ['ESCAPE', T.escape - 0.06], ['NADA', wt(7, 'nada', 1, T.escape + 0.64) - 0.06]] }], { y: 770 });
  const kp = pr(t, T.precio - 0.08, 0.3);
  if (kp > 0) { g.save(); g.globalAlpha = kp; const s2 = mx(0.7, 1, bk(pr(t, T.precio - 0.08, 0.45))); g.translate(540, 940); g.scale(s2, s2); pastilla(0, 0, '75 €', '#FFFFFF', '#0A0C10', 76); g.restore(); }
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    const th = TH(t);
    // 1 · el gancho
    { const a = win(t, T.dentro - 0.12, T.alabe - 0.25); if (a > 0.01) { g.save(); g.globalAlpha = a; const s = mx(0.7, 1, bk(pr(t, T.dentro - 0.12, 0.4))); g.translate(540, 1480); g.scale(s, s); etiqueta('💧 DENTRO DE LA BOMBA', CYAN2, 78); g.restore(); } }
    // 2 · este álabe: sus dos caras, el sentido de giro; comenta
    bloque(t, win(t, T.alabe - 0.12, T.comenta - 0.12), [
      { px: 92, col: '#FFFFFF', key: ['ÁLABE'], kcol: GOLD2, w: [['ESTE', wt(2, 'este', 1, T.alabe - 0.35) - 0.06], ['ÁLABE', T.alabe - 0.06]] },
      { px: 70, col: '#FFFFFF', w: [['TE', wt(2, 'te', 1, T.impulsar - 0.6) - 0.06], ['VA', wt(2, 'va', 1, T.impulsar - 0.4) - 0.06], ['A', wt(2, 'a', 1, T.impulsar - 0.2) - 0.06], ['IMPULSAR', T.impulsar - 0.06]] }], { top: 472 });
    const kA = pr(t, T.concavo - 0.1, 0.3), kB = pr(t, T.convexo2 - 0.1, 0.3), fin2 = 1 - sm(TL.b1 + 0.1, TL.b1 + 0.45, t);
    rotulo(kA * fin2, P2W(...caraAlabe(0, 0.45, -1, 0.9, th).toArray()), 230, 260, 470, 110, () => cara('A', 'CÓNCAVO', CYAN2, kA), 1420);
    rotulo(kB * fin2, P2W(...caraAlabe(0, 0.55, 1, 0.9, th).toArray()), -230, 420, 470, 110, () => cara('B', 'CONVEXO', GOLD2, kB), 1560);
    flechaGiro(t, win(t, T.alabe + 0.25, TL.b1 + 0.3));
    bloque(t, win(t, T.comenta - 0.1, TL.c1 + 0.2), [
      { px: 100, col: '#FFFFFF', key: ['A', 'B'], kcol: GOLD2, w: [['💬', T.comenta - 0.1], ['COMENTA', T.comenta - 0.08], ['A', T.letraA - 0.06], ['O', wt(2, 'o', 2, T.letraB - 0.2) - 0.06], ['B', T.letraB - 0.06]] },
      { px: 66, col: '#FFFFFF', key: ['A', 'B'], kcol: GOLD2, w: [['A', T.letraA], ['·', T.letraA], ['CÓNCAVO', T.letraA], ['   ', T.letraA], ['B', T.letraB], ['·', T.letraB], ['CONVEXO', T.letraB]] },
      { px: 54, col: '#C9CED6', w: [['LA', wt(2, 'la', 1, T.respuesta - 0.15) - 0.06], ['RESPUESTA,', T.respuesta - 0.06], ['AL', wt(2, 'al', 1, T.final - 0.15) - 0.06], ['FINAL', T.final - 0.06]] }], { top: 472 });
    // 3 · la regla
    bloque(t, win(t, T.regla - 0.1, T.palma - 0.2), [
      { px: 78, col: '#FFFFFF', key: ['MNEMOTÉCNICA:'], kcol: GOLD2, w: [['REGLA', T.regla - 0.06], ['MNEMOTÉCNICA:', T.mnemotecnica - 0.06]] },
      { px: 86, col: '#FFFFFF', key: ['BESO'], kcol: '#FF5A7A', w: [['UN', wt(3, 'un', 1, T.beso3 - 0.2) - 0.06], ['BESO', T.beso3 - 0.06], ['EN', wt(3, 'en', 2, T.mano - 0.4) - 0.06], ['LA', wt(3, 'la', 1, T.mano - 0.2) - 0.06], ['MANO', T.mano - 0.06]] }], { top: 472 });
    // 4 · la palma
    if (MANO.G.visible) {
      MANO.G.updateMatrixWorld(true);
      const kp = win(t, T.palma - 0.1, TL.dorso0 + 0.15);
      const pp = MANO.sup(0.3, 0.0, -1).p.applyMatrix4(MANO.G.matrixWorld);
      rotulo(kp, pp, -40, -420, 640, 200, () => {
        rr(-320, -100, 640, 200, 26); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = CYAN2; g.stroke();
        txt('PALMA = CÓNCAVA', 0, -18, 76, '#FFFFFF', 400, 'center', 'Bebas');
        const k2 = pr(t, wt(4, 'no', 1, T.sentido - 0.55) - 0.06, 0.2);
        if (k2 > 0) { g.save(); g.globalAlpha *= k2; cruz(-232, 58, 1.2, RED2); txt('NO TIENE SENTIDO', 22, 78, 60, RED2, 400, 'center', 'Bebas'); g.restore(); }
      }, 1250);
      // 5 · el dorso, con el beso
      const kd = win(t, T.conbeso - 0.05, TL.morf0 + 0.25);
      const pd = MANO.sup(0.3, 0.02, 1).p.applyMatrix4(MANO.G.matrixWorld);
      rotulo(kd, pd, 30, -430, 700, 120, () => {
        rr(-350, -60, 700, 120, 26); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
        txt('CON BESO 💋', -110, 26, 70, '#FFFFFF', 400, 'center', 'Bebas');
        const k2 = pr(t, T.convexo5 - 0.08, 0.2);
        if (k2 > 0) { g.save(); g.globalAlpha *= k2; txt('= CONVEXO', 165, 26, 70, GOLD2, 400, 'center', 'Bebas'); check(318, 2, 1.2, GREEN2); g.restore(); }
      }, 1250);
    }
    bloque(t, win(t, T.alabes5 - 0.15, TL.ph0 - 0.1), [
      { px: 70, col: '#FFFFFF', key: ['AGUA'], kcol: CYAN2, w: [['LOS', wt(5, 'los', 1, T.alabes5 - 0.2) - 0.06], ['ÁLABES', T.alabes5 - 0.06], ['IMPULSAN', T.impulsan - 0.06], ['EL', wt(5, 'el', 1, T.agua5 - 0.2) - 0.06], ['AGUA', T.agua5 - 0.06]] },
      { px: 78, col: '#FFFFFF', key: ['CONVEXO'], kcol: GOLD2, w: [['CON', wt(5, 'con', 2, T.convexo5b - 0.75) - 0.06], ['EL', wt(5, 'el', 2, T.convexo5b - 0.55) - 0.06], ['LADO', wt(5, 'lado', 1, T.convexo5b - 0.35) - 0.06], ['CONVEXO', T.convexo5b - 0.06]] }], { top: 472 });
    // la respuesta, sobre la bomba
    { const a = win(t, T.convexo5b - 0.1, TL.ph0 - 0.1);
      bloque(t, a, [{ px: 110, col: '#FFFFFF', key: ['B', 'CONVEXO'], kcol: GREEN2, w: [['B', T.convexo5b - 0.08], ['·', T.convexo5b - 0.08], ['CONVEXO', T.convexo5b - 0.04], ['✓', T.convexo5b + 0.1]] }], { y: TY + 40, borde: GREEN2 }); }
    { const q = proj(P2W(...caraAlabe(1, 0.6, 1, 0.8, th).toArray())), dentro = q.ok && q.x > 40 && q.x < W2 - 40 && q.y > 480 && q.y < H2 - 80;
      if (dentro) rotulo(win(t, TL.glow + 0.1, TL.llena + 0.6), q, 200, 260, 330, 90, () => { pastilla(0, 0, 'EMPUJA EL AGUA', GOLD2, '#0A0C10', 54); }, 1300); }
    // 7 · la venta
    placa(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones: la cámara a ≥ 2,5 m de las personas (fuera de la bomba)
function distancias(paso = 0.05) {
  const L = [['BP', BP], ['BL', BL], ...CUR.map((c, i) => ['C' + i, c])], out = {};
  for (let t = TL.c1 + 0.3; t <= T.end; t += paso) {
    update(t);
    for (const [n, P] of L) {
      const p = P.G.position, c = cam.position, y = cl(c.y, p.y, p.y + P.info.H), d = Math.hypot(c.x - p.x, c.y - y, c.z - p.z);
      if (!out[n] || d < out[n].d) out[n] = { d: +d.toFixed(2), t: +t.toFixed(2) };
    }
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { get E() { return E; }, scene, cam, THREE, renderer, update, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, proj, distancias,
  P2W, A2W, TH: t => TH(t), get W() { return W; }, get BOM() { return BOM; }, get MANO() { return MANO; }, get B() { return { BP, BL }; }, get CUR() { return CUR; } };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    try { LIN = await (await fetch('../tiempos.json')).json(); } catch (e) { LIN = null; }
    await build();
    await R.listo();
    setupTimes();
    { const propios = new Set([AB, cam, MANO.G, CHP.mesh, CHP.gotas, CHL.mesh, CHL.gotas, SPL.mesh, SPL.gotas]);
      FUERA = scene.children.filter(o => { if (propios.has(o) || o.isLight) return false; let luz = false; o.traverse(c => { if (c.isLight) luz = true; }); return !luz; }); }
    update(TL.c1 + 2);                  // compila con todo a la vista (así no hay tirón al salir de la bomba)
    renderer.compile(scene, cam);
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'alabes: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
