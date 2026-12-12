// «IA en el espacio»: LABORATORIO DE MATERIALES. Una muestra de cada material (materiales.js) al Sol sobre la Tierra, y la vista térmica
// (termico.js) con el barrido a medias. t = 0: al Sol de lado; t = 1: a contraluz con el borde de la Tierra; t = 2: térmico a medias.
//   PAGE=projects/nvidia_espacio/web/lab_materiales.html PR=0.5 FPS=1 node projects/nvidia_espacio/web/capture.mjs <carpeta> 0,1,2
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { RT } from './tierra.js';
import { crearMateriales } from './materiales.js';
import { crearTermico } from './termico.js';

const K = crearNucleo({ FIN: 10 });
const { V, scene, cam } = K;
let TM;
async function build() {
  const MT = crearMateriales(); TM = crearTermico();
  const lista = ['aluNegro', 'aluGris', 'oro', 'mliPlata', 'blanco', 'celulas', 'cobre', 'acero', 'silicio', 'pcb', 'cable', 'vidrio'];
  lista.forEach((n, i) => {
    const x = (i % 3 - 1) * 0.55, y = 0.9 - Math.floor(i / 3) * 0.55;
    const geo = i % 2 ? new THREE.SphereGeometry(0.2, 64, 32) : new THREE.BoxGeometry(0.34, 0.34, 0.34, 1, 1, 1);
    const m = new THREE.Mesh(geo, MT[n]); m.position.set(x, y, 0); m.rotation.set(0.4, 0.6, 0); m.castShadow = m.receiveShadow = true; scene.add(m);
    TM.termizar(MT[n], 0.15 + 0.07 * i);
  });
}
const solDir = (az, el) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
function direccion(t) {
  const r = { rotulos: [], mb: 1, exposicion: 1.0, negro: 1, dof: null, sombra: { centro: V(0, 0, 0), radio: 2.5 } };
  const n = Math.round(t);
  r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(-20, 30, 0);
  TM.U.term.value = 0; TM.U.plano.value.set(1, 0, 0, 1e6);
  if (n === 0) { r.SOL = solDir(120, 30); cam.position.set(0.3, 0.6, 4.2); cam.up.set(0, 1, 0); cam.lookAt(0, 0.1, 0); cam.fov = 36; }
  else if (n === 1) { r.SOL = solDir(180, 8); cam.position.set(-0.6, 1.6, 4.0); cam.up.set(0, 1, 0); cam.lookAt(0, -0.2, 0); cam.fov = 40; }
  else { r.SOL = solDir(120, 30); cam.position.set(0.3, 0.6, 4.2); cam.up.set(0, 1, 0); cam.lookAt(0, 0.1, 0); cam.fov = 36; TM.U.term.value = 1; TM.U.plano.value.set(1, 0, 0, 0.1); }
  cam.updateProjectionMatrix();
  return r;
}
K.arrancar(build, direccion);
