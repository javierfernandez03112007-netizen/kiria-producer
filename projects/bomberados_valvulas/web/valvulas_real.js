// «¿Se escapa el agua?» — LAS 4 VÁLVULAS (Adrián, ficha «VIERNES 25» en Notion, vídeo 1). Una sola cámara que no para, sin
// cortes, en la calle y de día, con el mismo estilo que «¿Cóncavo o convexo?» y «¿Se para sola?»:
//  1 · a ras del asfalto, la boca (el racor abierto) de una manguera SUELTA mirando a cámara; al lado, la otra, hinchada y
//      latiendo, que trae agua del hidrante de la acera. La cámara corre entre las dos hasta la autobomba: las dos entran en la
//      BIFURCACIÓN COLECTORA de la aspiración exterior del cuerpo de bomba trasero.
//  2 · «¿se escapa el agua?»: flechas fantasma por la suelta y «?»; «SÍ, SE ESCAPA» / «NO SE ESCAPA»; «comenta sí o no».
//  3 · «la clave es la válvula. Hay cuatro»: el cuerpo de bomba abierto (persiana arriba) con sus válvulas reales (valvulas.js).
//  4 · MARIPOSA (1/4): las dos, aspiración de cisterna (arriba) y exterior (abajo), en rayos X: ¼ de vuelta y pasa el agua.
//  5 · BOLA (2/4): maneral en línea, abierta ✓; perpendicular, cerrada ✕ (el agua choca y rebota).
//  6 · ASIENTO (3/4): el volante da vueltas y el husillo sube despacio: apertura y cierre lento.
//  7 · CLAPETA (4/4): el agua la abre ✓; cuando intenta volver, se cierra ✕: un solo sentido.
//  8 · vuelve a la colectora (rayos X): la clapeta de la llena, abierta (entra); la de la suelta, cerrada (no vuelve):
//      «ES DE ESTE TIPO» → «NO SE ESCAPA ✓».
//  9 · se retira por la calzada: un bombero enseña el móvil ENTERO (el temario Élite; lo de dentro cambia en el propio móvil);
//      «20 LIBROS ✕ · 5 ACADEMIAS ✕» y la placa ÉLITE BOMBEROS · TODO EL TEMARIO · 75 €.
// Cámara a ≥ 2,5 m de las personas. Nada atraviesa nada. Sin desenfoque, estelas ni brillos. TODO es función pura de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { construirCalle, cordon, hP, SY } from '../../bomberados_diametros/web/calle.js';
import { Manguera, racor, orientaRacor, GB, makeHidrante, makeLlave, KR } from '../../bomberados_diametros/web/equipo.js';
import { crearValvulas, VT } from './valvulas.js';
import { keysCamara } from './camara.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, UP = V(0, 1, 0);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const angMix = (a, b, k) => { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.02, 400);
scene.add(cam);

// ------------------------------------------------------------------ el mundo (metros): la calle de diametros (fachada en z = 0,
// acera z ∈ [0; 3,4], calzada z ∈ [3,55; 13,45]). La autobomba en la calzada con la cabina hacia −X: su trasera, el CUERPO DE
// BOMBA (un módulo abierto de 0,75 m de fondo, x ∈ [1,25; 2,0]); las válvulas en el plano x = XV, con los tubos por Y y Z (de
// perfil para la cámara, que mira hacia −X); la colectora fuera, en la toma de aspiración exterior.
const ABP = V(-3.0, 0, 5.45), AROT = Math.PI;
const CZ = 5.45, MX0 = 1.25, MX1 = 2.0, MY0 = 0.62, MY1 = 3.05, MZ0 = CZ - 1.25, MZ1 = CZ + 1.25;
const XV = 1.6, RT = VT.RT;
const PC = V(1.5, 1.75, CZ), RB = 0.2;                                // el cuerpo de la bomba (voluta), eje X
const POS = { cis: V(XV, 2.45, CZ + 0.5), cla: V(XV, 2.45, CZ - 0.5), asi: V(XV, 1.75, CZ + 0.45), bola: V(XV, 1.75, CZ - 0.5),
  ext: V(XV, 1.0, CZ - 0.2), col: V(2.55, 1.0, CZ - 0.55) };
const HID = V(11.95, SY, 2.7), HROT = Math.PI - Math.asin(0.45);    // el hidrante de columna (la salida de 70 hacia la calzada)
let E, AB, CALLE, VV, VV2, HIDR, LLAVE, MF, ML, PH, ROLLO, LUZC;
const RC = {};
let BH, BC, BA, BP;
const CUR = [], AZUL = [], FUERA = [];
const W = {};

// ------------------------------------------------------------------ geometría de apoyo
function caja(w, h, d, m, x, y, z, r = 0.01, par = scene) { const b = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; par.add(b); return b; }
function recto(a, b, r, m, par = scene, seg = 28) {          // un tubo recto de a a b
  const d = b.clone().sub(a), L = d.length();
  const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg, 1, false), m);
  k.position.copy(a).addScaledVector(d, 0.5); k.quaternion.setFromUnitVectors(UP, d.normalize()); k.castShadow = k.receiveShadow = true; par.add(k); return k;
}
function codo(p, r, m, par = scene) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), m); s.position.copy(p); s.castShadow = s.receiveShadow = true; par.add(s); return s; }
function bridaEn(p, d, m, par = scene) {                      // una brida (disco con tornillos) de cara a d
  const G = new THREE.Group(); G.position.copy(p); G.quaternion.setFromUnitVectors(UP, d.clone().normalize()); par.add(G);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.02, 36), m); b.castShadow = true; G.add(b);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6, t = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.032, 6), m); t.position.set(0.074 * Math.cos(a), 0, 0.074 * Math.sin(a)); G.add(t); }
  return G;
}
function orientar(G, c, ex, ey) { const ez = ex.clone().cross(ey); G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez)); G.position.copy(c); G.updateMatrixWorld(true); }
const aW = (v, p) => { v.grupo.updateMatrixWorld(true); return v.grupo.localToWorld(p.clone()); };
const dW = (v, d) => d.clone().transformDirection(v.grupo.matrixWorld);

// ------------------------------------------------------------------ el móvil (el de alabes, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.075;
function makePhone() {
  const G = new THREE.Group(); G.scale.setScalar(PH_S);
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.13, 0.085, 6, 0.11), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.85, roughness: 0.28 })));
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.012, 2.142, 0.06, 6, 0.112), new THREE.MeshStandardMaterial({ color: 0x5b5f66, metalness: 1, roughness: 0.22 })));
  const c = lienzo(SCR_W, SCR_H), x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const s = new THREE.Shape(), w = 0.93, h = 2.02, r = 0.08;
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ShapeGeometry(s, 6), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const scr = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.0435; G.add(scr);
  const gc = lienzo(64, 128), gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 64, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#000'); gr.addColorStop(1, '#000'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 128);
  const glare = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.06, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, map: new THREE.CanvasTexture(gc) }));
  glare.position.z = 0.0445; glare.renderOrder = 60; G.add(glare);
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  scr.castShadow = false; glare.castShadow = false;
  return { group: G, tex, x };
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 40, sombraRes: 2048 });
  const quiero = Math.atan2(0.74, 0.67), az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;      // el sol, desde +X +Z
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(4.5, 0, 4.0));
  const n0 = scene.children.length;
  CALLE = await construirCalle(scene, renderer);
  FUERA.push(...scene.children.slice(n0));
  CALLE.luzVest.visible = false; CALLE.luzB.visible = false; CALLE.brillo.visible = false;
  AB = R.autobomba({ luces: true }); AB.position.copy(ABP); AB.rotation.y = AROT; scene.add(AB); FUERA.push(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.updateMatrixWorld(true);
  cuerpoBomba();
  valvulas();
  hidranteYMangueras();
  { const n1 = scene.children.length; cordon(scene, [V(4.7, SY, 1.35), V(6.4, SY, 1.35), V(8.1, SY, 1.35), V(9.8, SY, 1.35)]); FUERA.push(...scene.children.slice(n1)); }
  await personas();
  PH = makePhone(); scene.add(PH.group);
  FUERA.push(HIDR.G, LLAVE, RC.f0, RC.l1, ROLLO);
  for (const o of FUERA) aCapa(o, 1);
  E.sol.shadow.camera.layers.enable(1); E.sol.shadow.camera.layers.enable(2);
}
// capas: 0 lo de siempre; 1 lo de fuera del cuerpo de bomba (calle, autobomba, hidrante…); 2 personas que solo dan sombra
function aCapa(o, n) { o.traverse(m => { if (m.isMesh || m.isLine || m.isPoints || m.isSprite) m.layers.set(n); }); }
// ¿el encuadre entero entra por la abertura del cuerpo de bomba? (los 4 rayos de las esquinas cortan x = MX1 dentro del hueco):
// entonces solo se ve el interior y lo que hay entre la cámara y el hueco (colectora, mangueras), y la calle no hace falta
const _rv = new THREE.Vector3();
function soloModulo() {
  if (cam.position.x <= MX1 + 0.05) return false;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    _rv.set(sx, sy, 0.5).unproject(cam).sub(cam.position);
    if (_rv.x >= -1e-6) return false;
    const k = (MX1 - cam.position.x) / _rv.x, y = cam.position.y + _rv.y * k, z = cam.position.z + _rv.z * k;
    if (y < MY0 + 0.08 || y > MY1 - 0.07 || z < MZ0 + 0.05 || z > MZ1 - 0.05) return false;
  }
  return true;
}

// el CUERPO DE BOMBA trasero: suelo de chapa, techo y costados rojos, panel oscuro al fondo, la persiana enrollada arriba, el
// peldaño, los pilotos y la tira de LED del cofre (con su luz)
function cuerpoBomba() {
  const rojo = new THREE.MeshPhysicalMaterial({ color: 0xa3110e, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 });
  const alu = R.pbr('chapa', { sinColor: true, color: 0xc9ccd0, rough: 0.55, metal: 0.9, rep: [1, 1], normal: 0.8 });
  const panel = new THREE.MeshStandardMaterial({ color: 0x2c3035, metalness: 0.55, roughness: 0.5 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });
  const xm = (MX0 + MX1) / 2, wx = MX1 - MX0;
  caja(wx, 0.06, MZ1 - MZ0, alu, xm, MY0 + 0.03, CZ, 0.008);                         // el suelo (chapa)
  caja(wx, 0.05, MZ1 - MZ0, rojo, xm, MY1 - 0.025, CZ, 0.01);                        // el techo
  for (const z of [MZ0 + 0.015, MZ1 - 0.015]) caja(wx, MY1 - MY0, 0.03, rojo, xm, (MY0 + MY1) / 2, z, 0.008);   // los costados
  caja(0.03, MY1 - MY0 - 0.1, MZ1 - MZ0 - 0.06, panel, MX0 + 0.015, (MY0 + MY1) / 2, CZ, 0);                   // el panel del fondo
  caja(wx + 0.02, 0.32, MZ1 - MZ0 - 0.1, negro, xm, 0.5, CZ, 0.01);                  // los bajos
  // la persiana subida (enrollada en su tambor) y sus guías
  const tambor = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, MZ1 - MZ0 - 0.08, 32).rotateX(Math.PI / 2), alu);
  tambor.position.set(MX1 - 0.09, MY1 - 0.14, CZ); tambor.castShadow = true; scene.add(tambor);
  for (const z of [MZ0 + 0.045, MZ1 - 0.045]) caja(0.04, MY1 - MY0 - 0.12, 0.03, alu, MX1 - 0.03, (MY0 + MY1) / 2 - 0.05, z, 0.004);
  caja(0.04, 0.03, MZ1 - MZ0 - 0.1, alu, MX1 - 0.05, MY0 + 0.075, CZ, 0.004);       // el tirador de abajo
  // el peldaño trasero, los pilotos (rojo y ámbar) y la franja amarilla de los costados
  caja(0.3, 0.05, MZ1 - MZ0 - 0.3, alu, MX1 + 0.12, 0.42, CZ, 0.006);
  for (const z of [MZ0 + 0.18, MZ1 - 0.18]) {
    caja(0.03, 0.12, 0.2, new THREE.MeshStandardMaterial({ color: 0xb01010, emissive: 0x5a0000, roughness: 0.25 }), MX1 + 0.012, 0.86, z, 0.01);
    caja(0.03, 0.08, 0.2, new THREE.MeshStandardMaterial({ color: 0xe08a10, emissive: 0x4a2a00, roughness: 0.25 }), MX1 + 0.012, 0.73, z, 0.01);
  }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(wx, 0.16), new THREE.MeshStandardMaterial({ color: 0xd8d200, roughness: 0.5 })); f.position.set(xm, 1.2, CZ + s * (1.25 + 0.006)); f.rotation.y = s > 0 ? 0 : Math.PI; scene.add(f); }
  // la tira de LED del cofre y su luz (sin sombras)
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, MZ1 - MZ0 - 0.2), new THREE.MeshBasicMaterial({ color: 0xfff6e8 }));
  led.position.set(MX1 - 0.19, MY1 - 0.06, CZ); scene.add(led);
  LUZC = new THREE.PointLight(0xfff2e0, 1.7, 3.4, 2); LUZC.position.set(MX1 - 0.02, MY1 - 0.32, CZ); LUZC.castShadow = false; scene.add(LUZC);
  { const L2 = new THREE.PointLight(0xfff2e0, 0.9, 2.4, 2); L2.position.set(MX1 - 0.1, 1.2, CZ); L2.castShadow = false; scene.add(L2); }
  // los manómetros del panel (esfera blanca con escala y aguja)
  const esfera = () => { const c = lienzo(256, 256), x = c.getContext('2d'); x.fillStyle = '#f4f4f0'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill();
    x.strokeStyle = '#1b1d20'; for (let i = 0; i <= 20; i++) { const a = mx(Math.PI * 0.75, Math.PI * 2.25, i / 20); x.lineWidth = i % 5 ? 3 : 6; x.beginPath(); x.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); x.lineTo(128 + Math.cos(a) * (i % 5 ? 108 : 114), 128 + Math.sin(a) * (i % 5 ? 108 : 114)); x.stroke(); }
    x.fillStyle = '#c0201a'; x.beginPath(); x.arc(128, 128, 9, 0, TAU); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  W.agujas = [];
  for (const [z, a0] of [[CZ - 0.25, 0.9], [CZ + 0.25, 0.35]]) {
    const G = new THREE.Group(); G.position.set(MX0 + 0.04, 2.76, z); G.rotation.y = Math.PI / 2; scene.add(G);
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc8cbd0, metalness: 0.95, roughness: 0.25 })); aro.castShadow = true; G.add(aro);
    const cara = new THREE.Mesh(new THREE.CircleGeometry(0.074, 40), new THREE.MeshStandardMaterial({ map: esfera(), roughness: 0.35 })); cara.position.z = 0.0205; G.add(cara);
    const ag = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.06, 0.003), new THREE.MeshStandardMaterial({ color: 0xc0201a, roughness: 0.4 })); ag.geometry.translate(0, 0.026, 0); ag.position.z = 0.024; G.add(ag);
    W.agujas.push({ ag, a0 });
  }
}

// las válvulas (valvulas.js) en el cuerpo de bomba y su tubería; la colectora en la aspiración exterior
function valvulas() {
  VV = crearValvulas(); VV2 = crearValvulas();
  const X = V(1, 0, 0), Z = V(0, 0, 1), Y = UP;
  orientar(VV.mariposa.grupo, POS.cis, Z.clone().negate(), X);        // cisterna → bomba (−Z); el eje de la palanca hacia la cámara
  orientar(VV2.mariposa.grupo, POS.ext, Z.clone(), X);                // aspiración exterior → bomba (+Z)
  orientar(VV.bola.grupo, POS.bola, Z.clone().negate(), X);            // impulsión (hacia la salida −Z); el maneral, de frente
  orientar(VV.asiento.grupo, POS.asi, Z.clone(), Y);                   // impulsión (hacia la salida +Z); el volante arriba
  orientar(VV.clapeta.grupo, POS.cla, Z.clone().negate(), Y);          // bomba → retorno (−Z); la bisagra arriba
  orientar(VV.colectora.grupo, POS.col, X.clone().negate(), Y);       // su salida hacia la bomba (−X)
  for (const v of [VV.mariposa, VV2.mariposa, VV.bola, VV.asiento, VV.clapeta, VV.colectora]) scene.add(v.grupo);
  // la tubería (inox) y el cuerpo de la bomba (fundición gris)
  const inox = new THREE.MeshStandardMaterial({ color: 0xc2c7cd, metalness: 0.88, roughness: 0.3 });
  const fund = new THREE.MeshStandardMaterial({ color: 0x565b62, metalness: 0.6, roughness: 0.42 });
  const rojoV = new THREE.MeshStandardMaterial({ color: 0xab1e18, metalness: 0.25, roughness: 0.5 });
  const RC2 = 0.064, p = (y, z, x = XV) => V(x, y, z);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(RB, RB, 0.44, 48).rotateZ(Math.PI / 2), fund); b.position.copy(PC); b.castShadow = b.receiveShadow = true; scene.add(b);
    const tapa = new THREE.Mesh(new THREE.CylinderGeometry(RB + 0.025, RB + 0.025, 0.03, 48).rotateZ(Math.PI / 2), fund); tapa.position.copy(PC).add(V(0.235, 0, 0)); tapa.castShadow = true; scene.add(tapa);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10, t = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 6).rotateZ(Math.PI / 2), inox); t.position.copy(PC).add(V(0.255, Math.cos(a) * (RB + 0.008), Math.sin(a) * (RB + 0.008))); scene.add(t); }
    const ojo = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.05, 32).rotateZ(Math.PI / 2), fund); ojo.position.copy(PC).add(V(0.27, 0, 0)); ojo.castShadow = true; scene.add(ojo);
    W.bomba = PC.clone(); }
  // cisterna: del panel (x = MX0) a la mariposa y abajo a la bomba
  recto(p(2.45, CZ + 0.92, MX0 + 0.03), p(2.45, CZ + 0.92), RT, inox); codo(p(2.45, CZ + 0.92), RC2, inox);
  recto(p(2.45, CZ + 0.92), p(2.45, CZ + 0.75), RT, inox);
  recto(p(2.45, CZ + 0.25), p(2.45, CZ + 0.1), RT, inox); codo(p(2.45, CZ + 0.1), RC2, inox);
  recto(p(2.45, CZ + 0.1), p(1.9, CZ + 0.1), RT, inox);
  // clapeta: de la bomba arriba y al retorno (panel)
  recto(p(1.88, CZ - 0.12), p(2.45, CZ - 0.12), RT, inox); codo(p(2.45, CZ - 0.12), RC2, inox);
  recto(p(2.45, CZ - 0.12), p(2.45, CZ - 0.25), RT, inox);
  recto(p(2.45, CZ - 0.75), p(2.45, CZ - 0.92), RT, inox); codo(p(2.45, CZ - 0.92), RC2, inox);
  recto(p(2.45, CZ - 0.92), p(2.45, CZ - 0.92, MX0 + 0.03), RT, inox);
  // bola y asiento: de los costados de la bomba a sus salidas de 70 (racor con tapa) hacia atrás
  const tapaM = new THREE.MeshStandardMaterial({ color: 0x3a3b3d, roughness: 0.6, metalness: 0.5 });
  const salida = (z0, z1) => {
    recto(p(1.75, z0), p(1.75, z1), RT, inox); codo(p(1.75, z1), RC2, inox);
    recto(p(1.75, z1), p(1.75, z1, 1.9), RT, inox);
    const r = racor(70, false); orientaRacor(r, p(1.75, z1, 1.9), X, GB); scene.add(r);
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.035, 32).rotateZ(Math.PI / 2), tapaM); tp.position.copy(p(1.75, z1, 1.9 + 0.05 * KR(70) + 0.022)); tp.castShadow = true; scene.add(tp);
  };
  recto(p(1.75, CZ - 0.18), p(1.75, CZ - 0.25), RT, inox);
  salida(CZ - 0.75, CZ - 0.95);
  salida(CZ + 0.7, CZ + 0.95);
  // aspiración exterior: de la colectora (fuera) hacia dentro, a la mariposa y arriba a la bomba
  VV.colectora.grupo.updateMatrixWorld(true);
  W.colSal = aW(VV.colectora, VV.colectora.P.salida);
  recto(W.colSal, p(1.0, CZ - 0.55), RT, inox); codo(p(1.0, CZ - 0.55), RC2, inox);
  recto(p(1.0, CZ - 0.55), p(1.0, CZ - 0.45), RT, inox);
  recto(p(1.0, CZ + 0.05), p(1.0, CZ + 0.12), RT, inox); codo(p(1.0, CZ + 0.12), RC2, inox);
  recto(p(1.0, CZ + 0.12), p(1.6, CZ + 0.12), RT, inox);
  // una abrazadera que sujeta la tubería de la aspiración al suelo del cofre
  caja(0.05, 0.3, 0.05, rojoV, XV, MY0 + 0.21, CZ - 0.55, 0.005);
  // puntos del mundo para la cámara y los rótulos
  W.cis = POS.cis.clone(); W.ext = POS.ext.clone(); W.bola = POS.bola.clone(); W.asi = POS.asi.clone(); W.cla = POS.cla.clone(); W.col = POS.col.clone();
  const C = VV.colectora;
  W.rA = aW(C, C.P.racorA); W.dA = dW(C, C.P.dirA).normalize(); W.rB = aW(C, C.P.racorB); W.dB = dW(C, C.P.dirB).normalize();
}

// el hidrante (con la llave puesta) y las dos mangueras: la LLENA (del hidrante a la entrada A, redonda, late) y la SUELTA
// (de la entrada B a su punta, aplastada: no lleva agua; el racor abierto en el asfalto, mirando a +X)
function hidranteYMangueras() {
  HIDR = makeHidrante(); HIDR.G.position.copy(HID); HIDR.G.rotation.y = HROT; scene.add(HIDR.G); HIDR.G.updateMatrixWorld(true);
  W.salida = HIDR.G.localToWorld(HIDR.salida.cara.clone());
  W.dSal = HIDR.salida.d.clone().transformDirection(HIDR.G.matrixWorld).normalize();
  W.tuerca = HIDR.G.localToWorld(V(0, 0.985, 0));
  LLAVE = makeLlave(); LLAVE.position.copy(W.tuerca); scene.add(LLAVE);
  const tela = c => R.pbr('tela_traje', { color: c, rough: 0.8, rep: [1, 1], normal: 0.6, sinColor: true });
  MF = new Manguera(tela(0xf2f1ec), 70, { NS: 320, nombre: 'llena' });
  ML = new Manguera(tela(0xc2381c), 70, { NS: 260, nombre: 'suelta' }); ML.ESP = 0.07; ML.ESP2 = 0.15;
  scene.add(MF.mesh, ML.mesh);
  RC.f0 = racor(70); RC.f1 = racor(50); RC.l0 = racor(50); RC.l1 = racor(50);
  for (const r of Object.values(RC)) scene.add(r);
  // los recorridos (fijos): [x, z] en el suelo; [x, y, z] en el aire
  const kF = 0.05 * KR(70), kC = 0.05 * KR(50);
  const s0 = W.salida.clone().addScaledVector(W.dSal, kF), A = W.rA.clone().addScaledVector(W.dA, kC), B = W.rB.clone().addScaledVector(W.dB, kC);
  W.ptsF = [s0, s0.clone().addScaledVector(W.dSal, 0.2).add(V(0, -0.12, 0)), [11.55, 3.2], [11.25, 3.62], [10.7, 3.98], [9.9, 4.22], [9.0, 4.3], [8.2, 4.27],
    [7.2, 4.22], [6.2, 4.18], [5.2, 4.16], [4.45, 4.2], V(3.98, 0.12, 4.29), V(3.55, 0.5, 4.44), A.clone().addScaledVector(W.dA, 0.3).add(V(0, -0.08, 0)), A];
  W.punta = V(8.62, 0.054, 4.75);
  W.ptsL = [B, B.clone().addScaledVector(W.dB, 0.3).add(V(0, -0.1, 0)), V(3.5, 0.5, 5.36), V(3.92, 0.09, 5.5), [4.5, 5.56], [5.4, 5.42], [6.4, 5.15], [7.3, 4.92],
    [7.95, 4.79], V(8.3, 0.03, 4.75), W.punta];
  ponerMangueras(0);
}
// la llena «late»: una onda de presión que corre hacia la bomba; la suelta, plana (sin agua)
function ponerMangueras(t) {
  MF.set(W.ptsF, (s, L) => 0.9 + 0.1 * (0.5 + 0.5 * Math.sin(s * 4.2 - t * 9.0)));
  ML.set(W.ptsL, () => 0.2);
  orientaRacor(RC.f0, MF.ini.p, MF.ini.d, GB); orientaRacor(RC.f1, MF.fin.p, MF.fin.d, GB);
  orientaRacor(RC.l0, ML.ini.p, ML.ini.d, GB); orientaRacor(RC.l1, ML.fin.p, ML.fin.d, GB);
}

// ------------------------------------------------------------------ las personas
async function personas() {
  await R.cargarCuerpos();
  BH = R.bombero({ cuerpo: 'hombre', visera: false });                       // en el hidrante, con la llave
  BC = R.bombero({ cuerpo: 'hombre_alto', casco: 0xd9d6cf });                // trae un rollo de manguera al hombro por la acera
  BA = R.bombero({ cuerpo: 'hombre_ancho', era: false, visera: false });     // por la calzada, al otro lado de la autobomba
  BP = R.bombero({ cuerpo: 'hombre', era: false, visera: false, casco: 0xd9d6cf });   // el del móvil
  for (const P of [BH, BC, BA, BP]) { scene.add(P.G); P.posar('depie'); }
  // el rollo de manguera: en las caras, la espiral de la manguera enrollada y el hueco del centro (antes era un disco liso)
  const rolloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#cfc8b6'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2a2622'; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill();
    g.strokeStyle = 'rgba(58,50,42,0.6)'; g.lineWidth = 2.4; g.beginPath();
    for (let a = 0; a < Math.PI * 18; a += 0.04) { const r = 32 + a * 1.68; g.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); }
    g.stroke(); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; })();
  const rolloCara = new THREE.MeshStandardMaterial({ map: rolloTex, roughness: 0.85 });
  ROLLO = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1).rotateZ(Math.PI / 2), [new THREE.MeshStandardMaterial({ color: 0xc9c2b0, roughness: 0.8 }), rolloCara, rolloCara]);
  ROLLO.castShadow = true; scene.add(ROLLO);
  // vecinos en la acera, detrás del cordón: miran la autobomba, las mangueras, al bombero
  const C = [
    [5.25, 0.72, 'movil', 31, { cuerpo: 'mujer', pelo_largo: true }],
    [6.55, 0.95, 'señalando', 42, { arriba: 0x8a2f2a }],
    [7.75, 0.62, 'brazos_cruzados', 53, { abrigo: true }],
    [9.05, 0.9, 'manos_bolsillos', 64, { cuerpo: 'mujer' }],
  ];
  C.forEach(([x, z, pose, seed, o], i) => {
    const P = R.curioso({ seed, ...o }); P.G.position.set(x, hP(x, z), z); scene.add(P.G);
    P.G.rotation.y = Math.atan2(3.0 - x, 4.8 - z) + (i % 2 ? 0.15 : -0.1);
    P.G.updateMatrixWorld(true);
    const opc = {};
    if (pose === 'señalando') { const d = P.mesh.worldToLocal(V(2.6, 1.0, 4.8)).sub(V(0, 1.45, 0)).normalize(); opc.hacia = d; }
    P.vida = { pose, opc, x, z, yaw: P.G.rotation.y, seed, i };
    CUR.push(P);
  });
}
const cabezaDe = P => P.G.position.clone().add(V(0, P.info.H * 0.93, 0));
// BH: de pie junto al hidrante, las manos en la cruceta de la llave; la mueve un poco y mira la manguera y la autobomba
const BH_P = HID.clone().add(V(0.5 * Math.sin(-1.1 + Math.PI), 0, 0.5 * Math.cos(-1.1 + Math.PI)));
function animBH(t) {
  const yaw = Math.atan2(HID.x - BH_P.x, HID.z - BH_P.z);
  BH.G.position.set(BH_P.x, hP(BH_P.x, BH_P.z), BH_P.z); BH.G.rotation.y = yaw; BH.G.updateMatrixWorld(true);
  const giro = 0.18 * Math.sin(t * 0.55) * sm(0, 1, Math.sin(t * 0.21 + 0.6));
  LLAVE.rotation.y = yaw + giro;
  const c = W.tuerca.clone().add(V(0, 0.33, 0)).addScaledVector(V(Math.sin(yaw), 0, Math.cos(yaw)), -0.06);
  BH.posar('sujetar', { manos: BH.mesh.worldToLocal(c), ancho: 0.3 });
  const mira = Math.sin(t * 0.4 + 0.3) > 0.2 ? MF.punto(4.5) : V(2.2, 1.2, 5.0);
  BH.vivo(t, { k: 0.8, seed: 4, mirar: mira, kMirar: 1 });
}
// BC: trae un rollo al hombro por la acera (z ≈ 2), hacia el hidrante; luego lo deja en el suelo y mira la manguera
const BC_R = () => [{ t: -9, x: -3.2, z: 2.0 }, { t: -0.8, x: -3.2, z: 2.0 }, { t: TL.bc1, x: 9.55, z: 2.05 }, { t: 99, x: 9.55, z: 2.05 }];
function animBC(t) {
  const lleva = t < TL.bc1 + 0.25;
  R.recorrido(BC, BC_R(), t, { mirar: lleva ? null : MF.punto(6.0), kMirar: 1, seed: 7, vivo: 1, pose: () => (lleva ? ['hombro'] : ['depie']) });
  BC.G.position.y = hP(BC.G.position.x, BC.G.position.z);
  BC.G.updateMatrixWorld(true); BC.mesh.updateMatrixWorld(true);
  if (lleva && BC.rollo) { const c = BC.aMundo(BC.rollo.c), e = BC.rollo.eje.clone().transformDirection(BC.mesh.matrixWorld); ROLLO.position.copy(c); ROLLO.quaternion.setFromUnitVectors(V(1, 0, 0), e); ROLLO.scale.set(BC.rollo.ancho, BC.rollo.r, BC.rollo.r); }
  else { const p = BC.G.localToWorld(V(0.42, 0, 0.3)); ROLLO.position.set(p.x, hP(p.x, p.z) + 0.25, p.z); ROLLO.quaternion.setFromAxisAngle(UP, BC.G.rotation.y + Math.PI / 2); ROLLO.scale.set(0.09, 0.25, 0.25); }
}
// BA: baja por la calzada, al otro lado de la autobomba, hasta su costado; allí mira el cuerpo de bomba y las mangueras
const BA_R = () => [{ t: -9, x: 12.0, z: 10.6 }, { t: -2.5, x: 12.0, z: 10.6 }, { t: TL.ba1 - 2.6, x: 2.4, z: 10.35 }, { t: TL.ba1, x: 0.3, z: 7.55 }, { t: 99, x: 0.3, z: 7.55 }];
function animBA(t) {
  const anda = t < TL.ba1 + 0.2;
  R.recorrido(BA, BA_R(), t, { mirar: anda ? null : (Math.sin(t * 0.33) > 0 ? V(2.6, 1.0, 4.9) : V(6.0, 0.4, 4.6)), kMirar: 1, seed: 11, vivo: 1, pose: () => (anda ? null : ['brazos_cruzados']) });
  BA.G.position.y = 0;
}
// BP: llega por la acera desde detrás de la autobomba, se para de cara a la calzada y enseña el móvil con la mano derecha,
// a un lado del cuerpo (la izquierda, suelta). El móvil va por delante de la mano: la pantalla, siempre entera.
const BP_A = V(-1.6, 0, 2.0), BP_F = V(4.3, 0, 2.0);
function animBP(t) {
  const ruta = [{ t: -9, x: BP_A.x, z: BP_A.z }, { t: TL.bp0, x: BP_A.x, z: BP_A.z }, { t: TL.bp1, x: BP_F.x, z: BP_F.z }, { t: 99, x: BP_F.x, z: BP_F.z }];
  if (t < TL.bp1 + 0.05) { R.recorrido(BP, ruta, t, { mirar: null, kMirar: 1, seed: 21, vivo: 1 }); BP.G.position.y = hP(BP.G.position.x, BP.G.position.z); PH.group.visible = false; return; }
  const kg = e2(pr(t, TL.bp1, 0.55));
  BP.G.position.set(BP_F.x, hP(BP_F.x, BP_F.z), BP_F.z); BP.G.rotation.y = angMix(Math.atan2(BP_F.x - BP_A.x, BP_F.z - BP_A.z), W.yawBP, kg); BP.G.updateMatrixWorld(true);
  const kp = e3(pr(t, TL.ph0, 0.6));
  BP.posar('depie');
  const mano = V(mx(-0.22, -0.4, kp), mx(0.9, 1.36, kp) + 0.012 * Math.sin(t * 1.3), mx(0.08, 0.3, kp));
  BP.ik('R', mano); BP.puño('R', 0.8); BP._ikManos = [['R', mano]]; BP._libres = ['L'];
  BP.vivo(t, { k: 0.45, seed: 21, mirar: PH.group.position.clone(), kMirar: 0.35 * kp });
  BP.G.updateMatrixWorld(true); BP.mesh.updateMatrixWorld(true);
  const wr = BP.bone['wrist.R'].getWorldPosition(V()), fw = V(Math.sin(BP.G.rotation.y), 0, Math.cos(BP.G.rotation.y));
  const c = wr.clone().add(V(0, 0.118, 0)).addScaledVector(fw, 0.035);
  PH.group.visible = kp > 0.02;
  PH.group.position.copy(c);
  PH.group.lookAt(cam.position.clone().lerp(c.clone().addScaledVector(fw, 3), 1 - kp));
  PH.group.rotateX(mx(-0.6, 0.0, kp)); PH.group.rotateZ(0.02 * Math.sin(t * 0.8));
  PH.group.updateMatrixWorld(true);
}
function mirarCur(i, t) {
  const S = [
    [-9, () => (i % 2 ? V(2.6, 1.0, 4.9) : MF.punto(5 + i))],
    [3.0 + 0.3 * i, () => (i === 1 ? cabezaDe(BC) : V(2.6, 1.2, 5.0))],
    [TL.bc1 - 0.5 + 0.3 * i, () => (i % 2 ? cabezaDe(BC) : W.punta.clone())],
    [T.clave + 0.4 * i, () => (i === 2 ? cabezaDe(BH) : V(1.9, 1.8, 5.2))],
    [TL.bp0 + 1.0 + 0.4 * i, () => cabezaDe(BP)],
  ];
  let k = 0; while (k + 1 < S.length && S[k + 1][0] <= t) k++;
  const b = S[k][1](), u = k > 0 ? sm(S[k][0], S[k][0] + 0.55, t) : 1;
  return u >= 1 ? b : S[k - 1][1]().lerp(b, u);
}
function animCur(t) {
  CUR.forEach(P => {
    const v = P.vida, m = mirarCur(v.i, t);
    P.G.position.set(v.x, hP(v.x, v.z), v.z);
    P.G.rotation.y = v.pose === 'movil' ? angMix(v.yaw, Math.atan2(m.x - v.x, m.z - v.z), 0.75) : v.yaw;
    P.posar(v.pose, { ...v.opc });
    P.vivo(t, { seed: v.seed, mirar: m, kMirar: 0.9 });
  });
}
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere();
function sombrasGente() {
  for (const P of [BH, BC, BA, BP, ...CUR]) {
    _sp.center.setFromMatrixPosition(P.G.matrixWorld); _sp.center.y += 0.9; _sp.radius = 4.0;
    const on = _fr.intersectsSphere(_sp); _sp.radius = 1.4; const ve = on && _fr.intersectsSphere(_sp);
    P.G.visible = on;
    P.G.traverse(o => { if (o.isMesh) { if (o.userData.cs0 === undefined) o.userData.cs0 = o.castShadow; o.castShadow = on && o.userData.cs0; o.layers.set(ve ? 0 : 2); } });
  }
}

// ------------------------------------------------------------------ tiempos (todo colgado de las cues)
let T = {}, TL = {}, KEYS = [], LIN = null;
const nrm = w => w.toLowerCase().normalize('NFC').replace(/[^0-9a-záéíóúñü]/g, '');
function wt(l, w, k = 1, def = 0) { if (!LIN || !LIN[l - 1]) return def; let c = 0; for (const x of LIN[l - 1].words) if (nrm(x.w) === nrm(w) && ++c === k) return x.start - 0.03; return def; }
function setupTimes() {
  T = { ...CUE, end: END };
  TL.bc1 = T.hay + 0.4;                                        // el del rollo llega junto al cordón
  TL.ba1 = T.escapa + 3.0;                                     // el del otro lado llega al costado de la autobomba
  TL.bp0 = T.bifurcacion - 0.6;                                // el del móvil sale de detrás de la autobomba
  TL.bp1 = Math.max(TL.bp0 + 3.6, T.necesitas - 1.0);          // y se para
  TL.ph0 = T.necesitas - 0.45;                                 // sube el móvil
  TL.tema = T.temario - 0.05;                                  // dentro del móvil: el tema de las válvulas
  TL.placa = T.elite - 0.3;
  W.yawBP = -0.08;
  const fw = V(Math.sin(W.yawBP), 0, Math.cos(W.yawBP));
  W.movil = BP_F.clone().add(V(0, hP(BP_F.x, BP_F.z) + 1.25, 0)).addScaledVector(fw, 0.36);
  KEYS = keysCamara(T, TL, { V, W, altoMovil: PH_H * PH_S });
  // dónde queda de verdad el móvil en sus manos (con la cámara ya en su sitio): ahí apunta la cámara al final
  for (let i = 0; i < 2; i++) { const tm = TL.ph0 + 1.4, v = camVec(tm); cam.position.set(v[0], v[1], v[2]); animBP(tm); W.movil = PH.group.position.clone(); KEYS = keysCamara(T, TL, { V, W, altoMovil: PH_H * PH_S }); }
}

// las válvulas en el tiempo (rampas de ≥ 0,15 s cuando cambia k con agua)
const rx = (t, a, b) => sm(a - 0.15, a + 0.25, t) * (1 - sm(b - 0.3, b, t));
function animValvulas(t) {
  // 1/4 · mariposas: rayos X; ¼ de vuelta (rápida) al oír «cuarto de vuelta»; luego pasa el agua
  { const r = rx(t, T.mariposa + 0.1, T.bola - 0.1), k = e3(pr(t, T.cuarto - 0.05, 0.32)), f = sm(T.cuarto + 0.15, T.cuarto + 0.5, t);
    for (const m of [VV.mariposa, VV2.mariposa]) { m.rayos(r); m.set(k); m.agua(f); } }
  // 2/4 · bola: cerrada (maneral perpendicular, arriba); ¼ de vuelta: en línea, abierta; perpendicular otra vez: cerrada
  { const r = rx(t, T.bola + 0.05, T.asiento - 0.1);
    const k = e3(pr(t, T.cuarto2 - 0.05, 0.3)) * (1 - e3(pr(t, T.perpendicular - 0.05, 0.3)));
    VV.bola.rayos(r); VV.bola.set(k); VV.bola.agua(sm(T.bola + 0.2, T.bola + 0.5, t)); }
  // 3/4 · asiento: el volante da vueltas y el husillo sube despacio (apertura lenta) y vuelve a bajar despacio (cierre lento)
  { const r = rx(t, T.asiento + 0.05, T.clapeta - 0.1);
    const k = sm(T.husillo - 0.2, T.apertura + 0.25, t) * (1 - 0.75 * sm(T.apertura + 0.45, T.clapeta - 0.15, t));
    VV.asiento.rayos(r); VV.asiento.set(k); VV.asiento.agua(sm(T.asiento + 0.2, T.asiento + 0.5, t)); }
  // 4/4 · clapeta: el agua la abre; al intentar volver, se cierra contra su asiento y el agua rebota
  { const r = rx(t, T.clapeta + 0.05, T.bifurcacion - 0.15);
    const vuelve = sm(T.solo - 0.05, T.solo + 0.25, t);
    const k = sm(T.abre - 0.15, T.abre + 0.15, t) * (1 - sm(T.solo - 0.05, T.solo + 0.15, t));
    VV.clapeta.rayos(r); VV.clapeta.set(k); VV.clapeta.agua(mx(sm(T.abre - 0.25, T.abre, t), -1, vuelve)); }
  // la colectora: abierta en A (entra el agua del hidrante), cerrada en B (el agua intenta salir por la suelta y choca)
  { const r = rx(t, T.bifurcacion + 0.25, T.necesitas - 0.1);
    const kA = sm(T.colectora - 0.25, T.colectora + 0.05, t), fA = sm(T.colectora - 0.1, T.colectora + 0.2, t), fB = -sm(T.tipo - 0.1, T.tipo + 0.2, t);
    VV.colectora.rayos(r); VV.colectora.set(kA, 0); VV.colectora.agua(fA, fB); }
  VV.update(t); VV2.update(t);
  for (const a of W.agujas) a.ag.rotation.z = -(a.a0 + 0.02 * Math.sin(t * 3.1 + a.a0 * 5));
}

// ------------------------------------------------------------------ la cámara
function hermite(t, get) {
  const K = KEYS, n = K.length;
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, u = (t - t0) / h;
  const sl = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return get(K[b]).clone().sub(get(K[a])).multiplyScalar(1 / (K[b][0] - K[a][0])); };
  const p0 = get(K[i]), p1 = get(K[i + 1]), m0 = sl(i).multiplyScalar(h), m1 = sl(i + 1).multiplyScalar(h);
  if (u < 0) return p0.clone().addScaledVector(m0, u);
  if (u > 1) return p1.clone().addScaledVector(m1, u - 1);
  const u2 = u * u, u3 = u2 * u;
  return p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(m0, u3 - 2 * u2 + u).addScaledVector(p1, -2 * u3 + 3 * u2).addScaledVector(m1, u3 - u2);
}
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
function camVec(t) {
  const P = hermite(t, k => k[1]), Fo = hermite(t, k => k[2]), s = hermite(t, k => V(k[3], k[4], 0));
  const v = apunta(P, Fo, s.x, s.y), u = hermite(t, k => k[5] || UP);
  v.push(u.x, u.y, u.z); return v;
}

// ------------------------------------------------------------------ la pantalla del móvil: el temario y, dentro, el tema
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function cabecera(x, titulo, dcha) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 56, SCR_W, 84);
  T2(x, titulo, 36, 112, 50, '#fff', 'left');
  if (dcha) T2(x, dcha, SCR_W - 34, 108, 26, 'rgba(255,255,255,0.75)', 'right', 'Inter', 700);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 138, SCR_W, 2);
}
function barraEstado(x) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SCR_W, 56);
  T2(x, '9:41', 44, 36, 24, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(SCR_W - 120 + i * 10, 33 - i * 4, 7, 7 + i * 4);
  rrx(x, SCR_W - 72, 18, 40, 20, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(SCR_W - 69, 21, 29, 14);
}
// 1 · el índice: TODO EL TEMARIO (filas genéricas; la de BOMBAS · VÁLVULAS, marcada)
function pantallaIndice(x, ox, t) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#f4f4f2'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  T2(x, 'TODO EL TEMARIO', 36, 232, 70, '#121417', 'left');
  T2(x, 'EN UN SOLO SITIO', 36, 290, 44, '#8a8f96', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(36, 308, 140, 6);
  for (let i = 0; i < 8; i++) {
    const y = 344 + i * 112, es = i === 3, k = pr(t, TL.ph0 + 0.25 + i * 0.06, 0.25); if (k <= 0) continue;
    x.save(); x.globalAlpha = k;
    rrx(x, 28, y, SCR_W - 56, 96, 16); x.fillStyle = es ? '#fff3e8' : '#ffffff'; x.fill(); x.lineWidth = es ? 4 : 2; x.strokeStyle = es ? '#FF7A1A' : 'rgba(0,0,0,0.08)'; x.stroke();
    T2(x, `TEMA ${String(i + 1).padStart(2, '0')}`, 52, y + 62, 36, es ? '#FF7A1A' : '#8a8f96', 'left');
    if (es) T2(x, 'BOMBAS · VÁLVULAS', 206, y + 64, 42, '#121417', 'left');
    else { x.fillStyle = 'rgba(18,20,23,0.12)'; rrx(x, 206, y + 32, 150 + 120 * rnd(i * 3.1), 14, 7); x.fill(); rrx(x, 206, y + 58, 90 + 90 * rnd(i * 7.3), 10, 5); x.fill(); }
    x.restore();
  }
  const kt = pr(t, TL.tema - 0.3, 0.35);
  if (kt > 0 && kt < 1) { x.beginPath(); x.arc(SCR_W * 0.55, 344 + 3 * 112 + 48, 20 + 60 * kt, 0, TAU); x.fillStyle = `rgba(255,122,26,${0.4 * (1 - kt)})`; x.fill(); }
  cabecera(x, 'TEMARIO ÉLITE', 'TEMAS');
  x.restore();
}
// 2 · la página: los cuatro tipos (lo de la ficha) y la colectora
const PUNTOS = [['MARIPOSA', '¼ DE VUELTA · RÁPIDA'], ['BOLA', 'MANERAL: EN LÍNEA ABIERTA'], ['ASIENTO', 'VOLANTE · APERTURA LENTA'], ['CLAPETA', 'UN SOLO SENTIDO']];
function pantallaPagina(x, ox, t) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#2a2d33'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  const X0 = 16, Y0 = 154, Wp = SCR_W - 32, Hp = SCR_H - 170;
  x.fillStyle = '#ffffff'; x.fillRect(X0, Y0, Wp, Hp);
  T2(x, 'ÉLITE BOMBEROS · TEMA: BOMBAS', X0 + 24, Y0 + 44, 28, '#8a8f96', 'left');
  T2(x, 'TIPOS DE VÁLVULAS', X0 + 24, Y0 + 110, 64, '#121417', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(X0 + 24, Y0 + 124, 156, 6);
  PUNTOS.forEach(([a, b], i) => {
    const k = pr(t, TL.tema + 0.25 + i * 0.08, 0.25); if (k <= 0) return;
    x.save(); x.globalAlpha = k; const y = Y0 + 190 + i * 158;
    x.beginPath(); x.arc(X0 + 50, y + 34, 26, 0, TAU); x.fillStyle = '#E5483B'; x.fill(); T2(x, String(i + 1), X0 + 50, y + 50, 40, '#fff');
    T2(x, a, X0 + 92, y + 50, 56, '#121417', 'left'); T2(x, b, X0 + 92, y + 98, 36, '#4a4f56', 'left');
    x.restore();
  });
  { const k = pr(t, TL.tema + 0.6, 0.3); if (k > 0) { x.save(); x.globalAlpha = k; const y = Y0 + 190 + 4 * 158;
    rrx(x, X0 + 14, y - 10, Wp - 28, 122, 14); x.fillStyle = '#eaf7ef'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1aa35a'; x.stroke();
    T2(x, 'COLECTORA: ANTIRRETORNO ✓', X0 + 34, y + 44, 42, '#0b7a43', 'left'); T2(x, 'ENTRA, PERO NO VUELVE', X0 + 34, y + 92, 34, '#0b7a43', 'left'); x.restore(); } }
  cabecera(x, 'TEMARIO ÉLITE', 'PDF');
  x.restore();
}
function pintarPantalla(t) {
  const x = PH.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const kg = e3(pr(t, TL.tema, 0.45));
  if (kg < 1) pantallaIndice(x, -SCR_W * 0.25 * kg, t);
  if (kg > 0) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(SCR_W * (1 - kg) - 18, 56, 18, SCR_H); pantallaPagina(x, SCR_W * (1 - kg), t); }
  barraEstado(x);
  PH.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ fotograma
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
const _m = new THREE.Matrix4();
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, TL, W })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]);
  const upv = v.length > 9 ? V(v[7], v[8], v[9]).normalize() : V(0, 1, 0);
  _m.lookAt(cam.position, V(v[3], v[4], v[5]), upv); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.near = cam.position.y < 0.3 ? 0.01 : 0.03; cam.far = 400;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  cam.layers.set(0); if (!soloModulo()) cam.layers.enable(1);
  ponerMangueras(t);
  animValvulas(t);
  animBH(t); animBC(t); animBA(t); animBP(t); animCur(t);
  for (const P of [BH, BC, BA, BP, ...CUR]) P.G.updateMatrixWorld(true);
  sombrasGente();
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); });
  if (PH.group.visible) pintarPantalla(t);
  cam.updateMatrixWorld(true);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
const TY = 1480;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function bloque(t, a, renglones, o = {}) {
  if (a <= 0.01) return null;
  g.save(); g.globalAlpha = cl(a);
  const L = renglones.map(rg => { g.font = `400 ${rg.px}px Bebas`; const sp = g.measureText(' ').width, ws = rg.w.map(([p]) => g.measureText(p).width); return { ...rg, sp, ws, W: ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1) }; });
  const Wm = Math.max(...L.map(l => l.W)), es = Wm > 940 ? 940 / Wm : 1;
  const lh = L.map(l => l.px * 1.12 * es), h = lh.reduce((p, q) => p + q, 0) + 30 * es, w = Wm * es + 76;
  const y = o.top !== undefined ? o.top + h / 2 : o.y;
  const t0 = o.t0 ?? Math.min(...renglones.flatMap(rg => rg.w.map(q => q[1])));
  const s = 0.9 + 0.1 * bk(pr(t, t0, 0.35)); g.translate(o.x ?? 540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  if (o.borde) { g.lineWidth = 5; g.strokeStyle = o.borde; g.stroke(); }
  let yy = -h / 2 + 15 * es;
  L.forEach((l, j) => {
    const px = l.px * es, base = yy + px * 0.92; let x = -l.W * es / 2;
    l.w.forEach(([p, tp], i) => {
      const k = pr(t, tp, 0.16), ww = l.ws[i] * es;
      if (k > 0) { g.save(); g.globalAlpha *= k; const kk = l.key && l.key.includes(p), col = kk ? l.kcol : l.col;
        txt(p, x, base + (1 - e2(k)) * 12, px, col, 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, base + px * 0.14, ww, 8); } g.restore(); }
      x += ww + l.sp * es;
    });
    yy += lh[j];
  });
  g.restore();
  return { y0: y - h / 2, y1: y + h / 2 };
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function cruz(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, -13); g.lineTo(13, 13); g.moveTo(13, -13); g.lineTo(-13, 13); g.stroke(); g.restore(); }
// un rótulo con su raya hasta el punto (del mundo o de la pantalla); la caja entre ymin y ymax
function rotulo(a, world, dx, dy, w, h, dibuja, ymax = 1400, ymin = 880) {
  if (a <= 0.01 || !world) return null;
  let p = world.isVector3 ? proj(world) : world; if (!p.ok) return null;
  const bx = cl(p.x + dx, w / 2 + 26, W2 - w / 2 - 26), by = cl(p.y + dy, ymin + h / 2, ymax - h / 2);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  if (p.y < ymin - 10 && by > p.y) { const s = (ymin - 10 - p.y) / (by - p.y); p = { x: p.x + (bx - p.x) * s, y: ymin - 10 }; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); }
  else { g.beginPath(); g.arc(p.x, p.y, 22, 0, 7); g.stroke(); }
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 24, p.y + Math.sin(ang) * 24); g.lineTo(bx, by); g.stroke(); }
  g.translate(bx, by); dibuja(); g.restore(); return { x: bx, y: by };
}
function pastilla(x, y, texto, col, colT = '#0A0C10', px = 50) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56, h = px * 1.3; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = col; g.fill(); txt(texto, x, y + px * 0.36, px, colT, 400, 'center', 'Bebas'); }
function cara(letra, nombre, col, k = 1, px = 60) {
  g.save(); g.scale(mx(0.7, 1, bk(k)), mx(0.7, 1, bk(k)));
  g.font = `400 ${px}px Bebas`; const tw = g.measureText(nombre).width, w = tw + 160, h = px * 1.5;
  rr(-w / 2, -h / 2, w, h, 26); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 54, 0, 36, 0, TAU); g.fillStyle = col; g.fill(); txt(letra, -w / 2 + 54, 18, 48, '#0A0C10', 400, 'center', 'Bebas');
  txt(nombre, -w / 2 + 106, px * 0.36, px, '#FFFFFF', 400, 'left', 'Bebas');
  g.restore();
}
function chip(texto, col, px = 56) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 60, h = px * 1.45; rr(-w / 2, -h / 2, w, h, 20); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); }
// las flechas fantasma: el agua que «saldría» por la suelta (raya discontinua que corre, puntas de flecha y una «?»)
function fantasma(t, a) {
  if (a <= 0.01) return;
  const P = [];
  for (let s = 0.12; s <= ML.L - 0.05; s += 0.08) { const q = proj(ML.punto(s).add(V(0, 0.09, 0))); if (q.ok && q.x > -80 && q.x < W2 + 80 && q.y > 470 && q.y < 1700) P.push(q); else if (P.length) break; }
  if (P.length < 3) return;
  g.save(); g.globalAlpha = cl(a) * (0.72 + 0.18 * Math.sin(t * 6));
  g.strokeStyle = CYAN2; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash([26, 22]); g.lineDashOffset = -t * 90;
  g.beginPath(); g.moveTo(P[0].x, P[0].y); for (const q of P) g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([]);
  let acc = 0; const paso = 150, fase = (t * 120) % paso;
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y), a0 = acc; acc += d;
    for (let s = Math.ceil((a0 - fase) / paso) * paso + fase; s < acc; s += paso) {
      if (s < 60) continue; const u = (s - a0) / Math.max(1e-6, d), x = mx(P[i - 1].x, P[i].x, u), y = mx(P[i - 1].y, P[i].y, u), an = Math.atan2(P[i].y - P[i - 1].y, P[i].x - P[i - 1].x);
      g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = CYAN2; g.beginPath(); g.moveTo(22, 0); g.lineTo(-14, -18); g.lineTo(-6, 0); g.lineTo(-14, 18); g.closePath(); g.fill(); g.restore();
    }
  }
  const f = P[P.length - 1], kq = bk(pr(t, T.agua - 0.1, 0.4));
  g.save(); g.translate(cl(f.x, 90, W2 - 90), cl(f.y, 560, 1600)); g.scale(kq, kq);
  g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 6; g.strokeStyle = CYAN2; g.stroke();
  txt('?', 0, 32, 96, CYAN2, 400, 'center', 'Bebas'); g.restore();
  g.restore();
}
// «20 LIBROS ✕» / «5 ACADEMIAS ✕»: tarjeta con el texto y una raya roja que lo tacha
function tachado(t, y, texto, t0, px = 72) {
  const a = pr(t, t0 - 0.08, 0.22) * (1 - sm(TL.placa - 0.15, TL.placa + 0.1, t)); if (a <= 0.01) return;
  g.save(); g.globalAlpha = a; const s = mx(0.75, 1, bk(pr(t, t0 - 0.08, 0.4))); g.translate(540, y); g.scale(s, s);
  g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 170, h = px * 1.4;
  rr(-w / 2, -h / 2, w, h, 24); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5; g.strokeStyle = RED2; g.stroke();
  txt(texto, -w / 2 + 40, px * 0.36, px, '#FFFFFF', 400, 'left', 'Bebas');
  const kx = e2(pr(t, t0 + 0.12, 0.25));
  if (kx > 0) { g.strokeStyle = RED2; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w / 2 + 30, 4); g.lineTo(-w / 2 + 30 + (tw + 20) * kx, -4); g.stroke(); cruz(w / 2 - 58, 0, 1.2 * kx, RED2); }
  g.restore();
}
function placa(t) {
  const a = pr(t, TL.placa, 0.3); if (a <= 0) return;
  const s = mx(0.6, 1, bk(pr(t, TL.placa, 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, 566); g.scale(s, s);
  let px = 132; g.font = `400 ${px}px Bebas`; let tw = g.measureText('ÉLITE BOMBEROS').width;
  if (tw > 860) { px = Math.floor(px * 860 / tw); g.font = `400 ${px}px Bebas`; tw = g.measureText('ÉLITE BOMBEROS').width; }
  const pw = tw + 110, ph = px * 1.42;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  const t1 = T.temario - 0.08;
  bloque(t, pr(t, wt(9, 'todo', 1, t1 - 0.25) - 0.1, 0.25), [{ px: 62, col: '#FFFFFF', key: ['TEMARIO'], kcol: GOLD2, w: [['TODO', wt(9, 'todo', 1, t1 - 0.25) - 0.06], ['EL', wt(9, 'el', 1, t1 - 0.12) - 0.06], ['TEMARIO', t1]] }], { y: 770 });
  const kp = pr(t, T.precio - 0.08, 0.3);
  if (kp > 0) { g.save(); g.globalAlpha = kp; const s2 = mx(0.7, 1, bk(pr(t, T.precio - 0.08, 0.45))); g.translate(540, 940); g.scale(s2, s2); pastilla(0, 0, '75 €', '#FFFFFF', '#0A0C10', 76); g.restore(); }
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    const C = VV.colectora;
    // 1 · el gancho: dos mangueras llegan a la bomba; una trae agua, la otra está suelta
    bloque(t, win(t, T.dos - 0.05, T.escapa - 0.15), [
      { px: 96, col: '#FFFFFF', key: ['MANGUERAS'], kcol: CYAN2, w: [['DOS', T.dos], ['MANGUERAS', T.mangueras - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['BOMBA'], kcol: GOLD2, w: [['LLEGAN', wt(1, 'llegan', 1, T.bomba - 0.75) - 0.06], ['A', wt(1, 'a', 1, T.bomba - 0.4) - 0.06], ['LA', wt(1, 'la', 1, T.bomba - 0.2) - 0.06], ['BOMBA', T.bomba - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['SUELTA'], kcol: RED2, w: [['Y', wt(1, 'y', 1, T.suelta - 0.95) - 0.06], ['UNA', wt(1, 'una', 1, T.suelta - 0.75) - 0.06], ['ESTÁ', wt(1, 'está', 1, T.suelta - 0.35) - 0.06], ['SUELTA', T.suelta - 0.06]] }], { top: 1450 });
    rotulo(win(t, T.bomba - 0.1, T.escapa - 0.1), MF.punto(MF.L - 1.6), 230, 150, 420, 92, () => chip('💧 TRAE AGUA', CYAN2, 58), 1420, 900);
    rotulo(win(t, T.suelta - 0.1, T.escapa - 0.1), ML.punto(1.35), -210, 190, 340, 92, () => chip('SUELTA', RED2, 60), 1420, 900);
    // 2 · la pregunta; sí / no; comenta
    bloque(t, win(t, T.escapa - 0.2, T.comenta - 0.1), [
      { px: 104, col: '#FFFFFF', key: ['AGUA?'], kcol: CYAN2, w: [['¿SE', wt(2, 'se', 1, T.escapa - 0.15) - 0.06], ['ESCAPA', T.escapa - 0.06], ['EL', wt(2, 'el', 1, T.agua - 0.15) - 0.06], ['AGUA?', T.agua - 0.06]] }], { top: 472 });
    fantasma(t, win(t, T.escapa - 0.05, T.clave - 0.1));
    { const fin = 1 - sm(T.clave - 0.2, T.clave + 0.1, t), kS = pr(t, T.si - 0.06, 0.3), kN = pr(t, T.no - 0.06, 0.3);
      if (kS * fin > 0.01) { g.save(); g.globalAlpha = kS * fin; g.translate(540, TY); cara('SÍ', 'SE ESCAPA', RED2, kS, 70); g.restore(); }
      if (kN * fin > 0.01) { g.save(); g.globalAlpha = kN * fin; g.translate(540, TY + 140); cara('NO', 'SE ESCAPA', GOLD2, kN, 70); g.restore(); } }
    bloque(t, win(t, T.comenta - 0.1, T.clave - 0.1), [
      { px: 96, col: '#FFFFFF', key: ['SÍ', 'NO'], kcol: GOLD2, w: [['💬', T.comenta - 0.1], ['COMENTA', T.comenta - 0.08], ['SÍ', T.si - 0.06], ['O', wt(2, 'o', 1, T.no - 0.15) - 0.06], ['NO', T.no - 0.06]] },
      { px: 56, col: '#C9CED6', w: [['LA', wt(2, 'la', 1, T.respuesta - 0.15) - 0.06], ['RESPUESTA,', T.respuesta - 0.06], ['AL', wt(2, 'al', 1, T.final - 0.15) - 0.06], ['FINAL', T.final - 0.06]] }], { top: 472 });
    // 3 · la clave es la válvula; hay cuatro
    bloque(t, win(t, T.clave - 0.1, T.mariposa - 0.1), [
      { px: 88, col: '#FFFFFF', key: ['VÁLVULA'], kcol: GOLD2, w: [['LA', wt(3, 'la', 1, T.clave - 0.15) - 0.06], ['CLAVE:', T.clave - 0.06], ['LA', wt(3, 'la', 2, T.valvula - 0.15) - 0.06], ['VÁLVULA', T.valvula - 0.06]] },
      { px: 72, col: '#FFFFFF', key: ['4'], kcol: GOLD2, w: [['HAY', T.hay - 0.06], ['4', wt(3, 'cuatro', 1, T.hay + 0.2) - 0.06], ['TIPOS', wt(3, 'cuatro', 1, T.hay + 0.2) + 0.05]] }], { top: 472 });
    // 4–7 · los cuatro tipos (1/4 … 4/4)
    const IT = [T.mariposa, T.bola, T.asiento, T.clapeta];
    let ni = 0; while (ni < 4 && t >= IT[ni] - 0.1) ni++;
    const cab = win(t, T.mariposa - 0.12, T.bifurcacion - 0.2);
    let yI = 600;
    if (cab > 0.01 && ni > 0) { const b = bloque(t, cab, [{ px: 60, col: '#FFFFFF', key: [`${ni}/4`], kcol: GOLD2, w: [['TIPOS', T.mariposa - 0.1], ['DE', T.mariposa - 0.1], ['VÁLVULAS', T.mariposa - 0.1], [`${ni}/4`, IT[ni - 1] - 0.1]] }], { top: 472, t0: T.mariposa - 0.12 }); if (b) yI = b.y1 + 14; }
    const item = (i, rows, t1) => bloque(t, win(t, IT[i] - 0.1, t1), rows, { top: yI });
    item(0, [{ px: 92, col: '#FFFFFF', key: ['MARIPOSA'], kcol: GOLD2, w: [['MARIPOSA', T.mariposa - 0.06]] },
      { px: 54, col: '#FFFFFF', key: ['CISTERNA', 'EXTERIOR'], kcol: CYAN2, w: [['ASPIRACIÓN', T.aspiracion - 0.06], ['CISTERNA', T.cisterna - 0.06], ['Y', wt(4, 'y', 1, T.exterior - 0.15) - 0.06], ['EXTERIOR', T.exterior - 0.06]] },
      { px: 66, col: '#FFFFFF', key: ['RÁPIDA'], kcol: GOLD2, w: [['¼', T.cuarto - 0.06], ['DE', wt(4, 'de', 1, T.vuelta - 0.15) - 0.06], ['VUELTA:', T.vuelta - 0.06], ['RÁPIDA', T.rapida - 0.06]] },
      { px: 44, col: '#C9CED6', w: [['(GENERALMENTE)', T.generalmente - 0.06]] }], T.bola - 0.1);
    item(1, [{ px: 92, col: '#FFFFFF', key: ['BOLA'], kcol: GOLD2, w: [['BOLA', T.bola - 0.06]] },
      { px: 58, col: '#FFFFFF', key: ['MANERAL'], kcol: GOLD2, w: [['MANERAL', T.maneral - 0.06], ['DE', wt(5, 'de', 1, T.cuarto2 - 0.15) - 0.06], ['¼', T.cuarto2 - 0.06], ['DE', wt(5, 'de', 2, T.cuarto2 + 0.4) - 0.06], ['VUELTA', wt(5, 'vuelta', 1, T.cuarto2 + 0.5) - 0.06]] },
      { px: 58, col: '#FFFFFF', key: ['ABIERTA'], kcol: GREEN2, w: [['EN', wt(5, 'en', 1, T.linea - 0.15) - 0.06], ['LÍNEA:', T.linea - 0.06], ['ABIERTA', T.abierta - 0.06]] },
      { px: 58, col: '#FFFFFF', key: ['CERRADA'], kcol: RED2, w: [['PERPENDICULAR:', T.perpendicular - 0.06], ['CERRADA', T.cerrada - 0.06]] }], T.asiento - 0.1);
    item(2, [{ px: 84, col: '#FFFFFF', key: ['ASIENTO', 'GLOBO'], kcol: GOLD2, w: [['ASIENTO', T.asiento - 0.06], ['O', wt(6, 'o', 1, T.globo - 0.15) - 0.06], ['GLOBO', T.globo - 0.06]] },
      { px: 58, col: '#FFFFFF', w: [['HUSILLO', T.husillo - 0.06], ['Y', wt(6, 'y', 1, T.volante - 0.15) - 0.06], ['VOLANTE', T.volante - 0.06]] },
      { px: 58, col: '#FFFFFF', key: ['LENTO'], kcol: GOLD2, w: [['APERTURA', T.apertura - 0.06], ['Y', wt(6, 'y', 2, T.lento - 0.6) - 0.06], ['CIERRE', wt(6, 'cierre', 1, T.lento - 0.4) - 0.06], ['LENTO', T.lento - 0.06]] }], T.clapeta - 0.1);
    item(3, [{ px: 76, col: '#FFFFFF', key: ['CLAPETA'], kcol: GOLD2, w: [['CLAPETA', T.clapeta - 0.06], ['O', wt(7, 'o', 1, T.antirretorno - 0.15) - 0.06], ['ANTIRRETORNO', T.antirretorno - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['SOLO', 'SENTIDO'], kcol: CYAN2, w: [['ABRE', T.abre - 0.06], ['EN', wt(7, 'en', 1, T.solo - 0.3) - 0.06], ['UN', wt(7, 'un', 1, T.solo - 0.15) - 0.06], ['SOLO', T.solo - 0.06], ['SENTIDO', T.sentido - 0.06]] }], T.bifurcacion - 0.2);
    // los rótulos sobre las cosas (por debajo de los bloques)
    rotulo(win(t, T.cisterna - 0.06, T.bola - 0.15), W.cis.clone().add(V(0.05, 0, -0.1)), 250, -60, 300, 90, () => chip('CISTERNA', CYAN2, 60), 1400, 900);
    rotulo(win(t, T.exterior - 0.06, T.bola - 0.15), W.ext.clone().add(V(0.05, 0, 0)), -240, 120, 300, 90, () => chip('EXTERIOR', CYAN2, 60), 1500, 900);
    rotulo(win(t, T.maneral - 0.06, T.linea - 0.1), aW(VV.bola, VV.bola.P.maneral), 230, -40, 300, 90, () => chip('MANERAL', GOLD2, 60), 1400, 900);
    rotulo(win(t, T.abierta - 0.06, T.perpendicular - 0.05), W.bola.clone(), -200, 230, 300, 90, () => { chip('ABIERTA', GREEN2, 60); check(118, 0, 1.0, GREEN2); }, 1450, 900);
    rotulo(win(t, T.cerrada - 0.06, T.asiento - 0.15), W.bola.clone(), -200, 230, 300, 90, () => { chip('CERRADA', RED2, 60); cruz(118, 0, 1.0, RED2); }, 1450, 900);
    rotulo(win(t, T.husillo - 0.06, T.apertura - 0.1), aW(VV.asiento, VV.asiento.P.husillo), 240, 60, 300, 90, () => chip('HUSILLO', GOLD2, 60), 1400, 900);
    rotulo(win(t, T.volante - 0.06, T.clapeta - 0.15), aW(VV.asiento, VV.asiento.P.volante), -230, -60, 300, 90, () => chip('VOLANTE', GOLD2, 60), 1400, 900);
    rotulo(win(t, T.abre - 0.02, T.solo + 0.1), aW(VV.clapeta, VV.clapeta.P.chapeta), 220, 260, 260, 90, () => { chip('PASA', GREEN2, 60); check(100, 0, 1.0, GREEN2); }, 1500, 900);
    rotulo(win(t, T.solo + 0.15, T.bifurcacion - 0.15), aW(VV.clapeta, VV.clapeta.P.chapeta), 220, 260, 360, 90, () => { chip('NO VUELVE', RED2, 60); cruz(150, 0, 1.0, RED2); }, 1500, 900);
    // 8 · la colectora: es de este tipo; entra, no vuelve; NO SE ESCAPA ✓
    bloque(t, win(t, T.bifurcacion - 0.1, T.necesitas - 0.2), [
      { px: 72, col: '#FFFFFF', key: ['COLECTORA'], kcol: GOLD2, w: [['LA', wt(8, 'la', 1, T.bifurcacion - 0.15) - 0.06], ['BIFURCACIÓN', T.bifurcacion - 0.06], ['COLECTORA', T.colectora - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['TIPO'], kcol: CYAN2, w: [['ES', wt(8, 'es', 1, T.tipo - 0.45) - 0.06], ['DE', wt(8, 'de', 2, T.tipo - 0.3) - 0.06], ['ESTE', wt(8, 'este', 1, T.tipo - 0.2) - 0.06], ['TIPO', T.tipo - 0.06], ['(4/4)', T.tipo + 0.1]] },
      { px: 64, col: '#FFFFFF', key: ['ENTRA,', 'VUELVE'], kcol: GREEN2, w: [['ENTRA,', T.entra - 0.06], ['PERO', wt(8, 'pero', 1, T.vuelve - 0.4) - 0.06], ['NO', wt(8, 'no', 1, T.vuelve - 0.15) - 0.06], ['VUELVE', T.vuelve - 0.06]] }], { top: 472 });
    rotulo(win(t, T.entra - 0.06, T.necesitas - 0.3), aW(C, C.P.clapetaA), 230, 210, 260, 90, () => { chip('ENTRA', CYAN2, 60); check(102, 0, 1.0, CYAN2); }, 1420, 1000);
    rotulo(win(t, T.vuelve - 0.06, T.necesitas - 0.3), aW(C, C.P.clapetaB), -250, 200, 360, 90, () => { chip('NO VUELVE', RED2, 60); cruz(148, 0, 1.0, RED2); }, 1420, 1000);
    bloque(t, win(t, T.noescapa - 0.1, T.necesitas + 0.05), [{ px: 112, col: '#FFFFFF', key: ['ESCAPA'], kcol: GREEN2, w: [['NO', T.noescapa - 0.08], ['SE', T.noescapa - 0.03], ['ESCAPA', T.noescapa + 0.02], ['✓', T.noescapa + 0.12]] }], { y: 1660, borde: GREEN2 });
    // 9 · la venta: no necesitas 20 libros ni 5 academias; la placa
    bloque(t, win(t, T.necesitas - 0.1, TL.placa + 0.05), [{ px: 66, col: '#FFFFFF', w: [['NO', wt(9, 'no', 1, T.necesitas - 0.2) - 0.06], ['NECESITAS', T.necesitas - 0.06]] }], { top: 472 });
    tachado(t, 652, '20 LIBROS', T.libros);
    tachado(t, 772, '5 ACADEMIAS', T.academias);
    placa(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones: la cámara a ≥ 2,5 m de las personas
function distancias(paso = 0.05) {
  const L = [['BH', BH], ['BC', BC], ['BA', BA], ['BP', BP], ...CUR.map((c, i) => ['C' + i, c])], out = {};
  for (let t = 0; t <= T.end; t += paso) {
    update(t);
    for (const [n, P] of L) {
      const p = P.G.position, c = cam.position, y = cl(c.y, p.y, p.y + P.info.H), d = Math.hypot(c.x - p.x, c.y - y, c.z - p.z);
      if (!out[n] || d < out[n].d) out[n] = { d: +d.toFixed(2), t: +t.toFixed(2) };
    }
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { get E() { return E; }, scene, cam, THREE, renderer, update, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, proj, distancias,
  get W() { return W; }, get VV() { return VV; }, get MF() { return MF; }, get ML() { return ML; }, get B() { return { BH, BC, BA, BP }; }, get CUR() { return CUR; }, get PH() { return PH; }, hP, soloModulo };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    try { LIN = await (await fetch('../tiempos.json')).json(); } catch (e) { LIN = null; }
    await build();
    await R.listo();
    setupTimes();
    // compila con todo a la vista (rayos X y agua incluidos), así no hay tirones
    const todas = () => { cam.layers.enableAll(); for (const P of [BH, BC, BA, BP, ...CUR]) P.G.visible = true; };
    update(T.colectora + 0.5); PH.group.visible = true; todas(); renderer.compile(scene, cam);
    update(T.mariposa + 1.0); todas(); renderer.compile(scene, cam);
    update(0); todas(); renderer.compile(scene, cam); update(0);
    window.READY3D = true;
  } catch (e) { window.failed = 'valvulas: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
