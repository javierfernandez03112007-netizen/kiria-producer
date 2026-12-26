// BANCO DE PRUEBAS de los módulos de «Faltan tres piezas» (sin la escena entera): la luz de verdad y un suelo sencillo. Uso, en una página de prueba propia:
//   _prueba_x.html:  <!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"./node_modules/three/build/three.module.js","three/addons/":"./node_modules/three/examples/jsm/"}}</script><script type="module" src="./_prueba_x.js"></script>
//   _prueba_x.js:    import { banco } from './banco.js';
//                    banco(async ({ THREE, R, scene, renderer, cam, E, V }) => { const A = …; scene.add(A.G); return t => A.set(t, cam); }, { suelo: true, muro: true });
//   desde la raíz:   PAG=_prueba_x.html PROJ=projects/bomberados_piezas node bomberados/plantillas/pregunta/laboratorio.mjs <salida> 0.5 '[{"n":"a","t":0.5,"js":"window.VISTA=[x,y,z, mx,my,mz, fov]"}]'
// Opciones: suelo (asfalto, y = 0), muro (fachada clara en z = 0 mirando a +Z, de 24 × 20 m, con o.hueco = [x0, x1, y0, y1] abierto), fondo (cielo de la foto).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), W2 = 1080, H2 = 1920;
export async function banco(monta, o = {}) {
  try {
    document.body.style.cssText = 'margin:0;background:#000;overflow:hidden';
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio((window.PR || 1) * (window.SS || 1)); renderer.setSize(W2, H2);
    document.body.appendChild(renderer.domElement); renderer.domElement.style.cssText += ';position:absolute;left:0;top:0';
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.05, 600); scene.add(cam);
    const E = await ponLuz(R, THREE, renderer, scene, { fondo: o.fondo ?? true, sombraTam: o.sombraTam ?? 46 });
    if (o.suelo !== false) { const s = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 3.5), R.pbr('asfalto')); s.position.set(0, 0, 14); s.receiveShadow = true; scene.add(s); }
    if (o.muro) {
      const f = new THREE.Shape([[-12, 0], [12, 0], [12, 20], [-12, 20]].map(p => new THREE.Vector2(...p)));
      if (o.hueco) { const [a, b, c, d] = o.hueco; f.holes.push(new THREE.Path([[a, c], [a, d], [b, d], [b, c]].map(p => new THREE.Vector2(...p)))); }
      const m = new THREE.Mesh(R.uvMundo(new THREE.ShapeGeometry(f), 3), R.pbr('fachada')); m.castShadow = m.receiveShadow = true; scene.add(m);
    }
    const cada = await monta({ THREE, R, scene, renderer, cam, E, V });
    await R.listo();
    window.renderAt = async t => {
      const v = window.VISTA || [2.5, 2, 6, 0, 0.5, 0, 45];
      cam.position.set(v[0], v[1], v[2]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.lookAt(v[3], v[4], v[5]); cam.updateMatrixWorld(true);
      if (cada) await cada(t); renderer.render(scene, cam);
    };
    window.DBG = { ...(window.DBG || {}), scene, cam, THREE, R, renderer, E, V }; await window.renderAt(0); window.ready = true;
  } catch (e) { window.failed = 'banco: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
}
