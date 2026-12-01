// «10 normas que caen en el examen de bombero» (idea de Adrián, Notion «MIÉRCOLES 2», vídeo 2). De día, en un parque de
// bomberos: la voz solo dice cada norma y cada código, enorme, se enciende sobre su objeto real (la autoescala que gira y
// sube a la vez y luego por pasos, el hidrante bajo tierra, el de columna, la máscara de filtros, la bota, el racor, el
// depósito de agua, los guantes aislantes y la lanza). Cierre: las diez en lista, «guárdalo» y la placa de Élite Bomberos.
// Todo depende solo de t. Las utilidades (render, bomberos, personas, camión) vienen de bomberados_extraccion.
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
scene.background = new THREE.Color(0x05070a);
scene.fog = new THREE.FogExp2(0x05070a, 0.016);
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
uniform vec3 uOrigin, uExtent, uDir, uWind; uniform float uFloor;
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
    p += uWind * age;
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
      uSX: { value: 1 }, uWind: { value: o.wind || V(0, 0, 0) }, uFloor: { value: o.floor ?? -1e9 }, uOrigin: { value: V(0, 0, 0) }, uExtent: { value: o.extent ? C(o.extent) : V(0.1, 0.1, 0.1) }, uDir: { value: V(1, 0, 0) },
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




// ------------------------------------------------------------------ autobomba, edificio, manguera (de acoplamiento.js)
const HOSE_R = 0.07;
function boxTex(w, h, draw) { const t = canvasTex(w, h, draw, { aniso: 4 }); return t; }
function makeTruck() {
  const g = new THREE.Group();                         // eje local: +X hacia delante, +Z a la derecha; ruedas en y = 0
  const red = M.paint, dark = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.35, 2.1), dark); frame.position.set(-0.2, 0.75, 0); g.add(frame);
  const wheelG = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 32), rimG = new THREE.CylinderGeometry(0.3, 0.3, 0.4, 24);
  for (const x of [2.55, -1.6, -2.85]) for (const z of [-1.05, 1.05]) {
    const w = new THREE.Mesh(wheelG, M.rubber); w.rotation.x = Math.PI / 2; w.position.set(x, 0.52, z); g.add(w);
    const r = new THREE.Mesh(rimG, M.chrome); r.rotation.x = Math.PI / 2; r.position.set(x, 0.52, z); g.add(r);
  }
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.75, 2.15, 2.5, 4, 0.18), red); cab.position.set(3.15, 1.95, 0); cab.castShadow = true; g.add(cab);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0f16, roughness: 0.05, metalness: 0.6, clearcoat: 1 });
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), glass); ws.rotation.y = Math.PI / 2; ws.position.set(4.035, 2.45, 0); g.add(ws);
  for (const z of [-1.255, 1.255]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), glass); sw.position.set(3.2, 2.45, z); if (z < 0) sw.rotation.y = Math.PI; g.add(sw); }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, 2.5), M.chrome); bumper.position.set(4.05, 0.85, 0); g.add(bumper);
  for (const z of [-0.85, 0.85]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.material.color.setScalar(2.2); hl.rotation.y = Math.PI / 2; hl.position.set(4.04, 1.25, z); g.add(hl); }
  // caja con persianas de aluminio, banda reflectante y «BOMBEROS»
  const side = boxTex(1600, 512, (x) => {
    x.fillStyle = '#a90f17'; x.fillRect(0, 0, 1600, 512);
    for (let i = 0; i < 3; i++) {            // persianas
      const X = 40 + i * 520; x.fillStyle = '#b9bec6'; x.fillRect(X, 40, 480, 330);
      for (let y = 46; y < 370; y += 14) { x.fillStyle = 'rgba(70,75,85,0.55)'; x.fillRect(X, y, 480, 3); }
      x.fillStyle = '#8b9099'; x.fillRect(X + 200, 330, 80, 22);
    }
    for (let i = 0; i < 40; i++) { x.fillStyle = i % 2 ? '#f2c21a' : '#d61f26'; x.beginPath(); x.moveTo(i * 44, 470); x.lineTo(i * 44 + 30, 400); x.lineTo(i * 44 + 52, 400); x.lineTo(i * 44 + 22, 470); x.fill(); }
    x.fillStyle = '#f2c21a'; x.fillRect(0, 392, 1600, 8); x.fillRect(0, 470, 1600, 8);
  });
  const sideMat = new THREE.MeshPhysicalMaterial({ map: side, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(6.0, 2.1, 2.5, 3, 0.08), [red, red, red, red, sideMat, sideMat]);
  body.position.set(-0.85, 2.0, 0); body.castShadow = true; g.add(body);
  const word = boxTex(1024, 160, (x) => { x.fillStyle = '#ffffff'; x.font = '400 140px Bebas'; x.textAlign = 'center'; x.fillText('BOMBEROS', 512, 132); });
  for (const z of [-1.26, 1.26]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.25), new THREE.MeshBasicMaterial({ map: word, transparent: true })); w.position.set(3.15, 1.35, z * 1.0); if (z < 0) w.rotation.y = Math.PI; g.add(w); }
  // escalera en el techo
  for (const z of [-0.45, 0.45]) { const r = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 0.08), M.chrome); r.position.set(-0.9, 3.2, z); g.add(r); }
  for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.9), M.chrome); r.position.set(-3.5 + i * 0.4, 3.2, 0); g.add(r); }
  // puente de luces azules (parpadean)
  const lbar = [];
  for (const z of [-0.8, 0.8]) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.35, 0.16, 0.7, 2, 0.05), new THREE.MeshBasicMaterial({ color: 0x2a6bff }));
    m.position.set(3.4, 3.1, z * 0.75); g.add(m); lbar.push(m);
  }
  const pl = new THREE.PointLight(0x2f6bff, 0, 0, 2); pl.position.set(3.4, 3.6, 0); g.add(pl);
  // cuadro de la bomba (atrás) con manómetros
  const panel = boxTex(512, 512, (x) => {
    x.fillStyle = '#9aa0a8'; x.fillRect(0, 0, 512, 512);
    for (const [cx, cy, r] of [[90, 90, 42], [200, 90, 42], [310, 90, 42], [420, 90, 42], [140, 230, 34], [256, 230, 34], [372, 230, 34]]) {
      x.fillStyle = '#f4f4f0'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#2b2d33'; x.stroke();
      x.strokeStyle = '#d33'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + r * 0.7, cy - r * 0.4); x.stroke();
    }
    for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#d61f26' : '#2b6cd6'; x.fillRect(60 + i * 70, 330, 40, 120); x.fillStyle = '#c9ccd2'; x.fillRect(66 + i * 70, 300, 28, 30); }
  });
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), new THREE.MeshStandardMaterial({ map: panel, roughness: 0.5, metalness: 0.4 }));
  pp.rotation.y = -Math.PI / 2; pp.position.set(-3.86, 1.85, 0); g.add(pp);
  // racores (salidas a los lados)
  const rac = new THREE.CylinderGeometry(0.09, 0.09, 0.22, 20);
  for (const [x, z] of [[-3.3, -1.3], [-3.3, 1.3], [1.8, -1.3], [1.8, 1.3]]) { const r = new THREE.Mesh(rac, M.chrome); r.rotation.x = Math.PI / 2; r.position.set(x, 0.95, z); g.add(r); }
  g.userData = { lbar, pl };
  return g;
}
function windowsTex(cols, rows, lit, mark) {   // fachada con ventanas (algunas encendidas)
  return canvasTex(cols * 64, rows * 64, (x) => {
    x.fillStyle = '#1a1c22'; x.fillRect(0, 0, cols * 64, rows * 64);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const on = rnd(r * 31.7 + c * 7.3 + lit) < 0.33;
      x.fillStyle = on ? `rgba(255,${190 + Math.round(rnd(r + c) * 40)},120,0.9)` : '#0b0d12';
      x.fillRect(c * 64 + 12, (rows - 1 - r) * 64 + 14, 40, 36);
      if (mark && mark(r, c)) { x.fillStyle = '#ff8a2a'; x.fillRect(c * 64 + 12, (rows - 1 - r) * 64 + 14, 40, 36); }
    }
  }, { aniso: 4 });
}
function building(w, h, d, cols, rows, seed, mark) {
  const tex = windowsTex(cols, rows, seed, mark);
  const em = windowsTex(cols, rows, seed, mark);
  const front = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.8 });
  const plain = new THREE.MeshStandardMaterial({ color: 0x1b1d23, roughness: 0.85 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [plain, plain, plain, plain, front, plain]);
  m.position.y = h / 2; return m;
}
function hoseMesh(pts, r = HOSE_R, color = 0xe9e3d3) {   // manguera + capa de «agua que corre» (luz que avanza por dentro)
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const geo = new THREE.TubeGeometry(curve, Math.max(40, Math.round(curve.getLength() * 8)), r, 12, false);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.65 })); mesh.castShadow = true;
  const fu = { uTime: { value: 0 }, uSpeed: { value: 1 }, uDash: { value: curve.getLength() / 1.1 }, uHead: { value: 0 }, uI: { value: 0 } };
  const flow = new THREE.Mesh(new THREE.TubeGeometry(curve, geo.parameters.tubularSegments, r * 1.3, 12, false), new THREE.ShaderMaterial({
    uniforms: fu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uSpeed, uDash, uHead, uI; varying float vU;
      void main(){ float s = fract(vU * uDash - uTime * uSpeed); float a = 0.3 + 0.7 * smoothstep(0.0, 0.2, s) * smoothstep(0.75, 0.35, s);
        a *= smoothstep(uHead, uHead - 0.015, vU) * uI * 0.75; if (a < 0.01) discard; gl_FragColor = vec4(vec3(0.26, 0.66, 1.5) * a, a); }` }));
  flow.renderOrder = 8;
  const idx = geo.index.count;
  return { mesh, flow, fu, idx, curve, len: curve.getLength(), grow(k) { const n = Math.max(0, Math.floor(idx * cl(k) / 6) * 6); geo.setDrawRange(0, n); mesh.visible = n > 0; } };
}
function waterJet(n, o) {
  return new Parts(n, { jet: true, life: o.life || 1.6, v0: o.v0, drag: o.drag || 0.35, size: o.size || 0.08, grow: o.grow ?? 0.25, spreadA: o.spreadA || 0.05,
    spreadB: o.spreadB || 0.08, grav: o.grav ?? 4.9, opacity: o.opacity || 0.55, edge: 1.0, seed: o.seed, order: 14,
    c: [[1.3, 1.5, 1.8], [1.0, 1.2, 1.5], [0.7, 0.85, 1.05], [0.5, 0.6, 0.75]], floor: 0.02 });
}

// ------------------------------------------------------------------ el bombero (de botella.js)
let bottle, airU, glassU, reg;
const BOT = { r: 0.085, len: 0.36 }, BOT_C = V(0, 1.2, 0.27), MAXB = 230, RESB = 60;
const AIR_V = `varying vec3 vP; varying vec3 vN;
void main(){ vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const AIR_F = `uniform sampler2D uTex; uniform float uTime, uLevel, uRes, uResA, uI, uRed, uHalf, uUse;
varying vec3 vP; varying vec3 vN;
void main(){
  float y = (vP.y + uHalf) / (2.0 * uHalf);
  if (y > uLevel) discard;
  float a = atan(vP.z, vP.x);
  float n = texture2D(uTex, vec2(a * 0.32 + uTime * 0.07, y * 1.3 - uTime * 0.22)).r;
  float n2 = texture2D(uTex, vec2(a * 0.6 - uTime * 0.11, y * 2.6 + uTime * 0.09)).r;
  float sw = 0.45 + 0.75 * (n * 0.6 + n2 * 0.4);
  float top = smoothstep(uLevel + 0.001, uLevel - 0.05, y);
  vec3 blue = vec3(0.22, 0.72, 1.6) * sw;
  vec3 red = vec3(1.7, 0.16, 0.07) * sw;
  float inRes = 1.0 - smoothstep(uRes - 0.004, uRes + 0.004, y);
  vec3 col = mix(blue * (1.0 + 0.9 * uUse * (1.0 - inRes)), red, inRes * uResA);
  col = mix(col, red, uRed);
  col += vec3(2.2, 0.6, 0.35) * smoothstep(0.014, 0.0, abs(y - uRes)) * uResA;
  float rim = pow(1.0 - abs(normalize(vN).z), 1.4);
  gl_FragColor = vec4(col * uI * (0.35 + 0.9 * rim) * top, 1.0);
}`;
const GLASS_F = `uniform float uI; uniform vec3 uCol; varying vec3 vP; varying vec3 vN;
void main(){ float f = pow(1.0 - abs(normalize(vN).z), 2.6); gl_FragColor = vec4(uCol * (0.05 + 1.25 * f) * uI, 1.0); }`;
const addMat = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: AIR_V, fragmentShader: fs, transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });

function makeFirefighter() {
  const G = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: 0x1a2130, roughness: 0.84 });
  const jacket = new THREE.MeshStandardMaterial({ color: 0x232c3e, roughness: 0.78 });
  const tape = new THREE.MeshStandardMaterial({ color: 0xe0d96f, roughness: 0.35, metalness: 0.15, emissive: 0x6b6624, emissiveIntensity: 1.0 });
  const tapeS = new THREE.MeshStandardMaterial({ color: 0xd0d4da, roughness: 0.22, metalness: 0.6, emissive: 0x3a3c42, emissiveIntensity: 1.0 });
  const helm = new THREE.MeshPhysicalMaterial({ color: 0xe8be2c, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, parent = G) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m;
  };
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(0.135, 0.13, 0.31, 3, 0.045), M.black, 0.11 * s, 0.065, -0.035);
    add(new THREE.CapsuleGeometry(0.087, 0.58, 6, 16), navy, 0.11 * s, 0.53, 0.0);
    add(new THREE.CylinderGeometry(0.091, 0.091, 0.032, 22, 1, true), tapeS, 0.11 * s, 0.3, 0);
    add(new THREE.CylinderGeometry(0.091, 0.091, 0.032, 22, 1, true), tape, 0.11 * s, 0.35, 0);
  }
  add(new RoundedBoxGeometry(0.52, 0.22, 0.33, 3, 0.07), jacket, 0, 0.9, 0);              // faldón del chaquetón
  add(new RoundedBoxGeometry(0.5, 0.64, 0.31, 4, 0.11), jacket, 0, 1.22, 0);              // torso
  for (const [y, m] of [[0.94, tape], [0.985, tapeS], [1.37, tape]]) add(new RoundedBoxGeometry(0.515, 0.036, 0.325, 2, 0.016), m, 0, y, 0);
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.1, 16, 12), jacket, 0.26 * s, 1.47, 0);                 // hombro
    add(new THREE.CapsuleGeometry(0.069, 0.25, 6, 12), jacket, 0.3 * s, 1.3, -0.02, 0.22, 0, 0.13 * s);
    add(new THREE.CapsuleGeometry(0.063, 0.23, 6, 12), jacket, 0.33 * s, 1.04, -0.13, 0.95, 0, 0.05 * s);
    add(new THREE.CylinderGeometry(0.067, 0.067, 0.03, 16, 1, true), tape, 0.335 * s, 0.99, -0.17, 0.95, 0, 0.05 * s);
    add(new THREE.SphereGeometry(0.062, 14, 10), M.black, 0.34 * s, 0.95, -0.25);        // guante
  }
  add(new THREE.CylinderGeometry(0.078, 0.095, 0.13, 18), M.rubber, 0, 1.57, 0);           // cuello (verdugo)
  add(new THREE.SphereGeometry(0.128, 22, 16), M.rubber, 0, 1.67, 0.005);                  // capucha
  add(new THREE.SphereGeometry(0.158, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2), helm, 0, 1.7, 0.012, 0, 0, 0, 1, 1.05, 1.13);   // casco
  add(new THREE.TorusGeometry(0.152, 0.011, 8, 40), helm, 0, 1.7, 0.012, Math.PI / 2, 0, 0, 1, 1.13, 1);
  add(new RoundedBoxGeometry(0.032, 0.05, 0.32, 2, 0.012), helm, 0, 1.86, 0.012);           // cresta
  add(new THREE.CylinderGeometry(0.16, 0.175, 0.13, 22, 1, true, Math.PI * 0.18, Math.PI * 0.64), M.rubber, 0, 1.61, 0.03, 0, -Math.PI / 2, 0);   // cubrenucas
  add(new THREE.SphereGeometry(0.1, 20, 14), M.rubber, 0, 1.62, -0.1, 0, 0, 0, 1.06, 1.25, 0.82);   // máscara
  add(new THREE.SphereGeometry(0.093, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x0a0c10, roughness: 0.04, metalness: 0.3, clearcoat: 1 }), 0, 1.655, -0.135, 0, 0, 0, 1.0, 1.05, 0.6);
  reg = add(new THREE.CylinderGeometry(0.036, 0.042, 0.075, 18), M.black, 0, 1.55, -0.195, Math.PI / 2, 0, 0);   // regulador
  add(new THREE.TorusGeometry(0.04, 0.007, 8, 20), M.chrome, 0, 1.55, -0.23);
  // espaldera, atalajes, cinturón
  add(new RoundedBoxGeometry(0.31, 0.64, 0.05, 3, 0.02), M.black, 0, 1.2, 0.175);
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(0.065, 0.06, 0.4, 2, 0.02), M.black, 0.16 * s, 1.5, 0.0);   // por encima del hombro
    add(new RoundedBoxGeometry(0.065, 0.5, 0.03, 2, 0.012), M.black, 0.15 * s, 1.27, -0.165);   // por delante
  }
  add(new RoundedBoxGeometry(0.54, 0.065, 0.35, 2, 0.02), M.black, 0, 0.93, 0.0);
  // la botella (de «cristal»: se ve el aire de dentro)
  bottle = new THREE.Group(); bottle.position.copy(BOT_C); G.add(bottle);
  glassU = { uI: { value: 1 }, uCol: { value: new THREE.Color(0.55, 0.82, 1.0) } };
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(BOT.r, BOT.len, 10, 40), addMat(glassU, GLASS_F)); shell.renderOrder = 14; bottle.add(shell);
  const back = new THREE.Mesh(new THREE.CapsuleGeometry(BOT.r * 0.995, BOT.len, 10, 40), new THREE.MeshStandardMaterial({ color: 0x0e1218, roughness: 0.3, metalness: 0.4, side: THREE.BackSide }));
  bottle.add(back);
  airU = { uTex: { value: NOISE }, uTime: { value: 0 }, uLevel: { value: 1 }, uRes: { value: RESB / MAXB }, uResA: { value: 0 }, uI: { value: 1 }, uRed: { value: 0 },
    uHalf: { value: BOT.len / 2 + BOT.r * 0.86 }, uUse: { value: 0 } };
  const air = new THREE.Mesh(new THREE.CapsuleGeometry(BOT.r * 0.86, BOT.len, 10, 40), addMat(airU, AIR_F)); air.renderOrder = 13; bottle.add(air);
  const hb = -(BOT.len / 2 + BOT.r);
  add(new THREE.CylinderGeometry(0.03, 0.034, 0.06, 18), M.chrome, 0, hb - 0.02, 0, 0, 0, 0, 1, 1, 1, bottle);   // grifo
  add(new THREE.TorusGeometry(0.032, 0.008, 8, 20), M.black, 0, hb - 0.05, 0.0, Math.PI / 2, 0, 0, 1, 1, 1, bottle);
  for (const y of [0.16, -0.16]) add(new THREE.TorusGeometry(BOT.r + 0.004, 0.006, 6, 40), M.black, 0, y, 0, Math.PI / 2, 0, 0, 1, 1, 1, bottle);   // abrazaderas
  // latiguillo del manómetro: del grifo, por la cintura, al hombro izquierdo (por delante)
  const hp = [V(0, 0.9, 0.27), V(-0.18, 0.92, 0.2), V(-0.27, 1.05, 0.05), V(-0.24, 1.3, -0.12), V(-0.2, 1.38, -0.19)];
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 40, 0.011, 8), M.rubber, 0, 0, 0);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.022, 20), M.chrome, -0.2, 1.39, -0.205, Math.PI / 2, 0, 0);
  return G;
}







// ------------------------------------------------------------------ el bombero y su ERA (coordenadas del bombero: mira hacia −Z, izquierda = −X)
const BC = V(0, 1.2, 0.29);                                  // centro de la botella (grifo abajo)
const VALVE = V(0, 0.895, 0.29), WHEEL = V(0.052, 0.895, 0.29), REDC = V(0, 0.835, 0.229);
const GAUGE = V(-0.155, 1.258, -0.226), WHISTLE = V(-0.155, 1.352, -0.212), LDVP = V(0, 1.545, -0.24), BGP = V(0.155, 1.285, -0.214);
// atalaje (cinta) de cada hombro: de la placa, por encima del hombro, al pecho (centro de la cinta, plano x = cte)
const STRAP_YZ = [[1.3, 0.2], [1.47, 0.196], [1.545, 0.13], [1.562, 0.02], [1.548, -0.08], [1.512, -0.137], [1.44, -0.173], [1.3, -0.183], [1.15, -0.183], [1.02, -0.18]];
const STRAP_T = 0.016;                                         // media cinta (grosor)
function offStrap(y, z, d) {         // punto de la cinta desplazado hacia fuera del cuerpo (lejos del eje del torso)
  const cy = cl(y, 1.0, 1.42), dy = y - cy, dz = z, L = Math.hypot(dy, dz) || 1;
  return [y + dy / L * d, z + dz / L * d];
}
function hosePts(s, end) {
  const pts = [[0.045 * s, 0.835, 0.229], [0.11 * s, 0.858, 0.222], [0.164 * s, 0.95, 0.214], [0.166 * s, 1.2, 0.212], [0.164 * s, 1.4, 0.214]];
  for (const [y, z] of STRAP_YZ.slice(1, 6)) { const [yy, zz] = offStrap(y, z, STRAP_T + 0.011); pts.push([0.155 * s, yy, zz]); }
  return pts.concat(end);
}
const ALTA_PTS = hosePts(-1, [[-0.155, 1.44, -0.206], [-0.155, 1.385, -0.21], [-0.155, 1.29, -0.214]]);
const MEDIA_PTS = hosePts(1, [[0.152, 1.462, -0.212], [0.125, 1.42, -0.232], [0.075, 1.43, -0.252], [0.04, 1.47, -0.256], [0.024, 1.505, -0.243]]);
const SHL = s => V(0.272 * s, 1.43, -0.008);                // hombro (s = −1 izquierdo, 1 derecho)
const AL1 = 0.3, AL2 = 0.285;
const REST_H = s => V(0.335 * s, 0.985, -0.17), REST_E = s => V(0.33 * s, 1.18, 0.07);
const FLOW_V = 'varying float vU; varying vec3 vN; void main(){ vU = uv.x; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FLOW_F = `uniform float uTime, uHead, uI, uRed, uRedHead; uniform vec3 uCol; varying float vU; varying vec3 vN;
void main(){
  float rim = 0.45 + 0.55 * pow(1.0 - abs(normalize(vN).z), 1.4);
  float s = fract(vU * 7.0 - uTime * 1.9);
  float dash = 0.5 + 0.5 * smoothstep(0.0, 0.3, s) * smoothstep(0.85, 0.45, s);
  float front = smoothstep(uHead + 0.003, uHead - 0.05, vU);
  float head = exp(-pow((vU - uHead) / 0.035, 2.0)) * step(0.002, uHead) * step(uHead, 0.998);
  vec3 c = uCol * (dash * front + 2.2 * head) * uI;
  float fr = smoothstep(uRedHead + 0.003, uRedHead - 0.06, vU) * uRed, rh = exp(-pow((vU - uRedHead) / 0.04, 2.0)) * uRed;
  c += vec3(2.6, 0.16, 0.07) * (fr * 0.9 + rh * 3.0);
  c *= rim;
  if (max(c.r, max(c.g, c.b)) < 0.004) discard;
  gl_FragColor = vec4(c, 1.0);
}`;
const XR_V = `varying vec3 vP; varying vec3 vN; varying float vWY;
void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.0); vWY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`;
const XAIR_F = `uniform sampler2D uTex; uniform float uTime, uI, uScan, uPress, uRed; varying vec3 vP; varying vec3 vN; varying float vWY;
void main(){
  if (vWY < uScan) discard;
  float a = atan(vP.z, vP.x), y = vP.y;
  float n = texture2D(uTex, vec2(a * 0.32 + uTime * 0.09, y * 2.4 - uTime * 0.28)).r;
  float n2 = texture2D(uTex, vec2(a * 0.6 - uTime * 0.13, y * 4.8 + uTime * 0.11)).r;
  float sw = 0.4 + 0.8 * (n * 0.6 + n2 * 0.4);
  vec3 col = mix(vec3(0.2, 0.7, 1.7), vec3(1.9, 0.18, 0.08), uRed) * sw * (0.8 + 0.6 * uPress);
  float rim = pow(1.0 - abs(normalize(vN).z), 1.3);
  float line = exp(-pow((vWY - uScan) / 0.006, 2.0));
  gl_FragColor = vec4(col * uI * (0.3 + 0.95 * rim) + vec3(0.7, 1.5, 2.4) * line * 2.0, 1.0);
}`;
const XGLASS_F = `uniform float uI, uScan; uniform vec3 uCol; varying vec3 vP; varying vec3 vN; varying float vWY;
void main(){ if (vWY < uScan) discard; float f = pow(1.0 - abs(normalize(vN).z), 2.4); float line = exp(-pow((vWY - uScan) / 0.005, 2.0));
  gl_FragColor = vec4(uCol * (0.04 + 1.2 * f) * uI + vec3(0.8, 1.6, 2.6) * line * 2.5, 1.0); }`;
const LUNG_F = `uniform float uI; uniform vec3 uCol; varying vec3 vN;
void main(){ float f = pow(1.0 - abs(normalize(vN).z), 1.8); gl_FragColor = vec4(uCol * (0.12 + 1.3 * f) * uI, 1.0); }`;
const addSh = (u, vs, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false,
  depthTest: o.depthTest ?? true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });

function between(m, a, b) {               // cilindro de 1 m (eje Y) estirado de a a b
  const d = b.clone().sub(a), L = d.length();
  m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, Math.max(1e-4, L), 1);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(Math.max(1e-6, L)));
}
function ik2(S, W, hint, L1 = AL1, L2 = AL2) {   // codo de un brazo de dos tramos (hombro S, muñeca W, el codo hacia «hint»)
  const d = W.clone().sub(S); let len = d.length(); const dn = d.clone().divideScalar(len);
  len = Math.min(len, L1 + L2 - 1e-3);
  const a = (L1 * L1 - L2 * L2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const hv = hint.clone().sub(S); hv.sub(dn.clone().multiplyScalar(hv.dot(dn))); hv.normalize();
  return { E: S.clone().add(dn.clone().multiplyScalar(a)).add(hv.multiplyScalar(h)), W: S.clone().add(dn.multiplyScalar(len)) };
}
function bottleTex() {
  return canvasTex(1024, 512, (x) => {
    x.fillStyle = '#E8B314'; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${rnd(i) < 0.5 ? '255,235,170' : '120,80,0'},0.05)`; x.fillRect(rnd(i * 3.3) * 1024, rnd(i * 7.1) * 512, 3, 2); }
    for (const X of [130, 642]) {                        // dos etiquetas pequeñas (una por cada lado)
      rrect(x, X, 190, 250, 150, 10); x.fillStyle = '#F4F1E8'; x.fill();
      x.fillStyle = '#B5121B'; x.fillRect(X, 285, 250, 42);
      x.fillStyle = '#1b1b1b'; x.font = '400 40px Bebas'; x.textAlign = 'center'; x.fillText('AIRE COMPRIMIDO', X + 125, 250);
      x.fillStyle = '#FFFFFF'; x.font = '400 36px Bebas'; x.fillText('300 BAR', X + 125, 318);
    }
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, 0, 1024, 26); x.fillRect(0, 486, 1024, 26);
  }, { aniso: 4 });
}
function gaugeTex() {
  return canvasTex(256, 256, (x) => {
    x.fillStyle = '#ECEDE6'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
    const A = b => (-225 + b / 300 * 270) * Math.PI / 180;      // 0 bar abajo a la izquierda, 300 abajo a la derecha
    x.strokeStyle = '#D21E1E'; x.lineWidth = 16; x.beginPath(); x.arc(128, 128, 98, A(0), A(55)); x.stroke();
    x.strokeStyle = '#18A35A'; x.lineWidth = 16; x.beginPath(); x.arc(128, 128, 98, A(250), A(300)); x.stroke();
    for (let b = 0; b <= 300; b += 10) { const a = A(b), r0 = b % 50 ? 104 : 92; x.strokeStyle = '#111'; x.lineWidth = b % 50 ? 2 : 4;
      x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); x.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116); x.stroke(); }
    x.fillStyle = '#111'; x.font = '400 34px Bebas'; x.textAlign = 'center';
    for (const b of [0, 100, 200, 300]) { const a = A(b); x.fillText(String(b), 128 + Math.cos(a) * 70, 140 + Math.sin(a) * 70); }
    x.font = '400 26px Bebas'; x.fillText('BAR', 128, 196);
  }, { aniso: 4 });
}
let FABRIC = null;
function fabricNormal() {            // arrugas y trama de la tela del traje (normal map de ruido)
  if (FABRIC) return FABRIC;
  const N = 256, h = new Float32Array(N * N);
  for (let o = 0, amp = 1, f = 3; o < 5; o++, amp *= 0.55, f *= 2) {
    const gr = []; for (let i = 0; i < f * f; i++) gr.push(rnd(i * 17.3 + o * 71.1));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * f, fy = y / N * f, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const s2 = v => v * v * (3 - 2 * v), G = (i, j) => gr[((j % f) * f + (i % f))];
      h[y * N + x] += mx(mx(G(ix, iy), G(ix + 1, iy), s2(tx)), mx(G(ix, iy + 1), G(ix + 1, iy + 1), s2(tx)), s2(ty)) * amp; }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] += 0.035 * Math.sin(x * 1.6) * Math.sin(y * 1.6);   // trama
  FABRIC = canvasTex(N, N, (c) => { const im = c.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const H0 = k => h[((y + N) % N) * N + ((k + N) % N)], dx = (H0(x + 1) - H0(x - 1)) * 2.2, dy = (h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x]) * 2.2;
      const L = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; im.data[i] = (0.5 - dx / L * 0.5) * 255; im.data[i + 1] = (0.5 - dy / L * 0.5) * 255; im.data[i + 2] = (0.5 + 0.5 / L) * 255; im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0); }, { srgb: false });
  FABRIC.wrapS = FABRIC.wrapT = THREE.RepeatWrapping; FABRIC.repeat.set(3, 3);
  return FABRIC;
}
function makeHero(o = {}) {
  const G = new THREE.Group(), R = { G, parts: {}, mats: {} };
  const navy = std(0x181d29, 0.86), jacket = std(0x1e2533, 0.8), black = std(0x121315, 0.5), rubber = std(0x0b0b0c, 0.72);
  for (const m of [navy, jacket]) { m.normalMap = fabricNormal(); m.normalScale = new THREE.Vector2(0.9, 0.9); }
  const tape = new THREE.MeshStandardMaterial({ color: 0xe0d96f, roughness: 0.35, metalness: 0.15, emissive: 0x6b6624, emissiveIntensity: 1.0 });
  const tapeS = new THREE.MeshStandardMaterial({ color: 0xd0d4da, roughness: 0.22, metalness: 0.6, emissive: 0x3a3c42, emissiveIntensity: 1.0 });
  R.tape = [tape, tapeS]; R.legM = { navy, rubber, tape, tapeS };
  const helm = new THREE.MeshStandardMaterial({ color: o.helmet ?? 0xe8be2c, roughness: 0.2, metalness: 0.05 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, metalness: 1.0, roughness: 0.14 });
  const hi = (key, base) => { const m = base.clone(); m.emissive = new THREE.Color(o.hiCol ?? 0x2a9fd0); m.emissiveIntensity = 0; R.mats[key] = R.mats[key] || []; R.mats[key].push(m); return m; };
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, parent = G) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  // piernas y botas
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(0.135, 0.13, 0.31, 3, 0.045), rubber, 0.11 * s, 0.065, -0.035);
    add(new THREE.CapsuleGeometry(0.087, 0.58, 6, 16), navy, 0.11 * s, 0.53, 0.0);
    add(new THREE.CylinderGeometry(0.091, 0.091, 0.032, 22, 1, true), tapeS, 0.11 * s, 0.3, 0);
    add(new THREE.CylinderGeometry(0.091, 0.091, 0.032, 22, 1, true), tape, 0.11 * s, 0.35, 0);
  }
  add(new RoundedBoxGeometry(0.52, 0.22, 0.33, 3, 0.07), jacket, 0, 0.9, 0);                  // faldón del chaquetón
  R.torso = add(new RoundedBoxGeometry(0.5, 0.64, 0.31, 4, 0.11), jacket, 0, 1.22, 0);        // torso
  for (const [y, m] of [[0.94, tape], [0.985, tapeS], [1.37, tape]]) add(new RoundedBoxGeometry(0.515, 0.036, 0.325, 2, 0.016), m, 0, y, 0);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.1, 16, 12), jacket, 0.262 * s, 1.465, 0);       // hombros
  // cabeza: verdugo, capucha, casco, cubrenucas
  add(new THREE.CylinderGeometry(0.078, 0.095, 0.13, 18), rubber, 0, 1.57, 0);
  add(new THREE.SphereGeometry(0.128, 22, 16), rubber, 0, 1.67, 0.005);
  add(new THREE.SphereGeometry(0.158, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2), helm, 0, 1.7, 0.012, 0, 0, 0, 1, 1.05, 1.13);
  add(new THREE.TorusGeometry(0.152, 0.011, 8, 40), helm, 0, 1.7, 0.012, Math.PI / 2, 0, 0, 1, 1.13, 1);
  const hband = new THREE.MeshStandardMaterial({ color: 0xc9ccd2, roughness: 0.3, metalness: 0.6, emissive: 0x2a2b2e, emissiveIntensity: 0.6 });
  add(new THREE.TorusGeometry(0.1552, 0.0042, 6, 48), hband, 0, 1.735, 0.012, Math.PI / 2, 0, 0, 1, 1.13, 1);
  add(new RoundedBoxGeometry(0.026, 0.026, 0.3, 2, 0.012), helm, 0, 1.868, 0.012);
  add(new THREE.CylinderGeometry(0.16, 0.175, 0.13, 22, 1, true, Math.PI * 0.18, Math.PI * 0.64), rubber, 0, 1.61, 0.03, 0, -Math.PI / 2, 0);
  if (o.noEra) {                       // sin ERA (rescate en tráfico): pantalla facial ahumada bajada y cinturón
    const shield = new THREE.MeshStandardMaterial({ color: 0x3a3018, roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0.9 });
    add(new THREE.CylinderGeometry(0.175, 0.17, 0.2, 32, 1, true, Math.PI * 0.6, Math.PI * 0.8), shield, 0, 1.63, 0.0, 0.08, 0, 0);
    add(new THREE.TorusGeometry(0.176, 0.008, 6, 40, Math.PI * 0.8), helm, 0, 1.73, 0.0, Math.PI / 2, 0, Math.PI * 0.1 + Math.PI);
    add(new RoundedBoxGeometry(0.54, 0.065, 0.35, 2, 0.02), std(0x161719, 0.7), 0, 0.93, 0.0);
    add(new RoundedBoxGeometry(0.075, 0.05, 0.015, 2, 0.005), chrome, 0, 0.93, -0.18);
  } else {
    // máscara completa: cuerpo de goma, visor panorámico, boca y el pulmoautomático delante
    const maskM = hi('mascara', std(0x141518, 0.55)), visorM = hi('mascara', new THREE.MeshPhysicalMaterial({ color: 0x1a2028, roughness: 0.02, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2 }));
    add(new THREE.SphereGeometry(0.1, 24, 16), maskM, 0, 1.615, -0.098, 0, 0, 0, 1.08, 1.27, 0.86);
    add(new THREE.CylinderGeometry(0.106, 0.106, 0.13, 32, 1, true, Math.PI * 0.62, Math.PI * 0.76), visorM, 0, 1.655, -0.085, 0, 0, 0, 1, 1, 0.98);
    add(new THREE.TorusGeometry(0.0335, 0.006, 8, 24), maskM, 0, 1.545, -0.2, 0, 0, 0);                 // racor de la boca
    add(new THREE.CylinderGeometry(0.033, 0.036, 0.03, 20), maskM, 0, 1.545, -0.188, Math.PI / 2, 0, 0);
    // pulmoautomático
    const ldvM = hi('pulmo', std(0x1d1f23, 0.45, 0.2)), ldvC = hi('pulmo', std(0x5a5f68, 0.5, 0.3));
    const ldv = new THREE.Group(); ldv.position.copy(LDVP); G.add(ldv);
    add(new THREE.CylinderGeometry(0.031, 0.033, 0.05, 24), ldvM, 0, 0, 0.012, Math.PI / 2, 0, 0, 1, 1, 1, ldv);
    add(new THREE.CylinderGeometry(0.028, 0.03, 0.014, 24), ldvC, 0, 0, -0.019, Math.PI / 2, 0, 0, 1, 1, 1, ldv);       // tapa (botón)
    add(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 12), chrome, 0.016, -0.026, 0.008, 0, 0, 0.5, 1, 1, 1, ldv);     // entrada de la manguera
    R.ldv = ldv; R.parts.pulmo = LDVP;
    if (o.flow) { R.puffU = { uI: { value: 0 }, uCol: { value: new THREE.Color(0.4, 1.0, 2.2) } };
      const pm = addSh(R.puffU, 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', LUNG_F);
      R.puff = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), pm); R.puff.position.set(0, 1.56, -0.17); R.puff.scale.set(0.07, 0.05, 0.05); R.puff.renderOrder = 16; G.add(R.puff); }
    // espaldera (placa dorsal), atalajes y cinturón
    const espM = hi('espaldera', std(0x17181b, 0.45));
    add(new RoundedBoxGeometry(0.3, 0.72, 0.045, 3, 0.018), espM, 0, 1.16, 0.18);
    add(new RoundedBoxGeometry(0.36, 0.13, 0.06, 3, 0.025), espM, 0, 0.93, 0.19);
    const strapM = hi('espaldera', std(0x161719, 0.7));
    const strapCurve = new THREE.CatmullRomCurve3(STRAP_YZ.map(([y, z]) => V(0, y, z)), false, 'centripetal');
    for (const s of [-1, 1]) {
      const st = add(new THREE.TubeGeometry(strapCurve, 60, STRAP_T, 10, false), strapM, 0.155 * s, 0, 0, 0, 0, 0, 2.0, 1, 1);
      add(new RoundedBoxGeometry(0.05, 0.03, 0.012, 2, 0.004), chrome, 0.155 * s, 1.08, -0.2);
    }
    add(new RoundedBoxGeometry(0.54, 0.065, 0.35, 2, 0.02), strapM, 0, 0.93, 0.0);
    add(new RoundedBoxGeometry(0.075, 0.05, 0.015, 2, 0.005), chrome, 0, 0.93, -0.18);
    // la botella (perfil girado: cúpula arriba, cuello y grifo abajo)
    const prof = [[0.0, 0.265], [0.03, 0.262], [0.055, 0.252], [0.072, 0.236], [0.082, 0.215], [0.085, 0.19], [0.085, -0.19], [0.082, -0.215], [0.072, -0.236], [0.055, -0.252], [0.032, -0.262], [0.022, -0.27], [0.022, -0.3], [0, -0.3]].map(([r, y]) => new THREE.Vector2(r, y));
    const evenProf = (pp, n) => { const L = [0]; for (let i = 1; i < pp.length; i++) L.push(L[i - 1] + pp[i].distanceTo(pp[i - 1]));
      const out = []; for (let k = 0; k <= n; k++) { const d = L[L.length - 1] * k / n; let i = 1; while (i < L.length - 1 && L[i] < d) i++;
        const f = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); out.push(pp[i - 1].clone().lerp(pp[i], cl(f))); } return out; };
    const profE = evenProf(prof.slice().reverse(), 64);
    const bGeo = new THREE.LatheGeometry(profE, 48);
    R.scanUp = new THREE.Plane(V(0, -1, 0), 99);                     // pintura: se ve por debajo de la línea del escáner
    const paint = hi('botella', new THREE.MeshStandardMaterial({ map: bottleTex(), roughness: 0.3 }));
    if (o.xray) paint.clippingPlanes = [R.scanUp];
    R.bottle = add(bGeo, paint, BC.x, BC.y, BC.z, 0, Math.PI / 2, 0);
    const strapB = add(new THREE.TorusGeometry(0.087, 0.009, 6, 40), strapM, BC.x, BC.y + 0.1, BC.z, Math.PI / 2, 0, 0);
    if (o.xray) { strapB.material = strapM.clone(); strapB.material.clippingPlanes = [R.scanUp]; }
    if (o.xray) {
      R.xu = { uTex: { value: NOISE }, uTime: { value: 0 }, uI: { value: 1 }, uScan: { value: 99 }, uPress: { value: 1 }, uRed: { value: 0 } };
      R.gu = { uI: { value: 1 }, uScan: { value: 99 }, uCol: { value: new THREE.Color(0.55, 0.82, 1.0) } };
      const air = new THREE.Mesh(new THREE.LatheGeometry(profE.map(v => new THREE.Vector2(v.x * 0.86, v.y * 0.96)), 40), addSh(R.xu, XR_V, XAIR_F));
      air.position.copy(BC); air.renderOrder = 13; G.add(air);
      const shell = new THREE.Mesh(bGeo, addSh(R.gu, XR_V, XGLASS_F)); shell.position.copy(BC); shell.renderOrder = 14; G.add(shell);
      R.air = air; R.shell = shell;
    }
    R.parts.botella = BC.clone();
    // grifo: cuerpo, salida al reductor y volante (gira con la mano)
    const grifoM = hi('grifo', new THREE.MeshStandardMaterial({ color: 0xc9a868, metalness: 0.9, roughness: 0.3 }));
    add(new THREE.CylinderGeometry(0.024, 0.026, 0.055, 20), grifoM, VALVE.x, VALVE.y, VALVE.z);
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 12), grifoM, VALVE.x, VALVE.y - 0.02, VALVE.z - 0.035, Math.PI / 2 - 0.5, 0, 0);
    const wheel = new THREE.Group(); wheel.position.copy(WHEEL); G.add(wheel);
    const wheelM = hi('grifo', std(0x1a1b1e, 0.6));
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 10), grifoM, -0.012, 0, 0, 0, 0, Math.PI / 2, 1, 1, 1, wheel);
    add(new THREE.CylinderGeometry(0.029, 0.029, 0.018, 24), wheelM, 0.006, 0, 0, 0, 0, Math.PI / 2, 1, 1, 1, wheel);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(new THREE.SphereGeometry(0.007, 8, 6), wheelM, 0.006, Math.cos(a) * 0.029, Math.sin(a) * 0.029, 0, 0, 0, 1.2, 1, 1, wheel); }
    R.wheel = wheel; R.parts.grifo = WHEEL.clone().add(V(0.008, 0, 0));
    // manorreductor (en la placa, debajo del grifo)
    const redM = hi('reductor', new THREE.MeshStandardMaterial({ color: 0xd8dbe0, metalness: 1.0, roughness: 0.2 }));
    add(new THREE.CylinderGeometry(0.021, 0.021, 0.095, 20), redM, REDC.x, REDC.y, REDC.z, 0, 0, Math.PI / 2);
    add(new RoundedBoxGeometry(0.05, 0.04, 0.035, 2, 0.008), redM, REDC.x, REDC.y + 0.012, REDC.z - 0.004);
    add(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 12), redM, 0, (REDC.y + VALVE.y) / 2 - 0.005, (REDC.z + VALVE.z) / 2 - 0.005, -0.9, 0, 0);
    R.parts.reductor = REDC.clone();
    // mangueras de alta y media presión (con la «luz» del aire por dentro)
    const hose = (pts, r, key) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal');
      const seg = Math.round(curve.getLength() * 160);
      const m = add(new THREE.TubeGeometry(curve, seg, r, 10, false), hi(key, std(0x0d0e10, 0.55)), 0, 0, 0);
      let fu = null;
      if (o.flow) {
        fu = { uTime: { value: 0 }, uHead: { value: 0 }, uI: { value: 0 }, uRed: { value: 0 }, uRedHead: { value: 0 }, uCol: { value: new THREE.Color(0.35, 0.8, 2.0) } };
        const f = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r * 1.35, 10, false), addSh(fu, FLOW_V, FLOW_F)); f.renderOrder = 9; G.add(f);
      }
      return { m, fu, curve, len: curve.getLength() };
    };
    R.alta = hose(ALTA_PTS, 0.0075, 'alta'); R.media = hose(MEDIA_PTS, 0.0105, 'media');
    R.parts.alta = R.alta.curve.getPointAt(0.42); R.parts.media = R.media.curve.getPointAt(0.84);
    // silbato (avisador acústico) y manómetro, al final de la de alta
    const silM = hi('silbato', new THREE.MeshStandardMaterial({ color: 0xe6e8ec, metalness: 1.0, roughness: 0.16 }));
    add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.05, 14), silM, WHISTLE.x, WHISTLE.y, WHISTLE.z, 0.15, 0, 0);
    for (const dy of [-0.012, 0.0, 0.012]) add(new THREE.TorusGeometry(0.0097, 0.0016, 6, 16), black, WHISTLE.x, WHISTLE.y + dy, WHISTLE.z, Math.PI / 2 + 0.15, 0, 0);
    R.parts.silbato = WHISTLE.clone();
    const gauge = new THREE.Group(); gauge.position.copy(GAUGE); gauge.rotation.set(0.35, 0, 0); G.add(gauge);
    const gm = hi('manometro', std(0x17181b, 0.6));
    add(new THREE.CylinderGeometry(0.036, 0.038, 0.026, 28), gm, 0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 1, gauge);
    add(new THREE.TorusGeometry(0.034, 0.005, 8, 28), gm, 0, 0, -0.013, 0, 0, 0, 1, 1, 1, gauge);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), new THREE.MeshStandardMaterial({ map: gaugeTex(), roughness: 0.5, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0.0 }));
    face.position.z = -0.0135; face.rotation.y = Math.PI; gauge.add(face);
    const needle = new THREE.Group(); needle.position.z = -0.0142; needle.rotation.y = Math.PI; gauge.add(needle);
    const nd = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.026, 0.0008), new THREE.MeshBasicMaterial({ color: 0xd01818 })); nd.position.y = 0.01; needle.add(nd);
    needle.add(new THREE.Mesh(new THREE.CircleGeometry(0.003, 12), new THREE.MeshBasicMaterial({ color: 0x111111 })));
    needle.children[1].position.z = 0.0003;
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.031, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.12, clearcoat: 1 }));
    gl.position.z = -0.0152; gl.rotation.y = Math.PI; gauge.add(gl);
    R.gauge = gauge; R.needle = needle; R.face = face; R.parts.manometro = GAUGE.clone();
    // bodyguard (alarma personal: pantalla y luz)
    const bgM = hi('bodyguard', std(0x1a1c20, 0.5)), bgB = hi('bodyguard', std(0xd86a12, 0.55));
    const bg = new THREE.Group(); bg.position.copy(BGP); bg.rotation.set(0.05, 0, 0); G.add(bg);
    add(new RoundedBoxGeometry(0.058, 0.088, 0.028, 3, 0.009), bgM, 0, 0, 0, 0, 0, 0, 1, 1, 1, bg);
    add(new RoundedBoxGeometry(0.064, 0.02, 0.03, 2, 0.008), bgB, 0, 0.042, 0, 0, 0, 0, 1, 1, 1, bg);
    add(new RoundedBoxGeometry(0.064, 0.02, 0.03, 2, 0.008), bgB, 0, -0.042, 0, 0, 0, 0, 1, 1, 1, bg);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.024), new THREE.MeshBasicMaterial({ color: 0x5fd4a0 })); scr.position.set(0, 0.006, -0.0145); scr.rotation.y = Math.PI; bg.add(scr);
    scr.material.color.multiplyScalar(0.7);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 12, 8), new THREE.MeshBasicMaterial({ color: 0x20ff60 })); led.position.set(0.016, -0.022, -0.013); bg.add(led);
    R.bg = bg; R.led = led; R.scr = scr; R.parts.bodyguard = BGP.clone();

  }
  R.parts.mascara = V(0, 1.64, -0.19); R.parts.espaldera = V(0, 1.08, 0.205);
  // brazos (dos tramos que se colocan con ik2) y guantes
  R.arms = [];
  for (const s of [-1, 1]) {
    const up = add(new THREE.CylinderGeometry(0.068, 0.063, 1, 14), jacket, 0, 0, 0);
    const el = add(new THREE.SphereGeometry(0.064, 14, 10), jacket, 0, 0, 0);
    const fo = add(new THREE.CylinderGeometry(0.062, 0.057, 1, 14), jacket, 0, 0, 0);
    const band = add(new THREE.CylinderGeometry(0.0625, 0.0625, 0.03, 14, 1, true), tape, 0, 0, 0);
    const glove = new THREE.Group(); G.add(glove);
    const gmat = std(0x16171a, 0.82);
    add(new RoundedBoxGeometry(0.085, 0.1, 0.045, 2, 0.02), gmat, 0, -0.045, 0, 0, 0, 0, 1, 1, 1, glove);         // palma
    add(new RoundedBoxGeometry(0.08, 0.06, 0.05, 2, 0.022), gmat, 0, -0.105, 0.006, 0.5, 0, 0, 1, 1, 1, glove);   // dedos (cerrados)
    add(new THREE.CapsuleGeometry(0.014, 0.035, 4, 8), gmat, -0.046 * s, -0.05, -0.012, 0, 0, 0.5 * s, 1, 1, 1, glove);   // pulgar
    add(new THREE.CylinderGeometry(0.06, 0.064, 0.06, 14), gmat, 0, 0.02, 0, 0, 0, 0, 1, 1, 1, glove);         // puño del guante
    R.arms.push({ s, up, el, fo, band, glove });
  }
  R.pose = (handL, handR, elL, elR, rollR = 0) => {
    for (const A of R.arms) {
      const S = SHL(A.s), Wt = A.s < 0 ? handL : handR, Eh = A.s < 0 ? elL : elR;
      const { E, W } = ik2(S, Wt, Eh);
      between(A.up, S, E); A.el.position.copy(E); between(A.fo, E, W);
      const dir = W.clone().sub(E).normalize();
      A.band.position.copy(E).lerp(W, 0.86); A.band.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
      A.glove.position.copy(W); A.glove.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
      A.glove.rotateY((A.s < 0 ? 0.0 : 0.0) + (A.s > 0 ? rollR : 0));
    }
  };
  R.pose(REST_H(-1), REST_H(1), REST_E(-1), REST_E(1));
  R.hiSet = (key, k) => { for (const m of R.mats[key] || []) m.emissiveIntensity = k; };
  return R;
}
function worldOf(R, p) { return R.G.localToWorld(p.clone()); }

// ------------------------------------------------------------------ DE DÍA (Javi, 25 nov: «vida real»): cielo, sol, calle, árboles, coches, cordón y curiosos
const SUN_DIR = V(0.42, 0.62, 0.66).normalize();
const HAZE = new THREE.Color(0.66, 0.66, 0.66);
function dayFacade(cols, rows, seed, base, fire) {      // fachada de día: revoco, ventanas con reflejo del cielo, balcones pintados
  const T0 = (map) => canvasTex(cols * 96, rows * 128, (x) => {
    x.fillStyle = map === 'em' ? '#000' : base; x.fillRect(0, 0, cols * 96, rows * 128);
    for (let i = 0; i < (map === 'em' ? 0 : cols * rows * 30); i++) { const v = rnd(i * 1.3 + seed); x.fillStyle = `rgba(${v < 0.5 ? '0,0,0' : '255,255,255'},0.035)`; x.fillRect(rnd(i * 2.9 + seed) * cols * 96, rnd(i * 5.1 + seed) * rows * 128, 4, 3); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const X = c * 96 + 22, Y = (rows - 1 - r) * 128 + 24, onFire = fire && fire(r, c);
      if (map === 'em') { x.fillStyle = onFire ? '#ff7a22' : '#000'; x.fillRect(X, Y, 52, 82); continue; }
      x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(X - 5, Y - 5, 62, 92);             // marco
      const gr = x.createLinearGradient(0, Y, 0, Y + 82); gr.addColorStop(0, onFire ? '#ff9a3a' : '#8fa3b8'); gr.addColorStop(1, onFire ? '#c83a10' : '#2f3a46'); x.fillStyle = gr; x.fillRect(X, Y, 52, 82);
      x.fillStyle = 'rgba(30,30,30,0.6)'; x.fillRect(X + 24, Y, 4, 82);
      if (!onFire && rnd(r * 7.1 + c * 3.3 + seed) < 0.45) { x.fillStyle = rnd(r + c * 9 + seed) < 0.5 ? '#d9cfae' : '#b8c6c2'; x.fillRect(X, Y, 52, 30); }   // persiana medio bajada
      if (r > 0) { x.fillStyle = 'rgba(40,40,44,0.85)'; x.fillRect(X - 12, Y + 82, 76, 6); for (let k = 0; k < 9; k++) x.fillRect(X - 10 + k * 9, Y + 58, 2, 24); x.fillRect(X - 12, Y + 56, 76, 3); }
      if (onFire) { const sg = x.createLinearGradient(0, Y - 60, 0, Y); sg.addColorStop(0, 'rgba(20,16,14,0)'); sg.addColorStop(1, 'rgba(20,16,14,0.85)'); x.fillStyle = sg; x.fillRect(X - 14, Y - 60, 80, 60); }   // hollín
    }
  }, { aniso: 8, srgb: map !== 'em' });
  return new THREE.MeshStandardMaterial({ map: T0('map'), emissiveMap: T0('em'), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.85 });
}
function dayBuilding(w, h, d, cols, rows, seed, base, fire) {
  const front = dayFacade(cols, rows, seed, base, fire), plain = std(new THREE.Color(base).multiplyScalar(0.8).getHex(), 0.9);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [plain, plain, plain, plain, front, plain]); m.castShadow = m.receiveShadow = true; return m;
}
function makeCar(col) {
  const G = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.45 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.06, metalness: 0.6 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  add(new RoundedBoxGeometry(4.1, 0.6, 1.76, 4, 0.16), body, 0, 0.58, 0);
  add(new RoundedBoxGeometry(2.1, 0.55, 1.6, 4, 0.18), glass, -0.25, 1.1, 0);
  add(new RoundedBoxGeometry(1.95, 0.08, 1.52, 2, 0.04), body, -0.3, 1.39, 0);
  add(new THREE.BoxGeometry(4.14, 0.12, 1.8), std(0x0d0d0f, 0.9), 0, 0.31, 0);
  for (const [x, z] of [[1.3, 0.82], [-1.3, 0.82], [1.3, -0.82], [-1.3, -0.82]]) { add(new THREE.CylinderGeometry(0.33, 0.33, 0.23, 22), M.rubber, x, 0.33, z, Math.PI / 2, 0, 0); add(new THREE.CylinderGeometry(0.19, 0.19, 0.24, 6), M.steel, x, 0.33, z, Math.PI / 2, 0, 0); }
  const hz = []; for (const [x, z] of [[2.04, 0.75], [2.04, -0.75], [-2.04, 0.75], [-2.04, -0.75]]) { const b = add(new THREE.BoxGeometry(0.06, 0.1, 0.18), new THREE.MeshBasicMaterial({ color: 0x3a2200 }), x, 0.68, z); hz.push(b.material); }
  G.userData.hz = hz; return G;
}
function makeTree(h, seed) {
  const G = new THREE.Group(), bark = std(0x4a3a2a, 0.95), leaf = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.24 + 0.04 * rnd(seed), 0.42, 0.22 + 0.06 * rnd(seed * 3)), roughness: 0.95, flatShading: true });
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, h * 0.55, 8), bark); tr.position.y = h * 0.275; tr.castShadow = true; G.add(tr);
  const crown = new THREE.Group(); crown.position.y = h * 0.55; G.add(crown);
  for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + rnd(seed * 7 + k) * 0.6, 1), leaf);
    f.position.set((rnd(seed * 11 + k) - 0.5) * 1.6, 0.4 + rnd(seed * 13 + k) * 1.3, (rnd(seed * 17 + k) - 0.5) * 1.6); f.castShadow = true; crown.add(f); }
  G.userData.crown = crown; G.userData.seed = seed; return G;
}
// una persona de calle (ropa variada) con su gesto: 'movil', 'señala', 'boca', 'brazos', 'bolsillos'
function makePerson(o) {
  const G = new THREE.Group(), R = { G, o };
  const skin = std(o.skin ?? 0xc89a7a, 0.6), top = std(o.top, 0.85), legs = std(o.legs ?? 0x2b3346, 0.85), hair = std(o.hair ?? 0x2a1d14, 0.9), shoe = std(o.shoe ?? 0x1c1c1e, 0.6);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, p = G) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const k = o.h ?? 1;                                                       // estatura relativa
  for (const s of [-1, 1]) { add(new RoundedBoxGeometry(0.11, 0.08, 0.26, 2, 0.03), shoe, 0.1 * s, 0.04, -0.03); add(new THREE.CapsuleGeometry(0.068, 0.62 * k, 5, 12), legs, 0.1 * s, 0.47 * k, 0); }
  add(new RoundedBoxGeometry(0.42, 0.6 * k, 0.24, 4, 0.1), top, 0, 1.1 * k, 0);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.075, 12, 10), top, 0.21 * s, 1.36 * k, 0);
  add(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 10), skin, 0, 1.43 * k, 0);
  const head = new THREE.Group(); head.position.set(0, 1.55 * k, 0); G.add(head);
  add(new THREE.SphereGeometry(0.1, 18, 14), skin, 0, 0, 0, 0, 0, 0, 0.92, 1.1, 1, head);
  add(new THREE.SphereGeometry(0.104, 18, 14, 0, Math.PI * 2, 0, o.long ? 2.2 : 1.55), hair, 0, 0.012, 0.01, -0.15, 0, 0, 0.95, 1.08, 1.04, head);
  if (o.cap) add(new THREE.CylinderGeometry(0.105, 0.105, 0.06, 18), std(o.cap, 0.7), 0, 0.075, 0, 0, 0, 0, 1, 1, 1, head), add(new THREE.BoxGeometry(0.12, 0.012, 0.09), std(o.cap, 0.7), 0, 0.05, -0.12, 0, 0, 0, 1, 1, 1, head);
  R.head = head;
  const SH = s => V(0.22 * s, 1.34 * k, 0), L1 = 0.27 * k, L2 = 0.25 * k;
  R.arms = [-1, 1].map(s => ({ s, up: add(new THREE.CylinderGeometry(0.052, 0.048, 1, 10), top, 0, 0, 0), fo: add(new THREE.CylinderGeometry(0.045, 0.04, 1, 10), o.sleeve ?? top, 0, 0, 0),
    el: add(new THREE.SphereGeometry(0.05, 10, 8), top, 0, 0, 0), hand: add(new THREE.SphereGeometry(0.045, 10, 8), skin, 0, 0, 0) }));
  if (o.gesto === 'movil') { R.phone = add(new RoundedBoxGeometry(0.075, 0.15, 0.012, 2, 0.006), std(0x111214, 0.3, 0.4), 0, 0, 0); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.13), GLOW(0xbfd8ff, 1.3)); scr.position.z = 0.0065; R.phone.add(scr); }
  const rest = s => [V(0.26 * s, 0.82 * k, 0.02), V(0.3 * s, 1.1 * k, 0.1)];
  R.pose = (t) => {
    const ph = t * (0.5 + 0.3 * rnd(o.seed)) + o.seed * 7;
    R.head.rotation.set(0.05 * Math.sin(ph * 0.7), (o.look ?? 0) + 0.22 * Math.sin(ph * 0.45), 0);
    for (const A of R.arms) {
      let [W, E] = rest(A.s);
      if (o.gesto === 'movil' && A.s > 0) { W = V(0.1, 1.52 * k, -0.34); E = V(0.26, 1.28 * k, -0.12); }
      if (o.gesto === 'señala' && A.s > 0) { W = V(0.22 + 0.03 * Math.sin(ph), 1.5 * k + 0.03 * Math.sin(ph * 1.3), -0.5); E = V(0.3, 1.38 * k, -0.25); }
      if (o.gesto === 'boca' && A.s < 0) { W = V(-0.03, 1.5 * k, -0.15); E = V(-0.25, 1.22 * k, -0.12); }
      if (o.gesto === 'brazos') { W = V(0.08 * -A.s, 1.13 * k, -0.17); E = V(0.26 * A.s, 1.08 * k, -0.05); }
      if (o.gesto === 'bolsillos') { W = V(0.2 * A.s, 0.86 * k, -0.07); E = V(0.33 * A.s, 1.06 * k, 0.06); }
      const S = SH(A.s), r = ik2(S, W, E, L1, L2);
      between(A.up, S, r.E); A.el.position.copy(r.E); between(A.fo, r.E, r.W); A.hand.position.copy(r.W);
      if (R.phone && A.s > 0) { R.phone.position.copy(r.W).add(V(-0.01, 0.06, -0.02)); R.phone.rotation.set(0.15, Math.PI, 0); }
    }
  };
  R.pose(0);
  return R;
}
function cordon(pts) {                    // cinta de balizamiento (rojo y blanco) entre postes
  const tex = canvasTex(256, 32, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#d8241c' : '#f4f2ec'; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 16, 32); x.lineTo(i * 32 - 16, 32); x.fill(); } }, { aniso: 4 });
  tex.wrapS = THREE.RepeatWrapping;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 8), std(0xd8d8d8, 0.4, 0.5)); post.position.set(p.x, p.y + 0.5, p.z); post.castShadow = true; world.add(post);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 14), std(0x222222, 0.8)); base.position.set(p.x, p.y + 0.025, p.z); world.add(base);
    if (i === 0) continue;
    const a = pts[i - 1].clone().add(V(0, 0.98, 0)), b = p.clone().add(V(0, 0.98, 0)), mid = a.clone().lerp(b, 0.5).add(V(0, -0.06, 0));
    const c = new THREE.QuadraticBezierCurve3(a, mid, b), L = a.distanceTo(b);
    const geo = new THREE.TubeGeometry(c, 16, 0.035, 2, false); const t2 = tex.clone(); t2.needsUpdate = true; t2.repeat.set(L * 3, 1);
    const tape = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t2, roughness: 0.6, side: THREE.DoubleSide })); tape.scale.set(1, 1, 1); world.add(tape);
  }
}
// ------------------------------------------------------------------ bomberos de rodillas (piernas articuladas en el suelo)
function kneel(R, dy = 0.37, rightDown = true) {
  const G = R.G;
  for (let i = 0; i < 8; i++) G.children[i].visible = false;
  const L = { navy: std(0x181d29, 0.86), boot: std(0x0b0b0c, 0.72), tape: new THREE.MeshStandardMaterial({ color: 0xe0d96f, roughness: 0.35, metalness: 0.15, emissive: 0x6b6624, emissiveIntensity: 1.0 }) };
  L.navy.normalMap = fabricNormal(); L.navy.normalScale = new THREE.Vector2(0.9, 0.9);
  const mk = (geo, m) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; G.add(x); return x; };
  const fy = dy;                                                  // el suelo, en coordenadas del bombero (bajado dy)
  for (const s of [-1, 1]) {
    const down = (s > 0) === rightDown, hip = V(0.11 * s, 0.86, 0);
    let knee, ank, foot;
    if (down) { knee = V(0.11 * s, fy + 0.085, -0.13); ank = V(0.11 * s, fy + 0.07, 0.27); foot = V(0.11 * s, fy + 0.05, 0.36); }
    else { knee = V(0.11 * s, 0.84, -0.42); ank = V(0.11 * s, fy + 0.11, -0.45); foot = V(0.11 * s, fy + 0.065, -0.52); }
    between(mk(new THREE.CylinderGeometry(0.088, 0.085, 1, 14), L.navy), hip, knee);
    mk(new THREE.SphereGeometry(0.087, 14, 10), L.navy).position.copy(knee);
    between(mk(new THREE.CylinderGeometry(0.084, 0.08, 1, 14), L.navy), knee, ank);
    const tb = mk(new THREE.CylinderGeometry(0.086, 0.086, 0.03, 14, 1, true), L.tape); tb.position.copy(knee).lerp(ank, 0.55); tb.quaternion.setFromUnitVectors(V(0, 1, 0), ank.clone().sub(knee).normalize());
    const bt = mk(new RoundedBoxGeometry(0.13, 0.13, 0.3, 3, 0.045), L.boot);
    if (down) { bt.position.set(0.11 * s, fy + 0.065, 0.36); bt.rotation.x = 1.25; } else { bt.position.set(0.11 * s, fy + 0.065, -0.5); }
  }
  G.userData.dy = dy;
}



// ================================================================== de día, un parque de bomberos: cada norma se enciende sobre su objeto real
const world = new THREE.Group(); scene.add(world);
const RED2 = '#FF4B3E', GREEN2 = '#3EF08A', GOLD2 = '#FFC83D', CYAN2 = '#48D6FF', ORANGE2 = '#FF8A3D', WHITE2 = '#F4F6F8';
const GLOW = (col, k = 1) => { const m = new THREE.MeshBasicMaterial({ color: col, fog: false }); m.color.multiplyScalar(k); return m; };
const std = (c, r = 0.6, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
const lerpV = (a, b, k) => a.clone().lerp(b, k);
function onGround(obj, wx, wz, dy = 0) { obj.position.set(wx, -dy, wz); }
function mesh(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, p = world) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; }
function bar(a, b, r, mat, p = world, seg = 10) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, seg), mat); between(m, a, b); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; }

// las diez normas (ficha de Adrián), en el orden en que se dicen; P = el punto del objeto al que apunta el rótulo
const NORMAS = [
  ['UNE-EN', '14043', '2014'], ['UNE-EN', '14044', '2014'], ['UNE-EN', '14339', '2006'], ['UNE-EN', '14384', '2006'], ['UNE-EN', '14387', '2022'],
  ['UNE-EN', '15090', '2012'], ['UNE', '23400-1', '1998'], ['UNE', '23500', '2021'], ['UNE-EN', '60903', '2005'], ['UNE-EN', '15182-1', '2020'],
];
const NCOL = [GOLD2, GOLD2, CYAN2, RED2, GREEN2, ORANGE2, CYAN2, CYAN2, GOLD2, RED2];
const SPOT = [];                // punto 3D de cada norma (se rellena al construir; la escalera se mueve)

// ------------------------------------------------------------------ la autoescala: el camión con la escalera giratoria (torreta, elevación y tramo que sale)
const LT0 = V(-6.6, 0, 2.3);
let LT, ladder = {};
function makeLadderTruck() {
  const T = makeTruck();
  T.children.forEach(m => { if (m.position.y > 3.1 && m.position.y < 3.3 && m.geometry && m.geometry.type === 'BoxGeometry') m.visible = false; });   // fuera la escalerilla del techo
  const alu = new THREE.MeshStandardMaterial({ color: 0xd6dade, metalness: 0.85, roughness: 0.3 }), dk = std(0x2a2c30, 0.5, 0.5), red = M.paint;
  // estabilizadores (gatos) a los lados
  for (const x of [1.7, -3.3]) for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.22, 0.18, 0.95), dk, x, 0.75, s * 1.55, 0, 0, 0, T);
    mesh(new THREE.BoxGeometry(0.14, 0.7, 0.14), dk, x, 0.38, s * 1.95, 0, 0, 0, T);
    mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 18), std(0xe8c21a, 0.5), x, 0.03, s * 1.95, 0, 0, 0, T);
  }
  // torreta (gira): base y puesto de mando
  const turret = new THREE.Group(); turret.position.set(-2.7, 3.12, 0); T.add(turret);
  mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.22, 32), dk, 0, 0.11, 0, 0, 0, 0, turret);
  const yawG = new THREE.Group(); turret.add(yawG);
  mesh(new RoundedBoxGeometry(1.1, 0.5, 1.2, 3, 0.08), red, 0, 0.45, 0, 0, 0, 0, yawG);
  mesh(new RoundedBoxGeometry(0.35, 0.5, 0.35, 2, 0.05), dk, -0.35, 0.9, 0.55, 0, 0, 0, yawG);       // puesto de mando
  const pitchG = new THREE.Group(); pitchG.position.set(-0.3, 0.78, 0); yawG.add(pitchG);
  // tramo de base: dos largueros con barandilla en celosía y peldaños
  const L1 = 6.4, L2 = 6.0;
  const section = (L, w, p) => {
    for (const s of [-1, 1]) {
      mesh(new THREE.BoxGeometry(L, 0.1, 0.07), alu, L / 2, 0, s * w, 0, 0, 0, p);
      mesh(new THREE.BoxGeometry(L, 0.05, 0.05), alu, L / 2, 0.34, s * w, 0, 0, 0, p);
      for (let i = 0; i <= Math.round(L / 0.8); i++) { const x = i * L / Math.round(L / 0.8); bar(V(x, 0.03, s * w), V(Math.min(L, x + 0.4), 0.33, s * w), 0.014, alu, p, 6); bar(V(x, 0.03, s * w), V(x, 0.33, s * w), 0.014, alu, p, 6); }
    }
    for (let x = 0.15; x < L; x += 0.32) bar(V(x, 0.0, -w), V(x, 0.0, w), 0.017, alu, p, 6);
  };
  section(L1, 0.4, pitchG);
  mesh(new THREE.BoxGeometry(0.5, 0.12, 0.9), dk, 0.1, -0.05, 0, 0, 0, 0, pitchG);
  const fly = new THREE.Group(); fly.position.set(0, 0.1, 0); pitchG.add(fly);
  section(L2, 0.31, fly);
  // la cesta en la punta
  const bk = new THREE.Group(); bk.position.set(L2 + 0.05, -0.1, 0); fly.add(bk);
  mesh(new THREE.BoxGeometry(0.7, 0.06, 1.0), alu, 0.35, -0.3, 0, 0, 0, 0, bk);
  for (const [a, b] of [[[0, -0.3, -0.5], [0, 0.65, -0.5]], [[0.7, -0.3, -0.5], [0.7, 0.65, -0.5]], [[0, -0.3, 0.5], [0, 0.65, 0.5]], [[0.7, -0.3, 0.5], [0.7, 0.65, 0.5]],
    [[0, 0.65, -0.5], [0.7, 0.65, -0.5]], [[0, 0.65, 0.5], [0.7, 0.65, 0.5]], [[0.7, 0.65, -0.5], [0.7, 0.65, 0.5]], [[0, 0.65, -0.5], [0, 0.65, 0.5]]]) bar(V(...a), V(...b), 0.022, alu, bk, 8);
  mesh(new THREE.BoxGeometry(0.02, 0.35, 0.98), red, 0.7, -0.1, 0, 0, 0, 0, bk);
  // el cilindro de elevación (de la torreta a la parte de abajo de la escalera)
  const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 14), M.chrome); ram.castShadow = true; yawG.add(ram);
  T.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  ladder = { turret, yawG, pitchG, fly, bk, ram, L1, L2 };
  return T;
}
// en t: [giro, elevación, extensión]; 14043, todo a la vez; 14044, un movimiento cada vez
function ladderState(t) {
  const A = [0, 0.03, 0], B = [0.75, 0.78, 2.2], C = [0.35, 1.0, 3.6];
  const k1 = e3(pr(t, T.n1 + 0.1, Math.max(0.8, T.n2 - T.n1 - 0.35)));
  if (t < T.n2 - 0.05) return A.map((a, i) => mx(a, B[i], k1));
  const d = Math.max(1.2, T.n3 - T.n2 - 0.25), q = d / 3;
  const s1 = e3(pr(t, T.n2, q * 0.8)), s2 = e3(pr(t, T.n2 + q, q * 0.8)), s3 = e3(pr(t, T.n2 + 2 * q, q * 0.8));
  return [mx(B[0], C[0], s2), mx(B[1], C[1], s1), mx(B[2], C[2], s3)];
}
function poseLadder(t) {
  const [yaw, pitch, ext] = ladderState(t);
  ladder.yawG.rotation.y = yaw; ladder.pitchG.rotation.z = pitch; ladder.fly.position.x = ext;
  ladder.bk.rotation.z = -pitch;                              // la cesta, siempre horizontal
  const a = V(0.25, 0.3, 0), b = V(1.5 * Math.cos(pitch) - 0.3 - 0.04 * Math.sin(pitch), 0.78 + 1.5 * Math.sin(pitch) - 0.04, 0);
  between(ladder.ram, a, b);
}

// ------------------------------------------------------------------ los objetos de cada norma
function makeBoot(s = 1) {           // bota de bombero (puntera, empeine, caña alta con banda reflectante y tiradores); la puntera hacia −z
  const G = new THREE.Group(), leather = new THREE.MeshPhysicalMaterial({ color: 0x17181a, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.4 }), sole = std(0x0a0a0b, 0.85);
  const tape = new THREE.MeshStandardMaterial({ color: 0xe0d96f, roughness: 0.35, metalness: 0.15, emissive: 0x6b6624, emissiveIntensity: 0.8 });
  mesh(new RoundedBoxGeometry(0.115, 0.035, 0.3, 3, 0.012), sole, 0, 0.018, -0.045, 0, 0, 0, G);            // suela
  mesh(new RoundedBoxGeometry(0.12, 0.012, 0.302, 2, 0.005), std(0x5a3a1c, 0.8), 0, 0.037, -0.045, 0, 0, 0, G); // canto
  mesh(new RoundedBoxGeometry(0.104, 0.062, 0.2, 4, 0.024), leather, 0, 0.068, -0.085, -0.1, 0, 0, G);         // empeine (baja hacia la puntera)
  const toe = mesh(new THREE.SphereGeometry(0.052, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), leather, 0, 0.038, -0.16, 0, 0, 0, G); toe.scale.set(1.0, 0.75, 1.05);
  mesh(new THREE.CylinderGeometry(0.066, 0.07, 0.34, 26), leather, 0, 0.215, 0.025, 0, 0, 0, G);              // caña
  mesh(new THREE.TorusGeometry(0.066, 0.009, 8, 28), std(0x2a2a2c, 0.6), 0, 0.385, 0.025, Math.PI / 2, 0, 0, G);
  mesh(new THREE.CylinderGeometry(0.0712, 0.0712, 0.024, 26, 1, true), tape, 0, 0.3, 0.025, 0, 0, 0, G);
  for (const z of [-0.06, 0.06]) mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 14, Math.PI), std(0x2a2a2c, 0.6), 0, 0.388, 0.025 + z * 0.55, 0, Math.PI / 2, 0, G);
  return G;
}
function makeMask() {                // máscara de cara completa con sus dos filtros, boca arriba en el banco
  const G = new THREE.Group(), rub = std(0x1a1b1e, 0.55), visor = new THREE.MeshPhysicalMaterial({ color: 0x1a2028, roughness: 0.03, metalness: 0.4, clearcoat: 1, transparent: true, opacity: 0.75 });
  mesh(new THREE.SphereGeometry(0.1, 24, 16), rub, 0, 0, 0, 0, 0, 0, G).scale.set(1.0, 1.3, 0.62);
  mesh(new THREE.SphereGeometry(0.098, 24, 16, Math.PI * 1.15, Math.PI * 0.7, 0.35, 1.3), visor, 0, 0.02, 0.012, 0, 0, 0, G).scale.set(1.04, 1.3, 0.9);
  mesh(new THREE.CylinderGeometry(0.03, 0.033, 0.03, 18), rub, 0, -0.085, 0.05, 0.6, 0, 0, G);
  for (const s of [-1, 1]) {           // los filtros (cartuchos con su banda de color)
    const f = new THREE.Group(); f.position.set(s * 0.085, -0.075, 0.04); f.rotation.set(0.4, 0, -s * 0.9); G.add(f);
    mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.055, 24), std(0x3a3d42, 0.5, 0.2), 0, 0.02, 0, 0, 0, 0, f);
    mesh(new THREE.CylinderGeometry(0.0455, 0.0455, 0.018, 24, 1, true), std(0x7a4a22, 0.6), 0, 0.035, 0, 0, 0, 0, f);
    mesh(new THREE.CylinderGeometry(0.0455, 0.0455, 0.01, 24, 1, true), std(0xd8c21a, 0.6), 0, 0.02, 0, 0, 0, 0, f);
    mesh(new THREE.CylinderGeometry(0.0455, 0.0455, 0.01, 24, 1, true), std(0x2e8a3a, 0.6), 0, 0.008, 0, 0, 0, 0, f);
  }
  for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.11, 0.006, 6, 30, Math.PI), rub, 0, 0.02, -0.02, 0, s * 0.25 + Math.PI / 2, Math.PI / 2, G);
  return G;
}
function makeGlove(col) {            // guante aislante de goma (largo), colgado con los dedos hacia abajo
  const G = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 20), m, 0, 0.1, 0, 0, 0, 0, G);
  mesh(new RoundedBoxGeometry(0.1, 0.11, 0.04, 2, 0.018), m, 0, -0.06, 0, 0, 0, 0, G);
  for (let i = 0; i < 4; i++) mesh(new THREE.CapsuleGeometry(0.0115, 0.06, 4, 8), m, -0.035 + i * 0.023, -0.15 + Math.abs(i - 1.5) * 0.008, 0, 0, 0, 0, G);
  mesh(new THREE.CapsuleGeometry(0.012, 0.045, 4, 8), m, 0.058, -0.06, 0.005, 0, 0, 0.5, G);
  return G;
}
function makeNozzle() {              // lanza manual (cuerpo, empuñadura de pistola, maneta y boquilla), apuntando a −z
  const G = new THREE.Group(), al = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.9, roughness: 0.3 }), rd = std(0xc81e1e, 0.45), bl = std(0x161719, 0.6);
  mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.26, 20), al, 0, 0, -0.05, Math.PI / 2, 0, 0, G);
  mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.08, 20), bl, 0, 0, -0.21, Math.PI / 2, 0, 0, G);       // boquilla con su anillo
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.012, 0.012, 0.07), bl, Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.21, 0, 0, 0, G); }
  mesh(new RoundedBoxGeometry(0.035, 0.12, 0.05, 2, 0.012), rd, 0, -0.08, 0.04, -0.25, 0, 0, G);         // empuñadura
  mesh(new RoundedBoxGeometry(0.02, 0.05, 0.14, 2, 0.008), rd, 0, 0.055, -0.02, 0.15, 0, 0, G);          // maneta
  mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.06, 20), al, 0, 0, 0.11, Math.PI / 2, 0, 0, G);       // racor de entrada
  return G;
}
function makeRacor() {               // racor (unión de dos mangueras): dos mitades de aluminio con sus garras
  const G = new THREE.Group(), al = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, metalness: 0.95, roughness: 0.22 });
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 24), al, s * 0.033, 0, 0, 0, 0, Math.PI / 2, G);
    mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.06, 20), al, s * 0.085, 0, 0, 0, 0, Math.PI / 2, G);
    for (const a of [0, Math.PI]) mesh(new THREE.BoxGeometry(0.03, 0.03, 0.022), al, s * 0.012, Math.cos(a + s * 0.8) * 0.058, Math.sin(a + s * 0.8) * 0.058, 0, 0, 0, G);
  }
  return G;
}

// ------------------------------------------------------------------ el mundo
let people = [], trees = [], heroes = [], sunL, truck2, beacons = [];
let boots = [], mask, racor, tank, gloves = [], nozzle, F1, F2, lidU, hydC;
const BOOT0 = V(5.45, 0, 3.75);
function buildWorld() {
  mats();
  const SUN2 = V(-0.38, 0.72, -0.58).normalize();             // el sol, del lado de la calle: ilumina la fachada del parque
  const HZ = new THREE.Color(0.7, 0.72, 0.74);
  scene.background = HZ.clone(); scene.fog = new THREE.FogExp2(HZ.clone(), 0.0065); scene.environmentIntensity = 0.45;
  cam.far = 300; cam.updateProjectionMatrix();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(250, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN2 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSun; void main(){ float h = clamp(vD.y, 0.0, 1.0);
      vec3 c = mix(vec3(0.78, 0.79, 0.78), vec3(0.32, 0.52, 0.80), pow(h, 0.5)); float s = max(dot(vD, uSun), 0.0);
      c += vec3(1.0, 0.86, 0.62) * (pow(s, 300.0) * 6.0 + pow(s, 8.0) * 0.25); gl_FragColor = vec4(c, 1.0); }` }));
  sky.renderOrder = -1; sky.frustumCulled = false; world.add(sky);
  world.add(new THREE.HemisphereLight(0xb4c6dc, 0x5a5040, 1.15));
  sunL = new THREE.DirectionalLight(0xfff0dc, 2.8); sunL.position.copy(SUN2).multiplyScalar(60); sunL.target.position.set(1, 0, 2);
  sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048);
  Object.assign(sunL.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 20, far: 120 }); sunL.shadow.camera.updateProjectionMatrix();
  sunL.shadow.bias = -0.0004; sunL.shadow.normalBias = 0.03; world.add(sunL, sunL.target);
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const flat = (geo, mat, y = 0) => { geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true; world.add(m); return m; };
  const speck = (base, n, a, sx, sy) => canvasTex(512, 512, (x) => { x.fillStyle = base; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) { const v = rnd(i) < 0.5 ? '0,0,0' : '255,255,255'; x.fillStyle = `rgba(${v},${a})`; x.fillRect(rnd(i * 3.7) * 512, rnd(i * 6.1) * 512, sx, sy); } }, { aniso: 8 });
  // campo y colinas al fondo, el asfalto de la calle (un poco más bajo), la acera y la explanada de hormigón del parque
  const grass = speck('#7d7a45', 16000, 0.12, 2, 4); grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(60, 40);
  flat(new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }), -0.13);
  const asph = speck('#4c4e52', 16000, 0.1, 2, 2); asph.wrapS = asph.wrapT = THREE.RepeatWrapping; asph.repeat.set(40, 3);
  const road = flat(new THREE.PlaneGeometry(120, 8.0), new THREE.MeshStandardMaterial({ map: asph, roughness: 0.88 }), -0.12); road.position.z = -6.6;
  const line = std(0xe6e6de, 0.6);
  for (let x = -40; x < 40; x += 6) { const l = flat(new THREE.PlaneGeometry(3, 0.12), line, -0.114); l.position.set(x, -0.114, -6.6); }
  const conc = speck('#a9a59c', 14000, 0.06, 3, 3); conc.wrapS = conc.wrapT = THREE.RepeatWrapping; conc.repeat.set(14, 6);
  const ap = new THREE.Mesh(new THREE.BoxGeometry(60, 0.12, 9.2), new THREE.MeshStandardMaterial({ map: conc, roughness: 0.85 })); ap.position.set(0, -0.06, 2.0); ap.receiveShadow = true; world.add(ap);
  for (let x = -30; x < 30; x += 1.6) { const j = flat(new THREE.PlaneGeometry(0.02, 9.2), std(0x7a776f, 0.9), 0.002); j.position.set(x, 0.002, 2.0); }   // juntas
  const curb = new THREE.Mesh(new THREE.BoxGeometry(60, 0.14, 0.2), std(0xbcb8ae, 0.8)); curb.position.set(0, -0.06, -2.6); curb.castShadow = curb.receiveShadow = true; world.add(curb);
  // la acera de enfrente (bordillo, árboles y coches aparcados)
  const ap2 = new THREE.Mesh(new THREE.BoxGeometry(60, 0.12, 4), new THREE.MeshStandardMaterial({ map: conc, roughness: 0.85 })); ap2.position.set(0, -0.06, -12.6); ap2.receiveShadow = true; world.add(ap2);
  for (let i = 0; i < 9; i++) { const t = makeTree(5 + rnd(i * 5) * 2, i + 30); onGround(t, -20 + i * 5 + rnd(i) * 1.5, -14.2); world.add(t); trees.push(t); }
  const carCols = [0xb8b8b4, 0x2d4a6e, 0x7a1d1d, 0x2b2b2e, 0xd8d6cf];
  carCols.forEach((c, i) => { const car = makeCar(c); car.position.set(-14 + i * 6.3, -0.12, -9.6); world.add(car); });
  // detrás del parque: árboles y colinas
  for (let i = 0; i < 12; i++) { const t = makeTree(6 + rnd(i * 11) * 3, i + 60); onGround(t, -26 + i * 4.8, 19 + rnd(i * 9) * 5, 0.13); world.add(t); trees.push(t); }
  const hillM = new THREE.MeshStandardMaterial({ color: 0x6f7a55, roughness: 1, flatShading: true });
  for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + rnd(i) * 25, 1), hillM); h.scale.set(1.6, 0.35, 1); h.position.set(-110 + i * 45, -4, 120); world.add(h); }

  // ---- el edificio del parque: tres puertas grandes abiertas (pilares de ladrillo), planta de arriba con ventanas y «BOMBEROS»
  const brick = canvasTex(512, 512, (x) => { x.fillStyle = '#8f4433'; x.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 32; r++) for (let c = 0; c < 9; c++) { const v = rnd(r * 13 + c * 7); x.fillStyle = `rgb(${130 + v * 40},${58 + v * 20},${44 + v * 14})`; x.fillRect(c * 60 + (r % 2) * 30 - 30 + 2, r * 16 + 2, 56, 12); } }, { aniso: 8 });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  const brickM = (w, h) => { const t = brick.clone(); t.needsUpdate = true; t.repeat.set(w / 2.6, h / 2.6); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
  const ZF = 6.0, HB = 4.4, HW = 8.6;
  for (const [x0, x1] of [[-10.6, -8.7], [-4.5, -3.7], [0.5, 1.3], [5.7, 10.6]]) { const w = x1 - x0; mesh(new THREE.BoxGeometry(w, HB, 0.4), brickM(w, HB), (x0 + x1) / 2, HB / 2, ZF + 0.2); }
  const up = mesh(new THREE.BoxGeometry(21.2, HW - HB, 0.4), [std(0xcfc3a8, 0.9), std(0xcfc3a8, 0.9), std(0xcfc3a8, 0.9), std(0xcfc3a8, 0.9), dayFacade(14, 2, 7, '#d9cbb0'), std(0xcfc3a8, 0.9)], 0, HB + (HW - HB) / 2, ZF + 0.2);
  mesh(new THREE.BoxGeometry(21.6, 0.3, 0.7), std(0x6a6c70, 0.7), 0, HW + 0.15, ZF + 0.2);           // cornisa
  mesh(new THREE.BoxGeometry(21.4, 0.18, 0.55), std(0xe2ddd0, 0.7), 0, HB + 0.09, ZF - 0.05);          // dintel
  const word = canvasTex(1024, 180, (x) => { x.fillStyle = '#b01c1c'; x.font = '400 160px Bebas'; x.textAlign = 'center'; x.fillText('B O M B E R O S', 512, 150); });
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.1), new THREE.MeshStandardMaterial({ map: word, transparent: true, roughness: 0.6 })); wm.position.set(-1.5, 7.35, ZF - 0.01); world.add(wm);
  // dentro: la nave (oscura, con luz cálida), las persianas enrolladas arriba de cada puerta y otra autobomba mirando a la calle
  const hall = new THREE.Mesh(new THREE.BoxGeometry(21, HW, 10), new THREE.MeshStandardMaterial({ color: 0x6e6f72, roughness: 0.9, side: THREE.BackSide })); hall.position.set(0, HW / 2, ZF + 5.2); hall.receiveShadow = true; world.add(hall);
  for (const x of [-6.6, -1.6, 3.6]) { mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.2, 18), std(0x9aa0a6, 0.5, 0.6), x, HB - 0.3, ZF + 0.25, 0, 0, Math.PI / 2); const pl = new THREE.PointLight(0xffd9a8, 6, 12, 2); pl.position.set(x, 3.8, ZF + 3); world.add(pl); }
  for (const x of [-6.6, -1.6, 3.6]) mesh(new THREE.BoxGeometry(2.2, 0.06, 0.4), GLOW(0xfff2dc, 1.6), x, HW - 0.4, ZF + 3.5);
  truck2 = makeTruck(); truck2.position.set(-1.6, 0, ZF + 4.6); truck2.rotation.y = Math.PI / 2; world.add(truck2);
  truck2.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // ---- la autoescala, en la explanada delante de la primera puerta, con los gatos puestos
  LT = makeLadderTruck(); LT.position.copy(LT0); world.add(LT); beacons = LT.userData.lbar;
  // ---- en la acera: el hidrante bajo tierra (arqueta con la tapa abierta) y el hidrante de columna
  const HU = V(0.7, 0, -1.25);
  const pit = canvasTex(256, 256, (x) => { const gr = x.createRadialGradient(128, 128, 20, 128, 128, 170); gr.addColorStop(0, '#070707'); gr.addColorStop(1, '#2a2826'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); });
  flat(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshStandardMaterial({ map: pit, roughness: 1 }), 0.004).position.set(HU.x, 0.004, HU.z);
  const iron = std(0x2b2c2e, 0.6, 0.6);
  for (const [w, d, dx, dz] of [[0.6, 0.05, 0, -0.205], [0.6, 0.05, 0, 0.205], [0.05, 0.46, -0.275, 0], [0.05, 0.46, 0.275, 0]]) mesh(new THREE.BoxGeometry(w, 0.02, d), iron, HU.x + dx, 0.01, HU.z + dz);
  const lidTex = canvasTex(256, 192, (x) => { x.fillStyle = '#34312e'; x.fillRect(0, 0, 256, 192); x.strokeStyle = '#4a4642'; x.lineWidth = 6; for (let i = -10; i < 20; i++) { x.beginPath(); x.moveTo(i * 22, 0); x.lineTo(i * 22 + 192, 192); x.stroke(); } x.fillStyle = '#c9231e'; x.fillRect(70, 70, 116, 52); x.fillStyle = '#fff'; x.font = '700 34px Inter'; x.textAlign = 'center'; x.fillText('H', 128, 108); });
  const lid = new THREE.Group(); lid.position.set(HU.x, 0.02, HU.z + 0.2); world.add(lid);
  mesh(new THREE.BoxGeometry(0.52, 0.025, 0.38), new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.7, metalness: 0.4 }), 0, 0, -0.19, 0, 0, 0, lid);
  lid.rotation.x = -1.95;                                    // abierta hacia atrás
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a868, metalness: 0.9, roughness: 0.3 });
  mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 18), iron, HU.x, -0.02, HU.z);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), brass, HU.x, 0.07, HU.z);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20), brass, HU.x, 0.105, HU.z);
  SPOT[2] = V(HU.x, 0.08, HU.z);
  const HC = V(2.55, 0, -1.3); hydC = new THREE.Group(); hydC.position.copy(HC); world.add(hydC);
  const hred = new THREE.MeshPhysicalMaterial({ color: 0xc41b1b, roughness: 0.35, clearcoat: 0.6 });
  mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 24), hred, 0, 0.03, 0, 0, 0, 0, hydC);
  mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.74, 24), hred, 0, 0.42, 0, 0, 0, 0, hydC);
  mesh(new THREE.SphereGeometry(0.12, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hred, 0, 0.79, 0, 0, 0, 0, hydC);
  mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.05, 6), brass, 0, 0.93, 0, 0, 0, 0, hydC);
  for (const a of [Math.PI / 2 + 0.4, -Math.PI / 2 - 0.4, -0.0]) { const s = a === 0 ? 0.075 : 0.055; const o = new THREE.Group(); o.position.set(0, a === 0 ? 0.45 : 0.6, 0); o.rotation.y = a; hydC.add(o);
    mesh(new THREE.CylinderGeometry(s * 0.9, s, 0.12, 20), hred, 0, 0, -0.12, Math.PI / 2, 0, 0, o); mesh(new THREE.CylinderGeometry(s + 0.008, s + 0.008, 0.04, 20), brass, 0, 0, -0.2, Math.PI / 2, 0, 0, o); }
  hydC.rotation.y = 0.5;
  SPOT[3] = V(HC.x, 0.62, HC.z);
  // ---- delante de la tercera puerta: el banco con la máscara de filtros y las botas en el suelo
  const bench = V(4.7, 0, 4.55);
  mesh(new THREE.BoxGeometry(1.7, 0.06, 0.45), std(0x6b4a30, 0.75), bench.x, 0.45, bench.z);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), std(0x2a2c30, 0.6, 0.5), bench.x + s * 0.75, 0.225, bench.z);
  mask = makeMask(); mask.scale.setScalar(1.25); mask.position.set(bench.x - 0.35, 0.56, bench.z - 0.06); mask.rotation.set(-0.95, 0.35, 0); world.add(mask);
  SPOT[4] = mask.position.clone().add(V(0, 0.03, 0));
  const helmet = new THREE.Group(); helmet.position.set(bench.x + 0.45, 0.48, bench.z); world.add(helmet);
  mesh(new THREE.SphereGeometry(0.16, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8be2c, roughness: 0.2 }), 0, 0, 0, 0, 0, 0, helmet).scale.set(1, 1.05, 1.13);
  for (const s of [-1, 1]) { const b = makeBoot(s); b.position.set(BOOT0.x + s * 0.075, 0, BOOT0.z + s * 0.1); b.rotation.y = -0.93 + s * 0.08; world.add(b); boots.push(b); }   // de perfil a la cámara, la puntera hacia la calle
  boots[1].updateMatrixWorld(true);
  SPOT[5] = boots[1].localToWorld(V(0.06, 0.22, 0.03));
  // ---- la manguera de 25 mm con su racor en el suelo, hasta la lanza del bombero
  F1 = makeHero({ noEra: true }); F1.G.name = 'BOMBERO_LANZA'; world.add(F1.G); heroes.push(F1);
  F1.G.position.set(7.55, 0, 0.55); F1.G.rotation.y = Math.atan2(1.0, 0.6);                    // mira hacia la calle, a la izquierda
  nozzle = makeNozzle(); nozzle.position.set(0.02, 1.08, -0.42); nozzle.rotation.x = 0.12; F1.G.add(nozzle);
  F1.pose(V(0.0, 1.07, -0.56), V(0.03, 0.99, -0.38), V(-0.33, 1.1, -0.22), V(0.3, 1.02, -0.12));
  F1.G.updateMatrixWorld(true);
  const tail = nozzle.localToWorld(V(0, 0, 0.14)), down = F1.G.localToWorld(V(0.1, 0.5, 0.15));
  racor = makeRacor(); racor.position.set(6.4, 0.05, 2.05); racor.rotation.y = 0.55; world.add(racor);
  racor.updateMatrixWorld(true);
  const rA = racor.localToWorld(V(-0.12, 0, 0)), rB = racor.localToWorld(V(0.12, 0, 0));
  const hoseM = new THREE.MeshStandardMaterial({ color: 0xb21f1c, roughness: 0.6 });
  const hose = (pts) => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 120, 0.032, 10, false), hoseM); m.castShadow = m.receiveShadow = true; world.add(m); };
  hose([V(3.3, 0.034, ZF + 1.6), V(3.6, 0.034, 4.2), V(4.6, 0.034, 3.0), V(5.6, 0.034, 2.4), rA.clone().add(V(-0.25, -0.016, -0.12)), rA.clone().add(V(0, -0.016, 0))]);
  hose([rB.clone().add(V(0, -0.016, 0)), rB.clone().add(V(0.3, -0.016, 0.08)), V(7.4, 0.034, 1.9), V(7.9, 0.034, 1.2), V(down.x + 0.15, 0.04, down.z + 0.25), V(down.x, 0.35, down.z), tail]);
  SPOT[6] = racor.position.clone();
  SPOT[9] = nozzle.localToWorld(V(0, 0, -0.2));
  // ---- el depósito de agua del parque (con su escalera) y la caseta de la bomba, a la derecha del edificio
  tank = new THREE.Group(); tank.position.set(13.6, 0, 8.0); world.add(tank);
  const tankM = new THREE.MeshStandardMaterial({ color: 0x8a9a8e, metalness: 0.55, roughness: 0.4 });
  mesh(new THREE.CylinderGeometry(2.3, 2.3, 4.6, 48), tankM, 0, 2.3, 0, 0, 0, 0, tank);
  mesh(new THREE.CylinderGeometry(0.9, 2.32, 0.6, 48), tankM, 0, 4.9, 0, 0, 0, 0, tank);
  for (let y = 0.6; y < 4.6; y += 1.0) mesh(new THREE.TorusGeometry(2.31, 0.025, 6, 64), std(0x6a7a6e, 0.5, 0.5), 0, y, 0, Math.PI / 2, 0, 0, tank);
  for (const dx of [-0.22, 0.22]) bar(V(-2.36 * Math.sin(0.6) + dx, 0.0, -2.36 * Math.cos(0.6)), V(-2.36 * Math.sin(0.6) + dx, 5.1, -2.36 * Math.cos(0.6)), 0.025, M.steel, tank);
  for (let y = 0.3; y < 5; y += 0.3) bar(V(-2.36 * Math.sin(0.6) - 0.22, y, -2.36 * Math.cos(0.6)), V(-2.36 * Math.sin(0.6) + 0.22, y, -2.36 * Math.cos(0.6)), 0.015, M.steel, tank);
  const ph = V(11.3, 0, 4.6);
  mesh(new THREE.BoxGeometry(1.8, 2.2, 1.6), std(0xe6e1d6, 0.85), ph.x, 1.1, ph.z);
  mesh(new THREE.BoxGeometry(2.0, 0.12, 1.8), std(0x6a6c70, 0.7), ph.x, 2.26, ph.z);
  mesh(new THREE.BoxGeometry(0.8, 1.7, 0.04), std(0x5a6a7a, 0.6, 0.4), ph.x + 0.1, 0.9, ph.z - 0.81);
  const pumpG = new THREE.Group(); pumpG.position.set(ph.x - 1.25, 0, ph.z - 0.3); world.add(pumpG);
  mesh(new THREE.BoxGeometry(0.7, 0.12, 0.5), std(0x2a2c30, 0.6, 0.5), 0, 0.06, 0, 0, 0, 0, pumpG);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.45, 24), new THREE.MeshPhysicalMaterial({ color: 0xc41b1b, roughness: 0.35, clearcoat: 0.6 }), 0.05, 0.36, 0, 0, 0, Math.PI / 2, pumpG);
  mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 20), std(0x3a6ea8, 0.5, 0.3), -0.25, 0.36, 0, 0, 0, Math.PI / 2, pumpG);
  const pipeM = new THREE.MeshStandardMaterial({ color: 0xb8231e, roughness: 0.45, metalness: 0.3 });
  const pipe = (pts, r = 0.09) => { const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 80, r, 12, false), pipeM); m.castShadow = true; world.add(m); };
  pipe([V(13.6 - 2.2, 0.4, 8.0 - 0.6), V(12.4, 0.4, 6.9), V(11.0, 0.4, 5.6), V(ph.x - 1.25 + 0.3, 0.36, ph.z - 0.3)]);
  pipe([V(ph.x - 1.25 - 0.45, 0.36, ph.z - 0.3), V(ph.x - 1.9, 0.36, ph.z - 0.3), V(ph.x - 1.9, 0.36, 3.2)], 0.07);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 20), brass, ph.x - 1.9, 0.36, 3.15, Math.PI / 2, 0, 0);
  for (let x = 10.9; x < 17; x += 2.2) { mesh(new THREE.BoxGeometry(0.05, 1.6, 0.05), M.steel, x, 0.8, 3.9); }
  mesh(new THREE.BoxGeometry(6.2, 1.5, 0.01), new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.35, depthWrite: false }), 14.0, 0.85, 3.9);
  SPOT[7] = V(13.6, 2.8, 8.0 - 2.3);
  // ---- en la pared de ladrillo de la derecha: el cuadro eléctrico y los guantes aislantes colgados
  const box = V(8.9, 1.55, ZF - 0.02);
  mesh(new THREE.BoxGeometry(0.7, 0.9, 0.22), std(0xb9bdc2, 0.5, 0.4), box.x, box.y, box.z - 0.1);
  const warn = canvasTex(256, 256, (x) => { x.fillStyle = '#f2c218'; x.beginPath(); x.moveTo(128, 20); x.lineTo(240, 225); x.lineTo(16, 225); x.closePath(); x.fill(); x.lineWidth = 12; x.strokeStyle = '#111'; x.stroke();
    x.fillStyle = '#111'; x.beginPath(); x.moveTo(140, 70); x.lineTo(100, 150); x.lineTo(130, 150); x.lineTo(112, 205); x.lineTo(160, 125); x.lineTo(130, 125); x.lineTo(150, 70); x.closePath(); x.fill(); });
  const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshStandardMaterial({ map: warn, transparent: true, roughness: 0.6 })); wp.position.set(box.x, box.y + 0.16, box.z - 0.215); wp.rotation.y = Math.PI; world.add(wp);
  bar(V(box.x - 0.25, 0.95, box.z - 0.03), V(box.x + 0.25, 0.95, box.z - 0.03), 0.012, M.steel);
  for (const [dx, col] of [[-0.13, 0xd8241c], [0.13, 0xd8241c]]) { const gl = makeGlove(col); gl.position.set(box.x + dx, 0.82, box.z - 0.08); gl.rotation.y = Math.PI + dx; world.add(gl); gloves.push(gl); }
  SPOT[8] = V(box.x, 0.76, box.z - 0.08);
  // ---- otro bombero (con su equipo) en la puerta, mirando la escalera
  F2 = makeHero(); F2.G.name = 'BOMBERO_PUERTA'; world.add(F2.G); heroes.push(F2);
  F2.G.position.set(1.9, 0, 4.9); F2.G.rotation.y = -Math.atan2(-1, -0.5);
  // ---- gente en la acera mirando la escalera (uno lo graba con el móvil) y vecinos más allá
  const P0 = [
    { x: -3.4, z: -1.6, top: 0xc0392b, legs: 0x2b3346, gesto: 'movil', seed: 1, look: 0.4 }, { x: -2.5, z: -1.9, top: 0x3d5a80, legs: 0x1f1f22, gesto: 'señala', seed: 2, hair: 0x111111, h: 1.04, look: 0.3 },
    { x: -10.8, z: -1.5, top: 0xe7e2d6, legs: 0x4a5b78, gesto: 'brazos', seed: 3, hair: 0x6b4a2a, h: 0.97, look: -0.3 }, { x: 10.2, z: -1.7, top: 0x4f6b3a, legs: 0x2b3346, gesto: 'bolsillos', seed: 4, long: true, hair: 0xa07a4a, h: 0.95 },
    { x: 11.0, z: -1.95, top: 0xe0a32b, legs: 0x23262e, gesto: 'movil', seed: 5, long: true, hair: 0x2b1b10, h: 0.95 },
    { x: -1.0, z: -12.0, top: 0x1f3d5a, legs: 0x4a4038, gesto: 'señala', seed: 7, cap: 0xa83226 }, { x: -0.2, z: -12.2, top: 0x8a4b2f, legs: 0x2b3346, gesto: 'movil', seed: 8 },
  ];
  for (const q of P0) { const p = makePerson(q); p.G.name = 'CURIOSO'; onGround(p.G, q.x, q.z); const to = V(LT0.x - 2.5 - q.x, 0, LT0.z - q.z); p.G.rotation.y = Math.atan2(-to.x, -to.z); world.add(p.G); people.push(p); }
}

// ------------------------------------------------------------------ tiempos y cámara
let T = {}, KH = null;
function setupTimes() {
  T = { ...CUE, end: END };
  T.n11 = T.cuantas;                                   // fin de la última norma
  T.fin = T.compartir - 0.25;
  KH = camKeys();
}
// el plano de cada norma: [posición, a dónde mira, fov] (el objeto, en la mitad de abajo: arriba va el código)
const SHOT = [
  [[-1.6, 5.0, -11.0], [-6.2, 5.9, 1.8], 54],          // 1 · la autoescala: gira y sube a la vez
  [[-1.4, 5.6, -11.2], [-6.4, 6.8, 1.6], 56],          // 2 · la autoescala: un movimiento cada vez
  [[-0.2, 2.3, -4.2], [0.75, 0.6, -1.2], 40],          // 3 · el hidrante bajo tierra
  [[1.3, 2.1, -4.4], [2.55, 0.95, -1.3], 40],          // 4 · el hidrante de columna
  [[3.75, 1.55, 2.35], [4.4, 0.85, 4.5], 38],          // 5 · la máscara de filtros, en el banco
  [[4.4, 1.35, 1.75], [5.45, 0.45, 3.75], 36],         // 6 · las botas
  [[5.5, 1.9, -0.3], [6.4, 0.6, 2.0], 40],             // 7 · el racor
  [[8.6, 3.2, -4.6], [12.6, 3.3, 6.0], 46],            // 8 · el depósito de agua
  [[8.2, 1.6, 3.0], [8.9, 1.2, 5.9], 38],              // 9 · los guantes aislantes
  [[8.5, 1.8, -2.9], [7.3, 1.15, 0.3], 44],             // 10 · la lanza
];
function camKeys() {
  const k = (t, p, q, fov) => [t, [p[0], p[1], p[2], q[0], q[1], q[2], fov]];
  const drift = (p, q, f) => p.map((v, i) => v + (q[i] - v) * f);
  const B = BOOT0;
  const K = [
    k(0, [B.x - 0.75, 0.5, B.z - 1.45], [B.x + 0.02, 0.24, B.z], 32),                     // la bota, de cerca (plano cerrado a propósito)
    k(T.examen, [B.x - 0.85, 0.62, B.z - 1.65], [B.x + 0.02, 0.26, B.z], 33),
    k(T.unica + 0.2, [2.8, 5.2, -9.8], [-0.5, 2.6, 4.0], 48),                              // se abre: el parque entero
  ];
  for (let i = 1; i <= 10; i++) {                       // llega al objeto al decir la norma y se queda (acercándose un poco) hasta la siguiente
    const [p, q, f] = SHOT[i - 1], t0 = T['n' + i], t1 = i < 10 ? T['n' + (i + 1)] : T.n11;
    K.push(k(t0 - 0.1, p, q, f), k(t1 - 0.45, drift(p, q, 0.07), q, f - 1));
  }
  K.push(k(T.cuantas + 0.5, [2.6, 7.5, -13.0], [1.0, 2.6, 3.0], 50), k(T.end, [1.8, 10.5, -16.0], [1.0, 3.0, 3.0], 52));
  for (let i = 1; i < K.length; i++) K[i][0] = Math.max(K[i][0], K[i - 1][0] + 0.25);
  return K;
}
function hermite(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1].slice();
  if (t >= keys[n - 1][0]) return keys[n - 1][1].slice();
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const D = keys[0][1].length, out = [];
  const slope = (j, c) => (keys[j + 1][1][c] - keys[j][1][c]) / (keys[j + 1][0] - keys[j][0]);
  const tang = (j, c) => { if (j === 0 || j === n - 1) return 0; const a = slope(j - 1, c), b = slope(j, c); if (a * b <= 0) return 0; const m = (a + b) / 2, lim = 3 * Math.min(Math.abs(a), Math.abs(b)); return Math.sign(m) * Math.min(Math.abs(m), lim); };
  const t0 = keys[i][0], h = keys[i + 1][0] - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  for (let c = 0; c < D; c++) { const v0 = keys[i][1][c], v1 = keys[i + 1][1][c]; out.push((2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * h * tang(i, c) + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * h * tang(i + 1, c)); }
  return out;
}
const _m = new THREE.Matrix4();
function pose(p, tgt, fov) { _m.lookAt(p, tgt, V(0, 1, 0)); return { p: p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(_m), fov, focus: p.distanceTo(tgt), ap: 0 }; }
function camAt(t) {
  if (window.COVER_CAM && window.COVER_T !== undefined) { const c = window.COVER_CAM; return pose(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); }
  const v = hermite(KH, t), s = Math.min(1, Math.hypot(v[0] - v[3], v[1] - v[4], v[2] - v[5]) / 2);
  return pose(V(v[0] + 0.012 * s * Math.sin(t * 0.7), v[1] + 0.01 * s * Math.sin(t * 0.53 + 1), v[2]), V(v[3], v[4], v[5]), v[6]);
}
function subframes(t) {
  const a = camAt(t - 1 / 240), b = camAt(t + 1 / 240);
  const ang2 = a.q.angleTo(b.q), mv = a.p.distanceTo(b.p) / Math.max(0.5, (a.focus + b.focus) / 2);
  return Math.max(1, Math.min(4, Math.ceil((ang2 + mv) * H2 / (a.fov * Math.PI / 180) / 22)));
}

// ------------------------------------------------------------------ estado de la escena en t (todo depende solo de t)
const pulse = (t, t0, w = 0.35) => Math.exp(-Math.pow((t - t0) / w, 2));
let TIMED = [];
function nIdx(t) { for (let i = 10; i >= 1; i--) if (t >= T['n' + i] - 0.1) return i <= 10 && t < T.n11 - 0.15 ? i : 0; return 0; }
function update(t) {
  const P0 = camAt(t);
  cam.position.copy(P0.p); cam.quaternion.copy(P0.q); cam.fov = P0.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  dof.enabled = false;                                   // todo nítido (Javi, 1 dic): sin profundidad de campo
  for (const u of TIMED) u.uTime.value = t;
  const ph = (t * 2.6) % 1, on = (ph < 0.12 || (ph > 0.24 && ph < 0.36)) ? 1 : 0;
  beacons.forEach((m, j) => m.material.color.setRGB(0.25 * (1 + 4 * on * (j === 0 ? 1 : 0.4)), 0.5 * (1 + 4 * on), 2.4 * (0.4 + 2.2 * on)));
  LT.userData.pl.intensity = 2 + 18 * on;
  for (const q of people) q.pose(t);
  for (const tr of trees) { const c = tr.userData.crown, sd = tr.userData.seed; c.rotation.z = 0.025 * Math.sin(t * 1.3 + sd) + 0.012 * Math.sin(t * 3.1 + sd * 2); c.rotation.x = 0.018 * Math.sin(t * 1.1 + sd * 1.7); }
  poseLadder(t);
  LT.updateMatrixWorld(true);
  ladder.bk.updateMatrixWorld(true);
  SPOT[0] = ladder.bk.localToWorld(V(0.35, 0.2, 0)); SPOT[1] = SPOT[0];
  // F2 gira la cabeza siguiendo la escalera (respira)
  F2.G.rotation.y = -Math.atan2(-1, -0.5) + 0.04 * Math.sin(t * 0.8);
}

// ------------------------------------------------------------------ la capa 2D
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const CODEY = 565;
function codePlate(i, a, pop) {       // el código, enorme: «UNE-EN 14043:2014» con su número de orden
  if (a <= 0.01) return;
  const [pre, num, yr] = NORMAS[i], col = NCOL[i];
  g.save(); g.globalAlpha = cl(a); g.translate(540, CODEY); const s = (0.82 + 0.18 * bk(cl(a * 1.2))) * pop; g.scale(s, s);
  g.font = '400 112px Bebas'; const w1 = g.measureText(pre + ' ').width, w2 = g.measureText(num).width; g.font = '400 64px Bebas'; const w3 = g.measureText(':' + yr).width;
  const W = 120 + w1 + w2 + w3 + 50, x0 = -W / 2;
  rr(x0, -88, W, 176, 40); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.strokeStyle = col; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 30; g.stroke(); g.shadowBlur = 0;
  g.beginPath(); g.arc(x0 + 66, 0, 42, 0, 7); g.fillStyle = col; g.fill();
  txt(String(i + 1), x0 + 66, 20, 60, '#0A0C10', 400, 'center', 'Bebas');
  txt(pre, x0 + 120, 40, 112, 'rgba(244,246,248,0.78)', 400, 'left', 'Bebas');
  txt(num, x0 + 120 + w1, 40, 112, '#FFFFFF', 400, 'left', 'Bebas');
  txt(':' + yr, x0 + 120 + w1 + w2 + 6, 40, 64, col, 400, 'left', 'Bebas');
  g.restore();
}
function spotRing(P, col, a, t, t0) {  // el objeto «se enciende»: anillo que late encima y línea hasta el código
  if (a <= 0.01 || !P) return;
  const q = proj(P); if (!q.ok) return;
  g.save(); g.globalAlpha = cl(a);
  const ly = CODEY + 88, lx = cl(q.x, 160, 920);
  if (q.y > ly + 60) { g.strokeStyle = col; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(540 + (lx - 540) * 0.3, ly); g.lineTo(q.x, q.y - 70); g.stroke(); g.setLineDash([]); }
  const r = 58 + 14 * Math.sin((t - t0) * 6), boom = pr(t, t0, 0.5);
  g.shadowColor = col; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.stroke();
  if (boom < 1) { g.globalAlpha = cl(a) * (1 - boom); g.lineWidth = 5; g.beginPath(); g.arc(q.x, q.y, 60 + 160 * eO(boom), 0, 7); g.stroke(); }
  g.restore();
}
function counter(t) {                 // abajo: las diez, que se van llenando
  const a = sm(T.n1 - 0.3, T.n1, t) * (1 - sm(T.cuantas - 0.3, T.cuantas, t)); if (a <= 0.01) return;
  const n = nIdx(t), done = Math.max(0, n);
  g.save(); g.globalAlpha = a; g.translate(540, 1690);
  rr(-420, -62, 840, 124, 40); g.fillStyle = 'rgba(8,10,14,0.82)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; g.stroke();
  for (let i = 0; i < 10; i++) {
    const x = -330 + i * 58, onI = i < done, cur = i === done - 1, k = cur ? 1 + 0.3 * pulse(t, T['n' + (i + 1)], 0.2) : 1;
    g.beginPath(); g.arc(x, 0, 21 * k, 0, 7); g.fillStyle = onI ? NCOL[i] : 'rgba(255,255,255,0.12)'; g.fill();
    if (onI) txt(String(i + 1), x, 10, 28, '#0A0C10', 400, 'center', 'Bebas');
  }
  txt(`${done}/10`, 345, 22, 66, '#FFFFFF', 400, 'center', 'Bebas');
  g.restore();
}
function hookLens(t) {                // la lupa: la etiqueta de dentro de la bota, con su número
  const a1 = sm(T.numero - 0.25, T.numero + 0.1, t) * (1 - sm(T.unica - 0.25, T.unica + 0.05, t));
  const a2 = sm(T.n6 - 0.15, T.n6 + 0.15, t) * (1 - sm(T.n7 - 0.25, T.n7 - 0.05, t));
  const a = Math.max(a1, a2); if (a <= 0.01) return;
  const q = proj(SPOT[5]); if (!q.ok) return;
  const X = 540, Y = a2 > a1 ? 880 : 960, R = 230, s = (a2 > a1 ? 0.8 : 1) * (0.7 + 0.3 * bk(cl(a * 1.2)));
  g.save(); g.globalAlpha = a;
  g.strokeStyle = 'rgba(190,230,255,0.55)'; g.lineWidth = 3;
  const ang = Math.atan2(q.y - Y, q.x - X);
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(X + Math.cos(ang + d * 1.25) * R * s, Y + Math.sin(ang + d * 1.25) * R * s); g.lineTo(q.x, q.y); g.stroke(); }
  g.translate(X, Y); g.scale(s, s);
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = 'rgba(10,14,20,0.55)'; g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, R - 6, 0, 7); g.clip();
  g.fillStyle = '#17181a'; g.fillRect(-R, -R, 2 * R, 2 * R);            // la piel de la bota, ampliada
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${(0.02 + 0.03 * rnd(i)).toFixed(3)})`; g.fillRect(-R + rnd(i * 3.1) * 2 * R, -R + rnd(i * 7.7) * 2 * R, 3, 2); }
  g.rotate(-0.06); rr(-170, -105, 340, 210, 10); g.fillStyle = '#f2f0ea'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.setLineDash([8, 7]); rr(-158, -93, 316, 186, 6); g.stroke(); g.setLineDash([]);
  const glow = 0.5 + 0.5 * Math.sin(t * 7);
  g.shadowColor = '#FF8A3D'; g.shadowBlur = 10 + 16 * glow;
  txt('EN 15090', 0, 6, 84, '#16120c', 400, 'center', 'Bebas');
  g.shadowBlur = 0; txt(':2012', 0, 70, 48, '#7a3c12', 400, 'center', 'Bebas');
  g.restore();
  g.lineWidth = 16; g.strokeStyle = '#2a2d33'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
  g.lineWidth = 4; g.strokeStyle = 'rgba(220,240,255,0.7)'; g.beginPath(); g.arc(0, 0, R - 10, -2.6, -1.4); g.stroke();
  g.restore();
}
function punchText(words, key, a, y, col) {     // rótulo de 3–5 palabras, con la palabra clave subrayada
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  g.font = '400 104px Bebas'; const sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), W = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  rr(-W / 2 - 40, -92, W + 80, 150, 30); g.fillStyle = 'rgba(8,10,14,0.82)'; g.fill();
  let x = -W / 2;
  words.forEach((w, i) => { const k = w === key; txt(w, x, 18, 104, k ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (k) { g.fillStyle = col; g.fillRect(x, 34, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
function hookText(t) {
  const w1 = sm(-1, 0, t) * (1 - sm(T.esta - 0.2, T.esta - 0.02, t));
  const w2 = sm(T.esta - 0.1, T.esta + 0.08, t) * (1 - sm(T.cae - 0.2, T.cae - 0.02, t));
  const w3 = sm(T.cae - 0.1, T.cae + 0.08, t) * (1 - sm(T.unica - 0.25, T.unica - 0.05, t));
  punchText(['SI', 'OPOSITAS', 'A', 'BOMBERO…'], 'BOMBERO…', w1, 1440, GOLD2);
  punchText(['ESTA', 'BOTA', 'LLEVA', 'UN', 'NÚMERO'], 'NÚMERO', w2, 1440, GOLD2);
  punchText(['Y', 'CAE', 'EN', 'TU', 'EXAMEN'], 'EXAMEN', w3, 1440, RED2);
}
function summaryList(t) {             // ¿cuántas te sabías? las diez, en lista
  const a = sm(T.cuantas - 0.2, T.cuantas + 0.15, t) * (1 - sm(T.compartir - 0.3, T.compartir - 0.05, t)); if (a <= 0.01) return;
  const X = 80, Y = 470, Wd = 920, Hd = 1150;
  g.save(); g.globalAlpha = a;
  rr(X, Y, Wd, Hd, 40); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 3; g.stroke();
  txt('¿CUÁNTAS TE SABÍAS?', 540, Y + 100, 86, GOLD2, 400, 'center', 'Bebas');
  NORMAS.forEach(([pre, num, yr], i) => {
    const y = Y + 190 + i * 80, k = eO(pr(t, T.cuantas + 0.05 * i, 0.3));
    g.save(); g.globalAlpha = a * k; g.translate(40 * (1 - k), 0);
    g.beginPath(); g.arc(X + 80, y - 14, 25, 0, 7); g.fillStyle = NCOL[i]; g.fill(); txt(String(i + 1), X + 80, y - 3, 34, '#0A0C10', 400, 'center', 'Bebas');
    txt(`${pre} ${num}`, X + 130, y + 6, 62, '#F4F6F8', 400, 'left', 'Bebas');
    txt(':' + yr, X + Wd - 60, y + 6, 50, 'rgba(226,232,240,0.6)', 400, 'right', 'Bebas');
    g.restore();
  });
  const ce = sm(T.comenta - 0.1, T.comenta + 0.15, t);
  if (ce > 0.01) { g.save(); g.globalAlpha = a * ce; g.translate(540, Y + Hd + 90); g.scale(0.85 + 0.15 * bk(ce), 0.85 + 0.15 * bk(ce)); rr(-360, -56, 720, 112, 56); g.fillStyle = 'rgba(8,10,14,0.94)'; g.fill(); g.strokeStyle = GOLD2; g.lineWidth = 6; g.stroke(); txt('💬  COMENTA:  ___ / 10', 0, 22, 62, '#F2F5F8', 400, 'center', 'Bebas'); g.restore(); }
  g.restore();
}
function saveIcon(t) {                // ¡guárdalo! el marcador que se rellena
  const a = sm(T.compartir - 0.15, T.compartir + 0.1, t) * (1 - sm(T.marca - 0.6, T.marca - 0.35, t)); if (a <= 0.01) return;
  const f = e3(pr(t, T.compartir + 0.15, 0.5)), s = (0.7 + 0.3 * bk(cl(a * 1.3))) * (1 + 0.12 * pulse(t, T.compartir + 0.65, 0.15));
  g.save(); g.globalAlpha = a; g.translate(540, 900); g.scale(s, s);
  const path = () => { g.beginPath(); g.moveTo(-120, -170); g.lineTo(120, -170); g.lineTo(120, 170); g.lineTo(0, 80); g.lineTo(-120, 170); g.closePath(); };
  path(); g.fillStyle = 'rgba(8,10,14,0.85)'; g.fill();
  g.save(); path(); g.clip(); g.fillStyle = GOLD2; g.fillRect(-130, 180 - 360 * f, 260, 360 * f); g.restore();
  path(); g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = GOLD2; g.shadowColor = GOLD2; g.shadowBlur = 30; g.stroke();
  g.restore();
  g.save(); g.globalAlpha = a * sm(T.compartir + 0.1, T.compartir + 0.4, t); txt('GUÁRDALO PARA REPASAR', 540, 1180, 84, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
}
function closingElite(t) {            // la placa de ÉLITE BOMBEROS
  const a = sm(T.marca - 0.35, T.marca - 0.05, t); if (a <= 0.01) return;
  g.save(); g.globalAlpha = a;
  const hg = g.createRadialGradient(540, 900, 50, 540, 900, 640); hg.addColorStop(0, 'rgba(255,122,47,0.45)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.fillRect(0, 300, W2, 1200);
  txt('ESTE TEMA LO TENEMOS EN', 540, 700, 62, '#FFFFFF', 400, 'center', 'Bebas');
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.1, 0.55))) * (1 + 0.06 * pulse(t, T.bomberos + 0.1, 0.2));
  g.save(); g.translate(540, 880); g.scale(s, s);
  g.font = '400 140px Bebas'; const tw = g.measureText('ÉLITE BOMBEROS').width, pw = tw + 110, ph = 210;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.shadowColor = 'rgba(255,122,47,0.9)'; g.shadowBlur = 60; g.fill(); g.shadowBlur = 0;
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, 50, 140, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  g.globalAlpha = a * sm(T.marca + 0.5, T.marca + 0.9, t);
  txt('enlace en la bio', 540, 1080, 44, 'rgba(226,232,240,0.85)', 600, 'center');
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2);
  const COV = window.COVER_T !== undefined;
  hookText(t);
  hookLens(t);
  const n = nIdx(t);
  if (n > 0) {
    const i = n - 1, t0 = T['n' + n], t1 = n < 10 ? T['n' + (n + 1)] : T.n11;
    const a = sm(t0 - 0.12, t0 + 0.06, t) * (1 - sm(t1 - 0.22, t1 - 0.08, t));
    spotRing(SPOT[i], NCOL[i], a, t, t0);
    codePlate(i, a, 1 + 0.08 * pulse(t, t0 + 0.1, 0.14));
  }
  counter(t);
  // «y no es la única»: las diez, por ahora en blanco
  const ua = sm(T.unica - 0.1, T.unica + 0.2, t) * (1 - sm(T.n1 - 0.3, T.n1 - 0.05, t));
  if (ua > 0.01) { g.save(); g.globalAlpha = ua; const s = 0.8 + 0.2 * bk(ua); g.translate(540, 700); g.scale(s, s); rr(-330, -90, 660, 180, 44); g.fillStyle = 'rgba(8,10,14,0.85)'; g.fill(); g.strokeStyle = GOLD2; g.lineWidth = 6; g.stroke(); txt('10 NORMAS', 0, 40, 120, GOLD2, 400, 'center', 'Bebas'); g.restore(); }
  summaryList(t);
  saveIcon(t);
  closingElite(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma
window.renderAt = async t => {
  const N = 1;                                           // sin estelas ni subfotogramas (Javi, 1 dic)
  renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 1); renderer.clear();
  for (let k = 0; k < N; k++) {
    update(N === 1 ? t : t + (k / (N - 1) - 0.5) / 120);
    composer.render();
    accMat.uniforms.tSrc.value = composer.readBuffer.texture; accMat.uniforms.uW.value = 1 / N;
    renderer.setRenderTarget(accRT); renderer.autoClear = false; renderer.render(accScene, quadCam); renderer.autoClear = true;
  }
  if (N > 1) update(t);
  finMat.uniforms.tSrc.value = accRT.texture; finMat.uniforms.uTime.value = t;
  const fl = Math.max(...[T.unica, T.cuantas, T.marca].map(t0 => cl(1 - Math.abs((t - t0 + 0.05) / 0.18))));
  finMat.uniforms.uFlash.value = 0; finMat.uniforms.uFlashCol.value.setRGB(1.0, 0.92, 0.8);
  const sumK = sm(T.cuantas - 0.2, T.cuantas + 0.2, t);
  finMat.uniforms.uDim.value = mx(1, 0.55, sumK) * mx(1, 0.8, sm(T.compartir - 0.3, T.compartir, t)) * mx(1, 0.8, sm(T.marca - 0.3, T.marca, t)) * (1 - sm(T.end - 0.3, T.end, t));   // sin fundido de entrada: la bota desde el primer fotograma
  finMat.uniforms.uCA.value = 0;
  renderer.setRenderTarget(null); renderer.render(finScene, quadCam);
  await overlay(t);
};
window.__cam = t => { const P0 = camAt(t); return [P0.p.x, P0.p.y, P0.p.z].map(v => +v.toFixed(2)).concat([+P0.fov.toFixed(1)]); };
window.__T = () => T;
window.renderCover = () => window.renderAt(window.COVER_T ?? 1.4);

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    NOISE = noiseTex();
    buildWorld();
    world.updateMatrixWorld(true);
    scene.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.uTime && !TIMED.includes(u)) TIMED.push(u); });
    setupTimes();
    update(0);
    bloom.enabled = false;                                  // sin brillos (Javi, 1 dic)
    renderer.compile(scene, cam);
    window.DBG = { scene, renderer, dof, finMat, world, cam, THREE, update, outside: world };
    window.READY3D = true;
  } catch (e) { window.failed = 'normas: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
