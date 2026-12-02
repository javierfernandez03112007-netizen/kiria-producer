// «Lotería de Navidad: ¿cuánto te devuelve de verdad tu décimo?» (kiria.ai, 1-12-2026). Motor del chip (`projects/chip_euv/`).
// Un teatro a oscuras con el bombo, los décimos, las monedas, contadores y etiquetas (ver PLAN.md y engine/REFERENCIAS.md).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { triTable, MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
let FONT3 = null;                                  // letra de los textos 3D (Inter Black)
import { W, H, clamp, prog, lerp, eo, eio, ss, loadTopo, ringSegments, ll, fatLines, arcPoints } from './lib.js';

// ---------------------------------------------------------------- render, resplandor y acabado
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
const PR = window.PR || 1; renderer.setPixelRatio(PR); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true;
const rtA = new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: 4 });
rtA.depthTexture = new THREE.DepthTexture(W * PR, H * PR); rtA.depthTexture.type = THREE.FloatType;
const BLW = Math.round(W * PR / 4), BLH = Math.round(H * PR / 4);
const rtB = [0, 1].map(() => new THREE.WebGLRenderTarget(BLW, BLH, { type: THREE.HalfFloatType }));
const rtC = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.round(BLW / 2), Math.round(BLH / 2), { type: THREE.HalfFloatType }));
// los chorros de motores y cohetes van aparte: a media resolución y sin multimuestreo, y se suman luego a la imagen y al resplandor
const rtF = new THREE.WebGLRenderTarget(Math.round(W * PR / 2), Math.round(H * PR / 2), { type: THREE.HalfFloatType });
const fxScene = new THREE.Scene();
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
// profundidad de campo (como un objetivo de cine): desenfoque por disco según la distancia a lo enfocado (de una sola pasada, «bokeh» de Gustafsson)
const rtD = new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType });
const dofM = new THREE.ShaderMaterial({ uniforms: { tA: { value: null }, tD: { value: null }, focus: { value: 30 }, scale: { value: 0 }, logF: { value: 13 }, px: { value: new THREE.Vector2(1 / (W * PR), 1 / (H * PR)) }, maxR: { value: 18 * PR } },
  vertexShader: VS, depthTest: false,
  fragmentShader: `uniform sampler2D tA, tD; uniform float focus, scale, logF, maxR; uniform vec2 px; varying vec2 vUv;
    float lin(vec2 uv){ return exp2(texture2D(tD, uv).x * logF) - 1.0; }
    float bs(float z){ return clamp(abs(1.0 / focus - 1.0 / max(z, 0.01)) * scale, 0.0, 1.0) * maxR; }
    void main(){ float zc = lin(vUv), cs = bs(zc); vec3 col = texture2D(tA, vUv).rgb; float tot = 1.0;
      if (scale <= 0.0) { gl_FragColor = vec4(col, 1.0); return; }
      for (int i = 0; i < 56; i++) { float fi = float(i) + 0.5, r = sqrt(fi / 56.0) * maxR, a = fi * 2.39996323;
        vec2 tc = vUv + vec2(cos(a), sin(a)) * px * r; float z = lin(tc), ss = bs(z); if (z > zc) ss = min(ss, cs * 2.0);
        float m = smoothstep(r - 0.5, r + 0.5, ss); col += mix(col / tot, texture2D(tA, tc).rgb, m); tot += 1.0; }
      gl_FragColor = vec4(col / tot, 1.0); }` });
const brightM = new THREE.ShaderMaterial({ uniforms: { tA: { value: null }, tF: { value: null }, px: { value: new THREE.Vector2(1.5 / (W * PR), 1.5 / (H * PR)) }, th: { value: 1.7 } }, vertexShader: VS, depthTest: false,
  fragmentShader: `uniform sampler2D tA, tF; uniform vec2 px; uniform float th; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) c += texture2D(tA, vUv + vec2(float(i), float(j)) * px).rgb; c = c / 9.0 + texture2D(tF, vUv).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.);
      float l = max(c.r, max(c.g, c.b)), k = clamp((l - th) / 1.6, 0., 1.); gl_FragColor = vec4(c * k * k, 1.); }` });
const blurM = new THREE.ShaderMaterial({ uniforms: { tA: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false,
  fragmentShader: `uniform sampler2D tA; uniform vec2 d; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tA, vUv).rgb * 0.227027;
      c += (texture2D(tA, vUv + d * 1.384615).rgb + texture2D(tA, vUv - d * 1.384615).rgb) * 0.316216;
      c += (texture2D(tA, vUv + d * 3.230769).rgb + texture2D(tA, vUv - d * 3.230769).rgb) * 0.070270;
      gl_FragColor = vec4(c, 1.); }` });
// desenfoque de movimiento con el flujo de la cámara (traslación + zoom + giro: campo afín medido a la distancia a la
// que se mira), resplandor, aberración cromática, ACES, viñeta y grano. El negro se queda negro.
const post = new THREE.ShaderMaterial({
  uniforms: { tA: { value: null }, tB: { value: null }, tC: { value: null }, tF: { value: null }, tH: { value: null }, m0: { value: new THREE.Vector2() }, a0: { value: new THREE.Vector2() }, J: { value: new THREE.Vector4() },
    fade: { value: 0 }, white: { value: 0 }, fillk: { value: 0 }, fillc: { value: new THREE.Vector3(0.6, 0.85, 0.95) }, vig: { value: 0.38 }, time: { value: 0 }, flash: { value: 0 }, bloom: { value: 0.75 }, ca: { value: 1 }, mbk: { value: 0.8 }, tint: { value: new THREE.Vector3(0, 0, 0) }, grade: { value: 1 }, bw: { value: window.BW ? 1 : 0 } },
  vertexShader: VS,
  fragmentShader: `uniform sampler2D tA, tB, tC, tF, tH; uniform vec2 m0, a0; uniform vec4 J; uniform vec3 tint; uniform float fade, white, vig, time, flash, bloom, ca, mbk, fillk, grade, bw; uniform vec3 fillc; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec2 p = vUv * 2.0 - 1.0, q = p - a0;
      vec2 m = (m0 + vec2(J.x * q.x + J.y * q.y, J.z * q.x + J.w * q.y)) * 0.5 * mbk;
      float L = length(m); if (L > 0.09) m *= 0.09 / L;
      vec2 c = vUv - .5; vec2 cc = c * 0.0035 * ca; vec3 a = vec3(0.), b = vec3(0.);
      // nº de muestras según cuánto se mueve este píxel (1 si está quieto, hasta 24 en los vuelos rápidos)
      int n = int(clamp(ceil(L * 1920.0 / 2.5), 1.0, 24.0)); float fn = float(n);
      for(int i=0;i<24;i++){ if (i >= n) break; float k = n > 1 ? float(i)/(fn-1.0)-0.5 : 0.0; a += texture2D(tA, vUv-m*k).rgb; } a /= fn;
      a.r += (texture2D(tA, vUv+cc).r - texture2D(tA, vUv).r) * 0.8; a.b += (texture2D(tA, vUv-cc).b - texture2D(tA, vUv).b) * 0.8;
      int nb = n < 6 ? n : 6; float fb = float(nb);
      for(int i=0;i<6;i++){ if (i >= nb) break; float k = nb > 1 ? float(i)/(fb-1.0)-0.5 : 0.0; vec2 u=vUv-m*k; b += texture2D(tB, u).rgb * 0.8 + texture2D(tC, u).rgb * 1.15; } b /= fb;
      a += texture2D(tF, vUv).rgb; a += b * bloom;
      a = mix(a, vec3(0.0), fade); a += flash; a += tint;
      a = clamp((a*(2.51*a+0.03))/(a*(2.43*a+0.59)+0.14),0.,1.); a = pow(a, vec3(1.0/2.2));
      float lu = dot(a, vec3(0.2126,0.7152,0.0722));
      a += grade * (vec3(-0.022, 0.012, 0.042) * (1.0 - lu) * (1.0 - lu) + vec3(0.055, 0.02, -0.035) * lu * lu);   // sombras frías, luces cálidas (de cine)
      a = mix(vec3(lu), a, 1.16); a = mix(a, a*a*(3.0-2.0*a), 0.18);
      vec2 d = c*vec2(1.0,0.5625); a *= 1.0 - vig*smoothstep(0.25,0.92,length(d)*1.6);
      a += (h(vUv*vec2(1080.,1920.) + fract(time*7.13)*91.7) - 0.5) * 0.014 * (0.35 + lu);
      if (any(isnan(a))) a = vec3(0.);
      a = mix(a, fillc, fillk);                                                                          // velo de color (entrar en el agua, el calor)
      vec4 hu = texture2D(tH, vUv); a = mix(a, hu.rgb, hu.a);
      a = mix(a, vec3(dot(a, vec3(0.2126,0.7152,0.0722))), bw);
      a = mix(a, vec3(1.0), white);
      gl_FragColor = vec4(clamp(a,0.,1.), 1.0); }`,
  depthTest: false,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), quadScene = new THREE.Scene(); quadScene.add(quad);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const cam = new THREE.PerspectiveCamera(34, W / H, 0.01, 400); cam.layers.enable(1);
const S = {}; window.S = S; window.cam = cam; window.SCN = scene;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const env = (t, t0, t1, fi = 0.3, fo = 0.3) => (t < t0 || t > t1 ? 0 : Math.min(eo(prog(t, t0, fi)), 1 - prog(t, t1 - fo, fo)));
const hash = x => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// azar de verdad para nubes de puntos (hash() con índices seguidos dibuja rayas y columnas)
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (draw) draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g }; return t; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function rrShape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function rbox(w, h, d, m, r = 0.06) {   // caja de bordes redondeados (planta w × h, grosor d en z) que mide exactamente w × h × d
  const rz = Math.min(r, d * 0.45), b = Math.min(r * 0.9, rz, w * 0.45, h * 0.45);
  const s = rrShape(w - 2 * b, h - 2 * b, Math.max(0.0001, Math.min(r - b, (w - 2 * b) * 0.5, (h - 2 * b) * 0.5)));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, d - 2 * rz), bevelEnabled: true, bevelSize: b, bevelThickness: rz, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -Math.max(0.0005, d - 2 * rz) / 2); const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}

// ---------------------------------------------------------------- tiempos (palabras de la voz)
let WORDS = [], END = 71.2, VENV = [];
const norm = w => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');
let K = {};
const voice = t => { const i = t * 100; if (!VENV.length || i < 0 || i >= VENV.length - 1) return 0; const a = Math.floor(i); return lerp(VENV[a], VENV[a + 1], i - a); };

// ---------------------------------------------------------------- líneas gruesas (grosor en píxeles) para aristas, campo y cotas
const LMS = [];
function lineMat(color, width = 1.6, opacity = 1, dashed = false) {
  const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity, depthWrite: false, dashed, dashSize: 0.02, gapSize: 0.03, worldUnits: false, toneMapped: false });
  m.resolution.set(W * PR, H * PR); LMS.push(m); return m;
}
// aristas de una malla (estilo plano técnico): se añaden como hijo de la malla
function edges(mesh, color = 0xdfe6ee, width = 1.3, thresh = 28, opacity = 0) {
  const eg = new THREE.EdgesGeometry(mesh.geometry, thresh), g = new LineSegmentsGeometry().fromEdgesGeometry(eg);
  const l = new LineSegments2(g, lineMat(color, width, opacity)); l.renderOrder = 3; mesh.add(l); mesh.userData.edges = l; return l;
}
function polyline(pts, mat) { const g = new LineGeometry(); g.setPositions(pts.flatMap(p => [p.x, p.y, p.z])); const l = new Line2(g, mat); l.computeLineDistances(); l.renderOrder = 4; return l; }
// ---------------------------------------------------------------- utilidades de cámara y animación
// interpolación cúbica monótona (Fritsch–Carlson) con los tiempos reales: suave y sin pasarse nunca de largo.
function mono(t, T, Y) {
  const n = T.length; if (t <= T[0]) return Y[0]; if (t >= T[n - 1]) return Y[n - 1];
  let i = 0; while (t > T[i + 1]) i++;
  const d = k => (Y[k + 1] - Y[k]) / (T[k + 1] - T[k]), hh = k => T[k + 1] - T[k];
  const m = k => { if (k <= 0 || k >= n - 1) return 0; const a = d(k - 1), b = d(k); if (a * b <= 0) return 0; const h0 = hh(k - 1), h1 = hh(k); return 3 * (h0 + h1) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b); };
  const h = hh(i), u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m(i + 1);
}
// cámara por claves: [[t, [x,y,z] posición, [x,y,z] mira, fov?, roll?], …]
function camKeys(t, KS) {
  const T = KS.map(k => k[0]), comp = (j, c) => mono(t, T, KS.map(k => k[j][c]));
  return { p: v3(comp(1, 0), comp(1, 1), comp(1, 2)), l: v3(comp(2, 0), comp(2, 1), comp(2, 2)), f: mono(t, T, KS.map(k => k[3] || 34)), roll: mono(t, T, KS.map(k => k[4] || 0)) };
}
const keyed = (t, KS) => mono(t, KS.map(k => k[0]), KS.map(k => k[1]));     // valor escalar por claves
const sm5 = x => x * x * x * (x * (x * 6 - 15) + 10);
const win = (t, t0, d) => sm5(clamp((t - t0) / d));                           // 0→1 suave entre t0 y t0+d
const pop = (t, t0, d = 0.35) => { const u = clamp((t - t0) / d); if (u <= 0) return 0; if (u >= 1) return 1; return 1 + Math.sin(u * Math.PI * 1.15) * (1 - u) * 0.55 + (eo(u) - 1); }   // aparece con rebote
const pops = (t, t0, d = 0.35) => Math.max(0.0001, pop(t, t0, d));
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();
function wpos(o, out = new THREE.Vector3()) { o.updateWorldMatrix(true, false); return out.setFromMatrixPosition(o.matrixWorld); }

// ---------------------------------------------------------------- materiales
const plastic = (c, r = 0.22) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 });
const metal = (c = 0xd8dde6, r = 0.18) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 1 });
const paint = (c, r = 0.3, cc = 1) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0.08, clearcoat: cc, clearcoatRoughness: 0.12 });
const glowM = (c, i = 2.5) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: i, roughness: 0.5 });
const basicGlow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const PL = { yellow: 0xf2b415, orange: 0xff6a2b, red: 0xff3b4e, blue: 0x3d8bff, sky: 0x46b4ff, green: 0x19d98a, teal: 0x22c0b0, violet: 0x8a5cff, pink: 0xff6fb5, white: 0xf3f5f9, navy: 0x1b2a4a, dark: 0x1a1d24, steel: 0xc9ced6 };
const MAT = {};
function mats() {
  for (const k in PL) MAT[k] = plastic(PL[k], 0.2);
  MAT.steel = metal(0xd2d7df, 0.22); MAT.dsteel = metal(0x7c8592, 0.35); MAT.gold = metal(0xffc861, 0.2); MAT.copper = metal(0xe08a52, 0.25); MAT.ti = metal(0xb8bcc4, 0.3);
  MAT.rubber = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.7 });
  MAT.black = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.55, metalness: 0.2 });
  MAT.glass = new THREE.MeshPhysicalMaterial({ color: 0x0d1626, roughness: 0.04, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.02 });
}

// ---------------------------------------------------------------- piezas comunes
function cyl(rt, rb, h, m, seg = 32) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); c.castShadow = true; c.receiveShadow = true; return c; }
function sph(r, m, ws = 24, hs = 16) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m); s.castShadow = true; return s; }
function tube(pts, r, m, seg, closed = false, rs = 10) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg || pts.length * 6, r, rs, closed), m); t.castShadow = true; return t; }
function bar(a, b, r, m, seg = 8) { const d = b.clone().sub(a), L = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); c.castShadow = true; return c; }
function arrow3(len, m, r = 0.05) {         // flecha gruesa a lo largo de +y (base en 0)
  const g = new THREE.Group();
  const sh = cyl(r, r, 1, m, 16); g.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, r * 4.5, 24), m); hd.castShadow = true; g.add(hd);
  g.userData.setLen = L => { const hl = r * 4.5, s = Math.max(0.001, L - hl); sh.scale.y = s; sh.position.y = s / 2; hd.position.y = s + hl / 2; hd.visible = L > 0.01; sh.visible = L > 0.01; };
  g.userData.setLen(len); return g;
}
function lathe(prof, seg = 48, m, phiStart = 0, phiLen = Math.PI * 2) {      // (sin puntos repetidos seguidos: darían normales NaN → píxeles negros que el resplandor convierte en cuadrados)
  const pts = []; for (const [r, y] of prof) { const q = new THREE.Vector2(r, y); if (!pts.length || q.distanceTo(pts[pts.length - 1]) > 1e-6) pts.push(q); }
  const g = new THREE.Mesh(new THREE.LatheGeometry(pts, seg, phiStart, phiLen), m); g.castShadow = true; g.receiveShadow = true; return g; }
function label(txt, { size = 80, color = '#ffffff', w = 1.6, weight = 800, pill = false, font = 'Inter', bg = 'rgba(20,22,26,.82)' } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `${weight} ${size}px ${font}`;
  const tw = g.measureText(txt).width; c.width = Math.ceil(tw + size * (pill ? 1.4 : 0.6)); c.height = Math.ceil(size * (pill ? 1.9 : 1.4));
  g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (pill) { g.fillStyle = bg; rr(g, 2, 2, c.width - 4, c.height - 4, c.height / 2 - 2); g.fill(); }
  g.fillStyle = color; g.fillText(txt, c.width / 2, c.height / 2 + size * 0.04);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * c.height / c.width), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 9; return m;
}
function pill(txt, color = '#ffffff', bg = 'rgba(16,20,30,.88)', w = 1.4, size = 70) { return label(txt, { size, w, pill: true, color, bg }); }
// rótulo de dos líneas (arriba pequeño y de color, abajo grande y blanco) en una pastilla
function pill2(l1, l2, c1 = '#9fd0ff', w = 1.0) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), s1 = 54, s2 = 72; g.font = `800 ${s2}px Inter`; const tw = Math.max(g.measureText(l2).width, (g.font = `800 ${s1}px Inter`, g.measureText(l1).width));
  c.width = Math.ceil(tw + 110); c.height = 230; g.fillStyle = 'rgba(14,18,28,.9)'; rr(g, 2, 2, c.width - 4, c.height - 4, 46); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${s1}px Inter`; g.fillStyle = c1; g.fillText(l1, c.width / 2, 70); g.font = `900 ${s2}px Inter`; g.fillStyle = '#ffffff'; g.fillText(l2, c.width / 2, 152);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * c.height / c.width), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 9; return m;
}
function lookLab(l, k, pos) { l.visible = k > 0.01; l.material.opacity = Math.min(1, k); if (pos) l.position.copy(pos); l.quaternion.copy(cam.quaternion); if (l.parent) { const q = new THREE.Quaternion(); l.parent.getWorldQuaternion(q); l.quaternion.premultiply(q.invert()); } }
let _starT = null;
function starTex0() { return _starT || (_starT = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); })); }
function sparks(Z, n = 80, color = 0xffe08a, size = 0.045) { const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)), new THREE.PointsMaterial({ color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: starTex0() })); Z.add(p); p.userData.n = n; p.frustumCulled = false; return p; }
function burst(p, c, t, t0, spread = 1, life = 0.6, loop = true, grav = 3) {
  const a = p.geometry.attributes.position.array, n = p.userData.n;
  for (let i = 0; i < n; i++) { let tt = (t - t0) + hash(i) * life * (loop ? 1 : 0.15); tt = loop ? tt % life : Math.max(0, tt); const th = hash(i * 3) * Math.PI * 2, ph = (hash(i * 7) - 0.3) * 1.6, v = (1.2 + hash(i * 11) * 2.2) * spread;
    a[i * 3] = c.x + Math.cos(th) * Math.cos(ph) * v * tt; a[i * 3 + 1] = c.y + Math.sin(ph) * v * tt - grav * tt * tt; a[i * 3 + 2] = c.z + Math.sin(th) * Math.cos(ph) * v * tt; }
  p.geometry.attributes.position.needsUpdate = true;
}
const setOp = (g, a) => g.traverse(o => { if (o.material && !o.userData.keepOp) { o.material.transparent = a < 0.999 || !!o.userData.tr; o.material.opacity = a * (o.userData.op0 ?? 1); o.material.depthWrite = a > 0.5 && !o.userData.tr; } });
const show = (o, k) => { o.visible = k > 0.002; if (o.visible) o.scale.setScalar(Math.max(0.0001, k) * (o.userData.s0 || 1)); };
function facePlane(tex, w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.35, metalness: 0 })); return m; }
// segmentos sueltos (líneas gruesas) que se pueden mover cada fotograma
function segSet(n, color, width = 2, opacity = 1) {
  const g = new LineSegmentsGeometry(), arr = new Float32Array(n * 6); g.setPositions(arr);
  const l = new LineSegments2(g, lineMat(color, width, opacity)); l.frustumCulled = false; l.renderOrder = 4;
  l.userData = { arr, n, set(i, a, b) { arr.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); }, flush() { const ib = g.attributes.instanceStart.data; ib.array.set(arr); ib.needsUpdate = true; } };
  return l;
}
function drawLine(pts, color, width = 2, opacity = 1) { const l = polyline(pts, lineMat(color, width, opacity)); l.userData.nseg = pts.length - 1; l.frustumCulled = false; return l; }
function drawK(l, k) { const n = l.userData.nseg, m = Math.floor(n * clamp(k)); l.geometry.instanceCount = m; l.visible = m > 0; }

// ---------------------------------------------------------------- maniquí articulado (plástico brillante), birrete, diploma, interrogación (de «Industrial»)
function makeDoll(m) {
  const d = new THREE.Group(), J = {};
  const cap = (r, h) => new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 6, 14), m);
  const pivot = (parent, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  J.hip = pivot(d, 0, 0.5, 0);
  const pel = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), m); pel.scale.set(1.3, 0.8, 0.9); J.hip.add(pel);
  J.chest = pivot(J.hip, 0, 0.05, 0); const tor = cap(0.085, 0.22); tor.position.y = 0.17; tor.scale.set(1.25, 1, 0.8); J.chest.add(tor);
  J.neck = pivot(J.chest, 0, 0.36, 0); const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 18), m); head.scale.set(0.9, 1.1, 0.95); head.position.y = 0.08; J.neck.add(head); J.head = head;
  for (const sd of [-1, 1]) {
    const sh = pivot(J.chest, sd * 0.13, 0.31, 0); const ua = cap(0.032, 0.14); ua.position.y = -0.09; sh.add(ua);
    const el = pivot(sh, 0, -0.19, 0); const la = cap(0.028, 0.13); la.position.y = -0.085; el.add(la);
    const hand = pivot(el, 0, -0.19, 0); const hm = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), m); hand.add(hm);
    const hp = pivot(J.hip, sd * 0.07, -0.03, 0); const ul = cap(0.042, 0.18); ul.position.y = -0.12; hp.add(ul);
    const kn = pivot(hp, 0, -0.25, 0); const ll = cap(0.036, 0.17); ll.position.y = -0.11; kn.add(ll);
    J[sd < 0 ? 'shL' : 'shR'] = sh; J[sd < 0 ? 'elL' : 'elR'] = el; J[sd < 0 ? 'hL' : 'hR'] = hand; J[sd < 0 ? 'hpL' : 'hpR'] = hp; J[sd < 0 ? 'knL' : 'knR'] = kn;
  }
  d.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  d.userData.J = J; return d;
}
function birrete() {
  const g = new THREE.Group(), m = plastic(0x14161c, 0.25), gold = plastic(0xffc21a, 0.2);
  const board = rbox(1, 0.06, 1, m, 0.02); board.position.y = 0.3; g.add(board);
  const capb = cyl(0.36, 0.4, 0.3, m, 40); capb.position.y = 0.14; g.add(capb);
  const btn = cyl(0.05, 0.05, 0.03, gold, 16); btn.position.y = 0.345; g.add(btn);
  const cord = tube([v3(0, 0.345, 0), v3(0.25, 0.345, 0.25), v3(0.46, 0.34, 0.46)], 0.012, gold, 12); g.add(cord);
  const hang = tube([v3(0.46, 0.34, 0.46), v3(0.5, 0.15, 0.5), v3(0.52, -0.05, 0.5)], 0.012, gold, 12); g.add(hang);
  const tas = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 12), gold); tas.position.set(0.52, -0.1, 0.5); g.add(tas);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function diploma() {
  const g = new THREE.Group(); const p = cyl(0.045, 0.045, 0.36, plastic(0xfaf3e0, 0.4), 24); p.rotation.z = Math.PI / 2; g.add(p);
  const rib = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.012, 8, 24), plastic(PL.red, 0.25)); rib.rotation.y = Math.PI / 2; g.add(rib); return g;
}
function qmark(m) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 18; i++) { const a = lerp(Math.PI * 0.92, -Math.PI * 0.42, i / 18); pts.push(v3(Math.cos(a) * 0.15, 0.2 + Math.sin(a) * 0.15, 0)); }
  pts.push(v3(0.02, -0.02, 0), v3(0, -0.08, 0)); g.add(tube(pts, 0.042, m, 60));
  const dot = sph(0.05, m); dot.position.y = -0.21; g.add(dot); return g;
}

// ---------------------------------------------------------------- luces (siempre las mismas: no cambia el número y no se recompilan los sombreadores)
function buildRig() {
  const key = new THREE.SpotLight(0xfff3e6, 260, 60, 0.55, 0.65, 1.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.radius = 4; key.shadow.camera.near = 0.5; key.shadow.camera.far = 60;
  scene.add(key); scene.add(key.target);
  const a = new THREE.PointLight(0x37c6ff, 40, 22, 1.6), b = new THREE.PointLight(0xff7a3a, 34, 22, 1.6), f = new THREE.PointLight(0xbfdcff, 16, 26, 1.5);
  const sun = new THREE.DirectionalLight(0xffd2a8, 0); sun.position.set(-40, 18, -30); scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0x8fb4ff, 0x2a1d22, 0.0); scene.add(hemi);
  scene.add(a, b, f); S.rig = { key, a, b, f, sun, hemi };
}
// coloca las luces alrededor de un foco: c = centro, yaw = hacia dónde mira la escena, k = tamaño, pw = potencia
function rigAt(c, yaw = 0, k = 1, pw = 1, angle = 0.55) {
  const R = S.rig, rot = (x, z) => v3(c.x + x * Math.cos(yaw) + z * Math.sin(yaw), 0, c.z - x * Math.sin(yaw) + z * Math.cos(yaw));
  const kp = rot(-3 * k, 6 * k); R.key.position.set(kp.x, c.y + 9 * k, kp.z); R.key.target.position.copy(c); R.key.intensity = 150 * pw * k * k; R.key.distance = 60 * k; R.key.angle = angle;
  R.key.shadow.camera.far = 40 * k; R.key.shadow.camera.near = 0.3 * k;
  const ap = rot(-5 * k, -3 * k); R.a.position.set(ap.x, c.y + 3 * k, ap.z); R.a.intensity = 30 * pw * k * k; R.a.distance = 22 * k;
  const bp = rot(5 * k, -3 * k); R.b.position.set(bp.x, c.y + 3.5 * k, bp.z); R.b.intensity = 26 * pw * k * k; R.b.distance = 22 * k;
  const fp = rot(0, 9 * k); R.f.position.set(fp.x, c.y + 4 * k, fp.z); R.f.intensity = 16 * pw * k * k; R.f.distance = 26 * k;
  R.key.target.updateMatrixWorld();
}

// ---------------------------------------------------------------- estilo plano técnico (de «Civil»): caras oscuras con aristas blancas
const DARK = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.82, metalness: 0.05 });
const DARK2 = new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.8, metalness: 0.05 });
const TEAL = 0x62e3d4, AMBER = 0xffb547, RED = 0xff5247, EDGE = 0xe6ecf2;
function solid(geo, m = DARK, ew = 1.5, ec = EDGE, eo2 = 1) { const s = new THREE.Mesh(geo, m); s.castShadow = true; s.receiveShadow = true; edges(s, ec, ew, 28, eo2); return s; }
function bx(w, h, d, m, ew, ec) { return solid(new THREE.BoxGeometry(w, h, d), m, ew, ec); }
function textPlane(w, h, draw, px = 512) { const t = canvasTex(px, Math.round(px * h / w), draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 5; return m; }
const glowLine = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
// ---------------------------------------------------------------- HUD técnico (lienzo 2D encima del 3D, siempre nítido)
const hudC = document.createElement('canvas'); hudC.width = W * PR; hudC.height = H * PR;
hudC.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none`;
// (no se pone en la página: se compone dentro del último pase de WebGL, así la captura no puede coger un HUD viejo)
const hg = hudC.getContext('2d', { willReadFrequently: true });      // lienzo en memoria (CPU): al subirlo a WebGL siempre lleva lo último dibujado
const hudTex = new THREE.CanvasTexture(hudC); hudTex.colorSpace = THREE.NoColorSpace; hudTex.generateMipmaps = false; hudTex.minFilter = THREE.LinearFilter;
const MONO = '"SpaceMono","DejaVuMono",monospace';
const HC = { white: '#EEF2F6', grey: '#9AA1AB', dim: '#5C636D', amber: '#FFB547', teal: '#62E3D4', red: '#FF5247', green: '#7CF0A9' };
const _pv = new THREE.Vector3();
function proj(v) { _pv.copy(v).project(cam); return { x: (_pv.x + 1) / 2 * W, y: (1 - _pv.y) / 2 * H, ok: _pv.z < 1 && _pv.z > -1 }; }
let HFONT = MONO, HW = [700, 400];
function hfont(px, bold = true) { hg.font = `${bold ? HW[0] : HW[1]} ${px}px ${HFONT}`; }
const typed = (txt, k) => txt.slice(0, Math.floor(txt.length * clamp(k) + 0.001));
function hudBegin() { hg.setTransform(PR, 0, 0, PR, 0, 0); hg.clearRect(0, 0, W, H); hg.lineCap = 'round'; hg.lineJoin = 'round'; }
function glowStroke(col, w, blur = 14) { hg.shadowColor = col; hg.shadowBlur = blur; hg.strokeStyle = col; hg.lineWidth = w; }
function noGlow() { hg.shadowBlur = 0; hg.shadowColor = 'transparent'; }

// cabecera fija (como en la referencia): título, sección, dato a la derecha y el «mensaje» pendiente (bucle abierto)
function header(t, sub, msg, a = 1) {
  if (a <= 0.01) return;
  hg.save(); hg.globalAlpha = a; hg.textBaseline = 'alphabetic';
  const tk = clamp((t + 0.6) / 0.7);
  hg.letterSpacing = '9px'; hfont(44); hg.fillStyle = HC.white; hg.textAlign = 'left'; hg.fillText(typed('CARGA INALÁMBRICA', tk), 54, 142);
  hg.letterSpacing = '4px'; hfont(23, false); hg.fillStyle = HC.grey; hg.fillText(sub, 56, 182);
  hg.fillStyle = 'rgba(238,242,246,.35)'; hg.fillRect(56, 196, 968, 1.5);
  hg.textAlign = 'right'; hg.letterSpacing = '3px';
  hfont(17, false); hg.fillStyle = HC.grey; hg.fillText('FRECUENCIA', 1024, 112);
  hfont(32); hg.fillStyle = HC.amber; hg.fillText('87–205 kHz', 1024, 148);
  hfont(17, false); hg.fillStyle = HC.grey; hg.fillText('ESTÁNDAR QI', 1024, 178);
  if (msg) {        // [ MENSAJE · ??? ] arriba a la derecha hasta la respuesta
    const { txt, col, k, blink } = msg, on = !blink || Math.sin(t * 9) > -0.3;
    hg.globalAlpha = a * clamp(k); hfont(19); hg.letterSpacing = '3px'; hg.textAlign = 'right';
    const w = hg.measureText(txt).width + 34, x1 = 1024, x0 = x1 - w, y = 238;
    hg.strokeStyle = col; hg.lineWidth = 1.5; hg.beginPath();
    hg.moveTo(x0 + 10, y - 22); hg.lineTo(x0, y - 22); hg.lineTo(x0, y + 10); hg.lineTo(x0 + 10, y + 10);
    hg.moveTo(x1 - 10, y - 22); hg.lineTo(x1, y - 22); hg.lineTo(x1, y + 10); hg.lineTo(x1 - 10, y + 10); hg.stroke();
    hg.fillStyle = col; if (on) hg.fillText(txt, x1 - 15, y);
  }
  hg.restore();
}

// etiqueta con línea guía: punto en el objeto → codo → texto (se dibuja la línea y luego se teclea el texto)
function callout(anchor, txt, sub, k, o = {}) {
  if (k <= 0.002) return null;
  const A = anchor.isVector3 ? proj(anchor) : anchor; if (anchor.isVector3 && !A.ok) return null;
  let dx = o.dx ?? 150, dy = o.dy ?? -110, right = (o.side ?? dx) >= 0;
  const col = o.color || HC.white, len = o.len ?? 50, size = o.size || 29, subSize = o.subSize || 20;
  hg.save(); hg.letterSpacing = '3px'; hfont(size); let tw = hg.measureText(txt).width; if (sub) { hfont(subSize, false); tw = Math.max(tw, hg.measureText(sub).width); } hg.restore();
  // que el texto no se salga: si no cabe por un lado, se da la vuelta; y nunca invade los subtítulos de arriba
  const fits = r => { const tx = A.x + (r ? Math.abs(dx) : -Math.abs(dx)) + (r ? len + 12 : -len - 12); return r ? tx + tw < W - 30 : tx - tw > 30; };
  if (!fits(right) && fits(!right)) { right = !right; dx = -dx; }
  dx = right ? Math.abs(dx) : -Math.abs(dx);
  let Ey = clamp(A.y + dy, 470, 1500); dy = Ey - A.y;
  const E = { x: A.x + dx, y: Ey }; let T = { x: E.x + (right ? len : -len), y: E.y };
  const over = right ? T.x + 12 + tw - (W - 30) : 30 - (T.x - 12 - tw); if (over > 0) { E.x -= right ? over : -over; T.x -= right ? over : -over; dx = E.x - A.x; }
  const kl = clamp(k / 0.45), kt = clamp((k - 0.3) / 0.7), al = o.a ?? 1;
  hg.save(); hg.globalAlpha = al * (o.fade ?? 1); hg.strokeStyle = col; hg.fillStyle = col; hg.lineWidth = o.lw || 2.2;
  hg.beginPath(); hg.arc(A.x, A.y, 5 * eo(clamp(k / 0.2)), 0, 7); hg.fill();
  hg.globalAlpha *= 0.55; hg.beginPath(); hg.arc(A.x, A.y, 13 * eo(clamp(k / 0.3)), 0, 7); hg.stroke(); hg.globalAlpha = al * (o.fade ?? 1);
  const L1 = Math.hypot(dx, dy), L2 = len, Lt = (L1 + L2) * eo(kl);
  hg.beginPath(); hg.moveTo(A.x, A.y);
  if (Lt <= L1) hg.lineTo(A.x + dx * Lt / L1, A.y + dy * Lt / L1);
  else { hg.lineTo(E.x, E.y); hg.lineTo(E.x + (T.x - E.x) * (Lt - L1) / L2, E.y); }
  hg.stroke();
  if (kt > 0) {
    hg.textAlign = right ? 'left' : 'right'; hg.textBaseline = 'middle'; hg.letterSpacing = '3px'; hfont(size); hg.fillStyle = col;
    hg.shadowColor = o.light ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,.9)'; hg.shadowBlur = o.light ? 0 : 8;
    const tx = T.x + (right ? 12 : -12);
    if (o.bg) { hg.save(); hg.shadowBlur = o.light ? 18 : 0; hg.shadowColor = 'rgba(60,40,30,.18)'; hg.fillStyle = o.light ? 'rgba(255,255,255,.93)' : 'rgba(0,0,0,.72)'; const bh = sub ? size + subSize * 1.7 + 14 : size * 1.55; rr(hg, (right ? tx : tx - tw) - 14, T.y - size * 0.78, tw + 28, bh, 10); hg.fill(); hg.restore(); }
    hg.fillText(typed(txt, kt), tx, T.y - (sub ? 3 : 0));
    if (sub) { hfont(subSize, false); hg.fillStyle = o.subCol || HC.grey; hg.fillText(typed(sub, clamp(kt * 1.4 - 0.4)), tx, T.y + size * 0.5 + subSize * 0.62); }
  }
  hg.restore(); return { A, E, T };
}
// texto grande (titulares técnicos): aparece tecleado con un parpadeo de arranque
function bigText(txt, x, y, size, col, k, o = {}) {
  if (k <= 0.002) return;
  hg.save(); hg.globalAlpha = (o.a ?? 1) * clamp(k * 3) * (k < 0.25 && Math.sin(k * 140) < 0 ? 0.5 : 1);
  hg.textAlign = o.align || 'center'; hg.textBaseline = 'middle'; hg.letterSpacing = (o.ls ?? Math.round(size * 0.14)) + 'px'; hfont(size, o.bold ?? true);
  if (o.glow) { hg.shadowColor = col; hg.shadowBlur = o.glow; }
  const s = typed(txt, o.type === false ? 1 : clamp(k * 1.6));
  if (o.halo) { hg.save(); hg.shadowColor = 'rgba(255,255,255,1)'; hg.shadowBlur = o.halo; hg.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 2; i++) { if (o.scale) { hg.save(); hg.translate(x, y); hg.scale(o.scale, o.scale); hg.fillText(s, 0, 0); hg.restore(); } else hg.fillText(s, x, y); } hg.restore(); }
  if (o.dark) { hg.save(); hg.shadowColor = 'rgba(0,0,0,.95)'; hg.shadowBlur = o.dark; hg.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 2; i++) { if (o.scale) { hg.save(); hg.translate(x, y); hg.scale(o.scale, o.scale); hg.fillText(s, 0, 0); hg.restore(); } else hg.fillText(s, x, y); } hg.restore(); if (o.glow) { hg.shadowColor = col; hg.shadowBlur = o.glow; } }
  hg.fillStyle = col;
  if (o.scale) { hg.translate(x, y); hg.scale(o.scale, o.scale); hg.fillText(s, 0, 0); } else hg.fillText(s, x, y);
  hg.restore();
}
// corchetes de enfoque alrededor de un punto
function brackets(P, w, h, k, col = HC.white, lw = 2) {
  if (k <= 0.002 || !P) return;
  const e = eo(clamp(k)), ww = w * (1.6 - 0.6 * e), hh = h * (1.6 - 0.6 * e), c = Math.min(ww, hh) * 0.22;
  hg.save(); hg.globalAlpha = clamp(k * 2); hg.strokeStyle = col; hg.lineWidth = lw; hg.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = P.x + sx * ww / 2, y = P.y + sy * hh / 2; hg.moveTo(x - sx * c, y); hg.lineTo(x, y); hg.lineTo(x, y - sy * c); }
  hg.stroke(); hg.restore();
}
// cota vertical entre dos puntos de pantalla con flechas y rótulo
function dimV(P1, P2, txt, k, col = HC.white, xoff = 0) {
  if (k <= 0.002) return;
  const x = (P1.x + P2.x) / 2 + xoff, y1 = P1.y, y2 = P2.y, e = eo(clamp(k / 0.6)), ym = (y1 + y2) / 2;
  hg.save(); hg.strokeStyle = col; hg.fillStyle = col; hg.lineWidth = 2;
  const a = ym + (y1 - ym) * e, b = ym + (y2 - ym) * e;
  hg.beginPath(); hg.moveTo(x, a); hg.lineTo(x, b); hg.stroke();
  for (const [yy, s] of [[a, Math.sign(y1 - ym)], [b, Math.sign(y2 - ym)]]) { hg.beginPath(); hg.moveTo(x, yy); hg.lineTo(x - 7, yy - s * 12); hg.lineTo(x + 7, yy - s * 12); hg.closePath(); hg.fill();
    hg.beginPath(); hg.moveTo(x - 22, yy); hg.lineTo(x + 22, yy); hg.stroke(); }
  if (txt) { hg.textAlign = 'left'; hg.textBaseline = 'middle'; hg.letterSpacing = '3px'; hfont(24); hg.fillText(typed(txt, clamp((k - 0.4) / 0.6)), x + 36, ym); }
  hg.restore();
}
// onda de voz entre dos puntos (el móvil «habla» con el cargador)
function waveform(A, B, amp, t, a = 1, col = HC.teal) {
  if (a <= 0.01 || !A || !B) return;
  const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy); if (L < 4) return;
  const nx = -dy / L, ny = dx / L, N = 140;
  const path = () => { hg.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N, taper = Math.pow(Math.sin(Math.PI * u), 0.8);
    const w = Math.sin(u * 38 - t * 31) * 0.55 + Math.sin(u * 91 + t * 47) * 0.3 + Math.sin(u * 17 - t * 13) * 0.35;
    const o = amp * taper * w; const x = A.x + dx * u + nx * o, y = A.y + dy * u + ny * o; i ? hg.lineTo(x, y) : hg.moveTo(x, y); } };
  hg.save(); hg.globalAlpha = a * 0.35; glowStroke(col, 9, 24); path(); hg.stroke();
  hg.globalAlpha = a; glowStroke(col, 2.6, 10); path(); hg.stroke(); noGlow();
  hg.globalAlpha = a * 0.9; hg.strokeStyle = '#ffffff'; hg.lineWidth = 1.1; path(); hg.stroke();
  hg.restore();
}
// bocadillo de cómic hecho de líneas técnicas; k2 lo encoge hacia (tx, ty)
function bubble(P, k, k2, t, tx, ty) {
  if (k <= 0.002 || !P) return;
  const e = eo(clamp(k / 0.5)), f = sm5(clamp(k2));
  const cx = lerp(P.x + 150, tx, f), cy = lerp(P.y - 250, ty, f), s = lerp(1, 0.18, f) * (0.6 + 0.4 * e), w = 300 * s, h = 170 * s;
  hg.save(); hg.globalAlpha = clamp(k * 3) * (1 - clamp((k2 - 0.85) / 0.15));
  glowStroke(HC.white, 2.4, 12); hg.fillStyle = 'rgba(0,0,0,.55)';
  rr(hg, cx - w / 2, cy - h / 2, w, h, 28 * s); hg.fill(); hg.stroke();
  if (f < 0.5) { hg.beginPath(); hg.moveTo(cx - w * 0.22, cy + h / 2 - 1); hg.lineTo(lerp(cx - w * 0.33, P.x + 30, 1 - f * 2), lerp(cy + h / 2 + 60 * s, P.y - 40, 1 - f * 2)); hg.lineTo(cx - w * 0.05, cy + h / 2 - 1); hg.stroke(); }
  noGlow(); hg.fillStyle = HC.white; hg.textAlign = 'center'; hg.textBaseline = 'middle';
  hfont(Math.max(8, 92 * s)); hg.letterSpacing = '0px'; hg.fillText('?', cx - 70 * s, cy + 4 * s);
  for (let i = 0; i < 3; i++) { const on = Math.sin(t * 8 - i * 1.2) > 0 ? 1 : 0.3; hg.globalAlpha *= 1; hg.fillStyle = `rgba(238,242,246,${on})`; hg.beginPath(); hg.arc(cx + (5 + i * 36) * s, cy + 6 * s, 8 * s, 0, 7); hg.fill(); }
  hg.restore();
}
// terminal de la conversación TX ⇄ RX (abajo a la izquierda)
function terminal(lines, t, a, title = 'ENLACE  TX ⇄ RX') {
  if (a <= 0.01) return;
  const x = 56, y = 1268, w = 560, lh = 44, vis = lines.filter(l => t >= l.t0).slice(-5), h = 76 + lh * 5;
  hg.save(); hg.globalAlpha = a; hg.fillStyle = 'rgba(0,0,0,.62)'; hg.strokeStyle = 'rgba(238,242,246,.28)'; hg.lineWidth = 1.5;
  rr(hg, x, y, w * eo(clamp(a * 1.4)), h, 6); hg.fill(); hg.stroke();
  hg.textAlign = 'left'; hg.textBaseline = 'middle'; hg.letterSpacing = '3px'; hfont(17, false); hg.fillStyle = HC.grey; hg.fillText(title, x + 22, y + 30);
  hg.fillStyle = 'rgba(238,242,246,.2)'; hg.fillRect(x + 22, y + 52, w - 44, 1);
  vis.forEach((l, i) => {
    const kk = clamp((t - l.t0) / (l.d || 0.32)), yy = y + 82 + i * lh;
    hfont(24); hg.fillStyle = l.who === 'TX' ? HC.teal : HC.amber; hg.fillText(l.who, x + 22, yy);
    hg.fillStyle = HC.grey; hg.fillText('›', x + 78, yy);
    hg.fillStyle = l.col || HC.white; const s = typed(l.txt, kk); hg.fillText(s, x + 106, yy);
    if (i === vis.length - 1 && Math.sin(t * 10) > 0) { const tw = hg.measureText(s).width; hg.fillRect(x + 110 + tw, yy - 12, 12, 24); }
  });
  hg.restore();
}
// panel de osciloscopio (abajo a la derecha): fn(u, t) → -1..1
function scope(fn, t, a, title, sub, col = HC.amber, x = 640, y = 1268, w = 384, h = 296) {
  if (a <= 0.01) return;
  hg.save(); hg.globalAlpha = a; hg.fillStyle = 'rgba(0,0,0,.62)'; hg.strokeStyle = 'rgba(238,242,246,.28)'; hg.lineWidth = 1.5; rr(hg, x, y, w, h, 6); hg.fill(); hg.stroke();
  hg.textAlign = 'left'; hg.textBaseline = 'middle'; hg.letterSpacing = '3px'; hfont(17, false); hg.fillStyle = HC.grey; hg.fillText(title, x + 20, y + 30);
  if (sub) { hg.textAlign = 'right'; hfont(17); hg.fillStyle = col; hg.fillText(sub, x + w - 20, y + 30); }
  const gx = x + 20, gy = y + 60, gw = w - 40, gh = h - 84;
  hg.strokeStyle = 'rgba(238,242,246,.12)'; hg.lineWidth = 1; hg.beginPath();
  for (let i = 0; i <= 8; i++) { hg.moveTo(gx + gw * i / 8, gy); hg.lineTo(gx + gw * i / 8, gy + gh); } for (let j = 0; j <= 4; j++) { hg.moveTo(gx, gy + gh * j / 4); hg.lineTo(gx + gw, gy + gh * j / 4); } hg.stroke();
  const draw = () => { hg.beginPath(); for (let i = 0; i <= 260; i++) { const u = i / 260, v = fn(u, t); const px = gx + gw * u, py = gy + gh / 2 - v * gh * 0.42; i ? hg.lineTo(px, py) : hg.moveTo(px, py); } };
  hg.save(); hg.beginPath(); hg.rect(gx, gy, gw, gh); hg.clip();
  glowStroke(col, 2.4, 12); draw(); hg.stroke(); noGlow(); hg.restore();
  hg.restore();
}
// barras horizontales (estilo referencia): [{name, v (0..1), col, txt}]
function hbars(items, t, a, title, x = 640, y = 1268, w = 384) {
  if (a <= 0.01) return;
  const h = 70 + items.length * 74;
  hg.save(); hg.globalAlpha = a; hg.fillStyle = 'rgba(0,0,0,.62)'; hg.strokeStyle = 'rgba(238,242,246,.28)'; hg.lineWidth = 1.5; rr(hg, x, y, w, h, 6); hg.fill(); hg.stroke();
  hg.textAlign = 'left'; hg.textBaseline = 'middle'; hg.letterSpacing = '3px'; hfont(17, false); hg.fillStyle = HC.grey; hg.fillText(title, x + 20, y + 30);
  items.forEach((it, i) => {
    const yy = y + 68 + i * 74;
    hfont(19); hg.fillStyle = it.col; hg.textAlign = 'left'; hg.fillText(it.name, x + 20, yy);
    if (it.txt) { hg.textAlign = 'right'; hg.fillText(it.txt, x + w - 20, yy); }
    hg.fillStyle = 'rgba(238,242,246,.12)'; hg.fillRect(x + 20, yy + 18, w - 40, 18);
    hg.fillStyle = it.col; hg.fillRect(x + 20, yy + 18, (w - 40) * clamp(it.v), 18);
    if (it.gap) { hg.fillStyle = 'rgba(255,82,71,.85)'; hg.fillRect(x + 20 + (w - 40) * clamp(it.v), yy + 18, (w - 40) * it.gap, 18); }
  });
  hg.restore();
}
function stamp(txt, x, y, k, col = HC.red, size = 96) {
  if (k <= 0.002) return;
  const s = 1 + 0.6 * (1 - eo(clamp(k / 0.25)));
  hg.save(); hg.globalAlpha = clamp(k * 4); hg.translate(x, y); hg.scale(s, s); hg.rotate(-0.05);
  hfont(size); hg.letterSpacing = Math.round(size * 0.16) + 'px'; hg.textAlign = 'center'; hg.textBaseline = 'middle';
  const tw = hg.measureText(txt).width + size * 0.7, th = size * 1.35;
  glowStroke(col, 5, 22); hg.strokeRect(-tw / 2, -th / 2, tw, th); hg.fillStyle = col; hg.fillText(txt, size * 0.08, 4); noGlow();
  hg.restore();
}
// ---------------------------------------------------------------- flujo óptico: polvo en el espacio que deja estelas según se mueve la cámara
// cada partícula es un cuadrito que va de su posición ahora a su posición vista por la cámara un instante antes:
// al avanzar salen estelas radiales, al girar, en círculo; parada, puntitos que flotan.
const FLOW_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 corner; attribute vec3 ipos; attribute float iseed;
uniform mat4 VP, PVP; uniform vec2 res; uniform float size, bright, time, nearF, farF, drift, rise, riseH, keep;
varying float vA; varying float vS; varying float vT; varying float vLen;
void main(){
  vec3 P = ipos + vec3(sin(time*0.31+iseed*40.), cos(time*0.23+iseed*17.), sin(time*0.27+iseed*9.)) * drift * (0.4 + iseed);
  if (rise > 0.0) P.y = ipos.y + mod(time * rise * (0.4 + iseed) + iseed * 37.0, riseH);   // brasas que suben
  vec4 a = VP * vec4(P,1.), b = PVP * vec4(P,1.);
  if (a.w < nearF * 0.5 || b.w < nearF * 0.25) { gl_Position = vec4(0.,0.,-2.,1.); vA = 0.; vS = 0.; vT = 0.; vLen = 0.; return; }
  vec2 pa = a.xy / a.w * res * 0.5, pb = b.xy / b.w * res * 0.5;
  vec2 d = pb - pa; float L = min(length(d), 700.0);
  vec2 dir = L > 0.01 ? normalize(d) : vec2(1., 0.); vec2 nr = vec2(-dir.y, dir.x);
  float sz = size * (0.55 + iseed * 0.9) * clamp(2.6 / a.w, 0.4, 2.4);
  vec2 px = (corner.x > 0.5 ? pa - dir * sz : pa + dir * (L + sz)) + nr * corner.y * sz;
  gl_Position = vec4(px / (res * 0.5) * a.w, a.z, a.w);
  #include <logdepthbuf_vertex>
  float fog = exp(-a.w * farF), nf = smoothstep(nearF, nearF * 3.0, a.w);
  vA = bright * (0.3 + 0.7 * iseed) * fog * nf * clamp((2.0 * sz) / (L * 0.5 + 2.0 * sz), keep, 1.0);
  vS = corner.x > 0.5 ? -1.0 : (L / sz + 1.0); vT = corner.y; vLen = L / sz;
}`;
const FLOW_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; varying float vA; varying float vS; varying float vT; varying float vLen;
void main(){
  #include <logdepthbuf_fragment>
  float ds = max(0., max(-vS, vS - vLen)), dist = length(vec2(ds, vT));
  float a = smoothstep(1.0, 0.2, dist) * vA * mix(1.0, 0.2, clamp(vS / max(vLen, 0.001), 0., 1.));
  if (a < 0.002) discard;
  gl_FragColor = vec4(col * a, a);
}`;
function flowCloud(N, gen, o = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
  g.setAttribute('corner', new THREE.Float32BufferAttribute([1, -1, 1, 1, 0, -1, 0, 1], 2));
  g.setIndex([0, 2, 1, 2, 3, 1]);
  const P = new Float32Array(N * 3), Sd = new Float32Array(N);
  for (let i = 0; i < N; i++) { const p = gen(i); P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; Sd[i] = Math.pow(hash(i * 7.31 + (o.seed || 0)), 1.6); }
  g.setAttribute('ipos', new THREE.InstancedBufferAttribute(P, 3)); g.setAttribute('iseed', new THREE.InstancedBufferAttribute(Sd, 1)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ vertexShader: FLOW_VS, fragmentShader: FLOW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { VP: { value: new THREE.Matrix4() }, PVP: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(W, H) }, size: { value: o.size || 1.6 }, bright: { value: o.bright || 0.6 },
      time: { value: 0 }, nearF: { value: o.nearF || 0.25 }, farF: { value: o.farF || 0.03 }, drift: { value: o.drift ?? 0.03 }, rise: { value: o.rise || 0 }, riseH: { value: o.riseH || 1 }, keep: { value: o.keep || 0.1 }, col: { value: new THREE.Color(o.col || 0xd8e2ee) } } });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.layers.set(1); mesh.renderOrder = 2; scene.add(mesh); return mesh;
}
const gauss = i => { const u = Math.max(1e-6, hash(i * 1.37)), v = hash(i * 2.91); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
function buildFlow() {
  // polvo cálido en suspensión (como en el haz de luz de una sala): por el círculo de estaciones, alrededor del centro y más lejos
  S.flow = [
    flowCloud(16000, i => { const r = 3 + Math.sqrt(hash(i * 3.1)) * 10.5, a = hash(i * 8.3) * 6.2832; return [r * Math.sin(a), 0.03 + Math.pow(hash(i * 5.7), 1.4) * 3.4, r * Math.cos(a)]; }, { size: 1.7, bright: 0.75, farF: 0.03, seed: 2, col: 0xffe6c4 }),
    flowCloud(5000, i => [gauss(i) * 1.6, 0.02 + Math.abs(gauss(i + 9e3)) * 0.9, gauss(i + 2e4) * 1.6], { size: 1.3, bright: 0.55, seed: 1, nearF: 0.05, farF: 0.08, col: 0xfff0d8 }),
    flowCloud(3000, i => { const th = hash(i * 1.9) * 6.283, r = 16 + hash(i * 6.1) * 22; return [r * Math.cos(th), 0.5 + hash(i * 4.4) * 9, r * Math.sin(th)]; }, { size: 1.4, bright: 0.6, farF: 0.004, nearF: 1, drift: 0.01, seed: 3, col: 0xffe0b8 }),
  ];
}
const _vp = new THREE.Matrix4();
function flowUpdate(t, VP, PVP) {
  for (const m of S.flow) { const u = m.material.uniforms; u.VP.value.copy(VP); u.PVP.value.copy(PVP); u.time.value = t; }
}

// ---------------------------------------------------------------- suelo: espejo muy oscuro + rejilla fina que se apaga con la distancia
const GRID_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vW;
void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  #include <logdepthbuf_vertex>
}`;
const GRID_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float op; uniform vec3 camP; varying vec3 vW;
float gl(vec2 p, float s, float w){ vec2 q = p / s; vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(g.x, g.y) / w, 1.0); }
void main(){
  #include <logdepthbuf_fragment>
  float a = gl(vW.xz, 0.25, 1.0) * 0.28 + gl(vW.xz, 1.0, 1.25) * 0.55;
  float fade = exp(-0.11 * distance(vW, camP));
  gl_FragColor = vec4(vec3(0.62, 0.68, 0.76) * a * fade * op, 1.0);
}`;
function buildFloor() {
  // suelo de piedra oscura pulida (losas grandes con vetas) que refleja el entorno; la rejilla técnica queda casi apagada
  const tex = repTex(canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#16130f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { let x = hash(i * 4.1) * w, y = hash(i * 8.7) * h, a = hash(i * 2.9) * 6.28; g.strokeStyle = '#3a332b'; g.globalAlpha = 0.1 + hash(i * 6.3) * 0.25; g.lineWidth = 0.6 + hash(i * 3.7) * 2; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 90; k++) { a += (hash(i * 31 + k * 1.3) - 0.5) * 0.6; x += Math.cos(a) * 10; y += Math.sin(a) * 10; g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 3; for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(k * w / 2, 0); g.lineTo(k * w / 2, h); g.moveTo(0, k * h / 2); g.lineTo(w, k * h / 2); g.stroke(); } }), 30, 30);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.3, metalness: 0.0, clearcoat: 0.8, clearcoatRoughness: 0.12, color: 0xb0a898 }));
  d.rotation.x = -Math.PI / 2; d.position.set(0, -0.002, 0); d.receiveShadow = true; scene.add(d);
  S.gridM = new THREE.ShaderMaterial({ vertexShader: GRID_VS, fragmentShader: GRID_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { op: { value: 0.0 }, camP: { value: new THREE.Vector3() } } });
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), S.gridM); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0.0008, 0); gr.layers.set(1); gr.visible = false; scene.add(gr);
  S.floor = { d, gr };
}
// ---------------------------------------------------------------- chorros de cohetes y motores: partículas que salen de la tobera, se abren y se enfrían
// (blanco → amarillo → naranja → humo). Cada una vive en bucle (edad 0→1); la estela es su propio movimiento + el de la cámara.
const JET_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 corner; attribute vec4 seed;
uniform mat4 VP, PVP; uniform vec2 res; uniform float time, dtp, len, rad, spread, speed, power, size, bright, kind, turb, floorY;
uniform vec3 orig, dir, origP, dirP;
varying float vA; varying float vS; varying float vT; varying float vLen; varying vec3 vC;
vec3 posAt(float T, vec3 O, vec3 D, out float age) {
  age = fract(T * speed * (0.8 + 0.4 * seed.x) + seed.y * 7.31);
  vec3 up = abs(D.y) < 0.95 ? vec3(0., 1., 0.) : vec3(1., 0., 0.);
  vec3 e1 = normalize(cross(D, up)), e2 = cross(D, e1);
  float a = seed.w * 6.2831853 + T * (1.5 + seed.z * 3.0) * turb, r = mix(rad, spread, pow(age, 0.85)) * sqrt(seed.z);
  vec3 p = O + D * (pow(age, 0.9) * len) + (e1 * cos(a) + e2 * sin(a)) * r;
  p += (e1 * sin(T * 7.0 + seed.x * 40.0) + e2 * cos(T * 6.0 + seed.y * 30.0)) * turb * age * spread * 0.35;
  return p;
}
void main(){
  float ag, ag2;
  vec3 P = posAt(time, orig, dir, ag), P2 = posAt(time - dtp, origP, dirP, ag2);
  if (ag2 > ag) P2 = P;
  vec4 a = VP * vec4(P, 1.), b = PVP * vec4(P2, 1.);
  if (a.w < 0.01 || b.w < 0.005 || power < 0.003) { gl_Position = vec4(0.,0.,-2.,1.); vA = 0.; vS = 0.; vT = 0.; vLen = 0.; vC = vec3(0.); return; }
  vec2 pa = a.xy / a.w * res * 0.5, pb = b.xy / b.w * res * 0.5;
  vec2 d = pb - pa; float L = min(length(d), 400.0);
  vec2 dr = L > 0.01 ? normalize(d) : vec2(1., 0.); vec2 nr = vec2(-dr.y, dr.x);
  float w = size * (0.5 + 0.9 * seed.x) * mix(0.6, 2.6, ag) * (rad + spread) * 0.5;
  float sz = clamp(w * res.y * 0.9 / a.w, 1.0, 120.0);
  vec2 px = (corner.x > 0.5 ? pa - dr * sz : pa + dr * (L + sz)) + nr * corner.y * sz;
  gl_Position = vec4(px / (res * 0.5) * a.w, a.z, a.w);
  #include <logdepthbuf_vertex>
  vec3 c0 = kind < 0.5 ? vec3(1.0, 0.93, 0.78) : vec3(0.75, 0.85, 1.0), c1 = kind < 0.5 ? vec3(1.0, 0.55, 0.16) : vec3(1.0, 0.6, 0.3), c2 = kind < 0.5 ? vec3(0.36, 0.26, 0.22) : vec3(0.25, 0.2, 0.22);
  vC = ag < 0.18 ? mix(c0 * 2.2, c1 * 1.4, ag / 0.18) : mix(c1 * 1.4, c2 * 0.5, (ag - 0.18) / 0.82);
  float fade = (1.0 - smoothstep(0.45, 1.0, ag)) * smoothstep(0.0, 0.03, ag);
  if (kind > 1.5) { vC = vec3(1.0, 0.95, 0.9) * 0.42; fade = smoothstep(0.05, 0.16, ag) * (1.0 - smoothstep(0.35, 1.0, ag)); }   // estela de condensación: blanca, nace a un palmo del motor y se deshace
  fade *= smoothstep(floorY - 0.2, floorY + 0.7, P.y);      // por debajo del mar de nubes no se ve
  vA = bright * power * fade * (0.45 + 0.55 * seed.z) * clamp((2.0 * sz) / (L * 0.5 + 2.0 * sz), 0.3, 1.0);
  vS = corner.x > 0.5 ? -1.0 : (L / sz + 1.0); vT = corner.y; vLen = L / sz;
}`;
const JET_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
varying float vA; varying float vS; varying float vT; varying float vLen; varying vec3 vC;
void main(){
  #include <logdepthbuf_fragment>
  float ds = max(0., max(-vS, vS - vLen)), dist = length(vec2(ds, vT));
  float a = smoothstep(1.0, 0.0, dist); a = a * a * vA * mix(1.0, 0.3, clamp(vS / max(vLen, 0.001), 0., 1.));
  if (a < 0.002) discard;
  gl_FragColor = vec4(vC * a, a);
}`;
function buildJet(o) {
  const N = o.n || 1800, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
  g.setAttribute('corner', new THREE.Float32BufferAttribute([1, -1, 1, 1, 0, -1, 0, 1], 2)); g.setIndex([0, 2, 1, 2, 3, 1]);
  const sd = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) sd[i] = hash(i * 0.713 + (o.seed || 1) * 3.1);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(sd, 4)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ vertexShader: JET_VS, fragmentShader: JET_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { VP: { value: new THREE.Matrix4() }, PVP: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(W / 2, H / 2) }, time: { value: 0 }, dtp: { value: 1 / 36 },
      len: { value: o.len || 1 }, rad: { value: o.rad || 0.05 }, spread: { value: o.spread || 0.3 }, speed: { value: o.speed || 2.2 }, power: { value: 0 }, size: { value: o.size || 1 }, bright: { value: o.bright || 1 },
      kind: { value: o.kind || 0 }, turb: { value: o.turb ?? 1 }, floorY: { value: -1e9 }, orig: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3(0, -1, 0) }, origP: { value: new THREE.Vector3() }, dirP: { value: new THREE.Vector3(0, -1, 0) } } });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; fxScene.add(mesh); const J = { mesh, u: m.uniforms, last: null }; FXS.push(J); return J;
}
const FXS = [];
// coloca el chorro: o = tobera (mundo), d = dirección de salida. La estela usa dónde estaba la tobera hace 1/36 s (lo que dura el
// «obturador»): se extrapola del fotograma anterior si es el inmediatamente anterior; si no (primer fotograma de un trozo), sin estela
let NOW = 0;
function jetAt(J, o, d, power) {
  const u = J.u, L = J.last, ok = L && NOW - L.t > 0.001 && NOW - L.t < 0.05, k = ok ? (1 / 36) / (NOW - L.t) : 0;
  u.origP.value.copy(o); u.dirP.value.copy(d).normalize(); if (ok) { u.origP.value.lerp(L.o, k); u.dirP.value.lerp(L.d, k).normalize(); }
  u.orig.value.copy(o); u.dir.value.copy(d).normalize(); u.power.value = power; J.last = { o: o.clone(), d: u.dir.value.clone(), t: NOW };
}
function fxUpdate(t, VP, PVP) { for (const J of FXS) { const u = J.u; u.VP.value.copy(VP); u.PVP.value.copy(PVP); u.time.value = t; } }
// diamantes de choque (cohete encendido): elipses brillantes a lo largo del chorro
function shockDiamonds(n = 6) {
  const g = new THREE.Group(), tx = starTex0();
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.0, 0.82, 0.55).multiplyScalar(2.6 - i * 0.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.userData.i = i; g.add(m); }
  return g;
}
// ---------------------------------------------------------------- EL MUNDO del día 3 de Kiria World (unidades: metros; x = este, y = arriba, z = sur)
//   PLAZA (0, 0, 0) con el pedestal en el centro · AYUNTAMIENTO al norte (fachada en z = −15, salón detrás, trono al fondo)
//   CALLE de las tiendas al este (calzada en x ≈ 16–22; fachadas en x = 24, mirando a la plaza): sushi (norte), pastelería, veterinario (sur)
const GOLD = new THREE.Color(1.0, 0.62, 0.18), CYAN = new THREE.Color(0.25, 0.7, 1.0), WHITE = new THREE.Color(1, 1, 1);
const seg = (t, a, b) => clamp((t - a) / (b - a));
const bump = (t, a, b, fi = 0.25, fo = 0.3) => win(t, a, fi) * (1 - win(t, b, fo));
const _v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ad = (p, c) => (p.add(c), c);     // añade y devuelve el HIJO (Object3D.add devuelve el padre: «g.add(x).position…» movía el edificio entero)
const stdM = (c, r = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const addM = (c, op = 1, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, ...o });
function glowSprite(col, s = 1, op = 1) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex0(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.scale.setScalar(s); return m; }
const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];
function shadowAll(o, cast = true, recv = true) { o.traverse(c => { if (c.isMesh) { c.castShadow = cast; c.receiveShadow = recv; } }); return o; }
function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function box(w, h, d, m, x = 0, y = 0, z = 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; }
// caja con cantos redondeados (muebles, coches, letreros)
function rboxM(w, h, d, r, m, seg = 3) { const s = new THREE.Shape(), x0 = -w / 2 + r, y0 = -h / 2 + r, x1 = w / 2 - r, y1 = h / 2 - r;
  s.moveTo(x0, -h / 2); s.lineTo(x1, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, y0); s.lineTo(w / 2, y1); s.quadraticCurveTo(w / 2, h / 2, x1, h / 2); s.lineTo(x0, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y1); s.lineTo(-w / 2, y0); s.quadraticCurveTo(-w / 2, -h / 2, x0, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: seg, curveSegments: 6 }); g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals();
  const mm = new THREE.Mesh(g, m); mm.castShadow = mm.receiveShadow = true; return mm; }

// ---- texturas hechas a mano (lienzo): ruido, ladrillo, baldosa, mármol, madera, asfalto, tierra con hierba; y su mapa de relieve (normal) a partir de la altura
function noise2(R, w, h, oct = 5) { const out = new Float32Array(w * h); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) { const s = 2 ** (o + 2), g = []; for (let i = 0; i <= s; i++) { g.push([]); for (let j = 0; j <= s; j++) g[i].push(R()); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fx = x / w * s, fy = y / h * s, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[iy % s][ix % s], b = g[iy % s][(ix + 1) % s], c = g[(iy + 1) % s][ix % s], d = g[(iy + 1) % s][(ix + 1) % s]; out[y * w + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy); }
    tot += amp; amp *= 0.5; }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out; }
// de un lienzo de altura (gris) a un mapa de normales
function normalFrom(hc, k = 2) { const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h), H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texOf(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
// material con color + relieve a partir de dos lienzos (color y altura)
function texMat(col, hgt, rep, o = {}) { const m = new THREE.MeshStandardMaterial({ map: texOf(col, rep), roughness: o.r ?? 0.8, metalness: o.metal ?? 0, ...(o.extra || {}) });
  if (hgt) { m.normalMap = normalFrom(hgt, o.nk ?? 2); m.normalMap.repeat.set(rep[0], rep[1]); m.normalScale.set(o.ns ?? 1, o.ns ?? 1); } return m; }
// ladrillo (fachadas): hiladas con llaga, color que varía y mortero claro
function brickCanvases(base = [150, 72, 52], seed = 3, W2 = 512) { const R = rng(seed), c = cnv(W2, W2), h = cnv(W2, W2), g = c.getContext('2d'), gh = h.getContext('2d'), rows = 16, bw = W2 / 4, bh = W2 / rows, N = noise2(R, 128, 128, 4);
  g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, W2, W2); gh.fillStyle = '#404040'; gh.fillRect(0, 0, W2, W2);
  for (let r = 0; r < rows; r++) for (let i = -1; i < 5; i++) { const x = i * bw + (r % 2 ? bw / 2 : 0), y = r * bh, v = 0.82 + R() * 0.3, cc = base.map(q => Math.min(255, q * v + (R() - 0.5) * 18));
    g.fillStyle = `rgb(${cc[0] | 0},${cc[1] | 0},${cc[2] | 0})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4); gh.fillStyle = `rgb(${(170 + R() * 40) | 0},${(170 + R() * 40) | 0},${(170 + R() * 40) | 0})`; gh.fillRect(x + 2, y + 2, bw - 4, bh - 4); }
  const id = g.getImageData(0, 0, W2, W2); for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const n = N[((y >> 2) % 128) * 128 + ((x >> 2) % 128)], i = (y * W2 + x) * 4, k = 0.86 + n * 0.28; id.data[i] *= k; id.data[i + 1] *= k; id.data[i + 2] *= k; } g.putImageData(id, 0, 0);
  return [c, h]; }
// revoco liso pintado (fachadas de color) con manchas suaves
function stuccoCanvases(rgb, seed = 5, W2 = 256) { const R = rng(seed), c = cnv(W2, W2), h = cnv(W2, W2), g = c.getContext('2d'), gh = h.getContext('2d'), N = noise2(R, W2, W2, 6), id = g.createImageData(W2, W2), ih = gh.createImageData(W2, W2);
  for (let i = 0; i < W2 * W2; i++) { const n = N[i], k = 0.9 + n * 0.16; id.data[i * 4] = rgb[0] * k; id.data[i * 4 + 1] = rgb[1] * k; id.data[i * 4 + 2] = rgb[2] * k; id.data[i * 4 + 3] = 255; const hh = 100 + n * 90 + R() * 30; ih.data[i * 4] = ih.data[i * 4 + 1] = ih.data[i * 4 + 2] = hh; ih.data[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0); gh.putImageData(ih, 0, 0); return [c, h]; }
// baldosas de piedra (plaza, aceras): piezas rectangulares en hiladas, juntas oscuras
function tileCanvases(base = [178, 170, 158], seed = 7, W2 = 512, nx = 6, ny = 8, joint = 4) { const R = rng(seed), c = cnv(W2, W2), h = cnv(W2, W2), g = c.getContext('2d'), gh = h.getContext('2d'), N = noise2(R, 128, 128, 5);
  g.fillStyle = '#5d5a55'; g.fillRect(0, 0, W2, W2); gh.fillStyle = '#202020'; gh.fillRect(0, 0, W2, W2); const tw = W2 / nx, th = W2 / ny;
  for (let r = 0; r < ny; r++) for (let i = -1; i <= nx; i++) { const x = i * tw + (r % 2 ? tw / 2 : 0), y = r * th, v = 0.86 + R() * 0.22, cc = base.map(q => q * v);
    g.fillStyle = `rgb(${cc[0] | 0},${cc[1] | 0},${cc[2] | 0})`; g.fillRect(x + joint / 2, y + joint / 2, tw - joint, th - joint); const hv = (180 + R() * 50) | 0; gh.fillStyle = `rgb(${hv},${hv},${hv})`; gh.fillRect(x + joint / 2, y + joint / 2, tw - joint, th - joint); }
  const id = g.getImageData(0, 0, W2, W2); for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const n = N[((y >> 2) % 128) * 128 + ((x >> 2) % 128)], i = (y * W2 + x) * 4, k = 0.88 + n * 0.24; id.data[i] *= k; id.data[i + 1] *= k; id.data[i + 2] *= k; } g.putImageData(id, 0, 0);
  return [c, h]; }
// mármol pulido (salón del ayuntamiento): ajedrezado crema y gris con vetas
function marbleCanvas(seed = 9, W2 = 1024, checker = true) { const R = rng(seed), c = cnv(W2, W2), g = c.getContext('2d'), N = noise2(R, 256, 256, 6), id = g.createImageData(W2, W2), cell = W2 / 4;
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const dark = checker && ((Math.floor(x / cell) + Math.floor(y / cell)) % 2) === 1, n = N[((y >> 2) % 256) * 256 + ((x >> 2) % 256)];
    const vein = Math.pow(Math.abs(Math.sin((x * 0.012 + y * 0.007 + n * 9.0) * 1.6)), 18); const b = dark ? [70, 74, 82] : [232, 226, 212], k = 0.94 + n * 0.1 - vein * (dark ? -0.6 : 0.35);
    const i = (y * W2 + x) * 4; const edge = checker && (x % cell < 2 || y % cell < 2) ? 0.75 : 1; id.data[i] = b[0] * k * edge; id.data[i + 1] = b[1] * k * edge; id.data[i + 2] = b[2] * k * edge; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); return c; }
// tablas de madera (suelos de las tiendas, mesas)
function woodCanvases(base = [150, 105, 66], seed = 11, W2 = 512, planks = 8) { const R = rng(seed), c = cnv(W2, W2), h = cnv(W2, W2), g = c.getContext('2d'), gh = h.getContext('2d'), N = noise2(R, 64, 256, 4), id = g.createImageData(W2, W2), ih = gh.createImageData(W2, W2), pw = W2 / planks;
  const off = Array.from({ length: planks }, () => R() * W2), tone = Array.from({ length: planks }, () => 0.82 + R() * 0.3);
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const p = Math.floor(x / pw), yy = (y + off[p]) % W2, n = N[(Math.floor(yy / 2) % 256) * 64 + Math.floor((x % pw) / pw * 64)], grain = 0.85 + 0.15 * Math.sin((x % pw) * 0.35 + n * 14);
    const seam = (x % pw < 2) || (yy % (W2 / 2) < 2) ? 0.55 : 1, k = tone[p] * grain * seam, i = (y * W2 + x) * 4; id.data[i] = base[0] * k; id.data[i + 1] = base[1] * k; id.data[i + 2] = base[2] * k; id.data[i + 3] = 255;
    const hv = seam < 1 ? 40 : 150 + n * 60; ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = hv; ih.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); gh.putImageData(ih, 0, 0); return [c, h]; }
// asfalto con grava
function asphaltCanvases(seed = 13, W2 = 512) { const R = rng(seed), c = cnv(W2, W2), h = cnv(W2, W2), g = c.getContext('2d'), gh = h.getContext('2d'), N = noise2(R, 128, 128, 5), id = g.createImageData(W2, W2), ih = gh.createImageData(W2, W2);
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const n = N[((y >> 2) % 128) * 128 + ((x >> 2) % 128)], s = R(), v = 52 + n * 26 + (s > 0.93 ? 30 : s < 0.06 ? -14 : 0), i = (y * W2 + x) * 4;
    id.data[i] = v; id.data[i + 1] = v * 1.01; id.data[i + 2] = v * 1.04; id.data[i + 3] = 255; const hv = 110 + (s > 0.9 ? 70 : 0) + n * 40; ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = hv; ih.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); gh.putImageData(ih, 0, 0); return [c, h]; }
// tierra con hierba (debajo de las briznas)
function lawnCanvas(seed = 17, W2 = 512) { const R = rng(seed), c = cnv(W2, W2), g = c.getContext('2d'), N = noise2(R, 128, 128, 6), id = g.createImageData(W2, W2);
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const n = N[((y >> 2) % 128) * 128 + ((x >> 2) % 128)], s = R(), i = (y * W2 + x) * 4, k = 0.75 + n * 0.5 + (s - 0.5) * 0.25;
    id.data[i] = 62 * k; id.data[i + 1] = 108 * k; id.data[i + 2] = 40 * k; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); return c; }
// letrero: texto sobre fondo, en un plano (rótulos de tiendas, pergamino, placas)
function signTex(w, h, draw) { const c = cnv(w, h), g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function signPlane(w, h, px, draw, o = {}) { const t = signTex(px, Math.round(px * h / w), draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: o.r ?? 0.5, metalness: o.metal ?? 0, transparent: !!o.alpha, emissive: o.glow ? 0xffffff : 0x000000, emissiveMap: o.glow ? t : null, emissiveIntensity: o.glow ?? 0 })); m.receiveShadow = true; return m; }
// ---------------------------------------------------------------- materiales realistas (madera, latón, mármol, piel, papel, tela) y piezas de museo (del vídeo de Derecho)
// para «Qué pasa cuando te crujes los dedos». Las estaciones están en un círculo de radio R_ST.
const R_ST = 8.0, R_CAM = 10.6;
const ANG = { D: 30, C: 78, K: 128, P: 178, B: 232 };       // estaciones: el nudillo (L3), la resonancia (L4), el debate y los 20 min (L5–L6), las manos de Unger (L7), las radiografías (L8)
const D2 = Math.PI / 180;
const stP = (a, r = R_ST, y = 0) => v3(r * Math.sin(a * D2), y, r * Math.cos(a * D2));
const stT = a => v3(Math.cos(a * D2), 0, -Math.sin(a * D2));      // tangente (derecha mirando hacia el centro desde fuera)
const M = {};
function repTex(t, rx, ry) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; }
function woodTex(base, dark, light, seed = 1) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y0 = hash(i * 3.3 + seed) * h, a = 0.05 + hash(i * 7.1 + seed) * 0.22, amp = 2 + hash(i * 1.7) * 9, f = 0.004 + hash(i * 5.5) * 0.012;
      g.strokeStyle = hash(i * 2.2 + seed) > 0.45 ? dark : light; g.globalAlpha = a; g.lineWidth = 0.6 + hash(i * 9.9) * 2.4; g.beginPath();
      for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * f + i) * amp + Math.sin(x * f * 3.1 + i * 2) * amp * 0.3; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}
function marbleTex(base, vein, seed = 3, n = 26) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      let x = hash(i * 4.1 + seed) * w, y = hash(i * 8.7 + seed) * h, ang = hash(i * 2.9) * 6.28;
      g.strokeStyle = vein; g.globalAlpha = 0.08 + hash(i * 6.3) * 0.25; g.lineWidth = 0.5 + hash(i * 3.7) * 2.5; g.shadowColor = vein; g.shadowBlur = 6; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 70; k++) { ang += (hash(i * 31 + k * 1.3) - 0.5) * 0.7; x += Math.cos(ang) * 9; y += Math.sin(ang) * 9; g.lineTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1; g.shadowBlur = 0;
  });
}
function paperTex(draw, w = 512, h = 700) { return canvasTex(w, h, (g, W2, H2) => { g.fillStyle = '#f2eee3'; g.fillRect(0, 0, W2, H2); const gr = g.createRadialGradient(W2 / 2, H2 / 2, H2 * 0.2, W2 / 2, H2 / 2, H2 * 0.8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(90,70,40,.18)'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2); if (draw) draw(g, W2, H2); }); }
function textLines(g, x, y, w, n, lh, col = 'rgba(40,36,30,.55)', seed = 1) { g.fillStyle = col; for (let i = 0; i < n; i++) { const ww = w * (i % 7 === 6 ? 0.55 : 0.85 + hash(i * 3.1 + seed) * 0.15); for (let x2 = x; x2 < x + ww;) { const wl = 10 + hash(i * 13 + x2 * 0.7 + seed) * 34; g.fillRect(x2, y + i * lh, Math.min(wl, x + ww - x2), lh * 0.42); x2 += wl + 6; } } }
function buildMats() {
  M.wood = new THREE.MeshPhysicalMaterial({ map: repTex(woodTex('#3a2112', '#1f1008', '#5c3820', 1), 1, 1), roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.18 });
  M.woodL = new THREE.MeshPhysicalMaterial({ map: repTex(woodTex('#6b4424', '#3e2410', '#8d5f36', 5), 1, 1), roughness: 0.48, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  M.brass = metal(0xcfa860, 0.27); M.gold = metal(0xffcf6e, 0.18); M.steel = metal(0xd3d8e0, 0.16); M.dsteel = metal(0x8a929e, 0.3); M.silver = metal(0xe6e9ee, 0.12);
  M.marble = new THREE.MeshPhysicalMaterial({ map: repTex(marbleTex('#ece8e1', '#8f8a82'), 1, 1), roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  M.stone = new THREE.MeshStandardMaterial({ map: repTex(marbleTex('#cfc9be', '#9a9387', 9, 12), 1, 1), roughness: 0.62 });
  M.cloth = new THREE.MeshPhysicalMaterial({ color: 0x08090c, roughness: 0.78, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0x2c2f37) });
  M.lace = new THREE.MeshPhysicalMaterial({ color: 0xf4f2ec, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0xffffff) });
  M.paper = new THREE.MeshStandardMaterial({ color: 0xf2eee3, roughness: 0.9 });
  M.pages = new THREE.MeshStandardMaterial({ map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#efe9da'; g.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 2) { g.fillStyle = `rgba(120,100,70,${0.05 + hash(i) * 0.12})`; g.fillRect(0, i, w, 1); } }), roughness: 0.92 });
  M.ceramic = new THREE.MeshPhysicalMaterial({ color: 0xe6e1d8, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  M.ceramicD = new THREE.MeshPhysicalMaterial({ color: 0x55585f, roughness: 0.5, clearcoat: 0.3 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xd8e2ea, roughness: 0.02, metalness: 0, transmission: 0, transparent: true, opacity: 0.07, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  M.wax = new THREE.MeshPhysicalMaterial({ color: 0x8e1418, roughness: 0.35, clearcoat: 0.8 });
  M.leather = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  M.card = new THREE.MeshStandardMaterial({ color: 0xa8784a, roughness: 0.85 });
  M.felt = new THREE.MeshStandardMaterial({ color: 0x163a2a, roughness: 0.95 });
  M.ocean = new THREE.MeshPhysicalMaterial({ color: 0x0a1626, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  M.redLed = glowM(0xff3b30, 3); M.greenLed = glowM(0x34ff8a, 3); M.amberLed = glowM(0xffb547, 3);
  M.sand = new THREE.MeshStandardMaterial({ color: 0xe0b878, roughness: 0.95 });
  M.yellowP = plastic(0xf2c218, 0.35); M.black = new THREE.MeshStandardMaterial({ color: 0x0e0f12, roughness: 0.4, metalness: 0.3 });
}
const mesh = (geo, m, cs = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cs; o.receiveShadow = true; return o; };
const grp = (...ch) => { const g = new THREE.Group(); for (const c of ch) g.add(c); return g; };
const at = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
// rótulo pintado (dorado sobre piel, negro sobre papel…) en un plano
function plateText(w, h, lines, { fg = '#e8c77a', bg = null, font = 'Inter', weight = 800, px = 512, border = false, align = 'center' } = {}) {
  const t = canvasTex(px, Math.round(px * h / w), (g, W2, H2) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W2, H2); }
    if (border) { g.strokeStyle = fg; g.lineWidth = W2 * 0.012; g.strokeRect(W2 * 0.05, H2 * 0.06, W2 * 0.9, H2 * 0.88); }
    g.fillStyle = fg; g.textAlign = align; g.textBaseline = 'middle';
    lines.forEach(([s, size, yy]) => { g.font = `${weight} ${size * H2}px ${font}`; g.fillText(s, align === 'center' ? W2 / 2 : W2 * 0.08, yy * H2, W2 * 0.92); });
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: 0.4, metalness: bg ? 0 : 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  return m;
}

// ---------------------------------------------------------------- piezas
function gavel(s = 1) {      // mazo de juez: cabeza torneada con aros de latón y mango
  const g = new THREE.Group(), head = new THREE.Group();
  const hp = [[0, -0.25], [0.07, -0.25], [0.085, -0.235], [0.085, -0.2], [0.075, -0.19], [0.078, -0.07], [0.09, -0.05], [0.09, 0.05], [0.078, 0.07], [0.075, 0.19], [0.085, 0.2], [0.085, 0.235], [0.07, 0.25], [0, 0.25]];
  const h = lathe(hp, 40, M.wood); h.rotation.z = Math.PI / 2; head.add(h);
  for (const x of [-0.13, 0.13]) { const b = cyl(0.0805, 0.0805, 0.03, M.brass, 40); b.rotation.z = Math.PI / 2; b.position.x = x; head.add(b); }
  const hd = lathe([[0, 0], [0.024, 0], [0.026, 0.05], [0.02, 0.32], [0.026, 0.38], [0.03, 0.42], [0.024, 0.45], [0, 0.46]], 24, M.wood); hd.position.y = 0.06; head.add(hd);
  g.add(head); g.userData.head = head; g.scale.setScalar(s); return g;
}
function soundBlock(s = 1) { const g = new THREE.Group(); const a = cyl(0.2, 0.21, 0.06, M.wood, 48); a.position.y = 0.03; g.add(a); const r = cyl(0.205, 0.205, 0.012, M.brass, 48); r.position.y = 0.055; g.add(r); g.scale.setScalar(s); return g; }
function plinth(r = 0.9, h = 0.55) {      // pedestal de madera con canto de latón (como en un museo)
  const g = new THREE.Group();
  const base = lathe([[0, 0], [r * 1.08, 0], [r * 1.08, 0.05], [r, 0.08], [r, h - 0.06], [r * 1.05, h - 0.04], [r * 1.05, h], [0, h]], 64, M.wood); g.add(base);
  const rim = cyl(r * 1.051, r * 1.051, 0.012, M.brass, 64); rim.position.y = h - 0.02; g.add(rim);
  g.userData.top = h; return g;
}
function lightCone(r = 1.1, hgt = 4, op = 0.07, col = 0xffe2b0) {      // haz de luz polvoriento (aditivo, se apaga hacia abajo y en los bordes)
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { op: { value: op }, col: { value: new THREE.Color(col) } },
    vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float op; uniform vec3 col; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(vN, vV)), 1.6); float a = op * f * smoothstep(0.0, 0.35, vU.y) * (0.35 + 0.65 * vU.y); gl_FragColor = vec4(col * a, 1.); }' });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, r, hgt, 40, 1, true), m); c.position.y = hgt / 2; c.renderOrder = 6; c.userData.keepOp = true; return c;
}
function book(w, h, d, color, title, sub = '') {
  const g = new THREE.Group(), lm = M.leather(color);
  const cover = rbox(w, h, d, lm, 0.012); g.add(cover);
  const pg = mesh(new THREE.BoxGeometry(w * 0.94, h * 0.95, d * 0.8), M.pages); pg.position.x = w * 0.03; g.add(pg);
  if (title) { const p = plateText(w * 0.8, h * 0.5, [[title, 0.13, 0.36], [sub, 0.08, 0.62]], { border: true }); p.position.set(0, 0, d / 2 + 0.001); g.add(p);
    const sp = plateText(h * 0.86, d * 0.8, [[title, 0.5, 0.5]]); sp.rotation.set(0, -Math.PI / 2, Math.PI / 2); sp.position.set(-w / 2 - 0.001, 0, 0); g.add(sp); }
  return g;
}
function openBook(w, h, color, pageDraw) {      // libro abierto: dos páginas curvadas sobre las tapas
  const g = new THREE.Group(), lm = M.leather(color);
  const cov = rbox(w * 2.06, 0.02, h * 1.04, lm, 0.008); cov.rotation.x = 0; g.add(cov);
  const tex = paperTex(pageDraw, 1024, 700);
  for (const sd of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(w, h, 24, 1); const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + w / 2; const u = x / w; p.setZ(i, Math.sin(u * Math.PI) * 0.06 * w + (1 - u) * 0.03 * w); p.setX(i, sd * x); uv.setX(i, sd < 0 ? 0.5 - uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5); }
    geo.computeVertexNormals();
    const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
    const page = mesh(geo, pm); page.rotation.x = -Math.PI / 2; page.position.y = 0.02; g.add(page);
    const blk = mesh(new THREE.BoxGeometry(w * 0.98, 0.03, h * 0.98), M.pages); blk.position.set(sd * w * 0.5, 0.012, 0); g.add(blk);
  }
  g.userData.tex = tex; return g;
}
function toga(h = 0.32, puñetas = true) {       // toga negra (tela con brillo de raso) con puñetas blancas en las mangas
  const g = new THREE.Group();
  const body = lathe([[0, 0], [0.098 * h / 0.32, 0], [0.1 * h / 0.32, 0.01], [0.085 * h / 0.32, h * 0.3], [0.075 * h / 0.32, h * 0.6], [0.07 * h / 0.32, h * 0.86], [0.05 * h / 0.32, h * 0.95], [0.03 * h / 0.32, h], [0, h]], 40, M.cloth);
  g.add(body);
  for (const sd of [-1, 1]) {
    const sl = cyl(0.022 * h / 0.32, 0.034 * h / 0.32, h * 0.42, M.cloth, 20); sl.position.set(sd * 0.085 * h / 0.32, h * 0.62, 0.01); sl.rotation.z = sd * 0.25; g.add(sl);
    if (puñetas) { const p = new THREE.Mesh(new THREE.TorusGeometry(0.032 * h / 0.32, 0.0055 * h / 0.32, 8, 24), M.lace); p.position.set(sd * 0.112 * h / 0.32, h * 0.43, 0.01); p.rotation.set(Math.PI / 2, 0, sd * 0.25); g.add(p); }
  }
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.032 * h / 0.32, 0.008 * h / 0.32, 8, 24), M.lace); col.rotation.x = Math.PI / 2; col.position.y = h * 0.93; g.add(col);
  return g;
}
function figurine(m = M.ceramic, s = 1) {     // figurita de cerámica (maniquí) de ≈ 0,16 × s de alto
  const d = makeDoll(m); d.scale.setScalar(0.16 * s); d.userData.s0 = 0.16 * s; return d;
}
function column(hgt = 1, r = 0.07, m = M.marble) {
  const g = new THREE.Group();
  const base = lathe([[0, 0], [r * 1.45, 0], [r * 1.45, r * 0.25], [r * 1.25, r * 0.4], [r * 1.25, r * 0.55], [r * 1.08, r * 0.7], [0, r * 0.7]], 40, m); g.add(base);
  const sg = new THREE.CylinderGeometry(r * 0.92, r, hgt, 48, 6); const p = sg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), rr2 = Math.hypot(x, z), k = 1 - 0.045 * Math.pow(Math.abs(Math.cos(a * 10)), 0.6); if (rr2 > 1e-4) { p.setX(i, x * k); p.setZ(i, z * k); } }
  sg.computeVertexNormals(); const sh = mesh(sg, m); sh.position.y = r * 0.7 + hgt / 2; g.add(sh);
  const ech = lathe([[0, 0], [r * 0.95, 0], [r * 1.3, r * 0.35], [r * 1.35, r * 0.45], [0, r * 0.45]], 40, m); ech.position.y = r * 0.7 + hgt; g.add(ech);
  const ab = rbox(r * 2.9, r * 2.9, r * 0.32, m, r * 0.05); ab.rotation.x = Math.PI / 2; ab.position.y = r * 0.7 + hgt + r * 0.6; g.add(ab);
  g.userData.h = r * 0.7 + hgt + r * 0.76; return g;
}
function scales(s = 1) {        // balanza de la justicia de latón: el brazo (beam) gira, los platillos cuelgan siempre verticales
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.22, 0], [0.22, 0.03], [0.16, 0.06], [0.06, 0.09], [0.035, 0.12], [0, 0.12]], 48, M.brass));
  const post = lathe([[0, 0], [0.03, 0], [0.022, 0.1], [0.02, 0.9], [0.03, 0.94], [0.035, 1.0], [0, 1.0]], 24, M.brass); post.position.y = 0.1; g.add(post);
  const top = sph(0.04, M.gold); top.position.y = 1.14; g.add(top);
  const beam = new THREE.Group(); beam.position.y = 1.06; g.add(beam);
  const bm = cyl(0.016, 0.016, 0.9, M.brass, 16); bm.rotation.z = Math.PI / 2; beam.add(bm);
  const pans = [];
  for (const sd of [-1, 1]) {
    const end = sph(0.026, M.brass); end.position.x = sd * 0.45; beam.add(end);
    const hang = new THREE.Group(); hang.position.x = sd * 0.45; beam.add(hang);
    for (let k = 0; k < 3; k++) { const a = k * 2.094, c = bar(v3(0, 0, 0), v3(Math.cos(a) * 0.12, -0.42, Math.sin(a) * 0.12), 0.0035, M.brass, 6); hang.add(c); }
    const pan = lathe([[0, -0.44], [0.13, -0.42], [0.15, -0.395], [0.152, -0.39], [0.135, -0.405], [0, -0.425]], 48, M.brass); hang.add(pan);
    pans.push(hang);
  }
  g.userData = { beam, pans }; g.scale.setScalar(s); return g;
}
function scalesTilt(sc, a) { const U = sc.userData; U.beam.rotation.z = a; for (const p of U.pans) p.rotation.z = -a; }
function pen() { const g = new THREE.Group(); const b = lathe([[0, 0], [0.006, 0.004], [0.008, 0.03], [0.009, 0.14], [0.007, 0.16], [0, 0.165]], 20, M.black); g.add(b); const r = cyl(0.0092, 0.0092, 0.01, M.gold, 20); r.position.y = 0.1; g.add(r); const nib = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.025, 12), M.gold); nib.rotation.x = Math.PI; nib.position.y = -0.01; g.add(nib); return g; }
function key(s = 1) { const g = new THREE.Group(); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 10, 28), M.brass); g.add(bow); const sh = cyl(0.006, 0.006, 0.14, M.brass, 12); sh.rotation.z = Math.PI / 2; sh.position.x = 0.1; g.add(sh); for (const x of [0.15, 0.165]) { const b = mesh(new THREE.BoxGeometry(0.008, 0.03, 0.008), M.brass); b.position.set(x, -0.016, 0); g.add(b); } g.scale.setScalar(s); return g; }
function handcuffs() {
  const g = new THREE.Group();
  for (const sd of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 12, 40, Math.PI * 1.75), M.steel); r.rotation.x = Math.PI / 2; r.position.x = sd * 0.085; r.rotation.z = sd > 0 ? 0.4 : 3.5; r.castShadow = true; g.add(r);
    const bx2 = rbox(0.03, 0.016, 0.022, M.steel, 0.004); bx2.position.set(sd * 0.03, 0, 0); g.add(bx2);
  }
  for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.0025, 6, 14), M.steel); l.position.set(-0.012 + k * 0.012, 0, 0); l.rotation.y = k % 2 ? Math.PI / 2 : 0; g.add(l); }
  return g;
}
function hourglass(s = 1) {
  const g = new THREE.Group();
  for (const y of [0, 0.32]) { const d = cyl(0.11, 0.11, 0.025, M.wood, 32); d.position.y = y; g.add(d); }
  for (let k = 0; k < 3; k++) { const a = k * 2.094, p = cyl(0.009, 0.009, 0.3, M.brass, 10); p.position.set(Math.cos(a) * 0.09, 0.16, Math.sin(a) * 0.09); g.add(p); }
  const gl = lathe([[0.001, 0.012], [0.07, 0.02], [0.075, 0.07], [0.04, 0.13], [0.008, 0.16], [0.04, 0.19], [0.075, 0.25], [0.07, 0.3], [0.001, 0.308]], 32, M.glass); g.add(gl);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 24), M.sand); top.rotation.x = Math.PI; top.position.y = 0.215; g.add(top);
  const bot = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.07, 24), M.sand); bot.position.y = 0.05; g.add(bot);
  const stream = cyl(0.002, 0.002, 0.13, M.sand, 6); stream.position.y = 0.1; g.add(stream);
  g.userData = { top, bot, stream }; g.scale.setScalar(s); return g;
}
function magnifier(s = 1) { const g = new THREE.Group(); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.009, 12, 48), M.brass); g.add(rim); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.088, 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); g.add(lens); const hd = cyl(0.012, 0.015, 0.16, M.wood, 16); hd.position.y = -0.17; g.add(hd); g.scale.setScalar(s); return g; }
function fingerprintTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(160,255,240,.95)'; g.lineWidth = 3.2; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const r = 14 + i * 8.6; g.beginPath(); for (let a = 0; a <= 6.3; a += 0.05) { const wob = Math.sin(a * 3 + i * 0.7) * 3 + Math.sin(a * 7 + i) * 1.5, rx = r * 0.78 + wob, ry = r + wob; const x = w / 2 + Math.cos(a) * rx, y = h / 2 + Math.sin(a) * ry * (a > 3.3 && a < 6.1 ? 1 : 0.86); if (hash(i * 7 + Math.floor(a * 3)) < 0.06) { g.moveTo(x, y); continue; } a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  });
}
function marker(n) { const g = new THREE.Group(); const t = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#f2c218'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '900 84px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h / 2 + 4); });
  for (const sd of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide })); p.position.set(0, 0.032, sd * 0.018); p.rotation.x = sd * 0.48; g.add(p); } return g; }
function rubberStamp(word, col = "#b8121b") {     // sello de caucho con mango de madera
  const g = new THREE.Group(); const hd = lathe([[0, 0.05], [0.03, 0.05], [0.022, 0.09], [0.026, 0.13], [0.04, 0.16], [0.03, 0.19], [0, 0.195]], 24, M.wood); g.add(hd);
  const b = rbox(0.12, 0.05, 0.08, M.woodL, 0.006); b.rotation.x = Math.PI / 2; b.position.y = 0.03; g.add(b);
  const rub = mesh(new THREE.BoxGeometry(0.115, 0.008, 0.075), new THREE.MeshStandardMaterial({ color: 0x3a0d0f, roughness: 0.8 })); rub.position.y = 0.002; g.add(rub); g.userData.word = word; g.userData.col = col; return g;
}
function building(s = 1, m = M.stone) {        // fachada neoclásica genérica (escalinata, seis columnas, frontón)
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const st = mesh(new THREE.BoxGeometry(1.5 - i * 0.06, 0.04, 0.7 - i * 0.06), m); st.position.y = 0.02 + i * 0.04; g.add(st); }
  const core = mesh(new THREE.BoxGeometry(1.3, 0.56, 0.4), m); core.position.set(0, 0.12 + 0.28, -0.1); g.add(core);
  for (let i = 0; i < 6; i++) { const c = column(0.46, 0.03, m); c.position.set(-0.6 + i * 0.24, 0.12, 0.18); g.add(c); }
  const arch = mesh(new THREE.BoxGeometry(1.42, 0.07, 0.56), m); arch.position.set(0, 0.12 + 0.6 + 0.035, -0.02); g.add(arch);
  const tri = new THREE.Shape(); tri.moveTo(-0.72, 0); tri.lineTo(0.72, 0); tri.lineTo(0, 0.22); tri.closePath();
  const ped = mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.5, bevelEnabled: false }), m); ped.position.set(0, 0.12 + 0.67, -0.27); g.add(ped);
  g.scale.setScalar(s); return g;
}
function tower(w, h, d, seed) { const t = canvasTex(128, 256, (g, W2, H2) => { g.fillStyle = '#0b1220'; g.fillRect(0, 0, W2, H2); for (let y = 6; y < H2; y += 12) for (let x = 6; x < W2; x += 14) { g.fillStyle = hash(x * 0.3 + y * 1.7 + seed) > 0.55 ? 'rgba(255,214,150,.95)' : 'rgba(70,110,160,.35)'; g.fillRect(x, y, 9, 7); } });
  const m = new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.12, metalness: 0.4, clearcoat: 1 }); const b = mesh(new THREE.BoxGeometry(w, h, d), m); b.position.y = h / 2; const top = mesh(new THREE.BoxGeometry(w * 1.02, 0.015, d * 1.02), M.dsteel); top.position.y = h; return grp(b, top); }
function cardboardBox() { const g = new THREE.Group(), m = M.card, s = 0.2, hh = 0.13;
  const bot = mesh(new THREE.BoxGeometry(s, 0.006, s * 0.7), m); g.add(bot);
  for (const [x, z, w, d] of [[0, s * 0.35, s, 0.006], [0, -s * 0.35, s, 0.006], [s / 2, 0, 0.006, s * 0.7], [-s / 2, 0, 0.006, s * 0.7]]) { const p = mesh(new THREE.BoxGeometry(w, hh, d), m); p.position.set(x, hh / 2, z); g.add(p); }
  const pot = cyl(0.03, 0.022, 0.05, plastic(0xb5532f, 0.6), 20); pot.position.set(-0.05, hh + 0.01, 0); g.add(pot);
  for (let k = 0; k < 6; k++) { const lf = sph(0.025, plastic(0x2f7a3a, 0.5), 10, 8); lf.scale.set(0.6, 1.4, 0.3); lf.position.set(-0.05 + Math.cos(k) * 0.02, hh + 0.06 + hash(k) * 0.03, Math.sin(k) * 0.02); lf.rotation.z = (k - 3) * 0.3; g.add(lf); }
  const mug = cyl(0.024, 0.022, 0.05, M.ceramic, 20); mug.position.set(0.05, hh + 0.0, 0.01); g.add(mug);
  return g; }
function coin(r = 0.03) { const c = cyl(r, r, r * 0.22, M.gold, 32); return c; }
function chair(back = 0.3, m = M.wood) { const g = new THREE.Group(); const seat = mesh(new THREE.BoxGeometry(0.14, 0.02, 0.14), m); seat.position.y = 0.12; g.add(seat);
  const bk = mesh(new THREE.BoxGeometry(0.14, back, 0.02), M.leather(0x2b1a12)); bk.position.set(0, 0.13 + back / 2, -0.065); g.add(bk);
  for (const [x, z] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) { const l = cyl(0.007, 0.007, 0.12, m, 8); l.position.set(x, 0.06, z); g.add(l); } return g; }
function star5(r = 0.05, m = M.gold) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.42 : r; const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.25, bevelEnabled: true, bevelSize: r * 0.06, bevelThickness: r * 0.06, bevelSegments: 2 }); g.center(); return mesh(g, m); }
function medal() { const g = new THREE.Group(); const d = cyl(0.05, 0.05, 0.01, M.gold, 40); d.rotation.x = Math.PI / 2; g.add(d); const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 8, 40), M.brass); g.add(r);
  const rib = mesh(new THREE.BoxGeometry(0.035, 0.09, 0.003), plastic(0x8e1418, 0.5)); rib.position.y = 0.09; g.add(rib); const st = star5(0.025); st.position.z = 0.008; g.add(st); return g; }
function vitrine(w = 0.36, h = 0.7) {      // vitrina de cristal con peana de madera y cerradura
  const g = new THREE.Group(); const base = rbox(w + 0.06, w + 0.06, 0.08, M.wood, 0.01); base.rotation.x = Math.PI / 2; base.position.y = 0.04; g.add(base);
  const glass = mesh(new THREE.BoxGeometry(w, h, w), M.glass, false); glass.position.y = 0.08 + h / 2; glass.renderOrder = 7; g.add(glass);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, w)), new THREE.LineBasicMaterial({ color: 0xcfa860 })); frame.position.copy(glass.position); g.add(frame);
  const cap = rbox(w + 0.04, w + 0.04, 0.03, M.wood, 0.008); cap.rotation.x = Math.PI / 2; cap.position.y = 0.08 + h + 0.015; g.add(cap);
  const lock = rbox(0.05, 0.065, 0.02, M.brass, 0.006); lock.position.set(0, 0.08 + h * 0.45, w / 2 + 0.012); g.add(lock);
  const led = sph(0.008, M.redLed); led.position.set(0, 0.08 + h * 0.45 + 0.018, w / 2 + 0.024); g.add(led);
  const hole = cyl(0.006, 0.006, 0.01, M.black, 12); hole.rotation.x = Math.PI / 2; hole.position.set(0, 0.08 + h * 0.45 - 0.008, w / 2 + 0.023); g.add(hole);
  g.userData = { glass, led, lock, h }; return g;
}
function courtroom(s = 1) {      // sala de vistas en miniatura: estrado elevado, mesas de las partes, banquillo de testigos
  const g = new THREE.Group();
  const floor = mesh(new THREE.BoxGeometry(1.5, 0.02, 1.1), M.woodL); floor.position.y = 0.01; g.add(floor);
  const dais = mesh(new THREE.BoxGeometry(1.1, 0.12, 0.3), M.wood); dais.position.set(0, 0.08, -0.38); g.add(dais);
  const bench = mesh(new THREE.BoxGeometry(1.0, 0.2, 0.08), M.wood); bench.position.set(0, 0.24, -0.28); g.add(bench);
  for (let i = 0; i < 5; i++) { const pnl = mesh(new THREE.BoxGeometry(0.16, 0.13, 0.005), M.woodL); pnl.position.set(-0.4 + i * 0.2, 0.24, -0.239); g.add(pnl); }
  for (let i = -1; i <= 1; i++) { const c = chair(0.26); c.position.set(i * 0.3, 0.14, -0.44); c.scale.setScalar(0.9); g.add(c); }
  for (const sd of [-1, 1]) { const tb = mesh(new THREE.BoxGeometry(0.4, 0.02, 0.18), M.wood); tb.position.set(sd * 0.36, 0.13, 0.18); g.add(tb); for (const x of [-0.18, 0.18]) { const l = mesh(new THREE.BoxGeometry(0.02, 0.12, 0.16), M.wood); l.position.set(sd * 0.36 + x, 0.06, 0.18); g.add(l); }
    for (const x of [-0.1, 0.1]) { const c = chair(0.16); c.position.set(sd * 0.36 + x, 0, 0.32); c.rotation.y = Math.PI; c.scale.setScalar(0.85); g.add(c); } }
  const wit = mesh(new THREE.BoxGeometry(0.18, 0.16, 0.16), M.wood); wit.position.set(0.62, 0.08, -0.12); g.add(wit);
  const gv = gavel(0.18); gv.position.set(0.18, 0.37, -0.29); gv.rotation.y = 0.5; g.add(gv); g.userData.gavel = gv;
  g.scale.setScalar(s); return g;
}
// figuritas de los estudiantes: cuerpo + cabeza fundidos en una geometría (para instanciar miles)
function studentGeo(lo = false) {
  const body = new THREE.CylinderGeometry(lo ? 0.009 : 0.0095, lo ? 0.014 : 0.0145, 0.034, lo ? 6 : 14); body.translate(0, 0.017, 0);
  const sh = new THREE.SphereGeometry(lo ? 0.011 : 0.0115, lo ? 6 : 14, lo ? 4 : 8, 0, Math.PI * 2, 0, Math.PI / 2); sh.translate(0, 0.034, 0);
  const head = new THREE.SphereGeometry(lo ? 0.0075 : 0.008, lo ? 6 : 16, lo ? 4 : 12); head.translate(0, 0.052, 0);
  const parts = [body, sh, head].map(g => g.index ? g.toNonIndexed() : g); parts.forEach(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); });
  return mergeGeometries(parts);
}
function capGeo() { const b = new THREE.BoxGeometry(0.022, 0.003, 0.022); b.translate(0, 0.062, 0); const c = new THREE.CylinderGeometry(0.008, 0.009, 0.006, 10); c.translate(0, 0.0585, 0); return mergeGeometries([b.toNonIndexed(), c.toNonIndexed()].map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })); }
// ---------------------------------------------------------------- «Lotería de Navidad»: LUZ Y FONDO
// Reflejos: el estudio de fotografía en HDR del microondas (Poly Haven, CC0): brillos de caja de luz en el oro del bombo, las monedas y el papel.
// Fondo: esfera oscura con degradado y un halo detrás de lo que mira la cámara (cálido: es un teatro de noche). Luces alrededor de lo que se mira.
const ASSET = '/projects/loteria_navidad/web/assets/', PH = '/projects/microondas/web/assets/ph/';
const ENV = { file: 'brown_photostudio_02', res: '4k', rot: 0, env: 1 };
const TEXL = new THREE.TextureLoader(), PENDING = [];
function tx(path, srgb = true, rep = null) { let ok; PENDING.push(new Promise(a => { ok = a; })); const t = TEXL.load(path.startsWith('/') ? path : ASSET + path, () => ok(), undefined, () => { console.error('ERROR textura ' + path); ok(); });
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } t.anisotropy = 8; return t; }
function waitLoads() { return Promise.all(PENDING); }
const C3 = h => new THREE.Color(h);
// ---- el fondo: degradado vertical + halo (en espacio de vista: siempre detrás del objeto, hacia donde mira la cámara)
const BG_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }`;
const BG_FS = `uniform vec3 top, bot, halo, fwd; uniform float haloK, haloW, grain; varying vec3 vW;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){ vec3 d = normalize(vW); float y = d.y * 0.5 + 0.5; vec3 c = mix(bot, top, smoothstep(0.0, 1.0, y));
    float a = max(0.0, dot(d, normalize(fwd))); c += halo * haloK * pow(a, haloW);
    c += (h21(gl_FragCoord.xy) - 0.5) * grain; gl_FragColor = vec4(c, 1.0); }`;
let PMREM = null;
async function loadEnv() {
  PMREM = new THREE.PMREMGenerator(renderer);
  const hdr = await new RGBELoader().loadAsync(PH + `${ENV.file}/${ENV.file}_${window.ENVRES || ENV.res}.hdr`); hdr.mapping = THREE.EquirectangularReflectionMapping;
  S.envTex = PMREM.fromEquirectangular(hdr).texture; hdr.dispose();
  scene.environment = S.envTex; scene.environmentIntensity = 1; scene.environmentRotation = new THREE.Euler(0, ENV.rot, 0);
  const U = { top: { value: C3(0x0a0c10) }, bot: { value: C3(0x020203) }, halo: { value: C3(0x223044) }, fwd: { value: new THREE.Vector3(0, 0, -1) }, haloK: { value: 0.6 }, haloW: { value: 6 }, grain: { value: 0.006 } };
  S.bg = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), new THREE.ShaderMaterial({ uniforms: U, vertexShader: BG_VS, fragmentShader: BG_FS, side: THREE.BackSide, depthWrite: false, depthTest: false }));
  S.bg.renderOrder = -100; S.bg.frustumCulled = false; scene.add(S.bg); S.bgU = U;
  scene.background = null; S.fog = new THREE.FogExp2(0x000000, 0); scene.fog = S.fog;
}
// reflejos «de dentro de la máquina»: una sala oscura con unas pocas luces de panel violetas y azules (para espejos, gotas y metal interior)
function darkEnv(cols = ['#7a5cff', '#3aa0ff', '#ffffff'], k = 1) { const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: 0x050409, side: THREE.BackSide })));
  const R = rng(5); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5 + R() * 3, 0.5 + R() * 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % cols.length]).multiplyScalar((0.6 + R() * 1.4) * k), side: THREE.DoubleSide }));
    const a = R() * Math.PI * 2, e = (R() - 0.3) * 1.2; m.position.set(Math.cos(a) * 8 * Math.cos(e), Math.sin(e) * 8, Math.sin(a) * 8 * Math.cos(e)); m.lookAt(0, 0, 0); sc.add(m); }
  return PMREM.fromScene(sc, 0.02).texture; }
// pone a un grupo entero los reflejos «de dentro» (cada material, una vez)
function useEnv(root, env, k = 1) { root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) { m.envMap = env; m.envMapIntensity = k * (m.userData.envK ?? 1); m.needsUpdate = true; } }); }
// fondo y niebla de un tramo: { top, bot, halo, haloK, haloW, fog: [color, densidad], env }
const _bc = new THREE.Color(), _bd = new THREE.Color();
function bgSet(B) { const U = S.bgU; U.top.value.set(B.top); U.bot.value.set(B.bot); U.halo.value.set(B.halo); U.haloK.value = B.haloK ?? 0.6; U.haloW.value = B.haloW ?? 6;
  if (B.fog) { S.fog.color.set(B.fog[0]); S.fog.density = B.fog[1]; } else S.fog.density = 0; scene.environmentIntensity = B.env ?? 1; }
// mezcla de dos fondos (k = 0 → A, 1 → B)
function bgMix(A, B, k) { const mix = (a, b) => '#' + _bc.set(a).lerp(_bd.set(b), k).getHexString();
  bgSet({ top: mix(A.top, B.top), bot: mix(A.bot, B.bot), halo: mix(A.halo, B.halo), haloK: lerp(A.haloK ?? 0.6, B.haloK ?? 0.6, k), haloW: lerp(A.haloW ?? 6, B.haloW ?? 6, k),
    fog: A.fog || B.fog ? [mix((A.fog || B.fog)[0], (B.fog || A.fog)[0]), lerp(A.fog ? A.fog[1] : 0, B.fog ? B.fog[1] : 0, k)] : null, env: lerp(A.env ?? 1, B.env ?? 1, k) }); }
// ---- luces: principal (foco con sombra), contraluz y relleno; se colocan alrededor de lo que mira la cámara (rig)
function buildLights() {
  const key = new THREE.SpotLight(0xffffff, 0, 0, 0.6, 0.6, 1.4); key.castShadow = true; key.shadow.mapSize.set(window.SHMAP || 2048, window.SHMAP || 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.002; key.shadow.radius = 3;
  const rim = new THREE.SpotLight(0xffffff, 0, 0, 0.7, 0.7, 1.4), fill = new THREE.DirectionalLight(0xffffff, 0), hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0);
  scene.add(key, key.target, rim, rim.target, fill, fill.target, hemi); S.L = { key, rim, fill, hemi };
}
// lightRig: luces para un objeto en «c» de tamaño «r»: R = { key: [color, intensidad, dirección], rim: [...], fill: [...], hemi: [cielo, suelo, intensidad] }
// las direcciones van en el espacio de la CÁMARA: x = a su derecha, y = arriba, z = hacia la cámara (así el objeto se ve igual de bien lo gire como lo gire)
const _lv = new THREE.Vector3(), _lf = new THREE.Vector3(), _lr = new THREE.Vector3(), _lu = new THREE.Vector3();
function lightRig(c, r, R) { const L = S.L; _lf.subVectors(c, cam.position).normalize(); _lr.crossVectors(_lf, _v(0, 1, 0)).normalize(); _lu.crossVectors(_lr, _lf).normalize();
  const put = (l, spec, dist) => { if (!spec) { l.intensity = 0; return; } l.color.set(spec[0]); l.intensity = spec[1] * (R.ref && l.isSpotLight ? (r / R.ref) ** 2 : 1); const d = spec[2];   // con «ref», la luz da lo mismo sea cual sea el tamaño del objeto
    _lv.set(0, 0, 0).addScaledVector(_lr, d[0]).addScaledVector(_lu, d[1]).addScaledVector(_lf, -d[2]).normalize(); l.position.copy(c).addScaledVector(_lv, r * dist); l.target.position.copy(c); };
  put(L.key, R.key, 4); put(L.rim, R.rim, 4); put(L.fill, R.fill, 6);
  if (L.key.isSpotLight) { L.key.distance = r * 12; L.key.shadow.camera.near = r * 0.5; L.key.shadow.camera.far = r * 10; }
  if (L.rim.isSpotLight) L.rim.distance = r * 12;
  if (R.hemi) { L.hemi.color.set(R.hemi[0]); L.hemi.groundColor.set(R.hemi[1]); L.hemi.intensity = R.hemi[2]; } else L.hemi.intensity = 0; }
// materiales con su propia intensidad de reflejos (las demás usan scene.environment tal cual)
const ENVMATS = new Set();
function envMat(m, k = 1) { if (!m || !m.isMeshStandardMaterial) return; m.envMapIntensity = k; ENVMATS.add(m); }
function envAll(root, k = 1) { root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) envMat(m, k); }); }
// ---------------------------------------------------------------- «Lotería de Navidad»: LETREROS, CONTADORES, ETIQUETAS Y TEXTO 3D
// Lo que dice la voz va DENTRO de la imagen (engine/REFERENCIAS.md): contadores grandes de neón que suben o bajan en directo, etiquetas
// «• NOMBRE» con una línea fina hasta la pieza (como el «• CIGÜEÑAL» del Porsche) que aparecen escribiéndose, y texto 3D con luz.

// ---- neón (lienzo con resplandor): contadores y rótulos. neonDraw solo redibuja si cambia el texto
function neonSign(w, h, px = 1024) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.userData = { c, t, key: '' }; m.renderOrder = 8; m.add(depthOnly(m.geometry, t)); return m; }
// copia que solo escribe profundidad donde la letra es opaca: el desenfoque (dof) lee la profundidad y así no emborrona los rótulos
function depthOnly(geo, map) { const d = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, colorWrite: false })); d.frustumCulled = false; return d; }
function neonDraw(m, txt, col = '#ffd28a', sub = '') { const U = m.userData, key = txt + '|' + col + '|' + sub; if (U.key === key) return; U.key = key; const c = U.c, g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, txt, 900, h * (sub ? 0.5 : 0.62), w * 0.94);
  const y = h * (sub ? 0.34 : 0.5);
  g.shadowColor = col; g.shadowBlur = h * 0.18; g.fillStyle = col; g.fillText(txt, w / 2, y); g.shadowBlur = h * 0.06; g.fillStyle = '#fffaf0'; g.fillText(txt, w / 2, y);
  if (sub) { fitFont(g, sub, 800, h * 0.27, w * 0.9); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = h * 0.06; g.fillStyle = '#fffaf0'; g.fillText(sub, w / 2, h * 0.8); g.shadowColor = col; g.shadowBlur = h * 0.1; g.globalAlpha = 0.55; g.fillStyle = col; g.fillText(sub, w / 2, h * 0.8); g.globalAlpha = 1; } U.t.needsUpdate = true; }
function fitFont(c, s, weight, px, maxW) { c.font = `${weight} ${px}px Inter`; const w = c.measureText(s).width; if (w > maxW) c.font = `${weight} ${Math.floor(px * maxW / w)}px Inter`; }
const euro = n => (n < 0 && Math.round(Math.abs(n)) > 0 ? '−' : '') + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 2.050 (con punto también en 4 cifras)
// cifra que sube o baja en directo: de a a b mientras u va de 0 a 1 (frena al llegar)
const countTo = (a, b, u) => a + (b - a) * eo(clamp(u));

// ---- etiqueta «• NOMBRE» (+ valor debajo) con una línea fina desde la pieza (ancla) hasta la etiqueta; siempre de cara a la cámara.
// Aparece así: la línea crece (k 0–0,3), el nombre se escribe letra a letra (0,3–0,8) y el valor sale al final (0,8–1). op: para apagarla.
const _tR = new THREE.Vector3(), _tU = new THREE.Vector3(), _tA = new THREE.Vector3(), _tB = new THREE.Vector3();
function tagMake(w = 1.8, h = 0.3) { const px = 2048, c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
  pl.renderOrder = 21; pl.frustumCulled = false; pl.add(depthOnly(pl.geometry, tex));
  const ln = segSet(1, 0xffffff, 2.2, 0.9); ln.renderOrder = 20;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false, depthWrite: false })); dot.renderOrder = 21;
  const G = new THREE.Group(); G.add(pl, ln, dot); G.userData = { c, tex, pl, ln, dot, w, h, key: '' }; return G; }
function tagDraw(tg, txt, sub, n, ns, col) { const U = tg.userData, key = txt + '|' + sub + '|' + n + '|' + ns + '|' + col; if (U.key === key) return; U.key = key;
  const c = U.c, g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h); g.textBaseline = 'middle'; g.textAlign = 'left';
  const t1 = '• ' + txt.slice(0, n), y1 = sub ? h * 0.32 : h * 0.5;
  g.font = `700 ${Math.round(h * (sub ? 0.3 : 0.42))}px Inter`; if ('letterSpacing' in g) g.letterSpacing = `${Math.round(h * 0.02)}px`;
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.fillStyle = 'rgba(0,0,0,0.55)'; for (const b of [0.3, 0.18]) { g.shadowBlur = h * b; g.fillText(t1, h * 0.04, y1); }   // halo oscuro: se lee sobre fondo claro
  g.shadowBlur = h * 0.06; g.fillStyle = '#ffffff'; g.fillText(t1, h * 0.04, y1);
  if (sub && ns > 0) { g.font = `900 ${Math.round(h * 0.4)}px Inter`; g.shadowColor = 'rgba(0,0,0,0.9)'; g.fillStyle = 'rgba(0,0,0,0.55)'; for (const b of [0.3, 0.18]) { g.shadowBlur = h * b; g.fillText(sub.slice(0, ns), h * 0.04, h * 0.74); } g.shadowColor = col; g.shadowBlur = h * 0.1; g.fillStyle = col; g.fillText(sub.slice(0, ns), h * 0.04 + g.measureText('• ').width * 0.0, h * 0.74); }
  U.tex.needsUpdate = true; }
// o = { text, sub, anchor (Vector3, mundo), at (Vector3, mundo: donde empieza la etiqueta), size (alto de la etiqueta en metros), k, op, col }
function tagAt(tg, o) { const U = tg.userData, k = clamp(o.k ?? 1), op = clamp(o.op ?? 1) * clamp(k * 6);
  tg.visible = op > 0.004; if (!tg.visible) return;
  const s = (o.size ?? 0.12) / U.h, txt = o.text || '', sub = o.sub || '';
  tagDraw(tg, txt, sub, Math.round(txt.length * clamp((k - 0.3) / 0.5)), Math.round(sub.length * clamp((k - 0.8) / 0.2)), o.col || '#ffd28a');
  _tR.setFromMatrixColumn(cam.matrixWorld, 0); _tU.setFromMatrixColumn(cam.matrixWorld, 1);
  const A = o.anchor, B = o.at, lk = clamp(k / 0.3);
  _tB.copy(A).lerp(B, lk); U.ln.userData.set(0, A, _tB); U.ln.userData.flush(); U.ln.material.opacity = 0.9 * op;
  U.dot.position.copy(A); U.dot.quaternion.copy(cam.quaternion); U.dot.scale.setScalar((o.size ?? 0.12) * 0.07); U.dot.material.opacity = op;
  U.pl.scale.setScalar(s); U.pl.quaternion.copy(cam.quaternion); U.pl.position.copy(B).addScaledVector(_tR, U.w * s / 2).addScaledVector(_tU, -U.h * s * (sub ? 0.18 : 0));
  U.pl.material.opacity = op * clamp((k - 0.25) / 0.1); }

// ---- texto 3D (Inter Black), centrado en x y z; en y, centrado o sobre la línea base (base = true)
function text3(str, size, depth, mats, { bevel = 0.008, base = false } = {}) {
  const g = new TextGeometry(str, { font: FONT3, size, depth, curveSegments: 8, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.55, bevelSegments: 2 });
  g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.max.x + b.min.x) / 2, base ? 0 : -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2);
  const m = new THREE.Mesh(g, mats); m.castShadow = true; m.receiveShadow = true; m.userData.w = b.max.x - b.min.x; m.userData.h = b.max.y - b.min.y; return m; }
// materiales del texto 3D: cara con luz propia (color) y canto metálico oscuro
const text3Mats = (col, k = 1.6) => [new THREE.MeshStandardMaterial({ color: 0x101010, emissive: col, emissiveIntensity: k, roughness: 0.35, metalness: 0.2 }),
  new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.3, metalness: 0.9 })];
// ---------------------------------------------------------------- «Lotería de Navidad»: EL TEATRO
// El escenario del sorteo (genérico): suelo de tablas de madera oscura barnizada, telón de terciopelo rojo con pliegues al fondo, bambalina
// ondulada arriba, embocadura dorada, guirnalda de lucecitas cálidas y conos de luz de los focos. Unidades: metros.
// Escenario: x de −7 a 7, z de −5 (telón) a 3,5 (borde), suelo en y = 0. El patio de butacas (25_crowd.js) está en z > 4, más bajo (y = −1,1).
const STG = { X: 7, Z0: -5.2, Z1: 3.5, H: 8.6, FLOOR: -1.1 };
const GOLD_M = () => new THREE.MeshStandardMaterial({ color: 0xc9973f, metalness: 1, roughness: 0.28, envMapIntensity: 1.2 });
function stageFloorTex() { return canvasTex(1024, 1024, (g, w, h) => {
  const wt = woodTex('#2c1b10', '#160c06', '#4a2f1b', 4).image; g.drawImage(wt, 0, 0, w, h);
  const n = 12; for (let i = 0; i <= n; i++) { const x = i * w / n; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x - 1.5, 0, 3, h); g.fillStyle = 'rgba(255,220,180,0.05)'; g.fillRect(x + 2, 0, 2, h); }
  for (let i = 0; i < n; i++) { const y = hash(i * 7.7) * h; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(i * w / n, y, w / n, 2); }   // juntas de tabla
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + hash(i * 3.1) * 0.06})`; g.fillRect(hash(i * 1.3) * w, hash(i * 2.7) * h, 1 + hash(i) * 3, 1 + hash(i * 5.1) * 3); }
}); }
function buildStage(parent) { const G = new THREE.Group(); parent.add(G); STG.G = G;
  // suelo barnizado (las tablas van hacia el público)
  const ft = stageFloorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(4, 2.6); ft.anisotropy = 8;
  const floorM = new THREE.MeshPhysicalMaterial({ map: ft, color: 0xc89a78, roughness: 0.5, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.18, envMapIntensity: 1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * STG.X + 4, STG.Z1 - STG.Z0 + 1, 1, 1), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (STG.Z0 + STG.Z1) / 2 - 0.5); floor.receiveShadow = true; G.add(floor); STG.floor = floor;
  // frente del escenario (hasta el patio de butacas) con un listón dorado
  const front = new THREE.Mesh(new THREE.PlaneGeometry(2 * STG.X + 4, -STG.FLOOR), new THREE.MeshStandardMaterial({ color: 0x120806, roughness: 0.8 })); front.position.set(0, STG.FLOOR / 2, STG.Z1); G.add(front);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(2 * STG.X + 4, 0.06, 0.08), GOLD_M()); lip.position.set(0, -0.03, STG.Z1 + 0.04); G.add(lip);
  // telón de terciopelo: pliegues (seno + algo de azar) y brillo de terciopelo (sheen)
  const cw = 20, chh = 10.5, seg = 420, cg = new THREE.PlaneGeometry(cw, chh, seg, 6), cp = cg.attributes.position, R = rng(11);
  const ph = Array.from({ length: 60 }, () => R() * 6.28);
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), k = Math.floor((x + cw / 2) / 0.62);
    cp.setZ(i, 0.2 * Math.sin((x + cw / 2) / 0.62 * Math.PI * 2 + ph[k % 60] * 0.15) + 0.05 * Math.sin(x * 7.3 + ph[(k + 7) % 60]) * (0.6 + 0.4 * y / chh)); }
  cg.computeVertexNormals();
  { const col = new Float32Array(cp.count * 3); for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i) + chh / 2, d = Math.hypot(x / 7.5, (y - 2.6) / 6.5), f = 0.38 + 0.62 * Math.exp(-d * d * 1.4); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f; }
    cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const velvet = new THREE.MeshPhysicalMaterial({ color: 0x6a0812, vertexColors: true, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0xc82434), sheenRoughness: 0.4, envMapIntensity: 1 });
  const curtain = new THREE.Mesh(cg, velvet); curtain.position.set(0, chh / 2 - 0.02, STG.Z0); curtain.receiveShadow = true; G.add(curtain); STG.curtain = curtain;
  // bambalina (cortina corta y ondulada arriba, delante del telón)
  { const vg = new THREE.PlaneGeometry(cw, 1.6, 300, 8), vp = vg.attributes.position;
    for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), y = vp.getY(i), sw = Math.cos((x / 2.2) * Math.PI) ; vp.setY(i, y - (0.35 + 0.35 * sw) * (0.5 - y / 1.6)); vp.setZ(i, 0.12 * Math.sin(x / 0.35 * Math.PI)); }
    vg.computeVertexNormals(); const val = new THREE.Mesh(vg, velvet); val.position.set(0, STG.H - 0.6, STG.Z0 + 0.9); G.add(val); }
  // embocadura dorada: dos columnas y el arco de arriba, con molduras
  const gold = GOLD_M(); STG.gold = gold;
  for (const sx of [-1, 1]) { const col = rbox(0.7, STG.H + 0.5, 0.6, gold, 0.06); col.position.set(sx * (STG.X + 0.35), (STG.H + 0.5) / 2, STG.Z1 - 0.5); G.add(col);
    for (let y = 0.4; y < STG.H; y += 1.1) { const ring = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.07, 0.7), gold); ring.position.set(sx * (STG.X + 0.35), y, STG.Z1 - 0.5); G.add(ring); } }
  const beam = rbox(2 * STG.X + 1.4, 0.9, 0.6, gold, 0.08); beam.position.set(0, STG.H + 0.3, STG.Z1 - 0.5); G.add(beam);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(2 * STG.X + 1.6, 0.08, 0.7), gold); beam2.position.set(0, STG.H - 0.17, STG.Z1 - 0.5); G.add(beam2);
  // guirnalda de lucecitas (catenaria) delante del telón y otra por la embocadura
  const bulbs = [], addString = (x0, x1, y, z, sag, n) => { for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(x0, x1, u); bulbs.push(_v(x, y - sag * 4 * u * (1 - u), z)); } };
  addString(-6.6, -0.2, 6.8, STG.Z0 + 1.2, 1.0, 34); addString(0.2, 6.6, 6.8, STG.Z0 + 1.2, 1.0, 34); addString(-6.4, 6.4, 7.9, STG.Z1 - 0.9, 0.5, 60);
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.28).multiplyScalar(2.2), toneMapped: false }), bulbs.length);
  const M4 = new THREE.Matrix4(); bulbs.forEach((p, i) => { M4.makeTranslation(p.x, p.y, p.z); bm.setMatrixAt(i, M4); }); bm.frustumCulled = false; G.add(bm); STG.bulbs = bm;
  { const pg = new THREE.BufferGeometry().setFromPoints(bulbs); const pm = new THREE.PointsMaterial({ map: starTex0(), color: new THREE.Color(1.0, 0.6, 0.25), size: 0.42, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; G.add(pts); STG.glow = pts; }
  // conos de luz de los focos (polvo en el aire): conos aditivos muy suaves
  const coneM = new THREE.ShaderMaterial({ uniforms: { k: { value: 1 }, col: { value: new THREE.Color(1.0, 0.78, 0.5) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float k; uniform vec3 col; varying vec2 vU; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float a = (1.0 - vU.y) * 0.9 + 0.1; gl_FragColor = vec4(col * 0.05 * k * e * a, 1.0); }' });
  STG.cones = []; for (const [x, z] of [[-3.2, -1.5], [0, -0.5], [3.2, -1.5]]) { const cg2 = new THREE.CylinderGeometry(0.08, 1.6, STG.H, 32, 1, true); cg2.translate(0, -STG.H / 2, 0);
    const c = new THREE.Mesh(cg2, coneM); c.position.set(x * 0.9, STG.H, z); c.rotation.x = 0.06; G.add(c); STG.cones.push(c); }
  STG.coneM = coneM;
  // los focos del teatro (fijos, además de las luces que siguen a lo que mira la cámara): frontal desde la sala, dos laterales ámbar y uno que
  // deja un charco de luz en el telón
  STG.spots = [];
  const spot = (x, y, z, tx, ty, tz, I, col, ang = 0.42) => { const l = new THREE.SpotLight(col, I, 0, ang, 0.75, 2); l.position.set(x, y, z); l.target.position.set(tx, ty, tz); G.add(l, l.target); l.userData.I = I; STG.spots.push(l); return l; };
  spot(0, 9.5, 10, 0, 0.6, -1.2, 900, 0xffdcae, 0.36); spot(-6.5, 8, 2.5, 0, 0.5, -1.5, 260, 0xffb070, 0.45); spot(6.5, 8, 2.5, 0, 0.5, -1.5, 260, 0xffb070, 0.45);
  spot(0, 9, -1.5, 0, 2.6, STG.Z0, 105, 0xff9a6a, 0.55);
  STG.env = darkEnv(['#ffb468', '#ff7a3a', '#ffe0b0'], 0.9); useEnv(G, STG.env, 1);
  STG.envMats = new Set(); G.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial) { m.userData.envBase = m.envMapIntensity; STG.envMats.add(m); } });
  return G; }
// k: intensidad de los conos de luz (0–1); L: intensidad de los focos del teatro (0–1, para oscurecer el escenario: transiciones por oscuridad).
// Con L baja también bajan los reflejos del entorno (del teatro y de la escena) y la luz «a mano» de los papelitos de la montaña; lo que se
// mira sigue iluminado por las luces que siguen a la cámara (lightRig). Llamar después de bgSet.
STG.amb = [];
function stageLook(k = 1, L = 1) { if (STG.coneM) STG.coneM.uniforms.k.value = k * L; for (const l of STG.spots || []) l.intensity = l.userData.I * L;
  const e = lerp(0.15, 1, L); for (const m of STG.envMats || []) m.envMapIntensity = m.userData.envBase * e;
  scene.environmentIntensity *= lerp(0.35, 1, L); const a = lerp(0.08, 1, L); for (const [u, c0] of STG.amb) u.value.copy(c0).multiplyScalar(a); }
// ---------------------------------------------------------------- «Lotería de Navidad»: EL BOMBO, SUS BOLAS, LA BOLA QUE SALE, EL MAR DE 100.000 BOLAS Y EL GORDO
// · El bombo (centro de la esfera en (0; 1,55; −1,6), radio 0,9): jaula de latón pulido (36 meridianos y 15 paralelos, como un globo terráqueo,
//   con una puertecita con bisagras) que gira sobre un eje horizontal (x) apoyado en dos caballetes en A de latón, sobre una peana de madera
//   oscura; volante de manivela a la derecha (x +). Dentro, bolas de boj (Ø 28 mm: 1,5 × las reales de 18,8 mm) hasta un tercio: al girar, el
//   montón se queda abajo, su superficie se inclina y las dos capas de arriba ruedan cuesta abajo hacia delante (alguna bola salta por encima).
//   Solo se dibujan las bolas que se pueden ver (la capa pegada a la jaula, por debajo de la superficie, y las dos capas de arriba); el resto del
//   montón es una pieza oscura que tapa los huecos.
// · La bola que sale (s.out): asoma por una boca fija delante y abajo del bombo, rueda por un canal corto (dos carriles de latón) y cae en una copa
//   dorada sobre su columna (bola quieta en (0; 1,0; −0,6)), con su número grabado (s.num) de cara a la cámara (+z).
// · El mar de 100.000 bolas (316 × 316, cada 2,2 cm, centrado en x 0, z −1): no son mallas sino UNA caja que «traza rayos» contra la cuadrícula de
//   esferas (exactas a cualquier distancia, con su sombreado, oclusión, bordes suaves y, lejos, su promedio para que no salgan aguas). Salen del
//   suelo en una ola que nace en la peana del bombo. Una (x 0,3, z 0,8) se vuelve de oro, brilla e ilumina a sus vecinas (s.gold); s.dim apaga
//   las demás (todo el mar en penumbra menos el charco de luz de la dorada).
// · La bola del Gordo (Ø 10 cm, oro pulido con «EL GORDO» grabado) sube desde el suelo con su pedestal de oro y cojín de terciopelo rojo (como un
//   montacargas de teatro) hasta (0; 1,1; −0,4), y brilla suave.
// Estado: bomboAt(t, s), s = { spin, flow, glow, out, num, drum, sea, gold, dim, gordo, gordoSpin } (ver la función). Unidades: metros.
// Encuadres probados: BMB_CAMS (abajo). Anclas para etiquetas (mundo): BMB.C (centro del bombo), BMB.REST (la bola en la copa),
// BMB.goldP (la bola de oro del mar), BMB.GORDO (la bola del Gordo arriba).
const BMB = { C: _v(0, 1.55, -1.6), R: 0.9, RB: 0.0141, FILL: -0.2, TILT: 0.44, K: 0.55, MOUTH: 28,
  REST: _v(0, 1.0, -0.6), GORDO: _v(0, 1.1, -0.4), GR: 0.05,
  SEA: { N: 316, G: 0.022, R: 0.0098, CX: 0, CZ: -1, GI: 171, GJ: 239 } };
BMB.goldP = _v(BMB.SEA.CX + (BMB.SEA.GI - (BMB.SEA.N - 1) / 2) * BMB.SEA.G, BMB.SEA.R, BMB.SEA.CZ + (BMB.SEA.GJ - (BMB.SEA.N - 1) / 2) * BMB.SEA.G);   // (0,297; 0,0098; 0,793)
// encuadres probados en el laboratorio: cam [px, py, pz, lx, ly, lz, fov] y luces rig [cx, cy, cz, tamaño, 'stage'|'close'] (30_story.js); dof si conviene
const BMB_CAMS = {
  drum: { cam: [0, 1.75, 4.6, 0, 1.45, -1.6, 38], rig: [0, 1.5, -1.6, 1.2, 'stage'] },                       // el bombo entero de frente (quieto o girando)
  drumTop: { cam: [0, 2.15, 4.4, 0, 1.4, -1.6, 38], rig: [0, 1.5, -1.6, 1.2, 'stage'] },                     // algo más alto: se ve la superficie del montón
  drumHigh: { cam: [1.1, 2.5, 2.0, 0, 1.35, -1.6, 40], rig: [0, 1.4, -1.6, 1.2, 'stage'] },                  // tres cuartos desde arriba: el montón rodando
  chute: { cam: [0.32, 1.12, -0.18, 0, 1.06, -0.66, 35], rig: [0, 1.05, -0.66, 0.2, 'close'] },              // la boca, los carriles y la copa (la bola bajando)
  cup: { cam: [0.04, 1.06, -0.1, 0, 1.0, -0.6, 35], rig: [0, 1.0, -0.6, 0.2, 'close'], dof: 1 },             // el número en la copa, a 0,5 m
  cupClose: { cam: [0.05, 1.05, -0.32, 0, 1.0, -0.6, 35], rig: [0, 1.0, -0.6, 0.2, 'close'], dof: 1 },       // más cerca (0,28 m)
  seaWave: { cam: [0, 4.2, 4.8, 0, 0, -0.6, 42], rig: [0, 0, -1, 3, 'stage'] },                             // la ola de bolas alrededor del bombo
  seaHigh: { cam: [0.3, 5.0, 4.5, 0.3, 0, 0.2, 40], rig: [0.3, 0, 0.2, 3, 'stage'] },                        // el mar entero desde 5 m (con gold 1 y dim ≈ 0,9)
  seaGold: { cam: [0.3, 2.6, 3.2, 0.3, 0, 0.79, 40], rig: [0.3, 0, 0.79, 1.5, 'stage'] },                    // más cerca de la dorada (dim ≈ 0,85)
  seaLow: { cam: [0.55, 0.75, 1.6, 0.3, 0.0, 0.79, 40], rig: [0.3, 0, 0.79, 0.6, 'stage'], dof: 0.6 },      // a ras de las bolas, la dorada en medio
  gordo: { cam: [0, 1.2, 0.25, 0, 1.1, -0.4, 35], rig: [0, 1.1, -0.4, 0.25, 'close'], dof: 1 },              // la bola del Gordo de cerca
  gordoRise: { cam: [0, 1.3, 1.1, 0, 0.75, -0.4, 40], rig: [0, 0.8, -0.4, 0.5, 'stage'] } };                // el pedestal subiendo desde el suelo
BMB.RC = BMB.R - 0.0065 - BMB.RB - 0.002;          // radio de los centros de las bolas pegadas a la jaula

// ---- luz «barata» solo en los materiales del bombo (no se añaden luces a la escena: no cambia su número ni se recompila nada). Una para la luz
// de dentro del bombo (s.glow) y otra para la bola del Gordo sobre su cojín. Posición en coordenadas de la CÁMARA (se pone en bomboAt).
function bmbLU() { return { bmbLP: { value: new THREE.Vector3() }, bmbLC: { value: new THREE.Color(0, 0, 0) }, bmbLR: { value: 1 } }; }
function bmbLit(m, U) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 bmbLP, bmbLC; uniform float bmbLR;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (bmbLC.r + bmbLC.g + bmbLC.b > 0.0) { vec3 L = bmbLP - geometryPosition; float d2 = dot(L, L), att = 1.0 / (1.0 + d2 / (bmbLR * bmbLR)); vec3 l = L * inversesqrt(max(d2, 1e-8));
        float nl = max(dot(geometryNormal, l), 0.0), nh = max(dot(geometryNormal, normalize(l + geometryViewDir)), 0.0);
        reflectedLight.directDiffuse += bmbLC * (att * nl) * BRDF_Lambert(material.diffuseColor);
        reflectedLight.directSpecular += bmbLC * (att * nl) * material.specularColor * (0.3 + 2.5 * pow(nh, 30.0)); }`); };
  const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + '|bmbLit'; return m; }

// ---- profundidad logarítmica por VÉRTICE (no en cada píxel): three.js la escribe en cada píxel (gl_FragDepth) y eso apaga la prueba de
// profundidad temprana, así que todo lo tapado se sombrea igual. En mallas de triángulos pequeños (las bolas) el error es despreciable y,
// dibujadas de cerca a lejos, lo que queda detrás se descarta antes de sombrearlo
function bmbVDepth(m) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n#ifdef USE_LOGDEPTHBUF\nuniform float logDepthBufFC;\n#endif')
      .replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n#ifdef USE_LOGDEPTHBUF\ngl_Position.z = (log2(max(1e-6, gl_Position.w + 1.0)) * logDepthBufFC - 1.0) * gl_Position.w;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <logdepthbuf_fragment>', ''); };
  const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + '|bmbVD'; return m; }
// ---- textura de una bola (equirrectangular: x = longitud, y = latitud; u = 0,25 mira a +z): boj crema con vetas finas y el número quemado a
// láser dos veces (delante y detrás), estrecho para que quepa. mode 'col' (color), 'bump' (el número hundido)
function bmbBallDraw(g, x0, y0, w, num, mode, seed) { const h = w / 2, R = rng(seed), k = w / 1024; g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.translate(x0, y0);
  if (mode === 'col') { g.fillStyle = '#e8d1a0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const yy = R() * h, a = 0.025 + R() * 0.06, f = 1 + Math.floor(R() * 3), ph = R() * 6.28;
      g.strokeStyle = R() > 0.45 ? `rgba(160,112,58,${a})` : `rgba(255,246,220,${a})`; g.lineWidth = (0.6 + R() * 1.8) * k; g.beginPath();
      for (let x = 0; x <= w; x += w / 96) { const y = yy + Math.sin(x / w * 6.2832 * f + ph) * h * 0.025; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(150,100,50,0.12)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(150,100,50,0.12)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  } else { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }
  const fs = Math.round(h * 0.27); g.font = `900 ${fs}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const u of [0.25, 0.75]) { g.save(); g.translate(u * w, h * 0.465); g.scale(0.6, 1);
    if (mode === 'col') { g.shadowColor = 'rgba(120,64,20,0.6)'; g.shadowBlur = fs * 0.09; g.fillStyle = '#4a2810'; } else { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = fs * 0.05; g.fillStyle = '#1c1c1c'; }
    g.fillText(num, 0, 0); g.restore(); }
  g.restore(); }
function bmbBallCanvas(num, w = 1024, mode = 'col', seed = 3) { const c = document.createElement('canvas'); c.width = w; c.height = w / 2; bmbBallDraw(c.getContext('2d'), 0, 0, w, num, mode, seed); return c; }
// atlas de 4 × 4 bolas con números distintos (las del bombo: cada una coge una casilla). Casilla c: columna c % 4, fila c / 4 empezando por abajo
function bmbAtlasCanvas(cw = 256) { const c = document.createElement('canvas'); c.width = cw * 4; c.height = cw * 2; const g = c.getContext('2d'), R = rng(77);
  for (let k = 0; k < 16; k++) bmbBallDraw(g, (k % 4) * cw, (3 - Math.floor(k / 4)) * cw / 2, cw, String(Math.floor(R() * 100000)).padStart(5, '0'), 'col', 5 + k); return c; }
function bmbAtlas(m) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float bmbCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (vMapUv + vec2(mod(bmbCell, 4.0), floor(bmbCell / 4.0 + 0.01))) * 0.25;'); };
  const k0 = m.customProgramCacheKey(); m.customProgramCacheKey = () => k0 + '|bmbAt'; return m; }
// «EL GORDO» grabado en la bola de oro (dos veces, con estrellas entre medias y dos filetes): 'col' (más oscuro dentro), 'rough', 'bump'
function bmbGordoCanvas(mode, w = 2048) { const h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const bg = { col: '#ffffff', rough: '#333333', bump: '#ffffff' }[mode], fg = { col: '#a77b3c', rough: '#7a7a7a', bump: '#3a3a3a' }[mode];
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.strokeStyle = fg;
  if (mode === 'bump') { g.shadowColor = fg; g.shadowBlur = 3; }
  const fs = Math.round(h * 0.2); g.font = `900 ${fs}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const u of [0.25, 0.75]) { g.save(); g.translate(u * w, h * 0.5); g.scale(0.74, 1); g.fillText('EL GORDO', 0, fs * 0.04); g.restore(); }
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); };
  for (const u of [0, 0.5, 1]) star(u * w, h * 0.5, fs * 0.3);
  g.lineWidth = h * 0.008; for (const y of [0.355, 0.645]) { g.beginPath(); g.moveTo(0, y * h); g.lineTo(w, y * h); g.stroke(); }
  return c; }
function bmbPillow(w, h, seg = 48) { const g = new THREE.SphereGeometry(1, seg, seg / 2 + 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), px = Math.sign(x) * Math.abs(x) ** 0.42, pz = Math.sign(z) * Math.abs(z) ** 0.42, e = Math.max(Math.abs(px), Math.abs(pz));
    p.setXYZ(i, px * w / 2, Math.sign(y) * Math.abs(y) ** 0.6 * (1 - 0.4 * e ** 4) * h / 2, pz * w / 2); }
  g.computeVertexNormals(); return g; }
function bmbCTex(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }
// color de una bola (multiplica la textura): un poco más clara u oscura, algo más amarilla o más rosada
function bmbTint(R, A, i) { const v = 0.84 + R() * 0.2, w = R() - 0.5; A[i * 3] = v * (1.0 + w * 0.06); A[i * 3 + 1] = v * (0.985 + w * 0.02); A[i * 3 + 2] = v * (0.95 - w * 0.1); }

// ---- el mar: una caja (de y = 0 a la altura de las bolas) cuyo sombreador traza el rayo de la cámara por la cuadrícula de celdas (2D, celda a celda)
// y prueba la esfera de cada celda; varias esferas casi tocadas se mezclan por cobertura (bordes suaves); el hueco entre bolas es suelo en sombra.
// Escribe la profundidad del punto tocado (para el desenfoque y para que la bola de oro, que es una malla, se vea bien).
const BMB_SEA_PARS = `uniform vec4 bmbGrid, bmbWave, bmbHole, bmbHole2, bmbGold; uniform vec2 bmbWaveR; uniform vec3 bmbGoldP; uniform float bmbR, bmbPxA, bmbDim;
varying vec3 vBmbW;
float bmbH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// cuánto ha salido la bola de la celda c (0 = bajo el suelo; 1 = apoyada; un poco más de 1 = da un saltito al salir)
float bmbUp(vec2 c){
  if (c.x < 0.0 || c.y < 0.0 || c.x >= bmbGrid.w || c.y >= bmbGrid.w) return 0.0;
  vec2 w = bmbGrid.xy + c * bmbGrid.z;
  if (w.x > bmbHole.x && w.x < bmbHole.y && w.y > bmbHole.z && w.y < bmbHole.w) return 0.0;
  if (length(w - bmbHole2.xy) < bmbHole2.z) return 0.0;
  if (bmbGold.w > 0.5 && all(equal(c, bmbGold.xy))) return 0.0;
  vec2 dq = max(abs(w - bmbWave.xy) - bmbWaveR, 0.0);
  float u = clamp((bmbWave.z - length(dq) - bmbH(c) * 0.16) / bmbWave.w, 0.0, 1.0);
  return 1.0 - pow(1.0 - u, 3.0) + 0.45 * sin(u * 3.14159) * (1.0 - u); }
vec3 bmbAlb(vec2 c){ float h1 = bmbH(c + 17.0), h2 = bmbH(c * 1.7 + 3.0) - 0.5; return vec3(0.70, 0.535, 0.30) * (0.74 + 0.34 * h1 * h1) * vec3(1.0 + h2 * 0.08, 0.985 + h2 * 0.03, 0.95 - h2 * 0.16); }`;
const BMB_SEA_TRACE = `
vec3 bmbN = vec3(0.0, 1.0, 0.0), bmbP = vBmbW; float bmbAO = 1.0, bmbDk = 1.0;
{ float fw = length(fwidth(vBmbW.xz)) / bmbGrid.z, kf = smoothstep(0.24, 0.7, fw);
  vec3 rd = normalize(vBmbW - cameraPosition), p0 = vBmbW; float t0 = length(vBmbW - cameraPosition), G0 = bmbGrid.z, R0 = bmbR;
  float tF = rd.y < -1e-5 ? -p0.y / rd.y : 10.0;
  vec2 q = (p0.xz - bmbGrid.xy) / G0 + 0.5, cell = floor(q), dir = rd.xz / G0, st = sign(dir), inv = 1.0 / max(abs(dir), vec2(1e-6));
  vec2 tM = vec2(dir.x >= 0.0 ? cell.x + 1.0 - q.x : q.x - cell.x, dir.y >= 0.0 ? cell.y + 1.0 - q.y : q.y - cell.y) * inv;
  vec3 aC = vec3(0.0), aN = vec3(0.0); float aA = 0.0, aO = 0.0; bool hit = false;
  for (int k = 0; k < 14; k++) {
    float up = bmbUp(cell);
    if (up > 0.002) {
      vec3 cc = vec3(bmbGrid.x + cell.x * G0, R0 * (2.0 * up - 1.0), bmbGrid.y + cell.y * G0), oc = p0 - cc;
      float b = dot(oc, rd), dd = max(dot(oc, oc) - b * b, 0.0), m = sqrt(dd) - R0, tc = max(-b, 0.0);
      float cov = clamp(0.5 - m / ((t0 + tc) * bmbPxA), 0.0, 1.0);
      if (cov > 0.0) { float th = m < 0.0 ? -b - sqrt(max(R0 * R0 - dd, 0.0)) : tc; vec3 hp = p0 + rd * max(th, 0.0);
        if (hp.y > 0.0) { vec3 nn = normalize(hp - cc); float w = (1.0 - aA) * cov;
          aC += w * bmbAlb(cell); aN += w * nn; aO += w * mix(0.18, 1.0, smoothstep(-0.6, 0.75, nn.y)) * mix(0.45, 1.0, clamp(hp.y / (1.4 * R0), 0.0, 1.0)); aA += w;
          if (!hit && aA > 0.5) { hit = true; bmbP = hp; }
          if (aA > 0.995) break; } } }
    float tn = min(tM.x, tM.y); if (tn > tF) break;
    if (tM.x < tM.y) { tM.x += inv.x; cell.x += st.x; } else { tM.y += inv.y; cell.y += st.y; } }
  vec3 fp = p0 + rd * tF; vec2 fc = floor((fp.xz - bmbGrid.xy) / G0 + 0.5);
  float pres = min(bmbUp(fc), min(min(bmbUp(fc + vec2(1.0, 0.0)), bmbUp(fc - vec2(1.0, 0.0))), min(bmbUp(fc + vec2(0.0, 1.0)), bmbUp(fc - vec2(0.0, 1.0)))));
  if (aA < 0.5 && pres < 0.9) discard;                                 // entre bolas que aún no han salido del todo (o sin bolas) se ve el suelo del escenario
  float rest = 1.0 - aA; aC += rest * vec3(0.014, 0.009, 0.006); aN += rest * vec3(0.0, 1.0, 0.0); aO += rest * 0.35;
  if (!hit) bmbP = fp + vec3(0.0, 0.0012, 0.0);
  // lejos, cada bola mide un par de píxeles: en vez de dibujarlas una a una (saldrían aguas) se usa su promedio
  aC = mix(aC, vec3(0.56, 0.43, 0.25) * 0.85, kf); aN = mix(aN, vec3(0.0, 1.0, 0.0), kf); aO = mix(aO, 0.62, kf);
  { vec2 gd = bmbP.xz - bmbGoldP.xz; bmbDk = mix(1.0, 0.03, pow(bmbDim, 0.8) * (1.0 - exp(-dot(gd, gd) / 0.06))); }   // «dim»: todo más oscuro menos alrededor de la dorada
  diffuseColor.rgb = aC; bmbN = normalize(aN); bmbAO = aO; roughnessFactor = mix(0.3, 0.9, rest * (1.0 - kf));
  #ifdef USE_LOGDEPTHBUF
  { vec4 hv = viewMatrix * vec4(bmbP, 1.0); gl_FragDepth = log2(1.0 - hv.z) * logDepthBufFC * 0.5; }
  #endif
}`;
const BMB_SEA_LIGHT = `
{ reflectedLight.indirectDiffuse *= bmbAO * bmbDk; reflectedLight.indirectSpecular *= bmbAO * bmbDk; reflectedLight.directDiffuse *= mix(0.28, 1.0, bmbAO) * bmbDk; reflectedLight.directSpecular *= bmbDk;
  vec3 L = bmbGoldP + vec3(0.0, 0.02, 0.0) - bmbP; float d2 = dot(L, L), att = bmbGold.z / (1.0 + d2 / 0.004), nl = max(dot(bmbN, L * inversesqrt(max(d2, 1e-8))), 0.0);
  reflectedLight.directDiffuse += vec3(1.0, 0.55, 0.16) * (att * (0.3 + 0.7 * nl)) * BRDF_Lambert(material.diffuseColor) * bmbAO; }`;
function bmbSeaMat() { const S0 = BMB.SEA, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0, envMapIntensity: 0.8 });
  const U = BMB.seaU = { bmbGrid: { value: new THREE.Vector4(S0.X0, S0.Z0, S0.G, S0.N) }, bmbR: { value: S0.R }, bmbWave: { value: new THREE.Vector4(0, -1.45, -1, 0.42) }, bmbWaveR: { value: new THREE.Vector2(1.35, 0.95) },
    bmbHole: { value: new THREE.Vector4(1, -1, 1, -1) }, bmbHole2: { value: new THREE.Vector4(0, 0, 0, 0) }, bmbGold: { value: new THREE.Vector4(S0.GI, S0.GJ, 0, 0) }, bmbGoldP: { value: new THREE.Vector3() }, bmbPxA: { value: 0.0004 }, bmbDim: { value: 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBmbW;').replace('#include <project_vertex>', '#include <project_vertex>\nvBmbW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + BMB_SEA_PARS).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + BMB_SEA_TRACE)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(bmbN, 0.0)).xyz);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + BMB_SEA_LIGHT); };
  m.customProgramCacheKey = () => 'bmbSea'; return m; }
// lo mismo en JS (para la bola de oro, que sale con la ola como las demás)
function bmbUpJS(i, j, front, W) { const S0 = BMB.SEA, x = S0.X0 + i * S0.G, z = S0.Z0 + j * S0.G, dx = Math.max(Math.abs(x) - 1.35, 0), dz = Math.max(Math.abs(z + 1.45) - 0.95, 0);
  const u = clamp((front - Math.hypot(dx, dz) - 0.08) / W); return 1 - Math.pow(1 - u, 3) + 0.45 * Math.sin(u * Math.PI) * (1 - u); }

// ---------------------------------------------------------------- construcción
function buildBombo(parent) { const G = new THREE.Group(); parent.add(G); BMB.G = G;
  const R0 = BMB.R, RB = BMB.RB, d = 2 * RB, RC = BMB.RC, Rr = rng(21);
  BMB.LU = bmbLU(); BMB.LG = bmbLU();
  const brass = bmbLit(new THREE.MeshStandardMaterial({ color: 0xd4a44c, metalness: 1, roughness: 0.2, envMapIntensity: 1.3 }), BMB.LU);
  const brassD = bmbLit(new THREE.MeshStandardMaterial({ color: 0xc0903f, metalness: 1, roughness: 0.3, envMapIntensity: 1.15 }), BMB.LU);   // algo más mate: soportes
  const wood = new THREE.MeshStandardMaterial({ map: M.wood.map, roughness: 0.3, metalness: 0, envMapIntensity: 1.1 }); BMB.mats = { brass, brassD, wood };   // nogal barnizado (sin capa de barniz aparte: es mucha superficie)
  // ---- todo el bombo (D: en el suelo bajo su centro; s.drum lo escala desde ahí)
  const D = new THREE.Group(); D.position.set(0, 0, BMB.C.z); G.add(D); BMB.D = D;
  // peana de madera oscura barnizada con zócalo de latón (x ±1,35; z de −2,4 a −0,5 en el mundo; arriba en y = 0,14)
  const slab = rbox(2.7, 1.9, 0.12, wood, 0.03); slab.rotation.x = -Math.PI / 2; slab.position.set(0, 0.08, 0.15); D.add(slab);
  const foot = rbox(2.76, 1.96, 0.024, brassD, 0.008); foot.rotation.x = -Math.PI / 2; foot.position.set(0, 0.012, 0.15); D.add(foot);
  // los dos caballetes en A con su travesaño y el cojinete del eje arriba
  const AX = 1.03, AY = BMB.C.y;
  for (const sx of [-1, 1]) { const x = sx * AX, top = _v(x, AY, 0);
    for (const sz of [-1, 1]) { D.add(bar(_v(x, 0.14, sz * 0.52), top, 0.026, brass, 20)); const fp = cyl(0.046, 0.052, 0.022, brassD, 28); fp.position.set(x, 0.151, sz * 0.52); D.add(fp); }
    D.add(bar(_v(x, 0.62, -0.345), _v(x, 0.62, 0.345), 0.014, brass, 12));
    const hb = cyl(0.074, 0.074, 0.1, brassD, 36); hb.rotation.z = Math.PI / 2; hb.position.copy(top); D.add(hb);
    for (const o of [-0.05, 0.05]) { const hc = cyl(0.082, 0.082, 0.014, brass, 36); hc.rotation.z = Math.PI / 2; hc.position.set(x + o, AY, 0); D.add(hc); } }
  // ---- la jaula que gira (eje x)
  const SP = new THREE.Group(); SP.position.y = BMB.C.y; D.add(SP); BMB.SP = SP;
  { const parts = [], rb = 0.0065;
    for (let k = 0; k < 36; k++) { const g = new THREE.TorusGeometry(R0, k % 9 === 0 ? 0.0095 : rb, 6, 64, 160 * D2); g.rotateZ(10 * D2); g.rotateX(k * 10 * D2); parts.push(g); }   // meridianos (de polo a polo, en el eje)
    for (let la = -70; la <= 70; la += 10) { const a = la * D2, g = new THREE.TorusGeometry(R0 * Math.cos(a), la === 0 ? 0.011 : rb, 6, Math.round(130 * Math.cos(a)) + 24); g.rotateY(Math.PI / 2); g.translate(R0 * Math.sin(a), 0, 0); parts.push(g); }
    for (const sx of [-1, 1]) { const a = 80 * D2, g = new THREE.TorusGeometry(R0 * Math.cos(a), 0.012, 8, 48); g.rotateY(Math.PI / 2); g.translate(sx * R0 * Math.sin(a), 0, 0); parts.push(g); }
    const cage = new THREE.Mesh(mergeGeometries(parts), brass); cage.castShadow = true; cage.receiveShadow = true; SP.add(cage); BMB.cage = cage; }
  // los polos: un cono de latón de la jaula al eje, y el eje
  for (const sx of [-1, 1]) { const hub = lathe([[0, 0], [0.158, 0], [0.15, 0.012], [0.09, 0.048], [0.052, 0.07], [0.046, 0.085], [0.052, 0.094], [0.04, 0.1], [0, 0.1]], 48, brass);
    hub.rotation.z = -sx * Math.PI / 2; hub.position.x = sx * 0.876; SP.add(hub); }
  for (const [x0, x1] of [[-1.13, -0.95], [0.95, 1.34]]) { const ax = cyl(0.03, 0.03, x1 - x0, brassD, 24); ax.rotation.z = Math.PI / 2; ax.position.x = (x0 + x1) / 2; SP.add(ax); }
  // la puertecita (delante con spin = 0): marco, rejilla, tres bisagras y el pomo. sp(a, f): a = ángulo desde el polo +x, f = meridiano (90 = +z)
  { const sp = (a, f, r) => _v(r * Math.cos(a * D2), r * Math.sin(a * D2) * Math.cos(f * D2), r * Math.sin(a * D2) * Math.sin(f * D2)), dr = R0 + 0.013;
    const arc = (a0, a1, f0, f1, r) => Array.from({ length: 9 }, (_, i) => sp(lerp(a0, a1, i / 8), lerp(f0, f1, i / 8), r));
    for (const [a0, a1, f0, f1] of [[79, 101, 79, 79], [79, 101, 101, 101], [79, 79, 79, 101], [101, 101, 79, 101]]) SP.add(tube(arc(a0, a1, f0, f1, dr), 0.0075, brass, 24, false, 8));
    for (const [a, f] of [[79, 79], [79, 101], [101, 79], [101, 101]]) { const c = sph(0.0095, brass, 12, 8); c.position.copy(sp(a, f, dr)); SP.add(c); }
    for (const a of [86.3, 93.7]) SP.add(tube(arc(a, a, 79, 101, dr - 0.002), 0.0042, brass, 20, false, 6));
    for (const f of [86.3, 93.7]) SP.add(tube(arc(79, 101, f, f, dr - 0.002), 0.0042, brass, 20, false, 6));
    for (const a of [81, 88.5, 96]) { const p = sp(a, 102.3, dr), q = sp(a + 3.5, 102.3, dr), k = cyl(0.0085, 0.0085, 0.03, brassD, 16); k.position.copy(p).lerp(q, 0.5); k.quaternion.setFromUnitVectors(_v(0, 1, 0), q.clone().sub(p).normalize()); SP.add(k); }
    const knob = sph(0.012, brassD, 16, 12); knob.position.copy(sp(90, 77, dr + 0.008)); SP.add(knob);
    const kb = bar(sp(90, 78.5, dr), sp(90, 77, dr + 0.008), 0.004, brassD, 8); SP.add(kb); }
  // ---- el volante de la manivela (gira con el bombo)
  const CR = new THREE.Group(); CR.position.set(1.22, BMB.C.y, 0); D.add(CR); BMB.CR = CR;
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.014, 10, 80), brass); rim.rotation.y = Math.PI / 2; rim.castShadow = true; CR.add(rim);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; CR.add(bar(_v(0, 0, 0), _v(0, Math.cos(a) * 0.25, Math.sin(a) * 0.25), 0.008, brass, 10)); }
    const hw = cyl(0.046, 0.046, 0.06, brassD, 28); hw.rotation.z = Math.PI / 2; CR.add(hw);
    const arm = cyl(0.008, 0.008, 0.09, brass, 12); arm.rotation.z = Math.PI / 2; arm.position.set(0.045, 0.25, 0); CR.add(arm);
    const grip = lathe([[0, 0], [0.016, 0.004], [0.019, 0.04], [0.015, 0.075], [0.017, 0.085], [0, 0.09]], 24, wood); grip.rotation.z = -Math.PI / 2; grip.position.set(0.088, 0.25, 0); CR.add(grip); }
  // ---- las bolas (SC: centro de la esfera, no gira; PF: el «marco del montón», que se inclina al girar)
  const SC = new THREE.Group(); SC.position.y = BMB.C.y; D.add(SC); BMB.SC = SC;
  const PF = new THREE.Group(); SC.add(PF); BMB.PF = PF;
  const bt = bmbCTex(bmbAtlasCanvas()); bt.anisotropy = 1;                     // (bolas pequeñas: el filtrado anisótropo solo cuesta)
  // (Phong y no PBR: hay miles de píxeles de bolas y el escenario tiene siete luces; el boj es casi mate y de lejos no se nota)
  BMB.ballM = bmbAtlas(bmbVDepth(bmbLit(new THREE.MeshPhongMaterial({ map: bt, specular: 0x3a3428, shininess: 34, emissive: 0x2a1f12, emissiveMap: bt }), BMB.LU)));
  // capa pegada a la jaula: puntos de Fibonacci en la esfera (casi hexagonal) con algo de desorden; van con la jaula
  const NW = Math.round(4 * Math.PI * RC * RC / (0.866 * (1.04 * d) ** 2)), WP = BMB.WP = new Float32Array(NW * 3), WQ = BMB.WQ = new Float32Array(NW * 4), WC = BMB.WC = new Float32Array(NW * 3), WN = BMB.WN = new Uint8Array(NW);
  for (let i = 0; i < NW; i++) { const y = 1 - 2 * (i + 0.5) / NW, r = Math.sqrt(1 - y * y), th = i * 2.399963229728653, j = 0.25 * d / RC;
    _p.set(r * Math.cos(th) + (Rr() - 0.5) * j, y + (Rr() - 0.5) * j, r * Math.sin(th) + (Rr() - 0.5) * j).normalize().multiplyScalar(RC - Rr() * 0.12 * d);
    WP[i * 3] = _p.x; WP[i * 3 + 1] = _p.y; WP[i * 3 + 2] = _p.z; WN[i] = Math.floor(Rr() * 16); _q.setFromEuler(_e.set(Rr() * 6.28, Rr() * 6.28, Rr() * 6.28)); WQ.set([_q.x, _q.y, _q.z, _q.w], i * 4); bmbTint(Rr, WC, i); }
  // las dos capas de arriba: filas a lo largo de z (cuesta abajo), cada una con su velocidad; dan la vuelta (salen por delante y entran por detrás)
  const SU = []; for (const L of [0, 1]) { const y = BMB.FILL - L * 0.8 * d, a = Math.sqrt(RC * RC - y * y) - 0.4 * d, dx = 0.93 * d;
    for (let x = -a + 0.5 * dx + L * 0.47 * dx; x < a; x += dx) { const H = Math.sqrt(Math.max(0, a * a - x * x)); if (H < d) continue; const n = Math.floor(2 * H / (1.04 * d)), sp = (L ? 0.55 : 1) * (0.82 + Rr() * 0.36), off = Rr();
      for (let i = 0; i < n; i++) SU.push([x, y, H, (i + off) / n, sp, Rr(), Rr(), L]); } }
  const NS = SU.length, SQ = BMB.SQ = new Float32Array(NS * 4), SCc = BMB.SCc = new Float32Array(NS * 3), SN = BMB.SN = new Uint8Array(NS); BMB.SU = SU;
  for (let i = 0; i < NS; i++) { _q.setFromEuler(_e.set(Rr() * 6.28, Rr() * 6.28, Rr() * 6.28)); SQ.set([_q.x, _q.y, _q.z, _q.w], i * 4); bmbTint(Rr, SCc, i); SN[i] = Math.floor(Rr() * 16); }
  const NB = NW + NS; BMB.ballG = [new THREE.SphereGeometry(RB, 8, 6), new THREE.SphereGeometry(RB, 18, 13)]; BMB.balls = new THREE.InstancedMesh(BMB.ballG[0], BMB.ballM, NB);
  BMB.tmp = { P: new Float32Array(NB * 3), Q: new Float32Array(NB * 4), S: new Float32Array(NB), C: new Float32Array(NB * 3), K: new Float32Array(NB), N: new Float32Array(NB), I: new Uint32Array(NB) };
  BMB.cellA = new THREE.InstancedBufferAttribute(new Float32Array(NB), 1); BMB.cellA.setUsage(THREE.DynamicDrawUsage); for (const g of BMB.ballG) g.setAttribute('bmbCell', BMB.cellA);
  BMB.balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage); BMB.balls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3); BMB.balls.instanceColor.setUsage(THREE.DynamicDrawUsage);
  BMB.balls.castShadow = false; BMB.balls.receiveShadow = false; BMB.balls.frustumCulled = false; SC.add(BMB.balls);   // (la sombra de las varillas sobre ellas no se notaba)
  // el resto del montón: un casquete oscuro detrás de la capa de la jaula, con tapa bajo las dos capas de arriba
  { const rp = RC - 0.75 * d, yc = BMB.FILL - 1.45 * d, a0 = Math.asin(yc / rp), prof = [[0, -rp]];
    for (let k = 1; k <= 24; k++) { const a = lerp(-Math.PI / 2, a0, k / 24); prof.push([rp * Math.cos(a), rp * Math.sin(a)]); } prof.push([0, yc]);
    const px = lathe(prof, 64, bmbVDepth(bmbLit(new THREE.MeshStandardMaterial({ color: 0x4a3722, roughness: 0.85 }), BMB.LU))); px.castShadow = false; px.renderOrder = 1; PF.add(px); BMB.proxy = px; }   // (después de las bolas: lo tapado ni se sombrea)
  BMB.glowS = glowSprite(0xffb050, 1.5, 0); BMB.glowS.position.y = BMB.FILL * 0.6; SC.add(BMB.glowS); BMB.glowS.visible = false;
  // ---- la boca, el canal y la copa (fijos). Dirección de la boca: 28° por debajo de la horizontal, hacia delante
  const dm = _v(0, -Math.sin(BMB.MOUTH * D2), Math.cos(BMB.MOUTH * D2)), CC = _v(0, BMB.C.y, 0);
  const P0 = CC.clone().addScaledVector(dm, 0.78), P1 = CC.clone().addScaledVector(dm, 0.952), REST = _v(0, BMB.REST.y, BMB.REST.z - BMB.C.z), E = _v(0, REST.y + 0.014, REST.z - 0.024);
  BMB.path = { P0, P1, E, REST };
  { const dc = E.clone().sub(P1), L = dc.length(); dc.normalize(); const nu = _v(0, dc.z, -dc.y), rw = 0.0095, rd = Math.sqrt((RB + 0.0028) ** 2 - rw * rw);
    // el canal: dos carriles de latón (la bola rueda apoyada en los dos) con tres traviesas en U por debajo
    const A0 = P1.clone().addScaledVector(dc, -0.02).addScaledVector(nu, -rd), A1 = E.clone().addScaledVector(dc, 0.012).addScaledVector(nu, -rd);
    for (const sx of [-1, 1]) { const o = _v(sx * rw, 0, 0); D.add(bar(A0.clone().add(o), A1.clone().add(o), 0.0028, brass, 12)); const cap = sph(0.0034, brass, 10, 8); cap.position.copy(A1).add(o); D.add(cap); }
    for (const k of [0.15, 0.55, 0.92]) { const c = A0.clone().lerp(A1, k), u = new THREE.Mesh(new THREE.TorusGeometry(rw, 0.0022, 6, 20, Math.PI), brassD);
      u.matrix.makeBasis(_v(1, 0, 0), nu.clone().negate(), dc.clone().negate()).setPosition(c); u.matrixAutoUpdate = false; u.castShadow = true; D.add(u); }
    // la boca: un collar con su embudo, fijo, justo fuera de la jaula (de ahí salen los carriles)
    const mo = lathe([[0.024, -0.016], [0.028, -0.01], [0.028, 0.004], [0.0235, 0.01], [0.0195, 0.01], [0.0195, -0.016], [0.024, -0.016]], 40, brassD);
    mo.quaternion.setFromUnitVectors(_v(0, 1, 0), dc); mo.position.copy(P1).addScaledVector(dc, -0.012); D.add(mo);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.0045, 10, 40), brass); rg.quaternion.setFromUnitVectors(_v(0, 0, 1), dc); rg.position.copy(P1).addScaledVector(dc, -0.026); rg.castShadow = true; D.add(rg);
    // soporte de la boca (varilla hasta la peana)
    const sb = bar(_v(0, 0.14, P1.z - 0.004), P1.clone().addScaledVector(nu, -0.028), 0.0055, brassD, 10); D.add(sb); }
  // la copa (como una huevera dorada) sobre su columna; la bola queda con el número entero a la vista
  { const yc = REST.y + (0.024 - RB), bowl = [], prof = [[0, 0.14], [0.05, 0.14], [0.05, 0.152], [0.036, 0.166], [0.022, 0.186], [0.017, 0.21], [0.015, 0.84], [0.02, 0.862], [0.015, 0.88], [0.012, 0.9], [0.018, 0.912], [0.016, 0.924]];
    const cup = [[0.016, 0.924], [0.008, 0.931], [0.0065, 0.95], [0.0115, 0.955], [0.007, 0.962], [0.011, 0.97], [0.0158, 0.978], [0.0188, 0.986], [0.0197, 0.9915], [0.0178, 0.9938]];
    for (let k = 0; k <= 12; k++) { const a = lerp(40, 0, k / 12) * D2; bowl.push([0.024 * Math.sin(a), yc - 0.024 * Math.cos(a)]); }
    const col = lathe(prof.concat([[0, 0.924]]), 40, brass); col.position.set(0, 0, REST.z); D.add(col);
    const cp = lathe(cup.concat(bowl), 64, brass); cp.position.set(0, 0, REST.z); D.add(cp); BMB.cupM = cp; }
  // la bola que sale (con su número grabado; se redibuja si cambia s.num)
  BMB.num = '07421'; BMB.outTex = bmbCTex(bmbBallCanvas(BMB.num, 1024, 'col', 7)); BMB.outBump = bmbCTex(bmbBallCanvas(BMB.num, 1024, 'bump', 7), false);
  BMB.outM = new THREE.MeshPhysicalMaterial({ map: BMB.outTex, bumpMap: BMB.outBump, bumpScale: 2, roughness: 0.42, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.35, envMapIntensity: 0.8 });
  BMB.out = new THREE.Mesh(new THREE.SphereGeometry(RB, 64, 48), BMB.outM); BMB.out.castShadow = true; BMB.out.receiveShadow = true; BMB.out.visible = false; D.add(BMB.out);
  // ---- el mar de 100.000 bolas (una caja) y la bola de oro (una malla)
  const S0 = BMB.SEA; S0.X0 = S0.CX - (S0.N - 1) / 2 * S0.G; S0.Z0 = S0.CZ - (S0.N - 1) / 2 * S0.G;
  { const bx = new THREE.BoxGeometry(S0.N * S0.G, 2.3 * S0.R, S0.N * S0.G); bx.translate(S0.CX, 1.15 * S0.R, S0.CZ);
    BMB.sea = new THREE.Mesh(bx, bmbSeaMat()); BMB.sea.receiveShadow = true; BMB.sea.castShadow = false; BMB.sea.frustumCulled = false; BMB.sea.visible = false; G.add(BMB.sea); }
  BMB.cBox = new THREE.Color(0xe2cb9c); BMB.cGold = new THREE.Color(0xffc75a);
  BMB.goldM = new THREE.MeshPhysicalMaterial({ color: BMB.cBox.clone(), roughness: 0.45, metalness: 0, emissive: 0xff7c08, emissiveIntensity: 0, clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: 1.4 });
  BMB.gold = new THREE.Mesh(new THREE.SphereGeometry(S0.R, 48, 32), BMB.goldM); BMB.gold.castShadow = true; BMB.gold.visible = false; G.add(BMB.gold);
  BMB.goldS = glowSprite(0xffa832, 0.3, 0); BMB.goldS.material.depthTest = false; BMB.goldS.renderOrder = 30; G.add(BMB.goldS); BMB.goldS.visible = false;
  // ---- el Gordo: pedestal de oro, cojín de terciopelo rojo con borlas y la bola (GG en el suelo; sube desde y = −1,25)
  const GG = new THREE.Group(); GG.position.set(BMB.GORDO.x, 0, BMB.GORDO.z); G.add(GG); BMB.GG = GG; GG.visible = false;
  { const gm = bmbLit(new THREE.MeshStandardMaterial({ color: 0xd6a548, metalness: 1, roughness: 0.18, envMapIntensity: 1.35 }), BMB.LG);
    const ped = lathe([[0, 0], [0.1, 0], [0.1, 0.022], [0.088, 0.034], [0.066, 0.052], [0.05, 0.075], [0.04, 0.11], [0.035, 0.85], [0.042, 0.866], [0.036, 0.882], [0.04, 0.925], [0.06, 0.968], [0.072, 0.988], [0.072, 1.0], [0, 1.0]], 64, gm); GG.add(ped);
    for (const y of [0.11, 0.85]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < 0.5 ? 0.042 : 0.037, 0.0045, 8, 40), gm); r.rotation.x = Math.PI / 2; r.position.y = y + 0.006; GG.add(r); }
    const vel = bmbLit(new THREE.MeshPhysicalMaterial({ color: 0x3a030a, roughness: 0.9, sheen: 0.55, sheenColor: new THREE.Color(0xb0122a), sheenRoughness: 0.34, envMapIntensity: 0.3 }), BMB.LG);
    const cu = new THREE.Mesh(bmbPillow(0.136, 0.05), vel); cu.position.y = 1.03; cu.castShadow = true; cu.receiveShadow = true; GG.add(cu);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const b = sph(0.0065, gm, 12, 8); b.position.set(x * 0.059, 1.012, z * 0.059); GG.add(b);
      const ts = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.032, 12), gm); ts.position.set(x * 0.061, 0.992, z * 0.061); ts.castShadow = true; GG.add(ts); }
    BMB.gordoTex = { col: bmbCTex(bmbGordoCanvas('col')), rough: bmbCTex(bmbGordoCanvas('rough'), false), bump: bmbCTex(bmbGordoCanvas('bump'), false) };
    BMB.gordoM = new THREE.MeshPhysicalMaterial({ color: 0xffcf73, metalness: 1, roughness: 1, map: BMB.gordoTex.col, roughnessMap: BMB.gordoTex.rough, bumpMap: BMB.gordoTex.bump, bumpScale: 3,
      emissive: 0xff9a30, emissiveMap: BMB.gordoTex.col, emissiveIntensity: 0, envMapIntensity: 1.5 });
    BMB.gordo = new THREE.Mesh(new THREE.SphereGeometry(BMB.GR, 96, 64), BMB.gordoM); BMB.gordo.position.y = BMB.GORDO.y; BMB.gordo.castShadow = true; BMB.gordo.receiveShadow = true; GG.add(BMB.gordo);
    BMB.gordoS = glowSprite(0xffb347, 0.22, 0); BMB.gordoS.position.y = BMB.GORDO.y; GG.add(BMB.gordoS); }
  return G; }

// ---------------------------------------------------------------- estado
const _bmbQ = new THREE.Quaternion(), _bmbQ2 = new THREE.Quaternion(), _bmbQ3 = new THREE.Quaternion(), _bmbM = new THREE.Matrix4(), _bmbP = new THREE.Vector3(), _bmbS = new THREE.Vector3(), _bmbX = new THREE.Vector3(1, 0, 0);
// las bolas de dentro: las de la jaula giran con ella (solo las que quedan bajo la superficie del montón) y las dos capas de arriba ruedan.
// Para que cueste poco (SwiftShader): solo las que pueden verse (de la jaula, las de la cara que mira a la cámara; las de arriba, si la cámara
// está por encima de la superficie) y ordenadas de cerca a lejos (así la prueba de profundidad descarta pronto lo que queda tapado)
const _bmbCL = new THREE.Vector3(), _bmbFr = new THREE.Frustum(), _bmbPV = new THREE.Matrix4();
function bmbBalls(spin, flow, tilt) { const B = BMB.balls, A = B.instanceMatrix.array, CA = B.instanceColor.array, RB = BMB.RB, d = 2 * RB, cut = BMB.FILL - 0.45 * d;
  const cs = Math.cos(spin), sn = Math.sin(spin), c2 = Math.cos(spin - tilt), s2 = Math.sin(spin - tilt), WP = BMB.WP, WQ = BMB.WQ, WC = BMB.WC, NW = WP.length / 3;
  const T = BMB.tmp, P = T.P, Q = T.Q, Sc = T.S, Cc = T.C, Kd = T.K, Nc = T.N, CE = BMB.cellA.array; let n = 0;
  BMB.SC.updateWorldMatrix(true, false); _bmbCL.copy(cam.position); BMB.SC.worldToLocal(_bmbCL); const cx = _bmbCL.x, cy = _bmbCL.y, cz = _bmbCL.z;
  _bmbPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(BMB.SC.matrixWorld); _bmbFr.setFromProjectionMatrix(_bmbPV); const PL = _bmbFr.planes;
  const put = (px, py, pz, q, sc, C, ci, cell) => { for (let k = 0; k < 6; k++) { const pl = PL[k]; if (pl.normal.x * px + pl.normal.y * py + pl.normal.z * pz + pl.constant < -RB) return; }   // fuera del cuadro
    P[n * 3] = px; P[n * 3 + 1] = py; P[n * 3 + 2] = pz; Q[n * 4] = q.x; Q[n * 4 + 1] = q.y; Q[n * 4 + 2] = q.z; Q[n * 4 + 3] = q.w; Sc[n] = sc;
    Cc[n * 3] = C[ci * 3]; Cc[n * 3 + 1] = C[ci * 3 + 1]; Cc[n * 3 + 2] = C[ci * 3 + 2]; Kd[n] = (px - cx) ** 2 + (py - cy) ** 2 + (pz - cz) ** 2; Nc[n] = cell; n++; };
  _bmbQ.setFromAxisAngle(_bmbX, spin);
  for (let i = 0; i < NW; i++) { const x = WP[i * 3], y = WP[i * 3 + 1], z = WP[i * 3 + 2], yp = y * c2 - z * s2; if (yp > cut) continue;
    const py = y * cs - z * sn, pz = y * sn + z * cs, vx = cx - x, vy = cy - py, vz = cz - pz;
    if (x * vx + py * vy + pz * vz < -0.08 * BMB.RC * Math.sqrt(vx * vx + vy * vy + vz * vz)) continue;              // de espaldas a la cámara: tapada por el montón
    const k = clamp((cut - yp) / (0.8 * d)); _bmbQ2.set(WQ[i * 4], WQ[i * 4 + 1], WQ[i * 4 + 2], WQ[i * 4 + 3]).premultiply(_bmbQ); put(x, py, pz, _bmbQ2, 0.6 + 0.4 * k, WC, i, BMB.WN[i]); }
  const SU = BMB.SU, SQ = BMB.SQ, SCc = BMB.SCc, ct = Math.cos(tilt), st = Math.sin(tilt), K = BMB.K; _bmbQ3.setFromAxisAngle(_bmbX, tilt);
  if (cy * ct + cz * st > BMB.FILL + 0.02) for (let i = 0; i < SU.length; i++) { const b = SU[i], x0 = b[0], y0 = b[1], H = b[2], sp = b[4], r1 = b[5], r2 = b[6], trav = spin * K * sp;
    let u = (b[3] + trav / (2 * H)) % 1; if (u < 0) u += 1;
    const zz = -H + 2 * H * u, ke = clamp(Math.min(u, 1 - u) * 2 * H / d / 1.4);            // en los extremos de la fila se hunde (sale y entra bajo las demás)
    const r3 = (r1 * 7919 + r2 * 104729) % 1; let y = y0 - (1 - ke) * 0.9 * d + (r3 - 0.5) * 0.3 * d;   // (algo de desorden: no quedan en filas perfectas)
    if (!b[7]) { y += flow * 0.2 * d * Math.abs(Math.sin(trav / d * 0.9 + r1 * 40));            // la capa de arriba bota al rodar
      if (r1 < 0.014) { let v = (trav / (2 * H) * 1.7 + r2) % 1; if (v < 0) v += 1; y += flow * (0.05 + r2 * 0.1) * 4 * v * (1 - v); } }   // y unas pocas saltan por encima
    const xx = x0 + (r3 - 0.5) * 0.12 * d + flow * (r2 - 0.5) * 0.14 * d * Math.sin(trav / d * 0.7 + r1 * 9);
    _bmbQ2.set(SQ[i * 4], SQ[i * 4 + 1], SQ[i * 4 + 2], SQ[i * 4 + 3]).premultiply(_bmbQ.setFromAxisAngle(_bmbX, -trav / RB)).premultiply(_bmbQ3);
    put(xx, y * ct - zz * st, y * st + zz * ct, _bmbQ2, 0.55 + 0.45 * ke, SCc, i, BMB.SN[i]); }
  const I = T.I.subarray(0, n); for (let i = 0; i < n; i++) I[i] = i; I.sort((a, b) => Kd[a] - Kd[b]);
  B.geometry = BMB.ballG[n && Math.sqrt(Kd[I[0]]) * BMB.D.scale.x < 1.1 ? 1 : 0];             // de cerca, bolas más redondas (hay pocas en el cuadro)
  for (let j = 0; j < n; j++) { const i = I[j]; _bmbP.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); _bmbQ2.set(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]);
    _bmbM.compose(_bmbP, _bmbQ2, _bmbS.setScalar(Sc[i])); _bmbM.toArray(A, j * 16); CA[j * 3] = Cc[i * 3]; CA[j * 3 + 1] = Cc[i * 3 + 1]; CA[j * 3 + 2] = Cc[i * 3 + 2]; CE[j] = Nc[i]; }
  B.count = n; for (const [at, k] of [[B.instanceMatrix, 16], [B.instanceColor, 3], [BMB.cellA, 1]]) { at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, n) * k); at.needsUpdate = true; } }   // (solo se sube lo usado)
// la bola que sale: de dentro del montón a la boca (0–0,15), canal abajo acelerando (0,15–0,48), cae en la copa (0,48–0,58), se mece y se para
// (0,58–0,9). Rueda sobre el eje x y acaba con el número de frente (+z).
function bmbOut(u, num) { const O = BMB.out; O.visible = u > 0.001; if (!O.visible) return;
  if (num !== BMB.num) { BMB.num = num; const a = bmbBallCanvas(num, 1024, 'col', 7), b = bmbBallCanvas(num, 1024, 'bump', 7);
    BMB.outTex.image = a; BMB.outTex.needsUpdate = true; BMB.outBump.image = b; BMB.outBump.needsUpdate = true; }
  const { P0, P1, E, REST } = BMB.path, RB = BMB.RB, L01 = P0.distanceTo(P1), L12 = P1.distanceTo(E), L23 = E.distanceTo(REST), Ltot = L01 + L12 + L23; let s;
  if (u < 0.15) { const k = eio(u / 0.15); O.position.lerpVectors(P0, P1, k); s = k * L01; }
  else if (u < 0.48) { const k = (u - 0.15) / 0.33, kk = k * k; O.position.lerpVectors(P1, E, kk); s = L01 + kk * L12; }
  else if (u < 0.58) { const k = (u - 0.48) / 0.1; O.position.set(0, lerp(E.y, REST.y, k * k), lerp(E.z, REST.z + 0.004, k)); s = L01 + L12 + k * (L23 + 0.004); }
  else { const k = clamp((u - 0.58) / 0.32), dz = 0.004 * Math.exp(-3.2 * k) * Math.cos(k * Math.PI * 5.5) * (1 - k); O.position.set(0, REST.y + dz * dz / (2 * (0.024 - RB)), REST.z + dz); s = Ltot + dz; }
  O.rotation.set(-(s - Ltot) / RB, 0, 0); }
// s (todo opcional; bomboAt(t, {}) = el bombo quieto):
//   spin  rad   giro del bombo (eje x; con spin > 0 la cara de delante baja y el montón rueda hacia delante). 0
//   flow  0–1   cuánto se inclina y rueda el montón (≈ 25° y botes). Por defecto min(1, |spin| / 0,8): bájalo a 0 cuando el bombo se pare
//   glow  0–1   luz cálida dentro del bombo. 0
//   out   0–1   la bola que sale: 0 dentro · 0,15 en la boca · 0,48 al final de los carriles · 0,58 en la copa · 0,9 quieta. 0
//   num   texto su número ('07421'; un número se rellena con ceros a 5 cifras)
//   drum  0–1   el bombo entero (peana, canal y copa incluidos) escala desde el suelo bajo su centro. 1
//   sea   0–1   el mar de 100.000 bolas sale del suelo en una ola desde la peana (a 1, completo). 0
//   gold  0–1   la bola de oro del mar (x 0,297, z 0,793): se vuelve de oro, brilla e ilumina a sus vecinas. 0
//   dim   0–1   el resto del mar en penumbra (menos el charco de luz de la dorada). 0
//   gordo 0–1   sube la bola del Gordo con su pedestal desde el suelo (llega a 0,7; brilla de 0,45 a 1). 0
//   gordoSpin rad  giro de la bola del Gordo (eje y; 0 = «EL GORDO» de cara a +z)
function bomboAt(t, s) {
  const spin = s.spin ?? 0, flow = clamp(s.flow ?? Math.min(1, Math.abs(spin) / 0.8)), glow = clamp(s.glow ?? 0), out = clamp(s.out ?? 0),
    num = typeof s.num === 'number' ? String(Math.round(s.num)).padStart(5, '0') : String(s.num ?? '07421'),
    drum = clamp(s.drum ?? 1), sea = clamp(s.sea ?? 0), gold = clamp(s.gold ?? 0), gordo = clamp(s.gordo ?? 0);
  const dk = drum >= 0.999 ? 1 : eio(drum); BMB.D.visible = dk > 0.002;
  if (BMB.D.visible) { BMB.D.scale.setScalar(Math.max(1e-3, dk)); BMB.SP.rotation.x = spin; BMB.CR.rotation.x = spin;
    const tilt = BMB.TILT * eio(flow) * (spin < 0 ? -1 : 1); BMB.PF.rotation.x = tilt; bmbBalls(spin, flow, tilt); bmbOut(out, num);
    BMB.SC.updateWorldMatrix(true, false); _bmbP.setFromMatrixPosition(BMB.SC.matrixWorld);
    BMB.LU.bmbLP.value.copy(_bmbP).applyMatrix4(cam.matrixWorldInverse); BMB.LU.bmbLC.value.setRGB(1.0, 0.6, 0.26).multiplyScalar(4.5 * glow); BMB.LU.bmbLR.value = 0.6 * dk;
    BMB.glowS.visible = glow > 0.01; BMB.glowS.material.opacity = 0.32 * glow; }
  // ---- el mar
  BMB.sea.visible = sea > 0.001; const S0 = BMB.SEA, U = BMB.seaU;
  if (BMB.sea.visible) { const W = U.bmbWave.value.w, front = lerp(-0.2, 3.75 + 0.16 + W + 0.05, sea); U.bmbWave.value.z = front;
    if (BMB.D.visible) U.bmbHole.value.set(-1.37 * dk, 1.37 * dk, BMB.C.z - 0.82 * dk, BMB.C.z + 1.12 * dk); else U.bmbHole.value.set(1, -1, 1, -1);
    U.bmbHole2.value.set(BMB.GORDO.x, BMB.GORDO.z, gordo > 0.001 ? 0.105 : 0, 0); U.bmbDim.value = clamp(s.dim ?? 0); U.bmbPxA.value = 2 * Math.tan(cam.fov * D2 / 2) / (H * PR);
    const up = bmbUpJS(S0.GI, S0.GJ, front, W), gk = eio(gold); BMB.gold.visible = gold > 0.001 && up > 0.002;
    U.bmbGold.value.set(S0.GI, S0.GJ, 22 * gk * gk, BMB.gold.visible ? 1 : 0);
    if (BMB.gold.visible) { const lift = 0.003 * gk; BMB.gold.position.set(BMB.goldP.x, S0.R * (2 * up - 1) + lift, BMB.goldP.z); BMB.gold.rotation.y = t * 0.8;
      BMB.goldM.color.copy(BMB.cBox).lerp(BMB.cGold, gk); BMB.goldM.metalness = gk; BMB.goldM.roughness = lerp(0.45, 0.16, gk); BMB.goldM.emissiveIntensity = gk * gk * (4 + 0.4 * Math.sin(t * 5));
      U.bmbGoldP.value.copy(BMB.gold.position); BMB.goldS.visible = gk > 0.02; BMB.goldS.position.copy(BMB.gold.position); BMB.goldS.material.opacity = 0.7 * gk; BMB.goldS.scale.setScalar(0.12 + 0.16 * gk); } else BMB.goldS.visible = false; }
  else { BMB.gold.visible = false; BMB.goldS.visible = false; }
  // ---- el Gordo
  BMB.GG.visible = gordo > 0.001;
  if (BMB.GG.visible) { const r = eo(clamp(gordo / 0.7)), gl = eio(clamp((gordo - 0.45) / 0.55)); BMB.GG.position.y = -1.25 * (1 - r);
    BMB.gordo.rotation.set(0, (s.gordoSpin ?? 0) + (1 - r) * 2.4, 0); BMB.gordoM.emissiveIntensity = gl * (0.32 + 0.05 * Math.sin(t * 3));
    BMB.gordoS.material.opacity = 0.3 * gl; BMB.gordoS.visible = gl > 0.01; BMB.gordoS.scale.setScalar(0.2 + 0.04 * gl);
    BMB.GG.updateWorldMatrix(true, false); _bmbP.set(0, BMB.GORDO.y, 0).applyMatrix4(BMB.GG.matrixWorld);
    BMB.LG.bmbLP.value.copy(_bmbP).applyMatrix4(cam.matrixWorldInverse); BMB.LG.bmbLC.value.setRGB(1.0, 0.62, 0.25).multiplyScalar(0.25 * gl); BMB.LG.bmbLR.value = 0.08; }
}
// ---------------------------------------------------------------- «Lotería de Navidad»: EL DÉCIMO (y todo lo que está hecho de décimos)
// Diseño PROPIO (ni el logotipo ni el décimo de Loterías): papel crema con guilloches marrón-oro, el número muy grande, «SORTEO EXTRAORDINARIO DE
// NAVIDAD», la fecha, «20 EUROS», una ilustración navideña en línea de oro (estrella, ramas de pino, bolas, lazo) y el borde izquierdo dentado
// (arrancado por la perforación). Medida real 15 × 7,5 cm; papel fino algo curvado, con su reverso. Todo se pone en ticketsAt(t, s):
//   · s.hero: el protagonista (se mueve, se curva y se deshace desde los bordes en polvo de oro, que puede ir hacia las monedas: dustTo)
//   · s.mountain: la duna de décimos (3 m, instancias) delante del telón · s.snow: décimos que caen como nieve · s.dim: se apaga · s.gold: destellos
//   · s.copies: el mismo número una y otra vez (2.050 copias) en una fila que se pierde en lo oscuro
//   · s.grid: la cuadrícula de 100 · s.dead: 85 se apagan y se arrugan · s.win: 10 de plata (reintegro) y 5 de oro
const TK = { W: 0.15, H: 0.075, NUM: '07421', NA: 16, NM: 9500, NS: 520, NC: 2050, ND: 1600, NG: 150 };
// la montaña: picos [x, z, radio x, radio z, alto] unidos con un máximo suave: la duna grande (3 m, cima en x 0, z −2,3), dos dunas a los lados
// (1,7 y 2 m) y dos lomas delante. Ocupa x ≈ −4 … 4,2 y z ≈ −4,5 … 0,1 (el telón está en z = −5,2)
const TK_PK = [[0, -2.3, 2.4, 2.15, 3.0], [-2.3, -2.6, 1.75, 1.55, 1.7], [2.35, -2.9, 1.8, 1.6, 2.0], [-1.0, -0.75, 1.25, 0.85, 0.65], [1.45, -0.95, 1.05, 0.75, 0.48]];
let TK_SERIF = 'Inter', TK_NUMF = 'Inter';           // letras del décimo (cambian a Cormorant y Anton si cargan)

// ---------------------------------------------------------------- la impresión (lienzos de 2048 × 1024; más pequeños con g.scale)
// lienzo en memoria (CPU): con SwiftShader se dibuja y se lee mucho más rápido que un lienzo «de GPU»
function tkCv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
function tkFonts() { const F = '../../../engine/fonts/', L = [['TkSerif', 'CormorantGaramond-500-normal.ttf', '500', 'normal'], ['TkSerif', 'CormorantGaramond-300-italic.ttf', '300', 'italic'], ['TkNum', 'Anton-Regular.woff', '400', 'normal']];
  return Promise.all(L.map(([n, f, w, st]) => new FontFace(n, `url(${F}${f})`, { weight: w, style: st }).load().then(x => (document.fonts.add(x), true)).catch(() => false)))
    .then(ok => { if (ok[0]) TK_SERIF = 'TkSerif'; if (ok[2]) TK_NUMF = 'TkNum'; }); }
// texto que cabe en maxW (si no, se encoge)
function tkTxt(g, s, x, y, px, { font = TK_SERIF, weight = 500, style = '', ls = 0, maxW = 0, align = 'center', col } = {}) {
  if (col) g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic';
  const set = p => { g.font = `${style} ${weight} ${p}px ${font}`; if ('letterSpacing' in g) g.letterSpacing = `${ls * p / px}px`; };
  set(px); if (maxW) { const w = g.measureText(s).width; if (w > maxW) set(px * maxW / w); } g.fillText(s, x, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
// papel: crema con manchas suaves y fibras (tone 1: el reverso, algo más claro)
function tkPaper(g, R, tone = 0) { const w = 2048, h = 1024, gr = g.createLinearGradient(0, 0, w * 0.35, h);
  gr.addColorStop(0, tone ? '#f6efdf' : '#f4e9d0'); gr.addColorStop(1, tone ? '#eee4cc' : '#eadcbc'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = 80 + R() * 280, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, R() < 0.5 ? 'rgba(165,125,60,0.06)' : 'rgba(255,252,240,0.08)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const x = R() * w, y = R() * h, a = R() * Math.PI, l = 5 + R() * 18; g.strokeStyle = R() < 0.55 ? 'rgba(130,95,50,0.07)' : 'rgba(255,255,250,0.16)'; g.lineWidth = 0.8 + R() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.5, y + Math.sin(a + 0.5) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
// cantos algo más oscuros (el papel amarillea y se ensucia por el borde)
function tkEdges(g) { const w = 2048, h = 1024, e = 26;
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, e, 0, 0, 0, e, h], [w, 0, w - e, 0, w - e, 0, e, h], [0, 0, 0, e, 0, 0, w, e], [0, h, 0, h - e, 0, h - e, w, e]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(120,82,38,0.32)'); gr.addColorStop(1, 'rgba(120,82,38,0)'); g.fillStyle = gr; g.fillRect(rx, ry, rw, rh); } }
// líneas de seguridad: ondas finas que se cruzan (moaré) y una roseta (guilloche) detrás del número
function tkWaves(g, x0, y0, x1, y1, n, col, lw, f = 1) { g.strokeStyle = col; g.lineWidth = lw;
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 0.5 * k) / n; g.beginPath();
    for (let x = x0; x <= x1; x += 8) { const yy = y + 9 * f * Math.sin(x * 0.011 + i * 0.42 + k * 2.1) * Math.sin(x * 0.0023 + 0.8 + k) + 4 * f * Math.sin(x * 0.037 + i * 1.1 + k); x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); } }
function tkRosette(g, cx, cy, rx, ry, col, lw, n = 28) { g.strokeStyle = col; g.lineWidth = lw;
  for (let j = 0; j < n; j++) { g.beginPath(); const s = 1 - j * 0.011;
    for (let i = 0; i <= 900; i++) { const a = i / 900 * Math.PI * 2, m = 1 + 0.055 * Math.sin(18 * a + j * 0.35) + 0.03 * Math.sin(7 * a - j * 0.5);
      const x = cx + Math.cos(a) * rx * s * m, y = cy + Math.sin(a) * ry * s * m; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
function tkStarP(g, x, y, r1, r2, n, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
// rama de pino: curva con agujas a los dos lados, inclinadas hacia la punta
function tkBranch(g, a, b, c, L, lw) { const P = u => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1]];
  g.lineWidth = lw * 1.9; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); g.lineWidth = lw;
  const N = 42; for (let i = 3; i <= N; i++) { const u = i / N, p = P(u), q = P(Math.min(1, u + 0.01)), an = Math.atan2(q[1] - p[1], q[0] - p[0]), l = L * (0.5 + 0.5 * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.8));
    for (const sd of [-1, 1]) { const a2 = an + sd * 0.92, e = [p[0] + Math.cos(a2) * l, p[1] + Math.sin(a2) * l], m = [p[0] + Math.cos(an + sd * 0.62) * l * 0.55, p[1] + Math.sin(an + sd * 0.62) * l * 0.55];
      g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(...m, ...e); g.stroke(); } }
  return P; }
// bola de Navidad colgada (hilo, argolla, capuchón, franjas y brillo)
function tkBauble(g, x, y, r, top, lw, fill) { g.lineWidth = lw; g.beginPath(); g.moveTo(x, top); g.lineTo(x, y - r - 28); g.stroke();
  g.beginPath(); g.arc(x, y - r - 21, 7, 0, 7); g.stroke(); g.beginPath(); g.rect(x - r * 0.24, y - r - 14, r * 0.48, 17); g.fillStyle = fill; g.fill(); g.stroke();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
  for (const k of [-0.3, 0.24]) { g.beginPath(); g.ellipse(x, y + k * r, r * Math.sqrt(1 - k * k), r * 0.15, 0, 0, Math.PI); g.stroke(); }
  g.beginPath(); for (let i = 0; i <= 10; i++) { const th = Math.PI - i / 10 * Math.PI, yy = y - 0.03 * r + Math.sin(th) * r * 0.15 + (i % 2 ? 0.1 : -0.1) * r; g.lineTo(x + Math.cos(th) * r * 0.97, yy); } g.stroke();
  g.lineWidth = lw * 1.7; g.beginPath(); g.arc(x - r * 0.08, y - r * 0.06, r * 0.66, Math.PI * 1.08, Math.PI * 1.42); g.stroke(); }
function tkBow(g, x, y, s, lw) { g.lineWidth = lw;
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + sd * 74 * s, y - 64 * s, x + sd * 100 * s, y + 30 * s, x, y); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sd * 30 * s, y + 52 * s, x + sd * 58 * s, y + 98 * s); g.lineTo(x + sd * 40 * s, y + 92 * s); g.quadraticCurveTo(x + sd * 20 * s, y + 50 * s, x, y); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(x, y, 14 * s, 12 * s, 0, 0, 7); g.fill(); g.stroke(); }
// la ilustración (tercio izquierdo): estrella con rayos, dos ramas de pino cruzadas, tres bolas, un lazo y destellos. col: trazo; fill: relleno suave
function tkXmas(g, col, fill) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.fillStyle = fill;
  const sx = 370, sy = 318;
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r1 = i % 4 === 0 ? 212 : i % 2 ? 158 : 182; g.lineWidth = i % 4 === 0 ? 3.4 : 1.9; g.beginPath(); g.moveTo(sx + Math.cos(a) * 126, sy + Math.sin(a) * 126); g.lineTo(sx + Math.cos(a) * r1, sy + Math.sin(a) * r1); g.stroke(); }
  tkStarP(g, sx, sy, 112, 40, 8); g.fill(); g.lineWidth = 5.5; g.stroke(); tkStarP(g, sx, sy, 64, 25, 8); g.lineWidth = 3; g.stroke();
  g.beginPath(); g.arc(sx, sy, 15, 0, 7); g.fill(); g.stroke();
  const A = tkBranch(g, [112, 935], [250, 705], [612, 566], 44, 3.2), B = tkBranch(g, [628, 935], [482, 700], [122, 596], 44, 3.2);
  tkBranch(g, [370, 770], [330, 660], [255, 600], 30, 2.6);
  const a = A(0.84), b = B(0.84); g.fillStyle = fill;
  tkBauble(g, a[0], a[1] + 112, 50, a[1], 3.4, fill); tkBauble(g, b[0], b[1] + 124, 58, b[1], 3.4, fill); tkBauble(g, 370, 866, 40, 760, 3, fill);
  g.fillStyle = fill; tkBow(g, 370, 748, 1, 3.2);
  for (const [x, y, r] of [[148, 150, 22], [598, 168, 26], [150, 470, 16], [596, 430, 18], [510, 116, 12], [232, 112, 10], [600, 300, 10]]) { tkStarP(g, x, y, r, r * 0.28, 4, 0); g.fill(); g.lineWidth = 2; g.stroke(); }
  g.restore(); }
// código de barras (anchos al azar, deterministas)
function tkBars(g, x, y, w, h, R, col) { g.fillStyle = col; let xx = x; while (xx < x + w - 6) { const bw = 2 + Math.floor(R() * 4) * 2.2; if (R() < 0.62) g.fillRect(xx, y, bw, h); xx += bw + 2 + Math.floor(R() * 3) * 2; } }
// la cara (sin el número): papel, ondas, marco con microtexto, la ilustración, los textos, la cartela del número y «20 EUROS»
function tkFrontBase(g, R, goldMask = false) { const w = 2048, h = 1024, ink = '#4a2c14', gold = goldMask ? '#ffffff' : '#a67a2c', goldF = goldMask ? 'rgba(255,255,255,0.55)' : 'rgba(205,160,72,0.24)';
  if (goldMask) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
  else { tkPaper(g, R); tkWaves(g, 40, 40, w - 40, h - 40, 34, 'rgba(160,118,52,0.15)', 1.5); }
  g.strokeStyle = gold; g.lineWidth = 7; g.strokeRect(58, 52, w - 110, h - 104); g.lineWidth = 2.2; g.strokeRect(78, 72, w - 150, h - 144);
  for (const [x, y] of [[58, 52], [w - 52, 52], [58, h - 52], [w - 52, h - 52]]) { tkStarP(g, x, y, 22, 8, 4, 0); g.fillStyle = gold; g.fill(); }
  g.lineWidth = 3; g.beginPath(); g.moveTo(684, 92); g.lineTo(684, h - 92); g.moveTo(694, 92); g.lineTo(694, h - 92); g.stroke();
  for (const y of [170, h / 2, h - 170]) { g.beginPath(); g.moveTo(689, y - 16); g.lineTo(701, y); g.lineTo(689, y + 16); g.lineTo(677, y); g.closePath(); g.fillStyle = gold; g.fill(); }
  tkXmas(g, gold, goldF);
  // regla con un rombo (bajo la fecha) y el marco de la cartela del número
  g.strokeStyle = gold; g.lineWidth = 2.5; g.beginPath(); g.moveTo(985, 268); g.lineTo(1315, 268); g.moveTo(1375, 268); g.lineTo(1705, 268); g.stroke();
  g.beginPath(); g.moveTo(1345, 254); g.lineTo(1361, 268); g.lineTo(1345, 282); g.lineTo(1329, 268); g.closePath(); g.fillStyle = gold; g.fill();
  if (!goldMask) { g.fillStyle = 'rgba(255,251,238,0.5)'; rr(g, 770, 296, 1150, 404, 34); g.fill(); tkRosette(g, 1345, 498, 545, 192, 'rgba(168,122,48,0.26)', 1.5); }
  g.strokeStyle = gold; g.lineWidth = 3.5; rr(g, 770, 296, 1150, 404, 34); g.stroke(); g.lineWidth = 1.5; rr(g, 784, 310, 1122, 376, 26); g.stroke();
  if (goldMask) return;
  // microtexto por dentro del marco (seguridad)
  g.fillStyle = 'rgba(120,86,40,0.75)'; g.font = `500 15px ${TK_SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const mt = 'SORTEO DE NAVIDAD · 2026 · '.repeat(40);
  g.save(); g.beginPath(); g.rect(96, 80, w - 190, h - 160); g.clip(); g.fillText(mt, 96, 87); g.fillText(mt, 96, h - 87); g.restore();
  tkTxt(g, 'SORTEO EXTRAORDINARIO DE NAVIDAD', 1345, 168, 66, { ls: 7, maxW: 1210, col: ink });
  tkTxt(g, '22 DE DICIEMBRE DE 2026', 1345, 234, 46, { ls: 6, maxW: 900, col: '#6a4826' });
  tkTxt(g, '1.ª SERIE · 1.ª FRACCIÓN', 776, 790, 46, { align: 'left', ls: 3, maxW: 640, col: ink });
  tkBars(g, 778, 820, 420, 70, rng(77), 'rgba(52,32,16,0.9)');
  // «20 EUROS»: el precio, grande, en una caja roja con filete de oro
  g.fillStyle = '#9b1b20'; rr(g, 1480, 738, 466, 186, 20); g.fill(); g.strokeStyle = '#e9c77a'; g.lineWidth = 4; rr(g, 1494, 752, 438, 158, 13); g.stroke();
  tkTxt(g, '20 EUROS', 1713, 870, 128, { font: TK_NUMF, weight: TK_NUMF === 'TkNum' ? 400 : 900, ls: 5, maxW: 390, col: '#fbf0d6' });
  tkTxt(g, 'PRECIO DEL DÉCIMO', 1713, 725, 26, { ls: 4, col: '#6a4826' }); tkEdges(g); }
// el número: muy grande, tinta casi negra con una sombra de oro desplazada (doble impresión) y rayitas claras dentro (como grabado)
function tkFrontNum(g, num) { const tw = 1180, th = 400, big = TK_NUMF === 'TkNum';
  const mk = (fill, lines) => { const c = tkCv(tw, th), x = c.getContext('2d');
    x.font = big ? `400 340px TkNum` : `900 290px Inter`; if ('letterSpacing' in x) x.letterSpacing = big ? '18px' : '8px';
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const sc = Math.min(1, 1000 / x.measureText(num).width);
    x.save(); x.translate(tw / 2, th * 0.86); x.scale(sc, sc); x.fillStyle = fill; x.fillText(num, 0, 0); x.restore();
    if (lines) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = lines; for (let y = 0; y < th; y += 7) x.fillRect(0, y, tw, 1.6); } return c; };
  g.save(); g.globalAlpha = 0.6; g.drawImage(mk('#c99a45', null), 1345 - tw / 2 + 8, 296 + 7, tw, th); g.restore();
  g.drawImage(mk('#25160b', 'rgba(150,112,60,0.38)'), 1345 - tw / 2, 296, tw, th);
  g.fillStyle = 'rgba(52,32,16,0.9)'; g.font = '700 25px SpaceMono, monospace'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(`Nº ${num} · S 001 · F 01`, 778, 922); }
// el reverso: más claro, ondas tenues, texto pequeño (condiciones reales del sorteo), el recuadro del sello del punto de venta y el código de barras
function tkBackDraw(g, R, num) { const w = 2048, h = 1024, ink = '#4d3218';
  tkPaper(g, R, 1); tkWaves(g, 30, 30, w - 30, h - 30, 26, 'rgba(150,110,50,0.09)', 1.3, 1.4);
  g.strokeStyle = 'rgba(150,110,50,0.6)'; g.lineWidth = 3; g.strokeRect(60, 54, w - 120, h - 108); g.lineWidth = 1.2; g.strokeRect(74, 68, w - 148, h - 136);
  tkTxt(g, 'SORTEO EXTRAORDINARIO DE NAVIDAD · 22 DE DICIEMBRE DE 2026', 1024, 156, 50, { ls: 4, maxW: 1760, col: '#5a3a1c' });
  g.strokeStyle = 'rgba(150,110,50,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(140, 196); g.lineTo(w - 140, 196); g.stroke();
  ['Este décimo es al portador: consérvelo hasta cobrar el premio.', 'Compruebe su número en la lista oficial del sorteo.', 'Los premios caducan a los tres meses del sorteo.',
    'Los premios de más de 40.000 € pagan un gravamen especial', 'del 20 % sobre lo que pase de esa cantidad.', 'Precio de este décimo: 20 euros.']
    .forEach((s, i) => tkTxt(g, s, 130, 290 + i * 76, 44, { align: 'left', maxW: 1090, col: ink }));
  g.strokeStyle = 'rgba(110,80,40,0.55)'; g.lineWidth = 2.5; g.setLineDash([16, 11]); g.strokeRect(1330, 250, 580, 540); g.setLineDash([]);
  tkTxt(g, 'SELLO DEL PUNTO DE VENTA', 1620, 300, 30, { ls: 3, maxW: 520, col: '#6b4a26' });
  // sello de tinta violeta, desvaído y algo girado
  g.save(); g.translate(1612, 548); g.rotate(-0.22); g.globalAlpha = 0.6; g.strokeStyle = '#5a4790'; g.fillStyle = '#5a4790';
  g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 176, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke();
  const ring = '· PUNTO DE VENTA · NAVIDAD 2026 · DÉCIMO '; g.font = `500 36px ${TK_SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < ring.length; i++) { g.save(); g.rotate(i / ring.length * Math.PI * 2); g.fillText(ring[i], 0, -122); g.restore(); }
  tkStarP(g, 0, 0, 60, 24, 5); g.fill(); g.restore();
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(246,239,223,${0.5 + R() * 0.5})`; g.fillRect(1420 + R() * 390, 360 + R() * 380, 2 + R() * 7, 2 + R() * 5); }   // la tinta no cubre del todo
  tkBars(g, 130, 820, 560, 74, rng(91), 'rgba(52,32,16,0.85)');
  if (num) { g.fillStyle = 'rgba(52,32,16,0.9)'; g.font = '700 26px SpaceMono, monospace'; g.textAlign = 'left'; g.fillText(`${num} · 001 · 01`, 130, 930); }
  tkEdges(g); }

// ---------------------------------------------------------------- texturas
function tkCanvasTex(w, h, srgb = true) { const c = tkCv(w, h), t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }
// relieve (la tinta un poco levantada y las fibras) y rugosidad/metal (la tinta brilla algo más; el oro de la ilustración, metálico)
function tkMaps(goldC) { const w = 2048, h = 1024, col = TK.frontT.image.getContext('2d').getImageData(0, 0, w, h).data, gm = goldC.getContext('2d').getImageData(0, 0, w, h).data;
  const nc = tkCv(256, 128); { const N = noise2(rng(9), 256, 128, 4), x = nc.getContext('2d'), im = x.createImageData(256, 128); for (let i = 0; i < N.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = N[i] * 255; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }
  const big = tkCv(w, h), bx = big.getContext('2d'); bx.imageSmoothingEnabled = true; bx.drawImage(nc, 0, 0, w, h); const cock = bx.getImageData(0, 0, w, h).data;
  const bc = TK.bumpT.image.getContext('2d'), oc = TK.ormT.image.getContext('2d'), bi = bc.createImageData(w, h), oi = oc.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const j = i * 4, lum = (0.3 * col[j] + 0.59 * col[j + 1] + 0.11 * col[j + 2]) / 255, ink = clamp((0.86 - lum) * 2.4), gd = gm[j] / 255, ck = cock[j] / 255;
    const hh = 0.42 + ink * 0.3 + (ck - 0.5) * 0.35; bi.data[j] = bi.data[j + 1] = bi.data[j + 2] = clamp(hh) * 255; bi.data[j + 3] = 255;
    oi.data[j] = 255; oi.data[j + 1] = clamp(0.88 - ink * 0.16 - gd * 0.42 + (ck - 0.5) * 0.06) * 255; oi.data[j + 2] = clamp(gd * 0.7) * 255; oi.data[j + 3] = 255; }
  bc.putImageData(bi, 0, 0); oc.putImageData(oi, 0, 0); }
// el montón visto de cerca (lo que se ve entre los décimos sueltos): muchos décimos encima unos de otros, con sombra; se repite sin costuras
function tkPileDraw() { const g = TK.pileT.image.getContext('2d'), S2 = 1024, tw = 136, th = 68, R = rng(21), A = TK.atlasT.image, B = TK.abackT.image;
  const sh = tkCv(tw + 60, th + 60); { const x = sh.getContext('2d'); x.shadowColor = 'rgba(30,18,6,0.6)'; x.shadowBlur = 12; x.fillStyle = 'rgba(30,18,6,0.6)'; x.fillRect(30, 30, tw, th); }
  g.fillStyle = '#8f8068'; g.fillRect(0, 0, S2, S2);
  for (let i = 0; i < 430; i++) { const x = R() * S2, y = R() * S2, a = R() * Math.PI * 2, k = R() < 0.3 ? -1 : Math.floor(R() * TK.NA), dk = 0.72 + R() * 0.3, s = 0.9 + R() * 0.2;
    for (const ox of [-S2, 0, S2]) for (const oy of [-S2, 0, S2]) { const X = x + ox, Y = y + oy; if (X < -tw || X > S2 + tw || Y < -tw || Y > S2 + tw) continue;
      g.save(); g.translate(X, Y); g.rotate(a); g.scale(s, s); g.drawImage(sh, -tw / 2 - 30, -th / 2 - 27);
      if (k < 0) g.drawImage(B, -tw / 2, -th / 2, tw, th); else g.drawImage(A, (k % 4) * 512, ((k / 4) | 0) * 256, 512, 256, -tw / 2, -th / 2, tw, th);
      g.fillStyle = `rgba(40,26,10,${(1 - dk).toFixed(3)})`; g.fillRect(-tw / 2, -th / 2, tw, th); g.restore(); } }
  TK.pileT.needsUpdate = true; }
function tkDrawAll() { const t0 = performance.now(), T = {}, mark = k => { T[k] = Math.round(performance.now() - t0); };
  // el protagonista: cara (con su máscara de oro), reverso, relieve y rugosidad
  { const g = TK.frontT.image.getContext('2d'); tkFrontBase(g, rng(3)); tkFrontNum(g, TK.NUM); }
  mark('cara'); const goldC = tkCv(2048, 1024); tkFrontBase(goldC.getContext('2d'), rng(3), true);
  mark('oro'); tkBackDraw(TK.backT.image.getContext('2d'), rng(5), TK.NUM); mark('reverso'); tkMaps(goldC); mark('mapas');
  // las 16 caras del atlas (el mismo diseño con otros números) y el reverso pequeño
  const base = tkCv(512, 256); { const b = base.getContext('2d'); b.scale(0.25, 0.25); tkFrontBase(b, rng(3)); }
  const ga = TK.atlasT.image.getContext('2d'); TK.nums.forEach((n, i) => { ga.save(); ga.translate((i % 4) * 512, ((i / 4) | 0) * 256); ga.drawImage(base, 0, 0); ga.scale(0.25, 0.25); tkFrontNum(ga, n); ga.restore(); });
  { const b = TK.abackT.image.getContext('2d'); b.scale(0.25, 0.25); tkBackDraw(b, rng(5), ''); }
  mark('atlas'); tkPileDraw(); mark('montón');
  for (const t of [TK.frontT, TK.backT, TK.bumpT, TK.ormT, TK.atlasT, TK.abackT]) t.needsUpdate = true;
  TK.drawMs = performance.now() - t0; TK.drawT = T; }

// ---------------------------------------------------------------- el papel en el sombreador (protagonista e instancias)
// forma: ondulación leve del papel, curvatura a lo largo (b, en radianes: el ángulo total que gira el papel) y arrugado (c, 0–1).
// Instancias: aTk = (casilla del atlas, curvatura, semilla, brillo) y aSt = (arrugado, gris, brillo de premio, 1 plata / 2 oro).
const TK_VP = `
#define TKW ${TK.W.toFixed(4)}
#define TKH ${TK.H.toFixed(4)}
uniform float uBend, uRise, uTime, uHGlow;
uniform vec2 uTiles;
varying vec2 vTkUv;
varying vec4 vTkSt;
varying float vTkFade, vTkG;
#ifdef TK_INST
attribute vec4 aTk;
attribute vec4 aSt;
#endif
vec3 tkShape(vec3 p, out vec3 n) {
#ifdef TK_INST
  float b = aTk.y, c = aSt.x, sd = aTk.z;
#else
  float b = uBend, c = 0.0, sd = 0.37;
#endif
  float ax = p.x / TKW * 3.6 + sd * 6.0, ay = p.y / TKH * 2.8 + sd * 4.0;
  p.z += 0.0011 * sin(ax) + 0.0005 * cos(ay);
  vec3 n0 = normalize(vec3(-0.0011 * 3.6 / TKW * cos(ax), 0.0005 * 2.8 / TKH * sin(ay), 1.0));
  if (c > 0.001) { vec2 q = p.xy; float h = 0.0;
    for (int k = 0; k < 5; k++) { float fk = float(k), an = 6.2832 * fract(sd * 3.71 + fk * 0.377), fr = 13.0 + 20.0 * fract(sd * 7.13 + fk * 0.61);
      h += (abs(fract(dot(q, vec2(cos(an), sin(an))) * fr + fract(sd * 11.3 + fk * 0.29)) - 0.5) - 0.25) * 0.011 / (1.0 + fk * 0.45); }
    float tw = (fract(sd * 5.3) - 0.5) * 0.5;
    p.xy *= 1.0 - 0.16 * c; p.z += c * (h + 0.006 + 3.2 * (q.x * q.x * 0.55 + q.y * q.y * 1.5) + tw * q.x * q.y * 40.0); }
  if (abs(b) > 0.0005) { float R = TKW / b, a = p.x / R, ca = cos(a), sa = sin(a);
    p = vec3(R * sa - p.z * sa, p.y, R * (1.0 - ca) + p.z * ca); n0 = vec3(n0.x * ca - n0.z * sa, n0.y, n0.x * sa + n0.z * ca); }
  n = n0; return p; }
`;
const TK_VBEGIN = `
vec3 tkN; vec3 transformed = tkShape(position, tkN);
vTkUv = uv;
#ifdef TK_INST
  vTkSt = aSt; vTkFade = aTk.w;
  vTkG = pow(max(0.0, sin(uTime * (1.2 + 2.6 * fract(aTk.z * 17.0)) + aTk.z * 61.0)), 24.0) * step(0.62, fract(aTk.z * 7.31));
  if (uRise < 0.999) { mat3 tkR = mat3(instanceMatrix); transformed += transpose(tkR) * vec3(0.0, -instanceMatrix[3].y * (1.0 - uRise), 0.0) / dot(tkR[0], tkR[0]); }
#else
  vTkSt = vec4(0.0, 0.0, uHGlow, 2.0); vTkFade = 1.0; vTkG = 0.0;   // el protagonista puede brillar en oro (glow)
#endif
`;
const TK_FP = `
#define TKW ${TK.W.toFixed(4)}
#define TKH ${TK.H.toFixed(4)}
uniform sampler2D tBack, tNoise;
uniform float uDis, uDim, uGold;
uniform vec3 uAmbS, uAmbG;
varying vec2 vTkUv;
varying vec4 vTkSt;
varying float vTkFade, vTkG;
`;
// recortes (en el sombreador del color y en el de la sombra): los dientes del borde arrancado y el deshacerse en polvo
const TK_FCUT = `
#ifdef TK_TEETH
{ vec2 q = vec2(vTkUv.x * TKW, (fract(vTkUv.y * 25.0) - 0.5) * TKH / 25.0); if (dot(q, q) < ${((TK.H / 25 * 0.42) ** 2).toExponential(4)}) discard; }
#endif
float tkEdge = 0.0;
#ifdef TK_HERO
if (uDis > 0.0) { float ed = min(min(vTkUv.x, 1.0 - vTkUv.x), min(vTkUv.y, 1.0 - vTkUv.y) * 2.0);
  float nn = texture2D(tNoise, vTkUv * vec2(2.0, 1.0)).r * 0.55 + clamp(ed * 3.2, 0.0, 1.0) * 0.45, d = uDis * 1.25 - 0.02;
  if (nn < d) discard; tkEdge = 1.0 - smoothstep(d, d + 0.05, nn); }
#endif
`;
const TK_FMAP = `
vec4 tkTex = gl_FrontFacing ? texture2D(map, vMapUv) : texture2D(tBack, vec2(1.0 - vTkUv.x, vTkUv.y));
diffuseColor *= tkTex;
`;
// el color final: apagado (gris y oscuro), tinte y destellos de oro, brillo de los premiados (más en el canto) y fundido a negro (copias lejanas)
const TK_FEND = `
{ vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, vec3(l) * vec3(0.9, 0.95, 1.05), uDim * 0.9) * (1.0 - 0.62 * uDim);
  c = mix(c, vec3(l) * vec3(0.93, 0.96, 1.02), vTkSt.y * 0.96) * (1.0 - 0.88 * vTkSt.y);
  c *= mix(vec3(1.0), vec3(1.32, 1.02, 0.55), uGold * 0.5);
  c += vec3(1.0, 0.66, 0.24) * vTkG * uGold * 4.0;
  if (vTkSt.z > 0.0) { float e = min(min(vTkUv.x, 1.0 - vTkUv.x) * 2.0, min(vTkUv.y, 1.0 - vTkUv.y)); vec3 wc = vTkSt.w > 1.5 ? vec3(1.0, 0.66, 0.2) : vec3(0.8, 0.88, 1.0);
    c = mix(c, c * wc * 1.25, vTkSt.z * 0.35) + wc * vTkSt.z * (0.1 + 1.5 * (1.0 - smoothstep(0.0, 0.05, e))); }
  gl_FragColor.rgb = c * vTkFade; }
`;
function tkPatchV(sh, main) { let v = TK_VP + sh.vertexShader;
  if (main) v = v.replace('#include <beginnormal_vertex>', 'vec3 tkN0; tkShape(position, tkN0); vec3 objectNormal = tkN0;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined( TK_INST ) && defined( USE_MAP )\nvMapUv = (uv + vec2(mod(aTk.x, uTiles.x), uTiles.y - 1.0 - floor(aTk.x / uTiles.x))) / uTiles;\n#endif');
  sh.vertexShader = v.replace('#include <begin_vertex>', TK_VBEGIN); }
function tkPatchF(sh) { sh.fragmentShader = TK_FP + sh.fragmentShader.replace('#include <map_fragment>', TK_FCUT + TK_FMAP)
  .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;\n#ifdef USE_ROUGHNESSMAP\nvec4 texelRoughness = gl_FrontFacing ? texture2D( roughnessMap, vRoughnessMapUv ) : vec4(1.0, 0.88, 0.0, 1.0);\nroughnessFactor *= texelRoughness.g;\n#endif')
  .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\nvec4 texelMetalness = gl_FrontFacing ? texture2D( metalnessMap, vMetalnessMapUv ) : vec4(0.0);\nmetalnessFactor *= texelMetalness.b;\n#endif')
  .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.6, 0.2) * tkEdge * 6.0;')
  .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#ifdef TK_LITE\n{ vec3 wn = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += mix(uAmbG, uAmbS, wn.y * 0.5 + 0.5) * BRDF_Lambert(material.diffuseColor); }\n#endif')
  .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + TK_FEND); }
// material del papel. o: { inst, hero, teeth, flat, tiles: [col, filas], map, back, U (uniformes compartidos), phys (parámetros del protagonista) }
// lite: Lambert + una luz de entorno a mano (cielo/suelo; Lambert no recibe scene.environment): los ~9.500 papelitos de la montaña cuestan un 25 % menos
// y se ven igual (sin ella, el montón salía pardo)
function tkMat(o) {
  const m = o.hero ? new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o.phys }) : o.lite ? new THREE.MeshLambertMaterial({ map: o.map, color: 0xe0e0e0, side: THREE.DoubleSide, flatShading: !!o.flat })
    : new THREE.MeshStandardMaterial({ map: o.map, color: 0xe0e0e0, roughness: 0.84, metalness: 0, side: THREE.DoubleSide, flatShading: !!o.flat, envMapIntensity: 0.75 });
  const D = {}; if (o.lite) D.TK_LITE = ''; if (o.inst) D.TK_INST = ''; if (o.hero) D.TK_HERO = ''; if (o.teeth) D.TK_TEETH = ''; m.defines = D;
  const U = { tBack: { value: o.back }, tNoise: TK.noiseU, uTiles: { value: new THREE.Vector2(...(o.tiles || [1, 1])) }, uBend: { value: 0 }, uRise: { value: 1 }, uHGlow: { value: 0 }, uTime: TK.timeU, uDis: { value: 0 }, uDim: { value: 0 }, uGold: { value: 0 }, uAmbS: TK.ambS, uAmbG: TK.ambG, ...(o.U || {}) };
  m.userData.U = U; const key = Object.keys(D).join('') + (o.flat ? 'f' : '');
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); tkPatchV(sh, true); tkPatchF(sh); }; m.customProgramCacheKey = () => 'tk' + key;
  // la sombra con la misma forma y los mismos recortes
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.defines = { ...D };
  d.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); tkPatchV(sh, false); sh.fragmentShader = TK_FP + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + TK_FCUT); };
  d.customProgramCacheKey = () => 'tkd' + key; m.userData.depth = d; return m; }
// el fondo de la montaña (y lo que se vea de él): solo el apagado y el oro
function tkTintMat(m, U) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uDim, uGold;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
    { vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, vec3(l) * vec3(0.9, 0.95, 1.05), uDim * 0.9) * (1.0 - 0.62 * uDim);
      gl_FragColor.rgb = c * mix(vec3(1.0), vec3(1.32, 1.02, 0.55), uGold * 0.5); }`); };
  m.customProgramCacheKey = () => 'tktint'; return m; }
function tkInst(geo, mat, n) { const im = new THREE.InstancedMesh(geo, mat, n); im.customDepthMaterial = mat.userData.depth; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true;
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aTk', a); geo.setAttribute('aSt', b);
  for (let i = 0; i < n; i++) a.setW(i, 1); im.userData.aTk = a; im.userData.aSt = b; return im; }

// ---------------------------------------------------------------- la montaña
// altura de la montaña en (x, z) (metros, 0 fuera). Para poner cosas encima (el muñeco en la cima, las bolas, las monedas): tkMoundH(0, −2,3) ≈ 3
function tkMoundH(x, z) { let h = 0;
  for (const [px, pz, rx, rz, hh] of TK_PK) { const u = (x - px) / rx, v = (z - pz) / rz, q = u * u + v * v; if (q >= 1) continue;
    const f = hh * Math.pow(1 - q, 1.6); if (h <= 0) { h = f; continue; } const k = 0.4; h = Math.max(h, f) + Math.max(0, k - Math.abs(h - f)) ** 2 / (4 * k); }
  if (h > 0) h += 0.05 * (Math.sin(2.3 * x + 1.1) * Math.sin(1.9 * z - 0.4) + 0.6 * Math.sin(4.1 * x + 3.3 * z + 0.7)) * Math.min(1, h * 1.5);
  return Math.max(0, h); }
function tkMoundN(x, z, out = new THREE.Vector3()) { const e = 0.03; return out.set(-(tkMoundH(x + e, z) - tkMoundH(x - e, z)) / (2 * e), 1, -(tkMoundH(x, z + e) - tkMoundH(x, z - e)) / (2 * e)).normalize(); }
// un sitio en la montaña para el protagonista: tumbado sobre la ladera en (x, z), girado yaw. Devuelve { pos, rot } para s.hero (de ahí sale volando)
function tkMoundSpot(x, z, yaw = 0) { const n = tkMoundN(x, z), q = new THREE.Quaternion().setFromUnitVectors(TK_Z, n).multiply(new THREE.Quaternion().setFromAxisAngle(TK_Z, yaw)), e = new THREE.Euler().setFromQuaternion(q);
  const p = _v(x, tkMoundH(x, z), z).addScaledVector(n, 0.02); return { pos: [p.x, p.y, p.z], rot: [e.x, e.y, e.z] }; }
// lo lejos que está (x, z) del borde de la montaña (0 en el borde; en radios de cada pico)
function tkMoundOut(x, z) { let d = 9; for (const [px, pz, rx, rz] of TK_PK) { const u = (x - px) / rx, v = (z - pz) / rz; d = Math.min(d, Math.sqrt(u * u + v * v) - 1); } return d; }
const TK_q = new THREE.Quaternion(), TK_q2 = new THREE.Quaternion(), TK_q3 = new THREE.Quaternion(), TK_e = new THREE.Euler(), TK_p = new THREE.Vector3(), TK_s = new THREE.Vector3(), TK_m = new THREE.Matrix4(), TK_n = new THREE.Vector3(), TK_a = new THREE.Vector3();
const TK_Z = new THREE.Vector3(0, 0, 1), TK_Y = new THREE.Vector3(0, 1, 0), TK_X = new THREE.Vector3(1, 0, 0);
// orientación de un décimo tumbado sobre una superficie de normal n: girado al azar, algo inclinado y, a veces, del revés
function tkLieQ(n, R, tilt = 0.3, out = new THREE.Quaternion()) { const ax = TK_a.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(n).normalize(), ta = (R() < 0.12 ? 0.5 + R() * 0.7 : R() * tilt);
  TK_n.copy(n).applyAxisAngle(ax, ta); out.setFromUnitVectors(TK_Z, TK_n); out.multiply(TK_q2.setFromAxisAngle(TK_Z, R() * Math.PI * 2)); if (R() < 0.42) out.multiply(TK_q2.setFromAxisAngle(TK_Y, Math.PI)); return out; }
function tkBuildMound(G) { const MG = new THREE.Group(); G.add(MG); TK.moundG = MG; TK.moundU = { uDim: { value: 0 }, uGold: { value: 0 } };
  // el fondo: la superficie de la montaña con la textura del montón (y por debajo del suelo fuera de ella)
  const pg = new THREE.PlaneGeometry(9.6, 7.2, 160, 120); pg.rotateX(-Math.PI / 2); pg.translate(0, 0, -2.3); const pp = pg.attributes.position, uv = pg.attributes.uv;
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), h = tkMoundH(x, z); pp.setY(i, h > 0.001 ? h - 0.012 : -0.06); uv.setXY(i, x / 1.25, -z / 1.25); }
  pg.computeVertexNormals(); TK.pileT.wrapS = TK.pileT.wrapT = THREE.RepeatWrapping;
  const bm = tkTintMat(new THREE.MeshStandardMaterial({ map: TK.pileT, color: 0xb5ac9c, roughness: 0.9, envMapIntensity: 0.5 }), TK.moundU);
  const base = new THREE.Mesh(pg, bm); base.receiveShadow = true; base.castShadow = true; MG.add(base); TK.moundBase = base;
  // los décimos sueltos encima (casi todos en las laderas de delante, que es lo que ve la cámara: con la profundidad logarítmica no hay «early-z» y
  // cada papelito tapado se pinta igual) y algunos por el suelo alrededor
  const mat = tkMat({ inst: true, lite: true, map: TK.atlasT, back: TK.abackT, tiles: [4, 4], U: TK.moundU }), N = TK.NM, im = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 6, 1), mat, N); MG.add(im); TK.mound = im; TK.moundMat = mat;
  const R = rng(31), aT = im.userData.aTk; let n = 0;
  for (let tries = 0; n < N && tries < N * 40; tries++) { const x = lerp(-4.6, 4.6, R()), z = lerp(-5.0, 1.6, R()), h = tkMoundH(x, z); let off;
    if (h > 0.02) { tkMoundN(x, z, TK_n); if (R() > Math.min(1, (1 / TK_n.y) / 2.4) * (z > -2.4 ? 1 : 0.15)) continue; off = 0.002 + 0.014 * R(); }
    else { if (R() > 0.65 * Math.exp(-Math.max(0, tkMoundOut(x, z)) / 0.11)) continue; TK_n.set(0, 1, 0); off = 0.0015 + 0.004 * R(); }
    tkLieQ(TK_n.clone(), R, h > 0.02 ? 0.35 : 0.12, TK_q); TK_p.set(x, h, z).addScaledVector(TK_n, off); TK_m.compose(TK_p, TK_q, TK_s.set(1, 1, 1)); im.setMatrixAt(n, TK_m);
    aT.setXYZW(n, Math.floor(R() * TK.NA), (R() - 0.5) * 0.9, R(), 0.7 + 0.26 * R() * (0.55 + off * 32)); n++; }   // (los de más abajo, algo más oscuros)
  im.count = n; TK.moundN = n; im.instanceMatrix.needsUpdate = true; aT.needsUpdate = true; im.castShadow = false;   // (sombra: la de la superficie; miles de papelitos en el mapa de sombras costaban 2–3 s)
  // destellos de oro (estrellitas que titilan sobre la montaña)
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(TK.NG * 3), sc = new Float32Array(TK.NG * 3); TK.glints = [];
  for (let i = 0; i < TK.NG; i++) { let x, z, h; do { x = lerp(-3.6, 3.6, R()); z = lerp(-4.6, 0.4, R()); h = tkMoundH(x, z); } while (h < 0.05 || (z < -2.4 && R() < 0.6));
    sp.set([x, h + 0.03, z], i * 3); TK.glints.push([R() * 6.28, 1.5 + R() * 3]); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const st = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,0.7)'); r.addColorStop(0.4, 'rgba(255,255,255,0.08)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter'; for (const [a, b] of [[64, 2.2], [2.2, 64]]) { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,0.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(32 - a / 2, 32 - b / 2, a, b); } });
  TK.glintP = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.16, map: st, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); TK.glintP.frustumCulled = false; MG.add(TK.glintP);
  // la nieve: décimos que caen desde lo oscuro (y = 9) dando vueltas, se posan en la montaña (o en el suelo) y al rato desaparecen
  const smat = tkMat({ inst: true, teeth: true, map: TK.atlasT, back: TK.abackT, tiles: [4, 4], U: TK.moundU }), S = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 8, 2), smat, TK.NS);
  G.add(S); TK.snow = S; const sA = S.userData.aTk;
  TK.fl = Array.from({ length: TK.NS }, (_, i) => { const r = rng(1000 + i); let xl, zl; do { xl = lerp(-5.2, 5.2, r()); zl = lerp(-4.9, 2.8, r()); } while (tkMoundH(xl, zl) < 0.02 && r() < 0.45);
    const hl = tkMoundH(xl, zl), v = 0.8 + 0.6 * r(), Tf = (9.2 - hl) / v, T = Tf + 0.7 + 1.8 * r(), nl = hl > 0.02 ? tkMoundN(xl, zl) : TK_Y.clone();
    sA.setXYZW(i, Math.floor(r() * TK.NA), (r() - 0.5) * 0.7, r(), 0.85 + 0.15 * r());
    return { xl, zl, hl, v, Tf, T, ph: r() * T, A: 0.12 + 0.3 * r(), B: 0.08 + 0.22 * r(), w1: 1.1 + 1.5 * r(), w2: 0.8 + 1.3 * r(), p1: r() * 6.28, p2: r() * 6.28,
      spin: (r() < 0.5 ? 1 : -1) * (2.5 + 5 * r()), tumble: r() < 0.55, h: r() * 0.98, r0: r() * 6.28, y0: r() * 6.28, qL: tkLieQ(nl, r, 0.25), qF: tkLieQ(TK_Y, r, 0.08), nl }; });   // qL: tumbado en la ladera; qF: en el suelo (sin montaña)
  sA.needsUpdate = true; }

// ---------------------------------------------------------------- montaje
function buildTickets(parent) { const G = new THREE.Group(); parent.add(G); TK.G = G;
  // números del atlas (el nuestro, de ejemplo, y 15 al azar)
  const R = rng(2026); TK.nums = [TK.NUM]; while (TK.nums.length < TK.NA) { const n = String(Math.floor(R() * 100000)).padStart(5, '0'); if (!TK.nums.includes(n)) TK.nums.push(n); }
  TK.frontT = tkCanvasTex(2048, 1024); TK.backT = tkCanvasTex(2048, 1024); TK.bumpT = tkCanvasTex(2048, 1024, false); TK.ormT = tkCanvasTex(2048, 1024, false);
  TK.atlasT = tkCanvasTex(2048, 1024); TK.abackT = tkCanvasTex(512, 256); TK.pileT = tkCanvasTex(1024, 1024);
  // ruido para deshacerse (el mismo en la GPU y aquí, para soltar el polvo justo donde se come el papel)
  { const w = 256, h = 128, N = noise2(rng(17), w, h, 5), c = tkCv(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = Math.round(N[i] * 255); im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; TK.noise = N; TK.noiseU = { value: t }; }
  TK.timeU = { value: 0 }; TK.ambS = { value: new THREE.Color(1.42, 1.23, 1.02) }; TK.ambG = { value: new THREE.Color(0.45, 0.36, 0.3) }; STG.amb.push([TK.ambS, TK.ambS.value.clone()], [TK.ambG, TK.ambG.value.clone()]);   // luz del entorno «a mano» para los Lambert (cielo / suelo)
  PENDING.push(tkFonts().then(tkDrawAll).catch(e => console.error('ERROR décimo ' + (e.stack || e))));
  // el protagonista
  TK.heroMat = tkMat({ hero: true, teeth: true, back: TK.backT, phys: { map: TK.frontT, color: 0xe0e0e0, bumpMap: TK.bumpT, bumpScale: 1.6, roughnessMap: TK.ormT, metalnessMap: TK.ormT, roughness: 1, metalness: 1,
    sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xfff0d8), envMapIntensity: 0.85 } });
  const hero = new THREE.Mesh(new THREE.PlaneGeometry(TK.W, TK.H, 64, 32), TK.heroMat); hero.customDepthMaterial = TK.heroMat.userData.depth; hero.castShadow = hero.receiveShadow = true; hero.frustumCulled = false;
  G.add(hero); TK.hero = hero;
  // su polvo de oro (sale del borde que se come y se va con el aire, o hacia las monedas)
  { const R2 = rng(55); TK.dust = []; for (let i = 0; i < TK.ND; i++) { let u, v; if (R2() < 0.5) { u = R2(); v = R2(); } else { const e = R2(); u = R2() < 0.5 ? e * 0.08 : 1 - e * 0.08; v = R2(); if (R2() < 0.5) [u, v] = [R2(), R2() < 0.5 ? e * 0.12 : 1 - e * 0.12]; }
      const ed = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v) * 2), nn = tkNoiseAt(u * 2, v) * 0.55 + clamp(ed * 3.2) * 0.45;
      TK.dust.push({ u, v, thr: (nn + 0.02) / 1.25, d: [R2() - 0.5, R2() - 0.5, R2() - 0.5], sp: 0.6 + R2() * 0.8, ph: R2() * 6.28, b: 0.5 + R2() }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TK.ND * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TK.ND * 3), 3));
    TK.dustP = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.0032, map: starTex0(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    TK.dustP.frustumCulled = false; G.add(TK.dustP); }
  tkBuildMound(G);
  // la fila de copias (el mismo número)
  const cmat = tkMat({ inst: true, teeth: true, map: TK.frontT, back: TK.backT }); TK.copies = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 8, 1), cmat, TK.NC); G.add(TK.copies);
  { const R3 = rng(77), a = TK.copies.userData.aTk; TK.cj = []; for (let i = 0; i < TK.NC; i++) { a.setXYZW(i, 0, (R3() - 0.5) * 0.25, R3(), 1); TK.cj.push([R3() - 0.5, R3() - 0.5, R3() - 0.5]); } a.needsUpdate = true; }
  // la cuadrícula de 100 (85 perdedores, 10 de reintegro y 5 premiados más; fijos)
  const gmat = tkMat({ inst: true, flat: true, map: TK.atlasT, back: TK.abackT, tiles: [4, 4] }); TK.grid = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 14, 7), gmat, 100); G.add(TK.grid);
  { const R4 = rng(85), idx = Array.from({ length: 100 }, (_, i) => i); for (let i = 99; i > 0; i--) { const j = Math.floor(R4() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    TK.gk = Array.from({ length: 100 }, (_, i) => ({ type: 0, o: R4(), dl: R4(), jr: (R4() - 0.5) * 0.08, jx: (R4() - 0.5) * 0.008, jz: (R4() - 0.5) * 0.006, x0: (R4() - 0.5) * 0.3, z0: (R4() - 0.5) * 0.3, y0: 0.7 + 0.5 * R4(), q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(R4() * 6.28, R4() * 6.28, R4() * 6.28)), sw: R4() * 6.28 }));
    idx.forEach((k, j) => { TK.gk[k].type = j < 85 ? 0 : j < 95 ? 1 : 2; });
    const a = TK.grid.userData.aTk; for (let i = 0; i < 100; i++) a.setXYZW(i, Math.floor(R4() * TK.NA), 0.02 + R4() * 0.1, R4(), 0.94 + 0.06 * R4()); a.needsUpdate = true; }
  // halo bajo los premiados (luz en el suelo)
  { const t = canvasTex(256, 128, (g, w, h) => { g.shadowColor = '#fff'; g.shadowBlur = 26; g.fillStyle = '#fff'; rr(g, 46, 40, w - 92, h - 80, 10); g.fill(); g.fill(); });
    TK.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 15);
    TK.halo.frustumCulled = false; TK.halo.renderOrder = 2; for (let i = 0; i < 15; i++) TK.halo.setColorAt(i, new THREE.Color(0, 0, 0)); G.add(TK.halo); }
  return G; }
// el ruido en la CPU (lineal y repetido, como lo lee la GPU; la fila 0 del lienzo es la parte de arriba de la textura)
function tkNoiseAt(s, t) { const w = 256, h = 128, N = TK.noise, x = (((s % 1) + 1) % 1) * w - 0.5, y = (1 - t) * h - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const P = (i, j) => N[(((j % h) + h) % h) * w + (((i % w) + w) % w)]; return lerp(lerp(P(x0, y0), P(x0 + 1, y0), fx), lerp(P(x0, y0 + 1), P(x0 + 1, y0 + 1), fx), fy); }
// curvatura del protagonista en la CPU (para soltar el polvo desde el papel curvado)
function tkBendXZ(x, b) { if (Math.abs(b) < 0.0005) return [x, 0]; const R = TK.W / b, a = x / R; return [R * Math.sin(a), R * (1 - Math.cos(a))]; }

// ---------------------------------------------------------------- el estado en cada fotograma
// s = { hero: { k, pos, rot, scale, bend, dissolve, dustTo, glow }, mountain, moundN, snow, dim, gold, copies, copiesAt, copiesDir, copiesRot, copiesGap, copiesN, copiesFade,
//       grid, dead, win, gridAt, gridRot }  (todo opcional; ticketsAt(t, {}) enseña solo el protagonista en (0, 1,1, 0) mirando a +z)
function ticketsAt(t, s = {}) { TK.timeU.value = t;
  // ---- el protagonista
  const h = s.hero === undefined ? {} : s.hero, hk = h ? clamp(h.k ?? 1) : 0, dis = h ? clamp(h.dissolve ?? 0) : 0, H = TK.hero, HM = TK.heroMat;
  H.visible = hk > 0.002 && dis < 0.8; const hp = h && h.pos ? h.pos : [0, 1.1, 0], hr = h && h.rot ? h.rot : [0, 0, 0], hs = h ? (h.scale ?? 1) : 1, hb = h ? (h.bend ?? 0) * 2.2 : 0;
  H.position.set(...hp); H.rotation.set(hr[0], hr[1], hr[2]); H.scale.setScalar(Math.max(0.0001, hs * (0.9 + 0.1 * hk))); H.updateMatrixWorld();
  HM.userData.U.uBend.value = hb; HM.userData.U.uDis.value = dis; HM.userData.U.uHGlow.value = h ? clamp(h.glow ?? 0) : 0; const tr = hk < 0.999; if (HM.transparent !== tr) { HM.transparent = tr; HM.needsUpdate = true; } HM.opacity = hk; HM.depthWrite = hk > 0.5;
  // ---- su polvo de oro
  const dP = TK.dustP; dP.visible = !!h && hk > 0.002 && dis > 0.001 && dis < 0.999;
  if (dP.visible) { const pa = dP.geometry.attributes.position, ca = dP.geometry.attributes.color, to = h.dustTo ? _v(...h.dustTo) : null, W2 = TK.W, H2 = TK.H, wm = H.matrixWorld, up = _v(0, 1, 0);
    const nW = _v(0, 0, 1).transformDirection(wm), xW = _v(1, 0, 0).transformDirection(wm);
    TK.dust.forEach((d, i) => { const L = to ? Math.max(0.12, 1 - d.thr) : 0.22, a = (dis - d.thr) / L; if (a < 0 || a > 1) { pa.setXYZ(i, 0, -50, 0); ca.setXYZ(i, 0, 0, 0); return; }
      const [bx, bz] = tkBendXZ((d.u - 0.5) * W2, hb), P = _v(bx, (d.v - 0.5) * H2, bz).applyMatrix4(wm), ox = d.u - 0.5;
      if (to) { const e = eio(a), C = P.clone().addScaledVector(xW, ox * 0.25 + d.d[0] * 0.1).addScaledVector(nW, d.d[2] * 0.12).addScaledVector(up, 0.06 + d.d[1] * 0.08);
        P.set((1 - e) ** 2 * P.x + 2 * (1 - e) * e * C.x + e * e * to.x, (1 - e) ** 2 * P.y + 2 * (1 - e) * e * C.y + e * e * to.y, (1 - e) ** 2 * P.z + 2 * (1 - e) * e * C.z + e * e * to.z); }
      else { const k = a * 0.05 * d.sp + a * a * 0.05 * d.sp; P.addScaledVector(xW, (ox * 0.6 + d.d[0]) * k).addScaledVector(nW, d.d[2] * k * 0.8).addScaledVector(up, (0.35 + d.d[1] * 0.5) * k); }
      P.x += Math.sin(t * 3.1 + d.ph) * 0.004 * a; P.y += Math.cos(t * 2.7 + d.ph) * 0.003 * a; pa.setXYZ(i, P.x, P.y, P.z);
      const br = d.b * 3.2 * Math.min(1, a * 10) * (to ? 1 - 0.4 * a : (1 - a) ** 1.4); ca.setXYZ(i, br, br * 0.68, br * 0.3); });
    pa.needsUpdate = true; ca.needsUpdate = true; dP.material.size = 0.0032 * hs; }
  // ---- la montaña (sube del suelo con mountain: sus décimos van encima), apagado y oro
  const mo = clamp(s.mountain ?? 0), dim = clamp(s.dim ?? 0), gold = clamp(s.gold ?? 0); TK.moundG.visible = mo > 0.002;
  TK.moundU.uDim.value = dim; TK.moundU.uGold.value = gold * (1 - 0.7 * dim);
  if (TK.moundG.visible) { const r = eio(mo); TK.moundBase.scale.y = Math.max(0.001, r); TK.moundMat.userData.U.uRise.value = r; TK.mound.count = Math.min(TK.moundN, Math.round(s.moundN ?? TK.moundN));   // (moundN: menos papelitos sueltos = más rápido)
    TK.glintP.visible = gold > 0.01; if (TK.glintP.visible) { const c = TK.glintP.geometry.attributes.color, g2 = gold * (1 - 0.8 * dim);
      TK.glints.forEach(([ph, w], i) => { const k = Math.pow(Math.max(0, Math.sin(t * w + ph)), 10) * g2 * 2.6; c.setXYZ(i, k, k * 0.7, k * 0.32); }); c.needsUpdate = true; TK.glintP.scale.y = r; } }
  // ---- la nieve de décimos
  const sn = clamp(s.snow ?? 0), S = TK.snow; S.visible = sn > 0.002;
  if (S.visible) { const rise = TK.moundG.visible ? eio(mo) : 0, onM = ss(clamp(rise * 2 - 0.5));
    TK.fl.forEach((F, i) => { const on = clamp((sn - F.h) / 0.04); if (on <= 0) { TK_m.makeScale(0, 0, 0); S.setMatrixAt(i, TK_m); return; }
      const tau = (((t + F.ph) % F.T) + F.T) % F.T, hl = F.hl * rise;
      if (tau < F.Tf) { const y = hl + F.v * (F.Tf - tau) + 0.004, x = F.xl + F.A * (Math.sin(F.w1 * tau + F.p1) - Math.sin(F.w1 * F.Tf + F.p1)), z = F.zl + F.B * (Math.sin(F.w2 * tau + F.p2) - Math.sin(F.w2 * F.Tf + F.p2));
        const rx = F.tumble ? F.r0 + F.spin * tau : 0.9 * Math.sin(F.w1 * tau + F.p1 + 1.57) + F.r0 * 0.1, rz = F.tumble ? 0.3 * Math.sin(F.w2 * tau) : 0.55 * Math.cos(F.w1 * tau + F.p1);
        TK_q.setFromEuler(TK_e.set(rx, F.y0 + 0.4 * tau, rz, 'YXZ')); const land = ss(clamp(1 - (F.Tf - tau) / 0.45)); if (land > 0) TK_q.slerp(TK_q3.copy(F.qF).slerp(F.qL, onM), land);
        TK_p.set(x, y, z); }
      else { TK_q.copy(F.qF).slerp(F.qL, onM); TK_p.set(F.xl, hl + 0.004, F.zl); }
      TK_m.compose(TK_p, TK_q, TK_s.setScalar(on)); S.setMatrixAt(i, TK_m); });
    S.instanceMatrix.needsUpdate = true; }
  // ---- la fila de copias: aparecen en cascada de delante hacia atrás (cada una sale de la anterior) y se funden en lo oscuro
  const cp = clamp(s.copies ?? 0), C = TK.copies; C.visible = cp > 0.002;
  if (C.visible) { const at = _v(...(s.copiesAt || hp)), dir = _v(...(s.copiesDir || [0, 0, -1])).normalize(), gap = s.copiesGap ?? 0.08, N = Math.min(TK.NC, s.copiesN ?? TK.NC), fl = s.copiesFade ?? 6;
    const cr = s.copiesRot || hr; TK_q.setFromEuler(TK_e.set(cr[0], cr[1], cr[2])); const side = _v(1, 0, 0).applyQuaternion(TK_q), upv = _v(0, 1, 0).applyQuaternion(TK_q);
    const aT = C.userData.aTk, aS = C.userData.aSt, Dn = 1 - Math.exp(-N * gap / fl), w = 0.08; let n = 0;
    for (let j = 0; j < N; j++) { const d = (j + 1) * gap, f = (1 - Math.exp(-d / fl)) / Dn, p = clamp((cp * (1 + w) - f) / w); if (p <= 0 || Math.exp(-d / fl) < 0.003) break;   // (las ya negras no se pintan)
      const e = eo(p), J = TK.cj[j]; TK_p.copy(at).addScaledVector(dir, d - gap * (1 - e)).addScaledVector(side, J[0] * 0.006).addScaledVector(upv, J[1] * 0.006);
      TK_q2.copy(TK_q).multiply(TK_q3.setFromAxisAngle(TK_Z, J[2] * 0.03)); TK_m.compose(TK_p, TK_q2, TK_s.setScalar(hs * (0.5 + 0.5 * e))); C.setMatrixAt(j, TK_m);
      aT.setW(j, Math.exp(-d / fl) * (0.4 + 0.6 * e)); aS.setXYZW(j, 0, 0, 0.9 * p * (1 - p) * 4 * Math.exp(-d / fl), 2); n = j + 1; }
    C.count = n; C.instanceMatrix.needsUpdate = true; aT.needsUpdate = true; aS.needsUpdate = true; C.visible = n > 0; }
  // ---- la cuadrícula de 100: caen a su sitio, 85 se apagan y arrugan, 10 brillan en plata y 5 en oro
  const gr = clamp(s.grid ?? 0), dd = clamp(s.dead ?? 0), wn = clamp(s.win ?? 0), Gm = TK.grid; Gm.visible = gr > 0.002; TK.halo.visible = Gm.visible && wn > 0.002;
  if (Gm.visible) { const c0 = _v(...(s.gridAt || [0, 0.002, 0])), gy = s.gridRot || 0, cy = Math.cos(gy), sy = Math.sin(gy), aS = Gm.userData.aSt, w = 0.3; let hi = 0;
    TK.gk.forEach((g, i) => { const col = i % 10, row = Math.floor(i / 10), p = clamp((gr * (1 + w) - g.o) / w), e = eio(p);
      const cr = g.type === 0 ? eio(clamp(dd * 1.3 - g.dl * 0.3)) : 0, wk = g.type ? wn * eo(clamp(wn * 1.4 - g.dl * 0.4)) : 0;
      const lx = (col - 4.5) * 0.17 + g.jx, lz = (row - 4.5) * 0.09 + g.jz, fx = c0.x + lx * cy + lz * sy, fz = c0.z - lx * sy + lz * cy, fy = c0.y + 0.0025;   // (el papel ondulado no se mete en el suelo)
      TK_p.set(lerp(fx + g.x0, fx, e) + Math.sin(p * 9 + g.sw) * 0.03 * (1 - p), lerp(fy + g.y0, fy, 1 - (1 - p) ** 1.6), lerp(fz + g.z0, fz, e));
      TK_q2.setFromAxisAngle(TK_Y, gy + g.jr).multiply(TK_q3.setFromAxisAngle(TK_X, -Math.PI / 2)); TK_q.copy(g.q0).slerp(TK_q2, eo(p)); TK_m.compose(TK_p, TK_q, TK_s.setScalar(clamp(p / 0.1))); Gm.setMatrixAt(i, TK_m);
      aS.setXYZW(i, cr, cr * 0.95, wk * (p >= 1 ? 1 : 0), g.type);
      if (g.type) { const k = wk * (p >= 1 ? 1 : 0), cc = g.type === 2 ? [1.0, 0.62, 0.18] : [0.75, 0.85, 1.0]; TK_m.compose(TK_p.set(fx, c0.y - 0.0015, fz), TK_q.setFromAxisAngle(TK_Y, gy + g.jr), TK_s.set(0.27, 1, 0.16));
        TK.halo.setMatrixAt(hi, TK_m); TK.halo.setColorAt(hi, _c.setRGB(cc[0] * k, cc[1] * k, cc[2] * k)); hi++; } });
    Gm.instanceMatrix.needsUpdate = true; aS.needsUpdate = true; TK.halo.instanceMatrix.needsUpdate = true; if (TK.halo.instanceColor) TK.halo.instanceColor.needsUpdate = true; }
}
// ---------------------------------------------------------------- «Lotería de Navidad»: LAS MONEDAS
// Moneda genérica de «1 €» de diseño PROPIO (nunca el de verdad): centro plateado, corona de latón dorado, Ø 23 mm × 2,3 mm, canto estriado fino.
// El relieve va dibujado en un lienzo (cara A: un «1» grande con el «€» y un anillo de 16 estrellas; cara B: un sol de rayos y un anillo de perlas)
// con desgaste: suciedad en los huecos, puntos altos pulidos y rayitas (color y rugosidad). Mesita redonda de madera oscura con tapete de
// terciopelo rojo (tapa a 0,95 m) en (0, 1,0), delante en el centro del escenario.
// coinsAt(t, s), s = { table 0–1 (la mesita), pos [x,y,z] (dónde está la pila; por defecto sobre la mesa), from [x,y,z] (de dónde salen: el décimo),
//   stack 0–1 (las 20 vuelan desde «from» y se apilan una a una), split 0–1 (0–0,5: las 14 de arriba se deslizan a pos − 8 cm en x; 0,5–1: las 6
//   de abajo a pos + 8 cm; splitL / splitR, 0–1, para moverlas por separado; gap: la separación, 0,08 m), vanish 0–1 (las 7 de arriba se deshacen en
//   polvo dorado: quedan 13), fly 0–1 (las 13 vuelan una tras otra en arco, girando, hasta «target» y desaparecen allí; en el aire crecen hasta
//   flyScale, 2 por defecto, para leerse de lejos), target [x,y,z] (por defecto, las manos del elegido: crowdSpot(); también vale un estado del
//   público { cheer, who }), rain 0–1 (lluvia de 700 monedas sobre x −3..3, z −3..−1: es el AVANCE de la lluvia, pensado para ≈ 2,9 s; al llegar a 1 quedan
//   todas en el suelo; rainScale: su tamaño, 2 por defecto, para que en planos generales se lean como monedas), floor (altura donde caen: número o
//   función (x, z) → y; 0 por defecto), dim 0–1 (el oro se apaga) }
const CN = { R: 0.0115, T: 0.0023, N: 20, NR: 700, TOP: 0.95, X: 0, Z: 1.0, RAIN_T: 2.9, SPLIT: 0.08, U: { glow: { value: new THREE.Color(3.2, 1.6, 0.35) } } };
const CN_NOISE = `float cnH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cnNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cnH(i), cnH(i + vec3(1., 0., 0.)), f.x), mix(cnH(i + vec3(0., 1., 0.)), cnH(i + vec3(1., 1., 0.)), f.x), f.y),
    mix(mix(cnH(i + vec3(0., 0., 1.)), cnH(i + vec3(1., 0., 1.)), f.x), mix(cnH(i + vec3(0., 1., 1.)), cnH(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
`;
// ---- las texturas (atlas 2048 × 1280): cara A en (512, 512), cara B en (1536, 512), radio 490 px; el canto en la franja y = 1056–1248
function CNtex() {
  const AW = 2048, AH = 1280, FR = 490, E0 = 1056, E1 = 1248, lv = v => `rgb(${v},${v},${v})`;
  const C2 = (w, h) => { const c = cnv(w, h); c.getContext('2d', { willReadFrequently: true }); return c; };      // lienzos en la CPU (rápidos de leer y de difuminar)
  const hc = C2(AW, AH), g = hc.getContext('2d'); g.fillStyle = lv(128); g.fillRect(0, 0, AW, AH);
  // relieve suave: las formas de un grupo se pintan una vez en una capa y la capa se pega dos veces (pared difuminada + meseta)
  const lay = C2(AW, AH), lg = lay.getContext('2d');
  const relief = (draw, hi = 206) => { for (const [v, b] of [[hi - 26, 2.6], [hi, 0.7]]) { lg.clearRect(0, 0, AW, AH); lg.fillStyle = lg.strokeStyle = lv(v); draw(lg); g.save(); g.filter = `blur(${b}px)`; g.drawImage(lay, 0, 0); g.restore(); } };
  const ring = (cx, rho, w, v) => { lg.clearRect(0, 0, AW, AH); lg.strokeStyle = lv(v); lg.lineWidth = w; lg.beginPath(); lg.arc(cx, 512, rho * FR, 0, 7); lg.stroke(); g.save(); g.filter = 'blur(0.9px)'; g.drawImage(lay, 0, 0); g.restore(); };
  const star = (c, x, y, r, rot, n = 5, k = 0.42) => { c.moveTo(x + Math.sin(rot) * r, y - Math.cos(rot) * r); for (let i = 1; i < 2 * n; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * k : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); };
  // cara A: «1» grande y «€» (abajo a la derecha), anillo de 16 estrellas en la corona, filete junto al listel y la junta de los dos metales
  relief(c => { c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '900 430px Inter'; c.fillText('1', 512 - 58, 512 + 156); c.font = '900 175px Inter'; c.fillText('€', 512 + 128, 512 + 156); });
  relief(c => { c.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; star(c, 512 + Math.sin(a) * 0.795 * FR, 512 - Math.cos(a) * 0.795 * FR, 0.052 * FR, a); } c.fill(); }, 200);
  ring(512, 0.877, 5, 178);
  // cara B: sol de 36 rayos, botón central con una estrella de 8 puntas grabada y anillo de 40 perlas
  relief(c => { c.beginPath(); for (let k = 0; k < 36; k++) { const a0 = k / 36 * Math.PI * 2, a1 = a0 + Math.PI / 36; c.moveTo(1536 + Math.sin(a0) * 0.15 * FR, 512 - Math.cos(a0) * 0.15 * FR);
    c.lineTo(1536 + Math.sin(a0) * 0.645 * FR, 512 - Math.cos(a0) * 0.645 * FR); c.lineTo(1536 + Math.sin(a1) * 0.645 * FR, 512 - Math.cos(a1) * 0.645 * FR); c.lineTo(1536 + Math.sin(a1) * 0.15 * FR, 512 - Math.cos(a1) * 0.15 * FR); c.closePath(); } c.fill(); }, 178);
  relief(c => { c.beginPath(); c.arc(1536, 512, 0.115 * FR, 0, 7); c.fill(); }, 204);
  lg.clearRect(0, 0, AW, AH); lg.fillStyle = lv(150); lg.beginPath(); star(lg, 1536, 512, 0.085 * FR, 0, 8, 0.45); lg.fill(); g.save(); g.filter = 'blur(0.8px)'; g.drawImage(lay, 0, 0); g.restore();
  relief(c => { c.beginPath(); for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, x = 1536 + Math.sin(a) * 0.795 * FR, y = 512 - Math.cos(a) * 0.795 * FR; c.moveTo(x + 0.024 * FR, y); c.arc(x, y, 0.024 * FR, 0, 7); } c.fill(); }, 200);
  ring(1536, 0.877, 5, 178);
  for (const cx of [512, 1536]) ring(cx, 0.7, 6, 72);
  // canto: estrías finas (128 en la vuelta: encajan sin costura)
  for (let x = 0; x < AW; x++) { const c = Math.cos(x / 16 * Math.PI * 2), v = 128 + 78 * Math.sign(c) * Math.pow(Math.abs(c), 0.55); g.fillStyle = lv(Math.round(v)); g.fillRect(x, E0, 1, E1 - E0); }
  const nrm = CNnormal(hc, 4.2);
  // desgaste: huecos (más bajos que su entorno) sucios y mates, puntos altos pulidos, manchas suaves y rayitas
  const bc = C2(AW, AH), bg = bc.getContext('2d'); bg.filter = 'blur(6px)'; bg.drawImage(hc, 0, 0);
  const sc = C2(AW, AH), sg = sc.getContext('2d'), R = rng(41); sg.lineCap = 'round';
  for (let i = 0; i < 320; i++) { const cx = i % 2 ? 512 : 1536, a = R() * 6.283, r = Math.sqrt(R()) * FR, x = cx + Math.sin(a) * r, y = 512 - Math.cos(a) * r, L = 12 + R() * 110, b = R() * 6.283;
    sg.strokeStyle = `rgba(255,255,255,${0.2 + R() * 0.6})`; sg.lineWidth = 0.6 + R() * 1.4; sg.beginPath(); sg.moveTo(x, y);
    sg.quadraticCurveTo(x + Math.cos(b) * L * 0.5 + (R() - 0.5) * 14, y + Math.sin(b) * L * 0.5 + (R() - 0.5) * 14, x + Math.cos(b) * L, y + Math.sin(b) * L); sg.stroke(); }
  const H0 = g.getImageData(0, 0, AW, AH).data, B0 = bg.getImageData(0, 0, AW, AH).data, S0 = sg.getImageData(0, 0, AW, AH).data, NZ = noise2(rng(43), 256, 160, 5);
  const cc = C2(AW, AH), cg = cc.getContext('2d'), ci = cg.createImageData(AW, AH), rc = C2(AW, AH), rg = rc.getContext('2d'), ri = rg.createImageData(AW, AH);
  const GD = [231, 192, 116], SV = [212, 211, 206]; let sd = 12345;
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) { const i = (y * AW + x) * 4, fx = x < 1024 ? 512 : 1536, d = Math.sqrt((x - fx) * (x - fx) + (y - 512) * (y - 512)) / FR;
    const silver = y < 1024 && d < 0.7, base = silver ? SV : GD, r0 = y >= 1024 ? 0.3 : silver ? 0.27 : 0.23;
    const h = H0[i] / 255, b = B0[i] / 255, cav = clamp((b - h) * 6), peak = clamp((h - b) * 5), n = NZ[((y >> 3) % 160) * 256 + ((x >> 3) % 256)] - 0.5, s = S0[i + 3] / 255;
    sd = (sd * 1103515245 + 12345) & 0x7fffffff; const fr = sd / 0x7fffffff - 0.5;
    const k = (1 - cav * 0.6) * (1 + peak * 0.12) * (1 + n * 0.16 + fr * 0.03) * (1 - s * 0.05);
    ci.data[i] = Math.min(255, base[0] * k); ci.data[i + 1] = Math.min(255, base[1] * k); ci.data[i + 2] = Math.min(255, base[2] * k); ci.data[i + 3] = 255;
    const ro = clamp(r0 + cav * 0.4 - peak * 0.1 + n * 0.14 + s * 0.14 + fr * 0.05, 0.08, 1) * 255; ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = ro; ri.data[i + 3] = 255; }
  cg.putImageData(ci, 0, 0); rg.putImageData(ri, 0, 0);
  const map = texOf(cc), rough = texOf(rc); rough.colorSpace = THREE.NoColorSpace;
  return { map, nrm, rough };
}
// mapa de normales a partir de la altura (como normalFrom, pero sin llamadas por píxel: el atlas es grande)
function CNnormal(hc, k) { const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, c = cnv(w, h), g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(w, h), D = im.data;
  for (let y = 0; y < h; y++) { const y0 = ((y + h - 1) % h) * w, y1 = ((y + 1) % h) * w, yc = y * w;
    for (let x = 0; x < w; x++) { const x0 = (x + w - 1) % w, x1 = (x + 1) % w, dx = (src[(yc + x1) * 4] - src[(yc + x0) * 4]) / 255 * k, dy = (src[(y1 + x) * 4] - src[(y0 + x) * 4]) / 255 * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (yc + x) * 4;
      D[i] = (-dx * l * 0.5 + 0.5) * 255; D[i + 1] = (dy * l * 0.5 + 0.5) * 255; D[i + 2] = (l * 0.5 + 0.5) * 255; D[i + 3] = 255; } }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
// ---- la moneda: un perfil torneado (cara B, canto, cara A); las juntas van repetidas para tener aristas y coordenadas de textura aparte.
// Las caras llevan coordenadas planas (atlas) y el canto, la franja de las estrías. lo = versión ligera (lluvia); ring = solo listel y canto (la
// moneda con otra encima: su cara no se ve, y con la profundidad logarítmica no hay descarte temprano: pintarla sería trabajo perdido)
function CNgeo(seg, lo, ring) {
  const R = CN.R, h = CN.T / 2, hf = h - 0.00015;
  let F = lo ? [[0, h - 0.00008], [0.93, h], [1, h - 0.0003]] : [[0, hf], [0.904, hf], [0.915, h - 0.00004], [0.925, h], [0.975, h], [0.99, h - 0.00008], [0.998, h - 0.0002], [1, h - 0.00032]];
  if (ring) F = F.slice(1);
  const nb = F.length, bot = F.map(([r, y]) => [r * R, -y]), top = F.slice().reverse().map(([r, y]) => [r * R, y]);
  const pts = [...bot, bot[nb - 1], top[0], ...top], np = pts.length;
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), P = g.attributes.position, UV = g.attributes.uv;
  for (let i = 0; i <= seg; i++) for (let j = 0; j < np; j++) { const k = i * np + j, x = P.getX(k), y = P.getY(k), z = P.getZ(k);
    if (j < nb) UV.setXY(k, 0.75 - x / R * 0.23926, 0.6 - z / R * 0.38281);                 // cara B (abajo)
    else if (j >= nb + 2) UV.setXY(k, 0.25 + x / R * 0.23926, 0.6 - z / R * 0.38281);       // cara A (arriba)
    else UV.setXY(k, i / seg, 0.025 + (y + h) / (2 * h) * 0.15); }                           // canto
  return g;
}
// se deshace: ruido 3D en el espacio de la moneda; lo que queda por debajo del umbral se descarta y el borde brilla (polvo dorado)
function CNdissolve(m) {
  m.onBeforeCompile = sh => { sh.uniforms.cnGlow = CN.U.glow;
    sh.vertexShader = 'attribute float aDis;\nvarying float vDis;\nvarying vec3 vLoc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDis = aDis; vLoc = position;');
    sh.fragmentShader = 'varying float vDis;\nvarying vec3 vLoc;\nuniform vec3 cnGlow;\n' + CN_NOISE + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  float cnE = 0.0; if (vDis > 0.0) { float n = cnNoise(vLoc * 1300.0) * 0.65 + cnNoise(vLoc * 4100.0) * 0.35, th = vDis * 1.2 - 0.1; if (n < th) discard; cnE = 1.0 - smoothstep(0.0, 0.07, n - th); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cnGlow * cnE * cnE;'); };
  m.customProgramCacheKey = () => 'cnDis';
}
// ---- la mesita: pie torneado de madera oscura, tablero con canto moldurado, tapete de terciopelo rojo (abombado en el borde) y un cordón dorado
function CNplanarUV(g, s) { const P = g.attributes.position, UV = g.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, P.getX(i) / s + 0.5, P.getZ(i) / s + 0.5); return g; }
function CNtable() { const G = new THREE.Group(), T = CN.TOP;
  const wt = woodTex('#2c180c', '#120802', '#523019', 9); wt.center.set(0.5, 0.5); wt.rotation = Math.PI / 2; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 1);
  const wood = new THREE.MeshStandardMaterial({ map: wt, color: 0x9a7a66, roughness: 0.34, envMapIntensity: 0.4 });
  // (sin las caras que quedan tapadas: el plato del pie bajo el tablero y el fondo del hueco bajo el terciopelo)
  const ped = lathe([[0.001, 0], [0.18, 0], [0.188, 0.01], [0.182, 0.026], [0.15, 0.04], [0.09, 0.052], [0.062, 0.075], [0.056, 0.1], [0.07, 0.118], [0.07, 0.13], [0.046, 0.15], [0.04, 0.2],
    [0.033, 0.45], [0.03, 0.62], [0.036, 0.69], [0.052, 0.71], [0.052, 0.725], [0.036, 0.745], [0.032, 0.84], [0.05, 0.86], [0.11, T - 0.05]], 48, wood); G.add(ped);
  const top = lathe([[0.001, T - 0.05], [0.205, T - 0.05], [0.232, T - 0.046], [0.243, T - 0.034], [0.244, T - 0.02], [0.238, T - 0.01], [0.226, T - 0.006], [0.214, T - 0.006], [0.211, T - 0.012]], 72, wood); G.add(top);
  // terciopelo: brillo de terciopelo (sheen) y pelo fino (mapa de relieve de ruido)
  const nc = cnv(256, 256), ng = nc.getContext('2d'), id = ng.createImageData(256, 256), NZ = noise2(rng(19), 256, 256, 6), R = rng(23);
  for (let i = 0; i < 256 * 256; i++) { const v = 196 + NZ[i] * 40 + R() * 22; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = Math.min(255, v); id.data[i * 4 + 3] = 255; } ng.putImageData(id, 0, 0);
  const vt = texOf(nc, [6, 6]);
  // (terciopelo barato: material estándar con el brillo de terciopelo a ras —más luz donde la superficie se ve de canto— en vez de «sheen»)
  const velvet = new THREE.MeshLambertMaterial({ color: 0x33060c, map: vt });
  velvet.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float g = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * 1.1; reflectedLight.directDiffuse *= 1.0 + g; reflectedLight.indirectDiffuse *= 1.0 + g; }`); };
  velvet.customProgramCacheKey = () => 'cnVelvet';
  const vel = lathe([[0, T - 0.012], [0.206, T - 0.012], [0.2105, T - 0.0075], [0.209, T - 0.003], [0.203, T - 0.0006], [0.19, T], [0, T]], 72, velvet); CNplanarUV(vel.geometry, 0.42); G.add(vel);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.2115, 0.0034, 8, 96), GOLD_M()); cord.rotation.x = Math.PI / 2; cord.position.y = T - 0.0075; cord.castShadow = true; G.add(cord);
  G.position.set(CN.X, 0, CN.Z); G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return G;
}
// ---- puntos que brillan (destellos de las monedas, polvo dorado, estelas): tamaño en metros (con un mínimo en píxeles), color HDR, suma de luz
// (cut > 0: se recorta el borde y escribe profundidad, para que el desenfoque de cámara no lo tome por fondo)
function CNpoints(n, map, cut = 0) {
  const g = new THREE.BufferGeometry(), A = { pos: new Float32Array(n * 3), size: new Float32Array(n), col: new Float32Array(n * 3), n: 0 };
  g.setAttribute('position', new THREE.BufferAttribute(A.pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(A.size, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(A.col, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, uH: { value: H * PR / 2 }, minPx: { value: 1.6 * PR }, maxPx: { value: 160 * PR }, cut: { value: cut } }, transparent: true, depthWrite: cut > 0, blending: THREE.AdditiveBlending,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aSize; attribute vec3 aCol; uniform float uH, minPx, maxPx; varying vec3 vCol;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  float px = aSize * projectionMatrix[1][1] * uH / max(1e-4, -mv.z); vCol = aCol * (px < minPx ? px * px / (minPx * minPx) : 1.0);
  gl_PointSize = clamp(px, minPx, maxPx);
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
uniform sampler2D map; uniform float cut; varying vec3 vCol;
void main(){
  #include <logdepthbuf_fragment>
  vec4 t = texture2D(map, gl_PointCoord); if (t.a < cut) discard; gl_FragColor = vec4(vCol * t.rgb * t.a, 1.0); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; p.userData = A;
  A.put = (x, y, z, s, r, gg, b) => { if (A.n >= n) return; const i = A.n++; A.pos[i * 3] = x; A.pos[i * 3 + 1] = y; A.pos[i * 3 + 2] = z; A.size[i] = s; A.col[i * 3] = r; A.col[i * 3 + 1] = gg; A.col[i * 3 + 2] = b; };
  A.begin = () => { A.n = 0; };
  A.end = () => { g.setDrawRange(0, A.n); for (const k of ['position', 'aSize', 'aCol']) g.attributes[k].needsUpdate = true; p.visible = A.n > 0; };
  return p;
}
function CNflareTex() { return canvasTex(128, 128, (g, w, h) => { const c = w / 2, r = g.createRadialGradient(c, c, 0, c, c, c); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,.55)'); r.addColorStop(0.35, 'rgba(255,255,255,.08)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  for (const [a, L, wd, op] of [[0, 1, 2.2, 0.9], [Math.PI / 2, 1, 2.2, 0.9], [Math.PI / 4, 0.55, 1.4, 0.35], [-Math.PI / 4, 0.55, 1.4, 0.35]]) { g.save(); g.translate(c, c); g.rotate(a);
    const lg = g.createLinearGradient(-c * L, 0, c * L, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${op})`); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(-c * L, -wd / 2, 2 * c * L, wd); g.restore(); } }); }
function CNdotTex() { return canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }); }

function buildCoins(parent) { const G = new THREE.Group(); parent.add(G); CN.G = G;
  const T = CNtex(); CN.texs = T;
  CN.mat = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.nrm, roughnessMap: T.rough, metalness: 1, roughness: 1, envMapIntensity: 1.35 }); CNdissolve(CN.mat);
  CN.matR = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.nrm, roughnessMap: T.rough, metalness: 1, roughness: 1, envMapIntensity: 1.6 });
  CN.table = CNtable(); G.add(CN.table); CN.tk = 1;
  // las 20 monedas de la historia (detalladas) y las de la lluvia (ligeras)
  const gh = CNgeo(96, false); CN.dis = new THREE.InstancedBufferAttribute(new Float32Array(CN.N), 1); gh.setAttribute('aDis', CN.dis);
  CN.hero = new THREE.InstancedMesh(gh, CN.mat, CN.N); CN.hero.castShadow = CN.hero.receiveShadow = true; CN.hero.frustumCulled = false; G.add(CN.hero);
  const gr = CNgeo(96, false, true); gr.setAttribute('aDis', new THREE.InstancedBufferAttribute(new Float32Array(CN.N), 1));      // las tapadas: solo listel y canto
  CN.heroR = new THREE.InstancedMesh(gr, CN.mat, CN.N); CN.heroR.castShadow = CN.heroR.receiveShadow = true; CN.heroR.frustumCulled = false; G.add(CN.heroR);
  CN.st = Array.from({ length: CN.N }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 0, dis: 0 }));
  CN.rain = new THREE.InstancedMesh(CNgeo(20, true), CN.matR, CN.NR); CN.rain.castShadow = true; CN.rain.receiveShadow = true; CN.rain.frustumCulled = false; G.add(CN.rain);
  // sombra de contacto (oclusión) bajo la moneda de abajo de cada montón
  const bt = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,0.75)'); r.addColorStop(0.42, 'rgba(0,0,0,0.6)'); r.addColorStop(0.62, 'rgba(0,0,0,0.22)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const bgeo = new THREE.PlaneGeometry(1, 1); bgeo.rotateX(-Math.PI / 2);
  CN.blob = new THREE.InstancedMesh(bgeo, new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), CN.N); CN.blob.frustumCulled = false; CN.blob.renderOrder = 2; G.add(CN.blob);
  CN.glint = CNpoints(CN.N + CN.NR + 40, CNflareTex()); G.add(CN.glint);
  CN.dust = CNpoints(900, CNdotTex(), 0.3); G.add(CN.dust);
  // azar fijo de cada moneda: desplazamiento en la pila, giro, eje y vueltas del vuelo, separación al salir del décimo
  const R = rng(77); CN.h = Array.from({ length: CN.N }, () => ({ jx: (R() - 0.5) * 0.0008, jz: (R() - 0.5) * 0.0008, yaw: R() * 6.283, ax: R() * 6.283, turns: 2 + 2 * Math.floor(R() * 2),
    bx: (R() - 0.5) * 2, bz: (R() - 0.5) * 2, jx2: (R() - 0.5) * 0.0008, jz2: (R() - 0.5) * 0.0008, sg: R() < 0.5 ? -1 : 1, sp: R(), dust: rng(100 + Math.floor(R() * 1e6)) }));
  for (const c of CN.h) { c.D = Array.from({ length: 60 }, () => { const r = c.dust; return [Math.sqrt(r()) * CN.R, r() * 6.283, (r() - 0.5) * CN.T, r(), 0.6 + r() * 0.9, (r() - 0.5) * 2, r() * 6.283, 0.4 + r() * 0.9]; }); }
  for (const i of [5, 12, 19]) CN.h[i].yaw = (CN.h[i].yaw - Math.PI) * 0.03;      // la de arriba de cada montón, con el «1 €» de cara (mirando desde +z)
  const Q = rng(91); CN.r = Array.from({ length: CN.NR }, () => { const u = Q(), v = Q(), ax = Q() * 6.283;
    return { x: (u + Q() + Q() - 1.5) / 1.5 * 3.2, z: -2 + (v + Q() - 1) * 1.05, y0: 8.8 + Q() * 1.6, vt: 9 + Q() * 3, del: Math.pow(Q(), 0.8) * 0.8, axx: Math.cos(ax), axz: Math.sin(ax), w: 9 + Q() * 14,
      flip: Q() < 0.5 ? 0 : 1, yaw: Q() * 6.283, vx: (Q() - 0.5) * 0.7, vz: (Q() - 0.5) * 0.5, wa: Q() * 6.283, b1: 0.03 + Q() * 0.05, sp: Q() }; });
  CN.floorKey = null; return G;
}
const CNV = { p: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), pos: new THREE.Vector3(), from: new THREE.Vector3(), tgt: new THREE.Vector3(),
  n: new THREE.Vector3(), v: new THREE.Vector3(), l: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), ax: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4(), cam: new THREE.Vector3(), key: new THREE.Vector3(), h: new THREE.Vector3(), zero: new THREE.Matrix4().makeScale(0, 0, 0) };
// un destello va un poco por delante de su moneda (hacia la cámara) para que la propia moneda no lo tape
function CNglint(G, p, s, r, g, b) { CNV.h.subVectors(CNV.cam, p).normalize().multiplyScalar(0.02).add(p); G.put(CNV.h.x, CNV.h.y, CNV.h.z, s, r, g, b); }
// fundido de la mesa (solo cambia los materiales cuando cambia k)
function CNfade(G, k) { G.traverse(o => { if (!o.material) return; const m = o.material; m.transparent = k < 0.999; m.opacity = k; m.depthWrite = k > 0.5; }); }
// destello de una moneda: cuánto refleja la luz principal (o la del techo) hacia la cámara según hacia dónde mira su cara (n)
function CNspark(p, n, sharp) { const V = CNV; V.v.subVectors(V.cam, p).normalize(); V.l.subVectors(V.key, p).normalize().add(V.v).normalize();
  const a = Math.abs(n.dot(V.l)), b = Math.abs(n.dot(V.h.copy(V.v).add(V.up).normalize())); return Math.pow(a, sharp) + 0.5 * Math.pow(b, sharp * 1.5); }
// altura del suelo de la lluvia (número o función), calculada una vez por moneda
function CNfloor(f) { if (f === CN.floorKey) return; CN.floorKey = f; const g = 9.8;
  for (const c of CN.r) { c.yg = typeof f === 'function' ? f(c.x, c.z) : (f ?? 0); const dh = Math.max(0.01, c.y0 - c.yg - CN.T / 2); c.tf = c.vt / g * Math.acosh(Math.exp(dh * g / (c.vt * c.vt))); } }

function coinsAt(t, s) { const V = CNV, N = CN.N, Tk = CN.T;
  cam.getWorldPosition(V.cam); V.key.copy(S.L && S.L.key.intensity > 0 ? S.L.key.position : V.a.set(-3, 9, 6));
  // la mesa
  const tk = clamp(s.table ?? 1); CN.table.visible = tk > 0.002; if (Math.abs(tk - CN.tk) > 1e-4) { CN.tk = tk; CNfade(CN.table, tk); }
  const dim = clamp(s.dim ?? 0); CN.mat.color.setScalar(1 - 0.78 * dim); CN.matR.color.setScalar(1 - 0.78 * dim); const gk = 1 - dim;
  const pos = Array.isArray(s.pos) ? V.pos.set(s.pos[0], s.pos[1], s.pos[2]) : V.pos.set(CN.X, CN.TOP, CN.Z);
  const from = Array.isArray(s.from) ? V.from.set(s.from[0], s.from[1], s.from[2]) : V.from.copy(pos).add(V.a.set(0, 0.22, 0));
  const fly = clamp(s.fly ?? 0), vanish = clamp(s.vanish ?? (fly > 0 ? 1 : 0)), split = clamp(s.split ?? 0), gap = s.gap ?? CN.SPLIT, fsc = s.flyScale ?? 2;
  const sL = clamp(s.splitL ?? split * 2), sR = clamp(s.splitR ?? split * 2 - 1), stack = clamp(s.stack ?? (sL > 0 || sR > 0 || vanish > 0 || fly > 0 ? 1 : 0));
  // a dónde vuelan: un punto, o las manos del elegido (crowdSpot con el estado del público)
  if (Array.isArray(s.target)) V.tgt.set(s.target[0], s.target[1], s.target[2]);
  else if (typeof crowdSpot === 'function') V.tgt.copy(crowdSpot(s.target && typeof s.target === 'object' ? s.target : (window.LAB && typeof labOf === 'function' ? labOf(t).crowd : undefined)));
  else V.tgt.set(0, 0.6, 9);
  const G = CN.glint.userData, D = CN.dust.userData; G.begin(); D.begin();
  // ---- las 20 monedas de la historia
  const DS = 0.3, FD = 0.32;
  for (let i = 0; i < N; i++) { const c = CN.h[i]; let vis = true, dis = 0, sc = 1, flying = false;
    V.p.set(pos.x + c.jx, pos.y + (i + 0.5) * Tk - 0.0002, pos.z + c.jz); V.q.setFromAxisAngle(V.up, c.yaw);
    // 1) salen del décimo y se apilan una a una (arco con un poco de vuelo hacia un lado; giran en el aire y caen planas)
    const a0 = i * (1 - DS) / (N - 1), u = clamp((stack - a0) / DS);
    if (u <= 0) vis = false;
    else if (u < 1) { const e = 1 - (1 - u) * (1 - u); V.c.set((from.x + V.p.x) / 2 + c.bx * 0.045, Math.max(from.y, V.p.y) + 0.07, (from.z + V.p.z) / 2 + c.bz * 0.03);
      V.a.copy(from).multiplyScalar((1 - e) * (1 - e)).addScaledVector(V.c, 2 * e * (1 - e)).addScaledVector(V.p, e * e); V.p.copy(V.a);
      V.ax.set(Math.cos(c.ax), 0, Math.sin(c.ax)); V.q2.setFromAxisAngle(V.ax, (1 - e) * Math.PI * c.turns); V.q.premultiply(V.q2); sc = eo(clamp(u / 0.22)); flying = true; }
    // 2) el reparto: las 14 de arriba se deslizan a la izquierda (se salen de la pila y caen a la mesa), las 6 de abajo a la derecha
    if (vis && i >= 6 && sL > 0) { const l = i - 6, w = eio(clamp((sL - l * 0.012) / (1 - 13 * 0.012))), dx = gap * w, y1 = pos.y + (l + 0.5) * Tk - 0.0002;
      const drop = clamp((dx - CN.R * 1.05) / 0.022); V.p.x = lerp(V.p.x, pos.x - gap + c.jx2, w); V.p.z = lerp(V.p.z, pos.z + c.jz2, w);
      V.p.y = lerp(V.p.y, y1, drop * drop); V.q.setFromAxisAngle(V.up, c.yaw + 0.25 * c.sg * w); }
    if (vis && i < 6 && sR > 0) { const w = eio(clamp((sR - i * 0.02) / 0.9)); V.p.x = lerp(V.p.x, pos.x + gap + c.jx2, w); V.p.z = lerp(V.p.z, pos.z + c.jz2, w); V.q.setFromAxisAngle(V.up, c.yaw - 0.2 * c.sg * w); }
    // 3) las 7 de arriba se deshacen en polvo dorado (de arriba abajo)
    if (vis && i >= 13 && vanish > 0) { const k = 19 - i, a = k * 0.085, w = (vanish - a) / 0.42; dis = clamp(w);
      if (dis >= 1) vis = false; else { V.p.y += 0.0012 * dis; sc *= 1 - 0.08 * dis; }
      // polvo: cada mota nace cuando el frente pasa por ella y sube girando
      for (let j = 0; j < 60; j++) { const d = c.D[j], b = d[3] * 0.85, age = (w - b) / (0.55 * d[7]); if (age <= 0 || age >= 1) continue;
        const r = d[0] + age * 0.012 * d[4], an = d[1] + age * d[5] * 2.5, x = pos.x + c.jx + Math.cos(an) * r, z = pos.z + c.jz + Math.sin(an) * r, y = pos.y + (i + 0.5) * Tk + d[2] + age * 0.05 * d[4] + age * age * 0.03;
        const f = (1 - age) * (1 - age) * (0.6 + 0.4 * Math.sin(t * 13 + d[6] * 7)); D.put(x, y, z, 0.0006 + 0.0008 * d[7], 5 * f * gk, 3.2 * f * gk, 1.0 * f * gk); } }
    // 4) las 13 que quedan vuelan una tras otra en arco hasta el elegido, girando, y desaparecen allí con un chispazo
    if (vis && i <= 12 && fly > 0) { const k = 12 - i, a = k * 0.05, wr = (fly - a) / FD, w = clamp(wr);
      if (wr > 0.9) { const bb = (wr - 0.9) / 0.35; if (bb < 1) for (let j = 0; j < 10; j++) { const d = c.D[j], r = 0.03 + bb * 0.16 * d[4], an = d[1], el = d[5] * 1.2, f = (1 - bb) * (1 - bb);
        D.put(V.tgt.x + Math.cos(an) * Math.cos(el) * r, V.tgt.y + Math.sin(el) * r + 0.05 * bb, V.tgt.z + Math.sin(an) * Math.cos(el) * r, 0.012, 4 * f * gk, 2.6 * f * gk, 0.8 * f * gk); } }
      if (w >= 1) vis = false;
      else if (w > 0) { V.a.copy(V.p); const dist = V.a.distanceTo(V.tgt), uh = w * w * (3 - 2 * w) * 0.3 + w * 0.7, hh = 0.2 + 0.075 * dist;
        const path = (q, out) => out.lerpVectors(V.a, V.tgt, q).setY(lerp(V.a.y, V.tgt.y, q) + 4 * hh * q * (1 - q));
        path(uh, V.p); V.ax.subVectors(V.tgt, V.a).setY(0); if (V.ax.lengthSq() < 1e-8) V.ax.set(1, 0, 0); V.ax.normalize(); V.ax.set(-V.ax.z, 0, V.ax.x); V.q2.setFromAxisAngle(V.ax, uh * Math.PI * 2 * 3.0 + c.sp); V.q.premultiply(V.q2);
        sc = (w > 0.86 ? Math.max(0.0001, 1 - (w - 0.86) / 0.14) : 1) * lerp(1, fsc, ss(clamp(w / 0.25))); flying = true;   // crece un poco en el aire (se lee de lejos)
        // estela: la moneda un instante antes
        for (let j = 1; j <= 14; j++) { const q = Math.max(0, uh - j * 0.011); path(q, V.b); const f = (1 - j / 15) * 0.8 * clamp(w / 0.08) * Math.min(1, sc); D.put(V.b.x, V.b.y, V.b.z, 0.016 * (1 - j / 17), 2.4 * f * gk, 1.5 * f * gk, 0.5 * f * gk); } } }
    // la moneda
    { const o = CN.st[i]; o.p.copy(V.p); o.q.copy(V.q); o.s = vis ? Math.max(0.0001, sc) : 0; o.dis = dis; CN.dis.array[i] = dis; }
    if (vis && flying) { V.n.set(0, 1, 0).applyQuaternion(V.q); const sp = CNspark(V.p, V.n, 60), d = V.p.distanceTo(V.cam), fk = clamp((d - 0.6) / 1.5) * sc;
      if (fk > 0.01) CNglint(G, V.p, 0.045 + 0.06 * sp, (1.2 + 7 * sp) * fk * gk, (0.85 + 5 * sp) * fk * gk, (0.35 + 2.2 * sp) * fk * gk); }
    // sombra de contacto: solo la moneda que toca la mesa
    const hgt = V.p.y - Tk / 2 - pos.y, bk = vis ? clamp(1 - Math.abs(hgt) / 0.003) * sc : 0;
    CN.blob.setMatrixAt(i, V.m.compose(V.b.set(V.p.x, pos.y + 0.0003, V.p.z), V.q2.identity(), V.s.set(CN.R * 2.9 * bk + 1e-5, 1, CN.R * 2.9 * bk + 1e-5)));
  }
  // las que tienen otra entera apoyada encima (plana, centrada a menos del ancho del listel) van sin caras
  const flat = q => 1 - 2 * (q.x * q.x + q.z * q.z) > 0.9999, Z0 = V.zero;
  for (let i = 0; i < N; i++) { const a = CN.st[i]; let cov = false;
    if (Math.abs(a.s - 1) < 1e-3 && flat(a.q)) for (let j = 0; j < N && !cov; j++) { const b = CN.st[j]; if (j === i || Math.abs(b.s - 1) > 1e-3 || b.dis > 0 || !flat(b.q)) continue;
      cov = Math.abs(b.p.y - a.p.y - Tk) < 0.0004 && Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) < 0.00085; }
    V.m.compose(a.p, a.q, V.s.setScalar(a.s)); CN.hero.setMatrixAt(i, cov ? Z0 : V.m); CN.heroR.setMatrixAt(i, cov ? V.m : Z0); }
  CN.hero.instanceMatrix.needsUpdate = true; CN.heroR.instanceMatrix.needsUpdate = true; CN.dis.needsUpdate = true; CN.blob.instanceMatrix.needsUpdate = true;
  // ---- la lluvia: cada moneda cae con rozamiento del aire (velocidad límite), girando sin parar, toca el suelo plana, bota un poco y se queda
  const rain = clamp(s.rain ?? 0); CN.rain.visible = rain > 0;
  if (rain > 0) { CNfloor(s.floor); const g = 9.8, tau0 = rain * CN.RAIN_T, rsc = s.rainScale ?? 2;
    for (let i = 0; i < CN.NR; i++) { const c = CN.r[i], tau = tau0 - c.del; let vis = tau > 0;
      if (vis) { if (tau < c.tf) { const y = c.y0 - c.vt * c.vt / g * Math.log(Math.cosh(g * tau / c.vt)), dt = tau - c.tf; V.p.set(c.x + c.vx * dt, y, c.z + c.vz * dt);
          V.q.setFromAxisAngle(V.up, c.yaw); V.ax.set(c.axx, 0, c.axz); V.q2.setFromAxisAngle(V.ax, c.w * (c.tf - tau) + c.flip * Math.PI); V.q.multiply(V.q2); }
        else { const tp = tau - c.tf, d1 = 2 * Math.sqrt(2 * c.b1 / g), b2 = c.b1 * 0.2, d2 = 2 * Math.sqrt(2 * b2 / g);
          const by = tp < d1 ? c.b1 * 4 * (tp / d1) * (1 - tp / d1) : tp < d1 + d2 ? b2 * 4 * ((tp - d1) / d2) * (1 - (tp - d1) / d2) : 0;
          V.p.set(c.x, c.yg + Tk / 2 * rsc + by, c.z); const wob = 0.4 * Math.exp(-6 * tp) * Math.sin(20 * tp);
          V.q.setFromAxisAngle(V.up, c.yaw); V.ax.set(Math.cos(c.wa), 0, Math.sin(c.wa)); V.q2.setFromAxisAngle(V.ax, wob + c.flip * Math.PI); V.q.multiply(V.q2); } }
      V.s.setScalar(vis ? rsc : 0); CN.rain.setMatrixAt(i, V.m.compose(V.p, V.q, V.s));
      if (vis && gk > 0.01) { V.n.set(0, 1, 0).applyQuaternion(V.q); const sp = CNspark(V.p, V.n, 40) * (0.75 + 0.25 * Math.sin(t * 9 + c.sp * 30));
        if (sp > 0.04) CNglint(G, V.p, (0.05 + 0.06 * sp) * rsc, 5 * sp * gk, 3.4 * sp * gk, 1.2 * sp * gk); } }
    CN.rain.instanceMatrix.needsUpdate = true; }
  G.end(); D.end();
}
// ---------------------------------------------------------------- «Lotería de Navidad»: EL PATIO DE BUTACAS
// La sala delante del escenario: moqueta con pendiente (y = −1,1 junto al escenario, sube ≈ 1 m hacia el fondo), 14 filas × 22 butacas de terciopelo
// rojo en arco (instanciadas), muñecos blancos sencillos (cabeza redonda, cuerpo grueso, sin cara) sentados en ≈ 80 % de las butacas (instanciados,
// 5 posturas), paredes de tela con pilastras doradas y apliques de luz cálida, anfiteatro al fondo. Un foco cálido desde arriba elige a UNO (fila 6,
// butaca 9 por defecto; se cuenta desde 0: fila 0 = la primera junto al escenario, butaca 0 = la de la izquierda mirando al escenario, x < 0) y el
// resto se queda en sombra.
// crowdAt(t, s), s = { k 0–1 (la sala visible y encendida), spot 0–1 (0–0,6: el foco aparece y busca hasta pararse en el elegido; 0,6–1: lo
//   ilumina y la sala se apaga), cheer 0–1 (el elegido se levanta 0–0,45, levanta los brazos 0,3–0,75 y los agita después), who [fila, butaca] }
// crowdSpot(s?) → posición (mundo) de las manos del elegido en ese estado (por defecto con los brazos arriba): el «target» de las monedas.
// La luz de la sala (ambiente cálido, apliques, el foco y el «apagarse») va dentro de los materiales de la sala: luces baratas, solo difusas, sin
// luces de three.js. Materiales Lambert (con la profundidad logarítmica se pinta todo lo tapado: la sala tiene que ser barata por píxel).
const CR = { ROWS: 14, SEATS: 22, PITCH: 0.56, Z0: 4.95, DZ: 0.84, ZC: -22, FL: -1.1, RZ0: 4.3, RAKE: 0.085, XW: 8.2, ZB: 17.7, NL: 10, FS: 0.92, who: [6, 9],
  U: { house: { value: new THREE.Color(0, 0, 0) }, dim: { value: 1 }, sp: { value: new THREE.Vector3(0, 9, 10) }, sd: { value: new THREE.Vector3(0, -1, 0) }, sa: { value: new THREE.Vector2(0.99, 0.995) },
    sc: { value: new THREE.Color(0, 0, 0) }, lp: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) }, lc: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) } },
  W: { sp: new THREE.Vector3(0, 9, 10), sd: new THREE.Vector3(0, -1, 0), lp: [] } };
const CRfloorY = z => CR.FL + Math.max(0, z - CR.RZ0) * CR.RAKE;
// butaca (fila r, número j) → [x, y, z, giro]: filas en arco alrededor de (0, ZC), mirando al escenario
function CRseat(r, j) { const R = CR.Z0 + r * CR.DZ - CR.ZC, a = (j - (CR.SEATS - 1) / 2) * CR.PITCH / R, z = CR.ZC + R * Math.cos(a); return [R * Math.sin(a), CRfloorY(z), z, a]; }
// ---- la luz de la sala dentro de los materiales (posiciones ya en el espacio de la cámara): ambiente cálido, apliques (difusos), el foco que
// elige a uno y «crDim», que apaga todo lo demás. crVel: brillo de terciopelo a ras (más luz donde la superficie se ve de canto)
const CR_FRAG = `
{ vec3 crPv = - vViewPosition, crV = normalize(vViewPosition), crBD = BRDF_Lambert(material.diffuseColor);
  float crG = 1.0 + crVel * pow(1.0 - clamp(dot(normal, crV), 0.0, 1.0), 3.0);
  reflectedLight.directDiffuse *= crDim * crG; reflectedLight.indirectDiffuse *= crDim * crG; reflectedLight.directSpecular *= crDim; reflectedLight.indirectSpecular *= crDim;
  reflectedLight.indirectDiffuse += crHouse * crBD * crG;
  for (int i = 0; i < CR_NL; i++) { vec3 L = crLp[i] - crPv; float d2 = dot(L, L); if (d2 < 30.0) { float at = 1.0 / (1.0 + d2 * 0.45); at *= at * (1.0 - d2 / 30.0);
    reflectedLight.directDiffuse += crLc[i] * (at * max(dot(normal, L * inversesqrt(max(d2, 1e-4))), 0.0)) * crBD; } }
  vec3 crL = normalize(crSp - crPv); float crC = smoothstep(crSa.x, crSa.y, dot(-crL, crSd));
  if (crC > 0.0) { reflectedLight.directDiffuse += crSc * (crC * max(dot(normal, crL), 0.0)) * crBD * crG;
    reflectedLight.directSpecular += crSc * (crC * pow(max(dot(normal, normalize(crL + crV)), 0.0), 30.0) * 0.04); }
}`;
function CRpatch(m, vel = 0) {
  m.onBeforeCompile = sh => { const U = CR.U; Object.assign(sh.uniforms, { crHouse: U.house, crDim: U.dim, crSp: U.sp, crSd: U.sd, crSa: U.sa, crSc: U.sc, crLp: U.lp, crLc: U.lc, crVel: { value: vel } });
    sh.fragmentShader = `#define CR_NL ${CR.NL}\nuniform vec3 crHouse, crSp, crSd, crSc; uniform float crDim, crVel; uniform vec2 crSa; uniform vec3 crLp[CR_NL]; uniform vec3 crLc[CR_NL];\n` +
      sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + CR_FRAG); };
  m.customProgramCacheKey = () => 'crowd'; return m;
}
const CRlam = (o, vel = 0) => CRpatch(new THREE.MeshLambertMaterial(o), vel);
// las luces baratas, del mundo a la cámara que de verdad pinta (justo antes de cada render de la escena)
const _crA = new THREE.Vector3();
function CRview(c) { const U = CR.U, M = c.matrixWorldInverse; U.sp.value.copy(CR.W.sp).applyMatrix4(M); U.sd.value.copy(CR.W.sd).transformDirection(M);
  CR.W.lp.forEach((p, i) => U.lp.value[i].copy(p).applyMatrix4(M)); }
// ---- un muñeco blanco articulado (cápsulas y esferas gruesas): cadera, pecho, cuello, hombros, codos, manos, caderas, rodillas, pies. lo = ligero
function CRfig(m, lo) { const g = new THREE.Group(), J = {}, rs = lo ? 8 : 16, cs = lo ? 2 : 5;
  const cap = (r, l, sx = 1, sz = 1) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, cs, rs), m); c.scale.set(sx, 1, sz); return c; };
  const ball = (r, sx, sy, sz) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, lo ? 12 : 26, lo ? 8 : 18), m); b.scale.set(sx, sy, sz); return b; };
  const piv = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  J.hip = piv(g, 0, 0.93, 0); J.hip.add(ball(0.165, 1.2, 0.78, 0.92));
  J.chest = piv(J.hip, 0, 0.04, 0); const tor = cap(0.175, 0.24, 1.15, 0.8); tor.position.y = 0.29; J.chest.add(tor);
  J.neck = piv(J.chest, 0, 0.58, 0); const nk = cap(0.06, 0.06); nk.position.y = 0.03; J.neck.add(nk); J.head = ball(0.14, 0.95, 1.05, 1); J.head.position.y = 0.18; J.neck.add(J.head);
  for (const sd of [-1, 1]) { const k = sd < 0 ? 'L' : 'R';
    const sh = piv(J.chest, sd * 0.215, 0.49, 0), ua = cap(0.07, 0.2); ua.position.y = -0.13; sh.add(ua);
    const el = piv(sh, 0, -0.27, 0), fa = cap(0.064, 0.18); fa.position.y = -0.12; el.add(fa);
    const hd = piv(el, 0, -0.26, 0); hd.add(ball(0.068, 0.9, 1.05, 0.75));
    const hp = piv(J.hip, sd * 0.1, -0.02, 0), th = cap(0.095, 0.3); th.position.y = -0.21; hp.add(th);
    const kn = piv(hp, 0, -0.42, 0), sn = cap(0.078, 0.3); sn.position.y = -0.21; kn.add(sn);
    const ft = piv(kn, 0, -0.43, 0), fo = cap(0.062, 0.1); fo.rotation.x = Math.PI / 2; fo.position.set(0, -0.01, -0.06); ft.add(fo);
    Object.assign(J, { ['sh' + k]: sh, ['el' + k]: el, ['h' + k]: hd, ['hp' + k]: hp, ['kn' + k]: kn }); }
  g.scale.setScalar(CR.FS); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.userData.J = J; return g; }
// posturas sentadas: ch = pecho hacia atrás, n = cabeza (x arriba, y gira, z ladea), s = hombro (x adelante, z abierto), e = codo; r* = brazo derecho distinto
const CR_POSES = [{ ch: 0.12, nx: 0.04, ny: 0, nz: 0, sx: 0.34, sz: 0.1, ex: 1.15 }, { ch: 0.16, nx: 0, ny: 0.16, nz: 0.06, sx: 0.12, sz: 0.36, ex: 1.35 },
  { ch: -0.06, nx: 0.12, ny: -0.1, nz: 0, sx: 0.55, sz: 0.16, ex: 1.5 }, { ch: 0.22, nx: 0.08, ny: -0.34, nz: -0.05, sx: 0.14, sz: 0.34, ex: 1.3 },
  { ch: 0.1, nx: 0.1, ny: 0.12, nz: 0.12, sx: 0.34, sz: 0.1, ex: 1.15, rsx: 0.95, rsz: 0.12, rex: 2.35 }];
function CRsit(J, v) { const P = CR_POSES[v];
  J.hip.position.set(0, 0.6, 0.02); J.hip.rotation.set(0, 0, 0); J.chest.rotation.set(P.ch, 0, 0); J.neck.rotation.set(P.nx, P.ny, P.nz);
  for (const sd of [-1, 1]) { const k = sd < 0 ? 'L' : 'R', R = sd > 0 && P.rsx !== undefined;
    J['hp' + k].rotation.set(1.5, 0, sd * 0.05); J['kn' + k].rotation.set(-1.45, 0, 0);
    J['sh' + k].rotation.set(R ? P.rsx : P.sx, 0, sd * (R ? P.rsz : P.sz)); J['el' + k].rotation.set(R ? P.rex : P.ex, 0, 0); } }
// el elegido: de sentado a de pie (0–0,45) y con los brazos arriba (0,3–0,75); al final los agita (con t)
function CRcheer(J, c, t) { const up = eio(clamp(c / 0.45)), arms = eio(clamp((c - 0.3) / 0.45)), wave = clamp((c - 0.72) / 0.28);
  CRsit(J, 0); J.hip.position.set(0, lerp(0.6, 0.93, up) + 0.022 * wave * Math.abs(Math.sin(t * 6.5)), lerp(0.02, -0.14, up));
  J.chest.rotation.set(lerp(0.12, -0.04, up), 0, 0); J.neck.rotation.set(lerp(0.04, 0.3, arms), 0, 0);
  for (const sd of [-1, 1]) { const k = sd < 0 ? 'L' : 'R', ph = t * 7.5 + (sd < 0 ? 0 : 1.9);
    J['hp' + k].rotation.set(lerp(1.5, 0, up), 0, sd * lerp(0.05, 0.03, up)); J['kn' + k].rotation.set(lerp(-1.45, 0, up), 0, 0);
    J['sh' + k].rotation.set(lerp(0.34, Math.PI * 0.96, arms) + 0.1 * wave * Math.sin(ph), 0, sd * (lerp(0.1, 0.42, arms) + 0.1 * wave * Math.sin(ph + 1.1)));
    J['el' + k].rotation.set(lerp(1.15, 0.28, arms), 0, 0); } }
// la geometría de un muñeco sentado (postura v), toda en una pieza para instanciar
function CRbake(v) { const f = CRfig(null, true); CRsit(f.userData.J, v); f.updateMatrixWorld(true); const parts = [];
  f.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.deleteAttribute('uv'); parts.push(g); }); return mergeGeometries(parts); }
// caja redondeada ligera (w en x, h en y, d en z)
function CRrb(w, h, d, r) { const b = Math.min(r, d * 0.45), s = rrShape(w - 2 * b, h - 2 * b, Math.max(0.002, Math.min(r, (w - 2 * b) / 2, (h - 2 * b) / 2)));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -(d - 2 * b) / 2); return g; }
const CRmerge = gs => mergeGeometries(gs.map(g => g.index ? g.toNonIndexed() : g));
// ---- lienzos: moqueta (granate con un dibujo de rombos), tela de las paredes y frente del anfiteatro
function CRcarpet() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3b0d12'; g.fillRect(0, 0, w, h); const R = rng(5);
  g.strokeStyle = 'rgba(150,70,40,0.18)'; g.lineWidth = 2; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256); g.moveTo(i * 64 + 256, 0); g.lineTo(i * 64, 256); g.stroke(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? `rgba(0,0,0,${0.05 + R() * 0.1})` : `rgba(140,50,45,${0.04 + R() * 0.08})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } }); }
function CRfabric() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#34090e'; g.fillRect(0, 0, w, h); const R = rng(9);
  for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '120,30,40'},${0.04 + R() * 0.08})`; g.fillRect(x, 0, 1 + R() * 2, h); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + R() * 0.06})`; g.fillRect(R() * w, R() * h, 1, 2 + R() * 4); } }); }
function CRparapet() { return canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#5a1018'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { const x = i * 128 + 10; g.strokeStyle = '#c9973f'; g.lineWidth = 5; rr(g, x, 18, 108, 92, 14); g.stroke(); g.strokeStyle = 'rgba(255,220,150,0.35)'; g.lineWidth = 2; rr(g, x + 8, 26, 92, 76, 10); g.stroke(); } }); }

function buildCrowd(parent) { const G = new THREE.Group(); parent.add(G); CR.G = G; const R = rng(31);
  // materiales (todos con la luz de la sala)
  CR.velM = CRlam({ color: 0x7e1220 }, 1.5); CR.woodM = CRlam({ color: 0x2b1810 }); CR.figM = CRlam({ color: 0xe6e1d9 });
  CR.chM = CRlam({ color: 0xf0ece6, emissive: 0xffe2bd, emissiveIntensity: 0 });
  const ct = CRcarpet(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(9, 8); CR.floorM = CRlam({ map: ct }, 0.8);
  const ft = CRfabric(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(10, 4); CR.wallM = CRlam({ map: ft }, 1.0);
  CR.goldM = CRpatch(GOLD_M()); CR.darkM = CRlam({ color: 0x0b0607 });
  const pt = CRparapet(); pt.wrapS = THREE.RepeatWrapping; pt.repeat.set(5, 1); CR.parM = CRlam({ map: pt });
  // la moqueta (llano junto al escenario y pendiente hasta el fondo)
  { const L = CR.ZB - STG.Z1, g = new THREE.PlaneGeometry(2 * CR.XW, L, 1, 60); g.rotateX(-Math.PI / 2); g.translate(0, 0, STG.Z1 + L / 2); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, CRfloorY(P.getZ(i))); g.computeVertexNormals(); const f = new THREE.Mesh(g, CR.floorM); f.receiveShadow = true; G.add(f); }
  // paredes de tela con pilastras doradas y zócalo de madera, techo oscuro, fondo y anfiteatro
  const A = GAcc();
  for (const sx of [-1, 1]) { const w = new THREE.PlaneGeometry(CR.ZB - STG.Z1, 9.6); w.rotateY(-sx * Math.PI / 2); w.translate(sx * CR.XW, 3.7, (CR.ZB + STG.Z1) / 2); A.add(CR.wallM, w);
    for (let z = 4.6; z < CR.ZB - 0.5; z += 2.55) { A.box(CR.goldM, 0.12, 9.6, 0.16, sx * (CR.XW - 0.06), 3.7, z); A.box(CR.woodM, 0.06, 1.0, 2.43, sx * (CR.XW - 0.03), CRfloorY(z + 1.275) + 0.5, z + 1.275); } }
  { const w = new THREE.PlaneGeometry(2 * CR.XW, 9.6); w.rotateY(Math.PI); w.translate(0, 3.7, CR.ZB); A.add(CR.wallM, w);
    const c = new THREE.PlaneGeometry(2 * CR.XW, CR.ZB - STG.Z1); c.rotateX(Math.PI / 2); c.translate(0, 8.5, (CR.ZB + STG.Z1) / 2); A.add(CR.darkM, c); }
  const BZ = CR.ZB - 2.1, BY = 2.55;              // anfiteatro: losa, antepecho con paneles, barandilla dorada
  A.box(CR.darkM, 2 * CR.XW, 0.32, CR.ZB - BZ, 0, BY, (CR.ZB + BZ) / 2);
  { const p = new THREE.PlaneGeometry(2 * CR.XW, 0.85); p.rotateY(Math.PI); p.translate(0, BY + 0.58, BZ - 0.001); A.add(CR.parM, p); }
  A.box(CR.goldM, 2 * CR.XW, 0.06, 0.16, 0, BY + 1.03, BZ + 0.02); A.box(CR.goldM, 2 * CR.XW, 0.05, 0.08, 0, BY + 0.14, BZ - 0.02); A.box(CR.darkM, 2 * CR.XW, 0.5, 0.1, 0, BY + 0.58, BZ + 0.06);
  // puertas de salida bajo el anfiteatro (huecos oscuros con marco)
  for (const x of [-5.6, 5.6]) { A.box(CR.woodM, 1.4, 2.3, 0.06, x, CRfloorY(CR.ZB) + 1.15, CR.ZB - 0.03); A.box(CR.darkM, 1.15, 2.1, 0.07, x, CRfloorY(CR.ZB) + 1.05, CR.ZB - 0.05); }
  A.build(G).forEach(o => { o.castShadow = false; });
  // apliques de pared (latón y tulipa encendida) y lamparitas del anfiteatro: brillan; los de las paredes además alumbran (luces baratas)
  CR.bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.7, 0.38).multiplyScalar(3), toneMapped: false });
  const bulbs = [];
  for (const sx of [-1, 1]) for (let z = 4.6 + 1.27; z < CR.ZB - 0.5; z += 2.55) { const y = CRfloorY(z) + 2.05, x = sx * (CR.XW - 0.22); bulbs.push([x, y, z, 1]); CR.W.lp.push(_v(x - sx * 0.08, y + 0.05, z)); }
  for (let i = 0; i < 9; i++) bulbs.push([-6.4 + i * 1.6, BY + 1.18, BZ - 0.05, 0.75]);
  CR.W.lp.length = CR.NL;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = _v(0, 1, 0), ONE = _v(1, 1, 1);
  CR.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 8), CR.bulbM, bulbs.length);
  bulbs.forEach(([x, y, z, s], i) => CR.bulbs.setMatrixAt(i, M4.compose(_v(x, y, z), Q.identity(), _v(s, s * 1.25, s)))); G.add(CR.bulbs);
  { const am = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), CR.goldM, bulbs.length);
    bulbs.forEach(([x, y, z, s], i) => { const wall = Math.abs(x) > 7; am.setMatrixAt(i, M4.compose(_v(x + (wall ? Math.sign(x) * 0.12 : 0), y - 0.09 * s, z + (wall ? 0 : 0.1)), Q.setFromAxisAngle(UP, wall ? 0 : Math.PI / 2), _v(s, s, s))); }); G.add(am); }
  CR.glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(bulbs.map(([x, y, z]) => _v(x, y, z))),
    new THREE.PointsMaterial({ map: starTex0(), color: new THREE.Color(1.0, 0.62, 0.3), size: 0.9, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  CR.glow.frustumCulled = false; G.add(CR.glow);
  // las butacas: terciopelo (asiento y respaldo) y madera (concha del respaldo, brazo y costado); el último brazo de cada fila aparte
  const cush = CRrb(0.47, 0.11, 0.46, 0.045); cush.translate(0, 0.4, -0.05);
  const back = CRrb(0.49, 0.56, 0.1, 0.07); back.rotateX(0.16); back.translate(0, 0.77, 0.2);
  const shell = CRrb(0.51, 0.6, 0.03, 0.07); shell.rotateX(0.16); shell.translate(0, 0.76, 0.265);
  const side = x => [new THREE.BoxGeometry(0.065, 0.045, 0.44).translate(x, 0.645, 0.0), new THREE.BoxGeometry(0.045, 0.6, 0.5).translate(x, 0.3, 0.03)];
  const NS = CR.ROWS * CR.SEATS, velG = CRmerge([cush, back]), darkG = CRmerge([shell, ...side(-0.28)]), endG = CRmerge(side(0.28));
  CR.velSeats = new THREE.InstancedMesh(velG, CR.velM, NS); CR.woodSeats = new THREE.InstancedMesh(darkG, CR.woodM, NS); CR.ends = new THREE.InstancedMesh(endG, CR.woodM, CR.ROWS);
  for (let r = 0; r < CR.ROWS; r++) for (let j = 0; j < CR.SEATS; j++) { const [x, y, z, a] = CRseat(r, j); M4.compose(_v(x, y, z), Q.setFromAxisAngle(UP, a), ONE);
    CR.velSeats.setMatrixAt(r * CR.SEATS + j, M4); CR.woodSeats.setMatrixAt(r * CR.SEATS + j, M4); if (j === CR.SEATS - 1) CR.ends.setMatrixAt(r, M4); }
  for (const o of [CR.velSeats, CR.woodSeats, CR.ends]) { o.castShadow = o.receiveShadow = true; G.add(o); }
  // el público: ≈ 80 % de las butacas, 5 posturas, un poco de variedad (tamaño, giro)
  const geos = [0, 1, 2, 3, 4].map(v => CRbake(v)), lists = [[], [], [], [], []]; CR.where = {};
  for (let r = 0; r < CR.ROWS; r++) for (let j = 0; j < CR.SEATS; j++) { if (R() > 0.8) { R(); R(); continue; } const v = Math.floor(R() * 5) % 5, s = 0.95 + R() * 0.1, dy = (R() - 0.5) * 0.24;
    const [x, y, z, a] = CRseat(r, j); CR.where[r + ',' + j] = [v, lists[v].length]; lists[v].push(M4.compose(_v(x, y, z), Q.setFromAxisAngle(UP, a + dy), _v(s, s, s)).clone()); }
  CR.people = lists.map((L, v) => { const im = new THREE.InstancedMesh(geos[v], CR.figM, Math.max(1, L.length)); L.forEach((m, i) => im.setMatrixAt(i, m)); im.count = L.length; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); im.userData.M = L; return im; });
  // el elegido (articulado, más detallado)
  CR.ch = CRfig(CR.chM, false); G.add(CR.ch); CR.hidden = null;
  // el haz del foco (cono aditivo, polvo en el aire)
  const cg = new THREE.CylinderGeometry(0.06, 1, 1, 40, 1, true); cg.translate(0, -0.5, 0);
  CR.coneM = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, col: { value: new THREE.Color(1.0, 0.8, 0.55) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vU; varying vec3 vN, vV;
void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
uniform float k; uniform vec3 col; varying vec2 vU; varying vec3 vN, vV;
void main(){
#include <logdepthbuf_fragment>
  float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.3), a = smoothstep(0.0, 0.18, vU.y) * (1.0 - smoothstep(0.85, 1.0, vU.y)) * (0.45 + 0.55 * vU.y); gl_FragColor = vec4(col * (k * e * a), 1.0); }` });
  CR.cone = new THREE.Mesh(cg, CR.coneM); CR.cone.frustumCulled = false; CR.cone.renderOrder = 6; G.add(CR.cone);
  CR.motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(160 * 3), 3)),
    new THREE.PointsMaterial({ map: starTex0(), color: new THREE.Color(1.0, 0.85, 0.6), size: 0.035, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  CR.motes.frustumCulled = false; G.add(CR.motes); CR.mr = Array.from({ length: 160 }, () => [R(), R() * 6.283, Math.sqrt(R()), R() * 6.283, 0.2 + R() * 0.6]);
  // las luces baratas se pasan a la cámara que pinta, justo antes de cada render de la escena
  const prev = scene.onBeforeRender; scene.onBeforeRender = function (r, sc, c, ...a) { prev.call(this, r, sc, c, ...a); if (CR.G.visible && c.isCamera) CRview(c); };
  CR.whoKey = ''; return G;
}
// coloca al elegido en su butaca (y quita su copia instanciada); pone su postura
const CRV = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(), z: new THREE.Matrix4().makeScale(0, 0, 0) };
function CRchosen(t, s) { const who = s.who || CR.who, key = who[0] + ',' + who[1];
  if (key !== CR.whoKey) { if (CR.hidden) { const [v, i] = CR.hidden; CR.people[v].setMatrixAt(i, CR.people[v].userData.M[i]); CR.people[v].instanceMatrix.needsUpdate = true; }
    CR.hidden = CR.where[key] || null; if (CR.hidden) { const [v, i] = CR.hidden; CR.people[v].setMatrixAt(i, CRV.z); CR.people[v].instanceMatrix.needsUpdate = true; }
    const [x, y, z, a] = CRseat(who[0], who[1]); CR.ch.position.set(x, y, z); CR.ch.rotation.set(0, a, 0); CR.whoKey = key; }
  CRcheer(CR.ch.userData.J, clamp(s.cheer ?? 0), t); CR.ch.updateMatrixWorld(true); }
function crowdSpot(s) { if (!CR.ch) return _v(0, 0.6, 9); s = s || { cheer: 1 }; CRchosen(s.t ?? NOW, { who: s.who, cheer: s.cheer ?? 1 });
  const J = CR.ch.userData.J; J.hL.getWorldPosition(CRV.a); J.hR.getWorldPosition(CRV.b); return CRV.a.clone().add(CRV.b).multiplyScalar(0.5).add(_v(0, 0.06, 0)); }

function crowdAt(t, s) { const U = CR.U, W = CR.W, k = clamp(s.k ?? 1), spot = clamp(s.spot ?? 0), lock = ss(clamp((spot - 0.5) / 0.3));
  CR.G.visible = k > 0.002; if (!CR.G.visible) return;
  CRchosen(t, s);
  // la sala: luz de ambiente cálida y apliques; con el foco fijo, todo lo demás se apaga
  U.dim.value = k * (1 - 0.88 * lock); U.house.value.setRGB(1.0, 0.78, 0.58).multiplyScalar(0.36 * k * (1 - 0.85 * lock));
  const lk = 2.2 * k * (1 - 0.7 * lock); U.lc.value.forEach(c => c.set(1.0 * lk, 0.62 * lk, 0.3 * lk));
  CR.bulbM.color.setRGB(1.0, 0.7, 0.38).multiplyScalar(3 * k * (1 - 0.55 * lock)); CR.glow.material.opacity = 0.5 * k * (1 - 0.55 * lock);
  // el foco: aparece unas filas más atrás, busca entre la gente y frena en el elegido; luego le sigue (de pie, más alto)
  const who = s.who || CR.who, fade = ss(clamp(spot / 0.12)), u = eo(clamp(spot / 0.6));
  const [x0, y0, z0] = CRseat(Math.min(CR.ROWS - 1, who[0] + 4), Math.min(CR.SEATS - 1, who[1] + 6)), [x1, y1, z1] = CRseat(Math.max(0, who[0] - 2), Math.max(0, who[1] - 4));
  CR.ch.userData.J.chest.getWorldPosition(CRV.c); const w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
  const ax = x0 * w0 + x1 * w1 + CRV.c.x * w2, ay = (y0 + 1.0) * w0 + (y1 + 1.0) * w1 + (CRV.c.y + 0.25) * w2, az = z0 * w0 + z1 * w1 + CRV.c.z * w2;
  const src = W.sp.set(ax + 0.4, 8.4, az - 1.6); W.sd.set(ax - src.x, ay - src.y, az - src.z).normalize();
  const ang = lerp(0.1, 0.085, lock); U.sa.value.set(Math.cos(ang), Math.cos(ang * 0.55)); U.sc.value.setRGB(1.0, 0.84, 0.62).multiplyScalar(9 * fade * (0.8 + 0.2 * lock));
  CR.chM.emissiveIntensity = 0.03 * lock; CRview(cam);
  // el haz visible
  const L = src.distanceTo(CRV.b.set(ax, ay - 0.9, az)), rb = Math.tan(ang) * L * 1.05; CR.cone.visible = fade > 0.01; CR.coneM.uniforms.k.value = 0.16 * fade * (0.75 + 0.25 * lock);
  CR.cone.position.copy(src); CR.cone.scale.set(rb, L, rb); CR.cone.quaternion.setFromUnitVectors(CRV.c.set(0, 1, 0), CRV.d.subVectors(src, CRV.b).normalize());
  // motas de polvo que flotan dentro del haz
  const P = CR.motes.geometry.attributes.position; CR.motes.visible = CR.cone.visible; CR.motes.material.opacity = 0.7 * fade;
  for (let i = 0; i < CR.mr.length; i++) { const m = CR.mr[i], h = (m[0] + t * 0.02 * m[4]) % 1, r = m[2] * Math.tan(ang) * L * h * 0.9, an = m[1] + t * 0.15 * m[4];
    CRV.d.lerpVectors(src, CRV.b, h); P.setXYZ(i, CRV.d.x + Math.cos(an) * r, CRV.d.y + Math.sin(m[3] + t * 0.3) * 0.05, CRV.d.z + Math.sin(an) * r); }
  P.needsUpdate = true;
}
// ---------------------------------------------------------------- LA NOCHE (día 4): luna y estrellas, farolas que alumbran de verdad el suelo y las fachadas,
// ventanas encendidas y zonas que se pueden apagar (el apagón de la calle de la ferretería).
// Las farolas no son luces de three.js (cien luces serían lentísimas): son «luces baratas» solo difusas que se suman en el sombreador de
// TODOS los materiales (las 16 más cercanas a lo que mira la cámara, que se apagan poco a poco al salir de la lista: nada salta).
const NL_MAX = 16;
const NL = { V: { value: Array.from({ length: NL_MAX }, () => new THREE.Vector4()) }, C: { value: Array.from({ length: NL_MAX }, () => new THREE.Vector3()) } };
const NIGHT = { on: false, src: [], mats: [], zones: {}, spr: [] };
const NL_FRAG = `
{ vec3 nP = - vViewPosition;
  for (int i = 0; i < ${NL_MAX}; i++) { float r2 = nlV[i].w; if (r2 <= 0.0) continue; vec3 L = nlV[i].xyz - nP; float d2 = dot(L, L); if (d2 > 9.0 * r2) continue;
    float att = 1.0 / (1.0 + d2 / r2); att *= att * (1.0 - d2 / (9.0 * r2));
    float ndl = max(dot(normal, L * inversesqrt(max(d2, 1e-4))), 0.0);
    reflectedLight.directDiffuse += nlC[i] * (att * ndl) * BRDF_Lambert(material.diffuseColor); } }
`;
// fuente de luz barata: posición, color, intensidad, radio (m) y zona (para el apagón)
function nightSrc(p, color, I, r, zone = 'city') { const s = { p: p.clone ? p.clone() : _v(...p), c: new THREE.Color(color), I, r, zone }; NIGHT.src.push(s); return s; }
// un material que brilla y que se apaga con su zona (farolas, ventanas, carteles)
function nightMat(m, zone = 'city') { NIGHT.mats.push({ m, zone, I: m.emissiveIntensity ?? 1, op: m.opacity }); return m; }
function nightSprite(s, zone = 'city') { NIGHT.spr.push({ s, zone, op: s.material.opacity }); return s; }
function powerAt(zone, t) { const f = NIGHT.zones[zone]; return f ? clamp(f(t), 0, 1) : 1; }
// todos los materiales estándar reciben las luces baratas (se envuelve su onBeforeCompile, p. ej. el de las caras)
function nightify(root) {
  root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) { if (!m.isMeshStandardMaterial || m.userData.nl || (m.transparent && m.opacity < 0.5)) continue; m.userData.nl = 1;   // el cristal no recibe luz difusa
    const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.nlV = NL.V; sh.uniforms.nlC = NL.C;
      sh.fragmentShader = `uniform vec4 nlV[${NL_MAX}];\nuniform vec3 nlC[${NL_MAX}];\n` + sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + NL_FRAG); };
    m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|nl'; }; m.needsUpdate = true; } });
}
// cada fotograma (con la cámara ya colocada): las 16 fuentes más cercanas, en coordenadas de la cámara; el resto, a cero
const _nlv = new THREE.Vector3(), _nlRef = new THREE.Vector3();
function nightUpdate(t) {
  if (!NIGHT.on) return;
  for (const e of NIGHT.mats) { const k = powerAt(e.zone, t); if (e.m.emissiveIntensity !== undefined) e.m.emissiveIntensity = e.I * k; if (e.m.isMeshBasicMaterial || e.m.isSpriteMaterial) e.m.opacity = e.op * k; }
  for (const e of NIGHT.spr) e.s.material.opacity = e.op * powerAt(e.zone, t);
  cam.updateMatrixWorld(); const fw = cam.getWorldDirection(_nlRef).clone();
  const ref = cam.position.clone().addScaledVector(fw, 9);                       // un punto 9 m delante de la cámara
  const sc = NIGHT.src.map(s => [s.p.distanceTo(cam.position) * 0.6 + s.p.distanceTo(ref) * 0.4 - s.r * 0.5, s]).sort((a, b) => a[0] - b[0]);
  const cut = sc.length > NL_MAX ? sc[NL_MAX][0] : 1e9;
  for (let i = 0; i < NL_MAX; i++) { const V = NL.V.value[i], C = NL.C.value[i];
    if (i >= sc.length) { V.set(0, 0, 0, 0); C.set(0, 0, 0); continue; }
    const [d, s] = sc[i], fade = cut >= 1e9 ? 1 : clamp((cut - d) / Math.max(1, cut * 0.15), 0, 1), k = s.I * powerAt(s.zone, t) * fade;
    _nlv.copy(s.p).applyMatrix4(cam.matrixWorldInverse); V.set(_nlv.x, _nlv.y, _nlv.z, s.r * s.r); C.set(s.c.r * k, s.c.g * k, s.c.b * k); }
}
// halo de una farola o una bombilla (se apaga con su zona)
function nightGlow(G, p, col, s, op, zone = 'city') { const g = glowSprite(col, s, op); g.position.copy(p); G.add(g); return nightSprite(g, zone); }
// farola de noche: la de siempre con su propia bombilla (por zona), halo y luz barata
const NIGHT_LAMP = {};
function lampMat(zone) { if (NIGHT_LAMP[zone]) return NIGHT_LAMP[zone]; return NIGHT_LAMP[zone] = nightMat(new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffc77a, emissiveIntensity: 5.5, roughness: 0.3 }), zone); }
function nightLamp(G, x, z, rotY, zone = 'city', I = 42) { const l = lampPost(); l.position.set(x, 0, z); l.rotation.y = rotY; G.add(l);
  l.traverse(o => { if (o.isMesh && o.material === T.lampGlow) o.material = lampMat(zone); });
  l.updateMatrixWorld(true); const head = l.localToWorld(_v(0.56, 3.6, 0)); nightSrc(head, 0xffc58a, I, 4.6, zone); nightGlow(G, head, 0xffcf8a, 1.3, 0.75, zone); return l; }
// ventanas: una parte de los cristales oscuros de un edificio pasa a ser ventana encendida (cálida, alguna fría como de tele)
const WIN_LIT = [];
function winLitMat(i, zone) { const k = zone + i; if (WIN_LIT[k]) return WIN_LIT[k]; const cols = [0xffc982, 0xffb46a, 0xffe0b0, 0x9fc4ff];
  return WIN_LIT[k] = nightMat(new THREE.MeshStandardMaterial({ color: 0x302418, emissive: cols[i % 4], emissiveIntensity: [2.2, 1.7, 2.6, 1.3][i % 4], roughness: 0.4 }), zone); }
function lightWindows(root, frac, seed, zone = 'city', glassM = T.glassDark) { const R = rng(seed); root.traverse(o => { if (o.isMesh && o.material === glassM && R() < frac) o.material = winLitMat(Math.floor(R() * 4), zone); }); }
// ---------------------------------------------------------------- «Lotería de Navidad»: LAS HOJAS DEL CALENDARIO («con un décimo al año…»)
// Hojas de calendario de taco («22 · DICIEMBRE») que se arrancan una tras otra y vuelan hacia arriba dando vueltas mientras el contador sube
// hasta «100.000 AÑOS». calAt(t, { k: 0–1 (cuántas han salido), from: [x,y,z] (de dónde salen), up: altura que suben, op })
const CAL = { N: 70 };
function calTex() { return canvasTex(512, 640, (g, w, h) => {
  g.fillStyle = '#f4efe4'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(80,60,40,.16)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#b3161f'; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#fff6ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * 0.09}px Inter`; g.fillText('DICIEMBRE', w / 2, h * 0.1);
  g.fillStyle = '#1d1a17'; g.font = `900 ${h * 0.5}px Inter`; g.fillText('22', w / 2, h * 0.56);
  g.fillStyle = '#b3161f'; g.font = `700 ${h * 0.07}px Inter`; g.fillText('SORTEO DE NAVIDAD', w / 2, h * 0.88);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#d8d0c2'; g.beginPath(); g.arc(w * (0.1 + i * 0.1), h * 0.012, w * 0.012, 0, Math.PI * 2); g.fill(); } }); }
function buildCalendar(parent) { const G = new THREE.Group(); parent.add(G); CAL.G = G;
  const geo = new THREE.PlaneGeometry(0.12, 0.15, 6, 6), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.006 * Math.sin(p.getY(i) / 0.15 * Math.PI));   // hoja un poco curvada
  geo.computeVertexNormals();
  CAL.mat = new THREE.MeshStandardMaterial({ map: calTex(), roughness: 0.8, side: THREE.DoubleSide, transparent: true });
  CAL.mesh = new THREE.InstancedMesh(geo, CAL.mat, CAL.N); CAL.mesh.castShadow = true; CAL.mesh.frustumCulled = false; G.add(CAL.mesh);
  const R = rng(21); CAL.p = Array.from({ length: CAL.N }, () => ({ a: R() * 6.28, r: 0.25 + R() * 0.9, spin: [R() * 8 - 4, R() * 8 - 4, R() * 8 - 4], dz: R() })); return G; }
const _mC = new THREE.Matrix4(), _qC = new THREE.Quaternion(), _eC = new THREE.Euler(), _pC = new THREE.Vector3(), _sC = new THREE.Vector3();
function calAt(t, s) { const k = clamp(s.k ?? 0), F = s.from || [0, 1, 0], up = s.up ?? 2.4; CAL.G.visible = k > 0.001 && (s.op ?? 1) > 0.01; if (!CAL.G.visible) return;
  CAL.mat.opacity = s.op ?? 1;
  for (let i = 0; i < CAL.N; i++) { const P = CAL.p[i], u = clamp(k * 1.6 - i / CAL.N * 0.9), e = eo(u);
    if (u <= 0) { _sC.setScalar(0.0001); _mC.compose(_pC.set(F[0], F[1], F[2]), _qC.identity(), _sC); CAL.mesh.setMatrixAt(i, _mC); continue; }
    _pC.set(F[0] + Math.cos(P.a) * P.r * e, F[1] + up * e + 0.15 * Math.sin(t * 2 + i), F[2] + Math.sin(P.a) * P.r * e * 0.6);
    _eC.set(-Math.PI / 2 * (1 - e) + P.spin[0] * u, P.spin[1] * u, P.spin[2] * u); _qC.setFromEuler(_eC); _sC.setScalar(1 - 0.35 * clamp((u - 0.75) / 0.25));
    _mC.compose(_pC, _qC, _sC); CAL.mesh.setMatrixAt(i, _mC); }
  CAL.mesh.instanceMatrix.needsUpdate = true; }
// ---------------------------------------------------------------- utilidades de geometría (de «Intento 200»)
// caja con las coordenadas de textura en metros (s = metros por repetición) para que el granito no se estire en las piezas largas
function gbox(w, h, d, m, x = 0, y = 0, z = 0, s = 1) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], o = hash(x * 3.1 + z * 7.7 + y) * 3;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / s + o, uv.getY(i) * dims[f][1] / s + o * 0.7); }
  const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; }
// ---- acumulador de piezas: se juntan por material en una sola malla (miles de cajas → pocas llamadas de dibujo)
function GAcc() { const A = new Map(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1);
  return { add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { E.set(rx, ry, rz); Q.setFromEuler(E); M4.compose(_v(x, y, z), Q, S1); const gg = (g.index ? g : g).clone(); gg.applyMatrix4(M4); if (!A.has(m)) A.set(m, []); A.get(m).push(gg); },
    box(m, w, h, d, x, y, z, s = 1, ry = 0) { const b = gbox(w, h, d, m, 0, 0, 0, s); this.add(m, b.geometry, x, y, z, 0, ry, 0); },
    build(G, cast = true) { const out = []; for (const [m, gs] of A) { const ok = gs.map(g => g.index ? g.toNonIndexed() : g); for (const g of ok) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
      const mg = mergeGeometries(ok.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })); const me = new THREE.Mesh(mg, m); me.castShadow = cast; me.receiveShadow = true; G.add(me); out.push(me); } A.clear(); return out; } }; }

// ---------------------------------------------------------------- «Lotería de Navidad»: LA HISTORIA (tiempos de la voz de Javi; ver PLAN.md)
// Todo pasa en el mismo teatro (21_stage.js). Cada pieza tiene su módulo con una función «…At(t, s)» que pone su estado; aquí se decide el estado
// de cada una en cada instante a partir de las palabras de la voz (K['palabra_frase'] = inicio de la palabra − 0,03 s).
let TT = {};
function buildTimes() { const k = (key, d = 0) => K[key] + d;
  TT = { end: END, todos: k('todos_1'), decimos: k('decimos_1'), ganarias: k('ganarias_1'), premios: k('premios_1'), perderias: k('perderias_1'), n1400: k('1400_1'), millones: k('millones_1'),
    cuanto: k('cuanto_2'), tu: k('tu_2'), decimo2: k('decimo_2'),
    bombo: k('bombo_3'), n100k: k('100000_3'), cada3: k('cada_3'), vende: k('vende_3'), n2050: k('2050_3'),
    de4: k('de_4'), n20: k('20_4'), n14: k('14_4'), vuelven: k('vuelven_4'), n6: k('6_4'), loterias: k('loterias_4'), estado: k('estado_4'),
    gordo: k('gordo_5'), n400k: k('400000_5'), por5: k('por_5'), pero5: k('pero_5'), hacienda: k('hacienda_5'), n72k: k('72000_5'),
    toca: k('toca_6'), n100k6: k('100000_6'), con6: k('con_6'), ano: k('ano_6'), tardarias: k('tardarias_6'), anos: k('anos_6'),
    y7: k('y_7'), n85: k('85_7'), no7: k('no_7'), nada: k('nada_7'), ni: k('ni_7'), recuperan: k('recuperan_7'),
    cuanto8: k('cuanto_8'), media: k('media_8'), n13: k('13_8'), cada8: k('cada_8'), pero8: k('pero_8'), lleva: k('lleva_8'), otro: k('otro_8'),
    manda: k('mandaselo_9'), bar: k('bar_9') };
  // cortes de cámara (bajo un fundido a negro corto): a las copias, a la mesa de las monedas y de vuelta a la montaña
  TT.c1 = TT.n2050 - 0.14; TT.c2 = TT.de4 - 0.2; TT.c4 = TT.cuanto8 - 0.22; TT.c3 = TT.manda - 0.22; TT.c5 = TT.gordo - 0.2; }
async function buildScene() { buildTimes();
  const G = new THREE.Group(); scene.add(G); S.G = G;
  S.stage = buildStage(G);
  if (typeof buildBombo === 'function') S.bombo = buildBombo(G);
  if (typeof buildTickets === 'function') S.tickets = buildTickets(G);
  if (typeof buildCoins === 'function') S.coins = buildCoins(G);
  if (typeof buildCrowd === 'function') S.crowd = buildCrowd(G);
  S.cal = buildCalendar(G);
  S.count = neonSign(6.4, 1.3); S.count.position.set(0, STG.H - 1.25, STG.Z0 + 1.6); G.add(S.count);   // el contador grande, colgado sobre el escenario
  S.count2 = neonSign(1.6, 0.42); G.add(S.count2); S.count2.visible = false;                         // el contador pequeño, junto a lo que se mira de cerca
  S.tags = Array.from({ length: 4 }, () => { const t = tagMake(); G.add(t); t.visible = false; return t; });
  // «85 DE CADA 100» en 3D (sale del suelo detrás de la cuadrícula)
  S.t85 = text3('85', 0.5, 0.12, text3Mats('#ffd28a', 1.6)); S.t100 = text3('DE CADA 100', 0.12, 0.05, text3Mats('#ffd28a', 1.6)); G.add(S.t85, S.t100); S.t85.visible = S.t100.visible = false;
}
// ---- fondo y luces
const BG = { stage: { top: '#0c0605', bot: '#020101', halo: '#3c1209', haloK: 0.5, haloW: 3, env: 0.5 }, dark: { top: '#000000', bot: '#000000', halo: '#000000', haloK: 0, haloW: 4, env: 0.15 } };
const RIG = { stage: { key: ['#ffe2bd', 26, [-0.45, 0.95, 0.55]], rim: ['#ffb070', 14, [0.7, 0.5, -0.9]], fill: ['#8fa6c8', 0.12, [0.3, -0.2, 1]], hemi: ['#4a3028', '#050302', 0.12] },
  // «hero»: como «stage» pero con la luz concentrada en la pieza (tamaño pequeño = el fondo queda en penumbra)
  hero: { ref: 1, key: ['#ffe2bd', 26, [-0.45, 0.95, 0.55]], rim: ['#ffb070', 14, [0.7, 0.5, -0.9]], fill: ['#8fa6c8', 0.12, [0.3, -0.2, 1]], hemi: ['#4a3028', '#050302', 0.05] },
  close: { ref: 0.15, key: ['#ffe8cc', 5, [-0.5, 0.85, 0.7]], rim: ['#ffb070', 5, [0.7, 0.4, -0.9]], fill: ['#9fb4d8', 0.2, [0.3, -0.3, 1]], hemi: ['#4a3028', '#050302', 0.12] } };
const labOf = t => { const L0 = window.LAB || {}; return L0.seq ? (L0.seq[Math.round(t)] || {}) : L0; };
const ramp = (t, a, b) => eio(seg(t, a, b));
// mezcla de dos juegos de luces (A → B, k = 0–1); A y B: [centro, tamaño, RIG] (del vídeo del chip)
const _RGS = [0, 1, 2, 3].map(() => ({ c: new THREE.Color(), g: new THREE.Color(), i: 0, p: new THREE.Vector3(), q: new THREE.Vector3(), d: 0 })), _RGN = ['key', 'rim', 'fill', 'hemi'];
function rigMix(A, B, k) { if (k <= 0.001) return lightRig(...A); if (k >= 0.999) return lightRig(...B);
  lightRig(...A); _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; o.c.copy(l.color); o.i = l.intensity; o.p.copy(l.position); if (l.target) o.q.copy(l.target.position); o.d = l.distance || 0; if (l.groundColor) o.g.copy(l.groundColor); });
  const sc = S.L.key.shadow.camera, n0 = sc.near, f0 = sc.far; lightRig(...B);
  _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; l.color.lerpColors(o.c, l.color.clone(), k); l.intensity = lerp(o.i, l.intensity, k); l.position.lerpVectors(o.p, l.position.clone(), k);
    if (l.target) l.target.position.lerpVectors(o.q, l.target.position.clone(), k); if (o.d && l.distance) l.distance = lerp(o.d, l.distance, k); if (l.groundColor) l.groundColor.lerpColors(o.g, l.groundColor.clone(), k); });
  sc.near = lerp(n0, sc.near, k); sc.far = lerp(f0, sc.far, k); }
// (el estado de cada pieza en cada segundo y stageAt están en 32_beats.js)
// ---- el laboratorio (fotogramas sueltos con window.LAB = { seq: { segundo: { show, cam, bg, rig: [cx, cy, cz, r, 'stage'|'close'], count: [texto, color, sub], tags: [...], bombo: {...}, ticket: {...}, coins: {...}, crowd: {...} } } })
function stageLab(t, st, L) {
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize(); bgSet(BG[L.bg || 'stage']);
  if (L.rig) lightRig(_v(L.rig[0], L.rig[1], L.rig[2]), L.rig[3], RIG[L.rig[4] || 'stage']); else lightRig(st.l, Math.max(0.3, st.p.distanceTo(st.l) * 0.6), RIG.stage);
  stageLook(L.cones ?? 1, L.lights ?? 1); S.stage.visible = L.stage !== false;
  const on = n => (L.show === n || (Array.isArray(L.show) && L.show.includes(n)) || L.show === 'all');
  if (S.bombo) { S.bombo.visible = on('bombo'); if (S.bombo.visible) bomboAt(t, L.bombo || {}); }
  if (S.tickets) { S.tickets.visible = on('ticket'); if (S.tickets.visible) ticketsAt(t, L.ticket || {}); }
  if (S.coins) { S.coins.visible = on('coins'); if (S.coins.visible) coinsAt(t, L.coins || {}); }
  if (S.crowd) { S.crowd.visible = on('crowd'); if (S.crowd.visible) crowdAt(t, L.crowd || {}); }
  S.cal.visible = on('cal'); if (S.cal.visible) calAt(t, L.cal || {});
  S.count2.visible = !!L.count2; if (L.count2) { neonDraw(S.count2, L.count2[0], L.count2[1] || '#ffd28a', L.count2[2] || ''); if (L.count2Cam) camSign(S.count2, ...L.count2Cam, 1.6); else { S.count2.position.set(...L.count2At); S.count2.scale.setScalar(L.count2S || 1); } S.count2.quaternion.copy(cam.quaternion); }
  S.count.visible = !!L.count; if (L.count) { neonDraw(S.count, L.count[0], L.count[1] || '#ffd28a', L.count[2] || ''); if (L.countAt) S.count.position.set(...L.countAt); S.count.scale.setScalar(L.countS || 1); }
  S.tags.forEach((tg, i) => { const o = (L.tags || [])[i]; if (!o) { tg.visible = false; return; } tagAt(tg, { ...o, anchor: _v(...o.anchor), at: _v(...o.at) }); });
  txt3Lab(L.txt3); S.t85.visible = S.t100.visible = false;
}
// texto 3D del laboratorio: L.txt3 = [{ s, at: [x, y, z], size, depth, col, k, rx, ry, face }] (face: de cara a la cámara)
const _T3 = {};
function txt3Lab(list) { for (const k in _T3) _T3[k].visible = false; if (!list) return;
  for (const o of list) { const key = o.s + '|' + (o.size || 0.3) + '|' + (o.depth || 0.06) + '|' + (o.col || '#ffd28a') + '|' + (o.k ?? 1.6);
    let m = _T3[key]; if (!m) { m = text3(o.s, o.size || 0.3, o.depth || 0.06, text3Mats(o.col || '#ffd28a', o.k ?? 1.6)); S.G.add(m); _T3[key] = m; }
    m.visible = true; m.position.set(...o.at); if (o.face) m.quaternion.copy(cam.quaternion); else m.rotation.set(o.rx || 0, o.ry || 0, 0); } }
// pone un letrero delante de la cámara: a «ang» grados por encima del centro, a «dist» metros, ocupando «wf» del ancho del encuadre (w: ancho del letrero)
const _csD = new THREE.Vector3(), _csU = new THREE.Vector3();
function camSign(m, ang, dist, wf, w) { _csD.set(0, 0, -1).applyQuaternion(cam.quaternion); _csU.set(0, 1, 0).applyQuaternion(cam.quaternion);
  m.position.copy(cam.position).addScaledVector(_csD, dist).addScaledVector(_csU, Math.tan(ang * D2) * dist);
  m.scale.setScalar(wf * 2 * dist * Math.tan(cam.fov * D2 / 2) * cam.aspect / w); }
// ---------------------------------------------------------------- «Lotería de Navidad»: LA CÁMARA (engine/REFERENCIAS.md)
// Tranquila por defecto (quieta o a la deriva lenta) y UN solo acento por idea (un empujón o un giro que frena despacio). Claves:
// [t, [posición], [a dónde mira], fov]. Los cortes (c1, c2, c3) van bajo un fundido a negro corto (fillAt) y llevan dos claves seguidas.
let CK = [], DOFK = [], CUTS = [];
function buildCam() { const T = TT; buildBeats();
  CK = [
    // B1 la montaña: empuje lento
    [0, [0, 2.4, 8.5], [0, 1.9, -2.2], 40], [7.6, [0, 2.3, 7.45], [0, 1.92, -2.2], 40],
    // B2 tu décimo viene hacia ti (la cámara baja un poco y lo recibe a medio metro)
    [8.05, [0, 2.27, 7.3], [0, 1.92, -2.0], 40], [9.3, [0.03, 2.05, 6.9], [0, 2.0, 6.4], 35], [9.95, [0.03, 2.05, 6.87], [0, 2.0, 6.4], 35],
    // B3 el bombo (la cámara sigue al polvo de oro)
    [11.1, [0, 1.72, 4.4], [0, 1.45, -1.6], 38], [12.55, [0, 1.66, 3.75], [0, 1.43, -1.6], 38],
    // B4 la bola sale (empuje hasta la copa) · corte c1 · las copias en lo oscuro
    [13.62, [0.06, 1.07, -0.02], [0, 1.0, -0.6], 35], [T.c1, [0.055, 1.065, -0.06], [0, 1.0, -0.6], 35],
    [T.c1 + 0.001, [0.12, 1.3, 0.1], [-0.08, 0.8, -2.6], 35], [T.c2, [0.17, 1.37, 0.32], [-0.08, 0.8, -2.6], 35],
    // B5 la mesita de las monedas
    [T.c2 + 0.001, [0, 1.1, 1.72], [0, 1.04, 1.0], 34], [16.9, [0, 1.09, 1.68], [0, 1.03, 1.0], 34], [18.3, [-0.34, 1.08, 1.36], [0, 0.98, 1.0], 34], [T.c5, [-0.38, 1.085, 1.32], [0, 0.975, 1.0], 34],
    // B6 el Gordo sube; empuje en «pero Hacienda»
    [T.c5 + 0.001, [0, 1.32, 1.85], [0, 0.96, -0.4], 40], [23.0, [0, 1.3, 1.72], [0, 1.0, -0.4], 40], [25.3, [0, 1.25, 1.1], [0, 1.12, -0.4], 38], [26.1, [0, 1.2, 0.75], [0, 1.13, -0.4], 36], [27.5, [0, 1.19, 0.7], [0, 1.13, -0.4], 36],
    // B7 el mar: baja hacia la bola de oro y luego sube a verlo entero (los años)
    [29.05, [0.45, 1.3, 2.2], [0.3, 0, 0.79], 40], [29.8, [0.43, 1.05, 1.9], [0.3, 0, 0.79], 40], [31.2, [0.3, 2.6, 3.2], [0.3, 0, 0.79], 40], [32.85, [0.3, 2.68, 3.3], [0.3, 0, 0.79], 40],
    // B8 la cuadrícula, desde abajo
    [34.1, [0, 1.5, 2.3], [0, 0.35, -0.5], 38], [T.c4, [0, 1.42, 2.0], [0, 0.35, -0.5], 38],
    // B9 tu décimo sube a la mesita; las monedas vuelan al público y la cámara se aleja por encima de la sala hasta el elegido
    [T.c4 + 0.001, [0.12, 1.16, 0.36], [0, 1.06, 1.0], 34], [40.35, [0.11, 1.14, 0.4], [0, 1.05, 1.0], 34], [T.pero8, [0.09, 1.1, 0.46], [0, 1.0, 1.0], 34],
    [43.95, [-0.02, 1.75, 2.1], [-0.5, 0.6, 7.0], 38], [44.75, [-0.1, 1.6, 3.6], [-0.8, 0.3, 9.9], 40], [T.c3, [-0.13, 1.58, 3.72], [-0.8, 0.3, 9.9], 40],
    // B10 corte c3: la montaña, hasta el mismo plano del principio
    [T.c3 + 0.001, [0, 2.55, 9.4], [0, 1.9, -2.2], 40], [END, [0, 2.4, 8.5], [0, 1.9, -2.2], 40]];
  DOFK = [[0, 0], [8.5, 0], [9.3, 0.8], [9.85, 0.8], [10.35, 0], [13.0, 0], [13.6, 0.9], [T.c1, 0.9], [T.c1 + 0.001, 0], [T.c2, 0], [T.c2 + 0.001, 0.4], [T.c5, 0.45], [T.c5 + 0.001, 0.12], [27.5, 0.15],
    [28.5, 0], [29.1, 0.3], [29.8, 0.35], [30.7, 0], [T.c4, 0], [T.c4 + 0.001, 0.4], [43.2, 0.4], [43.9, 0], [44.8, 0.1], [T.c3, 0.1], [T.c3 + 0.001, 0], [END, 0]];
  CUTS = [T.c1, T.c2, T.c5, T.c4, T.c3];
  for (const L of [CK, DOFK]) for (let i = 1; i < L.length; i++) if (L[i][0] <= L[i - 1][0]) console.error('ERROR claves desordenadas: ' + L[i - 1][0].toFixed(2) + ' → ' + L[i][0].toFixed(2)); }
function camAt(t) { const L = window.LAB ? labOf(t) : null; if (L && L.cam) { const C = L.cam; return { p: _v(C[0], C[1], C[2]), l: _v(C[3], C[4], C[5]), f: C[6] || 30, roll: 0 }; }
  t = clamp(t, 0, END); return camKeys(t, CK); }
// el fotograma «anterior» para el desenfoque de movimiento: nunca al otro lado de un corte
function prevT(t, dt) { for (const c of CUTS) if (t >= c && t - dt < c + 0.001) return Math.min(t, c + 0.0011); return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return 0; }
function dofAt(t, st) { const f = st.p.distanceTo(st.l), L = window.LAB ? labOf(t) : null; if (L && L.dof !== undefined) return { focus: f, scale: L.dof };
  return { focus: f, scale: keyed(t, DOFK) }; }
// ---------------------------------------------------------------- «Lotería de Navidad»: LOS TRAMOS (qué pasa en cada segundo; tiempos de la voz de Javi)
// B1 la montaña de décimos (0 – 7,7) · B2 tu décimo vuela hacia ti (7,7 – 10) · B3 el bombo (10 – 12,7) · B4 sale la bola y sus 2.050 copias
// (12,7 – c2) · B5 las monedas: 14 premios / 6 Estado (c2 – 21,7) · B6 el Gordo y Hacienda (21,7 – 27,5) · B7 el mar de bolas y los años
// (27,5 – 33) · B8 la cuadrícula: 85 de cada 100 (33 – 38,9) · B9 la respuesta: 13 de cada 20, y se los lleva otro (38,9 – c3) · B10 vuelta a la
// montaña (c3 – fin; el último fotograma es el primero, para que el vídeo se pueda ver en bucle).
// Transiciones (engine/REFERENCIAS.md): por oscuridad (bajan los focos del teatro; en los cortes c1, c2 y c3, fundido a negro corto) o montando
// piezas (la montaña se hunde y aparece el bombo; la mesa se va y sube el Gordo; el Gordo baja y sale el mar; el mar se recoge y caen los décimos).

const rampInt = (t, a, b) => t < a ? 0 : t < b ? (t - a) * (t - a) / (2 * (b - a)) : (b - a) / 2 + (t - b);   // ∫ de una rampa lineal 0→1
const bump4 = (t, a, b, c, d) => eio(seg(t, a, b)) * (1 - eio(seg(t, c, d)));                                    // 0 → 1 (a–b) … 1 → 0 (c–d)
const dip = (t, c, w = 0.17, h = 0.04) => ss(clamp((w - Math.abs(t - c)) / (w - h)));                         // fundido a negro centrado en c
const neonOn = (t, t0, d = 0.28) => { const u = (t - t0) / d; return u <= 0 ? 0 : u >= 1 ? 1 : u < 0.3 ? u / 0.3 : u < 0.45 ? 0.3 : u < 0.6 ? 1 : 0.75 + 0.25 * (u - 0.6) / 0.4; };   // se enciende con parpadeo
// la luz de los focos del teatro (1 = todo encendido): se baja para aislar lo que se mira (transiciones por oscuridad)
let LK = [];
function buildBeats() { const T = TT;
  LK = [[0, 1], [7.62, 1], [8.25, 0.15], [10.1, 0.15], [10.9, 1], [T.c1, 1], [T.c1 + 0.001, 0], [T.c2, 0], [T.c2 + 0.001, 0.38], [T.c5, 0.38], [T.c5 + 0.001, 0.9], [22.6, 1], [27.55, 1],
    [28.4, 0.25], [32.95, 0.25], [33.8, 0.8], [T.c4, 0.8], [T.c4 + 0.001, 0.3], [T.c3, 0.3], [T.c3 + 0.001, 1], [END, 1]];
  for (let i = 1; i < LK.length; i++) if (LK[i][0] <= LK[i - 1][0]) console.error('ERROR claves de luz desordenadas: ' + LK[i - 1][0].toFixed(2) + ' → ' + LK[i][0].toFixed(2));
  // tu décimo, tumbado en la ladera de delante de la montaña (de ahí sale volando en B2), y dónde se para delante de la cámara
  TT.heroA = tkMoundSpot(0.3, -1.05, 0.25); TT.heroB = { pos: [0, 2.0, 6.4], rot: [0.05, -0.12, 0.02], bend: 0.12 };
  // B9: sale de la cuadrícula (una casilla de delante, tumbado boca arriba) y se para encima de la mesita
  TT.heroC = { pos: [0.0, 0.45, 1.35], rot: [-0.9, Math.PI, 0.15] }; TT.heroD = { pos: [0, 1.12, 1.0], rot: [0.04, Math.PI + 0.1, -0.03], bend: 0.12 };
}
// el vuelo del décimo: curva (sube y viene), girando hasta quedar de cara, con aleteo del papel en el aire
const _hq0 = new THREE.Quaternion(), _hq1 = new THREE.Quaternion(), _he = new THREE.Euler(), _hp = new THREE.Vector3(), _hc = new THREE.Vector3(), _hb = new THREE.Vector3();
function heroPath(t, t0, t1, A, B, arc = 0.9) { const u = clamp((t - t0) / (t1 - t0)), e = eio(u);
  const P0 = _hp.set(...A.pos), P1 = _hb.set(...B.pos), C = _hc.copy(P0).lerp(P1, 0.4); C.y += arc;
  const x = (1 - e) ** 2 * P0.x + 2 * (1 - e) * e * C.x + e * e * P1.x, y = (1 - e) ** 2 * P0.y + 2 * (1 - e) * e * C.y + e * e * P1.y, z = (1 - e) ** 2 * P0.z + 2 * (1 - e) * e * C.z + e * e * P1.z;
  _hq0.setFromEuler(_he.set(...A.rot)).slerp(_hq1.setFromEuler(_he.set(...B.rot)), eio(clamp(u * 1.2)));
  const fl = Math.sin(Math.PI * u); _hq0.multiply(_hq1.setFromEuler(_he.set(0.55 * fl * Math.sin(t * 6.3), 0.35 * fl * Math.sin(t * 4.1 + 1), 0.45 * fl * Math.sin(t * 5.2 + 2))));
  _he.setFromQuaternion(_hq0); return { pos: [x, y, z], rot: [_he.x, _he.y, _he.z], bend: (B.bend ?? 0.12) + 0.35 * fl * Math.sin(t * 8.5) }; }

// ---- el estado de todo en el segundo t
function stateAt(t) { const T = TT, s = { tk: { hero: null }, bm: null, cal: null, co: null, cr: null, n1: null, n2: null, tags: [null, null, null, null], t3: null };
  const copiesOn = t >= T.c1 && t < T.c2, b10 = t >= T.c3, tk = s.tk;
  s.L = keyed(t, LK); s.bg = copiesOn ? 'dark' : 'stage'; s.stage = !copiesOn;

  // ---- B1 · la montaña de décimos (y B10, la vuelta al principio)
  if (t < 9.96 || b10) { tk.mountain = b10 ? 1 : 1 - ramp(t, 9.2, 9.95); tk.snow = b10 ? 1 : 1 - ramp(t, 9.05, 9.3);
    tk.gold = b10 ? 0 : bump4(t, T.ganarias - 0.15, T.premios + 0.35, T.perderias - 0.1, T.perderias + 0.5); tk.dim = b10 ? 0 : 0.5 * ramp(t, T.perderias, T.millones + 0.3); }
  if (t < 8.0) { const red = t >= T.perderias - 0.05;
    s.n1 = red ? { txt: euro(countTo(0, -1416550000, seg(t, T.perderias, T.millones + 0.25))) + ' €', col: '#ff3b30', sub: 'GANANDO TODOS LOS PREMIOS' }
      : { txt: euro(countTo(0, 205000000, seg(t, -0.15, T.decimos + 0.3))), col: '#ffd28a', sub: 'DÉCIMOS' };
    s.n1.op = (1 - ramp(t, 7.5, 7.9)) * (1 - 0.9 * dip(t, T.perderias - 0.06, 0.1, 0.03)); s.n1.pos = [0, 3.62, 3.0]; s.n1.sc = 0.282; }   // delante de la nieve de décimos (así ningún papel tapa una cifra)

  // ---- B2 · tu décimo sale de la montaña y vuela hacia ti; «• TU DÉCIMO · 20 €»; B3: se deshace en polvo de oro que entra en el bombo
  if (t >= 7.7 && t < 10.7) { const f = heroPath(t, 8.05, 9.3, T.heroA, T.heroB);
    tk.hero = { pos: f.pos, rot: f.rot, bend: f.bend, glow: 0.6 * ramp(t, 7.7, 8.1), dissolve: seg(t, 9.8, 10.32), dustTo: [0, 1.5, -1.6] };
    const H = _v(...f.pos), A = H.clone().add(_v(0.02, 0.0375, 0.002)), B = H.clone().add(_v(-0.02, 0.115, 0.01));
    s.tags[0] = { text: 'TU DÉCIMO', sub: '20 €', anchor: A, at: B, size: 0.032, k: seg(t, T.tu - 0.05, T.tu + 0.6), op: 1 - ramp(t, 9.8, 10.0) }; }

  // ---- B3–B4 · el bombo gira («100.000 NÚMEROS»), para, y sale la bola 07421 a la copa; B6 el Gordo sube; B7 el mar de 100.000 bolas
  const drumOn = t >= 9.96 && t < T.c1, gordo = bump4(t, T.c5, T.c5 + 0.8, 27.3, 27.95), sea = bump4(t, 27.72, 28.95, 32.85, 33.55);   // (el Gordo ya ha bajado cuando la ola llega a su sitio)
  if (drumOn || gordo > 0.001 || sea > 0.001) { const W = 2.4, sp = clamp((t - 10.2) / 0.7) - clamp((t - 12.45) / 0.7);
    s.bm = { drum: drumOn ? 1 : 0, spin: W * (rampInt(t, 10.2, 10.9) - rampInt(t, 12.45, 13.15)), flow: eio(clamp(sp)), glow: 0.35 * clamp(sp), out: clamp((t - 12.85) / 0.85), num: '07421',
      gordo, sea, gold: ramp(t, 28.5, 29.1), dim: 0.85 }; }
  if (t >= T.n100k - 0.15 && t < 12.9) s.n2 = { txt: euro(countTo(0, 100000, seg(t, T.n100k - 0.05, T.n100k + 0.55))), sub: 'NÚMEROS', op: neonOn(t, T.n100k - 0.12) * (1 - ramp(t, 12.55, 12.85)), pos: [0, 2.95, -1.6], sc: 1 };

  // ---- B4 · (corte c1) tu décimo en lo oscuro y detrás sus 2.050 copias
  if (copiesOn) { const ck = seg(t, T.n2050 - 0.05, T.n2050 + 1.4);
    tk.hero = { pos: [0, 1.0, -0.6], rot: [0.05, -0.12, 0.02], bend: 0.12, glow: 0.35 }; tk.copies = ck; tk.copiesAt = [0, 1.0, -0.6]; tk.copiesRot = [0.05, -0.12, 0.02];
    s.n2 = { txt: '×' + euro(1 + Math.round(2049 * eo(ck))), sub: 'DÉCIMOS CON TU NÚMERO', op: neonOn(t, T.n2050 - 0.08) * (1 - ramp(t, T.c2 - 0.2, T.c2 - 0.06)), cam: [15, 0.8] }; }

  // ---- B5 · (corte c2) la mesita: tu décimo se convierte en 20 monedas; 14 a un lado («PREMIOS»), 6 al otro («LOTERÍAS (ESTADO)»)
  if (t >= T.c2 && t < T.c5) { const tb = 1, dis = seg(t, T.de4 + 0.05, T.n20 + 0.55);
    if (dis < 1) tk.hero = { pos: [0, 1.12, 1.0], rot: [0.04, 0.1, -0.03], bend: 0.1, glow: 0.3, dissolve: dis, dustTo: [0, 0.97, 1.0] };
    s.co = { table: tb, stack: seg(t, T.de4 + 0.15, T.n20 + 0.75), splitL: seg(t, T.n14 - 0.05, T.n14 + 0.5), splitR: seg(t, T.n6 - 0.05, T.n6 + 0.5), dim: 1 - tb };
    s.n2 = { txt: '20 €', sub: 'TU DÉCIMO', op: neonOn(t, T.n20 - 0.1) * (1 - ramp(t, 21.45, 21.75)), cam: [15, 0.6] };
    const op = 1 - ramp(t, 21.5, 21.8);
    s.tags[0] = { text: 'PREMIOS', sub: '14 €', anchor: _v(-0.08, 0.988, 1.0), at: _v(-0.1, 1.035, 1.0), size: 0.02, k: seg(t, T.n14 + 0.1, T.n14 + 0.8), op };
    s.tags[1] = { text: 'LOTERÍAS', sub: '6 € (ESTADO)', anchor: _v(0.08, 0.968, 1.0), at: _v(0.045, 1.0, 1.0), size: 0.02, k: seg(t, T.n6 + 0.15, T.loterias + 0.6), op, col: '#ff8a5c' }; }

  // ---- B6 · el Gordo: «400.000 €» por décimo… y «• HACIENDA (20 %) −72.000 €» (quedan 328.000)
  if (gordo > 0.001 && t >= T.c5 && t < 27.85) { const dn = seg(t, T.n72k - 0.05, T.n72k + 0.6);
    s.n2 = { txt: euro(dn > 0 ? countTo(400000, 328000, dn) : countTo(0, 400000, seg(t, T.n400k - 0.05, T.n400k + 0.7))) + ' €', sub: 'EL GORDO, POR DÉCIMO',
      op: neonOn(t, T.n400k - 0.12) * (1 - ramp(t, 27.4, 27.7)), cam: [14, 0.78] };
    s.tags[0] = { text: 'HACIENDA (20 %)', sub: '−72.000 €', anchor: _v(-0.045, 1.105, -0.37), at: _v(-0.165, 0.985, -0.3), size: 0.046,
      k: seg(t, T.hacienda - 0.05, T.hacienda + 0.5) * 0.8 + 0.2 * seg(t, T.n72k - 0.05, T.n72k + 0.3), op: 1 - ramp(t, 27.4, 27.7), col: '#ff5a4a' }; }

  // ---- B7 · «1 DE CADA 100.000» (la bola de oro) y «100.000 AÑOS» (hojas del calendario que se arrancan)
  if (sea > 0.001 && t >= 27.75 && t < 33.5) {
    if (t < T.con6 + 0.05) s.n2 = { txt: '1 DE CADA 100.000', sub: 'TOCA EL GORDO', op: neonOn(t, T.n100k6 - 0.12), cam: [14, 0.82] };
    else { const u = seg(t, T.con6 + 0.1, T.n100k6 + 3.0); s.n2 = { txt: euro(Math.max(1, Math.round(100000 * Math.pow(u, 2.2)))) + ' AÑOS', sub: 'CON UN DÉCIMO AL AÑO', op: 1 - ramp(t, 32.9, 33.25), cam: [16, 0.74] }; }
    s.cal = { k: seg(t, T.con6 + 0.05, T.anos + 0.35), from: [0.3, 0.05, 0.6], up: 0.32, op: 1 - ramp(t, 32.95, 33.4) }; }

  // ---- B8 · la cuadrícula de 100 décimos: «85 DE CADA 100» no ganan nada; los 15 que ganan algo se encienden
  if (t >= 33.0 && t < T.c4) { tk.grid = seg(t, 33.4, 34.6); tk.dead = seg(t, T.no7 - 0.05, T.nada + 0.4); tk.win = seg(t, T.ni - 0.05, T.recuperan + 0.6); tk.gridAt = [0, 0.002, 0];
    s.t3 = { y85: lerp(-0.75, 0.32, eo(seg(t, T.n85 - 0.12, T.n85 + 0.45))), y100: lerp(-0.45, 0.0, eo(seg(t, T.n85 + 0.1, T.n85 + 0.6))) }; }

  // ---- B9 · «¿Cuánto te devuelve tu décimo?»: sale de la cuadrícula, se vuelve 20 monedas, se deshacen 7 (quedan 13) y vuelan a otro del público
  if (t >= T.c4 && t < T.c3) { const f = heroPath(t, T.cuanto8 - 0.05, T.cuanto8 + 1.2, T.heroC, T.heroD, 0.3), dis = seg(t, T.media - 0.05, T.media + 0.7);
    if (dis < 1) tk.hero = { pos: f.pos, rot: f.rot, bend: f.bend, glow: 0.6, dissolve: dis, dustTo: [0, 0.97, 1.0] };
    const fly = seg(t, T.pero8 + 0.05, T.otro + 0.1);
    s.cr = { k: 0.22 + 0.78 * ramp(t, T.pero8 - 0.3, T.pero8 + 0.3), spot: seg(t, T.pero8, T.lleva + 0.1), cheer: seg(t, T.otro - 0.1, T.c3), who: [6, 9] };
    s.co = { table: 1, stack: seg(t, T.media + 0.05, T.n13 + 0.35), vanish: seg(t, T.n13 + 0.3, T.cada8 + 0.6), fly, target: s.cr };
    s.n2 = { txt: euro(countTo(20, 13, seg(t, T.n13 + 0.3, T.cada8 + 0.6))) + ' €', sub: 'DE MEDIA, POR DÉCIMO', op: neonOn(t, T.n13 - 0.15) * (1 - ramp(t, T.pero8 + 0.1, T.pero8 + 0.45)), cam: [15, 0.6] }; }

  // ---- B10 · (corte c3) vuelta a la montaña: el mismo plano del principio
  return s; }

// ---- las luces que siguen a lo que se mira (centro, tamaño, juego de luces) y el paso de un tramo a otro (rigMix)
function lightsAt(t, s) { const T = TT, mtn = [_v(0, 1.5, -2.2), 3, RIG.stage];
  if (t < 7.7 || t >= T.c3) return [mtn, mtn, 0];
  const hc = s.tk.hero ? _v(...s.tk.hero.pos) : _v(...T.heroB.pos), hero = [hc, 0.45, RIG.hero];
  if (t < 10.0) return [mtn, hero, ramp(t, 7.7, 8.6)];
  const drum = [_v(0, 1.5, -1.6), 1.2, RIG.stage];
  if (t < 12.7) return [[_v(...T.heroB.pos), 0.45, RIG.hero], drum, ramp(t, 10.0, 10.8)];
  const cup = [_v(0, 1.0, -0.62), 0.6, RIG.hero];
  if (t < T.c1) return [drum, cup, ramp(t, 12.8, 13.6)];
  const cop = [_v(0, 1.0, -0.6), 1.5, RIG.stage];
  if (t < T.c2) return [cop, cop, 0];
  const tab = [_v(0, 1.02, 1.0), 0.35, RIG.hero], gor = [_v(0, 1.1, -0.4), 0.7, RIG.stage];
  if (t < 24) return [tab, gor, t >= T.c5 ? 1 : 0];
  const seaHi = [_v(0.3, 0, 0.79), 1.5, RIG.stage];
  if (t < 30) return [gor, seaHi, ramp(t, 27.6, 28.6)];
  const grid = [_v(0, 0.2, -0.3), 1.6, RIG.stage];
  if (t < T.c4) return [seaHi, grid, ramp(t, 32.9, 33.8)];
  const tab2 = [_v(0, 1.02, 1.0), 0.35, RIG.hero], hall = [_v(-0.6, 0.2, 8.5), 2.5, RIG.stage];
  return [tab2, hall, ramp(t, T.pero8 + 0.3, T.lleva)]; }

// ---- fundido a negro en los cortes
function fillAt(t) { const T = TT; return { k: Math.max(dip(t, T.c1), dip(t, T.c2), dip(t, T.c5), dip(t, T.c4), dip(t, T.c3)), c: [0, 0, 0] }; }

// ---- poner un letrero de neón: en el mundo (pos, sc) o delante de la cámara (cam: [grados sobre el centro, ancho del encuadre, distancia])
function signSet(m, o, w, st) { if (!o || (o.op ?? 1) <= 0.004) { m.visible = false; return; } m.visible = true; neonDraw(m, o.txt, o.col || '#ffd28a', o.sub || ''); m.material.opacity = o.op ?? 1;
  if (o.cam) camSign(m, o.cam[0], o.cam[2] ?? st.p.distanceTo(st.l), o.cam[1], w); else { m.position.set(...o.pos); m.scale.setScalar(o.sc ?? 1); }
  m.quaternion.copy(cam.quaternion); }

function stageAt(t, st) { NOW = t; const L = window.LAB ? labOf(t) : null; if (L && L.show) return stageLab(t, st, L);
  const s = stateAt(t);
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize(); bgSet(BG[s.bg]);
  const [A, B, k] = lightsAt(t, s); rigMix(A, B, k); stageLook(1, s.L); S.stage.visible = s.stage;
  S.tickets.visible = true; ticketsAt(t, s.tk);
  if (S.bombo) { S.bombo.visible = !!s.bm; if (s.bm) bomboAt(t, s.bm); }
  if (S.coins) { S.coins.visible = !!s.co; if (s.co) coinsAt(t, s.co); }
  if (S.crowd) { S.crowd.visible = !!s.cr && s.cr.k > 0.001; if (S.crowd.visible) crowdAt(t, s.cr); }
  S.cal.visible = !!s.cal; if (s.cal) calAt(t, s.cal);
  signSet(S.count, s.n1, 6.4, st); signSet(S.count2, s.n2, 1.6, st);
  S.tags.forEach((tg, i) => { const o = s.tags[i]; if (!o) tg.visible = false; else tagAt(tg, o); });
  const t3 = s.t3; S.t85.visible = S.t100.visible = !!t3;
  if (t3) { S.t85.position.set(0, t3.y85, -1.0); S.t85.rotation.set(0, 0, 0); S.t100.position.set(0, t3.y100, -0.85); S.t100.rotation.set(-1.2, 0, 0); }
}
// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: sin rótulos en el 3D (los subtítulos de la voz se ponen al montar, en Impact)
function buildHudPlan() { HFONT = MONO; HW = [700, 400]; }
function hudAt(t) { hudBegin(); }
window.labelsAt = function (t) { frame(t); return { p: [], h: [], k: [] }; };
// ---------------------------------------------------------------- un fotograma
function placeCam(st) { if (cam.fov !== st.f) { cam.fov = st.f; cam.updateProjectionMatrix(); } cam.position.copy(st.p); cam.up.set(0, 1, 0); cam.lookAt(st.l); cam.rotateZ(st.roll || 0); cam.updateMatrixWorld(); }
const vpOf = () => new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
const _fw = new THREE.Vector3(), _rt = new THREE.Vector3(), _up2 = new THREE.Vector3();
function frame(t) {
  placeCam(camAt(prevT(t, 1 / 60))); const prevVP = vpOf();
  placeCam(camAt(prevT(t, 1 / 36))); const PVP = vpOf();
  const st = camAt(t); placeCam(st); const VP = vpOf();
  stageAt(t, st); flowUpdate(t, VP, PVP); fxUpdate(t, VP, PVP);
  const d = Math.max(0.05, st.p.distanceTo(st.l)); cam.getWorldDirection(_fw); _rt.setFromMatrixColumn(cam.matrixWorld, 0); _up2.setFromMatrixColumn(cam.matrixWorld, 1);
  const P0 = cam.position.clone().addScaledVector(_fw, d), Px = P0.clone().addScaledVector(_rt, d * 0.4), Py = P0.clone().addScaledVector(_up2, d * 0.4);
  const a = [P0, Px, Py].map(p => p.clone().applyMatrix4(VP)), b = [P0, Px, Py].map(p => p.clone().applyMatrix4(prevVP));
  const m = a.map((q, i) => [q.x - b[i].x, q.y - b[i].y]), dx = [a[1].x - a[0].x, a[1].y - a[0].y], dy = [a[2].x - a[0].x, a[2].y - a[0].y];
  const det = dx[0] * dy[1] - dy[0] * dx[1] || 1e-6, N = [[m[1][0] - m[0][0], m[2][0] - m[0][0]], [m[1][1] - m[0][1], m[2][1] - m[0][1]]];
  const inv = [[dy[1] / det, -dy[0] / det], [-dx[1] / det, dx[0] / det]];
  const J = [N[0][0] * inv[0][0] + N[0][1] * inv[1][0], N[0][0] * inv[0][1] + N[0][1] * inv[1][1], N[1][0] * inv[0][0] + N[1][1] * inv[1][0], N[1][0] * inv[0][1] + N[1][1] * inv[1][1]];
  post.uniforms.m0.value.set(m[0][0], m[0][1]); post.uniforms.a0.value.set(a[0].x, a[0].y); post.uniforms.J.value.set(...J);
  post.uniforms.flash.value = flashAt(t); post.uniforms.white.value = whiteAt(t); post.uniforms.tint.value.set(0, 0, 0);
  if (typeof fillAt === 'function') { const F = fillAt(t); post.uniforms.fillk.value = F.k; post.uniforms.fillc.value.set(F.c[0], F.c[1], F.c[2]); }
  { const D = typeof dofAt === 'function' ? dofAt(t, st) : null; dofM.uniforms.focus.value = D ? D.focus : d; dofM.uniforms.scale.value = D ? D.scale : 0; }
  return st;
}
function blurPass(src, dst, dx, dy) { quad.material = blurM; blurM.uniforms.tA.value = src.texture; blurM.uniforms.d.value.set(dx, dy); renderer.setRenderTarget(dst); renderer.render(quadScene, quadCam); }
let SRC = rtA;                                     // la imagen que sigue (con profundidad de campo si toca)
function drawFrame(t) {
  nightUpdate(t);                                  // luces baratas de la noche con la cámara definitiva (también en portadas)
  renderer.setRenderTarget(rtA); renderer.render(scene, cam); SRC = rtA;
  if (dofM.uniforms.scale.value > 0) { quad.material = dofM; dofM.uniforms.tA.value = rtA.texture; dofM.uniforms.tD.value = rtA.depthTexture; dofM.uniforms.logF.value = Math.log2(cam.far + 1);
    renderer.setRenderTarget(rtD); renderer.render(quadScene, quadCam); SRC = rtD; }
  renderer.setRenderTarget(rtF); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(fxScene, cam);
  quad.material = brightM; brightM.uniforms.tA.value = SRC.texture; brightM.uniforms.tF.value = rtF.texture; renderer.setRenderTarget(rtB[0]); renderer.render(quadScene, quadCam);
  blurPass(rtB[0], rtB[1], 1 / BLW, 0); blurPass(rtB[1], rtB[0], 0, 1 / BLH);
  blurPass(rtB[0], rtC[1], 2 / BLW, 0); blurPass(rtC[1], rtC[0], 0, 2 / BLH); blurPass(rtC[0], rtC[1], 3 / BLW, 0); blurPass(rtC[1], rtC[0], 0, 3 / BLH);
  hg.getImageData(0, 0, 1, 1); hudTex.needsUpdate = true; post.uniforms.tH.value = hudTex;
  quad.material = post; post.uniforms.tA.value = SRC.texture; post.uniforms.tF.value = rtF.texture; post.uniforms.tB.value = rtB[0].texture; post.uniforms.tC.value = rtC[0].texture; post.uniforms.time.value = t;
  renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
}
window.renderAt = function (t) {
  frame(t);
  if (window.camOverride) { window.camOverride(cam, v3); post.uniforms.m0.value.set(0, 0); post.uniforms.J.value.set(0, 0, 0, 0); const VP = vpOf(); flowUpdate(t, VP, VP); fxUpdate(t, VP, VP); }
  if (window.dbgHide) window.dbgHide();
  hudAt(t); drawFrame(t);
  return true;
};
// portada (sin HUD)
window.renderCover = function () {
  const t = window.COVER_T ? Number(window.COVER_T) : 0.6; frame(t);
  if (window.COVER_CAM) { const C = window.COVER_CAM; cam.fov = C[6]; cam.updateProjectionMatrix(); cam.position.set(C[0], C[1], C[2]); cam.up.set(0, 1, 0); cam.lookAt(C[3], C[4], C[5]); cam.updateMatrixWorld(); }
  if (window.camOverride) window.camOverride(cam, v3);
  const VP = vpOf(); flowUpdate(t, VP, VP); fxUpdate(t, VP, VP);
  post.uniforms.m0.value.set(0, 0); post.uniforms.J.value.set(0, 0, 0, 0); post.uniforms.flash.value = 0; post.uniforms.white.value = 0;
  hudBegin(); drawFrame(t);
  return true;
};

(async () => {
  const F = '../../../engine/fonts/';
  const faces = [new FontFace('SpaceMono', `url(${F}SpaceMono-Bold.ttf)`, { weight: '700' }), new FontFace('SpaceMono', `url(${F}SpaceMono-Regular.ttf)`, { weight: '400' }),
    new FontFace('DejaVuMono', `url(${F}DejaVuSansMono-Bold.ttf)`, { weight: '700' }), new FontFace('DejaVuMono', `url(${F}DejaVuSansMono-Bold.ttf)`, { weight: '400' }),
    new FontFace('Inter', `url(${F}Inter-Black.otf)`, { weight: '900' }), new FontFace('Inter', `url(${F}Inter-Bold.otf)`, { weight: '700' }), new FontFace('Inter', `url(${F}Inter-Medium.otf)`, { weight: '500' })];
  for (const f of faces) { await f.load(); document.fonts.add(f); }
  const lines = await (await fetch('../tiempos.json')).json();
  VENV = await (await fetch('../voz_env.json')).json();
  WORDS = lines.flatMap((l, li) => l.words.map(w => ({ ...w, n: norm(w.w), li: li + 1 })));
  END = lines[lines.length - 1].end + 1.2;
  const atL = (li, word, k = 1) => { const exact = word.startsWith('='), key = norm(word); let c = 0; for (const w of WORDS) if (w.li === li && (exact ? w.n === key : w.n.startsWith(key)) && ++c === k) return w.start - 0.03; console.error('ERROR sin palabra ' + li + ' ' + word); return 1e9; };
  // una clave por palabra: K['brasil_1'], K['ondas_5'], K['200000_7'], K['tonga_11']… (inicio de la palabra − 0,03 s; la primera vez que sale en esa frase)
  K = {}; for (const w of WORDS) { const key = w.n + '_' + w.li; if (K[key] === undefined) K[key] = w.start - 0.03; }
  K.start = 0; { const K0 = K; K = new Proxy(K0, { get: (o, k) => { if (typeof k === 'string' && !(k in o)) console.error('ERROR sin clave K.' + k); return o[k]; } }); }

  { const tl = new TTFLoader(); tl.reversed = true; FONT3 = new FontLoader().parse(await tl.loadAsync(F + 'Inter-Black.otf')); }   // OTF (CFF): contornos al revés que TTF
  mats(); buildMats(); S.flow = [];
  await loadEnv(); buildLights(); cam.near = 0.02; cam.far = 4000; cam.updateProjectionMatrix();
  await buildScene();
  await waitLoads();
  post.uniforms.ca.value = 0.08; post.uniforms.vig.value = 0.28; post.uniforms.bloom.value = 0.14;
  buildCam(); buildHudPlan();
  for (const m of LMS) m.resolution.set(W * PR, H * PR);
  window.K = K; window.END = END; window.dbgEval = s => eval(s); window.glLost = () => renderer.getContext().isContextLost();
  window.ready = true;
})().catch(e => { console.error('ERROR', e.stack || e); window.failed = String(e); });
