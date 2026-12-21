// Cámara de «¿Hay que detenerla?»: UNA toma que no para (Hermite en hemorragias_real.js). Claves [t, posición, foco,
// desplazamiento vertical del foco en pantalla (−: más arriba), fov]. La víctima está tumbada en la manta con la cabeza
// hacia la fachada (−Z) y el lado derecho (el oído que sangra) hacia −X; el bombero, de rodillas al otro lado (+X).
// La cámara va siempre por x ≤ −1,4 (a más de 2,5 m de las personas) y nunca se para.
export function keysCamara(T, V) {
  const K = [
    // 1 · el oído y el hilo de sangre, cerca; se abre despacio hasta enseñar al bombero
    [-0.6, V(-1.42, 1.70, 1.98), V(1.53, 0.11, 1.50), -0.10, 19.5],
    [T.comenta, V(-1.56, 1.80, 2.12), V(1.56, 0.12, 1.56), -0.10, 21],
    [T.nariz - 0.3, V(-1.95, 2.15, 2.45), V(1.65, 0.25, 1.70), 0.0, 30],
    // 2 a 4 · la silueta delante: detrás, la calle con la autobomba, el cordón y los curiosos (vista abierta, lenta)
    [T.pls, V(-2.70, 2.22, 3.50), V(3.60, 0.60, 2.40), 0.0, 31],
    [T.tambien, V(-3.30, 2.10, 4.45), V(6.50, 0.90, 2.70), 0.0, 33],
    [T.oido5 - 0.9, V(-2.80, 2.00, 3.90), V(4.00, 0.60, 2.30), 0.0, 30],
    // 5 · vuelta al oído; al girarlo, algo más abierta para ver el cuerpo entero de lado
    [T.otorragia + 0.3, V(-1.55, 1.78, 2.12), V(1.55, 0.12, 1.53), -0.08, 21],
    [T.tumbalo - 0.1, V(-1.95, 2.10, 2.40), V(1.58, 0.22, 1.68), 0.06, 31],
    [T.sangra5 + 0.3, V(-2.15, 2.25, 2.55), V(1.55, 0.24, 1.70), 0.06, 34],
    // 6 · detrás del móvil, la escena oscurecida, abriéndose despacio
    [T.temario, V(-2.60, 2.28, 3.40), V(3.50, 0.60, 2.30), 0.0, 32],
    [T.end + 1.5, V(-3.00, 2.30, 4.00), V(5.00, 0.80, 2.50), 0.0, 34],
  ];
  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  return K;
}
