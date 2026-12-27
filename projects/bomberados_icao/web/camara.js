// CÁMARA de «Piden un kilo»: UN DRON que no para, sin cortes (Hermite). Empieza detrás de los bomberos, sigue al agua hasta el fuego, rodea el helicóptero, vuelve al hombro de
// Iker, sale por encima del cortado hacia la ladera de las letras, sube hasta ver el horizonte y acaba donde empezó.
// Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920). El foco va a 40 m por ese rayo.
import { CAIDA, GENTE } from './sitios.js';
import { CAM, base } from './pagina.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px, py) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov]), c = (t, C, d = [0, 0, 0]) => { const B = base(C), p = C.p.map((x, i) => x + d[i]); K.push([t, V(...p), V(...p.map((x, i) => x + 40 * B.f[i])), C.fov]); };
  // la cámara C girada «g» grados alrededor de lo que mira (el centro de la página, a 92 m) y «d» metros más atrás: lo escrito sigue en su sitio y se nota el volumen
  const arco = (t, C, g, d = 0) => { const B = base(C), D = 92, q = C.p.map((x, i) => x + D * B.f[i]), a = g * Math.PI / 180, x = C.p[0] - q[0], z = C.p[2] - q[2], p = [q[0] + (x * Math.cos(a) + z * Math.sin(a)) * (1 + d / D), C.p[1] + d * 0.3, q[2] + (-x * Math.sin(a) + z * Math.cos(a)) * (1 + d / D)], f = [0, 1, 2].map(i => q[i] - p[i]), l = Math.hypot(...f); K.push([t, V(...p), V(...p.map((v, i) => v + 40 * f[i] / l)), C.fov]); };
  const he = (t, d = 0) => { const p = S.heli(t).pos; return [p[0], p[1] + d, p[2]]; }, IK = [GENTE.iker.x, 1.6, GENTE.iker.z];
  // 1 · todo de un vistazo: el fuego, los cuatro y la pesa. Y el dron se lanza detrás del agua
  k(-0.6, [9.6, 7.9, 22.4], 50, he(-0.6, -8.4), 575, 1000);
  k(T.kilo, [8.4, 7.8, 20.0], 50, he(T.kilo, -8.4), 565, 1000);
  k(TB.cae + 0.25, [6.0, 9.4, 15.2], 50, [-14.0, 0.8, -12.8], 540, 1000);
  k(TB.golpe - 0.1, [3.2, 12.0, 9.4], 51, [CAIDA.x, -8, CAIDA.z], 520, 1060);
  k(T.error, [1.7, 13.2, 7.4], 52, [CAIDA.x, -4, CAIDA.z], 520, 1080);
  // 2 · el helicóptero, de cerca
  k(T.kilo2 + 0.1, [1.0, 13.0, 6.2], 50, he(T.kilo2 + 0.1), 540, 860);
  k(T.ka + 0.1, [0.6, 12.2, 5.4], 49, he(T.ka + 0.1), 540, 830);
  k(T.heli + 0.35, [1.8, 9.8, 6.2], 49, he(T.heli + 0.35), 545, 740);
  // 3 · la emisora de Iker: la K se rompe, KILO llega
  k(T.con + 0.45, [3.9, 4.8, 8.4], 50, he(T.con + 0.45), 585, 610);
  k(T.una + 0.1, [4.5, 3.3, 9.0], 50, IK, 290, 1245);
  k(T.pierde + 0.1, [4.35, 3.0, 8.7], 50, IK, 285, 1255);
  k(T.palabra - 0.1, [4.2, 3.1, 8.5], 50, he(T.palabra - 0.1), 500, 520);                                               // KILO llega: el helicóptero no se sale del cuadro hasta que contesta
  k(T.no + 0.12, [3.9, 3.9, 7.9], 50, he(T.no + 0.12), 450, 560);
  // 4 · por encima del cortado: ICAO
  k(T.codigo + 0.02, [2.5, 7.4, 4.6], 51, [0, -12, -82], 640, 985);
  arco(T.icao + 0.1, CAM.icao, 4.5, 5);
  arco(T.reves + 0.1, CAM.icao, 1.8, 2.4);
  arco(T.aviacion, CAM.icao, -1.5, 0.6);
  arco(T.internacional + 0.6, CAM.icao, -4.4, -0.4);
  // 5 · la tabla y, detrás, monte tras monte, el horizonte
  c(T.letra3 + 0.1, CAM.tabla, [-3.2, -2.6, -2.0]);
  c(T.palabra2 + 0.15, CAM.tabla, [-0.6, 0, 0]);
  c(T.codigo2, { ...CAM.tabla, cabeceo: -19 }, [0, 1.6, 1.8]);
  c(T.mas + 0.05, { ...CAM.lejos, cabeceo: -7.5, fov: 51.5 }, [0, -3.0, -3.0]);
  c(T.nivel + 0.1, CAM.lejos, [0, 0, 0]);
  c(T.internacional2 + 0.45, { ...CAM.lejos, cabeceo: -0.8 }, [1.0, -0.8, 1.2]);
  // 6 · Iker y su nombre · 7 · «¿cómo te llamas?»: la tabla entera detrás de Iker, que se vuelve
  c(T.india + 0.15, CAM.iker, [0.2, 1.0, 0.9]);
  c(T.romeo + 0.2, CAM.iker, [0, 0, 0]);
  c(T.radio, CAM.tu, [0.5, 0, 0.5]);
  c(T.comenta + 0.3, CAM.tu, [-0.5, 0.1, -0.6]);
  // 8 · la oferta y vuelta a casa
  arco(T.bomberos + 0.1, CAM.oferta, -0.5, 1.0);
  arco(T.mandaselo - 0.12, CAM.oferta, 1.2, -1.0);
  k(T.mandaselo + 0.95, [6.6, 10.4, 18.4], 51, [-11, -4, -60], 540, 960);
  K.sort((a, b) => a[0] - b[0]);
  for (const d of [0, 0.5]) { const q = toma(K, d); K.push([T.end + d, V(...q.p), V(...q.f), q.fov]); }                    // el último fotograma es el primero: el vídeo enlaza consigo mismo
  return K;
}
export function toma(K, t) {                                       // la toma en el instante t: { p, f, fov } (Hermite por las claves)
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], h = K[i + 1][0] - t0, u = Math.min(1, Math.max(0, (t - t0) / h)), u2 = u * u, u3 = u2 * u, w = [2 * u3 - 3 * u2 + 1, h * (u3 - 2 * u2 + u), -2 * u3 + 3 * u2, h * (u3 - u2)];
  const una = c => { const g = j => c(K[j]), s = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (g(b) - g(a)) / (K[b][0] - K[a][0]); }; return w[0] * g(i) + w[1] * s(i) + w[2] * g(i + 1) + w[3] * s(i + 1); };
  return { p: [una(k => k[1].x), una(k => k[1].y), una(k => k[1].z)], f: [una(k => k[2].x), una(k => k[2].y), una(k => k[2].z)], fov: una(k => k[3]) };
}
