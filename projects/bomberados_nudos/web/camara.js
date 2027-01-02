// CÁMARA de «¡Se ata los cordones… y la cuerda, sin atar!»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { LONA, UNION, FORMAS } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
// MIRANDO CASI A PLOMO (la bajada): aquí «arriba» en la imagen es −X (a lo largo de la pared) y no Y; el dron se ladea lo justo (giro, en grados) para que la pared quede a la derecha y el valle a la izquierda. → [acimut, altura, giro]
export function plomo(p, q, px, py, fov) {
  const n = v => { const l = Math.hypot(...v); return v.map(a => a / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sin = (u, f) => n(u.map((c, i) => c - d(u, f) * f[i])), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(1, nx, ny), h = n([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
  let f = h, U, D; for (let i = 0; i < 40; i++) { U = sin([-1, 0, 0], f); D = x(f, U); f = n(h.map((c, j) => c * N - D[j] * nx - U[j] * ny)); } U = sin([-1, 0, 0], f); const U0 = sin([0, 1, 0], f), D0 = x(f, U0); return [Math.atan2(f[0], -f[2]) * 180 / Math.PI, Math.asin(f[1]) * 180 / Math.PI, Math.atan2(-d(U, D0), d(U, U0)) * 180 / Math.PI];
}
// a dónde mira el dron: acimut (0 = −Z, −90 = −X) y altura, en grados
export function rumbo(p, az, el, M = 40) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [p[0] + M * Math.sin(a) * Math.cos(e), p[1] + M * Math.sin(e), p[2] - M * Math.cos(a) * Math.cos(e)]; }
// lo que se interpola es el rumbo y la altura de la mirada (en grados), no un punto lejano: mirando casi a plomo, un punto lejano le daba la vuelta a la imagen
const aRumbo = (p, f) => { const x = f[0] - p[0], y = f[1] - p[1], z = f[2] - p[2]; return [Math.atan2(x, -z) * 180 / Math.PI, Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI]; };
export function keysCamara(T, TB, S, V) {
  const K = [], pon = (t, p, f, fov, calma) => { const [az, el] = aRumbo(p, f); K.push([t, V(...p), V(az, el, 0), fov, calma]); }, r = (t, p, fov, az, el, calma = 1) => K.push([t, V(...p), V(az, el, 0), fov, calma]), k = (t, p, fov, q, px, py, calma = 1) => pon(t, p, foco(p, q, px, py, fov), fov, calma), m = (t, p, fov, q, calma = 1) => k(t, p, fov, q, 540, 960, calma), ab = (t, p, fov, q, px, py, calma = 1) => { const [az, el, gi] = plomo(p, q, px, py, fov); K.push([t, V(...p), V(az, el, gi), fov, calma]); };      // m: mira a un punto · ab: hacia abajo
  const PE = [0.214, 0.303, -0.081], SG = [1.50, 0.03, -0.35], PT = [1.027, 0.01, -0.15], LO = [LONA.s, -(LONA.d0 + LONA.d1) / 2, 0.5], HC = FORMAS.p, BD = [1.74, -24.56, 0.85], HE = [0.99, -24.46, 0.98];      // BD: la bota derecha, sacada hacia el dron
  // 1 · él, los cordones y la punta suelta
  m(0, [2.95, 1.24, -0.14], 53, [0.35, 0.19, 0.04]);
  m(T.y1, [2.78, 1.17, -0.15], 52, [0.40, 0.17, 0.02]);
  m(T.le2 - 0.15, [2.36, 1.02, -0.12], 50, [0.45, 0.20, -0.02]);
  // 2 · el nudo del pecho · la cuerda, de vuelta en vuelta · los seguros, sin cerrar (y ella, al fondo, echa a correr)
  k(T.une - 0.05, [1.74, 0.85, -0.02], 45, PE, 560, 1085);      // el nudo, por debajo del centro: así la cara (que silba) queda entera por debajo de los subtítulos
  const SE = Math.max(TB.corre + 0.15, T.cuerda2b + 0.10), CU2 = Math.min(T.cuerda2 + 0.24, SE - 0.56); k(Math.min(T.bombero + 0.25, CU2 - 0.72), [1.76, 0.86, -0.06], 45, PE, 545, 1080);      // (con una voz que corre, el paso por la cuerda no baja de 0,72 + 0,56 s: así el dron no da un latigazo)
  m(CU2, [2.05, 0.98, -0.28], 50, [1.12, 0.0, -0.32]);
  k(SE, [2.52, 0.95, -0.62], 57, SG, 400, 1330);
  k(T.seguros + 0.20, [2.56, 0.90, -0.72], 57, SG, 380, 1310);
  // 3 · la punta corre hacia el vacío, y el guante la clava justo en el borde (el dron, bajo y sobre la línea del borde: a la izquierda el abismo, a la derecha la coronación) · glups · la punta, arriba
  k(TB.cae + 0.10, [2.42, 0.64, -0.46], 55, [1.20, 0.01, -0.28], 525, 1370);
  k(TB.clava - 0.14, [2.20, 0.45, 0.08], 55, PT, 448, 1440);
  k(TB.clava + 0.32, [2.19, 0.45, 0.06], 55, PT, 455, 1440);
  k(TB.arriba - 0.10, [2.34, 0.78, -0.48], 52, HC, 360, 960);
  // 4 · las tres formas, sobre el valle, y ella en tres cuartos · el ocho y ¡clac!
  { const A = [2.46, 1.24, -0.58], B = [2.37, 0.80, -0.84], t0 = TB.u0, t1 = TB.suelta + 0.02, z = (t, calma = 1) => { const q = (t - t0) / (t1 - t0); k(t, A.map((a, i) => a + (B[i] - a) * q), 50 - 3 * q, HC, 335, 850 - 15 * q, calma); };      // baja y la rodea siempre al mismo paso, dure lo que dure la frase (con las pausas de la voz, casi se paraba)
    z(t0); z(TB.u1); z(TB.g1 + 0.2); z(TB.c1 + 0.02); z(t1, 0.15); }      // con calma: si no, el dron cabecea hacia arriba antes de lanzarse
  m(TB.clac - 0.08, [2.12, 0.74, -0.80], 47, [1.42, 0.08, -0.33]);
  // 5 · por encima del borde y CUERDA ABAJO, con él a la vista desde el primer instante: diminuto en la otra punta, y crece. Se mira hacia −X y casi a plomo: la pared a la derecha y el fondo del valle a la izquierda
  m(TB.asoma + 0.16, [2.66, 1.02, -0.20], 54, [1.14, -1.05, 0.10]);
  ab(TB.asoma + 0.52, [2.30, 0.62, 0.52], 60, HE, 700, 1230);
  { const d = TB.llega - TB.asoma - 0.52, a = TB.asoma + 0.52; ab(a + 0.33 * d, [2.30, -5.8, 0.52], 60, HE, 700, 1230); ab(a + 0.56 * d, [2.75, -13.6, 0.55], 58, HE, 680, 1200); k(a + 0.76 * d, [3.60, -19.6, 0.55], 55, HE, 610, 1130); }      // al final se abre en arco: así la mirada sube sin dar un tirón
  k(TB.llega, [4.00, -23.1, 0.46], 51, HE, 565, 1010);
  k(TB.llega + 0.34, [3.55, -24.1, 0.42], 49, HE, 545, 940);
  // 6 · dos cuerdas unidas · el rollo, bien atado (la pared a la derecha, el valle a la izquierda)
  k(TB.une + 0.05, [2.02, -23.16, 0.33], 46, UNION, 610, 800);
  k(TB.rollo - 0.22, [2.00, -23.18, 0.35], 46, UNION, 620, 780);
  m(TB.rollo + 0.55, [2.72, -23.50, 0.62], 52, [0.35, -24.12, 0.86]);
  // 7 · su bota, hacia el dron y sobre el vacío: el cordón suelto y su puntita
  k(TB.botas + 0.35, [2.86, -24.02, 0.52], 52, BD, 545, 1060);
  k(TB.preg, [2.82, -24.04, 0.53], 50, BD, 545, 1060);
  k(TB.preg + 0.52, [2.90, -24.00, 0.60], 50, BD, 545, 1075);
  k(TB.comenta, [3.60, -24.40, 1.35], 54, HE, 745, 900);
  k(TB.tira - 0.10, [4.50, -26.4, 2.45], 58, HE, 830, 740);      // el tirón, a la vista
  // 8 · tira, y cae la oferta. El dron la RODEA sin parar y baja con el rollo: empieza a lo largo de la pared (la curva de la presa contra el cielo), se abre como una puerta y llega de frente con el precio; y sigue girando, despacio, hacia el otro lado.   al(t, ángulo respecto a la lona (°, + = desde la derecha), metros, y del dron, fov, altura de la lona que cae en (px, py))
  const al = (t, th, D, y, fov, qy, px, py, calma = 1) => k(t, [LONA.s + D * Math.sin(th * Math.PI / 180), y, 0.5 + D * Math.cos(th * Math.PI / 180)], fov, [LONA.s, qy, 0.5], px, py, calma);
  al(TB.marca8 + 0.11, 75, 10.2, -29.1, 64, -25.95, 655, 1020);
  al(TB.lema, 55, 12.08, -29.4, 59, -25.95, 460, 925);
  al(TB.linea2, 39, 15.10, -30.2, 57, -25.95, 448, 822);
  al(TB.linea2 + 0.52 * (TB.precio - TB.linea2), 24, 17.17, -30.6, 56, -25.95, 478, 771);
  al(TB.precio - 0.12, 13, 17.89, -30.9, 56, -25.95, 495, 740);
  al(TB.precio + 0.36, 10, 20.1, -31.3, 56, -29.9, 500, 978);      // el precio cae, y el dron baja con él; y desde ahí se va acercando, sin parar, hasta que se va
  al(0.5 * (TB.precio + TB.vuelve) + 0.12, 2, 18.9, -30.85, 56, -29.9, 505, 955);
  al(TB.vuelve - 0.05, -4.5, 17.7, -30.3, 56, -29.9, 512, 968, 0.33);
  // 9 · da la vuelta a la oferta hasta ponerse a lo largo de la pared (la lona, él y su cuerda a la derecha; el valle, a la izquierda) y sube SIGUIENDO LA CUERDA; ya arriba la deja a la derecha, y ahí, donde no se ve ni su sitio de abajo ni el de arriba, vuelve todo a como estaba
  { const v = f => TB.vuelve + f * (T.end - TB.vuelve), CU = (y, z) => [1.03, y, z]; m(v(0.11), [1.2, -28.8, 16.2], 56, [-3.7, -29.2, 0.5]); m(v(0.20), [5.6, -26.9, 10.8], 56, [-2.6, -27.2, 0.6]); m(v(0.295), [7.3, -22.6, 4.9], 56, [-1.2, -22.6, 1.3]); k(v(0.375), [6.9, -16.8, 2.3], 56, CU(-16.8, 0.65), 790, 960); k(v(0.46), [6.1, -11.6, 1.45], 56, CU(-11.6, 0.45), 940, 960); m(TB.cambio, [5.3, -8.2, 1.2], 56, [-6, -8.0, 4.0]); m(v(0.64), [4.2, -4.4, 1.05], 56, [-4, -3.9, 2.0]); m(v(0.80), [3.35, -0.2, 0.62], 55, [0.2, -0.30, 0.25]); }
  // ------------------------------------------------ el bucle: la última clave, antes del 0; y las dos primeras, después del final
  K.sort((a, b) => a[0] - b[0]); const n = K.length, u = K[n - 1], c = q => q.slice(); K.unshift([u[0] - T.end, u[1], u[2], u[3], u[4]]); K.push(Object.assign(c(K[1]), { 0: K[1][0] + T.end }), Object.assign(c(K[2]), { 0: K[2][0] + T.end })); return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  const P = ['x', 'y', 'z'].map(c => e(k => k[1][c])); return { p: P, f: rumbo(P, e(k => k[2].x), Math.max(-86, e(k => k[2].y))), fov: e(k => k[3]), giro: e(k => k[2].z) };
}
