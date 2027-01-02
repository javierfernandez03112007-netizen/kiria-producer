// ELLA: llega corriendo por el rellano, lo agarra del pijama y lo saca del hueco de un tirón. «Parado, sí» (la cabina). «Apagado… no» (señala arriba, al motor: el dron sube con su dedo).
// Luego, ABAJO DEL TODO: abre la puerta más baja, mira con la linterna dónde está la cabina, y cierra. Y por la emisora, con el de arriba.
//   const B = await makeBombera(THREE, R, ctx) → { G, set(t, cam), ancla('ella' | 'radio_ella' | 'foco', t), B }      TODO es función pura de t
import { cl, mx, sm, kf } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { zancadas } from './zancadas.js';
import { gestos, caras, entre } from './gestos.js';
import { emisora, linterna, haz } from './cosas.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
// el puño del guante, ceñido a la muñeca (inflado, sus picos asomaban por la bocamanga)
export const cineGuante = P => { const g = P.mesh.geometry, A = g.attributes.position, N = g.attributes.normal, I = g.index, mt = P.mesh.material, gi = g.groups.find(q => mt[q.materialIndex] === P.prendas.guantes), X = P.C.pos, nv = P.C.nv, ya = new Set(); if (gi) for (let k = gi.start; k < gi.start + gi.count; k++) { const i = I.getX(k); if (ya.has(i)) continue; ya.add(i); const n = [N.getX(i), N.getY(i), N.getZ(i)], q = [A.getX(i), A.getY(i), A.getZ(i)], gr = i < nv ? (q[0] - X[i * 3]) * n[0] + (q[1] - X[i * 3 + 1]) * n[1] + (q[2] - X[i * 3 + 2]) * n[2] : 0.040, d = Math.max(0, gr - 0.010); if (d > 0) A.setXYZ(i, q[0] - n[0] * d, q[1] - n[1] * d, q[2] - n[2] * d); } A.needsUpdate = true; };
export async function makeBombera(THREE, R, ctx) {
  const { S, T, SIT, P: anclaDe } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), N3 = SIT.N[3], N0 = SIT.N[0], PI = SIT.PISO, TI = TB.tira;
  const B = await makeBombero(THREE, R, 'veterana', { ropa: { casco: 0xe2ddd0, guantes: 0x4a3420, suciedad: 0.26, color: 0x1d2740 }, cara: { luz: 0.26, piel: 0x8d5f45, sudor: 0.10, tizne: 0.02 } }), { G, P, C, CARA, yCad } = B, H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), Z = gestos(THREE, H); cineGuante(P);
  const RA = emisora(THREE), LI = linterna(THREE), HZ = haz(THREE); G.add(RA, LI, HZ); const aB = B.aB, aBf = p => () => aB(p), W = (x, y, z) => () => V(x, y, z);
  // ================================================================ 1 · corre, agarra y tira · 2 · «parado, sí; apagado… no»
  const K1 = C.camino([[-0.55, 29.10, -5.12], [-0.12, 29.07, -4.60], [TI - 0.30, 29.07, -0.90]], P.info.H, { paso: 1, rumbo0: -0.3 }), t1 = TI - 0.30;
  const bas = c => ({ x: kf(c, [[TI, 29.07], [TI + 0.8, 28.98]]), z: c < TI ? -0.90 : mx(-0.90, -1.92, 1 - Math.pow(1 - cl((c - TI) / 0.70), 2.0)), yaw: kf(c, [[TI + 0.50, 0], [TI + 1.10, -66 * GR]]) });
  const fin1 = C.marcha(P, K1, t1).pies, PF = zancadas(C, bas, { L: () => fin1.L, R: () => fin1.R }, [['L', t1, t1 + 0.16, { ab: 0.14, ad: 0.16, lead: 0 }], ['R', TI + 0.06, TI + 0.24, { ab: 0.15, ad: -0.28, gy: 0.35 }], ['L', TI + 0.22, TI + 0.40, { ab: 0.14, ad: -0.12, gy: 0.15 }], ['R', TI + 0.38, TI + 0.56, { ab: 0.15, ad: -0.16, gy: 0.35 }], ['L', TI + 0.56, TI + 0.76, { ab: 0.14, ad: 0.04, gy: 0.2 }], ['R', TI + 0.76, TI + 0.98, { ab: 0.14, ad: 0.00, gy: 0.3 }], ['L', TI + 0.96, TI + 1.16, { ab: 0.14, ad: 0.02, gy: 0.2 }]], { lead: 0.02 });
  const garra = (s, n, dx, dy) => H.en({ c: () => aB(anclaDe(n, 0).add(V(dx, dy, -0.012))), dir: P2 => aB(anclaDe(n, 0).add(V(dx, dy, 0))).sub(P2._local(`upperarm01.${s}`)).add(V(0, 0.10, 0)).normalize(), pal: V(s === 'L' ? -0.25 : 0.25, -0.75, 0.55), codo: V(s === 'L' ? 0.9 : -0.9, -0.55, 0), puno: 0.72, tope: 1.0, hombro: [0, 0.22, 0.05] });
  function gancho(c) {
    const ll = sm(t1 - 0.34, t1 + 0.10, c), su = sm(TI + 0.58, TI + 0.86, c), b = bas(c), re = Math.sin(c * TAU * 0.5); let q;
    const plan = { x: b.x, z: b.z, yaw: b.yaw, suelo: N3, y: yCad + kf(c, [[TI - 0.1, -0.055], [TI + 0.20, -0.10], [TI + 0.55, -0.07], [TI + 1.0, -0.02]]), pel: [kf(c, [[TI - 0.05, 0.22], [TI + 0.20, -0.10], [TI + 0.45, -0.14], [TI + 0.9, 0.03]]), 0, 0], tro: [kf(c, [[TI - 0.05, 0.38], [TI + 0.20, -0.08], [TI + 0.45, -0.10], [TI + 0.95, 0.06]]) + 0.02 * re * su, 0, 0], cab: [kf(c, [[T.parado2 - 0.02, 0], [T.parado2 + 0.14, 0.24], [T.parado2 + 0.30, -0.03], [T.parado2 + 0.46, 0.14], [T.parado2 + 0.62, 0]]), 0, 0], rods: [], pies: PF(c), L: [[1, Z.rel]], R: [[1, Z.rel]] };
    if (c < t1) { q = C.marcha(P, K1, Math.max(c, K1.t0)); q.suelo = N3; q.tro = [q.tro[0] + 0.10, q.tro[1], q.tro[2]]; } else if (c < t1 + 0.16) { q = C.mez(C.marcha(P, K1, t1), plan, sm(t1, t1 + 0.16, c)); q.suelo = N3; q.pies = PF(c); } else q = plan;
    const CA = V(28.9, S.cab(c) + 1.0, 0.7), EL = anclaDe('vecino', c) || V(29.1, N3 + 1.5, -1.4), MO = V(29.3, PI + 1.2, 0.5), sub = sm(TB.sube2 - 0.14, TB.sube2 + 0.18, c), of = entre(c, TB.par2 - 0.14, TB.sube2 - 0.10, 0.2, 0.22), ag = ll * (1 - su);
    q.mira = [[-9, V(29.07, N3 + 1.2, -0.2)], [TI + 0.34, CA, 0.25], [T.no2 + 0.05, EL, 0.3], [TB.par2 - 0.10, CA, 0.25], [TB.sube2 - 0.10, MO, 0.3]];
    q.L = [...q.L, [ag, garra('L', 'lomo', 0.085, 0.03)], [su * 0.999, Z.rel], [of, Z.ofrece('L', () => CA)], [sub, Z.apunta('L', () => MO, { largo: 0.53, bote: 0.03 * Math.sin((c - TB.sube2) * 13) * Math.exp(-Math.max(0, c - TB.sube2) * 2) })]]; q.R = [...q.R, [ag, garra('R', 'espalda', -0.070, -0.01)], [su * 0.999, Z.rel], [sm(T.no2, T.no2 + 0.3, c), Z.cad('R')]]; return q;
  }
  // ================================================================ 5 · abajo del todo: abre, mira (con la linterna) y cierra · 7 · la emisora
  const bG = { x: 29.02, z: -0.50, yaw: 4 * GR }, bR = { x: 28.72, z: -1.18, yaw: -112 * GR }, tV = TB.cierra + 0.36, baG = c => { const k = sm(tV, tV + 0.66, c); return { x: mx(bG.x, bR.x, k), z: mx(bG.z, bR.z, k), yaw: mx(bG.yaw, bR.yaw, k) }; };
  const PG = zancadas(C, baG, { L: () => C.pie(bG, 0.13, 0.08, 0.15), R: () => C.pie(bG, -0.14, -0.14, -0.25) }, [['R', tV + 0.00, tV + 0.22], ['L', tV + 0.18, tV + 0.40], ['R', tV + 0.36, tV + 0.58], ['L', tV + 0.52, tV + 0.74]], { gy: 0.22 });
  const hoja = (f, t) => mx(29.50, 28.655, S.puerta(f, t)), PZ = () => V(29.06, S.cab(S.tReal ?? 14) - SIT.CAB.bajo, 0.80);
  function abajo(c) {
    const b = baG(c), re = Math.sin(c * 1.6), mi = entre(c, TB.mira - 0.10, TB.cierra - 0.02, 0.28, 0.22), ab = entre(c, TB.cae, TB.abre + 0.24, 0.2, 0.2), ce = entre(c, TB.cierra - 0.14, TB.cierra + 0.22, 0.14, 0.2), ra = sm(TB.habla - 0.55, TB.habla - 0.10, c), xh = hoja(0, c), UPP = V(28.9, SIT.N[4] + 1.4, -1.0);
    const ho = (s, px) => H.en({ c: aBf(V(px, N0 + 1.12, -0.040)), dir: V(0, 0.95, 0.35), pal: V(s === 'R' ? 0.80 : -0.80, 0, 0.55), codo: V(s === 'R' ? -0.8 : 0.8, -0.8, 0), puno: 0.18, tope: 1.3 });
    return { x: b.x, z: b.z, yaw: b.yaw, suelo: N0, y: yCad - 0.030, pel: [0.02 - 0.02 * mi, 0, 0.012 * re], tro: [0.08 + 0.10 * mi + 0.06 * (ab + ce), -0.05 * ab, 0], cab: [-0.16 * mi + 0.05 * ra * Math.sin(c * 7), 0, 0], rods: [], pies: PG(c), mira: [[-9, V(28.9, N0 + 1.15, 0.05)], [TB.mira - 0.06, PZ(), 0.30], [TB.cierra - 0.05, V(28.9, N0 + 1.15, 0.05), 0.25], [tV + 0.10, UPP, 0.45]], L: [[1, Z.rel], [ce, ho('L', Math.min(29.35, xh + 0.03))], [sm(tV + 0.2, tV + 0.7, c), Z.cad('L')]], R: [[1, Z.rel], [ab, ho('R', Math.min(29.12, xh - 0.015))], [mi, Z.luz('R', aBf(V(28.86, N0 + 1.62, 0.235)))], [ra, Z.radio('R', B.ojosB)]] };
  }
  const CORRE = { abre: 0.45, ceno: 0.45, cejas: 0.3, ojoAbre: 0.4 }, FUER = { abre: 0.30, dolor: 0.45, ceno: 0.75, ancha: 0.5 }, UFF = { abre: 0.28, cejas: 0.5, dolor: 0.2 }, SI = { son: 0.10, ceno: 0.25, abre: 0.10 }, NOO = { ceno: 0.45, abre: 0.12, cejas: 0.15 }, BUSC = { ceno: 0.30, abre: 0.06, cejas: 0.15 }, HAB = { abre: 0.22, cejas: 0.3 };
  function set(t, cam) {
    const c = S.cuento(t); S.tReal = t; const A = c > -1.3 && c < TB.corta - 1.1, D = c > TB.cae + 0.1 && c < TB.baja8 + 0.9; G.visible = A || D; if (!G.visible) return;
    const q = A ? gancho(c) : abajo(c), CM = cam ? cam.position.clone() : V(23.9, 11.5, -0.5); if (window.POSB) Object.assign(q, window.POSB({ t, c, B, P, C, H, V, GR, S, T, SIT, q, Z })); C.pon(P, q, t); P.G.updateMatrixWorld(true);
    const ra = A ? 0 : sm(TB.habla - 0.62, TB.habla - 0.40, c), li = A ? 0 : entre(c, TB.mira - 0.06, TB.cierra - 0.02, 0.10, 0.12); RA.visible = ra > 0.02; if (RA.visible) { RA.matrix.copy(Z.enPuno(P, 'R', 0.024)); RA.matrixWorldNeedsUpdate = true; } LI.visible = li > 0.02; HZ.visible = false;
    if (LI.visible) { LI.matrix.copy(Z.enPuno(P, 'R', 0.022)); LI.matrixWorldNeedsUpdate = true; const k = sm(TB.haz - 0.04, TB.haz + 0.08, c) * li, a = V(0, 0.10, 0).applyMatrix4(LI.matrix); HZ.pon(a, PZ(), k); }
    const f = { ...(A ? caras(c, [[-9, CORRE], [TI - 0.08, FUER, 0.12], [TI + 0.60, UFF, 0.3], [TB.par2 - 0.06, SI, 0.25], [T.apagado - 0.05, NOO, 0.25]]) : caras(c, [[-9, BUSC], [TB.habla - 0.05, HAB, 0.2]])) }; if (!A && c > TB.habla) f.abre = 0.10 + 0.20 * Math.abs(Math.sin(c * 9.2)) * entre(c, TB.habla, TB.baja8, 0.1, 0.2);
    const mi = A ? (c < TI + 0.3 ? V(29.07, N3 + 1.2, -0.2) : c < T.no2 ? V(28.9, S.cab(t) + 1, 0.7) : c < TB.par2 - 0.1 ? CM : c < TB.sube2 - 0.1 ? CM : V(29.3, PI + 1.2, 0.5)) : c < TB.mira - 0.05 ? V(28.9, N0 + 1.15, 0.05) : c < TB.cierra - 0.05 ? PZ() : c < tV + 0.15 ? V(28.9, N0 + 1.15, 0.05) : V(28.9, SIT.N[4] + 1.4, -1.0);
    const e = B.mira(mi, 0.40, 0.34), [sx, sy] = saltitos(t, 3, 0.02); f.mira = [cl(e[0] + sx, -0.38, 0.38), cl(e[1] + sy, -0.34, 0.28)]; f.parpado = Math.max(parpadeo(t, 2.2, [T.no2 + 0.08, TB.cierra]), 0.55 * Math.max(0, -e[1] - 0.05)); CARA.set(f); sonrie(f.son || 0); if (cam) B.detalle(cam);
  }
  const ancla = (n, t) => { void t; if (n === 'ella') return G.visible ? B.deB(B.ojosB()) : null; if (n === 'radio_ella') return V(0, 0.19, 0).applyMatrix4(RA.matrix); if (n === 'foco') return PZ(); return null; };
  return { G, set, ancla, B, H, yCad, PZ };
}
