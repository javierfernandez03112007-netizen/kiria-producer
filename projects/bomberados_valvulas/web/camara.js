// Cámara de «¿Se escapa el agua?» (las 4 válvulas, ficha de Adrián del VIERNES 25): UNA toma que no para (Hermite en
// valvulas_real.js), como en «¿Cóncavo o convexo?» y «¿Se para sola?». Claves [t, posición, foco, desplazamiento vertical del
// foco en pantalla, fov, arriba]. Todo colgado de las cues (T) y de los tiempos derivados (TL), así se adapta a la voz real.
//  1 · a ras del asfalto, la boca de la manguera SUELTA mirando a cámara (primer fotograma = portada) y, al lado, la otra,
//      hinchada; la cámara corre entre las dos hasta la bifurcación colectora, en la toma exterior del cuerpo de bomba.
//  2 · «¿se escapa el agua?»: sube y se aparta hacia la calzada: la colectora y la suelta que se va (flechas fantasma).
//  3 · «la clave es la válvula»: el cuerpo de bomba trasero, abierto, entero.
//  4–7 · mariposa (las dos: cisterna y exterior) · bola · asiento · clapeta: se desliza de una a otra, a 1,2–2,3 m.
//  8 · vuelve a la colectora: rayos X desde arriba y detrás (las dos clapetas de las entradas).
//  9 · gira hacia la acera: el bombero enseña el móvil ENTERO en la mano (teleobjetivo, a ≥ 2,5 m).
// H: { V, W (puntos del mundo: col, cis, ext, bola, asi, cla, bomba, movil), Y }.
export function keysCamara(T, TL, H) {
  const { V, W } = H, K = [], Y = V(0, 1, 0);
  const k = (t, p, f, fov, despl = 0, up = Y) => K.push([t, p, f, despl, fov, up]);   // despl > 0: el foco, más abajo en pantalla
  const ad = (p, x, y, z) => p.clone().add(V(x, y, z));
  // 1 · la boca de la suelta, a ras del suelo; luego corre entre las dos mangueras hasta la colectora
  k(-0.7, V(9.3, 0.122, 4.762), V(8.0, 0.072, 4.752), 58);
  k(1.0, V(9.0, 0.118, 4.756), V(7.8, 0.076, 4.748), 57);
  const t3 = Math.max(1.9, T.suelta - 0.2), t4 = Math.max(t3 + 0.6, T.suelta + 0.45);    // sin parar: de la portada a la colectora
  k(t3, V(5.75, 0.6, 4.6), ad(W.col, 0.4, -0.05, 0.05), 54);
  k(t4, V(4.2, 1.16, 4.72), ad(W.col, 0.1, 0.0, 0.05), 52, 0.05);
  // 2 · la pregunta: sube y se aparta hacia la calzada; la colectora a la izquierda y la suelta que se va hacia la derecha
  k(Math.max(t4 + 0.8, T.escapa + 0.45), V(4.35, 1.9, 7.3), V(2.95, 0.72, 5.0), 56, 0.12);
  k(T.final - 0.2, V(4.7, 2.15, 7.85), V(3.1, 0.62, 5.05), 56, 0.12);
  // 3 · la clave es la válvula: el cuerpo de bomba entero (abierto)
  k(T.valvula, V(5.35, 2.0, 6.2), ad(W.bomba, 0.1, -0.1, 0.05), 54, 0.06);
  k(T.hay + 0.3, V(4.3, 1.95, 5.5), ad(W.bomba, 0.0, 0.1, 0.0), 50, 0.04);     // dentro del hueco: ya no se ve la calle
  // 4 · mariposa: las dos (arriba la de la cisterna, abajo la de la aspiración exterior)
  const mm = W.cis.clone().lerp(W.ext, 0.5);
  k(T.mariposa + 0.15, V(4.05, 1.8, 5.66), ad(mm, 0.0, 0.0, 0.0), 50, 0.12);
  k(T.vuelta, V(3.92, 1.78, 5.6), ad(mm, 0.0, 0.0, 0.0), 50, 0.12);
  k(T.bola - 0.25, V(3.6, 1.8, 5.32), ad(mm, 0.0, 0.03, -0.2), 50, 0.1);
  // 5 · bola
  k(T.maneral, V(2.95, 1.9, 5.02), ad(W.bola, 0.0, 0.02, 0.02), 50, 0.12);
  k(T.cerrada + 0.25, V(2.87, 1.88, 4.94), ad(W.bola, 0.0, 0.02, -0.01), 50, 0.12);
  // 6 · asiento
  k(T.husillo, V(2.93, 2.0, 5.93), ad(W.asi, 0.0, 0.08, 0.0), 50, 0.12);
  k(T.lento + 0.05, V(2.85, 2.02, 5.86), ad(W.asi, 0.0, 0.08, -0.01), 50, 0.12);
  // 7 · clapeta
  k(T.clapeta + 0.4, V(2.95, 2.43, 5.0), ad(W.cla, 0.0, 0.0, 0.0), 50, 0.12);
  k(T.abre + 0.2, V(2.92, 2.42, 4.97), ad(W.cla, 0.0, 0.0, 0.0), 50, 0.12);
  k(T.sentido + 0.35, V(2.86, 2.4, 4.92), ad(W.cla, 0.0, 0.0, -0.01), 50, 0.12);
  // 8 · vuelve a la colectora: desde arriba y detrás (rayos X)
  k(T.colectora + 0.1, V(3.5, 1.9, 4.95), ad(W.col, 0.1, 0.0, 0.0), 50, 0.08);
  k(T.vuelve, V(3.38, 1.82, 4.9), ad(W.col, 0.08, 0.0, 0.0), 50, 0.08);
  k(Math.max(T.vuelve + 0.5, T.necesitas - 0.35), V(3.55, 1.86, 4.82), ad(W.col, 0.12, 0.0, -0.02), 50, 0.08);
  // 9 · gira hacia la acera: el bombero enseña el móvil con la mano derecha, a un lado del cuerpo (teleobjetivo a ≥ 2,5 m; en
  //     cuadro, el móvil ENTERO, la mano y la manga; «frac»: el alto del móvil / el de la pantalla; con la placa, más abajo)
  const fovPara = (p, frac) => 2 * Math.atan(H.altoMovil / (2 * frac * p.distanceTo(W.movil))) * 180 / Math.PI;
  const kv = (t, p, frac, ys) => k(t, p, W.movil.clone(), fovPara(p, frac), (ys - 960) / 960);
  const dC = V(-0.27, 0.03, 1).normalize(), cm = (d, x, y) => W.movil.clone().addScaledVector(dC, d).add(V(x, y, 0));
  kv(T.necesitas + 0.55, cm(2.85, 0.3, 0.12), 0.17, 1150);
  kv(Math.max(T.libros + 0.25, T.necesitas + 1.3), cm(2.7, 0.16, 0.06), 0.34, 1215);
  kv(T.elite - 0.1, cm(2.66, 0.12, 0.05), 0.36, 1225);
  kv(T.elite + 0.6, cm(2.62, 0.08, 0.03), 0.3, 1400);
  kv(T.end + 0.6, cm(2.48, -0.12, -0.01), 0.31, 1405);
  // los focos lejanos, a 3 m como mucho en su misma dirección (así el Hermite del foco no se pasa de largo)
  for (const q of K) { const d = q[2].clone().sub(q[1]), L = d.length(); if (L > 3) q[2] = q[1].clone().addScaledVector(d, 3 / L); }
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
