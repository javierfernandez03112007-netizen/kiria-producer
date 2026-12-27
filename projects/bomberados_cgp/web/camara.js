// CÁMARA de «¡Abajo cortan la luz…!»: UN DRON que no para, sin cortes (Hermite), siempre de cara a las casas (−Z). Empieza en contrapicado, con el novato y el neutro en la mano y la casa A reventando encima;
// se acerca a la pieza; sube al piso de los 400 voltios; cruza la placita hasta la casa B, donde la veterana lo hace bien; la caja de frente; sigue el pulso azul por debajo de la acera hasta donde nace;
// vuelve a ella para la pregunta; sube con la luz hasta el letrero de la azotea; y acaba donde empezó. Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { NOVATO, VETERANA, ARCON, CAJA, CAJA_A, CAJA_B, PISO_LAMPARA, CT, LETRERO, HUECO, ruta, mx } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px, py, calma = 1) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov, calma]);      // calma < 1: por esa clave se pasa más despacio (así no se pasa de largo antes de salir disparado)
  const N = [NOVATO.susto.x, 1.70, NOVATO.susto.z], CB = [CAJA_B.x, CAJA.y, CAJA.z], VE = [VETERANA.ensena.x, 1.62, VETERANA.ensena.z], PR = [VETERANA.pregunta.x, 1.62, VETERANA.pregunta.z], LE = [LETRERO.x, (LETRERO.y0 + LETRERO.y1) / 2, LETRERO.z];
  // 1 · el novato con el neutro en la mano y, encima, la casa entera reventando
  k(0, [-9.50, 1.18, 6.80], 66, N, 372, 1240);
  k(T.revientan, [-9.34, 1.10, 6.62], 66, N, 352, 1232);
  // 2 · la pieza que tiene en la mano: el neutro
  k(T.quitado, [-9.30, 1.24, 6.35], 59, N, 380, 1010);
  k(T.neutro, [-9.38, 1.44, 6.02], 47, N, 440, 760);
  // 3 · arriba, al piso: 230 … 400
  k(T.sin3 - 0.02, [-9.36, 1.58, 5.96], 49, N, 445, 900, 0.30);                                          // levanta la vista hacia la casa…
  k(T.sin3 + 0.46, [-8.95, 3.10, 4.95], 50, [-8.2, 4.6, -6], 505, 905);                            // …y el dron sube por donde mira
  k(T.piso + 0.12, [-7.55, 6.10, 1.90], 51, PISO_LAMPARA, 530, 760);
  k(T.n230 + 0.10, [-6.80, 7.95, -0.70], 50, PISO_LAMPARA, 520, 780);
  k(T.n400, [-6.42, 8.05, -1.35], 48, PISO_LAMPARA, 520, 790);
  k(TB.pum + 0.10, [-6.15, 7.98, -1.30], 48, PISO_LAMPARA, 505, 800);
  k(T.pregunta4 + 0.05, [-5.60, 7.75, 0.45], 52, PISO_LAMPARA, 440, 860);                        // con el reventón, el dron da un paso atrás
  // 4 · cruza a la casa B, con la puesta de sol en medio: la veterana, en su caja, y la casa encima
  k(T.examen + 0.28, [-1.60, 6.60, 8.60], 62, [3.4, 5.4, -6], 640, 960);
  k(T.primero4 + 0.36, [6.60, 2.60, 7.90], 65, CB, 560, 1300);
  k(T.fases4 + 0.12, [8.95, 1.30, 7.05], 66, CB, 452, 1292);
  k(TB.qS, [9.12, 1.24, 6.86], 65, CB, 446, 1290);
  // 5 · el neutro, el último: se vuelve y lo enseña
  k(T.y5 + 0.20, [9.10, 1.28, 6.55], 61, CB, 420, 1240);
  k(TB.qN + 0.10, [9.18, 1.42, 6.15], 53, VE, 640, 890);
  k(T.en6 - 0.02, [9.02, 1.46, 5.75], 48, VE, 700, 850);
  // 6 · la caja, de frente
  k(T.cgp + 0.10, [8.72, 1.36, 4.42], 41, CB, 520, 930);
  k(T.izquierda + 0.25, [8.62, 1.34, 4.12], 40, CB, 540, 930);
  k(T.fases6 + 0.18, [8.64, 1.38, 4.16], 40, CB, 545, 930);
  // 7 · el pulso azul, por debajo de la acera, hasta donde nace: el dron va con él (sus claves cuelgan de por dónde va el pulso)
  const tp = u => mx(TB.pulso0, TB.pulso1, u), pu = u => ruta(S.pulso(tp(u) + 1e-4).p), sigue = (u, dx, y, z, fov, px, py) => { const q = pu(u); k(tp(u), [q[0] + dx, y, z], fov, [q[0], 0, q[2]], px, py); };
  sigue(0.24, -0.70, 2.00, 6.10, 55, 600, 1130);
  sigue(0.42, 0.30, 2.45, 7.20, 58, 540, 1170);
  sigue(0.58, 0.95, 2.45, 7.40, 58, 500, 1190);
  k(tp(0.80), [CT.x + 0.85, 2.05, 6.70], 54, [CT.x, 1.0, CT.z], 510, 930);
  k(TB.pulso1 + 0.06, [CT.x + 0.42, 1.74, 5.10], 48, CT.estrella, 520, 880, 0.55);
  k(T.y8 - 0.24, [CT.x + 0.30, 1.70, 4.62], 47, CT.estrella, 515, 880, 0.35);
  // 8 · la pregunta: ella, el novato, las cuatro piezas y la casa a oscuras
  k(T.volver + 0.14, [5.60, 2.40, 8.20], 55, [8.2, 1.9, 0.0], 560, 960);
  k(T.luz8 + 0.05, [10.40, 1.90, 8.80], 56, PR, 470, 1040);
  k(T.pones, [11.27, 1.70, 8.45], 56, PR, 452, 1050);
  k(T.comenta + 0.10, [11.42, 1.72, 8.24], 55, PR, 442, 1055);
  k(T.marca - 0.62, [11.50, 1.76, 8.10], 55, PR, 438, 1060, 0.35);
  // 9 · vuelve la luz: sube con ella hasta el letrero
  k(T.marca - 0.20, [11.20, 3.10, 9.10], 57, [10.0, 6.4, -6], 540, 900);
  k(T.marca + 0.56, [10.30, 13.40, 12.60], 58, LE, 540, 940);
  k(T.estudiar, [9.85, 16.10, 13.50], 56, LE, 540, 915);
  k(T.precio, [9.35, 16.90, 12.70], 55, LE, 540, 905);
  k(TB.casa - 0.55, [9.18, 17.02, 12.52], 55, LE, 540, 905);
  k(TB.casa, [9.10, 17.04, 12.46], 55, LE, 540, 905, 0.22);
  // 10 · y a casa, siguiendo la chispa por la guirnalda de la placita
  const vu = T.end - 0.72 - TB.casa;                                                             // lo que dura el vuelo de vuelta
  k(TB.casa + 0.38 * vu, [4.20, 12.60, 10.40], 60, [1.5, 7.5, -5], 560, 1000);
  k(TB.casa + 0.73 * vu, [-4.40, 5.20, 8.60], 65, [-7.5, 5.5, -6], 520, 880);
  k(T.end - 0.72, [-8.90, 1.95, 7.35], 66, [CAJA_A.x, CAJA.y, CAJA.z], 600, 1290);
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
