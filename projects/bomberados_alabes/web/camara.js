// Cámara de «¿Cóncavo o convexo?»: UNA toma que no para (Hermite en alabes_real.js). Claves [t, posición, foco,
// desplazamiento vertical del foco en pantalla, fov, arriba]. Todo colgado de las cues (T) y de los tiempos derivados (TL).
//  1 · DENTRO de la bomba: rozando los cantos de los álabes, el disco de suelo y la tapa de techo; los álabes vienen hacia la
//      cámara y le pasan por debajo («arriba» = el eje de la bomba, hacia la tapa).
//  2 · «este álabe»: encima del álabe 0, mirándolo de frente (como desde la calle); se inclina hacia su cara cóncava (A) y
//      pasa por encima a la convexa (B) cuando se oyen.
//  3 · sale con el agua mirando hacia atrás: por la voluta (antihorario), el conducto y la boca del costado del módulo; fuera
//      se aleja de la boca y rodea el módulo hasta delante de la tapa transparente, donde flota la mano.
//  4 a 5 · la mano; la tapa de cerca (las caras convexas empujan el agua); y la calle siguiendo el agua hasta el humo.
// H: { P(x, y, z) marco de la bomba → mundo, D(x, y, z) dirección, B(t) la cámara del tramo 2, salida() el camino de salida,
//      HP el centro de la mano (marco de la bomba), V }.
export function keysCamara(T, TL, H) {
  const { P, D, V } = H, K = [], Y = V(0, 1, 0);
  const k = (t, p, f, fov, up = Y, despl = 0) => K.push([t, p, f, despl, fov, up]);
  // 1 · dentro, a la izquierda del rodete (ángulo 180°), mirando hacia +Y (de donde vienen los álabes) y hacia el disco
  const Zp = D(0, 0, 1);
  k(-0.8, P(-0.192, -0.082, 0.128), P(-0.052, 0.07, 0.02), 76, Zp);
  k(1.0, P(-0.188, -0.068, 0.13), P(-0.05, 0.08, 0.02), 76, Zp);
  k(TL.a1, P(-0.176, -0.04, 0.136), P(-0.045, 0.09, 0.022), 76, Zp);
  // 2 · encima del álabe 0
  for (let i = 0; i <= 16; i++) { const t = TL.b0 + (TL.b1 - TL.b0) * i / 16, c = H.B(t); k(t, c.p, c.f, c.fov, c.up); }
  // 3 · la salida (camino generado) y fuera
  for (const c of H.salida()) k(c.t, c.p, c.f, c.fov, c.up);
  k(TL.c1 + 0.55, P(1.3, 0.0, 0.3), P(0.4, -0.22, 0.1), 58);
  k(TL.c1 + 1.3, P(2.4, 0.38, 1.15), P(0.15, -0.05, 0.25), 52);
  k(TL.mano0 + 0.2, P(1.95, 0.6, 2.75), P(0.3, 0.35, 0.8), 50);
  const HP = H.HP;
  k(T.beso3, P(0.36, 0.64, 3.12), P(HP.x - 0.08, HP.y - 0.12, HP.z - 0.3), 50);
  k(T.palma, P(0.34, 0.64, 3.1), P(HP.x - 0.05, HP.y - 0.12, HP.z - 0.3), 50);
  k(T.conbeso, P(0.3, 0.66, 3.08), P(HP.x - 0.04, HP.y - 0.1, HP.z - 0.3), 50);
  k(TL.morf0, P(0.32, 0.66, 3.06), P(HP.x + 0.02, HP.y - 0.12, HP.z - 0.35), 50);
  k(TL.vuela0 + 0.1, P(0.35, 0.64, 3.0), P(HP.x - 0.03, HP.y - 0.16, HP.z - 0.45), 50);
  // 5 · se acerca a la tapa (de lado, para ver las caras convexas) mientras el álabe vuela a su sitio
  k(TL.vuela1 + 0.3, P(0.74, 0.3, 1.12), P(0.02, -0.02, 0.0), 44);
  // … y se aleja hacia atrás (sin cortes, ~1 s): el agua corre por la manguera hasta la lanza y el chorro llega al humo
  k(TL.chorro + 0.3, V(-0.15, 1.75, 15.55), V(-0.45, 2.0, 7.2), 50);
  k(TL.chorro + 1.4, V(0.1, 1.85, 15.95), V(-0.3, 4.6, 4.0), 50);
  k(T.detras + 1.6, V(0.3, 2.0, 16.2), V(-0.2, 5.0, 3.6), 50);
  k(T.end + 0.6, V(0.75, 2.4, 16.45), V(0.0, 5.3, 3.0), 50);
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
