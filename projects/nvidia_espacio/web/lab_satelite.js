// «IA en el espacio»: LABORATORIO DEL SATÉLITE (satelite.js). Planos de prueba (t = número de plano); el grupo siempre con su +z hacia el Sol.
//   PAGE=projects/nvidia_espacio/web/lab_satelite.html PR=0.5 FPS=1 node projects/nvidia_espacio/web/capture.mjs <carpeta> 0,1,2,3,4
// 0 plegado, de tres cuartos al Sol · 1 alas a medio abrir (0,6) con polvo de oro · 2 HÉROE sobre el amanecer (todo abierto, ondas,
// polvo, líquido) · 3 térmico de cerca (cristal, calor 0,7, líquido 0,5) · 4 barrido térmico a medias · 5 cámara de cerca de tramo4
// (t 4,55–5,45 recorre su giro de −38° a −12°; con FPS=20) · 6 cámara de la caja de tramo6 (3,1 m), vista normal con el cristal a
// medias · 7 cámara del héroe de tramo6 (20 m), ondas y rojo · 8 radiadores a medio abrir (0,5) en térmico · 9 la caja de cerca, vista
// normal, chips encendidos (cristal 1) · 10, 11 de lejos (300 m, 3 km) · 12, 13 la caja en térmico con calor 0,3 y 1 · 14 desde el Sol,
// las conchas infrarrojas de perfil. Desenfoque de movimiento como el director: LABINIT='window.MB=6'
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { RT } from './tierra.js';
import { crearMateriales } from './materiales.js';
import { crearTermico } from './termico.js';
import { crearSatelite } from './satelite.js';

const K = crearNucleo({ FIN: 20 });
const { V, scene, cam } = K;
let TM, SAT;
async function build() {
  const MT = crearMateriales(); TM = crearTermico();
  SAT = crearSatelite(THREE, MT, TM);
  scene.add(SAT.grupo);
  window.SAT = SAT;
}
const solDir = (az, el) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
// el satélite con su +z hacia el Sol y su +y lo más arriba posible
function orienta(SOL) {
  const z = SOL.clone().normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
  SAT.grupo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return { ex: x, ey: y, ez: z };
}
// cámara como en los tramos: ang (grados) desde el eje del Sol hacia ±x del satélite, ky hacia su +y; mira a un punto local
function camSat(E, ang, ky, dist, mira, fov) {
  const a = THREE.MathUtils.degToRad(ang);
  const d = E.ez.clone().multiplyScalar(Math.cos(a)).addScaledVector(E.ex, Math.sin(a)).addScaledVector(E.ey, ky).normalize();
  const m = mira.clone().applyQuaternion(SAT.grupo.quaternion);
  cam.position.copy(m).addScaledVector(d, dist); cam.up.set(0, 1, 0); cam.lookAt(m); cam.fov = fov; cam.updateProjectionMatrix();
}
const BASE = { alas: 1, radiadores: 1, liquido: 1, flujo: 0, cristal: 0, calor: 0.5, ondas: 0, tOndas: 0, polvo: 0, tPolvo: 0 };
function direccion(t) {
  const r = { rotulos: [], mb: window.MB || 1, exposicion: 1.0, negro: 1, dof: null, sombra: { centro: V(0, 0, 0), radio: 9 } };
  const n = Math.round(t), f = t - n;
  TM.U.term.value = 0; TM.U.plano.value.set(0, 1, 0, 1e6); TM.U.ancho.value = 0.05; TM.U.ruidoT.value = t;
  r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-16, 27, 20); r.SOL = solDir(70, 25);
  let E;
  if (n === 0) {
    E = orienta(r.SOL); SAT.set({ ...BASE, alas: 0, radiadores: 0, liquido: 0 });
    camSat(E, -40, 0.25, 6.0, V(0, -0.2, -0.5), 36);
  } else if (n === 1) {
    E = orienta(r.SOL); SAT.set({ ...BASE, alas: 0.6, radiadores: 0, liquido: 0, polvo: 0.6, tPolvo: 3 + f });
    camSat(E, -30, 0.3, 16, V(0, -0.4, -0.4), 36);
  } else if (n === 2) {
    r.Q = K.T.giro(-4, 40, 0); r.SOL = solDir(90, 10);
    E = orienta(r.SOL); SAT.set({ ...BASE, ondas: 1, tOndas: 5.3 + f, polvo: 0.5, tPolvo: 5.3 + f, flujo: 5.3 + f });
    camSat(E, -62, 0.42, 20, V(0, -1.0, -0.4), 36);
  } else if (n === 3 || n === 4) {
    E = orienta(r.SOL); SAT.set({ ...BASE, cristal: 1, calor: 0.7, liquido: 0.5, flujo: 2 });
    TM.U.term.value = 1;
    if (n === 4) { const der = V(1, 0, 0).applyQuaternion(cam.quaternion); TM.U.plano.value.set(der.x, der.y, der.z, 0.0); }
    camSat(E, -24, 0.3, 3.1, V(0, 0, 0), 34);
    if (n === 4) { cam.updateMatrixWorld(); const der = V(1, 0, 0).applyQuaternion(cam.quaternion); TM.U.plano.value.set(der.x, der.y, der.z, 0.0); }
  } else if (n === 5) {
    // la cámara de cerca de tramo4 (t de 4,55 a 5,45: de −38° a −12°, de 24 a 19 m); el Sol bajo el horizonte local: la Tierra de
    // debajo, de noche (como allí)
    const k = f + 0.5;
    r.SOL = solDir(70, -12);
    E = orienta(r.SOL); SAT.set({ ...BASE, radiadores: 0, liquido: 0, polvo: 1, tPolvo: 4 + f });
    camSat(E, -38 + 26 * k, 0.32, 24 - 5 * k, V(0, -0.6, 0), 34);
  } else if (n === 6) {
    E = orienta(r.SOL); SAT.set({ ...BASE, radiadores: 0, cristal: 0.5, calor: 0.4, liquido: 0 });
    camSat(E, -24, 0.3, 3.1, V(0, 0, 0), 34);
  } else if (n === 7) {
    E = orienta(r.SOL); SAT.set({ ...BASE, ondas: 1, tOndas: 7 + f, flujo: 7 + f, calor: 0.65 });
    camSat(E, -62, 0.42, 20, V(0, -1.0, 0), 36);
  } else if (n === 8) {
    E = orienta(r.SOL); SAT.set({ ...BASE, radiadores: 0.5, liquido: 0.4, cristal: 0, calor: 0.8 });
    TM.U.term.value = 1;
    camSat(E, -45, 0.35, 9, V(0, 0.6, -0.6), 36);
  } else if (n === 9) {
    E = orienta(r.SOL); SAT.set({ ...BASE, radiadores: 0, cristal: 1, calor: 0.6, chipsLuz: 1, liquido: 0.08 });
    camSat(E, -24, 0.3, 2.6, V(0, 0, 0), 34);
  } else if (n === 14) {
    // 14: desde el Sol (+z), con los radiadores de canto: las conchas infrarrojas de perfil, saliendo a los dos lados
    E = orienta(r.SOL); SAT.set({ ...BASE, ondas: 1, tOndas: 9 + f, flujo: 9 + f, calor: 0.65 });
    camSat(E, -6, 0.12, 13, V(0, 0, -0.9), 36);
  } else if (n === 12 || n === 13) {
    // 12, 13: la caja de cerca en térmico con el calor bajo (0,3) y al máximo (1): el volumen de calor tiene que crecer hasta llenarla
    E = orienta(r.SOL); SAT.set({ ...BASE, radiadores: 0, cristal: 1, calor: n === 12 ? 0.3 : 1, liquido: 0.1 });
    TM.U.term.value = 1;
    camSat(E, -24, 0.3, 3.1, V(0, 0, 0), 34);
  } else {
    // 10, 11: de lejos (300 m y 3 km), alas abiertas, como en el empujón de tramo4 (mipmaps / rugosidad de lejos)
    E = orienta(r.SOL); SAT.set({ ...BASE, radiadores: 0, liquido: 0, polvo: 1, tPolvo: 4 + f });
    camSat(E, -25, 0.32, n === 10 ? 300 : 3000, V(0, -0.6, 0), n === 10 ? 6 : 1.2);
  }
  return r;
}
K.arrancar(build, direccion);
