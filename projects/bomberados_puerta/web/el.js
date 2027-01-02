// ÉL (casco amarillo): el primero de la cola. Empuja la hoja izquierda con LA ESPALDA, las botas le resbalan, la cara de quien lo da todo… con la placa TIRAR encima de la cabeza. Cuando ella abre tirando, se queda de piedra; mira arriba, lee la placa… y se da en la frente.
//   const N = await makeEl(THREE, R, ctx) → { G, set(t, cam), ancla('el', t) }      TODO es función pura de t
import { cl, mx, sm, kf } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { on, pega, tramo, mezCara } from './actor.js';
import { zancadas } from './zancadas.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export async function makeEl(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), N = await makeBombero(THREE, R, 'novato', { ropa: { casco: 0xf2c21a, guantes: 0x5c4222, suciedad: 0.30 }, cara: { piel: 0xa06f50, luz: 0.24, barba: 0.10, arrugas: 0.25, sudor: 0.42 } }), { G, P, C, CARA } = N, H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), AY = SIT.ACERA.y;
  if (P.prendas && P.prendas.guantes) P.prendas.guantes.roughness = 1.25;
  const K = { x: -0.45, z: 0.36, y: 0.755, yaw: -5, pel: -0.20, tro: -0.04, cab: 0.12, gx: -8, pz: 0.66, px: 0.17, hx: 0.37, hy: 0.70 };
  // de espaldas contra la hoja: los dos talones clavados delante, que patinan por turnos; el cuerpo empuja a golpes (S.tiembla)
  function empuja(t) {
    Object.assign(K, window.KE || {}); const c = S.cuento(t), q = S.tiembla(t), b = { x: K.x, z: K.z, yaw: K.yaw * GR }, re = Math.sin(c * TAU * 1.35), pat = f => { const u = ((c * 0.675 + f) % 1 + 1) % 1; return 0.15 * sm(0.0, 0.62, u) * (1 - sm(0.70, 0.92, u)); }, lev = f => { const u = ((c * 0.675 + f) % 1 + 1) % 1; return 0.045 * Math.sin(Math.PI * cl((u - 0.70) / 0.22)) * (u > 0.70 && u < 0.92 ? 1 : 0); };
    const pie = (s, f) => { const g = s === 'L' ? 1 : -1, p = C.pie(b, g * K.px, K.pz + (s === 'L' ? 0.08 : -0.03) + pat(f), g * 0.16); return { ...p, th: 0.16 + 0.10 * pat(f) / 0.15, alza: lev(f) }; };
    const palma = s => { const g = s === 'L' ? 1 : -1; return H.en({ c: () => { const p = V(K.x + g * K.hx, AY + K.hy + 0.015 * re, SIT.PUERTA.z + 0.030 - 0.008 * q); return N.aB(p); }, dir: V(g * 0.45, -1, 0.02), pal: V(0, 0.05, -1), codo: V(g * 1.0, 0.0, 0.25), puno: 0.10, tope: 1.25, hombro: [0, 0.20, 0.10 + 0.05 * q] }); };
    return { x: b.x, z: b.z - 0.020 * q, yaw: b.yaw, suelo: AY, y: K.y - 0.022 * q, pel: [K.pel - 0.03 * q, 0, 0.02 * re], tro: [K.tro - 0.05 * q, 0.03 * re, 0.02 * on(c, 1, 0.5)], cab: [K.cab + 0.10 * q, K.gx * GR + 0.06 * on(c, 2, 0.35), 0.05 * on(c, 3, 0.4)], pies: { L: pie('L', 0), R: pie('R', 0.5) }, rods: [], L: [[1, palma('L')]], R: [[1, palma('R')]] };
  }
  // ================================================================ se abre la otra hoja… TIRANDO: se queda de piedra, se levanta, lee la placa que tenía encima… y la mano a la frente
  const gir = (a, b, k) => a + (((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI) * k, rad = q => ({ x: q.x, z: q.z, yaw: q.yaw * GR }), mezB = (a, b, k) => ({ x: mx(a.x, b.x, k), z: mx(a.z, b.z, k), yaw: gir(a.yaw, b.yaw, k) }), E = SIT.EL, yCad = N.yCad;
  const tA = TB.tira + 0.16, tL = TB.fuerza - 0.34, tP = TB.otra - 0.16, B0 = { x: K.x, z: K.z, yaw: K.yaw * GR }, B1 = rad(E.alza), B2 = rad(E.lee), B3 = rad(E.frente);
  const base = t => mezB(mezB(mezB(B0, B1, sm(tA + 0.05, tA + 0.60, t)), B2, sm(tL, tL + 0.44, t)), B3, sm(tP, tP + 0.46, t));
  const PIES = zancadas(C, base, { L: t => empuja(t).pies.L, R: t => empuja(t).pies.R }, [['R', tA + 0.08, tA + 0.32, { h: 0.07 }], ['L', tA + 0.28, tA + 0.54, { h: 0.07 }], ['L', tL + 0.00, tL + 0.22], ['R', tL + 0.18, tL + 0.42], ['R', tP + 0.00, tP + 0.22], ['L', tP + 0.18, tP + 0.42], ['R', tP + 0.40, tP + 0.58, { h: 0.04, ad: 0.05 }]], { ab: 0.14, ad: 0.02, gy: 0.20, lead: 0.03 });
  const reposo = H.dirs({ ua: [0.20, -1, 0.05], la: [0.10, -1, 0.34], dir: [0.03, -1, 0.28], pal: [-0.9, 0, -0.35], puno: 0.34 });
  function flipa(t) {
    const b = base(t), al = sm(tA, tA + 0.62, t), w = on(t, 5, 0.2), re = Math.sin(t * TAU * 0.3), lee = tramo(t, tL + 0.06, tP, 0.26, 0.16), pa = sm(tP + 0.14, tP + 0.42, t) * (1 - sm(TB.corre + 0.35, TB.corre + 0.75, t)), nie = pa * Math.sin((t - tP) * 9.5) * 0.16, ab = tramo(t, tA + 0.10, tL, 0.30, 0.25), co = sm(TB.corre + 0.5, TB.corre + 1.0, t);
    const q = { x: b.x, z: b.z, yaw: b.yaw, suelo: AY, y: mx(K.y, yCad - 0.030, al) + 0.003 * re - 0.02 * pa, pel: [mx(K.pel, 0.0, al) + 0.06 * pa, 0, 0.02 * w], tro: [mx(K.tro, 0.02, al) - 0.06 * lee + 0.16 * pa + 0.012 * re, 0.10 * lee, -0.02 * w], cab: [0.24 * pa, nie, 0.05 * lee], pies: PIES(t), rods: [] };
    const ve = S.vecinoEn(Math.max(TB.sale, t)), plz = V(-0.42, SIT.PUERTA.placa.y, 0), ell = V(E.frente.x + 3, 1.5, 3.2); q.mira = [[0, V(-1.0, 1.4, 3.6)], [tA, V(0.55, 1.45, 0.5), 0.16], [tA + 0.42, V(ve[0], 1.5, ve[1]), 0.2], [tL - 0.02, plz, 0.28], [tP + 0.02, ell, 0.26], [TB.corre + 0.5, V(0.5, 1.2, 9), 0.5]];
    // las manos: se quedan abiertas en el aire («¿cómo?»), caen… y la derecha, a la cara
    const aire = s => { const g = s === 'L' ? 1 : -1; return H.dirs({ ua: [0.50, -1, 0.22], la: [0.80, 0.05, 0.62], dir: [0.72, 0.30, 0.55], pal: [0.1, 0.85, 0.55], puno: 0.12, hombro: [0, 0, 0.12] }); void g; };
    const cara = H.en({ c: P2 => N.ojosB().add(V(0.012, 0.004, 0.058).applyQuaternion(P2._qCuerpo('head'))), dir: P2 => V(0.92, 0.38, -0.18).applyQuaternion(P2._qCuerpo('head')), pal: P2 => V(0.10, -0.05, -1).applyQuaternion(P2._qCuerpo('head')), codo: V(-0.75, -0.9, 0.45), puno: 0.14, tope: 1.35, hombro: [0, 0.18, 0.16] });
    const jar = H.en({ c: V(0.30, 1.02, 0.08), dir: V(-0.35, -0.75, 0.45), pal: V(-1, -0.25, 0.1), codo: V(1, -0.2, -0.75), puno: 0.45, tope: 1.3 });
    q.L = [[1, reposo], [ab, aire('L')], [pa * 0.999, jar]]; q.R = [[1, reposo], [ab, aire('R')], [pa, cara]]; void co; return q;
  }
  const t0 = tA, tM = 0.20;
  const postura = t => { if (t > TB.cambio || t <= t0) return empuja(t); if (t < t0 + tM) { const k = sm(t0, t0 + tM, t), q = C.mez(empuja(TB.tira - 0.01), flipa(t), k); q.pies = PIES(t); return q; } return flipa(t); };
  // ================================================================ la cara
  const ESF = { abre: 0.05, ancha: 0.70, dolor: 0.80, ceno: 1, entorna: 0.50, eleva: 0.70, cuello: 1, cejas: -0.2 }, APRIETA = { abre: 0.0, ancha: 0.35, dolor: 1, ceno: 1, entorna: 0.80, eleva: 1, cuello: 1, cejas: 0 }, GRITA = { abre: 0.60, ancha: 0.5, dolor: 0.9, ceno: 0.9, entorna: 0.30, eleva: 0.5, cuello: 1, cejas: 0 };
  const PIEDRA = { ojoAbre: 0.95, cejas: 0.95, abre: 0.34, ancha: 0.05 }, LEE = { ojoAbre: 0.35, cejas: 0.55, abre: 0.20, ceno: 0.15 }, TIERRA = { dolor: 0.85, entorna: 0.75, ceno: 0.35, cejas: 0.35, ancha: 0.55, abre: 0.06 }, RIE = { cejas: 0.35, ancha: 0.35, abre: 0.12 };
  const caraDe = t => { const c = S.cuento(t); if (t > TB.cambio || t <= t0) return [mezCara(mezCara(ESF, APRIETA, S.tiembla(t)), GRITA, tramo(c, 1.0, 1.5, 0.15, 0.25) + tramo(c, 3.3, 3.8, 0.15, 0.25)), 0]; const L = [[t0, ESF, 0], [t0 + 0.22, PIEDRA, 0], [tL + 0.05, PIEDRA, 0], [tL + 0.30, LEE, 0], [tP, LEE, 0], [tP + 0.28, TIERRA, 0], [TB.corre + 0.35, TIERRA, 0.1], [TB.corre + 0.8, RIE, 0.7]]; let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const k = sm(L[i][0], L[i + 1][0], t); return [mezCara(L[i][1], L[i + 1][1], k), mx(L[i][2], L[i + 1][2], k)]; };
  function set(t, cam) {
    const q = postura(t); if (window.POSE) Object.assign(q, window.POSE({ t, N, P, C, H, V, GR, S, T, SIT, q })); C.pon(P, q, t); const c = S.cuento(t), [f0, so] = caraDe(t), f = { ...f0 }, p = cam ? cam.position : V(-1.7, 1.5, 4.6), pre = t > TB.cambio || t <= t0, ve = S.vecinoEn(Math.max(TB.sale, t)), m = N.mira(pre ? p : t < tL ? V(ve[0], 1.5, ve[1]) : t < tP ? V(-0.42, SIT.PUERTA.placa.y, 0) : p), [sx, sy] = saltitos(c, 3, 0.02);
    f.mira = [m[0] + sx, m[1] + sy]; f.parpado = parpadeo(c, 2.2, [t0 + 0.34, tL + 0.12]); if (window.CARAE) Object.assign(f, window.CARAE); CARA.set(f); sonrie(f.son || so); if (cam) N.detalle(cam);
  }
  const ancla = (n, t) => (n === 'el' ? (v => [v.x, v.y, v.z])(N.deB(N.ojosB())) : null);
  return { G, set, ancla, N, H, P };
}
