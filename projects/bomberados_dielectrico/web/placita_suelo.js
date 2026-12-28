// EL SUELO DE LA PLACITA: losas de granito de 0,60 × 0,40 a matajunta (juntas en z múltiplo de 0,40), con su luz horneada. Lo usa placita.js.
//   cieloDe(THREE, E) → { viste(material Lambert, { … }), U }   la luz del cielo en 9 números (armónicos de la foto de luz.js) y su reflejo en una foto encogida: es lo que lo hace barato por píxel (copia adaptada de bomberados_cgp/calle_cielo.js)
//   matSuelo(THREE, C, tLuz) → MeshLambertMaterial; la uv no se usa: el dibujo sale de la (x, z) del mundo
import { cl, mx, sm, az, ar } from './placita_kit.js';
import { CIE, ROT } from './luz.js';

export function cieloDe(THREE, E) {
  const { data, width: W, height: H } = E.hdr.image, rot = ROT, k = CIE, c1 = Math.cos(rot), s1 = Math.sin(rot), T = 2 * Math.PI, sh = Array.from({ length: 9 }, () => new THREE.Vector3()), b = new Array(9), d = new THREE.Vector3(), p = 8;
  for (let y = p / 2; y < H; y += p) { const th = (0.5 - y / H) * Math.PI, dO = (T / W * p) * (Math.PI / H * p) * Math.cos(th) * k; for (let x = p / 2; x < W; x += p) { const ph = (x / W - 0.5) * T, i = (y * W + x) * 4, a = Math.cos(th) * Math.cos(ph), e = Math.cos(th) * Math.sin(ph); d.set(a * c1 + e * s1, Math.sin(th), -a * s1 + e * c1); THREE.SphericalHarmonics3.getBasisAt(d, b); for (let q = 0; q < 9; q++) { const w = b[q] * dO; sh[q].x += data[i] * w; sh[q].y += data[i + 1] * w; sh[q].z += data[i + 2] * w; } } }
  const w = 128, h = 64, D = new Float32Array(w * h * 4), px = W / w, py = H / h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = [0, 0, 0]; let n = 0; for (let j = -0.5; j < 1.5; j += 0.25) for (let i = -0.5; i < 1.5; i += 0.25) { const X = ((Math.floor((x + i) * px) % W) + W) % W, Y = Math.min(H - 1, Math.max(0, Math.floor((h - 1 - y + j) * py))), q = (Y * W + X) * 4; for (let c = 0; c < 3; c++) o[c] += data[q + c]; n++; } for (let c = 0; c < 3; c++) D[(y * w + x) * 4 + c] = o[c] / n * k; D[(y * w + x) * 4 + 3] = 1; }
  const tRef = new THREE.DataTexture(Uint16Array.from(D, v => THREE.DataUtils.toHalfFloat(Math.min(v, 60000))), w, h, THREE.RGBAFormat, THREE.HalfFloatType); tRef.wrapS = THREE.RepeatWrapping; tRef.minFilter = tRef.magFilter = THREE.LinearFilter; tRef.needsUpdate = true;
  const U = { uCie: { value: sh }, tRef: { value: tRef }, uRot: { value: new THREE.Vector2(Math.cos(-rot), Math.sin(-rot)) }, uVi: { value: 0 }, uT: { value: 0 } };
  const PARS = `uniform vec3 uCie[9]; uniform sampler2D tRef; uniform vec2 uRot; varying vec3 vMun; varying vec3 vNor;
    vec3 cieRef(vec3 r) { vec3 q = vec3(r.x * uRot.x + r.z * uRot.y, r.y, -r.x * uRot.y + r.z * uRot.x); return textureLod(tRef, vec2(atan(q.z, q.x) * 0.15915494 + 0.5, asin(clamp(q.y, -1.0, 1.0)) * 0.31830989 + 0.5), 0.0).rgb; }`;
  // o.color: después del color (cambia diffuseColor; puede declarar cosas) · o.nor: cambia la normal del mundo nM · o.oc: hay una variable «oc» que tapa el cielo · o.sol: expresión 0–1 que tapa el sol · o.luz: después de las luces
  const viste = (m, o = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, o.uni || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMun; varying vec3 vNor; uniform float uT, uVi; ${o.vpars || ''}`).replace('#include <project_vertex>', `
      vec4 wC = vec4(transformed, 1.0); vec3 nC = objectNormal;
      #ifdef USE_INSTANCING
        wC = instanceMatrix * wC; nC = mat3(instanceMatrix) * nC;
      #endif
      wC = modelMatrix * wC; nC = normalize(mat3(modelMatrix) * nC); ${o.vert || ''}
      vMun = wC.xyz; vNor = nC; vec4 mvPosition = viewMatrix * wC; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\n${o.pars || ''}`).replace('#include <color_fragment>', `#include <color_fragment>\n vec3 nM = normalize(vNor) * (gl_FrontFacing || ${o.dos ? 'true' : 'false'} ? 1.0 : -1.0); ${o.color || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${o.nor || ''} normal = normalize((viewMatrix * vec4(nM, 0.0)).xyz);`)
      .replace('#include <lights_fragment_maps>', `irradiance += max(vec3(0.0), shGetIrradianceAt(nM, uCie)) ${o.oc ? '* oc' : ''};`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n ${o.sol ? `reflectedLight.directDiffuse *= ${o.sol};` : ''} ${o.luz || ''}`);
    }; m.customProgramCacheKey = () => 'placita' + (o.clave || ''); return m; };
  const mira = (x, y, z) => { const l = Math.hypot(x, y, z), c = Math.cos(-rot), s = Math.sin(-rot), X = (x * c + z * s) / l, Z = (-x * s + z * c) / l, i = Math.floor((Math.atan2(Z, X) / T + 0.5) * w) % w, j = Math.min(h - 1, Math.floor((Math.asin(y / l) / Math.PI + 0.5) * h)), q = (j * w + i) * 4; return new THREE.Vector3(D[q], D[q + 1], D[q + 2]); };      // el color del cielo en una dirección
  return { viste, U, mira };
}

// ------------------------------------------------------------------ el dibujo de las losas: 6 × 10 = 60 distintas (≈ 550 px por metro), ya a matajunta: se repite cada 3,60 × 4,00 m, y lo rompen el tono de cada losa y las manchas grandes. Una sola consulta con texture2D: textureGrad cuesta aquí cinco veces más, más un grano fino para cuando la cámara está a ras de suelo
const N = 2048, LX = 6, LY = 10, LA = 0.6, LZ = 0.4;
function ruido(gx, gy, s, n = N) { const G = new Float32Array(gx * gy); for (let i = 0; i < gx * gy; i++) G[i] = az(s, i); const o = new Float32Array(n * n), I = new Int32Array(n), J = new Int32Array(n), F = new Float32Array(n); for (let x = 0; x < n; x++) { const u = x * gx / n, i = Math.floor(u), f = u - i; I[x] = i % gx; J[x] = (i + 1) % gx; F[x] = f * f * (3 - 2 * f); }
  for (let y = 0, k = 0; y < n; y++) { const v = y * gy / n, j = Math.floor(v), g = v - j, w = g * g * (3 - 2 * g), a = (j % gy) * gx, b = ((j + 1) % gy) * gx; for (let x = 0; x < n; x++, k++) { const f = F[x], p = G[a + I[x]], q = G[a + J[x]], r = G[b + I[x]], t = G[b + J[x]], m = p + (q - p) * f; o[k] = m + (r + (t - r) * f - m) * w; } } return o; }
const LUT = new Uint8Array(4097).map((_, i) => { const v = i / 4096; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }), s8 = v => LUT[cl(v) * 4096 | 0];
function losas(THREE) {
  const fi = ruido(1024, 1024, 3), g1 = ruido(450, 450, 5), g2 = ruido(110, 110, 7), g3 = ruido(30, 30, 9), al = new Float32Array(N * N), ti = new Float32Array(N * N), br = new Float32Array(N * N), he = new Float32Array(N * N);
  // granito abujardado: feldespato claro, cuarzo gris y mica negra
  for (let k = 0; k < N * N; k++) { const f = fi[k], a = g1[k], b = g2[k], c = g3[k], mica = sm(0.24, 0.12, f * 0.6 + a * 0.4), cua = sm(0.74, 0.86, a * 0.65 + f * 0.35); al[k] = 0.96 + (f - 0.5) * 0.30 + (a - 0.5) * 0.26 + (b - 0.5) * 0.16 + (c - 0.5) * 0.24 - mica * 0.42 + cua * 0.20; he[k] = (f - 0.5) * 0.55 + (a - 0.5) * 1.0 + (b - 0.5) * 0.9 + (c - 0.5) * 1.4 - mica * 0.4; br[k] = 0.45 + (c - 0.5) * 0.7 + (b - 0.5) * 0.3; }
  for (let j = 0; j < LY; j++) for (let i = 0; i < LX; i++) { const s = j * LX + i, x0 = Math.round(i * N / LX), x1 = Math.round((i + 1) * N / LX), y0 = Math.round(j * N / LY), y1 = Math.round((j + 1) * N / LY), w = x1 - x0, h = y1 - y0;
    const disco = (X, Y, r, fn) => { for (let y = Math.max(y0, Math.floor(Y - r)); y <= Math.min(y1 - 1, Y + r); y++) for (let x = Math.max(x0, Math.floor(X - r)); x <= Math.min(x1 - 1, X + r); x++) { const d = Math.hypot(x - X, y - Y); if (d < r) fn(y * N + x, d / r, x, y); } };
    const mord = [0, 1, 2, 3].map(q => (az(s, q, 41) < 0.13 ? ar(8, 26, s, q, 42) : 0)), seco = ar(0.6, 1.3, s, 61);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y0 + y) * N + x0 + x, on = (g1[k] - 0.5) * 2.0 + (g2[k] - 0.5) * 2.6, dx = Math.min(x + 0.5, w - x - 0.5), dy = Math.min(y + 0.5, h - y - 0.5), d = Math.min(dx, dy) + on * 0.34, q = (x < w / 2 ? 0 : 1) + (y < h / 2 ? 0 : 2), m = mord[q] ? sm(mord[q] + 5, mord[q] - 5, dx + dy + on * 3.5) : 0, ju = sm(3.0, 1.5, d), cn = sm(7, 2, d), ro = sm(30, 3, d) * (0.35 + 0.9 * g2[k]);
      al[k] *= 1 - 0.20 * ro * seco; al[k] = mx(al[k], 0.22 + 0.20 * fi[k], ju); al[k] = mx(al[k], 0.60 + 0.3 * g1[k], m); he[k] -= cn * 2.4 + ju * 5 + m * 6; br[k] = mx(br[k], 0.02, Math.max(ju, m, ro * 0.5)); ti[k] = ju * 0.65 * sm(0.42, 0.62, g3[k]); }
    if (az(s, 60) < 0.06) { let X = x0 + ar(0.2, 0.8, s, 62) * w, Y = y0, a = Math.PI / 2; for (let n = 0; n < 600; n++) { a += (az(s, n, 64) - 0.5) * 0.55; a = mx(a, Math.PI / 2 + ar(-0.6, 0.6, s, 63), 0.05); X += Math.cos(a) * 0.8; Y += Math.sin(a) * 0.8; if (X < x0 || X >= x1 || Y >= y1) break; disco(X, Y, 2.6, (k, d) => { al[k] = Math.min(al[k], mx(al[k], 0.26, 1 - d)); he[k] = Math.min(he[k], -3.5 * (1 - d)); br[k] *= d; }); } }
    // chicles aplastados, gotas de grasa, óxido
    const nc = az(s, 70) < 0.34 ? 1 + Math.floor(az(s, 71) * 2.2) : 0; for (let c = 0; c < nc; c++) { const X = x0 + ar(0.1, 0.9, s, c, 72) * w, Y = y0 + ar(0.1, 0.9, s, c, 73) * h, r = ar(5, 9, s, c, 74), e = ar(0.75, 1.2, s, c, 75), tono = ar(0.40, 0.62, s, c, 76), fa = az(s, c, 77) * 6; disco(X, Y, r * 1.5, (k, d, x, y) => { const v = Math.atan2(y - Y, x - X), R = 0.62 * (1 + 0.07 * Math.sin(v * 2 + fa) + 0.05 * Math.sin(v * 3 + fa * 2)) / Math.hypot(Math.cos(v) * e, Math.sin(v) / e), m = sm(R + 0.10, R - 0.10, d); al[k] = mx(al[k], tono + (fi[k] - 0.5) * 0.08, m * 0.92); he[k] = mx(he[k], 1.4 * (1 - d * d), m); br[k] = mx(br[k], 0.75, m); }); }
    if (az(s, 80) < 0.32) { const X = x0 + ar(0.2, 0.8, s, 81) * w, Y = y0 + ar(0.2, 0.8, s, 82) * h, r = ar(24, 90, s, 83), f = ar(0.10, 0.32, s, 84); disco(X, Y, r, (k, d) => { const m = sm(1, 0.5, d + (g3[k] - 0.5) * 0.9 + (g2[k] - 0.5) * 0.4); al[k] *= 1 - f * m; br[k] = Math.min(1, br[k] + 0.25 * m); }); }
  }
  // las filas impares, corridas media losa
  { const d = Math.round(N / LX / 2), f = new Float32Array(N); for (let y = 0; y < N; y++) { let j = 0; while (j < LY - 1 && y >= Math.round((j + 1) * N / LY)) j++; if (j & 1) for (const V of [al, ti, br, he]) { for (let x = 0; x < N; x++) f[(x + d) % N] = V[y * N + x]; V.set(f, y * N); } } }
  const A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4);
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const v = al[k], t = ti[k], c = g3[k] - 0.5, o = k * 4; A[o] = s8(0.330 * v * (1 + c * 0.05) * (1 - 0.35 * t)); A[o + 1] = s8(0.312 * v * (1 - 0.02 * t)); A[o + 2] = s8(0.284 * v * (1 - c * 0.07) * (1 - 0.6 * t)); A[o + 3] = cl(br[k]) * 255;
    const X = (x + 1) % N, x_ = (x + N - 1) % N, Y = ((y + 1) % N) * N, y_ = ((y + N - 1) % N) * N, nx = -(he[y * N + X] - he[y * N + x_]) * 0.17, nz = -(he[Y + x] - he[y_ + x]) * 0.17, l = Math.hypot(nx, nz, 1); B[o] = (nx / l * 0.5 + 0.5) * 255; B[o + 1] = (nz / l * 0.5 + 0.5) * 255; B[o + 2] = 255 * cl(1 + Math.min(0, he[k] + 1.2) * 0.16); B[o + 3] = 255; }
  const tx = (D, n, srgb, an) => { const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; };
  // grano fino: RG normal · B claro (0,30 m)
  const M = 512, a = ruido(256, 256, 31, M), b = ruido(97, 97, 33, M), c = ruido(41, 41, 35, M), F = new Uint8Array(M * M * 4), hh = k => a[k] * 0.45 + b[k] * 0.9 + c[k] * 1.1; for (let y = 0, k = 0; y < M; y++) for (let x = 0; x < M; x++, k++) { const nx = -(hh(y * M + (x + 1) % M) - hh(y * M + (x + M - 1) % M)) * 0.8, nz = -(hh(((y + 1) % M) * M + x) - hh(((y + M - 1) % M) * M + x)) * 0.8, l = Math.hypot(nx, nz, 1); F[k * 4] = (nx / l * 0.5 + 0.5) * 255; F[k * 4 + 1] = (nz / l * 0.5 + 0.5) * 255; F[k * 4 + 2] = 255 * cl(0.5 + (a[k] - 0.5) * 0.7 + (b[k] - 0.5) * 0.8 - sm(0.22, 0.10, b[k]) * 0.35); F[k * 4 + 3] = 255; }
  // aguas grandes: R manchas de humedad y pisadas · G suciedad fina · B zonas pulidas por el paso
  const P = 512, e1 = ruido(7, 7, 21, P), e2 = ruido(19, 19, 23, P), e3 = ruido(53, 53, 25, P), e4 = ruido(140, 140, 27, P), e5 = ruido(9, 9, 29, P), Q = new Uint8Array(P * P * 4); for (let k = 0; k < P * P; k++) { Q[k * 4] = 255 * cl(0.5 + (e1[k] - 0.5) * 0.9 + (e2[k] - 0.5) * 0.55 + (e3[k] - 0.5) * 0.3); Q[k * 4 + 1] = 255 * cl(e2[k] * 0.35 + e3[k] * 0.35 + e4[k] * 0.3); Q[k * 4 + 2] = 255 * cl(0.5 + (e5[k] - 0.5) * 1.1 + (e3[k] - 0.5) * 0.35); Q[k * 4 + 3] = 255; }
  return { col: tx(A, N, true, 16), nor: tx(B, N, false, 2), fino: tx(F, M, false, 2), aguas: tx(Q, P, false, 1) };
}
// tLuz: { t: textura (R cielo que llega · G sol que llega), x0, z0, w, d }
export function matSuelo(THREE, C, L) {
  const T = losas(THREE), m = new THREE.MeshLambertMaterial({ color: 0xffffff }), f = x => x.toFixed(4); m.name = 'suelo'; m.userData.fino = { value: T.fino };
  C.viste(m, { clave: 'Suelo', uni: { tLos: { value: T.col }, tLno: { value: T.nor }, tFin: { value: T.fino }, tAgu: { value: T.aguas }, tLuz: { value: L.t }, uHor: { value: C.mira(0.55, 0.30, -0.80) }, uCen: { value: C.mira(0.25, 0.85, -0.45) } }, oc: true, sol: 'solB', pars: 'uniform sampler2D tLos, tLno, tAgu, tFin, tLuz; uniform vec3 uHor, uCen; float gBri, solB; vec2 gN;',
    color: `
      vec2 pS = vMun.xz, uq = pS / vec2(${f(LA * LX)}, ${f(LZ * LY)}), w = pS / vec2(${f(LA)}, ${f(LZ)}); w.x -= 0.5 * mod(floor(w.y), 2.0); vec2 ce = floor(w); vec3 h = fract(vec3(ce.xyx) * vec3(0.1031, 0.1030, 0.0973)); h += dot(h, h.yxz + 33.33); h = fract((h.xxy + h.yzz) * h.zyx);
      float cam = distance(vMun, cameraPosition), ce_ = smoothstep(3.6, 0.7, cam);
      vec4 a = texture2D(tLos, uq), n4 = texture2D(tLno, uq), ag = texture2D(tAgu, pS / 9.7), lz = texture2D(tLuz, (pS - vec2(${f(L.x0)}, ${f(L.z0)})) / vec2(${f(L.w)}, ${f(L.d)}));
      float to = 0.90 + 0.17 * h.z; to *= h.z > 0.95 ? 1.10 : h.z < 0.06 ? 0.85 : 1.0; vec3 c = a.rgb * to * mix(vec3(0.97, 1.0, 1.04), vec3(1.04, 1.0, 0.94), fract(h.z * 9.0));        // cada losa, de su cantera
      gN = n4.rg * 2.0 - 1.0; if (ce_ > 0.0) { vec3 fi = texture2D(tFin, pS / 0.17).rgb; c *= 1.0 + (fi.b - 0.5) * 0.80 * ce_; gN += (fi.rg * 2.0 - 1.0) * 0.45 * ce_; }
      c *= mix(0.70, 1.10, smoothstep(0.18, 0.75, ag.r)) * mix(0.82, 1.10, ag.g);
      float pi = 1.0 - smoothstep(0.35, 0.95, lz.r); c *= mix(vec3(1.0), vec3(0.62, 0.60, 0.55), pi * (0.4 + 0.8 * ag.g));                       // al pie de los muros, la mugre que nunca se friega
      gBri = a.a * mix(0.30, 1.30, smoothstep(0.30, 0.75, ag.b)); float oc = n4.b * lz.r; solB = lz.g; diffuseColor.rgb *= c;`,
    nor: 'nM = normalize(nM + vec3(gN.x, 0.0, gN.y));',
    luz: `{ vec3 vv = normalize(vMun - cameraPosition), r = reflect(vv, nM); r.y = abs(r.y) + 0.03; float f1 = 1.0 - max(0.0, -dot(vv, nM)), f2 = f1 * f1, F = 0.04 + 0.96 * f2 * f2 * f1, k = vMun.z / max(0.02, -r.z); vec2 q = vMun.xy + r.xy * k; float ta = r.z < 0.0 ? smoothstep(2.9, 2.5, abs(q.x)) * smoothstep(3.3, 2.7, q.y) : 0.0; ta = max(ta, smoothstep(0.42, 0.22, r.y) * 0.8); reflectedLight.indirectSpecular += mix(mix(uHor, uCen, min(1.0, r.y * 1.3)), vec3(0.10, 0.085, 0.065), ta) * F * gBri * 1.1; }` });      // el reflejo rasante: el cielo (dos colores de la foto), o la caseta y los árboles si están en medio
  return m;
}
