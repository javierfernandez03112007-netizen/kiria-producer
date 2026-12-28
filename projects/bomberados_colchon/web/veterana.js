// LA VETERANA (casco rojo): la instructora, con el cronómetro en la mano. Lo ve salir con el colchón y señala al maniquí: «¿y ESTE?»; se lleva la mano a la frente; «¡aquí!»; cruza los brazos cuando él pasa a ciegas por su lado;
// y luego llega andando, se saca el móvil y planta la bota enfrente de él: 1 contra 1. Se ríe cuando falla y, al final, nos señala. Y vuelta a empezar.
//   const W = await makeVeterana(THREE, R, ctx) → { G, set(t, cam), ancla('cabeza' | 'mano', t) → [x, y, z], B, dbg }
// TODO es función pura de t y cuelga de S.T, S.TB y S.cuento (el principio y el final del vídeo son el mismo momento). Quien pregunta por otro instante (ancla) no la deja en esa postura.
import { cl, mx, sm, pr, kf, tramo } from './base.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { agarre, manoReposo } from './epi_electrico.js';
import { on, gir } from './vet_cuerpo.js';
import { makeMovil } from './movil_mano.js';
import { toma } from './camara.js';
import { cronometro, formasCara, curtida, guantesTrabajo, sinReves } from './veterana_cosas.js';
const pega = (t, t0, d, sube = 0.08) => { const s = sube * 1.6; return t <= t0 ? 0 : t < t0 + s ? sm(t0, t0 + s, t) : Math.exp(-(((t - t0 - s) / (1.5 * d)) ** 2)); };      // un golpe: sube, y se deshace, sin tirones
export async function makeVeterana(THREE, R, { S, T, SIT, KEYS }) {
  const TB = S.TB, GR = Math.PI / 180, TAU = 2 * Math.PI, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
  const B = await makeBombero(THREE, R, 'veterana', { ropa: { suciedad: 0.45 }, cara: { luz: 0.12, piel: 0x8d5a3e, sudor: 0.06, tizne: 0.05 } }), { P, C, CARA, V, yCad, kH, G } = B, UP = V(0, 1, 0), sg = s => (s === 'L' ? 1 : -1), v3 = a => V(a[0], a[1], a[2]);
  const FORMA = formasCara(THREE, P, CARA), CR = cronometro(THREE), MV = makeMovil(THREE, { funda: 0x7a1f1a, buena: 0 }); G.add(CR, MV); curtida(CARA, 0.9); guantesTrabajo(THREE, P); sinReves(P);

  // ------------------------------------------------------------------ las manos: dedos hacia dir, PALMA hacia pal, repartiendo el giro por el antebrazo; y los dedos, cerrándose hacia la palma en las dos (P._mano y P.puño, del motor, tienen la derecha del revés)
  const MR = { L: manoReposo(THREE, P, 'L'), R: manoReposo(THREE, P, 'R') }, GRI = { L: agarre(THREE, P, 'L', { medio: [0.011, 0.055, 0.011], d: 0.098, n: 0.034 }), R: agarre(THREE, P, 'R', { medio: [0.011, 0.055, 0.011], d: 0.098, n: 0.034 }) }, EJD = {};
  for (const s of ['L', 'R']) for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = P.rest[`finger${f}-${j}.${s}`]; EJD[`finger${f}-${j}.${s}`] = V(0, 0, 0).crossVectors(b.t.clone().sub(b.h).normalize(), MR[s].n).normalize(); }
  const cierra = (P, s, k, f0 = 1) => { for (let f = f0; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = `finger${f}-${j}.${s}`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], f === 1 ? 0.35 * k : (j === 1 ? 0.95 : 1.15) * k * (0.86 + 0.07 * (f - 2))); } };
  const indice = (P, s) => { cierra(P, s, 1.15); for (let j = 1; j <= 3; j++) P.bone[`finger2-${j}.${s}`].quaternion.setFromAxisAngle(EJD[`finger2-${j}.${s}`], j === 1 ? -0.34 : -0.04); for (let j = 1; j <= 3; j++) P.bone[`finger1-${j}.${s}`].quaternion.setFromAxisAngle(EJD[`finger1-${j}.${s}`], 0.12); };
  const palma = (P, s, dir, pal) => { const d = dir.clone().normalize(), n = pal.clone().addScaledVector(d, -pal.dot(d)).normalize(), l = V(0, 0, 0).crossVectors(d, n).multiplyScalar(s === 'R' ? 1 : -1), Z = GRI[s]; P._fijarQ(`wrist.${s}`, Z.qMano(n, l).multiply(Z.qRel.clone().invert())); Z.reparte(); };
  // la muñeca en W (del CUERPO), sin doblarla más de «tope» respecto al antebrazo
  // el alcance, blando: el brazo nunca llega a ponerse del todo recto (ahí el codo da un latigazo)
  const LB = P.rest['lowerarm01.L'].h.distanceTo(P.rest['upperarm01.L'].h) + P.rest['wrist.L'].h.distanceTo(P.rest['lowerarm01.L'].h), alcanza = (P, s, W) => { const S0 = P._local(`upperarm01.${s}`), d = W.clone().sub(S0), l = d.length(), a = 0.86 * LB, m = 0.975 * LB; return l <= a ? W : S0.clone().addScaledVector(d, (a + (m - a) * (1 - Math.exp(-(l - a) / (m - a)))) / l); };
  const mano = (P, s, W, codo, dir, pal, { puno = 0.15, tope = 0.45, hom = [0, -0.06, 0.03] } = {}) => { const g = sg(s); P.girar(`clavicle.${s}`, hom[0], hom[1] * g, hom[2] * g); P.ik(s, alcanza(P, s, W), codo); const f = P._local(`wrist.${s}`).sub(P._local(`lowerarm01.${s}`)).normalize(), d = dir.clone().normalize(), a = f.angleTo(d); palma(P, s, a > tope ? f.lerp(d, Math.sin(tope) / (Math.sin(tope) + Math.sin(Math.max(0.01, a - tope)))).normalize() : d, pal); if (puno !== null) cierra(P, s, puno); };
  const gesto = (W, codo, dir, pal, o) => (P, s) => mano(P, s, B.aB(W), codo, dir, pal, o), cuelga = (P, s) => { C.cuelga(0.06, 0.27, 0.42)(P, s); cierra(P, s, 0.42); };
  const pecho = (P, x, y, z) => P._local('spine01').add(V(x, y, z).multiplyScalar(kH).applyQuaternion(P._qCuerpo('spine01')));
  const cruza = (P, s) => { const g = sg(s), q = P._qCuerpo('spine01'), al = s === 'R'; P.girar(`clavicle.${s}`, 0, -0.20 * g, 0.02 * g); P.ik(s, pecho(P, al ? 0.060 : -0.075, al ? 0.020 : -0.045, al ? 0.292 : 0.222), V(0.85 * g, -0.9, 0.25)); palma(P, s, V(-0.85 * g, 0.14, al ? -0.50 : -0.45).applyQuaternion(q), V(-0.1 * g, al ? -0.55 : -0.1, -1).applyQuaternion(q)); cierra(P, s, al ? 0.55 : 0.45); };      // brazos cruzados: la derecha (la del cronómetro) por encima
  // la mano en la frente, tapándose los ojos un momento: los dedos cruzan por debajo de la visera
  const frente = u => (P, s) => { const g = sg(s), q = P._qCuerpo('head'), h = P._local('head'); mano(P, s, h.add(V((0.122 - 0.012 * u) * g, 0.048 - 0.012 * u, 0.168).multiplyScalar(kH).applyQuaternion(q)), V(0.75 * g, -1, 0.35), V(-0.93 * g, 0.34, -0.12).applyQuaternion(q), V(-0.10 * g, 0.05, -1).applyQuaternion(q), { puno: 0.24, tope: 0.95, hom: [0, -0.10, 0.12] }); };

  // ------------------------------------------------------------------ sitios y pisadas
  const st = o => ({ x: o.x, z: o.z, yaw: o.yaw * GR }), VE = SIT.VETERANA, B0 = st(VE.dentro), BE = st(VE.espera), BC = st(VE.caja), MQ = SIT.MANIQUI, CAJ = SIT.CAJAS.veterana, LEVE = SIT.CAJAS.alto;
  const F0 = B.pies(B0, 0.135, 0.03, 0.30, -0.135, -0.05, -0.22), MAN = V(MQ.x - 0.05, 0.72, MQ.z), MANC = V(MQ.x - 0.10, 1.08, MQ.z + 0.25), camP = t => v3(toma(KEYS, t).p);
  const nov = t => { const q = S.dondeNovato(t); return V(q.x, 1.58, q.z); };
  // sale de la sala cuando ya no está en cuadro (rodea los pies del maniquí por la senda, que ya ha dejado libre) y se va a su sitio de espera
  const tS0 = TB.encoge, tS1 = Math.min(TB.levanta + 0.88, T.ponte - 0.45), KS = C.camino(C.ritmo([[B0.x, B0.z], [0.72, -1.52], [0.40, -1.02], [0.52, -0.05], [1.20, 0.75], [2.25, 1.75], [BE.x, BE.z]], tS0, tS1), P.info.H, { rumbo0: B0.yaw });
  // entra por la derecha, andando, se para y planta la bota de fuera (la izquierda) encima de su caja
  const tE0 = TB.duelo - 0.75, tP = TB.llegaVet - 0.50, KE = C.camino(C.ritmo([[BE.x, BE.z], [2.30, 2.36], [1.62, 2.52], [BC.x + 0.05, BC.z - 0.02]], tE0, tP, 1.15, 1.35), P.info.H, { rumbo0: -88 * GR }), ME = C.marcha(P, KE, tP);
  const FC = { L: { x: CAJ.x + 0.045, z: CAJ.z - 0.065, y: LEVE, yaw: -8 * GR, th: 0, alza: 0 }, R: C.pie(BC, -0.125, -0.045, -0.24) };
  const pisaC = t => { const a = ME.pies, u = pr(t, tP - 0.02, 0.24), w = pr(t, tP + 0.13, TB.llegaVet - tP - 0.13), L = C.paso(a.L, { ...FC.L, y: 0 }, w, 0, 0); return { R: C.paso(a.R, FC.R, u, 0.035, 0), L: w <= 0 ? a.L : w >= 1 ? FC.L : { ...L, x: mx(a.L.x, FC.L.x, sm(0.15, 1, w)), z: mx(a.L.z, FC.L.z, sm(0.30, 1, w)), y: LEVE * sm(0, 0.52, w), alza: 0.070 * Math.sin(Math.PI * cl(w * 1.02)), th: -0.28 * Math.sin(Math.PI * cl(w / 0.7)) + 0.12 * Math.sin(Math.PI * cl((w - 0.55) / 0.45)), holg: 0.1 * Math.sin(Math.PI * w) } }; };

  // ================================================================ la postura en el instante t
  const EST = {}; let ultimo = null;
  const fase = t => (t > TB.cambio || t < tS0 ? 'sala' : t < tE0 ? 'va' : 'caja');
  function pose(t) { if (ultimo === t) return EST; ultimo = t; EST.f = fase(t); EST.cr = 0; ({ sala, va, caja })[EST.f](t); return EST; }

  // ---------------------------------------------------------------- 1 · EN LA SALA. c: los segundos del cuento (… 0 primer fotograma …), seguidos a través del bucle
  const G1 = T.deja + 0.06, G2 = T.dentro - 0.02;                                                     // los dos golpes de brazo: «y se DEJA…» · «…DENTRO»
  function sala(t) {
    const c = S.cuento(t) ?? t, re = Math.sin(c * TAU * 0.27), v = (s, f) => on(c, s, f), sale2 = TB.sale2 - T.end, corre = TB.corre - T.end;
    // cada gesto, de 0 a 1
    const abre = tramo(c, sale2 - 0.62, sale2 + 0.30, 0.26, 0.30), sen = sm(sale2 + 0.32, sale2 + 0.74, c) * (1 - sm(T.colchon - 0.20, T.colchon + 0.10, c)), fre = sm(T.colchon - 0.16, T.colchon + 0.24, c) * (1 - sm(T.siempre + 0.05, T.siempre + 0.50, c)), dos = sm(TB.hoy - 0.30, TB.hoy + 0.02, c) * (1 - sm(T.no4 + 0.12, T.no4 + 0.62, c)), cr = sm(T.no4 + 0.16, T.no4 + 0.74, c), tu = tramo(c, T.ytu - 0.24, T.test - 0.02, 0.24, 0.30), tuG = pega(c, T.tu5 - 0.02, 0.16, 0.08);      // tu: «¿Y tú?»: levanta la cara y nos señala
    const G0 = TB.primero - 0.09, go = pega(c, G0, 0.17, 0.08) + pega(c, G1, 0.15, 0.08) + pega(c, G2, 0.17, 0.08), goA = tramo(c, G0 - 0.22, G0 - 0.04, 0.14, 0.10) + tramo(c, G1 - 0.20, G1 - 0.04, 0.12, 0.10) + tramo(c, G2 - 0.20, G2 - 0.04, 0.12, 0.10), gd = pega(c, TB.hoy + 0.02, 0.13, 0.07) + pega(c, TB.hoyno + 0.02, 0.15, 0.07), gdA = tramo(c, TB.hoyno - 0.17, TB.hoyno - 0.02, 0.10, 0.08);
    const niega = tramo(c, T.colchon + 0.22, T.colchon + 1.05, 0.12, 0.25) * Math.sin((c - T.colchon) * 9.5) * 0.17 + tramo(c, T.se4 - 0.10, T.sitio4 + 0.35, 0.2, 0.4) * Math.sin((c - T.se4) * 8.2) * 0.17, u = cl((c - TB.entra) / (TB.llega - TB.entra));
    const alM = tramo(c, 0.62, G1 - 0.42, 0.25, 0.3), sigue = sm(0.30, 0.62, u);                       // alM: se vuelve a mirarlo · sigue: gira el tronco con él cuando pasa por su lado
    const peso = kf(c, [[-3.2, 0.5], [corre + 0.3, -0.5], [sale2, 0.2], [0.35, 1], [T.ha, 0.7], [T.colchon, -0.8], [T.siempre, -0.6], [TB.hoy, 1], [T.se4, -0.7], [T.ytu, 0.3], [T.temas, -0.6]]);
    const cam = camP(t), NO = nov(t), ESQ = V(SIT.ESQUINA.x, 0.6, SIT.ESQUINA.z), enc = pega(c, sale2 - 0.60, 0.5, 0.15);
    // a quién mira: a él, que sale corriendo · a nosotros · al maniquí · a él · (la mano en la frente: al suelo) · a la esquina · a nosotros · al maniquí · y a él, hasta que se va
    const mira = [[-99, NO, 0.1], [sale2 + 0.42, cam, 0.34], [0.56, MANC, 0.30], [G1 - 0.42, cam, 0.30], [T.dentro - 0.45, MANC, 0.22], [T.ha - 0.35, cam, 0.30], [T.colchon + 0.05, V(B0.x - 0.05, 1.15, B0.z + 2.2), 0.25], [T.siempre + 0.02, ESQ, 0.40], [TB.hoy - 0.32, cam, 0.30], [TB.hoyno - 0.02, MANC, 0.22], [T.no4 + 0.15, NO, 0.35], [T.ytu - 0.30, cam, 0.24], [T.test + 0.04, NO, 0.30]];
    const q = { x: B0.x + 0.020 * peso, z: B0.z - 0.012 * abre, yaw: B0.yaw, y: yCad - 0.020 + 0.003 * re - 0.012 * go - 0.012 * gd - 0.010 * fre, pel: [0.02 + 0.02 * dos, 0.10 * sen + 0.16 * dos - 0.14 * sigue * (1 - tu), 0.032 * peso],
      tro: [0.02 + 0.010 * re - 0.05 * abre + 0.07 * sen * alM + 0.06 * go + 0.05 * fre + 0.13 * dos + 0.05 * gd - 0.04 * cr, 0.03 * v(3, 0.13) + 0.02 * sen + 0.16 * sen * alM + 0.24 * dos - 0.10 * abre - 0.50 * sigue * (1 - 0.9 * tu), -0.050 * peso - 0.05 * sen + 0.05 * dos + 0.012 * v(6, 0.17)],
      cab: [0.05 * go + 0.04 * fre - 0.05 * enc + 0.03 * v(4, 0.19) + 0.05 * gd, niega + 0.02 * v(7, 0.21), 0.10 * sen * (1 - alM) + 0.06 * abre - 0.06 * cr * (1 - sigue) + 0.02 * v(5, 0.23)], pies: F0, rods: [], mira };
    const W = (x, y, z) => V(q.x + x * kH, y * kH, q.z + z * kH);
    // la izquierda SEÑALA: el brazo tendido hacia abajo, a la cabeza del maniquí, con la palma abierta hacia arriba («¿y ESTE?»)
    const tie = gesto(W(0.545 + 0.020 * goA + 0.006 * v(2, 0.31), 1.085 + 0.260 * goA - 0.090 * go, 0.290 + 0.05 * go), V(0.55, -1, -0.65), V(0.62, -0.62, 0.48), V(0.10, 0.72, 0.68), { puno: 0.10, tope: 0.60, hom: [0, -0.02, 0.05] });
    // la derecha, con el cronómetro a la vista: el codo bajo, el antebrazo arriba y la esfera hacia nosotros
    const cro = gesto(W(-0.150 - 0.01 * go, 1.150 + 0.022 * goA - 0.02 * go + 0.004 * re, 0.320), V(-0.70, -1, -0.30), V(0.30, 0.80, 0.30), V(0.05, 0.42, 0.90), { puno: 0.30, tope: 0.9 }), mirando = gesto(W(-0.060, 1.180 + 0.004 * re, 0.310), V(-0.85, -1, -0.1), V(0.62, 0.50, 0.35), V(0.15, 0.80, -0.55), { puno: 0.30, tope: 0.60 });
    // los dos brazos abiertos: «¿pero qué llevas ahí?»
    const abR = gesto(W(-0.430, 1.215 + 0.03 * enc, 0.250), V(-0.45, -1, -0.45), V(-0.62, 0.25, 0.62), V(0.10, 0.85, 0.45), { puno: 0.45, tope: 0.60, hom: [0, 0.02, 0.18] }), abL = gesto(W(0.430, 1.235 + 0.03 * enc, 0.250), V(0.45, -1, -0.45), V(0.62, 0.25, 0.62), V(-0.10, 0.88, 0.40), { puno: 0.12, tope: 0.60, hom: [0, 0.02, 0.18] });
    // los dos brazos hacia él: «¡AQUÍ!»
    const y2 = 0.13 * gdA - 0.05 * gd, dL = gesto(W(0.520, 1.090 + y2, 0.360), V(0.6, -1, -0.5), V(0.45, -0.52, 0.72), V(-0.45, 0.70, 0.40), { puno: 0.10, tope: 0.6, hom: [0, -0.06, 0.03] }), dR = gesto(W(0.110, 1.075 + y2, 0.500), V(-0.55, -1, -0.1), V(0.58, -0.42, 0.62), V(-0.20, 0.80, 0.35), { puno: 0.48, tope: 0.6, hom: [0, -0.30, 0.03] });
    const aNos = (P, s) => { const c0 = B.aB(cam), S0 = P._local('upperarm01.R'), d = c0.clone().sub(S0).normalize(), W = S0.clone().addScaledVector(d, (0.27 + 0.08 * tuG) * kH).add(V(-0.290, 0.020, 0).multiplyScalar(kH)); P.girar('clavicle.R', 0, 0.18, -0.02); P.ik('R', W, V(-1, -1, -0.1)); const w = P._local('wrist.R'); palma(P, 'R', c0.clone().sub(w).normalize(), V(0.35, -0.9, 0)); indice(P, s); P.G.updateMatrixWorld(true); const a = P._local('finger2-1.R'), b = P._local('finger2-3.R'), giro = new Q4().setFromUnitVectors(b.clone().sub(a).normalize(), c0.clone().sub(a).normalize()); P._fijarQ('wrist.R', giro.multiply(P._qCuerpo('wrist.R'))); };      // «¿Y tú?»: el índice, al dron
    const base = 1 - sm(sale2 - 0.6, sale2 - 0.36, c), fuera = sm(T.colchon - 0.1, T.colchon + 0.3, c);
    q.L = [[1, cuelga], [abre, abL], [sen, tie], [fre, frente(0.5 + 0.5 * Math.sin((c - T.colchon) * 5))], [dos, dL], [cr, cruza]]; q.R = [[1, cro], [base, mirando], [abre, abR], [fuera * (1 - dos), cuelga], [dos, dR], [cr, cruza], [tu, aNos]];
    C.pon(P, q, c); Object.assign(EST, { q, c, cam, NO, ESQ, sen, abre, fre, dos, crz: cr, go, gd, alM, sigue, enc, niega });
    ponCrono(1, sm(0.3, 0.9, cr)); MV.visible = false;
  }
  // ---------------------------------------------------------------- 2 · SALE (fuera de cuadro) y espera
  function va(t) { const q = C.marcha(P, KS, t); q.mira = [[-99, V(q.x + 3 * Math.sin(q.yaw), 1.3, q.z + 3 * Math.cos(q.yaw)), 0.1]]; if (t > tS1) q.yaw = gir(q.yaw, -88 * GR, sm(tS1, tS1 + 0.4, t)); C.pon(P, q, t); Object.assign(EST, { q, cam: camP(t) }); ponCrono(1, 0); MV.visible = false; }

  // ---------------------------------------------------------------- 3 · 1 CONTRA 1: llega, se saca el móvil del bolsillo y planta la bota
  // el móvil va en la mano IZQUIERDA (la del codo en el muslo): cómo cae en la palma. Y: a lo largo del aparato; Z: la pantalla (hacia donde mira la palma)
  const AL = 0.55, EM = (() => { const M = MR.L, Z = M.n.clone(), Y = M.d.clone().multiplyScalar(Math.cos(AL)).addScaledVector(M.l, Math.sin(AL)).normalize(), X = V(0, 0, 0).crossVectors(Y, Z); return { p: M.d.clone().multiplyScalar(0.098 * kH).addScaledVector(M.n, 0.030 * kH).addScaledVector(M.l, 0.008 * kH), q: new Q4().setFromRotationMatrix(new M4().makeBasis(X, Y, Z)) }; })();
  const enMano = () => { const Q = P._qCuerpo('wrist.L'); return { p: P._local('wrist.L').add(EM.p.clone().applyQuaternion(Q)), q: Q.clone().multiply(EM.q) }; };
  const ponMovil = si => { MV.visible = si; if (!si) return; const { p, q } = enMano(); if (MV.parent !== P.mesh) P.mesh.add(MV); MV.position.copy(p); MV.quaternion.copy(q); };
  const ponCrono = (si, enc = 0) => { CR.visible = !!si; if (!si) return; const M = MR.R, Q = P._qCuerpo('wrist.R'), Y = M.d.clone().multiplyScalar(0.85).addScaledVector(M.l, 0.5).normalize(), X = V(0, 0, 0).crossVectors(Y, M.n); P.G.updateMatrixWorld(true);
    CR.position.copy(P.mesh.localToWorld(P._local('wrist.R').add(M.d.clone().multiplyScalar(0.088 * kH).addScaledVector(M.n, 0.034 * kH).addScaledVector(M.l, 0.004).applyQuaternion(Q)))); CR.quaternion.copy(P.mesh.getWorldQuaternion(new Q4())).multiply(Q).multiply(new Q4().setFromRotationMatrix(new M4().makeBasis(X, Y, M.n))); CR.cuelga(enc); };
  const TAPS = []; { let x = TB.llegaVet + 0.35, i = 0; while (x < TB.senalan - 0.35) { TAPS.push([x, SIT.h1(i * 3 + 5)]); x += 0.26 + 0.42 * SIT.h1(i++ + 40); } }                             // cuándo toca la pantalla con el pulgar
  function caja(t) {
    const re = Math.sin(t * TAU * 0.27), v = (s, f) => on(t, s, f), k = sm(tP - 0.05, TB.llegaVet + 0.06, t), M = t < tP ? C.marcha(P, KE, t) : ME;
    const juega = sm(TB.llegaVet - 0.05, TB.llegaVet + 0.30, t), se = sm(TB.senalan - 0.02, TB.senalan + 0.34, t), bien = tramo(t, TB.bien + 0.05, TB.preg2 + 0.05, 0.16, 0.3), rie = tramo(t, TB.mal + 0.06, T.aquien - 0.10, 0.20, 0.26), ris = rie * Math.exp(-Math.max(0, t - TB.mal - 0.1) / 1.3), ja = Math.sin((t - TB.mal) * TAU * 4.3), barb = pega(t, TB.mal + 0.42, 0.20, 0.10) + 0.8 * pega(t, TB.sitio + 0.06, 0.20, 0.10), pla = pega(t, TB.llegaVet, 0.13, 0.04);
    const saca = sm(tE0 + 0.45, tE0 + 0.80, t), sube = sm(tE0 + 0.82, tP + 0.14, t);
    const cam = camP(t), NO = nov(t).setY(1.34), NC = NO.clone().add(V(0.10, 0.02, 0.85)), MOV = EST.mov || V(1.0, 1.15, 3.2), yo = 0.012 * v(2, 0.16);
    const mira = [[-99, NC, 0.1], [TB.llegaVet + 0.50, 'm', 0.26], [T.o7 - 0.20, NC, 0.24], [T.compites - 0.05, 'm', 0.24], [T.cinco + 0.10, V(-0.2, 1.62, 1.3), 0.26], [T.ahi - 0.20, 'm', 0.24], [TB.bien + 0.02, NC, 0.20], [TB.preg2 + 0.10, 'm', 0.24], [TB.mal + 0.02, NC, 0.18], [TB.senalan - 0.10, cam, 0.26]];
    const q0 = M, bx = mx(q0.x, BC.x + 0.040 + yo, k), bz = mx(q0.z, BC.z + 0.020, k);
    // subida al cajón: la cadera va hacia delante, el tronco se echa sobre el muslo
    const inc = k * (1 - 0.42 * se), q = { x: bx, z: bz, yaw: gir(q0.yaw, BC.yaw, k), y: mx(q0.y, yCad - 0.105, k) - 0.014 * pla + 0.003 * re + 0.012 * se, pel: [mx(q0.pel[0], 0.10, inc), mx(q0.pel[1], 0.02, k), mx(q0.pel[2], 0.05 + 0.5 * yo, k)],
      tro: [mx(q0.tro[0], 0.34, inc) + 0.02 * pla + 0.010 * re - 0.10 * ris + 0.030 * ris * ja, mx(q0.tro[1], 0.03, k) + 0.14 * se - 0.03 * bien, mx(q0.tro[2], -0.02, k) + 0.015 * v(6, 0.15)],
      cab: [mx(q0.cab[0], -0.02, k) - 0.10 * ris + 0.035 * ris * ja - 0.14 * barb, -0.10 * barb * 0.4 + 0.015 * v(7, 0.2), 0.07 * k * (1 - se) * (1 - bien) - 0.10 * bien + 0.10 * rie + 0.015 * v(5, 0.23)], pies: t < tP - 0.02 ? q0.pies : pisaC(t), rods: [] };
    // la izquierda: baja al bolsillo del muslo, saca el móvil y lo sube · luego, el codo clavado en el muslo y el móvil a la altura de la barbilla
    const bol = (P, s) => mano(P, s, P._local('spine05').add(V(0.235, 0.020 + 0.05 * sm(tE0 + 0.66, tE0 + 0.84, t), 0.040).multiplyScalar(kH).applyQuaternion(P._qCuerpo('spine05'))), V(0.9, -0.2, -0.9), V(0.02, -1, 0.10), V(-1, 0, 0.1), { puno: 0.30, tope: 0.7 });
    const lee = (P, s) => mano(P, s, pecho(P, 0.115, 0.040, 0.310), V(0.8, -1, -0.1), V(-0.45, 0.82, 0.30), V(-0.10, 0.45, -0.95), { puno: null, tope: 0.7 });
    const codo = (P, s) => { const H = P._local('upperleg01.L'), K = P._local('lowerleg01.L'), d = K.clone().sub(H).normalize(), n = V(0, 0.91, 0.42), E = H.clone().lerp(K, 0.88).addScaledVector(n.addScaledVector(d, -n.dot(d)).normalize(), 0.118 * kH).add(V(0.012, 0, 0)), la = P.rest['wrist.L'].h.distanceTo(P.rest['lowerarm01.L'].h);
      P.girar('clavicle.L', 0, -0.30, -0.08); const S0 = P._local('upperarm01.L').clone(), ca = pecho(P, 0, 0.260, 0.090), W = E.clone().addScaledVector(V(-0.46 + 0.20 * se, 0.47 - 0.03 * se, 0.66 + 0.06 * se).normalize(), la); EST.errCodo = S0.distanceTo(E) - P.rest['lowerarm01.L'].h.distanceTo(P.rest['upperarm01.L'].h);
      P.ik('L', alcanza(P, 'L', W), E.clone().sub(S0.clone().lerp(W, 0.5)).normalize()); palma(P, 'L', V(-0.45, 0.88, 0.10), ca.sub(W).normalize()); if (window.VET_DICE) console.log('> codo', EST.errCodo.toFixed(3), 'S', S0.toArray().map(x => x.toFixed(2)), 'E', E.toArray().map(x => x.toFixed(2)), 'W', W.toArray().map(x => x.toFixed(2)), 'cab', ca.toArray().map(x => x.toFixed(2))); EST.E = E; };
    const agL = f => (P, s) => { f(P, s); [2, 3, 4, 5].forEach(d => { for (let j = 1; j <= 3; j++) { const n = `finger${d}-${j}.L`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], [0.16, 0.34, 0.42][j - 1] + 0.05 * (d - 2)); } }); for (let j = 1; j <= 3; j++) { const n = `finger1-${j}.L`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], [0.30, 0.35, 0.25][j - 1]); } };
    // la derecha: por debajo del aparato, y el pulgar bailando en la pantalla
    let tap = 0, lado = 0; for (const [x, h] of TAPS) { tap = Math.max(tap, Math.exp(-(((t - x) / 0.055) ** 2))); lado += (h - 0.5) * Math.exp(-(((t - x) / 0.16) ** 2)); } tap *= juega;
    const dedoR = (P, s) => { const { p, q: Q } = enMano(), e = (x, y, z) => V(x, y, z).applyQuaternion(Q); mano(P, s, p.clone().add(e(0.084 + 0.010 * lado, -0.122, -0.004).multiplyScalar(kH)), V(-0.85, -1, -0.05), e(-0.38, 0.90, -0.10), e(-0.55, -0.12, 0.80), { puno: 0.42, tope: 0.75, hom: [0, -0.18, 0] });
      for (let j = 1; j <= 3; j++) { const n = `finger1-${j}.R`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], [0.18, 0.28, 0.18][j - 1] + 0.26 * tap); } };
    // «¿A quién retarías?»: el índice, a nosotros; el codo, bajo y fuera, para que se vea el brazo y no tape la cara
    const senala = (P, s) => { const c0 = B.aB(cam), S0 = P._local('upperarm01.R'), d = c0.clone().sub(S0).normalize(), W = S0.clone().addScaledVector(d, (0.415 + 0.025 * pega(t, TB.senalan + 0.36, 0.2, 0.1) + 0.02 * pega(t, TB.comenta, 0.2, 0.08)) * kH).add(V(-0.080, -0.030, 0).multiplyScalar(kH)); P.girar('clavicle.R', 0, 0.22, -0.02); P.ik('R', W, V(-1, -0.9, -0.2)); const w = P._local('wrist.R'); palma(P, 'R', c0.clone().sub(w).normalize(), V(0.35, -0.9, 0)); indice(P, s); P.G.updateMatrixWorld(true); const a = P._local('finger2-1.R'), b = P._local('finger2-3.R'), giro = new Q4().setFromUnitVectors(b.clone().sub(a).normalize(), c0.clone().sub(a).add(V(0, 0.10, 0)).normalize()); P._fijarQ('wrist.R', giro.multiply(P._qCuerpo('wrist.R'))); };                      // y se corrige la muñeca para que sea el DEDO el que apunta al dron
    q.L = [...(t < tP ? M.L : M.L), [saca, bol], [sube, agL(lee)], [sm(TB.llegaVet - 0.20, TB.llegaVet + 0.26, t), agL(codo)]]; q.R = [...M.R.map(([w, f]) => [w, (P, s) => { f(P, s); cierra(P, s, 0.42); }]), [sm(tP - 0.05, TB.llegaVet + 0.28, t), dedoR], [se, senala]];
    // el móvil está donde lo dejan las manos: primero se colocan mirando a cualquier lado, y con ese sitio se mira
    const pm = P => { C.pon(P, q, t); return P.mesh.localToWorld(enMano().p); }; q.mira = [[-99, NC, 0.1]]; const usa = juega > 0 ? pm(P) : V(BC.x, 1.1, BC.z + 0.4), alza = V(BC.x - 0.45, 1.36, BC.z + 1.3); q.mira = mira.map(m => (m[1] === 'm' ? [m[0], alza, m[2]] : m)); C.pon(P, q, t); void MOV;
    Object.assign(EST, { q, cam, NO, usa, k, juega, se, bien, rie, ris, ja, barb, pla, sube }); ponMovil(t > tE0 + 0.62); CR.visible = false;
  }

  // ================================================================ la cara
  function cara(t) {
    const e = EST, f = {}; let o = e.cam, kk = 0.012, ped = [], tt = t, son = 0, tue = 0, cej = 0;
    if (e.f === 'sala') {
      const c = tt = e.c, { sen, abre, fre, dos, crz, go, gd, alM, enc, sigue } = e, sale2 = TB.sale2 - T.end; ped = [sale2 + 0.40, 0.58, G1 - 0.40, T.dentro - 0.43, T.colchon + 0.03, T.siempre + 0.04, TB.hoy - 0.30, T.no4 + 0.17];
      const cam = sen * (1 - alM); f.cejas = 0.20 + 0.72 * Math.max(cam, abre) + 0.25 * enc + 0.55 * dos * (1 - gd * 0.5) - 0.15 * crz; f.ojoAbre = 0.15 + 0.38 * Math.max(cam, abre) + 0.25 * dos; f.ceno = 0.55 * fre + 0.40 * crz + 0.15 * dos; f.abre = 0.30 * enc + 0.30 * Math.min(1, go) + 0.42 * Math.min(1, gd) + 0.05 * abre + 0.04; f.u = 0.10 * abre; f.ancha = 0.12 * go + 0.2 * gd; f.cierra = 0.35 * crz + 0.4 * fre; f.dolor = 0.45 * fre; f.entorna = 0.12 + 0.18 * crz; tue = 0.85 * sen * (1 - Math.min(1, go)) + 0.75 * crz + 0.4 * fre; cej = 0.7 * cam;
      const lis = c < sale2 + 0.40 ? e.NO : c < 0.54 ? e.cam : c < G1 - 0.43 ? MAN : c < T.dentro - 0.46 ? e.cam : c < T.ha - 0.36 ? MAN : c < T.colchon + 0.04 ? e.cam : c < T.siempre + 0.01 ? null : c < TB.hoy - 0.33 ? e.ESQ : c < TB.hoyno - 0.03 ? e.cam : c < T.no4 + 0.14 ? MAN : c > T.ytu - 0.31 && c < T.test + 0.03 ? e.cam : e.NO; o = lis; if (!lis) f.parpado = 0.75; void sigue;
    } else if (e.f === 'caja') {
      const { bien, rie, ris, ja, barb, se, juega } = e; ped = [TB.llegaVet + 0.52, T.o7 - 0.18, T.compites - 0.03, T.cinco + 0.12, T.ahi - 0.18, TB.bien + 0.03, TB.preg2 + 0.12, TB.mal + 0.03, TB.senalan - 0.08];
      son = 0.50 + 0.35 * bien * 0.4 + 0.5 * rie + 0.40 * se + 0.10 * juega; f.ancha = 0.20 + 0.40 * rie + 0.10 * se; f.abre = 0.02 + ris * (0.36 + 0.10 * ja) + 0.10 * rie + 0.10 * pega(t, TB.senalan + 0.1, 0.4, 0.1); f.eleva = 0.10 + 0.35 * rie; f.cejas = 0.18 + 0.20 * bien + 0.25 * rie * 0.5 + 0.40 * se + 0.25 * barb; f.entorna = 0.20 + 0.34 * rie; f.ojoAbre = 0.10 * bien + 0.12 * se; tue = 0.25 * (1 - rie) * (1 - se); cej = 0.95 * bien + 0.30 * (1 - rie) * (1 - juega) + 0.25 * se;
      const L = [[-99, e.NO], [TB.llegaVet + 0.47, e.usa], [T.o7 - 0.23, e.NO], [T.compites - 0.08, e.usa], [T.cinco + 0.07, V(-0.2, 1.62, 1.3)], [T.ahi - 0.23, e.usa], [TB.bien - 0.01, e.NO], [TB.preg2 + 0.07, e.usa], [TB.mal - 0.01, e.NO], [TB.senalan - 0.13, e.cam]]; for (const [x, p] of L) if (t >= x) o = p; if (o === e.cam) kk = 0.007;
    }
    f.parpado = Math.max(f.parpado || 0, parpadeo(tt, 8, ped, 1)); const m = o ? B.mira(o) : [0, -0.25], [x, y] = saltitos(tt, 9, kk); f.mira = [cl(m[0] + x, -0.30, 0.30), cl(m[1] + y, -0.38, 0.13)]; for (const n in f) if (n !== 'mira') f[n] = cl(f[n], 0, 1.1); FORMA.set({ sonrie: son, tuerce: tue, ceja: cej }); return f;
  }

  // ================================================================ hacia fuera
  const ESF = new THREE.Sphere(V(0, 0, 0), 1.35), FR = new THREE.Frustum(), MF = new M4(), DICHO = new Map(); let tVe = null;
  let casco = 0.27; { P.G.updateMatrixWorld(true); const bx = new THREE.Box3(); P.G.traverse(o => { if (o.name === 'casco2') bx.setFromObject(o); }); const h = P.mesh.worldToLocal(V(0, bx.max.y, 0)).y - P.rest.head.h.y; if (h > 0.05 && h < 0.5) casco = h; }
  const w3 = v => [v.x, v.y, v.z], foto = () => { const h = P.mesh.localToWorld(P._local('head').add(V(0, casco, 0).applyQuaternion(P._qCuerpo('head')))), s = EST.f === 'caja' && EST.se > 0.5 ? 'R' : 'L', M = MR[s]; return { cabeza: [h.x, h.y + 0.12, h.z], mano: w3(P.mesh.localToWorld(P._local(`wrist.${s}`).add(M.d.clone().multiplyScalar(0.10).applyQuaternion(P._qCuerpo(`wrist.${s}`))))) }; };
  function ancla(n, t) { let r = DICHO.get(t); if (!r) { pose(t); r = foto(); if (DICHO.size > 3000) DICHO.clear(); DICHO.set(t, r); if (tVe !== null && tVe !== t) pose(tVe); } return r[n] || null; }
  function set(t, cam) {
    tVe = t; const e = pose(t);
    if (cam) { ESF.center.set(e.q.x, 0.95, e.q.z); FR.setFromProjectionMatrix(MF.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); G.visible = FR.intersectsSphere(ESF); if (!G.visible) return; }
    CARA.set(cara(t)); if (cam) e.px = B.detalle(cam);
  }
  return { G, set, ancla, B, dbg: { EST, pose, cara, fase, tiempos: { tS0, tS1, tE0, tP, G1, G2 } } };
}
