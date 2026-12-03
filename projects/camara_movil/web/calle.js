// «Cámara del móvil»: LA CALLE al atardecer (kit de realismo de Bomberados: HDRI real con el sol recortado y convertido en luz con sombras,
// materiales PBR escaneados de Poly Haven, objetos de calle escaneados). La calle va a lo largo de x; la persona hace la foto desde la acera
// de +z mirando hacia −x, donde está el sol bajo (18°) al fondo de la calle. Unidades: metros. Basado en la escena de prueba del kit.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const CALLE = { HDRI: 'tears_of_steel_bridge', ROT: -2.612 - 0.16, ACERA: 0.14 };   // el sol un poco a la izquierda del eje de la calle

export async function buildCalle(renderer, scene) {
  const E = await R.entorno(renderer, scene, { hdri: CALLE.HDRI, rotacion: CALLE.ROT, sombraTam: 26, sombraRes: 4096, intensidad: 1 });
  E.sol.shadow.normalBias = 0.006; E.sol.shadow.bias = -0.0002;   // (más fino que el del kit: aquí hay cosas de milímetros, como el móvil y el trípode)
  E.seguir(V(-4, 0, 3.5));
  const plano = (w, d, mat, x, y, z, m = 1) => { const g = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  const caja = (w, h, d, mat, x, y, z, m = 1) => { const g = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
  // suelo: calzada, bordillos y aceras
  const asf = R.pbr('asfalto'), acera = R.pbr('acera'), bald = R.pbr('baldosa');
  plano(240, 7, asf, -60, 0, 0, 3.5);
  plano(240, 3, acera, -60, CALLE.ACERA, -5, 2.0); plano(240, 3.0, bald, -60, CALLE.ACERA, 5, 1.6);
  const bord = R.pbr('hormigon', { color: 0xcfcac2 });
  caja(240, 0.15, 0.25, bord, -60, 0.075, -3.55, 0.8); caja(240, 0.15, 0.25, bord, -60, 0.075, 3.55, 0.8);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  for (let x = -178; x < 60; x += 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), pint); m.position.set(x, 0.004, 0); m.receiveShadow = true; scene.add(m); }
  // fachadas: revoco y ladrillo PBR, ventanas de cristal que reflejan el cielo real, balcones, bajos con persiana o escaparate encendido
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 });
  const escaparate = new THREE.MeshPhysicalMaterial({ color: 0x0c0e11, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x4a3420, emissiveIntensity: 0.35 });   // cristal oscuro que refleja la calle, con la tienda encendida al fondo
  const marco = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.5, metalness: 0.6 });
  const pers = R.pbr('chapa', { sinColor: true, color: 0xb4b6b8, metal: 0.7, rough: 0.6 });
  const fach = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('ladrillo', {}), R.pbr('fachada2', { color: 0xe8d9cf }), R.pbr('fachada', { color: 0xd9c3a3 })];
  const balc = R.pbr('hormigon', { color: 0xd8d4cc });
  const edificio = (x0, w, h, z, dir, k) => {
    caja(w, h, 10, fach[k % fach.length], x0 + w / 2, h / 2, z - dir * 5, 3);
    for (let px = x0 + 1.6; px < x0 + w - 1; px += 3.2) {
      if ((Math.floor(px) + k) % 3) caja(2.4, 2.6, 0.06, pers, px, 1.5, z + dir * 0.03, 2.6);
      else caja(2.4, 2.6, 0.06, escaparate, px, 1.5, z + dir * 0.03, 1);
      for (let py = 4.6; py < h - 1.5; py += 3.1) {
        caja(1.3, 1.9, 0.08, marco, px, py, z + dir * 0.02, 1);
        caja(1.1, 1.7, 0.1, cristal, px, py, z + dir * 0.025, 1);
        if ((Math.floor(px * 0.7 + py) + k) % 2 === 0) { caja(1.9, 0.12, 0.8, balc, px, py - 1.0, z + dir * 0.4, 1); caja(1.9, 0.9, 0.03, hierro, px, py - 0.5, z + dir * 0.79, 1); }
      }
    }
  };
  // edificios hasta x = −95 (más allá se ve el horizonte del HDRI, con el sol)
  let x = -95, k = 0; while (x < 40) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, 6.5, -1, k); x += w; k++; }
  x = -95; k = 2; while (x < 40) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, -6.5, 1, k); x += w; k++; }
  // mobiliario urbano escaneado (Poly Haven)
  const add = async (n, x, z, ry = 0, s = 1, y = CALLE.ACERA) => { const o = await R.objeto(n); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  for (const lx of [-30, -14, 2, 18]) await add('street_lamp_01', lx, 6.0, Math.PI);
  for (const lx of [-38, -22, -6, 10]) await add('street_lamp_01', lx, -6.0, 0);
  // (Javi: menos cosas en el entorno: solo las farolas)
  return E;
}
