// CÁMARA de «Se sube a una banqueta»: UN DRON que no para, sin cortes (Hermite), siempre en z > 1,5. Empieza a la izquierda, con el hombre pegado y el joven subiéndose; se pone de frente cuando ella llega; se corre a la derecha con el tercero; baja a ras de suelo (la banqueta le corta el paso);
// sube por los guantes y la pértiga hasta el gancho; se aparta con el tirón; entra a la pinza; se abre con los fusibles (y las farolas); sube con la columna y cae a lo de ella; se va a la ventana de al lado; vuelve de frente con el portazo (la oferta, entera); y acaba donde empezó.
// Claves k(t, [x, y, z], fov, punto, px, py): en ese instante, ese punto del mundo cae en ese píxel (de 1080 × 1920).
import { PELADO, BANQUETA, ELECTRICISTA, ALFOMBRA, BLOQUES, CASA, SENTADO } from './sitios.js';
const F = fov => 960 / Math.tan(fov * Math.PI / 360);
export function foco(p, q, px, py, fov, M = 40) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], az = Math.atan2(dx, -dz), el = Math.atan2(dy, Math.hypot(dx, dz)), nx = (px - 540) / F(fov), ny = (960 - py) / F(fov), N = Math.hypot(nx, ny, 1), R = Math.hypot(1, ny);
  const th = Math.asin(Math.max(-1, Math.min(1, N * Math.sin(el) / R))) - Math.atan(ny), ps = az - Math.atan2(nx, Math.cos(th) - ny * Math.sin(th));
  return [p[0] + M * Math.sin(ps) * Math.cos(th), p[1] + M * Math.sin(th), p[2] - M * Math.cos(ps) * Math.cos(th)];
}
export function keysCamara(T, TB, S, V) {
  const K = [], k = (t, p, fov, q, px = 540, py = 960, calma = 1) => K.push([t, V(...p), V(...foco(p, q, px, py, fov)), fov, calma]);      // calma < 1: por esa clave se pasa más despacio
  const HO = [ELECTRICISTA.x, 1.25, ELECTRICISTA.z], MA = PELADO.p, BQ = [BANQUETA.x, BANQUETA.alto, BANQUETA.z], CO = [BLOQUES.columna.x, 1.9, BLOQUES.columna.z], AL = [ALFOMBRA.x, 0, ALFOMBRA.z + ALFOMBRA.fondo / 2], VE = [(CASA.ventana.x0 + CASA.ventana.x1) / 2, 1.665, CASA.z];
  // 1 · el hombre pegado, a la izquierda; el joven, con un pie en la banqueta, a la derecha. El dron avanza entre los dos
  k(0, [-2.34, 1.55, 4.70], 56.5, [0.24, 1.08, 0.25]);
  k(T.corriente1, [-2.12, 1.50, 4.52], 55.5, [0.26, 1.06, 0.28]);
  k(TB.planta - 0.10, [-1.50, 1.44, 4.12], 54, [0.34, 1.00, 0.36]);
  // 2 · de frente: ella entra corriendo por la izquierda y frena; los tres fusibles, detrás de él
  k(TB.frena - 0.10, [-0.70, 1.72, 5.56], 54.5, [-0.21, 1.12, 0.30]);      // los tres dentro: ella corre, el hombre, y el joven que le pide que corte
  k(TB.rinde, [-0.26, 1.76, 5.92], 53, [-0.13, 1.12, 0.40]);      // los tres enteros: ella busca hueco, él tapa, el joven espera subido
  // 3 · el tercero entra por la derecha y alarga la mano; el joven le sujeta
  k(TB.toca, [0.26, 1.66, 4.60], 51, [0.38, 1.17, 0.35]);
  k(TB.linea[1] - 0.10, [0.48, 1.38, 4.20], 51, [0.40, 1.00, 0.35]);
  // 4 · y baja a ras de suelo: tres pares de botas; solo a la banqueta no le pasa
  k(TB.lineaN[1] + 0.06, [0.62, 0.42, 3.66], 48, [0.50, 0.44, 0.40]);
  k(TB.muere, [0.84, 0.30, 3.00], 46, [0.92, 0.26, 0.76]);
  // 5 · sube a los guantes, sigue la pértiga hasta el gancho, y se aparta con el tirón
  k(T.guantes + 0.36, [0.78, 1.46, 3.70], 46, [0.70, 1.12, 0.62], 540, 1000, 0.7);      // con su cara: los guantes, de cerca, y el casco por debajo del subtítulo
  k(T.pertiga + 0.34, [0.46, 1.58, 4.36], 48, [0.42, 1.08, 0.44], 540, 1000);
  k(TB.gancho[1] + 0.04, [0.26, 1.60, 4.56], 49, [0.36, 1.06, 0.30], 540, 1000);      // del gancho a las botas en la banqueta: se ve quién tira y de quién
  k(TB.suelta + 0.08, [0.24, 1.60, 4.66], 50, [0.38, 1.08, 0.30]);
  k(TB.recibe + 0.06, [0.06, 1.64, 4.56], 50, [0.24, 1.08, 0.26]);
  // 6 · la pinza: el cable sigue vivo
  k(Math.min(TB.vaPinza[1] + 0.06, TB.cambioE - 0.18), [-0.92, 1.80, 2.92], 40, [-0.76, 1.16, 0.00]);      // antes de cambioE: el hombre y el tercero ya han salido por la derecha
  k(TB.amp + 0.36, [-1.16, 1.76, 2.46], 35, [-0.86, 1.10, -0.06]);
  k(TB.niega + 0.40, [-1.06, 1.74, 2.66], 38, [-0.78, 1.22, 0.02]);
  // 7 · ella, entera, con las dos botas en la alfombra; y se abre con los fusibles hasta ver las tres farolas por encima del tejado
  k(T.alfombra - 0.10, [-0.70, 1.64, 4.74], 55, AL, 460, 1470);      // algo a la derecha de ella: se ve la maneta y el fusible, y no solo su espalda
  k(TB.sale[2] + 0.10, [-0.40, 1.70, 5.40], 54.5, AL, 450, 1462);      // la alfombra entera abajo y las tres farolas arriba
  k(TB.sale[0], [-0.14, 1.72, 5.86], 53.5, AL, 405, 1460);
  // 8 · el joven corta el cable; el dron sube con la columna y cae a lo de ella
  k(TB.corta - 0.10, [0.00, 1.56, 4.30], 46, [-1.22, 1.12, 0.25]);      // desde la derecha: se le ve de lado, con la cizalla en el cable
  k(TB.columna[1] + 0.04, [-0.86, 2.30, 6.10], 56, CO, 400, 990);
  k(TB.extractor + 0.18, [-0.34, 1.56, 4.34], 48, [-0.30, 1.24, 0.62], 560, 950);
  k(TB.caeUno + 0.32, [-0.62, 1.74, 5.90], 56, [-0.72, 1.72, 0.80], 540, 960, 0.3);      // 25 contra 1: aguanta hasta que se dice «mil»
  // 9 · la ventana de la casa de al lado; de camino, el hombre, a salvo, con el pulgar arriba
  k(TB.ventana - 0.04, [1.30, 1.70, 5.30], 50, [2.02, 1.02, 1.20]);
  k(TB.ventana + 0.60, [4.08, 1.72, 4.62], 34.6, VE, 540, 1008, 0.12);      // la ventana entera, con pared lisa por encima: ahí va la pregunta
  k(TB.vuelve - 0.19, [4.27, 1.70, 4.42], 33.8, VE, 540, 1008, 0.12);
  // 10 · de frente, con el portazo: la oferta, entera
  k(TB.golpe + 0.20, [0.74, 1.46, 7.10], 50.4, [0.50, 1.17, 0], 540, 1010, 0.10);      // el cartel entero y, a su lado, el joven que lo acaba de cerrar
  k(TB.adios - 0.10, [0.60, 1.42, 6.84], 50.0, [0.475, 1.17, 0], 540, 1010, 0.5);
  k(TB.precio - 0.10, [0.02, 1.36, 6.50], 46, [0, 1.19, 0], 540, 1010, 0.6);      // él se va; la oferta, casi a todo el ancho, y el dron sigue entrando (un 14 %) mientras se dice
  k(TB.seVa, [-0.04, 1.33, 5.66], 46, [0, 1.19, 0], 540, 1010, 0.5);
  // 11 · y se aparta hacia la izquierda mientras el joven vuelve con la banqueta: fotograma 0
  k(TB.abren + 0.10, [-0.26, 1.38, 5.74], 49, [0.16, 1.17, 0.40]);
  k(TB.abiertas + 0.35, [-0.96, 1.44, 5.62], 53, [0.34, 1.14, 0.50]);      // y sigue al joven
  k(T.end - 0.80, [-2.18, 1.54, 4.84], 56, [0.24, 1.08, 0.25]);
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
