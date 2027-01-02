// LOS GESTOS que comparten los tres (el vecino, ella y él): capas de brazos para C.pon, hechas con H (manos.js / novato_manos.js, que llevan las dos manos del derecho). s: 'L' | 'R'. Funciones puras.
//   const Z = gestos(THREE, H) → Z.rel, Z.cad(s), Z.apunta(s, () => punto del mundo, { bote }), Z.duda, Z.niega(s, c), Z.radio(s, ojosB), Z.ok, Z.susto, Z.vuela
export const sg = s => (s === 'L' ? 1 : -1);
export function gestos(THREE, H) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rel = H.dirs({ ua: [0.16, -1, 0.05], la: [0.10, -1, 0.30], dir: [0.02, -1, 0.24], pal: [-0.9, 0, -0.35], puno: 0.32 });
  const cad = s => H.en({ c: P => P._local('spine05').add(V(sg(s) * 0.205, -0.005, 0.045)), dir: V(-sg(s) * 0.42, -0.55, 0.72), pal: V(-sg(s), 0.05, -0.10), codo: V(sg(s), 0.05, -0.55), puno: 0.35, tope: 1.0 });
  // señala un punto del mundo con el índice
  const apunta = (s, W, { largo = 0.50, bote = 0 } = {}) => { const hacia = P => P.mesh.worldToLocal(W().clone()).sub(P._local(`upperarm01.${s}`)).normalize(); return H.en({ c: P => P._local(`upperarm01.${s}`).addScaledVector(hacia(P), largo + bote), dir: P => hacia(P), pal: V(-sg(s) * 0.25, -1, 0.05), codo: V(sg(s) * 0.55, -0.9, -0.1), puno: 0.95, indice: true }); };
  // la palma abierta hacia algo: «ahí lo tienes»
  const ofrece = (s, W) => { const hacia = P => P.mesh.worldToLocal(W().clone()).sub(P._local(`upperarm01.${s}`)).normalize(); return H.en({ c: P => P._local(`upperarm01.${s}`).addScaledVector(hacia(P), 0.46).add(V(0, -0.06, 0)), dir: P => hacia(P), pal: V(0, 0.95, 0.3), codo: V(sg(s) * 0.5, -0.9, -0.1), puno: 0.08 }); };
  const duda = H.dirs({ ua: [0.44, -1, 0.26], la: [0.80, 0.12, 0.72], dir: [0.90, 0.12, 0.55], pal: [0.05, 1, 0.20], puno: 0.14, hombro: [0, 0, 0.24] });
  const niega = (s, c) => H.dirs({ ua: [0.30, -0.80, 0.55], la: [0.10 + 0.20 * Math.sin(c * 15), 1, 0.50], dir: [0.02 + 0.34 * Math.sin(c * 15), 1, 0.22], pal: [-0.05, 0, 1], puno: 0.95, indice: true });
  const ok = H.dirs({ ua: [0.34, -0.75, 0.55], la: [0.05, 0.55, 1], dir: [-0.10, 0.25, 1], pal: [-1, 0, 0.1], puno: 1.0, pul: 0 });
  // el puño alrededor de un aparato (radio, linterna): el pulgar hacia arriba. radio: delante de la boca; luz: la linterna en alto, apuntando hacia arriba
  const radio = (s, ojosB) => H.en({ c: P => ojosB().add(V(sg(s) * 0.012, -0.098, 0.088).applyQuaternion(P._qCuerpo('head'))), dir: P => V(-sg(s) * 0.92, 0.06, 0.22).applyQuaternion(P._qCuerpo('head')), pal: P => V(-sg(s) * 0.24, 0, -0.97).applyQuaternion(P._qCuerpo('head')), codo: V(sg(s) * 0.75, -0.95, 0.15), puno: 0.66, tope: 1.3 });
  const luz = (s, c) => H.en({ c, dir: V(-sg(s) * 0.50, 0, 0.86), pal: V(-sg(s) * 0.86, 0, -0.50), codo: V(sg(s) * 0.9, -0.6, 0.1), puno: 0.80, tope: 1.2 });
  const susto = H.dirs({ ua: [0.36, -1, 0.42], la: [-0.10, 0.80, 0.80], dir: [-0.10, 1, 0.35], pal: [-0.15, -0.30, 1], puno: 0.18, hombro: [0, 0, 0.25] });
  const vuela = k => H.dirs({ ua: [1.0, 0.10 + 0.50 * k, 0.55], la: [0.55, 0.55 + 0.4 * k, 1.0], dir: [0.35, 0.7, 1.0], pal: [-0.2, -0.3, 1], puno: 0.10, hombro: [0, 0, 0.30] });
  const cabeza = (s, ojosB) => H.en({ c: P => ojosB().add(V(sg(s) * 0.075, 0.085, 0.010).applyQuaternion(P._qCuerpo('head'))), dir: V(-sg(s) * 0.75, 0.55, 0.05), pal: V(-sg(s) * 0.55, -0.65, -0.15), codo: V(sg(s) * 1, 0.1, 0.15), puno: 0.22, tope: 1.3, hombro: [0, 0, 0.2] });
  // la matriz (del mundo) de lo que lleva en el puño: +Y, hacia el pulgar; +Z, hacia donde mira la palma
  const enPuno = (P, s, fuera = 0.020) => { const q = P._qCuerpo(`wrist.${s}`), M = H.M[s], y = M.l.clone().applyQuaternion(q), n = M.n.clone().applyQuaternion(q), x = V(0, 0, 0).crossVectors(y, n), m = new THREE.Matrix4().makeBasis(x, y, n); m.setPosition(H.centro(s).addScaledVector(n, fuera)); return m.premultiply(P.mesh.matrixWorld); };
  return { rel, cad, apunta, ofrece, duda, niega, ok, radio, luz, susto, vuela, cabeza, enPuno, V };
}
// la cara, por partes: K = [[desde, cara, tarda], …]
const mx = (a, b, k) => a + (b - a) * k, cl = x => Math.min(1, Math.max(0, x)), sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mez = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = mx(a[n] || 0, b[n] || 0, k); return o; };
export const caras = (c, K) => { let f = K[0][1]; for (let i = 1; i < K.length; i++) f = mez(f, K[i][1], sm(K[i][0], K[i][0] + (K[i][2] ?? 0.22), c)); return f; };
export const entre = (c, a, b, da = 0.2, db = 0.3) => sm(a, a + da, c) * (1 - sm(b, b + db, c));
