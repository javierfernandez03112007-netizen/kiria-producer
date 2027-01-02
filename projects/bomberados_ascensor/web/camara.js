// CÁMARA de «¡Con su cabeza dentro!»: UN DRON que no para, sin cortes (Hermite). Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { LONA, N, PISO, CUADRO, PAL, mundoLona } from './sitios.js';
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
  const K = [], pon = (t, p, f, fov, calma) => { const [az, el] = aRumbo(p, f); K.push([t, V(...p), V(az, el, 0), fov, calma]); }, k = (t, p, fov, q, px = 540, py = 960, calma = 1) => pon(t, p, foco(p, q, px, py, fov), fov, calma);
  const L0 = mundoLona(LONA.s, (LONA.d0 + LONA.d1) / 2);      // el centro de la lona
  // 1 · EL GANCHO: él, con la cabeza metida en el hueco; encima, la cabina que baja
  k(0, [24.55, 10.90, 2.30], 48, [29.05, 12.02, 0.12], 540, 960);
  k(1.15, [24.62, 10.95, 1.85], 49, [29.05, 11.94, -0.10], 540, 960);
  k(TB.tira + 0.14, [24.10, 11.10, 1.00], 53, [29.05, 11.86, -0.42], 540, 960);
  k(mxn(TB.tira, TB.para1, 0.52), [23.50, 11.30, 0.15], 56, [29.05, 11.80, -0.58], 540, 965);
  k(TB.para1, [23.20, 11.40, -0.20], 57, [29.05, 11.78, -0.40], 540, 970);
  // 2 · él señala la cabina; ella, que no. El dron sube por los cables hasta el motor
  k(TB.par2, [23.35, 11.40, -0.60], 56, [29.05, 11.80, -0.42], 540, 970);
  k(TB.sube2 + 0.14, [23.10, 12.00, -0.80], 57, [29.05, 12.35, -0.60], 540, 970);
  k(mxn(TB.sube2, TB.no2, 0.55), [23.30, 15.00, -0.20], 55, [29.15, 15.00, 0.10], 540, 960);
  k(TB.no2 + 0.10, [22.90, 17.55, 0.25], 54, [29.60, 17.25, 0.05], 540, 960);
  // 3 · el cuarto de máquinas: corta el motor; el dron se echa atrás y se ve, debajo, la cabina encendida
  k(TB.corta - 0.35, [24.35, 17.75, 0.35], 51, [29.70, 17.22, -0.92], 540, 970);
  k(TB.corta + 0.25, [24.30, 17.70, 0.35], 52, [29.70, 17.05, -0.85], 540, 970);
  k(TB.luz, [20.90, 15.20, 0.30], 62, [29.20, 14.60, -0.05], 540, 1060);
  // 4 · el candado y el listo
  k(TB.candado, [24.70, 17.70, -0.15], 47, [29.80, 17.15, -0.98], 540, 980);
  k(TB.viene + 0.45, [24.00, 17.60, -0.75], 53, [29.40, 17.10, -1.38], 540, 980);
  k(TB.tiron, [23.95, 17.55, -0.85], 52, [29.40, 17.10, -1.22], 540, 980);
  k(TB.dedo + 0.15, [23.90, 17.45, -1.00], 52, [29.40, 17.05, -1.30], 540, 980, 0.8);
  // 5 · abajo del todo: de sus pies a la cabina, por el hueco
  k(mxn(TB.cae, TB.abajo, 0.55), [21.40, 7.60, 0.90], 62, [29.00, 6.90, 0.10], 540, 960);
  k(TB.abajo, [20.30, 1.75, 2.30], 70, [29.00, 4.90, 0.15], 540, 960);
  k(TB.mira, [20.15, 1.55, 2.55], 72, [29.00, 5.50, 0.25], 540, 960);
  k(TB.cierra, [20.35, 1.70, 2.75], 71, [29.00, 5.20, 0.20], 540, 960);
  // 6 · arriba; y todas las puertas
  k(mxn(TB.sube6, TB.arriba, 0.5), [22.20, 8.60, 1.60], 60, [29.10, 9.30, 0.10], 540, 960);
  k(TB.arriba, [23.50, 14.55, -0.50], 54, [29.05, 14.15, -0.10], 540, 960);
  k(TB.todas, [16.70, 9.20, -8.20], 69, [29.10, 7.70, -0.40], 540, 1010);
  k(TB.habla, [16.40, 8.70, -8.50], 69, [29.10, 7.75, -0.40], 540, 1010);
  k(mxn(TB.habla, TB.baja8, 0.85), [16.90, 8.60, -8.00], 69, [29.10, 7.80, -0.40], 540, 1010);
  // 8 · un palmo
  k(TB.para8, [21.80, 12.30, -3.35], 60, [29.10, 12.52, -0.14], 540, 1030);
  k(TB.preg, [22.20, 12.52, -2.85], 60, [29.10, 12.55, -0.12], 540, 1036);
  k(TB.comenta + 0.1, [22.42, 12.62, -2.60], 60, [29.10, 12.55, -0.12], 540, 1038, 0.6);
  // 9 · LA OFERTA, entera y de lado a lado; el dron no se para
  const li = (t, x, y, z, u, py, px = 540, c = 1) => k(t, [x, y, z + LONA.s], 54.5, mundoLona(LONA.s, LONA.d0 + u * LONA.ancho / 20.6), px, py, c), B = -8.85;
  li(TB.cae9 + 0.20, 19.10, 23.90 + B, 2.40, 4.3, 800, 512); li(TB.marca9 + 0.55, 18.75, 23.35 + B, 1.95, 4.3, 850, 540, 0.9); li(TB.linea2, 18.20, 22.10 + B, 1.10, 9.2, 950); li(mxn(TB.linea2, TB.precio, 0.55), 17.85, 21.20 + B, 0.35, 11.2, 985); li(TB.precio + 0.30, 17.25, 20.45 + B, 0.15, 12.8, 1010); li(TB.vuelve - 0.25, 18.55, 18.97 + B, -2.45, 12.8, 1022, 540, 0.9); li(TB.vuelve, 18.63, 18.99 + B, -2.52, 12.8, 1020, 542, 0.3);
  // 10 · la vuelta
  const v = f => mxn(TB.vuelve, T.end, f);
  k(v(0.35), [20.20, 10.80, -7.60], 55, [29.40, 10.90, -4.60], 560, 900);
  k(v(0.70), [22.60, 11.60, -2.40], 55, [29.10, 11.80, -0.60], 540, 960);
  K.sort((a, b) => a[0] - b[0]); const n = K.length, u = K[n - 1], c = q => q.slice(); K.unshift([u[0] - T.end, u[1], u[2], u[3], u[4]]); K.push(Object.assign(c(K[1]), { 0: K[1][0] + T.end }), Object.assign(c(K[2]), { 0: K[2][0] + T.end })); void L0, N, PISO, CUADRO, PAL; return K;
}
export function toma(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h));
  const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
  const tg = (A, B, C, f, cal) => { const d1 = (B[0] - A[0]) || 1, d2 = (C[0] - B[0]) || 1, v1 = (f(B) - f(A)) / d1, v2 = (f(C) - f(B)) / d2; return cal * (v1 * d2 + v2 * d1) / (d1 + d2); }, e = f => h00 * f(a) + h10 * h * tg(p, a, b, f, a[4]) + h01 * f(b) + h11 * h * tg(a, b, q, f, b[4]);
  const P = ['x', 'y', 'z'].map(c => e(k => k[1][c])); return { p: P, f: rumbo(P, e(k => k[2].x), Math.max(-86, e(k => k[2].y))), fov: e(k => k[3]), giro: e(k => k[2].z) };
}
