// «La central del Niágara»: LAS CATARATAS (la de Herradura) y LA RUEDA GIGANTE que imaginó Tesla de niño.
// Planos: «rueda» (el PRIMER FOTOGRAMA: la rueda de madera y hierro, del tamaño de un edificio, girando bajo la cortina de agua entre la
// niebla; en «cataratas» la cámara se aparta y se ve la catarata entera con la rueda debajo, diminuta), «plano» (la rueda se para y se
// vuelve un plano de ingeniería de líneas blancas; en «américa» se despieza y en «construirla» se arma pieza a pieza), «sueno» (las
// cataratas al amanecer: la frase de Tesla en el aire; la rueda soñada, de líneas, se convierte en la turbina de 1895 de central.js) y
// «final» (la cámara se aleja desde el cubo de la rueda hasta el encuadre del primer fotograma: el vídeo hace bucle).
// Ejes: y arriba; el río de abajo en y = 0 y baja hacia +z; la cresta de la herradura (a H m) se abre hacia +z; la cámara del plano
// general mira río arriba (hacia −z). Metros. El agua: la lámina que cae es una malla en (s, τ) (s = metros a lo largo de la cresta,
// τ = segundos de caída) y el sombreador mueve sus rayas con el agua (coordenada τ − t), así que se estiran al acelerar, como de verdad.
// Coste: el relieve del agua sale de derivadas de pantalla (sin lecturas de más) y la bruma de cada bocanada de niebla se calcula en la CPU.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { torno, cl, sm, eo, eio, lerp, rnd, camara } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
const G9 = 9.81;
const H = 51.5;                  // la cresta, sobre el río de abajo
const LAMINA = 0.6;              // el agua por encima del borde de roca
const K_AIRE = 0.32;             // el aire frena la lámina que cae (1/s)
const TAU_FONDO = Math.sqrt(2 * (H + LAMINA) / G9);   // segundos de caída hasta el río de abajo (≈ 3,3)
// LA RUEDA: radio exterior, radio del fondo de los cangilones, medio ancho (entre las coronas), cangilones, radios por lado, giro (rad/s);
// el eje a 14,2 m: la rueda pasa a 0,7 m del agua
const RU = { R: 13.5, r0: 11.0, A: 3.2, NB: 60, NR: 16, w: 0.27, x: 0, y: 14.2, z: 0 };

// ------------------------------------------------------------------ utilidades
function vnoise(x, y, sem = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => rnd(a * 0.1731 + b * 0.5717 + sem * 7.13);
  return lerp(lerp(h(ix, iy), h(ix + 1, iy), sx), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), sx), sy);
}
function fbm(x, y, oct = 4, sem = 0) { let a = 0.5, s = 0, n = 0; for (let k = 0; k < oct; k++) { s += a * vnoise(x, y, sem + k * 13); n += a; x *= 2.03; y *= 2.03; a *= 0.5; } return s / n; }
// ruido de valor ANISÓTROPO que se repite (0–1): gx × gy celdas en la octava base (gx ≫ gy → rayas a lo largo de v)
function ruidoA(w, h, gx, gy, oct, sem, pers = 0.55) {
  const o = new Float32Array(w * h); let amp = 1;
  for (let k = 0; k < oct; k++) {
    const cx = gx << k, cy = gy << k, G = new Float32Array(cx * cy);
    for (let i = 0; i < G.length; i++) G[i] = rnd(i * 0.7131 + k * 53.17 + sem * 97.31);
    for (let y = 0; y < h; y++) {
      const fy = y / h * cy, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), r0 = (iy % cy) * cx, r1 = ((iy + 1) % cy) * cx;
      for (let x = 0; x < w; x++) {
        const fx = x / w * cx, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), c0 = ix % cx, c1 = (ix + 1) % cx;
        const a = G[r0 + c0] + (G[r0 + c1] - G[r0 + c0]) * sx, b = G[r1 + c0] + (G[r1 + c1] - G[r1 + c0]) * sx;
        o[y * w + x] += amp * (a + (b - a) * sy);
      }
    }
    amp *= pers;
  }
  let mn = 1e9, mx = -1e9; for (const v of o) { if (v < mn) mn = v; if (v > mx) mx = v; }
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - mn) / (mx - mn);
  return o;
}
// celdas de Worley que se repiten (nc × nc celdas), con el dominio torcido por dos ruidos: F1 y F2 (distancias al 1.º y 2.º punto)
function worley(N, nc, sem, warp, wa) {
  const P = new Float32Array(nc * nc * 2);
  for (let i = 0; i < nc * nc; i++) { P[i * 2] = rnd(i * 1.37 + sem * 11.1); P[i * 2 + 1] = rnd(i * 2.71 + sem * 5.3); }
  const F1 = new Float32Array(N * N), F2 = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, px = x / N * nc + (warp[0][i] - 0.5) * wa, py = y / N * nc + (warp[1][i] - 0.5) * wa;
    const cx = Math.floor(px), cy = Math.floor(py); let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const gx = cx + k, gy = cy + j, wx = ((gx % nc) + nc) % nc, wy = ((gy % nc) + nc) % nc, q = (wy * nc + wx) * 2;
      const dx = gx + P[q] - px, dy = gy + P[q + 1] - py, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    F1[i] = Math.sqrt(d1); F2[i] = Math.sqrt(d2);
  }
  return { F1, F2 };
}
function dataTex(w, h, f, o = {}) {   // f(i) → [r, g, b, a] (0–1); textura RGBA8 que se repite, con mipmaps
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const v = f(i); d[i * 4] = cl(v[0]) * 255; d[i * 4 + 1] = cl(v[1]) * 255; d[i * 4 + 2] = cl(v[2]) * 255; d[i * 4 + 3] = cl(v[3] ?? 1) * 255; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = o.mip !== false; t.anisotropy = o.aniso ?? 1; t.needsUpdate = true;   // anisótropo: hasta 8 lecturas trilineales en SwiftShader
  return t;
}

// ------------------------------------------------------------------ uniformes compartidos (agua, niebla del aire)
const U = {
  uT: { value: 0 },                                  // tiempo del agua (s)
  tR: { value: null },                               // ruido: R rayas finas, G rayas anchas, B grumos, A fino
  tE: { value: null },                               // encaje de espuma: R fino (roto), G grueso, B manchas, A ruido
  tCampo: { value: null }, uCampo: { value: new THREE.Vector4(-280, -200, 560, 350) },   // campo del río de abajo (dirección y distancia a la cortina)
  uRueda: { value: new THREE.Vector4(0, 0, 4.5, 10) },  // huella de la rueda en la poza (x, z, medio ancho, medio largo)
  uNieblaCol: { value: new THREE.Color(0.62, 0.64, 0.66) }, uNieblaDen: { value: 0.00025 }, uNieblaH: { value: 220 },
  uRocioC: { value: V(0, 0, -110) }, uRocioR: { value: V(210, 62, 150) }, uRocioDen: { value: 0.0016 },
  uVerde: { value: 1 },
  // LUZ BARATA (agua y terreno): cielo medio (hemisferio de arriba, ponderado por el coseno), suelo, horizonte y cenit sacados del HDRI;
  // sol (color × intensidad) y su dirección
  uLbCielo: { value: new THREE.Color(1, 1, 1) }, uLbSuelo: { value: new THREE.Color(0.3, 0.3, 0.3) }, uLbHoriz: { value: new THREE.Color(1, 1, 1) },
  uLbCenit: { value: new THREE.Color(1, 1, 1) }, uLbSol: { value: new THREE.Color(0, 0, 0) }, uLbSolDir: { value: V(0, 1, 0) },
};
const LUZ_BARATA_DECL = 'uniform vec3 uLbCielo, uLbSuelo, uLbHoriz, uLbCenit, uLbSol, uLbSolDir;';
const LUZ_BARATA = `
  vec3 geometryNormal = normal; vec3 geometryViewDir = normalize(vViewPosition);
  PhysicalMaterial material; material.roughness = roughnessFactor; material.diffuseColor = diffuseColor.rgb;
  { vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz), vW = normalize(vHzW - cameraPosition);
    float ndv = clamp(dot(-vW, nW), 0.0, 1.0);
    float fr = (0.02 + 0.98 * pow(1.0 - ndv, 5.0)) * (1.0 - 0.8 * roughnessFactor) * (1.0 - metalnessFactor) + metalnessFactor * 0.6;
    vec3 rr = reflect(vW, nW);
    vec3 cr = rr.y > 0.0 ? mix(uLbHoriz, uLbCenit, sqrt(rr.y)) : mix(uLbHoriz, uLbSuelo, sqrt(-rr.y));
    reflectedLight.indirectDiffuse = diffuseColor.rgb * (1.0 - metalnessFactor) * mix(uLbSuelo, uLbCielo, nW.y * 0.5 + 0.5) * (1.0 - fr);
    reflectedLight.indirectSpecular = mix(cr, uLbCielo, roughnessFactor * 0.8) * fr * (metalnessFactor > 0.0 ? mix(vec3(1.0), diffuseColor.rgb, metalnessFactor) : vec3(1.0));
    reflectedLight.directDiffuse = diffuseColor.rgb * (1.0 - metalnessFactor) * uLbSol * max(dot(nW, uLbSolDir), 0.0) * RECIPROCAL_PI; }`;
const NIEBLA_GLSL = `
  uniform vec3 uNieblaCol, uRocioC, uRocioR; uniform float uNieblaDen, uNieblaH, uRocioDen;
  float nieblaDe(vec3 pw) {
    vec3 d = pw - cameraPosition; float L = length(d);
    float k = 1.0 / uNieblaH, e0 = exp(-max(cameraPosition.y, -20.0) * k), dy = d.y * k;
    float od = uNieblaDen * (abs(dy) < 1e-3 ? e0 * L : e0 * (1.0 - exp(-dy)) / dy * L);
    vec3 o = (cameraPosition - uRocioC) / uRocioR, dd = d / uRocioR;          // el rocío de la catarata: un elipsoide
    float a = dot(dd, dd), b = dot(o, dd), c = dot(o, o) - 1.0, disc = b * b - a * c;
    if (disc > 0.0) { float sq = sqrt(disc), t0 = max(0.0, (-b - sq) / a), t1 = min(1.0, (-b + sq) / a); if (t1 > t0) od += uRocioDen * (t1 - t0) * L; }
    return 1.0 - exp(-od);
  }`;
function nieblaCPU(px, py, pz, c) {   // lo mismo en la CPU (para las bocanadas y los chorros: una vez por objeto)
  const dx = px - c.x, dy = py - c.y, dz = pz - c.z, L = Math.hypot(dx, dy, dz);
  const k = 1 / U.uNieblaH.value, e0 = Math.exp(-Math.max(c.y, -20) * k), ddy = dy * k;
  let od = U.uNieblaDen.value * (Math.abs(ddy) < 1e-3 ? e0 * L : e0 * (1 - Math.exp(-ddy)) / ddy * L);
  const C = U.uRocioC.value, R = U.uRocioR.value;
  const ox = (c.x - C.x) / R.x, oy = (c.y - C.y) / R.y, oz = (c.z - C.z) / R.z, ex = dx / R.x, ey = dy / R.y, ez = dz / R.z;
  const a = ex * ex + ey * ey + ez * ez, b = ox * ex + oy * ey + oz * ez, cc = ox * ox + oy * oy + oz * oz - 1, disc = b * b - a * cc;
  if (disc > 0 && a > 0) { const sq = Math.sqrt(disc), t0 = Math.max(0, (-b - sq) / a), t1 = Math.min(1, (-b + sq) / a); if (t1 > t0) od += U.uRocioDen.value * (t1 - t0) * L; }
  return 1 - Math.exp(-od);
}
// relieve con derivadas de pantalla: h en metros → normal (sin lecturas de textura de más)
const RELIEVE_GLSL = `
  vec3 relieve(vec3 sp, vec3 sn, float h, float fd) {
    vec3 sx = dFdx(sp), sy = dFdy(sp), R1 = cross(sy, sn), R2 = cross(sn, sx);
    float det = dot(sx, R1) * fd; vec2 dh = vec2(dFdx(h), dFdy(h));
    return normalize(abs(det) * sn - sign(det) * (dh.x * R1 + dh.y * R2));
  }`;
const HZ_V = `{ vec4 hzw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    hzw = instanceMatrix * hzw;
  #endif
  vHzW = (modelMatrix * hzw).xyz; }`;
// parche(material, clave, { vDecl, vBegin, fDecl, fMap, fRough, fNormal, fEmis, fFin }): añade al sombreador estándar la niebla del aire
// y lo que pida cada material (agua, roca, tierra…)
function parche(m, clave, o = {}) {
  m.onBeforeCompile = sh => {
    for (const k in U) sh.uniforms[k] = U[k];
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = v.replace('#include <common>', '#include <common>\nvarying vec3 vHzW;\n' + (o.vDecl || ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\n' + HZ_V);
    if (o.vBegin) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vBegin);
    f = f.replace('#include <common>', '#include <common>\nvarying vec3 vHzW;\n' + NIEBLA_GLSL + RELIEVE_GLSL + (o.fDecl || ''));
    if (o.fMap) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + o.fMap);
    if (o.fRough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.fRough);
    if (o.fNormal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.fNormal);
    if (o.fEmis) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.fEmis);
    if (o.barata) f = f.replace('#include <common>', '#include <common>\n' + LUZ_BARATA_DECL).replace('#include <lights_physical_fragment>', '')
      .replace('#include <lights_fragment_begin>', LUZ_BARATA).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '');
    f = f.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (o.fFin || '') + '\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uNieblaCol, nieblaDe(vHzW));');
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'cataratas2_' + clave + (o.barata ? '_b' : '');
  return m;
}

// ------------------------------------------------------------------ texturas procedurales (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  const N = 512;
  const a = ruidoA(N, N, 32, 4, 4, 1, 0.55), b = ruidoA(N, N, 12, 3, 4, 2, 0.6), c = ruidoA(N, N, 8, 8, 5, 3, 0.55), d = ruidoA(N, N, 32, 32, 3, 4, 0.5);
  TX.ruido = dataTex(N, N, i => [a[i], b[i], c[i], d[i]], { aniso: 2 });
  // ENCAJE de la espuma sobre el agua oscura: los bordes de unas celdas torcidas (Worley F2 − F1), roto a trozos; y manchas
  { const w1 = ruidoA(N, N, 5, 5, 3, 31, 0.5), w2 = ruidoA(N, N, 5, 5, 3, 37, 0.5), nn = ruidoA(N, N, 9, 9, 4, 41, 0.55);
    const A = worley(N, 13, 1, [w1, w2], 1.5), B = worley(N, 5, 2, [w2, w1], 0.9);
    TX.encaje = dataTex(N, N, i => {
      const l1 = 1 - sm(A.F2[i] - A.F1[i], 0.0, 0.07 + 0.09 * nn[i]), l2 = 1 - sm(B.F2[i] - B.F1[i], 0.0, 0.06);
      return [l1 * sm(nn[i], 0.28, 0.62), l2 * sm(nn[i], 0.2, 0.5), sm(0.55 - A.F1[i], 0.0, 0.4), nn[i]];
    }, { aniso: 4 }); }
  // bocanadas de niebla (atlas 2 × 2): A = densidad, R = luz que le llega desde arriba (lo de abajo de cada nube, más oscuro)
  { const T = 256, W = 512, D = new Float32Array(W * W * 2);
    for (let tile = 0; tile < 4; tile++) {
      const f = ruidoA(T, T, 4, 4, 5, 20 + tile, 0.62), g = ruidoA(T, T, 3, 3, 2, 40 + tile, 0.5), den = new Float32Array(T * T);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const dx = (x + 0.5) / T * 2 - 1, dy = (y + 0.5) / T * 2 - 1, r = Math.hypot(dx, dy * 1.15) / (0.6 + 0.4 * g[y * T + x]);
        den[y * T + x] = cl((sm(1 - r, 0.0, 0.7) * (0.15 + 1.05 * f[y * T + x]) * 1.3 - 0.14) * 1.25);
      }
      const ox = (tile % 2) * T, oy = Math.floor(tile / 2) * T;
      for (let x = 0; x < T; x++) { let acc = 0; for (let y = T - 1; y >= 0; y--) { acc += den[y * T + x] * 0.03; const i = (oy + y) * W + ox + x; D[i * 2] = Math.exp(-acc * 1.2); D[i * 2 + 1] = den[y * T + x]; } }
    }
    TX.nube = dataTex(W, W, i => [D[i * 2], D[i * 2], D[i * 2], D[i * 2 + 1]]);
    TX.nube.wrapS = TX.nube.wrapT = THREE.ClampToEdgeWrapping; }
  return TX;
}

// ------------------------------------------------------------------ LA CRESTA (la herradura) y el contorno del cañón
const CR = {};    // muestras de la cresta: p (x, 0, z), t, n (hacia el cañón), s (m), v0 (m/s en el borde), gr (grosor del agua, 0–1), base (pie de la cortina)
function caida(v0, tau, K = K_AIRE) {   // la lámina que cae: [desplazamiento horizontal desde el borde, altura]
  const drop = 0.5 * G9 * tau * tau;
  return [v0 * (1 - Math.exp(-K * tau)) / K + 0.05 * drop, H + LAMINA - drop];
}
// LA LENGUA: en el centro de la herradura el agua, más gruesa, sale más lejos y cae sobre los cangilones de arriba de la rueda (que está
// del todo delante de la cortina); debajo del golpe no sigue la lámina: la rueda se ha quedado esa agua
const LENGUA = {};
function prepararCresta() {
  const P = [[-205, 55], [-192, 20], [-176, -18], [-155, -55], [-128, -90], [-95, -118], [-56, -137], [-14, -146], [28, -144], [66, -132], [100, -110], [130, -80], [154, -44], [172, -5], [186, 38], [196, 80]];
  const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  const L = c.getLength(), N = Math.round(L / 1.8), pts = c.getSpacedPoints(N);
  Object.assign(CR, { N: N + 1, L, p: [], t: [], n: [], s: [], v0: [], gr: [], base: [] });
  for (let i = 0; i <= N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], t = V(b.x - a.x, 0, b.z - a.z).normalize();
    CR.p.push(pts[i]); CR.t.push(t); CR.n.push(V(-t.z, 0, t.x)); CR.s.push(i / N * L);
  }
  let iC = 0; for (let i = 0; i <= N; i++) if (CR.p[i].z < CR.p[iC].z) iC = i;
  CR.iC = iC; CR.sC = CR.s[iC];
  for (let i = 0; i <= N; i++) {
    const d = (CR.s[i] - CR.sC) / (L * 0.5), g = Math.exp(-d * d * 5) * (0.85 + 0.3 * fbm(CR.s[i] / 60, 3.3, 3, 5));
    CR.gr.push(cl(g)); CR.v0.push(4.5 + 4.2 * cl(g));
    const off = caida(CR.v0[i], TAU_FONDO)[0]; CR.base.push(CR.p[i].clone().addScaledVector(CR.n[i], off));
  }
  // la rueda: bajo el centro de la herradura (donde el agua es más gruesa y verde), con su parte de atrás 2 m por delante de la cortina
  const pc = CR.p[iC], nc = CR.n[iC], v0 = CR.v0[iC];
  const offAx = caida(v0, Math.sqrt(2 * (H + LAMINA - RU.y) / G9))[0];
  RU.x = pc.x; RU.zCortina = pc.z + nc.z * offAx; RU.z = RU.zCortina + RU.R + 0.2 + 2.2;
  // la lengua llega a la corona 24° por detrás de lo más alto
  const th = 24 * RAD, yi = RU.y + RU.R * Math.cos(th), zi = RU.z - RU.R * Math.sin(th), fall = H + LAMINA - yi, ti = Math.sqrt(2 * fall / G9);
  Object.assign(LENGUA, { K: 0.18, s: CR.s[iC], sig: 4.6, yi, zi });
  LENGUA.v0 = (zi - pc.z - 0.05 * fall) * LENGUA.K / (1 - Math.exp(-LENGUA.K * ti));
  U.uRueda.value.set(RU.x, RU.z, RU.A + 1.0, 9.0);
  U.uRocioC.value.set(RU.x, 0, -112);
}
// contorno del cañón: borde izquierdo (río abajo → la herradura), la cresta y el borde derecho (la herradura → río abajo)
const BO = {};
function prepararContorno() {
  const rimL = [], rimR = [];
  const A0 = V(-262, 0, 1500), A1 = CR.p[0], B0 = CR.p[CR.N - 1], B1 = V(268, 0, 1500);
  const nL = Math.round(A0.distanceTo(A1) / 4), nR = Math.round(B0.distanceTo(B1) / 4);
  for (let i = 0; i < nL; i++) rimL.push(A0.clone().lerp(A1, i / nL));
  for (let i = 1; i <= nR; i++) rimR.push(B0.clone().lerp(B1, i / nR));
  BO.p = [...rimL, ...CR.p, ...rimR]; BO.k0 = rimL.length; BO.k1 = rimL.length + CR.N - 1;   // la cresta: k0 … k1
  BO.N = BO.p.length; BO.n = []; BO.s = [0];
  for (let k = 0; k < BO.N; k++) {
    const a = BO.p[Math.max(0, k - 2)], b = BO.p[Math.min(BO.N - 1, k + 2)], t = V(b.x - a.x, 0, b.z - a.z).normalize();
    BO.n.push(V(-t.z, 0, t.x));
    if (k) BO.s.push(BO.s[k - 1] + BO.p[k].distanceTo(BO.p[k - 1]));
  }
}
const yAguaArriba = q => H + LAMINA + 14 * sm(q, 60, 1400);           // el río de arriba (los rápidos bajan 14 m en el último kilómetro)
const orillaL = z => -205 - 0.06 * (55 - z), orillaR = z => 196 + 0.34 * (80 - z);   // orillas del río de arriba (z < 80)
function esRio(x, z) { if (z > 95) return 0; return sm(x - orillaL(z), -22, 22) * sm(orillaR(z) - x, -22, 22) * sm(95 - z, 0, 40); }

// ------------------------------------------------------------------ MATERIALES DEL AGUA
// la LÁMINA (la cortina y el río de arriba, la misma malla en (s, τ)): verde oscura y lisa en el borde (más tiempo donde es gruesa), rayas
// blancas que se mueven con el agua y la rompen, columnas y grumos con relieve; abajo, agua pulverizada que se funde con la niebla
const AGUA_DECL_V = 'attribute vec3 aAgua; varying vec3 vAgua; varying float vCol; uniform sampler2D tR; uniform float uT;';
const AGUA_DECL_F = 'varying vec3 vAgua; varying float vCol; uniform sampler2D tR; uniform float uT, uVerde; float gEsp, gH;';
function matLamina() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.0 });
  return parche(m, 'lamina', { barata: true,
    vDecl: AGUA_DECL_V,
    vBegin: `vAgua = aAgua;
      vCol = textureLod(tR, vec2(aAgua.x / 140.0, 0.31 + (aAgua.y - uT) / 60.0), 0.0).g;     // columnas a lo largo de la cresta (lentas: por vértice)
      { float tau = aAgua.y, tt = tau - uT;
        float amp = 0.08 + 1.1 * smoothstep(0.35, 2.6, tau);           // la lámina se abomba y se agrieta al caer
        float b = textureLod(tR, vec2(aAgua.x / 34.0, tt / 2.4), 0.0).b - 0.5, b2 = textureLod(tR, vec2(aAgua.x / 13.0 + 0.3, tt / 1.1), 0.0).b - 0.5;
        if (tau > 0.0) transformed += objectNormal * (b * 1.6 + b2 * 0.7) * amp; }`,
    fDecl: AGUA_DECL_F,
    fMap: `{ float s = vAgua.x, tau = vAgua.y, gr = vAgua.z, tt = tau - uT;
        float esp, h; vec3 c;
        if (tau >= 0.0) {
          vec4 a1 = texture2D(tR, vec2(s / 31.0, tt / 3.4));
          vec4 a2 = texture2D(tR, vec2(s / 9.0 + a1.b * 0.25, tt / 1.25));
          vec4 a3 = texture2D(tR, vec2(s / 2.7 + a2.b * 0.18, tt / 0.48));
          float col = vCol;
          float st = a1.r * 0.45 + a2.r * 0.35 + a3.r * 0.2;                   // rayas que bajan con el agua
          float gru = a2.b * 0.55 + a3.b * 0.45;                               // grumos que bajan
          float tg = mix(0.10, 1.05, gr) + (col - 0.5) * 0.7 * gr;            // cuándo se rompe la lámina lisa (tarde donde es gruesa)
          float aer = (tau - tg) * mix(2.8, 1.35, gr) + (st - 0.5) * 1.6 + (gru - 0.5) * 0.7;
          esp = smoothstep(-0.2, 0.6, aer);
          esp = max(esp, smoothstep(1.4, 2.4, tau));
          float banda = a1.g * 0.5 + a1.r * 0.3 + a2.g * 0.2;                   // bandas blandas a lo largo de la caída
          float bri = 0.66 + 0.34 * smoothstep(0.2, 0.8, banda) + 0.30 * (col - 0.5) + 0.16 * (gru - 0.5);
          vec3 verde = vec3(0.012, 0.064, 0.050) * uVerde, lechoso = vec3(0.17, 0.27, 0.24), blanco = vec3(0.80, 0.82, 0.82) * bri;
          c = mix(verde * (0.8 + 0.45 * st), lechoso, smoothstep(0.0, 0.45, esp));
          c = mix(c, blanco, smoothstep(0.3, 0.95, esp));
          c = mix(c, vec3(0.70, 0.72, 0.74), smoothstep(2.0, 3.1, tau) * 0.7);    // abajo: agua pulverizada
          h = (st - 0.5) * mix(0.04, 0.10, esp) + (banda - 0.5) * 0.35 * esp + (gru - 0.5) * mix(0.0, 0.45, esp);
        } else {                                                              // EL RÍO DE ARRIBA
          float v0 = mix(4.5, 8.7, gr), q = -tau * v0; vec2 p = vHzW.xz;
          vec4 b1 = texture2D(tR, vec2(s / 31.0, (q + uT * v0 * 1.2) / 90.0));     // junto al borde: liso y rápido, rayas a lo largo
          vec4 r1 = texture2D(tR, vec2(p.x / 83.0 + p.y / 1900.0, (p.y - uT * 3.5) / 230.0));     // lejos: rápidos (en coordenadas del mundo)
          vec4 r2 = texture2D(tR, vec2(p.x / 23.0 + r1.b * 0.6, (p.y - uT * 4.0) / 61.0 + r1.a * 0.4));
          float lej = smoothstep(50.0, 110.0, q);
          float st = mix(b1.r, r1.r * 0.6 + r2.r * 0.4, lej), olas = r1.b * 0.55 + r2.b * 0.45;
          float aerR = smoothstep(80.0, 320.0, q) * 0.5 + (olas - 0.5) * 1.9 * smoothstep(40.0, 220.0, q) + (st - 0.5) * 0.7 - 0.28;
          esp = smoothstep(0.05, 0.8, aerR);
          c = mix(vec3(0.014, 0.062, 0.05) * uVerde, vec3(0.74, 0.77, 0.77), esp);
          c *= mix(0.85 + 0.3 * st, 0.8 + 0.3 * olas, esp);
          h = (st - 0.5) * 0.06 + (olas - 0.5) * esp * 0.4;
        }
        diffuseColor.rgb = c; gEsp = esp; gH = h; }`,
    fRough: 'roughnessFactor = mix(0.06, 0.92, gEsp);',
    fNormal: 'normal = relieve(-vViewPosition, normal, gH, faceDirection);',
  });
}
// EL RÍO DE ABAJO: la poza hierve de espuma junto a la cortina y alrededor de la rueda; luego manchas y encaje de espuma sobre agua verde
// casi negra, que corren con el agua (dos fases) y se van río abajo en regueros
const RIO_DECL = `uniform sampler2D tR, tE, tCampo; uniform float uT; uniform vec4 uCampo, uRueda; varying vec4 vRio; varying float vReg;
  vec4 campoEn(vec2 p) { vec2 u = (p - uCampo.xy) / uCampo.zw; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return vec4(0.5, 1.0, 1.0, 0.0); return texture2D(tCampo, u); }`;
function matRio() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, envMapIntensity: 1.0 });
  return parche(m, 'rio', { barata: true,
    vDecl: RIO_DECL,
    vBegin: `{ vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz; vec4 F = textureLod(tCampo, clamp((wp.xz - uCampo.xy) / uCampo.zw, 0.0, 1.0), 0.0);
        float q = F.b * 200.0 - 20.0; vec2 fl = normalize(mix(F.rg * 2.0 - 1.0, vec2(0.0, 1.0), smoothstep(15.0, 90.0, q)) + 1e-4);
        float amp = 1.2 * (1.0 - smoothstep(4.0, 55.0, q));
        float T = 4.0, f0 = fract(uT / T), f1 = fract(uT / T + 0.5), w0 = 1.0 - abs(2.0 * f0 - 1.0);
        float h0 = textureLod(tR, (wp.xz - fl * 5.0 * f0 * T) / 46.0, 0.0).b, h1 = textureLod(tR, (wp.xz - fl * 5.0 * f1 * T) / 46.0 + vec2(0.37, 0.61), 0.0).b;
        transformed.y += (mix(h1, h0, w0) - 0.45) * amp * 2.0;
        // para el fragmento (lento: por vértice): q, dirección del agua, manchas (dos fases) y regueros
        float vel = mix(5.5, 1.6, smoothstep(0.0, 160.0, q)), TT = 6.0, g0 = fract(uT / TT), g1 = fract(uT / TT + 0.5), wv = 1.0 - abs(2.0 * g0 - 1.0);
        mat2 Rm = mat2(0.83, -0.56, 0.56, 0.83); vec2 pr = Rm * wp.xz, flr = Rm * fl;
        float blob = mix(textureLod(tR, (pr - flr * vel * g1 * TT) / 53.0 + vec2(0.21, 0.73), 0.0).b, textureLod(tR, (pr - flr * vel * g0 * TT) / 53.0, 0.0).b, wv);
        vRio = vec4(q, fl, blob); vReg = textureLod(tR, vec2(wp.x / 70.0, (wp.z - uT * 1.8) / 380.0), 0.0).g; }`,
    fDecl: RIO_DECL + 'float gEspR, gHR;',
    fMap: `{ vec2 p = vHzW.xz; float q = vRio.x; vec2 fl = normalize(vRio.yz + 1e-4);
        float vel = mix(5.5, 1.6, smoothstep(0.0, 160.0, q));
        float TT = 6.0, f0 = fract(uT / TT), f1 = fract(uT / TT + 0.5), w0 = 1.0 - abs(2.0 * f0 - 1.0);
        mat2 Rm = mat2(0.83, -0.56, 0.56, 0.83);                              // girado: que no se vea la cuadrícula
        vec2 pr = Rm * p, flr = Rm * fl, o0 = pr - flr * vel * f0 * TT, o1 = pr - flr * vel * f1 * TT;
        vec4 E = mix(texture2D(tE, o1 / 29.0 + vec2(0.37, 0.61)), texture2D(tE, o0 / 29.0), w0);
        float blob = vRio.w;
        float lej = smoothstep(60.0, 220.0, q);
        float reg = vReg;     // regueros largos río abajo
        float cub = mix(1.0, 0.34, smoothstep(5.0, 30.0, q));
        cub = mix(cub, 0.12, smoothstep(50.0, 200.0, q));
        vec2 dr = abs(p - uRueda.xy) - uRueda.zw; float dR = length(max(dr, 0.0)) + min(max(dr.x, dr.y), 0.0);
        cub = max(cub, 1.0 - smoothstep(0.0, 4.0, dR));                        // alrededor de la rueda: agua batida
        float base = blob * 0.75 + E.b * 0.25 + (reg - 0.5) * 0.5 * lej + (E.g - 0.4) * 0.22 + (E.r - 0.3) * 0.12;
        float e = smoothstep(1.0 - cub - 0.06, 1.0 - cub + 0.1, base);
        float encL = texture2D(tE, vec2(p.x / 27.0, (p.y - uT * vel) / 96.0)).r;   // lejos: encaje estirado a lo largo de la corriente
        float enc = mix(max(E.r, E.g * 0.7), encL, lej * 0.85) * smoothstep(0.05, 0.4, cub + 0.1 * lej) * (0.55 + 0.45 * blob);
        e = max(e, enc * 0.9);
        e = max(e, (1.0 - smoothstep(2.0, 13.0, q)) * (0.55 + 0.45 * smoothstep(0.25, 0.7, blob + E.r * 0.3)));   // al pie: agua batida
        vec3 agua = vec3(0.008, 0.030, 0.026), blanco = vec3(0.74, 0.77, 0.77);
        diffuseColor.rgb = mix(agua, blanco * (0.78 + 0.28 * blob), e);
        gEspR = e; gHR = e * 0.15 + blob * 0.45 + E.a * 0.55 * (1.0 - 0.5 * lej) + (1.0 - smoothstep(2.0, 20.0, q)) * blob * 0.8; }`,
    fRough: 'roughnessFactor = mix(0.16, 0.92, gEspR);',
    fNormal: 'normal = relieve(-vViewPosition, normal, gHR, 1.0);',
  });
}

// ------------------------------------------------------------------ GEOMETRÍA DE LAS CATARATAS
// la lámina: (s, τ); τ < 0 = el río de arriba (q = −τ·v0 metros río arriba del borde), τ ≥ 0 = la caída
function geoLamina(conRueda = true) {   // sin rueda (el Niágara de verdad, «sueno»): sin lengua ni agua que se queda la rueda
  const QS = [7500, 6000, 4800, 3800, 3000, 2400, 1900, 1500, 1200, 950, 750, 580, 450, 350, 270, 210, 160, 120, 90, 65, 45, 30, 18, 10, 5, 2];
  const NT = 60;
  const P = [], A = [], I = [];
  const filas = QS.length + NT + 1;
  for (let i = 0; i < CR.N; i++) {
    const p = CR.p[i], n = CR.n[i], wl = conRueda ? Math.exp(-(((CR.s[i] - LENGUA.s) / LENGUA.sig) ** 2)) : 0;
    const v0 = lerp(CR.v0[i], LENGUA.v0, wl), K = lerp(K_AIRE, LENGUA.K, wl), gr = Math.max(CR.gr[i], wl);
    for (const q of QS) { const tau = -q / CR.v0[i]; P.push(p.x - n.x * q, yAguaArriba(q), p.z - n.z * q); A.push(CR.s[i], tau, gr); }
    let tope = null;
    for (let j = 0; j <= NT; j++) {
      const tau = (TAU_FONDO + 0.5) * Math.pow(j / NT, 1.55), [off, y] = caida(v0, tau, K);
      const x = p.x + n.x * off, z = p.z + n.z * off;
      if (conRueda && !tope && Math.abs(x - RU.x) < RU.A + 0.3 && (y - RU.y) ** 2 + (z - RU.z) ** 2 < (RU.R - 0.3) ** 2) tope = [x, y, z];
      if (tope) P.push(...tope); else P.push(x, y, z);
      A.push(CR.s[i], tau, gr);
    }
  }
  // primero la caída y después el río de arriba (desde abajo, el río queda detrás de la cortina: así no se pinta dos veces)
  const J0 = QS.length - 1;
  for (const [ja, jb] of [[J0, filas - 1], [0, J0]]) for (let i = 0; i < CR.N - 1; i++) for (let j = ja; j < jb; j++) { const a = i * filas + j, b = (i + 1) * filas + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAgua', new THREE.Float32BufferAttribute(A, 3));
  g.setIndex(I); g.computeVertexNormals();
  // las normales deben mirar hacia fuera (arriba en el río, hacia el cañón en la caída)
  { const nn = g.attributes.normal; let sy = 0; for (let i = 0; i < CR.N; i++) sy += nn.getY(i * filas + 3);
    if (sy < 0) { const ia = g.index.array; for (let k = 0; k < ia.length; k += 3) { const t = ia[k + 1]; ia[k + 1] = ia[k + 2]; ia[k + 2] = t; } g.computeVertexNormals(); } }   // (sin cambiar el orden)
  return g;
}
// campo del río de abajo (textura): RG = dirección del agua que sale de la cortina, B = distancia a la cortina (q, −20 … 180 m)
const CAMPO = {};
function campoRio() {
  const [x0, z0, w, h] = U.uCampo.value.toArray(), NX = 448, NZ = 280, out = new Float32Array(NX * NZ * 3);
  for (let jz = 0; jz < NZ; jz++) for (let ix = 0; ix < NX; ix++) {
    const x = x0 + (ix + 0.5) / NX * w, z = z0 + (jz + 0.5) / NZ * h;
    let best = 1e18, bi = 0;
    for (let i = 0; i < CR.N; i += 6) { const b = CR.base[i], d = (b.x - x) ** 2 + (b.z - z) ** 2; if (d < best) { best = d; bi = i; } }
    for (let i = Math.max(0, bi - 8); i < Math.min(CR.N, bi + 9); i++) { const b = CR.base[i], d = (b.x - x) ** 2 + (b.z - z) ** 2; if (d < best) { best = d; bi = i; } }
    const b = CR.base[bi], n = CR.n[bi], q = (x - b.x) * n.x + (z - b.z) * n.z, dd = Math.sqrt(best);
    const k = (jz * NX + ix) * 3; out[k] = n.x; out[k + 1] = n.z; out[k + 2] = q >= 0 ? dd : -Math.min(dd, Math.abs(q));
  }
  Object.assign(CAMPO, { out, NX, NZ, x0, z0, w, h });
  return dataTex(NX, NZ, i => [out[i * 3] * 0.5 + 0.5, out[i * 3 + 1] * 0.5 + 0.5, (out[i * 3 + 2] + 20) / 200, 1], { clamp: true, mip: false });
}
function qEn(x, z) {   // distancia a la cortina (m) en la poza, en la CPU
  const C = CAMPO, ix = Math.floor((x - C.x0) / C.w * C.NX), jz = Math.floor((z - C.z0) / C.h * C.NZ);
  if (ix < 0 || jz < 0 || ix >= C.NX || jz >= C.NZ) return 180;
  return Math.min(180, C.out[(jz * C.NX + ix) * 3 + 2]);
}
const OFF_FONDO = caida(7, TAU_FONDO)[0];
function qCortina(y) { const drop = Math.max(0, H + LAMINA - y), tau = Math.sqrt(2 * drop / G9); return 7 * (1 - Math.exp(-K_AIRE * tau)) / K_AIRE + 0.05 * drop - OFF_FONDO; }
// paredes del cañón (y la roca bajo la cresta, socavada, detrás de la cortina): perfil por cada punto del contorno
const BORDE = [[0, 0], [0.4, -1.5], [0.9, -9], [1.6, -20], [2.6, -30], [6, 18], [14, 9], [24, 2], [34, -3]];     // y < 0 (j < 5): relativo a la cima
function geoParedes() {
  const cresta = [[0, H - 0.9], [-1.0, H - 3], [-2.5, H - 9], [-4.5, H - 20], [-6.5, 24], [-8, 14], [-8.5, 6], [-8, 1], [-7, -3]];
  const M = BORDE.length, P = [], UV = [], I = [];
  for (let k = 0; k < BO.N; k++) {
    const p = BO.p[k], n = BO.n[k], top = alturaBorde(k);
    const wC = sm(k, BO.k0 - 6, BO.k0 + 6) * (1 - sm(k, BO.k1 - 6, BO.k1 + 6));   // 1 bajo la cresta
    for (let j = 0; j < M; j++) {
      const ob = BORDE[j][0], yb = BORDE[j][1] < 0 && j < 5 ? top + BORDE[j][1] : BORDE[j][1];
      const o = lerp(ob, cresta[j][0], wC), y = j === 0 ? lerp(top, cresta[0][1], wC) : lerp(yb, cresta[j][1], wC);
      const ds = j === 0 ? 0 : (fbm(BO.s[k] / 26, y / 17, 4, 7) - 0.5) * 5.5 + (fbm(BO.s[k] / 5, y / 4, 3, 9) - 0.5) * 1.6;
      P.push(p.x + n.x * (o + ds), y, p.z + n.z * (o + ds)); UV.push(BO.s[k] / 7, y / 7);
    }
  }
  for (let k = 0; k < BO.N - 1; k++) for (let j = 0; j < M - 1; j++) { const a = k * M + j, b = (k + 1) * M + j; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}
function alturaBorde(k) { const p = BO.p[k]; return 57.5 + (fbm(p.x / 300, p.z / 300, 3, 11) - 0.5) * 4; }
// la meseta (y el lecho del río de arriba): rejilla en (k, q): cada punto del contorno, q metros hacia fuera del cañón
const QM = [0, 1.5, 4, 8, 14, 22, 32, 45, 62, 80, 100, 125, 155, 190, 230, 280, 340, 410, 490, 580, 680, 800, 950, 1150, 1400, 1700, 2100, 2600, 3300, 4200, 5500, 7500, 11000, 17000, 30000];
function alturaMeseta(k, j) {
  const p = BO.p[k], n = BO.n[k], top = alturaBorde(k), q = QM[j], x = p.x - n.x * q, z = p.z - n.z * q;
  const fan = sm(k, BO.k0 - 20, BO.k0 + 2) * (1 - sm(k, BO.k1 - 2, BO.k1 + 20));
  const r = esRio(x, z) * (k >= BO.k0 && k <= BO.k1 ? 1 : sm(q, 2, 30));
  const yA = yAguaArriba(fan > 0 ? q : 0);
  let y = top + (fbm(x / 520, z / 520, 4, 3) - 0.5) * 10 * sm(q, 20, 400) + fan * Math.max(0, yA + 4.5 - top);
  y = lerp(y, yA - 2.5, r);
  if (j === 0 && r < 0.5) y = top;
  return { x, y, z, r, q };
}
function geoMeseta() {
  const M = QM.length, P = [], C = [], I = [];
  for (let k = 0; k < BO.N; k++) {
    for (let j = 0; j < M; j++) {
      const { x, y, z, r, q } = alturaMeseta(k, j);
      P.push(x, y, z);
      // color: bosque oscuro, praderas y claros; roca junto al borde
      const f = fbm(x / 90, z / 90, 4, 21), g = fbm(x / 700, z / 700, 3, 23);
      const bosque = sm(f + (g - 0.5) * 0.6, 0.42, 0.6);
      let c = [lerp(0.06, 0.030, bosque), lerp(0.072, 0.045, bosque), lerp(0.034, 0.022, bosque)];
      if (q < 6 && r < 0.5) c = [0.12, 0.115, 0.10];
      C.push(...c);
    }
  }
  for (let k = 0; k < BO.N - 1; k++) for (let j = 0; j < M - 1; j++) { const a = k * M + j, b = (k + 1) * M + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals();
  { const nn = g.attributes.normal; let sy = 0; for (let i = 0; i < nn.count; i += 50) sy += nn.getY(i); if (sy < 0) { g.index.array.reverse(); g.computeVertexNormals(); } }
  return g;
}
// ÁRBOLES: copas (icosaedros deformados) en los bordes del cañón, en el talud de abajo y en manchas de bosque de la meseta
function crearArboles(S, padre) {
  const pos = [];
  const talud = o => o < 6 ? 18 : o < 14 ? lerp(18, 9, (o - 6) / 8) : o < 24 ? lerp(9, 2, (o - 14) / 10) : lerp(2, -3, (o - 24) / 10);
  for (let k = 0; k < BO.N; k += 2) {
    if (k > BO.k0 - 4 && k < BO.k1 + 4) continue;
    const p = BO.p[k], n = BO.n[k], top = alturaBorde(k);
    for (let r = 0; r < 3; r++) {                     // arriba: hacia fuera del borde
      const i = k * 7 + r, q = 4 + Math.pow(rnd(i * 1.3), 1.6) * 140;
      if (rnd(i * 2.1) > 0.55 + 0.35 * fbm(p.x / 80, p.z / 80, 2, 61)) continue;
      const x = p.x - n.x * q + (rnd(i * 3.7) - 0.5) * 6, z = p.z - n.z * q + (rnd(i * 4.3) - 0.5) * 6;
      if (esRio(x, z) > 0.05) continue;
      pos.push([x, top + (fbm(x / 520, z / 520, 4, 3) - 0.5) * 10 * sm(q, 20, 400), z, 3.2 + 3.5 * rnd(i * 5.9), i]);
    }
    if (rnd(k * 6.1) < 0.6) {                          // abajo: en el talud
      const o = 8 + rnd(k * 7.7) * 16, i = k * 7 + 5;
      pos.push([p.x + n.x * o, talud(o), p.z + n.z * o, 2.4 + 2.5 * rnd(i * 5.9), i]);
    }
  }
  const N = pos.length;
  let g = new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.8 + 0.4 * vnoise(x * 2 + 5, z * 2 + y, 3); p.setXYZ(i, x * f, (y + 0.35) * f * 1.25, z * f); } }
  g.computeVertexNormals();
  const m = parche(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 }), 'arbol', { barata: true });
  const IM = new THREE.InstancedMesh(g, m, N); const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  pos.forEach(([x, y, z, r, i], j) => {
    q.setFromAxisAngle(V(0, 1, 0), rnd(i * 8.3) * 6.28);
    M4.compose(V(x, y, z), q, V(r * (0.85 + 0.3 * rnd(i * 9.1)), r * (1.0 + 0.6 * rnd(i * 9.7)), r * (0.85 + 0.3 * rnd(i * 10.3)))); IM.setMatrixAt(j, M4);
    const t = rnd(i * 11.9); c.setRGB(lerp(0.030, 0.06, t), lerp(0.045, 0.062, t), lerp(0.022, 0.03, t)); IM.setColorAt(j, c);
  });
  IM.frustumCulled = false; padre.add(IM);
  return IM;
}

// ------------------------------------------------------------------ NIEBLA: bocanadas mates (alfa normal, ordenadas de lejos a cerca)
const NUBES = [];
let NUBE = null;
const NUBE_V = `attribute vec4 aNube, aCor; attribute float aAsp; varying vec2 vUv; varying float vA, vTono, vHz; varying vec3 vPw; varying float vDc; varying vec4 vCor;
  void main() {
    float tile = mod(aNube.y, 4.0); vec2 off = vec2(mod(tile, 2.0), floor(tile / 2.0)) * 0.5;
    vUv = off + (uv * 0.98 + 0.01) * 0.5;
    vec4 wp = modelMatrix * instanceMatrix * vec4(position.x * aAsp, position.y, position.z, 1.0); vPw = wp.xyz; vA = aNube.x; vTono = aNube.z; vHz = aNube.w; vCor = aCor;
    vec4 mv = viewMatrix * wp; vDc = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const NUBE_F = `uniform sampler2D tNube; uniform vec3 uLuz, uSombra, uNieblaCol; uniform float uCerca;
  varying vec2 vUv; varying float vA, vTono, vHz; varying vec3 vPw; varying float vDc; varying vec4 vCor;
  float qCortina(float y) { float drop = max(0.0, ${(H + LAMINA).toFixed(2)} - y), tau = sqrt(2.0 * drop / 9.81);
    return 7.0 * (1.0 - exp(-0.32 * tau)) / 0.32 + 0.05 * drop - ${OFF_FONDO.toFixed(3)}; }
  void main() {
    vec4 t = texture2D(tNube, vUv);
    float a = t.a * vA;
    a *= smoothstep(-0.5, 1.5, vPw.y);                        // se funde con el agua, sin raya
    a *= smoothstep(uCerca * 0.25, uCerca, vDc);              // junto a la cámara se desvanece
    a *= smoothstep(-1.0, 7.0, dot(vPw.xz - vCor.xy, vCor.zw) - qCortina(vPw.y));   // delante de la cortina (su pie y su normal, por bocanada)
    if (a < 0.004) discard;
    vec3 c = mix(uSombra, uLuz, clamp(t.r * 0.85 + 0.3 * vTono - 0.1, 0.0, 1.0));
    gl_FragColor = vec4(mix(c, uNieblaCol, vHz), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const NNUBE = 310;
const NIEBLA_U = { uLuz: { value: new THREE.Color(0.86, 0.88, 0.91) }, uSombra: { value: new THREE.Color(0.48, 0.51, 0.55) }, uCerca: { value: 6 } };
function crearNiebla(G) {
  const m = new THREE.ShaderMaterial({
    uniforms: { tNube: { value: TX.nube }, uNieblaCol: U.uNieblaCol, ...NIEBLA_U },
    vertexShader: NUBE_V, fragmentShader: NUBE_F, transparent: true, depthWrite: false, depthTest: true,
  });
  const g = new THREE.PlaneGeometry(1, 1);
  g.setAttribute('aNube', new THREE.InstancedBufferAttribute(new Float32Array(NNUBE * 4), 4));
  g.setAttribute('aAsp', new THREE.InstancedBufferAttribute(new Float32Array(NNUBE).fill(1), 1));
  g.setAttribute('aCor', new THREE.InstancedBufferAttribute(new Float32Array(NNUBE * 4), 4));
  NUBE = new THREE.InstancedMesh(g, m, NNUBE); NUBE.instanceMatrix.setUsage(THREE.DynamicDrawUsage); NUBE.frustumCulled = false; NUBE.renderOrder = 10;
  G.add(NUBE);
  // tipo 0 = la gran nube que sube del centro de la herradura; 1 = la niebla baja a lo largo de toda la cortina; 2 = el agua pulverizada
  // alrededor de la rueda; 3 = velos (capas finas y anchas) que cruzan delante
  let i = 0;
  const add = (tipo, n) => { for (let k = 0; k < n; k++, i++) NUBES.push({ tipo, i, a: rnd(i * 3.17 + 1), b: rnd(i * 5.91 + 2), c: rnd(i * 7.43 + 3), d: rnd(i * 2.71 + 4), e: rnd(i * 9.13 + 5) }); };
  add(0, 95); add(1, 90); add(2, 60); add(3, 20); add(4, 45);
}
// LA NIEBLA A MEDIA RESOLUCIÓN: cientos de capas transparentes a resolución completa con MSAA eran lo más caro en SwiftShader (≈ 9 s de CPU
// por fotograma). Las bocanadas se pintan en un render target pequeño sin MSAA, contra la profundidad de lo opaco (pasada solo de
// profundidad), y se componen encima de una vez (alfa premultiplicado; el tono y el sRGB, al componer)
const NIEBLA_RES = 0.5;
let NRT = null, COMP = null, DEPTH_MAT = null, PINTANDO = false, NIEBLA_BAJA = true;
const _vN = new THREE.Vector2(), _cc = new THREE.Color();
function crearComposicion(padre) {
  NRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: false });
  DEPTH_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const m = new THREE.ShaderMaterial({
    uniforms: { tNiebla: { value: NRT.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tNiebla; varying vec2 vUv;
      void main() {
        vec4 n = texture2D(tNiebla, vUv); if (n.a < 0.002) discard;
        gl_FragColor = vec4(n.rgb / n.a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * n.a, n.a);
      }`,
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  COMP = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); COMP.frustumCulled = false; COMP.renderOrder = 10; padre.add(COMP);
  COMP.onBeforeRender = (r, sc, cam) => {
    if (PINTANDO) return;
    PINTANDO = true;
    const rt0 = r.getRenderTarget(), ac0 = r.autoClear, su0 = r.shadowMap.autoUpdate, ca0 = r.getClearAlpha(); r.getClearColor(_cc);
    r.getDrawingBufferSize(_vN);
    const w = Math.max(2, Math.round(_vN.x * NIEBLA_RES)), h = Math.max(2, Math.round(_vN.y * NIEBLA_RES));
    if (NRT.width !== w || NRT.height !== h) NRT.setSize(w, h);
    r.setRenderTarget(NRT); r.autoClear = false; r.shadowMap.autoUpdate = false;
    r.setClearColor(0x000000, 0); r.clear(true, true, false);
    // 1) profundidad de lo opaco de las cataratas (todo lo demás, apagado un momento)
    const vs = sc.children.map(c => c.visible), vg = G.children.map(c => c.visible), vw = [CHO.visible, COMP.visible, NUBE.visible];
    sc.children.forEach(c => { c.visible = c === G; }); G.children.forEach(c => { c.visible = c === W && vg[G.children.indexOf(c)]; });
    CHO.visible = COMP.visible = NUBE.visible = false;
    const bg = sc.background, ov = sc.overrideMaterial; sc.background = null; sc.overrideMaterial = DEPTH_MAT;
    r.render(sc, cam);
    sc.overrideMaterial = ov; sc.background = bg;
    sc.children.forEach((c, i) => { c.visible = vs[i]; }); G.children.forEach((c, i) => { c.visible = vg[i]; });
    // la turbina («sueno»), con su corte: su profundidad (y su color, que se borra)
    if (TURB && TURB.visible) { r.render(TURB, cam); r.clear(true, false, false); }
    // 2) las bocanadas, solas
    NUBE.visible = true; r.render(NUBE, cam);
    [CHO.visible, COMP.visible, NUBE.visible] = vw;
    r.setRenderTarget(rt0); r.autoClear = ac0; r.shadowMap.autoUpdate = su0; r.setClearColor(_cc, ca0);
    PINTANDO = false;
  };
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _p3 = new THREE.Vector3();
const ORDEN = [];
function ponerNiebla(S, T, k = {}) {
  const cam = S.cam, cp = cam.position, dens = k.dens ?? 1;
  ORDEN.length = 0;
  for (const P of NUBES) {
    let x, y, z, tam, op, tono = 0.5, asp = 1, ic = CR.iC;
    if (P.tipo === 0) {           // la gran nube: sale del pie de la cortina en el centro, sube, se abre y se va río abajo
      const L = 34, age = ((T + P.a * L) % L + L) % L, gen = Math.floor((T + P.a * L) / L), r2 = rnd(P.i * 1.3 + gen * 7.1);
      const i = cl(Math.round(CR.iC + (r2 - 0.5) * CR.N * 0.42), 0, CR.N - 1), b = CR.base[i], n = CR.n[i]; ic = i;
      const u = age / L, sube = 2.6 + 4.2 * P.b;
      x = b.x + n.x * (6 + age * 1.2) + (P.c - 0.5) * 40 * u; z = b.z + n.z * (6 + age * 1.2) + age * 1.6; y = 4 + sube * age * (1 - 0.3 * u);
      tam = 20 + 110 * Math.pow(u, 0.7) * (0.6 + 0.6 * P.d); op = 0.3 * sm(u, 0, 0.08) * (1 - sm(u, 0.5, 1)); tono = 0.4 + 0.6 * sm(y, 10, 120); asp = 1.3;
    } else if (P.tipo === 1) {    // niebla baja: a lo largo de toda la cortina, sube despacio y sale hacia el río
      const L = 16, age = ((T + P.a * L) % L + L) % L, gen = Math.floor((T + P.a * L) / L), r2 = rnd(P.i * 2.9 + gen * 3.7);
      const i = Math.floor(r2 * (CR.N - 1)), b = CR.base[i], n = CR.n[i], u = age / L; ic = i;
      const sal = 1 + age * (0.9 + 0.8 * P.b);
      x = b.x + n.x * sal; z = b.z + n.z * sal; y = 3 + age * (0.6 + 0.9 * P.c);
      tam = 14 + 30 * u * (0.6 + 0.7 * P.d); op = 0.5 * sm(u, 0, 0.15) * (1 - sm(u, 0.6, 1)) * (0.5 + 0.8 * CR.gr[i]); tono = 0.35 + 0.5 * u; asp = 1.7;
    } else if (P.tipo === 2) {    // agua pulverizada: donde la cortina golpea los cangilones de arriba y abajo, en la poza junto a la rueda
      const L = 5, age = ((T + P.a * L) % L + L) % L, gen = Math.floor((T + P.a * L) / L), r2 = rnd(P.i * 4.1 + gen * 9.3), r3 = rnd(P.i * 6.7 + gen * 1.9), u = age / L;
      const arriba = r2 < 0.5;
      if (arriba) { x = RU.x + (r3 - 0.5) * (RU.A * 2 + 4); y = LENGUA.yi - 0.5 + age * (1.2 + 1.6 * P.b); z = LENGUA.zi - 1.5 + age * (1.0 + 1.8 * P.c); }
      else { x = RU.x + (r3 - 0.5) * (RU.A * 2 + 16); y = 1.0 + age * (1.2 + 1.5 * P.b); z = RU.z + (P.c - 0.35) * RU.R * 2.2 + age * 1.4; }
      tam = 4 + 10 * u * (0.5 + P.d); op = 0.46 * sm(u, 0, 0.12) * (1 - sm(u, 0.4, 1)); tono = arriba ? 0.75 : 0.45; asp = 1.2;
    } else if (P.tipo === 4) {    // la nube del pie, junto a la rueda: hierve, sube y tapa la raya de la poza
      const L = 9, age = ((T + P.a * L) % L + L) % L, gen = Math.floor((T + P.a * L) / L), r2 = rnd(P.i * 3.3 + gen * 5.7), u = age / L;
      const i = cl(Math.round(CR.iC + (r2 - 0.5) * 64), 0, CR.N - 1), b = CR.base[i], n = CR.n[i], sal = 2 + age * (1.2 + 1.4 * P.b); ic = i;
      x = b.x + n.x * sal + (P.c - 0.5) * 8; z = b.z + n.z * sal; y = 1 + age * (0.9 + 1.3 * P.d);
      tam = 9 + 22 * u * (0.6 + 0.8 * P.e); op = 0.55 * sm(u, 0, 0.12) * (1 - sm(u, 0.5, 1)); tono = 0.3 + 0.55 * u; asp = 1.5;
    } else {                      // velos delante: capas finas y anchas que cruzan despacio
      const L = 40, age = ((T + P.a * L) % L + L) % L, u = age / L;
      x = RU.x + (P.b - 0.5) * 120 + (u - 0.5) * 30; z = RU.z + 18 + P.c * 70; y = 2 + P.d * 16 + u * 6;
      tam = 22 + 26 * P.e; op = 0.10 * sm(u, 0, 0.2) * (1 - sm(u, 0.7, 1)); tono = 0.5; asp = 2.6;
    }
    op *= dens * (k.porTipo ? k.porTipo[P.tipo] : 1);
    if (globalThis.CAT_NOTIPO && globalThis.CAT_NOTIPO.includes(P.tipo)) continue;
    if (op <= 0.003) continue;
    const d2 = (x - cp.x) ** 2 + (y - cp.y) ** 2 + (z - cp.z) ** 2;
    if (d2 < 9) continue;
    ORDEN.push({ P, x, y, z, tam, op, tono, asp, d2, ic });
  }
  ORDEN.sort((a, b) => b.d2 - a.d2);
  const at = NUBE.geometry.attributes.aNube, as = NUBE.geometry.attributes.aAsp, ac = NUBE.geometry.attributes.aCor;
  for (let j = 0; j < NNUBE; j++) {
    const o = ORDEN[j];
    if (!o) { _m4.makeScale(0, 0, 0); NUBE.setMatrixAt(j, _m4); at.setXYZW(j, 0, 0, 0, 0); continue; }
    _q.copy(cam.quaternion); _s3.set(o.tam, o.tam, o.tam); _p3.set(o.x, o.y, o.z);
    _m4.compose(_p3, _q, _s3); NUBE.setMatrixAt(j, _m4); at.setXYZW(j, o.op, Math.floor(o.P.e * 4), o.tono, nieblaCPU(o.x, o.y, o.z, cp) * 0.85); as.setX(j, o.asp);
    const b = CR.base[o.ic], n = CR.n[o.ic]; ac.setXYZW(j, b.x, b.z, n.x, n.z);
  }
  NUBE.instanceMatrix.needsUpdate = true; at.needsUpdate = true; as.needsUpdate = true; ac.needsUpdate = true;
}

// ------------------------------------------------------------------ LA RUEDA: madera mojada y hierro, del tamaño de un edificio (27 m)
const TABLA = 2.2;    // metros que ocupa la textura de madera (9 tablas de ≈ 24 cm)
function viga(p0, p1, w, h, up = V(0, 1, 0), uvOff = 0) {   // tablón o viga de p0 a p1: sección w (ancho) × h (grueso, en la dirección «up»)
  const d = p1.clone().sub(p0), L = d.length(); d.normalize();
  const g = new THREE.BoxGeometry(L, h, w), pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    if (nx > 0.5) uv.setXY(i, (z + uvOff) / TABLA, (y + uvOff * 0.7) / TABLA);
    else if (ny > 0.5) uv.setXY(i, (z + uvOff) / TABLA, (x + L / 2 + uvOff * 3.1) / TABLA);
    else uv.setXY(i, (y + uvOff) / TABLA, (x + L / 2 + uvOff * 3.1) / TABLA);
  }
  const yy = up.clone().sub(d.clone().multiplyScalar(up.dot(d))).normalize(), zz = new THREE.Vector3().crossVectors(d, yy);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(d, yy, zz).setPosition(p0.clone().add(p1).multiplyScalar(0.5)));
  return g;
}
// corona de madera (anillo de sección rectangular r0–r1, de x0 a x1), en tramos con su junta; la veta va alrededor
function corona(r0, r1, x0, x1, tramos = 16, n = 12) {
  const gs = [];
  for (let t = 0; t < tramos; t++) {
    const a0 = t / tramos * Math.PI * 2 + 0.004, a1 = (t + 1) / tramos * Math.PI * 2 - 0.004, P = [], UV = [], I = [];
    const caras = [[r1, r1, x0, x1, 1], [r0, r0, x1, x0, -1], [r0, r1, x1, x1, 0], [r1, r0, x0, x0, 0]];   // fuera, dentro, cara x1, cara x0
    for (const [ra, rb, xa, xb] of caras) {
      const base = P.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = lerp(a0, a1, i / n), c = Math.cos(a), s = Math.sin(a);
        for (const [r, x] of [[ra, xa], [rb, xb]]) { P.push(x, c * r, s * r); UV.push((r - r0 + x * 0.3 + t * 0.37) / TABLA, a * (r0 + r1) * 0.5 / TABLA); }
      }
      for (let i = 0; i < n; i++) { const a = base + i * 2, b = a + 2; I.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    gs.push(g);
  }
  return mergeGeometries(gs);
}
function aroHierro(r, x0, x1, grueso = 0.03, n = 200) {   // fleje de hierro alrededor (cara exterior a radio r)
  const g = torno([[r, x0], [r + grueso, x0 + 0.005], [r + grueso, x1 - 0.005], [r, x1]], n);
  g.rotateY(Math.PI / 2); return g;   // el eje de torno (z) pasa a ser x
}
function aniso(m, a = 2, ligero = false) {
  for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) if (m[k]) { m[k].anisotropy = a; m[k].needsUpdate = true; }
  if (ligero) { m.aoMap = null; m.roughnessMap = null; }   // dos lecturas de textura menos por píxel (la rugosidad la da «mojado»)
  return m;
}
function crearRueda(S) {
  const Rw = RU.R, r0 = RU.r0, A = RU.A, G = new THREE.Group(), giro = new THREE.Group(); G.add(giro);
  // madera mojada: oscura, con brillo húmedo; más oscura y más brillante abajo (la salpica la poza)
  const mojado = { barata: true, fMap: `{ float hum = smoothstep(9.0, 1.0, vHzW.y); diffuseColor.rgb *= mix(1.0, 0.6, hum); }`,
    fRough: `roughnessFactor *= mix(1.0, 0.7, smoothstep(9.0, 1.0, vHzW.y));` };
  const MAD = parche(aniso(S.R.pbr('madera', { rep: [1, 1], color: 0x3e3127, rough: 0.88, normal: 1.3 }), 2, true), 'madera', mojado);
  const HIE = parche(aniso(S.R.pbr('hierro', { rep: [1, 1], color: 0x23201e, metal: 0.0, rough: 0.72, normal: 0.9 }), 2, true), 'hierro', mojado);
  const PIE = parche(aniso(S.R.pbr('muro', { rep: [1, 1], color: 0x4c4a46, rough: 0.8, normal: 1.2 }), 2, true), 'pila', mojado);
  const mad = [], hie = [];
  // las dos coronas (laterales) con sus flejes
  for (const sg of [-1, 1]) {
    const xa = sg * A, xb = sg * (A + 0.2);
    mad.push(corona(r0 - 0.15, Rw, Math.min(xa, xb), Math.max(xa, xb), 16, 14));
    hie.push(aroHierro(Rw, Math.min(xa, xb) - 0.01, Math.max(xa, xb) + 0.01, 0.028), aroHierro(r0 - 0.15 - 0.03, Math.min(xa, xb) - 0.01, Math.max(xa, xb) + 0.01, 0.028));
    // cara de la corona: pernos (cabezas) en dos filas
    const b0 = new THREE.CylinderGeometry(0.045, 0.05, 0.05, 6); b0.rotateZ(Math.PI / 2);
    for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; for (const r of [r0 + 0.25, Rw - 0.25]) { const b = b0.clone(); b.translate(sg * (A + 0.225), Math.cos(a) * r, Math.sin(a) * r); hie.push(b); } }
  }
  // el fondo (suela) de los cangilones: tablas a lo largo de x
  { const n = 96; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = r0 - 0.05;
      mad.push(viga(V(-A, c * r, s * r), V(A, c * r, s * r), 2 * Math.PI * r / n - 0.012, 0.09, V(0, c, s), k * 0.71)); } }
  // los cangilones: tabla de arranque (radial) y brazo inclinado hacia delante en el sentido de giro
  const NB = RU.NB;
  for (let k = 0; k < NB; k++) {
    const a = k / NB * Math.PI * 2, rm = r0 + 0.5 * (Rw - r0), a2 = a - 0.085;
    const P0 = [Math.cos(a) * r0, Math.sin(a) * r0], P1 = [Math.cos(a) * rm, Math.sin(a) * rm], P2 = [Math.cos(a2) * (Rw - 0.04), Math.sin(a2) * (Rw - 0.04)];
    for (const [Pa, Pb] of [[P0, P1], [P1, P2]]) {
      const m = [(Pa[0] + Pb[0]) / 2, (Pa[1] + Pb[1]) / 2], e = [Pb[0] - Pa[0], Pb[1] - Pa[1]], L = Math.hypot(...e);
      mad.push(viga(V(-A, m[0], m[1]), V(A, m[0], m[1]), L + 0.05, 0.07, V(0, -e[1] / L, e[0] / L), k * 1.3));
    }
  }
  // los brazos (radios) de cada lado, el anillo intermedio y los tirantes de hierro cruzados
  const NR = RU.NR, rc = 2.1;
  for (const sg of [-1, 1]) {
    const xs = sg * (A - 0.25);
    for (let k = 0; k < NR; k++) {
      const a = (k + 0.5) / NR * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = V(0, -s, c);
      mad.push(viga(V(xs, c * rc, s * rc), V(xs, c * (r0 - 0.1), s * (r0 - 0.1)), 0.46, 0.34, V(1, 0, 0), k * 0.9 + sg));
      for (const r of [rc + 0.5, r0 - 0.6]) { const b = new THREE.BoxGeometry(0.42, 0.06, 0.52); b.applyMatrix4(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, c, s), t).setPosition(xs, c * r, s * r)); hie.push(b); }
      const a2 = (k + 1.5) / NR * Math.PI * 2, rr = 6.6;
      mad.push(viga(V(xs, Math.cos(a) * rr, Math.sin(a) * rr), V(xs, Math.cos(a2) * rr, Math.sin(a2) * rr), 0.36, 0.26, V(1, 0, 0), k * 1.7));
      const q0 = V(xs, c * 1.6, s * 1.6), aq = a + Math.PI / NR, q1 = V(-sg * (A - 0.2), Math.cos(aq) * (r0 - 0.3), Math.sin(aq) * (r0 - 0.3));
      const dd = q1.clone().sub(q0), L = dd.length(), cy = new THREE.CylinderGeometry(0.04, 0.04, L, 6);
      cy.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dd.normalize())).setPosition(q0.clone().lerp(q1, 0.5))); hie.push(cy);
    }
  }
  // el cubo (hierro fundido) de cada lado, con sus pernos, y el eje
  for (const sg of [-1, 1]) {
    const g = torno([[0.5, -0.45], [2.15, -0.35], [2.25, -0.25], [2.25, 0.25], [2.15, 0.35], [0.5, 0.45]], 64); g.rotateY(Math.PI / 2); g.translate(sg * (A - 0.25), 0, 0); hie.push(g);
    for (let k = 0; k < NR; k++) { const a = (k + 0.5) / NR * Math.PI * 2; for (const dx of [-0.48, 0.48]) { const b = new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6); b.rotateZ(Math.PI / 2); b.translate(sg * (A - 0.25) + dx, Math.cos(a) * 1.75, Math.sin(a) * 1.75); hie.push(b); } }
  }
  const eje = torno([[0.0, -(A + 6.2)], [0.5, -(A + 6.2)], [0.55, -(A + 6.1)], [0.55, A + 6.1], [0.5, A + 6.2], [0.0, A + 6.2]], 40); eje.rotateY(Math.PI / 2);
  hie.push(eje);
  const conUV = g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
  const mM = new THREE.Mesh(mergeGeometries(mad.map(conUV)), MAD), mH = new THREE.Mesh(mergeGeometries(hie.map(conUV)), HIE);
  giro.add(mM, mH);
  // las pilas de piedra (fuera del giro) y los soportes del eje
  const fijo = new THREE.Group(); G.add(fijo);
  const fh = [];
  for (const sg of [-1, 1]) {
    const xp = sg * (A + 3.1);
    if (sg < 0) { const hp = RU.y + 3 - 0.8, pb = new THREE.BoxGeometry(2.6, hp, 6.5); S.R.uvMundo(pb, 2.5); pb.translate(xp, hp / 2 - RU.y - 3, 0); fijo.add(new THREE.Mesh(pb, PIE)); }
    else {   // caballete de hierro roblonado: dos patas en V invertida, un tirante y las zapatas de piedra en el agua
      for (const zs of [-1, 1]) {
        fh.push(viga(V(xp, -RU.y - 0.5, zs * 7.2), V(xp, -1.2, zs * 0.55), 0.55, 0.7, V(1, 0, 0)));
        const zp = new THREE.BoxGeometry(2.0, 2.2, 2.4); S.R.uvMundo(zp, 2.5); zp.translate(xp, -RU.y - 0.4, zs * 7.2); fijo.add(new THREE.Mesh(zp, PIE));
      }
      fh.push(viga(V(xp, -7.2, -3.6), V(xp, -7.2, 3.6), 0.35, 0.4, V(0, 1, 0)), viga(V(xp, -1.35, -1.2), V(xp, -1.35, 1.2), 0.9, 0.4, V(0, 1, 0)));
    }
    const so = new THREE.BoxGeometry(1.6, 1.1, 2.0); so.translate(xp, -0.85, 0); fh.push(so);
    const ta = torno([[0, -0.45], [0.95, -0.45], [0.95, 0.45], [0, 0.45]], 32); ta.rotateY(Math.PI / 2); ta.translate(xp, 0, 0); fh.push(ta);
  }
  fijo.add(new THREE.Mesh(mergeGeometries(fh.map(conUV)), HIE));
  G.position.set(RU.x, RU.y, RU.z);
  return { G, giro, M: { MAD, HIE, PIE } };
}

// ------------------------------------------------------------------ EL AGUA QUE CHORREA DE LA RUEDA: cintas verticales (de cara a la cámara)
// con rayas que caen y se estiran al acelerar; salen de los labios de los cangilones que suben por delante y de lo alto (donde rebosa)
const NCH = 96;
let CHO = null;
const CHO_V = `attribute vec4 aCh; attribute float aHz; varying vec2 vUv; varying vec4 vCh; varying float vHz;
  void main() { vUv = uv; vCh = aCh; vHz = aHz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
const CHO_F = `uniform sampler2D tR; uniform float uT; uniform vec3 uLuz, uSombra, uNieblaCol;
  varying vec2 vUv; varying vec4 vCh; varying float vHz;
  void main() {
    float u = vUv.x, v = 1.0 - vUv.y, d = v * vCh.y;                     // d: metros bajo el labio
    float k = uT - sqrt(2.0 * d / 9.81 + 0.01);                             // instante en que salió esta agua
    float n1 = texture2D(tR, vec2(u * 0.22 + vCh.x, k * 1.6)).r, n2 = texture2D(tR, vec2(u * 0.5 + vCh.x * 1.7, k * 3.3)).b;
    float w = 1.0 - abs(u * 2.0 - 1.0);
    float a = smoothstep(0.0, 0.45 + 0.4 * n2, w) * smoothstep(0.38, 0.7, n1 * 0.6 + n2 * 0.4 + (1.0 - v) * 0.12) * vCh.w;
    a *= smoothstep(0.0, 0.06, v) * (1.0 - smoothstep(0.65, 1.0, v));
    if (a < 0.01) discard;
    vec3 c = mix(uSombra, uLuz, 0.5 + 0.5 * n1);
    gl_FragColor = vec4(mix(c, uNieblaCol, vHz), a * 0.9);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
function crearChorros(G) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 6); g.translate(0, -0.5, 0);
  g.setAttribute('aCh', new THREE.InstancedBufferAttribute(new Float32Array(NCH * 4), 4));
  g.setAttribute('aHz', new THREE.InstancedBufferAttribute(new Float32Array(NCH), 1));
  const m = new THREE.ShaderMaterial({ uniforms: { tR: U.tR, uT: U.uT, uLuz: NIEBLA_U.uLuz, uSombra: NIEBLA_U.uSombra, uNieblaCol: U.uNieblaCol },
    vertexShader: CHO_V, fragmentShader: CHO_F, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  CHO = new THREE.InstancedMesh(g, m, NCH); CHO.frustumCulled = false; CHO.renderOrder = 9; CHO.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  G.add(CHO);
}
function ponerChorros(S, ang) {   // ang = giro de la rueda (rotation.x)
  const cp = S.cam.position, at = CHO.geometry.attributes.aCh, ah = CHO.geometry.attributes.aHz;
  let j = 0;
  const put = (x, y, z, L, w, seed, op) => {
    if (j >= NCH || op < 0.02 || L < 0.4) return;
    const yaw = Math.atan2(cp.x - x, cp.z - z);
    _q.setFromAxisAngle(V(0, 1, 0), yaw); _m4.compose(_p3.set(x, y, z), _q, _s3.set(w, L, 1)); CHO.setMatrixAt(j, _m4);
    at.setXYZW(j, seed, L, w, op); ah.setX(j, nieblaCPU(x, y - L / 2, z, cp) * 0.85); j++;
  };
  const Rl = RU.R - 0.04;
  for (let k = 0; k < RU.NB; k++) {
    let f = ((k / RU.NB * Math.PI * 2 - 0.085 + ang) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);   // ángulo del labio (desde arriba, hacia +z)
    const yl = RU.y + Math.cos(f) * Rl, zl = RU.z + Math.sin(f) * Rl, deg = f / RAD;
    // subiendo por delante (recién salidos de abajo): se vacían; más arriba, gotean; arriba del todo rebosa el agua de la cortina
    const vacia = sm(deg, 95, 125) * (1 - sm(deg, 168, 178)), rebosa = sm(deg, 2, 10) * (1 - sm(deg, 30, 48));
    const vuelca = sm(deg, 186, 196) * (1 - sm(deg, 232, 250)), derrama = sm(deg, 300, 318) * (1 - sm(deg, 346, 356));
    const op = Math.max(vacia * 0.95, rebosa * 0.75, vuelca, derrama * 0.9, sm(deg, 60, 95) * (1 - sm(deg, 95, 100)) * 0.35);
    if (op < 0.02) continue;
    const L = rebosa > 0.1 || derrama > 0.1 ? 7 + 5 * rnd(k * 3.1) : Math.max(0.5, yl - 0.4);
    for (let s = 0; s < 2; s++) {
      const r = rnd(k * 7.3 + s * 1.9), x = RU.x + (r - 0.5) * 2 * (RU.A - 0.4);
      put(x, yl, zl, L * (0.75 + 0.25 * rnd(k * 2.3 + s)), 0.35 + 0.6 * rnd(k * 5.1 + s * 3.3), rnd(k * 1.7 + s * 4.1), op * (0.5 + 0.35 * rnd(k * 9.1 + s)));
    }
  }
  for (; j < NCH; j++) { _m4.makeScale(0, 0, 0); CHO.setMatrixAt(j, _m4); at.setXYZW(j, 0, 0, 0, 0); }
  CHO.instanceMatrix.needsUpdate = true; at.needsUpdate = true; ah.needsUpdate = true;
}

// ------------------------------------------------------------------ EL PLANO DE INGENIERÍA: líneas blancas finas sobre papel azul oscuro
// (solo aristas; cotas con flechas y sin cifras; ejes de trazo y punto). Piezas sueltas para despiezarlas y armarlas una a una.
function circX(a, x, r, n, a0 = 0) { for (let i = 0; i < n; i++) { const t0 = a0 + i / n * Math.PI * 2, t1 = a0 + (i + 1) / n * Math.PI * 2; a.push(x, r * Math.cos(t0), r * Math.sin(t0), x, r * Math.cos(t1), r * Math.sin(t1)); } }
function seg(a, p, q) { a.push(p[0], p[1], p[2], q[0], q[1], q[2]); }
function cajaL(a, x0, x1, y0, y1, z0, z1) {
  const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg(a, P[i], P[j]);
}
function trazoPunto(a, p, q, dash = 1.6, gap = 0.45, dot = 0.18) {   // eje: trazo largo, hueco, punto, hueco
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d), u = d.map(x => x / L);
  let s = 0; const at = t => [p[0] + u[0] * t, p[1] + u[1] * t, p[2] + u[2] * t];
  while (s < L) { seg(a, at(s), at(Math.min(L, s + dash))); s += dash + gap; if (s < L) seg(a, at(s), at(Math.min(L, s + dot))); s += dot + gap; }
}
function flecha(a, p, dir, perp, l = 0.8, w = 0.28) { const b = [p[0] - dir[0] * l, p[1] - dir[1] * l, p[2] - dir[2] * l]; seg(a, p, [b[0] + perp[0] * w, b[1] + perp[1] * w, b[2] + perp[2] * w]); seg(a, p, [b[0] - perp[0] * w, b[1] - perp[1] * w, b[2] - perp[2] * w]); }
function piezasPlano() {   // coordenadas de la rueda (eje = x, centro en el origen); { nombre: [segmentos] }
  const Rw = RU.R, r0 = RU.r0, A = RU.A, P = {};
  for (const [nom, sg] of [['coronaD', 1], ['coronaI', -1]]) {
    const a = []; for (const x of [sg * A, sg * (A + 0.2)]) { circX(a, x, Rw, 120); circX(a, x, r0 - 0.15, 120); }
    for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2; seg(a, [sg * (A + 0.2), (r0 - 0.15) * Math.cos(t), (r0 - 0.15) * Math.sin(t)], [sg * (A + 0.2), Rw * Math.cos(t), Rw * Math.sin(t)]); }
    P[nom] = a;
  }
  { const a = []; for (const x of [-A, A]) circX(a, x, r0, 120);
    for (let k = 0; k < RU.NB; k++) {
      const t = k / RU.NB * Math.PI * 2, rm = r0 + 0.5 * (Rw - r0), t2 = t - 0.085;
      const p0 = [Math.cos(t) * r0, Math.sin(t) * r0], p1 = [Math.cos(t) * rm, Math.sin(t) * rm], p2 = [Math.cos(t2) * (Rw - 0.04), Math.sin(t2) * (Rw - 0.04)];
      for (const x of [-A, A]) { seg(a, [x, ...p0], [x, ...p1]); seg(a, [x, ...p1], [x, ...p2]); }
      seg(a, [-A, ...p2], [A, ...p2]);
    }
    P.cangilones = a; }
  for (const [nom, sg] of [['radiosD', 1], ['radiosI', -1]]) {
    const a = [], xs = sg * (A - 0.25);
    for (let k = 0; k < RU.NR; k++) {
      const t = (k + 0.5) / RU.NR * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), px = -s * 0.23, pz = c * 0.23;
      const r1 = 2.1, r2 = r0 - 0.1;
      seg(a, [xs, c * r1 + px, s * r1 + pz], [xs, c * r2 + px, s * r2 + pz]); seg(a, [xs, c * r1 - px, s * r1 - pz], [xs, c * r2 - px, s * r2 - pz]);
      seg(a, [xs, c * r2 + px, s * r2 + pz], [xs, c * r2 - px, s * r2 - pz]);
    }
    for (const r of [6.47, 6.73]) for (let k = 0; k < RU.NR; k++) { const t0 = (k + 0.5) / RU.NR * Math.PI * 2, t1 = (k + 1.5) / RU.NR * Math.PI * 2; seg(a, [xs, r * Math.cos(t0), r * Math.sin(t0)], [xs, r * Math.cos(t1), r * Math.sin(t1)]); }
    P[nom] = a;
  }
  { const a = []; for (const sg of [-1, 1]) for (const dx of [-0.45, 0.45]) { circX(a, sg * (A - 0.25) + dx, 2.25, 48); circX(a, sg * (A - 0.25) + dx, 0.55, 24); }
    for (const sg of [-1, 1]) for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2; seg(a, [sg * (A - 0.7), 2.25 * Math.cos(t), 2.25 * Math.sin(t)], [sg * (A + 0.2), 2.25 * Math.cos(t), 2.25 * Math.sin(t)]); }
    P.cubos = a; }
  { const a = [], L = A + 6.2; for (const [y, z] of [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]]) seg(a, [-L, y, z], [L, y, z]); circX(a, -L, 0.55, 20); circX(a, L, 0.55, 20); P.eje = a; }
  { const a = []; for (const sg of [-1, 1]) { const x = sg * (A + 3.1); cajaL(a, x - 0.8, x + 0.8, -1.4, -0.3, -1, 1);
      if (sg < 0) cajaL(a, x - 1.3, x + 1.3, -RU.y - 3, -0.8, -3.25, 3.25);
      else for (const zs of [-1, 1]) for (const dx of [-0.28, 0.28]) seg(a, [x + dx, -RU.y - 0.5, zs * 7.2], [x + dx, -1.2, zs * 0.55]); }
    P.pilas = a; }
  { const a = []; const e = Rw + 2.8; trazoPunto(a, [A + 0.2, -e, 0], [A + 0.2, e, 0]); trazoPunto(a, [A + 0.2, 0, -e], [A + 0.2, 0, e]); trazoPunto(a, [-(A + 9), 0, 0], [A + 9, 0, 0]); P.ejes = a; }
  { const a = [], x = A + 0.2, zc = Rw + 3.6;   // cota del diámetro (vertical, delante), del ancho (abajo) y del radio
    seg(a, [x, Rw, 0.6], [x, Rw, zc + 0.8]); seg(a, [x, -Rw, 0.6], [x, -Rw, zc + 0.8]);
    seg(a, [x, -Rw, zc], [x, Rw, zc]); flecha(a, [x, Rw, zc], [0, 1, 0], [0, 0, 1]); flecha(a, [x, -Rw, zc], [0, -1, 0], [0, 0, 1]);
    const yw = -Rw - 2.6; seg(a, [-A - 0.2, -Rw - 0.4, 0], [-A - 0.2, yw - 0.8, 0]); seg(a, [A + 0.2, -Rw - 0.4, 0], [A + 0.2, yw - 0.8, 0]);
    seg(a, [-A - 0.2, yw, 0], [A + 0.2, yw, 0]); flecha(a, [A + 0.2, yw, 0], [1, 0, 0], [0, 1, 0]); flecha(a, [-A - 0.2, yw, 0], [-1, 0, 0], [0, 1, 0]);
    const t = 215 * RAD, pr = [x, Rw * Math.cos(t), Rw * Math.sin(t)]; seg(a, [x, 0, 0], pr); flecha(a, pr, [0, Math.cos(t), Math.sin(t)], [0, -Math.sin(t), Math.cos(t)]);
    P.cotas = a; }
  { const a = [], x = A + 0.2, yw = -RU.y;   // el agua: la línea de la poza (con su rayado) y el chorro que cae sobre los cangilones de arriba
    seg(a, [x, yw, -24], [x, yw, 24]); for (let z = -23; z < 24; z += 1.6) seg(a, [x, yw, z], [x, yw - 0.7, z - 0.7]);
    for (let k = 0; k < 4; k++) { const z0 = -RU.R * Math.sin(0.42) - 1.2 - k * 0.7; let prev = null;
      for (let i = 0; i <= 14; i++) { const t = i / 14, y = lerp(Rw + 14, Rw * Math.cos(0.42) + 0.4, t), z = z0 - 9 * Math.pow(1 - t, 2); const p = [x, y, z]; if (prev) seg(a, prev, p); prev = p; } }
    P.agua = a; }
  return P;
}
const PIEZA_ORDEN = ['coronaD', 'coronaI', 'cangilones', 'radiosD', 'radiosI', 'cubos', 'eje', 'pilas', 'ejes', 'cotas', 'agua'];
const GIRAN = new Set(['coronaD', 'coronaI', 'cangilones', 'radiosD', 'radiosI', 'cubos', 'eje']);
const DESPIECE = { coronaD: [9, 0, 0], coronaI: [-9, 0, 0], cangilones: [0, 7, 0], radiosD: [5, 0, 0], radiosI: [-5, 0, 0], cubos: [0, -3, 0], eje: [0, 0, 6], pilas: [0, -7, 0], ejes: [0, 0, 0], cotas: [0, 0, 0], agua: [0, 0, 0] };
let BP = null, PAPEL = null, GH = null;
function crearPlano(G) {
  const P = piezasPlano();
  const mat = new LineMaterial({ color: 0xe9f1ff, linewidth: 1.6, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false, toneMapped: false });
  const matF = new LineMaterial({ color: 0xbcd0ec, linewidth: 1.1, transparent: true, opacity: 0.75, depthTest: false, depthWrite: false, toneMapped: false });
  BP = new THREE.Group(); BP.visible = false; G.add(BP);
  const gira = new THREE.Group(); BP.add(gira); BP.userData.gira = gira; BP.userData.piezas = {}; BP.userData.mats = [mat, matF];
  for (const n of PIEZA_ORDEN) {
    const g = new LineSegmentsGeometry(); g.setPositions(P[n]);
    const L = new LineSegments2(g, ['ejes', 'cotas', 'agua'].includes(n) ? matF : mat); L.renderOrder = 901; L.frustumCulled = false;
    L.userData.n = P[n].length / 6; (GIRAN.has(n) ? gira : BP).add(L); BP.userData.piezas[n] = L;
  }
  // el papel: un cuadro a pantalla completa, azul oscuro con una cuadrícula muy fina
  const pm = new THREE.ShaderMaterial({
    uniforms: { uOp: { value: 0 }, uPx: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform float uOp, uPx; varying vec2 vUv;
      void main() {
        vec2 f = gl_FragCoord.xy / uPx; vec2 g = abs(fract(f / 54.0 + 0.5) - 0.5) * 54.0, g2 = abs(fract(f / 270.0 + 0.5) - 0.5) * 270.0;
        float l = max(1.0 - smoothstep(0.0, 0.9, min(g.x, g.y)), 1.6 * (1.0 - smoothstep(0.0, 1.0, min(g2.x, g2.y))));
        vec3 c = mix(vec3(0.050, 0.098, 0.165), vec3(0.035, 0.070, 0.125), length(vUv - 0.5) * 1.1);
        gl_FragColor = vec4(c + vec3(0.035, 0.05, 0.07) * l * 0.55, uOp);
      }` });
  PAPEL = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pm); PAPEL.frustumCulled = false; PAPEL.renderOrder = 900; PAPEL.visible = false; G.add(PAPEL);
  // la rueda soñada (plano «sueno»): las mismas líneas, de un blanco cálido y semitransparentes
  const mg = new LineMaterial({ color: 0xfff4e6, linewidth: 1.4, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, toneMapped: false });
  GH = new THREE.Group(); GH.visible = false; G.add(GH);
  const ghg = new THREE.Group(); GH.add(ghg); GH.userData.gira = ghg; GH.userData.mat = mg;
  for (const n of PIEZA_ORDEN) if (GIRAN.has(n)) { const L = new LineSegments2(BP.userData.piezas[n].geometry, mg); L.renderOrder = 902; L.frustumCulled = false; ghg.add(L); }
}
const _v2 = new THREE.Vector2();
function resolucionLineas(S, mats, ancho) {
  S.renderer.getDrawingBufferSize(_v2); const pr = S.renderer.getPixelRatio();
  for (const [m, w] of mats) { m.resolution.copy(_v2); m.linewidth = Math.max(1, w * pr); }
  return pr;
}

// ------------------------------------------------------------------ LA FRASE DE TESLA (plano «sueno»): texto limpio en el aire, palabra a palabra
const CITA_L = [['«Treinta', 'años', 'después,'], ['vi', 'mis', 'ideas', 'hechas'], ['realidad', 'en', 'el', 'Niágara»']];
let CITA = null;
function crearCita(G) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  m.renderOrder = 40; m.visible = false; m.frustumCulled = false; G.add(m);
  CITA = { m, c, tex, key: '' };
}
function citaPintar(al) {   // al = alfa de cada palabra (en orden)
  const key = al.map(a => Math.round(a * 20)).join(',');
  if (key === CITA.key) return; CITA.key = key;
  const g = CITA.c.getContext('2d'), W = CITA.c.width, Hh = CITA.c.height; g.clearRect(0, 0, W, Hh);
  const fs = 150; g.font = `700 ${fs}px InterK, Arial`; g.textBaseline = 'middle';
  const esp = g.measureText(' ').width; let k = 0;
  CITA_L.forEach((linea, li) => {
    const ws = linea.map(w => g.measureText(w).width), tot = ws.reduce((s, w) => s + w, 0) + esp * (linea.length - 1);
    let x = (W - tot) / 2; const y = Hh * 0.5 + (li - 1) * fs * 1.22;
    linea.forEach((w, wi) => {
      const a = al[k++] || 0;
      if (a > 0.01) { g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 4; g.fillStyle = '#ffffff'; g.fillText(w, x, y); }
      x += ws[wi] + esp;
    });
  });
  g.globalAlpha = 1; CITA.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ BUILD
let GEO_LAM = null;
let G, W, RUE, LAM, RIOA, RIOB, PARED, MESETA, ARB, CAM0 = null, TURB = null, CLIP = null, LUZ = null;
async function cargarTurbina(S) {
  let fab = null;
  try { ({ turbina1895: fab } = await import('./central.js')); } catch (e) { console.error('ERROR cataratas: no se pudo importar central.js: ' + e); }
  let T;
  if (typeof fab === 'function') T = fab(S, 'alto', {});
  else {   // provisional: rodete de palas curvas y caja cilíndrica de hierro fundido (eje = +y)
    T = new THREE.Group(); const mt = new THREE.MeshStandardMaterial({ color: 0x55575a, metalness: 1, roughness: 0.6 });
    T.add(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.8, 64, 1, true), mt)); const rod = new THREE.Group(); T.add(rod);
    for (let k = 0; k < 30; k++) { const b = new THREE.BoxGeometry(0.03, 0.4, 0.3); b.translate(1.2, 0, 0); b.rotateY(k / 30 * Math.PI * 2); rod.add(new THREE.Mesh(b, mt)); }
    T.userData.girar = a => { rod.rotation.y = a; };
  }
  // materiales propios (copias) con el plano de corte que la «materializa» de abajo arriba
  CLIP = new THREE.Plane(V(0, -1, 0), -1e4); S.renderer.localClippingEnabled = true;
  const copias = new Map();
  T.traverse(o => { if (o.isMesh) { let m = copias.get(o.material); if (!m) { m = o.material.clone(); m.clippingPlanes = [CLIP]; m.clipShadows = true; copias.set(o.material, m); } o.material = m; o.castShadow = false; o.receiveShadow = false; } });
  return T;
}
export async function build(S) {
  texturas(); U.tR.value = TX.ruido; U.tE.value = TX.encaje;
  prepararCresta(); prepararContorno();
  U.tCampo.value = campoRio();
  G = new THREE.Group(); S.scene.add(G);
  W = new THREE.Group(); G.add(W);    // el mundo de las cataratas (se oculta en el plano de ingeniería)
  GEO_LAM = [geoLamina(false), geoLamina(true)];
  LAM = new THREE.Mesh(GEO_LAM[1], matLamina()); W.add(LAM);
  // el río de abajo: cerca de la catarata, malla fina (se mueve la espuma); río abajo, una grande
  const mr = matRio();
  { const g = new THREE.PlaneGeometry(560, 350, 150, 96); g.rotateX(-Math.PI / 2); g.translate(0, 0, -25); RIOA = new THREE.Mesh(g, mr); W.add(RIOA); }
  { const g = new THREE.PlaneGeometry(900, 2400, 90, 240); g.rotateX(-Math.PI / 2); g.translate(0, -0.02, 150 + 1200); RIOB = new THREE.Mesh(g, mr); W.add(RIOB); }
  // paredes del cañón y meseta
  const roca = parche(aniso(S.R.pbr('roca', { rep: [1, 1], color: 0x7a7570, rough: 0.9, normal: 1.3 })), 'roca', { barata: true,
    fMap: `{ float y = vHzW.y; float talud = smoothstep(26.0, 14.0, y); float hum = smoothstep(9.0, 0.0, y);
        float gris = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gris) * vec3(1.0, 0.97, 0.93), 0.55);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.055, 0.028), talud * 0.8);
        diffuseColor.rgb *= mix(1.0, 0.5, hum); }` });
  PARED = new THREE.Mesh(geoParedes(), roca); W.add(PARED);
  const tierra = parche(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }), 'meseta', { barata: true,
    fDecl: 'uniform sampler2D tR;',
    fMap: `{ vec2 p = vHzW.xz; float n = texture2D(tR, p / 37.0).b * 0.6 + texture2D(tR, p / 9.0).a * 0.4; diffuseColor.rgb *= 0.6 + 0.8 * n; }` });
  MESETA = new THREE.Mesh(geoMeseta(), tierra); W.add(MESETA);
  ARB = crearArboles(S, W);
  RUE = crearRueda(S); W.add(RUE.G);
  crearChorros(W);
  crearNiebla(W); crearComposicion(W);
  crearPlano(G);
  crearCita(G);
  // la turbina de 1895 (central.js) para el plano «sueno»
  TURB = await cargarTurbina(S); TURB.visible = false; G.add(TURB);
  // luz del sol del amanecer (sin sombras: barata); la sombra del entorno se apaga en «sueno»
  LUZ = new THREE.DirectionalLight(0xffffff, 0); LUZ.visible = false; G.add(LUZ); G.add(LUZ.target);
  // devuelve la cámara como la dejó main.js (near/far) después de pintar: lo último que se pinta
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, colorWrite: false }));
    m.renderOrder = 1e9; m.frustumCulled = false;
    m.onAfterRender = (r, sc, cam) => { if (CAM0 && (cam.near !== CAM0.near || cam.far !== CAM0.far)) { cam.near = CAM0.near; cam.far = CAM0.far; cam.updateProjectionMatrix(); } };
    G.add(m); }
  return { G };
}

// la luz barata de un entorno: medias del HDRI (el sol ya recortado va aparte, en su luz)
const LUZ_ENT = {};
function luzEntorno(S, nombre, o = {}) {
  if (!LUZ_ENT[nombre]) {
    const e = S.entorno(nombre, o), img = e && e.hdr && e.hdr.image;
    const acc = { cielo: [0, 0, 0, 0], suelo: [0, 0, 0, 0], horiz: [0, 0, 0, 0], cenit: [0, 0, 0, 0] };
    if (img && img.data) {
      const { width: Wd, height: Hd, data: d } = img, paso = Math.max(1, Math.round(Wd / 512));
      for (let y = 0; y < Hd; y += paso) {
        const el = (0.5 - (y + 0.5) / Hd) * Math.PI, sy = Math.sin(el), cw = Math.cos(el);
        for (let x = 0; x < Wd; x += paso) {
          const i = (y * Wd + x) * 4, c = [d[i], d[i + 1], d[i + 2]];
          const add = (k, w) => { const a = acc[k]; a[0] += c[0] * w; a[1] += c[1] * w; a[2] += c[2] * w; a[3] += w; };
          if (sy > 0) add('cielo', sy * cw); else add('suelo', -sy * cw);
          if (Math.abs(sy) < 0.2) add('horiz', cw); if (sy > 0.7) add('cenit', cw);
        }
      }
    }
    const f = k => { const a = acc[k]; return a[3] > 0 ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : [1, 1, 1]; };
    const L = { cielo: f('cielo'), horiz: f('horiz'), cenit: f('cenit') };
    L.suelo = L.cielo.map(v => v * 0.28);     // abajo: agua y tierra oscuras (no el suelo de la foto)
    L.e = e; LUZ_ENT[nombre] = L;
  }
  const L = LUZ_ENT[nombre], k = o.int ?? 1;
  U.uLbCielo.value.setRGB(...L.cielo.map(v => v * k)); U.uLbSuelo.value.setRGB(...L.suelo.map(v => v * k));
  U.uLbHoriz.value.setRGB(...L.horiz.map(v => v * k)); U.uLbCenit.value.setRGB(...L.cenit.map(v => v * k));
  U.uLbSol.value.setRGB(0, 0, 0);
  return L;
}

// ------------------------------------------------------------------ PLANOS
function camaraLejos(S, near = 0.4, far = 40000) {
  if (!CAM0) CAM0 = { near: S.cam.near, far: S.cam.far };
  if (S.cam.near !== near || S.cam.far !== far) { S.cam.near = near; S.cam.far = far; S.cam.updateProjectionMatrix(); }
}
// una pose de cámara: punto al que mira, acimut (desde +z hacia +x), elevación, distancia, fov
const pose = (tgt, az, el, d, fov) => ({ tgt, az, el, d, fov });
function aCam(P) { const c = Math.cos(P.el); return { p: V(P.tgt.x + P.d * c * Math.sin(P.az), P.tgt.y + P.d * Math.sin(P.el), P.tgt.z + P.d * c * Math.cos(P.az)), m: P.tgt.clone(), fov: P.fov }; }
function mezcla(A, B, u, uT = u) { return pose(A.tgt.clone().lerp(B.tgt, uT), lerp(A.az, B.az, u), lerp(A.el, B.el, u), Math.exp(lerp(Math.log(A.d), Math.log(B.d), u)), lerp(A.fov, B.fov, u)); }
function poner(S, P) { const c = aCam(P); camara(S, c.p, c.m, c.fov); }
// el encuadre del PRIMER FOTOGRAMA y su deriva lenta (se aleja despacio): T = segundos desde el inicio del vídeo (negativo al final: bucle)
function poseRueda(T) { return pose(V(RU.x, RU.y + 0.6, RU.z - 1.0), (48 + 0.35 * T) * RAD, (-2.0 + 0.03 * T) * RAD, 150 * Math.exp(0.010 * T), 26); }
// la catarata entera, desde lejos y alto, río abajo
function poseLejos(t) { return pose(V(RU.x - 10, 46, -100), (24 + 0.5 * t) * RAD, 9.5 * RAD, 640 * Math.exp(0.012 * t), 42); }
const AMB = {
  nublado: { luz: [0.86, 0.88, 0.91], sombra: [0.48, 0.51, 0.55], niebla: [0.62, 0.64, 0.66], verde: 1 },
  alba: { luz: [0.90, 0.83, 0.86], sombra: [0.46, 0.43, 0.52], niebla: [0.66, 0.61, 0.66], verde: 1.1 },
};
function mundo(S, T, amb = 'nublado', o = {}) {
  const a = AMB[amb];
  U.uRocioDen.value = o.rocio ?? 0.0008;
  NIEBLA_U.uLuz.value.setRGB(...a.luz); NIEBLA_U.uSombra.value.setRGB(...a.sombra); U.uNieblaCol.value.setRGB(...a.niebla); U.uVerde.value = a.verde;
  U.uT.value = T + 100;
  const ang = o.ang ?? -RU.w * T;
  RUE.giro.rotation.x = ang;
  W.visible = true; LAM.visible = RIOA.visible = PARED.visible = true;
  const conRueda = !o.sinRueda; RUE.G.visible = CHO.visible = conRueda; LAM.geometry = GEO_LAM[conRueda ? 1 : 0];
  U.uRueda.value.set(RU.x, RU.z, conRueda ? RU.A + 1.0 : -100, 9.0);
  NIEBLA_BAJA = o.nieblaBaja ?? true; NUBE.visible = !NIEBLA_BAJA; COMP.visible = NIEBLA_BAJA;
  const lejos = S.cam.position.distanceTo(V(RU.x, RU.y, RU.z)) > 230;
  MESETA.visible = lejos; ARB.visible = false; RIOB.visible = lejos || S.cam.position.z > 160;
  ponerNiebla(S, T + 100, o);
  ponerChorros(S, ang);
}
function ocultar() { BP.visible = false; PAPEL.visible = false; GH.visible = false; TURB.visible = false; CITA.m.visible = false; LUZ.visible = false; W.visible = false; }
export function plano(S, nombre, tl, o = {}) {
  const r = plano0(S, nombre, tl, o);
  if (globalThis.CAT_OFF) {   // laboratorio: apagar piezas para medir lo que cuestan (EVAL="CAT_OFF=['NUBE']")
    const D = { LAM, RIOA, RIOB, PARED, MESETA, ARB, RUE: RUE.G, CHO, NUBE, COMP };
    for (const k of globalThis.CAT_OFF) { if (D[k]) D[k].visible = false; if (k === 'NUBE') COMP.visible = false; }
    if (globalThis.CAT_BASICO) {   // laboratorio: materiales planos (¿cuesta el sombreado o la geometría?)
      if (!globalThis.CAT_MB) globalThis.CAT_MB = new THREE.MeshBasicMaterial({ color: 0x777777, side: THREE.DoubleSide });
      for (const k of globalThis.CAT_BASICO) D[k] && D[k].traverse(o => { if (o.isMesh) { o.userData.m0 = o.userData.m0 || o.material; o.material = globalThis.CAT_MB; } });
    }
  }
  return r;
}
function plano0(S, nombre, tl, o) {
  const m = o.m || {}, dur = o.dur || 4;
  camaraLejos(S); ocultar();
  if (nombre === 'rueda') return planoRueda(S, tl, m, dur);
  if (nombre === 'plano') return planoPlano(S, tl, m, dur);
  if (nombre === 'sueno') return planoSueno(S, tl, m, dur);
  if (nombre === 'final') return planoFinal(S, tl, m, dur);
  // vista general (laboratorio)
  luzEntorno(S, 'nublado'); mundo(S, tl); poner(S, poseLejos(0));
  return { entorno: 'nublado', entornoOpc: { int: 1.0, rot: 0 } };
}
// 1 · «De niño, Nikola Tesla imaginó una rueda gigante movida por las cataratas del Niágara.»
function planoRueda(S, tl, m, dur) {
  luzEntorno(S, 'nublado');
  const t0 = m.cataratas ?? 3.74;
  const u = eo(cl((tl - t0) / 1.25)) * sm(tl - t0, 0, 0.3);   // en «cataratas»: la cámara se aparta (arranca suave y frena largo)
  const P = u > 0 ? mezcla(poseRueda(tl), poseLejos(tl - t0), u, sm(u, 0, 0.7)) : poseRueda(tl);
  poner(S, P);
  mundo(S, tl, 'nublado', { rocio: lerp(0.0005, 0.0014, u), porTipo: [lerp(0.6, 1.6, u), 1, lerp(0.7, 1, u), lerp(0.25, 0.4, u)] });
  return { entorno: 'nublado', entornoOpc: { int: 1.0, rot: 0 }, exposicion: 0.95 };
}
// 2 · «Y le dijo a su tío que iría a América a construirla.»
function planoPlano(S, tl, m, dur) {
  luzEntorno(S, 'nublado');
  const tTio = m.tio ?? 0.74, tAm = m.america ?? 1.78, tCo = m.construirla ?? 2.34;
  const T = 5.15 + tl;
  // la rueda frena y se para en «tío»
  const ang = -RU.w * (5.15 + (tl < tTio ? tTio / 3 * (1 - Math.pow(1 - tl / tTio, 3)) : tTio / 3));
  // cámara: alzado oblicuo; en «américa» gira a tres cuartos
  const uO = eio(cl((tl - tAm) / 0.75));
  const P = pose(V(RU.x, RU.y + 0.5, RU.z), lerp(66, 32, uO) * RAD, lerp(3, 16, uO) * RAD, lerp(86, 78, uO) * Math.exp(-0.012 * tl), 36);
  poner(S, P);
  // el papel tapa la foto en «tío»; las líneas se dibujan encima, pieza a pieza
  const kP = sm(tl, tTio, tTio + 0.45);
  if (kP < 1) mundo(S, T, 'nublado', { ang, rocio: 0.0004, porTipo: [0.3, 0.6, 0.6, 0, 0.5] });
  PAPEL.visible = kP > 0; PAPEL.material.uniforms.uOp.value = kP; PAPEL.material.uniforms.uPx.value = S.renderer.getPixelRatio();
  BP.visible = tl > tTio - 0.05;
  BP.position.set(RU.x, RU.y, RU.z); BP.userData.gira.rotation.x = ang;
  const [mat, matF] = BP.userData.mats; resolucionLineas(S, [[mat, 1.7], [matF, 1.2]]);
  const ex = eo(cl((tl - tAm) / 0.5));
  PIEZA_ORDEN.forEach((n, i) => {
    const L = BP.userData.piezas[n];
    const dib = cl((tl - tTio - i * 0.06) / 0.5);                     // se dibuja (el trazo avanza)
    L.geometry.instanceCount = Math.max(0, Math.round(L.userData.n * eio(dib)));
    L.visible = dib > 0;
    const vuelve = eo(cl((tl - tCo - i * 0.06) / 0.32));              // en «construirla»: vuelve a su sitio, una tras otra
    const d = DESPIECE[n], k = ex * (1 - vuelve);
    L.position.set(d[0] * k, d[1] * k, d[2] * k);
  });
  mat.opacity = 0.92; matF.opacity = 0.75 * (1 - 0.5 * ex * (1 - eo(cl((tl - tCo - 0.5) / 0.4))));
  return { entorno: 'nublado', entornoOpc: { int: 1.0, rot: 0 } };
}
// 3 · «Tesla escribió: “Treinta años después, vi mis ideas hechas realidad en el Niágara”.»
const ROT_ALBA = { v: null }, ROT_T = 0.9 + Math.PI / 2;   // la turbina, con la entrada del agua hacia atrás
function planoSueno(S, tl, m, dur) {
  const tTr = m.treinta ?? 1.36, tId = m.ideas ?? 3.17, tRe = m.realidad ?? 3.97, tNi = m.niagara ?? 4.61;
  const T = 40 + tl;
  // la luz del amanecer: el sol del HDRI en una luz propia sin sombras (el entorno, con sol: 0)
  luzEntorno(S, 'alba', { sol: 0 });
  const e = S.entorno('alba', { sol: 0 });
  if (e && ROT_ALBA.v === null) { const az0 = Math.atan2(e.dir.x, e.dir.z); ROT_ALBA.v = 78 * RAD - az0; }
  const rot = ROT_ALBA.v || 0;
  // cámara: baja sobre el río, a ≈ 250 m de la cortina; se acerca despacio
  const P = pose(V(RU.x + 4, 20, -120), 9 * RAD, -2.8 * RAD, 255 - 2.2 * tl, 40);
  const c = aCam(P); camara(S, c.p, c.m, c.fov);
  S.cam.updateMatrixWorld();
  mundo(S, T, 'alba', { sinRueda: true, porTipo: [1, 1, 0, 0.6, 1] });
  if (e) {
    const d = e.dir.clone().applyAxisAngle(V(0, 1, 0), rot);
    LUZ.visible = true; LUZ.color.copy(e.sol.color); LUZ.intensity = (e.sol.userData.i0 ?? e.sol.intensity) * 0.9;
    LUZ.target.position.set(RU.x, 20, RU.z); LUZ.position.copy(LUZ.target.position).addScaledVector(d, 200);
    U.uLbSol.value.copy(LUZ.color).multiplyScalar(LUZ.intensity); U.uLbSolDir.value.copy(d).normalize();
  }
  // marco fijo de la cámara al empezar (para colocar en el mundo la frase, la rueda soñada y la turbina)
  const c0 = aCam(pose(V(RU.x + 4, 20, -120), 9 * RAD, -2.8 * RAD, 255, 40));
  const f0 = c0.m.clone().sub(c0.p).normalize(), r0 = new THREE.Vector3().crossVectors(f0, V(0, 1, 0)).normalize(), u0 = new THREE.Vector3().crossVectors(r0, f0);
  const enCam = (d, x, y) => c0.p.clone().addScaledVector(f0, d).addScaledVector(r0, x).addScaledVector(u0, y);
  // LA FRASE, palabra a palabra con la voz, arriba (en el cielo, sobre la catarata)
  const tw = [tTr, tTr + 0.47, tTr + 0.79, tId - 0.32, tId - 0.16, tId, tId + 0.4, tRe, tNi - 0.24, tNi - 0.16, tNi];
  citaPintar(tw.map(t => sm(tl, t - 0.05, t + 0.2)));
  const dC = 170, hC = 2 * dC * Math.tan(20 * RAD);
  CITA.m.visible = tl > tTr - 0.1; CITA.m.position.copy(enCam(dC, 0, hC * 0.29)); CITA.m.quaternion.copy(S.cam.quaternion);
  CITA.m.scale.setScalar(hC * 0.5625 * 0.9);
  // LA RUEDA SOÑADA: aparece en «ideas» (líneas), en «realidad» se tumba, encoge y vuela a la turbina, que se hace de verdad
  const fC = c.m.clone().sub(c.p).normalize(), rC = new THREE.Vector3().crossVectors(fC, V(0, 1, 0)).normalize(), uC = new THREE.Vector3().crossVectors(rC, fC);
  if (!TURB.userData.caja) {   // tamaño de la turbina (girada como se ve) para encuadrarla
    TURB.position.set(0, 0, 0); TURB.rotation.set(0, ROT_T, 0); TURB.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(TURB), cB = b.getCenter(new THREE.Vector3()), sB = b.getSize(new THREE.Vector3());
    TURB.userData.caja = { cB, sB, d: Math.min(40, Math.max(6, Math.max(sB.y / 0.34, Math.max(sB.x, sB.z) / 0.34 / 0.5625) / (2 * Math.tan(20 * RAD)))) };
  }
  const CJ = TURB.userData.caja, dT = CJ.d * 0.6;
  const pT = c.p.clone().addScaledVector(fC, dT).addScaledVector(uC, -0.08 * dT * 2 * Math.tan(20 * RAD)), pG = enCam(82, 0, 1.5);
  const kA = sm(tl, tId - 0.05, tId + 0.45), kR = eio(cl((tl - tRe + 0.05) / 0.62));
  GH.visible = kA > 0 && kR < 0.999;
  if (GH.visible) {
    GH.position.copy(pG).lerp(pT, kR); GH.scale.setScalar(lerp(1, 0.098, kR));
    GH.rotation.set(0, lerp(1.05, 0, kR), kR * Math.PI / 2); GH.userData.gira.rotation.x = -RU.w * 1.6 * T;
    const mg = GH.userData.mat; resolucionLineas(S, [[mg, lerp(1.4, 1.1, kR)]]); mg.opacity = 0.62 * kA * (1 - sm(kR, 0.55, 1));
  }
  const kT = cl((tl - tRe - 0.18) / 0.55);
  TURB.visible = kT > 0;
  if (TURB.visible) {
    TURB.position.copy(pT).sub(CJ.cB); TURB.rotation.set(0, ROT_T, 0); TURB.updateMatrixWorld();
    TURB.userData.girar && TURB.userData.girar(T * 1.4);
    CLIP.constant = pT.y - CJ.sB.y / 2 - 0.1 + (CJ.sB.y + 0.2) * eio(kT);   // se hace de abajo arriba
  }
  const fu = sm(tl, 0, 0.4);    // entra desde lo oscuro (sale de la noche de Buffalo)
  return { entorno: 'alba', entornoOpc: { sol: 0, rot, int: 1.0, fondoInt: 1.0 }, exposicion: 1.15 * fu };
}
// 4 · «Mándaselo a quien todavía tiene un sueño de niño.» — se aleja desde el cubo de la rueda hasta el primer fotograma (bucle)
function planoFinal(S, tl, m, dur) {
  luzEntorno(S, 'nublado');
  const T = tl - dur;
  const t0 = m.mandaselo ?? 0.15, tN = m.nino ?? 2.21;
  const P0 = pose(V(RU.x + RU.A, RU.y, RU.z + 0.4), 54 * RAD, 3 * RAD, 11.5, 44);
  const u = eio(cl((tl - t0) / (tN + 0.35 - t0)));
  poner(S, mezcla(P0, poseRueda(T), u));
  mundo(S, T, 'nublado', { rocio: 0.0005, porTipo: [0.6, 1, 0.7, 0.25] });
  return { entorno: 'nublado', entornoOpc: { int: 1.0, rot: 0 }, exposicion: 0.95 };
}
