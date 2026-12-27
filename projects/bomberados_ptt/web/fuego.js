// FUEGO.JS — el fuego de la planta 5 de «Le cortan el agua»: llamas que salen por las tres roturas y trepan por la fachada, su humo, sus pavesas y su luz (de día, sin postproceso).
//   const F = await makeFuego(THREE, R, { scene, E, renderer, S, T, cam, SIT });   F.set(t, cam) ANTES de renderer.render, con cam.updateMatrixWorld() hecho.   F = { G, set, luces }
// · LLAMAS: cada lengua es una CINTA que sigue una curva de Bézier (nace dentro de la planta, sale en horizontal por la rotura y se dobla hacia arriba) y que se gira hacia la cámara en cada
//   punto: no hay perfil. Lee un libro de fotogramas de una simulación de fluidos (fuego/libro_*, el de «Código ICAO»); entre cuadro y cuadro sigue la velocidad del gas. Dentro, cortinas de fuego.
// · RITMO: el tiempo de las llamas corre más cuando S.fuego sube (se integra una vez al cargar): rugen sin saltos. Todo es función pura de t y enlaza el final con el principio (S.reloj).
// · HUMO: volumen recorrido con rayos en un pase aparte (450 × 800), pegado a la fachada hasta el techo de la torre y, por encima, hacia atrás con SIT.VIENTO. Solo se calcula si se ve.
// · Pintado: humo 11, llamas 15, pavesas 18. Dos luces puntuales cálidas sin sombra.
const AQUI = new URL('./fuego/', import.meta.url).href, TAU = Math.PI * 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------------ libros de fotogramas (8 × 8 cuadros, en gris; `par` imágenes seguidas = canales) y ruido 3D
async function libro(THREE, url, w, h, n, par) {
  const im = new Image(); im.src = AQUI + url; await im.decode(); const C = 8, an = w * C * par, ch = par > 1 ? 4 : 1, k = document.createElement('canvas'); k.width = an; k.height = h; const c = k.getContext('2d', { willReadFrequently: true }), o = new Uint8Array(w * h * n * ch);
  for (let f = 0; f * C < n; f++) { c.drawImage(im, 0, f * h, an, h, 0, 0, an, h); const d = c.getImageData(0, 0, an, h).data;
    for (let q = 0; q < par; q++) for (let j = 0; j < C && f * C + j < n; j++) for (let y = 0; y < h; y++) { let a = (y * an + (j + q * C) * w) * 4 + 1, b = ((f * C + j) * h + y) * w * ch + q; for (let x = 0; x < w; x++, a += 4, b += ch) o[b] = d[a]; } }
  const t = new THREE.DataArrayTexture(o, w, h, n); t.format = ch === 4 ? THREE.RGBAFormat : THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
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
// el color de una llama de día según su calor (ya en color de pantalla: no pasa por ACES)
const TINTE = /* glsl */`
vec3 tinte(float c, float tono, float alt) {
  vec3 col = mix(mix(vec3(0.96, 0.370, 0.045), vec3(0.86, 0.215, 0.020), alt), vec3(0.98, 0.400, 0.045), smoothstep(0.0, 0.16, c));
  col = mix(col, vec3(1.0, 0.520, 0.075), smoothstep(0.14, 0.42, c)); col = mix(col, vec3(1.0, 0.715, 0.215), smoothstep(0.40, 0.72, c)); col = mix(col, vec3(1.0, 0.870, 0.47), smoothstep(0.72, 1.0, c));
  return col * mix(0.72, 1.0, smoothstep(0.35, 0.95, tono));
}`;
const LV = /* glsl */`
attribute vec4 iA, iB, iC, iD, iT, iK;   // los cuatro puntos de la curva (w: fase en cuadros, ancho, largo, giro propio) · tipo, espejo, ritmo, semilla · fuerza, tono, hollín, arranque
uniform vec3 uCam; uniform vec2 uPer[27]; varying vec2 vP; varying vec4 vT, vC, vD;
void main() {
  float y = position.y + 0.5, tipo = iT.x, x = position.x, g = 1.0 - y; int fi = int(floor(min(y * 8.0, 7.999))), b0 = int(tipo + 0.5) * 9;
  vec2 pe = tipo > 2.5 ? vec2(-0.5, 0.5) : mix(uPer[b0 + fi], uPer[b0 + fi + 1], y * 8.0 - float(fi)); x = mix(pe.x, pe.y, x + 0.5);       // la cinta se ciñe al contorno de la llama (menos píxeles vacíos)
  vec3 p = iA.xyz * g * g * g + iB.xyz * 3.0 * g * g * y + iC.xyz * 3.0 * g * y * y + iD.xyz * y * y * y, tg = (iB.xyz - iA.xyz) * g * g + (iC.xyz - iB.xyz) * 2.0 * g * y + (iD.xyz - iC.xyz) * y * y;
  vec3 al = normalize(uCam - p), ch = iD.xyz - iA.xyz; tg = normalize(tg) + 0.55 * normalize(ch); tg -= al * dot(tg, al); vec3 r = normalize(cross(tg, al)), nn = al;
  if (tipo > 2.5) { r = normalize(vec3(1.0, 0.0, iD.w)); nn = vec3(0.0); }                                                                   // las cortinas de dentro van paralelas a la fachada
  float an = iB.w * mix(1.0, 0.86, y); p += r * x * iT.y * an + nn * an * 0.30 * (1.0 - 4.0 * x * x) * smoothstep(0.0, 0.3, y);
  vP = vec2(x, y); vT = vec4(tipo, iA.w, iT.z, iT.w); vC = iK; vec4 mv = viewMatrix * vec4(p, 1.0); vD = vec4(iB.w, iC.w, -mv.z, p.z);
  gl_Position = projectionMatrix * mv;
}`;
const LF = /* glsl */`
precision highp sampler2DArray; precision highp sampler3D;
uniform sampler2DArray tA, tB; uniform sampler3D tR; uniform sampler2D tH, tHz; uniform vec2 uRes; uniform float uF, uN, uHu;
varying vec2 vP; varying vec4 vT, vC, vD;
${TINTE}
void main() {
  float x = vP.x, y = vP.y, tipo = floor(vT.x + 0.5), fr = mod(vT.y + uF * vT.z, uN), tt = uF * vT.z / 24.0, muro = step(2.5, tipo);
  vec4 cj = muro > 0.5 ? vec4(vT.w * 7.3, 0.0, vD.x / (vD.y * 3.0), 1.0 / 3.0) : vec4(tipo / 3.0, 1.0 / 3.0, 1.0 / 3.0, 2.0 / 3.0);
  vec2 lo = cj.xy + 1.0 / 960.0, hi = cj.xy + cj.zw - 1.0 / 960.0, lb = cj.xy + 2.2 / 960.0, hb2 = cj.xy + cj.zw - 2.2 / 960.0; if (muro > 0.5) { lo.x = lb.x = -99.0; hi.x = hb2.x = 99.0; }
  vec2 uv = cj.xy + vec2(x + 0.5, y) * cj.zw; float f0 = floor(fr), f = fr - f0, f1 = mod(f0 + 1.0, uN);
  vec4 b = texture(tB, vec3(clamp(uv, lb, hb2), f0)); if (b.a < 0.20 && b.b * vC.z * smoothstep(0.22, 0.6, y) < 0.18) discard; vec2 v = (b.rg - 0.502) * 128.0 / 960.0;
  // las hebras finas suben con la llama y doblan la lectura
  vec2 m = vec2(x * vD.x, y * vD.y) * 2.1; vec4 n1 = texture(tR, vec3(m.x * 0.46 + vT.w * 7.3, m.y * 0.12 - tt * 1.0, tt * 0.23 + vT.w * 3.1)) - 0.5;
  vec2 d = (n1.rg * 0.030 + n1.ab * 0.012) * (0.10 + y) * vec2(1.0, 0.8) * cj.zw;
  vec2 u0 = uv + d - v * f, o = v * mix(0.30, 0.75, y);          // media exposición: lo que corre (las puntas) sale estirado en el sentido en que va, como en un vídeo
  float h = mix(texture(tA, vec3(clamp(u0 - o, lo, hi), f0)).r, texture(tA, vec3(clamp(u0 + v + o, lo, hi), f1)).r, f);
  h = 0.62 * h + 0.38 * mix(texture(tA, vec3(clamp(u0 + o * 0.4, lo, hi), f0)).r, texture(tA, vec3(clamp(u0 + v - o * 0.4, lo, hi), f1)).r, f);
  float kk = vC.x, lad = muro > 0.5 ? smoothstep(0.5, 0.40, abs(x) + n1.r * 0.10) : smoothstep(0.5, 0.42, abs(x) + n1.r * 0.06);
  float hebra = n1.r * 0.55 + n1.a * 0.75, Y = h * 1.4 - 0.4 + hebra * mix(0.10, 0.24, y) - (1.0 - lad) * 1.1 - (1.0 - kk) * (0.26 + 0.95 * y + n1.g * 1.1) - 0.8 * smoothstep(0.16, 0.0, kk) - smoothstep(0.80, 0.97, y + n1.g * 0.12) * 0.9;
  float hol = b.b * vC.z * smoothstep(0.22, 0.6, y); if (Y < -0.03 && hol < 0.14) discard;
  float a = mix(smoothstep(-0.05, 0.30, Y), smoothstep(-0.03, 0.10, Y), 0.35) * smoothstep(0.0, vC.w, y - 0.012 - 0.10 * x * x + (n1.b * 0.9 + n1.a * 0.5) * vC.w);
  float c = clamp(0.03 + Y * mix(0.62, 0.98, vC.y) * mix(0.95, 0.78, smoothstep(0.35, 0.9, y)) + hebra * 0.36 * smoothstep(-0.02, 0.35, Y), 0.0, 1.0);
  vec3 col = tinte(c, vC.y, smoothstep(0.30, 0.85, y + n1.g * 0.3));
  // hollín: sale de las puntas y ensucia la llama
  float s = 0.0; vec3 ho = vec3(0.0); if (hol > 0.14) { float bo = smoothstep(0.5, 0.20, abs(x) + n1.g * 0.25) * smoothstep(1.0, 0.62, y + n1.r * 0.35) * smoothstep(0.46, 0.80, y + n1.a * 0.2); s = smoothstep(0.22, 0.80, (b.b * 1.05 + n1.b * 0.95 + n1.a * 0.4) * bo) * vC.z * kk;
    ho = mix(mix(vec3(0.120, 0.050, 0.022), vec3(0.070, 0.056, 0.048), smoothstep(0.5, 0.85, y)), mix(vec3(0.27, 0.140, 0.075), vec3(0.200, 0.172, 0.152), smoothstep(0.5, 0.85, y)), clamp(0.45 + n1.b * 1.3 + n1.a * 0.6, 0.0, 1.0)) + vec3(0.40, 0.095, 0.006) * smoothstep(-0.40, 0.02, Y) + vec3(0.34, 0.040, 0.0) * 4.0 * s * (1.0 - s) * smoothstep(0.95, 0.60, y); }      // el rojo evita que el hollín vuelva oliva el amarillo de detrás
  float velo = s * 0.55 * smoothstep(0.55, 0.10, Y); col = mix(col * mix(vec3(1.0), vec3(0.80, 0.42, 0.22), min(1.0, velo * 1.7)), ho, velo * 0.35);
  float op = a * mix(0.48, 0.94, smoothstep(0.05, 0.55, Y));          // la llama suma luz: donde es fina deja ver lo de detrás y donde se cruzan dos, aclara
  vec4 q = vec4(col * a + ho * s * (1.0 - a), op + s * (1.0 - a)); if (q.a < 0.008) discard;
  if (uHu > 0.5) { vec2 su = gl_FragCoord.xy / uRes; float ha = texture2D(tH, su).a; if (ha > 0.01) { float hz = texture2D(tHz, su).r / ha, ta = ha * smoothstep(0.4, 2.6, vD.z - hz); q.rgb *= mix(vec3(1.0), vec3(0.95, 0.62, 0.40), min(1.0, ta * 1.6)); q *= 1.0 - ta; if (q.a < 0.004) discard; } }      // el humo que queda por delante la tapa
  gl_FragColor = q;
}`;
// ---- humo: tres columnas (una por rotura) que se juntan; H, metros sobre el dintel. Por debajo del techo no entra en la fachada
const HV = /* glsl */`out vec2 vN; void main() { vN = position.xy * 2.0; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;
const HF = /* glsl */`
precision highp float; precision highp int; precision highp sampler3D;
layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oZ; in vec2 vN;
uniform sampler3D tR; uniform mat4 uInv; uniform vec3 uCam, uFw, uSol, uSolC, uCieC, uB0, uB1, uGloC; uniform vec4 uHu[3]; uniform vec2 uW; uniform float uT, uTe, uCla, uAlto, uSal, uFi;
float forma(vec3 p, out float R, out float H) {
  float h = p.y - 21.9; H = max(h, 0.0); float e = -9.0, at = max(0.0, p.y - uTe); R = 0.62 + 0.135 * H;
  vec2 c = vec2(uW.x * H * 0.16, 0.45 + uSal * (1.0 - exp(-H * 0.9)) + 0.05 * H + uW.y * 0.9 * at * at / (at + 6.0));
  for (int i = 0; i < 3; i++) { vec4 b = uHu[i]; vec2 d = (p.xz - c - vec2(mix(b.x, 4.0, smoothstep(1.0, 22.0, H) * 0.55), 0.0)) / vec2(1.25, 1.0); e = max(e, 1.0 - length(d) / (R * b.y) - (1.0 - b.z) * 0.7); }
  return e - 1.2 * smoothstep(1.4, -0.7, h) - 0.8 * smoothstep(0.55, 1.0, H / uAlto);
}
float dens(vec3 p, float fino, float e, float H) {
  if (e < -0.62 || (p.z < 0.02 && p.y < uTe)) return 0.0;
  vec3 q = vec3(p.x - uW.x * 0.16 * H, p.y - uT * 4.4, p.z) * 0.080 + 0.37;
  vec4 n0 = texture(tR, q * 0.47 + vec3(0.0, uT * 0.02, uT * 0.03)); q += (n0.rgr - 0.5) * vec3(0.12, 0.08, 0.12);
  float pa = p.y < uTe ? smoothstep(0.55, 0.05, p.z) * 0.6 : 0.0, d = e - pa + (n0.b - 0.5) * 0.75 + (n0.g - 0.5) * 0.45 + (texture(tR, q).b - 0.5) * 1.05;
  if (fino > 0.5) { if (d < -0.55 || d > 1.0) return clamp(d * 4.5, 0.0, 1.0); vec4 g = texture(tR, q * 2.7 + 0.31); d += (g.b - 0.5) * 0.75 + (g.a - 0.5) * 0.36; }
  return clamp(d * 4.5, 0.0, 1.0);
}
void main() {
  vec4 w = uInv * vec4(vN, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam), iv = 1.0 / (rd + vec3(1e-5)), A = (uB0 - uCam) * iv, B = (uB1 - uCam) * iv, mi = min(A, B), ma = max(A, B);
  float ta = max(max(mi.x, mi.y), max(mi.z, 1.0)), tb = min(ma.x, min(ma.y, ma.z)); oC = oZ = vec4(0.0); if (ta >= tb) return;
  float t = ta + 0.3 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), Tr = 1.0, Z = 0.0; vec3 C = vec3(0.0); float cosf = dot(rd, uFw);
  for (int i = 0; i < 56; i++) {
    if (t > tb || Tr < 0.03) break;
    vec3 p = uCam + rd * t; float R, H, e = forma(p, R, H), d = dens(p, 1.0, e, H), dt = (0.17 + 0.030 * H) * mix(1.5, 1.0, uFi);
    if (d < 0.01) { t += clamp((-e - 0.45) * R * 0.8, 0.20 + 0.03 * H, 6.0); continue; }
    float R2, H2, e1 = forma(p + uSol * (0.4 + 0.05 * H), R2, H2), s1 = dens(p + uSol * (0.4 + 0.05 * H), uFi, e1, H2), e2 = forma(p + uSol * (1.4 + 0.12 * H), R2, H2), s2 = dens(p + uSol * (1.4 + 0.12 * H), 0.0, e2, H2), od = s1 * 1.4 + s2 * 2.1;
    float sol = 0.84 * exp(-od * 1.1) + 0.16 * exp(-od * 0.25), amb = 0.30 + 0.70 * exp(-max(e, 0.0) * 2.6);
    vec3 alb = mix(mix(vec3(0.052, 0.043, 0.037), vec3(0.150, 0.132, 0.118), smoothstep(1.0, 14.0, H)), vec3(0.42, 0.41, 0.40), uCla);
    vec3 L = alb * (uSolC * sol * 0.318 + uCieC * amb) + uGloC * exp(-H / 1.3) * (0.25 + 0.75 * (1.0 - d));
    float a = 1.0 - exp(-d * dt * mix(2.6, 1.3, uCla) / (1.0 + 0.07 * H)); a *= smoothstep(1.0, 3.0, t); C += Tr * a * L; Z += Tr * a * t * cosf; Tr *= 1.0 - a; t += dt * (d < 0.6 ? 0.75 : 1.2);
  }
  oC = vec4(C, 1.0 - Tr); oZ = vec4(Z, 0.0, 0.0, 1.0);
}`;
const CV = /* glsl */`void main() { gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;
const CF = /* glsl */`uniform sampler2D tH, tHz; uniform vec2 uRes, uTx; uniform mat4 uPr;
vec4 cubica(sampler2D s, vec2 uv) {                            // bicúbica (4 lecturas): sin escalones al ampliar
  vec2 p = uv * uTx - 0.5, f = fract(p); p -= f; vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, h0 = (p - 0.5 + w1 / g0) / uTx, h1 = (p + 1.5 + w3 / g1) / uTx;
  return (texture2D(s, vec2(h0.x, h0.y)) * g0.x + texture2D(s, vec2(h1.x, h0.y)) * g1.x) * g0.y + (texture2D(s, vec2(h0.x, h1.y)) * g0.x + texture2D(s, vec2(h1.x, h1.y)) * g1.x) * g1.y; }
void main() { vec2 uv = gl_FragCoord.xy / uRes; vec4 v = texture2D(tH, uv); if (v.a < 0.004) discard; vec4 c = cubica(tH, uv); v = max(vec4(0.0), c + (v - c) * 0.35); v.a = min(v.a, 1.0); if (v.a < 0.004) discard;
  float z = texture2D(tHz, uv).r / max(1e-3, texture2D(tH, uv).a); vec4 q = uPr * vec4(0.0, 0.0, -max(0.2, z), 1.0); gl_FragDepth = clamp(q.z / q.w * 0.5 + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(v.rgb / v.a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * v.a, v.a); }`;
// ---- pavesas: sitio y radio · velocidad y alargamiento · edad, brillo, azar
const PV = /* glsl */`attribute vec4 iP, iQ, iR; uniform float uAlto; varying vec2 vQ; varying vec4 vR;
void main() { vec4 mv = viewMatrix * vec4(iP.xyz, 1.0), m2 = viewMatrix * vec4(iP.xyz + iQ.xyz * 0.02, 1.0); float dc = max(0.05, -mv.z), px = projectionMatrix[1][1] / dc * uAlto * 0.5, rp = iP.w * px, k = uAlto / 1920.0, rad = iP.w * clamp(rp, 1.7 * k, 6.0 * k) / rp;
  vec2 d = m2.xy / max(0.05, -m2.z) - mv.xy / dc; float l = length(d); d = l > 1e-6 ? d / l : vec2(0.0, 1.0); vec2 q = position.xy * 2.0; vQ = q; q *= vec2(iQ.w, 0.72); mv.xy += (d * q.x + vec2(-d.y, d.x) * q.y) * rad; vR = iR; vR.y *= smoothstep(1.4, 2.6, dc); gl_Position = projectionMatrix * mv; }`;
const PF = /* glsl */`varying vec2 vQ; varying vec4 vR; void main() { float l = length(vQ), g = atan(vQ.y, vQ.x), a = (1.0 - smoothstep(0.62, 0.95, l + 0.10 * sin(g * 3.0 + vR.z * 11.0))) * vR.y; if (a < 0.012) discard;
  vec3 c = mix(vec3(1.0, 0.74, 0.30), vec3(0.95, 0.33, 0.04), smoothstep(0.05, 0.7, vR.x)); c = mix(c, vec3(0.10, 0.075, 0.065), smoothstep(0.80, 0.95, vR.x)); gl_FragColor = vec4(mix(mix(vec3(1.0, 0.92, 0.66), c, smoothstep(0.0, 0.4, l)), c * vec3(0.8, 0.45, 0.3), smoothstep(0.5, 0.95, l)) * a, a); }`;

export async function makeFuego(THREE, R, { scene, E, renderer, S, T, cam, SIT, resHumo = [450, 800] }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(), { HUECOS, VIENTO, TECHO } = SIT; G.name = 'fuego'; scene.add(G);
  const J = await (await fetch(AQUI + 'libro.json')).json(), N = J.n, [tA, tB] = await Promise.all([libro(THREE, 'libro_a.webp', 960, 960, N, 1), libro(THREE, 'libro_b.webp', 240, 240, N, 4)]), tR = ruido3(THREE);
  const PREM = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const cw = V(0, 0, 0), cf = V(0, 0, -1), _s = new THREE.Vector2(), uRes = { value: new THREE.Vector2() };
  const RT = new THREE.WebGLRenderTarget(resHumo[0], resHumo[1], { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });

  // el tiempo de las llamas: S.reloj + lo que corre de más cuando el fuego pasa de «a raya» (integrado una sola vez). Salta con S.reloj, así que el final enlaza con el principio
  const DT = 1 / 60, NI = Math.ceil(T.end / DT) + 2, I = new Float32Array(NI); for (let i = 1; i < NI; i++) I[i] = I[i - 1] + DT * (S.fuego((i - 0.5) * DT) - 0.72) * 0.9;
  const inte = t => { const x = cl(t / DT, 0, NI - 1.001), i = Math.floor(x); return mx(I[i], I[i + 1], x - i); }, IE = inte(T.end), tLla = t => S.reloj(t) + inte(t) - (t > S.salto ? IE : 0);

  // ---------------------------------------------------------------- llamas
  const MAXF = 48, g = new THREE.InstancedBufferGeometry(), p0 = new THREE.PlaneGeometry(1, 1, 4, 16), A = {}; g.index = p0.index; g.setAttribute('position', p0.getAttribute('position'));
  for (const n of ['iA', 'iB', 'iC', 'iD', 'iT', 'iK']) { A[n] = new Float32Array(MAXF * 4); g.setAttribute(n, new THREE.InstancedBufferAttribute(A[n], 4).setUsage(THREE.DynamicDrawUsage)); }
  const per = []; for (const [iz, de] of J.contorno) for (let i = 0; i < 9; i++) per.push(new THREE.Vector2(iz[i], de[i]));
  const uL = { tA: { value: tA }, tB: { value: tB }, tR: { value: tR }, tH: { value: RT.textures[0] }, tHz: { value: RT.textures[1] }, uRes, uF: { value: 0 }, uN: { value: N }, uHu: { value: 0 }, uCam: { value: cw }, uPer: { value: per } };
  const ML = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uL, vertexShader: LV, fragmentShader: LF, side: THREE.DoubleSide, ...PREM })); ML.frustumCulled = false; ML.renderOrder = 15; G.add(ML);
  // las lenguas de cada rotura: x (fracción del ancho), y (metros sobre el antepecho), cuánto sale, cuánto sube, ancho, tipo de libro, hollín
  const LEN = [
    [[-0.27, 1.25, 0.80, 0.95, 2.1, 0, 0.6], [0.22, 1.05, 1.00, 1.10, 2.3, 2, 0.8], [0.02, 0.35, 1.05, 0.62, 1.7, 1, 0.2], [-0.33, 0.15, 0.55, 0.50, 1.4, 1, 0], [0.36, 0.20, 0.70, 0.55, 1.4, 0, 0]],
    [[0.25, 1.20, 0.90, 0.85, 2.2, 1, 0.7], [-0.20, 1.00, 1.05, 1.05, 2.3, 0, 0.8], [0.12, 0.40, 0.95, 0.66, 1.6, 2, 0.2], [0.37, 0.10, 0.60, 0.45, 1.4, 0, 0], [-0.36, 0.25, 0.75, 0.60, 1.5, 1, 0]],
    [[-0.05, 1.30, 1.00, 1.12, 2.5, 2, 0.8], [0.30, 0.95, 0.80, 0.90, 2.0, 0, 0.6], [-0.30, 0.55, 1.00, 0.72, 1.8, 1, 0.3], [0.05, 0.12, 0.62, 0.50, 1.5, 0, 0], [0.40, 0.15, 0.50, 0.42, 1.2, 2, 0]]];
  const L = [], tope = z => (z > 2.1 ? 2.1 + 0.35 * (z - 2.1) : z);                        // con su grosor, ninguna llama pasa de z = 3,6
  function llamas(t, F) {
    L.length = 0; const tf = tLla(t), k0 = sm(0.10, 0.60, F), kq = mx(0.62, 1, sm(0.0, 0.62, F)), sal = mx(0.35, 1.0, sm(0.15, 0.72, F)) * mx(1, 2.25, sm(0.72, 1.15, F)), alt = 0.70 + 2.40 * sm(0.1, 0.72, F) + 1.75 * sm(0.72, 1.15, F);
    HUECOS.forEach((h, q) => {
      const xc = (h.x0 + h.x1) / 2, w = h.x1 - h.x0, s0 = q * 13.7 + 2.3, o1 = (f, p) => Math.sin(tf * TAU * f + p);
      const vivo = 1 + 0.13 * o1(0.31, s0) + 0.08 * o1(0.83, s0 * 2.1), fz = cl(kq * (0.92 + 0.10 * o1(0.27, s0 * 1.7)));                    // cada rotura respira a su aire
      // dentro de la planta: dos cortinas de fuego paralelas a la fachada
      for (let j = 0; j < 2; j++) { const H = [2.5, 3.0][j] * mx(0.30, 1, k0), z = [-0.42, -1.5][j]; L.push({ a: [xc, h.y0 - 0.15, z], b: [xc, h.y0 - 0.15 + H * 0.33, z], c: [xc, h.y0 - 0.15 + H * 0.67, z], d: [xc, h.y0 - 0.15 + H, z], w: w + 0.5 + j, l: H, gi: 0.10 * (j ? 1 : -1), tipo: 3, s: s0 + j * 5.1, k: cl(fz * 1.1), tono: 1.05, hol: 0.1, ini: 0.03, rit: 1.25, dep: 3 - j }); }
      const lam = sm(0.85, 1.12, F);                                 // sin agua, la lengua de en medio lame hacia la cesta (z ≤ 3,6)
      LEN[q].forEach(([fx, y, sa, su, an, tipo, hol], j) => {
        const s = s0 + j * 3.1, r = i => rnd(s * 7.31 + i * 1.93), p1 = r(1) * TAU, p2 = r(2) * TAU, la = 1 + 0.16 * o1(0.42 + 0.2 * r(3), p1) + 0.09 * o1(1.15 + 0.4 * r(4), p2);
        const Z = tope(sal * sa * (j > 2 ? 0.62 : j > 1 ? mx(0.7, 1.32, lam) : mx(1, 1.12, lam)) * (1 + 0.16 * o1(0.36 + 0.2 * r(5), p2)) * vivo), H = alt * su * la * vivo, x = xc + fx * w, Y = h.y0 + y * mx(0.25, 1, k0), vai = 0.10 * sal * o1(0.55 + 0.2 * r(6), p1), W = an * mx(0.62, 1, k0) * mx(1, 1.14, sm(0.72, 1.15, F));
        const a = [x, Y - 0.10, -0.75], b = [x + 0.10 * fx + vai * 0.4, Y + 0.08 + 0.13 * H, 0.10 + Z * 0.60], c = [x + 0.25 * fx + 0.18 + vai, Y + 0.42 * H, Z * 1.12], d = [x + 0.35 + 0.045 * VIENTO[0] * H + vai * 1.6, Y + H, 0.25 + Z * 0.72 + 0.12 * o1(0.7, p2)];
        L.push({ a, b, c, d, w: W, l: H + Z * 0.7 + 0.6, gi: 0, tipo, s, k: cl(fz * mx(0.95, 1.05, r(7))), tono: mx(0.86, 1.12, r(8)), hol: j > 1 ? 0 : hol * mx(0.6, 1, k0), ini: 0.08, rit: 1.30 / Math.sqrt(Math.max(0.6, su)) * mx(0.9, 1.1, r(9)), dep: 0 });
      });
    });
    for (const l of L) { const m = [0, 1, 2].map(i => (l.a[i] + 3 * l.b[i] + 3 * l.c[i] + l.d[i]) / 8); l.p = (m[0] - cw.x) * cf.x + (m[1] - cw.y) * cf.y + (m[2] - cw.z) * cf.z + l.dep; }
    L.sort((a, b) => b.p - a.p); const n = Math.min(MAXF, L.length);
    for (let i = 0; i < n; i++) { const l = L[i], o = i * 4, r = j => rnd(l.s * 3.17 + j * 2.71); for (let j = 0; j < 3; j++) { A.iA[o + j] = l.a[j]; A.iB[o + j] = l.b[j]; A.iC[o + j] = l.c[j]; A.iD[o + j] = l.d[j]; } A.iA[o + 3] = r(1) * N; A.iB[o + 3] = l.w; A.iC[o + 3] = l.l; A.iD[o + 3] = l.gi;
      A.iT[o] = l.tipo; A.iT[o + 1] = r(2) < 0.5 ? -1 : 1; A.iT[o + 2] = l.rit; A.iT[o + 3] = r(3); A.iK[o] = l.k; A.iK[o + 1] = l.tono; A.iK[o + 2] = l.hol; A.iK[o + 3] = l.ini; }
    g.instanceCount = n; for (const q in A) g.attributes[q].needsUpdate = true; uL.uF.value = tf * 24;
  }

  // ---------------------------------------------------------------- humo
  const hS = new THREE.Scene(), hC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), solC = E.sol.color.clone().multiplyScalar(E.sol.intensity), ALTO = 46;
  const cajaH = new THREE.Box3(V(HUECOS[0].x0 - 2, 21, 0), V(HUECOS[2].x1 + 16, 21.9 + ALTO, 9.5)), frus = new THREE.Frustum(), m4 = new THREE.Matrix4(); cajaH.min.z = -22;
  const uH = { tR: { value: tR }, uInv: { value: new THREE.Matrix4() }, uCam: { value: cw }, uFw: { value: cf }, uSol: { value: E.dir.clone().normalize() }, uSolC: { value: solC }, uCieC: { value: new THREE.Color(0.40, 0.46, 0.55) }, uGloC: { value: new THREE.Color() }, uB0: { value: cajaH.min }, uB1: { value: cajaH.max }, uHu: { value: HUECOS.map((h, i) => new THREE.Vector4((h.x0 + h.x1) / 2, [0.95, 1.05, 1.15][i], 1, 0)) }, uW: { value: new THREE.Vector2(VIENTO[0], VIENTO[2]) }, uT: { value: 0 }, uTe: { value: TECHO }, uCla: { value: 0 }, uAlto: { value: ALTO }, uSal: { value: 1 }, uFi: { value: 1 } };
  hS.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uH, vertexShader: HV, fragmentShader: HF, depthTest: false, depthWrite: false, toneMapped: false }))); hS.children[0].frustumCulled = false;
  const uC = { tH: { value: RT.textures[0] }, tHz: { value: RT.textures[1] }, uRes, uTx: { value: new THREE.Vector2(...resHumo) }, uPr: { value: null } }, MC = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: uC, vertexShader: CV, fragmentShader: CF, ...PREM, toneMapped: true })); MC.frustumCulled = false; MC.renderOrder = 11; G.add(MC);
  const seVe = cam => frus.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(cajaH);
  function humo(t, F, cam) {
    MC.visible = seVe(cam); uL.uHu.value = MC.visible ? 1 : 0; if (!MC.visible) return;
    // en el retrato el humo queda detrás de las llamas y muy ampliado: basta con menos resolución
    const fino = cam.fov > 33, RW = fino ? resHumo[0] : 252, RH = fino ? resHumo[1] : 448; if (RT.width !== RW) { RT.setSize(RW, RH); uC.uTx.value.set(RW, RH); } uH.uFi.value = fino ? 1 : 0;
    const gana = sm(0.62, 0.30, F); uH.uT.value = tLla(t); uH.uCla.value = 0.10 + 0.75 * gana; uH.uSal.value = mx(0.7, 1.9, sm(0.6, 1.15, F)); uH.uGloC.value.setRGB(1.0, 0.30, 0.055).multiplyScalar(0.55 * sm(0.3, 0.9, F)); uH.uHu.value.forEach((v, i) => { v.z = mx(0.62, 1, sm(0.15, 0.9, F)); });
    uC.uPr.value = cam.projectionMatrix; uH.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    const o = renderer.getRenderTarget(), ac = renderer.autoClear, su = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(RT); renderer.render(hS, hC); renderer.setRenderTarget(o); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = su;
  }

  // ---------------------------------------------------------------- pavesas: nacen en las roturas, las empuja el aire caliente hacia la cesta, revolotean, caen y se apagan
  const NP = 190, pg = new THREE.InstancedBufferGeometry(), pp = new THREE.PlaneGeometry(1, 1), B = {}; pg.index = pp.index; pg.setAttribute('position', pp.getAttribute('position')); for (const n of ['iP', 'iQ', 'iR']) { B[n] = new Float32Array(NP * 4); pg.setAttribute(n, new THREE.InstancedBufferAttribute(B[n], 4).setUsage(THREE.DynamicDrawUsage)); }
  const uP = { uAlto: { value: 1920 } }, MP = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: uP, vertexShader: PV, fragmentShader: PF, side: THREE.DoubleSide, ...PREM })); MP.frustumCulled = false; MP.renderOrder = 18; G.add(MP);
  const vuelo = (a, o) => { const g1 = (1 - Math.exp(-1.1 * a)) / 1.1, am = 0.30 * Math.min(1, a * 1.5); return [o.x + o.vx * g1 + VIENTO[0] * 0.8 * a + am * Math.sin(a * o.f + o.p), o.y + o.vy * g1 - 0.55 * a * a + 0.6 * am * Math.sin(a * o.f * 1.4 + o.p * 2), o.z + o.vz * g1 + am * Math.cos(a * o.f * 0.9 + o.p)]; };
  function pavesas(t, tau, F) {
    let n = 0; for (let i = 0; i < NP; i++) {
      const um = i < 22 ? 0.35 + 0.012 * i : mx(0.84, 1.10, i / NP), viva = sm(um, um + 0.06, F); if (viva < 0.02) continue;
      const Lf = mx(1.1, 2.6, rnd(i * 1.7)), tt = tau + rnd(i * 2.3 + 5) * Lf * 7, c = Math.floor(tt / Lf), a = tt - c * Lf, r = j => rnd(i * 5.3 + c * 17.7 + j * 3.7 + 0.5), h = HUECOS[Math.floor(r(1) * 2.999)], u = a / Lf;
      const o = { x: mx(h.x0, h.x1, r(2)), y: mx(h.y0 + 0.6, h.y1 + 1.2, r(3)), z: mx(0.3, 1.6, r(4)), vx: mx(-2.6, 1.6, r(5)), vy: mx(0.2, 4.6, r(6)), vz: mx(1.0, 7.2, r(7)), f: mx(4, 9, r(8)), p: r(9) * TAU }, p = vuelo(a, o), v = vuelo(a + 0.02, o), q = n++ * 4;
      B.iP[q] = p[0]; B.iP[q + 1] = p[1]; B.iP[q + 2] = p[2]; B.iP[q + 3] = mx(0.009, 0.026, Math.pow(r(10), 2.5)); for (let j = 0; j < 3; j++) B.iQ[q + j] = (v[j] - p[j]) / 0.02; B.iQ[q + 3] = mx(1.2, 2.4, r(11));
      B.iR[q] = u; B.iR[q + 1] = viva * sm(0, 0.06, u) * (1 - sm(0.8, 1, u)) * (0.75 + 0.25 * Math.sin(a * 17 + o.p)); B.iR[q + 2] = r(12) * 7; B.iR[q + 3] = 0; }
    pg.instanceCount = n; MP.visible = n > 0; for (const q in B) pg.attributes[q].needsUpdate = true; uP.uAlto.value = _s.y;
  }

  // ---------------------------------------------------------------- luz: dos puntos cálidos, sin sombra
  const L1 = new THREE.PointLight(0xff9440, 0, 26, 2), L2 = new THREE.PointLight(0xff9440, 0, 26, 2); G.add(L1, L2);
  function luz(t, F) {
    const tf = tLla(t), p = (a, b) => 1 + 0.13 * Math.sin(TAU * 1.7 * tf + a) + 0.10 * Math.sin(TAU * 4.1 * tf + b) + 0.07 * Math.sin(TAU * 7.3 * tf + a * 2), k = 5 * sm(0.05, 0.4, F) + 17 * sm(0.3, 0.72, F) + 28 * sm(0.72, 1.15, F), z = 1.5 + 1.0 * sm(0.72, 1.15, F);
    L1.position.set(0.6 + 0.2 * Math.sin(tf * 7), 21.6 + 0.2 * Math.sin(tf * 5 + 1), z); L2.position.set(6.2 + 0.25 * Math.sin(tf * 6 + 2), 21.8, z); L1.intensity = k * p(0, 1); L2.intensity = k * p(2, 3.3);
  }

  function set(t, cam) {
    const F = S.fuego(t), tau = S.reloj(t); cw.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(cf); renderer.getDrawingBufferSize(_s); uRes.value.copy(_s);
    llamas(t, F); humo(t, F, cam); pavesas(t, tau, F); luz(t, F);
  }
  return { G, set, luces: [L1, L2] };
}
