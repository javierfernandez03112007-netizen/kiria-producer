// CÁMARA de «¡Ya ha explotado!»: UN DRON que no para, sin cortes (Hermite), siempre de cara a la planta (+X). Empieza a seis metros del bombero que silba, con la explosión justo al final de su tubería;
// se eleva para ver venir el sonido; el ¡bum! lo lanza a 300 m de altura (las seis marcas); cae otra vez a su mano; recorre la tubería; se queda flotando con él en el vacío; plano abierto para la
// pregunta; las letras; y acaba donde empezó. Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { HEROE, MANO, LLANO, D, LETRAS } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px, py) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov]);
  const DE = [D, LLANO, 0], MA = [MANO.x, MANO.y, MANO.z], LE = [LETRAS.x, LLANO, 0], PE = [HEROE.x, 1.35, HEROE.z];
  // un viaje de lejos a cerca (o al revés) a velocidad constante EN ESCALA: de a = [t, dist, alto, z / dist, fov, px, py] a b, con el depósito sujeto a su píxel. Así 300 m de subida no dan tirones
  const viaje = (a, b, n) => { for (let i = 0; i <= n; i++) { const u = i / n, s = sm(u), g = j => Math.exp(Math.log(a[j]) * (1 - s) + Math.log(b[j]) * s), l = j => a[j] * (1 - s) + b[j] * s; k(a[0] + (b[0] - a[0]) * u, [-g(1), g(2), g(1) * l(3)], l(4), DE, l(5), l(6)); } };
  // 1 · él, silbando, y la explosión detrás; el dron se aparta según crece la bola
  k(0, [-6.1, 1.76, 0.0], 20, DE, 752, 752);
  k(T.bombero, [-6.15, 1.84, 0.02], 24, DE, 748, 775);
  k(T.explotado, [-6.45, 2.15, 0.05], 31, DE, 738, 745);
  // 2 · más alto: se ve venir el sonido por los campos
  k(T.sonido, [-7.1, 2.75, 0.1], 37, DE, 728, 690);
  k(T.camino, [-7.9, 3.35, 0.12], 40, DE, 720, 645);
  k(TB.bum - 0.05, [-8.1, 3.55, 0.12], 40, DE, 715, 630);
  // 3 · ¡bum!: el dron sale disparado hacia arriba; las seis marcas; y cae otra vez
  viaje([TB.sube, 8.3, 3.9, 0.015, 41, 712, 632], [T.metros - 0.30, 362, 396, 0.055, 59.5, 560, 528], 7);
  k(T.metros + 0.28, [-384, 412, 25], 60, DE, 552, 522);
  viaje([T.segundo + 0.02, 374, 398, 0.07, 59.5, 548, 528], [T.mano + 0.02, 5.6, 2.5, 0.009, 30, 745, 730], 8);
  // 4 · la mano en la tubería
  k(T.noto - 0.02, [-4.35, 1.86, -0.03], 23, DE, 748, 655);
  k(T.antes + 0.2, [-4.2, 1.84, -0.04], 22, DE, 752, 640);
  // 5 · el acero: la tubería entera, de la planta a su mano
  k(T.tuberia + 0.30, [-7.0, 4.0, 1.0], 38, DE, 780, 640);
  k(T.acero + 0.30, [-9.8, 6.0, 2.1], 47, DE, 800, 610);
  k(TB.llega3 - 0.1, [-10.4, 6.3, 2.35], 48, DE, 802, 605);
  // 6 · el vidrio, de cerca
  k(T.vidrio - 0.1, [-7.2, 3.6, 1.05], 38, DE, 800, 640);
  k(T.n4800 - 0.1, [-4.9, 2.35, 0.42], 31, DE, 800, 655);
  k(TB.llega4, [-4.7, 2.2, 0.34], 30, DE, 795, 665);
  // 7 · el vacío: flota, y el dron le da media vuelta corta
  k(TB.cae - 0.05, [-5.3, 1.9, 0.12], 34, PE, 400, 1000);
  k(T.vacio + 0.45, [-6.1, 1.75, -0.75], 37, PE, 455, 960);
  k(T.sonido7 + 0.1, [-6.4, 1.65, -0.45], 37, PE, 430, 965);
  k(TB.flashV + 0.35, [-6.6, 1.7, 0.42], 37, PE, 345, 975);
  k(T.transmite + 0.75, [-6.7, 1.85, 0.62], 37, PE, 335, 985);
  k(TB.vuelve + 0.05, [-7.0, 2.3, 0.5], 39, PE, 365, 1010);
  // 8 · él a un lado y la explosión al otro: seis segundos en medio
  k(T.fogonazo + 0.1, [-8.7, 4.15, 0.45], 44, DE, 725, 610);
  k(T.seis, [-9.5, 5.15, 0.70], 48.5, DE, 722, 625);
  k(T.distancia + 0.4, [-9.9, 5.70, 0.95], 50, DE, 724, 640);
  k(T.b8, [-9.7, 5.72, 0.60], 50, DE, 716, 640);
  k(T.comenta + 0.20, [-9.9, 5.95, 0.40], 49, DE, 700, 640);
  // 9 · las letras gigantes revientan solas en el cuadro; el dron baja y por debajo entran los tres, de cara, que ni se enteran: están con el móvil
  k(T.marca + 0.10, [-10.3, 6.9, 0.30], 46.5, LE, 541, 1225);
  k(T.marca + 0.62, [-9.3, 6.0, 0.05], 44, LE, 540, 1215);
  k(T.estudiar + 0.26, [-7.2, 3.12, -0.30], 42, LE, 540, 1116);
  k(TB.precio, [-6.75, 2.74, -0.34], 41, LE, 540, 1106);
  k(TB.casa + 0.02, [-6.35, 2.60, -0.34], 40, LE, 540, 1100);
  // 10 · y a casa, que ya está al lado
  k(TB.casa + 0.62, [-6.45, 2.45, -0.16], 32, DE, 690, 790);
  k(TB.fin5 + 0.10, [-6.35, 2.10, -0.05], 26, DE, 735, 765);
  K.sort((a, b) => a[0] - b[0]);
  // el último fotograma es el primero: las claves del principio se repiten al final (el vídeo enlaza consigo mismo)
  const K0 = K.slice(0, 2).map(q => [q[0] + T.end, q[1], q[2], q[3]]); K.unshift([K[K.length - 1][0] - T.end, K[K.length - 1][1], K[K.length - 1][2], K[K.length - 1][3]]); K.push(...K0);
  return K;
}
export function toma(K, t) {                                       // la toma en el instante t: { p, f, fov } (Hermite por las claves)
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], h = K[i + 1][0] - t0, u = Math.min(1, Math.max(0, (t - t0) / h)), u2 = u * u, u3 = u2 * u, w = [2 * u3 - 3 * u2 + 1, h * (u3 - 2 * u2 + u), -2 * u3 + 3 * u2, h * (u3 - u2)];
  const una = c => { const g = j => c(K[j]), s = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (g(b) - g(a)) / (K[b][0] - K[a][0]); }; return w[0] * g(i) + w[1] * s(i) + w[2] * g(i + 1) + w[3] * s(i + 1); };
  return { p: [una(k => k[1].x), una(k => k[1].y), una(k => k[1].z)], f: [una(k => k[2].x), una(k => k[2].y), una(k => k[2].z)], fov: una(k => k[3]) };
}
