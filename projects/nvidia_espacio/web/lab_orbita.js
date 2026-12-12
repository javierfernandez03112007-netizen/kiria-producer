// «IA en el espacio»: LABORATORIO DE LA ÓRBITA Y EL MILLÓN (orbita.js). t = 0: la Tierra entera con la órbita del amanecer dibujada y el
// satélite; t = 1: el millón encendido; t = 2: el millón visto más cerca, de lado; t = 3: la órbita a medio dibujar desde más cerca.
//   PAGE=projects/nvidia_espacio/web/lab_orbita.html PR=0.5 FPS=1 node projects/nvidia_espacio/web/capture.mjs <carpeta> 0,1,2,3
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { RT } from './tierra.js';
import { crearOrbita } from './orbita.js';

const K = crearNucleo({ FIN: 10 });
const { V, cam } = K;
let O;
async function build() { O = crearOrbita(K.LEJOS); }
const solDir = (az, el) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null };
  const n = Math.round(t);
  // la Tierra vista desde 32.000 km sobre (−30, 20): el Sol por el este, de lado (mitad día, mitad noche)
  // vista de tres cuartos desde el lado del día: el Sol a 50° de la vertical de la cámara (la línea del amanecer se ve como un arco)
  const alt = n === 2 ? 11000 : n === 3 ? 9000 : 30000;
  r.P0 = V(0, RT + alt, 0); r.Q = K.T.giro(-10, 15, 0); r.SOL = solDir(80, 40).normalize();
  cam.position.set(0, 0, 0); cam.up.set(0, 0, -1); cam.lookAt(V(0, -1, 0)); cam.fov = n >= 2 ? 50 : 36; cam.updateProjectionMatrix();
  if (n === 2) { cam.up.set(0, 1, 0); cam.position.set(0, 0, 0); cam.lookAt(V(0.15, -1, -0.35)); }
  O.set({ SOL: r.SOL, Q: r.Q, dibujo: n === 3 ? 0.4 : n === 0 ? 1 : 0.3, fase: 0.62, punto: n === 1 ? 0.4 : 1, millon: n === 1 || n === 2 ? 1 : 0, tM: 3 });
  return r;
}
K.arrancar(build, direccion);
