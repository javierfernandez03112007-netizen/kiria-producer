// CAMILLAS DE RESCATE CON CUERDA (realistas, para primeros planos de 1,5–3 m y planos medios de 8–15 m). three.js r170.
//   NIDO (barquilla / cesta de rescate), NEST (camilla de espacios confinados con equilibrador) y NEIL ROBERTSON (lona con
//   tablillas que envuelve al herido). Genéricas: sin marcas, logotipos ni textos.
// Ver la cabecera de cada make* para el marco local, los parámetros de set() y los puntos que devuelve. Unidades: METROS.
// Necesita el kit de realismo (R) con los cuerpos cargados (await R.cargarCuerpos()) si paciente = true.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, t) => a + (b - a) * t;
const n3 = (x, y, z) => V(x, y, z).normalize();

// ================================================================== TEXTURAS PROCEDURALES (una vez por página)
function vnoise(W, H, px, py, seed, out, amp) {          // ruido de valor periódico (repite en los bordes) sumado a out
  const L = new Float32Array(px * py); for (let i = 0; i < L.length; i++) L[i] = rnd(seed * 31.7 + i * 1.37);
  for (let y = 0; y < H; y++) {
    const fy = y / H * py, j0 = Math.floor(fy), t = fy - j0, sy = t * t * (3 - 2 * t), r0 = j0 * px, r1 = ((j0 + 1) % py) * px;
    for (let x = 0; x < W; x++) {
      const fx = x / W * px, i0 = Math.floor(fx), u = fx - i0, sx = u * u * (3 - 2 * u), i1 = (i0 + 1) % px;
      const a = L[r0 + i0], b = L[r0 + i1], c = L[r1 + i0], d = L[r1 + i1];
      out[y * W + x] += amp * (a + (b - a) * sx + (c - a + (d - c - b + a) * sx) * sy);
    }
  }
}
function fbm(W, H, px, py, oct, seed) { const o = new Float32Array(W * H); let a = 1; for (let k = 0; k < oct; k++, a *= 0.5) vnoise(W, H, px << k, py << k, seed + k * 17, o, a); return rango(o); }
function rango(a) { let mn = 1e9, mx = -1e9; for (const v of a) { if (v < mn) mn = v; if (v > mx) mx = v; } for (let i = 0; i < a.length; i++) a[i] = (a[i] - mn) / (mx - mn + 1e-9); return a; }
function dataTex(d, w, h, srgb = false) {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// mapa de normales (RGB, convenio de three: +V = verde) + altura (A) a partir de un campo de alturas periódico
function texNormal(h, W, H, k) {
  const d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const dx = h[y * W + (x + 1) % W] - h[y * W + (x + W - 1) % W], dy = h[((y + 1) % H) * W + x] - h[((y + H - 1) % H) * W + x];
    const nx = -dx * k, ny = -dy * k, l = Math.hypot(nx, ny, 1);
    d[i * 4] = (nx / l * 0.5 + 0.5) * 255; d[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; d[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; d[i * 4 + 3] = cl(h[i]) * 255;
  }
  return dataTex(d, W, H);
}
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  // RUIDO 256² (se repite cada ~0,5–1 m según el material): R grande, G medio, B fino, A manchas (suciedad, agua)
  {
    const N = 256, a = fbm(N, N, 3, 3, 5, 1), b = fbm(N, N, 12, 12, 4, 2), c = fbm(N, N, 48, 48, 2, 3), m = fbm(N, N, 5, 5, 6, 4);
    const d = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = m[i] * 255; }
    TX.ruido = dataTex(d, N, N);
  }
  // MARCAS 512² (≈ 0,35 m): R rayas finas, G roces anchos, B golpes y desconchones pequeños, A motas. + sus normales
  {
    const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const capa = (n, dibuja, blur = 0) => {
      g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighten';
      if (blur) g.filter = `blur(${blur}px)`;
      for (let i = 0; i < n; i++) { const r = dibuja(i); for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); r(); g.restore(); } }
      const im = g.getImageData(0, 0, S, S).data; g.filter = 'none'; return im;
    };
    g.lineCap = 'round';
    const rayas = capa(420, i => {
      const v = Math.round(255 * (0.15 + 0.85 * rnd(i * 4.1 + 11))), x0 = rnd(i * 2.3 + 1) * S, y0 = rnd(i * 5.9 + 2) * S;
      const ang = (rnd(i * 3.3 + 4) < 0.6 ? 0.25 : 1) * (rnd(i * 1.9 + 6) - 0.5) * Math.PI;
      const len = 6 + 160 * rnd(i * 7.3 + 9) ** 2, w = 0.5 + 1.4 * rnd(i * 8.1 + 3) ** 3, b = (rnd(i * 6.6) - 0.5) * 0.3 * len;
      const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
      return () => { g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + dx / 2 - Math.sin(ang) * b, y0 + dy / 2 + Math.cos(ang) * b, x0 + dx, y0 + dy); g.stroke(); };
    });
    const roces = capa(70, i => {
      const v = Math.round(255 * (0.3 + 0.7 * rnd(i * 3.7 + 1))), x0 = rnd(i * 9.3 + 3) * S, y0 = rnd(i * 2.9 + 8) * S, ang = (rnd(i * 4.4) - 0.5) * 0.8;
      const len = 20 + 90 * rnd(i * 1.3 + 5), w = 6 + 22 * rnd(i * 5.1 + 2);
      return () => { g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); g.stroke(); };
    }, 5);
    const golpes = capa(380, i => {
      const v = Math.round(255 * (0.2 + 0.8 * rnd(i * 4.7 + 13))), cx = rnd(i * 2.9 + 7) * S, cy = rnd(i * 6.1 + 3) * S;
      const r = 0.6 + 6 * rnd(i * 3.7 + 2) ** 3, n = 6 + Math.floor(rnd(i * 1.7) * 6), rot = rnd(i * 1.1) * TAU;
      return () => { g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); for (let k = 0; k < n; k++) { const a = rot + k / n * TAU, rr = r * (0.5 + 0.6 * rnd(i * 13 + k)); const X = cx + Math.cos(a) * rr, Y = cy + Math.sin(a) * rr; k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); g.fill(); };
    });
    const motas = capa(900, i => { const v = Math.round(255 * rnd(i * 5.5 + 1)), cx = rnd(i * 7.1 + 2) * S, cy = rnd(i * 3.3 + 9) * S, r = 0.4 + 1.3 * rnd(i * 2.2) ** 2; return () => { g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }; });
    const d = new Uint8Array(S * S * 4), h = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      d[i * 4] = rayas[i * 4]; d[i * 4 + 1] = roces[i * 4]; d[i * 4 + 2] = golpes[i * 4]; d[i * 4 + 3] = motas[i * 4];
      h[i] = 0.5 - 0.35 * rayas[i * 4] / 255 - 0.25 * golpes[i * 4] / 255;
    }
    TX.marcas = dataTex(d, S, S);
    TX.marcasN = texNormal(h, S, S, 3.0);
  }
  // CINCHA (cinta de poliéster) 64² = 6 × 6 mm: sarga (cordoncillos en diagonal) e hilos de la urdimbre
  {
    const N = 64, h = new Float32Array(N * N), f = fbm(N, N, 16, 16, 2, 9);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, r = 0.5 + 0.5 * Math.cos(TAU * (8 * u + 2 * v)), w = 0.6 + 0.4 * Math.cos(TAU * 16 * v);
      h[y * N + x] = 0.15 + 0.6 * r * w + 0.25 * f[y * N + x];
    }
    TX.cincha = texNormal(h, N, N, 2.2);
  }
  // LONA de algodón (tafetán) 128² = 8 × 8 mm: hilos de 1 mm que pasan por encima y por debajo
  {
    const N = 128, h = new Float32Array(N * N), f = fbm(N, N, 32, 32, 2, 13), g2 = fbm(N, N, 8, 8, 2, 14), n = 8;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v);
      const pa = Math.cos(Math.PI * (v - j - 0.5)) ** 2 * (0.55 + 0.45 * Math.cos(Math.PI * (u + j)));        // hilo de urdimbre (a lo largo de u)
      const pb = Math.cos(Math.PI * (u - i - 0.5)) ** 2 * (0.55 + 0.45 * Math.cos(Math.PI * (v + i + 1)));    // trama (a lo largo de v)
      h[y * N + x] = Math.max(pa, pb) * (0.8 + 0.2 * g2[y * N + x]) + 0.12 * f[y * N + x];
    }
    TX.lona = texNormal(h, N, N, 3.0);
  }
  // NAILON RIPSTOP con recubrimiento 128² = 6 × 6 mm: tejido fino y un hilo grueso cada 6 mm (la cuadrícula)
  {
    const N = 128, h = new Float32Array(N * N), f = fbm(N, N, 32, 32, 2, 21);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, fino = 0.5 + 0.25 * Math.cos(TAU * 24 * u) * Math.cos(TAU * 24 * v);
      const gr = Math.max(Math.exp(-(((Math.min(u, 1 - u)) * N / 2.2) ** 2)), Math.exp(-(((Math.min(v, 1 - v)) * N / 2.2) ** 2)));
      h[y * N + x] = 0.35 * fino + 0.55 * gr + 0.1 * f[y * N + x];
    }
    TX.rip = texNormal(h, N, N, 1.6);
  }
  // ESPUMA de célula cerrada 128² = 20 × 20 mm: poros
  {
    const N = 128, h = new Float32Array(N * N).fill(1), f = fbm(N, N, 16, 16, 3, 31);
    for (let k = 0; k < 260; k++) {
      const cx = rnd(k * 3.1) * N, cy = rnd(k * 7.7 + 1) * N, r = 0.6 + 2.2 * rnd(k * 1.3 + 2) ** 2;
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) { const i = ((y % N + N) % N) * N + ((x % N + N) % N); h[i] = Math.min(h[i], 0.35 + 0.65 * d * d); }
      }
    }
    for (let i = 0; i < N * N; i++) h[i] = h[i] * 0.8 + 0.2 * f[i];
    TX.espuma = texNormal(h, N, N, 1.4);
  }
  // CUERDA de tres cabos 64² (u = un paso de la colcha, v = una vuelta): cabos en hélice y sus fibras
  {
    const N = 64, h = new Float32Array(N * N), f = fbm(N, N, 32, 8, 2, 41);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, w = ((3 * (v + u)) % 1 + 1) % 1, cab = Math.pow(Math.sin(Math.PI * w), 0.55);
      const fib = 0.5 + 0.5 * Math.cos(TAU * (5 * w * 3 - 6 * u * 3));
      h[y * N + x] = cab * (0.82 + 0.12 * fib) + 0.06 * f[y * N + x];
    }
    TX.cuerda = texNormal(h, N, N, 2.6);
  }
  // CORDINO trenzado (kernmantle) 64² (u = 6 mm a lo largo, v = una vuelta): dos familias de husos que se cruzan
  {
    const N = 64, h = new Float32Array(N * N), f = fbm(N, N, 16, 16, 2, 51);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, A = 8 * v + 2 * u, B = 8 * v - 2 * u, fa = A - Math.floor(A), fb = B - Math.floor(B);
      const ha = Math.sin(Math.PI * fa), hb = Math.sin(Math.PI * fb), par = (Math.floor(A) + Math.floor(B)) & 1;
      h[y * N + x] = (par ? Math.max(ha, 0.55 * hb) : Math.max(0.55 * ha, hb)) * 0.9 + 0.1 * f[y * N + x];
    }
    TX.trenza = texNormal(h, N, N, 2.0);
  }
  // PESPUNTE 64 × 16 (u = una puntada de 4 mm, v = 1,2 mm de ancho): alfa = hilo
  {
    const W = 64, H = 16, d = new Uint8Array(W * H * 4), h = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W, v = (y + 0.5) / H, e = Math.abs(u - 0.5) / 0.36, c = Math.abs(v - 0.5) / 0.32;
      const a = e < 1 && c < 1 ? Math.sqrt(1 - e * e) * Math.sqrt(1 - c * c) : 0; h[y * W + x] = a;
    }
    const nt = texNormal(h, W, H, 1.5); const nd = nt.image.data;
    for (let i = 0; i < W * H; i++) { d[i * 4] = nd[i * 4]; d[i * 4 + 1] = nd[i * 4 + 1]; d[i * 4 + 2] = nd[i * 4 + 2]; d[i * 4 + 3] = h[i] > 0.12 ? 255 : 0; }
    TX.pespunte = dataTex(d, W, H); TX.pespunte.minFilter = THREE.LinearFilter; TX.pespunte.generateMipmaps = false;
  }
  return TX;
}
function rep(t, mu, mv = mu) { const c = t.clone(); c.repeat.set(1 / mu, 1 / mv); c.needsUpdate = true; return c; }

// ================================================================== MATERIALES
// Un solo «añadido» de sombreado para todo: variación de color (ruido), manchas de suciedad, rayas y roces (marcas) y,
// en los plásticos, blanqueado de las rayas. UV en METROS. k: { var, sucio, rayas, roces } y escalas (m por baldosa).
const F_PARS = /* glsl */`
uniform sampler2D tRuido, tMarcas; uniform vec4 uK; uniform vec3 uSucioC, uRayaC; uniform vec3 uEsc; uniform vec3 uR;
varying vec2 vUm; varying vec3 vPl;`;
const F_COL = /* glsl */`
  vec4 Rn = texture2D(tRuido, vUm / uEsc.x), Rf = texture2D(tRuido, vUm / uEsc.y + 0.37);
  vec4 Mk = texture2D(tMarcas, vUm / uEsc.z);
  float vari = (Rn.r - 0.5) * 0.55 + (Rf.g - 0.5) * 0.35 + (Rf.b - 0.5) * 0.25;
  diffuseColor.rgb *= 1.0 + uK.x * vari;
  float sucio = smoothstep(0.42, 0.9, Rn.a * 0.75 + Rf.g * 0.25 + uK.y * 0.25) * uK.y;
#ifdef SUCIO_BAJO
  sucio = max(sucio, uK.y * (1.0 - smoothstep(-0.02, 0.09, vPl.y)) * (0.55 + 0.45 * Rf.r));
#endif
  diffuseColor.rgb = mix(diffuseColor.rgb, uSucioC * (0.8 + 0.4 * Rf.b), clamp(sucio, 0.0, 1.0) * 0.75);
  float raya = smoothstep(0.25, 0.75, Mk.r) * uK.z, roce = Mk.g * uK.w, golpe = smoothstep(0.3, 0.8, Mk.b) * uK.z;
  diffuseColor.rgb = mix(diffuseColor.rgb, uRayaC, clamp(raya * 0.55 + roce * 0.35 + golpe * 0.4, 0.0, 1.0));
  diffuseColor.rgb *= 1.0 - 0.18 * smoothstep(0.6, 1.0, Mk.a) * uK.y;`;
const F_ROUGH = /* glsl */`
  float roughnessFactor = clamp(uR.x + uR.y * (Rf.g - 0.5) + sucio * 0.3 + (raya + roce) * uR.z, 0.04, 1.0);`;
function matBase(o) {
  const T = texturas();
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0x888888, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0 });
  if (o.normal) { m.normalMap = rep(T[o.normal], ...(o.tile || [0.01, 0.01])); m.normalScale = new THREE.Vector2(o.nk ?? 1, o.nk ?? 1); }
  if (o.side) m.side = o.side;
  const U = {
    tRuido: { value: T.ruido }, tMarcas: { value: T.marcas },
    uK: { value: new THREE.Vector4(o.var ?? 0.15, o.sucio ?? 0.3, o.rayas ?? 0, o.roces ?? 0) },
    uSucioC: { value: new THREE.Color(o.sucioC ?? 0x3d342a) }, uRayaC: { value: new THREE.Color(o.rayaC ?? 0xdddddd) },
    uEsc: { value: new THREE.Vector3(...(o.esc || [0.8, 0.25, 0.3])) },
    uR: { value: new THREE.Vector3(o.rough ?? 0.6, o.roughVar ?? 0.12, o.roughRaya ?? 0.2) },
  };
  m.userData.U = U;
  const defs = (o.defines || []).map(d => `#define ${d}`).join('\n');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUm; varying vec3 vPl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUm = uv; vPl = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${defs}\n${F_PARS}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + F_COL)
      .replace('#include <roughnessmap_fragment>', F_ROUGH);
  };
  m.customProgramCacheKey = () => 'cc1' + defs + (o.normal ? 'N' : '');
  return m;
}
const MAT = {};
function materiales() {
  if (MAT.ok) return MAT;
  MAT.ok = true;
  // polietileno naranja de la barquilla (rayas blanquecinas, roces y polvo; más sucio abajo)
  MAT.pe = matBase({ color: 0xd2501a, rough: 0.5, roughVar: 0.14, roughRaya: 0.18, var: 0.12, sucio: 0.38, rayas: 0.22, roces: 0.32, sucioC: 0x4a3c2e, rayaC: 0xdf9f7c, esc: [0.9, 0.3, 0.5], normal: 'marcasN', tile: [0.5, 0.5], nk: 0.14, defines: ['SUCIO_BAJO'] });
  MAT.peDentro = matBase({ color: 0xc94a17, rough: 0.55, roughVar: 0.12, roughRaya: 0.15, var: 0.1, sucio: 0.45, rayas: 0.18, roces: 0.35, sucioC: 0x4a3c2e, rayaC: 0xd99a78, esc: [0.9, 0.3, 0.5], normal: 'marcasN', tile: [0.5, 0.5], nk: 0.12 });
  // aluminio (tubo, abrazaderas, remaches): rayas brillantes
  MAT.alu = matBase({ color: 0xb9bdc2, rough: 0.36, roughVar: 0.1, roughRaya: -0.12, metal: 1, var: 0.08, sucio: 0.28, rayas: 0.6, roces: 0.3, sucioC: 0x55504a, rayaC: 0xe6e8ea, esc: [0.7, 0.2, 0.18], normal: 'marcasN', tile: [0.18, 0.18], nk: 0.25 });
  MAT.acero = matBase({ color: 0x9a9da1, rough: 0.3, roughVar: 0.08, roughRaya: -0.1, metal: 1, var: 0.06, sucio: 0.2, rayas: 0.4, roces: 0.2, sucioC: 0x4c4741, rayaC: 0xd9dbde, esc: [0.3, 0.08, 0.06], normal: 'marcasN', tile: [0.06, 0.06], nk: 0.2 });
  MAT.aceroOscuro = matBase({ color: 0x55585c, rough: 0.34, metal: 1, var: 0.08, sucio: 0.2, rayas: 0.3, sucioC: 0x3a3530, rayaC: 0xb8bbbe, esc: [0.3, 0.08, 0.06], normal: 'marcasN', tile: [0.06, 0.06], nk: 0.2 });
  return MAT;
}
// cinta (poliéster), con su color; la suciedad sale en manchas
function matCincha(color, o = {}) { return matBase({ color, rough: o.rough ?? 0.78, roughVar: 0.1, var: o.var ?? 0.12, sucio: o.sucio ?? 0.3, rayas: 0, roces: 0.25, rayaC: o.rayaC ?? 0x9a9a9a, sucioC: 0x3b342c, esc: [0.6, 0.15, 0.2], normal: 'cincha', tile: [0.006, 0.006], nk: o.nk ?? 0.9 }); }

// ================================================================== GEOMETRÍA
class Bld {                                              // acumula vértices (posición, normal, uv en metros) e índices
  constructor() { this.P = []; this.N = []; this.U = []; this.I = []; }
  get n() { return this.P.length / 3; }
  v(p, n, u, v) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.U.push(u, v); return this.n - 1; }
  q(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); return g;
  }
}
// marcos que no giran (transporte paralelo) a lo largo de una polilínea: T tangente, A y B ejes del perfil (A × B = T)
function marcos(pts, ref = V(0, 1, 0)) {
  const n = pts.length, T = [], A = [], B = [];
  for (let i = 0; i < n; i++) T.push(pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize());
  let a = ref.clone().addScaledVector(T[0], -ref.dot(T[0]));
  if (a.lengthSq() < 1e-8) a = Math.abs(T[0].y) < 0.9 ? V(0, 1, 0).cross(T[0]) : V(1, 0, 0).cross(T[0]);
  a.normalize();
  const q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    if (i) { q.setFromUnitVectors(T[i - 1], T[i]); a.applyQuaternion(q); a.addScaledVector(T[i], -a.dot(T[i])).normalize(); }
    A.push(a.clone()); B.push(T[i].clone().cross(a).normalize());
  }
  return { T, A, B };
}
// barrido de un perfil a lo largo de pts con los ejes A, B de cada punto. perfil = lista de tramos; cada tramo, lista de
// [a, b, na, nb, v] (punto = p + A·a + B·b, normal = A·na + B·nb, v = coordenada de textura). Tramos en sentido antihorario.
function barrer(Bd, pts, A, B, perfil, o = {}) {
  const n = pts.length; let s = o.u0 ?? 0; const us = [];
  for (let i = 0; i < n; i++) { if (i) s += pts[i].distanceTo(pts[i - 1]) * (o.uk ?? 1); us.push(s); }
  const p = V(), nn = V();
  for (const tr of perfil) {
    const m = tr.length, base = Bd.n;
    for (let i = 0; i < n; i++) for (const [a, b, na, nb, v] of tr) {
      p.copy(pts[i]).addScaledVector(A[i], a).addScaledVector(B[i], b);
      nn.copy(A[i]).multiplyScalar(na).addScaledVector(B[i], nb).normalize();
      Bd.v(p, nn, us[i], v);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = base + i * m + j, b = a + m; Bd.q(a, a + 1, b + 1, b); }
  }
  return us[n - 1];
}
// perfil de una cinta: ancho w (en A), grueso t (en B), cantos algo redondeados (las normales de la cara de arriba se abren)
function perfilCinta(w, t) {
  const h = w / 2, e = t / 2;
  return [
    [[h, -e, 1, 0, 0], [h, e, 1, 0, t]],
    [[h, e, 0.45, 1, 0], [h * 0.8, e, 0.08, 1, w * 0.1], [0, e, 0, 1, w * 0.5], [-h * 0.8, e, -0.08, 1, w * 0.9], [-h, e, -0.45, 1, w]],
    [[-h, e, -1, 0, 0], [-h, -e, -1, 0, t]],
    [[-h, -e, -0.45, -1, 0], [0, -e, 0, -1, w * 0.5], [h, -e, 0.45, -1, w]],
  ];
}
// perfil de una chapa fina (4 caras planas, sin redondeo)
function perfilChapa(w, t) { const h = w / 2, e = t / 2; return [[[h, -e, 1, 0, 0], [h, e, 1, 0, t]], [[h, e, 0, 1, 0], [-h, e, 0, 1, w]], [[-h, e, -1, 0, 0], [-h, -e, -1, 0, t]], [[-h, -e, 0, -1, 0], [h, -e, 0, -1, w]]]; }
function perfilCirculo(r, nr, vk = 1) { const tr = []; for (let k = 0; k <= nr; k++) { const a = k / nr * TAU; tr.push([Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a), k / nr * vk]); } return [tr]; }
// tapa plana de una cinta (extremo cortado)
function tapaCinta(Bd, p, T, A, B, w, t, haciaFuera) {
  const s = haciaFuera ? 1 : -1, n = T.clone().multiplyScalar(s), c = [[w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2], [-w / 2, -t / 2]];
  const ids = c.map(([a, b]) => Bd.v(p.clone().addScaledVector(A, a).addScaledVector(B, b), n, a, b));
  if (s > 0) Bd.q(ids[0], ids[1], ids[2], ids[3]); else Bd.q(ids[0], ids[3], ids[2], ids[1]);
}
// remuestrea una polilínea cada «paso» metros (conserva los extremos)
function remuestrear(pts, paso) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = cum[cum.length - 1], n = Math.max(2, Math.ceil(L / paso) + 1), out = []; let j = 1;
  for (let k = 0; k < n; k++) {
    const s = L * k / (n - 1); while (j < pts.length - 1 && cum[j] < s) j++;
    const f = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1); out.push(pts[j - 1].clone().lerp(pts[j], cl(f)));
  }
  return out;
}
// quita puntos casi alineados (una cinta recta no necesita un anillo cada 6 mm)
function simplificar(pts, ang = 0.035, dmax = 0.08) {
  const o = [pts[0]]; let last = pts[0];
  for (let i = 1; i < pts.length - 1; i++) { const a = pts[i].clone().sub(last), b = pts[i + 1].clone().sub(pts[i]); if (a.length() > dmax || a.angleTo(b) > ang) { o.push(pts[i]); last = pts[i]; } }
  o.push(pts[pts.length - 1]); return o;
}
// suaviza una polilínea (media de vecinos), sin mover los extremos
function suavizar(pts, it = 2, k = 0.5) {
  let p = pts.map(q => q.clone());
  for (let r = 0; r < it; r++) { const o = p.map(q => q.clone()); for (let i = 1; i < p.length - 1; i++) o[i].copy(p[i]).lerp(p[i - 1].clone().add(p[i + 1]).multiplyScalar(0.5), k); p = o; }
  return p;
}
// uv de las geometrías de three ([0, 1]) → metros
function uvMetros(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }
// deja solo posición, normal y uv, sin índice (para poder unir geometrías de three y propias)
function limpia(g) { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; }
function tris(obj) { let t = 0; obj.traverse(o => { if (o.isMesh && o.visible && o.geometry.attributes.position) { const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return Math.round(t); }

// ------------------------------------------------------------------ envolvente convexa 2D (cadena superior / completa)
function casco2D(P) {                                     // P: [[x, y], ...] → envolvente en sentido antihorario
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
// cadena superior de la envolvente de P, de izquierda (x mínima) a derecha
function cadenaSup(P) {
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const up = [];
  for (const q of p) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) >= 0) up.pop(); up.push(q); }
  return up;
}

// ------------------------------------------------------------------ mapa de alturas (rejilla XZ, máximo de y)
class Alturas {
  constructor(x0, x1, z0, z1, paso = 0.01) {
    this.x0 = x0; this.z0 = z0; this.p = paso; this.nx = Math.ceil((x1 - x0) / paso) + 1; this.nz = Math.ceil((z1 - z0) / paso) + 1;
    this.h = new Float32Array(this.nx * this.nz).fill(-1e9);
  }
  punto(x, y, z) { const i = Math.round((x - this.x0) / this.p), k = Math.round((z - this.z0) / this.p); if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) return; const j = k * this.nx + i; if (y > this.h[j]) this.h[j] = y; }
  // triángulos de una geometría (con la matriz M): se rellena cada celda cuyo centro cae dentro
  geometria(g, M) {
    const P = g.attributes.position, I = g.index, a = V(), b = V(), c = V(), n = I ? I.count : P.count;
    for (let t = 0; t < n; t += 3) {
      a.fromBufferAttribute(P, I ? I.getX(t) : t); b.fromBufferAttribute(P, I ? I.getX(t + 1) : t + 1); c.fromBufferAttribute(P, I ? I.getX(t + 2) : t + 2);
      if (M) { a.applyMatrix4(M); b.applyMatrix4(M); c.applyMatrix4(M); }
      this.tri(a, b, c);
    }
  }
  tri(a, b, c) {
    const p = this.p, i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - this.x0) / p)), i1 = Math.min(this.nx - 1, Math.floor((Math.max(a.x, b.x, c.x) - this.x0) / p));
    const k0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - this.z0) / p)), k1 = Math.min(this.nz - 1, Math.floor((Math.max(a.z, b.z, c.z) - this.z0) / p));
    const d = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const x = this.x0 + i * p, z = this.z0 + k * p;
      if (Math.abs(d) < 1e-12) { this.punto(x, Math.max(a.y, b.y, c.y), z); continue; }
      const l1 = ((b.x - x) * (c.z - z) - (c.x - x) * (b.z - z)) / d, l2 = ((c.x - x) * (a.z - z) - (a.x - x) * (c.z - z)) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) { const j = k * this.nx + i, y = l1 * a.y + l2 * b.y + l3 * c.y; if (y > this.h[j]) this.h[j] = y; }
    }
  }
  en(x, z) { const i = Math.round((x - this.x0) / this.p), k = Math.round((z - this.z0) / this.p); if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) return -1e9; return this.h[k * this.nx + i]; }
  // máximo en un rectángulo alrededor de (x, z) (para una cinta de ancho w)
  max(x, z, rx, rz) {
    let m = -1e9; const p = this.p;
    for (let k = Math.round((z - rz - this.z0) / p); k <= Math.round((z + rz - this.z0) / p); k++) for (let i = Math.round((x - rx - this.x0) / p); i <= Math.round((x + rx - this.x0) / p); i++) {
      if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) continue; const v = this.h[k * this.nx + i]; if (v > m) m = v;
    }
    return m;
  }
}

// ================================================================== EL HERIDO (persona del kit, tumbada boca arriba)
// Pose «depie» del kit con los brazos pegados al cuerpo (los codos algo atrás: al tumbarse apoyan en la camilla) y la
// cabeza recta. Marco de la camilla: cabeza hacia −X, cara hacia +Y; el lado izquierdo del herido queda en −Z.
const TUMBAR = new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0));
function herido(R, o = {}) {
  const P = R.curioso({ seed: o.seed ?? 4, movil: false, ...(o.ropa || {}) });
  P.posar('depie');
  if (o.brazos === 'cruzados') {
    // manos sobre el vientre (antebrazos apoyados, el izquierdo algo más arriba, sin montarse): la camilla queda tan
    // estrecha como los hombros y no más alta que el pecho
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      P.apuntar([`upperarm01.${s}`, `upperarm02.${s}`], n3(sg * 0.05, -1, 0.1));
      P.apuntar([`lowerarm01.${s}`, `lowerarm02.${s}`], sg > 0 ? n3(-1, 0.3, 0.3) : n3(1, -0.12, 0.32));
      P.apuntar([`wrist.${s}`], sg > 0 ? n3(-1, 0.25, -0.1) : n3(1, -0.1, -0.1));
      P.puño(s, 0.35);
    }
  } else for (const [s, sg] of [['L', 1], ['R', -1]]) {
    P.apuntar([`upperarm01.${s}`, `upperarm02.${s}`], n3(sg * (o.abre ?? 0.06), -1, -0.03));
    P.apuntar([`lowerarm01.${s}`, `lowerarm02.${s}`], n3(-sg * 0.035, -1, 0.04));
    P.apuntar([`wrist.${s}`], n3(-sg * 0.04, -1, 0.03));
    P.puño(s, 0.28);
  }
  // pies: rectos (apoyados en el reposapiés) o relajados (caen hacia fuera, con la punta algo estirada)
  if (o.pies === 'relajados') { P.apuntar(['foot.L'], n3(0.15, -0.65, 0.75)); P.apuntar(['foot.R'], n3(-0.15, -0.65, 0.75)); }
  else if (o.pies !== false) { P.apuntar(['foot.L'], n3(0.09, -0.25, 1)); P.apuntar(['foot.R'], n3(-0.09, -0.25, 1)); }
  P.mesh.updateMatrixWorld(true); P.mesh.skeleton.update();
  return P;
}
// puntos de la malla posada (marco de la persona) + los de los objetos pegados a los huesos (casco…)
function nubeHerido(P) {
  P.G.updateMatrixWorld(true);
  const g = P.mesh.geometry, n = g.attributes.position.count, v = V(), out = [];
  for (let i = 0; i < n; i++) { P.mesh.getVertexPosition(i, v); out.push(v.x, v.y, v.z); }
  P.nCuerpo = n;
  for (const e of P.extra) e.traverse(m => {
    if (!m.isMesh) return; const pa = m.geometry.attributes.position;
    for (let i = 0; i < pa.count; i += 2) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); P.G.worldToLocal(v); out.push(v.x, v.y, v.z); }
  });
  return new Float32Array(out);
}
// casco de rescate (de escalada, blanco) con la pantalla ahumada bajada, ajustada a la cara (no se ve la cara de maniquí).
// Las medidas salen de la propia cabeza (vértices de la malla en el marco del hueso de la cabeza).
function cascoRescate(P, color = 0xf2f1ec, o = {}) {
  const G = new THREE.Group(); G.name = 'casco';
  P.pegar(G, 'head', V(0, 0, 0)); P.G.updateMatrixWorld(true);
  const g = P.mesh.geometry, n = g.attributes.position.count, v = V(), I = G.matrixWorld.clone().invert(), hb = P.bone.head.getWorldPosition(V());
  const cab = []; for (let i = 0; i < n; i++) { P.mesh.getVertexPosition(i, v); v.applyMatrix4(P.mesh.matrixWorld); if (v.distanceTo(hb) < 0.34) cab.push(v.clone().applyMatrix4(I)); }
  let yTop = -1e9; for (const p of cab) yTop = Math.max(yTop, p.y);
  // cráneo: de la frente para arriba (12 cm bajo lo más alto)
  let x1 = 0, z0 = 1e9, z1 = -1e9; for (const p of cab) if (p.y > yTop - 0.12) { x1 = Math.max(x1, Math.abs(p.x)); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const sc = V(x1 + 0.024, 0.122, (z1 - z0) / 2 + 0.026), c0 = V(0, yTop + 0.024 - 0.122, (z0 + z1) / 2 - 0.004), TH = Math.PI * 0.55;
  const mC = new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.32 });
  const mN = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.62 });
  const sh = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 20, 0, TAU, 0, TH), mC); sh.scale.copy(sc); sh.position.copy(c0); G.add(sh);
  const yB = Math.cos(TH), rB = Math.sin(TH);
  const borde = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 56), mN); borde.rotation.x = Math.PI / 2; borde.scale.set(sc.x * rB, sc.z * rB, 0.11); borde.position.copy(c0).add(V(0, sc.y * yB, 0)); G.add(borde);
  for (const [x, z, l] of [[-0.048, 0.035, 0.03], [0.048, 0.035, 0.03], [-0.054, -0.045, 0.034], [0.054, -0.045, 0.034]]) {
    const yy = Math.sqrt(Math.max(0, 1 - (x / sc.x) ** 2 - (z / sc.z) ** 2)) * sc.y, nn = V(x / sc.x ** 2, yy / sc.y ** 2, z / sc.z ** 2).normalize();
    const t = V(0, 0, 1).addScaledVector(nn, -nn.z).normalize(), xx = t.clone().cross(nn).normalize();
    const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, l, 3, 8), mN); r.scale.set(1, 1, 0.28);
    r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, t, nn)); r.position.copy(c0).add(V(x, yy, z)).addScaledVector(nn, -0.0004); G.add(r);
  }
  let asoma = 0; for (const p of cab) { const l = p.clone().sub(c0).divide(sc); if (Math.acos(cl(l.y / (l.length() || 1), -1, 1)) < TH - 0.05 && l.length() > 1) asoma++; }
  if (asoma) console.log(`ERROR aviso casco: ${asoma} puntos de la cabeza asoman por el casco`);
  // pantalla: hoja curvada (elipse en planta, recta en alzado) que en cada altura deja 9 mm a la cara y pasa por fuera del casco
  if (o.pantalla !== false) {
    const zc = c0.z + 0.004, rx0 = 0.1, rz0 = 0.11, fm = 1.7, NR = 10, NCv = 24, y1 = c0.y + 0.012, y2 = yTop - 0.225, S = [];
    for (let r = 0; r < NR; r++) {
      const y = mix(y1, y2, r / (NR - 1)); let s = 1;
      for (const p of cab) if (Math.abs(p.y - y) < 0.014 && p.z > zc - 0.06 && Math.abs(Math.atan2(p.x, p.z - zc)) < fm + 0.2) s = Math.max(s, Math.hypot(p.x / rx0, (p.z - zc) / rz0) + 0.009 / rz0);
      const dy = (y - c0.y) / sc.y; if (dy > yB - 0.02) { const k = Math.sqrt(Math.max(0, 1 - dy * dy)); s = Math.max(s, (sc.x * k + 0.004) / rx0, (sc.z * k + c0.z - zc + 0.004) / rz0); }
      S.push(s);
    }
    for (let it = 0; it < 3; it++) for (let r = 1; r < NR - 1; r++) S[r] = Math.max(S[r], (S[r - 1] + S[r + 1]) / 2);
    const mV = new THREE.MeshPhysicalMaterial({ color: 0x15181c, roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide });
    const Bd = new Bld(), ids = [];
    for (let r = 0; r < NR; r++) { const y = mix(y1, y2, r / (NR - 1)), row = []; for (let c = 0; c < NCv; c++) { const f = -fm + 2 * fm * c / (NCv - 1); row.push(Bd.v(V(S[r] * rx0 * Math.sin(f), y, zc + S[r] * rz0 * Math.cos(f)), V(Math.sin(f), 0, Math.cos(f)), f * 0.13, y)); } ids.push(row); }
    for (let r = 0; r < NR - 1; r++) for (let c = 0; c < NCv - 1; c++) Bd.q(ids[r][c], ids[r + 1][c], ids[r + 1][c + 1], ids[r][c + 1]);
    const gv = Bd.geo(); gv.computeVertexNormals(); G.add(new THREE.Mesh(gv, mV));
    for (const sg of [-1, 1]) { const pv = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.005, 16), mN); pv.rotation.z = Math.PI / 2; pv.position.set(sg * (S[0] * rx0 * Math.sin(fm) + 0.002), y1 - 0.012, zc + S[0] * rz0 * Math.cos(fm)); G.add(pv); }
    if (o.depurar) console.log('ERROR depurar pantalla S=' + S.map(x => x.toFixed(2)) + ' c0=' + c0.toArray().map(x => x.toFixed(3)) + ' sc=' + sc.toArray().map(x => x.toFixed(3)) + ' yTop=' + yTop.toFixed(3));
  }
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return G;
}
// Tumbado en el suelo las piernas caen hasta apoyar los talones: gira los muslos (en la cadera) para que espalda, nalgas y
// talones queden en línea (vista de lado, marco tumbado).
function alinearPiernas(P) {
  const Ti = TUMBAR.clone().invert();
  for (let it = 0; it < 3; it++) {
    const nube = nubeHerido(P), n = P.nCuerpo, v = V(), pts = [];
    for (let i = 0; i < n; i += 2) { v.set(nube[i * 3], nube[i * 3 + 1], nube[i * 3 + 2]).applyMatrix4(TUMBAR); pts.push([v.x, -v.y]); }
    const baja = cadenaSup(pts).map(([x, y]) => [x, -y]);
    const cad = P.G.worldToLocal(P.bone['upperleg01.L'].getWorldPosition(V())).applyMatrix4(TUMBAR);
    let ib = 1, bd = 1e9; for (let i = 1; i < baja.length - 1; i++) { const d = Math.abs(baja[i][0] - cad.x); if (d < bd) { bd = d; ib = i; } }
    const a1 = Math.atan2(baja[ib][1] - baja[ib - 1][1], baja[ib][0] - baja[ib - 1][0]), a2 = Math.atan2(baja[ib + 1][1] - baja[ib][1], baja[ib + 1][0] - baja[ib][0]);
    const phi = a1 - a2; if (Math.abs(phi) < 0.002) break;
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), phi);
    for (const s of ['L', 'R']) {
      const a = P.G.worldToLocal(P.bone[`upperleg01.${s}`].getWorldPosition(V())), b = P.G.worldToLocal(P.bone[`lowerleg01.${s}`].getWorldPosition(V()));
      P.apuntar([`upperleg01.${s}`, `upperleg02.${s}`], b.sub(a).normalize().applyMatrix4(TUMBAR).applyQuaternion(q).applyMatrix4(Ti));
    }
    P.mesh.updateMatrixWorld(true); P.mesh.skeleton.update(); P.G.updateMatrixWorld(true);
  }
}
// coloca al herido en el marco de la camilla: cabeza (lo más alto del cuerpo) en x = xCab, apoyado en «apoyo(x, z)» (y del
// colchón). Prueba a inclinarlo un poco (giro en Z alrededor de la cadera) y se queda con la postura que más apoya.
// Con o.plano (suelo plano a la altura apoyo(0, 0)): descansa como un sólido, sobre el tramo de la envolvente de abajo
// (vista de lado) que queda bajo su centro (talones, nalgas, espalda, casco).
// Devuelve la nube de puntos en el marco de la camilla.
function tumbarEn(P, xCab, apoyo, zc = 0, o = {}) {
  if (o.plano) alinearPiernas(P);
  const nube = nubeHerido(P), n = nube.length / 3, v = V(), B = new Float32Array(n * 3);
  let ymax = -1e9; for (let i = 0; i < n; i++) ymax = Math.max(ymax, nube[i * 3 + 1]);
  const tx = xCab + ymax;    // cabeza: x = −y_cuerpo + tx
  for (let i = 0; i < n; i++) { v.set(nube[i * 3], nube[i * 3 + 1], nube[i * 3 + 2]).applyMatrix4(TUMBAR); B[i * 3] = v.x + tx; B[i * 3 + 1] = v.y; B[i * 3 + 2] = v.z + zc; }
  const xm = xCab + ymax * 0.5, Ap = new Float32Array(n), Y = new Float32Array(n); let mejor = null;
  if (o.plano) {
    const nc = P.nCuerpo ?? n; let gx = 0; for (let i = 0; i < nc; i++) gx += B[i * 3]; gx /= nc;
    const h2 = []; for (let i = 0; i < n; i += 2) h2.push([B[i * 3], -B[i * 3 + 1]]);
    const baja = cadenaSup(h2).map(([x, y]) => [x, -y]);     // envolvente de abajo, de la cabeza a los pies
    let a = 0, x0 = xm;
    for (let i = 0; i < baja.length - 1; i++) if (baja[i][0] <= gx && baja[i + 1][0] >= gx) { a = Math.atan2(baja[i + 1][1] - baja[i][1], baja[i + 1][0] - baja[i][0]); x0 = baja[i][0]; break; }
    const c = Math.cos(-a), s = Math.sin(-a); let ty = -1e9;
    for (let i = 0; i < n; i++) { const dx = B[i * 3] - x0, y = B[i * 3 + 1]; ty = Math.max(ty, apoyo(0, 0) - (dx * s + y * c)); }
    mejor = { a: -a, ty }; return colocar(x0);
  }
  for (let k = -8; k <= 8; k++) {
    const a = k * 0.006, c = Math.cos(a), s = Math.sin(a); let ty = -1e9;
    for (let i = 0; i < n; i++) { const dx = B[i * 3] - xm, y = B[i * 3 + 1]; Y[i] = dx * s + y * c; Ap[i] = apoyo(xm + dx * c - y * s, B[i * 3 + 2]); if (Ap[i] > -1e8) ty = Math.max(ty, Ap[i] - Y[i]); }
    let apoyan = 0; for (let i = 0; i < n; i++) if (Ap[i] > -1e8 && Y[i] + ty - Ap[i] < 0.004) apoyan++;
    const nota = apoyan - Math.abs(k) * 3;
    if (!mejor || nota > mejor.nota) mejor = { nota, a, ty };
  }
  return colocar(xm);
  function colocar(xg) {
    const Mr = new THREE.Matrix4().makeTranslation(xg, mejor.ty, 0).multiply(new THREE.Matrix4().makeRotationZ(mejor.a)).multiply(new THREE.Matrix4().makeTranslation(-xg, 0, 0));
    const Mf = Mr.multiply(new THREE.Matrix4().makeTranslation(tx, 0, zc).multiply(TUMBAR));
    Mf.decompose(P.G.position, P.G.quaternion, P.G.scale); P.G.updateMatrixWorld(true);
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.set(nube[i * 3], nube[i * 3 + 1], nube[i * 3 + 2]).applyMatrix4(Mf); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    return out;
  }
}
// mapa de alturas del herido (marco de la camilla)
function alturasHerido(nube, x0, x1, z0, z1, hasta = nube.length / 3, pasadas = 2) {
  const A = new Alturas(x0, x1, z0, z1, 0.01);
  for (let i = 0; i < hasta * 3; i += 3) A.punto(nube[i], nube[i + 1], nube[i + 2]);
  // rellena los huecos entre vértices (máximo de los vecinos)
  for (let it = 0; it < pasadas; it++) {
    const h = A.h.slice();
    for (let k = 1; k < A.nz - 1; k++) for (let i = 1; i < A.nx - 1; i++) { const j = k * A.nx + i; let m = h[j]; for (const d of [-1, 1, -A.nx, A.nx]) m = Math.max(m, h[j + d] - 0.004); A.h[j] = m; }
  }
  return A;
}
// sección del herido en x (puntos [z, y] dentro de ±dx)
function seccion(nube, x, dx) { const o = []; for (let i = 0; i < nube.length; i += 3) if (Math.abs(nube[i] - x) < dx) o.push([nube[i + 2], nube[i + 1]]); return o; }

// ================================================================== piezas metálicas pequeñas (geometrías compartidas)
let PZ = null;
function piezas() {
  if (PZ) return PZ;
  PZ = {};
  // HEBILLA de leva para cinta de 50 mm (marco local: X = ancho de la cinta, Y = hacia fuera, Z = a lo largo de la cinta)
  {
    const g = [], marco = new THREE.Shape(), w = 0.031, l = 0.024, r = 0.006;
    marco.moveTo(-w + r, -l); marco.lineTo(w - r, -l); marco.absarc(w - r, -l + r, r, -Math.PI / 2, 0); marco.lineTo(w, l - r); marco.absarc(w - r, l - r, r, 0, Math.PI / 2);
    marco.lineTo(-w + r, l); marco.absarc(-w + r, l - r, r, Math.PI / 2, Math.PI); marco.lineTo(-w, -l + r); marco.absarc(-w + r, -l + r, r, Math.PI, Math.PI * 1.5);
    const hueco = new THREE.Path(); hueco.moveTo(-w + 0.006, -l + 0.005); hueco.lineTo(w - 0.006, -l + 0.005); hueco.lineTo(w - 0.006, l - 0.012); hueco.lineTo(-w + 0.006, l - 0.012); hueco.lineTo(-w + 0.006, -l + 0.005); marco.holes.push(hueco);
    const m = new THREE.ExtrudeGeometry(marco, { depth: 0.0022, bevelEnabled: true, bevelThickness: 0.0007, bevelSize: 0.0007, bevelSegments: 1, curveSegments: 4 });
    m.rotateX(-Math.PI / 2); m.translate(0, 0.0012, 0); g.push(uvMetros(m, 1, 1));
    // palanca (chapa curvada con estrías) que tapa la leva
    const pl = new THREE.Shape(); pl.moveTo(-w + 0.004, 0); pl.lineTo(w - 0.004, 0); pl.lineTo(w - 0.007, 0.034); pl.quadraticCurveTo(0, 0.04, -w + 0.007, 0.034); pl.lineTo(-w + 0.004, 0);
    const p = new THREE.ExtrudeGeometry(pl, { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelSegments: 1, curveSegments: 6 });
    p.rotateX(-Math.PI / 2 - 0.2); p.translate(0, 0.0055, -0.012); g.push(uvMetros(p, 1, 1));
    for (let k = 0; k < 5; k++) { const e = new THREE.BoxGeometry(2 * w - 0.02, 0.0008, 0.0016); e.rotateX(-0.2); e.translate(0, 0.0072 + k * 0.0012 * Math.sin(0.2), -0.006 + k * 0.0045); g.push(uvMetros(e, 0.05, 0.002)); }
    const eje = new THREE.CylinderGeometry(0.0028, 0.0028, 2 * w + 0.002, 10); eje.rotateZ(Math.PI / 2); eje.translate(0, 0.004, -0.012); g.push(uvMetros(eje, 0.018, 0.06));
    PZ.hebilla = mergeGeometries(g.map(limpia));
  }
  // REMACHE (cabeza de seta)
  PZ.remache = uvMetros(new THREE.SphereGeometry(0.0048, 10, 4, 0, TAU, 0, Math.PI / 2), 0.03, 0.008).scale(1, 0.45, 1);
  return PZ;
}

// ================================================================== NIDO (barquilla / cesta de rescate)
// Casco de polietileno naranja de una pieza (216 × 61 × 19 cm) con tubo de aluminio Ø 25 mm por todo el borde, sujeto
// con abrazaderas remachadas; 12 asideros (ventanas bajo el tubo) en los costados, 2 en la cabecera y 1 a los pies;
// patines en el fondo y taladros de desagüe; colchoneta, reposapiés, 4 cinchas con hebilla y arnés de hombros; eslinga
// de 4 ramales (cinta roja) con mosquetones de acero y argolla; flotadores laterales (amarillos) opcionales.
const NI = { yR: 0.1775, rR: 0.0125, yTop: 0.165, th: 0.0045, F0: 0.0125, rf: 0.045, yN: 0.112, rN: 0.018 };
const NI_aB = 0.955, NI_xs = 0.765;
const NI_VENT = [-0.80, -0.45, -0.15, 0.15, 0.45, 0.72];     // asideros de los costados (x): cinchas en ±0,45 y ±0,15; eslinga en −0,80 y 0,72
const niW = x => 0.21 - 0.0275 * x / 1.0675;           // semiancho del fondo plano (hasta donde empieza el redondeo)
const niY = x => { const e = Math.abs(x) - 0.62; return NI.F0 + (e > 0 ? 0.05 * (e / 0.335) ** 2 : 0); };   // el fondo sube en las puntas
const niD = nx => 0.07 + 0.0425 * Math.abs(nx) ** 3;      // del borde del fondo al tubo (más en las puntas: paredes tumbadas)
// tabla del contorno: fondo (superelipse) → normal → borde (centro del tubo); s = longitud de arco por el borde
function tablaNido(n = 3000) {
  const B = [], T = [], Nn = [], S = [0];
  const se = t => { const c = Math.cos(t), s = Math.sin(t), p = c < 0 ? 3.0 : 4.2, x = NI_aB * Math.sign(c) * Math.abs(c) ** (2 / p); return [x, niW(x) * Math.sign(s) * Math.abs(s) ** (2 / p)]; };
  for (let i = 0; i < n; i++) B.push(se(i / n * TAU));
  for (let i = 0; i < n; i++) {
    const a = B[(i + n - 1) % n], b = B[(i + 1) % n]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    const nx = tz, nz = -tx; Nn.push([nx, nz]); const d = niD(nx); T.push([B[i][0] + nx * d, B[i][1] + nz * d]);
  }
  for (let i = 1; i <= n; i++) S.push(S[i - 1] + Math.hypot(T[i % n][0] - T[i - 1][0], T[i % n][1] - T[i - 1][1]));
  const L = S[n];
  // punto del contorno en la longitud de arco s (interpolado)
  const en = s => {
    s = ((s % L) + L) % L; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const f = (s - S[lo]) / (S[lo + 1] - S[lo]), i0 = lo, i1 = (lo + 1) % n, L2 = (a, b) => [mix(a[0], b[0], f), mix(a[1], b[1], f)];
    const nn = L2(Nn[i0], Nn[i1]), k = Math.hypot(nn[0], nn[1]);
    return { B: L2(B[i0], B[i1]), T: L2(T[i0], T[i1]), N: [nn[0] / k, nn[1] / k] };
  };
  // s del borde en un x dado, por el lado z > 0 (lado = 1) o z < 0 (lado = −1)
  const sDeX = (x, lado) => { let best = 0, bd = 1e9; for (let i = 0; i < n; i++) if (Math.sign(T[i][1]) === lado) { const d = Math.abs(T[i][0] - x) + (Math.abs(T[i][1]) < 0.1 ? 1 : 0); if (d < bd) { bd = d; best = S[i]; } } return best; };
  const sDeZ = (z, cab) => { let best = 0, bd = 1e9; for (let i = 0; i < n; i++) if ((T[i][0] < 0) === cab && Math.abs(T[i][0]) > 0.85) { const d = Math.abs(T[i][1] - z); if (d < bd) { bd = d; best = S[i]; } } return best; };
  return { L, en, sDeX, sDeZ };
}
// perfil fondo → pared (en el plano de la normal): ángulo β de la pared para llegar del borde del fondo a (d, H)
function perfilNido(d, H) {
  const rf = NI.rf; let lo = 0.2, hi = Math.PI / 2 - 1e-3;
  for (let it = 0; it < 40; it++) { const b = (lo + hi) / 2, dd = rf * Math.sin(b) + (H - rf * (1 - Math.cos(b))) / Math.tan(b); if (dd > d) lo = b; else hi = b; }
  const b = (lo + hi) / 2, yf = rf * (1 - Math.cos(b)), df = rf * Math.sin(b);
  // punto (d, y) del perfil a la altura y (sobre el fondo)
  const aAltura = y => { if (y <= yf) { const ph = Math.acos(cl(1 - y / rf, -1, 1)); return [rf * Math.sin(ph), y]; } return [df + (y - yf) / Math.tan(b), y]; };
  return { b, yf, df, aAltura };
}

// Marco local: centro del fondo en el origen (camilla horizontal), eje largo X (216 cm), cabeza hacia −X, cara del herido
// hacia +Y, su izquierda en −Z. set({ flotadores, eslinga, vertical }) (0..1): flotadores que llegan desde fuera; eslinga
// 0 = argolla tendida sobre el herido, 1 = ramales tensos con la argolla a ~1,25 m sobre el fondo; vertical 1 = colgada de
// la cabecera (con la eslinga tensa, la argolla no se mueve). Devuelve argollaLocal (donde se engancha la cuerda),
// argollaCentro, anclajesLocal[4] (mosquetones de la eslinga), pacienteLocal, fondoLocal, tris y colisiones.
export function makeNido(R, opts = {}) {
  const M = materiales(), P = piezas();
  const G = new THREE.Group(); G.name = 'NIDO';
  const cuerpo = new THREE.Group(); cuerpo.name = 'NIDO_cuerpo'; G.add(cuerpo);
  const add = (geo, m, padre = cuerpo) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; padre.add(k); return k; };
  const TB = tablaNido();

  // ---------------- ventanas (asideros) bajo el tubo: [s del centro, ancho]
  const VENT = [];
  for (const x of NI_VENT) for (const lado of [-1, 1]) VENT.push([TB.sDeX(x, lado), 0.12]);
  VENT.push([TB.sDeZ(0.165, true), 0.1], [TB.sDeZ(-0.165, true), 0.1], [TB.sDeZ(0, false), 0.16]);
  VENT.sort((a, b) => a[0] - b[0]);
  const ventEn = s => { for (const [c, w] of VENT) { let d = s - c; d -= Math.round(d / TB.L) * TB.L; if (Math.abs(d) < w / 2) return [d, w]; } return null; };
  // columnas del casco: cada ~2,2 cm y, en cada ventana, los lados verticales (dos columnas en el mismo s) y las esquinas
  const cols = [];
  const yCorte = s => {
    const v = ventEn(s); if (!v) return NI.yTop;
    const [d, w] = v, e = w / 2 - Math.abs(d), r = NI.rN;
    return e >= r ? NI.yN : NI.yN + r - Math.sqrt(Math.max(0, r * r - (r - e) ** 2));
  };
  {
    const marcas = []; const nU = Math.ceil(TB.L / 0.034);
    for (let i = 0; i < nU; i++) marcas.push(i / nU * TB.L);
    for (const [c, w] of VENT) {
      for (const sg of [-1, 1]) {
        const e = c + sg * w / 2; marcas.push(e - sg * 1e-4);
        for (let k = 1; k <= 3; k++) marcas.push(e - sg * NI.rN * (1 - Math.cos(k / 3 * Math.PI / 2)));
      }
    }
    const lim = [];
    for (const m of marcas) { const s = ((m % TB.L) + TB.L) % TB.L; if (!VENT.some(([c, w]) => { let d = s - c; d -= Math.round(d / TB.L) * TB.L; return Math.abs(Math.abs(d) - w / 2) < 0.004 && Math.abs(d) > w / 2 - 0.0039 && Math.abs(d) < w / 2; })) lim.push(s); }
    lim.sort((a, b) => a - b);
    const ss = lim.filter((s, i) => i === 0 || s - lim[i - 1] > 1e-5);
    for (const s of ss) {
      const v = ventEn(s);
      // borde de una ventana: dos columnas en el mismo s (arriba entera / recortada)
      if (v && Math.abs(Math.abs(v[0]) - v[1] / 2) < 2e-4) { const fuera = v[0] < 0; cols.push({ s, yTop: fuera ? NI.yTop : yCorte(s) }); cols.push({ s, yTop: fuera ? yCorte(s) : NI.yTop }); }
      else cols.push({ s, yTop: yCorte(s) });
    }
  }
  // ---------------- superficie interior: fondo (de la espina al borde del fondo) + redondeo + pared
  const KB = 5, KF = 5, KW = 4, KU = 2, filas = KB + KF + KW + KU + 1, nc = cols.length;
  const Pin = new Float32Array(nc * filas * 3), UVin = new Float32Array(nc * filas * 2), datos = [];
  cols.forEach((c, i) => {
    const q = TB.en(c.s), [bx, bz] = q.B, [nx, nz] = q.N, yb = niY(bx);
    const tIn = [q.T[0] - nx * NI.th / 2, q.T[1] - nz * NI.th / 2], d = (tIn[0] - bx) * nx + (tIn[1] - bz) * nz;
    const pf = perfilNido(d, NI.yTop - yb); datos.push({ q, pf, yb });
    const sp = [cl(bx, -NI_xs, NI_xs), 0];
    let f = 0; const put = (x, y, z, u, v) => { const j = i * filas + f; Pin.set([x, y, z], j * 3); UVin.set([u, v], j * 2); f++; };
    for (let k = 0; k < KB; k++) { const t = k / KB, x = mix(sp[0], bx, t), z = mix(sp[1], bz, t); put(x, niY(x), z, x, z); }
    const fil = (dd, yy) => put(bx + nx * dd, yb + yy, bz + nz * dd, c.s, yb + yy);
    for (let k = 0; k < KF; k++) { const ph = pf.b * k / KF; fil(NI.rf * Math.sin(ph), NI.rf * (1 - Math.cos(ph))); }
    const yMid = 0.104 - yb;
    for (let k = 0; k < KW; k++) { const y = mix(pf.yf, yMid, k / KW), [dd] = pf.aAltura(y); fil(dd, y); }
    for (let k = 0; k <= KU; k++) { const y = mix(yMid, c.yTop - yb, k / KU), [dd] = pf.aAltura(y); fil(dd, y); }
  });
  const gIn = new THREE.BufferGeometry(); gIn.setAttribute('position', new THREE.BufferAttribute(Pin, 3)); gIn.setAttribute('uv', new THREE.BufferAttribute(UVin, 2));
  const idx = []; for (let i = 0; i < nc; i++) { const i2 = (i + 1) % nc; for (let f = 0; f < filas - 1; f++) { const a = i * filas + f, b = i2 * filas + f; idx.push(a, b, b + 1, a, b + 1, a + 1); } }
  gIn.setIndex(idx); gIn.computeVertexNormals();
  // la cara de dentro mira hacia el interior (arriba): si la normal del fondo sale hacia abajo, se dan la vuelta
  if (gIn.attributes.normal.getY(0) < 0) { for (let t = 0; t < idx.length; t += 3) { const x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x; } gIn.setIndex(idx); gIn.computeVertexNormals(); }
  const mIn = add(gIn, M.peDentro);
  // cara de fuera: la de dentro desplazada el grueso (y sus normales al revés)
  const gOut = gIn.clone(), Po = gOut.attributes.position, Nin = gIn.attributes.normal;
  for (let j = 0; j < Po.count; j++) Po.setXYZ(j, Po.getX(j) - Nin.getX(j) * NI.th, Po.getY(j) - Nin.getY(j) * NI.th, Po.getZ(j) - Nin.getZ(j) * NI.th);
  const io = gOut.index.array.slice(); for (let t = 0; t < io.length; t += 3) { const x = io[t + 1]; io[t + 1] = io[t + 2]; io[t + 2] = x; } gOut.setIndex(Array.from(io)); gOut.computeVertexNormals();
  add(gOut, M.pe);
  // canto de arriba (une dentro y fuera; en las ventanas baja y hace los lados)
  {
    const Bd = new Bld(), top = f => f === filas - 1;
    const pIn = j => V(Pin[j * 3], Pin[j * 3 + 1], Pin[j * 3 + 2]), pOut = j => V(Po.getX(j), Po.getY(j), Po.getZ(j));
    for (let i = 0; i < nc; i++) {
      const i2 = (i + 1) % nc, a = i * filas + filas - 1, b = i2 * filas + filas - 1;
      const A1 = pIn(a), A2 = pOut(a), B1 = pIn(b), B2 = pOut(b);
      const n = B1.clone().sub(A1).cross(A2.clone().sub(A1)); if (n.lengthSq() < 1e-14) continue; n.normalize();
      const s0 = cols[i].s, s1 = cols[i2].s; const ids = [Bd.v(A1, n, s0, 0), Bd.v(A2, n, s0, NI.th), Bd.v(B2, n, s1, NI.th), Bd.v(B1, n, s1, 0)];
      Bd.q(ids[0], ids[3], ids[2], ids[1]);
    }
    const g = Bd.geo(); const k = add(g, M.pe); k.material = M.pe;
  }
  // patines del fondo (dos tiras moldeadas, gastadas)
  {
    const Bd = new Bld();
    for (const z of [-0.12, 0.12]) {
      const pts = []; for (let x = -0.9; x <= 0.9001; x += 0.03) pts.push(V(x, niY(x) - NI.th - 0.0035, z));
      const f = marcos(pts, V(0, 0, 1)), pr = [[[0.022, 0.0045, 0.3, 1, 0], [0, 0.0055, 0, 1, 0.022], [-0.022, 0.0045, -0.3, 1, 0.044]], [[-0.022, 0.0045, -1, 0.2, 0], [-0.024, -0.004, -1, -0.3, 0.009]], [[-0.024, -0.004, -0.3, -1, 0], [0, -0.0047, 0, -1, 0.024], [0.024, -0.004, 0.3, -1, 0.048]], [[0.024, -0.004, 1, -0.3, 0], [0.022, 0.0045, 1, 0.2, 0.009]]];
      // A = lateral (z), B = abajo → el perfil se define con b hacia abajo (la cara «de arriba» del perfil queda pegada al casco)
      barrer(Bd, pts, f.A.map(a => a.clone().negate()), f.B.map(b => b.clone().negate()), pr);
    }
    add(Bd.geo(), M.pe);
  }

  // ---------------- tubo de aluminio del borde (lazo cerrado) y abrazaderas remachadas
  const ptsR = []; { const n = 200; for (let i = 0; i <= n; i++) { const q = TB.en(i / n * TB.L); ptsR.push(V(q.T[0], NI.yR, q.T[1])); } }
  { const Bd = new Bld(), f = marcos(ptsR, V(0, 1, 0)); barrer(Bd, ptsR, f.A, f.B, perfilCirculo(NI.rR, 12, TAU * NI.rR)); add(Bd.geo(), M.alu); }
  {
    const geos = [], Bd = new Bld();
    // abrazaderas: a media distancia entre ventanas consecutivas
    for (let k = 0; k < VENT.length; k++) {
      const [c0, w0] = VENT[k], [c1, w1] = VENT[(k + 1) % VENT.length];
      let gap = c1 - w1 / 2 - (c0 + w0 / 2); if (gap < 0) gap += TB.L;
      const nAb = gap > 0.45 ? 2 : 1;
      for (let a = 1; a <= nAb; a++) {
        const s = c0 + w0 / 2 + gap * a / (nAb + 1), q = TB.en(s), [nx, nz] = q.N, o = V(q.T[0], 0, q.T[1]), n = V(nx, 0, nz), t = V(-nz, 0, nx);
        const tg = (NI.yTop - 0.135) * 0.2;   // la pared baja hacia dentro (≈ 11°)
        const pts = [];
        const yA = 0.134, ri = NI.rR + 0.0009;
        pts.push(o.clone().addScaledVector(n, -NI.th / 2 - 0.0009 - tg).setY(yA));
        pts.push(o.clone().addScaledVector(n, -NI.th / 2 - 0.0009).setY(NI.yTop - 0.002));
        for (let j = 0; j <= 8; j++) { const ph = Math.PI * (1 - j / 8); pts.push(o.clone().addScaledVector(n, Math.cos(ph) * ri).setY(NI.yR + Math.sin(ph) * ri)); }
        pts.push(o.clone().addScaledVector(n, NI.th / 2 + 0.0009).setY(NI.yTop - 0.002));
        pts.push(o.clone().addScaledVector(n, NI.th / 2 + 0.0009 + tg).setY(yA));
        const pp = simplificar(remuestrear(pts, 0.003), 0.08);
        const A = pp.map(() => t.clone()), Tn = marcos(pp).T, Bv = Tn.map(tt => tt.clone().cross(t).normalize());
        // B debe apuntar hacia fuera del tubo y de la pared: se comprueba con el punto medio
        const mid = Math.floor(pp.length / 2); if (Bv[mid].y < 0) for (const b of Bv) b.negate();
        barrer(Bd, pp, A, Bv, perfilChapa(0.02, 0.0016));
        for (const sg of [-1, 1]) {
          const r = P.remache.clone(), pos = o.clone().addScaledVector(n, sg * (NI.th / 2 + 0.0017 + tg * 0.75)).setY(0.143);
          r.rotateX(Math.PI / 2); r.applyMatrix4(new THREE.Matrix4().makeBasis(t.clone().multiplyScalar(-sg), V(0, 1, 0), n.clone().multiplyScalar(sg)).setPosition(pos)); geos.push(r);
        }
      }
    }
    geos.push(Bd.geo()); add(mergeGeometries(geos.map(limpia)), M.alu);
  }
  // ---------------- colchoneta (espuma con funda de vinilo, azul marino): el fondo y el arranque del redondeo, 25 mm
  const FP = KB + 2, Nn = gIn.attributes.normal;
  const mEsp = matBase({ color: 0x1f2b3d, rough: 0.66, roughVar: 0.14, var: 0.08, sucio: 0.35, sucioC: 0x4a4236, rayas: 0.12, roces: 0.35, rayaC: 0x5a6472, esc: [0.7, 0.2, 0.3], normal: 'espuma', tile: [0.03, 0.03], nk: 0.35 });
  const gCol = (() => {
    const Bd = new Bld(), e = 0.025, ids = [];
    const pj = j => V(Pin[j * 3], Pin[j * 3 + 1], Pin[j * 3 + 2]), nj = j => V(Nn.getX(j), Nn.getY(j), Nn.getZ(j));
    for (let i = 0; i < nc; i++) {
      const fila = [];
      for (let f = 0; f <= FP; f++) { const j = i * filas + f; fila.push(Bd.v(pj(j).addScaledVector(nj(j), e * (f === FP ? 0.55 : 1) + 0.0008), nj(j), UVin[j * 2], UVin[j * 2 + 1])); }
      const j2 = i * filas + FP + 1; fila.push(Bd.v(pj(j2).addScaledVector(nj(j2), 0.0008), nj(j2), UVin[j2 * 2], UVin[j2 * 2 + 1]));
      ids.push(fila);
    }
    for (let i = 0; i < nc; i++) { const a = ids[i], b = ids[(i + 1) % nc]; for (let f = 0; f < a.length - 1; f++) Bd.q(a[f], b[f], b[f + 1], a[f + 1]); }
    const g = Bd.geo(); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const I = g.index.array; for (let t = 0; t < I.length; t += 3) { const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; } g.index.needsUpdate = true; g.computeVertexNormals(); }
    return g;
  })();
  add(gCol, mEsp);
  const hCol = new Alturas(-1.1, 1.1, -0.33, 0.33, 0.01); hCol.geometria(gCol);
  const hCasco = new Alturas(-1.1, 1.1, -0.33, 0.33, 0.01); hCasco.geometria(gIn);

  // ---------------- herido con casco y pantalla, tumbado en la colchoneta (cabeza hacia −X)
  const out = { G, cuerpo, tris: 0 };
  let nube = null, hH = null, hB = null, xPies = 0.86, colisiones = 0; const XC = opts.xCabeza ?? -0.93;
  if (opts.paciente !== false) {
    const Pc = herido(R, { seed: opts.seed ?? 4, ropa: { cuerpo: 'hombre', manga: 'larga', abrigo: false, arriba: 0x2f4a5e, abajo: 0x3a3d42, ...(opts.ropa || {}) } });
    cascoRescate(Pc, opts.casco ?? 0xf3f2ee, { depurar: opts.depurar });
    nube = tumbarEn(Pc, XC, (x, z) => hCol.en(x, z));
    cuerpo.add(Pc.G); out.persona = Pc;
    hH = alturasHerido(nube, -1.1, 1.1, -0.33, 0.33); hB = alturasHerido(nube, -1.1, 1.1, -0.33, 0.33, Pc.nCuerpo, 1);
    xPies = -1e9; for (let i = 0; i < nube.length; i += 3) xPies = Math.max(xPies, nube[i]);
    for (let i = 0; i < nube.length; i += 3) { const hc = hCasco.en(nube[i], nube[i + 2]); if (nube[i + 1] < NI.yR + NI.rR + 0.005 && (hc < -1e8 || nube[i + 1] < hc - 0.002)) colisiones++; }
    if (colisiones) console.log(`ERROR aviso NIDO: ${colisiones} puntos del herido atraviesan el casco`);
    if (opts.depurar) { const hist = {}; for (let i = 0; i < nube.length; i += 3) { const hc = hCasco.en(nube[i], nube[i + 2]); if (hc < -1e8 || nube[i + 1] < hc - 0.002) { const k = Math.round(nube[i] * 10) / 10; const o = hist[k] || (hist[k] = { n: 0, z: 0, y: 1, yc: 0 }); o.n++; if (Math.abs(nube[i + 2]) > o.z) { o.z = Math.abs(nube[i + 2]); o.y = nube[i + 1]; o.yc = hc; } } } console.log('ERROR depurar ' + JSON.stringify(hist)); let zx = 0; for (let i = 0; i < nube.length; i += 3) zx = Math.max(zx, Math.abs(nube[i + 2])); console.log('ERROR depurar zmax ' + zx + ' xPies ' + xPies); }
  }

  // ---------------- pared por dentro en (x, lado, y): punto y normal hacia el interior
  const largos = cols.map((c, i) => ({ i, q: datos[i].q })).filter(o => Math.abs(o.q.N[0]) < 0.6);
  const enPerfil = (i, y) => {
    const { q, pf, yb } = datos[i], [dd] = pf.aAltura(y - yb), ang = y - yb > pf.yf ? pf.b : Math.acos(cl(1 - (y - yb) / NI.rf, -1, 1));
    return { p: V(q.B[0] + q.N[0] * dd, y, q.B[1] + q.N[1] * dd), n: V(-q.N[0] * Math.sin(ang), Math.cos(ang), -q.N[1] * Math.sin(ang)).normalize() };
  };
  const paredEn = (x, lado, y) => { let best = null, bd = 1e9; for (const o of largos) if (Math.sign(o.q.B[1]) === lado) { const d = Math.abs(o.q.B[0] - x); if (d < bd) { bd = d; best = o.i; } } return enPerfil(best, y); };
  const paredCab = (z, y) => { let best = 0, bd = 1e9; cols.forEach((c, i) => { const q = datos[i].q; if (q.B[0] < -0.7 && Math.abs(q.N[0]) > 0.5) { const d = Math.abs(q.B[1] - z); if (d < bd) { bd = d; best = i; } } }); return enPerfil(best, y); };
  const sobrePared = (Q, k) => Q.p.clone().addScaledVector(Q.n, k);

  // ---------------- CINCHAS (negras, 50 mm): de una placa remachada en la pared (a 4–8 cm del fondo), por encima del
  // herido (ciñéndose a él), a la otra pared; hebilla de leva y la punta sobrante encima
  const mCincha = matCincha(opts.colorCinchas ?? 0x1a1b1e), gHeb = P.hebilla, hebillas = [], gCinchas = new Bld(), gPlacas = [];
  const TC = 0.0018, WC = 0.05, yA = 0.083, X1 = V(1, 0, 0);
  const placa = (xs, lado) => {
    const Qa = paredEn(xs, lado, yA - 0.006), Qb = paredEn(xs, lado, yA - 0.038), Qm = paredEn(xs, lado, yA - 0.022);
    const z = Qm.n.clone(), y = Qa.p.clone().sub(Qb.p); y.addScaledVector(z, -y.dot(z)).normalize(); const x = y.clone().cross(z).normalize();
    const c = sobrePared(Qm, TC + 0.0004 + 0.0009), Mb = new THREE.Matrix4().makeBasis(x, y, z);
    gPlacas.push(uvMetros(new THREE.BoxGeometry(0.058, 0.032, 0.0016), 0.06, 0.03).applyMatrix4(Mb.clone().setPosition(c)));
    for (const dx of [-0.018, 0.018]) { const r = P.remache.clone(); r.rotateX(Math.PI / 2); r.applyMatrix4(Mb.clone().setPosition(c.clone().addScaledVector(z, 0.0008).addScaledVector(x, dx))); gPlacas.push(r); }
  };
  const cincha = (xs, zHeb) => {
    const k = TC / 2 + 0.0004, L = sobrePared(paredEn(xs, -1, yA), k), Rr = sobrePared(paredEn(xs, 1, yA), k);
    let medio;
    if (nube) {
      const cas = casco2D(seccion(nube, xs, WC / 2 + 0.008)), hol = 0.003 + TC / 2;
      const inf = cas.map((p, i) => { const a = cas[(i + cas.length - 1) % cas.length], b = cas[(i + 1) % cas.length], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1; return [p[0] + nx / l * hol, p[1] + ny / l * hol]; });
      medio = cadenaSup(inf.concat([[L.z, L.y], [Rr.z, Rr.y]])).map(([z, y]) => V(xs, y, z));
    } else {     // sin herido: tendida sobre la colchoneta
      medio = [L.clone()]; for (let z = L.z + 0.05; z < Rr.z - 0.049; z += 0.01) medio.push(V(xs, hCol.en(xs, z) + TC / 2 + 0.0012, z)); medio.push(Rr.clone());
    }
    const pts = simplificar(remuestrear([sobrePared(paredEn(xs, -1, yA - 0.04), k), ...medio, sobrePared(paredEn(xs, 1, yA - 0.04), k)], 0.006));
    const f = marcos(pts), Bv = f.T.map(t => t.clone().cross(X1).normalize());
    barrer(gCinchas, pts, pts.map(() => X1), Bv, perfilCinta(WC, TC));
    placa(xs, -1); placa(xs, 1);
    let ib = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.abs(p.z - zHeb) + (p.y < 0.12 ? 1 : 0); if (d < bd) { bd = d; ib = i; } });
    const nrm = Bv[ib].clone(); if (nrm.y < 0) nrm.negate();
    hebillas.push(new THREE.Matrix4().makeBasis(X1, nrm, X1.clone().cross(nrm)).setPosition(pts[ib].clone().addScaledVector(nrm, TC / 2)));
    const cola = []; for (let i = ib; i >= 0 && pts[ib].distanceTo(pts[i]) < 0.13; i--) cola.push(pts[i].clone().addScaledVector(Bv[i].y < 0 ? Bv[i].clone().negate() : Bv[i], TC * 1.15));
    if (cola.length > 2) { const fc = marcos(cola), Bc = fc.T.map(t => t.clone().cross(X1).normalize()), m = cola.length - 1; barrer(gCinchas, cola, cola.map(() => X1), Bc, perfilCinta(WC - 0.004, TC)); tapaCinta(gCinchas, cola[m], fc.T[m], X1, Bc[m], WC - 0.004, TC, true); }
  };
  for (const [x, zh] of [[-0.45, 0.07], [-0.15, -0.06], [0.15, 0.07], [0.45, -0.05]]) cincha(x, zh);
  // ARNÉS de hombros (38 mm): de la pared de la cabecera, por encima de los hombros, hasta debajo de la cincha del pecho
  if (hH) for (const sg of [-1, 1]) {
    const W2 = 0.038, Q = paredCab(sg * 0.165, 0.09), ini = sobrePared(Q, TC / 2 + 0.0004);
    const pl = remuestrear([V(ini.x, 0, ini.z), V(XC + 0.1, 0, sg * 0.16), V(XC + 0.19, 0, sg * 0.147), V(XC + 0.27, 0, sg * 0.127), V(XC + 0.35, 0, sg * 0.107), V(-0.475, 0, sg * 0.088)], 0.01);
    const s = [0]; for (let i = 1; i < pl.length; i++) s.push(s[i - 1] + pl[i].distanceTo(pl[i - 1]));
    const prof = pl.map((p, i) => { const t = pl[Math.min(i + 1, pl.length - 1)].clone().sub(pl[Math.max(i - 1, 0)]).normalize(), per = V(-t.z, 0, t.x); let m = -1e9; for (let k = -2; k <= 2; k++) m = Math.max(m, hB.max(p.x + per.x * k * W2 / 4, p.z + per.z * k * W2 / 4, 0.006, 0.006)); return [s[i], m + 0.0015 + TC / 2]; });
    prof[0][1] = ini.y; const ch = cadenaSup(prof);
    const yAt = x => { for (let k = 1; k < ch.length; k++) if (ch[k][0] >= x) { const f = (x - ch[k - 1][0]) / (ch[k][0] - ch[k - 1][0] || 1); return mix(ch[k - 1][1], ch[k][1], f); } return ch[ch.length - 1][1]; };
    let pts = pl.map((p, i) => V(p.x, yAt(s[i]), p.z)); pts[0].copy(ini);
    pts = simplificar(suavizar(pts, 2, 0.3), 0.03); pts.unshift(sobrePared(paredCab(sg * 0.165, 0.074), TC / 2 + 0.0004));
    const f = marcos(pts), A = f.T.map(t => V(0, 1, 0).cross(t).normalize()), Bv = f.T.map((t, i) => t.clone().cross(A[i]).normalize());
    barrer(gCinchas, pts, A, Bv, perfilCinta(W2, TC));
    // placa en la cabecera
    const Qm = paredCab(sg * 0.165, 0.082), z = Qm.n.clone(), y = paredCab(sg * 0.165, 0.094).p.sub(paredCab(sg * 0.165, 0.07).p); y.addScaledVector(z, -y.dot(z)).normalize();
    const x = y.clone().cross(z).normalize(), c = sobrePared(Qm, TC + 0.0013), Mb = new THREE.Matrix4().makeBasis(x, y, z);
    gPlacas.push(uvMetros(new THREE.BoxGeometry(0.048, 0.03, 0.0016), 0.05, 0.03).applyMatrix4(Mb.clone().setPosition(c)));
    for (const dx of [-0.014, 0.014]) { const r = P.remache.clone(); r.rotateX(Math.PI / 2); r.applyMatrix4(Mb.clone().setPosition(c.clone().addScaledVector(z, 0.0008).addScaledVector(x, dx))); gPlacas.push(r); }
  }

  // ---------------- REPOSAPIÉS (placa de polietileno gris oscuro) contra las suelas; dos cintas lo atan al tubo de los pies
  const mGris = matBase({ color: 0x2c2e31, rough: 0.55, var: 0.08, sucio: 0.35, rayas: 0.4, roces: 0.3, rayaC: 0x77797c, sucioC: 0x4a3e30, esc: [0.6, 0.2, 0.25], normal: 'marcasN', tile: [0.25, 0.25], nk: 0.3 });
  const xRep = xPies + 0.009, yRep = hCol.en(xRep - 0.02, 0) - 0.004, ZR = 0.045;
  {
    const sh = new THREE.Shape(), w = 0.15, h1 = 0.2, r = 0.02;
    sh.moveTo(-w + r, 0); sh.lineTo(w - r, 0); sh.quadraticCurveTo(w, 0, w, r); sh.lineTo(w, h1 - r); sh.quadraticCurveTo(w, h1, w - r, h1); sh.lineTo(-w + r, h1); sh.quadraticCurveTo(-w, h1, -w, h1 - r); sh.lineTo(-w, r); sh.quadraticCurveTo(-w, 0, -w + r, 0);
    for (const x of [-ZR, ZR]) { const ho = new THREE.Path(); ho.absellipse(x, 0.17, 0.02, 0.011, 0, TAU, true); sh.holes.push(ho); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 8 });
    g.rotateY(Math.PI / 2); g.translate(xRep, yRep, 0); add(uvMetros(g, 1, 1), mGris);
    const Bd = new Bld(), e2 = TC / 2 + 0.0006;
    for (const zz of [-ZR, ZR]) {
      const q = TB.en(TB.sDeZ(zz, false)), rail = V(q.T[0], NI.yR, q.T[1]), bar = V(xRep + 0.004, yRep + 0.1905, zz);
      const h = V(rail.x - bar.x, 0, rail.z - bar.z).normalize(), sR = rail.clone().sub(bar).dot(h), P2 = [];
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; P2.push([sR + Math.cos(a) * (NI.rR + e2), NI.yR + Math.sin(a) * (NI.rR + e2)]); }
      for (const [ds, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P2.push([ds * (0.006 + e2), bar.y + dy * (0.0115 + e2)]);
      const hl = casco2D(P2); hl.push(hl[0]);
      const pts = simplificar(remuestrear(hl.map(([ss, y]) => bar.clone().addScaledVector(h, ss).setY(y)), 0.004), 0.06), Aw = V(0, 1, 0).cross(h).normalize();
      barrer(Bd, pts, pts.map(() => Aw), marcos(pts).T.map(t => t.clone().cross(Aw).normalize()), perfilCinta(0.025, TC));
    }
    add(Bd.geo(), mCincha);
  }
  add(gCinchas.geo(), mCincha);
  add(mergeGeometries(hebillas.map(Mh => gHeb.clone().applyMatrix4(Mh))), M.acero);
  add(mergeGeometries(gPlacas.map(limpia)), M.alu);
  out.colisiones = colisiones;

  // ---------------- ESLINGA de 4 ramales (cinta roja de 25 mm con ojales cosidos), mosquetones de acero que abrazan el tubo
  // por los asideros y argolla de acero (Ø 113 mm) de la que se cuelga
  const MA = 0.0295, MB = 0.05, MR = 0.0052;      // mosquetón: medio ancho, media altura, radio de la barra
  const gMosq = (() => {         // mosquetón en D (marco: Y hacia la argolla, X ancho, Z = eje del tubo que abraza)
    const pts = [];
    for (let i = 0; i < 64; i++) { const t = i / 64 * TAU, c = Math.cos(t), s = Math.sin(t), p = 2.6; pts.push(V(MA + MA * Math.sign(c) * Math.abs(c) ** (2 / p) * (c < 0 ? 0.8 : 1), MB + MB * Math.sign(s) * Math.abs(s) ** (2 / p), 0)); }
    const g1 = uvMetros(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, MR, 8, true), 0.32, 0.033);
    const man = uvMetros(new THREE.CylinderGeometry(0.0078, 0.0078, 0.026, 16), 0.05, 0.026); man.translate(MA * 0.2, MB + 0.012, 0);
    const mo = uvMetros(new THREE.CylinderGeometry(0.0084, 0.0084, 0.003, 16), 0.05, 0.003); mo.translate(MA * 0.2, MB + 0.026, 0);
    return mergeGeometries([g1, man, mo].map(limpia));
  })();
  const RC = 0.05, RS = 0.0065, gArg = uvMetros(new THREE.TorusGeometry(RC, RS, 10, 56), TAU * RC, TAU * RS);
  const mRojo = matCincha(0xb3191b, { sucio: 0.35, var: 0.14 });
  const esl = new THREE.Group(); esl.name = 'eslinga'; G.add(esl);
  const anclas = [[-0.80, -1], [-0.80, 1], [0.72, -1], [0.72, 1]].map(([x, lado]) => { const s = TB.sDeX(x, lado), q = TB.en(s), q2 = TB.en(s + 0.01); return { p: V(q.T[0], NI.yR, q.T[1]), t: V(q2.T[0] - q.T[0], 0, q2.T[1] - q.T[1]).normalize(), lado, cab: x < 0 }; });
  const mosq = anclas.map(() => { const k = new THREE.Mesh(gMosq, M.acero); k.castShadow = k.receiveShadow = true; k.matrixAutoUpdate = false; esl.add(k); return k; });
  const arg = new THREE.Mesh(gArg, M.acero); arg.castShadow = arg.receiveShadow = true; esl.add(arg);
  const NE = 15, NM = 20, NPR = 2 * NE + NM, TE = 0.0022, WE = 0.025;
  const ramales = anclas.map(() => {
    const pts = Array.from({ length: NPR }, (_, i) => V(i * 0.01, 0, 0)), f = marcos(pts), Bd = new Bld();
    barrer(Bd, pts, f.A, f.B, perfilCinta(WE, TE));
    const k = new THREE.Mesh(Bd.geo(), mRojo); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; esl.add(k); return k;
  });
  // ojal cosido (en lágrima) alrededor de una barra (centro c, eje e, radio rb); la cinta sale hacia «sale».
  // NE puntos: del extremo cosido (capa de dentro) a la salida (capa de fuera)
  function ojal(c, e, sale, rb) {
    const u = sale.clone().addScaledVector(e, -sale.dot(e)).normalize(), w = e.clone().cross(u).normalize();
    const r = rb + TE / 2, h = TE * 0.55, Lc = 0.034, f1 = Math.atan2(h, Lc) + Math.acos(r / Math.hypot(Lc, h));
    const P2 = (a, b) => c.clone().addScaledVector(u, a).addScaledVector(w, b), o = [P2(Lc + 0.03, h), P2(Lc, h)];
    for (let i = 0; i < NE - 3; i++) { const a = f1 + (TAU - 2 * f1) * i / (NE - 4); o.push(P2(r * Math.cos(a), r * Math.sin(a))); }
    o.push(P2(Lc, -h)); return o;
  }
  const largo = [0, 0, 0, 0];
  function ramal(k, cA, eA, cB, eB, flojo) {
    const d = cB.clone().sub(cA).normalize(), o1 = ojal(cA, eA, d, RS), o2 = ojal(cB, eB, d.clone().negate(), MR).reverse();
    const E1 = o1[NE - 1], E2 = o2[0], mid = [];
    let sag = 0;
    if (flojo) {
      const lon = m => { let l = 0, q = E1; for (let i = 1; i <= 24; i++) { const t = i / 24, p = E1.clone().lerp(E2, t); p.y -= m * 4 * t * (1 - t); l += p.distanceTo(q); q = p; } return l; };
      if (lon(0) < largo[k] - 0.002) { let lo = 0, hi = 2; for (let it = 0; it < 32; it++) { const m = (lo + hi) / 2; if (lon(m) < largo[k]) lo = m; else hi = m; } sag = lo; }
    }
    for (let i = 1; i <= NM; i++) { const t = i / (NM + 1), p = E1.clone().lerp(E2, t); if (sag) { p.y -= sag * 4 * t * (1 - t); sobre(p); } mid.push(p); }
    const pts = [...o1, ...mid, ...o2], T = marcos(pts).T, eB2 = eB.clone().multiplyScalar(eA.dot(eB) < 0 ? -1 : 1);
    const A = pts.map((p, i) => (i < NE ? eA.clone() : i >= NE + NM ? eB2.clone() : eA.clone().lerp(eB2, (i - NE + 1) / (NM + 1))));
    A.forEach((a, i) => { a.addScaledVector(T[i], -a.dot(T[i])); if (a.lengthSq() < 1e-8) a.copy(T[i].clone().cross(V(0, 1, 0))); a.normalize(); });
    const Bd = new Bld(); barrer(Bd, pts, A, T.map((t, i) => t.clone().cross(A[i]).normalize()), perfilCinta(WE, TE));
    const g = ramales[k].geometry; g.attributes.position.array.set(Bd.P); g.attributes.normal.array.set(Bd.N); g.attributes.uv.array.set(Bd.U);
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.uv.needsUpdate = true; g.computeBoundingSphere();
    return E1.distanceTo(E2);
  }
  const LR = 1.3, C = V((-0.80 + 0.72) / 2, 0.12, 0), R1 = V(C.x, 0, 0);     // largo (del tubo al centro de la argolla) y c.d.g.
  { const q = anclas[0].p.clone().sub(C); R1.y = anclas[0].p.y + Math.sqrt(LR * LR - q.x * q.x - q.z * q.z); }

  // ---------------- FLOTADORES laterales: rulos de espuma con funda de lona plastificada amarilla (las cinchas los
  // estrechan un poco), atados al tubo por los asideros; costura a lo largo y en las puntas
  const mFlot = matBase({ color: 0xe2a50f, rough: 0.7, roughVar: 0.1, var: 0.1, sucio: 0.45, rayas: 0.12, roces: 0.45, rayaC: 0xf3dc98, sucioC: 0x5a4a32, esc: [0.8, 0.25, 0.3], normal: 'lona', tile: [0.005, 0.005], nk: 0.45 });
  const mHilo = matBase({ color: 0x9c7a1c, rough: 0.8, var: 0.1, sucio: 0.3, esc: [0.5, 0.1, 0.2] });
  const flot = [];
  {
    const RF = 0.085, x0 = -0.62, x1 = 0.62, LF = x1 - x0, cx = (x0 + x1) / 2, XS = [-0.45, -0.15, 0.15, 0.45];
    const rad = x => RF * (1 - 0.075 * XS.reduce((m, xs) => Math.max(m, Math.exp(-(((x - xs) / 0.024) ** 2))), 0));
    const prf = [];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; prf.push(new THREE.Vector2(Math.cos(a) * RF, RF + Math.sin(a) * RF)); }
    for (let t = RF + 0.02; t < LF - RF - 0.01;) { prf.push(new THREE.Vector2(rad(x0 + t), t)); t += XS.some(xs => Math.abs(x0 + t - xs) < 0.07) ? 0.008 : 0.05; }
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prf.push(new THREE.Vector2(Math.cos(a) * RF, LF - RF + Math.sin(a) * RF)); }
    const gF = new THREE.LatheGeometry(prf, 36);
    { const cum = [0]; for (let j = 1; j < prf.length; j++) cum.push(cum[j - 1] + prf[j].distanceTo(prf[j - 1])); const uv = gF.attributes.uv, m = prf.length; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * RF, cum[i % m]); }
    gF.rotateZ(-Math.PI / 2); gF.translate(-LF / 2, 0, 0);
    for (const lado of [-1, 1]) {
      const zr = x => TB.en(TB.sDeX(x, lado)).T[1];
      let zMax = 0; for (let x = x0; x <= x1; x += 0.02) zMax = Math.max(zMax, Math.abs(zr(x)));
      const g = new THREE.Group(), zc = lado * (zMax + 0.0795), yc = 0.115;
      g.position.set(cx, yc, zc); g.userData.fin = g.position.clone();
      const m = new THREE.Mesh(gF, mFlot); m.castShadow = m.receiveShadow = true; g.add(m);
      // costuras: a lo largo (por fuera y arriba), cortada en las cinchas, y dos anillos en las puntas
      const Bs = new Bld(), as = 0.6;
      let tramo = [];
      const cierra = () => { if (tramo.length > 1) barrer(Bs, tramo, ...(() => { const f = marcos(tramo, V(0, 1, 0)); return [f.A, f.B]; })(), perfilCirculo(0.0013, 5, 0.008)); tramo = []; };
      for (let x = x0 + RF; x <= x1 - RF + 1e-6; x += 0.01) { if (XS.some(xs => Math.abs(x - xs) < 0.028)) { cierra(); continue; } const r = rad(x) + 0.0004; tramo.push(V(x - cx, r * Math.cos(as), lado * r * Math.sin(as))); }
      cierra();
      for (const xe of [x0 + RF, x1 - RF]) { const pts = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU; pts.push(V(xe - cx, Math.cos(a) * (RF + 0.0004), Math.sin(a) * (RF + 0.0004))); } const f = marcos(pts, V(1, 0, 0)); barrer(Bs, pts, f.A, f.B, perfilCirculo(0.0013, 5, 0.008)); }
      const ms = new THREE.Mesh(Bs.geo(), mHilo); ms.castShadow = false; ms.receiveShadow = true; g.add(ms);
      const Bd = new Bld(), hebF = [];
      for (const xk of XS) {
        const zR = zr(xk), rk = rad(xk) + 0.0012, P2 = [];
        for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; P2.push([zR + Math.cos(a) * (NI.rR + 0.0012), NI.yR + Math.sin(a) * (NI.rR + 0.0012)], [zc + Math.cos(a) * rk, yc + Math.sin(a) * rk]); }
        const h2 = casco2D(P2); h2.push(h2[0]);
        const pts = simplificar(remuestrear(h2.map(([z, y]) => V(xk - cx, y - yc, z - zc)), 0.005), 0.07);
        barrer(Bd, pts, pts.map(() => X1), marcos(pts).T.map(t => t.clone().cross(X1).normalize()), perfilCinta(0.04, 0.0018));
        let ib = 0, bz = -1e9; pts.forEach((p, i) => { const v = p.z * lado; if (v > bz && Math.abs(p.y) < 0.03) { bz = v; ib = i; } });
        const nrm = V(0, 0, lado); hebF.push(new THREE.Matrix4().makeBasis(X1, nrm, X1.clone().cross(nrm)).scale(V(0.8, 1, 0.8)).setPosition(V(xk - cx, 0, lado * (rk + 0.0009))));
      }
      const mk = new THREE.Mesh(Bd.geo(), mCincha); mk.castShadow = mk.receiveShadow = true; g.add(mk);
      const mh = new THREE.Mesh(mergeGeometries(hebF.map(Mh => gHeb.clone().applyMatrix4(Mh))), M.acero); mh.castShadow = true; g.add(mh);
      g.userData.cinchas = [mk, mh]; cuerpo.add(g); flot.push(g);
    }
  }

  // ---------------- estado
  const st = { flotadores: 0, eslinga: 1, vertical: 0 };
  out.argollaLocal = V(); out.argollaCentro = V(); out.anclajesLocal = anclas.map(() => V()); out.pacienteLocal = V(); out.fondoLocal = V();
  const pac = V(-0.42, hH ? hH.max(-0.42, 0, 0.03, 0.06) : 0.2, 0);
  const Mc = new THREE.Matrix4(), McI = new THREE.Matrix4(), q = new THREE.Quaternion(), qr = new THREE.Quaternion();
  let hTodo = null;
  function sobre(p) {      // (marco G) la cinta floja no atraviesa al herido, el casco ni el tubo: se apoya encima
    if (!hTodo) {
      hTodo = new Alturas(-1.3, 1.3, -0.45, 0.45, 0.01); hTodo.geometria(gIn);
      if (hH) for (let k = 0; k < hH.nz; k++) for (let i = 0; i < hH.nx; i++) { const y = hH.h[k * hH.nx + i]; if (y > -1e8) hTodo.punto(hH.x0 + i * hH.p, y + 0.012, hH.z0 + k * hH.p); }
      for (const r of ptsR) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) hTodo.punto(r.x + dx * 0.01, NI.yR + NI.rR + 0.002, r.z + dz * 0.01);
    }
    const l = p.clone().applyMatrix4(McI), h = hTodo.en(l.x, l.z); if (h > -1e8 && l.y < h + 0.004) { l.y = h + 0.004; p.copy(l.applyMatrix4(Mc)); }
    return p;
  }
  out.set = (o = {}) => {
    for (const k of Object.keys(st)) if (o[k] !== undefined) st[k] = cl(+o[k]);
    // 1) camilla horizontal (vertical = 0) o colgada de la cabecera (vertical = 1); el c.d.g. siempre bajo la argolla
    q.setFromAxisAngle(V(0, 0, 1), -st.vertical * Math.PI / 2);
    const qa = anclas[0].p.clone().sub(C).applyQuaternion(q), dC = qa.y + Math.sqrt(Math.max(0, LR * LR - qa.x * qa.x - qa.z * qa.z));
    cuerpo.quaternion.copy(q); cuerpo.position.copy(R1).add(V(0, -dC, 0)).sub(C.clone().applyQuaternion(q));
    cuerpo.updateMatrix(); Mc.copy(cuerpo.matrix); McI.copy(Mc).invert();
    // 2) flotadores: llegan desde fuera (0 → 1) y al final se ven sus cinchas cerradas
    flot.forEach((g, i) => { const k = st.flotadores, e = 1 - (1 - k) ** 3, lado = i ? 1 : -1; g.visible = k > 0.001; g.position.copy(g.userData.fin).add(V(0, 0.22 * (1 - e), lado * 0.55 * (1 - e))); g.userData.cinchas.forEach(m => { m.visible = k > 0.97; }); });
    // 3) eslinga: argolla (tendida sobre el herido con eslinga = 0; sube y se pone vertical hasta quedar los ramales tensos con 1)
    const e = st.eslinga, tenso = e > 0.999, centro = R1.clone();
    if (!tenso) { const y0 = (hH ? hH.max(C.x, 0, 0.1, 0.1) : 0.06) + RS + 0.01; centro.y = mix(y0, R1.y, sst(0, 1, e)); }
    qr.setFromAxisAngle(X1, -(1 - sst(0, 0.35, e)) * Math.PI / 2);
    arg.position.copy(centro); arg.quaternion.copy(qr);
    out.argollaCentro.copy(centro); out.argollaLocal.copy(V(0, RC, 0).applyQuaternion(qr).add(centro));
    const qrI = qr.clone().invert();
    anclas.forEach((an, i) => {
      const pW = an.p.clone().applyMatrix4(Mc), tW = an.t.clone().transformDirection(Mc); out.anclajesLocal[i].copy(pW);
      const suelto = !an.cab && st.vertical > 0.001;
      mosq[i].visible = ramales[i].visible = !suelto; if (suelto) return;
      const d = centro.clone().sub(pW).normalize(); if (d.y < 0.3) { d.y = 0.3; d.normalize(); }
      const z = tW.clone().addScaledVector(d, -tW.dot(d)).normalize(), x = d.clone().cross(z).normalize();
      const o0 = pW.clone().addScaledVector(d, -(NI.rR + MR)).addScaledVector(x, -MA);
      mosq[i].matrix.makeBasis(x, d, z).setPosition(o0); mosq[i].matrixWorldNeedsUpdate = true;
      const cB = o0.clone().addScaledVector(x, MA).addScaledVector(d, 2 * MB);
      const dl = cB.clone().sub(centro).applyQuaternion(qrI), t = Math.atan2(dl.y, dl.x) + (an.lado * (an.cab ? -1 : 1)) * (WE / 2 + 0.0012) / RC;
      const cA = V(RC * Math.cos(t), RC * Math.sin(t), 0).applyQuaternion(qr).add(centro), eA = V(-Math.sin(t), Math.cos(t), 0).applyQuaternion(qr);
      const l = ramal(i, cA, eA, cB, x, !tenso); if (tenso && !st.vertical) largo[i] = l;
    });
    out.pacienteLocal.copy(pac).applyMatrix4(Mc); out.fondoLocal.set(0, 0, 0).applyMatrix4(Mc);
    return out;
  };
  out.set({ eslinga: 1, vertical: 0 });
  esl.visible = opts.eslinga !== false;
  out.set({ flotadores: opts.flotadores ? 1 : 0, eslinga: typeof opts.eslinga === 'number' ? opts.eslinga : 1, vertical: opts.vertical ?? 0 });
  out.tris = tris(G);
  return out;
}

// ================================================================== COLLARÍN cervical
// Rígido, de plástico claro por fuera y espuma oscura por dentro y en los bordes: banda entre los hombros y la cabeza que
// tapa el cuello y la barbilla (con el casco y la pantalla no se ve nada de la cara). Se ajusta a la malla posada: en
// cada dirección alrededor del cuello, radio = cuello + 12 mm; el borde de abajo y el de arriba, donde el cuerpo (hombros,
// pecho, barbilla, nuca) llega a ese radio. Marco del hueso neck01.
function collarin(P, o = {}) {
  const G = new THREE.Group(); G.name = 'collarin';
  P.pegar(G, 'neck01', V(0, 0, 0)); P.G.updateMatrixWorld(true);
  const I = G.matrixWorld.clone().invert(), o0 = G.getWorldPosition(V());
  const ey = P.bone.head.getWorldPosition(V()).applyMatrix4(I), Lc = ey.length(); ey.normalize();
  const fw = V(0, 0, 1).transformDirection(P.G.matrixWorld).transformDirection(I);
  const ez = fw.addScaledVector(ey, -fw.dot(ey)).normalize(), ex = ey.clone().cross(ez).normalize();
  const n = P.mesh.geometry.attributes.position.count, v = V(), pts = [];
  for (let i = 0; i < n; i++) { P.mesh.getVertexPosition(i, v); v.applyMatrix4(P.mesh.matrixWorld); if (v.distanceTo(o0) > 0.34) continue; v.applyMatrix4(I); pts.push([v.dot(ex), v.dot(ey), v.dot(ez)]); }
  const hm = Lc * (o.medio ?? 0.5); let ca = 0, cb = 0, nn = 0;
  for (const [a, h, b] of pts) if (Math.abs(h - hm) < 0.012 && Math.hypot(a, b) < 0.1) { ca += a; cb += b; nn++; }
  ca /= nn || 1; cb /= nn || 1;
  // radio máximo del cuerpo por columna (ángulo; 0 = delante) y altura; los huecos se rellenan con los vecinos (± 8 mm)
  const NC = 40, dh = 0.004, h0 = hm - 0.13, NK = Math.ceil(0.26 / dh) + 1, R0 = new Float32Array(NC * NK).fill(-1);
  for (const [a, h, b] of pts) {
    const k = Math.round((h - h0) / dh); if (k < 0 || k >= NK) continue;
    const da = a - ca, db = b - cb, r = Math.hypot(da, db), j0 = Math.round(((Math.atan2(da, db) / TAU + 1) % 1) * NC);
    for (let dj = -1; dj <= 1; dj++) { const j = ((j0 + dj) % NC + NC) % NC; if (r > R0[j * NK + k]) R0[j * NK + k] = r; }
  }
  const Rm = R0.slice(); for (let j = 0; j < NC; j++) for (let k = 0; k < NK; k++) for (let d = -2; d <= 2; d++) { const q = k + d; if (q >= 0 && q < NK) Rm[j * NK + k] = Math.max(Rm[j * NK + k], R0[j * NK + q]); }
  const km = Math.round((hm - h0) / dh), rc = [], hb = [], ht = [];
  for (let j = 0; j < NC; j++) { let m = 0; for (let k = km - 4; k <= km + 4; k++) m = Math.max(m, Rm[j * NK + k]); rc.push(m + 0.012); }
  for (let it = 0; it < 3; it++) { const r0 = rc.slice(); for (let j = 0; j < NC; j++) rc[j] = Math.max(r0[j], (r0[(j + NC - 1) % NC] + r0[(j + 1) % NC]) / 2); }
  for (let j = 0; j < NC; j++) {
    let kb = km; while (kb > 0 && Rm[j * NK + kb - 1] < rc[j] - 0.002 && (km - kb) * dh < 0.1) kb--;
    let kt = km; while (kt < NK - 1 && Rm[j * NK + kt + 1] < rc[j] - 0.002 && (kt - km) * dh < 0.085) kt++;
    hb.push(h0 + kb * dh + 0.003); ht.push(h0 + kt * dh - 0.003);
  }
  for (let it = 0; it < 2; it++) { const b0 = hb.slice(), t0 = ht.slice(); for (let j = 0; j < NC; j++) { const a = (j + NC - 1) % NC, c = (j + 1) % NC; hb[j] = Math.max(b0[j], (b0[a] + b0[c]) / 2); ht[j] = Math.min(t0[j], (t0[a] + t0[c]) / 2); } }
  // perfil de cada columna (r, h): cara de fuera (plástico) y el resto (espuma: dentro y bordes redondos)
  const T = 0.007, NT = 5, fuera = [], dentro = [];
  for (let j = 0; j <= NC; j++) {
    const jj = j % NC, r = rc[jj], b = hb[jj], t = ht[jj], F = [], D = [];
    for (let m = 0; m <= NT; m++) F.push([r + T, mix(t, b, m / NT)]);
    for (let m = 0; m <= 4; m++) { const a = -m / 4 * Math.PI; D.push([r + T / 2 + T / 2 * Math.cos(a), b + T / 2 * Math.sin(a)]); }
    for (let m = 1; m < NT; m++) D.push([r, mix(b, t, m / NT)]);
    for (let m = 0; m <= 4; m++) { const a = Math.PI - m / 4 * Math.PI; D.push([r + T / 2 + T / 2 * Math.cos(a), t + T / 2 * Math.sin(a)]); }
    fuera.push(F); dentro.push(D);
  }
  const malla = (perf, cerrar) => {
    const Bd = new Bld(), ids = [];
    perf.forEach((pr, j) => { const f = j / NC * TAU, s = Math.sin(f), c = Math.cos(f); ids.push(pr.map(([r, h]) => Bd.v(ex.clone().multiplyScalar(ca + s * r).addScaledVector(ey, h).addScaledVector(ez, cb + c * r), V(0, 1, 0), f * r, h))); });
    for (let j = 0; j < NC; j++) for (let m = 0; m < ids[j].length - 1; m++) Bd.q(ids[j][m], ids[j + 1][m], ids[j + 1][m + 1], ids[j][m + 1]);
    const g = Bd.geo(); g.computeVertexNormals();
    // la cara de fuera hacia fuera (lejos del eje del cuello)
    const pa = g.attributes.position, na = g.attributes.normal, i0 = ids[Math.floor(NC / 4)][1], p = V().fromBufferAttribute(pa, i0);
    const rad = p.clone().addScaledVector(ey, -p.dot(ey)).sub(ex.clone().multiplyScalar(ca).addScaledVector(ez, cb)), nv = V().fromBufferAttribute(na, i0);
    if ((nv.dot(rad) < 0) !== !!cerrar) { const I2 = g.index.array; for (let q = 0; q < I2.length; q += 3) { const w = I2[q + 1]; I2[q + 1] = I2[q + 2]; I2[q + 2] = w; } g.index.needsUpdate = true; g.computeVertexNormals(); }
    return g;
  };
  const mP = matBase({ color: o.color ?? 0xd8d3c6, rough: 0.48, roughVar: 0.1, var: 0.05, sucio: 0.22, rayas: 0.12, roces: 0.25, sucioC: 0x6b6256, rayaC: 0xeeeae2, esc: [0.3, 0.1, 0.12], normal: 'marcasN', tile: [0.12, 0.12], nk: 0.1 });
  const mE = matBase({ color: 0x26282b, rough: 0.9, var: 0.08, sucio: 0.1, esc: [0.3, 0.1, 0.2], normal: 'espuma', tile: [0.02, 0.02], nk: 0.6 });
  G.add(new THREE.Mesh(malla(fuera, false), mP));
  // en la espuma, la cara del borde de abajo (primer punto del perfil) mira hacia fuera del eje igual que la de fuera
  G.add(new THREE.Mesh(malla(dentro, false), mE));
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return G;
}

// ================================================================== ENVOLTURA (tela que se ciñe al herido)
// puntos [z, y] del herido con x en [a, b]
function seccionX(nube, a, b) { const o = []; for (let i = 0; i < nube.length; i += 3) if (nube[i] >= a && nube[i] <= b) o.push([nube[i + 2], nube[i + 1]]); return o; }
// Sección (puntos [z, y]): envolvente convexa agrandada «hol» y cortada por abajo en y = yB (la tela apoyada bajo el
// herido). Para cada lado (+1 = hacia +Z, −1 = hacia −Z) da el camino desde el centro de abajo (0, yB) por ese lado, por
// encima del herido y de vuelta: arco s y ángulo de giro th (0 = horizontal hacia fuera; sube al girar). Con «cierre» c la
// tela se dobla c veces lo que haría falta para ceñirse (c = 0 plana en el suelo, c = 1 ceñida).
function contornoSeccion(sec, hol, yB) {
  if (sec.length < 3) sec = [[-0.06, yB + 0.02], [0.06, yB + 0.02], [0, yB + 0.06]];
  const c1 = casco2D(sec), dil = [];
  for (const [z, y] of c1) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; dil.push([z + Math.cos(a) * hol, y + Math.sin(a) * hol]); }
  // la tela no queda en el aire bajo el herido: al menos en el centro llega al suelo
  { let z0 = 1e9, z1 = -1e9; for (const [z] of c1) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const zm = (z0 + z1) / 2; dil.push([zm - 0.06, yB - 0.0005], [zm + 0.06, yB - 0.0005]); }
  const H = casco2D(dil);
  let ymin = 1e9; for (const p of H) ymin = Math.min(ymin, p[1]); const yc = Math.max(yB, ymin + 1e-4);
  // cadena de arriba (y ≥ yc), en sentido antihorario, desde el cruce de la derecha hasta el de la izquierda
  const n = H.length; let i0 = -1;
  for (let i = 0; i < n; i++) { const a = H[i], b = H[(i + 1) % n]; if (a[1] < yc && b[1] >= yc) { i0 = i; break; } }
  const U = [];
  if (i0 >= 0) {
    const a = H[i0], b = H[(i0 + 1) % n], t = (yc - a[1]) / (b[1] - a[1]); U.push([mix(a[0], b[0], t), yc]);
    for (let k = 1; k <= n; k++) {
      const p = H[(i0 + k) % n], q = H[(i0 + k + 1) % n];
      if (p[1] >= yc) U.push(p);
      if (p[1] >= yc && q[1] < yc) { const t2 = (yc - p[1]) / (q[1] - p[1]); U.push([mix(p[0], q[0], t2), yc]); break; }
    }
  }
  const camino = lado => {
    const pts = lado > 0 ? [[0, yc], ...U, [0, yc]] : [[0, yc], ...U.slice().reverse(), [0, yc]];
    const P3 = remuestrear(pts.map(([z, y]) => V(z, y, 0)), 0.004), s = [0], th = [];
    for (let i = 1; i < P3.length; i++) s.push(s[i - 1] + P3[i].distanceTo(P3[i - 1]));
    let prev = 0;
    for (let i = 0; i < P3.length - 1; i++) {
      const dz = P3[i + 1].x - P3[i].x, dy = P3[i + 1].y - P3[i].y; let a = Math.atan2(dy, lado * dz);
      while (a - prev > Math.PI) a -= TAU; while (a - prev < -Math.PI) a += TAU; th.push(a); prev = a;
    }
    th.push(prev);
    return { s, th, L: s[s.length - 1], lado };
  };
  return { der: camino(1), izq: camino(-1), yB: yc };
}
// puntos [z, y, nz, ny] del camino doblado con el cierre c en los arcos pedidos (en orden creciente); n = normal hacia fuera
// (la cara de la tela que no toca al herido)
function doblar(cam, c, arcos, yB) {
  const out = []; let k = 0, z = 0, y = yB;
  for (const sq of arcos) {
    while (k < cam.s.length - 1 && cam.s[k + 1] <= sq) { const ds = cam.s[k + 1] - cam.s[k], f = c * cam.th[k]; z += cam.lado * Math.cos(f) * ds; y += Math.sin(f) * ds; k++; }
    const r = sq - cam.s[k], f = c * cam.th[Math.min(k, cam.th.length - 1)];
    out.push([z + cam.lado * Math.cos(f) * r, y + Math.sin(f) * r, cam.lado * Math.sin(f), -Math.cos(f)]);
  }
  return out;
}
// Paño de tela: filas en xs, de −wI(x) a +wD(x) (arco desde el centro). Tablillas: franjas (fracción del ancho) que abultan
// «tb» hacia fuera (con cantos marcados) y sus costuras. Devuelve la geometría, los bordes y las costuras.
function pano(secs, xs, wI, wD, c, o = {}) {
  const NSd = o.cols ?? 24, tabl = o.tablillas || [], tb = o.tb ?? 0.004, Bd = new Bld(), filas = [];
  const fr = []; for (let j = 0; j <= NSd; j++) fr.push(j / NSd);
  for (const [a, b] of tabl) fr.push(a, b, mix(a, b, 0.12), mix(a, b, 0.5), mix(a, b, 0.88));
  const F = [...new Set(fr.filter(f => f >= 0 && f <= 1).map(f => Math.round(f * 1e5) / 1e5))].sort((a, b) => a - b);
  const bulto = f => { for (const [a, b] of tabl) if (f > a && f < b) { const u = (f - a) / (b - a); return tb * Math.min(1, Math.sin(Math.PI * u) * 3.2); } return 0; };
  const cost = []; for (const [a, b] of tabl) for (const f of [a, b]) { const j = F.indexOf(Math.round(f * 1e5) / 1e5); if (j >= 0) cost.push([j, -1], [j, 1]); }
  const lineas = cost.map(() => []), bordeI = [], bordeD = [];
  xs.forEach(x => {
    const sc = secs(x), wi = wI(x), wd = wD(x), fila = [];
    // pi[j] y pd[j]: a F[j]·ancho del centro por cada lado; la fila va del borde izquierdo (−Z) al derecho
    const pi = doblar(sc.izq, c, F.map(f => f * wi), sc.yB), pd = doblar(sc.der, c, F.map(f => f * wd), sc.yB), todos = [];
    for (let j = F.length - 1; j >= 1; j--) todos.push([pi[j], -F[j] * wi, F[j]]);
    for (let j = 0; j < F.length; j++) todos.push([pd[j], F[j] * wd, F[j]]);
    for (const [[z, y, nz, ny], s, f] of todos) { const b = bulto(f); fila.push(Bd.v(V(x, y + ny * b, z + nz * b), V(0, -ny, -nz), s, x)); }
    // costuras de los bolsillos de las tablillas: un hilo por cada cara
    cost.forEach(([j, lado], i) => { const [z, y, nz, ny] = (lado < 0 ? pi : pd)[j]; lineas[i].push([V(x, y + ny * 0.0006, z + nz * 0.0006), V(x, y - ny * 0.0006, z - nz * 0.0006)]); });
    filas.push(fila); bordeI.push(V(x, todos[0][0][1], todos[0][0][0])); bordeD.push(V(x, todos[todos.length - 1][0][1], todos[todos.length - 1][0][0]));
  });
  for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < filas[i].length - 1; j++) Bd.q(filas[i][j], filas[i][j + 1], filas[i + 1][j + 1], filas[i + 1][j]);
  const g = Bd.geo(); g.computeVertexNormals();
  // la cara «de fuera» hacia abajo en el fondo: si no, se da la vuelta
  const ny0 = g.attributes.normal.getY(filas[Math.floor(filas.length / 2)][Math.floor(filas[0].length / 2)]);
  if (ny0 > 0) { const I = g.index.array; for (let t = 0; t < I.length; t += 3) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } g.index.needsUpdate = true; g.computeVertexNormals(); }
  const costuras = []; for (const l of lineas) for (const k of [0, 1]) costuras.push(l.map(p => p[k]));
  return { g, bordeI, bordeD, filas, F, costuras };
}
// tubo (dobladillo, hilo, cuerda) por una polilínea
function tubo(Bd, pts, r, nr = 6, vk = 0.01) { if (pts.length < 2) return; const f = marcos(pts); barrer(Bd, pts, f.A, f.B, perfilCirculo(r, nr, vk)); }
// cinta plana por una polilínea con el ancho a lo largo de X (todas las cinchas de la lona van en planos x = cte)
function cintaX(Bd, pts, w = 0.038, t = 0.0018, tapa = 0) {
  const p = simplificar(pts, 0.03, 0.08); if (p.length < 2) return null;
  const X = V(1, 0, 0), f = marcos(p), Bv = f.T.map(tt => tt.clone().cross(X).normalize());
  barrer(Bd, p, p.map(() => X), Bv, perfilCinta(w, t));
  const n = p.length - 1;
  if (tapa & 1) tapaCinta(Bd, p[0], f.T[0], X, Bv[0], w, t, false);
  if (tapa & 2) tapaCinta(Bd, p[n], f.T[n], X, Bv[n], w, t, true);
  return p;
}
// polilínea 2D: longitud, recorte a la longitud L y remuestreo a n puntos
const largo2 = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
function cortar2(pts, L) {
  const o = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L) { const t = (L - acc) / (d || 1); o.push([mix(pts[i - 1][0], pts[i][0], t), mix(pts[i - 1][1], pts[i][1], t)]); return o; }
    acc += d; o.push(pts[i]);
  }
  return o;
}
function remuestrear2(pts, n) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1], o = []; let j = 1;
  for (let k = 0; k < n; k++) { const s = L * k / (n - 1); while (j < pts.length - 1 && cum[j] < s) j++; const f = cl((s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1)); o.push([mix(pts[j - 1][0], pts[j][0], f), mix(pts[j - 1][1], pts[j][1], f)]); }
  return o;
}
// Cinta suelta que sale del borde de la tela (E, con la dirección de la tela te): si la tela se abre hacia fuera, sigue un
// poco y cae; si se cierra hacia dentro, da la vuelta al borde y baja por encima de la tela (Qf: cara de fuera, del borde
// hacia el centro) hasta lo más saliente. Luego cae en vertical y sigue por el suelo (y = yS) hacia fuera. Largo L.
function colgar(E, te, Qf, lado, L, yS) {
  let jm = 0, best = -1e9;
  for (let j = 0; j < Qf.length; j++) { const o = lado * Qf[j][0]; if (o > best + 1e-6) { best = o; jm = j; } else if (o < best - 0.03) break; }
  const pts = [E];
  if (jm === 0 || lado * E[0] >= best - 0.002) { const a = [E[0] + te[0] * 0.014, E[1] + te[1] * 0.014]; pts.push(a, [a[0] + lado * 0.01, a[1] - 0.004]); }
  else { pts.push([E[0] + te[0] * 0.006, E[1] + te[1] * 0.006]); for (let j = 0; j <= jm; j++) pts.push(Qf[j]); }
  const u = pts[pts.length - 1], zb = u[0] + lado * 0.005;
  if (u[1] > yS + 0.03) pts.push([zb, u[1] - 0.012], [zb, yS + 0.014]);
  pts.push([zb + lado * 0.012, yS], [zb + lado * 2, yS]);
  return cortar2(pts, L).map(([z, y]) => [z, Math.max(yS, y)]);
}

// ================================================================== NEIL ROBERTSON
// Lona de algodón (caqui) con tablillas de madera cosidas a lo largo en bolsillos; tres partes (cabeza, tronco y piernas)
// que envuelven al herido como un capullo: las tablillas son rígidas a lo largo, así que cada parte es un tubo recto
// (la de las piernas, que se estrecha hacia los pies). Cinchas cosidas por fuera de lado a lado: por un borde sale el
// cabo largo, por el otro una lengüeta con la hebilla de acero. Dos cuerdas de la cabeza a una argolla (para izarla) y
// una cuerda guía en los pies. El herido lleva casco con pantalla y collarín.
// Marco local: tumbada en el suelo (y = 0 es el suelo), eje largo X, cabeza hacia −X, cara del herido hacia +Y.
export function makeNeil(R, opts = {}) {
  const M = materiales(), P = piezas();
  const G = new THREE.Group(); G.name = 'NEIL';
  const mLona = matBase({ color: opts.colorLona ?? 0x867756, rough: 0.92, roughVar: 0.08, var: 0.16, sucio: 0.45, roces: 0.35, rayaC: 0xa89a78, sucioC: 0x4a3f2f, esc: [0.6, 0.18, 0.35], normal: 'lona', tile: [0.008, 0.008], nk: 0.8, side: THREE.DoubleSide });
  const mHem = matBase({ color: 0x77694b, rough: 0.92, var: 0.12, sucio: 0.55, sucioC: 0x4a3f2f, esc: [0.5, 0.15, 0.3], normal: 'lona', tile: [0.008, 0.008], nk: 0.6 });
  const mHilo = matBase({ color: 0x5b523c, rough: 0.85, var: 0.1, sucio: 0.3, esc: [0.5, 0.1, 0.2] });
  const mCinta = matCincha(opts.colorCinchas ?? 0x50493a, { sucio: 0.45 });
  const mCuerda = matBase({ color: 0xb09868, rough: 0.92, var: 0.12, sucio: 0.45, sucioC: 0x5a4a33, esc: [0.5, 0.12, 0.3], normal: 'cuerda', tile: [0.04, 0.02], nk: 1.0 });
  const YB = 0.0075, XC = opts.xCabeza ?? -0.95, HOL = 0.016, out = { G, tris: 0 };
  // herido
  let nube, nC;
  if (opts.paciente !== false) {
    const Pc = herido(R, { seed: opts.seed ?? 11, pies: 'relajados', ropa: { cuerpo: 'hombre', manga: 'larga', abrigo: true, arriba: 0x7a2f26, abajo: 0x34373c, zapatos: 0x3b3a38, ...(opts.ropa || {}) } });
    cascoRescate(Pc, opts.casco ?? 0xe8e6df);
    if (opts.collarin !== false) collarin(Pc);
    nube = tumbarEn(Pc, XC, () => YB + 0.0016, 0, { plano: true }); nC = Pc.nCuerpo;
    G.add(Pc.G); out.persona = Pc;
  } else {   // sin herido: un maniquí de puntos (para que la lona tenga forma al cerrarse)
    const pts = []; for (let x = XC; x < XC + 1.8; x += 0.02) for (let a = 0; a < TAU; a += 0.3) { const r = x < XC + 0.26 ? 0.11 : x < XC + 0.95 ? 0.2 : 0.14; pts.push(x, YB + 0.0016 + r * 0.6 * (1 + Math.sin(a)), r * Math.cos(a)); }
    nube = new Float32Array(pts); nC = nube.length / 3;
  }
  let xMin = 1e9, xMax = -1e9; for (let i = 0; i < nube.length; i += 3) { xMin = Math.min(xMin, nube[i]); xMax = Math.max(xMax, nube[i]); }
  const cen = V(); for (let i = 0; i < nC * 3; i += 3) cen.add(V(nube[i], nube[i + 1], nube[i + 2])); cen.divideScalar(nC);
  // hombros: primera x (desde la cabeza) en que el cuerpo es más ancho que 17 cm a cada lado
  let xS = XC + 0.3; for (let x = XC + 0.15; x < XC + 0.6; x += 0.01) { let w = 0; for (let i = 0; i < nube.length; i += 3) if (Math.abs(nube[i] - x) < 0.006) w = Math.max(w, Math.abs(nube[i + 2])); if (w > 0.17) { xS = x; break; } }
  // cadera: la parte del tronco llega hasta la punta de los dedos (los brazos van dentro): muñeca + 19 cm
  let xMano = XC + 0.95;
  if (out.persona) for (const s of ['L', 'R']) xMano = Math.max(xMano, G.worldToLocal(out.persona.bone[`wrist.${s}`].getWorldPosition(V())).x + 0.19);
  const xN = xS - 0.045, xH = Math.min(xMano + 0.02, XC + 1.12), xF = xMax + 0.03;
  const PARTES = [
    { x0: XC - 0.03, x1: xN, lim: 0.42, gap: 0.075, nT: 4, ventana: [xMin - 0.01, xN + 0.02] },
    { x0: xN + 0.012, x1: xH, lim: 0.8, gap: 0.03, nT: 8, ventana: [xN - 0.03, xH + 0.03] },
    { x0: xH + 0.012, x1: xF, lim: 0.62, gap: 0.03, nT: 6, ventana: [xH - 0.02, xMax + 0.01] },
  ];
  const partes = PARTES.map((p, k) => {
    const cache = new Map();
    const secs = x => {
      const key = p.ventana ? 0 : Math.round(x * 100);
      if (!cache.has(key)) { const [a, b] = p.ventana || [Math.max(xH - 0.02, x - 0.2), Math.min(xMax + 0.01, x + 0.2)]; cache.set(key, contornoSeccion(seccionX(nube, a, b), HOL, YB)); }
      return cache.get(key);
    };
    // arco hasta lo más alto del contorno (por cada lado)
    // (si arriba hay un tramo casi plano, su punto medio: ahí se juntan las dos alas)
    const tope = (x, lado) => {
      const sc = secs(x), cam = sc.izq, q = doblar(cam, 1, cam.s, sc.yB); let ym = -1e9, a = 1e9, b = -1e9;
      for (const pp of q) ym = Math.max(ym, pp[1]);
      q.forEach((pp, i) => { if (pp[1] >= ym - 0.004) { a = Math.min(a, cam.s[i]); b = Math.max(b, cam.s[i]); } });
      return lado < 0 ? (a + b) / 2 : cam.L - (a + b) / 2;
    };
    // ancho de cada lado: recto (lineal en x) y sin pasar de lo más alto menos «gap»
    const ancho = lado => {
      const xs = []; if (p.ventana) xs.push(p.x0, p.x1); else for (let x = p.x0; x <= p.x1 + 1e-6; x += 0.04) xs.push(Math.min(x, p.x1));
      const wv = xs.map(x => Math.min(p.lim, tope(x, lado) - p.gap)), w0 = wv[0], w1 = wv[wv.length - 1]; let d = 0;
      xs.forEach((x, i) => { d = Math.max(d, mix(w0, w1, (x - p.x0) / (p.x1 - p.x0)) - wv[i]); });
      return x => mix(w0, w1, cl((x - p.x0) / (p.x1 - p.x0))) - d;
    };
    const xs = []; if (p.ventana) xs.push(p.x0, p.x1); else { for (let x = p.x0; x < p.x1 - 0.01; x += p.paso) xs.push(x); xs.push(p.x1); }
    const r = { ...p, k, secs, wI: ancho(-1), wD: ancho(1), xs };
    if (opts.depurar) { const sc = secs(p.x0 + 0.05); let z0 = 1e9, z1 = -1e9, y1 = -1e9; const q = doblar(sc.izq, 1, sc.izq.s, sc.yB); for (const [z, y] of q) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); y1 = Math.max(y1, y); } console.log(`ERROR depurar NEIL parte ${k} x0=${p.x0.toFixed(2)} x1=${p.x1.toFixed(2)} wI=${r.wI(p.x0).toFixed(3)} wD=${r.wD(p.x0).toFixed(3)} topeI=${tope(p.x0 + 0.05, -1).toFixed(3)} topeD=${tope(p.x0 + 0.05, 1).toFixed(3)} L=${sc.izq.L.toFixed(3)} z=[${z0.toFixed(3)}, ${z1.toFixed(3)}] ymax=${y1.toFixed(3)}`); }
    return r;
  });
  const malla = (m, sombra = true) => { const k = new THREE.Mesh(new THREE.BufferGeometry(), m); k.castShadow = sombra; k.receiveShadow = true; G.add(k); return k; };
  const lonas = partes.map(() => malla(mLona)), hems = malla(mHem), hilos = malla(mHilo, false), cintas = malla(mCinta), hebs = malla(M.acero), cuerdas = malla(mCuerda), herr = malla(M.aceroOscuro);
  const RC = 0.05, RS = 0.0075;
  const arg = new THREE.Mesh(uvMetros(new THREE.TorusGeometry(RC, RS, 10, 40), TAU * RC, TAU * RS), M.aceroOscuro); arg.castShadow = arg.receiveShadow = true; G.add(arg);
  const XCINCHAS = [[XC + 0.1, 0], [xN + 0.13, 1], [xN + 0.36, 1], [xN + 0.58, 1], [xH + 0.15, 2], [xH + 0.42, 2], [Math.min(xF - 0.14, xH + 0.68), 2]];
  const LCU = 0.62;    // largo de cada cuerda de la cabeza (del ojal a la argolla)
  out.argollaLocal = V(); out.pacienteLocal = cen.clone(); out.guiaLocal = V(); out.cabezaLocal = V(XC, cen.y, 0);
  const swap = (mesh, g) => { if (mesh.geometry) mesh.geometry.dispose(); mesh.geometry = g; };
  const st = { cierre: NaN, izar: 0 };
  out.set = (o = {}) => {
    const c = cl(o.cierre ?? st.cierre), iz = cl(o.izar ?? st.izar);
    if (c === st.cierre && iz === st.izar) return out; st.cierre = c; st.izar = iz;
    const Bh = new Bld(), Bs = new Bld(), Bc = new Bld(), Br = new Bld(), heb = [], fer = [];
    // ---- lona
    let esquinas = null;
    partes.forEach((p, k) => {
      const tabl = [], h = 0.0125 / Math.max(p.wI(p.x0), p.wD(p.x0)); for (let j = 0; j < p.nT; j++) { const f = (j + 0.5) / p.nT; tabl.push([f - h, f + h]); }
      const r = pano(p.secs, p.xs, p.wI, p.wD, c, { tablillas: tabl, tb: 0.004, cols: 24 });
      swap(lonas[k], r.g);
      tubo(Bh, r.bordeI, 0.0035); tubo(Bh, r.bordeD, 0.0035);
      for (const i of [0, r.filas.length - 1]) { const ga = r.g.attributes.position; tubo(Bh, r.filas[i].map(j => V(ga.getX(j), ga.getY(j), ga.getZ(j))), 0.0035); }
      for (const l of r.costuras) { const q = simplificar(l, 0.02, 0.2); tubo(Bs, q, 0.0008, 3, 0.003); }
      if (k === 0) {   // ojales de las cuerdas: en las esquinas de la cabecera, a 2,5 cm de los bordes
        const x = p.x0 + 0.025, sc = p.secs(x);
        esquinas = [[sc.izq, p.wI(x)], [sc.der, p.wD(x)]].map(([cam, w]) => { const [z, y, nz, ny] = doblar(cam, c, [w - 0.025], sc.yB)[0]; return { p: V(x, y, z), n: V(0, ny, nz) }; });
      }
    });
    swap(hems, Bh.geo()); swap(hilos, Bs.geo());
    // ---- cinchas: cosida por fuera de borde a borde (pasa por debajo); por el borde izquierdo (−Z) sale el cabo largo y por
    // el derecho la lengüeta con la hebilla. Sueltas cuelgan por fuera; al cerrar (cierre 0,85 → 1) el cabo cruza por
    // encima y entra en la hebilla.
    const kB = sst(0.85, 1, c), X = V(1, 0, 0), yS = 0.0011;
    for (const [xq, k] of XCINCHAS) {
      const p = partes[k]; if (xq < p.x0 + 0.03 || xq > p.x1 - 0.03) continue;
      const sc = p.secs(xq), wi = p.wI(xq), wd = p.wD(xq), Lt = sc.izq.L;
      const a3 = q => V(xq, q[1], q[0]);
      const sep = (cam, arcos, d) => doblar(cam, c, arcos, sc.yB).map(([z, y, nz, ny]) => [z + nz * d, Math.max(yS, y + ny * d)]);
      const rango = (a, b, paso = 0.006) => { const r = []; for (let s = a; s < b - 1e-6; s += paso) r.push(s); r.push(b); return r; };
      const cosida = [...sep(sc.der, rango(0, wd), 0.0058).reverse(), ...sep(sc.izq, rango(0, wi), 0.0058).slice(1)];
      cintaX(Bc, cosida.map(a3));
      // dirección de la tela al salir de cada borde y su cara de fuera (para colgar)
      const salida = (cam, w) => { const [a, b] = sep(cam, [w - 0.004, w], 0.0058), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { E: b, te: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], Qf: sep(cam, rango(0, w), 0.0079).reverse() }; };
      const sI = salida(sc.izq, wi), sD = salida(sc.der, wd);
      const Llargo = Lt - wd + 0.2 - wi, Llen = 0.045;
      let cabo = colgar(sI.E, sI.te, sI.Qf, -1, Llargo, yS), len = colgar(sD.E, sD.te, sD.Qf, 1, Llen, yS);
      if (kB > 0) {
        const caboC = sep(sc.izq, rango(wi, Lt - wd + 0.2), 0.0078), lenC = sep(sc.der, rango(wd, wd + Llen), 0.0058);
        const mezcla = (a, b) => { const A = remuestrear2(a, 48), B = remuestrear2(b, 48); return A.map((q, i) => [mix(q[0], B[i][0], kB), mix(q[1], B[i][1], kB)]); };
        cabo = kB > 0.999 ? caboC : mezcla(cabo, caboC); len = kB > 0.999 ? lenC : mezcla(len, lenC);
      }
      cintaX(Bc, cabo.map(a3), 0.038, 0.0018, 2);
      cintaX(Bc, len.map(a3), 0.038, 0.0018, 2);
      // hebilla al final de la lengüeta (su eje Y, hacia fuera de la tela o hacia arriba en el suelo)
      const L3 = len.map(a3), m = L3.length - 1, pb = L3[m].clone(), t = L3[m].clone().sub(L3[Math.max(0, m - 2)]).normalize();
      pb.addScaledVector(t, -0.012);
      let nb = X.clone().cross(t).normalize();
      const fuera = pb.y < 0.02 && Math.abs(t.y) < 0.3 ? V(0, 1, 0) : pb.clone().sub(V(xq, sc.yB + 0.12, 0)).setX(0);
      if (nb.dot(fuera) < 0) nb.negate();
      heb.push(new THREE.Matrix4().makeBasis(X, nb, X.clone().cross(nb)).scale(V(0.76, 1, 0.76)).setPosition(pb.addScaledVector(nb, 0.001)));
    }
    swap(cintas, Bc.geo());
    swap(hebs, heb.length ? mergeGeometries(heb.map(Mh => P.hebilla.clone().applyMatrix4(Mh))) : new THREE.BufferGeometry());
    // ---- argolla y cuerdas de la cabeza: en el suelo delante de la cabeza (izar = 0) o tensas a lo largo del eje (izar = 1)
    const ym = (esquinas[0].p.y + esquinas[1].p.y) / 2, dz = Math.abs(esquinas[0].p.z - esquinas[1].p.z) / 2;
    // (en el suelo la argolla apoya por detrás y, por delante, sobre las gazas de las cuerdas: queda algo inclinada)
    const A0 = V(XC - 0.03 - 0.5, 0.014, 0), A1 = V(Math.min(esquinas[0].p.x, esquinas[1].p.x) - Math.sqrt(Math.max(0.01, LCU * LCU - dz * dz)) - RC, ym, 0);
    const e = sst(0, 1, iz), A = A0.clone().lerp(A1, e), qR = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (1 - e) * 0.1304);
    arg.position.copy(A); arg.quaternion.copy(qR).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2));
    out.argollaLocal.copy(A).add(V(-RC, 0, 0).applyQuaternion(qR));
    esquinas.forEach((q, i) => {
      const sg = i ? 1 : -1, ojo = q.p.clone().addScaledVector(q.n, 0.004);
      // ojal metálico en la lona
      const to = new THREE.TorusGeometry(0.009, 0.0025, 6, 16); to.applyMatrix4(new THREE.Matrix4().makeBasis(V(1, 0, 0), q.n.clone().cross(V(1, 0, 0)).normalize(), q.n).setPosition(q.p)); fer.push(limpia(uvMetros(to, 0.05, 0.02)));
      // cuerda: del ojal a la barra de la argolla, con la comba que le sobra (apoyada en el suelo si llega)
      const rad = V(Math.cos(sg * 0.35), 0, Math.sin(sg * 0.35)).applyQuaternion(qR), arriba = V(0, 1, 0).applyQuaternion(qR);
      const Bb = A.clone().addScaledVector(rad, RC), B = Bb.clone().addScaledVector(rad, 0.02), cuerda = B.distanceTo(ojo);
      const comba = cuerda < LCU ? Math.sqrt(3 * cuerda * (LCU - cuerda) / 8) : 0, pts = [];
      for (let j = 0; j <= 30; j++) { const t = j / 30, pp = ojo.clone().lerp(B, t); pp.y = Math.max(0.0066, pp.y - 4 * comba * t * (1 - t)); pts.push(pp); }
      tubo(Br, pts, 0.0065, 8, 0.02);
      // ayustes (más gruesos) en los dos extremos y la gaza que abraza la argolla
      tubo(Br, remuestrear(pts, 0.01).slice(0, 8), 0.0082, 8, 0.02); const pr = remuestrear(pts, 0.01); tubo(Br, pr.slice(pr.length - 8), 0.0082, 8, 0.02);
      const ga = new THREE.TorusGeometry(0.0145, 0.006, 8, 18, Math.PI * 1.5); ga.rotateZ(Math.PI * 0.25);   // hueco hacia +X local
      ga.applyMatrix4(new THREE.Matrix4().makeBasis(rad, arriba, rad.clone().cross(arriba)).setPosition(Bb)); fer.push(limpia(uvMetros(ga, 0.09, 0.02)));
    });
    // ---- cuerda guía de los pies: sale del ojal de la punta y queda en el suelo haciendo eses
    const pF = V(xF - 0.02, YB + 0.0045, 0), guia = [pF];
    { const to = new THREE.TorusGeometry(0.009, 0.0025, 6, 16); to.rotateX(Math.PI / 2); to.translate(pF.x, YB + 0.0005, 0); fer.push(limpia(uvMetros(to, 0.05, 0.02))); }
    for (let i = 1; i <= 40; i++) { const t = i / 40; guia.push(V(pF.x + 0.05 + t * 1.5, 0.0066, 0.18 * Math.sin(t * 5.2) * t + 0.05 * t)); }
    tubo(Br, guia, 0.0065, 8, 0.02); out.guiaLocal.copy(guia[guia.length - 1]);
    swap(cuerdas, Br.geo());
    swap(herr, fer.length ? mergeGeometries(fer) : new THREE.BufferGeometry());
    out.tris = tris(G);
    return out;
  };
  out.set({ cierre: opts.cierre ?? 1, izar: opts.izar ?? 0 });
  return out;
}

// ================================================================== piezas para cuerdas: mosquetón y destorcedor
// mosquetón oval de acero (marco: Y = eje largo, del ojo de abajo al de arriba; X = ancho; Z = normal a su plano)
let GMOSQ = null;
function geoMosqueton() {
  if (GMOSQ) return GMOSQ;
  const A = 0.024, B = 0.052, r = 0.0055, pts = [];
  for (let i = 0; i < 48; i++) { const t = i / 48 * TAU, c = Math.cos(t), s = Math.sin(t), p = 2.4; pts.push(V(A * Math.sign(c) * Math.abs(c) ** (2 / p), B * Math.sign(s) * Math.abs(s) ** (2 / p), 0)); }
  const g = uvMetros(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, r, 8, true), 0.32, 0.035);
  const casq = uvMetros(new THREE.CylinderGeometry(0.0082, 0.0082, 0.03, 14), 0.05, 0.03); casq.translate(A, 0.006, 0);   // casquillo del gatillo
  GMOSQ = mergeGeometries([g, casq].map(limpia)); return GMOSQ;
}
// destorcedor (giratorio) con dos ojos: Y hacia arriba; origen = centro del ojo de abajo; ojo de arriba a 0,105 m
let GDEST = null;
function geoDestorcedor() {
  if (GDEST) return GDEST;
  const g = [];
  const ojo = (y, rot) => { const t = new THREE.TorusGeometry(0.019, 0.0065, 10, 28); if (rot) t.rotateY(Math.PI / 2); t.translate(0, y, 0); g.push(uvMetros(t, 0.12, 0.04)); };
  ojo(0, false); ojo(0.105, true);
  const c1 = new THREE.CylinderGeometry(0.0125, 0.0125, 0.032, 18); c1.translate(0, 0.036, 0); g.push(uvMetros(c1, 0.08, 0.032));
  const c2 = new THREE.CylinderGeometry(0.0155, 0.0155, 0.018, 18); c2.translate(0, 0.061, 0); g.push(uvMetros(c2, 0.1, 0.018));
  const c3 = new THREE.CylinderGeometry(0.011, 0.011, 0.02, 18); c3.translate(0, 0.078, 0); g.push(uvMetros(c3, 0.07, 0.02));
  GDEST = mergeGeometries(g.map(limpia)); return GDEST;
}
// puntos de una fila del contorno en los arcos pedidos (crecientes; negativos = lado izquierdo, −Z): [z, y, nz, ny]
function filaArcos(sc, c, arcs) {
  const neg = arcs.filter(a => a < 0).map(a => -a).reverse(), pos = arcs.filter(a => a >= 0);
  return [...(neg.length ? doblar(sc.izq, c, neg, sc.yB).reverse() : []), ...(pos.length ? doblar(sc.der, c, pos, sc.yB) : [])];
}
// malla a partir de filas de puntos (cada fila: x y lista de [z, y, nz, ny]); uv = (arco, x) en metros
function mallaFilas(xs, filas, arcs, desplaza = 0) {
  const Bd = new Bld(), ids = [];
  filas.forEach((f, i) => ids.push(f.map(([z, y, nz, ny], j) => Bd.v(V(xs[i], y + ny * desplaza, z + nz * desplaza), V(0, -ny, -nz), arcs[i][j], xs[i]))));
  for (let i = 0; i < ids.length - 1; i++) for (let j = 0; j < ids[i].length - 1; j++) Bd.q(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
  const g = Bd.geo(); g.computeVertexNormals(); return g;
}

// ================================================================== NEST (camilla para espacios confinados) con STEF
// Camilla estrecha y envolvente: fondo rígido de polietileno negro (liso, con varillas longitudinales y placas
// transversales dentro) y alas de tela técnica roja (TPU) que se cierran sobre el herido con cinchas amarillas de 25 mm y
// hebillas automáticas de aluminio; protector de cabeza, reposapiés rígido, anillas laterales a la altura del centro de
// gravedad y anilla de cabeza. STEF (sistema de equilibrado): dos ramales fijos de cuerda de las anillas laterales a un
// destorcedor y un ramal de cabeza que pasa por una polea con bloqueador: cambiando su largo, la camilla se inclina
// alrededor del eje de las anillas laterales (horizontal, inclinada o vertical) y su c.d.g. sigue bajo el destorcedor.
// Marco local (inclinación 0): fondo en y = 0, eje largo X, cabeza hacia −X, cara del herido hacia +Y, izquierda del
// herido en −Z. set({ inclinacion }) (radianes, > 0 = cabeza arriba; π/2 = vertical) gira la camilla alrededor del eje
// de las anillas laterales, que no se mueve; el destorcedor (argollaLocal) queda fijo encima.
export function makeNest(R, opts = {}) {
  const M = materiales(), P = piezas();
  const G = new THREE.Group(); G.name = 'NEST';
  const cuerpo = new THREE.Group(); cuerpo.name = 'NEST_cuerpo'; G.add(cuerpo);
  const mBase = matBase({ color: 0x202226, rough: 0.4, roughVar: 0.1, roughRaya: 0.22, var: 0.06, sucio: 0.35, rayas: 0.35, roces: 0.35, sucioC: 0x4f473d, rayaC: 0x707377, esc: [0.9, 0.3, 0.4], normal: 'marcasN', tile: [0.4, 0.4], nk: 0.12, side: THREE.DoubleSide });
  const mTela = matBase({ color: opts.colorTela ?? 0x95201a, rough: 0.6, roughVar: 0.12, var: 0.12, sucio: 0.42, roces: 0.3, rayaC: 0xc9655c, sucioC: 0x4a3a2e, esc: [0.7, 0.2, 0.35], normal: 'rip', tile: [0.006, 0.006], nk: 0.55, side: THREE.DoubleSide });
  const mVivo = matBase({ color: 0x17181a, rough: 0.6, var: 0.08, sucio: 0.25, esc: [0.5, 0.15, 0.3], normal: 'cincha', tile: [0.006, 0.006], nk: 0.6 });
  const mCinta = matCincha(0xd8a11c, { sucio: 0.3 }), mNegra = matCincha(0x1d1e20, { sucio: 0.25 });
  const mCuerda = matBase({ color: opts.colorCuerda ?? 0x2c3442, rough: 0.78, var: 0.12, sucio: 0.25, sucioC: 0x4a4238, esc: [0.5, 0.1, 0.2], normal: 'trenza', tile: [0.01, 0.033], nk: 0.9 });
  const YB = 0.013, XC = opts.xCabeza ?? -0.92, HOL = 0.012, out = { G, cuerpo, tris: 0 };
  // herido (pies rectos: apoyan en el reposapiés)
  let nube, nC;
  if (opts.paciente !== false) {
    const Pc = herido(R, { seed: opts.seed ?? 7, brazos: 'cruzados', ropa: { cuerpo: 'hombre', manga: 'larga', abrigo: true, arriba: 0x3e4a3b, abajo: 0x2e3137, zapatos: 0x2e2b28, ...(opts.ropa || {}) } });
    cascoRescate(Pc, opts.casco ?? 0xeeede8);
    if (opts.collarin !== false) collarin(Pc);
    nube = tumbarEn(Pc, XC, () => YB + 0.0016, 0, { plano: true }); nC = Pc.nCuerpo;
    cuerpo.add(Pc.G); out.persona = Pc;
  } else {
    const pts = []; for (let x = XC; x < XC + 1.8; x += 0.02) for (let a = 0; a < TAU; a += 0.3) { const r = x < XC + 0.26 ? 0.11 : x < XC + 0.95 ? 0.2 : 0.14; pts.push(x, YB + 0.0016 + r * 0.6 * (1 + Math.sin(a)), r * Math.cos(a)); }
    nube = new Float32Array(pts); nC = nube.length / 3;
  }
  let xMin = 1e9, xMax = -1e9; for (let i = 0; i < nube.length; i += 3) { xMin = Math.min(xMin, nube[i]); xMax = Math.max(xMax, nube[i]); }
  const cen = V(); for (let i = 0; i < nC * 3; i += 3) cen.add(V(nube[i], nube[i + 1], nube[i + 2])); cen.divideScalar(nC);
  let xS = XC + 0.3; for (let x = XC + 0.15; x < XC + 0.6; x += 0.01) { let w = 0; for (let i = 0; i < nube.length; i += 3) if (Math.abs(nube[i] - x) < 0.006) w = Math.max(w, Math.abs(nube[i + 2])); if (w > 0.17) { xS = x; break; } }
  const xN = xS - 0.05, xH = XC + 0.95, xPie = xMax + 0.006, xF = xMax + 0.035, TR = 0.07;
  // rodilla (hueso de la pierna) y comienzo de los pies (donde el herido sube de golpe: pies contra el reposapiés)
  const yAlto = x0 => { let m = 0; for (let i = 0; i < nube.length; i += 3) if (nube[i] >= x0 && nube[i] < x0 + 0.01) m = Math.max(m, nube[i + 1]); return m; };
  let xK = XC + 1.38;
  if (out.persona) { cuerpo.updateMatrixWorld(true); const b = out.persona.bone, k = ['lowerleg01.L', 'lowerleg01.R'].filter(n => b[n]).map(n => b[n].getWorldPosition(V()).x); if (k.length) xK = k.reduce((a, v) => a + v, 0) / k.length; }
  let xUp = xMax - 0.16; { const y0 = yAlto(xK + 0.06); for (let x = xK + 0.08; x < xMax; x += 0.01) if (yAlto(x) > y0 + 0.05) { xUp = x; break; } }
  // tramos rectos (cabeza, tronco, muslos, espinillas, pies) unidos por transiciones; cada uno con su contorno (envolvente
  // de su trozo de herido) y el ancho de las alas: hasta lo más alto menos «gap»
  const TRAMOS = [
    { x0: XC - 0.04, x1: xN - 0.06, gap: 0.07, v: [xMin - 0.01, xN] },
    { x0: xN + 0.08, x1: xH, gap: 0.018, v: [xN - 0.02, xH + 0.03] },
    { x0: xH + TR, x1: xK - 0.06, gap: 0.018, v: [xH - 0.01, xK] },
    { x0: xK + 0.04, x1: xUp - 0.12, gap: 0.018, v: [xK - 0.02, xUp - 0.04] },
    { x0: xUp - 0.02, x1: xF, gap: 0.018, v: [xUp - 0.06, xMax + 0.01] },
  ].map(t => {
    const sc = contornoSeccion(seccionX(nube, t.v[0], t.v[1]), HOL, YB), cam = sc.izq, q = doblar(cam, 1, cam.s, sc.yB);
    let ym = -1e9, a = 1e9, b = -1e9; for (const pp of q) ym = Math.max(ym, pp[1]); q.forEach((pp, i) => { if (pp[1] >= ym - 0.004) { a = Math.min(a, cam.s[i]); b = Math.max(b, cam.s[i]); } });
    const topeI = (a + b) / 2, topeD = cam.L - topeI;
    return { ...t, sc, topeI, topeD, wI: Math.max(topeI - t.gap, 0.32), wD: Math.max(topeD - t.gap, 0.32), ym };
  });
  const WB = 0.27;   // fondo rígido: 27 cm de arco a cada lado del centro (sube por los costados)
  const NFb = 14, NFa = 12;
  // filas: x y, para cada fila, el tramo (o los dos de una transición y su mezcla)
  const xs = [], tr = [];
  { const T = TRAMOS, nI = k => Math.max(3, Math.round((T[k + 1].x0 - T[k].x1) / 0.022));
    T.forEach((Tk, k) => {
      xs.push(Tk.x0); tr.push([k, 0]);
      for (let x = Tk.x0 + 0.2; x < Tk.x1 - 0.05; x += 0.2) { xs.push(x); tr.push([k, 0]); }
      xs.push(Tk.x1); tr.push([k, 0]);
      if (k < T.length - 1) for (let i = 1, n = nI(k); i <= n; i++) { xs.push(mix(Tk.x1, T[k + 1].x0, i / (n + 1))); tr.push([k, i / (n + 1)]); }
    });
  }
  // arcos de cada fila (fondo y alas) y sus puntos (mezcla de los dos tramos en las transiciones)
  const arcosFondo = () => { const a = []; for (let j = 0; j <= NFb; j++) a.push(-WB + 2 * WB * j / NFb); return a; };
  const arcosAla = (T, lado) => { const a = [], w = lado < 0 ? T.wI : T.wD; for (let j = 0; j <= NFa; j++) { const s = WB + (w - WB) * j / NFa; a.push(lado < 0 ? -s : s); } return lado < 0 ? a.reverse() : a; };
  const filaDe = (T, arcs) => filaArcos(T.sc, 1, arcs);
  const conjunto = arcsF => {   // arcsF(T) → arcos; devuelve filas de puntos y de arcos
    const F = [], A = [];
    tr.forEach(([k, t]) => {
      const T0 = TRAMOS[k], a0 = arcsF(T0), p0 = filaDe(T0, a0);
      if (!t) { F.push(p0); A.push(a0); return; }
      const T1 = TRAMOS[k + 1], a1 = arcsF(T1), p1 = filaDe(T1, a1), u = sst(0, 1, t);
      F.push(p0.map((p, j) => { const q = p1[j], nz = mix(p[2], q[2], u), ny = mix(p[3], q[3], u), l = Math.hypot(nz, ny) || 1; return [mix(p[0], q[0], u), mix(p[1], q[1], u), nz / l, ny / l]; }));
      A.push(a0.map((s, j) => mix(s, a1[j], u)));
    });
    return { F, A };
  };
  const fondo = conjunto(arcosFondo), alaI = conjunto(T => arcosAla(T, -1)), alaD = conjunto(T => arcosAla(T, 1));
  const malla = (g, m, padre = cuerpo, sombra = true) => { const k = new THREE.Mesh(g, m); k.castShadow = sombra; k.receiveShadow = true; padre.add(k); return k; };
  malla(mallaFilas(xs, fondo.F, fondo.A), mBase);
  malla(mallaFilas(xs, alaI.F, alaI.A), mTela); malla(mallaFilas(xs, alaD.F, alaD.A), mTela);
  // vivos: tubos negros en la unión fondo–tela, en los bordes de las alas y en las puntas
  {
    const Bv = new Bld(), col = (C, j) => C.F.map((f, i) => V(xs[i], f[j][1], f[j][0]));
    tubo(Bv, col(fondo, 0), 0.004, 6, 0.02); tubo(Bv, col(fondo, NFb), 0.004, 6, 0.02);
    tubo(Bv, col(alaI, 0), 0.005, 6, 0.02); tubo(Bv, col(alaD, NFa), 0.005, 6, 0.02);
    for (const i of [0, xs.length - 1]) { const fila = [...alaI.F[i], ...fondo.F[i].slice(1), ...alaD.F[i].slice(1)].map(([z, y]) => V(xs[i], y, z)); tubo(Bv, fila, 0.005, 6, 0.02); }
    malla(Bv.geo(), mVivo);
  }
  // reposapiés: placa negra de 10 mm con la forma del contorno de las piernas (algo metida)
  {
    const T = TRAMOS[TRAMOS.length - 1], fila = filaArcos(T.sc, 1, [...arcosAla(T, -1), ...arcosFondo().slice(1), ...arcosAla(T, 1).slice(1)]);
    const sh = new THREE.Shape(); fila.forEach(([z, y, nz, ny], i) => { const zz = z - nz * 0.006, yy = Math.max(YB - 0.004, y - ny * 0.006); if (i) sh.lineTo(zz, yy); else sh.moveTo(zz, yy); });
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 2 });
    g.rotateY(-Math.PI / 2); g.translate(xPie + 0.012, 0, 0); uvMetros(g, 1, 1); malla(g, mBase);
  }
  // protector de cabeza: tapa rígida negra que cierra la cabecera (con la forma del contorno de la cabeza)
  {
    const T = TRAMOS[0], fila = filaArcos(T.sc, 1, [...arcosAla(T, -1), ...arcosFondo().slice(1), ...arcosAla(T, 1).slice(1)]);
    const sh = new THREE.Shape(); fila.forEach(([z, y, nz, ny], i) => { const zz = z + nz * 0.004, yy = Math.max(YB - 0.006, y + ny * 0.004); if (i) sh.lineTo(zz, yy); else sh.moveTo(zz, yy); });
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 2 });
    g.rotateY(-Math.PI / 2); g.translate(T.x0, 0, 0); uvMetros(g, 1, 1); malla(g, mBase);
  }
  // reparto a lo largo (sin que se pisen): cinchas, asas y anillas laterales (xr: a la altura del c.d.g. del herido)
  const T0 = TRAMOS[0], T1 = TRAMOS[1], NT = TRAMOS.length, TF = TRAMOS[NT - 1], xr = cen.x;
  const XCIN = [[XC + 0.1, 0], [T1.x0 + 0.07, 1], [xr - 0.07, 1], [xr + 0.09, 1]];
  for (let k = 2; k < NT - 1; k++) XCIN.push([(TRAMOS[k].x0 + TRAMOS[k].x1) / 2, k]);
  XCIN.push([TF.x1 - 0.11, NT - 1]);
  // asas: una por tramo (tronco, muslos, espinillas) en el hueco libre más largo entre cinchas y la anilla lateral
  const ASAS = [];
  for (let k = 1; k < NT - 1; k++) {
    const T = TRAMOS[k], obst = XCIN.filter(c => c[1] === k).map(c => [c[0] - 0.0125, c[0] + 0.0125]);
    if (xr > T.x0 && xr < T.x1) obst.push([xr - 0.045, xr + 0.045]);
    obst.sort((a, b) => a[0] - b[0]);
    let a = T.x0 + 0.01, mejor = null;
    for (const [o0, o1] of [...obst, [T.x1 - 0.01, 1e9]]) { const b = o0 - 0.02; if (b - a > 0.1 && (!mejor || b - a > mejor[1] - mejor[0])) mejor = [a, b]; a = Math.max(a, o1 + 0.02); }
    if (mejor) ASAS.push([(mejor[0] + mejor[1]) / 2, k, Math.min(0.065, (mejor[1] - mejor[0]) / 2)]);
  }
  if (opts.depurar) console.log(`ERROR depurar NEST XC=${XC} xS=${xS.toFixed(3)} xN=${xN.toFixed(3)} xH=${xH.toFixed(3)} xr=${xr.toFixed(3)} cen=${cen.toArray().map(v => v.toFixed(3))} xMin=${xMin.toFixed(3)} xMax=${xMax.toFixed(3)} tramos=${TRAMOS.map(T => `[${T.x0.toFixed(3)},${T.x1.toFixed(3)} w=${T.wI.toFixed(3)} ym=${T.ym.toFixed(3)} L=${T.sc.izq.L.toFixed(3)}]`).join(' ')} cinchas=${XCIN.map(c => c[0].toFixed(3)).join(',')} asas=${ASAS.map(a => a[0].toFixed(3) + '±' + a[2].toFixed(3)).join(',')}`);
  if (opts.depurar) { const hist = {}; for (let i = 0; i < nube.length; i += 3) { const k = Math.floor(nube[i] * 20) / 20; if (!hist[k] || nube[i + 1] > hist[k][0]) hist[k] = [nube[i + 1], nube[i + 2]]; } console.log('ERROR depurar NEST ymax por x: ' + Object.keys(hist).sort((a, b) => a - b).map(k => `${(+k).toFixed(2)}:${hist[k][0].toFixed(3)}@${hist[k][1].toFixed(2)}`).join(' ')); }
  // asas: lazos de cinta negra a los costados (cosidos planos 2,5 cm en cada punta)
  {
    const Ba = new Bld(), X = V(1, 0, 0);
    for (const [xq, k, h] of ASAS) if (h > 0.03) for (const lado of [-1, 1]) {
      const T = TRAMOS[k], cam = lado < 0 ? T.sc.izq : T.sc.der, arcs = []; for (let s = 0; s < cam.L / 2; s += 0.004) arcs.push(s);
      const q = doblar(cam, 1, arcs, T.sc.yB); let iq = 0; for (let i = 0; i < q.length; i++) if (q[i][1] >= 0.075) { iq = i; break; }
      const [z, y, nz, ny] = q[iq], n = V(0, ny, nz).normalize(), c0 = V(xq, y, z).addScaledVector(n, 0.0035), pts = [c0.clone().addScaledVector(X, -h)];
      for (let i = 0; i <= 12; i++) { const t = i / 12, s = Math.sin(Math.PI * t); pts.push(c0.clone().addScaledVector(X, -h + 0.025 + (2 * h - 0.05) * t).addScaledVector(n, 0.03 * s ** 0.7).add(V(0, -0.022 * s, 0))); }
      pts.push(c0.clone().addScaledVector(X, h));
      const Tg = marcos(pts, n).T, A = Tg.map(t => n.clone().cross(t).normalize()), B = Tg.map((t, i) => t.clone().cross(A[i]));
      barrer(Ba, pts, A, B, perfilCinta(0.025, 0.0016));
    }
    malla(Ba.geo(), mNegra);
  }
  // cinchas amarillas: del borde del fondo de un lado, por encima, al del otro; hebilla arriba (en el hueco de las alas)
  {
    const Bc = new Bld(), heb = [], X = V(1, 0, 0);
    for (const [xq, k] of XCIN) {
      const T = TRAMOS[k]; if (xq < T.x0 + 0.02 || xq > T.x1 - 0.02) continue;
      const L = T.sc.izq.L, arcs = []; for (let s = WB - 0.02; s <= L - WB + 0.02; s += 0.006) arcs.push(s);
      const pp = doblar(T.sc.izq, 1, arcs, T.sc.yB).map(([z, y, nz, ny]) => V(xq, y + ny * 0.0045, z + nz * 0.0045));
      cintaX(Bc, pp, 0.025, 0.0016, 3);
      let ib = 0; arcs.forEach((s, i) => { if (Math.abs(s - T.topeI) < Math.abs(arcs[ib] - T.topeI)) ib = i; });
      const p = pp[ib], t = pp[Math.min(ib + 1, pp.length - 1)].clone().sub(pp[Math.max(ib - 1, 0)]).normalize(), nb = X.clone().cross(t).normalize();
      if (nb.y < 0) nb.negate();
      heb.push(new THREE.Matrix4().makeBasis(X, nb, X.clone().cross(nb)).scale(V(0.5, 0.9, 0.62)).setPosition(p.clone().addScaledVector(nb, 0.0009)));
    }
    malla(Bc.geo(), mCinta);
    malla(mergeGeometries(heb.map(Mh => P.hebilla.clone().applyMatrix4(Mh))), M.alu);
  }
  // anillas de acero: dos laterales (a la altura del c.d.g.) y una de cabeza (encima del protector). Cada una cuelga de
  // una gaza de cinta negra de 25 mm que rodea su barra y vuelve a la pared (en la de cabeza, pasa por dos ranuras)
  const RA = 0.03, RSA = 0.0055, Tr = TRAMOS[xr < T1.x1 ? 1 : 2];
  const Bn = new Bld(), anillas = [];
  const gAn = uvMetros(new THREE.TorusGeometry(RA, RSA, 8, 32), TAU * RA, TAU * RSA);
  // gaza alrededor de una barra en b (tangente e1 × e2); e2 = de la pared hacia la barra; e1 = a lo largo de la pared
  const gaza = (b, e1, e2, dw, sep, plana) => {
    const w = e1.clone().cross(e2).normalize(), rho = RSA + 0.003, pared = b.clone().addScaledVector(e2, -dw), pts = [];
    if (plana) pts.push(pared.clone().addScaledVector(e1, -sep - 0.03));
    pts.push(pared.clone().addScaledVector(e1, -sep));
    for (let i = 0; i <= 10; i++) { const f = Math.PI * (1 - i / 10); pts.push(b.clone().addScaledVector(e1, rho * Math.cos(f)).addScaledVector(e2, rho * Math.sin(f))); }
    pts.push(pared.clone().addScaledVector(e1, sep));
    if (plana) pts.push(pared.clone().addScaledVector(e1, sep + 0.03));
    const Tg = marcos(pts).T; barrer(Bn, pts, pts.map(() => w), Tg.map(t => t.clone().cross(w)), perfilCinta(0.025, 0.0016));
  };
  for (const lado of [-1, 1]) {
    const cam = lado < 0 ? Tr.sc.izq : Tr.sc.der, arcs = []; for (let s = 0; s < cam.L / 2; s += 0.004) arcs.push(s);
    const q = doblar(cam, 1, arcs, Tr.sc.yB); let iq = 0; for (let i = 0; i < q.length; i++) if (q[i][1] >= 0.15) { iq = i; break; }
    const [z, y, nz, ny] = q[iq], n = V(0, ny, nz).normalize(), b = V(xr, y, z).addScaledVector(n, 0.0135);
    gaza(b, V(1, 0, 0), n, 0.011, 0.014, true);
    anillas.push({ c: b.clone().addScaledVector(n, RA), eje: V(1, 0, 0), lado });
  }
  let yTop = -1e9; for (const [z, y] of filaArcos(T0.sc, 1, [-0.02, 0, 0.02].map(a => a + T0.topeI - T0.sc.izq.L / 2))) yTop = Math.max(yTop, y);
  yTop = Math.max(yTop, T0.ym) + 0.004;
  const bH = V(T0.x0 - 0.006, yTop + 0.012, 0);
  gaza(bH, V(0, 0, 1), V(0, 1, 0), 0.016, 0.012, false);
  const anH = { c: bH.clone().add(V(0, RA, 0)), eje: V(0, 0, 1) };
  malla(Bn.geo(), mNegra);
  for (const a of [...anillas, anH]) { const k = malla(gAn, M.acero); k.position.copy(a.c); k.quaternion.setFromUnitVectors(V(0, 0, 1), a.eje); }
  // contorno exterior de la camilla cerrada en cada x (polígono [z, y]; en las transiciones, mezcla): las cuerdas lo rodean
  const NPOL = 48, polis = TRAMOS.map(T => { const a = []; for (let j = 0; j < NPOL; j++) a.push(T.sc.izq.L * j / NPOL); return doblar(T.sc.izq, 1, a, T.sc.yB).map(([z, y]) => [z, y]); });
  const sgPol = (() => { let A = 0; const Q = polis[1]; for (let j = 0; j < NPOL; j++) { const a = Q[j], b = Q[(j + 1) % NPOL]; A += a[0] * b[1] - b[0] * a[1]; } return A > 0 ? 1 : -1; })();
  const mezclaPol = (k, u) => polis[k].map((p, j) => [mix(p[0], polis[k + 1][j][0], u), mix(p[1], polis[k + 1][j][1], u)]);
  const poliEn = x => {
    if (x < T0.x0 - 0.02 || x > xPie + 0.03) return null;
    for (let k = 0; k < NT; k++) { const T = TRAMOS[k]; if (x <= T.x1 || k === NT - 1) return polis[k]; if (x < TRAMOS[k + 1].x0) return mezclaPol(k, sst(0, 1, (x - T.x1) / (TRAMOS[k + 1].x0 - T.x1))); }
  };
  // distancia con signo al contorno en su x (> 0 fuera) y normal del lado más cercano
  const distPol = (l, nrm) => {
    const Q = poliEn(l.x); if (!Q) return 1e9;
    let best = -1e9;
    for (let j = 0; j < Q.length; j++) {
      const a = Q[j], b = Q[(j + 1) % Q.length], ez = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ez, ey); if (L < 1e-6) continue;
      const nz = sgPol * ey / L, ny = -sgPol * ez / L, d = (l.z - a[0]) * nz + (l.y - a[1]) * ny;
      if (d > best) { best = d; if (nrm) nrm.set(0, ny, nz); }
    }
    return best;
  };
  // saca el punto local l fuera del contorno agrandado m; true si estaba dentro
  const nPol = V();
  const empujar = (l, m) => { const d = distPol(l, nPol); if (d >= m) return false; l.addScaledVector(nPol, m - d); return true; };
  if (opts.depurar) { let n = 0, peor = 0; const l = V(); for (let i = 0; i < nube.length; i += 3) { const d = distPol(l.set(nube[i], nube[i + 1], nube[i + 2])); if (d > 0 && d < 1e8) { n++; peor = Math.max(peor, d); } } console.log(`ERROR depurar NEST puntos del herido fuera de la tela: ${n} (peor ${(peor * 1000).toFixed(1)} mm)`); }
  // camino tenso de a a b (coordenadas de G) rodeando la camilla (Mc: matriz del cuerpo; Mi: su inversa)
  const rodear = (a, b, Mc, Mi, m, n = 30) => {
    const pts = []; for (let i = 0; i <= n; i++) pts.push(a.clone().lerp(b, i / n));
    const l = V(); let toca = false;
    for (let i = 1; i < n && !toca; i++) toca = empujar(l.copy(pts[i]).applyMatrix4(Mi), m);
    if (!toca) return [a.clone(), b.clone()];
    for (let it = 0; it < 150; it++) {
      if (it) for (let i = 1; i < n; i++) pts[i].lerp(pts[i - 1].clone().add(pts[i + 1]).multiplyScalar(0.5), 0.85);
      for (let i = 1; i < n; i++) { l.copy(pts[i]).applyMatrix4(Mi); if (empujar(l, m)) pts[i].copy(l.applyMatrix4(Mc)); }
    }
    return pts;
  };
  const largo = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += pts[i].distanceTo(pts[i - 1]); return s; };
  const puntoA = (pts, s0) => { let s = 0; for (let i = 0; i < pts.length - 1; i++) { const L = pts[i].distanceTo(pts[i + 1]); if (s + L >= s0) return pts[i].clone().lerp(pts[i + 1], cl((s0 - s) / (L || 1))); s += L; } return pts[pts.length - 1].clone(); };
  const trozo = (pts, s0, s1) => { const o = [puntoA(pts, s0)]; let s = 0; for (let i = 1; i < pts.length; i++) { s += pts[i].distanceTo(pts[i - 1]); if (s > s0 && s < s1) o.push(pts[i].clone()); } o.push(puntoA(pts, s1)); return o; };
  // ---- STEF: destorcedor encima del eje de las anillas laterales; ramales laterales fijos y ramal de cabeza por la polea
  const LS = opts.largoRamal ?? 1.15, zr = Math.abs(anillas[0].c.z), yr = (anillas[0].c.y + anillas[1].c.y) / 2;
  const pivote = V(xr, yr, 0), S = V(xr, yr + Math.sqrt(LS * LS - zr * zr), 0);
  const stef = new THREE.Group(); stef.name = 'STEF'; G.add(stef);
  const dest = malla(geoDestorcedor(), M.acero, stef); dest.position.copy(S).add(V(0, 0.026, 0));
  out.argollaLocal = S.clone().add(V(0, 0.026 + 0.105 + 0.019, 0));
  const gM = geoMosqueton(), mosqS = malla(gM, M.acero, stef);       // mosquetón del destorcedor (recoge los ramales)
  mosqS.position.copy(S).add(V(0, -0.024, 0)); mosqS.rotation.y = Math.PI / 2;
  const mosqL = anillas.map(() => malla(gM, M.acero, stef)), mosqH = malla(gM, M.acero, stef);
  const cuerdas = malla(new THREE.BufferGeometry(), mCuerda, stef);
  const polea = new THREE.Group(); stef.add(polea);
  { const ch = malla(uvMetros(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 24), 0.2, 0.006), M.alu, polea); ch.rotation.x = Math.PI / 2; ch.position.z = 0.009;
    const ch2 = ch.clone(); ch2.position.z = -0.009; polea.add(ch2);
    const ru = malla(uvMetros(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 20), 0.14, 0.012), M.aceroOscuro, polea); ru.rotation.x = Math.PI / 2; }
  const yMosq = S.y - 0.024 - 0.05;       // fondo del mosquetón del destorcedor: ahí llegan los ramales
  // mosquetón enganchado en una anilla (centro c, eje e) y tirado hacia d: su plano, perpendicular al de la anilla
  const colgarMosq = (k, c, e, d) => {
    const u = d.clone().addScaledVector(e, -d.dot(e)); if (u.lengthSq() < 1e-6) u.copy(d); u.normalize();
    const m0 = c.clone().addScaledVector(u, RA - RSA - 0.0055).addScaledVector(d, 0.052);
    let x = e.clone().addScaledVector(d, -e.dot(d)); if (x.lengthSq() < 1e-6) x = V(0, 0, 1).cross(d); x.normalize();
    k.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d, x.clone().cross(d))); k.position.copy(m0);
    return m0;
  };
  const st = { inclinacion: NaN };
  out.pacienteLocal = V(); out.pivoteLocal = pivote.clone(); out.cabezaLocal = V();
  out.set = (o = {}) => {
    const th = o.inclinacion ?? st.inclinacion; if (th === st.inclinacion) return out; st.inclinacion = th;
    // la camilla gira alrededor del eje de las anillas laterales (paralelo a Z por el pivote)
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -th);
    cuerpo.quaternion.copy(q); cuerpo.position.copy(pivote).sub(pivote.clone().applyQuaternion(q)); cuerpo.updateMatrix();
    const Mc = cuerpo.matrix, Mi = Mc.clone().invert(), Br = new Bld(), mR = 0.0052 + 0.006;
    const cuerda = (ruta, ojos) => {      // cuerda de 10,5 mm; con «ojos», gazas cosidas (más gruesas) de 9 cm en las puntas
      tubo(Br, ruta, 0.0052, 8, 0.033); const L = largo(ruta);
      if (ojos & 1) tubo(Br, trozo(ruta, 0, 0.09), 0.0068, 8, 0.033);
      if (ojos & 2) tubo(Br, trozo(ruta, L - 0.09, L), 0.0068, 8, 0.033);
    };
    // ramales laterales: de cada anilla (con su mosquetón) al mosquetón del destorcedor, rodeando la camilla si hace falta
    const fin = V(S.x, yMosq + 0.012, 0);
    anillas.forEach((a, i) => {
      const c = a.c.clone().applyMatrix4(Mc), e = a.eje.clone().transformDirection(Mc), a1 = fin.clone().add(V(0, 0, Math.sign(c.z) * 0.006));
      const d = puntoA(rodear(c, a1, Mc, Mi, mR), 0.16).sub(c).normalize();
      const m0 = colgarMosq(mosqL[i], c, e, d);
      cuerda(rodear(m0.clone().addScaledVector(d, 0.041), a1, Mc, Mi, mR), 3);
    });
    // ramal de cabeza: de la anilla de cabeza a la roldana (junto al destorcedor), por encima de ella, y la cola que
    // cuelga del bloqueador (se acorta si tocaría la camilla)
    const h = anH.c.clone().applyMatrix4(Mc), eh = anH.eje.clone().transformDirection(Mc), pp = S.clone().add(V(-0.05, -0.05, 0));
    polea.position.copy(pp);
    const ent = pp.clone().add(V(-0.022, 0, 0)), dh = puntoA(rodear(h, ent, Mc, Mi, mR), 0.16).sub(h).normalize();
    const mh = colgarMosq(mosqH, h, eh, dh);
    const ruta = rodear(mh.clone().addScaledVector(dh, 0.041), ent, Mc, Mi, mR);
    for (let i = 1; i < 12; i++) { const f = Math.PI * (1 - i / 12); ruta.push(pp.clone().add(V(0.022 * Math.cos(f), 0.022 * Math.sin(f), 0))); }
    const l = V();
    for (let i = 0; i <= 10; i++) { const t = i / 10, p = pp.clone().add(V(0.022 + 0.012 * t * t, -0.3 * t, 0.03 * t * t)); if (i > 2 && empujar(l.copy(p).applyMatrix4(Mi), mR)) break; ruta.push(p); }
    cuerda(ruta, 1);
    { const k = cuerdas; if (k.geometry) k.geometry.dispose(); k.geometry = Br.geo(); }
    out.pacienteLocal.copy(cen).applyMatrix4(Mc); out.cabezaLocal.set(XC, cen.y, 0).applyMatrix4(Mc);
    out.tris = tris(G);
    return out;
  };
  stef.visible = opts.stef !== false;
  out.stef = stef;
  out.set({ inclinacion: opts.inclinacion ?? 0 });
  return out;
}
