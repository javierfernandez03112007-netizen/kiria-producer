// EL MAPA de «¡Con una mano!» (metros; Y arriba; la calle es y = 0). LA ESQUINA de la azotea de un bloque de siete plantas: la medianera (plano x = 30) mira a −X, a un solar; la fachada (plano z = 0) mira a +Z, a una avenida que se va
// recta hacia +X. El dron empieza en el aire, en −X, mirando a lo largo de la avenida: a la izquierda la medianera, a la derecha el vacío. El sol, bajo, entra por −X y +Z (E.dir). NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), f), mx(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
export const fb = (x, y) => 0.53 * n2(x, y) + 0.27 * n2(x * 2.03 + 11, y * 2.03 + 5) + 0.13 * n2(x * 4.1 + 3, y * 4.1 + 17) + 0.07 * n2(x * 8.3 + 1, y * 8.3 + 9);

// ------------------------------------------------------------------ LA CASA: azotea (suelo) en y = PISO, pretil bajo (45 cm) con albardilla; alto = lo alto del pretil
export const PISO = 24.95, CASA = { x0: 30, x1: 47, z0: -16, z1: 0, alto: PISO + 0.45 }, ALBA = CASA.alto + 0.07;      // ALBA: lo alto de la albardilla
// (de la ciudad de «Le cortan el agua»: el solar va de TORRE.x1 a CASA.x0; la torre no está)
export const TORRE = { x0: -14, x1: 13, z0: -18, z1: 0 }, TECHO = 0.5;
export const CALLE = { acera: 4, bordillo: 0.15, calz: 20, acera2: 24 }, OTRO = { x: 96, y: 0, z: 9.5, yaw: -90 };

export const LIBRE = [[30.21, 33.4, -10.4, -0.21], [33.4, 40.5, -1.9, -0.21]];                        // trozos de la azotea sin macetas ni aparatos: [x0, x1, z0, z1]
// ------------------------------------------------------------------ EL APAREJO. Un pescante en la esquina; de su punta cuelga la placa de arriba (dos poleas) y de la cuerda, la de abajo (dos poleas y el cabo atado).
// Los cinco ramales van en fila a lo largo de w, contados desde LA MANO: w = −0,30 · −0,15 · 0 · 0,15 · 0,30 (el último, el cabo atado). Poleas de abajo, en −0,225 y 0,075; las de arriba, en −0,075 y 0,225
export const RC = 0.0100, RP = 0.075;                                                              // radio de la cuerda (algo más gorda que la de verdad: se tiene que ver) y de la roldana (al eje de la cuerda)
export const RAMAL = [-0.30, -0.15, 0, 0.15, 0.30];
export const PUNTA = [29.36, 27.58, 0.62];                                                          // el eje de las poleas de arriba (el centro de la fila)
export const FILA = 84;                                                                             // rumbo de la fila: w va hacia (cos, sen) de este ángulo en (x, z): casi a lo largo de +Z, de cara al dron
export const MASTIL = { x: 31.18, z: -1.16 };                                                       // el mástil del pescante, en la azotea
// ------------------------------------------------------------------ ELLA: en la esquina, con la bota izquierda en el pretil, de cara al dron; tira con la IZQUIERDA (la que le queda del lado de la cuerda)
export const BOMBERA = { x: 30.37, z: -0.31, yaw: -72 };
export const MANO = { baja: [29.885, 26.02, 0.170], alta: [29.915, 26.50, 0.130] };                  // el recorrido del puño en cada tirón
// ------------------------------------------------------------------ ÉL: cuelga de la placa de abajo, en un triángulo de rescate, sobre la calle
export const HOMBRE = { yaw: -92, engancha: [0, 0.50, 0.19], cae: 1.00 };                         // engancha: del centro de las caderas al mosquetón del triángulo (en sus ejes) · cae: del eje de las poleas de abajo a ese mosquetón
// ------------------------------------------------------------------ EL PIANO: el MISMO montaje (pescante, aparejo de cinco ramales y quien tira), 5,4 m más a la izquierda en la misma pared
export const DZ2 = -4.5, mas = (p, dz = DZ2) => [p[0], p[1], p[2] + dz];
export const PUNTA2 = mas(PUNTA), MASTIL2 = { x: MASTIL.x, z: MASTIL.z + DZ2 }, AYUDANTE = { x: BOMBERA.x, z: BOMBERA.z + DZ2, yaw: -72 }, MANO2 = { baja: mas(MANO.baja), alta: mas(MANO.alta) };
export const PIANO = { ancho: 1.50, alto: 1.24, fondo: 0.60, eslinga: 0.72, yFin: 25.05 };             // eslinga: del gancho a la tapa del piano · yFin: el eje de las poleas de abajo cuando el ayudante para
// ------------------------------------------------------------------ LA OFERTA: la lona cae por la medianera. En su marco (grupo girado: +X del marco = +Z del mundo, +Z del marco = −X): s a lo largo, d hacia abajo desde la albardilla, e separación
export const LONA = { s: -9.9, d0: 1.35, ancho: 6.2, e: 0.16, r: 0.19 }; LONA.d1 = LONA.d0 + 25.6 * LONA.ancho / 20.6;      // (el diseño es de 20,6 × 25,6)
export const enPared = (s, d, e = 0) => [s, -d, e];
export const mundoLona = (s, d, e = 0) => [CASA.x0 - e, CASA.alto - d, s];
// ------------------------------------------------------------------ ABAJO: el camión de la mudanza, en el carril de la acera
export const CAMION = { x: 47.0, z: 10.9, largo: 7.0, ancho: 2.3, alto: 3.15 };
