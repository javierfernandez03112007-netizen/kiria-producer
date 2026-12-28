// EL TIEMPO de «¡Abajo cortan la luz…!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas;
// sfx_track.py repite los mismos instantes (los lee de aquí con node). TODO es función pura de t. Nunca se escriben segundos a mano.
//   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.qR, S.volt('A', c, f, t), S.lampara('A', c, f, t), S.estallidos, S.pulso(t), S.letrero(t)…
import { NB, CASA, h1 } from './sitios.js';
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

const nrm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zñ]/g, '');
export function tiemposDe(L, Q) {                                  // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + 1,2
  const T = {}; for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = Math.floor((L[L.length - 1].end + 1.2) * 60) / 60; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());


export function makeEstado(T) {
  const TB = {
    // 1–2 · CASA A. El novato saca el NEUTRO al final del vídeo (el bucle): en el fotograma 0 lleva casi un segundo fuera y ya está reventando todo
    tirada: T.end - 0.95,
    revienta: T.revientan - 0.02,                                  // la traca gorda
    pieza: T.neutro - 0.14,                                        // mira la pieza que tiene en la mano; rótulo NEUTRO
    // 3 · EL PISO: de 230 a 400
    v230: T.n230 - 0.08, sube: T.pueden - 0.02, v400: T.n400 - 0.06, pum: T.L[2].end + 0.02,     // sale «230 V» · empieza a subir · llega a 400 · al acabar la palabra «cuatrocientos», la lámpara revienta (y la guirnalda del balcón detrás)
    limpia: T.primero4,                                              // la casa A ya no se ve: vuelve a estar como al principio
    // 4 · CASA B: la veterana, bien. Cada fase que sale apaga su columna
    examen: T.pregunta4 - 0.05, qR: T.r4 + 0.05, qS: T.s4 + 0.05, qT: T.t4 + 0.05,
    // 5 · y el neutro, el último: no pasa nada
    cogeN: T.neutro5 + 0.02, qN: T.ultimo + 0.02, ensena: T.ultimo + 0.26,
    // 6 · la caja, de frente
    cgp: T.cgp - 0.05, izq: T.izquierda - 0.06, fases6: T.fases6 - 0.06,
    // 7 · el pulso azul recorre el cable hasta donde nace
    pulso0: T.y7 - 0.22, pulso1: T.transformacion - 0.14, puertas: T.en7 + 0.05, estrella: T.transformacion - 0.02,
    // 8 · la pregunta
    letras8: T.cual - 0.20, pregunta: T.cual - 0.04, comenta: T.comenta - 0.03,
    // 9 · vuelve la luz: sube por la fachada de B (planta a planta) y enciende el letrero
    puestas: T.marca - 0.43, vuelve: T.marca - 0.40, tejado: T.marca + 0.08, marca: T.marca + 0.14, lema: T.que9 + 0.05, precio: T.por9 - 0.10, mes: T.mes - 0.06,
    // 10 · y a casa: la chispa corre por la guirnalda que cruza la placita, de B a A
    casa: T.mandaselo + 0.40, cruza0: T.mandaselo + 0.46, cruza1: T.end - 0.90,
  };
  const S = { T, TB };
  // EL CUENTO de la casa A: segundos de historia, seguidos a través del bucle: … −0,95 saca el neutro … 0 (primer fotograma) … hasta que se deja de ver (null: ya no toca)
  S.cuentoA = t => (t < TB.limpia ? t : t > TB.casa - 0.5 ? t - T.end : null);
  S.sinNeutro = t => { const q = S.cuentoA(t); return q === null ? 0 : sm(-0.95, -0.80, q); };                         // 0 con el neutro puesto … 1 sin él
  S.corte = t => { const q = S.cuentoA(t); return q === null ? 0 : sm(-0.84, -0.70, q); };                             // lo que nota la casa: la luz se dispara cuando ya se ha visto salir la pieza (primero la causa, luego el efecto)
  // ---------------------------------------------------------------- LAS GUIRNALDAS que revientan (casa A, columnas R y T): cada balcón, una traca que recorre sus NB bombillas
  // S.tracas: [columna, planta, instante del cuento en que empieza, sentido (1 de izquierda a derecha, −1 al revés), cada cuánto]
  S.tracas = [[2, 3, -0.58, 1, 0.125], [0, 2, -0.30, 1, 0.090], [2, 1, -0.12, -1, 0.080], [0, 3, T.luz - 0.22, 1, 0.075], [0, 1, TB.revienta, 1, 0.045], [2, 4, TB.revienta + 0.16, -1, 0.050], [0, 4, T.han + 0.05, 1, 0.070], [2, 2, TB.pum + 0.10, 1, 0.055]];
  S.estallidos = []; for (const [c, f, t0, d, dt] of S.tracas) for (let n = 0; n < NB; n++) { const i = d > 0 ? n : NB - 1 - n; S.estallidos.push({ c, f, i, t: t0 + n * dt + 0.012 * Math.sin(n * 5.1 + c * 3 + f) }); }
  S.estallidos.sort((a, b) => a.t - b.t);
  S.edadE = (e, t) => { const q = S.cuentoA(t); return q === null || q < e.t ? -1 : q - e.t; };                          // segundos desde que reventó esa bombilla (−1: entera)
  S.traca = (c, f) => S.tracas.find(q => q[0] === c && q[1] === f);
  // ---------------------------------------------------------------- LA TENSIÓN de cada piso (voltios). casa: 'A' | 'B' · c: columna (0 R · 1 S · 2 T) · f: planta (1–4)
  S.volt = (casa, c, f, t) => {
    if (casa === 'A') {
      const k = S.corte(t), q = S.cuentoA(t); if (k <= 0) return 230;
      if (c === 1) return mx(230, 128 + 9 * Math.sin(q * 13 + f * 2) + 7 * Math.sin(q * 29 + f), k);                    // la fase más cargada se queda floja, con la luz temblando
      if (c === 2 && f === 2) return mx(230, 400, sm(TB.sube, TB.v400, t) * (t < TB.limpia ? 1 : 0));                      // el piso de la frase 3: sube delante de nosotros
      return mx(230, 372 + 14 * h1(c * 7 + f) + 8 * Math.sin(q * 17 + f * 3 + c), k);
    }
    if (t >= TB.vuelve) { const y = CASA.bajo + CASA.planta * (f - 1), k = pr(t, TB.vuelve, TB.tejado - TB.vuelve) * (CASA.bajo + CASA.planta * CASA.n + 1); return k > y + 0.4 * h1(c + f * 3) * 3 ? 230 : 0; }        // la luz que sube
    return t < [TB.qR, TB.qS, TB.qT][c] ? 230 : 0;
  };
  // sin neutro la luz no se está quieta: cada ventana de la casa A pega su tirón (se hunde y salta 0,13 s) cada segundo y pico, cada una a su aire: el peligro se ve sin sonido y nunca parpadea la fachada entera a la vez
  S.tiron = (c, f, q) => { const p = 1.05 + 0.40 * h1(c * 11 + f * 5), u = (q + 12 + 1.9 * h1(c * 3 + f * 7)) % p; return u < 0.055 ? 0.30 : u < 0.09 ? 1.3 : u < 0.13 ? 0.55 : 1; };
  // la lámpara de cada piso: { k: cuánta luz da (1 = normal; flujo ≈ (V/230)^3,4, con tope 6), blanco: 0 cálida … 1 blanca, rota }
  S.lampara = (casa, c, f, t) => {
    const v = S.volt(casa, c, f, t); let rota = false;
    if (casa === 'A') { const q = S.cuentoA(t); if (c === 2 && f === 2) rota = t >= TB.pum && t < TB.limpia; else if (c !== 1 && q !== null) { const tr = S.traca(c, f); rota = q > tr[2] + tr[4] * (NB - 1) + 1.15 + 1.6 * h1(c * 5 + f * 11); } }
    let k = rota ? 0 : Math.min(6, Math.pow(Math.max(0, v) / 230, 3.4)); if (casa === 'A' && c !== 1 && !(c === 2 && f === 2) && k > 1.5) k *= S.tiron(c, f, S.cuentoA(t));
    return { k, blanco: sm(245, 340, v), rota, v };
  };
  // el fogonazo blanco que ilumina la calle en la casa A (0–1): lo que dan las ventanas de más y cada bombilla que revienta. Para la luz que les cae encima a él y a la acera
  S.fogonazo = t => { const q = S.cuentoA(t); if (q === null) return 0; let v = 0; for (const e of S.estallidos) { const a = q - e.t; if (a >= 0 && a < 0.4) v += Math.exp(-a / 0.07); } return Math.min(1, 0.42 * v); };
  // ---------------------------------------------------------------- LAS PIEZAS. S.fuera(casa, n, t): 0 en su sitio de la caja … 1 fuera del todo (en la mano o en el arcón)
  // (TB.puestas: las cuatro vuelven a la caja B A LA VEZ, sin que se vea, antes de que entre en cuadro: si no, la luz volvía con la caja vacía)
  S.fuera = (casa, n, t) => casa === 'A' ? (n === 'N' ? S.sinNeutro(t) : 0) : t > TB.puestas ? 0 : pr(t, { R: TB.qR, S: TB.qS, T: TB.qT, N: TB.qN }[n] - 0.05, 0.12);
  // ---------------------------------------------------------------- EL PULSO azul por el cable: null, o { p: 0 en la caja … 1 en el borne del transformador, a: 0–1 }
  S.pulso = t => (t < TB.pulso0 || t > TB.vuelve ? null : { p: e3(pr(t, TB.pulso0, TB.pulso1 - TB.pulso0)) * 0.35 + 0.65 * pr(t, TB.pulso0, TB.pulso1 - TB.pulso0), a: sm(TB.pulso0, TB.pulso0 + 0.1, t) * (1 - sm(TB.vuelve - 0.25, TB.vuelve, t)) });
  S.zanja = (p, t) => { const q = S.pulso(t); if (!q) return 0; return bk(cl((q.p + 0.075 - p) / 0.10), 1.2) * (1 - sm(TB.vuelve - 0.30, TB.vuelve, t)); };      // cuánto se ha levantado la acera en el punto p (0–1) de la ruta: se abre justo por delante del pulso
  S.puertas = t => e3(pr(t, TB.puertas, 0.42)) * (1 - sm(TB.marca, TB.marca + 0.3, t));                                    // las puertas de la caseta: 0 cerradas … 1 abiertas
  S.estrella = t => sm(TB.pulso1 - 0.04, TB.pulso1 + 0.12, t) * (1 - sm(TB.marca, TB.marca + 0.3, t));                      // el borne donde nace, encendido
  // ---------------------------------------------------------------- EL LETRERO de la azotea: cada renglón 0 apagado … 1 encendido (con el parpadeo de los tubos al arrancar). letra i de «BOMBERADOS» (0–9): S.letra(i, t)
  const tubo = (t, t0) => { const a = t - t0; if (a < 0) return 0; if (a > 0.26) return 1; return a < 0.05 ? 0.85 : a < 0.10 ? 0.15 : a < 0.15 ? 1 : a < 0.19 ? 0.4 : 1; }, fin = t => 1;
  S.letra = (i, t) => tubo(t, TB.marca + i * 0.035);
  // el precio se va cebando mientras se habla de la adicción: las seis cifras prenden de una en una, tenues (pestañean y se quedan en brasa), y arde entero con la voz. S.cifras: cuándo prende cada una · S.amagos: [instante, fuerza], para el sonido
  S.cifras = [0, 1, 2, 3, 4, 5].map(i => mx(T.estudiar + 0.40, T.adiccion + 0.36, i / 5));
  S.cifra = (i, t) => { const a = t - S.cifras[i]; return a < 0 ? 0 : a < 0.05 ? 0.20 : a < 0.09 ? 0.02 : a < 0.15 ? 0.14 : a < 0.20 ? 0.03 : 0.055 + 0.045 * sm(S.cifras[5], TB.precio, t); };
  S.amagos = S.cifras.map((t0, i) => [t0, 0.06 + 0.02 * i]);
  S.letrero = t => ({ marca: tubo(t, TB.marca + 0.32), lema: tubo(t, TB.lema), precio: tubo(t, TB.precio), mes: tubo(t, TB.precio + 0.22) * (1 + (t > TB.mes ? 0.9 * Math.exp(-(t - TB.mes) / 0.16) : 0)) });      // AL MES se enciende con el precio (la oferta entera se lee casi 2 s) y da un destello al decirse
  S.cruza = t => (t < TB.cruza0 ? -1 : pr(t, TB.cruza0, TB.cruza1 - TB.cruza0));                                             // la chispa que corre por la guirnalda de la placita: 0 en B … 1 en A (−1: nada)
  // ---------------------------------------------------------------- lo que se mueve solo (hojas, cortinas): n vaivenes ENTEROS en todo el vídeo, y el final enlaza con el principio
  const W = n => 2 * Math.PI * n / T.end; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * W(9) + f) + 0.4 * Math.sin(t * W(17) + 1.7 * f + 1);      // −1 a 1
  return S;
}
