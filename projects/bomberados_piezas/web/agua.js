// AGUA.JS — el agua fuera de las mangueras de «Faltan tres piezas»: los dos chorros, dónde golpean, lo que chorrea y cae, los charcos y las gotas.
//   const A = await makeAgua(THREE, R, { scene, E, renderer, S, T, cam, M, SIT });   A.set(t, cam)  en cada fotograma, con la cámara ya puesta
// Todo en la tarjeta gráfica y función pura de t: cada gota sabe cuándo nació (t − edad), con qué fuerza (S.nace), desde dónde y hacia dónde apuntaba entonces la lanza
// (S.lanza): va en una textura de historia de 181 × 7, con el sitio y la fuerza de cada golpe. Al abrir, la punta avanza; al cortar, la cola cae; al barrer, el chorro se curva.
import { cl, mx, sm } from './estado.js';

const G9 = 9.8, V0 = 13, EH = 3, NH = 181, PASO = EH / (NH - 1), FILAS = 7;                    // gravedad · velocidad de salida (m/s) · historia: 3 s a 1/60 s
const BLANCO = { balcon: [0.95, 8.72, -0.1], calle: [2.2, 0.55, 6.27] };                        // dónde pega cada chorro con la lanza quieta: la persiana, bajo el dintel · el frente del contenedor
const LZ = ['balcon', 'calle'];
const az = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 1.7) * 43758.5453; return x - Math.floor(x); };

// 64³ que se repite: R y G, ruido de gradiente (4 octavas) · B, bultos (celdas del revés) · A, grano fino
function ruido3(THREE) {
  const N = 64, NN = N * N * N, out = new Uint8Array(NN * 4), acc = new Float32Array(NN), fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const pon = (ch, k) => { let m = 0, q = 0; for (let i = 0; i < NN; i++) { m += acc[i]; q += acc[i] * acc[i]; } m /= NN; const sd = Math.sqrt(Math.max(1e-9, q / NN - m * m)); for (let i = 0; i < NN; i++) out[i * 4 + ch] = Math.round(cl(0.5 + (acc[i] - m) / (k * sd)) * 255); };
  for (const [ch, L] of [[0, [[4, 1], [8, 0.5], [16, 0.25], [32, 0.125]]], [1, [[4, 1], [8, 0.5], [16, 0.25], [32, 0.125]]], [3, [[16, 1], [32, 0.7]]]]) {
    acc.fill(0);
    for (const [f, amp] of L) {
      const g = new Float32Array(f * f * f * 3), c = N / f;
      for (let i = 0; i < f * f * f; i++) { const z = az(i * 3.17 + ch * 71.3 + f * 13.1) * 2 - 1, a = az(i * 5.31 + ch * 17.9 + f * 7.7) * 6.28319, r = Math.sqrt(1 - z * z); g[i * 3] = r * Math.cos(a); g[i * 3 + 1] = r * Math.sin(a); g[i * 3 + 2] = z; }
      for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = x / c, Y = y / c, Z = z / c, i = X | 0, j = Y | 0, k = Z | 0, u = X - i, v = Y - j, w = Z - k, a = fade(u), b = fade(v), d = fade(w); let s = 0;
        for (let q = 0; q < 8; q++) { const I = q & 1, J = (q >> 1) & 1, K = q >> 2, o = ((((k + K) % f) * f + (j + J) % f) * f + (i + I) % f) * 3; s += (I ? a : 1 - a) * (J ? b : 1 - b) * (K ? d : 1 - d) * (g[o] * (u - I) + g[o + 1] * (v - J) + g[o + 2] * (w - K)); }
        acc[(z * N + y) * N + x] += s * amp;
      }
    }
    pon(ch, 4.4);
  }
  acc.fill(0);
  for (const [f, amp] of [[4, 1], [8, 0.45], [16, 0.22]]) {
    const P = new Float32Array(f * f * f * 3); for (let i = 0; i < P.length; i++) P[i] = az(i * 1.37 + f * 9.1); const c = N / f;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x / c, Y = y / c, Z = z / c, i = X | 0, j = Y | 0, k = Z | 0; let m = 9;
      for (let K = -1; K < 2; K++) for (let J = -1; J < 2; J++) for (let I = -1; I < 2; I++) { const o = ((((k + K + f) % f) * f + (j + J + f) % f) * f + (i + I + f) % f) * 3, a = i + I + P[o] - X, b = j + J + P[o + 1] - Y, d = k + K + P[o + 2] - Z, q = a * a + b * b + d * d; if (q < m) m = q; }
      acc[(z * N + y) * N + x] += (1 - Math.min(1, m)) * amp;
    }
  }
  pon(2, 4.6);
  const t = new THREE.Data3DTexture(out, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapNearestFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

// ------------------------------------------------------------------ GLSL común
const COMUN = /* glsl */`
precision highp sampler3D;
uniform sampler2D uH; uniform sampler3D tR; uniform vec3 uSol, uVi; uniform float uT, uPx, uFu;
vec4 hh(float a, int f) { float x = clamp(a * ${(1 / PASO).toFixed(1)}, 0.0, ${(NH - 1).toFixed(1)}); int i = int(x); return mix(texelFetch(uH, ivec2(i, f), 0), texelFetch(uH, ivec2(min(i + 1, ${NH - 1}), f), 0), x - float(i)); }
// el ruido: r0, sin perder detalle (volúmenes) · rl, a «k» repeticiones por metro vistas con «px» metros por píxel (superficies)
vec4 r0(vec3 p) { return textureLod(tR, p, 0.); }
vec4 rl(vec3 p, float k, float px) { return textureLod(tR, p, log2(max(1., px * k * 64.))); }
vec4 h4(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float azF(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// dónde está ahora lo que salió de la lanza hace «s» segundos (j: 0 balcón, 2 calle)
vec3 vuelo(float s, int j, out float k, out vec3 v) { vec4 P = hh(s, j), D = hh(s, j + 1); k = P.w; v = D.xyz * D.w; vec3 p = P.xyz + v * s; p.y -= 4.9 * s * s; v.y -= 9.8 * s; return p; }
float llega(float s, int j) { vec4 q = hh(s, 6); return j == 0 ? q.x : q.y; }
// arco iris: a 40,5–42,4° del punto contrario al sol (rojo por fuera). Solo tiñe gotas, y poco
vec3 iris(vec3 d) { float x = (dot(d, -uSol) - .7385) / .0219; return x < -1.2 || x > 2.2 ? vec3(0.) : vec3(exp(-pow((x + .02) / .42, 2.)), exp(-pow((x - .52) / .36, 2.)), exp(-pow((x - 1.05) / .40, 2.))) - .30 * exp(-pow((x - .5) / .95, 2.)); }
// ruido que se abre desde el golpe hacia fuera, en dos fases que se relevan: bultos que crecen, sin rayas ni anillos. f: relevos por segundo · e: finura
vec4 abre2(vec3 r, float f, float e, float px) { vec2 x = uT * f + vec2(0., .5), k = floor(x), h = x - k, w = 1. - abs(2. * h - 1.), z = .55 + 1.15 * h; r *= e; return ((rl(r / z.x + vec3(.37, .11, .73) * k.x, e / z.x, px) - .5) * w.x + (rl(r / z.y + vec3(.71, .53, .29) * k.y + .31, e / z.y, px) - .5) * w.y) / length(w); }
const vec3 SOMBRA = vec3(0.585, 0.640, 0.695), CLARA = vec3(0.995, 0.998, 1.0);
`;
// una gota: triángulo alargado en el sentido en que va, que mira a la cámara; «an», medio ancho (m); si es más fina que un píxel, se pinta más transparente
const TRAZO = /* glsl */`
attribute vec4 A, B; varying vec4 vC; varying vec2 vQ; varying float vF;
void pinta(vec3 p, vec3 v, float gr, float t, vec3 co, float al, float f) {
  vec3 cd = cameraPosition - p; float D = length(cd); cd /= D; float V = length(v); vec3 d = v / max(V, .01), sd = cross(d, cd); sd /= max(length(sd), .2);
  float an = max(gr, uPx * D * .62), la = max(V * t, uPx * D * 1.3) + gr * 1.5; vF = f; vC = vec4(co, al * pow(clamp(gr / an, 0., 1.), .62)); vQ = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(p + sd * position.x * an - d * position.y * la, 1.0);
}`;
const TRAZO_F = /* glsl */`varying vec4 vC; varying vec2 vQ; varying float vF;
void main() { float a = vC.a * max(0., 1. - vQ.x * vQ.x) * smoothstep(0., .16, vQ.y) * smoothstep(1., .72, vQ.y) * (.76 + .36 * sin(vQ.y * vF + vF * 5.)); if (a < .006) discard; gl_FragColor = vec4(vC.rgb * a, a); }`;

export async function makeAgua(THREE, R, { scene, E, renderer, S, T, cam, M, SIT }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), { TB } = S, W = SIT.VENTANA, C = SIT.CONTENEDOR, G = new THREE.Group(); G.name = 'agua'; scene.add(G);
  const hd = new Float32Array(NH * FILAS * 4), hist = new THREE.DataTexture(hd, NH, FILAS, THREE.RGBAFormat, THREE.FloatType); hist.minFilter = hist.magFilter = THREE.NearestFilter; hist.needsUpdate = true;
  const sol = (E && E.dir ? E.dir.clone() : V(-0.415, 0.743, 0.522)).normalize(), PREM = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const U = { uH: { value: hist }, tR: { value: ruido3(THREE) }, uSol: { value: sol }, uVi: { value: V(SIT.VIENTO.x, 0, SIT.VIENTO.z) }, uT: { value: 0 }, uPx: { value: 0.001 }, uFu: { value: 1 } };
  const mat = (vs, fs, u = {}, mas = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: vs, fragmentShader: fs, ...PREM, ...mas });
  const partes = {}, malla = (n, ge, m, orden) => { const o = new THREE.Mesh(ge, m); o.frustumCulled = false; o.renderOrder = orden; o.name = n; o.visible = false; o.castShadow = o.receiveShadow = false; G.add(o); partes[n] = o; return o; };
  const ver = (n, si) => { const o = partes[n]; o.visible = !!si && !o.no; };                                    // «no»: para apagar una parte en las pruebas

  // ================================================================ CÓMO SALE Y DÓNDE PEGA (en la CPU, 181 instantes por fotograma)
  const rumbo = (x, z) => Math.atan2(x, -z), COR = {};
  for (const n of LZ) { const L = SIT.LANZAS[n], B = BLANCO[n], x = B[0] - L.p[0], y = B[1] - L.p[1], z = B[2] - L.p[2], h = Math.hypot(x, z), v2 = V0 * V0, a = L.a.map((q, i) => q - L.p[i]);      // lo que hay que girar y levantar para que, con su caída, llegue al blanco
    COR[n] = { g: rumbo(x, z) - rumbo(a[0], a[2]), e: Math.atan((v2 - Math.sqrt(v2 * v2 - G9 * (G9 * h * h + 2 * y * v2))) / (G9 * h)) - Math.atan2(a[1], Math.hypot(a[0], a[2])) }; }
  const sale = (n, tb) => { const k = S.chorro(tb), L = S.lanza(n, tb), a = rumbo(L.d[0], L.d[2]) + COR[n].g, e = Math.asin(L.d[1]) + COR[n].e, c = Math.cos(e); return { p: L.p, d: [Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c], k, v: V0 * Math.sqrt(0.28 + 0.72 * k) }; };
  const cg = Math.cos(C.giro || 0), sg = Math.sin(C.giro || 0), enHueco = (x, y) => Math.abs(x - W.x) < W.w / 2 - 0.05 && y > W.y - W.h / 2 && y < W.y + W.h / 2 - 0.05;
  const toca = { balcon: (x, y, z) => (z < 0.02 && !enHueco(x, y)) || z < -0.1 || y < 0.16, calle: (x, y, z) => { const a = x - C.x, b = z - C.z, lx = a * cg - b * sg, lz = a * sg + b * cg; return y < 0.01 || (z < SIT.ACERA.z1 && y < SIT.ACERA.y) || (Math.abs(lx) < 0.67 && lz < 0.46 && lz > -0.5 && y < 1.0); } };
  function vuela(n, q) {                                                                                     // → [segundos de vuelo, x, y, z]
    const f = s => [q.p[0] + q.d[0] * q.v * s, q.p[1] + q.d[1] * q.v * s - G9 / 2 * s * s, q.p[2] + q.d[2] * q.v * s], h = toca[n]; let s = 0; while (s < 1.7 && !h(...f(s))) s += 1 / 120;
    let a = Math.max(0, s - 1 / 120), b = s; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; h(...f(m)) ? b = m : a = m; } return [b, ...f(b)];
  }
  // lo que rebosa por el alféizar y lo que corre bajo el contenedor: arranca un poco después del golpe y se va agotando al cortar
  const rebosa = (te, d) => sm(TB.chorro + 0.24 + d, TB.chorro + 0.75 + d, te) * Math.exp(-Math.max(0, te - TB.corta - 0.35 - d) / 0.85);
  const edadV = { balcon: 0, calle: 0 }, KG = { balcon: 0, calle: 0 };                                                 // la edad de lo más viejo que sigue en el aire · el golpe de ahora
  function historia(t) {
    LZ.forEach((n, j) => {
      const w = new Float32Array(NH), q = new Float32Array(NH * 3); let viejo = 0;
      for (let i = 0; i < NH; i++) {
        const s = i * PASO, b = sale(n, t - s), o = (j * 2 * NH + i) * 4, o2 = ((j * 2 + 1) * NH + i) * 4, vivo = b.k > 0.003 && t - s > TB.chorro - 0.01, r = vivo ? vuela(n, b) : [0, 0, 0, 0];
        hd[o] = b.p[0]; hd[o + 1] = b.p[1]; hd[o + 2] = b.p[2]; hd[o + 3] = vivo ? b.k : 0; hd[o2] = b.d[0]; hd[o2 + 1] = b.d[1]; hd[o2 + 2] = b.d[2]; hd[o2 + 3] = b.v; hd[(6 * NH + i) * 4 + j] = r[0];
        if (vivo) { if (s < r[0]) viejo = Math.max(viejo, s); const x = (s - r[0]) / PASO, m = Math.floor(x), f = x - m; for (const [c, g] of [[m, 1 - f], [m + 1, f]]) if (c >= 0 && c < NH) { const e = g * b.k * b.k * (1 + 1.1 * Math.exp(-(((t - s - TB.chorro - 0.06) / 0.13) ** 2))); w[c] += e; for (let d = 0; d < 3; d++) q[c * 3 + d] += e * r[d + 1]; } }
        hd[(6 * NH + i) * 4 + 2 + j] = rebosa(t - s, 0) * (1 + 0.42 * Math.exp(-(((t - s - TB.chorro - 0.95) / 0.42) ** 2)));
      }
      edadV[n] = viejo; let u = BLANCO[n]; KG[n] = Math.min(1.5, w[0]);
      for (let c = 0; c < NH; c++) { const o = ((4 + j) * NH + c) * 4; if (w[c] > 1e-4) u = [q[c * 3] / w[c], q[c * 3 + 1] / w[c], q[c * 3 + 2] / w[c]]; hd[o] = u[0]; hd[o + 1] = u[1]; hd[o + 2] = u[2]; hd[o + 3] = Math.min(2.1, w[c]); }
    });
    hist.needsUpdate = true;
  }

  // ================================================================ EL CHORRO: un volumen de agua y aire (se recorre a lo ancho con rayos, con su sombra), compacto al salir y roto al llegar
  const cinta = N => { const p = [], id = []; for (let i = 0; i <= N; i++) p.push(i / N, -1, 0, i / N, 1, 0); for (let i = 0; i < N; i++) { const a = i * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); return g; };
  const CHV = /* glsl */`${COMUN} uniform int uJ; uniform float uSm; varying vec4 vJ; varying vec3 vP, vA; varying vec2 vB;
    void main() { float s = uSm * position.x, k, k2; vec3 v, v2, p = vuelo(s, uJ, k, v), q = vuelo(s + .006, uJ, k2, v2), tg = q - p; tg = dot(tg, tg) > 1e-7 ? normalize(tg) : normalize(v);
      vec3 cd = cameraPosition - p; float D = length(cd); cd /= D; vec3 sd = cross(tg, cd); sd /= max(length(sd), .2); float l = length(v) * s, r = max((.043 + .031 * l) * mix(.55, 1., k), uPx * D * 1.3);
      vP = p + sd * position.y * r * 2.6; vA = tg; vJ = vec4(s, position.y * 2.6, k, r); vB = vec2(l, llega(s, uJ)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const CHF = /* glsl */`${COMUN} varying vec4 vJ; varying vec3 vP, vA; varying vec2 vB;
    // densidad a (x, w) radios del eje: c, el cuerpo; h, la bruma que lleva alrededor
    void agua(float x, float w, float b, float s, float R, float br, out float c, out float h) {
      vec3 q = vec3(b * 6.2, x * R * 2.7 + .3, w * R * 2.7 + s * 1.3); vec4 n = r0(q), m = r0(q * vec3(2.7, 3.1, 3.1) + .37); float ro = length(vec2(x, w));
      float e = 1. - ro + ((n.r - .5) * 1.5 + (m.r - .5) * .8) * mix(.26, 1.30, br) - .14 * br; c = smoothstep(-.12, .36, e);
      h = smoothstep(2.5, .6, ro + 1.5 * (n.g - .5)) * smoothstep(.30, .78, n.b * .55 + m.g * .5) * br;
    }
    void main() { float s = vJ.x, x = vJ.y, k = vJ.z, R = vJ.w, b = uT - s, br = smoothstep(.15, 3.0, vB.x) * mix(.45, 1., k); if (k < .004 || s > vB.y + .01) discard;
      vec3 ax = normalize(vA), cd = normalize(cameraPosition - vP), sd = cross(ax, cd); sd = normalize(sd); vec3 fw = cross(sd, ax); vec2 L = vec2(dot(uSol, sd), dot(uSol, fw));
      float H = sqrt(max(0., 6.76 - x * x)), dz = 2. * H / 9., j = azF(gl_FragCoord.xy), Tr = 1., lu = 0.;
      for (int i = 0; i < 9; i++) { float w = H - (float(i) + j) * dz, c, h; agua(x, w, b, s, R, br, c, h); if (c + h < .01) continue; float c2, h2; agua(x + L.x * .7, w + L.y * .7, b, s, R, br, c2, h2);
        float a = 1. - exp(-(c * 7.5 + h * .60) * dz), li = .22 + .78 * exp(-c2 * 1.7 - h2 * .2); lu += Tr * a * li; Tr *= 1. - a; if (Tr < .03) break; }
      float a = (1. - Tr) * smoothstep(0., .22, k) * smoothstep(vB.y + .008, vB.y - .030, s + .020 * (azF(vec2(b * 900., x * 40.)) - .5)); if (a < .006) discard; lu = lu / max(1. - Tr, 1e-3);
      vec3 co = mix(SOMBRA, CLARA, smoothstep(.18, .86, lu)); co = mix(co, co * vec3(.90, .955, 1.0), smoothstep(.5, .0, vB.x) * .5); gl_FragColor = vec4(co * a, a); }`;
  LZ.forEach((n, j) => malla('chorro_' + n, cinta(80), mat(CHV, CHF, { uJ: { value: j * 2 }, uSm: { value: 0.3 } }), 21));

  // ---------------------------------------------------------------- las gotas que se le sueltan: unas van con él; otras se frenan y llueven debajo
  const siembra = (n, f) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1.6, -0.08, 0, 1.6, -0.08, 0, 0, 1.36, 0], 3)); g.setIndex([0, 1, 2]); const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [a, b] = f(i, q => az(i, q)); A.set(a, i * 4); B.set(b, i * 4); } g.setAttribute('A', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('B', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n; return g; };
  const GV = /* glsl */`${COMUN}${TRAZO} uniform int uJ; uniform vec4 uHu;
    void main() { float c = uT / A.y + A.x, n = floor(c), a = (c - n) * A.y; vec4 h = h4(vec2(mod(n, 977.) + 3., B.w)); gl_Position = vec4(2., 2., 2., 1.); vec4 P = hh(a, uJ), D = hh(a, uJ + 1); float k = P.w; if (k < .01) return;
      bool llu = B.z > .5; float tau = llu ? .22 + .25 * h.y : 2.4, e = 1. - exp(-a / tau); vec3 v0 = D.xyz * D.w * (llu ? .75 + .25 * h.z : 1.0 - .10 * h.z * smoothstep(.6, 2., B.x)), vt = vec3(uVi.x * .7, -9.8 * tau, uVi.z), p = P.xyz + (v0 - vt) * tau * e + vt * a, v = (v0 - vt) * (1. - e) + vt;
      vec3 d = D.xyz, l1 = normalize(cross(d, vec3(0., 1., 0.))), l2 = cross(l1, d); float l = D.w * tau * e, an = (A.z + h.x) * 6.2832, ro = (.030 + .031 * l) * B.x * mix(.5, 1., k); vec3 of = l1 * cos(an) + l2 * sin(an); p += of * ro; v += of * .031 * B.x * D.w;
      float tv = llega(a, uJ); if (!llu && a > tv) return; if (p.y < (p.z < 4.6 ? .15 : .01)) return; if (uJ == 0 ? p.z < .02 && (abs(p.x - uHu.x) > uHu.z || abs(p.y - uHu.y) > uHu.w) : abs(p.x - uHu.x) < uHu.z && p.z < uHu.y + .46 && p.z > uHu.y - .5 && p.y < uHu.w) return;
      float gr = A.w * (.55 + .9 * h.w * h.w) * mix(.5, 1., smoothstep(.0, 1.6, l)), al = (llu ? .34 : .85) * smoothstep(.0, .25, l) * (llu ? smoothstep(1., .7, a / A.y) : 1.); vec3 co = mix(vec3(.80, .835, .87), CLARA, h.x); co = mix(co, vec3(.50, .54, .58), step(h.y, .10) * .8);
      pinta(p, v, gr, 1. / 95., co, al, 3. + 14. * h.w); }`;
  const HU = [new THREE.Vector4(W.x, W.y, W.w / 2, W.h / 2), new THREE.Vector4(C.x, C.z, 0.68, 0.98)];
  LZ.forEach((n, j) => malla('gotas_' + n, siembra(4200, (i, r) => { const llu = r(1) > 0.76, g = Math.sqrt(-2 * Math.log(1 - 0.985 * r(2))); return [[r(3), llu ? 1.35 : 0.36, r(4), llu ? 0.0045 + 0.004 * r(5) : 0.0045 + 0.0085 * r(5) ** 3], [llu ? g * 1.1 : 0.35 + g * 0.72, 0, llu ? 1 : 0, i % 991]]; }), mat(GV, TRAZO_F, { uJ: { value: j * 2 }, uHu: { value: HU[j] } }), 22));

  // ================================================================ EL GOLPE: una corona de gotas que sale disparada y cae, y la nube blanca que levanta
  const NOR = [V(0.05, -0.08, 1).normalize(), V(sg, 0.10, cg).normalize()], DER = [V(0.85, -0.10, 0), V(-0.55, 0.10, 0)];                          // hacia dónde rebota cada una · hacia dónde la empuja el chorro
  const KV = /* glsl */`${COMUN}${TRAZO} uniform int uJ; uniform vec4 uHu; uniform vec3 uNo, uDe;
    void main() { float c = uT / A.y + A.x, n = floor(c), a = (c - n) * A.y, te = uT - a; vec4 h = h4(vec2(mod(n, 977.) + 5., B.w)); gl_Position = vec4(2., 2., 2., 1.); vec4 I = hh(a, 4 + uJ / 2); if (I.w < .03 || h.w > I.w) return;
      // cordones: 26 direcciones que se menean despacio; el resto, a su aire
      bool cor = A.z >= 0.; float j = floor(A.z * 26.), e1 = sin(te * 5.3 + j * 1.9) * .6 + sin(te * 11.7 + j * 4.3) * .4, an = cor ? (j + .5 + 1.1 * e1 + (h.x - .5) * .34) / 26. * 6.2832 : h.x * 6.2832, el = cor ? A.w * (1. + .35 * sin(te * 7.1 + j * 2.7)) + (h.y - .5) * .10 : A.w;
      float vj = cor ? (1. + .42 * sin(te * 9.1 + j * 3.1)) * (.90 + .20 * h.y) : .6 + .8 * h.y, sp = B.x * vj * mix(.55, 1.12, min(I.w, 1.4)); vec3 l1 = normalize(cross(vec3(0., 1., 0.), uNo)), l2 = cross(uNo, l1), dr = l1 * cos(an) + l2 * sin(an);
      vec3 v0 = (dr * cos(el) + uNo * sin(el)) * sp + uDe * (cor ? 1.2 : .3 + 1.8 * h.z); float tau = B.z, e = 1. - exp(-a / tau); vec3 vt = vec3(uVi.x * .8, -9.8 * tau, uVi.z), p = I.xyz + dr * (.05 + .16 * h.z) + uNo * .05 + (v0 - vt) * tau * e + vt * a, v = (v0 - vt) * (1. - e) + vt;
      float su = p.z < 4.6 ? .15 : .01; if (p.y < su) return; if (uJ == 0 ? p.z < .03 && (abs(p.x - uHu.x) > uHu.z || abs(p.y - uHu.y) > uHu.w) : abs(p.x - uHu.x) < uHu.z && p.z < uHu.y + .46 && p.z > uHu.y - .5 && p.y < uHu.w) return;
      vec3 co = mix(vec3(.80, .835, .87), CLARA, h.z); co = mix(co, vec3(.50, .54, .58), step(h.x, .10) * .8); pinta(p, v, B.y * (.6 + .8 * h.w), 1. / 75., co, (.40 + .5 * h.y) * smoothstep(0., .03, a) * smoothstep(1., .55, a / A.y), 3. + 12. * h.w); }`;
  LZ.forEach((n, j) => malla('corona_' + n, siembra(5200, (i, r) => { const cor = r(1) < 0.56, k = Math.floor(r(5) * 26), rk = q => az(k, 40 + q + j * 9), fina = r(9) < 0.72; return [[r(3), (j ? 0.5 : 0.62) + (cor ? 0.45 : 0.65) * r(4), cor ? (k + 0.5) / 26 : -1, cor ? 0.12 + 0.95 * rk(1) : 0.05 + 1.35 * r(6) ** 1.4], [cor ? 2.6 + 4.6 * rk(2) : 0.5 + 5.2 * r(2) ** 1.8, fina ? 0.0028 + 0.003 * r(7) : 0.006 + 0.013 * r(7) ** 3, fina ? 0.16 + 0.2 * r(8) : 0.45 + 0.8 * r(8), i % 991]]; }), mat(KV, TRAZO_F, { uJ: { value: j * 2 }, uHu: { value: HU[j] }, uNo: { value: NOR[j] }, uDe: { value: DER[j] } }), 23));

  // la nube: agua pulverizada que sale en rayos del golpe, se frena y se la lleva el aire. Rayos dentro de una esfera, cortados por la fachada o por el contenedor
  const NV = /* glsl */`uniform vec3 uCe; uniform float uRa; varying vec3 vP; void main() { vec3 f = normalize(cameraPosition - uCe), r = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, r); vP = uCe + f * uRa * .35 + (r * position.x + u * position.y) * uRa * 1.12; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const NF = /* glsl */`${COMUN} uniform int uJ; uniform vec3 uCe, uQ, uNo; uniform float uRa, uRm; uniform vec4 uHu; uniform vec2 uGi, uAl; varying vec3 vP;
    const float TA = .30; float edad(float d) { return -TA * log(1. - min(d / uRm, .97)); }
    // llega más o menos lejos según hacia dónde (alc) y se riza en bultos que se abren; lo de fuera cae y se lo lleva el aire
    float nube(vec3 p, float fino) { vec3 r = p - uQ; float d0 = length(r); if (d0 > uRm * 1.3) return 0.; vec3 u = r / max(d0, .02); vec4 o = textureLod(tR, vec3(u.xy * .30 + u.z * .19, uT * .42 + .2), 2.5); float al = clamp(.64 + 1.10 * (o.r - .5) + uAl.x * u.y + uAl.y * u.x, .36, 1.); vec4 I = hh(edad(d0 / al), 4 + uJ / 2); if (I.w < .01) return 0.;
      r = p - I.xyz; float d = length(r); r += vec3(-.22 * uVi.x * d * d, .26 * d * d, 0.); float x = d / (uRm * al); if (x > 1.25) return 0.; vec4 n = abre2(r, 2.6, .62, 0.), m = fino > .5 ? abre2(r.yzx, 4.1, 1.75, 0.) : vec4(0.); float bu = n.b * 1.15 + n.r * .75 + m.b * .55 + m.r * .45, q = 1. - x; I = hh(max(0., edad(d / al) - bu * .16 * smoothstep(.1, .5, d)), 4 + uJ / 2);
      return min(2.0, I.w) * smoothstep(1.25, .75, x) * (2.3 * exp(-d * d * 9.) * (1. + 1.2 * m.r) + smoothstep(.02, .66, q * .92 + bu * 1.12 - .16) * (.022 + 1.05 * exp(-2.6 * d))); }
    void main() { vec3 rd = normalize(vP - cameraPosition), oc = cameraPosition - uCe; float b = dot(oc, rd), h = b * b - dot(oc, oc) + uRa * uRa; if (h < 0.) discard; h = sqrt(h); float t0 = -b - h, t1 = -b + h;
      if (uJ == 0) { float tm = (.02 - cameraPosition.z) / rd.z; vec3 q = cameraPosition + rd * tm; t1 = min(t1, abs(q.x - uHu.x) < uHu.z && abs(q.y - uHu.y) < uHu.w ? (-.25 - cameraPosition.z) / rd.z : tm); }
      else { vec3 o = cameraPosition - vec3(uHu.x, 0., uHu.y); o.xz = vec2(o.x * uGi.x - o.z * uGi.y, o.x * uGi.y + o.z * uGi.x); vec3 r = rd; r.xz = vec2(rd.x * uGi.x - rd.z * uGi.y, rd.x * uGi.y + rd.z * uGi.x); vec3 a = (vec3(-.64, .2, -.42) - o) / r, c = (vec3(.64, .92, .42) - o) / r, mi = min(a, c), ma = max(a, c); float ta = max(mi.x, max(mi.y, mi.z)), tb = min(ma.x, min(ma.y, ma.z)); if (tb > ta) t1 = min(t1, ta); t1 = min(t1, (.01 - cameraPosition.y) / rd.y); }
      if (t1 <= t0) discard; float tc = clamp(dot(uQ - cameraPosition, rd), t0, t1), La = tc - t0, Lb = t1 - tc, j = azF(gl_FragCoord.xy), Tr = 1., lu = 0.;
      for (int i = 0; i < 24; i++) { float u = (float(i) + j) / 12. - 1., au = abs(u), H = u < 0. ? La : Lb, q = au * (.30 + .70 * au * au), dt = H * (.30 + 2.1 * au * au) / 12.; if (H < .01) continue; vec3 p = cameraPosition + rd * (tc + sign(u) * H * q); float d = nube(p, 1.); if (d < .004) continue; float d2 = nube(p + uSol * .28, 0.); float a = 1. - exp(-d * dt * 7.5); lu += Tr * a * (.25 + .75 * exp(-d2 * 2.4)); Tr *= 1. - a; if (Tr < .03) break; }
      float a = 1. - Tr; if (a < .006) discard; vec3 co = mix(SOMBRA * 1.03, CLARA, smoothstep(.15, .85, lu / a)); co *= mix(vec3(1.), vec3(1., .95, .88), uFu * .5); gl_FragColor = vec4(clamp(co + iris(rd) * .13 * smoothstep(1., .55, a), 0., 1.) * a, a); }`;
  LZ.forEach((n, j) => malla('nube_' + n, new THREE.PlaneGeometry(2, 2), mat(NV, NF, { uJ: { value: j * 2 }, uHu: { value: j ? new THREE.Vector4(C.x, C.z, 0, 0) : HU[0] }, uGi: { value: new THREE.Vector2(cg, sg) }, uNo: { value: NOR[j] }, uCe: { value: V(0, 0, 0) }, uQ: { value: V(0, 0, 0) }, uAl: { value: j ? new THREE.Vector2(0.10, -0.08) : new THREE.Vector2(-0.18, 0.12) }, uRa: { value: j ? 2.1 : 2.5 }, uRm: { value: j ? 2.2 : 2.7 } }), 22.5));

  // la sombra de los chorros: la misma cinta mirando al sol, a tramos (deja pasar parte de la luz)
  LZ.forEach((n, j) => { const o = partes['chorro_' + n]; o.castShadow = true; o.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: o.material.uniforms, side: THREE.DoubleSide, blending: THREE.NoBlending,
    vertexShader: /* glsl */`${COMUN} uniform int uJ; uniform float uSm; varying vec4 vJ; void main() { float s = uSm * position.x, k, k2; vec3 v, v2, p = vuelo(s, uJ, k, v), q = vuelo(s + .006, uJ, k2, v2), tg = normalize(q - p + v * 1e-4), sd = cross(tg, uSol); sd /= max(length(sd), .2); float l = length(v) * s, r = (.030 + .030 * l) * mix(.5, 1., k); vJ = vec4(s, position.y, k, llega(s, uJ)); gl_Position = projectionMatrix * viewMatrix * vec4(p + sd * position.y * r * 1.25, 1.); }`,
    fragmentShader: /* glsl */`#include <packing>
      varying vec4 vJ; void main() { if (vJ.z < .05 || vJ.x > vJ.w || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > .80 * (1. - vJ.y * vJ.y) + .05) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }` }); });

  // ================================================================ LO QUE CHORREA: la cortina que rebosa del alféizar, la lluvia bajo el dintel y lo que salta en la acera
  const YA = W.y - W.h / 2 - 0.03, rejilla = (n, m) => { const g = new THREE.PlaneGeometry(1, 1, n, m), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) + 0.5, 0.5 - p.getY(i)); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; };
  const HILOS = /* glsl */`uniform vec4 uHu; uniform float uYA;
    // cuánta agua sale por el punto X del alféizar en el instante te: unos cuantos chorretones que se mueven despacio
    float hilo(float X, float te) { vec4 n = textureLod(tR, vec3(X * .30 + .1, te * .34, .35), 0.), m = textureLod(tR, vec3(X * .95, te * .85, .62), 0.); return .52 + (n.r - .5) * 1.9 + (m.r - .5) * 1.2 - .30 * smoothstep(.70, 1., abs(X) / uHu.z) + .10 * X / uHu.z; }
    // cuánto tarda en rebosar cada tramo del alféizar
    float tarda(float X) { vec4 n = textureLod(tR, vec3(X * .36 + .55, .21, .83), 0.), m = textureLod(tR, vec3(X * 1.3 + .2, .47, .19), 0.); return clamp(.34 + (n.r - .5) * 1.7 + (m.r - .5) * .7, 0., .85); }
    // cae con su gravedad; cada jirón se va un poco a un lado y se separa de la pared
    vec3 caida(float X, float a, float te) { vec4 n = textureLod(tR, vec3(X * .50 + 3.3, te * .35, .12), 0.); return vec3(uHu.x + X + ((n.g - .5) * .50 + uVi.x * .14 * a) * a, uYA - .30 * a - 4.9 * a * a, .165 + (.14 + .60 * n.b) * a); }`;
  // el agua cae en «cometas»: la cabeza abajo, prieta, y detrás una cola que se deshace (así se ve cualquier salto de agua). Dos tamaños; te: cuándo dejó el alféizar
  malla('cortina', rejilla(72, 40), mat(/* glsl */`${COMUN}${HILOS} varying vec3 vP; varying vec3 vC; void main() { float a = position.y * 1.24, X = (position.x * 2. - 1.) * uHu.z; vP = caida(X, a, uT - a); vC = vec3(X, a, hh(a + tarda(X), 6).z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, /* glsl */`${COMUN}${HILOS} varying vec3 vP; varying vec3 vC;
    float cometa(float X, float te, float cw, float tp, float s) { float I = 0., xc = X / cw + s * 3.7, c = floor(xc); for (int k = -1; k < 2; k++) { float j = c + float(k); vec4 h = h4(vec2(j + 91., s)); float ph = te / (tp * (.75 + .5 * h.x)) + h.y * 17., n = floor(ph), f = ph - n; vec4 r = h4(vec2(j * 3.1 + 7., n + s * 31.)); float w = mix(.20, .62, sqrt(f)) * (.7 + .6 * r.w), u = abs(xc - j - .5 - (r.x - .5) * .9); I += smoothstep(0., .07, f) * exp(-2.7 * f) * (1. - f) * smoothstep(w, w * .15, u) * (.35 + 1.1 * r.y); } return I; }
    float masa(float X, float te, float a, float ro) { vec4 g = texture(tR, vec3(X * 3.1, te * 2.3, .77)), k = texture(tR, vec3(X * 8.7, te * 7.9, .33)); float h = hilo(X, te), cm = .80 * cometa(X + (g.r - .5) * .16, te + (g.b - .5) * .05, .25, .40, 1.) + .95 * cometa(X + (g.g - .5) * .07, te, .115, .27, 2.);
      return mix(h * 1.0 + (g.r - .5) * 1.0 + (k.r - .5) * 1.0 + (k.b - .5) * .4, cm * smoothstep(.05, .70, h) * 1.40 + .22 * smoothstep(.45, 1.1, h) + (g.r - .5) * .60 + (k.r - .5) * 1.05 + (k.a - .5) * .75, ro); }
    void main() { float X = vC.x, a = vC.y, F = vC.z, te = uT - a; if (F < .01 || vP.y < .15) discard; float ro = smoothstep(.06, .50, a), s = masa(X, te, a, ro), s2 = masa(X - .035, te - .010, a, ro), bl = smoothstep(.02, .34, a), um = mix(.46, .22, ro) + .40 * (1. - F), bo = smoothstep(1., .95, abs(X) / uHu.z) * smoothstep(1.24, 1.05, a);
      float den = smoothstep(um, um + mix(.55, .75, ro), s) * mix(.34, .80, bl), velo = smoothstep(.15, .95, hilo(X, te) + (texture(tR, vec3(X * 1.3, te * 1.1, .5)).r - .5) * .9) * F * mix(.10, .24, ro), al = clamp(den + velo * (1. - den), 0., 1.) * bo; if (al < .006) discard;
      vec3 c = mix(SOMBRA, CLARA, clamp(mix(.25, .48, bl) + 1.10 * (s - s2) + .30 * (s - um), 0., 1.)); gl_FragColor = vec4(c * al, al); }`, { uHu: { value: HU[0] }, uYA: { value: YA } }), 20);
  // clase 0: del alféizar a la acera · 1: del dintel, por dentro del hueco · 2: salpicadura donde cae la cortina · 3: la del agua que se escurre del contenedor
  malla('lluvia', siembra(6400, (i, r) => { const q = r(1), c = q < 0.50 ? 0 : q < 0.66 ? 1 : q < 0.86 ? 2 : 3; return [[r(2), r(3) * 2 - 1, [1.22, 0.62, 0.42, 0.40][c] * (c > 1 ? 0.7 + 0.6 * r(4) : 1), c], [[0.0045 + 0.010 * r(5) ** 3, 0.0040 + 0.007 * r(5) ** 3, 0.0030 + 0.006 * r(5) ** 2, 0.0030 + 0.007 * r(5) ** 2][c], r(6), r(7), i % 991]]; }), mat(/* glsl */`${COMUN}${HILOS}${TRAZO} uniform vec4 uCo;
    void main() { float c = uT / A.z + A.x, n = floor(c), a = (c - n) * A.z, te = uT - a; vec4 h = h4(vec2(mod(n, 977.) + 11., B.w)); gl_Position = vec4(2., 2., 2., 1.); float X = (A.y + (h.x - .5) * .3) * uHu.z; X = clamp(X, -uHu.z, uHu.z); vec3 p, v; float al;
      if (A.w < .5) { float F = hh(a + tarda(X), 6).z; if (h.y > F * smoothstep(.38, .82, hilo(X, te))) return; p = caida(X, a, te); p.xz += (h.zw - .5) * vec2(.10, .16) * (.3 + a); v = vec3(uVi.x * .2 * a, -.25 - 9.8 * a, .35); al = .50 + .45 * h.w; }
      else if (A.w < 1.5) { float F = hh(a, 6).z; if (h.y > F * smoothstep(.40, .75, hilo(X * .8 + 1.3, te))) return; p = vec3(uHu.x + X, uHu.y + uHu.w - .06 - 4.9 * a * a, mix(-.26, .05, B.y)); v = vec3(0., -9.8 * a, 0.); if (p.y < uHu.y - uHu.w) return; al = .55 + .4 * h.w; }
      else if (A.w < 2.5) { float F = hh(a + 1.19 + tarda(X), 6).z; if (h.y > F * smoothstep(.36, .78, hilo(X, te - 1.19))) return; p = caida(X, 1.19, te - 1.19); p.y = .15; float an = h.z * 6.2832; v = vec3(cos(an) * (.3 + 1.1 * B.y), .8 + 2.3 * B.z * h.w, sin(an) * (.3 + .9 * B.y) + .3); p += v * a; p.y -= 4.9 * a * a; v.y -= 9.8 * a; if (p.y < .15) return; al = (.35 + .5 * h.x) * (1. - a / A.z); }
      else { float F = hh(a, 6).w, s = A.y; if (h.y > F) return; p = vec3(uCo.x + s * .95 + (h.x - .5) * .3, .02, uCo.y + .62 + .45 * B.y * (1. - s * s)); float an = h.z * 6.2832; v = vec3(cos(an) * (.3 + 1.2 * B.y) + s * .8, .7 + 2.2 * B.z * h.w, abs(sin(an)) * (.3 + 1.2 * B.y) + .3); p += v * a; p.y -= 4.9 * a * a; v.y -= 9.8 * a; if (p.y < .01) return; al = (.35 + .5 * h.x) * (1. - a / A.z); }
      vec3 co = mix(vec3(.80, .835, .87), CLARA, h.z); co = mix(co, vec3(.50, .54, .58), step(h.w, .10) * .8); pinta(p, v, B.x * (.6 + .8 * h.w), 1. / 70., co, al, 3. + 10. * h.x); }`, TRAZO_F, { uHu: { value: HU[0] }, uYA: { value: YA }, uCo: { value: new THREE.Vector4(C.x, C.z, 0, 0) } }), 22);

  // ================================================================ LA FACHADA MOJADA: chorretones que oscurecen la pared, cada uno a su paso, y lo salpicado alrededor de la ventana
  function recorta(raiz, a, b) {                                                                             // los triángulos fijos de «raiz» que tocan la caja a–b y miran a la calle o hacia arriba
    const P = [], N = [], v = V(), n = V(), nm = new THREE.Matrix3(); raiz.updateMatrixWorld(true);
    raiz.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.normal || o.geometry.attributes.mov) return; const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, I = g.index, K = I ? I.count : p.count; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < K; i += 3) { const T3 = [0, 1, 2].map(k => { const j = I ? I.getX(i + k) : i + k; return [...v.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld), ...n.fromBufferAttribute(q, j).applyMatrix3(nm).normalize()]; }); let ok = T3.some(t => t[5] > 0.25 || t[4] > 0.5); for (let c = 0; c < 3 && ok; c++) ok = Math.max(...T3.map(t => t[c])) > a[c] && Math.min(...T3.map(t => t[c])) < b[c]; if (ok) for (const t of T3) { P.push(t[0], t[1], t[2]); N.push(t[3], t[4], t[5]); } } });
    if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
  }
  { const w = W.w + 3.2, y0 = SIT.ACERA.y, y1 = W.y + W.h / 2 + 1.1, xc = W.x + 0.35, g = (M && M.calle && recorta(M.calle.G, [xc - w / 2, y0, -0.24], [xc + w / 2, y1, 0.14])) || new THREE.PlaneGeometry(w, y1 - y0).translate(xc, (y0 + y1) / 2, 0.016);
    malla('pared', g, mat(/* glsl */`varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, /* glsl */`${COMUN} uniform vec4 uHu; uniform float uYA, uL, uFl, uSp, uSe; varying vec3 vP, vN;
      float vn(float x, float s) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(h4(vec2(i + 57., s)).x, h4(vec2(i + 58., s)).x, f); }
      // lenguas de agua: cada una baja por su sitio, se tuerce un poco, acaba en redondo y llega hasta donde llega. d: a cuánto está la orilla (m); k: cuántas pasan por aquí
      void lenguas(float X, float b, float cw, float an, float la, float s, inout float d, inout float k) { float c = floor(X / cw); for (int q = -2; q < 3; q++) { float j = c + float(q); vec4 h = h4(vec2(j + 131., s)), r = h4(vec2(j + 17., s + 5.)); float x0 = (j + .5 + (h.x - .5) * .8) * cw, ce = 1. - pow(min(1., abs(x0 - .08) / (uHu.z + .06)), 4.); if (ce <= 0. || h.w > .86) continue;
          float g = clamp(1. - exp(-max(0., uL - .35 * r.x) / (.75 + .8 * r.y)), 0., 1.), L = g * la * (.25 + 1.05 * h.y * h.y) * (.35 + .65 * ce), w = an * (.35 + 1.0 * h.z) * mix(1.1, .72, clamp(b / max(L, .1), 0., 1.)), x = x0 + (vn(b * .55, j + s * 9.) - .5) * cw * .9 * smoothstep(0., 1.5, b) + (vn(b * 1.9, j + s * 11.) - .5) * .05;
          float e = length(vec2(abs(X - x), max(0., b - max(L - w, 0.)))) - w; k += smoothstep(.02, -.06, e) * smoothstep(-.02, .05, L); d = min(d, L > .02 ? e : 9.); } }
      void main() { float X = vP.x - uHu.x, y = vP.y, b = uYA + .02 - y; if (abs(X) < uHu.z && abs(y - uHu.y) < uHu.w) discard; float px = fwidth(y), kf = smoothstep(.05, .012, px); vec4 q2 = rl(vec3(X * .9, y * .40, .27), .9, px), g = rl(vec3(vP.xy * 1.9, .33), 1.9, px), f = rl(vec3(vP.xy * 7.1, .83), 7.1, px);
        float w = 0., osc = 0., k = 0., cor = 0.; if (b > 0.) { float d = max(b - (1. - exp(-uL * 1.6)) * (.35 + 1.1 * vn(X * 1.3, 3.) + .5 * vn(X * 4.1, 4.)), abs(X) - uHu.z + .03); lenguas(X, b, .46, .205, 9.2, 1., d, k); lenguas(X + .11, b, .33, .115, 8.6, 6., d, k); lenguas(X, b, .21, .058, 8.0, 2., d, k); lenguas(X, b, .13, .020, 6.5, 3., d, k); d += ((g.r - .5) * .055 + (f.r - .5) * .025) * kf; w = smoothstep(.012 + px, -.045 - px, d);
          cor = smoothstep(.7, 2.2, k); osc = .22 + .085 * min(k, 2.5) * .8 + .10 * (q2.r - .5) + .05 * (g.g - .5) * kf; }
        // lo salpicado alrededor de la ventana (más por la derecha, adonde empuja el chorro)
        vec2 ev = max(abs(vec2(X - .22, y - uHu.y - .05)) - uHu.zw, 0.); float ds = length(ev * vec2(1., .85)), sa = smoothstep(.10, 1.0, .92 - ds * mix(2.6, 1.35, uSp) + (g.r - .5) * .8 + (q2.r - .5) * .7 + (f.r - .5) * .35 * kf) * smoothstep(0., .25, uSp) * .24;
        // lo que salpica la acera moja el pie de la pared
        float pie = smoothstep(.75, .05, vP.y - .14 + (g.r - .5) * .5 + (q2.r - .5) * .5 + .35 * smoothstep(uHu.z - .3, uHu.z + .9, abs(X))) * smoothstep(.9, 1.8, uL) * .22;
        // en el cristal, la persiana y el cierre de chapa se nota menos; en las repisas, entero
        float al = (1. - (1. - w * osc) * (1. - sa * (1. - .6 * w)) * (1. - pie * (1. - .6 * w))) * (1. - .22 * uSe * (.4 + 1.2 * q2.g)) * (vP.z < -.06 && vN.y < .5 ? .5 : 1.); if (al < .005) discard;
        float br = uFl * w * cor * smoothstep(.62, .92, rl(vec3(X * 4.7 + (g.g - .5) * .28, (y + uT * 2.6) * 1.15, .9), 4.7, px).r); vec3 c = vec3(.075, .066, .058) * al + vec3(.93, .96, 1.) * br * .30; gl_FragColor = vec4(c, clamp(al + br * .26, 0., 1.)); }`, { uHu: { value: HU[0] }, uYA: { value: YA }, uL: { value: 0 }, uFl: { value: 0 }, uSp: { value: 0 }, uSe: { value: 0 } }, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 2); }

  // ================================================================ EL SUELO MOJADO: película oscura y charcos que reflejan la fachada. Lee lo que hay pintado debajo y lo moja (más oscuro y con más color)
  const HC = n => SIT.HUECOS[n].p, tras = d => t => S.mojado(t - (d - TB.h1)), LC = SIT.LANZAS.calle.p, crece = (a, b) => t => Math.sqrt(sm(a, b, t));
  const ZONAS = [   // x, z, medio largo (negativo: avanza desde su principio), medio ancho, giro, nivel(t) y cuánto se encharca (0–1)
    [HC(1)[0] + 0.15, HC(1)[2] + 0.18, 1.15, 0.62, 0.5, tras(TB.h1), 0.50], [HC(2)[0] - 0.05, HC(2)[2] + 0.16, 1.05, 0.58, -0.5, tras(TB.h2), 0.50], [HC(3)[0] + 0.08, HC(3)[2] - 0.02, 1.30, 0.86, 0.25, tras(TB.h3), 0.60], [HC(3)[0] - 0.55, HC(3)[2] + 1.05, 0.75, 0.40, -0.6, tras(TB.h3 + 0.5), 0.45],
    [LC[0] - 0.05, LC[2] - 0.1, 0.95, 0.70, 0.3, tras(TB.lanza), 0.45], [C.x + 0.10, C.z + 0.55, 2.35, 1.45, 0.05, crece(TB.chorro + 0.2, TB.corta + 1.2), 0.62], [C.x + 2.35, SIT.ACERA.z1 + 0.20, -2.75, 0.24, 0.0, crece(TB.chorro + 0.9, TB.corta + 4.5), 0.95],
    [W.x + 0.05, 1.05, 2.55, 1.25, 0.0, crece(TB.chorro + 1.1, TB.corta + 1.2), 0.55], [W.x - 0.9, 3.0, -1.8, 0.55, 1.45, crece(TB.corta - 0.3, TB.corta + 2.4), 0.65], [SIT.LANZAS.balcon.p[0] + 0.25, 1.25, 0.8, 0.42, 0.1, crece(TB.corta, TB.corta + 2.4), 0.30],
  ], NZ = ZONAS.length, UZ = { a: ZONAS.map(z => new THREE.Vector4(z[0], z[1], 1 / z[2], 1 / z[3])), b: ZONAS.map(z => new THREE.Vector4(Math.cos(z[4]), Math.sin(z[4]), 0, z[6])) };
  const geoSuelo = (() => { const p = [], v = [], id = [], P = 0.4, Z1 = SIT.ACERA.z1, cerca = (x, z) => ZONAS.some(q => { const a = x - q[0], b = z - q[1], c = Math.cos(q[4]), s = Math.sin(q[4]); return Math.hypot((a * c + b * s) / (Math.abs(q[2]) + P * 0.7), (-a * s + b * c) / (q[3] + P * 0.7)) < 1.62; });
    const cara = (A, B, C_, D, k) => { const o = p.length / 3; p.push(...A, ...B, ...C_, ...D); v.push(k, k, k, k); id.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (let i = -20; i < 32; i++) for (let j = 0; j < 62; j++) { const x = i * P, alto = j * P < Z1 - 0.01, z0 = j * P, z1 = alto ? Math.min(Z1, z0 + P) : z0 + P, zz = !alto && z0 < Z1 ? Z1 : z0; if (z1 - zz < 0.01 || !cerca(x + P / 2, (zz + z1) / 2)) continue; const y = alto ? SIT.ACERA.y + 0.005 : 0.006; cara([x, y, z1], [x + P, y, z1], [x + P, y, zz], [x, y, zz], 0); if (alto && z1 >= Z1 - 0.001) cara([x, 0.006, Z1 + 0.004], [x + P, 0.006, Z1 + 0.004], [x + P, y, Z1 + 0.004], [x, y, Z1 + 0.004], 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('canto', new THREE.Float32BufferAttribute(v, 1)); g.setIndex(id); return g; })();
  const nada = new THREE.DataTexture(new Uint8Array([150, 146, 140, 255]), 1, 1); nada.needsUpdate = true;
  const uS = { uB: { value: nada }, uRe: { value: nada }, uRes: { value: new THREE.Vector2(1, 1) }, uZa: { value: UZ.a }, uZb: { value: UZ.b }, uSe: { value: 0 }, uBo: { value: 0 }, uAg: { value: 0 }, uFo: { value: new THREE.Vector4(C.x + 0.12, C.z + 0.62, 0, 1) }, uAc: { value: new THREE.Vector4(W.x, 0.85, 0, 0) }, uCo: { value: new THREE.Vector4(C.x, C.z, cg, sg) } };
  const suelo = malla('suelo', geoSuelo, mat(/* glsl */`attribute float canto; varying vec3 vP; varying float vK; void main() { vP = position; vK = canto; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, /* glsl */`${COMUN} uniform sampler2D uB, uRe; uniform vec2 uRes; uniform vec4 uZa[${NZ}], uZb[${NZ}], uFo, uAc, uCo; uniform float uSe, uBo, uAg; varying vec3 vP; varying float vK;
    // a qué distancia corta el rayo una caja del contenedor (en sus ejes); −1 si no la toca
    float caja(vec3 o, vec3 d, vec3 a, vec3 b) { o -= vec3(uCo.x, 0., uCo.y); o.xz = vec2(o.x * uCo.z - o.z * uCo.w, o.x * uCo.w + o.z * uCo.z); d.xz = vec2(d.x * uCo.z - d.z * uCo.w, d.x * uCo.w + d.z * uCo.z); vec3 p = (a - o) / d, q = (b - o) / d, m = min(p, q), n = max(p, q); float t0 = max(m.x, max(m.y, m.z)), t1 = min(n.x, min(n.y, n.z)); return t1 > max(t0, 0.) ? max(t0, .001) : -1.; }
    // ondas de gotas que caen: anillos que se abren en celdas de «m» metros
    vec2 anillos(vec2 q, float m, float s) { vec2 o = vec2(0.), c = floor(q / m); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 e = c + vec2(x, y); vec4 h = h4(e + s); float ph = fract(uT * (1.1 + .9 * h.z) + h.w), r = ph * m * 1.3; vec2 d = q - (e + .15 + .7 * h.xy) * m; float l = length(d); o += d / max(l, .001) * sin((l - r) * 6.2832 / (m * .16)) * exp(-pow((l - r) / (m * .10), 2.)) * (1. - ph) * (1. - ph); } return o; }
    void main() { vec2 q = vP.xz; float D = 9., su = 1e-4, lv = 0.; for (int i = 0; i < ${NZ}; i++) { vec4 a = uZa[i], b = uZb[i]; if (b.z < .01) continue; vec2 r = q - a.xy; vec2 rl_ = vec2(r.x * b.x + r.y * b.y, -r.x * b.y + r.y * b.x) * vec2(abs(a.z), a.w); if (a.z < 0.) rl_.x += (1. - b.z) * 1.05; float d = length(rl_) / mix(.25, 1., b.z), e = exp(-5. * d); D = min(D, d); lv += e * b.w * smoothstep(.05, .9, b.z); su += e; } lv /= su;
      if (D < 1.62) {
        float pa = min(fwidth(q.x), fwidth(q.y)), px = max(fwidth(q.x), fwidth(q.y)), pm = sqrt(pa * px), kg = smoothstep(.10, .03, px), kf = smoothstep(.030, .007, px); vec4 n = rl(vec3(q * .15, .31), .15, pm), m = rl(vec3(q * .52, .57), .52, pm), g = rl(vec3(q * 1.9, .13), 1.9, pm), f = rl(vec3(q * 7.3, .83), 7.3, pm);
        float d = D + (n.r - .5) * .75 + (m.r - .5) * .42 + (g.r - .5) * .17 * kg + (f.r - .5) * .09 * kf + uSe * .10, w = smoothstep(1.03, .91, d);
        if (d > .84 && px < .06) { vec2 ce = q / .15; vec4 z = h4(floor(ce) + 37.); float ra = .05 + .27 * z.z * z.z, dd = length(fract(ce) - .5 - (z.xy - .5) * .44); w = max(w, smoothstep(ra, ra * .62, dd + (f.r - .5) * .05) * step(z.w, smoothstep(1.55, .90, d) * .8) * .86 * smoothstep(.06, .02, px)); }
        if (w > .004) {
          vec2 uv = gl_FragCoord.xy / uRes; vec3 bg = textureLod(uB, uv, 0.).rgb; if (vK > .5) { vec4 s = rl(vec3(q.x * 2.3, vP.y * .8, .4), 2.3, pm); w *= smoothstep(.95, .6, d + (s.r - .5) * .8); vec3 c = pow(bg, vec3(1.25)) * .70; gl_FragColor = vec4(c * w, w); return; }
          float nl = uBo * clamp(log2(.014 / pm), 0., 5.), pie; vec2 e1 = exp2(nl) * vec2(.35, .35) / uRes; vec3 li = nl < .3 ? bg : (textureLod(uB, uv + e1, nl).rgb + textureLod(uB, uv - e1, nl).rgb + textureLod(uB, uv + vec2(e1.x, -e1.y), nl).rgb + textureLod(uB, uv + vec2(-e1.x, e1.y), nl).rgb) * .25; pie = dot(bg - li, vec3(.33));
          float ho = .5 + 1.45 * (.5 * n.g + .32 * m.g + .18 * mix(.5, g.g, kg) - .5) + (f.g - .5) * .05 * kf + clamp(pie, -.03, .12) * .55 * smoothstep(.0055, .0025, px), um = mix(.22, .52, lv) - .17 * smoothstep(.30, 1., d), bl = .012 + px * 1.1, ch = smoothstep(um + bl, um - bl, ho) * smoothstep(.55, .95, w), bo = ch * (1. - ch) * 4.;
          float af = uFo.z * exp(-dot(q - uFo.xy, q - uFo.xy) * .75), ac = uAc.z * exp(-pow((q.x - uAc.x) / 1.7, 2.) - pow((q.y - uAc.y) / .6, 2.)), ag = clamp(af + ac, 0., 1.);
          vec4 o1 = rl(vec3(q * .8 + vec2(uT * .05, -uT * .03), uT * .045), .8, max(pm, .09)), o2 = rl(vec3(q * 2.6 - vec2(uT * .09, uT * .05), uT * .10 + .4), 2.6, max(pm, .035)); vec2 on = ((o1.rg - .5) * .022 + (o2.rg - .5) * .014) * mix(.35, 1., uAg);
          if (ag > .02) { vec4 o3 = rl(vec3(q * 4.7, uT * 1.9), 4.7, pm); on += ((o3.rg - .5) * .42 * af + anillos(q, .16, 3.) * .10 * kg) * ag; } on = mix((f.rg - .5) * .26 * kf + (g.rg - .5) * .05, on, ch);
          vec3 vd = normalize(vP - cameraPosition), N = normalize(vec3(on.x, 1., on.y)), r = reflect(vd, N); r.y = max(r.y, .03); float tf = vP.z / max(-r.z, .03); vec2 h = vP.xy + r.xy * tf; vec3 re = textureLod(uRe, vec2(h.x / 32. + .5, h.y / 24.), mix(7.2, .5, ch)).rgb; { float y = dot(re, vec3(.30, .55, .15)); re = mix(mix(vec3(y), re, .30), vec3(.73, .81, .91) * (.50 + .62 * y), .62); } re = mix(re, vec3(.66, .76, .87), smoothstep(23.2, 24.4, h.y)); { float t1 = caja(vP, r, vec3(-.64, .20, -.47), vec3(.64, 1.0, .46)), t2 = caja(vP, r, vec3(-.60, .9, -.56), vec3(.60, 1.75, -.42)); if (t1 > 0.) re = mix(vec3(.11, .17, .12), vec3(.05), smoothstep(.55, .9, vP.y + r.y * t1)); else if (t2 > 0.) re = vec3(.07); }
          float co = clamp(-dot(vd, N), 0., 1.), F = .02 + .98 * pow(1. - co, 5.); bg = mix(bg, li, .92 * ch); float cl = smoothstep(.10, .13, vP.y);
          vec3 hu = pow(bg, vec3(mix(1.32, 1.55, cl))) * mix(mix(.88, .80, cl), .72, ch), L = pow(hu, vec3(2.2)) + pow(re, vec3(2.2)) * F * mix(.20, 2.7, ch); L *= 1. - .05 * bo; vec3 c = pow(L, vec3(1. / 2.2));
          // espuma blanca al pie del contenedor mientras le cae el chorro: manchas que se abren desde el golpe
          if (uFo.z > .01) { vec2 e = q - uFo.xy; float R = length(e * vec2(.60, 1.)) / uFo.w; vec4 s = abre2(vec3(e.x, .3, e.y), 1.9, .85, px), s2 = abre2(vec3(e.y, .7, e.x), 3.1, 2.3, px); float ce = smoothstep(.0, 1.05, s.b * .7 + s.r * .6 + s2.r * .40 + 1.00 - 1.95 * R), hi = smoothstep(.45, 1., 1. - abs(s.r * 1.7 + s2.r * .9)) * smoothstep(1.5, .5, R) * smoothstep(-.45, .35, s.b + s2.g * .4), es = clamp(ce * .90 + hi * .13, 0., 1.) * uFo.z; c = mix(c, mix(vec3(.66, .71, .75), vec3(.95, .97, .98), clamp(.55 + s2.r * 1.4 + s.r, 0., 1.)), clamp(es, 0., .95)); w = max(w, es); }
          gl_FragColor = vec4(c * w, w); return; } }
      discard; }`, uS, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), 2.5);
  // three no rehace los niveles de detalle de una copia de pantalla: se hacen aquí
  const niveles = (r, x) => { const gl = r.getContext(), p = r.properties.get(x).__webglTexture; if (!p) return; r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, p); gl.generateMipmap(gl.TEXTURE_2D); r.state.unbindTexture(); };
  // copia de lo ya pintado (todo lo opaco) justo antes de pintar el suelo mojado
  const _t = new THREE.Vector4(), _c = V(), fondos = {};
  suelo.onBeforeRender = (r, _, ca) => {
    r.getCurrentViewport(_t); const w = Math.round(_t.z), h = Math.round(_t.w), k = w + 'x' + h; let f = fondos[k]; if (!f) { f = fondos[k] = new THREE.FramebufferTexture(w, h); f.generateMipmaps = true; f.minFilter = THREE.LinearMipmapLinearFilter; f.magFilter = THREE.LinearFilter; }
    r.copyFramebufferToTexture(f); const m = 2 * Math.tan((ca.fov || 40) * Math.PI / 360) / h; ca.getWorldPosition(_c); uS.uBo.value = +ZONAS.some(z => Math.hypot(_c.x - z[0], _c.y, _c.z - z[1]) * m < 0.0062); if (uS.uBo.value) niveles(r, f); uS.uB.value = f; uS.uRes.value.set(w, h); suelo.material.uniformsNeedUpdate = true;
  };
  // la fachada tal como se ve de frente, para los reflejos: se pinta una sola vez, al empezar
  let refl = null; const camF = new THREE.OrthographicCamera(-16, 16, 24, 0, 0.1, 80); camF.position.set(0, 0, 45);
  function retrata() {
    const pr = renderer.getPixelRatio(), w = Math.min(1024, _s.x), h = Math.min(768, _s.y), antes = []; for (const o of scene.children) if (o.isGroup && !(M && M.calle && o === M.calle.G)) { antes.push([o, o.visible]); o.visible = false; }
    const vp = renderer.getViewport(new THREE.Vector4()); renderer.setViewport(0, 0, w / pr, h / pr); renderer.render(scene, camF); refl = new THREE.FramebufferTexture(w, h); refl.generateMipmaps = true; refl.minFilter = THREE.LinearMipmapLinearFilter; refl.magFilter = THREE.LinearFilter; renderer.copyFramebufferToTexture(refl); niveles(renderer, refl); uS.uRe.value = refl; renderer.setViewport(vp); for (const [o, v] of antes) o.visible = v;
  }

  // ================================================================ GOTAS CONTADAS (en la CPU): el goteo de la ventana, cada vez más espaciado; lo que escurre de las lanzas y del contenedor; y la que cae de la lanza seca
  const KN = 260, kA = new Float32Array(KN * 4), kB = new Float32Array(KN * 4), kg = new THREE.InstancedBufferGeometry(); let kn = 0; kg.setAttribute('position', new THREE.Float32BufferAttribute([-1.6, -0.08, 0, 1.6, -0.08, 0, 0, 1.36, 0], 3)); kg.setIndex([0, 1, 2]);
  kg.setAttribute('A', new THREE.InstancedBufferAttribute(kA, 4).setUsage(THREE.DynamicDrawUsage)); kg.setAttribute('B', new THREE.InstancedBufferAttribute(kB, 4).setUsage(THREE.DynamicDrawUsage)); kg.instanceCount = 0;
  malla('goteo', kg, mat(/* glsl */`${COMUN}${TRAZO} void main() { pinta(A.xyz, B.xyz, A.w, 1. / 70., mix(vec3(.80, .85, .89), CLARA, fract(A.x * 7.3)), B.w, 1.); }`, TRAZO_F), 22);
  const gota = (x, y, z, r, vx, vy, vz, al) => { if (kn >= KN || al < 0.02) return; const o = kn++ * 4; kA.set([x, y, z, r], o); kB.set([vx, vy, vz, al], o); };
  // una gota suelta en t0 desde (x, y, z) con velocidad v: cae y, al tocar el suelo (o el del balcón), da tres saltitos
  const cae = (t, t0, x, y, z, v, r, al, s) => { const a = t - t0; if (a < 0) return; const vy = v[1], B = SIT.BALCON, tb = y > B.y ? (vy + Math.sqrt(vy * vy + 2 * G9 * (y - B.y))) / G9 : 9, enB = tb < 9 && x + v[0] * tb < B.x1 && x + v[0] * tb > B.x0 && z + v[2] * tb < B.z1, su = enB ? B.y + 0.01 : SIT.hT(x, z) + 0.005, tf = (vy + Math.sqrt(vy * vy + 2 * G9 * Math.max(0, y - su))) / G9; if (z + v[2] * Math.min(a, tf) < 0.03 && z > 0.03) return; if (a < tf) return gota(x + v[0] * a, y + vy * a - G9 / 2 * a * a, z + v[2] * a, r, v[0], vy - G9 * a, v[2], al);
    const b = a - tf; if (b < 0.2) for (let q = 0; q < 3; q++) { const g = az(s, q) * 6.283, u = 0.35 + 0.5 * az(s, q + 5), w = 0.9 + 0.5 * az(s, q + 9); gota(x + v[0] * tf + Math.cos(g) * u * b, su + w * b - G9 / 2 * b * b, z + v[2] * tf + Math.sin(g) * u * b, r * 0.5, Math.cos(g) * u, w - G9 * b, Math.sin(g) * u, al * 0.8 * (1 - b / 0.2)); } };
  const FUENTES = [], fu = (n, f) => { for (let i = 0; i < n; i++) FUENTES.push(f(i, q => az(i * 3.7 + n, q))); };      // { x, y, z, t0, p: cada cuánto al principio, g: cuánto se va espaciando }
  fu(13, (i, r) => ({ x: W.x + ((i + 0.5 + 0.7 * (r(1) - 0.5)) / 13 * 2 - 1) * (W.w / 2 + 0.03), y: YA - 0.03, z: 0.17, t0: TB.corta + 0.5 + 0.8 * r(2), p: 0.13 + 0.24 * r(3), g: 0.075 + 0.05 * r(4), r: 0.0065 + 0.003 * r(5) }));      // el alféizar
  fu(8, (i, r) => ({ x: W.x + ((i + 0.5 + 0.7 * (r(1) - 0.5)) / 8 * 2 - 1) * (W.w / 2 - 0.1), y: W.y + W.h / 2 - 0.05, z: -0.20 + 0.22 * r(6), t0: TB.corta + 0.3 + 0.6 * r(2), p: 0.15 + 0.25 * r(3), g: 0.09 + 0.05 * r(4), r: 0.0055 + 0.003 * r(5) }));      // el dintel
  fu(8, (i, r) => ({ x: C.x + ((i + 0.5 + 0.6 * (r(1) - 0.5)) / 8 * 2 - 1) * 0.60, y: 0.32 + 0.35 * r(6), z: C.z + 0.56, t0: TB.corta + 0.2 + 0.4 * r(2), p: 0.12 + 0.2 * r(3), g: 0.12 + 0.06 * r(4), r: 0.0055 + 0.003 * r(5) }));      // el contenedor
  fu(4, (i, r) => ({ x: SIT.BALCON.x1 - 0.12 - 0.5 * i * r(1), y: SIT.BALCON.y - 0.17, z: SIT.BALCON.z1 - 0.02, t0: TB.corta + 0.5 + 0.8 * r(2), p: 0.3 + 0.35 * r(3), g: 0.12 + 0.05 * r(4), r: 0.006 }));      // el canto del balcón
  function goteo(t) {
    kn = 0;
    if (t > TB.corta) for (let i = 0; i < FUENTES.length; i++) { const f = FUENTES[i]; if (t < f.t0) continue; const n1 = Math.log(1 + (t - f.t0) * f.g / f.p) / f.g, n0 = Math.log(1 + Math.max(0, t - f.t0 - 1.5) * f.g / f.p) / f.g; for (let n = Math.floor(n0); n <= n1; n++) cae(t, f.t0 + f.p * (Math.exp(n * f.g) - 1) / f.g + 0.4 * f.p * (az(i, n % 97) - 0.5), f.x + 0.02 * (az(n, i) - 0.5), f.y, f.z, [0.02 * (az(i, n % 83 + 7) - 0.5), 0, 0.05], f.r * (0.8 + 0.4 * az(n, 3)), 0.9, i * 31 + n % 211); }
    // al cerrar, a cada lanza le queda un hilillo y después gotas; seca, la de la calle suelta una en «no llega» (y la del balcón, otra)
    for (const n of LZ) { const e0 = TB.corta + 0.26; if (t > e0 && t < e0 + 5) for (let i = 0; i < 46; i++) { const u = i / 45, t0 = e0 + 0.62 * u + (u > 0.7 ? (u - 0.7) ** 2 * 26 : 0), a = t - t0; if (a < 0 || a > 1.4) continue; const L = S.lanza(n, t0), k = 0.55 + 1.5 * (1 - u) ** 2; cae(t, t0, L.p[0], L.p[1], L.p[2], [L.d[0] * k, L.d[1] * k, L.d[2] * k], 0.0085 - 0.003 * u, 0.92, i + 400); }
      for (const [j, t0] of [[0, T.agua1 - 0.05], [1, T.nollega]]) { const L = S.lanza(n, t0), a = t - t0; if (a > -0.4 && a < 0) gota(L.p[0], L.p[1] - 0.012 + 0.012 * a, L.p[2], 0.008 * sm(-0.4, -0.05, a), 0, -0.4, 0, 0.95); else if (a >= 0 && a < 1.6) cae(t, t0, L.p[0], L.p[1] - 0.02, L.p[2], [0, 0, 0], 0.008, 0.95, 700 + j); } }
    kg.instanceCount = kn; kg.attributes.A.needsUpdate = kg.attributes.B.needsUpdate = true; ver('goteo', kn > 0);
  }

  // ================================================================ un fotograma
  const _s = new THREE.Vector2();
  function set(t, cm) {
    const c = cm || cam, on = t > TB.chorro - 0.02 && t < TB.corta + 3.4; renderer.getDrawingBufferSize(_s); if (!refl) retrata();
    U.uT.value = t; U.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / _s.y; U.uFu.value = S.fuegoV(t);
    if (on) historia(t);
    LZ.forEach((n, j) => {
      const vivo = on && edadV[n] > 0; partes['chorro_' + n].material.uniforms.uSm.value = edadV[n] + 0.02; ver('chorro_' + n, vivo); ver('gotas_' + n, on && t < TB.corta + 1.9); ver('corona_' + n, on && t < TB.corta + 2.2);
      const u = partes['nube_' + n].material.uniforms, o = ((4 + j) * NH) * 4; u.uQ.value.set(hd[o], hd[o + 1], hd[o + 2]); u.uCe.value.copy(u.uQ.value).add(j ? V(0, 0.35, 0.35) : V(0.1, -0.15, 0.3)); ver('nube_' + n, on && t < TB.corta + 1.7);
    });
    ver('cortina', on); ver('lluvia', on);
    const seca = sm(TB.corta + 3, T.end, t), w = partes.pared.material.uniforms; ver('pared', t > TB.chorro + 0.2); w.uL.value = Math.max(0, t - TB.chorro - 0.30); w.uFl.value = on ? rebosa(t, 0.1) : 0; w.uSp.value = sm(TB.chorro + 0.2, TB.corta, t); w.uSe.value = seca;
    ver('suelo', t > TB.h1); if (suelo.visible) { ZONAS.forEach((z, i) => { UZ.b[i].z = z[5](t); }); uS.uSe.value = seca; uS.uAg.value = t < TB.corta ? 1 : Math.exp(-(t - TB.corta) / 1.2); uS.uFo.value.z = on ? Math.max(sm(0.05, 0.7, KG.calle), 0.8 * rebosa(t, 0) ** 1.5) : 0; uS.uFo.value.w = 0.25 + 1.25 * (1 - Math.exp(-Math.max(0, t - TB.chorro - 0.26) / 0.5)); uS.uAc.value.z = Math.max(on ? rebosa(t, 1.1) : 0, 0.35 * sm(TB.chorro + 1, TB.corta, t) * (1 - 0.8 * seca)); }
    goteo(t);
  }
  return { G, set, partes };
}
