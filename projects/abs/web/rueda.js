// «El ABS»: LA RUEDA DELANTERA, pieza a pieza y a su medida real (un turismo normal: neumático 205/55 R16, llanta de 16",
// disco ventilado de 280 mm, pinza flotante de un pistón, mangueta de McPherson, junta homocinética con la corona dentada del ABS).
// Ejes: centro de la rueda en el origen; eje de giro = z (la cara de fuera mira a +z); el coche avanza hacia +x; arriba +y. Metros.
//
// crearRueda(S, o) → { G, set(p), anclas, partes } ; p = { giro (rad), pinza (0 suelta – 1 aprieta), hueco (m, exagerado para que se vea),
//   dir (giro del volante, rad), sinRueda (sin neumático ni llanta), mojado (0–1) }. o = { trasera: false → sin suspensión (más ligera) }.
// build(S) / plano(S, nombre, tl, o): los planos de estudio «corona» y «gira» (ver historia.js).
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const eo = t => 1 - Math.pow(1 - cl(t), 3);
export const eio = t => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const lerp = (a, b, k) => a + (b - a) * k;
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export const MED = {
  R: 0.316,                      // radio del neumático 205/55 R16 (203,2 + 0,55 × 205 mm)
  RLL: 0.2032,                   // radio de la llanta de 16"
  ZD: -0.004, RD: 0.140, RDI: 0.088, TH: 0.024,   // disco de 280 mm y 24 mm de grueso (plano medio en z = ZD)
  DIENTES: 48, RCOR: 0.066, ZCOR: -0.112,         // corona dentada de 48 dientes, en la campana de la junta homocinética
  AC: Math.PI * 0.83,            // la pinza: detrás del eje y arriba (a las 10 vista desde fuera)
  AS: Math.PI * 0.56,            // el sensor: arriba, apuntando a los dientes
};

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

let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  // BANDA DE RODADURA: u = alrededor (64 pasos de dibujo), v = a lo ancho (de hombro a hombro)
  { const w = 2048, H = 512, h = new Float32Array(w * H).fill(1), P = 64;
    for (let y = 0; y < H; y++) {
      const z = (y / (H - 1)) * 2 - 1, az = Math.abs(z);
      for (let x = 0; x < w; x++) {
        const u = (x / w) * P, inc = u - 0.6 * az, fm = inc - Math.floor(inc);
        let v = 1;
        if (az > 0.66 && fm < 0.11) v = 0;                                   // hombros: ranuras anchas que salen al costado
        else if (az > 0.34 && az < 0.62 && fm > 0.47 && fm < 0.53) v = 0.15;  // laminillas en las costillas
        else if (az < 0.20 && fm > 0.20 && fm < 0.235) v = 0.3;              // laminillas del centro
        h[y * w + x] = v;
      }
    }
    TX.banda = normalMap(blur(h, w, H, 1), w, H, 3.2);
    TX.bandaRough = texDe(ruido(512, 128, 8, 3, 3), 512, 128, v => 0.74 + 0.16 * v);
  }
  // FLANCO: u = alrededor (se lee en el sentido de las agujas del reloj), v = del talón (0) al hombro (1); letras en relieve, sin marca
  { const w = 4096, H = 512, c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, w, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fila = v => (1 - v) * H;
    g.font = '700 70px Arial'; for (const x of [0.10, 0.60]) g.fillText('205/55 R16 91V', x * w, fila(0.50));
    g.font = '700 38px Arial'; for (const x of [0.33, 0.83]) g.fillText('TUBELESS', x * w, fila(0.50));
    g.font = '700 34px Arial'; for (const x of [0.22, 0.72]) g.fillText('RADIAL', x * w, fila(0.33));
    g.font = '600 26px Arial'; for (const x of [0.45, 0.95]) g.fillText('M+S', x * w, fila(0.66));
    g.fillRect(0, fila(0.10) - 6, w, 12);       // nervio protector de llanta
    g.fillRect(0, fila(0.86) - 2, w, 4);        // línea fina bajo el hombro
    const im = g.getImageData(0, 0, w, H).data, h = new Float32Array(w * H);
    for (let i = 0; i < w * H; i++) h[i] = im[i * 4] / 255 * 0.55;
    for (let y = 0; y < H; y++) { const e = 0.02 * Math.sin(y * 1.3); for (let x = 0; x < w; x++) h[y * w + x] += e; }   // estrías finas
    TX.flanco = normalMap(blur(h, w, H, 1), w, H, 2.0);
  }
  // DISCO: rayas concéntricas del rectificado (solo cambian con el radio = v), y marcas de calor y de óxido muy suaves (para que se vea girar)
  { const w = 64, H = 1024, h = new Float32Array(w * H);
    let ph = 0; for (let y = 0; y < H; y++) { ph += 0.8 + rnd(y) * 0.7; const v = 0.5 + 0.5 * Math.sin(ph) * (0.5 + 0.5 * rnd(y * 3.1)); for (let x = 0; x < w; x++) h[y * w + x] = v * 0.3; }
    TX.disco = normalMap(h, w, H, 1.0);
    const n = ruido(512, 256, 18, 4, 21), m = ruido(512, 256, 5, 2, 23);
    TX.discoColor = texDe(n, 512, 256, (v, i) => { const y = Math.floor(i / 512) / 256, borde = sm(y, 0.88, 1) + sm(0.1, 0, y) * 0.6, k = sm(v, 0.55, 0.9) * 0.55 + borde * 0.5 * m[i];
      return [lerp(0.62, 0.42, k), lerp(0.62, 0.36, k), lerp(0.61, 0.31, k)]; }, true);
    TX.discoRough = texDe(n, 512, 256, v => 0.26 + 0.22 * v);
  }
  // HIERRO FUNDIDO (mangueta, campana y aletas del disco, soporte de la pinza): gris oscuro con grano y algún tono pardo muy suave
  { const w = 512, H = 512, n = ruido(w, H, 4, 3, 7), m = ruido(w, H, 40, 4, 11);
    TX.grano = normalMap(n, w, H, 1.1);
    TX.hierro = texDe(m, w, H, (v, i) => { const k = sm(v, 0.62, 0.92) * 0.3, s = 0.9 + 0.16 * n[i]; return [lerp(0.25, 0.29, k) * s, lerp(0.25, 0.22, k) * s, lerp(0.255, 0.18, k) * s]; }, true);
    TX.hierroRough = texDe(m, w, H, v => 0.62 + 0.3 * v);
  }
  return TX;
}

// ------------------------------------------------------------------ materiales
function materiales() {
  const T = texturas();
  const rep = (t, a, b = a) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };
  const M = {};
  M.flanco = new THREE.MeshPhysicalMaterial({ color: 0x232323, roughness: 0.78, metalness: 0, normalMap: T.flanco, normalScale: new THREE.Vector2(1, 1), side: THREE.DoubleSide });
  M.banda = new THREE.MeshPhysicalMaterial({ color: 0x262626, roughness: 0.85, roughnessMap: T.bandaRough, metalness: 0, normalMap: T.banda, normalScale: new THREE.Vector2(1.5, 1.5), side: THREE.DoubleSide });
  M.llanta = new THREE.MeshPhysicalMaterial({ color: 0x55585d, metalness: 1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });   // grafito: en plata salía blanca, como de plástico
  M.llantaDentro = new THREE.MeshStandardMaterial({ color: 0x57534e, metalness: 0.7, roughness: 0.66, side: THREE.DoubleSide });   // con polvo de freno
  M.tapa = new THREE.MeshPhysicalMaterial({ color: 0x3a3d41, metalness: 0.8, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  M.tornillo = new THREE.MeshStandardMaterial({ color: 0xc2c5c8, metalness: 1, roughness: 0.22 });
  M.pista = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.discoColor, metalness: 1, roughness: 0.32, roughnessMap: T.discoRough, normalMap: T.disco, normalScale: new THREE.Vector2(0.7, 0.7), side: THREE.DoubleSide });
  M.hierro = new THREE.MeshStandardMaterial({ color: 0xb8b8b8, map: rep(T.hierro, 6), metalness: 0.35, roughness: 0.9, roughnessMap: rep(T.hierroRough, 6), normalMap: rep(T.grano, 16), normalScale: new THREE.Vector2(0.45, 0.45), side: THREE.DoubleSide });
  M.pinza = new THREE.MeshPhysicalMaterial({ color: 0x74150f, roughness: 0.45, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.3, normalMap: rep(T.grano, 8), normalScale: new THREE.Vector2(0.25, 0.25), side: THREE.DoubleSide });
  M.acero = new THREE.MeshStandardMaterial({ color: 0x9a9da1, metalness: 1, roughness: 0.38, side: THREE.DoubleSide });
  M.aceroOscuro = new THREE.MeshStandardMaterial({ color: 0x505154, metalness: 0.85, roughness: 0.6, normalMap: rep(T.grano, 6), normalScale: new THREE.Vector2(0.3, 0.3), side: THREE.DoubleSide });
  M.forro = new THREE.MeshStandardMaterial({ color: 0x2f2a26, metalness: 0.05, roughness: 0.92, normalMap: rep(T.grano, 10), normalScale: new THREE.Vector2(1.2, 1.2), side: THREE.DoubleSide });
  M.chapa = new THREE.MeshStandardMaterial({ color: 0x232324, metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide });
  M.negro = new THREE.MeshPhysicalMaterial({ color: 0x151516, metalness: 0.25, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, normalMap: rep(T.grano, 6), normalScale: new THREE.Vector2(0.25, 0.25), side: THREE.DoubleSide });
  M.plastico = new THREE.MeshPhysicalMaterial({ color: 0x101011, roughness: 0.38, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  M.goma = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.68, metalness: 0, side: THREE.DoubleSide });
  M.corona = new THREE.MeshStandardMaterial({ color: 0x8a8b8d, metalness: 1, roughness: 0.42, normalMap: rep(T.grano, 6), normalScale: new THREE.Vector2(0.2, 0.2), side: THREE.DoubleSide });
  M.oscuro = new THREE.MeshBasicMaterial({ color: 0x050505 });
  return M;
}
const sombras = G => G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// ------------------------------------------------------------------ NEUMÁTICO 205/55 R16
function neumatico(M) {
  // media banda (z ≥ 0): costillas y 2 surcos longitudinales por lado (8 mm de hondo)
  const crown = [[0.3160, 0.0], [0.3160, 0.0172], [0.3150, 0.0180], [0.3080, 0.0186], [0.3080, 0.0266], [0.3150, 0.0272], [0.3160, 0.0280], [0.3160, 0.0512], [0.3150, 0.0520], [0.3080, 0.0526], [0.3080, 0.0606], [0.3150, 0.0612], [0.3158, 0.0620], [0.3152, 0.0740], [0.3138, 0.0805], [0.3118, 0.0850]];
  const banda = [...crown.slice().reverse().map(([r, z]) => [r, -z]), ...crown.slice(1)];
  // flanco de fuera, del hombro al talón (la normal mira afuera); el de dentro, simétrico
  const flanco = [[0.3118, 0.0850], [0.3082, 0.0930], [0.3020, 0.0990], [0.2930, 0.1032], [0.2800, 0.1060], [0.2622, 0.1074], [0.2452, 0.1064], [0.2330, 0.1040], [0.2250, 0.0996], [0.2200, 0.0950], [0.2172, 0.0926], [0.2130, 0.0880]];
  const N = 256, G = new THREE.Group();
  G.add(new THREE.Mesh(torno(banda, N), M.banda));
  G.add(new THREE.Mesh(torno(flanco, N, { v0: 1, v1: 0, uRev: true }), M.flanco));
  G.add(new THREE.Mesh(torno(flanco.map(([r, z]) => [r, -z]).reverse(), N, { v0: 0, v1: 1 }), M.flanco));
  sombras(G); return G;
}

// ------------------------------------------------------------------ LLANTA de aleación de 16": 5 radios dobles, cóncava, en gris grafito
function llanta(M) {
  const G = new THREE.Group();
  // aro: pestaña de fuera (plata) y el resto del aro (por dentro, con polvo de freno)
  const pestana = [[0.1860, 0.0800], [0.1905, 0.0880], [0.1990, 0.0922], [0.2080, 0.0938], [0.2160, 0.0940], [0.2222, 0.0925], [0.2238, 0.0900], [0.2228, 0.0868], [0.2150, 0.0838], [0.2045, 0.0818]];
  const aro = [[0.2045, 0.0818], [0.2032, 0.0700], [0.2010, 0.0640], [0.1880, 0.0560], [0.1860, 0.0200], [0.1880, -0.0300], [0.2010, -0.0640], [0.2032, -0.0700], [0.2045, -0.0818], [0.2150, -0.0838], [0.2228, -0.0868], [0.2238, -0.0900], [0.2222, -0.0928], [0.2140, -0.0942], [0.2040, -0.0925], [0.1975, -0.0880], [0.1930, -0.0800], [0.1880, -0.0600], [0.1805, -0.0300], [0.1795, 0.0200], [0.1815, 0.0560], [0.1840, 0.0720], [0.1860, 0.0800]];
  G.add(new THREE.Mesh(torno(pestana, 192), M.llanta), new THREE.Mesh(torno(aro, 160), M.llantaDentro));
  // anillo exterior de la cara (donde mueren los radios): borde redondeado hacia dentro
  const anillo = [[0.2000, 0.0918], [0.1950, 0.0925], [0.1880, 0.0921], [0.1838, 0.0905], [0.1822, 0.0878], [0.1826, 0.0840], [0.1850, 0.0790], [0.1880, 0.0760]];
  G.add(new THREE.Mesh(torno(anillo, 192), M.llanta));
  // radios: 5 pares que nacen juntos en el centro y se abren hacia fuera; la cara es cóncava (el centro, 3 cm más hundido)
  const zTop = r => 0.0585 + 0.0315 * Math.pow(cl((r - 0.070) / 0.120), 1.25);
  const radios = [];
  for (let k = 0; k < 5; k++) for (const sg of [-1, 1]) {
    const ak = Math.PI / 2 + k * Math.PI * 2 / 5;
    radios.push(barrido(s => {
      const r = lerp(0.066, 0.192, s), t = cl((r - 0.070) / 0.120), a = ak + sg * lerp(0.07, 0.148, Math.pow(t, 0.85));
      const h = lerp(0.0102, 0.0085, t), w = lerp(0.0122, 0.0088, t);
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: zTop(r) - h, w, h, rc: 0.0042, copa: 0.0010 };
    }, 44, 6));
  }
  G.add(new THREE.Mesh(mergeGeometries(radios), M.llanta));
  // centro: disco con los 5 asientos de los tornillos (5 × 100) y el agujero central
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.0835, 0, Math.PI * 2, false);
    const hc = new THREE.Path(); hc.absarc(0, 0, 0.0315, 0, Math.PI * 2, true); s.holes.push(hc);
    for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 5, p = new THREE.Path(); p.absarc(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.0155, 0, Math.PI * 2, true); s.holes.push(p); }
    const g = ext(s, 0.0165, 0.0045, 4, 64); g.translate(0, 0, 0.0385);   // de z = 0,034 a 0,0595
    G.add(new THREE.Mesh(g, M.llanta)); }
  // tapa central lisa (sin logotipo)
  G.add(new THREE.Mesh(torno([[0.0, 0.0612], [0.0160, 0.0610], [0.0240, 0.0604], [0.0284, 0.0590], [0.0294, 0.0570], [0.0270, 0.0552], [0.0262, 0.0420]], 96), M.tapa));
  // tornillos: cabeza hexagonal de 17 mm con asiento cónico, hundidos en su alojamiento; el fondo del alojamiento, oscuro
  const cab = toCreasedNormals(mergeGeometries([
    new THREE.CylinderGeometry(0.0098, 0.0098, 0.0085, 6).rotateX(Math.PI / 2).translate(0, 0, 0.0500),
    new THREE.CylinderGeometry(0.0108, 0.0125, 0.0040, 32).rotateX(Math.PI / 2).translate(0, 0, 0.0440),
    new THREE.CylinderGeometry(0.0091, 0.0098, 0.0012, 6).rotateX(Math.PI / 2).translate(0, 0, 0.0548)]), 0.5);
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + k * Math.PI * 2 / 5, m = new THREE.Mesh(cab, M.tornillo); m.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0); m.rotation.z = a + 0.2; G.add(m);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.0142, 32), M.oscuro); f.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.0405); G.add(f);
  }
  // válvula: cuerpo de goma y tapón metálico, asomando entre dos radios
  { const a = Math.PI / 2 + Math.PI / 5, v = new THREE.Group();
    const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0058, 0.026, 20), M.goma); cuerpo.position.y = 0.013; v.add(cuerpo);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.0040, 0.0040, 0.010, 20), M.acero); tap.position.y = 0.031; v.add(tap);
    v.position.set(Math.cos(a) * 0.184, Math.sin(a) * 0.184, 0.060); v.lookAt(V(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.2)); v.rotateX(Math.PI / 2); G.add(v); }
  sombras(G); return G;
}

// ------------------------------------------------------------------ DISCO ventilado de 280 × 24 mm, con su campana
function disco(M) {
  const G = new THREE.Group(), z0 = MED.ZD, R1 = MED.RD, R0 = MED.RDI, e = MED.TH / 2;
  const cara = (z, haciaFuera) => { const g = new THREE.RingGeometry(R0, R1, 160, 2); if (!haciaFuera) g.rotateY(Math.PI); g.translate(0, 0, z);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, Math.atan2(p.getY(i), p.getX(i)) / (Math.PI * 2) + 0.5, (r - R0) / (R1 - R0)); }
    return g; };
  G.add(new THREE.Mesh(cara(z0 + e, true), M.pista), new THREE.Mesh(cara(z0 - e, false), M.pista));
  // canto exterior (fundición) con las aberturas de ventilación oscuras entre las dos pistas
  G.add(new THREE.Mesh(torno([[R1, z0 - e], [R1 + 0.0006, z0 - e + 0.0015], [R1 + 0.0006, z0 - 0.0045], [R1, z0 - 0.0042]], 160), M.hierro));
  G.add(new THREE.Mesh(torno([[R1, z0 + 0.0042], [R1 + 0.0006, z0 + 0.0045], [R1 + 0.0006, z0 + e - 0.0015], [R1, z0 + e]], 160), M.hierro));
  G.add(new THREE.Mesh(torno([[R1 - 0.004, z0 - 0.0042], [R1 - 0.004, z0 + 0.0042]], 160), M.oscuro));
  const al = []; for (let k = 0; k < 37; k++) { const a = k / 37 * Math.PI * 2; al.push(new THREE.BoxGeometry(0.050, 0.0050, 0.0084).translate((R0 + R1) / 2 + 0.002, 0, 0).rotateZ(a + 0.25).translate(0, 0, z0)); }
  G.add(new THREE.Mesh(mergeGeometries(al), M.hierro));
  G.add(new THREE.Mesh(torno([[R0 + 0.002, z0 - 0.0042], [R0 + 0.002, z0 + 0.0042]], 128), M.oscuro));
  // campana: pared (fundición) y cara con el agujero central y los 5 agujeros de los tornillos; detrás, la brida del buje (oscura)
  G.add(new THREE.Mesh(torno([[R0 + 0.001, z0 + e], [0.0850, z0 + e + 0.0015], [0.0815, z0 + e + 0.006], [0.0795, 0.0250], [0.0790, 0.0300], [0.0770, 0.0330], [0.0700, 0.0335]], 128), M.hierro));
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.0715, 0, Math.PI * 2, false);
    const hc = new THREE.Path(); hc.absarc(0, 0, 0.0300, 0, Math.PI * 2, true); s.holes.push(hc);
    for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 5, p = new THREE.Path(); p.absarc(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.0072, 0, Math.PI * 2, true); s.holes.push(p); }
    const g = ext(s, 0.004, 0.0008, 2, 64); g.translate(0, 0, 0.0283); G.add(new THREE.Mesh(g, M.hierro)); }
  G.add(new THREE.Mesh(torno([[0.0300, 0.0291], [0.0300, 0.0330]], 64), M.hierro));
  // buje: brida detrás de la campana y el centrador que asoma por el agujero
  G.add(new THREE.Mesh(torno([[0.068, 0.0200], [0.068, 0.0275], [0.0285, 0.0275], [0.0285, 0.0405], [0.0255, 0.0420], [0.0, 0.0420]], 96), M.aceroOscuro));
  sombras(G); return G;
}

// ------------------------------------------------------------------ PINZA flotante (un pistón por dentro), soporte y pastillas
function pinza(M) {
  const G = new THREE.Group(), z0 = MED.ZD, e = MED.TH / 2, ac = MED.AC, span = 0.56, a0 = ac - span / 2, a1 = ac + span / 2;
  const P = new THREE.Group(); G.add(P);   // la pinza (se mueve un poco al soltar)
  // dedos de fuera: dos lóbulos separados por la ranura central
  for (const [b0, b1] of [[a0 + 0.035, ac - 0.035], [ac + 0.035, a1 - 0.035]]) {
    const m = new THREE.Mesh(ext(sector(0.100, 0.1575, b0, b1, 24), 0.0085, 0.0045, 3, 24), M.pinza); m.position.z = z0 + e + 0.0215; P.add(m);
  }
  // puente por encima del canto del disco
  { const m = new THREE.Mesh(ext(sector(0.1465, 0.1645, a0 + 0.02, a1 - 0.02, 32), 0.080, 0.0055, 3, 32), M.pinza); m.position.z = z0 - 0.052; P.add(m); }
  // cuerpo de dentro y la carcasa del pistón (54 mm), con su fondo redondeado
  { const m = new THREE.Mesh(ext(sector(0.096, 0.1615, a0 + 0.02, a1 - 0.02, 32), 0.016, 0.0055, 3, 32), M.pinza); m.position.z = z0 - 0.052; P.add(m); }
  const rc = 0.126, cx = Math.cos(ac) * rc, cy = Math.sin(ac) * rc;
  { const g = torno([[0.0, z0 - 0.0795], [0.020, z0 - 0.0792], [0.029, z0 - 0.0770], [0.0345, z0 - 0.0715], [0.0360, z0 - 0.0640], [0.0360, z0 - 0.0400]], 64); g.translate(cx, cy, 0); P.add(new THREE.Mesh(g, M.pinza)); }
  // purgador con su capuchón, y racor del latiguillo
  const pb = V(Math.cos(ac + 0.16) * 0.153, Math.sin(ac + 0.16) * 0.153, z0 - 0.060);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 16).rotateX(Math.PI / 2), M.acero); m.position.copy(pb).add(V(0, 0, -0.012)); P.add(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.008, 16).rotateX(Math.PI / 2), M.goma); c.position.copy(pb).add(V(0, 0, -0.022)); P.add(c); }
  const ph = V(Math.cos(ac - 0.12) * 0.158, Math.sin(ac - 0.12) * 0.158, z0 - 0.058);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0080, 0.0080, 0.012, 6).rotateX(Math.PI / 2), M.acero); m.position.copy(ph).add(V(0, 0, -0.014)); P.add(m);
    P.add(new THREE.Mesh(tubo([[ph.x, ph.y, ph.z - 0.02], [ph.x + 0.003, ph.y + 0.015, ph.z - 0.06], [ph.x + 0.01, ph.y + 0.05, ph.z - 0.10], [ph.x + 0.05, ph.y + 0.16, ph.z - 0.125], [ph.x + 0.09, ph.y + 0.30, ph.z - 0.13], [ph.x + 0.11, ph.y + 0.46, ph.z - 0.15]], 0.0058, 80, 14), M.goma)); }
  // pasadores guía con sus fuelles de goma
  for (const a of [a0 + 0.035, a1 - 0.035]) {
    const p = V(Math.cos(a) * 0.112, Math.sin(a) * 0.112, z0 - 0.056);
    const f = new THREE.Mesh(torno([[0.0105, 0.0], [0.0110, -0.004], [0.0095, -0.008], [0.0105, -0.012], [0.0088, -0.016], [0.0080, -0.019]], 32), M.goma); f.position.copy(p); P.add(f);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.009, 6).rotateX(Math.PI / 2), M.acero); pin.position.copy(p).add(V(0, 0, -0.024)); P.add(pin);
  }
  // soporte (fundición sin pintar): dos brazos que abrazan el disco por los extremos de la pinza
  const S = new THREE.Group(); G.add(S);
  for (const [b0, b1] of [[a0 - 0.075, a0 - 0.005], [a1 + 0.005, a1 + 0.075]]) {
    const dentro = new THREE.Mesh(ext(sector(0.094, 0.160, b0, b1, 10), 0.020, 0.004, 2, 10), M.hierro); dentro.position.z = z0 - 0.040; S.add(dentro);
    const puente = new THREE.Mesh(ext(sector(0.1445, 0.160, b0, b1, 10), 0.050, 0.004, 2, 10), M.hierro); puente.position.z = z0 - 0.024; S.add(puente);
    const fuera = new THREE.Mesh(ext(sector(0.112, 0.160, b0, b1, 10), 0.006, 0.003, 2, 10), M.hierro); fuera.position.z = z0 + e + 0.006; S.add(fuera);
  }
  // pastillas: chapa de acero + material de fricción, una a cada lado del disco
  const pastilla = lado => {
    const g = new THREE.Group();
    const fr = new THREE.Mesh(ext(sector(0.099, 0.1395, a0 + 0.035, a1 - 0.035, 24), 0.0090, 0.0010, 2, 24), M.forro);
    const ch = new THREE.Mesh(ext(sector(0.096, 0.1425, a0 + 0.012, a1 - 0.012, 24), 0.0045, 0.0007, 2, 24), M.chapa);
    if (lado > 0) { fr.position.z = e + 0.0010; ch.position.z = e + 0.0010 + 0.0090 + 0.0017; } else { fr.position.z = -e - 0.0100; ch.position.z = -e - 0.0100 - 0.0045 - 0.0017; }
    g.add(fr, ch); return g;
  };
  const pf = pastilla(1), pi = pastilla(-1); G.add(pf, pi);
  sombras(G);
  return { G, cuerpo: P, soporte: S, pf, pi };
}

// ------------------------------------------------------------------ lo de detrás: mangueta, guardapolvo, junta homocinética con la CORONA,
// SENSOR, amortiguador con su muelle, brazo inferior y bieleta de la dirección (lo que se ve mirando la rueda por dentro)
function trasera(M) {
  const G = new THREE.Group(), Rot = new THREE.Group();
  // guardapolvo: chapa pintada de negro detrás del disco, abierta donde está la pinza
  G.add(new THREE.Mesh(torno([[0.068, -0.041], [0.080, -0.034], [0.128, -0.0300], [0.1445, -0.0260], [0.1505, -0.0190], [0.1515, -0.0120]], 96, { a0: MED.AC + 0.42, a1: MED.AC + Math.PI * 2 - 0.42 }), M.negro));
  // mangueta (hierro fundido): silueta extruida con aristas redondeadas
  const zk = -0.088, pk = 0.034;
  const piezas = [];
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.068, 0, Math.PI * 2, false); piezas.push(ext(s, pk, 0.0045, 3, 48)); }
  piezas.push(ext(aShape(contorno([[[0.028, 0.03], [0.030, 0.10], [0.016, 0.158]], [[0.016, 0.158], [-0.034, 0.158]], [[-0.034, 0.158], [-0.040, 0.10], [-0.036, 0.03]], [[-0.036, 0.03], [0.028, 0.03]]], 0.008)), pk - 0.004, 0.0045, 3, 12));
  piezas.push(ext(aShape(contorno([[[0.020, -0.03], [0.017, -0.125]], [[0.017, -0.125], [-0.017, -0.125]], [[-0.017, -0.125], [-0.020, -0.03]], [[-0.020, -0.03], [0.020, -0.03]]], 0.007)), pk - 0.006, 0.0045, 3, 12));
  { const s = new THREE.Shape(); s.absarc(0, -0.132, 0.024, 0, Math.PI * 2, false); piezas.push(ext(s, pk - 0.004, 0.0045, 3, 32)); }
  piezas.push(ext(aShape(contorno([[[-0.04, 0.026], [-0.150, 0.010]], [[-0.150, 0.010], [-0.150, -0.020]], [[-0.150, -0.020], [-0.04, -0.030]], [[-0.04, -0.030], [-0.04, 0.026]]], 0.007)), pk - 0.010, 0.0045, 3, 12));
  { const s = new THREE.Shape(); s.absarc(-0.156, -0.005, 0.019, 0, Math.PI * 2, false); piezas.push(ext(s, pk - 0.010, 0.006, 3, 32)); }
  for (const a of [MED.AC - 0.36, MED.AC + 0.36]) {   // orejas donde se atornilla el soporte de la pinza
    const x = Math.cos(a) * 0.112, y = Math.sin(a) * 0.112;
    piezas.push(ext(aShape(contorno([[[x * 0.35, y * 0.35], [x, y]], [[x, y], [x + 0.012, y - 0.012]], [[x + 0.012, y - 0.012], [x * 0.35 + 0.02, y * 0.35 - 0.02]], [[x * 0.35 + 0.02, y * 0.35 - 0.02], [x * 0.35, y * 0.35]]], 0.006)), pk - 0.012, 0.006, 3, 12));
    const s = new THREE.Shape(); s.absarc(x, y, 0.016, 0, Math.PI * 2, false); piezas.push(ext(s, pk - 0.010, 0.006, 3, 32));
  }
  const mang = new THREE.Mesh(mergeGeometries(piezas.map(g => { g.deleteAttribute('uv'); return g; })), M.hierro); mang.position.z = zk; G.add(mang);
  // tornillos del soporte de la pinza (cabezas por detrás)
  for (const a of [MED.AC - 0.36, MED.AC + 0.36]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.008, 6).rotateX(Math.PI / 2), M.aceroOscuro); m.position.set(Math.cos(a) * 0.112, Math.sin(a) * 0.112, zk - 0.013); G.add(m); }
  // abrazadera del amortiguador arriba de la mangueta, con sus dos tornillos
  const zc = zk + pk / 2, pc = V(-0.010, 0.215, -0.168);
  G.add(new THREE.Mesh(tubo([[-0.009, 0.135, zc], [-0.009, 0.165, zc - 0.012], [-0.010, 0.185, zc - 0.05], [-0.010, 0.200, pc.z + 0.02]], 0.021, 24, 20), M.hierro));
  { const g = torno([[0.026, -0.040], [0.040, -0.040], [0.041, -0.036], [0.041, 0.036], [0.040, 0.040], [0.026, 0.040]], 48); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, M.hierro); m.position.copy(pc); G.add(m); }
  for (const dy of [-0.018, 0.018]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.115, 16).rotateZ(Math.PI / 2), M.aceroOscuro); m.position.copy(pc).add(V(0.0, dy, 0.046)); G.add(m);
    const tu = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.010, 6).rotateZ(Math.PI / 2), M.aceroOscuro); tu.position.copy(pc).add(V(0.058, dy, 0.046)); G.add(tu); }
  { const s = aShape(contorno([[[-0.052, -0.034], [0.052, -0.034]], [[0.052, -0.034], [0.052, 0.034]], [[0.052, 0.034], [-0.052, 0.034]], [[-0.052, 0.034], [-0.052, -0.034]]], 0.008)); const g = ext(s, 0.010, 0.004, 3, 8); g.translate(0, 0, -0.009); const m = new THREE.Mesh(g, M.hierro); m.position.copy(pc).add(V(0.0, 0.0, 0.044)); G.add(m); }
  // amortiguador (negro satinado) hacia arriba, algo inclinado hacia dentro, con el plato y el muelle
  const dirA = V(0, 1, -0.17).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dirA);
  { const g = new THREE.CylinderGeometry(0.026, 0.026, 0.62, 40); g.translate(0, 0.31, 0); const m = new THREE.Mesh(g, M.negro); m.position.copy(pc).add(V(0, -0.03, 0)); m.quaternion.copy(q); G.add(m);
    const pl = torno([[0.0, 0.0], [0.072, 0.0], [0.076, 0.006], [0.076, 0.012], [0.030, 0.014]], 64); pl.rotateX(-Math.PI / 2); pl.translate(0, 0.25, 0);
    const mp = new THREE.Mesh(pl, M.negro); mp.position.copy(m.position); mp.quaternion.copy(q); G.add(mp);
    const hel = []; for (let i = 0; i <= 260; i++) { const t = i / 260, a = t * Math.PI * 2 * 4.6; hel.push([Math.cos(a) * 0.064, 0.27 + t * 0.42, Math.sin(a) * 0.064]); }
    const mg = new THREE.Mesh(tubo(hel, 0.0068, 520, 12), M.negro); mg.position.copy(m.position); mg.quaternion.copy(q); G.add(mg); }
  // rótula y brazo inferior (chapa estampada negra) hacia dentro del coche
  { const pr = V(0, -0.132, zc); const rot = new THREE.Mesh(new THREE.SphereGeometry(0.021, 32, 16), M.negro); rot.position.copy(pr).add(V(0, -0.024, 0)); G.add(rot);
    const fu = new THREE.Mesh(torno([[0.020, 0.0], [0.024, -0.006], [0.018, -0.012]], 32), M.goma); fu.rotation.x = Math.PI / 2; fu.position.copy(pr).add(V(0, -0.012, 0)); G.add(fu);
  }
  // bieleta de la dirección: rótula y barra hacia dentro
  { const pt = V(-0.156, -0.005, zc); const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.030, 32), M.negro); cuerpo.position.copy(pt).add(V(0, -0.028, 0)); G.add(cuerpo);
    G.add(new THREE.Mesh(tubo([[pt.x, pt.y - 0.03, pt.z - 0.01], [pt.x - 0.01, pt.y - 0.035, pt.z - 0.08], [pt.x - 0.02, pt.y - 0.04, pt.z - 0.40]], 0.0095, 24, 14), M.aceroOscuro)); }
  // LO QUE GIRA CON LA RUEDA: campana de la junta homocinética con la CORONA DENTADA, fuelle de goma y palier
  Rot.add(new THREE.Mesh(torno([[0.040, -0.090], [0.0530, -0.0935], [0.0570, -0.0985], [0.0572, -0.1330], [0.0545, -0.1385], [0.0455, -0.1455], [0.0420, -0.1470], [0.0420, -0.1560], [0.0380, -0.1590]], 96), M.aceroOscuro));
  { const s = new THREE.Shape(), n = MED.DIENTES, rr = 0.0605, rt = MED.RCOR;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, d = Math.PI * 2 / n;
      for (const [aa, r] of [[a, rr], [a + d * 0.04, rt], [a + d * 0.48, rt], [a + d * 0.52, rr]]) { const p = [Math.cos(aa) * r, Math.sin(aa) * r]; (k === 0 && aa === a) ? s.moveTo(...p) : s.lineTo(...p); } }
    s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, 0.0565, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.011, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0004, bevelSegments: 1, curveSegments: 8 });
    g.translate(0, 0, MED.ZCOR - 0.0055); const cor = new THREE.Mesh(toCreasedNormals(g, 0.5), M.corona); Rot.add(cor); Rot.userData.corona = cor; }
  { const pts = [[0.0425, -0.1480]]; for (let i = 0; i <= 70; i++) { const s = i / 70; pts.push([lerp(0.0425, 0.0185, s) + 0.0050 * (0.5 - 0.5 * Math.cos(Math.PI * 2 * 6 * s)) * (1 - 0.45 * s), -0.150 - 0.112 * s]); }
    pts.push([0.0165, -0.266], [0.0165, -0.274]);
    Rot.add(new THREE.Mesh(torno(pts, 64), M.goma));
    for (const [r, z] of [[0.0425, -0.1515], [0.0190, -0.270]]) Rot.add(new THREE.Mesh(torno([[r + 0.002, z - 0.004], [r + 0.002, z + 0.004]], 48), M.acero)); }
  Rot.add(new THREE.Mesh(torno([[0.0125, -0.27], [0.0125, -0.70]], 32), M.aceroOscuro));
  G.add(Rot);
  // SENSOR de velocidad: cuerpo de plástico negro con su pletina y tornillo, la punta a 1 mm de los dientes; sujeto a un saliente de la mangueta
  const as = MED.AS, sen = new THREE.Group();
  sen.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0080, 0.0080, 0.030, 32).translate(0, 0.016, 0), M.plastico));
  sen.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0076, 0.0030, 32).translate(0, 0.0015, 0), M.aceroOscuro));
  sen.add(new THREE.Mesh(ext(aShape(contorno([[[-0.009, -0.007], [0.030, -0.007]], [[0.030, -0.007], [0.030, 0.007]], [[0.030, 0.007], [-0.009, 0.007]], [[-0.009, 0.007], [-0.009, -0.007]]], 0.006)), 0.002, 0.001, 2, 8).rotateX(-Math.PI / 2).translate(0, 0.031, 0), M.plastico));
  sen.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.005, 6).translate(0.022, 0.035, 0), M.aceroOscuro));
  sen.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0070, 0.012, 24).translate(0, 0.040, 0), M.goma));
  const rs = MED.RCOR + 0.0010;
  sen.position.set(Math.cos(as) * rs, Math.sin(as) * rs, MED.ZCOR); sen.rotation.z = as - Math.PI / 2; G.add(sen);
  sen.updateMatrix();
  // saliente de la mangueta que sujeta el sensor (de la cara de atrás de la mangueta hasta la pletina)
  { const pA = V(Math.cos(as) * 0.098, Math.sin(as) * 0.098, zk - 0.001), pB = V(Math.cos(as) * 0.099, Math.sin(as) * 0.099, MED.ZCOR + 0.004);
    G.add(new THREE.Mesh(tubo([[pA.x, pA.y, pA.z], [pB.x, pB.y, (pA.z + pB.z) / 2], [pB.x, pB.y, pB.z]], 0.011, 8, 20), M.hierro)); }
  // cable del sensor: sube hacia el amortiguador
  { const c = V(0, 0.046, 0).applyMatrix4(sen.matrix);
    const cab = [[c.x, c.y, c.z], [c.x - 0.003, c.y + 0.025, c.z - 0.006], [c.x - 0.012, c.y + 0.06, c.z - 0.03], [pc.x - 0.035, pc.y - 0.02, pc.z + 0.01], [pc.x - 0.04, pc.y + 0.15, pc.z - 0.03], [pc.x - 0.05, pc.y + 0.45, pc.z - 0.09]];
    G.add(new THREE.Mesh(tubo(cab, 0.0030, 96, 10), M.goma)); }
  sombras(G);
  return { G, Rot, sensor: sen };
}

// ------------------------------------------------------------------ la rueda montada
export function crearRueda(S, o = {}) {
  const M = materiales();
  const G = new THREE.Group();          // gira con el volante (dir) alrededor de y
  const giro = new THREE.Group();       // lo que gira con la rueda (alrededor de z)
  const ruedaG = new THREE.Group();     // neumático + llanta
  const neu = neumatico(M), ll = llanta(M); ruedaG.add(neu, ll);
  const dis = disco(M);
  giro.add(ruedaG, dis); G.add(giro);
  const pz = pinza(M); G.add(pz.G);
  const tr = o.trasera === false ? null : trasera(M); if (tr) G.add(tr.G);
  const W = p => { G.updateMatrixWorld(true); return G.localToWorld(p); };
  const anclas = {
    corona: (a = -Math.PI / 2) => W(V(Math.cos(a) * MED.RCOR, Math.sin(a) * MED.RCOR, MED.ZCOR)),
    puntaSensor: () => W(V(Math.cos(MED.AS) * MED.RCOR, Math.sin(MED.AS) * MED.RCOR, MED.ZCOR)),
    sensor: () => W(V(Math.cos(MED.AS) * (MED.RCOR + 0.03), Math.sin(MED.AS) * (MED.RCOR + 0.03), MED.ZCOR)),
    pinza: () => W(V(Math.cos(MED.AC) * 0.166, Math.sin(MED.AC) * 0.166, MED.ZD + 0.012)),
    pinzaFuera: () => W(V(Math.cos(MED.AC + 0.12) * 0.13, Math.sin(MED.AC + 0.12) * 0.13, MED.ZD + 0.032)),
    disco: (a = 0) => W(V(Math.cos(a) * MED.RD * 0.85, Math.sin(a) * MED.RD * 0.85, MED.ZD + MED.TH / 2)),
    centro: () => W(V(0, 0, 0)),
  };
  let mojadoAnt = -1;
  function set(p = {}) {
    const a = p.giro || 0;
    giro.rotation.z = a; if (tr) tr.Rot.rotation.z = a;
    const k = cl(p.pinza ?? 1), hueco = (p.hueco ?? 0.0015) * (1 - k);
    pz.pf.position.z = MED.ZD + hueco; pz.pi.position.z = MED.ZD - hueco;
    pz.cuerpo.position.z = hueco;
    G.rotation.y = p.dir || 0;
    ruedaG.visible = !p.sinRueda;
    const w = cl(p.mojado || 0);
    if (w !== mojadoAnt) { mojadoAnt = w;
      M.banda.roughness = lerp(0.85, 0.42, w); M.banda.clearcoat = w * 0.7; M.banda.clearcoatRoughness = 0.25;
      M.flanco.roughness = lerp(0.78, 0.5, w); M.flanco.clearcoat = w * 0.6; M.flanco.clearcoatRoughness = 0.2; }
  }
  set({});
  return { G, set, anclas, M, partes: { giro, ruedaG, dis, pz, tr, neu, ll } };
}

// ------------------------------------------------------------------ PLANOS DE ESTUDIO («corona» y «gira»)
let RU = null, ESTUDIO = null;
export async function build(S) {
  ESTUDIO = new THREE.Group(); S.scene.add(ESTUDIO);
  RU = crearRueda(S); ESTUDIO.add(RU.G); RU.G.position.set(0, MED.R, 0);
  // suelo de estudio: negro mate, recoge la sombra de contacto
  const gr = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), rg = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    rg.addColorStop(0, '#0b0b0c'); rg.addColorStop(0.3, '#060606'); rg.addColorStop(1, '#000000'); g.fillStyle = rg; g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(4, 96).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff, map: gr }));
  suelo.receiveShadow = true; ESTUDIO.add(suelo);
  // luz principal (caja de luz grande arriba a la izquierda, delante), contraluz frío por detrás a la derecha y otro por detrás a la izquierda
  const key = new THREE.SpotLight(0xfff3e6, 70, 0, 0.42, 1.0, 2); key.position.set(-1.5, 2.5, 2.1); key.target.position.set(0, 0.32, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0001; key.shadow.normalBias = 0.004; key.shadow.camera.near = 1.5; key.shadow.camera.far = 6;
  const rim = new THREE.SpotLight(0xdde7ff, 45, 0, 0.45, 1.0, 2); rim.position.set(2.3, 1.1, -0.9); rim.target.position.set(0, 0.32, -0.1);
  const top = new THREE.SpotLight(0xfff8f0, 35, 0, 0.35, 1.0, 2); top.position.set(0.3, 2.4, -1.0); top.target.position.set(0, 0.36, -0.11); ESTUDIO.add(top, top.target);
  const rim2 = new THREE.SpotLight(0xffffff, 30, 0, 0.5, 1.0, 2); rim2.position.set(-1.9, 1.2, -1.6); rim2.target.position.set(0, 0.32, -0.1);
  ESTUDIO.add(key, key.target, rim, rim.target, rim2, rim2.target);
  return { G: ESTUDIO };
}

function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } }
const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));

export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, C = V(0, MED.R, 0);
  if (nombre === 'corona') {
    // «Cada rueda (0,31) lleva una corona dentada (1,19) y un sensor (2,47) que cuenta (2,95) sus dientes (3,59) al pasar (4,07)»
    const mc = m.corona ?? 1.19, ms = m.sensor ?? 2.47, mcu = m.cuenta ?? 2.95;
    const w = -0.75;   // rad/s: la rueda rueda despacio hacia delante
    RU.set({ giro: w * tl, pinza: 0.3 });
    // cámara: la rueda entera de frente y 3/4 → la rodea por delante hasta verla por dentro (la corona) → se acerca al sensor
    const g1 = eio(sm(tl, 0.15, mc + 0.35)), g2 = eio(sm(tl, ms - 0.25, ms + 0.9));
    const az = lerp(0.40, 2.30, g1) - 0.10 * g2, el = lerp(0.08, 0.22, g1) - 0.06 * g2;
    const pCor = C.clone().add(V(0, 0.01, MED.ZCOR)), pSen = C.clone().add(V(Math.cos(MED.AS) * 0.075, Math.sin(MED.AS) * 0.075, MED.ZCOR));
    const obj = C.clone().lerp(pCor, g1).lerp(pSen, g2 * 0.7);
    const dist = lerp(2.25, 0.95, g1) * lerp(1, 0.52, g2);
    camara(S, orbita(obj, dist, az, el), obj, 30);
    const rot = [], k = dist / 0.95;
    const opC = sm(tl, mc - 0.05, mc + 0.2) * (1 - sm(tl, ms + 0.5, ms + 0.8)), opS = sm(tl, ms - 0.05, ms + 0.2);
    if (opC > 0) { const pc = RU.anclas.corona(-Math.PI * 0.62), pl = pc.clone().add(V(0.05 * k, -0.11 * k, -0.02)); rot.push({ txt: 'CORONA DENTADA', punto: true, pos: pl.clone().add(V(0, -0.014 * k, 0)), w: 0.21 * k, op: opC, linea: pc, lineaDesde: pl }); }
    if (opS > 0) { const ps = RU.anclas.sensor(), pl = ps.clone().add(V(0.07 * k, 0.10 * k, 0)); rot.push({ txt: 'SENSOR', punto: true, pos: pl.clone().add(V(0, 0.012 * k, 0)), w: 0.12 * k, op: opS, linea: ps, lineaDesde: pl }); }
    if (tl > mcu) { const n = Math.floor(Math.abs(w) * (tl - mcu) / (Math.PI * 2 / MED.DIENTES)) + 1, pt = RU.anclas.puntaSensor(); rot.push({ txt: String(n), sub: 'DIENTES', grande: true, pos: pt.clone().add(V(0.0, 0.085 * k, 0.06 * k)), w: 0.13 * k, op: sm(tl, mcu, mcu + 0.12) }); }
    return { entorno: o.ent || 'softbox', entornoOpc: { int: o.intEnt ?? 0.8, rot: o.rotEnt ?? Math.PI }, rotulos: rot, exposicion: 1.0 };
  }
  if (nombre === 'gira') {
    // «la deja girar (0,46)… y vuelve (1,35) a apretar (1,82)»: sin neumático ni llanta; el disco gira y la pinza vuelve a morder
    const mg = m.girar ?? 0.46, ma = m.apretar ?? 1.82;
    const suelta = sm(tl, mg - 0.2, mg + 0.05), aprieta = sm(tl, ma - 0.06, ma + 0.04);
    // velocidad: 0 → 1,6 vueltas/s al soltar; al apretar, frena en seco
    const t1 = Math.max(0, Math.min(tl, ma) - (mg - 0.1)), t2 = Math.max(0, tl - ma);
    const ang = -(Math.PI * 2) * (1.6 * Math.max(0, t1 - 0.12) + 0.25 * Math.min(t2, 0.15));
    RU.set({ giro: ang, pinza: Math.max(1 - suelta, aprieta), hueco: 0.0028, sinRueda: true });
    // encuadre: la pinza (a las 10, detrás del eje) y el disco en el centro del cuadro, sin cortar la pinza por el borde
    const u = tl / (o.dur || 2.5), obj = C.clone().add(V(-0.065, 0.045, 0.0));
    const az = lerp(0.26, 0.14, u), dist = lerp(1.10, 0.98, eo(u));
    camara(S, orbita(obj, dist, az, 0.20), obj, 30);
    const pp = RU.anclas.pinzaFuera(), pl = pp.clone().add(V(0.03, 0.12, 0.02));
    const rot = [{ txt: 'PINZA', punto: true, pos: pl.clone().add(V(0, 0.012, 0)), w: 0.10, op: sm(tl, 0.05, 0.3), linea: pp, lineaDesde: pl }];
    return { entorno: o.ent || 'softbox', entornoOpc: { int: o.intEnt ?? 0.8, rot: o.rotEnt ?? Math.PI }, rotulos: rot };
  }
  // vista general (laboratorio)
  RU.set({ giro: tl * 0.5, pinza: 1 });
  camara(S, orbita(C, 2.5, 0.45, 0.12), C, 30);
  return { entorno: 'softbox', entornoOpc: { int: 0.8, rot: Math.PI } };
}
