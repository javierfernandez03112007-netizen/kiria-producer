// Copia sin cambios de projects/bomberados_rociador/web/coche_ev.js: el coche aparcado de la gasolinera (gasolinera.js lo funde con lo demás, sin motor ni cables).
// Coche ELÉCTRICO genérico (sin marca, sin logos, matrículas en blanco) empotrado por una esquina delantera contra una farola,
// con el CAPÓ ABIERTO: tapa de plástico negro texturado, motor e inversor de aluminio con nervios, batería de 12 V, depósito
// del refrigerante y los CABLES NARANJAS de alta tensión entrando en su conector naranja, con grapas, y la pegatina amarilla
// del rayo en el inversor. three.js r170. Unidades: METROS. Origen en el suelo (y = 0), en el centro de la huella; el morro
// hacia +x (paragolpes en x ≈ +2,3; trasera en x ≈ −2,2), ancho en z (1,83 m de chapa; 2,05 m con espejos), alto ≈ 1,5 m.
//   import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
//   import { makeEV } from './coche_ev.js';
//   const ev = makeEV(R, { color: 0xb9c4cc });  scene.add(ev.G);  …  await R.listo();
//   ev.cablesLocal, ev.hoodLocal, ev.dentLocal (THREE.Vector3 en el marco de ev.G);  ev.setHazards(true | false)
// El golpe está en la esquina delantera de +z (la izquierda vista desde delante): el poste (radio 0,07) va en (2,3, *, 0,45).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ medidas (m)
const XF = 2.33, XR = -2.22, AF = 0.40, AR = 0.26, PF = 2.4, PT = 3.0;   // morro / cola redondeados (superelipse en planta)
const FYL = 0.33, FYH = 0.70, TYL = 0.37, TYH = 0.86;    // la cara del morro / de la cola es casi vertical entre estas alturas
const X1F = XF - AF, X1R = XR + AR;                    // donde empieza el redondeo del morro y de la cola
const AXF = 1.40, AXR = -1.40, RT = 0.33, RA = 0.372, CLAD = 0.055;   // ejes, radio de la rueda, paso de rueda, moldura
const COWL = 1.0, HOODF = 1.98;                        // bisagra del capó (base del parabrisas) y borde delantero del capó
const SILL = 0.235, SKIRT = 0.36, YM = 0.60, RS = 0.085, TUMB = 0.05, CROWN = 0.03, ZWELL = 0.60, YBAY = 0.40;
const PX = 2.3, PZ = 0.45, PRAD = 0.07;                // el poste del golpe (no es parte del coche)

function spl(tab) {        // Catmull-Rom por una tabla [[x, v], …] (x creciente)
  return x => {
    const n = tab.length; if (x <= tab[0][0]) return tab[0][1]; if (x >= tab[n - 1][0]) return tab[n - 1][1];
    let i = 0; while (x > tab[i + 1][0]) i++;
    const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(n - 1, i + 2)], h = p2[0] - p1[0];
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * h, t = (x - p1[0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}
const TOPC = spl([[X1R, 1.03], [-1.4, 1.02], [-0.5, 1.0], [0.4, 0.99], [COWL, 0.975], [1.5, 0.925], [X1F, 0.875]]);   // capó / cintura
const WID = spl([[X1R, 0.89], [-1.45, 0.915], [1.2, 0.915], [X1F, 0.895]]);                                          // media anchura
const HT = spl([[X1R, 1.03], [-1.86, 1.2], [-1.66, 1.38], [-1.42, 1.462], [-0.80, 1.497], [-0.05, 1.488], [0.32, 1.39], [0.70, 1.19], [COWL, 0.975]]);   // techo
function ringY(x, r) { let y = -1; for (const a of [AXF, AXR]) { const d = x - a; if (Math.abs(d) < r) y = Math.max(y, RT + Math.sqrt(r * r - d * d)); } return y; }

// media sección de la carrocería (z ≥ 0) desde el centro de abajo hasta el centro de arriba: [[z, y, tramo], …]
// tramos: 0 bajos (y el paso de rueda), 1 esquina de abajo, 2 moldura negra, 3 costado, 4 hombro, 5 arriba (capó / techo / portón)
const NB = 6, NR = 4, NC = 5, NS = 14, NH = 8, NT = 12, NHALF = NB + NR + NC + NS + NH + NT + 1, LOOP = 2 * NHALF - 2, JT0 = NHALF - NT - 1;
function halfSec(x) {
  const xc = cl(x, X1R, X1F), T = TOPC(xc), W = WID(xc), ySh = T - RS - CROWN, zTop = W - TUMB - RS;
  const zS = y => W - TUMB * Math.pow(cl((y - YM) / (ySh - YM)), 1.5) - 0.022 * Math.pow(cl((YM - y) / (YM - SILL)), 2);
  const mid = x > X1R + 0.02 && x < X1F - 0.02;
  const b = mid ? Math.max(SILL, ringY(x, RA)) : SILL, clad = Math.max(SKIRT, mid ? ringY(x, RA + CLAD) : -1), rB = 0.035;
  const zb = zS(b + rB) - rB, P = [];
  [0, 0.25, 0.5, ZWELL - 0.012, ZWELL + 0.012, (ZWELL + zb) / 2].forEach(z => P.push([z, z < ZWELL ? SILL : b, 0]));
  for (let i = 0; i < NR; i++) { const a = -Math.PI / 2 + i / NR * Math.PI / 2; P.push([zb + rB * Math.cos(a), b + rB + rB * Math.sin(a), 1]); }
  for (let i = 0; i < NC; i++) { const y = mix(b + rB, clad, i / NC); P.push([zS(y), y, 2]); }
  for (let i = 0; i < NS; i++) { const y = mix(clad, ySh, i / NS); P.push([zS(y), y, 3]); }
  for (let i = 0; i < NH; i++) { const a = i / NH * Math.PI / 2; P.push([zTop + RS * Math.cos(a), ySh + RS * Math.sin(a), 4]); }
  for (let i = 0; i <= NT; i++) { const z = zTop * (1 - i / NT); P.push([z, ySh + RS + CROWN * (1 - (z / zTop) ** 2), 5]); }
  return { P, T, W, ySh, zTop, yb: ySh + RS };
}
const PIECE = halfSec(0).P.map(p => p[2]);
const rowPt = (P, j) => { const q = P[j < NHALF ? j : LOOP - j]; return j < NHALF ? q : [-q[0], q[1], q[2]]; };
// morro y cola: la sección se estrecha en z (superelipse en planta) y se cierra en altura hacia [yl, yh]: la cara queda casi
// vertical, con los cantos de arriba y de abajo redondeados; lean(y) echa hacia atrás lo alto (y lo bajo) de la cara
function capS(x) {
  if (x > X1F) { const d = cl((x - X1F) / AF); return [Math.pow(Math.max(0, 1 - Math.pow(d, PF)), 1 / PF), FYL, FYH, y => -0.075 * sm(0.45, 0.85, y) ** 1.5 - 0.035 * sm(0.42, 0.24, y)]; }
  if (x < X1R) { const d = cl((X1R - x) / AR); return [Math.pow(Math.max(0, 1 - Math.pow(d, PT)), 1 / PT), TYL, TYH, y => 0.09 * sm(0.55, 1.0, y) ** 1.4 + 0.03 * sm(0.45, 0.26, y)]; }
  return [1, 0, 9, () => 0];
}
function capP(x, q, s, yl, yh, lean, p) {   // punto de la sección base q = [z, y] llevado a la columna x
  const c = cl(q[1], yl, yh); p.z = q[0] * s; p.y = c + (q[1] - c) * s; p.x = x + lean(p.y) * (1 - s * s); return p;
}
// costado: z de la chapa a la altura y (tramos 2–4) en la sección x
function sideZ(x, y) {
  const P = halfSec(x).P;
  for (let j = NB + NR; j < NHALF - NT - 1; j++) { const a = P[j], b = P[j + 1]; if (y >= a[1] && y <= b[1]) return mix(a[0], b[0], (y - a[1]) / Math.max(1e-6, b[1] - a[1])); }
  return P[NB + NR][0];
}
function columnas() {
  const S = new Set(), esp = [COWL, HOODF, X1F, X1R];
  for (let i = 0; i <= 14; i++) { const f = i / 14 * Math.PI / 2; S.add(X1R - AR * Math.pow(Math.sin(f), 2 / PT)); S.add(X1F + AF * Math.pow(Math.sin(f), 2 / PF)); }
  for (let k = 1; k < 26; k++) { const s = 1 - k / 26; S.add(X1F + AF * Math.pow(1 - s ** PF, 1 / PF)); }
  for (let k = 1; k < 10; k++) { const s = 1 - k / 10; S.add(X1R - AR * Math.pow(1 - s ** PT, 1 / PT)); }
  S.add(XF); S.add(XR);
  for (let x = X1R; x < X1F; x += 0.055) S.add(x);
  for (const a of [AXF, AXR]) { for (let d = -(RA + CLAD + 0.01); d <= RA + CLAD + 0.011; d += 0.024) S.add(a + d); for (const d of [RA, RA + CLAD]) for (const e of [-0.0015, 0.0015]) { S.add(a + d + e); S.add(a - d + e); } }
  let L = [...S].filter(x => esp.every(e => Math.abs(x - e) > 0.004)).concat(esp).sort((a, b) => a - b);
  return L.filter((x, i) => i === 0 || x - L[i - 1] > 1e-7);     // (cerca de la punta las columnas distan menos de 1 mm en x)
}

// ------------------------------------------------------------------ el golpe (esquina delantera de +z, contra un poste en x = PX, z = PZ)
let DMG = true;
function dent(p) {
  if (!DMG || p.x < 1.6) return p;
  let dz = p.z - PZ; const g = Math.exp(-dz * dz / 0.045), kx = sm(1.72, 2.2, p.x);
  const hy = sm(0.18, 0.4, p.y) * (1 - 0.55 * sm(0.8, 1.0, p.y));
  const fold = Math.sin(p.y * 43 + dz * 21) * Math.sin(dz * 29 - p.y * 11);
  const gf = Math.exp(-dz * dz / 0.01), cr = Math.exp(-(((p.y - 0.56) / 0.018) ** 2)) + 0.7 * Math.exp(-(((p.y - 0.40) / 0.015) ** 2));
  p.x -= (0.035 * hy * g + (0.005 * fold + 0.013 * cr) * gf) * kx;          // hundido, arrugas y dos pliegues
  p.y += 0.005 * gf * kx * fold * sm(0.5, 0.9, p.y);
  p.z += 0.022 * g * kx * Math.tanh(dz / 0.06) * hy;                         // la chapa se abre a los lados del poste
  dz = p.z - PZ; const r = PRAD + 0.004;
  const e = PX - Math.sqrt(Math.max(0, r * r - Math.min(dz * dz, r * r))) + Math.max(0, Math.abs(dz) - r) * 0.9;
  if (p.x > e) p.x = e;                                                      // lo que quedaría dentro del poste, aplastado contra él
  return p;
}

// ------------------------------------------------------------------ texturas (lienzo)
function lienzo(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function normalDe(w, h, alt, k = 2) {     // alt(ctx, w, h) dibuja la altura en gris → mapa de normales
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); alt(x, w, h);
  const src = x.getImageData(0, 0, w, h).data, im = x.createImageData(w, h), H = (X, Y) => src[(((Y + h) % h) * w + ((X + w) % w)) * 4] / 255;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const nx = -(H(X + 1, Y) - H(X - 1, Y)) * k, ny = (H(X, Y + 1) - H(X, Y - 1)) * k, l = Math.hypot(nx, ny, 1), i = (Y * w + X) * 4;
    im.data[i] = (nx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
let _grano = null;
function grano() {          // grano fino de plástico inyectado / fundición
  return _grano || (_grano = normalDe(256, 256, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = Math.floor(90 + rnd(i * 1.7) * 80); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(rnd(i * 3.1) * w, rnd(i * 5.3) * h, 0.8 + rnd(i * 7.7) * 1.6, 0, 6.3); x.fill(); }
  }, 1.4));
}

// ------------------------------------------------------------------ carrocería: secciones cerradas a lo largo de x
// grupos: 0 pintura, 1 plástico negro (faldones y molduras de los pasos de rueda), 2 bajos. Sin el capó ni el hueco de los cristales.
function carroceria(mats) {
  const cols = columnas(), L = LOOP, nc = cols.length, p = { x: 0, y: 0, z: 0 };
  const pos = new Float32Array(nc * L * 3), raw = new Float32Array(nc * L * 3), uv = new Float32Array(nc * L * 2);
  for (let i = 0; i < nc; i++) {
    const x = cols[i], { P } = halfSec(x), [s, yl, yh, lean] = capS(x); let acc = 0, pz = 0, py = 0;
    for (let j = 0; j < L; j++) {
      capP(x, rowPt(P, j), s, yl, yh, lean, p); raw.set([p.x, p.y, p.z], (i * L + j) * 3); dent(p);
      pos.set([p.x, p.y, p.z], (i * L + j) * 3);
      if (j) acc += Math.hypot(p.z - pz, p.y - py); pz = p.z; py = p.y; uv.set([x, acc], (i * L + j) * 2);
    }
  }
  const pr = j => PIECE[j < NHALF ? j : LOOP - j], G = [[], [], []];
  for (let i = 0; i < nc - 1; i++) {
    const xm = (cols[i] + cols[i + 1]) / 2, mid = xm > X1R + 0.02 && xm < X1F - 0.02;
    for (let j = 0; j < L; j++) {
      const jn = (j + 1) % L, pc = j < NHALF - 1 ? pr(j) : pr(jn);
      if (pc === 5 && xm > X1R && xm < HOODF) continue;                 // capó (aparte) y bajo los cristales
      const a = i * L + j, b = (i + 1) * L + j, c = (i + 1) * L + jn, d = i * L + jn;
      G[!mid ? 0 : pc === 0 ? 2 : pc <= 2 ? 1 : 0].push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry(), idx = new Uint32Array(G[0].length + G[1].length + G[2].length);
  idx.set(G[0]); idx.set(G[1], G[0].length); idx.set(G[2], G[0].length + G[1].length);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.addGroup(0, G[0].length, 0); geo.addGroup(G[0].length, G[1].length, 1); geo.addGroup(G[0].length + G[1].length, G[2].length, 2);
  geo.computeVertexNormals();
  const n = geo.attributes.normal, nv = new THREE.Vector3();   // la línea del centro del morro y de la cola: sin arista
  for (const i of [0, nc - 1]) for (let j = 1; j < NHALF - 1; j++) {
    const a = i * L + j, b = i * L + (LOOP - j); nv.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), 0).normalize(); n.setXYZ(a, nv.x, nv.y, 0); n.setXYZ(b, nv.x, nv.y, 0);
  }
  CARA.F = rasterCara(raw, cols, L, true); CARA.T = rasterCara(raw, cols, L, false);
  return { mesh: new THREE.Mesh(geo, [mats.paint, mats.trim, mats.under]), cols, pos, L };
}
// la cara del morro / de la cola como mapa de alturas x(z, y) (sin el golpe), para pegar faros, pilotos y matrículas
const CARA = {}, CZ0 = -0.9975, CY0 = 0.1025, CN = 400, CMY = 240, CD = 0.005;   // medio paso: ningún centro de celda cae justo en z = 0
function rasterCara(raw, cols, L, frente) {
  const H = new Float32Array(CN * CMY).fill(NaN), P = k => [raw[k * 3 + 2], raw[k * 3 + 1], raw[k * 3]];
  const tri = (A, Bv, C) => {
    const z0 = Math.min(A[0], Bv[0], C[0]), z1 = Math.max(A[0], Bv[0], C[0]), y0 = Math.min(A[1], Bv[1], C[1]), y1 = Math.max(A[1], Bv[1], C[1]);
    const den = (Bv[1] - C[1]) * (A[0] - C[0]) + (C[0] - Bv[0]) * (A[1] - C[1]); if (Math.abs(den) < 1e-12) return;
    for (let iy = Math.max(0, Math.ceil((y0 - CY0) / CD)); iy <= Math.min(CMY - 1, Math.floor((y1 - CY0) / CD)); iy++)
      for (let iz = Math.max(0, Math.ceil((z0 - CZ0) / CD)); iz <= Math.min(CN - 1, Math.floor((z1 - CZ0) / CD)); iz++) {
        const z = CZ0 + iz * CD, y = CY0 + iy * CD;
        const w1 = ((Bv[1] - C[1]) * (z - C[0]) + (C[0] - Bv[0]) * (y - C[1])) / den, w2 = ((C[1] - A[1]) * (z - C[0]) + (A[0] - C[0]) * (y - C[1])) / den, w3 = 1 - w1 - w2;
        if (w1 < -1e-4 || w2 < -1e-4 || w3 < -1e-4) continue;
        const x = w1 * A[2] + w2 * Bv[2] + w3 * C[2], k = iy * CN + iz;
        if (isNaN(H[k]) || (frente ? x > H[k] : x < H[k])) H[k] = x;
      }
  };
  for (let i = 0; i < cols.length - 1; i++) {
    if (frente ? cols[i] < X1F - 0.12 : cols[i + 1] > X1R + 0.12) continue;
    for (let j = 0; j < L; j++) { const jn = (j + 1) % L, a = P(i * L + j), b = P((i + 1) * L + j), c = P((i + 1) * L + jn), d = P(i * L + jn); tri(a, b, d); tri(b, c, d); }
  }
  return H;
}

// ------------------------------------------------------------------ cristales: parabrisas, ventanillas, techo panorámico y luna trasera
const NGS = 12, NGA = 8, NGT = 12, NGH = NGS + NGA + NGT + 1, GL = 2 * NGH - 1;
function ghHalf(x) {
  const S = halfSec(x), wb = S.zTop, yb = S.yb, h = Math.max(0, HT(x) - S.T), k = cl(h / 0.45);
  const wr = wb - 0.17 * k, cr = CROWN + 0.006 * cl(h / 0.15), rr = Math.min(0.10, 0.35 * h), ye = HT(x) - cr;
  const y1 = Math.max(yb, ye - rr), ze = Math.max(1e-5, wr - rr), P = [];
  const t1 = y1 - yb > 1e-4 ? Math.min(0.25, 0.02 / (y1 - yb)) : 0.1;
  for (let i = 0; i < NGS; i++) { const t = i === 0 ? 0 : mix(t1, 1, (i - 1) / (NGS - 1)); P.push([mix(wb, wr, t), mix(yb, y1, t), i === 0 ? 0 : 1]); }
  for (let i = 0; i < NGA; i++) { const a = i / NGA * Math.PI / 2; P.push([ze + rr * Math.cos(a), ye - rr + rr * Math.sin(a), 2]); }
  for (let i = 0; i <= NGT; i++) { const z = ze * (1 - i / NGT); P.push([z, ye + cr * (1 - (z / ze) ** 2), 3]); }
  return P;
}
function cristales(cols, mats) {        // grupos: 0 cristal, 1 negro brillante (pilares A y B, marcos), 2 chapa (pilar C)
  const cs = cols.filter(x => x >= X1R - 1e-6 && x <= COWL + 1e-6), nc = cs.length, pos = new Float32Array(nc * GL * 3);
  cs.forEach((x, i) => { const P = ghHalf(x); for (let j = 0; j < GL; j++) { const q = P[j < NGH ? j : GL - 1 - j]; pos.set([x, q[1], j < NGH ? q[0] : -q[0]], (i * GL + j) * 3); } });
  const pg = j => (j < NGH ? j : GL - 1 - j), pc0 = ghHalf(0).map(q => q[2]), G = [[], [], []];
  for (let i = 0; i < nc - 1; i++) {
    const xm = (cs[i] + cs[i + 1]) / 2;
    for (let j = 0; j < GL - 1; j++) {
      const pc = pc0[pg(j < NGH - 1 ? j : j + 1)];
      let m = 0;
      if (pc === 0) m = 1;
      else if (pc === 1) m = xm > -0.22 && xm < -0.12 ? 1 : xm < -1.22 ? 2 : 0;
      else if (pc === 2) m = 1;
      else m = (xm > -0.07 && xm < 0.04) || (xm > -1.50 && xm < -1.40) ? 1 : 0;
      const a = i * GL + j, b = (i + 1) * GL + j, c = b + 1, d = a + 1;
      G[m].push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex([...G[0], ...G[1], ...G[2]]);
  geo.addGroup(0, G[0].length, 0); geo.addGroup(G[0].length, G[1].length, 1); geo.addGroup(G[0].length + G[1].length, G[2].length, 2);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, [mats.glass, mats.gloss, mats.paint]);
}

// ------------------------------------------------------------------ piezas pegadas a la cara del morro o de la cola (faros, pilotos, matrículas, rejilla)
function caraX(z, y, frente) {          // x de la chapa del morro (frente) o de la cola en (z, y); null si cae fuera
  const H = frente ? CARA.F : CARA.T, fz = (z - CZ0) / CD, fy = (y - CY0) / CD, iz = Math.floor(fz), iy = Math.floor(fy);
  if (iz < 0 || iy < 0 || iz >= CN - 1 || iy >= CMY - 1) return null;
  const tz = fz - iz, ty = fy - iy; let s = 0, w = 0;
  for (const [dz, dy, k] of [[0, 0, (1 - tz) * (1 - ty)], [1, 0, tz * (1 - ty)], [0, 1, (1 - tz) * ty], [1, 1, tz * ty]]) { const v = H[(iy + dy) * CN + iz + dz]; if (!isNaN(v)) { s += v * k; w += k; } }
  return w > 0.2 ? s / w : null;
}
function parche(G, fn, nu, nv, mat, frente, off = 0.003) {   // fn(u, v) → [z, y]; separado «off» de la chapa por su normal
  const pos = [], uv = [], idx = [], p = { x: 0, y: 0, z: 0 }, e = 0.01, sg = frente ? 1 : -1;
  const X = (z, y) => { const x = caraX(z, y, frente); return x === null ? (frente ? X1F : X1R) : x; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [z, y] = fn(i / nu, j / nv), x = X(z, y), gz = (X(z + e, y) - X(z - e, y)) / (2 * e), gy = (X(z, y + e) - X(z, y - e)) / (2 * e), l = Math.hypot(1, gz, gy);
    p.x = x + sg * off / l; p.y = y - sg * gy * off / l; p.z = z - sg * gz * off / l; if (frente) dent(p);
    pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  let sx = 0; const n = g.attributes.normal; for (let i = 0; i < n.count; i++) sx += n.getX(i);
  if ((sx > 0) !== frente) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, mat); G.add(m); return m;
}
function texFaro(roto) {      // interior del faro: carcasa negra brillante, reflectores, LEDs y la tira de luz diurna arriba
  const draw = em => (x, w, h) => {
    x.fillStyle = em ? '#000' : '#0d0f12'; x.fillRect(0, 0, w, h);
    if (!em) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a2e33'); g.addColorStop(0.5, '#0c0d10'); g.addColorStop(1, '#1b1e22'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    x.fillStyle = em ? '#fff' : '#f2f4f6'; x.fillRect(8, 6, w - 16, 9);                       // tira LED (luz diurna)
    for (let i = 0; i < 4; i++) {                                                                // proyectores LED
      const cx = w * (0.18 + i * 0.17), cy = h * 0.62, r = h * 0.2;
      if (!em) { const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r); g.addColorStop(0, '#e9edf0'); g.addColorStop(0.5, '#7d858d'); g.addColorStop(1, '#22262b'); x.fillStyle = g; }
      else x.fillStyle = '#000';
      x.beginPath(); x.ellipse(cx, cy, r * 1.3, r, 0, 0, 6.3); x.fill();
      x.fillStyle = em ? '#333' : '#fbfcfd'; x.beginPath(); x.arc(cx, cy, r * 0.32, 0, 6.3); x.fill();
    }
    if (roto) {        // el golpe: interior roto (agujero oscuro, trozos sueltos)
      x.fillStyle = '#050505'; x.beginPath(); x.moveTo(0, h * 0.2); for (let i = 0; i <= 12; i++) x.lineTo(w * (0.04 + 0.2 * rnd(i * 3.3)) * (i % 2 ? 0.7 : 1.1), h * i / 12); x.lineTo(0, h); x.fill();
    }
  };
  return [lienzo(512, 64, draw(false)), lienzo(512, 64, draw(true))];
}
function texGrietas() {       // el cristal del faro, roto: grietas desde el punto del golpe y un trozo que falta
  return lienzo(1024, 128, (x, w, h) => {
    x.fillStyle = 'rgba(255,255,255,0.13)'; x.fillRect(0, 0, w, h);
    const cx = w * 0.07, cy = h * 0.55;
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(cx - 40, cy - 50);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 2; x.lineTo(cx + Math.cos(a) * (40 + 30 * rnd(i)), cy + Math.sin(a) * (30 + 25 * rnd(i + 4))); } x.fill();
    x.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 15; k++) {                     // grietas radiales que se ramifican
      let px = cx + 30 * Math.cos(k), py = cy + 25 * Math.sin(k), a = (k / 15) * Math.PI * 2 + rnd(k) * 0.3;
      x.strokeStyle = `rgba(235,240,245,${0.55 + 0.4 * rnd(k + 9)})`; x.lineWidth = 1.2 + rnd(k) * 1.4; x.beginPath(); x.moveTo(px, py);
      const L = 60 + rnd(k * 7) * (Math.abs(Math.cos(a)) > 0.5 ? 520 : 90);
      for (let s = 0; s < L; s += 14) { a += (rnd(k * 31 + s) - 0.5) * 0.5; px += Math.cos(a) * 14; py += Math.sin(a) * 14 * 0.45; x.lineTo(px, py); }
      x.stroke();
    }
    for (let r = 0; r < 3; r++) { x.strokeStyle = 'rgba(230,235,240,0.5)'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, rr = 55 + r * 38 + rnd(i + r * 20) * 10; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr * 1.6, cy + Math.sin(a) * rr * 0.55); } x.stroke(); }
  });
}
function texMatricula() {     // matrícula en blanco (sin letras): franja azul y borde
  return lienzo(520, 112, (x, w, h) => {
    x.fillStyle = '#f1f1ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d3e98'; x.fillRect(0, 0, 44, h);
    x.fillStyle = '#e8c21a'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.arc(22 + Math.cos(a) * 12, 40 + Math.sin(a) * 12, 1.8, 0, 6.3); x.fill(); }
    x.strokeStyle = '#2a2a2a'; x.lineWidth = 5; x.strokeRect(2.5, 2.5, w - 5, h - 5);
  });
}
function texPanal() {         // rejilla inferior en panal
  return lienzo(256, 64, (x, w, h) => {
    x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#34373b'; x.lineWidth = 2.2;
    for (let r = -1; r < 6; r++) for (let c = -1; c < 18; c++) { const cx = c * 16 + (r % 2 ? 8 : 0), cy = r * 13; x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.283 + 0.52; x.lineTo(cx + Math.cos(a) * 8.5, cy + Math.sin(a) * 8.5); } x.stroke(); }
  });
}
function texPiloto() {        // barra de pilotos: rojo oscuro con ópticas
  return lienzo(1024, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a0608'); g.addColorStop(0.5, '#2c0204'); g.addColorStop(1, '#4a0507'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,60,60,0.25)'; for (let i = 0; i < w; i += 6) x.fillRect(i, 0, 2, h);
    x.fillStyle = '#8a0c10'; x.fillRect(20, h * 0.3, w * 0.2, h * 0.4); x.fillRect(w * 0.78, h * 0.3, w * 0.2, h * 0.4);
  });
}

// ------------------------------------------------------------------ rueda de 18" (225/45 R18): neumático con dibujo, llanta de 5 radios en V, disco y pinza
let _dibujo = null;
function dibujo() {           // mapa de normales del neumático (u alrededor, v a lo ancho del perfil)
  return _dibujo || (_dibujo = normalDe(2048, 256, (x, w, h) => {
    x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#909090'; x.fillRect(0, h * 0.10, w, 5); x.fillRect(0, h * 0.90 - 5, w, 5);           // anillos del flanco
    x.fillStyle = '#b4b4b4'; x.fillRect(0, h * 0.22, w, h * 0.56);                                          // banda de rodadura
    x.fillStyle = '#1e1e1e'; for (const v of [0.35, 0.45, 0.55, 0.65]) x.fillRect(0, h * v - 3, w, 6);    // ranuras
    for (let i = 0; i < 72; i++) {
      const u = i / 72 * w; x.save(); x.translate(u, 0);
      x.fillRect(0, h * 0.22, 4, h * 0.13); x.fillRect(8, h * 0.65, 4, h * 0.13);                          // tacos del hombro
      for (let k = 0; k < 3; k++) x.fillRect(14, h * (0.38 + k * 0.1), 2, h * 0.04);                         // laminillas
      x.restore();
    }
  }, 3));
}
function rueda(M, caliperAng, giro = 0) {   // grupo con el eje en z y la cara de fuera hacia +z; centro de la rueda en el origen
  const g = new THREE.Group(), add = (geo, mat, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.rotation.z = giro; g.add(m); return m; };
  // neumático: perfil girado (talón, flanco, hombro y rodadura), un poco aplastado abajo (apoya en el suelo)
  const pr = [new THREE.Vector2(0.228, -0.1), new THREE.Vector2(0.24, -0.107)];
  for (let i = 0; i <= 22; i++) { const a = Math.PI * i / 22, c = Math.cos(a), s = Math.abs(Math.sin(a)); pr.push(new THREE.Vector2(0.276 + 0.054 * Math.pow(s, 2 / 3), -0.1125 * Math.sign(c) * Math.pow(Math.abs(c), 2 / 3))); }
  pr.push(new THREE.Vector2(0.24, 0.107), new THREE.Vector2(0.228, 0.1));
  const tg = new THREE.LatheGeometry(pr, 72); tg.rotateX(Math.PI / 2);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); if (y < -0.3215) tp.setY(i, -0.3215); tp.setZ(i, tp.getZ(i) * (1 + 0.05 * sm(-0.24, -0.33, y))); }
  tg.computeVertexNormals();
  add(tg, M.tyre);
  // llanta: cara de 5 radios en V (extruida, cóncava hacia el centro), aro, labio, buje y tuercas
  const Rr = 0.218, r1 = 0.074, r2 = 0.196, sh = new THREE.Shape(), w = r => mix(0.019, 0.04, (r - r1) / (r2 - r1));
  sh.absarc(0, 0, Rr, 0, Math.PI * 2, false);
  for (let k = 0; k < 5; k++) {
    const a0 = k * 2 * Math.PI / 5, a1 = (k + 1) * 2 * Math.PI / 5, pts = [];
    for (let i = 0; i <= 10; i++) { const a = mix(a0 + w(r2) / r2, a1 - w(r2) / r2, i / 10); pts.push([r2 * Math.cos(a), r2 * Math.sin(a)]); }
    for (let i = 1; i < 6; i++) { const r = mix(r2, r1, i / 6), a = a1 - w(r) / r; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
    for (let i = 0; i <= 4; i++) { const a = mix(a1 - w(r1) / r1, a0 + w(r1) / r1, i / 4); pts.push([r1 * Math.cos(a), r1 * Math.sin(a)]); }
    for (let i = 1; i < 6; i++) { const r = mix(r1, r2, i / 6), a = a0 + w(r) / r; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
    const hole = new THREE.Path(); hole.moveTo(...pts[0]); pts.slice(1).forEach(q => hole.lineTo(...q)); hole.closePath(); sh.holes.push(hole);
    const v = new THREE.Path(), r3 = 0.13, wv = r => (r - r3) * 0.3; v.moveTo(r3 * Math.cos(a0), r3 * Math.sin(a0));
    for (let i = 1; i <= 5; i++) { const r = mix(r3, r2 - 0.004, i / 5), da = wv(r) / r; v.lineTo(r * Math.cos(a0 - da), r * Math.sin(a0 - da)); }
    for (let i = 5; i >= 1; i--) { const r = mix(r3, r2 - 0.004, i / 5), da = wv(r) / r; v.lineTo(r * Math.cos(a0 + da), r * Math.sin(a0 + da)); }
    v.closePath(); sh.holes.push(v);
  }
  const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.0045, bevelSegments: 2, curveSegments: 48 });
  const fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const r = Math.hypot(fp.getX(i), fp.getY(i)); fp.setZ(i, fp.getZ(i) + 0.05 - 0.034 * Math.pow(cl(1 - r / Rr), 1.2)); }
  fg.computeVertexNormals(); add(fg, M.rim);
  const barrel = new THREE.CylinderGeometry(0.217, 0.217, 0.2, 48, 1, true); barrel.rotateX(Math.PI / 2); add(barrel, M.rimIn, -0.02);
  add(new THREE.TorusGeometry(0.221, 0.0085, 8, 56), M.rim, 0.083);
  const hub = new THREE.CylinderGeometry(0.046, 0.05, 0.02, 32); hub.rotateX(Math.PI / 2); add(hub, M.rimIn, 0.052);
  const cap = new THREE.CylinderGeometry(0.03, 0.03, 0.008, 32); cap.rotateX(Math.PI / 2); add(cap, M.gloss, 0.064);
  for (let k = 0; k < 5; k++) { const n = new THREE.CylinderGeometry(0.0105, 0.0105, 0.016, 6); n.rotateX(Math.PI / 2); const a = (k + 0.5) * 2 * Math.PI / 5; n.translate(Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.058); add(n, M.rim); }
  // freno: disco ventilado y pinza
  const disc = new THREE.CylinderGeometry(0.168, 0.168, 0.026, 48); disc.rotateX(Math.PI / 2); add(disc, M.disc, -0.035);
  const hat = new THREE.CylinderGeometry(0.085, 0.085, 0.05, 32); hat.rotateX(Math.PI / 2); add(hat, M.disc, 0.0);
  const cs = new THREE.Shape(); cs.absarc(0, 0, 0.192, -0.45, 0.45, false); cs.absarc(0, 0, 0.128, 0.45, -0.45, true);
  const cg = new THREE.ExtrudeGeometry(cs, { depth: 0.058, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 12 });
  cg.rotateZ(caliperAng - giro); add(cg, M.caliper, -0.068);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ------------------------------------------------------------------ el coche
// opts: color (pintura metalizada; por defecto gris azulado claro), hoodAngle (rad, 65°), damage (true), shards (true), hazards (false)
export function makeEV(R, opts = {}) {
  DMG = opts.damage !== false;
  const G = new THREE.Group(); G.name = 'coche_ev';
  const V2 = (a, b = a) => new THREE.Vector2(a, b), po = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  const tx = (t, r) => { const c = t.clone(); c.repeat.set(r, r); c.needsUpdate = true; return c; };
  const pbr = (n, o) => { try { return R && R.pbr ? R.pbr(n, o) : null; } catch (e) { return null; } };
  // materiales
  const M = {};
  M.paint = new THREE.MeshPhysicalMaterial({ color: opts.color ?? 0xb9c4cc, metalness: 0.55, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.03 });
  M.paintIn = new THREE.MeshPhysicalMaterial({ color: opts.color ?? 0xb9c4cc, metalness: 0.4, roughness: 0.48, clearcoat: 0.5, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  M.trim = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.74, normalMap: tx(grano(), 7), normalScale: V2(0.35) });
  M.under = new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.95, side: THREE.DoubleSide });
  M.gloss = new THREE.MeshPhysicalMaterial({ color: 0x08090a, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0e12, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.92, envMapIntensity: 1.5 });
  M.tyre = new THREE.MeshStandardMaterial({ color: 0x222326, roughness: 0.88, normalMap: dibujo(), normalScale: V2(0.9) });
  M.rim = new THREE.MeshStandardMaterial({ color: 0xc3c7cc, metalness: 1, roughness: 0.26 });
  M.rimIn = new THREE.MeshStandardMaterial({ color: 0x5e6267, metalness: 0.9, roughness: 0.45, side: THREE.DoubleSide });
  M.disc = new THREE.MeshStandardMaterial({ color: 0x77797c, metalness: 0.9, roughness: 0.5 });
  M.caliper = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.3, roughness: 0.45 });
  M.amber = new THREE.MeshStandardMaterial({ color: 0x6e430f, emissive: 0xff7a00, emissiveIntensity: 0, roughness: 0.3, ...po });
  M.lens = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, ...po });
  M.al = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.95, roughness: 0.4, normalMap: tx(grano(), 5), normalScale: V2(0.22) });
  M.black = new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.76, normalMap: tx(grano(), 3), normalScale: V2(0.45) });
  M.bay = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.9, side: THREE.DoubleSide });
  M.liner = new THREE.MeshStandardMaterial({ color: 0x1e1f21, roughness: 0.9, normalMap: tx(grano(), 4), normalScale: V2(0.5), side: THREE.DoubleSide });
  M.orange = new THREE.MeshPhysicalMaterial({ color: 0xff6a00, roughness: 0.45, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  M.orangeB = new THREE.MeshPhysicalMaterial({ color: 0xf26200, roughness: 0.6, metalness: 0 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x212224, roughness: 0.7 });
  M.inside = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.92, side: THREE.DoubleSide });
  M.seat = pbr('tela_traje', { color: 0x2a2c30, rep: [4, 4], rough: 1, ao: false }) || new THREE.MeshStandardMaterial({ color: 0x33363a, roughness: 0.95 });
  M.seam = new THREE.MeshBasicMaterial({ color: 0x060606, side: THREE.DoubleSide, ...po });
  M.mirror = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.03 });
  M.pad = new THREE.MeshStandardMaterial({ color: 0x4a4b4f, roughness: 0.95, normalMap: tx(grano(), 6), normalScale: V2(0.8), side: THREE.DoubleSide });

  // carrocería y cristales
  const B = carroceria(M); G.add(B.mesh);
  G.add(cristales(B.cols, M));

  // MORRO: faros LED finos (el de +z, roto), banda negra entre los faros, rejilla inferior y matrícula en blanco
  const [fT, fE] = texFaro(false), [fTr, fEr] = texFaro(true);
  const faroM = new THREE.MeshPhysicalMaterial({ map: fT, emissive: 0xffffff, emissiveMap: fE, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.4, clearcoat: 1, ...po });
  const faroRotoM = faroM.clone(); faroRotoM.map = fTr; faroRotoM.emissiveMap = fEr;
  const grietaM = new THREE.MeshPhysicalMaterial({ map: texGrietas(), transparent: true, roughness: 0.05, clearcoat: 1, depthWrite: false, ...po });
  const faroPt = (s, u, t) => [s * mix(0.40, 0.78, u), 0.765 + 0.012 * u + t * mix(0.019, 0.028, u)];
  for (const s of [-1, 1]) {
    const roto = s > 0 && DMG;
    parche(G, (u, v) => faroPt(s, u, mix(-1, 1, v)), 48, 4, roto ? faroRotoM : faroM, true, 0.002);
    parche(G, (u, v) => faroPt(s, mix(0.82, 0.98, u), mix(-0.85, -0.05, v)), 8, 2, M.amber, true, 0.004);
    parche(G, (u, v) => faroPt(s, u, mix(-1.1, 1.1, v)), 48, 4, roto ? grietaM : M.lens, true, 0.008);
  }
  const glossO = M.gloss.clone(); Object.assign(glossO, po);
  parche(G, (u, v) => [mix(-0.40, 0.40, u), 0.765 + mix(-0.019, 0.019, v)], 40, 2, glossO, true, 0.0018);
  const panal = texPanal(); panal.repeat.set(9, 1);
  parche(G, (u, v) => [mix(-0.60, 0.60, u), mix(0.255, 0.35, v)], 48, 3, new THREE.MeshStandardMaterial({ map: panal, roughness: 0.6, ...po }), true, 0.002);
  const matM = new THREE.MeshStandardMaterial({ map: texMatricula(), roughness: 0.35, metalness: 0.1, ...po });
  parche(G, (u, v) => [mix(0.26, -0.26, u), mix(0.37, 0.48, v)], 16, 3, matM, true, 0.005);
  if (DMG) {   // el golpe, en la pintura: rozaduras, el paragolpes rajado y un trozo arrancado (plástico negro debajo)
    const t = lienzo(512, 512, (x, w, h) => {
      const cx = w * 0.45;
      for (let i = 0; i < 260; i++) {            // rozaduras: trazos cortos, casi horizontales, junto al poste
        const yy = h * (0.18 + 0.66 * rnd(i * 2.7)), xx = cx + (rnd(i * 5.3) - 0.5) * w * (0.12 + 0.25 * rnd(i * 9.1)), L = 6 + rnd(i * 1.9) * 40;
        x.strokeStyle = rnd(i * 3.3) < 0.6 ? `rgba(232,234,236,${0.25 + 0.4 * rnd(i)})` : `rgba(70,72,76,${0.3 + 0.4 * rnd(i + 7)})`;
        x.lineWidth = 0.8 + rnd(i * 4.4) * 2.2; x.beginPath(); x.moveTo(xx - L / 2, yy); x.lineTo(xx + L / 2, yy + (rnd(i * 6.6) - 0.5) * 6); x.stroke();
      }
      const raja = (pts, wd) => { x.strokeStyle = 'rgba(12,12,13,0.95)'; x.lineWidth = wd; x.lineJoin = 'miter'; x.beginPath(); pts.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a * w, b * h)); x.stroke(); };
      raja([[0.47, 0.52], [0.40, 0.44], [0.33, 0.40], [0.27, 0.31], [0.18, 0.27], [0.10, 0.17]], 4);
      raja([[0.47, 0.52], [0.52, 0.60], [0.61, 0.63], [0.66, 0.72], [0.77, 0.78]], 3.5);
      raja([[0.40, 0.44], [0.37, 0.56], [0.31, 0.62]], 2.2);
      x.fillStyle = 'rgba(16,16,17,0.97)'; x.beginPath(); [[0.40, 0.66], [0.47, 0.62], [0.53, 0.68], [0.51, 0.76], [0.44, 0.79], [0.39, 0.74]].forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a * w, b * h)); x.fill();
      x.strokeStyle = 'rgba(225,228,230,0.7)'; x.lineWidth = 1.5; x.stroke();
    });
    parche(G, (u, v) => [mix(0.66, 0.26, u), mix(0.28, 0.73, v)], 24, 24, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.75, depthWrite: false, ...po }), true, 0.0025);
  }
  // COLA: barra de pilotos de lado a lado (intermitentes ámbar y marcha atrás), matrícula, difusor negro con catadióptricos
  const pilM = new THREE.MeshPhysicalMaterial({ map: texPiloto(), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, ...po });
  parche(G, (u, v) => { const z = mix(-0.80, 0.80, u); return [z, 0.945 + mix(-1, 1, v) * mix(0.011, 0.028, sm(0.45, 0.62, Math.abs(z)))]; }, 96, 3, pilM, false, 0.003);
  const revM = new THREE.MeshStandardMaterial({ color: 0xd9dcde, roughness: 0.15, metalness: 0.3, ...po }), refM = new THREE.MeshStandardMaterial({ color: 0x6a0306, roughness: 0.3, ...po });
  for (const s of [-1, 1]) {
    parche(G, (u, v) => [s * mix(0.66, 0.785, u), 0.945 + mix(-0.85, -0.1, v) * 0.028], 6, 2, M.amber, false, 0.005);
    parche(G, (u, v) => [s * mix(0.56, 0.63, u), 0.945 + mix(-0.8, -0.1, v) * 0.027], 4, 2, revM, false, 0.005);
    parche(G, (u, v) => [s * mix(0.60, 0.70, u), mix(0.300, 0.322, v)], 4, 1, refM, false, 0.004);
  }
  parche(G, (u, v) => [mix(-0.26, 0.26, u), mix(0.52, 0.63, v)], 16, 3, matM, false, 0.005);
  parche(G, (u, v) => [mix(-0.62, 0.62, u), mix(0.265, 0.36, v)], 48, 3, new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.7, normalMap: tx(grano(), 3), normalScale: V2(0.4), ...po }), false, 0.002);

  const costuraCara = (pts, frente, w = 0.004) => {      // junta sobre la cara del morro / de la cola (polilínea en z, y)
    const P = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 10; k++) P.push([mix(pts[i][0], pts[i + 1][0], k / 10), mix(pts[i][1], pts[i + 1][1], k / 10)]);
    P.push(pts[pts.length - 1]);
    const sg = frente ? 1 : -1, Q = [], q = { x: 0, y: 0, z: 0 };
    for (const [z, y] of P) { const x = caraX(z, y, frente); if (x === null) continue; q.x = x + sg * 0.0015; q.y = y; q.z = z; if (frente) dent(q); Q.push(V(q.x, q.y, q.z)); }
    const pos = [], idx = [];
    Q.forEach((p, i) => { const t = Q[Math.min(i + 1, Q.length - 1)].clone().sub(Q[Math.max(i - 1, 0)]).normalize(), b = new THREE.Vector3().crossVectors(t, V(sg, 0, 0)).normalize().multiplyScalar(w / 2);
      pos.push(p.x + b.x, p.y + b.y, p.z + b.z, p.x - b.x, p.y - b.y, p.z - b.z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, M.seam));
  };
  costuraCara([[-0.83, 0.736], [-0.4, 0.738], [0.4, 0.738], [0.83, 0.736]], true);                    // paragolpes / capó
  costuraCara([[-0.70, 0.905], [-0.70, 0.66], [0.70, 0.66], [0.70, 0.905]], false);                  // portón
  const entrada = new THREE.MeshStandardMaterial({ map: (() => { const t = texPanal(); t.repeat.set(1, 2); return t; })(), roughness: 0.55, ...po });
  for (const s of [-1, 1]) parche(G, (u, v) => [s * mix(0.63, 0.71, u), mix(0.38, 0.52, v) - 0.01 * u], 4, 6, entrada, true, 0.002);
  // juntas de las puertas, tapa del cargador, manillas enrasadas y retrovisores
  const costura = (pts, s, w = 0.0045) => {
    const P = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) P.push([mix(pts[i][0], pts[i + 1][0], k / 6), mix(pts[i][1], pts[i + 1][1], k / 6)]);
    P.push(pts[pts.length - 1]);
    const Q = P.map(([x, y]) => V(x, y, s * (sideZ(x, y) + 0.0012))), pos = [], idx = [];
    Q.forEach((q, i) => {
      const t = Q[Math.min(i + 1, Q.length - 1)].clone().sub(Q[Math.max(i - 1, 0)]).normalize(), b = new THREE.Vector3().crossVectors(t, V(0, 0, 1)).multiplyScalar(w / 2);
      pos.push(q.x + b.x, q.y + b.y, q.z, q.x - b.x, q.y - b.y, q.z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, M.seam));
  };
  const arcoT = []; for (let a = 10; a <= 40; a += 5) arcoT.push([AXR + (RA + CLAD + 0.006) * Math.cos(a * Math.PI / 180), RT + (RA + CLAD + 0.006) * Math.sin(a * Math.PI / 180)]);
  for (const s of [-1, 1]) {
    costura([[0.93, SKIRT + 0.004], [0.93, 0.95]], s);
    costura([[-0.17, SKIRT + 0.004], [-0.17, 0.96]], s);
    costura([...arcoT, [-1.08, 0.75], [-1.14, 0.85], [-1.19, 0.95]], s);
    for (const [hx, hy] of [[0.30, 0.862], [-0.62, 0.872]]) {
      const z = sideZ(hx, hy), ang = Math.atan(-(sideZ(hx, hy + 0.01) - sideZ(hx, hy - 0.01)) / 0.02);
      const h = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.03, 0.014, 2, 0.006), M.gloss); h.position.set(hx, hy, s * (z - 0.004)); h.rotation.x = -s * ang; G.add(h);
    }
    const m = new THREE.Group(); m.position.set(0.86, 1.0, s * 0.955); G.add(m);
    const hs = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.105, 0.21, 3, 0.04), M.gloss); hs.position.z = s * 0.03; hs.rotation.y = s * 0.12; m.add(hs);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.075), M.mirror); gl.position.set(-0.0605, 0, s * 0.03); gl.rotation.y = -Math.PI / 2 + s * 0.12; m.add(gl);
    const st = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.03, 0.1, 2, 0.01), M.gloss); st.position.set(0.01, -0.045, -s * 0.06); m.add(st);
    const rep = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.012, 0.09, 2, 0.005), M.amber); rep.position.set(0.052, -0.042, s * 0.07); rep.rotation.y = s * 0.12; m.add(rep);
  }
  { const tc = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); tc.push([-1.70 + 0.085 * Math.sign(c) * Math.pow(Math.abs(c), 0.35), 0.85 + 0.052 * Math.sign(sn) * Math.pow(Math.abs(sn), 0.35)]); } costura(tc, 1); }

  // ruedas (pinza detrás del eje) y pasos de rueda por dentro
  for (const ax of [AXF, AXR]) for (const s of [-1, 1]) {
    const w = rueda(M, s > 0 ? Math.PI * 0.85 : Math.PI * 0.15, rnd(ax * 3 + s) * 1.3);
    w.position.set(ax, 0.322, s * 0.77); if (s < 0) w.rotation.y = Math.PI; G.add(w);
    const lg = new THREE.CylinderGeometry(RA - 0.008, RA - 0.008, 0.30, 40, 1, true, 1.35, 3.6); lg.rotateX(Math.PI / 2);
    const li = new THREE.Mesh(lg, M.liner); li.position.set(ax, RT, s * (WID(ax) - 0.17)); G.add(li);
  }

  // ---------------- VANO DELANTERO (capó abierto): aletas interiores, torretas, frente, cortafuegos con la rejilla del parabrisas
  const add = (geo, mat, x = 0, y = 0, z = 0, P = G) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); P.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, r = 0.01, P = G) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)), mat, x, y, z, P);
  const cyl = (r, l, mat, x, y, z, ax = 'z', seg = 32, P = G) => { const g = new THREE.CylinderGeometry(r, r, l, seg); if (ax === 'z') g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateZ(Math.PI / 2); return add(g, mat, x, y, z, P); };
  const entre = (a, b, r, mat, seg = 12) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const tubo = (pts, r, mat, seg = 64, rs = 14) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), seg, r, rs, false), mat);
  const dentGeo = m => { const p = m.geometry.attributes.position, q = { x: 0, y: 0, z: 0 }; for (let i = 0; i < p.count; i++) { q.x = p.getX(i) + m.position.x; q.y = p.getY(i) + m.position.y; q.z = p.getZ(i) + m.position.z; dent(q); p.setXYZ(i, q.x - m.position.x, q.y - m.position.y, q.z - m.position.z); } m.geometry.computeVertexNormals(); return m; };
  const tira = (xs, prof, mat) => {     // perfil prof(x) → [[z, y], …] extendido a lo largo de x
    const rows = prof(xs[0]).length, pos = [], idx = [];
    xs.forEach(x => prof(x).forEach(([z, y]) => pos.push(x, y, z)));
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < rows - 1; j++) { const a = i * rows + j, b = a + rows; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(g, mat);
  };
  const xsB = []; for (let i = 0; i <= 30; i++) xsB.push(mix(COWL + 0.004, HOODF - 0.006, i / 30));
  for (const s of [-1, 1]) dentGeo(tira(xsB, x => { const S = halfSec(x), e = s * (S.zTop - 0.004); return [[e, S.yb - 0.003], [e, S.yb - 0.05], [s * ZWELL, S.yb - 0.05], [s * ZWELL, YBAY]]; }, M.paintIn));
  add(new THREE.PlaneGeometry(HOODF - COWL, 2 * ZWELL).rotateX(-Math.PI / 2), M.bay, (COWL + HOODF) / 2, YBAY, 0);
  const pared = (x, ym, mat) => {   // pared vertical en x, de YBAY hasta el borde de la chapa de arriba
    const S = halfSec(x), pos = [], idx = [], n = 24;
    for (let i = 0; i <= n; i++) { const z = mix(-S.zTop + 0.004, S.zTop - 0.004, i / n), yT = ym(S.yb + CROWN * (1 - (z / S.zTop) ** 2)) - 0.004; pos.push(x, YBAY, z, x, yT, z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(g, mat);
  };
  { const [sc, yl, yh] = capS(HOODF - 0.004); dentGeo(pared(HOODF - 0.004, y => { const c = cl(y, yl, yh); return c + (y - c) * sc; }, M.black)); }
  pared(COWL + 0.004, y => y, M.black);
  const S0 = halfSec(COWL), yCw = S0.T;
  dentGeo(box(0.09, 0.03, 2 * halfSec(HOODF).zTop - 0.12, M.black, HOODF - 0.06, halfSec(HOODF).yb - 0.03, 0, 0.008));   // travesaño del cierre
  dentGeo(box(0.04, 0.025, 0.06, M.disc, HOODF - 0.05, halfSec(HOODF).yb - 0.005, 0, 0.005));                            // cierre del capó
  { // rejilla del parabrisas (plástico negro con ranuras) y escobillas sobre el cristal
    const ran = lienzo(64, 512, (x, w, h) => { x.fillStyle = '#151617'; x.fillRect(0, 0, w, h); x.fillStyle = '#030303'; for (let v = 4; v < h; v += 12) x.fillRect(w * 0.12, v, w * 0.76, 5); });
    ran.repeat.set(1, 8);
    const g = new THREE.PlaneGeometry(0.17, 2 * S0.zTop - 0.03).rotateX(-Math.PI / 2);
    const m = add(g, new THREE.MeshStandardMaterial({ map: ran, roughness: 0.7, side: THREE.DoubleSide }), COWL + 0.08, yCw - 0.05, 0); m.rotation.z = -0.52;
    const glassY = (x, z) => { const S = halfSec(x), h = Math.max(0, HT(x) - S.T), cr = CROWN + 0.006 * cl(h / 0.15), rr = Math.min(0.10, 0.35 * h), ze = S.zTop - 0.17 * cl(h / 0.45) - rr; return HT(x) - cr + cr * (1 - Math.min(1, (z / ze) ** 2)); };
    for (const [z0, z1] of [[-0.66, -0.06], [0.02, 0.58]]) {
      const pts = []; for (let i = 0; i <= 8; i++) { const z = mix(z0, z1, i / 8), x = COWL - 0.07 + 0.03 * (i / 8); pts.push([x, glassY(x, z) + 0.012, z]); }
      tubo(pts, 0.006, M.rubber, 24, 8);
      tubo(pts.map(([x, y, z], i) => [x + 0.012, y + 0.01, z + (z1 - z0) * 0.05]), 0.005, M.gloss, 24, 8);
    }
  }
  // torretas de la suspensión
  for (const s of [-1, 1]) { const S = halfSec(AXF), y = S.yb - 0.05; cyl(0.07, 0.07, M.paintIn, AXF - 0.02, y + 0.005, s * 0.69, 'y'); cyl(0.034, 0.02, M.rubber, AXF - 0.02, y + 0.045, s * 0.69, 'y');
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; cyl(0.008, 0.012, M.disc, AXF - 0.02 + Math.cos(a) * 0.052, y + 0.044, s * 0.69 + Math.sin(a) * 0.052, 'y', 6); } }

  // ---------------- MOTOR, INVERSOR, CABLES NARANJAS DE ALTA TENSIÓN
  cyl(0.15, 0.44, M.al, 1.48, 0.56, 0.02);                                        // motor eléctrico
  for (let k = 0; k < 9; k++) cyl(0.156, 0.012, M.al, 1.48, 0.56, -0.17 + k * 0.045);
  box(0.30, 0.26, 0.16, M.al, 1.50, 0.53, -0.30, 0.03);                            // reductora
  const INV = V(1.47, 0.765, 0.02);                                               // inversor: 0,40 × 0,15 × 0,46, tapa a 0,84
  box(0.40, 0.15, 0.46, M.al, INV.x, INV.y, INV.z, 0.02);
  box(0.42, 0.012, 0.48, M.al, INV.x, INV.y + 0.058, INV.z, 0.004);               // brida de la tapa
  for (let k = 0; k < 7; k++) box(0.30, 0.016, 0.009, M.al, INV.x + 0.03, INV.y + 0.083, INV.z + 0.07 + k * 0.023, 0.003);   // nervios
  for (let k = 0; k < 12; k++) { const t = k / 12, per = t < 0.5 ? [mix(-0.2, 0.2, t * 2), -0.23] : [mix(0.2, -0.2, t * 2 - 1), 0.23]; cyl(0.0075, 0.008, M.disc, INV.x + per[0], INV.y + 0.068, INV.z + per[1], 'y', 6); }
  { // pegatina amarilla de alta tensión (triángulo con el rayo), en la tapa, mirando hacia delante
    const t = lienzo(256, 232, (x) => {
      x.fillStyle = '#111'; x.beginPath(); x.moveTo(128, 4); x.lineTo(252, 226); x.lineTo(4, 226); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = '#111'; x.stroke(); x.fill();
      x.fillStyle = '#f5c400'; x.beginPath(); x.moveTo(128, 30); x.lineTo(228, 212); x.lineTo(28, 212); x.closePath(); x.fill();
      x.fillStyle = '#111'; x.beginPath(); x.moveTo(140, 74); x.lineTo(98, 150); x.lineTo(127, 150); x.lineTo(110, 200); x.lineTo(160, 128); x.lineTo(131, 128); x.lineTo(152, 74); x.closePath(); x.fill();
    });
    const g = new THREE.PlaneGeometry(0.09, 0.0815); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2);
    add(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.45, ...po }), INV.x + 0.06, INV.y + 0.0757, INV.z - 0.10);
  }
  // conector naranja de alta tensión (sobre la tapa, detrás) con su palanca y los dos manguitos por donde entran los cables
  const CN = V(INV.x - 0.12, INV.y + 0.115, INV.z - 0.06);
  box(0.07, 0.03, 0.17, M.al, CN.x + 0.005, INV.y + 0.088, CN.z, 0.006);
  box(0.08, 0.062, 0.15, M.orange, CN.x, CN.y - 0.006, CN.z, 0.008);
  box(0.022, 0.012, 0.128, M.orangeB, CN.x + 0.016, CN.y + 0.03, CN.z, 0.005);
  for (const dz of [-0.066, 0.066]) { cyl(0.009, 0.012, M.orangeB, CN.x + 0.016, CN.y + 0.022, CN.z + dz, 'z', 12); cyl(0.0085, 0.01, M.disc, CN.x + 0.005, INV.y + 0.105, CN.z + dz * 1.33, 'y', 6); }
  for (const dz of [-0.045, 0, 0.045]) box(0.006, 0.044, 0.01, M.orange, CN.x + 0.041, CN.y - 0.008, CN.z + dz, 0.002);
  for (const dz of [-0.04, 0.04]) { cyl(0.018, 0.045, M.orangeB, CN.x - 0.064, CN.y, CN.z + dz, 'x', 20); for (let k = 0; k < 3; k++) cyl(0.0195, 0.005, M.orangeB, CN.x - 0.05 - k * 0.012, CN.y, CN.z + dz, 'x', 20); }
  // los dos cables gruesos (25 mm): salen hacia atrás, giran junto al cortafuegos y entran desde arriba en la caja de distribución
  const CL = new THREE.CatmullRomCurve3([[CN.x - 0.08, CN.y, CN.z], [1.19, CN.y + 0.004, CN.z], [1.12, CN.y - 0.001, CN.z - 0.03], [1.09, CN.y - 0.006, CN.z - 0.10], [1.085, CN.y - 0.002, CN.z - 0.17], [1.085, 0.905, -0.268], [1.085, 0.928, -0.31], [1.085, 0.912, -0.333], [1.085, 0.893, -0.336]].map(q => V(...q)), false, 'centripetal');
  const cabs = [-0.04, 0.04].map(o => {
    let N = V(0, 0, 1); const pts = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60, T = CL.getTangentAt(t), th = V(T.x, 0, T.z); if (th.length() > 0.25) N = V(0, 1, 0).cross(th.normalize()).normalize(); pts.push(CL.getPointAt(t).addScaledVector(N, o)); }
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); add(new THREE.TubeGeometry(c, 90, 0.0125, 16, false), M.orange); return c;
  });
  box(0.13, 0.05, 0.075, M.orange, 1.085, 0.845, -0.336, 0.01);
  for (const o of [-0.04, 0.04]) { cyl(0.018, 0.03, M.orangeB, 1.085 - o, 0.885, -0.336, 'y', 20); for (let k = 0; k < 2; k++) cyl(0.0195, 0.005, M.orangeB, 1.085 - o, 0.878 + k * 0.012, -0.336, 'y', 20); }
  for (const t of [0.42, 0.6]) {     // grapas: una pinza negra que sujeta los dos cables y su pata al cortafuegos
    const a = cabs[0].getPointAt(t), b = cabs[1].getPointAt(t), T = cabs[0].getTangentAt(t), S = b.clone().sub(a).normalize(), U = new THREE.Vector3().crossVectors(S, T).normalize(), Sx = new THREE.Vector3().crossVectors(T, U);
    const c = box(0.024, 0.034, 0.118, M.black, 0, 0, 0, 0.008); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, U, Sx));
    for (const p of [a, b]) { const r = add(new THREE.TorusGeometry(0.0142, 0.0032, 8, 24), M.rubber); r.position.copy(p); r.quaternion.setFromUnitVectors(V(0, 0, 1), T); }
    entre(c.position.clone(), V(COWL + 0.006, c.position.y - 0.05, c.position.z), 0.006, M.disc);
  }
  // caja de distribución (PDU) a la izquierda, con un tercer cable naranja (20 mm) que va al compresor, bajo la tapa negra
  box(0.22, 0.16, 0.28, M.al, 1.135, 0.74, -0.38, 0.02);
  for (let k = 0; k < 4; k++) box(0.012, 0.012, 0.24, M.al, 1.17 + k * 0.022, 0.826, -0.38, 0.003);
  box(0.04, 0.06, 0.08, M.orange, 1.26, 0.75, -0.45, 0.01);
  tubo([[1.28, 0.75, -0.45], [1.40, 0.72, -0.46], [1.56, 0.66, -0.46], [1.69, 0.64, -0.42], [1.79, 0.63, -0.36]], 0.010, M.orange, 48, 12);
  // tapa de plástico negro texturado (delante), con nervios
  box(0.26, 0.035, 0.80, M.black, 1.815, 0.72, -0.12, 0.012);
  for (const dz of [-0.36, -0.12, 0.12]) box(0.21, 0.012, 0.014, M.black, 1.815, 0.742, dz, 0.004);
  // batería de 12 V (derecha, detrás) con bornes y brida
  box(0.17, 0.17, 0.24, M.gloss, 1.14, 0.63, 0.40, 0.012); box(0.172, 0.03, 0.242, M.rubber, 1.14, 0.728, 0.40, 0.008);
  cyl(0.016, 0.028, new THREE.MeshStandardMaterial({ color: 0xb81d1d, roughness: 0.5 }), 1.19, 0.755, 0.31, 'y'); cyl(0.012, 0.024, M.disc, 1.19, 0.752, 0.49, 'y');
  box(0.03, 0.012, 0.27, M.disc, 1.11, 0.748, 0.40, 0.004);
  tubo([[1.19, 0.77, 0.49], [1.24, 0.79, 0.55], [1.32, 0.74, 0.58], [1.42, 0.70, 0.58]], 0.006, M.rubber, 20, 8);
  box(0.14, 0.08, 0.18, M.black, 1.37, 0.72, 0.42, 0.012);                       // caja de fusibles
  tubo([[1.19, 0.77, 0.31], [1.24, 0.80, 0.33], [1.30, 0.76, 0.36]], 0.007, new THREE.MeshStandardMaterial({ color: 0x9a1515, roughness: 0.6 }), 16, 8);
  // depósito del refrigerante (plástico blanco translúcido, líquido rosa) y su manguito
  box(0.15, 0.065, 0.11, new THREE.MeshStandardMaterial({ color: 0xd8457c, roughness: 0.3 }), 1.76, 0.672, 0.42, 0.01);
  box(0.16, 0.12, 0.12, new THREE.MeshPhysicalMaterial({ color: 0xece9e1, roughness: 0.35, transparent: true, opacity: 0.8 }), 1.76, 0.70, 0.42, 0.018);
  cyl(0.03, 0.03, M.rubber, 1.74, 0.775, 0.42, 'y'); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; box(0.006, 0.026, 0.006, M.rubber, 1.74 + Math.cos(a) * 0.031, 0.775, 0.42 + Math.sin(a) * 0.031, 0.002); }
  tubo([[1.78, 0.64, 0.38], [1.72, 0.62, 0.32], [1.66, 0.69, 0.27], [1.62, 0.72, 0.25]], 0.014, M.rubber, 24, 10);
  tubo([[1.67, 0.72, 0.10], [1.75, 0.66, 0.12], [1.85, 0.62, 0.14], [1.95, 0.6, 0.15]], 0.016, M.rubber, 24, 10);
  // depósito del líquido de frenos y tapón del lavaparabrisas
  box(0.08, 0.07, 0.09, new THREE.MeshPhysicalMaterial({ color: 0xe6dcb0, roughness: 0.35, transparent: true, opacity: 0.85 }), 1.36, 0.80, -0.55, 0.012); cyl(0.022, 0.02, M.rubber, 1.36, 0.845, -0.55, 'y');
  cyl(0.02, 0.05, M.rubber, 1.86, 0.71, 0.53, 'y'); cyl(0.024, 0.02, new THREE.MeshStandardMaterial({ color: 0x2c6ad1, roughness: 0.4 }), 1.86, 0.74, 0.53, 'y');
  const cablesLocal = cabs[0].getPointAt(0.3).add(cabs[1].getPointAt(0.3)).multiplyScalar(0.5);

  // ---------------- CAPÓ: la chapa de arriba entre COWL y HOODF, con grosor, aislante por dentro, la esquina del golpe doblada
  const hc = B.cols.map((x, i) => [x, i]).filter(([x]) => x >= COWL - 1e-6 && x <= HOODF + 1e-6), ni = hc.length, nj = LOOP - 2 * JT0 + 1;
  const PIV = V(COWL - 0.012, TOPC(COWL) - 0.03, 0), ang = opts.hoodAngle ?? 65 * Math.PI / 180, TH = 0.032, hp = [];
  for (const [, ci] of hc) for (let j = 0; j < nj; j++) {
    const k = (ci * LOOP + JT0 + j) * 3, p = { x: B.pos[k], y: B.pos[k + 1], z: B.pos[k + 2] };
    if (DMG) { const g = Math.exp(-((p.z - PZ) ** 2) / 0.06), kk = sm(HOODF - 0.34, HOODF, p.x) * g; p.y += kk * (0.045 + 0.012 * Math.sin((p.x - HOODF) * 55 + p.z * 18)); p.x -= 0.03 * kk; }
    hp.push(p.x - PIV.x, p.y - PIV.y, p.z);
  }
  const NH0 = ni * nj; for (let i = 0; i < NH0; i++) hp.push(hp[i * 3], hp[i * 3 + 1] - TH, hp[i * 3 + 2]);
  const gO = [], gI = [], gP = [], gE = [], edge = (a, b) => gE.push(a, b, NH0 + a, b, NH0 + b, NH0 + a);
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = (i + 1) * nj + j, c = b + 1, d = a + 1;
    gO.push(a, b, d, b, c, d);
    (i > 1 && i < ni - 4 && j > 1 && j < nj - 3 ? gP : gI).push(NH0 + a, NH0 + d, NH0 + b, NH0 + b, NH0 + d, NH0 + c);
  }
  for (let i = 0; i < ni - 1; i++) { edge(i * nj, (i + 1) * nj); edge((i + 1) * nj + nj - 1, i * nj + nj - 1); }
  for (let j = 0; j < nj - 1; j++) { edge((ni - 1) * nj + j, (ni - 1) * nj + j + 1); edge(j + 1, j); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
  hg.setIndex([...gO, ...gI, ...gP, ...gE]); let o = 0; [gO, gI, gP, gE].forEach((L, m) => { hg.addGroup(o, L.length, m); o += L.length; });
  { const uvh = new Float32Array(hp.length / 3 * 2); for (let i = 0; i < hp.length / 3; i++) { uvh[i * 2] = hp[i * 3] * 3; uvh[i * 2 + 1] = hp[i * 3 + 2] * 3; } hg.setAttribute('uv', new THREE.BufferAttribute(uvh, 2)); }
  hg.computeVertexNormals();
  const hood = new THREE.Group(); hood.position.copy(PIV); hood.rotation.z = ang; G.add(hood);
  hood.add(new THREE.Mesh(hg, [M.paint, M.paintIn, M.pad, M.paintIn]));
  { const hy = (xl, z) => { const S = halfSec(xl + PIV.x); return S.yb + CROWN * (1 - (z / S.zTop) ** 2) - PIV.y - TH; };
    for (const [a, b] of [[[0.12, -0.55], [0.86, 0.55]], [[0.12, 0.55], [0.86, -0.55]], [[0.49, -0.68], [0.49, 0.68]]]) for (let k = 0; k < 3; k++) {
      const p0 = [mix(a[0], b[0], k / 3), mix(a[1], b[1], k / 3)], p1 = [mix(a[0], b[0], (k + 1) / 3), mix(a[1], b[1], (k + 1) / 3)];
      const A = V(p0[0], hy(p0[0], p0[1]) - 0.008, p0[1]), Bq = V(p1[0], hy(p1[0], p1[1]) - 0.008, p1[1]), d = Bq.clone().sub(A);
      const m = new THREE.Mesh(new THREE.BoxGeometry(d.length() + 0.03, 0.016, 0.04), M.paintIn); m.position.copy(A).add(Bq).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize()); hood.add(m);
    } }
  const hC = V(0, 0, 0); for (let i = 0; i < NH0; i++) hC.add(V(hp[i * 3], hp[i * 3 + 1], hp[i * 3 + 2])); hC.multiplyScalar(1 / NH0);
  const hoodLocal = hC.clone().applyAxisAngle(V(0, 0, 1), ang).add(PIV);
  const toG = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 0, 1), ang).add(PIV);
  for (const s of [-1, 1]) {           // amortiguadores de gas del capó
    const zz = s * (halfSec(COWL + 0.2).zTop - 0.05), a = V(COWL + 0.16, halfSec(COWL + 0.16).yb - 0.045, zz), b = toG(0.42, TOPC(COWL + 0.42) - PIV.y - TH - 0.012, zz);
    const m = a.clone().lerp(b, 0.55); entre(a, m, 0.011, M.gloss); entre(m, b, 0.0055, M.mirror);
  }
  { const strk = add(new THREE.TorusGeometry(0.018, 0.004, 6, 16, Math.PI), M.disc, 0, 0, 0, hood); strk.position.set(HOODF - 0.06 - PIV.x, TOPC(HOODF) - 0.03 - PIV.y - TH - 0.012, 0); strk.rotation.set(Math.PI, Math.PI / 2, 0); }

  // ---------------- INTERIOR (se ve por los cristales): suelo, paneles, salpicadero, pantalla, volante y asientos
  const xsI = []; for (let i = 0; i <= 24; i++) xsI.push(mix(X1R + 0.03, COWL - 0.03, i / 24));
  for (const s of [-1, 1]) tira(xsI, x => [[s * 0.76, 0.45], [s * 0.76, halfSec(x).yb + 0.012]], M.inside);
  add(new THREE.PlaneGeometry(COWL - X1R - 0.06, 1.52).rotateX(-Math.PI / 2), M.inside, (COWL + X1R) / 2, 0.45, 0);
  add(new THREE.PlaneGeometry(1.52, halfSec(X1R).yb - 0.45).rotateY(Math.PI / 2), M.inside, X1R + 0.03, (halfSec(X1R).yb + 0.45) / 2, 0);
  add(new THREE.PlaneGeometry(0.40, 1.52).rotateX(-Math.PI / 2), M.inside, X1R + 0.23, halfSec(X1R).yb - 0.005, 0);
  box(0.42, 0.18, 1.40, M.inside, 0.66, 0.91, 0, 0.06);
  const scr = box(0.02, 0.15, 0.27, M.gloss, 0.52, 1.06, 0, 0.006); scr.rotation.z = 0.25;
  const vol = add(new THREE.TorusGeometry(0.17, 0.018, 10, 40), M.rubber, 0.33, 0.98, -0.37); vol.rotation.set(0, Math.PI / 2, 0.35); entre(V(0.33, 0.98, -0.37), V(0.52, 0.92, -0.37), 0.025, M.rubber);
  for (const s of [-1, 1]) {
    box(0.5, 0.12, 0.5, M.seat, -0.32, 0.6, s * 0.37, 0.05);
    const bk = box(0.12, 0.6, 0.48, M.seat, -0.6, 0.93, s * 0.37, 0.05); bk.rotation.z = 0.22;
    const hr = box(0.09, 0.17, 0.26, M.seat, -0.7, 1.31, s * 0.37, 0.04); hr.rotation.z = 0.22;
  }
  box(0.45, 0.12, 1.36, M.seat, -1.22, 0.6, 0, 0.05); const rb = box(0.12, 0.55, 1.36, M.seat, -1.5, 0.9, 0, 0.05); rb.rotation.z = 0.25;
  for (const z of [-0.42, 0, 0.42]) { const h = box(0.08, 0.14, 0.24, M.seat, -1.6, 1.24, z, 0.04); h.rotation.z = 0.25; }

  // ---------------- trozos de plástico, de cristal del faro y de pintura en el suelo, delante de la esquina del golpe
  if (DMG && opts.shards !== false) {
    const lensS = new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.5, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide });
    const mats = [M.under, M.black, M.under, lensS, lensS, M.paint, M.trim];
    for (let i = 0; i < 38; i++) {
      const r0 = 0.007 + Math.pow(rnd(i * 3.1), 2) * 0.05, nv = 4 + Math.floor(rnd(i * 5.7) * 4), sh = new THREE.Shape();
      for (let k = 0; k < nv; k++) { const a = k / nv * Math.PI * 2 + rnd(i * 13 + k) * 0.7, rr = r0 * (0.45 + rnd(i * 17 + k)); k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7); }
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.002 + rnd(i * 2.3) * 0.003, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      let x, z, t = 0; do { const a = rnd(i * 7.3 + t) * Math.PI * 1.3 - Math.PI * 0.55, d = 0.1 + Math.pow(rnd(i * 9.1 + t), 0.8) * 0.75; x = PX + Math.cos(a) * d * 0.9 - 0.05; z = PZ + Math.sin(a) * d; t++; } while (Math.hypot(x - PX, z - PZ) < 0.1 && t < 20);
      const m = add(g, mats[i % mats.length], x, 0.0012, z); m.rotation.set((rnd(i * 4.1) - 0.5) * 0.12, rnd(i * 6.6) * 6.28, (rnd(i * 8.8) - 0.5) * 0.12);
    }
  }

  // ---------------- sombra de contacto bajo el coche y bajo cada rueda (oclusión; no proyecta sombra)
  const aoT = lienzo(256, 128, (x, w, h) => { x.filter = 'blur(13px)'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(30, 26, w - 60, h - 52, 26); x.fill(); }, false);
  const aoW = lienzo(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
  const aos = [add(new THREE.PlaneGeometry(5.0, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, opacity: 0.8 }), (XF + XR) / 2, 0.004, 0)];
  for (const ax of [AXF, AXR]) for (const s of [-1, 1]) aos.push(add(new THREE.PlaneGeometry(0.42, 0.34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: aoW, transparent: true, depthWrite: false, opacity: 0.9 }), ax, 0.005, s * 0.77));

  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  aos.forEach(m => { m.castShadow = false; m.receiveShadow = false; m.renderOrder = -1; });
  // intermitentes de emergencia: ámbar con emisión moderada (sin bloom)
  const setHazards = on => { M.amber.emissiveIntensity = on ? 2.4 : 0; M.amber.color.setHex(on ? 0xffb347 : 0x6e430f); };
  setHazards(!!opts.hazards);
  return { G, cablesLocal, hoodLocal, dentLocal: V(PX - PRAD, 0.55, PZ), postLocal: V(PX, 0, PZ), setHazards, hood, materials: M };
}
