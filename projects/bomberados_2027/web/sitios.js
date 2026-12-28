// EL MAPA de «¡No te bajes, bombero!» (metros; Y arriba; el suelo es y = 0). El dron mira casi siempre hacia −Z: a su derecha, +X; a su izquierda, −X. El sol, bajo y dorado, entra por detrás del dron y por la izquierda (E.dir ≈ [−0,496, 0,327, 0,804]).
// LA TORRE de prácticas tiene la cara en z = 0 y cinco plantas (0–4) de 3,1 m: a la derecha, UNA columna de ventanas y, debajo de cada una, el letrero luminoso de su planta (4, 3, 2, 1); a la izquierda, la pared lisa donde cae la LONA de la oferta.
// LA AUTOESCALA sube por la derecha, casi paralela a la cara, hasta la ventana de la 4: él baja por ella de perfil. NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ la TORRE (cara de delante en z = 0, mira a +Z; el costado derecho, en x1, mira a +X)
export const TORRE = { x0: -5.3, x1: 3.05, z: 0, fondo: 5.2, alto: 16.5, planta: 3.1, n: 5 };
export const planta = i => TORRE.planta * i;                                                       // y del suelo de la planta i (0 … 4)
export const VENTANA = { x0: 1.35, x1: 2.75, x: 2.05, y0: 0.95, y1: 2.45, muro: 0.30 };            // el hueco de cada planta 1–4: y0 (alféizar) e y1 (dintel), desde el suelo de su planta. En la planta 0, una puerta de chapa cerrada
export const NUM = { x: 2.05, y: 0.24, ancho: 1.36, alto: 1.26 };                                 // el LETRERO LUMINOSO de cada planta, en el paño de muro que hay debajo de su ventana (como el indicador de un ascensor): centro x, centro y desde el suelo de la planta. Encendido, panel dorado con el número en negro; apagado, gris oscuro
export const LONA = { x: -2.85, z: 0.22, y1: 15.75, y0: 10.05, ancho: 4.7 };                       // la tela de la oferta (la de «¡Ha rescatado un colchón!», a 0,70): y1 borde de arriba, y0 borde de abajo desenrollada
export const PANCARTA = { x: 2.05, z: 0.07, y1: 13.33, y0: 11.78, ancho: 1.94 };                   // cuelga del alféizar de la 4: «2027: UN AÑO MÁS CERCA DE TU PLAZA». La suelta ella

// ------------------------------------------------------------------ la AUTOESCALA: P0, el pivote de la torreta; P1, la punta (junto al alféizar de la 4). 75°, casi paralela a la fachada: el pie, un poco más atrás, para que a él se le vea la cara
export const ESCALA = { P0: [5.24, 2.60, -0.10], P1: [2.35, 13.90, 0.80], paso: 0.30, primero: 0.20, ancho: 0.50, baranda: 0.34, tubo: 0.021, peldano: 0.017 };      // paso entre peldaños · distancia de la punta al primero · luz entre barandas · alto de la baranda sobre los peldaños · radios
const _d = [0, 1, 2].map(k => ESCALA.P1[k] - ESCALA.P0[k]), _L = Math.hypot(..._d), _h = Math.hypot(_d[0], _d[2]);
export const EJES = { L: _L, u: _d.map(v => v / _L), w: [_d[2] / _h, 0, -_d[0] / _h], n: null };    // u: hacia la punta · w: a lo largo de los peldaños, hacia el dron · n: hacia fuera (donde va él; él mira a −n)
EJES.n = [EJES.u[1] * EJES.w[2] - EJES.u[2] * EJES.w[1], EJES.u[2] * EJES.w[0] - EJES.u[0] * EJES.w[2], EJES.u[0] * EJES.w[1] - EJES.u[1] * EJES.w[0]]; if (EJES.n[1] < 0) EJES.n = EJES.n.map(v => -v);
export const enEscala = (s, a = 0, b = 0) => [0, 1, 2].map(k => ESCALA.P1[k] - EJES.u[k] * s + EJES.w[k] * a + EJES.n[k] * b);      // punto del mundo: s metros por debajo de la punta, a hacia el dron, b hacia fuera del plano de los peldaños
export const sPeldano = i => ESCALA.primero + ESCALA.paso * i;                                     // el peldaño i (0, el de arriba): enEscala(sPeldano(i), ±0.12)
export const CAMION = { x0: 3.44, x1: 13.64, z: -0.10, ancho: 2.5, techo: 2.12 };                  // el camión de la autoescala, al lado de la torre: trasera (con la torreta) en x0, morro en x1

// ------------------------------------------------------------------ abajo, delante de la torre
export const CERO = { x: 1.60, z: 2.75, ancho: 1.7, largo: 2.5 };                                  // el 0 gigante pintado en el asfalto: PLANTA CERO
export const ARCON = { x: 0.35, z: 7.18, ancho: 1.30, alto: 0.80, fondo: 0.50 };                   // arcón rojo de material. Encima, SOLO el móvil, de pie
export const MOVIL = { x: 0.35, y: 0.886, z: 7.24, ancho: 0.0745, alto: 0.158, inclina: -8 };      // centro de la PANTALLA: mira a +Z, al dron, echado 8° hacia atrás
export const CAJAS = { alto: 0.44, ancho: 0.42, fondo: 0.38, novato: { x: -0.43, z: 4.88 }, rival: { x: 1.13, z: 4.88 } };      // cajas de material: cada uno pone una bota encima de la suya

// ------------------------------------------------------------------ la gente. yaw 0 mira a +Z (al dron) · 90 a +X · −90 a −X · 180 a la torre
export const NOVATO = { peldano: 12, arriba: 5, cero: { x: 1.60, z: 2.75, yaw: 16 }, caja: { x: -0.43, z: 4.40, yaw: 26 } };      // peldano: el de la bota que apoya en el fotograma 0 · arriba: el de las botas cuando llega a la ventana
export const VICTIMA = { x: 1.88, y: 12.4, z: -0.26, yaw: 32 };                                    // ella, dentro de la 4, de pie contra el alféizar, asomada hacia él
export const AGARRE = { x: 2.38, y: 13.57, z: 0.50 };                                               // donde se agarran del antebrazo al llegar él: la derecha de él con la izquierda de ella
export const COLGADO = { x: -2.55, z: 0.44, yaw: 22, hueco: 0.10 };                               // el de la cuerda (colgado.js): sentado en el arnés, de espaldas a la pared, debajo del rollo de la lona; hueco: entre el casco y el rollo. La cuerda sube por detrás de la lona
// LOS CINCO COMPAÑEROS. lejos: en el fotograma 0, abajo del todo, en el patio de detrás, al sol y delante de las autobombas, haciéndole señas de que suba · patio: delante de la torre, a los lados del 0 · juego: detrás del móvil (el 0 es SU RIVAL: planta la bota en la caja de enfrente; los otros cuatro llegan en el Battle Royale)
export const COMPAS = [
  { lejos: { x: 10.35, z: -10.4, yaw: -20 }, patio: { x: 3.30, z: 2.35, yaw: -14 }, juego: { x: 1.13, z: 4.40, yaw: -26 } },
  { lejos: { x: 11.95, z: -12.15, yaw: -24 }, patio: { x: 0.70, z: 1.15, yaw: 10 }, juego: { x: -0.29, z: 3.00, yaw: 8 } },
  { lejos: { x: 11.35, z: -10.1, yaw: -28 }, patio: { x: 2.55, z: 1.00, yaw: -4 }, juego: { x: 0.10, z: 3.44, yaw: 3 } },
  { lejos: { x: 10.85, z: -11.75, yaw: -32 }, patio: { x: 4.15, z: 1.75, yaw: -18 }, juego: { x: 0.985, z: 3.02, yaw: -3 } },
  { lejos: { x: 12.2, z: -10.9, yaw: -26 }, patio: { x: 4.35, z: 2.75, yaw: -24 }, juego: { x: 0.625, z: 3.46, yaw: -8 } }];
