// EL TIEMPO de «¡Ha rescatado un colchón!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.abre, S.colchon(t), S.gafas(t), S.app(t), S.lona(t)…
import { NOVATO, senda } from './sitios.js';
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
  const ABRE = Math.max(T.ha + 0.42, T.colchon - 0.56), SOLO = Math.min(T.bomb7 + 0.30, T.practicas - 0.10), DUELO = T.retas - 0.04, BATALLA = T.compites - 0.14, MES = Math.min(T.mes - 0.06, T.precio + 0.54), TIRA = Math.min(Math.max(T.el3, ABRE + 0.97), T.el3 + 0.12);
  const TB = {
    // 1 · LA PORTADA: acaba de cruzar la meta con «la víctima» en brazos (el colchón enrollado) y el puño arriba. La de verdad sigue sentada dentro, a la vista por la puerta; la veterana la señala
    corre: T.end - 2.80, sale2: T.end - 0.95,                      // (final del vídeo) coge el rollo en la esquina y echa a correr · cruza la puerta
    primero: T.primero - 0.02, dentro: T.dentro - 0.05,             // salta la chapa «1.º» junto a su puño · la cápsula del maniquí (que está desde el fotograma 0) da un golpe
    // 2 · LO DESCUBRE: baja la vista, coge el rollo por el canto y se le desenrolla en las manos
    mira: T.ha - 0.28, coge: T.ha - 0.02, abre: ABRE, abierto: ABRE + 0.42,                       // «colchón»: al decirlo ya cuelga entero de sus manos, y aún queda más de medio segundo de «ay»
    // 3 · DESDE ARRIBA: la senda y la esquina de siempre; hoy, al lado de la puerta. Él, mientras, tira el colchón a un lado, se baja las gafas cegadas y va a la puerta
    tira: TIRA, cae: TIRA + 0.50, gafas: Math.max(T.maniqui + 0.32, TIRA + 0.46), aqui: T.siempre - 0.04, esquina: T.esquina - 0.04, hoy: T.hoy - 0.05, hoyno: T.hoyno - 0.04,
    // 4 · Y ENTRA OTRA VEZ, a ciegas, por donde siempre: pasa al lado del maniquí sin enterarse
    entra: T.hoy - 0.62, plato: T.se4 - 0.05,                       // empieza a andar por la senda (senda(u)): cuando sale «HOY, AQUÍ», su sombra ya no cae encima del maniquí · la placa «SE SABÍA EL SITIO»
    // 5 · LA RUTINA: el mismo camino, a la misma esquina: tres cápsulas en la senda y, al final, nada
    test: T.test - 0.10, temas: T.temas - 0.10, rutina: T.rutina - 0.10, llega: T.rutina - 0.10, palpa: T.rutina + 0.10, encoge: T.y5 + 0.06, falsa: T.preparado - 0.02,      // llega y palpa con «rutina»; con «¿y…» ya se encoge de hombros, y así se queda hasta «no»; el rótulo sale después, cuando el gesto ya se ha visto
    // 6 · PONTE A PRUEBA: el dron sale por delante de él, volando hacia atrás, y baja detrás del arcón: el móvil, que se enciende
    levanta: T.no6 - 0.32, enciende: T.ponte - 0.06, ponte: T.ponte - 0.02, llegaNov: T.practicas - 0.10,      // con «practicas» ya está SOLO, con la bota en su caja y el móvil en la mano
    // 7 · LOS TRES MODOS: cada pantalla entra deslizándose DENTRO del móvil y, detrás, hay uno, dos y seis jugando
    solo: SOLO, rotSolo: SOLO + 0.15, duelo: DUELO, rotDuelo: DUELO + 0.15, llegaVet: T.otro + 0.30, batalla: BATALLA, rotBatalla: BATALLA + 0.15, cinco: T.cinco - 0.05, llegaCompas: T.cinco + 0.10,      // (cada rótulo gira a mitad del deslizamiento de SU pantalla)
    // 8 · acierta · y falla: toca donde estaba SIEMPRE
    preg1: T.ahi - 0.10, toque1: T.dominas - 0.28, bien: T.dominas - 0.12, preg2: T.y8 - 0.14, siempre2: T.donde - 0.02, toque2: T.solo8 - 0.12, mal: T.solo8 + 0.06, sitio: T.sabias - 0.06,      // toca la C sin leer; ✗; y en seguida, la B en verde: el remate se queda ENTERO un segundo
    // 9 · la pregunta: los seis nos señalan
    senalan: Math.max(T.sitio8 + 0.30, Math.min(T.aquien - 0.06, T.marca - 1.55)), letras: T.aquien - 0.04, comenta: Math.min(T.comenta - 0.03, T.marca - 1.18),
    // 10 · LA LONA cae por la torre: BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € · AL MES. Mientras el dron solo ve la lona (de «cambio» en adelante), abajo todo vuelve a su sitio del principio
    cae10: T.marca - 0.42, marca: T.marca + 0.10, cambio: T.marca + 1.10, lema: T.que10 - 0.04, linea1: T.que10 + 0.26, linea2: Math.min(T.adiccion - 0.08, T.por10 - 0.34), precio: T.por10 - 0.06, mes: MES,      // lema → linea1: baja LA APP PARA OPOSITAR · linea2: ya ha bajado A BOMBERO
    // 11 · y a casa
    casa: Math.max(T.mandaselo + 0.42, Math.min(MES + 1.75, T.mandaselo + 0.80, Math.max(MES + 1.50, T.end - 2.90))),      // la oferta, entera y quieta, casi dos segundos aunque la voz vaya deprisa
  };
  const S = { T, TB };
  // EL CUENTO del principio: segundos seguidos a través del bucle (… −2,8 coge el rollo en la esquina … 0 primer fotograma …), o null cuando ya no toca (de «levanta» a «cambio»: el móvil y los seis)
  S.cuento = t => (t < TB.levanta ? t : t > TB.cambio ? t - T.end : null);
  // ---------------------------------------------------------------- ÉL
  S.andaSenda = t => pr(t, TB.entra, TB.llega - TB.entra);                                      // 0–1 de la senda (de la puerta a la esquina): a ciegas, seguido
  S.gafas = t => (t > TB.cambio ? 0 : sm(TB.gafas, TB.gafas + 0.42, t) * (1 - sm(TB.levanta + 0.18, TB.levanta + 0.46, t)));      // las gafas cegadas: 0 subidas al casco … 1 puestas
  // dónde está más o menos (para la cámara, los rótulos y las pruebas; novato.js afina los pasos): { x, z, yaw }
  S.dondeNovato = t => {
    const N = NOVATO, a = (p, q, k) => ({ x: mx(p.x, q.x, k), z: mx(p.z, q.z, k), yaw: mx(p.yaw, q.yaw, k) }), sale = (k, fin, giro) => { const c = 0.76, q = senda(1 - k / c); return k < c ? { x: q.x, z: q.z, yaw: mx(212, 0, sm(0, giro, k)) + (k > giro ? senda(1 - k / c).yaw - 180 : 0) * sm(giro, giro * 1.6, k) } : a({ x: 0.42, z: 0.95, yaw: 4 }, fin, (k - c) / (1 - c)); };
    if (t > TB.cambio) { const k = pr(t, TB.corre, T.end - 0.04 - TB.corre); return sale(1 - Math.pow(1 - k, 1.25), N.meta, 0.12); }
    if (t < TB.cae + 0.25) return N.meta;
    if (t < TB.entra) return a(N.meta, N.vuelve, sm(TB.cae + 0.25, TB.entra, t));
    if (t < TB.levanta) { const q = senda(S.andaSenda(t)); return t < TB.llega ? q : N.esquina; }
    if (t < TB.llegaNov) return sale(sm(-0.08, 1, pr(t, TB.levanta + 0.10, TB.llegaNov - TB.levanta - 0.10)), N.caja, 0.10);
    return N.caja;
  };
  // ---------------------------------------------------------------- EL MANIQUÍ de siempre: un fantasma dorado, sentado en la esquina, mientras se cuenta: 0 … 1. Se borra con «Hoy, no»
  S.fantasma = t => sm(TB.aqui - 0.10, TB.aqui + 0.16, t) * (1 - sm(TB.hoyno - 0.06, TB.hoyno + 0.16, t));
  S.linea = t => ({ k: sm(TB.tira + 0.30, TB.esquina + 0.05, t), a: sm(TB.tira + 0.30, TB.tira + 0.50, t) * (1 - sm(TB.encoge - 0.10, TB.encoge + 0.20, t)) });      // la línea dorada de la senda, pintada en el suelo: cuánto se ha dibujado (de la puerta a la esquina) y cuánto se ve
  // ---------------------------------------------------------------- EL COLCHÓN. S.colchon(t) → { fase: 'esquina' | 'brazos' | 'cuelga' | 'vuela' | 'suelo', k: 0–1 de esa fase, u: 0 enrollado … 1 desenrollado }
  S.colchon = t => {
    const q = S.cuento(t); if (q === null) return { fase: 'suelo', k: 1, u: 1 };
    if (q < TB.corre - T.end) return { fase: 'esquina', k: 0, u: 0 };                                // (antes de salir) el rollo, de pie en la esquina, donde siempre estaba el maniquí
    if (q < TB.coge) return { fase: 'brazos', k: 0, u: 0 };
    if (t < TB.tira) return { fase: 'cuelga', k: sm(TB.coge, TB.abre, t), u: pr(t, TB.abre, TB.abierto - TB.abre) };
    if (t < TB.cae) return { fase: 'vuela', k: pr(t, TB.tira, TB.cae - TB.tira), u: 1 };
    return { fase: 'suelo', k: pr(t, TB.cae, 0.35), u: 1 };
  };
  // ---------------------------------------------------------------- EL MÓVIL del arcón. S.app(t) → { a: pantalla de la que se viene, b: la que está o entra, k: 0–1 del deslizamiento, t0: cuándo entró b }
  S.pantallas = [['negro', -1e3], ['inicio', TB.enciende], ['solo', TB.solo], ['duelo', TB.duelo], ['batalla', TB.batalla], ['preg1', TB.preg1], ['preg2', TB.preg2]];
  S.app = t => { let i = 0; while (i < S.pantallas.length - 1 && t >= S.pantallas[i + 1][1]) i++; const [b, t0] = S.pantallas[i], a = i ? S.pantallas[i - 1][0] : b; return { a, b, k: i ? e3(pr(t, t0, 0.30)) : 1, t0 }; };
  S.toques = [[TB.toque1, 'C'], [TB.toque2, 'C']];                                               // dónde y cuándo toca en las dos preguntas. En la práctica a solas y en la 1 la buena es la C (SIEMPRE la C). En la 2 vuelve a tocar la C, sin leer; hoy la buena es la B
  S.jugadores = t => { let n = t >= TB.duelo + 0.15 ? 2 : 1; for (let i = 0; i < 4; i++) if (t >= TB.batalla + 0.20 + i * 0.13) n++; return n; };      // cuántos hay ya en la partida: 1, 2 … 6
  // ---------------------------------------------------------------- LA LONA de la torre: 0 enrollada arriba … 1 desenrollada del todo (un tirón por renglón: BOMBERADOS, al decirlo; LA APP PARA OPOSITAR, con «estudiar»; A BOMBERO, con «adicción»; el precio, al decirlo). Al final se recoge sin que se vea
  S.lona = t => (t < TB.cae10 ? 0 : t > T.end - 0.55 ? 0 : kf(t, [[TB.cae10, 0], [TB.marca + 0.05, 0.296], [TB.lema, 0.30], [TB.linea1, 0.408], [TB.linea2 - 0.40, 0.412], [TB.linea2, 0.560], [TB.precio, 0.57], [TB.precio + 0.42, 1]]));
  // ---------------------------------------------------------------- lo que se mueve solo (banderas, hojas, ropa): n vaivenes ENTEROS en todo el vídeo, y el final enlaza con el principio
  const W = n => 2 * Math.PI * n / T.end; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * W(9) + f) + 0.4 * Math.sin(t * W(17) + 1.7 * f + 1);      // −1 a 1
  return S;
}
