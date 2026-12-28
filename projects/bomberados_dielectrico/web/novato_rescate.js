// EL JOVEN, parte B: SUJETA al tercero y SACA al hombre con la pértiga (PLAN_ESCENA.md, 7.3). Las botas no se mueven del tablero en toda la parte.   parteRescate(X) → { pon(t, s) → E }   ·   GOLPES(TB, T): lo que suena
//   sujeta   (toca − 0,25 → bajaPertiga)  el brazo izquierdo sale disparado y el puño se cierra en la tela del hombro del tercero; el derecho aparta la pértiga hacia atrás, de contrapeso · tira de él hacia atrás con todo el cuerpo: «¡NO!» · se le echa a la oreja: «¡NO!», y dos sacudidas · la barbilla: ese hombre… y ese suelo · palmas: le suelta y le deja la mano abierta delante: «quieto ahí»
//   pertiga  (bajaPertiga → tira)  levanta la pértiga por encima del tercero, la trae a su lado del dron y la vence hacia el hombre; la izquierda coge el puño de atrás · «guantes»: abre y aprieta un puño, luego el otro · coge aire · el gancho, por delante del hombre, se alarga y le entra por detrás
//   tiron    (tira → cambioE + 0,35)  se encoge y carga; en «suelta», las rodillas contra el tablero y todo el cuerpo hacia atrás; aguanta el peso; «¡bien!»
// LA PÉRTIGA es una sola curva: [x, y, z del puño de delante, rumbo°, elevación°] (90 = de pie); las manos van a ella siempre con la misma vuelta (POSTURA.giro). Desde el gancho, su centro va pegado a ctx.M.victima.ancla('cintura').
import { cl, mx, sm, GR, on, pega, tramo } from './actor.js';
import { hz, kf } from './estado.js';
import { POSTURA, CINTURA } from './pertiga.js';

// ================================================================ LOS TIEMPOS (todo cuelga de TB; aguantan ± 1 s de voz)
export const tiemposRescate = (TB, T) => {
  const A0 = TB.toca - 0.25, AG = TB.sujeta, NO1 = AG + 0.05, NO2 = Math.max(TB.linea[0] + 0.12, AG + 0.60), DL = Math.max(0.2, TB.palmas - NO2 - 0.40), BARB = NO2 + 0.40 + 0.06 * DL, SUELO = NO2 + 0.40 + 0.48 * DL, PA = TB.palmas, SUEL = PA + 0.02, QUI = PA + 0.26, [B0, B1] = TB.bajaPertiga;      // AG: el puño se cierra · NO1, NO2: los dos gritos · BARB: señala al hombre con la barbilla · SUELO: y al suelo · SUEL: suelta la tela · QUI: la mano abierta, delante de él
  const [G0, G1] = TB.gancho, GU = T ? T.guantes : B1 + 0.44, CO = B0 + 0.66 * (B1 - B0), P1 = Math.min(Math.max(B1 + 0.20, GU + 0.30), G0 - 0.62), P2 = P1 + 0.30, AIRE = P2 + 0.10;      // CO: la izquierda coge el puño de atrás · P1, P2: aprieta la izquierda y la derecha · AIRE: respira
  return { A0, AG, NO1, NO2, BARB, SUELO, PA, SUEL, QUI, B0, B1, CO, P1, P2, AIRE, G0, G1, TI: TB.tira, SU: TB.suelta, RE: TB.recibe, FIN: TB.cambioE };
};
// lo que suena (s): el agarrón de la tela, la goma que se suelta, la izquierda en el puño de atrás, los dos apretones, el gancho en la cintura, la carga y el tirón
export const GOLPES = (TB, T) => { const q = tiemposRescate(TB, T); return { tela: q.AG, no1: q.NO1, no2: q.NO2, sueltaTela: q.SUEL, puno0: q.CO, puno1: q.P1 + 0.13, puno2: q.P2 + 0.13, gancho: q.G1, carga: q.TI, tiron: q.SU }; };

export function parteRescate(X) {
  const { TB, T, S, SIT, AP, N, M, H, C, V, yCad, PE } = X, { P } = N, BQ = SIT.BANQUETA, q0 = tiemposRescate(TB, T), { A0, AG, NO1, NO2, BARB, SUELO, PA, SUEL, QUI, B0, B1, CO, P1, P2, AIRE, G0, G1, TI, SU, RE, FIN } = q0, HOMBRE = X.HOMBRE, UP = V(0, 1, 0);
  const vec = (r, e) => V(Math.sin(r * GR) * Math.cos(e * GR), Math.sin(e * GR), Math.cos(r * GR) * Math.cos(e * GR)), delC = v => P => v.clone().applyAxisAngle(UP, -P.G.rotation.y);      // rumbo y altura (grados, mundo) → vector · del mundo al cuerpo

  // ================================================================ LA PÉRTIGA
  const zc = PE.gancho.centro.z, zD = X.ZP.delante, zT = X.ZP.atras, C0 = V(...CINTURA), MA = V(BQ.x, POSTURA.alto, BQ.z).add((d => V(d.z, 0, -d.x).multiplyScalar(POSTURA.la))(V(C0.x - BQ.x, 0, C0.z - BQ.z).normalize()));      // MA: el sitio (al lado de su cadera) por el que pasa siempre el tubo
  const CIN1 = V(0.045, 1.002, 0.255);                                                               // la cintura con el hombre ya fuera (medida): se usa cuando él ya no está (cambioE)
  const desde = c => { const d = c.clone().sub(MA).normalize(); return { d, v: [...c.clone().addScaledVector(d, zD - zc).toArray(), Math.atan2(d.x, d.z) / GR, Math.asin(d.y) / GR] }; };      // la pértiga con el gancho centrado en c
  const ESPERA = { giro: 0.45 / GR, atras: -0.08, alarga: 0.10 }, W0 = desde(C0);                       // esperando: abierta hacia el dron y las manos algo recogidas; al entrar se alarga 10 cm, pasa por delante de él y cierra (medido: nunca a menos de 28 mm de la ropa, lo mismo que abrazado)
  const entra = (c, s) => { const o = desde(c), g = ESPERA.giro * (1 - sm(0.15, 1, s)), f = mx(ESPERA.atras, ESPERA.alarga, sm(0, 0.45, s)) - ESPERA.alarga * sm(0.6, 1, s), v = o.v.slice(); for (let i = 0; i < 3; i++) v[i] += o.d.getComponent(i) * f; v[3] += g; return v; };
  const cintura = t => { const a = t < FIN && M.victima && M.victima.ancla && M.victima.ancla('cintura'); if (a) return V(a[0], a[1], a[2]); return C0.clone().lerp(CIN1, t >= FIN ? 1 : S.victima(t).pose === 'suelto' ? S.victima(t).k : 0); };
  const PG = [0.655, 1.37, 0.549, -88, 90], PB = [1.165, 1.33, 0.265, -104, 88], KP = [[A0, PG], [A0 + 0.14, [0.93, 1.45, 0.335, -96, 91]], [AG + 0.03, PB], [AG + 0.22, [1.215, 1.31, 0.285, -100, 96]], [AG + 0.55, [1.180, 1.33, 0.270, -104, 90]], [NO2 + 0.16, [1.150, 1.30, 0.265, -104, 87]], [SUELO, [1.170, 1.33, 0.270, -102, 90]], [PA + 0.24, [1.180, 1.33, 0.268, -104, 91]], [B0, [1.160, 1.33, 0.270, -104, 90]]];
  const BP = w => B0 + w * (B1 - B0); KP.push([BP(0.20), [1.000, 1.86, 0.420, -100, 93]], [BP(0.36), [0.840, 1.93, 0.700, -94, 82]], [BP(0.56), [0.620, 1.56, 0.860, -91, 42]], [BP(0.78), [0.500, 1.28, 0.800, -93, -2]], [B1, entra(C0, 0)]);
  function pertiga(t) {                                              // [x, y, z, rumbo°, elevación°]
    if (t < B1) return hz(t, KP);
    if (t >= G1) return desde(cintura(t)).v;
    const u = t < G0 ? 0 : (t - G0) / (G1 - G0), s = 0.55 * u + 0.45 * sm(0, 1, u), v = entra(C0.clone().lerp(cintura(t), sm(0.65, 1, s)), s), k = sm(B1, B1 + 0.3, t) * (1 - sm(G0 - 0.1, G0 + 0.05, t));      // mientras espera, la punta respira con él y busca el sitio
    const ap = pega(t, P1 + 0.12, 0.10, 0.05) + pega(t, P2 + 0.12, 0.10, 0.05); v[1] += k * (0.006 * Math.sin(t * 2.1) + 0.004 * ap); v[3] += k * 1.1 * on(t, 3, 0.45); v[4] += k * (0.9 * on(t, 8, 0.38) + 1.0 * ap); return v;
  }
  const deV = v => { const Z = vec(v[3], v[4]), Y = vec(v[3], v[4] + 90), o = V(v[0], v[1], v[2]), Q = V(0, 0, 0).crossVectors(Y, Z); return { o, X: Q, Y, Z, M: () => new X.THREE.Matrix4().makeBasis(Q, Y, Z).setPosition(o.clone().addScaledVector(Z, -zD)) }; };
  const mano = (s, B, codo, hombro, suelta) => { const a = POSTURA.giro[s === 'L' ? 0 : 1] * GR, n = B.Y.clone().multiplyScalar(Math.cos(a)).addScaledVector(B.X, (s === 'L' ? -1 : 1) * Math.sin(a)); return AP[s].lleva(s === 'L' ? B.o.clone().addScaledVector(B.Z, zT - zD) : B.o, AP[s].qMano(n, B.Z), V(...codo), { hombro, suelta }); };

  // ================================================================ EL CUERPO: [x, z (de la banqueta), rumbo°, baja | cadera ×3 | tronco ×3 | cabeza ×3 | codo L ×3 | hombro L ×3 | codo R ×3 | hombro R ×3]
  const az0 = Math.atan2(C0.x - BQ.x, C0.z - BQ.z) / GR, dePos = p => [p.x, p.z, az0 + p.gira / GR, p.baja, ...p.pel, ...p.tro, 0, 0, 0, ...p.cL, ...p.hL, ...p.cR, ...p.hR], K0 = dePos(POSTURA.K[0]), K1 = dePos(POSTURA.K[1]);
  const mas = (a, o) => { const r = a.slice(); for (const [i, v] of Object.entries(o)) r[i] += v; return r; }, cL0 = K0.slice(13, 19), fila = (x, z, y, b, pel, tro, cab, cR = [-0.7, -0.8, -0.8], hR = [0, 0, 0]) => [x, z, y, b, ...pel, ...tro, ...cab, ...cL0, ...cR, ...hR];
  const KQ = [
    [A0, fila(0.030, -0.105, -54, 0.034, [0.03, 0, 0], [0.08, -0.10, 0], [0, 0, 0], [-0.75, -1, -0.30])],
    [AG - 0.05, fila(-0.050, -0.095, -76, 0.092, [0.17, -0.06, 0.02], [0.24, -0.34, 0.06], [-0.06, 0, 0.04], [-0.6, -0.7, -0.9], [0, 0.10, 0.04])],      // se lanza a por él
    [AG + 0.19, fila(0.100, -0.080, -60, 0.125, [-0.11, 0.02, -0.08], [-0.10, -0.12, -0.12], [0.04, 0, 0.12], [-0.6, -0.7, -0.9], [0, 0.12, 0])],      // y se cuelga hacia atrás: el tirón
    [AG + 0.42, fila(0.075, -0.080, -62, 0.100, [-0.06, 0.02, -0.05], [0.02, -0.14, -0.06], [0.04, 0, 0.10])],
    [NO2 + 0.06, fila(-0.010, -0.085, -70, 0.070, [0.10, -0.02, 0.03], [0.26, -0.20, 0.10], [-0.04, 0, 0.08])],                              // a su oreja
    [NO2 + 0.40, fila(0.010, -0.085, -68, 0.070, [0.08, -0.02, 0.02], [0.22, -0.18, 0.08], [-0.02, 0, 0.08])],
    [SUELO - 0.12, fila(0.030, -0.090, -64, 0.055, [0.03, 0, -0.01], [0.13, -0.14, 0.02], [0, 0, 0.02])],
    [SUELO + 0.24, fila(0.015, -0.090, -66, 0.065, [0.06, 0, 0.01], [0.20, -0.18, 0.05], [0.06, 0, 0.04])],
    [PA - 0.08, fila(0.030, -0.090, -64, 0.055, [0.03, 0, 0], [0.12, -0.14, 0.02], [0, 0, 0.02])],
    [QUI, fila(0.000, -0.090, -66, 0.060, [0.07, -0.02, 0.02], [0.17, -0.22, 0.04], [0, 0, 0.05])],                                        // «quieto ahí»: con la mano, el pecho
    [B0, fila(0.040, -0.100, -60, 0.045, [0.02, 0, 0], [0.08, -0.08, 0], [0, 0, 0])],
    [BP(0.22), fila(0.085, -0.095, -58, 0.030, [-0.03, 0, -0.03], [-0.05, 0.02, -0.06], [-0.10, 0, 0], [-0.9, -0.5, 0.3], [0, 0.02, 0.28])],      // arriba con ella
    [BP(0.40), fila(0.090, -0.085, -52, 0.030, [-0.04, 0, -0.03], [-0.05, 0.12, -0.05], [-0.05, 0, 0], [-1.0, -0.3, 0.2], [0, 0, 0.26])],
    [BP(0.62), fila(0.055, -0.095, -54, 0.050, [0.00, 0, 0], [0.06, 0.06, 0.02], [0, 0, 0], [-0.8, 0.0, -0.1], [0, 0, 0.10])],
    [BP(0.84), mas(K0, { 0: 0.050, 3: 0.012, 6: -0.08, 7: -0.06, 9: -0.12 })],
    [B1, mas(K0, { 0: 0.055, 3: 0.004, 6: -0.09, 7: -0.07, 9: -0.14 })],
    [P1 + 0.14, mas(K0, { 0: 0.050, 3: 0.022, 6: -0.08, 7: -0.04, 9: -0.12 })],
    [P2 + 0.14, mas(K0, { 0: 0.056, 3: 0.026, 6: -0.09, 7: -0.03, 9: -0.13 })],
    [Math.min(AIRE + 0.26, G0 - 0.10), mas(K0, { 0: 0.066, 3: 0.004, 6: -0.10, 7: -0.09, 9: -0.15 })],                                       // coge aire
    [G0, mas(K0, { 0: 0.058, 3: 0.020, 6: -0.08, 7: -0.05, 9: -0.12 })],
    [mx(G0, G1, 0.48), mas(K0, { 0: -0.022, 3: 0.030, 4: 0.06, 6: 0.02, 7: 0.08, 9: 0.02 })],                                                // se alarga
    [G1, K0], [TI - 0.02, mas(K0, { 0: 0.010, 3: 0.012 })],
    [TI + 0.6 * (SU - TI), mas(K0, { 0: -0.012, 3: 0.060, 4: 0.05, 7: 0.05 })],                                                              // se encoge y carga
    [SU + 0.13, mas(K1.map((v, i) => mx(K0[i], v, 0.52)), { 0: 0.030, 3: 0.055, 4: -0.04, 7: -0.06 })],                                        // las piernas empujan primero
    [SU + 0.34, mas(K1, { 0: 0.030, 3: 0.040, 4: -0.05, 7: -0.06, 9: -0.02 })],
    [SU + 0.62, mas(K1, { 0: 0.012, 3: 0.020, 7: -0.02 })],
    [SU + 0.95, mas(K1, { 0: 0.004, 3: 0.000, 7: 0.03 })], [SU + 1.6, mas(K1, { 0: 0.008, 3: 0.006, 7: 0.02 })],
  ].reduce((a, k) => { if (!a.length || k[0] > a[a.length - 1][0] + 0.035) a.push(k); else a[a.length - 1] = [a[a.length - 1][0], k[1]]; return a; }, []);      // si la voz corre y dos claves se juntan, manda la última

  // ================================================================ LA IZQUIERDA
  const hombroT = () => { const a = M.companero && M.companero.ancla && M.companero.ancla('hombroL'); return a ? V(a[0], a[1], a[2]) : V(0.68, 1.42, 0.51); };
  const TELA = V(0.030, 0.058, 0.020);                                                              // del hombro (la articulación) a la palma: encima y algo por detrás
  const tela = pu => (P, s) => { const c = hombroT().add(TELA); H.en({ c: N.aB(c), dir: delC(V(-0.80, -0.30, -0.42)), pal: delC(V(-0.25, -0.90, -0.35)), codo: delC(V(0.55, -0.75, 0.60)), puno: pu, tope: 0.80, hombro: [0, -0.20, 0.06] })(P, s); };
  const lista = H.dirs({ ua: [0.34, -1, 0.18], la: [0.10, -0.42, 0.95], dir: [-0.05, -0.20, 1], pal: [-0.75, -0.55, 0.1], puno: 0.28, hombro: [0, 0, 0.05] });      // la de X.guardia
  const quieto = e => H.en({ c: () => N.aB(V(0.800 - 0.045 * e, 1.560 + 0.012 * e, 0.800 - 0.030 * e)), dir: delC(V(-0.14, 1, 0.10)), pal: delC(V(-0.80, 0.02, -0.55)), codo: delC(V(0.70, -1, 0.45)), puno: 0.05, tope: 0.95, hombro: [0, -0.10, 0.04] });      // la palma, delante de su cara
  const atras = H.dirs({ ua: [0.62, -1, -0.10], la: [0.20, -0.35, 0.95], dir: [0.02, -0.10, 1], pal: [-0.80, -0.45, 0.2], puno: 0.22, hombro: [0, 0, 0.02] });      // apartada, mientras pasa la pértiga; lista para el puño de atrás
  const izquierda = (t, r, B) => {
    const L = [[1, lista]], a = Math.pow(sm(A0 + 0.02, AG, t), 0.85), pu = 0.10 + 0.70 * sm(AG - 0.05, AG + 0.05, t) - 0.70 * sm(SUEL - 0.06, SUEL + 0.05, t), kq = sm(SUEL, QUI, t), kb = sm(B0 - 0.10, B0 + 0.22, t), kc = sm(CO - 0.26, CO, t);
    if (a > 0 && kq < 1) L.push([a, tela(pu)]); if (kq > 0 && kb < 1) L.push([kq, quieto(pega(t, QUI, 0.20, 0.09) + 0.8 * pega(t, QUI + 0.34, 0.20, 0.09))]); if (kb > 0 && kc < 1) L.push([kb, atras]);
    if (kc > 0) { const ab = Math.max(1 - sm(CO - 0.06, CO + 0.05, t), 0.95 * tramo(t, P1 - 0.12, P1 + 0.08, 0.12, 0.07)); L.push([kc, mano('L', B, [r[13], r[14] - 0.20 * pega(t, P1 + 0.12, 0.16, 0.06), r[15]], r.slice(16, 19), ab)]); } return L;
  };

  // ================================================================ LA CABEZA y LOS OJOS. La cabeza se queda a medio camino, hacia el dron (se le ve la cara); los ojos hacen el resto (hasta 27°)
  const OREJA = V(0.10, 1.52, 0.86), HOMBRE_ = V(-0.55, 1.50, 1.05), SUELO_ = V(0.28, 0.45, 1.15), PALMA_ = V(0.20, 1.45, 0.95), PUNO1 = V(0.45, 1.20, 1.15), PUNO2 = V(0.10, 1.10, 1.05), CIN_ = V(-0.45, 1.05, 0.72), CARA_ = V(-0.20, 1.45, 0.95);
  const MIRA = [[-9, HOMBRE], [A0 - 0.02, OREJA, 0.20], [BARB, HOMBRE_, 0.22], [SUELO, SUELO_, 0.24], [PA - 0.16, PALMA_, 0.26], [B0 - 0.04, HOMBRE_, 0.30], [B1 - 0.30, CIN_, 0.35], [P1 - 0.20, PUNO1, 0.24], [P2 - 0.04, PUNO2, 0.20], [AIRE + 0.10, CARA_, 0.30], [G0 - 0.20, CIN_, 0.24], [G1 + 0.02, CARA_, 0.22], [TI - 0.02, CIN_, 0.16], [SU + 0.30, V(-0.05, 1.45, 0.85), 0.26]];
  const dela = (m, n) => { const a = M[m] && M[m].ancla && M[m].ancla(n); return a ? V(a[0], a[1], a[2]) : null; };
  const foco = t => { const ho = t < FIN && dela('victima', 'cara') || HOMBRE, te = dela('companero', 'cara') || V(0.70, 1.62, 0.25), ci = cintura(t).setZ(0.36), F = [[-9, ho], [A0 - 0.05, te], [BARB - 0.07, ho], [SUELO - 0.07, V(0.74, 0.05, 0.40)], [PA - 0.22, te], [B0 - 0.10, ho], [B1 - 0.36, ci], [P1 - 0.26, V(0.655, 1.27, 0.87)], [P2 - 0.10, V(0.40, 1.22, 0.70)], [AIRE + 0.02, ho], [G0 - 0.26, ci], [G1 - 0.04, ho], [TI - 0.08, ci], [SU + 0.24, ho]];
    let p = F[0][1]; for (const [a, b] of F) { if (t < a) break; p = p.clone().lerp(b, sm(a, a + 0.06, t)); } return p; };

  // ================================================================ LA CARA
  const grito = (t, t0, d) => sm(t0 - 0.03, t0 + 0.07, t) * (1 - sm(t0 + d, t0 + d + 0.16, t));
  function cara(t) {
    const f = { abre: 0.10, cejas: 0.25, ceno: 0.35, ojoAbre: 0.35, dolor: 0.20 }, add = (k, o) => { k = cl(k); if (k > 0) for (const n of new Set([...Object.keys(f), ...Object.keys(o)])) f[n] = mx(f[n] || 0, o[n] || 0, k); };
    const NO = u => ({ abre: 0.60, ancha: 0.10, u: 0.22 * u, cejas: 0.05, ceno: 0.95, ojoAbre: 0.55, eleva: 0.10, cuello: 0.55 }), firme = { abre: 0.05, ancha: 0.08, ceno: 0.75, cejas: 0.05, ojoAbre: 0.30, cierra: 0.10, cuello: 0.15 };
    add(sm(A0, AG, t), { abre: 0.26, ancha: 0.15, ceno: 0.60, cejas: 0.35, ojoAbre: 0.75, cuello: 0.3 });                                       // ¡que lo toca!
    add(sm(AG + 0.1, AG + 0.3, t), firme); add(grito(t, NO1, 0.34), NO(sm(NO1 + 0.05, NO1 + 0.22, t))); add(grito(t, NO2, 0.26), NO(sm(NO2 + 0.05, NO2 + 0.20, t)));
    add(tramo(t, BARB, SUELO + 0.1, 0.12, 0.2), { abre: 0.16, ancha: 0.12, ceno: 0.65, cejas: 0.30, ojoAbre: 0.40, eleva: 0.10 }); add(tramo(t, SUELO, PA - 0.1, 0.15, 0.2), { abre: 0.12, ceno: 0.60, cejas: 0.45, ojoAbre: 0.35, dolor: 0.15 });
    add(sm(PA, QUI, t), { abre: 0.08, ceno: 0.45, cejas: 0.35, ojoAbre: 0.35 });
    add(sm(B1 - 0.2, B1, t), { abre: 0.06, ceno: 0.50, cejas: 0.15, ojoAbre: 0.20, entorna: 0.10, cierra: 0.05 });                               // concentrado
    const ap = Math.max(tramo(t, P1 + 0.04, P1 + 0.20, 0.08, 0.14), tramo(t, P2 + 0.04, P2 + 0.20, 0.08, 0.14)); add(0.9 * ap, { ceno: 0.80, cierra: 0.35, ancha: 0.15, entorna: 0.25, cuello: 0.25 });
    add(tramo(t, AIRE + 0.04, G0 - 0.16, 0.16, 0.14), { abre: 0.17, u: 0.20, ceno: 0.35, cejas: 0.35, ojoAbre: 0.30 });                          // aire
    add(tramo(t, G0, G1, 0.12, 0.12), { ceno: 0.65, entorna: 0.30, cierra: 0.20, ancha: 0.05 });                                                // apunta
    add(sm(G1 + 0.02, G1 + 0.18, t), { abre: 0.12, ceno: 0.60, cejas: 0.15, ojoAbre: 0.35 });
    add(sm(TI - 0.02, SU, t), { abre: 0.10, ancha: 0.42, eleva: 0.28, ceno: 1.0, entorna: 0.45, dolor: 0.10, cuello: 0.85 });                    // los dientes apretados
    add(sm(SU + 0.10, SU + 0.24, t), { abre: 0.40, ancha: 0.36, eleva: 0.20, ceno: 0.95, entorna: 0.30, cuello: 0.95 });                          // le sale la voz
    add(sm(SU + 0.46, SU + 0.68, t), { abre: 0.30, ancha: 0.26, ceno: 0.10, cejas: 0.60, ojoAbre: 0.40, cuello: 0.15, sonrie: 0.65 });            // «¡bien!»
    add(sm(SU + 0.92, SU + 1.15, t), { abre: 0.16, ancha: 0.14, cejas: 0.35, ojoAbre: 0.20, sonrie: 0.45 }); return f;
  }

  // ================================================================
  function mio(t) {
    const r = hz(t, KQ), v = pertiga(t), B = deV(v), w = on(t, 5, 0.17), re = Math.sin(t * 1.9), viv = 1 - tramo(t, AG - 0.1, AG + 0.3, 0.1, 0.2), sac = pega(t, NO2 + 0.05, 0.10, 0.05) - 0.8 * pega(t, NO2 + 0.19, 0.10, 0.05) + 0.7 * pega(t, NO2 + 0.33, 0.12, 0.05);      // sac: le sacude dos veces
    const gn = grito(t, NO1, 0.30) + grito(t, NO2, 0.22), bar = pega(t, BARB + 0.10, 0.16, 0.09) + 0.8 * pega(t, BARB + 0.40, 0.16, 0.09), ap1 = pega(t, P1 + 0.12, 0.14, 0.06), ap2 = pega(t, P2 + 0.12, 0.14, 0.06), qu = pega(t, QUI, 0.18, 0.09) + 0.8 * pega(t, QUI + 0.34, 0.18, 0.09), jad = sm(SU + 0.6, SU + 0.9, t) * Math.sin((t - SU) * 9.5);
    const q = { x: BQ.x + r[0] + 0.007 * w * viv + 0.018 * sac, z: BQ.z + r[1], yaw: (r[2] + 1.5 * sac) * GR, y: BQ.alto + yCad - r[3] + 0.003 * re * viv - 0.006 * (ap1 + ap2), pel: [r[4], r[5], r[6] + 0.010 * w * viv], tro: [r[7] + 0.012 * re * viv - 0.05 * sac + 0.03 * qu + 0.016 * jad + 0.02 * (ap1 + ap2), r[8] + 0.03 * (ap1 - ap2), r[9] - 0.012 * w * viv],
      cab: [r[10] - 0.05 * gn - 0.16 * bar + 0.06 * qu - 0.012 * jad, r[11] - 0.06 * bar, r[12] + 0.05 * gn], pies: { L: X.pieEn('L'), R: X.pieEn('R') }, rods: [], mira: MIRA,
      L: izquierda(t, r, B), R: [[1, mano('R', B, [r[19], r[20] - 0.20 * ap2, r[21]], r.slice(22, 25), 0.9 * tramo(t, P2 - 0.10, P2 + 0.08, 0.10, 0.07))]] };
    return { q, cara: cara(t), foco: foco(t), visera: 1, botas: X.botasTablero, coloca: () => (t < A0 + 0.21 ? X.pertigaEnMano('R') : X.mete(PE, B.M())) };
  }
  return { pon: t => mio(t), tiempos: q0, mio, pertiga, dbg: { KQ, KP, err: () => [AP.L.err(), AP.R.err(), H.err.L], entra, desde, C0, CIN1, K0, K1, prueba: (r, v) => { const B = deV(v), q = { x: BQ.x + r[0], z: BQ.z + r[1], yaw: r[2] * GR, y: BQ.alto + yCad - r[3], pel: r.slice(4, 7), tro: r.slice(7, 10), cab: r.slice(10, 13), pies: { L: X.pieEn('L'), R: X.pieEn('R') }, rods: [], mira: null, L: [[1, mano('L', B, r.slice(13, 16), r.slice(16, 19), 0)]], R: [[1, mano('R', B, r.slice(19, 22), r.slice(22, 25), 0)]] }; C.pon(P, q, 0); return q; } } };
}
