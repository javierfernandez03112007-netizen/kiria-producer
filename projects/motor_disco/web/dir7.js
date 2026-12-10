// «El motor de 13 kilos» · TRAMO 7 (dir7.js): «Y ya está en un coche: el nuevo AMG eléctrico lleva tres.»
//   desde F[7][0] − 0,1 (≈ 32,93 s)  hasta F[8][0] − 0,1 (≈ 38,54 s)            (contrato «TRAMOS DE ARCHIVO» de main.js)
// La pieza es coche.js (y su laboratorio, lab_coche.html, con la misma coreografía). Aquí, su sitio en el vídeo:
// ENTRADA: el final de dir6.js (el motor cerrado en MOTC girando a 7,5 vueltas/s con el remolino; su cámara a ≈ 1,1 m, girando despacio):
//   se toma su cámara y su disco en ese instante (coche.opciones: ángulo, giro, brillo, remolino) y se sigue sin corte; el mundo del coche
//   se gira lo justo (θ0, no se ve) para que la cámara siga hacia el mismo lado. Sin dir6.js, el disco en MOTC y la cámara propia.
// LO DE LA FRASE: el disco frena y sube a la cabina; en «coche» el coche se dibuja con líneas de luz desde el disco mientras la cámara se
//   va atrás y arriba; se llena de cristal (ruedas, palieres, batería); «tres» → tres discos a su sitio (uno delante, dos juntos detrás);
//   «HASTA 1.169 CV»; baja delante y el coche arranca hacia la cámara y le pasa al lado (sigue en dir8.js).
// SONIDO (compose_motor.py, sin cambios): líneas en «coche» + 0,02, cristal en + 0,55; discos en «tres» + 0,05 + 0,14·i (encajan 0,5 s
//   después); contador en «tres» + 0,88; arranque en «tres» + 1,25 (pasa junto a la cámara ≈ 0,8 s después).
import * as COCHE from './coche.js';

export const tramo = {
  nombre: 'dir7 (frase 7: el coche de luz y cristal)',
  desde: (M, F) => (F && F[7] ? F[7][0] : COCHE.MC.f7) - 0.1,
  hasta: (M, F) => (F && F[8] ? F[8][0] : COCHE.MC.f8) - 0.1,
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
  try { d6 = await import('./dir6.js'); } catch (e) { console.error('dir7: sin dir6.js (el disco entra en MOTC con la cámara propia)', e); }
  OPC = COCHE.opciones(K, d6);
}

export function dirige(t, r, K) {
  COCHE.aplica(COCHE.estado(t, null, OPC), r, K, CAR);
}
