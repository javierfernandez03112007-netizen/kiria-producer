// EL ELECTRICISTA (la actuación clave de «Se sube a una banqueta»): 45 años, corpulento, polo gris azulado, pantalón azul marino. Pegado a un cable de BAJA tensión que no puede soltar. Se le ve AGARROTADO, no sufriendo: ni sangre ni quemaduras.
//   const X = await makeElectricista(THREE, R, B) → { G, P, CARA, pon(e), ancla(n), camino(), cintura, casco, manta, tri }       electricista_cuerpo.js (cuerpo y ropa) · _cara.js (cabeza) · _esqueleto.js (postura) · _cosas.js (casco y manta)
//   e = { pose: 'agarrotado' | 'suelto' | 'sentado', k: 0–1, x, z, yaw (grados), t (s: para el temblor, la respiración y los dedos), tiembla: 0–1, tira: 0–1 (se vence hacia +X con la mano pegada), mira: [x, y, z] del mundo, cara: { gestos que se ponen encima }, mano: { p, eje },
//         casco: { x, z, yaw } | false }        TODO es función pura de e.
//   agarrotado: x, z, yaw = SIT.ELECTRICISTA; la mano DERECHA cerrada en e.mano (por defecto SIT.PELADO) y clavada ahí aunque el cuerpo tiemble
//   suelto: k 0 = el último instante agarrado · 0,12 la mano se abre · 0,5 va por el aire hacia +X con la cintura por delante · 1 = vencido, colgado del gancho a AVANCE m de donde estaba (x, z siguen siendo los del principio)
//   sentado: x, z = donde apoya el culo; k 0 = agotado, 1 = media sonrisa y pulgar arriba con la IZQUIERDA. Lleva la manta
//   X.cintura: { p: [x, y, z] del mundo, ancho, fondo } (por ahí abraza el gancho) · ancla('cabeza' | 'cara' | 'boca' | 'pecho' | 'cintura' | 'manoR' | 'manoL' | 'hombroR' | 'codoR' | 'rodillaL' | 'pieL' | 'pieR' …) → [x, y, z] · camino() → por dónde baja la corriente, por DENTRO del cuerpo
import { cl, mx, sm } from './base.js';
import * as SIT0 from './sitios.js';
import { makeCuerpo, on } from './electricista_esqueleto.js';
import { makePersona } from './electricista_cuerpo.js';
import { manoReposo } from './epi_electrico.js';
import { makeManos } from './novato_manos.js';
import { makeCasco, makeManta } from './electricista_cosas.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export const AVANCE = 0.78;                                                                          // cuánto se desplaza la cadera hacia +X al soltarse (k = 1)
// el temblor: tres senos sin período común, alrededor de 11 Hz, con el pulso que sube y baja. −1 … 1
const tem = (t, s) => (0.50 * Math.sin(TAU * 11.3 * t + s * 1.9) + 0.30 * Math.sin(TAU * 13.9 * t + s * 3.7 + 1) + 0.20 * Math.sin(TAU * 7.7 * t + s * 5.3 + 2)) * (0.78 + 0.22 * Math.sin(TAU * 1.7 * t + s));

// ================================================================ la mano cerrada en el cable: se calcula UNA vez, en reposo, contra un cilindro de radio r y contra la propia palma
function agarraCable(THREE, P, s, r) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q4 = THREE.Quaternion, M = manoReposo(THREE, P, s), R = P.rest, k = M.k; M.n.addScaledVector(M.d, -M.n.dot(M.d)).addScaledVector(M.l, -M.n.dot(M.l)).normalize(); const si = Math.sign(V(0, 0, 0).crossVectors(M.d, M.l).dot(M.n));
  // el grueso de la palma donde apoya el cable, medido en la malla
  const X = P.brazos.geometry.attributes.position, dc = 0.0905 * k; let tp = 0; for (let i = 0; i < X.count; i++) { const v = V(X.getX(i), X.getY(i), X.getZ(i)).sub(M.h), a = v.dot(M.d), b = v.dot(M.l); if (Math.abs(a - dc) < 0.010 && Math.abs(b) < 0.022) tp = Math.max(tp, v.dot(M.n)); }
  const cen = M.h.clone().addScaledVector(M.d, dc).addScaledVector(M.n, tp + r + 0.0015), ang = {}, F = [1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}.${s}`)); for (const n of F) ang[n] = new Q4();
  const cad = f => { const o = [], q = new Q4(); let p = R[`finger${f}-1.${s}`].h.clone(); for (let j = 1; j <= 3; j++) { const b = R[`finger${f}-${j}.${s}`]; q.multiply(ang[`finger${f}-${j}.${s}`]); o.push(p.clone()); const g = j < 3 ? R[`finger${f}-${j + 1}.${s}`].h : b.t; p = p.clone().add(g.clone().sub(b.h).applyQuaternion(q)); } o.push(p); return o; };
  const eje = p => { const v = p.clone().sub(cen); v.addScaledVector(M.l, -v.dot(M.l)); return v.length(); }, gor = [0, 0.0110, 0.0124, 0.0126, 0.0120, 0.0106];
  for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = `finger${f}-${j}.${s}`, b = R[n], ej = V(0, 0, 0).crossVectors(b.t.clone().sub(b.h).normalize(), M.n).normalize(), tope = [1.50, 1.80, 1.25][j - 1]; let a = 0;
    const mal = () => { const c = cad(f); for (let q = j - 1; q < 3; q++) for (let i = q === j - 1 ? 1 : 0; i <= 6; i++) { const p = c[q].clone().lerp(c[q + 1], i / 6), g = (gor[f] - 0.0006 * q) * k; if (eje(p) < r + g) return true; if (q >= 1 && j > 1 && p.clone().sub(M.h).dot(M.n) < tp * 0.72 + g && p.clone().sub(M.h).dot(M.d) < dc) return true; } return false; };
    while (a < tope) { a += 0.02; ang[n].setFromAxisAngle(ej, a); if (mal()) { ang[n].setFromAxisAngle(ej, a - 0.02); break; } } }
  // el pulgar, por encima de la falange media del índice y del corazón
  { const a = cad(2), b = cad(3), meta = a[1].clone().lerp(a[2], 0.75).lerp(b[1].clone().lerp(b[2], 0.45), 0.45).addScaledVector(M.n, 0.0185 * k).addScaledVector(M.d, -0.004 * k), TP = [1.15, 0.80, 0.85];
    for (let v = 0; v < 40; v++) for (let j = 3; j >= 1; j--) { const n = `finger1-${j}.${s}`, C = cad(1), o = C[j - 1], u = C[3].clone().sub(o).normalize(), w = meta.clone().sub(o).normalize(), an = Math.min(0.2, u.angleTo(w)); if (an < 1e-3) continue; const e = V(0, 0, 0).crossVectors(u, w).normalize(), qp = new Q4(); for (let i = 1; i < j; i++) qp.multiply(ang[`finger1-${i}.${s}`]); ang[n].multiply(new Q4().setFromAxisAngle(e.applyQuaternion(qp.multiply(ang[n]).invert()), an)); const g = 2 * Math.acos(cl(Math.abs(ang[n].w))); if (g > TP[j - 1]) ang[n].slerp(new Q4(), 1 - TP[j - 1] / g); }
    ang.err = cad(1)[3].distanceTo(meta); }
  const Qi = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(M.d, M.l, V(0, 0, 0).crossVectors(M.d, M.l))).invert(), off = cen.clone().sub(M.h), W = V(0, 0, 0);
  // capa de brazo: el cable en p, con eje e (hacia el pulgar), del CUERPO; suelta 0 cerrada … 1 abierta. dob: cuánto se dobla la muñeca hacia la palma
  const capa = (p, e, { suelta = 0, codo, hombro = [0, 0, 0], dob = 0 } = {}) => P => { const g = s === 'L' ? 1 : -1; P.girar(`clavicle.${s}`, hombro[0], hombro[1] * g, hombro[2] * g); P.mesh.updateMatrixWorld(true); const L = e.clone().normalize(); let Q;
    for (let i = 0; i < 3; i++) { const a = i ? P._local(`wrist.${s}`).sub(P._local(`lowerarm01.${s}`)) : p.clone().sub(P._local(`upperarm01.${s}`)); a.addScaledVector(L, -a.dot(L)).normalize().applyAxisAngle(L, dob * si); Q = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, L, V(0, 0, 0).crossVectors(a, L))).multiply(Qi); W.copy(p).sub(off.clone().applyQuaternion(Q)); P.ik(s, W, codo || V(0.4 * g, -1, -0.4)); }
    P._fijarQ(`wrist.${s}`, Q); for (const n of F) P.bone[n].quaternion.copy(ang[n]).slerp(ID, suelta * (n[6] === '1' ? 0.75 : 0.80)); capa.err = P._local(`wrist.${s}`).distanceTo(W); }, ID = new Q4();
  capa.off = off; capa.ang = ang; capa.tp = tp; return capa;
}

export async function makeElectricista(THREE, R, B = {}) {
  const SIT = B.SIT || SIT0, G = new THREE.Group(), PE = await makePersona(THREE, R), { P, cara, k } = PE, C = makeCuerpo(THREE, R), { V, n3, sg, UA, LA, pie } = C, H = makeManos(THREE, C, P), A = agarraCable(THREE, P, 'R', SIT.PELADO.r); G.name = 'electricista'; G.add(P.G);
  const casco = makeCasco(THREE); G.add(casco);
  const loc = p => P.mesh.worldToLocal(p.clone()), giraL = v => v.clone().applyAxisAngle(C.UP, -P.G.rotation.y), puno = (P, s, c) => H.cierra(P, s, c);
  const dir = (ua, la, md, pal, c, hombro = [0, 0, 0]) => H.dirs({ ua, la, dir: md, pal, puno: c, hombro });

  // ---------------------------------------------------------------- las posturas (q de C.pon)
  function agarrotado(e, f) {
    const t = e.t || 0, T = (f.tie ?? 1), a = (s, m) => tem(t, s) * m * T, x0 = e.x ?? SIT.ELECTRICISTA.x, z0 = e.z ?? SIT.ELECTRICISTA.z, yaw = (e.yaw ?? SIT.ELECTRICISTA.yaw) * GR, b = { x: x0, z: z0, yaw }, mp = V(...(e.mano?.p || SIT.PELADO.p)), me = V(...(e.mano?.eje || SIT.PELADO.eje)).normalize(), ti = e.tira || 0;
    return { x: x0 + (e.dx ?? -0.066) + 0.055 * ti + a(1, 0.0022), z: z0 - 0.005 + a(2, 0.0016), yaw: yaw + a(3, 0.004), suelo: 0, y: 0.978 * k + a(4, 0.0010), pel: [-0.045, 0.05, -0.050], tro: [-0.10 + a(5, 0.007), 0.10 + a(6, 0.006), -0.09 + 0.15 * ti + a(7, 0.007)],
      cab: [0.10 + a(8, 0.012), -0.30 + a(9, 0.010), 0.13 + a(10, 0.012)], pies: { L: { ...pie(b, 0.205, 0.05, 0.24), ab: -0.05 }, R: { ...pie(b, -0.125, -0.02, -0.20), ab: -0.05 } }, rods: [],
      R: [[1, P => A(loc(mp), giraL(me), { suelta: f.suelta || 0, codo: V(-0.25, -1, -0.35), hombro: [0, -0.10, 0.36 + a(11, 0.012)], dob: 0.10 })(P)]],
      L: [[1, (P, s) => dir([0.50, -0.80, -0.30 + a(12, 0.013)], [-0.42 + a(13, 0.018), 0.50 + a(14, 0.018), 0.86], [-0.55, 0.05, 0.72], [-0.72, -0.35, -0.55], 0.94, [0, 0.05, 0.30])(P, s)]] };
  }
  function suelto(e) {
    const kk = cl(e.k ?? 0), b0 = { x: e.x ?? SIT.ELECTRICISTA.x, z: e.z ?? SIT.ELECTRICISTA.z, yaw: (e.yaw ?? SIT.ELECTRICISTA.yaw) * GR }, q0 = agarrotado(e, { tie: (e.tiembla ?? 1) * (1 - sm(0, 0.14, kk)), suelta: sm(0.02, 0.13, kk) });
    const va = cl((kk - 0.06) / 0.94), av = AVANCE * (va * va * (3 - 2 * va) * 0.55 + 0.45 * va * (2 - va)), afl = sm(0.10, 0.60, kk), cae = sm(0.35, 1, kk), lat = sm(0.08, 0.32, kk) * (1 - 0.72 * sm(0.45, 1, kk)), yaw1 = b0.yaw + 0.42 * sm(0.2, 1, kk);
    // los pies: el izquierdo da el paso para no caerse; el derecho va detrás, de puntera
    const b1 = { x: b0.x + AVANCE * 0.62, z: b0.z + 0.06, yaw: b0.yaw + 0.5 }, b2 = { x: b0.x + AVANCE * 0.95, z: b0.z + 0.01, yaw: b0.yaw + 0.5 }, L0 = q0.pies.L, R0 = q0.pies.R, L1 = { ...pie(b1, 0.20, 0.02, 0.25), ab: 0.05 }, L2 = { ...pie(b2, 0.19, 0.12, 0.25), ab: 0.06 }, R1 = { ...pie(b2, -0.30, -0.12, -0.30), th: -0.45, ab: 0.02 };
    const pL = kk < 0.5 ? C.paso(L0, L1, cl((kk - 0.14) / 0.28), 0.07) : C.paso(L1, L2, cl((kk - 0.58) / 0.30), 0.05), pR = C.paso(R0, R1, cl((kk - 0.34) / 0.44), 0.05);
    const est = (P, s) => dir([0.72, -0.62, -0.05], [0.86, -0.42, 0.22], [0.86, -0.50, 0.12], [0.1, -0.85, 0.5], 0.22, [0, -0.05, 0.10])(P, s), cu = (P, s) => dir([0.26, -0.95, 0.20], [0.10, -0.95, 0.34], [0.02, -1, 0.22], [-0.85, 0, -0.4], 0.34)(P, s);
    return { ...q0, x: q0.x + av, z: q0.z + 0.05 * sm(0.2, 1, kk), yaw: yaw1, y: q0.y - (0.020 * afl + 0.205 * cae) * k, pel: [mx(q0.pel[0], 0.12, cae), 0, mx(q0.pel[2], 0.17, lat) * (1 - 0.6 * cae)], tro: [mx(q0.tro[0], 0.62, cae) + 0.10 * lat, mx(q0.tro[1], 0, afl), mx(q0.tro[2], 0.02, afl) + 0.36 * lat],
      cab: [mx(q0.cab[0], 0.48, sm(0.25, 0.9, kk)), mx(q0.cab[1], -0.10, afl), mx(q0.cab[2], 0.04, afl) + 0.22 * lat], pies: { L: pL, R: pR }, R: [...q0.R, [sm(0.12, 0.42, kk), est], [sm(0.50, 0.98, kk), cu]], L: [...q0.L, [sm(0.08, 0.50, kk), (P, s) => dir([0.55, -0.80, 0.18], [0.10, -0.55, 0.80], [0.0, -0.45, 0.85], [-0.4, -0.85, -0.2], 0.30)(P, s)], [sm(0.45, 1, kk), cu]] };
  }
  const YS = { v: 0.155 };                                                                            // la altura de la cadera sentado (la mide «asienta», una vez)
  function sentado(e) {
    const kk = cl(e.k ?? 0), t = e.t || 0, b = { x: e.x ?? 0.9, z: e.z ?? 1.6, yaw: (e.yaw ?? -20) * GR }, re = Math.sin(t * TAU / mx(2.5, 3.4, kk)), h = sm(0.10, 0.75, kk), po = sm(0.30, 0.85, kk), as = 0.02 * Math.sin(t * 2.6) * po;
    const pul = (P, s) => { H.dirs({ ua: [0.20, -0.86, 0.46], la: [0.02, 0.60 + as, 0.80], dir: [-0.62, 0.36, 0.70], pal: [-0.74, 0.0, -0.66], puno: 0.96, pul: 0, hombro: [0, 0, 0.06] })(P, s); pulgarArriba(P, s); };
    const rod = (s, su) => (P, z) => { const K1 = P._local(`lowerleg01.${s}`), g = sg(s), c = K1.clone().add(V(0.004 * g, 0.088 * k, 0.060 * k)); H.en({ c, dir: V(-0.12 * g, -0.58, 0.80), pal: V(0.02 * g, -0.72, -0.68), codo: V(0.9 * g, -0.35, -0.35), puno: su, hombro: [0, -0.10, 0.02], tope: 0.75 })(P, z); };
    const de = (P, s) => { rod('R', 0.30)(P, s); for (let f = 2; f <= 5; f++) { const u = t * TAU / 1.7 - f * 0.55, c = 0.16 + 0.42 * (0.5 + 0.5 * Math.sin(u)) * (0.6 + 0.4 * Math.sin(t * 0.9)); for (let j = 1; j <= 3; j++) { const n = `finger${f}-${j}.${s}`; P.bone[n].quaternion.setFromAxisAngle(EJ[n], c * (j === 1 ? 0.62 : 0.85)); } } };      // mueve los dedos: comprueba que le responden
    return { x: b.x, z: b.z, yaw: b.yaw, suelo: 0, y: YS.v, pel: [mx(-0.22, -0.18, h), 0, 0], tro: [mx(0.66, 0.40, h) + 0.020 * re, mx(0.03, -0.02, h), 0.015], cab: [mx(0.02, -0.14, h) - 0.012 * re, mx(0.05, -0.02, h) + 0.02 * on(t, 3, 0.2), mx(0.05, -0.06, h)],
      pies: { L: { ...pie(b, 0.185, 0.52, 0.18), ab: 0.10, th: 0 }, R: { ...pie(b, -0.20, 0.60, -0.22), ab: 0.14, th: 0 } }, rods: [], R: [[1, de]], L: [[1, rod('L', 0.34)], [po, pul]] };
  }
  // ejes de los dedos (como los de makeManos) y el pulgar tieso hacia arriba
  const EJ = {}; for (const s of ['L', 'R']) for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = `finger${f}-${j}.${s}`, r = P.rest[n]; EJ[n] = V(0, 0, 0).crossVectors(r.t.clone().sub(r.h).normalize(), H.M[s].n).normalize(); }
  const pulgarArriba = (P, s) => { const M = H.M[s], Qw = P._qCuerpo(`wrist.${s}`), u = M.l.clone().addScaledVector(M.d, 0.10).normalize().applyQuaternion(Qw); for (let j = 1; j <= 3; j++) { const n = `finger1-${j}.${s}`, r = P.rest[n], d = r.t.clone().sub(r.h).normalize(), o = d.clone().applyQuaternion(P._q(n)), Q = new THREE.Quaternion().setFromUnitVectors(o, j === 1 ? o.clone().lerp(u, 0.55).normalize() : u); P._fijarQ(n, Q.multiply(P._q(n))); } };

  // ---------------------------------------------------------------- la cara de cada postura
  const CA = { agarrotado: { dientes: 1, tension: 1, cuello: 0.32, ojoAbre: 2.1, dolor: 1.7, cejas: 0.35, ceno: 0.15, eleva: 0.25 }, suelto1: { abre: 0.34, parpado: 0.80, dolor: 0.55, cuello: 0.05 }, sentado0: { parpado: 0.34, abre: 0.13, dolor: 0.62, entorna: 0.2 }, sentado1: { sonrie: 1.0, ojoAbre: 0.25, cejas: 0.28, entorna: 0.14, dientes: 0.05 } };
  const mez = (a, b, w) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = mx(a[n] || 0, b[n] || 0, w); return o; };
  // los ojos: hacia un punto del mundo, con el tope de un ojo de verdad
  const ojosA = p => { const h = P._local('head'), Q = P._qCuerpo('head').invert(), o = cara.ojos.clone().applyQuaternion(P._qCuerpo('head')).add(h), d = P.mesh.worldToLocal(V(...p)).sub(o).applyQuaternion(Q); return [cl(Math.atan2(d.x, d.z), -0.50, 0.50), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.32, 0.22)]; };

  let manta = null;
  function pon(e = {}) {
    const po = e.pose || 'agarrotado', kk = cl(e.k ?? 0), t = e.t || 0, tie = e.tiembla ?? 1; let q, f, te = 0;
    if (po === 'agarrotado') { q = agarrotado(e, { tie }); f = { ...CA.agarrotado }; f.eleva += 0.10 * tie * tem(t, 21); f.dientes += 0.05 * tie * tem(t, 22); te = 1; }
    else if (po === 'suelto') { q = suelto(e); const w = sm(0.05, 0.34, kk); f = mez(CA.agarrotado, CA.suelto1, w); te = 1 - w; }
    else { q = sentado(e); f = mez(CA.sentado0, CA.sentado1, sm(0.15, 0.80, kk)); const i = Math.floor(t / 2.6), x = t - i * 2.6 - 0.5 - 1.5 * SIT0.h1(i + 3); f.parpado = Math.max(f.parpado, Math.exp(-((x / 0.06) ** 2))); f.abre = (f.abre || 0) * (1 + 0.35 * Math.sin(t * TAU / 2.5)); }
    C.pon(P, q, t); P.G.updateMatrixWorld(true); PE.tension(te);
    const mi = Array.isArray(e.mira) && e.mira.length === 3 ? ojosA(e.mira) : po === 'agarrotado' || (po === 'suelto' && kk < 0.2) ? [mx(-0.10, 0, sm(0, 0.2, po === 'suelto' ? kk : 0)), 0.04] : [0, po === 'sentado' ? mx(-0.12, 0.05, kk) : -0.1];
    cara.set({ ...f, ...(e.cara || {}), mira: (e.cara && e.cara.mira) || mi });
    if (manta) manta.pon(po === 'sentado' && e.manta !== false ? 1 : 0, kk, P);
    casco.visible = e.casco === undefined ? po !== 'sentado' : e.casco !== false; const c = e.casco || {}; casco.position.x = c.x ?? -1.06; casco.position.z = c.z ?? 0.92; casco.rotation.y = (c.yaw ?? 35) * GR;
    return X;
  }
  // sentado de verdad: la cadera, a la altura a la que lo más bajo del pantalón y del cinturón toca el suelo
  { const g = PE.ropa, v = V(0, 0, 0), S = g.geometry.attributes.aT, X0 = g.geometry.attributes.position; for (let i = 0; i < 2; i++) { C.pon(P, sentado({ k: 0 }), 0); P.G.updateMatrixWorld(true); g.skeleton.update(); let m = 9; for (let j = 0; j < S.count; j++) if (S.getX(j) > 0.5 && S.getX(j) < 2.5 && X0.getY(j) > 0.74 * k) { g.getVertexPosition(j, v); m = Math.min(m, v.y); } YS.v -= m + 0.014; } }      // −14 mm: la carne y la tela se aplastan
  manta = makeManta(THREE, { PE, P, G: P.G, k, posa: kk => { C.pon(P, sentado({ k: kk, x: 0, z: 0, yaw: 0 }), 0); P.G.updateMatrixWorld(true); }, V });

  // ---------------------------------------------------------------- sitios del cuerpo, en el mundo
  const HU = { cabeza: ['head', [0, 0.20, 0.01]], cara: ['head', cara.ojos.toArray()], boca: ['head', cara.boca.toArray()], pecho: ['spine01', [0, 0.02, 0.10]], cintura: ['spine05', [0, 0.03, 0.02]], cadera: ['root', [0, 0, 0]], hombroR: ['upperarm01.R', [0, 0, 0]], hombroL: ['upperarm01.L', [0, 0, 0]], codoR: ['lowerarm01.R', [0, 0, 0]], codoL: ['lowerarm01.L', [0, 0, 0]], munecaR: ['wrist.R', [0, 0, 0]], munecaL: ['wrist.L', [0, 0, 0]], manoR: ['wrist.R', A.off.toArray()], manoL: ['wrist.L', H.OFF.L.toArray()], rodillaR: ['lowerleg01.R', [0, 0, 0]], rodillaL: ['lowerleg01.L', [0, 0, 0]], pieR: ['foot.R', [0, -0.055, 0.05]], pieL: ['foot.L', [0, -0.055, 0.05]] };
  const donde = n => { const [h, o] = HU[n]; P.G.updateMatrixWorld(true); return P.bone[h].localToWorld(V(...o)); }, ancla = n => (HU[n] ? donde(n).toArray() : null);
  // la corriente: entra por la mano derecha, brazo, hombro, pecho, cadera, y baja por las dos piernas hasta la suela
  const hue = (n, y = 0) => P.bone[n].localToWorld(V(0, y, 0)), camino = () => { P.G.updateMatrixWorld(true); const pierna = s => ['upperleg01', 'lowerleg01', 'foot'].map(n => hue(`${n}.${s}`)).concat([donde(`pie${s}`).setY(0.004)]).map(v => v.toArray()); return { brazo: [donde('manoR'), hue('wrist.R'), hue('lowerarm01.R'), hue('upperarm01.R')].map(v => v.toArray()), tronco: [hue('spine01', -0.02), hue('spine03'), hue('spine05'), hue('root')].map(v => v.toArray()), L: pierna('L'), R: pierna('R') }; };
  const X = { G, P, CARA: cara, pon, ancla, camino, casco, manta: manta.G, get cintura() { return { p: ancla('cintura'), ancho: 0.40, fondo: 0.31 }; }, err: () => A.err, tri: PE.tri, dbg: { A, H, PE, C, CA }, AVANCE };
  pon({}); return X;
}
