// ELLA (casco rojo): empuja la hoja derecha con los dos brazos, como todos. Hasta que se para, levanta la mano, lee la placa, coge el tirador… y TIRA. Señala la placa («es otra forma») y corre a su tótem: falla, aprende y sube.
//   const B = await makeElla(THREE, R, ctx) → { G, set(t, cam), ancla('ella' | 'ella_pecho', t) }      TODO es función pura de t. Sitios: sitios.js (ELLA, conHoja, ELLA_JUEGA) · tiempos: estado.js
import { cl, mx, sm, kf } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { puno } from './pertiga_kit.js';
import { on, pega, tramo, mezCara } from './actor.js';
import { zancadas } from './zancadas.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export async function makeElla(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), N = await makeBombero(THREE, R, 'veterana', { ropa: { casco: 0xa81a12, guantes: 0x33291f, suciedad: 0.30 }, cara: { luz: 0.18, piel: 0x8d5a3e, sudor: 0.16, tizne: 0.04 } }), { G, P, C, CARA, yCad } = N, H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), AY = SIT.ACERA.y, kH = P.info.H / 1.79;
  const K = { x: 0.78, z: 1.00, y: 0.80, yaw: 176, pel: 0.42, tro: 0.20, cab: -0.20, dx: 0.20, hy: 1.20, f1: 0.10, f2: -0.52 }, PR = puno(THREE, P, 'L', { r: 0.0165, n: 0.040 }), YT = 1.20;      // YT: a qué altura coge el tirador
  const gir = (a, b, k) => a + (((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI) * k, E = SIT.ELLA, rad = q => ({ x: q.x, z: q.z, yaw: q.yaw * GR }), mezB = (a, b, k) => ({ x: mx(a.x, b.x, k), z: mx(a.z, b.z, k), yaw: gir(a.yaw, b.yaw, k) });
  // ================================================================ 1 · empujar, como todos
  const pat = (c, f) => { const u = ((c * 0.675 + f) % 1 + 1) % 1; return -0.16 * sm(0.0, 0.62, u) * (1 - sm(0.70, 0.92, u)); }, lev = (c, f) => { const u = ((c * 0.675 + f) % 1 + 1) % 1; return u > 0.70 && u < 0.92 ? 0.05 * Math.sin(Math.PI * (u - 0.70) / 0.22) : 0; };
  const pieE = (s, c) => { const b = { x: K.x, z: K.z, yaw: K.yaw * GR }; return s === 'L' ? { ...C.pie(b, 0.13, K.f1 + pat(c, 0.25), 0.06), alza: lev(c, 0.25) } : { ...C.pie(b, -0.13, K.f2 + pat(c, 0.75), -0.10), th: -0.34, alza: lev(c, 0.75) }; };
  function empuja(t) {
    Object.assign(K, window.KA || {}); const c = S.cuento(t), q = S.tiembla(t), b = { x: K.x, z: K.z, yaw: K.yaw * GR };
    const palma = s => { const g = s === 'L' ? 1 : -1; return H.en({ c: () => N.aB(V(K.x - g * K.dx * 0.9, AY + K.hy, SIT.PUERTA.z + 0.030 - 0.008 * q)), dir: V(g * 0.12, 1, 0.30), pal: V(0, 0.15, 1), codo: V(g * 0.8, -1, -0.2), puno: 0.08, tope: 1.35, hombro: [0, -0.25, 0.10 + 0.10 * q] }); };
    return { x: b.x, z: b.z - 0.03 * q, yaw: b.yaw, suelo: AY, y: K.y - 0.03 * q, pel: [K.pel + 0.05 * q, 0, 0], tro: [K.tro + 0.05 * q, 0, 0.02 * on(c, 5, 0.5)], cab: [K.cab + 0.12 * q, 0.05 * on(c, 6, 0.4), 0.04 * on(c, 7, 0.33)], pies: { L: pieE('L', c), R: pieE('R', c) }, rods: [], L: [[1, palma('L')]], R: [[1, palma('R')]] };
  }
  // ================================================================ 2 · se para, lee, coge, TIRA, señala la placa
  const bLee = rad(E.lee), bAb = rad(E.abierta), t0h = TB.tira - 0.25, tSu = TB.abierta + 0.14, tGi = TB.abierta + 0.10;      // tSu: suelta el tirador
  const baseT = t => { const a = mezB(rad(E.empuja), bLee, sm(TB.para, TB.para + 0.42, t)); if (t < TB.coge) return a; const h = SIT.conHoja(S.hoja(t)), b = mezB(a, h, sm(TB.coge, t0h + 0.10, t)); return mezB(b, bAb, sm(tGi, tGi + 0.55, t)); };
  const PIES = zancadas(C, baseT, { L: t => pieE('L', S.cuento(t)), R: t => pieE('R', S.cuento(t)) }, [['R', TB.para + 0.03, TB.para + 0.30, { h: 0.08 }], ['L', TB.para + 0.24, TB.para + 0.46], ['L', TB.coge + 0.02, TB.coge + 0.26, { ad: 0.10 }], ['R', TB.coge + 0.20, TB.coge + 0.42, { ad: -0.06 }],
    ...[0, 1, 2, 3, 4, 5].map(i => [i % 2 ? 'L' : 'R', mx(t0h + 0.10, TB.abierta + 0.02, i / 6), mx(t0h + 0.10, TB.abierta + 0.02, i / 6) + 0.235, { h: 0.07, ad: -0.02 }]), ['L', tGi + 0.06, tGi + 0.30, { h: 0.07 }], ['R', tGi + 0.26, tGi + 0.50, { h: 0.07 }], ['L', tGi + 0.46, tGi + 0.66, { h: 0.05, ad: 0.05 }]], { ab: 0.13, ad: 0.0, gy: 0.18, lead: 0.03 });
  const reposo = H.dirs({ ua: [0.20, -1, 0.05], la: [0.10, -1, 0.34], dir: [0.03, -1, 0.28], pal: [-0.9, 0, -0.35], puno: 0.34 });
  const tir = (P2) => 0, qTir = a => PR.qMano(V(-Math.cos(a) * 0.35 - 0.0, 0, 0).add(V(-Math.sin(a), 0, -Math.cos(a))).normalize(), V(0, 1, 0)); void tir;      // la palma mira a la hoja (un poco hacia dentro), el pulgar arriba
  function abre(t) {
    const b = baseT(t), a = S.hoja(t), v = sm(t0h, t0h + 0.2, t) * (1 - sm(TB.abierta - 0.1, TB.abierta + 0.15, t)), ce = sm(TB.para, TB.para + 0.45, t), re = Math.sin(t * TAU * 0.3), w = on(t, 2, 0.2), yG = (dir, t1) => { const d = gir(b.yaw, dir, 1) - b.yaw; return cl(d, -0.9, 0.9) * t1; };
    const q = { x: b.x, z: b.z, yaw: b.yaw, suelo: AY, y: mx(K.y, yCad - 0.035, ce) - 0.055 * v, pel: [mx(K.pel, 0.0, ce) - 0.16 * v, 0, 0.02 * w], tro: [mx(K.tro, 0.03 + 0.012 * re, ce) - 0.10 * v, 0.12 * v, -0.02 * w], cab: [0, 0, 0], pies: PIES(t), rods: [] };
    // la cabeza: la placa → nosotros → la placa → el tirador → nosotros
    const pl = V(0.66, SIT.PUERTA.placa.y, 0), hx = SIT.hoja(a, SIT.EJE.w / 2, 0.02), pl2 = V(hx[0], SIT.PUERTA.placa.y, hx[1]), ca = V(3.8, 1.75, 4.6), [tx, tz] = SIT.tirador(a), ve = V(0.1, 1.5, 1.2);
    q.mira = [[0, V(0.62, 1.45, -0.5)], [TB.para + 0.06, V(0.66, 1.75, 0), 0.25], [TB.lee - 0.02, pl, 0.28], [TB.coge - 0.10, V(tx, YT, tz), 0.22], [TB.tira + 0.10, ve, 0.30], [TB.abierta + 0.16, ca, 0.35], [TB.fuerza - 0.10, ca, 0.3], [TB.otra - 0.16, pl2, 0.26], [TB.otra + 0.34, ca, 0.28]];
    // IZQUIERDA: del cristal, al costado; al tirador y no lo suelta hasta que la hoja está abierta
    const cog = sm(TB.coge - 0.02, t0h - 0.02, t) * (1 - sm(tSu, tSu + 0.28, t)), man = PR.lleva(V(tx, YT, tz), qTir(a), V(0.9, -0.9, -0.15), { suelta: 1 - sm(t0h - 0.16, t0h - 0.02, t) * (1 - sm(tSu, tSu + 0.1, t)) });
    const cad = H.en({ c: V(0.30, 1.02, 0.10), dir: V(-0.35, -0.75, 0.45), pal: V(-1, -0.25, 0.1), codo: V(1, -0.2, -0.75), puno: 0.45, tope: 1.3 });      // el puño en la cadera
    q.L = [[1, reposo], [cog, man], [sm(tGi + 0.25, tGi + 0.60, t), cad]];
    // DERECHA: la mano abierta hacia atrás, «¡quietos!»; cae; echa al vecino hacia fuera; y señala la placa: «es otra forma»
    const alto = H.en({ c: V(-0.44, 1.50, 0.02), dir: V(-0.10, 1, -0.10), pal: V(-0.55, 0, -0.85), codo: V(-0.8, -0.9, 0.35), puno: 0.06, tope: 1.1, hombro: [0, -0.1, 0.15] }), kA = sm(TB.para + 0.10, TB.para + 0.34, t) * (1 - sm(TB.coge - 0.16, TB.coge + 0.14, t));
    const fue = H.en({ c: V(-0.50 + 0.10 * Math.sin((t - TB.tira) * TAU * 2.4), 1.18 + 0.06 * Math.sin((t - TB.tira) * TAU * 2.4), 0.34), dir: V(-0.65, 0.25, 0.7), pal: V(0.5, 0.35, -0.7), codo: V(-0.8, -0.9, -0.2), puno: 0.12 }), kF = sm(TB.tira + 0.05, TB.tira + 0.30, t) * (1 - sm(TB.abierta + 0.05, TB.abierta + 0.30, t));
    const sen = C.senala(V(pl2.x + 0.25, pl2.y - 0.06, pl2.z + 0.22)), kS = sm(TB.otra - 0.22, TB.otra + 0.06, t) * (1 - sm(TB.corre - 0.16, TB.corre + 0.05, t));
    q.R = [[1, reposo], [kA, alto], [kF, fue], [kS, sen]]; return q;
  }
  // ================================================================ 3 · corre a su tótem
  const KR = C.camino(S.rutaElla, P.info.H, { paso: 1, rumbo0: bAb.yaw }), corre = t => { const e = KR.en(t), q = C.marcha(P, KR, t); q.suelo = mx(AY, 0, sm(SIT.ACERA.z1 - 0.20, SIT.ACERA.z1 + 0.25, e.z)); q.cab = [q.cab[0], q.cab[1], 0]; return q; };
  // ================================================================ 4 · juega: la pantalla a su derecha (a la izquierda de la imagen), la mano va y viene
  const J = SIT.ELLA_JUEGA, MT = SIT.MI_TOTEM, TTM = SIT.TOTEM, nT = V(Math.sin(MT.yaw), 0, Math.cos(MT.yaw)), rT = V(Math.cos(MT.yaw), 0, -Math.sin(MT.yaw)), enPant = (u, v, d = 0) => V(MT.x, 0, MT.z).addScaledVector(rT, (u - 0.5) * TTM.pw).addScaledVector(nT, TTM.g / 2 + d).setY(TTM.y0 + TTM.ph * (1 - v));      // u, v: 0–1 desde arriba a la izquierda de la pantalla
  const toques = (S.TOQUES ||= []), bJ = { x: J.x, z: J.z, yaw: J.yaw };
  function juega(t) {
    const w = on(t, 4, 0.22), re = Math.sin(t * TAU * 0.28), fa = pega(t, TB.mal + 0.06, 0.45, 0.16), bi = pega(t, TB.buena + 0.02, 0.5, 0.12), fi = sm(TB.dia - 0.05, TB.dia + 0.25, t) * (1 - sm(TB.dia + 1.1, TB.dia + 1.5, t));
    const q = { x: bJ.x + 0.010 * w, z: bJ.z, yaw: bJ.yaw, suelo: 0, y: yCad - 0.030 + 0.003 * re - 0.02 * fa, pel: [0.02, -0.06, 0.02 * w], tro: [0.06 + 0.012 * re + 0.06 * fa - 0.05 * bi, -0.12, 0.03 - 0.02 * w], cab: [0.02 + 0.10 * fa - 0.10 * bi, 0, 0.03 * w + 0.06 * fa], pies: N.pies(bJ, 0.14, 0.02, 0.25, -0.13, 0.03, -0.12), rods: [] };
    // los toques: la yema va a cada respuesta un instante antes y vuelve
    let c = null, ap = 0; for (const [tt, u, v] of toques) { const k = Math.min(1, Math.abs(t - tt) / 0.34); if (k < 1) { const p = enPant(u, v, 0.02 + 0.16 * sm(0.0, 1, k)); if (!c || 1 - k > ap) { c = p; ap = 1 - k; } } } const base = enPant(0.86, 0.52 + 0.02 * w, 0.20), pt = c ? base.clone().lerp(c, sm(0, 0.55, ap)) : base;
    const toc = H.en({ c: () => N.aB(pt).add(V(0.030, -0.085, -0.055)), dir: V(-0.55, 0.50, 0.55), pal: V(0.35, -0.55, -0.75), codo: V(-0.6, -1, -0.35), puno: 0.72, indice: true, hombro: [0, 0.10, 0.06], tope: 1.1 }), cad = H.en({ c: V(0.30, 1.02, 0.10), dir: V(-0.35, -0.75, 0.45), pal: V(-1, -0.25, 0.1), codo: V(1, -0.2, -0.75), puno: 0.45, tope: 1.3 });
    const pu = H.en({ c: V(0.26, 1.34 + 0.05 * Math.sin((t - TB.dia) * 16) * fi, 0.24), dir: V(-0.15, 0.85, 0.35), pal: V(-0.4, 0.1, -1), codo: V(0.8, -1, 0), puno: 1, tope: 1.3 });
    q.L = [[1, cad], [fi, pu]]; q.R = [[1, toc]]; const px = enPant(0.45, 0.48, 0.95), no = V(2.9, 1.66, 16.2);      // la cabeza, tres cuartos (para verle la cara); los ojos sí van a la pantalla
    q.mira = [[0, px], [TB.buena + 0.16, no, 0.3], [TB.toca[0] - 0.16, px, 0.3], [TB.dia + 0.02, no, 0.35]]; return q;
  }
  // ================================================================ las partes, seguidas
  const tJ = TB.llega - 0.02;
  function postura(t) {
    if (t > TB.cambio || t <= TB.para) return empuja(t); if (t < TB.para + 0.16) { const k = sm(TB.para, TB.para + 0.16, t), q = C.mez(empuja(t), abre(t), k); q.pies = PIES(t); return q; }
    if (t < TB.corre) return abre(t); if (t < TB.corre + 0.30) { const k = sm(TB.corre, TB.corre + 0.30, t), a = abre(t), b = corre(t), q = C.mez(a, b, k); q.suelo = AY; q.pies = b.pies; return q; }
    if (t < tJ) return corre(t); if (t < tJ + 0.40) { const k = sm(tJ, tJ + 0.40, t), q = C.mez(corre(t), juega(t), k); q.suelo = 0; q.pies = PJ(t); return q; } return juega(t);
  }
  const fin = C.marcha(P, KR, KR.t1).pies, PJ = zancadas(C, () => bJ, { L: () => fin.L, R: () => fin.R }, [['R', tJ + 0.02, tJ + 0.24, { ab: 0.13, ad: 0.03, gy: 0.12 }], ['L', tJ + 0.20, tJ + 0.42, { ab: 0.14, ad: 0.02, gy: 0.25 }]]);
  // ================================================================ la cara
  const ESF = { abre: 0.12, ancha: 0.8, ceno: 0.65, entorna: 0.35, dolor: 0.4, eleva: 0.4, cuello: 0.7 }, DUDA = { ceno: 0.45, entorna: 0.25, cejas: 0.15, abre: 0.04 }, CAE = { ojoAbre: 0.55, cejas: 0.65, abre: 0.20 }, TIRON = { ancha: 0.55, ceno: 0.45, abre: 0.10, dolor: 0.15, cuello: 0.4 }, CONT = { cejas: 0.25, ancha: 0.30, abre: 0.10 }, CORRE = { abre: 0.16, cejas: 0.15 }, PIENSA = { ceno: 0.25, entorna: 0.15 }, VAYA = { ceno: 0.35, dolor: 0.55, ancha: 0.4, cejas: 0.45, entorna: 0.25 }, BIEN = { ojoAbre: 0.35, cejas: 0.6, abre: 0.14 };
  const caraDe = t => { if (t > TB.cambio || t < TB.para) return [ESF, 0]; const L = [[TB.para, ESF, 0], [TB.para + 0.25, DUDA, 0], [TB.lee + 0.25, DUDA, 0], [TB.lee + 0.42, CAE, 0.15], [TB.coge + 0.05, CAE, 0.25], [t0h + 0.10, TIRON, 0], [TB.abierta, TIRON, 0], [TB.abierta + 0.35, CONT, 0.95], [TB.corre + 0.1, CONT, 0.9], [TB.corre + 0.6, CORRE, 0.35], [tJ, CORRE, 0.2], [tJ + 0.3, PIENSA, 0.1], [TB.mal + 0.02, PIENSA, 0.1], [TB.mal + 0.16, VAYA, -0.35], [TB.buena - 0.02, VAYA, -0.1], [TB.buena + 0.20, BIEN, 0.8], [TB.toca[0] + 0.1, PIENSA, 0.45], [TB.dia - 0.05, PIENSA, 0.5], [TB.dia + 0.2, CONT, 1.1], [TB.cambio, CONT, 1]]; let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const k = sm(L[i][0], L[i + 1][0], t); return [mezCara(L[i][1], L[i + 1][1], k), mx(L[i][2], L[i + 1][2], k)]; };
  const PED = [TB.lee + 0.36, TB.abierta + 0.24, TB.mal + 0.34, TB.dia + 0.1];
  function set(t, cam) {
    const q = postura(t); if (window.POSA) Object.assign(q, window.POSA({ t, N, P, C, H, V, GR, S, T, SIT, q })); C.pon(P, q, t); const c = S.cuento(t), [f, so] = caraDe(t), e = { ...f }, [sx, sy] = saltitos(c, 9, 0.02);
    const aNos = t > TB.cambio || t < TB.para ? 0 : Math.max(tramo(t, TB.abierta + 0.16, TB.otra - 0.14, 0.2, 0.2), tramo(t, TB.otra + 0.34, TB.corre + 0.1, 0.2, 0.2), tramo(t, TB.buena + 0.16, TB.toca[0] - 0.14, 0.2, 0.15), tramo(t, TB.dia + 0.02, TB.dia + 1.6, 0.2, 0.3)), ob = t > TB.cambio || t < TB.para ? V(0.7, 1.3, 0) : t < TB.corre ? V(0.66, SIT.PUERTA.placa.y, 0) : t < tJ ? null : enPant(0.45, 0.5, 0);
    const m0 = ob ? N.mira(ob) : [0, 0], m1 = cam ? N.mira(cam.position) : m0; e.mira = [mx(m0[0], m1[0], aNos) + sx, mx(m0[1], m1[1], aNos) + sy]; e.parpado = parpadeo(c, 3.1, PED); if (window.CARAA) Object.assign(e, window.CARAA); CARA.set(e); CARA.luz(t > TB.cambio || t < TB.para ? 0.18 : mx(0.34, 1.05, Math.max(aNos, t > tJ ? 0.85 : 0))); sonrie(so); if (cam) N.detalle(cam);
  }
  const ancla = (n, t) => (n === 'ella' ? (v => [v.x, v.y, v.z])(N.deB(N.ojosB())) : n === 'ella_pecho' ? (v => [v.x, v.y, v.z])(N.deB(P._local('spine02'))) : null);
  return { G, set, ancla, N, H, P, enPant, KR };
}
