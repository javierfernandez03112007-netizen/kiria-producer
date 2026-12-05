// «La turbina»: LA PALA POR DENTRO (planos 'hueca', 'aire', 'capa'). VERSIÓN 0: visor del álabe para probar alabe.js.
import * as THREE from 'three';
import { alabeGeo, ALABE, materialesAlabe } from './alabe.js';
import { cl, sm, eo, eio, lerp, camara, orbita } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let G = null, A = null, MAT = null;
const LUZ = {};

export async function build(S) {
  G = new THREE.Group(); S.scene.add(G);
  MAT = materialesAlabe();
  const det = (window.LAB && window.LAB.det) || 'alto';
  A = new THREE.Mesh(alabeGeo(det), (window.LAB && window.LAB.desnudo) ? MAT.desnudo : MAT.revestido);
  A.castShadow = true; A.receiveShadow = true; G.add(A);
  const key = new THREE.SpotLight(0xfff3e6, 6, 0, 0.35, 0.9, 2); key.position.set(-0.4, 0.6, 0.5); key.target.position.set(0, 0.07, 0);
  const rim = new THREE.SpotLight(0xdde6ff, 4, 0, 0.40, 0.9, 2); rim.position.set(0.5, 0.3, -0.5); rim.target.position.set(0, 0.07, 0);
  G.add(key, key.target, rim, rim.target); Object.assign(LUZ, { key, rim });
  return { G };
}

export function plano(S, nombre, tl, o = {}) {
  const L = window.LAB || {};
  A.rotation.set(0, (L.giro ?? 0.6) + 0.35 * tl, 0);
  A.position.set(0, -0.05, 0);
  MAT.calor(L.calor ?? 0);
  const c = V(0, L.cy ?? 0.0, 0);
  camara(S, orbita(c, L.dist ?? 0.26, L.az ?? 0.0, L.el ?? 0.12), c, 30);
  return { entorno: 'softbox', entornoOpc: { int: 0.8, rot: Math.PI }, rotulos: [] };
}
