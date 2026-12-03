// Pieza de escena (three.js r170): FACHADA de ladrillo de un edificio antiguo con un paño que SE SALE (abombado hasta 6 cm,
// agrietado por las juntas, con ladrillos caídos) y su APUNTALAMIENTO INCLINADO SIMPLE de madera: 3 sopandas contra el muro,
// 3 durmientes en la acera, tacos en cuña (cabeza y pie del puntal), cuñas y estacas. Más los puntales de madera del temario:
// POSTE y ROLLIZO (acopiados en la acera) y VIROTILLO (puesto en la ventana de la planta baja). Los puntales telescópicos NO
// van aquí: se exportan los puntos donde apoyan sus placas (strutTop / strutBottom).
//   import { makeApuntalamiento } from './apuntalamiento_obj.js';
//   const A = makeApuntalamiento(R, { plomada: false }); scene.add(A.G);     // R = realismo.js (texturas PBR de Poly Haven)
//   … await R.listo();                                                       // como siempre: texturas cargadas
// Marco local en METROS: fachada en z = 0 (la calle hacia +Z), acera en y = 0, muro de x = −4 a +4 y hasta y = 7.
// Ladrillo: brick_wall_001 (Poly Haven, CC0) a 1 m por baldosa. Sus juntas se midieron en la imagen de 1k (BED, HEAD): así las
// grietas van por las juntas de verdad y el paño abombado se mueve ladrillo a ladrillo (cada ladrillo es una pieza).
// Madera: texturas de lienzo procedurales (pino aserrado algo envejecido, nudos, testas con anillos, rollizos pelados).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const hash = (i, j = 0, s = 0) => { const h = Math.sin(i * 127.1 + j * 311.7 + s * 74.7 + 0.5) * 43758.5453; return h - Math.floor(h); };
function vn(x, y, px = 0, py = 0, s = 0) {        // ruido de valor (periódico si px, py > 0: enteros)
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const w = (a, p) => (p ? ((a % p) + p) % p : a), h = (a, b) => hash(w(a, px), w(b, py), s);
  return mix(mix(h(i, j), h(i + 1, j), ux), mix(h(i, j + 1), h(i + 1, j + 1), ux), uy);
}
function fbm(x, y, o = 3, px = 0, py = 0, s = 0) { let a = 0, m = 0.5, t = 0; for (let k = 0; k < o; k++) { const f = 1 << k; a += m * vn(x * f, y * f, px * f, py * f, s + k * 17); t += m; m *= 0.5; } return a / t; }

// ------------------------------------------------------------------ lienzos → texturas
function lienzoTex(w, h, pinta, { srgb = true, rep = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), c);
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
}
function arrTex(C, w, h, o = {}) {                 // C: Float32Array RGB (0..1) → textura
  return lienzoTex(w, h, g => { const im = g.createImageData(w, h), d = im.data; for (let i = 0; i < w * h; i++) { d[i * 4] = C[i * 3] * 255; d[i * 4 + 1] = C[i * 3 + 1] * 255; d[i * 4 + 2] = C[i * 3 + 2] * 255; d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }, o);
}
function normalTex(A, w, h, k) {                   // mapa de normales (convención OpenGL) desde una altura periódica
  const C = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (A[y * w + (x + 1) % w] - A[y * w + (x + w - 1) % w]) * k, dy = (A[((y + 1) % h) * w + x] - A[((y + h - 1) % h) * w + x]) * k;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 3; C[i] = -dx / l * 0.5 + 0.5; C[i + 1] = dy / l * 0.5 + 0.5; C[i + 2] = 1 / l * 0.5 + 0.5;
  }
  return arrTex(C, w, h, { srgb: false });
}

// ------------------------------------------------------------------ MADERA procedural
function texTablon(seed) {      // cara de tablón de pino aserrado, algo envejecido: 0,24 m × 2 m (se repite a lo largo)
  const W = 256, H = 2048, Wm = 0.24, Hm = 2, A = new Float32Array(W * H), C = new Float32Array(W * H * 3);
  const nud = Array.from({ length: 3 }, (_, k) => [0.03 + hash(k, 1, seed) * 0.18, (k + 0.2 + hash(k, 2, seed) * 0.6) * Hm / 3, 0.004 + hash(k, 3, seed) * 0.007]);
  for (let y = 0; y < H; y++) {
    const Y = (y / H) * Hm, ph = (Y / Hm) * 6.2832;
    const hp = 0.065 + 0.016 * Math.sin(ph + seed) + 0.006 * Math.sin(2 * ph + seed * 2.3), cx = Wm * (0.5 + 0.22 * Math.sin(ph + seed * 1.7));
    for (let x = 0; x < W; x++) {
      const X = (x / W) * Wm, i = y * W + x;
      let r = Math.hypot(X - cx, hp) + 0.0025 * (fbm(X * 40, Y * 4, 3, 0, 8, seed) - 0.5), core = 0, rim = 0;
      for (const [kx, ky, kr] of nud) {
        let dy = Y - ky; dy -= Hm * Math.round(dy / Hm);
        const d2 = ((X - kx) / kr) ** 2 + (dy / (kr * 2.3)) ** 2;
        if (d2 < 80) { const d = Math.sqrt(d2) + 0.12 * (vn(X * 900, Y * 900, 0, 0, seed + 4) - 0.5); r += kr * 1.1 * Math.exp(-d2 * 0.15); core = Math.max(core, 1 - sm(0.8, 1.0, d)); rim = Math.max(rim, Math.exp(-(((d - 1.0) / 0.16) ** 2))); }
      }
      const ring = r / 0.0047 + 0.8 * fbm(r * 90, 0.5, 2, 0, 0, seed + 2), f = ring - Math.floor(ring), late = sm(0.64, 0.87, f) * (1 - sm(0.955, 1, f));
      const fib = fbm(X * 380, Y * 9, 2, 0, 18, seed + 5), bl = fbm(X * 9, Y * 2, 3, 0, 4, seed + 9), bw = fbm(X * 5, Y * 1.2, 3, 0, 2.4 * 0 + 2, seed + 11);
      const saw = Math.sin(((Y + 0.9 * (X - 0.12) ** 2) / 0.004) * 6.2832) * (0.5 + 0.5 * vn(X * 30, Y * 5, 0, 10, seed + 3));
      const lk = late * 0.62, v = 0.92 + 0.16 * (fib - 0.5) + 0.12 * (bl - 0.5) + 0.012 * saw;
      let cr = mix(0.79, 0.64, lk) * v, cg = mix(0.71, 0.5, lk) * v, cb = mix(0.56, 0.34, lk) * v;
      const gr = cl(0.3 + 0.9 * (bw - 0.5)); cr = mix(cr, 0.63, gr); cg = mix(cg, 0.61, gr); cb = mix(cb, 0.57, gr);   // gris de intemperie
      cr = mix(cr, 0.3, rim * 0.6); cg = mix(cg, 0.18, rim * 0.6); cb = mix(cb, 0.1, rim * 0.6);                   // nudo: borde oscuro
      cr = mix(cr, 0.47, core * 0.85); cg = mix(cg, 0.29, core * 0.85); cb = mix(cb, 0.15, core * 0.85);              // nudo: dentro
      if (hash(x, y, seed + 13) < 0.0015) { cr *= 0.7; cg *= 0.7; cb *= 0.7; }                                       // motas de suciedad
      C[i * 3] = cl(cr); C[i * 3 + 1] = cl(cg); C[i * 3 + 2] = cl(cb);
      A[i] = late * 0.35 + fib * 0.35 + saw * 0.06 - core * 0.3 + rim * 0.15;
    }
  }
  return { map: arrTex(C, W, H), nor: normalTex(A, W, H, 0.9) };
}
function texTesta(seed) {       // testa (corte) de tablón: anillos en arco (la médula queda fuera), sierra y una fenda
  const W = 128, H = 64, A = new Float32Array(W * H), C = new Float32Array(W * H * 3);
  const px = 0.12 + (hash(1, 1, seed) - 0.5) * 0.08, py = -0.05 - hash(2, 2, seed) * 0.08, ak = 1.57 + (hash(3, 3, seed) - 0.5) * 0.6;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (x / W) * 0.24, Y = (1 - y / H) * 0.12, i = y * W + x;
    const r = Math.hypot(X - px, Y - py) + 0.0015 * (fbm(X * 80, Y * 80, 3, 0, 0, seed) - 0.5), ring = r / 0.0058, f = ring - Math.floor(ring);
    const late = sm(0.5, 0.8, f) * (1 - sm(0.92, 1, f)), a = Math.atan2(Y - py, X - px);
    const fen = (1 - sm(0.0003, 0.0009, r * Math.abs(Math.sin(a - ak)))) * (1 - sm(0.05, 0.075, Y));
    const saw = Math.sin(((X * 0.8 + Y * 0.6) / 0.0022 + 3 * fbm(X * 20, Y * 20, 2, 0, 0, seed + 2)) * 6.2832) * 0.5 + 0.5, nz = fbm(X * 60, Y * 60, 3, 0, 0, seed + 1);
    const v = (0.86 + 0.18 * nz) * (0.985 + 0.025 * saw);
    let cr = mix(0.7, 0.54, late * 0.8) * v, cg = mix(0.58, 0.4, late * 0.8) * v, cb = mix(0.42, 0.26, late * 0.8) * v;
    cr = mix(cr, 0.14, fen); cg = mix(cg, 0.1, fen); cb = mix(cb, 0.07, fen);
    C[i * 3] = cl(cr); C[i * 3 + 1] = cl(cg); C[i * 3 + 2] = cl(cb); A[i] = late * 0.3 + saw * 0.12 + nz * 0.3 - fen * 1.5;
  }
  return { map: arrTex(C, W, H), nor: normalTex(A, W, H, 1.0) };
}
function texTronco(seed) {      // rollizo pelado: fibra, nudos, restos de corteza y fendas de secado; u = vuelta (0..1), v = 2 m
  const W = 256, H = 1024, A = new Float32Array(W * H), C = new Float32Array(W * H * 3);
  const nud = Array.from({ length: 7 }, (_, k) => [hash(k, 1, seed), hash(k, 2, seed) * 2, 0.008 + hash(k, 3, seed) * 0.013]);
  const gri = Array.from({ length: 3 }, (_, k) => [hash(k, 4, seed), hash(k, 5, seed) * 2, 0.35 + hash(k, 6, seed) * 0.6]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x / W, Y = (y / H) * 2, i = y * W + x;
    const fib = fbm(X * 96, Y * 10, 2, 96, 20, seed) * 0.6 + vn(X * 32, Y * 5, 32, 10, seed + 1) * 0.4;
    const bl = fbm(X * 4, Y * 1.5, 3, 4, 3, seed + 2), b = fbm(X * 6, Y * 3, 4, 6, 6, seed + 3);
    const cort = sm(0.68, 0.71, b) * 0.85, cz = fbm(X * 64, Y * 16, 2, 64, 32, seed + 4);
    let kn = 0, kr = 0;
    for (const [nx, ny, nr] of nud) {
      let dx = X - nx; dx -= Math.round(dx); let dy = Y - ny; dy -= 2 * Math.round(dy / 2);
      const d2 = ((dx * 0.5) / nr) ** 2 + (dy / (nr * 1.25)) ** 2;
      kn = Math.max(kn, Math.exp(-d2 * 1.5)); kr = Math.max(kr, Math.exp(-((Math.sqrt(d2) - 1.6) ** 2) * 3));
    }
    let g = 0;
    for (const [gx, gy, gl] of gri) {
      let dy = Y - gy; dy -= 2 * Math.floor(dy / 2); if (dy > gl) continue;
      let dx = X - (gx + 0.006 * Math.sin(Y * 9 + gx * 10)); dx -= Math.round(dx);
      const w = 0.0016 * Math.sin((dy / gl) * Math.PI);
      g = Math.max(g, 1 - sm(w * 0.4, w + 0.0004, Math.abs(dx * 0.5)));
    }
    const v = 0.9 + 0.2 * (fib - 0.5) + 0.14 * (bl - 0.5);
    let cr = 0.78 * v, cg = 0.69 * v, cb = 0.53 * v;
    const gr = cl(0.3 + 0.8 * (bl - 0.45)); cr = mix(cr, 0.62, gr); cg = mix(cg, 0.6, gr); cb = mix(cb, 0.55, gr);
    const kk = kn * 0.9; cr = mix(cr, 0.36, kk); cg = mix(cg, 0.22, kk); cb = mix(cb, 0.12, kk);
    cr *= 1 - kr * 0.12; cg *= 1 - kr * 0.14; cb *= 1 - kr * 0.16;
    if (cort > 0) { const c2 = 0.6 + 0.6 * cz; cr = mix(cr, 0.3 * c2, cort); cg = mix(cg, 0.21 * c2, cort); cb = mix(cb, 0.14 * c2, cort); }
    cr = mix(cr, 0.12, g); cg = mix(cg, 0.09, g); cb = mix(cb, 0.07, g);
    C[i * 3] = cl(cr); C[i * 3 + 1] = cl(cg); C[i * 3 + 2] = cl(cb);
    A[i] = fib * 0.5 + cort * (0.8 + cz * 0.9) - g * 1.5 + kn * 0.3 - kr * 0.15;
  }
  return { map: arrTex(C, W, H), nor: normalTex(A, W, H, 1.0) };
}
function texTrozaTesta(seed) {  // testa de un rollizo: anillos concéntricos, duramen, fendas radiales, marcas de sierra
  const N = 256, A = new Float32Array(N * N), C = new Float32Array(N * N * 3);
  const cx = 0.5 + (hash(1, 1, seed) - 0.5) * 0.1, cy = 0.5 + (hash(2, 2, seed) - 0.5) * 0.1, nr = 16 + hash(3, 3, seed) * 8;
  const fe = [hash(4, 4, seed) * 6.28, hash(5, 5, seed) * 6.28, hash(6, 6, seed) * 6.28];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x / N, Y = 1 - y / N, i = y * N + x, dx = X - cx, dy = Y - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ring = (r + 0.006 * (fbm(X * 10, Y * 10, 3, 0, 0, seed) - 0.5) + 0.003 * Math.sin(a * 3 + seed)) * nr * 2, f = ring - Math.floor(ring);
    const late = sm(0.5, 0.78, f) * (1 - sm(0.9, 1, f)), heart = 1 - sm(0.2, 0.3, r), rim = sm(0.455, 0.49, r);
    let fen = 0; for (const ak of fe) { const d = r * Math.abs(Math.sin(a - ak)); if (Math.cos(a - ak) > 0) fen = Math.max(fen, (1 - sm(0.0015, 0.005, d - r * 0.004)) * sm(0.04, 0.1, r) * (1 - sm(0.42, 0.5, r) * 0.5)); }
    const saw = Math.sin(((X * 0.7 + Y * 0.7) / 0.007) * 6.2832) * 0.5 + 0.5, nz = fbm(X * 40, Y * 40, 3, 0, 0, seed + 1);
    const v = (0.84 + 0.22 * nz) * (0.95 + 0.07 * saw);
    let cr = mix(0.78, 0.56, late) * v, cg = mix(0.62, 0.38, late) * v, cb = mix(0.42, 0.22, late) * v;
    cr *= 1 - heart * 0.06; cg *= 1 - heart * 0.12; cb *= 1 - heart * 0.16;
    cr = mix(cr, 0.32, rim); cg = mix(cg, 0.23, rim); cb = mix(cb, 0.16, rim);
    cr = mix(cr, 0.12, fen); cg = mix(cg, 0.09, fen); cb = mix(cb, 0.07, fen);
    C[i * 3] = cl(cr); C[i * 3 + 1] = cl(cg); C[i * 3 + 2] = cl(cb); A[i] = late * 0.3 + saw * 0.4 + nz * 0.3 - fen * 1.5;
  }
  return { map: arrTex(C, N, N), nor: normalTex(A, N, N, 1.0) };
}
let _MAD = null;
function maderas() {
  if (_MAD) return _MAD;
  const t = texTablon(3), e = texTesta(5), r = texTronco(7), re = texTrozaTesta(11);
  const M = (tx, rough, ns) => new THREE.MeshStandardMaterial({ map: tx.map, normalMap: tx.nor, normalScale: new THREE.Vector2(ns, ns), roughness: rough });
  return (_MAD = { lado: M(t, 0.84, 0.35), testa: M(e, 0.92, 0.45), rollizo: M(r, 0.84, 0.45), rollizoTesta: M(re, 0.9, 0.45) });
}
// geometría de madera: grupo 0 = caras con fibra (UV: 0,24 m de ancho, 2 m a lo largo), grupo 1 = testas (UV: 0,24 × 0,12 m)
function maderaGeo(geo, eje, seed) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, nA = g.attributes.normal, n = p.count;
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()), s = g.boundingBox.getSize(V());
  const A = 'xyz'.indexOf(eje), O = [0, 1, 2].filter(k => k !== A).sort((a, b) => s.getComponent(b) - s.getComponent(a));
  const oU = hash(seed, 7) * 0.08 - 0.04, oV = hash(seed, 8) * 2, tri = [[], []], a = V(), b = V(), d = V(), fn = V(), e1 = V();
  const cara = t => { a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1); d.fromBufferAttribute(p, t + 2); return fn.subVectors(b, a).cross(e1.subVectors(d, a)).normalize(); };
  for (let t = 0; t < n; t += 3) tri[Math.abs(cara(t).getComponent(A)) > 0.75 ? 1 : 0].push(t);
  const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2), q = [0, 0, 0];
  let o = 0;
  for (const gi of [0, 1]) for (const t of tri[gi]) {
    cara(t); const B = Math.abs(fn.getComponent(O[0])) < Math.abs(fn.getComponent(O[1])) ? O[0] : O[1];
    for (let k = 0; k < 3; k++, o++) {
      const i = t + k; q[0] = p.getX(i) - c.x; q[1] = p.getY(i) - c.y; q[2] = p.getZ(i) - c.z;
      P2[o * 3] = p.getX(i); P2[o * 3 + 1] = p.getY(i); P2[o * 3 + 2] = p.getZ(i);
      N2[o * 3] = nA.getX(i); N2[o * 3 + 1] = nA.getY(i); N2[o * 3 + 2] = nA.getZ(i);
      if (gi) { U2[o * 2] = q[O[0]] / 0.24 + 0.5; U2[o * 2 + 1] = q[O[1]] / 0.12 + 0.5; } else { U2[o * 2] = q[B] / 0.24 + 0.5 + oU; U2[o * 2 + 1] = q[A] / 2 + oV; }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P2, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U2, 2));
  out.addGroup(0, tri[0].length * 3, 0); out.addGroup(tri[0].length * 3, tri[1].length * 3, 1);
  return out;
}
// prisma de perfil [[z, y], …] extruido a lo ancho (x0 ± w/2)
function prismaZY(pts, w, x0) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: w, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x0 + w / 2, 0, 0); return g; }
// prisma de perfil [[x, z], …] extruido en altura (y0 … y0 + h)
function prismaXY(pts, d, z0) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }); g.translate(0, 0, z0 - d / 2); return g; }
// prisma de perfil [[x, z], …] extruido en altura (y0 … y0 + h)
function prismaXZ(pts, h, y0) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, y0 + h, 0); return g; }
// rollizo pelado (eje Y, centrado): algo ovalado, con bultos y un poco curvo; testas con anillos
function troncoGeo(r, L, seed) {
  const rs = 28, hs = Math.max(4, Math.round(L * 8)), g = new THREE.CylinderGeometry(r * 0.965, r, L, rs, hs);
  const p = g.attributes.position, uv = g.attributes.uv, nT = (rs + 1) * (hs + 1), oV = hash(seed, 3) * 2, fl = 0.006 + hash(seed, 4) * 0.01;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const k = 1 + 0.03 * Math.cos(2 * a + seed) + 0.03 * (vn((a / 6.2832) * 6, y * 2.5, 6, 0, seed) - 0.5);
    p.setXYZ(i, x * k + fl * Math.sin((y / L + 0.5) * Math.PI), y, z * k);
    if (i < nT) uv.setY(i, (y + L / 2) / 2 + oV);
  }
  g.computeVertexNormals();
  const nA = g.attributes.normal;   // costura: misma normal a los dos lados
  for (let iy = 0; iy <= hs; iy++) { const a = iy * (rs + 1), b = a + rs, m = V(nA.getX(a) + nA.getX(b), nA.getY(a) + nA.getY(b), nA.getZ(a) + nA.getZ(b)).normalize(); nA.setXYZ(a, m.x, m.y, m.z); nA.setXYZ(b, m.x, m.y, m.z); }
  return g;
}

// ------------------------------------------------------------------ LADRILLO: juntas medidas en brick_wall_001 (1k)
const TILE = 1.0;                         // metros por baldosa de textura (hiladas de ≈ 7 cm, ladrillos de ≈ 20 cm)
const BED = [17, 90, 160, 235, 303, 378, 454, 530, 597, 674, 743, 821, 890, 963];   // juntas horizontales (px desde arriba)
const HEAD = [[80, 284, 487, 700, 902], [192, 406, 594, 809, 1009], [94, 295, 497, 719, 926], [191, 350, 603, 820, 1016], [62, 270, 479, 684, 884],
  [184, 396, 597, 800, 1016], [82, 276, 491, 701, 905], [153, 355, 570, 767, 976], [63, 255, 480, 686, 877], [162, 368, 568, 780, 985],
  [64, 276, 475, 676, 881], [183, 401, 590, 793, 1009], [72, 265, 476, 695, 899], [195, 409, 592, 804, 1018]];   // llagas de cada hilada
function hiladas(ya, yb) {      // [abajo, arriba, i] (ejes de las juntas) de las hiladas que tocan [ya, yb], de abajo arriba
  const L = [];
  for (let k = Math.floor(ya / TILE) - 1; k <= Math.ceil(yb / TILE) + 1; k++) for (let i = 0; i < 14; i++) {
    const top = TILE * (k + 1 - BED[i] / 1024), bot = TILE * (k + 1 - (i < 13 ? BED[i + 1] : BED[0] + 1024) / 1024);
    if (top > ya + 1e-6 && bot < yb - 1e-6) L.push([bot, top, i]);
  }
  return L.sort((a, b) => a[0] - b[0]);
}
function llagas(i, xa, xb) { const L = []; for (let k = Math.floor(xa / TILE) - 1; k <= Math.ceil(xb / TILE); k++) for (const h of HEAD[i]) { const x = TILE * (k + h / 1024); if (x > xa + 1e-6 && x < xb - 1e-6) L.push(x); } return L.sort((a, b) => a - b); }
let _MORT = null;
function texMortero() {         // máscara de las juntas (para teñirlas de mortero de cal)
  return _MORT || (_MORT = lienzoTex(512, 512, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#fff';
    const seg = (x0, y0, x1, y1) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy); g.stroke(); } };
    g.lineWidth = 6.5; for (const b of BED) seg(0, b / 2, 512, b / 2);
    g.lineWidth = 5.5; for (let i = 0; i < 14; i++) { const a = BED[i] / 2, b = (i < 13 ? BED[i + 1] : BED[0] + 1024) / 2; for (const h of HEAD[i]) seg(h / 2, a, h / 2, b); }
  }, { srgb: false }));
}
// material de ladrillo: juntas de mortero de cal (más claras); con «capas», además la suciedad de la fachada y las grietas
function ladrilloMat(m, capas = null) {
  const tM = texMortero();
  m.onBeforeCompile = s => {
    s.uniforms.tMort = { value: tM }; s.uniforms.uLime = { value: new THREE.Color(0.47, 0.42, 0.33) };
    if (capas) { s.uniforms.tGrime = { value: capas.grime }; s.uniforms.tCrack = { value: capas.crack }; s.uniforms.uCr = { value: capas.rect }; }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tMort; uniform vec3 uLime;${capas ? ' uniform sampler2D tGrime, tCrack; uniform vec4 uCr;' : ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
        float sat = (mx - mn) / max(mx, 1e-4), l = dot(c, vec3(0.299, 0.587, 0.114));
        float k = texture2D(tMort, vMapUv).r * smoothstep(0.78, 0.45, sat) * 0.82;
        diffuseColor.rgb = mix(c, uLime * (0.62 + 2.4 * l), k);
        ${capas ? `vec2 F = vMapUv * ${TILE.toFixed(3)};
        diffuseColor.rgb *= texture2D(tGrime, vec2((F.x + 4.0) / 8.0, F.y / 7.0)).rgb;
        vec2 q = (F - uCr.xy) / uCr.zw;
        if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) { vec4 cr = texture2D(tCrack, q); diffuseColor.rgb = mix(diffuseColor.rgb, cr.rgb, cr.a); }` : ''} }`);
  };
  m.customProgramCacheKey = () => (capas ? 'ladrilloCapas' : 'ladrilloCal');
  return m;
}

// ================================================================== LA PIEZA
export function makeApuntalamiento(R, opts = {}) {
  const O = { plomada: false, ...opts };
  const G = new THREE.Group(); G.name = 'apuntalamiento';
  const add = (geo, mat, nombre) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (nombre) m.name = nombre; G.add(m); return m; };
  const caja = (w, h, d, mat, x, y, z, uvm = 1) => add(R.uvMundo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), uvm), mat);
  const MD = maderas();

  // ---------------------------------------------------------------- materiales
  const mRevoco = R.pbr('fachada', { color: 0xf0e6d4 });                 // recercados, imposta, cornisa
  const mPiedra = R.pbr('hormigon', { color: 0xe6dccb, normal: 0.6 });  // alféizares (piedra artificial)
  const mZocalo = R.pbr('fachada2', { color: 0xbab2a5 });                // zócalo de mortero, manchado
  const mLadP = ladrilloMat(R.pbr('ladrillo', {}));                      // mochetas, testeros, ladrillos caídos
  const mFondo = R.pbr('ladrillo', { color: 0x2c2522 });                 // la hoja de dentro (se ve por los huecos)
  const mCelLado = new THREE.MeshStandardMaterial({ color: 0x3e2c24, roughness: 1 });
  const mPint = new THREE.MeshStandardMaterial({ color: 0xe7e3d9, roughness: 0.52 });
  const mAcero = new THREE.MeshStandardMaterial({ color: 0xa7abae, metalness: 0.85, roughness: 0.4 });
  const mClavo = new THREE.MeshStandardMaterial({ color: 0x5d6064, metalness: 0.75, roughness: 0.45 });
  const madera = (seed) => [MD.lado.clone(), MD.testa.clone()].map(m => { m.color.setScalar(0.88 + hash(seed, 9) * 0.12); return m; });

  // ---------------------------------------------------------------- huecos de la fachada
  const ZX0 = -1.6, ZX1 = 1.6;                                           // zona dañada (en x)
  const camas = hiladas(0, 7).map(h => h[0]);
  const ZY0 = Math.min(...camas.filter(y => y >= 0.6)), ZY1 = Math.max(...camas.filter(y => y <= 3.62));
  const VB = { x0: 2.25, x1: 3.35, y0: 1.05, y1: 2.6 };                 // ventana de la planta baja (virotillo)
  const V1 = [{ x0: -3.5, x1: -2.4, y0: 4.35, y1: 6.25 }, { x0: 2.25, x1: 3.35, y0: 4.35, y1: 6.25 }];
  const PE = { x0: -3.7, x1: -2.2, y1: 2.65 };                           // persiana metálica (local cerrado)

  // ---------------------------------------------------------------- el paño que se sale: ladrillo a ladrillo
  const PANO = [[-1.0, 3.45], [1.05, 3.45], [1.46, 2.42], [0.42, 0.93], [-0.36, 0.93], [-1.43, 2.3]];
  const dentroPol = (x, y, P) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };
  const enPano = (x, y) => { const n = (vn(x * 3.1, y * 2.3, 0, 0, 41) - 0.5) * 0.12 * (1 - sm(3.2, 3.4, y)); return dentroPol(x + n, y, PANO); };
  const dEn = (x, y) => { const t = cl((y - 0.93) / 2.52), rx = (x - 0.04) / 1.55, ry = (y - 2.2) / 1.45; return 0.010 + 0.012 * t + 0.042 * Math.max(0, 1 - rx * rx - ry * ry) ** 1.6; };
  const dFu = (x, y) => 0.003 * sm(0, 0.3, Math.min(x - ZX0, ZX1 - x, y - ZY0, ZY1 - y));
  const filas = hiladas(ZY0, ZY1).filter(h => h[0] >= ZY0 - 1e-6 && h[1] <= ZY1 + 1e-6).map(([ya, yb, i]) => {
    const xs = [ZX0, ...llagas(i, ZX0, ZX1), ZX1];
    return xs.slice(0, -1).map((xa, k) => ({ xa, xb: xs[k + 1], ya, yb, cx: (xa + xs[k + 1]) / 2, cy: (ya + yb) / 2 }));
  });
  const celdas = filas.flat();
  celdas.forEach(c => { c.st = enPano(c.cx, c.cy) ? 1 : 0; });
  const busca = (x, y) => celdas.find(c => x >= c.xa && x < c.xb && y >= c.ya && y < c.yb);
  for (const [x, y] of [[-0.5, 3.4], [0.42, 3.4], [-0.38, 3.33], [1.28, 2.62]]) { const c = busca(x, y); if (c && c.st === 1) c.st = 2; }   // ladrillos caídos
  const Z = V(0, 0, 1), seg = [];
  filas.forEach((F, r) => F.forEach((c, k) => {
    const sobre = (G2) => (G2 || []).filter(n => n.xb > c.xa + 1e-4 && n.xa < c.xb - 1e-4);
    c.nb = { L: F[k - 1] ? [F[k - 1]] : [], R: F[k + 1] ? [F[k + 1]] : [], B: sobre(filas[r - 1]), T: sobre(filas[r + 1]) };
  }));
  for (const c of celdas) {
    if (c.st === 2) continue;
    const f = c.st === 1 ? dEn : dFu, e = 0.004, w = c.st === 1 ? 1 : sm(0, 0.3, Math.min(c.cx - ZX0, ZX1 - c.cx, c.cy - ZY0, ZY1 - c.cy));
    c.z = f(c.cx, c.cy) + (hash(c.cx * 91.3, c.cy * 47.1, 3) - 0.5) * (c.st === 1 ? 0.005 : 0.0008 * w);
    const enc = L => (L.some(n => n.st !== c.st) ? (c.st === 1 ? 0.0045 + 0.12 * c.z : 0.003) : 0);
    c.sL = enc(c.nb.L); c.sR = enc(c.nb.R); c.sB = enc(c.nb.B); c.sT = enc(c.nb.T);
    const gx = (f(c.cx + e, c.cy) - f(c.cx - e, c.cy)) / (2 * e), gy = (f(c.cx, c.cy + e) - f(c.cx, c.cy - e)) / (2 * e), j = c.st === 1 ? 0.02 : 0.003 * w;
    c.n = V(-gx + (hash(c.cx * 13.7, c.cy * 7.9, 4) - 0.5) * j, -gy + (hash(c.cx * 5.3, c.cy * 17.3, 5) - 0.5) * j, 1).normalize();
    if (c.st === 1) for (const [lado, L] of Object.entries(c.nb)) for (const n of L) if (n.st === 0) {   // tramos de grieta (para el lienzo)
      if (lado === 'L') seg.push([c.xa, c.ya, c.xa, c.yb]); else if (lado === 'R') seg.push([c.xb, c.ya, c.xb, c.yb]);
      else { const y = lado === 'B' ? c.ya : c.yb; seg.push([Math.max(c.xa, n.xa), y, Math.min(c.xb, n.xb), y]); }
    }
  }
  const ZB = -0.1;
  {   // geometría: caras de los ladrillos (grupo 0, textura de la fachada) y sus cantos (grupo 1)
    const P = [], N = [], U = [], IF = [], IS = [], q = new THREE.Quaternion(), ab = V(), ac = V();
    const quad = (vs, n, uv, I) => {
      const o = P.length / 3; for (const v of vs) P.push(v.x, v.y, v.z); for (let k = 0; k < 4; k++) N.push(n.x, n.y, n.z); U.push(...uv);
      ab.subVectors(vs[1], vs[0]).cross(ac.subVectors(vs[2], vs[0])).dot(n) >= 0 ? I.push(o, o + 1, o + 2, o, o + 2, o + 3) : I.push(o, o + 2, o + 1, o, o + 3, o + 2);
    };
    for (const c of celdas) {
      if (c.st === 2) continue;
      const xa = c.xa + c.sL, xb = c.xb - c.sR, ya = c.ya + c.sB, yb = c.yb - c.sT, ox = (xa + xb) / 2, oy = (ya + yb) / 2, hw = (xb - xa) / 2, hh = (yb - ya) / 2;
      q.setFromUnitVectors(Z, c.n);
      const F = (sx, sy) => V(sx * hw, sy * hh, 0).applyQuaternion(q).add(V(ox, oy, c.z)), B = (sx, sy) => V(ox + sx * hw, oy + sy * hh, ZB);
      const f00 = F(-1, -1), f10 = F(1, -1), f11 = F(1, 1), f01 = F(-1, 1);
      quad([f00, f10, f11, f01], c.n, [xa, ya, xb, ya, xb, yb, xa, yb].map(v => v / TILE), IF);
      for (const [vs, n] of [[[f00, f01, B(-1, 1), B(-1, -1)], V(-1, 0, 0)], [[f11, f10, B(1, -1), B(1, 1)], V(1, 0, 0)], [[f10, f00, B(-1, -1), B(1, -1)], V(0, -1, 0)], [[f01, f11, B(1, 1), B(-1, 1)], V(0, 1, 0)]])
        quad(vs, n, [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], IS);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex([...IF, ...IS]); g.addGroup(0, IF.length, 0); g.addGroup(IF.length, IS.length, 1);
    var geoPano = g;
  }
  // frente del muro (z) en (x, y): para apoyar las sopandas, los herrajes y la plomada
  const frente = (x, y) => {
    if (x >= ZX0 && x <= ZX1 && y >= ZY0 && y <= ZY1) { const c = busca(x, y); return c && c.st !== 2 ? c.z + Math.abs(c.n.x) * 0.11 + Math.abs(c.n.y) * 0.04 : 0; }
    if (y < 0.58 && !(x > PE.x0 && x < PE.x1)) return y < 0.55 ? 0.015 : 0.022;
    return 0;
  };

  // ---------------------------------------------------------------- lienzos de la fachada: suciedad (toda) y grietas (zona)
  const OX0 = ZX0 - 0.16, OX1 = ZX1 + 0.16, OY0 = ZY0 - 0.14, OY1 = ZY1 + 0.14, S = 640;
  const CW = Math.round((OX1 - OX0) * S), CH = Math.round((OY1 - OY0) * S), PX = x => (x - OX0) * S, PY = y => (OY1 - y) * S;
  const cursosTodos = hiladas(0, 7);
  const caminoJuntas = (x, y, dx, dy, n, sd) => {    // grieta escalonada por las juntas: sube/baja una hilada por la llaga y sigue por el tendel
    const pts = []; let ci = cursosTodos.findIndex(h => y >= h[0] && y < h[1]); if (ci < 0) return pts;
    let yy = dy > 0 ? cursosTodos[ci][0] : cursosTodos[ci][1], xx = x; pts.push([xx, yy]);
    for (let k = 0; k < n; k++) {
      const h = cursosTodos[ci]; if (!h) break;
      const L = llagas(h[2], xx - 0.45, xx + 0.45); if (!L.length) break;
      const pref = xx + dx * (0.05 + hash(k, sd, 2) * 0.12);
      const hx = L.reduce((a, b) => (Math.abs(b - pref) < Math.abs(a - pref) ? b : a));
      pts.push([hx, yy]); yy = dy > 0 ? h[1] : h[0]; pts.push([hx, yy]); xx = hx; ci += dy > 0 ? 1 : -1;
    }
    return pts;
  };
  const rotaJ = (pts, a, sd) => {                    // subdivide y tiembla un poco (bordes de grieta irregulares)
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 0.012)), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1);
      for (let k = 0; k < n; k++) { const t = k / n, j = (hash(i * 31 + k, sd, 7) - 0.5) * a * (k ? 1 : 0); out.push([mix(x0, x1, t) + nx * j, mix(y0, y1, t) + ny * j]); }
    }
    out.push(pts[pts.length - 1]); return out;
  };
  const trazaVar = (g, pts, w, col, sd) => {        // trazo de ancho variable (bordes de la grieta rotos)
    g.strokeStyle = col; g.lineJoin = g.lineCap = 'round';
    for (let k = 0; k < pts.length - 1; k++) { g.beginPath(); g.moveTo(PX(pts[k][0]), PY(pts[k][1])); g.lineTo(PX(pts[k + 1][0]), PY(pts[k + 1][1])); g.lineWidth = w(pts[k][0], pts[k][1]) * (0.7 + 0.6 * vn(k * 0.7, sd, 0, 0, 77)) * S; g.stroke(); }
  };
  const traza = (g, pts, w, col) => { if (pts.length < 2) return; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(PX(x), PY(y)) : g.moveTo(PX(x), PY(y)))); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
  const tCrack = lienzoTex(CW, CH, g => {
    g.clearRect(0, 0, CW, CH);
    // borde del paño: mortero desconchado y polvo claro, con el hueco oscuro en medio
    for (const [x0, y0, x1, y1] of seg) traza(g, rotaJ([[x0, y0], [x1, y1]], 0.005, x0 * 97 + y0 * 31), 0.034 * S, 'rgba(40,30,24,0.2)');
    for (const [x0, y0, x1, y1] of seg) traza(g, rotaJ([[x0, y0], [x1, y1]], 0.004, x0 * 41 + y0 * 37), 0.019 * S, 'rgba(196,182,160,0.28)');
    for (const [x0, y0, x1, y1] of seg) for (let k = 0; k < 5; k++) if (hash(x0 * 7 + k, y0 * 13, 9) < 0.5) {      // bordes desconchados
      const t = hash(x0 * 3 + k, y0 * 5, 10), x = mix(x0, x1, t), y = mix(y0, y1, t);
      g.fillStyle = 'rgba(32,24,19,0.7)'; g.beginPath(); g.ellipse(PX(x), PY(y), (0.005 + hash(k, x0, 11) * 0.012) * S, (0.004 + hash(k, y0, 12) * 0.007) * S, hash(k, x0, 13) * 3, 0, 6.283); g.fill();
    }
    const anchoG = (x, y) => 0.013 + 0.6 * dEn(x, y);   // hueco + bordes rotos; se abre más donde el paño sale más
    for (const [x0, y0, x1, y1] of seg) trazaVar(g, rotaJ([[x0, y0], [x1, y1]], 0.0025, x0 * 53 + y0 * 71), (x, y) => anchoG(x, y) + 0.01, 'rgba(38,28,22,0.5)', x0 * 13 + y0 * 7);
    for (const [x0, y0, x1, y1] of seg) trazaVar(g, rotaJ([[x0, y0], [x1, y1]], 0.0025, x0 * 53 + y0 * 71), anchoG, 'rgba(11,8,6,0.96)', x0 * 31 + y0 * 17);
    // grietas finas que siguen por las juntas desde las esquinas del paño
    const finas = [[-1.0, 3.47, -1, 1, 4, 1], [1.05, 3.47, 1, 1, 4, 2], [1.47, 2.4, 1, -1, 5, 3], [-1.44, 2.3, -1, -1, 9, 4], [0.38, 0.93, 1, -1, 4, 5], [-0.3, 0.93, -1, -1, 4, 6], [0.3, 2.0, 1, 1, 8, 7], [-0.5, 1.7, -1, 1, 7, 8]];
    for (const [x, y, dx, dy, n, sd] of finas) { const P = rotaJ(caminoJuntas(x, y, dx, dy, n, sd), 0.0015, sd); traza(g, P, 0.006 * S, 'rgba(50,38,30,0.3)'); traza(g, P, 0.0027 * S, 'rgba(18,13,10,0.88)'); }
    // dos grietas en diagonal que parten ladrillos
    for (const [x0, y0, x1, y1, sd] of [[-0.95, 1.62, -1.52, 0.68, 21], [1.18, 2.95, 1.57, 3.58, 22], [0.62, 1.05, 0.98, 0.66, 23]]) {
      const P = []; for (let k = 0; k <= 40; k++) { const t = k / 40; P.push([mix(x0, x1, t) + (vn(t * 9, sd, 0, 0, sd) - 0.5) * 0.05, mix(y0, y1, t) + (hash(k, sd, 3) - 0.5) * 0.004]); }
      traza(g, P, 0.007 * S, 'rgba(60,45,35,0.3)'); traza(g, P, 0.0034 * S, 'rgba(14,10,8,0.9)');
    }
    // polvo de ladrillo que ha caído por la fachada bajo los huecos
    for (const c of celdas.filter(c => c.st === 2)) {
      const gr = g.createLinearGradient(0, PY(c.ya), 0, PY(c.ya - 0.6)); gr.addColorStop(0, 'rgba(176,128,104,0.35)'); gr.addColorStop(1, 'rgba(176,128,104,0)');
      g.fillStyle = gr; g.fillRect(PX(c.xa + 0.02), PY(c.ya), (c.xb - c.xa - 0.04) * S, 0.6 * S);
    }
  }, { rep: false });
  const nV = [...V1, VB];
  const tGrime = (() => {
    const W = 512, H = 448, C = new Float32Array(W * H * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = -4 + (x + 0.5) / 64, Y = 7 - (y + 0.5) / 64, i = (y * W + x) * 3;
      let v = 0.95 + 0.16 * (fbm(X * 1.3 + 9, Y * 1.3, 4, 0, 0, 21) - 0.5) + 0.06 * (fbm(X * 7, Y * 7, 2, 0, 0, 24) - 0.5);
      v *= 1 - 0.2 * (1 - sm(0.58, 0.9 + 0.35 * fbm(X * 2.2, 0.5, 3, 0, 0, 22), Y));                  // humedad sobre el zócalo
      v *= 1 - 0.16 * sm(5.9, 6.72, Y);                                                                // hollín bajo la cornisa
      for (const w of nV) if (X > w.x0 - 0.12 && X < w.x1 + 0.12 && Y < w.y0 - 0.07) {                // churretes bajo los alféizares
        const s = fbm(X * 16, 0.3, 2, 0, 0, 23), L = 0.3 + 1.3 * s; v *= 1 - 0.18 * (1 - sm(0, L, w.y0 - 0.07 - Y)) * sm(0.35, 0.7, s);
      }
      if (Y < 3.72) { const s = fbm(X * 11, 0.7, 2, 0, 0, 25); v *= 1 - 0.1 * (1 - sm(0, 0.5 + s, 3.72 - Y)) * sm(0.4, 0.75, s); }   // bajo la imposta
      C[i] = cl(v); C[i + 1] = cl(v * 0.985); C[i + 2] = cl(v * 0.965);
    }
    return arrTex(C, W, H, { srgb: false, rep: false });
  })();
  const mLad = ladrilloMat(R.pbr('ladrillo', { normal: 1.15 }), { grime: tGrime, crack: tCrack, rect: new THREE.Vector4(OX0, OY0, OX1 - OX0, OY1 - OY0) });

  // ---------------------------------------------------------------- el muro: lienzo de ladrillo con sus huecos
  const sh = new THREE.Shape([[-4, 0], [PE.x0, 0], [PE.x0, PE.y1], [PE.x1, PE.y1], [PE.x1, 0], [4, 0], [4, 7], [-4, 7]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hueco = (x0, y0, x1, y1) => sh.holes.push(new THREE.Path([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)]));
  hueco(ZX0, ZY0, ZX1, ZY1); for (const w of nV) hueco(w.x0, w.y0, w.x1, w.y1);
  const gMuro = new THREE.ShapeGeometry(sh); { const uv = gMuro.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE); }
  add(gMuro, mLad, 'muro');
  add(geoPano, [mLad, mCelLado], 'pañoAbombado');
  add(R.uvMundo(new THREE.PlaneGeometry(ZX1 - ZX0 + 0.02, ZY1 - ZY0 + 0.02).translate(0, (ZY0 + ZY1) / 2, ZB - 0.002), 1), mFondo);
  for (const s of [-1, 1]) add(R.uvMundo(new THREE.PlaneGeometry(0.45, 7).rotateY(s * Math.PI / 2).translate(s * 4, 3.5, -0.225), 1), mLadP);   // testeros del muro
  // zócalo, imposta y cornisa
  for (const [x0, x1] of [[-4, PE.x0], [PE.x1, 4]]) { caja(x1 - x0, 0.55, 0.045, mZocalo, (x0 + x1) / 2, 0.275, -0.0075, 1.2); caja(x1 - x0, 0.03, 0.052, mRevoco, (x0 + x1) / 2, 0.565, -0.004, 1.2); }
  caja(8.02, 0.14, 0.06, mRevoco, 0, 3.79, 0.01, 1.5); caja(8.02, 0.025, 0.075, mRevoco, 0, 3.8725, 0.0175, 1.5);
  {
    const pr = [[0, 6.7], [0.035, 6.7], [0.035, 6.74], [0.06, 6.755], [0.09, 6.79], [0.12, 6.84], [0.15, 6.875], [0.19, 6.9], [0.24, 6.912], [0.27, 6.915], [0.27, 6.955], [0.29, 6.96], [0.29, 7.0], [0, 7.0]];
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pr.map(([z, y]) => new THREE.Vector2(z, y))), { depth: 8.04, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); g.translate(4.02, 0, 0); add(R.uvMundo(g, 1.5), mRevoco, 'cornisa');
  }

  // ---------------------------------------------------------------- ventanas: mochetas, recercado, alféizar, carpintería y cristal
  const tInt = lienzoTex(256, 512, g => {      // lo que se ve detrás del cristal: penumbra y visillos
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0d0f11'); gr.addColorStop(1, '#16171a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    for (const [x0, x1] of [[0, 84], [176, 256]]) for (let x = x0; x < x1; x++) { const k = 0.5 + 0.5 * Math.sin(x * 0.42) * Math.sin(x * 0.11 + 1), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, `rgba(${150 + 40 * k | 0},${146 + 38 * k | 0},${136 + 34 * k | 0},0.55)`); gr.addColorStop(1, `rgba(${90 + 30 * k | 0},${88 + 28 * k | 0},${82 + 24 * k | 0},0.5)`); g.fillStyle = gr; g.fillRect(x, 0, 1, 512); }
  }, { rep: false });
  const mCristal = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tInt, roughness: 0.04, metalness: 0, ior: 1.52, specularIntensity: 1 });
  const ventana = (w, D = 0.16) => {
    const { x0, x1, y0, y1 } = w, cx = (x0 + x1) / 2, W = x1 - x0, H = y1 - y0;
    add(R.uvMundo(new THREE.PlaneGeometry(D, H).rotateY(Math.PI / 2).translate(x0, (y0 + y1) / 2, -D / 2), 1.5), mRevoco);   // mochetas
    add(R.uvMundo(new THREE.PlaneGeometry(D, H).rotateY(-Math.PI / 2).translate(x1, (y0 + y1) / 2, -D / 2), 1.5), mRevoco);
    add(R.uvMundo(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2).translate(cx, y1, -D / 2), 1.5), mRevoco);           // techo del hueco
    for (const s of [-1, 1]) caja(0.11, H + 0.02, 0.016, mRevoco, s < 0 ? x0 - 0.055 : x1 + 0.055, (y0 + y1) / 2 + 0.01, 0.003, 1.5);   // recercado
    caja(W + 0.22, 0.17, 0.02, mRevoco, cx, y1 + 0.085, 0.005, 1.5);
    caja(W + 0.3, 0.065, D + 0.055, mPiedra, cx, y0 - 0.0325, (0.055 - D) / 2, 1);                                         // alféizar
    caja(W + 0.3, 0.012, 0.012, mPiedra, cx, y0 - 0.07, 0.048, 1);                                                          // goterón
    // carpintería: marco, dos hojas con junquillos (tres vidrios cada una)
    const piezas = [], zf = -D - 0.032, b = (pw, ph, pd, x, y, z) => piezas.push(new THREE.BoxGeometry(pw, ph, pd).translate(x, y, z));
    b(0.055, H, 0.065, x0 + 0.0275, (y0 + y1) / 2, -D - 0.0325); b(0.055, H, 0.065, x1 - 0.0275, (y0 + y1) / 2, -D - 0.0325);
    b(W, 0.055, 0.065, cx, y1 - 0.0275, -D - 0.0325); b(W, 0.06, 0.065, cx, y0 + 0.03, -D - 0.0325);
    const ix0 = x0 + 0.055, ix1 = x1 - 0.055, iy0 = y0 + 0.06, iy1 = y1 - 0.055, hw = (ix1 - ix0) / 2;
    for (const hx of [ix0, ix0 + hw]) {
      b(0.05, iy1 - iy0, 0.05, hx + 0.025, (iy0 + iy1) / 2, zf + 0.012); b(0.05, iy1 - iy0, 0.05, hx + hw - 0.025, (iy0 + iy1) / 2, zf + 0.012);
      b(hw - 0.1, 0.05, 0.05, hx + hw / 2, iy1 - 0.025, zf + 0.012); b(hw - 0.1, 0.075, 0.05, hx + hw / 2, iy0 + 0.0375, zf + 0.012);
      for (let k = 1; k < 3; k++) b(hw - 0.1, 0.022, 0.03, hx + hw / 2, mix(iy0 + 0.075, iy1 - 0.05, k / 3), zf + 0.016);
    }
    add(mergeGeometries(piezas), mPint, 'carpinteria');
    const vg = new THREE.PlaneGeometry(ix1 - ix0, iy1 - iy0).translate((ix0 + ix1) / 2, (iy0 + iy1) / 2, zf);
    add(vg, mCristal, 'cristal');
  };
  nV.forEach(w => ventana(w));

  // ---------------------------------------------------------------- persiana metálica (local cerrado) en x ≈ −3
  {
    const W = PE.x1 - PE.x0, cx = (PE.x0 + PE.x1) / 2, H = PE.y1, D = 0.12;
    add(R.uvMundo(new THREE.PlaneGeometry(D, H).rotateY(Math.PI / 2).translate(PE.x0, H / 2, -D / 2), 1), mLadP);
    add(R.uvMundo(new THREE.PlaneGeometry(D, H).rotateY(-Math.PI / 2).translate(PE.x1, H / 2, -D / 2), 1), mLadP);
    caja(W + 0.24, 0.2, D + 0.016, mRevoco, cx, H + 0.1, -D / 2 + 0.008, 1.5);                       // dintel
    const tP = lienzoTex(256, 512, g => {     // chapa lacada gris, sucia abajo, churretes y algo de óxido
      g.fillStyle = '#9aa0a3'; g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 70; i++) { const x = hash(i, 1, 31) * 256, w = 2 + hash(i, 2, 31) * 10, l = 60 + hash(i, 3, 31) * 300; const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(70,66,60,0.16)'); gr.addColorStop(1, 'rgba(70,66,60,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, l); }
      const gb = g.createLinearGradient(0, 360, 0, 512); gb.addColorStop(0, 'rgba(60,55,48,0)'); gb.addColorStop(1, 'rgba(60,55,48,0.45)'); g.fillStyle = gb; g.fillRect(0, 360, 256, 152);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${120 + hash(i, 4, 32) * 30 | 0},70,40,${0.15 + hash(i, 5, 32) * 0.25})`; g.beginPath(); g.ellipse(hash(i, 6, 32) * 256, 470 + hash(i, 7, 32) * 42, 2 + hash(i, 8, 32) * 7, 1 + hash(i, 9, 32) * 4, 0, 0, 6.283); g.fill(); }
    }, { rep: false });
    const mP = new THREE.MeshStandardMaterial({ map: tP, metalness: 0.2, roughness: 0.58 });
    const pg = new THREE.PlaneGeometry(W - 0.05, H - 0.06, 1, 34 * 8), p = pg.attributes.position, LA = (H - 0.06) / 34;
    for (let i = 0; i < p.count; i++) { const s = ((p.getY(i) + (H - 0.06) / 2) % LA) / LA; p.setZ(i, 0.009 * Math.pow(Math.sin(Math.PI * cl(s * 1.08 - 0.04)), 0.7)); }
    pg.computeVertexNormals(); pg.translate(cx, (H - 0.06) / 2 + 0.06, -0.085); add(pg, mP, 'persiana');
    caja(W - 0.05, 0.06, 0.03, mP, cx, 0.03, -0.07, 1);                                                    // lama final
    for (const s of [-1, 1]) {
      caja(0.045, H, 0.05, mAcero, cx + s * (W / 2 - 0.0225), H / 2, -0.085, 1);                         // guías
      const cer = add(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 16).rotateX(Math.PI / 2).translate(cx + s * 0.38, 0.03, -0.049), mClavo);
      cer.castShadow = false;
    }
  }

  // ---------------------------------------------------------------- APUNTALAMIENTO INCLINADO: sopandas, durmientes, tacos, cuñas, estacas
  const ANG = (55 * Math.PI) / 180, ca = Math.cos(ANG), sa = Math.sin(ANG), dir = V(0, sa, -ca);   // del pie a la cabeza del puntal
  const XS = [-1.2, 0, 1.2], YT = 2.42, YD = 0.075;
  const strutTop = [], strutBottom = [], sopandaLocal = [], durmienteLocal = [], sopandas = [], durmientes = [], clavos = [], herrajes = [];
  const clavo = (x, y, z, n) => { const g = new THREE.CylinderGeometry(0.0048, 0.0048, 0.003, 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n)); g.translate(x + n.x * 0.0015, y + n.y * 0.0015, z + n.z * 0.0015); clavos.push(g); };
  const tornillo = (x, y, z, n) => { const g = new THREE.CylinderGeometry(0.0075, 0.0075, 0.005, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n)); g.translate(x + n.x * 0.0025, y + n.y * 0.0025, z + n.z * 0.0025); herrajes.push(g); };
  const pieza = (geo, eje, seed, mats, nombre) => add(maderaGeo(geo, eje, seed), mats || [MD.lado, MD.testa], nombre);
  XS.forEach((xs, i) => {
    // sopanda: tablón vertical que apoya en lo más salido del muro (el paño abombado)
    let zb = 0; for (let y = 0.2; y <= 3.6; y += 0.015) for (let x = xs - 0.1; x <= xs + 0.1; x += 0.02) zb = Math.max(zb, frente(x, y));
    zb += 0.002;
    const zf = zb + 0.075, sop = pieza(new RoundedBoxGeometry(0.2, 3.4, 0.075, 2, 0.004).translate(xs, 1.9, zb + 0.0375), 'y', 10 + i, madera(10 + i), `sopanda${i}`);
    sopandas.push(sop); sopandaLocal.push(V(xs, 1.9, zb + 0.0375));
    // cuñas entre la sopanda y el muro donde queda hueco (abajo y arriba)
    for (const [ya, yb, up] of [[0.24, 0.5, 1], [3.3, 3.56, -1]]) {
      let zw = 0; for (let y = ya; y <= yb; y += 0.01) for (let x = xs - 0.08; x <= xs + 0.08; x += 0.04) zw = Math.max(zw, frente(x, y));
      const gap = zb - zw; if (gap < 0.008) continue;
      const t0 = gap - 0.001, t1 = Math.min(0.006, t0 * 0.3), L = yb - ya, y0 = up > 0 ? ya : yb;
      const pts = up > 0 ? [[zw, y0], [zw + t0, y0], [zw + t1, y0 + L], [zw, y0 + L]] : [[zw, y0 - L], [zw + t1, y0 - L], [zw + t0, y0], [zw, y0]];
      pieza(prismaZY(pts, 0.16, xs + (hash(i, 3) - 0.5) * 0.02), 'y', 20 + i);
    }
    // escuadras de acero (sopanda al muro) con sus tirafondos
    for (const [y, s] of [[0.7, i % 2 ? 1 : -1], [3.28, i % 2 ? -1 : 1]]) {
      const xw = xs + s * 0.135, zw = frente(xw, y), xe = xs + s * 0.102, lz = zf - 0.02 - zw;
      herrajes.push(new THREE.BoxGeometry(0.004, 0.05, lz).translate(xe, y, zw + lz / 2), new THREE.BoxGeometry(0.066, 0.05, 0.004).translate(xs + s * 0.135, y, zw + 0.002));
      tornillo(xs + s * 0.15, y, zw + 0.004, V(0, 0, 1)); tornillo(xe + s * 0.002, y, zf - 0.04, V(s, 0, 0));
    }
    // taco en cuña ENCIMA de la cabeza del puntal: su cara de abajo es perpendicular al puntal (la placa apoya plana);
    // el puntal empuja hacia arriba y hacia el muro, así que el taco va encima (lo que impide que la cabeza suba)
    const T = V(xs, YT, zf + 0.075);
    const yA = YT + (ca / sa) * (zf - T.z), zO = T.z + 0.085 * sa, yO = YT + 0.085 * ca;
    pieza(prismaZY([[zf, yA], [zO, yO], [zO, YT + 0.115], [zf, YT + 0.115]], 0.18, xs), 'x', 30 + i, null, `taco${i}`);
    for (const dx of [-0.05, 0, 0.05]) clavo(xs + dx, YT + 0.085, zO, V(0, 0, 1));
    clavo(xs - 0.04, YT + 0.115, zf + 0.04, V(0, 1, 0)); clavo(xs + 0.04, YT + 0.115, zf + 0.09, V(0, 1, 0));
    // durmiente en la acera, perpendicular al muro
    const dur = pieza(new RoundedBoxGeometry(0.2, 0.075, 2.4, 2, 0.004).translate(xs, YD / 2, 1.3), 'z', 40 + i, madera(40 + i), `durmiente${i}`);
    durmientes.push(dur); durmienteLocal.push(V(xs, YD / 2, 1.3));
    // pie del puntal: calzo en cuña (cara perpendicular al puntal) y taco de tope detrás, clavados al durmiente
    const L = (YT - (YD + 0.012 + 0.085 * ca)) / sa, B = T.clone().addScaledVector(dir, -L);
    const zi = B.z - 0.085 * sa, ze = B.z + 0.085 * sa;
    pieza(prismaZY([[zi, YD], [ze + 0.04, YD], [ze + 0.04, B.y + 0.085 * ca], [ze, B.y + 0.085 * ca], [zi, B.y - 0.085 * ca]], 0.18, xs), 'z', 50 + i, null, `calzo${i}`);
    pieza(new THREE.BoxGeometry(0.18, 0.07, 0.075).translate(xs, YD + 0.035, ze + 0.04 + 0.0375), 'x', 60 + i, null, `tope${i}`);
    for (const dx of [-0.06, 0.06]) { clavo(xs + dx, B.y + 0.085 * ca, ze + 0.02, V(0, 1, 0)); clavo(xs + dx * 0.8, YD + 0.07, ze + 0.077, V(0, 1, 0)); }
    strutTop.push(T); strutBottom.push(B);
    // al final, la estaca clavada y dos cuñas encontradas entre ella y la testa del durmiente
    const zE = 2.5 + 0.056;
    const eg = new THREE.BoxGeometry(0.07, 0.36, 0.07, 2, 1, 2); { const p = eg.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0.17) { const r = Math.hypot(p.getX(k), p.getZ(k)); p.setY(k, p.getY(k) - (r > 0.03 ? 0.008 : 0) + (hash(k, i, 5) - 0.5) * 0.004); p.setX(k, p.getX(k) * 1.04); p.setZ(k, p.getZ(k) * 1.04); } eg.computeVertexNormals(); }
    const est = pieza(eg, 'y', 173 + i * 7, null, `estaca${i}`);
    est.position.set(xs + (hash(i, 6) - 0.5) * 0.03, 0.12, zE + 0.035); est.rotation.set(0.035, 0, -0.02 + hash(i, 7) * 0.04);
    const xa = xs - 0.15, xb = xs + 0.11, sl = x => 2.5 + 0.043 + ((x - xa) / (xb - xa)) * (0.012 - 0.043);
    pieza(prismaXZ([[xa, 2.5], [xb, 2.5], [xb, sl(xb)], [xa, sl(xa)]], 0.062, 0.0), 'x', 80 + i, null, `cuna${i}a`);
    pieza(prismaXZ([[xa + 0.05, sl(xa + 0.05)], [xb + 0.07, sl(xb + 0.07)], [xb + 0.07, zE], [xa + 0.05, zE]], 0.062, 0.0), 'x', 90 + i, null, `cuna${i}b`);
  });
  add(mergeGeometries(herrajes), mAcero, 'herrajes');

  // ---------------------------------------------------------------- VIROTILLO en la ventana de la planta baja (tablón abajo y arriba)
  const vx = (VB.x0 + VB.x1) / 2, vz = -0.075, tw = VB.x1 - VB.x0 - 0.012;
  pieza(new THREE.BoxGeometry(tw, 0.035, 0.14).translate(vx, VB.y0 + 0.0175, -0.08), 'x', 100, null, 'virotilloTablonAbajo');
  pieza(new THREE.BoxGeometry(tw, 0.035, 0.14).translate(vx, VB.y1 - 0.0175, -0.08), 'x', 101, null, 'virotilloTablonArriba');
  const vy0 = VB.y0 + 0.035 + 0.04, vy1 = VB.y1 - 0.035, vL = vy1 - vy0;
  {     // dos cuñas encontradas bajo el pie del virotillo (se meten de lados opuestos)
    const y0 = VB.y0 + 0.035, a = vx - 0.12, b = vx + 0.1, sl = x => y0 + mix(0.032, 0.008, (x - a) / (b - a)), a2 = a + 0.04, b2 = b + 0.06;
    pieza(prismaXY([[a, y0], [b, y0], [b, sl(b)], [a, sl(a)]], 0.08, vz), 'x', 102, null, 'virotilloCuna1');
    pieza(prismaXY([[a2, sl(a2)], [b2, sl(b2)], [b2, y0 + 0.04], [a2, y0 + 0.04]], 0.08, vz), 'x', 103, null, 'virotilloCuna2');
  }
  const virotillo = add(troncoGeo(0.05, vL, 13).translate(vx, (vy0 + vy1) / 2, vz), [MD.rollizo.clone(), MD.rollizoTesta, MD.rollizoTesta], 'virotillo');

  // ---------------------------------------------------------------- POSTE y ROLLIZO acopiados en la acera, sobre dos tacos
  const XT = [3.25, 4.45], apoya = (g, y) => { const p = g.attributes.position; let m = 1e9; for (let i = 0; i < p.count; i++) if (XT.some(x => Math.abs(p.getX(i) - x) < 0.07)) m = Math.min(m, p.getY(i)); return g.translate(0, y - m, 0); };
  for (const x of XT) pieza(new THREE.BoxGeometry(0.09, 0.09, 0.8).translate(x, 0.045, 1.45), 'z', 110 + x * 10);
  const poste = add(apoya(troncoGeo(0.08, 4.0, 17).rotateZ(Math.PI / 2).rotateY(0.015).translate(3.85, 0, 1.25), 0.09), [MD.rollizo.clone(), MD.rollizoTesta, MD.rollizoTesta], 'poste');
  const rollizo = add(apoya(troncoGeo(0.07, 1.6, 19).rotateZ(Math.PI / 2).rotateY(-0.03).translate(3.85, 0, 1.64), 0.09), [MD.rollizo.clone(), MD.rollizoTesta, MD.rollizoTesta], 'rollizo');
  for (const [x, z, s] of [[3.25, 1.155, 1], [4.45, 1.155, 1], [3.25, 1.735, -1], [4.45, 1.735, -1]]) pieza(prismaZY(s > 0 ? [[z - 0.03, 0.09], [z + 0.03, 0.09], [z - 0.03, 0.125]] : [[z - 0.03, 0.09], [z + 0.03, 0.09], [z + 0.03, 0.125]], 0.07, x), 'x', 120 + x + z);   // calces

  // ---------------------------------------------------------------- escombro: ladrillos caídos, cascotes y polvo en la acera
  {
    const rect = [70 / 1024, 1 - 372 / 1024, 262 / 1024, 1 - 309 / 1024];       // un ladrillo de la textura (hilada 4)
    const geos = [];
    const ladrillo = (L, x, z, ry, rot, sd) => {
      const g = new THREE.BoxGeometry(L, 0.065, 0.105, 3, 1, 1), p = g.attributes.position, uv = g.attributes.uv;
      for (let k = 0; k < p.count; k++) { if (p.getX(k) > L / 2 - 1e-4 && sd >= 0) { p.setX(k, p.getX(k) + (hash(k, sd, 1) - 0.5) * 0.03); p.setY(k, p.getY(k) * (0.8 + hash(k, sd, 2) * 0.3)); } uv.setXY(k, mix(rect[0], rect[2], uv.getX(k)), mix(rect[1], rect[3], uv.getY(k))); }
      g.computeVertexNormals(); g.rotateX(rot); g.rotateY(ry); g.translate(x, rot ? 0.0525 : 0.0325, z); geos.push(g);
    };
    ladrillo(0.2, -0.55, 0.42, 0.5, 0, -1); ladrillo(0.12, 0.42, 0.62, -0.9, 0, 3); ladrillo(0.09, 0.62, 0.48, 1.9, Math.PI / 2, 4); ladrillo(0.13, -0.3, 0.75, 2.6, 0, 5);
    add(mergeGeometries(geos), mLadP, 'ladrillosCaidos');
    const cas = [];
    for (let k = 0; k < 46; k++) {
      let x = -1.0 + hash(k, 1, 41) * 2.0, z = 0.04 + hash(k, 2, 41) ** 1.6 * 0.9; if (Math.abs(x) < 0.13 && z > 0.08) x += 0.3;
      const s = 0.006 + hash(k, 3, 41) ** 2 * 0.028, g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) * (0.7 + hash(j, k, 4) * 0.6), p.getY(j) * (0.5 + hash(j, k, 5) * 0.3), p.getZ(j) * (0.7 + hash(j, k, 6) * 0.6));
      g.scale(s, s, s); g.rotateY(hash(k, 7, 41) * 6.3); g.translate(x, s * 0.35, z); g.computeVertexNormals();
      const col = hash(k, 8, 41) < 0.6 ? [0.42, 0.2, 0.13] : hash(k, 9, 41) < 0.6 ? [0.6, 0.57, 0.5] : [0.3, 0.24, 0.2], C = [];
      for (let j = 0; j < p.count; j++) C.push(col[0], col[1], col[2]);
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); cas.push(g);
    }
    add(mergeGeometries(cas), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'cascotes');
    // polvo (lienzo con transparencia) junto al muro, bajo el paño
    const tPolvo = lienzoTex(512, 160, g => {
      g.clearRect(0, 0, 512, 160);
      const im = g.getImageData(0, 0, 512, 160), d = im.data;
      for (let y = 0; y < 160; y++) for (let x = 0; x < 512; x++) {
        const X = -2 + (x / 512) * 4, Zc = (y / 160) * 1.0, i = (y * 512 + x) * 4;
        const base = Math.exp(-Zc / 0.22) * sm(1.55, 0.6, Math.abs(X - 0.05)), n = fbm(X * 5, Zc * 5, 4, 0, 0, 51), gr = hash(x, y, 52);
        const a = cl(base * (0.35 + 0.9 * n) - 0.05) * 0.75 + (gr > 0.985 ? 0.4 * base : 0);
        d[i] = 178 + 20 * n; d[i + 1] = 146 + 14 * n; d[i + 2] = 124 + 10 * n; d[i + 3] = a * 255;
      }
      g.putImageData(im, 0, 0);
    }, { rep: false });
    const calco = (map, o = {}) => new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -1, ...o });
    const pp = add(new THREE.PlaneGeometry(4, 1).rotateX(-Math.PI / 2).translate(0, 0.002, 0.5), calco(tPolvo), 'polvo'); pp.castShadow = false;
    // tierra alrededor de cada estaca (se levantó la baldosa)
    const tTierra = lienzoTex(128, 128, g => {
      g.clearRect(0, 0, 128, 128);
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, r = 30 + hash(k, 1, 61) * 22; g.fillStyle = `rgba(${44 + hash(k, 2, 61) * 20 | 0},${34 + hash(k, 3, 61) * 14 | 0},${26 + hash(k, 4, 61) * 10 | 0},0.9)`; g.beginPath(); g.ellipse(64 + Math.cos(a) * r * 0.45, 64 + Math.sin(a) * r * 0.45, r * 0.55, r * 0.35, a, 0, 6.283); g.fill(); }
      for (let k = 0; k < 60; k++) { const v = hash(k, 5, 61); g.fillStyle = `rgba(${80 + v * 70 | 0},${70 + v * 62 | 0},${60 + v * 54 | 0},0.9)`; g.fillRect(20 + hash(k, 8, 61) * 88, 20 + hash(k, 9, 61) * 88, 1 + hash(k, 10, 61) * 4, 1 + hash(k, 11, 61) * 3); }
    }, { rep: false });
    XS.forEach(xs => { const t = add(new THREE.PlaneGeometry(0.2, 0.2).rotateX(-Math.PI / 2).translate(xs, 0.0025, 2.59), calco(tTierra)); t.castShadow = false; });
    // sombra de contacto (oclusión) bajo lo que apoya en la acera
    const tAO = lienzoTex(64, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.fillRect(12, 12, 40, 40); }, { rep: false, srgb: false });   // alphaMap: canal verde
    const mAO = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: tAO, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -1 });
    const ao = (x, z, w, d, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, d * 1.6).rotateX(-Math.PI / 2).rotateY(ry).translate(x, 0.0015, z), mAO); m.receiveShadow = false; m.renderOrder = -1; G.add(m); };
    XS.forEach(xs => { ao(xs, 1.3, 0.24, 2.44); ao(xs, 2.59, 0.1, 0.1); });
    for (const x of XT) ao(x, 1.45, 0.11, 0.82);
  }

  // ---------------------------------------------------------------- PLOMADA (opcional): cuelga de un brazo sobre la imposta
  let plomada = null;
  if (O.plomada) {
    plomada = new THREE.Group(); plomada.name = 'plomada';
    const px = O.plomadaX ?? 0.6, pz = 0.095, y0 = 3.98, y1 = 1.05;
    const mLaton = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3 });
    const mCuerda = new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: 0.8 });
    const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, pz + 0.02).translate(px, y0 + 0.01, (pz + 0.02) / 2 - 0.01), mAcero);
    const cuerda = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, y0 - y1, 6).translate(px, (y0 + y1) / 2, pz), mCuerda);
    const prof = [[0, -0.05], [0.004, -0.045], [0.016, -0.012], [0.016, 0.006], [0.012, 0.012], [0.004, 0.014], [0.002, 0.02], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
    const bob = new THREE.Mesh(new THREE.LatheGeometry(prof, 24).translate(px, y1 - 0.02, pz), mLaton);
    for (const m of [brazo, cuerda, bob]) { m.castShadow = m.receiveShadow = true; plomada.add(m); }
    G.add(plomada);
  }

  // ---------------------------------------------------------------- clavos y vuelta
  add(mergeGeometries(clavos), mClavo, 'clavos');
  G.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } });
  const len = strutTop.map((t, i) => t.distanceTo(strutBottom[i]));
  const centro = m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.getCenter(V()); };
  return {
    G, strutTop, strutBottom, sopandaLocal, durmienteLocal,
    strutLen: len, strutAngleDeg: 55, strutDir: dir.clone(),                     // dirección del pie a la cabeza (unitaria)
    strutTopNormal: dir.clone().negate(), strutBottomNormal: dir.clone(),         // normal de la cara de apoyo de cada placa
    posteLocal: centro(poste), rollizoLocal: centro(rollizo), virotilloLocal: centro(virotillo),
    sopandas, durmientes, poste, rollizo, virotillo, plomada,
    frenteMuro: frente,                                                           // z del frente del muro en (x, y)
    zona: { x0: ZX0, x1: ZX1, y0: ZY0, y1: ZY1, abombadoMax: Math.max(...celdas.filter(c => c.st === 1).map(c => c.z)), ladrillos: celdas.length, enPano: celdas.filter(c => c.st === 1).length, caidos: celdas.filter(c => c.st === 2).length, tramosGrieta: seg.length },
  };
}
