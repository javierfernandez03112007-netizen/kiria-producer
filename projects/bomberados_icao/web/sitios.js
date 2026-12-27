// EL MAPA de «Piden un kilo» (metros; Y arriba; la cámara casi siempre mira a −Z). Una vaguada: a este lado, el MIRADOR (y ≈ 0), una pista de tierra donde están los cuatro
// bomberos y la autobomba; el terreno cae a pico hasta el fondo (z ≈ −32, y ≈ −40) y enfrente sube la LADERA (50 %), partida por un cortafuegos que se abre hacia arriba:
// LA PÁGINA, donde se plantan las letras. A la izquierda de la página, el pinar que arde; a la derecha, el que sigue verde. NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fb = (x, y) => 0.5 * n2(x, y) + 0.3 * n2(x * 2.03 + 7.1, y * 2.03) + 0.2 * n2(x * 4.1 - 3.3, y * 4.1);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }, smax = (a, b, k) => -smin(-a, -b, k);

export const VIENTO = [2.6, 0, -1.2];
export const FONDO = { z: -32, y: -40 }, LADERA = 0.5, CRESTA = { z: -142, y: 13 };
export const borde = x => 0.7 * Math.sin(x * 0.21 + 0.7) + 1.0 * Math.sin(x * 0.083 + 2.1);                 // z del filo del mirador
export const medio = z => 20.5 + 0.2 * (-53 - z);                                                            // media anchura de la página (el cortafuegos) a esa z
export const enPagina = (x, z, m = 0) => z < -44 && z > -134 && Math.abs(x) < medio(z) + m;
// altura del terreno
export function hT(x, z) {
  const b = borde(x), lla = 0.05 * Math.max(0, z - b) * sm(24, 60, z) + 0.22 * (fb(x * 0.22, z * 0.22) - 0.5);                                              // la explanada
  const baja = -1.25 * (b - z) + 2.2 * (fb(x * 0.09 + 3, z * 0.09) - 0.5) * sm(0, 6, b - z);                                                             // el cortado
  const fuera = 1 - sm(4, -3, Math.abs(x) - medio(z)), sube = FONDO.y + LADERA * (FONDO.z - z) + (0.5 + 4.2 * fuera) * (fb(x * 0.035 + 9, z * 0.035) - 0.5) + 6 * Math.sin(x * 0.017 + 0.5) * sm(30, 110, Math.abs(x)) + 0.05 * Math.max(0, -x - 40);   // la ladera
  const cre = CRESTA.y + 7 * (fb(x * 0.02 + 4, 1.3) - 0.45) + 0.05 * Math.max(0, -x - 30) - 0.22 * Math.max(0, CRESTA.z - z);
  return smax(smin(lla, baja, 2.6), smin(sube, cre, 9), 7);
}
export const normal = (x, z, e = 0.5) => { const a = hT(x - e, z) - hT(x + e, z), c = hT(x, z - e) - hT(x, z + e), l = Math.hypot(a, 2 * e, c); return [a / l, 2 * e / l, c / l]; };

// el mirador: quién y qué hay (yaw en grados: 0 mira a +Z, 180 a −Z)
export const GENTE = { iker: { x: 1.1, z: 4.7, yaw: 205 }, mando: { x: 3.4, z: 2.9, yaw: 212 }, punta: { x: -2.9, z: 2.8, yaw: 208 }, ayuda: { x: -1.8, z: 4.1, yaw: 208 } };
export const CAMION = { x: 8.4, z: 4.5, yaw: 90 };                                                          // autobomba forestal: 7,2 × 2,5 × 3,1 m; yaw 0 = morro a −Z
// la cámara de LA TABLA: con ella se reparten las 26 palabras (cada una cae en su píxel) y con ella se lee «¿cómo te llamas?»
export const TABLA = { cam: [0, 16, 6], cabeceo: -20, fov: 50, y0: 512, paso: 90, xi: 62, xd: 548, alto: 59 };

// los montes de detrás, uno tras otro hasta el horizonte (los pinta lejos.js): z, x del centro, alto de la cumbre, ancho; cada uno lleva su propia página de palabras
export const MONTES = [{ z: -330, x: 14, y0: 0, y1: 62, ancho: 300 }, { z: -560, x: -70, y0: 20, y1: 118, ancho: 460 }, { z: -900, x: 95, y0: 40, y1: 205, ancho: 720 }, { z: -1500, x: -120, y0: 60, y1: 350, ancho: 1300 }, { z: -2600, x: 160, y0: 80, y1: 560, ancho: 2600 }];
// los pinos: { x, y, z, s, t (tipo 0–8), tono, lado } — «cerca» van de verdad (pinos.js) y el resto, impostores (pinos_lejos.js)
export const PINOS = (() => {
  const L = []; let k = 0;
  const pon = (x, z, s, zona) => { const i = k++; L.push({ x, z, y: hT(x, z) - 0.45, s, t: Math.floor(h1(i * 3.1 + 0.7) * 9), tono: [0.92 + 0.2 * h1(i + 0.1), 0.95 + 0.14 * h1(i + 0.2), 0.9 + 0.1 * h1(i + 0.4)], zona, i }); };
  for (let z = -40; z > -158; z -= 5.0) for (let x = -128; x < 128; x += 5.0) { const a = h1(k * 1.7 + x * 0.31 + z), b = h1(z * 1.3 + x * 0.77), X = x + (a - 0.5) * 4.4, Z = z + (b - 0.5) * 4.4; if (Z > -134 && Math.abs(X) < medio(Z) + 3.0 + 2.5 * n2(Z * 0.12, X > 0 ? 3 : 8)) continue; pon(X, Z, 0.74 + 0.38 * h1(a * 91 + b), 'ladera'); }
  for (let z = -9; z > -40; z -= 6.2) for (let x = -72; x < 72; x += 6.2) { const a = h1(z * 2.7 + x * 0.41), b = h1(z * 0.9 + x * 1.77), X = x + (a - 0.5) * 5.4, Z = z + (b - 0.5) * 5.4; if (h1(a * 53 + b * 7) < 0.3) continue; const s = (0.5 + 0.42 * sm(-8, -26, Z)) * (0.86 + 0.28 * h1(a * 31 + b)); if (X > -26 && X < 28 && hT(X, Z) + 17.6 * s > Math.min(12 - 0.437 * (22 - Z), 16 - 0.762 * (6 - Z)) - 1.5) continue; pon(X, Z, s, 'vaguada'); }
  for (const [x, z, s] of [[-17, 7, 0.9], [-23, 13, 1.0], [-27, 3, 0.85], [-14, 15.5, 0.72], [26, 5, 0.95], [31, 13, 1.05], [23, 16, 0.8], [37, 3, 0.9], [-34, 10, 1.0], [-31, 21, 0.9]]) pon(x, z, s, 'mirador');
  return L.filter(p => !(p.zona === 'ladera' && p.z < -132 && Math.abs(p.x) < 41));                                                                    // el cortafuegos pasa la cresta: por el hueco se ve el horizonte
})();
// LO QUE ARDE. Cada foco: { x, y, z, alto, ancho, fase, k (fuerza de sobra), tipo, g, pino }. Grupos: a, el cortado y la vaguada (lo mata el agua) · c, el pinar de enfrente, a la izquierda
// de la página · d, matorral de los bordes de la página (se consume). «pino»: índice en PINOS del árbol que arde
export const FOCOS = (() => {
  const L = []; let n = 0; const mata = (x, z, alto, ancho, g) => { const i = 900 + n++; L.push({ x, z, y: hT(x, z) - 0.3, alto: alto * (0.8 + 0.5 * h1(i)), ancho: ancho * (0.85 + 0.4 * h1(i + 0.3)), fase: 9 * h1(i + 0.6), k: 0.8 + 0.2 * h1(i + 0.8), tipo: 'matorral', g }); };
  for (const p of PINOS) { const r = h1(p.i * 7.7 + 0.3), a = p.zona === 'vaguada' && p.x < -7 && p.x > -38 && p.z > -31, c = p.zona === 'ladera' && p.x < -19 && p.x > -84 && p.z < -46 && p.z > -128 && r < 0.25;
    if (a || c) L.push({ x: p.x, z: p.z, y: p.y + 0.4, alto: 17.6 * p.s * (1.25 + 0.5 * h1(p.i * 3.3)), ancho: (5.2 + 3.6 * h1(p.i * 5.1)) * p.s, fase: 9 * h1(p.i * 9.1), k: 0.78 + 0.22 * h1(p.i * 2.2), tipo: 'copa', g: a ? 'a' : 'c', pino: p.i }); }
  for (const [x, z, h, w] of [[-5.5, -5.0, 5.0, 5], [-9, -4.6, 6.4, 6], [-13.5, -5.4, 7.4, 7], [-18, -5.0, 8.0, 7], [-23, -5.8, 7.4, 7], [-28, -6.6, 7.0, 7], [-34, -6.5, 6.5, 7], [-11, -9.5, 7.5, 7], [-15.5, -9.5, 8.2, 8], [-21, -10.5, 8.6, 8]]) mata(x, z, h, w, 'a');
  for (const [x, z, h, w] of [[-19.5, -58, 3.0, 5], [-22.5, -72, 3.4, 6], [-25, -86, 3.2, 6], [17, -64, 2.4, 5], [24.5, -92, 2.8, 6], [-28.5, -103, 3.2, 6]]) mata(x, z, h, w, 'd');
  // l · la línea de fuego baja que rodea la página (un lado, la cresta y el pie): no se apaga nunca, y la ladera de las letras está viva
  const linea = (x, z, h, w, tipo = 'llamita') => { const i = 700 + n++; L.push({ x, z, y: hT(x, z) - 0.15, alto: h * (0.7 + 0.7 * h1(i)), ancho: w * (0.8 + 0.5 * h1(i + 0.3)), fase: 9 * h1(i + 0.6), k: 0.82 + 0.18 * h1(i + 0.8), tipo, g: 'l' }); };
  for (let i = 0; i < 12; i++) { const z = -62 - 6.2 * i + 2.4 * (h1(i * 3.1 + 1) - 0.5); linea(medio(z) + 0.6 + 2.2 * h1(i * 5.7 + 2), z, 3.4, 4.0); }        // el lado derecho (por el izquierdo ya arde el pinar)
  for (let i = 0; i < 10; i++) { const x = -34 + 7.6 * i + 3 * (h1(i * 2.3 + 40) - 0.5); linea(x, -138 - 2.5 * h1(i * 1.3 + 50), 4.2, 6.0); }                   // la cresta
  for (let i = 0; i < 13; i++) { const x = -26 + 4.3 * i + 2 * (h1(i * 4.3 + 60) - 0.5); linea(x, -45.6 - 1.8 * h1(i * 2.9 + 70), 5.6, 5.6, 'matorral'); }                   // y el pie: por debajo de la última letra
  return L;
})();
// cuánto está quemado cada pino (0 verde … 1 negro): los que arden y sus vecinos
export const quemado = (() => { const F = FOCOS.filter(f => f.pino !== undefined), Q = new Map(F.map(f => [f.pino, 0.62 + 0.3 * h1(f.pino * 1.9)])); return p => { if (Q.has(p.i)) return Q.get(p.i); let m = 0; for (const f of F) { const d = Math.hypot(p.x - f.x, p.z - f.z); if (d < 9.5) m = Math.max(m, 0.42 * (1 - d / 9.5) + 0.12 * h1(p.i * 4.4)); } const b = Math.abs(p.x) - medio(p.z); if (p.zona === 'ladera' && b < 5.5) m = Math.max(m, 0.34 * h1(p.i * 6.1)); return m; }; })();
export const CAIDA = { x: -19, z: -14, rx: 11, rz: 8 };                                                      // dónde rompe el agua
export const PLANO = (() => { const c = CAIDA, d = 7, b = (hT(c.x + d, c.z) - hT(c.x - d, c.z)) / (2 * d), e = (hT(c.x, c.z + d) - hT(c.x, c.z - d)) / (2 * d); return { a: hT(c.x, c.z) - b * c.x - e * c.z, b, c: e }; })();   // y = a + b·x + c·z
