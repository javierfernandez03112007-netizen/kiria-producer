// FUEGO DE UNA BATERÍA DE LITIO (patinete eléctrico en la acera, de día; Bomberados). three.js r170, SIN postproceso (ni
// bloom, ni desenfoque, ni estelas). Base: projects/bomberados_rautek/web/fuego_obj.js (lenguas de ruido 3D que evoluciona,
// puffs con el atlas de humo iluminados como un volumen con sombra propia) y projects/bomberados_perro/web/fuego_casa.js
// (luces que parpadean, límite de tamaño de los puffs en pantalla).
//  · llamas: lenguas sobre la plataforma (0,6 × 0,2 m), por sus bordes y unas gotas de plástico ardiendo en el suelo.
//  · chorros: dardos de fuego de las celdas (embalamiento térmico): conos estrechos de 0,4–1 m con el núcleo blanco-amarillo,
//    que salen a toda velocidad, parpadean y se curvan un poco hacia arriba; al encenderse, un «pop» (bola de fuego + chispas).
//  · chispas: trazos cortos (geometría: el segmento que recorre la chispa en 1/120 s), rebotan una vez en el suelo.
//  · humo: puffs que salen de la plataforma y de los chorros (gas de las celdas: blanco-gris espeso; oscuro si arde el
//    plástico), suben 4–6 m y se van con el viento.
//  · polvo: cono denso blanco-amarillento desde la boquilla hasta la plataforma, nube que se abre, se posa y se va unos
//    segundos después de soltar el gatillo; mancha clara en el suelo.
//  · agua: chorro de manguera (parábola) que se rompe en gotas, salpica en la plataforma y moja el suelo (más oscuro y con
//    brillo); vapor blanco donde el agua toca la batería caliente.
// TODO es función de t y del estado: sin estado entre fotogramas, sin Math.random (los fotogramas se pintan sueltos y
// desordenados en varias máquinas). Cada partícula se calcula desde su nacimiento (semilla, t) de forma analítica.
//
//   import { makeFuegoLitio } from './fuego_litio.js';
//   const F = makeFuegoLitio(R, { scene, renderer, seed: 1, viento: V(0.6, 0, -0.2) });   // DESPUÉS de R.entorno
//   scene.add(F.G);                                                                      // F.G en el origen, sin mover
//   cada fotograma, con la cámara ya puesta y antes de renderer.render: F.set(t, cam, estado)
//
// opts: scene, renderer, seed (1), viento (m/s en el mundo; (0,6, 0, −0,2)), suelo (0,14: altura de la acera),
//       eje (V(1, 0, 0): dirección del largo de la plataforma), humo (1: escala del número de puffs de humo).
// estado (todo opcional; los números pueden ser funciones de t). Puede ser también una FUNCIÓN t → estado: así el humo, el
// vapor y las chispas que ya salieron conservan cómo salieron (color, fuerza, de qué chorro) — es lo recomendado.
//   llamas: { p (centro de la plataforma que arde, arriba), k 0..1, eje? }
//   chorros: [{ p (salida), d (dirección), k 0..1, t0 (encendido) }]   (hasta 8)
//   chispas: 0..1 (chispas sueltas de la plataforma)
//   humo: { p, k 0..1, oscuro 0..1 }
//   polvo: { p (boquilla), d, k 0..1, t0, t1, alcance? (m; por defecto hasta la altura de la plataforma), suelo 0..1 }
//   agua: { p0 (boquilla), p1 (blanco), k 0..1, v? (m/s, 10), mojado 0..1 }
//   vapor: { p, k 0..1 }
//   viento?: Vector3 (cambia el viento)
// Devuelve { G, luces (2 PointLight sin sombras: llamas y chorros), set }. set(...) devuelve el mismo objeto.
// Más opts: rmax (118: radio máximo de un puff en pantalla, px a 1920 de alto; menos = más barato).
//
// Línea de tiempo de ejemplo (la del banco de pruebas; PD = centro de arriba de la plataforma, NOZ/NOZA = boquillas):
//   const linea = t => {
//     const e = {};
//     e.llamas = { p: PD, k: t < 9 ? 1 - sm(4.3, 5.3, t) : 0.8 * sm(9, 9.7, t) * (1 - sm(15, 18, t)) };      // arde, se apaga, reignición
//     e.humo = { p: PD, k: t < 4.2 ? 1 : t < 9 ? mix(1, 0.4, sm(4.2, 6.5, t)) : t < 14 ? 1 : mix(1, 0.25, sm(14.5, 22, t)),
//                oscuro: t < 4.2 ? sm(0, 2, t) : t < 9 ? mix(1, 0.1, sm(4.3, 6, t)) : 0.2 };                 // plástico → gas blanco
//     e.chispas = t < 4.3 ? 0.3 : (t > 9 && t < 16 ? 0.7 : 0);
//     if (t >= 3.5) e.polvo = { p: NOZ, d: PD.clone().sub(NOZ).normalize(), k: 1, t0: 4, t1: 5.5, suelo: sm(4.2, 6.5, t) };
//     if (t >= 9) e.chorros = VENT.map((v, i) => ({ p: v.p, d: v.d, k: 1 - sm(15, 19, t), t0: 9 + [0, 0.25, 0.6][i] }));
//     if (t >= 14) { e.agua = { p0: NOZA, p1: PD, k: sm(14, 14.15, t), mojado: sm(14.2, 17, t) };
//                    e.vapor = { p: PD, k: sm(14.15, 14.8, t) * (1 - sm(30, 34, t)) }; }
//     return e;
//   };
//   F.set(t, cam, linea);      // la función entera (no linea(t)): el humo y el vapor recuerdan cómo salieron
// Coste (SwiftShader, 1080×1920, 4 núcleos, cámara a 3,5 m): 0,3–0,55 s por fotograma además de la escena; set() < 3 ms.
// ORDEN DE PINTADO: manchas del suelo 1–2, puffs detrás 21, agua 21.5, llamas 22, chorros 22.2, bolas 22.4, puffs delante 23,
// chispas y gotas 24.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, UP = V(0, 1, 0), GRAV = 9.81;
const gv = (a, tau) => a - tau * (1 - Math.exp(-a / tau));      // camino recorrido arrancando desde parado (viento)
const num = (x, tt, d = 0) => (x == null ? d : typeof x === 'function' ? x(tt) : x);
const MAXJ = 8;

// ------------------------------------------------------------------ RUIDO 3D que se repite (64³, dos canales) — de fuego_obj.js
// y RUIDO 2D (64² RGBA: cortes z = 0 y z = 32 del 3D; para los puffs, más barato) — de fuego_casa.js
let _ru3 = null, _ru3d = null, _ru2 = null;
function ruido2D() {
  if (_ru2) return _ru2;
  ruido3D(); const N = 64, d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = _ru3d[i * 2]; d[i * 4 + 1] = _ru3d[i * 2 + 1]; d[i * 4 + 2] = _ru3d[(32 * N * N + i) * 2]; d[i * 4 + 3] = _ru3d[(32 * N * N + i) * 2 + 1]; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return (_ru2 = t);
}
function ruido3D() {
  if (_ru3) return _ru3;
  const N = 64, NN = N * N * N, out = new Uint8Array(NN * 2), acc = new Float32Array(NN);
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  for (let ch = 0; ch < 2; ch++) {
    acc.fill(0);
    for (const [f, amp] of [[4, 1], [8, 0.5], [16, 0.25], [32, 0.125]]) {
      const g = new Float32Array(f * f * f * 3);
      for (let i = 0; i < f * f * f; i++) {
        const z = rnd(i * 3.17 + ch * 71.3 + f * 13.1) * 2 - 1, a = rnd(i * 5.31 + ch * 17.9 + f * 7.7) * TAU, r = Math.sqrt(1 - z * z);
        g[i * 3] = r * Math.cos(a); g[i * 3 + 1] = r * Math.sin(a); g[i * 3 + 2] = z;
      }
      const c = N / f, T = new Float32Array(c), W = new Float32Array(c);
      for (let k = 0; k < c; k++) { T[k] = k / c; W[k] = fade(k / c); }
      for (let z = 0; z < N; z++) {
        const iz = (z / c) | 0, tz = T[z % c], wz = W[z % c], z0 = (iz % f) * f, z1 = ((iz + 1) % f) * f;
        for (let y = 0; y < N; y++) {
          const iy = (y / c) | 0, ty = T[y % c], wy = W[y % c], y0 = iy % f, y1 = (iy + 1) % f;
          const r00 = (z0 + y0) * f, r10 = (z0 + y1) * f, r01 = (z1 + y0) * f, r11 = (z1 + y1) * f;
          for (let x = 0; x < N; x++) {
            const ix = (x / c) | 0, tx = T[x % c], wx = W[x % c], x0 = ix % f, x1 = (ix + 1) % f, ux = tx - 1, uy = ty - 1, uz = tz - 1;
            let k = (r00 + x0) * 3; const n000 = g[k] * tx + g[k + 1] * ty + g[k + 2] * tz;
            k = (r00 + x1) * 3; const n100 = g[k] * ux + g[k + 1] * ty + g[k + 2] * tz;
            k = (r10 + x0) * 3; const n010 = g[k] * tx + g[k + 1] * uy + g[k + 2] * tz;
            k = (r10 + x1) * 3; const n110 = g[k] * ux + g[k + 1] * uy + g[k + 2] * tz;
            k = (r01 + x0) * 3; const n001 = g[k] * tx + g[k + 1] * ty + g[k + 2] * uz;
            k = (r01 + x1) * 3; const n101 = g[k] * ux + g[k + 1] * ty + g[k + 2] * uz;
            k = (r11 + x0) * 3; const n011 = g[k] * tx + g[k + 1] * uy + g[k + 2] * uz;
            k = (r11 + x1) * 3; const n111 = g[k] * ux + g[k + 1] * uy + g[k + 2] * uz;
            const a0 = n000 + (n100 - n000) * wx, a1 = n010 + (n110 - n010) * wx, a2 = n001 + (n101 - n001) * wx, a3 = n011 + (n111 - n011) * wx;
            const b0 = a0 + (a1 - a0) * wy, b1 = a2 + (a3 - a2) * wy;
            acc[(z * N + y) * N + x] += (b0 + (b1 - b0) * wz) * amp;
          }
        }
      }
    }
    let m = 0, q = 0; for (let i = 0; i < NN; i++) { m += acc[i]; q += acc[i] * acc[i]; }
    m /= NN; const sd = Math.sqrt(Math.max(1e-9, q / NN - m * m));
    for (let i = 0; i < NN; i++) out[i * 2 + ch] = Math.round(cl(0.5 + (acc[i] - m) / (4.4 * sd)) * 255);
  }
  _ru3d = out;
  const t = new THREE.Data3DTexture(out, N, N, N);
  t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.unpackAlignment = 1; t.needsUpdate = true;
  return (_ru3 = t);
}

// ------------------------------------------------------------------ ATLAS DEL HUMO (2 × 2 puffs de 256²) — de fuego_obj.js
// RG = normal (relieve), B = grosor, A = opacidad con los bordes deshilachados
function vn2(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => rnd(a * 57.3 + b * 113.9 + s * 31.7);
  const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const fbm2 = (x, y, s, o = 4) => { let v = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < o; k++) { v += a * vn2(x * f, y * f, s + k * 7); t += a; a *= 0.5; f *= 2.07; } return v / t; };
let _puf = null;
function atlasHumo() {
  if (_puf) return _puf;
  const S = 256, A = 512, data = new Uint8Array(A * A * 4), H = new Float32Array(S * S), AL = new Float32Array(S * S);
  for (let v = 0; v < 4; v++) {
    const bolas = [[0, -0.04, 0.36, 0]];
    const K = 11 + Math.floor(rnd(v * 7.7 + 1) * 6);
    for (let k = 0; k < K; k++) {
      const a = rnd(v * 31.1 + k * 3.7) * TAU, d = Math.sqrt(rnd(v * 17.3 + k * 5.1)) * 0.44;
      const r = mix(0.12, 0.26, rnd(v * 11.9 + k * 2.3)) * (1 - 0.3 * d / 0.44);
      bolas.push([Math.cos(a) * d, Math.sin(a) * d * 0.88 + 0.03, r, (rnd(v * 5.5 + k) - 0.5) * 0.12]);
    }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = (i + 0.5) / S * 2 - 1, y = (j + 0.5) / S * 2 - 1;
      let hm = -9;
      for (const [cx, cy, r, cz] of bolas) {
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        hm = Math.max(hm, d2 < r * r ? Math.sqrt(r * r - d2) + cz : cz - (Math.sqrt(d2) - r) * 3);
      }
      H[j * S + i] = hm;
    }
    for (let it = 0; it < 3; it++) { const H2 = H.slice(); for (let j = 1; j < S - 1; j++) for (let i = 1; i < S - 1; i++) { const o = j * S + i; H[o] = (H2[o] * 4 + H2[o - 1] + H2[o + 1] + H2[o - S] + H2[o + S]) / 8; } }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = (i + 0.5) / S * 2 - 1, y = (j + 0.5) / S * 2 - 1, o = j * S + i;
      H[o] += 0.045 * (fbm2(x * 4 + v * 9, y * 4, v) - 0.5) + 0.018 * (fbm2(x * 11, y * 11 + v * 5, v + 3) - 0.5);
      const rr = Math.hypot(x, y), er = fbm2(x * 6 + 3, y * 6 - v, v + 9);
      AL[o] = Math.pow(sm(-0.04, 0.3, H[o] + 0.08 * (er - 0.5)), 1.3) * (1 - sm(0.78, 0.97, rr));
    }
    const ox = (v % 2) * S, oy = Math.floor(v / 2) * S, d = 2 / S;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const hx = (H[j * S + Math.min(S - 1, i + 1)] - H[j * S + Math.max(0, i - 1)]) / (2 * d);
      const hy = (H[Math.min(S - 1, j + 1) * S + i] - H[Math.max(0, j - 1) * S + i]) / (2 * d);
      const g = Math.hypot(hx, hy), kk = (g > 4 ? 4 / g : 1) * 0.65, nx = -hx * kk, ny = -hy * kk, l = Math.hypot(nx, ny, 1);
      const o = ((oy + j) * A + ox + i) * 4;
      data[o] = Math.round((nx / l * 0.5 + 0.5) * 255); data[o + 1] = Math.round((ny / l * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round(cl(H[j * S + i] / 0.5) * 255); data[o + 3] = Math.round(cl(AL[j * S + i]) * 255);
    }
  }
  const t = new THREE.DataTexture(data, A, A, THREE.RGBAFormat);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return (_puf = t);
}

// ------------------------------------------------------------------ MANCHAS DEL SUELO: polvo (claro, a manchas, granuloso) y
// mojado (borde irregular; el color lo pone el material: oscuro y con brillo)
const _man = {};
function texMancha(tipo) {
  if (_man[tipo]) return _man[tipo];
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const cx = cv.getContext('2d'), im = cx.createImageData(S, S);
  const g8 = x => Math.round(Math.pow(cl(x), 1 / 2.2) * 255);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = (i + 0.5) / S * 2 - 1, v = (j + 0.5) / S * 2 - 1, q = (j * S + i) * 4, r = Math.hypot(u, v);
    if (tipo === 'polvo') {
      const n = fbm2(u * 2.6 + 5, v * 2.6, 71), g = fbm2(u * 9, v * 9, 73), gr = fbm2(u * 46, v * 46, 79, 2);
      const bor = 1 - sm(0.35, 0.95, r + 0.55 * (n - 0.5));
      const a = cl(bor * (0.45 + 0.9 * (g - 0.35)) * (0.7 + 0.6 * gr) * (1 - 0.35 * sm(0.0, 0.5, r)) + 0.25 * bor * sm(0.55, 0.0, r));
      const c = 0.92 + 0.1 * (gr - 0.5);
      im.data[q] = g8(0.88 * c); im.data[q + 1] = g8(0.86 * c); im.data[q + 2] = g8(0.77 * c); im.data[q + 3] = Math.round(a * 255);
    } else {
      const n = fbm2(u * 2.2 + 11, v * 2.2, 81), g = fbm2(u * 8, v * 8, 83);
      const bor = 1 - sm(0.45, 0.85, r + 0.55 * (n - 0.5));
      const a = cl(bor * (0.8 + 0.4 * (g - 0.5)));
      im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = Math.round(a * 255);
    }
  }
  cx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return (_man[tipo] = t);
}

// ------------------------------------------------------------------ SHADERS
// Lenguas de la plataforma: las de fuego_obj.js (lámina que mira a la cámara girando alrededor de su eje; forma de ruido 3D
// que sube y evoluciona; color en espacio de pantalla; mezcla «emisión + tapa lo de detrás»).
const LV = /* glsl */`
attribute vec3 iBase, iAxis; attribute vec4 iDim;
uniform vec3 uCamL, uBend;
varying vec2 vXY; varying vec4 vDim; varying float vWy;
void main() {
  float h = iDim.x, w = iDim.y, y = position.y + 0.5;
  float ys = y * 1.16 - 0.16;
  float yp = max(ys, 0.0);
  vec3 sp = iBase + iAxis * ys * h + uBend * yp * yp * h;
  vec3 tg = normalize(iAxis + uBend * 2.0 * yp);
  vec3 rt = cross(tg, uCamL - sp); float lr = length(rt); rt = lr > 1e-5 ? rt / lr : vec3(0.0, 0.0, 1.0);
  float hw = w * 2.7;
  vec3 p = sp + rt * position.x * 2.0 * hw;
  vXY = vec2(position.x * 2.0 * hw, ys * h); vDim = iDim; vWy = (modelMatrix * vec4(p, 1.0)).y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const LF = /* glsl */`
uniform sampler3D tRu; uniform float uT, uSuelo;
varying vec2 vXY; varying vec4 vDim; varying float vWy;
void main() {
  float h = vDim.x, w = vDim.y, s = vDim.z, I = vDim.w;
  float y = vXY.y / h, yy = clamp(y, 0.0, 1.0), x = vXY.x;
  float sc = 1.0 / (0.15 + 0.2 * h);
  float sp = 1.2 + 1.7 * sqrt(h);
  float adv = uT * sp * sc * 0.62;
  vec3 q = vec3(x * sc * 1.3 + s * 5.3, vXY.y * sc * 0.62, uT * 0.5 + s * 9.7);
  vec2 n1 = texture(tRu, (q - vec3(0.0, adv, 0.0)) * 0.5).rg;
  vec2 n2 = texture(tRu, q * 1.45 + vec3((n1 - 0.5) * 0.6, 0.23 * uT) - vec3(0.0, adv * 0.75, 0.0)).rg;
  float n3 = texture(tRu, q * 3.3 + vec3(0.37, -adv * 1.1, 0.31 * uT)).r;
  float cx = (n1.r - 0.5) * 2.0 * w * pow(yy, 1.15);
  float hw = w * (1.0 - 0.82 * pow(yy, 0.75)) + 0.006;
  float e = abs(x - cx) / hw;
  float v = (1.0 - e) * (1.0 - 0.8 * yy) + (n2.r - 0.5) * (0.42 + 1.25 * yy) + (n3 - 0.5) * (0.22 + 0.3 * yy) + (n1.g - 0.5) * 0.5 * yy;
  v -= smoothstep(0.55, 1.05, yy + (n2.g - 0.5) * 0.5) * 0.7;
  v *= smoothstep(-0.15, 0.0, y);
  float m = smoothstep(-0.03, 0.09, v) * I * smoothstep(uSuelo - 0.003, uSuelo + 0.04, vWy);   // sin corte recto contra la acera
  if (m < 0.008) discard;
  float gl = smoothstep(0.0, 0.55, v) * (1.0 - 0.35 * yy);
  vec3 c = mix(vec3(0.93, 0.29, 0.035), vec3(1.0, 0.5, 0.09), smoothstep(0.0, 0.3, gl));
  c = mix(c, vec3(1.0, 0.72, 0.27), smoothstep(0.28, 0.62, gl));
  c = mix(c, vec3(1.0, 0.91, 0.66), smoothstep(0.62, 0.95, gl));
  float a = m * mix(0.32, 0.92, smoothstep(0.0, 0.5, gl));
  gl_FragColor = vec4(c * m * mix(0.6, 1.0, smoothstep(0.0, 0.35, gl)), a);
}`;
// Chorros: lámina a lo largo del eje del dardo (sale por la rendija y se curva hacia arriba al final), girada hacia la cámara.
// Cono estrecho: en la salida casi una línea blanca; se abre y se rompe en lenguas al final. El ruido corre a lo largo del eje
// a la velocidad del gas (≈ 9 m/s) y además evoluciona: rugido turbulento sin desenfoque.
const JV = /* glsl */`
attribute vec3 iBase, iAxis, iBend; attribute vec4 iDim;
uniform vec3 uCamL;
varying vec2 vXY; varying vec4 vDim; varying float vWy;
void main() {
  float L = iDim.x, w = iDim.y, y = position.y + 0.5;
  float ys = y * 1.1 - 0.03, yp = max(ys, 0.0), yc = clamp(ys, 0.0, 1.0);
  vec3 sp = iBase + iAxis * ys * L + iBend * yp * yp * L;
  vec3 tg = normalize(iAxis + iBend * 2.0 * yp);
  vec3 rt = cross(tg, uCamL - sp); float lr = length(rt); rt = lr > 1e-5 ? rt / lr : vec3(0.0, 1.0, 0.0);
  float hw = (0.02 + w * pow(yc, 0.75)) * 1.9;
  vec3 p = sp + rt * position.x * 2.0 * hw;
  vXY = vec2(position.x * 2.0 * hw, ys * L); vDim = iDim; vWy = (modelMatrix * vec4(p, 1.0)).y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const JF = /* glsl */`
uniform sampler3D tRu; uniform float uT, uSuelo;
varying vec2 vXY; varying vec4 vDim; varying float vWy;
void main() {
  float L = vDim.x, w = vDim.y, s = fract(vDim.z), I = vDim.w, env = vDim.z > 1.5 ? 1.0 : 0.0;
  float y = vXY.y / L, yy = clamp(y, 0.0, 1.0), x = vXY.x;
  float hw = 0.006 + w * pow(yy, 0.85);
  float sc = 1.0 / (0.05 + 0.12 * L);
  float al = vXY.y - uT * 9.0;
  vec3 q = vec3(x * sc * 1.7 + s * 5.3, al * sc * 0.68, uT * 1.6 + s * 9.7);
  vec2 n1 = texture(tRu, q * 0.5).rg;
  vec2 n2 = texture(tRu, q * 1.35 + vec3((n1 - 0.5) * 0.5, 0.11)).rg;
  float n3 = texture(tRu, q * 3.0 + vec3(0.37, 0.0, 0.31)).r;
  float cx = (n1.r - 0.5) * 1.2 * hw * yy * yy;
  float e = abs(x - cx) / hw;
  float tu = smoothstep(0.05, 0.6, yy);                          // turbulencia: nada en la rendija, mucha al final
  float v = (1.0 - e) * (1.0 - 0.4 * yy) + (n2.r - 0.5) * (0.06 + 1.0 * tu) + (n3 - 0.5) * (0.05 + 0.3 * tu) + (n1.g - 0.5) * 0.3 * tu;
  v -= smoothstep(0.6, 1.02, yy + (n2.g - 0.5) * 0.45) * 0.8;
  v *= smoothstep(-0.01, 0.03, y);
  float m = smoothstep(-0.03, 0.08, v) * I * smoothstep(uSuelo - 0.003, uSuelo + 0.05, vWy);
  if (m < 0.008) discard;
  float gl = smoothstep(0.05, 0.85, v) * (1.0 - 0.35 * yy) * (1.0 - 0.45 * env);
  vec3 c = mix(vec3(0.9, 0.26, 0.03), vec3(1.0, 0.5, 0.09), smoothstep(0.0, 0.25, gl));
  c = mix(c, vec3(1.0, 0.74, 0.28), smoothstep(0.25, 0.55, gl));
  c = mix(c, vec3(1.0, 0.95, 0.8), smoothstep(0.6, 0.88, gl));
  float a = m * mix(0.36, 0.95, smoothstep(0.0, 0.45, gl));
  gl_FragColor = vec4(c * m * mix(0.62, 1.0, smoothstep(0.0, 0.3, gl)), a);
}`;
// Cono de polvo: la misma lámina que los chorros (JV), pero de polvo blanco-amarillento iluminado (sol + cielo del HDRI):
// opaco junto a la boquilla, se abre y se aclara; el ruido corre a ≈ 7 m/s. uCorte: parte del cono ya despegada de la
// boquilla (al soltar el gatillo la cola sigue volando hasta el blanco).
const PF = /* glsl */`
uniform sampler3D tRu; uniform float uT, uEnvInt, uCorte, uSuelo; uniform vec3 uSunC; uniform mat3 uEnvRot;
varying vec2 vXY; varying vec4 vDim; varying float vWy;
#include <common>
#ifdef ENVMAP_TYPE_CUBE_UV
uniform sampler2D envMap;
#include <cube_uv_reflection_fragment>
#endif
void main() {
  float L = vDim.x, w = vDim.y, s = fract(vDim.z), I = vDim.w, env = vDim.z > 1.5 ? 1.0 : 0.0;
  float y = vXY.y / L, yy = clamp(y, 0.0, 1.0), x = vXY.x;
  float hw = 0.012 + w * pow(yy, 0.85);
  float al = vXY.y - uT * 7.0;
  vec3 q = vec3(x * 2.6 + s * 5.3, al * 1.3, uT * 1.1 + s * 9.7);
  vec2 n1 = texture(tRu, q * 0.5).rg;
  float n2 = texture(tRu, q * 1.5 + vec3(0.3, 0.0, 0.7)).r;
  float e = abs(x - (n1.g - 0.5) * hw * 0.5 * yy) / hw;
  float tu = 0.15 + 0.85 * smoothstep(0.0, 0.7, yy);
  float v = (1.0 - e) + (n1.r - 0.5) * 0.9 * tu + (n2 - 0.5) * 0.55 * tu;
  float m = smoothstep(0.0, 0.4, v) * I * smoothstep(-0.01, 0.03, y) * smoothstep(uCorte - 0.02, uCorte + 0.06, y);
  m *= (1.0 - smoothstep(0.78, 1.0, yy + (n1.g - 0.5) * 0.35)) * smoothstep(uSuelo - 0.003, uSuelo + 0.06, vWy);
  if (m < 0.01) discard;
  float a = m * mix(0.95, 0.5, pow(yy, 0.7)) * mix(0.8, 1.0, n2) * (1.0 - 0.45 * env);
  vec3 amb = vec3(0.45, 0.5, 0.58);
  #ifdef ENVMAP_TYPE_CUBE_UV
  amb = textureCubeUV(envMap, uEnvRot * vec3(0.0, 1.0, 0.0), 1.0).rgb * uEnvInt;
  #endif
  vec3 alb = vec3(0.86, 0.84, 0.76) * mix(0.92, 1.06, n2);
  gl_FragColor = vec4(alb * (uSunC * (0.42 + 0.22 * n1.r) * RECIPROCAL_PI + amb * 0.95), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Bola del estallido («pop»): disco de ruido 3D que crece y se apaga en ≈ 0,25 s
const BV = /* glsl */`
attribute vec4 iPos, iDat;
varying vec2 vQ; varying vec2 vD; varying float vWy;
void main() {
  vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
  mv.xy += position.xy * 2.0 * iPos.w;
  gl_Position = projectionMatrix * mv;
  vQ = position.xy * 2.0; vD = iDat.xy; vWy = (vec4(mv.xyz - viewMatrix[3].xyz, 0.0) * viewMatrix).y;
}`;
const BF = /* glsl */`
uniform sampler3D tRu; uniform float uT, uSuelo;
varying vec2 vQ; varying vec2 vD; varying float vWy;
void main() {
  float r = length(vQ);
  vec2 n = texture(tRu, vec3(vQ * 0.42 + vD.y * 3.7, uT * 2.4 + vD.y * 5.1)).rg;
  float n2 = texture(tRu, vec3(vQ * 1.15 + vD.y * 1.3, uT * 3.3 + 0.5)).r;
  float v = (1.0 - r) * 1.1 + (n.r - 0.5) * 0.95 + (n2 - 0.5) * 0.5 - 0.12;
  float m = smoothstep(0.0, 0.16, v) * vD.x * smoothstep(uSuelo - 0.003, uSuelo + 0.07, vWy);
  if (m < 0.01) discard;
  float gl = smoothstep(0.05, 0.75, v) * mix(0.55, 1.0, vD.x);
  vec3 c = mix(vec3(0.95, 0.36, 0.05), vec3(1.0, 0.62, 0.16), smoothstep(0.0, 0.3, gl));
  c = mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.3, 0.6, gl));
  c = mix(c, vec3(1.0, 0.97, 0.88), smoothstep(0.6, 0.9, gl));
  gl_FragColor = vec4(c * m, m * mix(0.45, 0.95, gl));
}`;
// Puffs (humo, polvo, vapor, rocío): sprites con el atlas; luz del sol (con la sombra propia calculada en la CPU), del cielo
// (muestras del HDRI de la escena) y del fuego. Color (albedo) y «erosión» (0 denso, 1 deshilachado) por puff.
const HV = /* glsl */`
attribute vec4 iPos, iLuz, iVar, iFue, iNor, iCol;
uniform mat3 uEnvRot; uniform float uEnvInt; uniform vec3 uAmbU, uAmbD;
varying vec2 vQ, vC; varying vec2 vRot; varying vec4 vLuz; varying vec4 vCol; varying vec3 vAmbU, vAmbD; varying vec4 vFue; varying vec3 vNc; varying float vSem; varying float vWy;
#include <common>
#ifdef ENVMAP_TYPE_CUBE_UV
uniform sampler2D envMap;
#include <cube_uv_reflection_fragment>
#endif
void main() {
  vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
  float r = iPos.w, dc = -mv.z;
  mv.xyz += normalize(-mv.xyz) * min(r * 0.45, max(0.0, dc - 0.4) * 0.4);
  vec2 q = position.xy * 2.0 * r;
  mv.xy += vec2(iVar.x * q.x - iVar.y * q.y, iVar.y * q.x + iVar.x * q.y);
  gl_Position = projectionMatrix * mv; vWy = (vec4(mv.xyz - viewMatrix[3].xyz, 0.0) * viewMatrix).y;
  float cel = iVar.z;
  vQ = position.xy; vC = vec2(mod(cel, 2.0), floor(cel * 0.5 + 0.01)) * 0.5;
  vRot = iVar.xy; vLuz = iLuz; vCol = iCol;
  vLuz.w *= smoothstep(0.7, 1.8, dc / r);
  #ifdef ENVMAP_TYPE_CUBE_UV
  vAmbU = textureCubeUV(envMap, uEnvRot * vec3(0.0, 1.0, 0.0), 1.0).rgb * uEnvInt;
  vAmbD = textureCubeUV(envMap, uEnvRot * vec3(0.0, -1.0, 0.0), 1.0).rgb * uEnvInt;
  #else
  vAmbU = uAmbU; vAmbD = uAmbD;
  #endif
  vFue = vec4(normalize(mat3(modelMatrix) * iFue.xyz), iFue.w);
  vNc = normalize(mat3(modelMatrix) * iNor.xyz); vSem = iNor.w;
}`;
// (2 lecturas por fragmento: ruido 2D y atlas; el octógono y el descarte por radio ahorran relleno con SwiftShader)
const HF = /* glsl */`
uniform sampler2D tPuf, tN2; uniform float uT, uSuelo; uniform vec3 uSunW, uSunC, uFueC;
varying vec2 vQ, vC; varying vec2 vRot; varying vec4 vLuz; varying vec4 vCol; varying vec3 vAmbU, vAmbD; varying vec4 vFue; varying vec3 vNc; varying float vSem; varying float vWy;
#include <common>
void main() {
  if (dot(vQ, vQ) > 0.25) discard;
  float ero = vCol.w;
  vec4 nz = texture2D(tN2, vQ * (0.42 + 0.25 * ero) + vec2(vSem * 7.13, vSem * 3.71) + vec2(0.011, 0.017) * uT);
  vec2 ql = clamp(vQ + (nz.rg - 0.5) * (0.3 + 0.2 * ero), -0.5, 0.5);
  vec4 tx = texture2D(tPuf, (ql + 0.5) * 0.5 + vC);
  float a = smoothstep(0.02, 0.95, tx.a * 1.15 - (0.3 + 0.45 * ero) * (nz.b - 0.5) - 0.05 - 0.12 * ero) * mix(0.78, 1.0, nz.a) * vLuz.w * smoothstep(uSuelo - 0.003, uSuelo + 0.1, vWy);   // se funde con la acera (sin corte recto)
  if (a < 0.004) discard;
  vec3 alb = vCol.rgb; float lum = dot(alb, vec3(0.3333));
  vec2 nt = (tx.rg * 2.0 - 1.0) * mix(1.0, 0.55, smoothstep(0.3, 0.8, lum));     // el humo claro: relieve más suave
  vec3 nv = vec3(vRot.x * nt.x - vRot.y * nt.y, vRot.y * nt.x + vRot.x * nt.y, sqrt(max(0.0, 1.0 - dot(nt, nt))));
  vec3 nw = normalize(normalize((vec4(nv, 0.0) * viewMatrix).xyz) + vNc * 1.4);
  float ndl = dot(nw, uSunW);
  float dif = clamp((ndl + 0.35) / 1.35, 0.0, 1.0) * mix(1.0, 0.65, tx.b * (1.0 - clamp(ndl, 0.0, 1.0)));
  // lo claro (humo blanco, polvo, vapor) dispersa mucho: menos contraste entre la cara al sol y la sombra propia
  float l2 = lum * lum, vis = mix(vLuz.x, 1.0, 0.45 * l2), ms = 0.55 * l2 * lum * mix(vLuz.x, 1.0, 0.6);
  vec3 amb = mix(vAmbD, vAmbU * mix(vLuz.y, 1.0, 0.5 * l2), nw.y * 0.5 + 0.5) * vLuz.z;
  vec3 fue = uFueC * vFue.w * clamp(dot(nw, vFue.xyz) * 0.6 + 0.4, 0.0, 1.0);
  gl_FragColor = vec4(alb * (uSunC * (mix(dif, 0.75, 0.3 * l2) * vis + ms) + fue) * RECIPROCAL_PI + alb * amb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Trazos (chispas y gotas): el segmento entre dos puntos (dónde estaba hace 1/120 s y dónde está), dibujado en píxeles con
// extremos redondos; como mínimo 0,7 px de semiancho (si es más fino, menos opacidad). Color en espacio de pantalla.
const SV = /* glsl */`
attribute vec4 iA, iB, iC;
uniform vec2 uRes;
varying vec2 vP; varying float vL, vW; varying vec4 vC;
void main() {
  vec4 a = projectionMatrix * (modelViewMatrix * vec4(iA.xyz, 1.0));
  vec4 b = projectionMatrix * (modelViewMatrix * vec4(iB.xyz, 1.0));
  if (a.w < 0.05 || b.w < 0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vP = vec2(0.0); vL = 0.0; vW = 0.0; vC = vec4(0.0); return; }
  vec2 hr = uRes * 0.5, sa = a.xy / a.w * hr, sb = b.xy / b.w * hr;
  vec2 dv = sb - sa; float L = length(dv); vec2 dir = L > 1e-4 ? dv / L : vec2(1.0, 0.0), nr = vec2(-dir.y, dir.x);
  float wpx = iA.w * projectionMatrix[1][1] / b.w * hr.y, W = max(wpx, 0.7), M = W + 1.0;
  float s = position.x + 0.5, ext = (s * 2.0 - 1.0) * M;
  vec2 p = mix(sa, sb, s) + dir * ext + nr * position.y * 2.0 * M;
  float w = mix(a.w, b.w, s), z = mix(a.z / a.w, b.z / b.w, s);
  gl_Position = vec4(p / hr * w, z * w, w);
  vP = vec2(s * L + ext, position.y * 2.0 * M); vL = L; vW = W;
  vC = vec4(iC.rgb, iC.a * min(1.0, wpx / W));
}`;
const SF = /* glsl */`
varying vec2 vP; varying float vL, vW; varying vec4 vC;
void main() {
  float dx = max(max(-vP.x, vP.x - vL), 0.0), d = length(vec2(dx, vP.y));
  float m = 1.0 - smoothstep(vW - 0.5, vW + 0.6, d);
  float head = mix(0.45, 1.0, clamp(vP.x / max(vL, 1e-3), 0.0, 1.0));
  float a = m * vC.a * head;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vC.rgb * a, a);
}`;
// Chorro de agua: cinta a lo largo de la parábola, girada hacia la cámara; normal de un cilindro (reflejo del cielo con
// Fresnel, brillo del sol) y aire dentro (blanco) que aumenta al romperse; vetas que corren a la velocidad del agua.
const AV = /* glsl */`
uniform vec3 uP0, uVel, uCamL; uniform float uTv, uW0, uW1, uT, uVm;
varying vec2 vXY; varying float vAl; varying vec3 vWp, vRt, vTg;
void main() {
  float s = position.y + 0.5, tt = s * uTv;
  vec3 p = uP0 + uVel * tt + vec3(0.0, -4.905, 0.0) * tt * tt;
  vec3 tg = normalize(uVel + vec3(0.0, -9.81, 0.0) * tt);
  vec3 rt = cross(tg, uCamL - p); float lr = length(rt); rt = lr > 1e-5 ? rt / lr : vec3(1.0, 0.0, 0.0);
  float w = mix(uW0, uW1, pow(s, 1.5));
  p += rt * (sin(uT * 9.0 + s * 7.0) * 0.008 + sin(uT * 23.0 - s * 13.0) * 0.004) * s;
  vec3 wp = p + rt * position.x * 2.0 * w * 1.5;
  vXY = vec2(position.x * 2.0 * 1.5, s); vAl = tt * uVm;
  vWp = (modelMatrix * vec4(wp, 1.0)).xyz; vRt = rt; vTg = tg;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
}`;
const AF = /* glsl */`
uniform sampler3D tRu; uniform float uT, uK, uVm, uEnvInt; uniform vec3 uSunW, uSunC, uCamW; uniform mat3 uEnvRot;
varying vec2 vXY; varying float vAl; varying vec3 vWp, vRt, vTg;
#include <common>
#ifdef ENVMAP_TYPE_CUBE_UV
uniform sampler2D envMap;
#include <cube_uv_reflection_fragment>
#endif
void main() {
  float x = vXY.x, s = vXY.y;
  float al = vAl - uT * uVm;
  vec2 n1 = texture(tRu, vec3(x * 0.3 + 0.13, al * 0.8, uT * 0.9)).rg;
  float n2 = texture(tRu, vec3(x * 1.2 + 0.71, al * 2.6, uT * 1.9)).r;
  float st = texture(tRu, vec3(x * 1.1 + 0.37, al * 0.6, uT * 0.7)).r;
  float rough = mix(0.04, 0.6, smoothstep(0.1, 1.0, s));
  float e = abs(x + (n1.r - 0.5) * rough * 1.6) + (n2 - 0.5) * rough * 0.9;
  float xn = clamp(x, -0.97, 0.97);
  float m = 1.0 - smoothstep(0.78, 1.0, e);
  float holes = smoothstep(0.6, 1.0, s) * smoothstep(0.5, 0.75, n2 * 0.75 + n1.g * 0.45);
  m *= (1.0 - 0.85 * holes) * smoothstep(0.0, 0.015, s) * (1.0 - smoothstep(0.96, 1.0, s));
  if (m * uK < 0.01) discard;
  
  vec3 vc = normalize(uCamW - vWp);
  vec3 fw = vc - vTg * dot(vc, vTg); fw = length(fw) > 1e-4 ? normalize(fw) : vc;
  vec3 N = normalize(vRt * xn + fw * sqrt(1.0 - xn * xn));
  vec3 R = reflect(-vc, N);
  float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(N, vc), 0.0, 1.0), 5.0);
  vec3 refl = vec3(0.6, 0.7, 0.8), amb = vec3(0.5, 0.55, 0.6);
  #ifdef ENVMAP_TYPE_CUBE_UV
  refl = textureCubeUV(envMap, uEnvRot * R, 0.15).rgb * uEnvInt;
  amb = textureCubeUV(envMap, uEnvRot * N, 1.0).rgb * uEnvInt;
  #endif
  float aer = clamp(0.2 + 0.6 * smoothstep(0.4, 0.8, st) + 0.45 * s, 0.0, 1.0) * mix(0.55, 1.0, sqrt(1.0 - xn * xn));
  vec3 dif = vec3(0.88) * (uSunC * max(dot(N, uSunW), 0.0) * RECIPROCAL_PI + amb);
  vec3 spec = uSunC * pow(max(dot(R, uSunW), 0.0), 80.0) * 0.35;
  vec3 col = mix(amb * 0.5 + refl * F, dif, aer) + spec;
  float a = m * uK * mix(0.55 + F * 0.35, 0.95, aer);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ------------------------------------------------------------------ las lenguas de la plataforma (marco: u a lo largo, v de
// lado, y arriba; respecto al centro de arriba de la plataforma)
function lenguas(seed) {
  const L = [], r = (i, a) => rnd(seed * 17.3 + i * 9.31 + a * 1.77);
  const add = (tipo, u, v, y0, au, av, h, w, k0, k1) => { const i = L.length; L.push({ tipo, u, v, y0, au, av, h, w, k0, k1, s: r(i, 0.5),
    f1: mix(1.1, 2.4, r(i, 3.3)), f2: mix(3.2, 6.5, r(i, 4.4)), p1: r(i, 5.5) * TAU, p2: r(i, 6.6) * TAU }); };
  // 1 · encima de la plataforma: lenguas de 0,3–0,7 m (las del centro, las primeras y las más altas)
  for (let i = 0; i < 13; i++) {
    const u = mix(-0.27, 0.27, (i + 0.5 * r(i, 1)) / 12.5), v = (r(i, 2) - 0.5) * 0.15, cen = 1 - Math.abs(u) / 0.3;
    const k0 = 0.02 + 0.42 * (1 - cen) * r(i, 7);
    add('plataforma', u, v, -0.015, (r(i, 3) - 0.5) * 0.3, (r(i, 4) - 0.5) * 0.3, mix(0.32, 0.7, r(i, 5)) * mix(0.72, 1, cen), mix(0.055, 0.1, r(i, 6)), k0, k0 + mix(0.3, 0.55, r(i, 8)));
  }
  // 2 · por los bordes (el plástico de los lados): más bajas, hacia fuera
  for (let i = 0; i < 6; i++) {
    const lado = i % 2 ? 1 : -1, u = mix(-0.25, 0.25, (Math.floor(i / 2) + 0.5 * r(i, 21)) / 2.5);
    add('borde', u, lado * 0.095, -0.045, (r(i, 23) - 0.5) * 0.3, lado * mix(0.25, 0.45, r(i, 22)), mix(0.18, 0.34, r(i, 24)), mix(0.04, 0.065, r(i, 25)), 0.3 + 0.2 * r(i, 26), 0.75 + 0.15 * r(i, 27));
  }
  // 3 · gotas de plástico ardiendo en el suelo, junto a la plataforma
  for (let i = 0; i < 3; i++) {
    const lado = i % 2 ? 1 : -1;
    add('suelo', mix(-0.3, 0.3, (i + 0.5) / 3), lado * mix(0.13, 0.2, r(i, 31)), 0, 0, lado * 0.1, mix(0.08, 0.16, r(i, 32)), mix(0.035, 0.055, r(i, 33)), 0.5 + 0.1 * r(i, 34), 0.9);
  }
  return L;
}

// ================================================================== makeFuegoLitio
export function makeFuegoLitio(R, opts = {}) {
  const scene = opts.scene || null, renderer = opts.renderer || null, seed = opts.seed ?? 1;
  const viento = (opts.viento || V(0.6, 0, -0.2)).clone();
  const SUELO = opts.suelo ?? 0.14, EJE0 = (opts.eje || V(1, 0, 0)).clone().setY(0).normalize();
  const G = new THREE.Group(); G.name = 'fuego_litio';
  const ru = ruido3D(), puf = atlasHumo();
  const premul = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const inst = (geoBase, attrs, n) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = geoBase.index; g.setAttribute('position', geoBase.getAttribute('position'));
    const A = {}; for (const [k, sz] of attrs) { A[k] = new Float32Array(Math.max(1, n) * sz); g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], sz).setUsage(THREE.DynamicDrawUsage)); }
    g.instanceCount = 0; return { g, A };
  };
  const upd = (o, n) => { o.g.instanceCount = n; for (const k in o.A) o.g.attributes[k].needsUpdate = true; };

  // ---------------- LLAMAS de la plataforma
  const LL = lenguas(seed), NL = LL.length;
  const LG = inst(new THREE.PlaneGeometry(1, 1, 1, 12), [['iBase', 3], ['iAxis', 3], ['iDim', 4]], NL);
  const uSue = { value: SUELO };                      // altura de la acera: los sprites se funden con ella en vez de cortarse en recto
  const uL = { tRu: { value: ru }, uT: { value: 0 }, uCamL: { value: V() }, uBend: { value: V() }, uSuelo: uSue };
  const llamas = new THREE.Mesh(LG.g, new THREE.ShaderMaterial({ uniforms: uL, vertexShader: LV, fragmentShader: LF, side: THREE.DoubleSide, ...premul }));
  llamas.frustumCulled = false; llamas.renderOrder = 22; llamas.name = 'llamas'; G.add(llamas);
  let areaMax = 0; LL.forEach(l => { areaMax += l.h * l.w; });

  // ---------------- CHORROS (2 láminas por chorro: el dardo y una envoltura más ancha y tenue) y BOLAS del estallido
  const JG = inst(new THREE.PlaneGeometry(1, 1, 1, 24), [['iBase', 3], ['iAxis', 3], ['iBend', 3], ['iDim', 4]], MAXJ * 2);
  const uJ = { tRu: { value: ru }, uT: { value: 0 }, uCamL: { value: V() }, uSuelo: uSue };
  const chorros = new THREE.Mesh(JG.g, new THREE.ShaderMaterial({ uniforms: uJ, vertexShader: JV, fragmentShader: JF, side: THREE.DoubleSide, ...premul }));
  chorros.frustumCulled = false; chorros.renderOrder = 22.2; chorros.name = 'chorros'; G.add(chorros);
  const BG = inst(new THREE.PlaneGeometry(1, 1), [['iPos', 4], ['iDat', 4]], MAXJ);
  const uB = { tRu: { value: ru }, uT: { value: 0 }, uSuelo: uSue };
  const bolas = new THREE.Mesh(BG.g, new THREE.ShaderMaterial({ uniforms: uB, vertexShader: BV, fragmentShader: BF, ...premul }));
  bolas.frustumCulled = false; bolas.renderOrder = 22.4; bolas.name = 'bolas'; G.add(bolas);

  // ---------------- CONO DE POLVO (dos láminas: núcleo y envoltura)
  const PG = inst(new THREE.PlaneGeometry(1, 1, 1, 20), [['iBase', 3], ['iAxis', 3], ['iBend', 3], ['iDim', 4]], 2);
  const uP = { tRu: { value: ru }, uT: { value: 0 }, uCorte: { value: 0 }, uCamL: { value: V() }, envMap: { value: null }, uEnvRot: { value: new THREE.Matrix3() }, uEnvInt: { value: 1 }, uSunC: { value: V(3, 3, 3) }, uSuelo: uSue };
  const matP = new THREE.ShaderMaterial({ uniforms: uP, vertexShader: JV, fragmentShader: PF, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const cono = new THREE.Mesh(PG.g, matP); cono.frustumCulled = false; cono.renderOrder = 22.6; cono.name = 'cono_polvo'; cono.visible = false; G.add(cono);

  // ---------------- PUFFS: humo, polvo, vapor y rocío, en dos mallas (detrás y delante del fuego), mismos buffers
  const NH = Math.round(150 * (opts.humo ?? 1)), NPC = 45, NPN = 75, NV = 68, NM = 18;
  const NS = NH + NPC + NPN + NV + NM;
  let env = null; const uH = { tPuf: { value: puf }, tN2: { value: ruido2D() }, uT: { value: 0 }, envMap: { value: null }, uEnvRot: { value: new THREE.Matrix3() }, uEnvInt: { value: 1 },
    uAmbU: { value: V(0.9, 1.0, 1.1) }, uAmbD: { value: V(0.25, 0.22, 0.18) }, uSunW: { value: V(0, 1, 0) }, uSunC: { value: V(3, 3, 3) }, uFueC: { value: V(1, 0.5, 0.18) }, uSuelo: uSue };
  const matH = new THREE.ShaderMaterial({ uniforms: uH, vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false });
  const oct = new THREE.CircleGeometry(0.5 / Math.cos(Math.PI / 8), 8);      // octógono que contiene el disco del puff
  const mkPuf = (ord, nombre) => { const o = inst(oct, [['iPos', 4], ['iLuz', 4], ['iVar', 4], ['iFue', 4], ['iNor', 4], ['iCol', 4]], NS); o.m = new THREE.Mesh(o.g, matH); o.m.frustumCulled = false; o.m.renderOrder = ord; o.m.name = nombre; G.add(o.m); return o; };
  const pufAtras = mkPuf(21, 'puffs_detras'), pufDelante = mkPuf(23, 'puffs_delante');

  // ---------------- TRAZOS: chispas (fuego) y gotas (agua)
  const NSJ = 46, NSB = 55, NSD = 60, NGD = 120, NGS = 90;
  const NCH = MAXJ * (NSJ + NSB) + NSD;
  const uS = { uRes: { value: new THREE.Vector2(1080, 1920) } };
  const mkTrazo = (n, ord, nombre) => { const o = inst(new THREE.PlaneGeometry(1, 1), [['iA', 4], ['iB', 4], ['iC', 4]], n); o.m = new THREE.Mesh(o.g, new THREE.ShaderMaterial({ uniforms: uS, vertexShader: SV, fragmentShader: SF, ...premul })); o.m.frustumCulled = false; o.m.renderOrder = ord; o.m.name = nombre; G.add(o.m); return o; };
  const chispas = mkTrazo(NCH, 24, 'chispas'), gotas = mkTrazo(NGD + NGS, 24, 'gotas');

  // ---------------- CHORRO DE AGUA (cinta)
  const uA = { tRu: { value: ru }, uT: { value: 0 }, uK: { value: 0 }, uP0: { value: V() }, uVel: { value: V(1, 0, 0) }, uCamL: { value: V() }, uCamW: { value: V() }, uTv: { value: 0.3 },
    uW0: { value: 0.014 }, uW1: { value: 0.07 }, uVm: { value: 10 }, envMap: { value: null }, uEnvRot: { value: new THREE.Matrix3() }, uEnvInt: { value: 1 }, uSunW: { value: V(0, 1, 0) }, uSunC: { value: V(3, 3, 3) } };
  const matA = new THREE.ShaderMaterial({ uniforms: uA, vertexShader: AV, fragmentShader: AF, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 48), matA); agua.frustumCulled = false; agua.renderOrder = 21.5; agua.name = 'chorro_agua'; agua.visible = false; G.add(agua);

  // el HDRI de la escena (para los puffs y el agua); si aún no está, se pone en el primer set() que lo encuentre
  const ponEnv = () => {
    const e = scene && scene.environment && scene.environment.mapping === THREE.CubeUVReflectionMapping ? scene.environment : null;
    if (!e || e === env) return;
    env = e; const Hh = e.image.height, mm = Math.log2(Hh) - 2;
    const defs = { ENVMAP_TYPE_CUBE_UV: '', CUBEUV_TEXEL_WIDTH: 1 / (3 * Math.max(Math.pow(2, mm), 7 * 16)), CUBEUV_TEXEL_HEIGHT: 1 / Hh, CUBEUV_MAX_MIP: mm.toFixed(1) };
    for (const m of [matH, matA, matP]) { m.defines = { ...defs }; m.uniforms.envMap.value = e; m.needsUpdate = true; }
  };
  ponEnv();

  // ---------------- MANCHAS DEL SUELO: polvo y mojado
  const mancha = (tipo, ord) => {
    const mat = tipo === 'polvo'
      ? new THREE.MeshStandardMaterial({ map: texMancha('polvo'), roughness: 0.96, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
      : new THREE.MeshStandardMaterial({ map: texMancha('mojado'), color: new THREE.Color(0.018, 0.018, 0.02), roughness: 0.28, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat);
    m.renderOrder = ord; m.receiveShadow = true; m.visible = false; m.name = 'mancha_' + tipo; G.add(m); return m;
  };
  const manPolvo = mancha('polvo', 1), manMojado = mancha('mojado', 2);

  // ---------------- LUCES: la de las llamas de la plataforma y la de los chorros (sin sombras)
  const luces = [];
  const L1 = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.5, 0.18), 0, 12, 2); L1.name = 'litio_luz_llamas'; L1.castShadow = false; G.add(L1); luces.push(L1);
  const L2 = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.6, 0.28), 0, 12, 2); L2.name = 'litio_luz_chorros'; L2.castShadow = false; G.add(L2); luces.push(L2);
  let sol = null;

  // ---------------- buffers de trabajo
  const camL = V(), camW = V(), camF = V(), sunW = V(0.3, 0.8, 0.2).normalize(), tmp = V(), tmp2 = V(), eje = V(), per = V();
  const qInv = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _e = new THREE.Euler(), _sz = new THREE.Vector2();
  const hEf = new Float32Array(NL), ordL = [];
  const sP = new Float32Array(NS * 3), sR = new Float32Array(NS), sA = new Float32Array(NS), sCol = new Float32Array(NS * 4), sAng = new Float32Array(NS), sCel = new Float32Array(NS);
  const sN = new Float32Array(NS * 3), sSem = new Float32Array(NS), sKe = new Float32Array(NS), sD = new Float32Array(NS), sVis = new Float32Array(NS), sSky = new Float32Array(NS), sAO = new Float32Array(NS);
  const act = [];
  const pj = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  const plume = kb => ({ cz: mix(0.55, 1.25, kb), r0: mix(0.08, 0.15, kb), dr: mix(0.1, 0.15, kb), tau: mix(0.6, 1.4, kb) });
  const subida = (a, cz) => cz * (Math.pow(a + 0.12, 0.75) - 0.2045);
  // tiro con rozamiento lineal (tau) y gravedad g, en un aire que se mueve con el viento: posición y velocidad en a
  function bal(o, x0, y0, z0, vx, vy, vz, a, tau, g) {
    const e = Math.exp(-a / tau), f = tau * (1 - e), Wx = viento.x, Wz = viento.z, vt = -g * tau;
    o.x = x0 + Wx * a + (vx - Wx) * f; o.y = y0 + vt * a + (vy - vt) * f; o.z = z0 + Wz * a + (vz - Wz) * f;
    o.vx = Wx + (vx - Wx) * e; o.vy = vt + (vy - vt) * e; o.vz = Wz + (vz - Wz) * e;
    return o;
  }
  // igual, con un rebote en el suelo (restitución baja); devuelve el tiempo desde el golpe (−1 si no ha tocado el suelo)
  function balSuelo(o, x0, y0, z0, vx, vy, vz, a, tau, g, rest = 0.28) {
    bal(o, x0, y0, z0, vx, vy, vz, a, tau, g);
    if (o.y >= SUELO || y0 < SUELO) return -1;
    let lo = 0, hi = a;
    for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; bal(o, x0, y0, z0, vx, vy, vz, m, tau, g); if (o.y < SUELO) hi = m; else lo = m; }
    bal(o, x0, y0, z0, vx, vy, vz, hi, tau, g);
    const bx = o.x, bz = o.z, bvx = o.vx * 0.4, bvy = Math.abs(o.vy) * rest, bvz = o.vz * 0.4, da = a - hi;
    bal(o, bx, SUELO + 0.002, bz, bvx, bvy, bvz, da, tau, g);
    if (o.y < SUELO + 0.002) { o.y = SUELO + 0.002; o.vy = 0; }
    return da;
  }
  const colChispa = (T, o) => {     // T: 1 recién salida (blanca) → 0 fría (roja oscura); colores en espacio de pantalla
    if (T > 0.66) { const k = (T - 0.66) / 0.34; o[0] = 1; o[1] = mix(0.78, 0.97, k); o[2] = mix(0.38, 0.86, k); }
    else if (T > 0.33) { const k = (T - 0.33) / 0.33; o[0] = 1; o[1] = mix(0.46, 0.78, k); o[2] = mix(0.12, 0.38, k); }
    else { const k = T / 0.33; o[0] = mix(0.62, 1, k); o[1] = mix(0.14, 0.46, k); o[2] = mix(0.03, 0.12, k); }
    return o;
  };
  const cc = [0, 0, 0];
  const out = { G, luces, set };

  function set(t, cam, estado = {}) {
    const EF = typeof estado === 'function' ? estado : null, E = (EF ? EF(t) : estado) || {};
    const Eb = EF ? (tb => EF(tb) || {}) : (() => E);
    if (E.viento) viento.copy(E.viento);
    const Wx = viento.x, Wz = viento.z, Wm = Math.hypot(Wx, Wz);
    ponEnv();
    if (!sol && scene) scene.traverse(o => { if (o.isDirectionalLight && !sol) sol = o; });
    if (sol) { sunW.copy(sol.position).sub(sol.target.position).normalize(); }
    const sunI = sol ? sol.intensity : 3;
    G.updateMatrixWorld(true); G.getWorldQuaternion(qInv).invert();
    if (cam) { cam.updateMatrixWorld(); camW.setFromMatrixPosition(cam.matrixWorld); camL.copy(camW); G.worldToLocal(camL); cam.getWorldDirection(camF).applyQuaternion(qInv); }
    else { camW.set(0, 1.5, 4); camL.copy(camW); camF.set(0, 0, -1); }
    if (renderer) { renderer.getDrawingBufferSize(_sz); uS.uRes.value.copy(_sz); }
    const dep = (x, y, z) => (x - camL.x) * camF.x + (y - camL.y) * camF.y + (z - camL.z) * camF.z;

    // ---- marco de la plataforma
    const ll = E.llamas || null, hu = E.humo || null;
    const P0 = (ll && ll.p) || (hu && hu.p) || (E.vapor && E.vapor.p) || (E.agua && E.agua.p1) || null;
    eje.copy((ll && ll.eje) || EJE0).setY(0); if (eje.lengthSq() < 1e-8) eje.set(1, 0, 0); eje.normalize(); per.set(-eje.z, 0, eje.x);
    const dF = P0 ? dep(P0.x, P0.y + 0.2, P0.z) : 1e9;

    // ---- LLAMAS: alto de cada lengua (k y su latido), orden de atrás adelante
    const kL = ll && ll.p ? cl(num(ll.k, t, 1)) : 0;
    ordL.length = 0; let area = 0;
    if (kL > 0.001) {
      for (let i = 0; i < NL; i++) {
        const l = LL[i], kk = sm(l.k0, l.k1, kL);
        const lat = 0.8 + 0.2 * (0.62 * Math.sin(TAU * l.f1 * t + l.p1) + 0.38 * Math.sin(TAU * l.f2 * t + l.p2));
        hEf[i] = l.h * kk * lat;
        if (hEf[i] > 0.012) { ordL.push(i); area += hEf[i] * l.w; }
      }
      const p = ll.p, bx = i => p.x + eje.x * LL[i].u + per.x * LL[i].v, bz = i => p.z + eje.z * LL[i].u + per.z * LL[i].v, by = i => (LL[i].tipo === 'suelo' ? SUELO + 0.004 : p.y + LL[i].y0);
      ordL.sort((a, b) => dep(bx(b), by(b) + hEf[b] * 0.4, bz(b)) - dep(bx(a), by(a) + hEf[a] * 0.4, bz(a)));
      ordL.forEach((i, n) => {
        const l = LL[i]; tmp.copy(UP).addScaledVector(eje, l.au).addScaledVector(per, l.av).normalize();
        LG.A.iBase.set([bx(i), by(i), bz(i)], n * 3); LG.A.iAxis.set([tmp.x, tmp.y, tmp.z], n * 3);
        LG.A.iDim.set([hEf[i], l.w * mix(0.55, 1, sm(l.k0, l.k1, kL)), l.s, sm(l.k0, l.k0 + 0.12, kL)], n * 4);
      });
    }
    upd(LG, ordL.length); llamas.visible = ordL.length > 0;
    uL.uT.value = t; uL.uCamL.value.copy(camL); uL.uBend.value.set(Wx * 0.14, 0, Wz * 0.14);

    // ---- CHORROS: largo (k, parpadeo, estallido), dos láminas por chorro; bolas del estallido
    const CH = Array.isArray(E.chorros) ? E.chorros : [];
    const jets = [];
    for (let j = 0; j < CH.length && j < MAXJ; j++) {
      const c = CH[j]; if (!c || !c.p || !c.d) continue;
      const a = t - (c.t0 ?? -1e9), kj = cl(num(c.k, t, 1));
      if (a < 0 || kj < 0.002) continue;
      const ph = rnd(seed * 3.3 + j * 7.1) * TAU, sj = rnd(seed * 1.9 + j * 4.3);
      const fl = 1 + 0.1 * Math.sin(TAU * 7.3 * t + ph) + 0.07 * Math.sin(TAU * 13.7 * t + 2 * ph) + 0.05 * Math.sin(TAU * 21.1 * t + 3 * ph) + 0.08 * Math.sin(TAU * 1.3 * t + ph) + 0.05 * Math.sin(TAU * 3.1 * t + 5 * ph);
      const pop = a < 0.5 ? Math.exp(-(((a - 0.05) / 0.06) ** 2)) : 0;
      const grow = sm(0, 0.05, a);
      const Lj = mix(0.4, 1.0, kj) * fl * grow * (1 + 0.45 * pop);
      const d = tmp.copy(c.d).normalize().clone();
      jets.push({ j, c, a, kj, Lj, wj: 0.006 + Lj * 0.085 * (1 + 0.8 * pop), d, sj, pop, fl, I: sm(0, 0.12, kj) * sm(0, 0.02, a) });
    }
    jets.sort((A, B) => dep(B.c.p.x + B.d.x * B.Lj * 0.5, B.c.p.y + B.d.y * B.Lj * 0.5, B.c.p.z + B.d.z * B.Lj * 0.5) - dep(A.c.p.x + A.d.x * A.Lj * 0.5, A.c.p.y + A.d.y * A.Lj * 0.5, A.c.p.z + A.d.z * A.Lj * 0.5));
    let nj = 0, nb = 0, popMax = 0, potJ = 0; const cJ = V();
    for (const J of jets) {
      const { c, d } = J, bend = tmp2.set(Wx * 0.04, 0.24, Wz * 0.04);
      for (const [lf, wf, so, If] of [[1.1, 1.5, 2.37, 0.35], [1, 1, 0, 1]]) {     // envoltura (detrás) y dardo
        JG.A.iBase.set([c.p.x, c.p.y, c.p.z], nj * 3); JG.A.iAxis.set([d.x, d.y, d.z], nj * 3); JG.A.iBend.set([bend.x, bend.y, bend.z], nj * 3);
        JG.A.iDim.set([J.Lj * lf, J.wj * wf, J.sj + so, J.I * If], nj * 4); nj++;
      }
      if (J.a < 0.32) {
        const R0 = 0.3 * sm(0, 0.045, J.a) * (1 + 0.8 * J.a) * mix(0.75, 1, J.kj), s = 0.06 + 0.25 * sm(0, 0.2, J.a);
        BG.A.iPos.set([c.p.x + d.x * s, c.p.y + d.y * s + 0.3 * J.a * J.a, c.p.z + d.z * s, R0], nb * 4);
        BG.A.iDat.set([(1 - sm(0.07, 0.3, J.a)) * sm(0, 0.02, J.a), J.sj, 0, 0], nb * 4); nb++;
      }
      popMax = Math.max(popMax, J.pop * J.kj);
      const w = J.kj * J.Lj; potJ += w; cJ.x += (c.p.x + d.x * J.Lj * 0.4) * w; cJ.y += (c.p.y + d.y * J.Lj * 0.4 + 0.1) * w; cJ.z += (c.p.z + d.z * J.Lj * 0.4) * w;
    }
    upd(JG, nj); upd(BG, nb); chorros.visible = nj > 0; bolas.visible = nb > 0;
    uJ.uT.value = t; uJ.uCamL.value.copy(camL); uB.uT.value = t;

    // ---- LUCES: siguen al tamaño de las llamas y de los chorros, parpadean; un fogonazo en cada estallido
    const fl1 = 1 + 0.07 * Math.sin(TAU * 8.3 * t + 0.4) + 0.05 * Math.sin(TAU * 12.9 * t + 1.9) + 0.04 * Math.sin(TAU * 5.1 * t + 2.6);
    const fl2 = 1 + 0.12 * Math.sin(TAU * 9.7 * t + 1.1) + 0.08 * Math.sin(TAU * 17.3 * t + 0.3) + 0.06 * Math.sin(TAU * 4.3 * t + 2.2);
    if (P0 && area > 0) { L1.intensity = 0.25 * sunI * (area / areaMax) * fl1; L1.position.set(P0.x, P0.y + 0.18 + 0.25 * kL, P0.z).add(tmp.set(0.04 * Math.sin(TAU * 2.3 * t), 0.05 * Math.sin(TAU * 1.7 * t + 1), 0.04 * Math.cos(TAU * 2.9 * t))); }
    else L1.intensity = 0;
    if (potJ > 1e-4) { L2.intensity = sunI * (0.08 * potJ * fl2 + 0.18 * popMax); L2.position.copy(cJ).multiplyScalar(1 / potJ); L2.position.y += 0.25; }
    else L2.intensity = 0;
    const LUZ = [L1, L2];

    // ---- PUFFS
    let n = 0;
    const puff = (x, y, z, r, A, ar, ag, ab, ero, ang, cel, nx, ny, nz, sem, key) => {
      if (A < 0.004 || r < 0.005) return;
      sP[n * 3] = x; sP[n * 3 + 1] = y; sP[n * 3 + 2] = z; sR[n] = r; sA[n] = A; sCol[n * 4] = ar; sCol[n * 4 + 1] = ag; sCol[n * 4 + 2] = ab; sCol[n * 4 + 3] = ero;
      sAng[n] = ang; sCel[n] = cel; const nl = Math.hypot(nx, ny, nz) || 1; sN[n * 3] = nx / nl; sN[n * 3 + 1] = ny / nl; sN[n * 3 + 2] = nz / nl; sSem[n] = sem; sKe[n] = key; n++;
    };
    // 1 · HUMO de la plataforma y de los chorros (gas de las celdas): cada puff nace en tb y sale como salió
    for (let i = 0; i < NH; i++) {
      const corto = rnd(i * 2.37 + seed * 1.9) < 0.34;
      const L = corto ? mix(1.6, 2.6, rnd(i * 1.71 + seed * 3.3)) : mix(7.0, 9.5, rnd(i * 1.71 + seed * 3.3));
      const tt = t + rnd(i * 4.13 + seed) * L, cyc = Math.floor(tt / L), a = tt - cyc * L, tb = t - a;
      const r = j => rnd(i * 13.37 + cyc * 71.17 + j * 3.91 + seed * 0.37);
      const eb = Eb(tb), hb = eb.humo, pb = (hb && hb.p) || (eb.llamas && eb.llamas.p) || P0;
      const kh = hb && pb ? cl(num(hb.k, tb, 1)) : 0, osc = hb ? cl(num(hb.oscuro, tb, 0)) : 0;
      let S = kh; const chb = Array.isArray(eb.chorros) ? eb.chorros : [];
      for (let j = 0; j < chb.length && j < MAXJ; j++) { const c = chb[j]; if (c && c.p && c.d && tb >= (c.t0 ?? -1e9)) S += 0.8 * cl(num(c.k, tb, 1)); }
      if (S < 0.01 || !pb) continue;
      const u = r(1) * S, str = Math.min(1, S), P = plume(str);
      let sx, sy, sz, jet = null, Ljb = 0;
      if (u < kh) { sx = pb.x + eje.x * (r(2) - 0.5) * 0.55 + per.x * (r(3) - 0.5) * 0.18; sy = pb.y + 0.03; sz = pb.z + eje.z * (r(2) - 0.5) * 0.55 + per.z * (r(3) - 0.5) * 0.18; }
      else {
        let acc = kh; for (let j = 0; j < chb.length && j < MAXJ; j++) { const c = chb[j]; if (!(c && c.p && c.d && tb >= (c.t0 ?? -1e9))) continue; const w = 0.8 * cl(num(c.k, tb, 1)); acc += w; if (u <= acc) { jet = c; Ljb = mix(0.4, 1, cl(num(c.k, tb, 1))); break; } }
        if (!jet) continue;
        tmp.copy(jet.d).normalize(); const s0 = Ljb * mix(0.55, 1.0, r(2)), push = 0.55 * Ljb * (1 - Math.exp(-a / 0.3));
        sx = jet.p.x + tmp.x * (s0 + push); sy = jet.p.y + tmp.y * (s0 + push) * 0.6 + 0.24 * s0 * s0; sz = jet.p.z + tmp.z * (s0 + push);
      }
      const z = subida(a, P.cz * mix(0.85, 1.15, r(4))), Rz = P.r0 + P.dr * z, fus = Math.exp(-z / (jet ? 1.6 : 1.1));
      const dr = gv(a, P.tau), cx0 = pb.x, cz0 = pb.z;
      const rho = Math.sqrt(r(5)) * 0.85, psi = r(6) * TAU + (r(7) - 0.5) * 0.6 * a, wob = 0.22 * Rz;
      const ox = Rz * rho * Math.cos(psi) + wob * Math.sin(1.7 * a + 7 * r(8)), oz = Rz * rho * Math.sin(psi) + wob * Math.cos(1.3 * a + 5 * r(9));
      const x = cx0 + (sx - cx0) * fus + Wx * dr + ox, y = sy + z, zz = cz0 + (sz - cz0) * fus + Wz * dr + oz;
      const rad = (0.08 + 0.78 * Rz) * mix(0.8, 1.25, r(10)) * mix(0.55, 1, sm(0, 0.3, a));
      const A = mix(0.28, 0.8, str) * sm(0, 0.1, a) * (1 - sm(corto ? 0.45 : 0.6, 1, a / L)) * mix(1, 0.45, sm(2, 8, z)) * (corto ? 0.85 : 1);
      let al = jet ? mix(0.78, 0.32, osc * 0.75) : mix(0.8, 0.2, osc);
      al = mix(al, mix(0.66, 0.38, osc), sm(1.5, 7, z)) * mix(0.9, 1.1, r(11));
      const ny = Rz * (0.35 + 0.6 * sm(0.55, 1, a / L));
      puff(x, y, zz, rad, A, al, al * 0.985, al * 0.96, 0.12 + 0.25 * sm(2, 7, z), r(12) * TAU + (r(13) - 0.5) * 0.5 * a, Math.floor(r(14) * 4), ox, ny, oz, r(15), r(16));
    }
    // 2 · POLVO: cono denso desde la boquilla + nube que se abre, se posa y se va (función de t − t0 y t − t1)
    const PO = E.polvo || null;
    let cImp = null, dhx = 1, dhz = 0;
    if (!(PO && PO.p && PO.d)) cono.visible = false;
    uP.uT.value = t; uP.uCamL.value.copy(camL);
    if (PO && PO.p && PO.d) {
      const t0 = PO.t0 ?? -1e9, t1 = PO.t1 ?? t0 + 1.5, kP = cl(num(PO.k, t, 1));
      const d = tmp.copy(PO.d).normalize().clone(), pz = PO.p;
      let D = PO.alcance;
      if (D == null) { const yT = (P0 ? P0.y : SUELO + 0.15) + 0.02; D = d.y < -0.05 ? cl((pz.y - yT) / -d.y, 0.6, 2.6) : 1.8; }
      cImp = V(pz.x + d.x * D, Math.max(SUELO + 0.05, pz.y + d.y * D), pz.z + d.z * D);
      const hl = Math.hypot(d.x, d.z); if (hl > 1e-4) { dhx = d.x / hl; dhz = d.z / hl; }
      const e1 = V().crossVectors(d, UP); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = V().crossVectors(e1, d).normalize();
      // el cono continuo (lámina)
      const aP = t - t0, Lc = Math.min(D, 12 * aP), corte = t > t1 ? cl((t - t1) * 9 / D, 0, 1.2) : 0;
      if (aP >= 0 && kP > 0.001 && corte < 1 && Lc > 0.02) {
        const wC = 0.12 * D;
        for (const [k, wf, so, If] of [[0, 1.6, 2.37, 0.55], [1, 1, 0, 1]]) {
          PG.A.iBase.set([pz.x, pz.y, pz.z], k * 3); PG.A.iAxis.set([d.x, d.y, d.z], k * 3); PG.A.iBend.set([0, -0.04, 0], k * 3);
          PG.A.iDim.set([Lc, wC * wf * (Lc / D), rnd(seed * 2.7) + so, kP * If], k * 4);
        }
        upd(PG, 2); cono.visible = true; uP.uCorte.value = corte * D / Lc;
      } else cono.visible = false;
      // puffs del cono (los bordes turbulentos)
      if (t >= t0 && kP > 0.001) for (let i = 0; i < NPC; i++) {
        const L = mix(0.24, 0.36, rnd(i * 2.91 + seed * 1.3)), tt = t + rnd(i * 6.17 + seed * 0.9) * L, cyc = Math.floor(tt / L), a = tt - cyc * L, tb = t - a;
        if (tb < t0 || tb > t1) continue;
        const r = j => rnd(i * 21.13 + cyc * 37.7 + j * 5.17 + seed * 0.61);
        const v0 = mix(11, 15, r(1)), lam = 2.4, s = v0 / lam * (1 - Math.exp(-lam * a));
        const th = mix(0.05, 0.16, r(2)) * Math.sqrt(r(3)), ps = r(4) * TAU, ex = Math.max(0, s - D), s2 = Math.min(s, D) + ex * 0.15;
        const lat = s2 * th + 0.012 + ex * mix(0.9, 1.5, r(5)), ca = Math.cos(ps), sa = Math.sin(ps);
        let x = pz.x + d.x * s2 + (e1.x * ca + e2.x * sa) * lat, y = pz.y + d.y * s2 + (e1.y * ca + e2.y * sa) * lat - 0.25 * a * a, z = pz.z + d.z * s2 + (e1.z * ca + e2.z * sa) * lat;
        const rad = (0.04 + 0.12 * s2 + 0.3 * ex) * mix(0.8, 1.2, r(6));
        y = Math.max(y, SUELO + 0.4 * rad);
        const A = kP * 0.55 * sm(0, 0.02, a) * sm(0.15, 0.6, s2) * (1 - sm(0.05, 0.5, ex)) * (1 - sm(0.8, 1, a / L));
        const al = 0.86 * mix(0.95, 1.05, r(7));
        puff(x, y, z, rad, A, al * 0.96, al * 0.94, al * 0.84, 0.2, r(8) * TAU, Math.floor(r(9) * 4), e1.x * ca + e2.x * sa, 0.3, e1.z * ca + e2.z * sa, r(10), r(11));
      }
      // la nube: cada puff nace una vez entre t0 y t1 y vive 3,5–7 s
      const Dur = Math.max(0.05, t1 - t0), kN = typeof PO.k === 'function' ? null : 1;
      for (let i = 0; i < NPN; i++) {
        const q = (i * 0.6180339887 + rnd(seed * 7.7)) % 1, tb = t0 + q * Dur, a = t - tb;
        if (a < 0) continue;
        const r = j => rnd(i * 9.13 + j * 4.71 + seed * 2.9), L = mix(3.5, 7.0, r(1));
        if (a > L) continue;
        const kb = kN ?? cl(PO.k(tb));
        const ang = r(2) * TAU, Rin = mix(0.2, 0.95, Math.sqrt(r(3))), rad = Rin * (1 - Math.exp(-a / 0.5)), fwd = mix(0.05, 0.6, r(4)) * (1 - Math.exp(-a / 0.5));
        const rise = mix(0.08, 0.95, r(5) * r(5)) * (1 - Math.exp(-a / 0.7)) - 0.035 * a, dr = gv(a, 1.0) * 0.8;
        const hx = Math.cos(ang) * rad + dhx * fwd, hz = Math.sin(ang) * rad + dhz * fwd;
        const R2 = mix(0.14, 0.26, r(6)) + 0.32 * rad + 0.045 * a;
        const x = cImp.x + hx + Wx * dr, y = Math.max(cImp.y + rise, SUELO + 0.32 * R2), z = cImp.z + hz + Wz * dr;
        const A = kb * 0.58 * sm(0, 0.2, a) * (1 - sm(0.3, 1, a / L)) * mix(1, 0.55, rad / Rin);
        const al = 0.84 * mix(0.95, 1.05, r(7));
        puff(x, y, z, R2, A, al * 0.97, al * 0.95, al * 0.87, 0.3 + 0.3 * sm(1, 5, a), r(8) * TAU + 0.1 * a * (r(9) - 0.5), Math.floor(r(10) * 4), hx, 0.4, hz, r(11), r(12));
      }
    }
    // 3 · VAPOR donde el agua toca la batería caliente: blanco, sube deprisa, se abre y se evapora
    for (let i = 0; i < NV; i++) {
      const L = mix(1.6, 3.0, rnd(i * 3.71 + seed * 2.2)), tt = t + rnd(i * 5.13 + seed * 0.7) * L, cyc = Math.floor(tt / L), a = tt - cyc * L, tb = t - a;
      const eb = Eb(tb), vp = eb.vapor; if (!vp) continue;
      const kv = cl(num(vp.k, tb, 1)); if (kv < 0.01) continue;
      const p = vp.p || (eb.agua && eb.agua.p1) || (eb.llamas && eb.llamas.p) || P0; if (!p) continue;
      const r = j => rnd(i * 17.77 + cyc * 41.3 + j * 2.71 + seed * 0.53);
      const sx = p.x + eje.x * (r(1) - 0.5) * 0.5 + per.x * (r(2) - 0.5) * 0.16, sz = p.z + eje.z * (r(1) - 0.5) * 0.5 + per.z * (r(2) - 0.5) * 0.16;
      const z = 1.9 * (Math.pow(a + 0.06, 0.7) - 0.1393) * mix(0.75, 1.25, r(3)) * mix(0.7, 1, kv);
      const Rz = 0.07 + 0.3 * z + 0.08 * a, fus = Math.exp(-z / 0.8), dr = gv(a, 0.6);
      const psi = r(4) * TAU + 0.8 * a * (r(5) - 0.5), rho = Math.sqrt(r(6)) * 0.7;
      const ox = Math.cos(psi) * rho * Rz + 0.12 * Rz * Math.sin(2.3 * a + 6 * r(7)), oz = Math.sin(psi) * rho * Rz + 0.12 * Rz * Math.cos(1.9 * a + 5 * r(8));
      const x = p.x + (sx - p.x) * fus + Wx * dr + ox, y = p.y + 0.02 + z, zz = p.z + (sz - p.z) * fus + Wz * dr + oz;
      const rad = (0.05 + 0.85 * Rz) * mix(0.8, 1.2, r(9)) * mix(0.5, 1, sm(0, 0.25, a));
      const A = kv * 0.85 * sm(0, 0.06, a) * (1 - sm(0.25, 1, a / L)) * mix(1, 0.6, sm(0.5, 2.5, z));
      const al = 0.95 * mix(0.97, 1.03, r(10));
      puff(x, y, zz, rad, A, al, al, al * 0.995, 0.35 + 0.35 * sm(0.3, 2, z), r(11) * TAU + (r(12) - 0.5) * a, Math.floor(r(13) * 4), ox, Rz * 0.6, oz, r(14), r(15));
    }
    // 4 · CHORRO DE AGUA: parábola de p0 a p1 (cinta + gotas + salpicadura + rocío), suelo mojado
    const AG = E.agua || null, kA = AG && AG.p0 && AG.p1 ? cl(num(AG.k, t, 1)) : 0;
    let ng = 0;
    const gota = (x0, y0, z0, x1, y1, z1, w, A) => { if (A < 0.01) return; gotas.A.iA.set([x0, y0, z0, w], ng * 4); gotas.A.iB.set([x1, y1, z1, 0], ng * 4); gotas.A.iC.set([0.84, 0.88, 0.92, A], ng * 4); ng++; };
    let wetC = null, ahx = 1, ahz = 0;
    if (AG && AG.p0 && AG.p1) {
      const p0 = AG.p0, p1 = AG.p1, vA = AG.v ?? 10, dist = p0.distanceTo(p1), Tv = Math.max(0.05, dist / vA);
      // la lanza no está quieta: el blanco se mueve unos centímetros
      const tx = p1.x + 0.025 * Math.sin(TAU * 0.9 * t + 1.3) + 0.012 * Math.sin(TAU * 2.3 * t), tz = p1.z + 0.025 * Math.sin(TAU * 0.7 * t + 0.4) + 0.012 * Math.cos(TAU * 1.9 * t);
      const vx = (tx - p0.x) / Tv, vy = (p1.y - p0.y) / Tv + 0.5 * GRAV * Tv, vz = (tz - p0.z) / Tv, vm = Math.hypot(vx, vy, vz);
      const hl = Math.hypot(vx, vz); if (hl > 1e-4) { ahx = vx / hl; ahz = vz / hl; }
      wetC = V(p1.x, SUELO, p1.z);
      uA.uP0.value.copy(p0); uA.uVel.value.set(vx, vy, vz); uA.uTv.value = Tv; uA.uVm.value = vm; uA.uK.value = kA; uA.uT.value = t;
      uA.uW0.value = AG.ancho0 ?? 0.018; uA.uW1.value = AG.ancho1 ?? 0.065;
      agua.visible = kA > 0.002;
      if (kA > 0.002) {
        const e1 = V(-ahz, 0, ahx), ve = V(vx, vy, vz).normalize(), e2 = V().crossVectors(e1, ve).normalize();
        // gotas que se sueltan del chorro al romperse (antes de llegar no se pintan)
        for (let i = 0; i < NGD; i++) {
          const L = Tv * mix(1.0, 1.15, rnd(i * 1.37 + seed * 5.5)), tt = t + rnd(i * 3.91 + seed * 2.1) * L, cyc = Math.floor(tt / L), a = tt - cyc * L;
          const r = j => rnd(i * 11.3 + cyc * 29.1 + j * 3.3 + seed * 0.77);
          const ab = Tv * mix(0.5, 0.9, r(1)); if (a < ab || a > Tv * mix(0.94, 1.03, r(2))) continue;
          const sp = mix(0.2, 1.0, r(3)) * (a - ab) + 0.012, ps = r(4) * TAU, ca = Math.cos(ps), sa = Math.sin(ps);
          const ox = (e1.x * ca + e2.x * sa) * sp, oy = (e1.y * ca + e2.y * sa) * sp, oz = (e1.z * ca + e2.z * sa) * sp;
          const x = p0.x + vx * a + ox, y = p0.y + vy * a - 0.5 * GRAV * a * a + oy, z = p0.z + vz * a + oz;
          const dt = 1 / 300, x0 = x - vx * dt, y0 = y - (vy - GRAV * a) * dt, z0 = z - vz * dt;
          gota(x0, y0, z0, x, y, z, mix(0.0015, 0.0028, r(5)), kA * mix(0.25, 0.55, r(6)) * sm(ab, ab + 0.03, a));
        }
        // salpicadura en el blanco: gotas que rebotan hacia arriba y hacia delante
        for (let i = 0; i < NGS; i++) {
          const L = mix(0.22, 0.6, rnd(i * 2.17 + seed * 4.4)), tt = t + rnd(i * 5.03 + seed * 1.7) * L, cyc = Math.floor(tt / L), a = tt - cyc * L;
          const r = j => rnd(i * 7.9 + cyc * 33.3 + j * 2.9 + seed * 0.29);
          const ps = r(1) * TAU, up = mix(0.35, 1.0, r(2)), sp = mix(1.2, 4.2, r(3));
          const dx = ahx * 0.75 + Math.cos(ps) * 0.8, dz = ahz * 0.75 + Math.sin(ps) * 0.8;
          const x0 = p1.x + Math.cos(ps) * 0.05 * r(4), z0 = p1.z + Math.sin(ps) * 0.05 * r(4), y0 = p1.y + 0.01;
          bal(pj, x0, y0, z0, dx * sp * 0.7, up * sp, dz * sp * 0.7, a, 2.5, GRAV);
          if (pj.y < SUELO) continue;
          const dt = 1 / 120;
          gota(pj.x - pj.vx * dt, pj.y - pj.vy * dt, pj.z - pj.vz * dt, pj.x, pj.y, pj.z, mix(0.0015, 0.003, r(5)), kA * mix(0.3, 0.65, r(6)) * (1 - sm(0.7, 1, a / L)));
        }
        // rocío blanco en el blanco (puffs pequeños)
        for (let i = 0; i < NM; i++) {
          const L = mix(0.6, 1.3, rnd(i * 4.41 + seed * 3.9)), tt = t + rnd(i * 2.63 + seed * 0.3) * L, cyc = Math.floor(tt / L), a = tt - cyc * L;
          const r = j => rnd(i * 5.53 + cyc * 19.7 + j * 6.1 + seed * 0.43);
          const ps = r(1) * TAU, go = 0.9 * (1 - Math.exp(-a / 0.3)) * mix(0.4, 1.2, r(2)), dr = gv(a, 0.8);
          const x = p1.x + ahx * go + Math.cos(ps) * 0.12 * r(3) + Wx * dr, y = p1.y + 0.05 + 0.35 * a, z = p1.z + ahz * go + Math.sin(ps) * 0.12 * r(3) + Wz * dr;
          puff(x, y, z, 0.07 + 0.28 * a, kA * 0.3 * sm(0, 0.06, a) * (1 - sm(0.3, 1, a / L)), 0.88, 0.89, 0.9, 0.6, r(4) * TAU, Math.floor(r(5) * 4), Math.cos(ps), 0.5, Math.sin(ps), r(6), r(7));
        }
      }
    } else agua.visible = false;

    // ---- puffs: límite de tamaño en pantalla (los muy grandes y cercanos: menos y más transparentes; ahorra relleno)
    act.length = 0; for (let i = 0; i < n; i++) act.push(i);
    if (cam && cam.isPerspectiveCamera) {
      const Kp = (renderer ? _sz.y : 1920) / (2 * Math.tan(cam.fov * Math.PI / 360)), RMAX = (opts.rmax ?? 118) * (renderer ? _sz.y / 1920 : 1);
      let m = 0;
      for (const i of act) {
        const dx = sP[i * 3] - camL.x, dy = sP[i * 3 + 1] - camL.y, dz = sP[i * 3 + 2] - camL.z, rpx = sR[i] * Kp / Math.max(0.3, Math.sqrt(dx * dx + dy * dy + dz * dz));
        if (rpx > RMAX) { const p = Math.max(0.22, RMAX / rpx), w = sm(0, 0.12, p - sKe[i]); if (w <= 0) continue; sA[i] = w * (1 - Math.pow(1 - Math.min(0.97, sA[i]), 1 / p)); }
        act[m++] = i;
      }
      act.length = m;
    }
    // sombra propia: profundidad óptica hacia el sol y hacia arriba entre los puffs; oclusión por vecinos (de fuego_obj.js)
    tmp.copy(sunW).applyQuaternion(qInv);
    const sx_ = tmp.x, sy_ = tmp.y, sz_ = tmp.z, na = act.length;
    for (let ii = 0; ii < na; ii++) {
      const i = act[ii], px = sP[i * 3], py = sP[i * 3 + 1], pz = sP[i * 3 + 2], ri = sR[i];
      let ts = 0, tu = 0, oc = 0;
      for (let jj = 0; jj < na; jj++) {
        if (jj === ii) continue;
        const j = act[jj], dx = sP[j * 3] - px, dy = sP[j * 3 + 1] - py, dz = sP[j * 3 + 2] - pz, rj = sR[j], r2 = rj * rj, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 64) continue;
        const den = sA[j] * 1.9 / (2 * rj);
        let s = dx * sx_ + dy * sy_ + dz * sz_, p2 = d2 - s * s;
        if (p2 < r2 && s > -rj) { const hh = Math.sqrt(r2 - p2); ts += den * Math.max(0, s + hh - Math.max(0, s - hh)) * (1 - p2 / r2); }
        s = dy; p2 = d2 - s * s;
        if (p2 < r2 && s > -rj) { const hh = Math.sqrt(r2 - p2); tu += den * Math.max(0, s + hh - Math.max(0, s - hh)) * (1 - p2 / r2); }
        const rr = 0.85 * (ri + rj); if (d2 < rr * rr) oc += sA[j] * (1 - Math.sqrt(d2) / rr);
      }
      sVis[i] = Math.exp(-ts); sSky[i] = mix(0.4, 1, Math.exp(-0.55 * tu)); sAO[i] = 1 / (1 + 0.1 * oc);
    }
    // orden de atrás adelante y reparto: detrás del fuego / delante
    for (const i of act) sD[i] = dep(sP[i * 3], sP[i * 3 + 1], sP[i * 3 + 2]);
    act.sort((a, b) => sD[b] - sD[a]);
    let nA = 0, nD = 0;
    for (const i of act) {
      const H = sD[i] > dF ? pufAtras : pufDelante, k = H === pufAtras ? nA++ : nD++;
      const px = sP[i * 3], py = sP[i * 3 + 1], pz = sP[i * 3 + 2];
      H.A.iPos.set([px, py, pz, sR[i]], k * 4);
      H.A.iLuz.set([sVis[i], sSky[i], sAO[i], sA[i]], k * 4);
      H.A.iVar.set([Math.cos(sAng[i]), Math.sin(sAng[i]), sCel[i], 0], k * 4);
      let fI = 0, bx = 0, by = 1, bz = 0, bI = 0;
      for (const Lz of LUZ) { if (Lz.intensity <= 0) continue; const fx = Lz.position.x - px, fy = Lz.position.y - py, fz = Lz.position.z - pz, d2 = fx * fx + fy * fy + fz * fz, I = Lz.intensity / Math.max(d2, 0.35); fI += I; if (I > bI) { bI = I; const dl = Math.sqrt(d2) || 1; bx = fx / dl; by = fy / dl; bz = fz / dl; } }
      H.A.iFue.set([bx, by, bz, Math.min(1.2 * sunI, fI) * Math.pow(sVis[i], 0.3)], k * 4);
      H.A.iNor.set([sN[i * 3], sN[i * 3 + 1], sN[i * 3 + 2], sSem[i]], k * 4);
      H.A.iCol.set([sCol[i * 4], sCol[i * 4 + 1], sCol[i * 4 + 2], sCol[i * 4 + 3]], k * 4);
    }
    upd(pufAtras, nA); upd(pufDelante, nD); pufAtras.m.visible = nA > 0; pufDelante.m.visible = nD > 0;
    if (sol) uH.uSunC.value.set(sol.color.r, sol.color.g, sol.color.b).multiplyScalar(sol.intensity);
    uH.uSunW.value.copy(sunW); uH.uT.value = t;
    if (env && scene) { _e.copy(scene.environmentRotation); _e.x *= -1; _e.y *= -1; _e.z *= -1; uH.uEnvRot.value.setFromMatrix4(_m4.makeRotationFromEuler(_e)); uH.uEnvInt.value = scene.environmentIntensity ?? 1; }
    uP.uEnvRot.value.copy(uH.uEnvRot.value); uP.uEnvInt.value = uH.uEnvInt.value; uP.uSunC.value.copy(uH.uSunC.value);
    uA.uEnvRot.value.copy(uH.uEnvRot.value); uA.uEnvInt.value = uH.uEnvInt.value; uA.uSunW.value.copy(sunW); uA.uSunC.value.copy(uH.uSunC.value); uA.uCamL.value.copy(camL); uA.uCamW.value.copy(camW);

    // ---- CHISPAS: de los chorros (sostenidas), del estallido (de golpe) y de la plataforma
    let ns = 0;
    const chispa = (o, dt, w, T, A) => {
      if (A < 0.01) return;
      colChispa(T, cc);
      chispas.A.iA.set([o.x - o.vx * dt, o.y - o.vy * dt, o.z - o.vz * dt, w], ns * 4); chispas.A.iB.set([o.x, o.y, o.z, 0], ns * 4); chispas.A.iC.set([cc[0], cc[1], cc[2], A], ns * 4); ns++;
    };
    const dtS = 1 / 120;
    for (const J of jets) {
      const { c, d, j } = J, e1 = V().crossVectors(d, UP); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = V().crossVectors(e1, d).normalize();
      // sostenidas: salen dentro del dardo, deprisa, en un cono de ±20°
      for (let i = 0; i < NSJ; i++) {
        const L = mix(0.3, 0.95, rnd(i * 2.71 + j * 13.1 + seed * 1.1)), tt = t + rnd(i * 4.47 + j * 7.3 + seed * 0.3) * L, cyc = Math.floor(tt / L), a = tt - cyc * L, tb = t - a;
        if (tb < (c.t0 ?? -1e9)) continue;
        const r = q => rnd(i * 15.1 + j * 51.7 + cyc * 23.3 + q * 3.7 + seed * 0.19);
        const kb = cl(num(c.k, tb, 1)); if (kb < 0.05) continue;
        const a1 = (r(1) - 0.5) * 0.7, a2 = (r(2) - 0.5) * 0.7, sp = mix(3, 10, r(3)) * mix(0.6, 1, kb);
        const dx = d.x + e1.x * a1 + e2.x * a2, dy = d.y + e1.y * a1 + e2.y * a2 + 0.12, dz = d.z + e1.z * a1 + e2.z * a2, dl = Math.hypot(dx, dy, dz);
        const s0 = r(4) * 0.3 * J.Lj;
        const hit = balSuelo(pj, c.p.x + d.x * s0, c.p.y + d.y * s0, c.p.z + d.z * s0, dx / dl * sp, dy / dl * sp, dz / dl * sp, a, mix(0.25, 0.8, r(5)), GRAV);
        chispa(pj, dtS, mix(0.0012, 0.0028, r(6)), 1 - a / L * mix(0.55, 0.95, r(7)), sm(0, 0.015, a) * (1 - sm(0.7, 1, a / L)) * mix(0.55, 1, r(8)) * (hit >= 0 ? 1 - sm(0.05, 0.3, hit) : 1));
      }
      // estallido: una ducha de chispas en todas direcciones (más hacia delante) al encenderse
      if (J.a < 1.6) for (let i = 0; i < NSB; i++) {
        const r = q => rnd(i * 19.3 + j * 37.1 + q * 4.9 + seed * 0.83 + (c.t0 ?? 0) * 0.137);
        const a = J.a - r(0) * 0.05, L = mix(0.4, 1.4, r(1)); if (a < 0 || a > L) continue;
        let ux = r(2) * 2 - 1, uy = r(3) * 2 - 1, uz = r(4) * 2 - 1; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
        const dx = d.x * 0.85 + ux * 0.9, dy = d.y * 0.85 + uy * 0.9 + 0.35, dz = d.z * 0.85 + uz * 0.9, dl = Math.hypot(dx, dy, dz), sp = mix(2.5, 11, r(5) * r(5)) * mix(0.7, 1, J.kj);
        const hit = balSuelo(pj, c.p.x, c.p.y, c.p.z, dx / dl * sp, dy / dl * sp, dz / dl * sp, a, mix(0.3, 0.9, r(6)), GRAV);
        chispa(pj, dtS, mix(0.0014, 0.003, r(7)), 1 - a / L * mix(0.5, 0.9, r(8)), sm(0, 0.01, a) * (1 - sm(0.65, 1, a / L)) * (hit >= 0 ? 1 - sm(0.05, 0.3, hit) : 1));
      }
    }
    // de la plataforma (estado.chispas)
    if (P0) for (let i = 0; i < NSD; i++) {
      const L = mix(0.5, 1.3, rnd(i * 3.17 + seed * 2.3)), tt = t + rnd(i * 1.93 + seed * 4.1) * L, cyc = Math.floor(tt / L), a = tt - cyc * L, tb = t - a;
      const kc = cl(num(Eb(tb).chispas, tb, 0)); if (kc < 0.01) continue;
      if (rnd(i * 0.731 + cyc * 3.3 + seed) > kc) continue;
      const r = q => rnd(i * 23.7 + cyc * 13.9 + q * 2.3 + seed * 0.57);
      const u = (r(1) - 0.5) * 0.55, v = (r(2) - 0.5) * 0.18, sp = mix(1.5, 4.5, r(3)), ps = r(4) * TAU, lat = mix(0.1, 0.55, r(5));
      const x0 = P0.x + eje.x * u + per.x * v, z0 = P0.z + eje.z * u + per.z * v;
      const hit = balSuelo(pj, x0, P0.y + 0.03, z0, Math.cos(ps) * lat * sp, sp, Math.sin(ps) * lat * sp, a, mix(0.4, 1.1, r(6)), GRAV);
      chispa(pj, dtS, mix(0.0012, 0.0024, r(7)), 1 - a / L * mix(0.6, 1, r(8)), sm(0, 0.02, a) * (1 - sm(0.6, 1, a / L)) * mix(0.5, 1, r(9)) * (hit >= 0 ? 1 - sm(0.05, 0.3, hit) : 1));
    }
    upd(chispas, ns); chispas.m.visible = ns > 0;
    upd(gotas, ng); gotas.m.visible = ng > 0;

    // ---- MANCHAS DEL SUELO
    const kPs = PO ? cl(num(PO.suelo, t, 0)) : 0;
    if (kPs > 0.002 && (cImp || P0)) {
      const c = cImp || P0;
      manPolvo.visible = true; manPolvo.material.opacity = kPs;
      manPolvo.position.set(c.x + dhx * 0.15, SUELO + 0.002, c.z + dhz * 0.15); manPolvo.rotation.set(0, Math.atan2(-dhz, dhx), 0); manPolvo.scale.set(2.3, 1, 1.7);
    } else manPolvo.visible = false;
    const kMo = AG ? cl(num(AG.mojado, t, 0)) : 0;
    if (kMo > 0.002 && (wetC || P0)) {
      const c = wetC || V(P0.x, SUELO, P0.z);
      manMojado.visible = true; manMojado.material.opacity = 0.85 * kMo;
      manMojado.position.set(c.x + ahx * 0.2, SUELO + 0.003, c.z + ahz * 0.2); manMojado.rotation.set(0, Math.atan2(-ahz, ahx), 0); manMojado.scale.set(2.1 * mix(0.6, 1, kMo), 1, 1.6 * mix(0.6, 1, kMo));
    } else manMojado.visible = false;
    return out;
  }
  set(0, null, {});
  return out;
}
