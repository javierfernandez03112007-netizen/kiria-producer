// «¿Cuándo es ácido?» — QUÍMICA (Adrián, ficha «SÁBADO 19» en Notion). SOLO la ficha: tres preguntas de la plataforma
// (una sustancia es ácida con pH inferior a 7; 1 caloría = 4,1868 julios; de sólido a gas = sublimación) y su frase de venta.
// Exterior y de día: el patio de carga de unas naves; contra la fachada, un palé con bidones de plástico azules y, delante,
// UN bidón volcado que pierde un líquido por la boca (chorro, salpicaduras y charco que crece), con una etiqueta blanca «¿?»
// (sin rombos, números ONU ni marcas); un bombero con el traje de protección, agachado junto al charco, mete la tira de pH
// (en una varilla) en el líquido; otro, de uniforme, mira; la autobomba al fondo y curiosos (trabajadores) tras el cordón.
// SIN historia inventada.
//  1 · ALARMA: el bidón volcado y el chorro; «⚠️ FUGA» → «⚠️ LÍQUIDO DESCONOCIDO»; «¿CUÁNDO ES ÁCIDO?»;
//  2 · A · PH > 10 … D · PH < 7, cada una al oírla, con su tramo en una escala de pH 0–14; COMENTA TU LETRA · RESPUESTA AL FINAL;
//  3 · la tarjeta de la caloría (A 2,345 J … D 4,1868 J) y D ✓ al oír «cuatro»;
//  4 · la tarjeta de sólido a gas (vaporización, sublimación, fusión, condensación) y B ✓ al oír «sublimación»;
//  5 · vuelven las opciones; la lupa sobre la tira, que se moja y se vuelve roja; la D se resalta al oírla y, al oír «menor»,
//      D · PH < 7 ✓ en verde, el tramo 0–7 en color y «ÁCIDO»; las demás se apagan;
//  6 · el móvil ENTERO con la app BOMBERADOS y estas preguntas dentro, y la placa BOMBERADOS con 11,90 €/MES y la frase.
// Reglas de Javi: sin cortes; UNA cámara que no para (Hermite, camara.js), el móvil entero y no muy cerca; lo que cambia,
// cambia dentro de la pantalla. Cámara a ≥ 2,5 m de las personas. Sin desenfoque, estelas ni brillos. Todo es función de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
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
const V2 = (x, y) => new THREE.Vector2(x, y);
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

// ------------------------------------------------------------------ el mundo (metros). El patio va a lo largo de X.
// Explanada de hormigón (zona de carga) z ∈ [0, 4,55], canaleta, vial de asfalto z ∈ [4,7, 17], todo a y = 0; las
// fachadas de las naves en z = 0 (mirando a +Z) y en z = 17 (mirando a −Z).
const DR = 0.29, DH = 0.93, ARO = 0.016;                   // bidón de plástico de 220 l: radio, alto y grosor de los aros
const DC = V(0.3, DR + 0.002 + ARO, 2.05);                 // el bidón volcado: centro; su eje a lo largo de +Z (la tapa mira a +Z)
const ZT = DC.z + DH / 2;                                  // la cara de la tapa
const BOCA = V(0.17, DH / 2, 0.115);                       // la boca abierta (en el marco del bidón: y = eje) → mundo (x, −z, y)
const VALV = V(DC.x + BOCA.x, DC.y - BOCA.z, ZT + 0.022), V0 = V(0.1, 0.06, 1.2), GRAV = 9.81;
const tCaida = v => (v.y + Math.sqrt(v.y * v.y + 2 * GRAV * VALV.y)) / GRAV;
const IMP = (() => { const s = tCaida(V0); return V(VALV.x + V0.x * s, 0, VALV.z + V0.z * s); })();
const PAL = V(-0.05, 0, 0.92);                             // el palé (1,2 × 1,2 m) contra la fachada
const B1P = V(2.05, 0, 3.42), B2P = V(6.3, 0, 5.6), AB_POS = V(12.6, 0, 4.4);
let E, AB, PH, VELO, B1, B2, B1C = V(), PUNTA = V(), PADM = null;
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
    hormigon: R.pbr('hormigon', { color: 0xd3cfc6 }),
    asfalto: R.pbr('asfalto'),
    zocalo: R.pbr('hormigon', { color: 0xa8a49c, rough: 0.9 }),
    pilastra: R.pbr('fachada2', { color: 0xdad7d0 }),
    chapas: [0xc4c9ce, 0xb0bcc8, 0xd2ccbd, 0x93a7b9, 0xdcdcd7].map(c => R.pbr('chapa', { sinColor: true, color: c, rough: 0.5, metal: 0.35, normal: 0.9 })),
    vidrio: new THREE.MeshPhysicalMaterial({ color: 0x1d252c, metalness: 0.55, roughness: 0.07 }),
    marco: new THREE.MeshStandardMaterial({ color: 0x5d6166, metalness: 0.5, roughness: 0.45 }),
    puerta: new THREE.MeshStandardMaterial({ color: 0x454a50, metalness: 0.4, roughness: 0.5 }),
    cierre: new THREE.MeshStandardMaterial({ color: 0xb7bbbf, metalness: 0.7, roughness: 0.45, map: texRayas(64, 256, 30, '#c9ccd0', '#8f9398') }),
    rejilla: new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.7, roughness: 0.5, map: texRayas(64, 16, 6, '#55585c', '#141516', false), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    pintura: new THREE.MeshStandardMaterial({ color: 0xe3b21c, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    madera: new THREE.MeshStandardMaterial({ color: 0xc19c68, roughness: 0.92 }),
    hdpe: new THREE.MeshPhysicalMaterial({ color: 0x1f57aa, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.45 }),
    acero: new THREE.MeshStandardMaterial({ color: 0x5a5e66, metalness: 0.85, roughness: 0.45 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.6 }),
  };
}

// ------------------------------------------------------------------ el patio y las naves
function patio() {
  plano(-180, 180, 0, 4.55, 0, M.hormigon, 2.2);                 // la explanada de hormigón de la zona de carga
  plano(-180, 180, 4.7, 17.0, 0, M.asfalto, 4);                   // el vial
  plano(-180, 180, 4.55, 4.7, 0.0005, M.rejilla, 0.16);           // la canaleta con su rejilla, entre los dos
  const lin = [];                                                // las líneas amarillas de las plazas de carga
  for (let x = -40.4; x < 40; x += 6.3) lin.push(cajaG(x - 0.06, x + 0.06, 0.001, 0.004, 0.25, 4.35));
  malla(lin, M.pintura, 0, false);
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
  geo.ch[2].push(cajaG(190, 190.6, -0.2, 9.5, -25, 42));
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

// ------------------------------------------------------------------ el palé y los bidones de plástico (220 l, azules)
function texEtiqueta(interrogacion, girada) {   // la etiqueta blanca: «¿?» (el volcado) o renglones ilegibles (los de pie)
  const W = 512, H = 416, c = lienzo(W, H), x = c.getContext('2d');
  x.fillStyle = '#f1f0ea'; x.fillRect(0, 0, W, H);
  x.save();
  if (girada) { x.translate(W / 2, H / 2); x.rotate(-Math.PI / 2); x.translate(-H / 2, -W / 2); }   // en el volcado, el eje del bidón va en horizontal
  const w = girada ? H : W, h = girada ? W : H;
  x.lineWidth = 10; x.strokeStyle = '#1b1b1b'; x.strokeRect(18, 18, w - 36, h - 36);
  if (interrogacion) {
    x.fillStyle = '#121212'; x.textAlign = 'center'; x.font = "900 300px Inter, 'DejaVu Sans', sans-serif"; x.fillText('¿?', w / 2, h / 2 + 105);
  } else {
    x.fillStyle = '#6f7277'; x.fillRect(48, 60, w - 96, 46);
    for (let i = 0; i < 6; i++) x.fillRect(48, 140 + i * 40, (w - 96) * (0.55 + 0.4 * rnd(i * 3.7 + (girada ? 1 : 0))), 14);
  }
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let TEX_ROT = null, TEX_LIS = null;
function makeBidon({ volcado = false } = {}) {     // en su marco: eje Y, centro en el origen; la tapa arriba (+Y)
  const G = new THREE.Group(), h2 = DH / 2;
  const perfil = [V2(0, -h2), V2(DR - 0.035, -h2), V2(DR - 0.012, -h2 + 0.008), V2(DR, -h2 + 0.035), V2(DR, h2 - 0.035), V2(DR - 0.012, h2 - 0.008), V2(DR - 0.035, h2), V2(0, h2)];
  G.add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 72), M.hdpe));
  for (const y of [-0.17, 0.17]) { const a = new THREE.Mesh(new THREE.TorusGeometry(DR + 0.002, ARO, 12, 80), M.hdpe); a.rotation.x = Math.PI / 2; a.position.y = y; G.add(a); }
  { const a = new THREE.Mesh(new THREE.TorusGeometry(DR - 0.03, 0.012, 10, 72), M.hdpe); a.rotation.x = Math.PI / 2; a.position.y = h2 - 0.002; G.add(a); }
  // las dos bocas de la tapa: la grande (la del volcado, ABIERTA: su tapón está en el suelo) y la pequeña, cerrada
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.022, 32, 1, volcado), M.hdpe); cuello.position.set(BOCA.x, h2 + 0.011, BOCA.z); G.add(cuello);
  if (volcado) {
    const hueco = new THREE.Mesh(new THREE.CircleGeometry(0.027, 32), M.negro); hueco.rotation.x = -Math.PI / 2; hueco.position.set(BOCA.x, h2 + 0.016, BOCA.z); G.add(hueco);
    const ri = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.004, 8, 32), M.hdpe); ri.rotation.x = Math.PI / 2; ri.position.set(BOCA.x, h2 + 0.022, BOCA.z); G.add(ri);
  } else { const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 32), M.hdpe); tp.position.set(BOCA.x, h2 + 0.03, BOCA.z); G.add(tp); }
  const pq = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 24), M.hdpe); pq.position.set(-0.19, h2 + 0.009, -0.07); G.add(pq);
  // la etiqueta, en la cara que ve la cámara
  const thc = volcado ? Math.atan2(-0.94, -0.34) : -Math.PI / 2;
  const et = new THREE.Mesh(new THREE.CylinderGeometry(DR + 0.0025, DR + 0.0025, 0.29, 32, 1, true, thc - 0.65, 1.3),
    new THREE.MeshStandardMaterial({ map: volcado ? TEX_ROT : TEX_LIS, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  G.add(et);
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}
function paleGeo(x0, y0, z0) {             // un palé de madera de 1,2 × 1,2 m (tablas de abajo, tacos, largueros y tablero)
  const L = [];
  for (const z of [-0.53, 0, 0.53]) L.push(cajaG(x0 - 0.6, x0 + 0.6, y0, y0 + 0.022, z0 + z - 0.05, z0 + z + 0.05));
  for (const x of [-0.53, 0, 0.53]) for (const z of [-0.53, 0, 0.53]) L.push(cajaG(x0 + x - 0.07, x0 + x + 0.07, y0 + 0.022, y0 + 0.1, z0 + z - 0.05, z0 + z + 0.05));
  for (const z of [-0.53, 0, 0.53]) L.push(cajaG(x0 - 0.6, x0 + 0.6, y0 + 0.1, y0 + 0.122, z0 + z - 0.05, z0 + z + 0.05));
  for (let i = 0; i < 7; i++) { const x = x0 - 0.55 + i * 1.1 / 6; L.push(cajaG(x - 0.05, x + 0.05, y0 + 0.122, y0 + 0.144, z0 - 0.6, z0 + 0.6)); }
  return L;
}
function cargaYbidones() {
  TEX_ROT = texEtiqueta(true, true); TEX_LIS = texEtiqueta(false, false);
  const geos = paleGeo(PAL.x, 0, PAL.z);
  for (let k = 0; k < 3; k++) geos.push(...paleGeo(-4.1, k * 0.144, 0.75));              // otra pila de palés vacíos
  malla(geos, M.madera, 0);
  // tres de pie en el palé (el hueco de delante a la derecha es el del volcado)
  for (const [dx, dz] of [[-0.31, -0.31], [0.31, -0.31], [-0.31, 0.31]]) {
    const b = makeBidon(); b.position.set(PAL.x + dx, 0.144 + DH / 2 + 0.001, PAL.z + dz); b.rotation.y = rnd(dx * 7 + dz * 3) * 0.6 - 0.3; scene.add(b);
  }
  // el volcado: tumbado sobre los aros, con la tapa hacia +Z
  const bv = makeBidon({ volcado: true }); bv.position.copy(DC); bv.rotation.x = Math.PI / 2; scene.add(bv);
  // su tapón, en el suelo
  add3(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 32), M.hdpe, scene, 1.02, 0.01, 2.3);
}

// ------------------------------------------------------------------ la fuga: chorro, salpicaduras y el charco que crece
function texChorro() {             // hilos del líquido a lo largo del chorro (se desplazan con el tiempo)
  const c = lienzo(256, 64), x = c.getContext('2d');
  x.fillStyle = '#f0f0f0'; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 70; i++) { const y = rnd(i * 3.3) * 64, w = 20 + rnd(i * 1.7) * 130, x0 = rnd(i * 5.1) * 256, h = 1 + rnd(i * 2.9) * 3;
    x.fillStyle = rnd(i * 7.7) > 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(150,150,150,0.75)'; x.fillRect(x0, y, w, h); x.fillRect(x0 - 256, y, w, h); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t;
}
const NS = 36, NRJ = 12, NSP = 30;
const forma = th => 1 + 0.16 * Math.sin(3 * th + 0.7) + 0.09 * Math.sin(5 * th + 2.1) + 0.05 * Math.sin(8 * th + 0.3) + 0.03 * Math.sin(13 * th + 1.1);
const rCharco = t => Math.sqrt(0.5 * 0.5 + 0.05 * Math.max(0, t + 1.5));
function fugaBuild() {
  const n = (NS + 1) * (NRJ + 1), idx = [], uv = new Float32Array(n * 2);
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= NRJ; j++) { const k = i * (NRJ + 1) + j; uv[2 * k] = i / NS; uv[2 * k + 1] = j / NRJ; if (i < NS && j < NRJ) { const b = k + NRJ + 1; idx.push(k, k + 1, b, b, k + 1, b + 1); } }
  const gj = new THREE.BufferGeometry();
  gj.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  gj.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  gj.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gj.setIndex(idx);
  CH.alpha = texChorro();
  CH.mat = new THREE.MeshPhysicalMaterial({ color: 0xd4e36a, emissive: 0x27300a, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.88, alphaMap: CH.alpha, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.0 });
  CH.chorro = new THREE.Mesh(gj, CH.mat); CH.chorro.frustumCulled = false; CH.chorro.renderOrder = 3; scene.add(CH.chorro);
  const gm = new THREE.MeshStandardMaterial({ color: 0xd8e08e, emissive: 0x1e2408, roughness: 0.08, transparent: true, opacity: 0.9 });
  CH.sp = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), gm, NSP); CH.sp.frustumCulled = false; scene.add(CH.sp);
  const om = new THREE.MeshStandardMaterial({ color: 0xf0f2e2, roughness: 0.12, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  CH.ondas = [0, 1, 2].map(() => { const m = add3(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2), om.clone(), scene, 0, 0, 0, false); m.receiveShadow = false; return m; });
  // el charco: malla polar con alfa por vértice (el borde se funde), oscuro, liso, con reflejos
  const NA = 128, NR = 8, pos = [], col = [], id2 = [];
  pos.push(0, 0, 0); col.push(1, 1, 1, 1);
  for (let k = 1; k <= NR; k++) { const rho = k / NR;
    for (let j = 0; j < NA; j++) { const th = j / NA * TAU, f = forma(th); pos.push(Math.cos(th) * rho * f, 0, Math.sin(th) * rho * f);
      const a = rho < 0.8 ? 1 : 1 - (rho - 0.8) / 0.2; col.push(1, 1, 1, a * a * (3 - 2 * a)); } }
  for (let j = 0; j < NA; j++) id2.push(0, 1 + (j + 1) % NA, 1 + j);
  for (let k = 1; k < NR; k++) for (let j = 0; j < NA; j++) { const a = 1 + (k - 1) * NA + j, b = 1 + (k - 1) * NA + (j + 1) % NA, c2 = a + NA, d = b + NA; id2.push(a, b, c2, b, d, c2); }
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gc.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); gc.setIndex(id2);
  gc.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
  const cm = new THREE.MeshPhysicalMaterial({ color: 0x4f5236, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5,
    vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  CH.charco = new THREE.Mesh(gc, cm); CH.charco.receiveShadow = true; CH.charco.renderOrder = 1; scene.add(CH.charco);
}
const _P = V(), _T = V(), _N = V(), _B = V(), _X = V(1, 0, 0), _o = new THREE.Object3D();
function fuga(t) {
  // el líquido sale a borbotones (el bidón «traga» aire): cambia la velocidad de salida y, con ella, dónde cae
  const k = 1 + 0.07 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 17.1 + 1.0), v = V0.clone().multiplyScalar(k), tf = tCaida(v);
  const P = CH.chorro.geometry.attributes.position, Nn = CH.chorro.geometry.attributes.normal;
  for (let i = 0; i <= NS; i++) {
    const s = tf * i / NS, u = i / NS;
    _P.set(VALV.x + v.x * s, VALV.y + v.y * s - 0.5 * GRAV * s * s, VALV.z + v.z * s);
    _T.set(v.x, v.y - GRAV * s, v.z).normalize(); _N.crossVectors(_T, _X).normalize(); _B.crossVectors(_T, _N);
    const r = mx(0.027, 0.012, Math.sqrt(u)) * (1 + 0.12 * Math.sin(t * 7.3)) * (1 + 0.28 * u * Math.sin(TAU * (u * 2.4 - t * 4.6)));   // bultos que bajan (borbotones)
    for (let j = 0; j <= NRJ; j++) { const f = j / NRJ * TAU, c = Math.cos(f), sn = Math.sin(f), q = i * (NRJ + 1) + j;
      const nx = _N.x * c + _B.x * sn, ny = _N.y * c + _B.y * sn, nz = _N.z * c + _B.z * sn;
      P.setXYZ(q, _P.x + nx * r, _P.y + ny * r, _P.z + nz * r); Nn.setXYZ(q, nx, ny, nz); }
  }
  P.needsUpdate = Nn.needsUpdate = true;
  CH.alpha.offset.x = -t * 1.6;
  const imp = V(VALV.x + v.x * tf, 0, VALV.z + v.z * tf);
  for (let i = 0; i < NSP; i++) {
    const Pd = 0.36 + 0.26 * rnd(i * 1.37), ph = rnd(i * 4.11) * Pd, cyc = Math.floor((t + ph) / Pd), tau = (t + ph) - cyc * Pd, sd = i * 31 + cyc * 7;
    const an = rnd(sd * 1.1) * TAU, vh = 0.15 + 0.4 * rnd(sd * 2.3), vv = 0.35 + 0.5 * rnd(sd * 3.7), rr2 = 0.004 + 0.006 * rnd(sd * 5.9);
    const y = 0.008 + vv * tau - 0.5 * GRAV * tau * tau;
    _o.position.set(imp.x + Math.cos(an) * vh * tau + (rnd(sd) - 0.5) * 0.02, y, imp.z + Math.sin(an) * vh * tau + 0.1 * tau);
    _o.scale.setScalar(y > 0.004 ? rr2 : 0); _o.updateMatrix(); CH.sp.setMatrixAt(i, _o.matrix);
  }
  CH.sp.instanceMatrix.needsUpdate = true;
  CH.ondas.forEach((m, i) => { const ph = ((t * 1.5 + i / 3) % 1 + 1) % 1; m.position.set(imp.x, 0.008, imp.z); m.scale.setScalar(0.04 + 0.4 * ph); m.material.opacity = 0.5 * (1 - ph) * (1 - ph); });
  const r = rCharco(t); CH.charco.scale.set(r * 1.3, 1, r * 0.85); CH.charco.position.set(IMP.x - 0.12 * r, 0.006, IMP.z + 0.22 * r);
}

// ------------------------------------------------------------------ personas: el bombero del traje (con la tira), el otro y los curiosos
const COL_ACIDO = new THREE.Color('#d1242c'), COL_TIRA = new THREE.Color('#e9a53a');
async function personas() {
  await R.cargarCuerpos();
  // 1 · con el traje de protección puesto (amarillo verdoso, sin bandas reflectantes, la capucha del mismo color) y el ERA,
  //     agachado en el borde del charco con la varilla de la tira de pH en la mano derecha
  B1 = R.bombero({ traje: 0xc2cd3b, bandas: false, verdugo: 0xbfca39, rugoso: 0.6, era: true, guantes: 0x2f5a2c, cuerpo: 'hombre_ancho' });
  B1.G.position.copy(B1P); scene.add(B1.G); mirar(B1, -8, B1P.z + 0.2);
  B1.posar('agachado', { manos: V(0.05, 0.22, 0.62), inclina: 0.7, cabeza: [0, 0.5] });
  B1C = B1.mundo('spine03');
  const H = B1.mundo('wrist.R').lerp(B1.mundo('finger3-1.R'), 0.85), P = V(H.x - 0.1, 0.012, H.z + 0.03);
  const D = P.clone().sub(H), L = D.length(); D.normalize();
  const vara = add3(new THREE.CylinderGeometry(0.004, 0.004, L, 10), new THREE.MeshStandardMaterial({ color: 0xd9dadc, roughness: 0.4 }), scene, 0, 0, 0, true);
  vara.position.copy(H).addScaledVector(D, L / 2); vara.quaternion.setFromUnitVectors(UP, D);
  PADM = new THREE.MeshStandardMaterial({ color: COL_TIRA.clone(), roughness: 0.7 });
  const pad = add3(new THREE.BoxGeometry(0.012, 0.03, 0.002), PADM, scene, 0, 0, 0, false);
  pad.position.copy(P).addScaledVector(D, -0.012); pad.quaternion.setFromUnitVectors(UP, D);
  PUNTA.copy(P);
  // 2 · de uniforme, algo más atrás, mirándolo
  B2 = R.bombero({ traje: 'marino', guantes: 0x232427, cuerpo: 'hombre' });
  B2.G.position.copy(B2P); scene.add(B2.G); mirar(B2, B1P.x, B1P.z); B2.posar('brazos_cruzados', { cabeza: [0, 0.2] });
  // curiosos (trabajadores de las naves; tres con chaqueta de alta visibilidad) detrás del cordón que corta el patio
  cordon([V(19.0, 0, 0.35), V(19.0, 0, 3.4), V(19.0, 0, 6.6), V(19.0, 0, 9.8), V(19.0, 0, 13.0), V(19.0, 0, 16.6)]);
  [[20.6, 2.2, 'movil', 1], [21.4, 4.1, 'brazos_cruzados', 1], [20.8, 7.4, 'manos_boca', 0], [22.4, 9.0, 'movil', 1], [21.6, 11.6, 'manos_bolsillos', 0]].forEach(([x, z, po, av], i) => {
    const cu = R.curioso({ seed: 23 + i * 11, arriba: av ? 0xcfdc2c : undefined, abrigo: av ? true : undefined }); cu.G.position.set(x, 0, z); scene.add(cu.G); mirar(cu, 1, 3); cu.posar(po, { cabeza: [0, 0.1] }); CUR.push(cu);
  });
}

// ------------------------------------------------------------------ el móvil (de bomberados_epis, sin bloom)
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

// ------------------------------------------------------------------ LA LUPA: la tira de pH en el líquido (escena aparte, pintada a una textura y puesta en un disco delante de la cámara)
const LS1 = new THREE.Scene(), LC1 = new THREE.PerspectiveCamera(34, 1, 0.004, 10);
const LUPA1 = { cx: 290, cy: 700, r: 205 };
let RT = null, DISCO = null;
const L1 = {};
function texCielo() {               // cielo de día en degradado (equirectangular): nítido a cualquier distancia focal
  const c = lienzo(16, 512), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5e8fcb'); gr.addColorStop(0.3, '#8fb4dd'); gr.addColorStop(0.47, '#cfdbe6'); gr.addColorStop(0.5, '#dde3e7'); gr.addColorStop(1, '#9a9a96');
  x.fillStyle = gr; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function lucesLupa(S, dirLocal) {
  S.environment = scene.environment; S.environmentRotation.copy(scene.environmentRotation); S.environmentIntensity = 0.85;
  const sol = new THREE.DirectionalLight(E.sol.color, E.sol.intensity * 0.9); sol.position.copy(dirLocal).multiplyScalar(4); S.add(sol); S.add(sol.target);
  const rel = new THREE.DirectionalLight(0xdfe8ff, 0.45); rel.position.set(-1.5, 1.2, 2.5); S.add(rel);
}
const DIR_VARA = V(0.38, 1, 0.3).normalize();
function buildLupa() {
  RT = new THREE.WebGLRenderTarget(Math.round(640 * PRX), Math.round(640 * PRX), { type: THREE.HalfFloatType, samples: 4 });
  DISCO = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ map: RT.texture, toneMapped: true, fog: false, transparent: true, depthTest: false, depthWrite: false }));
  DISCO.renderOrder = 1e6; DISCO.visible = false; DISCO.frustumCulled = false; cam.add(DISCO);
  lucesLupa(LS1, E.dir.clone()); LS1.background = new THREE.Color(0x77746c);
  add3(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), R.pbr('hormigon', { color: 0x8f8c84, rep: [24, 24] }), LS1, 0, 0, 0, false);
  const liq = new THREE.MeshPhysicalMaterial({ color: 0x5c6040, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.74, envMapIntensity: 1.7, depthWrite: false });
  add3(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), liq, LS1, 0, 0.003, 0, false).renderOrder = 2;
  L1.ondas = [0, 1, 2].map(() => { const m = add3(new THREE.RingGeometry(0.85, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2f4e6, roughness: 0.1, transparent: true, opacity: 0, depthWrite: false }), LS1, 0, 0.0034, 0, false); m.renderOrder = 3; return m; });
  // la varilla, la tira de papel pegada a su punta y la almohadilla indicadora en el extremo
  L1.G = new THREE.Group(); LS1.add(L1.G);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, DIR_VARA);
  const vara = add3(new THREE.CylinderGeometry(0.0035, 0.0035, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0xd9dadc, roughness: 0.4 }), L1.G, 0, 0, 0, false);
  vara.quaternion.copy(q); vara.position.copy(DIR_VARA).multiplyScalar(0.03 + 0.2);
  const papel = add3(new THREE.BoxGeometry(0.009, 0.036, 0.0012), new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.8 }), L1.G, 0, 0, 0, false);
  papel.quaternion.copy(q); papel.position.copy(DIR_VARA).multiplyScalar(0.018);
  L1.padM = new THREE.MeshStandardMaterial({ color: COL_TIRA.clone(), roughness: 0.75 });
  const pad = add3(new THREE.BoxGeometry(0.0094, 0.012, 0.0016), L1.padM, L1.G, 0, 0, 0, false);
  pad.quaternion.copy(q); pad.position.copy(DIR_VARA).multiplyScalar(0.006);
  L1.G.position.set(0, 0.02, 0);
}
// tiempos de la tira: se mete al empezar la frase 5, se moja y se vuelve roja; sale al oír la D
const tMete = () => T.y5 + 0.05, tDentro = () => T.y5 + 0.5, tSale = () => Math.max(T.d5 - 0.1, tDentro() + 0.6);
const kRojo = t => e2(pr(t, tDentro() - 0.05, 0.75));
function animaLupa(t) {
  const baja = e3(pr(t, tMete(), tDentro() - tMete())), sube = e3(pr(t, tSale(), 0.45));
  L1.G.position.y = mx(0.024, -0.0015, baja) + mx(0, 0.019, sube);
  L1.padM.color.copy(COL_TIRA).lerp(COL_ACIDO, kRojo(t));
  L1.ondas.forEach((m, i) => { const t0 = tDentro() - 0.1, ph = (((t - t0) * 1.3 + i / 3) % 1 + 1) % 1, on = t > t0 ? (1 - sm(tSale() + 0.2, tSale() + 0.8, t)) : 0;
    m.scale.setScalar(0.004 + 0.028 * ph); m.position.set(0, 0.0034, 0); m.material.opacity = 0.55 * (1 - ph) * (1 - ph) * on; });
  const d = 0.088, el = 0.52, az = -0.35;
  LC1.position.set(Math.sin(az) * Math.cos(el) * d + Math.sin(t * 0.7) * 0.002, Math.sin(el) * d + 0.006, Math.cos(az) * Math.cos(el) * d);
  LC1.lookAt(0.004, 0.011, 0);
}
function lupaActiva(t) {
  if (window.SIN_TEXTOS && !window.COVER_LUPA) return null;
  const a = win(t, T.y5 - 0.1, TL.ph0 - 0.15); if (a <= 0.01) return null;
  const s0 = bk(pr(t, T.y5 - 0.1, 0.45)) * (1 - e2(pr(t, TL.ph0 - 0.5, 0.3)));
  return { a, s0, L: LUPA1 };
}
function ponDisco(L, r) {
  const d = 1.0, hh = d * Math.tan(cam.fov * Math.PI / 360), ww = hh * cam.aspect;
  DISCO.position.set((L.cx / W2 * 2 - 1) * ww, (1 - L.cy / H2 * 2) * hh, -d);
  const s = r / (H2 / 2) * hh; DISCO.scale.set(s, s, 1); DISCO.quaternion.identity();
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 58, sombraRes: 4096 });
  const quiero = Math.atan2(-0.62, 0.78), az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;    // el sol detrás de la cámara, a la derecha (alumbra la fachada)
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(2, 0, 4));
  scene.fog = new THREE.FogExp2(0xc9d1d8, 0.0042);
  scene.background = texCielo();
  materiales();
  patio();
  naves();
  cargaYbidones();
  for (const [x, z, r] of [[-45, 0.45, Math.PI], [15, 0.45, Math.PI], [45, 0.45, Math.PI], [75, 0.45, Math.PI], [-30, 16.55, 0], [0, 16.55, 0], [30, 16.55, 0], [60, 16.55, 0], [90, 16.55, 0]]) {
    try { const l = await R.objeto('street_lamp_01'); l.position.set(x, 0, z); l.rotation.y = r; scene.add(l); } catch (e) { }
  }
  for (const [n, x, z, r] of [['power_box_01', -4.0, 16.55, Math.PI], ['utility_box_01', 27.0, 0.45, 0]]) {
    try { const o = await R.objeto(n); o.position.set(x, 0, z); o.rotation.y = r; scene.add(o); } catch (e) { }
  }
  try {
    const c1 = makeEV(R, { color: 0x3b4450, hoodAngle: 0, damage: false, shards: false, hazards: false }); c1.G.position.set(-6.0, 0, 13.2); scene.add(c1.G);
    const c2 = makeEV(R, { color: 0xd8dadd, hoodAngle: 0, damage: false, shards: false, hazards: false }); c2.G.position.set(31.0, 0, 6.3); c2.G.rotation.y = Math.PI; scene.add(c2.G);
  } catch (e) { console.log('coches', e); }
  AB = R.autobomba({ luces: true }); AB.position.copy(AB_POS); AB.rotation.y = Math.PI; scene.add(AB);
  fugaBuild();
  await personas();
  buildLupa();
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {}, KEYS = [], HELP = {};
function setupTimes() {
  T = { ...CUE, end: END };
  TL.ph0 = Math.max(T.siete5 + 0.9, T.estudiar - 0.2);          // el móvil sube (después del ✓)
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

// ------------------------------------------------------------------ la pantalla del móvil (la app BOMBERADOS por dentro): las tres preguntas de la ficha
const PREG = [
  { q: '¿Cuándo podemos considerar que una sustancia es ácida?', ops: ['Cuando tiene un pH mayor de 10', 'Cuando tiene un pH igual a 7', 'Cuando tiene un pH mayor a 7', 'Cuando tiene un pH inferior a 7'], ok: 3 },
  { q: '¿A cuántos julios (J) equivale una caloría (Cal)?', ops: ['2,345 julios', '1,23 julios', '5,9007 julios', '4,1868 julios'], ok: 3 },
  { q: '¿Qué nombre recibe el cambio de estado de un material de sólido a gas?', ops: ['Vaporización', 'Sublimación', 'Fusión', 'Condensación'], ok: 1 },
];
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function preguntaApp(x, i, ox, t, luz) {
  const P = PREG[i], W = SCR_W, ok = t > TL.tap[i] + 0.05, kok = bk(pr(t, TL.tap[i] + 0.05, 0.3));
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#0d0e11'; x.fillRect(0, 140, W, SCR_H - 140);
  x.fillStyle = 'rgba(255,255,255,0.05)'; for (let a = 12; a < W; a += 26) for (let b = 152; b < SCR_H; b += 26) x.fillRect(a, b, 2, 2);
  rrx(x, 28, 162, 352, 48, 24); x.lineWidth = 3; x.strokeStyle = '#FF7A1A'; x.stroke(); T2(x, 'TEST · QUÍMICA', 204, 197, 30, '#FF9A4A');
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
  PADM.color.copy(COL_TIRA).lerp(COL_ACIDO, kRojo(t));
  colocarMovil(t);
  if (PH.group.visible) pintarPantalla(t);
  DISCO.visible = false;
  cam.updateMatrixWorld(true);
}
function render3D(t) {
  update(t);
  const L = lupaActiva(t);
  if (L) {
    animaLupa(t);
    renderer.setRenderTarget(RT); renderer.render(LS1, LC1); renderer.setRenderTarget(null);
    ponDisco(L.L, (L.L.r - 5) * L.s0); DISCO.visible = L.s0 > 0.02; DISCO.material.opacity = cl(L.a * 1.2);
  }
  renderer.render(scene, cam);
  DISCO.visible = false;
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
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
// etiqueta de opción: letra en un círculo + texto (est 0 normal · 1 la buena, en verde con ✓ · 2 apagada)
const OPX = 56;
function medidaOp(texto, est) { g.font = `400 ${OPX}px Bebas`; return g.measureText(texto).width + 120 + (est === 1 ? 64 : 0); }
function cajaOp(letra, texto, est, k = 1, brillo = 0) {
  const w = medidaOp(texto, est), h = 86, col = est === 1 ? GREEN2 : GOLD2;
  g.save(); g.scale(k, k); if (est === 2) g.globalAlpha *= 0.38;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = est === 1 ? 'rgba(8,34,18,0.94)' : 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 5 + 4 * brillo; g.strokeStyle = col; g.stroke();
  const bx = -w / 2 + 46; g.beginPath(); g.arc(bx, 0, 29, 0, 7); g.fillStyle = col; g.fill();
  txt(letra, bx, 18, 50, '#0A0C10', 400, 'center', 'Bebas');
  txt(texto, bx + 44, 20, OPX, '#FFFFFF', 400, 'left', 'Bebas');
  if (est === 1) check(w / 2 - 40, 1, 1.05, GREEN2);
  g.restore();
}
function etiqueta(texto, col, px = 60) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 70, h = px * 1.42;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return w; }
function pastilla(x, y, texto, col, colT = '#0A0C10', px = 50) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56, h = px * 1.3; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = col; g.fill(); txt(texto, x, y + px * 0.36, px, colT, 400, 'center', 'Bebas'); }

// 1 · la fuga
function rotuloFuga(t) {
  const a = win(t, T.bidon - 0.12, T.ph2 - 0.05); if (a <= 0.01) return;
  const des = t > T.desconocido - 0.08, s = des ? '⚠️ LÍQUIDO DESCONOCIDO' : '⚠️ FUGA';
  g.font = '400 58px Bebas'; const w = g.measureText(s).width + 70;
  rotulo(a, VALV.clone().addScaledVector(V0, 0.1).add(V(0, -0.06, 0)), -40, -300, w, 84, () => { const sp = des ? pop(t, T.desconocido - 0.08, 0.4) : pop(t, T.bidon - 0.12, 0.4); g.scale(sp, sp); etiqueta(s, RED2, 58); }, 1300);
}
// 2 y 5 · las cuatro opciones, cada una con su escala de pH (0–14) y el tramo que dice, marcado al oírla
const OPS = [['A', 'PH > 10', 'opA', 10, 14], ['B', 'PH = 7', 'opB', 7, 7], ['C', 'PH > 7', 'opC', 7, 14], ['D', 'PH < 7', 'opD', 0, 7]];
const ROW_Y = [990, 1094, 1198, 1302], OPX0 = 36, BX0 = 436, BX1 = 1036, BH = 30;
const xph = p => BX0 + (BX1 - BX0) * p / 14;
function barra(y, p0, p1, est, k) {
  g.save(); if (est === 2) g.globalAlpha *= 0.38;
  rr(BX0, y - BH / 2, BX1 - BX0, BH, BH / 2); g.fillStyle = 'rgba(8,10,14,0.86)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.32)'; for (let p = 1; p < 14; p++) if (p !== 7) g.fillRect(xph(p) - 1, y - 5, 2, 10);
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(xph(7) - 1.5, y - BH / 2 - 7, 3, BH + 14);
  if (p1 > p0) {
    const x0 = xph(p0) + 4, x1 = x0 + (xph(p1) - 4 - x0) * k;
    if (x1 > x0 + 6) {
      rr(x0, y - BH / 2 + 5, x1 - x0, BH - 10, (BH - 10) / 2);
      if (est === 1) { const gr = g.createLinearGradient(xph(0), 0, xph(7), 0); gr.addColorStop(0, '#E3262C'); gr.addColorStop(0.5, '#F2861F'); gr.addColorStop(1, '#F4D02A'); g.fillStyle = gr; }
      else g.fillStyle = GOLD2;
      g.fill();
    }
  } else { const x = xph(p0); rr(x - 9, y - BH / 2 - 10, 18, BH + 20, 9); g.fillStyle = GOLD2; g.fill(); }
  g.restore();
}
function opciones(t) {
  const a2 = win(t, T.opA - 0.15, T.caloria - 0.2), a5 = win(t, T.y5 - 0.1, TL.ph0 + 0.1), a = Math.max(a2, a5); if (a <= 0.01) return;
  const vuelta = t > T.y5 - 0.2, ok = vuelta && t > T.menor5 - 0.05, dD = vuelta && !ok && t > T.d5 - 0.08;
  // los números de la escala, encima de la primera barra
  g.save(); g.globalAlpha = a * cl(pr(t, vuelta ? T.y5 - 0.1 : T.opA - 0.1, 0.3) * 1.5);
  for (const p of [0, 7, 14]) { const x = xph(p); rr(x - 30, ROW_Y[0] - 82, 60, 44, 14); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill(); txt(String(p), x, ROW_Y[0] - 46, 40, '#FFFFFF', 400, 'center', 'Bebas'); }
  g.restore();
  OPS.forEach(([L, s, c, p0, p1], i) => {
    const t0 = vuelta ? T.y5 - 0.05 + i * 0.08 : T[c] - 0.08, k = pr(t, t0, 0.3); if (k <= 0) return;
    const est = ok ? (i === 3 ? 1 : 2) : 0, y = ROW_Y[i];
    const sp = ok && i === 3 ? pop(t, T.menor5 - 0.05, 0.4) : dD && i === 3 ? 1 + 0.09 * Math.sin(Math.PI * pr(t, T.d5 - 0.08, 0.4)) : bk(k);
    g.save(); g.globalAlpha = a * cl(k * 1.6);
    const w = medidaOp(s, est); g.save(); g.translate(OPX0 + w / 2, y); cajaOp(L, s, est, sp, dD && i === 3 ? 1 : 0); g.restore();
    barra(y, p0, p1, est, e3(pr(t, t0 + 0.05, 0.35)));
    g.restore();
  });
  // al oír «menor»: el tramo 0–7 es el ÁCIDO
  const kA = pr(t, T.menor5 - 0.05, 0.3);
  if (vuelta && kA > 0) { g.save(); g.globalAlpha = a * kA; const s = pop(t, T.menor5 - 0.05, 0.4); g.translate(xph(3.5), ROW_Y[3] - 52); g.scale(s, s); pastilla(0, 0, 'ÁCIDO', GREEN2, '#06140c', 40); g.restore(); }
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
// 3 · la caloría (D ✓ al oír «cuatro»)
function tarjetaCal(t) {
  const a = win(t, T.caloria - 0.1, T.solido - 0.12); if (a <= 0.01) return;
  const ok = t > T.cuatro - 0.05;
  const ops = ['2,345 J', '1,23 J', '5,9007 J', '4,1868 J'].map((s, i) => ['ABCD'[i], s, pr(t, T.caloria + i * 0.09, 0.25), ok ? (i === 3 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.caloria - 0.1, 0.45), ['1 CALORÍA (CAL) =', '¿CUÁNTOS JULIOS (J)?'], ops, 1730);
}
// 4 · de sólido a gas (B ✓ al oír «sublimación»)
function tarjetaSub(t) {
  const a = win(t, T.solido - 0.1, T.y5 - 0.12); if (a <= 0.01) return;
  const ok = t > T.sublimacion - 0.05;
  const ops = ['VAPORIZACIÓN', 'SUBLIMACIÓN', 'FUSIÓN', 'CONDENSACIÓN'].map((s, i) => ['ABCD'[i], s, pr(t, T.solido + i * 0.09, 0.25), ok ? (i === 1 ? 1 : 2) : 0]);
  tarjeta(a, pop(t, T.solido - 0.1, 0.45), ['CAMBIO DE ESTADO:', 'DE SÓLIDO A GAS'], ops, 1730);
}
// 6 · la placa BOMBERADOS, el precio y la frase de Adrián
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
    opciones(t);
    const L = lupaActiva(t);
    if (L) anillo(LUPA1, L.a, L.s0, PUNTA);
    tarjetaCal(t);
    tarjetaSub(t);
    // los rótulos grandes (abajo, en TY)
    punchText(['¿CUÁNDO', 'ES', 'ÁCIDO?'], ['ÁCIDO?'], win(t, -1, T.comenta - 0.1), TY, GOLD2, 116);
    punchText(['💬', 'COMENTA', 'TU', 'LETRA'], ['LETRA'], win(t, T.comenta - 0.1, T.caloria - 0.3), TY, GOLD2, 104);
    apoyo(['RESPUESTA AL FINAL'], win(t, T.respuesta - 0.12, T.caloria - 0.3), TY + 150, 52);
    punchText(['¿Y', 'CUÁNDO', 'ES', 'ÁCIDO?'], ['ÁCIDO?'], win(t, T.y5 - 0.1, T.menor5 - 0.05), TY, GOLD2, 110);
    punchText(['D', '·', 'PH', '<', '7', '·', 'ÁCIDO', '✓'], ['D', 'ÁCIDO', '✓'], win(t, T.menor5 - 0.05, TL.ph0 + 0.1), TY, GREEN2, 110);
    placa(t);
  } else if (window.COVER_LUPA) { const L = lupaActiva(t); if (L) anillo(LUPA1, L.a, L.s0, PUNTA); }
  if (window.DBG_MARK) {
    for (const [P, c] of [[VALV, '#ff0'], [IMP, '#f0f'], [B1C, '#0ff'], [PUNTA, '#f80']]) { const p = proj(P); g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, get AB() { return AB; }, get B1() { return B1; }, get B2() { return B2; }, LS1, LC1, proj, IMP, VALV, PUNTA };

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
  } catch (e) { window.failed = 'ph: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
