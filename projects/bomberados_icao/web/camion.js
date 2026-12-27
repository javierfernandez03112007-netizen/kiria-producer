// LA AUTOBOMBA del mirador: la de «pavo real» (camion_base.js), algo más corta, con el morro hacia fuera (+X) y la TRASERA hacia los bomberos: de ahí sale la manguera de gente.js.
//   const C = await makeCamion(THREE, R, { S, SIT, M })  → { G, set(t), boca: [x, y, z] }      boca: la cara del racor de la trasera, mirando a −X (mundo)
import { makeCamion as base } from './camion_base.js';
import { materiales, racorBcn, Lote } from './camion_kit.js';
export const ESC = 0.92, LARGO = 4.26;
export async function makeCamion(THREE, R, { S, SIT }) {
  const MT = materiales(), C = await base(R, MT, 1), G = new THREE.Group(), K = SIT.CAMION, x0 = K.x - 3.75, x = x0 + LARGO * ESC, H = Math.PI / 2; G.name = 'camion'; G.add(C.G);
  // la boca de la trasera: codo rojo con su volante y racor de 45
  const P = new THREE.Group(), L = new Lote(), rojo = new THREE.MeshStandardMaterial({ color: 0xa81810, roughness: 0.45 }), inox = new THREE.MeshStandardMaterial({ color: 0xb8bcbe, metalness: 0.8, roughness: 0.35 }), mk = (g, m, a, b, c) => { const o = new THREE.Mesh(g, m); o.position.set(a, b, c); o.castShadow = o.receiveShadow = true; P.add(o); return o; };
  mk(new THREE.CylinderGeometry(0.055, 0.055, 0.20, 22).rotateZ(H), rojo, 0.02, 0, 0); mk(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 26).rotateZ(H), inox, 0.12, 0, 0); mk(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 10), inox, 0.02, 0.10, 0); mk(new THREE.TorusGeometry(0.062, 0.011, 8, 24).rotateX(H), rojo, 0.02, 0.165, 0);
  racorBcn(L, MT.alu, MT.goma, new THREE.Matrix4().makeRotationY(-H).setPosition(-0.085, 0, 0), { giro: 0.4 }); L.monta(P); P.position.set(-4.20 - 0.10, 0.92, 0.30); C.G.add(P);
  C.G.scale.setScalar(ESC); G.position.set(x, SIT.hT(x, K.z) + 0.02, K.z); G.updateMatrixWorld(true);
  const boca = new THREE.Vector3(-0.115, 0, 0).applyMatrix4(P.matrixWorld).toArray();
  return { G, boca, set(t) { C.set(t, S); } };
}
