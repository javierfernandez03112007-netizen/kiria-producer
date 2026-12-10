// «El motor de 13 kilos»: LABORATORIO DE LA LATA (frase 5, primera mitad: «Un motor normal tiene esos imanes cerca del eje:» hasta
// «puerta», 20,4 → 24,3 s). El disco del director (disco.js + campo.js, como en main.js) se cierra y se aparta; la lata (lata.js) llega,
// se vuelve de cristal con el escáner, el rotor gira con los imanes CERCA DEL EJE y la cota «r» sale como una regla vista desde arriba.
// Render idéntico al de main.js (lab_comun.js). La coreografía entera sale de L.estadoFrase5(t, M).
//   PAGE=projects/motor_disco/web/lab_lata.html PR=0.5 node capture.mjs <salida> 20.6,21.3,21.6,22.1,23.2,24.1
// LABINIT: window.MBMAX = n (tope de subfotogramas), window.CAMLAB = [px,py,pz, mx,my,mz, fov] (cámara fija, para mirar).
import * as THREE from 'three';
import * as U from './util.js';
import { crearLab } from './lab_comun.js';
import { buildEstudio } from './estudio.js';
import * as DISCO from './disco.js';
import * as CAMPO from './campo.js';
import * as LATA from './lata.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LB = crearLab({ M: LATA.ML, FIN: 41.9 });
const { S } = LB;
let E = null, D = null, C = null, L = null, MOT = null;
const ANG0 = 2.5;                                       // ángulo del disco en 20,40 s (el director pone el suyo)

function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null };
  const e = L.estadoFrase5(t, LATA.ML);
  const c = window.CAMLAB ? { p: V(...window.CAMLAB.slice(0, 3)), m: V(...window.CAMLAB.slice(3, 6)), fov: window.CAMLAB[6] ?? 34, ap: 0 } : e.camara;
  U.camara(S, c.p, c.m, c.fov);
  L.set(e);
  // el disco del director (la ola de luz de la frase 4 se apaga antes del clac)
  MOT.position.copy(e.disco.pos);
  const dl = e.disco.luz;
  D.set({ ang: ANG0 + e.disco.angRel, exp: e.disco.exp, sep: e.disco.sep, onda: -1.9 + 1.2 * (t - 16.17), luz: dl, base: e.disco.base, cola: 0.8, halo: 0.5 * dl, luzPunto: 2.6 * dl });
  C.set({ t, ...e.campo, w: e.disco.w });
  E.set(e.estudio);
  r.mb = e.mb; r.negro = e.negro; r.umbral = e.umbral; r.bloom = e.bloom;
  r.dof = c.ap > 0 ? { ap: c.ap, foco: c.foco ?? c.p.distanceTo(c.m) } : null;
  for (const q of e.rotulos) LB.et(r, q);
  return r;
}

LB.arrancar(async () => {
  await LATA.cargarMarcas();
  E = await buildEstudio(S);
  D = DISCO.build(S, { calidad: 1 }); S.P.disco = D;
  C = CAMPO.build(S, D); S.P.campo = C;
  MOT = new THREE.Group(); MOT.name = 'MOTOR'; MOT.add(D.G, C.G); S.scene.add(MOT); S.MOT = MOT;
  L = LATA.build(S); S.scene.add(L.G); S.P.lata = L;
  E.ocultarEnReflejo(L.partes.cota);
}, direccion);
