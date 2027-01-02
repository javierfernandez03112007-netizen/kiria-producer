// CÁMARA de «La rotonda»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
// El vuelo: la azotea (gancho) → se tira detrás del camión y da la vuelta con él, desde la isleta → la terraza: ella, su libro, su móvil → sale volando detrás del camión → la casa, apagada → la lona (oferta) → la azotea. En total, una vuelta entera hacia la izquierda (−360°).
import { LONA, ELLA, VECINA, CASA, AZO, enMesa, mundoLona } from './sitios.js';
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
const mxn = (a, b, k) => a + (b - a) * k, mx3 = (A, B, k) => A.map((v, i) => mxn(v, B[i], k)), sv = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function keysCamara(T, TB, S, V) {
  const K = [], pon = (t, p, f, fov, calma) => { const [az, el] = aRumbo(p, f); K.push([t, V(...p), V(az, el, 0), fov, calma]); }, k = (t, p, fov, q, px = 540, py = 960, calma = 1) => pon(t, p, foco(p, q, px, py, fov), fov, calma), cam = (t, x = 1.2, y = 1.8, z = 0) => S.enCamion(t, [x, y, z]);
  // 1 · EL GANCHO: la persona de la azotea, de cara; debajo, la rotonda entera y el camión, que da vueltas
  const g = (t, p, fov, m, px, py) => k(t, p, fov, m, px, py);
  const EL = [AZO.x, CASA.alto + 1.30, AZO.z];
  g(0, [0.25, 12.80, -27.42], 56, EL, 735, 1240); g(1.0, [0.90, 12.84, -27.36], 56, EL, 735, 1240); g(T.vueltas, [1.04, 12.95, -27.30], 56, EL, 725, 1240); g(TB.baja, [1.15, 13.30, -27.05], 57, EL, 705, 1280);
  // 2 · LA VUELTA: el dron se tira a la rotonda y va con el camión, por dentro (la isleta); primero, la pantalla que se apaga; luego, las dos cabezas… y la casa, que pasa por detrás
  { const q = mxn(TB.baja, TB.monta, 0.52); k(q, [3.10, 11.20, -14.50], 58, cam(q, 1.5, 1.6, 0), 560, 980); }
  const ride = [   // t, [cámara en el marco del camión], [a dónde mira, en el marco del camión], fov
    [TB.monta, [3.10, 2.60, -4.10], [3.20, 2.10, -0.30], 47], [TB.apaga, [3.22, 2.45, -4.02], [3.24, 2.05, -0.25], 44], [TB.toca + 0.15, [3.45, 2.42, -3.95], [3.20, 2.04, -0.20], 42], [T.han, [3.90, 2.45, -3.85], [3.10, 2.06, -0.15], 44],
    [TB.cien, [4.55, 2.50, -3.75], [2.95, 2.30, 0.00], 49], [TB.pasa, [4.70, 2.50, -3.85], [2.75, 2.75, 0.10], 53], [TB.suelta, [4.30, 2.70, -4.20], [2.90, 2.50, 0.10], 54]];
  const en = (t, c) => { let i = 0; while (i < ride.length - 2 && t > ride[i + 1][0]) i++; const a = ride[i], b = ride[i + 1], u = (t - a[0]) / (b[0] - a[0]), h = (A, B, P, Q) => { const u2 = u * u, u3 = u2 * u, H = b[0] - a[0]; return (2 * u3 - 3 * u2 + 1) * A + (u3 - 2 * u2 + u) * H * P + (3 * u2 - 2 * u3) * B + (u3 - u2) * H * Q; }, tg = (j, f) => { const p = ride[Math.max(0, j - 1)], q = ride[Math.min(ride.length - 1, j + 1)]; return (f(q) - f(p)) / (q[0] - p[0]); }; const v = f => h(f(a), f(b), tg(i, f), tg(i + 1, f)); return c === 3 ? v(r => r[3]) : [0, 1, 2].map(j => v(r => r[c][j])); };
  { const n = Math.ceil((TB.suelta - TB.monta) / 0.22); for (let i = 0; i <= n; i++) { const t = mxn(TB.monta, TB.suelta, i / n); pon(t, S.enCamion(t, en(t, 1)), S.enCamion(t, en(t, 2)), en(t, 3), 1); } }
  // 4 · LA TERRAZA: por encima del camión, hasta ella
  const el = (az, d, y) => { const a = az * Math.PI / 180; return [ELLA.x + d * Math.sin(a), y, ELLA.z - d * Math.cos(a)]; }, LIB = enMesa(0.50, 0.02, 0.92), CARA = enMesa(0.02, 0, 1.38), PEC = enMesa(0.22, 0, 1.10), L4 = f => mxn(TB.suelta, TB.llega4, f);
  k(L4(0.30), [-3.15, 4.40, 0.95], 56, [-8.3, 2.6, 1.85], 540, 960); k(L4(0.52), [-3.70, 5.00, 4.60], 54, [-9.3, 1.2, 12.1], 560, 960); k(L4(0.78), [-4.75, 3.60, 8.00], 50, PEC, 540, 960); k(TB.llega4, el(52, 3.70, 2.75), 46, PEC, 540, 960);
  k(TB.repa, el(43, 3.00, 2.50), 44, PEC, 540, 960); k(mxn(TB.repa, TB.todo, 0.55), el(29, 2.75, 2.10), 43, PEC, 540, 980); k(TB.todo + 0.15, el(14, 2.65, 1.74), 43, PEC, 540, 1000);
  // 5 · el libro, cerrado; la cara en blanco
  k(TB.cierra + 0.15, el(2, 2.60, 1.68), 43, PEC, 540, 1000); k(TB.blanco + 0.10, el(-12, 2.55, 1.62), 40, enMesa(0.15, 0, 1.20), 540, 960); k(T.no6, el(-32, 2.60, 1.62), 42, enMesa(0.25, 0, 1.12), 540, 980);
  // 6 · el libro, a un lado; el móvil: el dron entra por encima de su brazo izquierdo y se queda delante de la pantalla
  const M = (ad, iz, y) => enMesa(ad, iz, y), TE = M(0.66, -0.04, 0.985);
  k(TB.aparta + 0.10, M(0.55, 2.10, 1.58), 46, M(0.45, 0, 1.02), 540, 980); k(mxn(TB.aparta, TB.enciende, 0.75), M(0.42, 1.05, 1.30), 50, M(0.60, -0.02, 1.00), 520, 960); k(TB.enciende + 0.22, M(0.37, 0.26, 1.07), 52, TE, 490, 960); k(TB.preg, M(0.355, 0.06, 1.03), 51, TE, 470, 960); k(TB.mal, M(0.350, 0.02, 1.025), 50, TE, 465, 965); k(TB.bien, M(0.350, -0.03, 1.03), 50, TE, 480, 965, 0.6);
  // 7 · arriba, detrás del camión · 8 · la casa: el agua la apaga
  k(TB.alza, M(0.365, -0.05, 1.17), 51, M(0.95, -0.05, 1.03), 500, 1120, 0.25); k(TB.alza + 0.24, M(1.75, -0.08, 2.15), 54, cam(TB.alza + 0.24, 0, 1.6), 600, 1010); k(TB.alza + 0.56, [-5.0, 4.7, 8.5], 55, cam(TB.alza + 0.56, 0, 1.6), 640, 1000); k(TB.calles, [1.2, 8.6, 3.4], 57, cam(TB.calles, 0, 1.6), 790, 1330); k(TB.agua, [0.2, 10.0, -1.8], 57, cam(TB.agua, 0, 1.6), 660, 1400); k(TB.comenta + 0.15, [-5.2, 12.6, -7.5], 57, cam(TB.comenta, 0, 1.6), 800, 1440);
  // 9 · LA OFERTA, entera y de lado a lado; el dron no se para.   li(t, metros a la pared, altura, a lo largo de la pared, renglón del diseño, py)
  const li = (t, D, y, dz, u, py, px = 540, c = 1) => k(t, [VECINA.x0 - D, y, LONA.s + dz], 54.5, mundoLona(LONA.s, LONA.d0 + u * LONA.ancho / 20.6), px, py, c);
  li(TB.cae9 + 0.20, 18.9, 17.3, 5.2, 4.3, 800, 520); li(TB.marca9 + 0.55, 18.7, 18.6, 2.6, 4.3, 850, 540, 0.9); li(TB.linea2, 18.2, 18.9, 1.1, 9.2, 950); li(mxn(TB.linea2, TB.precio, 0.55), 17.8, 18.6, 0.6, 11.2, 985); li(TB.precio + 0.30, 17.4, 18.3, 0.1, 12.8, 1010); li(TB.vuelve - 0.25, 18.4, 17.6, -2.4, 12.8, 1022, 540, 0.9); li(TB.vuelve, 18.5, 17.6, -2.6, 12.8, 1020, 542, 0.3);
  // 10 · la vuelta: a la azotea
  const v = f => mxn(TB.vuelve, T.end, f);
  k(v(0.34), [-9.6, 16.4, -35.6], 55, [3.5, 11.2, -27.0], 540, 900); k(v(0.68), [-3.0, 14.6, -33.0], 55, [-0.2, 9.2, -20.0], 540, 960);
  K.sort((a, b) => a[0] - b[0]); { let a = 180; for (const q of K) { q[2].x += 360 * Math.round((a - q[2].x) / 360); a = q[2].x; } }                    // el rumbo, seguido: cada clave, a menos de media vuelta de la anterior
  const n = K.length, mas = (q, dt, g) => [q[0] + dt, q[1].clone(), V(q[2].x + g, q[2].y, 0), q[3], q[4]], giro = 360 * Math.round((K[n - 1][2].x - K[0][2].x) / 360);      // la vuelta que da el dron en todo el vídeo
  const A = mas(K[n - 1], -T.end, -giro), B = mas(K[0], T.end, giro), C = mas(K[1], T.end, giro); K.unshift(A); K.push(B, C); void mx3; void sv; void LIB; void CARA; return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  const P = ['x', 'y', 'z'].map(c => e(k => k[1][c])); return { p: P, f: rumbo(P, e(k => k[2].x), Math.max(-86, e(k => k[2].y))), fov: e(k => k[3]), giro: e(k => k[2].z) };
}
