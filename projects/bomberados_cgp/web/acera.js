// EL MATERIAL DE LA ACERA: losas de hormigón gris de 0,40 × 0,40 con las juntas en los múltiplos de 0,40 (x, z del mundo). Lo usan calle.js (el suelo) y zanja.js (las losas que se levantan).
//   matAcera(THREE, R, ctx) → MeshLambertMaterial (uno solo, compartido; recibe sombras). ctx = el de los módulos (hace falta ctx.E).   uvAcera(geo, { x, z }) → la MISMA geometría con uv = (x, z) del mundo, en metros.
//   La geometría de uvAcera va en coordenadas del mundo EN REPOSO (o, si es la de una losa centrada en su origen, con { x, z } = dónde está su origen). Después puede moverse, girar o ir en un InstancedMesh con las uv ya puestas.
//   InstancedMesh de una sola losa: el dibujo sale de la uv, así que todas saldrían iguales; para que cada una case con el suelo, un InstancedBufferAttribute 'aLosa' (vec2: x, z del centro de la losa) y material matAcera(THREE, R, ctx, { instancias: true }), con uvAcera(geo) de la losa centrada en 0.
//   Un atlas de 64 losas distintas (grano, poros, chicles, manchas, grietas, esquinas rotas), pintado al cargar; el sombreador elige una para cada sitio y la voltea, así que no se repite.
import { cieloDe } from './calle_cielo.js';
import { cl, mx, sm, az, ar } from './calle_kit.js';
import { TAPIA, PLACITA, CT, CASA } from './sitios.js';
const N = 2048, L = 8, P = N / L, TAM = 0.4;                                                     // 8 × 8 losas de 256 px
const MATS = {}; let TX = null;
// ruido de valores que casa en los bordes: g celdas en N puntos
function ruido(g, s, n = N) { const G = new Float32Array(g * g); for (let i = 0; i < g * g; i++) G[i] = az(s, i); const o = new Float32Array(n * n), I = new Int32Array(n), J = new Int32Array(n), F = new Float32Array(n); for (let x = 0; x < n; x++) { const u = x * g / n, i = Math.floor(u), f = u - i; I[x] = i % g; J[x] = (i + 1) % g; F[x] = f * f * (3 - 2 * f); }
  for (let y = 0, k = 0; y < n; y++) { const a = I[y] * g, b = J[y] * g, w = F[y]; for (let x = 0; x < n; x++, k++) { const f = F[x], p = G[a + I[x]], q = G[a + J[x]], r = G[b + I[x]], t = G[b + J[x]], m = p + (q - p) * f; o[k] = m + (r + (t - r) * f - m) * w; } } return o; }
function texturas(THREE, aniso) {
  if (TX) return TX;
  const fi = ruido(1024, 3), g1 = ruido(410, 5), g2 = ruido(96, 7), g3 = ruido(28, 9), al = new Float32Array(N * N).fill(1), ti = new Float32Array(N * N), br = new Float32Array(N * N).fill(0.55), he = new Float32Array(N * N);
  // grano, poros y desgaste
  for (let k = 0; k < N * N; k++) { const f = fi[k], a = g1[k], b = g2[k], c = g3[k], poro = f < 0.13 ? 1 : 0, chino = a > 0.80 ? 1 : 0; al[k] = 0.93 + (f - 0.5) * 0.26 + (a - 0.5) * 0.20 + (b - 0.5) * 0.24 + (c - 0.5) * 0.24 - poro * 0.22 + chino * 0.12; he[k] = (f - 0.5) * 0.35 + (a - 0.5) * 0.7 + (b - 0.5) * 1.1 + (c - 0.5) * 1.6 - poro * 0.7; br[k] = 0.50 + (c - 0.5) * 0.7 + (b - 0.5) * 0.3 - poro * 0.3; ti[k] = 0; }
  const disco = (X, Y, r, i, j, fn) => { for (let y = Math.floor(Y - r); y <= Y + r; y++) for (let x = Math.floor(X - r); x <= X + r; x++) { if (x < i * P || y < j * P || x >= (i + 1) * P || y >= (j + 1) * P) continue; const d = Math.hypot(x - X, y - Y); if (d < r) fn(y * N + x, d / r, x, y); } };
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const s = j * L + i, x0 = i * P, y0 = j * P;
    // junta (5 mm), canto matado y roña que se acumula junto a ella; esquinas mordidas
    const mord = [0, 1, 2, 3].map(q => (az(s, q, 41) < 0.10 ? ar(9, 26, s, q, 42) : 0)), rota = az(s, 60) < 0.06, seco = ar(0.6, 1.3, s, 61);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const k = (y0 + y) * N + x0 + x, on = (g1[k] - 0.5) * 2.2 + (g2[k] - 0.5) * 2.4, dx = Math.min(x + 0.5, P - x - 0.5), dy = Math.min(y + 0.5, P - y - 0.5), d = Math.min(dx, dy) + on * 0.55, q = (x < P / 2 ? 0 : 1) + (y < P / 2 ? 0 : 2), m = mord[q] ? sm(mord[q] + 5, mord[q] - 5, dx + dy + on * 3.5) : 0, ju = Math.max(sm(2.7, 1.3, d), 0), cn = sm(7, 2, d), ro = sm(26, 3, d) * (0.35 + 0.9 * g2[k]);
      al[k] *= 1 - 0.20 * ro * seco; al[k] = mx(al[k], 0.30 + 0.15 * fi[k], ju); al[k] = mx(al[k], 0.62 + 0.3 * g1[k], m); he[k] -= cn * 2.2 + ju * 4.5 + m * 6; br[k] = mx(br[k], 0.02, Math.max(ju, m, ro * 0.5)); ti[k] = Math.max(ti[k], ju * 0.6 * sm(0.45, 0.7, g3[k])); }
    // grieta de lado a lado
    if (rota) { let X = x0 + ar(0.15, 0.85, s, 62) * P, Y = y0, a = Math.PI / 2 + ar(-0.5, 0.5, s, 63); for (let n = 0; n < 700; n++) { a += (az(s, n, 64) - 0.5) * 0.55; a = mx(a, Math.PI / 2 + ar(-0.6, 0.6, s, 63), 0.05); X += Math.cos(a) * 0.8; Y += Math.sin(a) * 0.8; if (X < x0 || X >= x0 + P || Y >= y0 + P) break; disco(X, Y, 2.6, i, j, (k, d) => { const w = 1 - d; al[k] = Math.min(al[k], mx(al[k], 0.30, w)); he[k] = Math.min(he[k], -3.5 * w); br[k] *= d; }); } }
    // chicles (negros, aplastados) y gotas de grasa
    const nc = az(s, 70) < 0.42 ? 1 + Math.floor(az(s, 71) * 2.6) : 0; for (let c = 0; c < nc; c++) { const X = x0 + ar(0.1, 0.9, s, c, 72) * P, Y = y0 + ar(0.1, 0.9, s, c, 73) * P, r = ar(5, 10, s, c, 74), e = ar(0.75, 1.2, s, c, 75), tono = ar(0.42, 0.70, s, c, 76), fa = az(s, c, 77) * 6; disco(X, Y, r * 1.5, i, j, (k, d, x, y) => { const w = Math.atan2(y - Y, x - X), R = 0.62 * (1 + 0.07 * Math.sin(w * 2 + fa) + 0.05 * Math.sin(w * 3 + fa * 2)) / Math.hypot(Math.cos(w) * e, Math.sin(w) / e), m = sm(R + 0.10, R - 0.10, d); al[k] = mx(al[k], tono + (fi[k] - 0.5) * 0.08, m * 0.92); he[k] = mx(he[k], 1.4 * (1 - d * d), m); br[k] = mx(br[k], 0.75, m); }); }
    if (az(s, 80) < 0.30) { const X = x0 + ar(0.2, 0.8, s, 81) * P, Y = y0 + ar(0.2, 0.8, s, 82) * P, r = ar(24, 80, s, 83), f = ar(0.10, 0.30, s, 84); disco(X, Y, r, i, j, (k, d) => { const m = sm(1, 0.55, d + (g3[k] - 0.5) * 0.9 + (g2[k] - 0.5) * 0.4); al[k] *= 1 - f * m; br[k] = Math.min(1, br[k] + 0.25 * m); }); }
  }
  const A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4), s8 = v => { v = cl(v); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }, LUT = new Uint8Array(2049).map((_, i) => Math.round(s8(i / 2048)));
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const v = al[k], t = ti[k], c = g3[k] - 0.5, o = k * 4; A[o] = LUT[cl(0.335 * v * (1 + c * 0.05) * (1 - 0.35 * t)) * 2048 | 0]; A[o + 1] = LUT[cl(0.322 * v * (1 - 0.10 * t)) * 2048 | 0]; A[o + 2] = LUT[cl(0.298 * v * (1 - c * 0.07) * (1 - 0.6 * t)) * 2048 | 0]; A[o + 3] = cl(br[k]) * 255;
    const X = (x + 1) % N, x_ = (x + N - 1) % N, Y = ((y + 1) % N) * N, y_ = ((y + N - 1) % N) * N, nx = -(he[y * N + X] - he[y * N + x_]) * 0.20, nz = -(he[Y + x] - he[y_ + x]) * 0.20, l = Math.hypot(nx, nz, 1); B[o] = (nx / l * 0.5 + 0.5) * 255; B[o + 1] = (nz / l * 0.5 + 0.5) * 255; B[o + 2] = 255 * cl(1 + Math.min(0, he[k] + 1.2) * 0.16); B[o + 3] = 255; }
  const tx = (D, srgb, an = aniso) => { const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; };
  // aguas grandes: R manchas de humedad y pisadas · G suciedad fina · B zonas pulidas por el paso
  const M = 512, a = ruido(7, 21, M), b = ruido(19, 23, M), c = ruido(53, 25, M), d = ruido(140, 27, M), e = ruido(9, 29, M), Q = new Uint8Array(M * M * 4); for (let k = 0; k < M * M; k++) { Q[k * 4] = 255 * cl(0.5 + (a[k] - 0.5) * 0.9 + (b[k] - 0.5) * 0.55 + (c[k] - 0.5) * 0.3); Q[k * 4 + 1] = 255 * cl((b[k] * 0.35 + c[k] * 0.35 + d[k] * 0.3)); Q[k * 4 + 2] = 255 * cl(0.5 + (e[k] - 0.5) * 1.1 + (c[k] - 0.5) * 0.35); Q[k * 4 + 3] = 255; }
  const g = new THREE.DataTexture(Q, M, M, THREE.RGBAFormat); g.wrapS = g.wrapT = THREE.RepeatWrapping; g.magFilter = THREE.LinearFilter; g.minFilter = THREE.LinearMipmapLinearFilter; g.generateMipmaps = true; g.needsUpdate = true;
  return (TX = { col: tx(A, true), nor: tx(B, false, 3), aguas: g });
}
export const aguasAcera = () => TX && TX.aguas;
// el brillo rasante del suelo: refleja el cielo del fondo por el hueco de la placita y las casas (oscuras) por lo demás. Lo usa también el asfalto
export const BRILLO_SUELO = (f0, k) => `{ vec3 vv = normalize(vMun - cameraPosition), r = reflect(vv, nM); r.y = abs(r.y); float co = max(0.0, -dot(vv, nM)), F = ${f0} + (1.0 - ${f0}) * pow(1.0 - co, 5.0); float ta = cieTapa(vMun, r); vec3 re = mix(cieRef(normalize(r + vec3(0.0, 0.05, 0.0))), vec3(0.030, 0.024, 0.022), ta); reflectedLight.indirectSpecular += re * F * gBri * ${k}; }`;
export function matAcera(THREE, R, ctx, o = {}) {
  const cl_ = o.instancias ? 'i' : 'n'; if (MATS[cl_]) return MATS[cl_];
  const C = cieloDe(THREE, ctx.E), T = texturas(THREE, 8), m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.name = 'acera';
  const f = x => x.toFixed(3);
  C.viste(m, { clave: 'Acera' + cl_, uni: { tLos: { value: T.col }, tLno: { value: T.nor }, tAgu: { value: T.aguas } },
    vpars: `${o.instancias ? 'attribute vec2 aLosa;' : ''} varying vec2 vL; varying vec3 vTx; varying vec3 vTz; varying float vAr;`,
    vert: `vL = uv${o.instancias ? ' + aLosa' : ''}; vAr = normal.y; { mat3 q = mat3(modelMatrix);
      #ifdef USE_INSTANCING
        q = q * mat3(instanceMatrix);
      #endif
      vTx = q * vec3(1.0, 0.0, 0.0); vTz = q * vec3(0.0, 0.0, 1.0); }`,
    pars: `uniform sampler2D tLos, tLno, tAgu; varying vec2 vL; varying vec3 vTx; varying vec3 vTz; varying float vAr; float gBri; vec2 gN;`,
    color: `
      vec2 w = vL / ${f(TAM)}, ce = floor(w), fr = w - ce, dx = dFdx(w) / ${f(L)}, dy = dFdy(w) / ${f(L)}; vec3 h = fract(sin(vec3(dot(ce, vec2(12.9898, 78.233)), dot(ce, vec2(39.346, 11.135)), dot(ce, vec2(73.156, 52.235)))) * 43758.5453);
      vec2 si = step(0.5, fract(h.xy * 7.13)) * 2.0 - 1.0, uq = (vec2(floor(h.x * ${f(L)}), floor(h.y * ${f(L)})) + clamp(0.5 + (fr - 0.5) * si, 0.002, 0.998)) / ${f(L)};
      vec4 a = textureGrad(tLos, uq, dx * si, dy * si), n4 = textureGrad(tLno, uq, dx * si, dy * si), ag = texture2D(tAgu, vL / 9.7);
      float to = 0.88 + 0.22 * h.z; to *= h.z > 0.965 ? 1.14 : h.z < 0.04 ? 0.84 : 1.0;                       // cada losa, de su hornada; alguna repuesta
      vec3 c = a.rgb * to; c *= mix(vec3(1.0), vec3(1.03, 1.0, 0.95), fract(h.z * 9.0));
      c *= mix(0.80, 1.10, smoothstep(0.15, 0.80, ag.r)) * mix(0.84, 1.10, ag.g);
      // al pie de la tapia y del bordillo, la mugre que nunca se friega
      float pi = smoothstep(0.55, 0.02, abs(vL.y - ${f(TAPIA.z)})) * step(${f(PLACITA.x1 - 0.05)}, abs(vL.x)) + 0.7 * smoothstep(0.35, 0.0, 6.25 - vL.y); c *= 1.0 - 0.50 * clamp(pi, 0.0, 1.0) * (0.55 + 0.7 * ag.g);
      gBri = a.a * mix(0.30, 1.30, smoothstep(0.30, 0.75, ag.b)) * (1.0 - 0.6 * clamp(pi, 0.0, 1.0)); gN = (n4.rg * 2.0 - 1.0) * si; float oc = n4.b;
      // el rincón donde el suelo toca las casas y la caseta, y la sombra de cielo que deja la copa del árbol (PLAZA.arbol, en calle.js)
      { vec2 e = max(abs(vL - vec2(${f(CT.x)}, ${f(CT.z - CT.fondo / 2)})) - vec2(${f(CT.ancho / 2)}, ${f(CT.fondo / 2)}), 0.0); oc *= mix(0.50, 1.0, smoothstep(0.0, 1.1, length(e))); if (vL.y < ${f(CASA.z)}) oc *= mix(0.50, 1.0, smoothstep(0.0, 1.3, ${f(PLACITA.x1)} - abs(vL.x))); oc *= mix(0.62, 1.0, smoothstep(0.3, 2.3, distance(vL, vec2(-2.35, -5.2)))); }
      if (vAr < 0.5) { gBri = 0.0; c = a.rgb * 0.75; oc = 1.0; }                                          // los cantos y el envés de una losa levantada: hormigón sin pisar
      diffuseColor.rgb *= c;`,
    nor: `if (vAr > 0.5) nM = normalize(nM + (vTx * gN.x + vTz * gN.y) * 1.0);`, oc: true, luz: BRILLO_SUELO('0.045', '1.7') });
  return (MATS[cl_] = m);
}
// uv = posición (x, z) del mundo en metros; en los cantos (caras verticales), (lo que corre a lo largo, y)
export function uvAcera(geo, o = {}) {
  const p = geo.attributes.position, X = o.x || 0, Z = o.z || 0; if (!geo.attributes.normal) geo.computeVertexNormals(); const n = geo.attributes.normal; let u = geo.attributes.uv; if (!u || u.count !== p.count) { u = p.clone(); u.itemSize = 2; u.array = new Float32Array(p.count * 2); u.count = p.count; geo.setAttribute('uv', u); }
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az_ = Math.abs(n.getZ(i)), x = p.getX(i) + X, y = p.getY(i), z = p.getZ(i) + Z; if (ay >= ax && ay >= az_) u.setXY(i, x, z); else if (ax > az_) u.setXY(i, z, y + 0.2); else u.setXY(i, x, y + 0.2); }
  u.needsUpdate = true; return geo;
}
