// (prototipo) baseline del kit para medir coste
import { makeCuerpo, on } from './cuerpo.js';
export async function makeVecinos(THREE, R, { scene, S, SIT }) {
  const G = new THREE.Group(), C = makeCuerpo(THREE, R), { V, pie, cuelga } = C, F = SIT.FACHADA; scene.add(G);
  const L = [...SIT.SITIOS.curiosos.map(q => [q[0], 0, q[1]]), ...SIT.SITIOS.vecinos.map(q => [q[0], F.bajo + (q[2] - 1) * F.alto, q[1]])];
  const P = L.map((q, i) => { const p = R.curioso({ seed: 3 + i * 5 }); if (p.movil) p.movil.visible = false; G.add(p.G); return p; });
  return { G, set(t) { P.forEach((p, i) => { const q = L[i], b = { x: q[0], z: q[2], yaw: 1.7 }, k = C.alt(p); C.pon(p, { x: b.x, z: b.z, yaw: b.yaw, suelo: q[1], y: 0.99 * k, pel: [0, 0, 0], tro: [0.03, 0, 0], pies: { L: pie(b, 0.12, 0.05, 0.1), R: pie(b, -0.12, -0.03, -0.1) }, rods: [], mira: [[-9, V(1.7, 8, 0)]], L: [[1, cuelga(0.05, 0.12, 0.3)]], R: [[1, cuelga(0.05, 0.12, 0.3)]] }, t); }); }, donde: () => L.map((q, i) => ['v' + i, q[0], q[2], q[1]]) };
}
