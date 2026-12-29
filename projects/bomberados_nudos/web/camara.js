// CÁMARA de «¡Se ata los cordones… y la cuerda, sin atar!»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { LONA, UNION, FORMAS } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
// a dónde mira el dron: acimut (0 = −Z, −90 = −X) y altura, en grados
export function rumbo(p, az, el, M = 40) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [p[0] + M * Math.sin(a) * Math.cos(e), p[1] + M * Math.sin(e), p[2] - M * Math.cos(a) * Math.cos(e)]; }
// lo que se interpola es el rumbo y la altura de la mirada (en grados), no un punto lejano: mirando casi a plomo, un punto lejano le daba la vuelta a la imagen
const aRumbo = (p, f) => { const x = f[0] - p[0], y = f[1] - p[1], z = f[2] - p[2]; return [Math.atan2(x, -z) * 180 / Math.PI, Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI]; };
export function keysCamara(T, TB, S, V) {
  const K = [], pon = (t, p, f, fov, calma) => { const [az, el] = aRumbo(p, f); K.push([t, V(...p), V(az, el, 0), fov, calma]); }, r = (t, p, fov, az, el, calma = 1) => K.push([t, V(...p), V(az, el, 0), fov, calma]), k = (t, p, fov, q, px, py, calma = 1) => pon(t, p, foco(p, q, px, py, fov), fov, calma), m = (t, p, fov, q, calma = 1) => k(t, p, fov, q, 540, 960, calma);      // m: mira a un punto
  const PE = [0.214, 0.303, -0.081], SG = [1.50, 0.03, -0.35], PT = [1.027, 0.01, -0.15], LO = [LONA.s, -(LONA.d0 + LONA.d1) / 2, 0.5], HC = FORMAS.p, BD = [1.74, -24.56, 0.85], HE = [0.99, -24.46, 0.98];      // BD: la bota derecha, sacada hacia el dron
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
  // 3 · la punta corre hacia el vacío, y el guante la clava justo en el borde (el dron, bajo y sobre la línea del borde: a la izquierda el abismo, a la derecha la coronación) · glups · la punta, arriba
  k(TB.cae + 0.10, [2.42, 0.64, -0.46], 55, [1.20, 0.01, -0.28], 540, 1370);
  k(TB.clava - 0.14, [2.20, 0.45, 0.08], 55, PT, 480, 1440);
  k(TB.clava + 0.32, [2.19, 0.45, 0.06], 55, PT, 465, 1440);
  k(TB.arriba - 0.10, [2.34, 0.78, -0.48], 52, HC, 360, 960);
  // 4 · las tres formas, sobre el valle, y ella en tres cuartos · el ocho y ¡clac!
  k(TB.u0, [2.44, 0.93, -0.68], 50, HC, 335, 850);
  k(TB.u1, [2.44, 0.92, -0.70], 49, HC, 335, 840);
  k(TB.g1 + 0.2, [2.42, 0.91, -0.70], 48, HC, 335, 840);
  k(TB.c1 + 0.02, [2.40, 0.90, -0.70], 47, HC, 335, 840);
  m(TB.clac - 0.08, [2.12, 0.74, -0.80], 47, [1.42, 0.08, -0.33]);
  // 5 · por encima del borde y CUERDA ABAJO, con él a la vista desde el primer instante: diminuto en la otra punta, y crece. Se mira hacia −X y casi a plomo: la pared a la derecha y el fondo del valle a la izquierda
  m(TB.asoma + 0.16, [2.52, 1.02, -0.36], 54, [1.12, -0.95, 0.06]);
  k(TB.asoma + 0.52, [1.92, 0.62, 0.62], 60, HE, 520, 1230);
  { const d = TB.llega - TB.asoma - 0.52, a = TB.asoma + 0.52; k(a + 0.36 * d, [1.66, -5.8, 0.66], 60, HE, 520, 1230); k(a + 0.66 * d, [2.02, -15.2, 0.72], 57, HE, 530, 1190); k(a + 0.86 * d, [2.76, -21.8, 0.58], 53, HE, 540, 1090); }
  k(TB.llega + 0.10, [3.28, -24.02, 0.44], 50, HE, 540, 960);
  // 6 · dos cuerdas unidas · el rollo, bien atado (la pared a la derecha, el valle a la izquierda)
  k(TB.une + 0.05, [2.02, -23.16, 0.33], 46, UNION, 610, 800);
  k(TB.rollo - 0.22, [2.00, -23.18, 0.35], 46, UNION, 620, 780);
  m(TB.rollo + 0.55, [2.72, -23.50, 0.62], 52, [0.35, -24.12, 0.86]);
  // 7 · su bota, hacia el dron y sobre el vacío: el cordón suelto y su puntita
  k(TB.botas + 0.35, [2.86, -24.02, 0.52], 52, BD, 545, 1060);
  k(TB.preg, [2.82, -24.04, 0.53], 50, BD, 545, 1060);
  k(TB.preg + 0.52, [2.90, -24.00, 0.60], 50, BD, 545, 1075);
  m(TB.comenta, [3.50, -24.0, 2.5], 53, [0.95, -24.45, 0.85]);
  m(TB.tira - 0.16, [2.55, -24.7, 8.4], 58, [-1.6, -24.9, 0.6]);
  // 8 · tira, y cae la oferta: entera a lo ancho desde el primer instante
  m(TB.cae8, [0.35, -25.6, 14.4], 62, [-4.2, -26.0, 0.5]);
  m(TB.cae8 + 0.48, [-1.9, -26.9, 17.2], 60, [-4.1, -27.3, 0.5]);
  m(TB.linea2, [-3.6, -29.2, 18.6], 57, [-4.0, -29.4, 0.5]);
  k(TB.precio + 0.1, [-4.0, -29.95, 18.8], 56, LO, 512, 985);
  k(TB.vuelve - 0.05, [-3.9, -29.8, 18.5], 56, LO, 512, 985);
  // 9 · arriba otra vez, siguiendo la cuerda, y pegado a la pared: el valle entero; por el camino (en lo alto de la pared, donde no se ve ni su sitio de abajo ni el de arriba) vuelve todo a como estaba
  { const d = T.end - TB.vuelve; m(TB.vuelve + 0.11 * d, [0.2, -28.9, 15.2], 56, [-4.6, -29.2, 0.5]); m(TB.vuelve + 0.20 * d, [3.6, -26.6, 9.6], 56, [-5.2, -27.8, 0.8]); m(TB.vuelve + 0.295 * d, [5.0, -22.2, 4.6], 56, [-8, -22.8, 2.6]); m(TB.vuelve + 0.375 * d, [4.75, -16.2, 2.5], 56, [-8, -16.6, 4.0]); m(TB.cambio, [4.35, -11.0, 1.7], 56, [-6, -11.4, 3.5]); m(TB.vuelve + 0.62 * d, [3.85, -5.0, 1.15], 56, [-4, -4.4, 2.1]); m(TB.vuelve + 0.80 * d, [3.35, -0.2, 0.62], 55, [0.2, -0.30, 0.25]); }
  // ------------------------------------------------ el bucle: la última clave, antes del 0; y las dos primeras, después del final
  K.sort((a, b) => a[0] - b[0]); const n = K.length, u = K[n - 1], c = q => q.slice(); K.unshift([u[0] - T.end, u[1], u[2], u[3], u[4]]); K.push(Object.assign(c(K[1]), { 0: K[1][0] + T.end }), Object.assign(c(K[2]), { 0: K[2][0] + T.end })); return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  const P = ['x', 'y', 'z'].map(c => e(k => k[1][c])); return { p: P, f: rumbo(P, e(k => k[2].x), Math.max(-86, e(k => k[2].y))), fov: e(k => k[3]) };
}
