// FUEGO.JS — los dos fuegos de «¿Un pavo real?», su humo y sus pavesas (r170, de día, sin postproceso).
//   const F = await makeFuegos(THREE, R, { scene, E, renderer, S, T, cam, M });   F.set(t, cam);   // F.G ya va en scene
// · LLAMAS: leen un LIBRO DE FOTOGRAMAS de una simulación de fluidos (fuego_masas*, fuego_bola*: los hornea fuego_hornear.py). Entre cuadro y cuadro se sigue la
//   velocidad del gas, así que se mueven sin fantasmas a cualquier ritmo, también hacia atrás. Tres formas: CINTAS (una línea de fuego continua, sin huecos, que sigue
//   el terreno: el pie del pinar y el frente del matorral), TORRES (un árbol entero ardiendo) y LLAMITAS (un trozo del muro, con los lados deshechos).
// · HUMO: la columna es un volumen recorrido con rayos (coliflor, sol y resplandor), en un pase aparte de resolución fija que se compone en z = −36.
// · PAVESAS: trayectorias cerradas calculadas en la tarjeta; las que llegan a z = 0 mueren en la cola de agua (o pasan, mientras no la hay).
// Lo que se mueve solo va con S.reloj(t); los sucesos, con S.*(t) y S.TB. Función pura de t. Pintado: humo 10, hilos 12, llamas 13–15, pavesas 18,
// y 31 (delante del agua) las de la oleada y las que mueren; matorral y la pavesa grande, 40–46. Usa LUZ: dos focos sin sombra que tiñen el suelo y a la gente.
import { cl, mx, sm, pr, e3, eO } from './estado.js';
import * as SIT from './sitios.js';

const AQUI = new URL('.', import.meta.url).href, TAU = Math.PI * 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ texturas: libros de fotogramas y ruidos 3D que se repiten
// cada imagen lleva dos mitades en gris (calor | hollín, o velocidad x | y); la fila 0 de cada cuadro es el suelo. Se lee fila a fila: no hace falta un lienzo enorme
async function libro(THREE, url, w, h, n, cols, canales = 2, rep) {
  const im = new Image(); im.src = AQUI + url; await im.decode(); const an = w * cols * canales;
  const k = document.createElement('canvas'); k.width = an; k.height = h; const c = k.getContext('2d', { willReadFrequently: true }), o = new Uint8Array(w * h * n * canales);
  for (let f = 0; f * cols < n; f++) { c.drawImage(im, 0, f * h, an, h, 0, 0, an, h); const d = c.getImageData(0, 0, an, h).data;
    for (let q = 0; q < canales; q++) for (let j = 0; j < cols && f * cols + j < n; j++) for (let y = 0; y < h; y++) { let a = (y * an + (j + q * cols) * w) * 4 + 1, b = ((f * cols + j) * h + y) * w * canales + q; for (let x = 0; x < w; x++, a += 4, b += canales) o[b] = d[a]; } }
  return tex3(THREE, o, w, h, n, canales === 2 ? THREE.RGFormat : THREE.RedFormat, rep);
}
// rep: 'x', se repite solo a lo largo (el muro); true, en las dos direcciones (los ruidos)
function tex3(THREE, o, w, h, n, fmt, rep) {
  const t = new THREE.Data3DTexture(o, w, h, n); t.format = fmt; t.type = THREE.UnsignedByteType; t.wrapS = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = rep === true ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
// 64³ RGBA: R y G, ruido de gradiente (4 octavas); B, bultos de coliflor (celdas de Worley del revés, 3 octavas); A, bultos finos
function ruido3(THREE) {
  const N = 64, NN = N * N * N, out = new Uint8Array(NN * 4), acc = new Float32Array(NN), fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const pon = (ch, k) => { let m = 0, q = 0; for (let i = 0; i < NN; i++) { m += acc[i]; q += acc[i] * acc[i]; } m /= NN; const sd = Math.sqrt(Math.max(1e-9, q / NN - m * m)); for (let i = 0; i < NN; i++) out[i * 4 + ch] = Math.round(cl(0.5 + (acc[i] - m) / (k * sd)) * 255); };
  for (let ch = 0; ch < 2; ch++) {
    acc.fill(0);
    for (const [f, amp] of [[4, 1], [8, 0.5], [16, 0.25], [32, 0.125]]) {
      const g = new Float32Array(f * f * f * 3), c = N / f;
      for (let i = 0; i < f * f * f; i++) { const z = rnd(i * 3.17 + ch * 71.3 + f * 13.1) * 2 - 1, a = rnd(i * 5.31 + ch * 17.9 + f * 7.7) * TAU, r = Math.sqrt(1 - z * z); g[i * 3] = r * Math.cos(a); g[i * 3 + 1] = r * Math.sin(a); g[i * 3 + 2] = z; }
      for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = x / c, Y = y / c, Z = z / c, i = X | 0, j = Y | 0, k = Z | 0, u = X - i, v = Y - j, w = Z - k, a = fade(u), b = fade(v), d = fade(w); let s = 0;
        for (let q = 0; q < 8; q++) { const I = q & 1, J = (q >> 1) & 1, K = q >> 2, o = ((((k + K) % f) * f + (j + J) % f) * f + (i + I) % f) * 3; s += (I ? a : 1 - a) * (J ? b : 1 - b) * (K ? d : 1 - d) * (g[o] * (u - I) + g[o + 1] * (v - J) + g[o + 2] * (w - K)); }
        acc[(z * N + y) * N + x] += s * amp;
      }
    }
    pon(ch, 4.4);
  }
  for (const [ch, L] of [[2, [[4, 1], [8, 0.42], [16, 0.2]]], [3, [[8, 1], [16, 0.45]]]]) {
    acc.fill(0);
    for (const [f, amp] of L) {
      const P = new Float32Array(f * f * f * 3); for (let i = 0; i < P.length; i++) P[i] = rnd(i * 1.37 + f * 9.1 + ch * 3.3); const c = N / f;
      for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = x / c, Y = y / c, Z = z / c, i = X | 0, j = Y | 0, k = Z | 0; let m = 9;
        for (let K = -1; K < 2; K++) for (let J = -1; J < 2; J++) for (let I = -1; I < 2; I++) { const o = ((((k + K + f) % f) * f + (j + J + f) % f) * f + (i + I + f) % f) * 3, a = i + I + P[o] - X, b = j + J + P[o + 1] - Y, d = k + K + P[o + 2] - Z, q = a * a + b * b + d * d; if (q < m) m = q; }
        acc[(z * N + y) * N + x] += (1 - Math.min(1, m)) * amp;                      // paraboloides: bultos redondos con valles vivos
      }
    }
    pon(ch, 4.6);
  }
  return tex3(THREE, out, N, N, N, THREE.RGBAFormat, true);
}

// ------------------------------------------------------------------ SHADERS
// el color de una llama de día según su calor: naranja rojizo en las puntas, amarillo claro en el pie y en el corazón
const TINTE = /* glsl */`
vec3 tinte(float c, float tono) {
  vec3 col = mix(vec3(0.78, 0.155, 0.010), vec3(0.97, 0.335, 0.024), smoothstep(0.0, 0.27, c));
  col = mix(col, vec3(1.0, 0.535, 0.075), smoothstep(0.24, 0.50, c)); col = mix(col, vec3(1.0, 0.745, 0.245), smoothstep(0.48, 0.76, c)); col = mix(col, vec3(1.0, 0.905, 0.55), smoothstep(0.76, 1.0, c));
  return col * mix(0.74, 1.0, smoothstep(0.35, 0.95, tono));
}`;
const LV = /* glsl */`
attribute vec4 iB, iE, iV, iT, iC;   // base y fase (cuadros) · eje (m) y ancho · vuelo de la punta (m) y altura útil · tipo, espejo, ritmo, semilla · fuerza, tono, hollín, claridad del hollín
uniform vec3 uCam; varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
void main() {
  float x = position.x, y = position.y + 0.5, h = length(iE.xyz); vec3 r = normalize(cross(iE.xyz, uCam - iB.xyz - iE.xyz * 0.4));
  vec3 p = iB.xyz + r * x * iE.w + iE.xyz * y + iV.xyz * y * y;
  vP = vec2(x * iT.y, y); vT = vec4(iT.x, iB.w, iT.z, iT.w); vC = iC; vD = vec3(iE.w, h, iV.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
// tarjetas. tipo 0 y 1: torres; 2: llamita (un trozo del muro). En la bola, un solo cuadro por instante
const LF = /* glsl */`
uniform sampler3D tL, tV, tR; uniform float uF, uN, uBola; uniform vec2 uTx;
varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
${TINTE}
void main() {
  float x = vP.x, y = vP.y, tipo = floor(vT.x + 0.5), fr = vT.y + uF * vT.z, tt = uF * vT.z / 24.0, baja = uBola < 0.5 && tipo > 1.5 ? 1.0 : 0.0;
  vec4 cj = uBola > 0.5 ? vec4(0.0, 0.0, 1.0, 1.0) : baja > 0.5 ? vec4(vT.w * 7.3, 0.0, 0.5 * vD.x / vD.y, 1.0 / 3.0) : vec4(tipo * 0.5, 1.0 / 3.0, 0.5, 2.0 / 3.0);
  // detalle fino: hebras que suben con la llama y deforman la lectura, más cuanto más arriba (en la bola, bultos)
  vec2 m = vP * vD.xy; vec3 q = vec3(m.x * 0.42 + vT.w * 7.3, m.y * 0.15 - tt * 0.95, tt * 0.21 + vT.w * 3.1); if (uBola > 0.5) q = vec3(m * 0.17 + vT.w * 5.3, vT.w * 3.1 + vT.y * 0.004);
  vec4 n1 = texture(tR, q) - 0.5;
  vec2 p = vec2(x + 0.5, y) + (n1.rg * mix(0.042, 0.060, uBola) + n1.ab * 0.020) * (mix(0.05, 0.25, uBola) + y) * vec2(1.0, 0.8);
  vec2 uv = cj.xy + vec2(p.x, clamp(p.y, 0.0, 1.0)) * cj.zw, lo = cj.xy + 0.75 / uTx, hi = cj.xy + cj.zw - 0.75 / uTx; if (baja > 0.5) { lo.x = -99.0; hi.x = 99.0; }
  float f0 = floor(fr), f = fr - f0, z0 = (f0 + 0.5) / uN, z1 = (f0 + 1.5) / uN;
  vec2 v = (texture(tV, vec3(clamp(uv, lo, hi), z0)).rg - 0.502) * 64.0 / uTx;
  vec2 h = mix(texture(tL, vec3(clamp(uv - v * f, lo, hi), z0)).rg, texture(tL, vec3(clamp(uv + v * (1.0 - f), lo, hi), z1)).rg, f);
  if (h.r < 0.03 && h.g * vC.z < 0.02) discard;
  // las hebras se doblan con el calor: siguen la forma de la llama en vez de bajar rectas
  vec4 n2 = texture(tR, vec3(q.x * 2.1 + h.r * 0.42, q.y * 1.9 + h.r * 0.34, q.z * 1.9 + 0.37)) - 0.5;
  float lad = smoothstep(0.5, mix(0.42, 0.22, baja), abs(x) + n1.r * mix(0.07, 0.20, baja));
  float Y = h.r * 1.4 - 0.4 - (1.0 - lad) * 1.1 - (1.0 - vC.x) * (0.55 + 1.6 * y) - smoothstep(mix(0.78, 0.60, max(baja, uBola)), 1.0, y + n1.g * 0.18) * 0.75;
  float hb = n1.g * 0.62 + n2.r * 0.85;                      // hebras claras y oscuras a lo largo de la llama
  Y += hb * mix(0.14, 0.30, y);
  float a = smoothstep(-0.05, 0.17, Y) * smoothstep(0.0, 0.07, y + min(0.0, n1.b * 0.16) + min(0.0, n1.r * 0.10)) * mix(0.66, 1.0, smoothstep(0.06, 0.42, Y));
  float c = clamp(0.05 + Y * mix(0.52, 0.80, vC.y) + (hb * 0.50 + n2.g * 0.34) * smoothstep(-0.05, 0.45, Y), 0.0, 1.0);
  vec3 col = tinte(c, vC.y);
  // hollín: borbotones oscuros que salen de las puntas, con la luz del fuego por debajo; se deshacen antes del borde de la tarjeta
  float s = 0.0, luz = 0.5; if (h.g * vC.z * vC.x > 0.01) { vec4 n3 = texture(tR, vec3(m.x * 0.085 + vT.w * 3.7, m.y * 0.085 - tt * 0.26, vT.w * 5.3 + tt * 0.05)) - 0.5; float bo = smoothstep(0.5, 0.10, abs(x) + n3.r * 0.30) * smoothstep(1.0, 0.55, y + n3.g * 0.40) * smoothstep(0.10, 0.50, y); s = smoothstep(0.18, 0.85, h.g * 1.05 * bo + (n3.b * 1.25 + n3.a * 0.45) * bo) * vC.z * vC.x; luz = clamp(0.45 + n3.b * 1.0 + n3.a * 0.7, 0.0, 1.0); }
  vec3 ho = mix(mix(vec3(0.055, 0.044, 0.038), vec3(0.185, 0.155, 0.135), luz), mix(vec3(0.42, 0.41, 0.40), vec3(0.78, 0.77, 0.75), luz), vC.w) + vec3(0.42, 0.115, 0.012) * smoothstep(-0.45, 0.05, Y) * (1.0 - vC.w);
  float al = a + s * (1.0 - a); if (al < 0.008) discard;
  gl_FragColor = vec4(col * a + ho * s * (1.0 - a), al);
}`;
// cintas: el muro entero, sin costuras, a lo largo de una línea del terreno; cada columna lleva su altura, su fuerza y su tono
const MV = /* glsl */`
attribute vec4 aA, aB;   // s (m a lo largo), v (0–1) · alto (m), fuerza, tono
uniform vec3 uCu, uVu; uniform float uIn; varying vec4 vA, vB;
void main() { float h = aB.x, v = aA.y; vec3 p = position + vec3(0.0, h * v * (1.0 - 0.3 * uIn), 0.0) + uCu * (uIn * h * v) + uVu * (h * v * v); vA = aA; vB = aB; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const MF = /* glsl */`
uniform sampler3D tL, tV, tR; uniform float uF, uN, uPer, uFase, uRit, uSem; uniform vec2 uTx; varying vec4 vA, vB;
${TINTE}
void main() {
  float y = vA.y, k = vB.y; if (k < 0.012) discard; float fr = uFase + uF * uRit, tt = uF * uRit / 24.0; vec2 m = vec2(vA.x, y * vB.x);
  vec3 q = vec3(m.x * 0.42 + uSem * 7.3, m.y * 0.15 - tt * 0.95, tt * 0.21 + uSem * 3.1); vec4 n1 = texture(tR, q) - 0.5;
  vec2 p = vec2(vA.x / uPer, y) + (n1.rg * 0.050 + n1.ab * 0.022) * (0.05 + y) * vec2(0.45, 0.8), uv = vec2(p.x, clamp(p.y, 0.0, 1.0) / 3.0), lo = vec2(-99.0, 0.75 / uTx.y), hi = vec2(99.0, 1.0 / 3.0 - 0.75 / uTx.y);
  float f0 = floor(fr), f = fr - f0, z0 = (f0 + 0.5) / uN, z1 = (f0 + 1.5) / uN;
  vec2 v = (texture(tV, vec3(clamp(uv, lo, hi), z0)).rg - 0.502) * 64.0 / uTx;
  float h = mix(texture(tL, vec3(clamp(uv - v * f, lo, hi), z0)).r, texture(tL, vec3(clamp(uv + v * (1.0 - f), lo, hi), z1)).r, f); if (h < 0.03) discard;
  vec4 n2 = texture(tR, vec3(q.x * 2.1 + h * 0.42, q.y * 1.9 + h * 0.34, q.z * 1.9 + 0.37)) - 0.5;
  float Y = h * 1.4 - 0.4 - (1.0 - k) * (0.55 + 1.6 * y) - smoothstep(0.72, 1.0, y + n1.g * 0.16) * 0.75, hb = n1.g * 0.62 + n2.r * 0.85; Y += hb * mix(0.16, 0.30, y);
  float a = smoothstep(-0.05, 0.17, Y) * smoothstep(0.0, 0.055, y + min(0.0, n1.b * 0.10) + min(0.0, n2.r * 0.05)) * mix(0.66, 1.0, smoothstep(0.06, 0.42, Y)); if (a < 0.008) discard;
  float c = clamp(0.05 + Y * mix(0.52, 0.80, vB.z) + (hb * 0.50 + n2.g * 0.34) * smoothstep(-0.05, 0.45, Y), 0.0, 1.0);
  gl_FragColor = vec4(tinte(c, vB.z) * a, a);
}`;
// el resplandor del frente del matorral en el suelo y en el asfalto de al lado (solo suma luz)
const GV = /* glsl */`attribute vec3 aG; varying vec3 vG; varying vec2 vX; void main() { vG = aG; vX = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const GF = /* glsl */`uniform sampler3D tR; uniform float uT; varying vec3 vG; varying vec2 vX;
void main() { float n = texture(tR, vec3(vX * 0.11, uT * 0.55)).r, g = texture(tR, vec3(vX * vec2(0.035, 0.02), uT * 0.8 + 0.4)).g, i = vG.y * vG.x * (0.45 + 0.75 * n) * (0.70 + 0.65 * g); if (i < 0.004) discard; gl_FragColor = vec4(vec3(1.0, 0.40, 0.085) * i, 0.0); }`;
// la columna de humo: volumen
const HV = /* glsl */`varying vec2 vN; void main() { vN = position.xy * 2.0; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;

const HF = /* glsl */`
uniform sampler3D tR; uniform mat4 uInv; uniform vec3 uCam, uSol, uSolC, uCieC; uniform float uT, uDen, uBase, uAle, uCla, uGlo, uRom; varying vec2 vN;
// 1 en el eje, 0 en el borde: tres columnas que salen de detrás de las copas y se juntan inclinándose a la izquierda
float forma(vec3 p) {
  float h = p.y - uBase; float e = -2.0;
  { float H = max(h, 0.0), w = 11.5 + 0.20 * H; vec2 d = vec2(p.x - (7.0 - 0.30 * H - 0.0035 * H * H), p.z + 47.0 + uAle) / vec2(w, w * 0.62); e = max(e, 1.0 - length(d)); }
  { float H = max(h, 0.0), w = 7.5 + 0.17 * H; vec2 d = vec2(p.x + 13.0 + 0.36 * H, p.z + 43.0 + uAle) / vec2(w, w * 0.7); e = max(e, 1.0 - length(d)); }
  { float H = max(h, 0.0), w = 5.0 + 0.10 * H; vec2 d = vec2(p.x - (21.0 - 0.42 * H), p.z + 44.0 + uAle) / vec2(w, w * 0.8); e = max(e, 1.0 - length(d) - 0.030 * H); }
  return e - 0.9 * smoothstep(7.0, -3.0, h);
}
float dens(vec3 p, float fino, out float e) {
  e = forma(p); if (e < -0.62) return 0.0;
  vec3 q = vec3(p.x + 0.30 * p.y, p.y - uT * 4.6, p.z) * 0.021;
  vec4 n0 = texture(tR, q * 0.55 + vec3(0.0, uT * 0.006, uT * 0.011));
  float su = smoothstep(0.6, 5.5, p.y - 0.12 * max(0.0, -12.9 - p.z) + (n0.b - 0.5) * 5.0); if (su < 0.01) return 0.0;      // contra el suelo se deshace a jirones: ni borde recto ni costura
  q += (n0.rgr - 0.5) * vec3(0.10, 0.07, 0.10);
  float b = texture(tR, q).b, g = fino > 0.5 ? texture(tR, q * 2.9 + 0.31).b : 0.5;
  float d = e + (b - 0.5) * 0.85 + (n0.b - 0.5) * 0.80 + (n0.g - 0.5) * (0.25 + uRom) + (g - 0.5) * (0.46 + 0.3 * uRom) - uRom * 0.42;
  return clamp(d * 5.5, 0.0, 1.0) * su;
}
void main() {
  vec4 w = uInv * vec4(vN, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam);
  if (rd.z > -0.05) { gl_FragColor = vec4(0.0); return; }
  float ta = (-29.0 - uAle - uCam.z) / rd.z, tb = (-68.0 - uAle - uCam.z) / rd.z;
  if (uCam.y + rd.y * tb < 5.5 && uCam.y + rd.y * ta < 4.0) { gl_FragColor = vec4(0.0); return; }
  float t = ta, Tr = 1.0; vec3 C = vec3(0.0); float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); t += jit * 0.8;
  for (int i = 0; i < 46; i++) {
    if (t > tb || Tr < 0.02) break;
    vec3 p = uCam + rd * t; float e, d = dens(p, 1.0, e);
    if (d < 0.004) { t += clamp(-(e + 0.35) * 7.0, 1.1, 9.0); continue; }
    float e2, s1 = dens(p + uSol * 1.25, 1.0, e2), s2 = dens(p + uSol * 4.4, 0.0, e2), od = (s1 * 1.7 + s2 * 3.2) * 0.72, dt = 1.05;
    float sol = 0.80 * exp(-od) + 0.20 * exp(-od * 0.22), amb = 0.35 + 0.65 * exp(-max(e, 0.0) * 2.2);
    vec3 alb = mix(vec3(0.098, 0.079, 0.066) * mix(0.42, 1.0, smoothstep(4.0, 24.0, p.y - uBase + 14.0 * (e - 0.2))), vec3(0.36, 0.35, 0.34), uCla);
    vec3 L = alb * (uSolC * sol * 0.318 + uCieC * amb) + vec3(1.0, 0.30, 0.055) * uGlo * exp(-max(p.y - 7.0, 0.0) / 6.0) * (0.3 + 0.7 * (1.0 - d));
    float a = 1.0 - exp(-d * dt * uDen); C += Tr * a * L; Tr *= 1.0 - a; t += dt;
  }
  gl_FragColor = vec4(C, 1.0 - Tr);
}`;
const CV = /* glsl */`void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CF = /* glsl */`uniform sampler2D tH; uniform vec2 uRes;
void main() { vec4 v = texture2D(tH, gl_FragCoord.xy / uRes); if (v.a < 0.004) discard; gl_FragColor = vec4(v.rgb / v.a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * v.a, v.a); }`;

// pavesas: cada una repite su vuelo con otro azar; si al llegar a z = 0 está la cola de agua, se apaga ahí (puntito de vapor). Pequeñas, alargadas en el sentido en que
// vuelan y nunca pegadas a la cámara (se desvanecen entre 6,5 y 4 m)
const PV = /* glsl */`
attribute vec4 iS; uniform float uT, uTr, uAg0, uAg1, uFu, uOla, uAlto, uK, uMu; uniform vec2 uCola; varying vec2 vQ; varying vec4 vC; varying vec3 vS;
vec4 h4(float n) { return fract(sin(vec4(n, n + 1.37, n + 2.71, n + 4.13) * vec4(127.1, 311.7, 74.7, 269.5)) * 43758.5453); }
vec3 pos(float a, vec4 r, vec4 k, vec3 p0, vec3 v0) { return p0 + v0 * a + vec3(0.0, -0.16 * a * a, 0.0) + vec3(sin(a * 2.3 + k.x * 9.0) + 0.5 * sin(a * 5.1 + k.y * 9.0), 0.7 * sin(a * 3.1 + k.z * 9.0), 0.0) * 0.28 * min(a, 2.0); }
void main() {
  float L, a; vec4 r, k; vec3 p0, v0; float ola = step(0.5, iS.w), ap;
  if (ola < 0.5) {
    L = mix(2.2, 4.6, iS.x); float tt = uT + iS.y * L * 9.0, c = floor(tt / L); a = tt - c * L; r = h4(iS.z * 97.0 + c * 7.13); k = h4(iS.z * 31.0 + c * 3.7 + 5.0);
    p0 = vec3((r.x - 0.5) * 46.0, mix(0.6, 13.0, r.y), mix(-12.0, -20.0, r.z * r.z)); v0 = vec3(-0.5 + (k.x - 0.5) * 1.6, mix(1.4, 5.2, r.w), mix(1.6, 6.4, k.y)); ap = step(iS.x * 0.999, uFu);
  } else {
    L = 2.3; float t0 = uOla - 1.35 + iS.x * 0.95; a = uT - t0; r = h4(iS.z * 53.0); k = h4(iS.z * 19.0 + 2.0);
    p0 = vec3(mix(-6.5, 5.5, r.x), mix(0.7, 6.0, r.y), -12.4 - 2.0 * r.z); vec3 fin = vec3(-0.9 + (k.x - 0.5) * 4.6, mix(0.25, 2.8, k.y * k.y), 7.0 + (k.z - 0.5) * 3.0); v0 = (fin - p0) / mix(1.45, 1.95, r.w); v0.y += 0.16 * 1.7; ap = step(0.0, a) * step(a, L);
  }
  vec3 p = pos(a, r, k, p0, v0), p2 = pos(a + 0.02, r, k, p0, v0); float ac = v0.z > 0.05 ? -p0.z / v0.z : 99.0, u = a / L; vC = vec4(0.0);
  float al = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.72, 1.0, u)) * ap, vap = 0.0;
  if (a > ac) {                                               // ya ha cruzado z = 0: ¿estaba la cola?
    vec3 pc = pos(ac, r, k, p0, v0); float tc = uTr - (a - ac), libre = step(uAg0, tc) * step(tc, uAg1) * step(uAg0, uTr), dentro = 1.0 - step(1.0, dot(pc.xy / uCola, pc.xy / uCola));
    if (dentro * (1.0 - libre) > 0.5) { float b = (a - ac) / 0.40; p = pc + vec3(0.0, 0.42 * b, 0.12 + 0.25 * b); p2 = p + vec3(0.0, 0.1, 0.0); vap = 1.0; al = b < 1.0 ? ap : 0.0; u = b; }
  }
  if (uMu > 0.5 && vap < 0.5) al *= 0.72 * ola * (1.0 - step(uAg0, uTr) * step(uTr, uAg1)) * step(p.z, 0.05); else if (vap != uMu) al = 0.0;     // la oleada se ve a través del agua
  vec4 mv = viewMatrix * vec4(p, 1.0), mw = viewMatrix * vec4(p2, 1.0); float dc = max(0.05, -mv.z), px = projectionMatrix[1][1] / dc * uAlto * 0.5; al *= smoothstep(4.0, 6.5, dc);
  if (al < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float gr = ola > 0.5 ? 1.0 : 0.0, rad = vap > 0.5 ? mix(0.03, 0.10, sqrt(u)) * mix(0.7, 1.3, k.w) : mix(0.010, 0.026, k.w * k.w) * mix(1.0, 1.3, gr), rp = rad * px, mi = (vap > 0.5 ? 3.0 : mix(1.0, 1.7, k.w * k.w) * mix(1.0, 1.25, gr)) * uK, ma = (vap > 0.5 ? 18.0 : mix(2.6, 3.4, gr)) * uK;
  rad *= clamp(rp, mi, ma) / rp;
  vec2 d2 = mw.xy / max(0.05, -mw.z) - mv.xy / dc; float ld = length(d2); d2 = ld > 1e-6 ? d2 / ld : vec2(1.0, 0.0); vec2 q = position.xy * 2.0; vQ = q; q *= vap > 0.5 ? vec2(1.0) : vec2(mix(1.25, 1.7, k.z) + min(1.6, ld * 16.0), 0.72); mv.xy += (d2 * q.x + vec2(-d2.y, d2.x) * q.y) * rad;
  float par = 0.72 + 0.28 * sin(a * (11.0 + 9.0 * k.z) + k.x * 40.0);
  vec3 c = mix(vec3(1.0, 0.70, 0.26), vec3(0.97, 0.36, 0.05), smoothstep(0.05, 0.75, u)); vC = vap > 0.5 ? vec4(1.0, 0.50, 0.10, al) : vec4(c, al * par); vS = vec3(vap, u, k.x * 7.0); gl_Position = projectionMatrix * mv;
}`;
const PF = /* glsl */`varying vec2 vQ; varying vec4 vC; varying vec3 vS;
void main() {
  if (vS.x > 0.5) {                                           // se apaga en el agua: revienta en chispitas que se quedan negras y suelta un poco de vapor
    float u = vS.y, a = 0.0, w = 0.0; for (int i = 0; i < 5; i++) { float f = float(i); vec2 h = fract(sin(vec2(vS.z * 31.7 + f * 17.3, vS.z * 11.3 + f * 29.1)) * 4375.85); float g = h.x * 6.283; vec2 d = vec2(cos(g), sin(g)) * h.y * 0.85 * sqrt(u) - vec2(0.0, 0.5 * u * u); a = max(a, (1.0 - smoothstep(0.02, 0.10 + 0.10 * fract(h.x * 7.0), length((vQ - d) * vec2(1.0, 0.75)))) * step(f, 3.5)); w += exp(-dot(vQ - d * 0.8, vQ - d * 0.8) * 7.0); }
    a *= 1.0 - smoothstep(0.12, 0.42, u); w = min(1.0, w * 0.30) * 0.40 * smoothstep(0.0, 0.25, u) * (1.0 - u) * (1.0 - smoothstep(0.75, 1.0, length(vQ))); a *= vC.a; w *= vC.a * (1.0 - a); if (a + w < 0.012) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.80, 0.34), vec3(0.96, 0.36, 0.05), smoothstep(0.0, 0.35, u)) * a + vec3(0.80, 0.82, 0.85) * w, a + w); return;
  }
  float l = length(vQ), g = atan(vQ.y, vQ.x), i = 0.10 * sin(g * 3.0 + vS.z * 11.0) + 0.06 * sin(g * 5.0 + vS.z * 29.0), a = (1.0 - smoothstep(0.66, 0.92, l + i)) * vC.a; if (a < 0.012) discard;      // un trocito de corteza: corazón claro y borde rojo
  gl_FragColor = vec4(mix(mix(vec3(1.0, 0.90, 0.60), vC.rgb, smoothstep(0.05, 0.42, l)), vec3(0.80, 0.15, 0.01), smoothstep(0.45, 0.90, l + i)) * a, a);
}`;

// hilos de humo claro (los troncos ya quemados y el matorral): libro de fotogramas de un hilo que se ondula, se abre y se deshace al subir. Nace deshecho, sin borde
const WF = /* glsl */`
uniform sampler3D tL, tR; uniform float uF, uN; varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
void main() {
  float x = vP.x / mix(0.62, 1.0, smoothstep(0.0, 0.8, vP.y)), y = vP.y, tt = uF * vT.z / 24.0; if (abs(x) > 0.5) discard; vec4 n = texture(tR, vec3(x * 0.5 + vT.w * 7.0, y * 0.9 - tt * 0.14, vT.w * 3.0 + tt * 0.03)) - 0.5;
  vec2 p = vec2(x + 0.5, y) + n.rg * 0.16 * (0.15 + y); float h = texture(tL, vec3(clamp(p, vec2(0.01), vec2(0.99, 0.985)), (vT.y + uF * vT.z + 0.5) / uN)).r;
  float a = smoothstep(0.0, 0.85, h) * (0.75 + n.b * 0.9) * vC.x * smoothstep(0.0, 0.26, y + n.r * 0.10) * smoothstep(1.0, 0.45, y + n.g * 0.4) * smoothstep(0.5, 0.26, abs(x) + n.a * 0.10); if (a < 0.006) discard;
  vec3 c = mix(vec3(0.44, 0.43, 0.42), vec3(0.86, 0.85, 0.83), clamp(0.62 + n.b * 0.9 - x * 0.35, 0.0, 1.0)) * vC.y; gl_FragColor = vec4(c * a, a);
}`;
// chispas calculadas en la CPU (las de la copa, la pavesa y el matorral): iP, sitio y radio (m); iQ, edad 0–1, giro (vueltas), opacidad y cuánto se alarga
const KV = /* glsl */`attribute vec4 iP, iQ; uniform float uAlto; varying vec2 vQ; varying vec4 vC; varying vec3 vS; void main() { vS = vec3(0.0, 0.0, iQ.y * 3.0); vec4 mv = viewMatrix * vec4(iP.xyz, 1.0); float px = projectionMatrix[1][1] / max(0.05, -mv.z) * uAlto * 0.5, k = uAlto / 1920.0, r = clamp(iP.w * px, 0.9 * k, 4.2 * k) / px; vQ = position.xy * 2.0; float g = iQ.y * 6.283; vec2 q = vQ * vec2(iQ.w, 0.66); mv.xy += vec2(q.x * cos(g) - q.y * sin(g), q.x * sin(g) + q.y * cos(g)) * r; vC = vec4(mix(vec3(1.0, 0.76, 0.32), vec3(0.96, 0.33, 0.04), iQ.x), iQ.z); gl_Position = projectionMatrix * mv; }`;
// la rama encendida: carbón con brasa en las grietas
const RV = /* glsl */`varying vec3 vO, vN2; void main() { vO = position; vN2 = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RF = /* glsl */`uniform sampler3D tR; uniform float uT; uniform vec3 uSol; varying vec3 vO, vN2; void main() { float n = texture(tR, vO * vec3(3.1, 4.6, 4.6)).b, m = texture(tR, vO * 0.8 + vec3(0.0, uT * 0.35, 0.0)).g, b = smoothstep(0.50, 0.24, n) * smoothstep(0.30, 0.62, m); vec3 c = vec3(0.07, 0.05, 0.04) * (0.6 + 1.6 * max(0.0, dot(vN2, uSol))); c = mix(c, mix(vec3(0.86, 0.15, 0.012), vec3(1.0, 0.56, 0.12), smoothstep(0.55, 1.0, b)), b * 0.95); gl_FragColor = vec4(c, 1.0); }`;

export async function makeFuegos(THREE, R, { scene, E, renderer, S, T, cam, M }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), { hT, FUEGO1, FUEGO2, PAVESA, PINOS, COLA } = SIT, TB = S.TB;
  const G = new THREE.Group(); G.name = 'fuego'; scene.add(G);
  const [tL, tV, tB, tBV, tH] = await Promise.all([libro(THREE, 'fuego_masas.webp', 512, 768, 64, 8, 2, 'x'), libro(THREE, 'fuego_masas_v.webp', 128, 192, 64, 8, 2, 'x'), libro(THREE, 'fuego_bola.webp', 256, 320, 48, 8), libro(THREE, 'fuego_bola_v.webp', 64, 80, 48, 8), libro(THREE, 'fuego_hilo.webp', 80, 240, 96, 12, 1)]);
  const tR = ruido3(THREE), PREM = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const solC = E.sol.color.clone().multiplyScalar(E.sol.intensity), dirS = E.dir.clone().normalize(), cw = V(0, 0, 0), cf = V(0, 0, -1), cu = V(0, 1, 0), cr = V(1, 0, 0), _s = new THREE.Vector2(), TX = { value: new THREE.Vector2(512, 768) };

  // ---------------------------------------------------------------- tarjetas (una malla por capa)
  function tarjetas(max, orden, clase) {                     // clase: 'masa' (torres y llamitas), 'bola', 'hilo'
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, 1, 8), A = {}, bola = clase === 'bola', hilo = clase === 'hilo'; g.index = p.index; g.setAttribute('position', p.getAttribute('position'));
    for (const n of ['iB', 'iE', 'iV', 'iT', 'iC']) { A[n] = new Float32Array(max * 4); g.setAttribute(n, new THREE.InstancedBufferAttribute(A[n], 4).setUsage(THREE.DynamicDrawUsage)); } g.instanceCount = 0;
    const u = { tL: { value: hilo ? tH : bola ? tB : tL }, tV: { value: bola ? tBV : tV }, tR: { value: tR }, uF: { value: 0 }, uN: { value: bola ? 48 : hilo ? 96 : 64 }, uBola: { value: bola ? 1 : 0 }, uCam: { value: cw }, uTx: bola ? { value: new THREE.Vector2(256, 320) } : TX };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: LV, fragmentShader: hilo ? WF : LF, side: THREE.DoubleSide, ...PREM })); m.frustumCulled = false; m.renderOrder = orden; G.add(m);
    // l: { x, y, z, h, w, e (eje, si no es vertical), v (vuelo), fase, tipo, esp, rit, sem, k, tono, hol, cla }
    return { m, u, pinta(L, f) { const n = Math.min(max, L.length); u.uF.value = f;
      for (let i = 0; i < n; i++) { const l = L[i], o = i * 4, e = l.e; A.iB[o] = l.x; A.iB[o + 1] = l.y; A.iB[o + 2] = l.z; A.iB[o + 3] = l.fase; A.iE[o] = e ? e.x : 0; A.iE[o + 1] = e ? e.y : l.h; A.iE[o + 2] = e ? e.z : 0; A.iE[o + 3] = l.w; A.iV[o] = l.vx || 0; A.iV[o + 1] = l.vy || 0; A.iV[o + 2] = l.vz || 0; A.iV[o + 3] = 0;
        A.iT[o] = l.tipo || 0; A.iT[o + 1] = l.esp; A.iT[o + 2] = l.rit; A.iT[o + 3] = l.sem; A.iC[o] = l.k; A.iC[o + 1] = l.tono; A.iC[o + 2] = l.hol || 0; A.iC[o + 3] = l.cla || 0; }
      g.instanceCount = n; m.visible = n > 0; for (const q in A) g.attributes[q].needsUpdate = true; } };
  }
  // ---------------------------------------------------------------- cintas: { x0, x1, z(x), per (m que tarda en repetirse), paso, fase, sem, rit, esp } → set(f, col) con col(i, x, z) = [alto, fuerza, tono]
  function cinta(o, orden) {
    const n = Math.ceil((o.x1 - o.x0) / o.paso), F = 5, nv = (n + 1) * F, g = new THREE.BufferGeometry(), P = new Float32Array(nv * 3), a = new Float32Array(nv * 4), b = new Float32Array(nv * 4), ix = [], C = [];
    for (let i = 0; i <= n; i++) { const x = o.x0 + (o.x1 - o.x0) * i / n, z = o.z(x), y = hT(x, z) - 0.10; C.push([x, z]); for (let j = 0; j < F; j++) { const k = i * F + j; P.set([x, y, z], k * 3); a.set([x * (o.esp || 1), j / (F - 1), 0, 0], k * 4); if (i < n && j < F - 1) ix.push(k, k + F, k + 1, k + 1, k + F, k + F + 1); } }
    g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.BufferAttribute(b, 4).setUsage(THREE.DynamicDrawUsage));
    const u = { tL: { value: tL }, tV: { value: tV }, tR: { value: tR }, uF: { value: 0 }, uN: { value: 64 }, uTx: TX, uPer: { value: o.per }, uFase: { value: o.fase }, uRit: { value: o.rit }, uSem: { value: o.sem }, uCu: { value: cu }, uVu: { value: V(0, 0, 0) }, uIn: { value: 0 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: MV, fragmentShader: MF, side: THREE.DoubleSide, ...PREM })); m.frustumCulled = false; m.renderOrder = orden; G.add(m);
    return { m, u, C, set(f, col) { u.uF.value = f; let hay = false; for (let i = 0; i <= n; i++) { const q = col(i, C[i][0], C[i][1]); if (q[1] > 0.015) hay = true; for (let j = 0; j < F; j++) { const k = (i * F + j) * 4; b[k] = q[0]; b[k + 1] = q[1]; b[k + 2] = q[2]; } } m.visible = hay; g.attributes.aB.needsUpdate = true; } };
  }

  // ---------------------------------------------------------------- EL PINAR
  // b: lo que queda detrás de la cola de agua (naranja oscuro, entre los troncos); a los lados, masas que se comen árboles enteros
  const tras = x => 1 - sm(8.5, 12.5, Math.abs(x - 1.6)), zona = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.33 + z * 0.21 + 2.0);
  const ond = (x, s) => 0.5 + 0.27 * Math.sin(x * 0.47 + s * 2.3) + 0.23 * Math.sin(x * 1.13 + s * 5.1);                    // 0–1, a trozos: por dónde arde más
  const F1C = [[-26.5, 12.5, 26], [-21.3, 10, 21], [-17.0, 7.8, 16.5], [-13.5, 5.8, 12.5], [-11.8, 2.7, 6.8]].map(([z0, win, per], f) => {
    const c = cinta({ x0: FUEGO1.x0 - 4, x1: FUEGO1.x1 + 6, paso: 1.1, per, fase: 17 * f + 5, sem: 0.17 + 0.19 * f, rit: 0.75 * Math.sqrt(9 / win), esp: f % 2 ? 1 : -1, z: x => z0 + 0.55 * Math.sin(x * 0.31 + f * 2.1) + 0.30 * Math.sin(x * 0.83 + f * 4.7) }, [13.0, 13.2, 13.4, 14.5, 14.7][f]);
    c.col = c.C.map(([x, z]) => { const b = tras(x), q = ond(x, f + 1); return { h: win * (f === 4 ? mx(0.55, 1.05, q) : mx(0.50, 1.10, q) * (1 - 0.22 * b)), t0: mx(1.16, 0.46, b) * mx(0.82, 1, f / 4), t1: 1.10 * mx(0.86, 1, f / 4), th: 0.03 + 0.26 * zona(x, z) + 0.05 * rnd(x * 3.1 + f), p: x * 0.9 + f }; }); return c; });
  const FP = []; let nn = 0;
  const pon = (o, L = FP) => { const i = nn++, r = j => rnd(i * 7.31 + j * 1.93 + 11.7); L.push({ fase: r(1) * 64, esp: r(2) < 0.5 ? -1 : 1, sem: r(3), f1: mx(0.5, 1.1, r(4)), p1: r(5) * TAU, th: 0.08 + 0.34 * zona(o.x, o.z) + 0.16 * r(6), cla: 0, ...o, rit: (o.rit || 0.75) * Math.sqrt(9 / Math.max(2.2, o.h)) * mx(0.9, 1.1, r(7)) }); };
  // llamas medias, entre los troncos
  for (const [z, paso, s] of [[-15.0, 3.4, 1], [-19.2, 3.6, 2], [-23.8, 4.2, 3]]) for (let x = -28; x < 29; x += paso) {
    const i = x * 5.3 + s * 41.7, xx = x + (rnd(i) - 0.5) * 2.2, zz = z + (rnd(i + 1) - 0.5) * 1.6, b = tras(xx); if (rnd(i + 2) > 0.72 - 0.12 * b) continue;
    const h = mx(6.5, 11.5, rnd(i + 3)) * (1 - 0.18 * b); pon({ x: xx, z: zz, y: hT(xx, zz) - 0.2, w: h * mx(0.48, 0.62, rnd(i + 4)), h, tipo: rnd(i + 5) < 0.5 ? 0 : 1, tono: mx(1.06, 0.46, b) * mx(0.9, 1.08, rnd(i + 6)) * mx(1.03, 0.85, s / 3), tonS: mx(0.92, 1.1, rnd(i + 6)), hol: 0.22 }); }
  // TORRES: [x, z, alto, ancho/alto, tono detrás del agua, hollín, cuándo se apaga]
  for (const [x, z, h, a, tono, hol, th] of [
    [-9.4, -14.4, 16.5, 0.56, 1.14, 0.45, 0.34], [-12.9, -15.4, 18.0, 0.56, 1.16, 0.50, 0.50], [-8.3, -21.6, 19.5, 0.54, 1.02, 0.60, 0.42], [-16.3, -14.6, 17.0, 0.58, 1.14, 0.45, 0.30], [-20.5, -15.6, 17.0, 0.58, 1.12, 0.45, 0.44],
    [12.2, -14.1, 15.5, 0.56, 1.16, 0.40, 0.46], [15.6, -14.6, 17.5, 0.56, 1.16, 0.45, 0.32], [18.6, -18.4, 19.0, 0.56, 1.08, 0.55, 0.52], [14.0, -19.4, 19.5, 0.52, 1.00, 0.60, 0.38], [22.3, -15.6, 17.5, 0.58, 1.12, 0.45, 0.40], [21.5, -22.8, 19.0, 0.56, 1.02, 0.55, 0.36],
    [9.6, -16.2, 11.5, 0.52, 0.74, 0.30, 0.28],
    [-2.2, -27.0, 17.0, 0.54, 0.62, 0.55, 0.40], [3.4, -26.2, 18.5, 0.54, 0.66, 0.60, 0.48], [8.8, -27.4, 17.5, 0.56, 0.62, 0.55, 0.34]]) for (let j = 0; j < (Math.abs(x - 1.6) > 9 ? 2 : 1); j++) {
    const i = x * 3.3 + z + j * 5.5, xx = x + (j ? (rnd(i) < 0.5 ? -1 : 1) * 1.9 : 0), zz = z + (j ? 0.9 : 0), H = h * (j ? 0.72 : 1); pon({ x: xx, z: zz, y: hT(xx, zz) - 0.3, h: H, w: H * a * (j ? 1.12 : 1), tipo: (j + (rnd(i + 3) < 0.5 ? 0 : 1)) % 2, tono, tonS: Math.max(tono, 1.0), hol, th: th - 0.10 * j, rit: 0.80 }); }
  // el pino de COPA: ya arde al empezar (la llama le sube por el tronco); en «fuego» revienta entero
  const PC = PINOS[0]; pon({ x: PC.x - 0.3, z: PC.z + 1.2, y: PC.y - 0.2, h: 12.6, w: 6.6, tipo: 0, tono: 1.08, hol: 0.30, th: 0.30 });
  for (let j = 0; j < 3; j++) pon({ x: PC.x + [0.2, -1.7, 1.6][j], z: PC.z + [2.2, 1.4, 1.0][j], y: PC.y - 0.3, h: [18.0, 15.5, 14.2][j], w: [9.6, 8.6, 8.0][j], tipo: (j + 1) % 2, tono: 1.14, hol: 0.60, copa: 0.08 + 0.06 * j, th: 0.35 + 0.05 * j });
  // la llamarada de «protegerte»: dos lenguas que asoman por encima de la cola, a los dos lados del centro
  for (const [x, z, h] of [[-5.4, -13.0, 17.5], [4.9, -13.2, 18.5], [8.3, -13.6, 15.0]]) pon({ x, z, y: hT(x, z) - 0.3, h, w: h * 0.55, tipo: x > 5 ? 0 : 1, tono: 1.22, hol: 0.35, lla: 1, th: 0.3 });
  // restos: unos pocos focos bajos al pie de los troncos cuando ya se ha consumido; se apagan antes de «¿Dónde…?»: detrás de la A no queda fuego
  for (let j = 0; j < 10; j++) { const p = PINOS[[0, 9, 12, 14, 16, 33, 36, 38, 60, 64][j]], r = q => rnd(j * 4.3 + q * 2.9 + 60), x = p.x + (r(1) - 0.5) * 0.9, z = p.z + 0.45, h = mx(1.6, 2.8, r(3)); pon({ x, z, y: hT(x, z) - 0.06, h, w: h * 0.9, tipo: 2, tono: 0.95, hol: 0, resto: r(5) }); }
  const lejos = l => l.z < -17.8;
  const LP0 = tarjetas(80, 13.3, 'masa'), LP = tarjetas(120, 14, 'masa'), LB = tarjetas(4, 15, 'bola'), LH = tarjetas(40, 12, 'hilo');

  // ---------------------------------------------------------------- EL MATORRAL: prende en (−3,2; 32,2) y corre a los lados. Un frente continuo en el borde que mira a la gasolinera; detrás, llamitas y rescoldos
  const F0 = PAVESA[3], tpx = (x, z = 32) => TB.f2 + 0.04 + 0.85 * Math.hypot(x - F0[0], (z - 32) * 1.6) / 17 + 0.8 * sm(-6.5, -10.5, x);      // la punta izquierda prende la última: por ahí salen corriendo los curiosos
  const lim = x => mx(1, 0.60, sm(-4, 9, x));                    // a la derecha, más bajo: en la pregunta no tapa ni la C ni a nadie
  const F2C = [[31.35, 5.0, 10.4], [32.0, 5.6, 11.6], [32.8, 4.4, 9.3]].map(([z0, win, per], f) => {
    const c = cinta({ x0: FUEGO2.x0 - 1.5, x1: FUEGO2.x1 + 2.5, paso: 0.5, per, fase: 23 * f + 9, sem: 0.31 + 0.23 * f, rit: 0.80 * Math.sqrt(9 / win), esp: f % 2 ? -1 : 1, z: x => z0 + 0.38 * Math.sin(x * 0.37 + 1.2) + 0.20 * Math.sin(x * 0.91 + f * 2.2) }, 41 + 0.4 * f);
    c.col = c.C.map(([x, z]) => ({ h: win * mx(0.62, 1.10, ond(x * 1.25, f + 7)) * lim(x), tp: tpx(x, z), p: x * 0.8 + f * 2, bo: sm(FUEGO2.x0 - 1.5, FUEGO2.x0 + 1.2, x) * (1 - sm(FUEGO2.x1 - 1.0, FUEGO2.x1 + 2.5, x)) })); return c; });
  const FM = []; for (let j = 0; j < 9; j++) { const x = [-14.0, -10.6, -7.6, -5.0, -2.4, 0.6, 3.9, 7.4, 11.0][j], z = 31.7 + 0.5 * rnd(j * 3.7), h = mx(4.8, 6.0, rnd(j * 5.1 + 2)) * lim(x); pon({ x, z, y: hT(x, z) - 0.15, h, w: h * 0.52, tipo: j % 2, tono: 1.18, hol: 0.0, len: 1 }, FM); }          // las lenguas más altas
  for (let j = 0; j < 40; j++) { const r = q => rnd(j * 6.7 + q * 2.1 + 90), x = mx(FUEGO2.x0, FUEGO2.x1, r(1)), z = mx(33.6, 38.2, r(2)), h = mx(0.9, 2.3, r(3) * r(3)) * mx(1, 0.7, (z - 33.6) / 4.6); pon({ x, z, y: hT(x, z) - 0.08, h, w: h * mx(0.8, 1.3, r(4)), tipo: 2, tono: mx(0.9, 1.1, r(5)), hol: 0 }, FM); }
  for (let j = 0; j < 3; j++) { const h = [7.0, 6.0, 5.6][j], x = F0[0] + [0, -1.5, 1.6][j], z = F0[2] + [0.3, 0.1, 0.1][j]; pon({ x, z, y: hT(x, z) - 0.2, h, w: h * 0.60, tipo: j % 2, tono: 1.22, hol: 0.10, cla: 0.6, bro: 1 }, FM); }                       // la llamarada del primer momento
  for (const l of FM) l.tp = tpx(l.x, l.z);
  const LM = tarjetas(80, 42.5, 'masa'), LMH = tarjetas(16, 43, 'hilo');
  // hilos de humo blanco: salen del pie de los troncos cuando el pinar ya se ha consumido
  const FH = []; [10, 11, 0, 12, 13, 14, 15, 16, 17, 33, 34, 35, 36, 38, 39, 9, 58, 60, 62, 64].forEach((i, j) => { const p = PINOS[i], r = q => rnd(j * 5.7 + q * 2.3 + 3); FH.push({ x: p.x + (r(1) - 0.5) * 1.2, z: p.z + 0.35, y: p.y - 0.3 + p.h * 0.05 * r(2), h: mx(9, 15, r(3)), w: mx(3.4, 6.0, r(4)), fase: r(5) * 96, esp: r(6) < 0.5 ? -1 : 1, rit: mx(0.45, 0.65, r(7)), sem: r(8), t0: r(9), fz: mx(0.35, 0.75, r(10)) }); });
  const FHM = []; for (let j = 0; j < 14; j++) { const r = q => rnd(j * 9.1 + q * 1.7 + 40), x = mx(-16, 12, (j + r(1) * 0.7) / 14), z = mx(32.6, 35.5, r(2)); FHM.push({ x, z, y: hT(x, z) + 0.3, h: mx(4.6, 6.8, r(3)), w: mx(2.8, 4.4, r(4)), fase: r(5) * 96, esp: j % 2 ? 1 : -1, rit: 0.9, sem: r(8), fz: mx(0.6, 1, r(9)), tp: tpx(x, z) }); }
  // el resplandor en el suelo, delante y debajo del frente
  const GL = (() => { const xs = [], zs = [28.0, 28.8, 29.6, 30.4, 31.2, 31.9, 32.7, 33.6, 34.8, 36.2], P = [], q = [], ix = []; for (let x = FUEGO2.x0 - 2; x <= FUEGO2.x1 + 3; x += 0.8) xs.push(x);
    for (const x of xs) for (const z of zs) { P.push(x, Math.max(hT(x, z), 0) + 0.05, z); q.push(0, z < 31.6 ? Math.exp(-Math.pow((31.6 - z) / 1.7, 2)) : Math.exp(-Math.pow((z - 31.6) / 2.0, 2)), 0); } const m = zs.length; for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const b = new THREE.Float32BufferAttribute(q, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aG', b); g.setIndex(ix); const u = { tR: { value: tR }, uT: { value: 0 } };
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: GV, fragmentShader: GF, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...PREM })); o.frustumCulled = false; o.renderOrder = 40; G.add(o);
    return { set(tau, f) { u.uT.value = tau; let hay = false; xs.forEach((x, i) => { const k = f(x); if (k > 0.01) hay = true; for (let j = 0; j < m; j++) b.array[(i * m + j) * 3] = k; }); o.visible = hay; b.needsUpdate = true; } }; })();

  // ---------------------------------------------------------------- chispas sueltas (CPU)
  const KN = 460, kg = new THREE.InstancedBufferGeometry(), kP = new Float32Array(KN * 4), kQ = new Float32Array(KN * 4), uK = { uAlto: { value: 1920 } }; { const p = new THREE.PlaneGeometry(1, 1); kg.index = p.index; kg.setAttribute('position', p.getAttribute('position')); kg.setAttribute('iP', new THREE.InstancedBufferAttribute(kP, 4).setUsage(THREE.DynamicDrawUsage)); kg.setAttribute('iQ', new THREE.InstancedBufferAttribute(kQ, 4).setUsage(THREE.DynamicDrawUsage)); }
  const KM = new THREE.Mesh(kg, new THREE.ShaderMaterial({ uniforms: uK, vertexShader: KV, fragmentShader: PF, ...PREM })); KM.frustumCulled = false; KM.renderOrder = 46; G.add(KM); let kn = 0;
  const chispa = (x, y, z, r, edad, giro, al, lar = 1.25) => { if (kn >= KN || al < 0.02) return; const o = kn++ * 4; kP[o] = x; kP[o + 1] = y; kP[o + 2] = z; kP[o + 3] = r; kQ[o] = edad; kQ[o + 1] = giro; kQ[o + 2] = al; kQ[o + 3] = lar; };
  const rumbo = v => Math.atan2(v.dot(cu), v.dot(cr)) / TAU;     // el giro que alarga una chispa en el sentido en que vuela (visto desde la cámara)

  // ---------------------------------------------------------------- LA PAVESA: un trozo de corteza al rojo que cruza por encima de la marquesina, con otras más pequeñas a su lado
  const CP = new THREE.CatmullRomCurve3(PAVESA.map(p => V(...p)), false, 'centripetal'); CP.arcLengthDivisions = 400;
  const donde = u => { const p = CP.getPointAt(cl(u)); p.x += 0.35 * Math.sin(u * 9.0) * Math.sin(u * Math.PI); return p; }, paso = t => { const x = S.pavesa(t); return 0.86 * x + 0.14 * x * x * x; };
  const ESC = 0.27, RA = new THREE.Group(); { const m = new THREE.ShaderMaterial({ uniforms: { tR: { value: tR }, uT: { value: 0 }, uSol: { value: dirS } }, vertexShader: RV, fragmentShader: RF }), palo = (P, r, pt = 0.30) => { const c = new THREE.CatmullRomCurve3(P.map(p => V(...p))), g = new THREE.TubeGeometry(c, 16, r, 8), q = g.attributes.position, n = 9; for (let i = 0; i <= 16; i++) { const v = i / 16, o = c.getPointAt(v), k0 = Math.min(1, 0.10 + v / 0.16) * Math.min(1, pt + (1 - v) / 0.35); for (let j = 0; j < n; j++) { const s = i * n + j, k = k0 * (0.72 + 0.5 * rnd(i * 3.1 + (j % 8) * 7.7 + r * 90)); q.setXYZ(s, o.x + (q.getX(s) - o.x) * k, o.y + (q.getY(s) - o.y) * k, o.z + (q.getZ(s) - o.z) * k); } } g.computeVertexNormals(); RA.add(new THREE.Mesh(g, m)); };
    palo([[-0.56, 0, 0], [-0.22, 0.07, 0.03], [0.1, -0.02, -0.03], [0.58, 0.09, 0.02]], 0.17, 0.05); palo([[-0.1, 0.05, 0], [0.10, 0.20, 0.1], [0.22, 0.36, 0.14]], 0.07, 0.05); palo([[0.2, 0.0, 0], [0.34, -0.15, -0.1], [0.42, -0.30, -0.2]], 0.055, 0.05); palo([[-0.3, 0.05, 0], [-0.40, 0.2, -0.12], [-0.52, 0.28, -0.16]], 0.05, 0.05); RA.userData.m = m; RA.traverse(o => { o.renderOrder = 41; }); } G.add(RA);
  const LR = tarjetas(4, 44, 'masa'), LN = tarjetas(2, 40, 'hilo');
  // las compañeras: brasas sueltas que salen y caen un poco antes o después, cada una por su lado
  const COM = Array.from({ length: 10 }, (_, j) => { const r = q => rnd(j * 8.3 + q * 3.1 + 17); return { d: mx(-0.10, 0.16, r(1)), a: V((r(2) - 0.5) * 3.4, (r(3) - 0.35) * 2.6, (r(4) - 0.5) * 3.0), b: V((r(5) - 0.5) * 7.0, 0, (r(6) - 0.3) * 1.6), r: mx(0.045, 0.085, r(7)), g: r(8) }; });
  function pavesa(t, tau) {
    const u = paso(t), viva = u > 0 && u < 1; RA.visible = viva; vis.length = 0;
    if (viva) {
      const p = donde(u), v = donde(Math.min(1, u + 0.01)).sub(donde(Math.max(0, u - 0.01))).normalize(); RA.position.copy(p); RA.rotation.set(tau * 5.1, tau * 3.7 + 1, tau * 4.3); RA.userData.m.uniforms.uT.value = tau; RA.scale.setScalar(ESC * sm(0, 0.02, u));
      for (let j = 0; j < 3; j++) { const e = v.clone().multiplyScalar(-[0.85, 0.62, 1.05][j]).add(V([-0.08, 0.1, -0.2][j], [0.25, 0.2, 0.14][j], 0)); vis.push({ x: p.x + [0, 0.10, -0.12][j] - e.x * 0.16, y: p.y - e.y * 0.16, z: p.z + 0.06 * j - e.z * 0.16, e, h: 1, w: [0.5, 0.38, 0.35][j], vx: 0, vy: 0.12, vz: 0, fase: j * 21, tipo: 2, esp: j % 2 ? 1 : -1, rit: 2.0, sem: 0.2 + 0.3 * j, k: sm(0, 0.05, u), tono: 1.18, hol: 0.0 }); }
    }
    LR.pinta(vis, tau * 24);
    vis.length = 0; if (viva) for (let j = 0; j < 2; j++) { const d = [0.40, 0.75][j], q = n => donde(paso(t - n)).add(V(SIT.VIENTO[0] * n * 1.5 - 1.0 * n, 1.2 * n, 0)), p0 = q(0), p1 = q(d / 2), p2 = q(d), w = p0.clone().add(p2).addScaledVector(p1, -2).multiplyScalar(2), e = p2.clone().sub(p0).sub(w), L = p2.distanceTo(p0); if (L < 0.4) continue;
      vis.push({ x: p0.x, y: p0.y, z: p0.z, e, h: L, w: [1.1, 2.2][j], vx: w.x, vy: w.y, vz: w.z, fase: 13 + j * 40, esp: j ? -1 : 1, rit: 1.2, sem: 0.4 + j * 0.3, k: [0.42, 0.26][j] * sm(0.4, 2.0, L), tono: 0.92 }); }
    LN.pinta(vis, tau * 24);
    const t1 = TB.f2, t0 = T.mismo - 0.55; if (t < t0 - 2.5 || t > t1 + 1.0) return;
    for (const c of COM) { const f = n => { const q = paso(t - n - c.d), p = donde(q); return p.addScaledVector(c.a, Math.sin(q * Math.PI)).addScaledVector(c.b, q * q); }, q = paso(t - c.d); if (q <= 0 || q >= 1) continue; const p = f(0), g = rumbo(p.clone().sub(f(0.03))); chispa(p.x, p.y, p.z, c.r, 0.2, g, sm(0, 0.05, q), 2.0); for (let j = 1; j < 5; j++) { const s = f(0.035 * j + 0.012 * rnd(j + c.g * 9)); chispa(s.x + 0.10 * (rnd(j * 3 + c.g) - 0.5), s.y + 0.1 * (rnd(j * 5 + c.g) - 0.5), s.z, c.r * 0.45, 0.4 + 0.15 * j, g, 0.75 - 0.14 * j, 1.6); } }
    // estela corta de chispas
    for (let i = 0; i < 120; i++) { const tb = t1 - 2.4 + (i + rnd(i * 3.1)) / 120 * 2.4, a = t - tb, L = mx(0.30, 0.85, rnd(i * 1.9 + 4)), ub = paso(tb); if (a < 0 || a > L || ub <= 0) continue; const q = donde(ub), s = (j) => rnd(i * 7.7 + j * 2.9) - 0.5; chispa(q.x + s(1) * 1.7 * a + s(2) * 0.2, q.y + s(3) * 1.3 * a + 0.3 * a - 1.8 * a * a, q.z + 1.6 * a + s(4) * 1.7 * a, mx(0.014, 0.036, rnd(i * 2.3) ** 2), 0.25 + 0.75 * a / L, i * 0.37 + a, (1 - sm(0.6, 1, a / L)) * 0.95); }
  }

  const vis = [], vi2 = [];
  const oleada = t => eO(pr(t, T.protegerte - 0.35, 0.38)) * (1 - sm(TB.reb0 + 0.05, TB.reb0 + 0.5, t));             // la llamarada de «protegerte»: 0–1
  function llamas(t, tau) {
    const F = S.fuego1(t), qm = S.quemado(t), sin = sm(TB.reb0 + 0.1, TB.reb0 + 0.6, t) * (1 - sm(TB.abre + 0.1, TB.abre + 0.8, t)), ol = oleada(t), fr = tau * 24, lat2 = (p, f = 0.8) => 1 + 0.10 * Math.sin(tau * f * TAU + p) + 0.06 * Math.sin(tau * f * 2.7 * TAU + p * 2); vis.length = vi2.length = 0;
    const prof = l => (l.x - cw.x) * cf.x + (l.y + l.h * 0.3 - cw.y) * cf.y + (l.z - cw.z) * cf.z, orden = (a, b) => b.d - a.d;
    // las líneas de fuego del pinar
    for (const c of F1C) { c.u.uVu.value.set(-0.10, 0, 0.08 + 0.16 * sin); c.set(fr, (i) => { const q = c.col[i], k = F > 0 ? sm(q.th - 0.02, q.th + 0.30, F) : 0; return [q.h * lat2(q.p) * (0.35 + 0.65 * k) * (1 + 0.14 * sin), k, mx(q.t0, q.t1, sin)]; }); }
    for (const l of FP) {
      let k = l.resto !== undefined ? sm(0.45, 0.95, qm) * (1 - sm(TB.f2 + 0.1 + 0.6 * l.resto, TB.f2 + 0.7 + 0.6 * l.resto, t)) : F > 0 ? sm(l.th - 0.05, l.th + 0.27, F) : 0, e = 1; if (l.lla) k *= ol;
      if (l.copa !== undefined) { if (t < TB.copa) continue; e = eO(pr(t, TB.copa + l.copa, 0.4)) * (1 + 0.25 * Math.exp(-Math.max(0, t - TB.copa - 0.3) * 2.2)); if (e < 0.03) continue; }
      if (k < 0.02) continue; const h = l.h * lat2(l.p1, l.f1) * e * (0.35 + 0.65 * k) * (1 + 0.12 * sin);
      (lejos(l) ? vi2 : vis).push({ ...l, h, w: l.w * (0.6 + 0.4 * Math.min(1, e)) * (0.6 + 0.4 * k), k: k * cl(e * 1.4), tono: l.tonS ? mx(l.tono, l.tonS, sin) : l.tono, vx: -0.10 * h, vz: h * (0.06 + 0.16 * sin), d: prof(l) });
    }
    vis.sort(orden); vi2.sort(orden); LP.pinta(vis, fr); LP0.pinta(vi2, fr);
    // la copa revienta: dos vistas de la misma bocanada, una detrás de otra
    const b = t - TB.copa; vis.length = 0; if (b > 0 && b < 1.24) for (let j = 1; j >= 0; j--) vis.push({ x: PC.x + (j ? 0.7 : 0), z: PC.z + (j ? 0.2 : 2.7), y: PC.y + PC.h * 0.74 - 0.3 * 10.4 + b * 1.6, w: 13.9 * (j ? 0.92 : 1), h: 17.3 * (j ? 1.05 : 1), vx: -0.6, vz: 0.6, fase: 1 + b * 37, tipo: 0, esp: j ? -1 : 1, rit: 0, sem: 0.3 + 0.4 * j, k: 1 - 0.85 * sm(0.70, 1.24, b), tono: mx(1.0, 0.55, sm(0.12, 0.6, b)), hol: 0.95 * (1 - sm(0.85, 1.24, b)), cla: 0 });
    LB.pinta(vis, 0);
    if (b > 0.05 && b < 2.6) for (let i = 0; i < 170; i++) { const r = j => rnd(i * 5.3 + j * 3.7 + 0.5), tb = 0.05 + 0.5 * r(1) * r(1), a = b - tb, L = mx(0.8, 2.0, r(2)); if (a < 0 || a > L) continue; const an = r(3) * TAU, v = mx(1.5, 7.5, r(4)), g = (1 - Math.exp(-1.6 * a)) / 1.6; chispa(PC.x + Math.cos(an) * (1.6 * r(5) + v * 0.75 * g) - 0.5 * a, PC.y + PC.h * mx(0.55, 0.95, r(6)) + (3 + v) * g * 1.25 - 0.5 * a * a + 0.12 * Math.sin(a * 9 + i), PC.z + 1.5 + Math.sin(an) * (1.4 * r(5) + v * 0.5 * g) + 2.2 * a, mx(0.03, 0.075, r(7) * r(7)), a / L, i + a, (1 - sm(0.65, 1, a / L)) * 0.95); }
    // hilos de humo de los troncos
    vis.length = 0; if (qm > 0.3) for (const l of FH) { const k = sm(0.35 + 0.4 * l.t0, 0.95, qm); if (k < 0.02) continue; vis.push({ ...l, h: l.h * (0.35 + 0.65 * k), vx: -0.22 * l.h, vz: 0.05 * l.h, k: Math.min(1, k * l.fz * 0.75), tono: 0.86, d: prof(l) }); } vis.sort(orden); LH.pinta(vis, fr);
    // el matorral
    const d2 = t - TB.f2, nace = tp => eO(pr(t, tp, 0.38)) * (1 + 0.38 * Math.exp(-Math.max(0, t - tp - 0.2) * 3)), cre = 1 + 0.16 * sm(0.9, 1.8, d2) * (1 - 0.8 * sm(2.0, 3.2, d2)), i = 0.55 * cl(-cf.y * 1.5); vis.length = 0;
    for (const c of F2C) { if (d2 <= 0) { c.m.visible = false; continue; } c.u.uIn.value = i; c.u.uVu.value.set(-0.13, 0, 0.03); c.set(fr, j => { const q = c.col[j], e = nace(q.tp) * q.bo; return [Math.max(0.01, q.h * e * cre * lat2(q.p, 0.7)), cl(e * 1.3), 1.20]; }); }
    if (d2 > 0) for (const l of FM) { let e = nace(l.tp); if (l.bro) e *= 1 - sm(0.75, 1.5, d2); if (e < 0.03) continue; const h = l.h * lat2(l.p1, l.f1) * e * cre; vis.push({ ...l, h, w: l.w * (0.6 + 0.4 * Math.min(1, e)), e: V(cu.x * i * h, h * (1 - 0.3 * i) + cu.y * i * h, cu.z * i * h), k: cl(e * 1.3), vx: -0.13 * h, vz: 0.03 * h, d: prof(l) }); }
    vis.sort(orden); LM.pinta(vis, fr);
    vis.length = 0; if (d2 > 0) for (const l of FHM) { const k = sm(0.15, 1.3, t - l.tp); if (k > 0.02) vis.push({ ...l, h: l.h * (0.5 + 0.5 * k), vx: -2.2, vz: 2.6, k: k * 0.42 * l.fz, tono: 1.0, d: prof(l) }); } vis.sort(orden); LMH.pinta(vis, fr);
    if (d2 > 0) GL.set(tau, x => 0.34 * cl(nace(tpx(x))) * sm(FUEGO2.x0 - 2, FUEGO2.x0 + 1, x) * (1 - sm(FUEGO2.x1 - 1, FUEGO2.x1 + 3, x))); else GL.set(tau, () => 0);
    if (d2 > 0) for (let i = 0; i < 90; i++) { const L = mx(0.9, 1.9, rnd(i * 2.7)), tt = tau + rnd(i * 4.9) * 9, c = Math.floor(tt / L), a = tt - c * L, r = j => rnd(i * 3.1 + c * 7.7 + j * 1.9), x = mx(-16, 13, r(1)), z = mx(31.2, 35, r(2)); if (t - a < tpx(x)) continue; chispa(x - 0.7 * a + 0.2 * Math.sin(a * 6 + i), hT(x, z) + mx(0.6, 2.2, r(3)) + mx(1.4, 3.6, r(4)) * a - 0.3 * a * a, z + 0.2 * a, mx(0.012, 0.03, r(5)), a / L, 0.25 + 0.05 * Math.sin(i + a * 5), sm(0, 0.1, a) * (1 - sm(0.6, 1, a / L)) * 0.9, 1.7); }
  }

  // ---------------------------------------------------------------- la columna de humo
  const uH = { tR: { value: tR }, uInv: { value: new THREE.Matrix4() }, uCam: { value: cw }, uSol: { value: dirS }, uSolC: { value: solC }, uCieC: { value: V(0.55, 0.62, 0.72) }, uT: { value: 0 }, uDen: { value: 1 }, uBase: { value: 7 }, uAle: { value: 0 }, uCla: { value: 0 }, uGlo: { value: 0.5 }, uRom: { value: 0 } };
  const esH = new THREE.Scene(), caH = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1); esH.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: uH, vertexShader: HV, fragmentShader: HF, depthTest: false, depthWrite: false, blending: THREE.NoBlending }))); esH.children[0].frustumCulled = false;
  const uC = { tH: { value: null }, uRes: { value: new THREE.Vector2(1, 1) } }, comp = new THREE.Mesh(new THREE.PlaneGeometry(260, 120).translate(0, 50, 0), new THREE.ShaderMaterial({ uniforms: uC, vertexShader: CV, fragmentShader: CF, ...PREM, toneMapped: true })); comp.position.z = -36; comp.frustumCulled = false; comp.renderOrder = 10; G.add(comp);
  let rt = null;
  function humo(t, tau, cam) {
    const q = S.quemado(t), f = S.fuego1(t), r = Math.max(0, t - T.es), dn = 1.15 * mx(1, 0.16, sm(0.1, 2.4, r)) * (1 - sm(8, 14, r)); comp.visible = dn > 0.02; if (!comp.visible) return;
    const H = Math.round(cl(_s.y * 0.42, 400, 820)), W = Math.round(H * _s.x / _s.y);
    if (!rt) rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); else if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
    uH.uInv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); uH.uT.value = tau; uH.uDen.value = dn; uH.uCla.value = 0.75 * q; uH.uRom.value = sm(0.3, 3.2, r); uH.uAle.value = 14 * sm(0, 6, r); uH.uBase.value = 3.5 + (3.5 + 1.4 * r) * sm(0, 2, r); uH.uGlo.value = 0.20 * f * (1 + 0.12 * Math.sin(tau * 9.1) + 0.1 * Math.sin(tau * 5.3 + 1));
    const p = renderer.getRenderTarget(), ac = renderer.autoClear, xr = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.render(esH, caH); renderer.setRenderTarget(p); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = xr;
    uC.tH.value = rt.texture; uC.uRes.value.copy(_s);
  }

  // ---------------------------------------------------------------- pavesas del pinar (y la oleada de «protegerte»)
  const uP = { uT: { value: 0 }, uTr: { value: 0 }, uAg0: { value: TB.reb0 + 0.12 }, uAg1: { value: TB.abre + 0.12 }, uFu: { value: 1 }, uOla: { value: T.protegerte - 0.2 }, uAlto: { value: 1920 }, uK: { value: 1 }, uCola: { value: new THREE.Vector2(COLA.r, COLA.h) }, uMu: { value: 0 } };
  { const N = 950, NO = 240, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), s = new Float32Array((N + NO) * 4); g.index = p.index; g.setAttribute('position', p.getAttribute('position'));
    for (let i = 0; i < N + NO; i++) s.set([rnd(i * 1.3 + 0.1), rnd(i * 2.1 + 0.7), rnd(i * 3.7 + 0.3), i < N ? 0 : 1], i * 4); g.setAttribute('iS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N + NO;
    for (const [mu, orden] of [[0, 18], [1, 31]]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...uP, uMu: { value: mu } }, vertexShader: PV, fragmentShader: PF, ...PREM })); m.frustumCulled = false; m.renderOrder = orden; G.add(m); } }

  // ---------------------------------------------------------------- luz: dos focos sin sombra (el pinar y, después, el matorral)
  const L1 = new THREE.PointLight(0xffa85c, 0, 60, 1.8), L2 = new THREE.PointLight(0xffa85c, 0, 60, 1.8); G.add(L1, L2);
  function luces(t, tau) {
    const f = S.fuego1(t) * (1 + 0.7 * oleada(t)), m = S.fuego2(t), p = (a, b) => 1 + 0.10 * Math.sin(TAU * 1.9 * tau + a) + 0.08 * Math.sin(TAU * 4.3 * tau + b) + 0.05 * Math.sin(TAU * 7.7 * tau + a * 2);
    if (t < TB.f2) { L1.position.set(-9, 4.2, -10.5); L2.position.set(10, 4.2, -10.5); L1.intensity = 125 * f * p(0, 1); L2.intensity = 125 * f * p(2, 3); } else { L1.position.set(-7, 2.4, 31.6); L2.position.set(4.5, 2.4, 31.6); L1.intensity = 95 * m * p(0, 1); L2.intensity = 95 * m * p(2, 3); }
  }

  function set(t, cam) {
    const tau = S.reloj(t); cw.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(cf); cu.setFromMatrixColumn(cam.matrixWorld, 1); cr.setFromMatrixColumn(cam.matrixWorld, 0); renderer.getDrawingBufferSize(_s); kn = 0;
    llamas(t, tau); pavesa(t, tau); humo(t, tau, cam); luces(t, tau);
    kg.instanceCount = kn; KM.visible = kn > 0; kg.attributes.iP.needsUpdate = kg.attributes.iQ.needsUpdate = true; uK.uAlto.value = uP.uAlto.value = _s.y;
    uP.uT.value = tau; uP.uTr.value = t; uP.uFu.value = S.fuego1(t); uP.uK.value = _s.y / 1920;
  }
  return { G, set };
}
