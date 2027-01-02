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
  const Y = PAN.y, CA = [EL.punta.x, Y + 1.60, EL.punta.z + 0.06], PIE = [EL.borde.x - 0.02, 0.20, EL.borde.z + 0.42], MO = [MOVIL.x, MOVIL.y, MOVIL.z], FI = HOMBRE.fin;
  // 1 · el que se ahoga, delante; ÉL, detrás, leyendo tan tranquilo: el dron se les va acercando
  k(0, [1.18, 1.15, 7.40], 25.2, CA, 700, 524, 0.1);                                               // desde lejos y con un objetivo largo: ÉL y el que se ahoga, los dos grandes
  k(T.bombero, [1.08, 1.24, 6.55], 26.8, CA, 694, 540);
  k(TB.pasa + 0.35, [0.86, 1.44, 5.50], 29.4, CA, 672, 565);
  // 2 · se lo sabe de memoria: su cara, recitando… y baja al pie
  k(T.libro, [0.52, 2.02, 3.32], 36, CA, 612, 650);
  k(T.pero, [0.74, 1.94, 3.12], 36, CA, 604, 660);
  k(T.metido, [0.98, 0.94, 3.00], 38, PIE, 800, 960);                                              // el dedo gordo, a la derecha; a un palmo, la cara del que se ahoga
  k(TB.toca + 0.10, [0.97, 0.78, 2.88], 38, PIE, 815, 985, 0.4);
  // 3 · los dos: él, agachado, enseñándole la página; el otro, con el agua al cuello
  { const A = [0.92, 1.24, 4.94], B = [0.02, 1.42, 5.02], t0 = T.aprende + 0.18, t1 = TB.vuela4 - 0.06, z = (t, calma = 1) => { const q = (t - t0) / (t1 - t0); k(t, A.map((a, i) => a + (B[i] - a) * q), 36, [0.92, 0.78 + 0.02 * q, 0.10], 552, 1010 + 54 * q, calma); };      // los rodea hacia la izquierda, siempre al mismo paso: por ahí se va luego
    z(t0, 0.7); z((t0 + t1) / 2); z(t1 - 0.26); z(t1, 0.25); }      // la penúltima, pegada a la última: si no, cabecea hacia el otro lado antes de salir volando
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
  k(TB.enciende + 0.16, [0.40, 1.28, 1.55], 52, MO, 640, 1180);
  k(TB.solo - 0.10, [0.886, 1.150, 0.082], 60, MO, 618, 1206, 0.4);
  k(TB.duelo + 0.3, [0.880, 1.146, 0.074], 60, MO, 612, 1210);
  k(TB.batalla, [0.882, 1.146, 0.080], 60, MO, 592, 1204);
  k(TB.sube7, [0.872, 1.146, 0.084], 60, MO, 572, 1204, 0.2);
  // 7 · a pico sobre las calles: hasta dónde llega cada uno
  k(TB.sube7 + 0.46, [0.16, 3.00, 0.02], 56, [-1.2, 0, -6.2], 540, 900);
  k(TB.sube7 + 0.92, [-1.30, 6.80, -2.05], 56, [-1.7, 0, -7.7], 540, 900);
  k(TB.boya[0] + 0.62, [-2.10, 9.30, -3.75], 55, [CALLE.tu - 0.25, 0, S.tu(TB.boya[0] + 0.62).z], 540, 820);      // los seis de una vez
  k(TB.boya[2] + 0.16, [-2.22, 9.10, -4.90], 52, [CALLE.tu - 0.25, 0, S.tu(TB.boya[2] + 0.16).z], 540, 850);
  k(TB.llega + 0.12, [-2.25, 8.60, -5.90], 47, [FI.x, 0, FI.z], 540, 820);
  // 8 · baja delante de ellos (pasadas ya las boyas): el hombre, a salvo, y los seis alrededor
  { const A = [-3.40, 5.20, -8.34], B = [-0.90, 4.25, -8.72], t0 = TB.op[1] + 0.25, t1 = TB.marca - 0.62, z = (t, calma = 1) => { const q = (t - t0) / (t1 - t0); k(t, A.map((a, i) => a + (B[i] - a) * q), 51 - q, [FI.x, 0.2, FI.z], 540, 1130 + 60 * q, calma); };      // los rodea de izquierda a derecha siempre al mismo paso, dure lo que dure la pregunta: con las pausas de la voz, casi se paraba
    z(t0, 0.5); z(t0 + 0.45); z((t0 + t1) / 2); z(t1 - 0.28); z(t1, 0.3); }
  // 9 · el velero: se levanta la vista y ahí está la vela. El dron la RODEA sin parar: de abajo y a la derecha, con el barco entero, a arriba y a la izquierda, acercándose hasta que cae el precio
  const BA = t => { const b = S.barco(t); return [b.x, VELA.y0 + 5.1, b.z]; }, kb = (t, p, fov, py = 985, calma = 1) => k(t, p, fov, BA(t), 540, py, calma);
  kb(TB.marca + 0.34, [-0.55, 3.05, -6.55], 49, 960);
  kb(T.estudiar, [1.55, 2.45, -5.05], 47.5, 945);
  kb(T.adiccion, [-0.45, 4.35, -5.55], 45.5, 975);
  kb(TB.precio + 0.10, [-2.35, 5.65, -6.00], 44.6, 1000);
  { const A = [-3.35, 5.90, -5.98], B = [-5.45, 6.02, -6.20], t0 = TB.mes + 0.16, t1 = TB.casa - 0.02, z = (t, calma = 1) => { const q = (t - t0) / (t1 - t0); kb(t, A.map((a, i) => a + (B[i] - a) * q), 44.6 - 0.5 * q, 1000 - 6 * q, calma); };      // con la oferta entera puesta, la sigue rodeando y acercándose al mismo paso hasta que se va
    z(t0); z((t0 + t1) / 2); z(t1 - 0.24); z(t1, 0.30); }      // la penúltima clave, pegada a la última: si no, cabecea hacia arriba antes de irse y la vela baja hasta el avión
  // 10 · y a casa, volando hacia atrás: los cinco otra vez secos, él en la punta y el otro… ahogándose
  const vu = T.end - TB.casa;
  k(TB.casa + 0.24 * vu, [-2.62, 5.10, -2.90], 42, [-0.95, 0, -11.4], 560, 1010);
  k(TB.casa + 0.48 * vu, [-1.75, 3.85, 0.70], 38, [0.20, 0.9, -5.0], 560, 930);
  k(TB.casa + 0.75 * vu, [-0.15, 2.12, 4.95], 33, [EL.punta.x - 0.18, Y + 1.25, EL.punta.z - 0.3], 660, 690);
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
