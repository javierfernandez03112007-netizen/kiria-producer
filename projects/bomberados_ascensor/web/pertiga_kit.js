// KIT de la pértiga y la cizalla: geometría fundida por material (copiado y adaptado de bomberados_2027/web/escala_kit.js) y tres materiales con suciedad, arañazos y relieve hechos en el sombreador, en metros del objeto.
//   P = new Piezas(); P.add(geo, 'fibra' | 'goma' | 'acero', { c: color, s: suciedad 0–1, r: aspereza −0,3…0,3 }); P.monta(G, mats)      · etiqueta(): pegatina curva sobre un tubo
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
export const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), mx = (a, b, k) => a + (b - a) * k, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const C = new THREE.Color();
export class Piezas {
  constructor() { this.L = {}; }
  add(g, m, { c = 0xffffff, s = 0.5, r = 0 } = {}) {
    const n = g.attributes.position.count; if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    C.set(c); const co = new Float32Array(n * 3), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { co[i * 3] = C.r; co[i * 3 + 1] = C.g; co[i * 3 + 2] = C.b; a[i * 2] = s; a[i * 2 + 1] = r; }
    g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 2)); (this.L[m] ||= []).push(g); return g;
  }
  monta(G, M) { let n = 0; for (const k in this.L) { const g = mergeGeometries(this.L[k].map(q => { const u = q.index ? q : q; return u; })), o = new THREE.Mesh(g, M[k]); o.name = k; o.castShadow = o.receiveShadow = true; G.add(o); n += g.index.count / 3; } this.L = {}; return n; }
}
// revolución alrededor de +Z; perfil [[r, z], …] de z menor a mayor. uv: (metros alrededor, metros a lo largo)
export function torno(P, seg = 28, corte = 38) {
  const n = P.length, S = []; for (let i = 0; i + 1 < n; i++) { const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy) || 1e-9; S.push([dy / l, -dr / l, l]); }
  const cc = Math.cos(corte * Math.PI / 180), nv = (i, j) => { const a = S[i], b = S[j]; if (!b || a[0] * b[0] + a[1] * b[1] < cc) return a; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, R = Math.max(...P.map(p => p[0]));
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i + 1 < n; i++) { const A = P[i], B = P[i + 1], na = nv(i, i - 1), nb = nv(i, i + 1), b = pos.length / 3;
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); pos.push(A[0] * c, A[0] * s, A[1], B[0] * c, B[0] * s, B[1]); nor.push(na[0] * c, na[0] * s, na[1], nb[0] * c, nb[0] * s, nb[1]); uv.push(j / seg * TAU * R, A[1], j / seg * TAU * R, B[1]); }
    for (let j = 0; j < seg; j++) { const a = b + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// tubo por una lista densa de puntos del plano XZ [[x, z], …], de radio r(i 0–1) y sección ovalada opcional (ky: alto / ancho); y: altura del plano; tapas: cierra con media esfera
export function tuboXZ(Q, r, rad = 16, { ky = 1, y = () => 0, tapas = false } = {}) {
  const n = Q.length, pos = [], nor = [], uv = [], idx = []; let L = 0; const T = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const F = Q.map((q, i) => { if (i) L += Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1]); return { x: q[0], z: q[1], t: T[i], r: r(i / (n - 1)), L, y: y(i / (n - 1)), nt: 0 }; });
  if (tapas) for (const e of [0, 1]) { const b = e ? F[F.length - 1] : F[0], s = e ? 1 : -1, H = []; for (let k = 1; k <= 6; k++) { const a = k / 6 * Math.PI / 2 * 0.998; H.push({ ...b, x: b.x + b.t[0] * s * b.r * Math.sin(a), z: b.z + b.t[1] * s * b.r * Math.sin(a), r: b.r * Math.cos(a), L: b.L + s * b.r * a, nt: s * Math.tan(a) }); } e ? F.push(...H) : F.unshift(...H.reverse()); }
  for (const f of F) for (let j = 0; j <= rad; j++) { const a = j / rad * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), nx = f.t[1], nz = -f.t[0]; pos.push(f.x + nx * f.r * c, f.y + f.r * ky * s, f.z + nz * f.r * c); const k = 1 / Math.hypot(1, f.nt); nor.push((nx * c + f.t[0] * f.nt) * k, s * k, (nz * c + f.t[1] * f.nt) * k); uv.push(a * 0.0155, f.L); }
  for (let i = 0; i + 1 < F.length; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); // sentido hacia fuera
  { const p = [0, 1, 2].map(k => V(...pos.slice(idx[k] * 3 + (rad + 1) * 3 * 8, idx[k] * 3 + (rad + 1) * 3 * 8 + 3))), c = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])), m = idx[0] * 3 + (rad + 1) * 3 * 8; if (c.dot(V(nor[m], nor[m + 1], nor[m + 2])) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); } }
  return g;
}
// chapa de contorno [[x, z], …] en el plano XZ, de y0 a y1, con el canto matado b
export function chapa(P, huecos, y0, y1, b = 0.0008) {
  const pon = (s, L) => { L.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; }, s = pon(new THREE.Shape(), P); for (const h of huecos || []) s.holes.push(pon(new THREE.Path(), h));
  const e = y1 - y0, g = new THREE.ExtrudeGeometry(s, { depth: e - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2 }); g.translate(0, 0, b); const q = toCreasedNormals(g, 0.6), p = q.attributes.position.array, n = q.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) { const z = p[i + 2]; if (Math.abs(p[i + 5] - z) < 1e-6 && Math.abs(p[i + 8] - z) < 1e-6 && (z < 1e-6 || z > e - 1e-6)) for (let k = 0; k < 9; k += 3) { n[i + k] = n[i + k + 1] = 0; n[i + k + 2] = z > e / 2 ? 1 : -1; } }
  const h = mergeVertices(q, 1e-5); h.rotateX(Math.PI / 2); h.translate(0, y1, 0); return h;          // (x, y, z) → (x, −z, y): la forma cae en XZ
}
export const catm = (P, n) => { const c = new THREE.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(n).map(p => [p.x, p.z]); };

// ------------------------------------------------------------------ materiales
// el ruido de valor de siempre, HORNEADO: una lectura de textura en vez de ocho cuentas por muestra (en la CPU, unas 4 veces más barato). ruidoT('nK') → GLSL de nK(vec3); el uniform es uNz: { value: ruidoTex() }
let NZ = null; export function ruidoTex() { if (NZ) return NZ; const N = 256, a = new Uint8Array(N * N), d = new Uint8Array(N * N * 4); let e = 1779033703; for (let i = 0; i < a.length; i++) { e ^= e << 13; e ^= e >>> 17; e ^= e << 5; a[i] = (e >>> 9) & 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = a[y * N + x]; d[i + 1] = a[((y + 239) % N) * N + (x + 37) % N]; d[i + 3] = 255; }
  NZ = new THREE.DataTexture(d, N, N); NZ.wrapS = NZ.wrapT = THREE.RepeatWrapping; NZ.magFilter = NZ.minFilter = THREE.LinearFilter; NZ.generateMipmaps = false; NZ.needsUpdate = true; return NZ; }
export const ruidoT = n => `uniform sampler2D uNz; float ${n}(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 r = textureLod(uNz, (i.xy + vec2(37.0, 239.0) * mod(i.z, 256.0) + f.xy + 0.5) / 256.0, 0.0).xy; return mix(r.x, r.y, f.z); }`;
const RUI = ruidoT('nK');
const CUERPO = {
  // tubo de fibra de vidrio bobinada: mechas cruzadas a ±50° y mechas largas, bajo una resina naranja algo transparente; rozaduras a lo largo
  fibra: `float a1 = vKu.x + vKu.y * 0.84, b1 = vKu.x - vKu.y * 0.84; float fh = nK(vec3(a1 * 1150.0, b1 * 26.0, 3.0)), fg = nK(vec3(b1 * 1150.0, a1 * 26.0, 9.0)), fl = nK(vec3(vKu.x * 900.0, vKu.y * 14.0, 5.0)); float mec = nK(vec3(a1 * 150.0, b1 * 7.0, 1.0)), me2 = nK(vec3(b1 * 150.0, a1 * 7.0, 2.0));
    float fi = (0.5 * max(fh, fg) + 0.28 * fl + 0.32 * max(mec, me2)) - 0.62; diffuseColor.rgb *= 1.0 + 0.62 * fi * cerca + 0.14 * (mec - me2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.36, 0.13), 0.34 * smoothstep(0.80, 0.97, max(fh, fg)) * cerca);
    float ra = smoothstep(0.80, 0.86, nK(vec3(vKp.x * 520.0, vKp.y * 520.0, vKp.z * 9.0))) * smoothstep(0.42, 0.75, nK(vKp * 17.0 + 4.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.42, 0.24), 0.42 * ra * cerca); hK0 = 0.00010 * (max(fh, fg) + fl) * cerca - 0.00010 * ra * cerca; asp += 0.26 * ra - 0.04 * fi;`,
  // goma y plástico: poro, tacto pulido donde se agarra, polvo claro en lo hondo
  goma: `float po = nK(vKp * 950.0), an = nK(vKp * 46.0); diffuseColor.rgb *= 0.92 + 0.16 * an; float roz = smoothstep(0.62, 0.90, nK(vKp * 130.0 + 7.0)) * smoothstep(0.40, 0.7, nK(vKp * 23.0)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.012, 0.6 * roz); hK0 = (0.00012 * po + 0.00016 * nK(vKp * 210.0)) * cerca; asp += 0.16 * roz - 0.14 * smoothstep(0.45, 0.8, an);`,
  // acero: forjado, con el grano, arañazos finos y pintas de óxido en lo que tiene la «s» alta
  acero: `float g1 = nK(vKp * 420.0), g2 = nK(vKp * 90.0), rr = nK(vec3(vKp.x * 1500.0, vKp.y * 200.0, vKp.z * 60.0)); diffuseColor.rgb *= 0.80 + 0.30 * g2 + 0.14 * (rr - 0.5) * cerca; float ox = smoothstep(0.60, 0.95, 0.4 * nK(vKp * 520.0 + 2.0) + 0.4 * nK(vKp * 1100.0) + 0.3 * nK(vKp * 38.0 + 3.0)) * vKs.x; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.052, 0.034), 0.50 * ox); hK0 = (0.00014 * g1 + 0.00030 * g2) * cerca * vKs.x; asp += 0.35 * ox + 0.10 * (g2 - 0.5); met = 1.0 - 0.6 * ox;`,
};
function mate(tipo, o) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => { s.uniforms.uNz = { value: ruidoTex() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aS; varying vec3 vKp; varying vec2 vKu; varying vec2 vKs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKp = position; vKu = uv; vKs = aS;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vKp; varying vec2 vKu; varying vec2 vKs; ${RUI} float hK0 = 0.0, asp = 0.0, met = 1.0;`).replace('#include <color_fragment>', `#include <color_fragment>
      { float px = length(fwidth(vKp)), cerca = 1.0 - smoothstep(0.0009, 0.0032, px); asp = vKs.y; ${CUERPO[tipo]}
        float ma = smoothstep(0.30, 0.95, 0.42 * nK(vKp * 21.0 + 11.0) + 0.30 * nK(vKp * 95.0) + 0.28 * nK(vKp * 420.0)) * vKs.x; ${tipo === 'acero' ? '' : 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.155, 0.125, 0.098), 0.50 * ma);'} asp += 0.22 * ma; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + asp, 0.12, 1.0);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= met;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hK0) * r1 + dFdy(hK0) * r2)); }'); };
  // a contraluz: la resina con fibra deja pasar luz (el naranja sigue siendo naranja, no granate). Al sol no añade nada
  if (tipo === 'fibra') { const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float so = dot(reflectedLight.directDiffuse, vec3(0.3333)); reflectedLight.indirectDiffuse *= 1.0 + 0.45 * (1.0 - smoothstep(0.02, 0.16, so)); reflectedLight.indirectDiffuse += vec3(0.150, 0.047, 0.004) * (1.0 - smoothstep(0.01, 0.12, so)); }'); }; }
  m.customProgramCacheKey = () => 'pertiga_' + tipo; return m;
}
export const materiales = () => ({
  fibra: mate('fibra', { color: 0xffffff, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.28, envMapIntensity: 0.9 }),
  goma: mate('goma', { color: 0xffffff, roughness: 0.66, clearcoat: 0, envMapIntensity: 0.8 }),
  acero: mate('acero', { color: 0xffffff, roughness: 0.40, metalness: 1, envMapIntensity: 1.0 }),
});
export const NARANJA = 0xc5480d, NEGRO = 0x17181a, GOMA = 0x1d1e20;

// ------------------------------------------------------------------ pegatinas: lienzo + parche curvo pegado a un tubo recto que va por +Z en (x0, y0)
export function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// ang: hacia dónde mira el centro (0 = +X, 90 = +Y) · alto: metros alrededor · inv: el texto corre hacia −Z (se lee desde ese lado con +Y arriba)
export function parche(r, z0, z1, ang, alto, { x0 = 0, y0 = 0, inv = true, v0 = 0, v1 = 1, n = 14 } = {}) {
  const pos = [], nor = [], uv = [], idx = [], A = alto / r, c = ang * Math.PI / 180; for (let i = 0; i <= n; i++) for (let j = 0; j <= 1; j++) { const a = c + (i / n - 0.5) * A, v = inv ? i / n : 1 - i / n; pos.push(x0 + r * Math.cos(a), y0 + r * Math.sin(a), j ? z1 : z0); nor.push(Math.cos(a), Math.sin(a), 0); uv.push(inv ? 1 - j : j, mx(v0, v1, v)); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
export const gasta = (x, w, h, n, sem) => { const az = i => { const v = Math.sin(i * 127.1 + sem) * 43758.5453; return v - Math.floor(v); }; for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${70 + az(i) * 40 | 0},${56 + az(i) * 30 | 0},44,${0.05 + 0.22 * az(i + 900)})`; x.fillRect(az(i + 100) * w, az(i + 300) * h, 2 + az(i + 500) * 60, 1 + az(i + 700) * 3); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n / 5; i++) { const e = az(i + 40) < 0.5; x.fillStyle = '#000'; x.beginPath(); x.ellipse(e ? az(i + 1100) * w : (az(i + 1300) < 0.5 ? 0 : w), e ? (az(i + 1200) < 0.5 ? 0 : h) : az(i + 1400) * h, 3 + 14 * az(i + 1500), 2 + 8 * az(i + 1600), az(i) * 3, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; };
export const matEtiqueta = t => new THREE.MeshPhysicalMaterial({ map: t, alphaTest: 0.5, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
// el doble triángulo de «material para trabajos en tensión»
export const dobleTri = (x, a, b, e) => { for (const k of [1, 0.52]) { x.beginPath(); x.moveTo(a, b - e * k); x.lineTo(a + e * 1.02 * k, b + e * 0.78 * k); x.lineTo(a - e * 1.02 * k, b + e * 0.78 * k); x.closePath(); x.stroke(); } };
// perfil de una empuñadura de goma con anillos, de z0 a z1
export const punoPerfil = (z0, z1, r, ri, paso = 0.0092, hondo = 0.0013) => { const P = [[ri, z0], [r + 0.0012, z0 + 0.0004], [r + 0.0024, z0 + 0.003], [r + 0.0024, z0 + 0.007], [r, z0 + 0.011]]; const n = Math.floor((z1 - z0 - 0.026) / paso), a = z0 + 0.013; for (let i = 0; i < n; i++) { const z = a + i * paso; P.push([r, z], [r + 0.0002, z + paso * 0.62], [r - hondo, z + paso * 0.70], [r - hondo, z + paso * 0.92]); } P.push([r, z1 - 0.011], [r + 0.0024, z1 - 0.007], [r + 0.0024, z1 - 0.003], [r + 0.0012, z1 - 0.0004], [ri, z1]); return P; };

// ------------------------------------------------------------------ EL PUÑO EN UN TUBO. agarre() de epi_electrico.js cierra los dedos alrededor de una CAJA, y en un tubo el pulgar se mete dentro. Esto parte de él y vuelve a
// cerrar los cinco dedos con los vértices de verdad del guante contra un cilindro de radio r (el eje del tubo = el +Y de la pieza, hacia el pulgar). Se calcula UNA vez por mano. → lo mismo que agarre(): lleva, lleva2, qMano, pieza…
import { agarre, manoReposo } from './epi_electrico.js';
export function puno(THREE, P, s, { r = 0.0193, d = 0.106, n = 0.049, l = 0, guante = 0.0024, holgura = 0.0004 } = {}) {
  const A = agarre(THREE, P, s, { medio: [r + 0.003, 0.055, r + 0.003], d, n, l, tope: [1.25, 1.35, 0.95], pulgar: 0.5 }), M = manoReposo(THREE, P, s), k = M.k, Q4 = THREE.Quaternion, B = P.rest, cen = M.h.clone().addScaledVector(M.d, d * k).addScaledVector(M.n, n * k).addScaledVector(M.l, l * k), R = r + guante + holgura;
  const g = P.mesh.geometry, X = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, VV = {}, id = {}; for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const m = `finger${f}-${j}.${s}`; id[P.C.huesos.findIndex(b => b.n === m)] = m; VV[m] = []; }
  for (let i = 0; i < X.count; i++) { let b = -1, w = 0; for (let j = 0; j < 4; j++) if (SW.getComponent(i, j) > w) { w = SW.getComponent(i, j); b = SI.getComponent(i, j); } if (id[b]) VV[id[b]].push(V(X.getX(i), X.getY(i), X.getZ(i)).sub(B[id[b]].h)); }
  const nm = (f, j) => `finger${f}-${j}.${s}`, v = V(0, 0, 0), dist = p => { v.copy(p).sub(cen); return v.addScaledVector(M.l, -v.dot(M.l)).length() - R; };
  const cad = (f, an) => { const o = [], q = new Q4(); let p = B[nm(f, 1)].h.clone(); for (let j = 1; j <= 3; j++) { q.multiply(an[j - 1]); o.push({ p: p.clone(), q: q.clone() }); if (j < 3) p.add(B[nm(f, j + 1)].h.clone().sub(B[nm(f, j)].h).applyQuaternion(q)); else o.fin = p.clone().add(B[nm(f, 3)].t.clone().sub(B[nm(f, 3)].h).applyQuaternion(q)); } return o; }, w = V(0, 0, 0);
  const hondo = (f, an, j0) => { const c = cad(f, an); let m = 9; for (let j = j0; j < 3; j++) for (const x of VV[nm(f, j + 1)]) m = Math.min(m, dist(w.copy(x).applyQuaternion(c[j].q).add(c[j].p))); return m; };
  for (let f = 2; f <= 5; f++) { const an = [new Q4(), new Q4(), new Q4()], TO = [1.35, 1.65, 1.1]; for (let j = 0; j < 3; j++) { const b = B[nm(f, j + 1)], eje = V(0, 0, 0).crossVectors(b.t.clone().sub(b.h), M.n).normalize(); let a = 0; an[j].setFromAxisAngle(eje, a); if (hondo(f, an, j) < 0) { while (a > -0.45 && hondo(f, an, j) < 0) { a -= 0.02; an[j].setFromAxisAngle(eje, a); } } else { while (a < TO[j]) { a += 0.02; an[j].setFromAxisAngle(eje, a); if (hondo(f, an, j) < 0) { a -= 0.02; an[j].setFromAxisAngle(eje, a); break; } } } A.ang[nm(f, j + 1)].copy(an[j]); } }
  // el pulgar: abraza el tubo por el otro lado, pegado al índice; bajada a pasos con azar fijo
  { const otros = []; for (let f = 2; f <= 3; f++) { const c = cad(f, [1, 2, 3].map(j => A.ang[nm(f, j)])); otros.push([c[1].p, c[2].p], [c[2].p, c.fin]); } const seg = new THREE.Line3(), cp = V(0, 0, 0), meta = cen.clone().addScaledVector(M.n, (R + 0.010) * 0.93).addScaledVector(M.d, (R + 0.010) * 0.36).addScaledVector(M.l, 0.026 * k), TP = [0.95, 0.75, 0.85];
    const rot = u => { const a = Math.hypot(u[0], u[1], u[2]); return a < 1e-6 ? new Q4() : new Q4().setFromAxisAngle(V(u[0] / a, u[1] / a, u[2] / a), a); }, val = U => { const an = [0, 1, 2].map(j => rot(U.slice(j * 3, j * 3 + 3))), c = cad(1, an); let e = 0, toca = 9; for (let j = 0; j < 3; j++) { for (const x of VV[nm(1, j + 1)]) { const p = w.copy(x).applyQuaternion(c[j].q).add(c[j].p), h = dist(p); if (h < 0) e += h * h * (j === 0 ? 0.5 : 2); if (j === 2) toca = Math.min(toca, Math.abs(h)); } const a = Math.hypot(...U.slice(j * 3, j * 3 + 3)); e += 2e-6 * a * a + (a > TP[j] ? 1e-3 * (a - TP[j]) ** 2 : 0); const eje = V(...U.slice(j * 3, j * 3 + 3)), dd = B[nm(1, j + 1)].t.clone().sub(B[nm(1, j + 1)].h).normalize(); e += 8e-5 * eje.dot(dd) ** 2; }
        for (const [a, b] of otros) for (const p of [c.fin, c[2].p]) { seg.set(a, b).closestPointToPoint(p, true, cp); const h = cp.distanceTo(p) - 0.0215 * k; if (h < 0) e += 6 * h * h; } return e + 4 * toca * toca + 0.35 * c.fin.distanceToSquared(meta); };
    let U = new Array(9).fill(0), best = val(U), sem = 7; const az = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647 * 2 - 1; }; for (let i = 0; i < 1500; i++) { const p = 0.30 * Math.pow(1 - i / 1500, 1.5) + 0.006, N = U.map(x => x + (az() > -0.2 ? p * az() : 0)), e = val(N); if (e < best) { best = e; U = N; } }
    for (let j = 0; j < 3; j++) A.ang[nm(1, j + 1)].copy(rot(U.slice(j * 3, j * 3 + 3))); }
  return A;
}
