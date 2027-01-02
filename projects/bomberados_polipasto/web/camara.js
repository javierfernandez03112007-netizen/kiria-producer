// CÁMARA de «¡Con una mano!»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { LONA, DZ2, CAMION, mundoLona } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
// a dónde mira el dron: acimut (0 = −Z, 90 = +X) y altura, en grados
export function rumbo(p, az, el, M = 40) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [p[0] + M * Math.sin(a) * Math.cos(e), p[1] + M * Math.sin(e), p[2] - M * Math.cos(a) * Math.cos(e)]; }
// lo que se interpola es el rumbo y la altura de la mirada (en grados), no un punto lejano
const aRumbo = (p, f) => { const x = f[0] - p[0], y = f[1] - p[1], z = f[2] - p[2]; return [Math.atan2(x, -z) * 180 / Math.PI, Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI]; };
const mxn = (a, b, k) => a + (b - a) * k;
export function keysCamara(T, TB, S, V) {
  const K = [], pon = (t, p, f, fov, calma) => { const [az, el] = aRumbo(p, f); K.push([t, V(...p), V(az, el, 0), fov, calma]); }, k = (t, p, fov, q, px, py, calma = 1) => pon(t, p, foco(p, q, px, py, fov), fov, calma), m = (t, p, fov, q, calma = 1) => k(t, p, fov, q, 540, 960, calma);
  const pl = t => S.placa(t), L0 = mundoLona(LONA.s, (LONA.d0 + LONA.d1) / 2);      // la altura de la placa de abajo; el centro de la lona
  // 1 · EL GANCHO: ella en la esquina, él colgando sobre la avenida. Baja despacio, hacia la cuerda
  k(0, [26.35, 28.00, -0.50], 65.5, [29.60, 25.00, 0.35], 540, 1100);
  k(T.con1, [26.10, 27.35, 0.06], 61.5, [29.58, 25.28, 0.33], 540, 1095);
  // 2 · el truco: los cinco ramales enteros, de frente; la luz los recorre
  k(T.el2 + 0.10, [26.05, 26.62, 0.50], 52, [29.45, 25.80, 0.33], 540, 1000);
  m(TB.luz0, [26.20, 26.22, 0.74], 48, [29.40, 25.93, 0.37]);
  m(TB.luz1, [26.42, 26.10, 0.92], 48, [29.40, 25.90, 0.42]);
  // 3 · una T en cada ramal
  m(T.cada, [26.68, 26.24, 0.88], 48, [29.40, 25.98, 0.47]);
  m(T.una3, [26.86, 26.06, 1.06], 45, [29.40, 25.76, 0.52]);
  // 4 · la placa de abajo, de cerca: 2T, 3T, 4T; y, debajo, su cara
  const cerca = (t, x, dy, z, fov, px, py) => k(t, [x, pl(t) + dy, z], fov, [29.36, pl(t), 0.62], px, py);
  cerca(TB.dos + 0.05, 26.90, 0.24, 1.08, 41, 520, 850); cerca(TB.s3, 26.80, 0.14, 1.24, 40, 535, 860); cerca(T.cuatro2, 26.84, 0.24, 1.18, 40.5, 530, 850);
  // 5 · su mano; y con la luz, cuerda abajo, hasta él
  m(TB.mano + 0.25, [27.00, 26.52, 1.00], 34, [29.98, 26.27, 0.00]);
  m(TB.baja0 + 0.20, [26.94, 26.46, 1.12], 36, [29.86, 26.14, 0.12]);
  k(TB.baja1, [26.76, 25.72, 1.22], 43, [29.56, 25.12, 0.56], 540, 1090);
  // 6 · cinco a uno; se abre para verlos a los dos: cien kilos abajo, veinte en la mano
  k(TB.auno, [26.50, 25.76, 0.96], 49.5, [29.54, 25.28, 0.48], 540, 1075);
  k(TB.cien + 0.15, [26.02, 25.96, 0.70], 52, [29.62, 25.48, 0.30], 540, 1045);
  k(TB.veinte + 0.30, [25.86, 26.14, 0.36], 51.5, [29.66, 25.62, 0.22], 540, 1000);
  // 7 · llega arriba; el dron se aparta y aparece el otro aparejo
  m(TB.choca + 0.10, [25.90, 26.30, 0.16], 48, [29.72, 25.66, 0.14], 0.45);
  const P2 = (t, x, y, z, fov, q, c = 1, py = 1065) => k(t, [x, y, z + DZ2], fov, [q[0], q[1], q[2] + DZ2], 540, py, c);
  P2(mxn(TB.choca, TB.piano, 0.68), 23.50, 26.44, 2.50, 53, [29.70, 25.45, 1.98], 1, 990);
  // 8 · el piano, con el mismo aparejo
  P2(TB.piano + 0.15, 23.30, 26.24, 1.32, 54, [29.62, 25.06, 0.86]);
  P2(TB.dosc + 0.20, 24.10, 26.02, 1.02, 54, [29.60, 24.88, 0.50]);
  P2(TB.ct8 + 0.15, 24.66, 26.22, 0.78, 54, [29.60, 25.00, 0.48]);
  P2(TB.preg + 0.20, 24.55, 26.36, 0.40, 54.5, [29.64, 25.02, 0.34]);
  P2(TB.comenta + 0.12, 24.50, 26.34, 0.06, 54.5, [29.64, 25.00, 0.22], 0.6);
  // 9 · LA OFERTA, entera y de lado a lado; el dron no se para
  const of = (t, x, y, z, fov, px = 540, py = 1020, c = 1) => k(t, [x, y, z + LONA.s], fov, L0, px, py, c);
  // (baja con el rollo, renglón a renglón, y luego se acerca y se desplaza mientras se lee entera) li: un renglón de la lona, en unidades de su diseño (25,6 de alto)
  const li = (t, x, y, z, u, py, px = 540, c = 1) => k(t, [x, y, z + LONA.s], 54.5, mundoLona(LONA.s, LONA.d0 + u * LONA.ancho / 20.6), px, py, c);
  li(TB.cae9 + 0.20, 19.10, 23.90, 2.40, 4.3, 800, 512); li(TB.marca9 + 0.55, 18.75, 23.35, 1.95, 4.3, 850, 540, 0.9); li(TB.linea2, 18.20, 22.10, 1.10, 9.2, 950); li(mxn(TB.linea2, TB.precio, 0.55), 17.85, 21.20, 0.35, 11.2, 985); li(TB.precio + 0.30, 17.25, 20.45, 0.15, 12.8, 1010); li(TB.vuelve - 0.25, 18.55, 18.97, -2.45, 12.8, 1022, 540, 0.9); li(TB.vuelve, 18.63, 18.99, -2.52, 12.8, 1020, 542, 0.3);
  // 10 · la vuelta: sube por la pared, pasa por delante del piano, asoma a la avenida (el camión de la mudanza) y acaba donde empezó
  const v = f => mxn(TB.vuelve, T.end, f);
  k(v(0.25), [19.60, 23.20, -5.60], 55, [29.80, 24.60, DZ2 + 0.20], 600, 820);
  k(v(0.50), [22.60, 27.10, -1.90], 56, [29.90, 25.60, 0.10], 470, 700);
  k(v(0.76), [25.20, 28.25, -0.95], 57, [29.65, 25.20, 0.35], 520, 1000);
  K.sort((a, b) => a[0] - b[0]); const n = K.length, u = K[n - 1], c = q => q.slice(); K.unshift([u[0] - T.end, u[1], u[2], u[3], u[4]]); K.push(Object.assign(c(K[1]), { 0: K[1][0] + T.end }), Object.assign(c(K[2]), { 0: K[2][0] + T.end })); return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  const P = ['x', 'y', 'z'].map(c => e(k => k[1][c])); return { p: P, f: rumbo(P, e(k => k[2].x), Math.max(-86, e(k => k[2].y))), fov: e(k => k[3]), giro: e(k => k[2].z) };
}
