// FUEGO.JS — los dos fuegos de «Faltan tres piezas» y cómo se apagan: el PISO (por la ventana) y el CONTENEDOR (r170, de día, sin postproceso).
//   const F = await makeFuegos(THREE, R, { scene, renderer, E, ventana, contenedor, viento, alero });   F.set(t, cam, e);   // F.G ya va en scene
//   e = { kV, kC (intensidad 0–1), vapV, vapC (vapor 0–1), quemado (0–1), reloj (s; por defecto t), mojado (0–1; por defecto quemado·(1 − k)) }
// · LLAMAS: libro de fotogramas de tres simulaciones de fluidos propias (fuego_boca*.webp: dos ventanas y una boca de contenedor). Entre cuadro y cuadro se sigue la
//   velocidad del gas: sin fantasmas a cualquier ritmo. Cada tarjeta va con otra fase, otro ancho y, algunas, en espejo: no hay dos iguales.
// · HUMO y VAPOR: volúmenes recorridos con rayos en un pase aparte (solo en su trozo de pantalla) y compuestos por delante de la fachada, respetando la profundidad.
// · alero: altura (m) hasta la que hay fachada detrás del humo; por encima, el humo se va hacia atrás. Con viento.x > 0 se va a la derecha.
// Todo es función pura de t y de e. Pintado: hollín 1–2, humo 10–12, hilos 13, llamas 14–16, pavesas y gotas 18, vapor 24–25.
// Base: projects/bomberados_pavoreal/web/fuego.js (libros, ruidos, columna) y projects/bomberados_racor/web/fuego_casa.js (el hueco en la fachada).
const AQUI = new URL('.', import.meta.url).href, TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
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
  vec3 p = iB.xyz + r * x * iE.w + iE.xyz * y + iV.xyz * y * y; p.z -= iV.w * (1.0 - smoothstep(0.25, 0.95, y * h));      // iV.w: cuánto nace por dentro del hueco
  vP = vec2(x * iT.y, y); vT = vec4(iT.x, iB.w, iT.z, iT.w); vC = iC; vD = vec3(iE.w, h, iV.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
// tarjetas de llama. tipo: 0 y 1, ventana; 2, contenedor. vC = fuerza, tono, hollín de las puntas, claridad del hollín
const LF = /* glsl */`
uniform sampler3D tL, tV, tR; uniform float uF, uN; uniform vec2 uTx;
varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
${TINTE}
void main() {
  float x = vP.x, y = vP.y, tipo = floor(vT.x + 0.5), fr = vT.y + uF * vT.z, tt = uF * vT.z / 24.0; vec4 cj = vec4(tipo / 3.0, 0.0, 1.0 / 3.0, 1.0);
  vec2 m = vP * vD.xy; vec3 q = vec3(m.x * 0.62 + vT.w * 7.3, m.y * 0.22 - tt * 1.05, tt * 0.21 + vT.w * 3.1); vec4 n1 = texture(tR, q) - 0.5;
  vec2 p = vec2(x + 0.5, y) + (n1.rg * 0.036 + n1.ab * 0.016) * (0.05 + y) * vec2(1.0, 0.8);
  vec2 uv = cj.xy + vec2(p.x, clamp(p.y, 0.0, 1.0)) * cj.zw, lo = cj.xy + 0.75 / uTx, hi = cj.xy + cj.zw - 0.75 / uTx;
  float f0 = floor(fr), f = fr - f0, z0 = (f0 + 0.5) / uN, z1 = (f0 + 1.5) / uN;
  vec2 v = (texture(tV, vec3(clamp(uv, lo, hi), z0)).rg - 0.502) * 64.0 / uTx;
  float o = 0.45 + 0.5 * y;                                    // media exposición: lo que se mueve deprisa (las puntas) sale algo más blando
  vec2 h = 0.5 * (mix(texture(tL, vec3(clamp(uv - v * (f + o), lo, hi), z0)).rg, texture(tL, vec3(clamp(uv + v * (1.0 - f - o), lo, hi), z1)).rg, f) + mix(texture(tL, vec3(clamp(uv - v * (f - o), lo, hi), z0)).rg, texture(tL, vec3(clamp(uv + v * (1.0 - f + o), lo, hi), z1)).rg, f));
  if (h.r < 0.03 && h.g * vC.z < 0.02) discard;
  vec4 n2 = texture(tR, vec3(q.x * 2.1 + h.r * 0.10, q.y * 1.7 + h.r * 0.08, q.z * 1.9 + 0.37)) - 0.5;
  float lad = smoothstep(0.5, 0.42, abs(x) + n1.r * 0.07);
  // al perder fuerza se rompe: se vacía por las puntas y a corros
  float Y = h.r * 1.4 - 0.4 - (1.0 - lad) * 1.1 - (1.0 - vC.x) * (0.50 + 1.5 * y + 1.2 * max(0.0, n1.b + 0.1)) - smoothstep(0.80, 1.0, y + n1.g * 0.18) * 0.75;
  float hb = n1.g * 0.62 + n2.r * 0.85; Y += hb * mix(0.10, 0.26, y);
  float eb = clamp(vD.y / 3.0, 0.22, 1.0); vec4 n4 = texture(tR, vec3(m.x * 0.85 / eb + vT.w * 5.1, m.y * 0.35 / eb - tt * 0.7, tt * 0.25 + vT.w)) - 0.5; float ba = smoothstep(0.0, 0.42, m.y / eb - 0.16 - (n4.b * 1.3 + n4.r * 1.0 + n2.r * 0.4) + 0.25 * vC.w - 4.5 * smoothstep(0.20, 0.46, abs(x)) * smoothstep(0.4, 0.8, eb)); Y -= (1.0 - ba) * 0.30;      // la base, rota con ruido: naranja y rojo mientras se desvanece
  float a = smoothstep(-0.08, mix(0.16, 0.38, y), Y) * ba * mix(0.80, 1.0, smoothstep(0.02, 0.30, Y));
  float c = clamp(0.10 + Y * mix(0.52, 0.86, vC.y) - 0.16 * y + (hb * 0.55 + n2.g * 0.34) * smoothstep(-0.05, 0.45, Y), 0.0, 1.0);
  vec3 col = tinte(c, vC.y);
  // hollín: borbotones oscuros en las puntas, con la luz del fuego por debajo
  float s = 0.0, luz = 0.5; if (h.g * vC.z * vC.x > 0.01) { vec4 n3 = texture(tR, vec3(m.x * 0.17 + vT.w * 3.7, m.y * 0.17 - tt * 0.45, vT.w * 5.3 + tt * 0.08)) - 0.5; float bo = smoothstep(0.30, 0.08, abs(x) + n3.r * 0.22) * smoothstep(1.0, 0.60, y + n3.g * 0.40) * smoothstep(0.16, 0.50, y); s = smoothstep(0.18, 0.85, h.g * 1.05 * bo + (n3.b * 1.25 + n3.a * 0.45) * bo) * vC.z * vC.x; luz = clamp(0.45 + n3.b * 1.0 + n3.a * 0.7, 0.0, 1.0); }
  vec3 ho = mix(vec3(0.040, 0.034, 0.031), vec3(0.130, 0.112, 0.100), luz) + vec3(0.42, 0.115, 0.012) * smoothstep(-0.45, 0.05, Y);
  float al = a + s * (1.0 - a); if (al < 0.008) discard;
  gl_FragColor = vec4(col * a + ho * s * (1.0 - a), al * mix(1.0, mix(0.42, 0.90, smoothstep(0.0, 0.45, Y)), vC.w * ba));      // vC.w: las de delante suman luz sin dibujar un borde oscuro sobre las de detrás
}`;
const HV = /* glsl */`varying vec2 vN; void main() { vN = position.xy * 2.0; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;

// una columna (humo o vapor): eje que nace en uB, sale hacia fuera, se inclina con el viento y, por encima del alero, se va hacia atrás
const HF = /* glsl */`
uniform sampler3D tR; uniform mat4 uInv; uniform vec3 uCam, uSol, uSolC, uCieC, uB, uAlb, uGloC, uLo, uHi; uniform vec2 uW, uAb, uIn; uniform float uT, uDen, uSal, uAlero, uAtras, uAlto, uRom, uVel, uEsc, uSem, uMuro, uDur, uGlH, uAp, uCon, uDes; varying vec2 vN;
float forma(vec3 p, out float H) {
  float h = p.y - uB.y; H = max(h, 0.0); float s = uSal * (1.0 - exp(-H * 1.1)), at = max(0.0, p.y - uAlero);
  vec2 c = vec2(uB.x + uIn.x * H + uIn.y * H * H, uB.z + s + 0.05 * H - uAtras * at * at / (at + 2.5)), w = uW + uAb * H + uAp * (1.0 - exp(-H * 1.1));
  return 1.0 - length((p.xz - c) / w) - 1.1 * smoothstep(0.35, -0.6, h) - 0.45 * smoothstep(0.55, 1.0, H / uAlto);
}
float dens(vec3 p, float fino, out float e, out float H) {
  if (p.z < 0.03 && p.y < uAlero && uMuro > 0.5) { e = -1.0; H = 0.0; return 0.0; }
  e = forma(p, H); if (e < -0.75) return 0.0;
  vec3 q = vec3(p.x - uIn.x * H, p.y - uT * uVel, p.z) * uEsc + uSem; float g2 = smoothstep(1.5, 7.0, H), pared = uMuro > 0.5 && p.y < uAlero ? smoothstep(0.75, 0.05, p.z) : 0.0;
  vec4 n0 = texture(tR, q * 0.42 + vec3(0.0, uT * 0.02, uT * 0.03)); q += (n0.rgr - 0.5) * vec3(0.11, 0.08, 0.11);
  float b = mix(texture(tR, q).b, texture(tR, q * 0.55).b, g2 * 0.7), g = fino > 0.5 ? texture(tR, q * 2.7 + 0.31).b * 0.65 + texture(tR, q * 5.9 + 0.7).a * 0.35 : 0.5;
  e -= 1.0 * smoothstep(1.1, 0.0, H + (n0.r - 0.5) * 2.2);                                                                     // nace deshilachado, a distinta altura en cada sitio
  float d = e - uDes + (b - 0.5) * 0.95 * uCon + (n0.b - 0.5) * 0.85 + (n0.g - 0.5) * (0.30 + uRom) + (g - 0.5) * (0.55 + 0.3 * uRom) - uRom * 0.55 - pared * 0.75;                  // contra la pared se deshace: sin corte
  float ab = 1.0 - smoothstep(0.08, 1.0, H / uAlto); return clamp(d * uDur * mix(0.45, 1.0, ab), 0.0, 1.0) * ab * ab * sqrt(ab);                  // al subir se abre y se aclara poco a poco, hasta nada
}
void main() {
  vec4 w = uInv * vec4(vN, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam), iv = 1.0 / rd, a0 = (uLo - uCam) * iv, a1 = (uHi - uCam) * iv, mi = min(a0, a1), ma = max(a0, a1);
  float ta = max(max(mi.x, mi.y), max(mi.z, 0.05)), tb = min(ma.x, min(ma.y, ma.z)); gl_FragColor = vec4(0.0); if (tb <= ta) return;
  float t = ta, Tr = 1.0; vec3 C = vec3(0.0); t += fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 0.17; float az = fract(52.9829189 * fract(dot(gl_FragCoord.yx, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 64; i++) {
    if (t > tb || Tr < 0.02) break;
    vec3 p = uCam + rd * t; float e, H, d = dens(p, 1.0, e, H), W = uW.y + uAb.y * H + uAp * (1.0 - exp(-H * 1.1));
    if (d < 0.004) { t += clamp(-(e + 0.42) * W * 0.9, (0.16 + 0.02 * H) * (0.75 + 0.5 * fract(az + float(i) * 0.618034)), 3.0); continue; }
    float e2, h2, s1 = dens(p + uSol * 0.28 * (1.0 + 0.12 * H), 1.0, e2, h2), s2 = dens(p + uSol * 1.0 * (1.0 + 0.12 * H), 0.0, e2, h2), od = (s1 * 1.5 + s2 * 2.6) * 0.78, dt = (mix(0.17, 0.13, step(1.1, uCon)) + 0.035 * H) * mix(1.0, 0.70 + 0.60 * fract(az + float(i) * 0.618034), uCon > 1.1 ? 1.0 : 0.35);
    float sol = 0.80 * exp(-od) + 0.20 * exp(-od * 0.22), amb = 0.30 + 0.70 * exp(-max(e, 0.0) * 2.4);
    vec3 L = uAlb * mix(vec3(0.55), mix(vec3(1.0), vec3(2.3, 2.15, 2.0), uAp > 0.0 || uCon < 1.1 ? smoothstep(0.15, 0.7, H / uAlto) : 0.0), smoothstep(0.3, 5.0, H)) * (uSolC * sol * 0.318 + uCieC * amb) + uGloC * exp(-H * uGlH) * smoothstep(0.0, 0.8, e);
    float a = 1.0 - exp(-d * dt * uDen / (1.0 + 0.10 * H)); C += Tr * a * L; Tr *= 1.0 - a; t += dt;
  }
  gl_FragColor = vec4(C, 1.0 - Tr);
}`;
// se compone en pantalla, justo en su caja (sin bordes de plano desde ningún lado), con la profundidad de un plano que mira a la cámara por el eje de la columna o, si va pegada a la fachada, la de un plano paralelo a ella
const CV = /* glsl */`uniform vec4 uCaja; void main() { gl_Position = vec4(mix(uCaja.xy, uCaja.zw, position.xy + 0.5) * 2.0 - 1.0, 0.0, 1.0); }`;
const CF = /* glsl */`uniform sampler2D tH; uniform vec2 uRes; uniform vec4 uCaja; uniform mat4 uInv, uVP; uniform vec3 uCam, uEje, uPl;
void main() { vec2 q = gl_FragCoord.xy / uRes; if (q.x < uCaja.x || q.y < uCaja.y || q.x > uCaja.z || q.y > uCaja.w) discard; vec2 px = 0.8 / vec2(textureSize(tH, 0)); vec4 v = 0.25 * (texture2D(tH, q + px) + texture2D(tH, q - px) + texture2D(tH, q + vec2(px.x, -px.y)) + texture2D(tH, q + vec2(-px.x, px.y)));      // quita la trama del muestreo
  if (v.a < 0.004) discard;
  vec4 w = uInv * vec4(q * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam); vec2 n = normalize(uEje.xz - uCam.xz + 1e-4); float te = (length(uEje.xz - uCam.xz) - uPl.x) / max(0.02, dot(rd.xz, n));
  if (uPl.z > 0.5) { float tz = (uPl.y - uCam.z) / min(rd.z, -1e-4); te = min(te + 2.0, tz > 0.0 ? tz : 1e5); }
  vec4 k = uVP * vec4(uCam + rd * max(te, 0.1), 1.0); gl_FragDepth = clamp(k.z / k.w * 0.5 + 0.5, 0.0, 0.99999);
  gl_FragColor = vec4(v.rgb / v.a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * v.a, v.a); }`;
// hollín en la fachada: lengua negra por encima del dintel, halo a los lados y, al apagarse, churretes de agua por debajo del alféizar
const SV = /* glsl */`varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SF = /* glsl */`uniform sampler3D tR; uniform vec2 uH; uniform float uQ, uMo, uK, uT; varying vec2 vQ;
void main() {
  vec2 a = uH * 0.5; if (abs(vQ.x) < a.x && abs(vQ.y) < a.y) discard; vec4 n = texture(tR, vec3(vQ * 0.16, 0.3)) - 0.5, m = texture(tR, vec3(vQ.x * 0.55, vQ.y * 0.24, 0.7)) - 0.5, g = texture(tR, vec3(vQ * 0.7, 0.13)) - 0.5;
  float h = vQ.y - a.y, H = max(h, 0.0), top = 5.0 * uQ + 0.4, px = fwidth(vQ.y), fi = smoothstep(0.03, 0.008, px); vec4 r = texture(tR, vec3(vQ * 2.4, 0.41)) - 0.5, l = texture(tR, vec3(vQ.x * 1.3 - vQ.y * 0.10, vQ.y * 0.16, 0.2)) - 0.5;
  // un abanico que nace en el tercio de arriba de las jambas y se abre hacia arriba; e, metros hacia dentro del borde
  float e = a.x + 0.04 + 0.10 * smoothstep(-0.7, 0.0, h) + 0.34 * H - 0.045 * H * H - abs(vQ.x - 0.12 * H) + (n.r * 0.50 + g.r * 0.16) * (0.20 + min(H, 1.6)) + l.r * 0.22 * min(1.0, H);
  float arr = smoothstep(-0.16 - 0.22 * H, 0.28 + 0.30 * H, e) * smoothstep(-0.62, 0.02, h + g.g * 0.30 + n.g * 0.2) * pow(smoothstep(top, 0.1, H + m.g * 0.9 + n.g * 1.4 + l.g * 1.0), 0.8);
  float gra = (r.r * 0.9 + r.a * 0.9) * fi, des = smoothstep(0.34, 0.42, texture(tR, vec3(vQ.x * 0.5, vQ.y * 0.37, 0.77)).r - 0.5 + 0.40 * r.r + 0.2 * r.g) * step(0.02, h);      // grano del revoco y algún desconchado
  float ho = clamp(arr * 1.12 + gra * 0.7 * arr * (1.0 - arr), 0.0, 0.97) * uQ * (1.0 - 0.28 * des) * (0.95 + 0.10 * gra);
  // churretes: seis, cada uno con su ancho, su largo y su ondulación, casi todos desde los extremos del vierteaguas
  float b = -vQ.y - a.y - 0.04, ch = 0.0; if (b > 0.0 && uMo > 0.01) for (int i = 0; i < 6; i++) { float k = float(i), r1 = fract(sin(k * 12.99 + 4.1) * 4375.5), r2 = fract(sin(k * 7.23 + 1.7) * 7919.3), x0 = i < 2 ? -a.x + 0.02 + 0.13 * k + 0.06 * r1 : i < 5 ? a.x - 0.03 - 0.11 * (k - 2.0) - 0.07 * r1 : 0.25 * a.x, la = (i == 1 || i == 3 ? 2.0 : 0.9) * (0.55 + 0.7 * r2), an = mix(0.022, 0.085, r2 * r2 * 0.5 + r1 * 0.5) * mix(1.0, 0.25, clamp(b / la, 0.0, 1.0));
    float x = vQ.x - x0 - 0.035 * sin(b * (2.0 + 2.0 * r2) + k * 2.0) * min(1.0, b) - 0.02 * g.r; ch = max(ch, smoothstep(an * 1.6, an * 0.3, abs(x) + 0.010 * r.g * fi) * smoothstep(la, la * 0.35, b + n.b * 0.3) * (0.24 + 0.22 * r2 + 0.5 * m.r)); } ch *= uMo;
  float al = max(ho, ch); if (al < 0.006) discard; vec3 c = mix(vec3(0.060, 0.050, 0.042), vec3(0.013, 0.012, 0.0115), smoothstep(0.3, 0.95, al)); if (ch > ho) c = vec3(0.105, 0.094, 0.082);
  c += vec3(0.70, 0.20, 0.03) * uK * exp(-H * 0.7) * arr * (0.10 + 0.16 * texture(tR, vec3(vQ * 0.25, uT * 1.3)).r);
  gl_FragColor = vec4(c, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// la habitación por dentro: paredes negras y un resplandor que se mueve, más vivo arriba y al fondo
const IF = /* glsl */`uniform sampler3D tR; uniform float uK, uT, uVa; uniform vec3 uH, uCaL; varying vec3 vQ;
void main() { vec3 hu = uCaL + (vQ - uCaL) * (uCaL.z / max(0.001, uCaL.z - vQ.z)); if (abs(hu.x) > uH.x * 0.5 + 0.02 || abs(hu.y) > uH.y * 0.5 + 0.02) discard;      // solo lo que se ve por el hueco
  vec4 n = texture(tR, vec3(vQ.x * 0.22, vQ.y * 0.20 - uT * 0.55, vQ.z * 0.22 + uT * 0.12)), m = texture(tR, vec3(vQ.x * 0.55, vQ.y * 0.45 - uT * 1.1, vQ.z * 0.5 + 0.4)); float y = vQ.y / uH.y, f = -vQ.z / uH.z;
  float g = clamp(0.30 + 0.9 * y + (n.r - 0.5) * 1.5 + (m.g - 0.5) * 0.8 + 0.25 * f, 0.0, 1.25) * uK; vec3 c = vec3(0.012, 0.010, 0.009) * (0.6 + 0.9 * m.b) + mix(vec3(0.50, 0.07, 0.004), vec3(1.0, 0.44, 0.05), smoothstep(0.25, 1.0, g)) * g * g; c = mix(c, vec3(0.55), uVa * 0.55 * n.b);
  gl_FragColor = vec4(c, 1.0); }`;
const IV = /* glsl */`varying vec3 vQ; void main() { vQ = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// el suelo alrededor del contenedor: quemado, plástico derretido y, después, charco
const UF = /* glsl */`uniform sampler3D tR; uniform vec2 uH; uniform float uQ, uMo; varying vec2 vQ;
void main() { vec4 n = texture(tR, vec3(vQ * 0.30, 0.2)) - 0.5, g = texture(tR, vec3(vQ * 1.1, 0.6)) - 0.5; float d = length(max(abs(vQ) - uH * 0.42, 0.0)), a = smoothstep(0.85, 0.0, d + n.r * 0.8 + g.r * 0.30) * 0.88 * uQ, w = smoothstep(1.7, 0.9, d + n.g * 1.6 + g.g * 0.2) * 0.45 * uMo; float al = max(a, w); if (al < 0.006) discard;
  float dc = length((vQ - vec2(uH.x * 0.24, -uH.y * 0.55)) * vec2(0.85, 1.35)) + n.g * 0.42 + g.g * 0.13 + g.b * 0.05, ch = smoothstep(0.50, 0.44, dc) * uQ, bo = smoothstep(0.36, 0.46, dc) * ch;      // plástico derretido: negro verdoso, con el canto algo más vivo
  vec3 c = mix(mix(vec3(0.050, 0.046, 0.042), vec3(0.016, 0.015, 0.015), a), vec3(0.0135, 0.0150, 0.0135) * (1.0 + 1.4 * g.r) + vec3(0.030, 0.032, 0.033) * bo * smoothstep(-0.05, 0.25, g.a), ch);
  gl_FragColor = vec4(c, max(al, ch * 0.96));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const WF = /* glsl */`
uniform sampler3D tL, tR; uniform float uF, uN; varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
void main() {
  float x = vP.x / mix(0.62, 1.0, smoothstep(0.0, 0.8, vP.y)), y = vP.y, tt = uF * vT.z / 24.0; if (abs(x) > 0.5) discard; vec4 n = texture(tR, vec3(x * 0.5 + vT.w * 7.0, y * 0.9 - tt * 0.14, vT.w * 3.0 + tt * 0.03)) - 0.5;
  vec2 p = vec2(x + 0.5, y) + n.rg * 0.16 * (0.15 + y); float h = texture(tL, vec3(clamp(p, vec2(0.01), vec2(0.99, 0.985)), (vT.y + uF * vT.z + 0.5) / uN)).r;
  float a = smoothstep(0.0, 0.85, h) * (0.75 + n.b * 0.9) * vC.x * smoothstep(0.0, 0.26, y + n.r * 0.10) * smoothstep(1.0, 0.45, y + n.g * 0.4) * smoothstep(0.5, 0.26, abs(x) + n.a * 0.10); if (a < 0.006) discard;
  vec3 c = mix(vec3(0.44, 0.43, 0.42), vec3(0.86, 0.85, 0.83), clamp(0.62 + n.b * 0.9 - x * 0.35, 0.0, 1.0)) * vC.y; gl_FragColor = vec4(c * a, a);
}`;
// pavesas y gotas, calculadas en la CPU: iP, sitio y radio (m); iQ, edad 0–1 (−1: gota de agua), giro (vueltas), opacidad y cuánto se alarga
const KV = /* glsl */`attribute vec4 iP, iQ; uniform float uAlto; varying vec2 vQ; varying vec4 vC; void main() { vec4 mv = viewMatrix * vec4(iP.xyz, 1.0); float px = projectionMatrix[1][1] / max(0.05, -mv.z) * uAlto * 0.5, k = uAlto / 1920.0, r = clamp(iP.w * px, 0.9 * k, 5.0 * k) / px; vQ = position.xy * 2.0; float g = iQ.y * 6.283; vec2 q = vQ * vec2(iQ.w, 0.66); mv.xy += vec2(q.x * cos(g) - q.y * sin(g), q.x * sin(g) + q.y * cos(g)) * r; vC = vec4(iQ.x < 0.0 ? vec3(0.66, 0.70, 0.74) : mix(vec3(1.0, 0.76, 0.32), vec3(0.96, 0.33, 0.04), iQ.x), iQ.z); gl_Position = projectionMatrix * mv; }`;
const KF = /* glsl */`varying vec2 vQ; varying vec4 vC; void main() { float a = (1.0 - smoothstep(0.55, 1.0, length(vQ))) * vC.a; if (a < 0.012) discard; gl_FragColor = vec4(vC.rgb * a, a); }`;
// materiales quemables (marco, persiana, contenedor): color, suciedad, chamuscado con ruido 3D en metros y brillo de mojado
function quemable(THREE, tR, U, o) {
  const m = new THREE.MeshStandardMaterial({ color: o.color, envMapIntensity: 0.75, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide }); if (o.vertex) m.vertexColors = true;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tR3: { value: tR }, uQm: U.q, uMj: U.mo, uKk: U.k, uTq: U.t });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aQ; varying float vAQ; varying vec3 vPq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAQ = aQ; vPq = (modelMatrix * vec4(position, 1.0)).xyz;');
    if (o.roto) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vAQ * uQm > 0.5 && texture(tR3, vPq * 1.25 + 0.11).b + 0.5 * texture(tR3, vPq * 3.0).r > 1.32 - 0.22 * smoothstep(0.9, 1.1, vAQ)) discard;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler3D tR3; uniform float uQm, uMj, uKk, uTq; varying float vAQ; varying vec3 vPq; float gQ, gR;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec4 a = texture(tR3, vPq * 0.55) - 0.5, b = texture(tR3, vPq * 2.3 + 0.3) - 0.5, e = texture(tR3, vec3(vPq.x * 2.1, vPq.y * 0.30, vPq.z * 2.1)) - 0.5;
          gQ = smoothstep(0.30, 0.72, vAQ * (0.25 + 0.85 * uQm) + a.r * 0.42 + b.r * 0.16 + e.r * 0.30) * smoothstep(0.0, 0.12, uQm); gR = b.b;
          diffuseColor.rgb *= 1.0 + 0.22 * a.g + 0.16 * b.g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.17, 0.13), clamp(0.16 + 0.55 * e.g + 0.3 * b.a, 0.0, 0.42) * ${(o.polvo ?? 1).toFixed(2)});      // polvo y churretes
          vec3 tostado = mix(diffuseColor.rgb * vec3(0.52, 0.42, 0.30), ${o.negro ? "vec3(0.0085, 0.0080, 0.0076)" : "vec3(0.030, 0.0285, 0.027)"} * (1.0 + 1.1 * b.b + 0.7 * a.b), smoothstep(0.25, 0.75, gQ)); diffuseColor.rgb = mix(diffuseColor.rgb, tostado, smoothstep(0.0, 0.35, gQ)); diffuseColor.rgb *= 1.0 - 0.30 * uMj; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, clamp(0.66 + 0.55 * gR, 0.45, 0.88), gQ); roughnessFactor = mix(roughnessFactor, ${o.negro ? '0.72' : '0.46'} + 0.25 * abs(gR), uMj * 0.75);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float am = ${(o.bulto ?? 0.10).toFixed(3)} * (0.15 + gQ); vec3 g3 = texture(tR3, vPq * 3.1).rgb - texture(tR3, vPq * 3.1 + 0.03).gbr; normal = normalize(normal + (g3 - dot(g3, normal) * normal) * am * 3.0); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float br = smoothstep(0.62, 0.95, gQ) * smoothstep(0.56, 0.86, texture(tR3, vPq * 1.6 + vec3(0.0, -uTq * 0.10, 0.0)).r + 0.12 * vAQ) * uKk; totalEmissiveRadiance += vec3(1.0, 0.20, 0.018) * br * ${(o.brasa ?? 0.5).toFixed(2)}; }`); };
  m.customProgramCacheKey = () => 'quemable' + (o.polvo ?? 1) + '_' + (o.bulto ?? 0.1) + '_' + (o.brasa ?? 0.5) + (o.roto ? 'r' : '') + (o.negro ? 'n' : ''); return m;
}

const LW = 768, LH_ = 384;                                     // un cuadro del libro: tres simulaciones, una al lado de otra
export async function makeFuegos(THREE, R, { scene, renderer, E, ventana, contenedor, viento, alero = 20, muro = true } = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), W = { x: 1.5, y: 11.2, z: 0, w: 2.4, h: 1.6, ...(ventana || {}) }, C = { x: -2.6, y: 0, z: 4.6, w: 1.4, h: 1.2, f: 1.1, giro: 0.12, ...(contenedor || {}) }, vi = viento || { x: 1, y: 0, z: -0.5 }, wx = cl(vi.x ?? 1, -2.5, 2.5);
  const G = new THREE.Group(); G.name = 'fuegos'; scene.add(G);
  const [tL, tV, tH] = await Promise.all([libro(THREE, 'fuego_boca.webp', LW, LH_, 64, 8), libro(THREE, 'fuego_boca_v.webp', LW / 4, LH_ / 4, 64, 8), libro(THREE, 'fuego_hilo.webp', 80, 240, 96, 12, 1)]);
  const tR = ruido3(THREE), PREM = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const solC = E ? E.sol.color.clone().multiplyScalar(E.sol.intensity) : V(3, 2.9, 2.7), dirS = (E ? E.dir.clone() : V(-0.4, 0.75, 0.5)).normalize(), cw = V(0, 0, 0), cf = V(0, 0, -1), cu = V(0, 1, 0), cr = V(1, 0, 0), _s = new THREE.Vector2();
  const UV = { q: { value: 1 }, mo: { value: 0 }, k: { value: 1 }, t: { value: 0 } }, UC = { q: { value: 1 }, mo: { value: 0 }, k: { value: 1 }, t: { value: 0 } };
  const malla = (g, m, p, sombra = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = sombra; p.add(o); return o; };

  // ================================================================ EL PISO: habitación, mocheta, marco y persiana
  const GV = new THREE.Group(); GV.position.set(W.x, W.y, W.z); G.add(GV);
  const uI = { tR: { value: tR }, uK: { value: 1 }, uT: { value: 0 }, uVa: { value: 0 }, uH: { value: V(W.w, W.h, 3) }, uCaL: { value: V(0, 0, 1) } };
  { const g = new THREE.BoxGeometry(W.w + 1.4, W.h + 1.2, 3).translate(0, -0.35, -1.80), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uI, vertexShader: IV, fragmentShader: IF, side: THREE.BackSide, toneMapped: false })); GV.add(m); }
  const conQ = (g, f) => { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = f(p.getX(i), p.getY(i), p.getZ(i)); g.setAttribute('aQ', new THREE.BufferAttribute(a, 1)); return g; };
  const caja = (w, h, d, x, y, z, seg = 1) => new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w * 8 * seg)), Math.max(1, Math.round(h * 8 * seg)), 1).translate(x, y, z);
  const mYeso = quemable(THREE, tR, UV, { color: 0xb9ad9c, rough: 0.95, bulto: 0.03, brasa: 0 }), mAlu = quemable(THREE, tR, UV, { color: 0xcfcdc6, rough: 0.55, bulto: 0.03, brasa: 0.0 }), mLama = quemable(THREE, tR, UV, { color: 0xcfc6b2, rough: 0.6, bulto: 0.03, brasa: 0.0, side: THREE.DoubleSide });
  { const a = W.w / 2, b = W.h / 2, qa = (x, y) => 0.52 + 0.42 * (y / b * 0.5 + 0.5) + 0.05;                                   // más negro arriba
    for (const [w, h, x, y] of [[0.05, W.h, -a + 0.025, 0], [0.05, W.h, a - 0.025, 0], [W.w - 0.1, 0.05, 0, b - 0.025], [W.w - 0.1, 0.05, 0, -b + 0.025]]) malla(conQ(caja(w, h, 0.27, x, y, -0.139), qa), mYeso, GV);
    malla(conQ(new THREE.BoxGeometry(W.w + 0.16, 0.05, 0.16, 20, 1, 1).translate(0, -b - 0.018, 0.075), () => 0.62), mYeso, GV);                                    // el vierteaguas
    const mar = (p, w, h, e, g = 0.055) => { for (const [ww, hh, x, y] of [[e, h, -w / 2 + e / 2, 0], [e, h, w / 2 - e / 2, 0], [w - 2 * e, e, 0, h / 2 - e / 2], [w - 2 * e, e, 0, -h / 2 + e / 2]]) malla(conQ(caja(ww, hh, g, x, y, 0), (x, y) => p.userData.q(x, y)), mAlu, p); };
    const m0 = new THREE.Group(); m0.userData.q = qa; m0.position.set(0, 0, -0.17); GV.add(m0); mar(m0, W.w - 0.10, W.h - 0.10, 0.05, 0.06);
    const h1 = new THREE.Group(); h1.userData.q = (x, y) => 0.60 + 0.35 * (y / b * 0.5 + 0.5); h1.position.set(a - 0.40, -b + 0.60, -0.06); h1.rotation.set(-0.10, -0.55, -0.22); GV.add(h1); mar(h1, 0.62, 1.10, 0.045, 0.04);        // una hoja desencajada, sin cristal
    // la persiana: lamas arriba, vencidas hacia la izquierda y derretidas; las últimas cuelgan
    for (let j = 0; j < 9; j++) { const n = 30, w = W.w - 0.14 - (j > 6 ? 0.9 * (j - 6) : 0), g = new THREE.BoxGeometry(w, 0.046, 0.012, n, 1, 1), p = g.attributes.position, cx = j > 6 ? -0.40 * (j - 6) : 0, r = q => rnd(j * 7.3 + q * 2.1);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = (x + cx) / (W.w * 0.5), ca = j / 8, com = Math.pow(cl(0.5 - 0.5 * u), 1.6) * 0.55 * ca + 0.07 * ca * Math.sin(u * 5.0 + j * 0.35) + 0.018 * Math.sin(u * 13 + j * 1.9) * ca + 0.10 * ca * Math.exp(-((u - 0.45) ** 2) * 14); p.setXYZ(i, x + cx, b - 0.09 - j * 0.050 + p.getY(i) * (1 + 0.4 * ca * Math.sin(u * 9 + j)) - com, -0.095 + p.getZ(i) + 0.05 * ca * Math.sin(u * 3.1 + 1) + 0.03 * ca * Math.sin(u * 8 + j)); }
      g.computeVertexNormals(); malla(conQ(g, (x, y) => 0.70 + 0.22 * r(1) + 0.1 * Math.sin(x * 4)), mLama, GV); } }
  // hollín
  const uS = { tR: { value: tR }, uH: { value: new THREE.Vector2(W.w, W.h) }, uQ: { value: 1 }, uMo: { value: 0 }, uK: { value: 1 }, uT: { value: 0 } };
  { const g = new THREE.PlaneGeometry(W.w + 5.0, W.h + 8.6).translate(0.3, 1.0, 0), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uS, vertexShader: SV, fragmentShader: SF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.position.z = 0.012; m.renderOrder = 1; GV.add(m); }

  // ================================================================ EL CONTENEDOR: cuatro ruedas, 1.100 litros; el borde se derrite con «quemado»
  const GC = new THREE.Group(); GC.position.set(C.x, C.y, C.z); GC.rotation.y = C.giro || 0; G.add(GC);
  const mV = quemable(THREE, tR, UC, { color: 0x1d4a2b, rough: 0.52, bulto: 0.10, brasa: 0.0, side: THREE.DoubleSide }), mTapa = quemable(THREE, tR, UC, { color: 0x1d4a2b, rough: 0.52, bulto: 0.065, brasa: 0.0, side: THREE.DoubleSide, roto: true, negro: true }), mNeg = quemable(THREE, tR, UC, { color: 0x1b1c1d, rough: 0.7, bulto: 0.05, brasa: 0 }), mMet = quemable(THREE, tR, UC, { color: 0x8b8d8c, rough: 0.45, metal: 0.8, bulto: 0.04, brasa: 0 });
  const y0 = 0.22, y1 = C.h * 0.86, HB = y1 - y0, NP = 176, NA = 44, DEF = [];
  // punto del cuerpo: s (0–1 alrededor, 0 = centro del frente), v (0–1 de abajo arriba), dentro (la pared de dentro)
  const planta = (s, v, dentro) => { const w = C.w * mx(0.80, 0.965, v) / 2 - dentro, f = C.f * mx(0.72, 0.94, v) / 2 - dentro, a = s * TAU, r = 0.11, c = Math.sin(a), d = Math.cos(a), n = 7, k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(d), n), -1 / n); return [c * k * w, d * k * f, c, d, k]; };
  const bul = (s, c, n) => { const d = (((s - c + 0.5) % 1) + 1) % 1 - 0.5; return Math.exp(-d * d * n); }, cae = s => { const a = s * TAU; return cl(0.05 + 0.40 * bul(s, 0.09, 160) + 0.22 * bul(s, 0.83, 260) + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11), 0, 0.5); };      // cuánto se derrite el borde en cada sitio
  function cuerpo(dentro) {
    const g = new THREE.BufferGeometry(), n = (NP + 1) * (NA + 1), P = new Float32Array(n * 3), A = new Float32Array(n), ix = []; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(A, 1));
    for (let j = 0; j < NA; j++) for (let i = 0; i < NP; i++) { const a = j * (NP + 1) + i, b = a + NP + 1; dentro ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(ix);
    const pon = q => { for (let j = 0; j <= NA; j++) for (let i = 0; i <= NP; i++) { const s = i / NP, v = j / NA, o = j * (NP + 1) + i; let [x, z, c, d, k] = planta(s, v, dentro ? 0.022 : 0);
        const cara = Math.max(Math.abs(c), Math.abs(d)) * k, plano = sm(1.02, 1.0, k * Math.max(Math.abs(c), Math.abs(d)) > 0.9 ? 1 : 1.05), lat = Math.abs(d) > Math.abs(c) ? x : z; let y = y0 + HB * v, sal = 0;
        if (!dentro) { const nerv = sm(0.35, 0.75, Math.cos(lat * TAU / 0.17)) * sm(0.10, 0.16, v) * sm(0.80, 0.74, v); sal = 0.016 * nerv * plano + 0.030 * sm(0.90, 0.915, v) + 0.012 * sm(0.835, 0.845, v) * sm(0.875, 0.865, v); }      // nervios, moldura y reborde
        const qu = q * cae(s), blan = sm(0.30, 1.0, v), arruga = Math.sin(s * TAU * 23 + 3 * Math.sin(v * 7)) * 0.5 + Math.sin(s * TAU * 41 + v * 9) * 0.3;
        y -= qu * HB * 1.05 * Math.pow(blan, 1.25); sal += qu * blan * (0.16 * Math.sin(Math.min(1, v * 1.1) * 3.0) + 0.03 * arruga) + q * 0.006 * arruga * blan;                      // se escurre: baja y se abomba hacia fuera
        P[o * 3] = x + c * sal; P[o * 3 + 1] = y; P[o * 3 + 2] = z + d * sal; A[o] = dentro ? 0.95 : cl(0.10 + 0.72 * Math.pow(v, 1.5) + 1.15 * cae(s) * v); }
      g.attributes.position.needsUpdate = g.attributes.aQ.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
    DEF.push(pon); return malla(g, mV, GC);
  }
  cuerpo(false); cuerpo(true);
  malla(conQ(new THREE.BoxGeometry(C.w * 0.80, 0.03, C.f * 0.72, 6, 1, 6).translate(0, y0 + 0.012, 0), () => 0.1), mV, GC);
  { // la tapa: abierta hacia atrás, vencida y derretida por el centro
    const nx = 60, ny = 40, g = new THREE.BoxGeometry(C.w * 0.99, C.f * 0.96, 0.035, nx, ny, 1), B = Float32Array.from(g.attributes.position.array), p = g.attributes.position; conQ(g, (x, y) => { const v = y / C.f + 0.5; return 0.92 + 0.22 * sm(0.55, 0.85, v) - 0.55 * sm(0.80, 0.0, v) * sm(0.36, 0.5, Math.abs(x / C.w)); });
    const pon = q => { for (let i = 0; i < p.count; i++) { const x = B[i * 3], y = B[i * 3 + 1] + C.f * 0.48, z = B[i * 3 + 2], u = x / C.w, v = y / C.f, ab = 0.16 + q * (0.14 + 0.34 * v * v * (0.8 + 0.5 * Math.sin(u * 4 + 1))), L = y * (1 - 0.22 * q * v), comba = 0.05 * (1 - 4 * u * u);     // ab: cuánto se echa hacia atrás
        const hu = q * v * (0.24 * Math.exp(-((u - 0.12) ** 2) * 30) + 0.10 * Math.exp(-((u + 0.36) ** 2) * 90) + 0.34 * sm(0.16, 0.5, u) + 0.035 * Math.sin(u * 17 + 2) + 0.025 * Math.sin(u * 37)), arr = q * (0.012 * Math.sin(u * 46 + 4 * Math.sin(v * 9)) + 0.010 * Math.sin(v * 38 + 5 * Math.sin(u * 11)) + 0.03 * v * Math.sin(u * 13 + v * 6)); const cy = Math.cos(ab * 1.15), sy = Math.sin(ab * 1.15);
        p.setXYZ(i, x * (1 - 0.10 * q * v), y1 - 0.09 + (L - hu) * cy + (z + comba + arr) * sy * 0.4, -C.f * 0.47 - 0.03 - L * sy + (z + comba + arr) * cy); } p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }; DEF.push(pon); malla(g, mTapa, GC); }
  { // goterones: nacen anchos y pegados al borde ya derretido, se afinan y acaban en una gota redonda; van en corros y no hay dos iguales
    const PF = [[0, 0], [0.03, 1.5], [0.10, 1.15], [0.24, 0.62], [0.42, 0.40], [0.60, 0.36], [0.74, 0.46], [0.84, 0.70], [0.91, 0.80], [0.965, 0.60], [1, 0]], NL = 26, NR = 10;
    for (let i = 0; i < 13; i++) { const r = q => rnd(i * 5.9 + q * 3.3 + 7), s = i < 7 ? 0.085 + (i - 3) * 0.021 + (r(1) - 0.5) * 0.016 : i < 11 ? 0.83 + (i - 8.5) * 0.026 + (r(1) - 0.5) * 0.014 : 0.30 + 0.33 * (i - 11), la = mx(0.045, 0.30, r(2) ** 2) * (i > 10 ? 0.35 : 1), gr = mx(0.011, 0.024, r(3)) * (0.75 + la * 1.2), w0 = mx(0.86, 0.95, r(4));
      const g = new THREE.LatheGeometry(PF.map(p => new THREE.Vector2(p[1], -p[0])), NR), p = g.attributes.position, B = Float32Array.from(p.array); conQ(g, () => 0.92); const m = malla(g, mV, GC);
      DEF.push(q => { m.visible = q > 0.12; const [x, z, c, d] = planta(s, w0, 0), qu = q * cae(s), bl = sm(0.3, 1, w0), y = y0 + HB * w0 - qu * HB * 1.05 * Math.pow(bl, 1.25), sal = qu * bl * 0.16 * Math.sin(Math.min(1, w0 * 1.1) * 3.0) + 0.014, L = la * q, e = Math.hypot(c, d) || 1;
        for (let j = 0; j < p.count; j++) { const h = -B[j * 3 + 1], hy = h > 0.74 ? L - (1 - h) / 0.26 * Math.min(L * 0.4, gr * 2.2) : h / 0.74 * (L - Math.min(L * 0.4, gr * 2.2)), ond = gr * 0.35 * Math.sin(h * 5 + i), sa = sal - 0.10 * hy + gr * 0.3; p.setXYZ(j, x + c * sa + B[j * 3] * gr + ond * d / e, y - hy, z + d * sa + B[j * 3 + 2] * gr - ond * c / e); }
        p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }); } }
  { // ruedas, ejes, asas y bandas reflectantes
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = new THREE.Group(); g.position.set(sx * C.w * 0.33, 0, sz * C.f * 0.27); g.rotation.y = sx * 0.5 + sz * 0.3; GC.add(g); malla(conQ(new THREE.TorusGeometry(0.072, 0.028, 12, 26).rotateY(Math.PI / 2).translate(0, 0.1, 0), () => 0.25), mNeg, g); malla(conQ(new THREE.CylinderGeometry(0.066, 0.066, 0.036, 22).rotateZ(Math.PI / 2).translate(0, 0.1, 0), () => 0.1), mMet, g);
      for (const x of [-0.040, 0.040]) malla(conQ(new THREE.BoxGeometry(0.005, 0.14, 0.05).translate(x, 0.145, -0.012), () => 0.1), mMet, g); malla(conQ(new THREE.BoxGeometry(0.11, 0.012, 0.10).translate(0, 0.219, -0.01), () => 0.1), mMet, g); }
    for (const sx of [-1, 1]) malla(conQ(new THREE.CylinderGeometry(0.021, 0.021, 0.10, 16).rotateZ(Math.PI / 2).translate(sx * (C.w * 0.475 + 0.035), y0 + HB * 0.66, 0), () => 0.55), mMet, GC);
    const k = document.createElement('canvas'); k.width = 64; k.height = 256; const x = k.getContext('2d'); x.fillStyle = '#d9d6cd'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#b3201a'; for (let i = -2; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 48); x.lineTo(64, i * 48 - 40); x.lineTo(64, i * 48 - 16); x.lineTo(0, i * 48 + 24); x.fill(); } for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(40,34,26,${0.05 + 0.25 * rnd(i)})`; x.fillRect(rnd(i * 1.7) * 64, rnd(i * 2.3) * 256, 1 + 5 * rnd(i * 3.1), 1 + 12 * rnd(i * 4.3)); }
    const tx = new THREE.CanvasTexture(k); tx.colorSpace = THREE.SRGBColorSpace; const mB = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5 }), vb = 0.30; for (const sx of [-1, 1]) { const [, z] = planta(0, vb, 0), m = malla(new THREE.BoxGeometry(0.07, 0.27, 0.003), mB, GC, false); m.receiveShadow = true; m.position.set(sx * C.w * 0.325, y0 + HB * vb, z + 0.019); m.rotation.x = 0.17; } }
  // lo que hay dentro: bolsas hechas brasa
  { const g = new THREE.PlaneGeometry(C.w * 0.88, C.f * 0.80, 40, 30).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, y0 + HB * 0.60 + 0.07 * Math.sin(x * 9 + 1) * Math.cos(z * 8) + 0.05 * Math.sin(x * 17 + z * 13) + 0.02 * Math.sin(x * 41 + z * 29)); } g.computeVertexNormals(); conQ(g, () => 1.0); malla(g, quemable(THREE, tR, UC, { color: 0x2a2826, rough: 0.8, bulto: 0.06, brasa: 2.6, negro: true }), GC); }
  const uF = { tR: { value: tR }, uH: { value: new THREE.Vector2(C.w, C.f) }, uQ: { value: 1 }, uMo: { value: 0 } };
  { const g = new THREE.PlaneGeometry(C.w + 4, C.f + 4), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uF, vertexShader: SV, fragmentShader: UF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.008; m.renderOrder = 1; GC.add(m); }
  let qPuesto = -1; const deforma = q => { q = Math.round(q * 200) / 200; if (q === qPuesto) return; qPuesto = q; for (const f of DEF) f(q); };

  // ================================================================ LLAMAS e hilos: tarjetas
  function tarjetas(max, orden, hilo) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, 1, 28), A = {}; g.index = p.index; g.setAttribute('position', p.getAttribute('position'));
    for (const n of ['iB', 'iE', 'iV', 'iT', 'iC']) { A[n] = new Float32Array(max * 4); g.setAttribute(n, new THREE.InstancedBufferAttribute(A[n], 4).setUsage(THREE.DynamicDrawUsage)); } g.instanceCount = 0;
    const u = { tL: { value: hilo ? tH : tL }, tV: { value: tV }, tR: { value: tR }, uF: { value: 0 }, uN: { value: hilo ? 96 : 64 }, uCam: { value: cw }, uTx: { value: new THREE.Vector2(LW, LH_) } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: LV, fragmentShader: hilo ? WF : LF, side: THREE.DoubleSide, ...PREM })); m.frustumCulled = false; m.renderOrder = orden; G.add(m);
    return { m, pinta(L, f) { const n = Math.min(max, L.length); u.uF.value = f;
      for (let i = 0; i < n; i++) { const l = L[i], o = i * 4; A.iB.set([l.x, l.y, l.z, l.fase], o); A.iE.set([l.ex || 0, l.h, l.ez || 0, l.w], o); A.iV.set([l.vx || 0, l.vy || 0, l.vz || 0, l.den || 0], o); A.iT.set([l.tipo || 0, l.esp, l.rit, l.sem], o); A.iC.set([l.k, l.tono, l.hol || 0, l.adi || 0], o); }
      g.instanceCount = n; m.visible = n > 0; for (const q in A) g.attributes[q].needsUpdate = true; } };
  }
  const FV = [], FD = [], FC = [], b0 = W.y - W.h / 2, kw = W.w / 2.4;                  // la ventana por fuera, por dentro, y el contenedor
  const pon = (L, o) => { const i = FV.length * 3 + FD.length * 5 + FC.length * 7 + (L === FC ? 90 : L === FD ? 40 : 0), r = j => rnd(i * 7.31 + j * 1.93 + 11.7); L.push({ fase: r(1) * 64, esp: r(2) < 0.5 ? -1 : 1, sem: r(3), f1: mx(0.5, 1.1, r(4)), p1: r(5) * TAU, hol: 0, tono: 1, th: 0, ...o, rit: (o.rit || 1.0) * Math.sqrt(6 / Math.max(1.0, o.h)) * mx(0.92, 1.08, r(7)) }); };
  // [dx, y sobre el alféizar, z, alto, ancho, tipo, cuánto sale, tono, hollín, umbral]
  for (const [dx, y, z, h, w, tipo, sale, tono, hol, th] of [[0.02, 0.16, 0.05, 6.3, 4.0, 0, 0.60, 1.02, 0.55, 0.05], [-0.20, 0.34, 0.09, 5.2, 3.4, 1, 0.95, 1.12, 0.25, 0.20], [0.42, 0.05, 0.11, 4.8, 2.2, 1, 1.05, 1.14, 0.0, 0.30], [-0.66, 0.24, 0.12, 3.9, 1.75, 2, 1.05, 1.10, 0.0, 0.35], [0.06, 0.02, 0.14, 3.0, 3.0, 0, 0.80, 1.22, 0.0, 0.10]])
    pon(FV, { x: W.x + dx * kw, y: b0 + y * W.h / 1.6, z: W.z + z, h: h, w: w * kw, tipo, adi: FV.length ? 0.8 : 0, ez: sale * h * 0.36, vz: -sale * h * 0.345, ex: 0.02 * h, vx: 0.07 * h * wx, tono, hol, th, den: 0.44 + 0.3 * z + sale * 0.12 });
  for (let j = 0; j < 6; j++) { const r = q => rnd(j * 6.1 + q * 1.7 + 3), h = mx(2.5, 3.6, r(1)); pon(FD, { x: W.x + mx(-1.1, 1.1, (j + 0.5 * r(2)) / 5.5) * kw, y: b0 - 0.45, z: W.z - mx(0.55, 1.6, r(3)), h, w: h * mx(0.75, 1.05, r(4)), tipo: j % 3, tono: 1.08, rit: 0.9, ez: 0.14 * h, th: 0.05 * j }); }
  { const ce = Math.cos(C.giro || 0), se = Math.sin(C.giro || 0), loc = (x, z) => [C.x + x * ce + z * se, C.z - x * se + z * ce], T = [[0.0, y1 - 0.42, 0.02, 4.7, 2.75, 2, 1.04, 0.55, 0.04], [0.16, y1 - 0.42, -0.22, 4.1, 2.10, 0, 0.98, 0.45, 0.12], [-0.24, y1 - 0.40, 0.16, 3.4, 1.80, 1, 1.12, 0.15, 0.25], [0.32, y1 - 0.40, 0.24, 2.7, 1.55, 2, 1.16, 0.0, 0.30], [-0.42, y1 - 0.36, -0.10, 2.9, 1.5, 2, 1.06, 0.0, 0.34], [0.02, y1 - 0.34, 0.30, 1.7, 1.80, 0, 1.22, 0, 0.15],
      [0.34, y1 - 0.62, 0.53, 1.05, 0.62, 1, 1.06, 0, 0.42], [0.52, y1 - 0.72, 0.50, 0.80, 0.42, 2, 1.06, 0, 0.50], [-0.66, y1 - 0.45, 0.38, 0.75, 0.40, 1, 1.04, 0, 0.46], [0.30, 0.01, 0.66, 0.55, 0.42, 0, 1.06, 0, 0.44], [0.55, 0.01, 0.62, 0.42, 0.36, 2, 1.06, 0, 0.52]];      // y las lengüetas del plástico que se derrite
    for (const [dx, y, dz, h, w, tipo, tono, hol, th] of T) { const [x, z] = loc(dx, dz); pon(FC, { x, y: C.y + y, z, h, w, tipo, adi: FC.length > 1 && h > 1.2 ? 0.8 : 0, tono, hol, th, vx: 0.09 * h * wx, vz: 0.03 * h, rit: h < 1.2 ? 0.75 : 1 }); } }
  const LD = tarjetas(8, 14), LV_ = tarjetas(8, 15), LC = tarjetas(14, 16), LHI = tarjetas(12, 13, true);
  const HI = []; for (let j = 0; j < 8; j++) { const r = q => rnd(j * 8.7 + q * 2.3 + 21), ve = j < 4; HI.push({ ve, x: ve ? W.x + mx(-0.9, 0.9, r(1)) * kw : C.x + mx(-0.5, 0.5, r(1)), y: ve ? W.y + W.h * mx(0.0, 0.36, r(2)) : C.y + y1 - 0.42, z: ve ? W.z + 0.10 : C.z + mx(-0.3, 0.3, r(3)), h: mx(3.6, 5.6, r(4)), w: mx(1.0, 1.9, r(5)), fase: r(6) * 96, esp: j % 2 ? 1 : -1, rit: mx(0.7, 0.95, r(7)), sem: r(8), fz: mx(0.55, 1, r(9)) }); }

  // ================================================================ HUMO y VAPOR
  const QG = new THREE.PlaneGeometry(1, 1), esH = new THREE.Scene(), caH = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1), inv = new THREE.Matrix4(), vp = new THREE.Matrix4(), _v = new THREE.Vector4();
  function pluma(o) {
    const B = o.b, H = o.alto, xs = [0, H].flatMap(h => [B.x + (o.in[0] + o.in[1] * h) * h - ((o.w[0] + o.ab[0] * h) * 1.45 + (o.abre ?? 0) * 1.4), B.x + (o.in[0] + o.in[1] * h) * h + ((o.w[0] + o.ab[0] * h) * 1.45 + (o.abre ?? 0) * 1.4)]), at = Math.max(0, B.y + H - alero), zz = B.z + o.sale + 0.05 * H, wz = (o.w[1] + o.ab[1] * H) * 1.45 + (o.abre ?? 0) * 1.4;
    const lo = V(Math.min(...xs), B.y - 0.7, Math.max(o.muro && B.y + H <= alero ? 0.03 : -99, Math.min(B.z - o.w[1] * 1.7 - (o.abre ?? 0), zz - wz - at * o.atras))), hi = V(Math.max(...xs), B.y + H, zz + wz);
    const u = { tR: { value: tR }, uInv: { value: inv }, uCam: { value: cw }, uSol: { value: dirS }, uSolC: { value: solC }, uCieC: { value: V(0.55, 0.62, 0.72) }, uB: { value: B }, uAlb: { value: V(...o.alb) }, uGloC: { value: V(0, 0, 0) }, uLo: { value: lo }, uHi: { value: hi }, uW: { value: new THREE.Vector2(...o.w) }, uAb: { value: new THREE.Vector2(...o.ab) }, uIn: { value: new THREE.Vector2(...o.in) },
      uT: { value: 0 }, uDen: { value: 0 }, uSal: { value: o.sale }, uAlero: { value: alero }, uAtras: { value: o.atras }, uAlto: { value: H }, uRom: { value: 0 }, uVel: { value: o.vel }, uEsc: { value: o.esc }, uSem: { value: o.sem }, uMuro: { value: o.muro ? 1 : 0 }, uDur: { value: o.dur ?? 2.7 }, uGlH: { value: o.glH ?? 1.5 }, uAp: { value: o.abre ?? 0 }, uCon: { value: o.con ?? 1 }, uDes: { value: o.des ?? 0 } };
    const q = new THREE.Mesh(QG, new THREE.ShaderMaterial({ uniforms: u, vertexShader: HV, fragmentShader: HF, depthTest: false, depthWrite: false, blending: THREE.NoBlending })); q.frustumCulled = false; esH.add(q);
    const uC = { tH: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uCaja: { value: new THREE.Vector4() }, uInv: { value: inv }, uVP: { value: vp }, uCam: { value: cw }, uEje: { value: V(B.x, 0, B.z + (o.pared ? o.sale : 0)) }, uPl: { value: V(o.pared ? 0 : o.plano, B.z + o.plano, o.pared ? 1 : 0) } }, m = new THREE.Mesh(QG, new THREE.ShaderMaterial({ uniforms: uC, vertexShader: CV, fragmentShader: CF, side: THREE.DoubleSide, ...PREM, toneMapped: true })); m.frustumCulled = false; m.renderOrder = o.orden; G.add(m);
    let rt = null;
    return { u, m, y0: B.y, pinta(tau, den) {
      m.visible = false; den *= 1 - (1 - sm(2.8, 4.6, Math.hypot(cw.x - B.x, cw.z - B.z - (o.pared ? o.sale : 0)))) * sm(o.b.y + 0.5, o.b.y + 2.5, cw.y);      // si la cámara está metida dentro de esta columna, la columna no se pinta: taparía todo el cuadro
      if (den < 0.01) return; let a = 1, b = 1, c = -1, d = -1, det = false;
      for (let i = 0; i < 8; i++) { _v.set(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z, 1).applyMatrix4(vp); if (_v.w < 0.05) { det = true; break; } a = Math.min(a, _v.x / _v.w); b = Math.min(b, _v.y / _v.w); c = Math.max(c, _v.x / _v.w); d = Math.max(d, _v.y / _v.w); }
      if (det) { a = b = -1; c = d = 1; } a = Math.max(-1, a); b = Math.max(-1, b); c = Math.min(1, c); d = Math.min(1, d); if (c <= a || d <= b) return;
      const h = Math.round(cl(_s.y * 0.44, 420, 845)), w = Math.round(h * _s.x / _s.y); if (!rt) rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      const X0 = Math.floor((a * 0.5 + 0.5) * w), Y0 = Math.floor((b * 0.5 + 0.5) * h), X1 = Math.ceil((c * 0.5 + 0.5) * w), Y1 = Math.ceil((d * 0.5 + 0.5) * h); rt.scissorTest = true; rt.scissor.set(X0, Y0, X1 - X0, Y1 - Y0); uC.uCaja.value.set((X0 + (X0 ? 2 : 0)) / w, (Y0 + (Y0 ? 2 : 0)) / h, (X1 - (X1 < w ? 2 : 0)) / w, (Y1 - (Y1 < h ? 2 : 0)) / h);
      u.uT.value = tau; u.uDen.value = den; for (const e of esH.children) e.visible = e === q; const p = renderer.getRenderTarget(), ac = renderer.autoClear, sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.render(esH, caH); renderer.setRenderTarget(p); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sa;
      uC.tH.value = rt.texture; uC.uRes.value.copy(_s); m.visible = true; } };
  }
  const NEG = [0.036, 0.031, 0.028], BLA = [0.72, 0.72, 0.72];
  const P1 = pluma({ b: V(W.x + 0.12, W.y + W.h / 2 + 0.25, W.z + 0.10), w: [1.35 * kw, 0.70], ab: [0.25, 0.20], in: [0.10 * wx, 0.013 * wx], sale: 0.85, alto: 21, atras: 0.55, alb: NEG, vel: 3.4, esc: 0.17, sem: 0.13, orden: 10, plano: 0.10, pared: true, muro });
  const P2 = pluma({ b: V(C.x + 0.04, C.y + y1 + 0.75, C.z), w: [0.42, 0.40], ab: [0.17, 0.17], abre: 0.45, in: [0.03 * wx, 0.006 * wx], sale: 0.0, alto: 17, atras: 0.4, alb: NEG, vel: 3.0, esc: 0.20, sem: 0.57, orden: 11, plano: 0.0, muro });
  const VA = pluma({ b: V(W.x + 0.05, W.y - 0.35, W.z + 0.12), w: [1.35 * kw, 0.80], ab: [0.25, 0.22], in: [0.16 * wx, 0.02 * wx], sale: 1.10, alto: 9, atras: 0.5, alb: BLA, vel: 2.6, esc: 0.40, sem: 0.31, orden: 24, dur: 2.4, con: 2.1, des: 0.26, glH: 1.2, plano: 0.16, pared: true, muro });
  const VB = pluma({ b: V(C.x, C.y + y1 + 0.05, C.z), w: [0.85, 0.75], ab: [0.25, 0.25], in: [0.15 * wx, 0.02 * wx], sale: 0.1, alto: 8, atras: 0.5, alb: BLA, vel: 2.4, esc: 0.42, sem: 0.79, orden: 25, dur: 2.4, con: 2.1, des: 0.26, glH: 1.2, plano: C.f * 0.5 + 0.35, muro });

  // ================================================================ pavesas y gotas
  const KN = 420, kg = new THREE.InstancedBufferGeometry(), kP = new Float32Array(KN * 4), kQ = new Float32Array(KN * 4), uK = { uAlto: { value: 1920 } }; { const p = new THREE.PlaneGeometry(1, 1); kg.index = p.index; kg.setAttribute('position', p.getAttribute('position')); kg.setAttribute('iP', new THREE.InstancedBufferAttribute(kP, 4).setUsage(THREE.DynamicDrawUsage)); kg.setAttribute('iQ', new THREE.InstancedBufferAttribute(kQ, 4).setUsage(THREE.DynamicDrawUsage)); }
  const KM = new THREE.Mesh(kg, new THREE.ShaderMaterial({ uniforms: uK, vertexShader: KV, fragmentShader: KF, ...PREM })); KM.frustumCulled = false; KM.renderOrder = 18; G.add(KM); let kn = 0;
  const chispa = (x, y, z, r, edad, giro, al, lar) => { if (kn >= KN || al < 0.02) return; const o = kn++ * 4; kP.set([x, y, z, r], o); kQ.set([edad, giro, al, lar], o); };
  function sueltas(tau, ks, mos) {
    for (let e = 0; e < 2; e++) { const k = ks[e], N = e ? 80 : 110;
      if (k > 0.03) for (let i = 0; i < N; i++) { const L = mx(1.0, 2.6, rnd(i * 2.7 + e * 50)), tt = tau + rnd(i * 4.9 + e) * 9, c = Math.floor(tt / L), a = tt - c * L, r = j => rnd(i * 3.1 + c * 7.7 + j * 1.9 + e * 33); if (r(9) > k) continue; const x0 = e ? C.x + (r(1) - 0.5) * 1.1 : W.x + (r(1) - 0.5) * W.w * 0.9, y0_ = e ? C.y + y1 + r(3) * 1.6 : W.y + r(3) * 2.4, z0 = e ? C.z + (r(2) - 0.5) * 0.8 : W.z + 0.25 + r(2) * 0.6;
        const vx = (r(5) - 0.42) * 1.7 + 0.5 * wx, vy = mx(1.2, 4.4, r(4)), x = x0 + vx * a + 0.22 * Math.sin(a * 5 + i) * Math.min(1, a), y = y0_ + vy * a - 0.35 * a * a, dx = vx + 1.1 * Math.cos(a * 5 + i), dy = vy - 0.7 * a; chispa(x, y, z0 + (e ? (r(6) - 0.5) * 0.9 : 0.35 * r(6)) * a, mx(0.007, 0.019, r(7) ** 2), a / L, Math.atan2(dy, dx) / TAU, sm(0, 0.08, a) * (1 - sm(0.55, 1, a / L)) * 0.95, mx(1.2, 2.6, r(8))); }
      const m = mos[e]; if (m > 0.03) for (let i = 0; i < 46; i++) { const L = 0.75, tt = tau * (e ? 0.9 : 1) + rnd(i * 5.3 + e * 9) * L, c = Math.floor(tt / L), a = tt - c * L, r = j => rnd(i * 2.9 + c * 5.1 + j * 1.7 + e * 21); if (r(4) > m * 0.8) continue; const cs = Math.floor(rnd(i * 1.9 + e) * 7) / 7 + 0.05 * r(1), f = 4.6 * a * a, sx = e ? C.x + mx(-0.68, 0.68, cs) : W.x + mx(-0.56, 0.56, cs) * W.w, yy = (e ? C.y + y1 - 0.12 - 0.4 * r(2) : r(2) < 0.45 ? W.y + W.h / 2 - 0.02 : b0 - 0.05) - f; if (e && yy < C.y) continue; chispa(sx, yy, e ? C.z + C.f * 0.52 : W.z + 0.17, 0.0035 + 0.0035 * r(3), -1, 0.25, 0.42 * m * (1 - sm(0.8, 1, a / L)), 1.5 + 14 * a); } }
  }
  // ================================================================ luz: dos focos sin sombra
  const L1 = new THREE.PointLight(0xff9a4a, 0, 26, 1.8), L2 = new THREE.PointLight(0xff9a4a, 0, 22, 1.8); L1.position.set(W.x, W.y + W.h * 0.9, W.z + 1.5); L2.position.set(C.x, C.y + y1 + 1.3, C.z + 0.95); G.add(L1, L2);

  const vis = [];
  function llama(L, T, tau, k, fr) {
    vis.length = 0; if (k > 0.01) for (const l of L) { const q = sm(l.th * 0.7, l.th * 0.7 + 0.55, k); if (q < 0.03) continue; const lat = 1 + 0.07 * Math.sin(tau * l.f1 * TAU + l.p1) + 0.05 * Math.sin(tau * l.f1 * 2.7 * TAU + l.p1 * 2), e = lat * (0.42 + 0.58 * q); vis.push({ ...l, h: l.h * e, w: l.w * (0.72 + 0.28 * q), ex: (l.ex || 0) * e, ez: (l.ez || 0) * e, vx: (l.vx || 0) * e, vz: (l.vz || 0) * e, k: q, d: (l.x - cw.x) * cf.x + (l.y - cw.y) * cf.y + (l.z + (l.ez ? 0.4 : 0) - cw.z) * cf.z }); }
    vis.sort((a, b) => b.d - a.d); T.pinta(vis, fr);
  }
  function set(t, cam, e = {}) {
    const kV = cl(e.kV ?? 1), kC = cl(e.kC ?? 1), vV = cl(e.vapV ?? 0), vC = cl(e.vapC ?? 0), q = cl(e.quemado ?? 1), tau = e.reloj ?? t, fr = tau * 24, moV = cl(e.mojadoV ?? e.mojado ?? q * sm(0.75, 0.15, kV)), moC = cl(e.mojadoC ?? e.mojado ?? q * sm(0.75, 0.15, kC));
    cam.updateMatrixWorld(); cw.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(cf); renderer.getDrawingBufferSize(_s); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); inv.copy(vp).invert(); kn = 0;
    const par = (a, b) => 1 + 0.13 * Math.sin(TAU * 1.9 * tau + a) + 0.10 * Math.sin(TAU * 4.3 * tau + b) + 0.06 * Math.sin(TAU * 7.7 * tau + a * 2), pV = par(0, 1), pC = par(2, 3);
    UV.q.value = UC.q.value = q; UV.mo.value = moV; UC.mo.value = moC; UV.k.value = kV; UC.k.value = kC; UV.t.value = UC.t.value = tau; deforma(q);
    uI.uK.value = kV * mx(0.85, 1, pV - 0.5); uI.uT.value = tau; uI.uCaL.value.set(cw.x - W.x, cw.y - W.y, cw.z - W.z); uI.uVa.value = vV; uS.uQ.value = sm(0, 0.8, q); uS.uMo.value = moV; uS.uK.value = kV * pV; uS.uT.value = tau; uF.uQ.value = q; uF.uMo.value = moC;
    llama(FD, LD, tau, kV, fr); llama(FV, LV_, tau, kV, fr); llama(FC, LC, tau, kC, fr);
    vis.length = 0; for (const l of HI) { const k = q * (1 - sm(0.0, 0.45, l.ve ? kV : kC)) * (1 - 0.75 * sm(0.2, 0.8, l.ve ? vV : vC)) * l.fz * 0.95; if (k > 0.02) vis.push({ ...l, tono: l.ve ? 0.72 : 0.50, vx: 0.20 * l.h * wx, vz: l.ve ? 0.10 * l.h : -0.03 * l.h, k }); } LHI.pinta(vis, fr);
    const hum = (P, k, v, g) => { P.u.uB.value.y = P.y0 + 2.6 * (1 - sm(0.0, 0.8, k));      // al morir el fuego, el humo negro se despega y se va
      P.u.uRom.value = 0.7 * sm(0.75, 0.0, k); P.u.uGloC.value.set(1.0, 0.30, 0.050).multiplyScalar(0.30 * k * g); P.pinta(tau, 6.5 * sm(0.0, 0.55, k)); }; hum(P1, kV, vV, pV); hum(P2, kC, vC, pC);
    const vap = (P, v, k, g) => { P.u.uRom.value = 1.0 * (1 - sm(0.0, 0.85, v)); P.u.uGloC.value.set(1.0, 0.38, 0.10).multiplyScalar(0.35 * k * g); P.pinta(tau, 1.25 * sm(0.0, 0.6, v)); }; vap(VA, vV, kV, pV); vap(VB, vC, kC, pC);
    sueltas(tau, [kV, kC], [moV, moC]); kg.instanceCount = kn; KM.visible = kn > 0; kg.attributes.iP.needsUpdate = kg.attributes.iQ.needsUpdate = true; uK.uAlto.value = _s.y;
    L1.intensity = 24 * kV * pV; L2.intensity = 15 * kC * pC; L1.position.x = W.x + 0.25 * Math.sin(TAU * 1.3 * tau); L2.position.x = C.x + 0.15 * Math.sin(TAU * 1.6 * tau + 1);
  }
  return { G, set, luces: [L1, L2], contenedor: GC, habitacion: GV };
}
