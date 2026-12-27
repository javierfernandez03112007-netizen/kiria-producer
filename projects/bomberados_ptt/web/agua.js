// AGUA.JS — «Le cortan el agua»: el chorro del cañón, su golpe, cómo muere, cómo vuelve, el vapor, lo que chorrea, la fachada y la calle mojadas.
//   const A = await makeAgua(THREE, R, { scene, E, renderer, S, T, cam, M, SIT });   A.set(t, cam)  en cada fotograma, con la cámara ya puesta y ANTES de renderer.render
// Todo en la tarjeta gráfica y función pura de t: cada gota sabe cuándo nació (t − edad), con cuánta agua y a qué velocidad salió entonces, de dónde y hacia dónde apuntaba el cañón
// (M.escala.boca): va en una textura de historia de 241 × 4 (4 s a 1/60 s), con el sitio y la fuerza de cada golpe. Al cortar, lo que sale va cada vez más despacio: la parábola se acorta sola,
// se estira, se rompe en goterones y cae al vacío; al volver, la punta avanza. El ruido va con S.reloj(t): el último fotograma es el primero.
// Orden de pintado: pared 2 · suelo 2,5 · cortina 20 · chorro 21 · gotas 22 · golpe 23 · nube del golpe y vapor (juntos, en un pase aparte de 360 × 640) 24
import { cl, mx, sm } from './estado.js';

const G9 = 9.8, V0 = 21, EH = 4, NH = 241, PASO = EH / (NH - 1), FILAS = 4;                    // gravedad · velocidad de salida (m/s) · historia: 4 s a 1/60 s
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
uniform sampler2D uH; uniform sampler3D tR; uniform vec3 uSol, uVi; uniform float uT, uPx, uFu; uniform vec4 uHu;
vec4 hh(float a, int f) { float x = clamp(a * ${(1 / PASO).toFixed(1)}, 0.0, ${(NH - 1).toFixed(1)}); int i = int(x); return mix(texelFetch(uH, ivec2(i, f), 0), texelFetch(uH, ivec2(min(i + 1, ${NH - 1}), f), 0), x - float(i)); }
vec4 r0(vec3 p) { return textureLod(tR, p, 0.); }
vec4 rl(vec3 p, float k, float px) { return textureLod(tR, p, log2(max(1., px * k * 64.))); }
vec4 h4(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float azF(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// dónde está ahora lo que salió del cañón hace «s» segundos · k: cuánta agua salía entonces
vec3 vuelo(float s, out float k, out vec3 v) { vec4 P = hh(s, 0), D = hh(s, 1); k = P.w; v = D.xyz * D.w; vec3 p = P.xyz + v * s; p.y -= 4.9 * s * s; v.y -= 9.8 * s; return p; }
bool enPared(vec3 p) { return p.z < .05 && (abs(p.x - uHu.x) > uHu.z || abs(p.y - uHu.y) > uHu.w); }
// ruido que se abre desde el golpe hacia fuera, en dos fases que se relevan: bultos que crecen, sin rayas ni anillos
vec4 abre2(vec3 r, float f, float e, float px) { vec2 x = uT * f + vec2(0., .5), k = floor(x), h = x - k, w = 1. - abs(2. * h - 1.), z = .55 + 1.15 * h; r *= e; return ((rl(r / z.x + vec3(.37, .11, .73) * k.x, e / z.x, px) - .5) * w.x + (rl(r / z.y + vec3(.71, .53, .29) * k.y + .31, e / z.y, px) - .5) * w.y) / length(w); }
const vec3 SOMBRA = vec3(0.560, 0.635, 0.715), CLARA = vec3(0.985, 0.992, 1.0);
`;
// una gota: triángulo alargado en el sentido en que va, que mira a la cámara; «gr», medio ancho (m); si es más fina que un píxel, se pinta más transparente
const TRAZO = /* glsl */`
attribute vec4 A, B; varying vec4 vC; varying vec2 vQ; varying float vF;
void pinta(vec3 p, vec3 v, float gr, float t, vec3 co, float al, float f) {
  vec3 cd = cameraPosition - p; float D = length(cd); cd /= D; float V = length(v); vec3 d = v / max(V, .01), sd = cross(d, cd); sd /= max(length(sd), .2);
  float an = max(gr, uPx * D * .62), la = max(V * t, uPx * D * 1.3) + gr * 1.5; vF = f; vC = vec4(co, al * pow(clamp(gr / an, 0., 1.), .62)); vQ = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(p + sd * position.x * an - d * position.y * la, 1.0);
}`;
const TRAZO_F = /* glsl */`varying vec4 vC; varying vec2 vQ; varying float vF;
void main() { float a = vC.a * max(0., 1. - vQ.x * vQ.x) * smoothstep(0., .16, vQ.y) * smoothstep(1., .72, vQ.y) * (.76 + .36 * sin(vQ.y * vF + vF * 5.)); if (vF == 0.) a = vC.a * smoothstep(1., .55, length(vec2(vQ.x, vQ.y * 2. - 1.))); if (a < .006) discard; gl_FragColor = vec4(vC.rgb * a, a); }`;

export async function makeAgua(THREE, R, { scene, E, renderer, S, T, cam, M, SIT }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), { TB } = S, H2 = SIT.HUECOS[1], BL = SIT.BLANCO, G = new THREE.Group(); G.name = 'agua';
  const hd = new Float32Array(NH * FILAS * 4), hist = new THREE.DataTexture(hd, NH, FILAS, THREE.RGBAFormat, THREE.FloatType); hist.minFilter = hist.magFilter = THREE.NearestFilter; hist.needsUpdate = true;
  const sol = (E && E.dir ? E.dir.clone() : V(-0.498, 0.742, 0.449)).normalize(), PREM = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const HU = new THREE.Vector4((H2.x0 + H2.x1) / 2, (H2.y0 + H2.y1) / 2, (H2.x1 - H2.x0) / 2, (H2.y1 - H2.y0) / 2), YA = H2.y0 - 0.03;
  const U = { uH: { value: hist }, tR: { value: ruido3(THREE) }, uSol: { value: sol }, uVi: { value: V(...SIT.VIENTO) }, uT: { value: 0 }, uPx: { value: 0.001 }, uFu: { value: 1 }, uHu: { value: HU } };
  const mat = (vs, fs, u = {}, mas = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: vs, fragmentShader: fs, ...PREM, ...mas });
  const partes = {}, malla = (n, ge, m, orden, donde = G) => { const o = new THREE.Mesh(ge, m); o.frustumCulled = false; o.renderOrder = orden; o.name = n; o.visible = false; o.castShadow = o.receiveShadow = false; donde.add(o); partes[n] = o; return o; };
  const ver = (n, si) => { const o = partes[n]; o.visible = !!si && !o.no; };                                    // «no»: para apagar una parte en las pruebas

  // ================================================================ CUÁNTA AGUA SALE, CÓMO Y DÓNDE PEGA (en la CPU, 241 instantes por fotograma)
  const boca = t => (M && M.escala && M.escala.boca ? M.escala.boca(t) : (() => { const c = S.cesta(t).d, a = V(BL.x - SIT.MONITOR.x, BL.y - SIT.MONITOR.y, BL.z - SIT.MONITOR.z).normalize(); return { p: [SIT.MONITOR.x + a.x * 0.6 + c[0], SIT.MONITOR.y + a.y * 0.6 + c[1], SIT.MONITOR.z + a.z * 0.6 + c[2]], d: a.toArray() }; })());
  const rumbo = (x, z) => Math.atan2(x, -z);
  // lo que hay que girar y levantar para que, con su caída, dé en el blanco con toda la fuerza
  const COR = (() => { const b = boca(0), x = BL.x - b.p[0], y = BL.y - b.p[1], z = BL.z - b.p[2], h = Math.hypot(x, z), v2 = V0 * V0; return { g: rumbo(x, z) - rumbo(b.d[0], b.d[2]), e: Math.atan((v2 - Math.sqrt(v2 * v2 - G9 * (G9 * h * h + 2 * y * v2))) / (G9 * h)) - Math.asin(b.d[1]) }; })();
  // La frase 2 cuenta lo de «cinco segundos antes»: lo que ya caía por la fachada entonces también se ve
  const antes = (te, t) => t >= TB.atras && t < TB.vuelve && te < TB.atras, cam2 = (u, c, a) => Math.exp(-(((u - c) / a) ** 2));
  function sale(te, t) {                                                                                      // → { p, d, k: agua (0–1), v: m/s }
    let k, v; const u = te - TB.vuelve;
    if (antes(te, t)) { k = 1; v = V0; } else if (u < 0) { const m = 1 - cl(S.muere(te)), f = Math.pow(cl(1 - 2.3 * (1 - m)), 1.6); k = Math.pow(m, 0.55) * (0.34 + 0.66 * Math.pow(f, 0.4)); v = 1.0 + (V0 - 1.0) * f; }               // la fuerza se va enseguida; el agua que queda en el tubo tarda más
    else { k = Math.min(1, 0.75 * cam2(u, 0.035, 0.028) + 0.6 * cam2(u, 0.125, 0.022) + sm(0.17, 0.33, u)); v = V0 * (0.42 + 0.58 * sm(0.08, 0.36, u)); }                    // dos escupitajos de aire y agua, y revienta
    const b = boca(te), a = rumbo(b.d[0], b.d[2]) + COR.g, e = Math.asin(b.d[1]) + COR.e, c = Math.cos(e); return { p: b.p, d: [Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c], k, v };
  }
  const enHueco = (x, y) => Math.abs(x - HU.x) < HU.z - 0.03 && Math.abs(y - HU.y) < HU.w - 0.03, toca = (x, y, z) => (z < 0.05 && !enHueco(x, y)) || z < -0.30 || y < 0.16;
  function vuela(q) {                                                                                        // → [segundos de vuelo, x, y, z]
    const f = s => [q.p[0] + q.d[0] * q.v * s, q.p[1] + q.d[1] * q.v * s - G9 / 2 * s * s, q.p[2] + q.d[2] * q.v * s]; let s = 0; while (s < 2.6 && !toca(...f(s))) s += 1 / 60;
    let a = Math.max(0, s - 1 / 60), b = s; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; toca(...f(m)) ? b = m : a = m; } return [b, ...f(b)];
  }
  // lo que rebosa por el antepecho y llueve por la fachada: arranca un poco después del golpe y se agota al cortar
  const rebosa = (te, t) => (antes(te, t) ? 1 : te < TB.atras ? Math.exp(-Math.max(0, te - TB.corta - 0.55) / 0.45) : te < TB.vuelve ? Math.exp(-Math.max(0, te - TB.baja - 0.6) / 0.45) : sm(TB.vuelve + 0.30, TB.vuelve + 0.85, te));
  let viejo = 0, KG = 0;                                                                                     // la edad de lo más viejo que sigue en el aire · el golpe de ahora
  const w = new Float32Array(NH), qq = new Float32Array(NH * 3);
  function historia(t) {
    w.fill(0); qq.fill(0); viejo = 0;
    for (let i = 0; i < NH; i++) {
      const s = i * PASO, b = sale(t - s, t), o = i * 4, o1 = (NH + i) * 4, vivo = b.k > 0.004, r = vivo ? vuela(b) : [0, 0, 0, 0];
      hd[o] = b.p[0]; hd[o + 1] = b.p[1]; hd[o + 2] = b.p[2]; hd[o + 3] = vivo ? b.k : 0; hd[o1] = b.d[0]; hd[o1 + 1] = b.d[1]; hd[o1 + 2] = b.d[2]; hd[o1 + 3] = b.v; hd[(3 * NH + i) * 4] = r[0]; hd[(3 * NH + i) * 4 + 1] = rebosa(t - s, t);
      if (!vivo) continue; if (s < r[0]) viejo = Math.max(viejo, s);
      const x = (s - r[0]) / PASO, m = Math.floor(x), f = x - m, fu = Math.pow(Math.min(1, b.v / V0), 1.2); for (const [c, g] of [[m, 1 - f], [m + 1, f]]) if (c >= 0 && c < NH) { const e = g * (b.k > 0.97 ? 1 : Math.min(1, 1.3 * b.k)) * Math.pow(fu, 0.45) * (1 + 1.0 * cam2(t - s, TB.vuelve + 0.27, 0.12)); w[c] += e; for (let d = 0; d < 3; d++) qq[c * 3 + d] += e * r[d + 1]; }
    }
    let u = [BL.x, BL.y, -0.1]; KG = Math.min(1.5, w[0]); for (let c = 0; c < NH; c++) if (w[c] > 1e-4) { u = [qq[c * 3] / w[c], qq[c * 3 + 1] / w[c], qq[c * 3 + 2] / w[c]]; break; }
    for (let c = 0; c < NH; c++) { const o = (2 * NH + c) * 4; if (w[c] > 1e-4) u = [qq[c * 3] / w[c], qq[c * 3 + 1] / w[c], qq[c * 3 + 2] / w[c]]; hd[o] = u[0]; hd[o + 1] = u[1]; hd[o + 2] = u[2]; hd[o + 3] = Math.min(2.0, w[c]); }
    hist.needsUpdate = true;
  }

  // ================================================================ EL CHORRO: un volumen de agua y aire (se recorre a lo ancho con rayos, con su sombra), compacto al salir, con hilachas al llegar y a trozos al morir
  const cinta = N => { const p = [], id = []; for (let i = 0; i <= N; i++) p.push(i / N, -1, 0, i / N, 1, 0); for (let i = 0; i < N; i++) { const a = i * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); return g; };
  const GR = 'mix(.30, 1., k) * (.046 + .024 * min(l, 9.))';
  const CHV = /* glsl */`${COMUN} uniform float uSm; varying vec4 vJ; varying vec3 vP, vA; varying vec2 vB;
    void main() { float s = uSm * position.x, k, k2; vec3 v, v2, p = vuelo(s, k, v), q = vuelo(s + .006, k2, v2), tg = q - p; tg = dot(tg, tg) > 1e-7 ? normalize(tg) : normalize(v);
      vec3 cd = cameraPosition - p; float D = length(cd); cd /= D; vec3 sd = cross(tg, cd); sd /= max(length(sd), .2); float l = distance(p, hh(0., 0).xyz), r = max(${GR}, uPx * D * 1.3);
      vP = p + sd * position.y * r * 2.6; vA = tg; vJ = vec4(s, position.y * 2.6, k, r); vB = vec2(l, hh(s, 3).x); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const CHF = /* glsl */`${COMUN} varying vec4 vJ; varying vec3 vP, vA; varying vec2 vB;
    // densidad a (x, w) radios del eje: c, el cuerpo; h, la bruma que lleva alrededor
    void agua(float x, float w, float b, float s, float R, float br, float ro, out float c, out float h) {
      vec3 q = vec3(b * 9.2, x * R * 2.3 + .3, w * R * 2.3 + s * 1.3); vec4 n = r0(q), m = r0(q * vec3(2.6, 3.1, 3.1) + .37); float rr = length(vec2(x, w));
      float e = 1. - rr + ((n.r - .5) * 1.5 + (m.r - .5) * .9) * mix(.30, 1.35, br) - .10 * br - ro * (.95 - 1.9 * (m.b - .28)); c = smoothstep(-.12, .36, e);
      h = smoothstep(2.5, .6, rr + 1.5 * (n.g - .5)) * smoothstep(.28, .76, n.b * .55 + m.g * .5) * br * (1. - .75 * ro);
    }
    void main() { float s = vJ.x, x = vJ.y, k = vJ.z, R = vJ.w, b = uT - s, br = smoothstep(.1, 3.6, vB.x) * mix(.6, 1., k), ro = smoothstep(.93, .30, k); if (k < .004 || s > vB.y + .01) discard;
      // al morir se parte: trozos de agua separados por huecos que crecen
      float tr = ro > .01 ? textureLod(tR, vec3(b * 2.7, .23, .71), 0.).r * .7 + textureLod(tR, vec3(b * 7.9, .61, .17), 0.).r * .45 : 1.; float co_ = 1. - ro * smoothstep(.0, .22, .30 + .40 * ro - tr); if (co_ < .02) discard; ro = ro * .75 + (1. - co_) * .7;
      vec3 ax = normalize(vA), cd = normalize(cameraPosition - vP), sd = cross(ax, cd); sd = normalize(sd); vec3 fw = cross(sd, ax); vec2 L = vec2(dot(uSol, sd), dot(uSol, fw));
      float H = .76 * sqrt(max(0., 6.76 - x * x)), dz = 2. * H / 11., j = .25 + .5 * azF(gl_FragCoord.xy), Tr = 1., lu = 0.;
      for (int i = 0; i < 11; i++) { float w = H - (float(i) + j) * dz, c, h; agua(x, w, b, s, R, br, ro, c, h); if (c + h < .01) continue; float c2, h2; agua(x + L.x * .7, w + L.y * .7, b, s, R, br, ro, c2, h2);
        float a = 1. - exp(-(c * 7.5 + h * .55) * dz), li = .16 + .84 * exp(-c2 * 1.9 - h2 * .2); lu += Tr * a * li; Tr *= 1. - a; if (Tr < .03) break; }
      float a = (1. - Tr) * smoothstep(0., .16, k) * smoothstep(0., .05 + .10 * ro, vB.y - s - ro * .22 * (r0(vec3(b * 7.3, x * .21, .4)).r - .22)) * smoothstep(vB.y + .006, vB.y - .012, s); if (a < .006) discard; lu = lu / max(1. - Tr, 1e-3); if (ro > .01) lu *= mix(1., clamp(.10 + 1.55 * r0(vec3(b * 6.1, x * R * 5.5, .47)).r, .25, 1.), ro);
      vec3 co = mix(SOMBRA, CLARA, smoothstep(.12, .80, lu)); co = mix(co, co * vec3(.88, .95, 1.0), smoothstep(.6, .0, vB.x) * .5); gl_FragColor = vec4(co * a, a); }`;
  const uSm = { value: 0.3 }; malla('chorro', cinta(130), mat(CHV, CHF, { uSm }), 21);
  { const o = partes.chorro; o.castShadow = true; o.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: o.material.uniforms, side: THREE.DoubleSide, blending: THREE.NoBlending,      // su sombra: la misma cinta mirando al sol, a tramos
    vertexShader: /* glsl */`${COMUN} uniform float uSm; varying vec4 vJ; void main() { float s = uSm * position.x, k, k2; vec3 v, v2, p = vuelo(s, k, v), q = vuelo(s + .006, k2, v2), tg = normalize(q - p + v * 1e-4), sd = cross(tg, uSol); sd /= max(length(sd), .2); float l = distance(p, hh(0., 0).xyz), r = ${GR}; vJ = vec4(s, position.y, k, hh(s, 3).x); gl_Position = projectionMatrix * viewMatrix * vec4(p + sd * position.y * r * 1.2, 1.); }`,
    fragmentShader: /* glsl */`#include <packing>
      varying vec4 vJ; void main() { if (vJ.z < .25 || vJ.x > vJ.w || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > (.80 * (1. - vJ.y * vJ.y) + .05) * smoothstep(.2, .9, vJ.z)) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }` }); }

  // ---------------------------------------------------------------- las gotas que se le sueltan. Clase 0: van con él · 1: se frenan y llueven debajo · 2: goterones en que se rompe al morir (y al escupir)
  const siembra = (n, f) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1.6, -0.08, 0, 1.6, -0.08, 0, 0, 1.36, 0], 3)); g.setIndex([0, 1, 2]); const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [a, b] = f(i, q => az(i, q)); A.set(a, i * 4); B.set(b, i * 4); } g.setAttribute('A', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('B', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n; return g; };
  malla('gotas', siembra(7600, (i, r) => { const q = r(1), c = q < 0.56 ? 0 : q < 0.76 ? 1 : 2, g = Math.sqrt(-2 * Math.log(1 - 0.985 * r(2))); return [[r(3), [0.34, 1.9, 1.7][c], r(4), [0.005 + 0.010 * r(5) ** 3, 0.0045 + 0.005 * r(5), 0.0055 + 0.0105 * r(5) ** 2.2][c]], [[0.35 + g * 0.80, g * 1.1, g * 0.75][c], r(6), c, i % 991]]; }), mat(/* glsl */`${COMUN}${TRAZO}
    void main() { float c = uT / A.y + A.x, n = floor(c), a = (c - n) * A.y; vec4 h = h4(vec2(mod(n, 977.) + 3., B.w)); gl_Position = vec4(2., 2., 2., 1.); vec4 P = hh(a, 0), D = hh(a, 1); float k = P.w; if (k < .01) return; bool llu = B.z > .5 && B.z < 1.5, gor = B.z > 1.5;
      if (gor) { float ro = smoothstep(.97, .60, k) * smoothstep(.02, .20, k); if (h.w > ro * 1.1) return; } else if (llu && h.w > k * k) return;
      float tau = gor ? 5. : llu ? .24 + .28 * h.y : 2.4, e = 1. - exp(-a / tau); vec3 v0 = D.xyz * D.w * (gor ? .82 + .30 * h.z : llu ? .70 + .25 * h.z : 1.0 - .10 * h.z * smoothstep(.6, 2., B.x)), vt = vec3(uVi.x * .7, -9.8 * tau, uVi.z * .3), p = P.xyz + (v0 - vt) * tau * e + vt * a, v = (v0 - vt) * (1. - e) + vt;
      vec3 d = D.xyz, l1 = normalize(cross(d, vec3(0., 1., 0.))), l2 = cross(l1, d); float l = min(D.w * tau * e, 9.), an = (A.z + h.x) * 6.2832, ro2 = gor ? (.03 + .34 * a) * B.x : (.036 + .025 * l) * B.x * mix(.5, 1., k); vec3 of = l1 * cos(an) + l2 * sin(an); p += of * ro2; v += of * (gor ? .34 : .025 * D.w) * B.x;
      if (!llu && a > hh(a, 3).x) return; if (p.y < .16 || p.z < .05 && enPared(p) || p.z < -.3) return;
      float gr = A.w * (.55 + .9 * h.w * h.w) * mix(.5, 1., smoothstep(.0, 1.6, l)), al = (llu ? .34 : .9) * smoothstep(.0, .25, l) * (llu ? smoothstep(1., .6, a / A.y) : 1.); if (gor) gr = A.w * (.6 + .7 * h.x) * smoothstep(0., .12, a); vec3 co = mix(vec3(.78, .835, .885), CLARA, h.x); co = mix(co, vec3(.46, .53, .60), step(h.y, .12) * .8);
      pinta(p, v, gr, gor ? 1. / 80. + gr * 2.2 / max(length(v), .3) : 1. / 95., co, al, gor ? 0. : 3. + 14. * h.w); }`, TRAZO_F), 22);

  // ================================================================ EL GOLPE: una corona de gotas que sale disparada y cae, y la nube blanca que levanta
  const NOR = V(0.12, -0.02, 1).normalize(), DER = V(1.7, -0.2, 0);                                                // hacia dónde rebota · hacia dónde la empuja el chorro
  malla('corona', siembra(7000, (i, r) => { const cor = r(1) < 0.54, k = Math.floor(r(5) * 26), rk = q => az(k, 40 + q), fina = r(9) < 0.70; return [[r(3), 0.75 + (cor ? 0.6 : 1.1) * r(4), cor ? (k + 0.5) / 26 : -1, cor ? 0.10 + 0.85 * rk(1) : 0.05 + 1.35 * r(6) ** 1.4], [cor ? 3.6 + 5.6 * rk(2) : 0.7 + 6.6 * r(2) ** 1.7, fina ? 0.0036 + 0.004 * r(7) : 0.007 + 0.016 * r(7) ** 3, fina ? 0.17 + 0.2 * r(8) : 0.45 + 0.8 * r(8), i % 991]]; }), mat(/* glsl */`${COMUN}${TRAZO} uniform vec3 uNo, uDe;
    void main() { float c = uT / A.y + A.x, n = floor(c), a = (c - n) * A.y, te = uT - a; vec4 h = h4(vec2(mod(n, 977.) + 5., B.w)); gl_Position = vec4(2., 2., 2., 1.); vec4 I = hh(a, 2); if (I.w < .03 || h.w > I.w) return;
      // cordones: 26 direcciones que se menean despacio; el resto, a su aire
      bool cor = A.z >= 0.; float j = floor(A.z * 26.), e1 = sin(te * 5.3 + j * 1.9) * .6 + sin(te * 11.7 + j * 4.3) * .4, an = cor ? (j + .5 + 1.1 * e1 + (h.x - .5) * .34) / 26. * 6.2832 : h.x * 6.2832, el = cor ? A.w * (1. + .35 * sin(te * 7.1 + j * 2.7)) + (h.y - .5) * .10 : A.w;
      float vj = cor ? (1. + .42 * sin(te * 9.1 + j * 3.1)) * (.90 + .20 * h.y) : .6 + .8 * h.y, sp = B.x * vj * mix(.45, 1.12, min(I.w, 1.4)); vec3 l1 = normalize(cross(vec3(0., 1., 0.), uNo)), l2 = cross(uNo, l1), dr = l1 * cos(an) + l2 * sin(an);
      vec3 v0 = (dr * cos(el) + uNo * sin(el)) * sp + uDe * (cor ? .7 : .2 + 1.2 * h.z); float tau = B.z, e = 1. - exp(-a / tau); vec3 vt = vec3(uVi.x * .8, -9.8 * tau, .1), p = I.xyz + dr * (.05 + .20 * h.z) + uNo * .05 + (v0 - vt) * tau * e + vt * a, v = (v0 - vt) * (1. - e) + vt;
      if (p.y < .16 || p.z < .05 && enPared(p) || p.z > 4.0) return;
      vec3 co = mix(vec3(.78, .835, .885), CLARA, h.z); co = mix(co, vec3(.46, .53, .60), step(h.x, .12) * .8); pinta(p, v, B.y * (.6 + .8 * h.w), 1. / 75., co, (.40 + .5 * h.y) * smoothstep(0., .03, a) * smoothstep(1., .55, a / A.y), 3. + 12. * h.w); }`, TRAZO_F, { uNo: { value: NOR }, uDe: { value: DER } }), 23);

  // ================================================================ LA NUBE DEL GOLPE Y EL VAPOR: volúmenes con sol, en un pase aparte más pequeño (son blandos) que se pega sobre la imagen con una caja
  const RT = new THREE.WebGLRenderTarget(360, 640, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), vS = new THREE.Scene(), RA = 2.9, RM = 3.1;
  malla('nube', new THREE.PlaneGeometry(2, 2), mat(/* glsl */`uniform vec3 uCe; uniform float uRa; varying vec3 vP; void main() { vec3 f = normalize(cameraPosition - uCe), r = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, r); vP = uCe + f * uRa * .35 + (r * position.x + u * position.y) * uRa * 1.12; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, /* glsl */`${COMUN} uniform vec3 uCe, uQ; uniform float uRa, uRm; uniform vec2 uAl; varying vec3 vP;
    const float TA = .28; float edad(float d) { return -TA * log(1. - min(d / uRm, .97)); }
    // llega más o menos lejos según hacia dónde y se riza en bultos que se abren; lo de fuera cae y se lo lleva el aire
    float nube(vec3 p, float fino) { vec3 r = p - uQ; float d0 = length(r); if (d0 > uRm * 1.3) return 0.; vec3 u = r / max(d0, .02); vec4 o = textureLod(tR, vec3(u.xy * .30 + u.z * .19, uT * .42 + .2), 2.5); float al = clamp(.64 + 1.10 * (o.r - .5) + uAl.x * u.y + uAl.y * u.x, .36, 1.); vec4 I = hh(edad(d0 / al), 2); if (I.w < .01) return 0.;
      r = p - I.xyz; float d = length(r); r += vec3(-.22 * uVi.x * d * d, .26 * d * d, 0.); float x = d / (uRm * al); if (x > 1.25) return 0.; vec4 n = abre2(r, 2.6, .55, 0.), m = fino > .5 ? abre2(r.yzx, 4.1, 1.5, 0.) : vec4(0.); float bu = n.b * 1.15 + n.r * .75 + m.b * .55 + m.r * .45, q = 1. - x; float ea = max(0., edad(d / al) - bu * .16 * smoothstep(.1, .5, d)); I = .34 * (hh(max(0., ea - .09), 2) + hh(ea, 2) + hh(ea + .09, 2));
      return min(2.0, I.w) * smoothstep(1.25, .75, x) * (2.6 * exp(-d * d * 7.) * (1. + 1.2 * m.r) + smoothstep(.02, .66, q * .92 + bu * 1.12 - .16) * (.022 + 1.05 * exp(-2.2 * d))); }
    void main() { vec3 rd = normalize(vP - cameraPosition), oc = cameraPosition - uCe; float b = dot(oc, rd), h = b * b - dot(oc, oc) + uRa * uRa; if (h < 0.) { discard; return; } h = sqrt(h); float t0 = max(0., -b - h), t1 = -b + h, tm = (.02 - cameraPosition.z) / rd.z; if (tm > 0.) { vec3 q = cameraPosition + rd * tm; t1 = min(t1, abs(q.x - uHu.x) < uHu.z && abs(q.y - uHu.y) < uHu.w ? (-.7 - cameraPosition.z) / rd.z : tm); }
      if (t1 <= t0) { discard; return; } float tc = clamp(dot(uQ - cameraPosition, rd), t0, t1), La = tc - t0, Lb = t1 - tc, j = .25 + .5 * azF(gl_FragCoord.xy), Tr = 1., lu = 0.;
      for (int i = 0; i < 20; i++) { float u = (float(i) + j) / 10. - 1., au = abs(u), H = u < 0. ? La : Lb, q = au * (.30 + .70 * au * au), dt = H * (.30 + 2.1 * au * au) / 10.; if (H < .01) continue; vec3 p = cameraPosition + rd * (tc + sign(u) * H * q); float d = nube(p, 1.); if (d < .004) continue; float d2 = nube(p + uSol * .28, 0.); float a = 1. - exp(-d * dt * 6.5); lu += Tr * a * (.36 + .64 * exp(-d2 * 2.0)); Tr *= 1. - a; if (Tr < .03) break; }
      float a = 1. - Tr; if (a < .004) discard; vec3 co = mix(SOMBRA, CLARA, smoothstep(.12, .82, lu / a)); gl_FragColor = vec4(clamp(co, 0., 1.) * a, a); }`, { uCe: { value: V(0, 0, 0) }, uQ: { value: V(0, 0, 0) }, uAl: { value: new THREE.Vector2(0.02, 0.10) }, uRa: { value: RA }, uRm: { value: RM } }, { depthTest: false }), 2, vS);
  // el vapor: sale de las tres roturas, sube pegado a la fachada en bultos de coliflor y se lo lleva el viento
  const B0 = V(-4.2, 18.4, 0.03), B1 = V(13.5, 31, 3.1), CJ = new THREE.BoxGeometry(B1.x - B0.x, B1.y - B0.y, B1.z - B0.z).translate((B0.x + B1.x) / 2, (B0.y + B1.y) / 2, (B0.z + B1.z) / 2);
  const uV = { uB0: { value: B0 }, uB1: { value: B1 }, uFr: { value: 9 }, uCl: { value: -9 }, uVa: { value: V(1, 1, 1) }, uCx: { value: V(...SIT.HUECOS.map(h => (h.x0 + h.x1) / 2)) }, uSu: { value: 0 } };
  malla('vapor', CJ, mat(/* glsl */`varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, /* glsl */`${COMUN} uniform vec3 uB0, uB1, uVa, uCx; uniform float uFr, uCl, uSu; varying vec3 vP;
    float vapor(vec3 p, float fino) { float h = p.y - 20.3, hp = max(h, 0.), g = 0.; if (p.z > uB1.z) return 0.; float cz = .05 + .42 * sqrt(hp), rz = .62 + .20 * hp, rx = 1.35 + .17 * hp, dz = (p.z - cz) / rz, X = p.x - .30 * hp; for (int i = 0; i < 3; i++) { float dx = (X - uCx[i]) / rx; g += uVa[i] * exp(-dx * dx * 1.15); }
      g *= exp(-dz * dz * .9) * smoothstep(-.95, .35, h) * smoothstep(uFr + .2, uFr - 1.8, h) * smoothstep(uCl - .8, uCl + 1.2, h) * smoothstep(9.8, 3.5, h) * smoothstep(uB1.z, uB1.z - .9, p.z) * smoothstep(uB1.x, uB1.x - 2.2, p.x); if (g < .02) return 0.;
      vec3 q = vec3(p.x * .20 - uT * .05, p.y * .17 - uSu, p.z * .24 + uT * .02); vec4 n = textureLod(tR, q, 0.); float bu = (n.b - .5) * 1.1 + (n.r - .5) * .9; if (fino > .5) { vec4 m = textureLod(tR, q * 2.7 + vec3(.3, -uSu * .9, .1), 0.); bu += (m.b - .5) * .55 + (m.r - .5) * .55; }
      return smoothstep(.12, .85, g * 1.05 - .10 + bu * .62) * min(1., g * 1.6); }
    void main() { vec3 rd = normalize(vP - cameraPosition), a0 = (uB0 - cameraPosition) / rd, a1 = (uB1 - cameraPosition) / rd, mi = min(a0, a1), ma = max(a0, a1); float t0 = max(0., max(mi.x, max(mi.y, mi.z))), t1 = min(ma.x, min(ma.y, ma.z)); if (t1 <= t0) { discard; return; }
      float N = 18., dt = (t1 - t0) / N, j = .25 + .5 * azF(gl_FragCoord.xy), Tr = 1., lu = 0.; for (int i = 0; i < 18; i++) { vec3 p = cameraPosition + rd * (t0 + (float(i) + j) * dt); float d = vapor(p, 1.); if (d < .01) continue; float d2 = vapor(p + uSol * .55, 1.) + .7 * vapor(p + uSol * 1.3, 0.); float a = 1. - exp(-d * dt * 2.7); lu += Tr * a * (.30 + .70 * exp(-d2 * 1.05)); Tr *= 1. - a; if (Tr < .04) break; }
      float a = 1. - Tr; if (a < .004) discard; vec3 co = mix(vec3(.55, .60, .66), vec3(.90, .915, .935), smoothstep(.20, .98, lu / a)); a *= .95; gl_FragColor = vec4(co * a, a); }`, uV, { depthTest: false, side: THREE.FrontSide }), 1, vS);
  const uC = { tV: { value: RT.texture }, uRes: { value: new THREE.Vector2(1, 1) } };
  malla('pega', CJ, mat(/* glsl */`void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, /* glsl */`uniform sampler2D tV; uniform vec2 uRes; void main() { vec4 c = texture2D(tV, gl_FragCoord.xy / uRes); if (c.a < .004) discard; gl_FragColor = c; }`, uC, { side: THREE.FrontSide }), 24);

  // ================================================================ LO QUE CHORREA: la cortina que rebosa del antepecho y la lluvia que cae y se deshace antes de llegar a la acera
  const rejilla = (n, m) => { const g = new THREE.PlaneGeometry(1, 1, n, m), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) + 0.5, 0.5 - p.getY(i)); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; };
  const LC = 1.6, HILOS = /* glsl */`uniform float uYA;
    float hilo(float X, float te) { vec4 n = textureLod(tR, vec3(X * .30 + .1, te * .34, .35), 0.), m = textureLod(tR, vec3(X * .95, te * .85, .62), 0.); return .52 + (n.r - .5) * 1.9 + (m.r - .5) * 1.2 - .30 * smoothstep(.70, 1., abs(X) / uHu.z) + .10 * X / uHu.z; }
    float tarda(float X) { vec4 n = textureLod(tR, vec3(X * .36 + .55, .21, .83), 0.), m = textureLod(tR, vec3(X * 1.3 + .2, .47, .19), 0.); return clamp(.20 + (n.r - .5) * .9 + (m.r - .5) * .4, 0., .5); }
    // cae con su gravedad; cada jirón se va un poco a un lado y se separa de la fachada
    vec3 caida(float X, float a, float te) { vec4 n = textureLod(tR, vec3(X * .50 + 3.3, te * .35, .12), 0.); return vec3(uHu.x + X + ((n.g - .5) * .60 + uVi.x * .14 * a) * a, uYA - .30 * a - 4.9 * a * a, .22 + (.16 + .75 * n.b) * a); }`;
  // el agua cae en «cometas»: la cabeza abajo, prieta, y detrás una cola que se deshace. te: cuándo dejó el antepecho
  malla('cortina', rejilla(72, 60), mat(/* glsl */`${COMUN}${HILOS} varying vec3 vP; varying vec3 vC; void main() { float a = position.y * ${LC.toFixed(2)}, X = (position.x * 2. - 1.) * uHu.z; vP = caida(X, a, uT - a); vC = vec3(X, a, hh(a + tarda(X), 3).y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, /* glsl */`${COMUN}${HILOS} varying vec3 vP; varying vec3 vC;
    float cometa(float X, float te, float cw, float tp, float s) { float I = 0., xc = X / cw + s * 3.7, c = floor(xc); for (int k = -1; k < 2; k++) { float j = c + float(k); vec4 h = h4(vec2(j + 91., s)); float ph = te / (tp * (.75 + .5 * h.x)) + h.y * 17., n = floor(ph), f = ph - n; vec4 r = h4(vec2(j * 3.1 + 7., n + s * 31.)); float w = mix(.20, .62, sqrt(f)) * (.7 + .6 * r.w), u = abs(xc - j - .5 - (r.x - .5) * .9); I += smoothstep(0., .07, f) * exp(-2.7 * f) * (1. - f) * smoothstep(w, w * .15, u) * (.35 + 1.1 * r.y); } return I; }
    float masa(float X, float te, float h, float ro, vec4 g) { vec4 k = texture(tR, vec3(X * 8.7, te * 7.9, .33)); float cm = .80 * cometa(X + (g.r - .5) * .16, te + (g.b - .5) * .05, .25, .40, 1.) + .95 * cometa(X + (g.g - .5) * .07, te, .115, .27, 2.);
      return mix(h * 1.0 + (g.r - .5) * 1.0 + (k.r - .5) * 1.0 + (k.b - .5) * .4, cm * smoothstep(.05, .70, h) * 1.40 + .22 * smoothstep(.45, 1.1, h) + (g.r - .5) * .60 + (k.r - .5) * 1.05 + (k.a - .5) * .75, ro); }
    void main() { float X = vC.x, a = vC.y, F = vC.z, te = uT - a; if (F < .01 || vP.y < .15 ) { discard; return; } float ro = smoothstep(.04, .36, a), hi = hilo(X, te); vec4 g = texture(tR, vec3(X * 3.1, te * 2.3, .77)), g2 = texture(tR, vec3(X * 3.1 - .11, te * 2.3 - .023, .77)); float s = masa(X, te, hi, ro, g), ds = (g.r - g2.r) * 1.1 + (g.b - g2.b) * .5, bl = smoothstep(.02, .34, a), um = mix(.46, .22, ro) + .30 * a / ${LC.toFixed(2)} + .40 * (1. - F), bo = smoothstep(1., .95, abs(X) / uHu.z) * smoothstep(${LC.toFixed(2)}, .55, a);
      float den = smoothstep(um, um + mix(.55, .80, ro), s) * mix(.34, .80, bl), velo = smoothstep(.15, .95, hi + (g.g - .5) * .8) * F * mix(.06, .16, ro), al = clamp(den + velo * (1. - den), 0., 1.) * bo; if (al < .006) discard;
      vec3 c = mix(SOMBRA, CLARA, clamp(mix(.25, .55, bl) + 1.10 * ds + .30 * (s - um), 0., 1.)); gl_FragColor = vec4(c * al, al); }`, { uYA: { value: YA } }), 20);
  // clase 0: del antepecho al vacío · 1: del dintel · 2: llovizna que se frena y se la lleva el aire · 3: lo que salta en la acera
  malla('lluvia', siembra(14000, (i, r) => { const q = r(1), c = q < 0.27 ? 0 : q < 0.32 ? 1 : q < 0.92 ? 2 : 3; return [[r(2), r(3) * 2 - 1, [2.0, 0.70, 3.95, 0.36 * (0.7 + 0.6 * r(4))][c], c], [[0.0050 + 0.012 * r(5) ** 3, 0.0040 + 0.007 * r(5) ** 3, 0.0045 + 0.0070 * r(5) ** 2, 0.0030 + 0.005 * r(5) ** 2][c], r(6), r(7), i % 991]]; }), mat(/* glsl */`${COMUN}${HILOS}${TRAZO}
    void main() { float c = uT / A.z + A.x, n = floor(c), a = (c - n) * A.z, te = uT - a; vec4 h = h4(vec2(mod(n, 977.) + 11., B.w)); gl_Position = vec4(2., 2., 2., 1.); float X = clamp((A.y + (h.x - .5) * .3) * uHu.z, -uHu.z, uHu.z); vec3 p, v; float al;
      if (A.w < .5) { float F = hh(a + tarda(X), 3).y; if (h.y > F * smoothstep(.34, .80, hilo(X, te))) return; p = caida(X, a, te); p.xz += (h.zw - .5) * vec2(.14, .22) * (.3 + a); v = vec3(uVi.x * .2 * a, -.25 - 9.8 * a, .35); al = (.50 + .45 * h.w) * smoothstep(1.95, 1.2, a); }
      else if (A.w < 1.5) { float F = hh(a, 3).y; if (h.y > F * smoothstep(.40, .75, hilo(X * .8 + 1.3, te))) return; p = vec3(uHu.x + X, uHu.y + uHu.w - .06 - 4.9 * a * a, mix(.02, .20, B.y)); v = vec3(0., -9.8 * a, 0.); if (p.y < uHu.y - uHu.w) return; al = .55 + .4 * h.w; }
      else if (A.w < 2.5) { float F = hh(a, 3).y; if (h.y > F) return; float tau = .46 + .60 * h.w, e = 1. - exp(-a / tau); vec3 vt = vec3(uVi.x * (.5 + 1.7 * B.y * B.y) + (h.z - .5) * .5, -9.8 * tau, .12), v0 = vec3(A.y * 3.4 + 1.2, 1.6 * B.y, .6 + 3.6 * B.z * h.x); p = vec3(uHu.x + X * .8, uHu.y - .9 + 1.3 * h.z, .15) + (v0 - vt) * tau * e + vt * a; v = (v0 - vt) * (1. - e) + vt; if (p.y < .16) return; al = (.30 + .35 * h.x) * smoothstep(0., .1, a) * smoothstep(3.95, 3.6, a) * mix(1., 1.5, smoothstep(1.6, 2.6, a)); }
      else { float F = hh(3.2, 3).y; if (h.y > F) return; p = vec3(uHu.x + .9 + A.y * 3.6 + (h.x - .5), .16, .25 + 2.6 * B.y); float an = h.z * 6.2832; v = vec3(cos(an) * (.2 + .7 * B.y), .7 + 1.6 * B.z * h.w, sin(an) * (.2 + .6 * B.y)); p += v * a; p.y -= 4.9 * a * a; v.y -= 9.8 * a; if (p.y < .155) return; al = (.35 + .5 * h.x) * (1. - a / A.z); }
      vec3 co = mix(vec3(.78, .835, .885), CLARA, h.z); co = mix(co, vec3(.46, .53, .60), step(h.w, .12) * .8); pinta(p, v, B.x * (.6 + .8 * h.w), 1. / 70., co, al, 3. + 10. * h.x); }`, TRAZO_F, { uYA: { value: YA } }), 22);

  // ================================================================ LA FACHADA MOJADA bajo la rotura 2: lenguas de agua (se hornean una vez en una textura) y brillos que corren hacia abajo
  const PW = 6.6, PX = HU.x + 0.35, PY0 = 0.16, PY1 = 23.3, horno = new THREE.WebGLRenderTarget(768, 2048, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  { horno.texture.anisotropy = 8; const e = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { ...U, uYA: { value: YA } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`${COMUN} uniform float uYA; varying vec2 vU;
      float vn(float x, float s) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(h4(vec2(i + 57., s)).x, h4(vec2(i + 58., s)).x, f); }
      void lenguas(float X, float b, float cw, float an, float la, float s, inout float d, inout float k) { float c = floor(X / cw); for (int q = -2; q < 3; q++) { float j = c + float(q); vec4 h = h4(vec2(j + 131., s)), r = h4(vec2(j + 17., s + 5.)); float x0 = (j + .5 + (h.x - .5) * .8) * cw, ce = 1. - pow(min(1., abs(x0 - .08) / (uHu.z + .25)), 4.); if (ce <= 0. || h.w > .86) continue;
          float L = la * (.25 + 1.05 * h.y * h.y) * (.35 + .65 * ce), w = an * (.35 + 1.0 * h.z) * mix(1.1, .72, clamp(b / max(L, .1), 0., 1.)), x = x0 + (vn(b * .4, j + s * 9.) - .5) * cw * 1.1 * smoothstep(0., 1.5, b) + (vn(b * 1.9, j + s * 11.) - .5) * .05;
          float e = length(vec2(abs(X - x), max(0., b - max(L - w, 0.)))) - w; k += smoothstep(.02, -.06, e); d = min(d, e); } }
      void main() { float X = (vU.x - .5) * ${PW.toFixed(2)} + ${(PX - HU.x).toFixed(3)}, y = mix(${PY0.toFixed(2)}, ${PY1.toFixed(2)}, vU.y), b = uYA + .02 - y; vec4 q2 = r0(vec3(X * .9, y * .30, .27)), g = r0(vec3(X * 1.9, y * 1.9, .33)), f = r0(vec3(X * 7.1, y * 7.1, .83));
        float w = 0., k = 0., cor = 0.; if (b > 0.) { float d = max(b - (.9 + 1.1 * vn(X * 1.3, 3.) + .5 * vn(X * 4.1, 4.)), abs(X) - uHu.z + .03); lenguas(X, b, .46, .19, 19., 1., d, k); lenguas(X + .11, b, .33, .10, 17., 6., d, k); lenguas(X, b, .21, .050, 15., 2., d, k); lenguas(X, b, .13, .018, 12., 3., d, k); d += (g.r - .5) * .055 + (f.r - .5) * .025; w = smoothstep(.014, -.045, d); cor = smoothstep(.7, 2.2, k); }
        vec2 ev = max(abs(vec2(X - .3, y - uHu.y)) - uHu.zw, 0.); float sa = smoothstep(.10, 1.0, 1.0 - length(ev * vec2(.7, .85)) * .75 + (g.r - .5) * .9 + (q2.r - .5) * .8 + (f.r - .5) * .5);
        float cop = 0.; for (int i = 0; i < 2; i++) { vec2 ce = vec2(X, y) / (i == 0 ? .085 : .05) + float(i) * 17.3; vec4 z = h4(floor(ce) + 211.); float ra = .10 + .26 * z.z * z.z; vec2 e = fract(ce) - .5 - (z.xy - .5) * .4; e.y *= .75; cop = max(cop, smoothstep(ra, ra * .4, length(e)) * step(z.w, .10 + .55 * sa) * smoothstep(12., 1., b)); }                              // gotitas pegadas al vidrio
        float osc = clamp(.5 + .2 * min(k, 2.5) + (q2.r - .5) * .5, 0., 1.); gl_FragColor = vec4(w * osc, sa, cor * w, cop); }` })); e.add(q);
    const o = renderer.getRenderTarget(); renderer.setRenderTarget(horno); renderer.render(e, new THREE.Camera()); renderer.setRenderTarget(o);
    malla('pared', new THREE.PlaneGeometry(PW, PY1 - PY0).translate(PX, (PY0 + PY1) / 2, 0.02), mat(/* glsl */`varying vec3 vP; varying vec2 vU; void main() { vP = position; vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, /* glsl */`${COMUN} uniform sampler2D tP; uniform float uFl; varying vec3 vP; varying vec2 vU;
      void main() { float X = vP.x - uHu.x, y = vP.y; if (abs(X) < uHu.z && abs(y - uHu.y) < uHu.w) discard; vec4 m = texture2D(tP, vU); float px = fwidth(y), an = fwidth(X), al = 1. - (1. - m.r * .34) * (1. - m.g * .15);
        vec4 n = rl(vec3(X * 2.9, (y + uT * 3.1) * .55, .9), 2.9, max(an, px * .3)), f = rl(vec3(X * 6.7, (y + uT * 4.3) * .9, .4), 6.7, max(an, px * .3));       // láminas y regueros que corren
        float br = m.b * uFl * smoothstep(.50, .95, n.r * .7 + f.r * .5) * .55 + m.a * .34 + m.r * .05; vec3 c = vec3(.035, .045, .06) * al + vec3(.86, .93, 1.) * br * .75; al = clamp(al + br * .55, 0., 1.); if (al < .005) discard; gl_FragColor = vec4(c, al); }`, { tP: { value: horno.texture }, uFl: { value: 1 } }, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 2); }

  // ================================================================ EL SUELO MOJADO: película oscura, charcos que reflejan el cielo y la torre, y agua que corre por el bordillo hasta el sumidero
  const XS = 9.4, geoS = (() => { const g = new THREE.BufferGeometry(), y1 = SIT.CALLE.bordillo + 0.01, zb = SIT.CALLE.acera; const p = [], id = [], cara = (x0, x1, z0, z1, y) => { const o = p.length / 3; p.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0); id.push(o, o + 1, o + 2, o, o + 2, o + 3); }; cara(-8, 17, 0.06, zb - 0.01, y1); cara(-12, 26, zb + 0.01, 13.5, 0.012); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); return g; })();
  malla('suelo', geoS, mat(/* glsl */`varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, /* glsl */`${COMUN} uniform float uLl; varying vec3 vP;
    float ovalo(vec2 q, vec2 c, vec2 r) { return length((q - c) / r); }
    vec2 anillos(vec2 q, float m, float s) { vec2 o = vec2(0.), c = floor(q / m - .5); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 e = c + vec2(x, y); vec4 h = h4(e + s); float ph = fract(uT * (1.1 + .9 * h.z) + h.w), r = ph * m * .62; vec2 d = q - (e + .15 + .7 * h.xy) * m; float l = length(d); o += d / max(l, .001) * sin((l - r) * 6.2832 / (m * .16)) * exp(-pow((l - r) / (m * .10), 2.)) * (1. - ph) * (1. - ph); } return o; }
    void main() { vec2 q = vP.xz; bool alto = vP.y > .1; float px = max(fwidth(q.x), fwidth(q.y)), pm = sqrt(px * min(fwidth(q.x), fwidth(q.y)));
      float D = min(ovalo(q, vec2(4.8, 1.5), vec2(8.2, 3.6)), min(ovalo(q, vec2(7.0, 5.0), vec2(9.5, 1.9)), min(ovalo(q, vec2(13.4, 7.4), vec2(4.4, 3.2)), ovalo(q, vec2(20.5, 8.3), vec2(5.0, .95)))));
      float cu = alto ? 9. : smoothstep(.62, .16, q.y - 4.) * smoothstep(-9., -3., q.x) * smoothstep(17., 13., q.x); D = min(D, alto ? 9. : 1.25 - .75 * cu); if (D > 1.6) { discard; return; }
      vec4 n = rl(vec3(q * .15, .31), .15, pm), m = rl(vec3(q * .52, .57), .52, pm), g = rl(vec3(q * 1.9, .13), 1.9, pm), f = rl(vec3(q * 7.3, .83), 7.3, pm);
      float d = D + (n.r - .5) * .70 + (m.r - .5) * .30 + (g.r - .5) * .16 + (f.r - .5) * .09, w = smoothstep(1.18, .84, d) * (.80 + .20 * smoothstep(1.02, .70, d)); if (d > .9 && px < .07) { vec2 ce = q / .13 + (g.rg - .5) * .6; vec4 z = h4(floor(ce) + 37.); float ra = .06 + .30 * z.z * z.z; w = max(w, smoothstep(ra, ra * .55, length(fract(ce) - .5 - (z.xy - .5) * .42)) * step(z.w, smoothstep(1.55, .95, d) * .8) * .7 * smoothstep(.07, .025, px)); } if (w < .004) { discard; return; }
      float ho = .5 + 1.45 * (.5 * n.g + .32 * m.g + .18 * g.g - .5) + (f.g - .5) * .05 - .20 * cu, um = .47 - .15 * smoothstep(.35, 1., d), bl = .030 + px * 1.6, ch = smoothstep(um + bl, um - bl, ho) * smoothstep(.55, .95, w), bo = ch * (1. - ch) * 4.;
      // agua que corre: por la acera hacia el bordillo, y por el bordillo hacia el sumidero
      float sen = q.x < ${XS.toFixed(1)} ? -1. : 1.; vec2 qa = q + (m.rg - .5) * 1.6 + (g.rg - .5) * .35; vec4 c1 = alto ? rl(vec3(qa.x * .83, qa.y * .31 - uT * .40, .2), .83, pm) : rl(vec3(q.x * .55 + sen * uT * .8, q.y * 2.6 + (g.g - .5) * .3, .2), 2.6, pm), c2 = alto ? rl(vec3(qa.x * 1.9 + .3, qa.y * .67 - uT * .75, .6), 1.9, pm) : rl(vec3(q.x * 1.5 + sen * uT * 1.7, q.y * 6.1, .6), 6.1, pm); float cor = smoothstep(.55, .80, c1.r * .62 + c2.r * .42) * (alto ? smoothstep(.95, .55, D) * .35 : cu) * w;
      vec2 on = mix((f.rg - .5) * .20 + (g.rg - .5) * .05, (rl(vec3(q * .8 + vec2(uT * .05, -uT * .03), uT * .045), .8, pm).rg - .5) * .03 + (rl(vec3(q * 2.6 - vec2(uT * .09, uT * .05), uT * .10 + .4), 2.6, pm).rg - .5) * .03, ch); float ll = uLl * smoothstep(1., .5, ovalo(q, vec2(5.2, 1.8), vec2(5., 2.4))); if (ll > .02 && px < .05) on += anillos(q, .20, 3.) * .10 * ll * smoothstep(.05, .015, px); on += (c2.rg - .5) * (alto ? .06 * ll : .30 * cu);
      vec3 vd = normalize(vP - cameraPosition), N = normalize(vec3(on.x, 1., on.y)), r = reflect(vd, N); r.y = max(r.y, .03); vec3 re = mix(vec3(.80, .87, .94), vec3(.52, .67, .86), smoothstep(.1, .8, r.y));
      if (r.z < -.001) { float tf = vP.z / -r.z; vec2 h = vP.xy + r.xy * tf; float en = smoothstep(47.5, 47., h.y) * smoothstep(13.3, 13., h.x); vec2 e = abs(fract(vec2((h.x + 14.) / 1.5, (h.y - 4.8) / 3.5)) - .5); re = mix(re, mix(vec3(.17, .25, .35), vec3(.60, .66, .70), max(smoothstep(.45, .48, e.x), smoothstep(.38, .40, e.y)) * .75), en); }
      re *= mix(1., .72 + .62 * rl(vec3((q + r.xz / max(r.y, .2) * 6.) * .055, .37), .055, pm).g, ch); float co = clamp(-dot(vd, N), 0., 1.), F = .02 + .98 * pow(1. - co, 5.), s = pow(F * mix(.35, 1.6, ch), .4545); float al = w * mix((alto ? .36 : .40) + (m.g - .5) * .16, .58, ch); vec3 c = vec3(.030, .032, .036) * al + re * s * w * mix(.45, .95, ch) * (1. - .3 * bo) + vec3(.82, .89, .95) * cor * .30;
      gl_FragColor = vec4(c, clamp(al + cor * .20, 0., 1.)); }`, { uLl: { value: 1 } }, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), 2.5);

  // ================================================================ GOTAS CONTADAS (en la CPU): el hilo en que acaba el chorro, las últimas gotas de la boquilla y el goteo del antepecho, cada vez más espaciado
  const KN = 260, kA = new Float32Array(KN * 4), kB = new Float32Array(KN * 4), kg = new THREE.InstancedBufferGeometry(); let kn = 0; kg.setAttribute('position', new THREE.Float32BufferAttribute([-1.6, -0.08, 0, 1.6, -0.08, 0, 0, 1.36, 0], 3)); kg.setIndex([0, 1, 2]);
  kg.setAttribute('A', new THREE.InstancedBufferAttribute(kA, 4).setUsage(THREE.DynamicDrawUsage)); kg.setAttribute('B', new THREE.InstancedBufferAttribute(kB, 4).setUsage(THREE.DynamicDrawUsage)); kg.instanceCount = 0;
  malla('goteo', kg, mat(/* glsl */`${COMUN}${TRAZO} void main() { pinta(A.xyz, B.xyz, A.w, 1. / 70., mix(vec3(.78, .85, .90), CLARA, fract(A.x * 7.3)), B.w, 1.); }`, TRAZO_F), 22);
  const cae = (t, t0, p, v, r, al) => { const a = t - t0; if (a < 0 || a > 1.95 || kn >= KN) return; const y = p[1] + v[1] * a - G9 / 2 * a * a; if (y < 0.16) return; const o = kn++ * 4; kA.set([p[0] + v[0] * a, y, p[2] + v[2] * a, r], o); kB.set([v[0], v[1] - G9 * a, v[2], al * (1 - sm(1.2, 1.95, a))], o); };
  function goteo(t) {
    kn = 0; const tc = t < TB.atras ? TB.corta : TB.baja + 0.15; if (t > tc && t < TB.vuelve + 0.1) {
      const e0 = tc + 0.80; if (t < e0 + 5) for (let i = 0; i < 70; i++) { const u = i / 69, t0 = e0 + 0.62 * u + (u > 0.7 ? (u - 0.7) ** 2 * 18 : 0); if (t < t0 || t > t0 + 1.95) continue; const b = boca(t0), k = 0.25 + 1.7 * (1 - u) ** 2, j = q => (az(i, q) - 0.5) * 0.10; cae(t, t0, [b.p[0] + j(1) * 0.3, b.p[1] - 0.045, b.p[2] + j(2) * 0.3], [b.d[0] * k + j(3), b.d[1] * k, b.d[2] * k + j(4)], 0.013 - 0.004 * u, 0.95); }
      for (let i = 0; i < 16; i++) { const r = q => az(i * 3.7, q), t1 = tc + 0.7 + 0.8 * r(2), p = 0.10 + 0.22 * r(3), g = 0.16 + 0.08 * r(4); if (t < t1) continue; const n1 = Math.log(1 + (t - t1) * g / p) / g, n0 = Math.log(1 + Math.max(0, t - t1 - 1.95) * g / p) / g; for (let n = Math.floor(n0); n <= n1; n++) cae(t, t1 + p * (Math.exp(n * g) - 1) / g + 0.4 * p * (az(i, n % 97) - 0.5), [HU.x + ((i + 0.5 + 0.7 * (r(1) - 0.5)) / 16 * 2 - 1) * HU.z, YA - 0.03, 0.22], [0.02, 0, 0.08], 0.008 + 0.004 * r(5), 0.9); }
    }
    kg.instanceCount = kn; kg.attributes.A.needsUpdate = kg.attributes.B.needsUpdate = true; ver('goteo', kn > 0);
  }

  // ================================================================ un fotograma
  const _s = new THREE.Vector2(), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), esf = new THREE.Sphere(), cv = new THREE.Box3(B0, B1), cSu = new THREE.Box3(V(-12, 0, 0), V(26, 0.2, 13.5)), cPa = new THREE.Box3(V(PX - PW / 2, 0, 0), V(PX + PW / 2, PY1, 0.1));
  // cuánto vapor: S.vapor, pero al volver a casa se iguala con el del principio (si no, el vídeo no enlazaría)
  const vapor = t => { const f = sm(TB.casa, T.contigo, t); return S.vapor(t) * (1 - f) + S.vapor(0) * f; };
  // lo que ha subido el ruido del vapor: rápido al reventar, tranquilo después; y a la hora de enlazar, igual que al principio
  function set(t, cm) {
    const c = cm || cam, r = S.reloj(t); renderer.getDrawingBufferSize(_s); fr.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    U.uT.value = r; U.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / _s.y; U.uFu.value = S.fuego(t);
    historia(t);
    const hayR = hd[(3 * NH + 1) * 4 + 1] > 0.01 || hd[(4 * NH - 1) * 4 + 1] > 0.01;                          // algo rebosa o sigue cayendo
    let hayG = false; for (let i = 0; i < 115; i++) if (hd[(2 * NH + i) * 4 + 3] > 0.03) { hayG = true; break; }
    let hayC = false; for (let i = 0; i < 115; i++) if (hd[i * 4 + 3] > 0.01) { hayC = true; break; }
    const hayN = (() => { for (let i = 0; i < 66; i++) if (hd[(2 * NH + i) * 4 + 3] > 0.01) return true; return false; })();
    uSm.value = viejo + 0.02; ver('chorro', viejo > 0 || S.chorro(t) > 0.01); ver('gotas', hayC); ver('corona', hayG); ver('cortina', hayR); ver('lluvia', hayR);
    partes.pared.material.uniforms.uFl.value = 0.25 + 0.75 * rebosa(t - 0.4, t); ver('pared', fr.intersectsBox(cPa));
    partes.suelo.material.uniforms.uLl.value = rebosa(t - 3, t); ver('suelo', fr.intersectsBox(cSu));
    goteo(t);
    // el pase de los volúmenes
    const un = partes.nube.material.uniforms, o = 2 * NH * 4; un.uQ.value.set(hd[o], hd[o + 1], hd[o + 2]); un.uCe.value.copy(un.uQ.value).add(V(0.25, 0.1, 0.5)); esf.set(un.uCe.value, RA); ver('nube', hayN && fr.intersectsSphere(esf));
    const v = vapor(t), dv = t - TB.vuelve, v3 = sm(0, 0.6, dv) * (1 - sm(TB.casa, T.contigo, t)) ; uV.uFr.value = dv > 0 ? 10.5 * (1 - Math.exp(-Math.max(0, dv - 0.42) / 0.75)) : 11; uV.uCl.value = t > TB.corta + 0.3 && t < TB.atras ? -1.2 + 3.4 * (t - TB.corta - 0.3) : t > TB.baja && t < TB.vuelve ? -1.2 + 3.4 * (t - TB.baja - 0.4) : -9;
    const fuerza = dv > 0 ? v : 0.55; uV.uVa.value.set(fuerza * mx(0.35, 0.95, v3), fuerza * 1.12, fuerza * mx(0.45, 1.05, v3)); uV.uSu.value = r * 0.42 + (dv > 0 ? 0.55 * (1 - Math.exp(-dv / 0.8)) * (1 - sm(TB.casa, T.contigo, t)) : 0);
    ver('vapor', uV.uCl.value < 9 && uV.uFr.value > 0.1 && fr.intersectsBox(cv)); const pase = partes.nube.visible || partes.vapor.visible; ver('pega', pase);
    if (pase) { uC.uRes.value.copy(_s); const a = renderer.getRenderTarget(), ac = renderer.autoClear, su = renderer.shadowMap.autoUpdate, al = renderer.getClearAlpha(); renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setClearAlpha(0); renderer.setRenderTarget(RT); renderer.render(vS, c); renderer.setRenderTarget(a); renderer.setClearAlpha(al); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = su; }
  }
  return { G, set, partes };
}
