// «Sentadilla: ¿cuál de los dos?» — escena 3D. Estudio claro y suave (fondo infinito), dos atletas iguales (A y B) con barra, los músculos
// vistos por una ventana en la piel (musculos.js) y los rótulos (hud.js). La línea de tiempo está en historia.js.
// Contrato con capture.mjs: window.ready / window.failed / window.renderAt(t) / window.glLost / window.dbgEval / window.END.
// Laboratorio: window.LAB = { poses: [{ flex, tronco, … }, …] (una por atleta), cam: [x, y, z, tx, ty, tz, fov] } → pose fija (sin historia);
//   window.LAB = { cam: […] } (sin poses) → la historia en t con otra cámara.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { cargarDatos, Atleta, crearBarra, discoBumper } from './cuerpo.js';
import { materialAnatomia, COLORES } from './musculos.js';
import { cargarMarcas, escena, FIN, XA, XB, ZA, mix, tapa, TAPA } from './historia.js';
import { Hud } from './hud.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PR = window.PR || 1, W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const FONDO = new THREE.Color(0xe9e7e3);
scene.background = FONDO; scene.fog = new THREE.Fog(FONDO, 11, 30);
const cam = new THREE.PerspectiveCamera(30, W / H, 0.02, 200); scene.add(cam);
const S = { scene, cam, renderer, V, THREE, R, PR };
window.S = S;
window.END = FIN;

async function cargarFuente() {
  try {
    for (const [f, w] of [['Inter-Bold.otf', 700], ['Inter-Black.otf', 900], ['Inter-SemiBold.otf', 600]]) {
      const ff = new FontFace('InterK', `url(../../../engine/fonts/${f})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff);
    }
    // 800 = Bold un poco más grueso no existe: se usa la Black para 800/900
    const ff = new FontFace('InterK', 'url(../../../engine/fonts/Inter-Black.otf)', { weight: '800' }); await ff.load(); document.fonts.add(ff);
  } catch (e) { console.error('ERROR fuente', e); }
}

async function build() {
  await cargarFuente();
  await cargarMarcas('../tiempos.json');
  const env = await R.entorno(renderer, scene, { hdri: 'white_studio_03', fondo: false, intensidad: 0.9, sol: 0, recorte: 1e9 });
  env.sol.visible = false;
  scene.background = FONDO;
  // luces que acompañan a la cámara (el mismo modelado del cuerpo en todas las vistas): luz principal alta a contraluz y relleno desde la cámara
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); const c = key.shadow.camera; c.left = c.bottom = -3; c.right = c.top = 3; c.near = 1; c.far = 20;
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 6; scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xfff4ea, 0.9); scene.add(rim); scene.add(rim.target);
  S.key = key; S.rim = rim;
  // suelo infinito (se funde con el fondo por la niebla)
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(40, 96), new THREE.MeshStandardMaterial({ color: 0xe4e1dc, roughness: 0.9 }));
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; scene.add(suelo);
  // atletas
  const C = await cargarDatos('atleta');
  const L0 = window.LAB || {};
  const oA = { ingle: L0.ingle, subdiv: L0.pesos ? 0 : (L0.subdiv ?? 1) };
  S.A = new Atleta(C, materialAnatomia(), oA); S.B = new Atleta(C, materialAnatomia(), oA);
  S.A.G.position.set(XA, 0, ZA); S.B.G.position.set(XB, 0, 0);
  for (const a of [S.A, S.B]) { scene.add(a.G); a.barraG = crearBarra(); a.G.add(a.barraG); }
  prepararAnclas(S.A);
  S.hud = new Hud(S);
  // la tapa de los cortes: un disco igual que los de las barras, colgado de la cámara (su eje mirando al objetivo)
  S.tapaDisco = discoBumper(); S.tapa = new THREE.Group(); S.tapa.add(S.tapaDisco); S.tapa.rotation.y = Math.PI / 2; S.tapa.visible = false;
  S.tapa.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
  cam.add(S.tapa);
}
// luces según el acimut de la cámara (como en las pruebas: principal casi enfrente de la cámara y alta; relleno desde la cámara)
function luces(T, az) {
  const pon = (L, a, el, d) => { const r = a * Math.PI / 180, e = el * Math.PI / 180; L.position.set(T.x + d * Math.sin(r) * Math.cos(e), T.y + d * Math.sin(e), T.z - d * Math.cos(r) * Math.cos(e)); L.target.position.copy(T); L.target.updateMatrixWorld(); };
  pon(S.key, az - 175, 51, 9); pon(S.rim, az + 6, 38, 8);
}

// ---------------------------------------------------------------- puntos del cuerpo (para los rótulos)
let IDX = null;
const PUNTA = V(0.176, 0.014, 0.225);
function prepararAnclas(a) {
  const P0 = a.mu.P0, n = a.mu.n;
  const buscar = f => { let best = -1, bs = Infinity; for (let w = 0; w < n; w++) { const s = f(P0[w * 3], P0[w * 3 + 1], P0[w * 3 + 2]); if (s !== null && s < bs) { bs = s; best = w; } } return best; };
  const en = (x0, y0, tx, ty, g) => (x, y, z) => (Math.abs(x - x0) < tx && Math.abs(y - y0) < ty ? g(x, y, z) : null);
  IDX = {};
  // puntos de la piel de los dos lados (el derecho es el espejo: x → −x)
  const lados = (nombre, f) => { IDX[nombre + 'L'] = buscar(f(1)); IDX[nombre + 'R'] = buscar(f(-1)); };
  lados('gluteo', sg => en(sg * 0.085, 0.9, 0.02, 0.02, (x, y, z) => z));
  lados('cuad', sg => en(sg * 0.105, 0.68, 0.02, 0.02, (x, y, z) => -z));
  lados('adu', sg => (x, y, z) => (Math.abs(y - 0.76) < 0.02 && Math.abs(z) < 0.03 && sg * x > 0.012 ? sg * x : null));
  lados('abd', sg => en(sg * 0.045, 1.12, 0.015, 0.02, (x, y, z) => -z));
  lados('lumbar', sg => en(sg * 0.045, 1.1, 0.015, 0.02, (x, y, z) => z));
  lados('rodF', sg => en(sg * 0.155, 0.52, 0.025, 0.02, (x, y, z) => -z));
  IDX.espalda1 = buscar(en(0, 1.0, 0.015, 0.02, (x, y, z) => z));
  IDX.espalda2 = buscar(en(0, 1.36, 0.015, 0.02, (x, y, z) => z));
}
function superficie(a, w) {
  const X = a.sd ? a.sd.geo.attributes.position.array : a.mu.R, N = a.sd ? a.sd.geo.attributes.normal.array : null;
  return { p: V(X[w * 3], X[w * 3 + 1], X[w * 3 + 2]), n: N ? V(N[w * 3], N[w * 3 + 1], N[w * 3 + 2]) : null };
}
// punto del cuerpo en el espacio del mundo
function puntoMundo(a, nombre) {
  if (!a.G.visible) return null;
  const I = a.i; let p = null;
  if (IDX[nombre] !== undefined) p = superficie(a, IDX[nombre]).p;
  else switch (nombre) {
    case 'rodL': p = a.pose.rodillaL && a.pose.rodillaL.clone(); break;
    case 'rodR': p = a.pose.rodillaR && a.pose.rodillaR.clone(); break;
    case 'cadL': p = a.pw[I['upperleg01.L']].clone(); break;
    case 'cadR': p = a.pw[I['upperleg01.R']].clone(); break;
    case 'hombroL': p = a.pw[I['upperarm01.L']].clone(); break;
    case 'hombroR': p = a.pw[I['upperarm01.R']].clone(); break;
    case 'pieL': p = a.rh[I['foot.L']].clone().setY(0); break;
    case 'pieR': p = a.rh[I['foot.R']].clone().setY(0); break;
    case 'puntaL': p = a.punto(I['foot.L'], PUNTA); break;
    case 'puntaR': p = a.punto(I['foot.R'], V(-PUNTA.x, PUNTA.y, PUNTA.z)); break;
    case 'barra': p = a.barra && a.barra.clone(); break;
    case 'medio': p = V(0, 0, 0.072); break;
    case 'sobreCabeza': p = a.punto(I.head, V(0, 1.76, 0.0)).add(V(0, 0.34, 0)); break;
    case 'base': p = V(0, 0, 0); break;
    case 'barraFin': p = a.barra && a.barra.clone().addScaledVector(a.ejeBarra, -0.72); break;     // el disco del lado derecho (su centro)
    case 'medioR': p = V(-0.21, 0, 0.072); break;
    case 'espaldaA': case 'espaldaB': { const s = superficie(a, IDX[nombre === 'espaldaA' ? 'espalda1' : 'espalda2']); p = s.p.addScaledVector(s.n || V(0, 0, -1), 0.07); break; }
  }
  return p ? p.add(a.G.position) : null;
}
function proy(v) { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, z: p.z }; }
const Q = {
  w: (q, n) => puntoMundo(S[q], n),
  p: (q, n) => { const v = puntoMundo(S[q], n); if (!v) return null; const r = proy(v); return r.z < 1 ? r : null; },
  proy,
  // círculos de pantalla de las dos caras del disco de la tapa (para que tape también los rótulos de la escena)
  tapa: () => {
    if (!S.tapa.visible) return null;
    const f = (H / 2) / Math.tan(cam.fov * Math.PI / 360), p = S.tapa.position;
    return [-0.033, 0.033].map(dz => { const z = -p.z + dz; return { x: W / 2 + p.x / z * f, y: H / 2 - p.y / z * f, r: 0.225 / z * f }; });
  },
  visible: (q, n) => { const a = S[q]; if (IDX[n] === undefined || !a.G.visible) return true; const s = superficie(a, IDX[n]); if (!s.n) return true; return s.n.dot(cam.position.clone().sub(s.p.add(a.G.position))) > 0; },
};

function posarAtleta(a, q) {
  if (q.reposo) { for (const x of a.ql) x.identity(); a.raiz.copy(a.rh[0]); a.fk(); a.barra = V(0, -5, 0); a.ejeBarra = V(1, 0, 0); a.pose = {}; }
  else if (q.directa) a.posar(q);
  else if (q.fr > 0.001) {
    // sentadilla «frenada»: la rodilla no pasa de la punta del pie (se mueve de su sitio libre a la vertical de la punta, 5 cm detrás)
    const libre = a.resolver({ ...q, fr: 0 }); const kz = Math.max(libre.rodillaL.z, libre.rodillaR.z);
    a.resolver({ ...q, frenada: true, zPunta: mix(kz, 0.17, q.fr) });
  } else a.resolver(q);
  a.aplicar();
  // la barra: en el punto de la espalda, con su eje
  a.barraG.position.copy(a.barra);
  a.barraG.quaternion.setFromUnitVectors(V(1, 0, 0), a.ejeBarra);
}
function musculos(a, v, abdRojo = 0) {
  const U = a.mesh.material.userData.U; if (!v || !U) return;
  U.uMus.value.set(v[0] || 0, v[1] || 0, v[2] || 0, v[3] || 0); U.uMus2.value.set(v[4] || 0, 0, 0, v[5] ?? 1);
  U.uColAbs.value.copy(COLORES.naranja).lerp(COLORES.rojo, abdRojo);
}

window.renderAt = t => {
  const L = window.LAB || {};
  if (L.poses) { labPose(L); return; }
  const E = escena(t);
  if (L.verA && !E.A) E.A = { flex: 40, tronco: 20 };
  S.A.G.visible = !!E.A && !L.soloB; S.B.G.visible = !L.soloA;
  if (S.A.G.visible) { posarAtleta(S.A, E.A); musculos(S.A, E.musA); }
  if (S.B.G.visible) { posarAtleta(S.B, E.B); musculos(S.B, E.musB, E.abdRojo); }
  if (L.cam) { cam.position.set(L.cam[0], L.cam[1], L.cam[2]); cam.lookAt(L.cam[3], L.cam[4], L.cam[5]); cam.fov = L.cam[6] || 30; }
  else { cam.position.set(...E.cam.pos); cam.lookAt(...E.cam.T); cam.fov = E.cam.fov; }
  const tp = tapa(t); S.tapa.visible = !!tp && !L.sinTapa;
  if (tp) { S.tapa.position.set(tp.x, tp.y, -TAPA.d); S.tapaDisco.rotation.x = tp.giro; }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  luces(V(...E.cam.T), L.cam ? Math.atan2(L.cam[0] - L.cam[3], -(L.cam[2] - L.cam[5])) * 180 / Math.PI : E.cam.az);
  S.hud.escena3d(t, Q);
  renderer.render(scene, cam);
  if (!L.sinHud) { S.hud.pintar(t, Q); S.hud.render(renderer); }
  window.INFO = { A: E.A, B: E.B, cam: E.cam };
};
function labPose(L) {
  S.A.sinMush = S.B.sinMush = !!L.sinMush; S.A.lbs = S.B.lbs = !!L.lbs;
  if (L.giro !== undefined) S.A.giroHombro = S.B.giroHombro = L.giro;
  for (const [a, k] of [[S.A, 'musA'], [S.B, 'musB']]) musculos(a, L[k] || L.mus);
  posarAtleta(S.A, L.poses[0]); posarAtleta(S.B, L.poses[1] || L.poses[0]);
  S.A.G.visible = !L.soloB; S.B.G.visible = !L.soloA;
  if (L.xA !== undefined) S.A.G.position.x = L.xA; if (L.xB !== undefined) S.B.G.position.x = L.xB;
  window.INFO = [S.A.pose, S.B.pose].map(p => ({ flex: p.flexL, dy: p.dy, dz: p.dz, tronco: p.tronco, rodillaZ: p.rodillaL && p.rodillaL.z }));
  const cc = L.cam || [2.6, 1.3, -3.2, 0, 0.8, 0, 30];
  cam.position.set(cc[0], cc[1], cc[2]); cam.lookAt(cc[3], cc[4], cc[5]); cam.fov = cc[6] || 30; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  luces(V(cc[3], cc[4], cc[5]), Math.atan2(cc[0] - cc[3], -(cc[2] - cc[5])) * 180 / Math.PI);
  renderer.render(scene, cam);
}
window.glLost = () => renderer.getContext().isContextLost();
window.dbgEval = s => eval(s);
build().then(R.listo).then(() => { renderer.compile(scene, cam); window.ready = true; }).catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e.stack || e); });
