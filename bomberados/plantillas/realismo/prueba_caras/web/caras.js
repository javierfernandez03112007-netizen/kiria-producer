// Prueba de CARAS y MOVIMIENTO del kit de realismo (pelo, ojos, cejas, labios; vivo, recorrido, poses nuevas).
// PROJ=bomberados/plantillas/realismo/prueba_caras FPS=1 node bomberados/plantillas/pregunta/capture.mjs <out> 0,1,2,…,11
//   t = 0 … 11: planos fijos de caras (uno por segundo); t ≥ 20: movimiento (ver MOVIMIENTO más abajo).
// window.KIT (opcional, antes de cargar la página) = otra versión del kit, para comparar.
import * as THREE from 'three';
const R = await import(window.KIT || '../../realismo.js');

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 0.9 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(34, W2 / H2, 0.05, 400);
const PEOPLE = [], MOV = [];
function alSuelo(P, y0 = 0) {     // baja el grupo hasta que lo más bajo de la malla toque el suelo
  P.G.updateMatrixWorld(true); P.mesh.skeleton.update();
  const p = V(), m = P.mesh; let mn = 1e9;
  for (let i = 0; i < P.C.nv; i += 2) { m.getVertexPosition(i, p); m.localToWorld(p); mn = Math.min(mn, p.y); }
  P.G.position.y += y0 - mn; P.G.updateMatrixWorld(true);
}
// sol: de frente y algo de lado (las caras con luz); el kit da la dirección del sol del HDRI
const SOL_AZ = 0.55;
async function build() {
  let E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: 0, sombraTam: 30 });
  const a0 = Math.atan2(E.dir.x, E.dir.z);
  scene.remove(E.sol); scene.remove(E.sol.target);
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: SOL_AZ - a0, sombraTam: 30 });
  E.seguir(V(0, 0, 0)); window.E = E;
  await R.cargarCuerpos();
  const asf = R.pbr('asfalto', { rep: [1, 1] });
  const g = R.uvMundo(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), 3.5); const suelo = new THREE.Mesh(g, asf); suelo.receiveShadow = true; scene.add(suelo);
  // fila de curiosos de pie: hombre, mujer, hombre ancho, mujer (otra semilla), el herido de las hemorragias, hombre alto
  [[1, 'hombre'], [2, 'mujer'], [5, 'hombre_ancho'], [44, 'mujer'], [41, 'hombre'], [7, 'hombre_alto']].forEach(([s, cu], i) => {
    const c = R.curioso({ seed: s, cuerpo: cu }); c.G.position.set(-2.0 + i * 0.8, 0, 0); c.posar('depie'); scene.add(c.G); PEOPLE.push(c);
  });
  // tumbado de lado, la cara hacia la cámara (como el herido de las hemorragias al ponerlo de lado)
  const vic = R.curioso({ seed: 41, cuerpo: 'hombre', arriba: 0x6f7f92, abajo: 0x2b3546, abrigo: false, manga: 'larga', zapatos: 0x2a2623 });
  vic.posar('depie'); vic.girar('neck01', 0, 0, -0.2); vic.girar('head', 0, 0, -0.25);
  vic.G.rotation.set(-Math.PI / 2, -Math.PI / 2, 0); vic.G.position.set(6, 0, 1.6); scene.add(vic.G); alSuelo(vic, 0.0); window.VIC = vic;
  // bombero con la visera subida (cara visible) y otro con la visera bajada
  const b1 = R.bombero({ traje: 'marino', cuerpo: 'hombre', casco: 0xa3221c, visera: false }); b1.G.position.set(-6, 0, 0); b1.posar('depie'); scene.add(b1.G);
  const b2 = R.bombero({ traje: 'marino', cuerpo: 'hombre_alto', era: true }); b2.G.position.set(-6.8, 0, 0); b2.posar('depie'); scene.add(b2.G);
  window.PEOPLE = PEOPLE; window.B = [b1, b2];
  if (window.MOVIMIENTO) await window.MOVIMIENTO(scene, R, V, MOV);
}
const OJOS = { hombre: 1.68, mujer: 1.54, hombre_ancho: 1.633, hombre_alto: 1.75 };
const cara = (i, d = 2.5, fov = 24) => () => { const P = PEOPLE[i], x = P.G.position.x, y = OJOS[P.C.nombre]; return [V(x + 0.22 * d / 2.5, y + 0.03, d), V(x, y - 0.13 * d / 2.5, 0), fov]; };
const PLANOS = [
  cara(0), cara(1), cara(2), cara(3), cara(4), cara(5),                 // 0–5: cada cara a 2,5 m
  () => [V(-1.2, 1.6, 6.0), V(-1.2, 1.3, 0), 40],                        // 6: tres personas a 6 m
  () => { const h = window.VIC.ojos ? window.VIC.ojos[0].getWorldPosition(V()) : window.VIC.mundo('head').add(V(-0.1, 0.03, 0)); return [V(h.x - 2.3, h.y + 0.95, h.z + 0.35), h.clone().add(V(0, -0.1, 0)), 26]; },  // 7: tumbado de lado, a 2,5 m
  () => [V(-5.78, 1.72, 2.5), V(-6.0, 1.55, 0), 24],                     // 8: bombero con la visera subida, a 2,5 m
  () => [V(-6.4, 1.6, 5.0), V(-6.4, 1.3, 0), 30],                        // 9: los dos bomberos a 5 m
  cara(0, 1.0, 22), cara(1, 1.0, 22),                                    // 10–11: primeros planos a 1 m (comprobación)
];
function camAt(t) { const p = PLANOS[Math.min(PLANOS.length - 1, Math.max(0, Math.floor(t + 1e-6)))](); cam.position.copy(p[0]); cam.lookAt(p[1]); cam.fov = p[2]; cam.updateProjectionMatrix(); }
window.renderAt = t => {
  if (window.MOVT?.grupo) window.MOVT.grupo.visible = t >= 20;     // lo del movimiento, solo en su parte
  if (window.MOV_UPDATE && t >= 20) window.MOV_UPDATE(t - 20, cam); else camAt(t);
  renderer.render(scene, cam);
};
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error(e); window.failed = String(e.stack || e); });
