// Garaje inundado (Bomberados · turbobomba): rampa del garaje de un edificio de viviendas, inundada de agua con barro
// después de una tormenta. Los bomberos bajan la turbobomba al fondo de la rampa y achican hacia el imbornal de la calle.
//
//   import { makeGaraje } from './garaje_obj.js';
//   const g = makeGaraje(R, { nivel: -0.25 });  scene.add(g.G);      // R = kit de realismo (R.pbr, R.uvMundo)
//   en cada fotograma, antes de renderizar: g.set(t, cam)   → ondas, restos que flotan, reflejo y aspecto bajo el agua
//   g.setNivel(y)  → nivel del agua (−0.25 por defecto; mientras bombea baja hasta −0.9);  g.nivel → nivel actual
//   g.sumergir(obj) → bomba, mangueras, bomberos…: bajo el agua, luz atenuada y teñida; mojados bajo la marca del agua
//
// Marco local (metros): acera a y = 0; fachada en el plano z = 0 mirando a +Z (la calle). La rampa (3,2 m libres, x de
// −1,6 a +1,6) empieza a ras de acera en z = +0,5 y baja hacia −Z (20 %, con acuerdos) hasta el fondo (y = −1,25) y la
// puerta seccional (z = −7). Va al aire libre en un patio del edificio (alas a los lados, x = ±3); el último tramo
// (z < −6,2) queda bajo el forjado del bloque de atrás. Delante: acera de 3,4 m con vado, rigola con imbornal y 6 m de
// calzada a y = −0,14.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const f4 = x => x.toFixed(4);

// ------------------------------------------------------------------ medidas (m)
const A = 1.6, MG = 0.25, TOP = 0.12;                 // semiancho libre de la rampa, grosor del muro, coronación
const Z0 = 0.25, LT = 0.6, S = 0.2, YB = -1.25;       // empieza a bajar, acuerdos, pendiente, fondo
const Z1 = Z0 - LT, Y1 = -S * LT / 2, Y2 = YB + S * LT / 2, Z2 = Z1 - (Y1 - Y2) / S, Z3 = Z2 - LT;
const ZD = -7.0, HP = 2.2, ZC = -6.2, SOF = 1.5;      // puerta y su altura; forjado sobre el final (borde, cara inferior)
const XR = 3.0, HE = 12.4, ZB = 3.4, YC = -0.14;      // patio (semiancho), altura del edificio; bordillo; calzada
const PL = [3.2, 6.1, 9.0];                            // forjados de las plantas 1.ª a 3.ª
const XH = 0.62;                                       // calle por la que bajan las mangueras

export function pisoY(z) {             // altura del suelo de la rampa en z
  if (z >= Z0) return 0;
  if (z >= Z1) { const d = Z0 - z; return -S / (2 * LT) * d * d; }
  if (z >= Z2) return Y1 - S * (Z1 - z);
  if (z >= Z3) { const d = Z2 - z; return Y2 - (S * d - S / (2 * LT) * d * d); }
  return YB;
}
export function pendiente(z) {         // dy/dz (≥ 0); normal del suelo = (0, 1, −pendiente) normalizada
  if (z >= Z0) return 0;
  if (z >= Z1) return S * (Z0 - z) / LT;
  if (z >= Z2) return S;
  if (z >= Z3) return S * (1 - (Z2 - z) / LT);
  return 0;
}
export function zOrilla(y) {           // z donde el suelo está a la altura y (orilla del agua)
  if (y >= 0) return Z0; if (y <= YB) return Z3;
  let a = Z3, b = Z0; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (pisoY(m) > y) b = m; else a = m; }
  return (a + b) / 2;
}

// ------------------------------------------------------------------ GLSL común (marco local del garaje)
const GLSL = `
uniform mat4 uInvG, uMatG; uniform float uNivel, uMarca, uT; uniform vec3 uK;
varying vec3 vPosG; varying vec3 vNorG;
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), u.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float pisoY(float z) {
  if (z >= ${f4(Z0)}) return 0.0;
  if (z >= ${f4(Z1)}) { float d = ${f4(Z0)} - z; return ${f4(-S / (2 * LT))} * d * d; }
  if (z >= ${f4(Z2)}) return ${f4(Y1)} - ${f4(S)} * (${f4(Z1)} - z);
  if (z >= ${f4(Z3)}) { float d = ${f4(Z2)} - z; return ${f4(Y2)} - (${f4(S)} * d - ${f4(S / (2 * LT))} * d * d); }
  return ${f4(YB)};
}
vec3 sn(vec3 v) { float l = length(v); return l > 1e-6 ? v / l : vec3(0.0); }
// factor de forma 2D desde p (normal n) hasta el segmento e1–e2
float vf2(vec2 p, vec2 n, vec2 e1, vec2 e2) {
  vec2 d1 = normalize(e1 - p), d2 = normalize(e2 - p);
  float a1 = clamp(atan(n.x * d1.y - n.y * d1.x, dot(n, d1)), -1.5708, 1.5708);
  float a2 = clamp(atan(n.x * d2.y - n.y * d2.x, dot(n, d2)), -1.5708, 1.5708);
  return 0.5 * abs(sin(a2) - sin(a1));
}
// factor de forma 3D de un rectángulo (fórmula de Lambert para polígonos)
float ffr(vec3 p, vec3 n, vec3 c0, vec3 c1, vec3 c2, vec3 c3) {
  vec3 v0 = normalize(c0 - p), v1 = normalize(c1 - p), v2 = normalize(c2 - p), v3 = normalize(c3 - p);
  float s = acos(clamp(dot(v0, v1), -1.0, 1.0)) * dot(n, sn(cross(v0, v1))) + acos(clamp(dot(v1, v2), -1.0, 1.0)) * dot(n, sn(cross(v1, v2)))
          + acos(clamp(dot(v2, v3), -1.0, 1.0)) * dot(n, sn(cross(v2, v3))) + acos(clamp(dot(v3, v0), -1.0, 1.0)) * dot(n, sn(cross(v3, v0)));
  return abs(s) / 6.2832;
}
// oclusión del cielo: la luz ambiente del HDRI no sabe que hay muros, forjado ni patio
float ocl(vec3 p, vec3 n) {
  float o = 1.0;
  if (p.y < ${f4(TOP)} && abs(p.x) < ${f4(A + 0.03)} && p.z > ${f4(ZC - 0.3)}) {          // zanja de la rampa (sección X–Y)
    float l = length(n.xy);
    if (l > 0.05) { vec2 n2 = n.xy / l;
      float F = vf2(p.xy, n2, vec2(${f4(-A)}, ${f4(TOP)}), vec2(${f4(A)}, ${f4(TOP)})) + 0.5 * (1.0 - n2.y);
      o *= mix(1.0, clamp(F, 0.0, 1.0), l); }
  }
  if (p.z < ${f4(ZC)} && p.y < ${f4(SOF + 0.01)} && abs(p.x) < ${f4(A + 0.03)}) {          // bajo el forjado: luz por la boca
    float yb = pisoY(${f4(ZC)});
    float F = ffr(p, n, vec3(${f4(-A)}, yb, ${f4(ZC)}), vec3(${f4(A)}, yb, ${f4(ZC)}), vec3(${f4(A)}, ${f4(SOF)}, ${f4(ZC)}), vec3(${f4(-A)}, ${f4(SOF)}, ${f4(ZC)}));
    o = min(o, F * 1.5 + 0.05);
  }
  if (abs(p.x) < ${f4(XR + 0.02)} && p.z < 0.05 && p.y < ${f4(HE)})                         // patio entre las alas
    o *= 1.0 - 0.18 * smoothstep(0.3, -4.0, p.z) * (1.0 - smoothstep(-1.0, 10.0, p.y));
  return o;
}`;
const VERT_PARS = 'uniform mat4 uInvG; varying vec3 vPosG; varying vec3 vNorG;';
const VERT_MAIN = `{ mat4 mg = uInvG * modelMatrix;
  #ifdef USE_INSTANCING
    vPosG = (mg * instanceMatrix * vec4(transformed, 1.0)).xyz; vNorG = normalize(mat3(mg) * mat3(instanceMatrix) * objectNormal);
  #else
    vPosG = (mg * vec4(transformed, 1.0)).xyz; vNorG = normalize(mat3(mg) * objectNormal);
  #endif
}`;
// color mojado / limo / línea de barro (bajo la marca del agua) y manchas
const COLOR = tipo => `
vec3 nG = normalize(vNorG);
float hz = abs(nG.x) > 0.5 ? vPosG.z : vPosG.x;
float hm = uMarca - vPosG.y + 0.016 * (fbm(vec2(hz * 3.0, (vPosG.y + vPosG.z) * 1.5)) - 0.5);
float bajo = smoothstep(-0.003, 0.003, hm);
float linea = exp(-pow((hm - 0.008) / 0.011, 2.0));
float sumer = smoothstep(0.0, 0.02, uNivel - vPosG.y);
float mojado = max(bajo, exp(-max(vPosG.y - uNivel, 0.0) / 0.025));
vec3 limo = vec3(0.20, 0.15, 0.095) * (0.7 + 0.6 * fbm(vec2(hz, vPosG.y + vPosG.z) * 2.5 + 3.0));
diffuseColor.rgb = mix(diffuseColor.rgb, limo, bajo * 0.55);
diffuseColor.rgb *= 1.0 - 0.45 * mojado;
float charco = smoothstep(0.55, 0.7, fbm(vPosG.xz * 1.7 + 4.0)) * bajo * step(0.7, nG.y);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.10, 0.065), linea * 0.75 * (1.0 - sumer));
${tipo === 'pared' || tipo === 'puerta' ? `
float chorreo = smoothstep(0.52, 0.76, fbm(vec2(hz * 1.7, vPosG.y * 0.22))) * smoothstep(-1.8, 0.1, vPosG.y);
float mancha = smoothstep(0.6, 0.86, fbm(vec2(hz, vPosG.y) * 1.6 + 9.0));
diffuseColor.rgb *= (1.0 - ${tipo === 'puerta' ? 0.12 : 0.24} * chorreo) * (1.0 - ${tipo === 'puerta' ? 0.08 : 0.14} * mancha);` : ''}
${tipo === 'suelo' ? `
float qg = (vPosG.z + 0.9 * abs(vPosG.x)) / 0.15;                      // estrías antideslizantes en espiga
float aaG = clamp(1.5 - fwidth(qg) * 7.0, 0.0, 1.0) * step(vPosG.z, ${f4(Z0 + 0.1)}) * step(${f4(Z3 + 0.1)}, vPosG.z);
float ug = fract(qg) - 0.5, dg = abs(ug) * 0.15;
float gr = (1.0 - smoothstep(0.005, 0.014, dg)) * aaG * (0.5 + 0.7 * fbm(vPosG.xz * 3.0));
float rueda = exp(-pow((abs(vPosG.x) - 0.8) / 0.16, 2.0)) * (0.6 + 0.4 * fbm(vPosG.xz * vec2(4.0, 0.6)));
diffuseColor.rgb *= (1.0 - 0.16 * gr) * (1.0 - 0.16 * rueda * (1.0 - bajo));` : ''}`;
const NORMAL = tipo => `
${tipo === 'suelo' ? `{ float tg = clamp((dg - 0.005) / 0.009, 0.0, 1.0), dh = 0.6 * 6.0 * tg * (1.0 - tg) * sign(ug) * 0.15;
  vec3 pl = vec3(-dh * 0.9 * sign(vPosG.x) / 0.15, 0.0, -dh / 0.15) * aaG;
  normal = normalize(normal + (viewMatrix * (uMatG * vec4(pl, 0.0))).xyz); }` : ''}
normal = normalize(mix(normal, nonPerturbedNormal, 0.6 * mojado));`;
const LUZ = agua => `{ float oc = ocl(vPosG, normalize(vNorG));
  reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= oc;
  #if NUM_DIR_LIGHTS > 0
  { vec3 upV = normalize((viewMatrix * (uMatG * vec4(0.0, 1.0, 0.0, 0.0))).xyz);
    vec3 Es = directionalLights[0].color * max(dot(upV, directionalLights[0].direction), 0.0);
    reflectedLight.indirectDiffuse += Es * vec3(0.11, 0.088, 0.06) * (1.0 - oc) * BRDF_Lambert(material.diffuseColor); }
  #endif
  ${agua ? `float dw = max(uNivel - vPosG.y, 0.0);
  if (dw > 0.0) { vec3 Tr = exp(-uK * dw);
    reflectedLight.directDiffuse *= Tr; reflectedLight.indirectDiffuse *= Tr;
    reflectedLight.directSpecular *= Tr * 0.2; reflectedLight.indirectSpecular *= Tr * 0.2; }` : ''} }`;

// tipos: suelo, pared, puerta, ext (mojado + bajo el agua), flota (solo bajo el agua), fachada (solo oclusión)
function parche(m, tipo, U) {
  const prev = m.onBeforeCompile, key0 = m.customProgramCacheKey.bind(m);
  const color = !['flota', 'fachada'].includes(tipo), agua = tipo !== 'fachada';
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <fog_vertex>', '#include <fog_vertex>\n' + VERT_MAIN);
    let fs = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL);
    if (color) fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR(tipo))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.3, mojado * (1.0 - sumer)), 0.06, charco * (1.0 - sumer));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORMAL(tipo));
    s.fragmentShader = fs.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + LUZ(agua));
  };
  m.customProgramCacheKey = () => key0() + '|garaje_' + tipo;
  return m;
}

// ------------------------------------------------------------------ texturas de lienzo
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function texLienzo(c, srgb, rep = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// normales de rayas horizontales (lamas, paneles): n periodos en la textura, perfil(f) = altura, f ∈ [0, 1)
function texRayas(n, perfil, k = 40, alto = 512) {
  const [c, x] = lienzo(4, alto), im = x.createImageData(4, alto), h = j => perfil((((j + alto) % alto) / alto * n) % 1);
  for (let j = 0; j < alto; j++) {
    const d = (h(j + 1) - h(j - 1)) * 0.5 * k, l = Math.hypot(d, 1);
    for (let i = 0; i < 4; i++) { const p = (j * 4 + i) * 4; im.data[p] = 128; im.data[p + 1] = (d / l * 0.5 + 0.5) * 255; im.data[p + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[p + 3] = 255; }
  }
  x.putImageData(im, 0, 0); return texLienzo(c, false);
}
// ondas pequeñas del agua (normal que se repite): suma de senos con frecuencias enteras
function texOndas(N = 256) {
  const W = []; for (let i = 0; i < 46; i++) {
    const a = rnd(i * 3.3) * Math.PI * 2, k = 3 + Math.floor(rnd(i * 5.1) * 22);
    const kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); if (!kx && !ky) continue;
    W.push([kx, ky, Math.pow(Math.hypot(kx, ky), -1.25), rnd(i * 7.7) * 6.283]);
  }
  const gx = new Float32Array(N * N), gy = new Float32Array(N * N); let mx = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let sx = 0, sy = 0; for (const [kx, ky, am, ph] of W) { const c = Math.cos(6.2832 * (kx * x + ky * y) / N + ph) * am * 6.2832; sx += c * kx; sy += c * ky; }
    gx[y * N + x] = sx; gy[y * N + x] = sy; mx = Math.max(mx, Math.abs(sx), Math.abs(sy));
  }
  const [c, ctx] = lienzo(N, N), im = ctx.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const p = i * 4; im.data[p] = (-gx[i] / mx * 0.5 + 0.5) * 255; im.data[p + 1] = (-gy[i] / mx * 0.5 + 0.5) * 255; im.data[p + 2] = 255; im.data[p + 3] = 255; }
  ctx.putImageData(im, 0, 0); return texLienzo(c, false);
}
// hojas: atlas 2×2 (plátano de sombra seco, chopo amarilla, hoja ocre, hoja verde oscura)
function texHojas() {
  const [c, x] = lienzo(512, 512);
  const tipos = [['#5a4228', '#3d2c19', 'palma'], ['#7d6a30', '#5a4a20', 'oval'], ['#6e4524', '#4a2e17', 'oval'], ['#47502a', '#323a1c', 'lanza']];
  tipos.forEach(([c1, c2, f], i) => {
    const ox = (i % 2) * 256 + 128, oy = Math.floor(i / 2) * 256 + 128;
    x.save(); x.translate(ox, oy); x.rotate(rnd(i) * 0.4 - 0.2); x.beginPath();
    if (f === 'palma') for (let k = 0; k <= 160; k++) {
      const t = k / 160 * Math.PI * 2, lob = Math.pow(Math.abs(Math.cos(2.5 * (t + Math.PI / 2))), 0.8);
      const r = 104 * (0.46 + 0.54 * lob) * (Math.abs(t - Math.PI * 1.5) < 0.5 ? 0.55 : 1);
      x.lineTo(Math.cos(t) * r, Math.sin(t) * r);
    } else {
      const L = 110, W0 = f === 'oval' ? 52 : 26;
      for (let k = 0; k <= 60; k++) { const s = k / 60; x.lineTo(W0 * Math.pow(Math.sin(Math.PI * s), 0.85) * (1 - 0.3 * s), L - 2 * L * s); }
      for (let k = 60; k >= 0; k--) { const s = k / 60; x.lineTo(-W0 * Math.pow(Math.sin(Math.PI * s), 0.85) * (1 - 0.3 * s), L - 2 * L * s); }
    }
    x.closePath();
    const g = x.createLinearGradient(-90, -90, 90, 90); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill();
    x.clip();
    for (let k = 0; k < 60; k++) {   // manchas de hoja podrida
      x.fillStyle = `rgba(${30 + rnd(i * 50 + k) * 40},${22 + rnd(i * 51 + k) * 25},10,${0.12 + rnd(i * 52 + k) * 0.25})`;
      x.beginPath(); x.arc((rnd(i * 53 + k) - 0.5) * 200, (rnd(i * 54 + k) - 0.5) * 200, 3 + rnd(i * 55 + k) * 12, 0, 7); x.fill();
    }
    x.strokeStyle = 'rgba(40,30,15,0.45)'; x.lineWidth = 3;   // nervios
    const nerv = f === 'palma' ? [-90, -54, -18, 18, 54].map(d => (d - 90) * Math.PI / 180 + Math.PI) : [Math.PI * 1.5];
    nerv.forEach(a => { x.beginPath(); x.moveTo(0, f === 'palma' ? 30 : 110); x.lineTo(Math.cos(a) * 100, Math.sin(a) * 100 + (f === 'palma' ? 0 : -10)); x.stroke(); });
    x.restore();
    x.strokeStyle = c2; x.lineWidth = 5; x.beginPath(); x.moveTo(ox, oy + (f === 'palma' ? 40 : 110)); x.lineTo(ox + 4, oy + 126); x.stroke();   // rabillo
  });
  const t = texLienzo(c, true, false); return t;
}
function texEspuma() {     // espuma sucia: racimos de burbujas
  const [c, x] = lienzo(256, 256);
  const bl = Array.from({ length: 6 }, (_, i) => [60 + rnd(i * 9) * 136, 60 + rnd(i * 9 + 1) * 136, 30 + rnd(i * 9 + 2) * 40]);
  for (let k = 0; k < 2600; k++) {
    const px = rnd(k * 1.37) * 256, py = rnd(k * 2.71) * 256;
    let m = 0; for (const [bx, by, br] of bl) m = Math.max(m, Math.exp(-((px - bx) ** 2 + (py - by) ** 2) / (br * br)));
    if (rnd(k * 3.9) > m * 1.15) continue;
    const r = 0.8 + rnd(k * 4.3) * 3.2, a = 0.35 + 0.5 * m;
    x.fillStyle = `rgba(${215 + rnd(k) * 25},${205 + rnd(k) * 22},${180 + rnd(k) * 25},${a})`; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  return texLienzo(c, true, false);
}
function texFranjas() {    // franjas amarillas y negras del canto del forjado (gálibo)
  const [c, x] = lienzo(512, 64); x.fillStyle = '#d8b21c'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#171614';
  for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 64, 64); x.lineTo(i * 64 + 32, 64); x.lineTo(i * 64 + 96, 0); x.lineTo(i * 64 + 64, 0); x.fill(); }
  for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(60,50,35,${rnd(k) * 0.18})`; x.fillRect(rnd(k * 2.2) * 512, rnd(k * 3.3) * 64, 2 + rnd(k * 4.4) * 9, 1 + rnd(k * 5.5) * 4); }
  return texLienzo(c, true);
}
function texVado() {       // placa de vado permanente
  const [c, x] = lienzo(256, 176); x.fillStyle = '#f1f1ec'; x.fillRect(0, 0, 256, 176); x.strokeStyle = '#1b1b1b'; x.lineWidth = 5; x.strokeRect(4, 4, 248, 168);
  x.fillStyle = '#c4161c'; x.beginPath(); x.arc(70, 88, 52, 0, 7); x.fill(); x.fillStyle = '#1f4fa0'; x.beginPath(); x.arc(70, 88, 40, 0, 7); x.fill();
  x.strokeStyle = '#c4161c'; x.lineWidth = 10; x.beginPath(); x.moveTo(42, 60); x.lineTo(98, 116); x.stroke();
  x.fillStyle = '#1b1b1b'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText('VADO', 186, 66);
  x.font = 'bold 17px sans-serif'; x.fillText('PERMANENTE', 186, 96); x.font = '16px sans-serif'; x.fillText('Nº 482', 186, 132);
  return texLienzo(c, true, false);
}
function texMancha() {     // mancha mojada alrededor del imbornal (alfa)
  const [c, x] = lienzo(256, 128); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 140; k++) {
    const u = rnd(k * 1.9), px = 30 + u * 200, py = 18 + (1 - u) * 10 + rnd(k * 2.3) * (14 + 70 * Math.pow(1 - Math.abs(u - 0.71), 3)), r = 7 + rnd(k * 3.1) * 18;
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r);
  }
  return texLienzo(c, false, false);
}
function texMota() {
  const [c, x] = lienzo(32, 32), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return texLienzo(c, true, false);
}

// ------------------------------------------------------------------ GARAJE
export function makeGaraje(R, opts = {}) {
  const G = new THREE.Group(); G.name = 'garaje';
  let nivel = opts.nivel ?? -0.25;
  const marca = opts.marca ?? nivel + 0.07, ancho = opts.ancho ?? 20, calzada = opts.calzada ?? 6, reflejo = opts.reflejo ?? 0.5;
  const U = {
    uInvG: { value: new THREE.Matrix4() }, uMatG: { value: new THREE.Matrix4() }, uNivel: { value: nivel }, uMarca: { value: marca },
    uT: { value: 0 }, uK: { value: new THREE.Vector3(1.25, 1.0, 1.65) },
  };
  const P = (m, tipo) => parche(m, tipo, U);
  const std = o => new THREE.MeshStandardMaterial(o);

  // ---------------------------------------------------------------- materiales
  const M = {
    suelo: P(R.pbr('hormigon', { color: 0xcbc4b8 }), 'suelo'),
    muro: P(R.pbr('hormigon', { color: 0xdcd6cc }), 'pared'),
    techo: P(R.pbr('hormigon', { color: 0xcfc9bf }), 'pared'),
    canal: P(std({ color: 0x2e2a25, roughness: 0.95 }), 'ext'),
    rejilla: P(std({ color: 0x5f6163, roughness: 0.5, metalness: 0.75 }), 'ext'),
    puerta: P(std({ color: 0xbcb9af, roughness: 0.55, metalness: 0.1, normalScale: new THREE.Vector2(0.7, 0.7), normalMap: texRayas(1, f => {
      const p = (f * 4) % 1, j = Math.min(p, 1 - p);                         // 4 paneles con junta y dos nervios cada uno
      return j < 0.02 ? -0.5 + j / 0.02 * 0.5 : 0.25 * (Math.exp(-(((p - 0.36) / 0.025) ** 2)) + Math.exp(-(((p - 0.66) / 0.025) ** 2)));
    }, 90, 1024) }), 'puerta'),
    guia: P(std({ color: 0x6d6f70, roughness: 0.5, metalness: 0.45 }), 'puerta'),
    chapaVerde: P(std({ color: 0x3d4a3f, roughness: 0.55, metalness: 0.3 }), 'fachada'),
    baranda: P(std({ color: 0x353b3a, roughness: 0.42, metalness: 0.45 }), 'fachada'),
    paso: P(R.pbr('baldosa', { color: 0xd9d2c8 }), 'fachada'),
    fachada: P(R.pbr('fachada', { color: 0xf1dfc0 }), 'fachada'),
    bajo: P(R.pbr('fachada', { color: 0xe0d2bd, normal: 0.7 }), 'fachada'),
    piedra: P(R.pbr('hormigon', { color: 0xebe6dc, rough: 0.85 }), 'fachada'),
    marco: P(std({ color: 0xe8e6e1, roughness: 0.42, metalness: 0.1 }), 'fachada'),
    cristal: P(new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 }), 'fachada'),
    persiana: P(std({ color: 0xcfc5ae, roughness: 0.55, normalMap: texRayas(20, f => (f < 0.1 ? 0 : Math.pow(Math.sin(Math.PI * (f - 0.1) / 0.9), 0.5))), normalScale: new THREE.Vector2(0.8, 0.8) }), 'fachada'),
    cierre: P(std({ color: 0x8e9194, roughness: 0.48, metalness: 0.55, normalMap: texRayas(12, f => (f < 0.06 ? 0 : Math.pow(Math.sin(Math.PI * (f - 0.06) / 0.94), 0.4))) }), 'fachada'),
    hierro: P(std({ color: 0x242628, roughness: 0.5, metalness: 0.55 }), 'fachada'),
    acera: R.pbr('acera', { color: 0xe4ddd2 }), bordillo: R.pbr('hormigon', { color: 0xc4bfb7 }), rigola: R.pbr('hormigon', { color: 0xb1aca4 }),
    asfalto: R.pbr('asfalto'),
    imbornal: std({ color: 0x2a2a29, roughness: 0.5, metalness: 0.65 }), pozo: std({ color: 0x070706, roughness: 1 }),
    franjas: P(std({ map: texFranjas(), roughness: 0.6 }), 'fachada'),
    vado: std({ map: texVado(), roughness: 0.4 }),
  };

  // ---------------------------------------------------------------- geometría (se funde por material al final)
  const GE = {};
  const pon = (k, g) => { (GE[k] ||= []).push(g); return g; };
  const caja = (k, x0, x1, y0, y1, z0, z1, m = 1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); if (m) R.uvMundo(g, m); return pon(k, g); };
  // rejilla de suelo y = fy(x, z) sobre los cortes xs × zs (sin las celdas que diga «quita»); UV en metros / m
  function malla(k, xs, zs, fy, m, quita = () => false) {
    const pos = [], uv = [], idx = [], nx = xs.length;
    zs.forEach(z => xs.forEach(x => { pos.push(x, fy(x, z), z); uv.push(x / m, -z / m); }));
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
      if (quita((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue;
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return pon(k, g);
  }
  const rango = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const cortes = (...L) => [...new Set(L.flat().map(v => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);

  // RAMPA: suelo con acuerdos, canaleta transversal al pie
  const ZCa = [-6.86, -6.66];                                     // canaleta (z)
  const zsR = cortes(rango(ZD - 0.3, 0.5, 90), ZCa, [Z0, Z1, Z2, Z3]);
  malla('suelo', cortes(rango(-A - 0.05, A + 0.05, 6)), zsR, (x, z) => pisoY(z), 2.2, (x, z) => z > ZCa[0] && z < ZCa[1]);
  caja('canal', -A, A, YB - 0.22, YB - 0.2, ZCa[0], ZCa[1]); caja('canal', -A, A, YB - 0.22, YB, ZCa[0] - 0.02, ZCa[0]); caja('canal', -A, A, YB - 0.22, YB, ZCa[1], ZCa[1] + 0.02);
  caja('rejilla', -A, A, YB - 0.035, YB - 0.005, ZCa[0], ZCa[0] + 0.025, 0); caja('rejilla', -A, A, YB - 0.035, YB - 0.005, ZCa[1] - 0.025, ZCa[1], 0);
  for (let x = -A + 0.02; x < A; x += 0.032) caja('rejilla', x - 0.0035, x + 0.0035, YB - 0.04, YB - 0.006, ZCa[0] + 0.02, ZCa[1] - 0.02, 0);
  for (let z = ZCa[0] + 0.07; z < ZCa[1] - 0.05; z += 0.065) caja('rejilla', -A, A, YB - 0.03, YB - 0.022, z - 0.003, z + 0.003, 0);
  // muros de contención (con albardilla) y, bajo el forjado, hasta el techo
  for (const s of [-1, 1]) {
    const xi = s * A, xo = s * (A + MG), x0 = Math.min(xi, xo), x1 = Math.max(xi, xo);
    caja('muro', x0, x1, YB - 0.5, TOP - 0.05, ZC, 0.0, 2.5);
    caja('piedra', Math.min(xi - s * 0.03, xo + s * 0.02), Math.max(xi - s * 0.03, xo + s * 0.02), TOP - 0.05, TOP, ZC, 0.0, 1.2);
    caja('muro', x0, x1, YB - 0.5, SOF, ZD - 0.3, ZC, 2.5);
  }
  // forjado del bloque de atrás sobre el final de la rampa, con su canto pintado de franjas
  caja('techo', -A - MG, A + MG, SOF, SOF + 0.4, ZD - 0.3, ZC, 2.5);
  { const g = new THREE.PlaneGeometry(2 * (A + MG), 0.4).translate(0, SOF + 0.2, ZC + 0.004); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4.2); pon('franjas', g); }
  caja('techo', -0.6, 0.6, SOF - 0.06, SOF, -6.6, -6.48, 1);               // pantalla fluorescente (apagada)
  caja('techo', A - 0.08, A - 0.04, SOF - 0.05, SOF - 0.01, ZD, ZC, 0);   // tubo eléctrico
  // PUERTA seccional, guías y dintel
  { const g = new THREE.PlaneGeometry(3.0, HP).translate(0, YB + HP / 2, ZD + 0.02); pon('puerta', g); }
  caja('muro', -A, A, YB + HP, SOF, ZD - 0.25, ZD, 2.5);
  for (const s of [-1, 1]) caja('guia', s * 1.5 - 0.05, s * 1.5 + 0.05, YB, YB + HP + 0.04, ZD, ZD + 0.08, 0);
  caja('guia', -1.55, 1.55, YB + HP, YB + HP + 0.08, ZD, ZD + 0.06, 0);
  caja('guia', -0.18, 0.18, YB + 0.12, YB + 0.16, ZD + 0.02, ZD + 0.05, 0);      // tirador
  // barandillas sobre los muros
  for (const s of [-1, 1]) {
    const xb = s * (A + MG / 2), y0 = TOP, hb = 1.0;
    for (const [yy, r] of [[y0 + hb, 0.024], [y0 + 0.52, 0.016], [y0 + 0.1, 0.016]]) {
      const g = new THREE.CylinderGeometry(r, r, -ZC - 0.1, 10).rotateX(Math.PI / 2).translate(xb, yy, ZC / 2); pon('baranda', g);
    }
    for (let z = -0.05; z > ZC + 0.05; z -= 1.2) caja('baranda', xb - 0.025, xb + 0.025, y0, y0 + hb, z - 0.025, z + 0.025, 0);
    for (let z = -0.15; z > ZC + 0.1; z -= 0.11) caja('baranda', xb - 0.007, xb + 0.007, y0 + 0.1, y0 + hb, z - 0.007, z + 0.007, 0);
  }
  // pasos del patio a ambos lados de la rampa
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(XR - A - MG, -ZC).rotateX(-Math.PI / 2).translate(s * (XR + A + MG) / 2, 0, ZC / 2); R.uvMundo(g, 1.3); pon('paso', g); }

  // ---------------------------------------------------------------- EDIFICIO (fachadas de revoco, ventanas, balcones)
  const D = 12;                                       // fondo de los volúmenes
  for (const s of [-1, 1]) {                          // alas a los lados del patio (fachada en z = 0)
    const x0 = Math.min(s * XR, s * ancho / 2), x1 = Math.max(s * XR, s * ancho / 2);
    caja('bajo', x0, x1, 0, PL[0], -D, 0, 2.5); caja('fachada', x0, x1, PL[0], HE, -D, 0, 2);
    caja('piedra', x0, x1, 0, 0.6, -0.03, 0.03, 1.2);                                         // zócalo
    caja('piedra', x0, x1, PL[0] - 0.05, PL[0] + 0.12, 0, 0.09, 1.2);                       // imposta
    caja('piedra', x0, x1, HE - 0.14, HE, 0, 0.06, 1.2);                                      // albardilla del pretil
  }
  caja('bajo', -XR, -A - MG, 0, SOF + 0.4, -D, ZC, 2.5); caja('bajo', A + MG, XR, 0, SOF + 0.4, -D, ZC, 2.5);
  caja('bajo', -XR, XR, SOF + 0.4, PL[0], -D, ZC, 2.5); caja('fachada', -XR, XR, PL[0], HE, -D, ZC, 2);
  caja('piedra', -XR, XR, PL[0] - 0.05, PL[0] + 0.12, ZC, ZC + 0.09, 1.2); caja('piedra', -XR, XR, HE - 0.14, HE, ZC, ZC + 0.06, 1.2);
  for (const s of [-1, 1]) caja('piedra', s * XR - (s > 0 ? 0.03 : 0), s * XR + (s > 0 ? 0 : 0.03), 0, 0.6, ZC, 0, 1.2);   // zócalo del patio
  // constructor de fachada: (u a lo largo, v arriba, w hacia fuera) → marco local
  const fach = (M4) => (k, u0, u1, v0, v1, w0, w1, m = 1) => {
    const g = new THREE.BoxGeometry(u1 - u0, v1 - v0, w1 - w0).translate((u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2).applyMatrix4(M4);
    if (m) R.uvMundo(g, m); return pon(k, g);
  };
  const fZ0 = fach(new THREE.Matrix4().makeTranslation(0, 0, 0));
  const fZC = fach(new THREE.Matrix4().makeTranslation(0, 0, ZC));
  const fXi = fach(new THREE.Matrix4().makeTranslation(-XR, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));   // pared izquierda del patio (mira a +X)
  const fXd = fach(new THREE.Matrix4().makeTranslation(XR, 0, 0).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)));   // pared derecha (mira a −X)
  function ventana(f, u, v0, w, h, o = {}) {        // v0 = alféizar
    const t = 0.06, v1 = v0 + h;
    f('marco', u - w / 2, u + w / 2, v0, v0 + t, 0, 0.07, 0); f('marco', u - w / 2, u + w / 2, v1 - t, v1, 0, 0.07, 0);
    f('marco', u - w / 2, u - w / 2 + t, v0, v1, 0, 0.07, 0); f('marco', u + w / 2 - t, u + w / 2, v0, v1, 0, 0.07, 0);
    f('marco', u - 0.03, u + 0.03, v0, v1, 0, 0.06, 0);
    f('cristal', u - w / 2 + t, u + w / 2 - t, v0 + t, v1 - t, 0, 0.03, 0);
    f('marco', u - w / 2 - 0.05, u + w / 2 + 0.05, v1, v1 + 0.2, 0, 0.05, 0);                 // cajón de la persiana
    const k = o.persiana ?? 0.3;
    if (k > 0) f('persiana', u - w / 2 + 0.04, u + w / 2 - 0.04, v1 - (h - 0.08) * k, v1, 0.07, 0.085, 1);
    if (o.reja) for (let x = u - w / 2 + 0.1; x < u + w / 2 - 0.05; x += 0.12) f('hierro', x - 0.008, x + 0.008, v0 + 0.02, v1 - 0.02, 0.1, 0.116, 0);
    if (!o.balcon) f('piedra', u - w / 2 - 0.07, u + w / 2 + 0.07, v0 - 0.05, v0, 0, 0.12, 0);
  }
  function balcon(f, u, v, w, d = 0.85) {            // v = cara superior del vuelo
    f('piedra', u - w / 2, u + w / 2, v - 0.14, v, 0, d, 1.2);
    const hb = 0.95, b = 0.0075;
    f('hierro', u - w / 2, u + w / 2, v + hb - 0.04, v + hb, d - 0.06, d - 0.01, 0); f('hierro', u - w / 2, u + w / 2, v + 0.08, v + 0.11, d - 0.05, d - 0.02, 0);
    for (let x = u - w / 2 + 0.07; x < u + w / 2 - 0.04; x += 0.11) f('hierro', x - b, x + b, v + 0.08, v + hb - 0.03, d - 0.042, d - 0.028, 0);
    for (const s of [-1, 1]) {
      const uu = u + s * (w / 2 - 0.025);
      f('hierro', uu - 0.025, uu + 0.025, v + hb - 0.04, v + hb, 0, d, 0); f('hierro', uu - 0.015, uu + 0.015, v + 0.08, v + 0.11, 0, d, 0);
      for (let z = 0.1; z < d - 0.05; z += 0.11) f('hierro', uu - b, uu + b, v + 0.08, v + hb - 0.03, z - b, z + b, 0);
    }
  }
  const planta = (f, u, b, tipo, w = 1.25) => {      // hueco de una planta: 'b' balcón, 'v' ventana
    if (tipo === 'b') { balcon(f, u, b + 0.06, w + 0.9); ventana(f, u, b + 0.08, w + 0.15, 2.1, { balcon: true, persiana: 0.15 + rnd(u * 7 + b) * 0.4 }); }
    else ventana(f, u, b + 0.95, w, 1.3, { persiana: rnd(u * 3 + b) < 0.3 ? 0.85 : 0.1 + rnd(u * 5 + b) * 0.35 });
  };
  for (const s of [-1, 1]) {
    const us = [s * 4.7, s * 8.0];
    PL.forEach((b, i) => us.forEach((u, j) => planta(fZ0, u, b, (i + j + (s > 0 ? 1 : 0)) % 2 ? 'v' : 'b')));
    PL.forEach((b, i) => planta(s < 0 ? fXi : fXd, s < 0 ? 3.0 : -3.0, b, 'v', 0.9));    // ventanas pequeñas del patio
  }
  PL.forEach((b, i) => { planta(fZC, -1.45, b, i % 2 ? 'v' : 'b'); planta(fZC, 1.45, b, i % 2 ? 'b' : 'v'); });
  // bajos: portal acristalado (ala izquierda), escaparate y local cerrado con cierre metálico (ala derecha)
  { const u = -4.7; fZ0('piedra', u - 1.0, u + 1.0, 0, 2.95, 0, 0.1, 1.2); fZ0('marco', u - 0.75, u + 0.75, 0.02, 2.7, 0.1, 0.16, 0);
    fZ0('cristal', u - 0.68, u + 0.68, 0.06, 2.64, 0.1, 0.17, 0); fZ0('marco', u - 0.03, u + 0.03, 0.06, 2.64, 0.1, 0.18, 0); fZ0('hierro', u - 0.25, u - 0.07, 1.0, 1.04, 0.17, 0.2, 0); }
  ventana(fZ0, -8.1, 0.75, 2.3, 1.9, { persiana: 0, reja: true });
  fZ0('cierre', 4.9, 8.3, 0.0, 2.75, 0.02, 0.05, 1); fZ0('hierro', 4.82, 8.38, 2.75, 3.0, 0.0, 0.12, 0); fZ0('hierro', 4.82, 4.9, 0, 2.75, 0, 0.07, 0); fZ0('hierro', 8.3, 8.38, 0, 2.75, 0, 0.07, 0);
  ventana(fZ0, 9.2, 1.1, 0.8, 1.3, { persiana: 0.5, reja: true });
  // bloque de atrás, junto a la rampa: puerta metálica (cuarto de contadores) y rejilla de ventilación del garaje
  fZC('chapaVerde', -2.85, -2.0, 0, 2.1, 0, 0.04, 0); fZC('hierro', -2.12, -2.07, 0.95, 1.1, 0.04, 0.07, 0);
  fZC('cierre', 2.05, 2.85, 1.0, 1.6, 0.0, 0.04, 1);
  // placa de vado
  { const g = new THREE.PlaneGeometry(0.45, 0.31).translate(3.45, 2.1, 0.012); pon('vado', g); }

  // ---------------------------------------------------------------- CALLE: acera con vado, bordillo, rigola, imbornal, calzada
  const XG = 3.3, ZG = [ZB + 0.02, ZB + 0.28], XGa = [XG - 0.3, XG + 0.3];     // imbornal en la rigola
  const vadoX = x => 1 - cl((Math.abs(x) - 1.9) / 0.8);
  const yAcera = (x, z) => -0.11 * vadoX(x) * (z <= ZB - 0.85 ? 0 : (t => t * t * (3 - 2 * t))(cl((z - (ZB - 0.85)) / 0.7)));
  if (opts.calle !== false) {
    const xs = cortes(rango(-ancho / 2, ancho / 2, 40), [-A, A, -2.7, 2.7, -1.9, 1.9], rango(-2.7, 2.7, 12));
    malla('acera', xs, cortes(rango(0, ZB - 0.15, 8), [0.5, ZB - 0.85, ZB - 0.6, ZB - 0.35]), yAcera, 2.4, (x, z) => Math.abs(x) < A && z < 0.5);
    // bordillo (rebajado en el vado): cara superior y frente
    const pos = [], idx = [], uv = [];
    xs.forEach((x, i) => {
      const yt = yAcera(x, ZB - 0.15); pos.push(x, yt, ZB - 0.15, x, yt, ZB, x, yt, ZB, x, YC, ZB); uv.push(x, 0, x, 0.15, x, 0, x, 0.15 + yt - YC);
      if (i) { const a = (i - 1) * 4, b = i * 4; idx.push(a, a + 1, b, b, a + 1, b + 1, a + 2, a + 3, b + 2, b + 2, a + 3, b + 3); }
    });
    const gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gb.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gb.setIndex(idx); gb.computeVertexNormals(); pon('bordillo', gb);
    malla('rigola', cortes(rango(-ancho / 2, ancho / 2, 20), XGa), cortes([ZB, ZB + 0.3], ZG), () => YC + 0.003, 1.0, (x, z) => x > XGa[0] && x < XGa[1] && z > ZG[0] && z < ZG[1]);
    if (calzada > 0) malla('asfalto', rango(-ancho / 2, ancho / 2, 4), [ZB + 0.3, ZB + 0.3 + calzada], () => YC, 3.5);
    // imbornal: marco y barrotes de fundición, pozo oscuro con agua al fondo
    const yg = YC + 0.003;
    caja('imbornal', XGa[0] - 0.03, XGa[1] + 0.03, yg - 0.02, yg + 0.004, ZG[0] - 0.03, ZG[0], 0); caja('imbornal', XGa[0] - 0.03, XGa[1] + 0.03, yg - 0.02, yg + 0.004, ZG[1], ZG[1] + 0.03, 0);
    caja('imbornal', XGa[0] - 0.03, XGa[0], yg - 0.02, yg + 0.004, ZG[0], ZG[1], 0); caja('imbornal', XGa[1], XGa[1] + 0.03, yg - 0.02, yg + 0.004, ZG[0], ZG[1], 0);
    for (let x = XGa[0] + 0.035; x < XGa[1] - 0.02; x += 0.045) caja('imbornal', x - 0.011, x + 0.011, yg - 0.05, yg, ZG[0], ZG[1], 0);
    caja('imbornal', XGa[0], XGa[1], yg - 0.05, yg - 0.004, (ZG[0] + ZG[1]) / 2 - 0.012, (ZG[0] + ZG[1]) / 2 + 0.012, 0);
    caja('pozo', XGa[0], XGa[1], yg - 0.6, yg - 0.55, ZG[0], ZG[1], 0);
    for (const [x0, x1, z0, z1] of [[XGa[0] - 0.01, XGa[0], ZG[0], ZG[1]], [XGa[1], XGa[1] + 0.01, ZG[0], ZG[1]], [XGa[0], XGa[1], ZG[0] - 0.01, ZG[0]], [XGa[0], XGa[1], ZG[1], ZG[1] + 0.01]]) caja('pozo', x0, x1, yg - 0.6, yg - 0.02, z0, z1, 0);
  }

  // ---------------------------------------------------------------- mallas fundidas
  for (const [k, L] of Object.entries(GE)) {
    const m = new THREE.Mesh(mergeGeometries(L.map(g => g.index ? g : g), false), M[k]);
    m.castShadow = m.receiveShadow = true; m.name = 'garaje_' + k; G.add(m);
  }

  // ---------------------------------------------------------------- AGUA
  const UW = {
    tRip: { value: texOndas() }, tRefl: { value: null }, uTexMat: { value: new THREE.Matrix4() }, uRefl: { value: 0 },
    uCamG: { value: V(0, 5, 5) }, uFuente: { value: V(XH, nivel, zOrilla(nivel)) }, uTurb: { value: opts.turbidez ?? 0.15 },
    uColV: { value: new THREE.Color(0.10, 0.11, 0.065) }, uColT: { value: new THREE.Color(0.016, 0.017, 0.010) },
  };
  const aguaMat = new THREE.MeshPhysicalMaterial({ color: opts.colorAgua ?? 0x76634a, roughness: 0.05, metalness: 0, ior: 1.333, transparent: true, side: THREE.DoubleSide });
  aguaMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, UW);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uInvG, uTexMat; varying vec3 vPosG; varying vec3 vNorG; varying vec4 vRefl;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vPosG = (uInvG * modelMatrix * vec4(transformed, 1.0)).xyz; vNorG = vec3(0.0, 1.0, 0.0); vRefl = uTexMat * vec4(transformed, 1.0); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL + `
uniform sampler2D tRip, tRefl; uniform float uRefl, uTurb; uniform vec3 uCamG, uFuente, uColV, uColT; varying vec4 vRefl;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float pl = fbm(vPosG.xz * vec2(0.8, 0.5) + vec2(uT * 0.012, -uT * 0.008));
    diffuseColor.rgb *= 0.82 + 0.36 * pl;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 1.2, 1.1), 0.6 * exp(-length(vPosG.xz - uFuente.xz) * 1.5)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  vec2 pa = vPosG.xz;
  vec2 sl = (texture2D(tRip, pa / 1.7 + uT * vec2(0.011, 0.017)).xy * 2.0 - 1.0) * 0.08
          + (texture2D(tRip, pa / 0.61 + uT * vec2(-0.021, 0.009) + 0.37).xy * 2.0 - 1.0) * 0.06
          + (texture2D(tRip, pa / 4.3 + uT * vec2(0.004, -0.007) + 0.71).xy * 2.0 - 1.0) * 0.035
          + (texture2D(tRip, pa / 0.23 + uT * vec2(0.03, -0.024) + 0.13).xy * 2.0 - 1.0) * 0.05;
  vec2 dq = pa - uFuente.xz; float rr = length(dq) + 1e-4;                                  // anillos donde entran las mangueras
  sl += dq / rr * cos(rr * 34.0 - uT * 5.0) * 0.10 * exp(-rr * 2.6) * smoothstep(0.02, 0.10, rr);
  vec3 nA = normalize(vec3(sl.x, 1.0, sl.y));
  bool arriba = uCamG.y > uNivel;
  normal = normalize((viewMatrix * (uMatG * vec4(nA, 0.0))).xyz) * (arriba ? 1.0 : -1.0);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  #if defined( RE_IndirectSpecular )
  if (uRefl > 0.5 && arriba) radiance = texture2D(tRefl, vRefl.xy / vRefl.w + nA.xz * 0.04).rgb;
  #endif`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  reflectedLight.indirectDiffuse *= ocl(vPosG, vec3(0.0, 1.0, 0.0));')
      .replace('#include <opaque_fragment>', `{
  vec3 vd = normalize(uCamG - vPosG);
  if (arriba) {                              // desde arriba: cuerpo turbio (según el fondo) + reflejo (Fresnel)
    float aB = 1.0 - exp(-max(uNivel - pisoY(vPosG.z), 0.0) / uTurb);
    float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(nA, vd), 0.0, 1.0), 5.0);
    float a = aB + F - aB * F;
    gl_FragColor = vec4((totalDiffuse * aB + totalSpecular) / max(a, 0.001), a);
  } else {                                    // desde abajo: ventana de Snell (claridad) y reflexión total (agua turbia)
    vec3 up = normalize((viewMatrix * (uMatG * vec4(0.0, 1.0, 0.0, 0.0))).xyz), E = vec3(0.0);
    #ifdef USE_ENVMAP
    E += getIBLIrradiance(up);
    #endif
    #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) E += directionalLights[i].color * max(dot(up, directionalLights[i].direction), 0.0);
    #endif
    float w = smoothstep(0.5, 0.88, abs(dot(vd, normalize(mix(nA, vec3(0.0, 1.0, 0.0), 0.7)))));
    gl_FragColor = vec4(E * ocl(vPosG, vec3(0.0, 1.0, 0.0)) * mix(uColT, uColV, w), 1.0);
  }
}`);
  };
  aguaMat.customProgramCacheKey = () => 'garaje_agua';
  const LA = Z0 - ZD + 0.1;
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(2 * A + 0.1, LA), aguaMat);
  agua.rotation.x = -Math.PI / 2; agua.position.set(0, nivel, (Z0 + ZD) / 2); agua.receiveShadow = true; agua.name = 'garaje_agua';
  G.add(agua);
  // reflejo plano (como Reflector de three.js, a media resolución); solo con la cámara por encima del agua
  const rt = { t: null }, vc = new THREE.PerspectiveCamera(), plano = new THREE.Plane(), q4 = new THREE.Vector4(), cp = new THREE.Vector4();
  const _p = V(), _c = V(), _n = V(), _v = V(), _la = V(), _tg = V(), _rm = new THREE.Matrix4(), _sz = new THREE.Vector2();
  let ocultarEnReflejo = [];
  agua.onBeforeRender = (renderer, scene, camera) => {
    _c.setFromMatrixPosition(camera.matrixWorld); UW.uCamG.value.copy(_c).applyMatrix4(U.uInvG.value); UW.uRefl.value = 0;
    if (!reflejo || UW.uCamG.value.y < nivel + 0.01) return;
    _p.setFromMatrixPosition(agua.matrixWorld); _rm.extractRotation(agua.matrixWorld); _n.set(0, 0, 1).applyMatrix4(_rm);
    _v.subVectors(_p, _c); if (_v.dot(_n) > 0) return;
    _v.reflect(_n).negate().add(_p);
    _rm.extractRotation(camera.matrixWorld); _la.set(0, 0, -1).applyMatrix4(_rm).add(_c);
    _tg.subVectors(_p, _la).reflect(_n).negate().add(_p);
    vc.position.copy(_v); vc.up.set(0, 1, 0).applyMatrix4(_rm).reflect(_n); vc.lookAt(_tg);
    vc.far = camera.far; vc.near = camera.near; vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
    UW.uTexMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse).multiply(agua.matrixWorld);
    plano.setFromNormalAndCoplanarPoint(_n, _p).applyMatrix4(vc.matrixWorldInverse);
    cp.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
    const pm = vc.projectionMatrix.elements;
    q4.set((Math.sign(cp.x) + pm[8]) / pm[0], (Math.sign(cp.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
    cp.multiplyScalar(2 / cp.dot(q4)); pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1 - 0.003; pm[14] = cp.w;
    renderer.getDrawingBufferSize(_sz);
    const w = Math.max(16, Math.round(_sz.x * reflejo)), h = Math.max(16, Math.round(_sz.y * reflejo));
    if (!rt.t) { rt.t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); UW.tRefl.value = rt.t.texture; } else if (rt.t.width !== w || rt.t.height !== h) rt.t.setSize(w, h);
    const ocu = [agua, ...ocultarEnReflejo], vis = ocu.map(o => o.visible); ocu.forEach(o => { o.visible = false; });
    const prevRT = renderer.getRenderTarget(), prevSh = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt.t); renderer.state.buffers.depth.setMask(true);
    if (renderer.autoClear === false) renderer.clear();
    renderer.render(scene, vc);
    renderer.shadowMap.autoUpdate = prevSh; renderer.setRenderTarget(prevRT);
    if (camera.viewport !== undefined) renderer.state.viewport(camera.viewport);
    ocu.forEach((o, i) => { o.visible = vis[i]; });
    UW.uRefl.value = 1;
  };

  // ---------------------------------------------------------------- BAJO EL AGUA: niebla turbia, tinte y motas
  const colTurbio = new THREE.Color(opts.colorTurbio ?? 0x6c6343);
  const niebla = new THREE.FogExp2(colTurbio.clone(), opts.densidad ?? 0.5);
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(0.9, 0.94, 0.8) } },
    vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform vec3 uC; varying vec2 vU; void main() { gl_FragColor = vec4(uC * (1.0 - 0.14 * dot(vU, vU)) * mix(vec3(0.72, 0.74, 0.66), vec3(1.04, 1.04, 0.98), vU.y * 0.5 + 0.5), 1.0); }',
    blending: THREE.MultiplyBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  velo.frustumCulled = false; velo.renderOrder = 1e6; velo.visible = false; velo.name = 'garaje_velo'; G.add(velo);
  const NP = 700, pp = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) {
    const z = ZD + 0.05 + rnd(i * 1.3) * (zOrilla(nivel) - ZD - 0.1), y0 = pisoY(z) + 0.02;
    pp.set([(rnd(i * 2.9) * 2 - 1) * (A - 0.03), y0 + rnd(i * 4.1) * (nivel - y0 - 0.02), z], i * 3);
  }
  const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const motas = new THREE.Points(gm, new THREE.PointsMaterial({ color: 0x8f8160, size: 0.0045, map: texMota(), transparent: true, opacity: 0.5, depthWrite: false }));
  motas.visible = false; motas.frustumCulled = false; motas.name = 'garaje_motas'; G.add(motas);
  ocultarEnReflejo = [velo, motas];

  // ---------------------------------------------------------------- RESTOS FLOTANDO: hojas, botella, palos, espuma
  const atlas = texHojas();
  const matHoja = P(std({ map: atlas, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.38 }), 'flota');
  const depHoja = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: atlas, alphaTest: 0.45 });
  const geoHoja = celda => {
    const g = new THREE.PlaneGeometry(1, 1, 4, 4).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.09 * (x * x + z * z) - 0.03 * x); uv.setXY(i, (uv.getX(i) + celda % 2) / 2, (uv.getY(i) + 1 - Math.floor(celda / 2)) / 2); }
    g.computeVertexNormals(); return g;
  };
  const NH = opts.hojas ?? 44, NS = 14, hojas = [];
  for (let i = 0; i < NH + NS; i++) {
    const fija = i >= NH;      // las de la línea de la marca, varadas en el suelo
    hojas.push({ c: Math.floor(rnd(i * 6.1) * 4), u: fija ? 0 : Math.pow(rnd(i * 2.2), 1.6), x: (rnd(i * 3.7) * 2 - 1) * (A - 0.12), s: 0.07 + rnd(i * 4.4) * 0.1, r: rnd(i * 5.5) * 6.28, f: rnd(i * 8.8) * 6.28, fija });
  }
  const IH = [0, 1, 2, 3].map(c => {
    const L = hojas.filter(h => h.c === c), m = new THREE.InstancedMesh(geoHoja(c), matHoja, Math.max(1, L.length));
    m.count = L.length; m.customDepthMaterial = depHoja; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.name = 'garaje_hojas'; G.add(m); return [m, L];
  });
  // botella de plástico tumbada (PET transparente, etiqueta y tapón)
  const botella = new THREE.Group(); botella.name = 'garaje_botella';
  { const pr = [[0, 0], [0.026, 0], [0.032, 0.006], [0.034, 0.02], [0.034, 0.15], [0.031, 0.172], [0.021, 0.194], [0.0135, 0.205], [0.0128, 0.224], [0, 0.224]].map(([r, y]) => new THREE.Vector2(r, y));
    const pet = new THREE.MeshPhysicalMaterial({ color: 0xe4eeec, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
    const cuerpo = new THREE.Mesh(new THREE.LatheGeometry(pr, 22).translate(0, -0.112, 0), pet); cuerpo.renderOrder = 2;
    const etq = new THREE.Mesh(new THREE.CylinderGeometry(0.0345, 0.0345, 0.065, 22, 1, true).translate(0, -0.01, 0), P(std({ color: 0x2d6cb0, roughness: 0.45, side: THREE.DoubleSide }), 'flota'));
    const tapon = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0148, 0.02, 16).translate(0, 0.118, 0), P(std({ color: 0xe9ecef, roughness: 0.5 }), 'flota'));
    botella.add(cuerpo, etq, tapon); botella.traverse(o => { if (o.isMesh) { o.castShadow = o !== cuerpo; o.receiveShadow = true; } });
    botella.rotation.order = 'YXZ'; G.add(botella); }
  // palos y ramitas
  const matPalo = P(std({ color: 0x4e3d2b, roughness: 0.85 }), 'flota');
  const palos = [0, 1, 2, 3, 4].map(i => {
    const L = 0.28 + rnd(i * 9.1) * 0.5, r = 0.008 + rnd(i * 9.7) * 0.01, g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, L, 7).rotateZ(Math.PI / 2), matPalo); g.add(a);
    if (i % 2 === 0) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.6, L * 0.4, 6).translate(0, L * 0.2, 0).rotateX(Math.PI / 2).rotateY(0.7).translate(L * 0.1, 0, 0), matPalo); g.add(b); }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    G.add(g); return { g, u: 0.1 + rnd(i * 4.9) * 0.8, x: (rnd(i * 7.3) * 2 - 1) * (A - 0.35), r: rnd(i * 2.3) * 6.28, f: rnd(i * 5.9) * 6.28, rad: r };
  });
  // espuma sucia (en las esquinas y junto a los muros)
  const matEsp = P(std({ map: texEspuma(), transparent: true, depthWrite: false, roughness: 0.6, color: 0x9a8d72, opacity: 0.75 }), 'flota');
  const espumas = [[0.05, -1.35, 0.5], [0.12, 1.3, 0.6], [0.5, -1.4, 0.7], [0.75, 1.35, 0.55], [0.92, -0.9, 0.8], [0.96, 0.6, 0.7], [0.3, 0.2, 0.35]].map(([u, x, s], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.6).rotateX(-Math.PI / 2), matEsp); m.receiveShadow = true; m.renderOrder = 3; m.name = 'garaje_espuma'; G.add(m);
    return { m, u, x, r: rnd(i * 3.3) * 6.28, f: rnd(i * 6.6) * 6.28 };
  });
  let charco = null;
  // mancha de agua sobre la rigola y la calzada, junto al imbornal (adonde vierte la manguera de descarga)
  if (opts.calle !== false) {
    const g = new THREE.PlaneGeometry(2.6, 1.1).rotateX(-Math.PI / 2).translate(XG - 0.55, YC + 0.006, ZB + 0.5);
    const nm = UW.tRip.value.clone(); nm.repeat.set(3.5, 1.5); nm.needsUpdate = true;
    charco = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x1c1915, roughness: 0.05, transparent: true, opacity: 0.95, alphaMap: texMancha(), depthWrite: false, normalMap: nm, normalScale: new THREE.Vector2(0.25, 0.25) }));
    charco.receiveShadow = true; charco.name = 'garaje_charco'; G.add(charco);
  }

  // ---------------------------------------------------------------- anclas (marco local; las que dependen del nivel se actualizan)
  const zp = -5.75;
  const pumpLocal = V(0.3, pisoY(zp), zp);
  const hoseEntryLocal = V(), waterLineLocal = V();
  const streetDrainLocal = V(XG, YC, (ZG[0] + ZG[1]) / 2);
  const doorLocal = V(0, YB + HP / 2, ZD + 0.02);
  const marcaLocal = V(A, marca, (zOrilla(marca) + ZD) / 2);

  function setNivel(y) {
    nivel = cl(y, YB + 0.03, -0.02);
    agua.position.y = nivel; U.uNivel.value = nivel;
    const zo = zOrilla(nivel);
    hoseEntryLocal.set(XH, nivel, zo - 0.04); waterLineLocal.set(A, nivel, (zo + ZD) / 2); UW.uFuente.value.copy(hoseEntryLocal);
  }
  setNivel(nivel);

  // restos: posición a lo largo de la lámina libre (u = 0 orilla … 1 puerta)
  const _o = new THREE.Object3D(), _cc = V();
  const enAgua = (u, x, t, f) => {
    const zo = zOrilla(nivel) - 0.06, z = zo + (ZD + 0.12 - zo) * cl(u + 0.012 * Math.sin(t * 0.05 + f));
    return V(cl(x + 0.05 * Math.sin(t * 0.07 + f), -A + 0.08, A - 0.08), nivel, z);
  };
  const escena = () => { let s = G; while (s.parent) s = s.parent; return s.isScene ? s : null; };
  const est = { bajo: false, fog: null };

  function set(t = 0, cam) {
    U.uT.value = t;
    G.updateMatrixWorld(true); U.uMatG.value.copy(G.matrixWorld); U.uInvG.value.copy(G.matrixWorld).invert();
    // hojas (flotando, cabeceando) y las varadas en la marca
    const zm = zOrilla(marca);
    for (const [m, L] of IH) {
      L.forEach((h, i) => {
        if (h.fija) { const z = zm + (rnd(i * 1.7 + h.c) - 0.5) * 0.22; _o.position.set(h.x, pisoY(z) + 0.004, z); _o.rotation.set(-Math.atan(pendiente(z)), h.r, 0); }
        else { const p = enAgua(h.u, h.x, t, h.f); _o.position.set(p.x, nivel + 0.003 + 0.0025 * Math.sin(t * 1.7 + h.f), p.z); _o.rotation.set(0.05 * Math.sin(t * 1.3 + h.f), h.r + 0.06 * Math.sin(t * 0.3 + h.f), 0.05 * Math.cos(t * 1.1 + h.f)); }
        _o.scale.setScalar(h.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
    { const p = enAgua(0.42, -0.5, t, 1.3); botella.position.set(p.x, nivel + 0.006 + 0.003 * Math.sin(t * 1.5), p.z); botella.rotation.set(0.04 * Math.sin(t * 1.2), 0.8 + 0.1 * Math.sin(t * 0.21), Math.PI / 2 + 0.05 * Math.sin(t * 0.9)); }
    palos.forEach(p => { const q = enAgua(p.u, p.x, t, p.f); p.g.position.set(q.x, nivel + p.rad * 0.25 + 0.002 * Math.sin(t * 1.6 + p.f), q.z); p.g.rotation.set(0.03 * Math.sin(t + p.f), p.r + 0.05 * Math.sin(t * 0.25 + p.f), 0); });
    if (charco) charco.material.normalMap.offset.set(-t * 0.09, 0);
    espumas.forEach(e => { const q = enAgua(e.u, e.x, t, e.f); e.m.position.set(q.x, nivel + 0.004, q.z); e.m.rotation.y = e.r + 0.04 * Math.sin(t * 0.2 + e.f); });
    // cámara bajo el agua (dentro de la rampa): niebla turbia, velo y motas
    let bajo = false, prof = 0, cz = 0;
    if (cam) {
      cam.updateMatrixWorld(); _cc.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(U.uInvG.value);
      bajo = _cc.y < nivel - 0.005 && Math.abs(_cc.x) < A && _cc.z < Z0 && _cc.z > ZD && _cc.y > pisoY(_cc.z);
      prof = nivel - _cc.y; cz = _cc.z;
    }
    const sc = escena();
    if (sc) { if (bajo && !est.bajo) { est.fog = sc.fog; sc.fog = niebla; } else if (!bajo && est.bajo) sc.fog = est.fog; }
    if (bajo) {      // la turbidez se oscurece con la profundidad y bajo el forjado
      const k = Math.exp(-0.45 * Math.max(prof, 0)) * (cz < ZC ? 1 - 0.6 * cl((ZC - cz) / 0.8) : 1);
      niebla.color.copy(colTurbio).multiplyScalar(k);
    }
    est.bajo = bajo; velo.visible = bajo; motas.visible = bajo;
  }

  // materiales de objetos ajenos (bomba, mangueras, bomberos): bajo el agua, atenuados; mojados bajo la marca
  const hechos = new WeakSet();
  function sumergir(obj, tipo = 'ext') {
    obj.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m && !hechos.has(m) && m.isMeshStandardMaterial) { parche(m, tipo, U); m.needsUpdate = true; hechos.add(m); } });
    return obj;
  }

  set(0);
  return {
    G, set, setNivel, sumergir, get nivel() { return nivel; },
    pumpLocal, hoseEntryLocal, streetDrainLocal, doorLocal, waterLineLocal, marcaLocal,
    pisoY, pendiente, zOrilla, agua, uniforms: U,
    medidas: { A, MG, TOP, Z0, ZD, HP, YB, ZC, SOF, XR, HE, ZB, YC, pendiente: S, marca },
  };
}
