// FUEGO.JS — incendio de copas: llamas, humo, pavesas y la luz del fuego (r170, de día, sin postproceso). Función pura de t, e y la cámara.
//   const F = await makeFuego(THREE, R, { renderer, E, scene, resHumo: [450, 800], maxFichas: 260 });   F.set(t, e, cam) ANTES de renderer.render, con cam.updateMatrixWorld() hecho.   F.G ya va en scene.
// · LLAMAS: cada foco son varias fichas curvadas hacia la cámara que leen un libro de fotogramas de una simulación de fluidos (fuego/libro_*: tres árboles ardiendo y un
//   muro de matorral; los hornea ../hornear_fuego). Entre cuadro y cuadro se sigue la velocidad del gas: valen a cualquier ritmo. Se ordenan por profundidad.
// · HUMO: hasta 6 columnas en un volumen recorrido con rayos, en un pase aparte de resolución fija; se compone con su profundidad (los pinos y el helicóptero lo tapan).
// · e = { focos: [{ x, y, z (pie), alto y ancho (m), fase (cualquier número: da el azar), k 0–1, tipo: 'copa' | 'matorral' | 'llamita' }], humo: [{ x, y, z (donde nace: en las copas), k, alto, radio, claro 0–1 }], pavesas 0–1, viento }
// · luzGLSL + luzU: `vec3 luzFuego(vec3 w, vec3 n)` = luz que llega del fuego (multiplícala por el color de la superficie y súmala). n = vec3(0.0): sin normal (follaje).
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
// el color de una llama de día según su calor: naranja rojizo en las puntas, amarillo claro en el corazón (ya en color de pantalla: no pasa por ACES)
const TINTE = /* glsl */`
vec3 tinte(float c, float tono, float alt) {
  vec3 col = mix(mix(vec3(0.96, 0.385, 0.040), vec3(0.76, 0.165, 0.014), alt), vec3(0.97, 0.360, 0.030), smoothstep(0.0, 0.16, c));
  col = mix(col, vec3(1.0, 0.520, 0.075), smoothstep(0.14, 0.42, c)); col = mix(col, vec3(1.0, 0.715, 0.215), smoothstep(0.40, 0.72, c)); col = mix(col, vec3(1.0, 0.850, 0.44), smoothstep(0.72, 1.0, c));
  return col * mix(0.72, 1.0, smoothstep(0.35, 0.95, tono));
}`;
const LV = /* glsl */`
attribute vec4 iB, iE, iV, iT, iC;   // base y fase (cuadros) · eje (m) y ancho · vuelo de la punta (m) y altura · tipo, espejo, ritmo, semilla · fuerza, tono, hollín, brillo
uniform vec3 uCam; uniform vec2 uPer[27]; varying vec2 vP; varying vec4 vT, vC; varying vec4 vD;
void main() {
  float y = position.y + 0.5, tipo = iT.x, x = position.x; int fi = int(floor(y * 8.0 + 0.5)); vec2 pe = tipo > 2.5 ? vec2(-0.5, 0.5) : uPer[int(tipo + 0.5) * 9 + fi];
  x = mix(pe.x, pe.y, x + 0.5);                                 // la ficha se ciñe al contorno de la llama (menos píxeles vacíos)
  vec3 al = uCam - iB.xyz - iE.xyz * 0.4; float dl = length(al), pica = clamp(al.y / dl, 0.0, 1.0); vec3 ho = normalize(vec3(al.x, 0.0, al.z) + 1e-4), eje = iE.xyz - ho * iV.w * 0.42 * pica * pica;     // vista desde arriba, la llama tiene fondo: se echa un poco atrás
  vec3 r = normalize(cross(eje, al)), nn = normalize(cross(r, eje)); float xm = x * iT.y;
  vec3 p = iB.xyz + r * xm * iE.w + eje * y + iV.xyz * y * y + nn * iE.w * 0.30 * (1.0 - 4.0 * x * x) * smoothstep(0.0, 0.3, y);
  vP = vec2(x, y); vT = vec4(tipo, iB.w, iT.z, iT.w); vC = iC; vec4 mv = viewMatrix * vec4(p, 1.0); vD = vec4(iE.w, iV.w, -mv.z, pica);
  gl_Position = projectionMatrix * mv;
}`;
const LF = /* glsl */`
precision highp sampler2DArray; precision highp sampler3D;
uniform sampler2DArray tA, tB; uniform sampler3D tR; uniform sampler2D tH, tHz; uniform vec2 uRes; uniform float uF, uN;
varying vec2 vP; varying vec4 vT, vC, vD;
${TINTE}
void main() {
  float x = vP.x, y = vP.y, tipo = floor(vT.x + 0.5), fr = mod(vT.y + uF * vT.z, uN), tt = uF * vT.z / 24.0, muro = step(2.5, tipo);
  vec4 cj = muro > 0.5 ? vec4(vT.w * 7.3, 0.0, vD.x / (vD.y * 3.0), 1.0 / 3.0) : vec4(tipo / 3.0, 1.0 / 3.0, 1.0 / 3.0, 2.0 / 3.0);
  vec2 lo = cj.xy + 1.0 / 960.0, hi = cj.xy + cj.zw - 1.0 / 960.0, lb = cj.xy + 2.2 / 960.0, hb2 = cj.xy + cj.zw - 2.2 / 960.0; if (muro > 0.5) { lo.x = lb.x = -99.0; hi.x = hb2.x = 99.0; }
  vec2 uv = cj.xy + vec2(x + 0.5, y) * cj.zw; float f0 = floor(fr), f = fr - f0, f1 = mod(f0 + 1.0, uN);
  vec4 b = texture(tB, vec3(clamp(uv, lb, hb2), f0)); if (b.a < 0.20 && b.b * vC.z * smoothstep(0.22, 0.6, y) < 0.18) discard; vec2 v = (b.rg - 0.502) * 128.0 / 960.0;
  // las hebras finas suben con la llama; se doblan con la lectura (una sola muestra de ruido, en metros relativos)
  vec2 m = vec2(x * vD.x, y * vD.y) * (13.0 / max(4.0, vD.y)); vec4 n1 = texture(tR, vec3(m.x * 0.38 + vT.w * 7.3, m.y * 0.24 - tt * 1.3, tt * 0.23 + vT.w * 3.1)) - 0.5;
  vec2 d = (n1.rg * 0.034 + n1.ab * 0.018) * (0.10 + y) * vec2(1.0, 0.8) * cj.zw;
  float h = mix(texture(tA, vec3(clamp(uv + d - v * f, lo, hi), f0)).r, texture(tA, vec3(clamp(uv + d + v * (1.0 - f), lo, hi), f1)).r, f);
  float kk = vC.x, lad = muro > 0.5 ? smoothstep(0.5, 0.20, abs(x) + n1.r * 0.22) : smoothstep(0.5, 0.42, abs(x) + n1.r * 0.06);
  float hebra = n1.r * 0.55 + n1.a * 0.75, Y = h * 1.4 - 0.4 + hebra * mix(0.10, 0.24, y) - (1.0 - lad) * 1.1 - (1.0 - kk) * (0.26 + 0.95 * y + n1.g * 1.1) - 0.8 * smoothstep(0.16, 0.0, kk) - smoothstep(0.80, 0.97, y + n1.g * 0.12) * 0.9;
  float hol = b.b * vC.z * smoothstep(0.22, 0.6, y); if (Y < -0.03 && hol < 0.14) discard;
  float a = smoothstep(-0.03, 0.09, Y) * smoothstep(0.0, 0.05, y - 0.025 - 0.12 * x * x + n1.b * 0.13 + n1.a * 0.06);
  float c = clamp(0.03 + Y * mix(0.62, 0.98, vC.y) * mix(0.93, 0.80, smoothstep(0.35, 0.9, y)) + hebra * 0.36 * smoothstep(-0.02, 0.35, Y) , 0.0, 1.0);
  vec3 col = tinte(c, vC.y, smoothstep(0.30, 0.85, y + n1.g * 0.3));
  // hollín: sale de las puntas y se cruza por delante de la llama (la ensucia); arriba se deshace en la columna
  float s = 0.0; vec3 ho = vec3(0.0); if (hol > 0.14) { float bo = smoothstep(0.5, 0.20, abs(x) + n1.g * 0.25) * smoothstep(1.0, 0.62, y + n1.r * 0.35) * smoothstep(0.34, 0.74, y + n1.a * 0.2); s = smoothstep(0.22, 0.80, (b.b * 1.05 + n1.b * 0.95 + n1.a * 0.4) * bo) * vC.z * kk;
    ho = mix(mix(vec3(0.150, 0.062, 0.026), vec3(0.105, 0.078, 0.062), smoothstep(0.5, 0.85, y)), mix(vec3(0.33, 0.170, 0.085), vec3(0.265, 0.225, 0.195), smoothstep(0.5, 0.85, y)), clamp(0.45 + n1.b * 1.3 + n1.a * 0.6 - x * 0.5 * sign(vD.x), 0.0, 1.0)) + vec3(0.40, 0.105, 0.010) * smoothstep(-0.40, 0.02, Y) + vec3(0.50, 0.085, 0.0) * 4.0 * s * (1.0 - s) * smoothstep(0.92, 0.60, y); }
  float velo = s * 0.55 * smoothstep(0.55, 0.10, Y); col = mix(col * mix(vec3(1.0), vec3(0.80, 0.42, 0.22), min(1.0, velo * 1.7)), ho, velo * 0.35);
  vec4 q = vec4(col * a + ho * s * (1.0 - a), a + s * (1.0 - a)); if (q.a < 0.008) discard;
  // el humo que queda por delante de esta llama la tapa
  vec2 su = gl_FragCoord.xy / uRes; float ha = texture2D(tH, su).a; if (ha > 0.01) { float hz = texture2D(tHz, su).r / ha; float ta = ha * smoothstep(2.0, 14.0, vD.z - hz); q.rgb *= mix(vec3(1.0), vec3(0.95, 0.62, 0.40), min(1.0, ta * 1.6)); q *= 1.0 - ta; if (q.a < 0.004) discard; }
  gl_FragColor = q;
}`;
// ---- humo
const HV = /* glsl */`out vec2 vN; void main() { vN = position.xy * 2.0; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;
const HF = /* glsl */`
precision highp float; precision highp int; precision highp sampler3D;
layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oZ; in vec2 vN;
uniform sampler3D tR; uniform mat4 uInv; uniform vec3 uCam, uFw, uSol, uSolC, uCieC, uB0, uB1, uGloC; uniform vec4 uHb[6], uHr[6]; uniform vec2 uW; uniform int uNH; uniform float uT, uY0;
vec2 eje(float H) { return uW * (H * 0.115 + H * H * 0.00085); }
// e: 1 en el eje de la columna y 0 en su piel; D: metros hasta la piel; cla: claridad; bajo: metros sobre el nacimiento · fu: fuerza
float forma(vec3 p, out float D, out float cla, out float bajo, out float fu) {
  float e = -9.0; D = 999.0; cla = 0.0; float sw = 1e-4; bajo = 0.0; fu = 0.0;
  for (int i = 0; i < 6; i++) { if (i >= uNH) break; vec4 b = uHb[i], r = uHr[i]; float h = p.y - b.y, H = max(h, 0.0), R = r.y * 0.62 + 0.21 * H; vec2 d = p.xz - b.xz - eje(H);
    float l = length(d) / R, u = H / r.x, q = 1.0 - l - (1.0 - b.w) * 0.45 - 1.3 * smoothstep(0.62, 1.25, u) - 1.0 * smoothstep(5.0, -4.0, h), w = max(0.0, q + 0.7); w *= w;
    e = max(e, q); D = min(D, -q * R); cla += w * mix(r.z, 1.0, smoothstep(0.0, 0.80, u) * 0.75); bajo += w * h; fu += w * b.w; sw += w; }
  cla /= sw; bajo /= sw; fu = clamp(fu / sw, 0.0, 1.0); return e;
}
float dens(vec3 p, float fino, float e, float fu, float al) {
  if (e < -0.62) return 0.0; vec3 q = (p - vec3(uW.x * 0.17, 1.0, uW.y * 0.17) * uT * 6.5) * 0.0185;
  vec4 n0 = texture(tR, q * 0.47 + vec3(0.0, uT * 0.006, uT * 0.010)); q += (n0.rgr - 0.5) * vec3(0.10, 0.07, 0.10);
  float ro = 1.0 - fu, ba = smoothstep(34.0, 0.0, al), op = mix(0.30, 1.0, fu) * smoothstep(-5.0, 2.0 + 30.0 * ro, al), d = e - ro * 0.25 + ((n0.b - 0.5) * 0.75 + (n0.g - 0.5) * 0.35) * (1.0 + 1.3 * ro), b = texture(tR, q).b; d += (b - 0.5) * 1.05 * (1.0 + 0.9 * ro); if (fino > 0.5) { if (d < -0.42 - 0.4 * ba || d > 0.9 + 0.3 * ba) return clamp(d * 5.0, 0.0, 1.0) * op; vec4 g = texture(tR, q * 2.7 + 0.31); d += (g.b - 0.5) * (0.50 + 0.75 * ba) + (g.a - 0.5) * (0.24 + 0.36 * ba); }
  return clamp(d * 5.0, 0.0, 1.0) * op;
}
void main() {
  vec4 w = uInv * vec4(vN, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam), iv = 1.0 / (rd + vec3(1e-5)), A = (uB0 - uCam) * iv, B = (uB1 - uCam) * iv, mi = min(A, B), ma = max(A, B);
  float ta = max(max(mi.x, mi.y), max(mi.z, 3.0)), tb = min(ma.x, min(ma.y, ma.z)); oC = oZ = vec4(0.0); if (ta >= tb || uNH == 0) return;
  float t = ta + 0.25 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), Tr = 1.0, Z = 0.0, vac = 1.0; vec3 C = vec3(0.0); float cosf = dot(rd, uFw);
  for (int i = 0; i < 72; i++) {
    if (t > tb || Tr < 0.03) break;
    vec3 p = uCam + rd * t; float D, cla, bajo, fu, e = forma(p, D, cla, bajo, fu), d = dens(p, 1.0, e, fu, bajo), dt = (0.75 + 0.009 * t) * (d < 0.6 ? 0.62 : 1.15);
    if (d < 0.01) { t += clamp(D * 0.55 - 1.5, 0.6 + 0.009 * t, 24.0); vac = 1.0; continue; } if (vac > 0.5) { vac = 0.0; if (d > 0.35 && i > 0) { t -= 0.5 * (0.6 + 0.009 * t); continue; } }
    float D2, c2, b2, b3, u1, u2, e1 = forma(p + uSol * 2.2, D2, c2, b2, u1), e2 = forma(p + uSol * 7.5, D2, c2, b3, u2), od = dens(p + uSol * 2.2, 1.0, e1, u1, b2) * 1.5 + dens(p + uSol * 7.5, 0.0, e2, u2, b3) * 2.1;
    float sol = 0.86 * exp(-od * 1.15) + 0.14 * exp(-od * 0.25), amb = 0.30 + 0.70 * exp(-max(e, 0.0) * 2.6);
    vec3 alb = mix(vec3(0.060, 0.047, 0.038), vec3(0.25, 0.190, 0.145), smoothstep(0.0, 0.5, cla)); alb = mix(alb, vec3(0.350, 0.305, 0.258), smoothstep(0.40, 1.0, cla));
    vec3 L = alb * (uSolC * sol * 0.318 + uCieC * amb) + uGloC * exp(-max(bajo, 0.0) / 4.5) * fu * fu * (0.25 + 0.75 * (1.0 - d)) * smoothstep(0.9, 0.0, e);
    float a = (1.0 - exp(-d * dt * 0.42)) * smoothstep(3.0, 9.0, t); C += Tr * a * L; Z += Tr * a * t * cosf; Tr *= 1.0 - a; t += dt;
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
// ---- pavesas: pos y radio · dirección en pantalla la da su velocidad · x: edad, y: brillo, z: azar
const PV = /* glsl */`attribute vec4 iP, iQ, iR; uniform float uAlto; varying vec2 vQ; varying vec4 vR;
void main() { vec4 mv = viewMatrix * vec4(iP.xyz, 1.0), m2 = viewMatrix * vec4(iP.xyz + iQ.xyz * 0.02, 1.0); float dc = max(0.05, -mv.z), px = projectionMatrix[1][1] / dc * uAlto * 0.5, rp = iP.w * px, k = uAlto / 1920.0, rad = iP.w * clamp(rp, 1.15 * k, 7.0 * k) / rp;
  vec2 d = m2.xy / max(0.05, -m2.z) - mv.xy / dc; float l = length(d); d = l > 1e-6 ? d / l : vec2(0.0, 1.0); vec2 q = position.xy * 2.0; vQ = q; q *= vec2(iQ.w, 0.72); mv.xy += (d * q.x + vec2(-d.y, d.x) * q.y) * rad; vR = iR; vR.y *= smoothstep(4.0, 7.0, dc); gl_Position = projectionMatrix * mv; }`;
const PF = /* glsl */`varying vec2 vQ; varying vec4 vR; void main() { float l = length(vQ), g = atan(vQ.y, vQ.x), a = (1.0 - smoothstep(0.62, 0.95, l + 0.10 * sin(g * 3.0 + vR.z * 11.0))) * vR.y; if (a < 0.012) discard;
  vec3 c = mix(vec3(1.0, 0.74, 0.30), vec3(0.95, 0.33, 0.04), smoothstep(0.05, 0.7, vR.x)); c = mix(c, vec3(0.10, 0.075, 0.065), smoothstep(0.80, 0.95, vR.x)); gl_FragColor = vec4(mix(mix(vec3(1.0, 0.92, 0.66), c, smoothstep(0.0, 0.4, l)), c * vec3(0.8, 0.45, 0.3), smoothstep(0.5, 0.95, l)) * a, a); }`;

// luz del fuego sobre lo demás: 8 luces (los focos agrupados por cercanía), con parpadeo
export const luzGLSL = /* glsl */`
uniform vec4 uFuP[8]; uniform float uFuI[8];
vec3 luzFuego(vec3 w, vec3 n) { float s = 0.0, hay = step(0.01, dot(n, n));
  for (int i = 0; i < 8; i++) { if (uFuI[i] < 0.001) continue; vec3 d = uFuP[i].xyz - w; d.y -= clamp(d.y, -uFuP[i].w, uFuP[i].w) * 0.7; float q = dot(d, d) + 3.0; s += uFuI[i] / q * mix(0.6, max(0.0, dot(n, d) * inversesqrt(q)) * 0.9 + 0.1, hay); }
  return vec3(1.0, 0.40, 0.095) * s; }
`;

export async function makeFuego(THREE, R, { renderer, E, scene, resHumo = [450, 800], maxFichas = 260 }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(); G.name = 'fuego'; scene.add(G);
  const J = await (await fetch(AQUI + 'libro.json')).json(), N = J.n, [tA, tB] = await Promise.all([libro(THREE, 'libro_a.webp', 960, 960, N, 1), libro(THREE, 'libro_b.webp', 240, 240, N, 4)]), tR = ruido3(THREE);
  const PREM = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const cw = V(0, 0, 0), cf = V(0, 0, -1), _s = new THREE.Vector2(), uRes = { value: new THREE.Vector2() };
  const RT = new THREE.WebGLRenderTarget(resHumo[0], resHumo[1], { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });

  // ---------------------------------------------------------------- llamas
  const g = new THREE.InstancedBufferGeometry(), p0 = new THREE.PlaneGeometry(1, 1, 4, 8), A = {}; g.index = p0.index; g.setAttribute('position', p0.getAttribute('position'));
  for (const n of ['iB', 'iE', 'iV', 'iT', 'iC']) { A[n] = new Float32Array(maxFichas * 4); g.setAttribute(n, new THREE.InstancedBufferAttribute(A[n], 4).setUsage(THREE.DynamicDrawUsage)); }
  const per = []; for (const [iz, de] of J.contorno) for (let i = 0; i < 9; i++) per.push(new THREE.Vector2(iz[i], de[i]));
  const uL = { tA: { value: tA }, tB: { value: tB }, tR: { value: tR }, tH: { value: RT.textures[0] }, tHz: { value: RT.textures[1] }, uRes, uF: { value: 0 }, uN: { value: N }, uCam: { value: cw }, uPer: { value: per } };
  const ML = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uL, vertexShader: LV, fragmentShader: LF, side: THREE.DoubleSide, ...PREM })); ML.frustumCulled = false; ML.renderOrder = 15; G.add(ML);
  const L = []; let vx = 0, vz = 0;
  const ficha = (x, y, z, h, w, tipo, s, k, tono, hol, vu, rit) => { L.push({ x, y, z, h, w, tipo, s, k, tono, hol, vu, rit, d: (x - cw.x) * cf.x + (y + h * 0.35 - cw.y) * cf.y + (z - cw.z) * cf.z }); };
  function llamas(t, e) {
    L.length = 0; const W = e.viento || [2.6, 0, -1.2]; vx = W[0]; vz = W[2];
    (e.focos || []).forEach(o => {
      const k = cl(o.k ?? 1); if (k < 0.02) return; const s = (o.fase || 0) * 3.713 + 0.37, r = j => rnd(s * 7.31 + j * 1.93 + 11.7), tipo = o.tipo || 'copa';
      const lat = 1 + 0.10 * Math.sin(t * TAU * 0.45 + r(1) * TAU) + 0.05 * Math.sin(t * TAU * 1.27 + r(2) * TAU), q = 0.08 + 0.92 * Math.pow(k, 0.75), H = o.alto * lat * q;
      if (tipo === 'copa') {
        // tres fichas a 120°: siempre hay llama detrás, dentro y delante del árbol
        const a0 = r(3) * TAU, an = o.ancho * (0.45 + 0.55 * k);
        for (let j = 0; j < 3; j++) { const a = a0 + j * TAU / 3 + (r(4 + j) - 0.5) * 0.7, rr = an * [0.10, 0.34, 0.40][j], h = H * [1.10, 0.80, 0.60][j] * mx(0.92, 1.08, r(8 + j)), w = Math.max(h * 0.40, Math.min(h * 0.66, an * [1.55, 1.25, 1.15][j]));
          ficha(o.x + Math.cos(a) * rr, o.y - 0.035 * h - 0.2, o.z + Math.sin(a) * rr, h, w, Math.floor(r(11 + j) * 2.999), s + j * 5.17, k, mx(0.72, 1.12, r(14 + j)), [0.95, 0.55, 0.25][j], 0.045, 2.6 / Math.sqrt(Math.max(4, o.alto)) * mx(0.88, 1.12, r(17 + j))); }
      } else { const m = tipo === 'llamita', n = m ? 1 : 2; for (let j = 0; j < n; j++) { const h = H * (j ? 1.0 : 1.5), w = Math.max(h * 0.8, o.ancho * (j ? 1.0 : 1.25)); ficha(o.x + (j ? (r(5) - 0.5) * o.ancho * 0.5 : 0), o.y - 0.06 * h, o.z + (j ? 0.35 + 0.5 * r(6) : 0), h, w, 3, s + j * 3.3, k, mx(0.85, 1.12, r(14 + j)), m ? 0 : 0.18, 0.05, 1.35 / Math.sqrt(Math.max(0.8, o.alto)) * mx(0.88, 1.12, r(17 + j))); } }
    });
    L.sort((a, b) => b.d - a.d); const n = Math.min(maxFichas, L.length), S = L.length - n;
    for (let i = 0; i < n; i++) { const l = L[i + S], o = i * 4, r = j => rnd(l.s * 3.17 + j * 2.71); A.iB[o] = l.x; A.iB[o + 1] = l.y; A.iB[o + 2] = l.z; A.iB[o + 3] = r(1) * N; A.iE[o] = vx * l.h * 0.012; A.iE[o + 1] = l.h; A.iE[o + 2] = vz * l.h * 0.012; A.iE[o + 3] = l.w; A.iV[o] = vx * l.h * l.vu; A.iV[o + 1] = 0; A.iV[o + 2] = vz * l.h * l.vu; A.iV[o + 3] = l.h;
      A.iT[o] = l.tipo; A.iT[o + 1] = r(2) < 0.5 ? -1 : 1; A.iT[o + 2] = l.rit; A.iT[o + 3] = r(3); A.iC[o] = l.k; A.iC[o + 1] = l.tono; A.iC[o + 2] = l.hol; A.iC[o + 3] = 1; }
    g.instanceCount = n; ML.visible = n > 0; for (const q in A) g.attributes[q].needsUpdate = true; uL.uF.value = t * 24;
  }

  // ---------------------------------------------------------------- humo
  const hS = new THREE.Scene(), hC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), v4 = () => Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 1)), solC = E.sol.color.clone().multiplyScalar(E.sol.intensity);
  const uH = { tR: { value: tR }, uInv: { value: new THREE.Matrix4() }, uCam: { value: cw }, uFw: { value: cf }, uSol: { value: E.dir.clone().normalize() }, uSolC: { value: solC }, uCieC: { value: new THREE.Color(0.40, 0.46, 0.55) }, uGloC: { value: new THREE.Color(1.0, 0.30, 0.055).multiplyScalar(0.42) }, uB0: { value: V(0, 0, 0) }, uB1: { value: V(0, 0, 0) }, uHb: { value: v4() }, uHr: { value: v4() }, uW: { value: new THREE.Vector2() }, uNH: { value: 0 }, uT: { value: 0 }, uY0: { value: 0 } };
  hS.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uH, vertexShader: HV, fragmentShader: HF, depthTest: false, depthWrite: false, toneMapped: false }))); hS.children[0].frustumCulled = false;
  const uC = { tH: { value: RT.textures[0] }, tHz: { value: RT.textures[1] }, uRes, uTx: { value: new THREE.Vector2(...resHumo) }, uPr: { value: null } }, MC = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: uC, vertexShader: CV, fragmentShader: CF, ...PREM, toneMapped: true })); MC.frustumCulled = false; MC.renderOrder = 11; G.add(MC);
  function humo(t, e, cam) {
    const H = (e.humo || []).filter(h => h.k > 0.02).slice(0, 6), n = H.length, a = uH.uB0.value.set(1e9, 1e9, 1e9), b = uH.uB1.value.set(-1e9, -1e9, -1e9); uH.uNH.value = n; uH.uT.value = t; uH.uW.value.set(vx, vz); let y0 = 0;
    H.forEach((h, i) => { uH.uHb.value[i].set(h.x, h.y, h.z, cl(h.k)); uH.uHr.value[i].set(h.alto, h.radio, h.claro ?? 0.22, 0); y0 += h.y / n; const T = h.alto * 1.15; for (let q = 0; q <= 5; q++) { const Hq = T * q / 5, rq = (h.radio * 0.62 + 0.21 * Hq) * 1.72, ax = h.x + vx * (Hq * 0.115 + Hq * Hq * 0.00085), az = h.z + vz * (Hq * 0.115 + Hq * Hq * 0.00085); a.x = Math.min(a.x, ax - rq); b.x = Math.max(b.x, ax + rq); a.z = Math.min(a.z, az - rq); b.z = Math.max(b.z, az + rq); }      // la caja coge hasta donde llega el ruido (1,72 radios): sin cortes rectos
      a.y = Math.min(a.y, h.y - 4); b.y = Math.max(b.y, h.y + T); }); uH.uY0.value = y0;
    MC.visible = n > 0; uC.uPr.value = cam.projectionMatrix; uH.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    const o = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(RT); renderer.render(hS, hC); renderer.setRenderTarget(o); renderer.autoClear = ac;
  }

  // ---------------------------------------------------------------- pavesas: cada una nace en un foco, sube con el calor y se va con el viento
  const NP = 420, pg = new THREE.InstancedBufferGeometry(), pp = new THREE.PlaneGeometry(1, 1), B = {}; pg.index = pp.index; pg.setAttribute('position', pp.getAttribute('position')); for (const n of ['iP', 'iQ', 'iR']) { B[n] = new Float32Array(NP * 4); pg.setAttribute(n, new THREE.InstancedBufferAttribute(B[n], 4).setUsage(THREE.DynamicDrawUsage)); }
  const uP = { uAlto: { value: 1920 } }, MP = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: uP, vertexShader: PV, fragmentShader: PF, side: THREE.DoubleSide, ...PREM })); MP.frustumCulled = false; MP.renderOrder = 18; G.add(MP);
  function pavesas(t, e) {
    const F = (e.focos || []), np = cl(e.pavesas ?? 1) * NP; let n = 0; if (F.length) for (let i = 0; i < NP; i++) {
      if (i >= np) break; const Lf = mx(1.6, 4.2, rnd(i * 1.7)), tt = t + rnd(i * 2.3 + 5) * Lf * 7, c = Math.floor(tt / Lf), a = tt - c * Lf, r = j => rnd(i * 5.3 + c * 17.7 + j * 3.7 + 0.5), o = F[Math.floor(r(1) * F.length)], k = o.k ?? 1; if (k < 0.12) continue; const u = a / Lf;
      const an = r(2) * TAU, ra = o.ancho * 0.45 * Math.sqrt(r(3)), y0 = o.alto * k * mx(0.25, 0.95, r(4)), vy = mx(2.5, 9.5, r(5) * r(5)) * Math.sqrt(Math.max(0.15, o.alto / 20)), g1 = (1 - Math.exp(-0.7 * a)) / 0.7, wa = a - (1 - Math.exp(-0.9 * a)) / 0.9;
      const f = mx(1.3, 2.7, r(6)), ph = r(7) * TAU, am = 0.5 * Math.min(1, a), x = o.x + Math.cos(an) * (ra + 1.3 * a * r(8)) + vx * 1.5 * wa + am * Math.sin(a * f * 2 + ph), z = o.z + Math.sin(an) * (ra + 1.3 * a * r(8)) + vz * 1.5 * wa + am * Math.cos(a * f * 1.7 + ph * 2), y = o.y + y0 + vy * g1 - 0.22 * a * a;
      const q = n++ * 4; B.iP[q] = x; B.iP[q + 1] = y; B.iP[q + 2] = z; B.iP[q + 3] = mx(0.022, 0.085, Math.pow(r(9), 4)); B.iQ[q] = vx * 1.5 * (1 - Math.exp(-0.9 * a)) + am * f * 2 * Math.cos(a * f * 2 + ph); B.iQ[q + 1] = vy * Math.exp(-0.7 * a) - 0.44 * a; B.iQ[q + 2] = vz * 1.5 * (1 - Math.exp(-0.9 * a)); B.iQ[q + 3] = mx(1.15, 2.0, r(10));
      B.iR[q] = u; B.iR[q + 1] = sm(0, 0.05, u) * (1 - sm(0.8, 1, u)) * (0.75 + 0.25 * Math.sin(a * (12 + 9 * r(11)) + ph)); B.iR[q + 2] = r(12) * 7; B.iR[q + 3] = 0; }
    pg.instanceCount = n; MP.visible = n > 0; for (const q in B) pg.attributes[q].needsUpdate = true; uP.uAlto.value = _s.y;
  }

  // ---------------------------------------------------------------- luz: los focos se agrupan alrededor de 8 centros (los más separados entre sí: no dependen de la fuerza, así que no saltan)
  const luzU = { uFuP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uFuI: { value: new Float32Array(8) } };
  function luces(t, e) {
    const F = (e.focos || []).filter(o => o.tipo !== 'llamita' && o.g !== 'l'), C = [], I = luzU.uFuI.value, P = luzU.uFuP.value; I.fill(0); if (!F.length) return; const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2, D = F.map(() => 1e18); let j = 0;
    for (let c = 0; c < Math.min(8, F.length); c++) { C.push(F[j]); let m = -1; F.forEach((o, i) => { D[i] = Math.min(D[i], d2(o, C[c])); if (D[i] > m) { m = D[i]; j = i; } }); }
    const S = C.map(() => [0, 0, 0, 0, 0]); for (const o of F) { let b = 0, m = 1e18; C.forEach((c, i) => { const d = d2(o, c); if (d < m) { m = d; b = i; } }); const w = Math.max(1e-4, (o.k ?? 1)) * Math.pow(o.alto, 1.5) * Math.sqrt(o.ancho), s = S[b]; s[0] += w * o.x; s[1] += w * (o.y + o.alto * 0.45); s[2] += w * o.z; s[3] += w; s[4] = Math.max(s[4], o.alto * 0.45 * (o.k ?? 1)); }
    S.forEach((s, i) => { P[i].set(s[0] / s[3], s[1] / s[3], s[2] / s[3], s[4]); I[i] = 0.055 * s[3] * (1 + 0.10 * Math.sin(TAU * 1.9 * t + i * 2.1) + 0.08 * Math.sin(TAU * 4.3 * t + i * 4.7) + 0.05 * Math.sin(TAU * 7.7 * t + i * 1.3)); });
  }
  function set(t, e, cam) {
    cw.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(cf); renderer.getDrawingBufferSize(_s); uRes.value.copy(_s);
    llamas(t, e); humo(t, e, cam); pavesas(t, e); luces(t, e);
  }
  return { G, set, luzGLSL, luzU, partes: { llamas: ML, humo: MC, pavesas: MP }, uH, uL, RT };
}
