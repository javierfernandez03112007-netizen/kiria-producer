// «Sentadilla: ¿cuál de los dos?» — escena 3D. Estudio claro y suave (fondo infinito), dos atletas iguales (A y B) con barra.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval.
// Laboratorio: window.LAB = { poses: [{ flex, tronco, … }, …] (una por atleta), cam: [x, y, z, tx, ty, tz, fov] }
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { cargarDatos, Atleta, crearBarra } from './cuerpo.js';
import { materialAnatomia } from './musculos.js';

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
  const L0 = window.LAB || {};
  const oA = { ingle: L0.ingle, subdiv: L0.pesos ? 0 : (L0.subdiv ?? 1) };
  S.A = new Atleta(C, materialAnatomia(), oA); S.B = new Atleta(C, materialAnatomia(), oA);
  S.A.G.position.x = -0.85; S.B.G.position.x = 0.85;
  for (const a of [S.A, S.B]) { scene.add(a.G); a.barraG = crearBarra(); a.G.add(a.barraG); }
}

function posarAtleta(a, q) {
  if (q.reposo) { for (const x of a.ql) x.identity(); a.raiz.copy(a.rh[0]); a.fk(); a.barra = V(0, -5, 0); a.ejeBarra = V(1, 0, 0); a.pose = {}; }
  else if (q.directa) a.posar(q); else a.resolver(q);
  a.aplicar();
  // la barra: en el punto de la espalda, con su eje
  a.barraG.position.copy(a.barra);
  a.barraG.quaternion.setFromUnitVectors(V(1, 0, 0), a.ejeBarra);
}

window.renderAt = t => {
  const L = window.LAB || {};
  const poses = L.poses || [{ flex: 0, tronco: 0 }, { flex: 0, tronco: 0 }];
  S.A.sinMush = S.B.sinMush = !!L.sinMush; S.A.lbs = S.B.lbs = !!L.lbs;
  if (L.giro !== undefined) S.A.giroHombro = S.B.giroHombro = L.giro;
  for (const [a, k] of [[S.A, 'musA'], [S.B, 'musB']]) {   // músculos encendidos: [glúteo, cuádriceps, aductores, lumbar, abdomen, ropa]
    const v = L[k] || L.mus; if (!v || !a.mesh.material.userData.U) continue;
    const U = a.mesh.material.userData.U; U.uMus.value.set(v[0] || 0, v[1] || 0, v[2] || 0, v[3] || 0); U.uMus2.value.set(v[4] || 0, 0, 0, v[5] ?? 1);
  }
  posarAtleta(S.A, poses[0]); posarAtleta(S.B, poses[1] || poses[0]);
  S.A.G.visible = !L.soloB; S.B.G.visible = !L.soloA; S.A.sinMush = S.B.sinMush = !!L.sinMush;
  if (L.iso && !S.isoHecho) {   // depuración: líneas de nivel de la posición de reposo (x rojo, y verde, z azul; cada 2 cm, gruesas cada 10 cm)
    S.isoHecho = true;
    const m = new THREE.ShaderMaterial({
      vertexShader: `attribute vec3 aRest; varying vec3 vR; varying vec3 vN; void main(){ vR = aRest; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec3 vR; varying vec3 vN; uniform vec3 eje;
        float lin(float v, float paso, float g){ float f = abs(fract(v/paso + .5) - .5) * paso; float w = fwidth(v) * g; return 1. - smoothstep(0., w, f); }
        void main(){ float l = .45 + .55 * max(dot(normalize(vN), normalize(vec3(.3,.4,1.))), 0.);
          vec3 c = vec3(.92) * l;
          c = mix(c, vec3(.9,.15,.1), max(lin(vR.x,.02,1.), lin(vR.x,.1,2.5)) * eje.x);
          c = mix(c, vec3(.1,.6,.15), max(lin(vR.y,.02,1.), lin(vR.y,.1,2.5)) * eje.y);
          c = mix(c, vec3(.1,.3,.9), max(lin(vR.z,.02,1.), lin(vR.z,.1,2.5)) * eje.z);
          gl_FragColor = vec4(c, 1.); }`,
      uniforms: { eje: { value: new THREE.Vector3(...(L.iso === true ? [1, 1, 0] : L.iso)) } } });
    for (const a of [S.A, S.B]) a.mesh.material = m;
  }
  if (L.pesos && !S.pesosHechos) {   // depuración: color del hueso que más pesa en cada vértice
    S.pesosHechos = true;
    for (const a of [S.A, S.B]) {
      const g = a.geo, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, nv = sw.length / 4, col = new Float32Array(nv * 3);
      const paleta = {}; let k = 0;
      for (let i = 0; i < nv; i++) {
        const cs = [0, 0, 0];
        for (let c = 0; c < 4; c++) {
          const b = si[i * 4 + c], w = sw[i * 4 + c]; if (w <= 0) continue;
          if (!paleta[b]) { const h = ((k++ * 0.618) % 1); paleta[b] = new THREE.Color().setHSL(h, 0.75, 0.5); }
          cs[0] += w * paleta[b].r; cs[1] += w * paleta[b].g; cs[2] += w * paleta[b].b;
        }
        col.set(cs, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      a.mesh.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    }
  }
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
