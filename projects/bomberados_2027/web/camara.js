// CÁMARA de «¡No te bajes, bombero!»: UN DRON que no para, sin cortes (Hermite), siempre de cara a la torre (−Z). Empieza ARRIBA, a la altura de la 4, mirando hacia abajo: ella, el hueco y él, que se baja; se deja caer por la fachada con la cuenta atrás (3, 2, 1);
// las botas caen sobre el 0; se aparta y ve la torre encenderse planta a planta; vuelve a él; retrocede hasta el móvil del arcón; sube otra vez hasta la ventana, donde él llega; se corre a la lona de la oferta; y acaba donde empezó.
// Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { MOVIL, LONA, NOVATO, VENTANA, NUM, CERO, planta } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px, py, calma = 1) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov, calma]);      // calma < 1: por esa clave se pasa más despacio
  const EL = [2.62, 12.3, 0.45], NO = [NOVATO.cero.x, 1.55, NOVATO.cero.z], MO = [MOVIL.x, MOVIL.y, MOVIL.z], AL = [VENTANA.x1, planta(4) + VENTANA.y0, 0.09], LE = [LONA.x, (LONA.y0 + LONA.y1) / 2, LONA.z], CE = [CERO.x, 0, CERO.z], L = i => [NUM.x, planta(i) + NUM.y, 0];      // AL: el canto derecho del alféizar de la 4 (con él se coloca a ELLA: su cara va unos 170–200 px por encima)
  // 1 · desde arriba, en picado: ella en la 4, el hueco y él, que se baja; debajo, 3, 2, 1 encendidos y el camión. El dron se aparta despacio hacia atrás: ella no se mueve del cuadro y él se va hacia abajo, así que el hueco crece
  k(0, [2.00, 15.70, 3.70], 66, EL, 540, 960);
  k(T.falta1, [1.84, 15.82, 4.10], 66, AL, 570, 628);
  k(T.ni, [1.60, 15.86, 4.75], 66, AL, 592, 640);
  // 2 · y se deja caer por la fachada, por delante de él: 3, 2, 1…
  k(T.llega + 0.10, [1.80, 14.05, 5.05], 65, L(3), 470, 1010);
  k(TB.apaga[3], [1.94, 11.10, 5.25], 64, L(3), 500, 610);
  k(TB.apaga[2], [1.96, 8.10, 5.45], 63, L(2), 560, 640);
  k(TB.apaga[1], [1.98, 4.85, 5.60], 63, L(1), 590, 780);
  k(T.cero2 + 0.05, [2.01, 2.15, 5.70], 63, [1.75, 1.35, 0], 540, 960);
  // 3 · el 0, y las botas
  k(TB.aterriza + 0.05, [2.10, 0.66, 5.75], 64, CE, 500, 1400, 0.5);
  k(T.sus - 0.15, [2.25, 0.60, 5.95], 68, NO, 400, 1080);
  // 4 · en contrapicado: él delante y la torre entera encima, que se enciende planta a planta
  k(T.horas, [2.34, 0.46, 6.30], 78, L(2), 500, 925);
  k(T.simulacros, [2.27, 0.43, 6.46], 79, L(2), 500, 900);
  // 5 · ¡ajá! (los tres ✔ y él mismo, en dorado, en la escala), y vuelta a él
  k(T.ya + 0.28, [2.20, 0.46, 6.40], 78, L(2), 500, 905, 0.6);
  k(T.subidos + 0.50, [1.96, 1.44, 6.08], 62, NO, 522, 895);
  // 6 · tú; y hacia atrás, por encima del arcón, hasta el móvil
  k(T.tampoco, [1.88, 1.60, 6.12], 60, NO, 530, 880, 0.6);
  k(T.toca + 0.05, [0.80, 1.70, 7.30], 61, [1.0, 1.35, 2.75], 560, 930);
  k(T.mejor + 0.05, [0.42, 1.44, 8.10], 62, MO, 540, 1425, 0.55);
  k(T.en7 + 0.24, [0.343, 0.968, 7.585], 62, MO, 540, 1085, 0.30);
  // 7 · el móvil, entero, y detrás los que juegan: uno, dos, seis
  k(T.solo7, [0.362, 0.930, 7.497], 62, MO, 536, 1060);
  k(T.uno2, [0.338, 0.933, 7.499], 62, MO, 544, 1060);
  k(T.cinco, [0.352, 0.938, 7.509], 62, MO, 540, 1060);
  k(T.fallas, [0.350, 0.931, 7.493], 62, MO, 540, 1060);
  k(TB.sube, [0.352, 0.940, 7.510], 62, MO, 540, 1062, 0.05);
  // 8 · sube por la fachada, 1, 2, 3… hasta la ventana
  k(TB.sube + 0.45, [1.00, 4.60, 8.20], 63, L(1), 560, 1050);
  k(TB.agarra + 0.10, [1.86, 13.95, 6.35], 57, AL, 640, 980, 0.7);
  // 9 · la pregunta: los dos nos miran; la pancarta, entera
  k(T.repites, [1.84, 13.95, 6.00], 55, AL, 672, 985);
  k(T.marca - 0.50, [1.76, 13.92, 6.12], 55, AL, 690, 985, 0.25);
  // 10 · la lona
  k(T.marca + 0.66, [-1.95, 13.45, 8.30], 60, LE, 540, 1010, 0.25);
  k(T.precio, [-2.42, 13.20, 8.05], 61.5, LE, 540, 1025);
  k(TB.casa - 0.45, [-2.66, 13.10, 7.85], 62, LE, 540, 1035);
  k(TB.casa, [-2.68, 13.08, 7.82], 62, LE, 540, 1035, 0.3);
  // 11 · y a la ventana, otra vez en picado: ella, y él, que está mirando abajo
  const vu = T.end - TB.casa; k(TB.casa + 0.43 * vu, [1.05, 14.95, 5.75], 61, AL, 640, 770);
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
