// Cámara de «¿Se para sola?»: UNA toma que no para (Hermite en electrobomba_real.js), con el mismo estilo que «¿Cóncavo o
// convexo?»: dentro de la máquina → sale con el agua → el garaje → la vida real. Claves [t, posición, foco, desplazamiento
// vertical del foco en pantalla, fov, arriba]. Todo colgado de las cues (T) y de los tiempos derivados (TL).
//  1 · DENTRO de la electrobomba, debajo del rodete, mirándolo desde abajo (arriba = hacia la ranura de salida); al oír
//      «garaje inundado» sale de espaldas por una ranura de la rejilla y se aleja: la bomba de pie en el suelo, bajo el agua.
//  2 · «sin agua»: sube, sale del agua (la niebla del agua es por fragmento: no hay salto) y se aleja de espaldas hasta el
//      fondo del garaje: la bomba en el agua, el coche, la columna con la regla, los tubos del techo y la rampa con la calle.
//  3 · el motor (rayos X): se acerca a la bomba desde arriba.
//  4 · 5 · el cable hasta la rampa (lejos), el garaje cerrado (sin ventilación); la bomba bajo el agua y la de superficie en la
//      rampa seca.
//  6 · «achique»: sube la rampa hasta la puerta, mirando fuera: la manguera echa el agua al imbornal; bomberos, autobomba,
//      vecinos al otro lado de la calle.
//  7 · 8 · 9 · baja la rampa y se mete en el agua junto a la bomba (rayos X): el rodete siempre igual, las flechas por el eje,
//      el manómetro; el nivel baja, la boya cae, clic, se para.
//  10 · sale otra vez rampa arriba hasta la calle (detrás va el móvil y la placa).
// H: { P(x, y, z) marco de la bomba → mundo, D(x, y, z) dirección del marco de la bomba en el mundo, B(x, y, z) un punto
//      relativo a la bomba en ejes del mundo, V, yR(z) altura de la rampa, SY, GY }.
export function keysCamara(T, TL, H) {
  const { P, D, B, V, yR, SY, GY } = H, K = [], Y = V(0, 1, 0);
  const k = (t, p, f, fov, up = Y, despl = 0) => K.push([t, p, f, despl, fov, up]);   // despl > 0: el foco, más abajo en pantalla
  const mezcla = (a, b, u) => a.clone().multiplyScalar(1 - u).addScaledVector(b, u).normalize();
  const X = D(1, 0, 0);                                  // hacia la ranura de salida
  // 1 · dentro, debajo del rodete
  k(-0.8, P(0.07, 0.074, 0.016), P(-0.006, 0.25, -0.006), 76, X);
  k(1.0, P(0.072, 0.077, 0.012), P(-0.008, 0.25, -0.004), 76, X);
  k(TL.c1 - 0.75, P(0.078, 0.084, 0.006), P(-0.012, 0.245, 0.0), 75, mezcla(X, Y, 0.15));
  // sale de espaldas por la ranura (centrada en el eje X del marco, a media altura de la ranura) mirando al interior
  k(TL.c1 - 0.35, P(0.105, 0.105, 0.0), P(-0.06, 0.2, 0.0), 72, mezcla(X, Y, 0.6));
  k(TL.c1, P(0.150, 0.123, 0.0), P(-0.08, 0.175, 0.0), 68, mezcla(X, Y, 0.9));
  k(TL.c1 + 0.35, P(0.42, 0.18, 0.0), P(0.0, 0.24, 0.0), 62);
  k(TL.c1 + 0.95, P(0.98, 0.27, 0.04), P(0.0, 0.33, 0.0), 58);
  // 2 · sube, sale del agua y se aleja de espaldas hasta el fondo del garaje, mirando la rampa (la calle, abajo de los rótulos)
  k(T.girando, B(-0.05, 0.98, -2.9), B(0.0, 0.55, 0.8), 60, Y, 0.1);
  k(TL.reve, B(-0.4, 1.0, -8.0), B(0.2, 0.9, 1.3), 62, Y, 0.2);
  k(T.final, B(-0.3, 1.05, -7.3), B(0.2, 0.9, 1.3), 62, Y, 0.2);
  // 3 · el motor: se acerca a la bomba desde arriba (rayos X); la bomba, en la mitad de abajo
  k(T.examen, B(-0.45, 1.2, -2.6), B(0.0, 0.4, 0.0), 56, Y, 0.3);
  k(T.motor, B(-0.6, 1.0, -1.2), B(0.0, 0.36, 0.0), 52, Y, 0.32);
  k(T.electrico + 0.2, B(-0.66, 0.98, -1.1), B(0.03, 0.36, 0.05), 52, Y, 0.32);
  // 4 · detrás de la bomba mirando la rampa: el cable sube lejos; el garaje cerrado
  k(T.lejos, B(-0.25, 1.3, -2.1), B(0.9, 1.25, 4.0), 60, Y, 0.1);
  k(T.ventilacion + 0.25, B(-0.2, 1.4, -2.3), B(0.5, 1.6, 3.5), 62, Y, 0.05);
  // 5 · la bomba bajo el agua; al pie de la rampa, la de superficie
  k(T.sumergible, B(0.35, 1.25, -1.45), B(0.0, 0.3, 0.05), 56, Y, 0.28);
  k(TL.pie, V(6.0, GY + 1.45, -12.4), V(5.3, yR(-8.2) + 0.25, -8.2), 58, Y, 0.1);
  // 6 · rampa arriba hasta la puerta, mirando fuera (la manguera echa el agua al imbornal; el bombero; los vecinos)
  k(TL.sube, V(6.0, yR(-7.0) + 1.5, -7.0), V(5.8, SY + 1.0, 1.5), 58, Y, 0.05);
  k(TL.puerta, V(6.0, SY + 1.7, -0.85), V(5.05, SY + 0.05, 3.75), 56);
  k(TL.baja0, V(5.98, SY + 1.68, -1.0), V(5.1, SY + 0.1, 3.7), 56);
  // 7 · rampa abajo y al agua, junto a la bomba (por su izquierda, lejos de la manguera y del cable)
  k(TL.baja0 + 0.65, V(6.0, yR(-6.5) + 1.4, -6.5), V(5.9, GY + 0.6, -14.0), 58, Y, 0.1);
  k(TL.x1 - 0.1, B(-1.05, 0.9, 1.1), B(0.0, 0.35, 0.0), 54, Y, 0.25);
  k(TL.x1 + 0.45, B(-0.98, 0.48, -0.8), B(0.0, 0.34, 0.0), 52, Y, 0.3);
  // 8 · 9 · junto a la bomba (rayos X), bajo el agua: el rodete, las flechas, el manómetro; el nivel baja y pasa por delante
  //     de la cámara; la boya cae y la corta
  k(T.entrada, B(-0.95, 0.48, -0.84), B(0.0, 0.34, 0.0), 52, Y, 0.3);
  k(T.bajas, B(-0.88, 0.5, -0.9), B(0.0, 0.4, 0.0), 50, Y, 0.28);
  k(T.falta, B(-0.95, 0.5, -0.85), B(-0.05, 0.34, 0.0), 52, Y, 0.3);
  k(T.boya, B(-1.0, 0.52, -0.75), B(-0.12, 0.34, 0.02), 52, Y, 0.3);
  k(T.vacio, B(-1.02, 0.55, -0.8), B(-0.06, 0.32, 0.0), 52, Y, 0.3);
  k(T.laB + 0.2, B(-1.04, 0.6, -0.84), B(-0.04, 0.32, 0.0), 52, Y, 0.3);
  // 10 · sale: rampa arriba hasta la calle; fuera sube y gira hacia la autobomba (el móvil y la placa, delante)
  k(TL.sale + 0.9, V(6.0, GY + 1.35, -12.2), V(6.0, SY + 1.2, 0.0), 58);
  k(TL.sale + 2.3, V(6.0, SY + 1.55, -0.6), V(6.6, SY + 0.9, 4.5), 56);
  k(TL.sale + 3.5, V(6.0, SY + 2.6, 0.75), V(9.0, SY + 0.9, 5.6), 54);
  k(T.end + 0.6, V(5.7, SY + 3.2, 1.0), V(9.6, SY + 0.8, 6.2), 52);
  // los focos lejanos, a 3 m como mucho en su misma dirección (así el Hermite del foco no se pasa de largo)
  for (const q of K) { const d = q[2].clone().sub(q[1]), L = d.length(); if (L > 3) q[2] = q[1].clone().addScaledVector(d, 3 / L); }
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
