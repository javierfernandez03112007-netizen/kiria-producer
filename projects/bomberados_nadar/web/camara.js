// CÁMARA de «¡Que se ahoga!»: UN DRON que no para, sin cortes (Hermite), siempre de cara al fondo del embalse (−Z). Empieza a ras del agua: el que se ahoga, delante, y ÉL detrás, en la punta; se le acerca a la cara; baja al dedo gordo que toca el agua;
// se aparta para ver a los dos; vuela hacia los cinco que estudian desde la orilla; vuelve de espaldas (y de ahí sale el aro); sigue la zambullida; se posa detrás del arcón, en el móvil; sube a pico sobre las seis calles; baja delante de los que han llegado;
// se encuentra con el velero; y acaba donde empezó. Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { EL, MOVIL, HOMBRE, BANCO, VELA, PAN, CALLE, mx } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px, py, calma = 1) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov, calma]);      // calma < 1: por esa clave se pasa más despacio (así no se pasa de largo antes de salir disparado)
  const Y = PAN.y, CA = [EL.punta.x, Y + 1.60, EL.punta.z + 0.06], PIE = [EL.borde.x - 0.02, 0.20, EL.borde.z + 0.42], MO = [MOVIL.x, MOVIL.y, MOVIL.z], VE = [VELA.x, VELA.y0 + 5.1, VELA.z], FI = HOMBRE.fin;
  // 1 · el que se ahoga, delante; ÉL, detrás, leyendo tan tranquilo: el dron se les va acercando
  k(0, [1.18, 1.15, 7.40], 25.2, CA, 700, 505, 0.1);                                               // desde lejos y con un objetivo largo: ÉL y el que se ahoga, los dos grandes
  k(T.bombero, [1.08, 1.24, 6.55], 26.8, CA, 694, 525);
  k(TB.pasa + 0.35, [0.86, 1.44, 5.50], 29.4, CA, 672, 565);
  // 2 · se lo sabe de memoria: su cara, recitando… y baja al pie
  k(T.libro, [0.52, 2.02, 3.32], 36, CA, 612, 650);
  k(T.pero, [0.74, 1.94, 3.12], 36, CA, 604, 660);
  k(T.metido, [1.02, 0.98, 2.94], 36, PIE, 590, 1010);
  k(TB.toca + 0.10, [1.04, 0.80, 2.80], 36, PIE, 600, 1030, 0.4);
  // 3 · los dos: él, agachado, enseñándole la página; el otro, con el agua al cuello
  k(T.aprende + 0.18, [0.50, 1.30, 5.05], 36, [0.92, 0.78, 0.10], 552, 1010);
  k(T.leyendo3 + 0.1, [0.46, 1.34, 5.10], 36, [0.92, 0.78, 0.10], 548, 1015);
  k(TB.vuela4 - 0.06, [0.42, 1.36, 4.98], 36, [0.92, 0.80, 0.10], 550, 1010, 0.6);
  // 4 · hacia los cinco que estudian desde la orilla
  const R1 = [BANCO.x - 0.10, Y + 0.62, BANCO.r[0] + 0.3];
  k(T.llevas + 0.16, [-1.30, 1.95, 3.30], 37, R1, 640, 900);
  k(T.estudiando + 0.30, [-2.45, 1.95, 0.85], 38, R1, 600, 905);
  k(TB.orilla + 0.12, [-2.62, 1.85, -0.15], 38, R1, 566, 915);
  // 5 · vuelve de espaldas: de aquí sale el aro. Y sigue la zambullida
  const CO = [EL.coge.x, Y + 1.30, EL.coge.z];
  k(TB.lanza - 0.06, [-1.20, 1.62, 4.05], 40, CO, 640, 880);
  k(TB.coge, [-1.05, 1.58, 4.30], 40, CO, 620, 860);
  k(TB.corre + 0.10, [-1.02, 1.56, 4.40], 40, [EL.coge.x - 0.15, Y + 1.15, EL.coge.z], 610, 900);
  k(TB.despega + 0.06, [-1.00, 1.50, 4.42], 41, [-0.10, Y + 1.00, -1.18], 560, 900);
  k(TB.agua + 0.06, [-0.86, 1.36, 4.20], 42, [EL.entra.x + 0.10, 0.45, EL.entra.z], 500, 960);
  // 6 · el móvil, entero, abajo; detrás, el agua: uno, dos… seis
  k(TB.enciende + 0.16, [0.40, 1.26, 1.55], 52, MO, 640, 1180);
  k(TB.solo - 0.10, [0.872, 1.118, 0.082], 60, MO, 560, 1192, 0.4);
  k(TB.duelo + 0.3, [0.866, 1.114, 0.072], 60, MO, 556, 1196);
  k(TB.batalla, [0.874, 1.118, 0.078], 60, MO, 560, 1190);
  k(TB.sube7, [0.868, 1.128, 0.082], 60, MO, 558, 1196, 0.2);
  // 7 · a pico sobre las calles: hasta dónde llega cada uno
  k(TB.sube7 + 0.50, [0.12, 3.10, 0.00], 56, [-1.3, 0, -6.4], 540, 900);
  k(TB.boya[0] + 0.30, [-2.25, 9.40, -4.10], 47, [CALLE.tu - 0.25, 0, S.tu(TB.boya[0] + 0.30).z], 540, 1010);
  k(TB.boya[2], [-2.30, 9.25, -5.30], 47, [CALLE.tu - 0.25, 0, S.tu(TB.boya[2]).z], 540, 930);
  k(TB.llega + 0.12, [-2.25, 8.60, -5.90], 47, [FI.x, 0, FI.z], 540, 820);
  // 8 · baja delante de ellos: el hombre, a salvo, y los seis alrededor
  k(TB.op[1] + 0.25, [-2.05, 4.90, -5.10], 42, [FI.x, 0.2, FI.z], 540, 1140);
  k(TB.comenta + 0.35, [-2.00, 4.40, -4.70], 41, [FI.x, 0.2, FI.z], 540, 1160);
  k(TB.saludan + 0.7, [-2.10, 4.10, -4.85], 41, [FI.x, 0.2, FI.z], 540, 1165);
  k(TB.marca - 0.62, [-2.25, 4.15, -5.00], 41, [FI.x, 0.2, FI.z], 540, 1190, 0.6);
  // 9 · el velero: se levanta la vista y ahí está la vela
  k(TB.marca + 0.30, [-2.60, 5.30, -5.85], 41, VE, 548, 985);
  k(T.estudiar, [-2.62, 5.90, -6.45], 40, VE, 540, 990);
  k(TB.precio, [-2.80, 6.00, -6.95], 40, VE, 536, 990);
  k(TB.casa - 0.10, [-3.05, 5.95, -7.05], 40, [VE[0] - 0.65, VE[1], VE[2]], 540, 995, 0.4);
  // 10 · y a casa, volando hacia atrás: los cinco otra vez secos, él en la punta y el otro… ahogándose
  const vu = T.end - TB.casa;
  k(TB.casa + 0.26 * vu, [-2.65, 5.35, -4.30], 40, [-0.95, 0, -11.4], 560, 1010);
  k(TB.casa + 0.50 * vu, [-1.85, 4.00, 0.20], 39, [0.20, 0.9, -5.0], 560, 930);
  k(TB.casa + 0.76 * vu, [-0.55, 2.35, 4.35], 37, [EL.punta.x - 0.25, Y + 1.25, EL.punta.z - 0.3], 640, 740);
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
