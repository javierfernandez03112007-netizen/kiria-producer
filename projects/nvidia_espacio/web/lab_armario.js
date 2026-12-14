// «IA en el espacio»: LABORATORIO DEL ARMARIO (armario.js). Planos de prueba (t = número de plano):
//   0  frase 1, fotograma 0: el armario flota de noche junto al borde de la Tierra, el Sol aún escondido detrás; puertas abiertas, chips
//      apagados (solo las luces de reposo); cámara a 7 m, 22° por encima (como el director)
//   1  igual, con los 72 chips encendidos y el Sol recién asomado por el borde detrás del armario (luz dorada rasante)
//   2  de cerca, en tres cuartos, dentro de las bandejas con 40 chips encendidos (la mitad)
//   3  pliegue 0,5 (el mecanismo a medias), al Sol de lado
//   4  pliegue 1 y fantasma 1: la caja de espacio terminada, al Sol, con la Tierra debajo
//   5–7 pliegue 0,25 / 0,75 / 0,9 (como el 3);  8 por detrás (cables y lomo) al amanecer;  9 de cerca con el Sol de frente;
//   10 la cámara entre dos bandejas;  11 la caja (pliegue 1) a contraluz del amanecer;  12 contador a medias (contados 30)
//   13 el final de tramo8.js (≈ 41,5 s): la caja a ≈ 10 m, casi a ras, sobre el borde de la Tierra, Sol escondido, relleno 1,4
//   100 + 10·t: el plano del director (tramo1.js) en el segundo t (mismo mundo, Sol, giro, estado, claves de cámara y relleno; sin
//      desenfoque de movimiento): 100 = fotograma 0, 110 = 1 s, 129 = 2,9 s (asoma el Sol), 146 = 4,6 s (entre las bandejas), …
//   PAGE=projects/nvidia_espacio/web/lab_armario.html PR=0.5 FPS=1 node projects/nvidia_espacio/web/capture.mjs <carpeta> 0,1,2,3,4
//   LABINIT='window.LAB={estado:{pliegue:0.4},cam:[x,y,z],mira:[x,y,z],fov:30,yaw:-0.5,exp:1.2,relleno:1.4}' cambia cualquier plano.
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { RT } from './tierra.js';
import { crearMateriales } from './materiales.js';
import { crearTermico } from './termico.js';
import { crearArmario } from './armario.js';

const K = crearNucleo({ FIN: 20 });
const { V, scene, cam } = K;
let A, TM;
async function build() {
  const MT = crearMateriales(); TM = crearTermico();
  A = crearArmario(THREE, MT, TM); scene.add(A.grupo);
  window.A = A;
}
const R2D = THREE.MathUtils.degToRad;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const solDir = (az, el) => { const a = R2D(az), e = R2D(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
function mira(pc, obj, fov) {
  cam.position.copy(pc); cam.up.set(0, 1, 0); cam.lookAt(obj); cam.fov = fov;
  const d = pc.distanceTo(obj); cam.near = Math.max(0.004, d / 400); cam.far = Math.max(60, d * 6 + 40); cam.updateProjectionMatrix();
}
const orbita = (r, az, el, c = V(0, 0, 0)) => { const a = R2D(az), e = R2D(el); return V(c.x + r * Math.cos(e) * Math.sin(a), c.y + r * Math.sin(e), c.z + r * Math.cos(e) * Math.cos(a)); };

// ---- copia del director (main.js: claves; tramo1.js: mundo, Sol, giro, estado y cámara) con los tiempos de guion de historia.js
const MK = { superordenador: 0.75, ia: 1.75, espacio: 2.55, setenta: 3.5, chips: 4.35, caja: 5.55, media: 6.45, tonelada: 6.85, problema: 8.6, termo: 10.2 };
const F4 = 11.3;
function claves(KS, t) {
  const n = KS.length; if (t <= KS[0][0]) return KS[0].slice(1); if (t >= KS[n - 1][0]) return KS[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > KS[i + 1][0]) i++;
  const a = KS[Math.max(0, i - 1)], b = KS[i], c = KS[i + 1], d = KS[Math.min(n - 1, i + 2)];
  const h = c[0] - b[0], s = (t - b[0]) / h, s2 = s * s, s3 = s2 * s;
  const out = [];
  for (let k = 1; k < b.length; k++) {
    const m0 = (i === 0 ? (c[k] - b[k]) : (c[k] - a[k]) / (c[0] - a[0]) * h);
    const m1 = (i + 2 >= n ? (c[k] - b[k]) : (d[k] - b[k]) / (d[0] - b[0]) * h);
    out.push((2 * s3 - 3 * s2 + 1) * b[k] + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * c[k] + (s3 - s2) * m1);
  }
  return out;
}
function director(t, r, L) {
  const M = MK;
  r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-3.7, 40.4, -90); r.relleno = 1.4;
  r.SOL = solDir(8, -23.4 + 1.85 * sm(t, M.ia - 0.1, M.espacio + 0.35) + 2.2 * sm(t, M.espacio + 0.35, F4));
  r.sombra = { centro: V(0, 0, 0), radio: 2.2, sesgo: 0.006 };
  const qa = new THREE.Quaternion().setFromEuler(new THREE.Euler(R2D(4) * Math.sin(t * 0.7), R2D(-28) + t * 0.16, R2D(6) + R2D(2) * Math.sin(t * 0.5), 'YXZ'));
  A.grupo.quaternion.copy(qa);
  const tCaja = M.caja - 0.05, tPliegaFin = M.caja + 1.25;
  const contados = 72 * cl((t - (M.setenta + 0.05)) / (M.chips + 0.75 - M.setenta));
  A.set({ encendidos: 72 * sm(t, M.superordenador - 0.1, M.ia + 0.45), contados: t > M.setenta ? contados : 0, brillo: 1, puertas: 1, cables: t,
    pliegue: sm(t, tCaja, tPliegaFin), fantasma: sm(t, tPliegaFin - 0.25, tPliegaFin + 0.2) * (1 - sm(t, M.problema + 0.6, M.problema + 1.1)), ...(L.estado || {}) });
  A.grupo.updateMatrixWorld(true);
  const an = n => A.anclas[n].clone().applyQuaternion(qa);
  const chipsA = an('chipsArriba'), caja = an('caja');
  const KS = [
    [-3.2, -0.57, 3.47, 9.38, 0.0, 0.05, 0, 33], [-0.5, -0.43, 2.62, 7.03, 0.0, 0.05, 0, 33], [M.ia, -0.37, 2.27, 6.1, 0.0, 0.05, 0, 33],
    [M.espacio + 0.4, -0.27, 2.02, 5.25, 0.05, 0.1, 0, 33],
    [M.chips, chipsA.x * 0.4 + 0.55, chipsA.y - 0.1, 2.0, chipsA.x * 0.5, chipsA.y - 0.25, chipsA.z * 0.4, 36],
    [M.chips + 0.8, chipsA.x * 0.4 + 0.3, chipsA.y - 0.55, 1.35, chipsA.x * 0.5, chipsA.y - 0.6, chipsA.z * 0.4, 38],
    [M.caja + 0.35, 1.2, 0.2, 3.6, caja.x, caja.y, caja.z, 34],
    [M.tonelada, 1.5, 0.35, 3.3, caja.x, caja.y + 0.05, caja.z, 34],
    [M.problema + 0.4, 1.9, 0.45, 3.2, 0.45, 0.08, 0.2, 34],
  ];
  const [px, py, pz, mx, my, mz, fov] = claves(KS, t);
  return [V(px, py, pz), V(mx, my, mz), fov];
}

function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null, sombra: { centro: V(0, -0.5, 0), radio: 2.4 } };
  const n = Math.round(t), L = window.LAB || {};
  TM.U.term.value = 0;
  if (n >= 100) {
    const [pc, obj, fov] = director((n - 100) / 10, r, L);
    if (L.tras) L.tras(A, THREE, TM);
    if (L.relleno !== undefined) r.relleno = L.relleno; if (L.exp) r.exposicion = L.exp; if (L.sol) r.SOL = solDir(...L.sol);
    mira(L.cam ? V(...L.cam) : pc, L.mira ? V(...L.mira) : obj, L.fov || fov);
    return r;
  }
  let est = { encendidos: 0, puertas: 1, cables: 2.0 + n * 0.7, pliegue: 0, fantasma: 0 }, yaw = -0.49, pc, obj, fov = 30;
  // por defecto: amanecer (el Sol detrás del armario, hacia −z) sobre España de noche, a 520 km
  r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-4, 40, 0); r.SOL = solDir(8, -21.6);
  pc = orbita(7, 0, 22); obj = V(0, 0, 0);
  if (n === 0) { r.SOL = solDir(8, -23.6); }
  else if (n === 1) { est.encendidos = 72; }
  else if (n === 2) { est.encendidos = 40; yaw = -0.35; pc = null; }
  else if (n === 3 || (n >= 5 && n <= 7)) {
    est.encendidos = 72; est.pliegue = { 3: 0.5, 5: 0.25, 6: 0.75, 7: 0.9 }[n];
    r.Q = K.T.giro(-20, 30, 0); r.SOL = solDir(110, 28); yaw = -0.55; pc = orbita(6.5, 10, 18); fov = 30;
  } else if (n === 4) {
    est.encendidos = 72; est.pliegue = 1; est.fantasma = 1;
    r.Q = K.T.giro(-20, 30, 0); r.SOL = solDir(115, 30); yaw = -0.62; pc = orbita(6.2, 8, 24); fov = 30; r.sombra = { centro: V(0, 0, 0), radio: 1.4 };
  } else if (n === 8) { est.encendidos = 72; yaw = -0.49 + Math.PI * 0.82; }
  else if (n === 9) { est.encendidos = 40; yaw = -0.35; r.Q = K.T.giro(-20, 30, 0); r.SOL = solDir(160, 24); pc = null; }
  else if (n === 10) { est.encendidos = 72; yaw = 0; pc = null; }
  else if (n === 11) { est.encendidos = 72; est.pliegue = 1; est.fantasma = 1; pc = orbita(6.2, 0, 22); r.sombra = { centro: V(0, 0, 0), radio: 1.4 }; }
  else if (n === 12) { est.encendidos = 72; est.contados = 30; pc = orbita(4.2, 0, 22); obj = V(0, 0.35, 0); }
  else if (n === 13) {
    est.encendidos = 72; est.pliegue = 1; est.cables = -3.1; r.Q = K.T.giro(-3.7, 40.4, -90); r.SOL = solDir(8, -23.4); r.relleno = 1.4;
    r.sombra = { centro: V(0, 0, 0), radio: 1.4 }; pc = V(0.15, 0.2, 0.97).normalize().multiplyScalar(10); fov = 33;
  }
  Object.assign(est, L.estado || {});
  if (L.tras) L.tras(A, THREE, TM);
  A.grupo.quaternion.identity(); A.grupo.rotation.set(0, L.yaw ?? yaw, 0);
  if (n === 13 && L.yaw === undefined) { const s = -3.1; A.grupo.rotation.set(R2D(4) * Math.sin(s * 0.7), R2D(-28) + s * 0.16, R2D(6) + R2D(2) * Math.sin(s * 0.5), 'YXZ'); }
  A.set(est);
  A.grupo.updateMatrixWorld(true);
  if (!pc) {                                                    // planos de cerca: apuntan a la bandeja 9 (chipsMedio)
    const c = A.anclas.chipsMedio.clone().applyMatrix4(A.grupo.matrixWorld);
    if (n === 10) { pc = c.clone().add(V(0.10, 0.045, 0.75)); obj = c.clone().add(V(0.0, 0.02, -0.2)); fov = 40; }
    else { pc = c.clone().add(orbita(0.95, 12, 22)); obj = c.clone().add(V(0, -0.04, -0.12)); fov = 34; }
  }
  if (L.cam) pc = V(...L.cam); if (L.mira) obj = V(...L.mira); if (L.fov) fov = L.fov; if (L.exp) r.exposicion = L.exp;
  if (L.sol) r.SOL = solDir(...L.sol); if (L.relleno !== undefined) r.relleno = L.relleno;
  mira(pc, obj, fov);
  return r;
}
K.arrancar(build, direccion);
