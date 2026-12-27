// EL MAPA de «Le cortan el agua» (metros; Y arriba). Una avenida a lo largo de X. El dron mira casi siempre hacia +X: a su izquierda (z ≤ 0) la torre de oficinas que arde, a su derecha la
// calzada (z 4 … 20) y, al fondo de la avenida, el cerro con el repetidor. La fachada que arde es el plano z = 0 y mira a +Z (al sol). NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fb = (x, y) => 0.5 * n2(x, y) + 0.3 * n2(x * 2.03 + 7.1, y * 2.03) + 0.2 * n2(x * 4.1 - 3.3, y * 4.1);

export const VIENTO = [1.1, 0, -0.5];                                                              // m/s: el humo se va hacia el fondo y por detrás de la torre
// LA TORRE: muro cortina de vidrio. Módulos de 1,5 m; bajo de 5 m y 12 plantas de 3,5 m. yPlanta(i) = suelo de la planta i (1–12)
export const TORRE = { x0: -14, x1: 13, z0: -18, z1: 0, bajo: 5, planta: 3.5, n: 12, modulo: 1.5 };
export const yPlanta = i => TORRE.bajo + TORRE.planta * (i - 1), TECHO = yPlanta(13);              // techo: y = 47
export const PISO = 5;                                                                             // la planta que arde: y 19 … 22,5
// las tres roturas del muro cortina por las que salen las llamas: { x0, x1, y0, y1 } en el plano z = 0 (de antepecho a techo; dos módulos de 1,5 m cada una)
export const HUECOS = [{ x0: -2, x1: 1, y0: 19.85, y1: 22.3 }, { x0: 2.5, x1: 5.5, y0: 19.85, y1: 22.3 }, { x0: 7, x1: 10, y0: 19.85, y1: 22.3 }];

// LA CESTA de la autoescala: ancla en su centro, a ras de suelo de cesta. La escala llega por +X; el frente (con BOMBEROS) mira a −X, hacia el dron. S.cesta(t) la mece.
export const CESTA = { x: 0, y: 18.2, z: 5.6, ancho: 1.3, largo: 2.3, alto: 1.1 };                 // ancho en X, largo en Z, alto de la barandilla
export const HEROE = { x: -0.05, z: 5.75, yaw: 220 };                                              // el bombero: de pie en la cesta, de cara a la fachada y un poco girado hacia el dron (se protege la cara de las
                                                                                                   // llamas, que le vienen de delante y de su derecha). yaw 0 mira a +Z, 90 a +X, 180 a la fachada
export const MONITOR = { x: 0.18, y: 19.36, z: 4.42 };                                             // eje del cañón, en la barandilla que mira a la fachada
export const BLANCO = { x: 3.9, y: 21.15, z: 0.0 };                                                // dónde pega el chorro: el hueco del centro
export const RADIO = { x: -0.22, y: 19.76, z: 5.59 };                                              // la emisora en su mano IZQUIERDA, a un palmo de la boca: el canto del PTT (el izquierdo) mira a la izquierda del
                                                                                                   // bombero, (−0,77, 0, 0,64), que es justo hacia el dron; el pulgar lo aprieta

// LOS CAMIONES. La autobomba, junto a la acera de la torre, con el panel de la bomba en la trasera, que mira a −X (al dron); la autoescala, a su lado, con la torreta en la trasera
export const BOMBA = { x0: 15.6, x1: 23.4, z: 6.3, ancho: 2.5, alto: 3.1 };                        // trasera en x0 (panel), morro en x1
export const OPERADOR = { x: 14.75, z: 6.05, yaw: -78 };                                           // el de la bomba: de espaldas al panel, mirando hacia arriba, a la cesta
export const PALANCA = { x: 15.5, y: 1.25, z: 6.75 };                                              // la palanca de la salida, en el panel
export const ESCALA = { x: 13.2, z: 10.1, base: 3.1, x0: 11.4, x1: 21.6, ancho: 2.5 };             // eje de la torreta (x, z) y altura del pivote; x0 … x1, el camión (morro en x1)
export const PUNTA = { x: 0.78, y: 18.45, z: 5.85 };                                               // donde la escala coge la cesta
// LA CALLE: acera de la torre z 0 … 4 · calzada 4 … 20 (cuatro carriles y mediana pintada) · acera de enfrente 20 … 24 · casas desde z = 24
export const CALLE = { acera: 4, bordillo: 0.15, calz: 20, acera2: 24 };
// LA MEDIANERA donde se despliega la lona de la oferta: pared en x = 30 que mira a −X, al sol; delante, un solar con coches y árboles bajos (x 13 … 30)
export const LONA = { x: 29.9, z0: -14.4, z1: -1.4, y0: 4.6, y1: 23.2 }, CASA = { x0: 30, x1: 47, z0: -16, z1: 0, alto: 26.5 };
// EL CERRO del repetidor, al fondo de la avenida
export const CERRO = { x: 178, z: -16, y: 36, r: 95 }, REPE = { x: 178, z: -16, y: 36, alto: 28 };
export const NOCAE = { x: 11.4, y: 0, z: 4.9 };                                                  // dónde se estrella el NO, a tres pasos del de la bomba
// la cesta con su vaivén: marco con origen en el centro de su suelo (lo usan la escala, el bombero y el agua)
export const matrizCesta = (THREE, S, t) => { const { d, g } = S.cesta(t); return new THREE.Matrix4().makeRotationX(g).setPosition(CESTA.x + d[0], CESTA.y + d[1], CESTA.z + d[2]); };
export const OTRO = { x: 96, y: 0, z: 9.5, yaw: -90 };                                              // otro camión de bomberos que llega por la avenida (de morro, hacia el dron): a él le llega la voz repetida
