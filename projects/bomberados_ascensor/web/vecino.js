// EL VECINO DEL PIJAMA: mete la cabeza en el hueco del ascensor «a ver dónde está»… y la cabina baja. Ella lo saca de un tirón. «¿No estaba parado?». Y luego es el LISTO que sube a dar la corriente otra vez (y el candado no le deja).
// Al final, en su planta (la 3.ª), cierra la puerta que se había dejado abierta y pregunta: ¿aquí?
//   const M = await makeVecino(THREE, R, ctx) → { G, set(t, cam), ancla('vecino' | 'cabeza' | 'cuello' | 'lomo', t) }      TODO es función pura de t
import { cl, mx, sm, kf } from './estado.js';
import { makePersona, fb } from './hombre_cuerpo.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
import { zancadas } from './zancadas.js';
import { gestos, caras, entre } from './gestos.js';
import { h1 } from './sitios.js';
const TAU = Math.PI * 2, GR = Math.PI / 180;
// el pelo, corto y canoso
const oreja = (M, ax, y, z, f) => { const O = M.O, q = ((y - O.y) / ((O.y1 - O.y0) / 2 + 0.006)) ** 2 + ((z - O.z) / ((O.z1 - O.z0) / 2 + 0.008)) ** 2; return ax > O.x - 0.030 && q < 1 ? Math.min(f, -(1 - q) * 0.02 - 0.0005) : f; };
const nace = (M, p, curva, onda) => { for (let i = 1; i < p.length; i++) p[i][0] = Math.max(p[i][0], p[i - 1][0] + 0.5); return (x, y, z) => { const ax = Math.abs(x), phi = Math.atan2(ax, z - M.zc) * 360 / TAU, yy = y - M.ey; return oreja(M, ax, y, z, yy - curva(p, phi) - onda * (Math.sin(phi * 0.31 + 1.3 + (x > 0 ? 0.8 : 0)) + 0.8 * Math.sin(phi * 0.83 + (x > 0 ? 2 : 0)))); }; };
const corto = (M, k, { fb: f2, curva }) => { const O = M.O, eT = O.y1 - M.ey + 0.003, F = 0.060, S = -0.018, N = -0.066; return { distPelo: nace(M, [[0, F], [16, F + 0.004], [32, F + 0.010], [46, F - 0.002], [O.fF - 28, 0.036], [O.fF - 18, 0.018], [O.fF - 13, 0.002], [O.fF - 10, S], [O.fF - 3, S], [O.fF + 1, eT], [O.fB + 3, eT], [O.fB + 6, eT], [O.fB + 26, N], [180, N]], curva, 0.0044),
  grosorPelo: (x, y, z, d) => { const yy = y - M.ey, me = f2(x * 95 + 3, z * 28 + 7), m2 = f2(x * 210 + 9, z * 60); return mx(0.0005, mx(0.0032, 0.0230, sm(0.012, 0.085, yy)) * (0.35 + 1.15 * me * me + 0.55 * me + 0.40 * (m2 - 0.5)), cl(d / 0.012)); } }; };
export async function makeVecino(THREE, R, ctx) {
  const { S, T, SIT, P: anclaDe } = ctx, TB = S.TB, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), N3 = SIT.N[3], PI = SIT.PISO; G.name = 'vecino'; void fb;
  const Q = await makePersona(THREE, R, { cuerpo: 'hombre', manga: 'larga', piel: 0xb98a6c, vello: 0.12, tela: 0xdfe6ea, tela2: 0x3a68a8, pijama: true, pantalon: 0xdfe6ea, bajo: 0.865, holgura: 0.014, cae: 0.03, pelo: corto, entero: true, zapato: [0.20, 0.035, 0.030], suela: [0.05, 0.04, 0.035],
    cara: { json: './hombre_cara.json', clave: 'el', by: 0.0739, luz: 2.2, sudor: 0.18, barba: 0.34, arrugas: 0.85, ceja: [0.060, 0.055, 0.050], cejaG: 1.15, labio: [0.93, 0.66, 0.62], iris: [[0.020, 0.016, 0.012], [0.075, 0.060, 0.040]], pelo: [[0.060, 0.058, 0.056], [0.230, 0.225, 0.215]], tela: [0.72, 0.78, 0.82] } });
  const { P, cara: CARA } = Q, C = makeCuerpo(THREE, R), H = makeManos(THREE, C, P), Z = gestos(THREE, H); G.add(P.G);
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), ojosB = () => P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')));
  const mira = (p, tg = 0.46, ts = 0.28) => { const d = aB(p).sub(ojosB()).applyQuaternion(P._qCuerpo('head').invert()); return [cl(Math.atan2(d.x, d.z), -tg, tg), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -ts - 0.08, ts)]; };
  const yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.012, W = (x, y, z) => () => V(x, y, z), aBf = p => () => aB(p);
  // ================================================================ 1 · asomado al hueco, mirando hacia ABAJO; las manos, en las jambas. 2 · el tirón: sale hacia atrás y se queda de piedra; «¿no estaba parado?»: señala la cabina
  const K = { x: 29.07, z: -0.21, pel: 0.50, tro: 0.66, ...(window.KV || {}) }, TI = TB.tira, yF = -82 * GR;
  const bas = c => ({ x: kf(c, [[TI, K.x], [TI + 0.6, 29.02]]), z: c < TI ? K.z : mx(K.z, -1.08, 1 - Math.pow(1 - cl((c - TI) / 0.62), 2.2)), yaw: kf(c, [[TI + 0.42, 0], [TI + 1.02, yF]]) });
  const b0 = bas(0), ini = { L: () => C.pie(b0, 0.13, 0.06, 0.10), R: () => C.pie(b0, -0.13, -0.27, -0.16) }, PF = zancadas(C, bas, ini, [['L', TI + 0.07, TI + 0.25, { ab: 0.13, ad: -0.26, gy: 0.2 }], ['R', TI + 0.20, TI + 0.38, { ab: 0.14, ad: -0.20, gy: 0.25 }], ['L', TI + 0.36, TI + 0.54, { ab: 0.15, ad: -0.06, gy: 0.2 }], ['R', TI + 0.54, TI + 0.76, { ab: 0.14, ad: 0.03, gy: 0.25 }], ['L', TI + 0.74, TI + 0.98, { ab: 0.14, ad: 0.02, gy: 0.25 }]], { lead: 0.02 });
  const jamba = s => H.en({ c: aBf(V(s === 'R' ? 28.585 : 29.56, N3 + (s === 'R' ? 1.20 : 1.27), -0.060)), dir: V(s === 'R' ? 0.30 : -0.30, 1, 0.15), pal: V(0, 0.05, 1), codo: V(s === 'R' ? -1 : 1, -0.25, -0.35), puno: 0.20, tope: 1.3 });
  function gancho(c) {
    const b = bas(c), u = cl((c - TI) / 0.20), re = Math.sin(c * 2.3), ja = sm(0.50, 0.92, Math.sin(c * 2.3 + 0.9)), q = { x: b.x, z: b.z, yaw: b.yaw, suelo: N3, y: yCad + kf(c, [[TI, -0.035], [TI + 0.14, -0.11], [TI + 0.40, -0.10], [TI + 0.9, -0.03]]), rods: [] }, sol = sm(0.35, 1, u), fin = sm(TI + 0.62, TI + 1.0, c);
    q.pel = [kf(c, [[TI, K.pel], [TI + 0.20, 0.10], [TI + 0.36, -0.20], [TI + 0.70, 0.02]]) + 0.010 * re * (1 - u), 0, 0.02 * re]; q.tro = [kf(c, [[TI, K.tro], [TI + 0.20, 0.18], [TI + 0.38, -0.16], [TI + 0.78, 0.10]]) + 0.020 * re * (1 - u), (1 - u) * -0.06, 0]; q.cab = [(1 - u) * 0.10 + 0.25 * entre(c, TI, TI + 0.30, 0.08, 0.25), (1 - u) * (-0.30 - 0.10 * re), 0.03 * re]; q.pies = PF(c);
    const CA = V(28.9, S.cab(c) + 1.0, 0.7), EL = anclaDe('ella', c) || V(29.1, N3 + 1.6, -2.6), CM = V(23.9, 11.5, -0.6); q.mira = [[-9, V(26.9, 6.9, 2.0)], [TI + 0.24, CA, 0.25], [T.no2 + 0.10, EL, 0.35], [T.parado1 - 0.05, CM, 0.3], [TB.par2 + 0.1, CA, 0.35], [TB.sube2 + 0.1, V(29.1, 19, 0.6), 0.4]];
    const ap = sm(T.no2 - 0.06, T.no2 + 0.20, c) * (1 - sm(TB.par2 + 0.05, TB.par2 + 0.45, c)), bo = 0.045 * Math.sin((c - T.parado1) * 15) * Math.exp(-Math.max(0, c - T.parado1) * 3) * (c > T.parado1 ? 1 : 0), ma = sm(TB.sube2 - 0.05, TB.sube2 + 0.35, c);
    q.L = [[1, jamba('L')], [sol, Z.vuela(Math.sin(c * 21))], [fin, Z.susto], [ap, Z.apunta('L', () => V(28.9, S.cab(c) + 0.9, 0.8), { bote: bo })], [ma, Z.rel]]; q.R = [[1, jamba('R')], [sol, Z.vuela(Math.cos(c * 19))], [fin, Z.susto], [ap, Z.duda], [ma, Z.cabeza('R', ojosB)]]; void ja; return q;
  }
  // ================================================================ 4 · EL LISTO: entra por la puerta del cuarto de máquinas, por detrás de él, y tira de la palanca hacia arriba: no sube. Se vuelve: pillado
  const pL = [29.52, -1.30], KL = C.camino([[TB.viene - 0.30, 29.40, -3.35], [TB.viene + 0.22, 29.56, -2.35], [TB.agarra - 0.10, pL[0], pL[1]]], P.info.H, { paso: 0.9 }), bL = { x: pL[0], z: pL[1], yaw: 46 * GR }, tL = TB.agarra - 0.10;
  const pal = () => anclaDe('palanca', 0) ? null : null; void pal;
  const PL = zancadas(C, () => bL, { L: () => C.marcha(P, KL, tL).pies.L, R: () => C.marcha(P, KL, tL).pies.R }, [['R', tL + 0.02, tL + 0.20, { ab: 0.14, ad: -0.10 }], ['L', tL + 0.16, tL + 0.34, { ab: 0.14, ad: 0.06 }]], { gy: 0.2 });
  function listo(c) {
    const tr = Math.max(0, c - TB.tiron), ti = c > TB.tiron ? Math.exp(-tr * 2.4) * Math.abs(Math.sin(tr * 11)) : 0, pi = sm(TB.dedo + 0.05, TB.dedo + 0.35, c), coge = sm(TB.agarra - 0.28, TB.agarra, c), PA = () => anclaDe('palanca', S.tReal ?? c) || V(29.95, PI + 1.19, -0.89);
    const ma = H.en({ c: () => aB(PA().add(V(-0.030, -0.012, 0))), dir: P2 => aB(V(pL[0] + 0.9, PI + 1.35, pL[1] + 1.1)).sub(aB(V(pL[0], PI + 1.25, pL[1]))).normalize(), pal: V(0.10, -1, 0.15), codo: V(-0.8, -0.8, -0.2), puno: 0.78, tope: 1.2, hombro: [0, 0.15, 0.10 + 0.15 * ti] });
    let q; if (c < tL) { q = C.marcha(P, KL, c); q.suelo = PI; q.tro = [q.tro[0] + 0.10, q.tro[1], q.tro[2]]; q.cab = [0.02, q.cab?.[1] || 0, 0]; } else { const k = sm(tL, tL + 0.30, c), a = C.marcha(P, KL, tL); q = C.mez(a, { x: bL.x, z: bL.z, yaw: bL.yaw - 0.55 * pi, suelo: PI, y: yCad - 0.05 - 0.05 * ti, pel: [0.08 - 0.10 * ti, 0, 0], tro: [0.16 - 0.20 * ti, 0, 0.05 * ti], cab: [0, 0, 0], rods: [], pies: a.pies, L: [[1, Z.rel]], R: [[1, Z.rel]] }, k); q.suelo = PI; q.pies = PL(c); }
    q.mira = [[-9, V(29.5, PI + 1.5, -1.0)], [TB.viene + 0.25, V(28.7, PI + 1.6, -1.9), 0.25], [TB.agarra - 0.30, PA(), 0.3], [TB.dedo + 0.02, V(24.6, PI + 1.5, -1.7), 0.30]]; q.L = [...q.L, [entre(c, TB.viene + 0.30, TB.agarra - 0.35, 0.2, 0.2), Z.rel], [pi, Z.duda]]; q.R = [...q.R, [coge * (1 - pi), ma], [pi, Z.duda]]; return q;
  }
  // ================================================================ 6 · en su planta: cierra la puerta que se había dejado abierta. 8 · «¿a qué planta vas tú?»: ¿aquí?, y se encoge de hombros
  const bC = { x: 29.00, z: -0.66, yaw: 18 * GR }, bP = { x: 28.96, z: -1.30, yaw: -104 * GR }, tG = T.rato - 0.1, baT = c => { const k = sm(tG, tG + 0.7, c); return { x: mx(bC.x, bP.x, k), z: mx(bC.z, bP.z, k), yaw: mx(bC.yaw, bP.yaw, k) }; };
  const PT = zancadas(C, baT, { L: () => C.pie(bC, 0.13, 0.02, 0.2), R: () => C.pie(bC, -0.13, -0.05, -0.2) }, [['R', tG + 0.02, tG + 0.24], ['L', tG + 0.20, tG + 0.42], ['R', tG + 0.38, tG + 0.60], ['L', tG + 0.54, tG + 0.76]], { gy: 0.22 });
  function planta(c) {
    const b = baT(c), re = Math.sin(c * 1.7), cie = entre(c, TB.cie[3] - 0.45, TB.verde[3] + 0.05, 0.3, 0.35), xh = mx(29.50, 28.66, S.puerta(3, c)), du = sm(TB.preg - 0.05, TB.preg + 0.25, c), aq = entre(c, TB.tercero - 0.02, TB.preg - 0.02, 0.2, 0.22), CM = V(23.7, 11.7, -3.2);
    const em = H.en({ c: aBf(V(xh, N3 + 1.10, -0.035)), dir: V(-0.15, 0.95, 0.3), pal: V(-0.85, 0, 0.5), codo: V(0.7, -0.8, 0), puno: 0.15, tope: 1.3 });
    return { x: b.x, z: b.z, yaw: b.yaw, suelo: N3, y: yCad - 0.03, pel: [0.02, 0, 0.015 * re], tro: [0.05 + 0.10 * cie, 0, 0.02 * re], cab: [0, 0, 0.10 * du], rods: [], pies: PT(c), mira: [[-9, V(29.1, N3 + 1.3, 0.2)], [tG + 0.1, V(28.2, S.cab(c) + 0.2, 0.9), 0.4], [TB.tercero, CM, 0.3]], L: [[1, Z.rel], [cie, em], [aq, Z.apunta('L', W(28.9, N3, -0.55), { largo: 0.46 })], [du, Z.duda]], R: [[1, Z.rel], [du, Z.duda]] };
  }
  const CURI = { cejas: 0.35, ceno: 0.10, abre: 0.06, entorna: 0.15 }, TERR = { abre: 0.85, ojoAbre: 1.0, dolor: 0.55, cejas: 0.95, cuello: 0.4, ancha: 0.2 }, PASM = { abre: 0.35, ojoAbre: 0.85, cejas: 0.85, dolor: 0.30 }, PREG = { abre: 0.30, ojoAbre: 0.55, cejas: 0.80, dolor: 0.25, ancha: 0.2 }, LISTO = { entorna: 0.25, sonrie: 0.55, ceno: 0.10, cejas: 0.2 }, ESF = { dolor: 0.5, ceno: 0.65, entorna: 0.35, ancha: 0.45, dientes: 0.3 }, PILLA = { sonrie: 0.9, ancha: 0.75, cejas: 0.95, ojoAbre: 0.45, dientes: 0.35, dolor: 0.15 };
  function set(t, cam) {
    const c = S.cuento(t); S.tReal = t; const A = c < TB.corta - 1.1, B = c > TB.viene - 0.28 && c < TB.cae + 0.55, D = c > TB.sube6 + 0.3 && c < TB.cae9 + 0.9; G.visible = A || B || D; if (!G.visible) return;
    let q = A ? gancho(c) : B ? listo(c) : planta(c); if (window.POSV) Object.assign(q, window.POSV({ t, c, P, C, H, V, GR, S, T, SIT, q, aB, Z })); C.pon(P, q, c);
    const f = { ...(A ? caras(c, [[-9, CURI], [TI - 0.02, TERR, 0.10], [TI + 0.75, PASM, 0.3], [T.no2, PREG, 0.25], [TB.par2, PASM, 0.3]]) : B ? caras(c, [[-9, LISTO], [TB.tiron - 0.05, ESF, 0.12], [TB.dedo + 0.05, PILLA, 0.2]]) : caras(c, [[-9, { ceno: 0.15 }], [TB.tercero - 0.1, PREG, 0.3], [TB.comenta, PILLA, 0.3]])) };
    const CM = cam ? cam.position : V(23.9, 11.5, -0.6); f.mira = A ? (c < TI + 0.2 ? mira(V(27.4, 6.0, 1.7)) : c < T.no2 + 0.1 ? mira(V(28.9, S.cab(t) + 1, 0.7)) : mira(CM)) : B ? (c > TB.dedo + 0.05 ? mira(CM) : c > TB.agarra - 0.4 ? mira(V(29.95, PI + 1.2, -0.89)) : mira(V(28.7, PI + 1.6, -1.9))) : mira(c > TB.tercero ? CM : V(29.1, N3 + 1.2, 0.2));
    const u = (c + 1.3) / 2.3, i = Math.floor(u); f.parpado = Math.max(0, 1 - Math.abs((u - i - 0.2 - 0.6 * h1(i + 5)) * 2.3) / 0.08); if (A && c > TI - 0.05 && c < T.parado1) f.parpado = 0; if (window.CARAV) Object.assign(f, window.CARAV); CARA.set(f); if (Q.tension) Q.tension(0); Q.luz([0, 0, 0]);
  }
  const atras = (n, y, z) => deB(P._local(n).add(V(0, y, z).applyQuaternion(P._qCuerpo(n))));
  const ancla = n => (n === 'vecino' ? (G.visible ? deB(ojosB()) : null) : n === 'cabeza' ? deB(P._local('head').add(V(0, 0.10, 0.02).applyQuaternion(P._qCuerpo('head')))) : n === 'coronilla' ? deB(P._local('head').add(V(0, 0.21, 0.01).applyQuaternion(P._qCuerpo('head')))) : n === 'cuello' ? atras('spine01', 0.02, -0.085) : n === 'lomo' ? atras('spine04', 0.02, -0.120) : n === 'espalda' ? atras('spine02', 0.02, -0.105) : null);
  return { G, set, ancla, P, C, H, Q, yCad };
}
