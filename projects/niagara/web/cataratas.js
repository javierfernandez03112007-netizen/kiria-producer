// «La central del Niágara»: LAS CATARATAS (la de Herradura) y LA RUEDA GIGANTE que imaginó Tesla de niño.
// Planos: «rueda» (el PRIMER FOTOGRAMA: la rueda de madera y hierro, del tamaño de un edificio, girando bajo la cortina de agua entre la
// niebla; en «cataratas» la cámara se aparta y se ve la catarata entera con la rueda debajo, diminuta), «plano» (la rueda se para y se
// vuelve un plano de ingeniería de líneas blancas; en «construirla» se arma pieza a pieza), «sueno» (las cataratas al amanecer: la rueda
// soñada, de líneas, se convierte en la turbina de 1895 de central.js; la frase de Tesla escrita junto a la catarata) y «final» (la cámara
// se aleja desde el cubo de la rueda hasta el encuadre del primer fotograma: el vídeo hace bucle).
// Ejes: y arriba; el río de abajo en y = 0 y baja hacia +z; la cresta de la herradura (a H m) se abre hacia +z; la cámara del plano
// general mira río arriba (hacia −z). Metros. El agua: la lámina que cae es una malla en (s, τ) (s = metros a lo largo de la cresta,
// τ = segundos de caída) y el sombreador mueve sus rayas con el agua (coordenada τ − t), así que se estiran al acelerar, como de verdad.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { torno, cl, sm, eo, eio, lerp, rnd, camara } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const G9 = 9.81;
const H = 51.5;                  // la cresta, sobre el río de abajo
const LAMINA = 0.6;              // el agua por encima del borde de roca
const K_AIRE = 0.32;             // el aire frena la lámina que cae (1/s)
const TAU_FONDO = Math.sqrt(2 * (H + LAMINA) / G9);   // segundos de caída hasta el río de abajo (≈ 3,3)
// LA RUEDA: radio exterior, radio del fondo de los cangilones, medio ancho (entre las coronas), cangilones, radios por lado, giro (rad/s)
const RU = { R: 13.5, r0: 11.0, A: 3.2, NB: 60, NR: 16, w: 0.27, x: 0, y: 9.5, z: 0 };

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
function dataTex(w, h, f, o = {}) {   // f(i) → [r, g, b, a] (0–1); textura RGBA8 que se repite, con mipmaps
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const v = f(i); d[i * 4] = cl(v[0]) * 255; d[i * 4 + 1] = cl(v[1]) * 255; d[i * 4 + 2] = cl(v[2]) * 255; d[i * 4 + 3] = cl(v[3] ?? 1) * 255; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = o.mip !== false; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------ uniformes compartidos (agua, niebla del aire)
const U = {
  uT: { value: 0 },                                  // tiempo del agua (s)
  tR: { value: null },                               // ruido: R rayas finas, G rayas anchas, B grumos, A fino
  tCampo: { value: null }, uCampo: { value: new THREE.Vector4(-280, -200, 560, 350) },   // campo del río de abajo (dirección y distancia a la cortina)
  uNieblaCol: { value: new THREE.Color(0.6, 0.62, 0.64) }, uNieblaDen: { value: 0.0003 }, uNieblaH: { value: 260 },
  uRocioC: { value: V(0, 0, -110) }, uRocioR: { value: V(240, 75, 170) }, uRocioDen: { value: 0.004 },
  uVerde: { value: 1 },
};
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
    f = f.replace('#include <common>', '#include <common>\nvarying vec3 vHzW;\n' + NIEBLA_GLSL + (o.fDecl || ''));
    if (o.fMap) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + o.fMap);
    if (o.fRough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.fRough);
    if (o.fNormal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.fNormal);
    if (o.fEmis) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.fEmis);
    f = f.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (o.fFin || '') + '\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uNieblaCol, nieblaDe(vHzW));');
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'cataratas_' + clave;
  return m;
}

// ------------------------------------------------------------------ texturas procedurales (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  const N = 512;
  const a = ruidoA(N, N, 32, 4, 4, 1, 0.55), b = ruidoA(N, N, 12, 3, 4, 2, 0.6), c = ruidoA(N, N, 8, 8, 5, 3, 0.55), d = ruidoA(N, N, 32, 32, 3, 4, 0.5);
  TX.ruido = dataTex(N, N, i => [a[i], b[i], c[i], d[i]]);
  // bocanadas de niebla (atlas 2 × 2): A = densidad, R = luz que le llega desde arriba (lo de abajo de cada nube, más oscuro)
  { const T = 256, W = 512, D = new Float32Array(W * W * 2);
    for (let tile = 0; tile < 4; tile++) {
      const f = ruidoA(T, T, 4, 4, 5, 20 + tile, 0.58), g = ruidoA(T, T, 3, 3, 2, 40 + tile, 0.5), den = new Float32Array(T * T);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const dx = (x + 0.5) / T * 2 - 1, dy = (y + 0.5) / T * 2 - 1, r = Math.hypot(dx, dy) / (0.62 + 0.38 * g[y * T + x]);
        den[y * T + x] = cl((sm(1 - r, 0.0, 0.6) * (0.2 + 1.0 * f[y * T + x]) * 1.35 - 0.12) * 1.2);
      }
      const ox = (tile % 2) * T, oy = Math.floor(tile / 2) * T;
      for (let x = 0; x < T; x++) { let acc = 0; for (let y = T - 1; y >= 0; y--) { acc += den[y * T + x] * 0.035; const i = (oy + y) * W + ox + x; D[i * 2] = Math.exp(-acc * 1.3); D[i * 2 + 1] = den[y * T + x]; } }
    }
    TX.nube = dataTex(W, W, i => [D[i * 2], D[i * 2], D[i * 2], D[i * 2 + 1]]);
    TX.nube.wrapS = TX.nube.wrapT = THREE.ClampToEdgeWrapping; }
  return TX;
}

// ------------------------------------------------------------------ LA CRESTA (la herradura) y el contorno del cañón
const CR = {};    // muestras de la cresta: p (x, 0, z), t, n (hacia el cañón), s (m), v0 (m/s en el borde), gr (grosor del agua, 0–1), base (pie de la cortina)
function caida(v0, tau) {   // la lámina que cae: [desplazamiento horizontal desde el borde, altura]
  const drop = 0.5 * G9 * tau * tau;
  return [v0 * (1 - Math.exp(-K_AIRE * tau)) / K_AIRE + 0.05 * drop, H + LAMINA - drop];
}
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
  // la rueda: bajo el centro de la herradura (donde el agua es más gruesa y verde), algo por delante de la cortina
  const pc = CR.p[iC], nc = CR.n[iC], v0 = CR.v0[iC];
  // altura del canto de arriba de la rueda → dónde está la cortina a esa altura
  const yTop = RU.y + RU.R, tauTop = Math.sqrt(2 * (H + LAMINA - yTop) / G9), offTop = caida(v0, tauTop)[0];
  const zC = pc.z + nc.z * offTop;
  RU.x = pc.x; RU.z = zC + RU.R * Math.sin(0.42);   // la cortina golpea los cangilones de arriba, un poco por detrás de lo más alto
  RU.zCortina = zC;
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
function esRio(x, z) { if (z > 85) return 0; return sm(x - orillaL(z), -8, 8) * sm(orillaR(z) - x, -8, 8) * sm(85 - z, 0, 25); }

// ------------------------------------------------------------------ MATERIALES DEL AGUA
// la LÁMINA (la cortina y el río de arriba, la misma malla en (s, τ)): verde oscura donde es gruesa y lisa, rayas que se mueven con el
// agua, blanca y mate donde se rompe; abajo, toda espuma
const AGUA_DECL_V = 'attribute vec3 aAgua; attribute vec3 aTan; varying vec3 vAgua; varying vec3 vTanV; uniform sampler2D tR; uniform float uT;';
const AGUA_DECL_F = `varying vec3 vAgua; varying vec3 vTanV; uniform sampler2D tR; uniform float uT, uVerde;
  float gEsp, gSt, gA1b, gA2b;`;
function matLamina() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.0 });
  return parche(m, 'lamina', {
    vDecl: AGUA_DECL_V,
    vBegin: `vAgua = aAgua; vTanV = normalize(normalMatrix * aTan);
      { float tau = aAgua.y, tt = tau - uT;
        float amp = 0.08 + 1.1 * smoothstep(0.35, 2.6, tau);           // la lámina se abomba y se agrieta al caer
        float b = textureLod(tR, vec2(aAgua.x / 34.0, tt / 2.4), 0.0).b - 0.5, b2 = textureLod(tR, vec2(aAgua.x / 13.0 + 0.3, tt / 1.1), 0.0).b - 0.5;
        if (tau > 0.0) transformed += objectNormal * (b * 1.6 + b2 * 0.7) * amp; }`,
    fDecl: AGUA_DECL_F,
    fMap: `{ float s = vAgua.x, tau = vAgua.y, gr = vAgua.z, tt = tau - uT;
        vec4 a1 = texture2D(tR, vec2(s / 31.0, tt / 3.4));
        vec4 a2 = texture2D(tR, vec2(s / 9.0 + a1.b * 0.25, tt / 1.25));
        vec4 a3 = texture2D(tR, vec2(s / 2.7 + a2.b * 0.18, tt / 0.48));
        float st = a1.r * 0.45 + a2.r * 0.35 + a3.r * 0.2;                  // rayas que bajan con el agua
        float col = texture2D(tR, vec2(s / 150.0, 0.31 + tt / 60.0)).g;     // columnas más blancas y más verdes a lo largo de la cresta
        float rio = step(tau, 0.0);
        float aer = tau * mix(1.7, 0.78, gr) - 0.18 + (st - 0.5) * 1.5 + (col - 0.5) * 0.8;
        // río de arriba: rápidos (olas quietas sobre el lecho, con espuma) lejos del borde; liso y rápido junto a él
        float q = -tau * mix(4.5, 8.7, gr);
        float olas = texture2D(tR, vec2(s / 23.0, q / 41.0)).b * 0.6 + texture2D(tR, vec2(s / 7.0, q / 13.0)).b * 0.4;
        float aerR = smoothstep(70.0, 260.0, q) * 0.75 + (olas - 0.55) * 1.6 * smoothstep(40.0, 200.0, q) + (st - 0.5) * 0.9 - 0.25;
        aer = mix(aer, aerR, rio);
        float esp = smoothstep(0.05, 0.8, aer);
        esp = max(esp, smoothstep(1.1, 2.3, tau));                          // abajo, todo espuma
        vec3 verde = vec3(0.010, 0.052, 0.040) * uVerde, lechoso = vec3(0.17, 0.27, 0.24), blanco = vec3(0.80, 0.82, 0.82);
        vec3 c = mix(verde, lechoso, smoothstep(0.0, 0.5, esp));
        c = mix(c, blanco, smoothstep(0.35, 1.0, esp));
        float gru = a3.b * 0.55 + a2.b * 0.45;
        c *= mix(1.0, 0.72 + 0.42 * gru, esp);                               // grumos de la espuma
        c *= mix(1.0, 0.82 + 0.3 * st, (1.0 - esp) * (1.0 - rio));           // rayas claras en el agua lisa
        diffuseColor.rgb = c;
        gEsp = esp; gSt = st; gA1b = a1.b; gA2b = a2.b; }`,
    fRough: 'roughnessFactor = mix(0.07, 0.95, gEsp);',
    fNormal: `{ float s = vAgua.x, tt = vAgua.y - uT;
        float st2 = texture2D(tR, vec2(s / 31.0 + 0.012, tt / 3.4)).r * 0.45 + texture2D(tR, vec2((s + 0.25) / 9.0 + gA1b * 0.25, tt / 1.25)).r * 0.35 + texture2D(tR, vec2((s + 0.25) / 2.7 + gA2b * 0.18, tt / 0.48)).r * 0.2;
        float gs = (st2 - gSt) * 4.0;
        normal = normalize(normal + vTanV * gs * mix(1.2, 0.35, gEsp)); }`,
  });
}
// EL RÍO DE ABAJO: la poza hierve de espuma junto a la cortina; río abajo, agua verde oscura con manchas y regueros de espuma que se van
const RIO_DECL = `uniform sampler2D tR, tCampo; uniform float uT; uniform vec4 uCampo;
  vec4 campoEn(vec2 p) { vec2 u = (p - uCampo.xy) / uCampo.zw; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return vec4(0.5, 1.0, 1.0, 0.0); return texture2D(tCampo, u); }
  float espumaEn(vec2 p, vec2 flujo, float vel, float esc, float t) {      // ruido que corre con el agua (dos fases, sin estirarse)
    float T = 5.0, f0 = fract(t / T), f1 = fract(t / T + 0.5), w0 = 1.0 - abs(2.0 * f0 - 1.0);
    float n0 = texture2D(tR, (p - flujo * vel * f0 * T) / esc).b, n1 = texture2D(tR, (p - flujo * vel * f1 * T) / esc + vec2(0.37, 0.61)).b;
    return mix(n1, n0, w0);
  }`;
function matRio() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, envMapIntensity: 1.0 });
  return parche(m, 'rio', {
    vDecl: RIO_DECL + 'varying vec3 vRio;',
    vBegin: `{ vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz; vec4 F = textureLod(tCampo, clamp((wp.xz - uCampo.xy) / uCampo.zw, 0.0, 1.0), 0.0);
        float q = F.b * 200.0 - 20.0; vec2 fl = normalize(mix(F.rg * 2.0 - 1.0, vec2(0.0, 1.0), smoothstep(15.0, 90.0, q)) + 1e-4);
        float amp = 1.3 * (1.0 - smoothstep(4.0, 55.0, q));
        float T = 4.0, f0 = fract(uT / T), f1 = fract(uT / T + 0.5), w0 = 1.0 - abs(2.0 * f0 - 1.0);
        float h0 = textureLod(tR, (wp.xz - fl * 5.0 * f0 * T) / 46.0, 0.0).b, h1 = textureLod(tR, (wp.xz - fl * 5.0 * f1 * T) / 46.0 + vec2(0.37, 0.61), 0.0).b;
        transformed.y += (mix(h1, h0, w0) - 0.45) * amp * 2.0; vRio = wp; }`,
    fDecl: RIO_DECL + 'varying vec3 vRio; float gEspR; vec2 gFl; float gVel;',
    fMap: `{ vec2 p = vHzW.xz; vec4 F = campoEn(p); float q = F.b * 200.0 - 20.0;
        vec2 fl = normalize(mix(F.rg * 2.0 - 1.0, vec2(0.0, 1.0), smoothstep(15.0, 90.0, q)) + 1e-4);
        float vel = mix(6.0, 1.8, smoothstep(0.0, 140.0, q));
        float n = espumaEn(p, fl, vel, 31.0, uT) * 0.6 + espumaEn(p * 1.0, fl, vel, 9.0, uT) * 0.4;
        float cub = mix(0.97, 0.42, smoothstep(5.0, 70.0, q));             // cuánta espuma: junto a la cortina, toda
        cub = mix(cub, 0.18, smoothstep(90.0, 260.0, q));
        // río abajo: regueros largos de espuma a lo largo de la corriente (+z)
        float reg = texture2D(tR, vec2(p.x / 60.0, (p.y - uT * 2.2) / 420.0)).g;
        float e = smoothstep(1.0 - cub - 0.12, 1.0 - cub + 0.18, n + (reg - 0.5) * 0.35 * smoothstep(60.0, 200.0, q));
        vec3 agua = vec3(0.012, 0.040, 0.036), blanco = vec3(0.74, 0.77, 0.77);
        diffuseColor.rgb = mix(agua, blanco * (0.82 + 0.25 * n), e);
        gEspR = e; gFl = fl; gVel = vel; }`,
    fRough: 'roughnessFactor = mix(0.12, 0.95, gEspR);',
    fNormal: `{ vec2 p = vHzW.xz; float h = espumaEn(p, gFl, gVel, 5.0, uT), hx = espumaEn(p + vec2(0.4, 0.0), gFl, gVel, 5.0, uT), hz = espumaEn(p + vec2(0.0, 0.4), gFl, gVel, 5.0, uT);
        vec3 nw = normalize(vec3(-(hx - h) * 1.6, 1.0, -(hz - h) * 1.6));
        normal = normalize(mix(normal, (viewMatrix * vec4(nw, 0.0)).xyz, 0.8)); }`,
  });
}

// ------------------------------------------------------------------ GEOMETRÍA DE LAS CATARATAS
// la lámina: (s, τ); τ < 0 = el río de arriba (q = −τ·v0 metros río arriba del borde), τ ≥ 0 = la caída
function geoLamina() {
  const TAU = [];
  const QS = [7500, 6000, 4800, 3800, 3000, 2400, 1900, 1500, 1200, 950, 750, 580, 450, 350, 270, 210, 160, 120, 90, 65, 45, 30, 18, 10, 5, 2];
  const NT = 60;
  const P = [], A = [], T = [], I = [];
  const filas = QS.length + NT + 1;
  for (let i = 0; i < CR.N; i++) {
    const p = CR.p[i], n = CR.n[i], v0 = CR.v0[i];
    for (const q of QS) { const tau = -q / v0; P.push(p.x - n.x * q, yAguaArriba(q), p.z - n.z * q); A.push(CR.s[i], tau, CR.gr[i]); T.push(CR.t[i].x, 0, CR.t[i].z); }
    for (let j = 0; j <= NT; j++) {
      const tau = (TAU_FONDO + 0.5) * Math.pow(j / NT, 1.55), [off, y] = caida(v0, tau);
      P.push(p.x + n.x * off, y, p.z + n.z * off); A.push(CR.s[i], tau, CR.gr[i]); T.push(CR.t[i].x, 0, CR.t[i].z);
    }
  }
  for (let i = 0; i < CR.N - 1; i++) for (let j = 0; j < filas - 1; j++) { const a = i * filas + j, b = (i + 1) * filas + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAgua', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(T, 3));
  g.setIndex(I); g.computeVertexNormals();
  // las normales deben mirar hacia fuera (arriba en el río, hacia el cañón en la caída)
  { const nn = g.attributes.normal; let sy = 0; for (let i = 0; i < CR.N; i++) sy += nn.getY(i * filas + 3); if (sy < 0) { g.index.array.reverse(); g.computeVertexNormals(); } }
  return g;
}
// campo del río de abajo (textura): RG = dirección del agua que sale de la cortina, B = distancia a la cortina (q, −20 … 180 m)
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
  const t = dataTex(NX, NZ, i => [out[i * 3] * 0.5 + 0.5, out[i * 3 + 1] * 0.5 + 0.5, (out[i * 3 + 2] + 20) / 200, 1], { clamp: true, mip: false });
  return t;
}
// paredes del cañón (y la roca bajo la cresta, socavada, detrás de la cortina): perfil por cada punto del contorno
function geoParedes() {
  const borde = [[0, 0], [0.4, -1.5], [0.9, -9], [1.6, -20], [2.6, -30], [6, 18], [14, 9], [24, 2], [34, -3]];     // y < 0: relativo a la cima
  const cresta = [[0, H - 0.9], [-1.0, H - 3], [-2.5, H - 9], [-4.5, H - 20], [-6.5, 24], [-8, 14], [-8.5, 6], [-8, 1], [-7, -3]];
  const M = borde.length, P = [], UV = [], I = [];
  for (let k = 0; k < BO.N; k++) {
    const p = BO.p[k], n = BO.n[k], top = alturaBorde(k);
    const wC = sm(k, BO.k0 - 6, BO.k0 + 6) * (1 - sm(k, BO.k1 - 6, BO.k1 + 6));   // 1 bajo la cresta
    for (let j = 0; j < M; j++) {
      const ob = borde[j][0], yb = borde[j][1] < 0 && j < 5 ? top + borde[j][1] : borde[j][1];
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
function geoMeseta() {
  const QS = [0, 1.5, 4, 8, 14, 22, 32, 45, 62, 85, 115, 155, 210, 280, 370, 490, 650, 860, 1150, 1550, 2100, 2900, 4000, 5500, 7500, 11000, 17000, 30000];
  const M = QS.length, P = [], C = [], I = [];
  for (let k = 0; k < BO.N; k++) {
    const p = BO.p[k], n = BO.n[k], top = alturaBorde(k);
    const fan = sm(k, BO.k0 - 20, BO.k0 + 2) * (1 - sm(k, BO.k1 - 2, BO.k1 + 20));
    for (let j = 0; j < M; j++) {
      const q = QS[j], x = p.x - n.x * q, z = p.z - n.z * q;
      const r = esRio(x, z) * (k >= BO.k0 && k <= BO.k1 ? 1 : sm(q, 2, 30));
      const yA = yAguaArriba(fan > 0 ? q : 0);
      let y = top + (fbm(x / 520, z / 520, 4, 3) - 0.5) * 10 * sm(q, 20, 400) + fan * Math.max(0, yA + 4.5 - top);
      y = lerp(y, yA - 2.5, r);
      if (j === 0 && r < 0.5) y = top;
      P.push(x, y, z);
      // color: bosque oscuro, praderas y claros; roca junto al borde
      const f = fbm(x / 90, z / 90, 4, 21), g = fbm(x / 700, z / 700, 3, 23);
      const bosque = sm(f + (g - 0.5) * 0.6, 0.42, 0.6);
      let c = [lerp(0.055, 0.032, bosque), lerp(0.070, 0.048, bosque), lerp(0.030, 0.022, bosque)];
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

// ------------------------------------------------------------------ NIEBLA: bocanadas mates (alfa normal, ordenadas de lejos a cerca)
const NUBES = [];          // { tipo, ... } se calculan en cada fotograma
let NUBE = null;
const NUBE_V = `attribute vec4 aNube; varying vec2 vUv; varying float vA, vTono; varying vec3 vPw; varying float vDc;
  void main() {
    float tile = aNube.y; vec2 off = vec2(mod(tile, 2.0), floor(tile / 2.0)) * 0.5;
    vUv = off + (uv * 0.98 + 0.01) * 0.5;
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vPw = wp.xyz; vA = aNube.x; vTono = aNube.z;
    vec4 mv = viewMatrix * wp; vDc = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const NUBE_F = `uniform sampler2D tNube, tCampo; uniform vec4 uCampo; uniform vec3 uLuz, uSombra; uniform float uCerca;
  varying vec2 vUv; varying float vA, vTono; varying vec3 vPw; varying float vDc;
  ${NIEBLA_GLSL}
  float qCortina(float y) { float drop = max(0.0, ${(H + LAMINA).toFixed(2)} - y), tau = sqrt(2.0 * drop / 9.81);
    return 7.0 * (1.0 - exp(-0.32 * tau)) / 0.32 + 0.05 * drop - ${(caida(7, TAU_FONDO)[0]).toFixed(3)}; }
  void main() {
    vec4 t = texture2D(tNube, vUv);
    float a = t.a * vA;
    a *= smoothstep(0.0, 4.0, vPw.y);                         // se funde con el agua, sin raya
    a *= smoothstep(uCerca * 0.25, uCerca, vDc);              // junto a la cámara se desvanece
    vec2 u = (vPw.xz - uCampo.xy) / uCampo.zw;
    if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0) { float q = texture2D(tCampo, u).b * 200.0 - 20.0; a *= smoothstep(-1.0, 7.0, q - qCortina(vPw.y)); }
    if (a < 0.003) discard;
    vec3 c = mix(uSombra, uLuz, clamp(t.r * 0.85 + 0.3 * vTono - 0.1, 0.0, 1.0));
    c = mix(c, uNieblaCol, nieblaDe(vPw) * 0.85);
    gl_FragColor = vec4(c, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const NNUBE = 420;
function crearNiebla(G) {
  const m = new THREE.ShaderMaterial({
    uniforms: { tNube: { value: TX.nube }, tCampo: U.tCampo, uCampo: U.uCampo, uLuz: { value: new THREE.Color(0.9, 0.92, 0.95) }, uSombra: { value: new THREE.Color(0.5, 0.53, 0.57) },
      uCerca: { value: 6 }, uNieblaCol: U.uNieblaCol, uNieblaDen: U.uNieblaDen, uNieblaH: U.uNieblaH, uRocioC: U.uRocioC, uRocioR: U.uRocioR, uRocioDen: U.uRocioDen },
    vertexShader: NUBE_V, fragmentShader: NUBE_F, transparent: true, depthWrite: false, depthTest: true,
  });
  const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('aNube', new THREE.InstancedBufferAttribute(new Float32Array(NNUBE * 4), 4));
  NUBE = new THREE.InstancedMesh(g, m, NNUBE); NUBE.instanceMatrix.setUsage(THREE.DynamicDrawUsage); NUBE.frustumCulled = false; NUBE.renderOrder = 10;
  G.add(NUBE);
  // las bocanadas: tipo 0 = la gran nube que sube del centro de la herradura; 1 = la niebla baja a lo largo de toda la cortina;
  // 2 = el agua pulverizada alrededor de la rueda; 3 = velos delante de la rueda
  let i = 0;
  const add = (tipo, n) => { for (let k = 0; k < n; k++, i++) NUBES.push({ tipo, i, a: rnd(i * 3.17 + 1), b: rnd(i * 5.91 + 2), c: rnd(i * 7.43 + 3), d: rnd(i * 2.71 + 4), e: rnd(i * 9.13 + 5) }); };
  add(0, 150); add(1, 170); add(2, 70); add(3, 30);
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _p3 = new THREE.Vector3();
const ORDEN = [];
function ponerNiebla(S, T, k = {}) {
  const cam = S.cam, cp = cam.position, dens = k.dens ?? 1;
  ORDEN.length = 0;
  for (const P of NUBES) {
    let x, y, z, tam, op, tono = 0.5;
    if (P.tipo === 0) {           // la gran nube: sale del pie de la cortina en el centro, sube, se abre y se va río abajo
      const L = 34, age = ((T + P.a * L) % L + L) % L, gen = Math.floor((T + P.a * L) / L), r2 = rnd(P.i * 1.3 + gen * 7.1);
      const i = Math.round(CR.iC + (r2 - 0.5) * CR.N * 0.42), b = CR.base[cl(i, 0, CR.N - 1)], n = CR.n[cl(i, 0, CR.N - 1)];
      const u = age / L, sube = 2.2 + 3.2 * P.b;
      x = b.x + n.x * (6 + age * 1.2) + (P.c - 0.5) * 30 * u; z = b.z + n.z * (6 + age * 1.2) + age * 1.3; y = 4 + sube * age * (1 - 0.35 * u);
      tam = 16 + 70 * Math.pow(u, 0.7) * (0.6 + 0.6 * P.d); op = 0.22 * sm(u, 0, 0.08) * (1 - sm(u, 0.45, 1)); tono = 0.4 + 0.6 * sm(y, 10, 120);
    } else if (P.tipo === 1) {    // niebla baja: a lo largo de toda la cortina, sube despacio y sale hacia el río
      const L = 16, age = ((T + P.a * L) % L + L) % L, gen = Math.floor((T + P.a * L) / L), r2 = rnd(P.i * 2.9 + gen * 3.7);
      const i = Math.floor(r2 * (CR.N - 1)), b = CR.base[i], n = CR.n[i], u = age / L;
      const sal = 2 + age * (0.9 + 0.8 * P.b);
      x = b.x + n.x * sal; z = b.z + n.z * sal; y = 2 + age * (0.7 + 0.9 * P.c);
      tam = 10 + 22 * u * (0.6 + 0.7 * P.d); op = 0.34 * sm(u, 0, 0.15) * (1 - sm(u, 0.55, 1)) * (0.5 + 0.8 * CR.gr[i]); tono = 0.3 + 0.5 * u;
    } else if (P.tipo === 2) {    // agua pulverizada alrededor de la rueda (donde la cortina la golpea y donde los cangilones entran en la poza)
      const L = 5, age = ((T + P.a * L) % L + L) % L, gen = Math.floor((T + P.a * L) / L), r2 = rnd(P.i * 4.1 + gen * 9.3), r3 = rnd(P.i * 6.7 + gen * 1.9), u = age / L;
      const arriba = r2 < 0.55;
      if (arriba) { x = RU.x + (r3 - 0.5) * (RU.A * 2 + 6); y = RU.y + RU.R - 1 + age * (1.5 + 2 * P.b); z = RU.zCortina + 2 + age * (2 + 2 * P.c); }
      else { x = RU.x + (r3 - 0.5) * (RU.A * 2 + 14); y = 1.5 + age * (1.2 + 1.5 * P.b); z = RU.z + (P.c - 0.3) * RU.R * 2.2 + age * 1.2; }
      tam = 4 + 11 * u * (0.5 + P.d); op = 0.42 * sm(u, 0, 0.12) * (1 - sm(u, 0.4, 1)); tono = arriba ? 0.75 : 0.45;
    } else {                      // velos delante: capas finas que cruzan despacio
      const L = 40, age = ((T + P.a * L) % L + L) % L, u = age / L;
      x = RU.x + (P.b - 0.5) * 120 + (u - 0.5) * 30; z = RU.z + 18 + P.c * 70; y = 2 + P.d * 18 + u * 6;
      tam = 26 + 30 * P.e; op = 0.10 * sm(u, 0, 0.2) * (1 - sm(u, 0.7, 1)); tono = 0.5;
    }
    op *= dens * (k.porTipo ? k.porTipo[P.tipo] : 1);
    if (op <= 0.002) continue;
    const d2 = (x - cp.x) ** 2 + (y - cp.y) ** 2 + (z - cp.z) ** 2;
    ORDEN.push({ P, x, y, z, tam, op, tono, d2 });
  }
  ORDEN.sort((a, b) => b.d2 - a.d2);
  const at = NUBE.geometry.attributes.aNube;
  for (let j = 0; j < NNUBE; j++) {
    const o = ORDEN[j];
    if (!o) { _m4.makeScale(0, 0, 0); NUBE.setMatrixAt(j, _m4); at.setXYZW(j, 0, 0, 0, 0); continue; }
    _q.copy(cam.quaternion); _s3.set(o.tam, o.tam, o.tam); _p3.set(o.x, o.y, o.z);
    _m4.compose(_p3, _q, _s3); NUBE.setMatrixAt(j, _m4); at.setXYZW(j, o.op, Math.floor(o.P.e * 4) % 4, o.tono, 0);
  }
  NUBE.instanceMatrix.needsUpdate = true; at.needsUpdate = true;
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
function aroHierro(r, x0, x1, grueso = 0.03, n = 256) {   // fleje de hierro alrededor (cara exterior a radio r)
  const g = torno([[r, x0], [r + grueso, x0 + 0.005], [r + grueso, x1 - 0.005], [r, x1]], n);
  g.rotateY(Math.PI / 2); return g;   // el eje de torno (z) pasa a ser x
}
function crearRueda(S) {
  const Rw = RU.R, r0 = RU.r0, A = RU.A, G = new THREE.Group(), giro = new THREE.Group(); G.add(giro);
  const MAD = parche(S.R.pbr('madera', { rep: [1, 1], color: 0x8f8170, rough: 0.62, normal: 1.1 }), 'madera');
  const HIE = parche(S.R.pbr('hierro', { rep: [1, 1], color: 0x3c3a38, metal: 0.75, rough: 0.62, normal: 0.8 }), 'hierro');
  const PIE = parche(S.R.pbr('muro', { rep: [1, 1], color: 0x5a5854, rough: 0.82, normal: 1.2 }), 'pila');
  const mad = [], hie = [];
  // las dos coronas (laterales) con sus flejes
  for (const sg of [-1, 1]) {
    const xa = sg * A, xb = sg * (A + 0.2);
    mad.push(corona(r0 - 0.15, Rw, Math.min(xa, xb), Math.max(xa, xb), 16, 14));
    hie.push(aroHierro(Rw, Math.min(xa, xb) - 0.01, Math.max(xa, xb) + 0.01, 0.028), aroHierro(r0 - 0.15 - 0.03, Math.min(xa, xb) - 0.01, Math.max(xa, xb) + 0.01, 0.028));
    // cara de la corona: pernos (cabezas) en dos filas
    for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; for (const r of [r0 + 0.25, Rw - 0.25]) { const b = new THREE.CylinderGeometry(0.045, 0.05, 0.05, 6); b.rotateZ(Math.PI / 2); b.translate(sg * (A + 0.225), Math.cos(a) * r, Math.sin(a) * r); hie.push(b); } }
  }
  // el fondo (suela) de los cangilones: tablas a lo largo de x
  { const n = 120; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = r0 - 0.05;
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
      // abrazaderas de hierro en el arranque y junto a la corona
      for (const r of [rc + 0.5, r0 - 0.6]) { const b = new THREE.BoxGeometry(0.42, 0.06, 0.52); b.applyMatrix4(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, c, s), t).setPosition(xs, c * r, s * r)); hie.push(b); }
      const a2 = (k + 1.5) / NR * Math.PI * 2, rr = 6.6;
      mad.push(viga(V(xs, Math.cos(a) * rr, Math.sin(a) * rr), V(xs, Math.cos(a2) * rr, Math.sin(a2) * rr), 0.36, 0.26, V(1, 0, 0), k * 1.7));
      // tirante de hierro: del cubo de un lado a la corona del otro
      const q0 = V(xs, c * 1.6, s * 1.6), aq = a + Math.PI / NR, q1 = V(-sg * (A - 0.2), Math.cos(aq) * (r0 - 0.3), Math.sin(aq) * (r0 - 0.3));
      const dd = q1.clone().sub(q0), L = dd.length(), cy = new THREE.CylinderGeometry(0.04, 0.04, L, 8);
      cy.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dd.normalize())).setPosition(q0.clone().lerp(q1, 0.5))); hie.push(cy);
    }
  }
  // el cubo (hierro fundido) de cada lado, con sus pernos, y el eje
  for (const sg of [-1, 1]) {
    const g = torno([[0.5, -0.45], [2.15, -0.35], [2.25, -0.25], [2.25, 0.25], [2.15, 0.35], [0.5, 0.45]], 64); g.rotateY(Math.PI / 2); g.translate(sg * (A - 0.25), 0, 0); hie.push(g);
    for (let k = 0; k < NR; k++) { const a = (k + 0.5) / NR * Math.PI * 2; for (const dx of [-0.48, 0.48]) { const b = new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6); b.rotateZ(Math.PI / 2); b.translate(sg * (A - 0.25) + dx, Math.cos(a) * 1.75, Math.sin(a) * 1.75); hie.push(b); } }
  }
  const eje = torno([[0.0, -(A + 6.2)], [0.5, -(A + 6.2)], [0.55, -(A + 6.1)], [0.55, A + 6.1], [0.5, A + 6.2], [0.0, A + 6.2]], 48); eje.rotateY(Math.PI / 2);
  hie.push(eje);
  const mM = new THREE.Mesh(mergeGeometries(mad), MAD), mH = new THREE.Mesh(mergeGeometries(hie.map(g => { if (!g.attributes.uv) { const n = g.attributes.position.count; g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); } return g.index ? g : g; })), HIE);
  giro.add(mM, mH);
  // las pilas de piedra (fuera del giro) y los soportes del eje
  const fijo = new THREE.Group(); G.add(fijo);
  for (const sg of [-1, 1]) {
    const pb = new THREE.BoxGeometry(2.6, RU.y + 3 - 0.8, 7.5); S.R.uvMundo(pb, 2.5); pb.translate(sg * (A + 3.1), (RU.y + 3 - 0.8) / 2 - RU.y - 3, 0);
    fijo.add(new THREE.Mesh(pb, PIE));
    const so = new THREE.BoxGeometry(1.6, 1.1, 2.0); so.translate(sg * (A + 3.1), -0.85, 0); const ms = new THREE.Mesh(so, HIE); fijo.add(ms);
    const ta = torno([[0, -0.45], [0.95, -0.45], [0.95, 0.45], [0, 0.45]], 32); ta.rotateY(Math.PI / 2); ta.translate(sg * (A + 3.1), 0, 0); fijo.add(new THREE.Mesh(ta, HIE));
  }
  G.position.set(RU.x, RU.y, RU.z);
  return { G, giro, M: { MAD, HIE, PIE } };
}

// ------------------------------------------------------------------ BUILD
let G, W, RUE, LAM, RIOA, RIOB, PARED, MESETA, AGUA_M, CAM0 = null;
export async function build(S) {
  texturas(); U.tR.value = TX.ruido;
  prepararCresta(); prepararContorno();
  U.tCampo.value = campoRio();
  G = new THREE.Group(); S.scene.add(G);
  W = new THREE.Group(); G.add(W);    // el mundo de las cataratas (se oculta en el plano de ingeniería)
  // la lámina (río de arriba + caída)
  LAM = new THREE.Mesh(geoLamina(), matLamina()); W.add(LAM);
  // el río de abajo: cerca de la catarata, malla fina (se mueve la espuma); río abajo, una grande
  const mr = matRio();
  { const g = new THREE.PlaneGeometry(560, 350, 280, 175); g.rotateX(-Math.PI / 2); g.translate(0, 0, -25); RIOA = new THREE.Mesh(g, mr); W.add(RIOA); }
  { const g = new THREE.PlaneGeometry(900, 2400, 30, 80); g.rotateX(-Math.PI / 2); g.translate(0, -0.02, 150 + 1200); RIOB = new THREE.Mesh(g, mr); W.add(RIOB); }
  // paredes del cañón y meseta
  const roca = parche(S.R.pbr('roca', { rep: [1, 1], color: 0x8a8580, rough: 0.9, normal: 1.3 }), 'roca', {
    fMap: `{ float y = vHzW.y; float talud = smoothstep(26.0, 14.0, y); float hum = smoothstep(9.0, 0.0, y);
        float gris = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gris) * vec3(1.0, 0.97, 0.93), 0.55);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.06, 0.03), talud * 0.75);
        diffuseColor.rgb *= mix(1.0, 0.55, hum); }` });
  PARED = new THREE.Mesh(geoParedes(), roca); W.add(PARED);
  const tierra = parche(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }), 'meseta', {
    fDecl: 'uniform sampler2D tR;',
    fMap: `{ vec2 p = vHzW.xz; float n = texture2D(tR, p / 37.0).b * 0.6 + texture2D(tR, p / 9.0).a * 0.4; diffuseColor.rgb *= 0.65 + 0.7 * n; }` });
  MESETA = new THREE.Mesh(geoMeseta(), tierra); W.add(MESETA);
  // la rueda
  RUE = crearRueda(S); W.add(RUE.G);
  crearNiebla(W);
  // devuelve la cámara como la dejó main.js (near/far) después de pintar: lo último que se pinta
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, colorWrite: false }));
    m.renderOrder = 1e9; m.frustumCulled = false;
    m.onAfterRender = (r, sc, cam) => { if (CAM0 && (cam.near !== CAM0.near || cam.far !== CAM0.far)) { cam.near = CAM0.near; cam.far = CAM0.far; cam.updateProjectionMatrix(); } };
    G.add(m); }
  return { G };
}

// ------------------------------------------------------------------ PLANOS
function camaraLejos(S, near = 0.4, far = 40000) {
  if (!CAM0) CAM0 = { near: S.cam.near, far: S.cam.far };
  if (S.cam.near !== near || S.cam.far !== far) { S.cam.near = near; S.cam.far = far; S.cam.updateProjectionMatrix(); }
}
function poseRueda(T) {   // el encuadre del primer fotograma (y su deriva lenta): T = segundos desde el inicio del vídeo (negativo al final, bucle)
  const C = V(RU.x, RU.y, RU.z);
  const p = C.clone().add(V(31, -6.8, 47)).add(V(-0.9, 0.12, -1.6).multiplyScalar(T));
  const m = C.clone().add(V(-1.5, 9.5, -7)).add(V(0, 0.1, 0).multiplyScalar(T));
  return { p, m, fov: 50 };
}
function mundo(S, T, o = {}) {
  U.uT.value = T + 100;
  RUE.giro.rotation.x = -RU.w * T;
  W.visible = true;
  ponerNiebla(S, T + 100, o);
}
export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 4;
  camaraLejos(S);
  if (nombre === 'rueda') {
    const T = tl;
    const pa = poseRueda(T);
    camara(S, pa.p, pa.m, pa.fov);
    mundo(S, T);
    return { entorno: 'nublado', entornoOpc: { int: 1.0, rot: 0 } };
  }
  // vista general (laboratorio)
  mundo(S, tl);
  camara(S, V(60, 170, 700), V(0, 25, -60), 42);
  return { entorno: 'nublado', entornoOpc: { int: 1.0, rot: 0 } };
}
