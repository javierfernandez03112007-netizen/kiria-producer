// EL TIEMPO de «Se sube a una banqueta»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.suelta, S.vet(t), S.victima(t), S.corriente(t), S.puertas(t)…
import { VET, NOV, COMPA, ELECTRICISTA, BANQUETA, SENTADO } from './sitios.js';
// la ruta del tercero, por metros: [x, z, yaw de la marcha] cuando ha hecho la fracción w (0–1) del camino
const RU = COMPA.ruta, CR = (i, u) => { const p = j => RU[Math.min(RU.length - 1, Math.max(0, j))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u)); };
const PASO = (() => { const q = []; let m = 0; for (let i = 0; i < (RU.length - 1) * 40; i++) { const p = CR(Math.floor(i / 40), (i % 40) / 40); if (i) m += Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]); q.push([...p, m]); } const f = RU[RU.length - 1]; m += Math.hypot(f[0] - q[q.length - 1][0], f[1] - q[q.length - 1][1]); q.push([...f, m]); return q; })();
export const LARGO_RUTA = PASO[PASO.length - 1][2];
export const enRuta = w => { const m = Math.min(1, Math.max(0, w)) * LARGO_RUTA; let i = 1; while (i < PASO.length - 1 && PASO[i][2] < m) i++; const a = PASO[i - 1], b = PASO[i], k = (m - a[2]) / Math.max(1e-6, b[2] - a[2]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI]; };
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

// ir de un sitio a otro: P = [[sale, llega, sitio], …] en orden; quieto entre medias. sale === llega: cambio de sitio FUERA DE CUADRO → { x, z, yaw, a, b, k (0–1 del tramo), i, f, anda (0–1: lo deprisa que va), n (qué tramo; 0 = aún no ha salido) }
const giro = (a, b, k) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return a + d * k; };
export const va = (t, s0, P) => { let a = s0, r = { a, b: a, k: 0, i: t, f: t, n: 0 }; P.forEach(([i, f, b], j) => { if (t < i) return; r = { a, b, k: f > i ? sm(i, f, t) : 1, i, f, n: j + 1 }; a = b; }); const { a: A, b: B, k } = r; return { ...r, x: mx(A.x, B.x, k), z: mx(A.z, B.z, k), yaw: giro(A.yaw ?? 0, B.yaw ?? 0, k), anda: r.f > r.i ? 4 * k * (1 - k) * (t < r.f ? 1 : 0) : 0 }; };

export function makeEstado(T) {
  // mn y mxx: los topes para que cada gesto quepa aunque la voz corra (con los tiempos provisionales casi ninguno actúa). Los mide comprueba_voz.mjs
  const mn = Math.min, mxx = Math.max;
  const PLANTA = mxx(T.sube1 + 0.42, T.banqueta1 + 0.02), SUBE = mn(T.sube1 - 0.12, PLANTA - 0.72);                                                               // 1
  const FRENA = mxx(PLANTA + 0.70, T.cortar + 0.02), VE = FRENA - 1.30, BUSCA1 = FRENA + 0.30, BUSCA2 = mxx(BUSCA1 + 0.42, T.el2 + 0.06), RINDE = mxx(BUSCA2 + 0.46, T.fusibles2 + 0.02);            // 2
  const TOCA = mxx(T.agarra + 0.10, T.si3 + 0.36), CE = TOCA - 1.42, NO = TOCA + 0.03, LIN0 = mxx(TOCA + 0.20, T.corriente3 - 0.10), LIN1 = mxx(LIN0 + 0.70, T.dos + 0.02), PALMAS = LIN1 + 0.16;      // 3
  const LN0 = T.la4 - 0.06, LN1 = mxx(LN0 + 0.30, T.banqueta4 + 0.24), PATAS = mxx(LN1 + 0.04, T.aislante4 - 0.02), MUERE = mxx(PATAS + 0.52, T.paso - 0.06);                                           // 4
  const BAJAP = [mn(T.banqueta4 + 0.30, T.paso - 0.82), T.paso + 0.10], GANCHO0 = mxx(T.pertiga + 0.10, BAJAP[1] + 0.40), GANCHO1 = mxx(GANCHO0 + 0.42, mn(T.pertiga + 0.72, T.y5 - 0.34)), TIRA = mxx(GANCHO1 + 0.18, T.y5 - 0.02), SUELTA = mxx(TIRA + 0.12, T.fuera - 0.03);      // 5
  const RECIBE = SUELTA + 0.42, CORTEE = mxx(SUELTA + 0.95, mn(SUELTA + 1.10, T.pinza + 0.20)), VP0 = SUELTA + 0.30, VP1 = VP0 + 0.88, CIERRA = mxx(VP1 + 0.10, T.amperimetrica + 0.18), AMP = CIERRA + 0.05, NIEGA = mxx(AMP + 0.62, T.aun + 0.02);      // 6
  const ABRE = mxx(NIEGA + 0.60, T.su7 - 0.14), VF0 = ABRE + 0.16, SALE2 = mxx(VF0 + 1.15, T.aislante7 + 0.02), SALE1 = mxx(SALE2 + 0.62, T.saca + 0.17), SALE0 = mxx(SALE1 + 0.62, mn(T.fusibles7 + 0.38, T.trampa - 0.34));      // 7
  const CORTA = mxx(T.cizalla + 0.34, SALE0 + 1.10), COL0 = mxx(CORTA + 0.10, T.aislante8 + 0.12), COL1 = mxx(COL0 + 1.30, T.voltios + 0.08), GIRA = mxx(COL1 + 0.05, T.el8 - 0.30), UNO = mxx(T.solo8 - 0.47, GIRA + 0.80), CAEUNO = UNO + 0.482;      // 0,482: lo que tarda de verdad en caer, dar un botecito y quedarse quieto (T_UNO de bloques.js)      // 8
  const VENT = mxx(CAEUNO + 0.90, T.y9 + 0.08), HELADA = mxx(VENT + 0.40, T.casa + 0.20), MIRA = mxx(HELADA + 0.22, T.que9 + 0.10), VUELVE = mxx(T.marca - 0.60, mn(T.comenta + 0.24, T.marca - 0.47)), GOLPE = T.marca - 0.03;      // 9 y 10 · el portazo, en la pausa de antes de «¡Bomberados!»: así pega más y la marca se oye limpia
  const LEMA = mxx(T.que10 - 0.05, GOLPE + 0.45), PRECIO = T.por10 - 0.02, MES = mn(T.mes - 0.06, PRECIO + 0.46), DENTRO = LEMA + 0.60, ADIOS = mxx(GOLPE + 1.47, mn(LEMA + 1.30, PRECIO - 1.30));      // adios: el joven, que se ha quedado junto al cartel, se va a por la banqueta; el dron entra a la oferta
  const SALEC = mxx(mn(mxx(T.mandaselo + 0.42, MES + 2.30), T.mandaselo + 0.86, T.end - 2.90), MES + 1.42), ABRE2 = mxx(T.mandaselo + 0.86, SALEC + 0.40), ABIERTA2 = ABRE2 + 0.55, PON = T.end - 0.86, PIE = T.end - 0.42, ENTRA1 = mn(SALEC + 0.16, PON - 1.82);      // 11
  const TB = {
    // 1 · EL FOTOGRAMA 0: el hombre, agarrotado, y la corriente por dentro; el joven, con un pie encima de la banqueta. Le grita, da dos tirones y no se suelta; «se sube»: se impulsa; «banqueta»: planta los dos pies
    tirones: [T.pegado + 0.40, mxx(T.pegado + 1.40, T.corriente1 + 0.72)], sube: SUBE, planta: PLANTA,
    // 2 · NO PUEDEN CORTAR: ella entra corriendo, frena delante del brazo, busca hueco por abajo y por arriba, y no lo hay
    vetEntra: VE, frena: FRENA, busca: [BUSCA1, BUSCA2], rinde: RINDE, tapa: mxx(FRENA + 0.40, T.el2 - 0.02, T.cortar + 0.80), rollo: [T.si3 + 0.10, mxx(T.agarra + 0.70, LN0 + 0.10)],      // tapa: se dibujan los tres fusibles a través de él · rollo: ella deja la alfombra enrollada en el suelo
    // 3 · SI LO AGARRA: el tercero llega y alarga la mano; el joven le sujeta y le grita; la discontinua: hombre → mano → cuerpo → suelo; retira la mano y enseña las palmas
    compaEntra: CE, toca: TOCA, sujeta: NO, linea: [LIN0, LIN1], palmas: PALMAS,
    // 4 · LA BANQUETA LE CORTA EL PASO: la discontinua del joven llega al tablero, tantea las patas y se apaga. Mientras (el dron está abajo, no se ve), él coge la pértiga con las dos manos
    lineaN: [LN0, LN1], patas: [0, 1, 2, 3].map(i => PATAS + i * mxx(0.10, (MUERE - PATAS - 0.10) / 4)), muere: MUERE, seVan: MUERE + 0.34, bajaPertiga: BAJAP,
    // 5 · GUANTES, PÉRTIGA… ¡Y FUERA!: el gancho entra, tira con todo el cuerpo sin bajarse, la mano se abre
    gancho: [GANCHO0, GANCHO1], tira: TIRA, suelta: SUELTA, recibe: RECIBE, cambioE: CORTEE,      // cambioE: el hombre y el tercero ya están fuera de cuadro: pasan a su sitio de la derecha (sentado, con la manta)
    // 6 · PINZA AMPERIMÉTRICA: de una patada desenrolla la alfombra hasta los pies del hombre, que está saliendo (tiende; ¡plaf!: alfombra; el resto se estira ya fuera de cuadro: tendida), la pisa, abraza el cable, la cifra sube y niega con la cabeza
    vaPinza: [VP0, VP1], tiende: [VP0 + 0.08, VP0 + 0.40], alfombra: VP0 + 0.40, tendida: CORTEE + 0.10, cierra: CIERRA, amp: AMP, niega: NIEGA,
    // 7 · LOS FUSIBLES: guarda la pinza, saca la maneta y tira de los tres (2, 1, 0); con cada uno se apaga una farola; con el último, el cable
    abre: ABRE, vaFusible: [VF0, SALE2 - 0.42], sale: [SALE0, SALE1, SALE2],                  // sale[i]: cuándo se separa de su base el fusible i
    // 8 · LA TRAMPA: el joven corta el cable; 25 bloques de 1.000 V; ella se vuelve con la maneta en alto y cae UNO
    vaCizalla: [mn(T.trampa - 0.10, CORTA - 1.35), CORTA - 0.36], corta: CORTA, columna: [COL0, COL1], gira: GIRA, extractor: mxx(GIRA + 0.40, T.extractor + 0.04), uno: UNO, caeUno: CAEUNO,
    // 9 · Y EN CASA: el dron se va a la ventana de al lado. En cuanto deja de ver la caseta (recoge), el suelo vuelve al principio
    ventana: VENT, helada: HELADA, mira: MIRA, recoge: VENT + 0.48, vuelve: VUELVE,
    // 10 · LA OFERTA: las dos hojas se cierran de un portazo y vuelve la luz; línea a línea. Con las puertas cerradas (dentro), el cuadro y el hombre vuelven a ser los del principio
    cierran: GOLPE - 0.62, golpe: GOLPE, marca: GOLPE + 0.04, lema: LEMA, adios: ADIOS, precio: PRECIO, mes: MES, dentro: DENTRO,
    // 11 · ¡MÁNDASELO!: el dron se aparta; el joven entra con la banqueta y nos señala; las puertas se abren de golpe; planta la banqueta y pone el pie: fotograma 0
    seVa: SALEC, entraN: [ENTRA1 - 0.66, ENTRA1], saluda: ENTRA1 - 0.06, abren: ABRE2, vuelveE: ABRE2 + 0.050, abiertas: ABIERTA2, vaBanqueta: [mn(ABRE2 + 0.36, PON - 1.62), PON - 0.10], pon: PON, pie: PIE,      // vuelveE: las hojas ya pasan de 32° y la izquierda tapa el sitio del hombre: ahí reaparece, agarrotado
  };
  const S = { T, TB };
  // EL CUENTO del principio, seguido a través del bucle: segundos desde el fotograma 0 (negativos en el final del vídeo), o null cuando ya no toca
  S.cuento = t => (t < TB.cambioE ? t : t >= TB.vuelveE ? t - T.end : null);
  // ---------------------------------------------------------------- LAS PUERTAS (1 de par en par … 0 cerradas), con el rebote del portazo y el de la apertura
  S.puertas = t => { if (t < TB.cierran) return 1; if (t <= TB.abren) { const k = pr(t, TB.cierran, TB.golpe - TB.cierran), u = t - TB.golpe; return u < 0 ? 1 - k * k * (1.6 - 0.6 * k) : 0.012 * Math.exp(-u * 16) * Math.abs(Math.sin(u * 26)); } const u = pr(t, TB.abren, TB.abiertas - TB.abren), v = t - TB.abiertas; return v < 0 ? 1 - Math.pow(1 - u, 2.2) : 1 - 0.02 * Math.exp(-v * 7) * Math.abs(Math.sin(v * 13)); };
  // la oferta, línea a línea: 0 apagada … 1 encendida … 1,5 destello corto
  const luz = (t, t0, pico = 0.5, d = 0.16) => { const u = t - t0; return u < 0 ? 0 : cl(u / 0.05) * (1 + pico * Math.exp(-u / d)); };
  S.luces = t => (t > TB.abren + 0.5 || t < TB.cierran ? { marca: 1, lema: 1, precio: 1, mes: 1 } : { marca: luz(t, TB.marca), lema: luz(t, TB.lema, 0.3), precio: Math.max(0.30 * luz(t, TB.marca + 0.10, 0.3), luz(t, TB.precio, 0.5, 0.22)), mes: Math.max(0.30 * luz(t, TB.marca + 0.16, 0.3), luz(t, TB.mes, 0.35)) });
  // ---------------------------------------------------------------- EL CUADRO: fusibles, farolas, cable
  const dentro = t => t < TB.cambioE || t > TB.dentro;                                            // el cuadro está como en el fotograma 0
  S.fuera = (i, t) => (t > TB.dentro ? 0 : cl((t - TB.sale[i]) / 0.05));                          // 1: el fusible i ya no está en su base
  S.saca = (i, t) => (t > TB.dentro ? 0 : 0.045 * sm(TB.sale[i] - 0.10, TB.sale[i], t) + 0.255 * eO(pr(t, TB.sale[i], 0.24)));      // metros que lleva recorridos hacia fuera (si no lo lleva la mano)
  S.farola = (i, t) => { if (t > TB.golpe) { const u = t - TB.golpe - 0.03 - 0.05 * i; return u < 0 ? 0 : u < 0.05 ? 0.7 : u < 0.09 ? 0.15 : 1; } const u = t - TB.sale[i] - 0.02; return u < 0 ? 1 : u < 0.04 ? 0.25 : u < 0.09 ? 0.75 : 0; };      // se apagan con un parpadeo y vuelven con el portazo
  S.corte = t => (t > TB.dentro ? 0 : sm(TB.corta, TB.corta + 0.05, t));                         // 1: el cable, partido
  S.vivo = t => (t > TB.dentro ? 1 : 1 - sm(TB.sale[0], TB.sale[0] + 0.05, t));                   // hay corriente en el cable
  S.amp = t => (t < TB.amp || t > TB.abre + 0.14 ? 0 : 18.6 * eO(pr(t, TB.amp, 0.55)) + (t > TB.amp + 0.6 ? 0.1 * Math.round(Math.sin(t * 5.3) * 1.2) : 0));      // lo que marca la pinza
  // ---------------------------------------------------------------- LA CORRIENTE: { cable, cuerpo (0–1: sólidas) · compa: { hasta, k } · joven: { hasta, patas: [k×4], tablero, k, muere } } (discontinuas) · chispa (0–1: el chispazo de soltarse)
  S.corriente = t => {
    const c = S.cuento(t), cuerpo = t >= TB.vuelveE ? 1 : 1 - sm(TB.suelta, TB.suelta + 0.06, t);      // la del tercero se apaga en cuanto retira la mano (palmas): si no, le sigue el brazo y hace una X
    return {
      cable: S.vivo(t), cuerpo, chispa: t < TB.suelta ? 0 : Math.exp(-(t - TB.suelta) / 0.10) * (t < TB.suelta + 0.5 ? 1 : 0),
      compa: { hasta: t < TB.linea[0] || c === null ? 0 : e3(pr(t, TB.linea[0], TB.linea[1] - TB.linea[0])) * 0.35 + pr(t, TB.linea[0], TB.linea[1] - TB.linea[0]) * 0.65, k: t < TB.linea[0] || t > TB.palmas + 0.15 ? 0 : 1 - sm(TB.palmas, TB.palmas + 0.15, t) },
      joven: { hasta: pr(t, TB.lineaN[0], TB.lineaN[1] - TB.lineaN[0]), tablero: t > TB.muere + 0.25 ? 0 : sm(TB.lineaN[1] - 0.03, TB.lineaN[1] + 0.10, t) * (1 - sm(TB.muere, TB.muere + 0.22, t)), patas: TB.patas.map(p => (t < p ? 0 : Math.exp(-Math.max(0, t - p - 0.10) / 0.12) * cl((t - p) / 0.04))), k: t < TB.lineaN[0] || t > TB.muere + 0.40 ? 0 : 1, muere: pr(t, TB.muere, 0.25) },
    };
  };
  // ---------------------------------------------------------------- EL ELECTRICISTA → lo que se le pasa a X.pon (sin la mirada ni la cara: eso lo pone victima.js)
  S.tiron = t => { const c = S.cuento(t); if (c === null) return 0; return TB.tirones.reduce((a, q) => mxx(a, sm(q, q + 0.16, c) * (1 - sm(q + 0.30, q + 0.62, c))), 0); };      // tira de la mano, y no se abre
  S.victima = t => {
    const E = ELECTRICISTA; if (t < TB.suelta || t >= TB.vuelveE) return { pose: 'agarrotado', k: 0, x: E.x, z: E.z, yaw: E.yaw, tira: mxx(S.tiron(t), t < TB.vuelveE ? sm(TB.tira, TB.suelta, t) : 0), tiembla: 1 };
    if (t < TB.cambioE) { const u = pr(t, TB.suelta, 0.62); return { pose: 'suelto', k: 1 - Math.pow(1 - u, 1.9), x: E.x, z: E.z, yaw: E.yaw, tira: 1 - sm(TB.suelta, TB.suelta + 0.12, t), tiembla: 1 - 0.7 * u }; }
    return { pose: 'sentado', k: sm(TB.ventana - 0.55, TB.ventana - 0.05, t), x: SENTADO.x, z: SENTADO.z, yaw: SENTADO.yaw, tiembla: 0.25 };      // k 1: el pulgar arriba, cuando el dron pasa por delante
  };
  // ---------------------------------------------------------------- DÓNDE ESTÁ CADA UNO (el sitio en el suelo; la actuación, en su módulo). modo: lo que hace
  const BQ = { x: BANQUETA.x, z: BANQUETA.z, yaw: -90 }, FU = VET.fusible;
  S.vet = t => {                                                                                  // LA VETERANA
    if (t < TB.vetEntra || t > TB.vuelve + 1.6) return { modo: 'fuera', visible: false, ...va(t, VET.entra, []) };
    const v = va(t, VET.entra, [[TB.vetEntra, TB.frena, VET.frena], [TB.vaPinza[0], TB.vaPinza[1], VET.pinza], [TB.vaFusible[0], TB.vaFusible[1], FU[2]], [TB.sale[2] + 0.22, TB.sale[1] - 0.20, FU[1]], [TB.sale[1] + 0.22, TB.sale[0] - 0.20, FU[0]], [TB.sale[0] + 0.62, mn(TB.sale[0] + 2.40, TB.gira - 0.36), VET.aparta], [TB.gira, TB.extractor, VET.extractor], [TB.recoge, TB.recoge, VET.puerta]]);
    return { ...v, visible: true, modo: t < TB.frena ? 'corre' : t < TB.vaPinza[0] ? 'busca' : t < TB.abre ? 'pinza' : t < TB.sale[0] + 0.34 ? 'fusibles' : t < TB.gira ? 'aparta' : t < TB.recoge ? 'extractor' : 'puerta' };
  };
  S.nov = t => {                                                                                  // EL JOVEN. alto: 0 en el suelo … 1 encima de la banqueta
    const c = S.cuento(t);
    if (t > TB.entraN[0]) { const v = va(t, NOV.entra, [[TB.entraN[0], TB.entraN[1], NOV.saluda], [TB.vaBanqueta[0], TB.vaBanqueta[1], { x: BANQUETA.x + 0.42, z: BANQUETA.z + 0.10, yaw: -90 }]]); return { ...v, visible: true, alto: 0, modo: t < TB.vaBanqueta[0] ? 'saluda' : t < TB.pon ? 'trae' : 'pie', c }; }
    if (t < TB.cambioE + 0.35) return { ...va(t, BQ, []), visible: true, alto: t < TB.sube ? 0 : sm(TB.sube, TB.planta, t), modo: t < TB.planta ? 'sube' : t < TB.toca - 0.25 ? 'mira' : t < TB.bajaPertiga[0] ? 'sujeta' : t < TB.tira ? 'pertiga' : 'tiron', c };
    if (t < TB.vaCizalla[0]) return { ...va(t, NOV.lado, []), visible: false, alto: 0, modo: 'fuera', c };
    if (t < TB.recoge) { const v = va(t, { x: -2.45, z: 1.75, yaw: 125 }, [[TB.vaCizalla[0], TB.vaCizalla[1], NOV.cizalla], [TB.corta + 0.22, TB.corta + 0.95, NOV.lado]]); return { ...v, visible: true, alto: 0, modo: t < TB.corta + 0.22 ? 'cizalla' : 'columna', c }; }
    return { ...va(t, NOV.puerta, [[TB.golpe + 0.20, TB.golpe + 0.94, NOV.cartel], [TB.adios, TB.adios + 1.0, { x: 3.28, z: 0.64, yaw: 90 }]]), visible: t < TB.adios + 1.15, alto: 0, modo: 'puerta', c };
  };
  S.compa = t => {                                                                                // EL TERCERO
    const C = COMPA.toca; if (t < TB.compaEntra || t >= TB.vuelveE) return { x: RU[0][0], z: RU[0][1], yaw: -100, k: 0, anda: 0, visible: false, modo: 'fuera' };
    if (t < TB.toca) { const u = pr(t, TB.compaEntra, TB.toca - TB.compaEntra), w = u * (1.45 - 0.45 * u * u), [x, z, y] = enRuta(w); return { x, z, yaw: giro(y, C.yaw, sm(0.80, 1, w)), k: u, w, metros: w * LARGO_RUTA, anda: 1 - sm(0.8, 1, u), visible: true, modo: 'corre' }; }      // corre por delante de la banqueta, se mete por el hueco y se vuelve hacia él
    return { ...(t < TB.cambioE ? C : COMPA.sentado), k: 1, anda: 0, visible: true, modo: t < TB.palmas ? 'alarga' : t < TB.suelta - 0.05 ? 'palmas' : t < TB.cambioE ? 'recibe' : 'cuida' };
  };
  // ---------------------------------------------------------------- LAS COSAS DEL SUELO
  S.banqueta = t => (t < TB.recoge || t > TB.pon ? { visible: true, suelta: true } : { visible: t > TB.entraN[0], suelta: false });      // suelta: en su sitio; si no, la lleva él en la mano (novato.js la coloca) o no está
  S.alfombra = t => (t < TB.rollo[1] ? { visible: t > TB.vetEntra, enMano: true, rollo: 1 } : t < TB.recoge ? { visible: true, enMano: false, rollo: t < TB.tendida ? 1 - 0.43 * eO(pr(t, TB.tiende[0], TB.tiende[1] - TB.tiende[0])) : 0 } : { visible: false, enMano: false, rollo: 1 });
  S.bloques = t => { const d = TB.columna[1] - TB.columna[0], k = pr(t, TB.columna[0], d); return t > TB.recoge || t < TB.columna[0] ? { n: 0, uno: 0, caeUno: 0 } : { n: 25 * (0.35 * k * k + 0.65 * k), uno: t < TB.uno ? 0 : 1, caeUno: pr(t, TB.uno, TB.caeUno - TB.uno) }; };
  // ---------------------------------------------------------------- LA CASA DE AL LADO: k 0 llegando · 0,35 helada · 0,5–0,8 nos mira · 1
  S.casa = t => ({ k: kf(t, [[TB.ventana - 0.10, 0], [TB.helada, 0.35], [TB.mira, 0.5], [TB.mira + 0.45, 0.8], [TB.vuelve + 0.2, 1]]), visible: t > TB.uno && t < TB.golpe + 0.4 });
  S.brisa = t => Math.sin(2 * Math.PI * 5 * t / T.end) * 0.6 + Math.sin(2 * Math.PI * 13 * t / T.end + 1.3) * 0.4;      // la brisa: vaivenes enteros en T.end, para que el vídeo enlace consigo mismo
  S.dentro = dentro;
  return S;
}
