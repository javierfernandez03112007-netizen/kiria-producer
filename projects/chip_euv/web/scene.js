// «Kiria World, día 3» (kiria.ai, 21-11-2026): el rey firma la ley del homenaje semanal y la ciudad abre el sushi, la pastelería y el veterinario que pidieron tres seguidores.
// Javi: «mejores gráficos, más realistas: la fachada y la gente dentro por los cristales, coches, césped, personas con boca y ojos; que enganche».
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
// ---------------------------------------------------------------- «Así funciona: el chip»: LUZ Y FONDO
// Reflejos: un estudio de fotografía en HDR (Poly Haven, CC0; el mismo del microondas) para que el cristal y el metal del móvil y de la máquina
// tengan brillos de caja de luz de verdad. Fondo: una esfera oscura con degradado (arriba / abajo) y un halo detrás del objeto, que cambia de tono
// en cada tramo (fábrica ámbar, móvil azul, arena cálida, silicio naranja, vacío violeta…). Luces: principal con sombra, contraluz y relleno suave,
// colocadas alrededor de lo que mira la cámara.
const ASSET = '/projects/chip_euv/web/assets/', PH = '/projects/microondas/web/assets/ph/';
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
// ---------------------------------------------------------------- «Así funciona: el chip»: EL MÓVIL (de verdad, sin marca)
// Medidas de un móvil actual: 71,5 × 147 × 8,0 mm (unidades: metros). Pantalla en +z. Marco de titanio oscuro cepillado con bandas de antena,
// cristal delantero con la pantalla encendida (fondo oscuro, hora, fecha y un orificio para la cámara), trasera de cristal esmerilado con la isla de
// tres cámaras (anillos de metal, lentes con tratamiento iridiscente), flash, botones, USB-C y altavoz. Dentro: placa base con el procesador (el chip),
// memoria, componentes pequeños, batería, bobina de carga, cámaras y altavoz, para enseñarlo al volver transparente la trasera.
const PH_W = 0.0715, PH_L = 0.147, PH_T = 0.008, PH_R = 0.0095, PH_B = 0.0011;   // ancho, largo, grosor, radio de esquina, redondeo del canto
function phoneScreenTex() { const w = 1080, h = 2220; return canvasTex(w, h, (g) => {
  // fondo: degradado nocturno con ondas suaves (genérico)
  const gr = g.createLinearGradient(0, 0, w * 0.3, h); gr.addColorStop(0, '#0b1230'); gr.addColorStop(0.45, '#1b1446'); gr.addColorStop(1, '#05060f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { g.beginPath(); const y0 = h * (0.5 + i * 0.07); g.moveTo(-50, y0); for (let x = -50; x <= w + 50; x += 20) g.lineTo(x, y0 + 120 * Math.sin(x / 260 + i * 0.7) + 60 * Math.sin(x / 120 + i));
    g.lineTo(w + 50, h + 50); g.lineTo(-50, h + 50); g.closePath(); const c = g.createLinearGradient(0, y0 - 150, 0, h); c.addColorStop(0, `rgba(${90 + i * 18},${70 + i * 10},${200 - i * 10},0.22)`); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fill(); }
  const glow = g.createRadialGradient(w * 0.7, h * 0.62, 10, w * 0.7, h * 0.62, w * 0.8); glow.addColorStop(0, 'rgba(120,90,255,0.28)'); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
  // barra de estado: hora pequeña, cobertura, wifi, batería
  g.fillStyle = '#f2f4f8'; g.font = '600 46px Inter'; g.textBaseline = 'middle'; g.fillText('10:24', 90, 92);
  for (let i = 0; i < 4; i++) g.fillRect(w - 330 + i * 22, 108 - 14 - i * 9, 14, 14 + i * 9);
  g.lineWidth = 7; g.strokeStyle = '#f2f4f8'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w - 200, 116, 14 + i * 13, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
  g.lineWidth = 4; rr(g, w - 150, 76, 70, 36, 9); g.stroke(); g.fillRect(w - 145, 81, 48, 26); g.fillRect(w - 76, 88, 6, 12);
  // la hora grande y la fecha
  g.textAlign = 'center'; g.font = '500 300px Inter'; g.fillStyle = 'rgba(245,247,255,0.96)'; g.fillText('10:24', w / 2, 560);
  g.font = '600 56px Inter'; g.fillStyle = 'rgba(230,234,250,0.85)'; g.fillText('martes, 1 de diciembre', w / 2, 330);
  // barra para desbloquear y dos accesos (linterna, cámara) genéricos
  g.fillStyle = 'rgba(255,255,255,0.85)'; rr(g, w / 2 - 190, h - 70, 380, 14, 7); g.fill();
  for (const x of [170, w - 170]) { g.fillStyle = 'rgba(30,32,48,0.55)'; g.beginPath(); g.arc(x, h - 250, 75, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 7; rr(g, 145, h - 290, 50, 80, 12); g.stroke(); rr(g, w - 205, h - 275, 70, 50, 12); g.stroke(); g.beginPath(); g.arc(w - 170, h - 250, 14, 0, 7); g.stroke();
}); }
// textura de la placa base: verde muy oscuro con pistas doradas y serigrafía mínima (sin marcas)
function boardTex() { const w = 1024, h = 1024; return canvasTex(w, h, (g) => { g.fillStyle = '#0b1f1a'; g.fillRect(0, 0, w, h); const R = rng(41);
  g.lineCap = 'round'; for (let i = 0; i < 260; i++) { let x = R() * w, y = R() * h; g.strokeStyle = `rgba(${150 + R() * 60 | 0},${120 + R() * 40 | 0},50,${0.25 + R() * 0.35})`; g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { if (R() < 0.5) x += (R() - 0.5) * 260; else y += (R() - 0.5) * 260; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(210,170,80,${0.5 + R() * 0.4})`; const x = R() * w, y = R() * h; g.beginPath(); g.arc(x, y, 2 + R() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(220,230,220,0.35)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) g.strokeRect(R() * w, R() * h, 20 + R() * 60, 14 + R() * 40); }); }
// placa de forma redondeada: ancho w, alto h (en el plano xy), grosor d (en z), radio r; bisel b
function rplate(w, h, d, r, m, b = 0) { const s = rrShape(w - 2 * b, h - 2 * b, Math.max(0.0002, r - b)), geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.00005, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 24 });
  geo.translate(0, 0, -(d - 2 * b) / 2); geo.computeVertexNormals(); return new THREE.Mesh(geo, m); }
function phoneMats() {
  return {
    frame: new THREE.MeshPhysicalMaterial({ color: 0x3b3d42, metalness: 1, roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.25, envMapIntensity: 0.8 }),
    band: new THREE.MeshStandardMaterial({ color: 0x17181b, metalness: 0.1, roughness: 0.6 }),
    back: new THREE.MeshPhysicalMaterial({ color: 0x17181c, metalness: 0.1, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.5, transparent: true, opacity: 1, envMapIntensity: 0.45 }),
    plateau: new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, metalness: 0.2, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 1, envMapIntensity: 0.6 }),
    ring: new THREE.MeshPhysicalMaterial({ color: 0x5b5e64, metalness: 1, roughness: 0.18 }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x07080c, metalness: 0.3, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [300, 800], envMapIntensity: 1.6 }),
    lensIn: new THREE.MeshStandardMaterial({ color: 0x0a0c12, metalness: 0.6, roughness: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.6 }),
    flash: new THREE.MeshStandardMaterial({ color: 0xf1e6c8, roughness: 0.35, emissive: 0xffe9b0, emissiveIntensity: 0.05 }),
    board: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.2, envMapIntensity: 0.5 }),
    soc: new THREE.MeshPhysicalMaterial({ color: 0x111215, metalness: 0.5, roughness: 0.32, clearcoat: 0.6, emissive: 0x2ad8ff, emissiveIntensity: 0 }),
    socLid: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.28 }),
    ic: new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.3, roughness: 0.45, envMapIntensity: 0.5 }),
    smd: new THREE.MeshStandardMaterial({ color: 0x7d6a4e, metalness: 0.4, roughness: 0.5 }),
    batt: new THREE.MeshStandardMaterial({ color: 0x3a3e45, metalness: 0.65, roughness: 0.5, envMapIntensity: 0.5 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb8733e, metalness: 1, roughness: 0.32 }),
    shield: new THREE.MeshStandardMaterial({ color: 0x6d7279, metalness: 1, roughness: 0.35, envMapIntensity: 0.55 }),
  };
}
function buildPhone() {
  const M = phoneMats(), P = new THREE.Group(), U = P.userData; U.M = M; M.glass.emissiveMap = phoneScreenTex(); M.board.map = boardTex();
  // marco: anillo redondeado (por fuera, el canto redondeado; por dentro, hueco para las piezas)
  { const outer = rrShape(PH_W - 2 * PH_B, PH_L - 2 * PH_B, PH_R - PH_B), inner = rrShape(PH_W - 0.0028, PH_L - 0.0028, PH_R - 0.0014); outer.holes.push(new THREE.Path(inner.getPoints(64).reverse()));
    const geo = new THREE.ExtrudeGeometry(outer, { depth: PH_T - 2 * PH_B, bevelEnabled: true, bevelSize: PH_B, bevelThickness: PH_B, bevelSegments: 6, curveSegments: 40 }); geo.translate(0, 0, -(PH_T - 2 * PH_B) / 2);
    P.add(new THREE.Mesh(geo, M.frame)); }
  // bandas de antena (finas, en el marco)
  for (const [x, y, w, h] of [[PH_W / 2, 0.055, 0.0012, 0.0016], [-PH_W / 2, -0.06, 0.0012, 0.0016], [0.018, PH_L / 2, 0.0016, 0.0012], [-0.02, -PH_L / 2, 0.0016, 0.0012]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.0004, h, PH_T * 0.86), M.band); b.position.set(x, y, 0); P.add(b); }
  // botones: encendido (derecha), volumen (izquierda, dos)
  const btn = (x, y, len) => { const g = new THREE.CapsuleGeometry(0.0011, len, 6, 16); const m = new THREE.Mesh(g, M.frame); m.scale.set(1, 1, 1.4); m.position.set(x, y, 0.0002); P.add(m); };
  btn(PH_W / 2 + 0.0004, 0.022, 0.017); btn(-PH_W / 2 - 0.0004, 0.032, 0.011); btn(-PH_W / 2 - 0.0004, 0.016, 0.011);
  // abajo: USB-C y rejillas del altavoz
  { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.0013, 0.0058, 6, 16), M.dark); s.rotation.z = Math.PI / 2; s.position.set(0, -PH_L / 2 - 0.0002, 0); s.scale.set(1, 1, 0.9); P.add(s);
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { const h = cyl(0.00045, 0.00045, 0.002, M.dark, 10); h.position.set(sd * (0.0095 + i * 0.0021), -PH_L / 2 + 0.0004, 0); P.add(h); } }
  // cristal delantero con la pantalla (y el orificio de la cámara delantera)
  { const fg = rplate(PH_W - 0.0016, PH_L - 0.0016, 0.0007, PH_R - 0.0008, M.glass, 0.0003); fg.position.z = PH_T / 2 - 0.0003; P.add(fg); U.front = fg;
    // borde negro fino por debajo del cristal (marco de la pantalla)
    const bez = rplate(PH_W - 0.0017, PH_L - 0.0017, 0.0002, PH_R - 0.0009, M.dark); bez.position.z = PH_T / 2 - 0.0009; P.add(bez);
    const hole = cyl(0.0016, 0.0016, 0.0001, new THREE.MeshBasicMaterial({ color: 0x000000 }), 24); hole.rotation.x = Math.PI / 2; hole.position.set(0, PH_L / 2 - 0.0082, PH_T / 2 + 0.00006); P.add(hole);
    // UV de la pantalla: el cristal es una extrusión: se le ponen UV planas (x, y) → (u, v)
    const pos = fg.geometry.attributes.position, uv = new Float32Array(pos.count * 2), sw = PH_W - 0.0034, sl = PH_L - 0.0034;
    for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / sw + 0.5; uv[i * 2 + 1] = pos.getY(i) / sl + 0.5; } fg.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  // trasera de cristal esmerilado
  { const bg = rplate(PH_W - 0.0016, PH_L - 0.0016, 0.0007, PH_R - 0.0008, M.back, 0.0003); bg.position.z = -PH_T / 2 + 0.0003; P.add(bg); U.back = bg; }
  // isla de cámaras (arriba a la izquierda vista por detrás: x > 0 en coordenadas del móvil)
  { const isl = new THREE.Group(); isl.position.set(0.0155, PH_L / 2 - 0.0215, -PH_T / 2 - 0.0002); P.add(isl); U.isl = isl;
    const pl = rplate(0.034, 0.036, 0.0016, 0.0075, M.plateau, 0.0005); pl.position.z = -0.0006; isl.add(pl); U.plateau = pl;
    const lens = (x, y, r) => { const g = new THREE.Group(); g.position.set(x, y, -0.0016); isl.add(g);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 0.0016, 48, 1, false), M.ring); ring.rotation.x = Math.PI / 2; ring.position.z = -0.0004; g.add(ring);
      const tr = new THREE.Mesh(new THREE.TorusGeometry(r * 0.93, r * 0.07, 10, 48), M.ring); tr.position.z = -0.0012; g.add(tr);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 0.88, 48), M.lens); gl.rotation.y = Math.PI; gl.position.z = -0.00125; g.add(gl);
      const ap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.42, 40), M.lensIn); ap.rotation.y = Math.PI; ap.position.z = -0.0012; g.add(ap);
      const ap2 = new THREE.Mesh(new THREE.RingGeometry(r * 0.46, r * 0.6, 40), new THREE.MeshStandardMaterial({ color: 0x1a2236, metalness: 0.8, roughness: 0.2 })); ap2.rotation.y = Math.PI; ap2.position.z = -0.00121; g.add(ap2);
      const ap3 = new THREE.Mesh(new THREE.RingGeometry(r * 0.66, r * 0.72, 40), new THREE.MeshStandardMaterial({ color: 0x2c3140, metalness: 0.9, roughness: 0.25 })); ap3.rotation.y = Math.PI; ap3.position.z = -0.00122; g.add(ap3);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 40, 12, 0, Math.PI * 2, 0, 0.32), M.lens); dome.rotation.x = -Math.PI / 2; dome.scale.y = 0.35; dome.position.z = -0.0009; g.add(dome); };
    lens(-0.0082, 0.0085, 0.0068); lens(-0.0082, -0.0085, 0.0068); lens(0.0085, 0.0, 0.0068);
    const fl = cyl(0.0021, 0.0021, 0.0006, M.flash, 28); fl.rotation.x = Math.PI / 2; fl.position.set(0.0095, 0.0115, -0.0016); isl.add(fl);
    const mic = cyl(0.0005, 0.0005, 0.0006, M.dark, 12); mic.rotation.x = Math.PI / 2; mic.position.set(0.0095, -0.012, -0.0016); isl.add(mic); }
  // ---- por dentro (se ve al volver transparente la trasera): placa en L arriba, batería abajo, bobina, cámaras, altavoz
  { const In = new THREE.Group(); In.position.z = -0.0012; P.add(In); U.inner = In; const z0 = -PH_T / 2 + 0.0035;
    const bd = rplate(0.052, 0.058, 0.0009, 0.004, M.board); bd.position.set(-0.004, 0.039, z0); In.add(bd); U.board = bd;
    // el procesador (el chip): encapsulado negro con la tapa metálica; brilla al nombrarlo
    const soc = new THREE.Group(); soc.position.set(-0.010, 0.036, z0 - 0.0009); In.add(soc); U.soc = soc;
    const pk = rplate(0.0145, 0.0145, 0.0011, 0.0008, M.soc, 0.0002); soc.add(pk); const lid = rplate(0.011, 0.011, 0.0003, 0.0006, M.socLid, 0.0001); lid.position.z = -0.0007; soc.add(lid);
    // memoria y otros chips
    for (const [x, y, w, h] of [[0.006, 0.042, 0.011, 0.009], [0.006, 0.028, 0.009, 0.007], [-0.024, 0.052, 0.007, 0.007], [-0.022, 0.024, 0.006, 0.008], [0.012, 0.058, 0.008, 0.005]]) {
      const c = rplate(w, h, 0.0008, 0.0004, M.ic, 0.0001); c.position.set(x, y, z0 - 0.0008); In.add(c); }
    // blindajes metálicos y componentes pequeños
    { const sh = rplate(0.016, 0.011, 0.0012, 0.0006, M.shield, 0.0002); sh.position.set(0.012, 0.012 + 0.03, z0 - 0.0011); sh.position.y = 0.05; In.add(sh); }
    { const R = rng(9); for (let i = 0; i < 90; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.0008 + R() * 0.0008, 0.0005 + R() * 0.0004, 0.0005), R() < 0.5 ? M.smd : M.ic); s.position.set(-0.028 + R() * 0.048, 0.013 + R() * 0.05, z0 - 0.0007); In.add(s); } }
    // batería (bolsa plateada), bobina de cobre encima, motor de vibración, altavoz
    const bt = rplate(0.058, 0.074, 0.0042, 0.003, M.batt, 0.0008); bt.position.set(0, -0.036, z0 + 0.0012); In.add(bt);
    { const coil = new THREE.Group(); coil.position.set(0, -0.03, z0 - 0.0012); In.add(coil); for (let i = 0; i < 14; i++) { const r = 0.008 + i * 0.0011; const tor = new THREE.Mesh(new THREE.TorusGeometry(r, 0.00035, 6, 72), M.copper); coil.add(tor); } }
    { const tap = rplate(0.016, 0.006, 0.003, 0.001, M.shield, 0.0004); tap.position.set(-0.018, -0.066, z0); In.add(tap); const spk = rplate(0.018, 0.009, 0.003, 0.002, M.ic, 0.0004); spk.position.set(0.016, -0.066, z0); In.add(spk); }
    // módulos de cámara bajo la isla
    for (const [x, y] of [[0.0073, 0.0645], [0.0073, 0.0475], [0.024, 0.056]]) { const cm = cyl(0.0052, 0.0052, 0.004, M.ic, 32); cm.rotation.x = Math.PI / 2; cm.position.set(x, y, z0); In.add(cm); }
    In.visible = false; }
  P.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return P; }
// estado: screen = brillo de la pantalla (0–1), xray = trasera transparente (0–1), glow = brillo del chip (0–1)
function phoneState(P, { screen = 1, xray = 0, glow = 0 } = {}) { const U = P.userData, M = U.M;
  M.glass.emissiveIntensity = 1.15 * screen;
  const op = 1 - 0.93 * clamp(xray); M.back.opacity = op; M.plateau.opacity = Math.min(1, op + 0.15); M.back.depthWrite = op > 0.98; M.plateau.depthWrite = op > 0.98;
  U.inner.visible = xray > 0.01; U.isl.children.forEach(c => { if (c !== U.plateau) c.visible = xray < 0.6; });
  M.soc.emissiveIntensity = 1.6 * glow; }
// ---------------------------------------------------------------- «Así funciona: el chip»: LA MÁQUINA EUV Y LA SALA LIMPIA (recreación, sin marcas)
// Unidades: metros. La máquina va a lo largo de x: el módulo de la fuente de luz (donde caen las gotas) a la izquierda (x ≈ −2,6…−0,4) con su ventanilla
// redonda mirando a la cámara (+z); el escáner (la parte grande, x ≈ 0…6), conductos y bandejas de cables arriba, torres de luces de estado y el suelo
// técnico de baldosas perforadas. La sala: paredes blancas y techo de filtros con luz ámbar (las salas de litografía usan luz amarilla).
const MCH = { win: new THREE.Vector3(-1.5, 1.45, 1.215), winR: 0.19, chamber: new THREE.Vector3(-1.5, 1.45, 0.55) };
function panelTex(seed = 1, tone = '#e9ebee') { return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); const R = rng(seed);
  // juntas de los paneles, rejillas de ventilación y algún tornillo
  g.strokeStyle = 'rgba(60,64,72,0.55)'; g.lineWidth = 3; for (const x of [0, 340, 690, 1024]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (const y of [0, 520, 1024]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let k = 0; k < 3; k++) { const x0 = 40 + R() * 700, y0 = 600 + R() * 300; g.fillStyle = 'rgba(70,74,82,0.6)'; for (let i = 0; i < 8; i++) g.fillRect(x0, y0 + i * 12, 200, 5); }
  g.fillStyle = 'rgba(90,94,100,0.7)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(R() * w, R() * h, 3, 0, 7); g.fill(); }
  const n = g.createLinearGradient(0, 0, 0, h); n.addColorStop(0, 'rgba(255,255,255,0.06)'); n.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = n; g.fillRect(0, 0, w, h); }); }
function floorTex() { return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#b9bcc2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,44,50,0.7)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  g.fillStyle = 'rgba(50,54,60,0.55)'; for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { g.beginPath(); g.arc(60 + i * 38, 60 + j * 38, 9, 0, 7); g.fill(); } }); }
function stripeTex() { return canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#e8b600'; g.fillRect(0, 0, w, h); g.fillStyle = '#16161a'; for (let x = -64; x < w + 64; x += 40) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 20, h); g.lineTo(x + 20 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); } }); }
function buildMachine() { const G = new THREE.Group(), U = G.userData;
  const white = new THREE.MeshStandardMaterial({ map: panelTex(3), color: 0xffffff, roughness: 0.48, metalness: 0.05, envMapIntensity: 0.6 });
  const white2 = new THREE.MeshStandardMaterial({ map: panelTex(8, '#dfe2e6'), color: 0xffffff, roughness: 0.5, metalness: 0.05, envMapIntensity: 0.6 });
  const grey = new THREE.MeshStandardMaterial({ color: 0x3a3e45, roughness: 0.55, metalness: 0.4, envMapIntensity: 0.6 }), steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.32, metalness: 1, envMapIntensity: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.6, metalness: 0.2 });
  const box = (w, h, d, m, x, y, z, r = 0.04) => { const b = rbox(w, h, d, m, r); b.position.set(x, y, z); G.add(b); return b; };
  // el escáner: tres cuerpos escalonados sobre su zócalo
  box(6.2, 0.22, 2.7, grey, 3.0, 0.11, 0);
  box(6.0, 2.1, 2.5, white, 3.0, 1.27, 0, 0.06); box(4.2, 0.75, 2.2, white2, 2.4, 2.7, -0.05, 0.06); box(1.5, 0.5, 1.6, white2, 5.1, 2.57, -0.2, 0.05);
  // la fuente de luz (izquierda) con su ventanilla redonda, unida al escáner por un conducto
  box(2.3, 0.22, 2.5, grey, -1.5, 0.11, 0);
  // módulo de la fuente: caja hueca (para ver por la ventanilla la cámara de vacío de dentro): frente con agujero, trasera, laterales, techo y suelo
  { const W2 = 2.2, H2 = 2.6, D2 = 2.4, cx = -1.5, cy = 1.52, th = 0.06, sh = rrShape(W2, H2, 0.07), hole = new THREE.Path(); hole.absarc(MCH.win.x - cx, MCH.win.y - cy, MCH.winR, 0, Math.PI * 2, true); sh.holes.push(hole);
    const fg = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 48 }); fg.translate(0, 0, -th / 2);
    const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, fg.attributes.position.getX(i) / W2 + 0.5, fg.attributes.position.getY(i) / H2 + 0.5);
    const fr = new THREE.Mesh(fg, white2); fr.position.set(cx, cy, D2 / 2 - th / 2); G.add(fr);
    box(W2, H2, th, white2, cx, cy, -D2 / 2 + th / 2, 0.03); box(th, H2, D2, white2, cx - W2 / 2 + th / 2, cy, 0, 0.03); box(th, H2, D2, white2, cx + W2 / 2 - th / 2, cy, 0, 0.03);
    box(W2, th, D2, white2, cx, cy + H2 / 2 - th / 2, 0, 0.03); box(W2, th, D2, white2, cx, cy - H2 / 2 + th / 2, 0, 0.03); }
  { const d = cyl(0.32, 0.32, 1.0, steel, 40); d.rotation.z = Math.PI / 2; d.position.set(-0.1, 1.9, 0); G.add(d); for (const x of [-0.45, 0.25]) { const f = cyl(0.4, 0.4, 0.06, steel, 40); f.rotation.z = Math.PI / 2; f.position.set(x, 1.9, 0); G.add(f); } }
  { const fr = new THREE.Mesh(new THREE.TorusGeometry(MCH.winR + 0.03, 0.035, 16, 64), steel); fr.position.copy(MCH.win); G.add(fr);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = cyl(0.012, 0.012, 0.03, steel, 10); b.rotation.x = Math.PI / 2; b.position.set(MCH.win.x + Math.cos(a) * (MCH.winR + 0.075), MCH.win.y + Math.sin(a) * (MCH.winR + 0.075), MCH.win.z + 0.01); G.add(b); }
    const gl = new THREE.Mesh(new THREE.CircleGeometry(MCH.winR, 64), new THREE.MeshPhysicalMaterial({ color: 0x0a0814, roughness: 0.02, metalness: 0, transmission: 0, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false }));
    gl.position.copy(MCH.win); gl.position.z -= 0.005; G.add(gl); U.glass = gl;
    // túnel de la ventanilla hasta la cámara de vacío (por dentro, oscuro)
    const tun = new THREE.Mesh(new THREE.CylinderGeometry(MCH.winR, MCH.winR, 0.5, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x15141c, roughness: 0.35, metalness: 0.85, side: THREE.BackSide }));
    tun.rotation.x = Math.PI / 2; tun.position.set(MCH.win.x, MCH.win.y, MCH.win.z - 0.25); G.add(tun); }
  // franjas de aviso amarillas y negras en el zócalo, asas, rejillas
  { const st = new THREE.MeshStandardMaterial({ map: stripeTex(), roughness: 0.6 }); st.map.wrapS = THREE.RepeatWrapping; st.map.repeat.set(12, 1);
    for (const [x, w] of [[3.0, 6.2], [-1.5, 2.3]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.08), st); s.position.set(x, 0.12, 1.36); G.add(s); } }
  for (const x of [1.2, 3.0, 4.8]) { const h = cyl(0.014, 0.014, 0.45, steel, 12); h.position.set(x, 1.3, 1.27); G.add(h); for (const y of [1.075, 1.525]) { const k = cyl(0.016, 0.016, 0.05, steel, 10); k.rotation.x = Math.PI / 2; k.position.set(x, y, 1.25); G.add(k); } }
  { const led = new THREE.MeshBasicMaterial({ color: 0x5fc8ff }); U.led = led; for (const [x, y, z, w, h] of [[3.0, 2.33, 1.255, 5.9, 0.018], [3.0, 0.245, 1.255, 6.0, 0.012], [-1.5, 2.83, 1.205, 2.1, 0.018]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), led); l.position.set(x, y, z + 0.006); G.add(l); } }
  // bandejas de cables, tubos y conductos por arriba
  { for (let i = 0; i < 6; i++) { const p = cyl(0.045 + (i % 3) * 0.015, 0.045 + (i % 3) * 0.015, 7.8, i % 2 ? steel : grey, 20); p.rotation.z = Math.PI / 2; p.position.set(2.0, 3.25 + (i % 2) * 0.12, -0.9 + i * 0.3); G.add(p); }
    const tray = box(8.0, 0.06, 0.5, steel, 2.0, 3.55, 0.6, 0.01); for (let i = 0; i < 10; i++) { const c = cyl(0.02, 0.02, 7.8, [dark, grey, new THREE.MeshStandardMaterial({ color: 0x2a4a8a, roughness: 0.5 })][i % 3], 10); c.rotation.z = Math.PI / 2; c.position.set(2.0, 3.6, 0.42 + i * 0.04); G.add(c); } }
  // torres de luces de estado (verde, ámbar, rojo): se encienden con «máquina»
  U.lamps = []; for (const [x, z] of [[6.05, 1.1], [-0.45, 1.1]]) { const p = cyl(0.015, 0.015, 0.35, steel, 10); p.position.set(x, 3.25, z); G.add(p);
    ['#1fd65f', '#ffb21a', '#ff3b30'].forEach((c, i) => { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 0.1, roughness: 0.4 }); const l = cyl(0.045, 0.045, 0.09, m, 24); l.position.set(x, 3.47 + i * 0.095, z); G.add(l); U.lamps.push(m); }); }
  // pantalla de mando en un brazo (con datos genéricos)
  { const arm = cyl(0.02, 0.02, 0.6, steel, 10); arm.rotation.z = Math.PI / 2; arm.position.set(5.6, 1.6, 1.5); G.add(arm);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 0.0, emissiveMap: canvasTex(512, 340, (g, w, h) => { g.fillStyle = '#06121c'; g.fillRect(0, 0, w, h); g.fillStyle = '#39d3ff';
      g.font = '700 26px Inter'; g.fillText('EXPOSICIÓN', 24, 44); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(57,211,255,${0.35 + i * 0.1})`; g.fillRect(24, 80 + i * 38, 120 + (i * 97) % 300, 18); } g.strokeStyle = '#39d3ff'; g.lineWidth = 3; g.strokeRect(330, 70, 150, 150); }) }));
    scr.position.set(5.9, 1.6, 1.52); scr.rotation.y = -0.3; G.add(scr); U.screen = scr.material; }
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G; }
// la sala limpia: suelo técnico, paredes blancas, techo de filtros con luz ámbar
function buildCleanroom() { const G = new THREE.Group();
  const ft = floorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(40, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: ft, color: 0x9a9da3, roughness: 0.32, metalness: 0.35, envMapIntensity: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ map: panelTex(21, '#6b675f'), color: 0xffffff, roughness: 0.75, envMapIntensity: 0.25 }); wallM.map.wrapS = THREE.RepeatWrapping; wallM.map.repeat.set(6, 1);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.6), wallM); back.position.set(2, 2.3, -4.2); back.receiveShadow = true; G.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.6), wallM); side.rotation.y = Math.PI / 2; side.position.set(-5.5, 2.3, 2.8); G.add(side);
  // techo de filtros: retícula oscura con paneles de luz ámbar
  const lampM = new THREE.MeshBasicMaterial({ color: 0xc8924a }); S.ceilLamp = lampM;
  for (let i = -4; i <= 8; i++) for (let j = -3; j <= 4; j++) { if ((i + j) % 2) continue; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.5), lampM); p.rotation.x = Math.PI / 2; p.position.set(i * 1.2, 4.58, j * 1.2); G.add(p); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(2, 4.6, 0); G.add(ceil);
  return G; }
// el contador de precio de neón (encima de la máquina): v = cifra que se escribe
function neonSign(w, h, px = 1024) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.userData = { c, t, key: '' }; m.renderOrder = 8; return m; }
function neonDraw(m, txt, col = '#ffd28a', sub = '') { const U = m.userData, key = txt + '|' + col + '|' + sub; if (U.key === key) return; U.key = key; const c = U.c, g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, txt, 900, h * 0.62, w * 0.94);
  g.shadowColor = col; g.shadowBlur = h * 0.18; g.fillStyle = col; g.fillText(txt, w / 2, h * (sub ? 0.4 : 0.5)); g.shadowBlur = h * 0.06; g.fillStyle = '#fffaf0'; g.fillText(txt, w / 2, h * (sub ? 0.4 : 0.5));
  if (sub) { fitFont(g, sub, 800, h * 0.2, w * 0.8); g.shadowBlur = h * 0.08; g.fillStyle = col; g.fillText(sub, w / 2, h * 0.84); } U.t.needsUpdate = true; }
function fitFont(c, s, weight, px, maxW) { c.font = `${weight} ${px}px Inter`; const w = c.measureText(s).width; if (w > maxW) c.font = `${weight} ${Math.floor(px * maxW / w)}px Inter`; }
const euro = n => Math.round(n).toLocaleString('es-ES').replace(/,/g, '.');
// ---------------------------------------------------------------- «Así funciona: el chip»: DE LA ARENA A LA OBLEA
// Todo en el sitio del móvil (debajo de él): los granos de arena caen del chip y forman un montón; el montón se funde (silicio líquido, naranja) dentro de
// un crisol que aparece mientras la cámara se aleja; una semilla toca el baño y sube girando: crece el lingote (método Czochralski), al rojo abajo y gris
// metálico al enfriarse; se tumba, un hilo lo corta en obleas que se separan, y una viene hacia la cámara (espejo con un leve tornasol).
const SIL = { P0: new THREE.Vector3(0, -0.14, 0), N: 2400 };
function buildSilicon(parent) { const G = new THREE.Group(); G.position.copy(SIL.P0); parent.add(G); SIL.G = G;
  // la mesa oscura donde cae la arena
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.92, metalness: 0.05, envMapIntensity: 0.2 })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; G.add(top); SIL.table = top;
  // granos: icosaedros deformados, tonos de cuarzo (blanco translúcido, beige, ámbar)
  const geo = new THREE.IcosahedronGeometry(0.00145, 0); { const p = geo.attributes.position, R = rng(3); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.75 + R() * 0.5), p.getY(i) * (0.7 + R() * 0.5), p.getZ(i) * (0.75 + R() * 0.5)); geo.computeVertexNormals(); }
  SIL.grainM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, clearcoat: 0.25, emissive: 0xff7a1a, emissiveIntensity: 0, envMapIntensity: 0.45 });
  SIL.grains = new THREE.InstancedMesh(geo, SIL.grainM, SIL.N); SIL.grains.castShadow = true; SIL.grains.receiveShadow = true; SIL.grains.frustumCulled = false; G.add(SIL.grains);
  const R = rng(7), cols = ['#c9a46b', '#b48a55', '#d8c091', '#8f6b44', '#a7865c', '#e2d2b0', '#7a5a3a'], c = new THREE.Color();
  SIL.g = []; for (let i = 0; i < SIL.N; i++) { // destino en el montón (cono de 5 cm de radio y 3,5 cm de alto) y origen (el chip, arriba)
    const r = 0.05 * Math.sqrt(R()), a = R() * Math.PI * 2, h = 0.035 * (1 - r / 0.05) * (0.8 + 0.2 * R()) + 0.0015;
    SIL.g.push({ to: [Math.cos(a) * r, h, Math.sin(a) * r], from: [(R() - 0.5) * 0.014, 0.17 + (R() - 0.5) * 0.004, (R() - 0.5) * 0.014 - 0.0026], d: R() * 0.9, rot: [R() * 6, R() * 6, R() * 6], s: 0.7 + R() * 0.6 });
    SIL.grains.setColorAt(i, c.set(cols[i % cols.length])); }
  SIL.grains.instanceColor.needsUpdate = true;
  // el crisol: grafito por fuera, cuarzo blanco por dentro, el baño de silicio fundido y el resplandor
  const CR = new THREE.Group(); G.add(CR); SIL.cr = CR;
  const grM = new THREE.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.7, metalness: 0.3 }), qzM = new THREE.MeshPhysicalMaterial({ color: 0xf2efe8, roughness: 0.25, transmission: 0, clearcoat: 0.6, emissive: 0xff6a10, emissiveIntensity: 0.15 });
  { const prof = [[0.0, 0], [0.27, 0], [0.3, 0.02], [0.3, 0.2], [0.31, 0.21]].map(([x, y]) => new THREE.Vector2(x, y)); const out = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), grM); CR.add(out);
    const ip = [[0.0, 0.012], [0.25, 0.012], [0.28, 0.03], [0.28, 0.205]].map(([x, y]) => new THREE.Vector2(x, y)); const inn = new THREE.Mesh(new THREE.LatheGeometry(ip, 96), qzM); inn.material.side = THREE.DoubleSide; CR.add(inn); }
  SIL.meltM = new THREE.MeshStandardMaterial({ color: 0x331000, emissive: 0xff7d22, emissiveIntensity: 2.4, roughness: 0.15, metalness: 0.4 });
  SIL.melt = new THREE.Mesh(new THREE.CircleGeometry(0.275, 96), SIL.meltM); SIL.melt.userData.noShadow = true; SIL.melt.rotation.x = -Math.PI / 2; SIL.melt.position.y = 0.15; CR.add(SIL.melt);
  SIL.meltL = new THREE.PointLight(0xff8a30, 0, 3, 2); SIL.meltL.position.y = 0.4; CR.add(SIL.meltL);
  // la semilla y el lingote (perfil: cuello fino, hombro y cuerpo; se escala en largo al crecer)
  const ING = new THREE.Group(); CR.add(ING); SIL.ing = ING;
  SIL.ingM = new THREE.MeshPhysicalMaterial({ color: 0x7d838c, metalness: 1, roughness: 0.24, clearcoat: 0.5, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: 1.0 });
  SIL.ingM.emissiveMap = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#ffb060'); gr.addColorStop(0.05, '#ff7a20'); gr.addColorStop(0.22, '#7a2200'); gr.addColorStop(0.4, '#000000'); gr.addColorStop(1, '#000000'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });   // al rojo solo abajo (junto al baño)
  { const prof = [[0.0, 0], [0.15, 0], [0.152, 0.01], [0.152, 0.62], [0.1, 0.7], [0.03, 0.75], [0.008, 0.78], [0.008, 0.95], [0, 0.95]].map(([x, y]) => new THREE.Vector2(x, y));
    SIL.ingMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), SIL.ingM); ING.add(SIL.ingMesh); }
  SIL.rod = cyl(0.006, 0.006, 1.4, new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.3 }), 12); SIL.rod.position.y = 0.95 + 0.7; ING.add(SIL.rod);
  // las obleas (discos de 30 cm, pulidos como un espejo, con un leve tornasol) para el corte
  SIL.wafM = new THREE.MeshPhysicalMaterial({ color: 0xb8bfc8, metalness: 1, roughness: 0.04, clearcoat: 1, iridescence: 0.55, iridescenceIOR: 1.5, iridescenceThicknessRange: [300, 600], envMapIntensity: 1.3 });
  SIL.waf = []; const WG = new THREE.Group(); CR.add(WG); SIL.wg = WG;
  for (let i = 0; i < 14; i++) { const w = cyl(0.15, 0.15, 0.012, SIL.wafM, 96); w.visible = false; WG.add(w); SIL.waf.push(w); }
  SIL.wire = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.0015, 0.0015), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, toneMapped: false })); SIL.wire.visible = false; WG.add(SIL.wire);
  G.traverse(o => { if (o.isMesh && o !== SIL.grains && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });
  SIL.env = darkEnv(['#6c8cff', '#ffffff', '#ffb36a'], 1.4); useEnv(WG, SIL.env, 2.0);
  return G; }
const _ms = new THREE.Matrix4(), _qs = new THREE.Quaternion(), _es = new THREE.Euler(), _ps = new THREE.Vector3(), _ss = new THREE.Vector3();
// fall: 0–1 (la arena cae del chip al montón) · melt: 0–1 (se funde) · scale: tamaño del crisol (0 = no está … 1) · grow: 0–1 (crece el lingote)
// cool: 0–1 (se enfría a gris) · tilt: 0–1 (se tumba) · cut: 0–1 (el hilo lo corta y las obleas se separan) · pick: 0–1 (una oblea viene a cámara)
function siliconAt(t, s) { const fall = clamp(s.fall ?? 0), melt = clamp(s.melt ?? 0), sc = s.scale ?? 0, grow = clamp(s.grow ?? 0), cool = clamp(s.cool ?? 0), tilt = clamp(s.tilt ?? 0), cut = clamp(s.cut ?? 0), pick = clamp(s.pick ?? 0);
  SIL.G.visible = s.on !== false;
  // la arena
  SIL.grains.visible = fall > 0.001 && melt < 0.999;
  if (SIL.grains.visible) { for (let i = 0; i < SIL.N; i++) { const g = SIL.g[i], u = clamp((fall * 1.9 - g.d) / 1), e = u * u, land = u >= 1;
      _ps.set(lerp(g.from[0], g.to[0], u), lerp(g.from[1], g.to[1], e), lerp(g.from[2], g.to[2], u));
      const m = eio(clamp(melt * 1.4 - g.d * 0.4)); _ps.y -= m * (g.to[1] + 0.004); _ps.x *= 1 - 0.15 * m; _ps.z *= 1 - 0.15 * m;
      _es.set(g.rot[0] + (land ? 0 : t * 6), g.rot[1], g.rot[2] + (land ? 0 : t * 4)); _qs.setFromEuler(_es); _ss.setScalar(g.s * (u > 0 ? 1 : 0.001) * (1 - 0.6 * m)); _ms.compose(_ps, _qs, _ss); SIL.grains.setMatrixAt(i, _ms); }
    SIL.grains.instanceMatrix.needsUpdate = true; SIL.grainM.emissiveIntensity = 2.2 * eio(melt); SIL.grainM.emissive.setRGB(1, 0.42 + 0.1 * melt, 0.08); }
  // el crisol y el baño: aparecen al fundirse (escalan desde el tamaño del montón)
  const keep = pick > 0.25;                          // al venir la oblea a cámara, se quita lo demás (va a entrar en la máquina)
  SIL.cr.children.forEach(o => { if (o !== SIL.wg) o.visible = !keep; }); SIL.waf.forEach((w, i) => { if (keep && i !== Math.floor(SIL.waf.length / 2)) w.visible = false; });
  SIL.cr.visible = sc > 0.001; SIL.cr.scale.setScalar(Math.max(0.001, sc)); SIL.cr.position.y = -0.15 * sc; SIL.table.visible = sc < 0.02;   // la mesa de la arena se quita al salir el crisol (si no, el baño y la mesa se pelean)
  SIL.meltM.emissiveIntensity = 2.4 * (1 - 0.3 * cool) * (0.92 + 0.08 * Math.sin(t * 7)); SIL.meltL.intensity = 4 * sc * (1 - cool * 0.5);
  // el lingote: crece hacia arriba desde el baño (la semilla baja, toca y sube)
  const ingOn = grow > 0.001 && pick < 0.999; SIL.ing.visible = ingOn;
  if (ingOn) { const L = eio(grow), tl = eio(tilt); SIL.ingMesh.scale.set(1, Math.max(0.02, L), 1); SIL.ingM.emissiveIntensity = 1.6 * (1 - cool);
    if (tilt <= 0) { SIL.ing.position.set(0, 0.15, 0); SIL.ingMesh.position.y = 0; SIL.ing.rotation.set(0, t * 0.6, 0); }          // crece desde el baño, girando
    else { SIL.ing.position.set(0, 0.15 + 0.475 + 0.075 * tl, 0); SIL.ingMesh.position.y = -0.475; SIL.ing.rotation.set(0, 0, -Math.PI / 2 * tl); }   // se tumba por su centro
    SIL.rod.position.y = 0.95 * L + 0.7; SIL.rod.visible = tilt <= 0; SIL.ingMesh.visible = cut < 0.02; }
  // el corte: el lingote se cambia por una pila de obleas que se separan como un abanico; la del medio viene a cámara
  const n = SIL.waf.length; SIL.wire.visible = cut > 0.001 && cut < 0.6; SIL.wire.position.set(0.0, 0.7 - 0.6 * cut, 0.0);
  SIL.wg.position.set(0, 0.7, 0); SIL.wg.rotation.y = 0;
  SIL.waf.forEach((w, i) => { w.visible = cut > 0.02; if (!w.visible) return; const k = eio(clamp(cut * 1.3 - i * 0.012)), x = (i - (n - 1) / 2) * lerp(0.0125, 0.05, k);
    w.rotation.set(0, 0, Math.PI / 2 + (i - (n - 1) / 2) * 0.06 * k); w.position.set(x, 0, 0);
    if (i === Math.floor(n / 2)) { const p = eio(pick); w.position.set(lerp(x, 0, p), lerp(0, 0.1, p), lerp(0, 0.55, p)); w.rotation.set(lerp(0, Math.PI / 2, p), 0, lerp(Math.PI / 2, 0, p)); } }); }
// ---------------------------------------------------------------- «Así funciona: el chip»: DENTRO DE LA MÁQUINA (la fuente de luz)
// La cámara de vacío (esfera oscura detrás de la ventanilla): arriba la boquilla que suelta las gotas de estaño, abajo el recogedor, detrás el colector
// (un espejo cóncavo con un agujero en el centro por donde entra el láser). En el centro, el punto donde el láser alcanza cada gota.
// Modo rápido (frase 1): estelas de gotas cayendo (50.000 por segundo) y el resplandor violeta continuo.
// Modo lento (frase 4): una sola gota a cámara lenta: primer disparo de láser → se aplasta como una tortita → segundo disparo → plasma.
const EUV = {};
function glowTex() { return canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
function buildChamber(parent) { const C = MCH.chamber, G = new THREE.Group(); G.position.copy(C); parent.add(G); EUV.G = G; EUV.C = C;
  const wallM = new THREE.MeshStandardMaterial({ color: 0x121118, metalness: 0.6, roughness: 0.45, side: THREE.BackSide, envMapIntensity: 0.5 });
  G.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 64, 32), wallM));
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a8f98, metalness: 1, roughness: 0.25, envMapIntensity: 0.7 });
  for (let i = -2; i <= 2; i++) { const r = Math.sqrt(0.25 - (i * 0.15) ** 2) - 0.004; const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 8, 96), steel); rib.rotation.x = Math.PI / 2; rib.position.y = i * 0.15; G.add(rib); }
  // colector: espejo cóncavo dorado-violeta (multicapa) con agujero central, detrás del punto de impacto (−z)
  const colM = new THREE.MeshPhysicalMaterial({ color: 0xc9a46a, metalness: 1, roughness: 0.06, iridescence: 0.9, iridescenceIOR: 1.7, iridescenceThicknessRange: [200, 700], envMapIntensity: 1.3, side: THREE.DoubleSide });
  { const R = 0.55, a0 = Math.asin(0.045 / R), a1 = Math.asin(0.3 / R); const dish = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 24, 0, Math.PI * 2, a0, a1 - a0), colM);
    dish.rotation.x = -Math.PI / 2; dish.position.z = -0.3 + R; G.add(dish); EUV.collector = dish; EUV.colM = colM;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 10, 96), steel); rim.position.z = -0.3 + R - R * Math.cos(a1); G.add(rim); }
  // boquilla de las gotas (arriba) y recogedor (abajo)
  { const n = cyl(0.025, 0.025, 0.16, steel, 24); n.position.y = 0.38; G.add(n); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 24), steel); tip.rotation.x = Math.PI; tip.position.y = 0.275; G.add(tip);
    const cup = cyl(0.04, 0.03, 0.08, steel, 24); cup.position.y = -0.36; G.add(cup); const inner = cyl(0.032, 0.025, 0.081, new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.8 }), 24); inner.position.y = -0.355; G.add(inner); }
  // las gotas rápidas: estelas plateadas (instancias)
  const dropM = new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 1, roughness: 0.15, emissive: 0x6a5cff, emissiveIntensity: 0.08, envMapIntensity: 1.2 });
  EUV.N = 11; EUV.streaks = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.004, 0.016, 4, 10), dropM, EUV.N); EUV.streaks.frustumCulled = false; G.add(EUV.streaks);
  // la gota grande (cámara lenta), la tortita y el plasma
  EUV.dropM = new THREE.MeshPhysicalMaterial({ color: 0xe6e9ef, metalness: 1, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.4, emissive: 0x000000 }); EUV.dropM.userData.envK = 2.2;
  EUV.drop = new THREE.Mesh(new THREE.SphereGeometry(0.016, 48, 32), EUV.dropM); G.add(EUV.drop);
  const gt = glowTex(); EUV.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xb58cff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); EUV.glow.scale.setScalar(0.12); G.add(EUV.glow);
  EUV.core = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); EUV.core.scale.setScalar(0.04); G.add(EUV.core);
  EUV.light = new THREE.PointLight(0xa47cff, 0, 1.6, 2); G.add(EUV.light);
  EUV.keyL = new THREE.PointLight(0xfff2e6, 0.9, 1.2, 2); EUV.keyL.position.set(0.12, 0.12, 0.3); G.add(EUV.keyL);      // luz de trabajo suave: la gota de estaño brilla plateada
  // los disparos de láser: del agujero del colector al punto de impacto (+z), rojo
  const lzM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  EUV.laser = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.3, 16, 1, true), lzM); EUV.laser.rotation.x = Math.PI / 2; EUV.laser.position.z = -0.15; G.add(EUV.laser); EUV.lzM = lzM;
  EUV.lzGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.3, 16, 1, true), lzM.clone()); EUV.lzGlow.rotation.x = Math.PI / 2; EUV.lzGlow.position.z = -0.15; G.add(EUV.lzGlow);
  G.traverse(o => { if (o.isMesh && o !== EUV.streaks) o.receiveShadow = true; });
  EUV.env = darkEnv(['#8a63ff', '#3a8cff', '#ffd2a0', '#ffffff'], 1.2); useEnv(G, EUV.env, 1);
  return G; }
const _m4e = new THREE.Matrix4(), _qe = new THREE.Quaternion(), _s3e = new THREE.Vector3(), _p3e = new THREE.Vector3();
// modo rápido: k = intensidad del resplandor (0–1); las estelas caen de la boquilla al recogedor
function euvFast(t, k = 1) { const E = EUV; E.streaks.visible = true; E.drop.visible = false;
  for (let i = 0; i < E.N; i++) { const u = ((t * 1.6 + i / E.N) % 1), y = 0.27 - u * 0.6; _p3e.set(0, y, 0); _s3e.set(1, 1, 1); _m4e.compose(_p3e, _qe.identity(), _s3e); E.streaks.setMatrixAt(i, _m4e); } E.streaks.instanceMatrix.needsUpdate = true;
  const fl = 0.85 + 0.15 * Math.sin(t * 61) * Math.sin(t * 23); E.glow.material.opacity = 0.55 * k * fl; E.glow.scale.setScalar(0.09 * (0.9 + 0.1 * fl)); E.core.material.opacity = 0.8 * k * fl; E.core.scale.setScalar(0.022);
  E.light.intensity = 0.55 * k * fl; E.lzM.opacity = 0; E.lzGlow.material.opacity = 0; }
// modo lento: s = { fall: 0–1 (la gota baja hasta el centro), l1: 0–1 (primer disparo), flat: 0–1 (se aplasta), l2: 0–1 (segundo disparo), plasma: 0–1 }
function euvSlow(s) { const E = EUV; E.streaks.visible = false; E.drop.visible = (s.plasma ?? 0) < 0.6;
  const y = lerp(0.24, 0, eio(clamp(s.fall ?? 1))); E.drop.position.set(0, y, 0);
  const f = eio(clamp(s.flat ?? 0)), pl = clamp(s.plasma ?? 0); E.drop.scale.set(1 + 1.6 * f, 1 - 0.72 * f, 1 + 1.6 * f); E.drop.rotation.x = Math.PI / 2 * 0;
  E.dropM.emissive.setRGB(0.55 * pl, 0.4 * pl, 1.0 * pl); E.dropM.emissiveIntensity = 3 * pl;
  const l1 = clamp(s.l1 ?? 0), l2 = clamp(s.l2 ?? 0), lz = Math.max(Math.sin(Math.PI * l1), 1.6 * Math.sin(Math.PI * l2));
  E.lzM.opacity = Math.min(1, lz); E.lzGlow.material.opacity = 0.35 * Math.min(1, lz); E.laser.scale.set(l2 > 0 ? 1.8 : 1, 1, l2 > 0 ? 1.8 : 1); E.lzGlow.scale.copy(E.laser.scale);
  const g = eo(pl); E.glow.material.opacity = 0.85 * g; E.glow.scale.setScalar(0.03 + 0.13 * g); E.core.material.opacity = g; E.core.scale.setScalar(0.01 + 0.045 * g); E.light.intensity = 5 * g; }
// ---------------------------------------------------------------- «Así funciona: el chip»: EL CIRCUITO, LOS TRANSISTORES Y LA UÑA
// En su propio sitio (CHP.O, lejos de los demás): una oblea sobre su mesa; el haz violeta baja y en un cuadrado (un chip) aparecen las capas del
// circuito una encima de otra; la cámara baja hasta la «ciudad» de transistores (aletas de silicio, puertas que las cruzan, contactos y pistas de cobre);
// al alejarse, el chip terminado está sobre la uña de un dedo (menos de 1 cm²).
const CHP = { O: new THREE.Vector3(0, -150, 0), die: 0.012 };
function layerTex(i) { const R = rng(30 + i), w = 512, h = 512; return canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h);
  const cols = ['#ff9a4a', '#4ab0ff', '#b07aff', '#4affc8', '#ffd24a', '#ff5ab4'], col = cols[i % cols.length];
  g.strokeStyle = col; g.lineCap = 'square'; const horiz = i % 2 === 0, n = 18 + i * 6;
  for (let k = 0; k < n; k++) { g.lineWidth = 3 + R() * 6; const p = (k + 0.5) / n * w, a = R() * w * 0.6, b = a + w * (0.2 + R() * 0.4);
    g.beginPath(); if (horiz) { g.moveTo(a, p); g.lineTo(Math.min(w, b), p); } else { g.moveTo(p, a); g.lineTo(p, Math.min(h, b)); } g.stroke(); }
  g.fillStyle = col; for (let k = 0; k < 60; k++) g.fillRect(R() * w, R() * h, 6, 6); }); }
function buildChip(parent) { const G = new THREE.Group(); G.position.copy(CHP.O); parent.add(G); CHP.G = G;
  CHP.env = darkEnv(['#7a5cff', '#2ad8ff', '#ffffff', '#ff9a4a'], 1.1);
  // la oblea sobre su mesa (con la cuadrícula de chips grabada)
  const chuck = cyl(0.17, 0.17, 0.02, new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5, metalness: 0.6 }), 96); chuck.position.y = -0.011; G.add(chuck);
  const wTex = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#8a9099'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,34,44,0.6)'; g.lineWidth = 2; const n = 26; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } });
  CHP.wafM = new THREE.MeshPhysicalMaterial({ map: wTex, color: 0xffffff, metalness: 1, roughness: 0.05, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 900] });
  const waf = new THREE.Mesh(new THREE.CircleGeometry(0.15, 128), CHP.wafM); waf.rotation.x = -Math.PI / 2; G.add(waf); CHP.waf = waf;
  // el haz que dibuja (de arriba) y el campo que se expone
  CHP.beamM = new THREE.MeshBasicMaterial({ color: 0x9a6bff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.012, 0.5, 32, 1, true), CHP.beamM); CHP.beam.position.y = 0.25; G.add(CHP.beam);
  // el chip (die) que crece en capas: base de silicio + 6 capas de pistas
  const D = new THREE.Group(); G.add(D); CHP.D = D; const s = CHP.die;
  CHP.base = new THREE.Mesh(new THREE.BoxGeometry(s, 0.0006, s), new THREE.MeshPhysicalMaterial({ color: 0x2a2f3a, metalness: 0.9, roughness: 0.15, iridescence: 1, iridescenceThicknessRange: [300, 800] })); CHP.base.position.y = 0.0003; D.add(CHP.base);
  CHP.layers = []; for (let i = 0; i < 6; i++) { const m = new THREE.MeshBasicMaterial({ map: layerTex(i), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), m); p.rotation.x = -Math.PI / 2; p.position.y = 0.0007 + i * 0.00045; D.add(p); CHP.layers.push(p); }
  // la «ciudad» de transistores (escala propia: 1 unidad = una manzana; se ve de cerca bajo el chip)
  const City = new THREE.Group(); City.position.set(0, 0.0009, 0); City.scale.setScalar(0.0006); D.add(City); CHP.city = City;
  { const finM = new THREE.MeshStandardMaterial({ color: 0x8c93a0, metalness: 0.6, roughness: 0.3, emissive: 0x1a2440, emissiveIntensity: 0.4 }), gateM = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.25, emissive: 0x5a3a08, emissiveIntensity: 0.4 });
    const cuM = new THREE.MeshStandardMaterial({ color: 0xd07a3e, metalness: 1, roughness: 0.28, emissive: 0x3a1404, emissiveIntensity: 0.5 }), viaM = new THREE.MeshStandardMaterial({ color: 0xbfc6d0, metalness: 1, roughness: 0.2 });
    const NX = 16, NZ = 16, fin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.35, 3.2), finM, NX * NZ * 2), gate = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.5, 0.18), gateM, NX * NZ * 2);
    const cu = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.14, 4.0), cuM, NX * NZ), via = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 10), viaM, NX * NZ);
    const m = new THREE.Matrix4(); let a = 0, b = 0, c = 0, d = 0;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = (i - NX / 2) * 2.0, z = (j - NZ / 2) * 4.0;
      for (const dx of [-0.25, 0.25]) { m.makeTranslation(x + dx, 0.175, z); fin.setMatrixAt(a++, m); }
      for (const dz of [-0.8, 0.8]) { m.makeTranslation(x, 0.25, z + dz); gate.setMatrixAt(b++, m); }
      m.makeTranslation(x + 0.6, 1.2, z); cu.setMatrixAt(c++, m); m.makeTranslation(x + 0.6, 0.8, z + 0.8); via.setMatrixAt(d++, m); }
    for (const im of [fin, gate, cu, via]) { im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; City.add(im); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 70), new THREE.MeshStandardMaterial({ color: 0x1a1e28, metalness: 0.5, roughness: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; City.add(floor); }
  CHP.city.visible = false;
  // el dedo con la uña (para «menos que una uña»)
  const F = new THREE.Group(); G.add(F); CHP.finger = F; F.visible = false;
  { const skinTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c98f74'; g.fillRect(0, 0, w, h); const R = rng(77); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${150 + R() * 60 | 0},${95 + R() * 40 | 0},${80 + R() * 30 | 0},0.18)`; g.fillRect(R() * w, R() * h, 2, 2); }
      g.strokeStyle = 'rgba(120,70,55,0.18)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); const y = R() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 10, w * 0.6, y - 10, w, y + 5); g.stroke(); } });
    const skin = new THREE.MeshPhysicalMaterial({ map: skinTex, color: 0xffffff, roughness: 0.55, sheen: 0.7, sheenColor: new THREE.Color(0xffc7b0), sheenRoughness: 0.6, clearcoat: 0.08, envMapIntensity: 0.5 });
    const fing = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.06, 16, 32), skin); fing.rotation.x = Math.PI / 2; fing.scale.set(1.0, 1, 0.82); fing.position.set(0, -0.0035, -0.03); F.add(fing);
    // uña: casquete curvo brillante, con la media luna y el borde blanco
    const nailTex = canvasTex(256, 384, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#f1d6cf'); gr.addColorStop(0.18, '#e9b8ad'); gr.addColorStop(0.85, '#e7aea2'); gr.addColorStop(0.86, '#f6efe8'); gr.addColorStop(1, '#fbf7f2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,240,235,0.55)'; g.beginPath(); g.ellipse(w / 2, h * 0.02, w * 0.36, h * 0.12, 0, 0, Math.PI); g.fill(); });
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.014, 40, 1, true, -1.05, 2.1), new THREE.MeshPhysicalMaterial({ map: nailTex, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.8, side: THREE.DoubleSide }));
    nail.rotation.x = Math.PI / 2; nail.rotation.y = Math.PI; nail.position.set(0, 0.0006, 0.004); nail.scale.set(1, 1, 0.82); F.add(nail); CHP.nail = nail; }
  useEnv(G, CHP.env, 1);
  G.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G; }
// beam: 0–1 (el haz) · layers: 0–6 (capas dibujadas) · city: 0–1 (se ve la ciudad de transistores) · finger: 0–1 (el chip sobre la uña)
function chipAt(t, s) { const bm = clamp(s.beam ?? 0), ly = s.layers ?? 0, ct = clamp(s.city ?? 0), fg = clamp(s.finger ?? 0);
  CHP.G.visible = s.on !== false; CHP.beamM.opacity = 0.75 * bm * (0.85 + 0.15 * Math.sin(t * 40)); CHP.beam.visible = bm > 0.01;
  CHP.layers.forEach((p, i) => { const k = clamp(ly - i); p.material.opacity = 0.9 * k; p.position.y = 0.0007 + i * 0.00045 + 0.002 * (1 - eo(k)); p.visible = k > 0.001; });
  CHP.city.visible = ct > 0.01; CHP.layers.forEach(p => { p.material.opacity *= 1 - 0.85 * ct; });
  // el chip terminado sobre la uña: el die se separa de la oblea y se posa en la uña
  CHP.finger.visible = fg > 0.001; CHP.waf.visible = fg < 0.999; CHP.finger.position.set(0, -0.0075, 0.004 - 0.02 * (1 - eo(fg))); CHP.finger.scale.setScalar(Math.max(0.001, eo(fg)));
  CHP.D.position.set(0, 0.0024 * eo(fg), 0); }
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
// ---------------------------------------------------------------- «Así funciona: el chip»: LA MÁQUINA SE MONTA (30 AÑOS) Y VIAJA EN 250 CAJAS
// Montaje: cada pieza de la máquina llega a su sitio desde fuera, una tras otra (vista despiezada que se cierra). Cajas: la máquina se encoge pieza a pieza
// y en su lugar aparecen 250 cajas de madera apiladas (se cuentan). Final: las cajas vuelan hacia un punto y de ahí crece el móvil (grande, en la sala).
const CRT = { N: 250, size: [0.8, 0.62, 0.62] };
function crateTex() { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#b98a55'; g.fillRect(0, 0, w, h); const R = rng(12);
  for (let i = 0; i < 6; i++) { const y = i * h / 6; g.fillStyle = `rgb(${170 + R() * 30 | 0},${120 + R() * 25 | 0},${70 + R() * 20 | 0})`; g.fillRect(0, y + 3, w, h / 6 - 6); g.strokeStyle = 'rgba(70,45,20,0.35)'; g.lineWidth = 2;
    for (let k = 0; k < 9; k++) { g.beginPath(); const yy = y + 8 + R() * (h / 6 - 16); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + R() * 6 - 3, w * 0.7, yy + R() * 6 - 3, w, yy); g.stroke(); } }
  g.fillStyle = '#7a5530'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26); g.fillRect(0, 0, 26, h); g.fillRect(w - 26, 0, 26, h);
  g.strokeStyle = 'rgba(30,22,14,0.8)'; g.lineWidth = 10; g.beginPath(); g.moveTo(w * 0.42, h * 0.62); g.lineTo(w * 0.42, h * 0.38); g.moveTo(w * 0.36, h * 0.45); g.lineTo(w * 0.42, h * 0.36); g.lineTo(w * 0.48, h * 0.45);
  g.moveTo(w * 0.6, h * 0.62); g.lineTo(w * 0.6, h * 0.38); g.moveTo(w * 0.54, h * 0.45); g.lineTo(w * 0.6, h * 0.36); g.lineTo(w * 0.66, h * 0.45); g.stroke(); }); }
function buildCrates(parent) { const G = new THREE.Group(); parent.add(G); CRT.G = G;
  const m = new THREE.MeshStandardMaterial({ map: crateTex(), roughness: 0.82, metalness: 0, envMapIntensity: 0.4 });
  CRT.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(...CRT.size), m, CRT.N); CRT.mesh.castShadow = true; CRT.mesh.receiveShadow = true; CRT.mesh.frustumCulled = false; G.add(CRT.mesh);
  // sitio de cada caja: pila de 10 × 5 × 5 donde estaba la máquina (centro x ≈ 1,5)
  const [sx, sy, sz] = CRT.size, R = rng(4); CRT.slot = []; let i = 0;
  for (let y = 0; y < 5; y++) for (let z = 0; z < 5; z++) for (let x = 0; x < 10; x++) { if (i >= CRT.N) break; CRT.slot.push({ p: [1.5 + (x - 4.5) * (sx + 0.04), sy / 2 + y * (sy + 0.02), (z - 2) * (sz + 0.04)], r: (R() - 0.5) * 0.06, d: i / CRT.N, rnd: [R(), R(), R()] }); i++; }
  // orden de aparición: de abajo arriba
  return G; }
// las piezas de la máquina: se guarda su sitio y una dirección «de despiece» para montarla y desmontarla
function machineParts(M) { if (M.userData.parts) return M.userData.parts; const R = rng(21), parts = [];
  M.children.forEach((o, i) => { const p0 = o.position.clone(), dir = _v(R() - 0.5, R() * 0.8 + 0.2, R() - 0.5).normalize(); parts.push({ o, p0, s0: o.scale.clone(), dir, d: R() * 0.75 + (p0.y > 2.4 ? 0.2 : 0) }); });
  M.userData.parts = parts; return parts; }
// build: 0–1 (montaje; 1 = entera) · pack: 0–1 (se encoge pieza a pieza al convertirse en cajas)
function machineAssembly(M, build, pack) { const parts = machineParts(M);
  for (const P of parts) { const a = eio(clamp((build - P.d * 0.7) / 0.3)), k = eio(clamp((pack - P.d * 0.6) / 0.4));
    P.o.position.copy(P.p0).addScaledVector(P.dir, 6 * (1 - a)); P.o.scale.copy(P.s0).multiplyScalar(Math.max(0.001, (0.15 + 0.85 * a) * (1 - k))); P.o.visible = a > 0.001 && k < 0.999; } }
const _mc = new THREE.Matrix4(), _qc = new THREE.Quaternion(), _ec = new THREE.Euler(), _pc = new THREE.Vector3(), _sc = new THREE.Vector3();
// count: 0–250 (cajas que han llegado) · gather: 0–1 (vuelan hacia «to», el centro del móvil grande, y se encogen)
function cratesAt(t, s, to) { const n = s.count ?? 0, ga = clamp(s.gather ?? 0); CRT.mesh.visible = n > 0.01 && ga < 0.999; if (!CRT.mesh.visible) return;
  for (let i = 0; i < CRT.N; i++) { const S2 = CRT.slot[i], k = clamp(n - i), e = eo(k), g = eio(clamp((ga - S2.d * 0.5) / 0.5));
    _pc.set(S2.p[0], S2.p[1] + 1.2 * (1 - e), S2.p[2]); if (to) _pc.lerp(to, g);
    _ec.set(S2.rnd[0] * 0.6 * g, S2.r + S2.rnd[1] * 3 * g, S2.rnd[2] * 0.6 * g); _qc.setFromEuler(_ec); _sc.setScalar(Math.max(0.001, (k > 0 ? 0.6 + 0.4 * e : 0.001) * (1 - 0.9 * g)));
    _mc.compose(_pc, _qc, _sc); CRT.mesh.setMatrixAt(i, _mc); } CRT.mesh.instanceMatrix.needsUpdate = true; }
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

// ---------------------------------------------------------------- «Así funciona: el chip»: LA HISTORIA (tiempos de la voz de Javi; ver PLAN.md)
// Zonas: FÁBRICA (y = −50: la máquina, la sala, la cámara de vacío; el móvil y la arena aparecen DENTRO de la cámara de vacío, en su centro F, para que
// las gotas se conviertan en el móvil sin corte), ESPEJOS (y = −200, 26_mirrors.js), CHIP (y = −150, 25_chip.js). Cambios de zona: un destello de luz
// (plasma → espejos), el propio haz (espejos → oblea) y un fundido a oscuro (uña → la máquina que se monta).
let TT = {};
const FW = new THREE.Vector3(-1.5, 1.45 - 50, 0.55);   // F: centro de la cámara de vacío (mundo) = sitio del móvil y de la arena
function buildTimes() { const k = (key, d = 0) => K[key] + d;
  TT = { end: END, euros: k('euros_1'), maquina: k('maquina_1'), dispara: k('dispara_1'), n50: k('50000_1'), gotas: k('gotas_1'), segundo: k('segundo_1'),
    sin: k('sin_2'), chip: k('chip_2'), movil: k('movil_2'), final: k('final_2'), empresa2: k('empresa_2'),
    todo: k('todo_3'), arena: k('arena_3'), silicio: k('silicio_3'), crece: k('crece_3'), cristal: k('cristal_3'), corta: k('corta_3'), obleas: k('obleas_3'),
    dentro: k('dentro_4'), disparo: k('disparo_4'), aplasta: k('aplasta_4'), otro: k('otro_4'), convierte: k('convierte_4'), plasma: k('plasma_4'),
    luz: k('luz_5'), rebota: k('rebota_5'), espejos: k('espejos_5'), lisos: k('lisos_5'), tamano: k('tamano_5'), alemania: k('alemania_5'), bulto: k('bulto_5'), decima: k('decima_5'),
    dibuja: k('dibuja_6'), circuito: k('circuito_6'), capa: k('capa_6'), miles: k('miles_6'), transistores: k('transistores_6'), una: k('una_6', 0), una2: k('una_6'),
    porque: k('por_7'), empresa7: k('empresa_7'), n30: k('30_7'), anos: k('anos_7'), trabajo: k('trabajo_7'), maquina7: k('maquina_7'), viaja: k('viaja_7'), n250: k('250_7'), cajas: k('cajas_7'),
    manda: k('mandaselo_8') };
  // las tres zonas y sus cortes
  TT.Z2 = TT.luz + 0.15; TT.Z3 = TT.dibuja - 0.25; TT.Z4 = TT.porque - 0.2; }
async function buildScene() { buildTimes();
  const G = new THREE.Group(); scene.add(G); S.G = G;
  S.fab = new THREE.Group(); G.add(S.fab); S.fab.position.set(0, -50, 0); S.mach = buildMachine(); S.fab.add(S.mach); S.room = buildCleanroom(); S.fab.add(S.room);
  buildChamber(S.fab); EUV.fadeMats = []; EUV.G.traverse(o => { if (o.isMesh && o.material && !o.material.blending) {} });
  S.price = neonSign(2.6, 0.5); S.price.position.set(-0.85, 3.3, 1.05); S.price.scale.setScalar(0.82); S.fab.add(S.price);
  S.dropSign = neonSign(0.2, 0.06); S.dropSign.position.set(0.06, 0.13, 0.16); EUV.G.add(S.dropSign);
  buildCrates(S.fab); S.phoneBig = buildPhone(); S.phoneBig.position.set(1.5, 1.4, 0.4); S.phoneBig.visible = false; S.fab.add(S.phoneBig);
  S.phone = buildPhone(); S.phone.position.copy(FW); G.add(S.phone);
  S.studio = new THREE.Group(); S.studio.position.copy(FW); G.add(S.studio); buildSilicon(S.studio);
  S.lab = new THREE.Group(); G.add(S.lab); buildChip(S.lab);
  S.optics = new THREE.Group(); G.add(S.optics); if (typeof buildMirrors === 'function') buildMirrors(S.optics);
  // las gotas que forman el móvil (puntos brillantes que van del chorro a la superficie del móvil)
  { const n = 900, geo = new THREE.BufferGeometry(), R = rng(8); S.morph = { n, a: [], b: [] }; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < n; i++) { S.morph.a.push([(R() - 0.5) * 0.004, 0.27 - R() * 0.6, (R() - 0.5) * 0.004]); const f = R() < 0.5 ? 1 : -1; S.morph.b.push([(R() - 0.5) * PH_W, (R() - 0.5) * PH_L, f * PH_T / 2]); }
    S.morphPts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex(), color: 0xd8c8ff, size: 0.006, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    S.morphPts.frustumCulled = false; S.morphPts.position.copy(FW); G.add(S.morphPts); }
  // materiales de la cámara de vacío que se desvanecen al aparecer el móvil
  EUV.fade = []; EUV.G.traverse(o => { if (o.isMesh && o !== S.dropSign) for (const m of [].concat(o.material)) if (m.blending !== THREE.AdditiveBlending && !EUV.fade.includes(m)) { m.transparent = true; EUV.fade.push(m); } });
}
// ---- fondos y luces de cada tramo
const BG = { phone: { top: '#0a0e1a', bot: '#020305', halo: '#1a2846', haloK: 0.65, haloW: 5, env: 0.7 } };
BG.sand = { top: '#120d08', bot: '#030202', halo: '#4a3216', haloK: 0.55, haloW: 4, env: 0.6 };
BG.melt = { top: '#180a04', bot: '#030101', halo: '#7a3410', haloK: 0.6, haloW: 3, env: 0.6 };
BG.wafer = { top: '#0a0c14', bot: '#020204', halo: '#2a3048', haloK: 0.6, haloW: 4, env: 0.8 };
BG.vac = { top: '#08061a', bot: '#020106', halo: '#3a2370', haloK: 0.5, haloW: 4, env: 0.6 };
BG.mirrors = { top: '#06050f', bot: '#010103', halo: '#3a2470', haloK: 0.5, haloW: 4, env: 0.6 };
BG.chip = { top: '#07091a', bot: '#020208', halo: '#2a1f5a', haloK: 0.6, haloW: 4, env: 0.8 };
BG.fab = { top: '#140e07', bot: '#040302', halo: '#6a4514', haloK: 0.45, haloW: 3, env: 0.4, fog: ['#1a1209', 0.05] };
BG.dark = { top: '#000000', bot: '#000000', halo: '#000000', haloK: 0, haloW: 4, env: 0.2 };
const RIG = { chip: { ref: 0.12, key: ['#fff4ea', 4, [-0.5, 0.9, 0.5]], rim: ['#9a7cff', 6, [0.6, 0.4, -0.9]], fill: ['#9fb4d8', 0.2, [0.3, -0.3, 1]], hemi: ['#4a4a78', '#050505', 0.12] },
  mirrors: { ref: 0.12, key: ['#e8e4ff', 4, [-0.5, 0.9, 0.5]], rim: ['#8a63ff', 7, [0.6, 0.4, -0.9]], fill: ['#9fb4d8', 0.15, [0.3, -0.3, 1]], hemi: ['#3a3260', '#050505', 0.1] },
  sand: { ref: 0.1, key: ['#fff1dc', 2.2, [-0.5, 0.8, 0.6]], rim: ['#ffd9a8', 3, [0.6, 0.3, -0.9]], fill: ['#8fa6c8', 0.15, [0.3, -0.2, 1]], hemi: ['#3a4660', '#050505', 0.1] },
  melt: { ref: 0.6, key: ['#fff1dc', 5, [-0.5, 0.8, 0.6]], rim: ['#ffb070', 8, [0.6, 0.3, -0.9]], fill: ['#8fa6c8', 0.15, [0.3, -0.2, 1]], hemi: ['#3a3040', '#050505', 0.1] },
  wafer: { ref: 0.6, key: ['#f2f6ff', 7, [-0.5, 0.8, 0.7]], rim: ['#9ab8ff', 10, [0.6, 0.4, -0.9]], fill: ['#8fa6c8', 0.2, [0.3, -0.2, 1]], hemi: ['#3a4660', '#050505', 0.12] },
  vac: { ref: 0.12, key: ['#efe8ff', 2.5, [-0.4, 0.8, 0.6]], rim: ['#8a63ff', 5, [0.6, 0.3, -0.9]], fill: ['#8fa6c8', 0.1, [0.3, -0.2, 1]], hemi: ['#2a2450', '#050505', 0.08] },
  fab: { key: ['#ffd9a0', 26, [-0.5, 1.0, 0.6]], rim: ['#9ec0ff', 14, [0.8, 0.5, -0.8]], fill: ['#ffcc80', 0.1, [0.2, 0.6, 1]], hemi: ['#ffc880', '#1a1206', 0.04] },
  phone: { ref: 0.12, key: ['#fff4e8', 6, [-0.6, 0.7, 0.9]], rim: ['#bcd4ff', 5, [0.7, 0.4, -0.9]], fill: ['#9fb4d8', 0.25, [0.3, -0.4, 1]], hemi: ['#4a5a78', '#050505', 0.15] } };
const labOf = t => { const L0 = window.LAB || {}; return L0.seq ? (L0.seq[Math.round(t)] || {}) : L0; };
// ---- el estado de la escena en el segundo t (lo mismo que se puede forzar con window.LAB en el laboratorio)
const ramp = (t, a, b) => eio(seg(t, a, b));
function stateAt(t) { const T = TT, s = {};
  if (t < T.Z2) {   // zona 1: fábrica, cámara de vacío, móvil, arena, lingote, oblea, cámara lenta
    s.price = eo(seg(t, 0.0, T.euros + 0.1)); s.lamps = 0.15 + 0.85 * ramp(t, T.maquina - 0.1, T.maquina + 0.4);
    s.drop50 = bump(t, T.n50 - 0.1, T.sin + 0.1, 0.35, 0.35);
    s.morph = seg(t, T.segundo + 0.15, T.sin + 0.75);                              // las gotas forman el móvil
    s.vacFade = 1 - ramp(t, T.segundo + 0.3, T.sin + 0.6) + ramp(t, T.dentro - 0.45, T.dentro + 0.25);   // la cámara de vacío se va y vuelve
    s.phoneOn = t > T.segundo + 0.35 && t < T.silicio; s.phoneK = eio(seg(t, T.segundo + 0.35, T.sin + 0.75));
    s.phone = { ry: Math.PI * ramp(t, T.chip - 0.1, T.movil + 0.6), screen: 1 - ramp(t, T.final, T.final + 0.6), xray: ramp(t, T.movil + 0.1, T.final + 0.4), glow: ramp(t, T.final - 0.1, T.final + 0.4) * (1 - ramp(t, T.arena - 0.2, T.arena + 0.4)) };
    s.sil = { fall: seg(t, T.todo - 0.05, T.arena + 0.55), melt: seg(t, T.silicio - 0.05, T.silicio + 0.85), scale: lerp(0.18, 1, ramp(t, T.silicio + 0.1, T.crece - 0.05)) * (t > T.silicio ? 1 : 0),
      grow: seg(t, T.crece - 0.2, T.cristal + 0.45), cool: seg(t, T.cristal + 0.1, T.corta + 0.3), tilt: seg(t, T.cristal + 0.4, T.corta + 0.15), cut: seg(t, T.corta + 0.05, T.obleas + 0.45), pick: seg(t, T.obleas + 0.3, T.dentro + 0.35), on: t < T.dentro + 0.5 };
    s.slow = t > T.dentro - 0.4 ? { fall: seg(t, T.dentro - 0.2, T.disparo + 0.35), l1: seg(t, T.disparo + 0.1, T.disparo + 0.55), flat: seg(t, T.disparo + 0.45, T.aplasta + 0.75), l2: seg(t, T.otro, T.otro + 0.45), plasma: seg(t, T.otro + 0.35, T.plasma + 0.2) } : null;
    s.where = t < T.segundo + 0.3 || t > T.dentro - 0.45 ? 'fab' : 'studio'; }
  else if (t < T.Z3) { s.where = 'mirrors'; s.mir = { beam: seg(t, T.Z2, T.lisos + 0.5), germany: seg(t, T.tamano - 0.15, T.alemania + 0.9), bump: seg(t, T.bulto - 0.1, T.decima + 0.4) }; }
  else if (t < T.Z4) { s.where = 'chip'; s.chip = { beam: bump(t, T.Z3, T.capa + 1.0, 0.3, 0.4), layers: 6 * seg(t, T.circuito - 0.2, T.miles - 0.1), city: ramp(t, T.miles + 0.2, T.transistores - 0.1) * (1 - ramp(t, T.una - 0.9, T.una - 0.4)), finger: ramp(t, T.una - 0.7, T.una + 0.3) }; }
  else { s.where = 'fab2'; s.build = seg(t, T.Z4 + 0.2, T.trabajo + 0.45); s.years = Math.round(30 * eo(seg(t, T.n30 - 0.5, T.anos + 0.3)));
    s.pack = seg(t, T.maquina7 - 0.1, T.n250 + 0.3); s.count = 250 * eo(seg(t, T.viaja - 0.2, T.cajas + 0.1)); s.gather = seg(t, T.manda - 0.15, T.manda + 1.3); s.big = seg(t, T.manda + 0.2, T.manda + 1.4);
    s.dark = 1 - ramp(t, T.Z4, T.Z4 + 0.6); }
  return s; }
function stageAt(t, st) { NOW = t; const L = window.LAB ? labOf(t) : null; if (L && L.show) return stageLab(t, st, L); const s = stateAt(t), T = TT, w = s.where;
  const zone1 = w === 'fab' || w === 'studio', fab = w === 'fab' || w === 'fab2';
  S.fab.visible = zone1 || w === 'fab2'; S.mach.visible = fab; S.room.visible = fab; S.price.visible = w === 'fab' && t < T.n50 + 0.6;
  S.optics.visible = w === 'mirrors'; S.lab.visible = w === 'chip';
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize();
  if (zone1) {
    S.price.position.set(-0.85, 3.3, 1.05); S.price.scale.setScalar(0.82); neonDraw(S.price, euro(350000000 * (s.price ?? 1)) + ' €', '#ffcf7a'); S.mach.userData.lamps.forEach(m => { m.emissiveIntensity = 2.2 * s.lamps; });
    machineAssembly(S.mach, 1, 0); cratesAt(t, { count: 0 }); S.phoneBig.visible = false;
    // cámara de vacío: rápido (frase 1), se desvanece (móvil, arena), vuelve con la cámara lenta (frase 4)
    EUV.G.visible = s.vacFade > 0.01; EUV.fade.forEach(m => { m.opacity = s.vacFade; m.depthWrite = s.vacFade > 0.98; });
    if (s.slow) euvSlow(s.slow); else euvFast(t, 1 - s.morph); if (s.morph > 0) EUV.streaks.visible = false;
    S.dropSign.visible = s.drop50 > 0.01; if (S.dropSign.visible) { neonDraw(S.dropSign, '50.000 gotas / s', '#c9b2ff'); S.dropSign.material.opacity = s.drop50; }
    // las gotas forman el móvil
    S.morphPts.visible = s.morph > 0.001 && s.morph < 0.999; if (S.morphPts.visible) { const a = S.morphPts.geometry.attributes.position, u = eio(s.morph);
      for (let i = 0; i < S.morph.n; i++) { const A = S.morph.a[i], B = S.morph.b[i], ph = ((i * 0.37) % 1) * 0.6, k = eio(clamp((s.morph - ph * 0.4) / 0.6)); a.setXYZ(i, lerp(A[0], B[0], k), lerp(A[1] - t * 0.0, B[1], k), lerp(A[2], B[2], k)); }
      a.needsUpdate = true; S.morphPts.material.opacity = Math.sin(Math.PI * clamp(s.morph)); }
    S.phone.visible = s.phoneOn; if (s.phoneOn) { S.phone.scale.setScalar(Math.max(0.001, 0.2 + 0.8 * s.phoneK)); S.phone.rotation.set(0, s.phone.ry, 0); phoneState(S.phone, s.phone); }
    S.studio.visible = w === 'studio' || (s.sil.on && t > T.todo); siliconAt(t, s.sil);
    // fondo y luces del tramo
    if (w === 'fab' && !s.slow) { bgSet(BG.fab); lightRig(_v(-0.5, -48.6, 0.4), 3.5, RIG.fab); }
    else if (s.slow) { bgSet(BG.vac); lightRig(FW, 0.12, RIG.vac); }
    else if (t < T.todo) { bgSet(BG.phone); lightRig(FW, 0.12, RIG.phone); }
    else if (t < T.silicio) { bgMix(BG.phone, BG.sand, ramp(t, T.todo, T.arena)); lightRig(_v(FW.x, FW.y - 0.12, FW.z), 0.1, RIG.sand); }
    else if (t < T.corta) { bgMix(BG.sand, BG.melt, ramp(t, T.silicio, T.crece)); lightRig(_v(FW.x, FW.y + 0.2, FW.z), 0.6, RIG.melt); }
    else { bgMix(BG.melt, BG.wafer, ramp(t, T.corta, T.obleas + 0.4)); lightRig(_v(FW.x, FW.y + 0.45, FW.z + 0.4), 0.6, RIG.wafer); }
  } else if (w === 'mirrors') { bgSet(BG.mirrors); lightRig(st.l, 0.3, RIG.mirrors); if (typeof mirrorsAt === 'function') mirrorsAt(t, s.mir); }
  else if (w === 'chip') { bgSet(BG.chip); lightRig(st.l, 0.06, RIG.chip); chipAt(t, s.chip); }
  else { // la máquina se monta (30 años) y viaja en 250 cajas; las cajas forman el móvil
    bgMix(BG.fab, BG.dark, s.dark); lightRig(_v(1.2, -48.6, 0), 3.5, RIG.fab); S.L.key.intensity *= 1 - s.dark; S.L.rim.intensity *= 1 - s.dark;
    EUV.G.visible = false; S.phone.visible = false; S.studio.visible = false; S.morphPts.visible = false; S.dropSign.visible = false;
    machineAssembly(S.mach, s.build, s.pack); cratesAt(t, { count: s.count, gather: s.gather }, _v(1.5, 1.4, 0.4));
    S.phoneBig.visible = s.big > 0.001; S.phoneBig.scale.setScalar(18 * Math.max(0.001, eio(s.big))); if (S.phoneBig.visible) phoneState(S.phoneBig, { screen: 1 });
    S.price.visible = t > T.n30 - 0.6 && t < T.manda; S.price.position.set(1.4, 3.75, 1.2); S.price.scale.setScalar(1.25); if (S.price.visible) neonDraw(S.price, t < T.maquina7 ? 'CASI ' + s.years + ' AÑOS' : Math.round(s.count) + ' CAJAS', '#ffcf7a');
    S.mach.userData.lamps.forEach(m => { m.emissiveIntensity = 2.2 * s.build; }); }
}
// el laboratorio (fotogramas sueltos con window.LAB): como antes
function stageLab(t, st, L) { const where = L.show || 'phone';
  S.fab.visible = where === 'fab'; S.mach.visible = where === 'fab'; S.room.visible = where === 'fab'; S.optics.visible = where === 'mirrors'; S.lab.visible = where === 'chip';
  S.phone.visible = where === 'phone' && L.phoneOn !== false; S.studio.visible = where === 'phone'; S.morphPts.visible = false; S.dropSign.visible = false; S.phoneBig.visible = false;
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize(); bgSet(BG[L.bg || (where === 'phone' ? 'phone' : where)] || BG.phone);
  if (where === 'phone') { siliconAt(t, L.sil || {}); const ph = L.phone || {}; S.phone.rotation.set(ph.rx || 0, ph.ry || 0, ph.rz || 0); phoneState(S.phone, { screen: ph.screen ?? 1, xray: ph.xray ?? 0, glow: ph.glow ?? 0 }); }
  if (where === 'chip') chipAt(t, L.chip || {}); if (where === 'mirrors' && typeof mirrorsAt === 'function') mirrorsAt(t, L.mir || {});
  if (where === 'fab') { EUV.G.visible = true; EUV.fade.forEach(m => { m.opacity = 1; }); if (L.slow) euvSlow(L.slow); else euvFast(t, L.glow ?? 1); neonDraw(S.price, euro(350000000 * (L.price ?? 1)) + ' €', '#ffcf7a');
    S.mach.userData.lamps.forEach(m => { m.emissiveIntensity = (L.lamps ?? 1) * 2.2; }); machineAssembly(S.mach, L.build ?? 1, L.pack ?? 0); cratesAt(t, { count: L.count ?? 0, gather: L.gather ?? 0 }, _v(1.5, 1.4, 0.4));
    const b = L.big ?? 0; S.phoneBig.visible = b > 0.001; S.phoneBig.scale.setScalar(18 * Math.max(0.001, eio(b))); if (S.phoneBig.visible) phoneState(S.phoneBig, { screen: 1 });
    lightRig(_v(1.5, 1.5, 0).add(S.fab.position), 3.5, RIG.fab); }
  else lightRig(L.rigC ? _v(...L.rigC) : _v(0, 0, 0), L.rigR ?? 0.12, RIG[L.rig || 'phone']); }
function fillAt(t) { return { k: 0, c: [0, 0, 0] }; }
// ---------------------------------------------------------------- «Así funciona: el chip»: LA CÁMARA (a distancia de persona, despacio; ver PLAN.md)
// Cuatro tramos de claves (uno por zona). Entre zonas, la cámara salta tapada por un destello (plasma → espejos), el haz (espejos → oblea) o el fundido
// a oscuro (uña → la máquina que se monta). Dentro de cada zona, siempre en movimiento suave.
let CK = [], CKZ = [];
const Fp = (x, y, z) => [FW.x + x, FW.y + y, FW.z + z];
function buildCam() { const T = TT, M = typeof MIR_CAMS !== 'undefined' ? MIR_CAMS : null, C = typeof CHP_CAMS !== 'undefined' ? CHP_CAMS : null;
  const key = (t, A) => [t, [A[0], A[1], A[2]], [A[3], A[4], A[5]], A[6] || 40];
  const Z1 = [
    [0, [0.9, -48.25, 5.4], [-0.95, -47.85, 0.8], 42],                            // la máquina y su precio encima (3/4, a la altura de los ojos)
    [T.maquina, [0.3, -48.32, 4.3], [-1.25, -48.2, 1.0], 41],
    [T.dispara + 0.2, [-1.3, -48.5, 2.3], [-1.5, -48.55, 1.2], 40],              // de frente a la ventanilla
    [T.n50 + 0.5, [-1.5, -48.55, 1.42], [-1.5, -48.55, 0.55], 42],               // entra por la ventanilla
    [T.gotas + 0.5, [-1.5, -48.55, 1.0], [FW.x, FW.y, FW.z], 44],                 // las gotas cayendo (a 45 cm)
    [T.segundo + 0.2, [-1.49, -48.54, 0.97], [FW.x, FW.y, FW.z], 40],
    [T.sin + 0.4, Fp(0, 0.005, 0.4), Fp(0, 0, 0), 30],                            // el móvil, de frente
    [T.chip, Fp(0.03, 0.01, 0.4), Fp(0, 0, 0), 30],                               // se da la vuelta…
    [T.movil + 0.6, Fp(-0.05, 0.02, 0.36), Fp(0, 0.02, 0), 30],                   // …por detrás se vuelve transparente
    [T.final + 0.5, Fp(-0.03, 0.035, 0.24), Fp(0.01, 0.036, 0), 30],              // el chip brilla
    [T.todo, Fp(0.0, 0.04, 0.17), Fp(0.01, 0.034, 0), 32],
    [T.arena + 0.3, Fp(0, -0.065, 0.19), Fp(0, -0.125, 0), 40],                   // la arena cae y hace un montón
    [T.crece, Fp(0, 0.25, 1.15), Fp(0, -0.1, 0), 40],                              // se funde: aparece el crisol
    [T.cristal + 0.4, Fp(0.1, 0.5, 1.6), Fp(0, 0.33, 0), 40],                      // crece el lingote
    [T.obleas, Fp(0.05, 0.6, 1.5), Fp(0, 0.55, 0), 40],                            // se corta en obleas
    [T.dentro, Fp(0, 0.58, 1.4), Fp(0, 0.52, 0.45), 40],                           // una oblea viene a cámara…
    [T.dentro + 0.75, Fp(0.08, 0.03, 0.2), Fp(0, 0, 0), 42],                       // …y estamos dentro: la gota a cámara lenta
    [T.aplasta + 0.5, Fp(0.1, 0.02, 0.17), Fp(0, 0, 0), 40],
    [T.plasma + 0.3, Fp(0.12, 0.01, 0.19), Fp(0, 0, 0), 40],
    [T.Z2, Fp(0.12, 0.01, 0.17), Fp(0, 0, 0), 40]];
  const dM = [0, -199.7, 0.9, 0, -200, 0, 40], Z2 = M ? [key(T.Z2, M.start), key(T.espejos, M.follow), key(T.lisos + 0.5, M.follow2 || M.follow), key(T.tamano, M.germany), key(T.bulto, M.bump), key(T.Z3, M.bump2 || M.bump)]
    : [key(T.Z2, dM), key(T.Z3, dM)];
  const dC = [0, -149.9, 0.16, 0, -150, 0, 40], Z3 = C ? [key(T.Z3, C.wafer), key(T.circuito, C.die), key(T.miles, C.die2 || C.die), key(T.transistores - 0.3, C.city), key(T.una - 0.9, C.cityEnd), key(T.una - 0.3, C.finger), key(T.Z4, C.finger2 || C.finger)]
    : [key(T.Z3, dC), key(T.Z4, dC)];
  const Z4 = [[T.Z4, [6.2, -48.25, 8.6], [1.3, -48.8, 0], 44], [T.trabajo, [5.4, -48.3, 7.8], [1.3, -48.8, 0], 44], [T.n250, [4.8, -48.3, 8.4], [1.5, -48.8, 0], 44],
    [T.manda + 0.4, [2.4, -48.35, 6.2], [1.5, -48.6, 0.4], 42], [END, [2.1, -48.36, 5.6], [1.5, -48.6, 0.4], 42]];
  CKZ = [[0, Z1], [T.Z2, Z2], [T.Z3, Z3], [T.Z4, Z4]]; CK = Z1;
  for (const [, Z] of CKZ) for (let i = 1; i < Z.length; i++) if (Z[i][0] <= Z[i - 1][0]) console.error('ERROR claves de cámara desordenadas: ' + Z[i - 1][0].toFixed(2) + ' → ' + Z[i][0].toFixed(2)); }
function camAt(t) { const L = window.LAB ? labOf(t) : null; if (L && L.cam) { const C = L.cam; return { p: _v(C[0], C[1], C[2]), l: _v(C[3], C[4], C[5]), f: C[6] || 30, roll: 0 }; }
  t = clamp(t, 0, END); let Z = CKZ[0][1]; for (const [t0, z] of CKZ) if (t >= t0) Z = z; return camKeys(t, Z); }
// el desenfoque de movimiento no cruza los cambios de zona
function prevT(t, dt) { for (const [t0] of CKZ) if (t0 > 0 && t >= t0 && t - dt < t0) return t0; return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
// destellos: el plasma (→ espejos) y el haz (→ oblea)
function flashAt(t) { if (!TT.Z2) return 0; return 0.85 * bump(t, TT.Z2 - 0.3, TT.Z2 + 0.15, 0.25, 0.3) + 0.35 * bump(t, TT.Z3 - 0.2, TT.Z3 + 0.1, 0.18, 0.25); }
// desenfoque de fondo en los primeros planos (móvil, arena, chip): suave
function dofAt(t, st) { const f = st.p.distanceTo(st.l), L = window.LAB ? labOf(t) : null; if (L && L.dof !== undefined) return { focus: f, scale: L.dof };
  return { focus: f, scale: f < 0.6 ? 0.025 * f : 0 }; }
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
