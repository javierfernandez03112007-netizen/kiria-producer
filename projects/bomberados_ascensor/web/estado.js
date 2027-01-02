import { N, PISO, CAB, POLEA, LONA, CASA } from './sitios.js';
// EL TIEMPO de «¡Con su cabeza dentro!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.tira, S.cuento(t), S.cab(t), S.puerta(f, t), S.lona(t)…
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
export function tiemposDe(L, Q) {                                  // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + cola
  const T = {}; for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = Math.floor((L[L.length - 1].end + (Q.cola ?? 1.2)) * 60) / 60; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());

// ------------------------------------------------------------------ LA CABINA: la altura de su suelo. Arriba del todo (su panza, a dos palmos de la cabeza de él) · parada entre la 3.ª y la 4.ª · a un palmo de la 3.ª
export const ALTO0 = 12.72, ENTRE = N[3] + 1.12, PALMO = 0.21, ALTO8 = N[3] + PALMO, CABEZA = N[3] + 1.60;       // CABEZA: lo alto de la cabeza de él mientras está asomado
export function makeEstado(T) {
  const mn = Math.min, mxx = Math.max;
  // 1 · el tirón del ascensor, la mano al cuello del pijama, y pasa · 2 · parado; arriba, el motor con corriente
  const SACUDE = 0.06, TIRA = T.cabeza - 0.14, PASA = TIRA + 0.34, PARA1 = mxx(T.no2 + 0.10, PASA + 0.66), PAR2 = T.parado2 - 0.04, SUBE2 = PAR2 + 0.22, APA = T.apagado - 0.04, NO2 = T.no2b - 0.04;
  // 3 · corta el motor; la luz, no · 4 · el candado y el listo
  const CORTA = T.motor1 - 0.02, SOLO = T.solo - 0.04, LUZ = T.luz - 0.04, CANDADO = T.bloquealo + 0.34, VIENE = T.que4 - 0.10, AGARRA = mxx(T.lo4 - 0.02, VIENE + 0.95), TIRON = mxx(T.vuelve + 0.02, AGARRA + 0.12), DEDO = T.dar - 0.10;
  // 5 · abajo del todo: abre, mira, cierra
  const CAE = mxx(T.desde - 0.22, DEDO + 0.42), ABAJO = mxx(T.todo5 + 0.16, CAE + 1.15), ABRE = mxx(T.abre - 0.05, ABAJO + 0.02), MIRA = mxx(T.mira5 - 0.02, ABRE + 0.30), HAZ = MIRA + 0.16, CIERRA = T.cierra - 0.04;
  // 6 · arriba, y todas las puertas · 7 · la emisora · 8 · un palmo
  const SUBE6 = mxx(T.luego - 0.16, CIERRA + 0.30), ARRIBA = mxx(T.arriba + 0.20, SUBE6 + 1.05), ABRE4 = SUBE6 - 0.10, TODAS = T.todas - 0.04, PASO = mxx(0.13, mn(0.24, (T.cerradas + 0.10 - TODAS) / 4)), VERDE = [0, 1, 2, 3, 4].map(f => TODAS + 0.04 + f * PASO), CIE = [0, 0, 0, VERDE[3] - 0.24, VERDE[4] - 0.24];
  const HABLA = T.hablando - 0.06, BAJA8 = mxx(T.ojo - 0.30, T.rato + 0.10), PARA8 = mxx(T.parado8 + 0.16, BAJA8 + 0.70), PAL = mxx(T.palmo - 0.05, PARA8 + 0.14), TER = T.tercero - 0.04, PREG = T.a8 - 0.06, TU = T.tu8 - 0.05, COME = mxx(T.comenta - 0.04, PREG + 0.50);
  // 9 · la oferta (cae a tramos, uno por renglón) · 10 · la vuelta
  const CAE9 = mxx(T.marca - 0.14, COME + 0.25), LEMA = mxx(T.que9 - 0.22, T.marca + 0.46), LIN1 = mxx(T.que9 + 0.02, LEMA + 0.18), LIN2 = mxx(T.estudiar + 0.42, LIN1 + 0.44), PRE = mn(T.precio, T.por9 - 0.10), MES = PRE + 0.46;
  const VUELVE = mxx(T.mandaselo + 0.62, PRE + 0.68 + 1.78), VU = T.end - VUELVE, CAMBIO = VUELVE + 0.30 * VU;
  const TB = { sacude: SACUDE, tira: TIRA, pasa: PASA, para1: PARA1, par2: PAR2, sube2: SUBE2, apa: APA, no2: NO2, corta: CORTA, solo: SOLO, luz: LUZ, candado: CANDADO, viene: VIENE, agarra: AGARRA, tiron: TIRON, dedo: DEDO, cae: CAE, abajo: ABAJO, abre: ABRE, mira: MIRA, haz: HAZ, cierra: CIERRA, sube6: SUBE6, arriba: ARRIBA, abre4: ABRE4, todas: TODAS, verde: VERDE, cie: CIE, habla: HABLA, baja8: BAJA8, para8: PARA8, palmo: PAL, tercero: TER, preg: PREG, tu: TU, comenta: COME, cae9: CAE9, lema: LEMA, linea1: LIN1, linea2: LIN2, marca9: T.marca, precio: PRE, mes: MES, vuelve: VUELVE, cambio: CAMBIO };
  const S = { T, TB };
  // ---------------------------------------------------------------- EL BUCLE: segundos del cuento, seguidos a través del final (al principio, t; al final, t − T.end: negativos)
  S.cuento = t => (t >= CAMBIO ? t - T.end : t);
  // ---------------------------------------------------------------- LA CABINA: la altura de su suelo. Da un tirón, baja despacio hacia su cabeza y, cuando él sale, pasa de golpe y se queda parada; en la 8, baja hasta un palmo
  const Y1 = ALTO0 - 0.07, Y2 = CABEZA + CAB.bajo + 0.07, tR = TIRA + 0.20;
  S.cab = t => { const c = S.cuento(t); if (c < SACUDE) return ALTO0;
    if (c < tR) { const a = c - SACUDE, q = 0.07 * (1 - Math.exp(-a * 16) * Math.cos(a * 30)), v = sm(SACUDE + 0.15, SACUDE + 0.55, c), k = cl((c - SACUDE - 0.15) / (tR - SACUDE - 0.15)); return ALTO0 - q - (Y1 - Y2) * mx(k * k, k, 0.55) * mx(1, v, 0.5); }
    if (c < PARA1) { const k = (c - tR) / (PARA1 - tR); return mx(Y2, ENTRE, k * k * (2.6 - 1.6 * k)); }
    if (c < BAJA8) { const a = c - PARA1; return ENTRE - 0.035 * Math.exp(-a * 5) * Math.sin(a * 17); }
    if (c < PARA8) return mx(ENTRE, ALTO8, sm(BAJA8, PARA8, c)); const a = c - PARA8; return ALTO8 - 0.014 * Math.exp(-a * 6) * Math.sin(a * 19); };
  S.pesa = t => N[4] + 0.9 - (S.cab(t) - ENTRE);                                                      // el contrapeso, al revés (la altura de su base)
  S.giro = t => -(S.cab(t) - ALTO0) / POLEA.r;
  // ---------------------------------------------------------------- LAS PUERTAS de cada planta: 0 abierta … 1 cerrada. La 3.ª se la han dejado abierta; la 4.ª la abre ella; la del bajo, él
  S.puerta = (f, t) => { const c = S.cuento(t); if (f === 3) return c < CIE[3] ? 0 : sm(CIE[3], VERDE[3], c); if (f === 4) return 1 - sm(ABRE4, ABRE4 + 0.35, c) * (1 - sm(CIE[4], VERDE[4], c)); if (f === 0) return 1 - sm(ABRE, ABRE + 0.34, c) * (1 - sm(CIERRA, CIERRA + 0.30, c)); return 1; };
  S.verde = (f, t) => { const c = S.cuento(t); return c < 0 ? 0 : sm(VERDE[f], VERDE[f] + 0.07, c) + (f === 0 ? sm(CIERRA + 0.30, CIERRA + 0.36, c) * (1 - sm(SUBE6 + 0.2, SUBE6 + 0.5, c)) : 0); };
  S.ambar = (f, t) => (S.verde(f, t) > 0.02 ? 0 : f === 3 || S.puerta(f, t) < 0.98 ? 0.55 + 0.45 * Math.sin(t * 9 + f) : 0.0);
  // ---------------------------------------------------------------- EL CUADRO: la corriente del motor (1, la tiene), su palanca (0 arriba, encendido … 1 abajo) y el candado (0 no está · 1 cerrado)
  S.motor = t => { const c = S.cuento(t); return c < 0 ? 1 : 1 - sm(CORTA + 0.12, CORTA + 0.20, c); };
  S.ventila = t => { const c = S.cuento(t); return c < CORTA + 0.15 ? 21 * c : 21 * (CORTA + 0.15) + 21 * 0.6 * (1 - Math.exp(-(c - CORTA - 0.15) / 0.6)); };      // el giro del ventilador del motor: se va parando
  S.palanca = t => { const c = S.cuento(t); return c < 0 ? 0 : eO((c - CORTA + 0.10) / 0.26) * (c > CORTA - 0.10 ? 1 : 0) - 0.035 * (c > TIRON ? Math.max(0, Math.sin((c - TIRON) * 22)) * Math.exp(-(c - TIRON) * 3.2) : 0); };      // el listo tira de ella: solo cede lo que deja el candado
  S.candado = t => { const c = S.cuento(t); return c < 0 ? 0 : sm(CANDADO - 0.30, CANDADO, c); };
  // ---------------------------------------------------------------- LA LONA de la oferta: 0 enrollada … 1 desenrollada (a tramos)
  S.lona = t => (t < CAE9 ? 0 : kf(t, [[CAE9, 0], [mxx(CAE9 + 0.34, T.marca + 0.06), 0.296], [LEMA, 0.30], [LIN1, 0.408], [LIN2 - 0.30, 0.412], [LIN2, 0.560], [PRE, 0.566], [PRE + 0.40, 0.872], [MES, 0.876], [MES + 0.22, 1], [T.end, 1]]));
  // ---------------------------------------------------------------- lo que se mueve solo: n vaivenes ENTEROS en todo el vídeo, y el final enlaza con el principio
  const W = n => 2 * Math.PI * n / T.end; S.W = W; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * W(9) + f) + 0.4 * Math.sin(t * W(17) + 1.7 * f + 1);      // −1 a 1
  S.reloj = t => t;
  // ---------------------------------------------------------------- dónde hace falta la sombra buena: [x, y, z, tamaño (m)]
  const A3 = [29.1, N[3] + 1.9, -0.9, 9], AM = [29.3, PISO + 0.9, -0.5, 9], A0 = [28.9, 1.2, -1.2, 9], A4 = [29.1, N[4] + 0.6, -0.9, 10], AT = [29.1, 9.0, -1.6, 22], AL = [30, CASA.alto - 4.8, LONA.s + 1.4, 19];
  S.foco = t => (t >= CAMBIO ? kf(t, [[CAMBIO, AL], [mxx(CAMBIO + 0.5, T.end - 0.60), A3]]) : kf(t, [[SUBE2, A3], [SUBE2 + 0.7, AM], [CAE + 0.15, AM], [CAE + 0.75, A0], [SUBE6 + 0.05, A0], [SUBE6 + 0.65, A4], [T.antes, A4], [T.antes + 0.5, AT], [BAJA8 - 0.1, AT], [BAJA8 + 0.5, [29.1, N[3] + 2.4, -1.0, 10]], [COME + 0.15, [29.1, N[3] + 2.4, -1.0, 10]], [CAE9 + 0.45, AL]]));
  return S;
}
