// CÁMARA de «¡Se ata los cordones… y la cuerda, sin atar!»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { NOVATO, SEGURO, MONTON, COLGADO, LONA } from './sitios.js';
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
  m(0, [2.95, 1.24, -0.14], 53, [0.35, 0.19, 0.04]);
  m(T.end * 0.5, [2.90, 1.22, -0.13], 53, [0.36, 0.19, 0.04]);
  // ------------------------------------------------ el bucle: la última clave, antes del 0; y las dos primeras, después del final
  K.sort((a, b) => a[0] - b[0]); const n = K.length, u = K[n - 1], c = q => q.slice(); K.unshift([u[0] - T.end, u[1], u[2], u[3], u[4]]); K.push(Object.assign(c(K[1]), { 0: K[1][0] + T.end }), Object.assign(c(K[2]), { 0: K[2][0] + T.end })); return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  return { p: ['x', 'y', 'z'].map(c => e(k => k[1][c])), f: ['x', 'y', 'z'].map(c => e(k => k[2][c])), fov: e(k => k[3]) };
}
