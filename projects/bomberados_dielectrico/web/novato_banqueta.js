// EL JOVEN, parte A: LA BANQUETA (PLAN_ESCENA.md, 7.3). Un solo movimiento seguido, a través del bucle, contado en u = segundos desde el fotograma 0 (S.cuento): suelta el canto, sube la bota y grita (u < 0) · FOTOGRAMA 0 ·
// le grita a su compañera que corte y, de golpe, a él que aguante · dos pisotones para probar la banqueta (GOLPES) · se impulsa, sube 27 cm y caen los dos pies · mira sus botas, al hombre, a ella («¿puedes cortar?»), a la pértiga, y al tercero que llega → X.guardia.
// Todo son tablas de claves [u, [valores]] que se leen con cu(): sin parones en las claves y sin pasarse. En el MUNDO: cadera (sitio, rumbo, altura), pies y rumbos de los brazos (grados: 0 hacia nosotros, −90 a −X). El puño de la pértiga, desde la cadera.
import { cl, mx, sm, GR, on, pega, tramo, funde } from './actor.js';
// los dos golpes de bota en el tablero (segundos del vídeo): los mismos que pone sfx_track.py
export const GOLPES = TB => [TB.sube - 0.62, TB.sube - 0.32];
// claves con pendiente continua y sin rebasar (Hermite con la media armónica de las pendientes); si dos claves se pisan porque la voz corre, se empujan
const ordena = K => { const o = []; for (const [t, v] of K) o.push([o.length ? Math.max(t, o[o.length - 1][0] + 0.04) : t, v]); return o; };
const cu = (u, K) => { const n = K.length; if (u <= K[0][0]) return K[0][1].slice(); if (u >= K[n - 1][0]) return K[n - 1][1].slice(); let i = 0; while (u > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], w = (u - K[i][0]) / h, w2 = w * w, w3 = w2 * w, d = (j, c) => (K[j + 1][1][c] - K[j][1][c]) / (K[j + 1][0] - K[j][0]), s = (j, c) => { if (j <= 0 || j >= n - 1) return 0; const a = d(j - 1, c), b = d(j, c); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  return K[i][1].map((v, c) => v * (2 * w3 - 3 * w2 + 1) + h * (w3 - 2 * w2 + w) * s(i, c) + K[i + 1][1][c] * (3 * w2 - 2 * w3) + h * (w3 - w2) * s(i + 1, c)); };

export function parteBanqueta(X) {
  const { TB, S, T, SIT, V, C, H, AP, yCad, HOMBRE } = X, BQ = SIT.BANQUETA, A0 = BQ.alto, cu0 = t => (t >= TB.pon ? t - T.end : t);
  // ---------------------------------------------------------------- LOS INSTANTES (u)
  const PON = TB.pon - T.end, PIE = TB.pie - T.end, SUELTA = PON + 0.04, LEVANTA = PIE - 0.33;            // la mano suelta el canto · la bota derecha deja el suelo y cae encima en TB.pie
  const GIRA = 0.34, [G1, G2] = GOLPES(TB), SU = TB.sube, PL = TB.planta, DE = SU + 0.33;                 // la cabeza se vuelve al hombre · los dos golpes · el impulso · los dos pies arriba · DE: la bota izquierda despega
  const FR = TB.frena, RI = TB.rinde, FIN = TB.toca - 0.25, LA = FIN - RI, VE = Math.min(FIN - 0.48 * LA, Math.max(RI + 0.43 * LA, TB.compaEntra + 0.52)), ABRE = VE + 0.05;      // LA: lo que hay de «ella niega» a la guardia (0,93 s): si la voz corre, todo se encoge con él · VE: ve al tercero · ABRE: abre la mano para pararlo
  const [T1, T2] = TB.tirones, yG = A0 + yCad - 0.030, gB = { x: BQ.x + 0.030, z: BQ.z - 0.105 };

  // ---------------------------------------------------------------- LOS PIES (clavados mientras apoyan)
  const sR = X.pisaPon('R'), sL = { ...X.pisaPon('L') }, tR = X.pieEn('R'), tL = X.pieEn('L'), tR0 = { ...tR, yaw: -42 * GR };      // tR0: en el fotograma 0 la punta va hacia donde sube; el primer golpe la deja en su sitio
  // un paso que sube a la banqueta: primero hacia arriba, luego adelante; cae en k = 1
  const sube = (a, b, k, h, th = 0) => { const e = sm(0.12, 0.96, k), v = sm(0, 0.62, k); return { x: mx(a.x, b.x, e), z: mx(a.z, b.z, e), yaw: mx(a.yaw, b.yaw, e), y: mx(a.y || 0, b.y || 0, v), alza: h * Math.sin(Math.PI * Math.pow(k, 0.85)), th: mx(a.th || 0, 0, sm(0.05, 0.5, k)) + th * Math.sin(Math.PI * sm(0.3, 1, k)), holg: 0.1 * Math.sin(Math.PI * k) }; };
  const pisoton = (u, g, h) => { const k = (u - g + 0.24) / 0.24; return k <= 0 || k >= 1 ? 0 : h * (k < 0.62 ? sm(0, 0.62, k) : 1 - Math.pow((k - 0.62) / 0.38, 2)); };
  const KTL = ordena([[PIE - 0.10, [0]], [0, [-0.40]], [0.16, [-0.46]], [0.62, [-0.16]], [G1 - 0.22, [0]], [SU - 0.02, [0]], [DE, [-0.80]]]), KTR = ordena([[SU + 0.20, [0]], [PL - 0.20, [-0.34]], [PL, [0]]]);
  const pieR = u => { if (u < LEVANTA) return sR; if (u < PIE) return { ...sube(sR, tR0, (u - LEVANTA) / (PIE - LEVANTA), 0.07, 0.10), ab: 0.3 * sm(LEVANTA, PIE, u) }; const e = sm(G1 - 0.24, G1 - 0.02, u), ab = mx(0.30, 0, sm(G2, PL, u)); return { ...tR, yaw: mx(tR0.yaw, tR.yaw, e), alza: pisoton(u, G1, 0.085) + pisoton(u, G2, 0.070), th: u > SU ? cu(u, KTR)[0] : 0, ab }; };
  const pieL = u => { const th = cu(u, KTL)[0], a = { ...sL, th }; return u < DE ? a : u < PL ? sube(a, tL, (u - DE) / (PL - DE), 0.085, 0.10) : tL; };

  // ---------------------------------------------------------------- EL CUERPO: [x, z, rumbo°, altura de la cadera | cadera: inclina, gira°, ladea | tronco: inclina, gira°, ladea]
  const g0 = [gB.x, gB.z, -52, yG, 0.03, 0, 0, 0.08, -5.7, 0], KC = ordena([
    [PON, [1.460, 0.765, -88, yCad - 0.175, 0.30, 0, 0, 0.52, 5.7, 0.05]],
    [PON + 0.20, [1.475, 0.835, -84, yCad - 0.105, 0.20, 0, -0.03, 0.36, 2, 0.02]],                       // el peso, a la bota del suelo
    [PIE, [1.415, 0.845, -76, yCad - 0.070, 0.13, 2, 0.02, 0.26, -6, 0.04]],                              // la derecha cae encima
    [0, [1.265, 0.800, -70, yCad - 0.010, 0.13, 0, 0.04, 0.20, -15, 0.05]],                               // FOTOGRAMA 0: la izquierda empuja, el cuerpo sube hacia él
    [0.20, [1.205, 0.785, -69, yCad + 0.018, 0.13, -2, 0.04, 0.17, -20, 0.05]],
    [0.62, [1.265, 0.805, -74, yCad - 0.040, 0.10, -3, 0.02, 0.20, -21, 0.02]],                           // se vuelve a él
    [G1 - 0.30, [1.345, 0.835, -74, yCad - 0.050, 0.08, 0, -0.02, 0.16, -10, 0]],
    [G1 - 0.08, [1.405, 0.850, -72, yCad - 0.030, 0.06, 0, -0.06, 0.24, -4, 0.03]],                       // el peso atrás: la derecha queda libre
    [G1 + 0.05, [1.360, 0.840, -72, yCad - 0.060, 0.09, 0, -0.03, 0.27, -4, 0.02]],
    [G2 - 0.08, [1.385, 0.845, -72, yCad - 0.045, 0.07, 0, -0.05, 0.25, -4, 0.03]],
    [G2 + 0.10, [1.330, 0.830, -73, yCad - 0.095, 0.12, 0, 0, 0.24, -6, 0.01]],
    [SU, [1.300, 0.815, -74, yCad - 0.125, 0.19, 0, 0.02, 0.27, -8, 0]],                                  // se encoge para coger impulso
    [SU + 0.30, [1.130, 0.750, -70, yCad + 0.045, 0.17, 3, 0.05, 0.30, -10, 0.04]],                       // la rodilla derecha empuja
    [SU + 0.58, [1.040, 0.700, -62, yCad + 0.185, 0.09, 4, 0.05, 0.22, -6, 0.04]],                        // todo el peso, encima de la derecha
    [PL - 0.05, [1.062, 0.672, -57, yCad + 0.236, 0.04, 1, -0.01, 0.13, -4, 0]],
    [PL + 0.11, [1.082, 0.664, -55, yCad + 0.130, 0.12, 0, -0.02, 0.24, -4, 0.01]],                       // el golpe, en las rodillas
    [PL + 0.42, [1.075, 0.655, -54, yG + 0.004, 0.03, 0, 0, 0.13, -5, 0]],
    [FR - 0.40, [1.068, 0.655, -54, yG - 0.006, 0.04, 0, 0.02, 0.12, -8, -0.01]],
    [FR + 0.12, [1.030, 0.680, -56, yG - 0.020, 0.09, 0, 0.04, 0.19, -12, 0.03]],                         // se echa hacia ella: «¿puedes cortar?»
    [FR + 0.70, [1.040, 0.675, -57, yG - 0.016, 0.07, 0, 0.03, 0.16, -14, 0.03]],
    [RI - 0.08, [1.050, 0.668, -56, yG - 0.006, 0.05, 0, 0.02, 0.12, -9, 0.01]],
    [RI + 0.32 * LA, [1.088, 0.655, -53, yG - 0.034, 0.00, 0, -0.02, 0.13, -2, -0.02]],                        // se le caen los hombros
    [VE, [1.092, 0.655, -50, yG - 0.020, 0.02, 2, -0.02, 0.10, 3, -0.02]],
    [ABRE + 0.22 * LA, [1.072, 0.668, -50, yG - 0.030, 0.06, 0, 0.00, 0.14, 0, 0]], [FIN, g0]]);

  // ---------------------------------------------------------------- LA IZQUIERDA: [brazo rumbo°, sube° | antebrazo rumbo, sube | dedos rumbo, sube | palma rumbo, sube | puño | hombro ×3]. Acaba en la de X.guardia
  const gL = [10, -69, -46, -23.7, -55, -11.3, -134, -36, 0.28, 0, 0, 0.05], KL = ordena([
    [PON, [-60, -62, -88, -52, -96, -40, -100, 45, 0.45, 0, -0.10, 0]],
    [PIE - 0.06, [-52, -46, -92, -14, -98, 8, -112, -70, 0.22, 0, -0.08, 0.05]],
    [0, [-98, -4, -106, 7, -109, 44, -110, -46, 0.05, 0, -0.30, 0.14]],                                    // FOTOGRAMA 0: estirada hacia él, la palma por delante: «¡aguanta!»
    [0.13, [-101, -1, -107, 9, -109, 48, -110, -42, 0.03, 0, -0.34, 0.16]],
    [0.42, [-82, -34, -112, 22, -112, 58, -112, -32, 0.12, 0, -0.10, 0.08]],                               // la recoge…
    [0.60, [-98, -6, -110, 10, -112, 46, -112, -44, 0.04, 0, -0.26, 0.13]],                                // …y otra vez, ya mirándole
    [1.05, [-94, -16, -110, 6, -112, 40, -112, -50, 0.08, 0, -0.20, 0.08]],
    [G1 - 0.34, [-84, -40, -106, 0, -110, 28, -112, -62, 0.14, 0, -0.10, 0.05]],
    [G1 - 0.06, [-46, -52, -66, -14, -70, 0, -90, -84, 0.22, 0, 0, 0.08]],                                // fuera, de contrapeso
    [G2 + 0.02, [-42, -50, -62, -10, -66, 4, -90, -84, 0.22, 0, 0, 0.08]],
    [SU + 0.02, [30, -64, -28, -44, -34, -32, -80, -56, 0.34, 0, 0.12, 0.02]],                               // atrás, para coger impulso
    [SU + 0.36, [-6, -30, -44, 22, -48, 34, -58, -55, 0.10, 0, -0.02, 0.12]],                               // y arriba: el balancín
    [PL - 0.06, [0, -14, -42, 42, -46, 50, -54, -39, 0.06, 0, 0, 0.18]],
    [PL + 0.19, [-6, -40, -38, -8, -42, -2, -70, -84, 0.20, 0, 0, 0.06]],
    [PL + 0.56, gL], [FR - 0.10, gL], [RI + 0.04, gL], [RI + 0.32 * LA, [34, -81, 16, -72, 8, -66, -96, -12, 0.36, 0, 0, -0.06]], [ABRE + 0.02, [24, -62, -8, -42, -18, -20, -52, -68, 0.24, 0, 0, 0.02]], [ABRE + 0.29 * LA, [-48, -30, -72, 6, -72, 44, -74, -46, 0.04, 0, -0.18, 0.10]], [FIN, gL]]);
  const vec = (r, e, yaw) => { const a = r * GR - yaw, c = Math.cos(e * GR); return [Math.sin(a) * c, Math.sin(e * GR), Math.cos(a) * c]; };
  const brazoL = (m, yaw, o = {}) => H.dirs({ ua: vec(m[0], m[1], yaw), la: vec(m[2], m[3], yaw), dir: vec(m[4], m[5], yaw), pal: vec(m[6], m[7], yaw), puno: cl(m[8]), hombro: [m[9], m[10], m[11]], ...o });
  // «¿puedes cortar?»: el índice hacia el cuadro, con dos empujones
  const senala = (u, yaw) => { const e = pega(u, FR + 0.12, 0.16, 0.09) + pega(u, FR + 0.56, 0.18, 0.09), r = mx(-104, -114, e); return brazoL([r + 16, -14 + 8 * e, r - 8, 2 + 3 * e, r - 12, 2, r - 40, -84, 0.92, 0, -0.14 - 0.14 * e, 0.08], yaw, { indice: true }); };

  // ---------------------------------------------------------------- LA DERECHA, con la pértiga: [puño a la derecha, alto (mundo), delante de la cadera | palma rumbo° | hacia dónde se vence la punta: x, z | codo ×3]
  const gR = [0.345, A0 + 1.10, 0.27, 40, 0, 0, -0.75, -1, -0.30], KR = ordena([
    [PON, [0.38, 0.93, 0.48, -16, 0, 0.02, -0.80, -1, -0.30]],
    [PON + 0.20, [0.42, 1.05, 0.42, -16, -0.01, 0.03, -0.82, -1, -0.32]], [PIE, [0.42, 1.11, 0.31, -10, -0.04, 0.03, -0.88, -1, -0.38]],
    [0, [0.42, 1.18, 0.25, 12, -0.07, 0.04, -0.95, -1, -0.45]],
    [0.20, [0.42, 1.21, 0.25, 12, -0.07, 0.04, -0.95, -1, -0.45]],
    [0.62, [0.42, 1.14, 0.27, 10, -0.06, 0.04, -0.95, -1, -0.45]],
    [G1 - 0.30, [0.42, 1.14, 0.32, 14, -0.06, 0.02, -0.85, -1, -0.35]],
    [SU, [0.42, 1.13, 0.40, 16, -0.10, 0, -0.80, -1, -0.30]],
    [SU + 0.40, [0.42, 1.33, 0.40, 18, -0.08, 0.02, -0.80, -1, -0.30]],
    [PL - 0.05, [0.40, 1.47, 0.34, 30, -0.02, 0.02, -0.75, -1, -0.30]],
    [PL + 0.13, [0.37, 1.31, 0.32, 36, -0.05, 0, -0.75, -1, -0.30]],
    [PL + 0.50, gR], [FR - 0.30, gR], [FR + 0.15, [0.42, A0 + 1.08, 0.22, 18, 0.05, -0.03, -0.75, -1, -0.40]], [RI, [0.39, A0 + 1.08, 0.23, 28, 0.03, 0, -0.75, -1, -0.35]], [RI + 0.38 * LA, [0.30, A0 + 1.13, 0.31, 44, 0.02, 0.05, -0.75, -1, -0.30]], [FIN, gR]]);
  const pertiga = (m, b) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), p = V(b.x - m[0] * c + m[2] * s, m[1], b.z + m[0] * s + m[2] * c); return { p, capa: AP.R.lleva(p, AP.R.qMano(V(Math.sin(m[3] * GR), 0, Math.cos(m[3] * GR)), V(m[4], 1, m[5])), V(m[6], m[7], m[8])) }; };

  // ---------------------------------------------------------------- LA CABEZA y LOS OJOS: a quién mira y desde cuándo (los ojos, 0,07 s antes)
  const DENTRO = V(SIT.VET.entra.x, 1.62, SIT.VET.entra.z), PIEDRA = V(tR.x - 0.10, A0, tR.z + 0.12), BOTAS = V(BQ.x + 0.02, A0, BQ.z + 0.02), MANO = V(...SIT.PELADO.p);
  const miradas = (t, p) => { const v = S.vet(t), k = S.compa(t), ELLA = V(v.x, 1.58, v.z), TERCERO = k.visible ? V(k.x, 1.62, k.z) : V(1.85, 1.62, 1.66), alto = V(TERCERO.x, 1.98, TERCERO.z);      // 4.º: dónde miran los OJOS si la cabeza no baja tanto (con la barbilla en el cuello del chaquetón no se le vería la cara)
    return [[-9, HOMBRE, 0], [PIE - 0.08, DENTRO, 0.36], [GIRA, HOMBRE, 0.24], [G1 - 0.30, V(PIEDRA.x - 0.26, 1.02, PIEDRA.z + 0.52), 0.24, PIEDRA], [G2 + 0.08, HOMBRE, 0.24], [PL - 0.14, V(BOTAS.x - 0.62, 1.60, BOTAS.z + 0.74), 0.20, BOTAS], [PL + 0.34, HOMBRE, 0.26], [FR - 0.52, ELLA, 0.34], [FR + 0.78, MANO, 0.26], [FR + 1.12, ELLA, 0.26], [RI + 0.18 * LA, V(p.x, p.y + 0.10, p.z), 0.22], [VE, alto, 0.24, TERCERO], [FIN - 0.12, HOMBRE, 0.24]]; };
  const mirando = (u, L) => { let p = L[0][1]; for (const [t0, q, , o] of L) { if (u < t0 - 0.07) break; p = p.clone().lerp(o || q, sm(t0 - 0.07, t0 - 0.02, u)); } return p; };

  // ---------------------------------------------------------------- LA CARA
  const silabas = (u, L) => L.reduce((a, [t0, d, k]) => Math.max(a, k * Math.sin(Math.PI * cl((u - t0) / d)) ** 0.7), 0);
  function cara(u) {
    const g1 = tramo(u, -0.36, 0.20, 0.22, 0.16), g2 = tramo(u, 0.40, 0.92, 0.10, 0.24), pide = tramo(u, FR + 0.04, FR + 0.70, 0.12, 0.25), eh = tramo(u, ABRE - 0.02, FIN + 0.05, 0.12, 0.2), re = tramo(u, RI + 0.08, VE, 0.18, 0.16);
    const emp = tramo(u, SU - 0.05, PL - 0.10, 0.15, 0.14), uf = pega(u, PL + 0.02, 0.22, 0.10), prueba = tramo(u, G1 - 0.25, G2 + 0.05, 0.15, 0.15), sus = pega(u, T1 + 0.06, 0.30, 0.10) + (T2 < G1 - 0.25 ? pega(u, T2 + 0.06, 0.30, 0.10) : 0);
    const boca = Math.max(g1 * (0.36 + silabas(u, [[-0.40, 0.26, 0.14], [-0.13, 0.34, 0.20]])), g2 * (0.24 + silabas(u, [[0.40, 0.18, 0.26], [0.57, 0.22, 0.38], [0.77, 0.20, 0.24]])), pide * (0.12 + silabas(u, [[FR + 0.08, 0.18, 0.26], [FR + 0.27, 0.20, 0.30], [FR + 0.52, 0.22, 0.24]])), eh * (0.16 + silabas(u, [[ABRE, 0.24, 0.40]])));
    const gr = Math.max(g1, g2);
    return { abre: 0.09 + boca + 0.22 * uf + 0.10 * cl(sus) - 0.05 * emp - 0.04 * prueba, ancha: 0.10 * re + 0.26 * gr + 0.08 * pide + 0.12 * eh + 0.22 * emp, eleva: 0.10 * gr, cuello: 0.40 * gr + 0.35 * emp + 0.25 * eh, u: 0.10 * uf,
      cejas: 0.25 + 0.22 * gr + 0.45 * pide + 0.35 * eh + 0.25 * cl(sus) - 0.10 * prueba - 0.05 * emp, dolor: 0.20 + 0.18 * gr + 0.15 * pide + 0.62 * re, ceno: 0.35 + 0.28 * gr - 0.20 * pide + 0.15 * emp + 0.10 * prueba + 0.25 * re, ojoAbre: 0.35 + 0.20 * gr + 0.10 * pide + 0.25 * eh - 0.25 * emp - 0.15 * re + 0.15 * cl(sus), entorna: 0.22 * emp + 0.10 * re, cierra: 0.20 * emp + 0.10 * prueba + 0.25 * re, sonrie: -1.0 * re - 0.10 * prueba };
  }

  function mio(t) {
    const u = cu0(t), m = cu(u, KC), w = on(u, 5, 0.17), re = Math.sin(u * 1.9 + 0.4), vivo = sm(0.5, 1.0, u) * (1 - sm(SU - 0.4, SU, u)) + sm(PL + 0.3, PL + 0.8, u) * (1 - sm(FIN - 0.3, FIN, u)), sus = pega(u, T1 + 0.05, 0.22, 0.10) + (T2 < G1 - 0.25 ? pega(u, T2 + 0.05, 0.22, 0.10) : 0);
    const b = { x: m[0] + 0.012 * w * vivo - 0.03 * sus, z: m[1] + 0.004 * w * vivo, yaw: m[2] * GR }, l = cu(u, KL), r = cu(u, KR); l[1] += 7 * sus; l[3] += 9 * sus; const Rp = pertiga(r, b), L = miradas(t, Rp.p), off = t - u;
    const golpe = pega(u, G1, 0.07, 0.03) + 0.8 * pega(u, G2, 0.07, 0.03), se = sm(FR - 0.12, FR + 0.16, u) * (1 - sm(FR + 0.86, FR + 1.22, u)), kp = sm(SUELTA, PON + 0.30, u), grita = tramo(u, -0.30, 0.18, 0.25, 0.2) + tramo(u, 0.44, 0.90, 0.1, 0.25);
    const q = { x: b.x, z: b.z, yaw: b.yaw, y: m[3] + 0.003 * re * vivo - 0.012 * golpe, pel: [m[4], m[5] * GR, m[6] + 0.018 * w * vivo], tro: [m[7] + 0.012 * re * vivo + 0.05 * sus + 0.02 * golpe, m[8] * GR, m[9] - 0.022 * w * vivo], cab: [-0.05 * cl(grita) - 0.09 * tramo(u, -0.30, 0.18, 0.25, 0.2) + 0.03 * golpe, 0, 0.05 * cl(grita) - 0.06 * tramo(u, RI + 0.1, VE, 0.2, 0.2)], pies: { L: pieL(u), R: pieR(u) }, rods: [], mira: L.map(([a, p, d]) => [a + off, p, d]),
      L: [[1, brazoL(l, b.yaw)]], R: [[1, Rp.capa]] };
    if (se > 0) q.L.push([se, senala(u, b.yaw)]); if (u < PON + 0.32) { q.L = [[1, plantaL], [kp, q.L[0][1]]]; q.R = [[1, plantaR], [sm(PON, PON + 0.24, u), q.R[0][1]]]; }      // las dos manos salen de la postura de costura, sea la que sea
    const bo = (p, s) => [p.x + 0.068 * Math.sin(p.yaw), p.z + 0.068 * Math.cos(p.yaw), p.yaw / GR, cl(1 - (p.alza || 0) / 0.02) * cl((p.y - A0 + 0.01) / 0.01)];
    return { q, cara: cara(u), foco: mirando(u, L), visera: 1, botas: [bo(q.pies.L), bo(q.pies.R)], coloca: () => X.pertigaEnMano('R') };
  }
  const E0 = X.plantada(TB.pon), plantaL = E0.q.L[0][1], plantaR = E0.q.R[0][1], CARA0 = E0.cara;
  return { pon(t) {
    const u = cu0(t); if (u < PON + 0.25) { const E = mio(t), k = sm(PON, PON + 0.25, u); for (const n in E.cara) E.cara[n] = mx(CARA0[n] || 0, E.cara[n], k); E.q.cab[0] += -0.35 * (1 - k); return E; }
    return u > FIN - 0.24 * LA ? funde(C, mio(Math.min(t, FIN)), X.guardia(t), sm(FIN - 0.24 * LA, FIN, t)) : mio(t);
  } };
}
