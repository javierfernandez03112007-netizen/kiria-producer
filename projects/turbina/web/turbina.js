// «La turbina»: LA TURBINA DE ALTA PRESIÓN, a su medida real (un motor grande de avión de pasajeros): disco de superaleación forjado y
// torneado con 68 ranuras en abeto, sus 68 álabes, la corona de álabes fijos de delante (distribuidor: dirige el gas), la carcasa por
// dentro y el gas caliente (estelas naranjas que corren hacia +x). Planos 'fuego', 'palas', 'fusion', 'disco' y 'autobus' (historia.js).
// Ejes: eje del motor = x (el gas va hacia +x), arriba +y, centro del disco en el origen. Metros.
// El álabe es el de alabe.js (alabeGeo / ALABE) en cuanto existe; si no, uno provisional con la misma colocación.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { torno, tubo, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd, camara } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const cil = (x, r, a) => V(x, r * Math.cos(a), r * Math.sin(a));   // punto en coordenadas del motor (x, radio, ángulo desde +y hacia +z)

// ------------------------------------------------------------------ medidas
const PROV = { rPie: 0.2985, rPlataforma: 0.345, rPunta: 0.40, cuerda: 0.038, envergadura: 0.055, paso: TAU / 68, n: 68 };
let A = { ...PROV };        // medidas del álabe (las de alabe.js si existe)
let AL = null;              // módulo alabe.js
const N = 68;
const NGV = { n: 40, x0: -0.100, x1: -0.050 };        // distribuidor: borde de ataque y de salida
const CARC = { r: 0.4015 };                            // carcasa sobre las puntas (holgura de 1,5 mm)

// línea de corriente del gas: tan(ángulo de giro) sube a 2,75 (≈ 70°) en el distribuidor y baja a ≈ 0,2 al cruzar el rotor.
// F(x) = desplazamiento tangencial (m) acumulado; la misma función da la línea media de los álabes fijos y las estelas del gas
const Gi = s => s <= 0 ? 0 : s < 1 ? s * s * s - 0.5 * s * s * s * s : s - 0.5;
let XR0 = -0.0215, XR1 = 0.0215;   // rotor (se ajusta al álabe)
const Fgas = x => 2.75 * (NGV.x1 - NGV.x0) * Gi((x - NGV.x0) / (NGV.x1 - NGV.x0)) - 2.55 * (XR1 - XR0) * Gi((x - XR0) / (XR1 - XR0));

// ------------------------------------------------------------------ utilidades de geometría
// (a, b, c) → (c, a, b): el eje z de torno / ExtrudeGeometry pasa a ser el eje x del motor (giro propio, sin espejo)
function aEjeX(g) {
  for (const k of ['position', 'normal']) { const a = g.attributes[k]; if (!a) continue; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); a.setXYZ(i, z, x, y); } a.needsUpdate = true; }
  g.boundingBox = null; g.boundingSphere = null; return g;
}
// tangente = dirección circunferencial (para el brillo anisótropo del torneado), ortogonal a la normal
function tangentesCirc(g) {
  const p = g.attributes.position, n = g.attributes.normal, t = new Float32Array(p.count * 4), T = V(), Nn = V();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i), r = Math.hypot(y, z) || 1;
    Nn.set(n.getX(i), n.getY(i), n.getZ(i)); T.set(0, -z / r, y / r); T.addScaledVector(Nn, -Nn.dot(T));
    if (T.lengthSq() < 0.01) { T.set(1, 0, 0); T.addScaledVector(Nn, -Nn.dot(T)); }
    T.normalize(); t[i * 4] = T.x; t[i * 4 + 1] = T.y; t[i * 4 + 2] = T.z; t[i * 4 + 3] = 1;
  }
  g.setAttribute('tangent', new THREE.BufferAttribute(t, 4)); return g;
}
// barra (cilindro) entre dos puntos
function barra(p, q, r, mat, seg = 12) {
  const d = q.clone().sub(p), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true), mat);
  m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const HANG = { cable: 2.6, eslinga: 1.7, giro: 0.62 };   // el autobús colgado: largo del cable, alto de las eslingas, giro del autobús
const noIdx = g => (g.index ? g.toNonIndexed() : g);
const soloPNU = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
const fusiona = gs => mergeGeometries(gs.map(g => soloPNU(noIdx(g))));

// ------------------------------------------------------------------ texturas (procedurales, una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  { const w = 256, a = ruido(w, w, 32, 3, 1), b = ruido(w, w, 16, 4, 2), c = ruido(w, w, 8, 3, 3);
    TX.gas = texDe(a, w, w, (v, i) => [v, b[i], c[i]]); TX.gas.generateMipmaps = false; TX.gas.minFilter = THREE.LinearFilter; TX.gas.anisotropy = 1; }
  { const w = 256, n = ruido(w, w, 5, 3, 5), m = ruido(w, w, 40, 3, 6); TX.rug = texDe(n, w, w, (v, i) => 0.78 + 0.28 * v + 0.12 * m[i]); }
  // marcas de torno (anillos finos en v) → mapa de normales
  { const w = 8, H = 1024, h = new Float32Array(w * H); let ph = 0;
    for (let y = 0; y < H; y++) { ph += 0.9 + rnd(y) * 0.5; const v = 0.5 + 0.5 * Math.sin(ph) * (0.6 + 0.4 * rnd(y * 3.1)); for (let x = 0; x < w; x++) h[y * w + x] = v * 0.25; }
    TX.torno = normalMap(h, w, H, 1.0); }
  // cable de acero: cordones en hélice
  { const w = 128, H = 128, h = new Float32Array(w * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const s = ((x / w) * 6 + (y / H) * 6) % 1, k = ((x / w) * 36 - (y / H) * 30) % 1; h[y * w + x] = 0.8 * Math.sin(Math.PI * s) ** 0.6 + 0.15 * Math.sin(Math.PI * k); }
    TX.cable = normalMap(h, w, H, 3.0); }
  return TX;
}

// ------------------------------------------------------------------ materiales
// el metal caliente: emisivo de cuerpo negro por dentro del material (más en el borde de ataque); aCalor = (cuerpo, borde de ataque)
const UC = { calor: { value: 0 }, borde: { value: 0 }, ox: { value: 0 }, col: { value: new THREE.Color(1.0, 0.16, 0.025) }, colB: { value: new THREE.Color(1.0, 0.30, 0.06) }, tex: { value: null } };
function conCalor(mat, k = 1, clave = 'calor') {
  mat.onBeforeCompile = s => {
    s.uniforms.uCalor = UC.calor; s.uniforms.uBorde = UC.borde; s.uniforms.uOx = UC.ox; s.uniforms.uColC = UC.col; s.uniforms.uColB = UC.colB; s.uniforms.tRC = UC.tex;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCalor; varying vec2 vCalor; varying vec3 vPL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCalor = aCalor; vPL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCalor, uBorde, uOx; uniform vec3 uColC, uColB; uniform sampler2D tRC; varying vec2 vCalor; varying vec3 vPL;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.5, uOx);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float nC = texture2D(tRC, vPL.xz * 21.0 + vec2(vPL.y * 7.0, 0.0)).g;
          totalEmissiveRadiance += ${k.toFixed(3)} * (uColC * (uCalor * vCalor.x * (0.62 + 0.75 * nC)) + uColB * (uBorde * vCalor.y)); }`);
  };
  mat.customProgramCacheKey = () => clave + k;
  return mat;
}
let M = null;
function materiales() {
  const T = texturas(); UC.tex.value = T.gas;
  const R = {};
  // superaleación de níquel del álabe (monocristal fundido; el pie rectificado): gris claro algo cálido
  R.alabe = conCalor(new THREE.MeshStandardMaterial({ color: 0xbdb5aa, metalness: 1, roughness: 0.40, roughnessMap: T.rug }), 1, 'alabe');
  // disco forjado y torneado: anisótropo (el brillo se estira a lo largo del radio, como en una pieza de torno)
  R.disco = new THREE.MeshPhysicalMaterial({ color: 0xaaa59d, metalness: 1, roughness: 0.30, anisotropy: 0.55, anisotropyRotation: Math.PI / 2, normalMap: T.torno, normalScale: new THREE.Vector2(0.25, 0.25) });
  R.tornillo = new THREE.MeshStandardMaterial({ color: 0x9c9890, metalness: 1, roughness: 0.34 });
  // distribuidor: álabes fijos con revestimiento cerámico (blanco hueso, mate), más calientes que los del rotor
  R.ngv = conCalor(new THREE.MeshStandardMaterial({ color: 0xbfb19b, metalness: 0, roughness: 0.78, roughnessMap: T.rug }), 1.25, 'ngv');
  R.banda = conCalor(new THREE.MeshStandardMaterial({ color: 0x8c8274, metalness: 0.35, roughness: 0.6, roughnessMap: T.rug, side: THREE.DoubleSide }), 0.7, 'banda');
  // carcasa por dentro: metal oscuro y oxidado
  R.carcasa = new THREE.MeshStandardMaterial({ color: 0x3b352f, metalness: 0.75, roughness: 0.55, roughnessMap: T.rug, side: THREE.DoubleSide });
  R.negro = new THREE.MeshBasicMaterial({ color: 0x020202, side: THREE.DoubleSide });
  // autobús
  R.bus = new THREE.MeshPhysicalMaterial({ color: 0x7a2520, roughness: 0.42, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.14 });
  R.cristal = new THREE.MeshPhysicalMaterial({ color: 0x0b0e11, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 });
  R.busNegro = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.62, metalness: 0 });
  R.goma = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.86, metalness: 0 });
  R.llanta = new THREE.MeshStandardMaterial({ color: 0x8d9094, roughness: 0.34, metalness: 0.95 });
  R.faro = new THREE.MeshPhysicalMaterial({ color: 0xc9c9c6, roughness: 0.12, metalness: 0.3, clearcoat: 1 });
  R.piloto = new THREE.MeshPhysicalMaterial({ color: 0x3a0b08, roughness: 0.15, metalness: 0, clearcoat: 1 });
  R.acero = new THREE.MeshStandardMaterial({ color: 0x9a9da2, metalness: 1, roughness: 0.36 });
  const cab = T.cable.clone(); cab.repeat.set(1, 260); cab.needsUpdate = true;
  R.cable = new THREE.MeshStandardMaterial({ color: 0x8e9195, metalness: 1, roughness: 0.42, normalMap: cab, normalScale: new THREE.Vector2(1.2, 1.2) });
  const cab2 = T.cable.clone(); cab2.repeat.set(1, 140); cab2.needsUpdate = true;
  R.eslinga = new THREE.MeshStandardMaterial({ color: 0x86898d, metalness: 1, roughness: 0.45, normalMap: cab2, normalScale: new THREE.Vector2(1.0, 1.0) });
  return R;
}
// LOS MATERIALES DEL ÁLABE: los de alabe.js (los mismos que en los planos de la pala: perfil y plataforma con revestimiento cerámico, el
// resto metal; agujeros de refrigeración pintados; calor(k) = brillo de cuerpo negro). Encima: el borde de ataque más caliente (uBorde,
// sale de uv1: s = 0,5 es el borde de ataque) y el metal algo oscurecido por el calor (uOx)
let MA = null, MAT_ALABE = null;
const UB = { borde: { value: 0 }, ox: { value: 0 }, oxK: { value: 0.55 }, bajo: { value: 1 }, col: { value: new THREE.Color(1.0, 0.20, 0.035) } };
function conBorde(mat, k) {
  mat.onBeforeCompile = s => {
    s.uniforms.uBorde = UB.borde; s.uniforms.uOx = UB.ox; s.uniforms.uOxK = UB.oxK; s.uniforms.uBajo = UB.bajo; s.uniforms.uColB = UB.col;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBorde, uOx, uOxK, uBajo; uniform vec3 uColB;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, uOxK, uOx);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef USE_EMISSIVEMAP
        { float sB = vEmissiveMapUv.x - 0.5, tB = vEmissiveMapUv.y;
          float le = exp(-sB * sB / 0.0011) * smoothstep(0.5, 0.53, tB) * (0.5 + 0.5 * sin(3.14159 * clamp((tB - 0.5) * 1.7 + 0.1, 0.0, 1.0)));
          totalEmissiveRadiance *= mix(uBajo, 1.0, smoothstep(0.49, 0.53, tB));
          totalEmissiveRadiance += ${k.toFixed(3)} * uColB * uBorde * le; }
        #endif`);
  };
  mat.customProgramCacheKey = () => 'borde' + k;
}
function calorAlabe(k, borde, ox) {
  if (MA) { MA.calor(k); UB.borde.value = borde; UB.ox.value = ox; } else { UC.calor.value = k; UC.borde.value = borde; UC.ox.value = ox; }
}
const METALES_FUEGO = () => [M.alabe, M.disco, M.tornillo, M.ngv, M.banda, M.carcasa, ...(MA ? [MA.metal, MA.ceramica] : [])];

// ------------------------------------------------------------------ EL ÁLABE PROVISIONAL (hasta que exista alabe.js)
// perfil a la altura s (0 raíz … 1 punta): línea media de Bézier (entrada +b1, salida b2: desvía el gas ≈ 95°) y espesor NACA,
// lazo antihorario en (x, z): extradós (convexo, mira a +z) del borde de salida al de ataque, intradós del de ataque al de salida
function seccionProv(s, m) {
  const c = lerp(0.0395, 0.0368, s), b1 = lerp(36, 24, s) * D2R, b2 = lerp(-58, -64, s) * D2R, tm = lerp(0.25, 0.16, s);
  const a = c / (2 * Math.cos((b1 - b2) / 2)), P1 = [a * Math.cos(b1), a * Math.sin(b1)], P2 = [P1[0] + a * Math.cos(b2), P1[1] + a * Math.sin(b2)];
  const C = t => [2 * (1 - t) * t * P1[0] + t * t * P2[0], 2 * (1 - t) * t * P1[1] + t * t * P2[1]];
  const D = t => { const dx = 2 * (1 - t) * P1[0] + 2 * t * (P2[0] - P1[0]), dz = 2 * (1 - t) * P1[1] + 2 * t * (P2[1] - P1[1]), l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
  const h = t => 5 * tm * c * (0.2969 * Math.sqrt(t) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4) + 0.00035 * t;
  const sup = [], inf = [];
  for (let k = 0; k <= m; k++) { const t = (1 - Math.cos(Math.PI * k / m)) / 2, p = C(t), d = D(t), hh = h(t); sup.push([p[0] - d[1] * hh, p[1] + d[0] * hh]); inf.push([p[0] + d[1] * hh, p[1] - d[0] * hh]); }
  const L = [...sup.slice().reverse(), ...inf.slice(1)];
  let x0 = 1e9, x1 = -1e9, cz = 0, ar = 0;
  for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], cr = p[0] * q[1] - q[0] * p[1]; ar += cr; cz += (p[1] + q[1]) * cr; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  cz /= 3 * ar; const xm = (x0 + x1) / 2;
  return L.map(([x, z]) => [x - xm, z - cz]);
}
// pie en abeto: semiancho (m) según el radio, tres dientes por lado
const ABETO = [[0.3300, 0.0056], [0.3268, 0.0056], [0.3246, 0.0102], [0.3233, 0.0102], [0.3212, 0.0070], [0.3192, 0.0070], [0.3172, 0.0087], [0.3160, 0.0087],
  [0.3140, 0.0057], [0.3122, 0.0057], [0.3104, 0.0071], [0.3093, 0.0071], [0.3074, 0.0042], [0.3010, 0.0040], [0.2995, 0.0028], [0.2985, 0.0]];
function semianchoAbeto(y) {
  const L = ABETO; if (y >= L[0][0]) return L[0][1]; if (y <= L[L.length - 1][0]) return 0;
  for (let i = 1; i < L.length; i++) if (y >= L[i][0]) { const t = (y - L[i][0]) / (L[i - 1][0] - L[i][0]); return lerp(L[i][1], L[i - 1][1], t); }
  return 0;
}
function alabeProvisional(det) {
  const m = det === 'alto' ? 30 : det === 'medio' ? 18 : 11, ns = det === 'alto' ? 14 : det === 'medio' ? 8 : 4;
  const P = [], UV = [], I = [], rP = PROV.rPlataforma, rT = PROV.rPunta;
  let n = 0;
  for (let j = 0; j <= ns; j++) {
    const s = j / ns, y = lerp(rP - 0.0012, rT, s), sec = seccionProv(s, m); n = sec.length;
    sec.forEach(([x, z], k) => { P.push(x, y, z); UV.push(k / sec.length, s); });
  }
  for (let j = 0; j < ns; j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n, c = (j + 1) * n + k, d = (j + 1) * n + (k + 1) % n; I.push(a, c, b, b, c, d); }
  const perfil = new THREE.BufferGeometry(); perfil.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); perfil.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); perfil.setIndex(I); perfil.computeVertexNormals();
  // tapa de la punta
  const top = seccionProv(1, m), tri = THREE.ShapeUtils.triangulateShape(top.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const tp = [], tu = []; for (const f of tri) { const [a, b, c] = f.map(i => top[i]); const nyv = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); const o = nyv > 0 ? [a, b, c] : [a, c, b]; for (const q of o) { tp.push(q[0], rT, q[1]); tu.push(0, 0); } }
  const tapa = new THREE.BufferGeometry(); tapa.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tapa.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); tapa.computeVertexNormals();
  // plataforma, cuello y pie en abeto
  const plat = new RoundedBoxGeometry(0.045, 0.0048, 2 * (rP * Math.PI / 68 - 0.00015), 2, 0.0008); plat.translate(0, rP - 0.0024, 0);
  const cuello = new RoundedBoxGeometry(0.039, 0.0150, 0.0112, 2, 0.0012); cuello.translate(0, 0.3340, 0);
  const sh = new THREE.Shape(), ys = []; for (let y = 0.3300; y >= 0.2985; y -= 0.0002) ys.push(y);
  const suave = y => { let s = 0; for (let k = -3; k <= 3; k++) s += semianchoAbeto(y + k * 0.00012); return s / 7; };
  ys.forEach((y, i) => { const p = [y, -suave(y)]; i ? sh.lineTo(...p) : sh.moveTo(...p); });
  ys.slice().reverse().forEach(y => sh.lineTo(y, suave(y)));
  const pie = aEjeX(new THREE.ExtrudeGeometry(sh, { depth: 0.043, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0004, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -0.0215));
  const g = fusiona([perfil, tapa, plat, cuello, toCreasedNormals(pie, 0.5)]);
  return g;
}

// ------------------------------------------------------------------ análisis del álabe: pie (envolvente del abeto), borde de ataque, calor
let PIE = null;
function analizarAlabe(g, yMax) {
  g.computeBoundingBox();
  const p = g.attributes.position;
  let xa = 1e9, xb = -1e9, yb = 1e9;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < yMax) { xa = Math.min(xa, p.getX(i)); xb = Math.max(xb, p.getX(i)); yb = Math.min(yb, p.getY(i)); }
  // corte del pie por el plano x = medio: envolvente izquierda/derecha por alturas
  const idx = g.index, nT = idx ? idx.count / 3 : p.count / 3, vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  const x0 = (xa + xb) / 2 + 1.3e-5, dy = 0.0001, ny = Math.ceil((yMax - yb) / dy) + 1, zl = new Float32Array(ny).fill(1e9), zr = new Float32Array(ny).fill(-1e9);
  for (let t = 0; t < nT; t++) {
    const Q = [0, 1, 2].map(k => { const i = vi(t, k); return [p.getX(i) - x0, p.getY(i), p.getZ(i)]; }), pts = [];
    for (let k = 0; k < 3; k++) { const a = Q[k], b = Q[(k + 1) % 3]; if ((a[0] < 0) !== (b[0] < 0)) { const s = a[0] / (a[0] - b[0]); pts.push([a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]); } }
    if (pts.length !== 2) continue;
    const [a, b] = pts, y0 = Math.min(a[0], b[0]), y1 = Math.max(a[0], b[0]);
    if (y0 > yMax) continue;
    for (const q of pts) { const j = Math.round((q[0] - yb) / dy); if (j >= 0 && j < ny) { zl[j] = Math.min(zl[j], q[1]); zr[j] = Math.max(zr[j], q[1]); } }
    for (let j = Math.max(0, Math.ceil((y0 - yb) / dy)); j <= Math.min(ny - 1, Math.floor((y1 - yb) / dy)); j++) {
      const y = yb + j * dy, s = (y - a[0]) / ((b[0] - a[0]) || 1e-9), z = a[1] + (b[1] - a[1]) * s; zl[j] = Math.min(zl[j], z); zr[j] = Math.max(zr[j], z);
    }
  }
  for (let j = 0; j < ny; j++) if (zl[j] > 1e8) { let k = j; while (k > 0 && zl[k] > 1e8) k--; zl[j] = zl[k] < 1e8 ? zl[k] : 0; zr[j] = zr[k] > -1e8 ? zr[k] : 0; }
  PIE = { xa, xb, yb, dy, ny, zl, zr, yMax };
  XR0 = xa; XR1 = xb;
  return PIE;
}
// atributo de calor por vértice: x = cuerpo (perfil caliente, más a media altura; plataforma templada; el pie frío), y = borde de ataque
function atributoCalor(g) {
  const p = g.attributes.position, n = p.count, rP = A.rPlataforma, rT = A.rPunta, NB = 48, xm = new Float32Array(NB).fill(1e9);
  const bin = y => Math.min(NB - 1, Math.max(0, Math.floor((y - rP) / (rT - rP) * NB)));
  for (let i = 0; i < n; i++) { const y = p.getY(i); if (y > rP + 0.0008) { const b = bin(y); xm[b] = Math.min(xm[b], p.getX(i)); } }
  for (let b = 0; b < NB; b++) if (xm[b] > 1e8) xm[b] = b > 0 ? xm[b - 1] : 0;
  const c = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const y = p.getY(i), x = p.getX(i), s = (y - rP) / (rT - rP);
    let body, le = 0;
    if (s > 0.01) { body = 0.62 + 0.38 * Math.sin(Math.PI * cl(0.15 + s * 0.8)); le = Math.exp(-Math.max(0, x - xm[bin(y)]) / 0.0032) * (0.55 + 0.45 * Math.sin(Math.PI * cl(0.1 + s * 0.85))); }
    else body = 0.42 * Math.exp((y - rP) / 0.0045);
    c[i * 2] = body; c[i * 2 + 1] = le;
  }
  g.setAttribute('aCalor', new THREE.BufferAttribute(c, 2));
  return g;
}

// ------------------------------------------------------------------ EL DISCO (superaleación forjada, torneada; ranuras en abeto)
const HOLG = 0.00025;   // holgura entre el pie y la ranura (se ve como una línea oscura finísima)
function disco() {
  const G = new THREE.Group(), P = PIE, hw = Math.max(Math.abs(P.xa), Math.abs(P.xb)) + 0.0003;   // la llanta, 0,3 mm más ancha que el pie
  // LLANTA CON LAS RANURAS: contorno exterior que entra en cada ranura (envolvente del pie + holgura) y sale por la cabeza de los dientes
  const yTop = P.yb + (P.ny - 1) * P.dy;
  // flancos simplificados (Douglas–Peucker, 15 µm): la misma forma con muchos menos puntos
  const rdp = (L, tol) => { if (L.length < 3) return L; const [a, b] = [L[0], L[L.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-12;
    let im = 0, dm = 0; for (let i = 1; i < L.length - 1; i++) { const d = Math.abs((L[i][0] - a[0]) * dy - (L[i][1] - a[1]) * dx) / l; if (d > dm) { dm = d; im = i; } }
    return dm > tol ? [...rdp(L.slice(0, im + 1), tol).slice(0, -1), ...rdp(L.slice(im), tol)] : [a, b]; };
  const fl = [], fr = []; for (let j = P.ny - 1; j >= 0; j--) { fl.push([P.zl[j] - HOLG, P.yb + j * P.dy]); fr.push([P.zr[j] + HOLG, P.yb + j * P.dy]); }
  const FL = rdp(fl, 0.000015), FR = rdp(fr, 0.000015).reverse();
  const sh = new THREE.Shape(), pts = [];
  const rotP = (z, y, a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  const yBot = P.yb - HOLG;
  for (let i = 0; i < N; i++) {
    const a = i * TAU / N;
    for (const [z, y] of FL) pts.push(rotP(z, y, a));                                                  // flanco -z, de arriba abajo
    for (let k = 1; k < 8; k++) { const t = k / 8, z = lerp(P.zl[0] - HOLG, P.zr[0] + HOLG, t), y = yBot - 0.0006 * Math.sin(Math.PI * t); pts.push(rotP(z, y, a)); }
    for (const [z, y] of FR) pts.push(rotP(z, y, a));                                                  // flanco +z, de abajo arriba
    // cabeza del diente hasta la ranura siguiente
    const p0 = rotP(P.zr[P.ny - 1] + HOLG, yTop, a), p1 = rotP(P.zl[P.ny - 1] - HOLG, yTop, a + TAU / N);
    const a0 = Math.atan2(p0[1], p0[0]), a1u = Math.atan2(p1[1], p1[0]), r0 = Math.hypot(...p0), r1 = Math.hypot(...p1);
    let a1 = a1u; while (a1 < a0) a1 += TAU;
    for (let k = 1; k < 6; k++) { const t = k / 6, aa = lerp(a0, a1, t), rr = lerp(r0, r1, t) + 0.0004 * Math.sin(Math.PI * t); pts.push([rr * Math.cos(aa), rr * Math.sin(aa)]); }
  }
  pts.forEach((p, i) => (i ? sh.lineTo(...p) : sh.moveTo(...p)));
  const rBase = 0.2765, hole = new THREE.Path(); hole.absarc(0, 0, rBase, 0, TAU, true); sh.holes.push(hole);   // (el canto coincide con el del cuerpo)
  let llanta = new THREE.ExtrudeGeometry(sh, { depth: 2 * hw, bevelEnabled: true, bevelThickness: 0.00045, bevelSize: 0.00035, bevelSegments: 1, curveSegments: 64 });
  llanta.translate(0, 0, -hw); llanta = toCreasedNormals(llanta, 0.6); aEjeX(llanta); tangentesCirc(llanta);
  G.add(new THREE.Mesh(llanta, M.disco));
  // CUERPO (torneado): llanta → alma delgada → cubo grueso con el agujero del eje. Perfil (r, x) en sentido antihorario = normales hacia fuera
  const e = 0.0003, hr = hw - e, rT = yBot - 0.0005, wb = 0.0112, f = k => wb + (hr - wb) * k;   // wb: medio grueso del alma
  const media = [[0.0990, 0.0455], [0.1003, 0.0480], [0.1180, 0.0480], [0.1196, 0.0466], [0.1235, 0.0405], [0.1320, 0.0300], [0.1420, 0.0215], [0.1520, 0.0163], [0.1640, 0.0138],
    [0.1700, 0.0130], [0.2350, wb], [0.2470, f(0.06)], [0.2560, f(0.22)], [0.2640, f(0.5)], [0.2700, f(0.8)], [0.2745, hr - 0.0003], [0.2765, hr], [rT - 0.0008, hr], [rT, hr - 0.0008]];
  const perfil = [...media.map(([r, x]) => [r, -x]), ...media.slice().reverse().map(([r, x]) => [r, x]), [0.0990, -0.0455]];
  // con puntos intermedios en los tramos largos (la normal suavizada solo se dobla en las esquinas)
  const fino = []; for (let i = 0; i < perfil.length - 1; i++) { const a = perfil[i], b = perfil[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 0.012)); for (let q = 0; q < k; q++) fino.push([lerp(a[0], b[0], q / k), lerp(a[1], b[1], q / k)]); }
  fino.push(perfil[perfil.length - 1]);
  const cuerpo = tangentesCirc(aEjeX(toCreasedNormals(torno(fino, 192), 0.5)));
  G.add(new THREE.Mesh(cuerpo, M.disco));
  // brida de los tornillos del eje (cara de delante): 24 tornillos de cabeza hexagonal con su arandela
  const tor = [], R0 = 0.108;
  for (let k = 0; k < 24; k++) {
    const a = (k + 0.5) * TAU / 24;
    const hx = new THREE.CylinderGeometry(0.0062, 0.0062, 0.0062, 6).rotateZ(Math.PI / 2).translate(-0.0480 - 0.0031 - 0.0012, 0, 0);
    const ar = new THREE.CylinderGeometry(0.0078, 0.0078, 0.0012, 24).rotateZ(Math.PI / 2).translate(-0.0480 - 0.0006, 0, 0);
    const ch = new THREE.CylinderGeometry(0.0054, 0.0060, 0.0008, 6).rotateZ(Math.PI / 2).translate(-0.0480 - 0.0062 - 0.0012 - 0.0004, 0, 0);
    for (const g of [hx, ar, ch]) { g.rotateX(a + 0.3); g.translate(0, R0 * Math.cos(a), R0 * Math.sin(a)); tor.push(g); }
  }
  const torG = toCreasedNormals(fusiona(tor), 0.5); G.add(new THREE.Mesh(torG, M.tornillo));
  // por dentro del agujero del eje: oscuro
  G.add(new THREE.Mesh(aEjeX(torno([[0.0985, -0.04], [0.0985, 0.04]], 64)), M.negro));
  return G;
}

// ------------------------------------------------------------------ EL ROTOR: disco + 68 álabes (InstancedMesh) + el álabe de primer plano
// los 68 álabes: una InstancedMesh en 'bajo' para el anillo y otra en 'alto' para los que están cerca de la cámara (y el elegido)
const NCERCA = 10;
function rotor(geoBaja, geoAlta) {
  const G = new THREE.Group(), D = disco();
  G.add(D);
  const lejos = new THREE.InstancedMesh(geoBaja, MAT_ALABE, N), cerca = new THREE.InstancedMesh(geoAlta, MAT_ALABE, NCERCA);
  lejos.frustumCulled = false; cerca.frustumCulled = false; G.add(lejos, cerca);
  const mt = new THREE.Matrix4(), cero = new THREE.Matrix4().makeScale(0, 0, 0), mid = (A.rPlataforma + A.rPunta) / 2;
  let actual = '';
  // lista de índices en alta: el elegido (si hay) y los más cercanos a la cámara
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), esf = new THREE.Sphere(V(), 0.06);
  // cerca: el elegido y los n más cercanos a la cámara ('alto'); lejos: el resto que cae en el encuadre ('bajo'), los primeros de la lista
  const detalle = (S, elegido = -1, n = NCERCA) => {
    const cam = S ? S.cam.position : null, ang = G.rotation.x, L = [], vis = [];
    if (elegido >= 0) L.push(elegido);
    if (cam) {
      S.cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(S.cam.projectionMatrix, S.cam.matrixWorldInverse));
      const d = []; for (let i = 0; i < N; i++) { if (i === elegido) continue; const c = cil(0, mid, i * TAU / N + ang); d.push([cam.distanceToSquared(c), i, fr.intersectsSphere(esf.set(c, 0.06))]); }
      d.sort((p, q) => p[0] - q[0]); for (const [, i, v] of d) { if (L.length < n && v) L.push(i); else if (v) vis.push(i); }
    } else for (let i = 0; i < N; i++) vis.push(i);
    const key = L.join(',') + '|' + vis.join(','); if (key === actual) return; actual = key;
    vis.forEach((i, j) => lejos.setMatrixAt(j, mt.makeRotationX(i * TAU / N))); lejos.count = vis.length;
    for (let j = 0; j < NCERCA; j++) { if (j < L.length) mt.makeRotationX(L[j] * TAU / N); cerca.setMatrixAt(j, j < L.length ? mt : cero); }
    cerca.count = Math.max(1, L.length);
    lejos.instanceMatrix.needsUpdate = true; cerca.instanceMatrix.needsUpdate = true;
  };
  detalle(null);
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { G, D, lejos, cerca, detalle };
}

// ------------------------------------------------------------------ DISTRIBUIDOR (álabes fijos con revestimiento cerámico) y CARCASA
function distribuidor() {
  const G = new THREE.Group(), nx = 40, r0 = 0.3375, r1 = 0.4085;
  // línea media: z(x) = F(x) - F(x0) (la misma que siguen las estelas del gas); espesor: borde de ataque grueso y redondo
  const sec = []; const m = 26;
  const Cz = x => Fgas(x) - Fgas(NGV.x0), L = NGV.x1 - NGV.x0;
  const C = s => [NGV.x0 + s * L, Cz(NGV.x0 + s * L)];
  const D = s => { const a = C(Math.max(0, s - 1e-3)), b = C(Math.min(1, s + 1e-3)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const h = s => 5 * 0.30 * 0.045 * (0.2969 * Math.sqrt(s) - 0.1260 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4) + 0.0007 * s;
  const sup = [], inf = [];
  for (let k = 0; k <= m; k++) { const s = (1 - Math.cos(Math.PI * k / m)) / 2, p = C(s), d = D(s), hh = h(s); sup.push([p[0] - d[1] * hh, p[1] + d[0] * hh]); inf.push([p[0] + d[1] * hh, p[1] - d[0] * hh]); }
  // el álabe fijo mira con el cóncavo a +z (lado de presión): lazo antihorario en (x, z)
  const lazo = [...inf.slice().reverse(), ...sup.slice(1)];
  const ar = lazo.reduce((s, p, i) => { const q = lazo[(i + 1) % lazo.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (ar < 0) lazo.reverse();
  const zc = lazo.reduce((s, p) => s + p[1], 0) / lazo.length;
  const ns = 6, P = [], UV = [], I = [], n = lazo.length;
  for (let j = 0; j <= ns; j++) { const r = lerp(r0, r1, j / ns); lazo.forEach(([x, z], k) => { const a = (z - zc) / r; P.push(x, r * Math.cos(a), r * Math.sin(a)); UV.push(k / n, j / ns); }); }
  for (let j = 0; j < ns; j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n, c = (j + 1) * n + k, d = (j + 1) * n + (k + 1) % n; I.push(a, c, b, b, c, d); }
  const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g1.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g1.setIndex(I); g1.computeVertexNormals();
  // calor: todo el álabe fijo caliente, más en el borde de ataque (mira a la cámara de combustión)
  const cal = new Float32Array(g1.attributes.position.count * 2);
  for (let i = 0; i < g1.attributes.position.count; i++) { const x = g1.attributes.position.getX(i), r = Math.hypot(g1.attributes.position.getY(i), g1.attributes.position.getZ(i)), s = (r - r0) / (r1 - r0);
    cal[i * 2] = 0.75 + 0.25 * Math.sin(Math.PI * s); cal[i * 2 + 1] = Math.exp(-(x - NGV.x0) / 0.006); }
  g1.setAttribute('aCalor', new THREE.BufferAttribute(cal, 2));
  const todos = [];
  for (let k = 0; k < nx; k++) { const g = g1.clone(); g.rotateX(k * TAU / nx + 0.021); todos.push(g); }
  const gv = mergeGeometries(todos);
  G.add(new THREE.Mesh(gv, M.ngv));
  // bandas interior y exterior del distribuidor (anillos que lo sujetan)
  const bi = aEjeX(torno([[0.3300, NGV.x0 - 0.018], [0.3372, NGV.x0 - 0.016], [0.3385, NGV.x0 - 0.010], [0.3385, NGV.x1 + 0.006], [0.3350, NGV.x1 + 0.009]], 240));
  const be = aEjeX(torno([[0.4180, NGV.x1 + 0.008], [0.4090, NGV.x1 + 0.006], [0.4080, NGV.x0 - 0.010], [0.4160, NGV.x0 - 0.016]], 240));
  for (const g of [bi, be]) { const c = new Float32Array(g.attributes.position.count * 2).fill(0.55); for (let i = 0; i < c.length; i += 2) c[i + 1] = 0; g.setAttribute('aCalor', new THREE.BufferAttribute(c, 2)); G.add(new THREE.Mesh(g, M.banda)); }
  return G;
}
function carcasa() {
  const G = new THREE.Group();
  // anillo de segmentos sobre las puntas, conducto aguas abajo y cámara de combustión aguas arriba (paredes)
  const ext = aEjeX(torno([[0.418, -0.25], [0.418, NGV.x0 - 0.016], [0.4095, NGV.x1 + 0.008], [CARC.r, NGV.x1 + 0.010], [CARC.r, XR1 + 0.012], [0.405, 0.06], [0.414, 0.12], [0.428, 0.30]], 256));
  // por dentro: la banda del distribuidor llega hasta el borde de las plataformas (que giran); detrás del rotor, el cubo sigue
  const intA = aEjeX(torno([[0.332, -0.25], [0.332, NGV.x0 - 0.018], [0.3300, NGV.x0 - 0.018], [0.3350, NGV.x1 + 0.009], [A.rPlataforma - 0.0035, XR0 - 0.0045], [A.rPlataforma - 0.0095, XR0 - 0.0035]], 256));
  const intB = aEjeX(torno([[A.rPlataforma - 0.0095, XR1 + 0.0035], [A.rPlataforma - 0.0030, XR1 + 0.0045], [0.3440, 0.05], [0.3380, 0.12], [0.3250, 0.30]], 256));
  G.add(new THREE.Mesh(ext, M.carcasa), new THREE.Mesh(intA, M.carcasa), new THREE.Mesh(intB, M.carcasa));
  return G;
}

// ------------------------------------------------------------------ EL FUEGO: la salida de la cámara de combustión (al fondo) y el GAS
const GU = { uT: { value: 0 }, uInt: { value: 1 }, uR0: { value: 0.3405 }, uR1: { value: 0.4015 }, uXa: { value: -0.16 }, uXb: { value: 0.2 }, tR: { value: null },
  uZa: { value: -9 }, uZb: { value: 9 }, uBase: { value: 0 }, uHaz: { value: 1.6 }, uPsi: { value: 4 }, uVel: { value: 0.15 }, uKx: { value: 0.8 }, uKr: { value: 9 }, uUm: { value: 0.45 }, uAn: { value: 0.32 }, uCa: { value: new THREE.Color(1.0, 0.20, 0.035) }, uCb: { value: new THREE.Color(1.0, 0.42, 0.10) } };
const GLSL_F = `
  float Gi(float s){ s = max(s, 0.0); return s < 1.0 ? s*s*s - 0.5*s*s*s*s : s - 0.5; }
  float Fgas(float x){ return 2.75 * ${(NGV.x1 - NGV.x0).toFixed(4)} * Gi((x - (${NGV.x0.toFixed(4)})) / ${(NGV.x1 - NGV.x0).toFixed(4)}) - 2.55 * uLR * Gi((x - uXR0) / uLR); }`;
function paredFuego() {
  const g = aEjeX(torno([[0.425, -0.17], [0.326, -0.17]], 192));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: GU.uT, tR: GU.tR, uInt: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uInt; uniform sampler2D tR; varying vec3 vW;
      void main(){
        float r = length(vW.yz), a = atan(vW.z, vW.y), s = (r - 0.326) / 0.099;
        vec2 q = vec2(a * (24.0 / 6.2831853) + uT * 0.035, s * 1.4 - uT * 0.42);
        vec3 n = texture2D(tR, q).rgb;
        vec3 n2 = texture2D(tR, q * vec2(3.0, 2.2) + n.rg * 0.35 + vec2(0.0, -uT * 0.6)).rgb;
        float f = smoothstep(0.2, 0.95, n.r * 0.55 + n2.g * 0.45);
        vec3 col = mix(vec3(1.0, 0.17, 0.02), vec3(1.0, 0.50, 0.13), f);
        gl_FragColor = vec4(col * (0.35 + 2.2 * f * f) * uInt, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, mat); m.userData.mat = mat; return m;
}
// el gas: rebanadas perpendiculares a la vista (pegadas a la cámara) que muestrean un volumen de ruido fijo en el mundo, aditivas,
// tapadas por los álabes (prueba de profundidad); el ruido corre a lo largo de las líneas de corriente
const NREB = 18;
let REB = null;
function gas() {
  const G = new THREE.Group(), mats = [];
  const vs = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const fs = `uniform sampler2D tR; uniform float uT, uInt, uW, uR0, uR1, uXa, uXb, uZa, uZb, uXR0, uLR, uBase, uHaz, uPsi, uVel, uKx, uKr, uUm, uAn; uniform vec3 uCa, uCb; varying vec3 vW;
    ${GLSL_F}
    void main(){
      float r = length(vW.yz);
      float m = smoothstep(uR0, uR0 + 0.007, r) * (1.0 - smoothstep(uR1 - 0.005, uR1, r)) * smoothstep(uXa, uXa + 0.03, vW.x) * (1.0 - smoothstep(uXb - 0.08, uXb, vW.x))
        * smoothstep(uZa, uZa + 0.02, vW.z) * (1.0 - smoothstep(uZb - 0.02, uZb, vW.z));
      if (m < 0.002) discard;
      float a = atan(vW.z, vW.y), psi = a - Fgas(vW.x) / r;
      // dos ruidos en planos distintos (ψ–x y r–x) multiplicados: estelas finitas en las tres direcciones, arrastradas hacia +x
      float sx = vW.x - uT * uVel;
      vec3 n1 = texture2D(tR, vec2(psi * (uPsi / 6.2831853), sx * uKx)).rgb;
      vec3 n2 = texture2D(tR, vec2(r * uKr + n1.g * 0.06, sx * uKx * 0.9 + 0.37)).rgb;
      float d = smoothstep(uUm, uUm + uAn, n1.r * n2.r * 1.9 + 0.12 * (n2.g - 0.5));
      float s = clamp((r - uR0) / (uR1 - uR0), 0.0, 1.0);
      float pr = 0.55 + 0.45 * sin(3.14159 * s);
      float fx = mix(1.0, 0.4, smoothstep(-0.04, 0.10, vW.x));
      vec3 col = mix(uCa, uCb, clamp(d * 0.8 + 0.3 * (n1.b - 0.5), 0.0, 1.0));
      float fil = 0.55 + 0.9 * smoothstep(0.35, 0.8, n2.g * 0.6 + n1.b * 0.4);
      gl_FragColor = vec4(col * (d * d * uHaz * fil + uBase) * m * pr * fx * uInt * uW, 1.0);
      #include <colorspace_fragment>
    }`;
  const geo = new THREE.PlaneGeometry(2, 2);
  for (let i = 0; i < NREB; i++) {
    const mat = new THREE.ShaderMaterial({ uniforms: { ...GU, uW: { value: 1 }, uXR0: { value: XR0 }, uLR: { value: XR1 - XR0 } }, vertexShader: vs, fragmentShader: fs,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5; G.add(m); mats.push(mat);
  }
  REB = { G, mats };
  return G;
}
// ajustes (el laboratorio los puede cambiar con window.TUNE = { … })
const TU0 = { gas: 8.0, pared: 0.5, env: 0.25, envC: 0.25, luz: 0.1, ox: 0.3, base: 0.0, haz: 2.2, calor: 1.0, borde: 1.5, bajo: 0.45, psi: 150, vel: 0.25, kx: 0.4, kr: 60, um: 0.55, an: 0.5, d0: 0.012, fade: 0.1 };
let TLX = 0;   // segundo del plano (para window.TUNES = [{…}, {…}]: un ajuste por segundo, como CAMS_T)
const TU = () => { const W = typeof window !== 'undefined' ? window : {}, L = W.TUNES; return { ...TU0, ...(L ? L[Math.min(L.length - 1, Math.floor(TLX))] : W.TUNE || {}) }; };
// coloca las rebanadas delante de la cámara entre d0 y d1 (más juntas cerca)
function colocarGas(S, d0, d1, k = 1) {
  const c = S.cam, th = Math.tan(c.fov * D2R / 2), fw = V(0, 0, -1).applyQuaternion(c.quaternion);
  for (let i = 0; i < NREB; i++) {
    const f0 = i / NREB, f1 = (i + 1) / NREB, d = d0 * Math.pow(d1 / d0, (i + 0.5) / NREB), esp = d0 * (Math.pow(d1 / d0, f1) - Math.pow(d1 / d0, f0));
    const m = REB.G.children[i]; m.position.copy(c.position).addScaledVector(fw, d); m.quaternion.copy(c.quaternion);
    m.scale.set(th * d * c.aspect * 1.04, th * d * 1.04, 1);
    const fd = TU().fade; REB.mats[i].uniforms.uW.value = esp * TU().gas * k * (fd > 0 ? sm(d, fd * 0.25, fd) : 1);   // delante de la cámara, menos gas (se lee la pala)
  }
}

// ------------------------------------------------------------------ LA LUZ DEL FUEGO: entorno propio (para el metal dentro del motor)
let ENV_F = null;
function entornoFuego(renderer) {
  const W = 256, H = 128, d = new Float32Array(W * H * 4), n = ruido(64, 32, 4, 3, 9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W, v = (y + 0.5) / H, ph = (u - 0.5) * TAU, th = (v - 0.5) * Math.PI;
    const dx = Math.cos(th) * Math.cos(ph), dy = Math.sin(th), dz = Math.cos(th) * Math.sin(ph);
    const ar = Math.atan2(dz, dy), nn = n[(Math.floor((ar / TAU + 0.5) * 64) % 64) + 64 * Math.floor(cl((dx + 1) / 2, 0, 0.999) * 32)];
    const up = Math.max(0, -dx), rad = Math.sqrt(dy * dy + dz * dz);
    const k = 9.0 * up ** 8 + 1.0 * up ** 2 * (0.3 + nn) + 0.05 * rad ** 2 * (0.2 + nn) + 0.003;
    const i = (y * W + x) * 4; d[i] = k; d[i + 1] = k * (0.17 + 0.22 * up ** 6); d[i + 2] = k * (0.025 + 0.05 * up ** 8); d[i + 3] = 1;
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer); ENV_F = pm.fromEquirectangular(t).texture; pm.dispose();
}
let MODO = '';
function modo(m) {   // 'fuego' (dentro del motor) o 'estudio'
  if (m === MODO) return; MODO = m;
  for (const x of METALES_FUEGO()) { x.envMap = m === 'fuego' ? ENV_F : null; x.envMapIntensity = 1; x.needsUpdate = true; }
}

// ------------------------------------------------------------------ ESCALA DE TEMPERATURA (estilo plano de ingeniería: rayitas blancas finas)
let ESC = null;
function escala() {
  const G = new THREE.Group(), blanco = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const naranja = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.36, 0.08), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const relleno = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.30, 0.05), transparent: true, opacity: 0.18, depthTest: false, depthWrite: false, toneMapped: false });
  // unidades: 1 = una división de 50 °C; el grupo se escala a metros
  const raya = (x0, x1, y, g = 0.035, mat = blanco) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, g), mat); m.position.set((x0 + x1) / 2, y, 0); m.renderOrder = 25; G.add(m); return m; };
  const eje = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 11.2), blanco); eje.position.set(0, -0.4, 0); eje.renderOrder = 25; G.add(eje);
  for (let k = -6; k <= 5; k++) for (let q = 0; q < 5; q++) { const y = k + q / 5; if (y > 5.01) break; raya(q === 0 ? -0.75 : -0.32, 0, y, q === 0 ? 0.035 : 0.022); }
  const fusion = raya(-3.6, 0.0, 0, 0.05);       // la raya del PUNTO DE FUSIÓN (se alarga hacia el álabe)
  const fuego = raya(-3.6, 0.0, 0, 0.06, naranja);
  const hueco = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), relleno); hueco.renderOrder = 24; G.add(hueco);
  const col = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1), naranja); col.renderOrder = 25; G.add(col);   // la columna del fuego (como un termómetro)
  G.traverse(o => { o.frustumCulled = false; });
  ESC = { G, fusion, fuego, hueco, col, mats: [blanco, naranja, relleno] };
  return G;
}
// nivel: divisiones de 50 °C por encima del punto de fusión (0 … 4); op: opacidad
function escalaSet(nivel, op, largo = 3.6) {
  const E = ESC, y0 = -6;
  E.mats[0].opacity = op; E.mats[1].opacity = op; E.mats[2].opacity = 0.2 * op;
  E.fusion.scale.x = largo / 3.6; E.fusion.position.x = -largo / 2;
  E.fuego.position.y = nivel; E.fuego.scale.x = largo / 3.6; E.fuego.position.x = -largo / 2;
  E.hueco.scale.set(largo, Math.max(0.001, nivel), 1); E.hueco.position.set(-largo / 2, nivel / 2, 0); E.hueco.visible = nivel > 0.02;
  E.col.scale.y = nivel - y0; E.col.position.set(0.16, (nivel + y0) / 2, 0);
}

// ------------------------------------------------------------------ EL AUTOBÚS DE DOS PISOS (≈ 11 × 2,5 × 4,4 m), rojo apagado, sin letreros
function autobus() {
  const G = new THREE.Group(), L = 11.0, W = 2.52, H = 4.40, y0 = 0.30;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); G.add(m); return m; };
  add(new RoundedBoxGeometry(L, H - y0, W, 5, 0.2), M.bus, 0, (H + y0) / 2, 0);
  // ventanillas: paneles de cristal oscuro con montantes de chapa entre ellos
  const fila = (xa, xb, ya, yb, n, lado, hueco = 0.13) => {
    const paso = (xb - xa) / n;
    for (let i = 0; i < n; i++) { const g = new RoundedBoxGeometry(paso - hueco, yb - ya, 0.03, 2, 0.05); add(g, M.cristal, xa + paso * (i + 0.5), (ya + yb) / 2, lado * (W / 2 - 0.008)); }
  };
  for (const s of [-1, 1]) { fila(-5.05, 5.15, 2.80, 3.86, 8, s); fila(s > 0 ? -4.45 : -4.45, s > 0 ? 2.55 : 4.9, 1.36, 2.30, s > 0 ? 6 : 8, s); }
  // puerta delantera (lado +z, por delante del eje delantero) y puerta central
  const puerta = (xa, xb) => { add(new RoundedBoxGeometry(xb - xa, 2.05, 0.03, 2, 0.04), M.cristal, (xa + xb) / 2, y0 + 0.2 + 1.025, W / 2 - 0.006);
    add(new THREE.BoxGeometry(0.04, 2.05, 0.035), M.busNegro, (xa + xb) / 2, y0 + 0.2 + 1.025, W / 2 - 0.004); };
  puerta(3.95, 5.15); puerta(-0.25, 0.95);
  // delante: parabrisas de abajo y ventana de arriba; caja del destino ciega (sin texto); detrás: luna de arriba
  add(new RoundedBoxGeometry(0.03, 1.32, 2.22, 2, 0.06), M.cristal, L / 2 - 0.008, 1.72, 0);
  add(new RoundedBoxGeometry(0.03, 1.02, 2.22, 2, 0.08), M.cristal, L / 2 - 0.008, 3.33, 0);
  add(new RoundedBoxGeometry(0.03, 0.26, 1.6, 2, 0.03), M.busNegro, L / 2 - 0.006, 2.56, 0);
  add(new RoundedBoxGeometry(0.03, 0.78, 1.75, 2, 0.08), M.cristal, -L / 2 + 0.008, 3.35, 0);
  add(new RoundedBoxGeometry(0.03, 0.55, 1.9, 2, 0.04), M.busNegro, -L / 2 + 0.006, 0.95, 0);   // rejilla del motor
  // parachoques, faldón y la banda entre pisos
  add(new RoundedBoxGeometry(0.16, 0.34, W + 0.04, 2, 0.05), M.busNegro, L / 2 + 0.03, 0.50, 0);
  add(new RoundedBoxGeometry(0.16, 0.34, W + 0.04, 2, 0.05), M.busNegro, -L / 2 - 0.03, 0.50, 0);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(L - 0.5, 0.16, 0.02), M.busNegro, 0, y0 + 0.10, s * (W / 2 + 0.002)); add(new THREE.BoxGeometry(L - 0.2, 0.05, 0.02), M.busNegro, 0, 2.56, s * (W / 2 + 0.003)); }
  add(new THREE.BoxGeometry(0.02, 0.05, W - 0.2), M.busNegro, L / 2 + 0.003, 2.56, 0); add(new THREE.BoxGeometry(0.02, 0.05, W - 0.2), M.busNegro, -L / 2 - 0.003, 2.56, 0);
  // faros y pilotos
  for (const s of [-1, 1]) { add(new RoundedBoxGeometry(0.06, 0.16, 0.30, 2, 0.03), M.faro, L / 2 + 0.005, 0.86, s * 0.92); add(new RoundedBoxGeometry(0.06, 0.30, 0.14, 2, 0.03), M.piloto, -L / 2 - 0.005, 1.0, s * 1.06); }
  // retrovisores
  for (const s of [-1, 1]) { const b = add(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 8).rotateX(Math.PI / 2), M.busNegro, L / 2 - 0.05, 2.32, s * (W / 2 + 0.17)); add(new RoundedBoxGeometry(0.08, 0.36, 0.22, 2, 0.03), M.busNegro, L / 2 + 0.02, 2.12, s * (W / 2 + 0.36)); }
  // ruedas (radio 0,5 m): delante simples, detrás gemelas; pasos de rueda oscuros
  const neu = torno([[0.30, -0.15], [0.44, -0.155], [0.485, -0.14], [0.50, -0.10], [0.50, 0.10], [0.485, 0.14], [0.44, 0.155], [0.30, 0.15]], 48);
  const llan = torno([[0.0, 0.125], [0.12, 0.123], [0.20, 0.110], [0.30, 0.140], [0.30, -0.10]], 40);
  for (const [x, dob] of [[3.15, false], [-2.55, true]]) for (const s of [-1, 1]) {
    const zc = s * (W / 2 - 0.17);
    add(new THREE.CircleGeometry(0.62, 40, 0, Math.PI), M.goma, x, 0.50, s * (W / 2 + 0.0015)).rotation.y = s > 0 ? 0 : Math.PI;
    const n1 = add(neu, M.goma, x, 0.50, zc); const l1 = add(llan, M.llanta, x, 0.50, zc); if (s < 0) { n1.rotation.y = Math.PI; l1.rotation.y = Math.PI; }
    if (dob) { const n2 = add(neu, M.goma, x, 0.50, zc - s * 0.32); if (s < 0) n2.rotation.y = Math.PI; }
  }
  // cáncamos en el techo para colgarlo
  const ganchos = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = V(sx * 3.9, H + 0.06, sz * 0.85); add(new THREE.TorusGeometry(0.06, 0.016, 8, 20), M.acero, p.x, p.y, p.z).rotation.y = Math.PI / 2; ganchos.push(p); }
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { G, ganchos, L, W, H };
}

// ------------------------------------------------------------------ build
let GEO_ALTA = null;
let S0 = null, G = null, RT = null, DIS = null, CARC_G = null, PARED = null, GAS = null, SOLO = null, BUS = null, COLG = null, LE = null, LF = null;
export async function build(S) {
  S0 = S; G = new THREE.Group(); S.scene.add(G);
  try { AL = await import('./alabe.js'); } catch (e) { AL = null; console.error('ERROR turbina: sin alabe.js, uso el álabe provisional', e); }
  if (AL && AL.ALABE) A = { ...PROV, ...AL.ALABE };
  M = materiales();
  if (AL && AL.materialesAlabe) { MA = AL.materialesAlabe(); conBorde(MA.metal, 1.0); conBorde(MA.ceramica, 0.8); MAT_ALABE = MA.revestido; }
  else MAT_ALABE = M.alabe;
  // geometría del álabe en coordenadas del disco (y = radio)
  const geo = d => { let g = AL && AL.alabeGeo ? AL.alabeGeo(d) : alabeProvisional(d); g.computeBoundingBox(); if (g.boundingBox.min.y < 0.15) g.translate(0, A.rPie, 0); return g; };
  const gAlta = geo('alto'), gBaja = geo('bajo');
  // el pie: hasta debajo de las alas de sellado (alabe.js) o de la plataforma (provisional)
  analizarAlabe(gAlta, AL ? A.rPie + Math.min(...(A.yAlas || [0.033])) - 0.0015 : A.rPlataforma - 0.0115);
  if (!MA) { atributoCalor(gAlta); atributoCalor(gBaja); }
  GEO_ALTA = gAlta;
  RT = rotor(gBaja, gAlta); G.add(RT.G);
  DIS = distribuidor(); G.add(DIS);
  CARC_G = carcasa(); G.add(CARC_G);
  PARED = paredFuego(); G.add(PARED);
  GU.tR.value = TX.gas; GAS = gas(); G.add(GAS);
  for (const mt of REB.mats) { mt.uniforms.uXR0.value = XR0; mt.uniforms.uLR.value = XR1 - XR0; }
  // el álabe solo (plano 'fusion')
  SOLO = new THREE.Group(); const so = new THREE.Mesh(gAlta, MAT_ALABE); SOLO.add(so); G.add(SOLO);
  G.add(escala());
  // autobús colgado de un álabe (el de abajo, a las 6): mordaza en la punta, cable de acero, grillete y cuatro eslingas a los cáncamos del techo
  BUS = autobus(); COLG = new THREE.Group(); G.add(COLG);
  { const yT = -A.rPunta, Lc = HANG.cable, yL = yT - 0.032 - Lc;
    const mord = new THREE.Mesh(new RoundedBoxGeometry(0.046, 0.017, 0.030, 2, 0.0025), M.acero); mord.position.set(0, yT + 0.0015, 0); COLG.add(mord);
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.036, 12).rotateZ(Math.PI / 2), M.tornillo); t.position.set(0, yT + 0.002, s * 0.017); COLG.add(t); }
    const ojo = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0038, 10, 28), M.acero); ojo.position.set(0, yT - 0.0175, 0); COLG.add(ojo);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, Lc, 18, 1, true), M.cable); cab.position.set(0, yT - 0.026 - Lc / 2, 0); COLG.add(cab);
    for (const y of [yT - 0.026, yL + 0.006]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 18), M.acero); f.position.set(0, y + (y > yL + 0.1 ? -0.03 : 0.03), 0); COLG.add(f); }
    const gr = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.019, 12, 36), M.acero); gr.position.set(0, yL - 0.06, 0); COLG.add(gr);
    BUS.G.position.set(0, yL - 0.13 - HANG.eslinga - BUS.H, 0); BUS.G.rotation.y = HANG.giro; COLG.add(BUS.G); BUS.G.updateMatrixWorld(true);
    const pE = V(0, yL - 0.12, 0);
    for (const g of BUS.ganchos) { const q = BUS.G.localToWorld(g.clone()).sub(COLG.position); COLG.add(barra(pE, q, 0.011, M.eslinga)); }
    COLG.userData = { yL, yT };
    COLG.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  // luces del estudio: caja de luz principal, contraluz frío y otra de arriba; la principal con sombra
  LE = new THREE.Group();
  const key = new THREE.SpotLight(0xfff2e4, 60, 0, 0.5, 0.9, 2); key.position.set(-2.2, 1.6, 1.6); key.target.position.set(0, 0, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.00015; key.shadow.normalBias = 0.002; key.shadow.camera.near = 1.2; key.shadow.camera.far = 6;
  const rim = new THREE.SpotLight(0xdfe8ff, 45, 0, 0.5, 0.9, 2); rim.position.set(1.6, 1.4, -2.0); rim.target.position.set(0, 0.1, 0);
  const top = new THREE.SpotLight(0xffffff, 25, 0, 0.6, 0.9, 2); top.position.set(-0.4, 2.6, -0.6); top.target.position.set(0, 0.2, 0);
  LE.add(key, key.target, rim, rim.target, top, top.target); LE.userData = { key, rim, top }; G.add(LE);
  // luces del fuego (sin sombras): el resplandor naranja que llega de la cámara de combustión
  LF = new THREE.Group();
  const f1 = new THREE.PointLight(0xff6a1c, 0.004, 0, 2), f2 = new THREE.PointLight(0xff5212, 0.003, 0, 2);
  LF.add(f1, f2); LF.userData = { f1, f2 }; G.add(LF);
  entornoFuego(S.renderer);
  modo('estudio');
  return { G };
}

// ------------------------------------------------------------------ PLANOS
// punto del mundo que se ve en (nx, ny) de la pantalla (−1…1) a la distancia d de la cámara; ancho en metros de una fracción de pantalla
function enPantalla(S, nx, ny, d) { const c = S.cam, h = Math.tan(c.fov * D2R / 2) * d; return V(nx * h * c.aspect, ny * h, -d).applyQuaternion(c.quaternion).add(c.position); }
const anchoPant = (S, f, d) => 2 * Math.tan(S.cam.fov * D2R / 2) * d * S.cam.aspect * f;
function ver(c) { const O = typeof window !== 'undefined' && window.OCULTA; if (O) for (const k of O) c[k] = false;
  RT.G.visible = !!c.rotor; RT.D.visible = c.disco !== false; DIS.visible = !!c.ngv; CARC_G.visible = !!c.carcasa; PARED.visible = !!c.pared; GAS.visible = !!c.gas; SOLO.visible = !!c.solo; ESC.G.visible = !!c.escala; COLG.visible = !!c.bus; LE.visible = !!c.estudio; LF.visible = !!c.fuegoL; }
// cámara de depuración: window.CAMS_T = [[x, y, z, mx, my, mz, fov], …] → la del índice floor(tl)
function camDbg(S, tl) { const C = window.CAMS_T; if (!C) return false; const c = C[Math.min(C.length - 1, Math.floor(tl))]; camara(S, V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6] || 40); return true; }
// el fuego: t = reloj del gas, int = cuánto aprieta, calor / borde = brillo del álabe (cuerpo / borde de ataque); los álabes fijos, más calientes
function fuegoSet(t, int, calor, borde) {
  GU.uT.value = t; GU.uInt.value = int;
  UC.calor.value = 0.75 + 0.2 * int; UC.borde.value = 0.6 + 0.3 * int; UC.ox.value = 1;
  calorAlabe(calor * TU().calor, borde * TU().borde, 1);
  const tu = TU();
  PARED.userData.mat.uniforms.uT.value = t; PARED.userData.mat.uniforms.uInt.value = (0.9 + 0.25 * int) * tu.pared;
  for (const x of METALES_FUEGO()) x.envMapIntensity = tu.env;
  for (const x of [M.carcasa, M.banda, M.disco]) x.envMapIntensity = tu.envC;
  GU.uBase.value = tu.base; GU.uHaz.value = tu.haz; UB.oxK.value = tu.ox; UB.bajo.value = tu.bajo;
  GU.uPsi.value = tu.psi; GU.uVel.value = tu.vel; GU.uKx.value = tu.kx; GU.uKr.value = tu.kr; GU.uUm.value = tu.um; GU.uAn.value = tu.an;
}

export function plano(S, nombre, tl, o = {}) {
  TLX = tl;
  const m = o.m || {}, dur = o.dur || 3;
  if (nombre === 'fuego' || nombre === 'palas') {
    modo('fuego');
    ver({ rotor: true, disco: false, ngv: true, carcasa: true, pared: true, gas: true, fuegoL: true });
    const palas = nombre === 'palas', mf = m.fuego ?? 0.95, md = m.derretirlas ?? 1.9;
    const aprieta = palas ? sm(tl, mf - 0.1, mf + 0.45) : 0, derr = palas ? sm(tl, md - 0.1, md + 0.5) : 0;
    RT.G.rotation.x = (palas ? 1.3 : 0.25) + 0.045 * tl;        // giro a cámara superlenta (≈ 1 paso de pala cada 2 s)
    fuegoSet(tl + (palas ? 7 : 0), 1 + 0.6 * aprieta, 0.55 + 0.25 * aprieta + 0.15 * derr, 0.5 + 1.4 * derr);
    if (!camDbg(S, tl)) {
      // desde detrás del rotor (aguas abajo), mirando a lo largo de la fila de álabes: el fuego llega de la derecha, del fondo
      if (!palas) { const u = tl / dur; camara(S, cil(lerp(0.045, 0.043, u), lerp(0.3852, 0.3846, u), lerp(-0.2627, -0.2567, u)), cil(-0.005, 0.3701, lerp(0.027, 0.030, u)), 55); }
      else {   // la cámara se desliza a lo largo de la fila (contra el giro) y en «derretirlas» se arrima a los bordes de ataque
        const u = eio(cl(tl / dur, 0, 1)), q = eo(sm(tl, md - 0.2, md + 1.0));
        const a0 = lerp(-0.30, -0.40, u);
        camara(S, cil(lerp(0.050, 0.046, u) - 0.006 * q, lerp(0.389, 0.384, u), a0 + 0.012 * q), cil(-0.006, 0.370, a0 + 0.29 + 0.01 * q), lerp(54, 50, q));
      }
    }
    RT.detalle(S, -1, 6);
    const { f1, f2 } = LF.userData; const a = Math.atan2(S.cam.position.z, S.cam.position.y);
    f1.position.copy(cil(-0.04, 0.372, a + 0.18)); f2.position.copy(cil(-0.04, 0.362, a + 0.45));
    f1.intensity = 0.004 * (1 + 0.5 * aprieta) * TU().luz; f2.intensity = 0.003 * (1 + 0.5 * aprieta) * TU().luz;
    colocarGas(S, TU().d0, 0.42);
    GU.uZa.value = -9; GU.uZb.value = 9;
    const fundido = palas ? 1 - sm(tl, 0, 0.22) : 0;
    return { entorno: 'softbox', entornoOpc: { int: 0.0, rot: 0 }, exposicion: 1.0, fundido };
  }
  if (nombre === 'fusion') {
    modo('fuego');
    ver({ solo: true, gas: true, escala: true, fuegoL: true });
    const md = m.doscientos ?? 0.1, mfu = m.fusion ?? 2.05, mf = m.funden ?? 3.8, mfi = m.final ?? 4.7;
    const funden = sm(tl, mf - 0.1, mf + 0.5);
    fuegoSet(tl + 3, 1.15, 0.7 + 0.25 * funden, 0.6 + 0.9 * funden);
    SOLO.rotation.set(0, 0, 0);
    const c = cil(0, (A.rPlataforma + A.rPunta) / 2, 0);
    if (!camDbg(S, tl)) {
      const ale = eio(sm(tl, mfi, dur + 1.2)), emp = eo(sm(tl, mf - 0.2, mf + 1.2));
      const dist = lerp(0.20, 0.185, emp) * lerp(1, 1.55, ale);
      const dir = V(-0.55, 0.32, 0.77).normalize();
      const obj = c.clone().add(V(0, 0.006, 0.018));
      camara(S, obj.clone().addScaledVector(dir, dist), obj, 38);
    }
    const { f1, f2 } = LF.userData; f1.position.copy(c).add(V(-0.05, 0.02, 0.03)); f2.position.copy(c).add(V(-0.04, -0.01, -0.03)); f1.intensity = 0.006; f2.intensity = 0.004;
    colocarGas(S, 0.05, 0.45, 0.8);
    GU.uZa.value = -0.06; GU.uZb.value = 0.05;
    // escala junto al álabe: en el plano de la cámara, a la derecha; 1 división = 50 °C
    const dE = S.cam.position.distanceTo(c), esc = anchoPant(S, 0.052, dE);
    const pf = enPantalla(S, 0.52, 0.30, dE);
    ESC.G.position.copy(pf); ESC.G.quaternion.copy(S.cam.quaternion); ESC.G.scale.setScalar(esc);
    const sube = eo(sm(tl, md, md + 1.6)), nivel = 4 * sube;
    escalaSet(nivel, sm(tl, 0, 0.25), lerp(3.6, 9.5, sm(tl, mfu - 0.1, mfu + 0.4)));
    const rot = [];
    const pGap = ESC.G.localToWorld(V(-2.3, nivel / 2, 0));
    if (nivel > 0.4) rot.push({ txt: '+' + Math.round(200 * sube / 10) * 10 + ' °C', grande: true, pos: pGap, w: anchoPant(S, 0.42, dE), op: sm(tl, md + 0.1, md + 0.4), alin: 'der' });
    const pFu = ESC.G.localToWorld(V(-2.0, -1.1, 0));
    rot.push({ txt: 'PUNTO DE FUSIÓN', punto: true, pos: pFu, w: anchoPant(S, 0.62, dE), op: sm(tl, mfu - 0.05, mfu + 0.25), alin: 'der' });
    return { entorno: 'softbox', entornoOpc: { int: 0.0, rot: 0 }, exposicion: 1.0, rotulos: rot };
  }
  if (nombre === 'disco') {
    modo('estudio');
    ver({ rotor: true, estudio: true });
    const ms = m.sesenta ?? 0.2, mp = m.palas ?? 1.0, me = m.esta ?? 1.6, mpo = m.potencia ?? 3.1, mfo = m.formula ?? 3.9;
    UC.calor.value = 0; UC.borde.value = 0; UC.ox.value = 0; calorAlabe(0, 0, 0);
    const K = 9;   // el álabe elegido (arriba a la derecha, mirando a cámara)
    RT.G.rotation.x = -0.05 + 0.02 * tl;
    const ang = K * TAU / N + RT.G.rotation.x, pK = cil(0, (A.rPlataforma + A.rPunta) / 2, ang);
    if (!camDbg(S, tl)) {
      const g1 = eio(sm(tl, 0, me)), g2 = eo(sm(tl, me - 0.1, me + 1.1));
      const az0 = lerp(-0.95, -0.55, g1), r0 = lerp(2.3, 1.35, g1);
      const obj0 = V(0, lerp(0.0, 0.22, g1), lerp(0.0, 0.10, g1));
      const p0 = V(-Math.cos(az0) * r0 * 0.9, 0.35 + 0.25 * g1, Math.sin(-az0) * r0 * 0.9 * 0.6);
      const dirK = V(-0.62, 0.38, 0.45).normalize(), p1 = pK.clone().addScaledVector(dirK, 0.34);
      camara(S, p0.clone().lerp(p1, g2), obj0.clone().lerp(pK, g2), 30);
    }
    RT.detalle(S, K, 8);
    const rot = [];
    const dC = 1.2, n68 = Math.min(68, Math.max(1, Math.round(68 * eio(sm(tl, ms, mp + 0.35)))));
    rot.push({ txt: String(n68), sub: 'PALAS', grande: true, pos: enPantalla(S, 0, 0.66, dC), w: anchoPant(S, 0.62, dC), op: sm(tl, ms - 0.05, ms + 0.1) * (1 - sm(tl, mpo - 0.3, mpo - 0.05)) });
    const opP = sm(tl, mpo - 0.05, mpo + 0.2);
    if (opP > 0) {
      const cv = Math.round(900 * eo(sm(tl, mpo, mpo + 0.55)) / 10) * 10;
      rot.push({ txt: '≈ ' + cv + ' CV', sub: tl > mfo ? 'COMO UN FÓRMULA 1' : ' ', grande: true, pos: enPantalla(S, 0, 0.66, dC), w: anchoPant(S, 0.7, dC), op: opP });
      const pl = enPantalla(S, -0.42, 0.30, dC);
      rot.push({ txt: 'CADA PALA', punto: true, pos: pl, w: anchoPant(S, 0.42, dC), op: sm(tl, mpo + 0.15, mpo + 0.4), linea: pK, lineaDesde: pl.clone().add(V(0, -0.012, 0)), alin: 'izq' });
    }
    return { entorno: 'softbox', entornoOpc: { int: 0.8, rot: Math.PI }, rotulos: rot };
  }
  if (nombre === 'autobus') {
    modo('estudio');
    const mg = m.giran ?? 0.2, mdz = m.doce ?? 0.6, mmi = m.minuto ?? 2.0, mc = m.colgara ?? 4.3, ma = m.autobus ?? 4.9;
    UC.calor.value = 0; UC.borde.value = 0; UC.ox.value = 0; calorAlabe(0, 0, 0);
    // velocidad (visual): sube con el contador y frena hasta pararse en «colgara» con un álabe abajo (a las 6)
    const wMax = 34;   // rad/s en pantalla (el contador da las 12.500 de verdad)
    const w = t => wMax * eio(sm(t, mg, mmi)) * (1 - eio(sm(t, mc - 0.55, mc + 0.05)));
    let ang = 0; const nS = 240, tt = Math.max(0, tl);
    for (let i = 0; i < nS; i++) ang += w((i + 0.5) / nS * tt) * tt / nS;
    let fin = 0; { const T = mc + 0.1; for (let i = 0; i < nS; i++) fin += w((i + 0.5) / nS * T) * T / nS; }
    const K = 0, objetivo = Math.PI;   // el álabe K acaba abajo
    const fase = objetivo - K * TAU / N - fin;
    RT.G.rotation.x = fase + ang;
    ver({ rotor: true, estudio: true, bus: tl > mc + 0.05 });
    if (!camDbg(S, tl)) {
      const g1 = eio(sm(tl, mc - 0.3, mc + 0.55)), g2 = eio(sm(tl, ma - 0.05, ma + 1.4));
      const pA = V(-1.55, 0.55, 1.25), mA = V(0, 0.02, 0.0);
      const pB = V(-0.30, -0.36, 0.22), mB = V(0, -0.38, 0);
      const pC = V(-5.6, -3.2, 6.8), mC = V(0, -4.2, 0);
      const p = pA.clone().lerp(pB, g1).lerp(pC, g2), mm = mA.clone().lerp(mB, g1).lerp(mC, g2);
      camara(S, p, mm, lerp(30, 34, g2));
    }
    RT.detalle(S, K, 6);
    const rot = [];
    const nRpm = Math.round(12500 * eio(sm(tl, mdz, mmi)) / 100) * 100;
    rot.push({ txt: fmt(nRpm), sub: 'VUELTAS POR MINUTO', grande: true, pos: enPantalla(S, 0, 0.64, 1.2), w: anchoPant(S, 0.72, 1.2), op: sm(tl, mdz - 0.05, mdz + 0.1) * (1 - sm(tl, mc - 0.35, mc - 0.05)) });
    rot.push({ txt: '≈ 10 TONELADAS', grande: false, pos: enPantalla(S, 0, 0.62, 1.2), w: anchoPant(S, 0.8, 1.2), op: sm(tl, ma + 0.3, ma + 0.6) });
    return { entorno: 'softbox', entornoOpc: { int: 0.8, rot: Math.PI }, rotulos: rot, mb: tl > mg && tl < mc + 0.1 ? 6 : 0 };
  }
  // vista general (laboratorio)
  modo('estudio'); ver({ rotor: true, estudio: true });
  RT.G.rotation.x = 0.2 * tl;
  camara(S, V(-1.6, 0.6, 1.2), V(0, 0, 0), 30);
  RT.detalle(S, -1, NCERCA);
  return { entorno: 'softbox', entornoOpc: { int: 0.8, rot: Math.PI } };
}
