// CÁMARA de «¿Un pavo real?» (el formador de cortina, ficha de Adrián del LUNES 28, vídeo 1): UN DRON que no para, sin cortes (Hermite en
// pavoreal_real.js), siempre del lado protegido y mirando hacia el pinar: ni se pone de canto a la cola de agua ni se da la vuelta.
// Claves [t, posición, foco, desplazamiento vertical del foco en pantalla, fov], colgadas de las cues (T) y de los sucesos (TB): se adapta a la voz.
//  1 · desde arriba: pinar en llamas, la cola entera y la gasolinera; baja por la izquierda de la marquesina.   2 · detrás de TÚ, agachado.
//  3 · rebobinado: avanza hasta el aparato.  4 · el guante lo apoya; la manguera se hincha.  5 · abre la cola: el agua empuja al dron hacia atrás.
//  6 · la cola entera (180º).  7 · los nombres.  8 · la pregunta: retrocede y sube (A, B, C y el fuego nuevo).  9 · baja al poste.  10 · se aleja.
export function keysCamara(T, TB, V) {
  const K = [], lerp = (a, b, u) => a + (b - a) * u;
  // el foco lejano se trae a 9 m por su mismo rayo: los giros salen suaves entre lo cercano y lo lejano
  const k = (t, p, f, fov, despl = 0) => { const d = f.distanceTo(p), M = 9; K.push([t, p, d > M ? p.clone().addScaledVector(f.clone().sub(p).divideScalar(d), M) : f, despl, fov]); };
  // 1 · TODO de un vistazo; baja
  k(-0.7, V(-4.75, 16.6, 39.2), V(0.05, 1.8, 4.2), 50);
  k(0.55, V(-5.1, 14.7, 35.4), V(0, 1.95, 3.8), 50);
  k(T.solo - 0.2, V(-5.6, 11, 29), V(-0.1, 2.2, 3), 51);
  k(T.llama - 0.25, V(-5.7, 5, 19), V(-0.1, 2.7, 1), 54);
  // 2 · detrás de TÚ
  k(T.esta + 0.05, V(-4.15, 2.5, 11.9), V(0.15, 3, 0), 56);
  k(TB.reb0 + 0.15, V(-3.9, 2.1, 7.6), V(0.1, 2.3, 0), 56);
  // 3–4 · el aparato
  k(T.suelo - 0.38, V(-2.2, 1.5, 2.95), V(0.22, 0.55, 0.35), 50);
  k(T.das, V(-1.6, 1.32, 2.72), V(0.16, 0.5, 0.3), 50);
  k(TB.abre - 0.3, V(-1.85, 1.45, 4.0), V(0.08, 0.72, 0.2), 52);
  // 5–6 · abre la cola
  k(TB.abre + 0.68, V(-3.6, 2.9, 9.5), V(0, 2.9, 0), 57);
  k(TB.abre + 1.62, V(-5.3, 5.2, 16.8), V(0, 3, 0), 54);
  k(T.g180 + 0.25, V(-5.2, 8.6, 27.5), V(0, 3, 0), 51);
  // 7 · los nombres
  k(T.formador + 0.2, V(-7, 7, 22.5), V(-0.1, 3.7, 0), 51);
  k(T.es + 0.1, V(-5.6, 5.6, 19), V(0, 3.5, 0), 53);
  // 8 · la pregunta
  k(T.a - 0.45, V(-12, 24, 46), V(0.6, 1.2, 16), 54);
  k(T.comenta + 0.2, V(-10.5, 21, 46.5), V(0.3, 1.2, 17.5), 56);
  // 9 · el poste
  k(T.todo + 0.2, V(-11.15, 6.3, 24.6), V(-8.9, 3.6, 14.0), 50);
  k(T.temario + 0.12, V(-11.4, 4.3, 20.9), V(-9.45, 3.75, 14.5), 48);
  k(T.euros + 0.35, V(-10.35, 4.05, 20.35), V(-9.55, 3.72, 14.5), 48);
  // 10 · se aleja: el fuego nuevo delante y nadie en medio (vuelve a empezar)
  k(T.contigo + 0.2, V(-7.4, 13.2, 41), V(-1.6, 1.7, 14), 50);
  k(T.end + 0.3, V(-6, 17, 50), V(-0.5, 1.5, 15), 50);
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
