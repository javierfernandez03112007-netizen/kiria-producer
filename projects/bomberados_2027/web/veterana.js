// LA VETERANA (casco rojo, peto «VÍCTIMA»), asomada a la ventana de la 4: él se baja cuando le falta UN piso para llegar a ella y se lo dice con todo el cuerpo (indignada, nunca asustada). Luego se aburre arriba, señala la escala («¡ahí!»), lo ve llegar, lo agarra del antebrazo, suelta la pancarta y nos mira.
//   const W = await makeVeterana(THREE, R, ctx) → { G, set(t, cam), ancla('cabeza' | 'mano', t) → [x, y, z], B, dbg }
// TODO es función pura de t y cuelga de S.T, S.TB y S.cuento (el principio y el final del vídeo son el mismo momento). Quien pregunta por otro instante (ancla) no la deja en esa postura.
// Está de pie dentro, con las caderas contra el alféizar, subida a un cajón de la sala (ALZA: no se ve nunca) para poder echar el cuerpo fuera. Todo lo que toca (alféizar, él, el cordón) va por IK a puntos del MUNDO: aunque mueva el tronco, la mano no resbala.
// EL AGARRE (con novato.js, agarraA): los dos antebrazos corren por AGARRE a lo largo de EJE (de ella a él). La palma de él va por encima y por el lado del muro, 8,5 cm hacia ella; la de ella, por debajo y por el lado del dron, 8,5 cm hacia él.
import { cl, mx, sm, pr, kf, tramo } from './base.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { agarre, manoReposo } from './epi_electrico.js';
import { on } from './vet_cuerpo.js';
import { toma } from './camara.js';
import { formasCara, curtida, guantesTrabajo, sinReves } from './veterana_cosas.js';
import { makePeto } from './veterana_peto.js';
const pega = (t, t0, d, sube = 0.08) => { const s = sube * 1.6; return t <= t0 ? 0 : t < t0 + s ? sm(t0, t0 + s, t) : Math.exp(-(((t - t0 - s) / (1.5 * d)) ** 2)); };      // un golpe: sube, y se deshace, sin tirones
export async function makeVeterana(THREE, R, { S, T, SIT, KEYS }) {
  const TB = S.TB, GR = Math.PI / 180, TAU = 2 * Math.PI, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
  const B = await makeBombero(THREE, R, 'veterana', { ropa: { suciedad: 0.45 }, cara: { luz: 0.12, piel: 0x8d5a3e, sudor: 0.06, tizne: 0.05 } }), { P, C, CARA, V, yCad, kH, G } = B, sg = s => (s === 'L' ? 1 : -1), v3 = a => V(a[0], a[1], a[2]);
  { const mo = P.ojos[0].material, f0 = mo.onBeforeCompile; mo.onBeforeCompile = (s, r) => { f0.call(mo, s, r); s.fragmentShader = s.fragmentShader.replace('R = 0.375', 'R = 0.400').replace('vec3 bl = mix(vec3(0.54, 0.475, 0.41), vec3(0.50, 0.27, 0.22)', 'vec3 bl = mix(vec3(0.42, 0.37, 0.32), vec3(0.42, 0.24, 0.20)'); }; mo.customProgramCacheKey = () => 'veterana_ojo2'; }      // el blanco de los ojos, menos blanco: al sol parecían faros
  const FORMA = formasCara(THREE, P, CARA); curtida(CARA, 0.9); { const m = CARA.mats.piel, f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { f0.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '{ float e = pow(vBp.x / 0.066, 2.0) + pow((vBp.y - uC.x + 0.03) / 0.078, 2.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.020, 0.021, 0.025), smoothstep(1.02, 1.06, e)); }\n#include <roughnessmap_fragment>'); }; m.customProgramCacheKey = () => k0 + '_borde'; }      // la piel que asomaba por FUERA del ribete del verdugo, del color del verdugo
  guantesTrabajo(THREE, P); sinReves(P); const PETO = makePeto(THREE, P);

  // ------------------------------------------------------------------ las manos: dedos hacia dir, PALMA hacia pal, repartiendo el giro por el antebrazo; los dedos se cierran hacia la palma (k) y se SEPARAN en abanico (ab)
  const MR = { L: manoReposo(THREE, P, 'L'), R: manoReposo(THREE, P, 'R') }, GRI = { L: agarre(THREE, P, 'L', { medio: [0.036, 0.090, 0.036], d: 0.098, n: 0.052 }), R: agarre(THREE, P, 'R', { medio: [0.011, 0.055, 0.011], d: 0.098, n: 0.034 }) }, EJD = {};
  for (const s of ['L', 'R']) for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = P.rest[`finger${f}-${j}.${s}`]; EJD[`finger${f}-${j}.${s}`] = V(0, 0, 0).crossVectors(b.t.clone().sub(b.h).normalize(), MR[s].n).normalize(); }
  const ABA = { 1: 0.30, 2: 0.24, 3: 0.05, 4: -0.13, 5: -0.32 }, SAB = { L: 0, R: 0 }; for (const s of ['L', 'R']) SAB[s] = Math.sign(V(0, 0, 0).crossVectors(MR[s].n, MR[s].d).dot(MR[s].l));
  const qa = new Q4(), qb = new Q4(), cierra = (P, s, k, ab = 0, pul = 1) => { for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = `finger${f}-${j}.${s}`; qb.setFromAxisAngle(EJD[n], f === 1 ? 0.35 * k * pul : (j === 1 ? 0.95 : 1.15) * k * (0.86 + 0.07 * (f - 2))); if (j === 1 && ab) qb.premultiply(qa.setFromAxisAngle(MR[s].n, SAB[s] * ABA[f] * ab)); P.bone[n].quaternion.copy(qb); } };
  const indice = (P, s) => { cierra(P, s, 1.15); for (let j = 1; j <= 3; j++) P.bone[`finger2-${j}.${s}`].quaternion.setFromAxisAngle(EJD[`finger2-${j}.${s}`], j === 1 ? -0.20 : -0.04); for (let j = 1; j <= 3; j++) P.bone[`finger1-${j}.${s}`].quaternion.setFromAxisAngle(EJD[`finger1-${j}.${s}`], 0.12); };
  const palma = (P, s, dir, pal) => { const d = dir.clone().normalize(), n = pal.clone().addScaledVector(d, -pal.dot(d)).normalize(), l = V(0, 0, 0).crossVectors(d, n).multiplyScalar(s === 'R' ? 1 : -1), Z = GRI[s]; P._fijarQ(`wrist.${s}`, Z.qMano(n, l).multiply(Z.qRel.clone().invert())); Z.reparte(); };
  // la muñeca en W (del CUERPO), sin doblarla más de «tope» respecto al antebrazo; el alcance, blando: el brazo nunca llega a ponerse del todo recto (ahí el codo da un latigazo)
  const LB = P.rest['lowerarm01.L'].h.distanceTo(P.rest['upperarm01.L'].h) + P.rest['wrist.L'].h.distanceTo(P.rest['lowerarm01.L'].h), alcanza = (P, s, W) => { const S0 = P._local(`upperarm01.${s}`), d = W.clone().sub(S0), l = d.length(), a = 0.86 * LB, m = 0.982 * LB; return l <= a ? W : S0.clone().addScaledVector(d, (a + (m - a) * (1 - Math.exp(-(l - a) / (m - a)))) / l); };
  const mano = (P, s, W, codo, dir, pal, { puno = 0.15, tope = 0.45, hom = [0, -0.06, 0.03], ab = 0, pul = 1 } = {}) => { const g = sg(s); P.girar(`clavicle.${s}`, hom[0], hom[1] * g, hom[2] * g); P.ik(s, alcanza(P, s, W), codo); const f = P._local(`wrist.${s}`).sub(P._local(`lowerarm01.${s}`)).normalize(), d = dir.clone().normalize(), a = f.angleTo(d); palma(P, s, a > tope ? f.lerp(d, Math.sin(tope) / (Math.sin(tope) + Math.sin(Math.max(0.01, a - tope)))).normalize() : d, pal); if (puno !== null) cierra(P, s, puno, ab, pul); };
  // del MUNDO: W un punto; codo, dir y pal, direcciones
  const UP = V(0, 1, 0), aD = v => v.clone().applyAxisAngle(UP, -P.G.rotation.y), gesto = (W, codo, dir, pal, o) => (P, s) => mano(P, s, B.aB(W), aD(codo), aD(dir), aD(pal), o);
  const hueso = (n, x, y, z) => P._local(n).add(V(x, y, z).multiplyScalar(kH).applyQuaternion(P._qCuerpo(n)));
  // la mano en la frente, tapándose los ojos un momento: los dedos cruzan por debajo de la visera
  const frente = u => (P, s) => { const g = sg(s), q = P._qCuerpo('head'), h = P._local('head'); mano(P, s, h.add(V((0.122 - 0.012 * u) * g, 0.048 - 0.012 * u, 0.168).multiplyScalar(kH).applyQuaternion(q)), V(0.75 * g, -1, 0.35), V(-0.93 * g, 0.34, -0.12).applyQuaternion(q), V(-0.10 * g, 0.05, -1).applyQuaternion(q), { puno: 0.24, tope: 0.95, hom: [0, -0.10, 0.12] }); };
  // la mano abierta en el pecho: «¿y yo?»
  const alPecho = k => (P, s) => { const g = sg(s), q = P._qCuerpo('spine01'); mano(P, s, hueso('spine01', 0.120 * g, 0.035 + 0.02 * k, 0.238 - 0.020 * k), V(1.0 * g, -0.85, 0.15), V(-0.93 * g, 0.25, -0.12).applyQuaternion(q), V(-0.1 * g, -0.05, -1).applyQuaternion(q), { puno: 0.20, tope: 0.85, ab: 0.6, hom: [0, -0.16, 0.05] }); };
  // señalar un punto del mundo con el índice: el brazo a medio estirar (k, cuánto) y la muñeca corregida para que sea el DEDO el que apunta
  const apunta = (p, k, codo, lado = [0, 0, 0], alza = 0) => (P, s) => { const g = sg(s), c0 = B.aB(p), S0 = P._local(`upperarm01.${s}`), d = c0.clone().sub(S0).normalize(), W = S0.clone().addScaledVector(d, k * kH).add(aD(v3(lado)).multiplyScalar(kH)); P.girar(`clavicle.${s}`, 0, -0.16 * g, 0.02 * g); P.ik(s, alcanza(P, s, W), aD(codo)); const w = P._local(`wrist.${s}`); c0.y += alza * c0.distanceTo(w); palma(P, s, c0.clone().sub(w).normalize(), V(-0.35 * g, -0.9, 0)); indice(P, s);
    P.G.updateMatrixWorld(true); const a = P._local(`finger2-1.${s}`), b = P._local(`finger2-3.${s}`), giro = new Q4().setFromUnitVectors(b.clone().sub(a).normalize(), c0.clone().sub(a).normalize()); P._fijarQ(`wrist.${s}`, giro.multiply(P._qCuerpo(`wrist.${s}`))); };

  // ------------------------------------------------------------------ el sitio: x del cuerpo, caderas (z) y pies; el alféizar, y dónde pone la derecha
  const VI = SIT.VICTIMA, VN = SIT.VENTANA, ALF = VI.y + VN.y0, ALZA = 0.33, X0 = VI.x - 0.08, Z0 = -0.10, YAW = 9 * GR, SU = VI.y + ALZA, PB = B.pies({ x: X0, z: -0.56, yaw: YAW }, 0.12, 0.03, 0.12, -0.12, -0.06, -0.20);
  const APO = V(1.475, ALF + 0.050, -0.115), AG = V(SIT.AGARRE.x, SIT.AGARRE.y, SIT.AGARRE.z), COR = V(1.50, ALF + 0.045, 0.02), CHI = V(SIT.NUM.x + 0.05, VI.y + SIT.NUM.y + 0.25, 0.08);
  const camP = t => v3(toma(KEYS, t).p), novC = t => { const q = S.dondeNovato(t), e = q.donde !== 'suelo'; return V(q.p[0] + (e ? 0.30 : 0), q.p[1] + 1.55, q.p[2]); };
  // el cuerpo: aso, cuánto se asoma (0 … 1); gx, hacia dónde gira el tronco; lad, se ladea
  const cuerpo = (aso, o = {}) => ({ x: X0 + (o.dx || 0), z: Z0 - 0.26 * (1 - aso) + (o.dz || 0), yaw: YAW, suelo: SU, y: yCad - 0.012 + (o.dy || 0), pel: [mx(0.10, 0.84, aso), o.gp || 0, o.lp || 0], tro: [mx(0.02, -0.32, aso) + (o.inc || 0), o.gx || 0, o.lad || 0], cab: o.cab || [0, 0, 0], pies: PB, rods: [], mira: o.mira });
  const apoyo = (o = {}) => gesto(APO.clone().add(V(o.x || 0, o.y || 0, o.z || 0)), V(-0.8, -0.1, -0.75), V(-0.22, -0.10, 1), V(0.05, -1, -0.10), { puno: o.puno ?? 0.16, tope: 1.35, ab: 0.45, hom: [0, 0.02, 0.10] });

  // ================================================================ la postura en el instante t
  const EST = {}; let ultimo = null;
  const fase = t => (S.cuento(t) !== null ? 'gancho' : t < (TB.tu + TB.sube) / 2 ? 'espera' : 'llega');
  function pose(t) { if (ultimo === t) return EST; ultimo = t; EST.f = fase(t); EST.tira = 0; ({ gancho, espera, llega })[EST.f](t); return EST; }

  // ---------------------------------------------------------------- 1 · EL GANCHO. c: los segundos del cuento (… 0 primer fotograma …), seguidos a través del bucle
  const cR = TB.resbala - T.end, cC = TB.cambio - T.end, D0 = T.falta1 - 0.12, D1 = T.piso1 + 0.34, Y0 = T.salvarla - 0.22, Y1 = T.salvarla + 0.38, A0 = TB.adios - 0.20, A1 = TB.adios + 0.62;
  const MAN = [[0.40, 0.17], [0.86, 0.17], [1.24, 0.15]];                                                // los manotazos: cierra la mano en el aire (cuándo y cuánto dura)
  function gancho(t) {
    const c = S.cuento(t), v = (s, f) => on(c, s, f), re = Math.sin(c * TAU * 0.30), cam = camP(t), NO = novC(t);
    const ani = 1 - sm(cR - 0.35, cR + 0.10, c), an = ani * (0.5 + 0.5 * Math.sin((c - cR) * TAU * 1.15 - 1.2));                                  // al final del vídeo lo anima: «ven, ven»
    const sus = sm(cR - 0.02, 0, c), est = Math.max(0, ...MAN.map(([a, d]) => pega(c, a - 0.12, d, 0.10))), pun = Math.max(0, ...MAN.map(([a, d]) => pega(c, a, d * 0.62, 0.075))), gol = pega(c, 0.33, 0.20, 0.09) + pega(c, 0.78, 0.22, 0.09);
    const sen = sm(D0, D0 + 0.34, c) * (1 - sm(D1, D1 + 0.30, c)), senG = pega(c, T.piso1, 0.12, 0.07), yo = sm(Y0, Y0 + 0.30, c) * (1 - sm(Y1, Y1 + 0.28, c)), yoG = pega(c, T.salvarla + 0.05, 0.12, 0.07), abr = sm(A0, A0 + 0.34, c) * (1 - sm(A1, A1 + 0.34, c)), fre = sm(A1 + 0.05, A1 + 0.45, c), abG = pega(c, A0 + 0.30, 0.16, 0.10);
    const lle = 0.55 * ani + (1 - ani), aso = cl(0.82 + 0.10 * est + 0.05 * sus - 0.10 * ani - 0.04 * sen - 0.12 * yo - 0.10 * abr - 0.25 * fre);
    // a quién mira: a él (animándolo) · y a nosotros, sin dejar de tenderle la mano · a él · a nosotros · al letrero · a nosotros, «¿y yo?» · a él, que se va · al suelo
    const med = cam.clone().lerp(NO, 0.30), mira = [[-99, NO.clone().lerp(cam, 0.55), 0.1], [cR - 0.10, med, 0.34], [0.36, NO.clone().lerp(cam, 0.55), 0.30], [0.98, cam, 0.28], [D0 + 0.05, CHI.clone().lerp(cam, 0.60), 0.24], [T.piso1 + 0.14, cam, 0.26], [Y1 - 0.02, NO.clone().lerp(cam, 0.60), 0.30], [A0 + 0.42, cam, 0.30], [A1 + 0.10, V(X0 + 0.3, ALF + 0.1, 1.8), 0.3]];
    const niega = tramo(c, Y0 + 0.24, Y1 + 0.05, 0.10, 0.16) * Math.sin((c - Y0) * 11) * 0.09 + fre * Math.sin((c - A1) * 8) * 0.10;
    const q = cuerpo(aso, { dx: 0.045 * est + 0.02 * sus, dy: 0.004 * re + 0.010 * est, gp: -0.10 * lle, lp: -0.04 * est - 0.03, gx: -0.14 - 0.12 * est - 0.03 * sus + 0.12 * yo + 0.14 * abr + 0.10 * fre + 0.20 * sen + 0.02 * v(3, 0.17), lad: -0.13 - 0.07 * est + 0.12 * yo + 0.10 * abr + 0.02 * v(4, 0.15), inc: 0.05 * gol + 0.05 * senG + 0.06 * abG - 0.03 * yoG,
      cab: [-0.05 * gol - 0.05 * abG + 0.05 * fre + 0.02 * v(5, 0.2) - 0.12 * lle * (1 - fre), niega + 0.02 * v(6, 0.23), -0.09 + 0.05 * est + 0.13 * yo - 0.10 * abr + 0.015 * v(7, 0.19)], mira });
    // la IZQUIERDA, tendida hacia él: abajo, a la derecha y hacia fuera, por delante del muro y sin tocar la escala; palma arriba, dedos en abanico
    const tie = gesto(V(2.215 + 0.050 * est - 0.02 * ani, 13.150 - 0.075 * est + 0.060 * an - 0.02 * gol, 0.500 + 0.045 * est), V(0.75, -0.55, -0.55), V(0.42, -0.52 + 0.55 * an, 0.62), V(-0.22, 0.86, 0.46), { puno: 0.06 + 0.98 * pun + 0.52 * an, ab: 1 - 0.8 * pun - 0.5 * an, pul: 1.2, tope: 0.62, hom: [0, -0.24 - 0.10 * est, -0.10] });
    const let4 = apunta(CHI, 0.40 + 0.05 * senG, V(1, 0.1, -0.2), [0.12, 0.02, 0.17]), W = (x, y, z) => V(X0 + x, ALF + y, z);
    const abL = gesto(W(0.42, 0.36 - 0.05 * abG, 0.27), V(0.8, -0.9, -0.2), V(0.70, 0.18, 0.62), V(-0.10, 0.95, 0.34), { puno: 0.10, ab: 0.9, tope: 0.7, hom: [0, 0.02, 0.18] }), abR = gesto(W(-0.42, 0.36 - 0.05 * abG, 0.34), V(-0.8, -0.9, -0.2), V(-0.70, 0.18, 0.62), V(0.10, 0.95, 0.34), { puno: 0.10, ab: 0.9, tope: 0.7, hom: [0, 0.02, 0.18] });
    const cae = gesto(W(0.30, 0.055, -0.08), V(0.9, -0.2, -0.6), V(0.10, -0.15, 1), V(0, -1, -0.1), { puno: 0.2, tope: 1.2, ab: 0.3 });
    q.L = [[1, tie], [sen, let4], [yo, alPecho(yoG)], [abr, abL], [fre, cae]]; q.R = [[1, apoyo()], [abr, abR], [fre, frente(0.5 + 0.5 * Math.sin((c - A1) * 5))]];
    C.pon(P, q, c); Object.assign(EST, { q, c, cam, NO, ani, an, sus, est, pun, gol, sen, senG, yo, yoG, abr, abG, fre, D0 });
  }
  // ---------------------------------------------------------------- 2 · ESPERANDO: se la ve pequeña y desde abajo: codos en el alféizar, tamborilea, se mira la muñeca, resopla; y «¡ahí!», señala la escala
  const RE0 = T.objetivos + 0.25, RE1 = T.horas + 0.10, RL0 = T.horas + 0.40, RL1 = T.mas3 + 0.05, RS = T.simulacros + 0.45, FAN = SIT.enEscala(SIT.sPeldano(SIT.NOVATO.peldano) - 1.0, 0, 0.30);
  function espera(t) {
    const v = (s, f) => on(t, s, f), cam = camP(t), NO = novC(t), re = Math.sin(t * TAU * 0.27), rel = sm(RL0, RL0 + 0.36, t) * (1 - sm(RL1, RL1 + 0.32, t)), res = sm(RS, RS + 0.40, t) * (1 - sm(RS + 0.50, RS + 0.95, t)), sue = pega(t, RS + 0.48, 0.30, 0.14), ahi = sm(TB.fantasma - 0.06, TB.fantasma + 0.26, t) * (1 - sm(TB.tu + 0.30, TB.tu + 0.8, t)), ahG = pega(t, TB.fantasma + 0.20, 0.13, 0.08) + pega(t, T.subidos, 0.13, 0.08);
    const FP = v3(FAN), aso = 0.82 + 0.10 * ahi - 0.12 * res, mira = [[-99, NO, 0.1], [RE0, V(0.2, 9, 9), 0.5], [RL0 + 0.1, 'reloj', 0.3], [RL1, NO, 0.35], [RS, V(1.0, 16, 9), 0.4], [RS + 0.6, NO, 0.3], [TB.fantasma - 0.08, FP, 0.24], [T.pisos + 0.95, NO, 0.3]].map(m => (m[1] === 'reloj' ? [m[0], V(X0 + 0.10, ALF + 0.22, 0.30), m[2]] : m));
    const q = cuerpo(aso, { dx: 0.02 * v(1, 0.11) + 0.05 * ahi, dy: 0.004 * re + 0.018 * res - 0.012 * sue, gx: 0.05 * v(2, 0.12) + 0.26 * ahi + 0.05 * rel, lad: 0.05 * v(3, 0.10) - 0.10 * ahi, inc: 0.14 - 0.10 * res + 0.05 * sue - 0.06 * rel, cab: [0.06 * sue - 0.05 * res, 0.05 * v(4, 0.13), 0.14 * (1 - ahi) * (1 - rel) * (1 - res)], mira });
    const tam = i => Math.max(0, Math.sin(t * TAU * 1.6 - i * 0.55)), codoS = s => (P, _) => { const g = sg(s); mano(P, s, B.aB(V(X0 + 0.135 * g, ALF + 0.052, 0.035 + (s === 'L' ? 0.02 : 0))), aD(V(1.0 * g, -0.35, -0.8)), aD(V(-0.45 * g, -0.08, 1)), aD(V(0, -1, 0)), { puno: 0.22, tope: 1.2, ab: 0.2, hom: [0, -0.05, 0.10] }); if (s === 'R') for (let f = 2; f <= 5; f++) P.bone[`finger${f}-1.R`].quaternion.setFromAxisAngle(EJD[`finger${f}-1.R`], 0.30 - 0.55 * tam(f - 2) * (1 - rel)); };
    const mun = (P, s) => mano(P, s, B.aB(V(X0 + 0.02, ALF + 0.25, 0.30)), aD(V(1, -0.5, 0.2)), aD(V(-1, 0.10, 0.06)), aD(V(-0.1, -0.65, -0.75)), { puno: 0.75, tope: 0.5, hom: [0, -0.12, 0.06] }), ahiL = apunta(FP, 0.50 + 0.02 * ahG, V(0.5, -1, -0.2), [0.02, 0.05 * ahG, 0]);
    q.L = [[1, codoS('L')], [rel, mun], [ahi, ahiL]]; q.R = [[1, codoS('R')]]; C.pon(P, q, t); Object.assign(EST, { q, cam, NO, FP, rel, res, sue, ahi, ahG });
  }
  // ---------------------------------------------------------------- 3 · LLEGA: se asoma, le tiende la izquierda y lo AGARRA del antebrazo; con la derecha, tira del cordón: la pancarta; y los dos nos miran
  const EJE = AG.clone().sub(V(VI.x + 0.10, VI.y + 1.30, VI.z + 0.20)).normalize(), LAD = V(-EJE.z, 0, EJE.x).normalize().multiplyScalar(EJE.x > 0 ? -1 : 1), NP = LAD.clone().multiplyScalar(0.75).add(V(0, 0.65, 0)).normalize(), MU = AG.clone().addScaledVector(EJE, 0.085 - 0.098 * kH).addScaledVector(NP, 0.041 - 0.052 * kH), tA = TB.sube + 0.40, tC0 = TB.pancarta - 0.52, tS = TB.miran + 0.02;
  function llega(t) {
    const v = (s, f) => on(t, s, f), cam = camP(t), NO = novC(t), re = Math.sin(t * TAU * 0.28), ti = sm(tA - 0.25, tA + 0.35, t), ag = sm(TB.agarra - 0.20, TB.agarra, t) * (1 - sm(tS, tS + 0.22, t)), va = sm(TB.agarra - 0.42, TB.agarra - 0.02, t), su = sm(tS + 0.06, tS + 0.56, t), tir = sm(TB.agarra + 0.04, TB.agarra + 0.40, t) * (1 - su), cie = sm(TB.agarra - 0.07, TB.agarra + 0.05, t) * (1 - sm(tS, tS + 0.16, t));
    const cog = sm(tC0 - 0.16, tC0 + 0.24, t) * (1 - sm(TB.pancarta + 0.34, TB.pancarta + 0.80, t)), jal = sm(TB.pancarta - 0.06, TB.pancarta + 0.12, t) * (1 - sm(TB.pancarta + 0.42, TB.pancarta + 0.85, t)), iro = sm(T.repites - 0.10, T.repites + 0.16, t) * (1 - sm(T.cada9 + 0.08, T.cada9 + 0.36, t)), com = sm(TB.comenta - 0.16, TB.comenta + 0.18, t) * (1 - sm(TB.cae10 + 0.55, TB.cae10 + 1.0, t)), coG = pega(t, TB.comenta + 0.10, 0.14, 0.08) + pega(t, T.marca - 0.40, 0.14, 0.08);
    const cA = cam.clone(), NOa = NO.clone().setY(NO.y + 0.02), mira = [[-99, NOa.clone().lerp(cam, 0.28), 0.1], [TB.agarra - 0.06, NOa.clone().lerp(cam, 0.50), 0.3], [tC0 + 0.14, NOa.clone().lerp(cam, 0.62), 0.24], [TB.pancarta + 0.06, cA, 0.30], [T.repites - 0.16, NOa.clone().lerp(cam, 0.34), 0.28], [T.cada9 + 0.10, cA, 0.30]];
    const aso = mx(0.62, 0.99, ti) - 0.05 * tir - 0.34 * su, q = cuerpo(aso, { dx: (0.06 * ti + 0.10 * va) * (1 - su) - 0.02 * tir, dy: 0.004 * re, gp: -0.06 * ti * (1 - su), gx: 0.06 - (0.16 * ti + 0.12 * va) * (1 - su) + 0.03 * cog - 0.04 * su + 0.03 * v(2, 0.14), lad: -(0.05 * ti + 0.11 * va) * (1 - su) + 0.06 * jal + 0.05 * su + 0.02 * v(3, 0.12), inc: 0.02 + 0.03 * coG - 0.04 * jal, cab: [0.02 * v(4, 0.2) - 0.08 * com * coG + 0.04 * iro, 0.02 * v(5, 0.17), -0.05 + 0.10 * iro + 0.05 * su + 0.03 * com], mira });
    const esp = gesto(V(2.400, 13.50 + 0.015 * v(6, 0.5), 0.36), V(0.5, -1, -0.45), V(0.85, 0.02, 0.35), V(-0.25, 0.60, 0.75), { puno: 0.08, ab: 0.9, tope: 0.6, hom: [0, -0.18, 0] });
    const agL = (P, s) => { mano(P, s, B.aB(MU), aD(V(0.35, -1, -0.35)), aD(EJE), aD(NP), { puno: null, tope: 0.6, hom: [0, -0.36, -0.06] }); EST.falta = P._local('wrist.L').distanceTo(B.aB(MU)); GRI.L.cierra(P, 1 - cie); };
    const des = gesto(V(X0 + 0.36, ALF + 0.055, -0.045), V(0.9, 0.0, -0.8), V(0.10, -0.12, 1), V(0, -1, -0.1), { puno: 0.18, tope: 1.3, ab: 0.35 });
    const hC = COR.clone().add(V(-0.02 - 0.05 * jal, 0.035 + 0.235 * jal, 0.075 + 0.10 * jal)), cor = gesto(hC, V(-0.9, -0.5, -0.4), V(0.35, -0.55 + 0.35 * jal, 0.75), V(0.85, 0.05, -0.35), { puno: 0.95 * sm(tC0 + 0.12, tC0 + 0.28, t) + 0.1, tope: 0.8, hom: [0, 0, 0.08 + 0.10 * jal] });
    const nos = apunta(cam, 0.40 + 0.03 * coG, V(-1, -0.9, -0.2), [-0.13, -0.06, 0], 0.50);
    q.L = [[1, esp], [va, agL], [su, des]]; q.R = [[1, apoyo()], [cog, cor], [com, nos]]; C.pon(P, q, t); Object.assign(EST, { q, cam, NO, ti, ag, cie, va, su, tir, cog, jal, iro, com, coG, tira: cog * sm(tC0 + 0.14, tC0 + 0.24, t) });
  }

  // ------------------------------------------------------------------ el cordón de la pancarta: sale de debajo del alféizar, con su bola; sin tirar, apoyado encima; al tirar, de la anilla a la mano
  const CO = new THREE.Group(), NC = 18, NS = 6, gC = new THREE.BufferGeometry(), pC = new Float32Array((NC + 1) * (NS + 1) * 3); { const ix = []; for (let i = 0; i < NC; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + 1, c = a + NS + 1; ix.push(a, b, c, b, c + 1, c); } gC.setAttribute('position', new THREE.BufferAttribute(pC, 3)); gC.setIndex(ix); }
  const cor = new THREE.Mesh(gC, new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.9, side: THREE.DoubleSide })), bola = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12), new THREE.MeshStandardMaterial({ color: 0xa81a12, roughness: 0.45 })); cor.frustumCulled = false; cor.castShadow = bola.castShadow = true; CO.add(cor, bola); const RAIZ = new THREE.Group(); RAIZ.name = 'veterana'; RAIZ.add(G, CO);
  const cordon = () => { const k = EST.f === 'llega' ? EST.tira : 0, a = V(1.500, ALF - 0.030, 0.055), m0 = V(1.500, ALF + 0.012, 0.030), f0 = V(1.515, ALF + 0.018, -0.090); let f = f0; if (k > 0) { const h = P.mesh.localToWorld(P._local('wrist.R').add(MR.R.d.clone().multiplyScalar(0.088 * kH).addScaledVector(MR.R.n, 0.030 * kH).applyQuaternion(P._qCuerpo('wrist.R')))); f = f0.clone().lerp(h, k); m0.lerp(a.clone().lerp(h, 0.5), k); } const K = new THREE.CatmullRomCurve3([a, m0, f]), pp = K.getPoints(NC); for (let i = 0; i <= NC; i++) { const t = pp[Math.min(NC, i + 1)].clone().sub(pp[Math.max(0, i - 1)]).normalize(), x = V(1, 0.3, 0).cross(t).normalize(), y = t.clone().cross(x); for (let j = 0; j <= NS; j++) { const an = j / NS * TAU, p = pp[i].clone().addScaledVector(x, 0.0032 * Math.cos(an)).addScaledVector(y, 0.0032 * Math.sin(an)), q = (i * (NS + 1) + j) * 3; pC[q] = p.x; pC[q + 1] = p.y; pC[q + 2] = p.z; } } gC.attributes.position.needsUpdate = true; gC.computeVertexNormals(); bola.position.copy(f); };

  // ================================================================ la cara
  const voz = (c, L) => Math.max(0, ...L.map(([a, d, k]) => k * pega(c, a, d, 0.05)));
  function cara(t) {
    const e = EST, f = {}; let o = e.cam, kk = 0.012, ped = [], tt = t, son = 0, tue = 0, cej = 0;
    if (e.f === 'gancho') {
      const c = tt = e.c, { ani, an, sus, est, sen, yo, abr, fre } = e; ped = [cR + 0.02, 0.40, 1.02, D0 + 0.10, T.piso1 + 0.18, Y1, A0 + 0.44];
      const eh = sm(cR + 0.02, -0.03, c) * (1 - sm(0.16, 0.40, c)), ha = Math.max(eh * 0.40, c > 0 ? voz(c, [[T.bajes - 0.04, 0.13, 0.62], [T.bombero, 0.10, 0.50], [T.bombero + 0.22, 0.10, 0.45], [T.que1, 0.08, 0.30], [T.falta1, 0.13, 0.55], [T.piso1, 0.12, 0.50], [T.salvarla, 0.10, 0.45], [T.salvarla + 0.22, 0.12, 0.55], [A0 + 0.20, 0.16, 0.60]]) : 0);
      const ind = 1 - ani; f.abre = 0.05 + ha + 0.10 * an; f.u = 0.25 * abr; f.ancha = 0.10 + 0.30 * eh + 0.22 * ha * (1 - eh) + 0.15 * ani; f.cejas = 0.25 * ani + ind * (0.34 + 0.34 * yo - 0.20 * sen + 0.25 * abr) * (1 - 0.7 * fre); f.ceno = ind * (0.78 + 0.15 * est + 0.10 * sen - 0.35 * yo - 0.2 * abr); f.ojoAbre = 0.10 * ani + ind * (0.08 + 0.20 * yo + 0.15 * abr); f.cuello = 0.25 * ha; f.dolor = 0.40 * fre; f.entorna = 0.10 * ani + 0.35 * fre; f.eleva = 0.08 * ha; son = 0.55 * ani; cej = ind * 0.60 * (1 - yo); tue = 0.35 * ind * (1 - Math.min(1, ha * 2)); if (fre > 0.3) f.parpado = 0.75 * fre;
      o = c < 0.98 - 0.05 ? e.NO : c < D0 ? e.cam : c < T.piso1 + 0.10 ? CHI : c < Y1 - 0.06 ? e.cam : c < A0 + 0.38 ? e.NO : e.cam;
    } else if (e.f === 'espera') {
      const { rel, res, sue, ahi } = e; f.cejas = 0.2 + 0.6 * ahi + 0.3 * res; f.abre = 0.02 + 0.5 * pega(t, TB.fantasma + 0.15, 0.2, 0.08); f.u = 0.7 * sue; f.cierra = 0.4 * rel; f.ceno = 0.4 * rel; f.entorna = 0.15; tue = 0.6 * (1 - ahi) * (1 - sue); o = ahi > 0.5 ? e.FP : e.NO;
    } else {
      const { ti, su, iro, com, coG, cie } = e; ped = [TB.agarra - 0.30, TB.pancarta + 0.20, T.repites - 0.12, T.cada9 + 0.14, TB.comenta + 0.45]; const ve = 1 - sm(TB.agarra - 0.05, TB.agarra + 0.30, t), hab = voz(t, [[TB.comenta + 0.02, 0.10, 0.36], [TB.comenta + 0.24, 0.12, 0.42]]);
      son = 0.75 * (1 - ve) * (1 - 0.6 * iro) + 0.15 * ve; tue = 0.45 * (1 - ve) + 0.45 * iro; f.ancha = 0.22 * (1 - ve); f.eleva = 0.12 * (1 - ve); f.cejas = 0.55 * ve + 0.18 + 0.30 * com - 0.10 * iro; f.ojoAbre = 0.22 * ve + 0.08; f.entorna = 0.22 * (1 - ve) + 0.22 * iro; f.abre = 0.04 + 0.20 * ve * ti + hab + 0.16 * pega(t, TB.pancarta, 0.3, 0.1); cej = 0.95 * iro + 0.35 * com; void su; void coG; void cie;
      o = t < tC0 + 0.16 ? e.NO : t < TB.pancarta - 0.02 ? COR : t < T.repites - 0.19 ? e.cam : t < T.cada9 + 0.07 ? e.NO : e.cam; if (o === e.cam) kk = 0.007;
    }
    f.parpado = Math.max(f.parpado || 0, parpadeo(tt, 8, ped, 1)); const m = B.mira(o), [x, y] = saltitos(tt, 9, kk); f.mira = [cl(m[0] + x, -0.32, 0.32), cl(m[1] + y, -0.34, 0.16)]; for (const n in f) if (n !== 'mira') f[n] = cl(f[n], 0, 1.1); f.parpado = cl(f.parpado + (1 - f.parpado) * 0.8 * Math.max(0, -f.mira[1] - 0.05)); FORMA.set({ sonrie: cl(son), tuerce: cl(tue), ceja: cl(cej) }); return f;
  }

  // ================================================================ hacia fuera
  const ESF = new THREE.Sphere(V(X0, ALF + 0.2, 0), 1.15), FR = new THREE.Frustum(), MF = new M4(), DICHO = new Map(); let tVe = null;
  let casco = 0.27; { P.G.updateMatrixWorld(true); const bx = new THREE.Box3(); P.G.traverse(o => { if (o.name === 'casco2') bx.setFromObject(o); }); const h = P.mesh.worldToLocal(V(0, bx.max.y, 0)).y - P.rest.head.h.y; if (h > 0.05 && h < 0.5) casco = h; }
  const w3 = v => [v.x, v.y, v.z], foto = () => { const h = P.mesh.localToWorld(P._local('head').add(V(0, casco, 0).applyQuaternion(P._qCuerpo('head')))), s = EST.f === 'llega' && EST.com > 0.5 ? 'R' : 'L', M = MR[s]; return { cabeza: [h.x, h.y + 0.12, h.z], mano: w3(P.mesh.localToWorld(P._local(`wrist.${s}`).add(M.d.clone().multiplyScalar(0.10).applyQuaternion(P._qCuerpo(`wrist.${s}`))))) }; };
  function ancla(n, t) { let r = DICHO.get(t); if (!r) { pose(t); r = foto(); if (DICHO.size > 3000) DICHO.clear(); DICHO.set(t, r); if (tVe !== null && tVe !== t) pose(tVe); } return r[n] || null; }
  function set(t, cam) {
    tVe = t; const e = pose(t);
    if (cam) { FR.setFromProjectionMatrix(MF.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); RAIZ.visible = FR.intersectsSphere(ESF); if (!RAIZ.visible) return; }
    CARA.set(cara(t)); cordon(); if (cam) e.px = B.detalle(cam);
  }
  return { G: RAIZ, set, ancla, B, PETO, dbg: { EST, pose, cara, fase, set: () => { ultimo = null; } } };
}
