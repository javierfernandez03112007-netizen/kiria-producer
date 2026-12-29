// ÉL: el que se ata los cordones… y deja la cuerda sin atar. Sentado en el borde de la presa, con una bota subida a la saca de la cuerda. TODO es función pura de t.
//   const N = await makeNovato(THREE, R, ctx) → { G, set(t, cam), ancla('cara' | 'nudo' | 'arnes' | 'puntita', t), BO (las botas), anilla() }
// Las piernas van por el tobillo (en el mundo) y el lado al que apunta la rodilla: la que cuelga y la que está subida son la misma cuenta, y pasan de una a otra sin saltos.
import { cl, mx, sm, kf } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { makeArnes } from './novato_arnes.js';
import { makeBotas } from './cordones.js';
import { on, pega, tramo } from './actor.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export async function makeNovato(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), N = await makeBombero(THREE, R, 'novato', { ropa: { casco: 0xf2c21a, guantes: 0x5c4222, suciedad: 0.30 }, cara: { piel: 0xa06f50, luz: 0.26, barba: 0.10, arrugas: 0.10, sudor: 0.16 } }), { G, P, C, CARA } = N, H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA);
  const NO = SIT.NOVATO, BO = makeBotas(THREE, P); G.add(BO.G); if (P.prendas && P.prendas.guantes) P.prendas.guantes.roughness = 1.25;      // cuero mate: brillaban
  // ------------------------------------------------ el faldón, sentado (va CON los muslos: si no, queda como un aro), y el arnés hecho sobre esa misma tela
  for (const m of P.traje) for (const g of new Set([m.geometry, ...(m.userData.geo || [])])) { const X = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, kk = N.kH, bi = n => P.mesh.skeleton.bones.indexOf(P.bone[n]), sp = bi('spine05'), uL = bi('upperleg02.L'), uR = bi('upperleg02.R'); if (!X || !X.count || g.userData.sentado) continue; g.userData.sentado = true;
    for (let i = 0; i < X.count; i++) { const y = X.getY(i) / kk, x = X.getX(i), z = X.getZ(i); if (y > 1.03 || y < 0.62 || Math.abs(x) > 0.30) continue; const w = new Map(); for (let c = 0; c < 4; c++) { const v = SW.getComponent(i, c); if (v > 0) w.set(SI.getComponent(i, c), (w.get(SI.getComponent(i, c)) || 0) + v); }
      const pi = (w.get(uL) || 0) + (w.get(uR) || 0); if (!w.has(sp) || !pi || (y < 0.9 && [...w.keys()].some(b => b !== sp && b !== uL && b !== uR))) continue;
      const uu = sm(1.03, 0.9, y), de = sm(-0.06 * kk, 0.07 * kk, z), q0 = mx(mx(1, 0.26, sm(0.95, 0.72, y)), mx(1, 0.02, sm(1.00, 0.86, y)), de), q1 = Math.min(q0, mx(1, 0.03, sm(1.01, 0.85, y))), d = Math.min(w.get(sp), uu * (q0 - q1)), l = sm(-0.10, 0.10, x); if (d < 1e-4) continue;
      w.set(sp, w.get(sp) - d); w.set(uL, (w.get(uL) || 0) + d * l); w.set(uR, (w.get(uR) || 0) + d * (1 - l)); const L4 = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), to = L4.reduce((a, b) => a + b[1], 0); for (let c = 0; c < 4; c++) { SI.setComponent(i, c, L4[c] ? L4[c][0] : 0); SW.setComponent(i, c, L4[c] ? L4[c][1] / to : 0); } } SI.needsUpdate = SW.needsUpdate = true; }
  const AR = makeArnes(THREE, P);
  // ------------------------------------------------ la punta de la LENGUA, fuera por la comisura (el gesto de concentrarse)
  const LEN = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x8f2f30, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.4 })); { const g = LEN.geometry, X = g.attributes.position; for (let i = 0; i < X.count; i++) { const x = X.getX(i), z = X.getZ(i); X.setY(i, X.getY(i) * (1 - 0.18 * Math.exp(-((x / 0.22) ** 2)) * (X.getY(i) > 0 ? 1 : 0))); void z; } g.computeVertexNormals(); }
  P.bone.head.add(LEN); LEN.castShadow = true; const lengua = k => { LEN.visible = k > 0.02; const B = CARA.boca; LEN.position.set(0.0105, B.y - 0.0036 - 0.0022 * k, B.z + mx(-0.013, -0.0012, k)); LEN.rotation.set(0.62, 0.30, 0.10); LEN.scale.set(0.0098, 0.0036, 0.0118); };
  { const mo = P.ojos[0].material, f0 = mo.onBeforeCompile; mo.onBeforeCompile = (s, r) => { f0.call(mo, s, r); s.fragmentShader = s.fragmentShader.replace('R = 0.375', 'R = 0.400').replace('vec3 bl = mix(vec3(0.54, 0.475, 0.41), vec3(0.50, 0.27, 0.22)', 'vec3 bl = mix(vec3(0.34, 0.30, 0.26), vec3(0.36, 0.20, 0.17)'); }; mo.customProgramCacheKey = () => 'novato_ojo2'; }      // el blanco del ojo, menos blanco: al sol parecían faros
  // ------------------------------------------------ piernas y brazos después de C.pon
  const HB = s => ['clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist'].map(n => `${n}.${s}`).concat([1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}.${s}`))), HBL = { L: HB('L'), R: HB('R') }, nada = () => {};
  const alC = (q, p) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), x = p.x - q.x, z = p.z - q.z; return V(c * x - s * z, p.y - (q.suelo || 0), s * x + c * z); }, dirC = (q, d) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return V(c * d.x - s * d.z, d.y, s * d.x + c * d.z); };
  const pierna = (q, s, o) => { P._ikPierna(s, alC(q, o.A), dirC(q, o.polo)); P._pieQ(s, o.yaw - q.yaw, o.th); };
  const brazos = (s, capas) => { for (const n of HBL[s]) if (P.bone[n]) P.bone[n].quaternion.identity(); C.brazo(P, s, capas); };
  const frente = V(Math.sin(NO.yaw * GR), 0, Math.cos(NO.yaw * GR)), izq = V(Math.cos(NO.yaw * GR), 0, -Math.sin(NO.yaw * GR));
  let act = null;
  function set(t, cam) {
    const o = window.POSE ? window.POSE({ t, N, P, C, H, BO, V, GR, S, T, SIT, lengua, sonrie, on, pega, tramo, frente, izq, THREE }) : postura(t); act = o; if (!o) return; const q = { rods: [], ...o.q, L: [[1, nada]], R: [[1, nada]] };
    const k0 = P._pierna().ha; q.pies = { L: { x: q.x + 0.1, z: q.z, y: q.y - 0.7, yaw: q.yaw, th: 0, alza: 0 }, R: { x: q.x - 0.1, z: q.z, y: q.y - 0.7, yaw: q.yaw, th: 0, alza: 0 } }; void k0; C.pon(P, q, t);
    for (const s of ['L', 'R']) pierna(q, s, o.piernas[s]); P.G.updateMatrixWorld(true); if (o.tras) o.tras(q); for (const s of ['L', 'R']) brazos(s, o.brazos[s](q)); P.G.updateMatrixWorld(true);
    const c = { ...o.cara }; if (o.mira) { const e = N.mira(o.mira, 0.40, 0.40), [sx, sy] = saltitos(t, 5, 0.02); c.mira = [e[0] + sx, e[1] + sy]; } CARA.set(c); sonrie(o.sonrie || 0); lengua(o.lengua || 0); BO.L.lazo((typeof o.lazoL === 'function' ? o.lazoL() : o.lazoL) || {}); BO.R.lazo((typeof o.lazoR === 'function' ? o.lazoR() : o.lazoR) || {}); if (cam) N.detalle(cam);
  }
  // ================================================================ SENTADO EN EL BORDE
  const SA = SIT.SACA, enCuerpo = (q, p) => alC(q, p);
  function postura(t) {
    const re = Math.sin(t * TAU * 0.27);
    const q = { x: NO.x, z: NO.z, yaw: NO.yaw * GR, y: NO.y, pel: [-0.10, 0, 0], tro: [0.50 + 0.012 * re, 0.10, 0], cab: [-0.10, 0.10, 0.10], mira: null };
    const BI = S.bota(t), A = V(...BI.A); void SA;
    return { q, piernas: { L: { A, polo: V(-0.35, 1, 0.05), yaw: BI.yaw * GR, th: BI.th }, R: { A: V(0.24, -0.40, 0.235), polo: V(0.8, 0.45, 0.6), yaw: 58 * GR, th: -0.35 } },
      brazos: { L: q => mano(q, 'L'), R: q => mano(q, 'R') }, cara: { abre: 0.10, cejas: 0.1, ceno: 0.35 }, lengua: 1, mira: A.clone(), lazoL: laz, lazoR: {} };
  }
  let MA = {}; const laz = () => ({ mano: { L: MA.L, R: MA.R }, k: { L: 1, R: 1 } });
  function mano(q, s) { const m = BO.L.marco(), g = s === 'L' ? 1 : -1, p = m.p.clone().addScaledVector(m.l, 0.115 * g).addScaledVector(m.n, 0.030).addScaledVector(m.u, 0.040); MA[s] = p; const c = alC(q, p.clone().addScaledVector(m.l, 0.035 * g).addScaledVector(m.u, 0.02)); return [[1, H.en({ c, dir: V(-0.35 * g, -0.45, 1), pal: V(-g, -0.25, 0), codo: V(0.9 * g, -0.6, -0.4), puno: 0.72, tope: 0.9 })]]; }
  set(0);
  const ancla = (n, t) => { if (n === 'cara') return N.deB(N.ojosB()); if (n === 'nudo') return BO.L.marco().p; return null; };
  return { G, set, N, H, BO, AR, ancla, frente: () => V(0, 0, 1).applyQuaternion(P._qCuerpo('spine02')).applyQuaternion(P.G.quaternion), anilla: () => { P.G.updateMatrixWorld(true); return AR.anilla(); }, postura };
}
