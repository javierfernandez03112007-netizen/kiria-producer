// La cámara de «¿Cuándo es ácido?»: UNA sola cámara que no para (curva Hermite por estas llaves), sin cortes.
// Cada llave: [t, posición, foco, desplazamiento del foco en pantalla (fracción de media altura; < 0 lo sube), fov].
// Los tiempos son los de las cues (tiempos.json): al llegar la voz real, la cámara se reajusta sola.
// Marco: patio de naves a lo largo de X; la fachada cercana en z = 0 (mira a +Z); el palé de bidones contra ella
// (z 0,3–1,5) y, delante, el bidón volcado (eje a lo largo de Z, la boca hacia +Z); el bombero del traje, agachado en
// (2,05; 3,42) mirando a −X, con la tira en el charco; la autobomba al fondo (x 8–17). La cámara mira hacia +X desde
// x ≈ −19…−21: siempre a más de 18 m de las personas. Primero, teleobjetivo sobre el bidón; luego se abre hasta el
// bombero (las opciones, abajo), se abre más con las tarjetas (autobomba y curiosos al fondo) y vuelve al bombero.
export function keysCamara(T, V) {
  const K = [
    // 1 · ALARMA: el bidón volcado y el chorro, en teleobjetivo
    [-1.0, V(-18.6, 2.0, 5.1), V(0.33, 0.28, 2.12), -0.12, 9.4],
    [0.0, V(-18.65, 2.01, 5.12), V(0.35, 0.28, 2.14), -0.12, 9.6],
    [T.desconocido, V(-18.9, 2.1, 5.2), V(0.45, 0.28, 2.3), -0.15, 11.0],
    // … y se abre hasta el bombero agachado junto al charco
    [T.acido1, V(-19.3, 2.3, 5.35), V(0.75, 0.3, 2.65), -0.24, 14.0],
    // 2 · las cuatro opciones (abajo) con el bidón, el charco y el bombero arriba
    [T.opC, V(-19.8, 2.6, 5.55), V(0.9, 0.3, 2.72), -0.36, 17.5],
    [T.respuesta + 0.3, V(-20.1, 2.72, 5.65), V(1.0, 0.3, 2.78), -0.36, 18.5],
    // 3–4 · las tarjetas (abajo); la cámara se abre: la autobomba y los curiosos al fondo
    [T.julios, V(-20.8, 3.2, 5.95), V(1.7, 0.55, 3.0), -0.34, 25],
    [T.sublimacion + 0.2, V(-21.0, 3.35, 6.05), V(1.9, 0.6, 3.1), -0.34, 26],
    // 5 · más cerca: la lupa sobre la tira (a la izquierda) y el bombero (a la derecha)
    [T.d5, V(-19.9, 2.6, 5.6), V(0.6, 0.3, 2.45), -0.27, 15.5],
    [T.siete5 + 0.5, V(-19.85, 2.58, 5.58), V(0.55, 0.3, 2.42), -0.27, 15],
    // 6 · el móvil por delante; la cámara se aleja despacio
    [T.end + 1.5, V(-21.0, 3.2, 6.0), V(1.4, 0.5, 2.9), -0.2, 22],
  ];
  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  return K;
}
