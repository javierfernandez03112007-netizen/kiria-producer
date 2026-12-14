// «IA en el espacio»: LABORATORIO DEL ARMARIO (armario.js). Planos de prueba (t = número de plano):
//   0  frase 1, fotograma 0: el armario flota de noche junto al borde de la Tierra, el Sol aún escondido detrás; puertas abiertas, chips
//      apagados (solo las luces de reposo); cámara a 7 m, 22° por encima (como el director)
//   1  igual, con los 72 chips encendidos y el Sol recién asomado por el borde detrás del armario (luz dorada rasante)
//   2  de cerca, en tres cuartos, dentro de las bandejas con 40 chips encendidos (la mitad)
//   3  pliegue 0,5 (el mecanismo a medias), al Sol de lado
//   4  pliegue 1 y fantasma 1: la caja de espacio terminada, al Sol, con la Tierra debajo
//   5–7 pliegue 0,25 / 0,75 / 0,9 (como el 3);  8 por detrás (cables y lomo) al amanecer;  9 de cerca con el Sol de frente;
//   10 la cámara entre dos bandejas;  11 la caja (pliegue 1) a contraluz del amanecer;  12 contador a medias (contados 30)
//   PAGE=projects/nvidia_espacio/web/lab_armario.html PR=0.5 FPS=1 node projects/nvidia_espacio/web/capture.mjs <carpeta> 0,1,2,3,4
//   LABINIT='window.LAB={estado:{pliegue:0.4},cam:[x,y,z],mira:[x,y,z],fov:30,yaw:-0.5,exp:1.2}' cambia cualquier plano sin tocar esto.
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
const solDir = (az, el) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
function mira(pc, obj, fov) { cam.position.copy(pc); cam.up.set(0, 1, 0); cam.lookAt(obj); cam.fov = fov; cam.updateProjectionMatrix(); }
const orbita = (r, az, el, c = V(0, 0, 0)) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V(c.x + r * Math.cos(e) * Math.sin(a), c.y + r * Math.sin(e), c.z + r * Math.cos(e) * Math.cos(a)); };

function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null, sombra: { centro: V(0, -0.5, 0), radio: 2.4 } };
  const n = Math.round(t), L = window.LAB || {};
  TM.U.term.value = 0;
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
  Object.assign(est, L.estado || {});
  A.grupo.rotation.set(0, L.yaw ?? yaw, 0);
  A.set(est);
  A.grupo.updateMatrixWorld(true);
  if (!pc) {                                                    // planos de cerca: apuntan a la bandeja 9 (chipsMedio)
    const c = A.anclas.chipsMedio.clone().applyMatrix4(A.grupo.matrixWorld);
    if (n === 10) { pc = c.clone().add(V(0.10, 0.045, 0.75)); obj = c.clone().add(V(0.0, 0.02, -0.2)); fov = 40; }
    else { pc = c.clone().add(orbita(0.95, 12, 22)); obj = c.clone().add(V(0, -0.04, -0.12)); fov = 34; }
  }
  if (L.cam) pc = V(...L.cam); if (L.mira) obj = V(...L.mira); if (L.fov) fov = L.fov; if (L.exp) r.exposicion = L.exp;
  if (L.sol) r.SOL = solDir(...L.sol);
  mira(pc, obj, fov);
  return r;
}
K.arrancar(build, direccion);
