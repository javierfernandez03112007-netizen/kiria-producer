// EL TIEMPO de «¡No te bajes, bombero!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.aterriza, S.baja(q), S.num(i, t), S.app(t), S.lona(t)…
import { NOVATO, COMPAS, sPeldano, enEscala } from './sitios.js';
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
  T.end = Math.floor((L[L.length - 1].end + (Q.cola ?? 1.2)) * 60) / 60; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());

export function makeEstado(T) {
  // mn y mxx: los topes para que cada gesto quepa aunque la voz corra (con los tiempos provisionales casi ninguno actúa). Los mide comprueba_voz.mjs
  const mn = Math.min, mxx = Math.max, ADIOS = mxx(T.ni - 0.06, T.salvarla + 0.47), RP = mn(0.74, (ADIOS - 0.44) / 4), ATERRIZA = T.planta + 0.02, AP3 = mxx(T.ano2027 + 0.26, mn(T.ano2027 + 0.44, ATERRIZA - 1.70)), AP1 = mxx(AP3 + 0.64, mn(T.empezar + 0.20, ATERRIZA - 1.02));
  const SACUDE = mxx(ATERRIZA + 0.36, mn(T.planta + 0.52, T.sus - 0.37)), SENALA = mxx(T.sus - 0.05, SACUDE + 0.32), EN1 = mxx(T.horas - 0.10, SENALA + 0.74), EN2 = mxx(T.test - 0.10, EN1 + 0.38), EN3 = mxx(T.simulacros - 0.08, EN2 + 0.38);
  const CH1 = mxx(T.pero + 0.05, EN3 + 0.60), CH2 = mxx(T.esos - 0.10, CH1 + 0.28), CH3 = mxx(T.tres - 0.12, CH2 + 0.26), SUBI = mxx(T.ya - 0.06, CH3 + 0.26), CASCO = mxx(T.subidos + 0.16, SUBI + 0.45), TU = mxx(T.tu6 - 0.08, CASCO + 0.54);
  const DUELO = mxx(T.uno1 - 0.20, mn(T.uno1 - 0.04, T.contra2 - 1.12)), SOLO = mn(T.entrenas - 0.02, DUELO - 0.74), BATALLA = mxx(DUELO + 0.98, T.contra2 - 0.34, mn(T.contra2 - 0.14, T.ahi - 1.06)), LLEGAN = mxx(T.cinco + 0.10, DUELO + 1.68);
  const TOQUE = mxx(T.donde - 0.06, BATALLA + 1.44, LLEGAN + 0.76), PREG = mxx(BATALLA + 0.94, LLEGAN + 0.26, mn(T.ahi - 0.12, TOQUE - 0.55)), MAL = TOQUE + 0.16, BUENA = MAL + 0.22, SUBE = mxx(BUENA + 0.32, mn(T.ese - 0.10, T.falta8 - 1.44));
  const AGARRA = mxx(T.falta8 + 0.39, SUBE + 1.74), PANCA = mxx(T.falta8 + 0.94, AGARRA + 0.55), MIRAN = mxx(AGARRA + 0.55, mn(T.que9 + 0.38, T.repites - 0.36)), BO0 = mxx(T.repites - 0.04, MIRAN + 0.32), BO1 = mxx(T.cada9 + 0.10, BO0 + 0.44), FIN9 = mxx(T.marca - 0.50, mn(T.marca - 0.22, mxx(T.enero + 0.78, BO1 + 0.72)));
  const LEMA = mxx(T.que10 - 0.34, T.marca + 0.46), LIN1 = mxx(T.que10 - 0.10, LEMA + 0.18), LIN2 = mxx(T.que10 + 0.40, LIN1 + 0.44), MES = mn(T.mes - 0.06, mxx(T.precio + 0.26, T.por10 + 0.44));
  const TB = {
    // 1 · EL FOTOGRAMA 0: él ya está BAJANDO (una bota en el aire, hacia abajo), tan contento, y ella estira el brazo desde la ventana: le falta un piso. Baja cuatro peldaños mientras se lo gritan
    resbala: T.end - 0.28,                                            // (final del vídeo) la bota se le va al peldaño de abajo: enlaza con el fotograma 0
    pasos: [-0.28, -0.28 + RP, -0.28 + 2 * RP, -0.28 + 3 * RP, -0.28 + 4 * RP], dura: 0.50,      // cuándo empieza cada paso y lo que dura: en el fotograma 0 va por la mitad del primero; baja sin parar hasta el adiós
    hueco: T.falta1 - 0.05,                                           // «LE FALTA 1 PISO» (que está desde el fotograma 0) da un golpe
    // 2 · NI CASO: le dice adiós y sigue; el dron se deja caer por la fachada y le adelanta: 3, 2, 1… se apagan
    adios: ADIOS, sigue: mxx(T.llega - 0.10, ADIOS + 0.50), ritmo: 0.42, ano: T.ano2027 - 0.04, confeti: T.ano2027 + 0.02, apaga: [0, AP1, (AP1 + AP3) / 2, AP3],      // apaga[i]: cuándo se apaga el número de la planta i (3, 2, 1: cuenta atrás, a golpes iguales)
    // 3 · ¡PLANTA CERO!: caen las dos botas sobre el 0
    cruza: mn(T.empezar, AP1 - 0.10), aterriza: ATERRIZA, planta0: mxx(ATERRIZA + 0.06, mn(T.cero3 - 0.04, T.sus - 0.61)), sacude: SACUDE,
    // 4 · SUS OBJETIVOS: señala la torre, planta por planta, y se van encendiendo
    senala: SENALA, enciende: [0, EN1, EN2, EN3],
    // 5 · ¡AJÁ!: tres ✔ y, con cada uno, él mismo en dorado en la escala, a la altura de ese piso (S.fantasmas): ya los tenía subidos. Y se da en el casco
    check: [0, CH1, CH2, CH3], fantasma: CH3 - 0.04, subidos: SUBI, casco: CASCO,
    // 6 · TÚ TAMPOCO: nos señala; sale del 0 y va a por el móvil, que se enciende
    tu: TU, sale0: mxx(T.empiezas - 0.10, TU + 0.38), mejor: T.toca + 0.10, enciendeMovil: T.mejor - 0.30, llegaNov: T.en7 + 0.10,
    // 7 · LOS TRES MODOS: cada pantalla entra deslizándose DENTRO del móvil y, detrás, hay uno, dos y seis jugando
    solo: SOLO, rotSolo: SOLO + 0.15, duelo: DUELO, rotDuelo: DUELO + 0.15, llegaRival: T.contra1 + 0.30, batalla: BATALLA, rotBatalla: BATALLA + 0.15, cinco: T.cinco - 0.05, llegaCompas: LLEGAN,
    // 8 · AHÍ VES DÓNDE FALLAS: ✗ y la buena en verde (antes de que se diga «fallas»); el 4 de la fachada, en rojo mientras se dice «el piso que te falta»… y él llega, y ella le agarra: el 4, en verde
    preg: PREG, toque: TOQUE, mal: MAL, buena: BUENA, rojo4: mxx(MAL + 0.20, T.fallas + 0.10), sube: SUBE, agarra: AGARRA, verde4: AGARRA + 0.10, pancarta: PANCA,
    // 9 · la pregunta: los dos nos miran
    miran: MIRAN, bocas: [BO0, BO1], comenta: mxx(BO1 + 0.06, T.comenta - 0.72, mn(T.comenta - 0.03, T.marca - 1.40)), fin9: FIN9, enero: mxx(T.cada9 + 0.12, mn(T.enero, FIN9 - 0.77)),
    // 10 · LA LONA: BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € · AL MES. De «cambio» en adelante el dron solo ve la lona: todo vuelve a su sitio del principio
    cae10: T.marca - 0.55, marca: T.marca + 0.10, cambio: T.marca + 1.10, lema: LEMA, linea1: LIN1, linea2: LIN2, suelta: mxx(T.por10 - 0.70, LIN2 + 0.31), topes: [T.marca + 0.15, LIN1, LIN2], precio: T.por10 - 0.06, mes: MES,      // EL DE LA CUERDA (colgado.js): un compañero cuelga debajo del rollo, enganchado al móvil. topes: por si acaso; los toques de verdad del rollo en su casco los calcula colgado.js (toques) y de ahí los lee el sonido; suelta: levanta la vista y se deja caer, justo antes del precio
    // 11 · y vuelta a la ventana
    casa: mxx(T.mandaselo + 0.42, mn(MES + 2.35, T.end - 2.60), mn(T.por10 + 2.60, T.end - 2.42)),
  };
  const S = { T, TB };
  // EL CUENTO del principio: segundos seguidos a través del bucle (… −1,5 en la escala, quieto, mirando abajo con cara de pillo … 0 primer fotograma …), o null cuando ya no toca (de «aterriza» a «cambio»)
  S.cuento = t => (t < TB.aterriza ? t : t > TB.cambio ? t - T.end : null);
  // ---------------------------------------------------------------- ÉL EN LA ESCALA. S.baja(q) → peldaños que ha bajado desde el principio (continuo; q, segundos del cuento). Cada paso es UN peldaño de cuerpo; cada bota baja DOS (se cruzan)
  const PAS = [...TB.pasos]; for (let i = 0; i < 14; i++) PAS.push(TB.sigue + i * TB.ritmo);
  S.pasos = PAS.map((t0, i) => ({ t0, d: i < TB.pasos.length ? TB.dura : TB.ritmo * 0.92, bota: i % 2 ? 'R' : 'L' }));      // el paso i: la bota que baja (la L, la del lado del dron, la primera: es la que está en el aire en el fotograma 0)
  S.baja = q => S.pasos.reduce((a, p) => a + sm(p.t0, p.t0 + p.d, q), 0);
  // dónde está más o menos (para la cámara, los rótulos y las pruebas; novato.js afina): { donde: 'escala' | 'suelo' | 'ventana', p: [x, y, z] de las botas, yaw }
  S.dondeNovato = t => {
    const q = S.cuento(t), N = NOVATO; if (q !== null) return { donde: 'escala', p: enEscala(sPeldano(N.peldano - 0.5 + S.baja(q)), 0, 0.02), yaw: -73 };
    if (t > TB.sube - 0.02) return { donde: 'ventana', p: enEscala(sPeldano(N.arriba + 1.6 * (1 - sm(TB.sube, TB.agarra, t))), 0, 0.02), yaw: -73 };
    const k = sm(TB.sale0, TB.llegaNov, t), y = 1.5 * (1 - Math.min(1, Math.max(0, (t - TB.aterriza + 0.3) / 0.3)) ** 2); return { donde: 'suelo', p: [mx(N.cero.x, N.caja.x, k), Math.max(0, y), mx(N.cero.z, N.caja.z, k)], yaw: mx(N.cero.yaw, N.caja.yaw, k) };
  };
  // SUS FANTASMAS: él mismo, en dorado, en la escala, a la altura de la ventana de los pisos 1, 2 y 3: cada uno sale con su ✔. S.fantasmas(i, t) → opacidad; S.oro(t) → pisos de escala encendidos en dorado (0 … 3), que suben con ellos. Se van cuando el dron ya está con él
  const seVan = t => 1 - sm(TB.tu + 0.10, TB.tu + 0.40, t); S.fantasmas = (i, t) => sm(TB.check[i] - 0.04, TB.check[i] + 0.12, t) * seVan(t); S.fantasma = t => S.fantasmas(3, t);
  S.oro = t => kf(t, [[TB.check[1] - 0.26, 0], [TB.check[1], 1], [TB.check[2] - 0.22, 1.02], [TB.check[2], 2], [TB.check[3] - 0.20, 2.02], [TB.check[3], 3]]);
  // ---------------------------------------------------------------- LOS CINCO: dónde está cada uno → { a, b, k }: de a a b (sitios de SIT.COMPAS[i]), k 0–1 andando. Del «lejos» al «patio» pasan sin que se vea (entre «cruza» y «aterriza»: el dron va cayendo pegado a la fachada)
  S.dondeCompa = (i, t) => {
    const c = COMPAS[i], m = (a, b, k) => ({ a, b, k }); if (t > TB.cambio || t < TB.cruza) return m(c.lejos, c.lejos, 0); const s = i ? TB.batalla - 0.45 + 0.09 * i : TB.duelo - 0.70, f = i ? TB.llegaCompas - 0.30 + 0.09 * i : TB.llegaRival;
    return t < s ? m(c.patio, c.patio, 0) : m(c.patio, c.juego, sm(s, f, t));
  };
  // ---------------------------------------------------------------- LOS NÚMEROS de la fachada. S.num(i, t) → { on: 0 apagado … 1 encendido, color: 'oro' | 'rojo' | 'verde', check: 0 … 1 (el ✔), pulso: 0 … 1 (recién encendido) }
  S.num = (i, t) => {
    const p = (a, d = 0.35) => (t < a ? 0 : Math.exp(-(t - a) / d)); if (t > TB.cambio) return { on: i && i < 4 ? 1 : 0, color: 'oro', check: 0, pulso: 0 };
    if (i === 4) { const r = sm(TB.rojo4, TB.rojo4 + 0.06, t), v = sm(TB.verde4, TB.verde4 + 0.06, t); return { on: Math.max(r, v), color: v > 0.5 ? 'verde' : 'rojo', check: sm(TB.verde4 + 0.10, TB.verde4 + 0.28, t), pulso: Math.max(p(TB.rojo4), p(TB.verde4)) * (t > TB.rojo4 ? 1 : 0) }; }
    if (!i || i > 4) return { on: 0, color: 'oro', check: 0, pulso: 0 };
    const off = 1 - sm(TB.apaga[i], TB.apaga[i] + 0.07, t), on = sm(TB.enciende[i], TB.enciende[i] + 0.07, t); return { on: Math.max(off, on), color: 'oro', check: sm(TB.check[i], TB.check[i] + 0.18, t), pulso: t > TB.check[i] ? p(TB.check[i]) : p(TB.enciende[i]) };
  };
  // ---------------------------------------------------------------- EL MÓVIL del arcón. S.app(t) → { a: pantalla de la que se viene, b: la que está o entra, k: 0–1 del deslizamiento, t0: cuándo entró b }
  S.pantallas = [['negro', -1e3], ['inicio', TB.enciendeMovil], ['solo', TB.solo], ['duelo', TB.duelo], ['batalla', TB.batalla], ['preg2', TB.preg]];
  S.app = t => { let i = 0; while (i < S.pantallas.length - 1 && t >= S.pantallas[i + 1][1]) i++; const [b, t0] = S.pantallas[i], a = i ? S.pantallas[i - 1][0] : b; return { a, b, k: i ? e3(pr(t, t0, 0.30)) : 1, t0 }; };
  S.toques = [[TB.toque, 'C']];                                                                   // toca la C, sin pensar; la buena es la B
  S.jugadores = t => { let n = t >= TB.duelo + 0.15 ? 2 : 1; for (let i = 0; i < 4; i++) if (t >= TB.batalla + 0.20 + i * 0.13) n++; return n; };      // cuántos hay ya en la partida: 1, 2 … 6
  // ---------------------------------------------------------------- LA PANCARTA del 2027 (0 enrollada en el alféizar … 1 colgando) y LA LONA de la oferta (0 enrollada arriba … 1 desenrollada). Las dos se recogen al final
  S.pancarta = t => (t < TB.pancarta || t > TB.cambio ? 0 : cl(pr(t, TB.pancarta, 0.42) ** 2));
  S.lona = t => (t < TB.cae10 ? 0 : t > TB.casa + 0.62 ? 0 : kf(t, [[TB.cae10, 0], [TB.marca + 0.05, 0.296], [TB.lema, 0.30], [TB.linea1, 0.408], [TB.linea2 - 0.30, 0.412], [TB.linea2, 0.560], [TB.precio, 0.57], [TB.precio + 0.42, 1], [TB.casa + 0.02, 1], [TB.casa + 0.60, 0]]));
  // ---------------------------------------------------------------- lo que se mueve solo (banderas, hojas, humo): n vaivenes ENTEROS en todo el vídeo, y el final enlaza con el principio
  const W = n => 2 * Math.PI * n / T.end; S.W = W; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * W(9) + f) + 0.4 * Math.sin(t * W(17) + 1.7 * f + 1);      // −1 a 1
  return S;
}
