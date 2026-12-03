// «Cámara del móvil»: LA GENTE (personas MakeHuman del kit de realismo). La que hace la foto (de espaldas a cámara: nunca se le ve la cara de
// cerca), sujetando el móvil en vertical delante de la cara con las dos manos, y gente que pasa por delante (la que sale «movida» en la foto larga).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { CALLE } from './calle.js';
import { makeMovil } from './movil.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FOTOGRAFA = { pos: V(0, CALLE.ACERA, 4.6), ry: -Math.PI / 2 - 0.06, manos: V(0, 1.47, 0.36) };   // mira hacia −x (el sol)
// gente que pasa: [semilla, x0, z0, x1, z1, t0, velocidad m/s]
const PASAN = [[21, -7.5, -2.6, -7.5, 9, 0.0, 1.35], [22, -15, 5.2, -15, -6, 2.0, 1.2], [23, -24, -5.0, -6, -5.0, 0.0, 1.3], [24, -30, 5.3, -12, 5.3, 4.0, 1.25]];

export async function buildGente(S) {
  const f = R.curioso({ seed: 7, cuerpo: 'mujer' }); f.G.position.copy(FOTOGRAFA.pos); f.G.rotation.y = FOTOGRAFA.ry; S.scene.add(f.G); S.foto = f;
  S.pasan = PASAN.map(([seed, x0, z0, x1, z1, t0, v]) => { const p = R.curioso({ seed }); S.scene.add(p.G); return { p, x0, z0, x1, z1, t0, v }; });
  // el móvil (movil.js): en sus manos, en vertical, con la pantalla hacia ella
  S.movil = makeMovil(S.renderer); S.scene.add(S.movil.G); S.movilG = S.movil.G;
}

// posa a todos en el segundo t. El móvil va donde están las manos (espacio de la fotógrafa).
export function genteAt(S, t, L) {
  const f = S.foto; f.posar('sujetar', { manos: FOTOGRAFA.manos, ancho: 0.085, cabeza: [0, -0.15] });
  // (las manos agarran la parte de abajo del móvil, por detrás)
  const M = S.movilG; if (M) { M.position.copy(f.G.localToWorld(FOTOGRAFA.manos.clone().add(V(0, 0.062, -0.028)))); M.rotation.set(0, FOTOGRAFA.ry + Math.PI, 0); M.rotateX(-0.1); }
  for (const q of S.pasan) {
    const D = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), s = ((t - q.t0) * q.v) % (D + 4), k = Math.max(0, Math.min(1, s / D));
    q.p.G.position.set(q.x0 + (q.x1 - q.x0) * k, CALLE.ACERA * (Math.abs(q.z0) > 3.6 ? 1 : 0), q.z0 + (q.z1 - q.z0) * k);
    q.p.G.rotation.y = Math.atan2(q.x1 - q.x0, q.z1 - q.z0);
    q.p.posar('andando', { fase: (s / 1.3) % 1 }); q.p.G.visible = s <= D;
  }
}

// el pulgar derecho hacia el botón de disparo: press 0 = encima (a 1,4 cm), 1 = apretando
export function pulgar(S, press) {
  const f = S.foto, M = S.movilG; if (!M) return;
  const boton = M.localToWorld(V(0, -0.0564, 0.0046 + 0.026 * (1 - press)));
  const base = f.mundo('finger1-1.R'), d = boton.sub(base);
  const q = f.G.getWorldQuaternion(new THREE.Quaternion()).invert(); d.applyQuaternion(q);
  f.apuntar(['finger1-1.R', 'finger1-2.R', 'finger1-3.R'], d.normalize());
}

