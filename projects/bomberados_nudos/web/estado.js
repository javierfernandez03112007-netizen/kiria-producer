// EL TIEMPO de «¡Se ata los cordones… y la cuerda, sin atar!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.clava, S.cuento(t), S.arriba(t), S.lona(t)…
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
  const mn = Math.min, mxx = Math.max;
  // 1 · el lazo: los últimos cruces ANTES del 0 (el vídeo enlaza), el tirón y el orgullo
  const TIRON = mxx(0.42, T.cordones - 0.12), ORGU = TIRON + 0.34;
  // 2 · ella lo ve desde lejos y echa a correr · 3 · la bota empuja el montón, la cuerda corre y el guante clava la punta
  const CAE = mxx(T.se3 + 0.04, T.seguros + 0.50), EMPUJA = CAE - 0.34, PUNTA = mxx(T.escapa + 0.16, CAE + 0.26), CLAVA = mxx(T.punta + 0.24, PUNTA + 0.66), VE = mn(T.y2 + 0.02, CLAVA - 3.0), CORRE = VE + 0.42;
  const LEVA = mxx(T.eso + 0.10, CLAVA + 0.30), ARRIBA = mxx(T.chicote - 0.04, LEVA + 0.46);
  // 4 · las tres formas y el ¡clac!
  const U0 = mxx(T.doblalo - 0.10, ARRIBA + 0.30), U1 = mxx(T.u4 + 0.10, U0 + 0.55), G0 = mxx(T.cierralo - 0.03, U1 + 0.40), G1 = mxx(T.gaza - 0.22, G0 + 0.42), C0 = mxx(T.retuercelo - 0.03, G1 + 0.30), C1 = mxx(T.coca - 0.14, C0 + 0.60), SUEL = Math.max(T.coca + 0.32, C1 + 0.30, Math.min(T.coca + 0.56, T.y5 - 0.62)), OCHO = SUEL + 0.28, CLAC = mxx(T.y5 + 0.20, OCHO + 0.54);      // SUEL: la coca aguanta hasta que se ha dicho, y entonces ata el ocho
  // 5 · por encima del borde y abajo, siguiendo el firme · 6 · la unión y el rollo · 7 · la puntita
  const ASOMA = CLAC + 0.10, LLEGA = mxx(T.firme + 0.60, ASOMA + 1.80), UNE = mxx(T.cuerdas6 - 0.10, LLEGA + 0.70), ROLLO = mxx(T.sujetas - 0.04, UNE + 0.60), BOTAS = mxx(T.punta7 - 0.10, ROLLO + 0.90), VELA = mxx(T.cordones7 - 0.02, BOTAS + 0.35), PREG = mxx(T.como7 - 0.06, VELA + 0.30), COME = mxx(T.comenta - 0.04, PREG + 0.50);
  // 8 · tira del nudo, cae la lona (a tramos, uno por renglón) · 9 · la vuelta
  const TIRA = mxx(T.marca - 0.30, COME + 0.30), CAE8 = TIRA + 0.20, LEMA = mxx(T.que8 - 0.22, T.marca + 0.46), LIN1 = mxx(T.que8 + 0.02, LEMA + 0.18), LIN2 = mxx(T.estudiar + 0.42, LIN1 + 0.44), PRE = mn(T.precio, T.por8 - 0.10), MES = PRE + 0.46;      // el precio empieza a caer con «Por» (así está puesto al decirlo) y AL MES cae pegado (la oferta, entera ≥ 2 s)
  const VUELVE = mxx(T.mandaselo + 0.70, PRE + 0.68 + 1.78), VU = T.end - VUELVE, CAMBIO = VUELVE + 0.53 * VU;
  const TB = { tiron: TIRON, orgullo: ORGU, ve: VE, corre: CORRE, empuja: EMPUJA, cae: CAE, punta: PUNTA, clava: CLAVA, glups: CLAVA + 0.18, levanta: LEVA, arriba: ARRIBA, coge: ARRIBA + 0.04, u0: U0, u1: U1, g0: G0, g1: G1, c0: C0, c1: C1, suelta: SUEL, ocho: OCHO, clac: CLAC, asoma: ASOMA, llega: LLEGA, une: UNE, rollo: ROLLO, botas: BOTAS, vela: VELA, preg: PREG, comenta: COME, tira: TIRA, cae8: CAE8, lema: LEMA, linea1: LIN1, linea2: LIN2, marca8: T.marca, precio: PRE, mes: MES, vuelve: VUELVE, cambio: CAMBIO, fuera: CLAC - 0.027 };      // fuera: el instante (de unos 0,05 s) en que la manga de ella, que cierra el mosquetón, lo tapa DEL TODO: 0 píxeles suyos de CLAC − 0,043 a CLAC − 0,010, medido con tres voces
  const S = { T, TB };
  // ---------------------------------------------------------------- EL BUCLE: segundos del cuento, seguidos a través del final (al principio, t; al final, t − T.end: negativos). null, en medio
  S.cuento = t => (t >= CAMBIO ? t - T.end : t <= CLAC ? t : null);
  S.sentado = t => t < TB.fuera || t >= CAMBIO;                                                        // él, arriba (en cuanto sale del cuadro, ya está abajo)
  S.arriba = t => t < CLAC + 0.3 || t >= CAMBIO;                                                       // él está en la coronación (y la cuerda, en el suelo) · si no, descolgado abajo
  // ---------------------------------------------------------------- LA LONA de la oferta: 0 enrollada … 1 desenrollada (a tramos, como la de la torre)
  S.lona = t => (t < CAE8 || t >= CAMBIO ? 0 : kf(t, [[CAE8, 0], [mxx(CAE8 + 0.34, T.marca + 0.06), 0.296], [LEMA, 0.30], [LIN1, 0.408], [LIN2 - 0.30, 0.412], [LIN2, 0.560], [PRE, 0.566], [PRE + 0.40, 0.872], [MES, 0.876], [MES + 0.22, 1], [T.end, 1]]));
  // ---------------------------------------------------------------- SU BOTA IZQUIERDA (el tobillo, en el mundo): encima de la saca; al cambiar de pierna baja, barre el montón hacia el vacío y se queda colgando. La cuerda (cuerda.js) choca con ella
  const SA = [0.615, 0.268 + 0.098, -0.300];
  S.bota = t => { const c = S.cuento(t) ?? CLAC, e = EMPUJA; return { A: kf(c, [[e - 0.46, SA], [e - 0.16, [0.80, 0.30, -0.36]], [e, [0.88, 0.150, -0.315]], [e + 0.34, [0.90, 0.135, 0.02]], [e + 0.75, [0.56, -0.36, 0.25]], [e + 1.05, [0.50, -0.42, 0.235]]]), yaw: kf(c, [[e - 0.46, 80], [e, 62], [e + 0.34, 40], [e + 0.9, 58]]), th: kf(c, [[e - 0.46, 0], [e - 0.16, -0.25], [e, -0.05], [e + 0.34, -0.10], [e + 0.9, -0.38]]) }; };
  // ---------------------------------------------------------------- lo que se mueve solo (agua, ramas, la cuerda colgando): n vaivenes ENTEROS en todo el vídeo, y el final enlaza con el principio
  const W = n => 2 * Math.PI * n / T.end; S.W = W; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * W(9) + f) + 0.4 * Math.sin(t * W(17) + 1.7 * f + 1);      // −1 a 1
  // ---------------------------------------------------------------- dónde hace falta la sombra buena: [x, y, z, tamaño (m)]
  S.foco = (t, cam) => { if (S.sentado(t)) { const c = S.cuento(t) ?? t, k = sm(VE - 0.2, VE + 0.1, c) * (1 - sm(CLAVA - 0.75, CLAVA - 0.45, c)); return c < -1.6 ? [0.5, 0.0, 0.2, 9] : [mx(0.85, -1.9, k), 0.3, mx(-0.35, -1.4, k), mx(4.6, 13, k)]; }
    const k = sm(TIRA - 0.1, TIRA + 0.5, t), y = cam ? cam.position.y : -24; return t < LLEGA - 0.35 && t > 0 ? [1.0, mn(-1.2, y - 2.4), 0.3, 8] : [mx(0.45, LONA8[0], k), mx(-24.3, LONA8[1], k), 0.5, mx(6.2, 24, k)]; };
  return S;
}
const LONA8 = [-4.0, -29.9];
