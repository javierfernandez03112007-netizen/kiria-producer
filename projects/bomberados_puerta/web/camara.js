// CÁMARA de «¡Pone TIRAR!»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function rumbo(p, az, el, M = 40) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [p[0] + M * Math.sin(a) * Math.cos(e), p[1] + M * Math.sin(e), p[2] - M * Math.cos(a) * Math.cos(e)]; }
const aRumbo = (p, f) => { const x = f[0] - p[0], y = f[1] - p[1], z = f[2] - p[2]; return [Math.atan2(x, -z) * 180 / Math.PI, Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI]; };
const mezT = (a, b, k) => a + (b - a) * k;
export function keysCamara(T, TB, S, V) {
  const K = [], pon = (t, p, f, fov, calma) => { const [az, el] = aRumbo(p, f); K.push([t, V(...p), V(az, el, 0), fov, calma]); }, k = (t, p, fov, q, px, py, calma = 1) => pon(t, p, foco(p, q, px, py, fov), fov, calma), m = (t, p, fov, q, calma = 1) => k(t, p, fov, q, 540, 960, calma);
  const a = (t, p, f, fov, calma = 1) => pon(t, p, f, fov, calma);                                // mirando a un punto
  // 1 · la portada: su cara, las dos placas TIRAR, el fuego y el vecino; el dron se abre un poco por la izquierda
  a(0, [-1.35, 1.35, 3.80], [0.15, 1.35, 0], 50, 0.34);      // (con poca calma: la bajada del bucle no rebota)
  a(T.empujan, [-1.72, 1.26, 4.20], [0.20, 1.34, 0.45], 51, 0.8);
  a(T.tirar, [-1.88, 1.58, 4.34], [0.25, 1.60, 0.20], 50, 0.42);
  // 2 · sube en vertical (entre la cola) y se va atrás: la cola entera, todos igual; al final, TU PLAZA
  a(TB.sube2 + 0.62, [-1.62, 4.60, 5.60], [0.20, 1.70, 0.5], 54);
  a(T.meta - 0.15, [0.20, 11.20, 15.60], [0.20, 1.00, 2.6], 60);
  a(T.todos + 0.15, [0.35, 12.60, 17.90], [0.05, 0.60, 4.5], 61);
  a(T.siempre - 0.25, [0.95, 11.90, 17.20], [0.10, 0.70, 4.4], 60);
  // 3 · baja por la derecha: ella se para, lee, coge… y TIRA
  a(TB.para - 0.32, [3.35, 5.60, 9.90], [0.55, 1.10, 1.1], 55);
  a(TB.lee + 0.02, [3.92, 2.55, 5.55], [0.60, 1.38, 0.5], 51);
  a(TB.coge + 0.10, [3.74, 1.72, 4.12], [0.62, 1.52, 0.35], 50);
  a(TB.tira + 0.30, [3.70, 1.66, 4.05], [0.55, 1.46, 0.45], 52);
  // 4 · se abre: él (de piedra), el agua, ella
  a(TB.fuerza, [3.92, 1.86, 5.05], [0.28, 1.34, 0.55], 50);
  a(TB.otra + 0.10, [4.02, 1.98, 5.42], [0.42, 1.34, 0.62], 48);
  a(TB.corre - 0.02, [4.06, 2.10, 5.72], [0.52, 1.34, 0.80], 47.5, 0.5);
  a(TB.corre + 0.80, [4.05, 3.75, 7.30], [-2.10, 1.30, 3.9], 43);
  // 5 · solo · uno contra uno · contra cinco
  a(T.solo + 0.10, [3.95, 4.45, 8.90], [-3.05, 1.35, 4.20], 36);
  a(T.otro + 0.05, [3.95, 4.55, 12.10], [-2.15, 1.25, 7.50], 41);
  a(T.cinco + 0.10, [2.10, 5.10, 21.60], [-1.85, 1.20, 12.0], 50);
  a(T.directo + 0.18, [1.85, 4.90, 22.00], [-1.80, 1.25, 12.0], 49);
  // 6 · el tótem de ella, entero: la cámara casi quieta, para leer (con calma: si no, cabecea)
  a(TB.prueba + 0.50, [3.02, 1.80, 16.60], [2.32, 1.24, 12.6], 50, 0.30);
  a(TB.mal, [2.88, 1.70, 16.32], [2.28, 1.23, 12.6], 49, 0.6);
  a(TB.toca[1] - 0.05, [2.92, 1.66, 16.10], [2.30, 1.24, 12.6], 49, 0.6);
  a(TB.dia - 0.06, [3.06, 1.68, 16.02], [2.36, 1.26, 12.6], 49, 0.25);
  // 7 · detrás del vecino de la manta, cada vez más cerca, hasta la farmacia; de lado: la placa no la tapa su cabeza
  const vec = t => { const R = S.rutaFarmacia; let n = 1; while (n < R.length - 1 && t > R[n][0]) n++; const u = Math.max(0, Math.min(1, (t - R[n - 1][0]) / (R[n][0] - R[n - 1][0]))); return [mezT(R[n - 1][1], R[n][1], u), 1.15, mezT(R[n - 1][2], R[n][2], u)]; };
  k(TB.dia + 0.30, [5.55, 2.30, 12.45], 41, vec(TB.dia + 0.30), 520, 1010);
  k(TB.dia + 0.74, [4.15, 1.98, 8.10], 41, vec(TB.dia + 0.74), 560, 1010);
  a(TB.empuja7 - 0.10, [3.55, 1.80, 5.75], [6.64, 1.52, 0.0], 41, 0.35);
  a(TB.mira7, [3.34, 1.74, 5.30], [6.64, 1.56, 0.0], 39);
  a(TB.comenta + 0.28, [3.40, 1.80, 5.42], [6.60, 1.62, 0.0], 39, 0.30);
  // 8 · 9 · la lona, entera: el dron no se para: cruza por delante, de derecha a izquierda, mirando siempre a su centro, y se acerca
  const LC = [3.40, 8.80, 0.62];
  a(T.marca + 0.44, [4.52, 7.75, 13.35], [3.62, 10.05, 0.6], 54.5, 0.9);
  a(T.marca + 0.84, [5.60, 9.45, 15.55], [3.40, 11.45, 0.6], 56, 0.5);      // la planta baja, fuera de cuadro: ahí, en «cambio», todo vuelve a como estaba al principio
  a(TB.cambio + 0.20, [5.75, 9.55, 15.55], [3.40, 11.45, 0.6], 56, 0.9);
  k(TB.precio, [4.60, 9.10, 15.30], 56, LC, 540, 975, 0.7);
  k(TB.juega, [2.05, 8.75, 14.60], 56, LC, 540, 958, 0.9);
  k(TB.casa - 0.05, [0.65, 8.70, 14.10], 56, LC, 545, 945, 0.3);
  // 10 · y a casa: por encima de la cola y abajo, delante de la puerta
  a(mezT(TB.casa, T.end, 0.40), [0.55, 7.45, 10.20], [1.15, 3.60, 0.4], 56);
  a(mezT(TB.casa, T.end, 0.72), [-1.10, 4.70, 5.55], [0.25, 1.75, 0.3], 53);
  // ------------------------------------------------ el bucle: la última clave, antes del 0; y las dos primeras, después del final
  K.sort((a, b) => a[0] - b[0]); const n = K.length, u = K[n - 1], c = q => q.slice(); K.unshift([u[0] - T.end, u[1], u[2], u[3], u[4]]); K.push(Object.assign(c(K[1]), { 0: K[1][0] + T.end }), Object.assign(c(K[2]), { 0: K[2][0] + T.end })); return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  const P = ['x', 'y', 'z'].map(c => e(k => k[1][c])); return { p: P, f: rumbo(P, e(k => k[2].x), Math.max(-86, e(k => k[2].y))), fov: e(k => k[3]) };
}
