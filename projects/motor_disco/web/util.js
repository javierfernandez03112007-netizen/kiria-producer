// «El motor de 13 kilos» (copia de projects/tourbillon/web/util.js): utilidades compartidas por las piezas (las mismas que en projects/ascensor/web/util.js): curvas de animación, superficies de revolución,
// extrusiones con bisel, contornos redondeados, barridos, tubos, mapas de normales y ruido procedurales, y la cámara.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const eo = t => 1 - Math.pow(1 - cl(t), 3);
export const eio = t => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const lerp = (a, b, k) => a + (b - a) * k;
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ geometría
// superficie de revolución alrededor de z: pts = [[r, z], …]; o = { a0, a1 (revolución parcial), v0, v1, uRev, ru }
export function torno(pts, n = 64, o = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, P = [], UV = [], I = [];
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1] || 1;
  for (let j = 0; j <= n; j++) {
    const a = lerp(a0, a1, j / n), c = Math.cos(a), s = Math.sin(a), u = (o.uRev ? 1 - j / n : j / n) * (o.ru || 1);
    for (let i = 0; i < pts.length; i++) { const [r, z] = pts[i]; P.push(r * c, r * s, z); UV.push(u, lerp(o.v0 ?? 0, o.v1 ?? 1, L[i] / tot)); }
  }
  const m = pts.length;
  for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, b = (j + 1) * m + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I); g.computeVertexNormals();
  if (o.a0 === undefined && o.a1 === undefined) soldarCostura(g, n, m);
  return g;
}
// la primera y la última columna de una revolución completa coinciden: se igualan sus normales (sin costura visible)
function soldarCostura(g, n, m) {
  const N = g.attributes.normal;
  for (let i = 0; i < m; i++) { const a = i, b = n * m + i; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
}
// extrusión con bisel redondeado y normales suaves (aristas de pieza fundida)
export function ext(shape, prof, bisel = 0.003, seg = 3, cs = 24, pliegue = 0.6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: prof, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel * 0.9, bevelSegments: seg, curveSegments: cs });
  return toCreasedNormals(g, pliegue);
}
// sector de corona circular (en el plano xy) como Shape
export function sector(r0, r1, a0, a1, n = 24) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); const p = [Math.cos(a) * r1, Math.sin(a) * r1]; i ? s.lineTo(...p) : s.moveTo(...p); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  return s;
}
// contorno cerrado a partir de varios tramos (cada uno empieza donde acaba el anterior) con las esquinas redondeadas (radio ≈ d)
export function contorno(tramos, d, nb = 10) {
  const largo = c => { const L = [0]; for (let i = 1; i < c.length; i++) L.push(L[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); return L; };
  const recorta = (c, d0, d1) => {
    const L = largo(c), tot = L[L.length - 1], a = Math.min(d0, tot * 0.45), b = tot - Math.min(d1, tot * 0.45);
    const at = s => { let i = 1; while (i < c.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [lerp(c[i - 1][0], c[i][0], t), lerp(c[i - 1][1], c[i][1], t)]; };
    const o = [at(a)]; for (let i = 0; i < c.length; i++) if (L[i] > a && L[i] < b) o.push(c[i]); o.push(at(b)); return o;
  };
  const R = tramos.map(c => recorta(c, d, d)), out = [];
  for (let i = 0; i < R.length; i++) {
    const c = R[i], s = R[(i + 1) % R.length], P0 = c[c.length - 1], P2 = s[0], C = tramos[i][tramos[i].length - 1];
    out.push(...c);
    for (let k = 1; k < nb; k++) { const t = k / nb; out.push([(1 - t) * (1 - t) * P0[0] + 2 * (1 - t) * t * C[0] + t * t * P2[0], (1 - t) * (1 - t) * P0[1] + 2 * (1 - t) * t * C[1] + t * t * P2[1]]); }
  }
  return out;
}
export const aShape = pts => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath(); return s; };
// tubo por una curva (mangueras, cables, brazos)
export const tubo = (pts, r, seg = 48, rs = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, rs);
// barrido de una sección (rectángulo redondeado) a lo largo de un camino en el plano xy, con altura z variable:
// camino(s) → { x, y, z (centro de la sección), w (medio ancho), h (medio grueso), rc (radio de las esquinas), copa (abombado arriba) }
export function barrido(camino, N = 40, nc = 6) {
  const P = [], I = [], M = nc * 4;
  for (let i = 0; i <= N; i++) {
    const s = i / N, c = camino(s), c2 = camino(Math.min(1, s + 1e-3)), c1 = camino(Math.max(0, s - 1e-3));
    let dx = c2.x - c1.x, dy = c2.y - c1.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const ex = -dy, ey = dx;   // perpendicular en el plano
    const rc = Math.min(c.rc, c.w * 0.9, c.h * 0.9);
    const esq = [[c.w - rc, c.h - rc, 0], [-(c.w - rc), c.h - rc, Math.PI / 2], [-(c.w - rc), -(c.h - rc), Math.PI], [c.w - rc, -(c.h - rc), Math.PI * 1.5]];
    for (const [cu, cv, a0] of esq) for (let k = 0; k < nc; k++) {
      const a = a0 + (k / (nc - 1)) * Math.PI / 2, u = cu + Math.cos(a) * rc;
      let v = cv + Math.sin(a) * rc; if (v > 0) v += (c.copa || 0) * (1 - (u / c.w) ** 2);
      P.push(c.x + ex * u, c.y + ey * u, c.z + v);
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M, c = (i + 1) * M + k, d = (i + 1) * M + (k + 1) % M; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const uv = new Float32Array(P.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = P[i * 3] * 4; uv[i * 2 + 1] = P[i * 3 + 1] * 4; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// ------------------------------------------------------------------ texturas (procedurales, una vez)
export function normalMap(h, w, H, k = 2, wrapX = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'), im = g.createImageData(w, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const xl = wrapX ? (x - 1 + w) % w : Math.max(0, x - 1), xr = wrapX ? (x + 1) % w : Math.min(w - 1, x + 1);
    const yu = Math.max(0, y - 1), yd = Math.min(H - 1, y + 1);
    const dx = (h[y * w + xr] - h[y * w + xl]) * k, dy = (h[yd * w + x] - h[yu * w + x]) * k;
    const nx = -dx, ny = dy, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = wrapX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function blur(h, w, H, r, wrapX = true) {
  const o = new Float32Array(h.length), t = new Float32Array(h.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { let xx = x + k; if (wrapX) xx = (xx + w) % w; else if (xx < 0 || xx >= w) continue; s += h[y * w + xx]; n++; } t[y * w + x] = s / n; }
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy < 0 || yy >= H) continue; s += t[yy * w + x]; n++; } o[y * w + x] = s / n; }
  return o;
}
// ruido de valor suave, que se repite sin costuras (0–1)
export function ruido(w, H, esc, oct = 4, sem = 1) {
  const o = new Float32Array(w * H);
  for (let k = 0; k < oct; k++) {
    const gw = Math.max(2, Math.round(w / (esc * (1 << k)))), gh = Math.max(2, Math.round(H / (esc * (1 << k)))), a = 1 / (1 << k), G = new Float32Array(gw * gh);
    for (let i = 0; i < G.length; i++) G[i] = rnd(i * 1.37 + k * 101 + sem * 977);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const fx = x / w * gw, fy = y / H * gh, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const g = (i, j) => G[((iy + j) % gh) * gw + (ix + i) % gw];
      o[y * w + x] += a * lerp(lerp(g(0, 0), g(1, 0), sx), lerp(g(0, 1), g(1, 1), sx), sy);
    }
  }
  let mn = 1e9, mx = -1e9; for (const v of o) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - mn) / (mx - mn);
  return o;
}
export function texDe(h, w, H, f, srgb = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'), im = g.createImageData(w, H);
  for (let i = 0; i < w * H; i++) { const v = f(h[i], i); const [r, gg, b] = Array.isArray(v) ? v : [v, v, v]; im.data[i * 4] = cl(r) * 255; im.data[i * 4 + 1] = cl(gg) * 255; im.data[i * 4 + 2] = cl(b) * 255; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}


// ------------------------------------------------------------------ cámara
export function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } }
export const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));
