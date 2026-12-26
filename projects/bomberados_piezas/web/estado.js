// EL TIEMPO de «Faltan tres piezas»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena.
// Lo usan la escena, los módulos y sus pruebas; sfx_track.py repite los mismos instantes. TODO es función pura de t. Nunca se escriben segundos a mano.
//   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.b1, S.agua(t), S.frente(t), S.fuegoV(t), S.columna(t)…
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eO = x => 1 - Math.pow(1 - cl(x), 3);
export const bk = (x, c = 1.70158) => { x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
// claves [[t, valor (número o lista)], …] unidas con arranque y frenada suaves (parado antes de la primera y después de la última)
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, u] = K[i - 1], [b, v] = K[i], k = sm(a, b, t); return Array.isArray(u) ? u.map((x, j) => mx(x, v[j], k)) : mx(u, v, k); } return K[K.length - 1][1]; };

import { LANZAS } from './sitios.js';
const nrm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zñ]/g, '');
export function tiemposDe(L, Q) {                                  // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + 1,2
  const T = {}; for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = L[L.length - 1].end + 1.2; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());

export function makeEstado(T) {
  const TB = {
    // LOS CLACS. a = la pieza entra en la manguera que viene del camión · b = entra la que sigue (con «b» cae el nombre de la pieza en pantalla)
    b1: T.reduccion + 0.04, b2: T.adaptador + 0.04, a3: T.una + 0.04, b3: T.dos2 + 0.04, b3d: T.dos2 + 0.13,
    choca1: T.noeng + 0.03, choca2: T.enganchan + 0.16,            // los dos racores distintos se golpean y no entran
    nombre3: T.bifurcacion - 0.02,                                 // el nombre de la bifurcación
    // EL AGUA
    abre: T.agua + 0.06,                                           // el de la bomba gira el maneral
    // LA VERTICAL
    cierra: T.manguera - 0.05,                                     // se cierra la llave de la salida DERECHA (la del contenedor); la de la izquierda (la vertical) se queda abierta
    tiron1: T.nosuelta + 0.05, tiron2: T.suelta + 0.1,             // dos tirones al racor de la vertical: no cede
    // LA VENTA
    cartel: T.elite - 0.2, clava: T.precio + 0.08,                 // el rollo del mupi trae nuestro cartel (0,6 s) · los 75 € se encienden de golpe
  };
  TB.a1 = TB.b1 - 0.72; TB.a2 = TB.b2 - 0.72;                      // la pieza entra primero por el lado del camión
  TB.coge1 = TB.a1 - 0.68; TB.coge2 = TB.a2 - 0.68; TB.coge3 = TB.a3 - 0.66;   // la mano deja la manguera y va a por la pieza
  TB.h1 = TB.abre + 0.28; TB.h2 = TB.abre + 0.48; TB.h3 = TB.abre + 0.66; TB.lanza = TB.abre + 0.90;     // el frente del agua pasa por cada pieza y llega a las dos lanzas A LA VEZ
  TB.chorro = TB.lanza + 0.04;
  TB.apaga = Math.max(TB.chorro + 0.16, T.apagados - 0.5);         // las llamas empiezan a caer (con el tic verde de «¡Apagados!» ya no queda ninguna)
  TB.corta = T.pero2 + 0.12;                                       // las dos lanzas se cierran sin golpe
  const S = { T, TB };
  S.reloj = t => t;                                                // el de todo lo que se mueve solo (fuego, humo, gotas)
  // el agua por la línea. frente(t): por qué tramo va, de 0 a 4 (0–1 la de 70 · 1–2 la 45 roja · 2–3 la 45 amarilla · 3–4 las dos de 25, a la vez), con la velocidad sin escalones
  { const K = [[TB.abre + 0.08, 0], [TB.h1, 1], [TB.h2, 2], [TB.h3, 3], [TB.lanza, 4]], n = K.length, v = K.map((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
    S.frente = t => { if (t <= K[0][0]) return 0; if (t >= K[n - 1][0]) return 4; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return cl(K[i][1] * (2 * u3 - 3 * u2 + 1) + v[i] * h * (u3 - 2 * u2 + u) + K[i + 1][1] * (-2 * u3 + 3 * u2) + v[i + 1] * h * (u3 - u2), 0, 4); }; }
  S.llena = (t, i) => cl(S.frente(t) - i);                          // 0–1: hasta dónde ha llegado el agua en el tramo i (0 = 70, 1 = 45 roja, 2 = 45 amarilla, 3 = cualquiera de las de 25)
  S.bomba = t => e3(pr(t, TB.abre - 0.06, 0.42)) * (1 - e3(pr(t, TB.cierra - 0.1, 0.5)));          // el maneral de la bomba: 0 cerrado, 1 abierto
  S.chorro = t => eO(pr(t, TB.chorro, 0.3)) * (1 - e3(pr(t, TB.corta, 0.36)));                     // 0–1: fuerza de los dos chorros
  S.nace = (t, edad) => S.chorro(t - edad);                         // la fuerza que tenía el chorro cuando salió la gota que ahora tiene «edad» segundos: al abrir avanza y al cortar cae la cola
  // la punta y la dirección de cada lanza: retroceso al llegar el agua, un barrido lento mientras riega y, al cortar, se baja un poco
  S.lanza = (n, t) => { const L = LANZAS[n], k = S.chorro(t), r = 0.035 * sm(TB.lanza, TB.lanza + 0.12, t) * k, b = k * 0.1 * Math.sin((t - TB.lanza) * (n === 'calle' ? 3.1 : 2.3)), c = 0.22 * sm(TB.corta + 0.2, TB.corta + 0.9, t);
    let x = L.a[0] - L.p[0], y = L.a[1] - L.p[1], z = L.a[2] - L.p[2]; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; const X = x * Math.cos(b) - z * Math.sin(b), Z = x * Math.sin(b) + z * Math.cos(b), h = Math.hypot(X, y - c, Z), d = [X / h, (y - c) / h, Z / h];
    return { p: [L.p[0] - d[0] * r, L.p[1] - d[1] * r - 0.05 * c, L.p[2] - d[2] * r], d }; };
  // los fuegos: el piso (V) y el contenedor (C) se apagan juntos en «¡Apagados!»
  S.fuegoV = t => 1 - sm(TB.apaga, T.apagados + 0.1, t); S.fuegoC = t => 1 - sm(TB.apaga - 0.06, T.apagados + 0.05, t);
  S.vapor = t => sm(TB.chorro + 0.28, T.apagados + 0.35, t) * (1 - 0.72 * sm(T.manguera, T.presion, t)) * (1 - 0.6 * sm(T.con, T.elite, t));        // vapor blanco: estalla al apagar y va clareando
  S.quemado = t => sm(TB.apaga, T.apagados + 0.5, t);
  S.mojado = t => sm(TB.h1, TB.h1 + 1.6, t);                        // aluminio y asfalto mojados alrededor de las piezas
  // la vertical, llena: rayos X (la columna de agua se enciende de abajo arriba) y el empuje sobre el racor
  S.rayos = t => sm(T.llena - 0.1, T.llena + 0.2, t) * (1 - sm(T.con - 0.05, T.con + 0.35, t));    // cuánto se transparenta la funda
  S.columna = t => e3(pr(t, T.llena, Math.max(0.55, T.arriba + 0.3 - T.llena)));                   // hasta dónde se ha encendido, de abajo (0) a arriba (1)
  S.empuje = t => sm(T.presion - 0.05, T.bloquea, t) * (1 - sm(T.con - 0.05, T.con + 0.35, t));    // la presión que baja hasta el racor
  S.rojo = t => sm(T.bloquea - 0.03, T.bloquea + 0.12, t) * (1 - sm(T.con - 0.05, T.con + 0.3, t));   // el racor de la vertical, encendido en rojo
  S.tiron = t => { const p = (t0, d, a) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : a * Math.sin(Math.PI * Math.pow(u, 0.6)) * (1 + 0.12 * Math.sin(u * 40)); }; return Math.max(p(TB.tiron1, 0.34, 0.7), p(TB.tiron2, 0.62, 1)); };   // 0–1: cuánto tiran del racor (cede 2° y vuelve)
  S.llaveD = t => 1 - e3(pr(t, TB.cierra, 0.42));                   // 1 abierta (en línea), 0 cerrada (atravesada)
  S.llaveI = () => 1;                                              // la izquierda no se toca en todo el vídeo: es la respuesta y no se señala
  // la pregunta y la venta
  S.letra = (t, l) => eO(pr(t, T.cual - 0.05 + { a: 0, b: 0.08, c: 0.16 }[l], 0.32));
  S.cartel = t => e3(pr(t, TB.cartel, 0.6));                       // 0: el anuncio de antes · 1: el nuestro
  S.precio = t => pr(t, TB.clava - 0.1, 0.4);
  return S;
}
