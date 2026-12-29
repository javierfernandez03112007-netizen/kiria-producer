// LA VETERANA, parte A: llega corriendo con la alfombra bajo el brazo y la maneta en la mano, busca hueco por debajo y por encima del brazo del hombre y no lo hay; deja el rollo; y, cuando él sale, dos pasos a la alfombra y mide: ¡aún pasa corriente! (PLAN_ESCENA.md, 7.4)
//   parteLlega(X) → { pon(t, s) → E } (E: cabecera de veterana.js)     GOLPES(TB) → lo que suena
// Todo cuelga de TB con márgenes con nombre. Los pies van clavados: la carrera la da C.camino/C.marcha y, desde que para, una lista de pasos (PASOS).
import { sitio, cl, mx, sm, GR, TAU, on, pega, tramo } from './actor.js';
import { kf, hz, pr, eO } from './estado.js';

// ---------------------------------------------------------------- lo que suena (los apoyos de la carrera están medidos respecto a «frena»; la carrera dura siempre lo mismo)
const APOYOS = [-1.01, -0.75, -0.49, -0.29, -0.11];
const FRENAZO = 0.42, CLAC = 0.0, PATADA = 0.08;                                   // cuánto antes de «frena» empieza a clavar los pies · la pinza se cierra justo en «cierra» · la bota da en el rollo (= tiende[0])
export const GOLPES = TB => ({ pisadas: APOYOS.map(a => TB.frena + a), frenazo: TB.frena - FRENAZO + 0.10, tienta: [TB.busca[0] + 0.04, TB.busca[1] + 0.02], rollo: TB.rollo[1] - 0.02, patada: TB.vaPinza[0] + PATADA, pasos: [TB.vaPinza[0] + PATADA + 0.42, TB.vaPinza[1] - 0.03], clac: TB.cierra + CLAC });

export function parteLlega(X) {
  const { TB, V, SIT, S, C, P, H, AM, AZ, PZ, KA, N, THREE, yCad, kH } = X, Q4 = THREE.Quaternion, UP = V(0, 1, 0), v3 = a => V(a[0], a[1], a[2]), n3 = (x, y, z) => V(x, y, z).normalize();
  const F = TB.frena, B1 = TB.busca[0], B2 = TB.busca[1], RI = TB.rinde, RO1 = Math.max(TB.rollo[1], RI + 1.1), RO0 = Math.max(TB.rollo[0], RI + 0.62, RO1 - 1.1), W0 = TB.vaPinza[0], W1 = TB.vaPinza[1], CI = TB.cierra, NI = TB.niega, AB = TB.abre;
  const CAMBIA = Math.min(RO1 + 1.6, W0 - 1.2);                      // fuera de cuadro: la maneta al cinturón y la pinza a la mano
  const VU1 = Math.min(B1 + 0.36, B2 - 0.14);                         // la mano ya ha vuelto del primer intento

  const PRI = cl((B2 - B1) / 0.56, 0.6, 1);                             // si la voz junta los dos intentos, se agacha menos y aguanta menos abajo

  // ================================================================ los sitios. PARA: a la izquierda de su mano en el cable, para no taparla y que se le vea el perfil
  const PARA = { x: -1.30, z: 0.62, yaw: 101 }, dir = [Math.sin(PARA.yaw * GR), Math.cos(PARA.yaw * GR)], atras = d => [PARA.x - dir[0] * d, PARA.z - dir[1] * d];
  const CARRERA = C.camino([[F - 1.30, ...atras(4.0)], [F - FRENAZO, ...atras(0.80)], [F - 0.22, ...atras(0.24)], [F, ...atras(0)]], P.info.H), FIN = C.marcha(P, CARRERA, F), quita = f => ({ x: f.x, z: f.z, yaw: f.yaw, th: 0, alza: 0, holg: 0, y: 0 });
  const F0 = { L: quita(FIN.pies.L), R: quita(FIN.pies.R) }, BR = sitio({ x: -1.31, z: 0.48, yaw: 92 }), BW = sitio({ x: -1.24, z: 0.50, yaw: 72 }), PF = X.enPinza(AB).q;
  const FL = { L: F0.L, R: { ...F0.R, x: F0.R.x + 0.36 * dir[0], z: F0.R.z + 0.36 * dir[1] + 0.02, yaw: 88 * GR } }, FN = { L: { ...F0.L, x: F0.L.x + 0.15, z: F0.L.z + 0.06, yaw: 74 * GR }, R: { ...F0.R, x: F0.R.x + 0.16, z: F0.R.z + 0.05, yaw: 48 * GR } };
  const FB = N.pies(BR, 0.15, 0.10, 0.12, -0.15, -0.16, -0.10), FW = N.pies(BW, 0.12, 0.05, 0.15, -0.13, -0.05, -0.30), KI = W0 + PATADA, FP = PF.pies;
  // [cuándo, cuánto, qué pie, a dónde, altura]
  const PASOS = [[B1 - 0.21, 0.20, 'R', FL.R, 0.07], [RI + 0.02, 0.30, 'R', FN.R, 0.05], [RI + 0.30, 0.24, 'L', FN.L, 0.04], [RO0 - 0.02, 0.26, 'L', FB.L, 0.06], [RO0 + 0.20, 0.26, 'R', FB.R, 0.06], [RO1 + 0.45, 0.34, 'R', FW.R, 0.06], [RO1 + 0.75, 0.34, 'L', FW.L, 0.06], [W0 + 0.47, 0.38, 'R', FP.R, 0.13]];
  // LA PATADA: [x, z, rumbo, talón-punta, alza]: atrás · da en el rollo · lo acompaña sin alcanzarlo · y pisa ya en la goma
  const COZ = [[KI - 0.26, [FW.L.x, FW.L.z, FW.L.yaw, 0, 0]], [KI - 0.09, [FW.L.x - 0.15, FW.L.z + 0.01, 80 * GR, -0.55, 0.11]], [KI, [-1.09, 0.41, 86 * GR, -0.10, 0.055]], [KI + 0.10, [-0.76, 0.40, 84 * GR, 0.22, 0.10]], [KI + 0.21, [-0.56, 0.38, 60 * GR, 0.26, 0.13]], [KI + 0.42, [FP.L.x, FP.L.z, FP.L.yaw, 0, 0.006]]];
  const coz = t => { const [x, z, yaw, th, y] = hz(t, COZ); return { x, z, yaw, th, alza: 0, holg: 0, y: Math.max(0, y) }; };
  const pisa = (t, s) => { if (s === 'L' && t > COZ[0][0]) return t < KI + 0.42 ? coz(t) : FP.L; let a = F0[s]; for (const [t0, d, z, f, h] of PASOS) { if (z !== s) continue; const k = pr(t, t0, d); if (k <= 0) break; if (k < 1) return { ...C.paso(a, f, k, h), y: mx(a.y || 0, f.y || 0, k) }; a = f; } return a; };
  // de puntillas: la bota gira sobre la punta (no se mueve del sitio)
  const punti = (f, k) => (k > 0.001 ? { ...f, th: (f.th || 0) - k, y: (f.y || 0) - 0.012 * Math.min(1, 2.5 * k) } : f);

  // ================================================================ el cuerpo, de clave en clave: [x, z, yaw°, cuánto baja la cadera, cadera ×3, tronco ×3]
  const E0 = [PARA.x, PARA.z, PARA.yaw, -0.016, 0, 0, 0, 0, 0, 0];
  const CUERPO = [[F, E0], [B1 - 0.02, [-1.33, 0.53, 95, 0.33 * PRI, 0.20, 0.10, 0.02, 0.34, 0.20, -0.04]], [B1 + 0.18 * PRI, [-1.31, 0.52, 95, 0.36 * PRI, 0.21, 0.12, 0.02, 0.38, 0.24, -0.06]], [VU1, [-1.36, 0.60, 94, 0.12, 0.04, 0.02, 0, 0.10, -0.06, 0.02]],
    [B2 + 0.02, [-1.24, 0.52, 95, -0.050, 0.05, 0.14, -0.02, 0.16, 0.26, 0.04]], [B2 + 0.20, [-1.23, 0.51, 95, -0.062, 0.05, 0.16, -0.02, 0.19, 0.28, 0.06]], [B2 + 0.44, [-1.25, 0.61, 88, 0.045, 0, 0, 0, -0.02, -0.02, 0]],
    [RI + 0.12, [-1.22, 0.65, 80, 0.005, -0.01, 0, 0.01, -0.06, 0, 0.01]], [RI + 0.54, [-1.14, 0.68, 63, 0.042, 0.02, -0.02, 0.03, 0.10, -0.06, -0.03]], [RO0, [-1.15, 0.66, 68, 0.040, 0.02, 0, 0.02, 0.10, 0, -0.02]], [RO0 + 0.45, [BR.x, BR.z, 92, 0.20, 0.10, 0, 0, 0.30, 0, 0]], [RO1 - 0.04, [BR.x + 0.03, BR.z, 92, 0.40, 0.24, 0.05, 0, 0.52, 0.10, 0.06]], [RO1 + 0.08, [BR.x + 0.03, BR.z, 92, 0.39, 0.24, 0.05, 0, 0.50, 0.10, 0.06]],
    [RO1 + 0.60, [BR.x, BR.z, 88, 0.05, 0.02, 0, 0, 0.10, 0, 0]], [RO1 + 1.10, [BW.x, BW.z, 72, 0.025, 0.01, 0, 0.02, 0.04, 0, -0.02]], [KI - 0.30, [BW.x, BW.z, 72, 0.025, 0.01, 0, 0.02, 0.04, 0, -0.02]], [KI - 0.08, [BW.x - 0.02, BW.z + 0.05, 66, 0.060, 0.05, -0.14, -0.05, 0.10, 0.16, 0.02]], [KI + 0.12, [BW.x + 0.20, BW.z - 0.03, 70, 0.050, -0.08, 0.16, -0.05, -0.02, -0.14, 0.03]]];
  const PFv = [PF.x, PF.z, PF.yaw / GR, yCad - PF.y, ...PF.pel, 0, PF.tro[1], PF.tro[2]];
  CUERPO.push([KI + 0.44, [-0.74, 0.37, 26, 0.085, 0.05, -0.04, 0.02, 0.10, -0.10, 0.04]], [W1 + 0.02, PFv]);

  // ================================================================ la derecha: por dónde va la maneta (centro del asa, hacia dónde apunta). El hombre: hombro [−0,48, 1,49, 0,12], codo [−0,63, 1,31, 0,01], mano [−0,92, 1,17, −0,12]
  const ABAJO = [-0.815, 0.925, 0.270, 0.66, 0.30, -0.70], ARRIBA = [-0.790, 1.640, 0.330, 0.72, 0.02, -0.66];
  const MANETA = [[F - 0.02, [-0.95, 1.08, 0.70, 0.96, 0.05, -0.26]], [B1 - 0.06, [-0.93, 0.92, 0.46, 0.85, 0.15, -0.50]], [B1 + 0.06, ABAJO], [B1 + 0.16 * PRI, [ABAJO[0] + 0.035, ABAJO[1] + 0.015, ABAJO[2] - 0.010, 0.70, 0.42, -0.60]], [VU1, [-1.12, 1.22, 0.62, 0.80, 0.50, -0.30]],
    [B2 + 0.04, ARRIBA], [B2 + 0.19, [ARRIBA[0] + 0.035, ARRIBA[1] + 0.012, ARRIBA[2] - 0.012, 0.66, -0.16, -0.70]], [B2 + 0.44, [-1.00, 1.36, 0.72, 0.85, 0.40, -0.30]], [RI + 0.24, [-0.97, 1.18, 0.80, 0.92, 0.20, -0.10]]];
  // la maneta en el punto y hacia donde toca, sin doblar la muñeca más de TOPE: si no llega, cede el giro, no el sitio
  const TOPE = 0.80, tienta = (t, codo, o) => (P, s) => { const m = kf(t, MANETA), p = V(m[0], m[1], m[2]), D = n3(m[3], m[4], m[5]); let d = D; for (let i = 0; i < 4; i++) { const L = UP.clone().addScaledVector(d, -d.y).normalize(); AM.lleva(p, AM.qMano(V(0, 0, 0).crossVectors(L, d), L), codo, i ? {} : o)(P, s); const f = P._local('wrist.R').sub(P._local('lowerarm01.R')).normalize().applyAxisAngle(UP, P.G.rotation.y), a = f.angleTo(d); if (a <= TOPE + 0.01) break; d = f.clone().lerp(d, Math.sin(TOPE) / (Math.sin(TOPE) + Math.sin(Math.max(0.01, a - TOPE)))).normalize(); } };
  const conMano = (A, f) => (P, s) => { f(P, s); A.reparte(); A.cierra(P, 0); }, conPuno = f => conMano(AM, f);       // los dedos, alrededor del asa de la maneta
  const correD = (c, am) => { const al = -0.05 - 0.42 * c * am; return conPuno(H.dirs({ ua: [0.26, -Math.cos(al), Math.sin(al)], la: [-0.06, -Math.cos(al + 1.35), Math.sin(al + 1.35)], dir: [-0.08, -Math.cos(al + 1.45), Math.sin(al + 1.45)], pal: [-1, 0, 0.05], hombro: [0, 0.10 * c * am, 0.05] })); };
  const cae = (en = 0) => conPuno(H.dirs({ ua: [0.20, -1, 0.06], la: [0.10, -1, 0.42], dir: [0.06, -1, 0.42], pal: [-1, 0, 0.0], hombro: [0, 0, en] }));

  // ================================================================ la izquierda y el rollo: apretado entre el brazo y las costillas, la mano por debajo
  const REPO = { c: V(0.232, 1.128, -0.025), e: n3(0.10, -0.16, 1) }, eTor = V(0, 1.09, 0.013);
  const enTorax = v => { const q = P._qCuerpo('spine02'); return P._local('spine02').add(v.clone().sub(eTor).multiplyScalar(1).applyQuaternion(q)); }, giraTor = v => v.clone().applyQuaternion(P._qCuerpo('spine02'));
  const SUELO = V(SIT.ALFOMBRA.x - SIT.ALFOMBRA.ancho / 2, KA.enRollo.r, SIT.ALFOMBRA.z), kSuelo = t => [sm(RO0 + 0.22, RO0 + 0.80, t), sm(RO0 + 0.45, RO1 - 0.02, t)];      // sale de debajo del brazo · baja al suelo
  function rollo(t) {                                                // { p, e } del mundo
    const p = N.deB(enTorax(REPO.c)), e = giraTor(REPO.e).applyAxisAngle(UP, P.G.rotation.y), [a, b] = kSuelo(t); if (a <= 0) return { p, e }; const [mx1, mz1] = C.del(BR, 0.02, 0.36), M1 = V(mx1, 0.78, mz1); p.lerp(M1, a).lerp(SUELO, b); p.x -= 0.05 * Math.sin(Math.PI * b); return { p, e: e.lerp(V(0, 0, 1), Math.max(a, b)).normalize() };
  }
  const abraza = H.en({ c: () => enTorax(REPO.c).add(giraTor(REPO.e).multiplyScalar(0.290)).add(giraTor(V(0.030, -0.050, 0))), dir: () => giraTor(V(-0.42, 0.02, 1)), pal: () => giraTor(V(-0.55, 1, 0)), codo: V(0.75, -0.75, -0.65), puno: 0.42, tope: 0.7, hombro: [0, 0, 0.02] });
  const deposita = t => H.en({ c: () => N.aB(rollo(t).p.add(V(0, KA.enRollo.r + 0.004, 0))), dir: () => N.aB(rollo(t).p.add(V(1, -0.45, 0))).sub(N.aB(rollo(t).p)), pal: V(0, -1, 0.1), codo: V(0.8, -0.3, -0.4), puno: 0.45 });
  const sueltoL = H.dirs({ ua: [0.26, -1, 0.10], la: [0.12, -0.75, 0.75], dir: [0.05, -0.5, 0.85], pal: [-0.85, -0.2, 0.1], puno: 0.32 }), equilibra = H.dirs({ ua: [0.60, -1, -0.22], la: [0.10, 0.12, 1], dir: [-0.05, 0.22, 1], pal: [-0.35, -1, 0.1], puno: 0.22, hombro: [0, 0, 0.10] });       // sueltoL: la misma de X.enPinza · equilibra: el brazo se abre al dar la patada

  // ================================================================ la pinza: del pecho al cable. Entra por donde mira su cuerpo (de abajo hacia arriba) y se cierra
  const wP = PZ.AGARRE.R.deMundo(PZ.EN_CABLE.M), zP = V(0, 0, 0).setFromMatrixColumn(PZ.EN_CABLE.M, 2), CODO = V(...PZ.POSTURA.codo);
  const abreP = t => sm(W1 - 0.42, W1 - 0.18, t) * (1 - sm(CI - 0.05, CI + 0.035, t));
  const EJY = V(0, 1, 0), sitioPinza = t => {      // marco de la pieza que agarra AZ (mundo). Mientras el cuerpo gira y llega, la pinza va con él (misma postura vista desde ella: la muñeca no se tuerce); al plantarse, los dos sitios son el mismo
    const e = kf(t, CUERPO), g = new THREE.Quaternion().setFromAxisAngle(EJY, (e[2] - PFv[2]) * GR), p = wP.p.clone().addScaledVector(zP, 0.100 * (1 - sm(W1 + 0.0, CI - 0.04, t)));
    return { p: p.sub(V(PFv[0], 0, PFv[1])).applyQuaternion(g).add(V(e[0], 0, e[1])), q: g.multiply(wP.q) }; };
  const llevaP = conMano(AZ, H.dirs({ ua: [0.32, -1, 0.04], la: [0.34, -0.30, 1], dir: [0.30, -0.15, 1], pal: [-1, -0.35, 0.25] }));

  // ================================================================ la mirada: la CABEZA (sin torcerse tanto como los ojos: que se le vea la cara) y los OJOS
  const j = S.nov(RI + 0.2), JOVEN = V(j.x, SIT.BANQUETA.alto + 1.62, j.z), HOMBRE = V(-0.33, 1.60, 0.18), HUECO = V(-0.52, 1.22, -0.50), COBRE = v3(SIT.PELADO.p), FUS = V(SIT.FUSIBLE.x[1], SIT.FUSIBLE.y, SIT.FUSIBLE.z), LCD = X.LCD, QUIEN = V(-1.85, 1.64, 2.15), LEE = V(-1.05, 1.17, 0.34);      // QUIEN: el joven, que ya viene por la izquierda del dron · LEE: la cabeza no baja del todo a la cifra (lo hacen los ojos): si no, el casco tapa la cara
  const NO1 = Math.min(0.9, AB - NI - 0.16), VE = NI + 0.10, VL = Math.max(NI + 0.66 * (AB - NI), AB - 0.38);
  const CABEZA = [[-9, V(-0.25, 1.50, 0.40)], [F - 0.10, V(-0.35, 1.38, 0.36), 0.22], [B1 - 0.20, V(-0.45, 1.12, 0.58), 0.24], [B1 + 0.20, V(-0.70, 1.30, 0.40), 0.16], [B2 - 0.20, V(-0.40, 1.42, 0.72), 0.26], [B2 + 0.24, V(-0.55, 1.32, 0.50), 0.20], [RI - 0.04, V(JOVEN.x - 0.10, JOVEN.y - 0.02, JOVEN.z + 0.60), 0.30], ...(RO0 > RI + 1.3 ? [[RI + 1.0, HOMBRE, 0.4]] : []), [RO0 - 0.16, V(-0.70, 0.60, 0.70), 0.40], [RO1 + 0.20, HOMBRE, 0.5], [KI - 0.36, V(-0.60, 0.30, 0.45), 0.24], [KI + 0.06, V(-1.10, 1.50, 0.40), 0.34], [W1 - 0.10, V(-1.05, 1.14, 0.22), 0.26], [CI + 0.02, LEE, 0.25], [NI + 0.02, QUIEN, 0.34], [VL, LEE, 0.36]];
  const OJOS = [[-9, FUS], [F + 0.02, HUECO], [B1 + 0.18, COBRE], [B2 - 0.24, FUS], [B2 + 0.22, V(-0.62, 1.40, 0.05)], [RI - 0.08, JOVEN], [RO0 - 0.24, SUELO], [RO1 + 0.10, HOMBRE], [KI - 0.42, V(-0.70, 0.06, 0.42)], [KI + 0.14, COBRE], [W1 - 0.05, wP.p], [CI - 0.02, LCD], [NI - 0.05, QUIEN], [VL - 0.05, LCD]];
  const foco = t => { let p = OJOS[0][1].clone(); for (const [t0, q] of OJOS) { if (t <= t0) break; p.lerp(q, sm(t0, t0 + 0.09, t)); } return p; };
  const niegaR = t => { const u = t - (RI + 0.12); return u < 0 ? 0 : Math.sin(TAU * 1.75 * u) * tramo(t, RI + 0.10, RI + 0.62, 0.14, 0.26); }, niegaP = t => { const u = t - (NI + 0.04); return u < 0 ? 0 : -Math.sin(TAU * 2.5 * u) * tramo(t, NI + 0.02, NI + NO1 - 0.26, 0.12, 0.26); };

  // ================================================================ la cara
  function cara(t) {
    const esf = 1 - sm(F + 0.1, F + 0.5, t), b1 = tramo(t, B1 - 0.16, B1 + 0.16, 0.16, 0.12), uy = Math.max(tramo(t, B1 + 0.17, VU1 + 0.02, 0.06, 0.20), 0.9 * tramo(t, B2 + 0.21, B2 + 0.42, 0.06, 0.20)), b2 = tramo(t, B2 - 0.14, B2 + 0.18, 0.16, 0.12), ri = sm(RI - 0.06, RI + 0.18, t) * (1 - sm(RO0, RO0 + 0.4, t)), so = tramo(t, RI + 0.08, RI + 0.34, 0.16, 0.24);
    const mide = tramo(t, W0 + 0.2, TB.amp + 0.02, 0.4, 0.14), sube = sm(TB.amp + 0.08, TB.amp + 0.34, t) * (1 - sm(NI + 0.02, NI + 0.30, t)), no = sm(NI, NI + 0.20, t) * (1 - sm(AB - 0.28, AB, t)), fin = sm(AB - 0.28, AB, t);
    return { abre: 0.16 * esf * (0.6 + 0.4 * Math.sin(t * TAU * 2.6)) + 0.05 * b2 + 0.14 * uy + 0.13 * so + 0.13 * sube, ancha: 0.06 * esf + 0.10 * uy - 0.10 * so - 0.10 * no, u: 0.16 * so, cejas: 0.55 * uy + 0.45 * ri + 1.15 * sube + 0.30 * no + 0.25 * b2, dolor: 0.15 * uy + 0.42 * ri + 0.35 * no, ceno: 0.40 * esf + 0.55 * b1 + 0.30 * b2 + 0.45 * mide + 0.42 * no * (1 - fin) + 0.35 * fin, ojoAbre: 0.10 * esf + 0.35 * b1 + 0.70 * uy + 0.85 * sube + 0.25 * b2, entorna: 0.12 * b1 + 0.25 * mide + 0.10 * no + 0.15 * fin, cierra: 0.30 * no, sonrie: -0.45 * ri - 0.55 * no,
      parpado: Math.max(...[F + 0.05, VU1, RI + 0.02, RI + 0.60, CI - 0.10, NI + 0.05, VL + 0.06].map(q => Math.max(0, 1 - Math.abs(t - q) / 0.075))) };
  }

  // ================================================================ la postura
  function postura(t) {
    let q; const re = Math.sin(t * TAU * mx(0.55, 0.28, sm(RI, RI + 1.5, t))), fre = sm(F - FRENAZO, F - 0.14, t) * (1 - sm(F - 0.08, F + 0.12, t)), cede = pega(t, F - 0.07, 0.16, 0.13), quieta = sm(F + 0.2, F + 0.6, t), wv = on(t, 9, 0.17) * quieta * (1 - sm(W0 - 0.2, W0 + 0.2, t));
    if (t < F) { q = C.marcha(P, CARRERA, t); const kr = q.est.kr * q.est.km; q.pel = [q.pel[0] + 0.03 * kr, q.pel[1], q.pel[2]]; q.tro = [q.tro[0] + 0.12 * kr, q.tro[1] * 0.8, q.tro[2]]; }
    else { const e = kf(t, CUERPO); q = { x: e[0], z: e[1], yaw: e[2] * GR, y: yCad - e[3], pel: e.slice(4, 7), tro: e.slice(7, 10), cab: [0, 0, 0], pies: { L: pisa(t, 'L'), R: pisa(t, 'R') }, rods: [] }; }
    const pu = 0.36 * sm(B2 - 0.16, B2 + 0.03, t) * (1 - sm(B2 + 0.20, B2 + 0.42, t)), ag = 0.55 * sm(B1 - 0.14, B1 + 0.02, t) * (1 - sm(B1 + 0.18 * PRI, VU1, t)), ro = 0.8 * sm(RO0 + 0.35, RO1 - 0.1, t) * (1 - sm(RO1 + 0.1, RO1 + 0.45, t)); if (pu > 0.001 || ag > 0.001 || ro > 0.001) q.pies = { L: punti(q.pies.L, 1.2 * pu + ag), R: punti(q.pies.R, 0.85 * pu + ro) };
    const osc = cl(1 - sm(AB - 0.35, AB, t)) * sm(CI, CI + 0.3, t);
    // clava los pies y el cuerpo sigue: primero se echa atrás, luego se vence · vive: respira, cambia el peso · «clac»
    q.y -= 0.070 * fre + 0.062 * cede; q.x += dir[0] * 0.075 * cede + 0.010 * wv - 0.010 * osc * sm(NI, NI + 0.3, t); q.z += dir[1] * 0.075 * cede + 0.006 * wv; q.pel = [q.pel[0] - 0.12 * fre + 0.06 * cede, q.pel[1], q.pel[2] + 0.018 * wv]; const no = niegaR(t), np = niegaP(t), susp = tramo(t, RI - 0.10, RI + 0.10, 0.18, 0.30);
    q.tro = [q.tro[0] - 0.27 * fre + 0.23 * cede + 0.014 * re - 0.05 * susp + 0.030 * osc * tramo(t, CI + 0.05, NI - 0.10, 0.25, 0.30) - 0.03 * pega(t, CI, 0.08, 0.04) - 0.045 * osc * sm(NI, NI + 0.25, t), q.tro[1] + 0.05 * no + 0.03 * np, q.tro[2] - 0.022 * wv];
    q.cab = [q.cab[0] + 0.10 * fre - 0.08 * cede - 0.10 * sm(KI, KI + 0.2, t) + 0.05 * ag - 0.05 * sm(NI, NI + 0.2, t) * osc, q.cab[1] + 0.20 * no + 0.30 * np, (q.cab[2] || 0) + 0.10 * tramo(t, B1 - 0.05, B1 + 0.16, 0.16, 0.14) - 0.06 * tramo(t, RI + 0.1, RO0 - 0.2, 0.3, 0.3) + 0.05 * osc * sm(NI, NI + 0.3, t)]; q.mira = CABEZA;
    // ---- la derecha: maneta (corre · tienta · la baja) o pinza
    const e = t < F ? q.est : null, c = e ? Math.cos(TAU * e.F) * e.km : 0;
    if (t < CAMBIA) { const w = sm(F - 0.06, F + 0.16, t), kb = sm(RI + 0.02, RI + 0.42, t), R = [[1, correD(c, 1)]]; if (w > 0) { const up = tramo(t, B2 - 0.10, B2 + 0.20, 0.16, 0.18); R.push([w, tienta(t, V(-0.75 + 0.30 * up, -1, -0.30 - 0.10 * up), { hombro: [0, 0.22 * tramo(t, B1 - 0.05, B1 + 0.18, 0.12, 0.12) + 0.20 * tramo(t, B2 - 0.05, B2 + 0.20, 0.12, 0.14), 0.05 + 0.20 * tramo(t, B2 - 0.08, B2 + 0.20, 0.14, 0.14)] })]); } if (kb > 0) R.push([kb, cae(0.14 * susp)]); q.R = R; }
    else { const kc = sm(W0 + 0.26, Math.min(W1 + 0.14, CI - 0.08), t), al = PZ.AGARRE.R.capa(AZ, sitioPinza(t), CODO, { hombro: PZ.POSTURA.hombro, abre: abreP(t) }); q.R = kc <= 0 ? [[1, llevaP]] : kc >= 1 ? [[1, al]] : [[1, llevaP], [kc, al]]; }
    // ---- la izquierda: el rollo; luego, libre
    const eq = tramo(t, KI - 0.18, KI + 0.22, 0.20, 0.38), [a] = kSuelo(t), li = sm(RO1 + 0.02, RO1 + 0.45, t); q.L = li >= 1 ? [[1, sueltoL]] : [[1, abraza]]; if (li < 1 && a > 0) q.L.push([a, deposita(Math.min(t, RO1))]); if (li > 0 && li < 1) q.L.push([li, sueltoL]); if (eq > 0) q.L.push([eq, equilibra]);
    return q;
  }
  const BOTAS = X.enPinza(AB).botas;
  return { pon(t, s) {
    if (t >= AB) return X.enPinza(t); let q = postura(t), f = cara(t), fo = foco(t); const kF = sm(AB - 0.30, AB, t);
    if (kF > 0) { const Z = X.enPinza(t); q = { ...C.mez(q, Z.q, kF), pies: Z.q.pies }; }                  // la costura: acaba exactamente en X.enPinza
    return { q, cara: f, foco: fo, visera: 1, botas: t < KI + 0.36 ? [] : BOTAS.map((b, i) => [b[0], b[1], b[2], i ? sm(W0 + 0.78, W0 + 0.86, t) : sm(KI + 0.36, KI + 0.43, t)]), pinza: t < CAMBIA ? null : { abre: abreP(t) }, coloca: () => { if (t < TB.rollo[1]) { const r = rollo(t); X.rolloEn(r.p, r.e); } if (t < CAMBIA) X.manetaEnMano(); else X.pinzaEnMano(); } };
  } };
}
