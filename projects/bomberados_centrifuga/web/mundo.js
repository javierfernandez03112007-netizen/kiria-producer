// EL MUNDO de «¡Ni una gota!» (módulo A de PLAN_ESCENA.md): atardecer, un río ancho que corre y REFLEJA, la ribera con cañas y
// hierbas, el camión de bomberos con el hueco trasero de la bomba (persiana que sube), la casa ardiendo (chalet_obj.js y
// fuego_casa.js de bomberados_perro, sin su calle, y con el tejado en llamas) y los pinos. Metros; la cámara, sobre el río, mira a −Z.
//   const M = await makeMundo(R, { scene, renderer });
//   M.set(t, cam, { k })     // k(t): 0–1, la fuerza del fuego (función); con la cámara ya puesta
//   M.persiana(u) · M.palanca(u) · M.reflejar(cam)  (el pase del reflejo; true si se ve el río) · M.hT(x, z) altura del suelo
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeChalet } from '../../bomberados_perro/web/chalet_obj.js';
import { makeFuegoCasa } from '../../bomberados_perro/web/fuego_casa.js';
import { camion } from './camion.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fb = (x, y) => n2(x, y) * 0.55 + n2(x * 2.07 + 5.1, y * 2.07 + 1.7) * 0.3 + n2(x * 4.13 + 9.2, y * 4.13 + 3.3) * 0.15;
const PH = '../../../bomberados/plantillas/realismo/cache/ph/';

// ruido GLSL común (z…: no choca con el del chalet, ch…) y uniformes que comparten la fachada, el suelo y las pavesas
const GL_Z = `
float zH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float zN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(zH(i), zH(i + vec2(1.0, 0.0)), f.x), mix(zH(i + vec2(0.0, 1.0)), zH(i + vec2(1.0, 1.0)), f.x), f.y); }
float zF(vec2 p){ return zN(p) * 0.54 + zN(p * 2.07 + 5.1) * 0.29 + zN(p * 4.13 + 9.2) * 0.17; }`;
const ZU = { uTz: { value: 0 }, uFk: { value: 1 }, uMo: { value: new THREE.Vector2(0, 6) }, zFv: { value: [] }, zHv: { value: [] }, zVw: { value: [] },
  uBr: { value: new THREE.Color(0.135, 0.108, 0.150) } };                  // uBr: la bruma del horizonte (lineal): cielo, montes, pinar y campo se funden con ella

export const YRIO = -0.75;
// la casa: dónde está y a qué escala (la fachada mira al río); el tejado en llamas, aparte y más grande
export const CASA = { O: V(-1.6, 0, -20), S: 1.16 };
// el borde de la ribera (z donde empieza a bajar): recto junto al mangote, sinuoso lejos
export const borde = x => 2.4 + sm(3.2, 8, Math.abs(x)) * (1.9 * fb(x * 0.13 + 4, 2.2) - 0.75);
export function hT(x, z) {
  const d = z - borde(x), pad = 1 - sm(3.4, 6, Math.abs(x)) * 1;
  let y = d <= 0 ? 0 : -0.9 * sm(0, 1.6, d) - 1.5 * sm(1.5, 6.5, d);
  y += (1 - pad) * 0.16 * (fb(x * 0.35, z * 0.35) - 0.45) * sm(-30, -12, z);
  if (z > 22) y = mx(y, 0.5 + 0.5 * fb(x * 0.1, 7), sm(23, 29, z));
  const X = (x - CASA.O.x) / CASA.S, Z = (z - CASA.O.z) / CASA.S;
  if (Math.abs(X) < 9.4 && Z > -19 && Z < 5.6) y -= 0.12;                       // debajo de la parcela del chalet
  return y;
}

// ------------------------------------------------------------------ manguera (de equipo.js de bomberados_diametros, con el suelo de aquí)
export class Manguera {
  constructor(mat, d, o = {}) {
    const NS = o.NS ?? 200, NR = o.NR ?? 12; this.NS = NS; this.NR = NR;
    const r = (d + 9) / 2000 * (o.gordo ?? 1); this.RH = r; this.RA = 1.55 * r; this.RB = 0.24 * r;
    const nv = NS * (NR + 1); this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.uv = new Float32Array(nv * 2);
    const idx = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  set(pts, P) {
    const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), { NS, NR } = this, L = C.getLength(), Q = C.getSpacedPoints(NS - 1), tg = V(), sd = V(), up = V(), pv = V(1, 0, 0);
    for (let i = 0; i < NS; i++) {
      const s = L * i / (NS - 1), p = Q[i];
      tg.copy(Q[Math.min(NS - 1, i + 1)]).sub(Q[Math.max(0, i - 1)]).normalize(); sd.crossVectors(tg, UP); if (sd.lengthSq() < 0.02) sd.copy(pv); sd.normalize(); pv.copy(sd); up.crossVectors(sd, tg).normalize();
      const pp = cl(P(s, L)), a = mx(this.RA, this.RH, pp), b = mx(this.RB, this.RH, pp), cy = Math.max(p.y, hT(p.x, p.z) + b);
      for (let j = 0; j <= NR; j++) {
        const th = j / NR * TAU, co = Math.cos(th), si = Math.sin(th), o = i * (NR + 1) + j;
        this.pos[o * 3] = p.x + sd.x * a * co + up.x * b * si; this.pos[o * 3 + 1] = cy + sd.y * a * co + up.y * b * si; this.pos[o * 3 + 2] = p.z + sd.z * a * co + up.z * b * si;
        let nx = sd.x * co / a + up.x * si / b, ny = sd.y * co / a + up.y * si / b, nz = sd.z * co / a + up.z * si / b; const l = Math.hypot(nx, ny, nz) || 1;
        this.nor[o * 3] = nx / l; this.nor[o * 3 + 1] = ny / l; this.nor[o * 3 + 2] = nz / l; this.uv[o * 2] = s * 3.2; this.uv[o * 2 + 1] = j / NR;
      }
    }
    for (const k of ['position', 'normal', 'uv']) this.mesh.geometry.attributes[k].needsUpdate = true;
  }
}

// ------------------------------------------------------------------ el terreno: malla con la densidad donde se mira
function terreno(R, scene) {
  const ej = (c, d0, n0, k, max) => { const a = [0]; let d = d0; while (a[a.length - 1] < max) { if (a.length > n0) d *= k; a.push(a[a.length - 1] + d); } return a.map(v => c + v); };
  const xs = [...ej(0, 0.34, 34, 1.13, 190).map(v => -v).reverse().slice(0, -1), ...ej(0, 0.34, 34, 1.13, 190)];
  const zs = [...ej(3.4, 0.17, 18, 1.12, 210).map(v => 6.8 - v).reverse().slice(0, -1), ...ej(3.4, 0.17, 18, 1.12, 40)];
  const nx = xs.length, nz = zs.length;
  const mk = (alfa, mat, m, dy) => {
    const p = [], uv = [], c = [], idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], y = hT(x, z); p.push(x, y + dy, z); uv.push(x / m, z / m);
      const [r, g, b, a] = alfa(x, z, y); c.push(r, g, b, a);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; if (alfa.solo && Math.max(c[a * 4 + 3], c[b * 4 + 3], c[d * 4 + 3], c[e * 4 + 3]) < 0.01) continue; if (alfa.tapa && [a, b, d, e].every(q => alfa.tapa(p[q * 3], p[q * 3 + 2], p[q * 3 + 1])[3] > 0.999)) continue; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.receiveShadow = true; scene.add(o); return o;
  };
  const mH = R.pbr('hierba_seca', { color: new THREE.Color(0.92, 0.98, 0.7) }); mH.vertexColors = true;
  const h = (x, z) => { const k = 0.62 + 0.75 * fb(x * 0.09 + 3, z * 0.09), v = fb(x * 0.35 + 9, z * 0.35); return [k * mx(0.8, 1.05, v), k, k * mx(0.75, 0.95, v), 1]; };
  const mT = R.pbr('tierra', { color: new THREE.Color(1.0, 0.92, 0.82) }); mT.vertexColors = true; mT.transparent = true; mT.depthWrite = false; mT.polygonOffset = true; mT.polygonOffsetFactor = -2; mT.polygonOffsetUnits = -2;
  const t = (x, z, y) => {                                      // la explanada de tierra, la rodera y el barro de la orilla
    const n = fb(x * 0.8, z * 0.8), w = 3.5 + 1.6 * fb(z * 0.2, 1.1);
    const pista = sm(w + 1.4, w - 0.6, Math.abs(x - 1.1) + 1.6 * (n - 0.5)) * sm(-15.5, -13.5, z);
    const d = z - borde(x), orilla = sm(0.1, 1.1, d + 0.8 * (n - 0.5));
    const moj = sm(0.42, 0.02, y - YRIO), k = mx(1.0, 0.42, moj) * mx(0.8, 1.15, n);
    const rod = Math.max(...[-0.98, 0.98].map(c => sm(0.24, 0.12, Math.abs(x - c - 0.5 * sm(1.2, -14, z) * 0)))) * sm(2.2, 1.6, z), q = k * mx(1, 0.66, rod * (0.6 + 0.5 * n));
    return [q, q * 0.97, q * 0.92, cl(Math.max(pista, orilla) * (0.95 + 0.6 * n))];
  };
  for (const m of [mH, mT]) { m.roughnessMap = m.aoMap = null; m.roughness = 0.95; for (const q of [m.map, m.normalMap]) if (q) q.anisotropy = 3; }
  for (const [m, tipo] of [[mH, 'hierba'], [mT, 'tierra']]) { m.onBeforeCompile = s => {
    for (const k of ['uTz', 'uFk', 'zVw', 'uBr']) s.uniforms[k] = ZU[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 zW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nzW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 zW; uniform float uTz, uFk; uniform vec4 zVw[5]; uniform vec3 uBr;\n' + GL_Z).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uBr, 0.9 * smoothstep(30.0, 190.0, distance(zW, cameraPosition)));');
    if (tipo === 'hierba') f = f.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = zW.xz; float a = zF(p * 0.045 + 3.0), b = zF(p * vec2(0.02, 0.16) + 8.0), c = zF(p * 0.31 + 1.0); diffuseColor.rgb *= mix(0.45, 1.25, a) * mix(0.72, 1.12, b) * mix(0.8, 1.15, c);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.78, 0.55), smoothstep(0.52, 0.7, b)); }`);
    else f = f.replace('#include <color_fragment>', `#include <color_fragment>
float zAg = 0.0, zHu = 0.0, zRo = 0.0;                          // charco, humedad, rodada
{ vec2 p = zW.xz; float n = zF(p * 0.37 + 2.4), m = zF(p * 1.45 + 9.0), w = 0.22 * (zF(p * 0.7) - 0.5);
  float pad = smoothstep(7.2, 4.6, abs(p.x - 1.6)) * smoothstep(-15.2, -12.8, p.y) * smoothstep(2.3, 1.1, p.y);
  // rodadas: las del camión (rectas) y las de la maniobra (arcos que vienen del portón), con su dibujo
  float r1 = smoothstep(0.26, 0.13, abs(abs(p.x + w) - 0.98)) * smoothstep(1.9, 0.9, p.y);
  vec2 c = p - vec2(12.4, 1.4); float d = length(c) + w; float r2 = smoothstep(0.26, 0.13, abs(abs(d - 9.6) - 0.98)) * step(c.x, 1.0) * smoothstep(-15.0, -13.0, p.y);
  float dib = 0.55 + 0.45 * step(0.5, fract(r1 > r2 ? p.y * 5.5 : atan(c.y, c.x) * 52.0));
  zRo = max(r1, r2 * 0.85) * pad; zHu = clamp(smoothstep(0.42, 0.60, n + 0.10 * (m - 0.5)) + 0.45 * zRo, 0.0, 1.0) * pad;
  zAg = smoothstep(0.652, 0.664, n + 0.12 * (m - 0.5) + 0.085 * zRo) * pad;
  float lu = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), se = smoothstep(0.40, 0.66, zF(p * 0.21 + 17.0) + 0.25 * (m - 0.5)); diffuseColor.rgb = mix(vec3(lu), diffuseColor.rgb, 0.42) * mix(vec3(0.80, 0.82, 0.80), vec3(1.34, 1.24, 1.04), se);      // parda, con calvas secas más claras
  float hz = zW.y - (${YRIO.toFixed(2)}), or = smoothstep(0.34, 0.10, hz + 0.26 * (zF(p * 1.3 + 40.0) - 0.5) + 0.08 * (m - 0.5)); zHu = max(zHu, or);
  diffuseColor.rgb *= mix(0.72, 1.16, zF(p * 0.9 + 4.0)); diffuseColor.rgb *= 1.0 - 0.30 * zRo * dib; diffuseColor.rgb *= 1.0 - 0.46 * zHu;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.023, 0.017), zAg * 0.9); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = zAg > 0.5 ? 0.06 : mix(roughnessFactor, 0.60, zHu);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 o = vec2(zN(zW.xz * 7.0 + uTz * 0.9), zN(zW.xz * 7.0 + 31.0 - uTz * 0.8)) - 0.5; normal = normalize(mix(normal, normalize((viewMatrix * vec4(o.x * 0.022, 1.0, o.y * 0.022, 0.0)).xyz), smoothstep(0.0, 0.35, zAg))); }`)
      // el charco refleja la casa que arde (calculado: rayo reflejado contra el plano de la fachada)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.directSpecular *= 1.0 - 0.95 * smoothstep(0.0, 0.12, zAg);
if (zAg > 0.01) { vec3 v = normalize(cameraPosition - zW), nw = normalize((vec4(normal, 0.0) * viewMatrix).xyz), rr = reflect(-v, nw); float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(v, nw), 0.0, 1.0), 4.0);
  if (rr.z < -0.02) { vec3 q = zW + rr * ((${CASA.O.z.toFixed(1)} - zW.z) / rr.z), e = vec3(0.0); float fx = abs(q.x - ${CASA.O.x.toFixed(2)}), ru = zF(vec2(q.x * 1.35 + 0.8 * zN(q.xy * 1.9 + vec2(0.0, -uTz * 2.4)), q.y * 0.55 - uTz * 2.1)), rf = smoothstep(0.47, 0.545, ru);
    float casa = step(fx, 6.3) * step(q.y, 7.2); e = mix(vec3(0.16, 0.15, 0.20), vec3(0.20, 0.13, 0.09), casa);
    e += vec3(4.4, 1.55, 0.30) * smoothstep(6.6, 7.4, q.y) * smoothstep(16.5, 8.0, q.y + 3.0 * ru) * smoothstep(7.2, 5.0, fx) * (0.10 + 0.90 * rf) * uFk;
    for (int i = 0; i < 5; i++) { vec2 k = (q.xy - zVw[i].xy) / vec2(zVw[i].z, 1.25); e += vec3(1.5, 0.50, 0.10) * exp(-dot(k, k)) * zVw[i].w * (0.15 + 1.1 * rf); }
    reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, e * F, zAg); } }`);
    s.fragmentShader = f; }; m.customProgramCacheKey = () => 'zSuelo_' + tipo; }
  h.tapa = t; mk(h, mH, 2.6, 0); t.solo = true; const T2 = mk(t, mT, 1.9, 0.004); T2.renderOrder = -8;
}

// ------------------------------------------------------------------ el río: corre hacia +X, refleja la escena y se ve el fondo en la orilla
function rio(renderer, scene) {
  const S = 256, H = new Float32Array(S * S), c = lienzo(S, S), x = c.getContext('2d'), im = x.createImageData(S, S);
  for (let i = 0; i < 46; i++) { const kx = Math.round((rnd(i) - 0.5) * 26), ky = Math.round((rnd(i + 50) - 0.5) * 34), k = Math.hypot(kx, ky); if (k < 2) continue; const a = 1 / Math.pow(k, 1.25), f = rnd(i + 99) * TAU;
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) H[v * S + u] += a * Math.sin(TAU * (kx * u + ky * v) / S + f); }
  for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const o = (v * S + u) * 4, hx = H[v * S + (u + 1) % S] - H[v * S + (u + S - 1) % S], hy = H[((v + 1) % S) * S + u] - H[((v + S - 1) % S) * S + u];
    im.data[o] = 127.5 + cl(hx * 3.2, -1, 1) * 127; im.data[o + 1] = 127.5 + cl(hy * 3.2, -1, 1) * 127; im.data[o + 2] = 127.5 + cl(H[v * S + u] * 0.9, -1, 1) * 127; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const tN = new THREE.CanvasTexture(c); tN.wrapS = tN.wrapT = THREE.RepeatWrapping; tN.anisotropy = 8;
  const pr = window.PR || 1, rt = new THREE.WebGLRenderTarget(Math.round(480 * pr), Math.round(853 * pr), { type: THREE.HalfFloatType });
  const U = { tR: { value: rt.texture }, tN: { value: tN }, uM: { value: new THREE.Matrix4() }, uT: { value: 0 }, uCam: { value: V(0, 0, 0) }, uHondo: { value: new THREE.Color(0.012, 0.03, 0.03) }, uClaro: { value: new THREE.Color(0.05, 0.075, 0.06) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true,
    vertexShader: `attribute float aP; varying vec3 vW; varying vec4 vR; varying float vP; uniform mat4 uM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uM*w; vP=aP; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D tR,tN; uniform float uT; uniform vec3 uCam,uHondo,uClaro; varying vec3 vW; varying vec4 vR; varying float vP;
${GL_Z}
void main(){
  vec2 p=vW.xz, f=vec2(0.62,0.05)*uT; float pz=vP+.17*(zF(p*1.15)-.5)+.05*(zN(p*5.3)-.5)+.012*sin(uT*1.9+p.x*1.7); if(pz<0.) discard;      // la orilla, irregular
  float d=length(uCam-vW);
  vec3 a=texture2D(tN,(p-f)*vec2(0.085,0.15)).xyz*2.-1., b=texture2D(tN,(p*mat2(.93,.37,-.37,.93)-f*1.35)*vec2(0.21,0.33)+.37).xyz*2.-1., c=texture2D(tN,(p*mat2(.96,-.28,.28,.96)-f*.7)*0.031+.71).xyz*2.-1.;
  vec2 s=a.xy*.5+b.xy*.42*smoothstep(46.,8.,d)+c.xy*.5;
  vec2 e1=texture2D(tN,(p*mat2(.88,.47,-.47,.88)-f*1.5)*vec2(.55,.95)+.13).xy*2.-1., e2=texture2D(tN,(p*mat2(.97,-.24,.24,.97)-f*2.1)*vec2(1.25,2.1)+.59).xy*2.-1.;       // las ondas finas (de 4 a 10 cm)
  s+=e1*.62*smoothstep(34.,9.,d)+e2*.46*smoothstep(20.,6.,d);
  vec3 N=normalize(vec3(s.x*.2,1.,s.y*.2)), W=normalize(uCam-vW); float co=max(dot(N,W),.02);
  float F=.12+.88*pow(1.-co,2.6);
  vec2 uv=vR.xy/vR.w+vec2(s.x*.014,s.y*.034)*clamp(9./d,.35,1.3);
  vec3 re=vec3(0.); float pe=0.; float ab=mix(.0035,.006,smoothstep(8.,40.,d));
  for(int i=0;i<14;i++){ float q=(float(i)+.5)/14., an=float(i)*2.39996+a.z*1.5; vec2 o=vec2(cos(an)*.62,sin(an)*1.7+.35)*ab*sqrt(q); vec3 r=min(texture2D(tR,clamp(uv+o,vec2(.002),vec2(.998))).rgb,vec3(1.05)); float l=dot(r,vec3(.3,.59,.11)); r=mix(vec3(l),r,r.b>r.r*1.35?.25:.8); re+=r; pe+=1.; }
  re/=pe;
  vec3 fu=vec3(0.); for(int i=0;i<8;i++){ float q=float(i); vec3 r=min(texture2D(tR,clamp(uv+vec2(s.x*.05*(1.+.25*q),.018+.03*q+s.y*.05),vec2(.002),vec2(.998))).rgb,vec3(2.4)); fu+=max(r-vec3(.62,.42,.34),0.)*step(r.b*1.3,r.r)*exp(-.2*q); }
  float br=smoothstep(-.05,.75,a.z*.55+b.z*.75+c.z*.2);
  float cresta=smoothstep(.35,1.,a.z*.6+b.z*.5);
  vec3 hondo=mix(uClaro,uHondo,smoothstep(0.,1.2,vP))*(1.+.5*cresta);
  vec3 col=mix(hondo,re,clamp(F,0.,1.))+fu*vec3(.62,.36,.16)*(br*.85+.06);
  float orilla=smoothstep(.030,.0,pz)*.22;
  col+=orilla*vec3(.30,.31,.31)*(.55+.45*b.z);
  float al=mix(smoothstep(-.01,.55,pz)*.62+.32,1.,F)*smoothstep(0.,.035,pz);
  gl_FragColor=vec4(col,al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const xs = [], zs = []; for (let v = -150; v <= 150; v += Math.abs(v) < 14 ? 0.4 : 3) xs.push(v); for (let v = 1.6; v <= 30; v += v < 7 ? 0.16 : 1) zs.push(v);
  const p = [], q = [], idx = []; for (const z of zs) for (const xx of xs) { p.push(xx, YRIO, z); q.push(YRIO - hT(xx, z)); }
  const nx = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; if (Math.max(q[a], q[b], q[d], q[e]) < -0.02) continue; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(idx); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 3; mesh.name = 'rio'; scene.add(mesh);
  const vc = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp = new THREE.Vector4(), qq = new THREE.Vector4(), fw = V(0, 0, 0), uu = V(0, 0, 0), _f = new THREE.Frustum(), _m = new THREE.Matrix4(), bb = new THREE.Box3(V(-60, YRIO - 0.02, 3.4), V(60, YRIO + 0.02, 26));
  // un pase con la cámara reflejada en el agua (sin el río ni lo menudo), a menos resolución
  function reflejar(cam, ocultos) {
    _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!_f.intersectsBox(bb) || cam.position.y < YRIO + 0.05) return false;
    const P = cam.position; cam.getWorldDirection(fw); uu.set(0, 1, 0).applyQuaternion(cam.quaternion);
    vc.position.set(P.x, 2 * YRIO - P.y, P.z); vc.up.set(uu.x, -uu.y, uu.z).negate().multiplyScalar(-1); vc.lookAt(P.x + fw.x, 2 * YRIO - P.y - fw.y, P.z + fw.z); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
    U.uM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(UP, V(0, YRIO, 0)).applyMatrix4(vc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    const e = vc.projectionMatrix.elements; qq.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qq)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - 0.003; e[14] = cp.w;
    const vis = ocultos.map(o => o.visible); mesh.visible = false; ocultos.forEach(o => { o.visible = false; });
    const ant = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vc); renderer.setRenderTarget(ant);
    mesh.visible = true; ocultos.forEach((o, i) => { o.visible = vis[i]; }); return true;
  }
  return { mesh, U, reflejar };
}

// La fachada al anochecer: apagada, con la luz de cada ventana que arde rozando el revoco (tiembla con su fuego), sombra bajo el alero, el
// balcón y al pie, más hollín, chorretones y desconchones, y mojada donde le da el chorro (uMo: cuánto, y hasta qué altura ha bajado el agua).
function deNoche(m) {
  const f1 = m.onBeforeCompile, k1 = m.customProgramCacheKey;
  m.onBeforeCompile = (s, rr) => { f1.call(m, s, rr); for (const k of ['uMo', 'zFv', 'zHv']) s.uniforms[k] = ZU[k];
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uMo; uniform vec4 zFv[5], zHv[5];\n' + GL_Z)
      .replace('#include <color_fragment>', `#include <color_fragment>
float zMoj = 0.0, zFa = 0.0;
{ vec3 p = vChP; zFa = step(-9.9, p.z) * (1.0 - smoothstep(1.9, 2.6, p.z)) * step(abs(p.x), 6.2) * (p.y > 6.3 ? 0.55 : 1.0); float fr = step(-0.32, p.z); if (abs(p.x) > 4.97 && p.z < -0.02) p.x = p.z * 1.07 + 31.0;       // en los lados, el enfoscado sigue la pared
  float a = zF(p.xy * 0.55 + 3.7), n = zF(vec2(p.x * 2.6, p.y * 0.5) + 7.0);
  float man = mix(0.66, 1.10, a), cho = smoothstep(0.50, 0.80, zF(p.xy * vec2(3.3, 0.30) + 11.0)) * smoothstep(0.4, 2.4, p.y); man *= 1.0 - 0.34 * cho;
  man *= mix(0.55, 1.0, smoothstep(0.0, 0.9, p.y + 0.5 * (a - 0.5)));
  vec3 co = diffuseColor.rgb * man; float dn = zF(p.xy * 1.7 + 5.0) + 0.10 * (1.0 - smoothstep(0.0, 1.4, p.y)) + 0.16 * (zF(p.xy * 9.0) - 0.5), de = smoothstep(0.765, 0.785, dn) * step(abs(p.z), 0.05); co *= 1.0 + 0.10 * smoothstep(0.735, 0.765, dn) * (1.0 - de); co = mix(co, vec3(0.30, 0.245, 0.20) * (0.6 + 0.8 * zF(p.xy * 6.0)) * man, de * 0.8);
  float ho = 0.0; for (int i = 0; i < 5; i++) { vec4 h = zHv[i]; float dy = p.y - h.y, q = zF(vec2(p.x * 1.9 + float(i) * 5.3, p.y * 0.7)), hw = h.z * 0.5 + 0.08 + 0.42 * max(dy, 0.0);
    ho = max(ho, (1.0 - smoothstep(hw * (0.45 + 0.35 * q), hw * (0.95 + 0.4 * q), abs(p.x - h.x - 0.12 * max(dy, 0.0)))) * smoothstep(-0.5, 0.05, dy) * (1.0 - smoothstep(0.9, 2.0 + q, dy)) * h.w * (0.55 + 0.6 * q)); }
  co *= 1.0 - 0.92 * clamp(ho * fr, 0.0, 1.0);
  float dx = p.x - 0.86, dy = p.y - 4.55, ce = 1.0 - smoothstep(0.8, 1.6 + 0.6 * n, length(vec2(dx * 0.85, dy))), ca = (1.0 - smoothstep(0.7, 1.7, abs(dx) + 1.3 * (n - 0.5))) * step(dy, 0.0) * smoothstep(uMo.y - 0.25, uMo.y + 0.35, p.y + 1.2 * (n - 0.5));
  zMoj = uMo.x * clamp(max(ce, ca), 0.0, 1.0) * zFa * fr; co *= 1.0 - 0.60 * zMoj; diffuseColor.rgb = mix(diffuseColor.rgb, co, zFa); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.24, zMoj * 0.8);')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ vec3 p = vChP, nw = normalize((vec4(normal, 0.0) * viewMatrix).xyz), E = vec3(0.0); float ao = p.y > 6.3 ? 1.0 : mix(0.28, 1.0, smoothstep(0.0, 1.5, 6.15 - p.y)) * mix(0.6, 1.0, smoothstep(0.0, 0.7, p.y));
  ao *= 1.0 - 0.62 * (1.0 - smoothstep(1.5, 2.1, abs(p.x))) * (1.0 - smoothstep(0.0, 1.9, 2.95 - p.y)) * step(p.y, 2.96) * (1.0 - smoothstep(0.1, 1.4, p.z));
  float q = mix(1.0, 0.075 * ao, zFa); reflectedLight.directDiffuse *= q; reflectedLight.directSpecular *= q; q = mix(1.0, 0.36 * ao, zFa); reflectedLight.indirectDiffuse *= q; reflectedLight.indirectSpecular *= q;
  for (int i = 0; i < 5; i++) { vec3 d = zFv[i].xyz - p; float r2 = dot(d, d); E += zFv[i].w * max(dot(nw, d) / sqrt(r2 + 1e-4), 0.0) / (r2 + 0.12) * exp(-r2 * 0.36); }
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.40, 0.115) * E * zFa; reflectedLight.directSpecular += vec3(1.0, 0.45, 0.15) * E * zFa * zMoj * 0.05; }`); };
  m.customProgramCacheKey = () => k1.call(m) + '_noche'; m.needsUpdate = true;
}

// Lo demás de la casa (vierteaguas, canalón, bajante, rejas): a la misma hora que la pared; sin esto brillaban como líneas blancas
function apaga(m) {
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 zL;').replace('#include <begin_vertex>', `#include <begin_vertex>\nzL = ((modelMatrix * vec4(transformed, 1.0)).xyz - vec3(${CASA.O.x.toFixed(3)}, ${CASA.O.y.toFixed(3)}, ${CASA.O.z.toFixed(3)})) / ${CASA.S.toFixed(3)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 zL;').replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ float z = step(zL.z, 2.2) * step(abs(zL.x), 6.3), q = mix(1.0, zL.y > 6.35 ? 0.45 : 0.13, z); reflectedLight.directDiffuse *= q; reflectedLight.directSpecular *= q; q = mix(1.0, 0.45, z); reflectedLight.indirectDiffuse *= q; reflectedLight.indirectSpecular *= q; }`); };
  m.customProgramCacheKey = () => 'zApaga'; m.needsUpdate = true;
}

// ------------------------------------------------------------------ la casa: el chalet sin su calle, trasladado y en llamas
async function casa(R, scene, renderer) {
  const CH = await makeChalet(R, { vecinos: false, arboles: true }), { O, S } = CASA, G = CH.G;
  for (const p of CH.pinos) G.remove(...p);
  const filtra = m => {
    const g = m.geometry, p = g.attributes.position, n = p.count, sirve = []; let q = 0;
    for (let i = 0; i < n; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const ok = Math.abs(x) < 9.2 && z > -18.6 && z < 5.25 && !(x > -4.6 && x < -2.6 && z > 1.7 && z < 3.7 && y > 0.012); if (ok) q++; sirve.push(ok);
    }
    if (!q) return false; if (q === n / 3) return true;
    const h = new THREE.BufferGeometry();
    for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, b = new a.array.constructor(q * 3 * s); let o = 0; for (let i = 0; i < n; i += 3) if (sirve[i / 3]) { b.set(a.array.subarray(i * s, (i + 3) * s), o); o += 3 * s; } h.setAttribute(k, new THREE.BufferAttribute(b, s, a.normalized)); }
    m.geometry = h; g.dispose(); return true;
  };
  for (const o of [...G.children]) {
    if (o.isMesh && !o.isInstancedMesh && o.geometry.index === null) { if (!filtra(o)) G.remove(o); }
    else if (o.isMesh) G.remove(o);
    else if (o.position.z > 4.9 || Math.abs(o.position.x) > 8.6) G.remove(o);
  }
  const vistos = new Set(); G.traverse(o => { const m = o.material; if (!o.isMesh || vistos.has(m) || !m.customProgramCacheKey) return; vistos.add(m); const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey; if (!/chHol|vChP/.test(String(f0))) { if (m.isMeshStandardMaterial && !m.transparent && String(f0).length < 70) apaga(m); return; }
    m.onBeforeCompile = (s, r) => { f0.call(m, s, r); s.vertexShader = s.vertexShader.replace(/vChP = \(modelMatrix \* (w|vec4\(transformed, 1\.0\))\)\.xyz;/, (a, b) => `vChP = ((modelMatrix * ${b}).xyz - vec3(${O.x.toFixed(3)}, ${O.y.toFixed(3)}, ${O.z.toFixed(3)})) / ${S.toFixed(3)};`); };
    m.customProgramCacheKey = () => k0.call(m) + '_cen'; if (/hollin/.test(String(f0))) deNoche(m); });
  G.position.copy(O); G.scale.setScalar(S); scene.add(G); G.updateMatrixWorld(true);
  // el fuego: todas las ventanas de la fachada y la puerta en llamas; el tejado, abierto y ardiendo (otra instancia, más grande)
  const hu = CH.huecos.map(h => ({ ...h, tipo: h.nombre === 'puerta' ? 'puerta' : 'llamas' }));
  const F1 = makeFuegoCasa(R, { scene, renderer, huecos: hu, viento: V(1.0, 0, -0.5), seed: 3, humo: 0.75, lucesDentro: false, luzFuego: 3 });
  const O2 = V(O.x - 0.15, O.y + 6.75 * S, O.z - 3.1 * S), S2 = 3.5;
  const F2 = makeFuegoCasa(R, { scene, huecos: [[-0.98, -0.12, 0.12, 1.15], [0.0, 0.1, -0.2, 1.2], [0.98, -0.12, 0.12, 1.05]].map(([x, y, z, w], i) => ({ nombre: 'tejado' + i, centro: V(x, y, z), normal: V(0, 0, 1), w, h: 0.9, tipo: 'llamas', cuarto: null })),
    viento: V(0.5, 0, -0.2), seed: 8, humo: 1.25, hollin: false, lucesDentro: false, luzFuego: 3, tejado: { alero: 0.7, cumbrera: 0.8, vuelo: 0.0 }, planta: { x0: 900, x1: 901, z0: 900, z1: 901 } });
  F1.G.position.copy(O); F1.G.scale.setScalar(S); F2.G.position.copy(O2); F2.G.scale.setScalar(S2);
  // el humo, más blando (sin bordes de disco) y teñido por el fuego en su parte baja
  // el tejado: lenguas de alto, ancho y sitio muy distintos (iguales parecían una cortina); las de dentro no se ven
  F2.lenguas.forEach((l, i) => { if (l.tipo === 'dentro') { l.h = 0; return; } const a = rnd(i * 3.7 + 1), b = rnd(i * 5.3 + 2), c = rnd(i * 7.9 + 3), d = rnd(i * 2.3 + 4); l.h *= mx(0.75, 2.35, a * a * 0.6 + a * 0.4); l.w *= mx(0.8, 2.3, b); l.b.x += (c - 0.5) * 0.55; l.b.y += (d - 0.72) * 0.30; l.b.z += (b - 0.5) * 0.5; });
  F1.lenguas.forEach((l, i) => { if (l.tipo !== 'ventana') return; const a = rnd(i * 4.1 + 6), b = rnd(i * 6.7 + 7), c = rnd(i * 8.3 + 8), d = rnd(i * 2.9 + 9); l.h *= mx(0.62, 1.45, a); l.w *= mx(0.65, 1.9, b); l.b.x += (c - 0.5) * 0.30; l.b.y += (d - 0.62) * 0.42; });
  for (const F of [F1, F2]) F.G.traverse(o => { if (o.name !== 'llamas') return; const m = o.material;      // núcleo más luminoso, y huecos en la base
    m.fragmentShader = m.fragmentShader.replace('v *= smoothstep(-0.15, 0.0, y);', 'v -= (1.0 - smoothstep(0.02, 0.5, yy)) * smoothstep(0.62, 0.34, n1.g + 0.5 * (n2.r - 0.5)) * 0.75; v *= smoothstep(-0.15, 0.0, y);')
      .replace('vec3(1.0, 0.65, 0.21)', 'vec3(1.0, 0.54, 0.12)').replace('vec3(1.0, 0.8, 0.46), smoothstep(0.72, 1.0, gl)', 'vec3(1.0, 0.74, 0.30), smoothstep(0.66, 0.98, gl)').replace('mix(0.4, 0.95, smoothstep(0.0, 0.5, gl))', 'mix(0.55, 0.98, smoothstep(0.0, 0.4, gl))'); m.needsUpdate = true; });
  const NA = [[F1, 3.0, 8.0, 0.32], [F2, 0.0, 3.4, 0.6]];
  for (const [f, y0, y1, k] of NA) { f.HUM = []; f.G.traverse(o => { if (/^humo_(detras|delante)$/.test(o.name)) f.HUM.push(o); }); const m = f.HUM[0].material; f.nar = { value: k };
    m.uniforms.uNar = f.nar; m.vertexShader = m.vertexShader.replace('varying vec2 vQ, vC;', 'varying float vY; varying vec2 vQ, vC;').replace('vQ = position.xy;', 'vY = iPos.y; vQ = position.xy;');
    m.fragmentShader = m.fragmentShader.replace('varying vec2 vQ, vC;', 'uniform float uNar; varying float vY; varying vec2 vQ, vC;').replace('vec4 tx = texture2D(tPuf, (ql + 0.5) * 0.5 + vC);', 'vec4 tx = texture2D(tPuf, (ql + 0.5) * 0.5 + vC); tx.a = mix(tx.a, texture2D(tPuf, (ql + 0.5) * 0.5 + vC, 4.0).a, 0.9);').replace('if (a < 0.004) discard;', 'a *= smoothstep(0.5, 0.06, length(vQ + (nz.rg - 0.5) * 0.16)); if (a < 0.004) discard;')
      .replace('  #include <tonemapping_fragment>', `  { float na = uNar * (1.0 - smoothstep(${y0.toFixed(2)}, ${y1.toFixed(2)}, vY)) * mix(0.45, 1.25, nz.b); gl_FragColor.rgb += vec3(1.0, 0.36, 0.09) * na * (0.35 + 0.65 * clamp(0.55 - nw.y * 0.75, 0.0, 1.0)); }\n  #include <tonemapping_fragment>`); m.needsUpdate = true; }
  for (const f of [F1, F2]) for (const l of f.luces) f.G.remove(l);                    // las luces de cada hueco solo iluminan el humo: la escena, dos grandes
  const VEN = ['v_alta_izq', 'v_alta_cen', 'v_alta_der', 'v_baja_der', 'puerta'].map(n => { const h = CH.huecos.find(q => q.nombre === n), pu = n === 'puerta'; return { x: h.centro.x, y: h.centro.y + h.h * (pu ? 0.1 : 0.22), z: 0.75, f: pu ? 0.7 : 2.7, g: pu ? 0.25 : 1, yd: h.centro.y + h.h / 2, w: h.w, s: { v_alta_der: 0.95, v_baja_der: 0.8, puerta: 0.55 }[n] ?? 1 }; });
  ZU.zFv.value = VEN.map(h => new THREE.Vector4(h.x, h.y, h.z, h.f)); ZU.zHv.value = VEN.map(h => new THREE.Vector4(h.x, h.yd, h.w, h.s)); ZU.zVw.value = VEN.map(h => new THREE.Vector4(O.x + h.x * S, O.y + (h.y - 0.4) * S, h.w * 0.6 * S, h.g));
  const falsa = new THREE.PerspectiveCamera(); const camDe = (cam, o, s) => { falsa.position.copy(cam.position).sub(o).divideScalar(s); falsa.quaternion.copy(cam.quaternion); falsa.scale.set(1, 1, 1); falsa.fov = cam.fov; falsa.aspect = cam.aspect; falsa.near = cam.near / s; falsa.far = cam.far / s; falsa.updateProjectionMatrix(); falsa.updateMatrixWorld(true); return falsa; };
  const L1 = new THREE.PointLight(0xffa25c, 0, 90, 1.6), L2 = new THREE.PointLight(0xff9a4c, 0, 90, 1.6); L1.position.set(O.x + 1.8 * S, 5.0, O.z + 4.6); L2.position.set(O.x - 0.6, 10.5, O.z + 1.0); scene.add(L1, L2);
  function set(t, cam, k) {
    F1.set(t, camDe(cam, O, S), { k }); F2.set(t, camDe(cam, O2, S2), { k: x => cl(k(x) * 1.0) });
    for (const [F, kr, ka, y0, y1] of [[F1, 1.75, 0.5, -9, -8], [F2, 1.65, 0.56, 0.3, 2.2]]) for (const o of F.HUM) { const A = o.geometry.attributes, p = A.iPos.array, l = A.iLuz.array, n = o.geometry.instanceCount; for (let i = 0; i < n; i++) { p[i * 4 + 3] *= kr; l[i * 4 + 3] *= ka * sm(y0, y1, p[i * 4 + 1]) * (F === F2 ? mx(sm(0.95, 1.8, p[i * 4 + 3]), 1, sm(0.45, 0.92, k(t))) : 1); } }   // al apagarse, las bocanadas pequeñas se van con las llamas (sueltas parecían copos)
    F1.nar.value = 0.32 * k(t); F2.nar.value = 0.6 * k(t);
    const kk = k(t), fl = 1 + 0.09 * Math.sin(TAU * 1.9 * t) + 0.07 * Math.sin(TAU * 4.3 * t + 1) + 0.05 * Math.sin(TAU * 7.7 * t + 2), f2 = 1 + 0.1 * Math.sin(TAU * 1.4 * t + 2.2) + 0.08 * Math.sin(TAU * 5.1 * t + 0.4);
    L1.intensity = 50 * kk * fl; L2.intensity = 128 * kk * f2;
    VEN.forEach((h, i) => { const b = 1 + 0.22 * Math.sin(TAU * (2.1 + 0.37 * i) * t + i * 1.9) + 0.16 * Math.sin(TAU * (5.3 - 0.4 * i) * t + i * 3.1) + 0.10 * Math.sin(TAU * (9.1 + 0.6 * i) * t + i); ZU.zFv.value[i].w = h.f * kk * kk * b; ZU.zVw.value[i].w = h.g * kk * b;
      ZU.zFv.value[i].x = h.x + 0.10 * Math.sin(TAU * 1.7 * t + i); ZU.zFv.value[i].y = h.y + 0.12 * Math.sin(TAU * 2.6 * t + i * 2.2); });
    ZU.uFk.value = kk;
  }
  return { CH, G, F1, F2, set, L1, L2 };
}

// ------------------------------------------------------------------ vegetación: hierbas y cañas de la ribera (tarjetas) y pinos
async function plantas(R, scene, CH) {
  const img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = PH + 'extra/' + n + '.jpg'; });
  const [gd, ga] = await Promise.all([img('grass_medium_01_dry_diff_2k'), img('grass_medium_01_Alpha_2k')]);
  const A = lienzo(1024, 512), y = A.getContext('2d', { willReadFrequently: true });
  [[402, 1540, 618, 259], [1201, 1550, 499, 210], [61, 1784, 351, 246], [1181, 1772, 436, 260]].forEach(([x0, y0, w, h], k) => {
    const c = lienzo(w, h), a = c.getContext('2d', { willReadFrequently: true }), c2 = lienzo(w, h), b = c2.getContext('2d', { willReadFrequently: true }); a.drawImage(gd, x0, y0, w, h, 0, 0, w, h); b.drawImage(ga, x0, y0, w, h, 0, 0, w, h);
    const D = a.getImageData(0, 0, w, h), B = b.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) D.data[i * 4 + 3] = B[i * 4]; a.putImageData(D, 0, 0);
    const s = Math.min(500 / w, 250 / h); y.drawImage(c, (k % 2) * 512 + 256 - w * s / 2, Math.floor(k / 2) * 256 + 254 - h * s, w * s, h * s);
  });
  { const D = y.getImageData(0, 0, 1024, 512), d = D.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 150; d[i + 1] = 125; d[i + 2] = 85; } y.putImageData(D, 0, 0); }
  const tx = new THREE.CanvasTexture(A); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const mat = (col) => new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.95, color: col, vertexColors: true });
  const matas = (lista, col) => {                               // [x, z, ancho, alto, celda, tono]
    const p = [], n = [], u = [], c = [], idx = [];
    lista.forEach(([x, z, w, h, ce, to], i) => { const y0 = hT(x, z) - 0.04; for (let q = 0; q < 2; q++) { const a = rnd(i * 3.1) * TAU + q * 1.45, dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2, k = p.length / 3, u0 = (ce % 2) / 2, v0 = 1 - Math.floor(ce / 2) / 2 - 0.5, le = (rnd(i * 7.7 + q) - 0.5) * 0.3 * h;
      p.push(x - dx, y0, z - dz, x + dx, y0, z + dz, x + dx + le, y0 + h, z + dz + le, x - dx + le, y0 + h, z - dz + le); for (let j = 0; j < 4; j++) { n.push(0, 0.9, 0.45); const o = (j < 2 ? 0.45 : 1) * to; c.push(o, o, o); }
      u.push(u0 + 0.004, v0 + 0.004, u0 + 0.496, v0 + 0.004, u0 + 0.496, v0 + 0.496, u0 + 0.004, v0 + 0.496); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat(col)); m.receiveShadow = true; scene.add(m); return m;
  };
  const orilla = [], campo = [];
  for (let i = 0; i < 1500; i++) {                              // cañas y hierbas altas en la orilla (dejan libre el paso del mangote y del operador)
    const s = rnd(i) < 0.5 ? -1 : 1, x = 0.9 + s * (2.9 + Math.pow(rnd(i + 0.31), 1.6) * 44), d = mx(-0.7, 1.55, rnd(i + 0.62)), z = borde(x) + d; if (fb(x * 0.4, 3.3) < 0.36 && Math.abs(x) < 16) continue;
    const al = mx(0.35, 1.05, rnd(i + 0.9)) * (Math.abs(x - 0.9) > 5 ? mx(1, 1.75, rnd(i + 0.45)) : 0.85); orilla.push([x, z, al * mx(0.75, 1.1, rnd(i + 0.7)), al, Math.floor(rnd(i + 0.2) * 4), mx(0.55, 1.05, rnd(i + 0.8))]); }
  for (let i = 0; i < 1700; i++) {                              // matas del campo, fuera de la explanada
    const x = (rnd(i + 500) - 0.5) * 70, z = 2.2 - Math.pow(rnd(i + 500.4), 1.2) * 44; if (Math.abs(x - 1.1) < 5.6 + 1.2 * rnd(i) && z > -15) continue; const X = (x - CASA.O.x) / CASA.S, Z = (z - CASA.O.z) / CASA.S; if (Math.abs(X) < 9.3 && Z > -18.6 && Z < 5.5) continue;
    const al = mx(0.22, 0.6, rnd(i + 501)); campo.push([x, z, al * 1.7, al, Math.floor(rnd(i + 502) * 4), mx(0.55, 1, rnd(i + 503))]); }
  { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.75 + 0.5 * h2(Math.round(p.getX(i) * 40), Math.round(p.getY(i) * 40 + p.getZ(i) * 91)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.6, p.getZ(i) * k * 0.85); } g.computeVertexNormals();
    const N = 900, im = new THREE.InstancedMesh(g, R.pbr('grava', { color: 0xd8ccba, rep: [0.4, 0.4] }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); im.receiveShadow = true;
    for (let i = 0; i < N; i++) { const or = i < 520; let x = or ? (rnd(i + 900) - 0.5) * 26 : 1 + (rnd(i + 900) - 0.5) * 11; if (or && Math.abs(x - 0.1) < 1.0) x += 2.3; const z = or ? borde(x) + mx(0.2, 2.0, rnd(i + 901)) : mx(-13, 2.2, rnd(i + 901)), r = Math.pow(rnd(i + 902), 3) * (or ? 0.16 : 0.055) + 0.014;
      q.setFromEuler(new THREE.Euler(rnd(i) * 0.5, rnd(i + 7) * TAU, rnd(i + 5) * 0.5)); M.compose(V(x, hT(x, z) + r * 0.12, z), q, V(r, r, r)); im.setMatrixAt(i, M); im.setColorAt(i, c.setScalar(mx(0.45, 1.0, rnd(i + 903)))); } scene.add(im); }
  const m1 = matas(orilla, new THREE.Color(0.78, 0.95, 0.55)), m2 = matas(campo, new THREE.Color(0.95, 0.95, 0.68));
  // los pinos del chalet, en otros sitios: detrás de la casa, a los lados y en la otra orilla lejana
  const SIT = [[-13.5, -13, 1.05], [13.2, -17, 1.15], [-17, -25, 1.25], [18, -9, 0.95], [21.5, -24, 1.2], [-11, -44, 1.35], [6, -47, 1.3], [-24, -9, 1.05], [28, -15, 1.1], [-31, -20, 1.3], [35, -30, 1.4], [-39, -8, 1.2], [44, -12, 1.2], [15, -40, 1.3], [-26, -41, 1.4], [30, -46, 1.45], [-48, -30, 1.5], [54, -36, 1.5], [-62, -14, 1.4], [66, -20, 1.4], [-8, -62, 1.5], [22, -66, 1.6], [-40, -62, 1.6], [48, -64, 1.6], [-16, -86, 1.7], [4, -92, 1.8], [30, -90, 1.7], [-34, -92, 1.8], [-54, -84, 1.7], [56, -92, 1.8], [-74, -70, 1.7], [76, -72, 1.7], [14, -78, 1.6], [-4, -100, 1.8], [44, -104, 1.8], [-24, -108, 1.9], [-84, -40, 1.6], [90, -44, 1.6]];
  const q = new THREE.Quaternion(), M = new THREE.Matrix4(), PIN = [];
  CH.pinos.forEach((par, v) => { const L = SIT.filter((_, i) => i % 2 === v); for (const im of par) { const o = new THREE.InstancedMesh(im.geometry, im.material, L.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    L.forEach(([x, z, s], i) => { q.setFromAxisAngle(UP, rnd(x + z * 7) * TAU); M.compose(V(x, hT(x, z), z), q, V(s, s * mx(0.85, 1.1, rnd(x)), s)); o.setMatrixAt(i, M); if (im === par[1]) { const a = rnd(x * 1.3 + z), b = mx(0.52, 0.98, rnd(z * 2.1 + x)) * Math.min(1, (Math.hypot(x - CASA.O.x, z - CASA.O.z) / 22) ** 2); o.setColorAt(i, new THREE.Color(b * mx(0.72, 0.98, a), b, b * mx(0.98, 0.72, a))); } }); if (im === par[1]) im.material.alphaToCoverage = true; scene.add(o); PIN.push(o); } });
  return { m1, m2, PIN };
}

// ------------------------------------------------------------------ el fondo: bruma en el horizonte, tres montes que se pierden en ella y el pinar
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function fondo(scene, renderer, pinos) {
  // 1 · la bruma: une el cielo del HDRI con el horizonte (gris violeta abajo, algo más rosada encima, y se deshace en las nubes)
  const bg = new THREE.CylinderGeometry(385, 385, 230, 64, 1, true).translate(0, 85, 0);
  const br = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: { uBr: ZU.uBr }, side: THREE.BackSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `uniform vec3 uBr; varying vec3 vP; ${GL_Z}
void main(){ vec3 d = normalize(vP - cameraPosition); float el = degrees(asin(clamp(d.y, -1.0, 1.0))), az = degrees(atan(d.x, -d.z)); float n = zF(vec2(az * 0.055, el * 0.42) + 3.0), m = zF(vec2(az * 0.021 + 7.0, el * 0.16));
  vec3 c = mix(uBr, uBr * vec3(1.10, 0.98, 0.96), smoothstep(1.0, 8.0, el)) * (0.86 + 0.28 * n); float a = 1.0 - smoothstep(5.0, 19.0, el + 9.0 * (m - 0.5) + 4.0 * (n - 0.5)); gl_FragColor = vec4(c, a); ${FIN} }` }));
  br.frustumCulled = false; br.renderOrder = -20; scene.add(br);
  // 2 · los montes: perfil de ruido (sin bultitos), monte bajo y calveros, y neblina en el pie
  for (const [ra, h0, h1, nie, se] of [[345, 13, 47, 0.80, 5.1], [250, 7, 27, 0.62, 17.3], [178, 4, 14, 0.42, 31.7]]) {
    const p = [], a = [], ix = [], n = 420;
    for (let i = 0; i <= n; i++) { const u = i / n, an = (u - 0.5) * Math.PI * 1.35, k = cl(0.62 * fb(u * 7 + se, 1.3) + 0.26 * fb(u * 23 + se, 4.1) + 0.12 * fb(u * 71 + se, 9.7)), y = h0 + (h1 - h0) * sm(0.2, 0.8, k) + (420 - ra) * 0.0016 * fb(u * 900, se), x = Math.sin(an) * ra, z = -12 - Math.cos(an) * ra;
      p.push(x, -5, z, x, y, z); a.push(u * ra * 4.2, 0, y, u * ra * 4.2, 1, y); if (i < n) { const j = i * 2; ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uBr: ZU.uBr, uN: { value: nie }, uS: { value: se } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aM; varying vec3 vM; varying float vY; void main(){ vM = aM; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uBr; uniform float uN, uS; varying vec3 vM; varying float vY; ${GL_Z}
void main(){ vec2 q = vec2(vM.x, vY * 2.2); float a = zF(q * 0.028 + uS), b = zF(q * 0.21 + uS), c = zN(q * 0.9); vec3 bo = vec3(0.030, 0.036, 0.030) * (0.55 + 0.6 * b + 0.5 * c), ca = vec3(0.115, 0.095, 0.062) * (0.8 + 0.4 * b);
  vec3 co = mix(bo, ca, smoothstep(0.56, 0.66, a)); float pie = smoothstep(0.75, 0.0, (vY + 2.0) / max(vM.z, 1.0) + 0.35 * (zF(vec2(vM.x * 0.012, vY * 0.05) + uS) - 0.5)); gl_FragColor = vec4(mix(co, uBr * 0.93, clamp(uN + (1.0 - uN) * 0.75 * pie, 0.0, 1.0)), 1.0); ${FIN} }` }));
    m.frustumCulled = false; scene.add(m);
  }
  // 3 · el pinar: los dos pinos del chalet horneados a textura, en filas de tarjetas que miran a la cámara
  const oc = new THREE.OrthographicCamera(-5.9, 5.9, 11.4, -0.4, 0.1, 40); oc.position.set(0.7, 0, 20); const ca0 = renderer.getClearColor(new THREE.Color()), al0 = renderer.getClearAlpha();
  const tex = pinos.map(par => { const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0x9aa4c8, 0x2a221a, 1.7)); const d = new THREE.DirectionalLight(0xffc08c, 1.3); d.position.set(7, 5, 8); s.add(d);
    par.forEach((im, j) => s.add(new THREE.Mesh(im.geometry, new THREE.MeshLambertMaterial({ map: im.material.map, color: im.material.color, vertexColors: !!j, alphaTest: j ? 0.5 : 0, side: j ? THREE.DoubleSide : THREE.FrontSide }))));
    const rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 4 });
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, oc); renderer.setRenderTarget(null); return rt.texture; });
  renderer.setClearColor(ca0, al0);
  const L = [[], []]; let id = 0;
  for (const [ra, pa] of [[62, 6.4], [76, 5.8], [92, 5.6], [112, 5.6], [136, 6.0], [164, 6.6]]) for (let s = -ra * 1.15; s < ra * 1.15; s += pa) { id++; const an = (s + (rnd(id) - 0.5) * pa * 0.9) / ra, rr = ra + (rnd(id + 0.3) - 0.5) * 11; if (rnd(id + 0.7) < 0.10 || (ra < 70 && Math.abs(an) < 0.16)) continue;
    const x = Math.sin(an) * rr, z = -8 - Math.cos(an) * rr; L[id % 2].push([x, hT(x, z) - 0.2, z, mx(0.72, 1.16, rnd(id + 0.5)), mx(0.55, 1.15, rnd(id + 0.9)), cl(0.10 + 0.52 * (rr - 55) / 110), rnd(id + 0.15) < 0.5 ? -1 : 1, mx(0.92, 1.25, rnd(id + 0.25))]); }
  L.forEach((l, v) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = l.length;
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap(q => q.slice(0, 4))), 4)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap(q => q.slice(4))), 4));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uBr: ZU.uBr, tP: { value: tex[v] } }, side: THREE.DoubleSide, alphaToCoverage: true, vertexShader: `attribute vec4 iP, iT; varying vec2 vU; varying vec2 vT; void main(){ vec3 d = cameraPosition - iP.xyz; d.y = 0.0; d = normalize(d); vec3 r = vec3(d.z, 0.0, -d.x);
  vec3 p = iP.xyz + r * position.x * 11.8 * iP.w * iT.w + vec3(0.0, position.y * 11.8 * iP.w - 0.4, 0.0); vU = vec2(0.5 + position.x * iT.z, position.y); vT = iT.xy; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D tP; uniform vec3 uBr; varying vec2 vU; varying vec2 vT; void main(){ vec4 q = texture2D(tP, vU); float a = smoothstep(0.22, 0.6, q.a); if (a < 0.05) discard; vec3 c = q.rgb / max(q.a, 0.05) * vT.x * 0.42; float h = vT.y + 0.30 * (1.0 - vT.y) * smoothstep(0.45, 0.0, vU.y);
  gl_FragColor = vec4(mix(c, uBr * 0.92, h), 1.0); ${FIN} gl_FragColor.a = a; }` })); m.frustumCulled = false; scene.add(m); });
}
// Pavesas: pocas y pequeñas, puntos nítidos que suben con el humo del tejado, se mecen y se apagan
function pavesas(scene, renderer) {
  const N = 110, g = new THREE.BufferGeometry(), s = []; for (let i = 0; i < N; i++) s.push(rnd(i + 0.11), rnd(i + 0.23), rnd(i + 0.37), rnd(i + 0.59)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 4));
  const O = CASA.O, S = CASA.S, m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uTz: ZU.uTz, uFk: ZU.uFk, uPx: { value: renderer.getPixelRatio() } }, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aS; uniform float uTz, uFk, uPx; varying float vA, vF;
void main(){ float vi = 2.4 + 2.4 * aS.y, ph = fract(aS.x + uTz / vi), s = ph * vi; vec3 p = vec3(${(O.x - 0.2).toFixed(2)} + (aS.z - 0.5) * 9.5, ${(O.y + 7.0 * S).toFixed(2)} + aS.w, ${(O.z - 3 * S).toFixed(2)} + (aS.y - 0.5) * 6.0);
  p += vec3(0.95 * s + 0.7 * sin(s * 2.3 + aS.x * 40.0) * ph, (2.6 + 2.6 * aS.w) * s - 0.22 * s * s, -0.4 * s + 0.5 * cos(s * 1.9 + aS.w * 31.0) * ph); vF = ph;
  vA = smoothstep(0.0, 0.06, ph) * smoothstep(1.0, 0.7, ph) * uFk * (0.6 + 0.4 * sin(uTz * 19.0 + aS.z * 50.0)) * step(0.2, uFk); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = uPx * mix(2.2, 5.0, aS.w * aS.w) * clamp(30.0 / gl_Position.w, 0.7, 1.5); }`,
    fragmentShader: 'varying float vA, vF; void main(){ if (length(gl_PointCoord - 0.5) > 0.5 || vA < 0.05) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.30), vec3(0.86, 0.22, 0.05), smoothstep(0.1, 0.8, vF)), vA); }' })); m.frustumCulled = false; m.renderOrder = 24; scene.add(m);
}

// ------------------------------------------------------------------ todo junto
export async function makeMundo(R, { scene, renderer }) {
  // el sol se pone a la espalda de la cámara (a la derecha): ilumina la trasera del camión; detrás de la casa, el cielo violeta
  const E = await R.entorno(renderer, scene, { hdri: 'belfast_sunset_puresky', intensidad: 0.3, sombraTam: 26, sombraRes: 2048 });
  const az = Math.atan2(E.dir.z, E.dir.x), quiero = Math.atan2(0.86, 0.5), rot = az - quiero; scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot;
  const el = 0.3; E.dir.set(Math.cos(quiero) * Math.cos(el), Math.sin(el), Math.sin(quiero) * Math.cos(el));
  E.sol.color.setRGB(1.0, 0.72, 0.5); E.sol.intensity = 1.7; E.sol.shadow.bias = -0.0004; E.sol.shadow.normalBias = 0.03; E.seguir(V(1.2, 0, -4));
  terreno(R, scene);
  const RIO = rio(renderer, scene), CAM = camion(R, scene), CA = await casa(R, scene, renderer), PL = await plantas(R, scene, CA.CH); fondo(scene, renderer, CA.CH.pinos); pavesas(scene, renderer);
  const ocultos = [PL.m1, PL.m2];
  function set(t, cam, o) {
    CA.set(t, cam, o.k); ZU.uTz.value = t; RIO.U.uT.value = t;
    { const T = window.__T ? window.__T() : null, c = T ? T.caudal + 0.35 : 1e9; ZU.uMo.value.set(T ? sm(c, c + 0.8, t) * sm(T.seca + 0.3, T.tu, t) : 0, 4.6 - 1.9 * Math.max(0, t - c)); }      // la pared se moja desde «caudal» y el agua baja
    RIO.U.uCam.value.copy(cam.position);
    const des = f => Math.max(0, Math.sin(TAU * (t * 1.55 + f))) ** 6 + 0.7 * Math.max(0, Math.sin(TAU * (t * 1.55 + f + 0.14))) ** 8;
    CAM.AZ.forEach((m, i) => { m.emissiveIntensity = 0.5 + 4.2 * des(i * 0.5); });
  }
  return { E, set, hT, persiana: CAM.persiana, palanca: CAM.palanca, pomo: CAM.pomo, reflejar: cam => RIO.reflejar(cam, ocultos), CAM, CA, RIO, PL };
}
