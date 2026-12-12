// «IA en el espacio»: LABORATORIO DE LA TIERRA Y LA LUZ. Planos de prueba (t = número de plano) con una caja de prueba de aluminio
// negro y oro en CERCA para ver la luz del Sol, la sombra y el reflejo de la Tierra.
//   PAGE=projects/nvidia_espacio/web/lab_tierra.html PR=0.5 node projects/nvidia_espacio/web/capture.mjs <carpeta> 0,1,2,3   (FPS=1)
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { RT } from './tierra.js';

const K = crearNucleo({ FIN: 10 });
const { V, scene, cam } = K;
let caja;
async function build() {
  const g = new THREE.Group();
  const al = new THREE.MeshPhysicalMaterial({ color: 0x15171a, metalness: 0.7, roughness: 0.35, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  const oro = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(1.0, 0.72, 0.30), metalness: 1, roughness: 0.22 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.8), al); b.castShadow = b.receiveShadow = true; g.add(b);
  const o = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.3, 0.82), oro); o.position.y = -0.2; o.castShadow = o.receiveShadow = true; g.add(o);
  const esf = new THREE.Mesh(new THREE.SphereGeometry(0.25, 64, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05 }));
  esf.position.set(0.8, 0.2, 0); esf.castShadow = true; g.add(esf);
  scene.add(g); caja = g;
}
// planos (convención de nucleo.js): CERCA encima de (0, RT + altura, 0): arriba = +y, norte = −z, este = +x; la Tierra se gira con
// T.giro(lon, lat, rumbo) para elegir qué hay debajo. solDir(az, el): az desde el norte hacia el este, el sobre el horizonte (grados).
const solDir = (az, el) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
function mira(pc, obj, fov) { cam.position.copy(pc); cam.up.set(0, 1, 0); cam.lookAt(obj); cam.fov = fov; cam.updateProjectionMatrix(); }
function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null, sombra: { centro: V(0, 0, 0), radio: 2 } };
  const n = Math.round(t);
  caja.visible = n !== 2;
  if (n === 0) {                 // sobre el Atlántico, junto a Canarias, el Sol de lado (25° de alto)
    r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-16, 27, 20); r.SOL = solDir(65, 25);
    mira(V(1.2, 0.9, 2.9), V(0, -0.55, -2), 44);
  } else if (n === 1) {          // amanecer: el Sol justo detrás del borde de la Tierra (desde 520 km, el borde está 22,4° por debajo)
    r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-5, 38, 0); r.SOL = solDir(4, -21.6);
    mira(V(0.9, 0.5, 3.0), V(0, -0.9, -2.5), 44);
  } else if (n === 2) {          // la Tierra entera de lejos, mitad día y mitad noche
    r.P0 = V(0, RT + 26000, 0); r.Q = K.T.giro(-45, 12, 0); r.SOL = solDir(90, 0);
    cam.position.set(0, 0, 0); cam.up.set(0, 0, -1); cam.lookAt(V(0, -1, 0)); cam.fov = 40; cam.updateProjectionMatrix();
  } else {                       // de noche sobre España, el Sol muy por debajo
    r.P0 = V(0, RT + 900, 0); r.Q = K.T.giro(-3, 40, 0); r.SOL = solDir(250, -50);
    mira(V(1.0, 0.8, 3.0), V(0, -1.2, -2.2), 44);
  }
  return r;
}
K.arrancar(build, direccion);
