// EL TIEMPO de «Piden un kilo»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas;
// sfx_track.py repite los mismos instantes. TODO es función pura de t. Nunca se escriben segundos a mano.
//   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.cae, S.heli(t), S.fuego(t), S.tabla(t, i)…
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eO = x => 1 - Math.pow(1 - cl(x), 3);
export const bk = (x, c = 1.70158) => { x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
// claves [[t, valor (número o lista)], …]: kf, con arranque y frenada en cada una; hz, sin parar (Hermite)
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, u] = K[i - 1], [b, v] = K[i], k = sm(a, b, t); return Array.isArray(u) ? u.map((x, j) => mx(x, v[j], k)) : mx(u, v, k); } return K[K.length - 1][1]; };
export const hz = (t, K) => { const n = K.length; if (t <= K[0][0]) return K[0][1].slice(); if (t >= K[n - 1][0]) return K[n - 1][1].slice(); let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u, s = (j, c) => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (K[b][1][c] - K[a][1][c]) / (K[b][0] - K[a][0]); };
  return K[i][1].map((_, c) => K[i][1][c] * (2 * u3 - 3 * u2 + 1) + h * (u3 - 2 * u2 + u) * s(i, c) + K[i + 1][1][c] * (-2 * u3 + 3 * u2) + h * (u3 - u2) * s(i + 1, c)); };

import { VIENTO, PLANO } from './sitios.js';
const nrm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zñ]/g, '');
export function tiemposDe(L, Q) {                                  // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + 1,2
  const T = {}; for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = L[L.length - 1].end + 1.2; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());

export const PALABRAS = ['ALFA', 'BRAVO', 'CHARLIE', 'DELTA', 'ECHO', 'FOXTROT', 'GOLF', 'HOTEL', 'INDIA', 'JULIETT', 'KILO', 'LIMA', 'MIKE', 'NOVEMBER', 'OSCAR', 'PAPA', 'QUEBEC', 'ROMEO', 'SIERRA', 'TANGO', 'UNIFORM', 'VICTOR', 'WHISKEY', 'X-RAY', 'YANKEE', 'ZULU'];
export function makeEstado(T) {
  const TB = {
    cae: T.caen + 0.02,                                            // la pesa se vuelve agua
    golpe: T.caen + 0.02 + 1.25,                                   // el agua rompe en las llamas
    abreK: T.ka + 0.02,                                            // la K del costado se abre en KILO
    saleK: T.una - 0.05, rompeK: T.pierde - 0.12,                  // la K suelta sale de la emisora y se rompe
    saleKilo: T.una2 - 0.05, llegaKilo: T.no - 0.05,               // la palabra entera sale y llega
    icao: T.icao - 0.32,                                           // las cuatro letras se levantan
    gira: T.leelo + 0.12, girado: T.reves + 0.28,                  // la fila se tumba en columna
    O: T.organizacion, A: T.aviacion, C: T.civil, I: T.internacional,
    tabla: T.cada - 0.1, tablaFin: T.palabra2 + 0.25,              // se levantan las 26
    ola: T.mas - 0.05,                                             // la ola sigue hasta el horizonte
    lejosBaja: T.internacional2 + 0.42,                            // las palabras de los montes se tumban antes de que el dron baje con Iker
    cierra: T.caen + 0.02 + 0.62,                                  // con tres toneladas encima, la dotación cierra la lanza
    n1: T.india, n2: T.kilo3, n3: T.echo, n4: T.romeo,             // I · K · E · R
    vuelve: T.y10 - 0.1,                                           // las cuatro vuelven a la tabla
    oferta: T.elite - 0.35, precio: T.precio,                      // las letras forman la oferta
  };
  const S = { T, TB };
  S.reloj = t => t;
  // el helicóptero: [x, y, z, rumbo, cabeceo, alabeo] (rumbo 0: morro a −Z; +90°: a −X)
  const g = Math.PI / 180;
  const RUTA = [
    [-0.8, [-1.5, 13.0, -14.6, 96, -3, 0]], [0, [-5.4, 12.8, -14.0, 97, -3, 1]], [TB.cae, [-12.4, 12.6, -12.8, 99, -1, 2]], [TB.golpe, [-17.8, 14.4, -13.4, 104, 5, -3]],
    [T.kilo2 - 0.2, [-18.4, 14.6, -16.0, 118, 2, -2]], [T.heli, [-16.6, 13.0, -18.6, 112, 1, 2]], [T.con + 0.3, [-15.6, 11.2, -20.6, 104, 0, 1]], [TB.rompeK, [-15.0, 10.6, -21.4, 100, 0, -1]], [TB.llegaKilo, [-14.6, 10.4, -21.8, 98, 0, 1]],
    [T.es - 0.05, [-15.2, 10.6, -26.5, 60, -6, -5]], [T.icao, [-3.5, 8.2, -52, -38, -9, -10]], [T.leelo + 0.1, [19, 14, -76, -62, -8, -6]], [T.organizacion + 0.2, [72, 36, -104, -72, -7, -2]],
    [T.elite + 1.2, [70, 34, -48, 118, -7, -6]], [T.mandaselo + 0.1, [22, 19, -26, 108, -7, -6]], [T.contigo + 0.1, [0.5, 14, -15.4, 98, -4, -1]], [T.end, [-5.4, 12.8, -14.0, 97, -3, 1]], [T.end + TB.cae, [-12.4, 12.6, -12.8, 99, -1, 2]],
  ], W = n => 2 * Math.PI * n / T.end;                             // n vaivenes enteros en todo el vídeo: el final enlaza con el principio
  S.heliVisible = t => t < T.organizacion + 0.5 || t > T.elite + 1.2;
  S.heli = t => { const v = hz(t, RUTA); return { pos: [v[0], v[1] + 0.12 * Math.sin(t * W(9)), v[2] + 0.1 * Math.sin(t * W(6))], rumbo: v[3] * g, cabeceo: (v[4] + 0.7 * Math.sin(t * W(7) + 1)) * g, alabeo: (v[5] + 0.8 * Math.sin(t * W(5))) * g, vida: sm(0, 0.8, t) * (1 - sm(T.end - 0.8, T.end, t)), eslinga: 2.6, giro: 0.46 + 0.05 * Math.sin(t * W(4)), desde: t > TB.cae - 0.04 && t < TB.cae + 2.5 ? t - TB.cae + 0.04 : undefined, bal: [0.05 * Math.sin(t * W(10)), 0.06 * Math.sin(t * W(9) + 0.8)], pesa: t < T.organizacion + 1 ? 1 - pr(t, TB.cae - 0.04, 0.42) : 1, abre: sm(TB.cae, TB.cae + 0.1, t) * (1 - sm(TB.cae + 3, TB.cae + 6, t)) }; };
  // el fuego: a, el del cortado y la vaguada (lo mata el agua) · c, el pinar de enfrente (cae mucho, no del todo) · d, el matorral de la página (se consume)
  // Y al final, con el helicóptero otra vez cargado, el pinar se reaviva: el último fotograma es el primero
  const reaviva = t => sm(T.mandaselo + 0.15, T.end - 0.25, t);
  S.fuegoA = t => Math.max(1 - sm(TB.golpe - 0.05, TB.golpe + 1.1, t), reaviva(t)); S.fuegoC = t => Math.max(1 - 0.8 * sm(TB.golpe + 0.4, T.es, t), reaviva(t)); S.fuegoD = t => Math.max(1 - sm(TB.golpe, T.con + 0.6, t), reaviva(t));
  S.vapor = t => sm(TB.golpe - 0.05, TB.golpe + 0.5, t) * (1 - sm(T.con, T.es + 0.6, t));
  S.fuerza = (g, t) => (g === 'l' ? 1 : g === 'a' ? S.fuegoA(t) : g === 'c' ? S.fuegoC(t) : S.fuegoD(t));
  // el agua: S.BOCA la rellena el montador (por dónde va la boca, muestreada del helicóptero). null = no hay nada que pintar
  S.BOCA = null; S.agua = t => (t < TB.cae - 0.05 || t > T.es + 1.0 || !S.BOCA ? null : { t0: TB.cae, dur: 1.5, boca: S.BOCA, suelo: PLANO, copas: 10.5, viento: VIENTO, vapor: S.vapor(t), pesa: false });
  // el humo: columnas { x, y, z, k, alto, radio }. Detrás del pinar que arde; se aclara cuando cae el agua y no se cruza con las letras
  // (se deshace del todo mientras el dron mira la página, 12 s: no pasa por delante de las palabras; al final las columnas crecen desde el pinar)
  S.humo = t => { const q = sm(T.precio + 0.3, T.contigo + 0.5, t), a = t > T.elite ? q : S.fuegoA(t), c = 1 - 0.5 * sm(TB.golpe + 0.6, T.con, t) - 0.5 * sm(T.con, T.leelo - 0.2, t), k = q > 0 ? 0.35 + 0.65 * q : c, h = q > 0 ? mx(0.10, 1, q) : 1; return [{ x: -62, y: 0, z: -118, k, alto: 95 * h, radio: 14 * mx(0.5, 1, h) }, { x: -44, y: -8, z: -100, k: 0.85 * k, alto: 70 * h, radio: 9 * mx(0.5, 1, h) }, { x: -92, y: 8, z: -136, k: 0.9 * k, alto: 110 * h, radio: 18 * mx(0.5, 1, h) }, { x: -38, y: -34, z: -44, k: 0.7 * a, alto: 48 * mx(0.3, 1, a), radio: 6 * mx(0.3, 1, a) }]; };
  S.pavesas = t => 0.5 + 0.5 * S.fuegoA(t);
  // letras de la tabla: cuándo se levanta la palabra i (0–25), en ola de la A a la Z; las que ya estaban (I, C, A, O) llegan volando
  S.sube = (t, i) => pr(t, mx(TB.tabla + 0.1, TB.tablaFin - 0.35, i / 25), 0.55);
  return S;
}
