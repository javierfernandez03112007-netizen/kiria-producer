// FUEGO DEL MOTOR del coche chocado (Rautek, Bomberados). three.js r170, de día, SIN postproceso (ni bloom, ni desenfoque,
// ni estelas). Llamas que salen por las rendijas del capó doblado (bajo del parabrisas, lados del capó, esquina aplastada,
// faro roto, bajo el paragolpes y paso de rueda) con lenguas grandes en la esquina del golpe; humo negro espeso que se
// aclara al subir (8–15 m) y se inclina con el viento; unas pocas pavesas; luces cálidas que parpadean; el vano encendido por
// dentro y la pintura chamuscada en la esquina.
// TODO es función de t (s): sin estado entre fotogramas y sin Math.random (los fotogramas se pintan desordenados en varias
// máquinas). El humo se calcula en la CPU cada fotograma (posición = f(semilla, t)), se ordena de atrás adelante y se
// ilumina como un volumen (sombra propia hacia el sol y hacia el cielo, calculada entre los puffs).
//
//   import { makeFuego } from './fuego_obj.js';
//   const F = makeFuego(R, { coche: CO, scene, renderer, viento: V(-1, 0, 0.35) });   // F.G va dentro de CO.G
//   cada fotograma, con la cámara ya puesta (y después de B.set): F.set(t, cam, { k: 1 });
//
// opts: coche (el de makeCoche, obligatorio), scene, renderer, viento (m/s, en el MUNDO; por defecto (−1, 0, 0,35)),
//       k (1), seed (1), humo (1: escala del número de puffs), luces (true), chamuscado (true), pavesas (true)
// set(t, cam, { k, viento }): k ∈ [0, 1] (0: solo algo de humo claro por las rendijas; 1: fuego completo) o una función
//       k(t): así el humo que ya ha salido conserva el color y la fuerza con que salió.
// Devuelve { G, set, luces (las PointLight), capoLocal (centro de las llamas), humoLocal (lo alto de la columna, cambia con
//       el viento), esquinaLocal (la esquina aplastada) } (puntos en el marco del coche: morro +X, conductor −Z, suelo y = 0).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

// medidas del coche (las de carretera_obj.js)
const COWL = 1.0, HOODF = 1.98, YBAY = 0.40, AXF = 1.40, RT = 0.33, RA = 0.372;

// ------------------------------------------------------------------ RUIDO 3D que se repite (64³, dos canales): las llamas
// evolucionan en el tiempo (tercera dimensión) en vez de deslizarse como una textura plana
let _ru3 = null;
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
  const t = new THREE.Data3DTexture(out, N, N, N);
  t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.unpackAlignment = 1; t.needsUpdate = true;
  return (_ru3 = t);
}

// ------------------------------------------------------------------ ATLAS DEL HUMO (2 × 2 puffs de 256²): cada puff es una
// unión suave de esferas (coliflor) con relieve de ruido. RG = normal (relieve, para iluminarlo como un volumen),
// B = grosor, A = opacidad con los bordes deshilachados.
function vn2(x, y, s) {      // ruido de valor 2D (sin repetir)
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

// ------------------------------------------------------------------ SHADERS
// Llamas: láminas que miran a la cámara girando alrededor de su eje (curvado arriba por el viento). En el fragmento, la
// forma sale de ruido 3D que sube y evoluciona: base limpia en la rendija, lenguas que se rompen arriba en trozos sueltos.
// Color en espacio de pantalla (sin mapa de tonos: así el núcleo es amarillo casi blanco sin quemarse) y mezcla
// «emisión + tapa lo de detrás» (One, OneMinusSrcAlpha): no se lava a blanco sobre el cielo como la mezcla aditiva.
const LV = /* glsl */`
attribute vec3 iBase, iAxis; attribute vec4 iDim;
uniform vec3 uCamL, uBend;
varying vec2 vXY; varying vec4 vDim;
void main() {
  float h = iDim.x, w = iDim.y, y = position.y + 0.5;
  float ys = y * 1.16 - 0.16;
  float yp = max(ys, 0.0);
  vec3 sp = iBase + iAxis * ys * h + uBend * yp * yp * h;
  vec3 tg = normalize(iAxis + uBend * 2.0 * yp);
  vec3 rt = cross(tg, uCamL - sp); float lr = length(rt); rt = lr > 1e-5 ? rt / lr : vec3(0.0, 0.0, 1.0);
  float hw = w * 2.7;
  vec3 p = sp + rt * position.x * 2.0 * hw;
  vXY = vec2(position.x * 2.0 * hw, ys * h); vDim = iDim;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const LF = /* glsl */`
uniform sampler3D tRu; uniform float uT;
varying vec2 vXY; varying vec4 vDim;
void main() {
  float h = vDim.x, w = vDim.y, s = vDim.z, I = vDim.w;
  float y = vXY.y / h, yy = clamp(y, 0.0, 1.0), x = vXY.x;
  float sc = 1.0 / (0.15 + 0.2 * h);              // teselas de ruido por metro
  float sp = 1.2 + 1.7 * sqrt(h);                 // velocidad de subida (m/s)
  // las formas grandes suben a la velocidad del gas; el detalle fino sube más despacio (sin desenfoque de movimiento,
  // si subiera igual cambiaría por completo de un fotograma al siguiente a 60 fps)
  float adv = uT * sp * sc * 0.62;
  vec3 q = vec3(x * sc * 1.3 + s * 5.3, vXY.y * sc * 0.62, uT * 0.5 + s * 9.7);
  vec2 n1 = texture(tRu, (q - vec3(0.0, adv, 0.0)) * 0.5).rg;
  vec2 n2 = texture(tRu, q * 1.45 + vec3((n1 - 0.5) * 0.6, 0.23 * uT) - vec3(0.0, adv * 0.75, 0.0)).rg;
  float n3 = texture(tRu, q * 3.3 + vec3(0.37, -adv * 1.1, 0.31 * uT)).r;
  float cx = (n1.r - 0.5) * 2.0 * w * pow(yy, 1.15);           // vaivén del eje de la lengua
  float hw = w * (1.0 - 0.82 * pow(yy, 0.75)) + 0.006;          // semiancho: ancho en la rendija, fino arriba
  float e = abs(x - cx) / hw;
  float v = (1.0 - e) * (1.0 - 0.8 * yy) + (n2.r - 0.5) * (0.42 + 1.25 * yy) + (n3 - 0.5) * (0.22 + 0.3 * yy) + (n1.g - 0.5) * 0.5 * yy;
  v -= smoothstep(0.55, 1.05, yy + (n2.g - 0.5) * 0.5) * 0.7;   // la punta se rompe en lenguas sueltas
  v *= smoothstep(-0.15, 0.0, y);
  float m = smoothstep(-0.03, 0.09, v) * I;                     // máscara (borde suave)
  if (m < 0.008) discard;
  float gl = smoothstep(0.0, 0.55, v) * (1.0 - 0.35 * yy);       // brillo dentro de la llama
  vec3 c = mix(vec3(0.93, 0.29, 0.035), vec3(1.0, 0.5, 0.09), smoothstep(0.0, 0.3, gl));
  c = mix(c, vec3(1.0, 0.72, 0.27), smoothstep(0.28, 0.62, gl));
  c = mix(c, vec3(1.0, 0.91, 0.66), smoothstep(0.62, 0.95, gl));
  float a = m * mix(0.32, 0.92, smoothstep(0.0, 0.5, gl));
  gl_FragColor = vec4(c * m * mix(0.6, 1.0, smoothstep(0.0, 0.35, gl)), a);
}`;
// Humo: sprites con el atlas; luz del sol (con la sombra propia de la columna, calculada en la CPU), del cielo (muestras del
// HDRI de la escena, la de arriba tapada por el humo de encima) y del fuego (desde abajo). Con mapa de tonos, como el resto.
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
  mv.xyz += normalize(-mv.xyz) * min(r * 0.45, max(0.0, dc - 0.4) * 0.4);   // hacia la cámara: que no se corte con la chapa
  vec2 q = position.xy * 2.0 * r;
  mv.xy += vec2(iVar.x * q.x - iVar.y * q.y, iVar.y * q.x + iVar.x * q.y);
  gl_Position = projectionMatrix * mv;
  float cel = iVar.z;
  vQ = position.xy; vC = vec2(mod(cel, 2.0), floor(cel * 0.5 + 0.01)) * 0.5;
  vRot = iVar.xy; vLuz = iLuz; vAlb = iVar.w;
  vLuz.w *= smoothstep(0.7, 1.8, dc / r);           // la cámara dentro de un puff: fuera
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
uniform sampler2D tPuf; uniform sampler3D tRu; uniform float uT; uniform vec3 uSunW, uSunC, uFueC;
varying vec2 vQ, vC; varying vec2 vRot; varying vec4 vLuz; varying float vAlb; varying vec3 vAmbU, vAmbD; varying vec4 vFue; varying vec3 vNc; varying float vSem;
#include <common>
void main() {
  // contorno deformado con ruido 3D (cada puff con su semilla, evoluciona despacio): que no se lea un disco
  vec2 wq = texture(tRu, vec3(vQ * 0.35 + vSem * 3.1, vSem * 7.3 + uT * 0.05)).rg - 0.5;
  vec2 ql = clamp(vQ + wq * 0.36, -0.5, 0.5);
  vec4 tx = texture2D(tPuf, (ql + 0.5) * 0.5 + vC);
  if (tx.a * vLuz.w < 0.004) discard;
  vec2 nn = texture(tRu, vec3(ql * 1.5 + vSem * 5.7, vSem * 2.9 + uT * 0.08)).rg;
  float a = smoothstep(0.0, 0.75, tx.a * 1.15 - 0.25 * nn.r - 0.03) * mix(0.75, 1.0, nn.g) * vLuz.w;
  if (a < 0.004) discard;
  vec2 nt = tx.rg * 2.0 - 1.0;
  vec3 nv = vec3(vRot.x * nt.x - vRot.y * nt.y, vRot.y * nt.x + vRot.x * nt.y, sqrt(max(0.0, 1.0 - dot(nt, nt))));
  vec3 nw = normalize(normalize((vec4(nv, 0.0) * viewMatrix).xyz) + vNc * 1.6);   // relieve del puff + forma de la columna
  float ndl = dot(nw, uSunW);
  float dif = clamp((ndl + 0.35) / 1.35, 0.0, 1.0) * mix(1.0, 0.65, tx.b * (1.0 - clamp(ndl, 0.0, 1.0)));
  vec3 amb = mix(vAmbD, vAmbU * vLuz.y, nw.y * 0.5 + 0.5) * vLuz.z;
  vec3 fue = uFueC * vFue.w * clamp(dot(nw, vFue.xyz) * 0.6 + 0.4, 0.0, 1.0);
  vec3 alb = vAlb * mix(vec3(1.0, 0.9, 0.8), vec3(1.0, 0.99, 0.97), smoothstep(0.08, 0.35, vAlb));
  gl_FragColor = vec4(alb * (uSunC * dif * vLuz.x + fue) * RECIPROCAL_PI + alb * amb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Pavesas: puntitos redondos (como mínimo 1 píxel, con menos opacidad), color de brasa que se enfría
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
// Brasas del vano (se ven por las rendijas): suelo del vano encendido, con ruido que cambia
const BV = /* glsl */`varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BF = /* glsl */`
uniform sampler3D tRu; uniform float uT, uK;
varying vec3 vP;
void main() {
  vec2 n = texture(tRu, vec3(vP.x * 1.6, vP.z * 1.6, uT * 0.35)).rg;
  float e = uK * (0.35 + 0.9 * n.r * n.r) * (0.55 + 0.45 * smoothstep(-0.4, 0.5, vP.z));
  vec3 c = mix(vec3(0.28, 0.05, 0.01), vec3(1.0, 0.5, 0.12), clamp(e, 0.0, 1.0));
  gl_FragColor = vec4(c * clamp(e * 1.3, 0.0, 1.0), 1.0);
}`;

// ------------------------------------------------------------------ LAS LLAMAS: dónde salen (marco del coche)
// tipo: [k0, k1] (con qué k aparece), lista de lenguas { b: base, ax: eje, h: alto (m), w: semiancho (m) }.
function lenguas(top, front, seed) {
  const L = [], r = (i, a) => rnd(seed * 17.3 + i * 9.31 + a * 1.77);
  const add = (tipo, b, ax, h, w, k0, k1, humo = 1) => L.push({ tipo, b, ax: ax.clone().normalize(), h, w, k0, k1, s: r(L.length, 0.5), humo,
    f1: mix(1.1, 2.4, r(L.length, 3)), f2: mix(3.2, 6.5, r(L.length, 4)), p1: r(L.length, 5) * TAU, p2: r(L.length, 6) * TAU });
  // 1 · ESQUINA DEL GOLPE (delante a la derecha, +Z): las lenguas grandes, 0,5–1,2 m sobre el capó
  const esq = [[1.80, 0.50, 1.15, 0.14], [1.68, 0.42, 0.95, 0.12], [1.90, 0.64, 0.85, 0.11], [1.74, 0.63, 1.05, 0.13], [1.57, 0.52, 0.72, 0.11],
    [1.93, 0.40, 0.78, 0.1], [1.62, 0.28, 0.6, 0.09], [1.86, 0.30, 0.92, 0.11], [1.70, 0.74, 0.7, 0.1], [1.50, 0.66, 0.55, 0.09]];
  esq.forEach(([x, z, h, w], i) => { const y = top(x, z) ?? 0.9; add('esquina', V(x, y - 0.04, z), V(0.1 * (r(i, 7) - 0.3), 1, 0.14 * (r(i, 8) - 0.2)), h * mix(0.85, 1.12, r(i, 9)), w, 0.3 + 0.05 * i, 0.82 + 0.015 * i, 2.2); });
  // 2 · BAJO DEL PARABRISAS (el borde de atrás del capó): hacia el cristal
  for (let i = 0; i < 9; i++) { const z = mix(-0.62, 0.64, (i + 0.5 * r(i, 11)) / 8.5), x = COWL + 0.035, y = top(x, z) ?? 0.95; add('cowl', V(x, y - 0.025, z), V(-0.22, 1, 0), mix(0.17, 0.4, r(i, 12)) * (1 - 0.35 * sm(0.2, -0.6, z)), mix(0.05, 0.085, r(i, 13)), 0.12 + 0.25 * sm(0.6, -0.6, z), 0.6 + 0.2 * sm(0.6, -0.6, z)); }
  // 3 · LADO DERECHO DEL CAPÓ (+Z, el del golpe) y 4 · LADO IZQUIERDO (−Z, el del conductor: menos)
  for (let i = 0; i < 7; i++) { const x = mix(1.12, 1.92, (i + 0.5 * r(i, 21)) / 6.5), z = 0.79, y = top(x, z - 0.03) ?? 0.9; add('ladoD', V(x, y - 0.02, z), V(0, 1, 0.28), mix(0.2, 0.52, r(i, 22)) * mix(0.75, 1, sm(1.1, 1.8, x)), mix(0.05, 0.09, r(i, 23)), 0.15, 0.65); }
  for (let i = 0; i < 4; i++) { const x = mix(1.45, 1.92, (i + 0.5 * r(i, 31)) / 3.5), z = -0.79, y = top(x, z + 0.03) ?? 0.9; add('ladoI', V(x, y - 0.02, z), V(0, 1, -0.22), mix(0.12, 0.28, r(i, 32)), mix(0.04, 0.065, r(i, 33)), 0.45, 0.95, 0.6); }
  // 5 · FARO ROTO (+Z) y la cara aplastada: salen hacia delante y suben lamiendo el frente
  for (let i = 0; i < 3; i++) { const z = mix(0.46, 0.74, i / 2), y = 0.76, x = (front(y, z) ?? 2.05) - 0.02; add('faro', V(x, y, z), V(0.4, 1, 0.08), mix(0.3, 0.48, r(i, 41)), mix(0.05, 0.07, r(i, 42)), 0.25, 0.75); }
  // 6 · BAJO EL PARAGOLPES (y el líquido que arde en el suelo)
  for (let i = 0; i < 4; i++) { const z = mix(0.12, 0.76, i / 3), x = (front(0.3, z) ?? 2.05) - 0.06; add('bajo', V(x, 0.2, z), V(0.3, 1, 0), mix(0.22, 0.38, r(i, 51)), mix(0.05, 0.075, r(i, 52)), 0.3, 0.8, 0.6); }
  for (let i = 0; i < 3; i++) { const z = mix(0.25, 0.78, i / 2), x = (front(0.3, z) ?? 2.05) + mix(-0.15, 0.06, r(i, 61)); add('charco', V(x, -0.01, z), V(0, 1, 0), mix(0.08, 0.16, r(i, 62)), mix(0.04, 0.075, r(i, 63)), 0.45, 0.9, 0.3); }
  // 7 · PASO DE RUEDA DELANTERO (+Z): por arriba, entre la rueda y el paso
  for (let i = 0; i < 3; i++) { const dx = [-0.24, 0.04, 0.27][i], x = AXF + dx, y = RT + Math.sqrt(RA * RA - dx * dx) - 0.03; add('rueda', V(x, y, 0.86), V(0.05, 1, 0.3), mix(0.2, 0.36, r(i, 71)), mix(0.04, 0.065, r(i, 72)), 0.4, 0.9, 0.5); }
  // 8 · DENTRO DEL VANO (solo se ven por las rendijas)
  for (let i = 0; i < 4; i++) { const x = mix(1.2, 1.85, r(i, 81)), z = mix(-0.25, 0.5, r(i, 82)); add('vano', V(x, YBAY + 0.06, z), V(0, 1, 0), mix(0.32, 0.46, r(i, 83)), mix(0.1, 0.14, r(i, 84)), 0.15, 0.6, 0); }
  return L;
}

// ================================================================== makeFuego
export function makeFuego(R, opts = {}) {
  const CO = opts.coche; if (!CO || !CO.G) throw new Error('makeFuego: falta opts.coche (makeCoche)');
  const scene = opts.scene, seed = opts.seed ?? 1;
  const G = new THREE.Group(); G.name = 'fuego'; CO.G.add(G);
  const viento = (opts.viento || V(-1, 0, 0.35)).clone();
  const ru = ruido3D(), puf = atlasHumo();

  // ---------------- la chapa: alturas (rayos hacia abajo) y la cara del morro (rayos hacia atrás), en el marco del coche
  CO.G.updateMatrixWorld(true);
  const mallas = []; CO.G.children.forEach(m => { if (m.isMesh && m.geometry && m.geometry.attributes.aDano) mallas.push(m); });
  const rc = new THREE.Raycaster(), Mw = CO.G.matrixWorld.clone(), Mi = Mw.clone().invert();
  const rayo = (o, d) => { rc.set(o.clone().applyMatrix4(Mw), d.clone().transformDirection(Mw)); rc.far = 8; const h = mallas.length ? rc.intersectObjects(mallas, false) : []; return h.length ? h[0].point.clone().applyMatrix4(Mi) : null; };
  const top = (x, z) => { const p = rayo(V(x, 2.5, z), V(0, -1, 0)); return p ? p.y : null; };
  const front = (y, z) => { const p = rayo(V(3.6, y, z), V(-1, 0, 0)); return p ? p.x : null; };
  const LL = lenguas(top, front, seed);
  const NL = LL.length;
  let wTot = 0; LL.forEach(l => { wTot += l.h * l.w * l.humo; });
  // puntos para la cámara
  const capoLocal = V(0, 0, 0); { let ws = 0; LL.filter(l => l.tipo === 'esquina').forEach(l => { capoLocal.addScaledVector(l.b.clone().addScaledVector(l.ax, l.h * 0.35), l.h); ws += l.h; }); capoLocal.multiplyScalar(1 / ws); }
  const esquinaLocal = V((front(0.72, 0.72) ?? 2.0) - 0.05, 0.75, 0.74);
  const C0 = capoLocal.clone().setY(capoLocal.y + 0.25);      // eje de la columna de humo (abajo)

  // ---------------- LLAMAS: un InstancedMesh (cada lengua, una lámina), ordenadas de atrás adelante cada fotograma
  const lg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1, 1, 12);
  lg.index = pl.index; lg.setAttribute('position', pl.getAttribute('position'));
  const aB = new Float32Array(NL * 3), aA = new Float32Array(NL * 3), aD = new Float32Array(NL * 4);
  lg.setAttribute('iBase', new THREE.InstancedBufferAttribute(aB, 3)); lg.setAttribute('iAxis', new THREE.InstancedBufferAttribute(aA, 3)); lg.setAttribute('iDim', new THREE.InstancedBufferAttribute(aD, 4));
  lg.instanceCount = 0;
  const uL = { tRu: { value: ru }, uT: { value: 0 }, uCamL: { value: V() }, uBend: { value: V() } };
  const llamas = new THREE.Mesh(lg, new THREE.ShaderMaterial({ uniforms: uL, vertexShader: LV, fragmentShader: LF, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  llamas.frustumCulled = false; llamas.renderOrder = 22; llamas.name = 'llamas'; G.add(llamas);

  // ---------------- HUMO: dos InstancedMesh (lo de detrás de las llamas y lo de delante), mismos buffers de tamaño máximo
  const NS = Math.round(420 * (opts.humo ?? 1));
  const env = scene && scene.environment && scene.environment.mapping === THREE.CubeUVReflectionMapping ? scene.environment : null;
  const defs = {};
  if (env) { const Hh = env.image.height, mm = Math.log2(Hh) - 2; defs.ENVMAP_TYPE_CUBE_UV = ''; defs.CUBEUV_TEXEL_WIDTH = 1 / (3 * Math.max(Math.pow(2, mm), 7 * 16)); defs.CUBEUV_TEXEL_HEIGHT = 1 / Hh; defs.CUBEUV_MAX_MIP = mm.toFixed(1); }
  const uH = { tPuf: { value: puf }, tRu: { value: ru }, uT: { value: 0 }, envMap: { value: env }, uEnvRot: { value: new THREE.Matrix3() }, uEnvInt: { value: 1 }, uAmbU: { value: V(0.9, 1.0, 1.1) }, uAmbD: { value: V(0.25, 0.22, 0.18) },
    uSunW: { value: V(0, 1, 0) }, uSunC: { value: V(3, 3, 3) }, uFueC: { value: V(1, 0.5, 0.18) } };
  const matH = new THREE.ShaderMaterial({ uniforms: uH, defines: defs, vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false });
  const mkHumo = (ord, nombre) => {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1);
    g.index = p.index; g.setAttribute('position', p.getAttribute('position'));
    const A = { iPos: new Float32Array(NS * 4), iLuz: new Float32Array(NS * 4), iVar: new Float32Array(NS * 4), iFue: new Float32Array(NS * 4), iNor: new Float32Array(NS * 4) };
    for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, matH); m.frustumCulled = false; m.renderOrder = ord; m.name = nombre; G.add(m);
    return { m, g, A };
  };
  const humoAtras = mkHumo(21, 'humo_detras'), humoDelante = mkHumo(23, 'humo_delante');

  // ---------------- PAVESAS
  const NE = opts.pavesas === false ? 0 : 30;
  const eg = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1); eg.index = p.index; eg.setAttribute('position', p.getAttribute('position')); }
  const eP = new Float32Array(Math.max(1, NE) * 4), eC = new Float32Array(Math.max(1, NE) * 2);
  eg.setAttribute('iPos', new THREE.InstancedBufferAttribute(eP, 4).setUsage(THREE.DynamicDrawUsage)); eg.setAttribute('iCol', new THREE.InstancedBufferAttribute(eC, 2).setUsage(THREE.DynamicDrawUsage));
  eg.instanceCount = 0;
  const uP = { uResY: { value: 1920 } };
  const pavesas = new THREE.Mesh(eg, new THREE.ShaderMaterial({ uniforms: uP, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  pavesas.frustumCulled = false; pavesas.renderOrder = 24; pavesas.name = 'pavesas'; G.add(pavesas);

  // ---------------- el VANO encendido por dentro (se ve por las rendijas)
  const uB = { tRu: { value: ru }, uT: { value: 0 }, uK: { value: 1 } };
  const brasas = new THREE.Mesh(new THREE.PlaneGeometry(HOODF - COWL - 0.12, 1.12).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uB, vertexShader: BV, fragmentShader: BF, toneMapped: false }));
  brasas.geometry.translate((COWL + HOODF) / 2, YBAY + 0.012, 0.04); brasas.name = 'brasas_vano'; G.add(brasas);

  // ---------------- PINTURA CHAMUSCADA en la esquina del golpe: capa fina pegada al capó y a la aleta (4 mm por encima),
  // negra en el centro (sin pintura, quemada), parda con ampollas alrededor y borde irregular
  let chamusca = null;
  if (opts.chamuscado !== false && mallas.length) {
    const nx = 12, nz = 9, x0 = 1.4, x1 = 2.04, z0 = 0.1, z1 = 0.86, pos = [], uv = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = mix(x0, x1, i / nx), z = mix(z0, z1, j / nz), y = top(x, z); pos.push(x, (y ?? 0.86) + 0.004, z); uv.push(i / nx, j / nz); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 2, d = a + nx + 1; idx.push(a, d, b, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d'), im = cx.createImageData(256, 256);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      const u = i / 255, v = j / 255, x = mix(x0, x1, u), z = mix(z0, z1, v);
      const d = Math.hypot((x - 1.86) / 0.36, (z - 0.56) / 0.34) + 0.55 * (fbm2(u * 7, v * 7, 41) - 0.5), n = fbm2(u * 26, v * 26, 43);
      const q = (j * 256 + i) * 4, quem = 1 - sm(0.35, 0.75, d), halo = 1 - sm(0.7, 1.05, d);
      const col = [mix(mix(0.30, 0.23, n), 0.035, quem), mix(mix(0.25, 0.19, n), 0.03, quem), mix(mix(0.2, 0.15, n), 0.028, quem)];
      im.data[q] = Math.round(Math.pow(col[0], 1 / 2.2) * 255); im.data[q + 1] = Math.round(Math.pow(col[1], 1 / 2.2) * 255); im.data[q + 2] = Math.round(Math.pow(col[2], 1 / 2.2) * 255);
      im.data[q + 3] = Math.round(cl(halo * (0.55 + 0.45 * quem) * (0.75 + 0.5 * n)) * 255);
    }
    cx.putImageData(im, 0, 0);
    const tc = new THREE.CanvasTexture(cv); tc.colorSpace = THREE.SRGBColorSpace;
    chamusca = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tc, roughness: 0.92, metalness: 0.05, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    chamusca.name = 'chamuscado'; chamusca.renderOrder = 1; chamusca.receiveShadow = true; G.add(chamusca);
  }

  // ---------------- LUCES: arriba en la esquina (capó, parabrisas, asfalto, personas) y abajo delante (suelo, rueda, bionda)
  const luces = [];
  if (opts.luces !== false) {
    const l1 = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.52, 0.2), 0, 16, 2); l1.name = 'fuego_luz'; G.add(l1); luces.push(l1);
    const l2 = new THREE.PointLight(new THREE.Color().setRGB(1.0, 0.45, 0.15), 0, 7, 2); l2.name = 'fuego_luz_baja'; G.add(l2); luces.push(l2);
  }
  const L1p = capoLocal.clone().add(V(0, 0.85, 0)), L2p = V(2.12, 0.3, 0.5);
  let areaMax = 0, areaBMax = 0; LL.forEach(l => { if (l.tipo !== 'vano') { areaMax += l.h * l.w; if (['bajo', 'charco', 'faro', 'rueda'].includes(l.tipo)) areaBMax += l.h * l.w; } });

  // el sol de la escena (la DirectionalLight que pone R.entorno / makeBarranco)
  let sol = null; if (scene) scene.traverse(o => { if (o.isDirectionalLight && !sol) sol = o; });

  // ---------------- buffers de trabajo
  const hEf = new Float32Array(NL), ordL = [], camL = V(), camF = V(), Wl = V(), sunL = V(0, 1, 0), sunW = V(0, 1, 0), tmp = V();
  const qInv = new THREE.Quaternion(), _m3 = new THREE.Matrix3(), _m4 = new THREE.Matrix4(), _e = new THREE.Euler();
  const sP = new Float32Array(NS * 3), sR = new Float32Array(NS), sA = new Float32Array(NS), sAl = new Float32Array(NS), sAng = new Float32Array(NS), sCel = new Float32Array(NS), sD = new Float32Array(NS);
  const sVis = new Float32Array(NS), sSky = new Float32Array(NS), sAO = new Float32Array(NS), sN = new Float32Array(NS * 3), sSem = new Float32Array(NS), act = [], cum = new Float32Array(NL);
  const humoLocal = V();
  const plume = kb => ({ cz: mix(0.75, 2.3, kb), r0: mix(0.1, 0.2, kb), dr: mix(0.11, 0.155, kb), tau: mix(0.6, 1.4, kb) });
  const subida = (a, cz) => cz * (Math.pow(a + 0.12, 0.75) - 0.2045);

  function set(t, cam, o = {}) {
    const kAt = typeof o.k === 'function' ? o.k : (() => cl(o.k ?? opts.k ?? 1));
    const k = cl(kAt(t));
    if (o.viento) viento.copy(o.viento);
    CO.G.updateMatrixWorld(true);
    CO.G.getWorldQuaternion(qInv).invert();
    Wl.copy(viento).applyQuaternion(qInv); Wl.y = 0;
    if (cam) { cam.updateMatrixWorld(); camL.setFromMatrixPosition(cam.matrixWorld); CO.G.worldToLocal(camL); cam.getWorldDirection(camF).applyQuaternion(qInv); }
    if (sol) { sunW.copy(sol.position).sub(sol.target.position).normalize(); sunL.copy(sunW).applyQuaternion(qInv); }

    // ---- llamas: alto de cada lengua (k y su latido), orden de atrás adelante
    ordL.length = 0; let area = 0, areaB = 0;
    for (let i = 0; i < NL; i++) {
      const l = LL[i], kk = sm(l.k0, l.k1, k);
      const lat = 0.8 + 0.2 * (0.62 * Math.sin(TAU * l.f1 * t + l.p1) + 0.38 * Math.sin(TAU * l.f2 * t + l.p2));
      hEf[i] = l.h * kk * lat;
      if (hEf[i] > 0.012) { ordL.push(i); if (l.tipo !== 'vano') { area += hEf[i] * l.w; if (l.tipo === 'bajo' || l.tipo === 'charco' || l.tipo === 'faro' || l.tipo === 'rueda') areaB += hEf[i] * l.w; } }
    }
    const dep = i => (LL[i].b.x - camL.x) * camF.x + (LL[i].b.y + hEf[i] * 0.4 - camL.y) * camF.y + (LL[i].b.z - camL.z) * camF.z;
    ordL.sort((a, b) => dep(b) - dep(a));
    ordL.forEach((i, n) => { const l = LL[i]; aB.set([l.b.x, l.b.y, l.b.z], n * 3); aA.set([l.ax.x, l.ax.y, l.ax.z], n * 3); aD.set([hEf[i], l.w * mix(0.55, 1, sm(l.k0, l.k1, k)), l.s, sm(l.k0, l.k0 + 0.12, k)], n * 4); });
    lg.instanceCount = ordL.length;
    for (const nm of ['iBase', 'iAxis', 'iDim']) lg.attributes[nm].needsUpdate = true;
    uL.uT.value = t; uL.uCamL.value.copy(camL); uL.uBend.value.copy(Wl).multiplyScalar(0.1);
    llamas.visible = ordL.length > 0;
    const dF = (C0.x - camL.x) * camF.x + (C0.y - 0.15 - camL.y) * camF.y + (C0.z - camL.z) * camF.z;

    // ---- luces: siguen al tamaño de las llamas (su latido) y un parpadeo rápido
    const fl = 1 + 0.07 * Math.sin(TAU * 8.3 * t + 0.4) + 0.05 * Math.sin(TAU * 12.9 * t + 1.9) + 0.04 * Math.sin(TAU * 5.1 * t + 2.6);
    const I1 = 2.4 * (area / areaMax) * fl, I2 = 0.14 * (areaB / areaBMax) * fl;
    if (luces[0]) { luces[0].intensity = I1; luces[0].position.copy(L1p).add(tmp.set(0.05 * Math.sin(TAU * 2.3 * t), 0.06 * Math.sin(TAU * 1.7 * t + 1), 0.05 * Math.cos(TAU * 2.9 * t))); }
    if (luces[1]) { luces[1].intensity = I2; luces[1].position.copy(L2p).add(tmp.set(0.03 * Math.sin(TAU * 3.1 * t + 2), 0.03 * Math.sin(TAU * 2.2 * t), 0.04 * Math.sin(TAU * 2.6 * t + 1))); }
    uB.uT.value = t; uB.uK.value = sm(0.1, 0.7, k) * fl; brasas.visible = k > 0.08;

    // ---- humo: cada puff nace en la punta de una lengua (más en las grandes), sube como una columna caliente
    let c = 0; for (let i = 0; i < NL; i++) { c += LL[i].h * LL[i].w * LL[i].humo; cum[i] = c / wTot; }
    act.length = 0;
    const W = Math.hypot(Wl.x, Wl.z), wx = W > 1e-6 ? Wl.x / W : 1, wz = W > 1e-6 ? Wl.z / W : 0;
    for (let i = 0; i < NS; i++) {
      const corto = rnd(i * 2.37 + seed * 1.9) < 0.38, L = corto ? mix(1.7, 2.8, rnd(i * 1.71 + seed * 3.3)) : mix(8.0, 11.5, rnd(i * 1.71 + seed * 3.3)), tt = t + rnd(i * 4.13 + seed) * L, cyc = Math.floor(tt / L), a = tt - cyc * L, tb = t - a;
      const r = j => rnd(i * 13.37 + cyc * 71.17 + j * 3.91 + seed * 0.37);
      const kb = cl(kAt(tb)), P = plume(kb);
      // fuente: una lengua al azar (pesada por su tamaño), en su punta según el k de cuando nació
      const u = r(1); let li = 0; while (li < NL - 1 && cum[li] < u) li++;
      const l = LL[li], kk = sm(l.k0, l.k1, kb), hs = l.h * kk * mix(0.4, 0.85, r(2));
      const sx = l.b.x + l.ax.x * hs, sy = l.b.y + l.ax.y * hs, sz = l.b.z + l.ax.z * hs;
      const z = subida(a, P.cz * mix(0.85, 1.15, r(3))), Rz = P.r0 + P.dr * z, fus = Math.exp(-z / 1.3);
      const dr = W * (a - P.tau * (1 - Math.exp(-a / P.tau)));
      const rho = Math.sqrt(r(4)) * 0.85, psi = r(5) * TAU + (r(6) - 0.5) * 0.6 * a, wob = 0.22 * Rz;
      const ox = Rz * rho * Math.cos(psi) + wob * Math.sin(1.7 * a + 7 * r(7)), oz = Rz * rho * Math.sin(psi) + wob * Math.cos(1.3 * a + 5 * r(8));
      sP[i * 3] = C0.x + (sx - C0.x) * fus + wx * dr + ox;
      sP[i * 3 + 1] = sy + z;
      sP[i * 3 + 2] = C0.z + (sz - C0.z) * fus + wz * dr + oz;
      { const ny = Rz * (0.35 + 0.6 * sm(0.55, 1, a / L)), nl = Math.hypot(ox, ny, oz) || 1; sN[i * 3] = ox / nl; sN[i * 3 + 1] = ny / nl; sN[i * 3 + 2] = oz / nl; }
      sR[i] = (0.1 + 0.78 * Rz) * mix(0.8, 1.25, r(9)) * mix(0.6, 1, sm(0, 0.3, a));
      const fin = mix(0.42, 1, kb);
      sA[i] = mix(0.24, 0.66, kb) * sm(0, 0.1, a) * (1 - sm(corto ? 0.45 : 0.6 * fin, corto ? 1 : fin, a / L)) * mix(1, 0.5, sm(2, 12, z)) * (corto ? 0.8 : 1);
      let al = mix(mix(0.5, 0.065, kb), mix(0.55, 0.3, kb), sm(1.5, 11, z)) * mix(0.8, 1.25, r(10));
      if (r(11) < 0.1 * kb) al = mix(al, 0.24, 0.5);
      sAl[i] = al; sSem[i] = r(15); sAng[i] = r(12) * TAU + (r(13) - 0.5) * 0.5 * a; sCel[i] = Math.floor(r(14) * 4);
      if (sA[i] > 0.004) act.push(i);
    }
    // sombra propia: profundidad óptica hacia el sol y hacia arriba (cielo) entre los puffs; oclusión por vecinos
    const sx_ = sunL.x, sy_ = sunL.y, sz_ = sunL.z, na = act.length;
    for (let ii = 0; ii < na; ii++) {
      const i = act[ii], px = sP[i * 3], py = sP[i * 3 + 1], pz = sP[i * 3 + 2], ri = sR[i];
      let ts = 0, tu = 0, oc = 0;
      for (let jj = 0; jj < na; jj++) {
        if (jj === ii) continue;
        const j = act[jj], dx = sP[j * 3] - px, dy = sP[j * 3 + 1] - py, dz = sP[j * 3 + 2] - pz, rj = sR[j], r2 = rj * rj, d2 = dx * dx + dy * dy + dz * dz;
        const den = sA[j] * 1.9 / (2 * rj);
        let s = dx * sx_ + dy * sy_ + dz * sz_, p2 = d2 - s * s;
        if (p2 < r2 && s > -rj) { const hh = Math.sqrt(r2 - p2); ts += den * Math.max(0, s + hh - Math.max(0, s - hh)) * (1 - p2 / r2); }
        s = dy; p2 = d2 - s * s;
        if (p2 < r2 && s > -rj) { const hh = Math.sqrt(r2 - p2); tu += den * Math.max(0, s + hh - Math.max(0, s - hh)) * (1 - p2 / r2); }
        const rr = 0.85 * (ri + rj); if (d2 < rr * rr) oc += sA[j] * (1 - Math.sqrt(d2) / rr);
      }
      sVis[i] = Math.exp(-ts); sSky[i] = Math.exp(-0.55 * tu); sAO[i] = 1 / (1 + 0.12 * oc);
    }
    // orden de atrás adelante y reparto: detrás de las llamas / delante
    for (const i of act) sD[i] = (sP[i * 3] - camL.x) * camF.x + (sP[i * 3 + 1] - camL.y) * camF.y + (sP[i * 3 + 2] - camL.z) * camF.z;
    act.sort((a, b) => sD[b] - sD[a]);
    const Lw = luces[0] ? luces[0].position : L1p, If = luces[0] ? luces[0].intensity : 0;
    let nA = 0, nD = 0;
    for (const i of act) {
      const H = sD[i] > dF ? humoAtras : humoDelante, n = H === humoAtras ? nA++ : nD++;
      H.A.iPos.set([sP[i * 3], sP[i * 3 + 1], sP[i * 3 + 2], sR[i]], n * 4);
      H.A.iLuz.set([sVis[i], sSky[i], sAO[i], sA[i]], n * 4);
      H.A.iVar.set([Math.cos(sAng[i]), Math.sin(sAng[i]), sCel[i], sAl[i]], n * 4);
      const fx = Lw.x - sP[i * 3], fy = Lw.y - sP[i * 3 + 1], fz = Lw.z - sP[i * 3 + 2], d2 = fx * fx + fy * fy + fz * fz, dl = Math.sqrt(d2) || 1;
      H.A.iFue.set([fx / dl, fy / dl, fz / dl, Math.min(2.5, If / Math.max(d2, 0.35)) * sVis[i] ** 0.3], n * 4);
      H.A.iNor.set([sN[i * 3], sN[i * 3 + 1], sN[i * 3 + 2], sSem[i]], n * 4);
    }
    for (const [H, n] of [[humoAtras, nA], [humoDelante, nD]]) { H.g.instanceCount = n; H.m.visible = n > 0; for (const nm in H.A) H.g.attributes[nm].needsUpdate = true; }
    // lo alto de la columna (para la cámara): donde llega un puff de 9 s
    { const P = plume(k), a = 9, z = subida(a, P.cz), dr = W * (a - P.tau * (1 - Math.exp(-a / P.tau))); humoLocal.set(C0.x + wx * dr, C0.y + z, C0.z + wz * dr); }
    // luz del sol, del cielo y del fuego para el humo
    if (sol) { uH.uSunC.value.set(sol.color.r, sol.color.g, sol.color.b).multiplyScalar(sol.intensity); }
    uH.uSunW.value.copy(sunW); uH.uT.value = t;
    if (env && scene) { _e.copy(scene.environmentRotation); _e.x *= -1; _e.y *= -1; _e.z *= -1; uH.uEnvRot.value.setFromMatrix4(_m4.makeRotationFromEuler(_e)); uH.uEnvInt.value = scene.environmentIntensity ?? 1; }
    if (luces[0]) uH.uFueC.value.set(luces[0].color.r, luces[0].color.g, luces[0].color.b);

    // ---- pavesas: suben con el aire caliente, giran y se apagan
    let ne = 0;
    if (NE && k > 0.25) {
      for (let i = 0; i < NE; i++) {
        const L = mix(1.1, 2.3, rnd(i * 2.9 + seed * 5.1)), tt = t + rnd(i * 6.7 + seed * 1.3) * L, cyc = Math.floor(tt / L), a = tt - cyc * L;
        const r = j => rnd(i * 31.7 + cyc * 17.9 + j * 5.3 + seed * 0.71);
        const u = r(1); let li = 0; while (li < NL - 1 && cum[li] < u) li++;
        const l = LL[li]; if (l.tipo === 'vano') continue;
        const h0 = l.h * mix(0.1, 0.7, r(2)), v0 = mix(1.3, 3.4, r(3)), lx = (r(4) - 0.5) * 1.1, lz = (r(5) - 0.5) * 1.1;
        const x = l.b.x + l.ax.x * h0 + lx * a + Wl.x * a * 0.8 + 0.08 * Math.sin(5.1 * a + r(6) * 9);
        const y = l.b.y + l.ax.y * h0 + v0 * a - 0.35 * a * a;
        const z = l.b.z + l.ax.z * h0 + lz * a + Wl.z * a * 0.8 + 0.08 * Math.cos(4.3 * a + r(7) * 9);
        const al = sm(0, 0.08, a) * (1 - sm(0.55, 1, a / L)) * sm(0.25, 0.6, k) * mix(0.6, 1, r(8));
        if (al < 0.02) continue;
        eP.set([x, y, z, mix(0.0018, 0.0042, r(9))], ne * 4); eC.set([a / L, al], ne * 2); ne++;
      }
    }
    eg.instanceCount = ne; pavesas.visible = ne > 0; eg.attributes.iPos.needsUpdate = true; eg.attributes.iCol.needsUpdate = true;
    if (renderer0) { const s = new THREE.Vector2(); renderer0.getDrawingBufferSize(s); uP.uResY.value = s.y; }
    return out;
  }
  const renderer0 = opts.renderer || null;
  const out = { G, set, luces, capoLocal, humoLocal, esquinaLocal, lenguas: LL };
  set(0, null, { k: opts.k ?? 1 });
  return out;
}
