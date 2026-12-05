// «La turbina»: EL HORNO — cómo se fabrica el álabe como UN SOLO CRISTAL. Plano 'cristal' (≈ 8,5 s):
// «Y cada pala es un solo cristal de metal: crece en un horno al vacío, por un tubo en espiral que deja pasar uno solo.»
// Tres escenas dentro del plano (se ve una cada vez; las tres luces son las mismas y se recolocan):
//   A (hasta «crece»): el álabe de alabe.js en el estudio. En «cristal» sale su estructura: el mosaico de granos de un metal normal, como una
//      pieza atacada con ácido (cada grano refleja la luz con otra inclinación, con sus fronteras finas); en «metal» el mosaico se funde, de
//      abajo arriba, en un solo grano. «• UN SOLO CRISTAL».
//   B («crece» → «tubo»): el horno de vacío tipo Bridgman cortado por la mitad, en una nave oscura: cámara de acero con camisa de agua, bridas
//      atornilladas, mirillas, el tubo de vacío y su bomba; dentro, la zona caliente al rojo (resistencias de grafito, aislante de fieltro, la
//      pantalla de abajo), el crisol con su bobina arriba y el racimo de 6 moldes de cerámica sobre la placa de cobre refrigerada, bajando
//      despacio a la zona fría. «• HORNO AL VACÍO».
//   C («tubo» → final): primer plano del pie de un molde con la cerámica cortada: el arranque sobre la placa de cobre con muchos granos
//      columnares, el tubo en espiral (selector «en cola de cerdo») donde se van quedando atrás y, en «pasar… uno solo», un único grano sale
//      por arriba y llena el álabe. El frente de solidificación (líquido brillante encima, sólido debajo) sube.
// Medidas reales: álabe 0,1 m (alabe.js); arranque Ø 18 × 15 mm; espiral de Ø 12 mm, paso 11 mm, 1,5 vueltas, con un paso de Ø 6 mm; molde
// de cerámica de 6 mm de pared; horno de ≈ 2 m de alto. Eje vertical = y. Metros.
// El molde (escena C) se hace de verdad alrededor de la colada: un campo de distancias en una rejilla de 0,5 mm (vóxeles + transformada de
// distancia euclídea) y su superficie a 6 mm («surface nets»); la cara del corte, con las capas de la cáscara, sale de las secciones exactas
// de la colada y del molde por el plano z = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { torno, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI, TAU = 2 * Math.PI;
const POS = { A: V(-40, 0, 0), B: V(0, 0, 0), C: V(40, 0, 0) };   // las tres escenas, lejos unas de otras
const MARCAS = { cristal: 1.5, metal: 2.1, crece: 2.8, horno: 3.6, vacio: 4.2, tubo: 5.2, espiral: 5.7, pasar: 6.9, uno: 7.4 };

// ------------------------------------------------------------------ medidas
const SEL = { Rs: 0.009, Hs: 0.015, Rh: 0.006, rt: 0.003, paso: 0.011, vueltas: 1.5, T: 0.006 };   // arranque, espiral, paso, cáscara
const RAC = { r: 0.085, n: 6 };                                                                      // racimo: 6 moldes a 85 mm del bebedero
const HO = { ri: 0.34, ti: 0.010, ag: 0.020, te: 0.006, yA: 0.40, yM: 0.98, yT: 1.70, rB: 0.45, tB: 0.030 };   // horno (cámara)
const RE = HO.ri + HO.ti + HO.ag + HO.te;                                                             // radio exterior de la cámara
const ZC = { r0: 0.175, r1: 0.30, y0: 1.02, y1: 1.58, yB: 1.0 };                                     // zona caliente; yB: la pantalla

// ------------------------------------------------------------------ geometría
// normales con pliegue (soldando vértices a 0,5 µm; toCreasedNormals suelda a 1 cm)
function pliegue(g, ang = 0.6) {
  const r = g.index ? g.toNonIndexed() : g, P = r.attributes.position, nt = P.count / 3, cd = Math.cos(ang);
  const fN = new Float32Array(nt * 3), Mp = new Map(), K = new Array(P.count);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < nt; t++) {
    a.fromBufferAttribute(P, 3 * t); b.fromBufferAttribute(P, 3 * t + 1); c.fromBufferAttribute(P, 3 * t + 2);
    c.sub(b); a.sub(b); c.cross(a); const l = c.length(); if (l > 0) c.multiplyScalar(1 / l);
    fN[3 * t] = c.x; fN[3 * t + 1] = c.y; fN[3 * t + 2] = c.z;
    for (let k = 0; k < 3; k++) {
      const i = 3 * t + k, h = Math.round(P.getX(i) * 2e6) + ',' + Math.round(P.getY(i) * 2e6) + ',' + Math.round(P.getZ(i) * 2e6);
      K[i] = h; let L = Mp.get(h); if (!L) Mp.set(h, L = []); L.push(t);
    }
  }
  const N = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const t = (i / 3) | 0, fx = fN[3 * t], fy = fN[3 * t + 1], fz = fN[3 * t + 2]; let sx = 0, sy = 0, sz = 0;
    for (const u of Mp.get(K[i])) { const ux = fN[3 * u], uy = fN[3 * u + 1], uz = fN[3 * u + 2]; if (fx * ux + fy * uy + fz * uz > cd) { sx += ux; sy += uy; sz += uz; } }
    const l = Math.hypot(sx, sy, sz) || 1; N[3 * i] = sx / l; N[3 * i + 1] = sy / l; N[3 * i + 2] = sz / l;
  }
  r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return r;
}
const areaPerfil = p => { let A = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; A += x1 * y2 - x2 * y1; } return A / 2; };
// sólido de revolución alrededor de y desde un perfil CERRADO [[r, y], …]; a0–a1 = π → la mitad de atrás (z ≤ 0). Sin uv1.
function rev(perfil, n = 48, a0 = 0, a1 = PI, ru = 1, ang = 0.6) {
  const p = perfil.slice(); if (areaPerfil(p) < 0) p.reverse();
  const g = torno([...p, p[0]], n, a1 - a0 > 6.28 ? { ru } : { a0, a1, ru }); g.rotateX(-PI / 2);
  return pliegue(g, ang);
}
// las dos caras del corte (plano z = 0) de un perfil revolucionado a medias: en x = +r y en x = −r, mirando a +z
function tapas(perfil) {
  const p = perfil.map(([r, y]) => new THREE.Vector2(r, y)); if (THREE.ShapeUtils.isClockWise(p)) p.reverse();
  const tri = THREE.ShapeUtils.triangulateShape(p, []), pos = [], nor = [], uv = [];
  for (const sg of [1, -1]) for (const [a, b, c] of tri) for (const i of sg > 0 ? [a, b, c] : [a, c, b]) { pos.push(sg * p[i].x, p[i].y, 0); nor.push(0, 0, 1); uv.push(sg * p[i].x, p[i].y); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
const soloPNU = g => { const r = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(r.attributes)) if (!['position', 'normal', 'uv'].includes(k)) r.deleteAttribute(k); if (!r.attributes.uv) r.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(r.attributes.position.count * 2), 2)); r.clearGroups(); return r; };
// almacén de geometrías por material: al final, una malla por material
function almacen() {
  const L = new Map();
  return {
    add(mat, g, m4) { if (m4) g.applyMatrix4(m4); if (!L.has(mat)) L.set(mat, []); L.get(mat).push(soloPNU(g)); },
    mallas(padre, o = {}) { const out = []; for (const [mat, gs] of L) { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = o.sombra ?? true; m.receiveShadow = true; padre.add(m); out.push(m); } return out; },
  };
}
const hex = (r, h) => new THREE.CylinderGeometry(r, r, h, 6, 1, false);
function quatDe(dir) { return new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); }
const m4 = (p, q = new THREE.Quaternion(), s = V(1, 1, 1)) => new THREE.Matrix4().compose(p, q, s);

// ------------------------------------------------------------------ campos de distancia (para el molde de cerámica)
const INF = 1e20;
function edt1(f, n, d, v, z) {    // transformada de distancia (al cuadrado) en 1D, Felzenszwalb–Huttenlocher
  let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
function edt(mask, dims) {        // distancia² (en celdas) de cada celda a la celda «1» más cercana; dims = [nx, ny] o [nx, ny, nz]
  const [nx, ny, nz = 1] = dims, N = nx * ny * nz, D = new Float32Array(N);
  for (let i = 0; i < N; i++) D[i] = mask[i] ? 0 : INF;
  const m = Math.max(nx, ny, nz), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  const pasada = (n, st, bases) => { for (const o of bases) { for (let i = 0; i < n; i++) f[i] = D[o + st * i]; edt1(f, n, d, v, z); for (let i = 0; i < n; i++) D[o + st * i] = d[i]; } };
  const B = (a, b, fn) => { const o = []; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) o.push(fn(i, j)); return o; };
  pasada(nx, 1, B(ny, nz, (j, k) => nx * (j + ny * k)));
  pasada(ny, nx, B(nx, nz, (i, k) => i + nx * ny * k));
  if (nz > 1) pasada(nz, nx * ny, B(nx, ny, (i, j) => i + nx * j));
  return D;
}
// relleno desde el borde (6 o 4 vecinos) por las celdas libres → 1 = fuera
function fuera(occ, dims) {
  const [nx, ny, nz = 1] = dims, N = nx * ny * nz, out = new Uint8Array(N), Q = new Int32Array(N), sxy = nx * ny; let h = 0, t = 0;
  const pon = i => { if (!occ[i] && !out[i]) { out[i] = 1; Q[t++] = i; } };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1 || (nz > 1 && (k === 0 || k === nz - 1))) pon(i + nx * (j + ny * k));
  while (h < t) {
    const i = Q[h++], x = i % nx, y = ((i / nx) | 0) % ny, z = (i / sxy) | 0;
    if (x > 0) pon(i - 1); if (x < nx - 1) pon(i + 1); if (y > 0) pon(i - nx); if (y < ny - 1) pon(i + nx);
    if (nz > 1) { if (z > 0) pon(i - sxy); if (z < nz - 1) pon(i + sxy); }
  }
  return out;
}
// marca las celdas 3D que tocan los triángulos (muestreando cada triángulo)
function marcar3(geos, R) {
  const { x0, y0, z0, h, nx, ny, nz } = R, occ = new Uint8Array(nx * ny * nz), a = V(), b = V(), c = V();
  const mk = (x, y, z) => { const fx = (x - x0) / h, fy = (y - y0) / h, fz = (z - z0) / h, i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz);
    for (let dk = 0; dk < 2; dk++) for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) { const ii = i + di, jj = j + dj, kk = k + dk; if (ii >= 0 && jj >= 0 && kk >= 0 && ii < nx && jj < ny && kk < nz) occ[ii + nx * (jj + ny * kk)] = 1; } };
  for (const g of geos) {
    const P = g.attributes.position, I = g.index ? g.index.array : null, nt = I ? I.length / 3 : P.count / 3;
    for (let t = 0; t < nt; t++) {
      a.fromBufferAttribute(P, I ? I[3 * t] : 3 * t); b.fromBufferAttribute(P, I ? I[3 * t + 1] : 3 * t + 1); c.fromBufferAttribute(P, I ? I[3 * t + 2] : 3 * t + 2);
      const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (h * 0.45)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; mk(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v); }
    }
  }
  return occ;
}
// «surface nets»: superficie F = iso de un campo en los nodos (i, j, k) → (x0 + i·h, …); normales del gradiente; quads hacia F creciente
function superficie(F, R, iso) {
  const { x0, y0, z0, h, nx, ny, nz } = R, at = (i, j, k) => F[i + nx * (j + ny * k)] - iso, idx = new Int32Array(nx * ny * nz).fill(-1);
  const P = [], NN = [], I = [], cv = new Float64Array(8);
  const AR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { const v = at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1)); cv[c] = v; if (v < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [p, q] of AR) { const va = cv[p], vb = cv[q]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb);
      sx += (p & 1) + t * ((q & 1) - (p & 1)); sy += ((p >> 1) & 1) + t * (((q >> 1) & 1) - ((p >> 1) & 1)); sz += ((p >> 2) & 1) + t * (((q >> 2) & 1) - ((p >> 2) & 1)); n++; }
    idx[i + nx * (j + ny * k)] = P.length / 3;
    P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
    const gx = cv[1] - cv[0] + cv[3] - cv[2] + cv[5] - cv[4] + cv[7] - cv[6], gy = cv[2] - cv[0] + cv[3] - cv[1] + cv[6] - cv[4] + cv[7] - cv[5], gz = cv[4] - cv[0] + cv[5] - cv[1] + cv[6] - cv[2] + cv[7] - cv[3];
    const l = Math.hypot(gx, gy, gz) || 1; NN.push(gx / l, gy / l, gz / l);
  }
  const C = (i, j, k) => idx[i + nx * (j + ny * k)];
  const quad = (a, b, c, d, dentroAntes) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (dentroAntes) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const s0 = at(i, j, k) < 0;
    if (i < nx - 1 && j > 0 && k > 0 && s0 !== (at(i + 1, j, k) < 0)) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), s0);
    if (j < ny - 1 && i > 0 && k > 0 && s0 !== (at(i, j + 1, k) < 0)) quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), s0);
    if (k < nz - 1 && i > 0 && j > 0 && s0 !== (at(i, j, k + 1) < 0)) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), s0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setIndex(I);
  return g;
}
// ruido de valor 3D (para los bultos de la cáscara)
function ruido3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, s = t => t * t * (3 - 2 * t);
  const hsh = (a, b, c) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return q - Math.floor(q); };
  const v = (a, b, c) => hsh(ix + a, iy + b, iz + c), ux = s(fx), uy = s(fy), uz = s(fz);
  return lerp(lerp(lerp(v(0, 0, 0), v(1, 0, 0), ux), lerp(v(0, 1, 0), v(1, 1, 0), ux), uy), lerp(lerp(v(0, 0, 1), v(1, 0, 1), ux), lerp(v(0, 1, 1), v(1, 1, 1), ux), uy), uz);
}
// la cáscara de cerámica alrededor de la colada: rejilla de paso h, superficie a T de la colada, con bultos de estuco (amplitud a)
function cascara(geos, h, T, a = 0.00022) {
  const bb = new THREE.Box3(); for (const g of geos) { g.computeBoundingBox(); bb.union(g.boundingBox); }
  const m = T + 3 * h, x0 = bb.min.x - m, y0 = bb.min.y - m, z0 = bb.min.z - m;
  const R = { x0, y0, z0, h, nx: Math.ceil((bb.max.x + m - x0) / h) + 1, ny: Math.ceil((bb.max.y + m - y0) / h) + 1, nz: Math.ceil((bb.max.z + m - z0) / h) + 1 };
  const occ = marcar3(geos, R), out = fuera(occ, [R.nx, R.ny, R.nz]), dentro = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) dentro[i] = out[i] ? 0 : 1;
  const D = edt(dentro, [R.nx, R.ny, R.nz]), F = new Float32Array(D.length);
  for (let i = 0; i < D.length; i++) F[i] = Math.sqrt(D[i]) * h - 0.6 * h;   // (las celdas marcadas engordan la colada ≈ media celda)
  const g = superficie(F, R, T), P = g.attributes.position, N = g.attributes.normal;
  if (a > 0) for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = a * ((ruido3(x / 0.0026, y / 0.0026, z / 0.0026) - 0.5) * 1.6 + (ruido3(x / 0.0009 + 5, y / 0.0009, z / 0.0009) - 0.5) * 0.7);
    P.setXYZ(i, x + N.getX(i) * d, y + N.getY(i) * d, z + N.getZ(i) * d);
  }
  g.computeVertexNormals();
  return g;
}
// SECCIÓN por el plano z = 0 de unas mallas (unión de sólidos) → distancia con signo (m; < 0 dentro) en una rejilla 2D de paso h
function seccion(geos, R2) {
  const { x0, y0, h, nx, ny } = R2, occ = new Uint8Array(nx * ny), a = V(), b = V(), c = V();
  const mk = (x, y) => { const i = Math.floor((x - x0) / h - 0.5), j = Math.floor((y - y0) / h - 0.5); for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) occ[ii + nx * jj] = 1; } };
  const seg = (p, q) => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (h * 0.4))); for (let i = 0; i <= n; i++) mk(lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n)); };
  for (const g of geos) {
    const P = g.attributes.position, I = g.index ? g.index.array : null, nt = I ? I.length / 3 : P.count / 3;
    for (let t = 0; t < nt; t++) {
      a.fromBufferAttribute(P, I ? I[3 * t] : 3 * t); b.fromBufferAttribute(P, I ? I[3 * t + 1] : 3 * t + 1); c.fromBufferAttribute(P, I ? I[3 * t + 2] : 3 * t + 2);
      const v = [a, b, c], cr = [];
      for (let e = 0; e < 3; e++) { const p = v[e], q = v[(e + 1) % 3]; if ((p.z < 0) !== (q.z < 0)) { const t2 = p.z / (p.z - q.z); cr.push([p.x + (q.x - p.x) * t2, p.y + (q.y - p.y) * t2]); } }
      if (cr.length === 2) seg(cr[0], cr[1]);
    }
  }
  const out = fuera(occ, [nx, ny]), dentro = new Uint8Array(nx * ny); for (let i = 0; i < out.length; i++) dentro[i] = out[i] ? 0 : 1;
  const Din = edt(dentro, [nx, ny]), Dout = edt(out, [nx, ny]), sd = new Float32Array(nx * ny);
  for (let i = 0; i < sd.length; i++) sd[i] = (Math.sqrt(Din[i]) - Math.sqrt(Dout[i])) * h + (dentro[i] ? 0.5 * h : -0.5 * h);
  return sd;
}

// ------------------------------------------------------------------ el álabe (de alabe.js; uno provisional si aún no está)
let ALB = null;
async function cargarAlabe() { try { const Mo = await import('./alabe.js'); if (Mo && typeof Mo.alabeGeo === 'function') ALB = Mo; } catch (e) { ALB = null; } }
function alabeProvisional() {
  const med = [[0.003, 0], [0.005, 0.002], [0.0036, 0.0045], [0.0066, 0.0078], [0.0052, 0.0100], [0.0082, 0.0135], [0.0068, 0.0155], [0.0068, 0.0233], [0.016, 0.0420]];
  const sh = new THREE.Shape([...med, ...med.slice().reverse().map(([z, y]) => [-z, y])].map(([z, y]) => new THREE.Vector2(z, y)));
  const raiz = new THREE.ExtrudeGeometry(sh, { depth: 0.038, bevelEnabled: false, curveSegments: 2 }); raiz.rotateY(PI / 2); raiz.translate(-0.019, 0, 0);
  const plat = new THREE.BoxGeometry(0.040, 0.0028, 0.032); plat.translate(0, 0.0436, 0);
  const NS = 12, NP = 30, sec = [];
  for (let k = 0; k < NS; k++) {
    const t = k / (NS - 1), y = lerp(0.0440, 0.100, t), c = 0.039 * (1 - 0.08 * t), th = lerp(0.10, -0.08, t), up = [], lo = [];
    for (let i = 0; i <= NP; i++) {
      const u = 0.5 - 0.5 * Math.cos(PI * i / NP), xc = (u - 0.5) * c, zc = 0.18 * c * 4 * u * (1 - u), dz = 0.18 * 4 * (1 - 2 * u), nl = Math.hypot(1, dz);
      const e = Math.max(0.0006, 1.3 * c * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4));
      up.push([xc - dz / nl * e, zc + e / nl]); lo.push([xc + dz / nl * e, zc - e / nl]);
    }
    sec.push({ y, pts: [...up, ...lo.slice(1).reverse()].map(([x, z]) => [x * Math.cos(th) - z * Math.sin(th), x * Math.sin(th) + z * Math.cos(th)]) });
  }
  const m = sec[0].pts.length, P = [], I = [];
  for (const s of sec) for (const [x, z] of s.pts) P.push(x, s.y, z);
  for (let k = 0; k < NS - 1; k++) for (let i = 0; i < m; i++) { const a = k * m + i, b = k * m + (i + 1) % m, c = a + m, d = b + m; I.push(a, c, b, b, c, d); }
  const tri = THREE.ShapeUtils.triangulateShape(sec[0].pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
  for (const [a, b, c] of tri) { I.push(a, b, c); I.push((NS - 1) * m + a, (NS - 1) * m + c, (NS - 1) * m + b); }
  const pf = new THREE.BufferGeometry(); pf.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pf.setIndex(I);
  const gs = [raiz, plat, pf].map(g => { const r = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(r.attributes)) if (k !== 'position') r.deleteAttribute(k); return r; });
  const g = mergeGeometries(gs); g.computeVertexNormals(); return g;
}
function geoAlabe(det = 'alto') {
  let g = null;
  if (ALB) { try { g = ALB.alabeGeo(det); } catch (e) { console.error('ERROR alabeGeo: ' + (e.stack || e)); g = null; } }
  if (!g) g = alabeProvisional();
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ texturas procedurales
let TX = null;
function texturas() {
  if (TX) return TX; TX = {};
  // acero cepillado (rayas a lo largo de u) y su rugosidad
  { const w = 1024, h = 128, n = ruido(64, 64, 6, 3, 5), a = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { const r1 = rnd(y * 1.37 + 0.5), r2 = rnd(Math.floor(y / 4) * 2.11 + 7); for (let x = 0; x < w; x++) a[y * w + x] = 0.45 * r1 + 0.3 * r2 + 0.25 * n[((y >> 1) & 63) * 64 + ((x >> 4) & 63)]; }
    TX.cepN = normalMap(blur(a, w, h, 1), w, h, 0.9); TX.cepR = texDe(a, w, h, v => 0.24 + 0.16 * v); }
  // torneado: anillos finos a lo largo de v (en una pieza de revolución, círculos concéntricos), nada a lo largo de u
  { const w = 8, h = 512, a = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { const v = 0.4 * rnd(y * 0.73 + 3) + 0.3 * rnd(Math.floor(y / 3) * 1.91 + 5) + 0.3 * rnd(Math.floor(y / 11) * 2.37 + 9); for (let x = 0; x < w; x++) a[y * w + x] = v; }
    TX.torN = normalMap(a, w, h, 0.5); TX.torR = texDe(a, w, h, v => 0.20 + 0.12 * v); }
  // fieltro de grafito (fibras) y su color
  { const w = 512, a = ruido(w, w, 5, 4, 11), b = ruido(w, w, 1.4, 2, 12), f = new Float32Array(w * w);
    for (let i = 0; i < w * w; i++) f[i] = 0.6 * a[i] + 0.4 * b[i];
    TX.fieN = normalMap(f, w, w, 3.2); TX.fieC = texDe(f, w, w, v => 0.70 + 0.45 * v, true); }
  // estuco de la cáscara: granos de arena de distintos tamaños (relieve y color)
  { const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s; const g = cv.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { const x = rnd(i * 1.13) * s, y = rnd(i * 2.37 + 4) * s, r = 0.9 + 2.4 * rnd(i * 3.71 + 1) ** 2, v = 70 + 170 * rnd(i * 5.13 + 2);
      for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { if (x + dx < -r || x + dx > s + r || y + dy < -r || y + dy > s + r) continue;
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(${v | 0},${v | 0},${v | 0},1)`); gr.addColorStop(0.7, `rgba(${v | 0},${v | 0},${v | 0},0.8)`); gr.addColorStop(1, 'rgba(128,128,128,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill(); } }
    TX.estuco = new THREE.CanvasTexture(cv); TX.estuco.wrapS = TX.estuco.wrapT = THREE.RepeatWrapping; }
  // suelo: se apaga hacia fuera (la nave oscura)
  return TX;
}

// ------------------------------------------------------------------ uniformes compartidos y trozos de shader
let U = null;
function uniformes() {
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
  U = {
    uGrabado: { value: 0 }, uFrenteA: { value: -1 }, uCelda: { value: 0.0042 }, uGidW: { value: 7 }, uLinea: { value: 0.00005 },
    uFrente: { value: 0 }, uLiq: { value: 1.45 }, uT: { value: 0 },
    uSa: { value: v4(NSEM) }, uSb: { value: v4(NSEM) }, uSec: { value: v4(NSEC) }, uGiro: { value: 0.25 }, uRt: { value: SEL.rt },
    uYb: { value: ZC.yB }, uCalorC: { value: 0.0 }, tEstuco: { value: null }, tSec: { value: null }, uSecRect: { value: new THREE.Vector4() },
  };
  return U;
}
const NSEM = 128, NSEC = 10;
const GLSL_COMUN = `
uniform mat3 normalMatrix;
vec3 hash33(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453123); }
// aspecto de un grano atacado: tono (v), rugosidad (r) e inclinación de sus facetas (t, en ejes del objeto)
void granoV(float gid, out float v, out float r, out vec3 t) {
  vec3 h = hash33(vec3(gid * 0.731, gid * 1.937 + 3.1, 5.3));
  v = fract(gid * 0.6180339 + 0.31); r = h.y;
  t = hash33(vec3(gid * 2.113 + 1.7, 9.1, gid * 0.519)) - 0.5;
  if (abs(gid - uGidW) < 0.5) { v = 0.80; r = 0.40; t = vec3(0.10, 0.03, -0.08); }
}
`;
// granos columnares del arranque: Voronoi en xz con semillas que se inclinan y mueren con la altura (cada una, con su desventaja creciente)
const GLSL_ARRANQUE = `
uniform vec4 uSa[${NSEM}]; uniform vec4 uSb[${NSEM}];
void arranque(vec3 p, out float gid, out float borde) {
  float d1 = 1.0, d2 = 1.0, g1 = 0.0;
  for (int i = 0; i < ${NSEM}; i++) {
    vec4 a = uSa[i], b = uSb[i];
    float d = length(p.xz - (a.xy + a.zw * p.y)) + 0.03 * smoothstep(b.x - b.y, b.x, p.y);
    if (d < d1) { d2 = d1; d1 = d; g1 = b.z; } else if (d < d2) { d2 = d; }
  }
  gid = g1; borde = 0.5 * (d2 - d1);
}`;
// granos en el tubo: sectores alrededor del paso que se estrechan hasta desaparecer (el ganador se queda con todo)
const GLSL_TUBO = `
uniform vec4 uSec[${NSEC}]; uniform float uGiro; uniform float uRt;
void tuboG(vec2 uv, out float gid, out float borde) {
  float s = uv.x, w[${NSEC}], suma = 0.0; int kw = 0;
  for (int k = 0; k < ${NSEC}; k++) { vec4 q = uSec[k]; float wk = q.z > 1.5 ? q.y : q.y * (1.0 - smoothstep(q.z - 0.11, q.z, s)); if (q.z > 1.5) kw = k; w[k] = wk; suma += wk; }
  w[kw] += 1.0 - suma;
  float u = fract(uv.y - uSec[0].x - uGiro * s), acc = 0.0; gid = uSec[kw].w; borde = 1.0;
  for (int k = 0; k < ${NSEC}; k++) { float a0 = acc, a1 = acc + w[k]; if (w[k] > 0.0005 && u >= a0 && u < a1) { gid = uSec[k].w; borde = min(u - a0, a1 - u); } acc = a1; }
  borde *= 6.2832 * uRt;
}`;
function inyectaVert(sh, extra = '') {
  sh.vertexShader = 'varying vec3 vPo;\nvarying vec3 vWp;\nvarying vec2 vTu;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vPo = transformed; vTu = uv;
  { vec4 w4 = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    w4 = instanceMatrix * w4;
  #endif
    vWp = (modelMatrix * w4).xyz; }
  ${extra}`);
}
const VARY_F = 'varying vec3 vPo;\nvarying vec3 vWp;\nvarying vec2 vTu;\n';

// ------------------------------------------------------------------ materiales
let M = null;
function materiales(S) {
  const T = texturas(), k2 = v => new THREE.Vector2(v, v), std = o => new THREE.MeshStandardMaterial(o);
  const rep = (t, a, b = a) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };
  M = {};
  // ---- escena A: el álabe con sus granos (el metal de alabe.js, con los agujeros pintados) + mosaico
  let base = null;
  try { if (ALB && ALB.materialesAlabe) base = ALB.materialesAlabe().metal.clone(); } catch (e) { base = null; }
  if (!base) base = std({ color: 0xb9b5ae, metalness: 1, roughness: 0.36 });
  base.emissiveIntensity = 0;
  M.alabeA = base;
  M.alabeA.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uGrabado: U.uGrabado, uFrenteA: U.uFrenteA, uCelda: U.uCelda, uGidW: U.uGidW, uLinea: U.uLinea });
    inyectaVert(sh);
    sh.fragmentShader = VARY_F + 'uniform float uGrabado, uFrenteA, uCelda, uGidW, uLinea;\n' + GLSL_COMUN + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    if (uGrabado > 0.001) {
      vec3 p = vPo / uCelda; p += 0.20 * sin(p.yzx * 1.31 + 1.7) + 0.10 * sin(p.zxy * 2.73 + 4.1);
      vec3 ip = floor(p), fp = fract(p);
      float d1 = 9.0, d2 = 9.0; vec3 c1 = vec3(0.0), c2 = vec3(0.0), s1 = vec3(0.0);
      for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec3 g = vec3(float(i), float(j), float(k)), o = 0.12 + 0.76 * hash33(ip + g), r = g + o - fp; float d = dot(r, r);
        if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = ip + g; s1 = ip + g + o; } else if (d < d2) { d2 = d; c2 = ip + g; }
      }
      float borde = (sqrt(d2) - sqrt(d1)) * 0.5 * uCelda;
      // barrido del monocristal, grano a grano (de abajo arriba): Mo = 1 mosaico, 0 ya es el grano único
      float y1 = s1.y * uCelda, y2 = (c2.y + 0.5) * uCelda;
      float Mo = smoothstep(uFrenteA - 0.003, uFrenteA + 0.003, y1), Mo2 = smoothstep(uFrenteA - 0.003, uFrenteA + 0.003, y2);
      float v1, r1, vW, rW; vec3 t1, tW;
      granoV(dot(c1, vec3(1.0, 57.0, 113.0)), v1, r1, t1); granoV(uGidW, vW, rW, tW);
      float vv = mix(vW, v1, Mo), rr = mix(rW, r1, Mo); vec3 tt = mix(tW, t1, Mo);
      float lin = (1.0 - smoothstep(uLinea, uLinea + 1.3 * fwidth(borde), borde)) * max(Mo, Mo2);
      diffuseColor.rgb *= mix(1.0, mix(0.55, 1.08, vv), uGrabado) * (1.0 - 0.32 * lin * uGrabado);
      roughnessFactor = mix(roughnessFactor, mix(mix(0.36, 0.58, rr), 0.72, lin), uGrabado);
      normal = normalize(normal + uGrabado * 0.50 * (normalMatrix * tt));
    }`);
  };
  M.alabeA.customProgramCacheKey = () => 'horno_alabeA';

  // ---- escena C: la colada (arranque, tubo, álabe) — sólido con granos debajo del frente, líquido brillante encima
  const colada = zona => {
    const m = std({ color: 0xb4aea5, metalness: 1, roughness: 0.36 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uFrente: U.uFrente, uLiq: U.uLiq, uT: U.uT, uSa: U.uSa, uSb: U.uSb, uSec: U.uSec, uGiro: U.uGiro, uRt: U.uRt, uGidW: U.uGidW, uLinea: U.uLinea });
      inyectaVert(sh);
      sh.fragmentShader = VARY_F + 'uniform float uFrente, uT, uGidW, uLinea, uLiq;\n' + GLSL_COMUN + (zona === 0 ? GLSL_ARRANQUE : zona === 1 ? GLSL_TUBO : '') + '\n' +
        sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float gid = uGidW, borde = 1.0;
        ${zona === 0 ? 'arranque(vPo, gid, borde);' : zona === 1 ? 'tuboG(vTu, gid, borde);' : ''}
        float v, r; vec3 t; granoV(gid, v, r, t);
        float dy = vPo.y - uFrente, sol = 1.0 - smoothstep(-0.00012, 0.00012, dy);
        float lin = 1.0 - smoothstep(uLinea, uLinea + 1.3 * fwidth(borde), borde);
        vec3 nS = normalize(normal + 0.55 * (normalMatrix * t));
        vec3 tinte = mix(vec3(1.0, 0.975, 0.935), vec3(0.94, 0.97, 1.0), fract(gid * 0.371 + 0.2));
        diffuseColor.rgb = mix(vec3(0.60, 0.57, 0.53), diffuseColor.rgb * tinte * mix(0.36, 1.12, v) * (1.0 - 0.30 * lin), sol);
        metalnessFactor = mix(1.0, 0.62, sol);   // la superficie atacada difunde algo de luz: así se ve el tono de cada grano
        roughnessFactor = mix(0.14, mix(mix(0.46, 0.68, r), 0.78, lin), sol);
        normal = normalize(mix(normal, nS, sol));
        float NdV = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float olas = 0.90 + 0.10 * sin(vPo.x * 1300.0 + uT * 2.3) * sin(vPo.y * 900.0 - uT * 1.7 + vPo.z * 700.0);
        // líquido: naranja justo encima del frente, más amarillo (más caliente) hacia arriba; sólido recién hecho: rojo apagado que se enfría
        vec3 cL = mix(vec3(1.0, 0.30, 0.055), vec3(1.0, 0.50, 0.15), smoothstep(0.0, 0.03, dy)) * olas * (0.70 + 0.30 * NdV);
        vec3 cS = vec3(1.0, 0.24, 0.035) * 0.55 * exp(min(dy, 0.0) / 0.0026);
        totalEmissiveRadiance += uLiq * mix(cS, cL, 1.0 - sol);
      }`);
    };
    m.customProgramCacheKey = () => 'horno_colada' + zona;
    return m;
  };
  M.colada = [colada(0), colada(1), colada(2)];

  // ---- cerámica de la cáscara (por fuera): estuco en triplanar (relieve por derivadas); al rojo por encima del frente / de la pantalla
  const ceramica = (clave, calor, opc = {}) => {
    const m = std({ color: 0xd9d1c1, roughness: 0.88, metalness: 0, ...opc });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tEstuco: U.tEstuco, uFrente: U.uFrente, uYb: U.uYb, uCalorC: U.uCalorC });
      inyectaVert(sh);
      sh.fragmentShader = VARY_F + 'uniform sampler2D tEstuco; uniform float uFrente, uYb, uCalorC;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 an = abs(normalize(vNormalMundo)); an = an / (an.x + an.y + an.z);
        float hE = an.x * texture2D(tEstuco, vPo.yz / 0.004).r + an.y * texture2D(tEstuco, vPo.xz / 0.004).r + an.z * texture2D(tEstuco, vPo.xy / 0.004).r;
        diffuseColor.rgb *= 0.86 + 0.28 * hE;
        vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), R1 = cross(sY, normal), R2 = cross(normal, sX);
        float fD = dot(sX, R1), h = hE * 0.00012;
        normal = normalize(abs(fD) * normal - sign(fD) * (dFdx(h) * R1 + dFdy(h) * R2));
        ${calor}
      }`).replace('#include <common>', '#include <common>\nvarying vec3 vNormalMundo;');
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNormalMundo;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvNormalMundo = objectNormal;');
    };
    m.customProgramCacheKey = () => 'horno_cer_' + clave;
    return m;
  };
  const CAL = 'vec3(1.0, 0.36, 0.09)';
  // molde del primer plano (C): cortado por z = 0 y apoyado en la placa (y ≥ 0); caliente por encima del frente
  const cortes = [new THREE.Plane(V(0, 0, -1), 0), new THREE.Plane(V(0, 1, 0), 0)];
  M.cascaraC = ceramica('C', `totalEmissiveRadiance += ${CAL} * uCalorC * smoothstep(uFrente - 0.003, uFrente + 0.012, vPo.y);`, { clippingPlanes: cortes, side: THREE.DoubleSide });
  M.vecinosC = ceramica('Cv', `totalEmissiveRadiance += ${CAL} * uCalorC * smoothstep(uFrente - 0.003, uFrente + 0.012, vPo.y);`);
  // moldes del racimo en el horno (B): al rojo por encima de la pantalla, apagándose debajo
  M.cascaraB = ceramica('B', `{ float k = smoothstep(uYb - 0.05, uYb + 0.006, vWp.y), NdV = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    diffuseColor.rgb *= 1.0 - 0.7 * k; totalEmissiveRadiance += vec3(1.0, 0.31, 0.06) * (0.5 + 0.5 * NdV) * (0.8 + 0.4 * hE) * 1.0 * k; }`);
  // la cara del corte de la cáscara (C): capas de la cáscara alrededor del hueco; fuera de la cáscara, transparente
  M.corteC = std({ color: 0xffffff, roughness: 0.92, metalness: 0, alphaToCoverage: true });
  M.corteC.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tEstuco: U.tEstuco, tSec: U.tSec, uFrente: U.uFrente, uCalorC: U.uCalorC });
    inyectaVert(sh);
    sh.fragmentShader = VARY_F + 'uniform sampler2D tEstuco, tSec; uniform float uFrente, uCalorC;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 sdv = texture2D(tSec, vTu).rg * 0.012 - 0.003;        // distancia (m) al hueco de la colada (r) y al borde de fuera del molde (g)
      float sc = sdv.x, so = sdv.y;
      float cov = smoothstep(-0.7, 0.7, sc / max(fwidth(sc), 1e-6)) * smoothstep(-0.7, 0.7, -so / max(fwidth(so), 1e-6)) * step(0.0, vPo.y);
      if (cov < 0.01) discard;
      diffuseColor.a = cov;
      float gE = texture2D(tEstuco, vPo.xy / 0.003).r, gF = texture2D(tEstuco, vPo.xy / 0.0011 + 0.37).r;
      float capa = sc + 0.00025 * (gE - 0.5);
      vec3 cara = vec3(0.93, 0.92, 0.89) * (0.94 + 0.1 * gF);                                    // capa de cara (circón fino, blanca)
      float n = floor(max(capa - 0.0007, 0.0) / 0.00105);                                           // capas de respaldo (alúmina con estuco)
      vec3 resp = mix(vec3(0.85, 0.81, 0.74), vec3(0.82, 0.785, 0.715), fract(n * 0.618)) * (0.74 + 0.42 * gE * (0.7 + 0.6 * gF));
      float junta = 1.0 - smoothstep(0.0, 0.00009, abs(fract(max(capa - 0.0007, 0.0) / 0.00105 + 0.5) - 0.5) * 0.00105);
      diffuseColor.rgb = mix(cara, resp * (1.0 - 0.05 * junta * step(0.0007, capa)), smoothstep(0.00062, 0.00078, capa));
      diffuseColor.rgb *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.00035, sc));                     // la arista del hueco, algo más oscura
      `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), R1 = cross(sY, normal), R2 = cross(normal, sX);
        float fD = dot(sX, R1), h = (0.6 * texture2D(tEstuco, vPo.xy / 0.003).r + 0.4 * texture2D(tEstuco, vPo.xy / 0.0011 + 0.37).r) * 0.00006;
        normal = normalize(abs(fD) * normal - sign(fD) * (dFdx(h) * R1 + dFdy(h) * R2)); }
      totalEmissiveRadiance += ${CAL} * uCalorC * smoothstep(uFrente - 0.003, uFrente + 0.012, vPo.y) * 0.8;`);
  };
  M.corteC.customProgramCacheKey = () => 'horno_corteC';

  // ---- horno
  const calor = (m, clave, cuerpo) => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uYb: U.uYb }); inyectaVert(sh); sh.fragmentShader = VARY_F + 'uniform float uYb;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + cuerpo); }; m.customProgramCacheKey = () => 'horno_calor_' + clave; return m; };
  M.acero = std({ color: 0xb4b7bb, metalness: 1, roughness: 1, roughnessMap: rep(T.cepR, 6, 1), normalMap: rep(T.cepN, 6, 1), normalScale: k2(0.25) });
  M.aceroIn = std({ color: 0x9a9da1, metalness: 1, roughness: 0.42 });                     // por dentro de la cámara
  M.aceroC = std({ color: 0xc8cbcf, metalness: 1, roughness: 0.30, roughnessMap: rep(T.cepR, 30, 4) });   // acero cortado
  M.pintura = std({ color: 0x313946, metalness: 0.15, roughness: 0.55 });                  // bastidor (pintura azul oscura)
  M.tornillo = std({ color: 0x55585c, metalness: 1, roughness: 0.42 });
  M.vidrio = std({ color: 0x0a0c0e, metalness: 0.0, roughness: 0.05 });
  M.goma = std({ color: 0x111112, metalness: 0, roughness: 0.62 });
  M.cobre = std({ color: 0xc8866a, metalness: 1, roughness: 1, roughnessMap: rep(T.torR, 1, 10), normalMap: rep(T.torN, 1, 10), normalScale: k2(0.25) });
  M.cobreC = std({ color: 0xd08b66, metalness: 1, roughness: 0.32 });
  // aislante de fieltro de grafito: al rojo junto a la cavidad caliente, negro hacia fuera
  const fiel = `{ float rr = length(vWp.xz), d = max(max(rr - ${ZC.r0}, ${ZC.y0} - vWp.y), vWp.y - ${ZC.y1});
    totalEmissiveRadiance += vec3(1.0, 0.27, 0.045) * 1.05 * exp(-max(d, 0.0) / 0.016); }`;
  M.fieltro = calor(std({ color: 0x2b2b2c, roughness: 0.95, metalness: 0, map: rep(T.fieC, 4, 4), normalMap: rep(T.fieN, 4, 4), normalScale: k2(0.8) }), 'fie', fiel);
  M.fieltroC = calor(std({ color: 0x323233, roughness: 0.97, metalness: 0, map: rep(T.fieC, 14, 14), normalMap: rep(T.fieN, 14, 14), normalScale: k2(1.0) }), 'fieC', fiel);
  // resistencias de grafito (al rojo vivo, algo más en el centro)
  M.grafito = calor(std({ color: 0x1a1a1a, roughness: 0.7, metalness: 0, emissive: new THREE.Color(1.0, 0.42, 0.10), emissiveIntensity: 1.9 }), 'gra',
    'totalEmissiveRadiance *= 0.78 + 0.3 * smoothstep(1.06, 1.25, vWp.y) * smoothstep(1.56, 1.36, vWp.y);');
  M.crisol = calor(std({ color: 0xd4ccbc, roughness: 0.85, metalness: 0 }), 'cri', 'totalEmissiveRadiance += vec3(1.0, 0.30, 0.06) * 0.6 * smoothstep(1.70, 1.64, vWp.y);');
  // suelo de la nave (hormigón, se apaga hacia fuera) y la base de chapa estriada
  M.suelo = S.R.pbr('hormigon', { rep: [5, 5], color: 0x4a4a4a, rough: 1 });
  M.suelo.onBeforeCompile = sh => { inyectaVert(sh); sh.fragmentShader = VARY_F + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - smoothstep(0.9, 3.4, length(vWp.xz - vec2(0.15, -0.2)));'); };
  M.suelo.customProgramCacheKey = () => 'horno_suelo';
  M.chapa = S.R.pbr('metal', { rep: [1, 1], sinColor: true, color: 0x6d7074, metal: 1, rough: 1, normal: 1.0 });
  return M;
}

// ------------------------------------------------------------------ LA COLADA (coordenadas del molde: la placa fría en y = 0)
let COL = null;
function hacerColada() {
  const { Rs, Hs, Rh, rt, paso, vueltas } = SEL, F = TAU * vueltas, f0 = PI / 2;
  const e1 = 0.0035, s1 = 0.45, e2 = 0.004, s2 = 0.5;
  const yH = f => Hs + 0.0005 + paso * f / TAU + e1 * (1 - Math.exp(-f / s1)) + e2 * (Math.exp((f - F) / s2) - Math.exp(-F / s2));
  const rH = f => Rh * (1 - sm(f, F - 1.5, F));
  const pH = f => V(rH(f) * Math.cos(f + f0), yH(f), rH(f) * Math.sin(f + f0));
  const t0 = pH(0.002).sub(pH(0)).normalize(), pts = [pH(0).addScaledVector(t0, -0.004)];
  for (let i = 0; i <= 240; i++) pts.push(pH(F * i / 240));
  const yF = yH(F); pts.push(V(0, yF + 0.001, 0), V(0, yF + 0.002, 0));
  const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), SEG = 420;
  const tubo = new THREE.TubeGeometry(curva, SEG, rt, 28, false);
  const arr = new THREE.CylinderGeometry(Rs * 0.985, Rs, Hs, 96, 4, false); arr.translate(0, Hs / 2, 0);
  // el álabe encima: el fondo de su pie a yP; el embudo (conector) de la boca del tubo al fondo del pie
  const yN = yF + 0.002, yP = yN + 0.010;
  const al = geoAlabe('alto'); al.computeBoundingBox();
  const al2 = geoAlabe('medio');
  const P0 = al.attributes.position; let ax = 0, az = 0, tx = [1, -1], tz = [1, -1];
  for (let i = 0; i < P0.count; i++) { const y = P0.getY(i); if (y < 0.0025) { ax = Math.max(ax, Math.abs(P0.getX(i))); az = Math.max(az, Math.abs(P0.getZ(i))); } if (y > al.boundingBox.max.y - 0.003) { tx = [Math.min(tx[0], P0.getX(i)), Math.max(tx[1], P0.getX(i))]; tz = [Math.min(tz[0], P0.getZ(i)), Math.max(tz[1], P0.getZ(i))]; } }
  const yTop = al.boundingBox.max.y;
  for (const g of [al, al2]) g.translate(0, yP, 0);
  const con = embudo(yN, yP + 0.0012, rt, ax * 0.92, Math.max(0.0022, az * 0.62));
  const pcx = (tx[0] + tx[1]) / 2, pcz = (tz[0] + tz[1]) / 2, ali = new THREE.CylinderGeometry(0.0055, 0.0062, 0.020, 48, 1, false); ali.translate(pcx, yP + yTop + 0.0065, pcz);
  COL = { curva, SEG, tubo, arr, al, al2, con, ali, yN, yP, yTop, yHelFin: yF, F, pH, todas: [arr, tubo, con, al, ali], vox: [arr, tubo, con, al2, ali] };
  return COL;
}
// embudo: de un círculo (r, centrado en el eje, en y0) a un rectángulo redondeado (ax × az, en y1), ensanchándose arriba
function embudo(y0, y1, r, ax, az) {
  const Mn = 72, K = 16, P = [], I = [];
  for (let k = 0; k <= K; k++) {
    const t = k / K, e = Math.pow(t, 1.7), y = lerp(y0, y1, t);
    for (let j = 0; j < Mn; j++) {
      const a = TAU * j / Mn, c = Math.cos(a), s = Math.sin(a), sx = Math.sign(c) * Math.pow(Math.abs(c), 1 / 3), sz = Math.sign(s) * Math.pow(Math.abs(s), 1 / 3);
      P.push(lerp(r * c, ax * sx, e), y, lerp(r * s, az * sz, e));
    }
  }
  for (let k = 0; k < K; k++) for (let j = 0; j < Mn; j++) { const a = k * Mn + j, b = k * Mn + (j + 1) % Mn, c = a + Mn, d = b + Mn; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal; if (n.getX(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
  return g;
}
// granos del arranque: semillas en la placa fría, cada una con su inclinación; las peor orientadas mueren antes (crecimiento competitivo)
let SEM = null;
function semillas() {
  const { Rs, Hs } = SEL, a = 0.00165, L = [];
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
    const x = (i + (j & 1) * 0.5) * a + (rnd(i * 7.1 + j * 3.3 + 1) - 0.5) * 0.75 * a, z = j * a * 0.866 + (rnd(i * 2.9 + j * 5.7 + 2) - 0.5) * 0.75 * a;
    if (Math.hypot(x, z) < Rs + 0.0007) L.push({ x, z, tx: (rnd(i * 1.3 + j * 9.1) - 0.5) * 0.26, tz: (rnd(i * 4.4 + j * 0.7 + 3) - 0.5) * 0.26, f: rnd(i * 3.9 + j * 1.9 + 5) });
  }
  const n = Math.min(L.length, NSEM), vivos = 30, lam = 0.0070; L.length = n;
  L.slice().sort((p, q) => p.f - q.f).forEach((s, r) => { s.yd = r < n - vivos ? lam * (n / (n - r) - 1) + 0.0005 : 1; s.Lm = 0.0006 + 0.3 * Math.min(s.yd, 0.02); });
  L.forEach((s, i) => { s.gid = i + 1; });
  SEM = L;
  for (let i = 0; i < NSEM; i++) {
    const s = L[i];
    if (s) { U.uSa.value[i].set(s.x, s.z, s.tx, s.tz); U.uSb.value[i].set(s.yd, s.Lm, s.gid, 0); } else { U.uSa.value[i].set(0, 0, 0, 0); U.uSb.value[i].set(-1, 0.001, 0, 0); }
  }
}
function arranqueJS(p) {
  let d1 = 1, d2 = 1, g1 = 0;
  for (const s of SEM) { const d = Math.hypot(p.x - (s.x + s.tx * p.y), p.z - (s.z + s.tz * p.y)) + 0.03 * sm(p.y, s.yd - s.Lm, s.yd); if (d < d1) { d2 = d1; d1 = d; g1 = s.gid; } else if (d < d2) d2 = d; }
  return g1;
}
// sectores del tubo: los granos del arranque que entran por la boca del tubo (en orden alrededor) y dónde muere cada uno: en los tramos
// de la espiral que quedan por delante del corte y por el lado del tubo que mira a la cámara (si no, la selección no se vería)
function sectores() {
  const { curva, SEG } = COL; let u0 = 0;
  for (let i = 0; i <= 600; i++) { const u = i / 600; if (curva.getPointAt(u).y >= SEL.Hs + 0.0004) { u0 = u; break; } }
  const fr = curva.computeFrenetFrames(SEG, false), at = u => Math.min(SEG, Math.max(0, Math.round(u * SEG)));
  const rad = (u, v) => { const i = at(u), a = v * TAU; return fr.normals[i].clone().multiplyScalar(-Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); };
  const P0 = curva.getPointAt(at(u0) / SEG), NV = 144, ids = [];
  for (let j = 0; j < NV; j++) ids.push(arranqueJS(P0.clone().addScaledVector(rad(u0, j / NV), SEL.rt)));
  let j0 = ids.findIndex((g, j) => g !== ids[(j + NV - 1) % NV]); if (j0 < 0) j0 = 0;
  const run = []; for (let k = 0; k < NV; k++) { const j = (j0 + k) % NV; if (!run.length || run[run.length - 1].gid !== ids[j]) run.push({ v0: j / NV, w: 0, gid: ids[j] }); run[run.length - 1].w += 1 / NV; }
  for (let k = run.length - 1; k > 0; k--) if (run[k].w < 0.045) { run[k - 1].w += run[k].w; run.splice(k, 1); }
  if (run.length > 1 && run[0].w < 0.045) { run[1].w += run[0].w; run[1].v0 = run[0].v0; run.splice(0, 1); }
  run.length = Math.min(run.length, NSEC);
  let kw = 0; run.forEach((r, k) => { if (r.w > run[kw].w) kw = k; });
  const giro = U.uGiro.value, v0 = run[0].v0 - giro * u0, muertes = new Map();
  // centro (en v) del sector k en s, con las muertes ya decididas (y la suya en sd)
  const centro = (k, s, sd) => {
    const ws = run.map((r, j) => { if (j === kw) return 0; const d = j === k ? sd : muertes.get(j); return d === undefined ? r.w : r.w * (1 - sm(s, d - 0.11, d)); });
    ws[kw] = 1 - ws.reduce((x, y) => x + y, 0); let acc = 0; for (let j = 0; j < k; j++) acc += ws[j];
    return v0 + giro * s + acc + ws[k] / 2;
  };
  const cam = V(Math.sin(0.22), 0.22, Math.cos(0.22)).normalize();
  const visible = s => { const p = curva.getPointAt(Math.min(1, s)); return p.z > 0.0008 && s < 0.84; };
  const tramos = []; for (let s = u0 + 0.05; s <= 0.84; s += 0.005) if (visible(s)) { const t = tramos[tramos.length - 1]; if (t && s - t[1] < 0.011) t[1] = s; else tramos.push([s, s]); }
  const perd = run.map((r, k) => k).filter(k => k !== kw), total = tramos.reduce((x, t) => x + t[1] - t[0], 0) || 1;
  const deseadas = perd.map((_, i) => { let q = (i + 0.6) / perd.length * total; for (const t of tramos) { if (q <= t[1] - t[0]) return t[0] + q; q -= t[1] - t[0]; } return 0.8; });
  const vivos = new Set(perd);
  for (const sd of deseadas) {
    let mejor = null;
    for (const k of vivos) for (let ds = -0.03; ds <= 0.0301; ds += 0.005) {
      const s = sd + ds; if (!visible(s) || !visible(s - 0.03)) continue;
      const f = rad(s - 0.02, centro(k, s - 0.02, s)).dot(cam) - 2 * Math.abs(ds);
      if (!mejor || f > mejor.f) mejor = { k, s, f };
    }
    if (!mejor) { const k = vivos.values().next().value; mejor = { k, s: sd, f: 0 }; }
    muertes.set(mejor.k, mejor.s); vivos.delete(mejor.k);
  }
  run.forEach((r, k) => { r.ud = k === kw ? 2 : muertes.get(k); });
  for (let k = 0; k < NSEC; k++) { const r = run[k]; if (r) U.uSec.value[k].set(k === 0 ? v0 : 0, r.w, r.ud, r.gid); else U.uSec.value[k].set(0, 0, -1, 0); }
  U.uGidW.value = run[kw].gid;
  COL.sectores = run; COL.u0 = u0; COL.tramos = tramos;
}

// ------------------------------------------------------------------ ESCENA A: el álabe en el estudio
const ESC = {};
function escenaA() {
  const g = new THREE.Group(); g.position.copy(POS.A); G.add(g);
  const giro = new THREE.Group(); g.add(giro);
  const al = new THREE.Mesh(geoAlabe('alto'), M.alabeA); al.castShadow = false; al.receiveShadow = false; giro.add(al);
  ESC.A = { g, giro, al };
}

// ------------------------------------------------------------------ ESCENA B: el horno de vacío cortado por la mitad
function escenaB() {
  const g = new THREE.Group(); g.position.copy(POS.B); G.add(g);
  const A = almacen(), Ai = almacen(), { ri, ti, ag, te, yA, yM, yT, rB, tB } = HO, r1 = ri + ti, r2 = r1 + ag;
  const parte = (perfil, mc, mcorte, n = 72, ru = 4) => { A.add(mc, rev(perfil, n, 0, PI, ru)); if (mcorte) A.add(mcorte, tapas(perfil)); };
  // paredes (interior, camisa de agua, exterior) de las dos cámaras, sus cierres y las bridas (con la ranura de la junta tórica)
  for (const [a, b] of [[yA, yM - tB], [yM + tB, yT - tB]]) {
    A.add(M.aceroIn, rev([[ri, a], [r1, a], [r1, b], [ri, b]], 72, 0, PI, 4)); A.add(M.aceroC, tapas([[ri, a], [r1, a], [r1, b], [ri, b]]));
    parte([[r2, a], [RE, a], [RE, b], [r2, b]], M.acero, M.aceroC);
    for (const y of [a, b - 0.008]) parte([[r1, y], [r2, y], [r2, y + 0.008], [r1, y + 0.008]], M.acero, M.aceroC);
  }
  const brida = (y0, arriba) => { const s = arriba ? 1 : -1, yc = arriba ? y0 + tB : y0, g0 = ri + 0.040;
    parte([[ri, y0], [rB, y0], [rB, y0 + tB], ...(arriba ? [[g0 + 0.008, y0 + tB], [g0 + 0.008, y0 + tB - 0.005], [g0, y0 + tB - 0.005], [g0, y0 + tB]] : []), [ri, y0 + tB]], M.acero, M.aceroC, 96); return yc + 0 * s; };
  brida(yM - tB, true); brida(yM, false); brida(yT - tB, true); brida(yT, false);
  // tornillos de las bridas (cabeza arriba, tuerca abajo)
  for (const yj of [yM, yT]) for (let k = 0; k < 18; k++) {
    const a = (k + 0.5) / 18 * PI, rr = (RE + rB) / 2 + 0.006, x = rr * Math.cos(a), z = -rr * Math.sin(a), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
    Ai.add(M.tornillo, hex(0.0125, 0.012), m4(V(x, yj + tB + 0.006, z), q)); Ai.add(M.tornillo, new THREE.CylinderGeometry(0.0072, 0.0072, 0.022, 12), m4(V(x, yj + tB + 0.017, z)));
    Ai.add(M.tornillo, hex(0.0125, 0.013), m4(V(x, yj - tB - 0.0065, z), q)); Ai.add(M.tornillo, new THREE.CylinderGeometry(0.0145, 0.0145, 0.003, 24), m4(V(x, yj + tB + 0.0015, z)));
  }
  // tapa abombada arriba con su boca (carga del metal) y fondo abombado abajo con el paso del vástago
  const casquete = (y0, alto, rIn, sg) => { const o = [], ii = []; const n = 24;
    for (let i = 0; i <= n; i++) { const t = i / n, a = t * PI / 2, r = Math.max(rIn, RE * Math.cos(a)), y = y0 + sg * alto * Math.sin(a); o.push([r, y]); if (r <= rIn) break; }
    for (let i = o.length - 1; i >= 0; i--) { const [r, y] = o[i]; ii.push([Math.max(rIn, r - 0.010), y - sg * 0.010]); }
    return [...o, ...ii]; };
  parte(casquete(yT + tB, 0.17, 0.092, 1), M.acero, M.aceroC, 96);
  parte([[0.084, yT + tB + 0.12], [0.092, yT + tB + 0.12], [0.092, 2.0], [0.084, 2.0]], M.acero, M.aceroC);
  parte([[0.084, 2.0], [0.15, 2.0], [0.15, 2.022], [0.084, 2.022]], M.acero, M.aceroC);
  parte([[0.0, 2.022], [0.15, 2.022], [0.15, 2.044], [0.0, 2.044]], M.acero, M.aceroC);
  for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * PI, x = 0.125 * Math.cos(a), z = -0.125 * Math.sin(a); Ai.add(M.tornillo, hex(0.009, 0.009), m4(V(x, 2.049, z))); }
  parte(casquete(yA, 0.12, 0.062, -1), M.acero, M.aceroC, 96);
  parte([[0.054, yA - 0.21], [0.062, yA - 0.21], [0.062, yA - 0.10], [0.054, yA - 0.10]], M.acero, M.aceroC);
  parte([[0.034, yA - 0.235], [0.10, yA - 0.235], [0.10, yA - 0.21], [0.034, yA - 0.21]], M.acero, M.aceroC);
  // ZONA CALIENTE: aislante de fieltro, tapa con el embudo, pantalla abajo, soporte; resistencias de grafito en meandro
  parte([[ZC.r0, ZC.y0], [ZC.r1, ZC.y0], [ZC.r1, ZC.y1], [ZC.r0, ZC.y1]], M.fieltro, M.fieltroC, 72, 3);
  parte([[0.05, ZC.y1], [ZC.r1, ZC.y1], [ZC.r1, ZC.y1 + 0.05], [0.05, ZC.y1 + 0.05]], M.fieltro, M.fieltroC, 72, 3);
  parte([[0.125, ZC.yB - 0.015], [ZC.r1, ZC.yB - 0.015], [ZC.r1, ZC.y0], [0.125, ZC.y0]], M.fieltro, M.fieltroC, 72, 3);
  parte([[0.27, ZC.yB - 0.035], [ri, ZC.yB - 0.035], [ri, ZC.yB - 0.015], [0.27, ZC.yB - 0.015]], M.acero, M.aceroC);
  parte([[0.034, ZC.y1 - 0.01], [0.05, ZC.y1 - 0.01], [0.06, ZC.y1 + 0.05], [0.044, ZC.y1 + 0.05]], M.crisol, M.crisol, 48, 1);
  { const nb = 18, rr0 = 0.150, rr1 = 0.160, ya = 1.06, yb = 1.54, da = PI / nb;
    for (let k = 0; k < nb; k++) { const a0 = k * da + da * 0.14, a1 = (k + 1) * da - da * 0.14;
      A.add(M.grafito, rev([[rr0, ya], [rr1, ya], [rr1, yb], [rr0, yb]], 3, a0, a1, 1, 0.6));
      const yy = k % 2 ? [yb, yb + 0.016] : [ya - 0.016, ya], a2 = Math.min(PI - 0.001, (k + 1) * da + da * 0.86);
      if (k < nb - 1) A.add(M.grafito, rev([[rr0, yy[0]], [rr1, yy[0]], [rr1, yy[1]], [rr0, yy[1]]], 4, a0, a2, 1, 0.6)); }
    A.add(M.grafito, tapas([[rr0, ya - 0.016], [rr1, ya - 0.016], [rr1, yb], [rr0, yb]])); }
  // crisol de fundir (vacío ya, aún caliente) con su bobina de inducción de tubo de cobre
  A.add(M.crisol, rev([[0, 1.655], [0.062, 1.655], [0.066, 1.78], [0.057, 1.78], [0.053, 1.668], [0, 1.668]], 48, 0, TAU));
  { const pts = []; for (let i = 0; i <= 260; i++) { const t = i / 260, a = t * TAU * 4.5; pts.push(V(0.088 * Math.cos(a), 1.67 + 0.10 * t, 0.088 * Math.sin(a))); }
    A.add(M.cobre, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.0075, 10, false)); }
  // MIRILLAS (tubo, brida, vidrio y tornillos), en el lado que se ve por fuera
  for (const [a, y] of [[0.17, 1.30], [0.26, 0.66]]) {
    const dir = V(Math.cos(a), 0, -Math.sin(a)), q = quatDe(dir), p0 = dir.clone().multiplyScalar(RE - 0.004).setY(y);
    A.add(M.acero, new THREE.CylinderGeometry(0.046, 0.046, 0.07, 40, 1, true), m4(p0.clone().addScaledVector(dir, 0.035), q));
    A.add(M.acero, new THREE.CylinderGeometry(0.075, 0.075, 0.018, 48), m4(p0.clone().addScaledVector(dir, 0.079), q));
    A.add(M.vidrio, new THREE.CylinderGeometry(0.036, 0.036, 0.004, 40), m4(p0.clone().addScaledVector(dir, 0.0885), q));
    for (let k = 0; k < 6; k++) { const b = k / 6 * TAU, off = V(0.059 * Math.cos(b), 0, 0.059 * Math.sin(b)).applyQuaternion(q); Ai.add(M.tornillo, hex(0.0075, 0.008), m4(p0.clone().addScaledVector(dir, 0.092).add(off), q)); }
  }
  // TUBO DE VACÍO a la bomba (difusora con su serpentín, válvula, tubo de la bomba previa) detrás a la derecha
  const aV = 0.95, dV = V(Math.cos(aV), 0, -Math.sin(aV)), yV = 0.64, pB = dV.clone().multiplyScalar(0.80);
  A.add(M.acero, new THREE.CylinderGeometry(0.085, 0.085, 0.80 - RE + 0.01, 48, 1, true), m4(dV.clone().multiplyScalar((RE + 0.80) / 2 - 0.005).setY(yV), quatDe(dV)));
  A.add(M.acero, new THREE.CylinderGeometry(0.115, 0.115, 0.02, 48), m4(dV.clone().multiplyScalar(RE + 0.03).setY(yV), quatDe(dV)));
  A.add(M.acero, new THREE.BoxGeometry(0.26, 0.15, 0.26), m4(pB.clone().setY(yV), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), aV)));   // válvula
  A.add(M.acero, new THREE.CylinderGeometry(0.13, 0.13, 0.50, 48), m4(pB.clone().setY(0.30)));                                                   // bomba difusora
  A.add(M.acero, new THREE.CylinderGeometry(0.155, 0.155, 0.02, 48), m4(pB.clone().setY(0.56)));
  A.add(M.acero, new THREE.CylinderGeometry(0.085, 0.10, 0.06, 48), m4(pB.clone().setY(0.60)));
  { const pts = []; for (let i = 0; i <= 300; i++) { const t = i / 300, a = t * TAU * 9; pts.push(V(pB.x + 0.137 * Math.cos(a), 0.10 + 0.40 * t, pB.z + 0.137 * Math.sin(a))); }
    A.add(M.cobre, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, 0.006, 8, false)); }
  A.add(M.pintura, new THREE.BoxGeometry(0.42, 0.26, 0.30), m4(V(pB.x + 0.40, 0.143, pB.z + 0.18)));
  A.add(M.acero, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(pB.x + 0.13, 0.22, pB.z), V(pB.x + 0.24, 0.24, pB.z + 0.05), V(pB.x + 0.30, 0.32, pB.z + 0.16), V(pB.x + 0.36, 0.28, pB.z + 0.18)]), 40, 0.025, 14, false));
  // mangueras del agua de la camisa (bajan al suelo por el lado de fuera)
  for (const [a, y, l] of [[0.07, 0.48, 0.55], [0.10, 1.06, 0.62], [0.13, 1.62, 0.70]]) {
    const d = V(Math.cos(a), 0, -Math.sin(a)), p0 = d.clone().multiplyScalar(RE).setY(y);
    A.add(M.acero, new THREE.CylinderGeometry(0.014, 0.014, 0.05, 16), m4(p0.clone().addScaledVector(d, 0.022), quatDe(d)));
    A.add(M.goma, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0.clone().addScaledVector(d, 0.04), p0.clone().addScaledVector(d, 0.11).add(V(0, -0.04, 0)), d.clone().multiplyScalar(RE + 0.16 + l * 0.05).setY(y * 0.45), d.clone().multiplyScalar(RE + 0.20 + l * 0.06).setY(0.06), V(d.x * (RE + 0.30 + l * 0.1), 0.02, d.z * (RE + 0.30) + 0.12)]), 80, 0.0135, 12, false));
  }
  // bastidor (dos postes de atrás y la viga) y el accionamiento del vástago; base de chapa estriada
  for (const x of [-0.40, 0.40]) { A.add(M.pintura, new THREE.BoxGeometry(0.075, yA + 0.02, 0.075), m4(V(x, (yA + 0.02) / 2 + 0.012, -0.30))); A.add(M.pintura, new THREE.BoxGeometry(0.06, 0.04, 0.30), m4(V(x * 0.93, yA + 0.0, -0.17))); }
  A.add(M.pintura, new THREE.BoxGeometry(0.86, 0.06, 0.06), m4(V(0, yA - 0.02, -0.30)));
  A.add(M.pintura, rev([[0.0, 0.012], [0.13, 0.012], [0.13, 0.10], [0.0, 0.10]], 48, 0, TAU));
  A.add(M.acero, rev([[0.0, 0.10], [0.07, 0.10], [0.07, yA - 0.235], [0.0, yA - 0.235]], 48, 0, TAU));
  const base = new THREE.BoxGeometry(1.9, 0.012, 1.7); base.translate(0.15, 0.006, -0.25); S_R.uvMundo(base, 0.55); A.add(M.chapa, base);
  A.mallas(g); Ai.mallas(g);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-PI / 2), M.suelo); suelo.receiveShadow = true; g.add(suelo);
  // EL RACIMO: placa de cobre en el vástago, 6 moldes alrededor del bebedero, canales y la copa de colada
  const rac = new THREE.Group(); g.add(rac);
  const Ar = almacen();
  Ar.add(M.cobre, rev([[0, -0.030], [0.135, -0.030], [0.135, -0.004], [0.131, 0], [0, 0]], 64, 0, TAU, 6));
  Ar.add(M.acero, rev([[0, -0.80], [0.030, -0.80], [0.030, -0.030], [0, -0.030]], 32, 0, TAU));
  const yr = COL.yP + COL.yTop + 0.018;
  Ar.add(M.cascaraB, rev([[0, 0], [0.014, 0], [0.014, yr + 0.012], [0.050, yr + 0.07], [0.043, yr + 0.072], [0.009, yr + 0.016], [0, yr + 0.016]], 40, 0, TAU));
  for (let k = 0; k < RAC.n; k++) { const a = (k + 0.5) / RAC.n * TAU, d = V(Math.sin(a), 0, Math.cos(a)), c = new THREE.CylinderGeometry(0.0085, 0.0085, RAC.r, 16); Ar.add(M.cascaraB, c, m4(d.clone().multiplyScalar(RAC.r / 2).setY(yr), quatDe(d))); }
  Ar.mallas(rac, { sombra: false });
  const moldes = new THREE.InstancedMesh(COL.cascaraBaja, M.cascaraB, RAC.n);
  for (let k = 0; k < RAC.n; k++) { const a = (k + 0.5) / RAC.n * TAU; moldes.setMatrixAt(k, m4(V(RAC.r * Math.sin(a), 0, RAC.r * Math.cos(a)), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a))); }
  moldes.castShadow = false; moldes.receiveShadow = true; rac.add(moldes);
  ESC.B = { g, rac };
}
let S_R = null;

// ------------------------------------------------------------------ ESCENA C: el pie del molde cortado (arranque, espiral y álabe)
function escenaC() {
  const g = new THREE.Group(); g.position.copy(POS.C); G.add(g);
  // placa fría de cobre (el racimo entero: su centro detrás del molde)
  const cc = V(0, 0, -RAC.r), placa = new THREE.Mesh(rev([[0, -0.030], [0.135, -0.030], [0.135, -0.004], [0.131, 0], [0, 0]], 160, 0, TAU, 6), M.cobre);
  placa.position.copy(cc); placa.receiveShadow = true; placa.castShadow = true; g.add(placa);
  // la colada
  const piezas = [[COL.arr, 0], [COL.tubo, 1], [COL.con, 2], [COL.al, 2], [COL.ali, 2]].map(([geo, z]) => { const m = new THREE.Mesh(geo, M.colada[z]); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; });
  // la cáscara cortada: por fuera (malla de la superficie a 6 mm) y la cara del corte (plano z = 0 con las dos secciones)
  const casc = new THREE.Mesh(COL.cascaraAlta, M.cascaraC); casc.castShadow = true; casc.receiveShadow = true; g.add(casc);
  const R2 = COL.R2, gc = new THREE.PlaneGeometry(R2.nx * R2.h, R2.ny * R2.h); gc.translate(R2.x0 + R2.nx * R2.h / 2, R2.y0 + R2.ny * R2.h / 2, 0);   // (coordenadas del molde en vPo)
  const cara = new THREE.Mesh(gc, M.corteC); cara.receiveShadow = true; g.add(cara);
  // los otros cinco moldes del racimo, detrás (enteros)
  const ks = [1, 2, 4, 5], vec = new THREE.InstancedMesh(COL.cascaraBaja, M.vecinosC, ks.length);
  ks.forEach((k, i) => { const a = k / RAC.n * TAU; vec.setMatrixAt(i, m4(V(cc.x + RAC.r * Math.sin(a), 0, cc.z + RAC.r * Math.cos(a)), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a))); });
  vec.castShadow = false; vec.receiveShadow = true; g.add(vec);
  ESC.C = { g, piezas, casc, cara, vec, placa };
}

// ------------------------------------------------------------------ BUILD
let G = null;
const LZ = {};
export async function build(S) {
  S.renderer.localClippingEnabled = true; S_R = S.R;
  G = new THREE.Group(); S.scene.add(G);
  await cargarAlabe();
  uniformes(); materiales(S);
  hacerColada(); semillas(); sectores();
  // la cáscara: fina (primer plano) y basta (el racimo en el horno y los vecinos)
  COL.cascaraAlta = cascara(COL.vox, 0.0005, SEL.T);
  COL.cascaraBaja = cascara([COL.arr, COL.tubo, COL.con, geoAlabe('bajo').translate(0, COL.yP, 0), COL.ali], 0.0012, SEL.T, 0.0003);
  // secciones por z = 0: el hueco de la colada y el borde de fuera de la cáscara → textura RG (distancias de −3 a 9 mm)
  { const bb = new THREE.Box3().setFromBufferAttribute(COL.cascaraAlta.attributes.position), h = 0.00008;
    const x0 = bb.min.x - 0.001, y0 = bb.min.y - 0.001, nx = Math.ceil((bb.max.x + 0.001 - x0) / h / 4) * 4, ny = Math.ceil((bb.max.y + 0.001 - y0) / h);
    const R2 = { x0, y0, h, nx, ny }, sc = seccion(COL.todas, R2), so = seccion([COL.cascaraAlta], R2), d = new Uint8Array(nx * ny * 2);
    for (let i = 0; i < nx * ny; i++) { d[2 * i] = cl((sc[i] + 0.003) / 0.012) * 255; d[2 * i + 1] = cl((so[i] + 0.003) / 0.012) * 255; }
    const t = new THREE.DataTexture(d, nx, ny, THREE.RGFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true;
    U.tSec.value = t; COL.R2 = R2; }
  U.tEstuco.value = TX.estuco;
  escenaA(); escenaB(); escenaC();
  // luces (las mismas para las tres escenas): principal con sombra, contraluz y una puntual (el calor)
  const key = new THREE.SpotLight(0xfff3e8, 10, 0, 0.35, 0.85, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.autoUpdate = false;
  const rim = new THREE.SpotLight(0xdfe7ff, 6, 0, 0.45, 0.9, 2);
  const pt = new THREE.PointLight(0xff7a2e, 0, 0, 2);
  G.add(key, key.target, rim, rim.target, pt); Object.assign(LZ, { key, rim, pt, clave: '' });
  return { G };
}

// ------------------------------------------------------------------ luces y cámara
function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } S.cam.updateMatrixWorld(true); }
const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
// pon(luz, centro, distancia, az, el, intensidad, ángulo)
function pon(L, c, r, az, el, I, ang) { L.position.copy(orbita(c, r, az, el)); L.target.position.copy(c); L.target.updateMatrixWorld(); L.intensity = I; if (ang) L.angle = ang; }
function sombra(esc, near, far) {
  const k = esc + LZ.key.position.toArray().map(v => v.toFixed(4)).join(',');
  if (k !== LZ.clave) { LZ.clave = k; const c = LZ.key.shadow.camera; c.near = near; c.far = far; c.updateProjectionMatrix(); LZ.key.shadow.needsUpdate = true; }
}
function ver(esc) { for (const k of ['A', 'B', 'C']) ESC[k].g.visible = k === esc; }

// ------------------------------------------------------------------ EL PLANO
export function plano(S, nombre, tl, o = {}) {
  const m = { ...MARCAS, ...(o.m || {}) }, dur = o.dur || 8.5;
  U.uT.value = tl;
  if (tl < m.crece - 0.04) return planoA(S, tl, m, dur);
  if (tl < m.tubo - 0.04) return planoB(S, tl, m, dur);
  return planoC(S, tl, m, dur);
}

// A — «Y cada pala es un solo cristal de metal:»
function planoA(S, tl, m, dur) {
  ver('A'); const E = ESC.A;
  const c = POS.A.clone().add(V(0, 0.050, 0));
  E.giro.rotation.y = -0.55 + 0.11 * tl;                      // giro lento del álabe (los granos cambian de brillo con la luz)
  E.al.position.set(0, 0, 0);
  // grabado: en «cristal» sale el mosaico; desde ≈ «metal» el monocristal se lo come de abajo arriba (grano a grano)
  U.uGrabado.value = sm(tl, m.cristal - 0.22, m.cristal + 0.10);
  U.uFrenteA.value = lerp(-0.006, 0.108, eio(sm(tl, m.metal - 0.30, m.metal + 0.42)));
  const d = lerp(0.300, 0.272, eo(tl / Math.max(0.5, m.crece)));
  camara(S, orbita(c, d, 0.18, 0.10), c.clone().add(V(0, -0.001, 0)), 30);
  pon(LZ.key, c, 0.9, -0.75, 0.75, 1.6, 0.45); pon(LZ.rim, c, 0.8, 2.6, 0.35, 1.3, 0.5); LZ.pt.intensity = 0;
  sombra('A', 0.3, 1.6);
  const cam = S.cam, dd = 0.2, rot = [];
  const op = sm(tl, m.metal - 0.05, m.metal + 0.15);
  if (op > 0) rot.push({ txt: 'UN SOLO CRISTAL', punto: true, pos: enPantalla(cam, 0, 0.74, dd), w: anchoPant(cam, 0.66, dd), op, linea: E.al.localToWorld(V(-0.002, 0.078, 0.004)), lineaDesde: enPantalla(cam, 0, 0.70, dd) });
  return { entorno: 'softbox', entornoOpc: { int: 0.85, rot: PI }, rotulos: rot, exposicion: 1.0 };
}

// B — «crece en un horno al vacío,»
function planoB(S, tl, m, dur) {
  ver('B'); const E = ESC.B, t = tl - m.crece, T = Math.max(0.5, m.tubo - m.crece);
  // el racimo baja despacio a través de la pantalla: arriba, al rojo; lo que ya ha salido, frío (acelerado: de verdad son mm por minuto)
  E.rac.position.set(0, ZC.yB - 0.072 - 0.035 * cl(t / T), 0);
  // «crece»: de cerca, los moldes saliendo de la zona caliente; «horno»: la cámara se aleja y se ve el horno entero
  const k = eio(sm(tl, m.horno - 0.1, m.horno + 1.1));
  const tgt = V(lerp(0.0, 0.07, k), lerp(1.07, 1.02, k), 0);
  const d = lerp(2.0 - 0.08 * cl(t / 0.8), 4.9, k), az = lerp(0.30, 0.44, k), el = lerp(0.03, 0.11, k);
  camara(S, orbita(tgt, d, az, el), tgt, 30);
  pon(LZ.key, V(0, 1.0, 0), 4.2, -0.65, 0.62, 42, 0.42); pon(LZ.rim, V(0, 1.0, 0), 4.0, 2.5, 0.35, 30, 0.45);
  LZ.pt.position.set(0, 1.30, 0); LZ.pt.intensity = 0.7; LZ.pt.distance = 0.42; LZ.pt.color.setRGB(1.0, 0.42, 0.14);
  sombra('B', 2.0, 7.0);
  const cam = S.cam, dd = 0.4, rot = [];
  const op = sm(tl, m.vacio - 0.05, m.vacio + 0.15);
  if (op > 0) rot.push({ txt: 'HORNO AL VACÍO', punto: true, pos: enPantalla(cam, -0.02, 0.80, dd), w: anchoPant(cam, 0.70, dd), op, linea: V(RE * 0.93, HO.yT + 0.12, -RE * 0.35), lineaDesde: enPantalla(cam, -0.02, 0.765, dd) });
  return { entorno: 'estudio', entornoOpc: { int: 0.55, rot: 0.6 }, rotulos: rot, exposicion: 1.0 };
}

// C — «por un tubo en espiral que deja pasar uno solo.»
let FRENTE = null;
function planoC(S, tl, m, dur) {
  ver('C');
  if (!FRENTE || FRENTE.k !== [m.tubo, m.espiral, m.pasar, m.uno, dur].join()) {
    const xs = [m.tubo - 0.05, m.espiral, m.pasar, m.uno + 0.1, Math.max(dur, m.uno + 0.6)], ys = [0.0092, SEL.Hs + 0.0020, COL.yHelFin + 0.0005, COL.yP + 0.004, COL.yP + 0.070];
    FRENTE = { k: [m.tubo, m.espiral, m.pasar, m.uno, dur].join(), f: pchip(xs, ys) };
  }
  const yf = FRENTE.f(tl); U.uFrente.value = yf; U.uCalorC.value = 0.36;
  // cámara: de frente al corte, un poco desde la derecha y desde arriba; sigue al frente; en «uno», se aleja y sube al álabe
  const k = eio(sm(tl, m.uno - 0.15, Math.min(dur, m.uno + 1.05))), seg = sm(tl, m.espiral, m.pasar + 0.3);
  const tgt = POS.C.clone().add(V(lerp(0.0005, 0.0, k), lerp(0.021 + 0.008 * seg, 0.083, k), 0));
  const d = lerp(0.132 - 0.004 * (tl - m.tubo), 0.44, k), az = lerp(0.16 + 0.03 * (tl - m.tubo), 0.30, k), el = lerp(0.12, 0.10, k);
  camara(S, orbita(tgt, d, az, el), tgt, 30);
  const c = POS.C.clone().add(V(0, 0.03, 0));
  pon(LZ.key, c, 0.55, -0.70, 0.72, 0.8, 0.40); pon(LZ.rim, c, 0.5, 2.4, 0.45, 0.35, 0.5);
  LZ.pt.intensity = 0;
  sombra('C', 0.2, 1.2);
  return { entorno: 'softbox', entornoOpc: { int: 0.85, rot: PI }, rotulos: [], exposicion: 1.0 };
}
// interpolación monótona (Fritsch–Butland) por unos puntos
function pchip(xs, ys) {
  const n = xs.length, d = [], mm = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  mm[0] = d[0]; mm[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) { const h0 = xs[i] - xs[i - 1], h1 = xs[i + 1] - xs[i]; mm[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); }
  return x => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * mm[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * mm[i + 1]; };
}

// para depurar desde la consola del laboratorio: S.P.horno.M.DBG
export const DBG = { get COL() { return COL; }, get M() { return M; }, get U() { return U; }, ESC, LZ, get SEM() { return SEM; } };
