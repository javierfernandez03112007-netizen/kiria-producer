// LO COMÚN A LOS ACTORES de «Se sube a una banqueta»: sitios, golpes, vaivenes, dónde lleva una mano su pieza y cómo se funde una parte de la actuación con la siguiente. Todo son funciones puras.
import * as THREE from 'three';
import { cl, mx, sm } from './estado.js';
export { cl, mx, sm };
export const GR = Math.PI / 180, TAU = Math.PI * 2;
export const sitio = s => ({ x: s.x, z: s.z, yaw: (s.yaw || 0) * GR });                              // de sitios.js (grados) a C.pon (radianes)
export const on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);      // vaivén suave (−1 … 1): respirar, cambiar el peso
export const pega = (t, t0, d, sube = 0.07) => (t < t0 ? 0 : Math.exp(-(t - t0) / d) * Math.sin(Math.min(1, (t - t0) / sube) * Math.PI / 2));      // un golpe: sube en «sube» s y se apaga en «d»
export const tramo = (t, a, b, da = 0.2, db = 0.3) => sm(a, a + da, t) * (1 - sm(b, b + db, t));      // 1 entre a y b
// la matriz (del mundo) de la pieza que lleva una mano AHORA, después de C.pon. A: agarre() o puno(). Marco de la pieza: +Y hacia el pulgar, +Z hacia la muñeca; en la IZQUIERDA +X es hacia donde mira la palma y en la DERECHA, lo contrario
const o3 = new THREE.Object3D();
export const enMano = A => { A.pieza(o3); o3.updateMatrix(); return o3.matrix.clone(); };
// una postura con «suelo» distinto de 0 (la banqueta, la goma), escrita en alturas del mundo: así se puede fundir con una del suelo
export const alMundo = q => { const h = q.suelo || 0; if (!h) return q; const f = p => ({ ...p, y: (p.y || 0) + h }); return { ...q, suelo: 0, y: q.y + h, pies: { L: f(q.pies.L), R: f(q.pies.R) }, rods: (q.rods || []).map(r => ({ ...r, K: { x: r.K.x, y: r.K.y + h, z: r.K.z } })) }; };
export const mezCara = (a = {}, b = {}, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = mx(a[n] || 0, b[n] || 0, k); return o; };
// A → B con peso k. Las botas NO se funden (C.mez cambia de unas a otras a la mitad): en las costuras tienen que pisar en el mismo sitio en las dos partes
export const funde = (C, A, B, k) => (k <= 0 ? A : k >= 1 ? B : { ...B, q: C.mez(alMundo(A.q), alMundo(B.q), k), cara: mezCara(A.cara, B.cara, k), foco: A.foco.clone().lerp(B.foco, k), visera: mx(A.visera ?? 1, B.visera ?? 1, k) });
// de pie, quieto pero vivo: respira y cambia el peso. b: sitio() · y: altura de la cadera. Para empezar una parte o para las pruebas
export const quieto = (N, b, t, { sem = 1, baja = 0.02, H = null } = {}) => { const { C, yCad } = N, w = on(t, sem, 0.16), re = Math.sin(t * TAU * 0.27 + sem), c = Math.cos(b.yaw), s = Math.sin(b.yaw), rel = H ? H.dirs({ ua: [0.16, -1, 0.05], la: [0.08, -1, 0.30], dir: [0.02, -1, 0.24], pal: [-0.9, 0, -0.35], puno: 0.32 }) : C.cuelga();
  return { x: b.x + 0.016 * w * c, z: b.z - 0.016 * w * s, yaw: b.yaw, y: yCad - baja + 0.003 * re, pel: [0.01, 0, 0.022 * w], tro: [0.03 + 0.012 * re, 0, -0.028 * w], cab: [0, 0, 0], pies: N.pies(b, 0.13, 0.04, 0.22, -0.13, -0.04, -0.24), rods: [], mira: null, L: [[1, rel]], R: [[1, rel]] }; };
