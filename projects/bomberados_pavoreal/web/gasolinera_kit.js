// Utilidades de la gasolinera (gasolinera.js y gasolinera_poste.js). Casi todo lo liso va en UNA malla con UN material: el color y el acabado
// (rugosidad, metal, suciedad, luz propia) son atributos por vértice, así cientos de piezas cuestan un solo dibujado.
//   pieza(L, geo, { c, r, m, s, e }, x, y, z, rx, ry, rz) apunta una pieza en la lista L · fundir(L, mat) → Mesh · caja(w, h, d, bisel) · letras(fuente, texto, o)
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const texC = (c, o = {}) => { const t = new THREE.CanvasTexture(c); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8; if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// ruido de valor que se repite cada (px, py) celdas
const hh = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export function vruido(x, y, px, py, s) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = ((i % px) + px) % px, b = (a + 1) % px, c = ((j % py) + py) % py, d = (c + 1) % py;
  return mx(mx(hh(a, c, s), hh(b, c, s), u), mx(hh(a, d, s), hh(b, d, s), u), v); }
export function fbm(x, y, px, py, oct, s) { let r = 0, a = 0.5, t = 0; for (let k = 0; k < oct; k++) { r += a * vruido(x * (1 << k), y * (1 << k), px << k, py << k, s + k * 7.3); t += a; a *= 0.5; } return r / t; }

// textura de ruido común: R manchas grandes · G manchas finas · B churretes (alargados en v) · A motas
let RUI = null;
export function ruido() {
  if (RUI) return RUI; const N = 256, D = new Uint8Array(N * N * 4), con = (x, k) => cl((x - 0.5) * k + 0.5) * 255;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, q = (j * N + i) * 4;
    D[q] = con(fbm(u * 4, v * 4, 4, 4, 5, 1), 1.9); D[q + 1] = con(fbm(u * 16, v * 16, 16, 16, 3, 2), 1.7); D[q + 2] = con(fbm(u * 40, v * 3, 40, 3, 3, 3), 1.9); D[q + 3] = con(vruido(u * 64, v * 64, 64, 64, 4), 1.2); }
  RUI = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); RUI.wrapS = RUI.wrapT = THREE.RepeatWrapping; RUI.generateMipmaps = true; RUI.minFilter = THREE.LinearMipmapLinearFilter; RUI.magFilter = THREE.LinearFilter; RUI.anisotropy = 2; RUI.needsUpdate = true; return RUI;
}

// caja con canto redondeado (44 triángulos): la normal pasa de una cara a otra por el bisel
export function caja(w, h, d, r = 0.012) {
  const a = w / 2, b = h / 2, c = d / 2, q = Math.min(r, a * 0.96, b * 0.96, c * 0.96), p = [], n = [], idx = [], id = (x, y, z, f) => ((x > 0 ? 4 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 1 : 0)) * 3 + f, S = [-1, 1];
  for (const x of S) for (const y of S) for (const z of S) { p.push(x * a, y * (b - q), z * (c - q), x * (a - q), y * b, z * (c - q), x * (a - q), y * (b - q), z * c); n.push(x, 0, 0, 0, y, 0, 0, 0, z); }
  const P = i => V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), tri = (i, j, k) => { const A = P(i), B = P(j), C = P(k), u = B.clone().sub(A).cross(C.clone().sub(A)); u.dot(A.add(B).add(C)) < 0 ? idx.push(i, k, j) : idx.push(i, j, k); }, quad = (i, j, k, l) => { tri(i, j, k); tri(i, k, l); };
  for (const s of S) { quad(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0)); quad(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1)); quad(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2));
    for (const u of S) { quad(id(-1, s, u, 1), id(1, s, u, 1), id(1, s, u, 2), id(-1, s, u, 2)); quad(id(s, -1, u, 0), id(s, 1, u, 0), id(s, 1, u, 2), id(s, -1, u, 2)); quad(id(s, u, -1, 0), id(s, u, 1, 0), id(s, u, 1, 1), id(s, u, -1, 1)); for (const v of S) tri(id(s, u, v, 0), id(s, u, v, 1), id(s, u, v, 2)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx); return g;
}
export const cil = (r0, r1, h, n = 20, abierto = false) => new THREE.CylinderGeometry(r1, r0, h, n, 1, abierto);   // r0: radio de abajo, r1: de arriba
export const tubo = (pts, r, n = 32, m = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal'), n, r, m);
// barra entre dos puntos
export function barra(a, b, r, n = 10) { const A = V(...a), d = V(...b).sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); return g; }

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Color();
// c: color (hex) o [r, g, b] lineal · r: rugosidad · m: metal · s: suciedad 0–1 · e: luz propia · h: veta y churretes a lo largo (piezas tumbadas)
export function pieza(L, g, o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (!g.index) { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g = mergeVertices(g, 1e-4); }
  else for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(_m.compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), V(1, 1, 1)));
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2), co = new Float32Array(n * 3), ac = new Float32Array(n * 4); Array.isArray(o.c) ? _c.setRGB(...o.c) : _c.set(o.c ?? 0xffffff);
  for (let i = 0; i < n; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)), up = ay > ax && ay > az; uv[i * 2] = up ? P.getX(i) : ax > az ? P.getZ(i) : P.getX(i); uv[i * 2 + 1] = up ? P.getZ(i) : P.getY(i); if (o.h) { const q = uv[i * 2]; uv[i * 2] = uv[i * 2 + 1]; uv[i * 2 + 1] = q; } co[i * 3] = _c.r; co[i * 3 + 1] = _c.g; co[i * 3 + 2] = _c.b; ac[i * 4] = o.r ?? 0.55; ac[i * 4 + 1] = o.m ?? 0; ac[i * 4 + 2] = o.s ?? 0.4; ac[i * 4 + 3] = o.e ?? 0; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setAttribute('aAc', new THREE.BufferAttribute(ac, 4)); L.push(g); return g;
}
export function fundir(L, mat, o = {}) { const m = new THREE.Mesh(mergeGeometries(L), mat); m.castShadow = o.sombra !== false; m.receiveShadow = o.recibe !== false; return m; }

// el material de todo lo liso: color y acabado por vértice + polvo abajo y en lo horizontal, churretes en lo vertical (o.glsl / o.uni: añadidos propios)
// o.esc: escala del ruido (1 para lo que se ve de lejos; 4–6 para primeros planos)
export function matLiso(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...(o.mat || {}) });
  m.onBeforeCompile = s => {
    s.uniforms.uRui = { value: ruido() }; Object.assign(s.uniforms, o.uni || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aAc; varying vec4 vAc; varying vec2 vUm; varying vec3 vWp; varying float vNy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAc = aAc; vUm = uv; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vNy = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vAc; varying vec2 vUm; varying vec3 vWp; varying float vNy; uniform sampler2D uRui;\n${o.cab || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 r1 = texture2D(uRui, vUm * ${(0.21 * (o.esc || 1)).toFixed(3)}), r2 = texture2D(uRui, vUm * vec2(1.3, 0.9) * ${(o.esc || 1).toFixed(2)} + 0.37); float hz = smoothstep(0.6, 0.95, abs(vNy));
        float suc = vAc.z * clamp(mix(0.5 * smoothstep(0.42, 0.85, r1.b) * (0.4 + r2.g) * smoothstep(0.22, 0.7, vWp.y) + 0.55 * smoothstep(0.75, 0.0, vWp.y) * (0.35 + r2.r), 0.22 + 0.75 * smoothstep(0.35, 0.8, 0.6 * r1.r + 0.4 * r2.g), hz) + 0.10 * r2.g, 0.0, 0.92);
        diffuseColor.rgb *= mix(0.93 + 0.14 * r1.g, 0.86 + 0.26 * texture2D(uRui, vUm * vec2(3.1, 0.13) * ${(o.esc || 1).toFixed(2)}).b, vAc.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.155, 0.135, 0.108) * (0.7 + 0.6 * r2.r), suc * 0.8); diffuseColor.rgb *= 1.0 + (0.34 * (r2.a - 0.5) + 0.22 * (r1.a - 0.5)) * smoothstep(0.78, 0.88, vAc.x);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(vAc.x * (0.86 + 0.28 * r2.g), 0.93, suc), 0.05, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAc.y * (1.0 - suc);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vAc.w;\n${o.glsl || ''}`);
  };
  m.customProgramCacheKey = () => 'gasLiso' + (o.clave || '') + (o.esc || 1); return m;
}

// ------------------------------------------------------------------ letras con volumen (de los .ttf/.otf de engine/fonts)
const FU = {};
const carga = a => { const l = new TTFLoader(); l.reversed = /otf$/.test(a); return l; };        // los .otf dan los contornos al revés: sin esto, las letras con hueco salen vaciadas
export const fuente = a => (FU[a] ??= carga(a).loadAsync(new URL('../../../engine/fonts/' + a, import.meta.url).href).then(j => new Font(j)));
// alto: de las mayúsculas (m) · ancho: del texto entero (escala en X; sin él, el natural) · sep: aire entre letras (fracción del alto) · fondo, bisel. Centradas en el origen, la cara delantera en z = fondo
export function letras(F, txt, { alto, ancho = 0, fondo = 0.05, bisel = 0.006, sep = 0, curva = 6 } = {}) {
  const forma = s => F.generateShapes(s, 100), caj = L => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const s of L) for (const p of s.getPoints(4)) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); } return [a, b, c, d]; };
  const H = caj(forma('H')), k = alto / (H[3] - H[2]), data = F.data, av = c => (data.glyphs[c] || data.glyphs['?']).ha * 100 / data.resolution; let x = 0; const S = [];
  for (const c of txt) { if (c !== ' ') S.push(...forma(c).map(s => [s, x])); x += av(c) + sep * (H[3] - H[2]); }
  let a = 1e9, b = -1e9; for (const [s, dx] of S) { const q = caj([s]); a = Math.min(a, q[0] + dx); b = Math.max(b, q[1] + dx); }
  const kx = ancho ? ancho / (b - a) : k, L = S.map(([s, dx]) => { const T = (p) => new THREE.Vector2((p.x + dx - (a + b) / 2) * kx, (p.y - (H[2] + H[3]) / 2) * k), d = s.extractPoints(curva), n = new THREE.Shape(d.shape.map(T)); n.holes = d.holes.map(h => new THREE.Path(h.map(T)));
    const g = new THREE.ExtrudeGeometry(n, { depth: Math.max(0.001, fondo - bisel), bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 2, curveSegments: 1 }); return g; });
  const g = mergeGeometries(L); g.userData = { ancho: (b - a) * kx }; return g;
}
// el mismo texto, en silueta sobre un lienzo (para la sombra pintada bajo las letras): x, y en píxeles, centrado
export function trazo(ctx, g, px, x0, y0) { const p = g.attributes.position, n = g.attributes.normal; ctx.beginPath(); for (let i = 0; i < p.count; i += 3) { if (n.getZ(i) < 0.9 || n.getZ(i + 1) < 0.9) continue; for (let k = 0; k < 3; k++) ctx[k ? 'lineTo' : 'moveTo'](x0 + p.getX(i + k) * px, y0 - p.getY(i + k) * px); ctx.closePath(); } ctx.fill(); }
