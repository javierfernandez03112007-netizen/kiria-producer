// «¿A cuántos grados salta?» — INSTALACIONES DE PROTECCIÓN CONTRA INCENDIOS (Adrián, ficha «VIERNES 18» en Notion). SOLO la
// ficha: tres preguntas de la plataforma (el rociador de ampolla amarilla → 79 °C según la UNE-EN 12259-1; las llaves de
// seccionamiento de la columna seca → cada cuatro plantas; los racores de la columna seca → UNE 23400) y su frase de venta.
// Exterior y de día: un edificio de viviendas (planta baja + 8 plantas); la puerta del garaje abierta, con humo saliendo por
// arriba y el resplandor del coche que arde dentro, bajo los rociadores del techo; la toma de la columna seca en la fachada,
// con dos bomberos conectando la manguera de la autobomba; curiosos lejos, detrás de los cordones. SIN historia inventada.
//  1 · ALARMA y «¿A CUÁNTOS GRADOS SALTA?»; la lupa sobre el rociador (la ampolla AMARILLA, al oírla);
//  2 · el termómetro con A · 93 °C, B · 67 °C, C · 79 °C y D · 98 °C, cada una al oírla; COMENTA TU LETRA; UNE-EN 12259-1;
//  3–4 · a la fachada: la toma, la tubería dibujada subiendo con las plantas numeradas y la tarjeta de las llaves; A ✓ y se
//      encienden las llaves de las plantas 4 y 8;
//  5 · la lupa sobre los racores de la toma y la tarjeta de la UNE; C ✓;
//  6 · vuelta al garaje: el termómetro sube, pasa 67 °C sin que pase nada, llega a 79 °C, la ampolla revienta y sale el agua;
//  7 · el móvil ENTERO con la app BOMBERADOS y estas preguntas dentro, y la placa BOMBERADOS con la frase de Adrián.
// Regla de Javi (15 dic): sin cortes; UNA cámara que no para (Hermite, camara.js), el móvil entero y no muy cerca; lo que cambia,
// cambia dentro de la pantalla. Cámara a ≥ 2,5 m de las personas. Sin desenfoque, estelas ni brillos. Todo es función de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeFuegoCasa } from './fuego_casa.js';
import { makeEV } from './coche_ev.js';
import { makeRacor } from './racor_obj.js';
import { makeRociador, makeToma, orientaRacor, ESC70, LARGO70, TOMA_W, TOMA_H, TOMA_F } from './piezas.js';
import { keysCamara } from './camara.js';

// ------------------------------------------------------------------ utilidades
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
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.03, 4000);
scene.add(cam);                                   // el móvil, el velo y el disco de la lupa van colgados de la cámara

// ------------------------------------------------------------------ el mundo (metros). Fachada en z = 0 mirando a +Z.
const PB = 3.6, HP = 2.9, NP = 8, TOP = PB + NP * HP;          // planta baja, altura de planta, plantas → 26,8 m
const yP = n => PB + (n - 1) * HP;                              // suelo de la planta n
const XB0 = -10.5, XB1 = 10.5, ZB = -16, ZM = -0.3;             // el edificio; ZM: cara de dentro del muro de fachada
const GAR = { x0: -8.2, x1: -3.8, y1: 3.0 }, POR = { x0: -0.3, x1: 1.9, y1: 2.6 }, TIE = { x0: 5.6, x1: 9.6, y1: 3.0 };
const TOMA_P = V(3.5, 0.95, 0.02);                              // centro del nicho de la toma (la planta baja sobresale 2 cm)
const XS = [-8.7, -5.6, -2.5, 0.6, 5.6, 8.7], BALC = [-5.6, 5.6];
const Y_TUBO = 2.92, R_TUBO = 0.028, Z_RAMAS = [-1.0, -4.6, -8.2], X_CAB = [-8.6, -6.0, -3.4];
const Y_CAB = Y_TUBO - R_TUBO - 0.012;                          // origen de los rociadores (cuerpo hexagonal)
const HEAD = V(-6.0, Y_CAB - 0.0133, -1.0);                     // LA ampolla amarilla (junto a la entrada)
const AB_POS = V(10.4, -0.14, 8.2);                             // autobomba (8,5 m, el morro hacia +X): la trasera en x = 6,15
const BOCA = V(6.14, 0.8, 7.55);                                // la salida de la bomba (cara del racor, en la trasera)
const COCHE = V(-6.3, 0, -3.6);                                 // el coche que arde (el morro hacia −X)
let E, F, AB, PH, VELO, TM, HERO, AGUA, LL, CAR_LUZ = [], CAB = [];
const BOMB = [], CUR = [];

// ------------------------------------------------------------------ geometría
const add3 = (geo, m, padre = scene, x = 0, y = 0, z = 0, sombra = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
const cajaG = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
function malla(geos, m, uvm, sombra = true) { const g = mergeGeometries(geos); if (uvm) R.uvMundo(g, uvm); const o = new THREE.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; scene.add(o); return o; }
// muro entre x0..x1, y0..y1, z0..z1 con huecos rectangulares (que no se pisan en x dentro de una misma columna de huecos)
function muro(x0, x1, y0, y1, z0, z1, huecos, out) {
  const X = [...new Set([x0, x1, ...huecos.flatMap(h => [h.x0, h.x1])])].filter(x => x >= x0 && x <= x1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < X.length; i++) {
    const a = X[i], b = X[i + 1]; if (b - a < 1e-4) continue;
    const m = (a + b) / 2, hs = huecos.filter(h => m > h.x0 && m < h.x1).sort((p, q) => p.y0 - q.y0);
    let y = y0;
    for (const h of hs) { if (h.y0 > y + 1e-4) out.push(cajaG(a, b, y, h.y0, z0, z1)); y = Math.max(y, h.y1); }
    if (y1 > y + 1e-4) out.push(cajaG(a, b, y, y1, z0, z1));
  }
}
function plano(x0, x1, z0, z1, y, mat, uvm = 1) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  R.uvMundo(g, uvm); const p = new THREE.Mesh(g, mat); p.receiveShadow = true; scene.add(p); return p;
}
function texRayas(w, h, n, c1, c2, horiz = true) {
  const c = lienzo(w, h), x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2;
  for (let i = 0; i < n; i++) { if (horiz) x.fillRect(0, (i + 0.62) * h / n, w, h / n * 0.22); else x.fillRect((i + 0.62) * w / n, 0, w / n * 0.22, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

let M = {};
function materiales() {
  M = {
    ladrillo: R.pbr('ladrillo', { rough: 0.95 }),
    piedra: R.pbr('hormigon', { color: 0xd8d2c6, rough: 0.9 }),
    revoco: R.pbr('fachada', { color: 0xf0e6d6 }),
    revoco2: R.pbr('fachada2', { color: 0xe9e2d4 }),
    blanco: new THREE.MeshStandardMaterial({ color: 0xe9e7e1, roughness: 0.75 }),
    acera: R.pbr('baldosa', { color: 0xd9d4cc }),
    asfalto: R.pbr('asfalto'),
    bordillo: R.pbr('hormigon', { color: 0xbdbab3, rough: 0.85 }),
    garaje: R.pbr('hormigon', { color: 0x8d8984, rough: 0.95 }),
    suelo: R.pbr('hormigon', { color: 0x77736e, rough: 0.7 }),
    vidrio: new THREE.MeshPhysicalMaterial({ color: 0x1d252c, metalness: 0.55, roughness: 0.07 }),
    marco: new THREE.MeshStandardMaterial({ color: 0xe6e6e3, metalness: 0.4, roughness: 0.45 }),
    persiana: new THREE.MeshStandardMaterial({ color: 0xd4cbbb, roughness: 0.7, map: texRayas(64, 128, 16, '#d8d0c0', '#b8ae9c') }),
    cierre: new THREE.MeshStandardMaterial({ color: 0xb7bbbf, metalness: 0.7, roughness: 0.45, map: texRayas(64, 256, 30, '#c9ccd0', '#8f9398') }),
    hierro: new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.7, roughness: 0.5 }),
    tuboRojo: new THREE.MeshStandardMaterial({ color: 0xb0180f, metalness: 0.3, roughness: 0.42 }),
    galv: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.8, roughness: 0.4 }),
    manguera: R.pbr('tela_traje', { color: 0xb2261c, sinColor: true, rough: 0.85, rep: [6, 6] }),
    linea: new THREE.MeshStandardMaterial({ color: 0xd9b62a, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    lineaB: new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    neon: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.4 }),
  };
}

// ventanas: vidrio, marco con parteluz y persiana medio bajada (instanciados)
function ventanas(lista) {
  const n = lista.length, d = new THREE.Object3D();
  const vid = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), M.vidrio, n);
  const bar = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.marco, n * 5);
  const per = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.persiana, n);
  let b = 0;
  lista.forEach((v, i) => {
    const h = v.y1 - v.y0, cy = (v.y0 + v.y1) / 2, z = -0.2, w = v.x1 - v.x0, x = (v.x0 + v.x1) / 2, f = 0.06;
    d.position.set(x, cy, z); d.scale.set(w, h, 1); d.updateMatrix(); vid.setMatrixAt(i, d.matrix);
    const put = (px, py, sw, sh) => { d.position.set(px, py, z + 0.012); d.scale.set(sw, sh, 0.05); d.updateMatrix(); bar.setMatrixAt(b++, d.matrix); };
    put(x, v.y1 - f / 2, w, f); put(x, v.y0 + f / 2, w, f); put(v.x0 + f / 2, cy, f, h); put(v.x1 - f / 2, cy, f, h); put(x, cy, f * 0.8, h);
    const hp = Math.max(0.02, v.pers * (h - 0.05));
    d.position.set(x, v.y1 - hp / 2, z + 0.06); d.scale.set(w - 0.03, hp, 0.022); d.updateMatrix(); per.setMatrixAt(i, d.matrix);
  });
  vid.receiveShadow = true; bar.castShadow = true; bar.receiveShadow = true; per.receiveShadow = true; per.castShadow = true;
  scene.add(vid, bar, per);
}
// barandillas y balcones
function balcones(lista) {
  const d = new THREE.Object3D(), N = lista.length * 40, bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.92, 0.018), M.hierro, N); let k = 0;
  const losas = [], rails = [];
  for (const { x, y } of lista) {
    losas.push(cajaG(x - 1.0, x + 1.0, y - 0.13, y + 0.03, 0.05, 1.15));
    rails.push(cajaG(x - 1.0, x + 1.0, y + 0.97, y + 1.02, 1.1, 1.15), cajaG(x - 1.0, x - 0.95, y + 0.97, y + 1.02, 0.05, 1.15), cajaG(x + 0.95, x + 1.0, y + 0.97, y + 1.02, 0.05, 1.15));
    for (let i = 0; i < 20; i++) { d.position.set(x - 0.95 + i * 0.1, y + 0.5, 1.125); d.updateMatrix(); bars.setMatrixAt(k++, d.matrix); }
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { d.position.set(x + s * 0.975, y + 0.5, 0.12 + i * 0.1); d.updateMatrix(); bars.setMatrixAt(k++, d.matrix); }
  }
  bars.count = k; bars.castShadow = true; scene.add(bars);
  malla(losas, M.blanco, 0); malla(rails, M.hierro, 0);
}

// ------------------------------------------------------------------ los edificios
function edificio() {
  // fachada de ladrillo con los huecos de las ventanas (los de los balcones, hasta el suelo)
  const huecos = [], vents = [], balc = [];
  for (let n = 1; n <= NP; n++) for (const x of XS) {
    const b = BALC.includes(x), h = { x0: x - 0.65, x1: x + 0.65, y0: yP(n) + (b ? 0.03 : 0.95), y1: yP(n) + 2.35 };
    huecos.push(h); vents.push({ ...h, pers: b ? 0.15 + 0.2 * rnd(n * 3 + x) : 0.1 + 0.75 * rnd(n * 7.3 + x * 1.7) });
    if (b) balc.push({ x, y: yP(n) });
  }
  const g = []; muro(XB0, XB1, PB, TOP, ZM, 0, huecos, g); malla(g, M.ladrillo, 1.4);
  ventanas(vents); balcones(balc);
  // cantos de forjado, cornisa y peto
  const bandas = [];
  for (let n = 1; n <= NP; n++) bandas.push(cajaG(XB0, XB1, yP(n) - 0.07, yP(n) + 0.1, 0, 0.05));
  bandas.push(cajaG(XB0 - 0.05, XB1 + 0.05, TOP, TOP + 0.3, ZM, 0.25), cajaG(XB0, XB1, TOP + 0.3, TOP + 1.15, ZM, 0.05));
  malla(bandas, M.blanco, 0);
  // planta baja de piedra: garaje, portal, la toma de la columna seca y un local cerrado
  const tx0 = TOMA_P.x - TOMA_W / 2 - TOMA_F, tx1 = TOMA_P.x + TOMA_W / 2 + TOMA_F, ty0 = TOMA_P.y - TOMA_H / 2 - TOMA_F, ty1 = TOMA_P.y + TOMA_H / 2 + TOMA_F;
  const hb = [{ x0: GAR.x0, x1: GAR.x1, y0: 0, y1: GAR.y1 }, { x0: POR.x0, x1: POR.x1, y0: 0, y1: POR.y1 }, { x0: tx0, x1: tx1, y0: ty0, y1: ty1 }, { x0: TIE.x0, x1: TIE.x1, y0: 0, y1: TIE.y1 }];
  const g0 = []; muro(XB0, XB1, 0, PB, ZM, 0.02, hb, g0); malla(g0, M.piedra, 1.1);
  // el portal (puerta de vidrio cerrada) y el local (persiana metálica bajada)
  add3(new THREE.PlaneGeometry(POR.x1 - POR.x0, POR.y1), M.vidrio, scene, (POR.x0 + POR.x1) / 2, POR.y1 / 2, -0.16);
  const mp = []; for (const x of [POR.x0 + 0.04, (POR.x0 + POR.x1) / 2 + 0.3, POR.x1 - 0.04]) mp.push(cajaG(x - 0.04, x + 0.04, 0, POR.y1, -0.17, -0.11));
  mp.push(cajaG(POR.x0, POR.x1, POR.y1 - 0.08, POR.y1, -0.17, -0.11), cajaG(POR.x0, POR.x1, 1.0, 1.06, -0.17, -0.12)); malla(mp, M.hierro, 0);
  const ci = add3(new THREE.BoxGeometry(TIE.x1 - TIE.x0, TIE.y1, 0.04), M.cierre, scene, (TIE.x0 + TIE.x1) / 2, TIE.y1 / 2, -0.1); ci.material = M.cierre.clone(); ci.material.map = M.cierre.map.clone(); ci.material.map.repeat.set(1, 1); ci.material.map.needsUpdate = true;
  // laterales (medianeras) por encima de los vecinos
  for (const s of [-1, 1]) { const p = add3(new THREE.PlaneGeometry(-ZB + ZM, TOP + 1.15), M.revoco2, scene, s > 0 ? XB1 : XB0, (TOP + 1.15) / 2, (ZB + ZM) / 2); p.rotation.y = s * Math.PI / 2; }
}
function vecino(x0, x1, nPl, mat, xsV, sem) {
  const top = PB + nPl * HP, huecos = [], vents = [];
  for (let n = 1; n <= nPl; n++) for (const x of xsV) { const h = { x0: x - 0.6, x1: x + 0.6, y0: yP(n) + 0.9, y1: yP(n) + 2.3 }; huecos.push(h); vents.push({ ...h, pers: 0.08 + 0.8 * rnd(sem + n * 5.1 + x) }); }
  const g = []; muro(x0, x1, PB, top, ZM, 0, huecos, g); malla(g, mat, 2.2);
  ventanas(vents);
  const w = x1 - x0, c1 = { x0: x0 + w * 0.12, x1: x0 + w * 0.42, y0: 0, y1: 3.0 }, c2 = { x0: x0 + w * 0.56, x1: x0 + w * 0.86, y0: 0, y1: 3.0 };
  const g0 = []; muro(x0, x1, 0, PB, ZM, 0.02, [c1, c2], g0); malla(g0, M.piedra, 1.1);
  for (const c of [c1, c2]) add3(new THREE.BoxGeometry(c.x1 - c.x0, 3.0, 0.04), M.cierre, scene, (c.x0 + c.x1) / 2, 1.5, -0.1);
  const bandas = []; for (let n = 1; n <= nPl; n++) bandas.push(cajaG(x0, x1, yP(n) - 0.06, yP(n) + 0.08, 0, 0.04));
  bandas.push(cajaG(x0, x1, top, top + 0.25, ZM, 0.2), cajaG(x0, x1, top + 0.25, top + 1.0, ZM, 0.04)); malla(bandas, M.blanco, 0);
}

// ------------------------------------------------------------------ la calle
function calle() {
  plano(-70, 70, 0, 5.05, 0, M.acera, 1.2);
  const b = [cajaG(-70, 70, -0.14, 0.0, 5.05, 5.25), cajaG(-70, 70, -0.14, 0.0, 14.35, 14.55)]; malla(b, M.bordillo, 0.8);
  plano(-70, 70, 5.25, 14.35, -0.14, M.asfalto, 4);
  plano(-70, 70, 14.55, 19.5, 0, M.acera, 1.2);
  const lin = []; for (let x = -66; x < 70; x += 7.5) lin.push(cajaG(x, x + 3.2, -0.139, -0.136, 9.74, 9.86)); malla(lin, M.lineaB, 0, false);
}
// cordón de cinta de balizamiento (de racor_real.js)
let CINTA = null;
function cintaTex() {
  if (CINTA) return CINTA;
  const c = lienzo(256, 16), x2 = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); }
  CINTA = new THREE.CanvasTexture(c); CINTA.colorSpace = THREE.SRGBColorSpace; CINTA.wrapS = THREE.RepeatWrapping; return CINTA;
}
function cordon(L) {
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 }), pie = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  for (const p of L) { add3(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste, scene, p.x, p.y + 0.5, p.z); add3(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 20), pie, scene, p.x, p.y + 0.02, p.z); }
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], len = a.distanceTo(b), t = cintaTex().clone(); t.repeat.set(len * 3, 1); t.needsUpdate = true;
    const mid = a.clone().lerp(b, 0.5).add(V(0, -0.05, 0)), curva = new THREE.QuadraticBezierCurve3(a.clone().add(V(0, 0.98, 0)), mid.add(V(0, 0.98, 0)), b.clone().add(V(0, 0.98, 0)));
    const N = 16, pos = [], uv = [], idx = [];
    for (let k = 0; k <= N; k++) { const p = curva.getPoint(k / N); pos.push(p.x, p.y + 0.035, p.z, p.x, p.y - 0.035, p.z); uv.push(k / N, 1, k / N, 0); if (k < N) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    add3(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }));
  }
}

// ------------------------------------------------------------------ el garaje por dentro: techo con los rociadores y los coches
function garaje() {
  const gx0 = -10.2, gx1 = -1.0, gz0 = -14, gz1 = ZM, h = 3.0;
  const caja = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(gx1 - gx0, h, gz1 - gz0), 1.5), M.garaje.clone()); caja.material.side = THREE.BackSide;
  caja.position.set((gx0 + gx1) / 2, h / 2, (gz0 + gz1) / 2); caja.receiveShadow = true; scene.add(caja);
  plano(gx0, gx1, gz0, gz1, 0.004, M.suelo, 1.6);
  // pilares, vigas y líneas de las plazas
  const pil = []; for (const x of [-8.9, -3.3]) for (const z of [-5.9, -10.6]) pil.push(cajaG(x - 0.2, x + 0.2, 0, h, z - 0.2, z + 0.2));
  for (const z of [-5.9, -10.6]) pil.push(cajaG(gx0, gx1, h - 0.42, h, z - 0.2, z + 0.2));
  malla(pil, M.garaje, 1.5);
  const lin = []; for (const z of [-2.0, -5.2, -7.0, -10.0, -11.4]) lin.push(cajaG(gx0 + 0.2, gx0 + 2.6, 0.005, 0.008, z - 0.05, z + 0.05), cajaG(gx1 - 2.6, gx1 - 0.2, 0.005, 0.008, z - 0.05, z + 0.05));
  malla(lin, M.linea, 0, false);
  // tubos fluorescentes
  for (const z of [-3.0, -7.2, -11.8]) add3(new THREE.BoxGeometry(1.3, 0.05, 0.1), M.neon, scene, -5.6, h - 0.04, z, false);
  // la red de rociadores: colector a lo largo del fondo y tres ramales en x, con sus rociadores colgantes (ampolla amarilla)
  const tub = [];
  tub.push(new THREE.CylinderGeometry(0.045, 0.045, Math.abs(Z_RAMAS[2] - 0.6 - Z_RAMAS[0] + 0.3), 16).rotateX(Math.PI / 2).translate(-9.75, Y_TUBO, (Z_RAMAS[0] - 0.3 + Z_RAMAS[2] - 0.6) / 2));
  for (const z of Z_RAMAS) {
    tub.push(new THREE.CylinderGeometry(R_TUBO, R_TUBO, 8.2, 16).rotateZ(Math.PI / 2).translate(-5.65, Y_TUBO, z));
    for (const x of [-9.0, -6.9, -4.6, -2.3]) tub.push(new THREE.CylinderGeometry(0.005, 0.005, h - Y_TUBO, 6).translate(x, (h + Y_TUBO) / 2, z));
  }
  const red = new THREE.Mesh(mergeGeometries(tub.map(g => g.toNonIndexed())), M.tuboRojo); red.castShadow = true; red.receiveShadow = true; scene.add(red);
  for (const z of Z_RAMAS) for (const x of X_CAB) {
    const r = makeRociador({ detalle: false }); r.G.position.set(x, Y_CAB, z); scene.add(r.G); CAB.push(r);
    if (x === HEAD.x && z === HEAD.z) HERO = r;
  }
  // las guías de la puerta enrollable (subida)
  const gu = [cajaG(GAR.x0 + 0.02, GAR.x0 + 0.09, 0, GAR.y1, -0.16, -0.08), cajaG(GAR.x1 - 0.09, GAR.x1 - 0.02, 0, GAR.y1, -0.16, -0.08), cajaG(GAR.x0, GAR.x1, GAR.y1 - 0.06, GAR.y1, -0.17, -0.1)];
  malla(gu, M.galv, 0);
}
async function coches() {
  const c1 = makeEV(R, { color: 0x1c2a44, hoodAngle: 0, damage: false, shards: false, hazards: false }); c1.G.position.copy(COCHE); c1.G.rotation.y = Math.PI; scene.add(c1.G);
  const c2 = makeEV(R, { color: 0xd8dadd, hoodAngle: 0, damage: false, shards: false, hazards: false }); c2.G.position.set(-2.55, 0, -9.3); c2.G.rotation.y = Math.PI / 2; scene.add(c2.G);
}

// ------------------------------------------------------------------ las llamas del coche (lenguas de ruido, de cara a la cámara)
const LLAMA_VS = `
attribute vec3 iBase; attribute vec4 iDim;
uniform float uT; uniform vec3 uCam; uniform float uK;
varying vec2 vUv; varying float vPh; varying float vA;
void main() {
  float lat = 0.8 + 0.12 * sin(uT * 9.0 + iDim.z * 11.0) + 0.08 * sin(uT * 23.0 + iDim.z * 5.0);
  float h = iDim.y * uK * lat;
  vec3 toC = uCam - iBase; toC.y = 0.0; toC = normalize(toC);
  vec3 rg = normalize(cross(vec3(0.0, 1.0, 0.0), toC));
  float yy = position.y + 0.5;
  float sw = (sin(uT * 6.0 + iDim.z * 7.0 + yy * 2.5) * 0.12 + sin(uT * 13.0 + iDim.z * 3.0 + yy * 5.0) * 0.05) * yy * h;
  vec3 wp = iBase + rg * (position.x * iDim.x * (1.0 - 0.3 * yy) * mix(0.6, 1.0, uK) + sw) + vec3(0.0, yy * h, 0.0) + toC * 0.03;
  vUv = vec2(position.x + 0.5, yy); vPh = iDim.z; vA = iDim.w * step(0.03, uK);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;
const LLAMA_FS = `
uniform float uT; varying vec2 vUv; varying float vPh; varying float vA;
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
void main() {
  vec2 uv = vUv;
  float n = fbm(vec2(uv.x * 2.6 + vPh * 13.0, uv.y * 2.2 - uT * 2.7 + vPh * 5.0));
  float n2 = fbm(vec2(uv.x * 5.0 - vPh * 3.0, uv.y * 4.0 - uT * 4.1));
  float x = abs(uv.x - 0.5) * 2.0;
  float wid = mix(0.95, 0.1, pow(uv.y, 0.85));
  float body = 1.0 - smoothstep(wid * 0.45, wid, x + (n - 0.5) * 0.6);
  body *= smoothstep(1.0, 0.3, uv.y + (n2 - 0.5) * 0.55) * smoothstep(0.0, 0.08, uv.y);
  float heat = clamp(body * 1.3 - uv.y * 0.55 + (n - 0.5) * 0.3, 0.0, 1.0);
  vec3 col = mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.48, 0.07), smoothstep(0.05, 0.45, heat));
  col = mix(col, vec3(1.0, 0.86, 0.5), smoothstep(0.55, 0.95, heat));
  float a = clamp(body * 1.6, 0.0, 1.0) * vA;
  gl_FragColor = vec4(col * 2.6 * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function llamasCoche() {
  // lenguas en el marco del coche (morro +X, suelo y = 0): capó, pasos de rueda, bajo el morro y el parabrisas
  const L = [];
  for (let i = 0; i < 7; i++) L.push([1.15 + 0.13 * i, 0.9 - 0.03 * i, -0.62 + 0.2 * i + (rnd(i) - 0.5) * 0.1, 0.38 + 0.2 * rnd(i + 3), 0.85 + 0.55 * rnd(i + 7)]);
  for (const s of [-1, 1]) L.push([1.45, 0.42, s * 0.82, 0.32, 0.7], [2.05, 0.08, s * 0.35, 0.55, 0.75]);
  for (const s of [-1, 1]) L.push([0.72, 1.1, s * 0.32, 0.4, 0.85]);
  L.push([2.15, 0.06, 0.0, 0.7, 0.95], [1.6, 0.95, 0.05, 0.6, 1.35]);
  const n = L.length, base = new THREE.PlaneGeometry(1, 1, 1, 10), g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.getAttribute('position'));
  const aB = new Float32Array(n * 3), aD = new Float32Array(n * 4);
  L.forEach(([x, y, z, w, h], i) => { const p = V(-x, y, -z).add(COCHE); aB.set([p.x, p.y, p.z], i * 3); aD.set([w, h, rnd(i * 9.7) * 10, 0.95], i * 4); });
  g.setAttribute('iBase', new THREE.InstancedBufferAttribute(aB, 3)); g.setAttribute('iDim', new THREE.InstancedBufferAttribute(aD, 4)); g.instanceCount = n;
  const U = { uT: { value: 0 }, uCam: { value: V() }, uK: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: LLAMA_VS, fragmentShader: LLAMA_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 22; scene.add(m);
  for (const [p, k] of [[V(-8.0, 1.25, -3.6), 1.0], [V(-6.2, 1.6, -2.1), 0.45]]) { const l = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.45, 0.14), 0, 14, 2); l.position.copy(p); scene.add(l); CAR_LUZ.push({ l, k, ph: CAR_LUZ.length * 2.3 }); }
  return { m, U };
}

// ------------------------------------------------------------------ el agua del rociador (después de reventar la ampolla)
const NAG = 1400;
function aguaRociador() {
  const pos = new Float32Array(NAG * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xdcefff, transparent: true, opacity: 0.62, depthWrite: false }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 25; scene.add(m);
  const P = []; for (let i = 0; i < NAG; i++) { const th = (i / NAG) * TAU * 7.0 + rnd(i * 3.3) * 0.9; P.push({ th, vh: 1.3 + rnd(i * 1.7) * 2.8, vy: -2.2 + rnd(i * 5.9) * 2.4, ph: rnd(i * 7.1) }); }
  // la cortina fina (cono abierto) para que se lea como un paraguas de agua
  const cono = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 2.3, HEAD.y - 0.05, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xe6f3ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, map: texRayas(256, 64, 40, 'rgba(255,255,255,0.15)', '#ffffff', false) }));
  cono.material.alphaMap = cono.material.map; cono.position.set(HEAD.x, (HEAD.y - 0.05) / 2, HEAD.z); cono.renderOrder = 24; cono.visible = false; scene.add(cono);
  return { m, pos, P, cono };
}
function agua(t) {
  const d = t - TL.pop; AGUA.m.visible = AGUA.cono.visible = d > 0;
  if (d <= 0) return;
  const pos = AGUA.pos, P0 = HEAD.clone().add(V(0, -0.03, 0)), life = 0.75, ramp = cl(d / 0.25);
  for (let i = 0; i < NAG; i++) {
    const p = AGUA.P[i], age = ((d / life + p.ph) % 1) * life, emi = d - age;      // la gota salió en emi (≥ 0)
    let ok = emi >= 0 && rnd(i * 1.13) < ramp;
    const a0 = Math.max(0, age - 0.035), a1 = age, cx = Math.cos(p.th), cz = Math.sin(p.th);
    const pt = a => [P0.x + cx * p.vh * a, P0.y + p.vy * a - 4.9 * a * a, P0.z + cz * p.vh * a];
    const A = pt(a0), B = pt(a1);
    if (B[1] < 0.02 || B[2] > 0.3) ok = false;
    if (B[0] > -8.75 && B[0] < -3.85 && B[2] > -4.55 && B[2] < -2.65 && B[1] < 1.5) ok = false;        // no atraviesa el coche
    if (!ok) { pos.fill(0, i * 6, i * 6 + 6); continue; }
    pos.set(A, i * 6); pos.set(B, i * 6 + 3);
  }
  AGUA.m.geometry.attributes.position.needsUpdate = true;
  AGUA.cono.material.opacity = 0.09 * e2(cl(d / 0.4)); AGUA.cono.material.map.offset.y = -t * 1.7;
}

// ------------------------------------------------------------------ la toma, la manguera, la autobomba y las personas
let TM_CARA = null, TM_DIR = null;
function tomaYManguera() {
  TM = makeToma(R); TM.G.position.copy(TOMA_P); scene.add(TM.G); TM.G.updateMatrixWorld(true);
  const S = TM.salida[1]; TM_CARA = S.cara.clone().add(TOMA_P); TM_DIR = S.dir.clone();
  const rm = makeRacor({ escala: ESC70 }); orientaRacor(rm, TM_CARA, TM_DIR.clone().negate(), Math.PI / 3); scene.add(rm);
  // la salida de la bomba en la trasera de la autobomba: racor de la bomba (mirando a −X) y el de la manguera acoplado
  const pb = makeRacor({ escala: ESC70 }); orientaRacor(pb, BOCA, V(-1, 0, 0), 0); scene.add(pb);
  const pm = makeRacor({ escala: ESC70 }); orientaRacor(pm, BOCA, V(1, 0, 0), Math.PI / 3); scene.add(pm);
  add3(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 20).rotateZ(Math.PI / 2), M.galv, scene, BOCA.x + LARGO70 + 0.0, BOCA.y, BOCA.z);
  // la manguera de 70 mm: de la espiga del racor de la toma, por la acera y el bordillo, hasta la bomba
  const r0 = TM_CARA.clone().addScaledVector(TM_DIR, LARGO70 * 0.72), r1 = TM_CARA.clone().addScaledVector(TM_DIR, LARGO70 + 0.16);
  const pts = [r0, r1, V(3.66, 0.3, 0.72), V(3.85, 0.045, 1.05), V(4.45, 0.045, 1.45), V(4.9, 0.045, 2.45), V(5.2, 0.045, 3.65), V(5.34, 0.045, 4.75),
    V(5.38, 0.046, 5.16), V(5.42, 0.045, 5.27), V(5.46, -0.02, 5.32), V(5.5, -0.095, 5.46), V(5.56, -0.095, 6.0), V(5.62, -0.095, 6.55), V(5.7, 0.05, 7.0),
    V(5.74, 0.45, 7.35), V(5.82, 0.74, 7.53), BOCA.clone().add(V(-LARGO70 * 0.72, 0, 0))];
  const cur = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
  add3(new THREE.TubeGeometry(cur, 300, 0.045, 14, false), M.manguera);
}
async function personas() {
  await R.cargarCuerpos();
  // bombero 1, junto a la toma, con las manos en la manguera detrás del racor; bombero 2 en la bomba
  const b1 = R.bombero({ traje: 'marino', cuerpo: 'hombre' }); b1.G.position.set(4.15, 0, 0.74); scene.add(b1.G); mirar(b1, TM_CARA.x, TM_CARA.z + 0.25);
  b1.posar('sujetar', { manos: V(0, 0.8, 0.5), cabeza: [0, 0.3] }); BOMB.push(b1);
  const b2 = R.bombero({ traje: 'marino', cuerpo: 'hombre_ancho' }); b2.G.position.set(5.55, -0.14, 8.3); scene.add(b2.G); mirar(b2, BOCA.x - 0.1, BOCA.z);
  b2.posar('sujetar', { manos: V(0, 0.95, 0.6), cabeza: [-0.2, 0.15] }); BOMB.push(b2);
  // curiosos lejos, detrás de los cordones (a los dos lados)
  cordon([V(9.7, 0, 0.35), V(9.7, 0, 2.5), V(9.7, 0, 4.65)]);
  cordon([V(-11.2, 0, 0.35), V(-11.2, 0, 2.5), V(-11.2, 0, 4.65)]);
  [[10.5, 1.5, 'movil'], [11.25, 2.75, 'brazos_cruzados'], [12.0, 1.9, 'manos_boca'], [-12.0, 2.1, 'movil'], [-12.8, 3.3, 'manos_bolsillos'], [-13.6, 1.7, 'brazos_cruzados']].forEach(([x, z, po], i) => {
    const c = R.curioso({ seed: 23 + i * 11 }); c.G.position.set(x, 0, z); scene.add(c.G); mirar(c, x > 0 ? 3.5 : -6.0, 0.5); c.posar(po, { cabeza: [0, 0.12] }); CUR.push(c);
  });
}

// ------------------------------------------------------------------ el móvil (de bomberados_humo, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.07;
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
  const scr = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); scr.position.z = 0.0435; G.add(scr);
  const gc = lienzo(64, 128), gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 64, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#000'); gr.addColorStop(1, '#000'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 128);
  const glare = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: new THREE.CanvasTexture(gc) }));
  glare.position.z = 0.0445; glare.renderOrder = 60; G.add(glare);
  G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } });
  return { group: G, tex, x };
}

// ------------------------------------------------------------------ LAS LUPAS: escenas aparte, pintadas a una textura y puestas en un disco delante de la cámara
const LS1 = new THREE.Scene(), LC1 = new THREE.PerspectiveCamera(34, 1, 0.004, 10);
const LS2 = new THREE.Scene(), LC2 = new THREE.PerspectiveCamera(34, 1, 0.02, 60);
const LUPA1 = { cx: 390, cy: 680, r: 225 }, LUPA2 = { cx: 540, cy: 755, r: 235 };
let RT = null, DISCO = null, L1 = {}, L2 = {};
function fondoHumo() {
  const c = lienzo(256, 512), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#1b1715'); gr.addColorStop(0.45, '#2e241d'); gr.addColorStop(0.8, '#6b3415'); gr.addColorStop(1, '#a3511b'); x.fillStyle = gr; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 70; i++) { const px = rnd(i * 3.1) * 256, py = rnd(i * 5.7) * 512, r = 20 + rnd(i * 1.9) * 60, gg = x.createRadialGradient(px, py, 0, px, py, r); gg.addColorStop(0, `rgba(${py > 300 ? '150,70,25' : '70,60,55'},0.25)`); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texHumo() {
  const c = lienzo(256, 256), x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const px = 60 + rnd(i * 2.3) * 136, py = 60 + rnd(i * 4.9) * 136, r = 30 + rnd(i * 7.7) * 50, gg = x.createRadialGradient(px, py, 0, px, py, r); gg.addColorStop(0, 'rgba(255,255,255,0.22)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.fillRect(0, 0, 256, 256); }
  return new THREE.CanvasTexture(c);
}
function texChorro() {             // hilos de agua que corren a lo largo del chorro (se desplazan con el tiempo)
  const c = lienzo(64, 256), x = c.getContext('2d'); x.fillStyle = '#3c3c3c'; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 44; i++) { const px = rnd(i * 3.3) * 64, py = rnd(i * 7.1) * 256, w = 2 + rnd(i * 1.7) * 5, h = 30 + rnd(i * 5.9) * 110; x.fillStyle = `rgba(255,255,255,${0.45 + 0.55 * rnd(i * 2.2)})`; x.fillRect(px, py, w, h); x.fillRect(px, py - 256, w, h); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function buildLupas() {
  RT = new THREE.WebGLRenderTarget(Math.round(640 * PRX), Math.round(640 * PRX), { type: THREE.HalfFloatType, samples: 4 });
  DISCO = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ map: RT.texture, toneMapped: true, fog: false, transparent: true, depthTest: false, depthWrite: false }));
  DISCO.renderOrder = 1e6; DISCO.visible = false; DISCO.frustumCulled = false; cam.add(DISCO);
  // --- 1 · el rociador del techo del garaje, con humo y el resplandor del fuego debajo
  LS1.environment = scene.environment; LS1.environmentRotation.copy(scene.environmentRotation); LS1.environmentIntensity = 0.3;
  LS1.background = fondoHumo();
  const techo = add3(new THREE.PlaneGeometry(1.4, 1.4).rotateX(Math.PI / 2), R.pbr('hormigon', { color: 0x5d554e, rough: 0.95 }), LS1, 0, 0.19, 0);
  add3(new THREE.CylinderGeometry(0.0213, 0.0213, 3.0, 40).rotateZ(Math.PI / 2), M.tuboRojo, LS1, 0, 0.075, 0);
  add3(new THREE.CylinderGeometry(0.0262, 0.0262, 0.056, 36).rotateZ(Math.PI / 2), M.tuboRojo, LS1, 0, 0.075, 0);
  add3(new THREE.CylinderGeometry(0.0178, 0.0178, 0.04, 30), M.tuboRojo, LS1, 0, 0.047, 0);
  add3(new THREE.CylinderGeometry(0.0158, 0.0178, 0.012, 6), M.tuboRojo, LS1, 0, 0.031, 0);
  add3(new THREE.CylinderGeometry(0.003, 0.003, 0.1, 10), M.galv, LS1, 0.13, 0.14, 0);
  add3(new THREE.TorusGeometry(0.0232, 0.0026, 8, 36).rotateY(Math.PI / 2), M.galv, LS1, 0.13, 0.075, 0);
  techo.castShadow = false;
  const ro = makeRociador({ sombras: true }); ro.G.position.y = 0.012; LS1.add(ro.G); L1.ro = ro;
  LS1.add(new THREE.HemisphereLight(0x8a7a70, 0x5a2a10, 0.6));
  const key = new THREE.DirectionalLight(0xffeedd, 1.6); key.position.set(0.35, 0.12, 0.6); LS1.add(key);
  const rim = new THREE.DirectionalLight(0xff9a50, 1.4); rim.position.set(-0.5, -0.35, -0.4); LS1.add(rim);
  L1.luz = new THREE.PointLight(0xff6a1a, 0.3, 3, 2); L1.luz.position.set(0.04, -0.22, 0.1); LS1.add(L1.luz);
  // humo que pasa por detrás
  const th = texHumo(); L1.humo = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.35), new THREE.MeshBasicMaterial({ color: 0x5c524b, transparent: true, opacity: 0.55, depthWrite: false, map: th, alphaMap: th })); m.position.set(0, 0, -0.18 - i * 0.05); LS1.add(m); L1.humo.push(m); }
  // al reventar: trozos de vidrio, gotas del líquido, la tapa que cae, el chorro, la sábana de agua y las gotas
  L1.trozos = [];
  const yA = ro.G.position.y + ro.Y.ampolla;
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Shape(), a = 0.0012 + rnd(i * 3.1) * 0.0022; s.moveTo(0, a); s.lineTo(a * 0.8, -a * 0.6); s.lineTo(-a * 0.7, -a * 0.5); s.closePath();
    const mm = ro.vidrio.clone(); mm.side = THREE.DoubleSide; const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mm); m.visible = false; LS1.add(m);
    const tt = rnd(i * 7.7) * TAU, el = -0.9 + rnd(i * 5.3) * 1.2, v = 0.12 + rnd(i * 2.9) * 0.2;
    L1.trozos.push({ m, v: V(Math.cos(tt) * Math.cos(el) * v, Math.sin(el) * v, Math.sin(tt) * Math.cos(el) * v), w: V(rnd(i) * 40, rnd(i + 9) * 40, rnd(i + 4) * 40), p0: V((rnd(i * 1.3) - 0.5) * 0.004, yA + (rnd(i * 4.1) - 0.5) * 0.016, (rnd(i * 6.1) - 0.5) * 0.004) });
  }
  const gm = new THREE.MeshStandardMaterial({ color: 0xffd81f, emissive: 0xffc400, emissiveIntensity: 0.3, roughness: 0.1, transparent: true, opacity: 0.85 });
  L1.gotasA = []; for (let i = 0; i < 12; i++) { const m = add3(new THREE.SphereGeometry(0.0006 + rnd(i * 8.1) * 0.0005, 8, 6), gm, LS1); m.visible = false; const tt = rnd(i * 2.2) * TAU, v = 0.08 + rnd(i * 3.7) * 0.12; L1.gotasA.push({ m, v: V(Math.cos(tt) * v, -0.02 - rnd(i) * 0.08, Math.sin(tt) * v) }); }
  // el agua sin luz propia (blanca azulada, como se ve el agua a contraluz): si la ilumina el fuego sale rosa y parece plástico
  const aguaM = new THREE.MeshBasicMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.6, depthWrite: false, fog: false });
  const chorroM = new THREE.MeshBasicMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.9, depthWrite: false, fog: false, side: THREE.DoubleSide, alphaMap: texChorro() });
  L1.chorro = add3(new THREE.CylinderGeometry(0.003, 0.004, 0.0364, 20, 1, true), chorroM, LS1, 0, 0.012 - 0.0032 - 0.0182, 0); L1.chorro.visible = false;
  L1.sabana = add3(new THREE.CylinderGeometry(0.0128, 0.11, 0.045, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0xeaf5ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, map: texRayas(256, 64, 48, 'rgba(255,255,255,0.05)', '#ffffff', false) }), LS1, 0, 0.012 - 0.0405 - 0.0225, 0, false);
  L1.sabana.material.alphaMap = L1.sabana.material.map; L1.sabana.visible = false;
  L1.NG = 260; L1.gotas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.00055, 0.00055, 1, 5), aguaM, L1.NG); L1.gotas.frustumCulled = false; L1.gotas.visible = false; LS1.add(L1.gotas);
  // --- 2 · la toma de la columna seca en la fachada (de día)
  LS2.environment = scene.environment; LS2.environmentRotation.copy(scene.environmentRotation); LS2.environmentIntensity = 0.9;
  LS2.background = new THREE.Color(0x9fb3c4);
  const sol = new THREE.DirectionalLight(E.sol.color, E.sol.intensity); sol.position.copy(E.dir).multiplyScalar(6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  const sc = sol.shadow.camera; sc.left = sc.bottom = -1.4; sc.right = sc.top = 1.4; sc.near = 0.5; sc.far = 14; sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.01; LS2.add(sol); LS2.add(sol.target); sol.target.position.set(0, 0.9, 0);
  const tx0 = -TOMA_W / 2 - TOMA_F, tx1 = TOMA_W / 2 + TOMA_F, ty0 = 0.95 - TOMA_H / 2 - TOMA_F, ty1 = 0.95 + TOMA_H / 2 + TOMA_F;
  const gw = []; muro(-2.2, 2.2, 0, 3.2, -0.3, 0, [{ x0: tx0, x1: tx1, y0: ty0, y1: ty1 }], gw);
  const mw = new THREE.Mesh(R.uvMundo(mergeGeometries(gw), 1.1), M.piedra); mw.receiveShadow = mw.castShadow = true; LS2.add(mw);
  const ac = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(4.4, 2.6).rotateX(-Math.PI / 2).translate(0, 0, 1.3), 1.2), M.acera); ac.receiveShadow = true; LS2.add(ac);
  const t2 = makeToma(R); t2.G.position.set(0, 0.95, 0); LS2.add(t2.G);
  const S = t2.salida[1], cara = S.cara.clone().add(V(0, 0.95, 0)), dir = S.dir.clone();
  L2.rm = makeRacor({ escala: ESC70, brillo: true }); orientaRacor(L2.rm, cara, dir.clone().negate(), Math.PI / 3); LS2.add(L2.rm); L2.cara = cara; L2.dir = dir;
  const pts = [cara.clone().addScaledVector(dir, LARGO70 * 0.72), cara.clone().addScaledVector(dir, LARGO70 + 0.16), V(0.16, 0.3, 0.72), V(0.35, 0.045, 1.05), V(0.95, 0.045, 1.45), V(1.4, 0.045, 2.45)];
  add3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3), 120, 0.045, 14, false), M.manguera, LS2);
}
function ponDisco(L, r) {
  const d = 1.0, hh = d * Math.tan(cam.fov * Math.PI / 360), ww = hh * cam.aspect;
  DISCO.position.set((L.cx / W2 * 2 - 1) * ww, (1 - L.cy / H2 * 2) * hh, -d);
  const s = r / (H2 / 2) * hh; DISCO.scale.set(s, s, 1); DISCO.quaternion.identity();
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _d = new THREE.Object3D();
function animaLupa1(t) {
  const d = t - TL.pop, roto = d > 0, ro = L1.ro;
  // la cámara gira despacio, siempre casi de través al tubo (si mirase a lo largo de él, el tubo rojo saldría de punta)
  const sh = roto ? 0.0016 * Math.exp(-d / 0.1) * Math.sin(d * 95) : 0, ang = t < 16 ? 0.30 + 0.03 * t : 0.42 + 0.035 * (t - T.y6);
  LC1.position.set(Math.sin(ang) * 0.125, -0.016 + sh, Math.cos(ang) * 0.125); LC1.lookAt(sh * 0.5, -0.004 + sh, 0); LC1.updateProjectionMatrix();
  const Tn = Tc(t), kb = cl(1 - (Tn - 44) / 33);                       // la burbuja encoge: el líquido se dilata
  ro.burbuja.scale.setScalar(Math.max(0.001, kb)); ro.burbuja.visible = kb > 0.04 && !roto;
  ro.ampolla.visible = !roto; ro.vidrio.emissiveIntensity = 0.25 + 0.35 * cl((Tn - 62) / 17);
  L1.luz.intensity = 0.32 * (0.82 + 0.12 * Math.sin(t * 9.3) + 0.06 * Math.sin(t * 23.1));
  L1.humo.forEach((m, i) => { m.position.x = ((t * (0.012 + i * 0.004) + i * 0.13) % 0.6) - 0.3; m.position.y = 0.0 + 0.03 * Math.sin(i * 2.1 + t * 0.3); m.lookAt(LC1.position); });
  // reventar
  L1.trozos.forEach(o => { o.m.visible = roto && d < 0.9; if (!o.m.visible) return; o.m.position.copy(o.p0).addScaledVector(o.v, d).add(V(0, -4.9 * d * d, 0)); o.m.rotation.set(o.w.x * d, o.w.y * d, o.w.z * d); });
  L1.gotasA.forEach(o => { o.m.visible = roto && d < 0.7; if (!o.m.visible) return; o.m.position.set(0, 0.012 + ro.Y.ampolla, 0).addScaledVector(o.v, d).add(V(0, -4.9 * d * d, 0)); });
  const tc = Math.max(0, d - 0.02); ro.tapa.position.set(0.003 * tc * 20, -0.0016 - (roto ? 1.6 * tc * tc * 9.8 / 2 + 0.05 * tc : 0), 0); ro.tapa.rotation.set(roto ? tc * 30 : 0, 0, roto ? tc * 18 : 0);
  ro.tapa.visible = !roto || d < 0.4;
  const ka = cl(d / 0.06);
  L1.chorro.visible = L1.sabana.visible = L1.gotas.visible = roto;
  if (!roto) return;
  L1.chorro.scale.set(1, ka, 1); L1.chorro.position.y = 0.012 - 0.0032 - 0.0182 * ka; L1.chorro.material.alphaMap.offset.y = t * 9;
  L1.sabana.scale.set(mx(0.3, 1, ka), 1, mx(0.3, 1, ka)); L1.sabana.material.opacity = 0.42 * ka; L1.sabana.material.map.offset.y = -t * 6;
  const y0 = 0.012 - 0.0405;
  for (let i = 0; i < L1.NG; i++) {
    const th = rnd(i * 2.7) * TAU, v = 1.6 + rnd(i * 4.3) * 1.6, vy = -1.4 + rnd(i * 6.1) * 1.3, per = 0.06, age = ((d / per + rnd(i * 9.9)) % 1) * per;
    const r0 = 0.013, p = V(Math.cos(th) * (r0 + v * age), y0 + vy * age - 4.9 * age * age, Math.sin(th) * (r0 + v * age));
    const vel = V(Math.cos(th) * v, vy - 9.8 * age, Math.sin(th) * v), L = cl(vel.length() * 0.006, 0.003, 0.014) * ka * (age < d ? 1 : 0);
    _d.position.copy(p); _d.quaternion.setFromUnitVectors(UP, vel.normalize()); _d.scale.set(1, Math.max(1e-5, L), 1); _d.updateMatrix(); L1.gotas.setMatrixAt(i, _d.matrix);
  }
  L1.gotas.instanceMatrix.needsUpdate = true;
}
function animaLupa2(t) {
  const u = t - T.racores, ang = 0.5 - 0.05 * u, dist = 1.12;
  LC2.position.set(0.03 + Math.sin(ang) * dist, 1.12 + 0.02 * u, Math.cos(ang) * dist); LC2.lookAt(0.03, 0.9, 0.04); LC2.updateProjectionMatrix();
  // las garras del racor de la manguera se iluminan al decir «racores» y al decir la norma
  const gl = Math.exp(-Math.pow((t - T.racores - 0.25) / 0.25, 2)) + Math.exp(-Math.pow((t - T.veintitres - 0.2) / 0.25, 2));
  if (L2.rm.userData.garraM && L2.rm.userData.garraM.emissive) L2.rm.userData.garraM.emissiveIntensity = 0.55 * gl;
}
function lupaActiva(t) {
  if (window.SIN_TEXTOS && !window.COVER_LUPA) return null;     // la portada sí lleva la lupa de la ampolla (sin rótulos)
  const a1 = Math.max(win(t, T.rociador - 0.1, T.columna - 0.3), win(t, T.y6 - 0.05, TL.ph0 + 0.25)), a2 = win(t, T.racores - 0.15, T.y6 - 0.1);
  if (a1 > 0.01) { const s0 = t < T.columna ? bk(pr(t, T.rociador - 0.1, 0.45)) * (1 - e2(pr(t, T.columna - 0.6, 0.3))) : bk(pr(t, T.y6 - 0.05, 0.45)) * (1 - e2(pr(t, TL.ph0 - 0.05, 0.3))); return { n: 1, a: a1, s0, L: LUPA1 }; }
  if (a2 > 0.01) { const s0 = bk(pr(t, T.racores - 0.15, 0.45)) * (1 - e2(pr(t, T.y6 - 0.4, 0.3))); return { n: 2, a: a2, s0, L: LUPA2 }; }
  return null;
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 46, sombraRes: 3072 });
  const quiero = 0.55, az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;       // el sol de frente y algo a la derecha
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(0, 9, 3));
  scene.fog = new THREE.FogExp2(0xc7cfd6, 0.0032);
  materiales();
  edificio();
  vecino(-34, XB0, 6, M.revoco, [-31.8, -28.6, -25.4, -22.2, -19.0, -15.8, -12.6], 11);
  vecino(XB1, 32, 5, M.revoco2, [12.6, 15.7, 18.8, 21.9, 25.0, 28.1], 29);
  calle();
  garaje();
  await coches();
  for (const [x, z] of [[-15.5, 4.7], [16.0, 4.7]]) { try { const l = await R.objeto('street_lamp_01'); l.position.set(x, 0, z); l.rotation.y = Math.PI; scene.add(l); } catch (e) { } }
  tomaYManguera();
  AB = R.autobomba({ luces: true }); AB.position.copy(AB_POS); scene.add(AB);
  await personas();
  LL = llamasCoche();
  AGUA = aguaRociador();
  F = makeFuegoCasa(R, { scene, renderer, huecos: [{ nombre: 'garaje', centro: V((GAR.x0 + GAR.x1) / 2, GAR.y1 / 2, 0), normal: V(0, 0, 1), w: GAR.x1 - GAR.x0, h: GAR.y1, tipo: 'puerta', suelo: 0, techo: GAR.y1, fondo: 8, ancho: 6.5 }],
    viento: V(-1.0, 0, 0.25), seed: 7, humo: 1, tejado: { alero: TOP + 1.15, cumbrera: TOP + 1.6, vuelo: 0.4 }, planta: { x0: XB0, x1: XB1, z0: ZB, z1: 0 }, resVol: 0.5 });
  buildLupas();
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {}, KEYS = [], HELP = {};
function setupTimes() {
  T = { ...CUE, end: END };
  TL.pop = T.setenta6 + 0.05;                                   // la ampolla revienta al decir «79»
  TL.t67 = T.amarilla2 + 0.45;                                  // el termómetro pasa por 67 °C (y no pasa nada)
  TL.ph0 = T.compite - 0.45;                                    // el móvil sube
  TL.tap = [T.compite + 0.5, mx(T.opositores, T.espana, 0.76), T.espana + 0.72];   // toques en la respuesta buena
  TL.sl = [T.opositores + 0.18, T.espana + 0.08];               // las pantallas que entran (dentro del móvil)
  TL.placa = T.demuestra - 0.15;
  HELP = { V, T, TL };
  KEYS = keysCamara(T, V);
}
// la temperatura del termómetro
function Tc(t) {
  if (t < T.columna) return mx(36, 52, e2(pr(t, T.grados1 - 0.2, T.columna - T.grados1)));
  if (t < TL.t67) return mx(52, 67, e2(pr(t, T.y6 + 0.25, TL.t67 - T.y6 - 0.25)));
  if (t < T.c6) return mx(67, 71, e2(pr(t, TL.t67, T.c6 - TL.t67)));
  if (t < TL.pop) return mx(71, 79, Math.pow(pr(t, T.c6, TL.pop - T.c6), 1.4));
  return mx(79, 70, e2(pr(t, TL.pop + 0.35, 2.6)));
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

// ------------------------------------------------------------------ el móvil: entra desde abajo y queda ENTERO (58 % del alto); con la marca, más pequeño
function colocarMovil(t) {
  const vis = t > TL.ph0 - 0.25;
  PH.group.visible = VELO.visible = vis; if (!vis) return;
  const kin = e3(pr(t, TL.ph0, 0.75)), kfin = e3(pr(t, TL.placa, 0.6)), kv = e2(pr(t, TL.ph0 - 0.25, 0.8));
  const tf = Math.tan(cam.fov * Math.PI / 360), frac = mx(0.58, 0.4, kfin), ys = mx(1010, 1232, kfin);
  const hPh = PH_H * PH_S, d = hPh / (frac * 2 * tf), fh = 2 * d * tf;
  const yT = (960 - ys) / 1920 * fh;
  PH.group.position.set(0, mx(-(fh / 2 + hPh * 0.62), yT, kin), -d);
  const dr = Math.sin(t * 0.9) * 0.022 * (1 - kfin);
  PH.group.rotation.set(mx(-0.4, 0.035, kin) + dr * 0.5, mx(0.5, -0.075, kin) * (1 - 0.8 * kfin) + dr, mx(0.1, 0, kin));
  const hv = 2 * 0.9 * tf * 1.15; VELO.scale.set(hv * W2 / H2 * 1.15, hv, 1); VELO.material.opacity = 0.64 * kv;
}

// ------------------------------------------------------------------ la pantalla del móvil (la app BOMBERADOS por dentro)
const PREG = [
  { q: 'Según la UNE EN 12259-1 un rociador de ampolla de color amarillo está tarado a:', ops: ['93 °C', '67 °C', '79 °C', '98 °C'], ok: 2 },
  { q: 'La columna seca estará provista de llaves de seccionamiento:', ops: ['Cada cuatro plantas', 'Cada ocho plantas', 'En plantas pares hasta la octava, y en todas a partir de esta', 'Todas son correctas'], ok: 0 },
  { q: 'Los racores de la columna seca se ajustarán a las características establecidas:', ops: ['UNE 23091', 'UNE 23500', 'UNE 23400', 'UNE 23541 a 23544, según el diámetro'], ok: 2 },
];
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function preguntaApp(x, i, ox, t, luz) {
  const P = PREG[i], W = SCR_W, ok = t > TL.tap[i] + 0.05, kok = bk(pr(t, TL.tap[i] + 0.05, 0.3));
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#0d0e11'; x.fillRect(0, 140, W, SCR_H - 140);
  x.fillStyle = 'rgba(255,255,255,0.05)'; for (let a = 12; a < W; a += 26) for (let b = 152; b < SCR_H; b += 26) x.fillRect(a, b, 2, 2);
  rrx(x, 28, 162, 352, 48, 24); x.lineWidth = 3; x.strokeStyle = '#FF7A1A'; x.stroke(); T2(x, 'TEST · INSTALACIONES PCI', 204, 197, 30, '#FF9A4A');
  T2(x, `${i + 1}/3`, W - 32, 197, 34, 'rgba(255,255,255,0.7)', 'right');
  for (let k = 0; k < 3; k++) { rrx(x, 28 + k * 186, 226, 172, 8, 4); x.fillStyle = k <= i ? '#FF7A1A' : 'rgba(255,255,255,0.15)'; x.fill(); }
  x.font = '800 36px Inter'; const L = envolver(x, P.q, W - 100);
  rrx(x, 28, 256, W - 56, 44 + L.length * 46, 26); x.fillStyle = 'rgba(21,22,26,0.96)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.13)'; x.stroke();
  L.forEach((s, k) => T2(x, s, 50, 300 + k * 46, 36, '#EEF2F6', 'left', 'Inter', 800));
  const y0 = 256 + 44 + L.length * 46 + 22, OPY = k => y0 + k * 132;
  P.ops.forEach((s, k) => {
    const y = OPY(k), bien = ok && k === P.ok, apag = ok && k !== P.ok;
    x.save(); x.globalAlpha = apag ? 0.42 : 1;
    if (bien) { x.translate(W / 2, y + 58); x.scale(0.94 + 0.06 * kok, 0.94 + 0.06 * kok); x.translate(-W / 2, -y - 58); }
    rrx(x, 28, y, W - 56, 116, 24); x.fillStyle = bien ? 'rgba(52,211,153,0.2)' : 'rgba(21,22,26,0.96)'; x.fill();
    x.lineWidth = bien ? 5 : 3; x.strokeStyle = bien ? '#34D399' : 'rgba(255,255,255,0.16)'; x.stroke();
    x.beginPath(); x.arc(84, y + 58, 30, 0, 7); x.fillStyle = bien ? '#34D399' : 'rgba(255,255,255,0.1)'; x.fill();
    if (bien) { x.strokeStyle = '#06140c'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(70, y + 59); x.lineTo(80, y + 70); x.lineTo(99, y + 47); x.stroke(); }
    else T2(x, 'ABCD'[k], 84, y + 73, 42, '#FFFFFF');
    const S = s.toUpperCase(); x.font = '400 50px Bebas';
    if (x.measureText(S).width <= W - 190) T2(x, S, 132, y + 58 + 18, 50, '#FFFFFF', 'left');
    else { x.font = '400 40px Bebas'; envolver(x, S, W - 190).slice(0, 2).forEach((l, j) => T2(x, l, 132, y + 58 + 14 + (j - 0.5) * 40, 40, '#FFFFFF', 'left')); }
    x.restore();
  });
  if (ok) { x.save(); x.globalAlpha = cl(kok); T2(x, '¡CORRECTO!', W / 2, OPY(3) + 196, 58, '#34D399'); x.restore(); }
  const kt = pr(t, TL.tap[i] - 0.1, 0.5);
  if (kt > 0 && kt < 1) { const X = W * 0.62, Y = OPY(P.ok) + 58;
    x.beginPath(); x.arc(X, Y, 22 + 70 * kt, 0, 7); x.fillStyle = `rgba(255,122,26,${0.45 * (1 - kt)})`; x.fill();
    x.beginPath(); x.arc(X, Y, 24, 0, 7); x.fillStyle = `rgba(255,255,255,${0.8 * (1 - sm(0.4, 1, kt))})`; x.fill(); }
  x.restore();
  if (luz < 1) { x.fillStyle = `rgba(0,0,0,${0.75 * (1 - luz)})`; x.fillRect(ox, 140, W, SCR_H - 140); }
}
function pintarPantalla(t) {
  const x = PH.x, W = SCR_W, s1 = e3(pr(t, TL.sl[0], 0.4)), s2 = e3(pr(t, TL.sl[1], 0.4));
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#0d0e11'; x.fillRect(0, 0, W, SCR_H);
  if (s1 < 1) preguntaApp(x, 0, -W * 0.3 * s1, t, 1 - s1);
  if (s1 > 0 && s2 < 1) { if (s1 < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(W * (1 - s1) - 18, 140, 18, SCR_H); } preguntaApp(x, 1, W * (1 - s1) - W * 0.3 * s2, t, 1 - s2); }
  if (s2 > 0) { if (s2 < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(W * (1 - s2) - 18, 140, 18, SCR_H); } preguntaApp(x, 2, W * (1 - s2), t, 1); }
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, W, 140);
  T2(x, '9:41', 44, 36, 24, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(W - 120 + i * 10, 33 - i * 4, 7, 7 + i * 4);
  rrx(x, W - 72, 18, 40, 20, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(W - 69, 21, 29, 14);
  T2(x, 'BOMBERADOS', 36, 112, 50, '#fff', 'left');
  x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 3; i++) x.fillRect(W - 76, 80 + i * 12, 38, 4);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 138, W, 2);
  PH.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ fotograma
const _m = new THREE.Matrix4();
const fuegoK = t => 1 - 0.5 * sm(TL.pop + 0.2, TL.pop + 5, t);
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  F.set(t, cam, { k: fuegoK });
  const kf = 1 - 0.55 * sm(TL.pop + 0.15, TL.pop + 4, t);
  LL.U.uT.value = t; LL.U.uCam.value.copy(cam.position); LL.U.uK.value = kf;
  const sunI = E.sol.intensity;
  CAR_LUZ.forEach(c => { c.l.intensity = c.k * sunI * 1.1 * kf * (0.78 + 0.14 * Math.sin(t * 11.3 + c.ph) + 0.08 * Math.sin(t * 27.1 + c.ph * 2)); });
  HERO.ampolla.visible = t < TL.pop;
  agua(t);
  colocarMovil(t);
  if (PH.group.visible) pintarPantalla(t);
  DISCO.visible = false;
  cam.updateMatrixWorld(true);
}
function render3D(t) {
  update(t);
  const L = lupaActiva(t);
  if (L) {
    if (L.n === 1) animaLupa1(t); else animaLupa2(t);
    renderer.setRenderTarget(RT); renderer.render(L.n === 1 ? LS1 : LS2, L.n === 1 ? LC1 : LC2); renderer.setRenderTarget(null);
    ponDisco(L.L, (L.L.r - 5) * L.s0); DISCO.visible = L.s0 > 0.02; DISCO.material.opacity = cl(L.a * 1.2);
  }
  renderer.render(scene, cam);
  DISCO.visible = false;
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84', ORANGE2 = '#FF8A3D';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
const pop = (t, t0, d = 0.35) => bk(pr(t, t0, d));
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return null;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
function apoyo(lineas, a, y, px = 50, col = '#FFFFFF') {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); g.font = `400 ${px}px Bebas`;
  const w = Math.max(...lineas.map(s => g.measureText(s).width)) + 64, lh = px * 1.1, h = lineas.length * lh + px * 0.42;
  const s = 0.9 + 0.1 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.8)'; g.fill();
  lineas.forEach((l, i) => txt(l, 0, -h / 2 + px * 0.21 + lh * (i + 0.5) + px * 0.36, px, col, 400, 'center', 'Bebas'));
  g.restore();
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function cruz(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, -13); g.lineTo(13, 13); g.moveTo(13, -13); g.lineTo(-13, 13); g.stroke(); g.restore(); }
function rotulo(a, world, dx, dy, w, h, dibuja, ymax = 1300) {
  if (a <= 0.01 || !world) return null;
  let p = world.isVector3 ? proj(world) : world; if (!p.ok) return null;
  const bx = cl(p.x + dx, w / 2 + 26, W2 - w / 2 - 26), by = cl(p.y + dy, 480 + h / 2, ymax - h / 2);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  if (p.y < 470 && by > p.y) { const s = (470 - p.y) / (by - p.y); p = { x: p.x + (bx - p.x) * s, y: 470 }; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); }
  else { g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke(); }
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  g.translate(bx, by); dibuja(); g.restore(); return { x: bx, y: by };
}
// etiqueta de opción: letra en un círculo + texto (est 0 normal · 1 la buena, en verde con ✓ · 2 apagada · 3 en rojo con ✗)
const OPX = 56;
function medidaOp(texto, est) { g.font = `400 ${OPX}px Bebas`; return g.measureText(texto).width + 120 + (est === 1 || est === 3 ? 64 : 0); }
function cajaOp(letra, texto, est, k = 1) {
  const w = medidaOp(texto, est), h = 86, col = est === 1 ? GREEN2 : est === 3 ? RED2 : GOLD2;
  g.save(); g.scale(k, k); if (est === 2) g.globalAlpha *= 0.38;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = est === 1 ? 'rgba(8,34,18,0.94)' : est === 3 ? 'rgba(44,10,8,0.94)' : 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke();
  const bx = -w / 2 + 46; g.beginPath(); g.arc(bx, 0, 29, 0, 7); g.fillStyle = col; g.fill();
  txt(letra, bx, 18, 50, '#0A0C10', 400, 'center', 'Bebas');
  txt(texto, bx + 44, 20, OPX, '#FFFFFF', 400, 'left', 'Bebas');
  if (est === 1) check(w / 2 - 40, 1, 1.05, GREEN2);
  if (est === 3) cruz(w / 2 - 40, 1, 1.0, RED2);
  g.restore();
}
function etiqueta(texto, col, px = 60) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 70, h = px * 1.42;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return w; }
function pastilla(x, y, texto, col, colT = '#0A0C10', px = 50) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56, h = px * 1.3; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = col; g.fill(); txt(texto, x, y + px * 0.36, px, colT, 400, 'center', 'Bebas'); }

// 1 · ¡FUEGO EN EL GARAJE!
function rotuloFuego(t) {
  const a = win(t, -1, T.rociador - 0.02); if (a <= 0.01) return;
  g.font = '400 60px Bebas'; const w = g.measureText('🔥 FUEGO EN EL GARAJE').width + 70;
  rotulo(a, V(-5.6, 2.55, 0.4), 60, -360, w, 86, () => { const s = pop(t, -0.2, 0.4); g.scale(s, s); etiqueta('🔥 FUEGO EN EL GARAJE', RED2, 60); });
}
// la lupa: el anillo blanco y el hilo hasta lo que enseña
function anillo(L, a, s0, objetivo) {
  if (a <= 0.01 || s0 <= 0.02) return;
  const { cx, cy, r } = L, R2 = r * s0;
  g.save(); g.globalAlpha = cl(a);
  if (objetivo) { const p = proj(objetivo); if (p.ok && p.x > 20 && p.x < 1060 && p.y > 470 && p.y < 1880 && Math.hypot(p.x - cx, p.y - cy) > R2 + 45) {
    const an = Math.atan2(p.y - cy, p.x - cx); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx + Math.cos(an) * R2, cy + Math.sin(an) * R2); g.lineTo(p.x - Math.cos(an) * 19, p.y - Math.sin(an) * 19); g.stroke(); g.beginPath(); g.arc(p.x, p.y, 19, 0, 7); g.stroke(); } }
  g.beginPath(); g.arc(cx, cy, R2, 0, 7); g.lineWidth = 12; g.strokeStyle = '#F4F6F8'; g.stroke();
  g.restore();
}
// el termómetro (a la derecha de la lupa) con las cuatro opciones en sus grados
const TERMO = { x: 1000, y0: 500, y1: 990 };
const yTermo = c => TERMO.y1 - (c - 30) / 80 * (TERMO.y1 - TERMO.y0);
const OPS_T = [['A', '93 °C', 93, 'op93'], ['B', '67 °C', 67, 'op67'], ['C', '79 °C', 79, 'op79'], ['D', '98 °C', 98, 'op98']];
const Y_OP = { 98: 540, 93: 632, 79: 724, 67: 816 };
function termometro(t, a, temp) {
  if (a <= 0.01) return;
  const { x, y0, y1 } = TERMO, s = 0.9 + 0.1 * bk(cl(a * 1.3));
  g.save(); g.globalAlpha = cl(a); g.translate(x, (y0 + y1) / 2); g.scale(s, s); g.translate(-x, -(y0 + y1) / 2);
  rr(x - 36, y0 - 36, 72, y1 - y0 + 60, 36); g.fillStyle = 'rgba(8,10,14,0.85)'; g.fill();
  g.beginPath(); g.arc(x, y1 + 46, 58, 0, 7); g.fill();
  rr(x - 17, y0 - 17, 34, y1 - y0 + 50, 17); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.stroke();
  const ym = yTermo(cl(temp, 30, 110)); rr(x - 9, ym, 18, y1 + 40 - ym, 9); g.fillStyle = RED2; g.fill();
  g.beginPath(); g.arc(x, y1 + 46, 42, 0, 7); g.fillStyle = RED2; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.stroke();
  txt(Math.round(temp) + '°', x + 3, y1 + 46 + 15, 44, '#FFFFFF', 400, 'center', 'Bebas');
  for (const c of [67, 79, 93, 98]) { g.fillStyle = '#FFFFFF'; g.fillRect(x - 32, yTermo(c) - 2.5, 15, 5); }
  g.restore();
}
function opcionesTermo(t) {
  const fin1 = T.columna - 0.3, ini2 = T.y6 - 0.05, fin2 = TL.ph0 + 0.12;
  OPS_T.forEach(([L, s, c, cue], i) => {
    let a = 0, k = 1, est = 0;
    if (t < fin1 + 0.05) { a = win(t, T[cue] - 0.08, fin1); k = pop(t, T[cue] - 0.08); }
    else if (t > ini2 - 0.05) {
      a = win(t, ini2 + i * 0.08, fin2); k = pop(t, ini2 + i * 0.08);
      if (c === 67 && t > TL.t67 - 0.04) { est = t < T.c6 - 0.05 ? 3 : 2; k *= 1 + 0.1 * Math.exp(-Math.pow((t - TL.t67 - 0.08) / 0.1, 2)); }
      if (t > T.c6 - 0.05) { est = c === 79 ? 1 : 2; if (c === 79) k = 1 + 0.12 * Math.exp(-Math.pow((t - T.c6 - 0.05) / 0.12, 2)) + 0.1 * Math.exp(-Math.pow((t - TL.pop - 0.05) / 0.12, 2)); }
    }
    if (a <= 0.01) return;
    const w = medidaOp(s, est), y = Y_OP[c], xr = TERMO.x - 62, xc = xr - w / 2;
    g.save(); g.globalAlpha = cl(a) * (est === 2 ? 0.5 : 1); g.strokeStyle = est === 1 ? GREEN2 : 'rgba(255,255,255,0.8)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(xr, y); g.lineTo(TERMO.x - 34, yTermo(c)); g.stroke(); g.restore();
    g.save(); g.globalAlpha = cl(a); g.translate(xc, y); cajaOp(L, s, est, k); g.restore();
  });
}
// 3–4 · la tubería de la columna seca dibujada subiendo por la fachada, las plantas numeradas y las llaves de las plantas 4 y 8
function tuberia(t) {
  const a = win(t, T.seca - 0.1, T.racores + 0.05); if (a <= 0.01) return;
  const k = e2(pr(t, T.seca - 0.05, 1.9)), ya = TOMA_P.y + 0.6, yTop = mx(ya, TOP - 0.2, k), x = TOMA_P.x, z = 0.1;
  const pts = []; for (let y = ya; y < yTop; y += 0.35) pts.push(proj(V(x, y, z))); pts.push(proj(V(x, yTop, z)));
  const vis = pts.filter(p => p.ok);
  g.save(); g.globalAlpha = cl(a); g.lineCap = 'round'; g.lineJoin = 'round';
  const linea = () => { g.beginPath(); vis.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); };
  g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 26; linea(); g.stroke();
  g.strokeStyle = RED2; g.lineWidth = 15; linea(); g.stroke();
  for (let n = 1; n <= NP; n++) {
    const yn = yP(n), ka = sm(yn + 0.3, yn + 1.5, yTop); if (ka <= 0.01) continue;
    const p = proj(V(x, yn + 1.45, z)), q = proj(V(x, yn, z)); if (!p.ok) continue;
    if (q.y > 470 && q.y < 1900) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(q.x - 26, q.y - 3, 52, 6); }
    if (p.y < 480 || p.y > 1890) continue;
    const llave = (n === 4 || n === 8) && t > T.cuatro + 0.3 + (n === 8 ? 0.16 : 0), kk = llave ? pop(t, T.cuatro + 0.3 + (n === 8 ? 0.16 : 0)) : bk(ka);
    g.save(); g.globalAlpha = cl(a) * cl(ka * 1.5); g.translate(p.x - 82, p.y); g.scale(kk, kk);
    g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fillStyle = llave ? GREEN2 : 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = llave ? '#FFFFFF' : 'rgba(255,255,255,0.8)'; g.stroke();
    txt(String(n), 0, 15, 44, llave ? '#06140c' : '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }
  // las llaves de seccionamiento (cada cuatro plantas)
  for (const n of [4, 8]) {
    const t0 = T.cuatro + 0.3 + (n === 8 ? 0.16 : 0); if (t < t0) continue;      // cuando la tarjeta ya se ha recogido
    const p = proj(V(x, yP(n) + 1.0, z)); if (!p.ok || p.y < 480 || p.y > 1890) continue;
    const s = pop(t, t0, 0.4);
    g.save(); g.globalAlpha = cl(a); g.translate(p.x, p.y); g.scale(s, s);
    g.beginPath(); g.moveTo(-30, -22); g.lineTo(30, 22); g.lineTo(30, -22); g.lineTo(-30, 22); g.closePath(); g.fillStyle = GREEN2; g.fill(); g.lineWidth = 4; g.strokeStyle = '#06140c'; g.stroke();
    g.fillStyle = '#06140c'; g.fillRect(-3, -42, 6, 22); g.fillRect(-18, -46, 36, 7);
    g.restore();
    g.save(); g.globalAlpha = cl(a) * cl(s); g.translate(p.x + 70, p.y); g.font = '400 50px Bebas'; const tx = `LLAVE · PLANTA ${n}`, w = g.measureText(tx).width + 50;
    rr(0, -36, w, 72, 36); g.fillStyle = 'rgba(8,34,18,0.94)'; g.fill(); g.lineWidth = 4; g.strokeStyle = GREEN2; g.stroke(); txt(tx, w / 2, 18, 50, '#FFFFFF', 400, 'center', 'Bebas');
    g.restore();
  }
  g.restore();
}
// las tarjetas de las preguntas (abajo): filas de una o dos líneas
function envolverG(s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (g.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function tarjeta(a, k, titulo, ops, yBase, colapso = 0, buena = -1) {
  if (a <= 0.01) return;
  const W = 960, pad = 28, lh = 64, gap = 12;
  const F2 = ops.map(o => { g.font = '400 54px Bebas'; if (g.measureText(o[1]).width <= W - 250) return { L: [o[1]], px: 54, h: 96 }; g.font = '400 46px Bebas'; return { L: envolverG(o[1], W - 250).slice(0, 2), px: 46, h: 132 }; });
  const fila = i => (colapso > 0 && i !== buena ? 1 - e2(colapso) : 1);
  const hR = F2.reduce((q, f, i) => q + (f.h + gap) * fila(i), 0) - gap;
  const hT = titulo.length * lh, h = pad + hT + 14 + hR + pad;
  g.save(); g.globalAlpha = cl(a); g.translate(540, yBase - h); const s = 0.9 + 0.1 * k; g.translate(0, h / 2); g.scale(s, s); g.translate(0, -h / 2);
  rr(-W / 2, 0, W, h, 34); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.18)'; g.stroke();
  titulo.forEach((l, i) => txt(l, 0, pad + lh * (i + 0.5) + 21, 60, '#FFFFFF', 400, 'center', 'Bebas'));
  let y = pad + hT + 14;
  ops.forEach(([letra, , aop, est], i) => {
    const f = F2[i], fv = fila(i);
    if (aop > 0.01 && fv > 0.01) {
      g.save(); g.globalAlpha = cl(a) * cl(aop) * fv * (est === 2 ? 0.36 : 1);
      const kk = bk(cl(aop * 1.3)); g.translate(0, y + f.h * fv / 2); g.scale(0.9 + 0.1 * kk, (0.9 + 0.1 * kk) * fv);
      const col = est === 1 ? GREEN2 : GOLD2;
      rr(-W / 2 + 22, -f.h / 2, W - 44, f.h, 22); g.fillStyle = est === 1 ? 'rgba(61,220,132,0.2)' : 'rgba(255,255,255,0.06)'; g.fill(); g.lineWidth = est === 1 ? 5 : 3; g.strokeStyle = est === 1 ? GREEN2 : 'rgba(255,255,255,0.2)'; g.stroke();
      g.beginPath(); g.arc(-W / 2 + 76, 0, 31, 0, 7); g.fillStyle = col; g.fill(); txt(letra, -W / 2 + 76, 19, 52, '#0A0C10', 400, 'center', 'Bebas');
      f.L.forEach((l, j) => txt(l, -W / 2 + 126, f.px * 0.36 + (j - (f.L.length - 1) / 2) * f.px * 1.02, f.px, '#FFFFFF', 400, 'left', 'Bebas'));
      if (est === 1) check(W / 2 - 66, 2, 1.15, GREEN2);
      g.restore();
    }
    y += (f.h + gap) * fv;
  });
  g.restore();
}
function tarjetaLlaves(t) {
  const a = win(t, T.plantas3 - 0.35, T.racores - 0.05); if (a <= 0.01) return;
  const ok = t > T.cuatro - 0.05, col = e3(pr(t, T.cuatro - 0.05, 0.4));      // se recoge en seguida: debajo está la llave de la planta 4
  const ops = ['CADA CUATRO PLANTAS', 'CADA OCHO PLANTAS', 'EN PLANTAS PARES HASTA LA OCTAVA, Y EN TODAS A PARTIR DE ESTA', 'TODAS SON CORRECTAS']
    .map((s, i) => ['ABCD'[i], s, pr(t, T.plantas3 - 0.2 + i * 0.16, 0.25), ok ? (i === 0 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.plantas3 - 0.35, 0.45), ['LA COLUMNA SECA ESTARÁ PROVISTA', 'DE LLAVES DE SECCIONAMIENTO:'], ops, 1730, col, 0);
}
function tarjetaRacores(t) {
  const a = win(t, T.racores - 0.12, T.y6 - 0.12); if (a <= 0.01) return;
  const ok = t > T.veintitres - 0.05;
  const ops = ['UNE 23091', 'UNE 23500', 'UNE 23400', 'UNE 23541 A 23544, SEGÚN EL DIÁMETRO'].map((s, i) => ['ABCD'[i], s, pr(t, T.racores - 0.05 + i * 0.13, 0.25), ok ? (i === 2 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.racores - 0.12, 0.45), ['LOS RACORES DE LA COLUMNA SECA', 'SE AJUSTARÁN A:'], ops, 1730);
}
// 7 · la placa BOMBERADOS y la frase de Adrián
function placa(t) {
  const a = pr(t, TL.placa, 0.3); if (a <= 0) return;
  const s = mx(0.6, 1, bk(pr(t, TL.placa, 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, 566); g.scale(s, s);
  g.font = '400 150px Bebas'; const tw = g.measureText('BOMBERADOS').width, pw = tw + 110, ph = 196;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('BOMBERADOS', 0, 54, 150, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  apoyo(['COMPITE CONTRA OPOSITORES DE TODA ESPAÑA', 'Y DEMUESTRA DE QUÉ ESTÁS HECHO.'], pr(t, TL.placa + 0.25, 0.35), 756, 46, '#FFFFFF');
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    rotuloFuego(t);
    // las lupas (el disco lo pinta la escena 3D; aquí el anillo, el hilo y lo que se dice)
    const L = lupaActiva(t);
    if (L && L.n === 1) {
      anillo(LUPA1, L.a, L.s0, HEAD);
      const kp = Math.max(win(t, T.amarilla1 - 0.05, T.columna - 0.3), win(t, T.amarilla2 - 0.05, TL.ph0 + 0.15)) * cl(L.s0 * 1.6);   // se va con la lupa
      if (kp > 0.01) { const sp = pop(t, t < T.columna ? T.amarilla1 - 0.05 : T.amarilla2 - 0.05); g.save(); g.globalAlpha = kp; g.translate(LUPA1.cx, LUPA1.cy + LUPA1.r + 50); g.scale(sp, sp); pastilla(0, 0, 'AMPOLLA AMARILLA', GOLD2, '#141006', 54); g.restore(); }
      // ¡PLOF! al reventar
      const kc = pr(t, TL.pop - 0.02, 0.5);
      if (kc > 0 && kc < 1) { g.save(); g.globalAlpha = (1 - sm(0.5, 1, kc)) * L.a; g.beginPath(); g.arc(LUPA1.cx, LUPA1.cy, LUPA1.r * (0.2 + 0.85 * e2(kc * 1.4)), 0, 7); g.lineWidth = 14 * (1 - kc); g.strokeStyle = '#FFFFFF'; g.stroke(); g.restore(); }
    } else if (L && L.n === 2) {
      anillo(LUPA2, L.a, L.s0, TOMA_P);
      const ok = t > T.veintitres - 0.05, sp = ok ? pop(t, T.veintitres - 0.05) : pop(t, T.racores - 0.1);
      g.save(); g.globalAlpha = L.a; g.translate(LUPA2.cx, LUPA2.cy + LUPA2.r * L.s0 + 50); g.scale(sp, sp);
      pastilla(0, 0, ok ? 'RACORES · UNE 23400 ✓' : 'RACORES', ok ? GREEN2 : GOLD2, ok ? '#06140c' : '#141006', 54); g.restore();
    }
    termometro(t, Math.max(win(t, T.grados1 - 0.1, T.columna - 0.3), win(t, T.y6 - 0.1, TL.ph0 + 0.15)), Tc(t));
    opcionesTermo(t);
    // 3–5 · la columna seca
    rotulo(win(t, T.columna - 0.08, T.plantas3 - 0.25), TOMA_P.clone().add(V(0, 0.6, 0.06)), 230, -300, 380, 86, () => { const s = pop(t, T.columna - 0.08); g.scale(s, s); etiqueta('COLUMNA SECA', RED2, 60); }, 1250);
    tuberia(t);
    tarjetaLlaves(t);
    tarjetaRacores(t);
    // los rótulos grandes (abajo, en TY)
    punchText(['¿A', 'CUÁNTOS', 'GRADOS', 'SALTA?'], ['GRADOS', 'SALTA?'], win(t, -1, T.comenta - 0.1), TY, GOLD2, 104);
    punchText(['💬', 'COMENTA', 'TU', 'LETRA'], ['LETRA'], win(t, T.comenta - 0.1, T.columna - 0.3), TY, GOLD2, 104);
    apoyo(['SEGÚN LA UNE-EN 12259-1'], win(t, T.op93 - 0.1, T.respuesta - 0.12), TY + 140, 40, '#C9D2DC');
    apoyo(['RESPUESTA AL FINAL'], win(t, T.respuesta - 0.12, T.columna - 0.3), TY + 150, 52);
    punchText(['¿Y', 'LA', 'AMPOLLA', 'AMARILLA?'], ['AMARILLA?'], win(t, T.y6 - 0.1, T.setenta6 - 0.1), TY, GOLD2, 104);
    punchText(['LA', 'C:', '79', '°C', '✓'], ['C:', '79', '°C', '✓'], win(t, T.setenta6 - 0.1, TL.ph0 + 0.1), TY, GREEN2, 110);
    placa(t);
  } else if (window.COVER_LUPA) { const L = lupaActiva(t); if (L && L.n === 1) anillo(LUPA1, L.a, L.s0, HEAD); }
  if (window.DBG_MARK) {
    for (const [P, c] of [[HEAD, '#ff0'], [TOMA_P, '#f0f'], [COCHE, '#f80']]) { const p = proj(P); g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; window.COVER_LUPA = true; return window.renderAt(window.COVER_T ?? 4.8); };
window.DBG = { scene, cam, THREE, update, camVec, lookAt, apunta, V, get F() { return F; }, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, get AB() { return AB; }, LS1, LS2, LC1, LC2, proj };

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
  } catch (e) { window.failed = 'rociador: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
