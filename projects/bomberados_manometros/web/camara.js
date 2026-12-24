// Cámara de «¿Se ha roto?» (los tres relojes, ficha de Adrián del SÁBADO 26): UNA toma que no para (Hermite en
// manometros_real.js), como en «¿Cóncavo o convexo?», «¿Se para sola?» y «¿Se escapa el agua?». Claves [t, posición, foco,
// desplazamiento vertical del foco en pantalla, fov, arriba]. Todo colgado de las cues (T) y de los tiempos derivados (TL), así
// se adapta a la voz real.
//  1 · a ras del agua del depósito: el remolino y el mangote; sube por el mangote, por encima de la lona, hasta la bomba y
//      llega al reloj AZUL (a ≈ 0,6 m) cuando su aguja entra en el rojo («cero»).
//  2 · «¿se ha roto?»: el azul entero, girando despacio a su alrededor.
//  3 · «hay tres relojes»: se abre a la placa entera (a ≈ 1,2 m).
//  4 · «el verde» · 5 · «el morado»: se acerca a cada uno (a ≈ 0,9 m).
//  6 · «¿y el azul?»: vuelve al azul y se retira por el lado del mangote (rayos X), con el depósito abajo.
//  7 · «por eso baja de cero»: vuelve al azul (la zona roja); «¡no está roto!».
//  8–9 · gira hacia la acera: el bombero enseña el móvil ENTERO en la mano (teleobjetivo, a ≥ 2,5 m).
// H: { V, W (puntos del mundo: A, B, C, placa, racor, rim, vortex, movil…), altoMovil, bpEn (t → dónde está el del móvil) }.
export function keysCamara(T, TL, H) {
  const { V, W } = H, K = [], Y = V(0, 1, 0);
  const k = (t, p, f, fov, despl = 0, up = Y) => K.push([t, p, f, despl, fov, up]);   // despl > 0: el foco, más abajo en pantalla
  const ad = (p, x, y, z) => p.clone().add(V(x, y, z));
  const lerp = (a, b, u) => a + (b - a) * u;
  // 1 · a ras del agua (primer fotograma): el remolino y el mangote que entra en el agua; detrás, la bomba
  k(-0.7, V(4.04, 0.975, 7.54), V(3.27, 0.9, 6.84), 56, 0.2);
  k(0.75, V(3.9, 0.99, 7.38), V(3.18, 0.93, 6.73), 55, 0.17);
  const ta = Math.max(1.35, T.agua + 0.2);
  k(ta, V(3.47, 1.27, 7.0), ad(W.rim, 0, 0.02, 0), 54, 0.1);                       // sube por el mangote
  const tb = Math.max(ta + 0.55, T.aguja - 0.05);
  k(tb, V(3.0, 1.56, 6.44), V(2.05, 1.5, 5.67), 52, 0.04);                         // por encima de la lona: ya se ve el azul
  k(lerp(tb, T.cero, 0.55), V(2.55, 1.78, 5.93), W.A.clone(), 46, 0.04);
  k(T.cero + 0.08, V(2.3, 1.84, 5.78), W.A.clone(), 42, 0.07);                    // el azul, cuando la aguja entra en el rojo
  // 2 · ¿se ha roto?: el azul entero; gira despacio a su alrededor (de aquí al morado, siempre hacia la derecha: nunca se para)
  k(lerp(T.roto, T.comenta, 0.5), V(2.31, 1.855, 5.7), W.A.clone(), 41, 0.08);
  k(T.no + 0.1, V(2.34, 1.875, 5.61), ad(W.A, 0, 0, -0.01), 41, 0.08);
  k(T.final, V(2.4, 1.885, 5.54), ad(W.A, 0, 0, -0.02), 42, 0.08);
  // 3 · hay tres relojes: la placa entera
  k(T.tres + 0.05, V(2.64, 1.91, 5.5), ad(W.placa, 0, 0.0, 0.03), 46, 0.12);
  k(T.diferenciarlos + 0.3, V(2.92, 1.935, 5.41), ad(W.placa, 0, 0.0, 0.0), 48, 0.12);
  // 4 · el verde
  k(T.verde + 0.1, V(2.72, 1.95, 5.33), ad(W.B, 0, 0, 0), 46, 0.12);
  k(T.presion + 0.2, V(2.63, 1.965, 5.28), ad(W.B, 0, 0, -0.01), 45, 0.12);
  // 5 · el morado (arriba a la derecha)
  k(T.morado + 0.25, V(2.63, 2.01, 5.23), ad(W.C, 0, 0, 0), 45, 0.12);
  k(T.presion2 + 0.25, V(2.6, 2.03, 5.17), ad(W.C, 0, 0, -0.01), 44, 0.12);
  // 6 · ¿y el azul?: vuelve al azul (el manovacuómetro) y BAJA por el mangote en rayos X (el agua sube a la bomba): da la
  //     vuelta por encima del depósito (sin pararse) y 7 · «por eso baja de cero»: sube otra vez al azul (la zona roja)
  k(T.azul + 0.35, V(2.47, 1.87, 5.62), ad(W.A, 0, 0, 0), 43, 0.1);
  k(T.manovacuometro + 0.45, V(2.68, 1.82, 5.84), ad(W.A, 0, -0.02, 0.02), 46, 0.12);   // el azul, debajo del rótulo
  const tl = T.aspiracion + 0.23, tv = T.cero2 + 0.17;
  k(lerp(T.manovacuometro + 0.45, tl, 0.5), V(3.05, 1.55, 5.98), V(2.4, 1.02, 5.86), 52, 0.04);   // baja: el mangote que sale de la bomba
  k(tl, V(3.6, 1.32, 6.62), V(3.1, 0.9, 6.75), 54, 0.1);                          // encima del agua: el mangote entra en el agua
  k(lerp(tl, tv, 0.45), V(3.25, 1.62, 6.95), V(2.55, 1.3, 6.0), 50, 0.06);        // da la vuelta y mira el mangote subir a la bomba
  k(tv, V(2.42, 1.86, 5.7), ad(W.A, 0, 0, 0), 42, 0.08);                          // el azul: la zona roja; ¡no está roto!
  // 7→8 · se retira de la autobomba a plena luz (el panel, la esquina de la autobomba, la calle) y gira hacia la acera: el bombero
  //     del móvil sale de detrás de la autobomba y la cámara lo sigue hasta que se para; el foco de la retirada, lejos en su
  //     mismo rayo (el giro es más suave); el teleobjetivo, solo cuando ya está en el bombero (nunca un escaparate oscuro)
  { const P = V(4.2, 1.95, 5.5), F = ad(W.placa, 0, 0, 0);                         // ya lejos: el cuerpo de bomba entero, a plena luz
    k(T.detras - 0.25, P, P.clone().addScaledVector(F.clone().sub(P).normalize(), 2.8), 46, 0.1); }
  k(TL.bpE + 0.1, V(4.15, 1.93, 5.35), V(2.0, 1.3, 3.7), 52, 0.06);             // la esquina de la autobomba y el bombero que sale
  k(TL.bpE + 0.8, V(4.05, 1.88, 5.27), H.bpEn(TL.bpE + 0.8).add(V(0, 1.42, 0)), 40, 0.1);   // lo sigue por la acera
  // 8–9 · gira hacia la acera: el bombero enseña el móvil con la mano derecha, a un lado del cuerpo (teleobjetivo a ≥ 2,5 m; en
  //     cuadro, el móvil ENTERO, la mano y la manga; «frac»: el alto del móvil / el de la pantalla; con la placa, más abajo)
  const fovPara = (p, frac) => 2 * Math.atan(H.altoMovil / (2 * frac * p.distanceTo(W.movil))) * 180 / Math.PI;
  const kv = (t, p, frac, ys) => k(t, p, W.movil.clone(), fovPara(p, frac), (ys - 960) / 960);
  const dC = V(-0.27, 0.03, 1).normalize(), cm = (d, x, y) => W.movil.clone().addScaledVector(dC, d).add(V(x, y, 0));
  k(TL.bp1 + 0.25, V(3.86, 1.87, 5.22), V(4.15, 1.59, 2.05), 30, 0.1);          // parado: sube el móvil (aún plano medio, sin teleobjetivo)
  kv(TL.ph0 + 0.62, cm(2.88, 0.3, 0.12), 0.21, 1150);                            // el móvil ya arriba: ahora sí, se acerca
  kv(Math.max(T.examen + 0.55, TL.ph0 + 1.3), cm(2.74, 0.17, 0.07), 0.33, 1205);
  kv(Math.max(T.estudiado + 0.45, TL.ph0 + 1.9), cm(2.66, 0.11, 0.05), 0.36, 1225);
  kv(T.elite + 0.55, cm(2.6, 0.06, 0.03), 0.31, 1400);
  kv(T.end + 0.6, cm(2.47, -0.12, -0.01), 0.32, 1405);
  // los focos lejanos, a 3 m como mucho en su misma dirección (así el Hermite del foco no se pasa de largo)
  for (const q of K) { const d = q[2].clone().sub(q[1]), L = d.length(); if (L > 3) q[2] = q[1].clone().addScaledVector(d, 3 / L); }
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
