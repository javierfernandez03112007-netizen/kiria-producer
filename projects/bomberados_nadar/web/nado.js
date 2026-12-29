// NADAR: la brazada de crol (vale en seco, de pie en el pantalán, y de verdad, en el agua), el cuerpo que rueda y respira, la patada y el flotar de pie. Lo comparten ÉL (el.js) y los cinco (nadadores.js). TODO es función pura de t.
//   const N = makeNado(THREE, C, H, P) → N.brazo(f, { gira }) capa de un brazo en la fase f (0 = el brazo estirado delante) · N.crol(t, { x, z, rumbo, f, y, respira, mira }) → q para C.libre · N.patada(f, amp)
import { cl, mx, sm } from './sitios.js';
const TAU = Math.PI * 2;
// fase, brazo, antebrazo, dedos, palma, puño. [afuera, hacia la cabeza, hacia la tripa]
const K = [
  [0.00, [0.10, 0.98, 0.16], [-0.03, 0.97, 0.24], [0.00, 0.96, 0.28], [0.00, -0.28, 0.96], 0.08],
  [0.12, [0.20, 0.92, 0.34], [-0.02, 0.80, 0.60], [0.00, 0.62, 0.78], [0.00, -0.78, 0.62], 0.10],
  [0.25, [0.42, 0.55, 0.72], [-0.12, 0.10, 0.99], [-0.10, -0.08, 0.99], [0.00, -0.99, -0.08], 0.14],
  [0.38, [0.50, -0.18, 0.80], [-0.28, -0.48, 0.83], [-0.20, -0.48, 0.85], [0.00, -0.87, -0.48], 0.14],
  [0.50, [0.36, -0.80, 0.46], [-0.08, -0.92, 0.38], [-0.02, -0.95, 0.30], [0.00, -0.30, -0.95], 0.14],
  [0.60, [0.34, -0.93, -0.14], [0.12, -0.98, 0.10], [0.06, -0.99, 0.08], [-0.75, -0.10, -0.65], 0.20],
  [0.72, [0.76, -0.42, -0.50], [0.26, -0.42, 0.87], [0.16, -0.40, 0.90], [-0.35, -0.85, -0.38], 0.30],
  [0.83, [0.76, 0.34, -0.56], [0.10, 0.42, 0.90], [0.04, 0.44, 0.90], [-0.05, -0.90, 0.43], 0.26],
  [0.92, [0.46, 0.86, -0.16], [-0.06, 0.82, 0.56], [-0.02, 0.76, 0.65], [0.00, -0.65, 0.76], 0.14],
];
const n3 = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, frac = x => x - Math.floor(x);
// en qué vuelta de brazos va cada uno (i = −1: ÉL; 0–4: los rivales): lo usan los cuerpos y las gotas
export const faseNado = (S, i, t) => (i < 0 ? 0.30 + (t - S.TB.asoma) / 1.10 : [0.1, 0.45, 0.7, 0.25, 0.9][i] + (t - S.cae(i)) / [1.06, 0.98, 1.02, 1.10, 1.0][i]);
export function brazada(f) {
  f = frac(f); const n = K.length; let i = n - 1; while (i > 0 && K[i][0] > f) i--; const a = K[i], b = K[(i + 1) % n], z = K[(i + n - 1) % n], c = K[(i + 2) % n], h = frac(b[0] - a[0]) || 1, u = frac(f - a[0]) / h, h0 = frac(a[0] - z[0]) || 1, h2 = frac(c[0] - b[0]) || 1, u2 = u * u, u3 = u2 * u;
  const e = (p, q, r, s) => { const m0 = ((q - p) / h0 + (r - q) / h) / 2, m1 = ((r - q) / h + (s - r) / h2) / 2; return q * (2 * u3 - 3 * u2 + 1) + h * m0 * (u3 - 2 * u2 + u) + r * (3 * u2 - 2 * u3) + h * m1 * (u3 - u2); };
  const v = j => n3([0, 1, 2].map(q => e(z[j][q], a[j][q], b[j][q], c[j][q]))); return { ua: v(1), la: v(2), dir: v(3), pal: v(4), puno: cl(e(z[5], a[5], b[5], c[5])) };
}
export function makeNado(THREE, C, H, P) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), pecho = PP => PP._qCuerpo('spine01');
  // el brazo sigue al pecho (gira: true) o al cuerpo entero
  // seco: en tierra, de pie: el círculo de la brazada se echa hacia delante (como quien ensaya inclinado) y el codo se abre: se ve entera de frente y la mano no sube por encima del casco
  const brazo = (f, { gira = true, k = 1, seco = 0 } = {}) => { const b = brazada(f); if (seco) { const c = Math.cos(seco), n = Math.sin(seco), al = sm(-0.1, 0.9, b.ua[1]); for (const v of ['ua', 'la', 'dir', 'pal']) { const [x, y, z] = b[v]; b[v] = [x + (v === 'ua' ? 0.34 * al : v === 'la' ? 0.02 : 0), y * c - z * n, y * n + z * c]; } } const sube = sm(0.15, 0.95, b.ua[1]); return (PP, s) => H.dirs({ ua: b.ua, la: b.la, dir: b.dir, pal: b.pal, puno: b.puno * k, hombro: [0, -0.10 * b.ua[2], 0.34 * sube], gira: gira ? pecho : null })(PP, s); };
  const patada = (f, amp = 1) => { const L = (g, h) => { const s = Math.sin(TAU * (f + h)), s2 = Math.sin(TAU * (f + h) - 1.0); return { ul: [0.07, -1, 0.05 + 0.19 * amp * s], ll: [0.03, -1, -0.10 + 0.19 * amp * s - 0.26 * amp * Math.max(0, -s2)], pie: [0.10, -0.93, 0.30 + 0.12 * s2] }; }; return { L: L(1, 0), R: L(-1, 0.5) }; };
  // el cuerpo tumbado en el agua, nadando hacia «rumbo» (rad, como el yaw: 0 = +Z, π = −Z). f: vueltas de brazos (el derecho está estirado con f entero)
  const base = (rumbo, cabeceo = 0, rueda = 0) => { const y = V(Math.sin(rumbo) * Math.cos(cabeceo), Math.sin(cabeceo), Math.cos(rumbo) * Math.cos(cabeceo)), ab = V(0, -1, 0), z = ab.addScaledVector(y, -ab.dot(y)).normalize(), x = V(0, 0, 0).crossVectors(y, z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rueda)); };
  const crol = ({ x, z, rumbo, f, y = -0.085, amp = 1, respira = 1, cabeceo = 0.06, patadas = 3, lado = 1, brazos = true }) => { const r = 0.58 * amp * Math.cos(TAU * f), res = respira * sm(0.35, 0.95, Math.cos(TAU * (f - 0.06)) * lado);
    return { p: V(x, y + 0.012 * Math.sin(2 * TAU * f), z), Q: base(rumbo, cabeceo, r), pel: [0.02, -0.30 * r, 0], tro: [-0.10, 0.10 * r, 0.05 * Math.sin(TAU * f)], cab: [mx(-0.34, -0.22, res), -r * 0.8 + 1.05 * res * lado, 0.10 * res * lado], pier: patada(f * patadas, amp), L: brazos ? [[1, brazo(f + 0.5)]] : [], R: brazos ? [[1, brazo(f)]] : [], res }; };
  return { brazo, patada, base, crol };
}
