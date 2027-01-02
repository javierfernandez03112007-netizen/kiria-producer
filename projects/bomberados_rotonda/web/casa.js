// LA CASA QUE ARDE, lo que se mueve: las llamas de las dos ventanas, el humo, el hollín, el vapor cuando llega el agua, y el chorro del cañón del camión. Las paredes, en casa_muros.js (las funde la ciudad).
//   const K = await makeCasa(THREE, R, ctx) → { G, set(t, cam), ancla('casa' | 'fuego') }        TODO es función pura de t; el reloj del fuego es el del cuento: el final enlaza con el principio
import { makeFuegos } from './fuego.js';
import { CASA, VEN } from './sitios.js';
import { sm } from './estado.js';
export async function makeCasa(THREE, R, { scene, E, renderer, S }) {
  const F = await makeFuegos(THREE, R, { scene, renderer, E, ventana: { ...VEN[0], z: CASA.z1 }, ventana2: { ...VEN[1], z: CASA.z1 }, contenedor: { x: 0, y: -40, z: 90 }, viento: { x: 0.35, y: 0, z: 0 }, alero: 99, muro: true });
  F.contenedor.visible = false;
  const set = (t, cam) => { const c = S.cuento(t), k = S.fuego(t); F.set(t, cam, { kV: k, kC: 0, vapV: S.vapor(t), vapC: 0, quemado: 1, mojado: c < 0 ? 0 : sm(S.TB.da, S.TB.da + 0.9, c), reloj: c + 41 + ((typeof window !== 'undefined' && window.FASE) || 0) }); };
  return { G: F.G, F, set, ancla: n => (n === 'casa' ? [0, CASA.alto, CASA.z1] : n === 'fuego' ? [VEN[0].x, VEN[0].y, CASA.z1] : null) };
}
