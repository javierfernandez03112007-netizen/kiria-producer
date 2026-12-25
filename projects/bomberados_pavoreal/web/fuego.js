// FUEGO.JS — los dos fuegos de «¿Un pavo real?», su humo y sus pavesas (r170, de día, sin postproceso).
//   const F = await makeFuegos(THREE, R, { scene, E, renderer, S, T, cam, M });   F.set(t, cam);   // F.G ya va en scene
// · LLAMAS: tarjetas verticales que miran a la cámara y leen un LIBRO DE FOTOGRAMAS de una simulación de fluidos (fuego_llamas*, fuego_bola*: los
//   hornea fuego_hornear.py). Entre cuadro y cuadro se sigue la velocidad del gas, así que se mueven sin fantasmas a cualquier ritmo, también hacia atrás.
// · HUMO: la columna es un volumen recorrido con rayos (coliflor, sol y resplandor), en un pase aparte de resolución fija que se compone en z = −36.
// · PAVESAS: trayectorias cerradas calculadas en la tarjeta; las que llegan a z = 0 mueren en la cola de agua (o pasan, entre TB.reb1 y TB.abre).
// Lo que se mueve solo va con S.reloj(t); los sucesos, con S.*(t) y S.TB. Función pura de t. Pintado: humo 10, hilos 12, llamas 14–15, pavesas 18,
// y 31 (delante del agua) las de la oleada y las que mueren; matorral y la rama encendida, 40–46. Usa LUZ: dos focos sin sombra que tiñen el suelo y a la gente.
import { cl, mx, sm, pr, e3, eO } from './estado.js';
import * as SIT from './sitios.js';

const AQUI = new URL('.', import.meta.url).href, TAU = Math.PI * 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ texturas: libros de fotogramas y ruidos 3D que se repiten
// cada imagen lleva dos mitades en gris (calor | hollín, o velocidad x | y); la fila 0 de cada cuadro es el suelo
async function libro(THREE, url, w, h, n, cols, canales = 2) {
  const im = new Image(); im.src = AQUI + url; await im.decode();
  const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const c = k.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0);
  const o = new Uint8Array(w * h * n * canales);
  for (let q = 0; q < canales; q++) for (let i = 0; i < n; i++) { const d = c.getImageData((i % cols + q * cols) * w, Math.floor(i / cols) * h, w, h).data, b = i * w * h * canales + q; for (let j = 0; j < w * h; j++) o[b + j * canales] = d[j * 4 + 1]; }
  return tex3(THREE, o, w, h, n, canales === 2 ? THREE.RGFormat : THREE.RedFormat, false);
}
function tex3(THREE, o, w, h, n, fmt, rep) {
  const t = new THREE.Data3DTexture(o, w, h, n); t.format = fmt; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapR = THREE.RepeatWrapping;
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
const LV = /* glsl */`
attribute vec4 iB, iE, iV, iT, iC;   // base y fase (cuadros) · eje (m) y ancho · vuelo de la punta (m) y altura útil · tipo, espejo, ritmo, semilla · fuerza, tono, hollín, claridad del hollín
uniform vec3 uCam; varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
void main() {
  float x = position.x, y = position.y + 0.5, h = length(iE.xyz); vec3 r = normalize(cross(iE.xyz, uCam - iB.xyz - iE.xyz * 0.4));
  vec3 p = iB.xyz + r * x * iE.w + iE.xyz * y + iV.xyz * y * y;
  vP = vec2(x * iT.y, y); vT = vec4(iT.x, iB.w, iT.z, iT.w); vC = iC; vD = vec3(iE.w, h, iV.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const LF = /* glsl */`
uniform sampler3D tL, tV, tR; uniform float uF, uN, uBola;
varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
void main() {
  float x = vP.x, y = vP.y, tipo = floor(vT.x + 0.5), fr = vT.y + uF * vT.z, tt = uF * vT.z / 24.0, an = uBola < 0.5 && tipo < 1.5 ? 1.0 : 0.0;
  vec4 cj = uBola > 0.5 ? vec4(0.0, 0.0, 1.0, 1.0) : tipo < 1.5 ? vec4(0.0, tipo / 6.0, 1.0, 1.0 / 6.0) : vec4(mod(tipo, 2.0) * 0.5, floor(tipo * 0.5 + 0.01) / 3.0, 0.5, 1.0 / 3.0);
  // detalle fino: hebras que suben con la llama y deforman la lectura (en la bola, bultos)
  vec2 m = vP * vD.xy; vec3 q = vec3(m.x * 0.42 + vT.w * 7.3, m.y * 0.15 - tt * 0.95, tt * 0.21 + vT.w * 3.1); if (uBola > 0.5) q = vec3(m * 0.17 + vT.w * 5.3, vT.w * 3.1 + vT.y * 0.004);
  vec4 n1 = texture(tR, q) - 0.5;
  vec2 p = vec2(x + 0.5, y) + (n1.rg * 0.075 + n1.ab * 0.022) * (0.25 + y) * vec2(1.0, 0.8);
  vec2 tx = uBola > 0.5 ? vec2(256.0, 320.0) : vec2(256.0, 768.0), uv = cj.xy + clamp(p, vec2(0.0), vec2(1.0)) * cj.zw, lo = cj.xy + 0.75 / tx, hi = cj.xy + cj.zw - 0.75 / tx;
  float f0 = floor(fr), f = fr - f0, z0 = (f0 + 0.5) / uN, z1 = (f0 + 1.5) / uN;
  vec2 v = (texture(tV, vec3(clamp(uv, lo, hi), z0)).rg - 0.502) * 64.0 / tx;
  vec2 h = mix(texture(tL, vec3(clamp(uv - v * f, lo, hi), z0)).rg, texture(tL, vec3(clamp(uv + v * (1.0 - f), lo, hi), z1)).rg, f);
  // las hebras se doblan con el calor: siguen la forma de la llama en vez de bajar rectas
  vec4 n2 = texture(tR, vec3(q.x * 2.1 + h.r * 0.42, q.y * 1.9 + h.r * 0.34, q.z * 1.9 + 0.37)) - 0.5;
  float lad = smoothstep(0.5, mix(0.41, 0.28, an), abs(x) + n1.r * mix(0.07, 0.14, an));
  float Y = h.r * 1.4 - 0.4 - (1.0 - lad) * 1.1 - (1.0 - vC.x) * (0.55 + 1.6 * y) - smoothstep(0.52, 1.0, y + n1.g * 0.2) * 0.75;
  if (tipo > 3.5 && uBola < 0.5) Y -= 0.62 * (1.0 - smoothstep(0.05, 0.36, y + n1.b * 0.22 + n2.g * 0.12));      // copas: por abajo, jirones
  float hb = n1.g * 0.62 + n2.r * 0.85;                      // hebras claras y oscuras a lo largo de la llama
  Y += hb * mix(0.14, 0.30, y);
  float a = smoothstep(-0.05, 0.17, Y) * smoothstep(0.0, 0.07, y + min(0.0, n1.b * 0.16) + min(0.0, n1.r * 0.10)) * mix(0.66, 1.0, smoothstep(0.06, 0.42, Y));
  float c = clamp(0.05 + Y * mix(0.52, 0.80, vC.y) + (hb * 0.50 + n2.g * 0.34) * smoothstep(-0.05, 0.45, Y), 0.0, 1.0);
  vec3 col = mix(vec3(0.78, 0.155, 0.010), vec3(0.97, 0.335, 0.024), smoothstep(0.0, 0.27, c));
  col = mix(col, vec3(1.0, 0.535, 0.075), smoothstep(0.24, 0.52, c)); col = mix(col, vec3(1.0, 0.735, 0.235), smoothstep(0.50, 0.78, c)); col = mix(col, vec3(1.0, 0.885, 0.50), smoothstep(0.80, 1.0, c));
  col *= mix(0.80, 1.0, smoothstep(0.35, 0.95, vC.y));
  // hollín: borbotones oscuros que salen de las puntas, con la luz del fuego por debajo; se deshacen antes del borde de la tarjeta
  float s = 0.0, luz = 0.5; if (h.g * vC.z * vC.x > 0.01) { vec4 n3 = texture(tR, vec3(m.x * 0.085 + vT.w * 3.7, m.y * 0.085 - tt * 0.26, vT.w * 5.3 + tt * 0.05)) - 0.5; float bo = smoothstep(0.5, 0.10, abs(x) + n3.r * 0.30) * smoothstep(1.0, 0.40, y + n3.g * 0.40) * smoothstep(0.04, 0.35, y); s = smoothstep(0.18, 0.85, h.g * 1.05 * bo + (n3.b * 1.25 + n3.a * 0.45) * bo) * vC.z * vC.x; luz = clamp(0.45 + n3.b * 1.0 + n3.a * 0.7, 0.0, 1.0); }
  vec3 ho = mix(mix(vec3(0.055, 0.044, 0.038), vec3(0.185, 0.155, 0.135), luz), mix(vec3(0.42, 0.41, 0.40), vec3(0.78, 0.77, 0.75), luz), vC.w) + vec3(0.38, 0.105, 0.012) * smoothstep(-0.40, 0.05, Y) * (1.0 - vC.w);
  float al = a + s * (1.0 - a); if (al < 0.008) discard;
  gl_FragColor = vec4(col * a + ho * s * (1.0 - a), al);
}`;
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
  q += (n0.rgr - 0.5) * vec3(0.10, 0.07, 0.10);
  float b = texture(tR, q).b, g = fino > 0.5 ? texture(tR, q * 2.9 + 0.31).b : 0.5;
  float d = e + (b - 0.5) * 0.85 + (n0.b - 0.5) * 0.80 + (n0.g - 0.5) * (0.25 + uRom) + (g - 0.5) * (0.46 + 0.3 * uRom) - uRom * 0.42;
  return clamp(d * 5.5, 0.0, 1.0);
}
void main() {
  vec4 w = uInv * vec4(vN, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam);
  if (rd.z > -0.05) { gl_FragColor = vec4(0.0); return; }
  float ta = (-29.0 - uAle - uCam.z) / rd.z, tb = (-68.0 - uAle - uCam.z) / rd.z;
  if (uCam.y + rd.y * tb < 3.0 && uCam.y + rd.y * ta < 3.0) { gl_FragColor = vec4(0.0); return; }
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
// pavesas: cada una repite su vuelo con otro azar; si al llegar a z = 0 está la cola de agua, se apaga ahí (puntito de vapor)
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
  vec3 p = pos(a, r, k, p0, v0); float ac = v0.z > 0.05 ? -p0.z / v0.z : 99.0, u = a / L; vC = vec4(0.0);
  float al = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.72, 1.0, u)) * ap, vap = 0.0;
  if (a > ac) {                                               // ya ha cruzado z = 0: ¿estaba la cola?
    vec3 pc = pos(ac, r, k, p0, v0); float tc = uTr - (a - ac), libre = step(uAg0, tc) * step(tc, uAg1) * step(uAg0, uTr), dentro = 1.0 - step(1.0, dot(pc.xy / uCola, pc.xy / uCola));
    if (dentro * (1.0 - libre) > 0.5) { float b = (a - ac) / 0.46; p = pc + vec3(0.0, 0.42 * b, 0.12 + 0.25 * b); vap = 1.0; al = b < 1.0 ? ap : 0.0; u = b; }
  }
  if (uMu > 0.5 && vap < 0.5) al *= 0.72 * ola * (1.0 - step(uAg0, uTr) * step(uTr, uAg1)) * step(p.z, 0.05); else if (vap != uMu) al = 0.0;     // la oleada se ve a través del agua
  vec4 mv = viewMatrix * vec4(p, 1.0); float dc = max(0.05, -mv.z), px = projectionMatrix[1][1] / dc * uAlto * 0.5;
  float gr = ola > 0.5 ? 1.0 : 0.0, rad = vap > 0.5 ? mix(0.07, 0.21, sqrt(u)) * mix(0.7, 1.45, k.w) : mix(0.018, 0.050, k.w * k.w) * mix(1.0, 1.35, gr), rp = rad * px, mi = (vap > 0.5 ? 4.0 : mix(1.3, 2.9, k.w * k.w) * mix(1.0, 1.5, gr)) * uK, ma = (vap > 0.5 ? 60.0 : mix(5.0, 10.0, gr)) * uK;
  rad *= clamp(rp, mi, ma) / rp;
  if (al < 0.01 || dc < 1.2) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float g = k.x * 6.283 + a * 5.0; vec2 q = position.xy * 2.0; vQ = q; q *= vec2(1.0, vap > 0.5 ? 1.0 : 0.62); mv.xy += vec2(q.x * cos(g) - q.y * sin(g), q.x * sin(g) + q.y * cos(g)) * rad;
  float par = 0.72 + 0.28 * sin(a * (11.0 + 9.0 * k.z) + k.x * 40.0);
  vec3 c = mix(vec3(1.0, 0.78, 0.36), vec3(0.98, 0.36, 0.05), smoothstep(0.05, 0.75, u)); vC = vap > 0.5 ? vec4(1.0, 0.50, 0.10, al) : vec4(c, al * par); vS = vec3(vap, u, k.x * 7.0); gl_Position = projectionMatrix * mv;
}`;
const PF = /* glsl */`varying vec2 vQ; varying vec4 vC; varying vec3 vS;
void main() {
  if (vS.x > 0.5) {                                           // se apaga en el agua: revienta en chispitas que se quedan negras y suelta un poco de vapor
    float u = vS.y, a = 0.0, w = 0.0; for (int i = 0; i < 5; i++) { float f = float(i); vec2 h = fract(sin(vec2(vS.z * 31.7 + f * 17.3, vS.z * 11.3 + f * 29.1)) * 4375.85); float g = h.x * 6.283; vec2 d = vec2(cos(g), sin(g)) * h.y * 0.85 * sqrt(u) - vec2(0.0, 0.5 * u * u); a = max(a, (1.0 - smoothstep(0.02, 0.10 + 0.10 * fract(h.x * 7.0), length((vQ - d) * vec2(1.0, 0.75)))) * step(f, 3.5)); w += exp(-dot(vQ - d * 0.8, vQ - d * 0.8) * 7.0); }
    a *= 1.0 - smoothstep(0.12, 0.42, u); w = min(1.0, w * 0.30) * 0.70 * smoothstep(0.0, 0.25, u) * (1.0 - u) * (1.0 - smoothstep(0.75, 1.0, length(vQ))); a *= vC.a; w *= vC.a * (1.0 - a); if (a + w < 0.012) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.80, 0.34), vec3(0.96, 0.36, 0.05), smoothstep(0.0, 0.35, u)) * a + vec3(0.80, 0.82, 0.85) * w, a + w); return;
  }
  float a = (1.0 - smoothstep(0.45, 1.0, length(vQ))) * vC.a; if (a < 0.012) discard; gl_FragColor = vec4(vC.rgb * a, a);
}`;

// hilos de humo claro (los troncos ya quemados y el matorral): libro de fotogramas de un hilo que se ondula y se deshace
const WF = /* glsl */`
uniform sampler3D tL, tR; uniform float uF, uN; varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
void main() {
  float x = vP.x, y = vP.y, tt = uF * vT.z / 24.0; vec4 n = texture(tR, vec3(x * 0.5 + vT.w * 7.0, y * 0.9 - tt * 0.14, vT.w * 3.0 + tt * 0.03)) - 0.5;
  vec2 p = vec2(x + 0.5, y) + n.rg * 0.16 * (0.15 + y); float h = texture(tL, vec3(clamp(p, vec2(0.01), vec2(0.99, 0.985)), (vT.y + uF * vT.z + 0.5) / uN)).r;
  float a = smoothstep(0.0, 0.8, h) * (0.75 + n.b * 0.9) * vC.x * smoothstep(0.0, 0.03, y) * smoothstep(1.0, 0.55, y + n.g * 0.4) * smoothstep(0.5, 0.30, abs(x)); if (a < 0.006) discard;
  vec3 c = mix(vec3(0.44, 0.43, 0.42), vec3(0.86, 0.85, 0.83), clamp(0.62 + n.b * 0.9 - x * 0.35, 0.0, 1.0)) * vC.y; gl_FragColor = vec4(c * a, a);
}`;
// chispas calculadas en la CPU (las de la copa, la pavesa y el matorral)
const KV = /* glsl */`attribute vec4 iP, iQ; uniform float uAlto; varying vec2 vQ; varying vec4 vC; varying vec3 vS; void main() { vS = vec3(0.0); vec4 mv = viewMatrix * vec4(iP.xyz, 1.0); float px = projectionMatrix[1][1] / max(0.05, -mv.z) * uAlto * 0.5, k = uAlto / 1920.0, r = clamp(iP.w * px, 0.9 * k, 7.0 * k) / px; vQ = position.xy * 2.0; float g = iQ.y * 6.283; vec2 q = vQ * vec2(1.0, 0.62); mv.xy += vec2(q.x * cos(g) - q.y * sin(g), q.x * sin(g) + q.y * cos(g)) * r; vC = vec4(mix(vec3(1.0, 0.82, 0.42), vec3(0.96, 0.33, 0.04), iQ.x), iQ.z); gl_Position = projectionMatrix * mv; }`;
// la rama encendida: carbón con brasa en las grietas
const RV = /* glsl */`varying vec3 vO, vN2; void main() { vO = position; vN2 = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RF = /* glsl */`uniform sampler3D tR; uniform float uT; uniform vec3 uSol; varying vec3 vO, vN2; void main() { float n = texture(tR, vO * vec3(3.1, 4.6, 4.6)).b, m = texture(tR, vO * 0.8 + vec3(0.0, uT * 0.35, 0.0)).g, b = smoothstep(0.50, 0.24, n) * smoothstep(0.30, 0.62, m); vec3 c = vec3(0.07, 0.05, 0.04) * (0.6 + 1.6 * max(0.0, dot(vN2, uSol))); c = mix(c, mix(vec3(0.86, 0.15, 0.012), vec3(1.0, 0.56, 0.12), smoothstep(0.55, 1.0, b)), b * 0.95); gl_FragColor = vec4(c, 1.0); }`;

export async function makeFuegos(THREE, R, { scene, E, renderer, S, T, cam, M }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), { hT, FUEGO1, FUEGO2, COPA, PAVESA, PINOS, COLA } = SIT, TB = S.TB;
  const G = new THREE.Group(); G.name = 'fuego'; scene.add(G);
  const [tL, tV, tB, tBV, tH] = await Promise.all([libro(THREE, 'fuego_llamas.webp', 256, 768, 96, 12), libro(THREE, 'fuego_llamas_v.webp', 64, 192, 96, 12), libro(THREE, 'fuego_bola.webp', 256, 320, 48, 8), libro(THREE, 'fuego_bola_v.webp', 64, 80, 48, 8), libro(THREE, 'fuego_hilo.webp', 80, 240, 96, 12, 1)]);
  const tR = ruido3(THREE), PREM = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const solC = E.sol.color.clone().multiplyScalar(E.sol.intensity), dirS = E.dir.clone().normalize(), cw = V(0, 0, 0), cf = V(0, 0, -1), cu = V(0, 1, 0), _s = new THREE.Vector2();

  // ---------------------------------------------------------------- tarjetas (una malla por capa): llamas del pinar, bola de la copa, matorral, hilos de humo
  function tarjetas(max, orden, clase) {                     // clase: 'llama', 'bola', 'hilo'
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, 1, 8), A = {}, bola = clase === 'bola', hilo = clase === 'hilo'; g.index = p.index; g.setAttribute('position', p.getAttribute('position'));
    for (const n of ['iB', 'iE', 'iV', 'iT', 'iC']) { A[n] = new Float32Array(max * 4); g.setAttribute(n, new THREE.InstancedBufferAttribute(A[n], 4).setUsage(THREE.DynamicDrawUsage)); } g.instanceCount = 0;
    const u = { tL: { value: hilo ? tH : bola ? tB : tL }, tV: { value: bola ? tBV : tV }, tR: { value: tR }, uF: { value: 0 }, uN: { value: bola ? 48 : 96 }, uBola: { value: bola ? 1 : 0 }, uCam: { value: cw } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: LV, fragmentShader: hilo ? WF : LF, side: THREE.DoubleSide, ...PREM })); m.frustumCulled = false; m.renderOrder = orden; G.add(m);
    // l: { x, y, z, h, w, e (eje, si no es vertical), v (vuelo), fase, tipo, esp, rit, sem, k, tono, hol, cla }
    return { m, u, pinta(L, f) { const n = Math.min(max, L.length); u.uF.value = f;
      for (let i = 0; i < n; i++) { const l = L[i], o = i * 4, e = l.e; A.iB[o] = l.x; A.iB[o + 1] = l.y; A.iB[o + 2] = l.z; A.iB[o + 3] = l.fase; A.iE[o] = e ? e.x : 0; A.iE[o + 1] = e ? e.y : l.h; A.iE[o + 2] = e ? e.z : 0; A.iE[o + 3] = l.w; A.iV[o] = l.vx || 0; A.iV[o + 1] = l.vy || 0; A.iV[o + 2] = l.vz || 0; A.iV[o + 3] = 0;
        A.iT[o] = l.tipo || 0; A.iT[o + 1] = l.esp; A.iT[o + 2] = l.rit; A.iT[o + 3] = l.sem; A.iC[o] = l.k; A.iC[o + 1] = l.tono; A.iC[o + 2] = l.hol || 0; A.iC[o + 3] = l.cla || 0; }
      g.instanceCount = n; m.visible = n > 0; for (const q in A) g.attributes[q].needsUpdate = true; } };
  }
  const LP = tarjetas(300, 14, 'llama'), LB = tarjetas(4, 15, 'bola'), LM = tarjetas(160, 42, 'llama'), LMB = tarjetas(4, 43, 'bola'), LH = tarjetas(40, 12, 'hilo'), LMH = tarjetas(12, 40, 'hilo');

  // reparto del pinar: por filas, en grupos con huecos. th: con qué fuerza del incendio se apaga cada una
  const FP = []; let nn = 0;
  const pon = (o, L = FP) => { const i = nn++, r = j => rnd(i * 7.31 + j * 1.93 + 11.7); L.push({ fase: r(1) * 96, esp: r(2) < 0.5 ? -1 : 1, sem: r(3), f1: mx(0.5, 1.1, r(4)), p1: r(5) * TAU, th: 0.08 + 0.34 * zona(o.x, o.z) + 0.22 * r(6), cla: 0, ...o, rit: 0.80 * Math.sqrt(9 / Math.max(2.2, o.h)) * mx(0.9, 1.1, r(7)) }); };
  const zona = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.33 + z * 0.21 + 2.0), grupo = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.41 + z * 0.9 + 1.3) * Math.sin(x * 0.17 - z * 0.33 + 0.6);
  const tras = (x, z) => 1 - sm(8.5, 13, Math.abs(x - 1.6));                      // lo que queda detrás de la cola de agua: más oscuro y con más huecos
  [[-12.3, 0.85], [-13.7, 1.05], [-16.6, 1.3], [-20.6, 1.5], [-25, 1.7], [-31, 1.9]].forEach(([z, e], f) => {
    for (let x = FUEGO1.x0 - 4; x < FUEGO1.x1 + 6;) { const q = rnd(x * 3.7 + f * 17.1), g = grupo(x, z), w = mx(5.0, 9.0, q) * (0.85 + 0.12 * e), b = tras(x, z);
      if (g > 0.16 + 0.18 * b) { const h = mx(2.4, 4.6, g * 0.7 + 0.3 * rnd(x * 9.1 + f)) * e * (1 - 0.2 * b), zz = z + (rnd(x + f * 3.3) - 0.5) * 1.2; pon({ x, z: zz, y: hT(x, zz) - 0.12, w, h, tipo: rnd(x * 4.7 + f) < 0.5 ? 0 : 1, tono: mx(0.95, 0.45, b) * mx(0.8, 1.1, q) * mx(1, 0.78, f / 5), hol: 0.16 }); }
      x += w * mx(0.40, 0.68, rnd(x * 5.3 + f)); } });
  for (const [z, paso, s] of [[-13.3, 3.1, 1], [-16.9, 2.7, 2], [-20.9, 2.9, 3], [-25.4, 3.4, 4]]) for (let x = -28; x < 29; x += paso) {      // llamas medias, entre los troncos
    const i = x * 5.3 + s * 41.7, xx = x + (rnd(i) - 0.5) * 2.2, zz = z + (rnd(i + 1) - 0.5) * 1.6, b = tras(xx, zz), g = grupo(xx, zz); if (rnd(i + 2) > 0.40 + 0.42 * g - 0.20 * b) continue;
    const h = mx(6.2, 11.5, rnd(i + 3)) * (0.72 + 0.4 * g) * (1 - 0.12 * b); pon({ x: xx, z: zz, y: hT(xx, zz) - 0.15, w: h * mx(0.5, 0.78, rnd(i + 4)), h, tipo: rnd(i + 5) < 0.5 ? 2 : 3, tono: mx(1.0, 0.48, b) * mx(0.85, 1.08, rnd(i + 6)) * mx(1.05, 0.8, s / 4), hol: 0.30 }); }
  // antorchas: copas enteras ardiendo, a la izquierda y a la derecha; detrás de la cola, solo dos y al fondo
  for (const [i, tip] of [[8, 14.5], [10, 16.8], [33, 17], [81, 17], [15, 13.8], [16, 16.2], [17, 14.6], [64, 16.5], [59, 14.4], [84, 16.6]]) { const p = PINOS[i], b = tras(p.x, p.z); for (let j = 0; j < 3; j++) { const y = p.y + p.h * [0.30, 0.44, 0.36][j], h = (tip * [0.93, 1, 0.86][j] - y) / 0.78;
    pon({ x: p.x + [0, 1.3, -1.3][j] * p.r * 0.6, z: p.z + [1.0, -0.4, 0.55][j] * p.r, y, w: Math.max(h * 0.60, p.r * 2.7) * [1, 0.85, 0.8][j], h, tipo: 4 + ((i + j) % 2), tono: mx(1.02, 0.62, b), hol: p.x > 5 ? 0.18 : 0.55, th: 0.34 + 0.05 * j + 0.2 * rnd(i) }); } }
  // el pino de COPA: antorcha que nace en «fuego»
  const PC = PINOS[0]; for (let j = 0; j < 5; j++) pon({ x: PC.x + [0.2, -1.4, 1.5, 0.3, -0.4][j], z: PC.z + [2.4, 1.6, 1.3, -0.6, 0.6][j], y: PC.y + PC.h * [0.28, 0.36, 0.33, 0.50, 0.42][j], w: [9.2, 7.2, 7.4, 8.0, 8.4][j], h: [14.2, 11.6, 10.8, 13.0, 14.6][j], tipo: 4 + (j % 2), tono: 1.05, hol: 0.75, copa: 0.10 + 0.05 * j, th: 0.35 + 0.04 * j });
  // restos: llamitas que quedan al pie de los troncos y en el suelo cuando ya se ha consumido
  for (let j = 0; j < 34; j++) { const p = PINOS[j < 22 ? [0, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 33, 34, 35, 36, 38, 39, 58, 60, 62, 64, 81][j] : 8 + j], r = q => rnd(j * 4.3 + q * 2.9 + 60), x = p.x + (r(1) - 0.5) * (j < 22 ? 0.9 : 5), z = p.z + (j < 22 ? 0.45 : 2 * r(2)); pon({ x, z, y: hT(x, z) - 0.06, h: mx(1.0, 2.7, r(3) * r(3)), w: mx(1.1, 2.3, r(4)), tipo: 2 + (j % 2), tono: 0.86, hol: 0, resto: r(5) }); }
  // el matorral de detrás: prende en (−3,2; 32,2) y corre a los lados
  const FM = [], F0 = PAVESA[3];
  [[31.6, 1.25, 1], [32.5, 1.4, 1], [33.6, 1.4, 1], [34.9, 1.4, 0.9], [36.3, 1.4, 0.8], [37.8, 1.4, 0.6]].forEach(([z, e, dn], f) => { for (let x = FUEGO2.x0 - 1; x < FUEGO2.x1 + 2;) { const q = rnd(x * 2.9 + f * 23.1), w = mx(3.8, 6.4, q);
    if (rnd(x * 7.7 + f * 1.7) < dn) { const zz = z + (rnd(x * 1.7 + f) - 0.5) * 0.9; pon({ x, z: zz, y: hT(x, zz) - 0.1, w, h: mx(1.9, 3.1, rnd(x * 4.1 + f)) * e, tipo: f % 2, tono: mx(1.0, 1.2, q), hol: 0.10, cla: 0.8 }, FM); }
    if (rnd(x * 6.1 + f * 2.3) < 0.85 * dn) { const zz = z + (rnd(x * 3.7 + f) - 0.5) * 1.1, h = mx(3.7, 5.4, rnd(x * 8.3 + f)); pon({ x: x + 1.3, z: zz, y: hT(x + 1.3, zz) - 0.1, w: h * mx(0.6, 0.9, q), h, tipo: 2 + (f % 2), tono: 1.16, hol: 0.12, cla: 0.8 }, FM); }
    x += w * mx(0.42, 0.66, rnd(x * 5.9 + f)); } });
  for (const l of FM) l.dd = Math.hypot(l.x - F0[0], (l.z - F0[2]) * 1.6);
  // hilos de humo blanco: salen de los troncos cuando el pinar ya se ha consumido
  const FH = []; [10, 11, 0, 12, 13, 14, 15, 16, 17, 33, 34, 35, 36, 38, 39, 9, 58, 60, 62, 64].forEach((i, j) => { const p = PINOS[i], r = q => rnd(j * 5.7 + q * 2.3 + 3); FH.push({ x: p.x + (r(1) - 0.5) * 0.6, z: p.z + 0.35, y: p.y + p.h * mx(0.02, 0.42, r(2) * r(2)), h: mx(9, 15, r(3)), w: mx(3.0, 5.2, r(4)), fase: r(5) * 96, esp: r(6) < 0.5 ? -1 : 1, rit: mx(0.45, 0.65, r(7)), sem: r(8), t0: r(9), fz: mx(0.35, 0.75, r(10)) }); });
  const FHM = []; for (let j = 0; j < 7; j++) { const r = q => rnd(j * 9.1 + q * 1.7 + 40), x = mx(-15, 10, (j + r(1) * 0.7) / 7), z = mx(32.5, 36, r(2)); FHM.push({ x, z, y: hT(x, z) + 1.2, h: mx(3.6, 5.2, r(3)), w: mx(2.6, 3.8, r(4)), fase: r(5) * 96, esp: 1, rit: 0.9, sem: r(8), dd: Math.hypot(x - F0[0], z - F0[2]) }); }

  // ---------------------------------------------------------------- chispas sueltas (CPU)
  const KN = 420, kg = new THREE.InstancedBufferGeometry(), kP = new Float32Array(KN * 4), kQ = new Float32Array(KN * 4), uK = { uAlto: { value: 1920 } }; { const p = new THREE.PlaneGeometry(1, 1); kg.index = p.index; kg.setAttribute('position', p.getAttribute('position')); kg.setAttribute('iP', new THREE.InstancedBufferAttribute(kP, 4).setUsage(THREE.DynamicDrawUsage)); kg.setAttribute('iQ', new THREE.InstancedBufferAttribute(kQ, 4).setUsage(THREE.DynamicDrawUsage)); }
  const KM = new THREE.Mesh(kg, new THREE.ShaderMaterial({ uniforms: uK, vertexShader: KV, fragmentShader: PF, ...PREM })); KM.frustumCulled = false; KM.renderOrder = 46; G.add(KM); let kn = 0;
  const chispa = (x, y, z, r, edad, giro, al) => { if (kn >= KN || al < 0.02) return; const o = kn++ * 4; kP[o] = x; kP[o + 1] = y; kP[o + 2] = z; kP[o + 3] = r; kQ[o] = edad; kQ[o + 1] = giro; kQ[o + 2] = al; };

  // ---------------------------------------------------------------- LA PAVESA: rama encendida, su llama, su estela de chispas y su hilo de humo
  const CP = new THREE.CatmullRomCurve3(PAVESA.map(p => V(...p)), false, 'centripetal'); CP.arcLengthDivisions = 400;
  const donde = u => { const p = CP.getPointAt(cl(u)); p.x += 0.35 * Math.sin(u * 9.0) * Math.sin(u * Math.PI); return p; };
  const RA = new THREE.Group(); { const m = new THREE.ShaderMaterial({ uniforms: { tR: { value: tR }, uT: { value: 0 }, uSol: { value: dirS } }, vertexShader: RV, fragmentShader: RF }), palo = (P, r) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), 14, r, 7), q = g.attributes.position, n = 8; for (let i = 0; i <= 14; i++) { const k = mx(1.0, 0.45, i / 14); const c = new THREE.CatmullRomCurve3(P.map(p => V(...p))).getPointAt(i / 14); for (let j = 0; j < n; j++) { const o = i * n + j; q.setXYZ(o, c.x + (q.getX(o) - c.x) * k, c.y + (q.getY(o) - c.y) * k, c.z + (q.getZ(o) - c.z) * k); } } g.computeVertexNormals(); RA.add(new THREE.Mesh(g, m)); };
    palo([[-0.62, 0, 0], [-0.25, 0.07, 0.03], [0.1, -0.02, -0.03], [0.62, 0.09, 0.02]], 0.052); palo([[-0.1, 0.03, 0], [0.12, 0.22, 0.1], [0.3, 0.42, 0.14]], 0.03); palo([[0.2, 0.0, 0], [0.38, -0.16, -0.1], [0.46, -0.34, -0.2]], 0.026); palo([[-0.35, 0.05, 0], [-0.45, 0.2, -0.12], [-0.62, 0.3, -0.16]], 0.024); RA.userData.m = m; RA.traverse(o => { o.renderOrder = 41; }); } G.add(RA);
  const LR = tarjetas(4, 44, 'llama'), LN = tarjetas(2, 40, 'hilo'), paso = t => { const x = S.pavesa(t); return 0.72 * x + 0.28 * x * x * x; };
  function pavesa(t, tau) {
    const u = paso(t), viva = u > 0 && u < 1; RA.visible = viva; vis.length = 0;
    if (viva) {
      const p = donde(u), v = donde(Math.min(1, u + 0.01)).sub(donde(Math.max(0, u - 0.01))).normalize(); RA.position.copy(p); RA.rotation.set(tau * 5.1, tau * 3.7 + 1, tau * 4.3); RA.userData.m.uniforms.uT.value = tau; RA.scale.setScalar(1.35 * sm(0, 0.02, u));
      for (let j = 0; j < 3; j++) { const e = v.clone().multiplyScalar(-[0.9, 0.7, 1.1][j]).add(V([-0.25, 0.2, -0.7][j], [3.1, 2.3, 1.9][j], 0)); vis.push({ x: p.x + [0, 0.42, -0.42][j] - e.x * 0.12, y: p.y - 0.20 - e.y * 0.12, z: p.z + 0.1 * j - e.z * 0.12, e, h: 2, w: [1.9, 1.35, 1.4][j], vx: -0.35, vy: 0, vz: -0.3, fase: j * 31, tipo: 2 + (j % 2), esp: j % 2 ? 1 : -1, rit: 2.0, sem: 0.2 + 0.3 * j, k: sm(0, 0.05, u), tono: 1.12, hol: 0.0 }); }
    }
    LR.pinta(vis, tau * 24);
    vis.length = 0; if (viva) for (let j = 0; j < 2; j++) { const d = [0.55, 0.95][j], q = n => donde(paso(t - n)).add(V(SIT.VIENTO[0] * n * 1.5 - 1.5 * n, 2.0 * n, 0)), p0 = q(0), p1 = q(d / 2), p2 = q(d), v = p0.clone().add(p2).addScaledVector(p1, -2).multiplyScalar(2), e = p2.clone().sub(p0).sub(v), L = p2.distanceTo(p0); if (L < 0.4) continue;
      vis.push({ x: p0.x, y: p0.y, z: p0.z, e, h: L, w: [2.3, 3.8][j], vx: v.x, vy: v.y, vz: v.z, fase: 13 + j * 40, esp: j ? -1 : 1, rit: 1.2, sem: 0.4 + j * 0.3, k: [0.75, 0.5][j] * sm(0.4, 2.0, L), tono: [0.55, 0.68][j] }); }
    LN.pinta(vis, tau * 24);
    // estela corta de chispas
    const t1 = TB.f2, t0 = t1 - 1.8; if (t > t0 && t < t1 + 1.0) for (let i = 0; i < 150; i++) { const tb = t0 + (i + rnd(i * 3.1)) / 150 * (t1 - t0), a = t - tb, L = mx(0.35, 1.0, rnd(i * 1.9 + 4)), ub = paso(tb); if (a < 0 || a > L || ub <= 0) continue; const q = donde(ub), s = (j) => rnd(i * 7.7 + j * 2.9) - 0.5; chispa(q.x + s(1) * 2.4 * a + s(2) * 0.4, q.y + s(3) * 1.8 * a + 0.3 * a - 1.8 * a * a, q.z + 1.6 * a + s(4) * 2.4 * a, mx(0.016, 0.048, rnd(i * 2.3) ** 2), 0.25 + 0.75 * a / L, i * 0.37 + a, (1 - sm(0.6, 1, a / L)) * 0.95); }
  }

  const vis = [];
  function llamas(t, tau) {
    const F = S.fuego1(t), qm = S.quemado(t), sin = sm(TB.reb0 + 0.1, TB.reb0 + 0.7, t) * (1 - sm(TB.abre + 0.1, TB.abre + 0.8, t)), fr = tau * 24; vis.length = 0;
    const prof = l => (l.x - cw.x) * cf.x + (l.y + l.h * 0.3 - cw.y) * cf.y + (l.z - cw.z) * cf.z, orden = (a, b) => b.d - a.d;
    for (const l of FP) {
      const k = l.resto !== undefined ? sm(0.45, 0.95, qm) * (1 - 0.8 * sm(3 + 6 * l.resto, 9 + 6 * l.resto, t - TB.f2)) : sm(l.th - 0.16, l.th + 0.24, F); let e = 1; if (l.copa !== undefined) { if (t < TB.copa) continue; e = eO(pr(t, TB.copa + l.copa, 0.4)) * (1 + 0.3 * Math.exp(-Math.max(0, t - TB.copa - 0.3) * 2.2)); if (e < 0.03) continue; }
      if (k < 0.02) continue; const lat = 1 + 0.13 * Math.sin(tau * l.f1 * TAU + l.p1) + 0.07 * Math.sin(tau * l.f1 * 2.7 * TAU + l.p1 * 2), h = l.h * lat * e * (0.35 + 0.65 * k) * (1 + 0.16 * sin);
      vis.push({ ...l, h, w: l.w * (0.6 + 0.4 * Math.min(1, e)) * (0.6 + 0.4 * k), k: k * cl(e * 1.4), vx: -0.10 * h, vz: h * (0.07 + 0.20 * sin), d: prof(l) });
    }
    vis.sort(orden); LP.pinta(vis, fr);
    // la copa revienta: dos vistas de la misma bocanada, una detrás de otra
    const b = t - TB.copa; vis.length = 0; if (b > 0 && b < 1.24) for (let j = 1; j >= 0; j--) vis.push({ x: PC.x + (j ? 0.7 : 0), z: PC.z + (j ? 0.2 : 2.7), y: PC.y + PC.h * 0.74 - 0.3 * 10.4 + b * 1.6, w: 13.9 * (j ? 0.92 : 1), h: 17.3 * (j ? 1.05 : 1), vx: -0.6, vz: 0.6, fase: 1 + b * 37, tipo: 0, esp: j ? -1 : 1, rit: 0, sem: 0.3 + 0.4 * j, k: 1 - 0.85 * sm(0.75, 1.24, b), tono: mx(1.0, 0.40, sm(0.12, 0.6, b)), hol: 0.95 * (1 - sm(0.85, 1.24, b)), cla: 0 });
    LB.pinta(vis, 0);
    if (b > 0.05 && b < 2.6) for (let i = 0; i < 170; i++) { const r = j => rnd(i * 5.3 + j * 3.7 + 0.5), tb = 0.05 + 0.5 * r(1) * r(1), a = b - tb, L = mx(0.8, 2.0, r(2)); if (a < 0 || a > L) continue; const an = r(3) * TAU, v = mx(1.5, 7.5, r(4)), g = (1 - Math.exp(-1.6 * a)) / 1.6; chispa(PC.x + Math.cos(an) * (1.6 * r(5) + v * 0.75 * g) - 0.5 * a, PC.y + PC.h * mx(0.55, 0.95, r(6)) + (3 + v) * g * 1.25 - 0.5 * a * a + 0.12 * Math.sin(a * 9 + i), PC.z + 1.5 + Math.sin(an) * (1.4 * r(5) + v * 0.5 * g) + 2.2 * a, mx(0.03, 0.075, r(7) * r(7)), a / L, i + a, (1 - sm(0.65, 1, a / L)) * 0.95); }
    // hilos de humo de los troncos
    vis.length = 0; if (qm > 0.3) for (const l of FH) { const k = sm(0.35 + 0.4 * l.t0, 0.95, qm); if (k < 0.02) continue; vis.push({ ...l, h: l.h * (0.35 + 0.65 * k), vx: -0.22 * l.h, vz: 0.05 * l.h, k: Math.min(1, k * l.fz * 1.5), tono: 1.1, d: prof(l) }); } vis.sort(orden); LH.pinta(vis, fr);
    // el matorral
    const F2 = S.fuego2(t), tp = l => TB.f2 + 0.04 + 0.85 * l.dd / 17, cre = 1 + 0.30 * sm(1.0, 1.9, t - TB.f2) * (1 - 0.9 * sm(1.9, 2.9, t - TB.f2)); vis.length = 0;
    if (F2 > 0) for (const l of FM) { const e = eO(pr(t, tp(l), 0.38)) * (1 + 0.42 * Math.exp(-Math.max(0, t - tp(l) - 0.2) * 3)); if (e < 0.03) continue; const h = l.h * (1 + 0.12 * Math.sin(tau * l.f1 * TAU + l.p1)) * e * cre * mx(1, 0.62, sm(-3, 4, l.x)), i = 0.30 * cl(-cf.y * 1.4); vis.push({ ...l, h, e: V(cu.x * i * h, h * (1 - 0.3 * i), cu.z * i * h), k: cl(e * 1.3), vx: -0.16 * h, vz: 0.05 * h, d: prof(l) }); }
    vis.sort(orden); LM.pinta(vis, fr);
    const b2 = t - TB.f2; vis.length = 0; if (b2 > 0 && b2 < 1.55) vis.push({ x: F0[0], z: F0[2] + 0.5, y: hT(F0[0], F0[2]) - 0.95, w: 7.0, h: 7.6, vx: -0.4, vz: 0.2, fase: b2 * 30, tipo: 0, esp: 1, rit: 0, sem: 0.7, k: 1 - 0.8 * sm(0.8, 1.5, b2), tono: 1.08, hol: 0.25 * (1 - sm(0.8, 1.45, b2)), cla: 0.5 }); LMB.pinta(vis, 0);
    vis.length = 0; if (F2 > 0) for (const l of FHM) { const k = sm(0.1, 0.9, t - tp(l)); if (k > 0.02) vis.push({ ...l, h: l.h * (0.5 + 0.5 * k), vx: -2.4, vz: 0, k: k * 0.34, tono: 0.98, d: prof(l) }); } vis.sort(orden); LMH.pinta(vis, fr);
    if (F2 > 0) for (let i = 0; i < 90; i++) { const L = mx(0.9, 1.9, rnd(i * 2.7)), tt = tau + rnd(i * 4.9) * 9, c = Math.floor(tt / L), a = tt - c * L, r = j => rnd(i * 3.1 + c * 7.7 + j * 1.9), x = mx(-15, 12, r(1)), z = mx(31.5, 37, r(2)); if (t - a < TB.f2 + 0.05 + 0.85 * Math.abs(x - F0[0]) / 17) continue; chispa(x - 0.7 * a + 0.2 * Math.sin(a * 6 + i), hT(x, z) + mx(0.6, 2.2, r(3)) + mx(1.4, 3.6, r(4)) * a - 0.3 * a * a, z + 0.2 * a, mx(0.012, 0.03, r(5)), a / L, i + a, sm(0, 0.1, a) * (1 - sm(0.6, 1, a / L)) * 0.9); }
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
    uH.uInv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); uH.uT.value = tau; uH.uDen.value = dn; uH.uCla.value = 0.75 * q; uH.uRom.value = sm(0.3, 3.2, r); uH.uAle.value = 14 * sm(0, 6, r); uH.uBase.value = 7 + 1.4 * r * sm(0, 2, r); uH.uGlo.value = 0.20 * f * (1 + 0.12 * Math.sin(tau * 9.1) + 0.1 * Math.sin(tau * 5.3 + 1));
    const p = renderer.getRenderTarget(), ac = renderer.autoClear, xr = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.render(esH, caH); renderer.setRenderTarget(p); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = xr;
    uC.tH.value = rt.texture; uC.uRes.value.copy(_s);
  }

  // ---------------------------------------------------------------- pavesas del pinar (y la oleada de «protegerte»)
  const uP = { uT: { value: 0 }, uTr: { value: 0 }, uAg0: { value: TB.reb1 }, uAg1: { value: TB.abre + 0.12 }, uFu: { value: 1 }, uOla: { value: T.protegerte }, uAlto: { value: 1920 }, uK: { value: 1 }, uCola: { value: new THREE.Vector2(COLA.r, COLA.h) }, uMu: { value: 0 } };
  { const N = 950, NO = 240, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), s = new Float32Array((N + NO) * 4); g.index = p.index; g.setAttribute('position', p.getAttribute('position'));
    for (let i = 0; i < N + NO; i++) s.set([rnd(i * 1.3 + 0.1), rnd(i * 2.1 + 0.7), rnd(i * 3.7 + 0.3), i < N ? 0 : 1], i * 4); g.setAttribute('iS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N + NO;
    for (const [mu, orden] of [[0, 18], [1, 31]]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...uP, uMu: { value: mu } }, vertexShader: PV, fragmentShader: PF, ...PREM })); m.frustumCulled = false; m.renderOrder = orden; G.add(m); } }

  // ---------------------------------------------------------------- luz: dos focos sin sombra (el pinar y, después, el matorral)
  const L1 = new THREE.PointLight(0xffa85c, 0, 60, 1.8), L2 = new THREE.PointLight(0xffa85c, 0, 60, 1.8); G.add(L1, L2);
  function luces(t, tau) {
    const f = S.fuego1(t), m = S.fuego2(t), p = (a, b) => 1 + 0.10 * Math.sin(TAU * 1.9 * tau + a) + 0.08 * Math.sin(TAU * 4.3 * tau + b) + 0.05 * Math.sin(TAU * 7.7 * tau + a * 2);
    if (t < TB.f2) { L1.position.set(-9, 4.2, -10.5); L2.position.set(10, 4.2, -10.5); L1.intensity = 125 * f * p(0, 1); L2.intensity = 125 * f * p(2, 3); } else { L1.position.set(-7, 2.6, 33.4); L2.position.set(4.5, 2.6, 33.6); L1.intensity = 85 * m * p(0, 1); L2.intensity = 85 * m * p(2, 3); }
  }

  function set(t, cam) {
    const tau = S.reloj(t); cw.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(cf); cu.setFromMatrixColumn(cam.matrixWorld, 1); renderer.getDrawingBufferSize(_s); kn = 0;
    llamas(t, tau); pavesa(t, tau); humo(t, tau, cam); luces(t, tau);
    kg.instanceCount = kn; KM.visible = kn > 0; kg.attributes.iP.needsUpdate = kg.attributes.iQ.needsUpdate = true; uK.uAlto.value = uP.uAlto.value = _s.y;
    uP.uT.value = tau; uP.uTr.value = t; uP.uFu.value = S.fuego1(t); uP.uK.value = _s.y / 1920;
  }
  return { G, set };
}
