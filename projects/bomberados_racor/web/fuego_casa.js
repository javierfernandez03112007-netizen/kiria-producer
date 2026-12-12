// FUEGO Y HUMO DEL CHALET («¿Y si dentro está tu perro?», Bomberados). three.js r170, de día, SIN postproceso (ni bloom, ni
// desenfoque, ni estelas). Base: projects/bomberados_rautek/web/fuego_obj.js (llamas de ruido 3D que evoluciona, humo de puffs
// calculado en la CPU e iluminado como un volumen, pavesas, luces que parpadean), adaptado a los huecos de una fachada:
//  · 'llamas': lenguas que salen por la mitad de arriba del hueco, se doblan hacia la pared y suben lamiéndola; llamas dentro
//    de la habitación; humo negro a borbotones que sube pegado a la fachada, rodea el alero y se junta con el de los otros
//    huecos en UNA columna sobre el tejado (15–25 m, se abre, se aclara y se inclina con el viento); hollín sobre el hueco;
//    luz naranja fuera (fachada, jardín, acera) y dentro (paredes de la habitación).
//  · 'humo': humo gris muy oscuro por la mitad de arriba; la habitación llena de humo con un resplandor débil.
//  · 'tras_cristal': humo gris que se mueve detrás del cristal (0,2–1 m) y un hilo de humo oscuro por arriba del marco.
//  · 'puerta': humo por encima del plano neutro (≈ 1 m) y el pasillo con una capa espesa (techo → 1 m del suelo) que va hacia
//    la puerta, con un resplandor naranja al fondo que parpadea.
// El humo de DENTRO (habitaciones y pasillo) es un volumen de verdad: se calcula con rayos (ruido 3D que avanza con el flujo)
// en un pase aparte a menor resolución, dentro de set(), y se compone en la escena con una caja que respeta la profundidad.
// TODO es función de t (s): sin estado entre fotogramas y sin Math.random (los fotogramas se pintan desordenados).
//
//   import { makeFuegoCasa } from './fuego_casa.js';
//   const F = makeFuegoCasa(R, { scene, renderer, huecos, viento: V(1.2, 0, -0.8), seed: 1, humo: 1 });   // F.G ya va en scene
//   cada fotograma, con la cámara ya puesta y ANTES de renderer.render: F.set(t, cam, { k: 1 });
//
// huecos: [{ nombre, centro: Vector3 (mundo, en el plano de la fachada), normal (hacia fuera, horizontal), w, h, tipo,
//            opcionales: suelo (y del suelo de la habitación), techo (altura libre, 2,6), fondo (m), ancho (m) }]
// opts: tejado { alero: 6.2, cumbrera: 8.5, vuelo: 0.45 } y planta { x0: -5, x1: 5, z0: -9, z1: 0 } (el humo pasa por encima
//       del tejado), luces (true), lucesDentro (true), hollin (true), resVol (0.5: resolución del humo de dentro), k (1).
// set(t, cam, { k, viento }): k ∈ [0, 1] o una función k(t) (el humo que ya salió conserva el color y la fuerza con que salió).
// Devuelve { G, set, luces, columnaLocal (lo alto de la columna de humo; cambia con el viento), huecos }.
// ORDEN DE PINTADO: el humo de dentro −5 (antes que el cristal del chalet, que debe ser transparente con renderOrder ≥ 0),
// hollín 1, humo de fuera 21 / 23 (detrás / delante de las llamas), llamas 22, pavesas 24.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, UP = V(0, 1, 0);
const gv = (a, tau) => a - tau * (1 - Math.exp(-a / tau));      // camino recorrido arrancando desde parado (viento)

// ------------------------------------------------------------------ RUIDO 3D que se repite (64³, dos canales) — de fuego_obj.js
let _ru3 = null, _ru3d = null, _ru2 = null;
function ruido2D() {      // 64² RGBA, se repite: cortes z = 0 y z = 32 del ruido 3D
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

// ------------------------------------------------------------------ HOLLÍN sobre los huecos (negro en el dintel, sube en
// chorretones y se aclara; bordes irregulares)
let _hol = null;
function texHollin() {
  if (_hol) return _hol;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const cx = cv.getContext('2d'), im = cx.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = (i + 0.5) / S, v = 1 - (j + 0.5) / S;                        // v = 0 abajo (el dintel)
    const n = fbm2(u * 7, v * 5, 61), st = fbm2(u * 22, v * 2.2, 67);     // manchas y chorretones verticales
    const ancho = 0.3 + 0.22 * v + 0.12 * (n - 0.5);
    const lado = 1 - sm(ancho * 0.55, ancho, Math.abs(u - 0.5));
    const alto = 1 - sm(0.08, 0.95, v + 0.35 * (n - 0.5) - 0.25 * (st - 0.5));
    const a = cl(lado * alto * (0.75 + 0.5 * st) * (0.8 + 0.4 * n));
    const g = mix(0.018, 0.07, n * (1 - a));
    const q = (j * S + i) * 4;
    im.data[q] = Math.round(Math.pow(g * 1.05, 1 / 2.2) * 255); im.data[q + 1] = Math.round(Math.pow(g, 1 / 2.2) * 255); im.data[q + 2] = Math.round(Math.pow(g * 0.92, 1 / 2.2) * 255);
    im.data[q + 3] = Math.round(a * 255);
  }
  cx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return (_hol = t);
}

// ------------------------------------------------------------------ SHADERS
// Llamas: láminas que miran a la cámara girando alrededor de su eje, que sale del hueco y se dobla (iBend) hacia la pared y
// hacia arriba. Forma de ruido 3D que sube y evoluciona; color en espacio de pantalla (sin mapa de tonos: núcleo amarillo
// casi blanco sin quemarse) y mezcla «emisión + tapa lo de detrás» (no se lava a blanco como la aditiva).
const LV = /* glsl */`
attribute vec3 iBase, iAxis, iBend; attribute vec4 iDim;
uniform vec3 uCamL, uBend;
varying vec2 vXY; varying vec4 vDim;
void main() {
  float h = iDim.x, w = iDim.y, y = position.y + 0.5;
  float ys = y * 1.16 - 0.16, yp = max(ys, 0.0);
  vec3 be = iBend + uBend;
  vec3 sp = iBase + iAxis * ys * h + be * yp * yp * h;
  vec3 tg = normalize(iAxis + be * 2.0 * yp);
  vec3 rt = cross(tg, uCamL - sp); float lr = length(rt); rt = lr > 1e-5 ? rt / lr : vec3(1.0, 0.0, 0.0);
  float hw = w * 2.5;
  vec3 p = sp + rt * position.x * 2.0 * hw;
  vXY = vec2(position.x * 2.0 * hw, ys * h); vDim = iDim;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const LF = /* glsl */`
uniform sampler3D tRu; uniform float uT;
varying vec2 vXY; varying vec4 vDim;
void main() {
  float h = vDim.x, w = vDim.y, s = fract(vDim.z), I = vDim.w, fb = vDim.z > 1.5 ? 0.28 : 0.0;
  float y = vXY.y / h, yy = clamp(y, 0.0, 1.0), x = vXY.x;
  float sc = 1.0 / (0.15 + 0.2 * h);
  float sp = 1.2 + 1.7 * sqrt(h);
  float adv = uT * sp * sc * 0.62;
  vec3 q = vec3(x * sc * 1.3 + s * 5.3, vXY.y * sc * 0.62, uT * 0.5 + s * 9.7);
  vec2 n1 = texture(tRu, (q - vec3(0.0, adv, 0.0)) * 0.5).rg;
  vec2 n2 = texture(tRu, q * 1.45 + vec3((n1 - 0.5) * 0.6, 0.23 * uT) - vec3(0.0, adv * 0.75, 0.0)).rg;
  float n3 = texture(tRu, q * 3.3 + vec3(0.37, -adv * 1.1, 0.31 * uT)).r;
  float cx = (n1.r - 0.5) * 2.0 * w * pow(yy, 1.15);
  float hw = w * (1.0 - 0.8 * pow(yy, 0.75)) + 0.006;
  float e = abs(x - cx) / hw;
  float v = (1.0 - e) * (1.0 - 0.8 * yy) + (n2.r - 0.5) * (0.42 + 1.25 * yy) + (n3 - 0.5) * (0.22 + 0.3 * yy) + (n1.g - 0.5) * 0.5 * yy;
  v -= smoothstep(0.5, 1.05, yy + (n2.g - 0.5) * 0.5) * 0.7;
  v *= smoothstep(-0.15, 0.0, y);
  float m = smoothstep(-0.03, 0.09, v) * I * (fb > 0.0 ? smoothstep(-0.04, fb, y) : 1.0);
  if (m < 0.008) discard;
  float gl = smoothstep(0.0, 0.55, v) * (1.0 - 0.4 * yy);
  vec3 c = mix(vec3(0.78, 0.19, 0.025), vec3(1.0, 0.44, 0.07), smoothstep(0.0, 0.3, gl));
  c = mix(c, vec3(1.0, 0.65, 0.21), smoothstep(0.3, 0.68, gl));
  c = mix(c, vec3(1.0, 0.8, 0.46), smoothstep(0.72, 1.0, gl));
  float a = m * mix(0.4, 0.95, smoothstep(0.0, 0.5, gl));
  gl_FragColor = vec4(c * a, a);
}`;
// Humo de fuera: sprites con el atlas; luz del sol (con la sombra propia, calculada en la CPU), del cielo (HDRI) y del fuego.
const HV = /* glsl */`
attribute vec4 iPos, iLuz, iVar, iFue, iNor;
uniform mat3 uEnvRot; uniform float uEnvInt; uniform vec3 uAmbU, uAmbD;
varying vec2 vQ, vC; varying vec2 vRot; varying vec4 vLuz; varying float vAlb; varying vec3 vAmbU, vAmbD; varying vec4 vFue; varying vec3 vNc; varying float vSem;
#include <common>
#ifdef ENVMAP_TYPE_CUBE_UV
uniform sampler2D envMap;
#include <cube_uv_reflection_fragment>
#endif
void main() {
  vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
  float r = iPos.w, dc = -mv.z;
  mv.xyz += normalize(-mv.xyz) * min(r * 0.45, max(0.0, dc - 0.4) * 0.4);   // hacia la cámara: que no se corte con la pared
  vec2 q = position.xy * 2.0 * r;
  mv.xy += vec2(iVar.x * q.x - iVar.y * q.y, iVar.y * q.x + iVar.x * q.y);
  gl_Position = projectionMatrix * mv;
  float cel = iVar.z;
  vQ = position.xy; vC = vec2(mod(cel, 2.0), floor(cel * 0.5 + 0.01)) * 0.5;
  vRot = iVar.xy; vLuz = iLuz; vAlb = iVar.w;
  vLuz.w *= smoothstep(1.1, 2.8, dc / r);
  #ifdef ENVMAP_TYPE_CUBE_UV
  vAmbU = textureCubeUV(envMap, uEnvRot * vec3(0.0, 1.0, 0.0), 1.0).rgb * uEnvInt;
  vAmbD = textureCubeUV(envMap, uEnvRot * vec3(0.0, -1.0, 0.0), 1.0).rgb * uEnvInt;
  #else
  vAmbU = uAmbU; vAmbD = uAmbD;
  #endif
  vFue = vec4(normalize(mat3(modelMatrix) * iFue.xyz), iFue.w);
  vNc = normalize(mat3(modelMatrix) * iNor.xyz); vSem = iNor.w;
}`;
const HF = /* glsl */`
uniform sampler2D tPuf, tN2; uniform float uT; uniform vec3 uSunW, uSunC, uFueC;
varying vec2 vQ, vC; varying vec2 vRot; varying vec4 vLuz; varying float vAlb; varying vec3 vAmbU, vAmbD; varying vec4 vFue; varying vec3 vNc; varying float vSem;
#include <common>
void main() {
  vec4 nz = texture2D(tN2, vQ * 0.42 + vec2(vSem * 7.13, vSem * 3.71) + vec2(0.011, 0.017) * uT);
  vec2 ql = clamp(vQ + (nz.rg - 0.5) * 0.3, -0.5, 0.5);
  vec4 tx = texture2D(tPuf, (ql + 0.5) * 0.5 + vC);
  float a = smoothstep(0.02, 0.95, tx.a * 1.15 - 0.3 * (nz.b - 0.5) - 0.05) * mix(0.78, 1.0, nz.a) * vLuz.w * (1.0 - smoothstep(0.4, 0.5, max(abs(vQ.x), abs(vQ.y))));
  if (a < 0.004) discard;
  vec2 nt = tx.rg * 2.0 - 1.0;
  vec3 nv = vec3(vRot.x * nt.x - vRot.y * nt.y, vRot.y * nt.x + vRot.x * nt.y, sqrt(max(0.0, 1.0 - dot(nt, nt))));
  vec3 nw = normalize(normalize((vec4(nv, 0.0) * viewMatrix).xyz) + vNc * 0.9);
  float ndl = dot(nw, uSunW);
  float dif = clamp((ndl + 0.15) / 1.15, 0.0, 1.0) * mix(1.0, 0.65, tx.b * (1.0 - clamp(ndl, 0.0, 1.0)));
  vec3 amb = mix(vAmbD, vAmbU * vLuz.y, nw.y * 0.5 + 0.5) * vLuz.z;
  vec3 fue = uFueC * vFue.w * clamp(dot(nw, vFue.xyz) * 0.6 + 0.4, 0.0, 1.0);
  vec3 alb = vAlb * vec3(0.97, 0.96, 0.95);
  gl_FragColor = vec4(alb * (uSunC * dif * vLuz.x + fue) * RECIPROCAL_PI + alb * amb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Pavesas: puntitos redondos (como mínimo 1 píxel), color de brasa que se enfría
const PV = /* glsl */`
attribute vec4 iPos; attribute vec2 iCol;
uniform float uResY;
varying vec2 vQ; varying vec2 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
  float dc = max(0.05, -mv.z), rpx = iPos.w * projectionMatrix[1][1] / dc * uResY * 0.5, k = max(1.0, 1.1 / max(rpx, 1e-4));
  mv.xy += position.xy * 2.0 * iPos.w * k;
  gl_Position = projectionMatrix * mv;
  vQ = position.xy * 2.0; vC = vec2(iCol.x, iCol.y / (k * k));
}`;
const PF = /* glsl */`
varying vec2 vQ; varying vec2 vC;
void main() {
  float d = length(vQ), a = (1.0 - smoothstep(0.35, 1.0, d)) * vC.y;
  if (a < 0.01) discard;
  vec3 c = mix(vec3(1.0, 0.86, 0.52), vec3(0.92, 0.3, 0.05), vC.x);
  gl_FragColor = vec4(c * a, a);
}`;
// HUMO DE DENTRO (volumen): la caja (marco local: x a lo largo de la fachada, y arriba, z hacia fuera) se recorre con rayos
// desde la cámara; densidad = capa que baja del techo (borde ondulado) × ruido 3D que avanza con el flujo; luz = resplandor
// del fuego (atenuado por el humo de por medio), luz de día que entra por el hueco y algo de ambiente. Se pinta en un
// pase aparte (menor resolución, cara de atrás de la caja: un fragmento por píxel aunque la cámara esté dentro).
const VV = /* glsl */`varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const VF = /* glsl */`
uniform sampler3D tRu; uniform float uT;
uniform mat4 uInv; uniform vec3 uHalf, uCam;
uniform vec4 uCapa;                 // borde de abajo de la capa (m sobre el suelo de la caja), medio grosor del borde, densidad arriba, debajo (1/m)
uniform vec3 uFlujo;                // velocidad del humo (m/s, marco local)
uniform vec3 uGlowP, uGlowC; uniform float uSigG;
uniform vec3 uDiaP, uDiaC; uniform float uDiaL;
uniform vec3 uAmb; uniform float uAlb, uEsc, uRem, uFrente, uFondo;
varying vec3 vW;
void main() {
  vec3 ro = (uInv * vec4(uCam, 1.0)).xyz;
  vec3 rd = normalize(mat3(uInv) * (vW - uCam));
  vec3 rs = vec3(abs(rd.x) < 1e-5 ? 1e-5 : rd.x, abs(rd.y) < 1e-5 ? 1e-5 : rd.y, abs(rd.z) < 1e-5 ? 1e-5 : rd.z);
  vec3 t0 = (-uHalf - ro) / rs, t1 = (uHalf - ro) / rs;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float ta = max(max(tn.x, tn.y), max(tn.z, 0.0)), tb = min(min(tf.x, tf.y), tf.z);
  if (tb <= ta) { gl_FragColor = vec4(0.0); return; }
  float L = tb - ta, Nf = clamp(ceil(L / 0.13), 4.0, 40.0), dt = L / Nf;
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 C = vec3(0.0); float T = 1.0;
  vec3 adv = uFlujo * uT;
  for (int i = 0; i < 40; i++) {
    if (float(i) >= Nf) break;
    vec3 p = ro + rd * (ta + (float(i) + jit) * dt);
    float yl = p.y + uHalf.y;
    if (yl < uCapa.x - uCapa.y - 0.45 && uCapa.w < 1e-4) continue;
    vec3 q = (p - adv) * uEsc;
    vec2 n1 = texture(tRu, q * 0.21 + vec3(0.0, 0.0, uT * 0.025)).rg;
    float n2 = texture(tRu, q * 0.57 + vec3(n1 - 0.5, uT * 0.06) * uRem).r;
    float borde = uCapa.x + (n1.g - 0.5) * 0.7 + (n2 - 0.5) * 0.25;
    float capa = smoothstep(borde - uCapa.y, borde + uCapa.y, yl);
    float n = clamp((n1.r - 0.5) * 1.6 + (n2 - 0.5) * 2.2 + 0.58, 0.0, 1.8);
    float fr = smoothstep(0.0, uFrente, uHalf.z - p.z + 0.02);          // se aclara justo en el hueco (sale fuera)
    float d = (uCapa.z * capa * (0.55 + 0.45 * smoothstep(borde, borde + 1.0, yl)) + uCapa.w) * n * n * fr * mix(uFondo, 1.0, smoothstep(0.0, 2.6, uHalf.z - p.z));
    if (d < 0.002) continue;
    float a = 1.0 - exp(-d * dt);
    vec3 g = uGlowP - p; float g2 = dot(g, g);
    vec3 Lg = uGlowC * exp(-uSigG * sqrt(g2)) / (0.35 + g2) * (0.55 + 0.45 * smoothstep(0.6, -0.6, g.y));
    vec3 Ld = uDiaC * exp(-length(p - uDiaP) / uDiaL);
    C += T * a * uAlb * (Lg + Ld + uAmb);
    T *= 1.0 - a;
    if (T < 0.01) break;
  }
  gl_FragColor = vec4(C, 1.0 - T);
}`;
// Composición en la escena: la caja (con prueba de profundidad) lee el pase del volumen en su píxel de pantalla
const CF = /* glsl */`
uniform sampler2D tVol; uniform vec2 uRes;
void main() {
  vec4 v = texture2D(tVol, gl_FragCoord.xy / uRes);
  if (v.a < 0.003) discard;
  gl_FragColor = vec4(v.rgb / v.a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * v.a, v.a);
}`;
const CV = /* glsl */`void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// ------------------------------------------------------------------ cómo es el humo de cada tipo de hueco (fuera)
// peso: parte de los puffs; corto: parte de puffs de vida corta (borbotones junto al hueco); cz: subida (m a ~1 s);
// D: cuánto se separa de la pared al salir; r0, dr: radio al salir y crecimiento por metro; alb: color (0 negro);
// A: opacidad; Lc, Ll: vidas (s) de los cortos y los largos (los largos forman la columna); yb: parte del hueco por la que sale
const TIPOS = {
  llamas: { peso: 1, corto: 0.4, cz: 3.0, D: 0.55, r0: 0.22, dr: 0.17, alb: 0.05, A: 0.9, Lc: [1.4, 2.8], Ll: [10, 15], yb: 0.26, ancho: 0.8 },
  humo: { peso: 0.36, corto: 0.45, cz: 1.9, D: 0.32, r0: 0.1, dr: 0.11, alb: 0.085, A: 0.6, Lc: [1.6, 3.0], Ll: [7, 11], yb: 0.36, ancho: 0.8 },
  puerta: { peso: 0.32, corto: 0.45, cz: 2.0, D: 0.38, r0: 0.14, dr: 0.13, alb: 0.07, A: 0.74, Lc: [1.6, 3.0], Ll: [7, 11], yb: 0, ancho: 0.75 },
  tras_cristal: { peso: 0.1, corto: 0.8, cz: 0.9, D: 0.16, r0: 0.03, dr: 0.09, alb: 0.12, A: 0.3, Lc: [2.2, 4.0], Ll: [4, 6.5], yb: 0, ancho: 0.5 },
};

// ================================================================== makeFuegoCasa
export function makeFuegoCasa(R, opts = {}) {
  const scene = opts.scene, renderer = opts.renderer || null, seed = opts.seed ?? 1;
  const G = new THREE.Group(); G.name = 'fuego_casa'; if (scene) scene.add(G);
  const viento = (opts.viento || V(1.2, 0, -0.8)).clone();
  const TJ = Object.assign({ alero: 6.2, cumbrera: 8.5, vuelo: 0.45 }, opts.tejado || {});
  const PL = Object.assign({ x0: -5, x1: 5, z0: -9, z1: 0 }, opts.planta || {});
  const ru = ruido3D(), puf = atlasHumo();
  // altura del tejado sobre (x, z) (dos aguas hacia delante y hacia atrás; null fuera de la planta)
  const zc = (PL.z0 + PL.z1) / 2, zh = (PL.z1 - PL.z0) / 2, vu = TJ.vuelo;
  const techo = (x, z) => (x < PL.x0 - vu || x > PL.x1 + vu || z < PL.z0 - vu || z > PL.z1 + vu) ? null : TJ.alero + (TJ.cumbrera - TJ.alero) * cl(1 - Math.abs(z - zc) / zh);

  // ---------------- los huecos: marco (s a lo largo de la fachada, u arriba, n hacia fuera), suelo de la habitación
  const HU = (opts.huecos || []).map((h0, idx) => {
    const n = h0.normal.clone().setY(0).normalize(), s = new THREE.Vector3().crossVectors(UP, n).normalize();
    const c = h0.centro.clone(), w = h0.w, h = h0.h, tipo = h0.tipo;
    const suelo = h0.suelo ?? (tipo === 'puerta' || h >= 1.8 ? c.y - h / 2 : c.y - h / 2 - 0.9);
    return { ...h0, idx, c, n, s, w, h, tipo, suelo, alto: h0.techo ?? 2.6, fondo: h0.fondo ?? (tipo === 'puerta' ? 4.5 : tipo === 'tras_cristal' ? 1.2 : 3.0), ancho: h0.ancho ?? (tipo === 'puerta' ? 1.2 : Math.max(2.4, w + 1.4)) };
  });
  const enMarco = (H, x, y, z) => H.c.clone().addScaledVector(H.s, x).addScaledVector(UP, y).addScaledVector(H.n, z);   // punto en el marco del hueco (y desde el centro)

  // ---------------- LLAMAS: lenguas de cada hueco 'llamas'
  const LL = [];
  for (const H of HU) {
    if (H.tipo !== 'llamas') continue;
    const r = (i, a) => rnd(seed * 17.3 + H.idx * 5.71 + i * 9.31 + a * 1.77), { w, h } = H, alta = h >= 1.8;
    const add = (tipo, b, ax, be, hh, ww, k0, k1) => { const i = LL.length; LL.push({ tipo, hi: H.idx, b, ax: ax.normalize(), be, h: hh, w: ww, k0, k1, s: r(i, 0.5),
      f1: mix(1.1, 2.4, r(i, 3.3)), f2: mix(3.2, 6.5, r(i, 4.4)), p1: r(i, 5.5) * TAU, p2: r(i, 6.6) * TAU }); };
    // 1 · por la mitad de arriba del hueco: salen, se doblan hacia la pared y suben lamiendo la fachada 1–2 m
    const NT = Math.round(7 + w * 6);
    for (let i = 0; i < NT; i++) {
      const fx = (i + 0.3 + 0.4 * r(i, 1)) / NT - 0.5, yo = h * (alta ? mix(0.0, 0.43, r(i, 2)) : mix(0.02, 0.42, r(i, 2)));
      const b = enMarco(H, fx * w * 0.86, yo, mix(-0.22, 0.0, r(i, 3)));
      const ax = H.n.clone().multiplyScalar(mix(0.55, 0.95, r(i, 4))).addScaledVector(UP, mix(0.42, 0.78, r(i, 5))).addScaledVector(H.s, (r(i, 6) - 0.5) * 0.4 + fx * 0.3);
      const be = UP.clone().multiplyScalar(mix(0.32, 0.65, r(i, 7))).addScaledVector(H.n, -mix(0.3, 0.55, r(i, 8)));
      const hh = mix(1.05, 2.25, r(i, 9)) * (1 - 0.55 * Math.abs(fx)) * (alta ? 1.12 : 1);
      add('ventana', b, ax, be, hh, mix(0.13, 0.24, r(i, 10)) * Math.sqrt(w / 1.2), 0.12 + 0.3 * r(i, 11), 0.55 + 0.35 * r(i, 12));
    }
    // 2 · lenguas finas pegadas a la pared por encima del dintel
    for (let i = 0; i < 5; i++) {
      const fx = (i + 0.5) / 5 - 0.5, b = enMarco(H, fx * w * 0.8, h / 2 + 0.02, mix(0.12, 0.22, r(i, 21)));
      add('lamido', b, UP.clone().addScaledVector(H.n, 0.1).addScaledVector(H.s, (r(i, 22) - 0.5) * 0.3), H.n.clone().multiplyScalar(-0.1), mix(0.7, 1.4, r(i, 23)), mix(0.07, 0.12, r(i, 24)), 0.35 + 0.2 * r(i, 25), 0.8 + 0.15 * r(i, 26));
    }
    // 3 · dentro de la habitación (se ven por el hueco): el suelo y los muebles ardiendo, inclinadas hacia el hueco
    for (let i = 0; i < 7; i++) {
      const b = enMarco(H, (r(i, 31) - 0.5) * Math.min(H.ancho - 0.6, w + 1.2), H.suelo - H.c.y + mix(0.05, 0.45, r(i, 32)), -mix(0.7, Math.min(2.4, H.fondo - 0.4), r(i, 33)));
      add('dentro', b, UP.clone().addScaledVector(H.n, 0.12).addScaledVector(H.s, (r(i, 34) - 0.5) * 0.3), H.n.clone().multiplyScalar(0.3), mix(0.6, 1.25, r(i, 35)), mix(0.14, 0.24, r(i, 36)), 0.1 + 0.2 * r(i, 37), 0.5 + 0.2 * r(i, 38));
    }
  }
  const NL = LL.length;
  const lg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1, 1, 14);
  lg.index = pl.index; lg.setAttribute('position', pl.getAttribute('position'));
  const aB = new Float32Array(Math.max(1, NL) * 3), aA = new Float32Array(Math.max(1, NL) * 3), aE = new Float32Array(Math.max(1, NL) * 3), aD = new Float32Array(Math.max(1, NL) * 4);
  lg.setAttribute('iBase', new THREE.InstancedBufferAttribute(aB, 3)); lg.setAttribute('iAxis', new THREE.InstancedBufferAttribute(aA, 3));
  lg.setAttribute('iBend', new THREE.InstancedBufferAttribute(aE, 3)); lg.setAttribute('iDim', new THREE.InstancedBufferAttribute(aD, 4));
  lg.instanceCount = 0;
  const uL = { tRu: { value: ru }, uT: { value: 0 }, uCamL: { value: V() }, uBend: { value: V() } };
  const llamas = new THREE.Mesh(lg, new THREE.ShaderMaterial({ uniforms: uL, vertexShader: LV, fragmentShader: LF, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  llamas.frustumCulled = false; llamas.renderOrder = 22; llamas.name = 'llamas'; G.add(llamas);

  // ---------------- HOLLÍN sobre los huecos
  if (opts.hollin !== false) {
    const th = texHollin();
    for (const H of HU) {
      const fu = { llamas: [2.3, 2.6, 0.95], humo: [1.7, 1.9, 0.75], puerta: [1.7, 1.8, 0.7], tras_cristal: [1.25, 1.1, 0.35] }[H.tipo]; if (!fu) continue;
      const g = new THREE.PlaneGeometry(H.w * fu[0], fu[1]).translate(0, fu[1] / 2, 0);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: th, transparent: true, opacity: fu[2], depthWrite: false, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      m.matrixAutoUpdate = false; m.matrix.makeBasis(H.s, UP, H.n).setPosition(enMarco(H, 0, H.h / 2 - 0.015, 0.004));
      m.renderOrder = 1; m.receiveShadow = true; m.name = 'hollin_' + (H.nombre || H.idx); G.add(m);
    }
  }

  // ---------------- HUMO DE FUERA: dos InstancedMesh (detrás / delante de las llamas)
  const env = scene && scene.environment && scene.environment.mapping === THREE.CubeUVReflectionMapping ? scene.environment : null;
  const defs = {};
  if (env) { const Hh = env.image.height, mm = Math.log2(Hh) - 2; defs.ENVMAP_TYPE_CUBE_UV = ''; defs.CUBEUV_TEXEL_WIDTH = 1 / (3 * Math.max(Math.pow(2, mm), 7 * 16)); defs.CUBEUV_TEXEL_HEIGHT = 1 / Hh; defs.CUBEUV_MAX_MIP = mm.toFixed(1); }
  const uH = { tPuf: { value: puf }, tN2: { value: ruido2D() }, uT: { value: 0 }, envMap: { value: env }, uEnvRot: { value: new THREE.Matrix3() }, uEnvInt: { value: 1 }, uAmbU: { value: V(0.9, 1.0, 1.1) }, uAmbD: { value: V(0.25, 0.22, 0.18) },
    uSunW: { value: V(0, 1, 0) }, uSunC: { value: V(3, 3, 3) }, uFueC: { value: V(1, 0.5, 0.18) } };
  const matH = new THREE.ShaderMaterial({ uniforms: uH, defines: defs, vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false });
  // reparto fijo de los puffs entre los huecos (y entre cortos y largos)
  const FU = HU.filter(H => TIPOS[H.tipo] && H.humoFuera !== 0).map((H, j) => ({ H, P: H.humoFuera != null ? { ...TIPOS[H.tipo], peso: TIPOS[H.tipo].peso * H.humoFuera } : TIPOS[H.tipo], ph1: rnd(seed * 3.1 + j * 7.7) * TAU, ph2: rnd(seed * 5.3 + j * 3.9) * TAU, ws: 0 }));
  const wsum = FU.reduce((a, f) => a + f.P.peso, 0) || 1, asig = [];
  const NS0 = Math.round(620 * (opts.humo ?? 1));
  FU.forEach((f, j) => { const n = Math.round(NS0 * f.P.peso / wsum); for (let q = 0; q < n; q++) asig.push(j * 2 + (q < n * f.P.corto ? 1 : 0)); });
  const NS = asig.length;
  const mkHumo = (ord, nombre) => {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1);
    g.index = p.index; g.setAttribute('position', p.getAttribute('position'));
    const A = { iPos: new Float32Array(Math.max(1, NS) * 4), iLuz: new Float32Array(Math.max(1, NS) * 4), iVar: new Float32Array(Math.max(1, NS) * 4), iFue: new Float32Array(Math.max(1, NS) * 4), iNor: new Float32Array(Math.max(1, NS) * 4) };
    for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, matH); m.frustumCulled = false; m.renderOrder = ord; m.name = nombre; G.add(m);
    return { m, g, A };
  };
  const humoAtras = mkHumo(21, 'humo_detras'), humoDelante = mkHumo(23, 'humo_delante');
  // la columna: arranca delante del alero, sobre la media de los huecos que echan humo
  const Cb = V(0, TJ.alero, 0); { let ws = 0; FU.forEach(f => { Cb.x += f.H.c.x * f.P.peso; Cb.z += f.H.c.z * f.P.peso; ws += f.P.peso; }); if (ws) { Cb.x /= ws; Cb.z /= ws; } }
  const nF = HU.length ? HU[0].n.clone() : V(0, 0, 1); { const hl = HU.find(H => H.tipo === 'llamas'); if (hl) nF.copy(hl.n); }
  Cb.addScaledVector(nF, vu + 0.55);

  // ---------------- PAVESAS
  const NE = opts.pavesas === false ? 0 : 56;
  const eg = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1); eg.index = p.index; eg.setAttribute('position', p.getAttribute('position')); }
  const eP = new Float32Array(Math.max(1, NE) * 4), eC = new Float32Array(Math.max(1, NE) * 2);
  eg.setAttribute('iPos', new THREE.InstancedBufferAttribute(eP, 4).setUsage(THREE.DynamicDrawUsage)); eg.setAttribute('iCol', new THREE.InstancedBufferAttribute(eC, 2).setUsage(THREE.DynamicDrawUsage));
  eg.instanceCount = 0;
  const uP = { uResY: { value: 1920 } };
  const pavesas = new THREE.Mesh(eg, new THREE.ShaderMaterial({ uniforms: uP, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  pavesas.frustumCulled = false; pavesas.renderOrder = 24; pavesas.name = 'pavesas'; G.add(pavesas);
  const LV_ = LL.map((l, i) => i).filter(i => LL[i].tipo === 'ventana');

  // ---------------- HUMO DE DENTRO: una caja por hueco (volumen con rayos en un pase aparte)
  const volScene = new THREE.Scene(), VOL = [];
  const escVol = opts.resVol ?? 0.45;
  for (const H of HU) {
    const T = H.tipo, hx = H.ancho / 2 - 0.04, y0 = H.suelo + 0.02, y1 = H.suelo + H.alto - 0.03, hy = (y1 - y0) / 2;
    // humoDesde: m detrás de la fachada donde empieza el volumen (p. ej. 0,8 con un perro detrás del cristal)
    const zf = -(H.humoDesde ?? (T === 'tras_cristal' ? 0.17 : 0.03)), zb = Math.min(-H.fondo + 0.05, zf - 0.25), hz = (zf - zb) / 2, zw = hz - zf;   // zw: la fachada, en el marco de la caja
    const O = enMarco(H, 0, (y0 + y1) / 2 - H.c.y, (zf + zb) / 2), M = new THREE.Matrix4().makeBasis(H.s, UP, H.n).setPosition(O);
    const yc = H.c.y - y0;                                  // centro del hueco sobre el suelo de la caja
    // parámetros: capa [borde, medio grosor, densidad arriba, debajo], flujo, resplandor (local), luz de día, color
    const P = {
      puerta: { capa: [1.05, 0.1, 1.6, 0.0], flujo: V(0, 0.02, 0.4), glow: V(0, -hy + 0.3, -hz + 0.3), gI: 1.6, sigG: 0.9, dia: V(0, -hy + 1.1, zw), dI: 0.1, dL: 0.9, alb: 0.08, esc: 1.8, rem: 0.8, fr: 0.12, fondo: 0.3 },
      llamas: { capa: [yc - 0.05, 0.3, 1.6, 0.03], flujo: V(0, 0.05, 0.55), glow: V(0, -hy + 0.75, -0.25), gI: 0.8, sigG: 0.22, dia: V(0, yc - hy, zw), dI: 0.02, dL: 0.8, alb: 0.1, esc: 1.2, rem: 0.7, fr: 0.18 },
      humo: { capa: [yc - H.h / 2 - 0.25, 0.3, 1.8, 0.3], flujo: V(0, 0.03, 0.35), glow: V(0.3, -hy + 0.4, -hz + 0.35), gI: 0.14, sigG: 0.5, dia: V(0, yc - hy, zw), dI: 0.035, dL: 0.9, alb: 0.1, esc: 1.25, rem: 0.6, fr: 0.18 },
      tras_cristal: { capa: [yc - H.h / 2 - 0.35, 0.45, 0.95, 0.05], flujo: V(0.13, 0.05, 0.0), glow: V(-0.6, -hy + 0.2, -hz), gI: 0.02, sigG: 0.8, dia: V(0, yc - hy, zw), dI: 0.11, dL: 0.8, alb: 0.45, esc: 1.6, rem: 1.6, fr: 0.0 },
    }[T];
    if (!P) continue;
    const half = V(hx, hy, hz), inv = M.clone().invert(), geo = new THREE.BoxGeometry(2 * hx, 2 * hy, 2 * hz);
    const uV = { tRu: { value: ru }, uT: { value: 0 }, uInv: { value: inv }, uHalf: { value: half }, uCam: { value: V() }, uCapa: { value: new THREE.Vector4(...P.capa) }, uFlujo: { value: P.flujo },
      uGlowP: { value: P.glow }, uGlowC: { value: V() }, uSigG: { value: P.sigG }, uDiaP: { value: P.dia }, uDiaC: { value: V() }, uDiaL: { value: P.dL }, uAmb: { value: V() }, uAlb: { value: P.alb }, uEsc: { value: P.esc }, uRem: { value: P.rem }, uFrente: { value: Math.max(1e-3, P.fr) }, uFondo: { value: P.fondo ?? 1 } };
    const mr = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: uV, vertexShader: VV, fragmentShader: VF, side: THREE.BackSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
    mr.matrixAutoUpdate = false; mr.matrix.copy(M); mr.frustumCulled = false; mr.visible = false; volScene.add(mr);
    const uC = { tVol: { value: null }, uRes: { value: new THREE.Vector2(1080, 1920) } };
    const mc = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: uC, vertexShader: CV, fragmentShader: CF, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
    mc.matrixAutoUpdate = false; mc.matrix.copy(M); mc.frustumCulled = false; mc.renderOrder = -5; mc.name = 'humo_dentro_' + (H.nombre || H.idx); mc.visible = false; G.add(mc);
    const box = new THREE.Box3().setFromCenterAndSize(V(), half.clone().multiplyScalar(2)).applyMatrix4(M);
    const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => enMarco(H, a * (H.w / 2 + 0.12), b * (H.h / 2 + 0.12), 0));   // el hueco (para recortar el pase)
    VOL.push({ H, P, M, inv, half, uV, uC, mr, mc, box, esq, rt: null, ph: rnd(seed * 9.1 + H.idx * 2.3) * TAU });
  }
  if (HU.some(H => H.tipo === 'puerta')) { const H = HU.find(h => h.tipo === 'puerta'); H.pasilloFondo = H.c.clone().addScaledVector(H.n, -H.fondo).setY(H.suelo + 0.5); }

  // ---------------- LUCES: fuera de cada hueco en llamas (fachada, jardín, acera) y dentro (paredes); el fondo del pasillo
  const luces = [], LU = [];
  if (opts.luces !== false) {
    for (const H of HU) {
      if (H.tipo === 'llamas') {
        const lo = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.5, 0.2), 0, 16, 2); lo.name = 'fuego_fuera_' + (H.nombre || H.idx); G.add(lo); luces.push(lo);
        LU.push({ L: lo, H, base: enMarco(H, 0, H.h / 2 + 0.25, 0.95), k: 0.75, fuera: true, ph: H.idx * 1.7 });
        if (opts.lucesDentro !== false) { const li = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.46, 0.15), 0, 7, 2); li.name = 'fuego_dentro_' + (H.nombre || H.idx); G.add(li); luces.push(li); LU.push({ L: li, H, base: enMarco(H, 0, H.suelo - H.c.y + 1.0, -Math.min(1.6, H.fondo * 0.5)), k: 0.55, fuera: false, ph: H.idx * 2.9 + 1 }); }
      } else if (H.tipo === 'puerta' && opts.lucesDentro !== false) {
        const lp = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.44, 0.13), 0, 6, 2); lp.name = 'fuego_pasillo'; G.add(lp); luces.push(lp);
        LU.push({ L: lp, H, base: enMarco(H, 0, H.suelo - H.c.y + 0.55, -H.fondo + 0.45), k: 0.16, fuera: false, ph: 4.1 });
      }
    }
  }
  let sol = null; if (scene) scene.traverse(o => { if (o.isDirectionalLight && !sol) sol = o; });

  // ---------------- buffers de trabajo
  const hEf = new Float32Array(Math.max(1, NL)), ordL = [], camW = V(), camF = V(), sunW = V(0, 1, 0), tmp = V();
  const _m4 = new THREE.Matrix4(), _e = new THREE.Euler(), _fr = new THREE.Frustum(), _cc = new THREE.Color(), _sz = new THREE.Vector2();
  const sP = new Float32Array(NS * 3), sR = new Float32Array(NS), sA = new Float32Array(NS), sAl = new Float32Array(NS), sAng = new Float32Array(NS), sCel = new Float32Array(NS), sD = new Float32Array(NS);
  const sKe = new Float32Array(NS), sVis = new Float32Array(NS), sSky = new Float32Array(NS), sAO = new Float32Array(NS), sN = new Float32Array(NS * 3), sSem = new Float32Array(NS), sDF = new Float32Array(NS), act = [];
  const columnaLocal = V();
  const FL = HU.filter(H => H.tipo === 'llamas').map(H => ({ H, p: enMarco(H, 0, H.h / 2, 0.15), d: 0 }));    // dónde están las llamas (para repartir el humo delante/detrás)
  const C0 = 0.15 ** 0.72;
  const subida = (a, cz) => cz * (Math.pow(a + 0.15, 0.72) - C0);
  const edad = (z, cz) => Math.pow(z / cz + C0, 1 / 0.72) - 0.15;            // inversa de subida

  function set(t, cam, o = {}) {
    const kAt = typeof o.k === 'function' ? o.k : (typeof opts.k === 'function' && o.k === undefined ? opts.k : (() => cl(o.k ?? opts.k ?? 1)));
    const k = cl(kAt(t));
    if (o.viento) viento.copy(o.viento);
    const Wx = viento.x, Wz = viento.z;
    if (cam) { cam.updateMatrixWorld(); camW.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(camF); }
    if (sol) sunW.copy(sol.position).sub(sol.target.position).normalize();
    const sunI = sol ? sol.intensity : 3, sunC = sol ? sol.color : _cc.setRGB(1, 1, 1);

    // ---- llamas: alto de cada lengua (k y su latido), orden de atrás adelante
    ordL.length = 0; const area = {};
    for (let i = 0; i < NL; i++) {
      const l = LL[i], kk = sm(l.k0, l.k1, k);
      const lat = 0.8 + 0.2 * (0.62 * Math.sin(TAU * l.f1 * t + l.p1) + 0.38 * Math.sin(TAU * l.f2 * t + l.p2));
      hEf[i] = l.h * kk * lat;
      if (hEf[i] > 0.012) { ordL.push(i); if (l.tipo !== 'dentro') area[l.hi] = (area[l.hi] || 0) + hEf[i] * l.w; }
    }
    const dep = i => (LL[i].b.x - camW.x) * camF.x + (LL[i].b.y + hEf[i] * 0.4 - camW.y) * camF.y + (LL[i].b.z - camW.z) * camF.z;
    ordL.sort((a, b) => dep(b) - dep(a));
    ordL.forEach((i, n) => { const l = LL[i]; aB.set([l.b.x, l.b.y, l.b.z], n * 3); aA.set([l.ax.x, l.ax.y, l.ax.z], n * 3); aE.set([l.be.x, l.be.y, l.be.z], n * 3); aD.set([hEf[i], l.w * mix(0.55, 1, sm(l.k0, l.k1, k)), l.s + (l.tipo === 'ventana' ? 2 : 0), sm(l.k0, l.k0 + 0.12, k) * (l.tipo === 'dentro' ? 0.8 : 1)], n * 4); });
    lg.instanceCount = ordL.length;
    for (const nm of ['iBase', 'iAxis', 'iBend', 'iDim']) lg.attributes[nm].needsUpdate = true;
    uL.uT.value = t; uL.uCamL.value.copy(camW); uL.uBend.value.set(Wx * 0.06, 0, Wz * 0.06);
    llamas.visible = ordL.length > 0;
    for (const f of FL) f.d = (f.p.x - camW.x) * camF.x + (f.p.y - camW.y) * camF.y + (f.p.z - camW.z) * camF.z;

    // ---- luces: siguen al tamaño de las llamas y parpadean (proporcionales al sol: de día se notan en la sombra)
    const fli = ph => 1 + 0.08 * Math.sin(TAU * 7.9 * t + ph) + 0.06 * Math.sin(TAU * 12.3 * t + 2 * ph) + 0.05 * Math.sin(TAU * 4.7 * t + 3 * ph) + 0.09 * Math.sin(TAU * 0.83 * t + ph);
    let areaMax = {}; LL.forEach(l => { if (l.tipo !== 'dentro') areaMax[l.hi] = (areaMax[l.hi] || 0) + l.h * l.w; });
    for (const u of LU) {
      const kk = u.H.tipo === 'llamas' ? (area[u.H.idx] || 0) / (areaMax[u.H.idx] || 1) : sm(0.1, 0.6, k);
      u.L.intensity = u.k * sunI * kk * fli(u.ph) * (opts.luzFuego ?? 1);
      u.L.position.copy(u.base).add(tmp.set(0.06 * Math.sin(TAU * 2.3 * t + u.ph), 0.07 * Math.sin(TAU * 1.7 * t + 1 + u.ph), 0.05 * Math.cos(TAU * 2.9 * t + u.ph)));
    }

    // ---- humo de dentro: uniformes y el pase del volumen (antes del render de la escena)
    if (renderer && cam && VOL.length) {
      renderer.getDrawingBufferSize(_sz);
      const W = Math.max(8, Math.round(_sz.x * escVol)), Hh = Math.max(8, Math.round(_sz.y * escVol));
      _fr.setFromProjectionMatrix(_m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const prevRT = renderer.getRenderTarget(), ac = renderer.autoClear, ca = renderer.getClearAlpha(); renderer.getClearColor(_cc);
      renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
      for (const v of VOL) {
        const vis = _fr.intersectsBox(v.box) && k > 0.02;
        v.mc.visible = vis; if (!vis) continue;
        if (!v.rt) v.rt = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
        if (v.rt.width !== W || v.rt.height !== Hh) v.rt.setSize(W, Hh);
        const u = v.uV, T = v.H.tipo, fl = fli(v.ph);
        u.uT.value = t; u.uCam.value.copy(camW);
        const gI = v.P.gI * sunI * fl * (T === 'tras_cristal' ? 1 : sm(0.05, 0.7, k));
        u.uGlowC.value.set(1.0, 0.4, 0.09).multiplyScalar(gI);
        u.uDiaC.value.set(0.95, 0.97, 1.0).multiplyScalar(v.P.dI * sunI);
        u.uAmb.value.set(0.9, 0.95, 1.0).multiplyScalar(0.004 * sunI);
        u.uCapa.value.z = v.P.capa[2] * mix(0.35, 1, k);
        // la cámara dentro de la caja (o casi): se pinta la cara de atrás
        tmp.copy(camW).applyMatrix4(v.inv);
        const dentro = Math.abs(tmp.x) < v.half.x + 0.2 && Math.abs(tmp.y) < v.half.y + 0.2 && Math.abs(tmp.z) < v.half.z + 0.2;
        v.mc.material.side = dentro ? THREE.BackSide : THREE.FrontSide;
        v.uC.tVol.value = v.rt.texture; v.uC.uRes.value.copy(_sz);
        for (const w of VOL) w.mr.visible = w === v;
        v.rt.scissorTest = false; renderer.setRenderTarget(v.rt); renderer.clear(true, false, false);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ok = (camW.x - v.H.c.x) * v.H.n.x + (camW.z - v.H.c.z) * v.H.n.z > 0.05;
        if (ok) for (const e of v.esq) { tmp.copy(e).applyMatrix4(cam.matrixWorldInverse); if (tmp.z > -0.02) { ok = false; break; } tmp.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y); }
        if (ok) {
          const px0 = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * W) - 2), px1 = Math.min(W, Math.ceil((x1 * 0.5 + 0.5) * W) + 2), py0 = Math.max(0, Math.floor((y0 * 0.5 + 0.5) * Hh) - 2), py1 = Math.min(Hh, Math.ceil((y1 * 0.5 + 0.5) * Hh) + 2);
          if (px1 <= px0 || py1 <= py0) { v.mc.visible = false; continue; }
          v.rt.scissor.set(px0, py0, px1 - px0, py1 - py0); v.rt.scissorTest = true;
        }
        renderer.setRenderTarget(v.rt); renderer.autoClear = false; renderer.render(volScene, cam); renderer.autoClear = true; v.rt.scissorTest = false;
      }
      renderer.setRenderTarget(prevRT); renderer.setClearColor(_cc, ca); renderer.autoClear = ac;
    } else for (const v of VOL) v.mc.visible = false;

    // ---- humo de fuera: cada puff sale por arriba de su hueco, sube pegado a la fachada, rodea el alero y se junta en la columna
    act.length = 0;
    for (const f of FU) f.ws = Wx * f.H.s.x + Wz * f.H.s.z;
    for (let i = 0; i < NS; i++) {
      const fj = asig[i] >> 1, corto = (asig[i] & 1) === 1, F = FU[fj], H = F.H, P = F.P;
      const L = corto ? mix(P.Lc[0], P.Lc[1], rnd(i * 1.71 + seed * 3.3)) : mix(P.Ll[0], P.Ll[1], rnd(i * 1.71 + seed * 3.3));
      const tt = t + rnd(i * 4.13 + seed) * L, cyc = Math.floor(tt / L), a = tt - cyc * L, tb = t - a;
      const r = j => rnd(i * 13.37 + cyc * 71.17 + j * 3.91 + seed * 0.37);
      const kb = cl(kAt(tb));
      const bor = 0.74 + 0.26 * (0.6 * Math.sin(TAU * 0.55 * tb + F.ph1) + 0.4 * Math.sin(TAU * 1.37 * tb + F.ph2));   // a borbotones
      // salida: mitad de arriba del hueco (la puerta, por encima del plano neutro; tras_cristal, por arriba del marco)
      const lat0 = (r(1) - 0.5) * H.w * P.ancho;
      let ye;
      if (H.tipo === 'puerta') ye = mix(H.suelo + 1.15, H.c.y + H.h / 2 - 0.06, Math.sqrt(r(2)));
      else if (H.tipo === 'tras_cristal') ye = H.c.y + H.h / 2 + 0.04;
      else ye = H.c.y + H.h / 2 - 0.05 - H.h * P.yb * r(2) ** 1.5;
      const kz = mix(0.5, 1, kb) * mix(0.85, 1.15, r(3)) * Math.sqrt(bor), cz = P.cz * kz;
      const z = subida(a, cz), y = ye + z;
      const Rp = P.r0 * (0.75 + 0.5 * bor) + P.dr * z * mix(0.85, 1.15, r(11));
      let dn = P.D * bor * (1 - Math.exp(-a / 0.4)) * mix(0.7, 1.3, r(4));
      dn = Math.max(dn, 0.55 * Rp + 0.04);
      if (y > TJ.alero - 1.6) dn = Math.max(dn, (vu + 0.5 * Rp) * sm(TJ.alero - 1.5, TJ.alero - 0.25, y));
      const wob = 0.14 * Rp;
      const lat = lat0 * (1 + 0.12 * z) + wob * Math.sin(1.9 * a + 7 * r(5)) + F.ws * 0.45 * gv(a, 1.0);
      let x = H.c.x + H.s.x * lat + H.n.x * dn, zz = H.c.z + H.s.z * lat + H.n.z * dn, yy = y;
      let nx = H.n.x + H.s.x * lat0 / H.w, ny = 0.3, nz = H.n.z + H.s.z * lat0 / H.w, Rs = Rp, m = 0;
      // sobre el alero: a la columna (se junta, se abre y se va con el viento)
      const ze = TJ.alero + 0.25 - ye;
      if (z > ze && ze > -5) {
        const ae = a - edad(Math.max(0, ze), cz);
        m = sm(0, 2.8, ae);
        const psi = r(6) * TAU + 0.25 * ae * (r(7) - 0.5), rho = Math.sqrt(r(8)) * 0.92, Rc = 0.7 + 0.2 * Math.max(0, y - TJ.alero);
        const cx = Cb.x + Math.cos(psi) * rho * Rc, czz = Cb.z + Math.sin(psi) * rho * Rc, dr = gv(Math.max(0, ae), 1.6);
        x = mix(x, cx, m) + Wx * dr; zz = mix(zz, czz, m) + Wz * dr;
        Rs = mix(Rp, 0.62 * Rc + 0.3, m);
        nx = mix(nx, Math.cos(psi), m); nz = mix(nz, Math.sin(psi), m); ny = mix(ny, 0.35 + 0.5 * sm(0.55, 1, a / L), m);
        const tc = techo(x, zz); if (tc !== null) yy = Math.max(yy, tc + 0.45 * Rs);
      }
      sP[i * 3] = x; sP[i * 3 + 1] = yy; sP[i * 3 + 2] = zz;
      { const nl = Math.hypot(nx, ny, nz) || 1; sN[i * 3] = nx / nl; sN[i * 3 + 1] = ny / nl; sN[i * 3 + 2] = nz / nl; }
      sR[i] = (0.1 + 0.8 * Rs) * mix(0.8, 1.25, r(9)) * mix(0.6, 1, sm(0, 0.3, a));
      const fin = corto ? 0.4 : mix(0.45, 0.62, kb);
      sA[i] = P.A * mix(0.45, 1, kb) * (0.75 + 0.25 * bor) * sm(0, 0.12, a) * (1 - sm(fin, 1, a / L)) * mix(1, 0.42, sm(TJ.alero + 2, TJ.alero + 18, yy)) * (corto ? 0.85 : 1);
      sAl[i] = mix(P.alb * mix(1.6, 1, kb), 0.34, sm(TJ.alero + 1, TJ.alero + 15, yy)) * mix(0.8, 1.25, r(10));
      sSem[i] = r(15); sAng[i] = r(12) * TAU + (r(13) - 0.5) * 0.5 * a; sCel[i] = Math.floor(r(14) * 4);
      sKe[i] = r(16);
      if (sA[i] > 0.004) act.push(i);
    }
    if (cam && cam.isPerspectiveCamera) {
      const Kp = (renderer ? renderer.getDrawingBufferSize(_sz).y : 1920) / (2 * Math.tan(cam.fov * Math.PI / 360)), RMAX = 165;
      let n = 0;
      for (const i of act) {
        const dx = sP[i * 3] - camW.x, dy = sP[i * 3 + 1] - camW.y, dz = sP[i * 3 + 2] - camW.z, rpx = sR[i] * Kp / Math.max(0.3, Math.sqrt(dx * dx + dy * dy + dz * dz));
        if (rpx > RMAX) { const p = Math.max(0.22, RMAX / rpx), w = sm(0, 0.12, p - sKe[i]); if (w <= 0) continue; sA[i] = w * (1 - Math.pow(1 - Math.min(0.97, sA[i]), 1 / p)); }
        act[n++] = i;
      }
      act.length = n;
    }
    // sombra propia: profundidad óptica hacia el sol y hacia arriba entre los puffs; oclusión por vecinos (de fuego_obj.js)
    const sx_ = sunW.x, sy_ = sunW.y, sz_ = sunW.z, na = act.length;
    for (let ii = 0; ii < na; ii++) {
      const i = act[ii], px = sP[i * 3], py = sP[i * 3 + 1], pz = sP[i * 3 + 2], ri = sR[i];
      let ts = 0, tu = 0, oc = 0;
      for (let jj = 0; jj < na; jj++) {
        if (jj === ii) continue;
        const j = act[jj], dx = sP[j * 3] - px, dy = sP[j * 3 + 1] - py, dz = sP[j * 3 + 2] - pz, rj = sR[j], r2 = rj * rj, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 900) continue;
        const den = sA[j] * 1.9 / (2 * rj);
        let s = dx * sx_ + dy * sy_ + dz * sz_, p2 = d2 - s * s;
        if (p2 < r2 && s > -rj) { const hh = Math.sqrt(r2 - p2); ts += den * Math.max(0, s + hh - Math.max(0, s - hh)) * (1 - p2 / r2); }
        s = dy; p2 = d2 - s * s;
        if (p2 < r2 && s > -rj) { const hh = Math.sqrt(r2 - p2); tu += den * Math.max(0, s + hh - Math.max(0, s - hh)) * (1 - p2 / r2); }
        const rr = 0.85 * (ri + rj); if (d2 < rr * rr) oc += sA[j] * (1 - Math.sqrt(d2) / rr);
      }
      sVis[i] = Math.exp(-ts); sSky[i] = Math.exp(-0.55 * tu); sAO[i] = 1 / (1 + 0.12 * oc);
    }
    // orden de atrás adelante y reparto: detrás de las llamas del hueco más cercano / delante
    for (const i of act) {
      const px = sP[i * 3], py = sP[i * 3 + 1], pz = sP[i * 3 + 2];
      sD[i] = (px - camW.x) * camF.x + (py - camW.y) * camF.y + (pz - camW.z) * camF.z;
      let best = 1e9, df = -1e9; for (const f of FL) { const d2 = (px - f.p.x) ** 2 + (py - f.p.y) ** 2 + (pz - f.p.z) ** 2; if (d2 < best) { best = d2; df = f.d; } }
      sDF[i] = df;
    }
    act.sort((a, b) => sD[b] - sD[a]);
    const LF_ = LU.filter(u => u.fuera);
    let nA = 0, nD = 0;
    for (const i of act) {
      const Hm = sD[i] > sDF[i] ? humoAtras : humoDelante, n = Hm === humoAtras ? nA++ : nD++;
      const px = sP[i * 3], py = sP[i * 3 + 1], pz = sP[i * 3 + 2];
      Hm.A.iPos.set([px, py, pz, sR[i]], n * 4);
      Hm.A.iLuz.set([sVis[i], sSky[i], sAO[i], sA[i]], n * 4);
      Hm.A.iVar.set([Math.cos(sAng[i]), Math.sin(sAng[i]), sCel[i], sAl[i]], n * 4);
      // luz del fuego: la suma de las luces de fuera (dirección de la más fuerte)
      let fI = 0, bx = 0, by = 1, bz = 0, bI = 0;
      for (const u of LF_) { const fx = u.L.position.x - px, fy = u.L.position.y - py, fz = u.L.position.z - pz, d2 = fx * fx + fy * fy + fz * fz, I = u.L.intensity / Math.max(d2, 0.35); fI += I; if (I > bI) { bI = I; const dl = Math.sqrt(d2) || 1; bx = fx / dl; by = fy / dl; bz = fz / dl; } }
      Hm.A.iFue.set([bx, by, bz, Math.min(1.2 * sunI, fI) * sVis[i] ** 0.3], n * 4);
      Hm.A.iNor.set([sN[i * 3], sN[i * 3 + 1], sN[i * 3 + 2], sSem[i]], n * 4);
    }
    for (const [Hm, n] of [[humoAtras, nA], [humoDelante, nD]]) { Hm.g.instanceCount = n; Hm.m.visible = n > 0; for (const nm in Hm.A) Hm.g.attributes[nm].needsUpdate = true; }
    // lo alto de la columna (para la cámara): donde llega un puff largo de 11 s
    { const a = 11, cz = TIPOS.llamas.cz * mix(0.5, 1, k), ae = Math.max(0, a - edad(Math.max(0, TJ.alero - (HU[0] ? HU[0].c.y + 0.6 : 4)), cz)), dr = gv(ae, 1.6);
      columnaLocal.set(Cb.x + Wx * dr, (HU[0] ? HU[0].c.y + 0.6 : 4) + subida(a, cz), Cb.z + Wz * dr); }
    // luz del sol, del cielo y del fuego para el humo
    if (sol) uH.uSunC.value.set(sol.color.r, sol.color.g, sol.color.b).multiplyScalar(sol.intensity);
    uH.uSunW.value.copy(sunW); uH.uT.value = t;
    if (env && scene) { _e.copy(scene.environmentRotation); _e.x *= -1; _e.y *= -1; _e.z *= -1; uH.uEnvRot.value.setFromMatrix4(_m4.makeRotationFromEuler(_e)); uH.uEnvInt.value = scene.environmentIntensity ?? 1; }
    if (LF_[0]) uH.uFueC.value.set(LF_[0].L.color.r, LF_[0].L.color.g, LF_[0].L.color.b);

    // ---- pavesas: suben con el aire caliente desde las lenguas de las ventanas, giran y se apagan
    let ne = 0;
    if (NE && LV_.length && k > 0.25) {
      for (let i = 0; i < NE; i++) {
        const L = mix(1.3, 2.8, rnd(i * 2.9 + seed * 5.1)), tt = t + rnd(i * 6.7 + seed * 1.3) * L, cyc = Math.floor(tt / L), a = tt - cyc * L;
        const r = j => rnd(i * 31.7 + cyc * 17.9 + j * 5.3 + seed * 0.71);
        const l = LL[LV_[Math.floor(r(1) * LV_.length) % LV_.length]];
        const Hn = HU[l.hi].n, Hs = HU[l.hi].s, h0 = l.h * mix(0.2, 0.8, r(2)), v0 = mix(1.6, 3.8, r(3)), lx = (r(4) - 0.5) * 1.2, lz = mix(0.1, 0.6, r(5));
        const x = l.b.x + l.ax.x * h0 + (Hs.x * lx + Hn.x * lz) * a + Wx * a * 0.6 + 0.1 * Math.sin(5.1 * a + r(6) * 9);
        const y = l.b.y + l.ax.y * h0 + v0 * a - 0.3 * a * a;
        const zq = l.b.z + l.ax.z * h0 + (Hs.z * lx + Hn.z * lz) * a + Wz * a * 0.3 + 0.1 * Math.cos(4.3 * a + r(7) * 9);
        const al = sm(0, 0.08, a) * (1 - sm(0.55, 1, a / L)) * sm(0.25, 0.6, k) * mix(0.6, 1, r(8));
        if (al < 0.02) continue;
        eP.set([x, y, zq, mix(0.002, 0.005, r(9))], ne * 4); eC.set([a / L, al], ne * 2); ne++;
      }
    }
    eg.instanceCount = ne; pavesas.visible = ne > 0; eg.attributes.iPos.needsUpdate = true; eg.attributes.iCol.needsUpdate = true;
    if (renderer) { renderer.getDrawingBufferSize(_sz); uP.uResY.value = _sz.y; }
    return out;
  }
  const out = { G, set, luces, columnaLocal, huecos: HU, lenguas: LL };
  set(0, null, { k: typeof opts.k === 'function' ? opts.k(0) : (opts.k ?? 1) });
  return out;
}
