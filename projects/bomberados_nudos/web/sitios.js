// EL MAPA de «¡Se ata los cordones… y la cuerda, sin atar!» (metros; Y arriba; la coronación de la presa es y = 0). Aguas abajo (EL VACÍO) es +Z; aguas arriba (el lago), −Z.
// La PRESA es un arco muy abierto: el borde de aguas abajo pasa por (0, 0, 0) y sus dos extremos vienen hacia +Z. El dron empieza por fuera del borde, en +X, mirando A LO LARGO de la presa (hacia −X): a la izquierda, el vacío; a la derecha, la coronación.
// De la frase 5 en adelante baja por la pared y se va girando hasta mirarla de frente (−Z). El sol, bajo, entra por +X y +Z (E.dir): de lado en la pared y de frente en la cara de él. NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), f), mx(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
export const fb = (x, y) => 0.53 * n2(x, y) + 0.27 * n2(x * 2.03 + 11, y * 2.03 + 5) + 0.13 * n2(x * 4.1 + 3, y * 4.1 + 17) + 0.07 * n2(x * 8.3 + 1, y * 8.3 + 9);

// ------------------------------------------------------------------ LA PRESA
export const ARCO = { R: 200, ancho: 5.0, alto: 62, x0: -84, x1: 80, canto: 0.05 };                // R: radio del borde de aguas abajo · ancho de la coronación · alto de la pared · extremos · radio del canto
export const borde = x => ARCO.R - Math.sqrt(ARCO.R * ARCO.R - x * x);                              // z del borde de aguas abajo en la coronación
export const talud = d => (d < 32 ? 0 : 0.0026 * (d - 32) ** 2);                                    // cuánto sale la pared hacia +Z a la profundidad d (a plomo los primeros 32 m)
export const enPared = (s, d, e = 0) => { const a = s / ARCO.R, r = ARCO.R - talud(d) - e; return [r * Math.sin(a), -d, ARCO.R - r * Math.cos(a)]; };      // s: metros a lo largo del arco (≈ x) · d: profundidad · e: separación de la pared
export const LAGO = -2.4;                                                                           // nivel del agua, aguas arriba

// ------------------------------------------------------------------ EL VALLE (aguas abajo) y los montes: altura del terreno en (x, z)
export const VALLE = { suelo: -62, izq: -21, der: 26 };                                             // y del fondo · dónde empieza cada ladera al pie de la presa
export const rio = z => -2 + 7 * Math.sin((z - 6) * 0.028) * sm(4, 40, z);                          // x del eje del río
export const PISTA = { s: 0.42, ancho: 5.2 };                                                       // la pista de la ladera izquierda: a qué fracción de la altura
const _pista = z => VALLE.suelo * (1 - PISTA.s) - 0.055 * (z - 10);                                  // y de la pista (baja hacia aguas abajo)
export function hT(x, z) {
  const lado = x < 0 ? -1 : 1, zb = borde(cl(x, -150, 150)), ab = z - zb;                            // ab > 0: aguas abajo
  const w0 = x < 0 ? VALLE.izq - x : x - VALLE.der, w = w0 + 5 * (fb(z * 0.045 + 3 * lado, 1.7) - 0.5) * sm(0, 25, w0) + sm(20, 90, ab) * (x < 0 ? 6 : 9), H = -VALLE.suelo;
  // la ladera: escarpe de roca con rellanos, y arriba el monte
  const pend = x < 0 ? 1.06 : 1.18; let y = VALLE.suelo + (w < 0 ? 0.9 * fb(x * 0.09, z * 0.09) : pend * w); const e = sm(0, 14, w);
  if (y > 0) y = 0 + (y) * 0.46 + 7 * (fb(x * 0.018 + 5, z * 0.018) - 0.5) * sm(0, 25, y);
  y += e * (5.2 * (fb(x * 0.052 + 9, z * 0.052) - 0.5) + 2.4 * (fb(x * 0.17, z * 0.17 + 4) - 0.5) + 0.9 * (n2(x * 0.55, z * 0.55) - 0.5)) * (y > -6 && Math.abs(ab) < 30 ? 0.35 + 0.65 * sm(6, 30, Math.abs(ab)) : 1);
  // la pista de la ladera izquierda: un rellano
  if (x < 0 && ab > 0) { const yp = _pista(z), d = Math.abs(y - yp); y = mx(yp, y, sm(2.2, 5.4, d)); }
  if (w0 < 2 && ab > 0) { const r = Math.abs(x - rio(z)); y = mx(VALLE.suelo - 1.6, y, sm(6, 11, r)); }        // el cauce
  if (ab < -ARCO.ancho) { const y0 = y, o = -ab - ARCO.ancho, yl = LAGO - 6 + sm(0, 60, Math.max(x < 0 ? -x - 74 : x - 70, 0) + o * 0.0) * 40; void yl; const wl = Math.max(0, (x < 0 ? -x - 76 - 0.10 * o : x - 72 - 0.12 * o) + 14 * (fb(z * 0.02, lado * 3.1) - 0.5) * sm(0, 40, o)), fondo = Math.max(0, o - 330); y = LAGO - 5 + 0.60 * wl + 0.36 * fondo + sm(4, 40, wl + fondo) * (9 * (fb(x * 0.02 + 2, z * 0.02) - 0.5) + 2.5 * (fb(x * 0.09, z * 0.09) - 0.5)); y = mx(y, mx(y0, y, sm(0, 26, o)), sm(ARCO.x1 - 4, ARCO.x1 + 6, Math.abs(x))); }      // fuera de la presa, los dos montes se funden (sin escalón)
  return y;
}
export const CAMION = { x: -43.5, z: 12.0, yaw: 0.10 };                                             // el camión de bomberos, diminuto, en la pista

// ------------------------------------------------------------------ ÉL, sentado en el borde: la cadera; mira hacia el dron (yaw 0 mira a +Z · 90 a +X). La bota izquierda, encima de la saca de la cuerda; la derecha cuelga por fuera
export const NOVATO = { x: 0.00, z: -0.155, y: 0.118, yaw: 66 };
export const SACA = { x: 0.64, z: -0.33, r: 0.135, largo: 0.50, yaw: 0 };                           // la saca de la cuerda, tumbada: un cilindro de lona con el eje a lo largo de Z
export const HUECO = { x0: -2.6, x1: 3.6 };                                                         // el tramo sin barandilla (con la cadena quitada)
// ------------------------------------------------------------------ LA CUERDA, sobre la coronación: va de la anilla de su pecho al MONTÓN (junto a la bota), hace unas eses y acaba en LA PUNTA, a un palmo del mosquetón abierto. Los puntos, desde la punta
export const RC = 0.0082;                                                                           // radio de la cuerda (un poco más gorda que la de verdad, 11–13 mm: se tiene que ver)
export const MONTON = { x: 1.00, z: -0.17, r: 0.150 };                                              // el montón de cuerda, junto a la bota
export const ESES = [[1.262, -0.268], [1.222, -0.322], [1.228, -0.396], [1.300, -0.462], [1.420, -0.520], [1.500, -0.630], [1.470, -0.760], [1.330, -0.830], [1.180, -0.790], [1.090, -0.670], [1.075, -0.530], [1.095, -0.420], [1.120, -0.330]];
export const SEGURO = { x: 1.560, z: -0.372, hacia: [-0.955, 0.296] };                                // el anclaje: el punto donde se juntan las dos cintas, y hacia dónde apunta su mosquetón (en el suelo)
export const MOSQ = { esc: 1.15, largo: 0.108, gaza: 0.155 };                                         // el mosquetón de los seguros: escala, del aro al fondo de dentro, y de ahí al centro del nudo en ocho
export const CAE = { x: 1.02, z: 0 };                                                               // por dónde cae la cuerda (y por dónde baja luego, tensa)
export const PALMO = [1.045, -0.165];                                                               // dónde la clava el guante: a un palmo del vacío
export const PT = [1.0270, 0.0082, -0.150];                                                        // la punta, clavada (sale de hornea_cuerda.mjs: si cambia, lo avisa cuerda.js)
export const FORMAS = { p: [1.20, 0.88, -0.345], yaw: 126 };                                            // el «escaparate» de las tres formas: el centro entre sus dos manos, y hacia dónde miran (el dron)
// ------------------------------------------------------------------ LA VETERANA
export const VETERANA = { lejos: { x: -7.2, z: -3.9, yaw: 172 }, clava: { x: 0.99, z: -0.72, yaw: 4 }, formas: { x: 0.985, z: -0.64, yaw: 42 } };      // raíz y rumbo: junto al pretil del lago · de rodillas, estirada hacia la punta · de rodillas, enseñando la cuerda
// ------------------------------------------------------------------ ABAJO, en la pared: él, descolgado, la cuerda azul y la naranja unidas, el rollo y la lona
export const COLGADO = { s: 1.03, d: 24.95, e: 0.74, yaw: 150, anilla: [1.06, -24.62, 0.66] };        // su cadera: s, profundidad y separación de la pared; hacia dónde mira (180 = la pared); y por dónde le llega la cuerda (aprox.; la de verdad la da novato.anilla())
export const LONA = { s: -9.95, d0: 23.75, d1: 49.35, ancho: 20.6, e: 0.10, r: 0.42 };              // centro, profundidad del borde de arriba y del de abajo (desenrollada), ancho, separación de la pared y radio del rollo
export const UNION = [0.17, -23.18, 0.075];                                                         // el nudo que une la cuerda naranja y la azul
export const CABO = [0.44, -24.36, 0.94];                                                           // el cabo del nudo del rollo: de aquí tira él
