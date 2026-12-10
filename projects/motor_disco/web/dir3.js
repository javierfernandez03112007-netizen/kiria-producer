// «El motor de 13 kilos» · TRAMO DE LA FRASE 3 (dir3.js, con el contrato «TRAMOS DE ARCHIVO» de main.js):
// «Y su truco lo usas tú al abrir una puerta.»
//   desde F[3][0] − 0,1 (≈ 11,0 s)  hasta 13,9 s (F4.t0 de main.js: ahí la frase 4 sale del negro)
//
// ENTRADA (≈ 11,0): el final de dir2.js: la báscula recta, «252 KG» sobre el V16 y «20» sobre la torre, con su cámara (dir2.camara y
// dir2.estado, que también pone K.MOT en su plato). Los dos rótulos se apagan al empezar la frase.
// Lo de la frase: la báscula sigue de fondo (con su luz, como la deja dir2.js) y DELANTE, a DIST de la cámara de dir2.js y algo a su
// izquierda (LADO: tapa el V16), sube del suelo de espejo la puerta de cámara acorazada (puerta.js, la misma instancia de las frases 5
// y 6: puerta.compartida(K)), de tres cuartos (GIRA); la cámara la rodea hacia la derecha mientras gira hacia ella, baja y se acerca
// hasta tenerla de frente (la báscula sale del cuadro por la derecha hacia 12,3 s); en «abrir» se desbloquea, en «puerta» se abre hacia
// dentro (detrás, un vacío negro) y la cámara se mete por el hueco.
// SALIDA: el cuadro se queda negro al pasar el marco (≈ 13,7 s) y r.negro = 0 desde ≈ 13,87, con la cámara dentro del vacío; frase4
// sale del negro en 13,9. El vacío de detrás de la puerta se acorta aquí a VACIO m (no llega a la báscula, ≈ 3,8 m detrás). La báscula
// sigue puesta (dir2.estado) hasta el final del tramo, aunque desde ≈ 12,4 ya no se ve.
// Sonido (compose_motor.py, sin cambios): la puerta sube desde «truco» − 0,05; desbloqueo en «abrir», suelta en «puerta»; zambullida en
// «puerta» + 0,55 (todo − 0,03 s, como at()): el empujón de cámara arranca hacia «puerta» + 0,4 y cruza el marco hacia + 0,85.
import * as THREE from 'three';
import * as U from './util.js';
import * as PUERTA from './puerta.js';
import { F } from './historia.js';

const { sm, lerp, eio } = U;
const { AV } = PUERTA;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const T4 = 13.9;                                    // F4.t0 de main.js
export const tramo = { nombre: 'dir3 (frase 3: la puerta delante de la báscula)', desde: () => F[3][0] - 0.1, hasta: () => T4 };

const DIST = 5.6, LADO = -0.85, GIRA = 22 * Math.PI / 180;  // la puerta: DIST m por delante de la cámara de dir2.js, LADO m a su
                                                    // izquierda, de cara a ella pero girada GIRA hacia la derecha (de tres cuartos)
const VACIO = 2.4;                                  // fondo del vacío negro (m): no llega a la báscula (≈ 3,8 m detrás de la puerta)
let P = null, MP = PUERTA.MP, D2 = null, B = null, TH = 0, POSP = V(0, 0, 0), CAM = null, T0 = 11.0;

// coordenadas de la puerta ↔ mundo (P.G: posición POSP, giro TH alrededor de Y, escala 1)
const aMundo = l => { const c = Math.cos(TH), s = Math.sin(TH); return V(l.x * c + l.z * s + POSP.x, l.y + POSP.y, -l.x * s + l.z * c + POSP.z); };
const aLocal = w => { const c = Math.cos(TH), s = Math.sin(TH), d = w.clone().sub(POSP); return V(d.x * c - d.z * s, d.y, d.x * s + d.z * c); };

export async function preparar(K) {
  ({ P, M: MP } = await PUERTA.compartida(K));
  try { D2 = await import('./dir2.js'); } catch (e) { console.error('dir3: sin dir2.js (la puerta sola, sin báscula)', e); D2 = null; }
  B = (K.S.P && K.S.P.bascula) || null;
  T0 = tramo.desde();
  // la puerta sube delante de la báscula y algo a la izquierda (tapa el V16; la columna y la torre siguen a la derecha), de tres cuartos
  // para la cámara de dir2.js (del lado de las bisagras): la cámara la rodea hacia la derecha mientras gira hacia ella y se acerca hasta
  // tenerla de frente; para entonces la báscula entera ha salido del cuadro por la derecha (el V16, el más cerca, a ≈ 11° del borde)
  const c2 = D2 && D2.camara ? D2.camara(T0, K) : { p: V(7.0, 1.7, 0), m: V(0, 1.8, 0), fov: 32 };
  const f = c2.m.clone().sub(c2.p); f.y = 0; f.normalize();
  const der = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize();
  const cen = c2.p.clone().addScaledVector(f, DIST).addScaledVector(der, LADO); cen.y = 0;
  const g = c2.p.clone().sub(cen); g.y = 0; g.normalize().addScaledVector(der, Math.tan(GIRA)).normalize();   // la cara de delante (+Z)
  TH = Math.atan2(g.x, g.z);
  POSP = cen.sub(V(0.575 * Math.cos(TH), 0, -0.575 * Math.sin(TH)));
  // cámara (coordenadas de la puerta): de la de dir2.js (a la altura de los ojos, mirando la báscula) gira hacia la puerta, baja y se
  // acerca despacio mientras sube; luego las claves de puerta.js (estadoFrase3), con el empujón algo más tarde: de frente → por el
  // hueco (el cuadro se queda negro al pasar el marco, ≈ 13,7) → dentro del vacío
  const pS = aLocal(c2.p), mS = aLocal(c2.m);
  const tr = MP.truco - AV, pu = MP.puerta - AV;
  CAM = [
    [T0, pS.x, pS.y, pS.z, mS.x, mS.y, mS.z, c2.fov, 0.0],                 // (dir2.js no desenfoca: el foco pasa a la puerta mientras sube)
    [tr + 1.00, lerp(pS.x, 0.62, 0.6), 1.26, lerp(pS.z, 4.95, 0.6), 0.55, 1.22, 0.0, lerp(c2.fov, 33, 0.6), 0.0007],
    [pu - 0.05, 0.62, 1.05, 4.95, 0.52, 1.17, 0.0, 33, 0.0008],
    [pu + 0.40, 0.58, 1.10, 4.45, 0.60, 1.14, -1.0, 33, 0.0007],
    [pu + 0.66, 0.66, 1.11, 3.10, 0.70, 1.12, -2.0, 34, 0.0005],
    [pu + 0.84, 0.74, 1.12, 0.60, 0.78, 1.10, -4.0, 37, 0.0],
    [pu + 0.97, 0.78, 1.11, -0.90, 0.80, 1.09, -5.0, 39, 0.0],
    [pu + 1.10, 0.79, 1.10, -1.90, 0.81, 1.08, -6.0, 40, 0.0],
  ];
}

// cámara del tramo (mundo); los primeros 0,6 s se funde desde la de dir2.js (que todavía deriva un poco)
export function camara(t, K) {
  const k = K.claveEn(CAM, t);
  let p = aMundo(V(k[0], k[1], k[2])), m = aMundo(V(k[3], k[4], k[5])), fov = k[6];
  if (D2 && t < T0 + 0.6) {
    const c2 = D2.camara(t, K), w = eio(sm(t, T0, T0 + 0.6));
    p = c2.p.clone().lerp(p, w); m = c2.m.clone().lerp(m, w); fov = lerp(c2.fov, fov, w);
  }
  return { p, m, fov, ap: k[7], foco: p.distanceTo(aMundo(V(0.55, 1.10, 0.06))) };
}

export function dirige(t, r, K) {
  P.G.position.copy(POSP); P.G.rotation.set(0, TH, 0); P.G.scale.setScalar(1); P.G.updateMatrixWorld(true);
  const vac = P.partes.vacio; vac.scale.z = VACIO / 6.04; vac.position.z = -0.16 - VACIO / 2;
  // la báscula de fondo, tal como la deja dir2.js (con el disco en su plato), su luz y su suelo
  let eb = null, az2 = 0;
  if (D2) { eb = D2.estado(t, K); az2 = D2.camara(Math.min(t, 12.4), K).az || 0; } else K.MOT.visible = false;
  const e = P.estadoFrase3(t, MP);
  const o = { camara: camara(t, K), puerta: { giroLuz: TH + e.giroLuz } };     // (su estudio gira con ella: la caja grande delante)
  // el estudio: el de dir2.js (charco grande bajo la báscula) pasa al de la puerta mientras sube (el suelo de espejo nítido a sus pies;
  // el giro de las tiras sigue siendo el de la báscula, que es lo único que las refleja)
  const tr = MP.truco - AV, pu = MP.puerta - AV, s = eio(sm(t, tr - 0.05, tr + 0.85)), es = e.estudio;
  if (B) o.estudio = {
    centro: V(B.G.position.x, 0, B.G.position.z).lerp(es.centro, s), altura: lerp(1.4, es.altura, s), sombra: 0,
    charco: lerp(2.5, es.charco, s), reflejo: 1, giroLuz: az2 * 0.6 + B.G.rotation.y, luz: 1,
  };
  PUERTA.aplica(P, e, r, K, o);
  if (B) B.luz({ giro: az2 * 0.3 + B.G.rotation.y, k: 1 });
  // «252 KG» (V16) y «20» (torre), como en dir2.js, se apagan al empezar la frase
  const va = 1 - sm(t, T0 + 0.05, T0 + 0.35);
  if (eb && B && va > 0.003) {
    for (const q of eb.rotulos || []) {
      if (!(q.op * va > 0.003)) continue;
      const pos = K.junto(B.ancla.sobreV16(), 0, 0.095, 0.62);
      r.rotulos.push({ txt: q.txt, sub: q.sub, pos, w: K.anchoEn(pos, 0.54), op: q.op * va });
    }
    if (eb.contador && eb.contador.op * va > 0.003 && eb.contador.n > 0) {
      const pos = K.junto(B.ancla.cimaPila(), -0.19, 0.03, 0.62);
      r.rotulos.push({ txt: String(eb.contador.n), pos, w: K.anchoEn(pos, 0.30), op: eb.contador.op * va, grande: true });
    }
  }
  // subfotogramas: la puerta que sube deprisa y el empujón por el hueco
  r.mb = t > tr - 0.05 && t < tr + 0.55 ? 16 : t > pu + 0.30 && t < pu + 0.96 ? 20 : 10;
  r.exposicion = 1.0;
}
