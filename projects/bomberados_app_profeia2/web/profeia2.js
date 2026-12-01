// «DÍA 2/7 · Profe IA» (anuncio de la app, guion de Adrián, Notion «MARTES 1» vídeo 1).
// Una montaña de manuales se derrumba hacia la cámara mientras corre el contador de la búsqueda; con «¡Pregúntale!» todo se
// congela en el aire y aparece el orbe del asistente. Con piezas RECORTADAS de la grabación real (app/: la pregunta escrita,
// la burbuja enviada, «pensando», la respuesta, la fuente con su página y la página del manual), no la pantalla tal cual:
// la página sale volando de uno de los manuales congelados. Luego el orbe salta entre IVASPE, CEIS y cualquier otro manual,
// compara BOE y Estatuto, y los manuales se ordenan solos en una estantería. Motor de projects/bomberados_fomo/web/fomo.js.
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


// ------------------------------------------------------------------ el mundo: la montaña de manuales, el orbe del Profe IA,
// los tres manuales (S1), BOE y Estatuto (S2) y la estantería
const world = new THREE.Group(); scene.add(world);
cam.far = 200; cam.updateProjectionMatrix(); dofMat.uniforms.uFar.value = 200;
const TL = new THREE.TextureLoader();
async function tex(src) { const t = await TL.loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function put(geo, mat, x, y, z, parent = world) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

const NB = 36, BW = 0.36, BH = 0.5, BD = 0.075;          // libros de la montaña (ancho, alto, grosor)
const TOWER = V(0, 0, -1.3);                              // base de la torre de manuales
const O1 = V(0, 1.42, 0);                                 // donde aparece el orbe (en medio de los libros congelados)
const S1X = 8, S2X = -8;                                  // estaciones: los tres manuales (S1) y BOE / Estatuto (S2)
const SHELF_Z = -2.5, SHELF_Y = [1.34, 0.72, 0.1], SHELF_N = 12, SHELF_DX = 0.09;
const COVERS = [
  ['#1f3a7a', 'MANUAL DEL', 'BOMBERO', 'TOMO 1'], ['#8a1c22', 'MANUAL DEL', 'BOMBERO', 'TOMO 2'], ['#1e6b3a', 'TEMARIO', 'ESPECÍFICO', ''],
  ['#6b4a2a', 'LEGISLACIÓN', 'BÁSICA', ''], ['#2b2f3a', 'MATERIAS', 'PELIGROSAS', ''], ['#5a2d7a', 'HIDRÁULICA', 'TEMA 7', ''],
  ['#b5591b', 'RESCATE', 'TEMA 12', ''], ['#245d73', 'NORMATIVA', 'PCI', ''], ['#5c1a1a', 'INCENDIOS', 'TEMA 3', ''], ['#3d4a1e', 'CONSTRUCCIÓN', 'TEMA 9', ''],
];
const HEROC = [['#1f3a7a', 'MANUAL', 'IVASPE', ''], ['#8a1c22', 'MANUAL', 'CEIS', ''], ['#2b2f3a', 'CUALQUIER OTRO', 'MANUAL', '']];
let ORB, ORBU, HALO, ORBL, BOOKS = [], HERO = [], DOCS = [], DOCHL = [], DUST;

function coverTex(c) {
  return canvasTex(512, 712, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, shade(c[0], 1.3)); gr.addColorStop(1, shade(c[0], 0.65));
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, 30, h); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(30, 0, 6, h);
    x.strokeStyle = 'rgba(255,214,92,0.9)'; x.lineWidth = 7; x.strokeRect(70, 58, w - 120, h - 116);
    x.lineWidth = 2; x.strokeRect(86, 74, w - 152, h - 148);
    x.textAlign = 'center'; x.fillStyle = '#FFFFFF';
    fitText(x, c[1], w - 200, 74, 'Bebas'); x.fillText(c[1], w / 2 + 14, 220);
    x.fillStyle = '#FFD65C'; fitText(x, c[2], w - 190, 118, 'Bebas'); x.fillText(c[2], w / 2 + 14, 338);
    if (c[3]) { x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = '400 58px Bebas'; x.fillText(c[3], w / 2 + 14, 604); }
    flameIcon(x, w / 2 + 14, 478, 0.95);
  }, { aniso: 8 });
}
function spineTex(c) {
  return canvasTex(128, 712, (x, w, h) => {
    x.fillStyle = shade(c[0], 0.9); x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,214,92,0.9)'; x.fillRect(0, 44, w, 9); x.fillRect(0, h - 53, w, 9);
    x.save(); x.translate(w / 2, h / 2); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.fillStyle = '#FFFFFF';
    const s = (c[1] + ' ' + c[2]).trim(); fitText(x, s, h - 170, 66, 'Bebas'); x.fillText(s, 0, 22); x.restore();
  }, { aniso: 8 });
}
function pagesTex(vertical) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#CFC5AE'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) { x.fillStyle = `rgba(110,92,64,${0.07 + 0.13 * rnd(i * 3.3)})`; const p = i / 110 * 256; if (vertical) x.fillRect(p, 0, 1.1, h); else x.fillRect(0, p, w, 1.1); }
  });
}
function bookMats(c, PV, PH) {
  const S = o => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.0, ...o });
  const cover = S({ map: coverTex(c), roughness: 0.42 });
  return [S({ map: PV, roughness: 0.85 }), S({ map: spineTex(c) }), S({ map: PH, roughness: 0.85 }), S({ map: PH, roughness: 0.85 }), cover, S({ color: new THREE.Color(shade(c[0], 0.6)) })];
}
// la página del documento (BOE / Estatuto): papel con renglones; hl = la capa naranja con las diferencias
const HLROWS = [[3, 0.9], [7, 0.7], [12, 0.85], [16, 0.6]];
function docRowY(i) { return 250 + 38 * (1 + Math.floor(i / 5)) + 30 * i; }      // altura (px del lienzo 930) del renglón i
function docTex(title, sub, seed, hl) {
  return canvasTex(660, 930, (x, w, h) => {
    if (!hl) {
      x.fillStyle = '#E2DCCD'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#16181d'; x.textAlign = 'left'; x.font = '400 104px Bebas'; x.fillText(title, 50, 128);
      x.font = '700 25px Inter'; x.fillStyle = '#6a6e78'; x.fillText(sub, 54, 172);
      x.fillStyle = '#c8371f'; x.fillRect(50, 196, w - 100, 6);
    }
    for (let i = 0; i < 20; i++) {
      const y = docRowY(i);
      if (i % 5 === 0 && !hl) { x.fillStyle = '#16181d'; x.font = '700 24px Inter'; x.fillText(`Artículo ${seed + i / 5 + 1}`, 50, y - 30); }
      const len = (w - 100) * (i % 5 === 4 ? 0.45 : 0.72 + 0.28 * rnd(seed * 7 + i * 1.3));
      const H = HLROWS.find(r => r[0] === i);
      if (!hl) { x.fillStyle = 'rgba(22,24,29,0.32)'; x.fillRect(50, y - 6, len, 10); }
      else if (H) { x.fillStyle = 'rgba(255,122,26,0.62)'; x.fillRect(42, y - 16, len * H[1] + 16, 30); }
    }
  });
}

// el orbe del asistente (como el de la app: degradado cónico de colores con brillo blanco)
const ORBV = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
const ORBF = `uniform float uTime, uBright; varying vec3 vN; varying vec3 vV;
vec3 hsv(float h, float s, float v){ vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return v * mix(vec3(1.0), k, s); }
void main(){
  vec3 n = normalize(vN);
  float a = atan(n.y, n.x) / 6.2831 + uTime * 0.11 + 0.07 * sin(n.y * 3.0 + uTime * 1.3) + 0.05 * sin(n.x * 4.0 - uTime);
  float r = length(n.xy);
  vec3 c = hsv(a, 0.95 - 0.45 * exp(-r * r * 10.0), 1.0);
  c = mix(c, vec3(1.0), pow(max(dot(n, normalize(vec3(0.35, 0.3, 1.0))), 0.0), 18.0) * 0.6);
  c *= 0.75 + 0.25 * smoothstep(1.0, 0.6, r);
  gl_FragColor = vec4(c * uBright, 1.0);
}`;

async function buildWorld() {
  scene.background = new THREE.Color(0x06070a); scene.fog = new THREE.FogExp2(0x06070a, 0.045);
  world.add(new THREE.HemisphereLight(0x8a96b8, 0x1a120c, 0.35));
  const key = new THREE.SpotLight(0xffc48a, 42, 0, 0.55, 0.7, 1.4); key.position.set(-2.2, 4.6, 3.2); key.target.position.set(0, 1.2, -0.8);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; world.add(key, key.target);
  const rim = new THREE.SpotLight(0x48d6ff, 45, 0, 0.6, 0.7, 1.4); rim.position.set(2.6, 3.6, -4.2); rim.target.position.set(0, 1.2, -0.5); world.add(rim, rim.target);
  const warm = new THREE.PointLight(0xff7a2a, 6, 0, 2); warm.position.set(-1.6, 0.6, 1.2); world.add(warm);
  const floor = put(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.32, metalness: 0.35 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
  // los libros
  const PV = pagesTex(true), PH = pagesTex(false);
  const CM = COVERS.map(c => bookMats(c, PV, PH));
  const geo = new THREE.BoxGeometry(BW, BH, BD);
  for (let i = 0; i < NB; i++) {
    const m = new THREE.Mesh(geo, CM[i % CM.length]); m.castShadow = m.receiveShadow = true;
    m.scale.set(0.92 + 0.16 * rnd(i * 2.1), 0.9 + 0.18 * rnd(i * 4.7), 0.85 + 0.3 * rnd(i * 6.3));
    world.add(m); BOOKS.push({ m, i });
  }
  // la estantería
  const wood = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.6 }), woodD = new THREE.MeshStandardMaterial({ color: 0x150f0b, roughness: 0.8 });
  const SW = SHELF_N * SHELF_DX + 0.08;
  put(new THREE.BoxGeometry(0.05, 2.06, 0.42), wood, -SW / 2 - 0.025, 1.03, SHELF_Z);
  put(new THREE.BoxGeometry(0.05, 2.06, 0.42), wood, SW / 2 + 0.025, 1.03, SHELF_Z);
  put(new THREE.BoxGeometry(SW + 0.1, 2.06, 0.03), woodD, 0, 1.03, SHELF_Z - 0.2);
  for (const y of [...SHELF_Y, 1.96]) {
    put(new THREE.BoxGeometry(SW, 0.04, 0.42), wood, 0, y - 0.02, SHELF_Z);
    const led = new THREE.Mesh(new THREE.BoxGeometry(SW - 0.02, 0.008, 0.01), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.55, 0.2).multiplyScalar(3) }));
    led.position.set(0, y + 0.58, SHELF_Z + 0.19); if (y < 1.9) world.add(led);
  }
  const shL = new THREE.PointLight(0xffa050, 5, 4, 2); shL.position.set(0, 1.3, SHELF_Z + 0.9); world.add(shL);
  // los tres manuales (S1)
  HEROC.forEach(c => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.085), bookMats(c, PV, PH)); m.castShadow = true;
    world.add(m); HERO.push(m);
  });
  const s1 = new THREE.SpotLight(0xffd2a0, 55, 0, 0.5, 0.7, 1.4); s1.position.set(S1X + 1.5, 4, 3); s1.target.position.set(S1X, 1.2, 0); world.add(s1, s1.target);
  const s1b = new THREE.SpotLight(0x48d6ff, 30, 0, 0.6, 0.7, 1.4); s1b.position.set(S1X - 2, 3, -2.5); s1b.target.position.set(S1X, 1.2, 0); world.add(s1b, s1b.target);
  // BOE y Estatuto (S2)
  [['BOE', 'LEGISLACIÓN Y NORMATIVA ESTATAL', 3], ['ESTATUTO', 'DE AUTONOMÍA', 11]].forEach(([ti, su, sd]) => {
    const d = new THREE.Group(); world.add(d); DOCS.push(d);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.008), [0, 1, 2, 3, 4, 5].map(f => f === 4 ? new THREE.MeshStandardMaterial({ map: docTex(ti, su, sd, false), roughness: 0.7 }) : new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.8 })));
    p.castShadow = true; d.add(p);
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.85), new THREE.MeshBasicMaterial({ map: docTex(ti, su, sd, true), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    hl.position.z = 0.0055; d.add(hl); DOCHL.push(hl);
  });
  const s2 = new THREE.SpotLight(0xfff0dc, 16, 0, 0.55, 0.7, 1.4); s2.position.set(S2X - 1.2, 4, 3.2); s2.target.position.set(S2X, 1.2, 0); world.add(s2, s2.target);
  // el orbe
  ORBU = { uTime: { value: 0 }, uBright: { value: 1.7 } };
  ORB = new THREE.Mesh(new THREE.SphereGeometry(0.13, 64, 48), new THREE.ShaderMaterial({ uniforms: ORBU, vertexShader: ORBV, fragmentShader: ORBF }));
  world.add(ORB);
  HALO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uA: { value: 1 }, uTime: ORBU.uTime }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uA, uTime; varying vec2 vUv; vec3 hsv(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
    void main(){ vec2 d = vUv - 0.5; float r = length(d) * 2.0; float a = exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r);
      vec3 c = mix(vec3(1.0), hsv(atan(d.y, d.x) / 6.2831 + uTime * 0.11), 0.85); gl_FragColor = vec4(c * a * uA * 0.22, 0.0); }` }));
  HALO.renderOrder = 20; world.add(HALO);
  ORBL = new THREE.PointLight(0xc080ff, 0, 2.5, 2); world.add(ORBL);
  DUST = new Parts(240, { life: 6, rise: 0.1, acc: 0, size: 0.022, grow: 0.2, turb: 0.25, rot: 0, edge: 0.5, add: true, c: [[2.0, 1.3, 0.6], [1.5, 0.9, 0.4], [1.0, 0.6, 0.3], [0.4, 0.2, 0.1]], seed: 41, extent: [3, 2, 3], order: 13 });
  DUST.at(0, 1.6, -0.4); world.add(DUST.mesh);
  setupBooks();
}

// ------------------------------------------------------------------ la montaña: torre (τ=0) → nube congelada (pf) → estantería
let TAU, TAUF;
function setupBooks() {
  // nube alrededor del orbe, sin tapar la línea cámara-orbe; los libros se separan un poco entre sí
  const camP = V(0, 1.4, 1.75), P = [];
  for (let i = 0; i < NB; i++) P.push(V((rnd(i * 3.1 + 5) - 0.5) * 1.6, O1.y + (rnd(i * 5.9 + 2) - 0.5) * 2.2, -1.55 + rnd(i * 8.3 + 1) * 1.5));
  for (let it = 0; it < 60; it++) {
    for (let i = 0; i < NB; i++) {
      for (let j = 0; j < NB; j++) if (i !== j) { const d = P[i].clone().sub(P[j]); const L = d.length(); if (L < 0.42) P[i].add(d.normalize().multiplyScalar((0.42 - L) * 0.5)); }
      const toO = O1.clone().sub(camP).normalize(), toP = P[i].clone().sub(camP), along = toP.dot(toO);
      const perp = toP.clone().sub(toO.clone().multiplyScalar(along)), need = Math.tan(0.27) * along;
      if (along > 0 && perp.length() < need) P[i].add(perp.normalize().multiplyScalar(need - perp.length() + 0.01));
      P[i].z = cl(P[i].z, -1.65, 0.1); P[i].y = cl(P[i].y, 0.3, 2.6);
    }
  }
  BOOKS.forEach((B, i) => {
    B.h = 0.04 + i * BD * 1.02 + BD / 2;
    B.jx = (rnd(i * 1.3) - 0.5) * 0.05; B.ry = (rnd(i * 2.9) - 0.5) * 0.12; B.rz = Math.PI / 2 + (rnd(i * 3.7) - 0.5) * 0.5;
    B.pf = P[i]; B.ef = V((rnd(i * 4.4) - 0.5) * 3.2, (rnd(i * 7.7) - 0.5) * 3.2, (rnd(i * 9.1) - 0.5) * 2.4);
    B.us = 0.12 + 0.62 * (1 - i / (NB - 1));                   // los de arriba se separan antes
    B.slot = V(-((SHELF_N - 1) / 2) * SHELF_DX + (i % SHELF_N) * SHELF_DX, SHELF_Y[Math.floor(i / SHELF_N)] + BH * B.m.scale.y / 2 + 0.001, SHELF_Z + 0.03);
    B.ph = rnd(i * 5.5) * 6.28;
  });
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function bookAt(B, t) {
  const i = B.i, m = B.m;
  const u = cl(TAU(t) / TAUF);
  const th = 1.05 * Math.pow(u, 1.5);                           // la torre se vuelca hacia la cámara
  const y0 = B.h * Math.cos(th), z0 = TOWER.z + B.h * Math.sin(th);
  const k = sm(B.us, 1, u), ke = k;
  const pos = V(mx(TOWER.x + B.jx, B.pf.x, ke), mx(y0, B.pf.y, ke) + 0.35 * Math.sin(Math.PI * k) * (1 - B.us), mx(z0, B.pf.z, ke) + 0.25 * Math.sin(Math.PI * k));
  let ex = mx(-Math.PI / 2 + th, B.ef.x, ke), ey = mx(B.ry, B.ef.y, ke), ez = mx(B.rz, B.ef.z, ke);
  // congelados: flotan
  const fl = sm(T.preguntale, T.preguntale + 1.2, t);
  pos.y += fl * 0.018 * Math.sin(t * 0.9 + B.ph); pos.x += fl * 0.01 * Math.sin(t * 0.6 + B.ph * 2); ex += fl * 0.04 * Math.sin(t * 0.5 + B.ph);
  // a la estantería, en orden
  const t0 = T.resuelve + 0.05 + (i / (NB - 1)) * 2.6, f = e3(pr(t, t0, 0.8));
  if (f > 0) {
    _q.setFromEuler(_e.set(ex, ey, ez)); _q2.setFromEuler(_e.set(0, Math.PI / 2, 0));
    m.quaternion.copy(_q).slerp(_q2, f);
    m.position.set(mx(pos.x, B.slot.x, f), mx(pos.y, B.slot.y, f) + 0.45 * Math.sin(Math.PI * f), mx(pos.z, B.slot.z, f));
    return;
  }
  m.position.copy(pos); m.rotation.set(ex, ey, ez);
}
// los tres manuales en abanico (S1): caen a su sitio con su palabra
const HPOS = [V(S1X - 0.36, 1.2, -0.12), V(S1X, 1.24, 0.06), V(S1X + 0.36, 1.2, -0.12)];
const HROT = [[0, 0.38, 0.1], [0, 0, 0], [0, -0.38, -0.1]];
let ORB_LAND = [];
function heroAt(t) {
  const keys = [T.ivaspe, T.ceis, T.cualquier];
  HERO.forEach((m, k) => {
    const u = pr(t, keys[k] - 0.12, 0.45), b = bk(u);
    m.visible = u > 0;
    m.position.set(HPOS[k].x, mx(HPOS[k].y + 1.6, HPOS[k].y, b) + 0.015 * Math.sin(t * 1.1 + k * 2), HPOS[k].z);
    m.rotation.set(HROT[k][0] + (1 - b) * 0.6, HROT[k][1] + 0.05 * Math.sin(t * 0.7 + k), HROT[k][2] + (1 - b) * (k - 1) * 0.5);
    const next = ORB_LAND[k + 1] ?? T.material + 1.2;
    const lit = Math.max(blip(t, ORB_LAND[k], 0.18), ORB_LAND[k] <= t && t < next ? 0.55 : 0);
    m.material[4].emissive.setRGB(1, 0.6, 0.25); m.material[4].emissiveIntensity = 0.05 + 0.35 * lit;
    m.scale.setScalar(1 + 0.06 * blip(t, ORB_LAND[k], 0.12));
  });
}
// el orbe: dónde está en cada momento
function orbAt(t) {
  let p = O1.clone(), s = bk(pr(t, T.preguntale - 0.05, 0.4));
  if (t >= T.estudias - 0.1 && t < T.tambien - 0.1) {           // salta de manual en manual
    const top = k => HPOS[k].clone().add(V(0, 0.42, 0.12));
    const arr = pr(t, T.profe1 - 0.1, 0.5);
    s = 0.62 * e3(arr);
    p = top(0).add(V(-0.5 * (1 - e3(arr)), 0.9 * (1 - e3(arr)), 0));
    for (let k = 1; k < 3; k++) { const h = pr(t, ORB_LAND[k] - 0.42, 0.42); if (h > 0) { p = top(k - 1).lerp(top(k), e3(h)); p.y += 0.28 * Math.sin(Math.PI * h); } }
    p.y += 0.03 * Math.sin(t * 3);
  } else if (t >= T.tambien - 0.1 && t < T.resuelve - 0.1) {    // entre BOE y Estatuto, comparando
    s = 0.7 * e3(pr(t, T.consultar - 0.1, 0.4));
    p = V(S2X, 1.88 + 0.03 * Math.sin(t * 2.2), 0.3);
  } else if (t >= T.resuelve - 0.1 && t < T.esto - 0.1) {       // encima de la estantería, ordenándola
    s = 1.0; p = V(0, 2.15 + 0.03 * Math.sin(t * 2), SHELF_Z + 0.5);
  } else if (t >= T.esto - 0.1) {                                // al frente, cada vez más grande
    const k = e3(pr(t, T.profe2 - 0.3, 0.8));
    s = mx(1.0, 1.6, k); p = V(0, mx(1.75, 1.62, k), mx(-1.0, -0.2, k));
  }
  return { p, s };
}
const DOCP = [V(S2X - 0.34, 1.15, 0), V(S2X + 0.34, 1.15, 0)];
function docsAt(t) {
  DOCS.forEach((d, k) => {
    const u = e3(pr(t, T.consultar - 0.15 + k * 0.12, 0.55)), side = k ? 1 : -1;
    d.position.set(DOCP[k].x + side * 1.6 * (1 - u), DOCP[k].y + 0.03 * Math.sin(t * 0.8 + k), DOCP[k].z - 0.5 * (1 - u));
    d.rotation.set(0, -side * (0.1 + 1.2 * (1 - u)), side * 0.02);
    const hi = k === 0 ? blip(t, T.boe + 0.1, 0.25) : blip(t, T.estatuto + 0.15, 0.3);
    d.scale.setScalar(1 + 0.05 * hi);
    DOCHL[k].material.opacity = sm(T.comparar, T.comparar + 0.35, t) * (0.75 + 0.25 * Math.sin(t * 5 + k));
  });
}

// ------------------------------------------------------------------ planos
let T = {}, SH = [];
function shot(t0, a, b, tag, o = {}) { SH.push({ t0, a, b, tag, ...o }); }
function setupTimes() {
  T = { ...CUE, end: END };
  SH = [];
  shot(0, [0.05, 1.2, 2.05, 0, 1.62, -1.0, 52], [0.0, 1.3, 1.85, 0, 1.5, -0.6, 50], 'hook');
  shot(T.preguntale - 0.03, [0.0, 1.38, 1.8, 0, 1.42, 0, 46], [0.0, 1.41, 1.45, 0, 1.42, 0, 44], 'pregunta');
  shot(T.en2 - 0.05, [0.3, 1.52, 1.75, 0, 1.42, -0.2, 50], [-0.3, 1.48, 1.6, 0, 1.42, -0.2, 50], 'respuesta');
  shot(T.estudias - 0.1, [S1X + 0.4, 1.4, 2.55, S1X, 1.3, 0, 46], [S1X - 0.28, 1.35, 2.3, S1X, 1.3, 0, 46], 'manuales');
  shot(T.tambien - 0.1, [S2X - 0.35, 1.32, 2.95, S2X, 1.22, 0, 46], [S2X + 0.3, 1.28, 2.65, S2X, 1.22, 0, 46], 'normas');
  shot(T.resuelve - 0.1, [0, 1.42, 3.0, 0, 1.12, -2.5, 46], [0, 1.3, 2.45, 0, 1.08, -2.5, 46], 'estanteria');
  shot(T.esto - 0.1, [0, 1.3, 2.35, 0, 1.2, -2.0, 46], [0, 1.36, 2.85, 0, 1.25, -2.0, 46], 'cierre');
  // el tiempo de la montaña: corre, y con «¡Pregúntale!» se congela
  const keys = [[0, 1], [T.preguntale - 0.1, 1], [T.preguntale + 0.25, 0]];
  const span = warp(keys, 0)(T.preguntale + 0.3), base = 0.38 / 0.62 * span;
  TAU = warp(keys, base); TAUF = base + span;
  ORB_LAND = [T.adapta - 0.05, T.adapta + 0.62, T.material - 0.05];
}
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
function shotEnd(s) { const i = SH.indexOf(s); return i + 1 < SH.length ? SH[i + 1].t0 : T.end; }
const _m = new THREE.Matrix4();
function pose(p, tgt, fov) { _m.lookAt(p, tgt, V(0, 1, 0)); return { p: p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(_m), fov, focus: p.distanceTo(tgt), ap: 0, tgt }; }
function camAt(t) {
  const s = curShot(t), d = s.dur || (shotEnd(s) - s.t0), k = pr(t, s.t0, d);
  const u = s.ease === 'out' ? 1 - Math.pow(1 - k, 3) : e3(k) * 0.8 + k * 0.2;
  const v = s.a.map((a, i) => mx(a, s.b[i], u));
  const sh = s.tag === 'hook' ? 0.012 : 0;                       // temblor mientras se derrumba
  return pose(V(v[0] + sh * Math.sin(t * 37), v[1] + 0.02 * Math.sin(t * 1.3) + sh * Math.sin(t * 29 + 1), v[2]), V(v[3], v[4], v[5]), v[6]);
}

function update(t) {
  const P = camAt(t), tag = curShot(t).tag;
  cam.position.copy(P.p); cam.quaternion.copy(P.q); cam.fov = P.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  BOOKS.forEach(B => bookAt(B, t));
  heroAt(t); docsAt(t);
  const o = orbAt(t);
  ORB.position.copy(o.p); ORB.scale.setScalar(Math.max(0.001, o.s)); ORB.visible = o.s > 0.01;
  ORB.rotation.y = t * 0.3;
  HALO.position.copy(o.p); HALO.quaternion.copy(cam.quaternion); HALO.scale.setScalar(0.13 * 7 * Math.max(0.001, o.s)); HALO.visible = ORB.visible;
  HALO.material.uniforms.uA.value = 1 + 1.5 * blip(t, T.preguntale, 0.15) + 0.6 * punchAt(t);
  ORBL.position.copy(o.p); ORBL.intensity = 1.2 * o.s; ORBL.color.setHSL((t * 0.11) % 1, 0.8, 0.6);
  ORBU.uTime.value = t; ORBU.uBright.value = 1.05 + 0.8 * blip(t, T.preguntale, 0.15);
  DUST.u.uTime.value = t;
  // profundidad de campo: enfocado en lo que importa
  dof.enabled = tag === 'hook' || tag === 'pregunta' || tag === 'respuesta' || tag === 'estanteria';
  const foc = tag === 'estanteria' ? P.p.distanceTo(V(0, 1.1, SHELF_Z)) : P.p.distanceTo(tag === 'hook' ? V(0, 1.4, -0.6) : O1);
  dofMat.uniforms.uFocus.value = foc; dofMat.uniforms.uAp.value = tag === 'estanteria' ? 0.35 : 0.55;
  finMat.uniforms.uExp.value = 0.92;
}
function punchAt(t) { return Math.max(blip(t, T.nadie, 0.12), blip(t, T.marca, 0.12)); }

// ------------------------------------------------------------------ capa 2D
const GOLD2 = '#FFC83D', RED2 = '#FF4B3E', CYAN2 = '#48D6FF', GREEN2 = '#3EF08A', WHITE = '#F4F6F8', ORANGE = '#FF7A1A';
function loadImg(src) { const im = new Image(); im.src = src; return im.decode().then(() => im); }
const IM = {};
async function loadImages() {
  for (const n of ['orbe', 'escribiendo', 'pregunta', 'cargando', 'respuesta', 'fuente1', 'pagina', 'filtro'])
    IM[n] = await loadImg(`../app/${n}.png`);
}
function scr(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W2, (1 - p.y) / 2 * H2]; }
function img(im, cx, cy, w, a = 1, rot = 0, sx = 1, glow = null, bg = '#121214') {
  if (!im || a <= 0.005 || w <= 1) return;
  const h = w * im.height / im.width;
  g.save(); g.globalAlpha *= a; g.translate(cx, cy); g.rotate(rot); g.scale(sx, 1);
  g.shadowColor = glow || 'rgba(0,0,0,0.7)'; g.shadowBlur = glow ? 50 : 34; g.shadowOffsetY = glow ? 0 : 12;
  rr(-w / 2, -h / 2, w, h, Math.min(28, h * 0.12)); g.fillStyle = bg; g.fill();
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.save(); rr(-w / 2, -h / 2, w, h, Math.min(28, h * 0.12)); g.clip(); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
  g.restore();
}
function chip(x, y, text, col, a, s = 1, px = 56) {
  if (a <= 0.005) return;
  g.save(); g.font = `400 ${px}px Bebas`; const tw = g.measureText(text).width, w = tw + 60, hh = px * 1.45;
  g.globalAlpha *= a; g.translate(x, y); g.scale(s, s);
  rr(-w / 2, -hh / 2, w, hh, hh / 2); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke();
  txt(text, 0, px * 0.36, px, WHITE, 400, 'center', 'Bebas'); g.restore();
}
function bigText(lines, y, a, k = 1) {
  if (a <= 0.005) return;
  g.save(); g.globalAlpha *= a; g.translate(540, y); g.scale(k, k); g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 40;
  lines.forEach(([s, px, col], i) => txt(s, 0, i * px * 0.98, px, col, 400, 'center', 'Bebas')); g.restore();
}
const pop = (t, t0, d = 0.32) => bk(pr(t, t0, d));
const blip = (t, t0, w = 0.1) => Math.exp(-Math.pow((t - t0) / w, 2));
function box(x, y, w, h, col, k, label) {               // recuadro que se enciende sobre una pieza de la app
  if (k <= 0.005) return;
  g.save(); g.globalAlpha *= k;
  rr(x, y, w, h, 18); g.fillStyle = col + '22'; g.fill();
  g.shadowColor = col; g.shadowBlur = 30; g.lineWidth = 6; g.strokeStyle = col; g.stroke(); g.shadowBlur = 0;
  if (label) { g.font = '400 46px Bebas'; const tw = g.measureText(label).width, lx = x + w - tw - 56; rr(lx, y - 30, tw + 40, 56, 28); g.fillStyle = col; g.fill(); txt(label, lx + 20, y + 13, 46, '#0b0c10', 400, 'left', 'Bebas'); }
  g.restore();
}
function check(x, y, r, col, k) {                        // ✓ en un círculo
  if (k <= 0.005) return;
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 30; g.fill(); g.shadowBlur = 0;
  g.lineWidth = r * 0.22; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0b0c10'; g.beginPath(); g.moveTo(-r * 0.45, 0); g.lineTo(-r * 0.1, r * 0.35); g.lineTo(r * 0.5, -r * 0.35); g.stroke(); g.restore();
}
function cross(x, y, r, k) {
  if (k <= 0.005) return;
  g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = r * 0.28; g.lineCap = 'round'; g.strokeStyle = RED2; g.shadowColor = RED2; g.shadowBlur = 24;
  g.beginPath(); g.moveTo(-r, -r); g.lineTo(r, r); g.moveTo(r, -r); g.lineTo(-r, r); g.stroke(); g.restore();
}
function ripple(x, y, t, t0, R = 160, col = '#FFFFFF') { const r = pr(t, t0, 0.45); if (r <= 0 || r >= 1) return; g.save(); g.globalAlpha *= 1 - r; g.beginPath(); g.arc(x, y, 24 + R * r, 0, 7); g.lineWidth = 9; g.strokeStyle = col; g.stroke(); g.restore(); }

// ---- el gancho: el contador de la búsqueda (corre mientras se derrumba la montaña; se congela con todo)
function counter(x, y, t, a, frozenAt = null, strike = 0) {
  if (a <= 0.005) return;
  const tt = frozenAt ?? t, secs = Math.round(cl(TAU(tt) / TAUF) * 1421);
  const s = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  g.save(); g.globalAlpha *= a; g.translate(x + (frozenAt ? 0 : 3 * Math.sin(t * 53)), y);
  rr(-380, -105, 760, 210, 40); g.fillStyle = 'rgba(10,11,15,0.88)'; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,75,62,0.9)'; g.stroke();
  g.save(); g.translate(-280 + 10 * Math.sin(t * 9), 6 * Math.cos(t * 11)); g.lineWidth = 12; g.strokeStyle = WHITE; g.beginPath(); g.arc(0, -8, 38, 0, 7); g.stroke();   // la lupa que busca
  g.lineCap = 'round'; g.beginPath(); g.moveTo(27, 21); g.lineTo(58, 52); g.stroke(); g.restore();
  txt('BUSCANDO...', -190, -22, 58, WHITE, 400, 'left', 'Bebas');
  txt(s, -190, 72, 104, '#FF7A1A', 700, 'left', 'SpaceMono');
  txt('MIN', 250, 72, 54, 'rgba(255,255,255,0.7)', 400, 'left', 'Bebas');
  if (strike > 0) { g.lineWidth = 14; g.strokeStyle = RED2; g.lineCap = 'round'; g.shadowColor = RED2; g.shadowBlur = 20; g.beginPath(); g.moveTo(-360, 40); g.lineTo(-360 + 720 * e3(strike), 40 - 80 * e3(strike)); g.stroke(); }
  g.restore();
}
// ---- «¡Pregúntale!»: la pregunta escrita en la app y se envía
function preguntale(t) {
  const k = pop(t, T.preguntale - 0.04, 0.35), a = Math.min(1, k * 2) * (1 - sm(T.en2 - 0.25, T.en2, t));
  bigText([['¡PREGÚNTALE!', 172, GOLD2]], 1290, a, 0.7 + 0.3 * k);
  const ke = pop(t, T.preguntale + 0.12, 0.35), fly = e3(pr(t, T.en2 - 0.12, 0.3));
  if (ke > 0 && fly < 1) img(IM.escribiendo, mx(540, 760, fly), mx(1500, 700, fly), mx(900, 420, fly) * Math.min(1, ke), Math.min(1, ke * 2) * (1 - fly), 0, 1, 'rgba(255,110,40,0.55)');
  ripple(938, 1567, t, T.en2 - 0.32, 120);
}
// ---- la respuesta en segundos: burbuja, pensando (acelerado), respuesta, explicación, fuente con su página y la página
function respuesta(t) {
  const a = sm(T.en2 - 0.15, T.en2 + 0.05, t) * (1 - sm(T.estudias - 0.35, T.estudias - 0.1, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const pgk = e3(pr(t, T.exacta - 0.05, 0.55));
  const kb = e3(pr(t, T.en2 - 0.12, 0.35)), ob = e3(pr(t, T.pagina - 0.25, 0.4));
  if (kb > 0 && ob < 1) img(IM.pregunta, 760, 700 - 520 * ob, 420, 1 - ob, 0, 1, 'rgba(255,90,40,0.6)', '#e0401f');
  const kc = sm(T.en2 + 0.15, T.en2 + 0.35, t) * (1 - sm(T.respuesta - 0.15, T.respuesta, t));
  if (kc > 0) { img(IM.cargando, 540, 1180, 900, kc); chip(860, 1010, '» ACELERADO', ORANGE, kc, 0.9, 44); }
  const kr = pop(t, T.respuesta - 0.1, 0.35), up = e3(pr(t, T.pagina - 0.25, 0.45));
  if (kr > 0) {
    const w = 940 * mx(1, 0.9, up), cy = mx(1250, 860, up), h = w * IM.respuesta.height / IM.respuesta.width, x0 = 540 - w / 2, top = cy - h / 2;
    g.save(); g.globalAlpha *= Math.min(1, kr * 2) * (1 - 0.8 * pgk);
    img(IM.respuesta, 540, cy, w * Math.min(1, kr), 1);
    box(x0 + 16, top + 0.27 * h, w - 32, 0.22 * h, GREEN2, sm(T.respuesta + 0.05, T.respuesta + 0.3, t), 'RESPUESTA');
    check(x0 + w - 62, top + 0.425 * h, 34, GREEN2, pop(t, T.respuesta + 0.2, 0.3));
    box(x0 + 16, top + 0.505 * h, w - 32, 0.42 * h, CYAN2, sm(T.explicacion, T.explicacion + 0.3, t), 'EXPLICACIÓN');
    g.restore();
  }
  const kf = pop(t, T.pagina - 0.1, 0.35);
  if (kf > 0) {
    const w = 900, h = w * IM.fuente1.height / IM.fuente1.width, cy = 1430;
    g.save(); g.globalAlpha *= Math.min(1, kf * 2) * (1 - 0.8 * pgk);
    img(IM.fuente1, 540, cy, w * Math.min(1, kf), 1, 0, 1, 'rgba(255,122,26,0.5)');
    const rx = 540 - w / 2 + 0.43 * w, ry = cy - h / 2 + 0.39 * h, rk = sm(T.pagina + 0.1, T.pagina + 0.35, t);
    if (rk > 0) { g.save(); g.lineWidth = 7; g.strokeStyle = ORANGE; g.shadowColor = ORANGE; g.shadowBlur = 24; g.beginPath(); g.ellipse(rx, ry, 95, 42, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rk); g.stroke(); g.restore(); }
    chip(540, cy - h / 2 - 48, 'LA PÁGINA EXACTA', ORANGE, sm(T.pagina + 0.15, T.pagina + 0.35, t), 0.95, 52);
    g.restore();
  }
  // la página sale volando de uno de los manuales congelados y se pone delante
  if (pgk > 0) {
    const [bx, by] = scr(BOOKS[PB].m.position), wP = mx(70, 640, pgk), cx = mx(bx, 540, pgk), cy = mx(by, 1000, pgk) - 180 * Math.sin(Math.PI * pgk) * (1 - pgk);
    const hP = wP * IM.pagina.height / IM.pagina.width, rot = mx(0.9, -0.025, pgk), lo = sm(T.sin - 0.1, T.sin + 0.2, t);
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(Math.abs(Math.cos((1 - pgk) * 1.2)), 1);
    g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 50; g.shadowOffsetY = 20; g.fillStyle = '#fff'; g.fillRect(-wP / 2, -hP / 2, wP, hP); g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.drawImage(IM.pagina, -wP / 2, -hP / 2, wP, hP);
    const hk = sm(T.exacta + 0.45, T.exacta + 0.85, t);         // rotulador sobre el punto 5 (gas en zonas bajas)
    if (hk > 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,214,60,0.9)'; g.fillRect(-wP / 2 + 0.055 * wP, -hP / 2 + 0.158 * hP, 0.42 * wP * hk, 0.056 * hP); g.globalCompositeOperation = 'source-over'; }
    g.restore();
    // la lupa: el renglón marcado, en grande
    const lk = e3(pr(t, T.exacta + 0.8, 0.35)) * (1 - lo);
    if (lk > 0) {
      const pw = 980, ph = pw * (0.058 * IM.pagina.height) / (0.45 * IM.pagina.width), py = 1585;
      g.save(); g.globalAlpha *= lk; g.translate(540, py); g.scale(0.85 + 0.15 * lk, 0.85 + 0.15 * lk);
      g.shadowColor = 'rgba(255,214,60,0.7)'; g.shadowBlur = 40; rr(-pw / 2, -ph / 2, pw, ph, 22); g.fillStyle = '#fff'; g.fill(); g.shadowBlur = 0;
      g.save(); rr(-pw / 2, -ph / 2, pw, ph, 22); g.clip();
      g.drawImage(IM.pagina, 0.045 * IM.pagina.width, 0.155 * IM.pagina.height, 0.45 * IM.pagina.width, 0.058 * IM.pagina.height, -pw / 2, -ph / 2, pw, ph);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,214,60,0.85)'; g.fillRect(-pw / 2 + 0.02 * pw, -ph / 2 + 0.08 * ph, 0.95 * pw, 0.8 * ph); g.restore();
      g.lineWidth = 6; g.strokeStyle = GOLD2; rr(-pw / 2, -ph / 2, pw, ph, 22); g.stroke();
      g.restore();
    }
  }
  // sin perder tiempo buscando: el contador del principio, tachado
  const kq = sm(T.sin - 0.05, T.sin + 0.2, t);
  if (kq > 0) {
    const kk = pop(t, T.buscando - 0.05, 0.35);
    counter(540, 1585, t, kq * (1 - 0.75 * sm(T.buscando - 0.05, T.buscando + 0.15, t)), T.preguntale + 0.3, pr(t, T.sin + 0.35, 0.3));
    if (kk > 0) { g.save(); g.translate(540, 1585); g.rotate(-0.05); chip(40, 0, 'EN SEGUNDOS', GREEN2, Math.min(1, kk * 2), 0.8 + 0.3 * kk, 92); check(-250 * (0.8 + 0.3 * kk), 0, 46, GREEN2, kk); g.restore(); }
  }
  g.restore();
}
let PB = 0;
function pickPageBook() {                     // el manual congelado más cerca del centro de la pantalla cuando sale la página
  const P = camAt(T.exacta), c = new THREE.PerspectiveCamera(P.fov, W2 / H2, 0.02, 200); c.position.copy(P.p); c.quaternion.copy(P.q); c.updateMatrixWorld(); c.updateProjectionMatrix();
  let best = 1e9;
  BOOKS.forEach((B, i) => { const p = B.pf.clone().project(c); const d = Math.hypot(p.x * 0.6, p.y + 0.25) + (p.z > 1 ? 9 : 0); if (d < best) { best = d; PB = i; } });
}
// ---- los tres manuales: el orbe salta de uno a otro
function manuales(t) {
  const a = sm(T.estudias - 0.15, T.estudias + 0.1, t) * (1 - sm(T.tambien - 0.3, T.tambien - 0.1, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  img(IM.filtro, 540, 1600, 520 * pop(t, T.estudias, 0.35), 1, 0, 1, 'rgba(255,122,26,0.5)');
  ripple(540, 1600, t, T.estudias + 0.35, 140, ORANGE);
  const names = ['IVASPE', 'CEIS', 'TU MANUAL'];
  for (let k = 0; k < 3; k++) {
    const nx = ORB_LAND[k + 1] ?? T.tambien;
    const on = sm(ORB_LAND[k], ORB_LAND[k] + 0.12, t) * (1 - sm(nx - 0.15, nx - 0.02, t));
    if (on <= 0) continue;
    const [x, y] = scr(HPOS[k].clone().add(V(0, -0.38, 0.1)));
    chip(cl(x, 250, 830), y + 40, `RESPONDE CON ${names[k]}`, GOLD2, on, 0.75 + 0.15 * bk(pr(t, ORB_LAND[k], 0.3)), 50);
  }
  const km = pop(t, T.material - 0.05, 0.35);
  if (km > 0) chip(470, 600, 'SE ADAPTA A TU MANUAL', ORANGE, Math.min(1, km * 2), 0.8 + 0.25 * km, 70);
  g.restore();
}
// ---- BOE y Estatuto: comparar
function normas(t) {
  const a = sm(T.tambien - 0.15, T.tambien + 0.1, t) * (1 - sm(T.resuelve - 0.3, T.resuelve - 0.1, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const kc = sm(T.comparar, T.comparar + 0.3, t);
  if (kc > 0) {                                              // el orbe une las diferencias de los dos
    const [ox, oy] = scr(ORB.position);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    [[0, 3], [0, 12], [1, 7], [1, 16]].forEach(([k, row], j) => {
      const yy = 0.425 - (docRowY(row) - 1) / 930 * 0.85;
      const [x, y] = scr(V(DOCS[k].position.x + (k ? -0.05 : 0.05), DOCS[k].position.y + yy, DOCS[k].position.z + 0.01));
      const ph = (t * 1.6 + j * 0.25) % 1;
      g.globalAlpha = a * kc * 0.55; g.strokeStyle = ORANGE; g.lineWidth = 4; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke();
      g.globalAlpha = a * kc; g.fillStyle = '#FFE2B0'; g.beginPath(); g.arc(mx(ox, x, ph), mx(oy, y, ph), 7, 0, 7); g.fill();
    });
    g.restore();
    const [lx, ly] = scr(V(S2X, 1.15, 0.05)), vs = bk(pr(t, T.comparar, 0.35));
    g.save(); g.translate(lx, ly + 260); g.scale(vs, vs);
    g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fillStyle = ORANGE; g.shadowColor = ORANGE; g.shadowBlur = 30; g.fill(); g.shadowBlur = 0;
    txt('VS', 0, 22, 66, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }
  chip(300, 1560, 'NORMATIVAS', CYAN2, pop(t, T.normativas - 0.05, 0.3), 1, 58);
  chip(780, 1560, 'LEGISLACIÓN', CYAN2, pop(t, T.legislacion - 0.05, 0.3), 1, 58);
  g.restore();
}
// ---- la estantería: dudas, temario y la barra que ya no se atasca
function estanteria(t) {
  const a = sm(T.resuelve - 0.15, T.resuelve + 0.1, t) * (1 - sm(T.esto - 0.3, T.esto - 0.05, t)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const kd = pop(t, T.dudas - 0.05, 0.3), kt = pop(t, T.temario2 - 0.05, 0.3);
  if (kd > 0) { chip(300, 1450, 'DUDAS', GREEN2, Math.min(1, kd * 2), 0.9 + 0.1 * kd, 62); check(420, 1450, 30, GREEN2, kd); }
  if (kt > 0) { chip(740, 1450, 'TEMARIO', GREEN2, Math.min(1, kt * 2), 0.9 + 0.1 * kt, 62); check(880, 1450, 30, GREEN2, kt); }
  const kb = sm(T.sigue - 0.2, T.sigue + 0.05, t);
  if (kb > 0) {
    g.save(); g.globalAlpha *= kb;
    const x0 = 110, W = 860, y = 1600, brk = pr(t, T.sin2 - 0.05, 0.5);
    const fill = brk <= 0 ? mx(0.3, 0.55, e3(pr(t, T.sigue, 0.5))) : mx(0.55, 1, e3(pr(t, T.sin2 + 0.05, 0.8)));
    rr(x0, y - 26, W, 52, 26); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill();
    const gr = g.createLinearGradient(x0, 0, x0 + W, 0); gr.addColorStop(0, ORANGE); gr.addColorStop(1, GREEN2);
    rr(x0, y - 26, W * fill, 52, 26); g.fillStyle = gr; g.fill();
    txt('TU ESTUDIO', x0, y - 46, 48, WHITE, 400, 'left', 'Bebas');
    if (brk < 1) {                                            // el bloqueo «ATASCADO» que se rompe
      const bx = x0 + W * 0.56, sh = brk <= 0 ? 4 * Math.sin(t * 60) : 0;
      for (let p = 0; p < 6; p++) {
        const dx = brk * (rnd(p * 3.1) - 0.3) * 500, dy = brk * (rnd(p * 7.7) - 0.7) * 400 + 900 * brk * brk, rot = brk * (rnd(p) - 0.5) * 6;
        g.save(); g.globalAlpha *= 1 - brk; g.translate(bx + sh + dx + (p % 3 - 1) * 46, y + dy + (p < 3 ? -24 : 24)); g.rotate(rot);
        g.fillStyle = RED2; g.fillRect(-23, -24, 46, 48); g.restore();
      }
      if (brk <= 0) txt('ATASCADO', bx + sh, y + 92, 52, RED2, 400, 'center', 'Bebas');
    }
    g.restore();
  }
  g.restore();
}
// ---- cierre: nadie más · PROFE IA · SOLO EN BOMBERADOS
function phone(cx, cy, s, a) {
  g.save(); g.globalAlpha *= a; g.translate(cx, cy); g.scale(s, s);
  rr(-80, -150, 160, 300, 26); g.fillStyle = '#1c1e24'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a3e48'; g.stroke();
  rr(-66, -128, 132, 256, 14); g.fillStyle = '#2a2d35'; g.fill();
  txt('?', 0, 34, 110, 'rgba(255,255,255,0.25)', 400, 'center', 'Bebas'); g.restore();
}
function cierre(t) {
  if (t < T.esto - 0.2) return;
  const out = 1 - sm(T.marca - 0.25, T.marca - 0.05, t);
  const kn = sm(T.nadie - 0.2, T.nadie, t) * (1 - sm(T.profe2 - 0.25, T.profe2, t));
  if (kn > 0) for (let k = 0; k < 3; k++) { const x = 220 + k * 320, p = pop(t, T.nadie - 0.15 + k * 0.1, 0.3); phone(x, 1480, 0.9 * p, kn * 0.9); cross(x, 1480, 64, kn * pop(t, T.nadie + 0.1 + k * 0.12, 0.25)); }
  const kp = pop(t, T.profe2 - 0.05, 0.4);
  if (kp > 0) {
    g.save(); g.globalAlpha = Math.min(1, kp * 2) * out; g.translate(540, 1430); g.scale(kp, kp);
    g.font = '400 150px Bebas'; const tw = g.measureText('PROFE IA').width, pw = tw + 100, ph = 190;
    rr(-pw / 2, -ph / 2, pw, ph, 30); const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
    g.fillStyle = pg; g.shadowColor = 'rgba(255,122,47,0.9)'; g.shadowBlur = 50; g.fill(); g.shadowBlur = 0;
    txt('PROFE IA', 0, 52, 150, '#160F05', 400, 'center', 'Bebas'); g.restore();
  }
  const ks = pr(t, T.solo - 0.05, 0.22);
  if (ks > 0) {                                                // el sello que cae
    const s = ks < 1 ? mx(2.4, 1, e3(ks)) : 1 + 0.04 * blip(t, T.solo + 0.2, 0.08);
    g.save(); g.globalAlpha = Math.min(1, ks * 3) * out; g.translate(540, 1665); g.rotate(-0.08); g.scale(s, s);
    g.lineWidth = 10; g.strokeStyle = RED2; rr(-400, -70, 800, 140, 18); g.stroke(); g.lineWidth = 3; rr(-388, -58, 776, 116, 12); g.stroke();
    txt('SOLO EN BOMBERADOS', 0, 34, 98, RED2, 400, 'center', 'Bebas'); g.restore();
  }
}
// estelas en los cambios de estación
function whip(t) {
  for (const c of [T.estudias - 0.1, T.tambien - 0.1, T.resuelve - 0.1]) {
    const k = blip(t, c, 0.09); if (k < 0.02) continue;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const y = rnd(i * 3.3 + c) * H2, len = 300 + rnd(i * 1.7) * 700, x = (rnd(i * 5.1) * 1.6 - 0.3) * W2; g.globalAlpha = k * 0.5; g.fillStyle = i % 3 ? '#FFFFFF' : ORANGE; g.fillRect(x, y, len, 3 + rnd(i) * 4); }
    g.restore();
  }
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  counter(540, 1560, t, (1 - sm(T.preguntale + 0.25, T.preguntale + 0.5, t)), t > T.preguntale + 0.25 ? T.preguntale + 0.25 : null);
  preguntale(t);
  respuesta(t);
  manuales(t);
  normas(t);
  estanteria(t);
  cierre(t);
  closing(t);
  whip(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma
function subframes(t) {
  if (t < T.preguntale + 0.2) return 3;                                          // la montaña que se derrumba
  if (t > T.resuelve && t < T.resuelve + 3.6) return 2;                          // los libros volando a la estantería
  const s = curShot(t);
  if (Math.abs(t - s.t0) < 1 / 50) return 1;
  const a = camAt(Math.max(s.t0, t - 1 / 240)), b = camAt(t + 1 / 240);
  const ang2 = a.q.angleTo(b.q), mv = a.p.distanceTo(b.p) / Math.max(0.5, (a.focus + b.focus) / 2);
  return Math.max(1, Math.min(4, Math.ceil((ang2 + mv) * H2 / (a.fov * Math.PI / 180) / 22)));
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
  finMat.uniforms.uFlash.value = Math.max(blip(t, T.preguntale, 0.07) * 0.45, blip(t, T.estudias - 0.1, 0.06) * 0.3, blip(t, T.tambien - 0.1, 0.06) * 0.3, blip(t, T.resuelve - 0.1, 0.06) * 0.3, blip(t, T.solo, 0.07) * 0.25, blip(t, T.marca, 0.08) * 0.3);
  finMat.uniforms.uFlashCol.value.setRGB(1, 0.85, 0.6);
  const dimOf = (tag, tt) => tag === 'respuesta' ? 0.38 : tag === 'cierre' ? mx(0.9, 0.5, sm(T.marca - 0.2, T.marca + 0.2, tt)) : tag === 'pregunta' ? 0.85 : 1;
  const prev = SH[Math.max(0, SH.indexOf(s0) - 1)];
  finMat.uniforms.uDim.value = mx(dimOf(prev.tag, t), dimOf(s0.tag, t), sm(s0.t0 - 0.05, s0.t0 + 0.25, t)) * (1 - sm(T.end - 0.3, T.end, t));
  finMat.uniforms.uCA.value = 0.0025 + 0.002 * (N > 2 ? 1 : 0);
  renderer.setRenderTarget(null); renderer.render(finScene, quadCam);
  await overlay(t);
};
window.__cam = t => { const P = camAt(t); return [P.p.x, P.p.y, P.p.z].map(v => +v.toFixed(2)).concat([+P.fov.toFixed(1)]); };
window.__T = () => T;
window.renderCover = () => window.renderAt(window.COVER_T ?? 2.4);

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    NOISE = noiseTex(); mats();
    setupTimes();
    await buildWorld(); await loadImages();
    pickPageBook();
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'profeia2: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
