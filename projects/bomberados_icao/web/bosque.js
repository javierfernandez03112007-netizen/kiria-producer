// EL PINAR: los pinos de sitios.js (PINOS). Los que el dron ve de cerca, de verdad (pinos.js, 12.000 triángulos); el resto, los mismos cocidos (pinos_lejos.js, 110). No se nota el paso.
//   const B = await makeBosque(THREE, R, { SIT, aire, KEYS, S, T })  → { G, set(t, cam), n: { cerca, lejos } }
import { cargaPinos } from './pinos.js';
import { cargaPinosLejos } from './pinos_lejos.js';
import { toma } from './camara.js';
const TIPOS = ['a000', 'a120', 'a240', 'b000', 'b120', 'b240', 'c000', 'c120', 'c240'], CERCA = 27;
export async function makeBosque(THREE, R, { SIT, aire, KEYS, T }) {
  const G = new THREE.Group(); G.name = 'bosque';
  // a qué distancia pasa el dron de cada pino (solo mientras lo tiene delante)
  const C = []; for (let t = 0; t <= T.end; t += 0.1) { const c = toma(KEYS, t), d = [0, 1, 2].map(i => c.f[i] - c.p[i]), l = Math.hypot(...d); C.push([c.p, d.map(x => x / l)]); }
  const lejos = {}, cerca = {}, n = { cerca: 0, lejos: 0 }; for (const k of TIPOS) { lejos[k] = []; cerca[k] = []; }
  for (const p of SIT.PINOS) { let m = 1e9; for (const [c, d] of C) { const v = [p.x - c[0], p.y + 9 * p.s - c[1], p.z - c[2]], l = Math.hypot(...v); if (l < m && (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l > 0.72) m = l; } const e = { x: p.x, y: p.y, z: p.z, s: p.s, tono: p.tono, q: SIT.quemado(p) }, g = m < CERCA; (g ? cerca : lejos)[TIPOS[p.t]].push(e); n[g ? 'cerca' : 'lejos']++; }
  const U = { ...aire.U, uGan: { value: window.GAN || 5 }, uLod: { value: 0.12 }, uCor: { value: 0.5 } }, usa = o => Object.fromEntries(Object.entries(o).filter(([, L]) => L.length));
  const [PN, PL] = await Promise.all([cargaPinos(THREE, Object.keys(usa(cerca))), cargaPinosLejos(THREE)]);
  if (n.cerca) G.add(PN.bosque(usa(cerca), U, { glsl: aire.glsl })); if (n.lejos) G.add(PL.bosque(usa(lejos), U, { glsl: aire.glsl }));
  console.log(`> bosque: ${n.cerca} de cerca, ${n.lejos} de lejos`);
  return { G, n, set() {} };
}
