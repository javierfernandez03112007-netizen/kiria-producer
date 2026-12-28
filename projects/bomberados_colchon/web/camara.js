// CÁMARA de «¡Ha rescatado un colchón!»: UN DRON que no para, sin cortes (Hermite), siempre de cara a las salas (−Z). Empieza delante de él, con el maniquí a la vista por la puerta; se queda con su cara cuando descubre el colchón; sube por encima
// de la sala: la senda y la esquina de siempre; baja siguiéndolo por la senda hasta la esquina vacía; sale volando hacia atrás, por delante de él, y baja detrás del arcón hasta el móvil; se aparta para ver a los seis; sube a la lona de la torre;
// y acaba donde empezó. Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { NOVATO, ESQUINA, MOVIL, LONA, senda, mx } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px, py, calma = 1) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov, calma]);      // calma < 1: por esa clave se pasa más despacio (así no se pasa de largo antes de salir disparado)
  const N = [NOVATO.meta.x, 1.70, NOVATO.meta.z], SA = [0, 0, -1.95], EQ = [NOVATO.esquina.x, 0.95, NOVATO.esquina.z], MO = [MOVIL.x, MOVIL.y, MOVIL.z], LE = [LONA.x, (LONA.y0 + LONA.y1) / 2, LONA.z];
  // 1 · él, con «la víctima» en brazos y el puño arriba; detrás, por la puerta, el maniquí y la veterana que lo señala: el dron se le va acercando
  k(0, [0.30, 2.30, 4.75], 62, N, 283, 790);
  k(T.victima, [0.17, 2.19, 4.58], 62, N, 304, 800);
  // 2 · baja la vista… y el colchón se le desenrolla en las manos
  k(T.ha + 0.10, [0.10, 2.04, 4.58], 61, N, 330, 790);
  k(TB.abierto, [0.02, 1.96, 4.92], 60, N, 452, 742);
  k(TB.tira - 0.12, [0.02, 2.02, 4.98], 60, N, 470, 748, 0.4);
  // 3 · por encima de la sala: se inclina hacia la esquina de siempre… y se cruza hasta donde está hoy
  k(T.siempre + 0.32, [-0.30, 6.55, 3.45], 57, SA, 556, 905);
  k(T.esquina, [-0.42, 7.40, 2.75], 56, SA, 572, 890);
  k(T.hoyno + 0.14, [0.52, 7.05, 2.62], 55, SA, 508, 885);
  // 4 · y entra otra vez, por donde siempre
  k(T.se4 + 0.20, [0.38, 5.60, 2.30], 54, [0.30, 0, -1.90], 540, 860);
  // 5 · la rutina: el dron baja detrás de él, por la senda, y se le acerca en la esquina
  k(T.ytu + 0.20, [0.42, 4.75, 1.50], 54, [0.30, 0.6, -1.85], 540, 880);
  k(T.temas, [-0.05, 4.50, 0.40], 54, [-0.45, 0.2, -2.05], 535, 960);
  k(T.rutina + 0.10, [-0.30, 3.75, -0.35], 54, EQ, 470, 890);
  k(TB.encoge + 0.22, [-0.34, 2.58, -0.44], 53, EQ, 500, 850, 0.5);
  // 6 · sale volando hacia atrás, por delante de él y por el lado de la puerta (así no lo tapa el panel), y baja detrás del arcón
  k(T.no6 + 0.02, [-0.24, 2.56, -0.30], 54, EQ, 500, 860, 0.6);
  k(T.no6 + 0.46, [0.78, 2.62, 1.00], 57, [-0.55, 1.15, -1.9], 520, 900);
  k(T.ponte + 0.02, [1.42, 2.40, 3.40], 60, [-0.10, 1.10, -0.9], 530, 925);
  k(T.prueba + 0.10, [0.42, 1.44, 6.50], 62, MO, 540, 1425, 0.55);      // baja con él a la vista (viene corriendo) y el móvil asomando por abajo
  // 7 · el móvil, entero, y detrás los que juegan: uno, dos, seis
  k(T.en7 + 0.24, [0.343, 0.968, 5.985], 62, MO, 540, 1085, 0.30);
  k(T.solo7, [0.362, 0.930, 5.897], 62, MO, 536, 1060);
  k(T.otro, [0.338, 0.933, 5.899], 62, MO, 544, 1060);
  k(T.cinco, [0.352, 0.938, 5.909], 62, MO, 540, 1060);
  // 8 · acierta… y falla
  k(T.dominas, [0.362, 0.931, 5.893], 62, MO, 536, 1060);
  k(T.solo8, [0.340, 0.930, 5.889], 62, MO, 543, 1060);
  k(TB.senalan, [0.350, 0.934, 5.900], 62, MO, 540, 1062, 0.05);
  // 9 · se aparta, con el móvil siempre a la vista, cada vez más abajo: los seis nos señalan
  k(TB.senalan + 0.32, [0.35, 1.13, 6.34], 62, MO, 540, 1450);
  k(TB.senalan + 0.70, [0.35, 1.42, 6.82], 62, MO, 540, 1700);
  k(T.marca - 0.52, [0.38, 1.56, 7.12], 61, MO, 536, 1722, 0.8);
  // 10 · sube por la torre, al encuentro de la lona que cae, y se le va acercando de lado: no se para
  k(T.marca + 0.04, [0.70, 4.10, 8.05], 58, [1.55, 5.6, -8], 540, 950);
  k(T.marca + 0.66, [0.95, 9.40, 8.10], 53, LE, 540, 1010);
  k(T.estudiar + 0.20, [1.10, 10.75, 7.45], 51, LE, 540, 1030);
  k(T.precio, [2.30, 11.15, 6.40], 50, LE, 540, 1035);
  k(TB.casa - 0.45, [2.14, 11.02, 5.98], 50, LE, 540, 1035);
  k(TB.casa, [2.06, 10.98, 5.92], 50, LE, 540, 1035, 0.3);
  // 11 · y a casa: baja mirando la sala, y él que sale corriendo con el rollo en brazos
  const vu = T.end - TB.casa;
  k(TB.casa + 0.36 * vu, [1.20, 8.40, 6.60], 55, [0.5, 1.0, -2.2], 540, 1000);
  k(TB.casa + 0.72 * vu, [0.45, 4.10, 5.90], 61, [0.35, 0.9, -0.4], 540, 1030);
  K.sort((a, b) => a[0] - b[0]);
  // el último fotograma es el primero: las claves del principio se repiten al final (el vídeo enlaza consigo mismo)
  const K0 = K.slice(0, 2).map(q => [q[0] + T.end, ...q.slice(1)]), U = K[K.length - 1]; K.unshift([U[0] - T.end, ...U.slice(1)]); K.push(...K0);
  return K;
}
export function toma(K, t) {                                       // la toma en el instante t: { p, f, fov } (Hermite por las claves)
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], h = K[i + 1][0] - t0, u = Math.min(1, Math.max(0, (t - t0) / h)), u2 = u * u, u3 = u2 * u, w = [2 * u3 - 3 * u2 + 1, h * (u3 - 2 * u2 + u), -2 * u3 + 3 * u2, h * (u3 - u2)];
  const una = c => { const g = j => c(K[j]), s = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (K[j][4] ?? 1) * (g(b) - g(a)) / (K[b][0] - K[a][0]); }; return w[0] * g(i) + w[1] * s(i) + w[2] * g(i + 1) + w[3] * s(i + 1); };
  return { p: [una(k => k[1].x), una(k => k[1].y), una(k => k[1].z)], f: [una(k => k[2].x), una(k => k[2].y), una(k => k[2].z)], fov: una(k => k[3]) };
}
