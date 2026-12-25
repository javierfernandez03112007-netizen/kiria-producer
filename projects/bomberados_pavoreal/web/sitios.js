// EL MAPA de «¿Un pavo real?» (metros; la cámara está siempre en +Z y mira hacia −Z: pinar ardiendo al fondo, la cola de agua en
// z = 0, la gasolinera delante y, detrás de ella, el matorral). Lo comparten todos los módulos: nadie escribe estas medidas a mano.
export const CARRETERA = { z0: -9.5, z1: -3 };                                 // a lo largo de X, a ras (y = 0)
export const EXPLANADA = { x0: -15, x1: 18, z0: -3, z1: 29 };                  // asfalto de la gasolinera, y = 0
export const MARQUESINA = { x: 0.4, z: 15.5, a: 7.4, f: 4.8, y0: 3.9, y1: 4.6, columnas: [-2.3, 3.1], surtidores: [-1.3, 2.1], isleta: [-3.0, 3.8, 14.9, 16.1, 0.15] };   // a: ancho en X, f: fondo en Z
export const TIENDA = { x0: 8.5, x1: 15, z0: 12, z1: 19, h: 3.4 };
export const POSTE = { x: -11.3, z: 14.5, a: 2.3, y0: 0.8, y1: 6.2, g: 0.35 };   // de cara a +Z (giro 0)
// autobomba como se enseña a dejarla: paralela a la carretera, con salida libre y el panel de bombeo del lado contrario al fuego (giro: el del camión; lado −1: el panel en su izquierda)
export const CAMION = { x: 12.4, z: 3.2, giro: Math.PI, lado: -1, boca: [14.8, 0.95, 4.52], d: [0, 0, 1] };   // de la boca del panel sale la manguera
export const VOLANTE = [14.48, 1.48, 4.53];                                    // el de la salida, donde B3 da y corta el agua (mira hacia −Z)
export const MANGUERA = [[0, 0.34], [0.02, 1.6], [0.02, 3.4], [0.2, 5.6], [1.5, 7.6], [4.0, 8.2], [7.2, 8.55], [10.8, 8.5], [13.6, 7.7], [14.8, 5.9]];   // por dónde va en el suelo, del aparato al camión (recta los primeros 5 m)
export const MATORRAL = { z0: 30.5, z1: 46, x0: -40, x1: 45 };                 // hierba seca y matas de 0,5 a 1,3 m
export const FUEGO2 = { x0: -17, x1: 14, z0: 31.2, z1: 38 };                   // lo que prende detrás de la gasolinera (llamas de 2 a 3,8 m: no tapan la C). En «pregunta» se ve de x −13 a 3
export const FUEGO1 = { x0: -25, x1: 25, z0: -12.5, z1: -34 };                 // el frente del pinar
export const COPA = { x: -5.2, z: -15.4 };                                     // el pino cuya copa revienta en llamas en «fuego»
export const VIENTO = [-0.35, 0, 0.75];                                        // m/s cerca del suelo: del pinar hacia la gasolinera y un poco a la izquierda
export const PAVESA = [[-4.6, 10, -14], [-4.0, 14, 4], [-7.4, 10.5, 21], [-3.2, 0.6, 32.2]];   // la que cruza por encima de la marquesina y prende el matorral
export const COLA = { r: 8.0, h: 7.8 };                                        // la cola de agua: medio ancho tupido y alto
export const LETRAS = { A: [-0.5, 0, 0], B: [1.1, 4.6, 15.5], C: [-2, 0, 24.3] };   // dónde se pondría el pavo real en cada opción
// personas: TÚ (B1) agachado en P1 (a la izquierda de la manguera; se le ve desde el primer fotograma, fuera de la marquesina); en el rebobinado desanda hasta PD (junto al aparato); luego se retira a PR y corre a P2 por la izquierda de la marquesina
export const SITIOS = { P1: [-4.4, 6.2], PD: [0.62, 0.95], PR: [1.15, 2.7], P2: [-1.9, 19.7], B2: [1.3, 19.2], cinta: [[-11.8, 24.6], [-9.4, 23.4], [-7.0, 22.8], [-4.9, 23.6]], curiosos: [[-9.9, 25.2], [-8.6, 24.6], [-7.5, 25.0], [-6.3, 24.7]], huida: [[-16.2, 13.2], [-15.2, 16.6], [-16.4, 17.8], [-15.9, 15.8]] };

const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a, b, k) => a + (b - a) * k; return m(m(h2(i, j), h2(i + 1, j), u), m(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// altura del suelo: llano en la carretera y la explanada; el pinar sube en ladera (se ven más llamas por encima) y a los lados ondula
export function hT(x, z) {
  const d = Math.max(0, -10.4 - z), lad = 0.12 * Math.max(0, d - 2.5) * sm(0, 6, d);
  const fuera = Math.max(sm(0, 6, -10.4 - z), sm(0, 6, EXPLANADA.x0 - 0.8 - x), sm(0, 6, x - EXPLANADA.x1 - 0.8), sm(0, 5, z - EXPLANADA.z1 - 0.8));
  const llano = z < -2 && z > -10.4 ? 0 : sm(0, 2.2, Math.max(-10.4 - z, z > -2 ? Math.max(EXPLANADA.x0 - 0.4 - x, x - EXPLANADA.x1 - 0.4, z - EXPLANADA.z1 - 0.4) : 0));   // la calzada es plana
  return lad + fuera * llano * (0.75 * (n2(x * 0.09 + 3.1, z * 0.09 + 7.7) - 0.42) + 0.16 * (n2(x * 0.5, z * 0.5) - 0.5));
}
// los pinos (deterministas): { x, z, y (suelo), h (alto total), r (radio de la copa), g (giro), s (semilla 0–1) }. Ninguno en la carretera ni en el vuelo del dron
export const PINOS = (() => {
  const L = [{ x: COPA.x, z: COPA.z, h: 12.2, r: 2.5 }];
  for (let j = 0; j < 15; j++) for (let i = 0; i < 27; i++) {
    const n = j * 40 + i, x = -56 + i * 4.3 + (j % 2) * 2.1 + (h1(n) - 0.5) * 2.6, z = -13.6 - j * 4.1 - h1(n + 0.3) * 2.4; if (h1(n + 0.7) < 0.1) continue;
    if (Math.hypot(x - COPA.x, z - COPA.z) < 3.4) continue; L.push({ x, z, h: 9 + 5 * h1(n + 0.11), r: 1.9 + 1.3 * h1(n + 0.19) });
  }
  for (const [x, z] of [[-24, -1.1], [-29, 6], [-22, 14], [-31, 20], [-26, 29], [25, -2], [30, 7], [24, 13], [33, 19], [27, 27], [-38, 2], [-41, 16], [40, 3], [43, 17]]) L.push({ x, z, h: 9.5 + 3.5 * h1(x * 3.1 + z), r: 2.2 + h1(x + z * 7.7) });
  return L.map((p, k) => ({ ...p, y: hT(p.x, p.z), g: h1(k + 0.41) * 6.283, s: h1(k + 0.83) }));
})();
