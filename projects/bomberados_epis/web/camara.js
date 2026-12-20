// La cámara de «¿Qué nivel de traje?»: UNA sola cámara que no para (curva Hermite por estas llaves), sin cortes.
// Cada llave: [t, posición, foco, desplazamiento del foco en pantalla (fracción de media altura), fov]. Los tiempos son los
// de las cues (tiempos.json): al llegar la voz real, la cámara se reajusta sola.
// Marco: la calle va a lo largo de X (calzada z ∈ [3,2, 13]); la cisterna en z = 5,75 con la trasera en x ≈ 0 (la válvula
// pierde por la derecha, hacia +Z); el bombero del traje en (−25; 7), el de los guantes en (−23; 8,7); la cámara mira
// hacia +X desde x ≈ −31, siempre a ≥ 5,5 m de las personas. Primero, teleobjetivo sobre la fuga; luego se abre hasta el
// bombero del traje (los cuatro niveles), pasa al de los guantes (las lupas) y vuelve al traje.
export function keysCamara(T, V) {
  const K = [
    // 1 · ALARMA: el chorro, el charco y el rombo, en teleobjetivo (a la derecha, una curiosa tras el cordón)
    [-1.0, V(-30.4, 2.9, 6.05), V(-0.45, 0.72, 6.35), 0, 16.5],
    [0.0, V(-30.5, 2.9, 6.06), V(-0.5, 0.7, 6.37), 0, 17],
    [T.inflamable, V(-30.75, 2.92, 6.08), V(-1.8, 0.6, 6.5), 0, 20],
    // … y se abre hasta el bombero que se ha puesto el traje de protección
    [T.traje1, V(-31.3, 2.96, 6.1), V(-5.0, 0.25, 6.75), 0, 28],
    [T.bombero1 + 0.2, V(-32.3, 3.02, 6.08), V(-9.5, -0.6, 7.1), 0, 38],
    // 2 · el bombero del traje, entero, con la fuga detrás (A · NIVEL I … D · NIVEL IV a su izquierda)
    [T.uno + 0.6, V(-32.9, 3.06, 6.05), V(-12.0, -1.25, 7.4), 0, 44],
    [T.comenta, V(-33.0, 3.07, 6.05), V(-12.5, -1.3, 7.5), 0, 44.5],
    [T.respuesta + 0.3, V(-33.05, 3.08, 6.08), V(-12.8, -1.32, 7.6), 0, 44.5],
    // 3–5 · el otro bombero, con el guante aislante en las manos (las lupas, a la izquierda)
    [T.guante + 0.5, V(-32.7, 2.95, 6.4), V(-16.0, -0.95, 8.75), 0, 41],
    [T.aceite2, V(-32.55, 2.92, 6.48), V(-16.2, -0.95, 8.85), 0, 40.5],
    [T.mecanicos + 0.2, V(-32.45, 2.92, 6.52), V(-16.35, -0.95, 8.95), 0, 40.5],
    // 6 · vuelta al bombero del traje
    [T.y6 + 0.75, V(-32.95, 3.07, 6.2), V(-12.9, -1.32, 7.65), 0, 44.5],
    [T.dos6 + 0.4, V(-33.0, 3.07, 6.18), V(-12.7, -1.32, 7.6), 0, 44.5],
    // 7 · el móvil por delante; la cámara se aleja despacio
    [T.end + 1.5, V(-34.2, 3.6, 5.9), V(-11.5, -0.8, 7.4), 0, 46],
  ];
  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  return K;
}
