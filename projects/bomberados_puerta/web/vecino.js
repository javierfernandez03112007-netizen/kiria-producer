// EL VECINO: atrapado en el portal, con el fuego a la espalda. Golpea el cristal con las palmas y empuja para salir, y no puede: los de fuera empujan hacia dentro. Cuando ella tira, sale corriendo y tosiendo.
// Y luego, con la manta por los hombros, va a la farmacia… y empuja una puerta que también pone TIRAR. Se vuelve y se encoge de hombros.
//   const M = await makeVecino(THREE, R, ctx) → { G, set(t, cam), ancla('vecino', t) }      TODO es función pura de t
import { cl, mx, sm, kf, h1 } from './vecino_util.js';
import { makePersona } from './hombre_cuerpo.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
import { zancadas } from './zancadas.js';
import { makeManta } from './manta.js';
const TAU = Math.PI * 2, GR = Math.PI / 180;
// el pelo, corto, con el flequillo sudado
const oreja = (M, ax, y, z, f) => { const O = M.O, q = ((y - O.y) / ((O.y1 - O.y0) / 2 + 0.006)) ** 2 + ((z - O.z) / ((O.z1 - O.z0) / 2 + 0.008)) ** 2; return ax > O.x - 0.030 && q < 1 ? Math.min(f, -(1 - q) * 0.02 - 0.0005) : f; };
const nace = (M, p, curva, onda) => { for (let i = 1; i < p.length; i++) p[i][0] = Math.max(p[i][0], p[i - 1][0] + 0.5); return (x, y, z) => { const ax = Math.abs(x), phi = Math.atan2(ax, z - M.zc) * 360 / TAU, yy = y - M.ey; return oreja(M, ax, y, z, yy - curva(p, phi) - onda * (Math.sin(phi * 0.31 + 1.3 + (x > 0 ? 0.8 : 0)) + 0.8 * Math.sin(phi * 0.83 + (x > 0 ? 2 : 0)))); }; };
const corto = (M, k, { fb, curva }) => { const O = M.O, eT = O.y1 - M.ey + 0.003, F = 0.050, S = -0.018, N = -0.066; return { distPelo: nace(M, [[0, F], [16, F + 0.002], [32, F + 0.004], [46, F - 0.006], [O.fF - 28, 0.032], [O.fF - 18, 0.018], [O.fF - 13, 0.002], [O.fF - 10, S], [O.fF - 3, S], [O.fF + 1, eT], [O.fB + 3, eT], [O.fB + 6, eT], [O.fB + 26, N], [180, N]], curva, 0.0044),
  grosorPelo: (x, y, z, d) => { const yy = y - M.ey, me = fb(x * 95 + 3, z * 28 + 7), m2 = fb(x * 210 + 9, z * 60); return mx(0.0005, mx(0.0032, 0.0230, sm(0.012, 0.085, yy)) * (0.35 + 1.15 * me * me + 0.55 * me + 0.40 * (m2 - 0.5)), cl(d / 0.012)); } }; };
export async function makeVecino(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), AY = SIT.ACERA.y; G.name = 'vecino';
  const Q = await makePersona(THREE, R, { cuerpo: 'hombre', manga: 'corta', piel: 0xc09478, vello: 0.18, tela: 0xd9d3c2, tela2: 0x2f5fa8, rayas: 0.046, pantalon: 0x39424d, bajo: 0.885, holgura: 0.010, cae: 0.03, pelo: corto, entero: true, zapato: [0.62, 0.60, 0.56], suela: [0.80, 0.78, 0.74],
    cara: { json: './hombre_cara.json', clave: 'el', by: 0.0739, luz: 2.4, sudor: 0.50, barba: 0.55, arrugas: 0.42, ceja: [0.006, 0.004, 0.003], cejaG: 1.0, labio: [0.93, 0.62, 0.60], iris: [[0.030, 0.014, 0.007], [0.115, 0.052, 0.022]], pelo: [[0.0044, 0.0030, 0.0022], [0.0165, 0.0100, 0.0062]], tela: [0.62, 0.60, 0.53] } });
  const { P, cara: CARA } = Q, C = makeCuerpo(THREE, R), H = makeManos(THREE, C, P); G.add(P.G);
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), ojosB = () => P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')));
  const mira = (p, tg = 0.44, ts = 0.24) => { const d = aB(p).sub(ojosB()).applyQuaternion(P._qCuerpo('head').invert()); return [cl(Math.atan2(d.x, d.z), -tg, tg), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -ts - 0.08, ts)]; };
  const yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.012;
  const K = { x: 0.60, z: -0.50, yaw: -14, hy: 1.42, sep: 0.26, tro: 0.16, pel: 0.06 };
  // golpea el cristal con una palma y la otra, por turnos
  function atrapado(t) {
    Object.assign(K, window.KV || {}); const c = S.cuento(t), b = { x: K.x, z: K.z, yaw: K.yaw * GR }, PER = 0.56, go = f => { const u = ((c / PER + f) % 1 + 1) % 1; return 0.20 * sm(0.30, 0.62, u) * (1 - sm(0.80, 0.94, u)); };      // lo que se separa la mano del cristal antes de cada golpe
    const palma = (s, f) => { const g = s === 'L' ? 1 : -1, d = go(f); return H.en({ c: aBf(V(K.x + g * K.sep * 0.95, AY + K.hy + (s === 'L' ? 0.06 : -0.02) + 0.35 * d, SIT.PUERTA.z - 0.030 - d)), dir: V(g * 0.10, 1, 0.25), pal: V(0, 0.05, 1), codo: V(g * 1.0, -0.7, 0), puno: 0.05, tope: 1.3, hombro: [0, -0.1, 0.12] }); }, re = Math.sin(c / PER * TAU);
    return { x: b.x, z: b.z, yaw: b.yaw, suelo: AY, y: yCad - 0.05, pel: [K.pel, 0, 0.02 * re], tro: [K.tro + 0.03 * re, 0.10 * re, 0.02 * re], cab: [-0.10, 0.08 * Math.sin(c * 2.1), 0.05 * Math.sin(c * 1.7)], pies: { L: C.pie(b, 0.13, 0.10, 0.1), R: C.pie(b, -0.13, -0.22, -0.2) }, rods: [], L: [[1, palma('L', 0)]], R: [[1, palma('R', 0.5)]] };
  }
  const aBf = p => () => aB(p), SV = SIT.VECINO, gir = (a, b, k) => a + (((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI) * k, on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);
  const reposo = H.dirs({ ua: [0.22, -1, 0.05], la: [0.12, -1, 0.34], dir: [0.03, -1, 0.28], pal: [-0.9, 0, -0.30], puno: 0.30 }), boca = (P2) => P2._local('head').add(V(-0.01, 0.030, 0.128).applyQuaternion(P2._qCuerpo('head')));
  // ================================================================ sale corriendo, tosiendo, y se queda doblado con las manos en los muslos
  const KS = C.camino(S.rutaVecino, P.info.H, { paso: 1, rumbo0: -0.14 }), tose = H.en({ c: boca, dir: V(0.95, 0.30, 0.10), pal: V(0.05, 0, -1), codo: V(-0.9, -0.55, 0.45), puno: 0.85, tope: 1.3, hombro: [0, 0.15, 0.15] });
  function corre(t) { const q = C.marcha(P, KS, t), e = KS.en(t); q.suelo = AY; const k = sm(TB.sale + 0.25, TB.sale + 0.55, t); q.tro = [q.tro[0] + 0.14 + 0.05 * Math.max(0, Math.sin(t * 13)), q.tro[1], q.tro[2]]; q.cab = [0.10 + 0.06 * Math.max(0, Math.sin(t * 13)), q.cab[1], 0]; q.R = [...q.R, [k, tose]]; void e; return q; }
  const bF = { x: SV.sale[SV.sale.length - 1][0], z: SV.sale[SV.sale.length - 1][1], yaw: SV.yawFin * GR }, yR = KS.en(KS.t1).ru;
  function respira(t) { const w = on(t, 3, 0.4), re = Math.sin(t * TAU * 0.62), m = s => { const g = s === 'L' ? 1 : -1; return H.en({ c: P2 => P2._local(`lowerleg01.${s}`).add(V(g * 0.02, 0.10, 0.075)), dir: V(-g * 0.35, -0.75, 0.55), pal: V(0, -0.6, -0.8), codo: V(g * 1, -0.1, -0.35), puno: 0.25, tope: 1.2 }); }; return { x: bF.x, z: bF.z, yaw: bF.yaw, suelo: AY, y: yCad - 0.10 + 0.006 * re, pel: [0.50, 0, 0.02 * w], tro: [0.34 + 0.04 * re, 0.05 * w, 0], cab: [-0.34 + 0.05 * re, 0.10 * w, 0], pies: { L: C.pie(bF, 0.19, 0.06, 0.2), R: C.pie(bF, -0.19, -0.02, -0.2) }, rods: [], L: [[1, m('L')]], R: [[1, m('R')]] }; }
  // ================================================================ la farmacia, con la manta por los hombros: llega, EMPUJA (y pone TIRAR), se da contra el cristal, se vuelve y se encoge de hombros
  const KF = C.camino(S.rutaFarmacia, P.info.H, { paso: 1 }), FA = SV.farmacia, bFa = { x: FA.x, z: FA.z, yaw: FA.yaw * GR }, bN = { x: FA.x - 0.16, z: FA.z + 0.16, yaw: (FA.yaw + 158) * GR }, tV = TB.mira7 - 0.16, ZF = SIT.FARMACIA.z + 0.010, golpes = t => { const u = Math.max(0, t - TB.empuja7) * 2.6; return Math.pow(0.5 - 0.5 * Math.cos(u * TAU), 1.4) * (t < TB.golpe ? 1 : 0); };
  const baseF = t => { const k = sm(tV, tV + 0.52, t); return { x: mx(bFa.x, bN.x, k), z: mx(bFa.z, bN.z, k), yaw: gir(bFa.yaw, bN.yaw, k) }; };
  function farmacia(t) {
    const b = baseF(t), e = golpes(t), g0 = t > TB.golpe - 0.05 ? sm(TB.golpe - 0.05, TB.golpe + 0.04, t) * Math.exp(-Math.max(0, t - TB.golpe - 0.04) / 0.22) : 0, gi = sm(tV, tV + 0.30, t), w = on(t, 8, 0.25), re = Math.sin(t * TAU * 0.35), en = sm(tV + 0.30, tV + 0.62, t), ba = 0.5 + 0.5 * Math.sin((t - tV) * 5.2);
    const palma = s => { const g = s === 'L' ? 1 : -1; return H.en({ c: aBf(V(FA.x - g * 0.20, AY + 1.24 + (s === 'L' ? 0.03 : -0.02), ZF + 0.022)), dir: V(g * 0.10, 1, 0.30), pal: V(0, 0.05, 1), codo: V(g * 1.0, -0.8, 0), puno: 0.06, tope: 1.3, hombro: [0, -0.15, 0.10] }); };
    const encoge = s => { const g = s === 'L' ? 1 : -1; return H.dirs({ ua: [0.46, -1, 0.18], la: [0.95, 0.12 + 0.10 * ba, 0.72], dir: [0.90, 0.10, 0.55], pal: [0.05, 1, 0.20], puno: 0.14, hombro: [0, 0, 0.30 * en] }); };
    return { x: b.x, z: b.z - (0.030 * e + 0.115 * g0) * (1 - gi), yaw: b.yaw, suelo: AY, y: yCad - mx(0.045 + 0.02 * e, mx(0.040, 0.012, en), gi) + 0.003 * re, pel: [(0.10 + 0.06 * e + 0.07 * g0) * (1 - gi), 0, 0.02 * w], tro: [(0.10 + 0.05 * e + 0.05 * g0) * (1 - gi) - 0.02 * en, 0, 0.02 * w * en], cab: [-0.04 * (1 - gi) - 0.20 * g0 + 0.03 * en, 0, 0.13 * en], pies: PF(t), rods: [], L: [[1, palma('L')], [gi, reposo], [en, encoge('L')]], R: [[1, palma('R')], [gi, reposo], [en, encoge('R')]], mira: [[0, V(FA.x, 1.62, ZF)], [tV - 0.02, V(4.5, 1.8, 7.5), 0.34]] };
  }
  const pF = C.marcha(P, KF, KF.t1).pies, PF = zancadas(C, baseF, { L: () => pF.L, R: () => pF.R }, [['R', TB.empuja7 - 0.16, TB.empuja7 + 0.10, { ab: 0.13, ad: -0.20, gy: 0.2 }], ['L', TB.empuja7 + 0.02, TB.empuja7 + 0.24, { ab: 0.13, ad: 0.05, gy: 0.1 }], ['R', tV + 0.00, tV + 0.20, { ab: 0.13, ad: 0.02 }], ['L', tV + 0.16, tV + 0.36, { ab: 0.14, ad: 0.04 }], ['R', tV + 0.32, tV + 0.52, { ab: 0.14, ad: 0.0 }]], { gy: 0.2, lead: 0.02 });
  const MAN = makeManta(THREE, { P, Q, V, posa: () => C.pon(P, { ...farmacia(TB.empuja7 + 0.02), x: 0, z: 0, yaw: 0, suelo: 0, pel: [0, 0, 0], tro: [0, 0, 0], cab: [0, 0, 0], mira: null, pies: { L: C.pie({ x: 0, z: 0, yaw: 0 }, 0.13, 0.03, 0.2), R: C.pie({ x: 0, z: 0, yaw: 0 }, -0.13, -0.03, -0.2) }, L: [[1, reposo]], R: [[1, reposo]] }, 0) });
  // ================================================================ las partes, seguidas
  const tFa = S.rutaFarmacia[0][0], tPu = TB.empuja7 - 0.18, tPase = TB.mal + 0.05;      // tPase: cambia de sitio mientras todos miran la pantalla (lo tapan los demás)
  function postura(t) {
    if (t > TB.cambio || t <= TB.sale) return atrapado(t); if (t < TB.sale + 0.22) { const k = sm(TB.sale, TB.sale + 0.22, t), b = corre(t), q = C.mez(atrapado(t), b, k); q.pies = b.pies; return q; }
    if (t < TB.respira) return corre(t); if (t < TB.respira + 0.55) { const k = sm(TB.respira, TB.respira + 0.55, t), q = C.mez(corre(TB.respira), respira(t), k); q.pies = PR(t); return q; } if (t < tPase) { const q = respira(t); q.pies = PR(t); return q; }
    if (t < tPu) { const q = C.marcha(P, KF, Math.max(t, tFa)); q.suelo = AY; return q; } if (t < tPu + 0.30) { const k = sm(tPu, tPu + 0.30, t), a = C.marcha(P, KF, t), q = C.mez(a, farmacia(t), k); q.suelo = AY; q.pies = PF(t); return q; } return farmacia(t);
  }
  const fiS = C.marcha(P, KS, KS.t1).pies, PR = zancadas(C, () => bF, { L: () => fiS.L, R: () => fiS.R }, [['R', TB.respira + 0.02, TB.respira + 0.28, { ab: 0.19, ad: -0.02 }], ['L', TB.respira + 0.24, TB.respira + 0.50, { ab: 0.19, ad: 0.04 }]], { gy: 0.2 }); void yR;
  const GRITA = { abre: 0.85, ojoAbre: 0.95, dolor: 0.75, cejas: 0.85, ceno: 0.05, cuello: 0.45, eleva: 0.15, ancha: 0.25 }, TOSE = { dolor: 0.7, entorna: 0.55, ceno: 0.4, abre: 0.22 }, ESF = { dolor: 0.45, ceno: 0.55, entorna: 0.25, ancha: 0.3 }, VAYA = { cejas: 0.95, ojoAbre: 0.25, sonrie: 0.75, ancha: 0.45, ceno: 0.0, abre: 0.05, dolor: 0.18 };
  const mezC = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = mx(a[n] || 0, b[n] || 0, k); return o; };
  function set(t, cam) {
    const q = postura(t); if (window.POSM) Object.assign(q, window.POSM({ t, P, C, H, V, GR, S, T, SIT, q, aB })); C.pon(P, q, t); const c = S.cuento(t), pre = t > TB.cambio || t < TB.sale + 0.3; let f = { ...GRITA, abre: 0.62 + 0.30 * (0.5 + 0.5 * Math.sin(c * 5.1)) };
    if (!pre) f = t < tPase ? TOSE : mezC(ESF, VAYA, sm(tV + 0.15, tV + 0.45, t)); f = { ...f }; f.mira = pre || t > tV + 0.1 ? mira(cam ? cam.position : V(-1.7, 1.5, 4.6)) : t < tPase ? [0, -0.1] : mira(V(FA.x, 1.62, ZF));
    const u = (c + 1.3) / 2.3, i = Math.floor(u); f.parpado = Math.max(0, 1 - Math.abs((u - i - 0.2 - 0.6 * h1(i + 5)) * 2.3) / 0.08, 1 - Math.abs(t - tV - 0.14) / 0.08); if (window.CARAV) Object.assign(f, window.CARAV); CARA.set(f); if (Q.tension) Q.tension(0); const fu = pre ? S.fuego(t) : 0; Q.luz([0.16 * fu, 0.10 * fu, 0.05 * fu]); MAN.pon(t >= tPase && t <= TB.cambio, t);
  }
  const ancla = (n, t) => (n === 'vecino' ? (v => [v.x, v.y, v.z])(deB(ojosB())) : null);
  return { G, set, ancla, P, C, H, Q };
}
