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
  // 1 · TODO de un vistazo; baja abriéndose a la izquierda, que la marquesina no tape la cola
  k(-0.7, V(-4.6, 16.4, 38.6), V(0.05, 1.9, 4.2), 50);
  k(0.55, V(-5.1, 14.6, 35.0), V(0.15, 2.05, 3.8), 51);
  k(T.gasolina + 0.55, V(-5.6, 12.35, 31.3), V(0.6, 2.1, 3.4), 54.5);   // GASOLINA entera en cuadro mientras se dice y la recorre el brillo
  k(T.solo + 0.55, V(-7.1, 10.1, 26.9), V(0.25, 2.35, 1.7), 53.8);
  k(T.llama - 0.15, V(-6.9, 5.6, 20), V(0.1, 2.8, 0), 54);
  // 2 · detrás de TÚ
  k(T.esta + 0.05, V(-6.4, 2.55, 12.6), V(0.1, 3, 0), 56);
  k(TB.reb0 + 0.12, V(-6.2, 2.1, 10.4), V(0.05, 2.35, 0), 56);
  // 3–4 · el aparato, cerca: es el plano de la foto de la ficha
  k(T.suelo - 0.38, V(-2.5, 1.5, 2.8), V(0.2, 0.52, 0.32), 49);
  k(T.das, V(-1.65, 1.12, 2.2), V(0.06, 0.3, 0.16), 45);
  k(TB.abre - 0.18, V(-2.06, 1.28, 3.02), V(0.05, 0.58, 0.15), 48.5);
  // 5–6 · abre la cola
  k(TB.abre + 0.74, V(-4.0, 2.85, 9.7), V(0, 2.85, 0), 57);
  k(TB.abre + 1.62, V(-5.6, 6.2, 18.6), V(0.2, 3.0, 0.6), 55);
  k(T.g180 + 0.25, V(-4.6, 13.2, 34.1), V(0.9, 2.4, 4.5), 54);
  k(T.ojo + 0.4, V(-5.1, 14.5, 33.7), V(0.9, 2.5, 4.2), 54);   // sigue subiendo mientras vuelve: así no se para en el «180»
  // 7 · los nombres: la cola entera entre el fuego y la gasolinera
  k(T.formador + 0.2, V(-5.25, 13.0, 31.7), V(0.9, 2.8, 3.6), 53);
  k(T.es + 0.05, V(-5.2, 11.6, 30), V(0.8, 2.9, 3), 52);
  // 8 · la pregunta: de un tirón hacia atrás, y el fuego nuevo aparece debajo justo en «¡Fuego a tu espalda!»
  k(T.pavo2 - 0.05, V(-7.4, 14.3, 34.2), V(0.35, 2.3, 7), 53.3);
  k(T.fuego2 + 0.12, V(-10.9, 20.1, 42.2), V(0.55, 1.45, 15.0), 53.9);
  k(T.fuego2 + 0.95, V(-11.6, 23.6, 45.6), V(0.6, 1.25, 17.6), 54);
  k(T.a - 0.45, V(-11.8, 25.4, 46.4), V(0.6, 1.2, 18.4), 54);
  k(T.elite - 0.35, V(-11.3, 23.6, 46.4), V(0.4, 1.2, 18.6), 55);
  // 9 · el poste, centrado y entero de ancho (a 6,3 m de su cara)
  k(T.elite + 0.5, V(-12.45, 15.4, 36.5), V(-6.6, 5.0, 16.7), 52.5);
  k(T.todo, V(-13.3, 8.0, 28.2), V(-10.7, 3.5, 14.45), 50);
  k(T.temario + 0.17, V(-13.1, 4.7, 22.9), V(-11.25, 3.75, 14.7), 48);
  k(T.euros + 0.0, V(-12.4, 4.2, 22.0), V(-11.3, 3.86, 14.7), 48);
  k(T.mandaselo - 0.3, V(-12.1, 4.35, 22.4), V(-11.2, 3.83, 14.7), 48);
  k(T.mandaselo + 0.45, V(-10.6, 7.6, 29.4), V(-8.6, 3.2, 14.7), 49.6);
  // 10 · se aleja: el fuego nuevo delante y nadie en medio (vuelve a empezar)
  k(T.contigo - 0.1, V(-7.6, 13.0, 40.6), V(-1.8, 1.7, 14), 50);
  k(T.end + 0.3, V(-6, 18.4, 51), V(-0.5, 1.5, 15.6), 50);
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
