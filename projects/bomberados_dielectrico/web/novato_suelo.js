// EL JOVEN, parte C: en el suelo. De TB.vaCizalla[0] a TB.pon (y los 0,16 s de costura). PLAN_ESCENA.md, 7.3. TODO es función pura de t; ningún segundo a mano: cada gesto cuelga de TB ± un margen con nombre.
//   tierra(t)   'cizalla' y 'columna': entra con la cizalla abierta, la mete en el cable, aprieta y corta · dos pasos atrás, la cizalla de pie en la derecha (hojas arriba) y mira crecer la columna · silba · su compañera · el único bloque · «¿y eso es todo?»
//   puerta(t)   el empujón a la hoja derecha
//   vuelta(t)   'saluda' y 'trae': entra con la banqueta y la pértiga, nos la ofrece, oye las puertas, se le cae la pantalla, gira y corre; la planta de un golpe → X.plantada
// La herramienta MANDA: se pone en el mundo (o en el marco del cuerpo) y las manos van a sus puños (puno / agarre); al colocarla se cuelga de la mano que la lleva (cuelga), así no hay ni un milímetro entre las dos.
import { agarre } from './epi_electrico.js';
import { cl, mx, sm, GR, TAU, sitio, on, pega, tramo, enMano } from './actor.js';
import { hz, kf, pr } from './estado.js';

// los márgenes (s)
const ENTRA_CZ = 28;                                                                             // de dónde viene la cizalla (grados desde +Z hacia la izquierda): los mangos, de lado a la cámara y con la mano izquierda a 12 cm de la hoja abierta
const ANDA = 1.02, METE = 0.10, PRENSA = 0.12, CIERRE = 0.075, ATRAS = 0.22, PASOS_ATRAS = 0.76;      // lo que tarda en llegar · la boca entra en el cable · aguanta apretando antes de que ceda · los mangos, de golpe · se separa tras cortar · los tres pasos hacia atrás
const LLEGA = 0.78, CABECEO = 0.03, CAE = 0.13, SUELTA_CANTO = 0.13;                              // de fuera de cuadro a plantarse · el cabeceo que baja la pantalla · lo que tarda en caer · la banqueta cae sola los últimos centímetros y la mano pasa por encima del canto
export const GOLPES = TB => ({                                                                    // lo que suena de esta parte
  novEntra: [0.76, 0.50, 0.24, -0.03].map(d => TB.vaCizalla[1] - d), cizallaMete: TB.vaCizalla[1] + 0.02, cizallaAprieta: TB.corta - PRENSA, cizallaCorta: TB.corta, novAtras: [0.24, 0.50, PASOS_ATRAS].map(d => TB.corta + ATRAS + d), silbo: [TB.columna[1] - 0.24, TB.columna[1] + 0.20],
  empujaHoja: TB.cierran, portazo: TB.golpe, novSaluda: [0.19, 0.37, 0.56, LLEGA].map(d => TB.entraN[0] + d), alzaBanqueta: TB.entraN[1] + 0.08, pantallaCae: TB.vaBanqueta[0] + CABECEO + CAE, novCorre: CORRE.map(([a, d]) => TB.vaBanqueta[0] + (a + d) * (TB.pon - TB.vaBanqueta[0])), plantaBanqueta: TB.pon,
});
// la carrera hasta la banqueta: [cuándo sale el pie, lo que tarda, cuál], en fracciones de vaBanqueta[0] → pon
const CORRE = [[0.01, 0.125, 'R'], [0.125, 0.125, 'L'], [0.24, 0.125, 'R'], [0.355, 0.125, 'L'], [0.47, 0.125, 'R'], [0.585, 0.125, 'L'], [0.70, 0.115, 'R'], [0.80, 0.105, 'L'], [0.885, 0.095, 'R']];

export function parteSuelo(X) {
  const { THREE, TB, S, SIT, N, C, P, V, H, AC, CZ, KB, PE, S: E0, yCad, kH, ctx } = X, M4 = THREE.Matrix4, Q4 = THREE.Quaternion, UP = V(0, 1, 0), { NOV, VET, PELADO, BLOQUES: BL, BANQUETA: BQ } = SIT;
  const gir = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k, uni = (x, y, z) => V(x, y, z).normalize(), camara = () => ctx.cam.position.clone();
  const base = b => new M4().makeRotationY(b.yaw).setPosition(b.x, 0, b.z), enB = (b, [la, y, ad]) => { const [x, z] = C.del(b, la * kH, ad * kH); return V(x, y * kH, z); }, aCuerpo = (v, b) => v.clone().applyAxisAngle(UP, -b.yaw);
  const mezM = (A, B, k) => { if (k <= 0) return A; if (k >= 1) return B; const p = V(), q = new Q4(), s = V(), p2 = V(), q2 = new Q4(); A.decompose(p, q, s); B.decompose(p2, q2, s); return new M4().compose(p.lerp(p2, k), q.slerp(q2, k), V(1, 1, 1)); };
  const cuelga = (A, p, q, M) => enMano(A).multiply(new M4().compose(p, q, V(1, 1, 1)).invert()).multiply(M);      // la pieza, donde la lleva la mano DE VERDAD
  // PIES: de un apoyo a otro sin patinar: el talón se levanta sobre la punta antes de salir, cae de talón y se asienta. L = [[sale, dura, { L, R } o pisada, 'L'|'R', { h, pu, ta, giro }], …]
  const pisa = (t, s, F0, L) => { let a = F0[s], tl = -99, ta0 = 0; for (const [t0, d, f, z, o = {}] of L) { if (z !== s) continue; const { h = 0.07, pu = 0.55, ta = 0.12 } = o, b = f[s] || f, asi = 1 - sm(tl, tl + 0.08, t);
      if (t < t0) { const u = sm(t0 - 0.13, t0, t); return { ...a, th: ta0 * asi - pu * u, alza: 0, holg: 0.10 * u }; }
      const k = (t - t0) / d; if (k < 1) { const e = sm(0, 1, k); return { x: mx(a.x, b.x, e), z: mx(a.z, b.z, e), yaw: gir(a.yaw, b.yaw, e), th: mx(-pu, ta, sm(0.08, 0.85, k)), alza: h * Math.sin(Math.PI * Math.pow(k, 0.85)), holg: 0.10 * (1 - sm(0.5, 1, k)) + 0.30 * Math.sin(Math.PI * k) }; }
      a = b; tl = t0 + d; ta0 = ta; } return { ...a, th: ta0 * (1 - sm(tl, tl + 0.08, t)), alza: 0, holg: 0 }; };
  const raiz = (t, K) => { const [x, z, y] = hz(t, K); return { x, z, yaw: y * GR }; };
  // brazos sueltos
  const suelto = (o = {}) => H.dirs({ ua: [0.24, -1, 0.02], la: [0.08, -1, 0.34], dir: [0.02, -1, 0.26], pal: [-0.9, 0, -0.35], puno: 0.32, ...o });
  const cadera = (P, s) => { const g = s === 'L' ? 1 : -1, q = P._qCuerpo('root'), c = P._local('spine05'); return H.en({ c: c.add(V(0.200 * g, -0.015, 0.085).multiplyScalar(kH).applyQuaternion(q)), dir: V(-0.62 * g, -0.45, 0.62), pal: V(-0.80 * g, -0.05, -0.60), codo: V(1.0 * g, -0.15, -0.55), puno: 0.42, tope: 0.8, hombro: [0, -0.05, 0.04] })(P, s); };

  // ================================================================ 1 · LA CIZALLA Y LA COLUMNA
  const A1 = TB.vaCizalla[1], CO = TB.corta, SE = CO + ATRAS, FA = SE + PASOS_ATRAS, C0 = TB.columna[0], C1 = TB.columna[1], GI = TB.gira, UN = TB.uno, CU = TB.caeUno;
  const b1 = sitio(NOV.cizalla), bL = sitio(NOV.lado), dE = V(0.954, 0, -1.092).normalize(), Y1 = NOV.cizalla.yaw, YL = NOV.lado.yaw;
  const lejos = d => ({ x: b1.x - dE.x * d, z: b1.z - dE.z * d, yaw: b1.yaw });
  const KT = [[A1 - ANDA, [lejos(1.45).x, lejos(1.45).z, Y1 + 5]], [A1 - 0.62, [lejos(0.86).x, lejos(0.86).z, Y1 + 5]], [A1 - 0.30, [lejos(0.32).x, lejos(0.32).z, Y1 + 1]], [A1 - 0.06, [lejos(0.05).x, lejos(0.05).z, Y1]], [A1 + 0.12, [b1.x, b1.z, Y1]], [SE - 0.04, [b1.x, b1.z, Y1]], [SE + 0.26, [mx(b1.x, bL.x, 0.36), mx(b1.z, bL.z, 0.28), 113]], [SE + 0.52, [mx(b1.x, bL.x, 0.80), mx(b1.z, bL.z, 0.74), 68]], [FA + 0.04, [bL.x, bL.z, YL]], [FA + 0.4, [bL.x, bL.z, YL]]];
  const FZ = N.pies(b1, 0.150, 0.170, 0.14, -0.150, -0.215, -0.42), bM = { x: mx(b1.x, bL.x, 0.55), z: mx(b1.z, bL.z, 0.52), yaw: 92 * GR }, FM = N.pies(bM, 0.13, 0.02, 0.10, -0.150, -0.06, -0.40), FL = N.pies(bL, 0.145, 0.055, 0.22, -0.155, -0.065, -0.34);
  const PT = [[A1 - 1.04, 0.28, N.pies(lejos(0.78), 0.10, 0.10, 0.08, -0.10, 0.10, -0.08), 'R'], [A1 - 0.78, 0.28, N.pies(lejos(0.36), 0.11, 0.10, 0.08, -0.1, 0.1, -0.1), 'L'], [A1 - 0.52, 0.28, FZ, 'R'], [A1 - 0.25, 0.28, FZ, 'L', { h: 0.05, ta: 0.16 }], [SE, 0.24, FM, 'R', { h: 0.05, ta: -0.10, pu: 0.35 }], [SE + 0.22, 0.28, FL, 'L', { h: 0.06, ta: -0.08, pu: 0.35 }], [SE + 0.48, 0.28, FL, 'R', { h: 0.05, ta: -0.06, pu: 0.35 }]], F00 = N.pies(lejos(1.30), 0.1, 0.15, 0.08, -0.1, -0.35, -0.08);
  // la cizalla: en el cable (marco del mundo), y de ahí al marco del cuerpo para llevarla andando
  const CP = V(...PELADO.p), CE = V(...PELADO.eje), DES = V(CP.x - Math.sin(ENTRA_CZ * GR), CP.y, CP.z + Math.cos(ENTRA_CZ * GR)), MC = CZ.coloca(CP, CE, DES), ZC = V(0, 0, 0).setFromMatrixColumn(MC, 2), RC = base(b1).invert().multiply(MC), ABIERTA = CZ.toca(0.0170) || 0.8, TOCA = CZ.toca(PELADO.r), GIT = 0.40;      // GIT: lo que tuerce el tronco hacia el cable para que la cámara le vea de lado y los hombros queden de frente a la cizalla
  const abre = t => { if (t < A1 + METE) return mx(ABIERTA, ABIERTA * 0.97, sm(A1 - 0.4, A1, t)); if (t < CO) return mx(ABIERTA * 0.97, TOCA, sm(A1 + METE, CO - PRENSA, t)) - 0.05 * TOCA * sm(CO - PRENSA, CO, t); const u = cl((t - CO) / CIERRE); return 0.95 * TOCA * (1 - u * u * (1.5 - 0.5 * u)); };
  // de pie en la derecha, como un bastón de mando: las hojas arriba, la palma hacia dentro, el pulgar hacia las hojas
  const bastonDe = (la, y, ad, z = [-0.10, 1, 0.16]) => { const Z = uni(...z), Yv = V(0.20, 0, -1), X0 = V(0, 0, 0).crossVectors(Yv, Z).normalize(), Y2 = V(0, 0, 0).crossVectors(Z, X0), M = new M4().makeBasis(X0, Y2, Z), h = V(-0.068, 0, -0.5).applyMatrix4(M); return M.setPosition(V(la, y, ad).multiplyScalar(kH).sub(h)); };
  const BA = bastonDe(-0.300, 1.030, 0.330), BA2 = bastonDe(-0.300, 1.055, 0.340, [-0.16, 1, 0.10]), SUBE = bastonDe(-0.150, 1.030, 0.400, [-0.02, 0.80, 0.62]);
  const codoZ = { L: V(0.559, -0.251, 0.01).applyAxisAngle(UP, GIT), R: V(-0.90, -0.30, 0).applyAxisAngle(UP, GIT) }, codoB = V(-0.62, -1, -0.35);
  const cimaDe = t => BL.lado * Math.max(1.5, S.bloques(Math.min(t, TB.recoge - 0.01)).n);
  let UZ = null;
  function tierra(t) {
    const b = raiz(t, KT), k0 = sm(SE - 0.06, SE + 0.24, t), k1 = sm(SE + 0.14, SE + 0.58, t), re = Math.sin(t * TAU * 0.30), vai = on(t, 5, 0.21), anda = 1 - sm(A1 - 0.16, A1 + 0.06, t), atr = tramo(t, SE - 0.02, FA - 0.06, 0.12, 0.16), a = abre(t);
    const paso = Math.cos(TAU * (t - (A1 - 0.24)) / 0.52), bote = Math.cos(TAU * 2 * (t - (A1 - 0.24)) / 0.52);
    const carga = tramo(t, A1 + METE, CO - 0.01, CO - 0.03 - A1 - METE, 0.12), pica = pega(t, CO, 0.13, 0.10), alivio = sm(CO + 0.05, CO + 0.24, t) * (1 - sm(SE, SE + 0.3, t));      // se carga encima · cede de golpe · los hombros caen
    const cre = sm(C0 - 0.05, C1 + 0.02, t) * (1 - sm(GI - 0.05, GI + 0.42, t)), lado = kf(t, [[FA, 0], [FA + 0.55, 1], [C1 - 0.30, 0.7], [GI + 0.10, 0.6], [GI + 0.65, -0.8], [UN - 0.10, -0.6], [CU, 0.4]]) * k1, enc = sm(CU - 0.22, CU - 0.01, t) * (1 - 0.55 * sm(CU + 0.36, CU + 0.70, t)), res = tramo(t, C1 + 0.02, GI + 0.02, 0.12, 0.3), nota = pega(t, C0 + 0.10, 0.16, 0.08);      // cre: echado atrás, siguiendo la columna · lado: de una pierna a la otra · enc: se encoge de hombros
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dla = 0.040 * lado + 0.014 * vai * k1, dad = 0.035 * carga - 0.03 * pica - 0.045 * cre - 0.02 * nota;
    const q = { x: b.x + c * dla + s * dad, z: b.z - s * dla + c * dad, yaw: b.yaw + 0.035 * paso * anda, y: yCad - mx(0.034, 0.024, k1) - 0.016 * bote * anda - 0.055 * carga - 0.030 * pica - 0.030 * atr + 0.003 * re - 0.008 * Math.abs(lado) + 0.012 * enc,
      pel: [0.06 * (1 - k0) + 0.045 * carga - 0.02 * alivio - 0.055 * cre * k1, 0, 0.030 * paso * anda - 0.045 * lado], tro: [mx(0.200, 0.020, k0) + 0.16 * carga - 0.08 * pica + 0.05 * alivio - 0.165 * cre * k1 - 0.07 * nota + 0.012 * re + 0.05 * atr + 0.04 * res, mx(GIT, 0.02, k1) - 0.07 * paso * anda + 0.20 * k1 * sm(C0, C0 + 0.5, t) * (1 - sm(CU - 0.14, CU + 0.12, t)), 0.055 * lado - 0.02 * paso * anda + 0.05 * enc + 0.018 * vai * k1], cab: [0, 0, 0], pies: { L: pisa(t, 'L', F00, PT), R: pisa(t, 'R', F00, PT) }, rods: [] };
    // la cizalla
    const rel = mezM(mezM(RC, SUBE, k0), mezM(BA, BA2, cre), k1), W0 = base({ x: q.x, z: q.z, yaw: b.yaw }).multiply(rel); const falta = Math.hypot(b.x - b1.x, b.z - b1.z) * (t < CO ? 1 : 0), MCd = MC.clone().setPosition(V(0, 0, 0).setFromMatrixPosition(MC).addScaledVector(ZC, -falta - 0.05 * sm(CO + 0.10, SE + 0.16, t))), enCable = sm(A1 - 0.38, A1 - 0.10, t) * (1 - sm(CO + 0.10, SE + 0.16, t)), M = mezM(W0, MCd, enCable); if (k1 > 0) { M.elements[13] += (0.030 * enc + 0.006 * re) * k1; }
    const mz = CZ.marcos(M, a), QR = AC.R.qMano(mz.R.n, mz.R.l), QL = AC.L.qMano(mz.L.n, mz.L.l), su = sm(SE - 0.03, SE + 0.05, t), sal = sm(SE + 0.01, SE + 0.24, t), hZ = [0, -0.286 * (1 - k1), 0.023 + 0.16 * carga * (1 - pica) - 0.07 * alivio];
    const kH1 = sm(FA + 0.10, FA + 0.55, t) * (1 - sm(CU - 0.36, CU - 0.12, t)), kE = sm(CU - 0.36, CU - 0.08, t);
    q.L = [[1, AC.L.lleva(mz.L.p, QL, codoZ.L, { hombro: hZ, suelta: su })]]; if (sal > 0) q.L.push([sal, suelto({ ua: [0.30, -1, 0.10 - 0.10 * cre], la: [0.16, -0.72, 0.62] })]); if (kH1 > 0) q.L.push([kH1, cadera]);
    if (kE > 0) q.L.push([kE, H.dirs({ ua: [0.32, -1, -0.06], la: [0.10, 0.02 + 0.34 * enc, 0.95], dir: [0.30, 0.14 + 0.20 * enc, 0.90], pal: [-0.12, 1, 0.10], puno: 0.13, hombro: [0, 0, 0.10 + 0.34 * enc] })]);
    q.R = [[1, AC.R.lleva(mz.R.p, QR, codoZ.R.clone().lerp(codoB, k0), { hombro: [0, hZ[1], hZ[2] + 0.30 * enc] })]];
    // la cabeza y los ojos: van siempre un poco por delante
    const cima = V(BL.columna.x, cimaDe(t), BL.columna.z), ELLA = V(VET.extractor.x, 1.55, VET.extractor.z), yB = S.bloques(t).caeUno, UNO = V(BL.uno.x, 0.12 + 0.5 * (1 - yB * yB), BL.uno.z), cam = camara();
    q.mira = [[-99, CP], [SE + 0.04, cima, 0.26], [GI - 0.04, ELLA, 0.36], [UN - 0.08, UNO, 0.20], [Math.max(UN + 0.17, CU - 0.13), cam, 0.20]];
    q.cab = [-0.20 * cre * sm(C0 + 0.35, C1 - 0.4, t) - 0.10 * pica + 0.05 * alivio, 0, 0.05 * lado * k1 - 0.13 * enc + 0.04 * Math.sin(t * 2.1) * cre];
    const foco = t < SE ? CP : t < GI - 0.10 ? V(cima.x, (y => (y > 1.5 ? y - 0.30 * (y - 1.5) : y))(cimaDe(t + 0.08)), cima.z) : t < UN - 0.12 ? ELLA : t < Math.max(UN + 0.13, CU - 0.17) ? UNO : cam, sil = tramo(t, C1 - 0.26, C1 + 0.14, 0.14, 0.14), ol = sm(C0, C0 + 0.8, t) * (1 - sm(GI + 0.05, GI + 0.5, t));
    const cara = { ceno: 0.45 * (1 - k0) + 0.40 * carga, dolor: 0.10 * (1 - k0) + 0.45 * carga, entorna: 0.12 * (1 - k0) + 0.40 * carga, cierra: 0.10 * (1 - k0) + 0.35 * carga, abre: 0.10 * pica + 0.14 * alivio + 0.16 * ol * (1 - sil) + 0.05 * enc, ancha: 0.10 * carga, silbo: 0.88 * sil, cejas: 0.12 + 0.15 * nota + 0.75 * ol + 0.95 * enc + 0.25 * tramo(t, UN, CU, 0.2, 0.2), ojoAbre: 0.10 + 0.55 * ol + 0.50 * enc + 0.25 * nota, sonrie: 0.25 * tramo(t, GI + 0.1, UN, 0.3, 0.2) - 0.45 * enc, cuello: 0.35 * carga };
    UZ = { M, mz, QR, QL, a };
    return { q, cara, foco, visera: 1, botas: [], coloca: () => { CZ.pon({ abre: a }); X.mete(CZ, sal > 0 ? cuelga(AC.R, mz.R.p, QR, M) : M); } };
  }

  // ================================================================ 2 · LA HOJA DERECHA
  const bP = sitio(NOV.puerta), CI = TB.cierran, GO = TB.golpe, BIS = V(SIT.CASETA.puerta.x1, 0, 0.016), AN = SIT.CASETA.abiertas * GR, FP0 = N.pies(bP, 0.17, -0.02, 0.25, -0.16, -0.20, -0.30), bP1 = { x: bP.x - 0.24, z: bP.z + 0.17, yaw: bP.yaw + 0.42 }, FP1 = N.pies(bP1, 0.16, 0.10, 0.10, -0.15, -0.10, -0.25), PP = [[CI + 0.02, 0.24, FP1, 'L'], [CI + 0.30, 0.26, FP1, 'R']];
  function puerta(t) {
    const tS = CI + 0.32 * (GO - CI), tm = t < tS ? t : tS + 0.05 * (1 - Math.exp(-(t - tS) / 0.05));      // las manos van pegadas a la hoja hasta tS; ahí la hoja se les escapa y ellas frenan
    const an = AN * S.puertas(tm), d = V(-Math.cos(an), 0, Math.sin(an)), mv = V(-Math.sin(an), 0, -Math.cos(an)), carga = tramo(t, CI - 0.32, CI - 0.03, 0.25, 0.12), va = sm(CI - 0.03, CI + 0.30, t), sig = sm(tS + 0.04, tS + 0.36, t), fin = sm(CI + 0.40, GO + 0.40, t), re = Math.sin(t * TAU * 0.3), golpe = pega(t, GO, 0.16, 0.06);
    const x = mx(bP.x + 0.05 * carga, bP1.x, va), z = mx(bP.z - 0.05 * carga, bP1.z, va), b = { x, z, yaw: gir(bP.yaw, bP1.yaw, va) }, em = va * (1 - fin);
    const q = { x, z, yaw: b.yaw, y: yCad - 0.035 - 0.05 * carga - 0.045 * em + 0.003 * re, pel: [0.04 + 0.10 * em - 0.04 * carga, 0.10 * em - 0.10 * carga, 0], tro: [0.10 + 0.22 * em - 0.06 * carga - 0.05 * golpe + 0.012 * re, -0.32 * (1 - va) + 0.26 * em, 0.02 * re], cab: [0.02 * golpe, 0, 0], pies: { L: pisa(t, 'L', FP0, PP), R: pisa(t, 'R', FP0, PP) }, rods: [], mira: [[-99, V(1.9, 1.35, 0.5)], [GO - 0.12, V(0.9, 1.5, 0.05), 0.25]] };
    const mano = (r, y, dz) => H.en({ c: () => N.aB(BIS.clone().addScaledVector(d, r).addScaledVector(mv, -0.020 - 0.02 * dz).setY(y)), dir: () => aCuerpo(d.clone().multiplyScalar(-1).add(V(0, 0.35, 0)), b), pal: () => aCuerpo(mv, b), codo: V(0.1, -0.7, -0.6), puno: 0.16, tope: 0.80 });
    const tras = g => H.dirs({ ua: [0.20, -0.80, 0.62], la: [-0.02, 0.02, 1], dir: [0.05, 0.45, 0.9], pal: [0, -0.35, 1], puno: 0.16, hombro: [0, -0.18, 0.05] });
    q.L = [[1, mano(1.255, 1.36, 0)], [sig, tras()], [fin, suelto()]]; q.R = [[1, mano(1.05, 1.10, 1.2 * sm(CI + 0.06, CI + 0.17, t))], [sig, tras()], [fin, suelto()]];
    return { q, cara: { ceno: 0.35 * (1 - fin), cejas: 0.15 + 0.3 * fin, abre: 0.12 * em, ancha: 0.1 * em, sonrie: 0.3 * fin }, foco: q.mira[t < GO - 0.12 ? 0 : 1][1], visera: 1, botas: [], coloca: null };
  }

  // ================================================================ 3 · EL SALUDO Y LA CARRERA CON LA BANQUETA
  const E1 = TB.entraN[0], S1 = TB.entraN[1], AB = TB.abren, V0 = TB.vaBanqueta[0], PO = TB.pon, W = PO - V0, f = k => V0 + k * W, bE = sitio(NOV.entra), bS = sitio(NOV.saluda);
  const KV = [[E1, [bE.x, bE.z, -76]], [E1 + 0.30, [1.03, 2.745, -76]], [E1 + 0.50, [0.55, 2.615, -58]], [E1 + 0.68, [0.30, 2.555, -24]], [E1 + 0.86, [bS.x, bS.z, -8]], [Math.max(E1 + 0.88, V0 - 0.10), [bS.x, bS.z, -9]], [f(0.12), [0.34, 2.46, -72]], [f(0.26), [0.60, 2.18, -152]], [f(0.42), [0.90, 1.76, -204]], [f(0.60), [1.23, 1.33, -196]], [f(0.75), [1.450, 1.03, -164]], [f(0.88), [1.515, 0.83, -122]], [f(0.97), [1.475, 0.765, -91]], [PO + 0.06, [1.460, 0.765, -88]]];
  const FS = N.pies(bS, 0.140, 0.060, 0.24, -0.150, -0.030, -0.30), enR = (tt, la, ad = 0.04, g = 0.08) => { const b = raiz(tt, KV); return C.pie(b, la, ad, la > 0 ? g : -g); }, pon = { L: X.pisaPon('L'), R: X.pisaPon('R') };
  const FE = { L: C.pie(bE, 0.10, -0.25, 0.08), R: C.pie(bE, -0.10, 0.10, -0.08) }, PE1 = [[E1 - 0.02, 0.21, enR(E1 + 0.29, 0.10), 'L'], [E1 + 0.16, 0.21, enR(E1 + 0.47, -0.09), 'R'], [E1 + 0.35, 0.21, FS.L, 'L', { ta: 0.2 }], [E1 + 0.55, 0.23, FS.R, 'R', { h: 0.05 }]];
  // cada pisada de la carrera, debajo de donde va a estar el cuerpo a mitad de su apoyo; las tres últimas, a mano: rodea la banqueta y se queda detrás
  const PV = CORRE.map(([a, d, s], i) => { const n = CORRE.length; let p = i === n - 1 ? pon.R : i === n - 2 ? pon.L : i === n - 3 ? { x: 1.555, z: 1.125, yaw: -178 * GR, th: 0, alza: 0 } : enR(f(a + d + 0.055), s === 'L' ? 0.095 : -0.095, 0.05); return [f(a), d * W, p, s, i === 0 ? { h: 0.06, ta: 0.05, pu: 0.4 } : i > n - 3 ? { h: 0.08, ta: 0.06, pu: 0.5 } : { h: 0.15, ta: 0.10, pu: 0.75 }]; });
  const PB = [...PE1, ...PV];
  // la banqueta en la izquierda: los dedos por debajo del tablero y el pulgar por encima, en el canto de +X (el que toca en TB.pon). Va en el marco del cuerpo: [izquierda, alto, delante] del agarre, rumbo del canto a su centro (0 = delante, 90 = a su izquierda) y la inclinación del tablero [hacia delante, hacia el centro]
  const GB = agarre(THREE, P, 'L', { medio: [0.0180, 0.042, 0.060], d: 0.142, n: 0.040, tope: [0.9, 1.0, 0.7] }), YT = BQ.alto - 0.0165, AGA = V(BQ.lado / 2 - 0.050, YT, 0.02);
  const KG = [[E1, [0.32, 1.00, 0.36, 14, 0.30, 0.06, 26]], [E1 + 0.34, [0.31, 1.02, 0.37, 4, 0.30, 0.06, 24]], [S1 - 0.06, [0.27, 1.11, 0.42, -22, 0.38, 0.02, 14]], [S1 + 0.10, [0.250, 1.235, 0.465, -41, 0.44, 0, 8]], [S1 + 0.20, [0.250, 1.225, 0.460, -40, 0.42, 0, 8]], [Math.max(S1 + 0.24, V0 - 0.08), [0.250, 1.215, 0.460, -40, 0.40, 0, 8]], [f(0.12), [0.28, 1.09, 0.44, -18, 0.24, 0.02, 18]], [f(0.28), [0.37, 0.98, 0.40, 26, 0.10, 0.04, 32]], [f(0.45), [0.41, 0.95, 0.38, 42, 0.02, 0.04, 36]], [f(0.62), [0.41, 0.90, 0.38, 44, 0, 0.03, 40]]];
  const banquetaEn = (g, b, of = 0) => { const la = g[0] - 0.02 * of, y = g[1] + 0.045 * of, ad = g[2] + 0.055 * of, [, , , ru, id, ic] = g, u = V(Math.sin(ru * GR), 0, Math.cos(ru * GR)), X0 = u.clone().multiplyScalar(-1), R0 = new M4().makeBasis(X0, UP, V(0, 0, 0).crossVectors(X0, UP)), M = new M4().makeRotationX(id).multiply(R0).multiply(new M4().makeRotationZ(ic)); const h = AGA.clone().applyMatrix4(M); return base(b).multiply(M.setPosition(V(la * kH, y * kH, ad * kH).sub(h))); };
  const ENTER = f(0.70), CAIDA = PO - SUELTA_CANTO, ALTO0 = 0.055, girada = new Q4();                        // desde f(0,70) la banqueta va a su sitio; los últimos 5,5 cm cae sola
  function banqueta(t, b) {
    const A = banquetaEn(hz(Math.min(t, f(0.62)), KG), b, pega(t, S1 + 0.10, 0.20, 0.10)), k = sm(f(0.60), CAIDA - 0.01, t); if (t < f(0.60)) return A; const y = t < CAIDA ? ALTO0 : ALTO0 * (1 - cl((t - CAIDA) / SUELTA_CANTO) ** 2), M = X.EN_SITIO.clone(); M.elements[13] += y; const R = mezM(A, M, k), o = sm(f(0.68), f(0.835), t) * (1 - sm(f(0.86), CAIDA, t)); R.elements[12] -= 0.24 * o; R.elements[14] -= 0.08 * o; return R;      // o: la aparta de la rodilla izquierda en la última zancada
  }
  // la derecha al plantarla: la de X.plantada, con la mano más adelante y la palma girada (la de X.plantada dobla 132° la muñeca)
  const enPalo = b => [[1, X.pertigaDePie({ x: b.x, z: b.z, yaw: b.yaw }, 0, { en: [-0.33, 1.00, 0.50], palma: -30 })]];
  function vuelta(t) {
    if (t >= PO) { const E = X.plantada(t); return { ...E, q: { ...E.q, R: enPalo(E.q) }, coloca: () => { X.mete(KB, X.EN_SITIO); X.pertigaEnMano('R'); } }; }
    const b = raiz(t, KV), ent = 1 - sm(E1 + 0.52, E1 + 0.86, t), cor = tramo(t, f(0.02), f(0.72), 0.16, 0.22), aga = sm(f(0.66), PO, t), re = Math.sin(t * TAU * 0.42), alz = tramo(t, S1 - 0.06, V0 - 0.05, 0.18, 0.25), ofr = pega(t, S1 + 0.10, 0.18, 0.09), oye = pega(t, AB + 0.03, 0.16, 0.06), frena = pega(t, E1 + 0.56, 0.16, 0.12), cabe = pega(t, V0 + CABECEO, 0.10, 0.08), prep = tramo(t, V0 - 0.14, f(0.03), 0.12, 0.1);
    const fE = (t - E1 - 0.19) / 0.19, fC = cl((t - f(0.135)) / (0.115 * W), -1, 7), bal = ent * Math.cos(Math.PI * fE) + cor * Math.cos(Math.PI * fC), bote = ent * Math.cos(TAU * fE) + 1.3 * cor * Math.cos(TAU * fC);      // un ciclo por cada dos pasos · un bote por paso
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dla = -0.030 * alz + 0.02 * prep, dad = 0.02 * ofr;
    let q = { x: b.x + c * dla + s * dad, z: b.z - s * dla + c * dad, yaw: b.yaw + 0.05 * bal, y: yCad - 0.032 - 0.030 * (ent + cor) - 0.016 * bote - 0.028 * frena - 0.030 * prep - 0.02 * oye + 0.003 * re, pel: [0.02 + 0.05 * ent + 0.09 * cor, 0, 0.030 * bal + 0.030 * alz], tro: [0.05 + 0.07 * ent + 0.13 * cor - 0.08 * frena - 0.06 * alz + 0.05 * ofr + 0.07 * prep + 0.010 * re, -0.09 * bal - 0.10 * alz - 0.35 * sm(V0 - 0.12, f(0.05), t) * (1 - sm(f(0.10), f(0.30), t)) + 0.22 * tramo(t, f(0.34), f(0.72), 0.2, 0.2), -0.035 * alz - 0.02 * bal], cab: [0, 0, 0], pies: null, rods: [] };
    // la pértiga, de pie en la derecha, un poco vencida hacia fuera; en la carrera, más pegada
    const bP2 = { x: q.x, z: q.z, yaw: b.yaw }, kp = sm(f(0.74), PO, t), der = V(-c, 0, s), del = V(s, 0, c), cae = V(0, 1, 0).addScaledVector(der, 0.06 + 0.04 * alz).addScaledVector(del, 0.05 + 0.10 * cor + 0.015 * bal);
    const RP = tt => { const m = (a, z) => mx(a, z, kp), w = m(0, 1); return [[1, X.pertigaDePie(tt, 0, { en: [m(-0.360 - 0.02 * alz, -0.33), m(1.08 - 0.012 * bote - 0.02 * cor, 1.00), m(0.27 + 0.02 * bal + 0.05 * cor, 0.50)], palma: tt.yaw / GR + m(92 - 20 * cor, 58), cae: cae.clone().lerp(UP, kp).toArray() })]]; };
    // la mirada: a nosotros · un golpe de barbilla · oye las puertas · el hombre, siempre por delante del cuerpo · dónde la planta
    const cam = camara(), SITIO = V(BQ.x, 0.25, BQ.z); q.mira = [[-99, V(-0.4, 1.35, 3.6)], [E1 + 0.20, cam, 0.24], [AB + 0.06, V(-1.2, 1.5, 1.6), 0.22], [f(0.12), X.HOMBRE, 0.22], [f(0.52), SITIO, 0.24], [PO - 0.16, X.HOMBRE, 0.24]];
    q.cab = [-0.20 * ofr + 0.42 * cabe - 0.04 * alz, 0, 0.07 * alz - 0.05 * oye];
    // la banqueta manda en la mano izquierda
    const M = banqueta(t, bP2), Rb = new Q4().setFromRotationMatrix(M), psi = mx(hz(Math.min(t, f(0.62)), KG)[6], 72, sm(f(0.60), CAIDA, t)) * GR, p = AGA.clone().add(V(0.030 * Math.sin(psi), -0.012 * Math.sin(psi), 0)).applyMatrix4(M), n = V(-Math.sin(psi), Math.cos(psi), 0).applyQuaternion(Rb), l = V(0, 0, 1).applyQuaternion(Rb), Qh = GB.qMano(n, l), pasa = sm(CAIDA, PO - 0.01, t), codo = V(0.75, -0.75, -0.40);
    const PL = kp > 0 ? X.plantada(t) : null; q.L = q.R = [[1, C.cuelga()]]; if (PL) q = C.mez(q, PL.q, kp); q.R = RP({ x: q.x, z: q.z, yaw: q.yaw - 0.05 * bal * (1 - kp) }); if (t > PO - 0.12) q.R.push([sm(PO - 0.12, PO, t), enPalo(PL.q)[0][1]]);
    q = { ...q, pies: { L: pisa(t, 'L', FE, PB), R: pisa(t, 'R', FE, PB) }, L: [[1, GB.lleva(p, Qh, codo, { suelta: pasa * 0.8, hombro: [0, -0.12 * alz - 0.10 * aga, 0.03 * alz - 0.10 * aga] })]] }; if (pasa > 0) q.L.push([pasa, X.plantada(t).q.L[0][1]]);
    const vi = t < V0 ? 0 : (() => { const u = (t - V0 - CABECEO) / CAE; return u <= 0 ? 0 : u < 1 ? u * u : 1 - 0.07 * Math.exp(-(u - 1) * 1.6) * Math.abs(Math.sin((u - 1) * 3.2)); })();
    const son = sm(E1 + 0.30, S1 + 0.05, t) * (1 - sm(AB + 0.04, AB + 0.22, t)), ser = sm(AB + 0.06, V0 + 0.10, t), cp = kp;
    return { q, cara: { sonrie: 0.92 * son, abre: mx(0.10 * ser + 0.12 * cor, 0.30, cp), ancha: 0.12 * son, cejas: mx(0.22 + 0.45 * ofr + 0.35 * oye, 0.35, cp), ceno: mx(0.42 * ser, 0.45, cp), ojoAbre: mx(0.10 + 0.25 * ofr + 0.40 * ser, 0.5, cp), dolor: 0.25 * cp, cierra: 0.14 * son, parpado: pega(t, AB + 0.02, 0.05, 0.04) * 0.9 }, foco: t < E1 + 0.16 ? V(-0.4, 1.35, 3.6) : t < AB + 0.04 ? cam : t < f(0.50) ? X.HOMBRE : t < PO - 0.20 ? SITIO : X.HOMBRE, visera: vi, botas: [],
      coloca: () => { X.mete(KB, pasa > 0 ? M : cuelga(GB, p, Qh, M)); X.pertigaEnMano('R'); } };
  }
  return { tierra, puerta, vuelta, GB, pon(t) { return t < TB.recoge ? tierra(t) : t < TB.entraN[0] ? puerta(t) : vuelta(t); }, get UZ() { return UZ; } };
}
