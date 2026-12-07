// «Sentadilla: ¿cuál de los dos?» — escena 3D. Estudio claro y suave (fondo infinito), dos atletas iguales (A y B) con barra.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
// Laboratorio: window.LAB = { poses: [{ flex, tronco, … }, …] (una por atleta), cam: [x, y, z, tx, ty, tz, fov] }
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { cargarDatos, Atleta, crearBarra } from './cuerpo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const FONDO = new THREE.Color(0xe9e7e3);
scene.background = FONDO; scene.fog = new THREE.Fog(FONDO, 9, 26);
const cam = new THREE.PerspectiveCamera(30, W / H, 0.02, 200); scene.add(cam);
const S = { scene, cam, renderer, V, THREE, R };
window.S = S;

// piel de estudio: escultura clara, mate con un poco de brillo (el músculo irá en su tono)
const piel = new THREE.MeshPhysicalMaterial({ color: 0xe6e1da, roughness: 0.62, metalness: 0, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) });

async function build() {
  const env = await R.entorno(renderer, scene, { hdri: 'white_studio_03', fondo: false, intensidad: 0.9, sol: 0, recorte: 1e9 });
  env.sol.visible = false;
  scene.background = FONDO;
  // luz principal (sombras suaves en el suelo) y relleno
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3.5, 7, 4.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); const c = key.shadow.camera; c.left = c.bottom = -3; c.right = c.top = 3; c.near = 1; c.far = 20;
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 6; scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xfff4ea, 0.9); rim.position.set(4, 5, -5); scene.add(rim);
  S.key = key;
  // suelo infinito (se funde con el fondo por la niebla)
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(40, 96), new THREE.MeshStandardMaterial({ color: 0xe4e1dc, roughness: 0.9 }));
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; scene.add(suelo);
  // atletas
  const C = await cargarDatos('atleta');
  S.A = new Atleta(C, piel); S.B = new Atleta(C, piel);
  S.A.G.position.x = -0.85; S.B.G.position.x = 0.85;
  for (const a of [S.A, S.B]) { scene.add(a.G); a.barraG = crearBarra(); a.G.add(a.barraG); }
}

function posarAtleta(a, q) {
  if (q.directa) a.posar(q); else a.resolver(q);
  a.aplicar();
  // la barra: en el punto de la espalda, con su eje
  a.barraG.position.copy(a.barra);
  a.barraG.quaternion.setFromUnitVectors(V(1, 0, 0), a.ejeBarra);
}

window.renderAt = t => {
  const L = window.LAB || {};
  const poses = L.poses || [{ flex: 0, tronco: 0 }, { flex: 0, tronco: 0 }];
  S.A.sinMush = S.B.sinMush = !!L.sinMush; S.A.lbs = S.B.lbs = !!L.lbs;
  posarAtleta(S.A, poses[0]); posarAtleta(S.B, poses[1] || poses[0]);
  S.A.G.visible = !L.soloB; S.B.G.visible = !L.soloA; S.A.sinMush = S.B.sinMush = !!L.sinMush;
  if (L.xA !== undefined) S.A.G.position.x = L.xA; if (L.xB !== undefined) S.B.G.position.x = L.xB;
  window.INFO = [S.A.pose, S.B.pose].map(p => ({ flex: p.flexL, dy: p.dy, dz: p.dz, tronco: p.tronco, rodillaZ: p.rodillaL && p.rodillaL.z }));
  const cc = L.cam || [2.6, 1.3, -3.2, 0, 0.8, 0, 30];
  cam.position.set(cc[0], cc[1], cc[2]); cam.lookAt(cc[3], cc[4], cc[5]); cam.fov = cc[6] || 30; cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  void t;
};
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
