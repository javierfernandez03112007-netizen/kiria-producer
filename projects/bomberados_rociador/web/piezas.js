// PIEZAS de «¿A cuántos grados salta?» (Bomberados, ficha de Adrián VIERNES 18): el ROCIADOR colgante de ampolla y la TOMA DE
// LA COLUMNA SECA en la fachada. three.js r170. Unidades: METROS. Sin logos.
//
//  makeRociador(o): rociador colgante de ampolla de vidrio. Origen en la base del cuerpo hexagonal (y = 0); arriba el niple
//    roscado (hasta y = 0,03); abajo la tapa del orificio, la AMPOLLA (amarilla), el tornillo, el yugo donde se juntan los dos
//    brazos y el deflector dentado (y ≈ −0,04). Devuelve { G, ampolla, burbuja, tapa, vidrio, Y }.
//  makeToma(R, o): toma de alimentación de la columna seca en un nicho de fachada (fachada = plano z = 0, mirando a +Z;
//    centro del nicho en el origen; nicho de 0,62 × 0,48 × 0,24 m): colector, dos salidas con su llave de bola y su racor
//    (makeRacor a escala de 70 mm), una con tapa y la otra libre para la manguera; purga abajo; la puerta abierta contra la
//    fachada y la placa «COLUMNA SECA · USO EXCLUSIVO BOMBEROS» encima. Devuelve { G, salida: [{ cara, dir }] (marco de G) }.
import * as THREE from 'three';
import { makeRacor } from './racor_obj.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
export const ESC70 = 1.55;                         // el racor de 45 mm de racor_obj.js, a escala de 70 mm
export const LARGO70 = 0.110 * ESC70;              // de la cara a la punta de la espiga

// ------------------------------------------------------------------ rociador
export function makeRociador(o = {}) {
  const G = new THREE.Group(); G.name = 'rociador';
  const laton = o.laton || new THREE.MeshStandardMaterial({ color: 0xc9a04c, metalness: 1, roughness: 0.3 });
  const add = (geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = !!o.sombras; G.add(k); return k; };
  const fino = o.detalle !== false;
  add(new THREE.CylinderGeometry(0.0105, 0.0105, 0.018, fino ? 28 : 10), laton, 0, 0.021, 0);                    // niple
  if (fino) for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0106, 0.0007, 6, 28).rotateX(Math.PI / 2), laton); r.position.y = 0.0145 + i * 0.0026; G.add(r); }
  add(new THREE.CylinderGeometry(0.0145, 0.0145, 0.012, 6), laton, 0, 0.006, 0);                                // cuerpo hexagonal
  const tapa = add(new THREE.CylinderGeometry(0.0056, 0.0052, 0.0032, fino ? 24 : 8), new THREE.MeshStandardMaterial({ color: 0xd9dcdf, metalness: 1, roughness: 0.25 }), 0, -0.0016, 0);
  for (const s of [-1, 1]) {                                                                                        // los dos brazos
    const c = new THREE.QuadraticBezierCurve3(V(s * 0.0118, 0.0005, 0), V(s * 0.0142, -0.019, 0), V(s * 0.0036, -0.0315, 0));
    add(new THREE.TubeGeometry(c, fino ? 20 : 6, 0.0021, fino ? 10 : 5, false), laton);
  }
  add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.0075, fino ? 20 : 8), laton, 0, -0.0325, 0);                    // yugo
  add(new THREE.CylinderGeometry(0.0021, 0.0021, 0.0078, fino ? 14 : 6), laton, 0, -0.0274, 0);                    // tornillo
  const sh = new THREE.Shape(), NT = 18, R0 = 0.0125, R1 = 0.0098;                                                 // deflector dentado
  for (let i = 0; i < NT; i++) {
    const a0 = i / NT * Math.PI * 2, a1 = (i + 0.55) / NT * Math.PI * 2, a2 = (i + 1) / NT * Math.PI * 2, p = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
    if (i === 0) sh.moveTo(...p(R0, a0)); else sh.lineTo(...p(R0, a0));
    sh.lineTo(...p(R0, a1)); sh.lineTo(...p(R1, a1 + 0.02)); sh.lineTo(...p(R1, a2 - 0.02));
  }
  sh.closePath();
  add(new THREE.ExtrudeGeometry(sh, { depth: 0.0011, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2), laton, 0, -0.0395, 0);
  // la AMPOLLA: vidrio con el líquido amarillo y una burbuja de aire (la burbuja encoge al calentarse)
  const vidrio = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xffdc24, emissive: o.color ?? 0xffcc00, emissiveIntensity: o.brillo ?? 0.4, roughness: 0.04, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.93 });
  const ampolla = new THREE.Group(); ampolla.position.y = -0.0133; G.add(ampolla);
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.0026, 0.0152, fino ? 8 : 3, fino ? 20 : 8), vidrio); ampolla.add(cap);
  const burbuja = new THREE.Mesh(new THREE.SphereGeometry(0.0011, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.1 }));
  burbuja.position.set(0.0006, 0.0062, 0.0009); ampolla.add(burbuja);
  return { G, ampolla, burbuja, tapa, vidrio, laton, Y: { orificio: -0.0032, ampolla: -0.0133, deflector: -0.039 } };
}

// ------------------------------------------------------------------ toma de la columna seca
function texPlaca() {
  const c = document.createElement('canvas'); c.width = 620; c.height = 240; const x = c.getContext('2d');
  x.fillStyle = '#f4f3ef'; x.fillRect(0, 0, 620, 240);
  x.strokeStyle = '#c4161c'; x.lineWidth = 14; x.strokeRect(10, 10, 600, 220);
  x.fillStyle = '#c4161c'; x.textAlign = 'center';
  const cabe = (s, peso, px, y) => { do { x.font = `${peso} ${px}px Inter`; } while (x.measureText(s).width > 556 && --px > 20); x.fillText(s, 310, y); };
  cabe('COLUMNA SECA', 900, 92, 122); cabe('USO EXCLUSIVO BOMBEROS', 700, 44, 194);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion();
// orienta un racor (de racor_obj.js: la cara mira a +Z local): la cara en p mirando hacia d, girado «giro» sobre su eje
export function orientaRacor(Rc, p, d, giro = 0) {
  const z = d.clone().normalize(), x = new THREE.Vector3().crossVectors(UP, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  _m4.makeBasis(x, y, z); Rc.quaternion.setFromRotationMatrix(_m4).multiply(_q.setFromAxisAngle(V(0, 0, 1), giro));
  Rc.position.copy(p);
}
export const TOMA_W = 0.62, TOMA_H = 0.48, TOMA_D = 0.24, TOMA_F = 0.035;
export function makeToma(R, o = {}) {
  const G = new THREE.Group(); G.name = 'toma_columna_seca';
  const add = (geo, m, x = 0, y = 0, z = 0, padre = G) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; padre.add(k); return k; };
  const inox = new THREE.MeshStandardMaterial({ color: 0xb9bdc1, metalness: 0.85, roughness: 0.3 });
  const nicho = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide });
  const galv = new THREE.MeshStandardMaterial({ color: 0x9ea4a9, metalness: 0.75, roughness: 0.42 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xb01a10, metalness: 0.2, roughness: 0.4 });
  const W = TOMA_W, H = TOMA_H, D = TOMA_D, fw = TOMA_F;
  // el nicho: fondo, techo, suelo y lados
  add(new THREE.PlaneGeometry(W, H), nicho, 0, 0, -D);
  for (const s of [-1, 1]) { add(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), nicho, 0, s * H / 2, -D / 2); add(new THREE.PlaneGeometry(D, H).rotateY(Math.PI / 2), nicho, s * W / 2, 0, -D / 2); }
  // el marco de acero inoxidable
  add(new THREE.BoxGeometry(W + 2 * fw, fw, 0.014), inox, 0, H / 2 + fw / 2, 0.004); add(new THREE.BoxGeometry(W + 2 * fw, fw, 0.014), inox, 0, -H / 2 - fw / 2, 0.004);
  add(new THREE.BoxGeometry(fw, H, 0.014), inox, -W / 2 - fw / 2, 0, 0.004); add(new THREE.BoxGeometry(fw, H, 0.014), inox, W / 2 + fw / 2, 0, 0.004);
  // la entrada por detrás y el colector
  const zc = -0.15, yc = 0.04;
  add(new THREE.CylinderGeometry(0.046, 0.046, 0.2, 28).rotateX(Math.PI / 2), galv, 0, yc, -0.3);
  add(new THREE.CylinderGeometry(0.041, 0.041, 0.33, 28).rotateZ(Math.PI / 2), galv, 0, yc, zc);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.041, 20, 12), galv, s * 0.165, yc, zc);
  // la purga (abajo, en el centro) con su palomilla
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 16), galv, 0, yc - 0.08, zc);
  add(new THREE.BoxGeometry(0.05, 0.008, 0.012), rojo, 0, yc - 0.135, zc + 0.012);
  // las dos salidas: hacia fuera y algo hacia abajo; llave de bola, racor; la de la izquierda con su tapa
  const dir = V(0, -0.42, 1).normalize(), salida = [];
  for (const s of [-1, 1]) {
    const a = V(s * 0.11, yc, zc), q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    const tubo = add(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 24), galv); tubo.position.copy(a.clone().addScaledVector(dir, 0.03)); tubo.quaternion.copy(q);
    const bola = add(new THREE.CylinderGeometry(0.043, 0.043, 0.06, 28), rojo); bola.position.copy(a.clone().addScaledVector(dir, 0.08)); bola.quaternion.copy(q);
    const tuerca = add(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 6), galv); tuerca.position.copy(a.clone().addScaledVector(dir, 0.118)); tuerca.quaternion.copy(q);
    // la palanca de la llave: a lo largo del tubo (abierta) en la de la manguera; de través (cerrada) en la de la tapa
    const pal = new THREE.Group(); pal.position.copy(bola.position).addScaledVector(V(0, 0.92, 0.387), 0.047); pal.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(UP, V(0, 0.922, 0.387))); G.add(pal);
    add(new THREE.CylinderGeometry(0.007, 0.007, 0.016, 10), galv, 0, 0.006, 0, pal);
    const brazo = add(new THREE.BoxGeometry(0.016, 0.007, 0.12), rojo, 0, 0.015, 0, pal);
    if (s < 0) { brazo.rotation.y = Math.PI / 2; brazo.position.set(-0.05, 0.015, 0); } else brazo.position.set(0, 0.015, 0.05);
    const cara = a.clone().addScaledVector(dir, 0.128 + LARGO70);
    const rc = makeRacor({ escala: ESC70 }); orientaRacor(rc, cara, dir, 0); G.add(rc);
    salida.push({ cara, dir: dir.clone() });
    if (s < 0) {
      const tp = makeRacor({ escala: ESC70, alu: rc.userData.alu }); orientaRacor(tp, cara, dir.clone().negate(), Math.PI / 3); G.add(tp);
      const fondo = add(new THREE.CylinderGeometry(0.036 * ESC70, 0.036 * ESC70, 0.014, 32), rc.userData.alu || inox); fondo.position.copy(cara.clone().addScaledVector(dir, LARGO70 * 0.72)); fondo.quaternion.copy(q);
      const cad = new THREE.MeshStandardMaterial({ color: 0x8c9196, metalness: 0.9, roughness: 0.35 });
      for (let i = 0; i < 8; i++) { const k = add(new THREE.TorusGeometry(0.006, 0.0014, 6, 12), cad); k.position.set(-0.19 + i * 0.004, yc - 0.03 - i * 0.012, -0.02 + i * 0.012); k.rotation.set(i % 2 ? Math.PI / 2 : 0, 0.4, 0); }
    }
  }
  // la puerta, abierta contra la fachada (bisagra a la izquierda), y la placa de encima
  const piv = new THREE.Group(); piv.position.set(-W / 2 - fw, 0, 0.014); piv.rotation.y = -Math.PI + 0.05; G.add(piv);
  add(new THREE.BoxGeometry(W + 2 * fw, H + 2 * fw, 0.016), new THREE.MeshStandardMaterial({ color: 0xe9e8e3, metalness: 0.35, roughness: 0.45 }), (W + 2 * fw) / 2 + 0.002, 0, -0.012, piv);
  const placa = add(new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshStandardMaterial({ map: texPlaca(), roughness: 0.5 }), 0, H / 2 + fw + 0.17, 0.006);
  placa.castShadow = false;
  G.userData.alu = null;
  return { G, salida, dir };
}

// el racor de la manguera, de cara a una salida (acoplado: giro = π/3)
export function racorManguera(alu) { return makeRacor({ escala: ESC70, alu }); }
