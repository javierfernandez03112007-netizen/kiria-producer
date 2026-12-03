// GARAJE INUNDADO (Bomberados · turbobomba): rampa de bajada al garaje comunitario de un edificio de viviendas, cubierta
// por el primer piso, inundada de agua turbia (barro) tras una tormenta. Unidades en METROS.
// Marco local: acera a y = 0; fachada en el plano z = 0 mirando a +Z (calle); la rampa (x de −1,6 a +1,6) baja hacia −Z
// desde z = +0,65 (losa a nivel de calle de z = +1 a +0,65) con ≈ 18,5 % hasta y = −1,4 en z ≈ −7,35; puerta seccional en
// z = −7,65. Imbornal en la calzada (y = −0,15) en z = 4,0.
//   const GJ = await makeGaraje(R, { renderer });  scene.add(GJ.G);
//   cada fotograma: GJ.set(t, cam)   (ondas, restos flotando, reflejos, vista bajo el agua);   GJ.setNivel(y): baja el agua
//   GJ.interior(obj): oscurece la luz ambiente de objetos propios dentro de la rampa (bomba, mangueras, bomberos)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const fx = x => x.toFixed(6);

// ------------------------------------------------------------------ medidas
const XH = 1.6;                                   // media anchura libre de la rampa
const Z0 = 0.35, Z1 = -7.2, T = 0.3, YF = -1.4;   // esquinas del perfil (acuerdos parabólicos de 2T) y fondo
const M = -YF / (Z0 - Z1);                        // pendiente ≈ 0,185
const ZP = -7.65, ZM = -7.9;                      // puerta (plano) y muro del fondo
const YT = 3.3, YD = 3.0, HP = 2.3;               // techo de la rampa, cara inferior del dintel, altura de la puerta
const ZTOP = 1.0;                                 // borde de la losa de entrada (ahí empieza la acera)
export function rampaY(z) {
  if (z >= Z0 + T) return 0;
  if (z >= Z0 - T) { const d = Z0 + T - z; return -M * d * d / (4 * T); }
  if (z >= Z1 + T) return M * (z - Z0);
  if (z >= Z1 - T) { const e = z - (Z1 - T); return YF + M * e * e / (4 * T); }
  return YF;
}
const GL_RAMPA = `
float rampaY(float z){
  if (z >= ${fx(Z0 + T)}) return 0.0;
  if (z >= ${fx(Z0 - T)}) { float d = ${fx(Z0 + T)} - z; return ${fx(-M / (4 * T))} * d * d; }
  if (z >= ${fx(Z1 + T)}) return ${fx(M)} * (z - ${fx(Z0)});
  if (z >= ${fx(Z1 - T)}) { float e = z - ${fx(Z1 - T)}; return ${fx(YF)} + ${fx(M / (4 * T))} * e * e; }
  return ${fx(YF)};
}`;
const GL_RUIDO = `
float hs2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hs2(i), hs2(i + vec2(1.0, 0.0)), f.x), mix(hs2(i + vec2(0.0, 1.0)), hs2(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb2(vec2 p){ return vn2(p) * 0.5 + vn2(p * 2.07 + 1.3) * 0.25 + vn2(p * 4.13 + 2.1) * 0.125 + vn2(p * 8.21 + 0.7) * 0.0625; }`;

// ------------------------------------------------------------------ luz de cielo dentro de la rampa (oclusión horneada)
// La luz ambiente del HDRI no tiene sombras: dentro de la rampa cubierta saldría igual de clara que en la calle. Se calcula
// qué fracción (ponderada por coseno) de direcciones sale por la boca de la rampa y se multiplica la luz indirecta.
function visCielo(px, py, pz, nx, ny, nz, N = 96) {
  if (pz > 0.02 || (pz > -0.01 && nz > 0.3)) return 1;
  let tx, ty, tz; if (Math.abs(ny) < 0.9) { tx = nz; ty = 0; tz = -nx; } else { tx = 1; ty = 0; tz = 0; }
  const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
  const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
  let v = 0;
  for (let i = 0; i < N; i++) {
    const u1 = (i + 0.5) / N, u2 = (i * 0.6180339887) % 1, r = Math.sqrt(u1), ph = 2 * Math.PI * u2;
    const a = r * Math.cos(ph), c = r * Math.sin(ph), w = Math.sqrt(1 - u1);
    const dx = tx * a + bx * c + nx * w, dy = ty * a + by * c + ny * w, dz = tz * a + bz * c + nz * w;
    if (dz < 1e-3) continue;
    const s = -pz / dz, x = px + dx * s, y = py + dy * s;
    if (Math.abs(x) > XH || y > YD || y < rampaY(0)) continue;
    let ok = true; for (const f of [0.25, 0.5, 0.75]) if (py + dy * s * f < rampaY(pz + dz * s * f) - 0.01) { ok = false; break; }
    if (ok) v++;
  }
  return Math.min(1, 0.045 + 1.45 * v / N);   // + rebotes en paredes y suelo
}
function conVis(geo, k = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = Math.min(1, k * visCielo(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)));
  geo.setAttribute('aVis', new THREE.BufferAttribute(a, 1)); return geo;
}

// ------------------------------------------------------------------ texturas procedurales
function texOlas(N = 256) {          // normal de ondas que se repite (xy) + altura (a)
  const W = []; for (let i = 0; i < 28; i++) {
    const k = 1 + Math.floor(rnd(i * 3.1) * 9), a = rnd(i * 5.3) * 6.2832;
    const kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k);
    if (!kx && !ky) continue; W.push([kx, ky, 0.55 / Math.pow(Math.hypot(kx, ky), 1.25), rnd(i * 7.7) * 6.2832]);
  }
  const d = new Uint8Array(N * N * 4), H = new Float32Array(N * N); let hmin = 1e9, hmax = -1e9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let h = 0, gx = 0, gy = 0; const u = x / N, v = y / N;
    for (const [kx, ky, am, ph] of W) { const q = 6.2832 * (kx * u + ky * v) + ph, c = Math.cos(q); h += am * Math.sin(q); gx += am * kx * c; gy += am * ky * c; }
    const s = 0.045, l = Math.hypot(gx * s, gy * s, 1), i = (y * N + x) * 4;
    d[i] = (-gx * s / l * 0.5 + 0.5) * 255; d[i + 1] = (-gy * s / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    H[y * N + x] = h; hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
  }
  for (let i = 0; i < N * N; i++) d[i * 4 + 3] = (H[i] - hmin) / (hmax - hmin) * 255;
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function texHojas() {               // 4 hojas en un atlas 2×2 (plátano de sombra, olmo, chopo, olivo), fondo transparente
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const cols = [['#8a5a2b', '#5e3a1a'], ['#a9772f', '#6b4518'], ['#6d4a26', '#3f2a14'], ['#7d7438', '#4f4a22']];
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * 256 + 128, oy = Math.floor(k / 2) * 256 + 128; x.save(); x.translate(ox, oy); x.rotate(-Math.PI / 2);
    const g = x.createLinearGradient(-100, 0, 100, 0); g.addColorStop(0, cols[k][1]); g.addColorStop(0.5, cols[k][0]); g.addColorStop(1, cols[k][1]);
    x.fillStyle = g; x.beginPath();
    if (k === 0) {        // palmeada, 5 lóbulos
      for (let i = 0; i <= 10; i++) { const a = -Math.PI * 0.9 + i * Math.PI * 1.8 / 10, r = i % 2 ? 50 : 108; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.lineTo(-30, 0);
    } else { const L = k === 3 ? 118 : 100, Wd = k === 3 ? 26 : k === 2 ? 58 : 48; x.moveTo(-L, 0); x.quadraticCurveTo(-L * 0.2, -Wd * 1.6, L, 0); x.quadraticCurveTo(-L * 0.2, Wd * 1.6, -L, 0); }
    x.closePath(); x.fill();
    x.strokeStyle = 'rgba(40,25,10,0.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-110, 0); x.lineTo(105, 0); x.stroke();
    x.lineWidth = 1.5; for (let i = -4; i <= 4; i++) { if (!i) continue; x.beginPath(); x.moveTo(i * 18, 0); x.lineTo(i * 18 + 28, Math.sign(i) * 0 + (i % 2 ? 30 : -30)); x.stroke(); }
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(30,18,8,${0.15 + rnd(k * 50 + i) * 0.3})`; x.beginPath(); x.arc((rnd(k * 9 + i) - 0.5) * 120, (rnd(k * 13 + i) - 0.5) * 50, 3 + rnd(i + k) * 9, 0, 6.3); x.fill(); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function texVado() {                // placa genérica de vado permanente (sin escudos ni logos)
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const x = c.getContext('2d');
  x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 320, 200); x.strokeStyle = '#1f3f8f'; x.lineWidth = 10; x.strokeRect(5, 5, 310, 190);
  x.fillStyle = '#c81e1e'; x.beginPath(); x.arc(78, 100, 52, 0, 6.3); x.fill(); x.fillStyle = '#1f4fa0'; x.beginPath(); x.arc(78, 100, 40, 0, 6.3); x.fill();
  x.strokeStyle = '#c81e1e'; x.lineWidth = 11; x.beginPath(); x.moveTo(50, 72); x.lineTo(106, 128); x.stroke();
  x.fillStyle = '#16244d'; x.font = 'bold 50px sans-serif'; x.textAlign = 'center'; x.fillText('VADO', 222, 88);
  x.font = 'bold 25px sans-serif'; x.fillText('PERMANENTE', 222, 122); x.font = '22px sans-serif'; x.fillText('Nº 2417', 222, 160);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function texRadial(a0 = 1) {         // mancha redonda de borde suave (alpha)
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, `rgba(255,255,255,${a0})`); g.addColorStop(0.55, `rgba(255,255,255,${a0 * 0.7})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

// ------------------------------------------------------------------ parches de shader
// vis: luz de cielo por vértice (aVis); moja: marca de barro de la crecida y franja húmeda sobre el agua; surcos: espiga
function parche(mat, o, U) {
  const key = `gj${o.vis ? 1 : 0}${o.moja ? 1 : 0}${o.surcos ? 1 : 0}`;
  mat.onBeforeCompile = s => {
    s.uniforms.uNivel = U.uNivel; s.uniforms.uMax = U.uMax; s.uniforms.uInvG = U.uInvG;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform mat4 uInvG; varying vec3 vLoc;${o.vis ? ' attribute float aVis; varying float vVis;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 lp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  lp = instanceMatrix * lp;
#endif
  vLoc = (uInvG * modelMatrix * lp).xyz; }${o.vis ? ' vVis = aVis;' : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uNivel, uMax; uniform mat4 uInvG; varying vec3 vLoc;${o.vis ? ' varying float vVis;' : ''}
${GL_RUIDO}`);
    if (o.moja) {
      f = f.replace('#include <color_fragment>', `#include <color_fragment>
float gjNl = fb2(vec2((vLoc.x + vLoc.z) * 2.6, 3.7));
float gjLm = uMax + (gjNl - 0.5) * 0.035;
float gjBajo = 1.0 - smoothstep(gjLm - 0.003, gjLm + 0.003, vLoc.y);
float gjAni = exp(-pow((vLoc.y - gjLm + 0.009) / 0.012, 2.0));
float gjMan = fb2(vec2(vLoc.x * 1.7 + vLoc.z * 1.3, vLoc.y * 4.0 + vLoc.z * 0.9));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.60, 0.51, 0.36), gjBajo * (0.65 + 0.35 * gjMan));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.21, 0.15), gjAni * 0.55);
float gjHum = 1.0 - smoothstep(uNivel + 0.008, uNivel + 0.045 + gjNl * 0.04, vLoc.y);
diffuseColor.rgb *= 1.0 - 0.42 * gjHum;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.28, max(gjHum, gjBajo * 0.5));`);
    }
    if (o.surcos) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float u = (vLoc.z + abs(vLoc.x) * 0.55) / 0.13; float fr = fract(u), dd = min(fr, 1.0 - fr);
  float k = clamp(1.0 - fwidth(u) * 3.0, 0.0, 1.0);
  float hS = -0.005 * max(0.0, 1.0 - dd / 0.085) * k;
  vec3 sp = -vViewPosition, sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection; vec2 dh = vec2(dFdx(hS), dFdy(hS));
  normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
  float sur = (1.0 - smoothstep(0.03, 0.085, dd)) * k + 0.12 * (1.0 - k);
  diffuseColor.rgb *= 1.0 - 0.42 * sur; }`);
    if (o.vis) f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= vVis; reflectedLight.indirectSpecular *= vVis;`);
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

// ================================================================== makeGaraje
export async function makeGaraje(R, opts = {}) {
  const o = { nivel: -0.25, acera: true, calzada: true, fachada: true, barandillas: true, descarga: true, ...opts };
  const nivel0 = o.nivel;
  const U = {
    uNivel: { value: nivel0 }, uMax: { value: o.nivelMax ?? nivel0 + 0.13 }, uInvG: { value: new THREE.Matrix4() },
    uGm: { value: new THREE.Matrix4() }, uT: { value: 0 },
  };
  const G = new THREE.Group(); G.name = 'garaje';
  const FX = o.anchoFachada ?? 9.5;

  // --- materiales
  const P = (n, op, m) => { const x = R.pbr(n, op); return m ? parche(x, m, U) : x; };
  const mSuelo = P('hormigon', { color: 0xcbc5ba }, { vis: 1, moja: 1, surcos: 1 });
  const mMuro = P('fachada2', { color: 0xd8d3ca }, { vis: 1, moja: 1 });
  const mTecho = P('hormigon', { color: 0xbab5ad }, { vis: 1 });
  const mPuerta = P('chapa', { sinColor: true, color: 0xd2d3cf, metal: 0.35, rough: 0.5 }, { vis: 1, moja: 1 });
  ['normalMap', 'roughnessMap', 'aoMap'].forEach(k => { if (mPuerta[k]) { mPuerta[k].rotation = Math.PI / 2; mPuerta[k].center.set(0.5, 0.5); } });
  const mGuia = parche(new THREE.MeshStandardMaterial({ color: 0x8e9194, metalness: 0.7, roughness: 0.42 }), { vis: 1, moja: 1 }, U);
  const mPVC = parche(new THREE.MeshStandardMaterial({ color: 0x9da2a6, roughness: 0.5 }), { vis: 1, moja: 1 }, U);
  const mLuz = parche(new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.45 }), { vis: 1 }, U);
  const mRej = parche(new THREE.MeshStandardMaterial({ color: 0x3a3733, metalness: 0.6, roughness: 0.6 }), { vis: 1, moja: 1 }, U);
  const mHueco = new THREE.MeshStandardMaterial({ color: 0x070605, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const mPiedra = P('acera', { color: 0xe4dccd });
  const mZoc = P('hormigon', { color: 0x6d6862 });
  const mLad = P('ladrillo', {});
  const mRev = P('fachada', { color: 0xf0e8da });
  const mCrist = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 });
  const mAlu = new THREE.MeshStandardMaterial({ color: 0xe2dfd8, roughness: 0.4, metalness: 0.25 });
  const mAluO = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.4, metalness: 0.5 });
  const mHierro = new THREE.MeshStandardMaterial({ color: 0x222325, roughness: 0.5, metalness: 0.6 });
  const mPers = P('chapa', { sinColor: true, color: 0x9ea2a5, metal: 0.6, rough: 0.55 });
  const mPersV = P('chapa', { sinColor: true, color: 0xe6e1d6, metal: 0.0, rough: 0.6, normal: 0.6 });
  [mPers, mPersV].forEach(m => ['normalMap', 'roughnessMap', 'aoMap'].forEach(k => { if (m[k]) { m[k].rotation = Math.PI / 2; m[k].center.set(0.5, 0.5); } }));
  const mAcera = P('acera', {});
  const mBord = P('hormigon', { color: 0xcfcac2 });
  const mAmar = new THREE.MeshStandardMaterial({ color: 0xd4a920, roughness: 0.75 });
  const mAsf = P('asfalto', {});
  const mFund = new THREE.MeshStandardMaterial({ color: 0x2b2927, metalness: 0.55, roughness: 0.65 });
  const mAC = new THREE.MeshStandardMaterial({ color: 0xe6e6e2, roughness: 0.5 });

  // --- acumulador de piezas (se funden por material)
  const L = new Map();
  const add = (mat, geo) => { if (!L.has(mat)) L.set(mat, []); L.get(mat).push(geo); return geo; };
  const caja = (mat, x0, x1, y0, y1, z0, z1, m = 1, seg) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, ...(seg || [1, 1, 1])).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    R.uvMundo(g, m); return add(mat, g);
  };
  const cil = (mat, r, h, x, y, z, rx = 0, rz = 0, seg = 12) => {
    const g = new THREE.CylinderGeometry(r, r, h, seg); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return add(mat, g);
  };

  // ================================================================ RAMPA
  {   // suelo con perfil (losa a nivel de calle, acuerdo, pendiente, acuerdo, fondo)
    const g = new THREE.PlaneGeometry(2 * XH, ZTOP - ZM, 8, 110).rotateX(-Math.PI / 2).translate(0, 0, (ZTOP + ZM) / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, rampaY(p.getZ(i)));
    g.computeVertexNormals(); R.uvMundo(g, 2.0); add(mSuelo, g);
  }
  caja(mMuro, -XH - 0.3, -XH, -1.8, YT, ZM, -0.35, 2.5, [1, 14, 44]);             // muros laterales (de contención)
  caja(mMuro, XH, XH + 0.3, -1.8, YT, ZM, -0.35, 2.5, [1, 14, 44]);
  caja(mMuro, -XH, XH, YD, 3.65, -0.35, 0, 2.5, [8, 2, 1]);                       // dintel de hormigón en fachada
  caja(mTecho, -XH - 0.3, XH + 0.3, YT, 3.65, ZM, -0.35, 2.5, [8, 1, 44]);        // forjado del primer piso (techo)
  caja(mMuro, -XH, XH, YF + HP + 0.16, YT, ZM, ZP - 0.06, 2.5, [8, 6, 1]);        // muro sobre la puerta
  caja(mMuro, -XH, -1.5, YF - 0.3, YF + HP + 0.16, ZM, ZP - 0.06, 2.5, [1, 6, 1]);
  caja(mMuro, 1.5, XH, YF - 0.3, YF + HP + 0.16, ZM, ZP - 0.06, 2.5, [1, 6, 1]);
  for (const s of [-1, 1]) caja(mBord, s * XH - (s > 0 ? 0 : 0.12), s * XH + (s > 0 ? 0.12 : 0), -0.12, -0.001, 0.0, ZTOP, 0.8);   // cantos laterales de la entrada
  // puerta seccional: 4 paneles, guías y cabecero
  const nPan = 4, hPan = HP / nPan;
  for (let i = 0; i < nPan; i++) caja(mPuerta, -1.5, 1.5, YF + i * hPan + 0.004, YF + (i + 1) * hPan - 0.004, ZP - 0.045, ZP, 1.0, [1, 3, 1]);
  caja(mHueco, -1.5, 1.5, YF, YF + HP, ZP - 0.06, ZP - 0.05, 1);                  // fondo oscuro entre paneles
  for (const s of [-1, 1]) caja(mGuia, s > 0 ? 1.48 : -1.6, s > 0 ? 1.6 : -1.48, YF - 0.02, YF + HP + 0.16, ZP - 0.06, ZP + 0.05, 1, [1, 4, 1]);
  caja(mGuia, -1.6, 1.6, YF + HP, YF + HP + 0.16, ZP - 0.06, ZP + 0.06, 1);
  // canaleta transversal al pie de la rampa: hueco oscuro + rejilla de pletinas
  const zc0 = -7.36, zc1 = -7.18;
  { const g = new THREE.PlaneGeometry(2 * XH, zc1 - zc0).rotateX(-Math.PI / 2).translate(0, 0, (zc0 + zc1) / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, rampaY(p.getZ(i)) + 0.002); add(mHueco, g); }
  for (let x = -XH + 0.012; x < XH; x += 0.026) caja(mRej, x - 0.0025, x + 0.0025, rampaY(-7.27) - 0.02, rampaY(-7.27) + 0.004, zc0, zc1, 1);
  for (const z of [zc0, zc1]) caja(mRej, -XH, XH, rampaY(z) - 0.02, rampaY(z) + 0.005, z - 0.012, z + 0.012, 1);
  // techo: dos pantallas fluorescentes (apagadas), tubo de la instalación eléctrica, bajante de PVC y caja de registro
  for (const z of [-2.6, -5.6]) { caja(mLuz, -0.62, 0.62, YT - 0.075, YT, z - 0.08, z + 0.08, 1); caja(mGuia, -0.64, 0.64, YT - 0.08, YT - 0.07, z - 0.09, z + 0.09, 1); }
  cil(mPVC, 0.012, 7.2, -0.9, YT - 0.03, -3.95, Math.PI / 2, 0, 8);
  cil(mPVC, 0.055, YT + 1.5, XH - 0.08, (YT - 1.5) / 2, -6.8, 0, 0, 16);
  caja(mPVC, -XH, -XH + 0.06, 1.9, 2.15, -1.6, -1.35, 1);

  // ================================================================ FACHADA (planta baja de piedra, ladrillo con balcones)
  const YP1 = 3.65, HPL = 3.0, NPL = 4;
  if (o.fachada) {
    const ZF0 = -0.35;
    const piezaPB = (x0, x1, y0, y1) => caja(mPiedra, x0, x1, y0, y1, ZF0, 0, 1.2);
    piezaPB(-FX, -5.6, -0.3, YP1); piezaPB(-4.0, -XH, -0.3, YP1); piezaPB(-5.6, -4.0, 2.7, YP1);   // izq. y portal
    piezaPB(XH, 3.4, -0.3, YP1); piezaPB(7.4, FX, -0.3, YP1); piezaPB(3.4, 7.4, 2.9, YP1);           // dcha. y local
    for (const [a, b] of [[-FX, -5.6], [-4.0, -XH], [XH, 3.4], [7.4, FX]]) caja(mZoc, a, b, -0.3, 0.45, -0.005, 0.02, 1.5);
    caja(mZoc, 3.4, 7.4, -0.3, 0.0, ZF0, 0, 1.5);                                 // umbral del local
    // portal: carpintería oscura y vidrio, retranqueado
    caja(mAluO, -5.6, -4.0, 0, 2.7, -0.3, -0.25, 1); caja(mCrist, -5.5, -4.1, 0.08, 2.6, -0.26, -0.235, 1);
    caja(mAluO, -4.85, -4.75, 0.05, 2.62, -0.24, -0.22, 1); caja(mAluO, -5.5, -4.1, 2.05, 2.1, -0.24, -0.22, 1);
    caja(mAluO, -4.98, -4.92, 0.9, 1.3, -0.22, -0.17, 1);                         // tirador
    caja(mZoc, -5.7, -3.9, -0.3, 0.02, -0.3, 0.12, 1);                            // escalón
    // local con persiana metálica cerrada
    caja(mPers, 3.45, 7.35, 0, 2.86, -0.2, -0.17, 1); caja(mAluO, 3.4, 7.4, 2.82, 2.9, -0.22, -0.12, 1);
    for (const x of [3.42, 7.38]) caja(mAluO, x - 0.03, x + 0.03, 0, 2.86, -0.22, -0.14, 1);
    // placa de vado
    { const g = new THREE.PlaneGeometry(0.48, 0.3).translate(-2.25, 2.15, 0.012); const m = new THREE.MeshStandardMaterial({ map: texVado(), roughness: 0.5, metalness: 0.1 }); add(m, g); }
    // plantas altas
    const cols = [[-7.3, 'v'], [-3.9, 'b'], [0, 'v'], [3.9, 'b'], [7.3, 'v']], AW = 1.25;
    for (let k = 0; k < NPL; k++) {
      const y0 = YP1 + k * HPL;
      caja(mRev, -FX - 0.04, FX + 0.04, y0, y0 + 0.25, ZF0, 0.04, 2);              // canto del forjado
      let xa = -FX;
      for (const [cx, tp] of cols) {
        const a = cx - AW / 2, b = cx + AW / 2, yb = tp === 'b' ? y0 + 0.25 : y0 + 1.1, yt = y0 + 2.45;
        caja(mLad, xa, a, y0 + 0.25, y0 + HPL, ZF0, 0, 1.04); xa = b;
        if (tp === 'v') caja(mLad, a, b, y0 + 0.25, yb, ZF0, 0, 1.04);
        caja(mLad, a, b, yt, y0 + HPL, ZF0, 0, 1.04);
        // carpintería, vidrio y persiana enrollable a medio bajar
        caja(mCrist, a, b, yb, yt, -0.2, -0.17, 1);
        for (const [p0, p1] of [[a, a + 0.06], [b - 0.06, b], [cx - 0.03, cx + 0.03]]) caja(mAlu, p0, p1, yb, yt, -0.17, -0.13, 1);
        caja(mAlu, a, b, yb, yb + 0.06, -0.17, -0.13, 1);
        const fr = 0.15 + rnd(k * 7 + cx) * 0.55, yp = yt - (yt - yb) * fr;
        caja(mPersV, a + 0.02, b - 0.02, yp, yt, -0.12, -0.1, 1); caja(mPersV, a + 0.02, b - 0.02, yp - 0.04, yp, -0.125, -0.095, 1);
        if (tp === 'v') caja(mRev, a - 0.06, b + 0.06, yb - 0.05, yb, -0.2, 0.05, 1);   // vierteaguas
        if (tp === 'b') {   // balcón: losa volada y barandilla de barrotes
          const bw = 1.0, bd = 0.62, yb0 = y0 + 0.27;
          caja(mRev, cx - bw, cx + bw, y0 + 0.1, yb0, 0, bd, 1);
          caja(mHierro, cx - bw, cx + bw, yb0 + 0.96, yb0 + 1.0, bd - 0.04, bd, 1);
          caja(mHierro, cx - bw, cx + bw, yb0 + 0.08, yb0 + 0.11, bd - 0.035, bd - 0.005, 1);
          for (const s of [-1, 1]) { caja(mHierro, cx + s * bw - 0.02, cx + s * bw + 0.02, yb0 + 0.96, yb0 + 1.0, 0, bd, 1); caja(mHierro, cx + s * bw - 0.015, cx + s * bw + 0.015, yb0 + 0.08, yb0 + 0.11, 0, bd, 1); }
          for (let x = cx - bw + 0.05; x < cx + bw - 0.02; x += 0.11) caja(mHierro, x - 0.007, x + 0.007, yb0 + 0.11, yb0 + 0.96, bd - 0.027, bd - 0.013, 1);
          for (const s of [-1, 1]) for (let z = 0.08; z < bd - 0.03; z += 0.11) caja(mHierro, cx + s * bw - 0.007, cx + s * bw + 0.007, yb0 + 0.11, yb0 + 0.96, z - 0.007, z + 0.007, 1);
          if ((k + (cx > 0 ? 1 : 0)) % 2 === 0) {   // aparato de aire acondicionado en el balcón
            caja(mAC, cx + 0.25, cx + 0.95, yb0, yb0 + 0.52, 0.06, 0.32, 1);
            cil(mHueco, 0.17, 0.01, cx + 0.53, yb0 + 0.26, 0.326, Math.PI / 2, 0, 24);
          }
        }
      }
      caja(mLad, xa, FX, y0 + 0.25, y0 + HPL, ZF0, 0, 1.04);
    }
    const ytop = YP1 + NPL * HPL;
    caja(mRev, -FX - 0.04, FX + 0.04, ytop, ytop + 0.9, ZF0, 0.05, 2);           // peto y cornisa
  }

  // ================================================================ ACERA, BORDILLO, CALZADA, IMBORNAL, BARANDILLAS
  const ZB = 3.6, ZC = 3.8, YC = -0.15;
  if (o.acera) {
    const pl = (x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2); R.uvMundo(g, 2.0); add(mAcera, g); };
    pl(-FX, -XH - (o.fachada ? 0 : 0), 0, ZTOP); pl(XH, FX, 0, ZTOP); pl(-FX, FX, ZTOP, ZB);
    caja(mBord, -FX, -2.4, YC - 0.1, 0, ZB, ZC, 0.8); caja(mBord, 2.4, FX, YC - 0.1, 0, ZB, ZC, 0.8);
    caja(mAmar, -2.4, 2.4, YC - 0.1, 0, ZB, ZC, 0.8);                               // bordillo del vado pintado de amarillo
  }
  const DREN = V(2.0, YC, 4.0);
  if (o.calzada) {
    const g = new THREE.PlaneGeometry(2 * FX, 10 - ZC).rotateX(-Math.PI / 2).translate(0, YC, (ZC + 10) / 2); R.uvMundo(g, 3.5); add(mAsf, g);
    // imbornal: marco y rejilla de fundición sobre un pozo oscuro
    const ix0 = DREN.x - 0.3, ix1 = DREN.x + 0.3, iz0 = ZC + 0.02, iz1 = ZC + 0.4;
    caja(mHueco, ix0, ix1, YC - 0.3, YC + 0.001, iz0, iz1, 1);
    caja(mFund, ix0 - 0.04, ix1 + 0.04, YC - 0.02, YC + 0.006, iz0 - 0.02, iz0 + 0.02, 1); caja(mFund, ix0 - 0.04, ix1 + 0.04, YC - 0.02, YC + 0.006, iz1 - 0.02, iz1 + 0.04, 1);
    for (const x of [ix0 - 0.02, ix1 + 0.02]) caja(mFund, x - 0.02, x + 0.02, YC - 0.02, YC + 0.006, iz0, iz1, 1);
    for (let x = ix0 + 0.03; x < ix1 - 0.01; x += 0.045) caja(mFund, x - 0.011, x + 0.011, YC - 0.04, YC + 0.004, iz0, iz1, 1);
    caja(mFund, ix0, ix1, YC - 0.04, YC + 0.004, (iz0 + iz1) / 2 - 0.012, (iz0 + iz1) / 2 + 0.012, 1);
  }
  if (o.barandillas && o.acera) {   // vallas de peatones en el borde de la acera, a los lados del vado
    const zr = ZB - 0.18;
    for (const [a, b] of [[-FX + 0.6, -2.7], [2.9, FX - 0.6]]) {
      const n = Math.max(1, Math.round((b - a) / 1.6));
      for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; caja(mHierro, x - 0.03, x + 0.03, 0, 1.0, zr - 0.03, zr + 0.03, 1); }
      caja(mHierro, a, b, 0.95, 1.0, zr - 0.025, zr + 0.025, 1); caja(mHierro, a, b, 0.15, 0.18, zr - 0.015, zr + 0.015, 1);
      for (let x = a + 0.06; x < b - 0.03; x += 0.12) caja(mHierro, x - 0.008, x + 0.008, 0.18, 0.95, zr - 0.008, zr + 0.008, 1);
    }
  }

  // --- fundir por material; las piezas de dentro de la rampa llevan la luz de cielo horneada
  const mVis = new Set([mSuelo, mMuro, mTecho, mPuerta, mGuia, mPVC, mLuz, mRej]);
  for (const [mat, geos] of L) {
    const geo = mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g));
    if (mVis.has(mat)) conVis(geo);
    const me = new THREE.Mesh(geo, mat); me.castShadow = me.receiveShadow = true; G.add(me);
  }

  // ================================================================ AGUA
  const tOla = texOlas();
  const COL = new THREE.Color(o.colorAgua ?? 0x5a5034);
  const uA = {
    tOla: { value: tOla }, uMang: { value: V(0.45, nivel0, -3.6) }, uAgita: { value: 1 }, uOla: { value: 1 },
    uBoxMin: { value: V(-XH, nivel0 - 0.01, ZP) }, uBoxMax: { value: V(XH, YT, 25) }, uProbe: { value: V(0, 1.4, -3.9) },
    uSonda: { value: 0 }, uVisRef: { value: 1 }, uBajo: { value: new THREE.Color(0x8a8158).multiplyScalar(0.55) },
    uEspuma: { value: new THREE.Color(0x9c9078) },
  };
  const mA = new THREE.MeshPhysicalMaterial({ color: COL, roughness: 0.055, metalness: 0, ior: 1.333, transparent: true, side: THREE.DoubleSide, depthWrite: true });
  mA.onBeforeCompile = s => {
    Object.assign(s.uniforms, uA, { uNivel: U.uNivel, uInvG: U.uInvG, uGm: U.uGm, uT: U.uT });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform mat4 uInvG; varying vec3 vLoc; varying vec3 vWPos; attribute float aVis; varying float vVis;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vLoc = (uInvG * vec4(vWPos, 1.0)).xyz; vVis = aVis;`);
    const env = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
      `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
      if (uSonda > 0.5) {   // reflejo con corrección de caja (la rampa es una caja): paredes, techo y boca en su sitio
        vec3 ro = (uInvG * vec4(vWPos, 1.0)).xyz, rd = normalize(mat3(uInvG) * reflectVec);
        vec3 t1 = (uBoxMax - ro) / rd, t2 = (uBoxMin - ro) / rd, tf = max(t1, t2);
        float tt = min(min(tf.x, tf.y), tf.z);
        reflectVec = normalize(mat3(uGm) * (ro + rd * tt - uProbe));
      }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uNivel, uT, uAgita, uOla, uSonda, uVisRef; uniform sampler2D tOla; uniform vec3 uMang, uBoxMin, uBoxMax, uProbe, uBajo, uEspuma;
uniform mat4 uInvG, uGm; varying vec3 vLoc; varying vec3 vWPos; varying float vVis;
${GL_RAMPA}`)
      .replace('#include <envmap_physical_pars_fragment>', env)
      .replace('#include <color_fragment>', `#include <color_fragment>
float gjProf = uNivel - rampaY(vLoc.z);
if (gjProf <= 0.0) discard;
float gjFo = 0.0; vec3 gjN = vec3(0.0, 1.0, 0.0);
if (gl_FrontFacing) {
  diffuseColor.a = min(1.0 - exp(-gjProf / 0.045), 0.988);
  float gjL = texture2D(tOla, vLoc.xz * 0.085 + vec2(uT * 0.003, uT * 0.002)).a;
  diffuseColor.rgb *= 0.84 + 0.32 * gjL;
  float gjDw = min(min(${fx(XH)} - abs(vLoc.x), vLoc.z - (${fx(ZP)})), gjProf * 2.5);
  float gjNf = texture2D(tOla, vLoc.xz * 0.65 + vec2(uT * 0.008, -uT * 0.005)).a * 0.6 + texture2D(tOla, vLoc.xz * 2.2 + vec2(-uT * 0.01, uT * 0.007)).a * 0.4;
  gjFo = clamp(smoothstep(0.32, 0.0, gjDw) * smoothstep(0.5, 0.68, gjNf + (0.3 - gjDw) * 0.55), 0.0, 1.0) * 0.8 * smoothstep(0.0, 0.03, gjProf);
  diffuseColor.rgb = mix(diffuseColor.rgb, uEspuma, gjFo);
  diffuseColor.a = mix(diffuseColor.a, 1.0, gjFo);
} else diffuseColor.a = 1.0;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.75, gjFo);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 p = vLoc.xz;
  vec2 d = (texture2D(tOla, p * 0.42 + vec2(uT * 0.017, uT * 0.011)).xy * 2.0 - 1.0) * 0.6
         + (texture2D(tOla, p * 1.1 + vec2(-uT * 0.026, uT * 0.019)).xy * 2.0 - 1.0) * 0.45
         + (texture2D(tOla, p * 2.9 + vec2(uT * 0.041, -uT * 0.033)).xy * 2.0 - 1.0) * 0.28;
  vec2 q = p - uMang.xz; float r = length(q) + 1e-4;
  d += (q / r) * sin(r * 34.0 - uT * 6.5) * 0.06 * exp(-r * 3.5) * uAgita;
  d *= uOla * (1.0 - gjFo * 0.7);
  gjN = normalize(vec3(d.x, 1.0, d.y));
  normal = normalize((viewMatrix * vec4(normalize(mat3(uGm) * gjN), 0.0)).xyz) * faceDirection; }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= clamp(vVis / uVisRef, 0.3, 3.0);
if (uSonda < 0.5) reflectedLight.indirectSpecular *= vVis;`)
      .replace('#include <opaque_fragment>', `if (!gl_FrontFacing) {   // la superficie vista desde abajo: techo turbio y claro que ondula
  vec3 vd = normalize(vWPos - cameraPosition);
  float win = smoothstep(0.5, 0.85, abs(vd.y));
  outgoingLight = uBajo * mix(0.5, 1.0, win) * (0.9 + 2.2 * (gjN.x * 0.6 + gjN.z * 0.8));
}
#include <opaque_fragment>`);
  };
  mA.customProgramCacheKey = () => 'gjAgua';
  const zW1 = Z0 + T;
  const gA = new THREE.PlaneGeometry(2 * XH, zW1 - ZP, 1, 64).rotateX(-Math.PI / 2).translate(0, 0, (zW1 + ZP) / 2);
  { const p = gA.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = visCielo(0, nivel0, p.getZ(i), 0, 1, 0); gA.setAttribute('aVis', new THREE.BufferAttribute(a, 1)); }
  const agua = new THREE.Mesh(gA, mA); agua.position.y = nivel0; agua.receiveShadow = true; agua.renderOrder = 1; G.add(agua);

  // --- sonda de reflejos (cubemap tomado dentro de la rampa, una vez y cuando el nivel cambia)
  let sonda = null, rt = null, nivelSonda = null;
  const visRefSonda = () => visCielo(0, (U.uNivel.value + YT) / 2, -3.9, 0, 1, 0);
  function capturar(renderer, scene) {
    if (!sonda) { rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }); sonda = new THREE.CubeCamera(0.03, 200, rt); mA.envMap = rt.texture; uA.uSonda.value = 1; }
    const lv = U.uNivel.value, pr = V(0, (lv + YT) / 2, -3.9);
    uA.uProbe.value.copy(pr); uA.uBoxMin.value.set(-XH, lv - 0.01, ZP); uA.uVisRef.value = Math.max(0.05, visRefSonda());
    G.updateMatrixWorld(true); sonda.position.copy(G.localToWorld(pr.clone())); sonda.updateMatrixWorld(true);
    const ocultos = [agua, tinte, motas, ...flot.map(f => f.obj)].filter(x => x && x.visible); ocultos.forEach(x => { x.visible = false; });
    sonda.update(renderer, scene); ocultos.forEach(x => { x.visible = true; });
    nivelSonda = lv;
  }

  // ================================================================ RESTOS FLOTANTES (hojas, botella, bandeja, palos)
  const flot = [];      // { obj, x, z, ph, tipo, y0 }
  const hojasT = texHojas();
  const gH = new THREE.PlaneGeometry(1, 1, 4, 4).rotateX(-Math.PI / 2);
  { const p = gH.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.09 * (x * x * 1.6 + z * z * 0.4) - 0.02); } gH.computeVertexNormals(); }
  const hojas = [];
  for (let k = 0; k < 4; k++) {
    const t = hojasT.clone(); t.repeat.set(0.5, 0.5); t.offset.set((k % 2) * 0.5, 0.5 - Math.floor(k / 2) * 0.5); t.needsUpdate = true;
    const m = parche(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.45 }), { vis: 1 }, U);
    const n = 26, im = new THREE.InstancedMesh(gH, m, n);
    im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.45 });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
    const D = [], vis = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = k * 100 + i, borde = rnd(s * 1.7) < 0.55, lado = rnd(s * 2.3) < 0.5 ? -1 : 1;
      const x = borde ? lado * (XH - 0.05 - rnd(s * 3.1) * 0.3) : (rnd(s * 4.7) - 0.5) * 2.6;
      const z = rnd(s * 5.9) < 0.18 ? -0.3 - rnd(s * 6.1) * 1.0 : ZP + 0.1 + rnd(s * 7.3) * 6.0;
      D.push({ x, z, ph: rnd(s * 8.9) * 6.28, ry: rnd(s * 9.7) * 6.28, sc: 0.07 + rnd(s * 11.3) * 0.07 + (k === 0 ? 0.05 : 0) });
      vis[i] = visCielo(x, rampaY(z) + 0.1, z, 0, 1, 0);
    }
    const geo = gH.clone(); geo.setAttribute('aVis', new THREE.InstancedBufferAttribute(vis, 1)); im.geometry = geo;
    hojas.push({ im, D }); G.add(im);
  }
  const visObj = (geo, x, z) => { const a = new Float32Array(geo.attributes.position.count).fill(visCielo(x, rampaY(z) + 0.2, z, 0, 1, 0)); geo.setAttribute('aVis', new THREE.BufferAttribute(a, 1)); return geo; };
  {   // botella de agua de plástico (PET), tumbada y medio hundida
    const pr = [[0, 0], [0.026, 0.002], [0.032, 0.012], [0.033, 0.03], [0.031, 0.05], [0.033, 0.07], [0.033, 0.14], [0.028, 0.165], [0.016, 0.19], [0.013, 0.2], [0.013, 0.212]].map(([r, h]) => new THREE.Vector2(r, h - 0.106));
    const bx = 0.78, bz = -3.3, g = visObj(new THREE.LatheGeometry(pr, 24), bx, bz);
    const m = parche(new THREE.MeshPhysicalMaterial({ color: 0xdfe9ee, roughness: 0.12, transparent: true, opacity: 0.5, ior: 1.5, side: THREE.DoubleSide }), { vis: 1 }, U);
    const b = new THREE.Mesh(g, m); b.renderOrder = 2;
    const et = new THREE.Mesh(visObj(new THREE.CylinderGeometry(0.0335, 0.0335, 0.055, 24, 1, true).translate(0, 0.0, 0), bx, bz), parche(new THREE.MeshStandardMaterial({ color: 0x2f6fb0, roughness: 0.4, side: THREE.DoubleSide }), { vis: 1 }, U));
    const ta = new THREE.Mesh(visObj(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 16).translate(0, 0.114, 0), bx, bz), et.material);
    const bot = new THREE.Group(); bot.add(b, et, ta); bot.rotation.set(0, 0.6, Math.PI / 2, 'XYZ');
    bot.traverse(x => { if (x.isMesh) { x.castShadow = x.receiveShadow = true; } }); G.add(bot);
    flot.push({ obj: bot, x: bx, z: bz, ph: 1.3, hund: -0.008, alto: 0.033, ry: 0.6, tipo: 'b' });
  }
  {   // bandeja de corcho blanco
    const g = visObj(new THREE.BoxGeometry(0.2, 0.022, 0.14), -0.9, -5.2);
    const b = new THREE.Mesh(g, parche(new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.9 }), { vis: 1 }, U)); b.castShadow = b.receiveShadow = true; G.add(b);
    flot.push({ obj: b, x: -0.9, z: -5.2, ph: 2.1, hund: 0.004, alto: 0.011, ry: 0.3, tipo: 'c' });
  }
  for (let i = 0; i < 6; i++) {   // palos y ramitas
    const len = 0.25 + rnd(i * 3.3) * 0.45, r = 0.007 + rnd(i * 4.1) * 0.01, x = (rnd(i * 5.1) - 0.5) * 2.4, z = -1.5 - rnd(i * 6.7) * 5.5;
    const g = visObj(new THREE.CylinderGeometry(r * 0.8, r, len, 7).rotateZ(Math.PI / 2), x, z);
    const st = new THREE.Mesh(g, parche(new THREE.MeshStandardMaterial({ color: 0x4b3a29, roughness: 0.85 }), { vis: 1 }, U)); st.castShadow = st.receiveShadow = true; G.add(st);
    flot.push({ obj: st, x, z, ph: i * 1.7, hund: -r * 0.3, alto: r, ry: rnd(i * 7.9) * 6.28, tipo: 'p' });
  }
  // motas de limo en suspensión (solo se ven bajo el agua)
  const nMot = 420, motas = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0x6e6446 }), nMot);
  motas.frustumCulled = false; motas.visible = false; motas.castShadow = false; motas.receiveShadow = true;
  const MD = Array.from({ length: nMot }, (_, i) => ({ x: (rnd(i * 1.3) - 0.5) * 3.1, z: ZP + 0.05 + rnd(i * 2.9) * 5.5, f: rnd(i * 4.3), s: 0.0018 + rnd(i * 5.7) * 0.004 }));
  G.add(motas);

  // ================================================================ BAJO EL AGUA: tinte de pantalla + niebla
  const tinte = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(0.80, 0.84, 0.66) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform vec3 uC; varying vec2 vU; void main(){ vec2 d = vU - 0.5; d.y *= 1.4; gl_FragColor = vec4(uC * (1.0 - 0.75 * dot(d, d)), 1.0); }',
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, toneMapped: false,
  }));
  tinte.frustumCulled = false; tinte.renderOrder = 1e6; tinte.visible = false; tinte.castShadow = false; G.add(tinte);
  const fogAgua = new THREE.FogExp2(o.colorTurbio ?? 0x4b4630, o.densidad ?? 0.62);
  const colTurbio = new THREE.Color(o.colorTurbio ?? 0x4b4630);
  let escena = null, fogPrev = null, fondoPrev = null, bajo = false;

  // ================================================================ DESCARGA EN EL IMBORNAL: mancha mojada en la calzada
  if (o.descarga && o.calzada) {
    const m = new THREE.MeshStandardMaterial({ color: 0x1d1a15, roughness: 0.18, transparent: true, opacity: 0.75, alphaMap: texRadial(1), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const g = new THREE.PlaneGeometry(1.6, 1.0).rotateX(-Math.PI / 2).translate(DREN.x - 0.15, YC + 0.001, ZC + 0.3);
    const w = new THREE.Mesh(g, m); w.receiveShadow = true; G.add(w);
  }

  // ================================================================ API
  const pumpLocal = V(0.35, rampaY(-6.6), -6.6);
  const hoseEntryLocal = V(0.45, nivel0, -3.6);
  const streetDrainLocal = DREN.clone();
  const doorLocal = V(0, YF + HP / 2, ZP);
  const waterLineLocal = V(-XH, nivel0, -4.0);
  const marcaLocal = V(-XH, U.uMax.value, -4.0);
  const orillaZ = () => Math.min(Z0 + T, Z0 + U.uNivel.value / M);
  const dentroAgua = p => p.y < U.uNivel.value - 0.003 && Math.abs(p.x) < XH && p.z > ZP && p.z < orillaZ() && p.y > rampaY(p.z);
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const interiores = [];

  function setNivel(y) {
    y = Math.max(YF + 0.06, Math.min(0.0, y));
    U.uNivel.value = y; agua.position.y = y; waterLineLocal.y = y;
    hoseEntryLocal.set(0.45, y, Math.min(-3.6, orillaZ() - 0.6)); uA.uMang.value.copy(hoseEntryLocal);
  }
  // oscurece la luz ambiente (HDRI) de objetos propios metidos en la rampa: bomba, mangueras, bomberos
  function interior(obj) {
    obj.traverse(me => {
      if (!me.isMesh) return;
      const mats = Array.isArray(me.material) ? me.material : [me.material];
      const u = { value: 1 }; interiores.push({ me, u });
      mats.forEach(mt => {
        if (mt.userData.gjInt) { mt.userData.gjU.push(u); return; }
        const prev = mt.onBeforeCompile, prevKey = mt.customProgramCacheKey;
        mt.userData.gjInt = true; mt.userData.gjU = [u];
        mt.onBeforeCompile = (s, r) => {
          if (prev) prev.call(mt, s, r);
          s.uniforms.uVisObj = u;
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uVisObj;')
            .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= uVisObj; reflectedLight.indirectSpecular *= uVisObj;');
        };
        mt.customProgramCacheKey = () => (prevKey ? prevKey.call(mt) : '') + 'gjInt';
        mt.needsUpdate = true;
      });
    });
    return obj;
  }

  function set(t, cam, renderer) {
    U.uT.value = t;
    G.updateMatrixWorld(true); U.uInvG.value.copy(G.matrixWorld).invert(); U.uGm.value.copy(G.matrixWorld);
    const lv = U.uNivel.value;
    if (!escena) { let s = G; while (s.parent) s = s.parent; if (s.isScene) escena = s; }
    // restos: flotan (cabeceo suave y deriva) o se quedan varados en la rampa cuando el agua baja
    const pos = (d, extra, alto) => {
      const xx = d.x + 0.03 * Math.sin(t * 0.21 + d.ph), zz = d.z + 0.04 * Math.sin(t * 0.17 + d.ph * 1.3);
      const fl = rampaY(zz) < lv - 0.012, inc = -Math.atan((rampaY(zz + 0.02) - rampaY(zz - 0.02)) / 0.04);
      return { xx, zz, fl, inc, y: fl ? lv + extra + 0.0025 * Math.sin(t * 1.6 + d.ph) : rampaY(zz) + alto };
    };
    for (const { im, D } of hojas) {
      D.forEach((d, i) => {
        const { xx, zz, fl, inc, y } = pos(d, 0.004, 0.003);
        _e.set(fl ? 0.04 * Math.sin(t * 1.3 + d.ph) : inc, d.ry + (fl ? 0.08 * Math.sin(t * 0.25 + d.ph) : 0), fl ? 0.04 * Math.cos(t * 1.1 + d.ph) : 0, 'XYZ');
        _m.compose(_p.set(xx, y, zz), _q.setFromEuler(_e), _s.set(d.sc, d.sc, d.sc)); im.setMatrixAt(i, _m);
      });
      im.instanceMatrix.needsUpdate = true;
    }
    for (const f of flot) {
      const { xx, zz, fl, inc, y } = pos(f, f.hund, f.alto);
      f.obj.position.set(xx, y, zz);
      if (f.tipo === 'b') f.obj.rotation.set(fl ? 0.05 * Math.sin(t * 1.2 + f.ph) : inc, f.ry + 0.05 * Math.sin(t * 0.3), Math.PI / 2, 'XYZ');
      else f.obj.rotation.set(fl ? 0.04 * Math.sin(t * 1.4 + f.ph) : inc, f.ry + 0.05 * Math.sin(t * 0.27 + f.ph), 0, 'XYZ');
    }
    // reflejos: cubemap dentro de la rampa (si hay renderer)
    const rr = renderer || o.renderer;
    if (rr && escena && (nivelSonda === null || Math.abs(nivelSonda - lv) > 0.1)) {
      if (bajo) { escena.fog = fogPrev; escena.background = fondoPrev; }
      capturar(rr, escena);
      if (bajo) { escena.fog = fogAgua; escena.background = colTurbio; }
    }
    // luz ambiente de los objetos propios metidos en la rampa
    for (const { me, u } of interiores) { me.getWorldPosition(_p); G.worldToLocal(_p); u.value = _p.z < 0.3 && Math.abs(_p.x) < XH + 0.1 ? Math.max(0.06, visCielo(_p.x, Math.max(_p.y, rampaY(_p.z) + 0.05), _p.z, 0, 1, 0)) : 1; }
    // ¿cámara bajo el agua?
    if (cam && escena) {
      cam.updateMatrixWorld(); const pc = G.worldToLocal(cam.getWorldPosition(new THREE.Vector3()));
      const b = dentroAgua(pc);
      if (b !== bajo) {
        bajo = b;
        if (b) { fogPrev = escena.fog; fondoPrev = escena.background; escena.fog = fogAgua; escena.background = colTurbio; }
        else { escena.fog = fogPrev; escena.background = fondoPrev; }
      }
      tinte.visible = motas.visible = b;
      if (b) {
        MD.forEach((d, i) => {
          const yb = rampaY(d.z), y = yb + 0.03 + d.f * Math.max(0, lv - yb - 0.06) + 0.01 * Math.sin(t * 0.4 + i);
          _m.compose(_p.set(d.x + 0.01 * Math.sin(t * 0.3 + i * 1.7), y, d.z), _q.setFromEuler(_e.set(i, i * 2.1, 0)), _s.setScalar(d.s)); motas.setMatrixAt(i, _m);
        });
        motas.instanceMatrix.needsUpdate = true;
      }
    }
  }
  setNivel(nivel0);
  return {
    G, set, setNivel, interior, rampaY, orillaZ,
    get nivel() { return U.uNivel.value; }, set nivel(y) { setNivel(y); },
    get bajoAgua() { return bajo; }, get envInterior() { return rt ? rt.texture : null; },
    pumpLocal, hoseEntryLocal, streetDrainLocal, doorLocal, waterLineLocal, marcaLocal,
    medidas: { ancho: 2 * XH, zPuerta: ZP, yFondo: YF, pendiente: M, techo: YT, dintel: YD, altoPuerta: HP, zBordillo: ZB, yCalzada: YC, anchoFachada: 2 * FX },
  };
}
