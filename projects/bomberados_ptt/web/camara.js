// CÁMARA de «Le cortan el agua»: UN DRON que no para, sin cortes (Hermite). Empieza en lo alto, junto a la cesta, con 20 metros de caída debajo; se tira en picado por debajo de la escala hasta el
// de la bomba; sube a la emisora; vuelve arriba para ver volver el agua; mira por encima de la ciudad al repetidor del cerro; pregunta; la oferta; y acaba donde empezó.
// Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920). El foco va a 40 m por ese rayo.
import { CESTA, HEROE, RADIO, OPERADOR, NOCAE, REPE, LONA, HUECOS } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px, py) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov]);
  const HE = [HEROE.x, CESTA.y + 1.3, HEROE.z], RA = [RADIO.x, RADIO.y, RADIO.z], OP = [OPERADOR.x, 1.35, OPERADOR.z], NO = [NOCAE.x, 0.6, NOCAE.z], TR = [REPE.x, REPE.y + REPE.alto * 0.55, REPE.z], LO = [LONA.x, (LONA.y0 + LONA.y1) / 2, (LONA.z0 + LONA.z1) / 2];
  // 1 · todo de un vistazo: el fuego, él, el chorro, la escala y el vacío. Y el dron se le acerca
  k(0, [-4.1, 22.55, 7.5], 67, HE, 555, 985);
  k(T.justo, [-3.8, 22.1, 7.4], 66, HE, 565, 968);
  k(T.no + 0.05, [-3.65, 21.5, 7.35], 64, HE, 580, 892);
  // 2 · en picado, por debajo de la cesta y de la escala, hasta el de la bomba
  k(T.preguntan + 0.3, [-3.4, 15.8, 6.9], 56, OP, 600, 900);
  k(T.corto + 0.35, [0.4, 9.2, 5.1], 42, OP, 600, 960);
  k(T.ahora + 0.15, [1.7, 7.1, 4.3], 44, OP, 640, 930);
  k(T.oyen, [2.5, 6.0, 3.9], 39, OP, 640, 910);
  k(T.ahora2 + 0.2, [2.6, 5.4, 4.0], 31, OP, 625, 990);
  // 3 · el NO, en el suelo, y el dron ya subiendo; arriba, la emisora
  k(T.no3 - 0.06, [0.3, 7.9, 5.3], 42, NO, 545, 1170);
  k(T.perdio + 0.02, [-1.9, 12.4, 7.2], 54, [5.3, 12.85, 7.4], 690, 960);
  k(T.este + 0.06, [-3.1, 17.3, 7.8], 42, RA, 455, 560);                    // al decir «este», él ya entra en cuadro
  k(T.este + 0.30, [-3.15, 18.45, 7.85], 33, RA, 500, 925);
  k(T.ptt - 0.28, [-3.06, 18.8, 7.7], 25, RA, 490, 925);
  k(T.ptt, [-3.0, 18.95, 7.6], 20, RA, 480, 945);
  // 4 · el botón
  k(T.push + 0.15, [-2.8, 19.2, 7.35], 15, RA, 470, 965);
  k(T.pulsador + 0.3, [-2.62, 19.35, 7.15], 12, RA, 480, 990);
  k(T.transmision + 0.2, [-2.6, 19.5, 7.05], 12.5, RA, 480, 985);
  // 5 · las ondas
  k(T.comunicar + 0.2, [-2.8, 19.62, 7.3], 22, RA, 430, 940);
  k(T.sale, [-3.2, 19.4, 7.6], 21, RA, 440, 940);
  // 6 · pulsado hasta el final; y arriba otra vez: la orden entera baja y el agua vuelve
  k(T.mantenlo + 0.45, [-2.9, 19.2, 7.2], 15, RA, 470, 960);
  k(T.dure + 0.28, [-3.1, 19.9, 7.7], 24, RA, 495, 935);
  k(T.ahora3 + 0.05, [-3.9, 21.7, 7.9], 59, HE, 555, 835);
  k(T.vuelve, [-4.4, 22.6, 8.1], 66, HE, 560, 1060);
  k(T.agua3 + 0.47, [-4.9, 23.3, 9.3], 65, HE, 575, 1180);
  // 7 · por encima de la ciudad: el repetidor
  k(T.semiduplex + 0.5, [-3.4, 27.6, 12.0], 54, TR, 560, 560);
  k(T.pasa + 0.1, [0.4, 30.4, 13.4], 46, TR, 550, 640);
  k(T.repetidor + 0.4, [3.6, 31.8, 14.0], 34, TR, 545, 770);
  // 8 · la llave
  k(T.pulsas + 0.2, [6.0, 32.6, 14.3], 22, TR, 545, 890);
  k(T.subtonos + 0.3, [7.4, 33.0, 14.5], 16.5, TR, 540, 930);
  k(T.llave + 0.12, [7.8, 33.0, 14.5], 14.6, TR, 530, 945);
  k(T.abre + 0.08, [6.9, 32.6, 14.3], 20, TR, 575, 830);
  // 9 · ¿pulsó tarde o soltó pronto? El dron vuelve de espaldas: el candado abierto sigue en cuadro hasta que se dice «lo abre» y él entra al decir «bombero»
  k(T.y9 - 0.10, [3.6, 30.3, 13.3], 33, TR, 800, 410);
  k(T.bombero2 + 0.14, [-0.4, 26.6, 11.7], 45, TR, 1600, -330);
  k(T.pulso + 0.02, [-3.2, 23.4, 9.95], 49, HE, 480, 1100);
  k(T.tarde + 0.38, [-4.1, 21.9, 9.1], 46, HE, 505, 1025);
  k(T.pronto, [-4.3, 21.3, 8.8], 44, HE, 478, 1060);
  k(T.comenta - 0.22, [-4.25, 21.2, 8.9], 43.5, HE, 470, 1060);      // clave de sujeción: sin ella el dron se va al otro lado antes de girar hacia la lona y la tarjeta B pisa el casco
  k(T.comenta + 0.10, [-4.0, 21.15, 9.1], 44, HE, 440, 1065);
  // 10 · la lona de la oferta
  k(T.elite + 0.5, [1.6, 21.4, 11.6], 58, LO, 545, 1000);
  k(T.temario, [4.4, 20.2, 12.0], 51, LO, 540, 1010);
  k(T.euros + 0.1, [5.5, 19.7, 12.7], 48.5, LO, 540, 1010);
  k(T.mandaselo + 0.24, [4.9, 20.0, 13.0], 49.5, LO, 540, 1010);
  // 11 · y a casa
  k(T.mandaselo + 0.80, [1.8, 21.1, 11.8], 57, [22, 13, -2.5], 560, 900);
  k(T.contigo + 0.02, [-2.5, 22.5, 9.4], 62, [9, 15, 3.2], 600, 900);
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
