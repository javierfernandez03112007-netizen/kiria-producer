// «DÍA 3/7 · Flashcards» (anuncio de la app, guion de Adrián con el gancho nuevo de Javi del 1 dic: segmentar y dar
// curiosidad en 3 s con algo raro). Una cabeza de cristal llena de palabras del temario que se le escapan por la nuca como
// arena; la arena dibuja la curva del olvido; los repasos (tarjetas que se giran) la levantan y cada vez cae más despacio;
// el calendario de repasos; una tarjeta nueva y un mazo importado que estalla en abanico (∞); la cabeza medio vacía.
// Motor de projects/bomberados_fomo/web/fomo.js (vía ruleta.js).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e5 = x => { x = cl(x); return x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2; };
const eO = x => 1 - Math.pow(1 - cl(x), 3);
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1;
const W2 = 1080, H2 = 1920, RW = Math.round(W2 * PRX), RH = Math.round(H2 * PRX);

// tiempo deformado (cámara lenta / congelado): keys = [[t, ritmo], ...]; tau(t) = base + ∫ ritmo dt (ritmo interpolado)
function warp(keys, base = 0) {
  return t => {
    let tau = base, pT = keys[0][0], pR = keys[0][1];
    if (t <= pT) return base + (t - pT) * pR;
    for (let i = 1; i < keys.length; i++) {
      const [kt, kr] = keys[i];
      if (t <= kt) { const f = (t - pT) / (kt - pT), r = mx(pR, kr, f); return tau + (t - pT) * (pR + r) / 2; }
      tau += (kt - pT) * (pR + kr) / 2; pT = kt; pR = kr;
    }
    return tau + (t - pT) * pR;
  };
}

// ------------------------------------------------------------------ renderer, cámara, posproceso
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;                                    // capa 2D de scene.js, encima

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040506);
scene.fog = new THREE.FogExp2(0x040506, 0.05);
const cam = new THREE.PerspectiveCamera(30, W2 / H2, 0.02, 120);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.26;

const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
function quad(mat) { const s = new THREE.Scene(); s.add(new THREE.Mesh(quadGeo, mat)); return s; }
const copyMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null } }, vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: 'uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tSrc, vUv); }' });
const copyScene = quad(copyMat);
function blit(r, src, dst) { copyMat.uniforms.tSrc.value = src; r.setRenderTarget(dst); r.render(copyScene, quadCam); }

// escena en MSAA ×2 (con su profundidad); el posproceso en objetivos normales
const rtMS = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples: 2 });
rtMS.depthTexture = new THREE.DepthTexture(RW, RH); rtMS.depthTexture.type = THREE.UnsignedIntType;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType }));
composer.renderToScreen = false;
const PASS = (render, swap) => ({ enabled: true, needsSwap: swap, clear: false, renderToScreen: false, setSize() {}, dispose() {}, render });
composer.addPass(PASS((r, w, rb) => { r.setRenderTarget(rtMS); r.clear(); r.render(scene, cam); blit(r, rtMS.texture, rb); }, false));
// profundidad de campo: desenfoque a ½ y ¼ de resolución y mezcla según la distancia al plano de enfoque
const HT = () => ({ type: THREE.HalfFloatType });
const h1 = new THREE.WebGLRenderTarget(RW / 2, RH / 2, HT()), h2 = new THREE.WebGLRenderTarget(RW / 2, RH / 2, HT());
const q1 = new THREE.WebGLRenderTarget(RW / 4, RH / 4, HT()), q2 = new THREE.WebGLRenderTarget(RW / 4, RH / 4, HT());
const blurMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
  void main(){ vec4 c = texture2D(tSrc, vUv) * 0.2270;
    c += (texture2D(tSrc, vUv + uDir * 1.3846) + texture2D(tSrc, vUv - uDir * 1.3846)) * 0.3162;
    c += (texture2D(tSrc, vUv + uDir * 3.2308) + texture2D(tSrc, vUv - uDir * 3.2308)) * 0.0703;
    gl_FragColor = c; }` });
const blurScene = quad(blurMat);
function blur(r, src, tmp, w, h, s) {
  blurMat.uniforms.tSrc.value = src.texture; blurMat.uniforms.uDir.value.set(s / w, 0); r.setRenderTarget(tmp); r.render(blurScene, quadCam);
  blurMat.uniforms.tSrc.value = tmp.texture; blurMat.uniforms.uDir.value.set(0, s / h); r.setRenderTarget(src); r.render(blurScene, quadCam);
}
const dofMat = new THREE.ShaderMaterial({ uniforms: { tSharp: { value: null }, tB1: { value: h1.texture }, tB2: { value: q1.texture }, tDepth: { value: rtMS.depthTexture },
  uFocus: { value: 1 }, uAp: { value: 0 }, uNear: { value: 0.02 }, uFar: { value: 120 } }, vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D tSharp, tB1, tB2, tDepth; uniform float uFocus, uAp, uNear, uFar; varying vec2 vUv;
  void main(){
    float d = texture2D(tDepth, vUv).r;
    float z = uNear * uFar / (uFar - d * (uFar - uNear));
    float coc = clamp(uAp * abs(z - uFocus) / max(z, 0.01), 0.0, 1.0);
    vec4 s = texture2D(tSharp, vUv), b1 = texture2D(tB1, vUv), b2 = texture2D(tB2, vUv);
    gl_FragColor = coc < 0.45 ? mix(s, b1, coc / 0.45) : mix(b1, b2, (coc - 0.45) / 0.55);
  }` });
const dofScene = quad(dofMat);
const dof = PASS((r, w, rb) => {
  blit(r, rb.texture, h1); blur(r, h1, h2, RW / 2, RH / 2, 1.0);
  blit(r, h1.texture, q1); blur(r, q1, q2, RW / 4, RH / 4, 1.6);
  dofMat.uniforms.tSharp.value = rb.texture; r.setRenderTarget(w); r.render(dofScene, quadCam);
}, true);
composer.addPass(dof);
const bloom = new UnrealBloomPass(new THREE.Vector2(W2 / 2, H2 / 2), 0.42, 0.35, 1.15);
composer.addPass(bloom);

const accRT = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType });
const accMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uW: { value: 1 } }, vertexShader: VQ,
  fragmentShader: 'uniform sampler2D tSrc; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb * uW, 1.0); }',
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
const accScene = quad(accMat);
const finMat = new THREE.ShaderMaterial({
  uniforms: { tSrc: { value: null }, uTime: { value: 0 }, uExp: { value: 1 }, uVig: { value: 1 }, uGrain: { value: 0.03 }, uCA: { value: 0.002 },
    uDim: { value: 1 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D tSrc; uniform float uTime, uExp, uVig, uGrain, uCA, uDim, uFlash; uniform vec3 uFlashCol; varying vec2 vUv;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
  void main(){
    vec2 d = vUv - 0.5; vec2 o = d * uCA;
    vec3 c = vec3(texture2D(tSrc, vUv - o).r, texture2D(tSrc, vUv).g, texture2D(tSrc, vUv + o).b) * uExp;
    c = aces(c);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c * vec3(0.92, 1.0, 1.07), c * vec3(1.05, 1.0, 0.93), smoothstep(0.15, 0.75, l));   // sombras frías, luces cálidas
    c *= mix(1.0, smoothstep(1.08, 0.3, length(d * vec2(0.92, 1.0))), uVig);
    c = mix(c, uFlashCol, uFlash);
    c *= uDim;
    c = srgb(clamp(c, 0.0, 1.0));
    c += (h(vUv * vec2(1080.0, 1920.0) + fract(uTime * 7.31)) - 0.5) * uGrain;
    gl_FragColor = vec4(c, 1.0);
  }` });
const finScene = quad(finMat);

// ------------------------------------------------------------------ texturas de lienzo
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = o.aniso || 1; return t;
}
function rrect(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
function fitText(x, s, maxW, px, fam, w = 400) { let p = px; x.font = `${w} ${p}px ${fam}`; while (x.measureText(s).width > maxW && p > 10) { p -= 4; x.font = `${w} ${p}px ${fam}`; } return p; }
function flameIcon(x, cx, cy, s) {      // llama de pictograma
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.beginPath(); x.moveTo(0, -60); x.bezierCurveTo(30, -25, 48, 0, 30, 40); x.bezierCurveTo(18, 62, -18, 62, -30, 40);
  x.bezierCurveTo(-46, 8, -20, -8, -10, -30); x.bezierCurveTo(-4, -10, 4, -8, 0, -60); x.fillStyle = '#d62a1e'; x.fill();
  x.beginPath(); x.moveTo(2, -18); x.bezierCurveTo(18, 4, 22, 22, 12, 40); x.bezierCurveTo(4, 52, -14, 50, -18, 36);
  x.bezierCurveTo(-24, 18, -6, 10, 2, -18); x.fillStyle = '#f7a21b'; x.fill(); x.restore();
}
function noiseTex() {                // ruido fractal que se repite (llamas, humo, polvo)
  const N = 256, a = new Float32Array(N * N);
  for (let o = 0, amp = 1, f = 4; o < 5; o++, amp *= 0.5, f *= 2) {
    const gr = []; for (let i = 0; i < f * f; i++) gr.push(rnd(i * 13.7 + o * 101.3));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / N * f, fy = y / N * f, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const s = v => v * v * (3 - 2 * v), G = (i, j) => gr[((j % f) * f + (i % f))];
      a[y * N + x] += mx(mx(G(ix, iy), G(ix + 1, iy), s(tx)), mx(G(ix, iy + 1), G(ix + 1, iy + 1), s(tx)), s(ty)) * amp;
    }
  }
  const t = canvasTex(N, N, (x) => { const im = x.createImageData(N, N); for (let i = 0; i < N * N; i++) { const v = Math.round(cl((a[i] / 1.9 - 0.5) * 1.6 + 0.5) * 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }, { srgb: false });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const NODOF = [];
function titleMesh(lines, wM, opts = {}) {   // rótulo 3D (lienzo): lines = [[texto, px, familia, color], ...]
  const Wc = 1400, Hc = opts.h || 600;
  const tex = canvasTex(Wc, Hc, (x) => {
    if (opts.plate) { rrect(x, 20, 10, Wc - 40, Hc - 20, Hc * 0.18); x.fillStyle = 'rgba(8,8,10,0.62)'; x.fill(); }
    x.textAlign = 'center'; let y = opts.y0 || 0;
    for (const [s, px, fam, col] of lines) {
      y += px * 0.92; fitText(x, s, Wc - 60, px, fam, fam === 'Inter' ? 800 : 400);
      if (col === 'fire') { const gg = x.createLinearGradient(0, y - px * 0.8, 0, y); gg.addColorStop(0, '#fff3b0'); gg.addColorStop(0.55, '#ffb52e'); gg.addColorStop(1, '#ff5a1f'); x.fillStyle = gg; }
      else x.fillStyle = col;
      x.shadowColor = 'rgba(0,0,0,0.7)'; x.shadowBlur = 26; x.fillText(s, Wc / 2, y); x.shadowBlur = 0; y += px * 0.18;
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, wM * Hc / Wc), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: true, alphaTest: 0.02, fog: false }));
  m.material.color.setScalar(opts.hdr || 1.25); m.renderOrder = 30; m.visible = false; return m;
}

// ------------------------------------------------------------------ llamas: láminas que miran a la cámara (eje vertical) con ruido que sube
let NOISE;
const FLAMES = [];
const FV = `attribute vec3 aOff; attribute vec2 aSize; attribute float aSeed;
uniform vec3 uCam; uniform float uInt, uSX, uSH;
varying vec2 vUv; varying float vSeed;
void main(){
  vec4 wc = modelMatrix * vec4(aOff.x * uSX, aOff.y, aOff.z, 1.0);
  vec3 d = vec3(uCam.x - wc.x, 0.0, uCam.z - wc.z); d = length(d) > 1e-4 ? normalize(d) : vec3(0.0, 0.0, 1.0);
  vec3 rg = vec3(d.z, 0.0, -d.x);
  float h = aSize.y * uSH * (0.12 + 0.88 * uInt);
  vec3 p = wc.xyz + rg * position.x * aSize.x * mix(1.0, uSX, 0.75) * (0.55 + 0.45 * uInt) + vec3(0.0, (position.y + 0.5) * h, 0.0);
  vUv = position.xy + 0.5; vSeed = aSeed;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FFR = `uniform sampler2D uTex; uniform float uTime, uInt, uBright;
varying vec2 vUv; varying float vSeed;
void main(){
  float t = uTime * (0.85 + 0.3 * vSeed);
  vec2 uv = vUv;
  float n1 = texture2D(uTex, vec2(uv.x * 0.8 + vSeed * 3.1, uv.y * 0.55 - t * 1.0)).r;
  float n2 = texture2D(uTex, vec2(uv.x * 1.7 + vSeed * 7.7, uv.y * 1.2 - t * 1.8)).r;
  float n3 = texture2D(uTex, vec2(uv.x * 3.3 - vSeed * 1.3, uv.y * 2.6 - t * 3.0)).r;
  float n = n1 * 0.55 + n2 * 0.3 + n3 * 0.15;
  float y = uv.y;
  float x = uv.x - 0.5 + (n1 - 0.5) * 0.42 * y + sin(t * 2.1 + vSeed * 6.0) * 0.05 * y;
  float w = mix(0.46, 0.05, pow(y, 0.8));
  float e = abs(x) / w;
  float shape = 1.0 - smoothstep(0.45, 1.0, e + (n - 0.5) * 0.85);
  float top = 1.0 - smoothstep(0.3, 1.0, y + (n - 0.5) * 0.75);
  float f = clamp(shape * top * smoothstep(0.0, 0.08, y), 0.0, 1.0) * smoothstep(0.0, 0.3, uInt);
  if (f < 0.01) discard;
  float heat = f * (1.0 - 0.55 * y) * (1.0 - 0.45 * clamp(e, 0.0, 1.0));
  vec3 col = mix(vec3(0.42, 0.035, 0.008), vec3(1.0, 0.3, 0.035), smoothstep(0.03, 0.3, heat));
  col = mix(col, vec3(1.0, 0.62, 0.2), smoothstep(0.32, 0.68, heat));
  col = mix(col, vec3(1.0, 0.88, 0.62), smoothstep(0.75, 0.98, heat));
  gl_FragColor = vec4(col * f * uBright, f);
}`;
class Flames {
  constructor(list, o = {}) {        // list: [[x, y, z, ancho, alto], ...] (coordenadas del grupo)
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.getAttribute('position'));
    const off = new Float32Array(list.length * 3), sz = new Float32Array(list.length * 2), sd = new Float32Array(list.length);
    list.forEach((f, i) => { off.set([f[0], f[1], f[2]], i * 3); sz.set([f[3], f[4]], i * 2); sd[i] = rnd(i * 3.7 + (o.seed || 0)); });
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3)); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(sz, 2));
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(sd, 1)); g.instanceCount = list.length;
    this.u = { uTex: { value: NOISE }, uTime: { value: 0 }, uInt: { value: 1 }, uBright: { value: o.bright || 1.6 }, uCam: { value: new THREE.Vector3() }, uSX: { value: 1 }, uSH: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: FV, fragmentShader: FFR, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; FLAMES.push(this);
  }
}
function tongues(n, seed, fn) { const L = []; for (let i = 0; i < n; i++) L.push(fn(i, a => rnd(i * 9.31 + seed * 3.3 + a * 1.77))); return L; }

// ------------------------------------------------------------------ partículas (sin estado: posición = f(semilla, tiempo)): humo, chispas, polvo
const PV = `attribute vec4 aSeed;
uniform float uTime, uLife, uRise, uAcc, uSize, uGrow, uTurb, uKill0, uKill1, uOn0, uOn1, uConv, uStretch, uJet, uDisc, uRot, uV0, uDrag, uGrav, uSpreadA, uSpreadB, uSX;
uniform vec3 uOrigin, uExtent, uDir; uniform float uFloor;
varying vec2 vUv; varying float vAge; varying float vA; varying float vSeed;
vec3 h3(float n){ return fract(sin(vec3(n, n + 1.37, n + 2.71) * vec3(127.1, 311.7, 74.7)) * 43758.5453); }
void main(){
  float life = uLife * (0.65 + 0.7 * aSeed.w);
  float tt = uTime - aSeed.x * life;
  float k = floor(tt / life);
  float age = tt - k * life;
  float born = uTime - age;
  float a01 = age / life;
  vec3 r = h3(aSeed.y * 53.1 + k * 7.13 + aSeed.z * 3.7);
  vec3 p; float size;
  if (uJet > 0.5) {
    float d = uV0 / uDrag * (1.0 - exp(-uDrag * age));
    vec3 sd = normalize(cross(uDir, vec3(0.0, 1.0, 0.0)) + vec3(1e-4));
    vec3 u2 = normalize(cross(sd, uDir));
    vec2 q = (r.xy - 0.5) * 2.0; q *= sqrt(r.z + 0.05);
    p = uOrigin + uDir * d + (sd * q.x + u2 * q.y) * (uSpreadA * d + uSpreadB * age);
    p.y += -uGrav * age * age + uRise * age * age;
    float under = max(0.0, uFloor - p.y);
    p.y += under * (1.0 + 0.3 * r.z); p.xz += normalize(vec2(q.x, q.y) + vec2(1e-3)) * under * 1.4;
    size = uSize * (0.2 + uGrow * d + 0.45 * age) * (0.6 + 0.8 * r.z);
  } else {
    vec3 o = (r - 0.5) * 2.0;
    if (uDisc > 0.5) { float an = r.x * 6.2831, rr = sqrt(r.z); o = vec3(cos(an) * rr, o.y, sin(an) * rr); }
    o.x *= uSX;
    p = uOrigin + o * uExtent;
    p.y += uRise * age + uAcc * age * age;
    p.xz = mix(p.xz, uOrigin.xz, clamp(a01 * uConv, 0.0, 0.9));
    float ph = r.x * 6.2831 + aSeed.z * 12.0;
    p.x += uTurb * (sin(age * 5.1 + ph + uTime * 1.7) + 0.5 * sin(age * 11.3 + ph * 1.7)) * a01;
    p.z += uTurb * (cos(age * 4.3 + ph + uTime * 1.3) + 0.5 * cos(age * 9.7 + ph * 2.1)) * a01;
    size = uSize * (0.55 + 0.9 * r.z) * mix(1.0, uGrow, a01);
  }
  float a = smoothstep(0.0, 0.08, a01) * (1.0 - smoothstep(0.5, 1.0, a01));
  a *= 1.0 - smoothstep(uKill0, uKill1, born);
  a *= smoothstep(uOn0, uOn0 + 0.05, born) * (1.0 - smoothstep(uOn1 - 0.05, uOn1, born));
  vA = a; vAge = a01; vSeed = aSeed.y;
  vUv = position.xy + 0.5;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float ang = (aSeed.z - 0.5) * uRot + uTime * 0.25 * (aSeed.w - 0.5) * uRot;
  vec2 c = position.xy;
  c = vec2(c.x * cos(ang) - c.y * sin(ang), c.x * sin(ang) + c.y * cos(ang));
  c.y *= uStretch;
  mv.xy += c * size;
  gl_Position = projectionMatrix * mv;
}`;
const PF = `uniform sampler2D uTex; uniform vec3 uC0, uC1, uC2, uC3; uniform float uOpacity, uTime, uEdge;
varying vec2 vUv; varying float vAge; varying float vA; varying float vSeed;
void main(){
  float n = texture2D(uTex, vUv * 0.6 + vec2(vSeed * 7.0, vSeed * 3.0 - uTime * 0.1)).r;
  float d = length(vUv - 0.5) * 2.0;
  float m = smoothstep(1.0, 0.0, d + (n - 0.5) * uEdge);
  m *= m;
  vec3 col = vAge < 0.33 ? mix(uC0, uC1, vAge / 0.33) : (vAge < 0.66 ? mix(uC1, uC2, (vAge - 0.33) / 0.33) : mix(uC2, uC3, (vAge - 0.66) / 0.34));
  float a = m * vA * uOpacity;
  if (a < 0.003) discard;
  gl_FragColor = vec4(col * a, a);
}`;
class Parts {
  constructor(n, o) {
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.getAttribute('position'));
    const s = new Float32Array(n * 4), sd = o.seed || 1;
    for (let i = 0; i < n; i++) { s[i * 4] = rnd(i * 4.13 + sd); s[i * 4 + 1] = rnd(i * 7.31 + sd * 1.7); s[i * 4 + 2] = rnd(i * 1.97 + sd * 3.1); s[i * 4 + 3] = rnd(i * 5.71 + sd * 0.3); }
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const C = c => new THREE.Vector3(...c);
    this.u = {
      uTime: { value: 0 }, uLife: { value: o.life || 1 }, uRise: { value: o.rise ?? 1 }, uAcc: { value: o.acc || 0 }, uSize: { value: o.size || 0.2 },
      uGrow: { value: o.grow ?? 1 }, uTurb: { value: o.turb || 0 }, uKill0: { value: 1e9 }, uKill1: { value: 1e9 + 1 }, uOn0: { value: -1e9 }, uOn1: { value: 1e9 },
      uConv: { value: o.conv || 0 }, uStretch: { value: o.stretch || 1 }, uJet: { value: o.jet ? 1 : 0 }, uDisc: { value: o.disc ? 1 : 0 }, uRot: { value: o.rot ?? 6.28 },
      uV0: { value: o.v0 || 6 }, uDrag: { value: o.drag || 2 }, uGrav: { value: o.grav || 0 }, uSpreadA: { value: o.spreadA || 0.15 }, uSpreadB: { value: o.spreadB || 0.2 },
      uSX: { value: 1 }, uFloor: { value: o.floor ?? -1e9 }, uOrigin: { value: V(0, 0, 0) }, uExtent: { value: o.extent ? C(o.extent) : V(0.1, 0.1, 0.1) }, uDir: { value: V(1, 0, 0) },
      uTex: { value: NOISE }, uC0: { value: C(o.c[0]) }, uC1: { value: C(o.c[1]) }, uC2: { value: C(o.c[2]) }, uC3: { value: C(o.c[3]) },
      uOpacity: { value: o.opacity ?? 1 }, uEdge: { value: o.edge ?? 0.9 },
    };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: o.add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order || 10;
  }
  at(x, y, z) { this.u.uOrigin.value.set(x, y, z); return this; }
}
const SMOKE_C = [[0.07, 0.065, 0.06], [0.05, 0.048, 0.046], [0.04, 0.04, 0.042], [0.035, 0.035, 0.038]];
const EMBER_C = [[6, 3, 0.9], [4.5, 1.6, 0.35], [2.2, 0.55, 0.1], [0.4, 0.08, 0.02]];
const POWDER_C = [[0.92, 0.89, 0.78], [0.8, 0.77, 0.67], [0.68, 0.66, 0.59], [0.58, 0.57, 0.53]];
function fireSet(group, at, flames, o) {   // llamas + humo + chispas
  const F = new Flames(flames, { seed: o.seed, bright: o.bright });
  const s = new Parts(o.smokeN, { life: 3.2, rise: 0.7, acc: 0.05, size: o.smokeSize, grow: 1.9, turb: 0.3, conv: 0.15, rot: 6.28, opacity: 0.55, c: SMOKE_C, seed: o.seed + 9, extent: o.extent, disc: o.disc, order: 11 });
  const e = new Parts(o.emberN, { life: 2.2, rise: 0.8, acc: 0.3, size: o.emberSize || 0.012, grow: 0.6, turb: 0.4, rot: 0, edge: 0.2, add: true, c: EMBER_C, seed: o.seed + 17, extent: o.extent, disc: o.disc, order: 13 });
  s.at(at.x, at.y + (o.smokeY || 0.9), at.z); e.at(at.x, at.y + 0.2, at.z);
  group.add(F.mesh, s.mesh, e.mesh);
  return { F, s, e };
}

// ------------------------------------------------------------------ materiales
const M = {};
function mats() {
  M.paint = new THREE.MeshPhysicalMaterial({ color: 0xb0121a, roughness: 0.3, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.08 });
  M.chrome = new THREE.MeshStandardMaterial({ color: 0xe0e0e0, metalness: 1.0, roughness: 0.16 });
  M.black = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.42 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.72 });
  M.yellow = new THREE.MeshStandardMaterial({ color: 0xf2c218, roughness: 0.4 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x5a5e66, metalness: 0.85, roughness: 0.45 });
}

// ------------------------------------------------------------------ el mundo: la cabeza de cristal (S0), la curva del olvido, el calendario (S1) y el mazo (S2)
const world = new THREE.Group(); scene.add(world);
cam.far = 200; cam.updateProjectionMatrix(); dofMat.uniforms.uFar.value = 200;
function put(geo, mat, x, y, z, parent = world) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const HEAD = V(-0.75, 1.7, 0);                                // la cabeza mira hacia −x (la nuca, a la derecha de la pantalla)
const NUCA = V(-0.75 + 0.44, 1.62, 0);
const CX0 = -0.2, CDX = 0.26, CY0 = 0.55, CHY = 1.15, CZ = 0.05;   // la gráfica: día d → x = CX0 + d·CDX; recuerdo R → y = CY0 + R·CHY
const S1X = 9, S2X = -9;                                      // calendario (S1) y el mazo sin límite (S2)
const WORDS = ['HIDRANTE', 'BIE', 'UNE 23500', 'ERA', 'BLEVE', 'IPCI', 'TETRAEDRO', 'ADR', 'PAS', 'EPI', 'LEY 17/2015', 'ESPUMA', 'BAR', 'CO', 'MONÓXIDO', 'CALLEJERO', 'CAUDAL', 'LANZA', 'FLASHOVER', 'BACKDRAFT', 'COLUMNA SECA', 'RCP', 'ARNÉS', 'NUDO'];
const CARDS = [['¿QUÉ ES UNA BLEVE?', 'EXPLOSIÓN DE UN LÍQUIDO EN EBULLICIÓN QUE SE EXPANDE EN VAPOR'], ['UNE 23500', 'ABASTECIMIENTO DE AGUA CONTRA INCENDIOS'],
  ['LADOS DEL TETRAEDRO DEL FUEGO', 'COMBUSTIBLE, COMBURENTE, ENERGÍA Y REACCIÓN EN CADENA'], ['UNE-EN 15090', 'CALZADO PARA BOMBEROS']];
let HEADG, HEADU, WORDM = [], SAND, SAND2, PILE, CURVE_A, CURVE_B, AXES, CARDM = [], CAL = [], FAN = [], FILEBOX, DUST;

const XRAY_V = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
const XRAY_F = 'uniform vec3 uCol; uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); f = pow(f, 2.2); gl_FragColor = vec4(uCol * (0.03 + 1.3 * f) * uA, 1.0); }';
function glassMat(col, a) { return new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(col) }, uA: { value: a } }, vertexShader: XRAY_V, fragmentShader: XRAY_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, fog: false }); }
function wordTex(s, col = '#FFE2A0') {
  return canvasTex(512, 128, (x, w, h) => { x.textAlign = 'center'; fitText(x, s, w - 40, 96, 'Bebas'); x.shadowColor = col; x.shadowBlur = 18; x.fillStyle = col; x.fillText(s, w / 2, 96); x.shadowBlur = 0; x.fillStyle = '#FFFFFF'; x.fillText(s, w / 2, 96); });
}
function wrapLines(x, s, maxW) { const out = []; let line = ''; for (const wd of s.split(' ')) { const t2 = line ? line + ' ' + wd : wd; if (x.measureText(t2).width > maxW && line) { out.push(line); line = wd; } else line = t2; } if (line) out.push(line); return out; }
function cardTex(title, body, back) {
  return canvasTex(640, 400, (x, w, h) => {
    rrect(x, 4, 4, w - 8, h - 8, 34); x.fillStyle = back ? '#14161b' : '#F6F2E8'; x.fill();
    x.lineWidth = 8; x.strokeStyle = back ? '#3EF08A' : '#FF7A1A'; x.stroke();
    x.fillStyle = back ? '#3EF08A' : '#FF7A1A'; rrect(x, 4, 4, w - 8, 70, 34); x.fill(); x.fillRect(4, 40, w - 8, 34);
    x.fillStyle = back ? '#0b0c10' : '#FFFFFF'; x.textAlign = 'center'; x.font = '400 54px Bebas'; x.fillText(back ? 'RESPUESTA' : 'PREGUNTA', w / 2, 58);
    x.fillStyle = back ? '#F4F6F8' : '#16181d'; x.font = `400 ${back ? 50 : 66}px Bebas`;
    const L = wrapLines(x, back ? body : title, w - 80); L.forEach((s, i) => x.fillText(s, w / 2, 170 + i * (back ? 56 : 72) - (L.length - 1) * (back ? 22 : 30)));
  }, { aniso: 8 });
}
function makeCard(i) {
  const [q, a] = CARDS[i % CARDS.length];
  const g = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.4), new THREE.MeshStandardMaterial({ map: cardTex(q, a, false), roughness: 0.5, side: THREE.FrontSide }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.4), new THREE.MeshStandardMaterial({ map: cardTex(q, a, true), roughness: 0.5, side: THREE.FrontSide }));
  back.rotation.y = Math.PI; back.position.z = -0.003; front.position.z = 0.003;
  const edge = new THREE.Mesh(new RoundedBoxGeometry(0.645, 0.405, 0.005, 2, 0.002), new THREE.MeshStandardMaterial({ color: 0xdedad0, roughness: 0.7 }));
  g.add(front, back, edge); g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function calTex(lab, col) {
  return canvasTex(512, 640, (x, w, h) => {
    rrect(x, 6, 6, w - 12, h - 12, 40); x.fillStyle = 'rgba(14,15,19,0.96)'; x.fill(); x.lineWidth = 8; x.strokeStyle = col; x.stroke();
    x.fillStyle = col; rrect(x, 6, 6, w - 12, 120, 40); x.fill(); x.fillRect(6, 70, w - 12, 56);
    x.fillStyle = '#0b0c10'; x.textAlign = 'center'; fitText(x, lab, w - 60, 96, 'Bebas'); x.fillText(lab, w / 2, 100);
  }, { aniso: 8 });
}
// la curva: sin repasar (cae a pique) y con repasos (diente de sierra que cada vez cae más despacio)
const S_FREE = 1 / Math.log(2.5);                              // R(1 día) = 40 %
const REV = [1, 3, 7], SS = [S_FREE, S_FREE * 2.5, S_FREE * 6.25, S_FREE * 15.6];
function rFree(d) { return Math.exp(-d / S_FREE); }
function rRev(d) { let t0 = 0, k = 0; for (; k < REV.length && d >= REV[k]; k++) t0 = REV[k]; return Math.exp(-(d - t0) / SS[k]); }
function curvePts(f, d1 = 7.6, n = 240) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const d = d1 * i / n; P.push(V(CX0 + d * CDX, CY0 + f(d) * CHY, CZ));
    for (const r of REV) if (f === rRev && d < r && d1 * (i + 1) / n >= r) { P.push(V(CX0 + r * CDX, CY0 + f(r - 1e-4) * CHY, CZ)); P.push(V(CX0 + r * CDX, CY0 + CHY, CZ)); }
  }
  return P;
}
function lineTube(pts, col, r) {
  const curve = new THREE.CurvePath(); for (let i = 0; i + 1 < pts.length; i++) if (pts[i].distanceTo(pts[i + 1]) > 1e-5) curve.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const geo = new THREE.TubeGeometry(curve, pts.length * 2, r, 8, false);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.2), fog: false, toneMapped: false }));
  m.userData.total = geo.index.count; geo.setDrawRange(0, 0); world.add(m); return m;
}

async function buildWorld() {
  scene.background = new THREE.Color(0x05060a); scene.fog = new THREE.FogExp2(0x05060a, 0.035);
  world.add(new THREE.HemisphereLight(0x8090c0, 0x1a120c, 0.45));
  const key = new THREE.SpotLight(0xffc48a, 40, 0, 0.6, 0.7, 1.4); key.position.set(-2.5, 5, 4); key.target.position.set(0, 1.2, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); world.add(key, key.target);
  const rim = new THREE.SpotLight(0x48d6ff, 30, 0, 0.6, 0.7, 1.4); rim.position.set(3, 4, -4); rim.target.position.set(0, 1.4, 0); world.add(rim, rim.target);
  const floor = put(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.3, metalness: 0.35 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
  const grid = []; for (let i = -20; i <= 20; i++) grid.push(V(i * 0.8, 0.01, -16), V(i * 0.8, 0.01, 16), V(-16, 0.01, i * 0.8), V(16, 0.01, i * 0.8));
  world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grid), new THREE.LineBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.22 })));
  // la cabeza de cristal (de perfil, mirando a −x): cráneo, cara, nariz, barbilla, oreja y cuello
  HEADG = new THREE.Group(); HEADG.position.copy(HEAD); world.add(HEADG);
  const gm = glassMat(0x9fe6ff, 0.55), gm2 = glassMat(0x9fe6ff, 0.35);
  const parts = [[new THREE.SphereGeometry(0.42, 48, 36), gm, [0.05, 0.05, 0], [1.08, 1.0, 0.85]], [new THREE.SphereGeometry(0.3, 40, 30), gm2, [-0.2, -0.22, 0], [0.9, 1.15, 0.78]],
    [new THREE.ConeGeometry(0.06, 0.17, 20), gm2, [-0.47, -0.13, 0], [1, 1, 1]], [new THREE.SphereGeometry(0.12, 24, 18), gm2, [-0.31, -0.5, 0], [1, 0.8, 1]],
    [new THREE.CylinderGeometry(0.16, 0.2, 0.55, 32, 1, true), gm2, [0.08, -0.72, 0], [1, 1, 0.9]], [new THREE.TorusGeometry(0.075, 0.022, 10, 24), gm, [0.08, -0.12, 0.33], [0.8, 1.2, 1]]];
  for (const [geo, m, p, s] of parts) { const k = new THREE.Mesh(geo, m); k.position.set(...p); k.scale.set(...s); HEADG.add(k); if (geo.type === 'ConeGeometry') k.rotation.z = Math.PI / 2; }
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.12, 0.18), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  inner.position.set(0.05, 0.05, 0); inner.scale.set(1.08, 1, 0.85); HEADG.add(inner);
  // las palabras del temario, dentro de la cabeza
  WORDS.forEach((s, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshBasicMaterial({ map: wordTex(s), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
    m.scale.setScalar(0.36 + 0.2 * rnd(i * 3.3)); m.userData = { i, ph: rnd(i * 7.1) * 6.28, r: 0.1 + 0.22 * rnd(i * 2.2), y: (rnd(i * 5.5) - 0.5) * 0.45, z: (rnd(i * 9.9) - 0.5) * 0.3, out: 0.15 + 0.6 * rnd(i * 4.4) };
    world.add(m); WORDM.push(m);
  });
  // la arena que se escapa por la nuca y el montón del suelo
  SAND = new Parts(900, { jet: true, life: 1.6, v0: 0.9, drag: 0.6, grav: 2.4, spreadA: 0.05, spreadB: 0.05, size: 0.012, grow: 0.2, rot: 0, edge: 0.3, add: true, floor: 0.02,
    c: [[3.2, 2.2, 0.9], [2.6, 1.6, 0.6], [1.8, 1.0, 0.35], [0.8, 0.4, 0.12]], seed: 61, order: 14 });
  SAND.u.uDir.value.set(1, -0.25, 0).normalize(); SAND.at(NUCA.x, NUCA.y, NUCA.z); world.add(SAND.mesh);
  PILE = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.22, 40, 1), new THREE.MeshStandardMaterial({ color: 0xc9a253, roughness: 0.9, emissive: 0x3a2a08, emissiveIntensity: 0.6 }));
  PILE.position.set(NUCA.x + 0.62, 0.0, 0); PILE.castShadow = true; world.add(PILE);
  // la gráfica: ejes, la curva sin repasos (naranja) y con repasos (verde)
  AXES = new THREE.Group(); world.add(AXES);
  const axM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.85, 0.9), fog: false });
  const ax1 = new THREE.Mesh(new THREE.BoxGeometry(7.8 * CDX, 0.012, 0.012), axM); ax1.position.set(CX0 + 3.9 * CDX, CY0, CZ); AXES.add(ax1);
  const ax2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, CHY * 1.1, 0.012), axM); ax2.position.set(CX0, CY0 + CHY * 0.55, CZ); AXES.add(ax2);
  for (let d = 1; d <= 7; d++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.05, 0.01), axM); k.position.set(CX0 + d * CDX, CY0, CZ); AXES.add(k); }
  CURVE_A = lineTube(curvePts(rFree), 0xff7a1a, 0.018);
  const pb = curvePts(rRev); CURVE_B = lineTube(pb, 0x3ef08a, 0.02);
  { let L = 0; const cum = [0]; for (let i = 1; i < pb.length; i++) { L += pb[i].distanceTo(pb[i - 1]); cum.push(L); } REVF = REV.map(d => { const x = CX0 + d * CDX; let i = pb.findIndex(p => p.x >= x - 1e-6); return cum[Math.max(0, i)] / L; }); }
  // las tarjetas de los repasos (se giran en el día 1, 3 y 7)
  for (let i = 0; i < 3; i++) { const c = makeCard(i); c.scale.setScalar(0.62); world.add(c); CARDM.push(c); }
  // el calendario (S1): HOY · MAÑANA · EN 3 DÍAS · EN 7 DÍAS, con su tarjeta cada uno
  [['HOY', '#FF7A1A'], ['MAÑANA', '#FFC83D'], ['EN 3 DÍAS', '#48D6FF'], ['EN 7 DÍAS', '#3EF08A']].forEach(([lab, col], i) => {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.12, 0.05, 3, 0.03), [0, 1, 2, 3, 4, 5].map(f => f === 4 ? new THREE.MeshStandardMaterial({ map: calTex(lab, col), roughness: 0.5, emissive: 0xffffff, emissiveMap: calTex(lab, col), emissiveIntensity: 0.25 }) : new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.5 })));
    p.position.set(S1X + (i % 2 ? 0.52 : -0.52), 1.95 - Math.floor(i / 2) * 1.25, 0); p.castShadow = true; world.add(p);
    const c = makeCard(i); c.scale.setScalar(1.05); world.add(c); CAL.push({ p, c, col });
  });
  const s1 = new THREE.SpotLight(0xfff0dc, 40, 0, 0.6, 0.7, 1.4); s1.position.set(S1X + 1.5, 5, 4); s1.target.position.set(S1X, 1.3, 0); world.add(s1, s1.target);
  // el mazo sin límite (S2): un archivo que vuela y estalla en un abanico de tarjetas
  FILEBOX = new THREE.Group(); world.add(FILEBOX);
  const fm = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }), fm2 = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 });
  const fb = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.64, 0.06, 2, 0.02), fm); FILEBOX.add(fb);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.065), fm2); fl.position.y = -0.18; FILEBOX.add(fl);
  for (let i = 0; i < 48; i++) { const c = makeCard(i); c.scale.setScalar(0.55); world.add(c); FAN.push(c); }
  const s2 = new THREE.SpotLight(0xfff0dc, 40, 0, 0.6, 0.7, 1.4); s2.position.set(S2X - 1.5, 5, 4); s2.target.position.set(S2X, 1.4, 0); world.add(s2, s2.target);
  DUST = new Parts(200, { life: 6, rise: 0.1, size: 0.02, grow: 0.2, turb: 0.25, rot: 0, edge: 0.5, add: true, c: [[1.6, 1.1, 0.5], [1.2, 0.8, 0.35], [0.8, 0.5, 0.25], [0.3, 0.15, 0.08]], seed: 41, extent: [3, 2, 3], order: 13 });
  DUST.at(0, 1.6, 0); world.add(DUST.mesh);
}

// ------------------------------------------------------------------ planos
let T = {}, SH = [];
function shot(t0, a, b, tag, o = {}) { SH.push({ t0, a, b, tag, ...o }); }
function setupTimes() {
  T = { ...CUE, end: END };
  SH = [];
  shot(0, [-0.5, 1.68, 2.45, -0.58, 1.52, 0, 44], [-0.46, 1.66, 2.3, -0.56, 1.52, 0, 44], 'cabeza');
  shot(T.cabeza - 0.05, [0.35, 1.75, 1.6, -0.2, 1.5, 0, 42], [0.45, 1.7, 1.75, -0.15, 1.45, 0, 42], 'cabeza');            // la nuca: el temario se escapa
  shot(T.esto - 0.08, [-1.9, 1.62, 1.7, -0.75, 1.6, 0, 40], [-1.85, 1.6, 1.9, -0.7, 1.58, 0, 40], 'cabeza');            // la cara
  shot(T.olvidar - 0.1, [0.0, 1.5, 2.9, -0.2, 1.25, 0, 44], [0.15, 1.45, 3.15, -0.05, 1.2, 0, 44], 'arena');
  shot(T.mitad - 0.1, [0.9, 0.5, 2.0, 0.25, 0.4, 0, 42], [0.95, 0.55, 2.2, 0.3, 0.45, 0, 42], 'arena');                    // el montón de arena
  shot(T.curva - 0.15, [0.5, 1.3, 5.4, 0.78, 1.12, 0, 42], [0.65, 1.28, 5.6, 0.8, 1.1, 0, 42], 'curva');
  shot(T.truco - 0.1, [0.2, 1.0, 3.4, 0.45, 1.05, 0, 40], [0.3, 1.05, 3.5, 0.5, 1.05, 0, 40], 'curva');
  shot(T.clave - 0.15, [0.8, 1.25, 5.7, 0.8, 1.12, 0, 42], [0.82, 1.28, 5.75, 0.82, 1.14, 0, 42], 'repasos');
  shot(T.repasas - 0.1, [0.95, 1.2, 5.6, 0.82, 1.14, 0, 42], [0.85, 1.3, 5.8, 0.82, 1.15, 0, 42], 'repasos');
  shot(T.flash1 - 0.15, [S1X + 0.4, 1.45, 5.0, S1X, 1.35, 0, 44], [S1X + 0.1, 1.4, 4.8, S1X, 1.32, 0, 44], 'calendario');
  shot(T.avisan - 0.1, [S1X - 0.5, 1.7, 4.4, S1X, 1.4, 0, 44], [S1X - 0.3, 1.6, 4.3, S1X, 1.35, 0, 44], 'calendario');
  shot(T.aguante - 0.1, [S1X + 0.6, 1.2, 4.5, S1X, 1.3, 0, 44], [S1X + 0.5, 1.25, 4.7, S1X, 1.3, 0, 44], 'calendario');
  shot(T.crea - 0.15, [S2X - 0.3, 1.6, 5.4, S2X, 1.6, 0, 46], [S2X - 0.1, 1.6, 5.6, S2X, 1.6, 0, 46], 'mazo');
  shot(T.importa - 0.1, [S2X + 0.6, 1.8, 5.8, S2X, 1.6, 0, 46], [S2X + 0.4, 1.75, 6.0, S2X, 1.6, 0, 46], 'mazo');
  shot(T.limite - 0.1, [S2X - 0.4, 1.4, 6.0, S2X, 1.65, 0, 46], [S2X - 0.2, 1.5, 6.3, S2X, 1.65, 0, 46], 'mazo');
  shot(T.verdad - 0.15, [-0.2, 1.6, 3.2, -0.5, 1.35, 0, 44], [-0.3, 1.64, 2.9, -0.55, 1.4, 0, 44], 'pregunta');
  shot(T.cuanto - 0.08, [-1.9, 1.62, 1.8, -0.75, 1.6, 0, 40], [-1.8, 1.6, 2.0, -0.7, 1.58, 0, 40], 'pregunta');
  shot(T.flash2 - 0.15, [-0.3, 1.7, 4.0, -0.4, 1.6, 0, 46], [-0.3, 1.8, 4.8, -0.4, 1.7, 0, 46], 'cierre');
}
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
function shotEnd(s) { const i = SH.indexOf(s); return i + 1 < SH.length ? SH[i + 1].t0 : T.end; }
const _m = new THREE.Matrix4();
function pose(p, tgt, fov) { _m.lookAt(p, tgt, V(0, 1, 0)); return { p: p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(_m), fov, focus: p.distanceTo(tgt), ap: 0, tgt }; }
function camAt(t) {
  const s = curShot(t), d = s.dur || (shotEnd(s) - s.t0), k = pr(t, s.t0, d);
  const u = e3(k) * 0.8 + k * 0.2;
  const v = s.a.map((a, i) => mx(a, s.b[i], u));
  return pose(V(v[0], v[1] + 0.015 * Math.sin(t * 1.3), v[2]), V(v[3], v[4], v[5]), v[6]);
}
// la escena en t
const pulse = (t, t0, w = 0.1) => Math.exp(-Math.pow((t - t0) / w, 2));
function drawCurve(m, f) { const n = Math.floor(cl(f) * m.userData.total / 6) * 6; m.geometry.setDrawRange(0, n); m.visible = n > 0; }
const DRAW_B = () => [T.repasas + 0.15, T.despacio + 0.85];
let REVF = [0.15, 0.42, 0.93];
function revT(k) { const [a, b] = DRAW_B(); return a + REVF[k] * (b - a); }      // cuándo llega la línea al repaso k (y se gira su tarjeta)
function update(t) {
  const P = camAt(t), tag = curShot(t).tag;
  cam.position.copy(P.p); cam.quaternion.copy(P.q); cam.fov = P.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  dof.enabled = tag === 'cabeza' || tag === 'pregunta'; dofMat.uniforms.uFocus.value = P.focus; dofMat.uniforms.uAp.value = 0.4;
  // la cabeza: gira un poco, brilla; las palabras orbitan dentro y se escapan por la nuca
  HEADG.rotation.y = 0.12 * Math.sin(t * 0.5) + (tag === 'pregunta' ? 0.25 : 0);
  const leak = t < T.curva ? 1 : (tag === 'pregunta' ? 0.35 : 0);
  WORDM.forEach((m, i) => {
    const u = m.userData, base = HEAD.clone().add(V(0.05 + Math.cos(t * 0.6 + u.ph) * u.r * 0.9, 0.06 + u.y * 0.8 + 0.05 * Math.sin(t * 0.8 + u.ph), u.z + Math.sin(t * 0.6 + u.ph) * u.r * 0.5));
    // se escapa: hacia la nuca y cae con la arena (cada palabra a su hora, entre el gancho y «hoy»)
    const t0 = 0.3 + u.out * (T.hoy - 0.3), k = pr(t, t0, 1.1);
    let p = base, a = 1;
    if (k > 0 && t < T.verdad) { const e = e3(Math.min(1, k * 1.6)), fall = Math.max(0, k * 1.6 - 1); p = base.clone().lerp(NUCA, e).add(V(0.5 * fall, -1.6 * fall * fall, 0)); a = 1 - sm(0.55, 1, k); }
    if (t >= T.verdad) { const keep = i % 2 === 0; a = keep ? sm(T.verdad, T.verdad + 0.4, t) : 0; p = base; }
    m.position.copy(p); m.quaternion.copy(cam.quaternion); m.material.opacity = a; m.visible = a > 0.01 && (t < T.flash1 - 0.2 || t >= T.verdad - 0.2);
  });
  SAND.u.uTime.value = t; SAND.mesh.visible = (t < T.curva + 0.6) || (t >= T.verdad - 0.2 && t < T.flash2);
  SAND.u.uOpacity.value = leak > 0 ? 1 : 0.35;
  PILE.scale.set(mx(0.3, 1.0, sm(0, T.hoy, t)), mx(0.3, 1.0, sm(0, T.hoy, t)), mx(0.3, 1.0, sm(0, T.hoy, t)));
  HEADG.visible = PILE.visible = t < T.flash1 - 0.2 || t >= T.verdad - 0.2;
  // la curva sin repasos se dibuja con la arena; luego la de los repasos (diente de sierra)
  const showCurve = t >= T.curva - 0.3 && t < T.flash1 - 0.2;
  AXES.visible = showCurve; AXES.scale.setScalar(1);
  drawCurve(CURVE_A, showCurve ? sm(T.curva - 0.2, T.truco + 0.3, t) : 0);
  drawCurve(CURVE_B, showCurve ? pr(t, DRAW_B()[0], DRAW_B()[1] - DRAW_B()[0]) : 0);
  CURVE_A.material.color.setRGB(2.2, 0.9, 0.2).multiplyScalar(t > T.repasas ? 0.45 : 1);
  CARDM.forEach((c, k) => {
    const d = REV[k], tf = revT(k), on = showCurve && t > tf - 0.6;
    c.visible = on; if (!on) return;
    const y = CY0 + CHY + 0.3;
    c.position.set(CX0 + d * CDX, y + 0.04 * Math.sin(t * 2 + k), CZ + 0.12);
    c.rotation.set(0, Math.PI * e3(pr(t, tf - 0.15, 0.35)), 0); c.scale.setScalar(0.62 * (1 + 0.15 * pulse(t, tf + 0.1, 0.12)));
  });
  // el calendario: las tarjetas vuelan a su día
  CAL.forEach((o, i) => {
    const vis = tag === 'calendario'; o.p.visible = o.c.visible = vis; if (!vis) return;
    const tin = T.avisan - 0.35 + i * ((T.tarjeta - T.avisan + 0.2) / 3), k = e3(pr(t, tin, 0.55));
    const target = o.p.position.clone().add(V(0, -0.12, 0.06));
    o.c.position.copy(V(S1X + 2.4 * (i % 2 ? 1 : -1), 3.4, 1.5).lerp(target, k)); o.c.position.y += 0.4 * Math.sin(Math.PI * k);
    o.c.rotation.set(0, (1 - k) * Math.PI * 2.5, (1 - k) * 0.6); o.c.scale.setScalar(0.95 * (0.6 + 0.4 * k));
    o.p.scale.setScalar(1 + 0.06 * pulse(t, tin + 0.55, 0.1));
  });
  // el mazo: el archivo llega, estalla en abanico y no para de salir
  const mz = tag === 'mazo'; FILEBOX.visible = mz && t < T.importa + 1.1;
  const kf = e3(pr(t, T.importa - 0.5, 0.6));
  FILEBOX.position.set(mx(S2X + 3, S2X, kf), mx(3.6, 1.5, kf) + 0.3 * Math.sin(Math.PI * kf), mx(-1, 0.3, kf)); FILEBOX.rotation.set(0.3 * (1 - kf), (1 - kf) * 4 + 0.1 * Math.sin(t * 2), 0.2 * (1 - kf));
  FILEBOX.scale.setScalar(1.7 * (1 - 0.9 * sm(T.importa + 0.6, T.importa + 1.1, t)));
  FAN.forEach((c, i) => {
    const t0 = T.importa + 0.6 + i * 0.035, k = pr(t, t0, 0.9); c.visible = mz && k > 0; if (!c.visible) return;
    const ang = -1.25 + 2.5 * (i / (FAN.length - 1)), R = 0.9 + 0.5 * (i % 3) * 0.33, e = eO(k);
    c.position.set(S2X + Math.sin(ang) * R * e, 1.3 + Math.cos(ang) * R * e * 0.75 + 0.1 * (i % 2), 0.3 - 0.01 * i);
    c.rotation.set(0, 0, -ang * 0.8 * e); c.scale.setScalar(0.55 * (0.3 + 0.7 * e));
  });
  DUST.u.uTime.value = t;
  finMat.uniforms.uExp.value = 0.95;
}

// ------------------------------------------------------------------ capa 2D
const GOLD2 = '#FFC83D', RED2 = '#FF4B3E', CYAN2 = '#48D6FF', GREEN2 = '#3EF08A', WHITE = '#F4F6F8', ORANGE = '#FF7A1A';
function scr(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W2, (1 - p.y) / 2 * H2]; }
function chip(x, y, text, col, a, s = 1, px = 56) {
  if (a <= 0.005) return;
  g.save(); g.font = `400 ${px}px Bebas`; const tw = g.measureText(text).width, w = tw + 60, hh = px * 1.45;
  g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  rr(-w / 2, -hh / 2, w, hh, hh / 2); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke();
  txt(text, 0, px * 0.36, px, WHITE, 400, 'center', 'Bebas'); g.restore();
}
const pop = (t, t0, d = 0.32) => bk(pr(t, t0, d));
function meter(x, y, val, col, a, lab) {        // RECUERDAS: el porcentaje con su barra
  if (a <= 0.005) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y);
  rr(-300, -95, 600, 190, 36); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
  txt(lab, -260, -34, 50, 'rgba(255,255,255,0.8)', 400, 'left', 'Bebas');
  txt(`${Math.round(val)} %`, 260, -26, 96, col, 400, 'right', 'Bebas');
  rr(-260, 22, 520, 34, 17); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill();
  rr(-260, 22, 520 * cl(val / 100), 34, 17); g.fillStyle = col; g.fill();
  g.restore();
}
function clock(x, y, t, a, hours) {
  if (a <= 0.005) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y);
  g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 6; g.strokeStyle = GOLD2; g.stroke();
  const an = hours / 12 * Math.PI * 2; g.lineCap = 'round';
  g.strokeStyle = WHITE; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(an) * 38, -Math.cos(an) * 38); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(an * 12) * 56, -Math.cos(an * 12) * 56); g.stroke();
  txt(`${Math.floor(hours)} H`, 0, 128, 58, GOLD2, 400, 'center', 'Bebas');
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  const tag = curShot(t).tag;
  const win = (t0, t1) => sm(t0 - 0.12, t0 + 0.08, t) * (1 - sm(t1 - 0.2, t1, t));
  // gancho: SI OPOSITAS A BOMBERO… (segmenta) y el reloj que corre
  const pill = (text, col, tc, a, k, y = 1420) => { if (a <= 0.01) return; g.save(); g.globalAlpha = a; g.translate(540, y); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); g.font = '400 70px Bebas'; const w = g.measureText(text).width + 90; rr(-w / 2, -58, w, 116, 58); g.fillStyle = col; g.fill(); txt(text, 0, 22, 70, tc, 400, 'center', 'Bebas'); g.restore(); };
  pill('SI OPOSITAS A BOMBERO…', ORANGE, '#0b0c10', win(0, T.cabeza), pop(t, 0, 0.4));
  pill('ALGO TE ROBA EL ESTUDIO', RED2, '#FFFFFF', win(T.cabeza - 0.05, T.esto), pop(t, T.cabeza - 0.05, 0.35));
  const ke = win(T.esto - 0.05, T.olvidar);
  if (ke > 0.01) { g.save(); g.globalAlpha = ke; g.translate(540, 1460); g.scale(0.7 + 0.3 * pop(t, T.esto - 0.05, 0.35), 0.7 + 0.3 * pop(t, T.esto - 0.05, 0.35)); txt('¿Y NI TE ENTERAS?', 0, 0, 104, GOLD2, 400, 'center', 'Bebas'); g.restore(); }
  // la palabra: OLVIDAR (golpe, temblor y separación de colores)
  const ko = win(T.olvidar - 0.05, T.mitad - 0.2);
  if (ko > 0.01) { const sh = 10 * Math.exp(-Math.pow((t - T.olvidar) / 0.15, 2)); g.save(); g.globalAlpha = ko; g.translate(540 + sh * Math.sin(t * 90), 980); g.scale(0.8 + 0.2 * pop(t, T.olvidar - 0.05, 0.3), 0.8 + 0.2 * pop(t, T.olvidar - 0.05, 0.3));
    g.globalCompositeOperation = 'lighter'; txt('OLVIDAR', -6, 0, 230, 'rgba(255,40,40,0.8)', 400, 'center', 'Bebas'); txt('OLVIDAR', 6, 0, 230, 'rgba(40,200,255,0.8)', 400, 'center', 'Bebas'); g.globalCompositeOperation = 'source-over'; txt('OLVIDAR', 0, 0, 230, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  // olvidar: RECUERDAS 100 % → 40 % y el reloj hasta 24 h
  const kr = win(T.olvidar - 0.1, T.curva - 0.1);
  if (kr > 0.01) {
    const hrs = 24 * sm(T.olvidar, T.hoy, t), val = 100 * mx(1, 0.45, sm(T.olvidar, T.hoy, t));
    meter(540, 1440, val, val > 60 ? GREEN2 : val > 45 ? GOLD2 : RED2, kr, 'RECUERDAS');
    clock(860, 640, t, kr, hrs);
    const km = pop(t, T.mitad - 0.05, 0.35);
    if (km > 0) chip(540, 1650, 'NI LA MITAD', RED2, Math.min(1, km * 2) * kr, 0.85 + 0.15 * km, 66);
  }
  // la curva del olvido: rótulos de los ejes y de los repasos
  if (tag === 'curva' || tag === 'repasos') {
    const a = sm(T.curva - 0.2, T.curva + 0.2, t) * (1 - sm(T.flash1 - 0.4, T.flash1 - 0.15, t));
    g.save(); g.globalAlpha = a;
    const [ax, ay] = scr(V(CX0, CY0 + CHY + 0.12, CZ)), [dx, dy] = scr(V(CX0 + 7.4 * CDX, CY0 - 0.1, CZ));
    txt('RECUERDAS', ax + 6, ay - 4, 46, 'rgba(255,255,255,0.85)', 400, 'left', 'Bebas'); txt('DÍAS →', dx, dy + 40, 46, 'rgba(255,255,255,0.85)', 400, 'right', 'Bebas');
    chip(540, 620, 'LA CURVA DEL OLVIDO', ORANGE, sm(T.curva, T.curva + 0.3, t), 1, 66);
    const kt = pop(t, T.truco - 0.05, 0.35); if (kt > 0 && t < T.clave - 0.1) { const gl = Math.exp(-Math.pow((t - T.truco - 0.05) / 0.12, 2)); g.save(); g.translate(gl * 14 * Math.sin(t * 120), 0); chip(540, 1460, 'Y SE PUEDE HACKEAR', GREEN2, Math.min(1, kt * 2), 0.85 + 0.15 * kt, 72); g.restore(); }
    const ks = pop(t, T.estudiar - 0.08, 0.3); if (ks > 0 && t < T.repasas - 0.05) { chip(540, 1460, 'ESTUDIAR MÁS', RED2, Math.min(1, ks * 2), 0.9, 70); const st = e3(pr(t, T.estudiar + 0.35, 0.25)); if (st > 0) { g.save(); g.strokeStyle = RED2; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(330, 1500); g.lineTo(330 + 420 * st, 1420); g.stroke(); g.restore(); } }
    for (let k = 0; k < 3; k++) {
      const tf = revT(k); if (t < tf - 0.2) continue;
      const [x, y] = scr(V(CX0 + REV[k] * CDX, CY0 - 0.2, CZ)); chip(cl(x, 150, 930), y, `REPASO ${k + 1}`, GREEN2, pop(t, tf - 0.1, 0.3), 0.8, 44);
    }
    const kd = pop(t, T.repasas - 0.05, 0.35); if (kd > 0) chip(540, 1460, 'REPASAR JUSTO ANTES', GREEN2, Math.min(1, kd * 2), 0.85 + 0.15 * kd, 70);
    g.restore();
  }
  // el calendario
  if (tag === 'calendario') {
    const a = sm(T.flash1 - 0.15, T.flash1 + 0.1, t) * (1 - sm(T.crea - 0.35, T.crea - 0.1, t));
    chip(540, 500, 'FLASHCARDS · BOMBERADOS', ORANGE, a * sm(T.flash1, T.flash1 + 0.3, t), 1, 64);
    chip(540, 1640, 'TE DICEN CUÁNDO REPASAR', GREEN2, a * pop(t, T.avisan - 0.05, 0.35) * (1 - sm(T.aguante - 0.2, T.aguante, t)), 0.9, 60);
    chip(540, 1640, 'LA MEMORIA AGUANTA MÁS', GOLD2, a * pop(t, T.aguante - 0.05, 0.35), 0.9, 60);
  }
  // crea / importa / sin límite
  if (tag === 'mazo') {
    const a = sm(T.crea - 0.15, T.crea + 0.1, t) * (1 - sm(T.verdad - 0.35, T.verdad - 0.1, t));
    g.save(); g.globalAlpha = a;
    const kc = pr(t, T.crea, 0.9), s = '¿QUÉ ES UNA BIE?', n = Math.floor(s.length * kc);
    if (t < T.importa + 0.4) { g.save(); g.translate(540, 760); rr(-330, -110, 660, 220, 30); g.fillStyle = '#F6F2E8'; g.fill(); g.lineWidth = 6; g.strokeStyle = ORANGE; g.stroke(); txt('NUEVA TARJETA', 0, -52, 44, ORANGE, 400, 'center', 'Bebas'); txt(s.slice(0, n) + ((t * 2) % 1 < 0.5 ? '|' : ' '), 0, 40, 76, '#16181d', 400, 'center', 'Bebas'); g.restore(); }
    chip(540, 600, 'IMPORTA TUS TARJETAS', CYAN2, pop(t, T.importa - 0.05, 0.35) * (1 - sm(T.limite - 0.3, T.limite, t)), 0.9, 58);
    const kl = pop(t, T.limite - 0.08, 0.4);
    if (kl > 0) { g.save(); g.translate(540, 1560); g.scale(kl, kl); txt('∞', 0, 40, 220, GOLD2, 700, 'center', 'Inter'); g.restore(); chip(540, 600, 'SIN LÍMITE', GOLD2, Math.min(1, kl * 2) * (1 - sm(T.sitio - 0.2, T.sitio, t)), 1, 70); chip(540, 600, 'TODO EN UN SITIO', ORANGE, pop(t, T.sitio - 0.05, 0.35), 1, 70); }
    g.restore();
  }
  // la pregunta
  if (tag === 'pregunta') {
    const a = sm(T.verdad - 0.15, T.verdad + 0.1, t) * (1 - sm(T.flash2 - 0.3, T.flash2 - 0.05, t));
    g.save(); g.globalAlpha = a;
    chip(540, 1440, 'DIME LA VERDAD', ORANGE, pop(t, T.verdad - 0.05, 0.35) * (1 - sm(T.cuanto - 0.15, T.cuanto, t)), 0.95, 70);
    chip(540, 1440, '¿CUÁNTO RECUERDAS DE AYER?', GOLD2, pop(t, T.cuanto - 0.05, 0.35), 0.85, 64);
    const kq = pop(t, T.ayer - 0.15, 0.4); if (kq > 0) { g.save(); g.translate(540, 1640); g.scale(kq, kq); txt('¿ %?', 0, 50, 150, GOLD2, 400, 'center', 'Bebas'); g.restore(); }
    g.restore();
  }
  closing(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma
function subframes(t) {
  const s = curShot(t);
  if (Math.abs(t - s.t0) < 1 / 50) return 1;
  const a = camAt(Math.max(s.t0, t - 1 / 240)), b = camAt(t + 1 / 240);
  const ang2 = a.q.angleTo(b.q), mv = a.p.distanceTo(b.p) / Math.max(0.5, (a.focus + b.focus) / 2);
  return Math.max(1, Math.min(3, Math.ceil((ang2 + mv) * H2 / (a.fov * Math.PI / 180) / 22)));
}
window.renderAt = async t => {
  const N = window.FAST ? 1 : subframes(t);
  const s0 = curShot(t);
  renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 1); renderer.clear();
  for (let k = 0; k < N; k++) {
    let tk = N === 1 ? t : t + (k / (N - 1) - 0.5) / 120;
    if (curShot(tk) !== s0) tk = Math.max(s0.t0, Math.min(tk, shotEnd(s0) - 1e-4));
    update(tk);
    composer.render();
    accMat.uniforms.tSrc.value = composer.readBuffer.texture; accMat.uniforms.uW.value = 1 / N;
    renderer.setRenderTarget(accRT); renderer.autoClear = false; renderer.render(accScene, quadCam); renderer.autoClear = true;
  }
  if (N > 1) update(t);
  finMat.uniforms.tSrc.value = accRT.texture; finMat.uniforms.uTime.value = t;
  const cuts = [T.olvidar - 0.1, T.curva - 0.15, T.flash1 - 0.15, T.crea - 0.15, T.verdad - 0.15];
  finMat.uniforms.uFlash.value = Math.max(...cuts.map(c => pulse(t, c, 0.06) * 0.3), pulse(t, T.marca, 0.08) * 0.3);
  finMat.uniforms.uFlashCol.value.setRGB(1, 0.85, 0.6);
  finMat.uniforms.uDim.value = (tag => tag === 'cierre' ? mx(1, 0.5, sm(T.marca - 0.2, T.marca + 0.2, t)) : 1)(s0.tag) * (1 - sm(T.end - 0.3, T.end, t));
  finMat.uniforms.uCA.value = 0.0025 + 0.002 * (N > 2 ? 1 : 0);
  renderer.setRenderTarget(null); renderer.render(finScene, quadCam);
  await overlay(t);
};
window.__cam = t => { const P = camAt(t); return [P.p.x, P.p.y, P.p.z].map(v => +v.toFixed(2)).concat([+P.fov.toFixed(1)]); };
window.__T = () => T;
window.renderCover = () => window.renderAt(window.COVER_T ?? 1.8);

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    NOISE = noiseTex(); mats();
    setupTimes();
    await buildWorld();
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'flashcards: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
