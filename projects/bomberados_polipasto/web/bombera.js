// ELLA: la bombera que sube a un hombre de cien kilos con UNA mano. En la esquina de la azotea, la bota izquierda en el pretil; tira con la IZQUIERDA y la otra, en la cadera. TODO es función pura de t.
//   const B = await makeBombera(THREE, R, ctx) → { G, set(t, cam), ancla('ella' | 'agarre' | 'casco', t), B }
// El puño va en S.puno3(t): tira hacia arriba, suelta lo justo, baja por la cuerda (la sujeta el antirretorno) y vuelve a coger. El tronco, la cadera y el hombro van con el tirón.
import { cl, mx, sm } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { makeArnes } from './novato_arnes.js';
import { puno } from './pertiga_kit.js';
import { tramo, mezCara } from './actor.js';
import { Tubo, matCuerda, denso } from './tubo.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export async function makeBombera(THREE, R, ctx) {
  const { S, T, SIT, P: anclaDe } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), Q4 = THREE.Quaternion, M4 = THREE.Matrix4, BO = SIT.BOMBERA;
  const B = await makeBombero(THREE, R, 'veterana', { ropa: { casco: 0xe2ddd0, guantes: 0x4a3420, suciedad: 0.28, color: 0x1d2740 }, cara: { luz: 0.26, piel: 0x8d5f45, sudor: 0.08, tizne: 0.02 } }), { G, P, C, CARA } = B, H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), PR = puno(THREE, P, 'L', { r: SIT.RC, n: 0.040 });
  // el puño del guante, ceñido a la muñeca (como en «¡Sin atar!»: inflado, sus picos asomaban por la bocamanga)
  { const g = P.mesh.geometry, A = g.attributes.position, N = g.attributes.normal, I = g.index, mt = P.mesh.material, gi = g.groups.find(q => mt[q.materialIndex] === P.prendas.guantes), X = P.C.pos, nv = P.C.nv, ya = new Set(); if (gi) for (let k = gi.start; k < gi.start + gi.count; k++) { const i = I.getX(k); if (ya.has(i)) continue; ya.add(i); const n = [N.getX(i), N.getY(i), N.getZ(i)], q = [A.getX(i), A.getY(i), A.getZ(i)], gr = i < nv ? (q[0] - X[i * 3]) * n[0] + (q[1] - X[i * 3 + 1]) * n[1] + (q[2] - X[i * 3 + 2]) * n[2] : 0.040, d = Math.max(0, gr - 0.010); if (d > 0) A.setXYZ(i, q[0] - n[0] * d, q[1] - n[1] * d, q[2] - n[2] * d); } A.needsUpdate = true; }
  const AR = makeArnes(THREE, P, {}), CB = new Tubo(THREE, { n: 40, nr: 8, r: 0.0065, mat: matCuerda(THREE, { r: 0.0065, colores: { base: [196, 30, 22], osc: [96, 12, 10], test: [240, 226, 190], testigos: [1, 2, 8, 9] } }) }); G.add(CB.o);
  const alC = (q, p) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), x = p.x - q.x, z = p.z - q.z; return V(c * x - s * z, p.y - (q.suelo || 0), s * x + c * z); }, dirC = (q, d) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return V(c * d.x - s * d.z, d.y, s * d.x + c * d.z); };
  const caras = (c, K) => { let f = K[0][1]; for (let i = 1; i < K.length; i++) f = mezCara(f, K[i][1], sm(K[i][0], K[i][0] + (K[i][2] ?? 0.22), c)); return f; };
  // la cuerda sube por el puño: +Y de la pieza, a lo largo de la cuerda (hacia el pulgar); +Z, hacia la muñeca
  const ejeMano = (y, z) => { const Y = y.clone().normalize(), Z = z.clone(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); return new Q4().setFromRotationMatrix(new M4().makeBasis(V(0, 0, 0).crossVectors(Y, Z), Y, Z)); };
  const yaw0 = BO.yaw * GR, b = { x: BO.x, z: BO.z, yaw: yaw0 }, FU = { abre: 0.10, son: 0.20, cejas: 0.10, ancha: 0.15, ceno: 0.25 }, GUIN = { abre: 0.10, son: 0.95, ancha: 0.35, cejas: 0.45 }, EXPL = { abre: 0.14, son: 0.45, cejas: 0.5, ancha: 0.15 }, BIEN = { abre: 0.22, son: 1.0, ancha: 0.4, cejas: 0.5 };
  let q0 = null; const PB = V(SIT.CASA.x0 + 0.115, SIT.ALBA - SIT.PISO, -0.17);
  function set(t, cam) {
    const c = S.cuento(t), a = S.tiron(t), m = S.puno3(t, V), k = m.k, re = Math.sin(t * TAU * 0.30), kS = sm(TB.choca - 0.50, TB.choca + 0.60, c), esf = a.quieta ? 0 : a.tira ? Math.sin(Math.PI * cl(a.u / 0.58)) : 0, CM = cam ? cam.position.clone() : V(26.6, 28, -1.2), EL = anclaDe('hombre', t) || V(29.3, 23.8, 0.6);
    const o = window.POSB ? window.POSB({ t, c, k, B, P, C, H, V, GR, S, T }) : {}, yaw = yaw0 + 0.10 * (k - 0.5);
    const q = { x: b.x + 0.030 * k, z: b.z - 0.012 * k, yaw, suelo: SIT.PISO, y: B.yCad - 0.075 + 0.030 * k - 0.05 * kS, pel: [0.16 - 0.08 * k + 0.14 * kS, 0.05, 0.03], tro: [mx(0.40, 0.17, k) + 0.010 * re + (window.INC ?? 0.66) * kS, mx(-0.24, 0.02, k), mx(0.10, -0.02, k)], cab: [0, 0, 0.04 * Math.sin(c * 1.1)], rods: [], ...o.q };
    q.pies = { L: { x: PB.x, y: PB.y, z: PB.z, yaw: yaw0 + 0.10, th: 0, alza: 0, ab: 0.16 }, R: { ...C.pie(b, -0.135, -0.13, -0.42) } };
    const PLA = V(29.36, c < T.cada ? 26.25 : S.placa(t), 0.62); q.mira = [[-9, CM], [T.polipasto - 0.1, PLA, 0.4], [T.cada, CM, 0.45], [T.una4 + 0.1, PLA, 0.4], [T.cuatro2 + 0.10, CM, 0.4], [T.carga, EL, 0.4], [TB.cinco - 0.10, CM, 0.35], [T.sin7 - 0.1, EL.clone().lerp(CM, 0.30), 0.35], [TB.vuelve - 0.35, CM, 0.35]];
    // la izquierda, en la cuerda: los dedos alrededor, el pulgar hacia arriba; la muñeca, hacia ella
    q.L = [[1, PR.lleva(m.p, ejeMano(m.eje, V(b.x - m.p.x, 0.10, b.z - m.p.z).add(V(0.18, -0.20, -0.05))), V(0.55, -1, -0.10), { suelta: S.suelta(t), hombro: [0, 0.16 + 0.10 * (1 - k), 0.05 + 0.22 * k] })]];
    // la derecha, en la cadera, el codo hacia fuera; en «empieza en tu MANO» la enseña, abierta; al final coge al hombre del brazo
    const cad = H.en({ c: (P) => P._local('spine05').add(V(-0.205, -0.005, 0.045)), dir: V(0.42, -0.55, 0.72), pal: V(1, 0.05, -0.10), codo: V(-1, 0.05, -0.55), puno: 0.35, tope: 1.0 });
    const ense = H.dirs({ ua: [0.58, -0.45, 0.45], la: [0.45, 0.80 + 0.05 * Math.sin(c * 7), 0.50], dir: [0.30, 1, 0.25], pal: [-0.05, 0.10, 1], puno: 0.03 });
    const coge = H.en({ c: () => alC(q, agarre(t)), dir: dirC(q, V(-0.8, -0.35, 0.5)), pal: dirC(q, V(0.1, -1, 0.1)), codo: V(-0.7, -0.5, -0.2), puno: 0.6, hombro: [0, 0.25, 0] });
    q.R = [[1, cad], [tramo(c, T.una1 - 0.05, T.un2 + 0.1, 0.25, 0.3), ense], [kS, coge]]; if (o.L) q.L = o.L; if (o.R) q.R = o.R; C.pon(P, q, c); P.G.updateMatrixWorld(true); q0 = q;
    const f = { ...caras(c, [[-9, GUIN], [T.cien1 - 0.1, FU, 0.3], [T.con1 - 0.05, GUIN, 0.25], [T.polipasto, EXPL, 0.3], [T.empieza - 0.1, EXPL], [T.cinco6b, BIEN, 0.25], [T.sin7, FU, 0.3], [TB.choca + 0.2, BIEN, 0.3]]) }, mi = c < T.cien1 - 0.1 ? CM : c < T.con1 ? EL : c < T.polipasto - 0.05 ? CM : c < T.cada + 0.05 ? PLA : c < T.una4 + 0.15 ? CM : c < T.cuatro2 + 0.20 ? PLA : c < T.carga + 0.05 ? CM : c < TB.cinco ? EL : c < T.sin7 - 0.05 || c > TB.vuelve - 0.2 ? CM : EL;      // con c (y no t): al final vuelve a mirar a la cámara, como en el primer fotograma
    f.dolor = (f.dolor || 0) + 0.25 * esf; f.ceno = (f.ceno || 0) + 0.25 * esf; const e = B.mira(mi, 0.40, 0.34), [sx, sy] = saltitos(t, 3, 0.02); f.mira = [cl(e[0] + sx, -0.38, 0.38), cl(e[1] + sy, -0.34, 0.24)]; f.parpado = Math.max(parpadeo(t, 2.2, [T.cien1 - 0.05, T.polipasto - 0.05]), 0.55 * Math.max(0, -e[1] - 0.05)); CARA.set(f); sonrie((f.son || 0) * (1 - 0.35 * esf)); if (cam) B.detalle(cam);
    // su cabo de seguro, de la espalda al mástil
    const d = P.mesh.localToWorld(P._local('spine02').add(V(0, 0.10, -0.165).applyQuaternion(P._qCuerpo('spine02')))), M = V(SIT.MASTIL.x, SIT.PISO + 1.30, SIT.MASTIL.z), L = []; for (let i = 0; i <= 10; i++) { const u = i / 10, p = d.clone().lerp(M, u); p.y -= 0.34 * 4 * u * (1 - u); L.push(p); } CB.pon(denso(THREE, L, 40), { v0: 0 });
  }
  const agarre = t => V(...(window.AGA || [SIT.CASA.x0 - 0.20, SIT.ALBA + 0.17, 0.27]).map(x => x + 0 * t));
  const ancla = (n, t) => { if (n === 'ella') return B.deB(B.ojosB()); if (n === 'casco') return B.deB(B.ojosB()).add(V(0, 0.24, 0)); if (n === 'agarre') return agarre(t); return null; };
  set(0); return { G, set, ancla, B, H, AR, PR, q: () => q0, err: () => PR.err() };
}
