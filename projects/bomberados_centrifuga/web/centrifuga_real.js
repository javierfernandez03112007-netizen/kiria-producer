// «¡NI UNA GOTA!» — LA BOMBA CENTRÍFUGA (Adrián, ficha «DOMINGO 27» en Notion, vídeo 1), con el molde de los dos virales: planos
// abiertos de dron, fuego y agua grandes, una sola escena que se transforma, sin cortes. Módulos (contrato en PLAN_ESCENA.md):
//   mundo.js (río, ribera, camión con el hueco de la bomba, casa en llamas) · camara.js (la toma) · bombas.js (el circuito del agua) ·
//   chorro.js (chorro, goteo, vapor) · folios.js (la venta) · rotulos.js (textos). Aquí: tiempos, personas, estados y montaje.
// Atardecer. Cámara a ≥ 2,5 m de las personas. Sin desenfoque, estelas ni brillos. TODO es función pura de t.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { vestir } from '../../../bomberados/plantillas/realismo/traje.js';
import { makeLanza } from '../../bomberados_diametros/web/equipo.js';
import { vivo, mezcla, local } from '../../bomberados_diametros/web/mov.js';
import { makeMundo, Manguera, hT, CASA, YRIO } from './mundo.js';
import { keysCamara } from './camara.js';
import { makeBombas } from './bombas.js';
import { makeChorro } from './chorro.js';
import { makeFolios } from './folios.js';
import { makeRotulos } from './rotulos.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TAU = Math.PI * 2;
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;

const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
const SS = window.SS || 1;                                    // supermuestreo: el 3D se pinta a SS× y el navegador lo reduce (bordes, rejas, hojas y bandas limpias)
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 }); renderer.toneMapping = THREE.ACESFilmicToneMapping;       // curva de película: más foto y menos «plástico»
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.05, 420); scene.add(cam);

// ------------------------------------------------------------------ sitios
const CB = V(-0.22, 1.86, -0.45), CEB = V(0.86, 1.25, -0.4), TEM = V(3.0, 2.85, 7.2);
const LANZ = V(4.15, 0, -3.6), AYU = V(4.85, 0, -2.35), OPE = V(-1.92, 0, 0.42);
const DES = V(CASA.O.x + 1.0, CASA.O.y + 4.55 * CASA.S, CASA.O.z);             // donde cae el chorro: las ventanas de arriba
let M, B, CH, FO, ROT, OP, B1, B2, LZ, MAN, T = {}, KEYS = [], LIN = null; const TB = {}, W = {};

// ------------------------------------------------------------------ montaje
async function build() {
  await R.cargarCuerpos();
  M = await makeMundo(R, { scene, renderer });
  B = makeBombas(THREE, R); scene.add(B.G);
  // las abrazaderas del tubo del techo, como aros (de frente, los discos macizos parecían focos)
  { const ab = new THREE.MeshStandardMaterial({ color: 0x555c64, metalness: 0.7, roughness: 0.45, side: THREE.DoubleSide }); B.G.traverse(o => { const q = o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters; if (q && q.height === 0.03 && q.radialSegments === 36 && !q.openEnded) { o.geometry = new THREE.CylinderGeometry(q.radiusTop, q.radiusTop, 0.06, 36, 1, true); o.material = ab; } }); }
  OP = R.bombero({ era: false, traje: 'arena', cuerpo: 'hombre', casco: 0xd8231b, visera: false, piel: 0xc08a6c, barba: 0.35 });
  B1 = R.bombero({ era: false, traje: 'arena', cuerpo: 'hombre_alto', casco: 0xf2c21a, visera: false, piel: 0xb98068 });
  B2 = R.bombero({ era: false, traje: 'arena', cuerpo: 'hombre', casco: 0xf2c21a, visera: false, piel: 0xa9705a });
  vestir(OP, { casco: 0xc4201a, semilla: 1, suciedad: 0.6 }); vestir(B1, { casco: 0xf2c21a, era: true, semilla: 2, suciedad: 0.95, aprieta: [[V(-0.13, 0.94, 0.24), V(-0.27, 0.88, 0.07), 0.074], [V(-0.27, 0.88, 0.07), V(-0.36, 0.74, -0.2), 0.074]] });
  vestir(B2, { casco: 0xf2c21a, era: true, semilla: 3, suciedad: 0.85 });
  OP.G.position.copy(OPE); OP.G.rotation.y = Math.PI * 0.5; B1.G.position.copy(LANZ); B2.G.position.copy(AYU);
  const yaw = (p, q) => Math.atan2(q.x - p.x, q.z - p.z); B1.G.rotation.y = yaw(LANZ, DES); B2.G.rotation.y = yaw(AYU, DES);
  scene.add(OP.G, B1.G, B2.G);
  LZ = makeLanza(1.25); scene.add(LZ);
  const mm = new THREE.MeshStandardMaterial({ color: 0xe8d9a4, roughness: 0.85, normalMap: R.pbr('tela_traje').normalMap }); MAN = new Manguera(mm, 70, { gordo: 1.55 }); scene.add(MAN.mesh);
  CH = makeChorro(THREE, { origen: V(3.9, 1.25, -4.5), destino: DES.clone() }); scene.add(CH.G);
  FO = makeFolios(THREE); FO.G.position.copy(TEM); scene.add(FO.G);
}

// ------------------------------------------------------------------ tiempos (todo colgado de las cues)
const nrm = w => w.toLowerCase().normalize('NFC').replace(/[^0-9a-záéíóúñü]/g, '');
function wt(l, w, k = 1, def = 0) { if (!LIN || !LIN[l - 1]) return def; let c = 0; for (const x of LIN[l - 1].words) if (nrm(x.w) === nrm(w) && ++c === k) return x.start - 0.03; return def; }
const HZ = 240;
function tabla(om) { const n = Math.ceil((T.end + 1) * HZ), A = new Float64Array(n + 1); for (let i = 1; i <= n; i++) A[i] = A[i - 1] + om((i - 0.5) / HZ) / HZ; return t => { const x = cl(t * HZ, 0, n - 1), i = Math.floor(x); return A[i] + (A[i + 1] - A[i]) * (x - i); }; }
function setupTimes() {
  T = { ...CUE, end: END };
  TB.agua = T.ahora + 0.15; TB.corta = T.tu - 0.12;                               // el agua entra en la grande · se corta la lanza
  const para = t => 1 - sm(TB.corta, TB.corta + 1.4, t);
  TB.giro = tabla(t => (3.2 * sm(T.ahora, T.centro + 0.4, t) + 9.5 * sm(T.giro - 0.05, T.fuera + 0.5, t) - 3.5 * sm(T.sale, T.tangencial, t)) * para(t));
  TB.ceb = tabla(t => 9.5 * sm(T.otra - 0.1, T.otra + 0.35, t) * (1 - sm(T.centro + 0.1, T.axial + 0.3, t)));
  KEYS = keysCamara(T, { V, CB, CEB, TEM, LAN: V(3.9, 1.25, -4.5), CAS: CASA.O });
  ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, wt, P });
}
const kFuego = t => cl(1 - 0.66 * e3(pr(t, T.presion + 0.15, 1.5)) + 0.66 * e3(pr(t, TB.corta + 0.08, 0.95)));
const kChorro = t => e3(pr(t, T.caudal + 0.05, 0.42)) * (1 - e3(pr(t, TB.corta, 0.6)));
function estado(t) {
  const seca = sm(TB.corta, TB.corta + 1.1, t), S = {};
  S.abre = e3(pr(t, T.siempre - 0.05, Math.max(0.5, T.examen - T.siempre + 0.25)));
  S.ceb = sm(T.otra - 0.05, T.otra + 0.3, t) * (1 - sm(T.centro + 0.2, T.axial + 0.2, t)); S.giroCeb = TB.ceb(t);
  S.sube = sm(T.cebarla - 0.05, T.volumetrica + 0.1, t) * (1 - seca); S.nivel = sm(T.volumetrica - 0.15, TB.agua + 0.1, t) * (1 - seca);
  S.giro = TB.giro(t); S.flujo = sm(TB.agua, TB.agua + 0.75, t) * (1 - seca); S.techo = sm(TB.agua + 0.3, T.giro + 0.4, t) * (1 - seca);
  const vn = (a, b) => sm(a, a + 0.28, t) * (1 - sm(b - 0.25, b, t));
  S.axial = vn(T.centro - 0.12, T.giro + 0.05); S.centri = vn(T.giro + 0.12, T.sale + 0.1); S.tang = vn(T.tangencial - 0.35, T.difusor + 0.05) ;
  S.dif = e3(pr(t, T.difusor - 0.1, 0.95)); S.radial = vn(T.salir - 0.05, T.caudal + 0.1);
  return S;
}

// ------------------------------------------------------------------ personas
const esc = (P, v) => v.clone().multiplyScalar(P.info.H / 1.79);
function colocaLanza(lz, a, b) { const d = b.clone().sub(a).normalize(); lz.position.copy(a).lerp(b, 0.5); lz.quaternion.setFromUnitVectors(V(0, 0, 1), d); lz.updateMatrixWorld(true); }
const punta = () => LZ.localToWorld(LZ.userData.punta.clone()), cola = () => LZ.localToWorld(LZ.userData.cola.clone());
const kApunta = t => sm(T.caudal - 0.95, T.caudal - 0.12, t) * (1 - sm(TB.corta + 0.65, TB.corta + 1.5, t));   // 1: los dos, con el agua, hacia la casa
const gira = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k;
const enCuerpo = (P, x, y, z) => P.mesh.localToWorld(esc(P, V(x, y, z)));
// hacia dónde mira cada uno: [[t, punto del mundo], …]; la cabeza gira en 0,5 s y, si queda detrás, no salta de lado. Devuelve [giro, inclinación]
const miraA = (P, t, L) => {
  const an = p => { const d = P.mesh.worldToLocal(p.clone()).sub(V(0, P.info.H * 0.92, 0)), a = Math.atan2(d.x, d.z), q = Math.abs(a); return [q < Math.PI / 2 ? cl(a, -1.05, 1.05) : Math.sign(a) * 1.05 * Math.sin(q), cl(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.42, 0.5)]; };
  P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true); let r = an(L[0][1]);
  for (const [t0, p] of L.slice(1)) { const k = sm(t0, t0 + 0.5, t); if (k <= 0) break; const b = an(p); r = [mx(r[0], b[0], k), mx(r[1], b[1], k)]; } return r;
};
// al girarse, un pie y luego el otro se levantan (no resbalan por el suelo)
const pisa = (P, k) => { for (const [s, a] of [['R', 0.02], ['L', 0.46]]) { const q = cl((k - a) / 0.5), h = Math.sin(q * Math.PI); if (h > 0.01) { P.girar(`upperleg01.${s}`, -0.34 * h, 0, 0); P.girar(`lowerleg01.${s}`, 0.62 * h, 0, 0); P.girar(`foot.${s}`, -0.16 * h, 0, 0); } } };
const abre = (P, l) => { for (const s of l) { const g = s === 'L' ? 1 : -1; P.girar(`upperarm01.${s}`, -0.05, 0, 0.13 * g); } };                 // los brazos caídos, por fuera del faldón
const respira = (P, t, sem, am = 1) => { const r = Math.sin(t * TAU / 2.9 + sem); P.girar('spine02', 0.012 * r * am, 0, 0); P.girar('clavicle.L', 0, 0, 0.018 * r * am); P.girar('clavicle.R', 0, 0, -0.018 * r * am); };
function animB1(t) {                                              // en punta: seca, mira la lanza que gotea, el fuego y el camión; con agua, aguanta el retroceso
  const kw = kApunta(t), kc = kChorro(t), P = B1, w = (0.006 * Math.sin(t * 23) + 0.004 * Math.sin(t * 31 + 1)) * kc, tg = T.caudal + 0.05;
  const gol = t > tg ? Math.exp(-(t - tg) * 3.2) * Math.sin(Math.min(1, (t - tg) / 0.16) * Math.PI / 2) * (1 - sm(TB.corta, TB.corta + 0.3, t)) : 0;     // el golpe al llegar el agua: lo echa atrás y se recoloca
  P.G.position.copy(LANZ); P.G.rotation.y = gira(-2.0 + 0.07 * Math.sin(t * 0.6), Math.atan2(DES.x - LANZ.x, DES.z - LANZ.z), kw);
  const LZ0 = V(LANZ.x - 0.7, 0.75, LANZ.z - 0.2), CAM = V(0.6, 1.9, -1.2), mir = miraA(P, t, [[-9, LZ0], [0.95, CAM], [2.2, LZ0], [3.9, CASA.O.clone().setY(4)], [5.6, CAM], [T.examen + 0.6, LZ0], [T.general, CAM], [T.ahora + 0.5, CASA.O.clone().setY(4)], [T.axial, CAM], [TB.corta + 0.75, LZ0], [T.cebas - 0.1, CAM], [T.cuantas, LZ0], [T.cuantas + 2.4, CAM]]);
  mezcla(P, () => { vivo(P, t, { pose: 'depie', sem: 1.3, cabeza: [cl(mir[0] + 0.26, -1.05, 1.05), mir[1] - 0.1] }); P.girar('spine05', 0.13, -0.28, 0); }, () => { P.posar('lanza', { hacia: V(0, 0.12, 1), cabeza: [0, -0.05] }); P.girar('spine05', -0.16 * gol + 0.05 * kc + 0.012 * Math.sin(t * 2.3), 0.02 * Math.sin(t * 1.7), 0); P.girar('head', 0.1 * gol, 0.05 * Math.sin(t * 0.9), 0); }, kw);
  respira(P, t, 1.3, 1 + 0.6 * kc); if (kw > 0.001 && kw < 0.999) pisa(P, kw);
  const A = esc(P, V(-0.08, mx(1.0, 1.04, kw) + 0.006 * Math.sin(t * TAU / 2.9 + 1), 0.3 - 0.075 * gol)), dl = CH.dir.clone().applyQuaternion(P.G.quaternion.clone().invert());
  dl.lerp(V(-0.05, -0.16 + 0.07 * Math.sin(t * 1.1), 1).normalize(), 1 - kw).normalize();
  const BB = A.clone().addScaledVector(dl, 0.46); BB.y += w; BB.x += 0.6 * w;
  P.ik('R', A.clone().lerp(BB, mx(0.06, 0.2, kw)).add(V(-0.01, -0.05, 0))); P.puño('R', 0.8); P.ik('L', A.clone().lerp(BB, mx(0.32, 0.55, kw)).add(V(0.035, -0.02, 0))); P.puño('L', 0.75);
  P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true); colocaLanza(LZ, P.mesh.localToWorld(A.clone()), P.mesh.localToWorld(BB.clone()));
}
function animB2(t) {                                              // detrás: pide agua hacia el camión a ratos y mira al compañero; con agua, sujeta la manguera
  const P = B2, kw = kApunta(t), ph = (t + 0.6) % 4.8, pide = sm(0, 0.42, ph) * (1 - sm(3.05, 3.55, ph)), al = 0.5 + 0.5 * Math.sin(ph * TAU * 1.05 - 1.2);
  P.G.position.copy(AYU); P.G.rotation.y = gira(Math.atan2(0.2 - AYU.x, 0.6 - AYU.z) + 0.06 * Math.sin(t * 0.53 + 1), Math.atan2(DES.x - AYU.x, DES.z - AYU.z), kw);
  const CAM = V(-0.6, 1.75, 0.4), CO = V(LANZ.x, 1.35, LANZ.z), L = [[-9, CAM]]; for (let c = 0; c < 9; c++) { L.push([c * 4.8 + 2.75, CO], [c * 4.8 + 3.95, CAM]); }
  const mir = miraA(P, t, L.filter(q => q[0] < T.caudal - 1 || q[0] > TB.corta));
  mezcla(P, () => { vivo(P, t, { pose: 'depie', sem: 2.2, cabeza: mir }); abre(P, 'LR'); P.girar('spine03', 0, 0.1 * pide, -0.05 * pide); P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
    const h0 = P.mesh.worldToLocal(P.mundo('wrist.R')).add(V(-0.05, 0.02, 0.03)); P.ik('R', h0.lerp(esc(P, V(mx(-0.4, -0.3, al), mx(1.66, 1.95, al), 0.26)), pide)); P.puño('R', 0.4 - 0.25 * pide); },
  () => { P.posar('sujetar', { manos: V(-0.05, 0.93, 0.38), cabeza: [0.12 * Math.sin(t * 0.8), -0.06] }); P.girar('spine05', 0.09 + 0.012 * Math.sin(t * 2.1), 0, 0); }, kw);
  respira(P, t, 2.2, 1.2); if (kw > 0.001 && kw < 0.999) pisa(P, kw);
  P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true);
}
function animOP(t) {                                              // el de la bomba: del río a la lanza seca, baja la palanca del cebado y se queda pendiente de la bomba y de los compañeros
  const P = OP, u = e3(pr(t, T.otra - 0.15, 0.55)), k = sm(T.otra - 1.0, T.otra - 0.45, t) * (1 - sm(T.axial, T.axial + 0.7, t)); M.palanca(u);
  P.G.position.copy(OPE); P.G.rotation.y = mx(0.75, 1.25, sm(T.auto - 0.4, T.auto + 0.5, t));
  const RIO = V(1.6, 0.2, 6.5), GEN = V(LANZ.x, 1.5, LANZ.z), PAL = M.pomo().clone(), BOM = V(0.2, 1.1, 0.3), mir = miraA(P, t, [[-9, GEN], [T.rio - 0.15, RIO], [T.gota - 0.3, GEN], [T.auto - 0.1, BOM], [T.examen, RIO], [T.otra - 0.8, PAL], [T.general, BOM], [T.ahora, PAL], [T.centro, BOM], [T.caudal - 0.2, GEN], [T.seca - 0.2, BOM], [T.cebas - 0.2, PAL], [T.comenta + 0.3, GEN], [T.cuantas + 1.6, BOM], [T.mandaselo - 0.3, GEN]]);
  vivo(P, t, { pose: 'depie', sem: 0.7, cabeza: mir }); abre(P, 'LR'); respira(P, t, 0.7);
  P.girar('spine03', 0.1 * k * sm(T.otra - 0.2, T.otra + 0.3, t) * (1 - sm(T.cebarla, T.general, t)), 0.06 * k, 0);          // carga el cuerpo al bajar la palanca
  if (k > 0.001) { P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true); const h0 = P.mesh.worldToLocal(P.mundo('wrist.L')), po = local(P, M.pomo()), h1 = po.clone().addScaledVector(po.clone().sub(P.mesh.worldToLocal(P.mundo('upperarm01.L'))).normalize(), -0.085).add(V(0, 0.028, 0)); P.ik('L', h0.lerp(h1, k)); P.puño('L', 0.2 + 0.6 * k); }
}
function animManguera(t) {                                        // del tubo del techo, por el costado de la cabina, al suelo y a la lanza (por el costado derecho de cada uno)
  const kg = kApunta(t), kw = sm(T.caudal - 0.75, T.caudal + 0.05, t) * (1 - sm(TB.corta + 0.1, TB.corta + 1.2, t)), z0 = -8.6, G0 = 0.05, b = (...a) => enCuerpo(...a), sue = v => v.setY(G0);
  const ini = [cola(), b(B1, -0.13, 0.94, 0.24), b(B1, -0.27, 0.88, 0.07), b(B1, -0.36, 0.74, -0.2)];
  const sec = [b(B1, -0.36, 0.34, -0.55), sue(b(B1, -0.3, 0, -0.98)), V(5.72, G0, -2.8), V(5.85, G0, -1.8)], moj = [b(B2, -0.03, 0.93, 0.42), b(B2, -0.3, 0.8, 0.0), b(B2, -0.36, 0.32, -0.5), sue(b(B2, -0.32, 0, -0.95))];
  MAN.set([...ini, ...sec.map((v, i) => v.lerp(moj[i], kg)), V(4.95, G0, -0.9), V(3.65, G0, -1.05), V(2.7, G0, -2.5), V(2.35, G0, -4.6), V(2.5, G0, -6.4), V(2.1, G0, -7.8), V(1.66, 0.26, z0 + 0.1), V(1.52, 1.1, z0 + 0.03), V(1.5, 2.4, z0 + 0.02), V(1.34, 3.16, z0), V(0.98, 3.34, z0 - 0.02), V(0.6, 3.25, z0)],
    (s, L) => Math.max(kw, sm(0.35, 0.05, Math.min(s, L - s))));
}

// ------------------------------------------------------------------ anclas para los rótulos
function P(n) {
  if (n === 'lanza') return punta(); if (n === 'chorro') return CH.punto(0.55); if (n === 'fuego') return CASA.O.clone().add(V(0.5, 7.5, 0)); if (n === 'camion') return V(0, 3.1, -3);
  if (n === 'letrero') return V(0, 2.9, 0.12); if (n === 'dintel') return V(0, 2.78, 0.1); if (n === 'temario') return TEM.clone(); if (n === 'rio') return V(1.15, YRIO, 5.6);
  return B.ancla(n);
}

// ------------------------------------------------------------------ la cámara
function hermite(t, get) {
  const K = KEYS, n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], h = K[i + 1][0] - t0, u = cl((t - t0) / h), u2 = u * u, u3 = u2 * u;
  const sl = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return get(K[b]).clone().sub(get(K[a])).multiplyScalar(1 / (K[b][0] - K[a][0])); };
  return get(K[i]).clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(sl(i), h * (u3 - 2 * u2 + u)).addScaledVector(get(K[i + 1]), -2 * u3 + 3 * u2).addScaledVector(sl(i + 1), h * (u3 - u2));
}
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (Q, foco, despl, fov) => { const D = foco.clone().sub(Q), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize(); return lookAt(Q, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
function camVec(t) { const s = hermite(t, k => V(k[3], k[4], 0)); return apunta(hermite(t, k => k[1]), hermite(t, k => k[2]), s.x, s.y); }

// ------------------------------------------------------------------ un fotograma
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, W })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  M.persiana(e3(pr(t, T.auto - 0.75, 1.05)));
  B.update(t, estado(t));
  animB1(t); CH.mover && CH.mover(punta(), DES); animB2(t); animOP(t); animManguera(t);
  M.set(t, cam, { k: kFuego });
  const kc = kChorro(t);
  CH.update(t, cam, { k: kc, gotas: (1 - sm(T.caudal - 0.3, T.caudal, t)) + sm(TB.corta + 0.5, TB.corta + 0.9, t), vapor: sm(T.caudal + 0.45, T.caudal + 1.1, t) * (1 - sm(TB.corta + 0.05, TB.corta + 0.85, t)) });
  const caos = sm(T.cuantas - 0.35, T.cuantas + 0.75, t); FO.G.visible = caos > 0.001;
  // la cámara retrocede cruzando el sitio del temario: mientras, los folios van 3,8 m por delante de ella (nunca pegados al objetivo) y luego se posan en su sitio
  if (FO.G.visible) { const u = sm(T.cuantas + 0.75, T.organizando + 0.5, t); cam.getWorldDirection(FO.G.position).multiplyScalar(3.8).add(cam.position).lerp(TEM, u); }
  if (FO.G.visible) FO.update(t, { caos, orden: pr(t, T.ya - 0.05, Math.max(0.8, T.hecho - T.ya + 0.35)), cierre: sm(T.hecho + 0.1, T.hecho + 0.98, t) });
}
function render3D(t) {
  update(t); renderer.shadowMap.autoUpdate = true;
  const refl = M.reflejar(cam); renderer.shadowMap.autoUpdate = !refl;             // las sombras no dependen de la cámara: una vez por fotograma
  renderer.render(scene, cam); renderer.shadowMap.autoUpdate = true;
}
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
let RH;                                                                                    // RH.registro = []: las cajas de los rótulos, para comprobar zonas sin pintar
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS) ROT.dibujar(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones (sin pintar): distancia a las personas, suelo, agua y camión
function comprueba(paso = 0.05) {
  const out = { OP: [9, 0], B1: [9, 0], B2: [9, 0], suelo: [9, 0], camion: [9, 0], vmin: [99, 0], vmax: [0, 0], giro: [0, 0] }; let a = null, da = null;
  const min = (k, d, t) => { if (d < out[k][0]) out[k] = [+d.toFixed(2), +t.toFixed(2)]; };
  for (let t = 0; t <= T.end; t += paso) {
    const v = camVec(t), c = V(v[0], v[1], v[2]), d = V(v[3], v[4], v[5]).sub(c).normalize();
    for (const [k, p] of [['OP', OPE], ['B1', LANZ], ['B2', AYU]]) min(k, Math.hypot(c.x - p.x, c.y - cl(c.y, 0, 1.85), c.z - p.z), t);
    min('suelo', c.y - Math.max(hT(c.x, c.z), c.z > 3.7 ? YRIO : -9), t);
    min('camion', Math.hypot(Math.max(0, Math.abs(c.x) - 1.25), Math.max(0, c.y - 3.25), Math.max(0, c.z - 0.3, -8.6 - c.z)), t);
    if (a) { const s = c.distanceTo(a) / paso, w = Math.acos(cl(d.dot(da), -1, 1)) / paso * 180 / Math.PI; min('vmin', s, t); if (s > out.vmax[0]) out.vmax = [+s.toFixed(2), +t.toFixed(2)]; if (w > out.giro[0]) out.giro = [+w.toFixed(1), +t.toFixed(2)]; }
    a = c; da = d;
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, renderer, update, overlay, camVec, lookAt, apunta, V, estado, proj, comprueba, P, distancias: comprueba, get T() { return T; }, KEYS: () => KEYS, get M() { return M; }, get B() { return B; }, get CH() { return CH; }, get FO() { return FO; }, gente: () => ({ OP, B1, B2 }) };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    try { LIN = await (await fetch('../tiempos.json')).json(); } catch (e) { LIN = null; }
    await build(); await R.listo(); setupTimes();
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'centrifuga: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
