// EL MAPA de «¡Ya ha explotado!» (metros; Y arriba). El bombero está en el borde de un páramo (y = 0) y, 38 m más abajo, se abre la llanura de cultivos hasta la planta de gas, a 2.040 m, en +X.
// El dron mira siempre hacia +X: a su derecha +Z, a su izquierda −Z. La tubería de acero va recta (z = 0) de la planta a su mano. NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fb = (x, y) => 0.5 * n2(x, y) + 0.3 * n2(x * 2.03 + 7.1, y * 2.03) + 0.2 * n2(x * 4.1 - 3.3, y * 4.1);

export const VIENTO = [0.6, 0, 0.9];                                                             // m/s: brisa suave de izquierda a derecha
export const D = 2040, LLANO = -38;                                                              // distancia del bombero al depósito (6 s de sonido por el aire) · altura de la llanura
export const DEPOSITO = { x: D, z: 0, r: 9, y: LLANO + 12.5 };                                   // la esfera de gas que revienta: centro y radio
export const PLANTA = { x0: 1985, x1: 2210, z0: -120, z1: 120 };                                 // el recinto vallado de la planta (explanada llana a y = LLANO)

// ------------------------------------------------------------------ EL TERRENO: páramo (y ≈ 0) · borde · ladera de ≈ 120 m · llanura. hT es LA VERDAD para todos: quien lo pinte solo añade relieve de menos de 5 cm
export const BORDE = z => 6 + sm(7, 70, Math.abs(z)) * (52 * (n2(z / 150 + 3.7, 0.5) - 0.42) + 12 * (n2(z / 37 + 9.1, 2.5) - 0.5));       // x donde acaba el llano de arriba
export const FALDA = z => 118 + sm(12, 130, Math.abs(z)) * 56 * (n2(z / 210 + 1.3, 7.7) - 0.4);                                        // ancho de la ladera
export function hT(x, z) {
  const a = Math.abs(z), b = BORDE(z), u = (x - b) / FALDA(z), lejos = sm(16, 110, Math.hypot(x, z));
  const alto = lejos * (3.4 * (fb(x / 150 + 5.1, z / 150 + 8.3) - 0.5) + 0.014 * Math.max(0, -x - 40));                               // el páramo ondula y sube un poco hacia atrás; junto al bombero (r < 16 m), plano a y = 0
  if (u <= 0) return alto;
  const d = Math.hypot(Math.max(PLANTA.x0 - x, 0, x - PLANTA.x1), Math.max(a - 120, 0)), llano = LLANO + sm(14, 150, a) * sm(0, 220, d) * 4.2 * (fb(x / 430 + 2.2, z / 430 + 6.1) - 0.5);
  const s = u >= 1 ? 1 : u * u * (3 - 2 * u), carcava = u < 1 ? sm(18, 110, a) * 4 * u * (1 - u) * 7 * (fb(z / 27 + 4.4, x / 95 + 1.7) - 0.5) : 0;
  return mx(alto, llano, s) + carcava;
}

// ------------------------------------------------------------------ EL BOMBERO, de cara al dron (mira a −X), con la mano IZQUIERDA (+Z, a la derecha de la imagen) apoyada encima de la tubería
export const HEROE = { x: 0.10, z: -0.50, yaw: -90 };                                            // yaw 0 mira a +Z, 90 a +X, −90 a −X (al dron)
export const MANO = { x: 0.06, y: 1.11, z: 0.0 };                                                // donde apoya la palma: el lomo de la tubería
// LA COMPAÑERA, que sí lo ha visto: al borde del páramo, al otro lado de la tubería, mirando a la llanura (+X); luego corre a avisarle hasta LLEGA, a su lado (la tubería entre los dos)
export const COMPA = { x: 5.0, z: 0.42, yaw: 90, llega: { x: 0.45, z: 0.42 } };
// EL CONDUCTOR del camión, junto a la boca de llenado (−3,2 · 0,95 · −2,78), de cara al costado (−Z)
export const CONDUCTOR = { x: -2.45, z: -2.15, yaw: 180 };
// LA VENTA (S.movil): los tres de pie, de cara al dron (yaw −90), con el móvil. En el cuadro, de izquierda a derecha: conductor, él, (la columna del hidrante) y ella. Las letras, detrás y por encima de sus cabezas
export const OFERTA = { conductor: { x: -0.25, z: -1.18, yaw: -90 }, heroe: { x: 0.10, z: -0.50, yaw: -90 }, compa: { x: 0.30, z: 0.54, yaw: -90 } };
// LA TUBERÍA de acero (DN 200, franjas rojas): empieza en la columna del hidrante, junto a él, y va recta por z = 0, a 1 m del suelo (baja la ladera con ella) hasta el pie del depósito
export const TUBO = { r: 0.11, x0: -0.46, x1: D - 10, alto: 1.0, apoyo: 6 };                      // radio · principio · final · altura del eje sobre el suelo · un soporte cada tantos metros
export const yTubo = x => hT(x, 0) + TUBO.alto;
export const HIDRANTE = { x: -0.46, z: 0, alto: 1.10 };                                          // la columna roja con su volante y dos bocas; de una sale la manguera que llena el camión
export const CAMION = { x0: -4.4, x1: 3.4, z: -4.05, ancho: 2.5, alto: 3.1 };                     // la autobomba, morro hacia +X (al borde), costado de +Z hacia el bombero
// LAS LETRAS de la oferta: gigantes, de pie en la llanura, de cara al dron (planos x = cte.); todas centradas en z = 0
export const LETRAS = { x: 330, ancho: 118 };
export const RAZON = { anillo: 340, n: 6 };                                                      // las seis marcas del suelo: una cada 340 m, con centro en el depósito
