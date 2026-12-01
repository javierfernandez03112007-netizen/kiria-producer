// «DÍA 3/7 · Flashcards» (anuncio de la app, guion de Adrián; voz de Javi del 1 dic, 18:10). Versión 2, tras la corrección de
// Javi: «que la cámara siga en todo momento lo que está pasando, que no se ponga nada borroso, que se vea todo claro y
// específico, nada fuera de lo normal». Un escritorio de estudio normal visto desde arriba: los apuntes subrayados que se
// borran, el calendario de mesa (HOY → MAÑANA), la libreta donde se dibuja la curva del olvido y la de los repasos, las
// tarjetas que se giran en cada repaso y el móvil con la app (el menú real; dentro, pantallas recreadas con su estilo).
// Sin desenfoque, sin estelas, sin brillos; la cámara viaja de cosa en cosa sin cortes. Motor de ruleta.js (tono neutro).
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
  vec3 neutral(vec3 c){   // Khronos PBR Neutral: comprime solo las luces y no cambia el tono de los colores
    float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off;
    float pk = max(c.r, max(c.g, c.b)); if (pk < 0.76) return c;
    float d = 0.24, np = 1.0 - d * d / (pk + d - 0.76); c *= np / pk;
    float gg = 1.0 - 1.0 / (0.15 * (pk - np) + 1.0); return mix(c, vec3(np), gg); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
  void main(){
    vec2 d = vUv - 0.5; vec2 o = d * uCA;
    vec3 c = vec3(texture2D(tSrc, vUv - o).r, texture2D(tSrc, vUv).g, texture2D(tSrc, vUv + o).b) * uExp;
    c = neutral(c);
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


// ------------------------------------------------------------------ el mundo: un escritorio de estudio normal visto desde arriba
// (apuntes, calendario de mesa, libreta con la gráfica, tarjetas y el móvil). Todo nítido: sin desenfoque, sin estelas, sin brillos.
const world = new THREE.Group(); scene.add(world);
cam.near = 0.01; cam.far = 30; cam.updateProjectionMatrix();
function put(geo, mat, x, y, z, parent = world) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const std = (c, r = 0.6, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
const DY = 0.75;                                                     // altura de la mesa
const SHEET = V(-0.03, DY + 0.0012, 0.06), SHW = 0.21, SHH = 0.297;  // los apuntes (A4)
const CAL = V(0.0, DY, -0.2);                                        // el calendario de mesa, detrás de los apuntes
const PAD = V(0.27, DY + 0.0062, 0.1), PDW = 0.15, PDH = 0.214;      // la libreta (la hoja, encima de la tapa)
const CW = 0.075, CHH = 0.047;                                       // tarjetas de 7,5 × 4,7 cm
const STACK = V(0.228, DY, -0.07), DONE = V(0.316, DY, -0.07);       // tarjetas por repasar y ya repasadas
const PHONE = V(0.27, DY, 0.375), SCW = 0.069, SCH = 0.1418;         // el móvil, debajo de la libreta (y su pantalla)
let SHEETC, SHEETT, PADC, PADT, PHC, PHT, CALFLIP, CARDS = [], PROIMG, SHEET_KEY = '', PAD_KEY = '';

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return [c, t]; }
function rr2(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }

// ---- los apuntes: 8 conceptos de hidráulica subrayados con fosforito; los que «se olvidan» se borran
const ITEMS = [['Golpe de ariete', 'sobrepresión al cerrar rápido la lanza'], ['Pérdida de carga', 'crece con la longitud de la manguera'],
  ['Desnivel', 'cada 10 m de altura se pierde ~1 bar'], ['BIE de 25 mm', 'manguera semirrígida'], ['UNE 23500', 'abastecimiento de agua contra incendios'],
  ['Hidrante', 'toma de agua conectada a la red'], ['Cavitación', 'burbujas de vapor dentro de la bomba'], ['Columna seca', 'tubería vacía que llena la autobomba']];
let FADES = [];                                                      // [concepto, t0, duración]
function fadeOf(i, t) { for (const [j, t0, d] of FADES) if (j === i) return sm(t0, t0 + d, t); return 0; }
function remembered(t) { let s = 0; for (let i = 0; i < ITEMS.length; i++) s += 1 - fadeOf(i, t); return s / ITEMS.length; }
const ITEM_Y = i => 330 + i * 165;                                   // renglón del concepto i en la hoja (px del lienzo 1240 × 1754)
function drawSheet(t) {
  const key = ITEMS.map((_, i) => fadeOf(i, t).toFixed(3)).join(',');
  if (key === SHEET_KEY) return; SHEET_KEY = key;
  const x = SHEETC.getContext('2d'), W = SHEETC.width, H = SHEETC.height;
  x.fillStyle = '#FCFAF4'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#e9e4d8'; for (const y of [300, 877, 1454]) { x.beginPath(); x.arc(62, y, 22, 0, 7); x.fill(); }     // los agujeros del folio
  x.strokeStyle = 'rgba(214,64,64,0.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(140, 0); x.lineTo(140, H); x.stroke();
  x.fillStyle = '#152038'; x.font = '800 70px Inter'; x.fillText('TEMA 7 · HIDRÁULICA', 180, 165);
  x.fillStyle = '#FF7A1A'; x.fillRect(180, 190, 600, 8);
  ITEMS.forEach(([k, d], i) => {
    const y = ITEM_Y(i), f = fadeOf(i, t), a = 1 - 0.88 * f;
    x.font = '800 60px Inter'; const kw = x.measureText(k).width;
    if (f < 1) { x.fillStyle = `rgba(255,214,40,${(0.78 * (1 - f)).toFixed(3)})`; x.fillRect(172, y - 52, kw + 24, 66); }
    x.fillStyle = `rgba(21,32,56,${a.toFixed(3)})`; x.fillText(k, 184, y);
    x.font = '500 46px Inter'; x.fillStyle = `rgba(52,60,78,${a.toFixed(3)})`; x.fillText(d, 184, y + 64);
  });
  SHEETT.needsUpdate = true;
}

// ---- la libreta: la curva del olvido (naranja) y la de los repasos (verde), dibujadas a rotulador
// Estilizada a partir de Ebbinghaus (1885) y Murre y Dros (2015): cae muy deprisa el primer día (a menos de la mitad) y se
// queda hacia el 25 %; tras cada repaso vuelve arriba y cae más despacio y menos.
const FL = 0.25, TAU = 0.62;                                         // R(1 día) ≈ 40 %
function rFree(d) { return FL + (1 - FL) * Math.exp(-d / TAU); }
const REV = [1, 3, 7], RF = [[FL, TAU], [0.42, 1.6], [0.56, 3.6], [0.7, 9]];
function rRev(d) { let t0 = 0, k = 0; for (; k < REV.length && d >= REV[k]; k++) t0 = REV[k]; const [f, ta] = RF[k]; return f + (1 - f) * Math.exp(-(d - t0) / ta); }
const DMAX = 7.5;
function padPts(f, jumps) {
  const P = [], n = 420;
  for (let i = 0; i <= n; i++) {
    const d = DMAX * i / n; P.push([d, f(d)]);
    if (jumps) for (const r of REV) if (d < r && DMAX * (i + 1) / n >= r) { P.push([r, f(r - 1e-6)]); P.push([r, 1]); }
  }
  let L = 0; const cum = [0]; for (let i = 1; i < P.length; i++) { L += Math.hypot((P[i][0] - P[i - 1][0]) / DMAX * 0.95, P[i][1] - P[i - 1][1]); cum.push(L); }
  return { P, cum, L };
}
const PA = padPts(rFree, false), PB = padPts(rRev, true);
function revFrac(k) { const i = PB.P.findIndex(p => p[0] >= REV[k] - 1e-9); return PB.cum[i + 1] / PB.L; }   // cuando la línea sube en el repaso k
let DRAW_A = [0, 1], DRAW_B = [0, 1];
function revT(k) { return DRAW_B[0] + revFrac(k) * (DRAW_B[1] - DRAW_B[0]); }
const GX0 = 150, GY0 = 1060, GW = 820, GH = 700;                     // la gráfica en el lienzo de la libreta (1050 × 1500)
const gx = d => GX0 + d / DMAX * GW, gy = r => GY0 - r * GH;
function headAt(pts, f) {                                            // dónde está la punta de la línea (px del lienzo)
  const lim = cl(f) * pts.L; let i = 1; while (i < pts.P.length - 1 && pts.cum[i] < lim) i++;
  const p0 = pts.P[i - 1], p1 = pts.P[i], u = cl((lim - pts.cum[i - 1]) / Math.max(1e-9, pts.cum[i] - pts.cum[i - 1]));
  return [gx(mx(p0[0], p1[0], u)), gy(mx(p0[1], p1[1], u))];
}
function drawPad(t) {
  const fa = pr(t, DRAW_A[0], DRAW_A[1] - DRAW_A[0]), fb = pr(t, DRAW_B[0], DRAW_B[1] - DRAW_B[0]), ft = pr(t, T.curva - 0.05, 0.7);
  const key = [fa, fb, ft].map(v => v.toFixed(4)).join(',') + (t > DRAW_B[0] ? 'b' : 'a') + [0, 1, 2].map(k => t > revT(k) - 0.05 ? 1 : 0).join('');
  if (key === PAD_KEY) return; PAD_KEY = key;
  const x = PADC.getContext('2d'), W = PADC.width, H = PADC.height;
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(70,130,190,0.2)'; x.lineWidth = 2;
  for (let g2 = 25; g2 < W; g2 += 50) { x.beginPath(); x.moveTo(g2, 0); x.lineTo(g2, H); x.stroke(); }
  for (let g2 = 25; g2 < H; g2 += 50) { x.beginPath(); x.moveTo(0, g2); x.lineTo(W, g2); x.stroke(); }
  // el título, que se escribe cuando lo dice
  if (ft > 0) { x.save(); x.beginPath(); x.rect(0, 0, 90 + ft * (W - 90), 230); x.clip(); x.fillStyle = '#1b1d22'; x.font = '800 64px Inter'; x.fillText('La curva del olvido', 95, 150); x.restore(); }
  // ejes
  x.strokeStyle = '#1b1d22'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(GX0, gy(1.1)); x.lineTo(GX0, GY0); x.lineTo(GX0 + GW + 20, GY0); x.stroke();
  x.fillStyle = '#1b1d22'; x.font = '700 40px Inter'; x.fillText('Recuerdas', GX0 + 18, gy(1.1) + 10); x.textAlign = 'right'; x.fillText('Días', GX0 + GW + 20, GY0 + 100); x.textAlign = 'left';
  x.font = '600 36px Inter';
  for (let d = 0; d <= 7; d++) { x.fillRect(gx(d) - 2, GY0 - 10, 4, 20); x.textAlign = 'center'; x.fillText(String(d), gx(d), GY0 + 52); }
  x.textAlign = 'right'; x.fillText('100 %', GX0 - 16, gy(1) + 12); x.fillText('50 %', GX0 - 16, gy(0.5) + 12); x.textAlign = 'left';
  x.fillRect(GX0 - 10, gy(1) - 2, 20, 4); x.fillRect(GX0 - 10, gy(0.5) - 2, 20, 4);
  x.setLineDash([14, 14]); x.lineWidth = 3; x.strokeStyle = 'rgba(27,29,34,0.35)'; x.beginPath(); x.moveTo(GX0, gy(0.5)); x.lineTo(GX0 + GW, gy(0.5)); x.stroke(); x.setLineDash([]);
  const draw = (pts, f, col, w) => {
    if (f <= 0) return; const lim = f * pts.L; x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
    for (let i = 0; i < pts.P.length; i++) {
      if (i && pts.cum[i] > lim) { const [hx, hy] = headAt(pts, f); x.lineTo(hx, hy); break; }
      const p = pts.P[i]; i ? x.lineTo(gx(p[0]), gy(p[1])) : x.moveTo(gx(p[0]), gy(p[1]));
    }
    x.stroke();
  };
  draw(PA, fa, t > DRAW_B[0] ? 'rgba(240,90,10,0.4)' : '#F05A0A', 13);
  draw(PB, fb, '#12A355', 13);
  x.font = '800 36px Inter'; x.fillStyle = '#12A355'; x.textAlign = 'center';
  for (let k = 0; k < 3; k++) if (t > revT(k) - 0.05) x.fillText(`REPASO ${k + 1}`, cl(gx(REV[k]), 190, W - 150), gy(1) - 26);
  x.textAlign = 'left';
  PADT.needsUpdate = true;
}

// ---- el móvil: primero el menú real de la app (Bomberados PRO → Flashcards); dentro, las pantallas recreadas con su estilo
const UI = { bg: '#0f0f10', card: '#1b1b1d', line: '#2c2c30', text: '#F2F2F4', dim: '#9a9aa2', or: '#F07A2E', orBg: '#3a2214', green: '#3ED07A' };
let TAPS = [];                                                       // [t, x, y] toques (coordenadas lógicas 720 × 1480)
function phoneTimes() {
  const P = {};
  P.tapMenu = T.flash1 + 0.72; P.toList = P.tapMenu + 0.28;                       // toca «Flashcards»
  P.tapShow = T.avisan + 0.55; P.flip = P.tapShow + 0.06;                         // «Mostrar respuesta»
  P.next = T.tarjeta - 0.05;                                                      // próximo repaso: en 3 días
  P.bars = T.aguante - 0.2;                                                       // 1 → 3 → 7 → 16 días
  P.toNew = T.crea - 0.12; P.typeQ = T.crea + 0.02; P.typeA = T.crea + 0.5; P.tapSave = T.importa - 0.22;
  P.toImp = T.importa - 0.02; P.tapImp = T.importa + 0.3; P.impEnd = T.anki + 0.3;
  P.toDecks = T.limite - 0.25; P.scroll = T.sitio - 0.25;
  TAPS = [[P.tapMenu, 202, 616], [P.tapShow, 360, 880], [P.tapSave, 360, 810], [P.tapImp, 360, 590]];
  return P;
}
let PT = {};
function uiHeader(x, title, sub) {
  x.fillStyle = UI.text; x.font = '700 30px Inter'; x.fillText('9:41', 52, 64);
  x.fillStyle = UI.dim; x.font = '600 60px Inter'; x.fillText('‹', 34, 196);
  x.fillStyle = UI.text; x.font = '700 46px Inter'; x.fillText(title, 96, 188);
  if (sub) { x.fillStyle = UI.dim; x.font = '500 30px Inter'; x.fillText(sub, 96, 234); }
  x.fillStyle = UI.line; x.fillRect(0, 270, 720, 2);
}
function iconBox(x, X, Y, s) { rr2(x, X, Y, s, s, s * 0.28); x.fillStyle = UI.orBg; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(240,122,46,0.55)'; x.stroke(); }
function button(x, X, Y, w, h, label, on = 0) {
  rr2(x, X, Y, w, h, h / 2); x.fillStyle = on > 0 ? '#ff9450' : UI.or; x.fill();
  x.fillStyle = '#FFFFFF'; x.font = '700 38px Inter'; x.textAlign = 'center'; x.fillText(label, X + w / 2, Y + h / 2 + 13); x.textAlign = 'left';
}
function screenMenu(x, t) {                                          // el menú real (recorte de la grabación de la app)
  x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, 720, 1480);
  x.fillStyle = UI.text; x.font = '700 30px Inter'; x.fillText('9:41', 52, 64);
  const w = 700, h = w * PROIMG.height / PROIMG.width, X = 10, Y = 330;
  x.drawImage(PROIMG, X, Y, w, h);
  const k = pr(t, PT.tapMenu - 0.05, 0.12) * (1 - pr(t, PT.tapMenu + 0.2, 0.15));
  if (k > 0) { rr2(x, 56, 499, 293, 235, 24); x.lineWidth = 6; x.strokeStyle = `rgba(240,122,46,${(0.9 * k).toFixed(3)})`; x.stroke(); }
}
function screenReview(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Flashcards', 'Repaso inteligente');
  x.fillStyle = UI.dim; x.font = '700 28px Inter'; x.fillText('REPASO DE HOY · HIDRÁULICA', 52, 340);
  x.fillStyle = UI.text; x.textAlign = 'right'; x.fillText('3 / 12', 668, 340); x.textAlign = 'left';
  rr2(x, 52, 362, 616, 10, 5); x.fillStyle = UI.line; x.fill(); rr2(x, 52, 362, 616 * 3 / 12, 10, 5); x.fillStyle = UI.or; x.fill();
  // la tarjeta, que se gira al tocar «Mostrar respuesta»
  const kf = e3(pr(t, PT.flip, 0.4)), sx = Math.abs(Math.cos(kf * Math.PI)), back = kf > 0.5;
  x.save(); x.translate(360, 590); x.scale(Math.max(0.02, sx), 1);
  rr2(x, -308, -195, 616, 390, 34); x.fillStyle = back ? '#16261c' : UI.card; x.fill(); x.lineWidth = 3; x.strokeStyle = back ? 'rgba(62,208,122,0.7)' : UI.line; x.stroke();
  x.textAlign = 'center'; x.font = '800 28px Inter'; x.fillStyle = back ? UI.green : UI.or; x.fillText(back ? 'RESPUESTA' : 'PREGUNTA', 0, -120);
  x.fillStyle = UI.text; x.font = '800 54px Inter';
  if (back) { x.fillText('Boca de incendio', 0, 10); x.fillText('equipada', 0, 76); } else x.fillText('¿Qué es una BIE?', 0, 30);
  x.textAlign = 'left'; x.restore();
  // botón «Mostrar respuesta» → «Próximo repaso: en 3 días»
  const kn = e3(pr(t, PT.next, 0.3)), kbt = e3(pr(t, PT.flip + 0.15, 0.25));
  if (kbt < 1) { x.save(); x.globalAlpha = 1 - kbt; button(x, 52, 830, 616, 100, 'Mostrar respuesta', pr(t, PT.tapShow - 0.05, 0.1) * (1 - pr(t, PT.tapShow + 0.2, 0.1))); x.restore(); }
  if (kn > 0) {
    x.save(); x.globalAlpha = kn; x.translate(0, 30 * (1 - kn));
    rr2(x, 52, 820, 616, 120, 30); x.fillStyle = '#1d1712'; x.fill(); x.lineWidth = 3; x.strokeStyle = UI.or; x.stroke();
    x.fillStyle = UI.dim; x.font = '600 30px Inter'; x.fillText('Próximo repaso', 92, 872);
    x.fillStyle = UI.text; x.font = '800 44px Inter'; x.fillText('en 3 días', 92, 920);
    x.restore();
  }
  // cada repaso, más tiempo hasta el siguiente: 1 · 3 · 7 · 16 días
  const kb = pr(t, PT.bars, 0.2);
  if (kb > 0) {
    x.save(); x.globalAlpha = kb;
    x.fillStyle = UI.dim; x.font = '700 28px Inter'; x.fillText('CADA REPASO, MÁS TIEMPO', 52, 1002);
    [[1, 'mañana'], [3, '3 días'], [7, '7 días'], [16, '16 días']].forEach(([d, s], i) => {
      const k = e3(pr(t, PT.bars + 0.15 + i * 0.32, 0.35)), y = 1024 + i * 44;
      rr2(x, 52, y, 34 + 430 * (d / 16) * k, 32, 16); x.fillStyle = i === 3 ? UI.green : UI.or; x.fill();
      if (k > 0.05) { x.globalAlpha = kb * k; x.fillStyle = UI.text; x.font = '700 28px Inter'; x.fillText(s, 52 + 34 + 430 * (d / 16) * k + 16, y + 26); x.globalAlpha = kb; }
    });
    x.restore();
  }
}
function field(x, Y, label, s, k, active) {
  x.fillStyle = UI.dim; x.font = '700 28px Inter'; x.fillText(label, 52, Y);
  rr2(x, 52, Y + 20, 616, 130, 24); x.fillStyle = UI.card; x.fill(); x.lineWidth = 3; x.strokeStyle = active ? UI.or : UI.line; x.stroke();
  const n = Math.floor(s.length * cl(k)); x.fillStyle = UI.text; x.font = '700 40px Inter'; x.fillText(s.slice(0, n), 84, Y + 100);
  if (active) { const w = x.measureText(s.slice(0, n)).width; x.fillStyle = UI.or; x.fillRect(88 + w, Y + 66, 4, 46); }
}
function screenNew(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Nueva tarjeta', 'Mazo: Hidráulica');
  const kq = pr(t, PT.typeQ, 0.45), ka = pr(t, PT.typeA, 0.4);
  field(x, 330, 'PREGUNTA', '¿Qué es un hidrante?', kq, kq < 1);
  field(x, 530, 'RESPUESTA', 'Toma de agua conectada a la red', ka, kq >= 1 && ka < 1);
  button(x, 52, 760, 616, 100, 'Guardar tarjeta', pr(t, PT.tapSave - 0.05, 0.1) * (1 - pr(t, PT.tapSave + 0.2, 0.1)));
  const ks = pr(t, PT.tapSave + 0.05, 0.15);
  if (ks > 0) { x.save(); x.globalAlpha = ks; rr2(x, 160, 890, 400, 80, 40); x.fillStyle = '#16261c'; x.fill(); x.fillStyle = UI.green; x.font = '700 34px Inter'; x.textAlign = 'center'; x.fillText('✓ Guardada', 360, 942); x.textAlign = 'left'; x.restore(); }
}
function screenImport(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Importar tarjetas', 'Trae las que ya tienes');
  rr2(x, 52, 330, 616, 150, 28); x.fillStyle = UI.card; x.fill(); x.lineWidth = 3; x.strokeStyle = UI.line; x.stroke();
  iconBox(x, 80, 360, 90); x.fillStyle = UI.or; x.fillRect(108, 384, 34, 44); x.fillStyle = UI.orBg; x.fillRect(114, 394, 22, 4); x.fillRect(114, 404, 22, 4); x.fillRect(114, 414, 16, 4);
  x.fillStyle = UI.text; x.font = '700 38px Inter'; x.fillText('Mis tarjetas de siempre', 196, 398);
  x.fillStyle = UI.dim; x.font = '600 30px Inter'; x.fillText('320 tarjetas', 196, 446);
  const kp = sm(PT.tapImp + 0.1, PT.impEnd, t), done = t >= PT.impEnd;
  if (t < PT.tapImp + 0.1) button(x, 52, 540, 616, 100, 'Importar', pr(t, PT.tapImp - 0.05, 0.1));
  else {
    rr2(x, 52, 560, 616, 26, 13); x.fillStyle = UI.line; x.fill(); rr2(x, 52, 560, Math.max(26, 616 * kp), 26, 13); x.fillStyle = done ? UI.green : UI.or; x.fill();
    x.font = '700 38px Inter';
    if (done) { x.fillStyle = UI.green; x.fillText('✓ 320 tarjetas importadas', 52, 660); }
    else { x.fillStyle = UI.text; x.fillText(`Importando… ${Math.round(320 * kp)} / 320`, 52, 660); }
  }
}
const DECKS = [['Hidráulica', 352], ['IPCI', 210], ['Legislación', 540], ['Callejero', 180], ['Teoría del fuego', 150], ['Vehículos', 95],
  ['Rescate', 120], ['Materias peligrosas', 260], ['Primeros auxilios', 140], ['Construcción', 90], ['Ventilación', 75], ['Nudos y cuerdas', 60]];
function screenDecks(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  const sc = 300 * e3(pr(t, PT.scroll, 1.0));
  x.save(); x.beginPath(); x.rect(0, 392, 720, 1088); x.clip(); x.translate(0, -sc);
  let tot = 0;
  DECKS.forEach(([s, n], i) => {
    const k = e3(pr(t, PT.toDecks + 0.2 + i * 0.09, 0.25)); if (k <= 0) return; tot += n * k;
    const y = 410 + i * 104;
    x.save(); x.globalAlpha = k; x.translate(40 * (1 - k), 0);
    rr2(x, 52, y, 616, 88, 22); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
    iconBox(x, 70, y + 14, 60); x.fillStyle = UI.or; rr2(x, 86, y + 30, 28, 20, 4); x.fill(); rr2(x, 90, y + 26, 28, 20, 4); x.fill();
    x.fillStyle = UI.text; x.font = '700 34px Inter'; x.fillText(s, 150, y + 56);
    x.fillStyle = UI.dim; x.font = '600 28px Inter'; x.textAlign = 'right'; x.fillText(`${n} tarjetas`, 648, y + 54); x.textAlign = 'left';
    x.restore();
  });
  x.restore();
  uiHeader(x, 'Mis mazos', `${Math.round(tot).toLocaleString('es-ES')} tarjetas`);
  rr2(x, 52, 296, 616, 72, 36); x.fillStyle = UI.orBg; x.fill(); x.fillStyle = UI.or; x.font = '700 32px Inter'; x.textAlign = 'center'; x.fillText('+ Nuevo mazo', 360, 344); x.textAlign = 'left';
}
let PH_KEY = '';
function drawPhone(t) {
  t = cl(t, T.flash1 - 1.2, T.verdad + 1);
  const key = t <= T.flash1 - 1.2 ? 'antes' : t >= T.verdad + 1 ? 'despues' : t.toFixed(4);
  if (key === PH_KEY) return; PH_KEY = key;
  const x = PHC.getContext('2d'); x.setTransform(PHC.width / 720, 0, 0, PHC.width / 720, 0, 0);
  const scr = [[0, screenMenu], [PT.toList, screenReview], [PT.toNew, screenNew], [PT.toImp, screenImport], [PT.toDecks, screenDecks]];
  let i = 0; for (let j = 0; j < scr.length; j++) if (t >= scr[j][0]) i = j;
  const ks = i > 0 ? e3(pr(t, scr[i][0], 0.3)) : 1;
  if (ks < 1) {                                                      // la pantalla nueva entra desde la derecha
    x.save(); x.translate(-200 * ks, 0); scr[i - 1][1](x, t); x.restore();
    x.save(); x.translate(720 * (1 - ks), 0); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 40; x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480); x.shadowBlur = 0; scr[i][1](x, t); x.restore();
  } else scr[i][1](x, t);
  for (const [t0, X, Y] of TAPS) {                                  // el toque del dedo (como en una grabación de pantalla)
    const k = pr(t, t0 - 0.06, 0.4); if (k <= 0 || k >= 1) continue;
    x.beginPath(); x.arc(X, Y, 34 + 40 * k, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.42 * (1 - k)).toFixed(3)})`; x.fill();
    x.beginPath(); x.arc(X, Y, 30, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.55 * (1 - sm(0.3, 1, k))).toFixed(3)})`; x.fill();
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  PHT.needsUpdate = true;
}

// ---- el calendario de mesa (tipo caballete): la hoja de HOY se pasa por encima y queda MAÑANA
function calTex(day, wd, lab, col) {
  return canvasTex(512, 500, (x, w, h) => {
    x.fillStyle = '#FDFBF6'; x.fillRect(0, 0, w, h); x.fillStyle = '#D72D30'; x.fillRect(0, 0, w, 104);
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = '400 82px Bebas'; x.fillText('DICIEMBRE', w / 2, 82);
    x.fillStyle = '#16181d'; x.font = '900 220px Inter'; x.fillText(day, w / 2, 318);
    x.font = '700 46px Inter'; x.fillStyle = '#4b505c'; x.fillText(wd, w / 2, 380);
    rr2(x, 110, 404, w - 220, 76, 38); x.fillStyle = col; x.fill(); x.fillStyle = '#FFFFFF'; x.font = '400 64px Bebas'; x.fillText(lab, w / 2, 464);
  }, { aniso: 16 });
}
function woodTex() {
  return canvasTex(2048, 1024, (x, w, h) => {
    x.fillStyle = '#a97c53'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = rnd(i * 3.1) * h, a = 0.03 + 0.07 * rnd(i * 7.7);
      x.strokeStyle = rnd(i) > 0.5 ? `rgba(110,68,34,${a.toFixed(3)})` : `rgba(236,198,150,${a.toFixed(3)})`; x.lineWidth = 1 + 4 * rnd(i * 2.3);
      x.beginPath(); x.moveTo(0, y); for (let X = 0; X <= w; X += 64) x.lineTo(X, y + 7 * Math.sin(X * 0.004 + i) + 3 * Math.sin(X * 0.019 + i * 2)); x.stroke();
    }
  }, { aniso: 16 });
}
function cardTex(q, a, back) {
  return canvasTex(640, 400, (x, w, h) => {
    x.fillStyle = back ? '#F4FBF6' : '#FFFDF7'; x.fillRect(0, 0, w, h);
    x.fillStyle = back ? '#1FA35A' : '#FF7A1A'; x.fillRect(0, 0, w, 16);
    x.textAlign = 'center'; x.font = '800 30px Inter'; x.fillText(back ? 'RESPUESTA' : 'PREGUNTA', w / 2, 70);
    x.fillStyle = '#16181d'; x.font = `800 ${back ? 46 : 44}px Inter`;
    const s = back ? a : q, out = []; let line = '';
    for (const wd of s.split(' ')) { const t2 = line ? line + ' ' + wd : wd; if (x.measureText(t2).width > w - 70 && line) { out.push(line); line = wd; } else line = t2; } out.push(line);
    out.forEach((s2, i) => x.fillText(s2, w / 2, 232 + i * 58 - (out.length - 1) * 29));
  }, { aniso: 16 });
}
function makeCard(q, a) {
  const g2 = new THREE.Group();
  const f = new THREE.Mesh(new THREE.PlaneGeometry(CW, CHH), new THREE.MeshStandardMaterial({ map: cardTex(q, a, false), roughness: 0.7 })); f.position.y = 0.0004; f.rotation.x = -Math.PI / 2;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(CW, CHH), new THREE.MeshStandardMaterial({ map: cardTex(q, a, true), roughness: 0.7 })); b.position.y = -0.0004; b.rotation.set(Math.PI / 2, 0, Math.PI);
  const e = new THREE.Mesh(new THREE.BoxGeometry(CW - 0.0004, 0.0007, CHH - 0.0004), std(0xe8e3d6, 0.8));
  g2.add(f, b, e); g2.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g2;
}

async function buildWorld() {
  PROIMG = new Image(); PROIMG.src = '../app/pro_menu.png'; await PROIMG.decode();
  try { const f5 = new FontFace('Inter', `url(${F}Inter-Medium.otf)`, { weight: '500' }); await f5.load(); document.fonts.add(f5); } catch (e) { }
  scene.background = new THREE.Color(0xe4ddd2); scene.fog = null;
  scene.environmentIntensity = 0.5;
  world.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7a68, 0.85));
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.7); sun.position.set(-1.0, DY + 1.9, 0.9); sun.target.position.set(0.05, DY, 0.05); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -0.75, right: 0.75, top: 0.75, bottom: -0.75, near: 0.5, far: 5 });
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.004; sun.shadow.radius = 3; world.add(sun, sun.target);
  // la mesa de madera y la pared
  put(new THREE.BoxGeometry(1.6, 0.04, 1.0), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55 }), 0.05, DY - 0.02, 0.05);
  put(new THREE.PlaneGeometry(6, 3), std(0xece6db, 0.95), 0, DY + 1.0, -0.45);
  // los apuntes
  [SHEETC, SHEETT] = mkCanvas(1240, 1754);
  const sh = put(new THREE.PlaneGeometry(SHW, SHH), new THREE.MeshStandardMaterial({ map: SHEETT, roughness: 0.85 }), SHEET.x, SHEET.y, SHEET.z); sh.rotation.set(-Math.PI / 2, 0, 0); sh.castShadow = false;
  // el calendario de mesa (caballete): dos tablas que se juntan arriba
  const AL = 0.32, BL = 0.14, HI = BL * Math.cos(AL);
  const calG = new THREE.Group(); calG.position.set(CAL.x, DY + HI, CAL.z); world.add(calG);
  const board = s => { const gg = new THREE.Group(); gg.rotation.x = s * AL; calG.add(gg); const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, BL, 0.004), std(0x26292f, 0.5)); m.position.y = -BL / 2; m.castShadow = m.receiveShadow = true; gg.add(m); return gg; };
  const front = board(-1); board(1);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 16), std(0x9aa0a8, 0.3, 0.9)); ring.rotation.z = Math.PI / 2; calG.add(ring);
  const pgGeo = new THREE.PlaneGeometry(0.13, 0.127);
  const under = new THREE.Mesh(pgGeo, new THREE.MeshStandardMaterial({ map: calTex('2', 'MIÉRCOLES', 'MAÑANA', '#2a6fdb'), roughness: 0.8 })); under.position.set(0, -0.0675, 0.0032); front.add(under);
  CALFLIP = new THREE.Group(); calG.add(CALFLIP);
  const pgTop = new THREE.Mesh(pgGeo, new THREE.MeshStandardMaterial({ map: calTex('1', 'MARTES', 'HOY', '#FF7A1A'), roughness: 0.8 })); pgTop.position.set(0, -0.0675, 0.0042); CALFLIP.add(pgTop);
  const topB = new THREE.Mesh(pgGeo, std(0xf4f1ea, 0.85)); topB.position.set(0, -0.0675, 0.0038); topB.rotation.y = Math.PI; CALFLIP.add(topB);
  CALFLIP.userData.al = AL;
  // la libreta (tapa azul, espiral) y su hoja cuadriculada
  [PADC, PADT] = mkCanvas(1050, 1500);
  put(new THREE.BoxGeometry(PDW + 0.008, 0.006, PDH + 0.006), std(0x1f3a7a, 0.6), PAD.x, DY + 0.003, PAD.z);
  const pd = put(new THREE.PlaneGeometry(PDW, PDH), new THREE.MeshStandardMaterial({ map: PADT, roughness: 0.85 }), PAD.x, PAD.y, PAD.z); pd.rotation.set(-Math.PI / 2, 0, 0); pd.castShadow = false;
  for (let i = 0; i < 15; i++) { const r = put(new THREE.TorusGeometry(0.0045, 0.0009, 8, 20), std(0xb8bcc4, 0.3, 0.9), PAD.x - PDW / 2 + 0.01 + i * 0.0093, DY + 0.0065, PAD.z - PDH / 2 - 0.001); r.rotation.y = Math.PI / 2; }
  // tres tarjetas en un montón (en cada repaso se gira la de arriba y pasa a las repasadas)
  [['¿Qué es el golpe de ariete?', 'Sobrepresión al cerrar rápido la lanza'], ['¿Cuánta presión se pierde por cada 10 m de altura?', 'Cerca de 1 bar'], ['¿Qué es la cavitación?', 'Burbujas de vapor dentro de la bomba']]
    .forEach(([q, a]) => { const c = makeCard(q, a); world.add(c); CARDS.push(c); });
  // el móvil
  [PHC, PHT] = mkCanvas(1080, 2220);
  const ph = new THREE.Group(); ph.position.copy(PHONE); world.add(ph);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.0745, 0.0085, 0.1565, 4, 0.0035), std(0x18191c, 0.32, 0.6)); body.position.y = 0.00425; body.castShadow = body.receiveShadow = true; ph.add(body);
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(0.0725, 0.1525), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.2 })); bez.rotation.x = -Math.PI / 2; bez.position.y = 0.0086; ph.add(bez);
  const scrM = new THREE.Mesh(new THREE.PlaneGeometry(SCW, SCH), new THREE.MeshBasicMaterial({ map: PHT, toneMapped: false })); scrM.material.color.setScalar(1.12); scrM.rotation.x = -Math.PI / 2; scrM.position.y = 0.0088; ph.add(scrM);
  // cosas normales de una mesa de estudio: el manual, la taza, el fosforito, el boli
  const coverT = canvasTex(512, 712, (x, w, h) => { x.fillStyle = '#8a1c22'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,214,92,0.9)'; x.lineWidth = 8; x.strokeRect(46, 46, w - 92, h - 92); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = '400 84px Bebas'; x.fillText('MANUAL DEL', w / 2, 270); x.fillStyle = '#FFD65C'; x.font = '400 112px Bebas'; x.fillText('BOMBERO', w / 2, 380); x.fillStyle = 'rgba(255,255,255,0.75)'; x.font = '400 54px Bebas'; x.fillText('HIDRÁULICA', w / 2, 470); });
  const book = put(new THREE.BoxGeometry(0.19, 0.03, 0.26), [0, 1, 2, 3, 4, 5].map(f => f === 2 ? new THREE.MeshStandardMaterial({ map: coverT, roughness: 0.5 }) : std(f === 1 ? 0x6a1418 : 0xeae3d2, 0.8)), -0.3, DY + 0.015, -0.17); book.rotation.y = 0.18;
  const mug = new THREE.Group(); mug.position.set(0.47, DY, -0.12); world.add(mug);
  put(new THREE.CylinderGeometry(0.041, 0.037, 0.095, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xf3f3ef, roughness: 0.3, side: THREE.DoubleSide }), 0, 0.0475, 0, mug);
  put(new THREE.CircleGeometry(0.038, 40), std(0x3b2414, 0.15), 0, 0.08, 0, mug).rotation.x = -Math.PI / 2;
  put(new THREE.CircleGeometry(0.037, 40), std(0xf3f3ef, 0.3), 0, 0.001, 0, mug).rotation.x = -Math.PI / 2;
  const hdl = put(new THREE.TorusGeometry(0.024, 0.006, 12, 28, Math.PI), std(0xf3f3ef, 0.3), 0.04, 0.05, 0, mug); hdl.rotation.z = -Math.PI / 2;
  const hl = new THREE.Group(); hl.position.set(0.12, DY + 0.009, 0.25); hl.rotation.y = 0.5; world.add(hl);
  put(new THREE.CylinderGeometry(0.0085, 0.0085, 0.1, 20), std(0xf2d21b, 0.45), 0, 0, 0, hl).rotation.z = Math.PI / 2;
  put(new THREE.CylinderGeometry(0.009, 0.009, 0.035, 20), std(0x2a2a2a, 0.5), -0.066, 0, 0, hl).rotation.z = Math.PI / 2;
  const pen = new THREE.Group(); pen.position.set(0.36, DY + 0.005, 0.245); pen.rotation.y = -0.35; world.add(pen);
  put(new THREE.CylinderGeometry(0.004, 0.004, 0.135, 14), std(0x1b3f9a, 0.35), 0, 0, 0, pen).rotation.z = Math.PI / 2;
  put(new THREE.ConeGeometry(0.004, 0.012, 14), std(0xd8d8d8, 0.3, 0.8), 0.0735, 0, 0, pen).rotation.z = -Math.PI / 2;
  bloom.strength = 0.0; bloom.enabled = false; dof.enabled = false;
}

// ------------------------------------------------------------------ cámara: va de cosa en cosa (sin cortes) y sigue lo que pasa
let T = {}, SH = [];
function shot(t0, fn, tag) { SH.push({ t0, fn, tag }); }
// cámara casi cenital sobre (x, z): altura h, un poco hacia el espectador (dz); devuelve [pos, objetivo, fov]
const top = (x, z, h, dz = 0.12, fov = 40) => [x, DY + h, z + dz, x, DY, z - 0.004, fov];
const lerpV = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function setupTimes() {
  T = { ...CUE, end: END };
  FADES = [[2, T.cabeza - 0.05, 0.7], [5, T.esto - 0.75, 0.9], [1, T.manana + 0.55, 0.45], [4, T.manana + 0.85, 0.45], [7, T.manana + 1.15, 0.45]];
  DRAW_A = [T.curva + 0.15, T.truco - 0.15]; DRAW_B = [T.repasas + 0.15, T.despacio + 0.9];
  PT = phoneTimes();
  SH = [];
  const SX = SHEET.x, SZ = SHEET.z;
  // 1 · los apuntes: se acerca despacio; se borran dos conceptos
  shot(0, t => lerpV(top(SX, SZ + 0.008, 0.62, 0.17, 40), top(SX, SZ + 0.004, 0.55, 0.15, 40), e3(pr(t, 0, T.olvidar))), 'apuntes');
  // 2 · el calendario (HOY → MAÑANA) y, debajo, los apuntes que se siguen borrando
  const calV = [CAL.x + 0.005, DY + 0.41, CAL.z + 0.4, CAL.x, DY + 0.06, CAL.z + 0.03, 38];
  shot(T.olvidar - 0.1, t => lerpV(calV, [calV[0], calV[1] - 0.02, calV[2] - 0.03, calV[3], calV[4], calV[5], calV[6]], pr(t, T.olvidar, 1.6)), 'calendario');
  shot(T.manana + 0.2, t => lerpV(top(SX, SZ + 0.006, 0.6, 0.15, 40), top(SX, SZ + 0.006, 0.57, 0.15, 40), pr(t, T.manana + 0.2, 2.5)), 'apuntes');
  // 3 · la libreta: se dibuja la curva del olvido; la cámara acompaña la punta de la línea
  shot(T.curva - 0.2, t => {
    const [hx] = headAt(PA, pr(t, DRAW_A[0], DRAW_A[1] - DRAW_A[0])), off = (hx / 1050 - 0.5) * PDW * 0.18;
    return top(PAD.x + off, PAD.z + 0.008, 0.44, 0.12, 40);
  }, 'libreta');
  // 4 · los repasos: sube un poco para ver también las tarjetas
  shot(T.clave - 0.1, t => {
    const [hx] = headAt(PB, pr(t, DRAW_B[0], DRAW_B[1] - DRAW_B[0])), off = (hx / 1050 - 0.5) * PDW * 0.22 * sm(DRAW_B[0], DRAW_B[0] + 0.5, t);
    return top(PAD.x + off, PAD.z - 0.045, 0.55, 0.14, 40);
  }, 'repasos');
  // 5 · el móvil: arriba en el menú, centrado en la tarjeta, en los campos, en la barra, en la lista
  const MZ = PHONE.z, px = v => (v / 1480 - 0.5) * SCH;               // fila del lienzo → z de la pantalla
  const foc = [[T.flash1, 690, 0.19], [PT.toList + 0.15, 640, 0.185], [PT.bars, 880, 0.2], [PT.toNew, 600, 0.19], [PT.toImp, 540, 0.19], [PT.toDecks, 740, 0.21]];
  shot(T.flash1 - 0.15, t => {
    let i = 0; for (let j = 0; j < foc.length; j++) if (t >= foc[j][0]) i = j;
    const a = foc[i], prev = foc[Math.max(0, i - 1)], k = e3(pr(t, a[0], 0.45));
    return top(PHONE.x, MZ + px(mx(prev[1], a[1], k)), mx(prev[2], a[2], k), 0.012, 40);
  }, 'movil');
  // 6 · otra vez los apuntes de ayer (los conceptos borrados)
  shot(T.verdad - 0.15, t => lerpV(top(SX, SZ + 0.004, 0.56, 0.15, 40), top(SX, SZ + 0.004, 0.5, 0.14, 40), e3(pr(t, T.verdad, T.marca - T.verdad))), 'apuntes2');
  // 7 · cierre: se ve toda la mesa
  shot(T.marca - 0.25, t => lerpV([0.1, DY + 0.85, 0.62, 0.1, DY, 0.06, 42], [0.1, DY + 0.95, 0.68, 0.1, DY, 0.06, 42], pr(t, T.marca, 3)), 'cierre');
}
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const _m = new THREE.Matrix4();
function pose(v) { const p = V(v[0], v[1], v[2]), tg = V(v[3], v[4], v[5]); _m.lookAt(p, tg, V(0, 1, 0)); return { p, q: new THREE.Quaternion().setFromRotationMatrix(_m), fov: v[6] }; }
const MOVE = 0.75;                                                   // lo que tarda en ir de una cosa a la siguiente
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpV(SH[i - 1].fn(s.t0), v, u); }
  return v;
}
function camAt(t) { return pose(camVec(t)); }
function update(t) {
  const P = camAt(t);
  cam.position.copy(P.p); cam.quaternion.copy(P.q); cam.fov = P.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  drawSheet(t); drawPad(t); drawPhone(t);
  // la hoja de HOY se pasa por encima del caballete
  const al = CALFLIP.userData.al, kf = e3(pr(t, T.manana - 0.12, 0.6));
  CALFLIP.rotation.x = mx(-al, -(2 * Math.PI - al - 0.04), kf);
  CALFLIP.visible = kf < 0.999;
  // las tarjetas: en el repaso k se gira la de arriba y pasa al montón de las repasadas
  CARDS.forEach((c, j) => {
    const i = CARDS.length - 1 - j, tf = revT(i), f = e3(pr(t, tf - 0.32, 0.42)), mv = e3(pr(t, tf + 0.3, 0.42));
    const y0 = DY + 0.0008 + j * 0.0011, y1 = DY + 0.0008 + i * 0.0011;
    c.position.set(mx(STACK.x, DONE.x, mv), mx(y0, y1, mv) + 0.03 * Math.sin(Math.PI * f) + 0.012 * Math.sin(Math.PI * mv), mx(STACK.z, DONE.z, mv) + 0.002 * (j - 1));
    c.rotation.set(0, 0.03 * (j - 1) - 0.02 * i * mv, Math.PI * f);
  });
  finMat.uniforms.uExp.value = 1.1; finMat.uniforms.uVig.value = 0.3; finMat.uniforms.uGrain.value = 0.01; finMat.uniforms.uCA.value = 0.0;
}

// ------------------------------------------------------------------ capa 2D: rótulos cortos (3–5 palabras), nítidos
const GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#2FD27A', WHITE = '#F4F6F8', ORANGE = '#FF7A1A', BLUE2 = '#4C8DFF';
function chip(x, y, text, col, a, s = 1, px = 64, under = null) {
  if (a <= 0.005) return;
  g.save(); g.font = `400 ${px}px Bebas`; const tw = g.measureText(text).width, w = tw + 70, hh = px * 1.45;
  g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  rr(-w / 2, -hh / 2, w, hh, hh / 2); g.fillStyle = 'rgba(12,13,16,0.9)'; g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
  txt(text, 0, px * 0.36, px, WHITE, 400, 'center', 'Bebas');
  if (under) {                                                       // subraya la palabra clave
    const i = text.indexOf(under);
    if (i >= 0) { g.font = `400 ${px}px Bebas`; const x0 = -tw / 2 + g.measureText(text.slice(0, i)).width, uw = g.measureText(under).width; g.fillStyle = col; g.fillRect(x0, px * 0.47, uw, 6); }
  }
  g.restore();
}
const pop = (t, t0, d = 0.3) => bk(pr(t, t0, d));
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  const win = (t0, t1) => sm(t0 - 0.1, t0 + 0.08, t) * (1 - sm(t1 - 0.18, t1, t));
  const Y = 1560, C = (t0, t1, s, col, px = 64, u = null) => chip(540, Y, s, col, win(t0, t1), 0.9 + 0.1 * pop(t, t0 - 0.05), px, u);
  C(0, T.cabeza - 0.1, 'SI OPOSITAS A BOMBERO…', ORANGE, 66);
  C(T.cabeza - 0.1, T.esto - 0.8, 'ALGO TE ROBA EL ESTUDIO', RED2, 64, 'ROBA');
  C(T.esto - 0.8, T.olvidar - 0.1, 'Y NI TE DAS CUENTA', GOLD2, 66);
  C(T.olvidar - 0.05, T.manana - 0.05, 'ESTUDIAS HOY…', ORANGE, 66, 'HOY');
  C(T.manana - 0.05, T.manana + 0.5, 'Y MAÑANA…', BLUE2, 66, 'MAÑANA');
  C(T.manana + 0.5, T.mitad - 0.05, `RECUERDAS: ${Math.round(100 * remembered(t))} %`, GOLD2, 66);
  C(T.mitad - 0.05, T.curva - 0.2, `NI LA MITAD: ${Math.round(100 * remembered(t))} %`, RED2, 70, 'NI LA MITAD');
  C(T.curva - 0.05, T.truco - 0.1, 'LA CURVA DEL OLVIDO', ORANGE, 66, 'OLVIDO');
  C(T.truco - 0.1, T.clave - 0.1, 'SE PUEDE HACKEAR', GREEN2, 68);
  const ke = win(T.estudiar - 0.05, T.repasas - 0.08);
  if (ke > 0.01) {
    chip(540, Y, 'ESTUDIAR MÁS', RED2, ke, 0.95, 68);
    const st = e3(pr(t, T.estudiar + 0.3, 0.25)); if (st > 0) { g.save(); g.globalAlpha = ke; g.strokeStyle = RED2; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(375, Y + 16); g.lineTo(375 + 330 * st, Y - 16); g.stroke(); g.restore(); }
  }
  C(T.repasas - 0.08, T.flash1 - 0.2, 'REPASA ANTES DE OLVIDAR', GREEN2, 62, 'REPASA');
  C(T.flash1 - 0.05, T.avisan - 0.1, 'FLASHCARDS DE BOMBERADOS', ORANGE, 62);
  C(T.avisan - 0.1, T.aguante - 0.1, 'TE DICEN CUÁNDO REPASAR', GREEN2, 62, 'CUÁNDO');
  C(T.aguante - 0.1, T.crea - 0.15, 'LA MEMORIA AGUANTA MÁS', GREEN2, 62);
  C(T.crea - 0.1, T.importa - 0.08, 'CREA LAS TUYAS', ORANGE, 66);
  C(T.importa - 0.08, T.limite - 0.1, 'O IMPORTA LAS QUE TENGAS', ORANGE, 62);
  C(T.limite - 0.1, T.sitio - 0.1, 'SIN LÍMITE', GOLD2, 76, 'SIN LÍMITE');
  C(T.sitio - 0.1, T.verdad - 0.2, 'TODO EN UN SITIO', GOLD2, 70);
  C(T.verdad - 0.1, T.cuanto - 0.08, 'DIME LA VERDAD', ORANGE, 68);
  C(T.cuanto - 0.08, T.marca - 0.25, '¿CUÁNTO RECUERDAS DE AYER?', GOLD2, 62);
  closing(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma (un solo pase: sin estelas ni desenfoque)
window.renderAt = async t => {
  renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 1); renderer.clear();
  update(t);
  composer.render();
  accMat.uniforms.tSrc.value = composer.readBuffer.texture; accMat.uniforms.uW.value = 1;
  renderer.setRenderTarget(accRT); renderer.autoClear = false; renderer.render(accScene, quadCam); renderer.autoClear = true;
  finMat.uniforms.tSrc.value = accRT.texture; finMat.uniforms.uTime.value = t; finMat.uniforms.uFlash.value = 0;
  finMat.uniforms.uDim.value = (curShot(t).tag === 'cierre' ? mx(1, 0.5, sm(T.marca - 0.2, T.marca + 0.25, t)) : 1) * (1 - sm(T.end - 0.3, T.end, t));
  renderer.setRenderTarget(null); renderer.render(finScene, quadCam);
  await overlay(t);
};
window.__cam = t => { const P = camAt(t); return [P.p.x, P.p.y, P.p.z].map(v => +v.toFixed(3)).concat([+P.fov.toFixed(1)]); };
window.__T = () => ({ ...T, rev: [0, 1, 2].map(revT), PT });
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
  } catch (e) { window.failed = 'flashcards v2: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
