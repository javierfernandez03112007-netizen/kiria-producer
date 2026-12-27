// EL MAPA de «¡Abajo cortan la luz…!» (metros; Y arriba; la acera es y = 0). Fachadas, tapia y cajas miran a la calle (+Z) y el dron mira SIEMPRE hacia −Z: a su derecha, +X; a su izquierda, −X.
// De izquierda a derecha: la CASA A (la del novato: lo hace mal) · la placita con el CENTRO DE TRANSFORMACIÓN y la puesta de sol detrás · la CASA B (la de la veterana: lo hace bien).
// NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ la calle
export const ACERA = { y: 0, z0: 2.0, z1: 6.4 }, CALZADA = { y: -0.14, z0: 6.4, z1: 14.4 }, ENFRENTE = { y: 0, z0: 14.4, z1: 19 };       // acera de las casas · calzada (coches aparcados fuera de |x| < 14) · acera de enfrente
export const TAPIA = { z: 2.0, grosor: 0.32, alto: 1.05, reja: 1.80 };                          // la tapia del jardín, en el borde de la calle: cara que da a la calle, grueso, alto del murete y de la reja que lleva encima
export const PLACITA = { x0: -4.0, x1: 4.0 };                                                   // el hueco entre las dos casas (sin tapia): la acera entra hasta el centro de transformación (pegado a la casa B); a su izquierda, el hueco por el que se ve la puesta de sol, árboles bajos y el horizonte

// ------------------------------------------------------------------ las dos casas: misma obra, distinta piel (A, ladrillo visto; B, enfoscado crema con ladrillo). Bajo + 4 plantas, 3 columnas de pisos
export const CASA = { ancho: 11, z: -6, fondo: 10, bajo: 3.4, planta: 3.0, n: 4, peto: 1.05, cols: [-3.55, 0, 3.55], balcon: { ancho: 3.0, vuelo: 1.15, baranda: 1.0, losa: 0.18 }, puerta: { ancho: 2.0, alto: 2.25 } };
export const A = { id: 'A', x: -9.5 }, B = { id: 'B', x: 9.5 }, TEJADO = CASA.bajo + CASA.planta * CASA.n;      // 15,4 m
export const FASE = ['R', 'S', 'T'];                                                             // cada columna de pisos cuelga de una fase: 0 = R (izquierda) · 1 = S (centro) · 2 = T (derecha)
export const yPiso = f => CASA.bajo + CASA.planta * (f - 1);                                      // el suelo de la planta f (1–4)
export const xCol = (casa, c) => casa.x + CASA.cols[c];                                           // el centro de la columna c (0–2)
// la guirnalda de cada balcón: NB bombillas colgadas por FUERA de la barandilla, en dos ondas (tres puntos de cuelgue). Centro de la bombilla i (0 … NB − 1, de izquierda a derecha)
export const NB = 9;
export function bombilla(casa, c, f, i) { const u = i / (NB - 1), x = xCol(casa, c) + (u - 0.5) * (CASA.balcon.ancho - 0.16), w = Math.abs(Math.sin(2 * Math.PI * u)); return [x, yPiso(f) + CASA.balcon.baranda - 0.10 - 0.20 * w - 0.05, CASA.z + CASA.balcon.vuelo + 0.10]; }
// EL PISO de la frase 3 (casa A, columna T, planta 2): se ve por dentro, con la puerta del balcón abierta y su vecino
export const PISO = { casa: A, c: 2, f: 2 };
export const PISO_VECINO = { x: xCol(A, 2) + 0.62, z: CASA.z - 0.95, yaw: -14 };                   // el vecino de ese salón, de pie junto a la puerta, a la derecha de la imagen
export const PISO_LAMPARA = [xCol(A, 2) - 0.25, yPiso(2) + 1.95, CASA.z - 1.35];                 // la lámpara de techo del salón (la que se pone blanca y revienta)

// ------------------------------------------------------------------ las CGP: cada caja, en su hornacina de obra, en la tapia («en el límite entre la propiedad pública y la privada»). VISTA DE FRENTE: N · R · S · T
export const CAJA = { ancho: 0.66, alto: 0.74, fondo: 0.20, y: 1.24, z: 2.02 };                  // y, z: centro de la cara de las piezas
export const CAJA_A = { x: -8.95 }, CAJA_B = { x: 8.9 };
export const HORNACINA = { ancho: 1.02, alto: 2.05, z: 2.08, abre: { A: 1, B: -1 }, giro: 150 };                                   // el machón de obra que la guarda (la cara, a z = 2,08); la puerta metálica está abierta 150°, casi pegada a la tapia: en A, bisagra a la DERECHA (+X); en B, a la IZQUIERDA (−X), para no estorbar a la gente
export const HUECO = { N: -0.234, R: -0.078, S: 0.078, T: 0.234 }, ORDEN = ['N', 'R', 'S', 'T'];
export const PIEZA = { ancho: 0.092, alto: 0.25, fondo: 0.085 };                                  // cada pieza: R, S y T son fusibles de cuchilla con su portafusible; N es una pletina maciza con agarre AZUL
export const hueco = (caja, n) => [caja.x + HUECO[n], CAJA.y, CAJA.z];                          // el centro de la pieza n sentada en su sitio (su cara queda a z = 2,06)
export const ASA = [0, 0, 0.088];                                                                 // el asa de la pieza, en SUS ejes (origen en su centro, +Z hacia fuera, +Y arriba): barra vertical de 0,11 m y 0,026 de grueso. Ahí agarra la mano

// ------------------------------------------------------------------ el centro de transformación: caseta prefabricada en la placita, con las puertas hacia la calle
export const CT = { x: 1.6, z: -0.9, ancho: 4.6, alto: 2.75, fondo: 2.7, puerta: { ancho: 2.3, alto: 2.2 }, estrella: [1.24, 1.46, -1.75] };     // z: la cara de las puertas · estrella: el borne del neutro del transformador, donde NACE
// EL CABLE AZUL: del hueco del neutro de la casa B, baja por la hornacina, va por debajo de la acera (−0,55 m) hasta delante de la caseta y sube al borne. El pulso de luz lo recorre EN ESTE SENTIDO (del dedo a la fuente)
export const RUTA = [[CAJA_B.x + HUECO.N, 1.05, 1.95], [CAJA_B.x + HUECO.N, -0.45, 1.95], [CAJA_B.x + HUECO.N, -0.55, 3.2], [CT.x, -0.55, 3.2], [CT.x, -0.55, -1.2], [CT.estrella[0], 0.2, -1.6], CT.estrella];
export const LOSA = 0.40;                                                                         // la acera es de losas de 0,40 × 0,40, con las juntas en los múltiplos de 0,40 (x y z del mundo)
export const ZANJA = { ancho: 0.80, fondo: 0.78, z: 3.2, x0: CT.x - 0.4, x1: 8.8, xCT: CT.x, z1: CT.z };   // la zanja que se abre al paso del pulso: por la acera (z de 2,8 a 3,6; x de 1,2 a 8,8) y luego hacia la caseta (x de 1,2 a 2,0; z de −0,9 a 2,8). calle.js deja ese HUECO en la acera; zanja.js lo tapa con sus losas
const tramos = RUTA.slice(1).map((q, i) => Math.hypot(...q.map((v, k) => v - RUTA[i][k]))), LARGO = tramos.reduce((a, b) => a + b, 0);
export const LARGO_RUTA = LARGO;
export function ruta(p) { let s = cl(p) * LARGO; for (let i = 0; i < tramos.length; i++) { if (s <= tramos[i] || i === tramos.length - 1) { const k = tramos[i] ? s / tramos[i] : 0; return RUTA[i].map((v, j) => mx(v, RUTA[i + 1][j], cl(k))); } s -= tramos[i]; } }

// ------------------------------------------------------------------ la gente. yaw 0 mira a +Z (a la calle, al dron) · 90 a +X · −90 a −X · 180 a la casa
export const NOVATO = { caja: { x: -9.63, z: 2.51, yaw: 114 }, susto: { x: -10.0, z: 3.45, yaw: 6 } };          // saca el neutro (final del vídeo) · se vuelve hacia el dron con la pieza en la mano (principio)
export const VETERANA = { caja: { x: 9.325, z: 2.67, yaw: 276 }, neutro: { x: 9.145, z: 2.68, yaw: 274 }, ensena: { x: 9.50, z: 3.00, yaw: 8 }, pregunta: { x: 11.20, z: 3.85, yaw: 0 } };   // trabaja en la caja desde la derecha (R, S y T) · medio paso a la izquierda para el neutro · lo enseña · detrás del arcón
export const NOVATO_B = { x: 12.25, z: 3.72, yaw: -10 };                                          // en la pregunta, a su lado (a la derecha de la imagen), aprendiendo
export const ARCON = { x: 11.6, z: 4.62, ancho: 1.36, alto: 0.84, fondo: 0.52 };                  // arcón rojo de herramientas con una alfombrilla aislante encima: ahí deja las cuatro piezas
export const EN_ARCON = { N: -0.48, R: -0.16, S: 0.16, T: 0.48 };                                 // dónde queda cada pieza (x respecto al centro del arcón), de pie, de cara a la calle
// vecinos asomados a su balcón: [casa, columna, planta] (el del PISO va aparte: PISO_VECINO). A: se cubren, gritan, graban. B: con la linterna del móvil cuando se queda a oscuras; al volver la luz, lo celebran
export const VECINOS = { A: [[A, 1, 1], [A, 0, 3]], B: [[B, 0, 1], [B, 2, 2], [B, 1, 3], [B, 2, 3]] };

// ------------------------------------------------------------------ el letrero luminoso de la azotea de la casa B (la oferta), de cara a la calle
export const LETRERO = { x: B.x, z: -7.0, y0: TEJADO + 1.3, y1: TEJADO + 10.2, ancho: 10.8 };
// la guirnalda que cruza la placita de casa a casa (de la barandilla de la planta 2 de B a la de A): por ella vuelve el dron al principio
export const CRUZA = { de: [PLACITA.x1, yPiso(2) + 0.9, CASA.z + 1.25], a: [PLACITA.x0, yPiso(2) + 0.9, CASA.z + 1.25], comba: 0.9, n: 22 };
