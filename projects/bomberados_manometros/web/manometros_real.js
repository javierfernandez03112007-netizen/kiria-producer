// «¿Se ha roto?» — LOS TRES RELOJES DE LA BOMBA (Adrián, ficha «SÁBADO 26» en Notion, vídeo 1). Una sola cámara que no para,
// sin cortes, en la calle de «¿Se escapa el agua?» y de día; la autobomba aspira de un depósito portátil:
//  1 · a ras del agua del depósito: el mangote negro de aspiración metido en el agua, con su remolino. La cámara sube por el
//      mangote hasta la bomba y llega al reloj AZUL cuando su aguja entra en el rojo, por debajo de 0 («cero»).
//  2 · «¿se ha roto?»: el azul entero, la aguja temblando en rojo; «SÍ · SE HA ROTO» / «NO · NO SE HA ROTO»; comenta.
//  3 · «hay tres relojes»: se abre a los tres en su placa oscura, con sus franjas azul, verde y morada (copiados de la foto
//      de Adrián: aros, franjas y escalas; sin marcas de fabricante).
//  4 · el VERDE se ilumina (los otros se apagan un poco) y su aguja sube: manómetro de baja presión (según modelos).
//  5 · el MORADO, igual: manómetro de alta presión (según modelos).
//  6 · vuelta al AZUL, el manovacuómetro; la cámara se retira por el mangote, en rayos X: el agua sube del depósito a la bomba.
//  7 · otra vez el azul: su zona roja (bajo 0) señalada; «NO ESTÁ ROTO ✓».
//  8–9 · gira hacia la acera: un bombero enseña el móvil ENTERO (el temario Élite; lo de dentro cambia en el propio móvil) y
//      la placa ÉLITE BOMBEROS · TEMARIO PREPARADO · 75 €.
// Cámara a ≥ 2,5 m de las personas. Nada atraviesa nada. Sin desenfoque, estelas ni brillos. TODO es función pura de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { construirCalle, cordon, hP, SY } from '../../bomberados_diametros/web/calle.js';
import { racor, orientaRacor, GB } from '../../bomberados_diametros/web/equipo.js';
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
const TAU = Math.PI * 2, UP = V(0, 1, 0), RAD = Math.PI / 180;
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const angMix = (a, b, k) => { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; };
const texDe = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.02, 400);
scene.add(cam);

// ------------------------------------------------------------------ el mundo (metros): la calle de diametros (fachada en z = 0,
// acera z ∈ [0; 3,4], calzada z ∈ [3,55; 13,45]). La autobomba en la calzada con la cabina hacia −X; su trasera, el CUERPO DE
// BOMBA abierto (x ∈ [1,25; 2,0]): arriba el panel de mando con la placa de los tres relojes (de cara a +X, a la cámara); abajo
// la bomba y su aspiración, que sale por detrás a un racor de 100 con el mangote hasta el depósito portátil (a la izquierda del
// encuadre, +z, porque la cámara mira hacia −X).
const ABP = V(-3.0, 0, 5.45), AROT = Math.PI;
const CZ = 5.45, MX0 = 1.25, MX1 = 2.0, MY0 = 0.62, MY1 = 3.05, MZ0 = CZ - 1.25, MZ1 = CZ + 1.25;
const XP = 1.70;                                                       // la cara del panel de mando
const YB = 1.90;                                                       // el centro del verde (B) en la placa
const RG = 0.075;                                                      // radio del aro de cada reloj (Ø 150 mm)
const GL = { A: [-0.165, -0.07], B: [0, 0], C: [0.165, 0.075] };      // en la placa (x a la derecha del encuadre, y arriba), como en la foto
const YA = 1.0, ZA = CZ + 0.25;                                        // la línea de aspiración: bomba → racor de 100 → mangote
const PC = V(1.47, YA, ZA), RB = 0.2;                                  // el cuerpo de la bomba (voluta), eje X
const XR = 2.12;                                                       // la cara de los dos racores de la aspiración (acoplados)
const TQ = V(3.5, 0, 7.0), RTQ = 0.8, HTQ = 1.0, YW = 0.85;           // el depósito portátil (Ø 1,6 m, 1 m de alto) y el agua
const VX = V(3.52, YW, 7.12);                                          // el remolino (encima de la alcachofa)
const COL = { A: 0x2a3f93, B: 0x2f9a40, C: 0x9375cf };                // los aros (azul, verde, morado), como en la foto
const FRANJA = { A: 0x3b58b8, B: 0x47a447, C: 0xa384db };
let E, AB, CALLE, PH, ROLLO, LUZC, MANG, FLUJO, AGUA, ESPUMA, ZONA;
const REL = {};
let BC, BA, BP;
const CUR = [], AZUL = [], FUERA = [], XRAY = [];
const W = {};

// ------------------------------------------------------------------ geometría de apoyo
function caja(w, h, d, m, x, y, z, r = 0.01, par = scene) { const b = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; par.add(b); return b; }
function recto(a, b, r, m, par = scene, seg = 28) {          // un tubo recto de a a b
  const d = b.clone().sub(a), L = d.length();
  const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg, 1, false), m);
  k.position.copy(a).addScaledVector(d, 0.5); k.quaternion.setFromUnitVectors(UP, d.normalize()); k.castShadow = k.receiveShadow = true; par.add(k); return k;
}
function codo(p, r, m, par = scene) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), m); s.position.copy(p); s.castShadow = s.receiveShadow = true; par.add(s); return s; }
function bridaEn(p, d, m, rr = 0.092, par = scene) {           // una brida (disco con tornillos) de cara a d
  const G = new THREE.Group(); G.position.copy(p); G.quaternion.setFromUnitVectors(UP, d.clone().normalize()); par.add(G);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.02, 36), m); b.castShadow = true; G.add(b);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6, t = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.032, 6), m); t.position.set(rr * 0.8 * Math.cos(a), 0, rr * 0.8 * Math.sin(a)); G.add(t); }
  return G;
}

// ------------------------------------------------------------------ el móvil (el de alabes, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.075;
function makePhone() {
  const G = new THREE.Group(); G.scale.setScalar(PH_S);
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.13, 0.085, 6, 0.11), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.85, roughness: 0.28 })));
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.012, 2.142, 0.06, 6, 0.112), new THREE.MeshStandardMaterial({ color: 0x5b5f66, metalness: 1, roughness: 0.22 })));
  const c = lienzo(SCR_W, SCR_H), x = c.getContext('2d'), tex = texDe(c);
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
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(4.5, 0, 5.0));
  const n0 = scene.children.length;
  CALLE = await construirCalle(scene, renderer);
  // los escaparates (vidrio casi negro en la calle compartida): aquí, vidrio claro que refleja el día (detrás del bombero del
  // móvil no queda un hueco negro)
  { const hechos = new Set(); scene.traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.isMeshPhysicalMaterial || hechos.has(m) || m.color.getHex() !== 0x1a2128) return;
    hechos.add(m); m.color.setHex(0x8ea3ad); m.metalness = 0.5; m.roughness = 0.06; m.emissive.setHex(0x2b3a42); m.needsUpdate = true; }); }
  FUERA.push(...scene.children.slice(n0));
  CALLE.luzVest.visible = false; CALLE.luzB.visible = false; CALLE.brillo.visible = false;
  AB = R.autobomba({ luces: true }); AB.position.copy(ABP); AB.rotation.y = AROT; scene.add(AB); FUERA.push(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.updateMatrixWorld(true);
  cuerpoBomba();
  panel();
  deposito();
  mangote();
  { const n1 = scene.children.length; cordon(scene, [V(4.7, SY, 1.35), V(6.4, SY, 1.35), V(8.1, SY, 1.35), V(9.8, SY, 1.35)]); FUERA.push(...scene.children.slice(n1)); }
  await personas();
  PH = makePhone(); scene.add(PH.group);
  FUERA.push(ROLLO);
  for (const o of FUERA) aCapa(o, 1);
  E.sol.shadow.camera.layers.enable(1); E.sol.shadow.camera.layers.enable(2);
}
// capas: 0 lo de siempre; 1 lo de fuera del cuerpo de bomba (calle, autobomba…); 2 personas que solo dan sombra
function aCapa(o, n) { o.traverse(m => { if (m.isMesh || m.isLine || m.isPoints || m.isSprite) m.layers.set(n); }); }
// ¿el encuadre entero entra por la abertura del cuerpo de bomba? (los 4 rayos de las esquinas cortan x = MX1 dentro del hueco):
// entonces solo se ve el interior y lo que hay entre la cámara y el hueco (el racor, el mangote), y la calle no hace falta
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

// el CUERPO DE BOMBA trasero (el de las válvulas): suelo de chapa, techo y costados rojos, panel oscuro al fondo, la persiana
// enrollada arriba, el peldaño, los pilotos y la tira de LED del cofre (con su luz). Dentro: la bomba, su aspiración hasta el
// racor de 100, las dos salidas de 70 con sus tapas y la tubería de la cisterna.
function cuerpoBomba() {
  const rojo = new THREE.MeshPhysicalMaterial({ color: 0xa3110e, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 });
  const alu = R.pbr('chapa', { sinColor: true, color: 0xc9ccd0, rough: 0.55, metal: 0.9, rep: [1, 1], normal: 0.8 });
  const panelM = new THREE.MeshStandardMaterial({ color: 0x2c3035, metalness: 0.55, roughness: 0.5 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });
  const xm = (MX0 + MX1) / 2, wx = MX1 - MX0;
  caja(wx, 0.06, MZ1 - MZ0, alu, xm, MY0 + 0.03, CZ, 0.008);                         // el suelo (chapa)
  caja(wx, 0.05, MZ1 - MZ0, rojo, xm, MY1 - 0.025, CZ, 0.01);                        // el techo
  for (const z of [MZ0 + 0.015, MZ1 - 0.015]) caja(wx, MY1 - MY0, 0.03, rojo, xm, (MY0 + MY1) / 2, z, 0.008);   // los costados
  caja(0.03, MY1 - MY0 - 0.1, MZ1 - MZ0 - 0.06, panelM, MX0 + 0.015, (MY0 + MY1) / 2, CZ, 0);                  // el panel del fondo
  caja(wx + 0.02, 0.32, MZ1 - MZ0 - 0.1, negro, xm, 0.5, CZ, 0.01);                  // los bajos
  const tambor = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, MZ1 - MZ0 - 0.08, 32).rotateX(Math.PI / 2), alu);
  tambor.position.set(MX1 - 0.09, MY1 - 0.14, CZ); tambor.castShadow = true; scene.add(tambor);
  for (const z of [MZ0 + 0.045, MZ1 - 0.045]) caja(0.04, MY1 - MY0 - 0.12, 0.03, alu, MX1 - 0.03, (MY0 + MY1) / 2 - 0.05, z, 0.004);
  caja(0.04, 0.03, MZ1 - MZ0 - 0.1, alu, MX1 - 0.05, MY0 + 0.075, CZ, 0.004);       // el tirador de abajo
  caja(0.3, 0.05, MZ1 - MZ0 - 0.3, alu, MX1 + 0.12, 0.42, CZ, 0.006);               // el peldaño
  for (const z of [MZ0 + 0.18, MZ1 - 0.18]) {
    caja(0.03, 0.12, 0.2, new THREE.MeshStandardMaterial({ color: 0xb01010, emissive: 0x5a0000, roughness: 0.25 }), MX1 + 0.012, 0.86, z, 0.01);
    caja(0.03, 0.08, 0.2, new THREE.MeshStandardMaterial({ color: 0xe08a10, emissive: 0x4a2a00, roughness: 0.25 }), MX1 + 0.012, 0.73, z, 0.01);
  }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(wx, 0.16), new THREE.MeshStandardMaterial({ color: 0xd8d200, roughness: 0.5 })); f.position.set(xm, 1.2, CZ + s * (1.25 + 0.006)); f.rotation.y = s > 0 ? 0 : Math.PI; scene.add(f); }
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, MZ1 - MZ0 - 0.2), new THREE.MeshBasicMaterial({ color: 0xfff6e8 }));
  led.position.set(MX1 - 0.19, MY1 - 0.06, CZ); scene.add(led);
  LUZC = new THREE.PointLight(0xfff2e0, 1.5, 3.4, 2); LUZC.position.set(MX1 - 0.02, MY1 - 0.32, CZ); LUZC.castShadow = false; scene.add(LUZC);
  { const L2 = new THREE.PointLight(0xfff2e0, 0.8, 2.4, 2); L2.position.set(MX1 - 0.1, 1.25, CZ); L2.castShadow = false; scene.add(L2); }
  { const L3 = new THREE.PointLight(0xfff4e6, 0.55, 1.6, 2); L3.position.set(XP + 0.55, YB + 0.32, CZ); L3.castShadow = false; scene.add(L3); }   // la del panel
  // la bomba (fundición gris) y su aspiración (inox) hasta el racor de 100 que sale por detrás
  const inox = new THREE.MeshStandardMaterial({ color: 0xc2c7cd, metalness: 0.88, roughness: 0.3 });
  const fund = new THREE.MeshStandardMaterial({ color: 0x565b62, metalness: 0.6, roughness: 0.42 });
  const rojoV = new THREE.MeshStandardMaterial({ color: 0xab1e18, metalness: 0.25, roughness: 0.5 });
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(RB, RB, 0.3, 48).rotateZ(Math.PI / 2), fund); b.position.copy(PC); b.castShadow = b.receiveShadow = true; scene.add(b);
    const tapa = new THREE.Mesh(new THREE.CylinderGeometry(RB + 0.025, RB + 0.025, 0.03, 48).rotateZ(Math.PI / 2), fund); tapa.position.copy(PC).add(V(0.16, 0, 0)); tapa.castShadow = true; scene.add(tapa);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10, t = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 6).rotateZ(Math.PI / 2), inox); t.position.copy(PC).add(V(0.18, Math.cos(a) * (RB + 0.008), Math.sin(a) * (RB + 0.008))); scene.add(t); }
    const ojo = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.06, 32).rotateZ(Math.PI / 2), fund); ojo.position.copy(PC).add(V(0.205, 0, 0)); ojo.castShadow = true; scene.add(ojo); }
  W.bomba = PC.clone();
  const kR = 0.05 * (100 / 45);
  { const a = V(PC.x + 0.23, YA, ZA), b = V(XR - kR, YA, ZA);
    const tubo = recto(a, b, 0.064, inox.clone()); tubo.material.transparent = true; XRAY.push(tubo);
    bridaEn(V(1.93, YA, ZA), V(1, 0, 0), inox, 0.1);
    const r0 = racor(100, false); orientaRacor(r0, b, V(1, 0, 0), GB); scene.add(r0);
    W.racor = V(XR, YA, ZA); }
  // las dos salidas de 70 (impulsión) con sus tapas, a la derecha del encuadre (−z), y la tubería de la cisterna, a la izquierda
  const tapaM = new THREE.MeshStandardMaterial({ color: 0x3a3b3d, roughness: 0.6, metalness: 0.5 });
  const RT = 0.045, RC2 = 0.052;
  recto(V(PC.x, YA + RB - 0.02, ZA), V(PC.x, 1.32, ZA), RT, inox); codo(V(PC.x, 1.32, ZA), RC2, inox);
  recto(V(PC.x, 1.32, ZA), V(PC.x, 1.32, CZ - 1.0), RT, inox); codo(V(PC.x, 1.32, CZ - 1.0), RC2, inox);
  for (const z of [CZ - 0.62, CZ - 1.0]) {
    if (z > CZ - 0.9) codo(V(PC.x, 1.32, z), RC2, inox);
    recto(V(PC.x, 1.32, z), V(1.9, 1.32, z), RT, inox);
    const r = racor(70, false); orientaRacor(r, V(1.9, 1.32, z), V(1, 0, 0), GB); scene.add(r);
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.035, 32).rotateZ(Math.PI / 2), tapaM); tp.position.set(1.9 + 0.05 * 70 / 45 + 0.022, 1.32, z); tp.castShadow = true; scene.add(tp);
    // la palanca de su válvula (roja)
    const pa = caja(0.03, 0.16, 0.025, rojoV, 1.78, 1.32 + 0.1, z, 0.006); pa.rotation.x = 0.35;
  }
  recto(V(PC.x, YA, ZA + 0.1), V(PC.x, YA, CZ + 0.95), 0.06, inox); codo(V(PC.x, YA, CZ + 0.95), 0.066, inox);
  recto(V(PC.x, YA, CZ + 0.95), V(MX0 + 0.03, YA, CZ + 0.95), 0.06, inox);
  bridaEn(V(PC.x, YA, CZ + 0.69), V(0, 0, 1), inox, 0.085); bridaEn(V(PC.x, YA, CZ + 0.75), V(0, 0, 1), inox, 0.085);   // la mariposa de la cisterna
  { const ej = recto(V(PC.x, YA + 0.06, CZ + 0.72), V(PC.x, YA + 0.11, CZ + 0.72), 0.008, inox); ej.castShadow = true;
    const pa = caja(0.24, 0.022, 0.035, rojoV, PC.x + 0.1, YA + 0.115, CZ + 0.72, 0.008); }                                 // su palanca
  caja(0.05, 0.3, 0.05, rojoV, PC.x, MY0 + 0.2, CZ + 0.95, 0.005);
}

// ------------------------------------------------------------------ EL PANEL: la placa oscura de la foto de Adrián con los tres
// relojes (A azul abajo a la izquierda, B verde en el centro, C morado arriba a la derecha), sus franjas y la etiqueta «0 / I»
const angA = v => (v < 0 ? 130 * v : v <= 5 ? 6.8 * v : 34 + (v - 5) * 5.1) * RAD;   // escala compuesta −1…0 (rojo) y 0…25 bar
const angB = v => (-135 + 270 * v / 25) * RAD;
const angC = v => (-135 + 270 * v / 100) * RAD;
const ANG = { A: angA, B: angB, C: angC };
function esfera(tipo) {
  const S = 1024, c = lienzo(S, S), x = c.getContext('2d'), C = S / 2, Rr = S / 2;
  const gr = x.createRadialGradient(C, C, Rr * 0.5, C, C, Rr);
  gr.addColorStop(0, '#f8f8f4'); gr.addColorStop(0.84, '#f0f0eb'); gr.addColorStop(1, '#c4c4bc');
  x.fillStyle = gr; x.fillRect(0, 0, S, S);
  const pol = (th, r) => [C + Math.sin(th) * r, C - Math.cos(th) * r];
  const raya = (th, r0, r1, w, col) => { const p = pol(th, r0), q = pol(th, r1); x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); };
  const cuna = (th, r0, r1, w, col) => { const p = pol(th, r0), a = pol(th - w / r1, r1), b = pol(th + w / r1, r1); x.fillStyle = col; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.closePath(); x.fill(); };
  const num = (s, th, r, px, col) => { const p = pol(th, r); x.save(); x.translate(p[0], p[1]); x.scale(0.86, 1); x.font = `700 ${px}px Inter`; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 0); x.restore(); };
  const R1 = Rr * 0.9, NEG = '#151515', ROJ = '#c9241b';
  x.lineCap = 'butt';
  if (tipo === 'A') {
    for (let i = 1; i <= 20; i++) { const th = angA(-i * 0.05); if (i % 4 === 0) { raya(th, R1 - 54, R1, 7, ROJ); cuna(th, R1 - 76, R1 - 38, 13, ROJ); } else raya(th, R1 - 30, R1, 5, ROJ); }
    for (let v = 1; v <= 25; v++) { const th = angA(v); if (v % 5 === 0) { raya(th, R1 - 54, R1, 8, NEG); cuna(th, R1 - 76, R1 - 38, 13, NEG); } else raya(th, R1 - 30, R1, 5, NEG); }
    raya(0, R1 - 58, R1, 9, NEG);
    x.fillStyle = NEG; x.fillRect(C - 46, C - R1 + 66, 92, 20);                     // la raya gruesa del 0
    ['-0,2', '-0,4', '-0,6', '-0,8', '-1,0'].forEach((s, i) => num(s, angA(-(i + 1) * 0.2), Rr * 0.6, 64, ROJ));
    [0, 5, 10, 15, 20, 25].forEach(v => num(String(v), angA(v), v === 0 ? Rr * 0.58 : Rr * 0.62, 70, NEG));
  } else {
    const top = tipo === 'B' ? 25 : 100, f = ANG[tipo], paso = tipo === 'B' ? 1 : 2, may = tipo === 'B' ? 5 : 20, med = tipo === 'B' ? 5 : 10;
    for (let v = 0; v <= top; v += paso) { const th = f(v); if (v % may === 0) { raya(th, R1 - 54, R1, 8, NEG); cuna(th, R1 - 78, R1 - 38, 14, NEG); } else if (v % med === 0) raya(th, R1 - 44, R1, 7, NEG); else raya(th, R1 - 28, R1, 5, NEG); }
    for (let v = 0; v <= top; v += may) num(String(v), f(v), Rr * (tipo === 'C' && v === 100 ? 0.58 : 0.61), 74, NEG);
  }
  x.font = '700 80px Inter'; x.fillStyle = NEG; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('bar', C, C + Rr * 0.44);
  x.fillStyle = '#9b9b95'; x.beginPath(); x.arc(C, C + Rr * 0.26, 13, 0, TAU); x.fill();          // el tornillo del cero
  return texDe(c);
}
function etiquetaOI() {
  const c = lienzo(256, 216), x = c.getContext('2d');
  x.fillStyle = '#eeeeea'; x.fillRect(0, 0, 256, 216);
  x.fillStyle = '#1a1a1a'; x.font = '700 84px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('0', 128, 56); x.fillRect(58, 104, 140, 7); x.fillText('I', 128, 162);
  return texDe(c);
}
function iconoCisterna() {
  const c = lienzo(256, 190), x = c.getContext('2d');
  x.fillStyle = '#2f8f55'; x.fillRect(0, 0, 256, 190);
  x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeRect(34, 34, 132, 112);
  x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); for (let k = 0; k <= 20; k++) { const xx = 44 + k * 5.6, yy = 66 + i * 16 + 4 * Math.sin(k * 0.9 + i); k ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); }
  x.lineWidth = 10; x.beginPath(); x.moveTo(166, 118); x.lineTo(226, 118); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(238, 118); x.lineTo(214, 100); x.lineTo(214, 136); x.closePath(); x.fill();
  return texDe(c);
}
function aguja() {             // aguja negra (punta fina y contrapeso ancho), como las de la foto; apunta a +y (las 12)
  const s = new THREE.Shape();
  s.moveTo(-0.0031, 0); s.lineTo(-0.0008, 0.0545); s.lineTo(0.0008, 0.0545); s.lineTo(0.0031, 0);
  s.lineTo(0.0088, -0.0145); s.quadraticCurveTo(0, -0.0225, -0.0088, -0.0145); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.4, metalness: 0.25 }));
  m.castShadow = true; return m;
}
function panel() {
  const aluP = new THREE.MeshStandardMaterial({ color: 0xb2b6bb, metalness: 0.82, roughness: 0.36 });
  const negroP = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 0.3, roughness: 0.72 });
  // el panel de mando (chapa de aluminio) de lado a lado del cofre, encima de la bomba
  caja(0.04, 1.2, 2.38, aluP, XP - 0.02, 2.02, CZ, 0.008);
  // la placa oscura (a escala de la foto: ≈ 0,56 × 0,37 m) y sus franjas
  const PG = new THREE.Group(); PG.position.set(XP, YB, CZ); PG.rotation.y = Math.PI / 2; scene.add(PG);
  const placaM = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.37, 0.012, 2, 0.008), negroP); placaM.position.set(0.01, 0.015, 0.006); placaM.castShadow = placaM.receiveShadow = true; PG.add(placaM);
  const franja = (k, x, y0, y1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, y1 - y0, 0.002), new THREE.MeshStandardMaterial({ color: FRANJA[k], roughness: 0.6 })); m.position.set(x, (y0 + y1) / 2, 0.013); m.receiveShadow = true; PG.add(m); };
  franja('A', GL.A[0], GL.A[1], 0.077);
  franja('B', GL.B[0], -0.168, 0.198);
  franja('C', GL.C[0], -0.168, GL.C[1]);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.054), new THREE.MeshStandardMaterial({ map: etiquetaOI(), roughness: 0.5 })); m.position.set(GL.A[0], 0.106, 0.0131); PG.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.0475), new THREE.MeshStandardMaterial({ map: iconoCisterna(), roughness: 0.5 })); m.position.set(GL.A[0], 0.164, 0.0131); PG.add(m); }
  // los tres relojes: caja negra, esfera, aguja con su tapón, cristal y el aro de color; un anillo fino de su color para «se ilumina»
  for (const k of ['A', 'B', 'C']) {
    const G = new THREE.Group(); G.position.set(GL[k][0], GL[k][1], 0.014); PG.add(G);
    const caja_ = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.07, 0.03, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.5, metalness: 0.4 }));
    caja_.position.z = 0.015; caja_.castShadow = true; G.add(caja_);
    const tex = esfera(k);
    const dialM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.0635, 96), dialM); dial.position.z = 0.0305; dial.receiveShadow = true; G.add(dial);
    const ag = aguja(); ag.position.z = 0.0322; G.add(ag);
    const tapon = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.004, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 0.95, roughness: 0.22 }));
    tapon.position.z = 0.0352; G.add(tapon);
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.0066, 0.0016, 8, 24), new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.4 })); anillo.position.z = 0.0345; G.add(anillo);
    const vidrio = new THREE.Mesh(new THREE.CircleGeometry(0.064, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false }));
    vidrio.position.z = 0.0392; vidrio.renderOrder = 20; G.add(vidrio);
    const aroM = new THREE.MeshStandardMaterial({ color: COL[k], roughness: 0.42, metalness: 0.1, emissive: COL[k], emissiveIntensity: 0 });
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.0068, 20, 96), aroM); aro.position.z = 0.034; aro.castShadow = true; G.add(aro);
    const selM = new THREE.MeshBasicMaterial({ color: COL[k], transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const sel = new THREE.Mesh(new THREE.RingGeometry(0.0795, 0.0865, 96), selM); sel.position.z = 0.0008; sel.renderOrder = 4; G.add(sel);
    REL[k] = { G, ag, dialM, aroM, selM, f: ANG[k] };
  }
  // la zona roja del azul (de −1 a 0), para señalarla: un sector rojo translúcido y su borde
  { const th0 = Math.PI / 2, dl = 130 * RAD;
    const m1 = new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const m2 = new THREE.MeshBasicMaterial({ color: 0xff2a1e, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const s1 = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.056, 64, 1, th0, dl), m1); s1.position.z = 0.0308; s1.renderOrder = 5;
    const s2 = new THREE.Mesh(new THREE.RingGeometry(0.0565, 0.0618, 64, 1, th0, dl), m2); s2.position.z = 0.0309; s2.renderOrder = 5;
    REL.A.G.add(s1, s2); ZONA = { m1, m2 }; }
  // los mandos del panel (sin rótulos ni marcas): seta de emergencia, acelerador, pantallita; interruptores, pulsador y cebado
  const negroB = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.45 });
  const cil = (r, h, m, x, y, z) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32).rotateZ(Math.PI / 2), m); k.position.set(x, y, z); k.castShadow = true; scene.add(k); return k; };
  { const z = CZ - 0.56;
    cil(0.036, 0.03, new THREE.MeshStandardMaterial({ color: 0xe0c100, roughness: 0.5 }), XP + 0.015, 2.24, z);
    cil(0.026, 0.03, negroB, XP + 0.04, 2.24, z);
    const seta = new THREE.Mesh(new THREE.SphereGeometry(0.034, 32, 16, 0, TAU, 0, Math.PI / 2).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc8120d, roughness: 0.35 }));
    seta.position.set(XP + 0.055, 2.24, z); seta.castShadow = true; scene.add(seta);
    cil(0.038, 0.045, negroB, XP + 0.022, 1.95, z);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; caja(0.04, 0.006, 0.006, negroB, XP + 0.024, 1.95 + 0.038 * Math.cos(a), z + 0.038 * Math.sin(a), 0); }
    cil(0.008, 0.012, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), XP + 0.05, 1.975, z);
    caja(0.012, 0.075, 0.13, negroB, XP + 0.006, 2.43, z, 0.004);
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.048), new THREE.MeshBasicMaterial({ color: 0x1d5c34, toneMapped: false })); lcd.position.set(XP + 0.0125, 2.43, z); lcd.rotation.y = Math.PI / 2; scene.add(lcd);
  }
  { const z = CZ + 0.56;
    for (let i = 0; i < 3; i++) { const y = 2.34, zz = z - 0.07 + i * 0.07; caja(0.008, 0.06, 0.04, negroB, XP + 0.004, y, zz, 0.003); const pal = caja(0.05, 0.008, 0.008, new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 0.95, roughness: 0.2 }), XP + 0.03, y + 0.01, zz, 0); pal.rotation.z = 0.5; }
    cil(0.026, 0.02, negroB, XP + 0.01, 2.05, z); cil(0.02, 0.022, new THREE.MeshStandardMaterial({ color: 0x1f9a3c, roughness: 0.35, emissive: 0x0b3a16 }), XP + 0.03, 2.05, z);
    caja(0.03, 0.05, 0.05, negroB, XP + 0.015, 1.72, z, 0.006);
    const pal = caja(0.022, 0.2, 0.022, new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 0.95, roughness: 0.2 }), XP + 0.04, 1.8, z, 0.004); pal.rotation.z = -0.25;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.024, 24, 16), new THREE.MeshStandardMaterial({ color: 0xc8120d, roughness: 0.35 })); pom.position.set(XP + 0.065, 1.9, z); pom.castShadow = true; scene.add(pom);
  }
  for (const [i, c] of [[-1, 0x2fbf4a], [0, 0xffb020], [1, 0xe8221a]]) {      // los pilotos encima de la placa
    cil(0.013, 0.012, negroB, XP + 0.006, YB + 0.245, CZ + i * 0.07);
    cil(0.009, 0.014, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.3 }), XP + 0.013, YB + 0.245, CZ + i * 0.07);
  }
  PG.updateMatrixWorld(true);
  for (const k of ['A', 'B', 'C']) W[k] = REL[k].G.localToWorld(V(0, 0, 0.034));
  W.placa = PG.localToWorld(V(0.0, 0.0, 0.03));
  W.PG = PG;
}
const enReloj = (k, x, y, z = 0.034) => REL[k].G.localToWorld(V(x, y, z));

// ------------------------------------------------------------------ EL DEPÓSITO PORTÁTIL (lona amarilla con armazón de aluminio),
// el agua con su remolino y el MANGOTE de aspiración (negro, con anillos, Ø 110) con su alcachofa sumergida
function deposito() {
  const lona = new THREE.MeshStandardMaterial({ color: 0xe2b21d, roughness: 0.62, metalness: 0.0, side: THREE.DoubleSide });
  const aluT = new THREE.MeshStandardMaterial({ color: 0xcdd0d4, metalness: 0.9, roughness: 0.3 });
  { const g = new THREE.CylinderGeometry(RTQ, RTQ, HTQ, 128, 10, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) + HTQ / 2, z = p.getZ(i), a = Math.atan2(z, x), u = y / HTQ;
      const k = 1 + (0.016 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * Math.pow(Math.abs(Math.cos(4 * a)), 0.7)) / RTQ;   // la lona se abomba entre los postes
      p.setXYZ(i, x * k, y, z * k);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, lona); m.position.set(TQ.x, 0, TQ.z); m.castShadow = m.receiveShadow = true; scene.add(m); }
  { const f = new THREE.Mesh(new THREE.CircleGeometry(RTQ + 0.01, 96).rotateX(-Math.PI / 2), lona); f.position.set(TQ.x, 0.004, TQ.z); f.receiveShadow = true; scene.add(f); }
  { const hem = new THREE.Mesh(new THREE.TorusGeometry(RTQ, 0.02, 12, 128).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd9a816, roughness: 0.6 })); hem.position.set(TQ.x, HTQ, TQ.z); hem.castShadow = true; scene.add(hem); }
  for (let i = 0; i < 8; i++) {                       // el armazón: 8 postes con su gancho arriba y el aro de abajo
    const a = i * TAU / 8 + TAU / 16, x = TQ.x + Math.cos(a) * (RTQ + 0.035), z = TQ.z + Math.sin(a) * (RTQ + 0.035);
    const p = caja(0.032, HTQ + 0.02, 0.032, aluT, x, (HTQ + 0.02) / 2, z, 0.004); p.rotation.y = -a;
    const gx = TQ.x + Math.cos(a) * (RTQ + 0.012), gz = TQ.z + Math.sin(a) * (RTQ + 0.012);
    const gch = caja(0.06, 0.016, 0.03, aluT, gx, HTQ + 0.028, gz, 0.004); gch.rotation.y = -a;
  }
  { const aro = new THREE.Mesh(new THREE.TorusGeometry(RTQ + 0.035, 0.012, 8, 128).rotateX(Math.PI / 2), aluT); aro.position.set(TQ.x, 0.05, TQ.z); aro.castShadow = true; scene.add(aro); }
  // el agua: una malla polar centrada en el remolino (densa en su embudo), recortada por la lona
  const hund = r => -0.075 / (1 + Math.pow(r / 0.028, 2)) - 0.012 * Math.exp(-Math.pow(r / 0.16, 2));
  W.hund = hund;
  const NR = 60, NS = 144, pos = [], uvA = [], uvE = [], idx = [], R2 = RTQ - 0.002, RE = 0.34;
  for (let j = 0; j <= NS; j++) {
    const a = j / NS * TAU, dx = Math.cos(a), dz = Math.sin(a), ox = VX.x - TQ.x, oz = VX.z - TQ.z, b = ox * dx + oz * dz, c = ox * ox + oz * oz - R2 * R2, s = -b + Math.sqrt(b * b - c);
    for (let i = 0; i <= NR; i++) {
      const r = s * Math.pow(i / NR, 1.75), x = VX.x + dx * r, z = VX.z + dz * r;
      pos.push(x, YW + hund(r), z);
      uvA.push((x - TQ.x) / (2 * RTQ) + 0.5, (z - TQ.z) / (2 * RTQ) + 0.5);
      uvE.push((x - VX.x) / (2 * RE) + 0.5, 0.5 - (z - VX.z) / (2 * RE));
    }
  }
  for (let j = 0; j < NS; j++) for (let i = 0; i < NR; i++) { const a = j * (NR + 1) + i, b = (j + 1) * (NR + 1) + i; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const gA = new THREE.BufferGeometry(); gA.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gA.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2)); gA.setIndex(idx); gA.computeVertexNormals();
  if (gA.attributes.normal.getY(NR + 5) < 0) { for (let q = 0; q < idx.length; q += 3) { const t0 = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t0; } gA.setIndex(idx); gA.computeVertexNormals(); }
  const gE = gA.clone(); gE.setAttribute('uv', new THREE.Float32BufferAttribute(uvE, 2));
  // ondas (normal map procedural) y la espuma en espiral del remolino
  const nm = (() => { const S = 256, c = lienzo(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), h = new Float32Array(S * S);
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) { const u = xx / S * TAU, v = yy / S * TAU; h[yy * S + xx] = Math.sin(u * 3 + Math.sin(v * 2) * 1.5) + 0.6 * Math.sin(v * 5 + u * 2 + 1.3) + 0.35 * Math.sin(u * 9 - v * 7 + 0.4) + 0.25 * Math.sin(u * 13 + v * 11 + 2.1); }
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) { const hx = h[yy * S + (xx + 1) % S] - h[yy * S + (xx + S - 1) % S], hy = h[((yy + 1) % S) * S + xx] - h[((yy + S - 1) % S) * S + xx];
      const nx = -hx * 0.5, ny = -hy * 0.5, nz = 1, L = Math.hypot(nx, ny, nz), o = (yy * S + xx) * 4; im.data[o] = (nx / L * 0.5 + 0.5) * 255; im.data[o + 1] = (ny / L * 0.5 + 0.5) * 255; im.data[o + 2] = (nz / L * 0.5 + 0.5) * 255; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); const t = texDe(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })();
  const aguaM = new THREE.MeshStandardMaterial({ color: 0x0e3540, roughness: 0.07, metalness: 0.0, transparent: true, opacity: 0.84, depthWrite: false, normalMap: nm, normalScale: new THREE.Vector2(0.18, 0.18), envMapIntensity: 1.25 });
  AGUA = new THREE.Mesh(gA, aguaM); AGUA.receiveShadow = true; AGUA.renderOrder = 2; scene.add(AGUA);
  const esp = (() => { const S = 1024, c = lienzo(S, S), x = c.getContext('2d'), C = S / 2;
    x.clearRect(0, 0, S, S);
    for (let arm = 0; arm < 7; arm++) for (let k = 0; k < 2; k++) {
      x.beginPath();
      for (let q = 0; q <= 160; q++) { const u = q / 160, r = 16 + u * 470, a = arm * TAU / 7 + k * 0.22 + Math.log(r / 16) * 1.35; const xx = C + Math.cos(a) * r, yy = C + Math.sin(a) * r; q ? x.lineTo(xx, yy) : x.moveTo(xx, yy); }
      x.strokeStyle = `rgba(235,245,248,${k ? 0.28 : 0.5})`; x.lineWidth = k ? 7 : 11; x.stroke();
    }
    for (let i = 0; i < 260; i++) { const r = 30 + Math.pow(rnd(i), 0.7) * 430, a = rnd(i + 9) * TAU + Math.log(r / 16) * 1.35, s = 2 + rnd(i + 3) * 6; x.fillStyle = `rgba(240,248,250,${0.25 + 0.4 * rnd(i + 5)})`; x.beginPath(); x.ellipse(C + Math.cos(a) * r, C + Math.sin(a) * r, s * 2.2, s, a + 1.4, 0, TAU); x.fill(); }
    const gg = x.createRadialGradient(C, C, 0, C, C, 42); gg.addColorStop(0, 'rgba(4,12,16,0.95)'); gg.addColorStop(0.6, 'rgba(6,18,24,0.7)'); gg.addColorStop(1, 'rgba(6,18,24,0)');
    x.fillStyle = gg; x.beginPath(); x.arc(C, C, 42, 0, TAU); x.fill();
    const fade = x.createRadialGradient(C, C, 300, C, C, 500); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = fade; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'source-over';
    const t = texDe(c); t.center.set(0.5, 0.5); return t; })();
  ESPUMA = new THREE.Mesh(gE, new THREE.MeshStandardMaterial({ map: esp, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  ESPUMA.position.y = 0.0015; ESPUMA.renderOrder = 3; scene.add(ESPUMA);
  W.vortex = VX.clone();
}
function mangote() {
  const kR = 0.05 * (100 / 45), M0 = V(XR + kR, YA, ZA);
  const pts = [M0, V(2.40, YA, ZA + 0.02), V(2.60, 1.02, 5.86), V(2.78, 1.06, 6.13), V(2.926, 1.085, 6.443), V(3.07, 1.05, 6.62),
    V(3.19, 0.93, 6.76), V(3.29, 0.75, 6.88), V(3.37, 0.54, 6.98), V(3.43, 0.37, 7.05)];
  const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = curva.getLength(), NT = 600, NRAD = 22, R0 = 0.058;
  const g = new THREE.TubeGeometry(curva, NT, R0, NRAD, false), p = g.attributes.position;
  for (let i = 0; i <= NT; i++) {                     // los anillos (cada 4,5 cm)
    const c = curva.getPointAt(i / NT), s = i / NT * L, u = (s / 0.045) % 1, rib = Math.pow(0.5 + 0.5 * Math.cos(u * TAU), 3);
    const k = (0.054 + 0.0075 * rib) / R0;
    for (let j = 0; j <= NRAD; j++) { const q = i * (NRAD + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); }
  }
  g.computeVertexNormals();
  const opM = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5, metalness: 0.05 });
  const xrM = new THREE.MeshStandardMaterial({ color: 0x1d2a33, roughness: 0.4, metalness: 0.05, transparent: true, opacity: 0.3, depthWrite: false });
  MANG = new THREE.Mesh(g, opM); MANG.castShadow = MANG.receiveShadow = true; MANG.renderOrder = 6; MANG.userData = { opM, xrM }; scene.add(MANG);
  W.curva = curva; W.Lm = L;
  // el racor del mangote (acoplado al de la bomba) y la alcachofa (rejilla de inox) en la punta, dentro del agua
  const r1 = racor(100, true); orientaRacor(r1, M0, V(-1, 0, 0), GB); scene.add(r1);
  const fin = curva.getPointAt(1), dfin = curva.getTangentAt(1).normalize();
  const rej = (() => { const c = lienzo(256, 256), x = c.getContext('2d'); x.fillStyle = '#b9bdc2'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#20262b';
    for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 12; xx++) { x.beginPath(); x.arc(10 + xx * 21.3 + (yy % 2) * 10, 16 + yy * 32, 7, 0, TAU); x.fill(); }
    const t = texDe(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; })();
  const alc = new THREE.Group(); alc.position.copy(fin); alc.quaternion.setFromUnitVectors(V(0, -1, 0), dfin); scene.add(alc);
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 32, 1, true), new THREE.MeshStandardMaterial({ map: rej, metalness: 0.75, roughness: 0.4, side: THREE.DoubleSide }));
  cuerpo.position.y = -0.11; alc.add(cuerpo);
  const fondo = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa9adb2, metalness: 0.8, roughness: 0.35 }));
  fondo.scale.y = 0.35; fondo.position.y = -0.21; alc.add(fondo);
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.077, 0.03, 32), new THREE.MeshStandardMaterial({ color: 0x9fa4aa, metalness: 0.85, roughness: 0.3 })); cuello.position.y = -0.005; alc.add(cuello);
  // rayos X: el agua que sube por dentro (del depósito a la bomba): un tubo translúcido con flechas que corren hacia la bomba
  const ch = (() => { const c = lienzo(256, 128), x = c.getContext('2d');
    x.fillStyle = 'rgba(72,214,255,0.26)'; x.fillRect(0, 0, 256, 128);
    x.fillStyle = 'rgba(150,236,255,0.96)'; x.beginPath(); x.moveTo(58, 64); x.lineTo(150, 14); x.lineTo(186, 14); x.lineTo(112, 64); x.lineTo(186, 114); x.lineTo(150, 114); x.closePath(); x.fill();
    const t = texDe(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const pts2 = [V(PC.x + 0.21, YA, ZA), V(XR, YA, ZA), ...pts];
  const curva2 = new THREE.CatmullRomCurve3(pts2, false, 'centripetal'), L2 = curva2.getLength();
  ch.repeat.set(L2 / 0.13, 3);
  FLUJO = new THREE.Mesh(new THREE.TubeGeometry(curva2, 420, 0.042, 16, false), new THREE.MeshBasicMaterial({ map: ch, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  FLUJO.renderOrder = 5; FLUJO.visible = false; scene.add(FLUJO);
  W.curva2 = curva2; W.L2 = L2;
  W.rim = curva.getPointAt(0.5);
  W.mangMed = curva.getPointAt(0.3);
}

// ------------------------------------------------------------------ las personas
async function personas() {
  await R.cargarCuerpos();
  BC = R.bombero({ cuerpo: 'hombre_alto', casco: 0xd9d6cf });                // trae un rollo de manguera al hombro por la acera
  BA = R.bombero({ cuerpo: 'hombre_ancho', era: false, visera: false });     // por la calzada, al otro lado de la autobomba
  BP = R.bombero({ cuerpo: 'hombre', era: false, visera: false, casco: 0xd9d6cf });   // el del móvil
  for (const P of [BC, BA, BP]) { scene.add(P.G); P.posar('depie'); }
  const rolloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#cfc8b6'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2a2622'; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill();
    g.strokeStyle = 'rgba(58,50,42,0.6)'; g.lineWidth = 2.4; g.beginPath();
    for (let a = 0; a < Math.PI * 18; a += 0.04) { const r = 32 + a * 1.68; g.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); }
    g.stroke(); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; })();
  const rolloCara = new THREE.MeshStandardMaterial({ map: rolloTex, roughness: 0.85 });
  ROLLO = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1).rotateZ(Math.PI / 2), [new THREE.MeshStandardMaterial({ color: 0xc9c2b0, roughness: 0.8 }), rolloCara, rolloCara]);
  ROLLO.castShadow = true; scene.add(ROLLO);
  // vecinos en la acera, detrás del cordón: miran la autobomba, el depósito, al bombero
  const C = [
    [5.25, 0.72, 'movil', 31, { cuerpo: 'mujer', pelo_largo: true }],
    [6.55, 0.95, 'señalando', 42, { arriba: 0x8a2f2a }],
    [7.75, 0.62, 'brazos_cruzados', 53, { abrigo: true }],
    [9.05, 0.9, 'manos_bolsillos', 64, { cuerpo: 'mujer' }],
  ];
  C.forEach(([x, z, pose, seed, o], i) => {
    const P = R.curioso({ seed, ...o }); P.G.position.set(x, hP(x, z), z); scene.add(P.G);
    P.G.rotation.y = Math.atan2(3.0 - x, 5.6 - z) + (i % 2 ? 0.15 : -0.1);
    P.G.updateMatrixWorld(true);
    const opc = {};
    if (pose === 'señalando') { const d = P.mesh.worldToLocal(V(3.4, 1.0, 6.6)).sub(V(0, 1.45, 0)).normalize(); opc.hacia = d; }
    P.vida = { pose, opc, x, z, yaw: P.G.rotation.y, seed, i };
    CUR.push(P);
  });
}
const cabezaDe = P => P.G.position.clone().add(V(0, P.info.H * 0.93, 0));
// BC: trae un rollo al hombro por la acera (z ≈ 2); luego lo deja en el suelo y mira el depósito
const BC_R = () => [{ t: -9, x: -3.2, z: 2.0 }, { t: -0.8, x: -3.2, z: 2.0 }, { t: TL.bc1, x: 9.55, z: 2.05 }, { t: 99, x: 9.55, z: 2.05 }];
function animBC(t) {
  const lleva = t < TL.bc1 + 0.25;
  R.recorrido(BC, BC_R(), t, { mirar: lleva ? null : V(3.5, 0.9, 7.0), kMirar: 1, seed: 7, vivo: 1, pose: () => (lleva ? ['hombro'] : ['depie']) });
  BC.G.position.y = hP(BC.G.position.x, BC.G.position.z);
  BC.G.updateMatrixWorld(true); BC.mesh.updateMatrixWorld(true);
  if (lleva && BC.rollo) { const c = BC.aMundo(BC.rollo.c), e = BC.rollo.eje.clone().transformDirection(BC.mesh.matrixWorld); ROLLO.position.copy(c); ROLLO.quaternion.setFromUnitVectors(V(1, 0, 0), e); ROLLO.scale.set(BC.rollo.ancho, BC.rollo.r, BC.rollo.r); }
  else { const p = BC.G.localToWorld(V(0.42, 0, 0.3)); ROLLO.position.set(p.x, hP(p.x, p.z) + 0.25, p.z); ROLLO.quaternion.setFromAxisAngle(UP, BC.G.rotation.y + Math.PI / 2); ROLLO.scale.set(0.09, 0.25, 0.25); }
}
// BA: baja por la calzada, al otro lado de la autobomba, hasta su costado; allí mira el depósito y el panel
const BA_R = () => [{ t: -9, x: 12.0, z: 10.6 }, { t: -2.5, x: 12.0, z: 10.6 }, { t: TL.ba1 - 2.6, x: 2.4, z: 10.35 }, { t: TL.ba1, x: 0.3, z: 7.85 }, { t: 99, x: 0.3, z: 7.85 }];
function animBA(t) {
  const anda = t < TL.ba1 + 0.2;
  R.recorrido(BA, BA_R(), t, { mirar: anda ? null : (Math.sin(t * 0.33) > 0 ? V(3.4, 0.9, 7.0) : V(2.0, 1.6, 5.8)), kMirar: 1, seed: 11, vivo: 1, pose: () => (anda ? null : ['brazos_cruzados']) });
  BA.G.position.y = 0;
}
// BP: llega por la acera desde detrás de la autobomba, se para de cara a la calzada y enseña el móvil con la mano derecha,
// a un lado del cuerpo (la izquierda, suelta). El móvil va por delante de la mano: la pantalla, siempre entera.
const BP_A = V(-2.6, 0, 3.1), BP_E = V(2.4, 0, 3.05), BP_F = V(4.3, 0, 2.0);
const rutaBP = () => [{ t: -9, x: BP_A.x, z: BP_A.z }, { t: TL.bp0, x: BP_A.x, z: BP_A.z }, { t: TL.bpE, x: BP_E.x, z: BP_E.z }, { t: TL.bp1, x: BP_F.x, z: BP_F.z }, { t: 99, x: BP_F.x, z: BP_F.z }];
function animBP(t) {
  const ruta = rutaBP();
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
    [-9, () => (i % 2 ? V(2.6, 1.2, 5.6) : V(3.5, 0.9, 7.0))],
    [3.0 + 0.3 * i, () => (i === 1 ? cabezaDe(BC) : V(2.4, 1.4, 5.8))],
    [TL.bc1 - 0.5 + 0.3 * i, () => (i % 2 ? cabezaDe(BC) : V(3.5, 0.9, 7.0))],
    [T.azul + 0.4 * i, () => (i === 2 ? cabezaDe(BA) : V(2.0, 1.8, 5.5))],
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
  for (const P of [BC, BA, BP, ...CUR]) {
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
function bpEn(t) {             // el sitio del bombero del móvil en t (la misma curva que R.recorrido: Hermite por las claves)
  const K = rutaBP(), n = K.length; if (t <= K[1].t) return V(K[1].x, 0, K[1].z); if (t >= K[n - 2].t) return V(K[n - 2].x, hP(K[n - 2].x, K[n - 2].z), K[n - 2].z);
  let i = 1; while (K[i + 1].t < t) i++;
  const m = j => { const a = K[j - 1], b = K[j + 1], c = K[j]; if (Math.hypot(c.x - a.x, c.z - a.z) < 0.02 || Math.hypot(b.x - c.x, b.z - c.z) < 0.02) return [0, 0]; return [(b.x - a.x) / (b.t - a.t), (b.z - a.z) / (b.t - a.t)]; };
  const a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h, u2 = u * u, u3 = u2 * u, ma = m(i), mb = m(i + 1);
  const f = (ca, j) => (2 * u3 - 3 * u2 + 1) * a[ca] + (u3 - 2 * u2 + u) * h * ma[j] + (-2 * u3 + 3 * u2) * b[ca] + (u3 - u2) * h * mb[j];
  const x = f('x', 0), z = f('z', 1); return V(x, hP(x, z), z);
}
function setupTimes() {
  T = { ...CUE, end: END };
  TL.bc1 = T.tres + 0.4;                                       // el del rollo llega junto al cordón
  TL.ba1 = T.roto + 3.0;                                       // el del otro lado llega al costado de la autobomba
  TL.bpE = T.detras + 0.1;                                     // el del móvil sale de detrás de la esquina de la autobomba…
  TL.bp1 = TL.bpE + 1.2;                                       // …y se para en la acera
  TL.bp0 = TL.bpE - 3.0;                                       // (echa a andar por la acera, detrás de la autobomba)
  TL.ph0 = TL.bp1 + 0.1;                                       // y sube el móvil
  TL.tema = T.estudiado - 0.05;                                // dentro del móvil: la página de los relojes
  TL.placa = T.elite - 0.3;
  TL.baja = wt(1, 'baja', 1, T.cero - 0.45);                  // la aguja del azul empieza a bajar
  TL.no7 = wt(7, 'no', 1, T.noroto - 0.5);                     // «¡No está roto!»
  W.yawBP = -0.08;
  const fw = V(Math.sin(W.yawBP), 0, Math.cos(W.yawBP));
  W.movil = BP_F.clone().add(V(0, hP(BP_F.x, BP_F.z) + 1.25, 0)).addScaledVector(fw, 0.36);
  KEYS = keysCamara(T, TL, { V, W, altoMovil: PH_H * PH_S, bpEn });
  // dónde queda de verdad el móvil en sus manos (con la cámara ya en su sitio): ahí apunta la cámara al final
  for (let i = 0; i < 2; i++) { const tm = TL.ph0 + 1.4, v = camVec(tm); cam.position.set(v[0], v[1], v[2]); animBP(tm); W.movil = PH.group.position.clone(); KEYS = keysCamara(T, TL, { V, W, altoMovil: PH_H * PH_S, bpEn }); }
}

// ------------------------------------------------------------------ los relojes, el agua y los rayos X en el tiempo
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function valor(k, t) {
  if (k === 'A') {                    // aspira: baja de 0 y se queda en el rojo, temblando
    const kb = e3(pr(t, TL.baja, T.cero + 0.1 - TL.baja)), tr = sm(TL.baja, T.cero + 0.3, t);
    return -0.012 + 0.006 * Math.sin(t * 9.0) - 0.5 * kb - 0.05 * win(t, T.eso, T.detras) + tr * (0.028 * Math.sin(t * 17.3) + 0.016 * Math.sin(t * 29.1 + 1.3) + 0.01 * Math.sin(t * 6.7));
  }
  if (k === 'B') { const kb = bk(pr(t, T.verde - 0.02, 0.62)); return kb * (8.2 + 0.12 * Math.sin(t * 11.3)); }
  const kb = bk(pr(t, T.morado - 0.02, 0.62)); return kb * (40 + 0.5 * Math.sin(t * 9.7 + 0.5));
}
function selDe(t) {
  const kV = win(t, T.verde - 0.12, T.morado - 0.08), kM = win(t, T.morado - 0.12, T.azul - 0.06), kA = win(t, T.azul - 0.1, T.detras - 0.15);
  return { sel: { A: kA, B: kV, C: kM }, dim: { A: Math.max(kV, kM), B: Math.max(kM, kA), C: Math.max(kV, kA) } };
}
const xrDe = t => sm(T.manovacuometro + 0.35, T.manovacuometro + 0.75, t) * (1 - sm(T.cero2 - 0.4, T.cero2, t));
function animRelojes(t) {
  const { sel, dim } = selDe(t);
  for (const k of ['A', 'B', 'C']) {
    const r = REL[k], th = r.f(valor(k, t));
    r.ag.rotation.z = -th;
    const s = sel[k] * (0.85 + 0.15 * Math.sin(t * 6.0)), d = dim[k];
    r.dialM.color.setScalar(mx(1, 0.42, d)); r.dialM.emissiveIntensity = 0.3 * sel[k];
    r.aroM.color.setHex(COL[k]).multiplyScalar(mx(1, 0.5, d)); r.aroM.emissiveIntensity = 0.55 * sel[k];
    r.selM.opacity = s;
  }
  const z = win(t, T.eso - 0.05, T.detras - 0.1), pu = 0.75 + 0.25 * Math.sin((t - T.eso) * 7.0);
  ZONA.m1.opacity = 0.26 * z * pu; ZONA.m2.opacity = 0.95 * z;
}
function animAgua(t) {
  AGUA.material.normalMap.offset.set(t * 0.021, t * 0.013);
  ESPUMA.material.map.rotation = -t * 2.3;
  const xr = xrDe(t);
  MANG.material = xr > 0.004 ? MANG.userData.xrM : MANG.userData.opM;
  MANG.userData.xrM.opacity = mx(1, 0.24, xr);
  for (const o of XRAY) { o.material.opacity = mx(1, 0.3, xr); o.material.depthWrite = xr < 0.004; }
  FLUJO.visible = xr > 0.004; FLUJO.material.opacity = xr;
  FLUJO.material.map.offset.x = t * 1.35 / 0.13;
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
// el foco, con tangentes monótonas (Steffen) por componente: no se pasa de largo ni vuelve atrás al dejar un reloj
function hermiteMono(t, get) {
  const K = KEYS, n = K.length;
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, u = Math.min(1, Math.max(0, (t - t0) / h));
  const tg = j => { const r = [0, 0, 0], pj = get(K[j]).toArray();
    if (j === 0 || j === n - 1) return r;
    const pa = get(K[j - 1]).toArray(), pb = get(K[j + 1]).toArray(), ha = K[j][0] - K[j - 1][0], hb = K[j + 1][0] - K[j][0];
    for (let c = 0; c < 3; c++) { const da = (pj[c] - pa[c]) / ha, db = (pb[c] - pj[c]) / hb;
      if (da * db <= 0) continue; const pm = (da * hb + db * ha) / (ha + hb);
      r[c] = Math.sign(da) * Math.min(Math.abs(da), Math.abs(db), 0.5 * Math.abs(pm)) * 2; }
    return r; };
  const p0 = get(K[i]).toArray(), p1 = get(K[i + 1]).toArray(), m0 = tg(i), m1 = tg(i + 1), u2 = u * u, u3 = u2 * u, o = [];
  for (let c = 0; c < 3; c++) o.push(p0[c] * (2 * u3 - 3 * u2 + 1) + m0[c] * h * (u3 - 2 * u2 + u) + p1[c] * (-2 * u3 + 3 * u2) + m1[c] * h * (u3 - u2));
  return V(o[0], o[1], o[2]);
}
function camVec(t) {
  const P = hermite(t, k => k[1]), Fo = hermiteMono(t, k => k[2]), s = hermite(t, k => V(k[3], k[4], 0));
  const v = apunta(P, Fo, s.x, s.y), u = hermite(t, k => k[5] || UP);
  v.push(u.x, u.y, u.z); return v;
}

// ------------------------------------------------------------------ la pantalla del móvil: el temario y, dentro, el tema
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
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
// 1 · el índice: el temario preparado (filas genéricas; la de BOMBAS · MANÓMETROS, marcada)
function pantallaIndice(x, ox, t) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#f4f4f2'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  T2(x, 'EL TEMARIO PREPARADO', 36, 232, 64, '#121417', 'left');
  T2(x, 'TEMA A TEMA', 36, 290, 44, '#8a8f96', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(36, 308, 140, 6);
  for (let i = 0; i < 8; i++) {
    const y = 344 + i * 112, es = i === 3, k = pr(t, TL.ph0 + 0.25 + i * 0.06, 0.25); if (k <= 0) continue;
    x.save(); x.globalAlpha = k;
    rrx(x, 28, y, SCR_W - 56, 96, 16); x.fillStyle = es ? '#fff3e8' : '#ffffff'; x.fill(); x.lineWidth = es ? 4 : 2; x.strokeStyle = es ? '#FF7A1A' : 'rgba(0,0,0,0.08)'; x.stroke();
    T2(x, `TEMA ${String(i + 1).padStart(2, '0')}`, 52, y + 62, 36, es ? '#FF7A1A' : '#8a8f96', 'left');
    if (es) T2(x, 'BOMBAS · MANÓMETROS', 206, y + 64, 40, '#121417', 'left');
    else { x.fillStyle = 'rgba(18,20,23,0.12)'; rrx(x, 206, y + 32, 150 + 120 * rnd(i * 3.1), 14, 7); x.fill(); rrx(x, 206, y + 58, 90 + 90 * rnd(i * 7.3), 10, 5); x.fill(); }
    x.restore();
  }
  const kt = pr(t, TL.tema - 0.3, 0.35);
  if (kt > 0 && kt < 1) { x.beginPath(); x.arc(SCR_W * 0.55, 344 + 3 * 112 + 48, 20 + 60 * kt, 0, TAU); x.fillStyle = `rgba(255,122,26,${0.4 * (1 - kt)})`; x.fill(); }
  cabecera(x, 'TEMARIO ÉLITE', 'TEMAS');
  x.restore();
}
// 2 · la página: los tres relojes (lo de la ficha)
const PUNTOS = [['#3b58b8', 'MANOVACUÓMETRO', 'AZUL · ASPIRACIÓN'], ['#47a447', 'MANÓMETRO DE BAJA PRESIÓN', 'VERDE (SEGÚN MODELOS)'], ['#a384db', 'MANÓMETRO DE ALTA PRESIÓN', 'MORADO (SEGÚN MODELOS)']];
function pantallaPagina(x, ox, t) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#2a2d33'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  const X0 = 16, Y0 = 154, Wp = SCR_W - 32, Hp = SCR_H - 170;
  x.fillStyle = '#ffffff'; x.fillRect(X0, Y0, Wp, Hp);
  T2(x, 'ÉLITE BOMBEROS · TEMA: BOMBAS', X0 + 24, Y0 + 44, 28, '#8a8f96', 'left');
  T2(x, 'LOS 3 RELOJES', X0 + 24, Y0 + 110, 64, '#121417', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(X0 + 24, Y0 + 124, 156, 6);
  PUNTOS.forEach(([col, a, b], i) => {
    const k = pr(t, TL.tema + 0.25 + i * 0.1, 0.25); if (k <= 0) return;
    x.save(); x.globalAlpha = k; const y = Y0 + 196 + i * 190;
    x.beginPath(); x.arc(X0 + 62, y + 46, 40, 0, TAU); x.fillStyle = '#f4f4f0'; x.fill(); x.lineWidth = 12; x.strokeStyle = col; x.stroke();
    x.strokeStyle = '#151515'; x.lineWidth = 5; x.beginPath(); x.moveTo(X0 + 62, y + 46); const an = [-1.15, -0.85, -0.47][i]; x.lineTo(X0 + 62 + Math.sin(an) * 30, y + 46 - Math.cos(an) * 30); x.stroke();
    T2(x, a, X0 + 122, y + 42, a.length > 16 ? 40 : 52, '#121417', 'left'); T2(x, b, X0 + 122, y + 90, 34, '#4a4f56', 'left');
    x.restore();
  });
  { const k = pr(t, TL.tema + 0.6, 0.3); if (k > 0) { x.save(); x.globalAlpha = k; const y = Y0 + 196 + 3 * 190 + 10;
    rrx(x, X0 + 14, y - 10, Wp - 28, 100, 14); x.fillStyle = '#eaf7ef'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1aa35a'; x.stroke();
    T2(x, 'SABER DIFERENCIARLOS ✓', X0 + 34, y + 56, 44, '#0b7a43', 'left'); x.restore(); } }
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
  cam.fov = v[6]; cam.near = cam.position.y < 1.2 && cam.position.distanceTo(V(TQ.x, YW, TQ.z)) < 1.0 ? 0.012 : 0.03; cam.far = 400;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  cam.layers.set(0); if (!soloModulo()) cam.layers.enable(1);
  animRelojes(t);
  animAgua(t);
  animBC(t); animBA(t); animBP(t); animCur(t);
  for (const P of [BC, BA, BP, ...CUR]) P.G.updateMatrixWorld(true);
  sombrasGente();
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); });
  if (PH.group.visible) pintarPantalla(t);
  cam.updateMatrixWorld(true);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84', BLUE2 = '#5B86FF', PURPLE2 = '#B48CFF';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
const TY = 1480;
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
// la «?» junto a la aguja del azul
function interrogante(t, a) {
  if (a <= 0.01) return;
  const q = proj(enReloj('A', -0.03, 0.045)); if (!q.ok) return;
  const k = bk(pr(t, T.roto - 0.05, 0.4)), x = cl(q.x - 170, 90, W2 - 90), y = cl(q.y - 150, 740, 1400);
  g.save(); g.globalAlpha = cl(a); g.translate(x, y + 6 * Math.sin(t * 3.2)); g.scale(k, k);
  g.beginPath(); g.arc(0, 0, 66, 0, TAU); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 6; g.strokeStyle = RED2; g.stroke();
  txt('?', 0, 34, 100, RED2, 400, 'center', 'Bebas'); g.restore();
}
// 1 · 2 · 3: los tres relojes, contados uno a uno (círculos blancos como las letras de la foto)
function cuenta(t, a) {
  if (a <= 0.01) return;
  [['A', -0.05, 0.075], ['B', -0.05, 0.075], ['C', 0.05, -0.075]].forEach(([k, lx, ly], i) => {
    const q = proj(enReloj(k, lx, ly, 0.04)); if (!q.ok) return;
    const t0 = T.tres - 0.05 + i * 0.16, kk = bk(pr(t, t0, 0.35)); if (kk <= 0) return;
    g.save(); g.globalAlpha = cl(a) * cl(pr(t, t0, 0.12)); g.translate(q.x, q.y); g.scale(kk, kk);
    g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(8,10,14,0.9)'; g.stroke();
    txt(String(i + 1), 0, 21, 60, '#0A0C10', 400, 'center', 'Bebas'); g.restore();
  });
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
  bloque(t, pr(t, wt(9, 'el', 1, t1 - 0.12) - 0.1, 0.25), [
    { px: 66, col: '#FFFFFF', key: ['TEMARIO', 'PREPARADO'], kcol: GOLD2, w: [['EL', wt(9, 'el', 1, t1 - 0.12) - 0.06], ['TEMARIO', t1], ['PREPARADO', wt(9, 'preparado', 1, t1 + 0.45) - 0.06]] },
    { px: 46, col: '#C9CED6', w: [['PARA', wt(9, 'para', 1, T.escape - 0.6) - 0.06], ['QUE', wt(9, 'que', 1, T.escape - 0.5) - 0.06], ['NO', wt(9, 'no', 1, T.escape - 0.35) - 0.06], ['SE', wt(9, 'se', 1, T.escape - 0.22) - 0.06],
      ['TE', wt(9, 'te', 1, T.escape - 0.14) - 0.06], ['ESCAPE', T.escape - 0.06], ['NADA', T.nada - 0.06]] }], { y: 776 });
  const kp = pr(t, T.precio - 0.08, 0.3);
  if (kp > 0) { g.save(); g.globalAlpha = kp; const s2 = mx(0.7, 1, bk(pr(t, T.precio - 0.08, 0.45))); g.translate(540, 950); g.scale(s2, s2); pastilla(0, 0, '75 €', '#FFFFFF', '#0A0C10', 76); g.restore(); }
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    // 1 · el gancho: tu bomba aspira agua; esta aguja baja de 0
    bloque(t, win(t, T.bomba - 0.12, T.aguja - 0.15), [
      { px: 96, col: '#FFFFFF', key: ['BOMBA'], kcol: GOLD2, w: [['TU', wt(1, 'tu', 1, T.bomba - 0.12) - 0.04], ['BOMBA', T.bomba - 0.06]] },
      { px: 76, col: '#FFFFFF', key: ['ASPIRANDO'], kcol: CYAN2, w: [['ESTÁ', wt(1, 'está', 1, T.aspirando - 0.15) - 0.06], ['ASPIRANDO', T.aspirando - 0.06], ['AGUA', T.agua - 0.06]] }], { top: 1450 });
    const punta = () => { const th = REL.A.f(valor('A', t)); return enReloj('A', Math.sin(th) * 0.047, Math.cos(th) * 0.047, 0.034); };
    rotulo(win(t, T.aguja - 0.08, TL.baja), punta(), -120, -300, 330, 92, () => chip('ESTA AGUJA', GOLD2, 60), 1420, 520);
    rotulo(win(t, TL.baja, T.roto - 0.32), punta(), -120, -300, 330, 92, () => chip('BAJA DE 0', RED2, 60), 1420, 520);
    // 2 · ¿se ha roto?; sí / no; comenta
    bloque(t, win(t, T.roto - 0.3, T.comenta - 0.1), [
      { px: 116, col: '#FFFFFF', key: ['ROTO?'], kcol: RED2, w: [['¿SE', wt(2, 'se', 1, T.roto - 0.25) - 0.04], ['HA', wt(2, 'ha', 1, T.roto - 0.1) - 0.05], ['ROTO?', T.roto - 0.06]] }], { top: 472 });
    interrogante(t, win(t, T.roto - 0.05, T.tres - 0.12));
    { const fin = 1 - sm(T.tres - 0.25, T.tres + 0.05, t), kS = pr(t, T.si - 0.06, 0.3), kN = pr(t, T.no - 0.06, 0.3);
      if (kS * fin > 0.01) { g.save(); g.globalAlpha = kS * fin; g.translate(540, TY); cara('SÍ', 'SE HA ROTO', RED2, kS, 70); g.restore(); }
      if (kN * fin > 0.01) { g.save(); g.globalAlpha = kN * fin; g.translate(540, TY + 140); cara('NO', 'NO SE HA ROTO', GOLD2, kN, 70); g.restore(); } }
    bloque(t, win(t, T.comenta - 0.1, T.tres - 0.12), [
      { px: 96, col: '#FFFFFF', key: ['SÍ', 'NO'], kcol: GOLD2, w: [['💬', T.comenta - 0.1], ['COMENTA', T.comenta - 0.08], ['SÍ', T.si - 0.06], ['O', wt(2, 'o', 1, T.no - 0.15) - 0.06], ['NO', T.no - 0.06]] },
      { px: 56, col: '#C9CED6', w: [['LA', wt(2, 'la', 1, T.respuesta - 0.15) - 0.06], ['RESPUESTA,', T.respuesta - 0.06], ['AL', wt(2, 'al', 1, T.final - 0.15) - 0.06], ['FINAL', T.final - 0.06]] }], { top: 472 });
    // 3 · hay tres relojes y hay que saber diferenciarlos
    bloque(t, win(t, T.tres - 0.2, T.modelos - 0.1), [
      { px: 104, col: '#FFFFFF', key: ['3'], kcol: GOLD2, w: [['HAY', wt(3, 'hay', 1, T.tres - 0.12) - 0.05], ['3', T.tres - 0.06], ['RELOJES', T.relojes - 0.06]] },
      { px: 60, col: '#FFFFFF', key: ['DIFERENCIARLOS'], kcol: GOLD2, w: [['HAY', wt(3, 'hay', 2, T.diferenciarlos - 0.5) - 0.06], ['QUE', wt(3, 'que', 1, T.diferenciarlos - 0.36) - 0.06], ['SABER', wt(3, 'saber', 1, T.diferenciarlos - 0.28) - 0.06], ['DIFERENCIARLOS', T.diferenciarlos - 0.06]] }], { top: 472 });
    cuenta(t, win(t, T.tres - 0.1, T.modelos - 0.05));
    // 4 · el verde: manómetro de baja presión (según modelos)
    bloque(t, win(t, T.modelos - 0.15, T.morado - 0.12), [
      { px: 46, col: '#C9CED6', w: [['SEGÚN', wt(4, 'según', 1, T.modelos - 0.25) - 0.05], ['MODELOS', T.modelos - 0.06]] },
      { px: 100, col: '#FFFFFF', key: ['VERDE'], kcol: GREEN2, w: [['EL', wt(4, 'el', 1, T.verde - 0.12) - 0.05], ['VERDE', T.verde - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['BAJA'], kcol: GREEN2, w: [['MANÓMETRO', T.manometro - 0.06], ['DE', wt(4, 'de', 1, T.baja - 0.08) - 0.05], ['BAJA', T.baja - 0.06], ['PRESIÓN', T.presion - 0.06]] }], { top: 472 });
    // 5 · el morado: manómetro de alta presión (según modelos)
    bloque(t, win(t, T.morado - 0.15, T.azul - 0.12), [
      { px: 100, col: '#FFFFFF', key: ['MORADO'], kcol: PURPLE2, w: [['Y', wt(5, 'y', 1, T.morado - 0.12) - 0.04], ['EL', wt(5, 'el', 1, T.morado - 0.06) - 0.04], ['MORADO', T.morado - 0.06]] },
      { px: 64, col: '#FFFFFF', key: ['ALTA'], kcol: PURPLE2, w: [['MANÓMETRO', wt(5, 'el', 2, T.alta - 0.3) - 0.06], ['DE', wt(5, 'de', 1, T.alta - 0.14) - 0.05], ['ALTA', T.alta - 0.06], ['PRESIÓN', T.presion2 - 0.06]] },
      { px: 46, col: '#C9CED6', w: [['(SEGÚN', T.morado + 0.25], ['MODELOS)', T.morado + 0.3]] }], { top: 472 });
    // 6 · ¿y el azul? el manovacuómetro: el de la aspiración
    bloque(t, win(t, T.azul - 0.15, T.eso - 0.1), [
      { px: 100, col: '#FFFFFF', key: ['AZUL?'], kcol: BLUE2, w: [['¿Y', wt(6, 'y', 1, T.azul - 0.12) - 0.04], ['EL', wt(6, 'el', 1, T.azul - 0.06) - 0.04], ['AZUL?', T.azul - 0.06]] },
      { px: 84, col: '#FFFFFF', key: ['MANOVACUÓMETRO'], kcol: BLUE2, w: [['MANOVACUÓMETRO', T.manovacuometro - 0.06]] },
      { px: 60, col: '#FFFFFF', key: ['ASPIRACIÓN'], kcol: CYAN2, w: [['EL', wt(6, 'el', 3, T.aspiracion - 0.3) - 0.05], ['DE', wt(6, 'de', 1, T.aspiracion - 0.2) - 0.05], ['LA', wt(6, 'la', 1, T.aspiracion - 0.12) - 0.05], ['ASPIRACIÓN', T.aspiracion - 0.06]] }], { top: 472 });
    rotulo(win(t, T.aspiracion - 0.08, T.cero2 - 0.35), W.curva.getPointAt(0.34), -230, 120, 360, 92, () => chip('💧 ASPIRACIÓN', CYAN2, 58), 1500, 980);
    // 7 · por eso baja de 0; la zona roja; ¡NO ESTÁ ROTO ✓!
    bloque(t, win(t, T.eso - 0.15, T.detras - 0.1), [
      { px: 100, col: '#FFFFFF', key: ['BAJA', 'DE', '0'], kcol: RED2, w: [['POR', wt(7, 'por', 1, T.eso - 0.08) - 0.04], ['ESO', T.eso - 0.06], ['BAJA', wt(7, 'baja', 1, T.cero2 - 0.4) - 0.06], ['DE', wt(7, 'de', 1, T.cero2 - 0.08) - 0.05], ['0', T.cero2 - 0.06]] }], { top: 472 });
    rotulo(win(t, T.cero2 - 0.1, T.detras - 0.2), enReloj('A', -0.047, 0.016, 0.034), -60, -320, 460, 92, () => chip('BAJO 0 = ASPIRANDO', RED2, 58), 1400, 670);
    bloque(t, win(t, TL.no7 - 0.1, T.detras + 0.3), [{ px: 112, col: '#FFFFFF', key: ['ROTO'], kcol: GREEN2, w: [['NO', TL.no7 - 0.04], ['ESTÁ', wt(7, 'está', 1, T.noroto - 0.25) - 0.05], ['ROTO', T.noroto - 0.04], ['✓', T.noroto + 0.1]] }], { y: 1660, borde: GREEN2 });
    // 8 · detrás de cada pregunta de examen hay algo que deberías haber estudiado
    bloque(t, win(t, T.detras - 0.1, TL.placa + 0.05), [
      { px: 60, col: '#FFFFFF', w: [['DETRÁS', T.detras - 0.06], ['DE', wt(8, 'de', 1, T.pregunta - 0.35) - 0.05], ['CADA', wt(8, 'cada', 1, T.pregunta - 0.22) - 0.05]] },
      { px: 84, col: '#FFFFFF', key: ['EXAMEN'], kcol: GOLD2, w: [['PREGUNTA', T.pregunta - 0.06], ['DE', wt(8, 'de', 2, T.examen - 0.12) - 0.05], ['EXAMEN', T.examen - 0.06]] },
      { px: 48, col: '#C9CED6', key: ['ESTUDIADO'], kcol: GOLD2, w: [['HAY', wt(8, 'hay', 1, T.examen + 0.45) - 0.05], ['ALGO', wt(8, 'algo', 1, T.examen + 0.65) - 0.05], ['QUE', wt(8, 'que', 1, T.examen + 0.8) - 0.05],
        ['DEBERÍAS', wt(8, 'deberías', 1, T.estudiado - 0.7) - 0.05], ['HABER', wt(8, 'haber', 1, T.estudiado - 0.2) - 0.05], ['ESTUDIADO', T.estudiado - 0.06]] }], { top: 472 });
    // 9 · la venta
    placa(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones: la cámara a ≥ 2,5 m de las personas; nada
// atraviesa el depósito ni el mangote
function distancias(paso = 0.05) {
  const L = [['BC', BC], ['BA', BA], ['BP', BP], ...CUR.map((c, i) => ['C' + i, c])], out = {};
  for (let t = 0; t <= T.end; t += paso) {
    update(t);
    for (const [n, P] of L) {
      const p = P.G.position, c = cam.position, y = cl(c.y, p.y, p.y + P.info.H), d = Math.hypot(c.x - p.x, c.y - y, c.z - p.z);
      if (!out[n] || d < out[n].d) out[n] = { d: +d.toFixed(2), t: +t.toFixed(2) };
    }
  }
  return out;
}
function choques(paso = 0.02) {           // la cámara frente al depósito (lona, dobladillo y agua), al mangote y al cofre; el mangote frente a la lona
  const out = { lona: 9, agua: 9, mangote: 9, cofre: 9, mangLona: 9 }, pts = W.curva.getSpacedPoints(500);
  for (let t = 0; t <= T.end; t += paso) {
    const v = camVec(t), c = V(v[0], v[1], v[2]), rh = Math.hypot(c.x - TQ.x, c.z - TQ.z);
    out.lona = Math.min(out.lona, Math.hypot(rh - RTQ, Math.max(0, c.y - HTQ)) - 0.02);
    if (rh < RTQ) out.agua = Math.min(out.agua, c.y - YW);
    for (const p of pts) out.mangote = Math.min(out.mangote, p.distanceTo(c) - 0.062);
    if (c.y > MY0 && c.y < MY1 && c.z > MZ0 && c.z < MZ1) out.cofre = Math.min(out.cofre, c.x - MX1);
  }
  for (const p of pts) { const rh = Math.hypot(p.x - TQ.x, p.z - TQ.z);
    out.mangLona = Math.min(out.mangLona, Math.hypot(rh - RTQ, p.y - HTQ) - 0.02 - 0.0615, p.y < HTQ ? Math.abs(rh - RTQ) - 0.0615 : 9); }
  for (const k in out) out[k] = +out[k].toFixed(3);
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 5.0); };
window.DBG = { get E() { return E; }, scene, cam, THREE, renderer, update, overlay, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, proj, distancias, choques,
  get W() { return W; }, get REL() { return REL; }, get B() { return { BC, BA, BP }; }, get CUR() { return CUR; }, get PH() { return PH; }, hP, soloModulo, valor };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    try { LIN = await (await fetch('../tiempos.json')).json(); } catch (e) { LIN = null; }
    await build();
    await R.listo();
    setupTimes();
    // compila con todo a la vista (rayos X y zona roja incluidos), así no hay tirones
    const todas = () => { cam.layers.enableAll(); for (const P of [BC, BA, BP, ...CUR]) P.G.visible = true; };
    update(T.aspiracion + 0.3); PH.group.visible = true; FLUJO.visible = true; todas(); renderer.compile(scene, cam);
    update(T.cero2 + 0.3); todas(); renderer.compile(scene, cam);
    update(0); todas(); renderer.compile(scene, cam); update(0);
    window.READY3D = true;
  } catch (e) { window.failed = 'manometros: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
