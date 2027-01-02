// ÉL: el compañero de arriba. En el cuarto de máquinas corta SOLO el motor (la luz no), le pone el candado y, cuando el listo viene a darlo, le dice que no con el dedo. Luego, en la planta más alta: por encima de la cabina; cierra, y por la emisora, con la de abajo.
// Al final te pregunta a ti: ¿a qué planta vas?
//   const N = await makeCompanero(THREE, R, ctx) → { G, set(t, cam), ancla('companero' | 'radio_el', t), B }      TODO es función pura de t
import { cl, mx, sm, kf } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { zancadas } from './zancadas.js';
import { gestos, caras, entre } from './gestos.js';
import { emisora } from './cosas.js';
import { cineGuante } from './bombera.js';
const GR = Math.PI / 180;
export async function makeCompanero(THREE, R, ctx) {
  const { S, T, SIT, P: anclaDe } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), PI = SIT.PISO, N4 = SIT.N[4];
  const B = await makeBombero(THREE, R, 'novato', { ropa: { casco: 0xf2c21a, guantes: 0x5c4222, suciedad: 0.26, color: 0x1d2740 }, cara: { piel: 0xa06f50, luz: 0.26, barba: 0.10, arrugas: 0.10, sudor: 0.14 } }), { G, P, C, CARA, yCad } = B, H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), Z = gestos(THREE, H); cineGuante(P);
  const RA = emisora(THREE); G.add(RA); const aB = B.aB, aBf = p => () => aB(p);
  // ================================================================ 3 y 4 · el cuadro: la palanca del motor, con la izquierda; la otra, no. El candado. Se aparta, tan contento… y el listo
  const b1 = { x: 29.56, z: -1.55, yaw: -56 * GR }, b2 = { x: 28.72, z: -2.02, yaw: -74 * GR }, tA = TB.candado + 0.06, baM = c => { const k = sm(tA, tA + 0.62, c); return { x: mx(b1.x, b2.x, k), z: mx(b1.z, b2.z, k), yaw: mx(b1.yaw, b2.yaw, k) }; };
  const PM = zancadas(C, baM, { L: () => C.pie(b1, 0.14, 0.02, 0.2), R: () => C.pie(b1, -0.14, -0.04, -0.25) }, [['R', tA + 0.02, tA + 0.24, { h: 0.07 }], ['L', tA + 0.20, tA + 0.42, { h: 0.07 }], ['R', tA + 0.38, tA + 0.60], ['L', tA + 0.54, tA + 0.74]], { gy: 0.22 });
  function cuadro(c) {
    const b = baM(c), re = Math.sin(c * 1.5), ma = entre(c, T.lo3 - 0.30, TB.corta + 0.34, 0.30, 0.28), ti = entre(c, TB.corta - 0.08, TB.corta + 0.14, 0.08, 0.2), un = entre(c, TB.solo - 0.06, T.los3 - 0.02, 0.18, 0.2), ab = entre(c, T.los3 - 0.02, TB.luz + 0.20, 0.22, 0.25), bien = entre(c, TB.luz - 0.05, TB.candado - 0.75, 0.2, 0.2), ca = entre(c, TB.candado - 0.50, TB.candado + 0.10, 0.26, 0.24), or = sm(tA + 0.55, tA + 0.95, c), de = sm(TB.dedo - 0.06, TB.dedo + 0.20, c), CM = V(25.0, PI + 1.45, -0.8), LI = V(29.5, PI + 1.45, -1.3), PU = () => anclaDe('palanca', S.tReal).add(V(-0.030, 0, 0)), CAN = () => anclaDe('candado', 0).add(V(-0.045, 0, 0));
    const mano = H.en({ c: () => aB(PU()), dir: () => aB(V(b.x + 0.55, PI + 1.55, b.z + 0.95)).sub(aB(V(b.x, PI + 1.45, b.z))).normalize(), pal: () => aB(V(b.x + 0.25, PI + 0.9, b.z + 0.05)).sub(aB(V(b.x, PI + 1.45, b.z))).normalize(), codo: V(0.6, -0.9, -0.3), puno: 0.80, tope: 1.1, hombro: [0, 0.05, 0.20 - 0.25 * sm(TB.corta - 0.1, TB.corta + 0.16, c)] });
    const pone = H.en({ c: () => aB(CAN()), dir: () => aB(V(b.x + 0.6, PI + 1.0, b.z + 0.9)).sub(aB(V(b.x, PI + 1.2, b.z))).normalize(), pal: () => aB(V(b.x + 0.9, PI + 1.0, b.z - 0.15)).sub(aB(V(b.x, PI + 1.1, b.z))).normalize(), codo: V(0.7, -0.7, -0.2), puno: 0.45, tope: 1.1, hombro: [0, 0.10, -0.05] });
    return { x: b.x, z: b.z, yaw: b.yaw, suelo: PI, y: yCad - 0.02 - 0.05 * ti - 0.045 * ca, pel: [0.02, 0.05 * ma, 0.015 * re - 0.05 * ti], tro: [0.05 + 0.05 * ti + 0.12 * ca, 0.22 * ma + 0.30 * ca, -0.06 * ti - 0.10 * ca], cab: [0.06 * bien * Math.sin(c * 9), 0, 0.03 * re], rods: [], pies: PM(c), mira: [[-9, CM], [T.lo3 + 0.05, PU(), 0.3], [TB.corta + 0.22, CM, 0.3], [T.los3, V(28.9, S.cab(c) + 1.2, 0.9), 0.3], [TB.luz + 0.05, CM, 0.3], [TB.candado - 0.55, CAN(), 0.3], [TB.candado + 0.14, CM, 0.35], [TB.tiron + 0.05, LI, 0.25]], L: [[1, Z.rel], [ma, mano], [ca, pone], [or, Z.cad('L')], [de, Z.niega('L', c)]], R: [[1, Z.rel], [un, Z.niega('R', 0.0)], [ab, Z.apunta('R', () => V(28.6, S.cab(c) + 1.6, 0.9), { largo: 0.48 })], [bien, Z.ok], [or, Z.cad('R')]] };
  }
  // ================================================================ 6 · en la 4.ª: por encima de la cabina; mira su techo y cierra · 7 · la emisora · 8 · «¿a qué planta vas TÚ?»
  const bA = { x: 29.00, z: -0.60, yaw: 8 * GR }, bT = { x: 28.94, z: -1.20, yaw: -106 * GR }, tV = TB.verde[4] + 0.10, baA = c => { const k = sm(tV, tV + 0.66, c); return { x: mx(bA.x, bT.x, k), z: mx(bA.z, bT.z, k), yaw: mx(bA.yaw, bT.yaw, k) }; };
  const PA = zancadas(C, baA, { L: () => C.pie(bA, 0.13, 0.06, 0.15), R: () => C.pie(bA, -0.14, -0.16, -0.25) }, [['R', tV + 0.00, tV + 0.22], ['L', tV + 0.18, tV + 0.40], ['R', tV + 0.36, tV + 0.58], ['L', tV + 0.52, tV + 0.74]], { gy: 0.22 });
  function arriba(c) {
    const b = baA(c), re = Math.sin(c * 1.4 + 1), aso = 1 - sm(TB.cie[4] - 0.50, TB.cie[4] - 0.10, c), ce = entre(c, TB.cie[4] - 0.34, TB.verde[4] + 0.02, 0.24, 0.3), ra = entre(c, TB.habla - 0.50, TB.ojo ?? TB.baja8 + 0.10, 0.35, 0.35), tu = sm(TB.tu - 0.10, TB.tu + 0.18, c), xh = mx(29.50, 28.655, S.puerta(4, c)), TE = V(29.05, S.cab(c) + 2.35, 0.75), CM = V(23.8, 11.7, -3.0), ELLA = V(28.5, SIT.N[0] + 1.5, -1.2), pa = entre(c, TB.palmo - 0.05, TB.preg - 0.05, 0.25, 0.25), bo = 0.05 * Math.sin((c - TB.tu) * 13) * Math.exp(-Math.max(0, c - TB.tu) * 1.6) * (c > TB.tu ? 1 : 0);
    const ja = H.en({ c: aBf(V(29.56, N4 + 1.25, -0.060)), dir: V(-0.3, 1, 0.15), pal: V(0, 0.05, 1), codo: V(1, -0.25, -0.35), puno: 0.20, tope: 1.3 }), em = H.en({ c: aBf(V(Math.min(29.15, xh - 0.015), N4 + 1.10, -0.040)), dir: V(0, 0.95, 0.35), pal: V(0.80, 0, 0.55), codo: V(-0.8, -0.8, 0), puno: 0.18, tope: 1.3 });
    return { x: b.x, z: b.z, yaw: b.yaw, suelo: N4, y: yCad - 0.03 - 0.02 * aso, pel: [0.02 + 0.10 * aso, 0, 0.012 * re], tro: [0.05 + 0.26 * aso + 0.05 * ce, 0, 0], cab: [0.05 * ra * Math.sin(c * 7.3), 0, 0], rods: [], pies: PA(c), mira: [[-9, TE], [TB.cie[4] - 0.40, V(29.0, N4 + 1.1, 0), 0.25], [tV + 0.1, ELLA, 0.45], [TB.baja8 + 0.05, V(28.4, S.cab(c) + 0.3, 0.9), 0.4], [TB.preg - 0.08, CM, 0.35]], L: [[1, Z.rel], [aso, ja], [sm(tV + 0.2, tV + 0.7, c), Z.cad('L')], [pa, Z.apunta('L', () => V(28.3, S.cab(c), 0.6), { largo: 0.48 })]], R: [[1, Z.rel], [ce, em], [ra, Z.radio('R', B.ojosB)], [tu, Z.apunta('R', () => CM2, { bote: bo })]] };
  }
  const CM2 = V(23.8, 11.7, -3.0);
  const SER = { ceno: 0.20, son: 0.15 }, FU = { ceno: 0.40, abre: 0.10 }, EXPL = { abre: 0.14, son: 0.45, cejas: 0.5, ancha: 0.15 }, ORG = { son: 0.95, ancha: 0.35, cejas: 0.25 }, NOO = { abre: 0.16, cejas: 0.6, son: 0.55, ancha: 0.2 }, HAB = { abre: 0.2, cejas: 0.3 }, GUIN = { abre: 0.10, son: 0.95, ancha: 0.35, cejas: 0.45 };
  function set(t, cam) {
    const c = S.cuento(t); S.tReal = t; const A = c > TB.par2 && c < TB.cae + 0.55, D = c > TB.abre4 - 0.4 && c < TB.cae9 + 0.9; G.visible = A || D; if (!G.visible) return; if (cam) CM2.copy(cam.position);
    const q = A ? cuadro(c) : arriba(c), CM = cam ? cam.position.clone() : V(25, PI + 1.4, -0.8); if (window.POSN) Object.assign(q, window.POSN({ t, c, B, P, C, H, V, GR, S, T, SIT, q, Z })); C.pon(P, q, c); P.G.updateMatrixWorld(true);
    RA.visible = !A && c > TB.habla - 0.55 && c < TB.baja8 + 0.55; if (RA.visible) { RA.matrix.copy(Z.enPuno(P, 'R', 0.024)); RA.matrixWorldNeedsUpdate = true; }
    const f = { ...(A ? caras(c, [[-9, SER], [TB.corta - 0.15, FU, 0.12], [TB.corta + 0.25, EXPL, 0.25], [TB.candado - 0.5, FU, 0.25], [TB.candado + 0.2, ORG, 0.3], [TB.dedo, NOO, 0.2]]) : caras(c, [[-9, FU], [TB.habla - 0.1, HAB, 0.2], [TB.preg - 0.1, GUIN, 0.25]])) }; if (!A && c > TB.habla && c < TB.baja8) f.abre = 0.08 + 0.20 * Math.abs(Math.sin(c * 8.3 + 1));
    const PU = anclaDe('palanca', t) || V(29.95, PI + 1.3, -0.89), mi = A ? (c < T.lo3 ? CM : c < TB.corta + 0.2 ? PU : c < T.los3 ? CM : c < TB.luz ? V(28.9, S.cab(t) + 1.2, 0.9) : c < TB.candado - 0.5 ? CM : c < TB.candado + 0.1 ? anclaDe('candado', t) || PU : c < TB.tiron + 0.05 ? CM : V(29.5, PI + 1.45, -1.3)) : c < TB.cie[4] - 0.4 ? V(29.05, S.cab(t) + 2.35, 0.75) : c < tV ? V(29.0, N4 + 1.1, 0) : c < TB.preg - 0.1 ? V(28.4, c < TB.baja8 ? 1.6 : S.cab(t) + 0.3, 0.4) : CM;
    const e = B.mira(mi, 0.40, 0.34), [sx, sy] = saltitos(t, 5, 0.02); f.mira = [cl(e[0] + sx, -0.38, 0.38), cl(e[1] + sy, -0.34, 0.24)]; f.parpado = Math.max(parpadeo(t, 5.1, [TB.corta + 0.22, TB.preg - 0.05]), 0.55 * Math.max(0, -e[1] - 0.05)); CARA.set(f); sonrie(f.son || 0); if (cam) B.detalle(cam);
  }
  const ancla = (n, t) => { void t; if (n === 'companero') return G.visible ? B.deB(B.ojosB()) : null; if (n === 'radio_el') return V(0, 0.19, 0).applyMatrix4(RA.matrix); return null; }; void kf;
  return { G, set, ancla, B, H, yCad };
}
