// EL MAPA de «Faltan tres piezas» (metros, Y arriba; la cámara está SIEMPRE en +Z y mira hacia −Z). La fachada en z = 0, la acera hasta z = 4,6 y una
// calle ancha hasta z = 48. Lo comparten todos los módulos: nadie escribe estas medidas a mano.
export const FACHADA = { x0: -15.6, x1: 15.6, plantas: 8, bajo: 3.6, alto: 2.95 };                    // bloque de los 70; el forjado de la planta n (1, 2…) está en bajo + (n − 1)·alto
export const ACERA = { z0: 0, z1: 4.6, y: 0.14 };                                                     // bordillo en z = 4,6
export const CALLE = { x0: -34, x1: 34, z0: 4.6, z1: 48 };                                            // asfalto, y = 0
export const VENTANA = { x: 1.7, y: 8.25, z: 0, w: 3.2, h: 1.7 };                                     // el piso que arde: segunda planta (suelo del piso a 6,55)
export const VENTANA2 = { x: 5.6, y: 8.25, z: 0, w: 2.2, h: 1.7 };                                    // la otra ventana del mismo piso, que también arde
export const BALCON = { x0: -4.2, x1: -1.5, y: 6.55, z1: 1.15, yBar: 7.6, zBar: 1.12 };               // el de al lado, mismo piso: la barandilla (yBar) por la que pasa la manguera
export const BALCONES = [{ x0: -11.0, x1: -8.3 }, { x0: BALCON.x0, x1: BALCON.x1 }, { x0: 9.9, x1: 12.6 }];   // las tres columnas de balcones (en todas las plantas menos los bajos)
export const CONTENEDOR = { x: 2.1, y: 0, z: 5.75, w: 1.37, h: 1.12, f: 1.07, giro: 0.1 };            // en la calzada, junto al bordillo: lo han prendido las pavesas
export const VIENTO = { x: 0.8, z: 0.15 };                                                            // hacia la derecha: el balcón y la manguera vertical quedan a barlovento
// LA LÍNEA: camión → 70 roja → hueco 1 → 45 roja → hueco 2 → 45 amarilla → hueco 3 → dos de 25 amarillas. d: por dónde sigue el agua (unidad, en el suelo)
const D = Math.PI / 180, dir = g => [Math.sin(g * D), 0, -Math.cos(g * D)];                           // 0° hacia la fachada, + a la derecha
// alto: a qué altura se acopla la pieza (en las manos, delante de la rodilla); después se posa en el suelo
export const HUECOS = {
  1: { p: [0.1, 0, 21.4], d: dir(55), pieza: 'reduccion', letra: 'C', alto: 0.36 },                               // reducción 70 → 45 (Barcelona)
  2: { p: [0.0, 0, 17.2], d: dir(-55), pieza: 'adaptador', letra: 'B', alto: 0.36 },                              // adaptador Barcelona | Storz
  3: { p: [0.0, 0, 13.0], d: dir(0), pieza: 'bifurcacion', letra: 'A', alto: 0.2 },                              // bifurcación 45 → 25 + 25 (Storz)
};
export const CAMION = { x: -4.2, z: 24.4, giro: -Math.PI / 2, lado: -1, caja: [-5.45, -2.95, 0, 3.2, 20.5, 28.3], boca: [-2.9, 0.95, 22.0] };   // morro hacia +Z (salida libre) y el panel de bombeo hacia la línea (+X)
export const PALANCA = { p: [-2.9, 1.28, 21.5], r: 0.2 };                                             // el maneral de la bomba en el panel del camión (eje +X). Su puño, en gestos.js: G.palanca(t)
export const TENDIDO = {                                                                              // por dónde va cada manguera en el suelo [x, z], de hueco a hueco (en eses, como se enseña)
  m70: [[-2.35, 22.25], [-1.55, 22.4], [-0.7, 21.98]],
  m45: [[0.85, 20.86], [1.55, 20.1], [1.72, 19.15], [1.35, 18.25], [0.75, 17.72]],
  m45b: [[-0.75, 16.66], [-1.4, 16.0], [-1.55, 15.05], [-1.1, 14.25], [-0.32, 13.85], [0.0, 13.4]],
  izq: [[-0.3, 12.1], [-0.62, 10.6], [-0.98, 8.2], [-1.24, 5.6], [-1.32, 3.6]],                       // y sube por fuera del balcón, en x = −1,75
  der: [[0.32, 12.15], [0.85, 11.4], [1.9, 10.95], [3.2, 10.9], [4.4, 10.75], [5.1, 10.2]],           // hasta la lanza del bombero de la calle
};
// las dos lanzas: p = la punta; a = adónde apuntan (la del balcón, sesgada y por encima de la barandilla, al techo del cuarto; la de la calle, a la base del contenedor)
export const LANZAS = { calle: { p: [4.72, 1.02, 8.5], a: [2.15, 0.85, 5.8] }, balcon: { p: [-1.72, 7.95, 1.02], a: [1.35, 8.75, -0.3] } };
export const VERTICAL = { x: -1.75, z: 1.2, y0: 0.14, y1: 7.6 };                                     // el tramo que cuelga de la barandilla
// LA GENTE [x, z] (yaw 0 mira a +Z, 90° a +X). Los tres de la línea se arrodillan DETRÁS de su hueco, de cara a la cámara; detrás de ellos, el fuego
export const SITIOS = {
  B1: { de: [-3.2, 19.3], rodilla: [-0.25, 20.9], luego: [-2.95, 19.55], yaw: 35 },                            // reducción
  B2: { de: [2.2, 15.0], rodilla: [0.35, 16.7], luego: [0.86, 12.85], aparte: [1.75, 12.0], yaw: -35 },                                // adaptador; después pasa al lado derecho de la bifurcación
  B3: { de: [-2.7, 13.3], rodilla: [-0.84, 12.85], aparte: [-1.95, 11.9], yaw: 90 },                                                   // bifurcación, lado izquierdo; al final tira del racor de la vertical
  mando: [-3.2, 14.9], bomba: [-2.3, 21.45], calle: [5.15, 9.1], balcon: [[-2.35, 0.62], [-3.35, 0.55]],
  curiosos: [[-7.2, 8.0], [-7.9, 9.1], [-7.3, 10.2], [-8.3, 7.1], [-8.5, 10.6]], cinta: [[-6.5, 6.0], [-6.3, 12.6]],
  vecinos: [[-9.4, 0.8, 1], [-9.0, 0.82, 2], [-10.1, 0.8, 2]],                         // [x, z, planta]: asomados a sus balcones, lejos del humo; nadie por encima del fuego
};
export const MUPI = { x: 6.9, z: 17.6, giro: 0, a: 1.2, alto: 1.76, y0: 0.84, ancho: 1.42, total: 2.75, isleta: [5.7, 8.1, 15.6, 19.6, 0.14] };   // el cartel (a × alto) mira a +Z
export const CONOS = [[4.4, 21.6], [2.6, 25.0], [-6.2, 19.0]];
export const LIBRE = { x0: -5.5, x1: 8.4 };                                                           // entre estas x, por encima de 3,4 m y con z > 4,6, vuela el dron: ni árboles ni farolas ni cables
export const hT = (x, z) => (z < ACERA.z1 ? ACERA.y : x > MUPI.isleta[0] && x < MUPI.isleta[1] && z > MUPI.isleta[2] && z < MUPI.isleta[3] ? MUPI.isleta[4] : 0);
// las lupas de la pregunta: desde dónde se mira cada pieza ya puesta (p), a dónde (m) y con qué ángulo. Las tres ocupan lo mismo en su círculo
export const LUPAS = { 1: { p: [0.72, 0.86, 22.28], m: [0.1, 0.07, 21.4], fov: 24 }, 2: { p: [-0.55, 0.86, 18.12], m: [0.0, 0.06, 17.2], fov: 22 }, 3: { p: [0.42, 1.02, 13.75], m: [0.0, 0.06, 12.92], fov: 28 } };
