// BANCO DE PRUEBAS de un módulo suelto, con la luz de verdad del vídeo (última hora de la tarde), acera, y las personas del kit si se piden.
//   import { banco } from './_banco.js';
//   banco(async B => { const X = await makeX(B.THREE, B.R, B); B.scene.add(X.G); return t => { X.pon(…); }; }, { cam: t => [x, y, z, mx, my, mz, fov], suelo: true });
//   B: { THREE, R, V, scene, cam, renderer, E, SIT, bombero(quien, o) → persona.js }      Cámara propia en cada foto: window.CAM_OVR = t => [x,y,z, mx,my,mz, fov]
// Fotos: PAG=_prueba_x.html $SC/diel/foto.sh <salida> <PR> '[{"n":"a","t":0}]'   (window.DBG = B + lo que devuelva el módulo en B.X)
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import * as SIT from './sitios.js';
export async function banco(monta, o = {}) {
  try {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), PRX = window.PR || 1, SS = window.SS || 1, W2 = 1080, H2 = 1920;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2); document.body.appendChild(renderer.domElement);
    for (const [n, u, w] of [['Inter', 'Inter-Black.otf', '800'], ['Inter', 'Inter-Bold.otf', '700'], ['Inter', 'Inter-SemiBold.otf', '600'], ['Bebas', 'BebasNeue-Regular.ttf', '400']]) { const f = new FontFace(n, `url(../../../engine/fonts/${u})`, { weight: w }); await f.load(); document.fonts.add(f); }
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.05, 900); scene.background = new THREE.Color(0.42, 0.56, 0.80); scene.add(cam);
    const E = await ponLuz(R, THREE, renderer, scene, { sombraTam: o.sombra ?? 7 }); await R.cargarCuerpos();
    if (o.suelo !== false) { const m = R.pbr('acera'), s = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 2.4), m); s.receiveShadow = true; scene.add(s); }
    if (o.pared) { const m = R.pbr('fachada'), s = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(20, 6).translate(0, 3, o.pared === true ? -1.2 : o.pared), 2.6), m); s.receiveShadow = true; scene.add(s); }
    const B = { THREE, R, V, scene, cam, renderer, E, SIT, bombero: async (q, x) => (await import('./persona.js')).makeBombero(THREE, R, q, x) };
    const pon = (await monta(B)) || (() => {}); await R.listo();
    const update = t => { const v = (window.CAM_OVR && window.CAM_OVR(t)) || (o.cam ? o.cam(t) : [1.6, 1.5, 3.2, 0, 0.7, 0, 34]); cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); E.seguir(V(v[3], v[4], v[5])); pon(t); };
    window.renderAt = async t => { update(t); renderer.render(scene, cam); }; window.DBG = Object.assign(B, { update });
    update(0); renderer.compile(scene, cam); window.ready = true;
  } catch (e) { window.failed = 'banco: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
}
