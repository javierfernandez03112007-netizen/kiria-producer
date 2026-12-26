// CÁMARA de «Faltan tres piezas»: UN DRON que no para, sin cortes (Hermite en piezas_real.js). Baja desde el plano entero, se desliza a medio metro del
// asfalto de hueco en hueco —la pieza en las manos del bombero, el fuego detrás y arriba—, sube con la ola, vuelve al racor atascado y acaba en el mupi.
// Claves [t, posición, foco, fov], colgadas de las cues (T) y de los sucesos (TB): se adapta a la voz. En vez del foco se da qué punto del mundo cae en qué
// píxel (de 1080 × 1920): k(t, [x, y, z], fov, punto, px, py). El foco queda a 9 m por ese rayo, así los giros salen suaves entre lo cercano y lo lejano.
import { HUECOS, VENTANA, CONTENEDOR, MUPI, VERTICAL } from './sitios.js';

const F = fov => 960 / Math.tan(fov * Math.PI / 360);
// foco (a 9 m) que pone el punto q en el píxel (px, py) mirando desde p, sin ladear
export function foco(p, q, px, py, fov, M = 9) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, V) {
  const K = [], k = (t, p, fov, q, px, py) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov]);
  const P = n => { const h = HUECOS[n].p; return [h[0], HUECOS[n].alto, h[2]]; }, FU = [VENTANA.x, VENTANA.y, 0], RAC = [-0.17, 0.12, 12.62], MU = [MUPI.x, MUPI.y0 + MUPI.alto / 2, MUPI.z], VE = [VERTICAL.x, 4, VERTICAL.z];
  // 1 · TODO de un vistazo: el piso ardiendo, la manguera seca y sus tres huecos. Baja sobre la línea
  k(-0.6, [-1.9, 13.4, 39.8], 50, FU, 690, 560);
  k(T.pero - 0.1, [-1.6, 12.2, 37.8], 50, FU, 690, 555);
  k(T.tres + 0.1, [-0.8, 9.2, 33.8], 52, FU, 680, 525);
  k(T.sin + 0.45, [0.2, 5.0, 29.0], 54, FU, 660, 430);
  k(T.llega + 0.1, [0.75, 2.1, 25.6], 51, P(1), 470, 1270);
  // 2 · hueco 1
  k(T.primer + 0.45, [0.8, 0.92, 24.0], 47, P(1), 470, 1330);
  k(T.fina, [0.42, 0.64, 23.56], 44, P(1), 490, 1360);
  k(T.reduccion + 0.1, [-0.12, 0.52, 23.52], 42.3, P(1), 560, 1295);
  k(T.reduccion + 0.55, [0.0, 0.6, 23.5], 42.8, P(1), 520, 1330);
  // 3 · hueco 2: salta por encima de la manguera, por la derecha del bombero que se aparta
  k(T.segundo + 0.19, [1.42, 1.3, 23.0], 47, P(2), 480, 1200);
  k(T.segundo + 0.6, [1.5, 1.5, 21.1], 49, P(2), 400, 1275);
  k(T.gordas, [0.45, 0.74, 19.5], 46, P(2), 480, 1340);
  k(T.enganchan + 0.2, [0.0, 0.58, 19.22], 44, P(2), 510, 1360);
  k(T.adaptador - 0.05, [-0.38, 0.57, 19.22], 43.5, P(2), 540, 1290);
  k(T.adaptador + 0.3, [-0.42, 0.57, 19.24], 43.6, P(2), 545, 1272);
  k(T.adaptador + 0.7, [-0.34, 0.68, 19.32], 44.6, P(2), 535, 1262);
  // 4 · hueco 3: sube y retrocede (una manguera y DOS fuegos) y vuelve a bajar a la Y
  k(T.tercero + 0.26, [0.05, 2.0, 20.15], 51.5, P(3), 500, 1340);
  k(T.dos + 0.3, [0.75, 3.4, 21.0], 56, P(3), 490, 1500);
  k(T.una, [0.33, 2.35, 16.75], 51, P(3), 520, 1330);
  k(T.bifurcacion - 0.05, [0.1, 2.6, 15.6], 47, P(3), 540, 1235);
  // 5 · ¡AGUA!: otra vez TODO, ahora sin huecos
  k(T.bifurcacion + 0.42, [0.08, 2.5, 15.6], 46, P(3), 540, 1235);
  k(T.bifurcacion + 0.82, [0.06, 2.85, 16.9], 48.5, P(3), 543, 1238);
  k(T.puestas - 0.02, [-0.1, 4.9, 23.2], 54, P(3), 540, 1200);
  k(T.agua + 0.13, [-0.45, 9.0, 31.4], 55, FU, 690, 470);
  k(T.agua + 1.0, [-0.2, 10.1, 33.6], 52, FU, 700, 540);
  k(T.apagados + 0.1, [-1.2, 10.5, 34.3], 51, FU, 690, 560);
  // 6 · la vertical, llena: del plano entero al racor, sin volver atrás
  k(T.pero2 - 0.3, [-0.85, 9.4, 33.0], 52, FU, 695, 535);
  k(T.vertical - 0.05, [0.1, 5.5, 25.9], 54, VE, 440, 700);
  k(T.suelta, [0.72, 2.35, 18.3], 52.5, RAC, 475, 1400);
  k(T.arriba, [0.68, 2.05, 17.2], 52.5, RAC, 480, 1430);
  k(T.bloquea + 0.02, [0.42, 1.55, 16.2], 45.5, RAC, 520, 1290);
  k(T.racor2 + 0.02, [0.36, 1.6, 16.25], 44.5, RAC, 525, 1250);
  // 7 · la pregunta: las tres en fila a la izquierda (a la derecha, sus tres lupas)
  k(T.con + 0.08, [0.95, 4.35, 22.0], 50, P(3), 428, 815);
  k(T.vacias - 0.06, [1.5, 7.0, 27.8], 50, P(2), 300, 1035);
  k(T.comenta + 0.65, [1.7, 7.5, 28.6], 48.5, P(2), 300, 1030);
  // 8 · el mupi: entra de frente y sigue empujando despacio (nunca parado)
  k(T.elite + 0.3, [5.7, 3.7, 24.8], 46, MU, 540, 1000);
  k(T.todo - 0.14, [7.35, 2.1, 21.4], 47, MU, 540, 985);
  k(T.precio, [7.1, 1.84, 20.7], 47, MU, 540, 985);
  k(T.euros + 0.3, [6.72, 1.76, 20.4], 47, MU, 540, 985);
  k(T.mandaselo + 0.02, [6.6, 2.0, 21.1], 47.5, MU, 590, 1070);
  // 9 · se aleja: la calle entera, apagada (y vuelve a empezar)
  k(T.contigo - 0.1, [4.0, 6.6, 27.4], 51, FU, 700, 500);
  k(T.end + 0.25, [0.4, 10.6, 35.4], 51, FU, 690, 555);
  K.sort((a, b) => a[0] - b[0]);
  return K;
}
// la toma en el instante t: { p, f, fov } (Hermite por las claves)
export function toma(K, t) {
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], h = K[i + 1][0] - t0, u = Math.min(1, Math.max(0, (t - t0) / h)), u2 = u * u, u3 = u2 * u, w = [2 * u3 - 3 * u2 + 1, h * (u3 - 2 * u2 + u), -2 * u3 + 3 * u2, h * (u3 - u2)];
  const una = c => { const g = j => c(K[j]), s = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (g(b) - g(a)) / (K[b][0] - K[a][0]); }; return w[0] * g(i) + w[1] * s(i) + w[2] * g(i + 1) + w[3] * s(i + 1); };
  return { p: [una(k => k[1].x), una(k => k[1].y), una(k => k[1].z)], f: [una(k => k[2].x), una(k => k[2].y), una(k => k[2].z)], fov: una(k => k[3]) };
}
