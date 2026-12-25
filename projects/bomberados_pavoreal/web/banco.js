// BANCO DE PRUEBAS de los módulos (sin la escena entera): luz de verdad, suelo sencillo y las cámaras de la toma. Uso, en una página de prueba propia:
//   _prueba_x.html:  <!doctype html>… importmap de three (como index.html) … <script type="module" src="./_prueba_x.js"></script>
//   _prueba_x.js:    import { banco } from './banco.js';
//                    banco(async ({ THREE, R, scene, renderer, cam, E, V, T }) => { const A = makeX(…); scene.add(A.G); return t => A.set(t, cam, {…}); });
//   desde la raíz:   PAG=_prueba_x.html PROJ=projects/bomberados_pavoreal node bomberados/plantillas/pregunta/laboratorio.mjs <salida> 0.5 '[{"n":"a","t":0.5,"js":"window.VISTA=\"tu\""}]'
// window.VISTA: nombre de vistas.js o [x,y,z,mx,my,mz,fov]. Opciones: { suelo: true, telon: true (llamas pintadas al fondo, z = −14), fondo: true (cielo de la foto) }.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { VISTAS } from './vistas.js';
import { leeTiempos } from './estado.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), W2 = 1080, H2 = 1920;
export async function banco(monta, o = {}) {
  try {
    document.body.style.cssText = 'margin:0;background:#000;overflow:hidden';
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio((window.PR || 1) * (window.SS || 1)); renderer.setSize(W2, H2);
    document.body.appendChild(renderer.domElement); renderer.domElement.style.cssText += ';position:absolute;left:0;top:0';
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.05, 600); scene.add(cam);
    const E = await ponLuz(R, THREE, renderer, scene, { fondo: o.fondo ?? true });
    if (o.suelo !== false) {
      const g = R.uvMundo(new THREE.PlaneGeometry(33, 38.5).rotateX(-Math.PI / 2), 3.5), s = new THREE.Mesh(g, R.pbr('asfalto')); s.position.set(1.5, 0, 9.75); s.receiveShadow = true; scene.add(s);
      const c = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), 4), R.pbr('hierba_seca')); c.position.y = -0.03; c.receiveShadow = true; scene.add(c);
    }
    if (o.telon !== false) {                                     // un pinar ardiendo pintado: solo para juzgar el contraste
      const k = document.createElement('canvas'); k.width = 1024; k.height = 512; const c = k.getContext('2d'), r = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
      c.fillStyle = '#12160d'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 90; i++) { c.fillStyle = `rgb(${20 + r(i) * 18},${28 + r(i + 7) * 22},${14 + r(i + 3) * 10})`; c.beginPath(); c.ellipse(r(i) * 1024, 90 + r(i + 1) * 150, 50 + r(i + 2) * 50, 24 + r(i + 4) * 26, 0, 0, 7); c.fill(); }
      for (let i = 0; i < 150; i++) { const x = r(i + 40) * 1024, h = 90 + r(i + 41) * 300, w = 10 + r(i + 42) * 26, g = c.createLinearGradient(0, 512, 0, 512 - h); g.addColorStop(0, 'rgba(255,190,70,0.9)'); g.addColorStop(0.5, 'rgba(255,120,20,0.75)'); g.addColorStop(1, 'rgba(220,60,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - w, 512); c.quadraticCurveTo(x - w * 0.4, 512 - h * 0.6, x + (r(i) - 0.5) * 30, 512 - h); c.quadraticCurveTo(x + w * 0.6, 512 - h * 0.5, x + w, 512); c.fill(); }
      const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 20), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, 9.6, -14); scene.add(m);
    }
    const T = await leeTiempos(), cada = await monta({ THREE, R, scene, renderer, cam, E, V, T, VISTAS });
    await R.listo();
    window.renderAt = async t => {
      const v = Array.isArray(window.VISTA) ? window.VISTA : VISTAS[window.VISTA || 'inicio'];
      cam.position.set(v[0], v[1], v[2]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.lookAt(v[3], v[4], v[5]); cam.updateMatrixWorld(true);
      if (cada) await cada(t); renderer.render(scene, cam);
    };
    window.DBG = { ...(window.DBG || {}), scene, cam, THREE, R, renderer, E, V, T, VISTAS }; await window.renderAt(0); window.ready = true;
  } catch (e) { window.failed = 'banco: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
}
