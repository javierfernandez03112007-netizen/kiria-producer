import { MANO as PUNO, MANO2 as PUNO2, PUNTA, PUNTA2, FILA, HOMBRE, PIANO, DZ2, LONA } from './sitios.js';
// EL TIEMPO de «¡Con una mano!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.fin, S.cuento(t), S.tiron(t), S.placa(t), S.lona(t)…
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

// ------------------------------------------------------------------ LOS TIRONES: cada uno, D metros de cuerda; la carga sube D / 5. La placa de abajo (el eje de sus poleas) acaba en YFIN
export const D = 0.48, YFIN = 25.90, PTG = 0.90, PT0 = 1.45, PULL = 0.58;                           // PTG, PT0: lo que dura (más o menos) un tirón con su recogida, en el gancho y después; PULL: la parte en que tira

export function makeEstado(T) {
  const mn = Math.min, mxx = Math.max;
  // 1 · el lazo: ella ya está tirando antes del 0 · 2 · la luz recorre la cuerda y cuenta los cinco ramales · 3 · una T en cada uno · 4 · 2T, 3T, 4T en la placa
  const LUZ0 = mxx(T.misma2 - 0.10, T.polipasto + 0.45), LUZ1 = mxx(T.veces + 0.10, LUZ0 + 1.25), APAGA = T.la3 + 0.10;
  const LET = [0, 1, 2, 3, 4].map(i => T.cada + 0.05 + i * mn(0.20, (T.tension - T.cada) / 7)), PLACA = T.regla - 0.06;      // LET[i]: cuándo cae la T del ramal i (0, el de la mano)
  const DOS = T.dos4 - 0.10, T1 = T.t4a - 0.02, T2 = T.t4b - 0.02, S2 = mxx(T.dost - 0.03, T2 + 0.20), S3 = T.tres1 - 0.06, S3b = T.tres2 - 0.03, S4 = T.cuatro1 - 0.06, S4b = T.cuatro2 - 0.03;
  // 5 · la mano, y la luz baja por la cuerda hasta la carga · 6 · 5T, 5 a 1, 100 entre 5 · 7 · llega arriba
  const MANO = T.empieza + 0.10, BAJA0 = mxx(T.sigue - 0.10, T.mano5 + 0.35), BAJA1 = mxx(T.carga + 0.14, BAJA0 + 1.30), CINCO = mxx(T.cinco6 - 0.04, BAJA1 + 0.20), AUNO = mxx(T.cinco6b - 0.03, CINCO + 0.36), CIEN = T.cien6 - 0.04, ENTRE = T.entre - 0.02, VEINTE = mxx(T.veinte - 0.03, ENTRE + 0.50);
  const FIN = mxx(T.sin7 - 0.02, T.kilos6 + 0.40), CHOCA = mxx(T.rozamiento - 0.02, FIN + 0.55);
  // 8 · el piano · 9 · la oferta (cae a tramos, uno por renglón) · 10 · la vuelta
  const PIA = T.piano - 0.05, DOSC = T.doscientos - 0.04, CT8 = T.cinco8 - 0.04, PREG = T.de8 - 0.06, COME = mxx(T.comenta - 0.04, PREG + 0.50);
  const CAE9 = mxx(T.marca - 0.14, COME + 0.25), LEMA = mxx(T.que9 - 0.22, T.marca + 0.46), LIN1 = mxx(T.que9 + 0.02, LEMA + 0.18), LIN2 = mxx(T.estudiar + 0.42, LIN1 + 0.44), PRE = mn(T.precio, T.por9 - 0.10), MES = PRE + 0.46;
  const VUELVE = mxx(T.mandaselo + 0.62, PRE + 0.68 + 1.90), VU = T.end - VUELVE, CAMBIO = VUELVE + 0.30 * VU;
  const TB = { luz0: LUZ0, luz1: LUZ1, apaga: APAGA, letra: LET, placa: PLACA, dos: DOS, t1: T1, t2: T2, s2: S2, s3: S3, s3b: S3b, s4: S4, s4b: S4b, mano: MANO, baja0: BAJA0, baja1: BAJA1, cinco: CINCO, auno: AUNO, cien: CIEN, entre: ENTRE, veinte: VEINTE, fin: FIN, choca: CHOCA, piano: PIA, dosc: DOSC, ct8: CT8, preg: PREG, comenta: COME, cae9: CAE9, lema: LEMA, linea1: LIN1, linea2: LIN2, marca9: T.marca, precio: PRE, mes: MES, vuelve: VUELVE, cambio: CAMBIO };
  const S = { T, TB };
  // ---------------------------------------------------------------- EL BUCLE: segundos del cuento, seguidos a través del final (al principio, t; al final, t − T.end: negativos)
  S.cuento = t => (t >= CAMBIO ? t - T.end : t);
  // ---------------------------------------------------------------- LOS TIRONES de un aparejo. TR: tramos seguidos [[hasta, cuántos], …]; el último acaba en el instante en que para. Función pura de t. Todo lo de abajo sale de aquí:
  //   tiron(t) → { n, k, tira, u } (n, los acabados; k, 0–1 lo que lleva de este; tira, si está tirando) · puno(t): 0 abajo … 1 arriba · suelta(t): la mano se abre un poco para bajar por la cuerda · placa(t): altura del eje de las poleas de abajo
  //   vaiven(t): lo que se mece la carga [a lo largo de la fila, hacia el dron] · gancho3(t, V, cae): un punto «cae» metros por debajo de la placa · puno3(t, V): el puño { p, eje, k }, SIEMPRE sobre la recta del ramal de la mano
  const aparejo = ({ TR, punta, pu, yFin, cu, mece, kf = 0 }) => { const N = TR.reduce((a, b) => a + b[1], 0), FI = TR[TR.length - 1][0], o = { N, fin: FI }, al = FILA * Math.PI / 180;
    o.tiron = t => { const c = cu(t); if (c >= FI) return { n: N, k: 0, u: 1, tira: false, quieta: true }; let t0 = 0, n0 = 0, i = 0; while (i < TR.length - 1 && c >= TR[i][0]) { t0 = TR[i][0]; n0 += TR[i][1]; i++; } const x = n0 + (c - t0) / (TR[i][0] - t0) * TR[i][1], n = Math.floor(x + 1e-9), u = x - n, k = u < PULL ? sm(0, 1, u / PULL) * 0.75 + 0.25 * (u / PULL) : 1; return { n, k, u, tira: u < PULL, quieta: false }; };
    o.puno = t => { const a = o.tiron(t); if (a.quieta) return 1; return a.tira ? a.k : 1 - sm(PULL + 0.03, 0.97, a.u); };
    o.suelta = t => { const a = o.tiron(t); return a.quieta ? 0 : sm(PULL, PULL + 0.10, a.u) * (1 - sm(0.88, 0.99, a.u)); };
    o.placa = t => { const a = o.tiron(t), c = cu(t); return yFin - (N - a.n - a.k) * D / 5 + (a.quieta ? 0.02 * Math.exp(-(c - FI) * 3) * Math.sin((c - FI) * 9) : 0); };
    o.vaiven = t => { const c = cu(t), a = o.tiron(t), f = mece(c), g = a.quieta ? 0 : Math.sin(Math.PI * cl(a.u / PULL)); return [f * (0.034 * Math.sin(c * 1.9 + 0.5 + kf) + 0.012 * Math.sin(c * 4.3 + kf)) + 0.004 * g, f * (0.030 * Math.sin(c * 1.6 + 2.0 + kf) + 0.010 * Math.sin(c * 3.7 + 1)) + 0.006 * g]; };
    o.gancho3 = (t, V, cae = HOMBRE.cae) => { const v = o.vaiven(t), a = al; return V(punta[0] + 1.12 * (v[0] * Math.cos(a) - v[1] * Math.sin(a)), o.placa(t) - cae, punta[2] + 1.12 * (v[0] * Math.sin(a) + v[1] * Math.cos(a))); };
    o.puno3 = (t, V) => { const k = o.puno(t), y = o.placa(t), v = o.vaiven(t), a = al, e = V(punta[0] + (-0.30 + v[0]) * Math.cos(a) - v[1] * Math.sin(a), y, punta[2] + (-0.30 + v[0]) * Math.sin(a) + v[1] * Math.cos(a)), p = V(...pu.baja).lerp(V(...pu.alta), k); p.y -= 0.035 * Math.sin(Math.PI * k); return { p, eje: p.clone().sub(e).normalize(), k }; };
    return o; };
  // el de ella (sube al hombre): en el gancho, tirones seguidos (se le ve subir); luego, tranquilos, hasta FIN
  const TG = T.el2 - 0.15, NG = mxx(1, Math.round(TG / PTG)), NL = mxx(1, Math.round((FIN - TG) / PT0)); S.PG = TG / NG; S.PT = (FIN - TG) / NL; S.N = NG + NL;
  S.A1 = aparejo({ TR: [[TG, NG], [FIN, NL]], punta: PUNTA, pu: PUNO, yFin: YFIN, cu: S.cuento, mece: c => 0.35 + 0.65 * (1 - sm(1.5, FIN, c)) }); for (const k of ['tiron', 'puno', 'suelta', 'placa', 'vaiven', 'gancho3', 'puno3']) S[k] = S.A1[k];
  // el del ayudante (sube el piano): sin prisa; para cuando pregunta «¿de cuántos tiras TÚ?». No se ve en el primer fotograma: no le hace falta volver a empezar al final
  const FIN2 = PREG - 0.05; S.A2 = aparejo({ TR: [[FIN2, mxx(1, Math.round(FIN2 / 1.55))]], punta: PUNTA2, pu: PUNO2, yFin: PIANO.yFin, cu: t => t, mece: () => 0.45, kf: 2.1 });
  // ---------------------------------------------------------------- LA LUZ de la cuerda: [desde, hasta, fuerza] en ramales contados desde la MANO (0 = la mano … 5 = el cabo atado): lo encendido
  S.luz = t => { if (t >= CAMBIO) return [0, 0, 0];
    if (t < APAGA + 0.35) { const k = 5 * mxx(0, mn(1, (t - LUZ0) / (LUZ1 - LUZ0))); return [0, k, 1 - sm(APAGA, APAGA + 0.35, t)]; }
    if (t < T.empieza + 0.30) { const k = kf(t, [[DOS - 0.02, 0], [DOS + 0.16, 1], [T2, 1], [T2 + 0.18, 2], [S3 - 0.06, 2], [S3 + 0.16, 3], [S4 - 0.06, 3], [S4 + 0.16, 4]]); return [0, k, 1 - sm(T.empieza - 0.05, T.empieza + 0.25, t)]; }
    if (t < PIA) { const k = 5 * sm(0, 1, mxx(0, mn(1, (t - BAJA0) / (BAJA1 - BAJA0)))) * 0.5 + 2.5 * mxx(0, mn(1, (t - BAJA0) / (BAJA1 - BAJA0))); return [0, k, 1 - sm(FIN + 0.1, FIN + 0.5, t)]; }
    return [0, 0, 0]; };
  S.luzPiano = t => (t >= PIA && t < CAMBIO ? [0, 5 * sm(CT8 - 0.05, CT8 + 0.45, t), 1] : [0, 0, 0]);
  // ---------------------------------------------------------------- LA LONA de la oferta: 0 enrollada … 1 desenrollada (a tramos)
  S.lona = t => (t < CAE9 ? 0 : kf(t, [[CAE9, 0], [mxx(CAE9 + 0.34, T.marca + 0.06), 0.296], [LEMA, 0.30], [LIN1, 0.408], [LIN2 - 0.30, 0.412], [LIN2, 0.560], [PRE, 0.566], [PRE + 0.40, 0.872], [MES, 0.876], [MES + 0.22, 1], [T.end, 1]]));
  // ---------------------------------------------------------------- lo que se mueve solo: n vaivenes ENTEROS en todo el vídeo, y el final enlaza con el principio
  const W = n => 2 * Math.PI * n / T.end; S.W = W; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * W(9) + f) + 0.4 * Math.sin(t * W(17) + 1.7 * f + 1);      // −1 a 1
  S.reloj = t => t;                                                                                  // (el del tráfico de la ciudad: coches y cortinas; se para solo si hace falta)
  // ---------------------------------------------------------------- dónde hace falta la sombra buena: [x, y, z, tamaño (m)]
  S.foco = t => { const y = S.placa(t), A = [29.8, y + 0.8, 0.1, 8], B = [29.8, 24.7, 0.2 + DZ2, 8], C = [30, 20.8, LONA.s + 1.4, 19]; if (t >= CAMBIO) return kf(t, [[CAMBIO, C], [mxx(CAMBIO + 0.6, T.end - 0.55), [29.8, y + 0.8, 0.1, 8]]]); return t < CHOCA ? A : kf(t, [[CHOCA + 0.10, A], [PIA + 0.15, B], [COME + 0.10, B], [CAE9 + 0.45, C]]); };
  return S;
}
