// EL CAMIÓN EN LA ESCENA: el de camion.js con los materiales del camión y la sombra de la ciudad. Lo demás (la dotación) se cuelga de su caja, que es la que se tumba y cabecea.
//   const C = await makeCamionPuesto(THREE, R, ctx) → lo que da makeCamion, con set(t) ya enlazado a S
import { materiales } from './camion_kit.js';
import { makeCamion } from './camion.js';
export async function makeCamionPuesto(THREE, R, { S }) {
  const C = await makeCamion(R, materiales()), pon = C.set; C.G.name = 'camion'; C.G.traverse(o => { if (o.isMesh && !o.userData.sinSombra) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } });
  return { ...C, set: t => pon(t, S) };
}
