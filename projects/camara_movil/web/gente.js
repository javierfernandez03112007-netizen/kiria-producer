// «Cámara del móvil»: EL MÓVIL EN SU SITIO (como en una foto de producto) y la poca gente que hay.
// Javi (3-12): nada de personas de cerca (las del kit, de cerca, dan miedo), menos cosas en el entorno y el protagonista el móvil y su cámara.
// El móvil va en vertical en un trípode pequeño sobre una mesa de terraza, en la acera, apuntando calle abajo hacia el sol (−x).
// Solo pasa una persona, lejos (es la que sale movida en la foto larga).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CALLE } from './calle.js';
import { makeMovil } from './movil.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const MESA = { pos: V(0.2, CALLE.ACERA, 4.7), alto: 0.75, r: 0.3 };
export const MOVIL_POS = V(0.2, CALLE.ACERA + 0.75 + 0.205, 4.7);    // centro del móvil (en el trípode)
// gente que pasa (lejos): [semilla, x0, z0, x1, z1, t0, velocidad m/s]
const PASAN = [[21, -15.5, -2.6, -15.5, 9, 0.0, 1.35]];

function mesa(scene) {
  const G = new THREE.Group(); G.position.copy(MESA.pos); scene.add(G);
  const marmol = new THREE.MeshPhysicalMaterial({ color: 0x2f3032, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.2 });   // tablero compacto gris oscuro (no deslumbra: el blanco al sol se comía la mirada)
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.45, metalness: 0.85 });
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(MESA.r, MESA.r, 0.025, 64), marmol); tapa.position.y = MESA.alto - 0.0125; G.add(tapa);
  const canto = new THREE.Mesh(new THREE.TorusGeometry(MESA.r, 0.006, 8, 96).rotateX(Math.PI / 2), hierro); canto.position.y = MESA.alto - 0.02; G.add(canto);
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, MESA.alto - 0.05, 24), hierro); pie.position.y = (MESA.alto - 0.05) / 2 + 0.02; G.add(pie);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.025, 48), hierro); base.position.y = 0.0125; G.add(base);
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}
// trípode de mesa con pinza para el móvil (aluminio anodizado negro, gomas en las patas y en la pinza)
function tripode(scene) {
  const G = new THREE.Group(); scene.add(G);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x18191b, roughness: 0.38, metalness: 0.7, clearcoat: 0.2 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9 });
  const y0 = MESA.pos.y + MESA.alto, top = MOVIL_POS.y - 0.0735 - 0.012;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5, foot = V(MESA.pos.x + Math.cos(a) * 0.075, y0, MESA.pos.z + Math.sin(a) * 0.075), head = V(MESA.pos.x, top - 0.045, MESA.pos.z);
    const L = foot.distanceTo(head), leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, L, 16), alu);
    leg.position.copy(foot).lerp(head, 0.5); leg.quaternion.setFromUnitVectors(V(0, 1, 0), head.clone().sub(foot).normalize()); G.add(leg);
    const pata = new THREE.Mesh(new THREE.SphereGeometry(0.007, 16, 10), goma); pata.position.copy(foot).add(V(0, 0.004, 0)); G.add(pata);
  }
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.028, 20), alu); cuello.position.set(MESA.pos.x, top - 0.03, MESA.pos.z); G.add(cuello);
  const rotula = new THREE.Mesh(new THREE.SphereGeometry(0.011, 24, 16), alu); rotula.position.set(MESA.pos.x, top - 0.012, MESA.pos.z); G.add(rotula);
  // pinza: barra por detrás del móvil y dos garras con goma que agarran los cantos
  // (la pinza agarra los cantos del móvil a media altura; la rótula queda debajo)
  const pinza = new THREE.Group(); pinza.position.set(MESA.pos.x, MOVIL_POS.y - 0.028, MESA.pos.z); G.add(pinza);
  const varilla = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, MOVIL_POS.y - 0.028 - top + 0.012, 12), alu); varilla.position.set(MESA.pos.x - 0.012, (MOVIL_POS.y - 0.028 + top) / 2 - 0.006, MESA.pos.z); G.add(varilla);
  const barra = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.016, 0.092, 2, 0.003), alu); barra.position.set(-0.012, 0.012, 0); pinza.add(barra);
  for (const s of [-1, 1]) {
    const garra = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.018, 0.008, 2, 0.003), alu); garra.position.set(-0.004, 0.012, s * 0.0405); pinza.add(garra);
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.016, 0.014, 0.003, 2, 0.001), goma); pad.position.set(-0.003, 0.012, s * 0.0372); pinza.add(pad);
  }
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}

export async function buildGente(S) {
  mesa(S.scene); tripode(S.scene);
  S.pasan = PASAN.map(([seed, x0, z0, x1, z1, t0, v]) => { const p = R.curioso({ seed }); S.scene.add(p.G); return { p, x0, z0, x1, z1, t0, v }; });
  // el móvil (movil.js): en la pinza, en vertical, la pantalla hacia +x (hacia nosotros) y la cámara hacia −x (calle abajo, al sol)
  S.movil = makeMovil(S.renderer, window.TONO ? { tono: window.TONO[0], marco: window.TONO[1] } : {}); S.scene.add(S.movil.G); S.movilG = S.movil.G;
  S.movilG.position.copy(MOVIL_POS); S.movilG.rotation.set(0, Math.PI / 2, 0); S.movilG.rotateX(-0.04);
  S.foto = { G: new THREE.Group() };   // (ya no hay fotógrafa: queda el hueco para el código que la ocultaba)
}

// posa a la gente en el segundo t (el móvil está quieto en el trípode)
export function genteAt(S, t, L) {
  for (const q of S.pasan) {
    const D = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), s = ((t - q.t0) * q.v) % (D + 4), k = Math.max(0, Math.min(1, s / D));
    q.p.G.position.set(q.x0 + (q.x1 - q.x0) * k, (Math.abs(q.z0 + (q.z1 - q.z0) * k) > 3.6 ? CALLE.ACERA : 0), q.z0 + (q.z1 - q.z0) * k);
    q.p.G.rotation.y = Math.atan2(q.x1 - q.x0, q.z1 - q.z0);
    q.p.posar('andando', { fase: (s / 1.3) % 1 }); q.p.G.visible = s <= D;
  }
}
export function pulgar() {}   // (sin mano: al pulsar se ve el botón de la pantalla)
