// EL MAPA de «¡Se ata los cordones… y la cuerda, sin atar!» (metros; Y arriba; la coronación de la presa es y = 0). Aguas abajo (EL VACÍO) es +Z; aguas arriba (el lago), −Z.
// La PRESA es un arco muy abierto: el borde de aguas abajo pasa por (0, 0, 0) y sus dos extremos vienen hacia +Z. El dron empieza por fuera del borde, en +X, mirando A LO LARGO de la presa (hacia −X): a la izquierda, el vacío; a la derecha, la coronación.
// De la frase 5 en adelante baja por la pared y se va girando hasta mirarla de frente (−Z). El sol, bajo, entra por +X y +Z (E.dir): de lado en la pared y de frente en la cara de él. NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), f), mx(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
export const fb = (x, y) => 0.53 * n2(x, y) + 0.27 * n2(x * 2.03 + 11, y * 2.03 + 5) + 0.13 * n2(x * 4.1 + 3, y * 4.1 + 17) + 0.07 * n2(x * 8.3 + 1, y * 8.3 + 9);

// ------------------------------------------------------------------ LA PRESA
export const ARCO = { R: 200, ancho: 5.0, alto: 112, x0: -84, x1: 80, canto: 0.05 };                // R: radio del borde de aguas abajo · ancho de la coronación · alto de la pared · extremos · radio del canto
export const borde = x => ARCO.R - Math.sqrt(ARCO.R * ARCO.R - x * x);                              // z del borde de aguas abajo en la coronación
export const talud = d => (d < 32 ? 0 : 0.0026 * (d - 32) ** 2);                                    // cuánto sale la pared hacia +Z a la profundidad d (a plomo los primeros 32 m)
export const enPared = (s, d, e = 0) => { const a = s / ARCO.R, r = ARCO.R - talud(d) - e; return [r * Math.sin(a), -d, ARCO.R - r * Math.cos(a)]; };      // s: metros a lo largo del arco (≈ x) · d: profundidad · e: separación de la pared
export const LAGO = -2.4;                                                                           // nivel del agua, aguas arriba

// ------------------------------------------------------------------ EL VALLE (aguas abajo): 110 m más abajo. Al pie de la presa tuerce a la izquierda y se va, largo, hacia −X: es lo que ve el dron al mirar a lo largo de la pared. u = −x (metros valle abajo)
export const VALLE = { suelo: -110 };
export const pieD = u => Math.max(34.5, 0.222 * u + 2);                                             // z del pie de la ladera del estribo (la de la derecha: un tajo de roca)
export const pieI = u => pieD(u) + 92 + 0.03 * Math.max(0, u);                                      // z del pie de la ladera de enfrente (bosque)
export const rio = u => mx(56, 0.305 * u + 0.063 * u * Math.sin(2 * Math.PI * (u - 160) / 165 + 0.9 * Math.sin(u / 90)), sm(90, 200, u));      // z del eje del río: eses
export const pista = u => mx(mx(41, 0.30 * u - 5, sm(110, 215, u)), 0.40 * u + 6, sm(232, 345, u)) + 3 * Math.sin(u / 38) * sm(300, 420, u);      // z del eje de la carretera: cruza el río una vez, por un puente (u ≈ 235), y luego va por la otra orilla
export const CAMION = { u: 161, dz: 0.4 };                                                          // el camión de bomberos, diminuto, en la carretera
const _W = u => mx(16, 60, sm(88, 200, u));                                                         // lo que tarda el tajo en llegar arriba
export function hT(x, z) {
  const u = -x, zb = borde(cl(x, -150, 150)), w = (u < 84 ? zb + 15.8 + 0.2 + 1.2 * (n2(z * 0.35, 7.7) - 0.3) * sm(70, 80, u) - 11 * sm(83.5, 72, u) - 400 * sm(72, 60, u) : pieD(u)) - z, n3 = fb(x * 0.021 + 5, z * 0.021), n4 = fb(x * 0.075, z * 0.075 + 4), n5 = n2(x * 0.32, z * 0.32), baja = 0.006 * Math.max(0, u - 100); let y;
  if (w <= 0) {                                                                                      // el fondo y la ladera de enfrente
    const v = z - pieI(u) + 34 * (fb(u * 0.011 + 3, 2.2) - 0.5) * sm(120, 260, u), r = Math.abs(z - rio(u)); y = VALLE.suelo - baja + 1.6 * (n3 - 0.5) + 0.5 * (n5 - 0.5) + 2.6 * sm(14, 40, r); y = mx(VALLE.suelo - baja - 1.7, y, sm(6.5, 11, r));
    y = mx(y, VALLE.suelo - baja + 0.35, sm(9, 4, Math.abs(z - pista(u))) * sm(8, 11, r)); { const e = Math.hypot((x - 12) / 25, (z - 57.5) / 13.8); y = mx(VALLE.suelo - 1.8, y, sm(0.86, 1.04, e)); }      // la carretera, y el cuenco al pie de la presa
    if (v > 0) { const lo = v + 26 * (n3 - 0.5) * sm(0, 40, v); y += 0.74 * Math.max(0, lo) * sm(0, 22, lo) - 0.33 * Math.max(0, lo - 150) - 0.22 * Math.max(0, lo - 330) + (15 * (fb(x * 0.013, z * 0.013 + 9) - 0.5) + 7 * (n4 - 0.5)) * sm(10, 60, lo); }
  } else {                                                                                           // el tajo del estribo, y arriba el rellano
    const W = _W(u), qa = 15.8 - w + 2.2 * (n4 - 0.5) + 1.3 * (n5 - 0.5), A = qa > 0 ? -(32 + Math.sqrt(qa / 0.0026)) : 0, k = (w + (9 * (n3 - 0.5) + 5 * (n4 - 0.5)) * sm(0, 10, w)) / W, B = -110 + 110 * (0.58 * sm(-0.06, 0.40, k) + 0.12 * cl((k - 0.30) / 0.3) + 0.30 * sm(0.52, 1.0, k));
    y = mx(A, B, sm(90, 175, u)) - baja * (1 - cl(w / W)); const o = w - W; if (o > 0 || y > -0.5) { const ar = Math.max(0, o); y = Math.max(y, 0) + 0.8 + 0.050 * ar + sm(170, 620, u) * 0.10 * ar + (7 * (n3 - 0.5) + 2 * (n4 - 0.5)) * sm(6, 60, ar); }
    y += (1.8 * (n4 - 0.5) + 1.1 * (n5 - 0.5)) * sm(0, 4, w) * sm(95, 130, u);
  }
  if (x > -82.5 && x < ARCO.x1 + 3 && z < zb - 1.4) y = z > zb - 5.2 ? -9 : LAGO - 5;                                            // detrás de la presa, el vaso del lago
  const or = (u - 84) * 0.75 - 4; if (u > 84 && -z > or + 14 * (n3 - 0.5)) y = Math.min(y, LAGO + 0.4 - 0.35 * (-z - or - 14 * (n3 - 0.5)));      // la orilla del lago
  if (u < 84 && z < zb - 5 || (u > 84 && -z > or + 30)) { const f = Math.max(0, -z - 520 - 0.2 * u + 90 * (fb(x * 0.004, 4.4) - 0.5)); if (f > 0) y = Math.max(y, LAGO - 5 + 0.34 * f + 26 * (n3 - 0.5) * sm(0, 90, f)); }      // la otra orilla, lejos
  return y;
}

// ------------------------------------------------------------------ ÉL, sentado en el borde: la cadera; mira hacia el dron (yaw 0 mira a +Z · 90 a +X). La bota izquierda, encima de la saca de la cuerda; la derecha cuelga por fuera
export const NOVATO = { x: 0.00, z: -0.155, y: 0.118, yaw: 66 };
export const SACA = { x: 0.64, z: -0.33, r: 0.135, largo: 0.50, yaw: 0 };                           // la saca de la cuerda, tumbada: un cilindro de lona con el eje a lo largo de Z
export const HUECO = { x0: -2.6, x1: 3.6 };                                                         // el tramo sin barandilla (con la cadena quitada)
// ------------------------------------------------------------------ LA CUERDA, sobre la coronación: va de la anilla de su pecho al MONTÓN (junto a la bota), hace unas eses y acaba en LA PUNTA, a un palmo del mosquetón abierto. Los puntos, desde la punta
export const RC = 0.0082;                                                                           // radio de la cuerda (un poco más gorda que la de verdad, 11–13 mm: se tiene que ver)
export const MONTON = { x: 1.00, z: -0.17, r: 0.150 };                                              // el montón de cuerda, junto a la bota
export const ESES = [[1.262, -0.268], [1.224, -0.318], [1.226, -0.382], [1.276, -0.430], [1.342, -0.468], [1.372, -0.530], [1.342, -0.592], [1.262, -0.612], [1.178, -0.584], [1.118, -0.514], [1.092, -0.434], [1.098, -0.364], [1.120, -0.300]];
export const SEGURO = { x: 1.560, z: -0.372, hacia: [-0.955, 0.296] };                                // el anclaje: el punto donde se juntan las dos cintas, y hacia dónde apunta su mosquetón (en el suelo)
export const MOSQ = { esc: 1.15, largo: 0.108, gaza: 0.155 };                                         // el mosquetón de los seguros: escala, del aro al fondo de dentro, y de ahí al centro del nudo en ocho
export const CAE = { x: 1.02, z: 0 };                                                               // por dónde cae la cuerda (y por dónde baja luego, tensa)
export const PALMO = [1.045, -0.165];                                                               // dónde la clava el guante: a un palmo del vacío
export const PT = [1.0285, 0.0082, -0.1552];                                                        // la punta, clavada (sale de hornea_cuerda.mjs: si cambia, lo avisa cuerda.js)
export const FORMAS = { p: [1.17, 0.91, -0.13], yaw: 114 };                                            // el «escaparate» de las tres formas: el centro entre sus dos manos (casi encima del borde: detrás, el valle), y hacia dónde miran (el dron)
// ------------------------------------------------------------------ LA VETERANA
export const VETERANA = { lejos: { x: -7.2, z: -3.9, yaw: 172 }, clava: { x: 0.978, z: -0.925, yaw: 18.8 }, formas: { x: 0.913, z: -0.366, yaw: 35.3 } };      // raíz y rumbo: junto al pretil del lago · de rodillas, estirada hacia la punta · de rodillas, enseñando la cuerda, la cara hacia el dron
// ------------------------------------------------------------------ ABAJO, en la pared: él, descolgado, la cuerda azul y la naranja unidas, el rollo y la lona. El dron lo mira desde +X, pegado a la pared y A LO LARGO: la pared a la derecha del cuadro y el valle a la izquierda
export const COLGADO = { s: 1.02, d: 24.95, e: 0.86, yaw: 148, yawB: 118 };                           // su cadera: s, profundidad y separación de la pared; hacia dónde mira (180 = la pared · 90 = el dron), y cuando enseña la bota (yawB)
export const LONA = { s: -4.35, d0: 23.95, d1: 35.88, ancho: 9.6, e: 0.22, r: 0.30 };               // centro, profundidad del borde de arriba y del de abajo (desenrollada), ancho, separación de la pared y radio del rollo. El borde derecho, en s = 0,45
export const UNION = [0.30, -23.12, 0.52];                                                          // el nudo que une la cuerda naranja y la azul
export const CABO = [0.56, -24.44, 0.92];                                                           // el cabo del nudo del rollo: de aquí tira él
