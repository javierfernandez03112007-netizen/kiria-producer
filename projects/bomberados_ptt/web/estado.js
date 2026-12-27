// EL TIEMPO de «Le cortan el agua»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas;
// sfx_track.py repite los mismos instantes. TODO es función pura de t. Nunca se escriben segundos a mano.
//   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.corta, S.chorro(t), S.fuego(t), S.dedo(t), S.cesta(t)…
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
    corta: T.cortan + 0.10, seca: T.cortan + 1.15,                 // 1 · el chorro empieza a morir · solo gotea
    grita: T.no - 0.05,                                            //     el grito del primer «no»
    atras: T.preguntan + 0.24,                                     // 2 · «CINCO SEGUNDOS ANTES»: el dron ya está debajo de la cesta y no se ve el cañón; vuelve a haber agua
    pregunta: T.corto - 0.05,                                      //     sale el bocadillo del de la bomba
    sale: T.ahora - 0.06, parte: T.no2 - 0.02,                     //     ¡AHORA NO! sale de la emisora · el NO se desprende
    golpe: T.abajo + 0.18, llega: T.ahora2 - 0.06,                 //     el NO rompe en el asfalto · «¡AHORA!» entra en la emisora de abajo
    baja: T.ahora2 + 0.10,                                         //     el de la bomba baja la palanca (y arriba, sin verse, el chorro muere otra vez)
    boton: T.este - 0.04, ptt: T.ptt - 0.04,                       // 3 · el botón se enciende · sale la placa
    pulsa1: T.pulsador - 0.06,                                     // 4 · el pulgar lo hunde: piloto rojo
    ondas: T.sirve + 0.05, suelta: T.sin - 0.04, tira: T.sin + 0.22,   // 5 · las ondas van y vienen · levanta el pulgar · las ondas se caen
    pulsa2: T.mantenlo + 0.02, sale2: T.ahora3 - 0.06,             // 6 · pulsa y no suelta · sale la orden entera
    llega2: T.no6 + 0.18, abre: T.no6 + 0.24, vuelve: Math.max(T.vuelve + 0.06, Math.min(T.no6 + 0.70, T.agua3 - 0.30)),   // la oye entera · sube la palanca · revienta el chorro
    alza: T.semiduplex, repite: T.repetidor + 0.10,                // 7 · la voz vuela al cerro · el repetidor la reparte
    tono: T.pulsas - 0.05, llave: T.subtonos + 0.05, gira: T.llave - 0.02, abierto: T.abre - 0.12,   // 8 · la onda fina · toma forma de llave · gira · se abre
    duda1: T.pulso - 0.04, duda2: T.solto - 0.04,                  // 9
    lona: T.elite - 0.12, precio: T.precio - 0.03,                 // 10
    casa: T.mandaselo + 0.30,                                             // 11 · el dron vuelve a casa
  };
  const S = { T, TB }, W = n => 2 * Math.PI * n / T.end;           // n vaivenes enteros en todo el vídeo: el final enlaza con el principio
  // el reloj de lo que se mueve solo (llamas, humo, banderas, gente): salta hacia atrás cuando solo se ve la torre del repetidor, y así el último fotograma es el primero
  S.salto = TB.gira; S.reloj = t => (t > S.salto ? t - T.end : t);
  // el agua: S.chorro, lo que sale por el cañón (0–1). Muere en ≈ 1 s (el tubo se vacía: la parábola se acorta y cae). La frase 2 cuenta lo que pasó «cinco segundos antes»: hay agua otra vez
  // (TB.atras, con el cañón fuera de cuadro) hasta que baja la palanca. Y con la orden entera vuelve de golpe (TB.vuelve). S.muere(t): 0–1, cuánto lleva muriéndose (para la forma del chorro)
  S.muere = t => (t < TB.atras ? pr(t, TB.corta, TB.seca - TB.corta) : t < TB.vuelve ? pr(t, TB.baja + 0.15, 0.9) : 0);
  S.chorro = t => (t < TB.vuelve ? 1 - sm(0, 1, S.muere(t)) : bk(pr(t, TB.vuelve, 0.55), 1.1));
  S.boton = t => sm(TB.boton - 0.06, TB.boton + 0.12, t) * (1 - sm(T.ahora3 - 0.1, T.ahora3 + 0.4, t));                                  // el PTT se enciende en naranja cuando la voz dice «este botón», y así sigue mientras se le ve de cerca
  S.palanca = t => (t < TB.llega ? 0 : t < TB.abre ? sm(TB.baja, TB.baja + 0.35, t) : 1 - sm(TB.abre, TB.abre + 0.3, t));      // 0 abierta · 1 cerrada
  S.sube = t => pr(t, TB.abre + 0.12, Math.max(0.15, TB.vuelve - TB.abre - 0.12));                                              // la ola de presión: 0 en la bomba, 1 en el cañón
  // el fuego: con agua, a raya (0,72); sin agua sale a por la cesta (1,15); cuando el agua vuelve, cae; y al final se reaviva: el último fotograma es el primero
  S.fuego = t => kf(t, [[TB.corta + 0.35, 0.72], [T.justo, 1.05], [T.no, 1.15], [T.preguntan, 1.1], [T.corto, 0.75], [TB.baja, 0.75], [T.perdio, 1.05], [TB.vuelve + 0.15, 1.12], [TB.vuelve + 1.5, 0.45], [T.repetidor, 0.22], [T.precio, 0.2], [T.contigo - 0.1, 0.72]]);
  S.vapor = t => Math.max(0.55 * S.chorro(t) * (t < TB.vuelve ? 1 : 0), sm(TB.vuelve + 0.42, TB.vuelve + 0.85, t) * (1 - 0.75 * sm(T.semiduplex, T.repetidor + 1, t)));
  // el pulgar en el PTT (0 fuera · 1 hundido) y el piloto rojo. En la frase 1 y 2 habla; en 3 descansa encima; NADIE dice si soltó pronto: la mano se tapa o se ve lejos
  const dedo = [[TB.pulsa1 - 0.14, 0], [TB.pulsa1, 1], [TB.suelta - 0.02, 1], [TB.suelta + 0.14, 0], [TB.pulsa2 - 0.12, 0], [TB.pulsa2 + 0.02, 1], [TB.tono + 9, 1]];
  S.dedo = t => (t < T.el3 ? 1 : kf(t, dedo)); S.led = t => (S.dedo(t) > 0.8 ? 1 : 0);
  // la cesta: se mece; sin el retroceso del cañón se va 12 cm hacia la fachada y rebota; cuando vuelve el agua, el retroceso la empuja atrás. [dx, dy, dz] en metros y giro (rad)
  const rebote = (t, t0, a) => (t < t0 ? 0 : a * Math.exp(-1.5 * (t - t0)) * Math.sin(5.2 * (t - t0)));
  S.cesta = t => { const s = 1 - S.chorro(t); return { d: [0.03 * Math.sin(t * W(8)) , 0.022 * Math.sin(t * W(11) + 1) - rebote(t, TB.corta, 0.03) * sm(T.end - 1, T.end - 2, t), 0.045 * Math.sin(t * W(9) + 0.6) - 0.12 * cl(s) - rebote(t, TB.corta + 0.2, 0.07) + rebote(t, TB.vuelve, 0.13) * sm(T.end - 1, T.end - 2, t)], g: 0.006 * Math.sin(t * W(9) + 0.6) }; };
  S.lona = t => { const u = (t - TB.lona) / 0.68, x = t - TB.lona - 0.68; return (u <= 0 ? 0 : u < 1 ? 0.25 * u + 0.75 * u * u : 1 + 0.035 * Math.exp(-7 * x) * Math.sin(19 * x)) * (1 - sm(TB.casa, TB.casa + 0.55, t)); };   // la lona de la oferta: cae desenrollándose cada vez más deprisa, da el latigazo y se recoge mientras el dron vuelve
  return S;
}
