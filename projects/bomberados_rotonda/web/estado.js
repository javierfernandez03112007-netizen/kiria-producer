import { RO, GR, CARRIL, FONDO_C, CAM, curvaSalida, curvaCasa, enTabla, enAnillo, alMundo, CASA, VEN, LONA, VECINA, ELLA, enMesa } from './sitios.js';
// EL TIEMPO de «La rotonda»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.frena, S.cuento(t), S.camion(t), S.fuego(t), S.lona(t)…
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eO = x => 1 - Math.pow(1 - cl(x), 3);
export const bk = (x, c = 1.70158) => { x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, u] = K[i - 1], [b, v] = K[i], k = sm(a, b, t); return Array.isArray(u) ? u.map((x, j) => mx(x, v[j], k)) : mx(u, v, k); } return K[K.length - 1][1]; };
export const hz = (t, K) => { const n = K.length; if (t <= K[0][0]) return K[0][1].slice(); if (t >= K[n - 1][0]) return K[n - 1][1].slice(); let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u, s = (j, c) => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (K[b][1][c] - K[a][1][c]) / (K[b][0] - K[a][0]); };
  return K[i][1].map((_, c) => K[i][1][c] * (2 * u3 - 3 * u2 + 1) + h * (u3 - 2 * u2 + u) * s(i, c) + K[i + 1][1][c] * (-2 * u3 + 3 * u2) + h * (u3 - u2) * s(i + 1, c)); };

const nrm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zñ]/g, '');
export function tiemposDe(L, Q) {                                  // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + cola
  const T = {}; for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = Math.floor((L[L.length - 1].end + (Q.cola ?? 1.2)) * 60) / 60; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());

const TH0 = 98 * GR, TAU = Math.PI * 2;
export function makeEstado(T) {
  const mn = Math.min, mxx = Math.max;
  // ---------------------------------------------------------------- EL CAMIÓN. En el primer fotograma cruza por delante de la casa (98°); en «mirando la pantalla» vuelve a pasar por delante (450°) y nadie mira. En «fallas» se mete en la B, cortada; en «corriges» da marcha atrás; y «encuentras la salida»: la C
  const tM = T.mirando + 0.02, w1 = (450 * GR - TH0) / tM, CB = curvaSalida('B'), sB = 5.2, sA = 2.1, PARA = T.fallas - 0.06;
  let n = 0, w2 = w1, tB = PARA - 2 * sB / (w1 * RO.r); { let mejor = 9; for (let i = 1; i < 7; i++) { let w = w1, tb = tB; for (let j = 0; j < 20; j++) { tb = PARA - 2 * sB / (w * RO.r); w = w1 + (CB.th0 + TAU * i - TH0 - w1 * tb) / (tb - tM); if (!(w > 0.2)) { w = 9; break; } } if (Math.abs(w - w1) < mejor) { mejor = Math.abs(w - w1); n = i; w2 = w; tB = tb; } } }
  const ATR0 = mxx(T.fallas + 0.40, PARA + 0.42), ATR1 = mxx(T.corriges + 0.70, ATR0 + 1.02), SALE = ATR1 + 0.04, p1 = enTabla(CB.T, sB - sA), CC = curvaCasa({ ...p1 }, -13.9), A1 = 4.4, A2 = 5.2, LC = CC.L - 0.9, vP = mn(6.9, Math.sqrt(2 * LC / (1 / A1 + 1 / A2))), tCr = (LC - vP * vP / 2 * (1 / A1 + 1 / A2)) / vP, LLEGA = SALE + vP / A1 + tCr + vP / A2;
  // 1 · el gancho: la persona de la azotea; el dron se tira detrás del camión
  const BAJA = T.rotonda - 0.55, MONTA = mxx(T.se2 - 0.10, BAJA + 0.95), APAGA = T.apagado - 0.02, TOCA = mxx(T.gps - 0.02, APAGA + 0.45), CIEN = T.cien - 0.04, VECES = T.veces + 0.10, PASA = tM;
  // 4 · leer: 5 · el libro cerrado
  const SUELTA = mxx(T.pantalla + 0.10, PASA + 0.55), LLEGA4 = mxx(T.lees - 0.05, SUELTA + 1.5), LEE = T.lees - 0.04, SUBR = T.subrayas - 0.04, REPA = T.repasas - 0.04, TODO = T.todo - 0.06, CIERRA = T.cierra - 0.02, BLANCO = T.cuanto - 0.04;
  // 6 · el libro, a un lado; el móvil se enciende · 7 · la pregunta
  const APARTA = T.leer - 0.30, ENCIENDE = T.obligate - 0.04, PREG = mxx(T.recordar - 0.10, ENCIENDE + 0.62), MAL = T.fallas - 0.02, BIEN = mxx(T.encuentras + 0.04, MAL + 1.1), ALZA = BIEN + 0.42;
  // 8 · el agua y las plantas del suelo · 9 · la oferta · 10 · la vuelta
  const AGUA = mxx(LLEGA - 0.95, T.cuantas + 0.35), DA = AGUA + 0.55, FUERA = mn(DA + 1.05, mxx(T.marca - 0.25, DA + 0.75)), CALLES = T.calles - 0.05, COME = mxx(T.comenta - 0.04, CALLES + 0.9);
  const CAE9 = mxx(T.marca - 0.14, COME + 0.25), LEMA = mxx(T.que9 - 0.22, T.marca + 0.46), LIN1 = mxx(T.que9 + 0.02, LEMA + 0.18), LIN2 = mxx(T.estudiar + 0.42, LIN1 + 0.44), PRE = mn(T.precio, T.por9 - 0.10), MES = PRE + 0.46;
  const VUELVE = mxx(T.mandaselo + 0.62, PRE + 0.68 + 1.78), VU = T.end - VUELVE, CAMBIO = VUELVE + 0.18 * VU;
  const TB = { baja: BAJA, monta: MONTA, apaga: APAGA, toca: TOCA, cien: CIEN, veces: VECES, pasa: PASA, suelta: SUELTA, llega4: LLEGA4, lee: LEE, subr: SUBR, repa: REPA, todo: TODO, reco: T.reconoces - 0.04, corr: mxx(T.corriges + 0.10, MAL + 0.45), cierra: CIERRA, blanco: BLANCO, aparta: APARTA, enciende: ENCIENDE, preg: PREG, mal: MAL, bien: BIEN, alza: ALZA,
    frena: tB, para: PARA, atras0: ATR0, atras1: ATR1, sale: SALE, llega: LLEGA, agua: AGUA, da: DA, fuera: FUERA, calles: CALLES, comenta: COME, cae9: CAE9, lema: LEMA, linea1: LIN1, linea2: LIN2, marca9: T.marca, precio: PRE, mes: MES, vuelve: VUELVE, cambio: CAMBIO };
  const S = { T, TB, CB, CC, w1, w2, vueltas: n, sB, sA, vP };
  S.cuento = t => (t >= CAMBIO ? t - T.end : t);                                                       // segundos del cuento, seguidos a través del final (al final, t − T.end: negativos)
  const tau = c => { const u = cl(c - tM + 0.5, 0, 1); return c > tM + 0.5 ? c - tM : u * u * u - u * u * u * u / 2; };
  S.giro = c => TH0 + w1 * c + (w2 - w1) * tau(c);                                                      // el ángulo en la rotonda (sin salirse)
  const avC = d => { const t1 = vP / A1, t2 = vP / A2; if (d <= 0) return 0; if (d < t1) return A1 * d * d / 2; if (d < t1 + tCr) return vP * vP / (2 * A1) + vP * (d - t1); if (d < t1 + tCr + t2) return LC - A2 * (t1 + tCr + t2 - d) ** 2 / 2; return LC; };
  // dónde está el eje trasero: { x, z, a, k } + s, lo que han rodado las ruedas (con signo)
  const camC = c => { const vB = w2 * RO.r, sR = RO.r * (S.giro(mn(c, tB)) - TH0); if (c < tB) return { ...enAnillo(S.giro(c)), s: sR };
    if (c < ATR0) { const u = mn(c - tB, 2 * sB / vB), s = vB * u - vB * vB / (4 * sB) * u * u; return { ...enTabla(CB.T, s), s: sR + s }; } if (c < SALE) { const k = sm(ATR0, ATR1, c), s = sB - sA * k; return { ...enTabla(CB.T, s), s: sR + s }; }
    const s = avC(c - SALE); return { ...enTabla(CC.T, s), s: sR + sB - sA + s }; };
  // la dirección: el ángulo de las ruedas de delante (+, a la izquierda), con lo que tardan en girar parado
  const dir = c => Math.atan(CAM.batalla * camC(c).k); S.timon = t => { const c = S.cuento(t); if (c > ATR1 - 0.18 && c < SALE + 0.16) return mx(dir(ATR1 - 0.18), dir(SALE + 0.16), sm(ATR1 - 0.18, SALE + 0.16, c)); return dir(c); };
  S.camion = t => { const c = S.cuento(t), p = camC(c), e = 0.06, v = (camC(c + e).s - camC(c - e).s) / (2 * e), ac = (camC(c + 2 * e).s - 2 * camC(c).s + camC(c - 2 * e).s) / (4 * e * e); return { ...p, v, ac, lado: v * v * p.k }; };      // lado: aceleración hacia su izquierda (m/s²): la caja se tumba hacia fuera
  S.enCamion = (t, q) => alMundo(S.camion(t), q);
  // el coche de la autoescuela, media vuelta por detrás; cuando el camión se para, espera; luego sigue, dando vueltas él solo
  const tEsp = tB + 1.15, thE = S.giro(tB) - 176 * GR, REN = SALE + 1.9; S.escuela = t => { const c = S.cuento(t); let th = S.giro(mn(c, tEsp)) - 176 * GR; if (c > tEsp) { const u = mn(c - tEsp, 1.5); th += w2 * (u - u * u / 3.0); } if (c > REN) { const u = c - REN; th += w1 * (u < 1 ? u * u / 2 : u - 0.5); } void thE; return th; };
  // ---------------------------------------------------------------- EL FUEGO (1 entero … 0 apagado), el agua del cañón y el vapor
  S.fuego = t => { const c = S.cuento(t); return c < 0 ? 1 : 1 - sm(DA, FUERA, c); };
  S.agua = t => { const c = S.cuento(t); return c < AGUA ? 0 : sm(AGUA, AGUA + 0.45, c) * (1 - sm(T.marca + 0.7, T.marca + 1.2, c)); };
  S.blanco = t => { const c = S.cuento(t), k = sm(DA + 0.15, FUERA - 0.05, c); return [mx(VEN[0].x - 0.15, VEN[1].x + 0.1, k) + 0.22 * Math.sin(c * 2.7), VEN[0].y - 0.15 + 0.12 * Math.sin(c * 4.1), CASA.z1 - 0.25]; };      // a dónde apunta el cañón: barre las dos ventanas
  S.vapor = t => { const c = S.cuento(t); return c < DA ? 0 : sm(DA, DA + 0.35, c) * (1 - sm(FUERA + 0.6, FUERA + 2.0, c)); };
  S.gps = t => { const c = S.cuento(t); return c < APAGA ? 1 : mxx(0, 1 - (c - APAGA) / 0.10); };                 // la pantalla del navegador: 1 encendida
  S.app = t => cl((t - ENCIENDE) / 0.30) * (t < T.marca + 0.5 ? 1 : 0);
  // ---------------------------------------------------------------- EL LIBRO: abierto 1 … cerrado 0; apartado 0 … 1
  S.abre = t => { const c = S.cuento(t); return 1 - sm(CIERRA, CIERRA + 0.34, c) * (1 - sm(T.marca + 1, T.marca + 2, c)); };
  S.aparta = t => { const c = S.cuento(t); return sm(APARTA, APARTA + 0.45, c) * (1 - sm(T.marca + 1, T.marca + 2, c)); };
  // ---------------------------------------------------------------- LA LONA de la oferta: 0 enrollada … 1 desenrollada (a tramos)
  S.lona = t => (t < CAE9 ? 0 : kf(t, [[CAE9, 0], [mxx(CAE9 + 0.34, T.marca + 0.06), 0.296], [LEMA, 0.30], [LIN1, 0.408], [LIN2 - 0.30, 0.412], [LIN2, 0.560], [PRE, 0.566], [PRE + 0.40, 0.872], [MES, 0.876], [MES + 0.22, 1], [T.end, 1]]));
  // ---------------------------------------------------------------- lo que se mueve solo: n vaivenes ENTEROS en todo el vídeo, y el final enlaza con el principio
  const W = q => 2 * Math.PI * q / T.end; S.W = W; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * W(9) + f) + 0.4 * Math.sin(t * W(17) + 1.7 * f + 1);      // −1 a 1
  S.reloj = t => t;
  // ---------------------------------------------------------------- dónde hace falta la sombra buena: [x, y, z, tamaño (m)]
  const enC = (t, m) => { const [x, , z] = S.enCamion(t, [1.4, 0, 0]); return [x, 1.5, z, m]; }, ME = [...enMesa(0.3, 0, 0.9), 7], AL = [VECINA.x0 - 1, VECINA.alto - 7.5, LONA.s, 26], A0 = [0.6, 6.0, -16, 34], FA = [1.5, 5, -19, 26];
  const pasa = (t, a, b, A, B) => { const k = sm(a, b, t); return A.map((v, i) => mx(v, B[i], k)); };
  S.foco = t => { if (t >= CAMBIO) return pasa(t, CAMBIO, mxx(CAMBIO + 0.5, T.end - 0.6), AL, A0); if (t < MONTA) return pasa(t, BAJA, MONTA, A0, enC(t, 13)); if (t < LLEGA4 - 0.25) return pasa(t, SUELTA + 0.9, LLEGA4 - 0.25, enC(t, 13), ME); if (t < ALZA) return ME; if (t < CAE9 - 0.2) return pasa(t, ALZA, ALZA + 0.9, ME, FA); return pasa(t, CAE9 - 0.2, CAE9 + 0.5, FA, AL); };
  void CARRIL; void FONDO_C; void CASA; void VEN; void ELLA; return S;
}
