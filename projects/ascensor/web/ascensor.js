// «El ascensor de Otis» · ascensor.js — el ascensor de HOY por dentro, en corte.
// Hueco de hormigón cortado por un plano vertical (z = ZC: lo que queda delante no existe; las caras cortadas, más claras), guías en T
// de acero, cabina de acero inoxidable con su bastidor (montantes, cabezal, travesaño inferior, rozaderas), dos personas dentro, seis
// cables de acero (Ø 12 mm) que suben a la polea tractora y bajan al contrapeso por la polea de desvío, el LIMITADOR DE VELOCIDAD arriba
// (polea con dos contrapesos que se abren con la velocidad y se traban en una corona dentada) con su cable en bucle hasta la polea tensora
// del foso, atado a la palanca de la cabina, y el PARACAÍDAS: dos cajas de acero que abrazan la hoja de las guías bajo la cabina, con
// cuñas dentadas que suben por un plano inclinado y muerden la guía (la caja de la izquierda está cortada para verlas).
// Planos: cables (4,72 s), paracaidas (7,58 s), cierre (1,73 s). Todo se mueve con o.dur y las marcas o.m (segundos desde el inicio del plano).
// Los tres son UNA sola cámara sin cortes (RECORRIDO): el último fotograma de cada plano = el primero del siguiente, con la misma velocidad;
// «cables» entra desde lo oscuro bajando deprisa y «cierre» sale subiendo hacia lo oscuro.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cl, sm, eo, eio, lerp, rnd, torno, ruido, camara } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
let R = null, A = null;   // kit de realismo y estado de la pieza
export const DBG = {};    // para medir y depurar desde fuera (capture.mjs EVAL)

// ------------------------------------------------------------------ medidas (metros, mundo: x a la derecha, y arriba, la cámara en +z)
const ZC = 0.55;                                       // plano de corte
const XI0 = -1.05, XI1 = 1.30, ZF = -1.0, ESP = 0.2, HT = 27.0;   // hueco: paredes interiores, fondo, espesor, alto
const PISO = k => 1.2 + 3 * k, NP = 8;
const Y0 = PISO(3);                                    // la cabina, parada en el piso 3 (el contrapeso queda arriba, a su lado)
const XG = 0.79, HB = 0.062, EB = 0.0079, PIE = 0.010, APIE = 0.0445;   // guía T89/B: punta de la hoja, alto de hoja, medio espesor, pie
const YB = -0.58;                                      // centro de las cajas del paracaídas (coordenadas de la cabina)
const YS = 3.03;                                       // donde los cables entran en los casquillos (cabina)
const XK = k => (k - 2.5) * 0.06;                      // los seis cables en el amarre de la cabina
const GK = k => (k - 2.5) * 0.016;                     // y en las gargantas de las poleas (paso 16 mm)
const RC = 0.006, LAY = 0.075;                         // cable: radio y paso del cableado
const U = V(0.886, 0, -0.464), N = V(0.464, 0, 0.886); // plano de las poleas (u, y) y su eje (n)
const TP = { x: 0.230, y: 26.0, z: -0.121, r: 0.26 };  // polea tractora (su lado de la cabina cae en x = z = 0)
const DP = { x: 0.873, y: 25.1, z: -0.457, r: 0.20 };  // polea de desvío (su lado derecho cae sobre el contrapeso)
const BETA = 0.6266;                                   // 35,9°: tangente exterior entre las dos poleas
const CWX = 1.05, CWZ = -0.55, CWH = 3.0, CWS = 3.34;   // contrapeso: centro, alto, casquillos
const cwY = yc => 22.8 - yc;                           // 1:1: el contrapeso baja lo que sube la cabina
const GV = { x: -0.845, y: 25.3, z: 0.39, r: 0.11 }, RGC = 0.004, ZG = 0.388;   // limitador y su cable (Ø 8 mm)
const TY = 0.75;                                       // polea tensora del foso
const EJE = { y: -0.425, z: -0.14 }, LB = 0.14, LP = 0.53, F0 = -5 * PI / 180;  // eje de sincronismo, manivela, palanca
const DC = 0.035 * LP / LB;                            // lo que baja la cabina respecto al cable parado hasta que las cuñas tocan
const ROT = [2, 0, 4, 1, 5, 3];                        // orden en que se rompen los cables
const SOBRE = 2;                                       // el cable que queda («podría sostenerlo él solo»)
const ZM = 0.0365, NMU = 260, NF = 10;                 // muelles de los contrapesos del limitador (plano z, puntos) y copias de la estela

// ------------------------------------------------------------------ utilidades de geometría
const caja = (x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
const cajaR = (x0, x1, y0, y1, z0, z1, r = 0.003) => { const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0); const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
// cilindro entre dos puntos
function cil(a, b, r, n = 12, r2) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2 ?? r, r, d.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
const hex = (a, b, r) => cil(a, b, r, 6);
function fusion(L) {
  const gs = L.map(g => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); h.clearGroups(); return h; });
  return mergeGeometries(gs, false);
}
const uvm = (g, m) => R.uvMundo(g, m);
// UV a lo largo de y (rayas verticales de mecanizado)
function uvY(g, esc = 1) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / esc, (p.getX(i) + p.getZ(i)) / esc * 4); uv.needsUpdate = true; return g; }
function malla(G, g, m, sombra = true, recibe = true) { const o = new THREE.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = recibe; G.add(o); return o; }

// tubo a lo largo de una polilínea que se rehace en cada fotograma (cables): maxP puntos, rad lados
function tuboGeo(maxP, rad = 8) {
  const g = new THREE.BufferGeometry(), nv = maxP * (rad + 1);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
  const I = []; for (let i = 0; i < maxP - 1; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setIndex(I); g.userData = { maxP, rad };
  for (const k of ['position', 'normal', 'uv']) g.attributes[k].setUsage(THREE.DynamicDrawUsage);
  return g;
}
const _t = V(0, 0, 0), _n = V(0, 0, 0), _b = V(0, 0, 0), _np = V(0, 0, 0);
function tuboSet(g, pts, r, u0 = 0, lay = LAY) {
  const n = Math.min(pts.length, g.userData.maxP), rad = g.userData.rad, P = g.attributes.position.array, NN = g.attributes.normal.array, UV = g.attributes.uv.array;
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (i === 0) _t.subVectors(pts[1], pts[0]); else if (i === n - 1) _t.subVectors(pts[n - 1], pts[n - 2]); else _t.subVectors(pts[i + 1], pts[i - 1]);
    _t.normalize();
    if (i === 0) { _n.set(0, 0, 1); if (Math.abs(_t.z) > 0.9) _n.set(1, 0, 0); } else _n.copy(_np);
    _n.addScaledVector(_t, -_n.dot(_t)).normalize(); _np.copy(_n); _b.crossVectors(_t, _n);
    if (i > 0) s += pts[i].distanceTo(pts[i - 1]);
    for (let j = 0; j <= rad; j++) {
      const a = j / rad * 2 * PI, c = Math.cos(a), sn = Math.sin(a), q = i * (rad + 1) + j;
      const nx = _n.x * c + _b.x * sn, ny = _n.y * c + _b.y * sn, nz = _n.z * c + _b.z * sn;
      P[q * 3] = pts[i].x + nx * r; P[q * 3 + 1] = pts[i].y + ny * r; P[q * 3 + 2] = pts[i].z + nz * r;
      NN[q * 3] = nx; NN[q * 3 + 1] = ny; NN[q * 3 + 2] = nz; UV[q * 2] = (u0 + s) / lay; UV[q * 2 + 1] = j / rad;
    }
  }
  g.setDrawRange(0, (n - 1) * rad * 6);
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.attributes.uv.needsUpdate = true;
}
// tubo fijo (arcos de las poleas, muelles)
function tuboFijo(pts, r, rad = 8, lay = LAY) { const g = tuboGeo(pts.length, rad); tuboSet(g, pts, r, 0, lay); g.setDrawRange(0, Infinity); g.computeBoundingSphere(); return g; }
const arco = (C, r, a0, a1, n, g, plano = 'u') => {   // puntos de un arco: plano 'u' = (U, y) de las poleas, 'xy' = (x, y)
  const P = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), c = Math.cos(a) * r, s = Math.sin(a) * r; P.push(plano === 'u' ? V(C.x + c * U.x + g * N.x, C.y + s, C.z + c * U.z + g * N.z) : V(C.x + c, C.y + s, C.z)); }
  return P;
};
const enPolea = (C, r, a, g) => V(C.x + Math.cos(a) * r * U.x + g * N.x, C.y + Math.sin(a) * r, C.z + Math.cos(a) * r * U.z + g * N.z);

// ------------------------------------------------------------------ texturas procedurales
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); f(im.data); g.putImageData(im, 0, 0); return c; }
function texC(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function normales(H, w, h, k) {
  return texC(lienzo(w, h, d => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H[y * w + (x + 1) % w] - H[y * w + (x - 1 + w) % w]) * k, dy = (H[((y + 1) % h) * w + x] - H[((y - 1 + h) % h) * w + x]) * k;
      const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }), false);
}
function grises(H, w, h, f, srgb) {
  return texC(lienzo(w, h, d => { for (let i = 0; i < w * h; i++) { const v = f(H[i], i); const [r, g, b] = Array.isArray(v) ? v : [v, v, v]; d[i * 4] = cl(r) * 255; d[i * 4 + 1] = cl(g) * 255; d[i * 4 + 2] = cl(b) * 255; d[i * 4 + 3] = 255; } }), srgb);
}
// cable de seis cordones: u a lo largo (un paso de cableado por baldosa), v alrededor
function texCable() {
  const w = 128, h = 64, H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = x / w, a = y / h, f = (((a - s) * 6) % 1 + 1) % 1, c = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
    const g = (((f * 2.6 + s * 10) % 1) + 1) % 1, wv = Math.sqrt(Math.max(0, 1 - (2 * g - 1) ** 2));
    H[y * w + x] = c * (0.82 + 0.18 * wv);
  }
  return { nor: normales(H, w, h, 2.4), col: grises(H, w, h, v => 0.34 + 0.66 * v, true) };
}
// acero cepillado: rayas finas a lo largo de u
function texCepillado() {
  const w = 512, h = 512, H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const r0 = rnd(y * 1.31 + 7), r1 = rnd(y * 0.73 + 3); for (let x = 0; x < w; x++) H[y * w + x] = r0 * 0.6 + 0.4 * rnd(Math.floor((x + r1 * w) / (30 + r1 * 120)) * 3.7 + y * 0.917); }
  return { nor: normales(H, w, h, 0.5), rough: grises(H, w, h, v => 0.78 + 0.3 * v) };
}
function texGranito() {
  const w = 512, h = 512, n = ruido(w, h, 48, 4, 5);
  return grises(n, w, h, (v, i) => {
    const r = rnd(i * 0.37 + 1.3), q = rnd(Math.floor(i / 3) * 0.71 + 9.1);
    let c = 0.17 + 0.07 * v; if (r > 0.984 || q > 0.995) c = 0.62 + 0.2 * r; else if (r < 0.05) c = 0.05;
    return [c * 0.98, c, c * 1.03];
  }, true);
}

function materiales() {
  const tc = texCable(), cep = texCepillado(), hn = ruido(256, 256, 20, 4, 9), nh = normales(hn, 256, 256, 5);
  const M = {
    horm: R.pbr('hormigon_hueco', { color: new THREE.Color().setRGB(0.40, 0.45, 0.64), rough: 1 }),
    corte: new THREE.MeshStandardMaterial({ color: 0x8e8c88, roughness: 0.92, metalness: 0, normalMap: nh, normalScale: new THREE.Vector2(0.25, 0.25) }),
    hoja: new THREE.MeshStandardMaterial({ color: 0xa9adb2, metalness: 1, roughness: 0.32, normalMap: cep.nor, normalScale: new THREE.Vector2(0.35, 0.35), roughnessMap: cep.rough }),
    guia: new THREE.MeshStandardMaterial({ color: 0x2a2c2f, metalness: 0.5, roughness: 0.62 }),
    galv: new THREE.MeshStandardMaterial({ color: 0x9ea3a7, metalness: 0.85, roughness: 0.45, normalMap: nh, normalScale: new THREE.Vector2(0.15, 0.15) }),
    inox: new THREE.MeshStandardMaterial({ color: 0xc4c7ca, metalness: 1, roughness: 0.3, normalMap: cep.nor, normalScale: new THREE.Vector2(0.25, 0.25), roughnessMap: cep.rough }),
    pulido: new THREE.MeshStandardMaterial({ color: 0xd0d2d4, metalness: 1, roughness: 0.14 }),
    marco: new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.35, roughness: 0.52 }),
    chapa: new THREE.MeshStandardMaterial({ color: 0x777c82, metalness: 0.45, roughness: 0.5 }),
    blanco: new THREE.MeshStandardMaterial({ color: 0xe9e8e4, metalness: 0, roughness: 0.55 }),
    techo: R.pbr('chapa_lisa', { color: 0x8d9196, metal: 0.85, rough: 0.6, sinColor: true }),
    suelo: new THREE.MeshStandardMaterial({ map: texGranito(), roughness: 0.3, metalness: 0 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xb6b9bc, metalness: 0.9, roughness: 0.35 }),
    puerta: new THREE.MeshStandardMaterial({ color: 0x585c61, metalness: 0.3, roughness: 0.55 }),
    hierro: new THREE.MeshStandardMaterial({ color: 0x6d6f72, metalness: 0.2, roughness: 0.78, normalMap: nh, normalScale: new THREE.Vector2(0.5, 0.5) }),
    acero: new THREE.MeshStandardMaterial({ color: 0xaeb2b7, metalness: 1, roughness: 0.24 }),
    templado: new THREE.MeshStandardMaterial({ color: 0x7d8288, metalness: 1, roughness: 0.3 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.1, roughness: 0.6 }),
    caja: new THREE.MeshStandardMaterial({ color: 0x33373c, metalness: 0.4, roughness: 0.48 }),
    seccion: new THREE.MeshStandardMaterial({ color: 0x26292c, metalness: 0.3, roughness: 0.55 }),  // caras cortadas (cabina): el gris acero del bastidor, algo más oscuro (claras, de cerca parecían un fallo)
    corteAcero: new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.36, normalMap: cep.nor, normalScale: new THREE.Vector2(0.3, 0.3), roughnessMap: cep.rough }),   // corte mecanizado de la caja del paracaídas
    cuna: new THREE.MeshStandardMaterial({ color: 0x59606a, metalness: 0.85, roughness: 0.3 }),      // cuñas: acero templado azulado…
    diente: new THREE.MeshStandardMaterial({ color: 0xd2d5d9, metalness: 1, roughness: 0.2 }),       // …con la cara dentada rectificada
    forro: new THREE.MeshStandardMaterial({ color: 0x25272a, metalness: 0.5, roughness: 0.55 }),     // planos inclinados (oscuros: que se distingan las cuñas)
    corona: new THREE.MeshStandardMaterial({ color: 0x8f9398, metalness: 1, roughness: 0.34 }),
    llanta: new THREE.MeshStandardMaterial({ color: 0x9a9ea3, metalness: 1, roughness: 0.28 }),
    palanca: new THREE.MeshStandardMaterial({ color: 0x3b3f45, metalness: 0.45, roughness: 0.38 }),
    led: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff4e6, emissiveIntensity: 1.5 }),
    lampara: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffecd2, emissiveIntensity: 2.2 }),
    motor: new THREE.MeshStandardMaterial({ color: 0x34393f, metalness: 0.25, roughness: 0.5 }),
    muelle: new THREE.MeshStandardMaterial({ color: 0x4d5156, metalness: 0.75, roughness: 0.38 }),
    seta: new THREE.MeshStandardMaterial({ color: 0x6e2220, metalness: 0.1, roughness: 0.45 }),
    fresco: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.26 }),
    raya: new THREE.MeshStandardMaterial({ color: 0xe2e3e4, metalness: 1, roughness: 0.16, normalMap: cep.nor, normalScale: new THREE.Vector2(0.6, 0.6), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    chispa: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
  const cable = () => new THREE.MeshStandardMaterial({ color: 0x7d8084, map: tc.col, normalMap: tc.nor, normalScale: new THREE.Vector2(1, 1), metalness: 0.7, roughness: 0.45 });
  M.cables = [0, 1, 2, 3, 4, 5].map(cable);
  M.cableGov = cable();
  return M;
}

// ------------------------------------------------------------------ HUECO: paredes, foso, techo, puertas de piso, lámparas
function hueco(G, M) {
  const mc = [M.horm, M.horm, M.horm, M.horm, M.corte, M.horm];
  for (const g of [caja(XI0 - ESP, XI0, -0.4, HT, ZF - ESP, ZC), caja(XI1, XI1 + ESP, -0.4, HT, ZF - ESP, ZC), caja(XI0, XI1, -0.4, 0, ZF, ZC), caja(XI0 - ESP, XI1 + ESP, HT, HT + 0.3, ZF - ESP, ZC)])
    malla(G, uvm(g, 2.4), mc, false, true);
  malla(G, uvm(caja(XI0, XI1, -0.4, HT, ZF - ESP, ZF), 2.4), M.horm, false, true);
  const alu = [], pu = [], gal = [], lam = [], neg = [];
  for (let k = 0; k < NP; k++) {
    const y = PISO(k);
    alu.push(caja(-0.56, 0.56, y - 0.035, y, -1.0, -0.875));                                  // umbral
    gal.push(caja(-0.56, 0.56, y - 0.42, y - 0.035, -0.884, -0.878));                          // faldón bajo el umbral
    pu.push(cajaR(-0.455, -0.002, y + 0.004, y + 2.10, -0.975, -0.947, 0.004), cajaR(0.002, 0.455, y + 0.004, y + 2.10, -0.975, -0.947, 0.004));   // hojas
    gal.push(caja(-0.64, 0.64, y + 2.13, y + 2.42, -0.998, -0.938), caja(-0.62, 0.62, y + 2.17, y + 2.20, -0.938, -0.928));   // dintel y carril
    for (const x of [-0.36, -0.10, 0.10, 0.36]) neg.push(cil(V(x, y + 2.185, -0.927), V(x, y + 2.185, -0.918), 0.022, 16));   // ruedas de colgar
    gal.push(caja(0.785, 0.935, y + 2.45, y + 2.59, -1.0, -0.99));                             // lámpara del hueco
    lam.push(cajaR(0.80, 0.92, y + 2.47, y + 2.57, -0.99, -0.955, 0.01));
  }
  // cable de mando y canaleta junto a la pared del fondo (a la izquierda)
  gal.push(caja(-0.98, -0.90, 0.2, HT - 0.4, -0.998, -0.975));
  malla(G, fusion(alu), M.alu); malla(G, fusion(pu), M.puerta); malla(G, fusion(gal), M.galv); malla(G, fusion(neg), M.negro, false);
  malla(G, fusion(lam), M.lampara, false, false);
  // foso: amortiguadores de cabina y de contrapeso
  const amo = [], amoN = [];
  for (const [x, z, h] of [[0, 0, 0.42], [CWX, CWZ, 0.36]]) {
    amo.push(caja(x - 0.12, x + 0.12, 0, 0.12, z - 0.12, z + 0.12));
    amoN.push(cil(V(x, 0.12, z), V(x, h, z), 0.075, 24));
    amo.push(cil(V(x, h, z), V(x, h + 0.02, z), 0.09, 24));
  }
  malla(G, fusion(amo), M.marco); malla(G, fusion(amoN), M.negro);
}

// ------------------------------------------------------------------ GUÍAS en T (cabina y contrapeso) con sus soportes
function guias(G, M) {
  const hoja = [], pie = [], sop = [], tor = [];
  for (const s of [-1, 1]) {
    const xa = s * XG, xb = s * (XG + HB), xc = s * (XG + HB + PIE), lo = Math.min, hi = Math.max;
    hoja.push(uvY(caja(lo(xa, xb), hi(xa, xb), -0.3, 26.6, -EB, EB), 0.7));
    pie.push(caja(lo(xb, xc), hi(xb, xc), -0.3, 26.6, -APIE, APIE));
    const xw = s < 0 ? XI0 : XI1;
    for (let y = 2; y < 26; y += 2) {
      sop.push(caja(lo(xw, xw - s * 0.012), hi(xw, xw - s * 0.012), y - 0.11, y + 0.11, -0.10, 0.10));                    // placa de anclaje
      for (const z of [-0.075, 0.075]) sop.push(caja(lo(xw - s * 0.012, xc + s * 0.013), hi(xw - s * 0.012, xc + s * 0.013), y - 0.05, y + 0.05, z - 0.004, z + 0.004));   // escuadras
      sop.push(caja(lo(xc, xc + s * 0.013), hi(xc, xc + s * 0.013), y - 0.06, y + 0.06, -0.09, 0.09));                    // placa contra el pie
      for (const z of [-1, 1]) {
        sop.push(caja(lo(xb, xb - s * 0.010), hi(xb, xb - s * 0.010), y - 0.03, y + 0.03, z * 0.028, z * 0.058));           // grapas
        tor.push(hex(V(xb - s * 0.010, y, z * 0.05), V(xb - s * 0.0135, y, z * 0.05), 0.008));
        for (const w of [-1, 1]) tor.push(hex(V(xw - s * 0.012, y + w * 0.075, z * 0.06), V(xw - s * 0.02, y + w * 0.075, z * 0.06), 0.009));
      }
    }
    for (const y of [5, 11, 17, 23]) {   // bridas de empalme detrás del pie (entre soportes)
      sop.push(caja(lo(xc, xc + s * 0.012), hi(xc, xc + s * 0.012), y - 0.3, y + 0.3, -0.06, 0.06));
      for (const yy of [-0.22, -0.08, 0.08, 0.22]) for (const z of [-0.035, 0.035]) tor.push(hex(V(xb, y + yy, z), V(xb - s * 0.006, y + yy, z), 0.008));
    }
  }
  // guías del contrapeso (T70), hojas hacia el contrapeso, sujetas a la pared derecha
  for (const [zt, sz] of [[-0.87, -1], [-0.23, 1]]) {   // punta de la hoja y hacia dónde queda el pie
    const zb = zt + sz * 0.065, zc = zb + sz * 0.008, lo = Math.min, hi = Math.max;
    hoja.push(uvY(caja(CWX - 0.0045, CWX + 0.0045, -0.3, 26.6, lo(zt, zb), hi(zt, zb)), 0.7));
    pie.push(caja(CWX - 0.035, CWX + 0.035, -0.3, 26.6, lo(zb, zc), hi(zb, zc)));
    for (let y = 2; y < 26; y += 2) {
      sop.push(caja(CWX - 0.05, XI1 - 0.012, y - 0.05, y + 0.05, lo(zc, zc + sz * 0.012), hi(zc, zc + sz * 0.012)));
      sop.push(caja(XI1 - 0.012, XI1, y - 0.10, y + 0.10, lo(zc - sz * 0.03, zc + sz * 0.05), hi(zc - sz * 0.03, zc + sz * 0.05)));
      for (const x of [-1, 1]) { sop.push(caja(CWX + x * 0.02 - 0.012, CWX + x * 0.02 + 0.012, y - 0.025, y + 0.025, lo(zb, zb - sz * 0.008), hi(zb, zb - sz * 0.008))); tor.push(hex(V(CWX + x * 0.025, y, zb - sz * 0.008), V(CWX + x * 0.025, y, zb - sz * 0.012), 0.007)); }
    }
  }
  malla(G, fusion(hoja), M.hoja); malla(G, fusion(pie), M.guia); malla(G, fusion(sop), M.galv); malla(G, fusion(tor), M.acero, false);
}

// ------------------------------------------------------------------ CABINA (origen: centro del suelo) con bastidor, paracaídas y personas
async function cabina(M) {
  const C = new THREE.Group(); C.name = 'cabina';
  const caraCorte = m => [m, m, m, m, M.seccion, m];
  // plataforma, suelo de granito, umbral
  malla(C, caja(-0.62, 0.62, -0.16, -0.02, -0.80, ZC), caraCorte(M.marco));
  malla(C, uvm(caja(-0.55, 0.55, -0.02, 0, -0.70, ZC), 0.9), [M.suelo, M.suelo, M.suelo, M.suelo, M.seccion, M.suelo]);
  malla(C, caja(-0.45, 0.45, -0.03, 0.0, -0.845, -0.70), M.alu);
  // paredes laterales: inoxidable por dentro, chapa por fuera
  for (const s of [-1, 1]) {
    const g = uvm(caja(s * 0.55, s * 0.60, 0, 2.25, -0.75, ZC), 1.2), dentro = M.inox, fuera = M.chapa;
    malla(C, g, s < 0 ? [dentro, fuera, fuera, fuera, M.seccion, fuera] : [fuera, dentro, fuera, fuera, M.seccion, fuera]);
  }
  // pared de las puertas (jambas y dintel) y las dos hojas de la puerta de cabina
  const fr = [M.chapa, M.chapa, M.chapa, M.chapa, M.inox, M.chapa];
  for (const [a, b] of [[-0.55, -0.40], [0.40, 0.55]]) malla(C, uvm(caja(a, b, 0, 2.25, -0.75, -0.70), 1.2), fr);
  malla(C, uvm(caja(-0.40, 0.40, 2.10, 2.25, -0.75, -0.70), 1.2), fr);
  for (const [a, b] of [[-0.42, -0.0015], [0.0015, 0.42]]) malla(C, uvm(caja(a, b, 0.004, 2.12, -0.79, -0.77), 1.2), fr);
  // techo interior con panel de luz, techo exterior de chapa estriada
  malla(C, caja(-0.55, 0.55, 2.20, 2.25, -0.70, ZC), [M.blanco, M.blanco, M.blanco, M.blanco, M.seccion, M.blanco]);
  malla(C, caja(-0.43, 0.43, 2.192, 2.20, -0.58, 0.40), M.led, false, false);
  malla(C, uvm(caja(-0.62, 0.62, 2.25, 2.30, -0.80, ZC), 0.5), [M.techo, M.techo, M.techo, M.techo, M.seccion, M.techo]);
  // pasamanos y botonera (botones sin números)
  const pas = [];
  for (const s of [-1, 1]) { pas.push(cil(V(s * 0.515, 0.9, -0.56), V(s * 0.515, 0.9, 0.46), 0.016, 16)); for (const z of [-0.47, 0.37]) pas.push(cil(V(s * 0.55, 0.9, z), V(s * 0.515, 0.9, z), 0.009, 10)); }
  malla(C, fusion(pas), M.pulido);
  malla(C, cajaR(0.43, 0.52, 0.85, 1.45, -0.70, -0.688, 0.003), M.inox);
  const bot = [];
  for (let i = 0; i < 4; i++) for (const x of [0.455, 0.495]) bot.push(cil(V(x, 1.05 + i * 0.075, -0.688), V(x, 1.05 + i * 0.075, -0.683), 0.012, 20));
  malla(C, fusion(bot), M.negro, false);
  // ---------------------------------------------------------------- bastidor (acero pintado antracita)
  const mar = [];
  for (const s of [-1, 1]) mar.push(caja(s * 0.64, s * 0.72, -0.16, 2.62, -0.08, 0.08));                 // montantes
  mar.push(caja(-0.64, 0.64, 2.42, 2.62, 0.025, 0.08), caja(-0.64, 0.64, 2.42, 2.62, -0.08, -0.025));  // cabezal (dos U)
  mar.push(caja(-0.76, 0.76, -0.36, -0.16, 0.025, 0.08), caja(-0.76, 0.76, -0.36, -0.16, -0.08, -0.025)); // travesaño inferior
  mar.push(caja(-0.15, 0.15, -0.40, -0.36, -0.07, 0.07));                                               // tope del amortiguador
  for (const s of [-1, 1]) for (const z of [-1, 1]) {                                                    // tirantes de la plataforma
    const a = V(s * 0.628, -0.10, z > 0 ? 0.46 : -0.72), b = V(s * 0.68, 1.05, z * 0.088);
    mar.push(cil(a, b, 0.009, 10), caja(s * 0.645, s * 0.715, 1.0, 1.1, z * 0.08, z * 0.095));
  }
  malla(C, fusion(mar), M.marco);
  // barandilla del techo (tubo cuadrado galvanizado), operador de puertas, caja de inspección
  const bar = [];
  for (const s of [-1, 1]) {
    for (const z of [-0.72, 0.42]) bar.push(caja(s * 0.565, s * 0.595, 2.30, 3.0, z - 0.015, z + 0.015));
    for (const y of [2.65, 2.985]) bar.push(caja(s * 0.565, s * 0.595, y - 0.015, y + 0.015, -0.735, ZC));
    bar.push(caja(s * 0.575, s * 0.585, 2.30, 2.40, -0.72, ZC));
  }
  for (const y of [2.65, 2.985]) bar.push(caja(-0.58, 0.58, y - 0.015, y + 0.015, -0.735, -0.705));
  malla(C, fusion(bar), [M.galv, M.galv, M.galv, M.galv, M.seccion, M.galv]);
  malla(C, cajaR(-0.50, 0.50, 2.30, 2.47, -0.80, -0.60, 0.01), M.chapa);
  malla(C, cil(V(0.32, 2.38, -0.62), V(0.32, 2.38, -0.50), 0.06, 20), M.motor);
  malla(C, caja(-0.60, 0.60, 2.12, 2.30, -0.83, -0.755), M.chapa);
  malla(C, cajaR(0.22, 0.42, 2.30, 2.43, -0.48, -0.32, 0.008), M.chapa);
  malla(C, cil(V(0.27, 2.43, -0.40), V(0.27, 2.47, -0.40), 0.022, 20), M.seta);
  // amarre de los seis cables: placa, varillas, muelles, tuercas, casquillos de cuña
  const am = [], mue = [], cas = [];
  for (const s of [-1, 1]) am.push(caja(s * 0.22, s * 0.232, 2.62, 2.80, -0.05, 0.05));
  am.push(cajaR(-0.25, 0.25, 2.80, 2.82, -0.05, 0.05, 0.002));
  for (let k = 0; k < 6; k++) {
    const x = XK(k);
    am.push(cil(V(x, 2.632, 0), V(x, 2.86, 0), 0.007, 10), hex(V(x, 2.634, 0), V(x, 2.652, 0), 0.014), cil(V(x, 2.652, 0), V(x, 2.656, 0), 0.021, 16), hex(V(x, 2.82, 0), V(x, 2.835, 0), 0.014));
    const hp = []; for (let i = 0; i <= 140; i++) { const a = i / 140 * 6.5 * 2 * PI; hp.push(V(x + Math.cos(a) * 0.017, 2.659 + i / 140 * 0.138, Math.sin(a) * 0.017)); }
    mue.push(tuboFijo(hp, 0.0032, 6));
    cas.push(torno([[0.001, 0], [0.016, 0], [0.018, 0.03], [0.016, 0.16], [0.011, 0.195], [0.0068, 0.2]], 20).rotateX(-PI / 2).translate(x, 2.835, 0));
  }
  malla(C, fusion(am), M.galv); malla(C, fusion(mue), M.muelle); malla(C, fusion(cas), M.galv);
  // rozaderas (arriba en el cabezal, abajo bajo el paracaídas)
  const roz = [], rozN = [];
  for (const s of [-1, 1]) for (const [y0, y1, soporte] of [[2.62, 2.74, [s * 0.72, s * 0.765]], [-0.86, -0.74, null]]) {
    if (soporte) roz.push(caja(Math.min(...soporte), Math.max(...soporte), y0, y1, -0.03, 0.03));
    else roz.push(caja(Math.min(s * 0.765, s * 0.775), Math.max(s * 0.765, s * 0.775), y1, -0.71, -0.03, 0.03));
    roz.push(caja(Math.min(s * 0.765, s * 0.785), Math.max(s * 0.765, s * 0.785), y0, y1, -0.035, 0.035));
    for (const z of [-1, 1]) rozN.push(caja(Math.min(s * 0.785, s * 0.840), Math.max(s * 0.785, s * 0.840), y0 + 0.005, y1 - 0.005, Math.min(z * 0.0095, z * 0.026), Math.max(z * 0.0095, z * 0.026)));
  }
  malla(C, fusion(roz), M.marco); malla(C, fusion(rozN), M.negro);
  // ---------------------------------------------------------------- PARACAÍDAS: una caja por guía (coordenadas de caja: a hacia la cabina, y, b = z)
  const cajas = [], cunas = [], yugos = [];
  for (const s of [-1, 1]) {
    const B = new THREE.Group(); B.position.set(s * XG, YB, 0); B.scale.x = -s; C.add(B);
    const sec = [M.corteAcero, M.caja, M.caja, M.caja, M.caja, M.caja];   // la cara a = 0,030 (hacia la cabina) es la del corte
    const piezas = [
      [-0.045, 0.030, -0.130, 0.110, 0.042, 0.065], [-0.045, 0.030, -0.130, 0.110, -0.065, -0.042],   // costados
      [0.003, 0.030, 0.090, 0.110, -0.042, 0.042], [-0.045, 0.003, 0.090, 0.110, 0.010, 0.042], [-0.045, 0.003, 0.090, 0.110, -0.042, -0.010],   // tapa
      [0.003, 0.030, -0.130, -0.115, -0.042, 0.042], [-0.045, 0.003, -0.130, -0.115, 0.010, 0.042], [-0.045, 0.003, -0.130, -0.115, -0.042, -0.010],   // fondo
    ];
    for (const p of piezas) malla(B, uvm(caja(...p), 0.12), sec);
    malla(B, caja(0.020, 0.030, 0.110, 0.220, -0.06, 0.06), M.caja);                                   // placa de unión al travesaño
    const tor = [];
    for (const b of [-1, 1]) for (const [a, y] of [[-0.025, 0.06], [-0.025, -0.08], [0.012, 0.06], [0.012, -0.08]]) tor.push(hex(V(a, y, b * 0.065), V(a, y, b * 0.0695), 0.0055));
    for (const b of [-1, 1]) for (const y of [0.13, 0.19]) tor.push(hex(V(0.030, y, b * 0.04), V(0.0345, y, b * 0.04), 0.0065));
    malla(B, fusion(tor), M.galv);
    // planos inclinados (pendiente 0,1) por dentro de los costados
    for (const b of [-1, 1]) {
      const sh = new THREE.Shape([new THREE.Vector2(0.042, -0.115), new THREE.Vector2(0.042, 0.090), new THREE.Vector2(0.030 - 0.1 * 0.090, 0.090), new THREE.Vector2(0.030 + 0.1 * 0.115, -0.115)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.068, bevelEnabled: false }); g.rotateY(-PI / 2); g.translate(0.026, 0, 0);
      const m = malla(B, g, M.forro); m.scale.z = b;
    }
    // las dos cuñas dentadas (en reposo: abajo, 3,5 mm separadas de la hoja)
    const pts = [[0.0125, -0.10], [0.040, -0.10], [0.030, 0.0], [0.0125, 0.0]];
    for (let i = 0; i < 10; i++) pts.push([0.0115, -0.01 * i - 0.006], [0.0125, -0.01 * (i + 1)]);
    pts.pop();
    const wsh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const wg = new THREE.ExtrudeGeometry(wsh, { depth: 0.056, bevelEnabled: false }); wg.rotateY(-PI / 2); wg.translate(0.018, 0, 0);
    const par = [];
    for (const b of [-1, 1]) { const m = malla(B, wg, [M.cuna, M.diente]); m.scale.z = b; par.push(m); }
    cunas.push(par);
    // yugo bajo las cuñas y la varilla que sube a la manivela
    const Y = new THREE.Group(); B.add(Y);
    malla(Y, cajaR(0.003, 0.018, -0.109, -0.100, -0.036, 0.036, 0.0015), M.templado);
    malla(Y, cil(V(0.0105, -0.100, 0), V(0.0105, 0.143, 0), 0.003, 10), M.marco);
    yugos.push(Y);
    cajas.push(B);
  }
  // eje de sincronismo, manivelas y palanca del limitador (giran juntos)
  const EJ = new THREE.Group(); EJ.position.set(0, EJE.y, EJE.z); C.add(EJ);
  const ej = [cil(V(-0.786, 0, 0), V(0.786, 0, 0), 0.015, 16)];
  for (const s of [-1, 1]) ej.push(caja(s * 0.773, s * 0.783, -0.012, 0.012, -0.02, LB + 0.012), cil(V(s * 0.770, 0, LB), V(s * 0.786, 0, LB), 0.007, 10));
  ej.push(caja(-0.745, -0.725, -0.015, 0.015, -0.03, LP + 0.02));                                       // palanca
  ej.push(cajaR(-0.758, -0.712, -0.028, 0.028, LP - 0.022, LP + 0.022, 0.003));                         // grapa del cable del limitador
  malla(EJ, fusion(ej), M.palanca);   // pintado antracita (que el rótulo se lea encima y la caja sea lo más claro)
  const coj = [];
  for (const s of [-1, 1]) coj.push(cajaR(s * 0.53, s * 0.57, -0.025, 0.025, -0.025, 0.025, 0.004), caja(s * 0.538, s * 0.562, 0.025, EJE.y * -1 - 0.16, -0.008, 0.008));
  const cj = malla(C, fusion(coj), M.marco); cj.position.set(0, EJE.y, EJE.z);
  // ---------------------------------------------------------------- personas (de espaldas, mirando a las puertas)
  const hom = R.curioso({ seed: 3, cuerpo: 'hombre', abrigo: true, arriba: 0x2f3946, abajo: 0x1e2433, zapatos: 0x1c1c1c });
  hom.posar('movil'); hom.G.position.set(-0.21, 0, -0.26); hom.G.rotation.y = PI; C.add(hom.G);
  const muj = R.curioso({ seed: 6, cuerpo: 'mujer', abrigo: false, manga: 'larga', arriba: 0x8d8f91, abajo: 0x2b3954, movil: false });
  muj.posar('depie', { peso: 0.04 }); muj.G.position.set(0.25, 0, 0.0); muj.G.rotation.y = PI + 0.25; C.add(muj.G);
  const gente = [hom, muj].map(p => ({ p, qc: p.bone.head.quaternion.clone(), qn: p.bone.neck01.quaternion.clone() }));
  // luz de la cabina
  const luz = new THREE.PointLight(0xfff3e6, 2.6, 3.2, 2); luz.position.set(0, 2.0, -0.1); C.add(luz);
  return { G: C, cajas, cunas, yugos, eje: EJ, gente, luz };
}

// ------------------------------------------------------------------ CONTRAPESO (origen: centro de abajo)
function contrapeso(M) {
  const W = new THREE.Group(); W.name = 'contrapeso';
  const mar = [], blo = [], roz = [], am = [], mue = [], cas = [];
  for (const z of [-1, 1]) mar.push(caja(-0.08, 0.08, 0, CWH, Math.min(z * 0.24, z * 0.28), Math.max(z * 0.24, z * 0.28)));
  mar.push(caja(-0.08, 0.08, 0, 0.12, -0.24, 0.24), caja(-0.08, 0.08, CWH - 0.12, CWH, -0.24, 0.24));
  for (let i = 0, y = 0.122; y < CWH - 0.18; i++, y += 0.062) blo.push(cajaR(-0.074 + rnd(i) * 0.003, 0.074 - rnd(i + 9) * 0.003, y, y + 0.058, -0.236, 0.236, 0.004));
  for (const y0 of [0.02, CWH - 0.14]) for (const z of [-1, 1]) {
    roz.push(caja(-0.035, 0.035, y0, y0 + 0.12, Math.min(z * 0.28, z * 0.315), Math.max(z * 0.28, z * 0.315)));
    for (const x of [-1, 1]) roz.push(caja(Math.min(x * 0.0055, x * 0.017), Math.max(x * 0.0055, x * 0.017), y0 + 0.005, y0 + 0.115, Math.min(z * 0.315, z * 0.36), Math.max(z * 0.315, z * 0.36)));
  }
  am.push(cajaR(-0.07, 0.07, CWH, CWH + 0.02, -0.12, 0.12, 0.002));
  for (let k = 0; k < 6; k++) {
    const z = (k - 2.5) * 0.03 * N.z, xx = (k - 2.5) * 0.03 * N.x;
    am.push(cil(V(xx, CWH + 0.02, z), V(xx, CWH + 0.17, z), 0.006, 8), hex(V(xx, CWH + 0.145, z), V(xx, CWH + 0.16, z), 0.012));
    const hp = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 4.5 * 2 * PI; hp.push(V(xx + Math.cos(a) * 0.012, CWH + 0.022 + i / 90 * 0.12, z + Math.sin(a) * 0.012)); }
    mue.push(tuboFijo(hp, 0.0025, 6));
    cas.push(torno([[0.001, 0], [0.014, 0], [0.016, 0.03], [0.014, 0.15], [0.0068, 0.18]], 16).rotateX(-PI / 2).translate(xx, CWH + 0.16, z));
  }
  malla(W, fusion(mar), M.marco); malla(W, fusion(blo), M.hierro); malla(W, fusion(roz), M.negro); malla(W, fusion(am), M.galv); malla(W, fusion(mue), M.muelle); malla(W, fusion(cas), M.galv);
  return W;
}
const cwK = k => V(CWX + (k - 2.5) * 0.03 * N.x, 0, CWZ + (k - 2.5) * 0.03 * N.z);   // casquillo k del contrapeso (x, z)

// ------------------------------------------------------------------ MÁQUINA: polea tractora con motor y freno, polea de desvío, vigas
function maquina(G, M) {
  const base = new THREE.Matrix4().makeBasis(U, V(0, 1, 0), N);
  const enEje = (g, C, off = 0) => { g.applyMatrix4(base); g.translate(C.x + N.x * off, C.y, C.z + N.z * off); return g; };
  // polea tractora: seis gargantas (paso 16 mm)
  const pr = [[0.05, -0.07], [0.272, -0.07], [0.272, -0.056]];
  for (let k = 0; k < 6; k++) { const z0 = GK(k); for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; pr.push([0.26 + 0.0065 * Math.sin(a), z0 + 0.0065 * Math.cos(a)]); } }
  pr.push([0.272, 0.056], [0.272, 0.07], [0.05, 0.07]);
  malla(G, enEje(torno(pr, 72), TP), M.acero);
  malla(G, enEje(torno([[0.0, -0.36], [0.30, -0.36], [0.32, -0.34], [0.32, -0.10], [0.30, -0.085], [0.10, -0.075], [0.0, -0.075]], 64), TP), M.motor);
  malla(G, enEje(cil(V(0, 0, -0.10), V(0, 0, 0.11), 0.045, 24), TP), M.acero);
  for (const a of [0.5, 2.6]) { const g = cajaR(-0.05, 0.05, -0.06, 0.06, -0.33, -0.09, 0.01); g.translate(Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0); malla(G, enEje(g, TP), M.marco); }
  // bancada y vigas (perfiles I de pared a pared)
  const vig = [];
  for (const z of [0.30, -0.80]) vig.push(caja(XI0, XI1, 25.48, 25.50, z - 0.06, z + 0.06), caja(XI0, XI1, 25.62, 25.64, z - 0.06, z + 0.06), caja(XI0, XI1, 25.50, 25.62, z - 0.004, z + 0.004));
  vig.push(caja(0.06, 0.62, 25.64, 25.68, -0.80, 0.30));
  malla(G, fusion(vig), M.marco);
  // polea de desvío colgada de la viga de atrás
  const pd = [[0.03, -0.06], [0.212, -0.06], [0.212, -0.046]];
  for (let k = 0; k < 6; k++) { const z0 = GK(k); for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; pd.push([0.2 + 0.0065 * Math.sin(a), z0 + 0.0065 * Math.cos(a)]); } }
  pd.push([0.212, 0.046], [0.212, 0.06], [0.03, 0.06]);
  malla(G, enEje(torno(pd, 64), DP), M.acero);
  malla(G, enEje(cil(V(0, 0, -0.13), V(0, 0, 0.09), 0.03, 20), DP), M.acero);
  const so = cajaR(-0.05, 0.05, -0.02, 0.43, -0.15, -0.13, 0.005); malla(G, enEje(so, DP), M.marco);
}

// ------------------------------------------------------------------ LIMITADOR DE VELOCIDAD (arriba) y polea tensora (foso)
function poleaGov(M, conCorona) {
  const L = new THREE.Group(), rueda = new THREE.Group(); L.add(rueda);
  malla(rueda, toCreasedNormals(torno([[0.094, -0.016], [0.122, -0.016], [0.122, -0.011], [0.112, -0.006], [0.1065, -0.0035], [0.1055, 0], [0.1065, 0.0035], [0.112, 0.006], [0.122, 0.011], [0.122, 0.016], [0.094, 0.016], [0.094, -0.016]], 72), 0.6), M.llanta);
  const disco = new THREE.Shape(); disco.absarc(0, 0, 0.095, 0, 2 * PI, false);
  if (!conCorona) for (let i = 0; i < 5; i++) { const h = new THREE.Path(); const a = i / 5 * 2 * PI + 0.3; h.absarc(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.021, 0, 2 * PI, true); disco.holes.push(h); }
  const dg = new THREE.ExtrudeGeometry(disco, { depth: 0.010, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 48 }); dg.translate(0, 0, -0.005);
  malla(rueda, dg, M.caja);
  malla(rueda, cil(V(0, 0, -0.02), V(0, 0, 0.02), 0.024, 24), M.acero);
  const fijo = new THREE.Group(); L.add(fijo);
  malla(fijo, cil(V(0, 0, -0.034), V(0, 0, 0.036), 0.011, 16), M.pulido);
  const pesas = [];
  if (conCorona) {
    // dos contrapesos (media luna) en la cara de delante; giran sobre su pasador y se abren con la velocidad
    const sh = new THREE.Shape(); const r0 = 0.056, r1 = 0.082, a1 = 1.75;
    sh.moveTo(r1, 0); sh.absarc(0, 0, r1, 0, a1, false); sh.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0); sh.absarc(0, 0, r0, a1, 0, true); sh.closePath();
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.010, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 20 });
    const piv = V((r0 + r1) / 2, 0, 0);
    pg.translate(-piv.x, 0, 0.019);
    const tope = cajaR(-0.006, 0.006, -0.006, 0.006, 0.019, 0.041, 0.002);
    const pta = V(Math.cos(a1) * (r1 - 0.004), Math.sin(a1) * (r1 - 0.004), 0).sub(piv); tope.translate(pta.x, pta.y, 0);
    const pin = cil(V(0, 0, 0.004), V(0, 0, 0.032), 0.0055, 12);
    const QM = V(Math.cos(1.45) * 0.069 - piv.x, Math.sin(1.45) * 0.069, ZM);   // enganche del muelle en el contrapeso
    const fg = fusion([pg, tope, pin, cil(V(QM.x, QM.y, 0.029), V(QM.x, QM.y, ZM + 0.002), 0.0022, 10)]);
    const tetones = [];
    for (let i = 0; i < 2; i++) {
      const P = new THREE.Group(); const a = i * PI; P.position.set(Math.cos(a) * piv.x, Math.sin(a) * piv.x, 0); P.rotation.z = a; rueda.add(P);
      const m = malla(P, fg, M.templado);
      // muelle de tracción (espiras juntas) del alma de la rueda al contrapeso: se estira cuando se abre
      const ah = V(Math.cos(a + 0.925) * 0.033, Math.sin(a + 0.925) * 0.033, ZM);
      tetones.push(cil(V(ah.x, ah.y, 0.004), V(ah.x, ah.y, ZM + 0.002), 0.0022, 10));
      const mu = malla(rueda, tuboGeo(NMU + 1, 5), M.muelle, true, true); mu.frustumCulled = false;
      pesas.push({ P, m, a, pta, ah, mu, QM });
    }
    const tg = fusion(tetones); malla(rueda, tg, M.acero);
    // estela para el desenfoque de movimiento: copias semitransparentes de lo que gira y no es redondo, repartidas en el obturador
    const MF = { t: M.templado.clone(), m: M.muelle.clone(), a: M.acero.clone() };
    for (const k in MF) { MF[k].transparent = true; MF[k].depthWrite = false; MF[k].opacity = 0.16; }
    const fant = [];
    for (let j = 0; j < NF; j++) {
      const F = new THREE.Group(); F.visible = false; L.add(F); const ps = [];
      for (const pz of pesas) {
        const P = new THREE.Group(); P.position.copy(pz.P.position); P.rotation.z = pz.a; F.add(P);
        const m = new THREE.Mesh(fg, MF.t); P.add(m); ps.push(m);
        const mu = new THREE.Mesh(pz.mu.geometry, MF.m); mu.frustumCulled = false; F.add(mu);
      }
      F.add(new THREE.Mesh(tg, MF.a));
      fant.push({ F, ps });
    }
    // corona dentada fija delante (12 dientes por dentro: la cara recta para el giro de bajada)
    const nd = 12, Pd = 2 * PI / nd, cor = new THREE.Shape(); cor.absarc(0, 0, 0.156, 0, 2 * PI, false);
    const hole = new THREE.Path();
    for (let i = 0; i <= nd * 16; i++) { const f = i / (nd * 16), ang = f * 2 * PI, ph = (ang / Pd) % 1, r = 0.1315 - 0.011 * ph; const x = Math.cos(ang) * r, y = Math.sin(ang) * r; i ? hole.lineTo(x, y) : hole.moveTo(x, y); }
    cor.holes.push(hole);
    const cg = toCreasedNormals(new THREE.ExtrudeGeometry(cor, { depth: 0.009, bevelEnabled: false, curveSegments: 64 }), 0.5); cg.translate(0, 0, 0.033);
    const corona = new THREE.Group(); fijo.add(corona); malla(corona, cg, M.corona);
    // bastidor: placa de atrás, columnas, caja del interruptor, soporte a la pared
    const bs = [cajaR(-0.165, 0.165, -0.19, 0.17, -0.036, -0.026, 0.008)];
    for (const a of [PI / 2, 0.26, PI - 0.26]) bs.push(cil(V(Math.cos(a) * 0.138, Math.sin(a) * 0.138, -0.026), V(Math.cos(a) * 0.138, Math.sin(a) * 0.138, 0.033), 0.006, 10));
    bs.push(cajaR(0.10, 0.165, 0.118, 0.17, -0.026, 0.02, 0.004));
    bs.push(caja(XI0 - GV.x, XI0 - GV.x + 0.03, -0.18, 0.16, -0.06, -0.026), caja(XI0 - GV.x, -0.165, -0.18, -0.15, -0.06, -0.026), caja(XI0 - GV.x, -0.165, 0.13, 0.16, -0.06, -0.026));
    malla(fijo, fusion(bs), M.caja);
    return { L, rueda, pesas, corona, Pd, fant };
  }
  return { L, rueda, pesas, fant: [] };
}

// ------------------------------------------------------------------ CABLES: seis de tracción y el del limitador
function cables(G, M) {
  const C = [];
  for (let k = 0; k < 6; k++) {
    const m = M.cables[k], g = GK(k);
    // lo fijo: arco en la tractora, tramo entre poleas, arco en la de desvío
    const fijo = [...arco(TP, TP.r, PI, BETA, 28, g), ...arco(DP, DP.r, BETA, 0, 8, g)];
    const f = malla(G, tuboFijo(fijo, RC, 8), m, true, true);
    const mk = (n) => { const o = malla(G, tuboGeo(n, 8), m, true, true); o.frustumCulled = false; return o; };
    C.push({ k, m, fijo: f, cab: mk(2), cw: mk(2), trozo: mk(12), alto: mk(40) });
  }
  // puntas deshilachadas (12: abajo y arriba de cada rotura)
  const hebras = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 2 * PI, a2 = a + 0.5 + rnd(i) * 0.4, l = 0.018 + rnd(i + 4) * 0.014;
    hebras.push(tuboFijo([V(Math.cos(a) * 0.0035, -0.012, Math.sin(a) * 0.0035), V(Math.cos(a + 0.2) * 0.0042, 0.0, Math.sin(a + 0.2) * 0.0042), V(Math.cos(a2) * 0.008, l * 0.6, Math.sin(a2) * 0.008), V(Math.cos(a2 + 0.2) * (0.012 + l * 0.2), l, Math.sin(a2 + 0.2) * (0.012 + l * 0.2))], 0.0021, 5, 1));
    for (let j = 0; j < 3; j++) { const b = a + j * 0.7; hebras.push(tuboFijo([V(Math.cos(b) * 0.004, -0.004, Math.sin(b) * 0.004), V(Math.cos(b + 0.3) * 0.012, 0.012 + rnd(i * 3 + j) * 0.02, Math.sin(b + 0.3) * 0.012), V(Math.cos(b + 0.5) * 0.02, 0.022 + rnd(i * 7 + j) * 0.03, Math.sin(b + 0.5) * 0.02)], 0.0006, 3, 1)); }
  }
  const puntas = new THREE.InstancedMesh(fusion(hebras), M.fresco, 12); puntas.castShadow = true; puntas.frustumCulled = false; puntas.count = 0; G.add(puntas);
  // cable del limitador: arcos fijos y tres tramos rectos
  const gv = M.cableGov;
  const arcoG = malla(G, tuboFijo(arco(GV, GV.r, 0, PI, 30, 0, 'xy').map(p => p.setZ(ZG)), RGC, 7, 0.05), gv, true, true);
  const arcoT = malla(G, tuboFijo(arco({ x: GV.x, y: TY, z: ZG }, GV.r, PI, 2 * PI, 30, 0, 'xy'), RGC, 7, 0.05), gv, true, true);
  const mk = () => { const o = malla(G, tuboGeo(2, 7), gv, true, true); o.frustumCulled = false; return o; };
  const gov = { arcoG, arcoT, sube: mk(), baja: mk(), vuelta: mk() };
  return { C, puntas, gov };
}

// ------------------------------------------------------------------ CHISPAS (trazos cortos, sin halo)
function chispas(G, M) {
  const g = new THREE.BoxGeometry(0.00035, 0.00035, 1); g.translate(0, 0, -0.5);
  const I = new THREE.InstancedMesh(g, M.chispa, 90); I.frustumCulled = false; I.count = 0; I.renderOrder = 5;
  I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(90 * 3), 3); G.add(I);
  return { I };
}

// ------------------------------------------------------------------ BUILD
export async function build(S) {
  R = S.R;
  const G = new THREE.Group(); G.name = 'ascensor'; S.scene.add(G);
  await R.cargarCuerpos(['hombre', 'mujer']);
  const M = materiales();
  hueco(G, M); guias(G, M); maquina(G, M);
  const cab = await cabina(M); G.add(cab.G);
  const cw = contrapeso(M); G.add(cw);
  const lim = poleaGov(M, true); lim.L.position.set(GV.x, GV.y, GV.z); G.add(lim.L);
  const ten = poleaGov(M, false); ten.L.position.set(GV.x, TY, GV.z); G.add(ten.L);
  // brazo de la polea tensora con su pesa, articulado en la pared izquierda
  const bt = [caja(XI0, GV.x - 0.02, TY - 0.015, TY + 0.015, ZG - 0.045, ZG - 0.025), cajaR(XI0 + 0.02, XI0 + 0.10, TY - 0.12, TY - 0.015, ZG - 0.06, ZG - 0.01, 0.006), caja(XI0, XI0 + 0.012, TY - 0.08, TY + 0.08, ZG - 0.08, ZG + 0.0)];
  malla(G, fusion(bt), M.marco);
  const cab6 = cables(G, M), ch = chispas(G, M);
  // marcas del roce en la hoja de la guía izquierda (aparecen al morder)
  const rayas = [];
  for (const b of [-1, 1]) { const m = malla(G, uvY(new THREE.PlaneGeometry(1, 1), 0.2), M.raya, false, true); m.visible = false; rayas.push({ m, b }); }
  // tapa (solo al final de «cierre»): una placa negra, de pie, justo delante de la cámara; al subir, la cámara pasa por detrás y el cuadro
  // se va a negro en 4 fotogramas, de arriba abajo (sin fundido). No da sombra ni recibe luz. Origen: el centro de su borde de abajo, que
  // es suave (1,2 cm de transparente a opaco: así de cerca, desenfocada, una cosa no tiene el borde nítido)
  const gT = new THREE.BufferGeometry(), sT = 0.006;
  gT.setAttribute('position', new THREE.Float32BufferAttribute([-1.5, -sT, 0, 1.5, -sT, 0, -1.5, sT, 0, 1.5, sT, 0, -1.5, 2, 0, 1.5, 2, 0], 3));
  gT.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], 4));
  gT.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]);
  const tapa = new THREE.Mesh(gT, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  tapa.name = 'tapa'; tapa.visible = false; G.add(tapa);
  // luces: principal con sombra (entra por el corte), contra y relleno; todas dentro de G
  const key = new THREE.SpotLight(0xfff2e4, 0, 60, 0.5, 0.8, 2); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.00012; key.shadow.normalBias = 0.015; key.shadow.camera.near = 0.3; key.shadow.camera.far = 60;
  G.add(key, key.target);
  const contra = new THREE.DirectionalLight(0xd8e4f0, 0); G.add(contra, contra.target);
  const relleno = new THREE.PointLight(0xe8eef5, 0, 12, 2); G.add(relleno);
  A = { G, M, cab, cw, lim, ten, cab6, ch, rayas, tapa, key, contra, relleno, hormC: M.horm.color.clone(), galvC: M.galv.color.clone(), corteC: M.corte.color.clone() }; DBG.A = A;
  pon(estadoBase());
  return { G };
}

// ------------------------------------------------------------------ ESTADO de la máquina en un instante y cómo se pinta
function estadoBase() {
  return { yc: Y0, ycw: cwY(Y0), roto: [-1, -1, -1, -1, -1, -1], tb: 0, marca: [0, 0, 0, 0, 0, 0], vis: [1, 1, 1, 1, 1, 1], rcab: 0, rcw: 0, gov: 0, abre: 0, fijo: 0,
    dgov: 0, fi: F0, roce: null, chispa: null, mira: 0, dcw: 0, ycR: [], tRot: 0, obt: 0, gente: true, luzCabina: true, tapa: null };
}
const bRot = k => YS + 0.42 + 0.16 * rnd(k * 3.1 + 2);   // altura de la rotura (cabina)
const _pts = []; for (let i = 0; i < 40; i++) _pts.push(V(0, 0, 0));
const _mu = []; for (let i = 0; i <= NMU; i++) _mu.push(V(0, 0, 0));

function pon(e) {
  const { cab, cw, lim, cab6, ch, rayas } = A;
  cab.G.position.set(0, e.yc, 0);
  cw.position.set(CWX, e.ycw, CWZ);
  // ---- cables de tracción
  let np = 0;
  for (const c of cab6.C) {
    const k = c.k, m = c.m, vis = e.vis[k], mk = e.marca[k];
    m.color.copy(COL_CABLE).lerp(COL_MARCA, mk);
    m.metalness = lerp(0.7, 0.1, mk); m.roughness = lerp(0.45, 0.55, mk);
    const tr = vis < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } m.opacity = vis;
    const vivo = vis > 0.003;
    c.fijo.visible = vivo;
    const g = GK(k), topC = enPolea(TP, TP.r, PI, g), dCw = enPolea(DP, DP.r, 0, g), cwk = cwK(k);
    // lado del contrapeso (siempre entero: va del casquillo a la polea de desvío)
    const baseCw = V(cwk.x, e.ycw + CWS, cwk.z);
    _pts[0].copy(baseCw); _pts[1].copy(dCw); tuboSet(c.cw.geometry, [_pts[0], _pts[1]], RC, 0); c.cw.visible = vivo;
    const tr0 = e.roto[k];
    if (tr0 < 0) {   // entero
      c.cab.visible = vivo; c.trozo.visible = false; c.alto.visible = false;
      const a = V(XK(k), e.yc + YS, 0); tuboSet(c.cab.geometry, [a, topC], RC, 0);
    } else {          // roto hace tr0 segundos
      c.cab.visible = false; c.trozo.visible = vivo; c.alto.visible = vivo;
      const yb = bRot(k), x0 = XK(k), sg = x0 >= 0 ? 1 : -1, tau = tr0, T = e.tRot;   // T: desde la primera rotura, común a los seis
      // trozo de abajo (en la cabina): se abre en abanico hacia fuera (cuanto más fuera, más: no se cruzan) y se balancea, todos a la vez
      const fan = sm(tau, 0, 0.25) * (1 + 0.22 * Math.exp(-T / 0.6) * Math.sin(T * 13));
      const tipX = (x0 * 0.6 + sg * 0.015) * fan, tipZ = 0.02 * fan;
      const L0 = yb - YS, nT = 10;
      for (let i = 0; i < nT; i++) { const s = i / (nT - 1); _pts[i].set(x0 + tipX * s * s, e.yc + YS + L0 * s - Math.abs(tipX) * 0.3 * s * s, tipZ * s * s); }
      tuboSet(c.trozo.geometry, _pts.slice(0, nT), RC, 0);
      const tip = _pts[nT - 1].clone(), dirT = _pts[nT - 1].clone().sub(_pts[nT - 2]).normalize();
      ponPunta(np++, tip, dirT);
      // trozo de arriba: salta hacia arriba (latigazo) y sube con la caída del contrapeso
      const yEnd = Math.min(25.3, e.ycR[k] + yb + 0.42 * (1 - Math.exp(-tau / 0.05)) + e.dcw);
      // la onda que sube por el cable es la misma para los seis (depende de la altura y de T): se mueven juntos, sin cruzarse
      const ola = Math.exp(-T / 0.45) * 0.05 * sm(T, 0, 0.05), yRef = Y0 + YS + 0.5 + 0.42 * (1 - Math.exp(-T / 0.05)) + e.dcw;
      const nA = 40, L = topC.y - yEnd;
      for (let i = 0; i < nA; i++) {
        const s = (i / (nA - 1)) ** 2 * L, y = yEnd + s, dy = Math.max(0, y - yRef), w = ola * Math.exp(-dy / 1.4) * Math.sin(dy * 5.5 - T * 26);
        const f = s / L, x = lerp(x0, topC.x, f), z = lerp(0, topC.z, f);
        _pts[i].set(x + w * 0.8, y, z + w * 0.45);
      }
      tuboSet(c.alto.geometry, _pts.slice(0, nA), RC, 0);
      ponPunta(np++, _pts[0].clone(), _pts[0].clone().sub(_pts[1]).normalize());
    }
  }
  cab6.puntas.count = np; cab6.puntas.instanceMatrix.needsUpdate = true;
  // ---- limitador: giro de la polea, contrapesos abiertos
  lim.rueda.rotation.z = e.gov; A.ten.rueda.rotation.z = e.gov;
  for (const p of lim.pesas) {
    p.m.rotation.z = -e.abre;
    // muelle: del tetón del cubo al del contrapeso (coordenadas de la rueda)
    const q = p.QM.clone().applyAxisAngle(V(0, 0, 1), -e.abre + p.a).add(p.P.position); q.z = ZM;
    const d = q.clone().sub(p.ah), e2 = V(-d.y, d.x, 0).normalize(), e1 = V(0, 0, 1), vu = 22;
    for (let i = 0; i <= NMU; i++) { const s = i / NMU, f = s * vu * 2 * PI, rr = 0.0036 * sm(s, 0, 0.03) * (1 - sm(s, 0.97, 1)) + 0.0006; _mu[i].copy(p.ah).addScaledVector(d, s).addScaledVector(e2, Math.cos(f) * rr).addScaledVector(e1, Math.sin(f) * rr); }
    tuboSet(p.mu.geometry, _mu, 0.00085);
  }
  // estela (desenfoque de movimiento sin subfotogramas): copias giradas dentro del ángulo que barre la rueda en 1/120 s
  for (let j = 0; j < lim.fant.length; j++) {
    const f = lim.fant[j]; f.F.visible = e.obt > 0.01; if (!f.F.visible) continue;
    f.F.rotation.z = e.gov + e.obt * ((j + 0.5) / lim.fant.length - 0.5); for (const m of f.ps) m.rotation.z = -e.abre;
  }
  lim.corona.rotation.z = A.rhoCorona || 0;
  // ---- eje, palanca, cuñas
  cab.eje.rotation.x = -e.fi;
  const L = LB * (Math.sin(e.fi) - Math.sin(F0));
  for (let i = 0; i < 2; i++) {
    cab.yugos[i].position.y = L;
    const [p, n] = cab.cunas[i]; p.position.set(0, L, -0.1 * L); n.position.set(0, L, 0.1 * L);
  }
  // ---- cable del limitador (se mueve con la cabina hasta que el limitador lo para)
  const ye = e.yc + EJE.y + LP * Math.sin(e.fi), ze = EJE.z + LP * Math.cos(e.fi);
  const gv = cab6.gov, xA = GV.x + GV.r, xB = GV.x - GV.r, u = e.dgov;
  tuboSet(gv.sube.geometry, [V(xA, GV.y, ZG), V(xA, ye + 0.028, (ze + ZG) / 2)], RGC, u, 0.05);
  tuboSet(gv.baja.geometry, [V(xA, ye - 0.028, (ze + ZG) / 2), V(xA, TY, ZG)], RGC, u, 0.05);
  tuboSet(gv.vuelta.geometry, [V(xB, TY, ZG), V(xB, GV.y, ZG)], RGC, u, 0.05);
  // ---- marcas del roce y chispas
  for (const r of rayas) {
    if (!e.roce) { r.m.visible = false; continue; }
    const { y0, y1 } = e.roce, h = Math.max(0.001, y1 - y0);
    r.m.visible = h > 0.002; r.m.scale.set(0.036, h, 1); r.m.position.set(-XG - 0.020, (y0 + y1) / 2, r.b * (EB + 0.0004));
    r.m.rotation.y = r.b > 0 ? 0 : PI;
  }
  ponChispas(e.chispa);
  // ---- personas (solo cuando se ven: los esqueletos cuestan) y luz de la cabina; miran hacia arriba al romperse los cables
  for (const q of cab.gente) q.p.G.visible = e.gente;
  cab.luz.visible = e.luzCabina;
  // ---- tapa del final (e.tapa: centro de su borde de abajo)
  A.tapa.visible = !!e.tapa; if (e.tapa) A.tapa.position.copy(e.tapa);
  for (const q of cab.gente) {
    const b = q.p.bone; b.head.quaternion.copy(q.qc).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(e.mira * 0.6, 0, 0)));
    b.neck01.quaternion.copy(q.qn).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(e.mira * 0.4, 0, 0)));
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion();
const COL_CABLE = new THREE.Color(0x7d8084), COL_MARCA = new THREE.Color(0xf6f3ec);
function ponPunta(i, p, d) { _q.setFromUnitVectors(V(0, 1, 0), d); _m4.compose(p, _q, V(1, 1, 1)); A.cab6.puntas.setMatrixAt(i, _m4); }
function ponChispas(c) {
  const { I } = A.ch;
  if (!c || c.n <= 0) { I.count = 0; return; }
  let n = 0; const col = I.instanceColor;
  for (let i = 0; i < 90; i++) {
    const t0 = c.t0 + (i / 90) * c.dur, age = c.t - t0, life = 0.16 + 0.22 * rnd(i * 2.3);
    if (age < 0 || age > life) continue;
    if (rnd(i * 5.1 + 1) > c.n) continue;
    const side = rnd(i * 1.7) < 0.5 ? -1 : 1;
    const p0 = V(-XG + 0.002 - rnd(i * 3.3) * 0.02, c.y0 + rnd(i * 4.1) ** 2 * 0.09, side * (EB + 0.0006));
    const v = V(0.3 + rnd(i * 7.7) * 0.6, -0.15 - rnd(i * 6.1) * 0.5, side * rnd(i * 8.3) * 0.03).multiplyScalar(0.55);
    const g = -0.9, p = p0.clone().addScaledVector(v, age); p.y += 0.5 * g * age * age;
    const vv = v.clone(); vv.y += g * age;
    const len = Math.min(0.02, vv.length() * 0.028 + 0.003), k = 1 - age / life;
    _q.setFromUnitVectors(V(0, 0, 1), vv.clone().normalize());
    _m4.compose(p, _q, V(1 + k, 1 + k, len)); I.setMatrixAt(n, _m4);
    const hot = 0.45 + 0.55 * k; col.setXYZ(n, 1.5 * hot, (0.5 + 0.65 * k) * hot, (0.12 + 0.5 * k * k * k) * hot);
    n++;
  }
  I.count = n; I.instanceMatrix.needsUpdate = true; col.needsUpdate = true;
}

// ------------------------------------------------------------------ cámara y rótulos
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
function ponCam(S, p, l, fov) { camara(S, p, l, fov); S.cam.near = 0.01; S.cam.far = 120; S.cam.updateProjectionMatrix(); S.cam.updateMatrixWorld(true); }
function luces({ key, kI, kAng = 0.45, kPos, kTgt, contra = 0.5, cDir = V(-0.5, 1, -0.6), relleno = 0, rPos = V(0, 0, 0), cabina = 2.6, fondo = 1 }) {
  A.M.horm.color.copy(A.hormC).multiplyScalar(fondo); A.M.galv.color.copy(A.galvC).multiplyScalar(lerp(1, fondo, 0.7)); A.M.corte.color.copy(A.corteC).multiplyScalar(fondo);
  A.key.position.copy(kPos); A.key.target.position.copy(kTgt); A.key.intensity = kI; A.key.angle = kAng; void key;
  A.contra.intensity = contra; A.contra.position.copy(kTgt).add(cDir.clone().multiplyScalar(10)); A.contra.target.position.copy(kTgt);
  A.relleno.intensity = relleno; A.relleno.position.copy(rPos);
  A.cab.luz.intensity = cabina;
}

// ------------------------------------------------------------------ RECORRIDO: UNA sola cámara por los tres planos (sin cortes)
// La cámara va de clave en clave por tramos de Hermite: en cada clave se fija dónde está, adónde mira, el campo y su velocidad (m/s), así
// que nunca salta ni se para en seco; los vuelos rápidos arrancan y frenan suaves. Una clave puede ir pegada a algo que se mueve (la
// cabina): a su posición se le suma la del ancla en cada instante. Las luces y el entorno también van por claves (mezcla con smoothstep).
// Entre planos, la última clave de uno es la primera del siguiente (misma pose y misma velocidad).
const Z0 = V(0, 0, 0);
const herm = (a, va, b, vb, T, s) => { const s2 = s * s, s3 = s2 * s; return a * (2 * s3 - 3 * s2 + 1) + va * T * (s3 - 2 * s2 + s) + b * (3 * s2 - 2 * s3) + vb * T * (s3 - s2); };
const hermV = (a, va, b, vb, T, s) => V(herm(a.x, va.x, b.x, vb.x, T, s), herm(a.y, va.y, b.y, vb.y, T, s), herm(a.z, va.z, b.z, vb.z, T, s));
function tramo(K, t) { let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++; return i; }
// perfil de un vuelo (fracción del camino según la fracción del tiempo): la velocidad sube suave durante a, se mantiene y baja suave durante b;
// e0 y e1: velocidad al principio y al final (relativa a la de crucero) para enlazar sin parón con lo de antes y lo de después
function rampa(s, a = 0.4, b = 0.4, e0 = 0, e1 = 0) {
  const N = a * (1 + e0) / 2 + (1 - a - b) + b * (1 + e1) / 2;
  let r;
  if (s <= a) { const x = s / a; r = a * (e0 * x + (1 - e0) * (x ** 3 - x ** 4 / 2)); }
  else if (s <= 1 - b) r = a * (1 + e0) / 2 + (s - a);
  else { const x = (s - 1 + b) / b; r = a * (1 + e0) / 2 + (1 - a - b) + b * (x - (1 - e1) * (x ** 3 - x ** 4 / 2)); }
  return r / N;
}
// la cámara en el instante t. Tramo normal: Hermite. Tramo con «vuelo» (en la clave de salida): curva de Catmull-Rom por los puntos de paso
// recorrida con la rampa; la mirada va como desplazamiento desde la cámara (en cada punto de paso, el suyo); lo que falte para tener
// exactamente la velocidad de las claves se suma con las funciones de Hermite (así enlaza sin salto con lo de antes y lo de después)
function camino(K, t) {
  const i = tramo(K, t), a = K[i], b = K[i + 1], T = b.t - a.t, s = cl((t - a.t) / T);
  const en = (q, ancla) => ancla ? q.clone().add(ancla(t)) : q.clone();
  const pa = en(a.p, a.ap), pb = en(b.p, b.ap), la = en(a.l, a.al), lb = en(b.l, b.al);
  const vpa = a.vp || Z0, vpb = b.vp || Z0, vla = a.vl || Z0, vlb = b.vl || Z0;
  if (!a.vuelo) return { p: hermV(pa, vpa, pb, vpb, T, s), l: hermV(la, vla, lb, vlb, T, s), fov: herm(a.f, 0, b.f, 0, T, s) };
  const [ra, rb] = a.vuelo, pasos = a.pasos || [];
  const cp = new THREE.CatmullRomCurve3([pa, ...pasos.map(w => w.p), pb], false, 'centripetal');
  const co = new THREE.CatmullRomCurve3([la.clone().sub(pa), ...pasos.map(w => w.l.clone().sub(w.p)), lb.clone().sub(pb)]);
  const cf = new THREE.CatmullRomCurve3([a.f, ...pasos.map(w => w.f), b.f].map(f => V(f, 0, 0)));
  const k = cp.getLength() / T, V0 = Math.max(0, vpa.dot(cp.getTangentAt(0))), V1 = Math.max(0, vpb.dot(cp.getTangentAt(1)));
  const N = (1 - ra / 2 - rb / 2) / Math.max(0.3, 1 - (ra * V0 + rb * V1) / (2 * k));
  const x = q => cp.getUtoTmapping(cl(rampa(q, ra, rb, V0 * N / k, V1 * N / k)));
  const P = q => cp.getPoint(x(q)), O = a.mira ? (q => a.mira(a.t + q * T, P(q), q).sub(P(q))) : (q => co.getPoint(x(q)));
  const h = 1e-3, vC0 = P(h).sub(P(0)).divideScalar(h * T), vC1 = P(1).sub(P(1 - h)).divideScalar(h * T);
  const vO0 = O(h).sub(O(0)).divideScalar(h * T), vO1 = O(1).sub(O(1 - h)).divideScalar(h * T);
  const h10 = s * s * s - 2 * s * s + s, h11 = s * s * s - s * s;
  const p = P(s).addScaledVector(vpa.clone().sub(vC0), T * h10).addScaledVector(vpb.clone().sub(vC1), T * h11);
  const l = p.clone().add(O(s)).addScaledVector(vla.clone().sub(vpa).sub(vO0), T * h10).addScaledVector(vlb.clone().sub(vpb).sub(vO1), T * h11);
  return { p, l, fov: cf.getPoint(x(s)).x };
}
// mirada hecha de varias: direcciones desde la cámara a cada punto, mezcladas con pesos (que suman 1); la distancia también
function mezclaMira(p, pts, ws) {
  const d = V(0, 0, 0); let dist = 0;
  for (let i = 0; i < pts.length; i++) { if (ws[i] <= 0) continue; const v = pts[i].clone().sub(p), L = v.length(); d.addScaledVector(v.divideScalar(L), ws[i]); dist += L * ws[i]; }
  return p.clone().addScaledVector(d.normalize(), dist);
}
const suave = (x, k) => k * Math.log1p(Math.exp(x / k));   // rampa suave: 0 a la izquierda, x a la derecha
function luzEn(LK, t) {
  const i = tramo(LK, t), a = LK[i].L(t), b = LK[i + 1].L(t), w = sm(t, LK[i].t, LK[i + 1].t), r = {};
  for (const k in a) r[k] = a[k].isVector3 ? a[k].clone().lerp(b[k], w) : lerp(a[k], b[k], w);
  return r;
}
// pone las luces (osc: 0 = el hueco a oscuras, 1 = encendido) y devuelve el entorno
function aplicaLuz(L, osc = 1) {
  luces({ kI: L.kE * L.kPos.distanceToSquared(L.kTgt) * osc, kAng: L.kAng, kPos: L.kPos, kTgt: L.kTgt, contra: L.contra * osc, cDir: L.cDir,
    relleno: L.relleno * osc, rPos: L.rPos, cabina: L.cabina * osc, fondo: L.fondo });
  A.M.lampara.emissiveIntensity = 2.2 * (0.3 + 0.7 * osc);
  return { entorno: 'mono', entornoOpc: { int: L.env * osc, fondo: 0x000000 } };
}
// luces de cada sitio (kE: luz que llega a lo que se mira; la intensidad sale de la distancia)
const LZ = {
  hueco: () => ({ kPos: V(-3.0, Y0 + 7.0, 8.0), kTgt: V(0.2, Y0 + 1.8, -0.4), kE: 2.13, kAng: 0.5, contra: 0.8, cDir: V(0.5, 1, -0.9), relleno: 3.0, rPos: V(0.7, Y0 + 4.4, 0.35), cabina: 2.6, fondo: 1, env: 0.25 }),
  limitador: () => { const c = V(GV.x, GV.y, GV.z); return { kPos: V(c.x + 1.2, c.y + 1.6, c.z + 2.2), kTgt: c, kE: 2.49, kAng: 0.5, contra: 1.1, cDir: V(-0.3, 1, -0.8), relleno: 0.4, rPos: V(c.x + 0.45, c.y + 0.2, c.z + 0.7), cabina: 0, fondo: 1, env: 0.32 }; },
  // de cerca, en la cabina: la luz principal viaja con la cámara (de delante para la palanca, desde el lado de la cabina para ver dentro de la caja, de 3/4 al final)
  palanca: CL => ({ kPos: CL(0.35, -0.15, 2.7), kTgt: CL(-0.76, -0.58, 0.0), kE: 5.3, kAng: 0.3, contra: 1.2, cDir: V(-0.6, 0.8, -0.7), relleno: 0.35, rPos: CL(-0.25, -0.45, 0.55), cabina: 0, fondo: 0.55, env: 0.45 }),
  caja: CL => ({ kPos: CL(0.0, -0.35, 0.45), kTgt: CL(-0.76, -0.58, 0.0), kE: 6.5, kAng: 0.42, contra: 1.2, cDir: V(-0.6, 0.8, -0.7), relleno: 0.15, rPos: CL(-0.30, -0.50, 0.15), cabina: 0, fondo: 0.55, env: 0.45 }),
  heroe: CL => ({ kPos: CL(0.30, 0.05, 1.7), kTgt: CL(-0.76, -0.58, 0.0), kE: 5.5, kAng: 0.42, contra: 1.2, cDir: V(-0.6, 0.8, -0.7), relleno: 0.45, rPos: CL(-0.25, -0.45, 0.55), cabina: 0, fondo: 0.55, env: 0.45 }),
  // al volver a subir: la luz se queda abajo, donde se paró la cabina
  sube: () => ({ kPos: V(-2.2, YPARA + 5.5, 6.5), kTgt: V(0.0, YPARA + 1.4, -0.3), kE: 2.3, kAng: 0.55, contra: 0.8, cDir: V(0.5, 1, -0.9), relleno: 1.2, rPos: V(0.7, YPARA + 3.8, 0.35), cabina: 2.6, fondo: 0.8, env: 0.25 }),
  // y al final, mirando arriba: la del hueco (como en «cables») más alta, para que lo de arriba se lea hasta que la cámara pasa tras la tapa
  alto: () => ({ kPos: V(-3.0, YPARA + 13.0, 8.0), kTgt: V(0.2, YPARA + 7.5, -0.4), kE: 2.13, kAng: 0.55, contra: 0.8, cDir: V(0.5, 1, -0.9), relleno: 3.0, rPos: V(0.7, YPARA + 9.0, 0.35), cabina: 2.6, fondo: 1, env: 0.25 }),
};
const profund = (S, P) => P.clone().sub(S.cam.position).dot(S.cam.getWorldDirection(V(0, 0, 0)));

// encuadres de «cables» y el paso a «paracaidas» (FE: la cámara en el límite; VE: su deriva, m/s, que sigue igual al otro lado)
const F1p = V(-1.25, 10.95, 5.0), F1l = V(0.14, 12.15, -0.3);          // la cabina colgada, un poco desde abajo
const F1bp = V(-1.1, 11.35, 4.75), F1bl = V(0.12, 12.85, -0.3);        // «varios cables»: un poco más hacia los cables
const F2l = V(0.10, 12.05, -0.3);                                       // «cada uno…»: la cabina entera colgando (y la rotura)
const FE = V(-1.79, 11.25, 6.82), VE = V(-0.04, 0, 0.12);
// el paracaídas entero (coordenadas de la cabina) en el paso de «paracaidas» a «cierre», y su deriva
const PH = V(-0.14, -0.40, 0.865), LH = V(-0.77, -0.61, 0.0), VH = V(0.02, 0.02, 0.06);

// ------------------------------------------------------------------ PLANOS
export function plano(S, nombre, tl, o = {}) {
  if (!A) return { entorno: 'tunel' };
  if (nombre === 'paracaidas') return planoParacaidas(S, tl, o);
  if (nombre === 'cierre') return planoCierre(S, tl, o);
  return planoCables(S, tl, o);
}

// «Hoy tu ascensor cuelga de varios cables, y cada uno podría sostenerlo él solo.»
// Desde lo oscuro, la cámara sigue bajando deprisa por el hueco (como acaba el palacio) y frena junto a la cabina colgada; luego se acerca a
// los cables y se aleja para verla entera, siempre moviéndose despacio.
function clavesCables(o) {
  const m = o.m || {}, dur = o.dur || 4.72;
  const tCu = m.cuelga ?? 1.0, tVa = m.varios ?? 1.56, tCa = m.cada ?? 2.58;
  const t1 = tCu + 0.12, t2 = tVa + 0.55, t3 = tCa + 1.15;
  const F2p = FE.clone().addScaledVector(VE, -(dur - t3));
  const v2 = F2p.clone().sub(F1p).multiplyScalar(0.5 / (t3 - t1)), vl2 = F2l.clone().sub(F1l).multiplyScalar(0.5 / (t3 - t1));
  return [
    { t: 0, p: V(-0.50, 21.0, 2.2), l: V(0.0, 16.6, -0.5), f: 54, vp: V(0, -26, 0), vl: V(0, -11, 0) },
    { t: t1, p: F1p, l: F1l, f: 50, vp: V(0.07, 0, -0.12), vl: V(0, 0.15, 0) },
    { t: t2, p: F1bp, l: F1bl, f: 49, vp: v2, vl: vl2 },
    { t: t3, p: F2p, l: F2l, f: 46, vp: VE },
    { t: dur, p: FE, l: F2l, f: 46, vp: VE },
  ];
}
function planoCables(S, tl, o) {
  const m = o.m || {};
  const tVa = m.varios ?? 1.56, tCb = m.cables ?? 1.88, tCa = m.cada ?? 2.58;
  const e = estadoBase();
  for (let k = 0; k < 6; k++) e.marca[k] = sm(tl, tVa + k * (tCb - tVa) / 6, tVa + k * (tCb - tVa) / 6 + 0.08);
  for (let k = 0; k < 6; k++) if (k !== SOBRE) { const t0 = tCa + 0.1 + ROT.indexOf(k) * 0.07; e.vis[k] = 1 - sm(tl, t0, t0 + 0.4); e.marca[k] *= 1 - sm(tl, tCa, tCa + 0.2); }
  pon(e);
  const c = camino(clavesCables(o), tl);
  ponCam(S, c.p, c.l, c.fov);
  const ent = aplicaLuz(LZ.hueco(), sm(tl, 0, 0.07));   // entra desde lo oscuro: la luz del hueco llega en los 4 primeros fotogramas
  const rot = [];
  const op6 = sm(tl, tCb, tCb + 0.12) * (1 - sm(tl, tCa, tCa + 0.3));
  if (op6 > 0.003) {
    const d = profund(S, V(0, Y0 + 4.0, 0)), pos = enPantalla(S.cam, 0.40, 0.64, d);
    rot.push({ txt: '× 6', grande: true, pos, w: anchoPant(S.cam, 0.52, d), op: op6 });
  }
  return { ...ent, rotulos: rot, fundido: 1 - cl(tl / 0.034), exposicion: 1.0 };   // el negro solo en los 2 primeros fotogramas
}

// tiempos de la caída (paracaidas): todo sale de las marcas; la caída libre (DLF), lo que sube la palanca (DC) y la frenada (DBF) miden
// siempre lo mismo, así que la cabina se para siempre en YPARA (donde empieza «cierre»)
const DLF = 2.70, DBF = 0.05, EXC = 2.2;
const YPARA = Y0 - (DLF + DC + DBF);
function caida(o) {
  const m = o.m || {};
  const tR = m.rompieran ?? 0.53, tTo = m.todos ?? 1.25, tLl = m.lleva ?? 2.06, tId = m.idea ?? 2.45, tOt = m.otis ?? 2.85, tCu = m.cunas ?? 3.90, tMu = m.muerden ?? 4.46, tGu = m.guias ?? 5.10;
  const tRel = tR + 0.15, tLock = tOt, tC = tMu + 0.14, tS = tGu + 0.10;
  const A1 = 2 * DLF / (tLock - tRel) ** 2, vL = A1 * (tLock - tRel);
  // trabado el limitador, la cabina (a cámara lenta) sigue bajando cada vez más deprisa respecto al cable parado: la palanca sube las
  // cuñas hasta que tocan (tC); luego frenan, de esa velocidad a cero, hasta tS (cúbica: llega a cero sin tirón)
  const T1 = tC - tLock, v2 = EXC * DC / T1, TB = tS - tC;
  const bB = Math.max(0, (v2 * TB - 2 * DBF) / TB ** 3), aB = (DBF - v2 * TB - bB * TB ** 3) / TB ** 2;
  const D = t => {
    if (t <= tRel) return 0;
    if (t <= tLock) return 0.5 * A1 * (t - tRel) ** 2;
    if (t <= tC) return DLF + DC * ((t - tLock) / T1) ** EXC;
    const u = Math.min(t - tC, TB); return DLF + DC + v2 * u + aB * u * u + bB * u * u * u;
  };
  return { tR, tTo, tLl, tId, tOt, tCu, tMu, tGu, tRel, A1, tLock, tC, tS, v2, D, DL: DLF, vL };
}

// «Y si se rompieran todos… lleva la idea de Otis: unas cuñas que muerden las guías. Se llama paracaídas.»
// La cabina cae; la cámara sube volando por delante del corte hasta la polea del limitador (gira cada vez más deprisa y se traba), baja en
// picado mirando el mismo cable, que la lleva hasta la grapa de la palanca; frena, baja por delante de la cabina hasta la palanca, se mete
// por debajo hasta la caja (las cuñas suben y muerden) y al final se aparta para ver el paracaídas entero.
function tiemposPar(o, K) {
  const m = o.m || {}, tLa = m.llama ?? 5.98;
  return { tFu: K.tTo + 0.05, tG1: K.tId - 0.07, tG2: K.tLock + 0.07, tQ0: K.tCu - 0.28, tQ: K.tCu + 0.18, tP2: K.tMu + 0.12, tP2b: tLa - 0.08, tP3: tLa + 0.52 };
}
const GR = V(GV.x + GV.r, EJE.y + LP * Math.sin(F0), ZG);   // grapa del cable del limitador en la palanca (cabina, en reposo)
function clavesParacaidas(o, K) {
  const dur = o.dur || 7.58, T = tiemposPar(o, K);
  const caeA = t => Math.min(K.D(t), 3);
  const esp = t => VE.clone().multiplyScalar(t).add(V(0, -0.5 * caeA(t), 0)), espL = t => V(0, -0.55 * caeA(t), 0);   // sigue la caída a medias
  const cab = t => V(0, Y0 - K.D(t), 0);                                                                                 // pegada a la cabina
  const c = V(GV.x, GV.y, GV.z);
  // el limitador: llega por debajo y se acerca subiendo un poco
  const G1 = c.clone().add(V(0.20, -0.34, 1.25)), G1l = c.clone().add(V(0.0, -0.02, 0)), G2 = c.clone().add(V(0.05, 0.30, 0.85)), G2l = c.clone().add(V(0.0, 0.0, 0));
  const vG = G2.clone().sub(G1).multiplyScalar(1 / (T.tG2 - T.tG1)), vGl = G2l.clone().sub(G1l).multiplyScalar(1 / (T.tG2 - T.tG1));
  // en la cabina: encima de la palanca (mirando la grapa), delante de la caja, y dentro (por el corte de la caja)
  const Q0 = V(-0.30, 1.0, 2.35), vQ0 = V(0.05, -4.5, -0.6);
  const Q = V(-0.06, -0.62, 1.15), Ql = V(-0.76, -0.56, 0.12);
  const P2 = V(-0.25, -0.56, 0.05), L2 = V(-0.80, -0.60, 0.0);
  const vQ = P2.clone().sub(Q).multiplyScalar(1.5 / (T.tP2 - T.tQ)), vQl = L2.clone().sub(Ql).multiplyScalar(1.5 / (T.tP2 - T.tQ));
  // mientras muerden, la cámara se sigue arrimando a la caja por su línea de mirada (12 cm, con arranque y frenada suaves, sin pararse)
  // y de ahí sale, curvando, a la vista entera
  const haciaCaja = L2.clone().sub(P2).normalize();
  const P2b = P2.clone().addScaledVector(haciaCaja, 0.12), vP2 = haciaCaja.clone().multiplyScalar(0.05), vP2b = haciaCaja.clone().multiplyScalar(0.04);
  const P3 = PH.clone().addScaledVector(VH, -(dur - T.tP3));
  const paso = (p, f) => ({ p, l: p, f });
  // subida: por delante del corte; mira la cabina que cae, luego arriba, y al final el limitador
  const sube = [paso(V(-0.70, 18.5, 3.1), 50)];
  const miraSube = (t, p, s) => {
    const w1 = sm(s, 0.0, 0.5), w2 = sm(s, 0.5, 1.0);
    return mezclaMira(p, [F2l.clone().add(espL(t)), p.clone().add(V(0.08, 2.4, -2.7)), G1l], [(1 - w1) * (1 - w2), w1 * (1 - w2), w2]);
  };
  // picado: mira el cable del limitador 2,2 m por debajo (la «corredera» baja con la cámara y se para en la grapa); por delante de la
  // cabina, lo bastante lejos para que se vea como una cabina con gente y no como un plano de cortes
  const cb = Y0 - K.D(T.tQ0);
  const baja = [paso(V(-0.62, 19.5, 2.0), 44), paso(V(-0.45, cb + 3.2, 2.35), 44)];
  const miraBaja = (t, p, s) => {
    const w1 = sm(s, 0.0, 0.55), w2 = sm(s, 0.80, 1.0), yg = Y0 - K.D(t) + GR.y;
    const corredera = V(GR.x, yg + suave(p.y - 2.2 - yg, 0.3), GR.z);
    return mezclaMira(p, [p.clone().add(G2l).sub(G2), corredera, GR.clone().add(cab(t))], [(1 - w1) * (1 - w2), w1 * (1 - w2), w2]);
  };
  return [
    { t: 0, p: FE, l: F2l, f: 46, ap: esp, al: espL },
    { t: T.tFu, p: FE, l: F2l, f: 46, ap: esp, al: espL, vuelo: [0.38, 0.5], pasos: sube, mira: miraSube },
    { t: T.tG1, p: G1, l: G1l, f: 36, vp: vG.clone().multiplyScalar(0.9), vl: vGl.clone().multiplyScalar(0.9) },   // el limitador
    { t: T.tG2, p: G2, l: G2l, f: 35, vp: vG.clone().multiplyScalar(0.25), vl: vGl.clone().multiplyScalar(0.25), vuelo: [0.40, 0.45], pasos: baja, mira: miraBaja },
    { t: T.tQ0, p: Q0, l: GR, f: 42, ap: cab, al: cab, vp: vQ0 },                                          // la grapa, desde arriba
    { t: T.tQ, p: Q, l: Ql, f: 40, ap: cab, al: cab, vp: vQ, vl: vQl },                                    // palanca, cable y caja
    { t: T.tP2, p: P2, l: L2, f: 36, ap: cab, al: cab, vp: vP2 },                                          // dentro de la caja (por el corte)
    { t: T.tP2b, p: P2b, l: L2, f: 36, ap: cab, al: cab, vp: vP2b },
    { t: T.tP3, p: P3, l: LH, f: 42, ap: cab, al: cab, vp: VH },                                            // el paracaídas en su guía
    { t: dur, p: PH, l: LH, f: 42, ap: cab, al: cab, vp: VH },
  ];
}
function planoParacaidas(S, tl, o) {
  const m = o.m || {}, dur = o.dur || 7.58, K = caida(o);
  const tLa = m.llama ?? 5.98, tPa = m.paracaidas ?? 6.47;
  const T = tiemposPar(o, K);
  const e = estadoBase();
  // los cinco cables vuelven (y el que quedaba se apaga)
  for (let k = 0; k < 6; k++) e.vis[k] = k === SOBRE ? 1 : sm(tl, 0, 0.12);
  e.marca[SOBRE] = 1 - sm(tl, 0.05, 0.35);
  // roturas escalonadas; la cabina y el contrapeso caen cuando se rompe el último (el contrapeso, hasta su amortiguador)
  const D = K.D(tl);
  e.yc = Y0 - D;
  const dcw = tl <= K.tRel ? 0 : Math.min(cwY(Y0) - 0.38, 0.5 * K.A1 * (tl - K.tRel) ** 2 + 3 * Math.max(0, tl - K.tCu) ** 2);
  e.ycw = cwY(Y0) - dcw; e.dcw = dcw;
  for (let k = 0; k < 6; k++) {
    const tk = K.tR + ROT.indexOf(k) * 0.03;
    e.roto[k] = tl >= tk ? tl - tk : -1;
    e.ycR[k] = Y0 - K.D(tk);
  }
  e.tRot = Math.max(0, tl - K.tR);
  // limitador: el cable va con la cabina hasta que se traba
  const dg = Math.min(D, K.DL);
  e.dgov = dg; e.gov = -dg / GV.r;
  const vel = tl < K.tRel ? 0 : tl < K.tLock ? K.A1 * (tl - K.tRel) : 0;
  e.abre = abrir(vel, K, tl);
  if (tl > K.tLock) e.gov += 0.022 * Math.sin(PI * cl((tl - K.tLock) / 0.14));    // pequeño rebote al trabarse
  A.rhoCorona = rhoCorona(K);
  // palanca y cuñas: la cabina sigue bajando respecto al cable parado
  const dl = Math.max(0, D - K.DL);
  e.fi = Math.asin(cl(Math.sin(F0) + Math.min(dl, DC) / LP, -1, 1));
  // roce y chispas desde que tocan hasta que para
  if (tl > K.tC) {
    e.roce = { y0: e.yc + YB - 0.065, y1: Y0 - K.D(K.tC) + YB + 0.035 };
    const vr = K.v2 * Math.max(0, 1 - (tl - K.tC) / (K.tS - K.tC));
    e.chispa = { t: tl, t0: K.tC, dur: K.tS - K.tC + 0.05, n: cl(vr / K.v2 * 1.15), y0: e.yc + YB - 0.065 };
  }
  e.mira = sm(tl, K.tRel + 0.1, K.tRel + 0.9);
  // desde la palanca la cámara ya no ve el interior de la cabina: fuera personas y luz de la cabina (más rápido)
  e.gente = e.luzCabina = tl < T.tQ + 0.08;
  e.obt = tl < K.tLock ? vel / GV.r / 120 : 0;   // lo que gira el limitador en 1/120 s (estela)
  pon(e);
  // ---- cámara y luces
  const c = camino(clavesParacaidas(o, K), tl);
  ponCam(S, c.p, c.l, c.fov);
  const yc = e.yc, CL = (x, y, z) => V(x, yc + y, z);
  const LK = [
    { t: 0, L: LZ.hueco }, { t: T.tFu + 0.1, L: LZ.hueco }, { t: T.tG1 - 0.05, L: LZ.limitador }, { t: T.tG2 + 0.03, L: LZ.limitador },
    { t: T.tQ0 - 0.1, L: () => LZ.palanca(CL) }, { t: T.tQ - 0.05, L: () => LZ.palanca(CL) }, { t: T.tP2, L: () => LZ.caja(CL) }, { t: tLa - 0.08, L: () => LZ.caja(CL) }, { t: tLa + 0.52, L: () => LZ.heroe(CL) }, { t: dur, L: () => LZ.heroe(CL) },
  ];
  const L = luzEn(LK, tl);
  L.cabina = 2.6 * (1 - sm(tl, T.tQ - 0.1, T.tQ + 0.08));
  const ent = aplicaLuz(L);
  // ---- rótulos
  const rot = [];
  const opL = sm(tl, K.tId + 0.05, K.tId + 0.2) * (1 - sm(tl, T.tG2 - 0.05, T.tG2 + 0.06));
  if (opL > 0.003) { const d = 0.6; rot.push({ txt: 'LIMITADOR DE VELOCIDAD', punto: true, pos: enPantalla(S.cam, 0, 0.72, d), w: anchoPant(S.cam, 0.82, d), op: opL, linea: V(GV.x + 0.02, GV.y + 0.158, GV.z + 0.04), lineaDesde: enPantalla(S.cam, 0, 0.66, d) }); }
  const opP = sm(tl, tPa - 0.07, tPa + 0.08);
  if (opP > 0.003) rot.push(rotuloParacaidas(S, CL, opP));
  return { ...ent, rotulos: rot, exposicion: 1.0 };
}
// «• PARACAÍDAS» (sigue en el primer instante de «cierre», y se va allí)
function rotuloParacaidas(S, CL, op) {
  const d = 1.0;
  return { txt: 'PARACAÍDAS', punto: true, grande: true, pos: enPantalla(S.cam, 0.0, 0.74, d), w: anchoPant(S.cam, 0.70, d), op, linea: CL(-XG - 0.004, YB + 0.112, 0.066), lineaDesde: enPantalla(S.cam, -0.08, 0.66, d) };
}
// apertura de los contrapesos del limitador (∝ v²) hasta trabarse
function abrir(v, K, tl) {
  const a = 0.03 + 0.45 * Math.min(1, (v / K.vL) ** 2);
  if (tl >= K.tLock) return ALOCK;
  return Math.min(a, ALOCK - 0.0) * (1 - sm(tl, K.tLock - 0.04, K.tLock)) + ALOCK * sm(tl, K.tLock - 0.04, K.tLock);
}
let ALOCK = 0.60;
function rhoCorona(K) {
  // en el instante del bloqueo, el tope del contrapeso está justo en la cara recta de un diente
  const p = A.lim.pesas[0], th = -K.DL / GV.r;
  const loc = p.pta.clone().applyAxisAngle(V(0, 0, 1), -ALOCK).add(p.P.position.clone());
  const ang = Math.atan2(loc.y, loc.x) + th - 0.055, Pd = A.lim.Pd;
  return ((ang % Pd) + Pd) % Pd;
}

// «Mándaselo a quien sube andando por miedo al ascensor.»
// La cabina vuelve a subir (al subir, las cuñas bajan y se sueltan); la cámara sube con ella, se aparta para ver a la gente dentro (a salvo)
// y sigue subiendo, mirando arriba, hasta que pasa por detrás de la tapa (negro en los 3 últimos fotogramas). (Los cables y el contrapeso
// vuelven a su sitio mientras no se ven: la rotura era un «y si…».)
const subeC = t => { const x = t / 0.5; return 0.8 * (t < 0.5 ? x * x * x - x * x * x * x / 2 : 0.5 + 2 * (t - 0.5)); };   // arranca sin tirón y sigue a 1,6 m/s
function planoCierre(S, tl, o) {
  const dur = o.dur || 1.73;
  const e = estadoBase();
  const sube = subeC(tl);
  e.yc = YPARA + sube; e.ycw = cwY(e.yc);
  const rel = Math.max(0, DC - sube);
  e.fi = Math.asin(cl(Math.sin(F0) + rel / LP, -1, 1));
  const dg = DLF - Math.max(0, sube - DC);
  e.dgov = dg; e.gov = -dg / GV.r; e.abre = lerp(ALOCK, 0.03, sm(sube, DC, DC + 0.4));
  A.rhoCorona = rhoCorona({ DL: DLF });
  e.roce = { y0: YPARA + YB - 0.065, y1: Y0 - (DLF + DC) + YB + 0.035 };   // las marcas se quedan en la guía
  const cab = t => V(0, YPARA + subeC(t), 0);
  const K = [
    { t: 0, p: PH, l: LH, f: 42, ap: cab, al: cab, vp: VH, vuelo: [0.45, 0.2], pasos: [] },
    { t: 0.24 * dur, p: V(-0.25, 0.45, 1.9), l: V(-0.62, -0.45, 0.05), f: 44, ap: cab, al: cab, vp: V(-0.30, 2.5, 3.1), vl: V(0.05, 0.8, 0) },   // se aparta y sube sin dejar de mirar abajo (a la gente no se la ve desde abajo)
    { t: 0.55 * dur, p: V(-0.30, 1.55, 3.4), l: V(0.0, 1.0, -0.3), f: 46, ap: cab, al: cab, vp: V(0.1, 2.2, 1.2), vl: V(0.05, 2.4, 0) },      // la cabina entera, la gente de espaldas
    { t: dur, p: V(-0.15, 3.6, 4.3), l: V(0.0, 7.4, -0.4), f: 50, ap: cab, al: cab, vp: V(0.05, 3.0, 0.3), vl: V(0, 3.4, 0) },              // mirando arriba, sin dejar de subir
  ];
  // la tapa: su borde de abajo, 4 cm por encima y 21 cm por delante de donde está la cámara 2 fotogramas antes del final. La cámara pasa por
  // debajo de ella (va hacia atrás mientras sube) y luego sube por detrás: el borde baja por el cuadro en 4 fotogramas y lo deja negro
  const r0 = camino(K, dur - 0.037).p;
  e.tapa = V(r0.x, r0.y + 0.043, r0.z - 0.206);
  pon(e);
  const c = camino(K, tl);
  ponCam(S, c.p, c.l, c.fov);
  const yc = e.yc, CL = (x, y, z) => V(x, yc + y, z);
  const L = luzEn([{ t: 0, L: () => LZ.heroe(CL) }, { t: 0.46 * dur, L: LZ.sube }, { t: 0.82 * dur, L: LZ.alto }, { t: dur, L: LZ.alto }], tl);
  const ent = aplicaLuz(L);   // el hueco sigue encendido hasta el final: lo oscuro lo pone la tapa
  const op = 1 - sm(tl, 0.1, 0.32), rot = op > 0.003 ? [rotuloParacaidas(S, CL, op)] : [];
  return { ...ent, rotulos: rot, fundido: sm(tl, dur - 0.05, dur - 0.04), exposicion: 1.0 };   // negro del todo solo en los 3 últimos fotogramas (ya tapados)
}
