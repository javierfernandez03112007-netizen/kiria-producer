// «El motor de 13 kilos»: LABORATORIO DEL COCHE (frases 7 y 8: «Y ya está en un coche: el nuevo AMG eléctrico lleva tres» y «Mándaselo
// a quien cree que más grande es más potente», 32,93 s → FIN). El disco del director (disco.js + campo.js en su grupo MOT, como en main.js)
// entra en MOTC girando a tope; el coche (coche.js) se dibuja a su alrededor, se vuelve de cristal, «tres» → tres discos a su sitio,
// arranca; la cámara se mete en el motor de atrás y acaba en el fotograma 0. Desde FIN − 1 s, una copia de frase1(t − FIN) de main.js
// (en el vídeo la pone el director: dir8.js llama a K.frase1). Render idéntico al de main.js (lab_comun.js).
//   PAGE=projects/motor_disco/web/lab_coche.html PR=0.5 node capture.mjs <salida> 33.2,34.2,35.2,37.5,38.3,38.9,39.6,40.5,41.85
// LABINIT: window.MBMAX = n (tope de subfotogramas), window.CAMLAB = [px,py,pz, mx,my,mz, fov] (cámara fija, para mirar).
import * as THREE from 'three';
import * as U from './util.js';
import { crearLab } from './lab_comun.js';
import { buildEstudio } from './estudio.js';
import * as DISCO from './disco.js';
import * as CAMPO from './campo.js';
import * as COCHE from './coche.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FIN = 41.9, COLA = 1.0;
const LB = crearLab({ M: COCHE.MC, FIN });
const { S } = LB;
let E = null, D = null, C = null, K = null, MOT = null;

function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null };
  let c;
  if (t < FIN - COLA) {
    const e = COCHE.estado(t, COCHE.MC, { fin: FIN, cola: COLA });
    K.set(e);
    MOT.position.copy(e.mot.pos); MOT.quaternion.copy(e.mot.quat); MOT.scale.copy(e.mot.escala);
    D.set(e.disco); C.set(e.campo); E.set(e.estudio);
    c = e.camara;
    r.mb = e.mb; r.negro = e.negro; r.umbral = e.umbral; r.bloom = e.bloom; r.dof = e.dof;
    for (const q of e.rotulos) LB.et(r, q);
  } else {
    // la cola: frase1(t − FIN) de main.js (copia)
    const tc = t - FIN, f = COCHE.F1cam(tc);
    K.G.visible = false;
    MOT.position.copy(COCHE.MOTC); MOT.quaternion.identity(); MOT.scale.setScalar(1);
    D.set({ ang: COCHE.W_F1 * tc, exp: 1, sep: DISCO.DIM.sep, onda: 0, luz: 0, base: 0.30, cola: 0.7, halo: 0, luzPunto: 0 });
    C.set({ t: tc, arcos: 1.35, hilo: 2.6, chispas: 1.7, limaduras: 1.05, ejes: 0, remolino: 0, motas: 0.7, w: COCHE.W_F1 });
    E.set({ centro: COCHE.MOTC, altura: 0.24, sombra: 0.3, charco: 2.2, giroLuz: -0.7 });
    c = { p: f.p, m: f.m, fov: f.fov, ap: 0.00012, foco: f.p.distanceTo(f.m) };
    r.mb = 16; r.umbral = 0.85; r.bloom = 1.6; r.dof = { ap: c.ap, foco: c.foco };
  }
  if (window.CAMLAB) { c = { p: V(...window.CAMLAB.slice(0, 3)), m: V(...window.CAMLAB.slice(3, 6)), fov: window.CAMLAB[6] ?? 34 }; r.dof = null; }
  U.camara(S, c.p, c.m, c.fov);
  return r;
}

LB.arrancar(async () => {
  await COCHE.cargarMarcas();
  E = await buildEstudio(S);
  D = DISCO.build(S, { calidad: 1 }); S.P.disco = D;
  C = CAMPO.build(S, D); S.P.campo = C;
  MOT = new THREE.Group(); MOT.name = 'MOTOR'; MOT.add(D.G, C.G); S.scene.add(MOT); S.MOT = MOT;
  K = COCHE.build(S, { calidad: 1 }); S.scene.add(K.G); S.P.coche = K;
  E.ocultarEnReflejo(K.partes.lineas); E.ocultarEnReflejo(K.partes.huecos);
}, direccion);
