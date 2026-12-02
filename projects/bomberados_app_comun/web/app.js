// Motor común de la serie «DÍA n/7» (anuncios de la app de Bomberados escritos por Adrián Luna): plató oscuro con rejilla
// de puntos (el mapa de la app), brasas, luz cálida, bloom y grano; el MÓVIL en 3D cuya pantalla es un lienzo (grabaciones
// REALES de bomberados/app/ en out/rec_*, o recreaciones al estilo de la app); tarjetas, ruleta, placa BOMBERADOS, mapa de
// España por puntos, iconos; y la capa 2D (titulares en Bebas con la palabra clave en naranja, chips y el cierre).
// Cada vídeo (projects/bomberados_app_<x>/web/<x>.js) importa esto, construye su mundo y llama a start().
// Encima va la capa 2D de bomberados/plantillas/pregunta/scene.js (fuentes, tiempos de las frases y cues de video.json).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { THREE, RoundedBoxGeometry };

// ------------------------------------------------------------------ utilidades
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eO = x => 1 - Math.pow(1 - cl(x), 3);
export const eI = x => Math.pow(cl(x), 3);
export const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const el = x => { x = cl(x); if (x === 0 || x === 1) return x; return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * 2 * Math.PI / 3) + 1; };
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const pulse = (t, t0, w = 0.12) => Math.exp(-Math.pow((t - t0) / w, 2));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const W2 = 1080, H2 = 1920;
const PRX = window.PR || 1;
export const COL = { ORANGE: '#FF7A1A', GOLD: '#F2B233', GOLD2: '#FFD65C', RED: '#E8233A', TEAL: '#2DD4BF', PINK: '#F0457A', VIOLET: '#8B7CF6',
  GREEN: '#34D399', WHITE: '#EEF2F6', DIM: '#8A93A3', CARD: '#15161A', BG: '#07080A' };
// colores de los sectores de la ruleta de la app (grabación real del 1 vs 1)
export const WHEEL_COLS = ['#E0812E', '#D81F3A', '#B5525E', '#6D63E0', '#D81F3A', '#F0707E', '#6B5F60', '#C93648'];

// ------------------------------------------------------------------ tiempos (cues de video.json, frases de tiempos.json)
export const T = {};
export function setupTimes() {
  for (const [k, v] of Object.entries(CUE)) T[k] = v;          // CUE y LINES_ los rellena scene.js
  T.L = window.LINES_.map(l => ({ s: l.start, e: l.end, w: l.words }));
  T.end = END;
  return T;
}
// instante de la n-ésima palabra (que empieza por pre) de la frase i (base 0), por si hace falta sin cue
export function wordAt(i, pre, n = 1) {
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^0-9a-zñ]/g, '');
  let c = 0;
  for (const w of T.L[i].w) if (norm(w.w).startsWith(norm(pre)) && ++c === n) return w.start;
  return T.L[i].s;
}

// ------------------------------------------------------------------ renderer, escena, posproceso
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.toneMapping = THREE.NoToneMapping;
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;                                            // capa 2D de scene.js, encima
export const scene = new THREE.Scene();
scene.background = new THREE.Color(COL.BG);
scene.fog = new THREE.Fog(COL.BG, 9, 30);
export const cam = new THREE.PerspectiveCamera(34, W2 / H2, 0.05, 200);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W2 * PRX, H2 * PRX, { type: THREE.HalfFloatType, samples: 2 }));
composer.addPass(new RenderPass(scene, cam));
export const bloom = new UnrealBloomPass(new THREE.Vector2(W2 / 2, H2 / 2), 0.55, 0.45, 0.82);
composer.addPass(bloom);
export const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1 }, uGrain: { value: 0.035 }, uFlash: { value: 0 },
    uFlashCol: { value: new THREE.Color(1, 0.85, 0.6) }, uDim: { value: 1 }, uCA: { value: 0.0018 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uFlash, uDim, uCA; uniform vec3 uFlashCol; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 sh(vec3 c){ vec3 o = max(c - 0.8, 0.0); return min(c, 0.8) + o / (1.0 + o * 2.2); }   // hombro suave: lo de abajo no cambia
  void main(){
    vec2 d = vUv - 0.5; vec2 o = d * uCA;
    vec3 c = vec3(texture2D(tDiffuse, vUv - o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + o).b);
    c = sh(c);
    c *= mix(1.0, smoothstep(1.1, 0.32, length(d * vec2(0.95, 1.0))), uVig);
    c = mix(c, uFlashCol, uFlash);
    c *= uDim;
    c += (h(vUv * vec2(1080.0, 1920.0) + fract(uTime * 7.31)) - 0.5) * uGrain * 0.25;
    gl_FragColor = vec4(c, 1.0);
  }` });
composer.addPass(grade);
composer.addPass(new OutputPass());

// ------------------------------------------------------------------ MODO REALISTA (regla de Javi del 2 dic, «EL GIRO»): sitio real de día
// Luz y reflejos de un HDRI de Poly Haven (CC0), fondo con su foto 8k, tono neutro, sombras suaves; sin resplandor, sin estelas.
// Recursos en out/ph/ (los baja preparar.sh con ph_get.py).
export const PH = new URL('../out/ph/', import.meta.url).href;
export const REAL = { on: false };
export async function realism({ hdri, jpg, rotY = 0, exposure = 1.0, envInt = 1.0, bgInt = 1.0 }) {
  REAL.on = true;
  bloom.enabled = false;
  grade.uniforms.uVig.value = 0.25; grade.uniforms.uGrain.value = 0.02; grade.uniforms.uCA.value = 0.0;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const hdr = await new RGBELoader().loadAsync(PH + hdri); hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture; scene.environmentIntensity = envInt;
  const bg = await new THREE.TextureLoader().loadAsync(PH + jpg);
  bg.mapping = THREE.EquirectangularReflectionMapping; bg.colorSpace = THREE.SRGBColorSpace; bg.anisotropy = 8;
  scene.background = bg; scene.backgroundIntensity = bgInt;
  scene.backgroundRotation.set(0, rotY, 0); scene.environmentRotation.set(0, rotY, 0);
  scene.fog = null;
}
const gltfL = new GLTFLoader();
export async function model(id, o = {}) {                         // objeto escaneado de Poly Haven (out/ph/<id>/<id>.gltf)
  const gl = await gltfL.loadAsync(`${PH}${id}/${id}.gltf`);
  const m = gl.scene;
  m.traverse(c => { if (c.isMesh) { c.castShadow = o.cast ?? true; c.receiveShadow = true; if (c.material.map) c.material.map.anisotropy = 8; } });
  if (o.scale) m.scale.setScalar(o.scale);
  if (o.pos) m.position.set(...o.pos);
  if (o.rotY) m.rotation.y = o.rotY;
  scene.add(m);
  const box = new THREE.Box3().setFromObject(m); m.userData.box = box;
  return m;
}
// placa BOMBERADOS en 2D (cierre de la serie realista: sin objetos dorados flotando en la casa)
export function plate2D(t, t0, sub = '', y = 900, tEnd = 1e9) {
  const a = cl((t - t0 + 0.1) / 0.3) * (1 - cl((t - tEnd + 0.15) / 0.15)); if (a <= 0) return;
  const s = mx(0.6, 1, bk(cl((t - t0 + 0.1) / 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, y); g.scale(s, s);
  g.font = '400 150px Bebas'; const tw = g.measureText('BOMBERADOS').width + (sub ? 200 : 0);
  const pw = tw + 110, ph = 210; rr(g, -pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; g.fill(); g.shadowBlur = 0;
  T2(g, 'BOMBERADOS', sub ? -100 : 0, 54, 150, '#160F05');
  if (sub) { rr(g, pw / 2 - 230, -62, 180, 124, 24); g.fillStyle = '#160F05'; g.fill(); T2(g, sub, pw / 2 - 140, 42, 110, '#FFD65C'); }
  g.restore();
}

// ------------------------------------------------------------------ texturas de lienzo
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat, o.repeat); }
  t.userData.ctx = x; t.userData.canvas = c; return t;
}
export function rr(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
export function T2(x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); }
export function fit(x, s, maxW, px, fam = 'Bebas', w = 400) { let p = px; x.font = `${w} ${p}px ${fam}`; while (x.measureText(s).width > maxW && p > 8) { p -= 2; x.font = `${w} ${p}px ${fam}`; } return p; }
// texto con *palabras* en naranja (estilo de la app)
export function richText(x, s, X, Y, px, base = COL.WHITE, hi = COL.ORANGE, fam = 'Bebas', al = 'center') {
  const parts = s.split('*'); x.font = `400 ${px}px ${fam}`;
  const tw = parts.reduce((a, p) => a + x.measureText(p).width, 0);
  let cx = al === 'center' ? X - tw / 2 : al === 'right' ? X - tw : X;
  x.textAlign = 'left';
  parts.forEach((p, i) => { x.fillStyle = i % 2 ? hi : base; x.fillText(p, cx, Y); cx += x.measureText(p).width; });
  return tw;
}
export function appCard(x, X, Y, w, h, o = {}) {           // tarjeta de la app: oscura, borde fino, esquinas redondas
  rr(x, X, Y, w, h, o.r ?? 28); x.fillStyle = o.fill || 'rgba(21,22,26,0.96)'; x.fill();
  x.lineWidth = o.lw || 3; x.strokeStyle = o.stroke || 'rgba(255,255,255,0.13)'; x.stroke();
}

// ------------------------------------------------------------------ iconos (pictogramas propios, sin logos)
export function icon(x, name, cx, cy, s, col = '#fff') {
  x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.fillStyle = col; x.strokeStyle = col; x.lineJoin = 'round'; x.lineCap = 'round';
  const P = () => x.beginPath();
  switch (name) {
    case 'casco':                                                 // casco de bombero de perfil-frente con escudo
      P(); x.moveTo(-46, 18); x.bezierCurveTo(-46, -40, 46, -40, 46, 18); x.closePath(); x.fill();
      P(); x.ellipse(0, 22, 58, 12, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.35)'; P(); x.moveTo(-14, -6); x.lineTo(14, -6); x.lineTo(10, 16); x.lineTo(0, 22); x.lineTo(-10, 16); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.35)'; P(); x.ellipse(-20, -14, 10, 5, -0.6, 0, Math.PI * 2); x.fill(); break;
    case 'llama':
      P(); x.moveTo(0, -50); x.bezierCurveTo(30, -18, 42, 6, 34, 26); x.bezierCurveTo(26, 48, -26, 48, -34, 26); x.bezierCurveTo(-40, 6, -20, -6, -14, -26);
      x.bezierCurveTo(-8, -10, 2, -10, 0, -50); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.55)'; P(); x.moveTo(0, 0); x.bezierCurveTo(14, 14, 16, 26, 10, 34); x.bezierCurveTo(4, 42, -14, 40, -16, 30); x.bezierCurveTo(-18, 18, -6, 12, 0, 0); x.fill(); break;
    case 'gota':
      P(); x.moveTo(0, -48); x.bezierCurveTo(26, -10, 36, 6, 36, 20); x.arc(0, 20, 36, 0, Math.PI); x.bezierCurveTo(-36, 6, -26, -10, 0, -48); x.fill(); break;
    case 'cruz':
      P(); x.roundRect(-40, -40, 80, 80, 14); x.fill(); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(-9, -26, 18, 52); x.fillRect(-26, -9, 52, 18); break;
    case 'libro':
      P(); x.moveTo(0, -30); x.lineTo(-46, -38); x.lineTo(-46, 32); x.lineTo(0, 40); x.lineTo(46, 32); x.lineTo(46, -38); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 5; P(); x.moveTo(0, -30); x.lineTo(0, 40); x.stroke(); break;
    case 'rayo':
      P(); x.moveTo(10, -50); x.lineTo(-28, 6); x.lineTo(-2, 6); x.lineTo(-12, 50); x.lineTo(28, -8); x.lineTo(2, -8); x.closePath(); x.fill(); break;
    case 'camion':
      P(); x.roundRect(-50, -22, 66, 42, 6); x.fill(); P(); x.moveTo(18, -12); x.lineTo(40, -12); x.lineTo(52, 6); x.lineTo(52, 20); x.lineTo(18, 20); x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.45)'; for (const wx of [-30, 34]) { P(); x.arc(wx, 24, 12, 0, 7); x.fill(); }
      x.fillStyle = col; x.fillRect(-46, -34, 58, 6); break;
    case 'hidrante':
      P(); x.roundRect(-20, -30, 40, 72, 6); x.fill(); P(); x.arc(0, -30, 22, Math.PI, 0); x.fill(); x.fillRect(-34, -8, 68, 16); x.fillRect(-28, 40, 56, 10); break;
    case 'ley':                                                   // balanza
      x.lineWidth = 7; P(); x.moveTo(0, -44); x.lineTo(0, 40); x.moveTo(-40, -28); x.lineTo(40, -28); x.moveTo(-24, 44); x.lineTo(24, 44); x.stroke();
      for (const sx of [-34, 34]) { P(); x.moveTo(sx, -28); x.lineTo(sx - 16, 6); x.lineTo(sx + 16, 6); x.closePath(); x.stroke(); P(); x.arc(sx, 6, 16, 0, Math.PI); x.fill(); } break;
    case 'persona':
      P(); x.arc(0, -22, 20, 0, 7); x.fill(); P(); x.ellipse(0, 34, 38, 30, 0, Math.PI, 0); x.fill(); break;
    case 'reloj':
      x.lineWidth = 8; P(); x.arc(0, 4, 40, 0, 7); x.stroke(); P(); x.moveTo(0, 4); x.lineTo(0, -20); x.moveTo(0, 4); x.lineTo(18, 14); x.stroke(); x.fillRect(-10, -50, 20, 9); break;
    case 'pin':
      P(); x.arc(0, -14, 34, Math.PI * 0.85, Math.PI * 0.15); x.lineTo(0, 50); x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.4)'; P(); x.arc(0, -14, 13, 0, 7); x.fill(); break;
    case 'check':
      x.lineWidth = 16; P(); x.moveTo(-36, 2); x.lineTo(-10, 28); x.lineTo(40, -26); x.stroke(); break;
    case 'x':
      x.lineWidth = 16; P(); x.moveTo(-30, -30); x.lineTo(30, 30); x.moveTo(30, -30); x.lineTo(-30, 30); x.stroke(); break;
    case 'trofeo':
      P(); x.moveTo(-30, -40); x.lineTo(30, -40); x.lineTo(26, 0); x.bezierCurveTo(22, 18, -22, 18, -26, 0); x.closePath(); x.fill();
      x.fillRect(-6, 14, 12, 20); x.fillRect(-24, 34, 48, 10); x.lineWidth = 7; P(); x.arc(-32, -22, 14, Math.PI * 0.5, Math.PI * 1.5); x.stroke(); P(); x.arc(32, -22, 14, -Math.PI * 0.5, Math.PI * 0.5); x.stroke(); break;
    case 'fuego':                                                 // racha
      icon(x, 'llama', 0, 0, 100, col); break;
    case 'regalo':
      P(); x.roundRect(-44, -10, 88, 54, 6); x.fill(); P(); x.roundRect(-50, -28, 100, 22, 5); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(-7, -28, 14, 72);
      x.strokeStyle = col; x.lineWidth = 8; P(); x.ellipse(-16, -38, 16, 9, 0.3, 0, 7); x.stroke(); P(); x.ellipse(16, -38, 16, 9, -0.3, 0, 7); x.stroke(); break;
  }
  x.restore();
}

// ------------------------------------------------------------------ plató: suelo con rejilla de puntos, halo, brasas, luces
export function stage(o = {}) {
  const g0 = new THREE.Group(); scene.add(g0);
  const dotT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#0b0c0f'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.22)'; x.beginPath(); x.arc(128, 128, 9, 0, 7); x.fill(); }, { repeat: 60 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: dotT, roughness: 0.6, metalness: 0.2, color: 0x8a8a8a, envMapIntensity: 0.4 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = o.floorY ?? -1.6; g0.add(floor);
  const haloT = canvasTex(512, 512, (x, w, h) => { const gr = x.createRadialGradient(256, 256, 10, 256, 256, 256);
    gr.addColorStop(0, 'rgba(255,122,26,0.22)'); gr.addColorStop(0.4, 'rgba(255,90,20,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ map: haloT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.position.set(0, 2, -12); g0.add(halo);
  scene.add(new THREE.HemisphereLight(0x9fb4d0, 0x120a06, 0.55));
  const key = new THREE.DirectionalLight(0xfff1e0, 1.6); key.position.set(3, 6, 6); scene.add(key);
  const rim = new THREE.PointLight(0xff7a1a, 30, 30, 1.6); rim.position.set(-4, 2.5, -3); scene.add(rim);
  const rim2 = new THREE.PointLight(0x2dd4bf, 10, 25, 1.8); rim2.position.set(5, 1, -2); scene.add(rim2);
  // brasas: puntos que suben, calculados en el sombreador (deterministas: dependen solo de uTime)
  const N = o.embers ?? 420, pos = new Float32Array(N * 3), sd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { pos.set([0, 0, 0], i * 3); sd.set([rnd(i * 3.1), rnd(i * 7.7), rnd(i * 1.3), rnd(i * 9.9)], i * 4); }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); eg.setAttribute('seed', new THREE.BufferAttribute(sd, 4));
  const em = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uAmt: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float uTime, uAmt; varying float vA;
    void main(){ float life = 4.0 + seed.w * 5.0; float k = fract(uTime / life + seed.x);
      vec3 p = vec3((seed.x - 0.5) * 18.0 + sin(uTime * 0.7 + seed.y * 20.0) * 0.6, -1.6 + k * 9.0, -9.0 + seed.z * 9.5);
      p.x += sin(k * 6.0 + seed.z * 9.0) * 0.4;
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
      vA = sin(k * 3.14159) * uAmt * (0.4 + 0.6 * seed.y); gl_PointSize = (3.0 + seed.w * 7.0) * 26.0 / -mv.z; }`,
    fragmentShader: `varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); float a = smoothstep(0.5, 0.0, r);
      gl_FragColor = vec4(vec3(1.0, 0.55, 0.18) * a * vA * 1.6, 1.0); }` });
  const embers = new THREE.Points(eg, em); embers.frustumCulled = false; g0.add(embers);
  return { group: g0, floor, halo, embers, rim, rim2, key, update(t) { em.uniforms.uTime.value = t; } };
}

// ------------------------------------------------------------------ grabaciones reales (fotogramas a 30 fps en out/rec_*)
const REC_N = {};
const REC = new Map();
const base = new URL('../out/', import.meta.url).href;
function loadImg(src) { const im = new Image(); im.src = src; return im.decode().then(() => im).catch(() => null); }
export async function recFrame(name, sec) {
  const i = Math.max(1, Math.round(sec * 30) + 1);
  const key = name + i;
  if (!REC.has(key)) REC.set(key, loadImg(`${base}rec_${name}/r${String(i).padStart(4, '0')}.jpg`));
  const im = await REC.get(key);
  if (REC.size > 400) { const k0 = REC.keys().next().value; REC.delete(k0); }
  return im;
}

// ------------------------------------------------------------------ el MÓVIL (pantalla = lienzo que se repinta)
export const SCR_W = 552, SCR_H = 1200;                         // proporción de la grabación (1206 x 2622)
export function makePhone() {
  const g0 = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.13, 0.085, 6, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.85, roughness: 0.28 }));
  g0.add(body);
  const edge = new THREE.Mesh(new RoundedBoxGeometry(1.012, 2.142, 0.06, 6, 0.112), new THREE.MeshStandardMaterial({ color: 0x5b5f66, metalness: 1, roughness: 0.22 }));
  g0.add(edge);
  const tex = canvasTex(SCR_W, SCR_H, (x, w, h) => { x.fillStyle = '#0d0e11'; x.fillRect(0, 0, w, h); });
  const scrGeo = new THREE.ShapeGeometry((() => { const s = new THREE.Shape(), w = 0.93, h = 2.02, r = 0.08;
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; })(), 6);
  // UV de 0 a 1 sobre la pantalla
  const uv = scrGeo.attributes.uv, p = scrGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.93 + 0.5, p.getY(i) / 2.02 + 0.5);
  const scr = new THREE.Mesh(scrGeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  scr.position.z = 0.0435; g0.add(scr);
  // reflejo sutil del cristal
  const glare = new THREE.Mesh(scrGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false,
    map: canvasTex(64, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#000'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }) }));
  glare.position.z = 0.0445; g0.add(glare);
  scene.add(g0);
  const ctx = tex.userData.ctx;
  return { group: g0, tex, ctx, w: SCR_W, h: SCR_H, mat: scr.material,
    async paint(fn) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#0d0e11'; ctx.fillRect(0, 0, SCR_W, SCR_H); await fn(ctx, SCR_W, SCR_H); tex.needsUpdate = true; } };
}
// pinta un fotograma de grabación en la pantalla (cover), tapa la barra de estado y pone una propia
export async function paintRec(x, name, sec, o = {}) {
  const im = await recFrame(name, sec);
  if (!im) { x.fillStyle = '#300'; x.fillRect(0, 0, x.canvas.width, x.canvas.height); return; }
  const z = o.zoom || 1, fx = o.fx ?? 0.5, fy = o.fy ?? 0.5, CW = x.canvas.width, CH = x.canvas.height;
  const s = Math.max(CW / im.width, CH / im.height) * z;
  const dw = im.width * s, dh = im.height * s;
  let FX_ = fx, FY_ = fy;                                            // o.cx, o.cy: punto de la grabación (0..1) que queda centrado
  if (o.cx !== undefined && dw > CW) FX_ = cl((CW / 2 - o.cx * dw) / (CW - dw));
  if (o.cy !== undefined && dh > CH) FY_ = cl((CH / 2 - o.cy * dh) / (CH - dh));
  const dx = (CW - dw) * FX_, dy = (CH - dh) * FY_;
  x.drawImage(im, dx, dy, dw, dh);
  if (o.cover) for (const [a, b, c, d, lab] of o.cover) {           // tapar nombres: [x, y, w, h, texto] en px de la grabación de 600 de ancho
    const k = s * im.width / 600; x.fillStyle = o.coverFill || '#121316'; x.fillRect(dx + a * k, dy + b * k, c * k, d * k);
    if (lab) T2(x, lab, dx + (a + 4) * k, dy + (b + d * 0.78) * k, d * k * 0.85, 'rgba(255,255,255,0.85)', 'left', 'Bebas'); }
  if (o.status !== false) statusBar(x);
}
export function statusBar(x) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SCR_W, 46);
  T2(x, '9:41', 40, 32, 22, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(SCR_W - 110 + i * 9, 30 - i * 4, 6, 6 + i * 4);
  rr(x, SCR_W - 66, 16, 36, 18, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(SCR_W - 63, 19, 26, 12);
}
export function appHeader(x, title = 'BOMBERADOS', y = 96) {         // cabecera de las recreaciones
  x.fillStyle = '#0d0e11'; x.fillRect(0, 46, SCR_W, y + 20);
  T2(x, title, 34, y, 44, '#fff', 'left', 'Bebas');
  x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 3; i++) x.fillRect(SCR_W - 70, y - 30 + i * 11, 34, 4);
}
// rejilla de puntos de fondo para las pantallas recreadas
export function screenBg(x) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SCR_W, SCR_H);
  x.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < SCR_W; i += 24) for (let j = 0; j < SCR_H; j += 24) x.fillRect(i, j, 2, 2);
}
export function tap(x, X, Y, k) {                                    // toque del dedo (k: 0..1)
  if (k <= 0 || k >= 1) return;
  x.beginPath(); x.arc(X, Y, 20 + 70 * k, 0, 7); x.fillStyle = `rgba(255,122,26,${0.45 * (1 - k)})`; x.fill();
  x.beginPath(); x.arc(X, Y, 22, 0, 7); x.fillStyle = `rgba(255,255,255,${0.8 * (1 - sm(0.4, 1, k))})`; x.fill();
}

// ------------------------------------------------------------------ MONITOR (para la versión web de la app: simulacro)
export function makeMonitor(cw = 900, ch = 1015, w = 1.3) {
  const g0 = new THREE.Group(), h = w * ch / cw;
  g0.add(new THREE.Mesh(new RoundedBoxGeometry(w + 0.12, h + 0.12, 0.08, 6, 0.05), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.8, roughness: 0.3 })));
  const tex = canvasTex(cw, ch, (x, W, H) => { x.fillStyle = '#0d0e11'; x.fillRect(0, 0, W, H); });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.041; g0.add(scr);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.9, roughness: 0.3 })); foot.position.set(0, -h / 2 - 0.3, -0.06); g0.add(foot);
  const base0 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), foot.material); base0.position.set(0, -h / 2 - 0.6, 0); g0.add(base0);
  scene.add(g0); const ctx = tex.userData.ctx;
  return { group: g0, tex, ctx, w: cw, h: ch,
    async paint(fn) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#0d0e11'; ctx.fillRect(0, 0, cw, ch); await fn(ctx, cw, ch); tex.needsUpdate = true; } };
}

// ------------------------------------------------------------------ planos con CORTES (Javi: un corte cada 1–2 s, la cámara sigue lo que pasa)
// list: [{t, p, l, fov, p2, l2, fov2}] — cada plano va de (p, l) a (p2, l2) suavemente hasta el siguiente; corte seco entre planos
export function camShots(list) {
  return t => {
    let i = 0; while (i + 1 < list.length && list[i + 1].t <= t) i++;
    const s = list[i], e = i + 1 < list.length ? list[i + 1].t : T.end, k = sm(0, 1, cl((t - s.t) / Math.max(0.1, e - s.t)));
    const P = s.p2 || s.p, Lk = s.l2 || s.l;
    return { p: V(mx(s.p[0], P[0], k), mx(s.p[1], P[1], k), mx(s.p[2], P[2], k)), l: V(mx(s.l[0], Lk[0], k), mx(s.l[1], Lk[1], k), mx(s.l[2], Lk[2], k)),
      fov: mx(s.fov ?? 34, s.fov2 ?? s.fov ?? 34, k), cut: s.t };
  };
}

// ------------------------------------------------------------------ tarjeta 3D con lienzo (px → metros: 1 m = 400 px)
export function cardMesh(wpx, hpx, draw, o = {}) {
  const tex = canvasTex(wpx, hpx, draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wpx / 400, hpx / 400), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: o.depthWrite ?? false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = o.order ?? 5; m.userData.tex = tex; scene.add(m); return m;
}
export function redraw(m, draw) { const x = m.userData.tex.userData.ctx, c = m.userData.tex.userData.canvas; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height); m.userData.tex.needsUpdate = true; }
// visibilidad/opacidad de un objeto (con sus hijos)
export function vis(o, a) {
  o.visible = a > 0.002;
  o.traverse(c => { if (c.material) { const ms = Array.isArray(c.material) ? c.material : [c.material];
    for (const m of ms) { if (m.userData.op0 === undefined) m.userData.op0 = m.opacity; m.transparent = true; m.opacity = m.userData.op0 * a; } } });
}

// ------------------------------------------------------------------ ruleta 3D (como la de la app: 8 sectores con icono)
export function makeWheel(o = {}) {
  const g0 = new THREE.Group(), n = o.n ?? 8, R = o.r ?? 1.6, cols = o.cols || WHEEL_COLS, icons = o.icons || ['llama', 'casco', 'cruz', 'camion', 'casco', 'hidrante', 'gota', 'rayo'];
  const disc = new THREE.Group(); g0.add(disc);
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI / 2 - (i + 1) * 2 * Math.PI / n;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.12, 24, 1, false, a0, 2 * Math.PI / n),
      new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.45, metalness: 0.1, emissive: cols[i % cols.length], emissiveIntensity: 0.18 }));
    seg.rotation.x = Math.PI / 2; disc.add(seg);
    const ic = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false,
      map: canvasTex(200, 200, (x) => { x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 12; icon(x, icons[i % icons.length], 100, 100, 150, '#fff'); }) }));
    const am = a0 + Math.PI / n; ic.position.set(Math.sin(am) * R * 0.64, Math.cos(am) * R * 0.64, 0.065); ic.rotation.z = -am; disc.add(ic);
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.02, R, 0.13), new THREE.MeshStandardMaterial({ color: 0x2a2526 }));
    ln.position.set(Math.sin(a0) * R / 2, Math.cos(a0) * R / 2, 0); ln.rotation.z = -a0; disc.add(ln);
  }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.04, 0.07, 12, 96), new THREE.MeshStandardMaterial({ color: 0x2e2a2c, metalness: 0.7, roughness: 0.3 }));
  g0.add(rim);
  // bombillas del borde (como un concurso)
  const bulbs = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd65c, toneMapped: false }));
    b.position.set(Math.sin(a) * (R + 0.04), Math.cos(a) * (R + 0.04), 0.08); g0.add(b); bulbs.push(b); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 32), new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.5 }));
  hub.rotation.x = Math.PI / 2; hub.position.z = 0.04; g0.add(hub);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.3 }));
  ptr.position.set(0, R + 0.18, 0.1); ptr.rotation.z = Math.PI; g0.add(ptr);
  scene.add(g0);
  return { group: g0, disc, bulbs, R,
    update(t, ang, lights = 1) { disc.rotation.z = ang; bulbs.forEach((b, i) => { const on = ((i + Math.floor(t * 8)) % 2) ? 1 : 0.25; b.material.color.setRGB(1 * on * lights + 0.1, 0.84 * on * lights + 0.05, 0.36 * on * lights); }); } };
}
// ángulo de una ruleta que gira y frena: gira de t0 a t1 y se para en el sector «stop»
export function spinAngle(t, t0, t1, turns, stopAng = 0) {
  const k = cl((t - t0) / (t1 - t0)); const e = 1 - Math.pow(1 - k, 3);
  return stopAng + turns * 2 * Math.PI * (e - 1);
}

// ------------------------------------------------------------------ placa BOMBERADOS dorada (3D) para el cierre
export function makePlate(label = 'BOMBERADOS', sub = '') {
  const g0 = new THREE.Group();
  const w = sub ? 3.6 : 3.4, h = 0.95;
  const goldM = new THREE.MeshStandardMaterial({ color: 0xf2b233, metalness: 1, roughness: 0.25, emissive: 0x6a3a06, emissiveIntensity: 0.5 });
  g0.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.16, 6, 0.14), goldM));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, h * 0.9), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false,
    map: canvasTex(1200, 300, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#FFD65C'); gr.addColorStop(1, '#E88C1E');
      rr(x, 6, 6, W - 12, H - 12, 50); x.fillStyle = gr; x.fill(); x.fillStyle = 'rgba(255,240,190,0.35)'; rr(x, 30, 22, W - 60, 26, 13); x.fill();
      const px = fit(x, label, sub ? W * 0.68 : W * 0.86, 230); T2(x, label, sub ? W * 0.42 : W / 2, H / 2 + px * 0.36, px, '#160F05');
      if (sub) { rr(x, W * 0.79, H / 2 - 70, 200, 140, 26); x.fillStyle = '#160F05'; x.fill(); T2(x, sub, W * 0.79 + 100, H / 2 + 46, 128, '#FFD65C'); } }) }));
  face.position.z = 0.082; g0.add(face);
  scene.add(g0); return g0;
}

// ------------------------------------------------------------------ mapa de España por puntos (península + Baleares + Canarias)
const SPAIN = [[-9.3, 42.9], [-9.2, 43.2], [-8.3, 43.55], [-7.7, 43.75], [-7.0, 43.55], [-5.8, 43.65], [-4.5, 43.4], [-3.8, 43.48], [-3.0, 43.35], [-1.8, 43.38],
  [-1.4, 43.1], [-0.7, 42.85], [0.7, 42.85], [1.45, 42.45], [2.2, 42.43], [3.18, 42.43], [3.2, 41.9], [2.2, 41.35], [1.0, 41.05], [0.6, 40.6], [-0.2, 39.7],
  [-0.3, 39.4], [0.2, 38.75], [-0.5, 38.3], [-0.75, 37.6], [-1.33, 37.55], [-2.0, 36.75], [-2.9, 36.7], [-4.4, 36.7], [-5.0, 36.45], [-5.6, 36.0], [-6.0, 36.3],
  [-6.35, 36.8], [-6.9, 37.2], [-7.4, 37.2], [-7.5, 37.5], [-7.0, 38.2], [-7.3, 38.6], [-7.0, 39.0], [-7.5, 39.6], [-6.9, 40.25], [-6.85, 41.0], [-6.2, 41.6],
  [-6.6, 41.95], [-7.9, 41.85], [-8.2, 42.1], [-8.87, 41.87], [-8.9, 42.4]];
const ISLAS = [[2.95, 39.6, 0.42, 0.25], [4.1, 39.95, 0.18, 0.1], [1.4, 38.95, 0.13, 0.1],                    // Mallorca, Menorca, Ibiza
  [-1.2, 35.2, 0.3, 0.2], [-2.0, 35.35, 0.22, 0.2], [-2.8, 35.25, 0.25, 0.22], [-3.6, 35.2, 0.22, 0.18], [-0.4, 35.55, 0.2, 0.25]];   // Canarias (recuadro)
function inPoly(px, py, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
  const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) c = !c; } return c; }
export const geo = (lon, lat, k = 0.42) => [(lon + 3.7) * 0.79 * k, -(lat - 40.2) * k];   // (x, z) en metros
export function spainPoints(step = 0.16) {
  const pts = [];
  for (let lat = 35; lat < 44; lat += step) for (let lon = -9.5; lon < 4.5; lon += step / 0.79) {
    let ok = inPoly(lon, lat, SPAIN);
    for (const [cx, cy, rx, ry] of ISLAS) if (((lon - cx) / rx) ** 2 + ((lat - cy) / ry) ** 2 < 1) ok = true;
    if (ok) pts.push([lon, lat]);
  }
  return pts;
}
export function spainOutline() { return SPAIN; }

// ------------------------------------------------------------------ cámara: trayectoria suave por fotogramas clave
// keys: [{t, p: [x,y,z], l: [x,y,z], fov}] — interpolación cúbica de Hermite (Catmull-Rom con tiempos), velocidad 0 en los extremos
export function camPath(keys) {
  const comp = (i, f) => keys[i][f];
  function interp(t, f, dim) {
    if (t <= keys[0].t) return dim ? comp(0, f).slice() : comp(0, f);
    const n = keys.length; if (t >= keys[n - 1].t) return dim ? comp(n - 1, f).slice() : comp(n - 1, f);
    let i = 0; while (keys[i + 1].t < t) i++;
    const t0 = keys[i].t, t1 = keys[i + 1].t, u = (t - t0) / (t1 - t0), h = t1 - t0;
    const tan = (j, d) => { if (j === 0 || j === n - 1) return 0; const a = keys[j - 1], b = keys[j + 1]; const va = dim ? a[f][d] : a[f], vb = dim ? b[f][d] : b[f]; return (vb - va) / (b.t - a.t); };
    const one = d => { const p0 = dim ? comp(i, f)[d] : comp(i, f), p1 = dim ? comp(i + 1, f)[d] : comp(i + 1, f);
      const m0 = tan(i, d) * h, m1 = tan(i + 1, d) * h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
    return dim ? [0, 1, 2].map(one) : one(0);
  }
  return t => ({ p: V(...interp(t, 'p', true)), l: V(...interp(t, 'l', true)), fov: interp(t, 'fov', false) });
}
export function applyCam(c, shake = 0, t = 0) {
  cam.position.copy(c.p); cam.fov = c.fov; cam.updateProjectionMatrix();
  const l = c.l.clone(); if (shake) { l.x += Math.sin(t * 53) * shake; l.y += Math.cos(t * 47) * shake; }
  cam.lookAt(l);
}

// ------------------------------------------------------------------ capa 2D (encima del 3D)
export function title2D(s, y, px, a = 1, o = {}) {              // titular en Bebas con *naranja*, sombra y escala de golpe
  if (a <= 0) return;
  g.save(); g.globalAlpha = cl(a); g.translate(540, y); const sc = o.scale ?? 1; g.scale(sc, sc);
  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 36;
  const lines = [].concat(s);
  lines.forEach((l, i) => richText(g, l, 0, i * px * 0.98, px, o.col || COL.WHITE, o.hi || COL.ORANGE));
  g.restore();
}
export function chip(x, y, s, col, a, scale = 1, px = 54, o = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = cl(a); g.translate(x, y); g.scale(scale, scale);
  g.font = `400 ${px}px Bebas`; const tw = g.measureText(s.replace(/\*/g, '')).width; const w = tw + px * 1.1, h = px * 1.5;
  rr(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = o.fill || 'rgba(14,15,18,0.92)'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 24; g.fill(); g.shadowBlur = 0;
  g.lineWidth = 4; g.strokeStyle = col; g.stroke();
  richText(g, s, 0, px * 0.36, px, o.txt || COL.WHITE, col);
  g.restore();
}
// cierre: el lema bajo la placa 3D
export function lema2D(lines, y, a) { if (a <= 0) return; g.save(); g.globalAlpha = cl(a); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 30;
  [].concat(lines).forEach((l, i) => richText(g, l, 540, y + i * 70, 64, COL.WHITE, COL.GOLD2)); g.restore(); }

// ------------------------------------------------------------------ bucle de render
let UPDATE = null, OVERLAY = null, CAMF = null;
export const FX = { flash: 0, dim: 1, shake: 0, vig: 1 };
window.renderAt = async t => {
  FX.flash = 0; FX.dim = 1; FX.shake = 0;
  const c = CAMF(t);
  await UPDATE(t, c);
  applyCam(c, FX.shake, t);
  grade.uniforms.uTime.value = t; grade.uniforms.uFlash.value = FX.flash; grade.uniforms.uVig.value = FX.vig;
  grade.uniforms.uDim.value = FX.dim * (1 - sm(T.end - 0.3, T.end, t)) * sm(0, 0.08, t + 0.04);
  composer.render();
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2);
  await OVERLAY(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
};
window.renderCover = () => window.renderAt(window.COVER_T ?? 2.0);
// build(): crea el mundo (con T ya calculado); devuelve { camPath, update(t, c), overlay(t) }
export function start(build) {
  (async () => {
    try {
      while (window.END === undefined) await new Promise(r => setTimeout(r, 30));
      await document.fonts.ready;
      setupTimes();
      const B = await build();
      UPDATE = B.update; OVERLAY = B.overlay || (() => {}); CAMF = B.cam;
      window.DBG = { scene, cam, THREE, update: async t => { const c = CAMF(t); await UPDATE(t, c); applyCam(c, 0, t); } };
      window.__T = () => T;
      renderer.compile(scene, cam);
      window.READY3D = true;
    } catch (e) { window.failed = 'app: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
  })();
}
