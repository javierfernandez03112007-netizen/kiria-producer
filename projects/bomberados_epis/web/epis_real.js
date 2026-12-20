// «¿Qué nivel de traje?» — EPI (Adrián, ficha «MIÉRCOLES 16» en Notion). SOLO la ficha: tres preguntas de la plataforma
// (el traje para líquidos inflamables → nivel II; el guante de la UNE-EN 60903 con el marcado H → resistente al aceite;
// la UNE-EN 388 → guantes contra riesgos mecánicos) y su frase de venta.
// Exterior y de día: una calle de naves; una cisterna parada pierde líquido por la válvula de descarga (chorro y charco
// que crece), con los rombos de la clase 3 «INFLAMABLE» (sin número ONU ni marcas); la autobomba aparcada a distancia; un
// bombero con el traje de protección puesto (amarillo verdoso, sin bandas) y otro, de uniforme y con guantes de trabajo,
// sujetando un guante aislante; curiosos lejos, detrás del cordón. SIN historia inventada.
//  1 · ALARMA: el chorro y el charco; «¿QUÉ NIVEL DE TRAJE?»;
//  2 · junto al bombero del traje, A · NIVEL I … D · NIVEL IV, cada una al oírla; COMENTA TU LETRA · RESPUESTA AL FINAL;
//  3 · la lupa sobre el guante aislante (el doble triángulo y la H), UNE-EN 60903 y la tarjeta ácido / aceite / ozono / los tres;
//  4 · B · ACEITE ✓;
//  5 · la lupa sobre el guante de trabajo (EN 388: el escudo con el martillo), la tarjeta y C · RIESGOS MECÁNICOS ✓;
//  6 · vuelta al bombero del traje: vuelven las etiquetas y B · NIVEL II ✓ al oír «dos»;
//  7 · el móvil ENTERO con la app BOMBERADOS y estas preguntas dentro, y la placa BOMBERADOS con 11,90 €/MES y la frase.
// Reglas de Javi: sin cortes; UNA cámara que no para (Hermite, camara.js), el móvil entero y no muy cerca; lo que cambia,
// cambia dentro de la pantalla. Cámara a ≥ 2,5 m de las personas. Sin desenfoque, estelas ni brillos. Todo es función de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeGlove } from '../../bomberados_guante/web/guante_obj.js';
import { makeEV } from '../../bomberados_rociador/web/coche_ev.js';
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
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.03, 4000);
scene.add(cam);                                   // el móvil, el velo y el disco de la lupa van colgados de la cámara

// ------------------------------------------------------------------ el mundo (metros). La calle va a lo largo de X.
// Acera cercana z ∈ [0, 3] (y = 0), bordillo, calzada z ∈ [3,2, 13] (y = −0,14), acera de enfrente z ∈ [13,2, 17]; las
// fachadas de las naves en z = 0 (mirando a +Z) y en z = 17 (mirando a −Z).
const YA = -0.14;
const TR = 1.15, TX0 = 0.25, TX1 = 11.25, TYC = 2.25, TZ = 5.75;   // la cisterna (en su marco): virola de x 0,25 a 11,25, eje a 2,25 m, en z = 5,75
const PSI = -0.15;                                                 // parada algo cruzada (8,6°): desde atrás se ve su costado derecho
const aMundo = (x, y, z) => V(x * Math.cos(PSI) + (z - TZ) * Math.sin(PSI), y, -x * Math.sin(PSI) + (z - TZ) * Math.cos(PSI) + TZ);
const dMundo = (x, y, z) => V(x * Math.cos(PSI) + z * Math.sin(PSI), y, -x * Math.sin(PSI) + z * Math.cos(PSI));
const VALV = aMundo(-0.2, 0.9, 6.6), V0 = dMundo(-0.15, 0.05, 1.45), GRAV = 9.81;   // la boca de la válvula (mira al costado derecho) y el chorro al salir
const tCaida = v => (v.y + Math.sqrt(v.y * v.y + 2 * GRAV * (VALV.y - YA))) / GRAV;
const IMP = (() => { const s = tCaida(V0); return V(VALV.x + V0.x * s, YA, VALV.z + V0.z * s); })();
const B1P = V(-25.0, YA, 7.0), B2P = V(-23.0, YA, 8.7), AB_POS = V(-15.5, YA, 11.0);
let E, AB, PH, VELO, B1, B2, GH, HAZM, B1C = V();
const CH = {}, CUR = [];

// ------------------------------------------------------------------ geometría
const add3 = (geo, m, padre = scene, x = 0, y = 0, z = 0, sombra = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
const cajaG = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
function malla(geos, m, uvm, sombra = true) { const g = mergeGeometries(geos); if (uvm) R.uvMundo(g, uvm); const o = new THREE.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; scene.add(o); return o; }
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
    acera: R.pbr('baldosa', { color: 0xd6d2ca }),
    asfalto: R.pbr('asfalto'),
    bordillo: R.pbr('hormigon', { color: 0xbdbab3, rough: 0.85 }),
    zocalo: R.pbr('hormigon', { color: 0xa8a49c, rough: 0.9 }),
    pilastra: R.pbr('fachada2', { color: 0xdad7d0 }),
    chapas: [0xc4c9ce, 0xb0bcc8, 0xd2ccbd, 0x93a7b9, 0xdcdcd7].map(c => R.pbr('chapa', { sinColor: true, color: c, rough: 0.5, metal: 0.35, normal: 0.9 })),
    vidrio: new THREE.MeshPhysicalMaterial({ color: 0x1d252c, metalness: 0.55, roughness: 0.07 }),
    marco: new THREE.MeshStandardMaterial({ color: 0x5d6166, metalness: 0.5, roughness: 0.45 }),
    puerta: new THREE.MeshStandardMaterial({ color: 0x454a50, metalness: 0.4, roughness: 0.5 }),
    cierre: new THREE.MeshStandardMaterial({ color: 0xb7bbbf, metalness: 0.7, roughness: 0.45, map: texRayas(64, 256, 30, '#c9ccd0', '#8f9398') }),
    lineaB: new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    inox: new THREE.MeshStandardMaterial({ color: 0xd2d7dd, metalness: 0.9, roughness: 0.27, envMapIntensity: 1.15 }),
    inox2: new THREE.MeshStandardMaterial({ color: 0xaab0b8, metalness: 0.9, roughness: 0.32 }),
    acero: new THREE.MeshStandardMaterial({ color: 0x5a5e66, metalness: 0.85, roughness: 0.45 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.5 }),
    goma: new THREE.MeshStandardMaterial({ color: 0x0f0f10, roughness: 0.78 }),
    amarillo: new THREE.MeshStandardMaterial({ color: 0xf2c218, roughness: 0.4 }),
    valvula: new THREE.MeshStandardMaterial({ color: 0x3a3f45, metalness: 0.6, roughness: 0.4 }),
    blanco: new THREE.MeshStandardMaterial({ color: 0xd8d9dc, roughness: 0.42, metalness: 0.1 }),
    rojoL: new THREE.MeshStandardMaterial({ color: 0x8a0d08, emissive: 0xff2010, emissiveIntensity: 0.6, roughness: 0.3 }),
  };
  HAZM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.45, 0.05) });
}

// ------------------------------------------------------------------ la calle y las naves
function calle() {
  plano(-180, 180, 0, 3.0, 0, M.acera, 1.2);
  malla([cajaG(-180, 180, YA, 0, 3.0, 3.2), cajaG(-180, 180, YA, 0, 13.0, 13.2)], M.bordillo, 0.8);
  plano(-180, 180, 3.2, 13.0, YA, M.asfalto, 4);
  plano(-180, 180, 13.2, 17.0, 0, M.acera, 1.2);
  const lin = [];
  for (let x = -178; x < 180; x += 7.5) lin.push(cajaG(x, x + 3.2, YA + 0.001, YA + 0.004, 8.04, 8.16));
  lin.push(cajaG(-180, 180, YA + 0.001, YA + 0.004, 3.42, 3.54), cajaG(-180, 180, YA + 0.001, YA + 0.004, 12.66, 12.78));
  malla(lin, M.lineaB, 0, false);
}
function naves() {
  const geo = { zoc: [], pil: [], cor: [], vid: [], cie: [], mar: [], pue: [], ch: M.chapas.map(() => []) };
  const pl = (x0, x1, y0, y1, z, s) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); if (s < 0) g.rotateY(Math.PI); return g.translate((x0 + x1) / 2, (y0 + y1) / 2, z); };
  const zr = (zf, s, a, b) => [Math.min(zf - s * a, zf - s * b), Math.max(zf - s * a, zf - s * b)];   // capa entre a y b metros por detrás de la fachada
  const lado = (zf, s, sem) => {
    let x = -190, i = 0;
    while (x < 190) {
      const w = 20 + Math.floor(rnd(sem + i * 3.1) * 4) * 3, h = 7.0 + Math.floor(rnd(sem + i * 5.7) * 4) * 0.7, x0 = x, x1 = x + w;
      let [a, b] = zr(zf, s, 0.4, 0); geo.zoc.push(cajaG(x0, x1, -0.2, 1.0, a, b));
      [a, b] = zr(zf, s, 0.5, 0.03); geo.ch[(i * 2 + sem) % M.chapas.length].push(cajaG(x0, x1, 1.0, h, a, b));
      [a, b] = zr(zf, s, 0.5, -0.07); geo.cor.push(cajaG(x0 - 0.05, x1 + 0.05, h, h + 0.45, a, b));
      [a, b] = zr(zf, s, 0.5, -0.1); geo.pil.push(cajaG(x1, x1 + 0.45, -0.2, h + 0.6, a, b));
      // puerta seccional con su marco, puerta de paso y franja de ventanas
      const xd = x0 + 2.5 + rnd(sem + i * 1.7) * (w - 10), hd = 4.6;
      geo.cie.push(pl(xd, xd + 5, 0, hd, zf + s * 0.012, s));
      [a, b] = zr(zf, s, 0.05, -0.06);
      geo.mar.push(cajaG(xd - 0.16, xd, 0, hd + 0.16, a, b), cajaG(xd + 5, xd + 5.16, 0, hd + 0.16, a, b), cajaG(xd - 0.16, xd + 5.16, hd, hd + 0.16, a, b));
      const xp = xd + 6.0; if (xp + 1.0 < x1 - 0.5) geo.pue.push(pl(xp, xp + 1.0, 0, 2.1, zf + s * 0.012, s));
      geo.vid.push(pl(x0 + 1.2, x1 - 1.2, h - 2.3, h - 1.3, zf - s * 0.025, s));
      x = x1 + 0.45; i++;
    }
  };
  lado(0, 1, 3); lado(17, -1, 11);
  geo.ch[2].push(cajaG(190, 190.6, -0.2, 9.5, -25, 42));          // el fondo de la calle
  for (const [k, m, u] of [['zoc', M.zocalo, 1.5], ['pil', M.pilastra, 1.5], ['cor', M.pilastra, 1.5], ['vid', M.vidrio, 0], ['cie', M.cierre, 4], ['mar', M.marco, 0], ['pue', M.puerta, 0]])
    if (geo[k].length) malla(geo[k], m, u);
  geo.ch.forEach((l, j) => { if (l.length) malla(l, M.chapas[j], 2.4); });
}
// cordón de cinta de balizamiento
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

// ------------------------------------------------------------------ la cisterna (de pie, de acero inoxidable) y la tractora
function texRombo() {                // clase 3: rojo, llama blanca, «INFLAMABLE» y el 3 (SIN número ONU)
  const S = 512, c = lienzo(S, S), x = c.getContext('2d');
  x.save(); x.translate(S / 2, S / 2); x.rotate(Math.PI / 4);
  const a = S / Math.SQRT2 * 0.985;
  x.fillStyle = '#d0231b'; x.fillRect(-a / 2, -a / 2, a, a);
  x.lineWidth = 8; x.strokeStyle = '#ffffff'; x.strokeRect(-a / 2 + 17, -a / 2 + 17, a - 34, a - 34);
  x.restore();
  x.save(); x.translate(256, 172); x.scale(1.22, 1.22); x.fillStyle = '#ffffff';
  x.beginPath(); x.moveTo(0, -62); x.bezierCurveTo(30, -25, 50, 0, 32, 40); x.bezierCurveTo(20, 60, -20, 60, -32, 40);
  x.bezierCurveTo(-48, 8, -22, -8, -10, -32); x.bezierCurveTo(-4, -10, 4, -8, 0, -62); x.fill();
  x.fillRect(-46, 56, 92, 9); x.restore();
  x.fillStyle = '#ffffff'; x.textAlign = 'center';
  x.font = "800 48px Inter, 'DejaVu Sans', sans-serif"; x.fillText('INFLAMABLE', 256, 322);
  x.font = "800 74px Inter, 'DejaVu Sans', sans-serif"; x.fillText('3', 256, 448);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let TK = null;
function cisterna() {
  TK = new THREE.Group(); TK.position.set(0, 0, TZ); TK.rotation.y = PSI; scene.add(TK);
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z - TZ); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; TK.add(o); return o; };
  const L = TX1 - TX0, XC = (TX0 + TX1) / 2;
  add(new THREE.CylinderGeometry(TR, TR, L, 96, 1, true), M.inox, XC, TYC, TZ, 0, 0, Math.PI / 2);
  for (const [x, s] of [[TX0, 1], [TX1, -1]]) { const c = add(new THREE.SphereGeometry(TR, 64, 24, 0, TAU, 0, Math.PI / 2), M.inox, x, TYC, TZ, 0, 0, s * Math.PI / 2); c.scale.set(1, 0.3, 1); }
  for (const x of [TX0, 1.9, 4.0, 6.1, 8.2, 10.1, TX1]) add(new THREE.TorusGeometry(TR + 0.008, x === TX0 || x === TX1 ? 0.022 : 0.03, 8, 96), M.inox2, x, TYC, TZ, 0, Math.PI / 2, 0);
  for (const x of [2.6, 5.75, 8.9]) { add(new THREE.CylinderGeometry(0.3, 0.32, 0.16, 32), M.inox2, x, TYC + TR + 0.02, TZ); add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 28), M.acero, x, TYC + TR + 0.12, TZ); }
  // bastidor, cunas, ejes, ruedas, guardabarros, protecciones laterales, patas de apoyo, placa del pivote, parachoques
  for (const dz of [-0.45, 0.45]) add(new THREE.BoxGeometry(9.4, 0.2, 0.15), M.negro, 4.7, 0.98, TZ + dz);
  for (const x of [0.9, 4.9, 8.9]) add(new THREE.BoxGeometry(0.16, 0.2, 1.3), M.negro, x, 1.12, TZ);
  for (const x of [1.55, 2.9, 4.25]) {
    add(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 12), M.acero, x, 0.38, TZ, Math.PI / 2, 0, 0);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 36), M.goma, x, 0.38, TZ + s * 0.98, Math.PI / 2, 0, 0);
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.37, 28), M.acero, x, 0.38, TZ + s * 0.98, Math.PI / 2, 0, 0);
    }
  }
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(3.8, 0.04, 0.5), M.negro, 2.9, 1.0, TZ + s * 0.98);
    for (const y of [0.5, 0.8]) add(new THREE.BoxGeometry(3.6, 0.07, 0.04), M.acero, 6.6, y, TZ + s * 1.12);
    for (const x of [5.0, 6.6, 8.2]) { add(new THREE.BoxGeometry(0.05, 0.45, 0.05), M.acero, x, 0.7, TZ + s * 1.1); add(new THREE.BoxGeometry(0.05, 0.05, 0.6), M.acero, x, 0.92, TZ + s * 0.8); }
    add(new THREE.BoxGeometry(0.14, 0.6, 0.14), M.negro, 8.6, 0.58, TZ + s * 0.45); add(new THREE.BoxGeometry(0.3, 0.05, 0.3), M.negro, 8.6, 0.26, TZ + s * 0.45);
  }
  add(new THREE.BoxGeometry(1.9, 0.14, 1.3), M.negro, 10.35, 1.02, TZ);
  add(new THREE.BoxGeometry(0.14, 0.2, 2.4), M.negro, -0.08, 0.52, TZ);
  for (const dz of [-0.45, 0.45]) add(new THREE.BoxGeometry(0.1, 0.36, 0.1), M.negro, -0.05, 0.8, TZ + dz);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.03, 0.1, 0.22), M.rojoL, -0.165, 0.52, TZ + s * 1.0); add(new THREE.BoxGeometry(0.03, 0.08, 0.14), HAZM, -0.165, 0.52, TZ + s * 0.74); }
  // la descarga: bajante, tubo hacia atrás, codo hacia la derecha (+Z), la válvula con la palanca amarilla y la boca
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 20), M.inox2, 0.7, 1.0, TZ);
  add(new THREE.SphereGeometry(0.05, 16, 12), M.inox2, 0.7, 0.9, TZ);
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 20), M.inox2, 0.25, 0.9, TZ, 0, 0, Math.PI / 2);
  add(new THREE.SphereGeometry(0.05, 16, 12), M.inox2, -0.2, 0.9, TZ);
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 20), M.inox2, -0.2, 0.9, TZ + 0.31, Math.PI / 2, 0, 0);
  add(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 24), M.valvula, -0.2, 0.9, 6.43, Math.PI / 2, 0, 0);
  for (const z of [6.37, 6.49]) add(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 24), M.valvula, -0.2, 0.9, z, Math.PI / 2, 0, 0);
  add(new THREE.BoxGeometry(0.035, 0.035, 0.32), M.amarillo, -0.2, 0.995, 6.43, 0, 0.9, 0);
  add(new THREE.CylinderGeometry(0.045, 0.05, 0.11, 20, 1, true), M.inox2, -0.2, 0.9, 6.545, Math.PI / 2, 0, 0);
  // los rombos (detrás y a los dos lados)
  const rm = new THREE.MeshStandardMaterial({ map: texRombo(), alphaTest: 0.5, roughness: 0.45 });
  const r1 = add(new THREE.PlaneGeometry(0.44, 0.44), rm, TX0 - 0.345 - 0.022, TYC, TZ, 0, -Math.PI / 2, 0); r1.castShadow = false;
  add(new THREE.PlaneGeometry(0.44, 0.44), rm, 5.75, TYC, TZ + TR + 0.008).castShadow = false;
  add(new THREE.PlaneGeometry(0.44, 0.44), rm, 5.75, TYC, TZ - TR - 0.008, 0, Math.PI, 0).castShadow = false;
}
function tractora() {                // de bomberados_paneles (makeCab), blanca, de pie y con el morro hacia +X; sin panel naranja
  const G = new THREE.Group(); G.position.set(13.8, YA, 0); G.rotation.y = Math.PI; TK.add(G);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; G.add(m); return m; };
  const crist = new THREE.MeshStandardMaterial({ color: 0x0a0e13, roughness: 0.22, metalness: 0.45 });
  add(new THREE.BoxGeometry(5.6, 0.32, 1.0), M.negro, 2.2, 0.82, 0);
  add(new RoundedBoxGeometry(2.2, 2.55, 2.45, 4, 0.16), M.blanco, 0.45, 2.25, 0);
  add(new RoundedBoxGeometry(1.7, 0.5, 2.3, 3, 0.12), M.blanco, 0.85, 3.7, 0);
  add(new THREE.PlaneGeometry(2.1, 1.05), crist, -0.66, 2.85, 0, 0, -Math.PI / 2, 0);
  for (const s of [-1, 1]) add(new THREE.PlaneGeometry(1.0, 0.8), crist, 0.2, 2.85, s * 1.235, 0, s > 0 ? 0 : Math.PI, 0);
  add(new THREE.BoxGeometry(0.08, 0.95, 1.7), M.negro, -0.67, 1.62, 0);
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.02, 0.04, 1.6), M.acero, -0.715, 1.25 + i * 0.15, 0);
  add(new THREE.BoxGeometry(0.28, 0.42, 2.45), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.6 }), -0.78, 0.78, 0);
  const faro = new THREE.MeshStandardMaterial({ color: 0xeeeeee, emissive: 0xfff4e0, emissiveIntensity: 0.3, roughness: 0.2 });
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.06, 0.16, 0.36), faro, -0.93, 0.95, s * 0.9);
    for (const xa of [0, 3.1, 4.3]) { add(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 30), M.goma, xa, 0.52, s * 1.05, Math.PI / 2, 0, 0); add(new THREE.CylinderGeometry(0.3, 0.3, 0.35, 24), M.acero, xa, 0.52, s * 1.05, Math.PI / 2, 0, 0); }
    add(new THREE.BoxGeometry(0.12, 0.42, 0.06), M.negro, -0.3, 2.55, s * 1.42);
    add(new THREE.BoxGeometry(0.07, 0.1, 0.18), HAZM, -0.93, 0.95, s * 1.15); add(new THREE.BoxGeometry(0.12, 0.08, 0.06), HAZM, -0.3, 2.3, s * 1.45);
    add(new THREE.BoxGeometry(1.9, 0.05, 0.42), M.negro, 3.7, 1.0, s * 1.05);
  }
  add(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 30), M.acero, 3.8, 1.02, 0);
}

// ------------------------------------------------------------------ la fuga: chorro, goteo, salpicaduras y el charco que crece
function texChorro() {             // hilos del líquido a lo largo del chorro (se desplazan con el tiempo)
  const c = lienzo(256, 64), x = c.getContext('2d');
  x.fillStyle = '#f0f0f0'; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 70; i++) { const y = rnd(i * 3.3) * 64, w = 20 + rnd(i * 1.7) * 130, x0 = rnd(i * 5.1) * 256, h = 1 + rnd(i * 2.9) * 3;
    x.fillStyle = rnd(i * 7.7) > 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(150,150,150,0.75)'; x.fillRect(x0, y, w, h); x.fillRect(x0 - 256, y, w, h); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
}
const NS = 44, NRJ = 14, NSP = 44;
const forma = th => 1 + 0.16 * Math.sin(3 * th + 0.7) + 0.09 * Math.sin(5 * th + 2.1) + 0.05 * Math.sin(8 * th + 0.3) + 0.03 * Math.sin(13 * th + 1.1);
const rCharco = t => Math.sqrt(1.3 * 1.3 + 0.3 * Math.max(0, t + 1.5));
function fugaBuild() {
  // el chorro: un tubo propio (radio que adelgaza al caer), que se rehace en cada fotograma
  const n = (NS + 1) * (NRJ + 1), idx = [], uv = new Float32Array(n * 2);
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= NRJ; j++) { const k = i * (NRJ + 1) + j; uv[2 * k] = i / NS; uv[2 * k + 1] = j / NRJ; if (i < NS && j < NRJ) { const b = k + NRJ + 1; idx.push(k, k + 1, b, b, k + 1, b + 1); } }   // (caras hacia fuera)
  const gj = new THREE.BufferGeometry();
  gj.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  gj.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  gj.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gj.setIndex(idx);
  CH.alpha = texChorro();
  CH.mat = new THREE.MeshPhysicalMaterial({ color: 0xf5cf66, emissive: 0x6a4810, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, alphaMap: CH.alpha, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  CH.chorro = new THREE.Mesh(gj, CH.mat); CH.chorro.frustumCulled = false; CH.chorro.renderOrder = 3; scene.add(CH.chorro);
  // salpicaduras en el punto de caída y gotas que caen de la válvula
  const gm = new THREE.MeshStandardMaterial({ color: 0xf0c968, emissive: 0x2a1800, roughness: 0.08, transparent: true, opacity: 0.9 });
  CH.sp = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), gm, NSP); CH.sp.frustumCulled = false; scene.add(CH.sp);
  CH.gotas = [0, 1].map(() => add3(new THREE.SphereGeometry(0.011, 12, 8), gm, scene, 0, 0, 0, false));
  // ondas donde cae
  const om = new THREE.MeshStandardMaterial({ color: 0xf3ead0, roughness: 0.12, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  CH.ondas = [0, 1, 2].map(() => { const m = add3(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2), om.clone(), scene, 0, 0, 0, false); m.receiveShadow = false; return m; });
  // el charco: malla polar con alfa por vértice (el borde se funde), oscuro, liso, con reflejos e iridiscencia de combustible
  const NA = 128, NR = 8, pos = [], col = [], id2 = [];
  pos.push(0, 0, 0); col.push(1, 1, 1, 1);
  for (let k = 1; k <= NR; k++) { const rho = k / NR;
    for (let j = 0; j < NA; j++) { const th = j / NA * TAU, f = forma(th); pos.push(Math.cos(th) * rho * f, 0, Math.sin(th) * rho * f);
      const a = rho < 0.78 ? 1 : 1 - (rho - 0.78) / 0.22; col.push(1, 1, 1, a * a * (3 - 2 * a)); } }
  for (let j = 0; j < NA; j++) id2.push(0, 1 + (j + 1) % NA, 1 + j);
  for (let k = 1; k < NR; k++) for (let j = 0; j < NA; j++) { const a = 1 + (k - 1) * NA + j, b = 1 + (k - 1) * NA + (j + 1) % NA, c2 = a + NA, d = b + NA; id2.push(a, b, c2, b, d, c2); }
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gc.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); gc.setIndex(id2);
  gc.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
  const cm = new THREE.MeshPhysicalMaterial({ color: 0x3d3524, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.6,
    iridescenceThicknessRange: [340, 900], envMapIntensity: 1.6, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  CH.charco = new THREE.Mesh(gc, cm); CH.charco.receiveShadow = true; CH.charco.renderOrder = 1; scene.add(CH.charco);
}
const _P = V(), _T = V(), _N = V(), _B = V(), _X = V(1, 0, 0), _o = new THREE.Object3D();
function fuga(t) {
  // caudal que pulsa un poco: cambia la velocidad de salida y, con ella, dónde cae
  const k = 1 + 0.035 * Math.sin(t * 6.1) + 0.02 * Math.sin(t * 15.3 + 1.0), v = V0.clone().multiplyScalar(k), tf = tCaida(v);
  const P = CH.chorro.geometry.attributes.position, Nn = CH.chorro.geometry.attributes.normal;
  for (let i = 0; i <= NS; i++) {
    const s = tf * i / NS, u = i / NS;
    _P.set(VALV.x + v.x * s, VALV.y + v.y * s - 0.5 * GRAV * s * s, VALV.z + v.z * s);
    _T.set(v.x, v.y - GRAV * s, v.z).normalize(); _N.crossVectors(_T, _X).normalize(); _B.crossVectors(_T, _N);
    const r = mx(0.052, 0.036, u) * (1 + 0.08 * Math.sin(i * 0.9 - t * 23) * u);
    for (let j = 0; j <= NRJ; j++) { const f = j / NRJ * TAU, c = Math.cos(f), sn = Math.sin(f), q = i * (NRJ + 1) + j;
      const nx = _N.x * c + _B.x * sn, ny = _N.y * c + _B.y * sn, nz = _N.z * c + _B.z * sn;
      P.setXYZ(q, _P.x + nx * r, _P.y + ny * r, _P.z + nz * r); Nn.setXYZ(q, nx, ny, nz); }
  }
  P.needsUpdate = Nn.needsUpdate = true;
  CH.alpha.offset.x = -t * 2.2;
  const imp = V(VALV.x + v.x * tf, YA, VALV.z + v.z * tf);
  // salpicaduras (cada gota con su ciclo; cada ciclo, una dirección nueva)
  for (let i = 0; i < NSP; i++) {
    const Pd = 0.42 + 0.3 * rnd(i * 1.37), ph = rnd(i * 4.11) * Pd, cyc = Math.floor((t + ph) / Pd), tau = (t + ph) - cyc * Pd, sd = i * 31 + cyc * 7;
    const an = rnd(sd * 1.1) * TAU, vh = 0.3 + 0.75 * rnd(sd * 2.3), vv = 0.7 + 1.0 * rnd(sd * 3.7), rr2 = 0.008 + 0.012 * rnd(sd * 5.9);
    const y = YA + 0.01 + vv * tau - 0.5 * GRAV * tau * tau;
    _o.position.set(imp.x + Math.cos(an) * vh * tau + (rnd(sd) - 0.5) * 0.03, y, imp.z + Math.sin(an) * vh * tau + 0.15 * tau);
    _o.scale.setScalar(y > YA + 0.004 ? rr2 : 0); _o.updateMatrix(); CH.sp.setMatrixAt(i, _o.matrix);
  }
  CH.sp.instanceMatrix.needsUpdate = true;
  // gotas de la válvula: crecen colgadas debajo y caen
  CH.gotas.forEach((m, i) => {
    const Pd = 0.85, tau = ((t + i * 0.43) % Pd + Pd) % Pd, tg = 0.32;
    const q = aMundo(-0.2 + (i ? 0.03 : -0.025), 0, 6.42 + (i ? 0.03 : -0.02)), x0 = q.x, z0 = q.z, y0 = 0.9 - 0.075 - 0.009;
    if (tau < tg) { m.position.set(x0, y0, z0); m.scale.setScalar(0.35 + 0.65 * tau / tg); }
    else { const s = tau - tg, y = y0 - 0.5 * GRAV * s * s; m.position.set(x0, y, z0); m.scale.setScalar(y > YA + 0.01 ? 1 : 0); }
  });
  // ondas
  CH.ondas.forEach((m, i) => { const ph = ((t * 1.3 + i / 3) % 1 + 1) % 1; m.position.set(imp.x, YA + 0.008, imp.z); m.scale.setScalar(0.06 + 0.62 * ph); m.material.opacity = 0.55 * (1 - ph) * (1 - ph); });
  // el charco crece (el centro se va alejando del punto de caída, hacia la cámara)
  const r = rCharco(t); CH.charco.scale.set(r * 1.3, 1, r * 0.95); CH.charco.position.set(IMP.x - 0.42 * r, YA + 0.006, IMP.z - 0.12 * r);
}

// ------------------------------------------------------------------ personas: los dos bomberos, el guante aislante y los curiosos
async function personas() {
  await R.cargarCuerpos();
  // 1 · con el traje de protección puesto (amarillo verdoso, sin bandas reflectantes, la capucha del mismo color) y el ERA
  B1 = R.bombero({ traje: 0xc2cd3b, bandas: false, verdugo: 0xbfca39, rugoso: 0.6, era: true, guantes: 0x2f5a2c, cuerpo: 'hombre_ancho' });
  B1.G.position.copy(B1P); scene.add(B1.G); mirar(B1, -29.5, 3.6); B1.posar('depie', { cabeza: [0.25, 0.05] });
  B1C = B1.mundo('spine03');
  // 2 · de uniforme, con los guantes de trabajo, sujetando el guante aislante por el puño (la palma y la marca hacia fuera)
  B2 = R.bombero({ traje: 'marino', guantes: 0x232427, cuerpo: 'hombre' });
  B2.G.position.copy(B2P); scene.add(B2.G); mirar(B2, -27.75, 7.2);
  B2.posar('sujetar', { manos: V(0, 1.12, 0.42), ancho: 0.2, cabeza: [0, 0.38] });
  GH = makeGlove({ paso: 0.003 }); GH.set(0.8, 0, 0);
  const puno = s => B2.mundo(`wrist.${s}`).lerp(B2.mundo(`finger3-1.${s}`), 0.55);
  const fL = puno('L'), fR = puno('R'), c = fL.clone().add(fR).multiplyScalar(0.5);
  const X = fL.clone().sub(fR); X.y = 0; X.normalize(); const Z = X.clone().cross(UP);
  GH.G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, UP, Z));
  GH.G.position.copy(c).addScaledVector(UP, -GH.gripL.y); scene.add(GH.G);
  // curiosos lejos, detrás del cordón que corta la calle
  cordon([V(18.8, YA, 3.35), V(18.8, YA, 6.55), V(18.8, YA, 9.75), V(18.8, YA, 12.85)]);
  cordon([V(18.8, 0, 13.45), V(18.8, 0, 15.2), V(18.8, 0, 16.8)]);
  cordon([V(18.8, 0, 0.3), V(18.8, 0, 2.75)]);
  [[20.4, 0, 2.2, 'movil'], [21.3, YA, 3.9, 'brazos_cruzados'], [20.6, YA, 10.2, 'manos_boca'], [22.6, YA, 11.9, 'movil'], [21.8, 0, 14.0, 'manos_bolsillos']].forEach(([x, y, z, po], i) => {
    const cu = R.curioso({ seed: 23 + i * 11 }); cu.G.position.set(x, y, z); scene.add(cu.G); mirar(cu, 6, 6.5); cu.posar(po, { cabeza: [0, 0.1] }); CUR.push(cu);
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
const LS1 = new THREE.Scene(), LC1 = new THREE.PerspectiveCamera(34, 1, 0.01, 10);
const LS2 = new THREE.Scene(), LC2 = new THREE.PerspectiveCamera(34, 1, 0.01, 10);
const LUPA1 = { cx: 318, cy: 800, r: 230 }, LUPA2 = { cx: 318, cy: 800, r: 230 };
let RT = null, DISCO = null;
const L1 = {}, L2 = {};
function texMarcaH() {               // el marcado del guante aislante: doble triángulo, clase, EN 60903 y la categoría H (aceite)
  const W = 1024, H = 512, c = lienzo(W, H), x = c.getContext('2d'), F = "'Inter', 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif";
  const rr2 = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  rr2(10, 92, 290, 328, 16); x.fillStyle = '#f3f0e8'; x.fill();
  x.lineWidth = 9; x.strokeStyle = '#151515'; rr2(31, 113, 248, 286, 8); x.stroke();
  x.fillStyle = '#151515';
  x.beginPath(); x.moveTo(72, 146); x.lineTo(238, 146); x.lineTo(155, 254); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(72, 366); x.lineTo(238, 366); x.lineTo(155, 258); x.closePath(); x.fill();
  rr2(318, 14, 450, 484, 22); x.fillStyle = '#c3171d'; x.fill();
  x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,0.92)'; rr2(334, 30, 418, 452, 14); x.stroke();
  x.fillStyle = '#ffffff'; x.textAlign = 'center';
  const fit = (s, px, wgt, maxW) => { let p = px; x.font = `${wgt} ${p}px ${F}`; while (x.measureText(s).width > maxW && p > 20) { p -= 4; x.font = `${wgt} ${p}px ${F}`; } };
  fit('CLASE 0', 120, 800, 380); x.fillText('CLASE 0', 543, 170);
  fit('1000 V', 104, 800, 380); x.fillText('1000 V', 543, 300);
  fit('EN 60903', 80, 700, 390); x.fillText('EN 60903', 543, 430);
  rr2(790, 60, 224, 392, 20); x.fillStyle = '#f3f0e8'; x.fill();
  x.lineWidth = 9; x.strokeStyle = '#151515'; rr2(806, 76, 192, 360, 12); x.stroke();
  x.fillStyle = '#151515'; x.font = `900 300px ${F}`; x.fillText('H', 902, 366);
  const img = x.getImageData(0, 0, W, H), D = img.data;          // tinta sobre goma: algún poro sin tinta
  for (let n = 0; n < W * H; n++) { if (D[4 * n + 3] === 0) continue; if (rnd(n * 0.37 + 9.1) < 0.006) D[4 * n + 3] = 60; }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function texEN388() {                // el pictograma EN 388 (escudo con martillo), impreso en blanco sobre el dorso
  const W = 256, H = 336, c = lienzo(W, H), x = c.getContext('2d');
  x.strokeStyle = '#f4f4f2'; x.fillStyle = '#f4f4f2'; x.lineJoin = 'round'; x.lineCap = 'round';
  x.lineWidth = 13;
  x.beginPath(); x.moveTo(30, 30); x.quadraticCurveTo(128, 52, 226, 30); x.lineTo(226, 132); x.quadraticCurveTo(222, 214, 128, 262); x.quadraticCurveTo(34, 214, 30, 132); x.closePath(); x.stroke();
  x.save(); x.translate(128, 140); x.rotate(-0.62);
  x.fillRect(-9, -18, 18, 112);                                 // mango
  x.beginPath(); x.roundRect(-52, -58, 104, 42, 8); x.fill();    // cabeza
  x.restore();
  x.font = "800 50px Inter, 'DejaVu Sans', sans-serif"; x.textAlign = 'center'; x.fillText('EN 388', 128, 322);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function texCielo() {               // cielo de día en degradado (equirectangular): nítido a cualquier distancia focal
  const c = lienzo(16, 512), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5e8fcb'); gr.addColorStop(0.3, '#8fb4dd'); gr.addColorStop(0.47, '#cfdbe6'); gr.addColorStop(0.5, '#dde3e7'); gr.addColorStop(1, '#9a9a96');
  x.fillStyle = gr; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function lucesLupa(S, dirLocal) {
  S.environment = scene.environment; S.environmentRotation.copy(scene.environmentRotation); S.environmentIntensity = 0.8;
  const sol = new THREE.DirectionalLight(E.sol.color, E.sol.intensity * 0.9); sol.position.copy(dirLocal).multiplyScalar(4); S.add(sol); S.add(sol.target);
  const rel = new THREE.DirectionalLight(0xdfe8ff, 0.5); rel.position.set(-1.5, 1.2, 2.5); S.add(rel);
}
function buildLupas() {
  RT = new THREE.WebGLRenderTarget(Math.round(640 * PRX), Math.round(640 * PRX), { type: THREE.HalfFloatType, samples: 4 });
  DISCO = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ map: RT.texture, toneMapped: true, fog: false, transparent: true, depthTest: false, depthWrite: false }));
  DISCO.renderOrder = 1e6; DISCO.visible = false; DISCO.frustumCulled = false; cam.add(DISCO);
  const chaq = R.pbr('tela_traje', { color: 0x1f2b3d, rep: [10, 10] }), refl = new THREE.MeshStandardMaterial({ color: 0xd3d64e, roughness: 0.45 });
  // --- 1 · el guante aislante: la palma con el marcado (doble triángulo, EN 60903 y la H); detrás, el chaquetón del bombero
  const sol1 = E.dir.clone().applyQuaternion(GH.G.quaternion.clone().invert());
  lucesLupa(LS1, sol1); LS1.background = new THREE.Color(0x1a2230);
  const g1 = makeGlove({ paso: 0.0016 }); g1.set(0.8, 0, 0); LS1.add(g1.G); L1.g = g1;
  g1.meshes.marca.material.map = texMarcaH(); g1.meshes.marca.material.needsUpdate = true;
  add3(new THREE.PlaneGeometry(3, 3), chaq, LS1, 0, 0.2, -0.42, false);
  add3(new THREE.PlaneGeometry(3, 0.05), refl, LS1, 0, 0.47, -0.415, false);
  // --- 2 · el guante de trabajo del bombero (el dorso con el pictograma EN 388) asomando por la manga del chaquetón
  lucesLupa(LS2, V(0.9, 1.6, -2.2).normalize()); LS2.background = new THREE.Color(0x1a2230);
  const g2 = makeGlove({ color: '#2a2b2f', paso: 0.002 }); g2.set(0.35, 0, 0); LS2.add(g2.G); L2.g = g2;
  const mg = g2.meshes.mano.material; mg.roughness = 0.82; mg.clearcoat = 0.05; mg.sheen = 0.1; mg.needsUpdate = true;
  add3(new THREE.CylinderGeometry(0.076, 0.082, 0.5, 48, 1, true), chaq, LS2, 0, 0.115 - 0.25, 0);
  add3(new THREE.TorusGeometry(0.077, 0.007, 10, 48).rotateX(Math.PI / 2), chaq, LS2, 0, 0.115, 0);
  add3(new THREE.CylinderGeometry(0.0775, 0.078, 0.05, 48, 1, true), refl, LS2, 0, 0.035, 0);
  add3(new THREE.PlaneGeometry(3, 3).rotateY(Math.PI), chaq, LS2, 0, 0.2, 0.5, false);
  g2.G.updateMatrixWorld(true);
  const hit = new THREE.Raycaster(V(0, 0.205, -1), V(0, 0, 1)).intersectObject(g2.meshes.mano, false)[0];
  L2.P = hit ? hit.point.clone() : V(0, 0.205, -0.02);
  const dec = new THREE.Mesh(new DecalGeometry(g2.meshes.mano, L2.P, new THREE.Euler(0, Math.PI, 0), V(0.05, 0.066, 0.03)),
    new THREE.MeshStandardMaterial({ map: texEN388(), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false }));
  LS2.add(dec);
}
function ponDisco(L, r) {
  const d = 1.0, hh = d * Math.tan(cam.fov * Math.PI / 360), ww = hh * cam.aspect;
  DISCO.position.set((L.cx / W2 * 2 - 1) * ww, (1 - L.cy / H2 * 2) * hh, -d);
  const s = r / (H2 / 2) * hh; DISCO.scale.set(s, s, 1); DISCO.quaternion.identity();
}
function animaLupa1(t) {             // del guante entero a la marca del puño (llega al oír «H»)
  const k = e3(pr(t, T.guante - 0.1, Math.max(0.45, T.h - T.guante + 0.05)));
  const P = L1.g.labelLocal, N = L1.g.labelNormal;
  const p0 = V(0.05, 0.25, 0.6), f0 = V(0, 0.19, 0), p1 = P.clone().addScaledVector(N, 0.28).add(V(0, 0.035, 0)), f1 = P.clone().add(V(0, 0.024, 0));
  LC1.position.lerpVectors(p0, p1, k).add(V(Math.sin(t * 0.7) * 0.004, Math.sin(t * 0.53) * 0.002, 0));
  LC1.lookAt(f0.clone().lerp(f1, k));
}
function animaLupa2(t) {             // de la mano al pictograma EN 388 (llega al oír «388»)
  const k = e3(pr(t, T.une - 0.15, Math.max(0.45, T.en388 - T.une + 0.1)));
  const P = L2.P, p0 = V(-0.06, 0.2, -0.55), f0 = V(0, 0.16, 0), p1 = P.clone().add(V(0.004, 0.025, -0.3)), f1 = P.clone().add(V(0, 0.015, 0));
  LC2.position.lerpVectors(p0, p1, k).add(V(Math.sin(t * 0.8) * 0.003, 0, 0));
  LC2.lookAt(f0.clone().lerp(f1, k));
}
function lupaActiva(t) {
  if (window.SIN_TEXTOS && !window.COVER_LUPA) return null;
  const a1 = win(t, T.guante - 0.1, T.une - 0.25), a2 = win(t, T.une - 0.15, T.y6 - 0.1);
  if (a1 > 0.01) { const s0 = bk(pr(t, T.guante - 0.1, 0.45)) * (1 - e2(pr(t, T.une - 0.55, 0.3))); return { n: 1, a: a1, s0, L: LUPA1 }; }
  if (a2 > 0.01) { const s0 = bk(pr(t, T.une - 0.15, 0.45)) * (1 - e2(pr(t, T.y6 - 0.4, 0.3))); return { n: 2, a: a2, s0, L: LUPA2 }; }
  return null;
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 58, sombraRes: 4096 });
  const quiero = Math.atan2(-0.8, -0.6), az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;     // el sol detrás de la cámara, a la izquierda
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(-10, 0, 8));
  scene.fog = new THREE.FogExp2(0xc9d1d8, 0.0042);
  scene.background = texCielo();
  materiales();
  calle();
  naves();
  cisterna();
  tractora();
  for (const [x, z, r] of [[-45, 2.65, Math.PI], [-15, 2.65, Math.PI], [15, 2.65, Math.PI], [45, 2.65, Math.PI], [75, 2.65, Math.PI], [-30, 13.55, 0], [0, 13.55, 0], [30, 13.55, 0], [60, 13.55, 0], [90, 13.55, 0]]) {
    try { const l = await R.objeto('street_lamp_01'); l.position.set(x, 0, z); l.rotation.y = r; scene.add(l); } catch (e) { }
  }
  for (const [n, x, z, r] of [['fire_hydrant', -7.5, 2.55, 0], ['metal_trash_can', -19.0, 2.5, 0.4], ['power_box_01', -4.0, 16.55, Math.PI], ['utility_box_01', 27.0, 0.45, 0]]) {
    try { const o = await R.objeto(n); o.position.set(x, 0, z); o.rotation.y = r; scene.add(o); } catch (e) { }
  }
  try {
    const c1 = makeEV(R, { color: 0x3b4450, hoodAngle: 0, damage: false, shards: false, hazards: false }); c1.G.position.set(-6.0, YA, 12.0); scene.add(c1.G);
    const c2 = makeEV(R, { color: 0xd8dadd, hoodAngle: 0, damage: false, shards: false, hazards: false }); c2.G.position.set(31.0, YA, 4.3); c2.G.rotation.y = Math.PI; scene.add(c2.G);
  } catch (e) { console.log('coches', e); }
  AB = R.autobomba({ luces: true }); AB.position.copy(AB_POS); scene.add(AB);
  fugaBuild();
  await personas();
  buildLupas();
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {}, KEYS = [], HELP = {};
function setupTimes() {
  T = { ...CUE, end: END };
  TL.ph0 = Math.max(T.dos6 + 0.9, T.estudiar - 0.2);            // el móvil sube (después del ✓ del traje)
  TL.placa = T.marca - 0.15;
  const sp = TL.placa - TL.ph0;                                  // tres preguntas dentro del móvil antes de la placa
  TL.tap = [TL.ph0 + 0.17 * sp, TL.ph0 + 0.5 * sp, TL.ph0 + 0.83 * sp];
  TL.sl = [TL.ph0 + 0.33 * sp, TL.ph0 + 0.66 * sp];
  HELP = { V, T, TL };
  KEYS = keysCamara(T, V);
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

// ------------------------------------------------------------------ el móvil: entra desde abajo y queda ENTERO (58 % del alto); con la placa, más pequeño y abajo
function colocarMovil(t) {
  const vis = t > TL.ph0 - 0.25;
  PH.group.visible = VELO.visible = vis; if (!vis) return;
  const kin = e3(pr(t, TL.ph0, 0.75)), kfin = e3(pr(t, TL.placa, 0.6)), kv = e2(pr(t, TL.ph0 - 0.25, 0.8));
  const tf = Math.tan(cam.fov * Math.PI / 360), frac = mx(0.58, 0.34, kfin), ys = mx(1010, 1352, kfin);
  const hPh = PH_H * PH_S, d = hPh / (frac * 2 * tf), fh = 2 * d * tf;
  const yT = (960 - ys) / 1920 * fh;
  PH.group.position.set(0, mx(-(fh / 2 + hPh * 0.62), yT, kin), -d);
  const dr = Math.sin(t * 0.9) * 0.022 * (1 - kfin);
  PH.group.rotation.set(mx(-0.4, 0.035, kin) + dr * 0.5, mx(0.5, -0.075, kin) * (1 - 0.8 * kfin) + dr, mx(0.1, 0, kin));
  const hv = 2 * 0.9 * tf * 1.15; VELO.scale.set(hv * W2 / H2 * 1.15, hv, 1); VELO.material.opacity = 0.64 * kv;
}

// ------------------------------------------------------------------ la pantalla del móvil (la app BOMBERADOS por dentro)
const PREG = [
  { q: 'Para trabajar con líquidos inflamables se utilizará el traje de nivel:', ops: ['Nivel I', 'Nivel II', 'Nivel III', 'Nivel IV'], ok: 1 },
  { q: 'Según norma UNE-EN 60903:2005 un guante para trabajos bajo tensión eléctrica que lleve el marcado H, significa que es resistente al:', ops: ['Ácido', 'Aceite', 'Ozono', 'Ácido, aceite y ozono'], ok: 1 },
  { q: 'UNE-EN 388:', ops: ['Guantes contra riesgos térmicos', 'Guantes para bomberos', 'Guantes contra riesgos mecánicos', 'Guantes contra riesgo químico'], ok: 2 },
];
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function preguntaApp(x, i, ox, t, luz) {
  const P = PREG[i], W = SCR_W, ok = t > TL.tap[i] + 0.05, kok = bk(pr(t, TL.tap[i] + 0.05, 0.3));
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#0d0e11'; x.fillRect(0, 140, W, SCR_H - 140);
  x.fillStyle = 'rgba(255,255,255,0.05)'; for (let a = 12; a < W; a += 26) for (let b = 152; b < SCR_H; b += 26) x.fillRect(a, b, 2, 2);
  rrx(x, 28, 162, 352, 48, 24); x.lineWidth = 3; x.strokeStyle = '#FF7A1A'; x.stroke(); T2(x, 'TEST · EPI', 204, 197, 30, '#FF9A4A');
  T2(x, `${i + 1}/3`, W - 32, 197, 34, 'rgba(255,255,255,0.7)', 'right');
  for (let k = 0; k < 3; k++) { rrx(x, 28 + k * 186, 226, 172, 8, 4); x.fillStyle = k <= i ? '#FF7A1A' : 'rgba(255,255,255,0.15)'; x.fill(); }
  x.font = '800 36px Inter'; let L = envolver(x, P.q, W - 100), qpx = 36;
  if (L.length > 5) { qpx = 31; x.font = '800 31px Inter'; L = envolver(x, P.q, W - 100); }
  const lq = qpx * 1.28;
  rrx(x, 28, 256, W - 56, 44 + L.length * lq, 26); x.fillStyle = 'rgba(21,22,26,0.96)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.13)'; x.stroke();
  L.forEach((s, k) => T2(x, s, 50, 300 + k * lq, qpx, '#EEF2F6', 'left', 'Inter', 800));
  const y0 = 256 + 44 + L.length * lq + 22, OPY = k => y0 + k * 132;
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
  if (ok) { x.save(); x.globalAlpha = cl(kok); T2(x, '¡CORRECTO!', W / 2, Math.min(OPY(3) + 196, SCR_H - 30), 58, '#34D399'); x.restore(); }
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
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  fuga(t);
  const on = ((t * 1.6) % 1 + 1) % 1 < 0.5; HAZM.color.setRGB(on ? 1.0 : 0.14, on ? 0.47 : 0.065, on ? 0.06 : 0.01);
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
function xPast(x, texto, px) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56; return cl(x, w / 2 + 24, W2 - w / 2 - 24); }

// 1 · la fuga
function rotuloFuga(t) {
  const a = win(t, -1, T.traje1); if (a <= 0.01) return;
  g.font = '400 58px Bebas'; const w = g.measureText('⚠️ FUGA').width + 70;
  rotulo(a, VALV.clone().addScaledVector(V0, 0.12).add(V(0, -0.07, 0)), -300, 300, w, 84, () => { const s = pop(t, -0.2, 0.4); g.scale(s, s); etiqueta('⚠️ FUGA', RED2, 58); }, 1300);
}
// 2 y 6 · los cuatro niveles, junto al bombero del traje (una llave que los une y un hilo hasta él)
const NIV = [['A', 'NIVEL I', 'uno'], ['B', 'NIVEL II', 'dos'], ['C', 'NIVEL III', 'tres'], ['D', 'NIVEL IV', 'cuatro']];
const NIV_X = 50, NIV_Y = [880, 990, 1100, 1210];
function niveles(t) {
  const a2 = win(t, T.uno - 0.15, T.guante - 0.2), a6 = win(t, T.y6 - 0.1, TL.ph0 + 0.1), a = Math.max(a2, a6); if (a <= 0.01) return;
  const vuelta = t > T.y6 - 0.2, ok = vuelta && t > T.dos6 - 0.05;
  const pc = proj(B1C); let xr = 0, y0 = 1e9, y1 = -1e9;
  NIV.forEach(([L, s, c], i) => {
    const t0 = vuelta ? T.y6 - 0.05 + i * 0.08 : T[c] - 0.08, k = pr(t, t0, 0.3); if (k <= 0) return;
    const est = ok ? (i === 1 ? 1 : 2) : 0, w = medidaOp(s, est), sp = ok && i === 1 ? pop(t, T.dos6 - 0.05, 0.4) : bk(k);
    g.save(); g.globalAlpha = a * cl(k * 1.6); g.translate(NIV_X + w / 2, NIV_Y[i]); cajaOp(L, s, est, sp); g.restore();
    if (est !== 2) { xr = Math.max(xr, NIV_X + w); y0 = Math.min(y0, NIV_Y[i]); y1 = Math.max(y1, NIV_Y[i]); }
  });
  if (xr <= 0 || !pc.ok) return;
  g.save(); g.globalAlpha = a; g.strokeStyle = ok ? GREEN2 : 'rgba(255,255,255,0.92)'; g.lineWidth = 5; g.lineCap = 'round';
  const xb = xr + 22, ym = (y0 + y1) / 2;
  if (y1 > y0) { g.beginPath(); g.moveTo(xb - 12, y0); g.lineTo(xb, y0); g.lineTo(xb, y1); g.lineTo(xb - 12, y1); g.stroke(); }
  const an = Math.atan2(pc.y - ym, pc.x - xb);
  g.beginPath(); g.moveTo(xb, ym); g.lineTo(pc.x - Math.cos(an) * 17, pc.y - Math.sin(an) * 17); g.stroke();
  g.beginPath(); g.arc(pc.x, pc.y, 15, 0, 7); g.stroke();
  g.restore();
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
// 3–4 · el guante aislante: UNE-EN 60903 y la tarjeta del marcado H
function tarjetaH(t) {
  const a = win(t, T.h - 0.1, T.une - 0.25); if (a <= 0.01) return;
  const ok = t > T.aceite2 - 0.05;
  const ops = [['A', 'ÁCIDO', 'acido'], ['B', 'ACEITE', 'aceite1'], ['C', 'OZONO', 'ozono'], ['D', 'ÁCIDO, ACEITE Y OZONO', 'lostres']]
    .map(([L, s, c], i) => [L, s, pr(t, T[c] - 0.08, 0.25), ok ? (i === 1 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.h - 0.1, 0.45), ['MARCADO H: RESISTENTE AL…'], ops, 1730);
}
// 5 · el guante de trabajo: la tarjeta de la UNE-EN 388
function tarjeta388(t) {
  const a = win(t, T.une - 0.05, T.y6 - 0.1); if (a <= 0.01) return;
  const ok = t > T.mecanicos - 0.05;
  const ops = ['CONTRA RIESGOS TÉRMICOS', 'PARA BOMBEROS', 'CONTRA RIESGOS MECÁNICOS', 'CONTRA RIESGO QUÍMICO'].map((s, i) => ['ABCD'[i], s, pr(t, T.une + 0.05 + i * 0.13, 0.25), ok ? (i === 2 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.une - 0.05, 0.45), ['UNE-EN 388: GUANTES…'], ops, 1730);
}
// 7 · la placa BOMBERADOS, el precio y la frase de Adrián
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
  const kp = pr(t, T.precio - 0.05, 0.3);
  if (kp > 0) { g.save(); g.globalAlpha = kp; const s2 = mx(0.7, 1, bk(pr(t, T.precio - 0.05, 0.45))); g.translate(540, 742); g.scale(s2, s2); pastilla(0, 0, '11,90 €/MES', '#FFFFFF', '#0A0C10', 64); g.restore(); }
  apoyo(['QUE ESTUDIAR PARA BOMBERO DEJE DE SER', 'UNA OBLIGACIÓN Y SE CONVIERTA', 'EN TU MAYOR ADICCIÓN.'], pr(t, TL.placa + 0.25, 0.35), 900, 44, '#FFFFFF');
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    rotuloFuga(t);
    niveles(t);
    // las lupas (el disco lo pinta la escena 3D; aquí el anillo, el hilo y lo que se dice)
    const L = lupaActiva(t);
    if (L && L.n === 1) {
      anillo(LUPA1, L.a, L.s0, GH.G.localToWorld(GH.labelLocal.clone()));
      const ok = t > T.aceite2 - 0.05, kp = win(t, T.h - 0.08, T.une - 0.25) * cl(L.s0 * 1.6);
      if (kp > 0.01) { const sp = ok ? pop(t, T.aceite2 - 0.05) : pop(t, T.h - 0.08); const s1 = ok ? 'B · ACEITE ✓' : 'MARCADO H'; g.save(); g.globalAlpha = kp; g.translate(xPast(LUPA1.cx, s1, 56), LUPA1.cy + LUPA1.r + 52); g.scale(sp, sp);
        pastilla(0, 0, s1, ok ? GREEN2 : GOLD2, ok ? '#06140c' : '#141006', 56); g.restore(); }
    } else if (L && L.n === 2) {
      anillo(LUPA2, L.a, L.s0, B2.mundo('wrist.R'));
      const ok = t > T.mecanicos - 0.05, kp = win(t, T.en388 - 0.08, T.y6 - 0.1) * cl(L.s0 * 1.6);
      if (kp > 0.01) { const sp = ok ? pop(t, T.mecanicos - 0.05) : pop(t, T.en388 - 0.08); const s2 = ok ? 'C · RIESGOS MECÁNICOS ✓' : 'EN 388'; g.save(); g.globalAlpha = kp; g.translate(xPast(LUPA2.cx, s2, 54), LUPA2.cy + LUPA2.r + 52); g.scale(sp, sp);
        pastilla(0, 0, s2, ok ? GREEN2 : GOLD2, ok ? '#06140c' : '#141006', 54); g.restore(); }
    }
    { const a = win(t, T.guante - 0.05, T.une - 0.25); if (a > 0.01) { g.save(); g.globalAlpha = a; g.translate(540, 512); const s = pop(t, T.guante - 0.05, 0.4); g.scale(s, s); etiqueta('UNE-EN 60903 · TRABAJOS BAJO TENSIÓN', CYAN2, 50); g.restore(); } }
    tarjetaH(t);
    tarjeta388(t);
    // los rótulos grandes (abajo, en TY)
    punchText(['¿QUÉ', 'NIVEL', 'DE', 'TRAJE?'], ['NIVEL', 'TRAJE?'], win(t, -1, T.comenta - 0.1), TY, GOLD2, 110);
    punchText(['💬', 'COMENTA', 'TU', 'LETRA'], ['LETRA'], win(t, T.comenta - 0.1, T.guante - 0.3), TY, GOLD2, 104);
    apoyo(['RESPUESTA AL FINAL'], win(t, T.respuesta - 0.12, T.guante - 0.3), TY + 150, 52);
    punchText(['¿Y', 'EL', 'TRAJE?'], ['TRAJE?'], win(t, T.y6 - 0.1, T.dos6 - 0.05), TY, GOLD2, 110);
    punchText(['B', '·', 'NIVEL', 'II', '✓'], ['B', 'NIVEL', 'II', '✓'], win(t, T.dos6 - 0.05, TL.ph0 + 0.1), TY, GREEN2, 116);
    placa(t);
  }
  if (window.DBG_MARK) {
    for (const [P, c] of [[VALV, '#ff0'], [IMP, '#f0f'], [B1C, '#0ff'], [B2.mundo('wrist.R'), '#f80']]) { const p = proj(P); g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, get AB() { return AB; }, get B1() { return B1; }, get B2() { return B2; }, get GH() { return GH; }, LS1, LS2, LC1, LC2, proj, IMP, VALV };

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
  } catch (e) { window.failed = 'epis: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
