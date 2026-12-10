// «El motor de 13 kilos» · TRAMO 8 (dir8.js): «Mándaselo a quien cree que más grande es más potente.» y el BUCLE.
//   desde F[8][0] − 0,1 (≈ 38,54 s)  hasta FIN (41,9 s)                          (contrato «TRAMOS DE ARCHIVO» de main.js)
// La pieza es coche.js (la misma coreografía continua que dir7.js; lab_coche.html la enseña entera).
// LO DE LA FRASE: el coche acaba de pasar junto a la cámara; la cámara se engancha detrás y se mete en los dos motores de atrás («dentro»,
//   «Mándaselo» + 0,25); el de la derecha (K.MOT, el disco de verdad) se suelta, el coche se va disolviéndose, el disco se tumba, se abre
//   y baja a MOTC; la cámara llega a la de frase1 de main.js.
// LA COLA (bucle): en el último segundo (desde FIN − 1,0) manda K.frase1(t − FIN, r): el último fotograma empalma con el 0. coche.js ya
//   llega ahí con el disco, el polvo, el estudio, la cámara y el ángulo de frase1 (corrección repartida en el giro rápido).
// SONIDO (compose_motor.py, sin cambios): zambullida en «Mándaselo» + 0,25 − 0,05.
import * as COCHE from './coche.js';

export const tramo = {
  nombre: 'dir8 (frase 8: dentro del motor de atrás → fotograma 0)',
  desde: (M, F) => (F && F[8] ? F[8][0] : COCHE.MC.f8) - 0.1,
  hasta: () => 99,
};

let CAR = null, OPC = null;
export async function preparar(K) {
  await COCHE.cargarMarcas();
  CAR = COCHE.compartido(K.S, { calidad: 1 });
  if (!K.piezas.coche) {
    K.scene.add(CAR.G); K.pieza('coche', CAR.G); K.S.P.coche = CAR;
    K.E.ocultarEnReflejo(CAR.partes.lineas); K.E.ocultarEnReflejo(CAR.partes.huecos);
  }
  let d6 = null;
  try { d6 = await import('./dir6.js'); } catch (e) { d6 = null; }
  OPC = COCHE.opciones(K, d6);
}

export function dirige(t, r, K) {
  if (t >= K.FIN - OPC.cola) { K.frase1(t - K.FIN, r); return; }
  COCHE.aplica(COCHE.estado(t, null, OPC), r, K, CAR);
}
