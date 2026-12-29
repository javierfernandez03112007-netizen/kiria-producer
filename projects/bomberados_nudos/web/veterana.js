// LA VETERANA (casco rojo): está junto al pretil, lo ve, echa a correr, se tira y CLAVA la punta contra el suelo a un palmo del vacío; se arrodilla, la levanta y enseña las tres formas (formas.js); ata el ocho y ¡clac! en los seguros. TODO es función pura de t.
//   const B = await makeVeterana(THREE, R, ctx) → { G, set(t, cam), ancla('cara' | 'mano', t), F (las formas), manos(t) }
import { cl, mx, sm, kf } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { puno } from './pertiga_kit.js';
import { makeFormas, PU } from './formas.js';
import { pega, tramo } from './actor.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export async function makeVeterana(THREE, R, ctx) {
  const { S, T, SIT, M } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
  const B = await makeBombero(THREE, R, 'veterana', { ropa: { casco: 0xa81a12, guantes: 0x33291f, suciedad: 0.42 }, cara: { luz: 0.16, piel: 0x8d5a3e, sudor: 0.10, tizne: 0.05 } }), { G, P, C, CARA } = B, H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), F = makeFormas(THREE, S, SIT), VE = SIT.VETERANA;
  const PR = { R: puno(THREE, P, 'R', { r: SIT.RC, n: 0.040 }), L: puno(THREE, P, 'L', { r: SIT.RC, n: 0.040 }) };
  // PELLIZCA la cuerda: el índice y el pulgar cerrados; los otros tres, cada vez más abiertos (no un puño)
  for (const s of ['L', 'R']) for (const [f, k] of [[3, 0.72], [4, 0.50], [5, 0.36]]) for (let j = 1; j <= 3; j++) { const q = PR[s].ang[`finger${f}-${j}.${s}`]; if (q) q.slerp(new Q4(), 1 - k); }
  // el puño del guante va 4 cm inflado (para la chaqueta vieja) y, con la muñeca doblada, sus picos asomaban por la bocamanga como púas: se ciñe a la muñeca (1 cm)
  { const g = P.mesh.geometry, A = g.attributes.position, N = g.attributes.normal, I = g.index, mt = P.mesh.material, gi = g.groups.find(q => mt[q.materialIndex] === P.prendas.guantes), X = P.C.pos, nv = P.C.nv, ya = new Set(); if (gi) for (let k = gi.start; k < gi.start + gi.count; k++) { const i = I.getX(k); if (ya.has(i)) continue; ya.add(i); const n = [N.getX(i), N.getY(i), N.getZ(i)], q = [A.getX(i), A.getY(i), A.getZ(i)], gr = i < nv ? (q[0] - X[i * 3]) * n[0] + (q[1] - X[i * 3 + 1]) * n[1] + (q[2] - X[i * 3 + 2]) * n[2] : 0.040, d = Math.max(0, gr - 0.010); if (d > 0) A.setXYZ(i, q[0] - n[0] * d, q[1] - n[1] * d, q[2] - n[2] * d); } A.needsUpdate = true; }
  const alC = (q, p) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), x = p.x - q.x, z = p.z - q.z; return V(c * x - s * z, p.y, s * x + c * z); }, dirC = (q, d) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return V(c * d.x - s * d.z, d.y, s * d.x + c * d.z); };
  // ================================================================ la carrera
  const L0 = VE.lejos, b0 = { x: L0.x, z: L0.z, yaw: L0.yaw * GR }, bC = { x: VE.clava.x, z: VE.clava.z, yaw: VE.clava.yaw * GR }, bF = { x: VE.formas.x, z: VE.formas.z, yaw: VE.formas.yaw * GR }, tC = TB.clava, t1 = tC - 0.30;
  const CA = C.camino(C.ritmo([[L0.x, L0.z], [-5.6, -3.45], [-3.4, -2.9], [-1.4, -2.40], [0.16, -1.98], [0.66, -1.70]], TB.corre, t1, 1.35, 1.0), P.info.H, { rumbo0: 95 * GR, paso: 1.0 });
  // ================================================================ las posturas
  const REP = [[1, H.dirs({ ua: [0.24, -1, 0.06], la: [0.16, -1, 0.40], dir: [0.05, -1, 0.35], pal: [-1, 0, 0], puno: 0.35 })]];
  const pretil = t => ({ ...b0, y: B.yCad, pel: [0.03, 0, 0.01], tro: [0.10, 0, 0], cab: [0.05, 0, 0], pies: { L: C.pie(b0, 0.11, 0.02, 0.10), R: C.pie(b0, -0.11, -0.02, -0.12) }, rods: [], mira: [[-9, V(L0.x + 1, 1.0, -20)], [TB.ve, V(1.2, 0.2, -0.3), 0.30]], L: REP, R: REP });
  const vuelta = t => { const y = mx(b0.yaw, 95 * GR, sm(TB.ve + 0.10, TB.corre + 0.10, t)), b = { ...b0, yaw: y }, eh = H.dirs({ ua: [0.55, 0.30, 0.8], la: [0.15, 0.9, 0.55], dir: [0.1, 1, 0.35], pal: [0, 0.1, 1], puno: 0.10 }); return { ...pretil(t), yaw: y, tro: [0.12, 0, 0], pies: { L: C.paso(C.pie(b0, 0.11, 0.02, 0.10), C.pie(b, 0.10, 0.10, 0), sm(TB.ve + 0.12, TB.ve + 0.40, t)), R: C.paso(C.pie(b0, -0.11, -0.02, -0.12), C.pie(b, -0.10, -0.10, 0), sm(TB.ve + 0.24, TB.ve + 0.50, t)) }, R: [[1, REP[0][1]], [sm(TB.ve + 0.05, TB.ve + 0.30, t), eh]] }; };
  // se tira DE RODILLAS (patina un palmo) con el brazo derecho estirado: la palma cae sobre la cuerda y la punta blanca asoma por detrás del guante
  const KN = window.KN || {}, PT = V(SIT.PT[0], 0.0, SIT.PT[2]); let KC, KF, KA;
  const pon0 = () => { const ab = 0.125, lz = KN.lz ?? 0.373, lf = KN.lf ?? 0.02, bA = { x: bC.x - 0.02, z: bC.z - 0.42, yaw: bC.yaw + 0.10 }; KC = { L: C.arrodilla(P, 'L', bC, ab, lz), R: C.arrodilla(P, 'R', bC, -ab, lz) }; KA = { L: C.arrodilla(P, 'L', bA, ab, lz), R: C.arrodilla(P, 'R', bA, -ab, lz) }; KF = { L: C.arrodilla(P, 'L', bF, ab, lf), R: C.arrodilla(P, 'R', bF, -ab, lf) }; }; pon0(); window.PON0 = o => { Object.assign(KN, o); Object.assign(bC, o.bC || {}); Object.assign(bF, o.bF || {}); pon0(); };
  const mzK = (A, B, k) => { const o = { pies: {}, rods: [] }; for (const s of ['L', 'R']) { const a = A[s], b = B[s], K = a.rod.K.clone().lerp(b.rod.K, k); o.rods.push({ s, w: 1, K }); o.pies[s] = { ...a.pie, x: mx(a.pie.x, b.pie.x, k), z: mx(a.pie.z, b.pie.z, k), yaw: mx(a.pie.yaw, b.pie.yaw, k) }; } return o; };
  const palma = (alto, puno = 0.22) => q => H.en({ c: alC(q, PT.clone().add(V(KN.hx ?? 0.000, 0.052 + alto, KN.hz ?? 0.022))), dir: dirC(q, V(KN.dx ?? 0.02, -0.42 - 0.8 * alto, 1)), pal: dirC(q, V(0, -1, 0)), codo: V(-0.9, 0.35, -0.2), puno, hombro: [0, 0.16, 0.05] });
  const apoyo = q => H.en({ c: alC(q, V(KN.ax ?? 1.327, 0.03, KN.az ?? -0.462)), dir: V(0.35, -0.1, 1), pal: V(0, -1, 0), codo: V(0.9, 0.3, -0.5), puno: 0.10 });
  const tirada = (t, k) => { const kk = mzK(KA, KC, k), q = { ...bC, x: mx(bC.x - 0.02, bC.x, k), z: mx(bC.z - 0.42, bC.z, k), y: mx(0.42, KN.cy ?? 0.250, k), pel: [mx(0.35, KN.pel ?? 0.787, k), 0, 0], tro: [mx(0.35, KN.tro ?? 0.252, k), (KN.gi ?? 0.358) * k, (KN.la ?? 0.088) * k], cab: [KN.ca ?? -0.59, 0, 0], pies: kk.pies, rods: kk.rods, mira: [[-9, PT], [tC + 0.08, V(2.35, 0.62, 0.0), 0.24]] }; /* clavada… y levanta la cara hacia el dron: «¡uf!» */ q.L = [[1, apoyo(q)]]; q.R = [[1, palma(mx(0.30, 0, k * k))(q)]]; return q; };
  // de rodillas, enseñando la cuerda. Las manos, donde dice formas.js
  const eje = (y, giro, z) => { const Yq = y.clone().normalize(), Z = z.clone(); Z.addScaledVector(Yq, -Z.dot(Yq)).normalize(); const q = new Q4().setFromRotationMatrix(new M4().makeBasis(V(0, 0, 0).crossVectors(Yq, Z), Yq, Z)); return giro ? new Q4().setFromAxisAngle(Yq, giro).multiply(q) : q; };
  const mano = (s, m, suelta = 0, lejos = 0) => PR[s].lleva(m.p, eje(m.y, m.giro, m.z), V(s === 'L' ? 0.95 : -0.95, -1, -0.10), { suelta, hombro: [0, 0.30 * lejos, 0.06 * lejos] });
  // y con el ocho hecho se dobla hasta el suelo y lo mete en el mosquetón: ¡clac! (kb)
  const ensena = t => { const c = S.cuento(t) ?? t, m = F.manos(Math.min(c, TB.clac)), re = Math.sin(t * TAU * 0.28), kz = sm(TB.clac + 0.02, TB.clac + 0.44, c), kb = sm(TB.ocho - 0.10, TB.clac - 0.10, c) * (1 - kz); const q = { ...bF, x: bF.x + (KN.qx ?? 0.16) * kb, z: bF.z + (KN.qz ?? -0.06) * kb, yaw: bF.yaw + (KN.qw ?? 0.479) * kb, y: mx(0.55, KN.qy ?? 0.56, kb), pel: [mx(0.06, KN.qp ?? 1.10, kb), 0, 0.01], tro: [mx(0.07, KN.qt ?? 0.313, kb) + 0.010 * re, mx((KN.fg ?? 0.156) + (KN.fc ?? 0.107) * Math.cos(Math.PI * F.cru(c)), KN.qg ?? 0.016, kb), 0.01], cab: [mx(0.02, -0.20, kb), 0, 0.03 * (1 - kb)], pies: { L: KF.L.pie, R: KF.R.pie }, rods: [KF.L.rod, KF.R.rod], mira: [[-9, V(1.55, 1.10, -0.25)], [TB.levanta + 0.25, ctx.cam ? ctx.cam.position.clone() : V(2.4, 0.9, -0.7), 0.30], [TB.u0 + 0.10, V(...(KN.mc || [1.56, 1.10, -0.06])), 0.35], [TB.ocho - 0.02, V(1.40, 0.04, -0.28), 0.34]] }; q.L = [[1, H.dirs({ ua: [0.24, -1, 0.10], la: [0.05, -0.75, 0.75], dir: [-0.05, -0.8, 0.8], pal: [-1, 0, 0], puno: 0.3 })], [sm(TB.levanta + 0.16, TB.coge, c), mano('L', m.L, 0, mx(mx(0.6, F.cru(c), sm(TB.u0, TB.u1, c)), 1, kb))]]; q.R = [[1, mano('R', m.R, 0, mx(1 - F.cru(c), 1, kb))]]; if (kz > 0) for (const s of ['L', 'R']) q[s].push([sm(0, 0.45, kz), H.dirs({ ua: [0.24, -1, 0.10], la: [0.05, -0.70, 0.80], dir: [-0.05, -0.8, 0.8], pal: [-1, 0, 0], puno: 0.3 })]);      /* ¡clac!, y se levanta */ return q; };

  function postura(t, c) {
    if (c === null) return null; if (c < TB.ve) return pretil(t); if (c < TB.corre) return vuelta(t);
    const d0 = tC - 0.48, kd = sm(d0, tC, c);                                                         // cae de rodillas
    if (c < tC) { const a = C.marcha(P, CA, Math.min(c, t1)); a.mira = [[-9, V(1.05, 0, -0.2)]]; if (kd <= 0) return c < TB.corre + 0.2 ? C.mez(vuelta(TB.corre), a, sm(TB.corre, TB.corre + 0.2, c)) : a;
      const kr = sm(tC - 0.20, tC, c), b = tirada(t, kr), kg = sm(d0, tC - 0.18, c), m = C.mez(a, b, kg); m.pies = { L: C.paso(a.pies.L, b.pies.L, cl((c - d0) / 0.30), 0.04), R: C.paso(a.pies.R, b.pies.R, cl((c - d0 - 0.02) / 0.28), 0.05) }; m.rods = b.rods.map(r => ({ ...r, w: sm(d0 + 0.12, tC - 0.18, c) })); return m; }
    const kL = sm(TB.levanta, TB.arriba + 0.14, c), a = tirada(t, 1); if (kL <= 0) return a; const b = ensena(t), m = C.mez(a, b, kL), kk = mzK(KC, KF, kL); m.pies = kk.pies; m.rods = kk.rods;
    // la mano derecha, siempre con la punta (no se mezcla la postura: se mezcla el agarre)
    const mm = F.manos(c); m.R = [[1, (P, s) => palma(0)(m)(P, s)], [sm(TB.levanta - 0.02, TB.levanta + 0.16, c), mano('R', mm.R, 0, 1 - F.cru(c))]]; m.L = kL < 1 ? [[1, (P, s) => apoyo(m)(P, s)], [sm(TB.levanta, TB.levanta + 0.30, c), b.L[0][1]], [b.L[1][0], b.L[1][1]]] : b.L; return m;
  }
  const ERR = () => { const o = {}; for (const s of ['L', 'R']) o[s] = +(PR[s].err() || 0).toFixed(3); return o; };
  function set(t, cam) {
    const c = S.cuento(t) ?? (t < TB.clac + 1.2 ? t : null); if (window.POSV) { const o = window.POSV({ t, c, B, P, C, H, V, GR, S, T, SIT, F, PR, mano, tirada, ensena }); if (!o) return; G.visible = true; C.pon(P, o, t); cara(t, c, o, cam); return; }
    const q = c === null ? null : postura(t, c); G.visible = !!q; if (!q) return; C.pon(P, q, t); cara(t, c, q, cam);
  }
  const E = { abre: 0, ancha: 0, cejas: 0, ceno: 0, eleva: 0, son: 0, entorna: 0, ojoAbre: 0 }, mzc = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = mx(a[n] || 0, b[n] || 0, k); return o; };
  const VEO = { abre: 0.30, u: 0.2, cejas: 0.9, ojoAbre: 0.9 }, CORRO = { abre: 0.22, ancha: 0.3, ceno: 0.45, cejas: 0.1, eleva: 0.2 }, UF = { abre: 0.16, ancha: 0.2, cejas: 0.35, ceno: 0.2, son: 0.2 }, MAES = { abre: 0.02, son: 0.45, cejas: 0.25, ancha: 0.1 };
  function cara(t, c, q, cam) {
    let f = { ...E }; f = mzc(f, VEO, sm(TB.ve + 0.06, TB.ve + 0.2, c)); f = mzc(f, CORRO, sm(TB.corre, TB.corre + 0.3, c)); f = mzc(f, UF, sm(tC + 0.10, tC + 0.35, c)); f = mzc(f, MAES, sm(TB.levanta + 0.2, TB.arriba + 0.2, c));
    const p = c < TB.ve ? V(L0.x + 1, 1, -20) : c < TB.levanta + 0.25 ? PT : c < TB.u0 + 0.08 && cam ? cam.position : F.manos(c).R.p.clone().lerp(F.manos(c).L.p, 0.5).add(V(0, -0.08, 0)), [sx, sy] = saltitos(t, 9, 0.02), e = B.mira(p, 0.34, 0.30); f.mira = [e[0] + sx, cl(e[1] + sy, -0.30, 0.20)]; f.parpado = Math.max(parpadeo(t, 3.1, []), 0.7 * Math.max(0, -e[1] - 0.05)); CARA.set(f); sonrie(f.son || 0); if (cam) B.detalle(cam);
  }
  set(TB.u1); const ancla = (n, t) => { if (!G.visible) return null; if (n === 'veterana') return B.deB(B.ojosB()); if (n === 'manoR') return F.manos(S.cuento(t) ?? 0).R.p; return null; };
  return { G, set, ancla, ERR, H, B, F, P, manos: t => F.manos(S.cuento(t)), pose: postura };
}
