// Cámara de «¿Qué manguera subes?»: UNA toma que no para (Hermite en diametros_real.js). Claves [t, posición, foco,
// desplazamiento vertical del foco en pantalla (−: más arriba), fov]. Todo colgado de las cues (T), para que se ajuste solo
// cuando llegue la voz. Mundo: la fachada en z = 0 (el portal en x = 0, la balconera que echa humo encima del portal (x = 0, 2.º piso)),
// la autobomba de x −15,25 a −6,75 (trasera hacia +x), el hidrante en (1,6, 14,6), la otra acera de z 13,45 a 17.
// Siempre a ≥ 2,5 m de las personas (lo comprueba DBG.distancias()).
export function keysCamara(T, V) {
  const K = [
    // 1 · ALARMA: el humo sale por la balconera de encima del portal y los dos de la de 38 llegan corriendo (desde la otra acera, alta)
    // (arranca cerca: los curiosos de la panadería de cara, el humo arriba y los bomberos entrando por la izquierda; luego se abre)
    [-0.8, V(-2.1, 2.45, 8.9), V(-1.65, 3.95, 0.5), 0.0, 58],
    [0.9, V(-2.25, 2.55, 9.6), V(-1.55, 3.85, 0.5), 0.0, 58],
    [T.respuesta, V(-2.8, 2.9, 13.3), V(-1.3, 3.2, 0.5), 0.0, 60],
    // 2 · la de 70 enorme en primer plano, justo encima de ella: el hidrante (detrás) abre y se hincha hasta la autobomba
    [T.ojo + 0.35, V(-0.35, 0.62, 12.75), V(-10.0, 0.5, 7.9), 0.0, 56],
    [T.mejor + 0.4, V(-1.2, 0.75, 12.45), V(-10.8, 0.6, 7.6), 0.0, 56],
    // 3 · el de la de 25 corre con ella de la devanadera al portal (la cámara le acompaña, desde la calzada)
    [T.ligera, V(-0.9, 1.7, 6.9), V(-2.6, 1.6, 1.2), 0.0, 50],      // los curiosos le miran pasar (de cara)
    [T.menos - 0.3, V(2.6, 1.5, 8.8), V(0.4, 0.9, 1.6), 0.0, 52],
    // 4 · el de la de 45, inclinado, arrastrándola por la calzada (de lado)
    [T.d45 + 0.3, V(-1.5, 1.4, 11.6), V(-2.5, 1.5, 6.9), 0.0, 52],
    [T.cuesta + 0.3, V(-0.6, 1.4, 11.4), V(-1.6, 1.5, 6.8), 0.0, 52],
    // 5 · (rodea por la calzada al del hidrante) detrás del hidrante, que sigue girando la llave; la de 70 llena hasta la autobomba
    [(T.cuesta + T.d70) / 2 + 0.25, V(4.0, 2.1, 11.7), V(0.1, 1.3, 7.1), 0.0, 53],   // foco a medio giro: el paneo se reparte
    [T.d70 + 0.2, V(6.4, 2.5, 15.6), V(-4.5, 1.4, 11.4), 0.0, 52],
    [T.alimentacion + 0.4, V(6.0, 2.7, 15.6), V(-7.0, 1.5, 9.6), 0.0, 54],
    // 6 · los dos de la de 38 entran por el portal
    [T.equilibrio, V(3.3, 1.8, 8.6), V(-0.9, 1.55, 1.6), 0.0, 50],   // foco alto: el rótulo de la 38 no tapa la cabeza del de la punta
    [T.caudal6, V(2.9, 1.7, 5.4), V(-0.2, 1.2, 0.2), 0.0, 50],
    [T.ataque + 0.2, V(1.9, 1.75, 4.4), V(0.0, 1.35, -1.8), 0.0, 52],
    // 7 · la tabla: la calle entera, alta (lejos de los de la 45 y la 70)
    [T.intervencion + 0.7, V(7.0, 4.5, 13.0), V(-1.0, 3.2, 2.0), 0.0, 52],   // la grúa sube sin prisa (≤ 6 m/s)
    [T.dominarlo, V(5.4, 5.0, 15.0), V(-1.5, 4.2, 1.5), 0.0, 52],
    // 8 · detrás del móvil, la calle oscurecida, abriéndose despacio
    [T.end + 1.5, V(4.6, 5.6, 15.3), V(-1.5, 5.0, 1.2), 0.0, 54],
  ];

  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  return K;
}
