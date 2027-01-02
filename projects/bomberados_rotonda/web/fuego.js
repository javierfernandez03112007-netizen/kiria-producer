// FUEGO.JS — los dos fuegos de «Faltan tres piezas» y cómo se apagan: el PISO (por dos ventanas de la misma habitación) y el CONTENEDOR (r170, de día, sin postproceso).
//   const F = await makeFuegos(THREE, R, { scene, renderer, E, ventana, ventana2, contenedor, viento, alero, muro });   F.set(t, cam, e);   // F.G ya va en scene
//   e = { kV, kC (intensidad 0–1), vapV, vapC (vapor 0–1), quemado (0–1), reloj (s; por defecto t), mojado (0–1; por defecto quemado·(1 − k)) }      kV y vapV valen para las dos ventanas
//   F = { G, set, luces: [piso, contenedor], contenedor, habitacion, habitacion2 }
// · DOS VENTANAS: ventana2 es opcional ({ x, y, z, w, h }). Lleva lo suyo: corredera con los cristales reventados, persiana descolgada de un lado, llamas con otras fases, anchos y alturas, hollín,
//   churretes, gotas y pavesas; cae un suspiro después que la primera. Sin ventana2 se pinta, píxel a píxel, la escena de una sola ventana.
// · LLAMAS: libro de fotogramas de tres simulaciones de fluidos propias (fuego_boca*.webp: dos ventanas y una boca de contenedor). Entre cuadro y cuadro se sigue la
//   velocidad del gas: sin fantasmas a cualquier ritmo. Cada tarjeta va con otra fase, otro ancho y, algunas, en espejo: no hay dos iguales. «casillas» dice qué trozos de tarjeta están vacíos: ahí no se calcula nada.
// · HUMO y VAPOR: volúmenes recorridos con rayos en un pase aparte (solo en su trozo de pantalla) y compuestos por delante de la fachada, respetando la profundidad.
//   Con dos ventanas, UNA columna nace en los dos huecos y se junta encima (DOS), y lleva dentro su vapor (VAP): un frente blanco que sube desde las bocas y echa al humo negro. La misma imagen se compone en
//   dos capas, detrás y delante de las llamas, que juntas tapan lo mismo que una sola: así las puntas se meten en el humo y el vapor las tapa. El contenedor, igual, con su columna.
// · alero: altura (m) hasta la que hay fachada detrás del humo; por encima, el humo se va hacia atrás. Con viento.x > 0 se va a la derecha.
// Todo es función pura de t y de e. Pintado: hollín 1, humo 10–11, hilos 13, llamas 14–16, pavesas y gotas 18, vapor (con dos ventanas, la capa de delante de cada columna) 24–25.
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
// qué casillas (8 × 8 px) de cada cuadro llevan llama (R) u hollín (G), contando hasta dónde las arrastra la velocidad entre dos cuadros y el temblor del dibujo.
// En las vacías (casi dos tercios de cada tarjeta) no se calcula nada: misma imagen y menos de la mitad de coste
function casillas(THREE, tL, tV) {
  const { data: L, width: w, height: h, depth: n } = tL.image, v = tV.image.data, q = 8, X = w / q, Y = h / q, LX = X / 3, M = new Uint8Array(X * Y * n * 2), A = new Uint8Array(M.length), O = new Uint8Array(M.length), U = [7, 5], vw = w / 4;
  for (let f = 0, o = 0; f < n; f++) for (let y = 0; y < h; y++) { const fila = (f * Y + (y >> 3)) * X; for (let x = 0; x < w; x++, o += 2) { const c = (fila + (x >> 3)) * 2; if (L[o] >= U[0]) M[c] = 255; if (L[o + 1] >= U[1]) M[c + 1] = 255; } }
  for (let f = 0; f < n; f++) { const f1 = (f + 1) % n; for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const c = ((f * Y + j) * X + i) * 2, i0 = Math.floor(i / LX) * LX, i1 = i0 + LX - 1; let a = 0, b = 0;
    for (let k = 0; k < 4 && !(a && b); k++) { const e = ((f * h / 4 + j * 2 + (k >> 1)) * vw + i * 2 + (k & 1)) * 2, vx = (v[e] / 255 - 0.502) * 64, vy = (v[e + 1] / 255 - 0.502) * 64, N = Math.max(2, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) * 2.9 / 6));
      for (let s = 0; s <= N; s++) { const u = -0.95 + 2.9 * s / N; for (let g = 0; g < 8; g++) { const sg = g & 4 ? 1 : -1, x = Math.floor((i * q - 0.5 + (g & 1 ? q : 0) + sg * vx * u) / q), y = Math.floor((j * q - 0.5 + (g & 2 ? q : 0) + sg * vy * u) / q), m = (((g & 4 ? f1 : f) * Y + (y < 0 ? 0 : y >= Y ? Y - 1 : y)) * X + (x < i0 ? i0 : x > i1 ? i1 : x)) * 2; a |= M[m]; b |= M[m + 1]; } } }
    A[c] = a; A[c + 1] = b; } }
  for (let f = 0; f < n; f++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const c = ((f * Y + j) * X + i) * 2; if (!A[c] && !A[c + 1]) continue; const i0 = Math.floor(i / LX) * LX, x0 = Math.max(i0, i - 1), x1 = Math.min(i0 + LX - 1, i + 1), y1 = Math.min(Y - 1, j + 2); for (let y = Math.max(0, j - 2); y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = ((f * Y + y) * X + x) * 2; O[d] |= A[c]; O[d + 1] |= A[c + 1]; } }
  const t = tex3(THREE, O, X, Y, n, THREE.RGFormat); t.minFilter = t.magFilter = THREE.NearestFilter; return t;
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
uniform sampler3D tL, tV, tR, tO; uniform float uF, uN; uniform vec2 uTx;
varying vec2 vP; varying vec4 vT, vC; varying vec3 vD;
#define T3(s, p) textureLod(s, p, 0.0)
${TINTE}
void main() {
  float x = vP.x, y = vP.y, tipo = floor(vT.x + 0.5), fr = vT.y + uF * vT.z, tt = uF * vT.z / 24.0; ivec3 to = textureSize(tO, 0); int tx = to.x / 3;
  { vec2 oc = texelFetch(tO, ivec3(int(tipo) * tx + clamp(int((x + 0.5) * float(tx)), 0, tx - 1), clamp(int(y * float(to.y)), 0, to.y - 1), int(mod(floor(fr), uN))), 0).rg; if (oc.r + oc.g * vC.z < 0.01) discard; }
  vec4 cj = vec4(tipo / 3.0, 0.0, 1.0 / 3.0, 1.0);
  vec2 m = vP * vD.xy; vec3 q = vec3(m.x * 0.62 + vT.w * 7.3, m.y * 0.22 - tt * 1.05, tt * 0.21 + vT.w * 3.1); vec4 n1 = T3(tR, q) - 0.5;
  vec2 p = vec2(x + 0.5, y) + (n1.rg * 0.036 + n1.ab * 0.016) * (0.05 + y) * vec2(1.0, 0.8);
  vec2 uv = cj.xy + vec2(p.x, clamp(p.y, 0.0, 1.0)) * cj.zw, lo = cj.xy + 0.75 / uTx, hi = cj.xy + cj.zw - 0.75 / uTx;
  float f0 = floor(fr), f = fr - f0, z0 = (f0 + 0.5) / uN, z1 = (f0 + 1.5) / uN;
  vec2 v = (T3(tV, vec3(clamp(uv, lo, hi), z0)).rg - 0.502) * 64.0 / uTx;
  float o = 0.45 + 0.5 * y;                                    // media exposición: lo que se mueve deprisa (las puntas) sale algo más blando
  vec2 h = 0.5 * (mix(T3(tL, vec3(clamp(uv - v * (f + o), lo, hi), z0)).rg, T3(tL, vec3(clamp(uv + v * (1.0 - f - o), lo, hi), z1)).rg, f) + mix(T3(tL, vec3(clamp(uv - v * (f - o), lo, hi), z0)).rg, T3(tL, vec3(clamp(uv + v * (1.0 - f + o), lo, hi), z1)).rg, f));
  if (h.r < 0.03 && h.g * vC.z < 0.02) discard;
  vec4 n2 = T3(tR, vec3(q.x * 2.1 + h.r * 0.10, q.y * 1.7 + h.r * 0.08, q.z * 1.9 + 0.37)) - 0.5;
  float lad = smoothstep(0.5, 0.42, abs(x) + n1.r * 0.07);
  // al perder fuerza se rompe: se vacía por las puntas y a corros
  float Y = h.r * 1.4 - 0.4 - (1.0 - lad) * 1.1 - (1.0 - vC.x) * (0.50 + 1.5 * y + 1.2 * max(0.0, n1.b + 0.1)) - smoothstep(0.80, 1.0, y + n1.g * 0.18) * 0.75;
  float hb = n1.g * 0.62 + n2.r * 0.85; Y += hb * mix(0.10, 0.26, y);
  float eb = clamp(vD.y / 3.0, 0.22, 1.0), aire = step(0.12, vT.x - tipo); vec4 n4 = T3(tR, vec3(m.x * 0.85 / eb + vT.w * 5.1, m.y * 0.35 / eb - tt * 0.7, tt * 0.25 + vT.w)) - 0.5; float ba = smoothstep(0.0, mix(0.42, 0.95, aire), m.y / eb - 0.16 - 0.10 * aire - (n4.b * 1.3 + n4.r * 1.0 + n2.r * 0.4) + 0.25 * vC.w * (1.0 - aire) - 4.5 * smoothstep(0.20, 0.46, abs(x)) * smoothstep(0.4, 0.8, eb)); Y -= (1.0 - ba) * 0.30;      // la base, rota con ruido: naranja y rojo mientras se desvanece
  float a = smoothstep(-0.08, mix(0.16, 0.38, y), Y) * ba * mix(0.80, 1.0, smoothstep(0.02, 0.30, Y));
  float c = clamp(0.10 + Y * mix(0.52, 0.86, vC.y) - 0.16 * y + (hb * 0.55 + n2.g * 0.34) * smoothstep(-0.05, 0.45, Y), 0.0, 1.0);
  vec3 col = tinte(c, vC.y);
  // hollín: borbotones oscuros en las puntas, con la luz del fuego por debajo
  float s = 0.0, luz = 0.5; if (h.g * vC.z * vC.x > 0.01) { vec4 n3 = T3(tR, vec3(m.x * 0.17 + vT.w * 3.7, m.y * 0.17 - tt * 0.45, vT.w * 5.3 + tt * 0.08)) - 0.5; float bo = smoothstep(0.30, 0.08, abs(x) + n3.r * 0.22) * smoothstep(1.0, 0.60, y + n3.g * 0.40) * smoothstep(0.16, 0.50, y); s = smoothstep(0.18, 0.85, h.g * 1.05 * bo + (n3.b * 1.25 + n3.a * 0.45) * bo) * vC.z * vC.x; luz = clamp(0.45 + n3.b * 1.0 + n3.a * 0.7, 0.0, 1.0); }
  vec3 ho = mix(vec3(0.040, 0.034, 0.031), vec3(0.130, 0.112, 0.100), luz) + vec3(0.42, 0.115, 0.012) * smoothstep(-0.45, 0.05, Y);
  float al = a + s * (1.0 - a); if (al < 0.008) discard;
  gl_FragColor = vec4(col * a + ho * s * (1.0 - a), al * mix(1.0, mix(0.42, 0.90, smoothstep(0.0, 0.45, Y)), vC.w * ba));      // vC.w: las de delante suman luz sin dibujar un borde oscuro sobre las de detrás
}`;
const HV = /* glsl */`varying vec2 vN; void main() { vN = position.xy * 2.0; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`;

// una columna (humo o vapor): eje que nace en uB, sale hacia fuera, se inclina con el viento y, por encima del alero, se va hacia atrás
// DOS: nace en dos bocas y se junta encima en una sola, más ancha. VAP: por abajo, un frente de vapor blanco que sube y va echando al humo negro (un solo pase para los dos)
const HF = /* glsl */`
uniform sampler3D tR; uniform mat4 uInv; uniform vec3 uCam, uSol, uSolC, uCieC, uB, uAlb, uGloC, uLo, uHi; uniform vec2 uW, uAb, uIn; uniform float uT, uDen, uSal, uAlero, uAtras, uAlto, uRom, uVel, uEsc, uSem, uMuro, uDur, uGlH, uAp, uCon, uDes; varying vec2 vN;
#define T3(s, p) textureLod(s, p, 0.0)
#ifdef VAP
#define BLANDO mix(1.0, 0.62, gV)
#define PARED mix(0.75, 0.22, gV)
#define LENTO mix(0.85, 0.55, gV)
#define NUCLEO (gV * uRoH.w * max(0.0, e - 0.34) * 0.75)
#else
#define BLANDO 1.0
#define PARED 0.75
#define LENTO 0.85
#define NUCLEO 0.0
#endif
#ifdef DOS
uniform vec4 uD, uJ;      // la otra boca: a qué distancia (m), su ancho respecto a la primera, cuánto sale menos y cuánto nace más abajo · cuánto se acerca cada una, a qué altura se han juntado y redondeo de la unión
#endif
#ifdef VAP
uniform vec4 uVf, uVn; uniform vec3 uBla; uniform vec4 uRoH; float gV;      // hasta dónde ha subido el vapor (m), cuánto ensancha (m), densidad y rotura · contraste, hueco, deshilachado del frente (m) y aire (0–1)
#endif
float forma(vec3 p, out float H) {
  float h = p.y - uB.y; H = max(h, 0.0); float s = uSal * (1.0 - exp(-H * 1.1)), at = max(0.0, p.y - uAlero);
  vec2 c = vec2(uB.x + uIn.x * H + uIn.y * H * H, uB.z + s + 0.05 * H - uAtras * at * at / (at + 2.5)), w = uW + uAb * H + uAp * (1.0 - exp(-H * 1.1));
#ifdef VAP
  w += uVf.y * smoothstep(uVf.x + 2.5, uVf.x - 1.5, H) * vec2(1.0, uVf.y > 0.0 ? 0.8 : 0.25);
#endif
#ifdef DOS
  float j = smoothstep(0.2, uJ.z, H), a = length((p.xz - c - vec2(uJ.x * j, 0.0)) / w), b = length((p.xz - c - vec2(uD.x - uJ.y * j, -uD.z * (1.0 - j))) / (w * mix(uD.y, 1.0, j * 0.6))), k = 0.06 + uJ.w * j, m = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0), d = mix(b, a, m) - k * m * (1.0 - m);
#else
  float d = length((p.xz - c) / w);
#endif
  return 1.0 - d - 1.1 * smoothstep(0.35, -0.6, h) - 0.45 * smoothstep(0.55, 1.0, H / uAlto);
}
float dens(vec3 p, float fino, out float e, out float H) {
  if (p.z < 0.03 && p.y < uAlero && uMuro > 0.5) { e = -1.0; H = 0.0; return 0.0; }
  e = forma(p, H); if (e < -0.75) return 0.0;
  vec3 q = vec3(p.x - uIn.x * H, p.y - uT * uVel, p.z) * uEsc + uSem; float g2 = smoothstep(1.5, 7.0, H), pared = uMuro > 0.5 && p.y < uAlero ? smoothstep(0.75, 0.05, p.z) : 0.0, rom = uRom, con = uCon, des = uDes;
  vec4 n0 = T3(tR, q * 0.42 + vec3(0.0, uT * 0.02, uT * 0.03)); q += (n0.rgr - 0.5) * vec3(0.11, 0.08, 0.11);
  e -= 1.0 * smoothstep(1.1, 0.0, H + (n0.r - 0.5) * 2.2);                                                                     // nace deshilachado, a distinta altura en cada sitio
#ifdef VAP
  gV = smoothstep(uVf.x + 0.8, uVf.x - 0.8, H + (n0.b - 0.5) * uVn.z); rom = mix(rom + uRoH.x * smoothstep(0.12, 0.62, H / uAlto), uVf.w + uRoH.y * smoothstep(0.12, 0.55, H / uAlto), gV); con = mix(con, uVn.x, gV); des = mix(des, uVn.y + uRoH.z * smoothstep(0.8, 3.2, H), gV);
#endif
  float ab = 1.0 - smoothstep(0.08, 1.0, H / uAlto), du = uDur * mix(0.45, 1.0, ab) * BLANDO, gf = fino * (0.275 + 0.15 * rom), d = e - des + (n0.b - 0.5) * LENTO + (n0.g - 0.5) * (0.30 + rom) - rom * 0.55 - pared * PARED;                  // contra la pared se deshace: sin corte
  float nu = NUCLEO; if (d + 0.475 * con + gf < nu) return clamp(nu * du, 0.0, 1.0) * ab * ab * sqrt(ab);                                                                                  // ni con el ruido a tope habría humo: se ahorran las lecturas que faltan
  d += (mix(T3(tR, q).b, T3(tR, q * 0.55).b, g2 * 0.7) - 0.5) * 0.95 * con; if (d + gf < nu) return clamp(nu * du, 0.0, 1.0) * ab * ab * sqrt(ab);
  if (fino > 0.5 && (d - gf) * du < 1.0) d += (T3(tR, q * 2.7 + 0.31).b * 0.65 + T3(tR, q * 5.9 + 0.7).a * 0.35 - 0.5) * (0.55 + 0.3 * rom);      // en lo macizo, el grano fino no cambia nada
  return clamp(max(d, nu) * du, 0.0, 1.0) * ab * ab * sqrt(ab);                  // al subir se abre y se aclara poco a poco, hasta nada
}
void main() {
  vec4 w = uInv * vec4(vN, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam), iv = 1.0 / rd, a0 = (uLo - uCam) * iv, a1 = (uHi - uCam) * iv, mi = min(a0, a1), ma = max(a0, a1);
  float ta = max(max(mi.x, mi.y), max(mi.z, 0.05)), tb = min(ma.x, min(ma.y, ma.z)); gl_FragColor = vec4(0.0); if (tb <= ta) return;
  float t = ta, Tr = 1.0; vec3 C = vec3(0.0); t += fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 0.17; float az = fract(52.9829189 * fract(dot(gl_FragCoord.yx, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 64; i++) {
    if (t > tb || Tr < 0.02) break;
    vec3 p = uCam + rd * t; float e, H, d = dens(p, 1.0, e, H), W = uW.y + uAb.y * H + uAp * (1.0 - exp(-H * 1.1));
    if (d < 0.004) { t += clamp(-(e + 0.42) * W * 0.9, (0.16 + 0.02 * H) * (0.75 + 0.5 * fract(az + float(i) * 0.618034)), 3.0); continue; }
#ifdef VAP
    float v = gV, e2, h2, s1 = dens(p + uSol * 0.28 * (1.0 + 0.12 * H), 1.0, e2, h2), s2 = dens(p + uSol * 1.0 * (1.0 + 0.12 * H), 0.0, e2, h2), od = (s1 * 1.5 + s2 * 2.6) * 0.78 * mix(1.0, 0.62, v), dt = (mix(0.17, 0.14, v) + 0.035 * H) * mix(1.0, 0.70 + 0.60 * fract(az + float(i) * 0.618034), mix(0.35, 1.0, v));
    vec3 al = mix(uAlb * mix(0.55, 1.0, smoothstep(0.3, 5.0, H)) * mix(vec3(1.0), vec3(2.3, 2.15, 2.0) * uVn.w + 1.0 - uVn.w, smoothstep(0.15, 0.7, H / uAlto) * smoothstep(0.3, 5.0, H)), uBla * mix(0.72, 1.0, smoothstep(0.0, 1.6, H)), v); float den = mix(uDen, uVf.z, v);
#else
    float e2, h2, s1 = dens(p + uSol * 0.28 * (1.0 + 0.12 * H), 1.0, e2, h2), s2 = dens(p + uSol * 1.0 * (1.0 + 0.12 * H), 0.0, e2, h2), od = (s1 * 1.5 + s2 * 2.6) * 0.78, dt = (mix(0.17, 0.13, step(1.1, uCon)) + 0.035 * H) * mix(1.0, 0.70 + 0.60 * fract(az + float(i) * 0.618034), uCon > 1.1 ? 1.0 : 0.35), den = uDen;
    vec3 al = uAlb * mix(vec3(0.55), mix(vec3(1.0), vec3(2.3, 2.15, 2.0), uAp > 0.0 || uCon < 1.1 ? smoothstep(0.15, 0.7, H / uAlto) : 0.0), smoothstep(0.3, 5.0, H));
#endif
    float sol = 0.80 * exp(-od) + 0.20 * exp(-od * 0.22), amb = 0.30 + 0.70 * exp(-max(e, 0.0) * 2.4);
    vec3 L = al * (uSolC * sol * 0.318 + uCieC * amb) + uGloC * exp(-H * uGlH) * smoothstep(0.0, 0.8, e);
    float a = 1.0 - exp(-d * dt * den / (1.0 + 0.10 * H)); C += Tr * a * L; Tr *= 1.0 - a; t += dt;
  }
  gl_FragColor = vec4(C, 1.0 - Tr);
}`;
// se compone en pantalla, justo en su caja (sin bordes de plano desde ningún lado), con la profundidad de un plano que mira a la cámara por el eje de la columna o, si va pegada a la fachada, la de un plano paralelo a ella
const CV = /* glsl */`uniform vec4 uCaja; void main() { gl_Position = vec4(mix(uCaja.xy, uCaja.zw, position.xy + 0.5) * 2.0 - 1.0, 0.0, 1.0); }`;
// VAP: dos capas con la misma imagen: detrás de las llamas y, por delante, el vapor y el humo que envuelve las puntas. Juntas tapan exactamente lo mismo que una sola
const CF = /* glsl */`uniform sampler2D tH; uniform vec2 uRes; uniform vec4 uCaja; uniform mat4 uInv, uVP; uniform vec3 uCam, uEje, uPl;
#ifdef VAP
#define PASO 0.6667
#else
#define PASO 0.8
#endif
#ifdef VAP
uniform vec4 uCo;      // hasta qué altura (m) va por delante el vapor, desde cuál el humo, cuánto humo (0–1) y qué capa es (0 detrás, 1 delante)
#endif
void main() { vec2 q = gl_FragCoord.xy / uRes; if (q.x < uCaja.x || q.y < uCaja.y || q.x > uCaja.z || q.y > uCaja.w) discard; vec2 px = PASO / vec2(textureSize(tH, 0)); vec4 v = 0.25 * (texture2D(tH, q + px) + texture2D(tH, q - px) + texture2D(tH, q + vec2(px.x, -px.y)) + texture2D(tH, q + vec2(-px.x, px.y)));      // quita la trama del muestreo
  if (v.a < 0.004) discard;
  vec4 w = uInv * vec4(q * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize(w.xyz / w.w - uCam); vec2 n = normalize(uEje.xz - uCam.xz + 1e-4); float te = (length(uEje.xz - uCam.xz) - uPl.x) / max(0.02, dot(rd.xz, n));
  if (uPl.z > 0.5) { float tz = (uPl.y - uCam.z) / min(rd.z, -1e-4); te = min(te + 2.0, tz > 0.0 ? tz : 1e5); }
  vec4 k = uVP * vec4(uCam + rd * max(te, 0.1), 1.0); gl_FragDepth = clamp(k.z / k.w * 0.5 + 0.5, 0.0, 0.99999);
  float al = v.a;
#ifdef VAP
  float y = uCam.y + rd.y * te, f = max(smoothstep(uCo.x + 1.0, uCo.x - 1.0, y), uCo.z * smoothstep(uCo.y - 1.0, uCo.y + 1.6, y)); al = uCo.w > 0.5 ? v.a * f : v.a * (1.0 - f) / max(0.001, 1.0 - v.a * f); if (al < 0.004) discard;
#endif
  gl_FragColor = vec4(v.rgb / v.a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * al, al); }`;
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
// los dos huecos: un solo plano. Cada uno con su abanico (el segundo, más bajo y torcido), que por arriba se hacen uno; entre los dos, la pared tostada. uK: el resplandor del fuego en la pared
const SF2 = /* glsl */`uniform sampler3D tR; uniform vec4 uA, uO; uniform vec2 uSo; uniform float uQ, uMo, uK, uT, uK2; varying vec2 vQ;      // uA: ancho y alto de los dos huecos · uO: dónde está el segundo (m), cuánto sube el hollín de cada uno · uSo: la sombra del vierteaguas (m a la derecha y hacia abajo)
#define T3(s, p) textureLod(s, p, 0.0)
vec4 n, m, g, r; float fi;
float abanico(vec2 q, vec2 a, float alto, float inc) {
  float h = q.y - a.y, H = max(h, 0.0), e = a.x + 0.05 + 0.10 * smoothstep(-0.7, 0.0, h) + 0.36 * H - 0.036 * H * H - abs(q.x - inc * H) + (n.r * 0.62 + g.r * 0.18) * (0.20 + min(H, 2.0));
  return smoothstep(-0.18 - 0.24 * H, 0.26 + 0.34 * H, e) * smoothstep(-0.62, 0.02, h + g.g * 0.30 + n.g * 0.2) * pow(smoothstep(alto, 0.4, H + m.g * 1.0 + n.g * 2.0 + g.b * 0.5), 0.9) * smoothstep(8.6, 7.0, H);
}
float churretes(vec2 q, vec2 a, float se) {      // cada uno con su ancho, su largo y su ondulación, casi todos desde los extremos del vierteaguas
  float b = -q.y - a.y - 0.04, ch = 0.0; if (b <= 0.0 || abs(q.x) > a.x + 0.4) return 0.0;
  for (int i = 0; i < 6; i++) { float k = float(i) + se, r1 = fract(sin(k * 12.99 + 4.1) * 4375.5), r2 = fract(sin(k * 7.23 + 1.7) * 7919.3), x0 = i < 2 ? -a.x + 0.02 + 0.13 * float(i) + 0.06 * r1 : i < 5 ? a.x - 0.03 - 0.11 * float(i - 2) - 0.07 * r1 : (r2 - 0.5) * a.x, la = (i == 1 || i == 3 ? 2.0 : 0.9) * (0.55 + 0.7 * r2), an = mix(0.022, 0.085, r2 * r2 * 0.5 + r1 * 0.5) * mix(1.0, 0.25, clamp(b / la, 0.0, 1.0));
    float x = q.x - x0 - 0.035 * sin(b * (2.0 + 2.0 * r2) + k * 2.0) * min(1.0, b) - 0.02 * g.r; ch = max(ch, smoothstep(an * 1.6, an * 0.3, abs(x) + 0.010 * r.g * fi) * smoothstep(la, la * 0.35, b + n.b * 0.3) * (0.24 + 0.22 * r2 + 0.5 * m.r)); }
  return ch;
}
float sombra(vec2 q, vec2 a) { float s = (-a.y - 0.043 - q.y) / uSo.y; return step(0.0, s) * smoothstep(1.05, 0.97, s) * smoothstep(a.x + 0.09, a.x + 0.065, abs(q.x - uSo.x * s)); }
void main() {
  vec2 a1 = uA.xy * 0.5, a2 = uA.zw * 0.5, q2 = vQ - uO.xy; if ((abs(vQ.x) < a1.x - 0.02 && abs(vQ.y) < a1.y - 0.02) || (abs(q2.x) < a2.x - 0.02 && abs(q2.y) < a2.y - 0.02)) discard;
  vec2 gi = vec2(vQ.x * 0.83 - vQ.y * 0.56, vQ.x * 0.56 + vQ.y * 0.83);      // girado y con la tercera coordenada corriendo: el ruido no se repite a la vista
  n = T3(tR, vec3(vQ * 0.13, 0.3)) - 0.5; m = T3(tR, vec3(vQ.x * 0.47 + vQ.y * 0.05, vQ.y * 0.21, 0.7 + vQ.x * 0.071)) - 0.5; g = T3(tR, vec3(gi * 0.61, 0.13 + vQ.x * 0.053)) - 0.5; r = T3(tR, vec3(gi * 2.1, 0.41 + vQ.x * 0.11)) - 0.5; fi = smoothstep(0.03, 0.008, fwidth(vQ.y));
  float A = abanico(vQ, a1, uO.z * uQ + 0.5, 0.11), B = abanico(q2, a2, uO.w * uQ + 0.5, 0.05), arr = 1.0 - (1.0 - A) * (1.0 - B), H = max(vQ.y - a1.y, 0.0);
  float gra = (r.r * 0.9 + r.a * 0.9) * fi, des = smoothstep(0.34, 0.42, T3(tR, vec3(gi * 0.39, 0.77 + vQ.x * 0.09)).r - 0.5 + 0.40 * r.r + 0.2 * r.g + 0.35 * n.a) * step(0.02, vQ.y - a1.y);      // grano del revoco y algún desconchado
  float ho = clamp(arr * 1.12 + gra * 0.7 * arr * (1.0 - arr), 0.0, 0.97) * mix(uQ, smoothstep(0.0, 0.5, uQ), exp(-H * 0.45)) * (1.0 - 0.10 * des) * (0.95 + 0.10 * gra), ch = uMo > 0.01 ? uMo * max(churretes(vQ, a1, 0.0), churretes(q2, a2, 9.0)) : 0.0, al = max(ho, ch);
  // el resplandor: vivo junto a las jambas y por encima de los dinteles, y se mueve con las llamas
  vec2 d1 = max(abs(vQ - vec2(0.0, 0.9)) - a1 - vec2(0.0, 0.9), 0.0), d2 = max(abs(q2 - vec2(0.0, 0.7)) - a2 - vec2(0.0, 0.7), 0.0); float l1 = length(d1), l2 = length(d2), to = 0.62 * exp(-(l1 + l2) * 0.8) * (0.75 + 1.1 * n.r + 0.7 * g.r) * uQ, lu = max(uK * exp(-l1 * 1.15), uK2 * exp(-l2 * 1.25)) * (0.75 + 1.0 * T3(tR, vec3(vQ * 0.22, uT * 1.1)).r);
  float so = 0.46 * max(sombra(vQ, a1), sombra(q2, a2)); if (max(max(max(al, to), lu), so) < 0.006) discard; vec3 c = mix(vec3(0.060, 0.050, 0.042), vec3(0.013, 0.012, 0.0115), smoothstep(0.3, 0.95, al)); if (ch > ho) c = vec3(0.105, 0.094, 0.082); { float u = 1.0 - (1.0 - al) * (1.0 - to); c = mix(vec3(0.115, 0.078, 0.050), c, al / max(u, 0.001)); al = u; }
  c += vec3(0.70, 0.18, 0.02) * (uK + uK2) * 0.22 * exp(-H * 0.55) * arr * (0.04 + 0.22 * T3(tR, vec3(vQ * 0.25, uT * 1.3)).r);
  c *= 1.0 - so * (1.0 - al); al = 1.0 - (1.0 - al) * (1.0 - so); gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * al + vec3(0.115, 0.046, 0.006) * lu * (1.0 - 0.75 * al), al);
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

const T0 = 3.52;                                               // (con dos ventanas) por dónde va el fuego en t = 0 (s): el primer fotograma, que también es la portada, con las lenguas arriba en las dos
const LW = 768, LH_ = 384;                                     // un cuadro del libro: tres simulaciones, una al lado de otra
export async function makeFuegos(THREE, R, { scene, renderer, E, ventana, ventana2, contenedor, viento, alero = 20, muro = true, portal } = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), W = { x: 1.5, y: 11.2, z: 0, w: 2.4, h: 1.6, ...(ventana || {}) }, C = { x: -2.6, y: 0, z: 4.6, w: 1.4, h: 1.2, f: 1.1, giro: 0.12, ...(contenedor || {}) }, vi = viento || { x: 1, y: 0, z: -0.5 }, wx = cl(vi.x ?? 1, -2.5, 2.5), W2 = ventana2 ? { x: W.x + 3.9, y: W.y, z: W.z, w: 2.2, h: 1.7, ...ventana2 } : null;
  const G = new THREE.Group(); G.name = 'fuegos'; scene.add(G);
  const [tL, tV, tH] = await Promise.all([libro(THREE, 'fuego_boca.webp', LW, LH_, 64, 8), libro(THREE, 'fuego_boca_v.webp', LW / 4, LH_ / 4, 64, 8), libro(THREE, 'fuego_hilo.webp', 80, 240, 96, 12, 1)]);
  const tR = ruido3(THREE), tO = casillas(THREE, tL, tV), PREM = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const solC = E ? E.sol.color.clone().multiplyScalar(E.sol.intensity) : V(3, 2.9, 2.7), dirS = (E ? E.dir.clone() : V(-0.4, 0.75, 0.5)).normalize(), cw = V(0, 0, 0), cf = V(0, 0, -1), cu = V(0, 1, 0), cr = V(1, 0, 0), _s = new THREE.Vector2();
  const UV = { q: { value: 1 }, mo: { value: 0 }, k: { value: 1 }, t: { value: 0 } }, UC = { q: { value: 1 }, mo: { value: 0 }, k: { value: 1 }, t: { value: 0 } };
  const malla = (g, m, p, sombra = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = sombra; p.add(o); return o; };

  // ================================================================ EL PISO: habitación, mocheta, marco y persiana
  const conQ = (g, f) => { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = f(p.getX(i), p.getY(i), p.getZ(i)); g.setAttribute('aQ', new THREE.BufferAttribute(a, 1)); return g; };
  const caja = (w, h, d, x, y, z, seg = 1) => new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w * 8 * seg)), Math.max(1, Math.round(h * 8 * seg)), 1).translate(x, y, z);
  const mYeso = quemable(THREE, tR, UV, { color: 0xb9ad9c, rough: 0.95, bulto: 0.03, brasa: 0 }), mAlu = quemable(THREE, tR, UV, { color: 0xcfcdc6, rough: 0.55, bulto: 0.03, brasa: 0.0 }), mLama = quemable(THREE, tR, UV, { color: 0xcfc6b2, rough: 0.6, bulto: 0.03, brasa: 0.0, side: THREE.DoubleSide });
  // un hueco: la habitación por dentro, la mocheta, el vierteaguas y el marco. Hojas, cristales y persiana son distintos en cada uno
  function hueco(W) {
    const GV = new THREE.Group(); GV.position.set(W.x, W.y, W.z); G.add(GV); const uI = { tR: { value: tR }, uK: { value: 1 }, uT: { value: 0 }, uVa: { value: 0 }, uH: { value: V(W.w, W.h, 3) }, uCaL: { value: V(0, 0, 1) } };
    { const g = new THREE.BoxGeometry(W.w + 1.4, W.h + 1.2, 3).translate(0, -0.35, -1.80), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uI, vertexShader: IV, fragmentShader: IF, side: THREE.BackSide, toneMapped: false })); GV.add(m); }
    const a = W.w / 2, b = W.h / 2, qa = (x, y) => 0.52 + 0.42 * (y / b * 0.5 + 0.5) + 0.05;                                   // más negro arriba
    for (const [w, h, x, y] of [[0.05, W.h, -a + 0.025, 0], [0.05, W.h, a - 0.025, 0], [W.w - 0.1, 0.05, 0, b - 0.025], [W.w - 0.1, 0.05, 0, -b + 0.025]]) malla(conQ(caja(w, h, 0.27, x, y, -0.139), qa), mYeso, GV);
    malla(conQ(new THREE.BoxGeometry(W.w + 0.16, 0.05, 0.16, 20, 1, 1).translate(0, -b - 0.018, 0.075), () => 0.62), mYeso, GV);                                    // el vierteaguas
    const mar = (p, w, h, e, g = 0.055) => { for (const [ww, hh, x, y] of [[e, h, -w / 2 + e / 2, 0], [e, h, w / 2 - e / 2, 0], [w - 2 * e, e, 0, h / 2 - e / 2], [w - 2 * e, e, 0, -h / 2 + e / 2]]) malla(conQ(caja(ww, hh, g, x, y, 0), (x, y) => p.userData.q(x, y)), mAlu, p); };
    const m0 = new THREE.Group(); m0.userData.q = qa; m0.position.set(0, 0, -0.17); GV.add(m0); mar(m0, W.w - 0.10, W.h - 0.10, 0.05, 0.06); return { GV, uI, W, a, b, mar };
  }
  const H1 = hueco(W), GV = H1.GV;
  { const { a, b, mar } = H1, h1 = new THREE.Group(); h1.userData.q = (x, y) => 0.60 + 0.35 * (y / b * 0.5 + 0.5); h1.position.set(a - 0.40, -b + 0.60, -0.06); h1.rotation.set(-0.10, -0.55, -0.22); GV.add(h1); mar(h1, 0.62, 1.10, 0.045, 0.04);        // una hoja desencajada, sin cristal
    // la persiana: lamas arriba, vencidas hacia la izquierda y derretidas; las últimas cuelgan
    for (let j = 0; j < 9; j++) { const n = 30, w = W.w - 0.14 - (j > 6 ? 0.9 * (j - 6) : 0), g = new THREE.BoxGeometry(w, 0.046, 0.012, n, 1, 1), p = g.attributes.position, cx = j > 6 ? -0.40 * (j - 6) : 0, r = q => rnd(j * 7.3 + q * 2.1);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = (x + cx) / (W.w * 0.5), ca = j / 8, com = Math.pow(cl(0.5 - 0.5 * u), 1.6) * 0.55 * ca + 0.07 * ca * Math.sin(u * 5.0 + j * 0.35) + 0.018 * Math.sin(u * 13 + j * 1.9) * ca + 0.10 * ca * Math.exp(-((u - 0.45) ** 2) * 14); p.setXYZ(i, x + cx, b - 0.09 - j * 0.050 + p.getY(i) * (1 + 0.4 * ca * Math.sin(u * 9 + j)) - com, -0.095 + p.getZ(i) + 0.05 * ca * Math.sin(u * 3.1 + 1) + 0.03 * ca * Math.sin(u * 8 + j)); }
      g.computeVertexNormals(); malla(conQ(g, (x, y) => 0.70 + 0.22 * r(1) + 0.1 * Math.sin(x * 4)), mLama, GV); } }
  // la segunda ventana: corredera, con los cristales reventados (quedan esquirlas en el marco), y la persiana descolgada de un lado
  const H2 = W2 && hueco(W2);
  if (H2) { const { GV, a, b, mar } = H2, mVid = quemable(THREE, tR, UV, { color: 0x4a504d, rough: 0.22, bulto: 0.01, brasa: 0, side: THREE.DoubleSide });
    // un cristal roto: la placa entera menos un agujero de picos
    const roto = (w, h, se, ab) => { const f = new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(p => new THREE.Vector2(...p))), N = 22, p = []; for (let i = 0; i < N; i++) { const t = (i + 0.35 * (rnd(se + i * 1.7) - 0.5)) / N * TAU, c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c) / (w / 2), Math.abs(s) / (h / 2)), u = (i % 2 ? mx(0.93, 0.985, rnd(se + i * 3.1)) : mx(ab, 0.92, Math.sqrt(rnd(se + i * 2.3)))) * k; p.push(new THREE.Vector2(c * u, s * u)); } f.holes.push(new THREE.Path(p)); return new THREE.ShapeGeometry(f); };
    for (const [x, z, w, se, ab, gi] of [[-a / 2 + 0.03, -0.150, a - 0.02, 3, 0.52, 0], [a / 2 + 0.10, -0.195, a - 0.16, 11, 0.74, 0.035]]) { const h = new THREE.Group(); h.userData.q = (x, y) => 0.60 + 0.36 * (y / b * 0.5 + 0.5); h.position.set(x, -0.01, z); h.rotation.z = gi; GV.add(h); mar(h, w, W2.h - 0.21, 0.046, 0.032); malla(conQ(roto(w - 0.09, W2.h - 0.30, se, ab), (x, y) => 0.62 + 0.30 * (y / b * 0.5 + 0.5)), mVid, h, false); }
    for (let j = 0; j < 8; j++) { const cae = j > 2 ? j - 2 : 0, L = W2.w - 0.14 - 0.10 * cae - 0.12 * rnd(j * 4.7), g = new THREE.BoxGeometry(L, 0.046, 0.012, 22, 1, 1), p = g.attributes.position, an = cae ? -0.13 - 0.085 * cae + 0.05 * (rnd(j * 2.9) - 0.5) : -0.004 * j, c = Math.cos(an), s = Math.sin(an);      // tres en su sitio y cinco vencidas, colgando de la guía izquierda
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + L / 2, u = x / L, y = p.getY(i), co = (cae ? 0.10 : 0.035) * u * u + 0.02 * Math.sin(u * 9 + j) * u; p.setXYZ(i, -a + 0.07 + x * c - y * s, b - 0.09 - j * 0.050 + x * s + y * c - co, -0.095 + p.getZ(i) + 0.012 * cae * u + 0.03 * u * Math.sin(u * 5 + j)); }
      g.computeVertexNormals(); malla(conQ(g, x => 0.74 + 0.2 * rnd(j * 3.3) + 0.08 * Math.sin(x * 5)), mLama, GV); } }
  // hollín
  const uS = { tR: { value: tR }, uH: { value: new THREE.Vector2(W.w, W.h) }, uQ: { value: 1 }, uMo: { value: 0 }, uK: { value: 1 }, uT: { value: 0 } };
  { const x0 = -W.w / 2 - 3.0, x1 = W2 ? W2.x - W.x + W2.w / 2 + 3.0 : 0, g = W2 ? new THREE.PlaneGeometry(x1 - x0, W.h + 10.6).translate((x0 + x1) / 2, 2.0, 0) : new THREE.PlaneGeometry(W.w + 5.0, W.h + 8.6).translate(0.3, 1.0, 0), o = { uniforms: uS, vertexShader: SV, fragmentShader: SF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
    if (W2) { uS.uA = { value: new THREE.Vector4(W.w, W.h, W2.w, W2.h) }; uS.uO = { value: new THREE.Vector4(W2.x - W.x, W2.y - W.y, 6.2, 5.2) }; uS.uK2 = { value: 1 }; uS.uSo = { value: new THREE.Vector2(-dirS.x, dirS.y).multiplyScalar(0.205 / Math.max(0.2, dirS.z)) }; Object.assign(o, PREM, { fragmentShader: SF2, toneMapped: true, polygonOffsetUnits: -80 }); }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial(o)); m.position.z = W2 ? 0.05 : 0.012; m.renderOrder = 1; GV.add(m); if (W2) for (const H of [H1, H2]) H.GV.traverse(o => { o.castShadow = false; }); }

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
    const u = { tL: { value: hilo ? tH : tL }, tV: { value: tV }, tR: { value: tR }, tO: { value: tO }, uF: { value: 0 }, uN: { value: hilo ? 96 : 64 }, uCam: { value: cw }, uTx: { value: new THREE.Vector2(LW, LH_) } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: LV, fragmentShader: hilo ? WF : LF, side: THREE.DoubleSide, ...PREM })); m.frustumCulled = false; m.renderOrder = orden; G.add(m);
    return { m, pinta(L, f) { const n = Math.min(max, L.length); u.uF.value = f;
      for (let i = 0; i < n; i++) { const l = L[i], o = i * 4; A.iB.set([l.x, l.y, l.z, l.fase], o); A.iE.set([l.ex || 0, l.h, l.ez || 0, l.w], o); A.iV.set([l.vx || 0, l.vy || 0, l.vz || 0, l.den || 0], o); A.iT.set([(l.tipo || 0) + (l.aire ? 0.25 : 0), l.esp, l.rit, l.sem], o); A.iC.set([l.k, l.tono, l.hol || 0, l.adi || 0], o); }
      g.instanceCount = n; m.visible = n > 0; for (const q in A) g.attributes[q].needsUpdate = true; } };
  }
  const FV = [], FD = [], FC = [], b0 = W.y - W.h / 2, kw = W.w / 2.4;                  // la ventana por fuera, por dentro, y el contenedor
  const pon = (L, o) => { const i = FV.length * 3 + FD.length * 5 + FC.length * 7 + (L === FC ? 90 : L === FD ? 40 : 0), r = j => rnd(i * 7.31 + j * 1.93 + 11.7); L.push({ fase: r(1) * 64, esp: r(2) < 0.5 ? -1 : 1, sem: r(3), f1: mx(0.5, 1.1, r(4)), p1: r(5) * TAU, hol: 0, tono: 1, th: 0, v2: 0, ...o, rit: (o.rit || 1.0) * Math.sqrt(6 / Math.max(1.0, o.h)) * mx(0.92, 1.08, r(7)) }); };
  // [dx, y sobre el alféizar, z, alto, ancho, tipo, cuánto sale, tono, hollín, umbral]
  if (!W2) for (const [dx, y, z, h, w, tipo, sale, tono, hol, th] of [[0.02, 0.16, 0.05, 6.3, 4.0, 0, 0.60, 1.02, 0.55, 0.05], [-0.20, 0.34, 0.09, 5.2, 3.4, 1, 0.95, 1.12, 0.25, 0.20], [0.42, 0.05, 0.11, 4.8, 2.2, 1, 1.05, 1.14, 0.0, 0.30], [-0.66, 0.24, 0.12, 3.9, 1.75, 2, 1.05, 1.10, 0.0, 0.35], [0.06, 0.02, 0.14, 3.0, 3.0, 0, 0.80, 1.22, 0.0, 0.10]])
    pon(FV, { x: W.x + dx * kw, y: b0 + y * W.h / 1.6, z: W.z + z, h: h, w: w * kw, tipo, adi: FV.length ? 0.8 : 0, ez: sale * h * 0.36, vz: -sale * h * 0.345, ex: 0.02 * h, vx: 0.07 * h * wx, tono, hol, th, den: 0.44 + 0.3 * z + sale * 0.12 });
  for (let j = 0; j < 6; j++) { const r = q => rnd(j * 6.1 + q * 1.7 + 3), h = mx(2.5, 3.6, r(1)); pon(FD, { x: W.x + mx(-1.1, 1.1, (j + 0.5 * r(2)) / 5.5) * kw, y: b0 - 0.45, z: W.z - mx(0.55, 1.6, r(3)), h, w: h * mx(0.75, 1.05, r(4)), tipo: j % 3, tono: 1.08, rit: 0.9, ez: 0.14 * h, th: 0.05 * j }); }
  // las dos ventanas a la vez: llamas más altas y anchas, que salen por el dintel, se pegan a la fachada y suben. Cada una con sus tarjetas (fase en cuadros: la del primer fotograma, con las lenguas arriba)
  // la última columna: hacia dónde se tumba (m por m de alto). Las que nacen a media ventana («aire») no enseñan su base
  const VENT = W2 ? [[W, 0, [[0.02, 0.10, 0.05, 8.8, 4.20, 0, 0.60, 1.03, 0.45, 0.05, 43, 1, 0.01], [-0.10, 0.30, 0.09, 7.8, 3.75, 1, 0.85, 1.10, 0.15, 0.18, 28, 1, -0.03], [0.36, 0.70, 0.13, 6.8, 3.10, 2, 0.80, 1.10, 0, 0.30, 43, -1, 0.09], [-0.40, 0.62, 0.12, 6.0, 2.80, 0, 0.80, 1.10, 0, 0.34, 24, -1, -0.10], [0.06, 1.00, 0.17, 5.4, 3.60, 1, 0.55, 1.08, 0, 0.26, 50, -1, 0.02], [0.06, 0.02, 0.15, 3.4, 3.05, 0, 0.80, 1.20, 0, 0.10, 55, 1, 0]]],
    [W2, 1, [[0.02, 0.08, 0.05, 7.2, 4.40, 0, 0.55, 1.03, 0.40, 0.07, 24, -1, 0.02], [0.10, 0.40, 0.10, 6.5, 3.70, 1, 0.85, 1.10, 0, 0.20, 13, 1, 0.05], [-0.30, 0.62, 0.12, 5.4, 3.00, 2, 0.80, 1.10, 0, 0.32, 44, 1, -0.07], [0.12, 0.95, 0.16, 4.8, 3.50, 0, 0.55, 1.08, 0, 0.28, 9, 1, 0.05], [0.02, 0.01, 0.16, 3.1, 3.50, 0, 0.80, 1.20, 0, 0.12, 41, 1, 0]]]] : [];
  for (const [W, v2, L] of VENT) for (const [dx, y, z, h, w, tipo, sale, tono, hol, th, fase, esp, tum] of L) { const k = W.w / 2.4; pon(FV, { v2, aire: y > 0.25, x: W.x + dx * k, y: W.y - W.h / 2 + y * W.h / 1.6, z: W.z + z, h, w: w * k, tipo, fase, esp, adi: y > 0.1 || h < 4 ? 0.8 : 0, ez: sale * h * 0.36, vz: -sale * h * 0.33, ex: (0.02 + 0.4 * tum) * h, vx: (0.07 * wx + 0.6 * tum) * h, tono, hol, th, den: Math.max(0.16, 0.44 + 0.3 * z + sale * 0.12 - 0.45 * y) }); }
  { const ce = Math.cos(C.giro || 0), se = Math.sin(C.giro || 0), loc = (x, z) => [C.x + x * ce + z * se, C.z - x * se + z * ce], T = [[0.0, y1 - 0.42, 0.02, 4.7, 2.75, 2, 1.04, 0.55, 0.04], [0.16, y1 - 0.42, -0.22, 4.1, 2.10, 0, 0.98, 0.45, 0.12], [-0.24, y1 - 0.40, 0.16, 3.4, 1.80, 1, 1.12, 0.15, 0.25], [0.32, y1 - 0.40, 0.24, 2.7, 1.55, 2, 1.16, 0.0, 0.30], [-0.42, y1 - 0.36, -0.10, 2.9, 1.5, 2, 1.06, 0.0, 0.34], [0.02, y1 - 0.34, 0.30, 1.7, 1.80, 0, 1.22, 0, 0.15],
      [0.34, y1 - 0.62, 0.53, 1.05, 0.62, 1, 1.06, 0, 0.42], [0.52, y1 - 0.72, 0.50, 0.80, 0.42, 2, 1.06, 0, 0.50], [-0.66, y1 - 0.45, 0.38, 0.75, 0.40, 1, 1.04, 0, 0.46], [0.30, 0.01, 0.66, 0.55, 0.42, 0, 1.06, 0, 0.44], [0.55, 0.01, 0.62, 0.42, 0.36, 2, 1.06, 0, 0.52]];      // y las lengüetas del plástico que se derrite
    for (const [dx, y, dz, h, w, tipo, tono, hol, th] of T) { const [x, z] = loc(dx, dz); pon(FC, { x, y: C.y + y, z, h, w, tipo, adi: FC.length > 1 && h > 1.2 ? 0.8 : 0, tono, hol, th, vx: 0.09 * h * wx, vz: 0.03 * h, rit: h < 1.2 ? 0.75 : 1 }); } }
  if (W2) for (let j = 0; j < 4; j++) { const r = q => rnd(j * 6.7 + q * 1.9 + 41), h = mx(2.3, 3.3, r(1)); pon(FD, { v2: 1, x: W2.x + mx(-1.0, 1.0, (j + 0.5 * r(2)) / 3.5) * W2.w / 2.4, y: W2.y - W2.h / 2 - 0.45, z: W2.z - mx(0.55, 1.6, r(3)), h, w: h * mx(0.75, 1.05, r(4)), tipo: (j + 1) % 3, tono: 1.08, rit: 0.9, ez: 0.14 * h, th: 0.05 * j }); }
  // EL PORTAL (solo en «¡Pone TIRAR!»): un fuego a ras de suelo al fondo del portal, detrás de la puerta. portal: { x, y, z, w, fondo }. Su fuerza, e.kP
  const FP = [], KP = [[0.00, 0.00, 2.55, 2.30, 0, 1.06, 0.20, 0.04, 21, 1], [-0.62, 0.35, 2.05, 1.70, 1, 1.12, 0, 0.10, 47, -1], [0.66, 0.25, 2.20, 1.75, 2, 1.10, 0, 0.14, 8, 1], [-0.95, -0.25, 1.75, 1.35, 2, 1.06, 0, 0.18, 33, 1], [1.02, -0.20, 1.60, 1.30, 0, 1.08, 0, 0.22, 55, -1], [0.18, 0.62, 1.25, 1.30, 1, 1.18, 0, 0.28, 14, 1], [-0.40, 0.72, 0.85, 0.95, 2, 1.20, 0, 0.34, 39, -1], [0.78, 0.80, 0.70, 0.80, 0, 1.16, 0, 0.40, 60, 1]];
  if (portal) for (const [dx, dz, h0, w, tipo, tono, hol, th, fase, esp] of KP) { const h = h0 * (portal.alto || 1), i = FP.length, r = j => rnd(i * 5.31 + j * 2.17 + 71.3); FP.push({ fase, esp, sem: r(3), f1: mx(0.5, 1.1, r(4)), p1: r(5) * TAU, v2: 0, x: portal.x + dx * portal.w / 2.4, y: portal.y, z: portal.z + dz, h, w: w * portal.w / 2.4, tipo, adi: i ? 0.8 : 0, tono, hol, th, vx: 0.05 * h, vz: 0.10 * h, rit: Math.sqrt(6 / h) * 0.62 }); }
  const LP = portal ? tarjetas(10, 14.5) : null;
  const LD = tarjetas(12, 14), LV_ = tarjetas(12, 15), LC = tarjetas(14, 16), LHI = tarjetas(16, 13, true);
  const HI = []; for (let j = 0; j < (W2 ? 12 : 8); j++) { const r = q => rnd(j * 8.7 + q * 2.3 + 21), ve = j < 4 || j > 7, Q = j > 7 ? W2 : W; HI.push({ ve, x: ve ? Q.x + mx(-0.9, 0.9, r(1)) * Q.w / 2.4 : C.x + mx(-0.5, 0.5, r(1)), y: ve ? Q.y + Q.h * mx(0.0, 0.36, r(2)) : C.y + y1 - 0.42, z: ve ? Q.z + 0.10 : C.z + mx(-0.3, 0.3, r(3)), h: mx(3.6, 5.6, r(4)), w: mx(1.0, 1.9, r(5)), fase: r(6) * 96, esp: j % 2 ? 1 : -1, rit: mx(0.7, 0.95, r(7)), sem: r(8), fz: mx(0.55, 1, r(9)) }); }

  // ================================================================ HUMO y VAPOR
  const QG = new THREE.PlaneGeometry(1, 1), esH = new THREE.Scene(), caH = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1), inv = new THREE.Matrix4(), vp = new THREE.Matrix4(), _v = new THREE.Vector4();
  // o.dos: { x, an, sale, j1, j2, junta, red }, la otra boca (a cuántos metros, su ancho relativo, cuánto sale menos) y cómo se juntan · o.vap: lleva dentro el vapor (se pinta en dos capas: detrás y delante de las llamas)
  function pluma(o) {
    const B = o.b, y0 = B.y, D = o.dos, ap = o.abre ?? 0, lo = V(0, 0, 0), hi = V(0, 0, 0);
    const caja = (H, an, baja) => { let x0 = 1e9, x1 = -1e9; const at = Math.max(0, y0 + H - alero), zz = B.z + o.sale + 0.05 * H, wz = (o.w[1] + Math.max(0, an) + o.ab[1] * H) * 1.45 + ap * 1.4;
      for (let i = 0, n = D ? 8 : 1; i <= n; i++) { const h = H * i / n, L = B.x + (o.in[0] + o.in[1] * h) * h, w = (o.w[0] + Math.max(0, an) + o.ab[0] * h) * 1.45 + ap * 1.4, j = D ? sm(0.2, D.junta, h) : 0; x0 = Math.min(x0, L + (D ? D.j1 * j : 0) - w); x1 = Math.max(x1, L + (D ? D.j1 * j : 0) + w, D ? L + D.x - D.j2 * j + w * mx(D.an, 1, j * 0.6) : -1e9); }
      lo.set(x0, y0 - 0.7 - baja, Math.max(o.muro && y0 + H <= alero ? 0.03 : -99, Math.min(B.z - o.w[1] * 1.7 - ap, zz - wz - at * o.atras))); hi.set(x1, y0 + H, zz + wz); }; caja(o.alto, 0, 0);
    const u = { tR: { value: tR }, uInv: { value: inv }, uCam: { value: cw }, uSol: { value: dirS }, uSolC: { value: solC }, uCieC: { value: V(0.55, 0.62, 0.72) }, uB: { value: B }, uAlb: { value: V(...o.alb) }, uGloC: { value: V(0, 0, 0) }, uLo: { value: lo }, uHi: { value: hi }, uW: { value: new THREE.Vector2(...o.w) }, uAb: { value: new THREE.Vector2(...o.ab) }, uIn: { value: new THREE.Vector2(...o.in) },
      uT: { value: 0 }, uDen: { value: 0 }, uSal: { value: o.sale }, uAlero: { value: alero }, uAtras: { value: o.atras }, uAlto: { value: o.alto }, uRom: { value: 0 }, uVel: { value: o.vel }, uEsc: { value: o.esc }, uSem: { value: o.sem }, uMuro: { value: o.muro ? 1 : 0 }, uDur: { value: o.dur ?? 2.7 }, uGlH: { value: o.glH ?? 1.5 }, uAp: { value: ap }, uCon: { value: o.con ?? 1 }, uDes: { value: o.des ?? 0 } };
    const defines = {}; if (D) { defines.DOS = 1; u.uD = { value: new THREE.Vector4(D.x, D.an, D.sale, 0) }; u.uJ = { value: new THREE.Vector4(D.j1, D.j2, D.junta, D.red) }; } if (o.vap) { defines.VAP = 1; u.uVf = { value: new THREE.Vector4(-9, 0, 0, 0) }; u.uVn = { value: new THREE.Vector4(1.7, o.hueco ?? 0.16, 4.2, o.aire ?? 1) }; u.uBla = { value: V(0.8, 0.8, 0.8) }; u.uRoH = { value: new THREE.Vector4(...(o.rasga || [0, 0, 0]), 0) }; }
    const q = new THREE.Mesh(QG, new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: HV, fragmentShader: HF, depthTest: false, depthWrite: false, blending: THREE.NoBlending })); q.frustumCulled = false; esH.add(q);
    const uC = { tH: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uCaja: { value: new THREE.Vector4() }, uInv: { value: inv }, uVP: { value: vp }, uCam: { value: cw }, uEje: { value: V(B.x, 0, B.z + (o.pared ? o.sale : 0)) }, uPl: { value: V(o.pared ? 0 : o.plano, B.z + o.plano, o.pared ? 1 : 0) } };
    const capa = (orden, de) => { const v = o.vap ? { ...uC, uCo: { value: new THREE.Vector4(-99, 999, 0, de) }, uPl: { value: uC.uPl.value.clone() } } : uC, m = new THREE.Mesh(QG, new THREE.ShaderMaterial({ uniforms: v, defines: o.vap ? { VAP: 1 } : {}, vertexShader: CV, fragmentShader: CF, side: THREE.DoubleSide, ...PREM, toneMapped: true })); m.frustumCulled = false; m.renderOrder = orden; m.visible = false; G.add(m); return m; };
    const m = capa(o.orden, 0), mD = o.vap ? capa(o.vap, 1) : null, co = [m, mD].filter(Boolean).map(c => c.material.uniforms.uCo).filter(Boolean); if (mD) mD.material.uniforms.uPl.value.y += o.pared ? 0.9 : 0; let rt = null;
    // x: { denV, alto, ancho, baja, hasta (m de altura del vapor), velo: [desde (m), cuánto] }
    return { u, m, y0, pinta(tau, den, x) {
      m.visible = false; if (mD) mD.visible = false; const cx = D ? B.x + cl(cw.x - B.x, 0, D.x) : B.x, ce = 1 - (1 - sm(2.8, 4.6, Math.hypot(cw.x - cx, cw.z - B.z - (o.pared ? o.sale : 0)))) * sm(o.b.y + 0.5, o.b.y + 2.5, cw.y); den *= ce;      // si la cámara está metida dentro de esta columna, la columna no se pinta: taparía todo el cuadro
      const dv = x ? x.denV * ce : 0; if (Math.max(den, dv) < 0.01) return; if (x) { caja(x.alto, x.ancho, x.baja); u.uAlto.value = x.alto; u.uVf.value.y = x.ancho; u.uVf.value.z = dv; } let a = 1, b = 1, c = -1, d = -1, det = false;
      for (let i = 0; i < 8; i++) { _v.set(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z, 1).applyMatrix4(vp); if (_v.w < 0.05) { det = true; break; } a = Math.min(a, _v.x / _v.w); b = Math.min(b, _v.y / _v.w); c = Math.max(c, _v.x / _v.w); d = Math.max(d, _v.y / _v.w); }
      if (det) { a = b = -1; c = d = 1; } a = Math.max(-1, a); b = Math.max(-1, b); c = Math.min(1, c); d = Math.min(1, d); if (c <= a || d <= b) return;
      const h = Math.round(cl(_s.y * 0.44, 420, 845)), w = Math.round(h * _s.x / _s.y); if (!rt) rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      const X0 = Math.floor((a * 0.5 + 0.5) * w), Y0 = Math.floor((b * 0.5 + 0.5) * h), X1 = Math.ceil((c * 0.5 + 0.5) * w), Y1 = Math.ceil((d * 0.5 + 0.5) * h); rt.scissorTest = true; rt.scissor.set(X0, Y0, X1 - X0, Y1 - Y0); uC.uCaja.value.set((X0 + (X0 ? 2 : 0)) / w, (Y0 + (Y0 ? 2 : 0)) / h, (X1 - (X1 < w ? 2 : 0)) / w, (Y1 - (Y1 < h ? 2 : 0)) / h);
      u.uT.value = tau; u.uDen.value = den; for (const e of esH.children) e.visible = e === q; const p = renderer.getRenderTarget(), ac = renderer.autoClear, sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.render(esH, caH); renderer.setRenderTarget(p); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sa;
      uC.tH.value = rt.texture; uC.uRes.value.copy(_s); m.visible = true; if (x) { for (const v of co) { v.value.x = y0 + x.hasta - 1; v.value.y = y0 + x.velo[0]; v.value.z = x.velo[1]; } mD.visible = x.hasta > -1.5 || x.velo[1] > 0.01; } } };
  }
  const NEG = [0.036, 0.031, 0.028], BLA = [0.72, 0.72, 0.72];
  const P1 = pluma({ b: V(W.x + 0.12, W.y + W.h / 2 + (W2 ? -0.45 : 0.25), W.z + 0.10), w: [1.35 * kw, 0.70], ab: [0.25, 0.20], in: [0.10 * wx, 0.013 * wx], sale: 0.85, ...(W2 ? { vap: 24, aire: 0.55, rasga: [0, 0.9, -0.20], hueco: 0.12, dos: { x: W2.x - W.x - 0.05, an: W2.w / W.w, sale: 0.25, j1: 1.45, j2: 1.35, junta: 5.5, red: 0.30 } } : {}), alto: 21, atras: 0.55, alb: NEG, vel: 3.4, esc: 0.17, sem: 0.13, orden: 10, plano: W2 ? 0.65 : 0.10, pared: true, muro });
  const P2 = pluma({ b: V(C.x + 0.04, C.y + y1 + 0.75, C.z), w: [0.30, 0.30], ab: [0.30, 0.22], abre: 0.25, in: [0.03 * wx, 0.006 * wx], sale: 0.0, alto: 17, atras: 0.4, alb: NEG, vel: 3.0, esc: 0.20, sem: 0.57, orden: 11, plano: 0.0, muro, ...(W2 ? { vap: 25, aire: 0.45, rasga: [1.5, 0.9, -0.08], hueco: 0.12, in: [0.10 * wx, 0.013 * wx] } : {}) });
  const VA = !W2 && pluma({ b: V(W.x + 0.05, W.y - 0.35, W.z + 0.12), w: [1.35 * kw, 0.80], ab: [0.25, 0.22], in: [0.16 * wx, 0.02 * wx], sale: 1.10, alto: 9, atras: 0.5, alb: BLA, vel: 2.6, esc: 0.40, sem: 0.31, orden: 24, dur: 2.4, con: 2.1, des: 0.26, glH: 1.2, plano: 0.16, pared: true, muro });
  const VB = !W2 && pluma({ b: V(C.x, C.y + y1 + 0.05, C.z), w: [0.85, 0.75], ab: [0.25, 0.25], in: [0.15 * wx, 0.02 * wx], sale: 0.1, alto: 8, atras: 0.5, alb: BLA, vel: 2.4, esc: 0.42, sem: 0.79, orden: 25, dur: 2.4, con: 2.1, des: 0.26, glH: 1.2, plano: C.f * 0.5 + 0.35, muro });

  // ================================================================ pavesas y gotas
  const KN = 420, kg = new THREE.InstancedBufferGeometry(), kP = new Float32Array(KN * 4), kQ = new Float32Array(KN * 4), uK = { uAlto: { value: 1920 } }; { const p = new THREE.PlaneGeometry(1, 1); kg.index = p.index; kg.setAttribute('position', p.getAttribute('position')); kg.setAttribute('iP', new THREE.InstancedBufferAttribute(kP, 4).setUsage(THREE.DynamicDrawUsage)); kg.setAttribute('iQ', new THREE.InstancedBufferAttribute(kQ, 4).setUsage(THREE.DynamicDrawUsage)); }
  const KM = new THREE.Mesh(kg, new THREE.ShaderMaterial({ uniforms: uK, vertexShader: KV, fragmentShader: KF, ...PREM })); KM.frustumCulled = false; KM.renderOrder = 18; G.add(KM); let kn = 0;
  const chispa = (x, y, z, r, edad, giro, al, lar) => { if (kn >= KN || al < 0.02) return; const o = kn++ * 4; kP.set([x, y, z, r], o); kQ.set([edad, giro, al, lar], o); };
  function sueltas(tau, ks, mos) {
    for (let e = 0; e < 2; e++) { const k = ks[e], N = e ? 80 : W2 ? 160 : 110;
      if (k > 0.03) for (let i = 0; i < N; i++) { const L = mx(1.0, 2.6, rnd(i * 2.7 + e * 50)), tt = tau + rnd(i * 4.9 + e) * 9, c = Math.floor(tt / L), a = tt - c * L, r = j => rnd(i * 3.1 + c * 7.7 + j * 1.9 + e * 33); if (r(9) > k) continue; const Q = W2 && i % 5 > 2 ? W2 : W, x0 = e ? C.x + (r(1) - 0.5) * 1.1 : Q.x + (r(1) - 0.5) * Q.w * 0.9, y0_ = e ? C.y + y1 + r(3) * 1.6 : Q.y + r(3) * (W2 ? 4.0 : 2.4), z0 = e ? C.z + (r(2) - 0.5) * 0.8 : Q.z + 0.25 + r(2) * 0.6;
        const vx = (r(5) - 0.42) * 1.7 + 0.5 * wx, vy = mx(1.2, 4.4, r(4)), x = x0 + vx * a + 0.22 * Math.sin(a * 5 + i) * Math.min(1, a), y = y0_ + vy * a - 0.35 * a * a, dx = vx + 1.1 * Math.cos(a * 5 + i), dy = vy - 0.7 * a; chispa(x, y, z0 + (e ? (r(6) - 0.5) * 0.9 : 0.35 * r(6)) * a, mx(0.007, 0.019, r(7) ** 2), a / L, Math.atan2(dy, dx) / TAU, sm(0, 0.08, a) * (1 - sm(0.55, 1, a / L)) * 0.95, mx(1.2, 2.6, r(8))); }
      const m = mos[e]; if (m > 0.03) for (let i = 0; i < (W2 && !e ? 84 : 46); i++) { const Q = i > 45 ? W2 : W; const L = 0.75, tt = tau * (e ? 0.9 : 1) + rnd(i * 5.3 + e * 9) * L, c = Math.floor(tt / L), a = tt - c * L, r = j => rnd(i * 2.9 + c * 5.1 + j * 1.7 + e * 21); if (r(4) > m * 0.8) continue; const cs = Math.floor(rnd(i * 1.9 + e) * 7) / 7 + 0.05 * r(1), f = 4.6 * a * a, sx = e ? C.x + mx(-0.68, 0.68, cs) : Q.x + mx(-0.56, 0.56, cs) * Q.w, yy = (e ? C.y + y1 - 0.12 - 0.4 * r(2) : r(2) < 0.45 ? Q.y + Q.h / 2 - 0.02 : Q.y - Q.h / 2 - 0.05) - f; if (e && yy < C.y) continue; chispa(sx, yy, e ? C.z + C.f * 0.52 : Q.z + 0.17, 0.0035 + 0.0035 * r(3), -1, 0.25, 0.42 * m * (1 - sm(0.8, 1, a / L)), 1.5 + 14 * a); } }
  }
  // ================================================================ luz: dos focos sin sombra
  const L1 = new THREE.PointLight(0xff9a4a, 0, 26, 1.8), L2 = new THREE.PointLight(0xff9a4a, 0, 22, 1.8); L1.position.set(W.x, W.y + W.h * 0.9, W.z + 1.5); const lx = W2 ? (W.x * W.w + W2.x * W2.w) / (W.w + W2.w) : W.x; if (W2) { L1.position.z = W.z + 2.3; L1.distance = 32; } L2.position.set(C.x, C.y + y1 + 1.3, C.z + 0.95); G.add(L1, L2);

  const L3 = new THREE.PointLight(0xff8a3c, 0, 9, 1.6); if (portal) { portal.luz ??= 16; L3.position.set(portal.x, portal.y + 1.15, portal.z + 0.9); G.add(L3); }
  const vis = [];
  function llama(L, T, tau, k, fr, k2 = 0) {
    vis.length = 0; if (Math.max(k, k2) > 0.01) for (const l of L) { const q = sm(l.th * 0.7, l.th * 0.7 + 0.55, l.v2 ? k2 : k); if (q < 0.03) continue; const lat = 1 + 0.07 * Math.sin(tau * l.f1 * TAU + l.p1) + 0.05 * Math.sin(tau * l.f1 * 2.7 * TAU + l.p1 * 2), e = lat * (0.42 + 0.58 * q), rf = W2 ? 0.050 * Math.sin(TAU * (0.31 * tau - 0.05 * l.x)) + 0.030 * Math.sin(TAU * (0.74 * tau - 0.09 * l.x) + 1.3) : 0;      // rf: las rachas pasan de una ventana a otra
      vis.push({ ...l, h: l.h * e, w: l.w * (0.72 + 0.28 * q), ex: (l.ex || 0) * e, ez: (l.ez || 0) * e, vx: (l.vx || 0) * e + l.h * e * rf, vz: (l.vz || 0) * e, k: q, d: (l.x - cw.x) * cf.x + (l.y - cw.y) * cf.y + (l.z + (l.ez ? 0.4 : 0) - cw.z) * cf.z }); }
    vis.sort((a, b) => b.d - a.d); T.pinta(vis, fr);
  }
  function set(t, cam, e = {}) {
    const kV = cl(e.kV ?? 1), kC = cl(e.kC ?? 1), vV = cl(e.vapV ?? 0), vC = cl(e.vapC ?? 0), q = cl(e.quemado ?? 1), kV2 = W2 ? Math.pow(kV, 0.72) : 0, tau = (e.reloj ?? t) + (W2 ? T0 : 0), fr = tau * 24, moV = cl(e.mojadoV ?? e.mojado ?? q * sm(0.75, 0.15, kV)), moC = cl(e.mojadoC ?? e.mojado ?? q * sm(0.75, 0.15, kC));
    cam.updateMatrixWorld(); cw.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(cf); renderer.getDrawingBufferSize(_s); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); inv.copy(vp).invert(); kn = 0;
    const par = (a, b) => 1 + 0.13 * Math.sin(TAU * 1.9 * tau + a) + 0.10 * Math.sin(TAU * 4.3 * tau + b) + 0.06 * Math.sin(TAU * 7.7 * tau + a * 2), pV = par(0, 1), pC = par(2, 3), pV2 = W2 ? par(4.1, 5.7) : 0;      // kV2: la segunda ventana cae un suspiro después
    UV.q.value = UC.q.value = q; UV.mo.value = moV; UC.mo.value = moC; UV.k.value = kV; UC.k.value = kC; UV.t.value = UC.t.value = tau; deforma(q);
    for (const H of [H1, H2]) if (H) { const u = H.uI, dos = H === H2; u.uK.value = (dos ? kV2 : kV) * mx(0.85, 1, (dos ? pV2 : pV) - 0.5); u.uT.value = tau + (dos ? 7.3 : 0); u.uCaL.value.set(cw.x - H.W.x, cw.y - H.W.y, cw.z - H.W.z); u.uVa.value = vV; } if (W2) uS.uK2.value = kV2 * pV2; uS.uQ.value = sm(0, 0.8, q); uS.uMo.value = moV; uS.uK.value = kV * pV; uS.uT.value = tau; uF.uQ.value = q; uF.uMo.value = moC;
    if (portal) { const kP = cl(e.kP ?? 0), pP = par(1.7, 3.3); llama(FP, LP, tau, kP, fr); L3.intensity = portal.luz * kP * pP; L3.position.x = portal.x + 0.25 * Math.sin(TAU * 1.5 * tau); }
    llama(FD, LD, tau, kV, fr, kV2); llama(FV, LV_, tau, kV, fr, kV2); llama(FC, LC, tau, kC, fr);
    vis.length = 0; for (const l of HI) { const k = q * (1 - sm(0.0, 0.45, l.ve ? kV : kC)) * (1 - 0.75 * sm(0.2, 0.8, l.ve ? vV : vC)) * l.fz * 0.95; if (k > 0.02) vis.push({ ...l, tono: l.ve ? 0.72 : 0.50, vx: 0.20 * l.h * wx, vz: l.ve ? 0.10 * l.h : -0.03 * l.h, k }); } LHI.pinta(vis, fr);
    // con dos ventanas, cada columna lleva dentro su vapor: mientras arde, humo negro; al caer la llama, el vapor blanco sale a lo grande de las bocas y lo empuja hacia arriba; lo que quedaba arriba se deshace y al final solo humea un poco
    const nube = (P, k, v, g, o) => { const u = P.u, s = v > 0 ? Math.max(Math.pow(v, 0.6), 1 - sm(0, 0.12, k)) : 0, hasta = mx(-3, o.sube, s), clara = sm(0.1, 0.75, v); u.uRoH.value.w = sm(0.3, 0.8, v); u.uB.value.y = P.y0 - o.baja * sm(0, 0.5, v); u.uRom.value = 0.6 * sm(0.75, 0.0, k); u.uGloC.value.set(1.0, 0.30, 0.050).multiplyScalar(0.34 * k * g);
      u.uVf.value.set(hasta, 0, 0, 0.45 * (1 - sm(0.1, 0.8, v))); u.uBla.value.set(1, 0.99, 0.975).multiplyScalar(mx(0.56, 0.84, clara));
      P.pinta(tau, o.den * Math.max(sm(0.0, 0.55, k), 0.75 * sm(0.35, 0.95, v)), { denV: (2.1 * sm(0.08, 1, v) + 1.1 * sm(0, 0.1, v)) * o.cuerpo, alto: mx(o.queda, o.alto, Math.max(sm(0, 0.3, k), sm(0.3, 0.9, v))), ancho: mx(-o.w0 * sm(0, 0.1, v), o.ancho, sm(0.1, 0.7, v)), baja: o.baja, hasta, velo: [o.velo, o.tapa * k] }); };
    if (W2) { nube(P1, Math.max(kV, kV2), vV, pV, { den: 6.5, alto: 21, queda: 8, sube: 9.2, ancho: 0.7, w0: 0.75, baja: 0.65, velo: 3.4, tapa: 0.40, cuerpo: 1 }); nube(P2, kC, vC, pC, { den: 2.4, alto: 15, queda: 5.5, sube: 5, ancho: 0.40, w0: 0.12, baja: 0.7, velo: 2.6, tapa: 0, cuerpo: 1.5 }); }
    const hum = (P, k, v, g) => { P.u.uB.value.y = P.y0 + 2.6 * (1 - sm(0.0, 0.8, k));      // al morir el fuego, el humo negro se despega y se va
      P.u.uRom.value = 0.7 * sm(0.75, 0.0, k); P.u.uGloC.value.set(1.0, 0.30, 0.050).multiplyScalar(0.30 * k * g); P.pinta(tau, 6.5 * sm(0.0, 0.55, k)); }; if (!W2) { hum(P1, kV, vV, pV); hum(P2, kC, vC, pC); }
    const vap = (P, v, k, g) => { P.u.uRom.value = 1.0 * (1 - sm(0.0, 0.85, v)); P.u.uGloC.value.set(1.0, 0.38, 0.10).multiplyScalar(0.35 * k * g); P.pinta(tau, 1.25 * sm(0.0, 0.6, v)); }; if (!W2) { vap(VA, vV, kV, pV); vap(VB, vC, kC, pC); }
    sueltas(tau, [kV, kC], [moV, moC]); kg.instanceCount = kn; KM.visible = kn > 0; kg.attributes.iP.needsUpdate = kg.attributes.iQ.needsUpdate = true; uK.uAlto.value = _s.y;
    L1.intensity = (W2 ? 20 : 24) * kV * (W2 ? 0.6 * pV + 0.4 * pV2 : pV); L2.intensity = 15 * kC * pC; L1.position.x = lx + 0.25 * Math.sin(TAU * 1.3 * tau); L2.position.x = C.x + 0.15 * Math.sin(TAU * 1.6 * tau + 1);
  }
  return { G, set, tR, luces: [L1, L2, L3], contenedor: GC, habitacion: GV, habitacion2: H2 && H2.GV };
}
