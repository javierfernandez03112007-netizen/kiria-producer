// La BARRA HALLIGAN (≈ 78 cm, acero forjado) y el HACHA de cabeza plana (las «irons» del bombero). three.js r170.
// Halligan, marco local: la barra a lo largo de +Z (centro en 0); en +Z la cabeza con el PICO (cónico, hacia +Y) y la PARTE
// PLANA (azuela, hacia −Y), las dos a 90° de la barra; en −Z la GARRA: dos dientes biselados, algo curvados hacia −Y.
// Hacha, marco local: el mango a lo largo de +Y (de 0 a 0,9 m); en lo alto la cabeza: el filo hacia +X y la cara plana (para
// golpear) hacia −X.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// perfil (en el plano X-Y del Shape) extruido «ancho» a lo largo de Z y centrado
function extru(pts, ancho, bisel = 0.0015) {
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: ancho - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(ancho - 2 * bisel) / 2); g.computeVertexNormals(); return g;
}

export function makeHalligan(o = {}) {
  const G = new THREE.Group(); G.name = 'halligan';
  const barra = new THREE.MeshStandardMaterial({ color: o.color ?? 0x55585d, metalness: 0.85, roughness: 0.42 });
  const punta = new THREE.MeshStandardMaterial({ color: 0xb4b7bb, metalness: 0.95, roughness: 0.28 });
  const add = (geo, m) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; G.add(k); return k; };
  // la barra: hexagonal, con dos anillos de agarre moleteados (más oscuros)
  add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.57, 6).rotateX(Math.PI / 2).translate(0, 0, 0.025), barra);
  const grip = new THREE.MeshStandardMaterial({ color: 0x2c2e31, metalness: 0.6, roughness: 0.7 });
  for (const z of [-0.12, 0.17]) add(new THREE.CylinderGeometry(0.0172, 0.0172, 0.1, 6).rotateX(Math.PI / 2).translate(0, 0, z), grip);
  // la cabeza: el bloque, el PICO (+Y) y la PARTE PLANA (−Y, cuña que se afila, un poco curvada)
  add(new THREE.BoxGeometry(0.036, 0.056, 0.052).translate(0, 0, 0.332), barra);
  add(new THREE.CylinderGeometry(0.0225, 0.022, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0, 0.3), barra);   // cuello
  add(new THREE.ConeGeometry(0.0175, 0.118, 14).translate(0, 0.028 + 0.059, 0.332), punta);
  {
    // perfil en (Z, Y): de la raíz (y = −0,026) a la punta (y = −0,15), adelgaza de 3 cm a 4 mm
    const g = extru([[-0.016, -0.02], [0.016, -0.02], [0.02, -0.08], [0.017, -0.148], [0.008, -0.152], [-0.004, -0.146], [-0.012, -0.08]], 0.046);
    g.rotateY(-Math.PI / 2); g.translate(0, 0, 0.332); add(g, punta);
  }
  // la GARRA: la raíz y dos dientes biselados (curvados hacia −Y), con la ranura entre ellos
  add(new THREE.BoxGeometry(0.052, 0.03, 0.05).translate(0, -0.002, -0.27), barra);
  for (const sx of [-1, 1]) {
    const g = extru([[0, 0.014], [-0.05, 0.01], [-0.1, 0.0], [-0.14, -0.016], [-0.152, -0.03], [-0.142, -0.032], [-0.1, -0.014], [-0.05, -0.012], [0, -0.014]], 0.019);
    g.rotateY(-Math.PI / 2);                     // perfil X → Z (la punta, x < 0, queda hacia −Z); el ancho, a lo largo de X
    g.translate(sx * 0.0145, 0, -0.29); add(g, punta);
  }
  G.userData = { pico: V(0, 0.146, 0.332), plana: V(0, -0.152, 0.338), garra: V(0, -0.03, -0.44), cabeza: V(0, 0, 0.332), largo: 0.78 };
  return G;
}

export function makeHacha() {
  const G = new THREE.Group(); G.name = 'hacha';
  const mango = new THREE.MeshStandardMaterial({ color: 0xd8b02a, roughness: 0.45, metalness: 0.05 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.85 });
  const acero = new THREE.MeshStandardMaterial({ color: 0x8e1d17, roughness: 0.45, metalness: 0.4 });
  const filo = new THREE.MeshStandardMaterial({ color: 0xbfc2c6, roughness: 0.25, metalness: 0.95 });
  const add = (geo, m) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; G.add(k); return k; };
  const m = add(new THREE.CylinderGeometry(0.017, 0.019, 0.86, 16).translate(0, 0.43, 0), mango); m.scale.set(1, 1, 0.62);
  const gr = add(new THREE.CylinderGeometry(0.02, 0.021, 0.24, 16).translate(0, 0.14, 0), goma); gr.scale.set(1, 1, 0.66);
  add(new THREE.SphereGeometry(0.022, 16, 10).scale(1, 0.6, 0.7), goma);
  // la cabeza: el ojo, la cara plana atrás (−X) y la hoja que se abre y se afila (+X)
  add(new THREE.BoxGeometry(0.075, 0.075, 0.05).translate(-0.012, 0.86, 0), acero);
  add(new THREE.BoxGeometry(0.035, 0.07, 0.052).translate(-0.065, 0.86, 0), acero);
  {
    const g = extru([[0.02, -0.035], [0.13, -0.06], [0.175, -0.072], [0.18, 0.074], [0.13, 0.062], [0.02, 0.035]], 0.046);
    // adelgaza hacia el filo: aplasta Z según X
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = Math.max(0.1, 1 - (x - 0.02) / 0.17); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); g.translate(0, 0.86, 0); add(g, acero);
  }
  add(new THREE.BoxGeometry(0.012, 0.142, 0.006).translate(0.176, 0.86, 0), filo);
  G.userData = { mano: V(0, 0.16, 0), cabeza: V(0, 0.86, 0) };
  return G;
}
