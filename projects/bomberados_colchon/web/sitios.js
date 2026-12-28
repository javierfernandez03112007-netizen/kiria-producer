// EL MAPA de «¡Ha rescatado un colchón!» (metros; Y arriba; el suelo es y = 0). El dron mira SIEMPRE hacia −Z: a su derecha, +X; a su izquierda, −X. El sol, bajo y dorado, entra por detrás del dron y por la izquierda: en el suelo de las
// salas solo da por el hueco de la puerta, justo donde está HOY el maniquí. De atrás hacia delante: el parque y la TORRE (con la lona de la oferta) · la fila de SALAS de búsqueda, sin techo · el patio · las dos cajas · el arcón con el móvil.
// NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ las SALAS de búsqueda: cinco módulos iguales en fila, de paneles, SIN TECHO. La SUYA es la del centro (i = 0, x = 0)
// interior: x de −1,95 a 1,95 (respecto a su centro) y z de −3,80 a −0,10; el panel de delante ocupa de z = −0,10 a z = 0
export const SALA = { ancho: 3.9, fondo: 3.7, alto: 2.05, grosor: 0.10, paso: 4.1, zd: 0, zi: -0.10, zf: -3.80, n: [-2, -1, 0, 1, 2] };
export const xSala = i => i * SALA.paso;
export const PUERTA = { x0: 0.10, x1: 1.90 };                                                    // el hueco de la puerta (respecto al centro de la sala), de suelo a remate, SIN dintel. La suya, abierta; las otras cuatro, con su cortina de lona echada
export const ESQUINA = { x: -1.44, z: -3.28, yaw: 45 };                                          // «esa esquina»: al fondo a la izquierda. Ahí estaba SIEMPRE el maniquí, sentado de espaldas al rincón y mirando a la puerta: queda su hueco limpio en el serrín
export const MANIQUI = { x: 1.68, z: -0.95, yaw: -90 };                                          // el maniquí HOY: SENTADO en el suelo, con la espalda contra el panel de la derecha (x = 1,95), nada más entrar; mira a −X, piernas estiradas hasta x ≈ 0,80, cabeza a y ≈ 0,86. El serrín de alrededor, intacto
// LA SENDA: el camino gastado de tantas prácticas, de la puerta a la esquina. Puntos [x, z] de una curva suave; ancho útil 0,62. Por ella va él, siempre igual: pasa a 0,5 m de los pies del maniquí. Donde acaba, se agacha y palpa la esquina
export const SENDA = [[0.42, 0.95], [0.36, 0.25], [0.12, -0.55], [-0.30, -1.35], [-0.74, -2.10], [-1.02, -2.60]], SENDA_ANCHO = 0.62;
const P0 = SENDA[0], PN = SENDA[SENDA.length - 1], CT = [[2 * P0[0] - SENDA[1][0], 2 * P0[1] - SENDA[1][1]], ...SENDA, [2 * PN[0] - SENDA[SENDA.length - 2][0], 2 * PN[1] - SENDA[SENDA.length - 2][1]]];
const cr = (i, u) => [0, 1].map(k => { const a = CT[i][k], b = CT[i + 1][k], c = CT[i + 2][k], d = CT[i + 3][k]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); });
const TAB = []; { let s = 0, q = null; for (let i = 0; i < SENDA.length - 1; i++) for (let j = 0; j < 40; j++) { const p = cr(i, j / 40); if (q) s += Math.hypot(p[0] - q[0], p[1] - q[1]); TAB.push([s, ...p]); q = p; } TAB.push([s + Math.hypot(PN[0] - q[0], PN[1] - q[1]), ...PN]); }
export const LARGO_SENDA = TAB[TAB.length - 1][0];                                                // ≈ 3,9 m
export function senda(u) { const s = cl(u) * LARGO_SENDA; let i = 1; while (i < TAB.length - 1 && TAB[i][0] < s) i++; const a = TAB[i - 1], b = TAB[i], k = cl((s - a[0]) / Math.max(1e-6, b[0] - a[0])), y = Math.atan2(b[1] - a[1], b[2] - a[2]) * 180 / Math.PI; return { x: mx(a[1], b[1], k), z: mx(a[2], b[2], k), yaw: y < 0 ? y + 360 : y }; }      // u: 0 fuera de la puerta … 1 delante de la esquina; yaw: hacia dónde va (≈ 185–213)
export const FOCO = { x: 1.72, y: 2.42, z: -3.62, mira: [-0.55, 0, -2.0] };                       // un foco de obra encendido, sujeto al canto del panel del fondo: es el que deja leer el suelo de la sala, que está a la sombra

// ------------------------------------------------------------------ el patio
export const META = { z: 1.32, x0: -1.9, x1: 2.4 };                                              // la raya de meta, pintada en el suelo delante de su sala
export const COLCHON = { ancho: 0.90, largo: 1.88, grueso: 0.085, rollo: 0.21, suelo: { x: -1.86, z: 1.62, yaw: 12 } };      // rollo: radio enrollado · suelo: dónde cae cuando lo tira (tumbado, a lo largo de Z)
export const CAJAS = { alto: 0.44, ancho: 0.42, fondo: 0.38, novato: { x: -0.43, z: 3.28 }, veterana: { x: 1.13, z: 3.28 } };                 // dos cajas de plástico de material, en el suelo: cada uno pone una bota encima de la suya
export const ARCON = { x: 0.35, z: 5.58, ancho: 1.30, alto: 0.80, fondo: 0.50 };                 // arcón rojo de material. Encima, SOLO el móvil, de pie, apoyado en una emisora (que no se ve: es más estrecha que él)
export const MOVIL = { x: 0.35, y: 0.886, z: 5.64, ancho: 0.0745, alto: 0.158, inclina: -8 };    // centro de la PANTALLA del móvil: mira a +Z, al dron, echado 8° hacia atrás

// ------------------------------------------------------------------ la gente. yaw 0 mira a +Z (al dron) · 90 a +X · −90 a −X · 180 a las salas
export const NOVATO = { meta: { x: -0.15, z: 1.95, yaw: 9 }, vuelve: { x: 0.42, z: 0.95, yaw: 184 }, esquina: { x: -1.02, z: -2.60, yaw: 212 }, caja: { x: -0.43, z: 2.80, yaw: 26 } };      // la portada, con el rollo en brazos · otra vez a la puerta, a ciegas · la esquina vacía · con una bota en su caja y el móvil en la mano, a la izquierda del móvil grande
export const VETERANA = { dentro: { x: 1.14, z: -1.72, yaw: -4 }, espera: { x: 2.95, z: 2.35, yaw: -80 }, caja: { x: 1.13, z: 2.80, yaw: -26 } };      // dentro de la sala, justo detrás del maniquí, señalándolo · fuera de cuadro · con una bota en la suya, enfrente de él
export const COMPAS = [{ x: -0.49, z: 1.30, yaw: 8, de: [-2.9, 0.44] }, { x: 0.06, z: 1.16, yaw: 3, de: [-2.2, 0.40] }, { x: 0.64, z: 1.16, yaw: -3, de: [2.9, 0.40] }, { x: 1.19, z: 1.30, yaw: -8, de: [3.6, 0.44] }];      // los otros cuatro, de pie detrás, hombro con hombro (de: de dónde vienen, de las otras salas)

// ------------------------------------------------------------------ la TORRE de prácticas, detrás de las salas: su cara mira a +Z. En ella cuelga la LONA de la oferta (al principio, enrollada arriba)
export const TORRE = { x: 1.9, z: -8.2, ancho: 7.4, fondo: 5.2, alto: 16.4, planta: 3.1 };        // z: la cara de delante
export const LONA = { x: 1.9, z: -8.0, y1: 15.1, y0: 7.0, ancho: 6.7 };                          // la tela: borde de arriba y1, borde de abajo y0 (del todo desenrollada)
export const PARQUE = { x0: -27, x1: -4.6, z: -14, alto: 6.4 };                                   // la nave de cocheras, a la izquierda y detrás: portones rojos y BOMBEROS en la fachada
