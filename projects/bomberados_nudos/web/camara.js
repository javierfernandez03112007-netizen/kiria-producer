// CÁMARA de «¡Se ata los cordones… y la cuerda, sin atar!»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { LONA, UNION } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
// a dónde mira el dron: acimut (0 = −Z, −90 = −X) y altura, en grados
export function rumbo(p, az, el, M = 40) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [p[0] + M * Math.sin(a) * Math.cos(e), p[1] + M * Math.sin(e), p[2] - M * Math.cos(a) * Math.cos(e)]; }
export function keysCamara(T, TB, S, V) {
  const K = [], r = (t, p, fov, az, el, calma = 1) => K.push([t, V(...p), V(...rumbo(p, az, el)), fov, calma]), k = (t, p, fov, q, px, py, calma = 1) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov, calma]), m = (t, p, fov, q, calma = 1) => k(t, p, fov, q, 540, 960, calma);      // m: mira a un punto
  const PE = [0.214, 0.303, -0.081], SG = [1.50, 0.03, -0.35], PT = [1.027, 0.01, -0.15], LO = [LONA.s, -(LONA.d0 + LONA.d1) / 2, 0.5], HC = [1.20, 0.80, -0.345];
  // 1 · él, los cordones y la punta suelta
  m(0, [2.95, 1.24, -0.14], 53, [0.35, 0.19, 0.04]);
  m(T.y1, [2.78, 1.17, -0.15], 52, [0.40, 0.17, 0.02]);
  m(T.le2 - 0.15, [2.36, 1.02, -0.12], 50, [0.45, 0.20, -0.02]);
  // 2 · el nudo del pecho · la cuerda, de vuelta en vuelta · los seguros, sin cerrar (y ella, al fondo, echa a correr)
  k(T.une - 0.05, [1.72, 0.84, -0.02], 44, PE, 560, 900);
  k(T.bombero + 0.25, [1.74, 0.85, -0.06], 44, PE, 545, 890);
  m(T.cuerda2 + 0.18, [2.05, 0.98, -0.28], 50, [1.12, 0.0, -0.32]);
  k(TB.corre + 0.15, [2.52, 0.95, -0.62], 57, SG, 400, 1330);
  k(T.seguros + 0.20, [2.56, 0.90, -0.72], 57, SG, 380, 1310);
  // 3 · la punta corre hacia el vacío, y el guante la clava · glups · la punta, arriba
  k(TB.cae + 0.10, [2.42, 0.62, -0.86], 52, [1.24, 0.01, -0.34], 520, 1120);
  k(TB.clava - 0.10, [2.18, 0.46, -0.78], 50, PT, 440, 1130);
  k(TB.clava + 0.18, [2.16, 0.48, -0.80], 50, PT, 420, 1180);
  m(TB.levanta + 0.12, [2.20, 0.70, -0.92], 50, [0.98, 0.50, -0.20]);
  m(TB.arriba + 0.12, [2.30, 1.02, -1.10], 48, [1.17, 0.88, -0.33]);
  // 4 · las tres formas, sobre el vacío · el ocho y ¡clac!
  m(TB.u1, [2.30, 1.02, -1.12], 47, [1.165, 0.79, -0.34]);
  m(TB.g1 + 0.2, [2.28, 1.00, -1.12], 46, [1.165, 0.77, -0.34]);
  m(TB.c1 + 0.02, [2.26, 0.99, -1.10], 45, [1.165, 0.76, -0.34]);
  m(TB.clac - 0.08, [2.12, 0.74, -0.86], 47, [1.42, 0.08, -0.33]);
  // 5 · por encima del borde y pared abajo, siguiendo el firme
  m(TB.asoma + 0.46, [2.36, 0.52, 0.42], 54, [1.10, -0.62, 0.02]);
  { const d = TB.llega - TB.asoma, y = u => -23.6 * u; for (const [u, h] of [[0.36, 0.13], [0.52, 0.36], [0.68, 0.64], [0.84, 0.88]]) m(TB.asoma + u * d, [2.45 + 0.3 * u, y(h) - 0.2, 1.35 + 0.35 * u], 56, [0.95, y(h) - 2.0 + 1.3 * u, 0.42]); }
  m(TB.llega, [3.15, -23.98, 1.80], 50, [0.95, -24.58, 0.62]);
  // 6 · dos cuerdas unidas · el rollo, bien atado
  k(TB.une + 0.10, [1.85, -22.72, 2.05], 44, UNION, 520, 900);
  k(TB.rollo - 0.25, [1.95, -22.74, 2.15], 44, UNION, 520, 880);
  m(TB.rollo + 0.60, [2.95, -23.35, 3.10], 52, [-0.35, -24.22, 0.5]);
  // 7 · sus botas: la puntita, sobre el vacío
  k(TB.vela + 0.10, [2.45, -24.90, 1.62], 46, [1.16, -25.36, 0.22], 560, 1150);
  m(TB.preg + 0.30, [2.86, -24.62, 2.12], 47, [1.00, -24.75, 0.55]);
  m(TB.tira - 0.05, [2.95, -24.40, 2.70], 50, [0.75, -24.60, 0.60]);
  // 8 · tira, y cae la oferta: el dron se separa
  m(TB.cae8 + 0.36, [0.60, -26.2, 9.2], 55, [-3.4, -26.8, 0.5]);
  m(TB.linea1 + 0.05, [-5.8, -31.0, 25.5], 56, [-8.6, -31.8, 0.5]);
  m(TB.linea2 + 0.35, [-9.4, -34.9, 39.0], 56, [-9.5, -35.4, 0.5]);
  k(TB.precio + 0.1, [-9.85, -35.6, 42.5], 56, LO, 512, 985);
  k(TB.vuelve - 0.1, [-9.70, -35.4, 42.0], 56, LO, 512, 985);
  // 9 · arriba otra vez: por cerca de la pared (ahí vuelve todo a su sitio) y hasta el borde
  { const d = T.end - TB.vuelve; m(TB.vuelve + 0.25 * d, [-3.6, -25.0, 24.0], 56, [-3.6, -23.0, 0.5]); m(TB.cambio, [3.2, -10.6, 11.0], 56, [0.2, -9.6, 0.2]); m(TB.vuelve + 0.64 * d, [5.0, -2.8, 5.6], 56, [0.3, -1.2, 0.2]); m(TB.vuelve + 0.82 * d, [4.0, 1.0, 1.30], 54, [0.25, 0.10, 0.05]); }
  // ------------------------------------------------ el bucle: la última clave, antes del 0; y las dos primeras, después del final
  K.sort((a, b) => a[0] - b[0]); const n = K.length, u = K[n - 1], c = q => q.slice(); K.unshift([u[0] - T.end, u[1], u[2], u[3], u[4]]); K.push(Object.assign(c(K[1]), { 0: K[1][0] + T.end }), Object.assign(c(K[2]), { 0: K[2][0] + T.end })); return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  return { p: ['x', 'y', 'z'].map(c => e(k => k[1][c])), f: ['x', 'y', 'z'].map(c => e(k => k[2][c])), fov: e(k => k[3]) };
}
