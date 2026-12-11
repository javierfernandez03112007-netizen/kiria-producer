// «¿Sabrías llegar a cualquier calle de tu ciudad sin GPS?» — anuncio de la app (callejeros), DÍA 6/7 de Adrián (SÁBADO 5).
// Escena REALISTA de día: una ciudad vista desde un dron (manzanas de pisos con fachadas, calles con aceras, pasos de cebra,
// coches aparcados, gente en las esquinas). La autobomba con las luces cruza el cruce de la C/ MAYOR (la placa de la
// esquina, y el GPS tachado). El dron sube: los nombres de las calles aparecen sobre ellas (el CALLEJERO) y se toca una
// (interactivo); sigue subiendo y la ciudad se queda en una chincheta del mapa de España (de puntos, como la app), con
// chinchetas en ayuntamientos y consorcios de toda España. Luego, el móvil con el juego del callejero (estilo de la app,
// recreado), las preguntas y los exámenes oficiales GRATIS, el precio que cae en el mapa, la zona que aún no está (y su
// chincheta, que cae) y vuelta a la ciudad: «¿Cuál es tu callejero?», un comentario que se escribe solo y la placa.
// Nombres de calles genéricos (sin ciudades reales, sin marcas). Sin desenfoque, sin estelas, sin brillos; la cámara no
// para. Todo es función pura de t (render a trozos).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeEV } from './coche_ev.js';

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const eO = x => 1 - Math.pow(1 - cl(x), 3);
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rebote = x => { x = cl(x); const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texDe = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.95 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.1, 4000);

// ------------------------------------------------------------------ la ciudad
// Cuadrícula de manzanas: las calles van por x = k·P y z = k·P (k = −NB…NB). Cada calle: calzada de 10 m (dos carriles y
// los dos de aparcamiento) y aceras de 3,5 m; la manzana: 31 × 31 m de pisos (fondo de 11 m, patio en medio).
// El cruce principal en el origen: la C/ MAYOR va a lo largo de X (z = 0) y la AV. DEL PARQUE a lo largo de Z (x = 0).
// La autobomba va por la C/ MAYOR hacia +X (carril de la derecha, z > 0). El dron empieza sobre la avenida, al sur del
// cruce, mirando a la esquina NO, donde está la placa de la C/ MAYOR.
const P = 48, RW = 5, ACE = 3.5, SY = 0.15, FON = 11, NB = 7, BI = RW + ACE;
const PB = 4.4, PIS = 3.1, COLW = 3.2;
const cerca = (i, j) => i >= -2 && i <= 1 && j >= -2 && j <= 1;      // manzanas con ventanas de verdad (alrededor del cruce)
const NB2 = 10;                                                       // anillo de manzanas lejanas (solo cajas) y, detrás, un frente que cierra las calles
const HDRI_ROT = 1.42;                                                // el sol al SE (detrás y a la izquierda del dron, que mira al norte)
const SOL_ALTURA = 64;                                                // y más alto que en la foto (53°): sombras más cortas, calles con sol
const TRK = { z: 1.6, v: 4.2, x0: -8.5 };
const trkX = t => TRK.x0 + TRK.v * t;
const PLACA = V(-9.45, SY + 3.7, BI - 0.02);                          // la placa de la C/ MAYOR (fachada S de la manzana NO)
const NX = { '-6': 'C/ DEL PILAR', '-5': 'C/ DE LA PAZ', '-4': 'C/ ANCHA', '-3': 'C/ DEL MOLINO', '-2': 'C/ DE LA FUENTE', '-1': 'C/ NUEVA', 0: 'C/ MAYOR',
  1: 'C/ DEL OLMO', 2: 'C/ DEL SOL', 3: 'C/ DEL HORNO', 4: 'C/ DE LA ERA', 5: 'C/ DEL CASTILLO', 6: 'C/ DEL RÍO' };
const NZ = { '-6': 'C/ DE LA CRUZ', '-5': 'C/ DEL POZO', '-4': 'C/ DE LAS ESCUELAS', '-3': 'C/ DE LA ROSA', '-2': 'C/ DEL CARMEN', '-1': 'C/ DE LA IGLESIA', 0: 'AV. DEL PARQUE',
  1: 'C/ REAL', 2: 'C/ DE SAN JUAN', 3: 'C/ DE LA LUNA', 4: 'C/ DEL AGUA', 5: 'C/ DEL PUENTE', 6: 'C/ DE LA ESTACIÓN' };
let E, AB, AZUL = [], LUZAZUL = null, RUEDAS = [];
const GENTE = [], ANDAN = [], EVS = [];
const mirar = (Pp, x, z) => { Pp.G.rotation.y = Math.atan2(x - Pp.G.position.x, z - Pp.G.position.z); };

// mallas fusionadas: muchos cuadriláteros de un material en una sola malla (pocas llamadas de dibujo)
class Malla {
  constructor(mat) { this.mat = mat; this.p = []; this.n = []; this.uv = []; }
  // cara vertical de (ax, az) a (bx, bz), de y0 a y1; la normal es (−dz, 0, dx); uvf(s, y) → [u, v] (s: metros a lo largo)
  pared(ax, az, bx, bz, y0, y1, s0, uvf) {
    const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
    const A = [ax, y0, az, s0, y0], B = [bx, y0, bz, s0 + L, y0], C = [bx, y1, bz, s0 + L, y1], D = [ax, y1, az, s0, y1];
    for (const q of [A, B, C, A, C, D]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, 0, nz); this.uv.push(...uvf(q[3], q[4])); }
  }
  techo(x0, z0, x1, z1, y, m = 4) {
    const A = [x0, z1], B = [x1, z1], C = [x1, z0], D = [x0, z0];
    for (const q of [A, B, C, A, C, D]) { this.p.push(q[0], y, q[1]); this.n.push(0, 1, 0); this.uv.push(q[0] / m, q[1] / m); }
  }
  crear(sombra = true) {
    if (!this.p.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, this.mat); m.castShadow = sombra; m.receiveShadow = true; scene.add(m); return m;
  }
}
// muchas cajas iguales de un material: una InstancedMesh (escala y giro por caja; color por caja si se da)
class Lote {
  constructor(mat, sombra = false, geo = null) { this.mat = mat; this.L = []; this.sombra = sombra; this.geo = geo || new THREE.BoxGeometry(1, 1, 1); }
  add(x, y, z, sx, sy, sz, ry = 0, col = null) { this.L.push([x, y, z, sx, sy, sz, ry, col]); }
  crear() {
    if (!this.L.length) return null;
    const m = new THREE.InstancedMesh(this.geo, this.mat, this.L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(), p = V(), Y = V(0, 1, 0), c = new THREE.Color();
    const colores = this.L.some(e => e[7] !== null);
    this.L.forEach((e, i) => { p.set(e[0], e[1], e[2]); s.set(e[3], e[4], e[5]); q.setFromAxisAngle(Y, e[6]); M.compose(p, q, s); m.setMatrixAt(i, M); if (colores) { c.set(e[7] ?? 0xffffff); m.setColorAt(i, c); } });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = this.sombra; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
  }
}

// ------------------------------------------------------------------ texturas pintadas (fachadas lejanas, persianas, barandillas, placas)
// fachada con ventanas para las manzanas lejanas: 4 huecos × 2 pisos (12,8 × 6,2 m) a 40 px/m; v = 0 es el suelo del piso
function texPisos(base, seed) {
  const W = 512, H = 248, c = lienzo(W, H), x = c.getContext('2d'), r = mulberry(seed);
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  for (let k = 0; k < 1400; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${(0.025 + 0.04 * r()).toFixed(3)})`; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
  const pers = ['#ece5d4', '#f4f2ec', '#7b977c', '#8d6446', '#d2bd98'][Math.floor(r() * 5)];
  for (let f = 0; f < 2; f++) for (let k = 0; k < 4; k++) {
    const cx = 64 + k * 128, yb = H - f * 124, y0 = yb - 86, y1 = yb - 18, bal = r() < 0.45;
    if (bal) { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(cx - 40, yb - 12, 80, 8); x.fillStyle = '#d9d4ca'; x.fillRect(cx - 38, yb - 18, 76, 6); }
    x.fillStyle = '#e9e7e2'; x.fillRect(cx - 27, y0 - 3, 54, y1 - y0 + 6);
    const gr = x.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#5d6d7c'); gr.addColorStop(0.5, '#27313b'); gr.addColorStop(1, '#1b2128');
    x.fillStyle = gr; x.fillRect(cx - 24, y0, 48, y1 - y0);
    x.fillStyle = '#e9e7e2'; x.fillRect(cx - 1, y0, 2, y1 - y0);
    const sh = (0.15 + 0.7 * r()) * (y1 - y0); x.fillStyle = pers; x.fillRect(cx - 25, y0, 50, sh);
    x.fillStyle = 'rgba(0,0,0,0.18)'; for (let yy = y0 + 3; yy < y0 + sh; yy += 4) x.fillRect(cx - 25, yy, 50, 1);
    if (bal) { x.fillStyle = 'rgba(28,30,32,0.9)'; x.fillRect(cx - 38, yb - 58, 76, 3); for (let bx = cx - 38; bx <= cx + 38; bx += 6) x.fillRect(bx, yb - 58, 2, 40); }
  }
  return texDe(c);
}
// planta baja de las manzanas lejanas: escaparates y cierres (4 huecos de 3,2 m × 4,4 m)
function texBajos() {
  const W = 512, H = 176, c = lienzo(W, H), x = c.getContext('2d'), r = mulberry(41);
  x.fillStyle = '#cfc7b8'; x.fillRect(0, 0, W, H);
  for (let k = 0; k < 4; k++) {
    const cx = 64 + k * 128, y0 = 50, y1 = H - 2, kind = k % 3;
    x.fillStyle = kind === 1 ? '#9a9da1' : '#20262c'; x.fillRect(cx - 54, y0, 108, y1 - y0);
    if (kind === 1) { x.fillStyle = 'rgba(0,0,0,0.25)'; for (let yy = y0; yy < y1; yy += 5) x.fillRect(cx - 54, yy, 108, 1); }
    else { const gr = x.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(120,140,155,0.6)'); gr.addColorStop(1, 'rgba(20,24,28,0)'); x.fillStyle = gr; x.fillRect(cx - 54, y0, 108, y1 - y0); }
    x.fillStyle = ['#7a2b22', '#2f4a63', '#3d5b3a', '#5a4630'][Math.floor(r() * 4)]; x.fillRect(cx - 52, y0 - 22, 104, 16);
  }
  x.fillStyle = '#b9b0a0'; x.fillRect(0, 0, W, 10);
  return texDe(c);
}
function texLamas() {   // persiana enrollable: lamas horizontales
  const c = lienzo(64, 128), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 8) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, y, 64, 1.5); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(0, y + 2, 64, 1); }
  return texDe(c);
}
function texBarrotes() {   // barandilla de hierro: pasamanos, barra de abajo y barrotes (alfa)
  const c = lienzo(256, 128), x = c.getContext('2d');
  x.clearRect(0, 0, 256, 128); x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 256, 10); x.fillRect(0, 112, 256, 8);
  for (let k = 0; k < 16; k++) x.fillRect(k * 16 + 6, 0, 4, 128);
  const t = texDe(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texPlaca(s) {   // placa de calle de azulejo: blanca con borde azul
  const c = lienzo(1024, 430), x = c.getContext('2d');
  x.fillStyle = '#f3f1ea'; x.fillRect(0, 0, 1024, 430);
  x.lineWidth = 26; x.strokeStyle = '#1f3f7a'; x.beginPath(); x.roundRect(30, 30, 964, 370, 40); x.stroke();
  x.lineWidth = 6; x.beginPath(); x.roundRect(64, 64, 896, 302, 24); x.stroke();
  let px = 170; x.font = `800 ${px}px Inter`; while (x.measureText(s).width > 820 && px > 50) { px -= 6; x.font = `800 ${px}px Inter`; }
  x.fillStyle = '#1f3f7a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 512, 222);
  return texDe(c);
}
function texRotulo(s, bg, fg, cruz = false) {   // rótulo de tienda (genérico, sin marcas)
  const c = lienzo(1024, 180), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 180);
  x.fillStyle = fg; x.font = '800 120px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, cruz ? 580 : 512, 96);
  if (cruz) { x.fillStyle = '#2fb24a'; x.fillRect(80, 40, 100, 100); x.fillStyle = '#ffffff'; x.fillRect(116, 52, 28, 76); x.fillRect(92, 76, 76, 28); }
  return texDe(c);
}

// ------------------------------------------------------------------ build
let PLACAS = [];
async function build() {
  // la foto HDRI solo da la luz y los reflejos; el fondo es un cielo de degradado nítido (la foto, de lejos, sale borrosa)
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: HDRI_ROT, sombraTam: 140, sombraRes: 2048, fondo: false });
  { const h = Math.hypot(E.dir.x, E.dir.z), el = SOL_ALTURA * Math.PI / 180; E.dir.set(E.dir.x / h * Math.cos(el), Math.sin(el), E.dir.z / h * Math.cos(el)); }
  cielo();
  await R.cargarCuerpos();
  // suelo: asfalto en toda la ciudad y, fuera, un llano gris (solo se ve desde muy alto, ya con el mapa encima)
  const asf = R.pbr('asfalto', { rep: [1, 1], color: 0x6f6f6d, rough: 0.92 });
  // (planos troceados: los triángulos enormes pierden precisión de profundidad en el render por CPU y el llano «salía» por encima)
  { const g2 = R.uvMundo(new THREE.PlaneGeometry(2 * NB2 * P + 80, 2 * NB2 * P + 80, 48, 48).rotateX(-Math.PI / 2), 4.5); const m = new THREE.Mesh(g2, asf); m.receiveShadow = true; scene.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000, 40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6c6a64, roughness: 1 })); m.position.y = -1.5; scene.add(m); }
  E.sol.shadow.bias = -0.0001; E.sol.shadow.normalBias = 0.05; E.sol.shadow.mapSize.set(3072, 3072);
  // materiales de los edificios
  const FAC = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('fachada', { color: 0xe2c6a2 }), R.pbr('fachada2', { color: 0xe8e2d6 }),
    R.pbr('fachada', { color: 0xd6b088 }), R.pbr('ladrillo', { color: 0xd8c2b2 }), R.pbr('fachada', { color: 0xe8cdc2 })];
  const BASES = ['#efe0c4', '#e0c49f', '#e6e0d3', '#d3ad85', '#b7735a', '#e6cabf'];
  const MFAC = FAC.map(m => new Malla(m));
  const MVEN = BASES.map((b, k) => new Malla(new THREE.MeshStandardMaterial({ map: texPisos(b, 11 + k * 7), roughness: 0.88 })));
  const MBAJ = new Malla(new THREE.MeshStandardMaterial({ map: texBajos(), roughness: 0.8 }));
  const MMED = new Malla(R.pbr('fachada2', { color: 0xcfc4b2 }));
  const TECHOS = [new Malla(R.pbr('hormigon', { color: 0xbdb8ae })), new Malla(R.pbr('hormigon', { color: 0x9c968c })), new Malla(R.pbr('baldosa', { color: 0xc99a7c }))];
  const ACERA = new Malla(R.pbr('baldosa', { color: 0xcfc8bc, rough: 0.9 }));
  // detalles en cajas repetidas
  const marco = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  const vidrio = new Lote(new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.04, metalness: 0.9 }));
  const lamas = texLamas(); lamas.repeat.set(1, 3);
  const persiana = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, map: lamas, roughness: 0.6 }));
  const losa = new Lote(R.pbr('hormigon', { color: 0xd8d3c8 }), true);
  const baranda = new Lote(new THREE.MeshStandardMaterial({ color: 0x1d1e20, map: texBarrotes(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 }));
  const cierre = new Lote(R.pbr('chapa', { sinColor: true, color: 0xb4b6b8, metal: 0.7, rough: 0.55, rep: [1, 3] }));
  const puerta = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  const cornisa = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), true);
  const rotulos = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  const pretil = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), true);
  const caseton = new Lote(R.pbr('hormigon', { color: 0xc9c4ba }), true);
  const clima = new Lote(new THREE.MeshStandardMaterial({ color: 0xd9dadb, roughness: 0.5, metalness: 0.3 }), true);
  const PERS = [0xece5d4, 0xf4f2ec, 0x7b977c, 0x8d6446, 0xd2bd98], MARC = [0xf2f2ee, 0x3a2f28, 0x9aa0a6], ROT = [0x7a2b22, 0x2f4a63, 0x3d5b3a, 0x5a4630, 0x23262b];
  // ---- las manzanas
  for (let i = -NB; i < NB; i++) for (let j = -NB; j < NB; j++) {
    const rnd = mulberry(7 + (i + 50) * 131 + (j + 50) * 977), near = cerca(i, j);
    const x0 = i * P + BI, x1 = (i + 1) * P - BI, z0 = j * P + BI, z1 = (j + 1) * P - BI;
    // acera (la losa de la manzana, con su bordillo)
    ACERA.techo(x0 - ACE, z0 - ACE, x1 + ACE, z1 + ACE, SY, 2);
    const ub = (s, y) => [s / 2, y / 2];
    ACERA.pared(x1 + ACE, z0 - ACE, x0 - ACE, z0 - ACE, 0, SY, 0, ub); ACERA.pared(x0 - ACE, z1 + ACE, x1 + ACE, z1 + ACE, 0, SY, 0, ub);
    ACERA.pared(x0 - ACE, z0 - ACE, x0 - ACE, z1 + ACE, 0, SY, 0, ub); ACERA.pared(x1 + ACE, z1 + ACE, x1 + ACE, z0 - ACE, 0, SY, 0, ub);
    // los edificios: lados S y N a todo lo largo (con las esquinas); O y E, el trozo de en medio
    const B = [];
    const partir = L => { const o = []; let a = 0; while (L - a > 13.5) { const w = 7 + rnd() * 5; o.push([a, w]); a += w; } o.push([a, L - a]); return o; };
    for (const [lado, za, zb] of [['S', z0, z0 + FON], ['N', z1 - FON, z1]]) {
      const segs = partir(x1 - x0);
      segs.forEach(([a, w], s) => B.push({ x0: x0 + a, x1: x0 + a + w, z0: za, z1: zb, calle: [lado, ...(s === 0 ? ['O'] : []), ...(s === segs.length - 1 ? ['E'] : [])],
        med: [...(s > 0 ? ['O'] : []), ...(s < segs.length - 1 ? ['E'] : [])] }));
    }
    B.push({ x0, x1: x0 + FON, z0: z0 + FON, z1: z1 - FON, calle: ['O'], med: ['S', 'N'] });
    B.push({ x0: x1 - FON, x1, z0: z0 + FON, z1: z1 - FON, calle: ['E'], med: ['S', 'N'] });
    for (const b of B) {
      b.nf = 4 + Math.floor(rnd() * (near ? 4 : 5)); b.col = Math.floor(rnd() * 6); b.h = PB + b.nf * PIS + 0.4;
      const yT = SY + b.h, techo = rnd() < 0.55 ? 0 : rnd() < 0.6 ? 1 : 2;
      TECHOS[techo].techo(b.x0, b.z0, b.x1, b.z1, yT, 4);
      // caras: [lado, ax, az, bx, bz] (normal hacia fuera)
      const caras = [['S', b.x1, b.z0, b.x0, b.z0], ['N', b.x0, b.z1, b.x1, b.z1], ['O', b.x0, b.z0, b.x0, b.z1], ['E', b.x1, b.z1, b.x1, b.z0]];
      for (const [lado, ax, az, bx, bz] of caras) {
        const s0 = lado === 'S' ? -ax : lado === 'N' ? ax : lado === 'O' ? az : -az;   // metros a lo largo (crece hacia la derecha mirando la fachada)
        if (b.med.includes(lado)) { MMED.pared(ax, az, bx, bz, SY, yT, s0, (s, y) => [s / 3, y / 3]); continue; }
        if (near) MFAC[b.col].pared(ax, az, bx, bz, SY, yT, s0, (s, y) => [s / 3, y / 3]);
        else {
          MBAJ.pared(ax, az, bx, bz, SY, SY + PB, s0, (s, y) => [s / (4 * COLW), (y - SY) / PB]);
          MVEN[b.col].pared(ax, az, bx, bz, SY + PB, yT, s0, (s, y) => [s / (4 * COLW), (y - SY - PB) / (2 * PIS)]);
        }
      }
      // azotea: pretil, casetón de la escalera y aparatos
      const pc = new THREE.Color(BASES[b.col]).getHex(), w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      pretil.add(cx, yT + 0.45, b.z0 + 0.125, w, 0.9, 0.25, 0, pc); pretil.add(cx, yT + 0.45, b.z1 - 0.125, w, 0.9, 0.25, 0, pc);
      pretil.add(b.x0 + 0.125, yT + 0.45, cz, 0.25, 0.9, d - 0.5, 0, pc); pretil.add(b.x1 - 0.125, yT + 0.45, cz, 0.25, 0.9, d - 0.5, 0, pc);
      if (w > 5 && d > 5) {
        const hx = mx(b.x0 + 2.2, b.x1 - 2.2, rnd()), hz = mx(b.z0 + 2.2, b.z1 - 2.2, rnd());
        caseton.add(hx, yT + 1.3, hz, 2.8, 2.6, 2.6);
        for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) clima.add(mx(b.x0 + 1, b.x1 - 1, rnd()), yT + 0.3, mx(b.z0 + 1, b.z1 - 1, rnd()), 0.9, 0.6, 0.5, rnd() < 0.5 ? 0 : Math.PI / 2);
      }
      if (!near) continue;
      // ---- fachada de verdad (manzanas cercanas): huecos, persianas, balcones, bajos con escaparates y cierres, cornisas
      const est = { marco: MARC[Math.floor(rnd() * 3)], pers: PERS[Math.floor(rnd() * 5)], bal: 0.25 + 0.5 * rnd(), puerta: Math.floor(rnd() * 3) };
      for (const [lado, ax, az, bx, bz] of caras) {
        if (!b.calle.includes(lado)) continue;
        const alongX = lado === 'S' || lado === 'N', nrm = lado === 'S' ? V(0, 0, -1) : lado === 'N' ? V(0, 0, 1) : lado === 'O' ? V(-1, 0, 0) : V(1, 0, 0);
        const u0 = alongX ? Math.min(ax, bx) : Math.min(az, bz), u1 = alongX ? Math.max(ax, bx) : Math.max(az, bz), fijo = alongX ? az : ax, ry = alongX ? 0 : Math.PI / 2;
        const at = (u, off) => alongX ? [u, fijo + nrm.z * off] : [fijo + nrm.x * off, u];
        const len = u1 - u0, nc = Math.max(1, Math.floor((len - 1.6) / COLW)), mar = (len - nc * COLW) / 2;
        const put = (L, u, y, w, h, dd, off, col = null) => { const [px, pz] = at(u, off); L.add(px, y, pz, w, h, dd, ry, col); };
        put(cornisa, (u0 + u1) / 2, SY + PB - 0.12, len, 0.24, 0.24, 0.12, 0xd8d2c6);
        put(cornisa, (u0 + u1) / 2, yT - 0.2, len, 0.2, 0.32, 0.16, 0xd8d2c6);
        const portal = Math.floor(rnd() * nc);
        for (let c = 0; c < nc; c++) {
          const u = u0 + mar + COLW * (c + 0.5), kind = c === portal ? 2 : rnd() < 0.6 ? 0 : 1;
          if (kind === 0) { put(puerta, u, SY + 1.62, 2.9, 3.14, 0.06, 0.01, 0x2a2d30); put(vidrio, u, SY + 1.62, 2.7, 2.96, 0.04, 0.04); put(rotulos, u, SY + 3.42, 2.7, 0.42, 0.1, 0.06, ROT[Math.floor(rnd() * 5)]); }
          else if (kind === 1) { put(cierre, u, SY + 1.55, 2.8, 3.0, 0.06, 0.03); put(rotulos, u, SY + 3.42, 2.7, 0.42, 0.1, 0.06, ROT[Math.floor(rnd() * 5)]); }
          else { put(puerta, u, SY + 1.55, 2.0, 3.1, 0.06, 0.01, 0xcfc6b5); put(puerta, u, SY + 1.47, 1.6, 2.9, 0.06, 0.04, [0x5a3b26, 0x2b2d30, 0x6e5232][est.puerta]); }
          for (let f = 0; f < b.nf; f++) {
            const y = SY + PB + f * PIS + 1.3, bal = rnd() < est.bal;
            put(marco, u, y, 1.36, 1.96, 0.06, 0.01, est.marco);
            put(vidrio, u, y, 1.16, 1.76, 0.02, 0.05);
            put(marco, u, y, 0.06, 1.76, 0.03, 0.07, est.marco);
            const sh = 0.15 + 0.9 * rnd(); put(persiana, u, y + 0.88 - sh / 2, 1.22, sh, 0.05, 0.085, est.pers);
            if (bal) {
              const ys = y - 1.02;
              put(losa, u, ys, 1.95, 0.12, 0.9, 0.45);
              put(baranda, u, ys + 0.54, 1.95, 0.96, 0.02, 0.88);
              for (const sg of [-1, 1]) put(baranda, u + sg * 0.965, ys + 0.54, 0.02, 0.96, 0.86, 0.45);
            }
          }
        }
      }
    }
  }
  // ---- anillo lejano: manzanas de una pieza (fachada pintada) y, detrás, un frente continuo que cierra todas las calles
  // (así al fondo de la avenida hay fachadas y cielo, no la foto borrosa del HDRI)
  const caja = (x0, z0, x1, z1, yT, col, tc) => {
    for (const [ax, az, bx, bz, s0] of [[x1, z0, x0, z0, -x1], [x0, z1, x1, z1, x0], [x0, z0, x0, z1, z0], [x1, z1, x1, z0, -z1]]) {
      MBAJ.pared(ax, az, bx, bz, SY, SY + PB, s0, (s, y) => [s / (4 * COLW), (y - SY) / PB]);
      MVEN[col].pared(ax, az, bx, bz, SY + PB, yT, s0, (s, y) => [s / (4 * COLW), (y - SY - PB) / (2 * PIS)]);
    }
    TECHOS[tc].techo(x0, z0, x1, z1, yT, 4);
  };
  for (let i = -NB2; i < NB2; i++) for (let j = -NB2; j < NB2; j++) {
    if (i >= -NB && i < NB && j >= -NB && j < NB) continue;
    const rnd = mulberry(3 + (i + 50) * 173 + (j + 50) * 619);
    const x0 = i * P + BI, x1 = (i + 1) * P - BI, z0 = j * P + BI, z1 = (j + 1) * P - BI;
    ACERA.techo(x0 - ACE, z0 - ACE, x1 + ACE, z1 + ACE, SY, 2);
    caja(x0, z0, x1, z1, SY + PB + (4 + Math.floor(rnd() * 5)) * PIS + 0.4, Math.floor(rnd() * 6), Math.floor(rnd() * 3));
  }
  { const E0 = NB2 * P + BI, E1 = E0 + 14;
    for (let lado = 0; lado < 4; lado++) {
      const rnd = mulberry(500 + lado * 77); let a = -E1;
      while (a < E1 - 1) {
        const b = Math.min(E1, a + 12 + rnd() * 9), col = Math.floor(rnd() * 6), yT = SY + PB + (5 + Math.floor(rnd() * 6)) * PIS + 0.4, tc = Math.floor(rnd() * 3);
        if (lado === 0) caja(a, E0, b, E1, yT, col, tc); else if (lado === 1) caja(a, -E1, b, -E0, yT, col, tc);
        else if (lado === 2) caja(E0, a, E1, b, yT, col, tc); else caja(-E1, a, -E0, b, yT, col, tc);
        a = b;
      }
    }
    ACERA.techo(-E1, E0 - ACE, E1, E0, SY, 2); ACERA.techo(-E1, -E0, E1, -E0 + ACE, SY, 2); ACERA.techo(E0 - ACE, -E0, E0, E0, SY, 2); ACERA.techo(-E0, -E0, -E0 + ACE, E0, SY, 2);
  }
  MFAC.forEach(m => m.crear()); MVEN.forEach(m => m.crear()); MBAJ.crear(); MMED.crear(); TECHOS.forEach(m => m.crear()); ACERA.crear();
  [marco, vidrio, persiana, losa, baranda, cierre, puerta, cornisa, rotulos, pretil, caseton, clima].forEach(L => L.crear());
  // ---- marcas viales: pasos de cebra en todos los cruces y la línea discontinua de la C/ MAYOR y la avenida
  const pintura = new Lote(new THREE.MeshStandardMaterial({ color: 0xe9e8e2, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  for (let a = -NB + 1; a < NB; a++) for (let b = -NB + 1; b < NB; b++) {
    const X = a * P, Z = b * P, c0 = RW + 2.7;
    for (let k = 0; k < 10; k++) {
      const o = -4.5 + k;
      pintura.add(X + c0, 0.006, Z + o, 3.0, 0.012, 0.5); pintura.add(X - c0, 0.006, Z + o, 3.0, 0.012, 0.5);
      pintura.add(X + o, 0.006, Z + c0, 0.5, 0.012, 3.0); pintura.add(X + o, 0.006, Z - c0, 0.5, 0.012, 3.0);
    }
  }
  for (let m = -NB; m < NB; m++) for (let s = m * P + 10.5; s < (m + 1) * P - 12; s += 6) { pintura.add(s + 1.5, 0.006, 0, 3, 0.012, 0.13); pintura.add(0, 0.006, s + 1.5, 0.13, 0.012, 3); }
  pintura.crear();
  // ---- las placas de las calles en las esquinas del cruce (la de la C/ MAYOR, la del plano del gancho)
  const lado = new THREE.MeshStandardMaterial({ color: 0xe9e7e0, roughness: 0.4 });
  const placa = (s, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.42, 0.025), [lado, lado, lado, lado, new THREE.MeshStandardMaterial({ map: texPlaca(s), roughness: 0.32 }), lado]);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; scene.add(m); PLACAS.push(m); return m;
  };
  placa('C/ MAYOR', PLACA.x, PLACA.y, PLACA.z, Math.PI);
  placa('AV. DEL PARQUE', -BI + 0.02, SY + 3.7, BI + 0.95, Math.PI / 2);
  placa('C/ MAYOR', BI + 0.95, SY + 3.7, -BI + 0.02, 0);
  placa('AV. DEL PARQUE', BI - 0.02, SY + 3.7, -BI - 0.95, -Math.PI / 2);
  placa('C/ MAYOR', BI + 0.95, SY + 3.7, BI - 0.02, Math.PI);
  placa('C/ MAYOR', -BI - 0.95, SY + 3.7, -BI + 0.02, 0);
  // un par de rótulos de tienda en el cruce (genéricos): farmacia con su cruz y un bar
  { const m = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.48, 0.08), new THREE.MeshStandardMaterial({ map: texRotulo('FARMACIA', '#f4f4f0', '#1d7a33', true), roughness: 0.4 }));
    m.position.set(-BI - 0.06, SY + 3.42, BI + 6.0); m.rotation.y = Math.PI / 2; scene.add(m); }
  { const m = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.48, 0.08), new THREE.MeshStandardMaterial({ map: texRotulo('BAR', '#7a2b22', '#f6e7c8'), roughness: 0.4 }));
    m.position.set(BI + 6.0, SY + 3.42, BI - 0.06); m.rotation.y = Math.PI; scene.add(m); }
  // ---- farolas y mobiliario alrededor del cruce
  const add = async (n, px, pz, ry = 0, py = SY) => { const o = await R.objeto(n); o.position.set(px, py, pz); o.rotation.y = ry; scene.add(o); return o; };
  for (const s of [14, 31]) for (const sg of [-1, 1]) {
    await add('street_lamp_01', sg * s, RW + 0.55, Math.PI); await add('street_lamp_01', sg * (s + 4), -RW - 0.55, 0);
    await add('street_lamp_01', RW + 0.55, sg * (s + 2), -Math.PI / 2); await add('street_lamp_01', -RW - 0.55, sg * (s + 6), Math.PI / 2);
  }
  await add('fire_hydrant', RW + 0.45, -11.2, 0.3); await add('metal_trash_can', -RW - 0.5, 11.6, 0.2); await add('metal_trash_can', RW + 0.5, 21.5, -0.4);
  await add('utility_box_01', -BI + 0.45, -14.5, Math.PI / 2); await add('potted_plant_02', -BI + 0.5, BI + 3.4, 0); await add('potted_plant_02', BI + 3.6, BI + 0.5, 0);
  await add('modular_street_seating', -RW - 1.8, -24, Math.PI / 2); await add('water_manhole_cover', -14, -1.5, 0, 0.004); await add('water_manhole_cover', 1.4, -21, 0.6, 0.004);
  // ---- coches: aparcados (los de cerca, el modelo bueno; el resto, cajas repetidas) y dos parados en el cruce cediendo el paso
  const CERCA_EV = [[-RW + 1.0, -13.4, -Math.PI / 2, 0xd9d9d6], [-RW + 1.0, -19.0, -Math.PI / 2, 0x2b2e33], [RW - 1.0, -13.6, Math.PI / 2, 0x7d8a96], [RW - 1.0, -19.4, Math.PI / 2, 0x8b1f1d],
    [-13.4, RW - 1.0, 0, 0x2f4f6e], [-19.0, RW - 1.0, 0, 0xc9c9c4], [-13.6, -RW + 1.0, Math.PI, 0x3b3f44],
    [RW - 3.4, 12.6, Math.PI / 2, 0xe2e2de], [12.6, -RW + 3.4, Math.PI, 0x4b5a3f]];
  for (const [x, z, ry, col] of CERCA_EV) { const o = makeEV(R, { color: col, hoodAngle: 0, damage: false, shards: false, hazards: false }); o.G.position.set(x, 0, z); o.G.rotation.y = ry; scene.add(o.G); EVS.push(o); }
  const ocupado = (x, z) => CERCA_EV.some(([a, b]) => Math.abs(a - x) < 3.2 && Math.abs(b - z) < 3.2);
  const rc = mulberry(99), PAL = [0xd9d9d6, 0xc9ccd0, 0x8a9099, 0x2b2e33, 0x1d2a3d, 0x8b1f1d, 0xe7e3d8, 0x5a6670, 0x2f4f6e, 0x9a8a6a, 0xf2f2f0, 0x3b3f44];
  const AP = [];
  for (let k = -3; k <= 3; k++) for (let m = -4; m < 4; m++) for (let s = m * P + 10.6; s + 4.6 < (m + 1) * P - 10.4; s += 5.4) for (const sg of [-1, 1]) {
    const c = k * P + sg * (RW - 1.0);
    if (rc() < 0.74 && !ocupado(s + 2.3, c)) AP.push([s + 2.3, c, sg > 0 ? 0 : Math.PI, PAL[Math.floor(rc() * PAL.length)]]);
    if (rc() < 0.74 && !ocupado(c, s + 2.3)) AP.push([c, s + 2.3, sg > 0 ? Math.PI / 2 : -Math.PI / 2, PAL[Math.floor(rc() * PAL.length)]]);
  }
  cochesSimples(AP);
  // ---- la autobomba con las luces (el azul destella: función de t)
  AB = R.autobomba({ luces: true }); AB.position.set(trkX(0), 0, TRK.z); scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.children.forEach(o => { if (o.isGroup && Math.abs(o.position.y - 0.52) < 1e-3) RUEDAS.push(o); });
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 16, 2); scene.add(LUZAZUL);
  // ---- gente: esperando en las esquinas a cruzar (miran a la autobomba) y dos andando por la acera
  const C = [[61, 'movil', -7.4, 6.0, -7.4, 0], [62, 'depie', -6.1, 7.5, 0, 7.5], [63, 'manos_bolsillos', 6.9, 6.0, 6.9, 0], [64, 'brazos_cruzados', 6.1, 6.9, 0, 6.9],
    [65, 'depie', -6.9, -6.1, -6.9, 0], [66, 'movil', -6.0, -7.3, 0, -7.3], [67, 'manos_bolsillos', 6.6, -6.4, 6.6, 0], [68, 'depie', -6.6, 13.5, 0, 13.5]];
  for (const [s, pose, px, pz, fx, fz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, SY, pz); mirar(c, fx, fz); c.pose0 = pose; c.posar(pose, {}); scene.add(c.G); GENTE.push(c);
  }
  for (const [s, x0, z0, dx, dz] of [[71, 23, BI - 1.6, -1, 0], [72, -BI + 1.5, -15, 0, -1], [73, 30, -BI + 1.4, -1, 0]]) {
    const c = R.curioso({ seed: s }); c.G.position.set(x0, SY, z0); c.G.rotation.y = Math.atan2(dx, dz); scene.add(c.G); ANDAN.push({ P: c, x0, z0, dx, dz });
  }
}
// el cielo: una esfera con degradado (horizonte claro → cénit azul), nítida, que va con la cámara y se dibuja la primera
let CIELO = null;
function cielo() {
  const R0 = 1000, geo = new THREE.SphereGeometry(R0, 48, 24), pos = geo.attributes.position, col = [];
  const zen = new THREE.Color(0x3d78c2), med = new THREE.Color(0x86b0dc), hor = new THREE.Color(0xdbe6ee), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / R0;
    if (h <= 0) c.copy(hor); else if (h < 0.22) c.copy(hor).lerp(med, h / 0.22); else c.copy(med).lerp(zen, Math.min(1, (h - 0.22) / 0.6));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
  m.renderOrder = -10; m.frustumCulled = false; scene.add(m); CIELO = m;
}
// coches sencillos (cajas repetidas): carrocería con su color, cristales, techo y ruedas; miran a +X con ry = 0
function cochesSimples(L) {
  const n = L.length; if (!n) return;
  const pint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const crist = new THREE.MeshPhysicalMaterial({ color: 0x0f141a, roughness: 0.05, metalness: 0.6, clearcoat: 1 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.9 });
  const cabG = new THREE.BoxGeometry(2.4, 0.6, 1.62), pc = cabG.attributes.position;
  for (let i = 0; i < pc.count; i++) if (pc.getY(i) > 0) { pc.setX(i, pc.getX(i) * 0.72 - 0.12); pc.setZ(i, pc.getZ(i) * 0.9); }
  cabG.computeVertexNormals();
  const body = new THREE.InstancedMesh(new RoundedBoxGeometry(4.25, 0.74, 1.8, 2, 0.2), pint, n), cab = new THREE.InstancedMesh(cabG, crist, n);
  const roof = new THREE.InstancedMesh(new RoundedBoxGeometry(1.62, 0.08, 1.4, 2, 0.04), pint, n), wh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18).rotateX(Math.PI / 2), goma, n * 4);
  const M = new THREE.Matrix4(), Mo = new THREE.Matrix4(), col = new THREE.Color();
  L.forEach(([x, z, ry, c], i) => {
    Mo.makeRotationY(ry).setPosition(x, 0, z);
    M.makeTranslation(0, 0.72, 0); body.setMatrixAt(i, Mo.clone().multiply(M));
    M.makeTranslation(-0.1, 1.39, 0); cab.setMatrixAt(i, Mo.clone().multiply(M));
    M.makeTranslation(-0.24, 1.71, 0); roof.setMatrixAt(i, Mo.clone().multiply(M));
    col.set(c); body.setColorAt(i, col); roof.setColorAt(i, col);
    [[1.35, 0.78], [1.35, -0.78], [-1.35, 0.78], [-1.35, -0.78]].forEach(([a, b], k) => { M.makeTranslation(a, 0.33, b); wh.setMatrixAt(i * 4 + k, Mo.clone().multiply(M)); });
  });
  for (const m of [body, cab, roof, wh]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); }
}

// ------------------------------------------------------------------ andar (la pose «andando» del kit con amplitud)
const n3 = (x, y, z) => V(x, y, z).normalize();
const LIMB = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
function andar(Pp, fase, amp, o = {}) {
  Pp.reset(); Pp.pose = 'andando';
  const L = LIMB('L'), Rr = LIMB('R'), A = (n, d) => Pp.apuntar(n, d);
  const s = Math.sin(fase * 2 * Math.PI) * amp, c = Math.cos(fase * 2 * Math.PI), sep = 0.03 + 0.03 * (1 - amp);
  const pierna = (a, k, sg, Lm, lado) => {
    A(Lm.ul, n3(sg * sep, -Math.cos(a), Math.sin(a))); A(Lm.ll, n3(sg * sep * 0.5, -Math.cos(a - k), Math.sin(a - k)));
    A([`foot.${lado}`], n3(sg * 0.06, -Math.sin(a - k) * 0.3 - 0.2, 1));
  };
  pierna(0.38 * s, (Math.max(0, -c) * 0.7 + 0.08) * amp, 1, L, 'L'); pierna(-0.38 * s, (Math.max(0, c) * 0.7 + 0.08) * amp, -1, Rr, 'R');
  const fw = 0.05 + 0.3 * amp, sb = s;
  A(L.ua, n3(0.12, -1, -0.45 * sb)); A(Rr.ua, n3(-0.12, -1, 0.45 * sb));
  A(L.la, n3(0.06, -1, -0.45 * sb + fw)); A(Rr.la, n3(-0.06, -1, 0.45 * sb + fw));
  A(['wrist.L'], n3(0.03, -1, -0.4 * sb + fw)); A(['wrist.R'], n3(-0.03, -1, 0.4 * sb + fw));
  Pp.puño('L', 0.4); Pp.puño('R', 0.4);
  Pp.girar('spine05', 0.04 * amp, 0.08 * s, 0); Pp.bone.root.position.y += (Math.abs(c) * 0.025 - 0.015) * amp;
  if (o.cabeza) { Pp.girar('neck01', o.cabeza[1] * 0.4, o.cabeza[0] * 0.4, 0); Pp.girar('head', o.cabeza[1] * 0.6, o.cabeza[0] * 0.6, 0); }
  Pp.apoyar(o.suelo ?? SY);
}
const V_AND = 1.15, AMP = 0.85, CICLO = 1.32 * AMP;

// ------------------------------------------------------------------ tiempos y cámara
let T = {}, KEYS = [];
function setupTimes() {
  T = { ...CUE, end: END };
  // la cámara: fotogramas clave (t, posición, punto al que mira, fov) con interpolación de Hermite (nunca se para)
  // El dron, al sur del cruce y sobre la avenida, mira al norte (ojo: mirando al norte, +X sale a la IZQUIERDA): la placa de la
  // C/ MAYOR queda a la derecha y la autobomba entra por la derecha y cruza hacia la izquierda. Se aleja y sube despacio
  // girando un poco con la autobomba; al decir «muchas» sube de golpe y se queda en picado sobre la cuadrícula.
  const m1 = (T.muchas + T.callejero) / 2;
  KEYS = [
    [-1.0, [-3.9, 8.4, -16.6], [-5.4, 2.7, 4.0], 56],
    [0.0, [-3.6, 8.9, -18.0], [-4.8, 2.6, 4.0], 56],
    [1.4, [-3.1, 9.8, -20.2], [-3.4, 2.4, 4.0], 56],
    [Math.max(2.9, T.gps), [-2.4, 11.4, -22.8], [-3.0, 2.2, 4.2], 55],
    // sube por encima de la avenida (nunca de lado contra una fachada) y se va poniendo en picado
    [T.muchas + 0.3, [-1.0, 24.0, -29.0], [1.5, 0.0, 6.0], 52],
    [m1 + 0.4, [1.0, 72.0, -45.0], [4.0, 0.0, 9.0], 50],
    [T.callejero, [4.0, 200.0, -82.0], [5.0, 0.0, 12.0], 50],
    [T.geografia, [12.0, 320.0, -110.0], [2.0, 0.0, 10.0], 50],
    [T.geografia + 1.6, [90.0, 900.0, -170.0], [0.0, 0.0, 0.0], 50],
    // la vuelta: desde el SE (con el sol a la espalda: fachadas con luz), en diagonal
    [T.cual - 1.3, [170.0, 1000.0, -150.0], [0.0, 0.0, 0.0], 50],
    [T.cual - 0.4, [130.0, 560.0, -140.0], [0.0, 0.0, 0.0], 50],
    [T.cual + 0.5, [70.0, 330.0, -72.0], [0.0, 0.0, 0.0], 50],
    [T.marca, [30.0, 196.0, -42.0], [0.0, 0.0, 0.0], 50],
    [T.end + 0.6, [16.0, 168.0, -33.0], [0.0, 0.0, 0.0], 50],
  ];
}
function camVec(t) {
  const K = KEYS, n = K.length;
  if (t <= K[0][0]) return [...K[0][1], ...K[0][2], K[0][3]];
  if (t >= K[n - 1][0]) return [...K[n - 1][1], ...K[n - 1][2], K[n - 1][3]];
  let i = 0; while (K[i + 1][0] < t) i++;
  const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  const tan = (j, f, d) => { if (j === 0 || j === n - 1) return 0; return (K[j + 1][f][d] - K[j - 1][f][d]) / (K[j + 1][0] - K[j - 1][0]); };
  const one = (f, d) => { const p0 = K[i][f][d], p1 = K[i + 1][f][d], m0 = tan(i, f, d) * h, m1 = tan(i + 1, f, d) * h;
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
  return [one(1, 0), one(1, 1), one(1, 2), one(2, 0), one(2, 1), one(2, 2), mx(K[i][3], K[i + 1][3], u)];
}
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
function animar(t) {
  // la autobomba: avanza por la C/ MAYOR, ruedas que giran, luces azules
  const x = trkX(t); AB.position.set(x, 0, TRK.z); AB.updateMatrixWorld(true);
  RUEDAS.forEach(w => { w.rotation.z = -(x - TRK.x0) / 0.52; });
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); });
  if (LUZAZUL) { LUZAZUL.position.set(x + 3.75, 3.3, TRK.z); LUZAZUL.intensity = 14 * Math.max(f, f2 * 0.6); }
  // la gente de las esquinas gira la cabeza siguiendo a la autobomba (mientras se ve de cerca)
  if (t < T.geografia) for (const c of GENTE) {
    const dx = x - c.G.position.x, dz = TRK.z - c.G.position.z, yaw = Math.atan2(dx, dz) - c.G.rotation.y;
    const yy = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    c.posar(c.pose0, { cabeza: [cl(yy, -1.1, 1.1), -0.05], hacia: V(0.2, -0.15, 1) });
  }
  // los que andan por la acera
  for (const a of ANDAN) {
    const d = V_AND * (t + 1.5);
    a.P.G.position.set(a.x0 + a.dx * d, SY, a.z0 + a.dz * d);
    if (t < T.geografia + 0.5 || t > T.cual - 1) andar(a.P, d / CICLO, AMP);
  }
}
const _m = new THREE.Matrix4();
let ALT = 10;
const HELP = { V };
function update(t) {
  animar(t);
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  if (CIELO) CIELO.position.copy(cam.position);
  cam.fov = v[6]; ALT = v[1];
  cam.near = cl(ALT * 0.05, 0.3, 8); cam.far = Math.max(1600, ALT * 4);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // la sombra: una caja que cubre lo que se ve (cuando el dron va bajo, adelantada hacia donde mira; más grande cuanto más alto)
  const fw = V(v[3] - v[0], 0, v[5] - v[2]), fl = fw.length(); if (fl > 1e-3) fw.multiplyScalar(1 / fl);
  const tg = V(v[3], 0, v[5]).addScaledVector(fw, 55 * (1 - sm(30, 120, ALT))), tam = cl(Math.max(230, ALT * 2.4), 230, 1000), sc = E.sol.shadow.camera;
  if (Math.abs(sc.right - tam / 2) > 0.5 || sc.far !== 800) { sc.left = sc.bottom = -tam / 2; sc.right = sc.top = tam / 2; sc.near = 50; sc.far = 800; sc.updateProjectionMatrix(); }
  E.sol.target.position.copy(tg); E.sol.position.copy(tg).addScaledVector(E.dir, 400);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D: utilidades
const GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#2FD27A', WHITE2 = '#F4F6F8', OR = '#FF7A1A';
const _p = new THREE.Vector3();
function proj(v) { _p.copy(v).project(cam); return { x: (_p.x * 0.5 + 0.5) * W2, y: (-_p.y * 0.5 + 0.5) * H2, ok: _p.z < 1 && _p.z > -1 }; }
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
const TY = 1478;
function checkMark(cx, cy, s, col, lw) { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx - 0.5 * s, cy); g.lineTo(cx - 0.12 * s, cy + 0.38 * s); g.lineTo(cx + 0.55 * s, cy - 0.42 * s); g.stroke(); g.restore(); }
// el icono de GPS (una chincheta en un círculo) y su tachón rojo, que se dibuja con k (0…1)
function iconoGPS(cx, cy, r, k) {
  g.save(); g.translate(cx, cy);
  g.lineWidth = 6; g.strokeStyle = k > 0.5 ? RED2 : WHITE2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  g.fillStyle = WHITE2; g.beginPath(); g.moveTo(0, r * 0.62); g.bezierCurveTo(-r * 0.12, r * 0.35, -r * 0.42, r * 0.08, -r * 0.42, -r * 0.18); g.arc(0, -r * 0.18, r * 0.42, Math.PI, 0); g.bezierCurveTo(r * 0.42, r * 0.08, r * 0.12, r * 0.35, 0, r * 0.62); g.fill();
  g.fillStyle = '#0c0d10'; g.beginPath(); g.arc(0, -r * 0.18, r * 0.16, 0, 7); g.fill();
  if (k > 0) {
    const a = -r * 0.78, b = r * 0.78, e = mx(a, b, eO(k));
    g.lineCap = 'round'; g.strokeStyle = '#0c0d10'; g.lineWidth = 15; g.beginPath(); g.moveTo(a, a); g.lineTo(e, e); g.stroke();
    g.strokeStyle = RED2; g.lineWidth = 9; g.beginPath(); g.moveTo(a, a); g.lineTo(e, e); g.stroke();
  }
  g.restore();
}
// rótulo de abajo: palabras en Bebas, la clave en color y subrayada; icono opcional a la izquierda dentro de la caja
function punchText(words, keys, a, y, col, px = 100, icono = null) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  const iw = icono ? px * 0.95 : 0;
  if (Wd2 + iw > 940) { px = Math.floor(px * 940 / (Wd2 + iw)); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const iw2 = icono ? px * 0.95 : 0, s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-(Wd2 + iw2) / 2 - 40, -px * 0.9, Wd2 + iw2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.86)'; g.fill();
  let x = -(Wd2 + iw2) / 2 + iw2;
  if (icono) icono(-(Wd2 + iw2) / 2 + iw2 * 0.42, -px * 0.17, px * 0.36);
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
function chip(x, y, text, col, a, px = 52, s = 1) {
  if (a <= 0.005) return;
  g.save(); g.font = `400 ${px}px Bebas`; const tw = g.measureText(text).width, w = tw + 56, hh = px * 1.4;
  g.globalAlpha *= cl(a); g.translate(x, y); g.scale(s, s);
  rr(-w / 2, -hh / 2, w, hh, hh / 2); g.fillStyle = 'rgba(12,13,16,0.9)'; g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
  txt(text, 0, px * 0.36, px, WHITE2, 400, 'center', 'Bebas');
  g.restore();
}

// ------------------------------------------------------------------ capa 2D: la placa (la de verdad, en grande) y el GPS tachado
function placaGrande(t) {
  const t0 = T.calle - 0.12;                                           // sale al decir «cualquier CALLE»
  const a = win(t, t0, T.muchas - 0.05); if (a <= 0.01) return;
  const p = proj(PLACA.clone().add(V(0, 0, -0.03)));
  const vis = p.ok ? sm(40, 110, p.x) * (1 - sm(W2 - 110, W2 - 40, p.x)) * sm(420, 500, p.y) * (1 - sm(1380, 1440, p.y)) : 0;
  const k = a * vis; if (k <= 0.01) return;
  const bx = cl(p.x - 30, 290, 790), by = cl(p.y - 330, 520, 1150), s = mx(0.8, 1, bk(pr(t, t0, 0.4)));
  g.save(); g.globalAlpha = k;
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 16, 0, 7); g.stroke();
  const ang = Math.atan2(by + 70 - p.y, bx - p.x); g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 18, p.y + Math.sin(ang) * 18); g.lineTo(bx, by + 70); g.stroke();
  g.translate(bx, by); g.scale(s, s);
  const w = 440, h = 160;
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 24; rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = '#f3f1ea'; g.fill(); g.shadowBlur = 0;
  g.lineWidth = 12; g.strokeStyle = '#1f3f7a'; rr(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 16); g.stroke();
  g.lineWidth = 3; rr(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52, 10); g.stroke();
  txt('C/ MAYOR', 0, 25, 74, '#1f3f7a', 800, 'center');
  g.restore();
}

// ------------------------------------------------------------------ capa 2D: los nombres de las calles (el callejero) y el toque
const CALLES = []; for (let k = -NB + 1; k < NB; k++) { CALLES.push({ n: NX[k], eje: 'x', k }); CALLES.push({ n: NZ[k], eje: 'z', k }); }
function aparicion(s, t0) { return t0 + 0.06 * (Math.abs(s.k) * 2 + (s.eje === 'z' ? 1 : 0)); }
// Cada nombre va en un punto FIJO de su calle (así no salta mientras el dron se mueve): se elige una vez con la cámara de un
// instante de referencia (el más alto mientras se ven: luego solo se separan), lo más cerca del centro, fuera de los cruces y
// sin pisar a los demás. Primero la C/ MAYOR y la avenida.
const ETQ_PX = 40, ANCLAS = {};
function medidaEtq(s) { g.font = `400 ${ETQ_PX}px Bebas`; const mayor = s.k === 0 && s.eje === 'x'; return { w: g.measureText(s.n).width + (mayor ? 46 : 0) + 44, h: ETQ_PX * 1.35 }; }
function cajaEtq(p, ang, m, mg = 10) { const c = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang)), ex = c * m.w / 2 + sn * m.h / 2, ey = sn * m.w / 2 + c * m.h / 2; return [p.x - ex - mg, p.y - ey - mg, p.x + ex + mg, p.y + ey + mg]; }
function anguloEtq(s, w) { const p = proj(w), q = proj(s.eje === 'x' ? V(w.x + 10, w.y, w.z) : V(w.x, w.y, w.z + 10)); let a = Math.atan2(q.y - p.y, q.x - p.x); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; return { p, a }; }
function anclas(fase, tr, t, yMax) {
  if (ANCLAS[fase]) return ANCLAS[fase];
  update(tr);
  const hecho = [], out = [];
  const orden = CALLES.map(s => {
    const c = [];
    for (let u = -NB * P + 2; u <= NB * P - 2; u += 4) {
      const r = ((u % P) + P) % P; if (r < BI + 5 || r > P - BI - 5) continue;
      const w = s.eje === 'x' ? V(u, 0.3, s.k * P) : V(s.k * P, 0.3, u), { p, a } = anguloEtq(s, w);
      if (!p.ok || p.x < 150 || p.x > 930) continue;
      const bx = cajaEtq(p, a, medidaEtq(s), 0); if (bx[1] < 450 || bx[3] > yMax || bx[0] < 30 || bx[2] > W2 - 30) continue;
      c.push({ w, p, a, d: Math.hypot(p.x - 540, (p.y - 900) * 0.8) });
    }
    c.sort((A, B) => A.d - B.d);
    const pri = s.k === 0 ? (s.eje === 'x' ? -3000 : -2000) : 0;
    return { s, c, d0: c.length ? c[0].d + pri : 1e9 };
  }).filter(e => e.c.length).sort((A, B) => A.d0 - B.d0);
  for (const { s, c } of orden) {
    const m = medidaEtq(s);
    for (const e of c.slice(0, 16)) {
      const b = cajaEtq(e.p, e.a, m, 14);
      if (hecho.some(h => b[0] < h[2] && b[2] > h[0] && b[1] < h[3] && b[3] > h[1])) continue;
      hecho.push(b); out.push({ s, w: e.w, m }); break;
    }
  }
  update(t);
  ANCLAS[fase] = out; return out;
}
function etiquetasCalles(t) {
  const a1 = sm(T.callejero - 0.15, T.callejero, t) * (1 - sm(T.geografia + 0.05, T.geografia + 0.35, t));
  const a2 = sm(T.cual + 0.15, T.cual + 0.4, t) * (1 - sm(T.marca - 0.4, T.marca - 0.15, t));
  const a = Math.max(a1, a2); if (a <= 0.01) return null;
  const f2 = a2 > a1, t0 = f2 ? T.cual + 0.2 : T.callejero - 0.12;
  // en la vuelta, el comentario ocupa la franja de y ≈ 1210–1330: los nombres se quedan por encima
  const yMax = f2 ? 1140 : 1330, L = f2 ? anclas('vuelta', T.cual + 0.45, t, yMax) : anclas('callejero', T.geografia - 0.1, t, yMax);
  const out = {};
  for (const { s, w, m } of L) {
    const k = pr(t, aparicion(s, t0), 0.25); if (k <= 0) continue;
    const { p, a: ang } = anguloEtq(s, w); if (!p.ok) continue;
    // se apagan al acercarse a los bordes, a la franja de los subtítulos y a la del rótulo
    const bx = cajaEtq(p, ang, m, 0);
    const kb = sm(-10, 50, bx[0]) * (1 - sm(W2 - 50, W2 + 10, bx[2])) * sm(400, 450, bx[1]) * (1 - sm(yMax, yMax + 40, bx[3])); if (kb <= 0.01) continue;
    const mayor = s.k === 0 && s.eje === 'x', px = ETQ_PX, wd = m.w, h = m.h;
    const ok = mayor && t > T.interactivos + 0.15 && a1 > 0, col = ok ? GREEN2 : mayor ? OR : 'rgba(255,255,255,0.55)';
    g.save(); g.globalAlpha = a * cl(k * 2) * kb; g.translate(p.x, p.y); g.rotate(ang); const sc = 0.7 + 0.3 * bk(k); g.scale(sc, sc);
    rr(-wd / 2, -h / 2, wd, h, h / 2); g.fillStyle = 'rgba(12,13,16,0.88)'; g.fill(); g.lineWidth = mayor ? 5 : 3; g.strokeStyle = col; g.stroke();
    txt(s.n, mayor ? 23 : 0, px * 0.36, px, mayor ? (ok ? GREEN2 : '#FFD9BF') : WHITE2, 400, 'center', 'Bebas');
    if (mayor) { if (ok) checkMark(-wd / 2 + 30, 0, 26, GREEN2, 6); else { g.fillStyle = OR; g.beginPath(); g.arc(-wd / 2 + 28, 0, 9, 0, 7); g.fill(); } }
    g.restore();
    if (mayor) out.mayor = { p, w };
  }
  return out;
}
// «interactivos»: el dedo toca la C/ MAYOR y la calle se ilumina a lo largo
function toqueCalle(t, et) {
  const a = sm(T.interactivos - 0.1, T.interactivos, t) * (1 - sm(T.geografia + 0.05, T.geografia + 0.3, t)); if (a <= 0.01 || !et || !et.mayor) return;
  const p0 = et.mayor.p, kl = eO(pr(t, T.interactivos + 0.05, 0.6));
  g.save(); g.globalAlpha = a * 0.85; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sg of [-1, 1]) {
    g.beginPath(); let first = true;
    for (let s = 0; s <= 1.0001; s += 0.05) {
      const xw = et.mayor.w.x + sg * s * kl * 260, q = proj(V(xw, 0.3, 0)); if (!q.ok) break;
      if (first) { g.moveTo(q.x, q.y); first = false; } else g.lineTo(q.x, q.y);
    }
    g.strokeStyle = 'rgba(47,210,122,0.55)'; g.lineWidth = 22; g.stroke();
  }
  g.restore();
  const k = pr(t, T.interactivos - 0.06, 0.45);
  if (k > 0 && k < 1) { g.save(); g.globalAlpha = a; g.beginPath(); g.arc(p0.x, p0.y, 34 + 46 * k, 0, 7); g.fillStyle = `rgba(255,255,255,${(0.45 * (1 - k)).toFixed(3)})`; g.fill();
    g.beginPath(); g.arc(p0.x, p0.y, 30, 0, 7); g.fillStyle = `rgba(255,255,255,${(0.6 * (1 - sm(0.3, 1, k))).toFixed(3)})`; g.fill(); g.restore(); }
}

// ------------------------------------------------------------------ capa 2D: el mapa de España (puntos), chinchetas y la zona que falta
const SPAIN = [[-9.3, 42.9], [-9.2, 43.2], [-8.3, 43.55], [-7.7, 43.75], [-7.0, 43.55], [-5.8, 43.65], [-4.5, 43.4], [-3.8, 43.48], [-3.0, 43.35], [-1.8, 43.38],
  [-1.4, 43.1], [-0.7, 42.85], [0.7, 42.85], [1.45, 42.45], [2.2, 42.43], [3.18, 42.43], [3.2, 41.9], [2.2, 41.35], [1.0, 41.05], [0.6, 40.6], [-0.2, 39.7],
  [-0.3, 39.4], [0.2, 38.75], [-0.5, 38.3], [-0.75, 37.6], [-1.33, 37.55], [-2.0, 36.75], [-2.9, 36.7], [-4.4, 36.7], [-5.0, 36.45], [-5.6, 36.0], [-6.0, 36.3],
  [-6.35, 36.8], [-6.9, 37.2], [-7.4, 37.2], [-7.5, 37.5], [-7.0, 38.2], [-7.3, 38.6], [-7.0, 39.0], [-7.5, 39.6], [-6.9, 40.25], [-6.85, 41.0], [-6.2, 41.6],
  [-6.6, 41.95], [-7.9, 41.85], [-8.2, 42.1], [-8.87, 41.87], [-8.9, 42.4]];
const ISLAS = [[2.95, 39.6, 0.42, 0.25], [4.1, 39.95, 0.18, 0.1], [1.4, 38.95, 0.13, 0.1],
  [-1.2, 35.2, 0.3, 0.2], [-2.0, 35.35, 0.22, 0.2], [-2.8, 35.25, 0.25, 0.22], [-3.6, 35.2, 0.22, 0.18], [-0.4, 35.55, 0.2, 0.25]];   // Canarias en su recuadro
function inPoly(px, py, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
  const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) c = !c; } return c; }
const MAPA = (() => { const pts = []; for (let lat = 34.9; lat < 44; lat += 0.16) for (let lon = -9.5; lon < 4.5; lon += 0.16 / 0.79) {
  let ok = inPoly(lon, lat, SPAIN); for (const [cx, cy, rx, ry] of ISLAS) if (((lon - cx) / rx) ** 2 + ((lat - cy) / ry) ** 2 < 1) ok = true; if (ok) pts.push([lon, lat]); } return pts; })();
const CIUDAD = [-2.75, 39.45], ZONA = [-6.15, 39.35], MC = [-2.45, 39.35], MAPY = 935, SPX = 80;
// ayuntamientos (naranja) y consorcios (dorado): repartidos por toda España, sin nombres; la zona del oeste se queda sin
const PINES = [[-8.4, 43.35, 0], [-7.55, 43.0, 1], [-8.55, 42.85, 0], [-8.65, 42.25, 0], [-7.85, 42.35, 1], [-6.6, 42.55, 0], [-5.85, 43.35, 0], [-4.8, 43.4, 1], [-3.8, 43.45, 0],
  [-2.95, 43.25, 0], [-1.98, 43.3, 1], [-2.67, 42.85, 0], [-1.65, 42.8, 0], [-2.45, 42.45, 1], [-3.7, 42.35, 0], [-4.53, 42.0, 0], [-5.57, 42.6, 1], [-4.73, 41.65, 0],
  [-5.75, 41.5, 0], [-2.47, 41.75, 1], [-0.88, 41.65, 0], [0.62, 41.62, 0], [1.25, 41.12, 1], [2.17, 41.39, 0], [2.82, 41.98, 0], [-3.12, 40.63, 1], [-4.0, 40.95, 0],
  [-4.68, 40.65, 0], [-3.7, 40.42, 0], [-2.13, 40.07, 1], [-1.1, 40.34, 0], [-0.05, 39.98, 0], [-0.38, 39.47, 1], [-1.86, 38.99, 0], [-0.48, 38.35, 0], [-1.13, 37.98, 1],
  [-3.93, 38.98, 0], [-4.78, 37.88, 0], [-3.79, 37.77, 1], [-3.6, 37.18, 0], [-2.46, 36.84, 0], [-4.42, 36.72, 1], [-5.98, 37.39, 0], [-6.95, 37.26, 0], [-6.29, 36.53, 1],
  [-5.35, 36.14, 0], [2.65, 39.57, 0], [1.43, 38.91, 1], [4.1, 39.89, 0], [-3.6, 35.25, 0], [-1.2, 35.25, 1], [-0.4, 35.55, 0]];
function tPin(i) { const [lo, la, tipo] = PINES[i], d = Math.hypot(lo - CIUDAD[0], la - CIUDAD[1]) / 8.5;   // cae antes cuanto más cerca de la ciudad
  return tipo ? mx(T.consorcios - 0.12, T.espana + 0.05, cl(d)) : mx(T.ayuntamientos - 0.12, T.espana - 0.15, cl(d)); }
function mapaA(t) { return sm(T.geografia - 0.2, T.geografia + 0.45, t) * (1 - sm(T.cual - 0.3, T.cual + 0.45, t)); }
function vistaMapa(t) {
  const ke = e3(pr(t, T.geografia - 0.25, 1.7));
  let z = Math.exp(mx(Math.log(7), 0, ke)), lon = mx(CIUDAD[0], MC[0], ke), lat = mx(CIUDAD[1], MC[1], ke);
  z *= 1 + 0.012 * Math.max(0, t - T.geografia - 1.45);                                 // deriva lenta: el mapa nunca se queda quieto
  const kz = e3(pr(t, T.zona - 0.35, 0.9));                                             // ¿tu zona no está?: se acerca a la zona
  z *= 1 + 0.9 * kz; lon = mx(lon, mx(MC[0], ZONA[0], 0.85), kz); lat = mx(lat, mx(MC[1], ZONA[1], 0.85), kz);
  const kc = pr(t, T.cual - 0.55, 1.0);                                                  // y vuelta a la ciudad, a toda velocidad
  if (kc > 0) { const kp = e3(pr(kc, 0, 0.45)); lon = mx(lon, CIUDAD[0], kp); lat = mx(lat, CIUDAD[1], kp); z *= Math.exp(Math.log(40) * Math.pow(e3(kc), 1.6)); }
  return { lon, lat, z };
}
const mp = (lo, la, vw) => [540 + (lo - vw.lon) * 0.79 * SPX * vw.z, MAPY - (la - vw.lat) * SPX * vw.z];
function chincheta(x, y, s, col, a) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(0, 1, 9, 3.6, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-3, -7, -13, -15, -13, -26); g.arc(0, -26, 13, Math.PI, 0); g.bezierCurveTo(13, -15, 3, -7, 0, 0); g.closePath();
  const gr = g.createLinearGradient(-13, -40, 13, 0); gr.addColorStop(0, col === 1 ? '#FFE07A' : '#FF9A4A'); gr.addColorStop(1, col === 1 ? '#E0A21E' : '#E8550F');
  g.fillStyle = gr; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke();
  g.beginPath(); g.arc(0, -26, 5, 0, 7); g.fillStyle = '#FFFFFF'; g.fill();
  g.restore();
}
function caePin(t, t0, x, y, s, col) {
  const k = pr(t, t0, 0.36); if (k <= 0) return;
  chincheta(x, y - 170 * (1 - rebote(k)), s * mx(0.7, 1, eO(k * 2)), col, pr(t, t0, 0.07));
  const kr = pr(t, t0 + 0.2, 0.45); if (kr > 0 && kr < 1) { g.save(); g.globalAlpha *= 1 - kr; g.strokeStyle = col === 1 ? '#FFD65C' : OR; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 10 + 34 * kr * s, (10 + 34 * kr * s) * 0.4, 0, 0, 7); g.stroke(); g.restore(); }
}
function mapa(t, a) {
  if (a <= 0.003) return;
  const vw = vistaMapa(t), S = SPX * vw.z;
  g.save(); g.globalAlpha = a;
  const bg = g.createRadialGradient(540, 900, 80, 540, 900, 1250); bg.addColorStop(0, '#171a1f'); bg.addColorStop(1, '#0a0b0d'); g.fillStyle = bg; g.fillRect(0, 0, W2, H2);
  // los puntos de tierra (más grandes cuanto más cerca)
  const r = Math.max(1.4, 0.16 * S * 0.34);
  g.fillStyle = '#4b515b'; g.beginPath();
  for (const [lo, la] of MAPA) { const [x, y] = mp(lo, la, vw); if (x < -r || x > W2 + r || y < -r || y > H2 + r) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); }
  g.fill();
  // recuadro de Canarias
  { const [xa, ya] = mp(-4.1, 35.85, vw), [xb, yb] = mp(0.05, 34.85, vw); g.setLineDash([10, 8]); g.strokeStyle = 'rgba(160,168,180,0.5)'; g.lineWidth = 2; rr(xa, ya, xb - xa, yb - ya, 12); g.stroke(); g.setLineDash([]); }
  const sp = cl(0.75 + 0.25 * vw.z, 0.8, 1.5);
  // la zona sin chincheta (¿tu zona no está?) y su chincheta, que cae al decir «ampliando»
  const kzn = win(t, T.zona - 0.1, T.cual - 0.2);
  if (kzn > 0.01) {
    const [x, y] = mp(ZONA[0], ZONA[1], vw), rz = 58 * cl(vw.z, 1, 2.2) * (1 + 0.05 * Math.sin(t * 6)), kq = 1 - sm(T.ampliando - 0.1, T.ampliando + 0.15, t);
    g.save(); g.globalAlpha *= kzn; g.setLineDash([14, 10]); g.lineDashOffset = -t * 30; g.strokeStyle = OR; g.lineWidth = 5; g.beginPath(); g.arc(x, y, rz, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(255,122,26,0.12)'; g.fill();
    if (kq > 0.01) { g.globalAlpha *= kq; txt('?', x, y + 34, 100, OR, 400, 'center', 'Bebas'); }
    g.restore();
    caePin(t, T.ampliando - 0.08, x, y, sp * 1.35, 0);
  }
  // las chinchetas de toda España (de la ciudad hacia fuera) y la de la ciudad, que es la primera
  PINES.forEach(([lo, la, tipo], i) => { const [x, y] = mp(lo, la, vw); if (x < -60 || x > W2 + 60 || y < -60 || y > H2 + 80) return; caePin(t, tPin(i), x, y, sp, tipo); });
  { const [x, y] = mp(CIUDAD[0], CIUDAD[1], vw), kp = pr(t, T.geografia + 0.05, 0.4);
    if (kp > 0) { const pu = (t * 1.1) % 1; g.save(); g.globalAlpha *= (1 - pu) * 0.8; g.strokeStyle = OR; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 14 + 40 * pu, (14 + 40 * pu) * 0.42, 0, 0, 7); g.stroke(); g.restore();
      chincheta(x, y, sp * 1.45 * bk(kp), 0, cl(kp * 3)); } }
  g.restore();
}
// leyenda bajo el mapa: AYUNTAMIENTOS (naranja) · CONSORCIOS (dorado)
function leyenda(t) {
  const a = 1 - sm(T.practica - 0.45, T.practica - 0.2, t);
  const k1 = pr(t, T.ayuntamientos - 0.05, 0.3) * a, k2 = pr(t, T.consorcios - 0.05, 0.3) * a;
  const item = (x, label, col, k) => { if (k <= 0.01) return; g.save(); g.globalAlpha = k; g.translate(x, 1350); const s = 0.8 + 0.2 * bk(k); g.scale(s, s);
    g.font = '400 42px Bebas'; const tw = g.measureText(label).width, w = tw + 78; rr(-w / 2, -30, w, 60, 30); g.fillStyle = 'rgba(12,13,16,0.9)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.stroke();
    chincheta(-w / 2 + 30, 14, 0.85, col, 1); txt(label, 14, 15, 42, WHITE2, 400, 'center', 'Bebas'); g.restore(); };
  item(330, 'AYUNTAMIENTOS', 0, k1); item(770, 'CONSORCIOS', 1, k2);
}
// el precio: una etiqueta que cae sobre el mapa
function etiquetaPrecio(t) {
  const a = 1 - sm(T.zona - 0.35, T.zona - 0.1, t), k = pr(t, T.solo - 0.25, T.once - T.solo + 0.25 + 0.15); if (k <= 0 || a <= 0.01) return;
  const y = mx(-260, 905, rebote(k)), rot = mx(-0.32, -0.06, eO(k)) + 0.015 * Math.sin(t * 2.2);
  g.save(); g.globalAlpha = a;
  const ks = cl((y + 100) / 1005); g.fillStyle = `rgba(0,0,0,${(0.45 * ks).toFixed(3)})`; g.beginPath(); g.ellipse(560, 1090, 300 * ks, 34 * ks, 0, 0, 7); g.fill();
  g.translate(540, y); g.rotate(rot);
  const w = 640, h = 330;
  g.shadowColor = 'rgba(255,122,26,0.55)'; g.shadowBlur = 40;
  g.beginPath(); g.moveTo(-w / 2 + 110, -h / 2); g.lineTo(w / 2 - 26, -h / 2); g.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 26); g.lineTo(w / 2, h / 2 - 26); g.quadraticCurveTo(w / 2, h / 2, w / 2 - 26, h / 2);
  g.lineTo(-w / 2 + 110, h / 2); g.lineTo(-w / 2, 0); g.closePath();
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#FF8A2A'); gr.addColorStop(1, '#E2541A'); g.fillStyle = gr; g.fill(); g.shadowBlur = 0;
  g.beginPath(); g.arc(-w / 2 + 70, 0, 20, 0, 7); g.fillStyle = '#0a0b0d'; g.fill();
  txt('POR SOLO', 50, -62, 70, '#FFF1E2', 400, 'center', 'Bebas');
  txt('11,90 €', 50, 112, 190, '#FFFFFF', 400, 'center', 'Bebas');
  g.restore();
}

// ------------------------------------------------------------------ capa 2D: el móvil (el juego del callejero y las preguntas), estilo de la app (recreado)
const UI = { bg: '#0f0f10', card: '#1b1b1d', line: '#2c2c30', text: '#F2F2F4', dim: '#9a9aa2', or: '#F07A2E', orBg: '#3a2214', green: '#3ED07A', greenBg: '#16261c' };
const PHW = 600, PHH = 1317, PHC = lienzo(PHW, PHH), px2 = PHC.getContext('2d');
function rr2(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
function t2(x, s, X, Y, px, col, w = 700, al = 'left', fam = 'Inter') { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); }
function check2(x, cx, cy, s, col, lw) { x.save(); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - 0.5 * s, cy); x.lineTo(cx - 0.12 * s, cy + 0.38 * s); x.lineTo(cx + 0.55 * s, cy - 0.42 * s); x.stroke(); x.restore(); }
function cabecera(x, titulo, sub) {
  t2(x, '9:41', 40, 54, 26, UI.text, 700);
  t2(x, '‹', 28, 152, 56, UI.dim, 600); t2(x, titulo, 76, 146, 42, UI.text, 800);
  if (sub) t2(x, sub, 76, 188, 26, UI.dim, 600);
  x.fillStyle = UI.line; x.fillRect(0, 216, PHW, 2);
}
const MAPA_JUEGO = { x0: 34, y0: 512, w: 532, h: 560 };
function pantallaJuego(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, PHW, PHH);
  cabecera(x, 'Callejero', 'Tu ayuntamiento');
  // los modos: FÁCIL → MEDIO → DIFÍCIL (los avanzados)
  const modo = t < T.modos + 0.1 ? 0 : t < T.avanzados ? 1 : 2;
  ['FÁCIL', 'MEDIO', 'DIFÍCIL'].forEach((s, i) => {
    const X = 34 + i * 182, on = i === modo;
    rr2(x, X, 244, 168, 58, 29); x.fillStyle = on ? UI.or : UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = on ? UI.or : UI.line; x.stroke();
    t2(x, s, X + 84, 283, 28, on ? '#FFFFFF' : UI.dim, 800, 'center');
  });
  // la pregunta
  const q2 = t > T.ponerte + 0.1;
  rr2(x, 34, 330, 532, 156, 28); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
  t2(x, '¿DÓNDE ESTÁ…', 64, 384, 26, UI.dim, 800);
  t2(x, q2 ? 'C/ DEL POZO?' : 'C/ DEL OLMO?', 64, 450, 52, UI.text, 800);
  // el plano (oscuro): manzanas, calles con nombre y la calle buscada
  const M = MAPA_JUEGO;
  x.save(); rr2(x, M.x0, M.y0, M.w, M.h, 26); x.clip();
  x.fillStyle = '#3a3e45'; x.fillRect(M.x0, M.y0, M.w, M.h);
  x.fillStyle = '#1e2024';
  for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) rr2(x, M.x0 + 20 + i * 132, M.y0 + 24 + j * 132, 110, 110, 10), x.fill();
  x.strokeStyle = '#3a3e45'; x.lineWidth = 30; x.beginPath(); x.moveTo(M.x0 - 20, M.y0 + M.h - 40); x.lineTo(M.x0 + M.w + 20, M.y0 + 60); x.stroke();   // una avenida en diagonal
  const ty = M.y0 + 24 + 2 * 132 - 11, kt = pr(t, T.ayuntamiento + 0.32, 0.3) * (q2 ? 0 : 1);
  if (kt > 0) { x.strokeStyle = UI.green; x.lineWidth = 20; x.lineCap = 'round'; x.beginPath(); x.moveTo(M.x0 + M.w / 2 - kt * M.w / 2, ty); x.lineTo(M.x0 + M.w / 2 + kt * M.w / 2, ty); x.stroke(); }
  t2(x, 'C/ MAYOR', M.x0 + 286, M.y0 + 24 + 1 * 132 - 3, 17, '#b8bcc4', 700, 'center');
  t2(x, 'C/ DEL OLMO', M.x0 + 154, ty + 6, 17, kt > 0.5 ? '#0f2418' : '#b8bcc4', 700, 'center');
  t2(x, 'C/ REAL', M.x0 + 420, M.y0 + 24 + 3 * 132 - 5, 17, '#b8bcc4', 700, 'center');
  x.save(); x.translate(M.x0 + 2 * 132 + 9, M.y0 + 330); x.rotate(-Math.PI / 2); t2(x, 'AV. DEL PARQUE', 0, 6, 17, '#b8bcc4', 700, 'center'); x.restore();
  x.restore();
  // acierto
  const ka = win(t, T.ayuntamiento + 0.4, T.modos + 0.05) * (q2 ? 0 : 1);
  if (ka > 0.01) { x.save(); x.globalAlpha = ka; x.translate(0, -18 * (1 - ka)); rr2(x, 150, M.y0 + 22, 300, 70, 35); x.fillStyle = UI.greenBg; x.fill(); x.lineWidth = 3; x.strokeStyle = UI.green; x.stroke();
    check2(x, 196, M.y0 + 57, 30, UI.green, 6); t2(x, '¡Correcto!', 320, M.y0 + 68, 32, UI.green, 800, 'center'); x.restore(); }
  t2(x, q2 ? 'Pregunta 5 de 20' : 'Pregunta 4 de 20', 40, 1130, 26, UI.dim, 700);
  t2(x, `Aciertos ${t > T.ayuntamiento + 0.35 ? 4 : 3}`, PHW - 40, 1130, 26, UI.green, 800, 'right');
  rr2(x, 210, 1282, 180, 8, 4); x.fillStyle = '#3a3a3e'; x.fill();
}
function pantallaPreguntas(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, PHW, PHH);
  cabecera(x, 'Preguntas', 'De tu territorio');
  // el contador: sube a miles
  rr2(x, 34, 244, 532, 230, 28); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
  t2(x, 'PREGUNTAS', 64, 296, 26, UI.dim, 800);
  const kc = pr(t, T.miles - 0.1, 1.2), n = Math.floor(1000 * (1 - Math.pow(1 - kc, 2.2)));
  const s = (kc >= 1 ? '+' : '') + (n >= 1000 ? '1.000' : String(n));
  t2(x, s, 64, 400, 104, kc >= 1 ? UI.or : UI.text, 800);
  ['Callejero', 'Geografía', 'Carreteras'].forEach((c, i) => { const X = 64 + i * 162, kk = pr(t, T.territorio - 0.1 + i * 0.1, 0.2); if (kk <= 0) return;
    x.save(); x.globalAlpha = kk; rr2(x, X, 424, 148, 34, 17); x.fillStyle = UI.orBg; x.fill(); t2(x, c, X + 74, 448, 21, '#ffb27e', 800, 'center'); x.restore(); });
  // los exámenes oficiales, gratis, en la comunidad
  const ke = pr(t, T.examenes - 0.15, 0.3);
  if (ke > 0) {
    x.save(); x.globalAlpha = ke; x.translate(0, 30 * (1 - ke));
    const kcm = pr(t, T.comunidad - 0.1, 0.3);
    t2(x, 'EXÁMENES OFICIALES', 40, 540, 26, UI.dim, 800);
    if (kcm > 0) { x.save(); x.globalAlpha = ke * kcm; rr2(x, 370, 512, 196, 40, 20); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
      x.fillStyle = UI.dim; for (const [dx, r] of [[-12, 7], [6, 8]]) { x.beginPath(); x.arc(400 + dx + 12, 526, r * 0.75, 0, 7); x.fill(); x.beginPath(); x.ellipse(400 + dx + 12, 544, r * 1.2, r * 0.7, 0, Math.PI, 0); x.fill(); }
      t2(x, 'Comunidad', 490, 540, 22, UI.text, 800, 'center'); x.restore(); }
    [['Ayuntamiento', 0], ['Consorcio', 0.14], ['Ayuntamiento', 0.28]].forEach(([sub, dt], i) => {
      const Y = 574 + i * 150, kk = pr(t, T.examenes - 0.05 + dt, 0.25); if (kk <= 0) return;
      x.save(); x.globalAlpha = kk * (i === 2 ? 0.55 : 1);
      rr2(x, 34, Y, 532, 128, 26); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
      x.fillStyle = UI.orBg; rr2(x, 58, Y + 26, 76, 76, 18); x.fill();
      x.fillStyle = UI.or; x.fillRect(80, Y + 44, 32, 40); x.fillStyle = UI.orBg; for (let l = 0; l < 3; l++) x.fillRect(86, Y + 52 + l * 10, 20, 4);
      t2(x, 'Examen oficial', 156, Y + 58, 32, UI.text, 800); t2(x, sub, 156, Y + 96, 24, UI.dim, 600);
      const kg = pr(t, T.gratis - 0.1 + i * 0.12, 0.25);
      if (kg > 0) { const sc = mx(1.6, 1, eO(kg)); x.save(); x.globalAlpha *= cl(kg * 2); x.translate(488, Y + 64); x.scale(sc, sc); x.rotate(-0.08);
        rr2(x, -66, -24, 132, 48, 12); x.fillStyle = UI.greenBg; x.fill(); x.lineWidth = 3; x.strokeStyle = UI.green; x.stroke(); t2(x, 'GRATIS', 0, 11, 28, UI.green, 800, 'center'); x.restore(); }
      x.restore();
    });
    x.restore();
  }
  rr2(x, 34, 1080, 532, 92, 46); x.fillStyle = UI.or; x.fill(); t2(x, 'Hacer test', 300, 1138, 34, '#FFFFFF', 800, 'center');
  rr2(x, 210, 1282, 180, 8, 4); x.fillStyle = '#3a3a3e'; x.fill();
}
function telefono(t) {
  const kin = e3(pr(t, T.practica - 0.45, 0.5)), kout = e3(pr(t, T.todo - 0.3, 0.45));
  if (kin <= 0 || kout >= 1) return;
  // la pantalla: el juego y, al decir «además», las preguntas (entra desde la derecha)
  const x = px2; x.setTransform(1, 0, 0, 1, 0, 0);
  const ks = e3(pr(t, T.ademas - 0.2, 0.35));
  if (ks <= 0) pantallaJuego(x, t);
  else if (ks >= 1) pantallaPreguntas(x, t);
  else { x.save(); x.translate(-160 * ks, 0); pantallaJuego(x, t); x.restore(); x.save(); x.translate(PHW * (1 - ks), 0); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 40; x.fillStyle = UI.bg; x.fillRect(0, 0, PHW, PHH); x.shadowBlur = 0; pantallaPreguntas(x, t); x.restore(); }
  // los toques del dedo (como en una grabación de pantalla): la calle buscada y los modos
  const M = MAPA_JUEGO, ty = M.y0 + 24 + 2 * 132 - 11;
  for (const [t0, X, Y] of [[T.ayuntamiento + 0.3, 300, ty], [T.modos + 0.08, 300, 273], [T.avanzados - 0.02, 482, 273]]) {
    const k = pr(t, t0 - 0.06, 0.4); if (k <= 0 || k >= 1 || ks > 0.5) continue;
    x.beginPath(); x.arc(X, Y, 30 + 36 * k, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.42 * (1 - k)).toFixed(3)})`; x.fill();
    x.beginPath(); x.arc(X, Y, 26, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.55 * (1 - sm(0.3, 1, k))).toFixed(3)})`; x.fill();
  }
  // el móvil: entra desde abajo y sale por abajo; arriba queda libre la franja de los subtítulos
  const W = 448, Hh = 950, top = 452 + 1500 * (1 - kin) + 1500 * kout, sw = W - 28, shh = Hh - 28, rot = (1 - kin) * 0.12 - kout * 0.1 + 0.01 * Math.sin(t * 1.3);
  g.save(); g.translate(540, top + Hh / 2); g.rotate(rot);
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 50; rr(-W / 2, -Hh / 2, W, Hh, 64); g.fillStyle = '#0b0b0c'; g.fill(); g.shadowBlur = 0;
  g.lineWidth = 3; g.strokeStyle = '#3d3f44'; g.stroke();
  g.save(); rr(-sw / 2, -shh / 2, sw, shh, 52); g.clip(); g.drawImage(PHC, -sw / 2, -shh / 2, sw, shh); g.restore();
  rr(-46, -Hh / 2 + 24, 92, 26, 13); g.fillStyle = '#050505'; g.fill();
  g.restore();
}

// ------------------------------------------------------------------ capa 2D: el comentario, los rótulos, el velo y la placa
function comentario(t) {
  const a = sm(T.comenta - 0.2, T.comenta + 0.1, t) * (1 - sm(T.marca - 0.35, T.marca - 0.1, t)); if (a <= 0.005) return;
  const y = 1268 + 30 * (1 - a);
  g.save(); g.globalAlpha = a;
  rr(110, y - 58, 860, 116, 58); g.fillStyle = 'rgba(250,250,252,0.97)'; g.fill();
  g.beginPath(); g.arc(174, y, 36, 0, 7); g.fillStyle = '#d9dbe0'; g.fill();
  g.fillStyle = '#a7abb4'; g.beginPath(); g.arc(174, y - 10, 13, 0, 7); g.fill(); g.beginPath(); g.ellipse(174, y + 20, 22, 14, 0, Math.PI, 0); g.fill();
  const s = 'Mi ciudad es…', n = Math.round(s.length * pr(t, T.ciudad8 - 0.1, 0.55));
  if (n === 0) txt('Añade un comentario…', 234, y + 14, 40, '#8b8f98', 600);
  else {
    txt(s.slice(0, n), 234, y + 16, 48, '#14161a', 800);
    g.font = '800 48px Inter'; const cw = g.measureText(s.slice(0, n)).width;
    if (Math.floor(t * 2.4) % 2 === 0) { g.fillStyle = OR; g.fillRect(240 + cw, y - 22, 4, 48); }
  }
  const ks = pr(t, T.ciudad8 + 0.5, 0.15);
  g.beginPath(); g.arc(908, y, 36, 0, 7); g.fillStyle = ks > 0 ? OR : '#c9ccd3'; g.fill();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(892, y - 18); g.lineTo(928, y); g.lineTo(892, y + 18); g.lineTo(898, y); g.closePath(); g.fill();
  g.restore();
}
function captions(t) {
  const gps = (x, y, r) => iconoGPS(x, y, r, pr(t, T.gps - 0.12, 0.3));
  const T1 = Math.max(1.55, T.calle + 0.15);                           // a quién va (no está en la voz): el primer segundo y medio
  const C = [
    [['SI', 'OPOSITAS', 'A', 'BOMBERO'], ['BOMBERO'], -1, T1, OR],
    [['¿LLEGARÍAS', 'SIN', 'GPS?'], ['SIN', 'GPS?'], T1, T.muchas - 0.12, OR, gps],
    [['ENTRA', 'EN', 'EL', 'EXAMEN:', 'CALLEJERO'], ['CALLEJERO'], T.muchas - 0.12, T.bomberados3 - 0.1, GOLD2],
    [['CALLEJEROS', 'INTERACTIVOS'], ['INTERACTIVOS'], T.bomberados3 - 0.1, T.ayuntamientos - 0.12, OR],
    [['DE', 'TODA', 'ESPAÑA'], ['TODA', 'ESPAÑA'], T.ayuntamientos - 0.12, T.practica - 0.12, GOLD2],
    [['TU', 'AYUNTAMIENTO'], ['AYUNTAMIENTO'], T.practica - 0.12, T.modos - 0.1, OR],
    [['CON', 'MODOS', 'AVANZADOS'], ['AVANZADOS'], T.modos - 0.1, T.ademas - 0.12, RED2],
    [['MILES', 'DE', 'PREGUNTAS'], ['PREGUNTAS'], T.ademas - 0.12, T.examenes - 0.12, GOLD2],
    [['EXÁMENES', 'OFICIALES', 'GRATIS'], ['GRATIS'], T.examenes - 0.12, T.todo - 0.2, GREEN2],
    [['¿TU', 'ZONA?', 'PREGÚNTANOS'], ['PREGÚNTANOS'], T.zona - 0.12, T.cual - 0.12, OR],
    [['¿CUÁL', 'ES', 'TU', 'CALLEJERO?'], ['CALLEJERO?'], T.cual - 0.12, T.comenta - 0.1, GOLD2],
    [['COMENTA', 'TU', 'CIUDAD'], ['TU', 'CIUDAD'], T.comenta - 0.1, T.marca - 0.25, OR],
  ];
  for (const [w, kk, t0, t1, col, ic] of C) punchText(w, kk, win(t, t0, t1), TY, col, 100, ic);
}
function seguimos(t) {   // tras caer la chincheta de la zona: SEGUIMOS AMPLIANDO
  const a = win(t, T.ampliando + 0.15, T.cual - 0.25); if (a <= 0.01) return;
  const vw = vistaMapa(t), [x, y] = mp(ZONA[0], ZONA[1], vw);
  chip(cl(x + 40, 300, 780), cl(y + 140, 600, 1300), 'SEGUIMOS AMPLIANDO', GREEN2, a * mapaA(t), 54, 0.85 + 0.15 * bk(pr(t, T.ampliando + 0.15, 0.35)));
}
function velo(t, a) {
  if (a <= 0.005) return;
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(6,7,9,1)'; g.fillRect(0, 0, W2, H2); g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    const am = mapaA(t);
    if (am < 0.999) { placaGrande(t); const et = etiquetasCalles(t); toqueCalle(t, et); }
    mapa(t, am);
    velo(t, 0.55 * e3(pr(t, T.practica - 0.45, 0.4)) * (1 - e3(pr(t, T.todo - 0.3, 0.4))) * am);
    leyenda(t);
    telefono(t);
    etiquetaPrecio(t);
    seguimos(t);
    comentario(t);
    captions(t);
    velo(t, 0.62 * sm(T.marca - 0.25, T.marca + 0.2, t));
    closing(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// mientras el mapa tapa del todo la ciudad, la escena 3D no se dibuja (no se ve y ahorra la mitad del render)
window.renderAt = async t => { if (window.SIN_TEXTOS || mapaA(t) < 0.999) render3D(t); else update(t); await overlay(t); };
window.__T = () => T;
window.__camv = t => camVec(t).map(v => +v.toFixed(3));
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? (Q.portada && Q.portada.t) ?? 1.2); };
window.DBG = { scene, cam, THREE, update, get E() { return E; }, get T() { return T; }, get AB() { return AB; }, GENTE, ANDAN, PLACA, proj };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    await build();
    await R.listo();
    setupTimes();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'callejeros: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
