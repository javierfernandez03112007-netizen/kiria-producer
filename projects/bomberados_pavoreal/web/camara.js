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
  k(T.solo + 0.35, V(-6.4, 9.4, 26.4), V(0.2, 2.4, 1.5), 53.5);
  k(T.llama - 0.25, V(-6.5, 5.6, 20), V(0.1, 2.8, 0), 54);
  // 2 · detrás de TÚ
  k(T.esta + 0.05, V(-4.4, 2.55, 12.3), V(0.1, 3, 0), 56);
  k(TB.reb0 + 0.12, V(-4.4, 2.1, 10.1), V(0.05, 2.35, 0), 56);
  // 3–4 · el aparato, cerca: es el plano de la foto de la ficha
  k(T.suelo - 0.38, V(-2.2, 1.45, 2.75), V(0.2, 0.52, 0.32), 49);
  k(T.das, V(-1.62, 1.1, 2.14), V(0.06, 0.3, 0.16), 45);
  k(TB.abre - 0.3, V(-1.85, 1.3, 3.35), V(0.04, 0.6, 0.15), 50);
  // 5–6 · abre la cola
  k(TB.abre + 0.68, V(-3.7, 2.9, 9.5), V(0, 2.9, 0), 57);
  k(TB.abre + 1.62, V(-5.9, 5.7, 17.8), V(0.1, 3.0, 0), 55);
  k(T.g180 + 0.25, V(-8.0, 12.3, 30.2), V(0.35, 3.1, 0), 54);
  k(T.ojo + 0.4, V(-9.2, 12.4, 30.0), V(0.35, 3.2, 0), 54);
  // 7 · los nombres: la cola entera, con el aparato a la vista por la izquierda de la marquesina
  k(T.formador + 0.2, V(-9.0, 10.9, 28.0), V(0.25, 3.4, 0), 53);
  k(T.es + 0.05, V(-7.5, 9.4, 25.9), V(0.15, 3.3, 0), 53);
  // 8 · la pregunta: de un tirón hacia atrás, y el fuego nuevo aparece debajo justo en «¡Fuego a tu espalda!»
  k(T.pavo2 + 0.1, V(-8.9, 13.8, 34), V(0.3, 2.4, 6), 53);
  k(T.fuego2 + 0.12, V(-11.0, 20.2, 42.8), V(0.6, 1.4, 14), 54);
  k(T.a - 0.45, V(-12, 24, 46.3), V(0.6, 1.2, 16), 54);
  k(T.comenta + 0.2, V(-10.5, 21, 46.5), V(0.3, 1.2, 17.5), 56);
  // 9 · el poste, centrado y entero de ancho (a 6,3 m de su cara)
  k(T.todo + 0.1, V(-11.6, 6.9, 27), V(-9.3, 3.7, 14.3), 50);
  k(T.temario + 0.05, V(-11.5, 4.5, 22.7), V(-9.6, 3.66, 14.7), 48);
  k(T.euros + 0.1, V(-10.55, 4.15, 21.9), V(-9.6, 3.86, 14.7), 48);
  k(T.mandaselo - 0.2, V(-10.35, 4.2, 22.3), V(-9.55, 3.86, 14.7), 48);
  k(T.mandaselo + 0.35, V(-9.8, 5.9, 25.8), V(-8.7, 3.4, 14.5), 48.5);
  // 10 · se aleja: el fuego nuevo delante y nadie en medio (vuelve a empezar)
  k(T.contigo + 0.2, V(-7.4, 13.2, 41), V(-1.6, 1.7, 14), 50);
  k(T.end + 0.3, V(-6, 17, 50), V(-0.5, 1.5, 15), 50);
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
