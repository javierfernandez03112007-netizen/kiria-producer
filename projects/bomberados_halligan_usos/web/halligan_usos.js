// «¿Para qué se usa?» — la BARRA HALLIGAN y cómo funciona. v2: SOLO lo que escribe Adrián (Élite Bomberos; Notion «DOMINGO 13»).
// Plató limpio de luz de día (ciclorama claro), sin historia: ni humo, ni fuego, ni personas. La Halligan, en grande, lo hace
// todo ella sola, como en una demostración técnica:
//  1 · entra girando en el aire y aterriza de pie («¿Sabes para qué se usa esta herramienta?»);
//  2 · sobre una caja de chapa: PALANCA (levanta la caja por un canto), CORTA METAL (la parte plana raja la tapa), GOLPEA (golpe
//      seco con la base) y PERFORA (el pico agujerea la tapa);
//  3 · lupa: PICO y PARTE PLANA (con su base para golpear) en un extremo; en el otro, la GARRA en forma de tenaza;
//  4 · el muro de prácticas, un uso por palabra (contador USOS n/6): PUERTA (la garra en la rendija y se abre), VENTANA (se abre),
//      CERRADURA (la garra saca el bombín), CANDADO (el pico en el arco y se parte), CHAPA (el pico la perfora y se abre en V) y
//      PERSIANA (la levanta y queda calzada debajo: apuntala);
//  5 · ¿cuántos usos sabías? (botones 0–6); 6–8 · la venta con las frases de Adrián (apuntes que no terminan nunca → temario
//      resumido, organizado y actualizado → 75 €/mes, todo desde el minuto 1, en PDF).
// Imagen nítida (sin bloom, sin desenfoque, sin estelas); la cámara no para (una curva Hermite); nada atraviesa nada.
// Todo es función pura de t.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeHalligan } from './halligan_obj.js';

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.08 });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf2efea);
const cam = new THREE.PerspectiveCamera(44, W2 / H2, 0.02, 300);
scene.add(cam);

// ------------------------------------------------------------------ el plató
// Suelo y ciclorama a lo largo de X; el muro de prácticas (seis módulos) con la cara delantera en z ≈ ZW; delante, la caja de
// chapa (PC) y el sitio donde aterriza la barra (PB).
const ZW = -1.0, Y0 = 0.04;                                   // Y0: encima de las bases de acero de los módulos
const XP = -3.2, XV = -1.95, XC = -0.7, XK = 0.5, XH = 1.7, XS = 3.0;
const PC = V(0.5, 0, 0.75), CW = 0.55, CHh = 0.3, CD = 0.38, CY0 = 0.04, CTOP = CY0 + CHh;
const PB = V(-0.12, 0, 0.75);
const PYB0 = Y0 + 0.012, PYB1 = Y0 + 0.932, PYBF = Y0 + 0.4425 + 0.358 + 0.001;   // la persiana: cerrada, subida y calzada
const CAND0 = V(XK + 0.052, Y0 + 0.86, ZW + 0.225 + 0.02);           // el candado (origen: la altura de la argolla)
let E, HAL, BOMB0 = null;
let PUERTA, VENTANA, BOMBIN, CANDADO, ARCO, FLAP, AGUJERO, PERS, PERS_RIEL, CAJA, CORTE, HOYO, MARCAS = [];
const mat = {};
function caja(w, h, d, m, x, y, z, metros = 1, padre = scene) { const g2 = R.uvMundo(new THREE.BoxGeometry(w, h, d), metros); const b = new THREE.Mesh(g2, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; padre.add(b); return b; }
function cil(r, h, m, x, y, z, padre = scene, seg = 20) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; padre.add(c); return c; }

function ciclorama(m, w = 44, zW = -3.6, r = 2.4, h = 14) {
  const prof = [[18, 0], [zW + r, 0]];
  for (let i = 1; i <= 18; i++) { const a = i / 18 * Math.PI / 2; prof.push([zW + r - Math.sin(a) * r, r - Math.cos(a) * r]); }
  prof.push([zW, h]);
  const pos = [], uv = [], idx = []; let acc = 0;
  prof.forEach(([z, y], i) => { if (i) acc += Math.hypot(z - prof[i - 1][0], y - prof[i - 1][1]); pos.push(-w / 2, y, z, w / 2, y, z); uv.push(-w / 4, -acc / 2, w / 4, -acc / 2); });
  for (let i = 0; i < prof.length - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const c = new THREE.Mesh(geo, m); c.receiveShadow = true; scene.add(c); return c;
}
function base(x, w = 1.2, d = 0.62) { return caja(w, Y0, d, mat.base, x, Y0 / 2, ZW, 1); }

// la PUERTA de madera en su marco (abre hacia dentro: bisagras por dentro, a la izquierda)
function makePuerta() {
  base(XP, 1.25);
  caja(0.08, 2.2, 0.14, mat.marco, XP - 0.49, Y0 + 1.1, ZW, 1);
  caja(0.08, 2.2, 0.14, mat.marco, XP + 0.49, Y0 + 1.1, ZW, 1);
  caja(1.06, 0.08, 0.14, mat.marco, XP, Y0 + 2.11, ZW, 1);
  const piv = new THREE.Group(); piv.position.set(XP - 0.448, Y0, ZW - 0.0225); scene.add(piv);
  caja(0.896, 2.055, 0.045, mat.madera, 0.448, 0.01 + 1.0275, 0.0225, 1, piv);
  // cuarterones (molduras) y el picaporte
  for (const [y, h] of [[0.55, 0.75], [1.5, 0.85]]) for (const x of [0.25, 0.646]) caja(0.3, h, 0.01, mat.maderaO, x, y, 0.05, 1, piv);
  const pom = caja(0.04, 0.16, 0.012, mat.laton, 0.83, 1.0, 0.051, 1, piv);
  const man = caja(0.12, 0.02, 0.02, mat.laton, 0.78, 1.03, 0.068, 1, piv);
  PUERTA = piv;
}
// la VENTANA en un paño de ladrillo (abre hacia dentro, bisagras a la izquierda)
function makeVentana() {
  base(XV, 1.25);
  const w = 1.15, h = 2.3, d = 0.2, ow = 0.8, oy0 = 1.0, oy1 = 1.8, sw = (w - ow) / 2;
  caja(sw, h, d, mat.ladrillo, XV - ow / 2 - sw / 2, Y0 + h / 2, ZW, 1.2);
  caja(sw, h, d, mat.ladrillo, XV + ow / 2 + sw / 2, Y0 + h / 2, ZW, 1.2);
  caja(ow, oy0, d, mat.ladrillo, XV, Y0 + oy0 / 2, ZW, 1.2);
  caja(ow, h - oy1, d, mat.ladrillo, XV, Y0 + (oy1 + h) / 2, ZW, 1.2);
  caja(ow + 0.06, 0.04, d + 0.06, mat.piedra, XV, Y0 + oy0 - 0.02 + 0.02, ZW + 0.03, 1);      // vierteaguas
  // el cerco fijo (aluminio blanco) y la hoja con su cristal
  const al = mat.aluminio, e = 0.04;
  caja(ow, e, 0.06, al, XV, Y0 + oy0 + e / 2 + 0.02, ZW, 1); caja(ow, e, 0.06, al, XV, Y0 + oy1 - e / 2, ZW, 1);
  caja(e, oy1 - oy0, 0.06, al, XV - ow / 2 + e / 2, Y0 + (oy0 + oy1) / 2, ZW, 1); caja(e, oy1 - oy0, 0.06, al, XV + ow / 2 - e / 2, Y0 + (oy0 + oy1) / 2, ZW, 1);
  const piv = new THREE.Group(); piv.position.set(XV - ow / 2 + e, Y0 + oy0 + e + 0.02, ZW - 0.02); scene.add(piv);
  const hw = ow - 2 * e - 0.004, hh = oy1 - oy0 - 2 * e - 0.024;
  caja(hw, 0.05, 0.04, al, hw / 2, 0.025, 0.02, 1, piv); caja(hw, 0.05, 0.04, al, hw / 2, hh - 0.025, 0.02, 1, piv);
  caja(0.05, hh, 0.04, al, 0.025, hh / 2, 0.02, 1, piv); caja(0.05, hh, 0.04, al, hw - 0.025, hh / 2, 0.02, 1, piv);
  const vid = new THREE.Mesh(new THREE.PlaneGeometry(hw - 0.1, hh - 0.1), mat.cristal); vid.position.set(hw / 2, hh / 2, 0.02); piv.add(vid);
  caja(0.02, 0.1, 0.015, al, hw - 0.06, hh / 2, 0.048, 1, piv);                                 // la manilla
  VENTANA = piv; VENTANA.userData = { hw, hh };
}
// la CERRADURA: puerta de acero con su bombín (se queda cerrada; la garra le saca el bombín)
function makeCerradura() {
  base(XC, 1.25);
  caja(0.08, 2.2, 0.14, mat.aceroO, XC - 0.49, Y0 + 1.1, ZW, 1); caja(0.08, 2.2, 0.14, mat.aceroO, XC + 0.49, Y0 + 1.1, ZW, 1);
  caja(1.06, 0.08, 0.14, mat.aceroO, XC, Y0 + 2.11, ZW, 1);
  caja(0.896, 2.055, 0.05, mat.acero, XC, Y0 + 0.01 + 1.0275, ZW, 1);
  caja(0.05, 0.2, 0.006, mat.cromo, XC + 0.34, Y0 + 1.0, ZW + 0.028, 1);                         // el escudo
  caja(0.13, 0.024, 0.024, mat.cromo, XC + 0.29, Y0 + 1.1, ZW + 0.043, 1);                        // la manivela
  cil(0.008, 0.03, mat.cromo, XC + 0.34, Y0 + 1.1, ZW + 0.04).rotation.x = Math.PI / 2;
  const hueco = new THREE.Mesh(new THREE.CircleGeometry(0.0165, 24), new THREE.MeshBasicMaterial({ color: 0x050505 })); hueco.position.set(XC + 0.34, Y0 + 0.98, ZW + 0.0315); scene.add(hueco);
  const b = new THREE.Group(); scene.add(b);
  const cu = cil(0.016, 0.07, mat.laton, 0, 0, 0, b, 24); cu.rotation.x = Math.PI / 2;
  const ra = caja(0.003, 0.012, 0.002, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 }), 0, 0.002, 0.0352, 1, b);
  BOMBIN = b; BOMBIN.userData.casa = V(XC + 0.34, Y0 + 0.98, ZW + 0.0315 + 0.018 - 0.035);
}
// el CANDADO: armario de acero con su pasador; el candado cuelga de la argolla
function makeCandado() {
  base(XK, 1.1);
  const w = 0.82, h = 1.25, d = 0.45, Zf = ZW + d / 2;
  caja(w, h, d, mat.acero, XK, Y0 + h / 2, ZW, 1);
  caja(0.006, h - 0.06, 0.004, new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.7 }), XK, Y0 + h / 2, Zf + 0.001, 1);   // la junta de las dos hojas
  for (const y of [0.25, 1.0]) for (const s of [-1, 1]) caja(0.02, 0.09, 0.02, mat.aceroO, XK + s * (w / 2 - 0.02), Y0 + y, Zf + 0.008, 1);
  caja(1.1, Y0, 0.42, mat.base, XK, Y0 / 2, ZW + 0.31 + 0.21, 1);                                  // más base delante (ahí cae el candado)
  caja(0.14, 0.045, 0.006, mat.cromo, XK - 0.035, Y0 + 0.86, Zf + 0.004, 1);                        // la aldaba
  const c = new THREE.Group(); c.position.copy(CAND0); scene.add(c);
  // la argolla del pasador (horizontal, sale de la puerta) y el candado enganchado en ella (como dos eslabones)
  const arg = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0045, 10, 24, Math.PI), mat.cromo); arg.castShadow = true;
  arg.position.set(-0.022, 0, -0.013); arg.rotation.set(Math.PI / 2, 0, 0); c.add(arg);
  caja(0.058, 0.066, 0.026, mat.laton, 0, -0.063, 0, 1, c);
  const ar = new THREE.Group(); c.add(ar);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 10, 28, Math.PI), mat.cromo); aro.castShadow = true; aro.position.y = -0.004; ar.add(aro);
  for (const s2 of [-1, 1]) cil(0.005, 0.026, mat.cromo, s2 * 0.022, -0.017, 0, ar, 10);
  CANDADO = c; ARCO = ar;
}
// la CHAPA: una plancha de acero en su bastidor; la uve está recortada y se abre (ExtrudeGeometry: la misma UV a los dos lados)
function makeChapa() {
  base(XH, 1.2);
  for (const s of [-1, 1]) caja(0.05, 1.85, 0.05, mat.aceroO, XH + s * 0.5, Y0 + 0.925, ZW, 1);
  caja(1.05, 0.05, 0.05, mat.aceroO, XH, Y0 + 1.85 - 0.025, ZW, 1);
  caja(1.05, 0.05, 0.05, mat.aceroO, XH, Y0 + 0.2, ZW, 1);
  const x0 = -0.475, x1 = 0.475, y0 = Y0 + 0.225, y1 = Y0 + 1.8, A = V(0, Y0 + 1.22, 0), B0 = V(-0.3, Y0 + 0.5, 0), B1 = V(0.3, Y0 + 0.5, 0);
  const sh = new THREE.Shape(); sh.moveTo(x0, y0); sh.lineTo(x1, y0); sh.lineTo(x1, y1); sh.lineTo(x0, y1); sh.closePath();
  const ho = new THREE.Path(); ho.moveTo(B0.x, B0.y); ho.lineTo(B1.x, B1.y); ho.lineTo(A.x, A.y); ho.closePath(); sh.holes.push(ho);
  const g1 = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false }); g1.translate(XH, 0, ZW - 0.0015);
  const pl = new THREE.Mesh(g1, mat.chapa); pl.castShadow = pl.receiveShadow = true; scene.add(pl);
  const tri = new THREE.Shape(); tri.moveTo(B0.x, 0); tri.lineTo(B1.x, 0); tri.lineTo(A.x, A.y - B0.y); tri.closePath();
  const g2 = new THREE.ExtrudeGeometry(tri, { depth: 0.003, bevelEnabled: false }); g2.translate(0, 0, -0.0015);
  // UV iguales a las de la plancha (la textura sigue sin corte mientras la uve está cerrada)
  const uvA = g2.attributes.uv, pA = g2.attributes.position; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, pA.getX(i), pA.getY(i) + B0.y);
  const piv = new THREE.Group(); piv.position.set(XH, B0.y, ZW); scene.add(piv);
  const fl = new THREE.Mesh(g2, mat.chapa); fl.castShadow = fl.receiveShadow = true; piv.add(fl);
  const ag = new THREE.Mesh(new THREE.CircleGeometry(0.019, 24), new THREE.MeshBasicMaterial({ color: 0x080808 })); ag.position.set(0, A.y - B0.y - 0.035, 0.0018); ag.visible = false; piv.add(ag);
  FLAP = piv; AGUJERO = ag; FLAP.userData = { A: V(XH, A.y, ZW), B0: V(XH + B0.x, B0.y, ZW), B1: V(XH + B1.x, B1.y, ZW) };
}
// la PERSIANA metálica en su hueco (sube y la barra queda calzada debajo)
let LAMAS = null;
function makePersiana() {
  base(XS, 1.5);
  for (const s of [-1, 1]) caja(0.08, 2.2, 0.12, mat.aceroO, XS + s * 0.66, Y0 + 1.1, ZW, 1);
  caja(1.44, 0.32, 0.34, mat.acero, XS, Y0 + 2.2 + 0.16, ZW - 0.06, 1);                            // el cajón
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x2 = c.getContext('2d');
  for (let i = 0; i < 8; i++) { const y = i * 32; const gr = x2.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#9aa0a6'); gr.addColorStop(0.45, '#d3d7db'); gr.addColorStop(0.85, '#8a9096'); gr.addColorStop(1, '#3b3f44'); x2.fillStyle = gr; x2.fillRect(0, y, 64, 32); }
  LAMAS = new THREE.CanvasTexture(c); LAMAS.colorSpace = THREE.SRGBColorSpace; LAMAS.wrapS = LAMAS.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: LAMAS, metalness: 0.55, roughness: 0.45 });
  PERS = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1, 0.012), m); PERS.castShadow = PERS.receiveShadow = true; scene.add(PERS);
  PERS_RIEL = caja(1.24, 0.05, 0.08, mat.aceroO, XS, 0, ZW + 0.02, 1);
  // detrás del hueco, oscuro (el local)
  caja(1.24, 2.2, 0.02, new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.9 }), XS, Y0 + 1.1, ZW - 0.32, 1);
}
function setPersiana(yb) {      // yb: altura del borde de abajo del riel
  const top = Y0 + 2.2, h = top - (yb + 0.05);
  PERS.scale.y = Math.max(0.001, h); PERS.position.set(XS, yb + 0.05 + h / 2, ZW);
  LAMAS.repeat.set(1, Math.max(0.01, h) / 0.32);
  PERS_RIEL.position.y = yb + 0.025;
}
// la CAJA de chapa (palanca, corte, golpe, perforación), sobre dos rastreles
function makeCaja() {
  for (const s of [-1, 1]) caja(0.06, CY0, CD + 0.06, mat.maderaO, PC.x + s * 0.18, CY0 / 2, PC.z, 1);
  const piv = new THREE.Group(); piv.position.set(PC.x + CW / 2, CY0, PC.z); scene.add(piv);
  caja(CW, CHh, CD, mat.cajaM, -CW / 2, CHh / 2, 0, 1, piv);
  for (const s of [-1, 1]) caja(0.12, 0.022, 0.03, mat.aceroO, -CW / 2 + s * 0.16, CHh - 0.04, CD / 2 + 0.012, 1, piv);   // asas
  CORTE = caja(1, 0.0025, 0.007, new THREE.MeshBasicMaterial({ color: 0x0b0b0b }), 0, CHh + 0.0013, 0, 1, piv); CORTE.visible = false; CORTE.castShadow = false;
  HOYO = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x080808 })); HOYO.position.set(0, CHh + 0.0016, 0); HOYO.visible = false; piv.add(HOYO);
  CAJA = piv;
}

async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'kloofendal_48d_partly_cloudy', fondo: false, rotacion: 0, sombraTam: 14, sombraRes: 2048, intensidad: 0.95 });
  // el sol, de delante a la izquierda (sombras largas hacia atrás a la derecha)
  const phi = Math.atan2(E.dir.z, E.dir.x), want = Math.atan2(0.75, -0.62), rot = phi - want;
  E.dir.applyAxisAngle(V(0, 1, 0), rot); scene.environmentRotation.set(0, rot, 0); E.seguir(V(0, 0, -0.2));
  const c = E.sol.shadow.camera; c.left = c.bottom = -6; c.right = c.top = 6; c.updateProjectionMatrix();
  mat.suelo = new THREE.MeshStandardMaterial({ color: 0xf3f0eb, roughness: 0.88, metalness: 0 });          // el plató: liso y claro
  mat.base = new THREE.MeshStandardMaterial({ color: 0x6b7178, metalness: 0.5, roughness: 0.5 });
  mat.marco = R.pbr('madera', { color: 0x8a5a36, rep: [1, 1] });
  mat.madera = R.pbr('madera', { color: 0xc08a58, rep: [1, 1] });
  mat.maderaO = R.pbr('madera', { color: 0xa87444, rep: [1, 1] });
  mat.ladrillo = R.pbr('ladrillo', { rep: [1, 1] });
  mat.piedra = R.pbr('piedra', { color: 0xd5cfc4, rep: [1, 1] });
  mat.aluminio = new THREE.MeshStandardMaterial({ color: 0xf0f1f2, metalness: 0.2, roughness: 0.35 });
  mat.cristal = new THREE.MeshPhysicalMaterial({ color: 0xcfe2ea, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  mat.acero = new THREE.MeshStandardMaterial({ color: 0xaab4bd, metalness: 0.35, roughness: 0.42 });
  mat.aceroO = new THREE.MeshStandardMaterial({ color: 0x5d666f, metalness: 0.5, roughness: 0.45 });
  mat.cromo = new THREE.MeshStandardMaterial({ color: 0xc8cbce, metalness: 1, roughness: 0.25 });
  mat.laton = new THREE.MeshStandardMaterial({ color: 0xc9a24e, metalness: 1, roughness: 0.3 });
  mat.chapa = R.pbr('chapa', { sinColor: true, color: 0xb9bdc1, metal: 0.65, rough: 0.5, rep: [1, 1] });
  mat.cajaM = new THREE.MeshStandardMaterial({ color: 0x6d8aa3, metalness: 0.35, roughness: 0.4 });
  ciclorama(mat.suelo);
  makePuerta(); makeVentana(); makeCerradura(); makeCandado(); makeChapa(); makePersiana(); makeCaja();
  setPersiana(PYB0);
  HAL = makeHalligan(); scene.add(HAL);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {};
const GARRA = V(0, -0.03, -0.44), PICO = V(0, 0.146, 0.332), PLANA = V(0, -0.152, 0.338), CABEZA = V(0, 0, 0.358);
function pose(ref, at, zDir, yDir) {
  const z = zDir.clone().normalize(), y = yDir.clone().addScaledVector(z, -yDir.dot(z)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return { p: at.clone().sub(ref.clone().applyQuaternion(q)), q };
}
const UP = () => ({ p: V(PB.x, 0.4425, PB.z), q: pose(GARRA, V(0, 0, 0), V(0, 1, 0), V(1, 0, 0)).q });
let KB = [];
// estaciones del muro: [cue, x, altura del foco]
const EST = [['puertas', XP, 1.05], ['ventanas', XV, 1.35], ['cerraduras', XC, 1.02], ['candados', XK, 0.82], ['chapa', XH, 0.98], ['apuntala', XS, 0.78]];
function setupTimes() {
  T = { ...CUE, end: END };
  TL = { spin0: -0.25, land: Math.max(1.35, T.herramienta - 0.05) };
  TL.lupa0 = T.extremo - 0.25; TL.lupa1 = T.abre - 0.15;
  TL.cerrSuelta = T.cerraduras + 0.24; TL.candRompe = T.candados + 0.16;
  TL.perf = T.corta4 + 0.06; TL.flap0 = Math.max(TL.perf + 0.12, T.chapa - 0.02); TL.flap1 = TL.flap0 + 0.42;
  TL.subeP0 = T.apuntala - 0.42; TL.subeP1 = T.apuntala - 0.04; TL.bajaP0 = T.apuntala + 0.32; TL.bajaP1 = T.apuntala + 0.5;
  const yA = Y0 + 1.22;
  // ---- poses clave de la barra (centro y orientación); entre una y otra, interpolación suave (con arco si se indica)
  const K = [];
  const k = (t, P, arc = null) => K.push({ t, P, arc });
  k(TL.land, UP());
  k(T.palanca - 0.32, UP());
  // PALANCA: la garra bajo el canto izquierdo de la caja; la barra baja y la caja se levanta
  k(T.palanca - 0.02, pose(GARRA, V(PC.x - CW / 2 + 0.018, 0.022, PC.z), V(-0.866, 0.5, 0), V(0.5, 0.866, 0)), V(0, 0.09, 0.05));
  k(T.palanca + 0.3, pose(GARRA, V(PC.x - CW / 2 + 0.02, 0.08, PC.z), V(-0.978, 0.208, 0), V(0.208, 0.978, 0)));
  // CORTA METAL: la parte plana (abajo) raja la tapa de la caja
  k(T.corta - 0.06, pose(PLANA, V(PC.x - 0.2, CTOP + 0.003, PC.z - 0.04), V(1, 0, 0), V(0, 1, 0)), V(0, 0.32, 0.25));
  k(T.corta + 0.36, pose(PLANA, V(PC.x + 0.12, CTOP + 0.003, PC.z - 0.04), V(1, 0, 0), V(0, 1, 0)));
  // GOLPEA: la barra de pie, cabeza abajo: golpe seco con la base
  k(T.golpea - 0.1, pose(CABEZA, V(PC.x + 0.17, CTOP + 0.24, PC.z + 0.07), V(0, -1, 0), V(1, 0, 0)), V(0, 0.2, 0.12));
  k(T.golpea + 0.04, pose(CABEZA, V(PC.x + 0.17, CTOP + 0.001, PC.z + 0.07), V(0, -1, 0), V(1, 0, 0)));
  k(T.golpea + 0.2, pose(CABEZA, V(PC.x + 0.17, CTOP + 0.07, PC.z + 0.07), V(0, -1, 0), V(1, 0, 0)));
  // PERFORA: el pico (abajo) entra en la tapa
  k(T.perfora - 0.07, pose(PICO, V(PC.x - 0.08, CTOP + 0.17, PC.z + 0.05), V(1, 0, 0), V(0, -1, 0)), V(0, 0.15, 0.1));
  k(T.perfora + 0.06, pose(PICO, V(PC.x - 0.08, CTOP - 0.028, PC.z + 0.05), V(1, 0, 0), V(0, -1, 0)));
  k(T.perfora + 0.32, pose(PICO, V(PC.x - 0.08, CTOP - 0.028, PC.z + 0.05), V(1, 0, 0), V(0, -1, 0)));
  k(T.perfora + 0.6, pose(PICO, V(PC.x - 0.08, CTOP + 0.22, PC.z + 0.05), V(1, 0, 0), V(0, -1, 0)));
  // vuela hasta la puerta (detrás de la lupa) y se queda a punto
  const listo = pose(GARRA, V(XP + 0.62, Y0 + 1.0, ZW + 0.55), V(0.3, 0.08, 1), V(-1, 0, 0));
  k(T.puertas - 0.55, listo, V(0, 0.35, 0.4));
  // PUERTAS: la garra en la rendija del lado de la cerradura; la barra empuja hacia la hoja y la puerta se abre hacia dentro
  const tipP = V(XP + 0.43, Y0 + 1.0, ZW + 0.0225 + 0.016);
  k(T.puertas - 0.1, pose(GARRA, tipP, V(0.3, 0.1, 1), V(-1, 0, 0)));
  k(T.puertas + 0.26, pose(GARRA, tipP, V(-0.7, 0.1, 0.72), V(-1, 0, 0)));
  // VENTANAS
  const tipV = V(XV + 0.358, Y0 + 1.42, ZW + 0.034);
  k(T.ventanas - 0.09, pose(GARRA, tipV, V(0.3, 0.1, 1), V(-1, 0, 0)), V(0, 0.08, 0.35));
  k(T.ventanas + 0.24, pose(GARRA, tipV, V(-0.7, 0.1, 0.72), V(-1, 0, 0)));
  // CERRADURAS: la garra muerde el bombín y tira de él
  const tipC = V(XC + 0.34, Y0 + 0.98, ZW + 0.0495 + 0.002);
  k(T.cerraduras - 0.09, pose(GARRA, tipC, V(0.12, 0.18, 1), V(0, 1, 0)), V(0, 0.12, 0.35));
  k(T.cerraduras + 0.22, pose(GARRA, tipC.clone().add(V(0.02, 0.01, 0.17)), V(0.12, 0.18, 1), V(0.6, 0.8, 0)));
  // CANDADOS: el pico entra en el arco y la barra gira: el arco salta y el candado cae
  // (el pico entra entre la argolla y el arco del candado; gira, sale y la argolla se arranca: cae el candado con ella)
  const tipK = V(CAND0.x, CAND0.y + 0.009, CAND0.z - 0.008);
  k(T.candados - 0.2, pose(PICO, tipK.clone().add(V(0, 0, 0.14)), V(-1, 0, 0), V(0, 0, -1)), V(0, 0.15, 0.4));
  k(T.candados - 0.06, pose(PICO, tipK, V(-1, 0, 0), V(0, 0, -1)));
  k(T.candados + 0.08, pose(PICO, tipK, V(-0.64, 0.77, 0), V(0, 0, -1)));
  k(T.candados + 0.15, pose(PICO, tipK.clone().add(V(0, 0.02, 0.06)), V(-0.64, 0.77, 0), V(0, 0, -1)));
  // CHAPA: el pico perfora el vértice de la uve; luego la parte plana baja por el corte
  const ap = V(XH, yA - 0.035, ZW);
  k(TL.perf - 0.12, pose(PICO, ap.clone().add(V(0, 0, 0.16)), V(1, 0, 0), V(0, 0, -1)), V(0, 0.12, 0.35));
  k(TL.perf + 0.02, pose(PICO, ap.clone().add(V(0, 0, -0.03)), V(1, 0, 0), V(0, 0, -1)));
  k(TL.flap0 + 0.05, pose(PLANA, V(XH - 0.16, Y0 + 0.82, ZW + 0.004), V(0, 1, 0.12), V(0, 0, 1)), V(0, 0, 0.18));
  // APUNTALA: la garra levanta la persiana por el riel; luego la barra queda de pie debajo, calzándola
  const tipS = y => V(XS + 0.16, y, ZW + 0.045);
  k(TL.subeP0 - 0.12, pose(GARRA, tipS(PYB0 - 0.009).add(V(0, 0, 0.12)), V(0, 0.22, 1), V(0, 1, -0.2)), V(0, 0.2, 0.35));
  k(TL.subeP0, pose(GARRA, tipS(PYB0 - 0.009), V(0, 0.22, 1), V(0, 1, -0.2)));
  k(TL.subeP1, pose(GARRA, tipS(PYB1 - 0.009), V(0, 0.22, 1), V(0, 1, -0.2)));
  const pie = pose(GARRA, V(XS + 0.16, 0, ZW + 0.04), V(0, 1, 0), V(1, 0, 0)); pie.p.y = Y0 + 0.4425;
  k(TL.bajaP0 - 0.04, pie, V(0, -0.05, 0.35));
  k(T.end + 3, pie);
  for (let i = 1; i < K.length; i++) if (K[i].t < K[i - 1].t + 0.03) K[i].t = K[i - 1].t + 0.03;
  KB = K;
}
function spinPose(t) {
  const k = cl((t - TL.spin0) / (TL.land - TL.spin0)), ke = 1 - Math.pow(1 - k, 2.2);
  const ang = (1 - ke) * 4.5 * Math.PI, U = UP();
  const p = V(PB.x, mx(1.02, 0.4425, e2(k)), PB.z);
  return { p, q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ang).multiply(U.q) };
}
const _q = new THREE.Quaternion();
function barAt(t) {
  if (t < TL.land) return spinPose(t);
  let i = 0; while (i < KB.length - 2 && t > KB[i + 1].t) i++;
  const a = KB[i], b = KB[i + 1];
  if (t <= a.t) return a.P;
  if (t >= b.t) return b.P;
  const kk = e3((t - a.t) / (b.t - a.t));
  const p = a.P.p.clone().lerp(b.P.p, kk);
  if (b.arc) p.addScaledVector(b.arc, Math.sin(Math.PI * kk));
  return { p, q: _q.clone().slerpQuaternions(a.P.q, b.P.q, kk) };
}
function barPunto(ref) { return ref.clone().applyQuaternion(HAL.quaternion).add(HAL.position); }

// ------------------------------------------------------------------ cámara: UNA curva suave (Hermite por los puntos clave)
// [t, posición, foco, desplazamiento vertical del foco en pantalla, fov]
let KEYS = [];
function setupCamara() {
  const K = [
    [-1.0, V(0.34, 1.12, 3.0), V(-0.12, 0.82, 0.75), 0.0, 44],
    [0.0, V(0.27, 1.08, 2.88), V(-0.12, 0.8, 0.75), 0.0, 44],
    [TL.land, V(0.06, 0.78, 2.32), V(-0.1, 0.5, 0.75), 0.0, 44],
    [T.palanca - 0.2, V(0.22, 1.25, 3.45), V(0.12, 0.32, 0.75), 0.0, 44],
    [T.corta, V(0.42, 1.48, 3.35), V(0.3, 0.33, 0.75), 0.0, 44],
    [T.golpea, V(0.55, 1.45, 3.15), V(0.42, 0.5, 0.75), 0.0, 44],
    [T.perfora + 0.25, V(0.42, 1.42, 3.05), V(0.3, 0.42, 0.75), 0.0, 44],
    [T.pico, V(-0.6, 1.45, 2.4), V(-0.9, 0.9, -0.4), 0.0, 44],
    [T.garra, V(-2.2, 1.35, 1.75), V(-2.5, 1.0, ZW), 0.0, 44],
    [T.abre - 0.1, V(XP + 0.32, 1.3, ZW + 2.35), V(XP + 0.08, 1.05, ZW), 0.0, 44],
  ];
  for (const [c, x, h] of EST) K.push([T[c] + (c === 'apuntala' ? 0.3 : 0.22), V(x + 0.26, h + 0.3, ZW + 2.75), V(x + 0.04, h, ZW), 0.0, 44]);
  K.push([T.cuantos + 0.2, V(5.4, 2.3, 2.4), V(1.3, 0.92, ZW), 0.0, 48]);
  K.push([T.numero + 0.5, V(6.6, 2.7, 2.2), V(1.0, 0.92, ZW), 0.0, 48]);
  K.push([T.end + 1.5, V(7.3, 3.0, 2.1), V(0.8, 0.92, ZW), 0.0, 48]);
  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  KEYS = K;
}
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
  return apunta(P, Fo, s.x, s.y);
}

// ------------------------------------------------------------------ animación de la escena
function animar(t) {
  // la barra
  const B = barAt(t); HAL.position.copy(B.p); HAL.quaternion.copy(B.q);
  if (t > TL.land && t < TL.land + 0.7) { const w = Math.sin((t - TL.land) * 26) * Math.exp(-(t - TL.land) * 7) * 0.05; HAL.rotateOnWorldAxis(V(0, 0, 1), w); }
  // la caja: palanca (se levanta por la izquierda y cae), golpe (tiembla); el corte y el agujero
  const lev = e2(pr(t, T.palanca - 0.02, 0.32)) * (1 - e3(pr(t, T.palanca + 0.36, 0.18)));
  const tie = t > T.golpea + 0.04 ? Math.sin((t - T.golpea - 0.04) * 70) * Math.exp(-(t - T.golpea - 0.04) * 18) * 0.004 : 0;
  CAJA.rotation.z = -0.1 * lev; CAJA.position.y = CY0 + tie;
  { const c0 = PC.x - 0.2, c1 = mx(c0, PC.x + 0.12, cl((t - (T.corta - 0.06)) / 0.42)), L = c1 - c0;
    CORTE.visible = t > T.corta - 0.02 && L > 0.004; if (CORTE.visible) { CORTE.scale.x = L; CORTE.position.x = (c0 + c1) / 2 - (PC.x + CW / 2); CORTE.position.z = -0.04; } }
  HOYO.visible = t > T.perfora + 0.04; HOYO.position.set(PC.x - 0.08 - (PC.x + CW / 2), CHh + 0.0016, 0.05);
  // PUERTA y VENTANA se abren hacia dentro
  PUERTA.rotation.y = 1.15 * e3(pr(t, T.puertas - 0.04, 0.4));
  VENTANA.rotation.y = 1.0 * e3(pr(t, T.ventanas - 0.04, 0.38));
  // el BOMBÍN: en su sitio; sale con la garra; cae al suelo
  { const casa = BOMBIN.userData.casa;
    if (t < T.cerraduras - 0.01) { BOMBIN.position.copy(casa); BOMBIN.rotation.set(0, 0, 0); }
    else if (t < TL.cerrSuelta) { const tip = barPunto(GARRA); BOMBIN.position.set(tip.x, tip.y + 0.012, Math.max(casa.z, tip.z - 0.036)); BOMBIN.rotation.set(0, 0, 0); }
    else { const tau = t - TL.cerrSuelta;
      if (!BOMB0) { const B2 = barAt(TL.cerrSuelta); const tip = GARRA.clone().applyQuaternion(B2.q).add(B2.p); BOMB0 = V(tip.x, tip.y + 0.012, Math.max(casa.z, tip.z - 0.036)); }
      const p0 = BOMB0, yS = Y0 + 0.016, land = Math.sqrt(Math.max(0.01, (p0.y - yS) / 4.9)), tf = Math.min(tau, land), roll = Math.max(0, tau - land);
      BOMBIN.position.set(p0.x + 0.08 * tf + 0.05 * (1 - Math.exp(-roll * 4)), Math.max(yS, p0.y - 4.9 * tau * tau), Math.min(ZW + 0.27, p0.z + 0.18 * tf));
      BOMBIN.rotation.set(2 * Math.PI * tf / land, 0.6 * (1 - Math.exp(-roll * 4)), 0); } }
  // el CANDADO: el arco salta y el cuerpo cae
  { const tau = t - TL.candRompe;
    if (tau < 0) { CANDADO.position.copy(CAND0); CANDADO.rotation.set(0, 0, 0); }
    else { const yS = Y0 + 0.013, v0 = 0.4, land = (v0 + Math.sqrt(v0 * v0 + 19.6 * (CAND0.y - yS))) / 9.8, tf = Math.min(tau, land);
      CANDADO.position.set(CAND0.x + 0.05 * tf, Math.max(yS, CAND0.y + v0 * tau - 4.9 * tau * tau), CAND0.z + 0.3 * tf);
      CANDADO.rotation.set(Math.PI / 2 * tf / land, 0.4 * tf / land, 0); } }
  // la CHAPA: el agujero del pico y la uve que se abre hacia dentro
  AGUJERO.visible = t > TL.perf - 0.005;
  FLAP.rotation.x = -1.25 * e3(pr(t, TL.flap0, TL.flap1 - TL.flap0));
  // la PERSIANA: sube con la garra, la barra se pone debajo y baja hasta apoyarse en ella
  { let yb = mx(PYB0, PYB1, e3(pr(t, TL.subeP0, TL.subeP1 - TL.subeP0)));
    if (t > TL.bajaP0) yb = mx(PYB1, PYBF, e2(pr(t, TL.bajaP0, TL.bajaP1 - TL.bajaP0)));
    setPersiana(yb); }
}

// ------------------------------------------------------------------ LA LUPA (la barra en una escena aparte, en un círculo)
const LS = new THREE.Scene(), LC = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
let RT = null, DISCO = null, LHAL = null;
const LUPA = { cx: 540, cy: 820, r: 300 };
function buildLupa() {
  const RS = Math.round(720 * PRX);
  RT = new THREE.WebGLRenderTarget(RS, RS, { type: THREE.HalfFloatType, samples: 4 });
  DISCO = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ map: RT.texture, toneMapped: true, fog: false, transparent: true, depthTest: false, depthWrite: false }));
  DISCO.renderOrder = 1e6; DISCO.visible = false; DISCO.frustumCulled = false; DISCO.name = 'lupa'; DISCO.raycast = () => {}; cam.add(DISCO);
  LS.environment = scene.environment; LS.environmentRotation.copy(scene.environmentRotation); LS.environmentIntensity = 0.9;
  LS.background = new THREE.Color(0x2a2e33);
  const LUZL = new THREE.DirectionalLight(0xfff3e4, 3.3); LUZL.position.set(-0.6, 1.3, 0.7); LUZL.castShadow = true; LUZL.shadow.mapSize.set(1024, 1024);
  const c = LUZL.shadow.camera; c.left = c.bottom = -0.6; c.right = c.top = 0.6; c.near = 0.1; c.far = 4; LUZL.shadow.bias = -0.0003; LUZL.shadow.normalBias = 0.002; LUZL.shadow.radius = 4;
  LS.add(LUZL); LS.add(LUZL.target);
  const p = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), 0.9), mat.suelo); p.receiveShadow = true; LS.add(p);
  LHAL = makeHalligan(); LHAL.rotation.set(0, 0.75, -Math.PI / 2); LHAL.position.set(0.02, 0.026, 0.0); LS.add(LHAL);
}
function animaLupa(t) {
  const k = pr(t, TL.lupa0, TL.lupa1 - TL.lupa0), ang = mx(-0.3, 0.24, k);
  LC.position.set(Math.sin(ang) * 0.42, 0.88, Math.cos(ang) * 0.42); LC.lookAt(0, 0, 0); LC.fov = 48; LC.updateProjectionMatrix(); LC.updateMatrixWorld();
}
const escLupa = t => bk(pr(t, TL.lupa0, 0.45)) * (1 - e2(pr(t, TL.lupa1 - 0.3, 0.3)));
function ponDisco(r) {
  const d = 1.0, hh = d * Math.tan(cam.fov * Math.PI / 360), ww = hh * cam.aspect;
  DISCO.position.set((LUPA.cx / W2 * 2 - 1) * ww, (1 - LUPA.cy / H2 * 2) * hh, -d);
  const s = r / (H2 / 2) * hh; DISCO.scale.set(s, s, 1); DISCO.quaternion.identity();
}

// ------------------------------------------------------------------ fotograma
const _mm = new THREE.Matrix4();
function update(t) {
  animar(t);
  const v = (window.CAM_OVR && window.CAM_OVR(t, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _mm.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_mm);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (DISCO) DISCO.visible = false;
}
let LUPAS = null;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function render3D(t) {
  update(t);
  LUPAS = null;
  if (!window.SIN_TEXTOS && t > TL.lupa0 && t < TL.lupa1) {
    const s0 = escLupa(t), aL = win(t, TL.lupa0, TL.lupa1);
    if (aL > 0.01 && s0 > 0.02) {
      renderer.setRenderTarget(RT); animaLupa(t); renderer.render(LS, LC); renderer.setRenderTarget(null);
      ponDisco((LUPA.r - 5) * s0); DISCO.visible = true; DISCO.material.opacity = cl(aL * 1.2);
      LUPAS = { s0, aL };
    }
  }
  renderer.render(scene, cam);
  DISCO.visible = false;
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
function proj(v, C = cam) { const p = v.clone().project(C); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
function caja2D(x, y, w, h, col) { rr(x - w / 2, y - h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); }
function etiqueta(x, y, lab, col, px = 66) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(lab).width; caja2D(x, y, tw + 70, px * 1.42, col); txt(lab, x, y + px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); }
function pastilla(x, y, texto, colFondo, colTexto, px = 46) {
  g.font = `400 ${px}px Bebas`; const wt = g.measureText(texto).width + 48;
  rr(x - wt / 2, y - px * 0.66, wt, px * 1.3, 16); g.fillStyle = colFondo; g.fill();
  txt(texto, x, y + px * 0.37, px, colTexto, 400, 'center', 'Bebas');
}
function rotulo(a, world, dx, dy, dibuja, xmin = 190, xmax = 890, ymin = 300, ymax = 1330) {
  if (a <= 0.01 || !world) return null;
  const p = proj(world); if (!p.ok) return null;
  const bx = cl(p.x + dx, xmin, xmax), by = cl(p.y + dy, ymin, ymax);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke();
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  dibuja(bx, by); g.restore(); return { x: bx, y: by };
}

// 1 · ¿PARA QUÉ SE USA? y el «?» grande sobre la barra
function interrogante(t) {
  const a = win(t, -0.5, T.es - 0.05); if (a <= 0.01) return;
  const p = proj(HAL.position.clone().add(V(0, 0.62, 0))); if (!p.ok) return;
  const s = bk(pr(t, 0.0, 0.5)) * (1 + 0.05 * Math.sin(t * 6));
  g.save(); g.globalAlpha = a; g.translate(cl(p.x, 200, 880), cl(p.y, 300, 760)); g.rotate(0.08 * Math.sin(t * 2.3)); g.scale(s, s);
  g.beginPath(); g.arc(0, 0, 105, 0, 7); g.fillStyle = GOLD2; g.fill(); g.lineWidth = 8; g.strokeStyle = '#0A0C10'; g.stroke();
  txt('?', 0, 58, 170, '#0A0C10', 400, 'center', 'Bebas'); g.restore();
}
// 2 · las cuatro fichas: PALANCA · CORTA METAL · GOLPEA · PERFORA (cada una con su gesto dibujado)
function ficha(t, i, lab, t0, dibu) {
  const a = win(t, t0 - 0.06, T.extremo - 0.3); if (a <= 0.01) return;
  const x = 150 + i * 260, y = 420, s = 0.7 + 0.3 * bk(pr(t, t0 - 0.06, 0.35)), k = pr(t, t0, 0.45);
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
  rr(-118, -118, 236, 236, 26); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
  g.save(); g.translate(0, -22); dibu(k); g.restore();
  g.font = '400 44px Bebas'; const tw = g.measureText(lab).width, px = tw > 200 ? Math.floor(44 * 200 / tw) : 44;
  txt(lab, 0, 96, px, '#FFFFFF', 400, 'center', 'Bebas');
  g.restore();
}
const linea = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
function fichas(t) {
  ficha(t, 0, 'PALANCA', T.palanca, k => {           // la barra sobre un apoyo levanta un bloque
    const an = -0.35 + 0.3 * e2(k);
    g.fillStyle = '#9AA3AD'; g.beginPath(); g.moveTo(-8, 52); g.lineTo(8, 52); g.lineTo(0, 30); g.closePath(); g.fill();
    g.save(); g.translate(0, 30); g.rotate(an); linea(-80, 0, 70, 0, 10, '#E8ECEF'); g.restore();
    g.fillStyle = GOLD2; g.save(); g.translate(62, 30 + Math.sin(an) * 70 - 26); g.fillRect(-22, -24, 44, 24); g.restore();
    linea(-90, 54, 90, 54, 4, 'rgba(255,255,255,0.4)');
  });
  ficha(t, 1, 'CORTA METAL', T.corta, k => {          // una chapa y el corte que avanza
    g.fillStyle = '#9AA3AD'; g.fillRect(-80, -30, 160, 70);
    const L = 140 * e2(k); linea(-70, 5, -70 + L, 5, 6, '#0A0C10');
    g.save(); g.translate(-70 + L, -8); g.fillStyle = '#E8ECEF'; g.beginPath(); g.moveTo(-14, -40); g.lineTo(14, -40); g.lineTo(0, 10); g.closePath(); g.fill(); g.restore();
  });
  ficha(t, 2, 'GOLPEA', T.golpea, k => {              // la base baja y golpea
    const yb = mx(-60, 8, e3(cl(k * 2.2)));
    g.fillStyle = '#9AA3AD'; g.fillRect(-80, 30, 160, 26);
    g.fillStyle = '#E8ECEF'; g.fillRect(-10, yb - 70, 20, 60); g.fillRect(-34, yb - 12, 68, 22);
    const im = pr(k, 0.45, 0.35); if (im > 0 && im < 1) { g.strokeStyle = GOLD2; g.lineWidth = 6; for (let j = -2; j <= 2; j++) { const an = -Math.PI / 2 + j * 0.45; const r0 = 30 + 30 * im, r1 = r0 + 22; linea(Math.cos(an) * r0, 30 + Math.sin(an) * r0 * 0.6, Math.cos(an) * r1, 30 + Math.sin(an) * r1 * 0.6, 6, GOLD2); } }
  });
  ficha(t, 3, 'PERFORA', T.perfora, k => {            // el pico atraviesa la chapa: queda el agujero
    g.fillStyle = '#9AA3AD'; g.fillRect(-80, 20, 160, 26);
    const yp = mx(-70, 30, e3(cl(k * 2)));
    if (k > 0.5) { g.fillStyle = '#0A0C10'; g.beginPath(); g.ellipse(0, 33, 16, 9, 0, 0, 7); g.fill(); }
    g.fillStyle = '#E8ECEF'; g.beginPath(); g.moveTo(-12, yp - 60); g.lineTo(12, yp - 60); g.lineTo(0, yp); g.closePath(); g.fill();
  });
}
// 2 · rótulo HALLIGAN sobre la barra
function nombre(t) {
  const a = win(t, T.halligan - 0.1, T.palanca + 0.1); if (a <= 0.01) return;
  rotulo(a, barPunto(V(0, 0, 0.2)), 230, -230, (x, y) => { const s = bk(pr(t, T.halligan - 0.1, 0.4)); g.save(); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'HALLIGAN', GOLD2, 90); g.restore(); }, 260, 820, 640, 1250);
}
// 2 · el golpe (onda en la tapa)
function onda(t) {
  const k = pr(t, T.golpea + 0.04, 0.35); if (k <= 0 || k >= 1) return;
  const p = proj(V(PC.x + 0.17, CTOP, PC.z + 0.07)); if (!p.ok) return;
  g.save(); g.globalAlpha = 1 - k; g.strokeStyle = GOLD2; g.lineWidth = 8;
  g.beginPath(); g.ellipse(p.x, p.y, 40 + 120 * k, (40 + 120 * k) * 0.32, 0, 0, 7); g.stroke(); g.restore();
}
// 3 · la lupa: PICO, PARTE PLANA (BASE PARA GOLPEAR), GARRA (EN FORMA DE TENAZA)
function lupa2D(t) {
  const L = LUPAS; if (!L) return;
  const { cx, cy, r: RL } = LUPA, R0 = (RL - 5) * L.s0, a = L.aL;
  const enLupa = w => { const p = w.clone().project(LC); return { x: cx + p.x * R0, y: cy - p.y * R0 }; };
  g.save(); g.globalAlpha = a;
  g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.lineWidth = 12; g.strokeStyle = '#F4F6F8'; g.stroke();
  LHAL.updateMatrixWorld(true);
  const cab = enLupa(LHAL.localToWorld(LHAL.userData.cabeza.clone())), cen = enLupa(LHAL.localToWorld(V(0, 0, -0.05)));
  const items = [['PICO', LHAL.userData.pico, T.pico - 0.05, GOLD2, cab, null], ['PARTE PLANA', LHAL.userData.plana, T.plana - 0.12, CYAN2, cab, ['BASE PARA GOLPEAR', T.plana + 0.25]],
    ['GARRA', LHAL.userData.garra, T.garra - 0.05, RED2, cen, ['EN FORMA DE TENAZA', T.tenaza - 0.1]]];
  for (const [lab, lp, t0, col, o, sub] of items) {
    const k = e2(pr(t, t0, 0.3)); if (k <= 0.01) continue;
    const p = enLupa(LHAL.localToWorld(lp.clone())), an = Math.atan2(p.y - o.y, p.x - o.x);
    const lx = cl(p.x + Math.cos(an) * 130, 190, 890), ly = cl(p.y + Math.sin(an) * 120, 560, 1080);
    g.save(); g.globalAlpha = a * k; g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, 13, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(lx, ly); g.stroke(); etiqueta(lx, ly, lab, col, 60);
    if (sub) { const ks = e2(pr(t, sub[1], 0.3)); if (ks > 0.01) { g.globalAlpha = a * ks; pastilla(lx, ly + (ly > cy ? 82 : -82), sub[0], col, '#0A0C10', 40); } }
    g.restore();
  }
  g.restore();
}
// 4 · el contador de usos y el nombre de cada uno
const USOS = [['puertas', 'PUERTAS'], ['ventanas', 'VENTANAS'], ['cerraduras', 'CERRADURAS'], ['candados', 'CANDADOS'], ['corta4', 'CORTA CHAPA'], ['apuntala', 'APUNTALA']];
function usos(t) {
  const a = win(t, T.abre - 0.15, T.todavia - 0.1); if (a <= 0.01) return;
  let n = 0; USOS.forEach(([c]) => { if (t >= T[c] - 0.05) n++; });
  const tl = n ? T[USOS[n - 1][0]] - 0.05 : T.abre, pop = bk(pr(t, tl, 0.3));
  g.save(); g.globalAlpha = a; g.translate(540, 330); g.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop);
  rr(-220, -62, 440, 124, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
  txt('USOS', -80, 30, 80, '#FFFFFF', 400, 'center', 'Bebas'); txt(`${n}/6`, 90, 32, 96, GOLD2, 400, 'center', 'Bebas');
  g.restore();
  // la palabra de cada uso, abajo (cambia con la voz)
  if (n > 0 && t < T.cuantos - 0.1) { const [c, lab] = USOS[n - 1]; const t1 = n < 6 ? T[USOS[n][0]] - 0.05 : T.cuantos - 0.1;
    punchText([lab], [lab], win(t, T[c] - 0.05, t1 + 0.06) * a, TY, GOLD2, 110); }
  // los cortes de la uve (la línea avanza desde el agujero)
  { const k = pr(t, TL.perf + 0.04, TL.flap0 - TL.perf - 0.02), ka = 1 - pr(t, TL.flap0 + 0.05, 0.2);
    if (k > 0 && ka > 0) { const U = FLAP.userData, A2 = proj(U.A), b0 = proj(U.B0), b1 = proj(U.B1);
      if (A2.ok && b0.ok && b1.ok) { g.save(); g.globalAlpha = a * ka; for (const b of [b0, b1]) linea(A2.x, A2.y, mx(A2.x, b.x, e2(k)), mx(A2.y, b.y, e2(k)), 5, '#101215'); g.restore(); } } }
}
// 5 · ¿CUÁNTOS SABÍAS? · COMENTA TU NÚMERO (botones 0–6)
function comenta(t) {
  punchText(['¿CUÁNTOS', 'SABÍAS?'], ['SABÍAS?'], win(t, T.cuantos - 0.1, T.comenta - 0.08), TY, GOLD2, 104);
  const a = win(t, T.comenta - 0.1, T.todavia - 0.12); if (a <= 0.01) return;
  punchText(['💬', 'COMENTA', 'TU', 'NÚMERO'], ['NÚMERO'], a, TY, GOLD2, 100);
  for (let i = 0; i <= 6; i++) {
    const k = bk(pr(t, T.comenta - 0.1 + i * 0.05, 0.3)); if (k <= 0.01) continue;
    const x = 540 + (i - 3) * 138, y = 1250, hl = Math.exp(-Math.pow(((t - T.numero) * 3.2 - i * 0.4) % 2.8 - 0.3, 2) / 0.05);
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k * (1 + 0.12 * hl), k * (1 + 0.12 * hl));
    g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fillStyle = i === 6 ? GOLD2 : 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
    txt(String(i), 0, 30, 84, i === 6 ? '#0A0C10' : '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }
}
// 6–8 · LA VENTA: el tocho de apuntes → la ficha del temario → ÉLITE BOMBEROS → 75 €/mes, desde el minuto 1, en PDF
function velo(t) {
  const a = e2(pr(t, T.todavia - 0.15, 0.45)); if (a <= 0) return;
  g.save(); g.globalAlpha = a; const sg = g.createLinearGradient(0, 0, 0, H2);
  sg.addColorStop(0, 'rgba(4,6,9,0.55)'); sg.addColorStop(0.45, 'rgba(4,6,9,0.74)'); sg.addColorStop(1, 'rgba(4,6,9,0.66)');
  g.fillStyle = sg; g.fillRect(0, 0, W2, H2); g.restore();
}
function tocho(t) {
  const a = win(t, T.todavia - 0.1, T.temario + 0.35); if (a <= 0.01) return;
  const enc = e3(pr(t, T.temario - 0.12, 0.42));                         // se encoge en la ficha
  const crece = pr(t, T.todavia - 0.1, Math.max(0.6, T.nunca + 0.4 - T.todavia));
  const n = Math.round(mx(6, 120, Math.pow(crece, 1.4)));
  g.save(); g.globalAlpha = a * (1 - enc * 0.9);
  const base = 1430, hh = 9 * (1 - enc * 0.85);
  for (let i = 0; i < n; i++) {
    const y = base - i * hh, dx = Math.sin(i * 1.7) * 14 * (1 - enc), w = 560 - 40 * enc;
    if (y < -20) break;
    rr(540 - w / 2 + dx, y - 7, w, 8, 2); g.fillStyle = i % 2 ? '#F2EFE7' : '#E4E0D6'; g.fill();
  }
  g.restore();
  punchText(['APUNTES', 'QUE', 'NO', 'TERMINAN', 'NUNCA'], ['NUNCA'], win(t, T.apuntes - 0.1, T.temario - 0.05), 560, RED2, 92);
}
function temario(t) {
  const a = win(t, T.temario - 0.12, T.pagas - 0.05); if (a <= 0.01) return;
  const s = 0.7 + 0.3 * bk(pr(t, T.temario - 0.12, 0.5)), y = mx(1060, 1180, e2(pr(t, T.marca - 0.1, 0.4)));
  g.save(); g.globalAlpha = a; g.translate(540, y); g.rotate(-0.03); g.scale(s * 0.86, s * 0.86);
  const w = 640, h = 720;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; rr(-w / 2, -h / 2, w, h, 18); g.fillStyle = '#F7F5EF'; g.fill(); g.shadowBlur = 0;
  rr(-w / 2, -h / 2, w, 92, 18); g.fillStyle = '#20252C'; g.fill(); g.fillRect(-w / 2, -h / 2 + 60, w, 32);
  txt('TEMARIO · HERRAMIENTAS', -w / 2 + 36, -h / 2 + 62, 42, '#FFFFFF', 400, 'left', 'Bebas');
  g.fillStyle = '#D23A2A'; rr(w / 2 - 110, -h / 2 + 22, 80, 48, 8); g.fill(); txt('PDF', w / 2 - 70, -h / 2 + 58, 36, '#FFFFFF', 400, 'center', 'Bebas');
  txt('BARRA HALLIGAN', -w / 2 + 36, -h / 2 + 168, 64, '#1E232A', 400, 'left', 'Bebas');
  const L = [['PALANCA, CORTE,', '#1E232A'], ['GOLPE Y PERFORACIÓN', '#1E232A'], ['PICO · PARTE PLANA · GARRA', '#7A4E00'], ['PUERTAS, VENTANAS, CERRADURAS,', '#1E232A'], ['CANDADOS, CHAPA,', '#1E232A'], ['APOYO O APUNTALAMIENTO', '#1E232A']];
  { const by = -h / 2 + 200, bh = 470; rr(-w / 2 + 26, by, w - 52, bh, 16); g.fillStyle = 'rgba(255,200,61,0.32)'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#E2A21F'; g.stroke();
    L.forEach(([s2, c], i) => txt(s2, 0, by + 70 + i * 72, 50, c, 400, 'center', 'Bebas')); }
  g.restore();
}
function venta(t) {
  const a = pr(t, T.marca - 0.12, 0.35); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.12, 0.55)));
  g.save(); g.translate(540, 520); g.scale(s, s);
  g.font = '400 128px Bebas'; const tw = g.measureText('ÉLITE BOMBEROS').width, pw = tw + 100, ph = 190;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, 46, 128, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  // RESUMIDO · ORGANIZADO · ACTUALIZADO (cada uno al oírlo)
  [['RESUMIDO', 'resumido'], ['ORGANIZADO', 'organizado'], ['ACTUALIZADO', 'actualizado']].forEach(([lab, c], i) => {
    const k = bk(pr(t, T[c] - 0.06, 0.3)); if (k <= 0.01) return;
    g.save(); g.globalAlpha = a * cl(k); g.translate(540 + (i - 1) * 330, 700); g.scale(k, k); pastilla(0, 0, lab, '#F4F6F8', '#0A0C10', 58); g.restore();
  });
  // 75 €/MES · DESDE EL MINUTO 1 · PDF
  const pa = pr(t, T.prueba - 0.06, 0.45);
  if (pa > 0) {
    const ps = bk(pa); g.globalAlpha = a * cl(pa * 2);
    g.save(); g.translate(540, 1000); g.scale(ps, ps);
    rr(-300, -86, 600, 172, 86); g.fillStyle = '#FF7A2F'; g.fill();
    txt('75 €/MES', 0, 40, 120, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }
  const km = bk(pr(t, T.minuto - 0.08, 0.35));
  if (km > 0.01) { g.save(); g.globalAlpha = a * cl(km); g.translate(540, 1185); g.scale(km, km);
    g.font = '400 76px Bebas'; const lt = 'DESDE EL MINUTO 1', wt = g.measureText(lt).width, w = wt + 110;
    rr(-w / 2, -62, w, 124, 30); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
    txt(lt, 0, 27, 76, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  const kp = bk(pr(t, T.pdf - 0.1, 0.35));
  if (kp > 0.01) { g.save(); g.globalAlpha = a * cl(kp); g.translate(540, 1360); g.scale(kp, kp);
    rr(-120, -78, 240, 156, 20); g.fillStyle = '#D23A2A'; g.fill(); txt('PDF', 0, 34, 104, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    punchText(['¿PARA', 'QUÉ', 'SE', 'USA?'], ['USA?'], win(t, T.sabes - 0.12, T.es - 0.05), TY, GOLD2, 104);
    punchText(['ES', 'LA', 'HALLIGAN'], ['HALLIGAN'], win(t, T.es - 0.05, T.palanca - 0.12), TY, GOLD2, 100);
    interrogante(t);
    nombre(t);
    fichas(t);
    onda(t);
    lupa2D(t);
    usos(t);
    comenta(t);
    velo(t);
    tocho(t);
    temario(t);
    venta(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.2); };
window.DBG = { scene, cam, THREE, update, get T() { return T; }, get TL() { return TL; }, get E() { return E; }, KEYS: () => KEYS, camVec, barAt, get HAL() { return HAL; } };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    setupTimes();
    await build();
    buildLupa();
    await R.listo();
    setupCamara();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'halligan_usos: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
