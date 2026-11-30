// «DÍA 1/7 · Ruleta de preguntas» (anuncio de la app, guion de Adrián, Notion «LUNES 30» vídeo 1).
// La metodología de la app de Bomberados (ruleta de temas, 6 cascos, solo / 1 vs 1 / en directo, preguntas con fuente y
// justificación) jugando con piezas RECORTADAS de la grabación real (out/app/: la ruleta, su centro, el botón «¡Girar la
// Ruleta!», la tarjeta de la pregunta, las opciones, «INCORRECTO», la buena en verde, «Justificar» y la fuente), no la
// pantalla tal cual: la ruleta sale del móvil y se hace gigante en una arena de concurso, y el resto vuela en 2D/3D.
// Motor de projects/bomberados_fomo/web/fomo.js.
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



// ------------------------------------------------------------------ el mundo: arena de concurso con la RULETA REAL de la app
const world = new THREE.Group(); scene.add(world);
cam.far = 200; cam.updateProjectionMatrix();
const C = (hex) => new THREE.Color(hex);
let hemi, fillL, WHEEL, WSPIN, WFACE, HUB, POINTER, PHONE, PHSCR, gridMat, gridMat2, rimBulbs = [], spots = [], DUST, TEX_P, TEX_V;
function put(geo, mat, x, y, z, parent = world) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const TL = new THREE.TextureLoader();
async function tex(src) { const t = await TL.loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

const WC = V(0, 2.45, -3.3), WR = 1.9;                 // centro y radio de la ruleta gigante
const PHC = V(0, 1.42, -0.25), PHW = 0.70, PHH = 1.50;   // el móvil del principio
const SW = 0.66, SHh = 1.435;                            // pantalla (grabación 1206×2622)
const WS = V((602 / 1206 - 0.5) * SW, (0.5 - 1262 / 2622) * SHh, 0.036);   // la ruleta dentro de la pantalla
const WS0 = (512 / 1206 * SW) / WR;                       // su tamaño ahí (escala de la gigante)
const IPCI_ROT = -Math.PI / 8;                            // giro que deja la casilla gris (IPCI, el hidrante) bajo la aguja

async function buildWorld() {
  scene.background = new THREE.Color(0x05060a); scene.fog = new THREE.FogExp2(0x05060a, 0.028);
  hemi = new THREE.HemisphereLight(0x9080c0, 0x201810, 0.55); world.add(hemi);
  const key = new THREE.DirectionalLight(0xbfd0ff, 0.35); key.position.set(3, 6, 4); world.add(key);
  const floor = put(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.3, metalness: 0.35 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
  gridMat = new THREE.LineBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.5 });
  gridMat2 = new THREE.LineBasicMaterial({ color: 0x48d6ff, transparent: true, opacity: 0.3 });
  const pts = [], pts2 = [];
  for (let i = -14; i <= 14; i++) pts.push(V(i * 0.8, 0.012, -12), V(i * 0.8, 0.012, 8));
  for (let j = -15; j <= 10; j++) pts2.push(V(-11.2, 0.012, j * 0.8), V(11.2, 0.012, j * 0.8));
  world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts2), gridMat2));
  // la ruleta: la de la app (recortada de la grabación), con aro dorado, bombillas y su centro con la aguja (que no gira)
  WHEEL = new THREE.Group(); WHEEL.position.copy(WC); world.add(WHEEL);
  WSPIN = new THREE.Group(); WHEEL.add(WSPIN);
  const wt = await tex('../out/app/ruleta.png');
  WFACE = new THREE.Mesh(new THREE.CircleGeometry(WR, 128), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.35, metalness: 0.05, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.3, transparent: true }));
  WSPIN.add(WFACE);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9a400, metalness: 0.9, roughness: 0.25 });
  WSPIN.add(new THREE.Mesh(new THREE.TorusGeometry(WR + 0.06, 0.08, 16, 140), gold));
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); b.position.set(Math.cos(a) * (WR + 0.06), Math.sin(a) * (WR + 0.06), 0.08); WSPIN.add(b); rimBulbs.push(b); }
  const back = new THREE.Mesh(new THREE.CylinderGeometry(WR + 0.1, WR + 0.1, 0.12, 64), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.6, roughness: 0.4 })); back.rotation.x = Math.PI / 2; back.position.z = -0.08; WSPIN.add(back);
  const ct = await tex('../out/app/centro.png'), px = 2 * WR / 1024;
  HUB = new THREE.Mesh(new THREE.PlaneGeometry(196 * px, 236 * px), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false }));
  HUB.position.set(0, (118 - 138) * -px, 0.03); HUB.renderOrder = 5; WHEEL.add(HUB);
  POINTER = new THREE.Group(); POINTER.position.set(0, WR + 0.2, 0.12); WHEEL.add(POINTER);
  const pm = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 3), new THREE.MeshStandardMaterial({ color: 0xf4f2ee, emissive: 0xff4b3e, emissiveIntensity: 0.45, metalness: 0.3, roughness: 0.3 })); pm.rotation.z = Math.PI; POINTER.add(pm);
  const stand = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.7, roughness: 0.35 });
  put(new THREE.CylinderGeometry(0.12, 0.16, 2.5, 16), stand, 0, 1.25, -3.42);
  put(new THREE.CylinderGeometry(0.9, 1.0, 0.12, 40), stand, 0, 0.06, -3.42);
  // el móvil del principio (la pantalla de la partida; la ruleta sale de él)
  TEX_P = await tex('../out/app/pantalla.png'); TEX_V = await tex('../out/app/pantalla_vacia.png');
  PHONE = new THREE.Group(); PHONE.position.copy(PHC); world.add(PHONE);
  PHONE.add(new THREE.Mesh(new RoundedBoxGeometry(PHW, PHH, 0.06, 4, 0.08), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.3, metalness: 0.6 })));
  PHSCR = new THREE.Mesh(new THREE.PlaneGeometry(SW, SHh), new THREE.MeshBasicMaterial({ map: TEX_P, toneMapped: false }));
  PHSCR.position.z = 0.031; PHONE.add(PHSCR);
  // focos de colores y polvo dorado
  for (const [col, x, z] of [[0xff3d7f, -4, 1], [0x48d6ff, 4, 1], [0xff7a1a, 0, 3]]) { const s = new THREE.SpotLight(col, 60, 0, 0.5, 0.6, 1.5); s.position.set(x, 5.5, z); s.target.position.set(0, 1.5, -3.2); world.add(s); world.add(s.target); spots.push(s); }
  fillL = new THREE.PointLight(0x7a5aff, 2.5, 0, 2); fillL.position.set(0, 3.5, 1.5); world.add(fillL);
  DUST = new Parts(220, { life: 6, rise: 0.12, acc: 0, size: 0.03, grow: 0.2, turb: 0.25, rot: 0, edge: 0.5, add: true, c: [[2.2, 1.4, 0.6], [1.6, 0.9, 0.4], [1.0, 0.6, 0.3], [0.4, 0.2, 0.1]], seed: 41, extent: [5, 2.2, 4], order: 13 });
  DUST.at(0, 1.8, -1.5); world.add(DUST.mesh);
}

// ------------------------------------------------------------------ planos
let T = {}, SH = [];
function shot(t0, a, b, tag, o = {}) { SH.push({ t0, a, b, tag, ...o }); }
function setupTimes() {
  T = { ...CUE, end: END };
  SH = [];
  shot(0, [0, 1.42, 0.88, 0, 1.42, -0.25, 50], [0, 1.42, 0.88, 0, 1.42, -0.25, 50], 'hook');
  shot(0.3, [0, 1.45, 0.95, 0, 1.6, -0.6, 52], [0, 2.1, 4.9, 0, 2.35, -2.6, 50], 'reveal', { ease: 'out', dur: 1.5 });
  shot(T.con - 0.1, [0, 2.25, 3.5, 0, 2.4, -3.3, 50], [0, 2.35, 2.9, 0, 2.45, -3.3, 50], 'girar');
  shot(T.puedes - 0.1, [-1.6, 1.2, 4.3, 0, 2.2, -3.3, 52], [1.6, 1.35, 4.1, 0, 2.2, -3.3, 52], 'modos');
  shot(T.tienes - 0.1, [0, 2.6, 3.7, 0, 2.45, -3.3, 50], [0, 2.5, 3.1, 0, 2.45, -3.3, 48], 'manuales');
  shot(T.gira - 0.1, [0.9, 2.3, 3.1, 0, 2.45, -3.3, 48], [-0.9, 2.4, 3.3, 0, 2.45, -3.3, 48], 'cascos');
  shot(T.y6 - 0.1, [0, 2.0, 5.6, 0, 2.2, -3.3, 52], [0, 2.1, 6.1, 0, 2.2, -3.3, 52], 'pregunta');
  shot(T.y7 - 0.1, [0, 1.5, 4.6, 0, 2.3, -3.3, 50], [0, 1.8, 3.9, 0, 2.35, -3.3, 50], 'precio');
  shot(T.marca - 0.15, [0, 2.4, 5.2, 0, 2.4, -3.3, 52], [0, 2.7, 6.4, 0, 2.4, -3.3, 54], 'marca');
}
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
function shotEnd(s) { const i = SH.indexOf(s); return i + 1 < SH.length ? SH[i + 1].t0 : T.end; }
const _m = new THREE.Matrix4();
function pose(p, tgt, fov) { _m.lookAt(p, tgt, V(0, 1, 0)); return { p: p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(_m), fov, focus: p.distanceTo(tgt), ap: 0, tgt }; }
function camAt(t) {
  const s = curShot(t), d = s.dur || (shotEnd(s) - s.t0), k = pr(t, s.t0, d);
  const u = s.ease === 'out' ? 1 - Math.pow(1 - k, 3) : e3(k) * 0.8 + k * 0.2;
  const v = s.a.map((a, i) => mx(a, s.b[i], u));
  return pose(V(v[0], v[1] + 0.02 * Math.sin(t * 1.3), v[2]), V(v[3], v[4], v[5]), v[6]);
}
// giro de la ruleta: arranque al salir del móvil, botón → frena en IPCI, giro de los 6 cascos; el resto, despacio
const W0 = 0.35;
let SPIN = [];
function setupSpin() {
  SPIN = [];
  const base = t => W0 * t + SPIN.reduce((s, sp) => s + (t <= sp.t0 ? 0 : sp.d * eO(pr(t, sp.t0, sp.t1 - sp.t0))), 0);
  SPIN.push({ t0: 0.1, t1: 1.9, d: Math.PI * 2 * 1.4 });
  const t0 = T.ruleta - 0.05, t1 = T.estudiar + 0.05;
  const a0 = base(t1);
  let d = ((IPCI_ROT - a0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); d += Math.PI * 2 * 3;
  SPIN.push({ t0, t1, d });
  SPIN.push({ t0: T.gira - 0.05, t1: T.y6 - 0.2, d: Math.PI * 2 * 4.25 });
  window.__spin = base;
}
function wheelAngle(t) { return W0 * t + SPIN.reduce((s, sp) => s + (t <= sp.t0 ? 0 : sp.d * eO(pr(t, sp.t0, sp.t1 - sp.t0))), 0); }
function wheelSpeed(t) { return Math.abs(wheelAngle(t + 0.02) - wheelAngle(t - 0.02)) / 0.04; }

function update(t) {
  const P = camAt(t), tag = curShot(t).tag;
  cam.position.copy(P.p); cam.quaternion.copy(P.q); cam.fov = P.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  dof.enabled = false;
  FLAMES.forEach(f => f.u.uCam.value.copy(cam.position));
  // la ruleta sale de la pantalla del móvil: hacia la cámara y luego a su sitio, creciendo
  const k = e3(pr(t, 0.12, 1.25));
  const p0 = PHC.clone().add(WS);
  WHEEL.position.set(mx(p0.x, WC.x, k), mx(p0.y, WC.y, k) + 0.6 * Math.sin(Math.PI * k), mx(p0.z, WC.z, k) + 1.1 * Math.sin(Math.PI * Math.min(1, k * 1.2)));
  WHEEL.scale.setScalar(mx(WS0, 1, Math.min(1, bk(pr(t, 0.12, 1.25)) * 0.97 + k * 0.03)));
  WSPIN.rotation.z = wheelAngle(t);
  POINTER.visible = k > 0.85;
  PHSCR.material.map = t < 0.14 ? TEX_P : TEX_V;
  PHONE.position.set(PHC.x, PHC.y - 2.6 * e3(pr(t, 0.7, 1.0)), PHC.z + 0.4 * e3(pr(t, 0.7, 1.0)));
  PHONE.rotation.x = -0.9 * e3(pr(t, 0.7, 1.0)); PHONE.visible = t < 1.9;
  // bombillas: corren con el giro; destello cuando cae un manual o un casco
  const spd = wheelSpeed(t), pulse = flashAt(t);
  rimBulbs.forEach((b, i) => { const on = ((i + Math.floor(t * (6 + spd * 4))) % 4 === 0) ? 1 : 0.35; b.material.color.setRGB(1, 0.85, 0.55).multiplyScalar(0.4 + 2.6 * on + 2.5 * pulse); });
  WFACE.material.emissiveIntensity = 0.28 + 0.5 * pulse;
  spots.forEach((sp, i) => { sp.intensity = 60; sp.target.position.x = Math.sin(t * 0.8 + i * 2.1) * 2.5; });
  DUST.u.uTime.value = t;
  finMat.uniforms.uExp.value = 0.95;
}
// destellos de la ruleta (manuales que entran, cascos que salen, botón)
function flashAt(t) {
  const L = [T.ruleta, T.ivaspe + 0.35, T.andalucia + 0.35, T.examenes + 0.35, T.legislacion + 0.35, T.estudiar];
  return L.reduce((m, x) => Math.max(m, Math.exp(-Math.pow((t - x) / 0.09, 2))), 0);
}

// ------------------------------------------------------------------ capa 2D
const GOLD2 = '#FFC83D', RED2 = '#FF4B3E', CYAN2 = '#48D6FF', GREEN2 = '#3EF08A', WHITE = '#F4F6F8', ORANGE = '#FF7A1A', PINK = '#FF3D7F';
const HCOL = ['#E8892B', '#D72D30', '#F07C8A', '#6F77E9', '#B7615F', '#6A7271'];       // colores de las casillas (los 6 cascos)
function loadImg(src) { const im = new Image(); im.src = src; return im.decode().then(() => im); }
const IM = {};
async function loadImages() {
  for (const n of ['boton', 'tema', 'cabecera', 'enunciado', 'opcion0', 'opcion1', 'opcion2', 'opcion3', 'incorrecto', 'buena', 'justificar', 'fuente', 'centro'])
    IM[n] = await loadImg(`../out/app/${n}.png`);
}
function scr(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W2, (1 - p.y) / 2 * H2]; }
function img(im, cx, cy, w, a = 1, rot = 0, sx = 1, glow = null) {
  if (!im || a <= 0.005 || w <= 1) return;
  const h = w * im.height / im.width;
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.rotate(rot); g.scale(sx, 1);
  g.shadowColor = glow || 'rgba(0,0,0,0.7)'; g.shadowBlur = glow ? 50 : 34; g.shadowOffsetY = glow ? 0 : 12;
  rr(-w / 2, -h / 2, w, h, Math.min(28, h * 0.22)); g.fillStyle = '#121214'; g.fill();
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.save(); rr(-w / 2, -h / 2, w, h, Math.min(28, h * 0.22)); g.clip(); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
  g.restore();
}
function chip(x, y, text, col, a, s = 1, px = 56) {
  if (a <= 0.005) return;
  g.save(); g.font = `400 ${px}px Bebas`; const tw = g.measureText(text).width, w = tw + 60, hh = px * 1.45;
  g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
  rr(-w / 2, -hh / 2, w, hh, hh / 2); g.fillStyle = 'rgba(8,10,14,0.86)'; g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke();
  txt(text, 0, px * 0.36, px, WHITE, 400, 'center', 'Bebas'); g.restore();
}
function bigText(lines, y, a, k = 1) {
  if (a <= 0.005) return;
  g.save(); g.globalAlpha = a; g.translate(540, y); g.scale(k, k); g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 40;
  lines.forEach(([s, px, col], i) => txt(s, 0, i * px * 0.98, px, col, 400, 'center', 'Bebas')); g.restore();
}
const pop = (t, t0, d = 0.32) => bk(pr(t, t0, d));
const blip = (t, t0, w = 0.1) => Math.exp(-Math.pow((t - t0) / w, 2));
function helmet(cx, cy, s, col, a = 1, glow = 0) {      // casco de bombero (pictograma como los de la app)
  if (a <= 0.005) return;
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(s, s);
  if (glow > 0) { g.shadowColor = col; g.shadowBlur = 40 * glow; }
  g.beginPath(); g.arc(0, 8, 38, Math.PI, 0); g.lineTo(52, 14); g.quadraticCurveTo(54, 24, 40, 24); g.lineTo(-40, 24); g.quadraticCurveTo(-54, 24, -52, 14); g.closePath();
  g.fillStyle = col; g.fill(); g.shadowBlur = 0;
  g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.85)'; rr(-13, -26, 26, 30, 6); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(0, -11, 7, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 8, 30, Math.PI * 1.15, Math.PI * 1.45); g.stroke();
  g.restore();
}
function slot(cx, cy, s) { g.save(); g.translate(cx, cy); g.scale(s, s); g.beginPath(); g.arc(0, 8, 38, Math.PI, 0); g.lineTo(52, 24); g.lineTo(-52, 24); g.closePath(); g.setLineDash([8, 7]); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke(); g.restore(); }
function avatar(cx, cy, r, col, a = 1) {
  if (a <= 0.005) return;
  g.save(); g.globalAlpha = a; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = col; g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(cx, cy - r * 0.18, r * 0.34, 0, 7); g.fill();
  g.beginPath(); g.ellipse(cx, cy + r * 0.55, r * 0.58, r * 0.4, 0, Math.PI, 0); g.fill(); g.restore();
}
// ---- confeti y chispas del principio (salen del móvil)
function confetti(t) {
  const t0 = 0.12; if (t < t0 || t > 2.6) return;
  const [ox, oy] = [540, 1000];
  for (let i = 0; i < 150; i++) {
    const u = t - t0 - rnd(i * 3.1) * 0.25; if (u <= 0) continue;
    const ang = rnd(i * 1.7) * Math.PI * 2, sp = 900 + rnd(i * 5.3) * 1500;
    const x = ox + Math.cos(ang) * sp * u * Math.exp(-u * 1.2), y = oy + Math.sin(ang) * sp * u * Math.exp(-u * 1.2) + 700 * u * u;
    const a = 1 - sm(1.5, 2.4, u); if (a <= 0) continue;
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(u * (4 + rnd(i) * 8) + i);
    if (i % 3 === 0) { g.fillStyle = '#FFE7A0'; g.shadowColor = ORANGE; g.shadowBlur = 18; g.beginPath(); g.arc(0, 0, 4 + rnd(i * 9) * 4, 0, 7); g.fill(); }
    else { g.fillStyle = HCOL[i % 6]; g.fillRect(-9, -5, 18, 10 * Math.abs(Math.cos(u * 9 + i))); }
    g.restore();
  }
}
// ---- los modos: SOLO · 1 VS 1 · EN DIRECTO (tarjetas que se abren como en un concurso)
function card(cx, cy, w, h, col, k, draw) {
  if (k <= 0.005) return;
  const sx = Math.max(0.02, Math.abs(Math.cos((1 - e3(k)) * Math.PI / 2)));
  g.save(); g.translate(cx, cy); g.scale(sx * (0.9 + 0.1 * bk(k)), 0.9 + 0.1 * bk(k));
  g.shadowColor = col; g.shadowBlur = 40; rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(14,15,19,0.95)'; g.fill(); g.shadowBlur = 0;
  g.lineWidth = 5; g.strokeStyle = col; g.stroke();
  draw(w, h); g.restore();
}
function modos(t) {
  const a = sm(T.puedes - 0.15, T.puedes + 0.1, t) * (1 - sm(T.tienes - 0.35, T.tienes - 0.1, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const y = 1080;
  card(190, y, 300, 470, CYAN2, pr(t, T.solo - 0.08, 0.35), (w, h) => {
    avatar(0, -40, 80, '#2a6fdb'); txt('SOLO', 0, 150, 76, WHITE, 400, 'center', 'Bebas');
  });
  card(540, y, 330, 470, ORANGE, pr(t, T.uno1 - 0.12, 0.35), (w, h) => {
    avatar(-70, -110, 52, '#d23a44'); avatar(70, -110, 52, '#3a6fd2');
    txt('VS', 0, -95, 46, GOLD2, 400, 'center', 'Bebas');
    // el marcador de la app (TÚ 2/6 · RIVAL 5/6, con sus puntos de colores)
    [['TÚ', '4000', 2, ORANGE], ['RIVAL', '10800', 5, CYAN2]].forEach(([n, p, c6, col], j) => {
      const yy = 10 + j * 78;
      txt(n, -120, yy, 30, 'rgba(255,255,255,0.75)', 600, 'left'); txt(p, -120, yy + 34, 36, col, 700, 'left');
      for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(20 + q * 20, yy + 18, 7, 0, 7); g.fillStyle = q < c6 ? HCOL[q] : 'rgba(255,255,255,0.15)'; g.fill(); }
      txt(`${c6}/6`, 150, yy + 26, 28, 'rgba(255,255,255,0.7)', 600, 'right');
    });
    txt('1 VS 1', 0, 200, 76, WHITE, 400, 'center', 'Bebas');
  });
  card(890, y, 300, 470, RED2, pr(t, T.directo - 0.1, 0.35), (w, h) => {
    for (let q = 0; q < 6; q++) { const ang = -Math.PI / 2 + q * Math.PI / 3; avatar(Math.cos(ang) * 82, -50 + Math.sin(ang) * 82, 36, HCOL[q], sm(T.directo + q * 0.12, T.directo + q * 0.12 + 0.15, t)); }
    const bl = 0.5 + 0.5 * Math.sin(t * 9); g.beginPath(); g.arc(-88, 120, 12, 0, 7); g.fillStyle = `rgba(255,60,60,${0.5 + 0.5 * bl})`; g.fill();
    txt('EN DIRECTO', 12, 134, 52, WHITE, 400, 'center', 'Bebas');
  });
  // hasta 6 jugadores
  const k6 = pop(t, T.seis1 - 0.08, 0.35); if (k6 > 0) chip(540, 1420, 'HASTA 6 JUGADORES', GOLD2, Math.min(1, k6 * 2), 0.8 + 0.25 * k6 + 0.25 * blip(t, T.seis1 + 0.1), 70);
  const kp = sm(T.preguntados - 0.1, T.preguntados + 0.15, t) * (1 - sm(T.o3 - 0.05, T.o3 + 0.1, t));
  chip(540, 1420, 'COMO EN PREGUNTADOS', ORANGE, kp, 0.95, 60);
  g.restore();
}
// ---- los manuales caen dentro de la ruleta
const BOOKS = [['ivaspe', 'IVASPE', '#1f3a7a', 'MANUAL'], ['andalucia', 'BOMBEROS DE', '#1e6b3a', 'ANDALUCÍA'], ['examenes', 'EXÁMENES', '#8a1c22', 'OFICIALES'], ['legislacion', 'LEGISLACIÓN', '#6b4a2a', 'BOE']];
function book(cx, cy, s, rot, col, l1, l2, a) {
  if (a <= 0.005 || s <= 0.01) return;
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.rotate(rot); g.scale(s, s);
  g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 30; rr(-130, -170, 260, 340, 14); g.fillStyle = col; g.fill(); g.shadowBlur = 0;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-130, -170, 26, 340);
  g.fillStyle = '#F4F0E6'; g.fillRect(118, -160, 10, 320);
  g.strokeStyle = 'rgba(255,214,92,0.8)'; g.lineWidth = 4; rr(-92, -120, 200, 150, 10); g.stroke();
  txt(l1, 8, -50, l1.length > 9 ? 40 : 58, '#FFFFFF', 400, 'center', 'Bebas'); txt(l2, 8, 8, l2.length > 9 ? 38 : 48, '#FFD65C', 400, 'center', 'Bebas');
  helmet(8, 100, 0.55, '#FFD65C', 0.9);
  g.restore();
}
function manuales(t) {
  if (t < T.tienes - 0.2 || t > T.gira + 0.2) return;
  const [wx, wy] = scr(WC);
  const ka = sm(T.manual1 - 0.2, T.manual1 + 0.15, t) * (1 - sm(T.gira - 0.2, T.gira, t));
  chip(540, 1640, 'PREGUNTAS DE CUALQUIER MANUAL', GOLD2, ka, 0.95, 58);
  BOOKS.forEach(([key, l1, col, l2], i) => {
    // sale grande desde abajo, se queda un momento y vuela hasta el centro de la ruleta, donde se mete
    const t0 = T[key] - 0.2, t1 = T[key] + 0.45;
    const u = pr(t, t0, 0.3); if (u <= 0) return;
    const fly = e3(pr(t, t1, 0.4)); if (fly >= 1) return;
    const x0 = 190 + i * 235, y0 = 1400 + (i % 2) * 40;
    const x = mx(x0, wx, fly), y = mx(mx(2100, y0, bk(u)), wy, fly);
    book(x, y, mx(0.92, 0.06, fly), (1 - fly) * (i % 2 ? 0.12 : -0.12) + fly * 3, col, l1, l2, 1 - sm(0.8, 1, fly));
  });
}
// ---- los 6 cascos
const HELM_T = k => T.gira + 0.25 + k * ((T.cascos + 0.05 - T.gira - 0.25) / 5);
function cascos(t) {
  const a = sm(T.gira - 0.2, T.gira + 0.1, t) * (1 - sm(T.y6 + 0.2, T.y6 + 0.5, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const y = 1620, x0 = 540 - 2.5 * 150;
  rr(70, y - 95, 940, 190, 40); g.fillStyle = 'rgba(8,10,14,0.85)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,214,92,0.6)'; g.stroke();
  const [wx, wy] = scr(WC);
  let n = 0;
  for (let k = 0; k < 6; k++) {
    const x = x0 + k * 150; slot(x, y - 10, 0.95);
    const u = pr(t, HELM_T(k) - 0.35, 0.35); if (u <= 0) continue;
    if (u >= 1) n++;
    const xx = mx(wx, x, e3(u)), yy = mx(wy, y - 10, e3(u)) - 220 * Math.sin(Math.PI * u);
    helmet(xx, yy, mx(1.6, 0.95, u) + 0.25 * blip(t, HELM_T(k), 0.08), HCOL[k], 1, u >= 1 ? 0.6 + 0.8 * blip(t, HELM_T(k), 0.12) : 0.3);
  }
  const all = sm(T.cascos, T.cascos + 0.2, t);
  txt(`${n}/6`, 540, y - 120, 70 + 20 * all, all > 0.5 ? GOLD2 : WHITE, 400, 'center', 'Bebas');
  if (all > 0) { g.save(); g.globalAlpha = a * all; rr(70, y - 95, 940, 190, 40); g.lineWidth = 8; g.strokeStyle = GOLD2; g.shadowColor = GOLD2; g.shadowBlur = 40; g.stroke(); g.restore(); }
  g.restore();
}
// ---- la pregunta (piezas de la grabación) → INCORRECTO → la buena → Justificar → página del manual
function pregunta(t) {
  const a = sm(T.y6 - 0.15, T.y6 + 0.1, t) * (1 - sm(T.y7 - 0.3, T.y7 - 0.05, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const W = 940, up = e3(sm(T.pagina - 0.05, T.pagina + 0.45, t));   // al tocar «Justificar», la pregunta sube y se hace pequeña
  const PIECES = [['cabecera', 560], ['enunciado', 790], ['opcion0', 1050], ['opcion1', 1205], ['opcion2', 1370], ['opcion3', 1520]];
  PIECES.forEach(([n, y], i) => {
    const u = pr(t, T.y6 + i * 0.1, 0.45); if (u <= 0) return;
    const side = i % 2 ? 1 : -1, x = 540 + side * 900 * (1 - e3(u));
    const rot = side * 0.25 * (1 - e3(u));
    let yy = mx(y, 600 + (y - 560) * 0.42, up), w = mx(W, W * 0.42, up), xx = mx(x, 300, up);
    let im = IM[n], glow = null, sh = 0;
    if (n === 'opcion1' && t > T.justificadas - 0.1) { glow = 'rgba(255,60,60,0.95)'; sh = 14 * Math.sin(t * 60) * Math.exp(-Math.pow((t - T.justificadas) / 0.15, 2)); }
    if (n === 'opcion0' && t > T.justificadas + 0.55) { im = IM.buena; glow = 'rgba(62,240,138,0.9)'; }
    img(im, xx + sh, yy, w, 1, rot, 1, glow);
  });
  // INCORRECTO
  const ki = pop(t, T.justificadas - 0.08, 0.3) * (1 - sm(T.justificadas + 0.5, T.justificadas + 0.7, t));
  if (ki > 0) img(IM.incorrecto, 540, 930, 380 * ki, Math.min(1, ki * 2), 0, 1, 'rgba(255,60,60,0.8)');
  // «Justificar» que se toca
  const kj = pop(t, T.pagina - 0.45, 0.3) * (1 - sm(T.pagina + 0.25, T.pagina + 0.45, t));
  if (kj > 0) {
    img(IM.justificar, 540, 1700, 420 * (kj - 0.12 * blip(t, T.pagina, 0.06)), Math.min(1, kj * 2), 0, 1, 'rgba(72,214,255,0.8)');
    const r = pr(t, T.pagina, 0.4); if (r > 0 && r < 1) { g.save(); g.globalAlpha = 1 - r; g.beginPath(); g.arc(560, 1700, 30 + 160 * r, 0, 7); g.lineWidth = 8; g.strokeStyle = CYAN2; g.stroke(); g.restore(); }
  }
  // la justificación con la página del manual
  const kp = e3(pr(t, T.pagina + 0.15, 0.4));
  if (kp > 0) {
    g.save(); g.translate(mx(1400, 690, kp), 1180);
    g.shadowColor = 'rgba(72,214,255,0.6)'; g.shadowBlur = 40; rr(-330, -430, 660, 860, 36); g.fillStyle = 'rgba(14,15,19,0.97)'; g.fill(); g.shadowBlur = 0;
    g.lineWidth = 4; g.strokeStyle = CYAN2; g.stroke();
    txt('✦ JUSTIFICACIÓN', -280, -350, 54, CYAN2, 400, 'left', 'Bebas');
    for (let q = 0; q < 7; q++) { g.fillStyle = 'rgba(255,255,255,0.22)'; rr(-280, -280 + q * 44, 560 - (q % 3) * 90, 18, 9); g.fill(); }
    // el manual abierto con su página marcada
    const pk = e3(pr(t, T.manual2 - 0.2, 0.4));
    g.save(); g.translate(0, 140); g.scale(0.85 + 0.15 * pk, 0.85 + 0.15 * pk);
    g.fillStyle = '#F4F0E6'; rr(-240, -110, 230, 220, 10); g.fill(); rr(10, -110, 230, 220, 10); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let q = 0; q < 7; q++) { g.fillRect(-215, -80 + q * 26, 180 - (q % 2) * 40, 8); g.fillRect(35, -80 + q * 26, 180 - (q % 3) * 30, 8); }
    g.fillStyle = 'rgba(255,214,92,0.65)'; g.fillRect(30, -28, 190, 14);
    g.restore();
    chip(0, 330, 'PÁGINA DEL MANUAL', GOLD2, pk, 0.85 + 0.15 * pk, 54);
    g.restore();
    img(IM.fuente, 690, 1700, 700, sm(T.manual2, T.manual2 + 0.3, t));
  }
  const kl = sm(T.aprendas - 0.1, T.aprendas + 0.2, t);
  chip(540, 470 + 60, 'APRENDES DE CADA RESPUESTA', GREEN2, kl * (1 - sm(T.y7 - 0.4, T.y7 - 0.1, t)), 0.9, 52);
  g.restore();
}
// ---- el precio
function precio(t) {
  const a = sm(T.todo - 0.15, T.todo + 0.1, t) * (1 - sm(T.marca - 0.3, T.marca - 0.05, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  bigText([['TODO ESTO POR SOLO', 92, WHITE]], 760, sm(T.todo - 0.1, T.todo + 0.15, t));
  const u = pr(t, T.precio - 0.2, 0.55);
  if (u > 0) {
    const y = mx(-300, 1180, Math.min(1, e3(u) * 1.0)) - 90 * Math.abs(Math.sin(Math.PI * 2.2 * sm(0.55, 1, u))) * (1 - sm(0.6, 1, u));
    const sw = 0.12 * Math.sin(t * 3.2) * (1 - sm(1.2, 3, t - T.precio));
    g.save(); g.translate(540, y); g.rotate(sw);
    g.strokeStyle = 'rgba(255,214,92,0.8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -420); g.lineTo(0, -230); g.stroke();
    g.shadowColor = 'rgba(255,90,40,0.8)'; g.shadowBlur = 60;
    g.beginPath(); g.moveTo(-360, -170); g.lineTo(-60, -230); g.lineTo(60, -230); g.lineTo(360, -170); g.lineTo(360, 230); g.lineTo(-360, 230); g.closePath();
    const gr = g.createLinearGradient(0, -230, 0, 230); gr.addColorStop(0, '#FF7A1A'); gr.addColorStop(1, '#D72D30'); g.fillStyle = gr; g.fill(); g.shadowBlur = 0;
    g.beginPath(); g.arc(0, -180, 22, 0, 7); g.fillStyle = '#0d0e11'; g.fill();
    txt('11,90 €', 0, 90, 230, '#FFFFFF', 400, 'center', 'Bebas');
    txt('AL MES', 0, 190, 80, '#FFE7A0', 400, 'center', 'Bebas');
    g.restore();
    // chispas doradas al caer
    const ub = t - (T.precio + 0.15);
    if (ub > 0 && ub < 1.2) for (let i = 0; i < 40; i++) { const ang = -Math.PI * rnd(i * 2.3), sp = 500 + rnd(i * 4.1) * 900, x = 540 + Math.cos(ang) * sp * ub, yy = 1400 + Math.sin(ang) * sp * ub + 900 * ub * ub; g.globalAlpha = a * (1 - ub / 1.2); g.fillStyle = '#FFE7A0'; g.beginPath(); g.arc(x, yy, 5, 0, 7); g.fill(); }
  }
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2);
  const tag = curShot(t).tag;
  confetti(t);
  bigText([['¿Y SI ESTUDIAR', 120, WHITE], ['FUERA UN JUEGO?', 150, GOLD2]], 1520, sm(T.divertido - 0.15, T.divertido + 0.15, t) * (1 - sm(T.con - 0.3, T.con - 0.05, t)), 0.85 + 0.15 * bk(pr(t, T.divertido - 0.15, 0.4)));
  // el botón de la app que se toca y el tema que sale
  const kb = pop(t, T.con - 0.05, 0.3) * (1 - sm(T.dinamica - 0.2, T.dinamica, t));
  if (kb > 0) {
    img(IM.boton, 540, 1580, 620 * (kb - 0.1 * blip(t, T.ruleta, 0.06)), Math.min(1, kb * 2), 0, 1, 'rgba(255,60,40,0.9)');
    const r = pr(t, T.ruleta, 0.45); if (r > 0 && r < 1) { g.save(); g.globalAlpha = 1 - r; g.beginPath(); g.arc(560, 1580, 30 + 220 * r, 0, 7); g.lineWidth = 10; g.strokeStyle = '#FFFFFF'; g.stroke(); g.restore(); }
  }
  const kt = pop(t, T.estudiar - 0.05, 0.3) * (1 - sm(T.puedes - 0.25, T.puedes - 0.05, t));
  if (kt > 0) { chip(540, 1480, 'TEMA SELECCIONADO', ORANGE, Math.min(1, kt * 2), 0.9, 54); img(IM.tema, 540, 1610, 640 * kt, Math.min(1, kt * 2), 0, 1, 'rgba(255,90,40,0.7)'); }
  const kd = sm(T.dinamica - 0.15, T.dinamica + 0.1, t) * (1 - sm(T.estudiar - 0.15, T.estudiar, t));
  chip(540, 1580, 'MÁS DINÁMICA · MÁS ACTIVA', CYAN2, kd, 1.0, 62);
  modos(t);
  manuales(t);
  cascos(t);
  pregunta(t);
  precio(t);
  closing(t);
  // los 6 cascos alrededor de la placa
  const kc = sm(T.marca - 0.05, T.marca + 0.4, t);
  if (kc > 0) for (let k = 0; k < 6; k++) { const x = 165 + k * 150, y = 690 - 40 * Math.sin(Math.PI * (k + 0.5) / 6) + 8 * Math.sin(t * 3 + k); helmet(x, y, 1.05 * pop(t, T.marca + k * 0.08, 0.35), HCOL[k], kc, 0.6); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma
function subframes(t) {
  const s = curShot(t);
  if (Math.abs(t - s.t0) < 1 / 50) return 1;
  const a = camAt(Math.max(s.t0, t - 1 / 240)), b = camAt(t + 1 / 240);
  const ang2 = a.q.angleTo(b.q), mv = a.p.distanceTo(b.p) / Math.max(0.5, (a.focus + b.focus) / 2);
  const wsp = wheelSpeed(t) / 60 * 1.2;
  return Math.max(1, Math.min(4, Math.ceil(Math.max((ang2 + mv) * H2 / (a.fov * Math.PI / 180) / 22, wsp * 3))));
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
  finMat.uniforms.uFlash.value = Math.max(Math.exp(-Math.pow((t - 0.14) / 0.06, 2)) * 0.55, blip(t, T.ruleta, 0.07) * 0.25, blip(t, T.cascos + 0.1, 0.08) * 0.3, blip(t, T.precio + 0.15, 0.07) * 0.3, blip(t, T.marca, 0.08) * 0.3);
  finMat.uniforms.uFlashCol.value.setRGB(1, 0.8, 0.45);
  const dimOf = tag => tag === 'modos' ? 0.45 : tag === 'pregunta' ? 0.32 : tag === 'precio' ? 0.55 : tag === 'marca' ? 0.5 : 1;
  const prev = SH[Math.max(0, SH.indexOf(s0) - 1)];
  finMat.uniforms.uDim.value = mx(dimOf(prev.tag), dimOf(s0.tag), sm(s0.t0 - 0.05, s0.t0 + 0.25, t)) * (1 - sm(T.end - 0.3, T.end, t));
  finMat.uniforms.uCA.value = 0.0025 + 0.002 * (N > 2 ? 1 : 0);
  renderer.setRenderTarget(null); renderer.render(finScene, quadCam);
  await overlay(t);
};
window.__cam = t => { const P = camAt(t); return [P.p.x, P.p.y, P.p.z].map(v => +v.toFixed(2)).concat([+P.fov.toFixed(1)]); };
window.__T = () => T;
window.renderCover = () => window.renderAt(window.COVER_T ?? 2.6);

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    NOISE = noiseTex(); mats();
    setupTimes(); setupSpin();
    await buildWorld(); await loadImages();
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'ruleta: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
