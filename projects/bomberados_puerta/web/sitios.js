// EL MAPA de «¡Hay fuego dentro… y empujan una puerta que pone TIRAR!» (metros, Y arriba; la cámara está SIEMPRE en +Z y mira hacia la fachada, que está en z = 0). La acera llega a z = 4,6 y la plaza de asfalto, a z = 48.
// Lo comparten todos los módulos: nadie escribe estas medidas a mano.
// ------------------------------------------------------------------ LA CALLE (es la de «Faltan tres piezas»): estas medidas NO se tocan, porque la luz horneada (calle_luz.webp) solo casa con esta obra, vértice a vértice
export const FACHADA = { x0: -15.6, x1: 15.6, plantas: 8, bajo: 3.6, alto: 2.95 };                    // bloque de los 70; el forjado de la planta n (1, 2…) está en bajo + (n − 1)·alto
export const ACERA = { z0: 0, z1: 4.6, y: 0.14 };                                                     // bordillo en z = 4,6
export const CALLE = { x0: -34, x1: 34, z0: 4.6, z1: 48 };                                            // asfalto, y = 0
export const VENTANA = { x: 1.7, y: 8.25, z: 0, w: 3.2, h: 1.7 };                                     // el piso que arde, justo encima de la puerta: segunda planta
export const VENTANA2 = { x: 5.6, y: 8.25, z: 0, w: 2.2, h: 1.7 };                                    // la otra ventana del mismo piso, que también arde
export const BALCON = { x0: -4.2, x1: -1.5, y: 6.55, z1: 1.15, yBar: 7.6, zBar: 1.12 };
export const BALCONES = [{ x0: -11.0, x1: -8.3 }, { x0: BALCON.x0, x1: BALCON.x1 }, { x0: 9.9, x1: 12.6 }];   // las tres columnas de balcones (en todas las plantas menos los bajos)
export const CONTENEDOR = { x: 2.1, y: 0, z: 5.75, w: 1.37, h: 1.12, f: 1.07, giro: 0.1 };            // (aquí no hay contenedor: solo afina la rejilla del asfalto)
export const VIENTO = { x: 0.8, z: 0.15 };                                                            // hacia la derecha
export const CAMION = { x: -4.2, z: 24.4, giro: -Math.PI / 2, lado: -1, caja: [-5.45, -2.95, 0, 3.2, 20.5, 28.3], boca: [-2.9, 0.95, 22.0] };   // (ídem)
export const MUPI = { x: 6.9, z: 17.6, giro: 0, a: 1.2, alto: 1.76, y0: 0.84, ancho: 1.42, total: 2.75, isleta: [5.7, 8.1, 15.6, 19.6, 0.14] };   // la isleta de la plaza
export const hT = (x, z) => (z < ACERA.z1 ? ACERA.y : x > MUPI.isleta[0] && x < MUPI.isleta[1] && z > MUPI.isleta[2] && z < MUPI.isleta[3] ? MUPI.isleta[4] : 0);
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ LA PUERTA: en el hueco del cierre pintado (x −1,02…1,28). Dos hojas de cristal con marco de acero que abren HACIA FUERA (+Z); cada una, con su placa TIRAR. Encima, el letrero TU PLAZA
export const PUERTA = { x0: -1.02, x1: 1.28, y0: 0.14, y1: 2.72, z: -0.05, g: 0.055, xm: 0.13, tirador: { dx: 0.115, y0: 0.86, y1: 1.52, z: 0.075 }, placa: { y: 2.06, w: 0.86, h: 0.31 } };      // z: el plano de las hojas · xm: donde se juntan · tirador.dx: del canto libre al tirador
export const LETRERO = { x0: -0.92, x1: 1.18, y0: 2.80, y1: 3.24, z1: 0.13 };
export const PORTAL = { x0: -1.55, x1: 1.95, y1: 3.05, z1: -4.4 };                                    // el portal por dentro (más ancho que la puerta), lleno de humo y con fuego al fondo
// la hoja derecha, abierta «a» radianes: gira en la jamba derecha y su canto libre viene hacia la calle. Un punto de la hoja a «r» metros del eje y «e» por delante de ella: [x, z]
export const EJE = { x: PUERTA.x1 - 0.052, z: PUERTA.z, w: PUERTA.x1 - 0.05 - PUERTA.xm - 0.004 };
export const hoja = (a, r, e = 0) => [EJE.x - r * Math.cos(a) + e * Math.sin(a), EJE.z + r * Math.sin(a) + e * Math.cos(a)];
export const tirador = (a, e = PUERTA.tirador.z) => hoja(a, EJE.w - PUERTA.tirador.dx, e);              // el tirador: lo que coge ella
// dónde va el cuerpo de ELLA mientras tira: a 0,6 m del tirador, por fuera del barrido de la hoja; y hacia dónde mira (al tirador)
export const conHoja = a => { const [x, z] = tirador(a), w = mx(-0.25, 0.75, sm(0.17, 1.22, a)), dx = Math.sin(a) - w * Math.cos(a), dz = Math.cos(a) + w * Math.sin(a), l = Math.hypot(dx, dz), q = { x: x + 0.60 * dx / l, z: z + 0.60 * dz / l }; return { ...q, yaw: Math.atan2(x - q.x, z - q.z) }; };
// ------------------------------------------------------------------ la otra puerta que pone TIRAR: la de la farmacia (la hoja de verdad de la calle: x 6,38…7,30)
export const FARMACIA = { x0: 6.415, x1: 7.265, y0: 0.14, y1: 2.20, z: -0.16 };
// lo que se quita de la calle: el cierre metálico del hueco de la puerta (y sus guías) y la isleta de la plaza
export const QUITA = { fac: [[-1.019, 1.279, 0.139, 2.715, -0.155, 0.05], [6.44, 7.06, 1.30, 2.02, -0.185, -0.150]], cal: [[5.5, 8.3, 0.001, 0.3, 15.4, 19.8]] };
// LA LONA de la oferta: colgada de la fachada, por delante de las dos ventanas que ardían; cae desenrollándose desde arriba. s: el centro (x) · arriba: la barra · e: a cuánto de la pared
export const LONA = { s: 3.40, ancho: 7.40, arriba: 13.90, e: 0.62, r: 0.30 };
export const FUEGO_PORTAL = { x: 0.28, y: 0.12, z: -2.55, w: 3.0, alto: 1.22, luz: 15 };      // delante de la escalera: el vecino no puede subir; solo le queda la puerta

// ------------------------------------------------------------------ LA COLA: en ese por la plaza, cada uno empujando la espalda del de delante. El 0 empuja a ELLA
export const COLA = { n: 68, sep: 0.76 };
const RUTA = (() => {                                                                                  // tramos: rectas [x, z] → [x, z] y medias vueltas, de la puerta al final
  const P = [], recta = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.05)); for (let i = 0; i < n; i++) P.push([mx(a[0], b[0], i / n), mx(a[1], b[1], i / n)]); }, arco = (c, r, a0, a1) => { const n = Math.round(Math.abs(a1 - a0) * r / 0.05); for (let i = 0; i < n; i++) { const a = mx(a0, a1, i / n); P.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } }, H = Math.PI / 2;
  recta([0.86, 1.78], [1.05, 5.10]); arco([-0.10, 5.10], 1.15, 0, H); recta([-0.10, 6.25], [-4.6, 6.25]); arco([-4.6, 7.45], 1.2, -H, -3 * H); recta([-4.6, 8.65], [4.5, 8.65]); arco([4.5, 9.85], 1.2, -H, H); recta([4.5, 11.05], [-5.2, 11.05]); arco([-5.2, 12.30], 1.25, -H, -3 * H); recta([-5.2, 13.55], [4.5, 13.55]); arco([4.5, 14.75], 1.2, -H, H); recta([4.5, 15.95], [-6, 15.95]); P.push([-6, 15.95]);
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S };
})();
// el punto de la cola a «s» metros del primero, y hacia dónde mira el que está ahí (hacia la puerta)
export const enCola = s => { const { P, S } = RUTA; if (s < 0) { const a = P[0], b = P[6], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: a[0] + (b[0] - a[0]) / l * s, z: a[1] + (b[1] - a[1]) / l * s, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]) }; } let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const k = cl((s - S[lo]) / (S[hi] - S[lo] || 1)), A = P[Math.max(0, lo - 7)], B = P[Math.min(P.length - 1, lo + 7)]; return { x: mx(P[lo][0], P[hi][0], k), z: mx(P[lo][1], P[hi][1], k), yaw: Math.atan2(A[0] - B[0], A[1] - B[1]) }; };
// ------------------------------------------------------------------ LOS TÓTEMS (mupis digitales táctiles, apagados hasta «otra forma»), en los huecos que deja la cola. yaw: hacia dónde mira la pantalla (0 = +Z)
const GR = Math.PI / 180;
export const TOTEM = { w: 0.92, alto: 2.30, g: 0.13, pw: 0.80, ph: 1.696, y0: 0.50 };                  // la pantalla (pw × ph) empieza a y0 del suelo: las respuestas, a la altura de la mano
export const FILAS = { y: 430, h: 136, g: 16 };                                                       // las cuatro respuestas en la pantalla de ella (lienzo de 566 × 1200): primera fila, alto y hueco
export const filaV = i => (FILAS.y + i * (FILAS.h + FILAS.g) + FILAS.h / 2) / 1200;                     // a qué altura de la pantalla (0 arriba … 1 abajo) queda el centro de la respuesta i
export const TOTEMS = [
  { n: 'solo', x: -3.30, z: 4.10, yaw: 48 * GR },
  { n: 'duelo', x: -3.05, z: 7.45, yaw: 52 * GR }, { n: 'duelo', x: -1.35, z: 7.45, yaw: 36 * GR },
  ...[-20.6, -12.4, -4.2, 4.0, 12.2].map(a => ({ n: 'batalla', x: -1.6 + 8.6 * Math.sin(a * GR), z: 20.5 - 8.6 * Math.cos(a * GR), yaw: -a * GR * 0.7 + 5 * GR })),
  { n: 'ella', x: 1.95, z: 12.55, yaw: 15 * GR }];
// dónde se pone quien juega en un tótem: a la izquierda de la pantalla (vista de frente), medio girado hacia ella: la pantalla no se tapa
export const jugador = (q, lado = -0.50, d = 0.465, beta = 0.50) => { const n = [Math.sin(q.yaw), Math.cos(q.yaw)], r = [Math.cos(q.yaw), -Math.sin(q.yaw)]; return { x: q.x + n[0] * d + r[0] * lado, z: q.z + n[1] * d + r[1] * lado, yaw: q.yaw + Math.PI - beta }; };
// ------------------------------------------------------------------ ELLA: dónde empuja, dónde queda con la hoja abierta y por dónde corre hasta su tótem
export const MI_TOTEM = TOTEMS[TOTEMS.length - 1], ELLA_JUEGA = jugador(MI_TOTEM, 0.80, 0.24, -Math.PI + 0.42);      // al lado derecho de su pantalla, de cara a nosotros: toca con la derecha y no la tapa
export const ELLA = { empuja: { x: 0.78, z: 1.00, yaw: 176 }, lee: { x: 0.60, z: 0.92, yaw: 181 }, abierta: { x: 1.86, z: 1.30, yaw: 30 }, ruta: [[1.86, 1.30], [2.15, 2.6], [2.10, 4.6], [2.30, 7.4], [2.80, 10.4], [ELLA_JUEGA.x, ELLA_JUEGA.z]] };
// ------------------------------------------------------------------ EL VECINO: por dónde sale (entre la cola y los de la manguera) y dónde se queda a respirar; y la puerta de la farmacia
export const VECINO = { preso: { x: 0.60, z: -0.50, yaw: -14 }, sale: [[0.60, -0.50], [0.50, 0.20], [0.24, 1.35], [-0.30, 2.90], [-1.95, 3.80], [-3.80, 3.20], [-4.70, 2.55]], yawFin: 62, farmacia: { x: 6.74, z: 0.44, yaw: 182 }, llega: [[3.9, 2.9], [5.2, 2.05], [6.35, 1.05], [6.74, 0.44]] };
// ÉL: de pie, apartado del chorro: primero la mira a ella, luego se vuelve a leer la placa, y otra vez hacia nosotros con la mano en la frente
export const EL = { empuja: { x: -0.45, z: 0.36, yaw: -5 }, alza: { x: -0.72, z: 0.74, yaw: 52 }, lee: { x: -0.86, z: 0.86, yaw: 118 }, frente: { x: -0.86, z: 0.86, yaw: 58 } };
// los de la manguera: agachados desde el principio, a la izquierda de la puerta, con la manguera cargada; entran cuando el vecino ya ha salido. [x, z, yaw en grados]
export const MANGUERA = [{ espera: [-2.15, 1.45, 88], entra: [-0.95, 2.35, 117] }, { espera: [-3.35, 1.80, 74], entra: [-2.00, 2.72, 84] }];      // el cuerpo, medio de lado: la manguera pasa por la cadera derecha y apunta 37° a su izquierda
