// EL MAPA de «¡Con su cabeza dentro!» (metros; Y arriba; la calle es y = 0). Un bloque de cuatro plantas con el ascensor POR FUERA: una torre de acero y cristal en la esquina, sobre la acera de la avenida.
// La pared de los rellanos (plano x = 30) mira a −X, al solar: desde ahí vuela el dron, mirando hacia +X (a su derecha, +Z y la avenida). El sol, bajo, entra por −X y +Z (E.dir). NINGUNA medida se repite a mano en otro archivo.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), f), mx(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
export const fb = (x, y) => 0.53 * n2(x, y) + 0.27 * n2(x * 2.03 + 11, y * 2.03 + 5) + 0.13 * n2(x * 4.1 + 3, y * 4.1 + 17) + 0.07 * n2(x * 8.3 + 1, y * 8.3 + 9);

// ------------------------------------------------------------------ EL EDIFICIO: suelos de cada planta (0, el bajo … 4) y de la azotea (y del cuarto de máquinas)
export const N = [0.12, 4.30, 7.25, 10.20, 13.15], PISO = 16.10, CASA = { x0: 30, x1: 47, z0: -16, z1: 0, alto: PISO + 0.45 }, ALBA = CASA.alto + 0.07;
export const TORRE = { x0: -14, x1: 13, z0: -18, z1: 0 }, TECHO = 0.5;                                // (de la ciudad copiada: el solar va de TORRE.x1 a CASA.x0; la torre de aquella no está)
export const CALLE = { acera: 4, bordillo: 0.15, calz: 20, acera2: 24 }, OTRO = { x: 41, z: 7.4 };     // OTRO: el camión de bomberos, parado en el carril de la acera, de frente al dron
export const RELL = { x0: 28.45, x1: 30, z0: -6.2, z1: 0.06, g: 0.20, baran: 1.05 };                  // los rellanos: losas en voladizo de g de canto, con barandilla de cristal
// ------------------------------------------------------------------ LA TORRE del ascensor (por fuera de los montes). La puerta de cada planta, en la cara z0 (mira a −Z: a la izquierda del dron)
export const HUE = { x0: 28.20, x1: 29.95, z0: 0.12, z1: 1.92, p: 0.10 };                            // p: lado de los montantes
export const PUE = { x0: 28.62, x1: 29.52, alto: 2.05 };                                             // el hueco de la puerta de cada planta
export const CAB = { x0: 28.42, x1: 29.74, z0: 0.34, z1: 1.52, alto: 2.18, bajo: 0.24, techo: 0.14, zc: 0.93, xc: 29.08 };      // la cabina: bajo, lo que cuelga por debajo de su suelo
export const PESA = { x: 29.08, z: 1.70, ancho: 0.82, fondo: 0.13, alto: 1.9 };                       // el contrapeso, al otro lado de la polea
// ------------------------------------------------------------------ EL CUARTO DE MÁQUINAS, encima de la torre, con el cierre subido (abierto hacia el dron)
export const MAQ = { x0: 28.15, x1: 30.40, z0: -2.70, z1: 1.97, y: PISO, alto: 2.85 };
export const POLEA = { x: 29.08, y: PISO + 1.02, z: CAB.zc + 0.385, r: 0.385 };                       // la polea grande, de cara al dron; sus cables bajan en z = zc (la cabina) y z = zc + 2 r (el contrapeso)
export const CUADRO = { x: 30.16, y: PISO + 1.46, z: -0.62, ancho: 1.16, alto: 1.05 };                // el cuadro: dos palancas grandes, MOTOR y LUZ CABINA, en la pared del fondo
// dónde está cada palanca: z y altura del eje de giro; L, su largo
export const PAL = { motor: { z: CUADRO.z - 0.27, y: CUADRO.y - 0.02 }, luz: { z: CUADRO.z + 0.27, y: CUADRO.y - 0.02 }, L: 0.27, x: CUADRO.x - 0.10 };
// ------------------------------------------------------------------ LA OFERTA: la lona cae por la pared lisa. En su marco (grupo girado: +X del marco = +Z del mundo, +Z del marco = −X): s a lo largo, d hacia abajo desde la albardilla, e separación
export const LONA = { s: -9.9, d0: 1.05, ancho: 6.2, e: 0.16, r: 0.19 }; LONA.d1 = LONA.d0 + 25.6 * LONA.ancho / 20.6;
export const enPared = (s, d, e = 0) => [s, -d, e];
export const mundoLona = (s, d, e = 0) => [CASA.x0 - e, CASA.alto - d, s];
export const LIBRE = [[30.0, 33.0, -3.2, 0]];                                                        // trozos de la azotea sin macetas ni aparatos: [x0, x1, z0, z1]
// ------------------------------------------------------------------ LAS PERSONAS
export const VECINO = { asoma: { x: 29.07, z: -0.40, yaw: 0 }, fuera: { x: 29.10, z: -1.62, yaw: -38 }, listo: { x: 29.50, z: -1.42, yaw: 62 } };
export const ELLA = { corre: [[29.05, -4.60], [29.10, -1.62]], tira: { x: 29.12, z: -2.45, yaw: 0 }, arriba: { x: 29.05, z: -0.95, yaw: -40 } };
export const EL = { cuadro: { x: 29.62, z: -1.52, yaw: -28 }, abajo: { x: 29.06, z: -0.98, yaw: 0 } };
