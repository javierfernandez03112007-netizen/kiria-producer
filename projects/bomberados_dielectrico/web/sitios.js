// EL MAPA de «Se sube a una banqueta» (metros; Y arriba; la acera es y = 0). La CASETA del centro de transformación mira a +Z y el dron vive siempre en z > 1,5. A la derecha de la imagen, +X.
// yaw en grados: 0 mira a +Z (al dron) · 90 a +X · −90 a −X · 180 al cuadro. NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const uni = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

// ------------------------------------------------------------------ la caseta: la cara de fuera de la fachada es z = 0; el hueco de las puertas, de par en par, deja ver el cuadro de baja
export const CASETA = { x0: -2.6, x1: 2.6, alto: 2.95, fondo: 2.7, z: 0, vuelo: 0.10, puerta: { x0: -1.30, x1: 1.30, y0: 0.05, y1: 2.32 }, hoja: { ancho: 1.30, grueso: 0.036 }, abiertas: 172 };   // abiertas: grados de cada hoja (0 cerrada); bisagras en x0 y x1. Cerradas, las dos hojas hacen UN cartel liso de 2,60 × 2,27 m con la oferta por fuera

// ------------------------------------------------------------------ el cuadro de baja, dentro, de cara al hueco
export const CUADRO = { x: -0.30, z: -0.72, ancho: 1.56, y0: 0.40, y1: 2.12, fondo: 0.24 };      // z: la cara del panel aislante donde van atornilladas las bases
export const FUSIBLE = { x: [-0.56, -0.30, -0.04], y: 1.30, z: -0.60, alto: 0.15, ancho: 0.062, fondo: 0.074 };      // los tres fusibles de cuchilla (NH 2): centro del cuerpo de cada uno, sentado en su base; las cuchillas, arriba y abajo. Se sacan tirando recto hacia +Z. ORDEN de sacarlos: 2, 1, 0 (el 0 es el que alimenta el cable pelado)
export const SACA = 0.30;                                                                        // cuánto sale cada fusible hasta estar libre
// EL CABLE PELADO: sale de la borna de ABAJO del fusible 0, baja, viene hacia delante y sube hasta la grapa del marco; en medio, a la altura de la mano, 16 cm sin funda, con el cobre a la vista
export const PELADO = { p: [-0.92, 1.17, -0.12], eje: uni([-0.30, 0.92, 0.25]), largo: 0.16, r: 0.0100 };           // p: el centro del trozo pelado (ahí se cierra la mano) · eje: hacia dónde sube
export const CABLE = { r: 0.0145, pts: [[-0.56, 1.13, -0.60], [-0.56, 0.96, -0.58], [-0.62, 0.80, -0.42], [-0.76, 0.86, -0.24], [-0.868, 1.010, -0.163], [-0.92, 1.17, -0.12], [-0.972, 1.330, -0.077], [-1.08, 1.52, -0.05], [-1.20, 1.62, -0.06], [-1.265, 1.50, -0.09], [-1.275, 1.10, -0.10], [-1.275, 0.40, -0.10], [-1.275, -0.10, -0.10]] };

// ------------------------------------------------------------------ la gente y sus cosas (posición de partida: el fotograma 0)
export const ELECTRICISTA = { x: -0.30, z: 0.14, yaw: -6 };                                      // de espaldas al cuadro, TAPA los fusibles; su mano DERECHA (−X) está cerrada en PELADO.p
export const BANQUETA = { x: 1.05, z: 0.76, yaw: 0, lado: 0.50, alto: 0.27 };                    // alto: donde pisan las botas. Separada de las hojas y del cuadro
export const ALFOMBRA = { x: -0.25, z: 0.42, ancho: 1.20, fondo: 0.84, grosor: 0.006 };          // de x −0,85 a 0,35 y de z 0,00 a 0,84. La trae enrollada la veterana y la extiende de una patada cuando el hombre ya está fuera (el rollo espera en su borde izquierdo)
export const PERTIGA = { largo: 1.65, r: 0.016, gancho: { hueco: 0.44, boca: 0.38 } };           // hueco: ancho de dentro del gancho (abraza una cintura con ropa) · boca: por donde entra la cintura

// ------------------------------------------------------------------ FASE 2: dónde está cada uno a lo largo del vídeo (estado.js dice cuándo)
export const VET = {                                                                              // LA VETERANA: entra corriendo por la izquierda con la maneta en la mano y la alfombra enrollada bajo el brazo
  entra: { x: -2.75, z: 2.70, yaw: 135 }, frena: { x: -1.22, z: 0.95, yaw: 140 },                 // frena: el brazo del hombre y el cable le cierran el paso; ahí espera hasta que él está fuera
  pinza: { x: -0.55, z: 0.25, yaw: -45 },                                                          // con los dos pies en la alfombra
  fusible: [{ x: -0.64, z: 0.27, yaw: 184 }, { x: -0.52, z: 0.27, yaw: 184 }, { x: -0.29, z: 0.27, yaw: 188 }],      // [i] del fusible: el cuerpo a su izquierda y el hombro derecho enfrente (veterana_fusibles.js, SITIO); salen en orden 2, 1, 0
  aparta: { x: 0.58, z: 0.56, yaw: 262 },                                                           // se hace a un lado y mira cómo corta él
  extractor: { x: -0.28, z: 0.55, yaw: -8 }, puerta: { x: -2.72, z: 0.42, yaw: 80 },               // extractor: se vuelve a nosotros con la maneta en alto · puerta: empuja la hoja izquierda y se queda ahí (fuera del cartel)
};
export const NOV = {                                                                              // EL JOVEN: encima de la banqueta (pies dentro del tablero), luego en el suelo con la cizalla, luego empuja la hoja derecha y vuelve con la banqueta
  cizalla: { x: -1.496, z: 0.658, yaw: 131 }, lado: { x: -1.68, z: 1.02, yaw: 40 }, puerta: { x: 2.72, z: 0.42, yaw: -80 }, cartel: { x: 1.68, z: 0.62, yaw: -12 }, entra: { x: 1.80, z: 2.95, yaw: -75 }, saluda: { x: 0.26, z: 2.55, yaw: -8 },      // lado: junto a la columna, mirándonos, con la cizalla de pie
};
export const COMPA = { ruta: [[2.95, 1.85], [1.85, 1.66], [0.92, 1.46], [0.44, 1.02], [0.50, 0.58], [0.68, 0.32]], toca: { x: 0.68, z: 0.32, yaw: -92 }, sentado: { x: 3.00, z: 1.16, yaw: -62 } };      // EL TERCERO (camiseta y pantalón del parque, sin guantes): corre por la ruta (por delante de la banqueta y por el hueco entre ella y el hombre) y se vuelve hacia él en «toca», pegado a la caseta: detrás de la línea de la pértiga. Recoge al hombre; luego, en cuclillas a su lado
export const SENTADO = { x: 2.42, z: 1.40, yaw: 8 };                                              // el electricista, a salvo, sentado en el suelo con la manta
export const FAROLAS = [{ x: -0.60, z: -3.9 }, { x: 1.00, z: -3.9 }, { x: 2.60, z: -3.9 }], FAROLA = { alto: 5.35 };      // detrás de la caseta: asoman por encima del tejado. La farola i se apaga con el fusible i (orden 2, 1, 0)
export const CASA = { x0: 3.05, x1: 9.0, z: -0.10, alto: 6.4, fondo: 8.0, ventana: { x0: 3.50, x1: 5.00, y0: 0.95, y1: 2.38 }, cuarto: { fondo: 2.6, suelo: 0.12 } };      // la casa de al lado (fachada en z): ventana baja, abierta de par en par, con la lavadora y los dos vecinos
export const BLOQUES = { lado: 0.15, n: 25, columna: { x: -1.02, z: 1.12 }, uno: { x: 0.14, z: 1.00 } };      // cada bloque son 1.000 V: 25 para la cizalla (3,75 m: más alto que la caseta), 1 para el extractor (en la acera, por delante de la alfombra, a los pies de ella)

