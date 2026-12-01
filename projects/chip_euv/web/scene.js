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
const SIL = { P0: new THREE.Vector3(0, -0.14, 0), N: 5200 };
function buildSilicon(parent) { const G = new THREE.Group(); G.position.copy(SIL.P0); parent.add(G); SIL.G = G;
  // la mesa oscura donde cae la arena
  // (transparente para poder desvanecerla cuando sale el crisol; un poco «hacia atrás» en profundidad para que el baño, a su misma altura, siempre gane)
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.92, metalness: 0.05, envMapIntensity: 0.2, transparent: true, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; top.renderOrder = -1; G.add(top); SIL.table = top;
  // granos: icosaedros deformados, tonos de cuarzo (blanco translúcido, beige, ámbar)
  const geo = new THREE.IcosahedronGeometry(0.00085, 0); { const p = geo.attributes.position, R = rng(3); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.75 + R() * 0.5), p.getY(i) * (0.7 + R() * 0.5), p.getZ(i) * (0.75 + R() * 0.5)); geo.computeVertexNormals(); }
  SIL.grainM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, clearcoat: 0.25, emissive: 0xff7a1a, emissiveIntensity: 0, envMapIntensity: 0.45 });
  SIL.grains = new THREE.InstancedMesh(geo, SIL.grainM, SIL.N); SIL.grains.castShadow = true; SIL.grains.receiveShadow = true; SIL.grains.frustumCulled = false; G.add(SIL.grains);
  const R = rng(7), cols = ['#c9a46b', '#b48a55', '#d8c091', '#8f6b44', '#a7865c', '#e2d2b0', '#7a5a3a'], c = new THREE.Color();
  SIL.g = []; for (let i = 0; i < SIL.N; i++) { // destino en el montón (cono de 5 cm de radio y 3,5 cm de alto) y origen (el chip, arriba)
    const r = 0.042 * Math.sqrt(R()), a = R() * Math.PI * 2, h = 0.03 * (1 - r / 0.042) * (0.8 + 0.2 * R()) + 0.001;
    SIL.g.push({ to: [Math.cos(a) * r, h, Math.sin(a) * r], from: [(R() - 0.5) * 0.014, 0.17 + (R() - 0.5) * 0.004, (R() - 0.5) * 0.014 - 0.0026], d: R() * 0.9, rot: [R() * 6, R() * 6, R() * 6], s: 0.7 + R() * 0.6 });
    SIL.grains.setColorAt(i, c.set(cols[i % cols.length])); }
  SIL.grains.instanceColor.needsUpdate = true;
  // el crisol: grafito por fuera, cuarzo blanco por dentro, el baño de silicio fundido y el resplandor
  const CR = new THREE.Group(); G.add(CR); SIL.cr = CR;
  const grM = new THREE.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.7, metalness: 0.3 }), qzM = new THREE.MeshPhysicalMaterial({ color: 0xf2efe8, roughness: 0.25, transmission: 0, clearcoat: 0.6, emissive: 0xff6a10, emissiveIntensity: 0.15 });
  { const prof = [[0.0, 0], [0.27, 0], [0.3, 0.02], [0.3, 0.2], [0.31, 0.21]].map(([x, y]) => new THREE.Vector2(x, y)); const out = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), grM); CR.add(out);
    const ip = [[0.0, 0.012], [0.25, 0.012], [0.28, 0.03], [0.28, 0.205]].map(([x, y]) => new THREE.Vector2(x, y)); const inn = new THREE.Mesh(new THREE.LatheGeometry(ip, 96), qzM); inn.material.side = THREE.DoubleSide; CR.add(inn); }
  SIL.meltM = new THREE.MeshStandardMaterial({ color: 0x331000, emissive: 0xff7d22, emissiveIntensity: 2.4, roughness: 0.15, metalness: 0.4 });
  SIL.crM = [grM, qzM, SIL.meltM]; SIL.crM.forEach(m => { m.transparent = true; });     // aparecen poco a poco (a la vez que la mesa se va)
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
  // el corte: 14 rodajas del cuerpo del lingote (x de −0,475 a 0,145 con el lingote tumbado). Al cortarse son tan gruesas que juntas SON el lingote (el
  // canto, del mismo metal); luego se separan y adelgazan hasta obleas, con las caras pulidas como un espejo
  SIL.X0 = -0.475; SIL.PITCH = 0.62 / 14;
  SIL.slabM = new THREE.MeshPhysicalMaterial({ color: 0x7d838c, metalness: 1, roughness: 0.24, clearcoat: 0.5, envMapIntensity: 1.0 });
  SIL.waf = []; const WG = new THREE.Group(); CR.add(WG); SIL.wg = WG; const wgeo = new THREE.CylinderGeometry(0.152, 0.152, 1, 96);
  for (let i = 0; i < 14; i++) { const w = new THREE.Mesh(wgeo, [SIL.slabM, SIL.wafM, SIL.wafM]); w.visible = false; WG.add(w); SIL.waf.push(w); }
  SIL.wire = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.0015, 0.0015), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, toneMapped: false })); SIL.wire.visible = false; WG.add(SIL.wire);
  // los hilos de la sierra: uno entre cada dos rodajas, atraviesan el lingote de arriba abajo
  SIL.wireM = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, toneMapped: false, transparent: true }); SIL.wires = new THREE.Group(); SIL.wires.visible = false; WG.add(SIL.wires);
  for (let i = 1; i < 14; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.0013, 0.0013, 0.42), SIL.wireM); b.userData.noShadow = true; b.position.x = SIL.X0 + i * SIL.PITCH; SIL.wires.add(b); }
  G.traverse(o => { if (o.isMesh && o !== SIL.grains && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });
  SIL.env = darkEnv(['#6c8cff', '#ffffff', '#ffb36a'], 1.4); useEnv(WG, SIL.env, 0.9);
  SIL.slabM.envMap = null; SIL.slabM.envMapIntensity = 1.0; SIL.slabM.needsUpdate = true;     // el canto refleja como el lingote (el entorno del estudio)
  // la punta del lingote (hombro y cuello): al cortarse se separa y sale del cuadro por la derecha (después de useEnv: comparte material con el lingote)
  { const prof = [[0, 0], [0.152, 0], [0.1, 0.08], [0.03, 0.13], [0.008, 0.16], [0.008, 0.33], [0, 0.33]].map(([x, y]) => new THREE.Vector2(x, y));
    SIL.cap = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), SIL.ingM); SIL.cap.rotation.z = -Math.PI / 2; SIL.cap.castShadow = SIL.cap.receiveShadow = true; SIL.cap.visible = false; WG.add(SIL.cap); }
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
  SIL.cr.children.forEach(o => { if (o !== SIL.wg) o.visible = !keep; });
  // (el crisol aparece poco a poco mientras la mesa de la arena se desvanece; cr = 0–1)
  const cr = clamp(s.cr ?? (sc > 0.02 ? 1 : 0)), CS = 0.42;
  SIL.cr.visible = sc > 0.001 && cr > 0.002; SIL.cr.scale.setScalar(Math.max(0.001, sc)); SIL.cr.position.y = -0.15 * sc;
  SIL.crM.forEach(m => { m.opacity = cr; m.depthWrite = cr > 0.5; }); SIL.table.visible = cr < 0.998; SIL.table.material.opacity = 1 - cr; SIL.table.material.depthWrite = cr < 0.5;
  SIL.meltM.emissiveIntensity = 2.4 * (1 - 0.3 * cool) * (0.92 + 0.08 * Math.sin(t * 7)); SIL.meltL.intensity = 4 * sc * (1 - cool * 0.5) * cr;
  // el lingote: la semilla baja colgada de su varilla, toca el baño y el lingote crece hacia arriba (primero fino como la semilla, luego con todo su grosor)
  const seed = clamp(s.seed ?? 1), ingOn = (grow > 0.001 || (s.seed ?? 0) > 0.001) && pick < 0.999; SIL.ing.visible = ingOn;
  if (ingOn) { const L = eio(grow), tl = eio(tilt), rs = lerp(0.055, 1, ss(clamp(L / 0.32))); SIL.ingMesh.scale.set(rs, Math.max(0.02, L), rs); SIL.ingM.emissiveIntensity = 1.6 * (1 - cool);
    if (tilt <= 0) { SIL.ing.position.set(0, 0.15, 0); SIL.ingMesh.position.y = 0; SIL.ing.rotation.set(0, t * 0.6, 0); }          // crece desde el baño, girando
    else { SIL.ing.position.set(0, 0.15 + 0.475 + 0.075 * tl, 0); SIL.ingMesh.position.y = -0.475; SIL.ing.rotation.set(0, 0, -Math.PI / 2 * tl); }   // se tumba por su centro
    SIL.rod.position.y = 0.95 * L + 0.7 + 0.3 * (1 - eio(seed)) / Math.max(0.05, sc); SIL.rod.visible = tilt <= 0; SIL.ingMesh.visible = grow > 0.001 && cut < CS; }
  // el corte: los hilos de la sierra atraviesan el lingote de arriba abajo; entonces el lingote ya son 14 rodajas que se separan como un abanico y
  // adelgazan hasta obleas; la punta sale por la derecha y la oblea del medio viene a cámara
  const n = SIL.waf.length, fan = clamp((cut - CS) / (1 - CS)); SIL.wire.visible = false;
  SIL.wg.position.set(0, 0.7, 0); SIL.wg.rotation.y = 0;
  SIL.wires.visible = cut > 0.001 && cut < 0.48; SIL.wires.position.y = lerp(0.2, -0.2, clamp((cut - 0.06) / 0.34)) - 0.05 * clamp((cut - 0.4) / 0.08); SIL.wireM.opacity = clamp(cut / 0.06) * (1 - clamp((cut - 0.4) / 0.08));
  SIL.cap.visible = cut >= CS && pick < 0.999; SIL.cap.position.set(0.145 + 0.6 * eio(clamp(fan / 0.6)), 0, 0);
  SIL.waf.forEach((w, i) => { w.visible = cut >= CS; if (!w.visible) return; const k = eio(clamp(fan * 1.3 - i * 0.012)), x = lerp(SIL.X0 + (i + 0.5) * SIL.PITCH, (i - (n - 1) / 2) * 0.05, k);
    w.scale.set(1, lerp(SIL.PITCH * 0.999, 0.012, k), 1); w.rotation.set(0, 0, Math.PI / 2 + (i - (n - 1) / 2) * 0.06 * k); w.position.set(x, 0, 0);
    if (i === Math.floor(n / 2)) { const p = eio(clamp(pick * 1.6)), ld = eio(clamp((pick - 0.62) / 0.38));      // viene a cámara (de cara) y luego baja de canto: «entra en la máquina»
      w.position.set(lerp(x, 0, p), lerp(0, 0.1, p) - 0.75 * ld, lerp(0, 0.32, p)); w.rotation.set(lerp(0, Math.PI / 2, p) - Math.PI / 2 * 0.9 * ld, 0, lerp(Math.PI / 2, 0, p)); } }); }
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
// ---------------------------------------------------------------- «Así funciona: el chip»: EL CIRCUITO, LOS TRANSISTORES Y LA UÑA (frase 6: 30,55–36,0 s)
// Dos sitios, lejos de todo lo demás:
//  · LA OBLEA (CHP.O = (0, −150, 0), a escala real): oblea de 300 mm pulida como un espejo (gris plata, irisación de difracción, cuadrícula de chips)
//    sobre su mesa. El haz violeta baja fino, en abanico, hasta la rendija de exposición sobre UN chip (10 × 10 mm, en el centro). La rendija barre el
//    chip y deja dibujada cada capa: pistas paralelas que cambian de dirección en cada capa, con sus vías; lo recién expuesto brilla y se enfría a cobre
//    (la última capa, a aluminio) y entre capa y capa crece el dieléctrico (vidrio). Con «finger» la oblea se desvanece y queda el chip terminado
//    sobre la uña de un dedo de verdad (una sola superficie de piel con poros y huellas; uña con lúnula, cutícula y borde libre).
//  · LA CIUDAD (CHP.CO = (0, −152, 0), una maqueta de ≈ 1,8 m): los transistores «en grande» para volar por encima a 10–50 cm: sustrato, aletas de
//    silicio, puertas que las cruzan (con espaciadores), epitaxias de fuente y drenador, contactos y cuatro niveles de cobre con sus vías, cortados en
//    terrazas (al fondo, todo el cobre; delante, solo los transistores), con calima y contraluz.
//    Por el cobre corren unas señales cian (la corriente).
// Encuadres sugeridos (mundo): CHP_CAMS. Estado: chipAt(t, { beam, layers, city, finger, … }) (ver abajo).
const CHP = { O: new THREE.Vector3(0, -150, 0), CO: new THREE.Vector3(0, -152, 0), die: 0.010, pitch: 0.0102, wr: 0.15, vh: [0.019, 0.042],   // vh: alturas del velo (m)
  // altura de cada capa sobre el chip (m): tres finas (lámina dibujada) y tres gruesas (pistas de verdad); exageradas para que se vea que se apilan
  LY: [[0.000018, 0.00003], [0.00006, 0.000072], [0.0001, 0.000112], [0.00015, 0.00021], [0.00027, 0.00034], [0.00042, 0.00052]] };
// encuadres sugeridos [px, py, pz, lx, ly, lz, fov] en coordenadas del MUNDO (luces: lightRig(punto mirado, 0,06, RIG.chip), como en 30_story, sirve para todos;
// en la ciudad, r = 0,08–0,1 da una luz algo más abierta)
const CHP_CAMS = (() => { const o = CHP.O, c = CHP.CO, W = (p, l, f = 30) => [o.x + p[0], o.y + p[1], o.z + p[2], o.x + l[0], o.y + l[1], o.z + l[2], f],
  C = (p, l, f = 30) => [c.x + p[0], c.y + p[1], c.z + p[2], c.x + l[0], c.y + l[1], c.z + l[2], f];
  // wafer: la oblea y el haz · die → die2: el chip mientras se dibuja (acercándose despacio; die2, a 4,9 cm, aún sin velo) · city → cityEnd: de los niveles de
  // cobre a los transistores (vuelo) · cityClose: los transistores de cerca · finger → finger2: el chip sobre la uña (a ≈ 12 cm, girando un poco alrededor)
  return { wafer: W([0.0, 0.29, 0.41], [0, 0, -0.012]), die: W([0, 0.047, 0.034], [0, 0.0003, 0.0005]), die2: W([0.002, 0.04, 0.029], [0, 0.0003, 0.0005]),
    city: C([0, 0.40, 0.06], [0, 0.03, -0.26]), cityEnd: C([0.03, 0.11, -0.56], [0, 0.01, -0.8]), cityClose: C([0.07, 0.075, -0.76], [0.02, 0.01, -0.88]),
    finger: W([0.045, 0.065, 0.085], [-0.003, -0.006, 0]), finger2: W([0.066, 0.068, 0.066], [-0.003, -0.006, 0]) }; })();
function chpTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const chpSs = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const chpSmin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };

// ---------------------------------------------------------------- utilidades de geometría y materiales
// cajas alineadas con los ejes [x0, y0, z0, x1, y1, z1] → una sola geometría (posición, normal, uv)
const CHP_BOXF = [[[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]];
function chpBoxes(list) { const n = list.length, P = new Float32Array(n * 72), N = new Float32Array(n * 72), U = new Float32Array(n * 48), I = new Uint32Array(n * 36), uv = [0, 0, 1, 0, 1, 1, 0, 1];
  list.forEach((b, k) => { let f = 0; for (const [nn, cs] of CHP_BOXF) { const v0 = k * 24 + f * 4; cs.forEach((c, j) => { const v = v0 + j; P[v * 3] = b[c[0] ? 3 : 0]; P[v * 3 + 1] = b[c[1] ? 4 : 1]; P[v * 3 + 2] = b[c[2] ? 5 : 2];
      N[v * 3] = nn[0]; N[v * 3 + 1] = nn[1]; N[v * 3 + 2] = nn[2]; U[v * 2] = uv[j * 2]; U[v * 2 + 1] = uv[j * 2 + 1]; });
    I.set([v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3], (k * 6 + f) * 6); f++; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; }
// prisma unidad a lo largo de z (−0,5…0,5) con sección 1 × 1 de esquinas redondeadas (normales suaves en las esquinas): pistas, aletas, puertas
function chpBeamGeo(r = 0.2, n = 2) { const ring = [], cs = [[0.5 - r, 0.5 - r, 0], [-0.5 + r, 0.5 - r, 0.5], [-0.5 + r, -0.5 + r, 1], [0.5 - r, -0.5 + r, 1.5]];
  for (const [cx, cy, a0] of cs) for (let k = 0; k <= n; k++) { const a = (a0 + k / n * 0.5) * Math.PI; ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
  const P = [], N = [], I = [], m = ring.length;
  for (const z of [-0.5, 0.5]) for (const [x, y, nx, ny] of ring) { P.push(x, y, z); N.push(nx, ny, 0); }
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; I.push(i, j, m + j, i, m + j, m + i); }
  for (const [z, s] of [[-0.5, -1], [0.5, 1]]) { const b = P.length / 3; P.push(0, 0, z); N.push(0, 0, s); for (const [x, y] of ring) { P.push(x, y, z); N.push(0, 0, s); }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (s > 0) I.push(b, b + 1 + i, b + 1 + j); else I.push(b, b + 1 + j, b + 1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
// prisma de caras planas (sección = polígono convexo en sentido antihorario, de y = 0 a 1) a lo largo de z: epitaxias de fuente y drenador
function chpFacetGeo(pts) { const P = [], N = [], I = [], m = pts.length;
  for (let i = 0; i < m; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % m], l = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / l, ny = -(x1 - x0) / l, b = P.length / 3;
    P.push(x0, y0, -0.5, x1, y1, -0.5, x1, y1, 0.5, x0, y0, 0.5); for (let k = 0; k < 4; k++) N.push(nx, ny, 0); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const cx = pts.reduce((a, p) => a + p[0], 0) / m, cy = pts.reduce((a, p) => a + p[1], 0) / m;
  for (const [z, s] of [[-0.5, -1], [0.5, 1]]) { const b = P.length / 3; P.push(cx, cy, z); N.push(0, 0, s); for (const [x, y] of pts) { P.push(x, y, z); N.push(0, 0, s); }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (s > 0) I.push(b, b + 1 + i, b + 1 + j); else I.push(b, b + 1 + j, b + 1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
// posición en el mundo para los sombreadores (con instancias)
const CHP_WV = ['#include <common>\nvarying vec3 vChpW;', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvChpW = (modelMatrix * wq).xyz; }'];
function chpWorldPos(sh) { sh.vertexShader = sh.vertexShader.replace('#include <common>', CHP_WV[0]).replace('#include <project_vertex>', CHP_WV[1]);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vChpW;'); }
// calima de la ciudad: niebla por distancia a la cámara + fundido (hzFade = 1: todo calima, para que la ciudad salga del fondo). El color de la calima es
// el del propio fondo en esa dirección (el mismo degradado y halo que la esfera del fondo, S.bgU): lo lejano se funde con el fondo sin horizonte
// (el mismo sombreador sirve de VELO para la oblea y el dedo: CHP_VL, sin calima por distancia, solo el fundido al color del fondo)
const CHP_HZ = { hzK: { value: 0.95 }, hzFade: { value: 0 } }, CHP_VL = { hzK: { value: 0 }, hzFade: { value: 0 } };
function chpHaze(m, add = false, HZ = CHP_HZ) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); const B = S.bgU; Object.assign(sh.uniforms, HZ, { bgTop: B.top, bgBot: B.bot, bgHalo: B.halo, bgFwd: B.fwd, bgHK: B.haloK, bgHW: B.haloW });
    if (!/vChpW/.test(sh.vertexShader)) chpWorldPos(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 bgTop, bgBot, bgHalo, bgFwd; uniform float hzK, hzFade, bgHK, bgHW;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n{ vec3 dv = normalize(vChpW - cameraPosition); vec3 hc = mix(bgBot, bgTop, smoothstep(0.0, 1.0, dv.y * 0.5 + 0.5)) + bgHalo * bgHK * pow(max(0.0, dot(dv, normalize(bgFwd))), bgHW);' +
        ' float hd = hzK * length(vViewPosition); float hz = max(1.0 - exp(-hd * hd), hzFade); ' + (add ? 'gl_FragColor.rgb *= 1.0 - hz; }' : 'gl_FragColor.rgb = mix(gl_FragColor.rgb, hc, hz); }')); };
  const k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => k0 + '|chpHaze' + (add ? 'A' : ''); return m; }
// pista de una capa del chip: metal con el «brillo de exposición» justo detrás de la rendija (gX: x de la rendija en el mundo, gDir: sentido del barrido)
// y un plano de corte que solo deja ver lo ya expuesto
function chpLayerMat(o) { const m = new THREE.MeshStandardMaterial(o), U = { gX: { value: 0 }, gDir: { value: 1 }, gK: { value: 0 }, gA: { value: 0 }, gW: { value: 0.0007 }, gCol: { value: new THREE.Color(0xb59bff) } };
  m.userData.U = U; m.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)]; m.clipShadows = true;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); chpWorldPos(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gX, gDir, gK, gA, gW; uniform vec3 gCol;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float b = (gX - vChpW.x) * gDir; totalEmissiveRadiance += gCol * (gK * exp(-max(b, 0.0) / gW) + gA); }'); };
  m.customProgramCacheKey = () => 'chpLayer'; return m; }
// vidrio que solo refleja (negro y aditivo): el dieléctrico que crece entre capa y capa del chip
function chpGlass(o = {}) { return new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.85, iridescenceIOR: 1.45,
  iridescenceThicknessRange: [220, 640], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 1.5, ...o }); }
// reflejos de la oblea y del chip: una sala oscura con una caja de luz grande al fondo y arriba (la oblea, que es un espejo, la refleja: gris plata),
// una tira en el techo y unos paneles de color (violeta del haz, cian, ámbar)
function chpEnv() { const sc = new THREE.Scene(), dome = new THREE.SphereGeometry(10, 48, 24), pp = dome.attributes.position, col = [], c = new THREE.Color(), top = new THREE.Color('#6d7486'), hor = new THREE.Color('#101219'), bot = new THREE.Color('#030305');
  for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / 10; if (y > 0) c.copy(hor).lerp(top, Math.pow(y, 0.85)); else c.copy(hor).lerp(bot, Math.min(1, -y * 4)); col.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sc.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const soft = canvasTex(128, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1), a = (1 - chpSs(0.72, 1, u)) * (1 - chpSs(0.6, 1, v)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  const panel = (dir, w, h, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft, color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));   // cajas de luz de bordes suaves
    const d = new THREE.Vector3(...dir).normalize(); m.position.copy(d).multiplyScalar(8); m.lookAt(0, 0, 0); sc.add(m); };
  panel([0, 0.5, -1], 7, 2.3, '#e4ebff', 1.85); panel([-0.75, 0.55, -0.75], 4, 2.2, '#e8eeff', 1.4); panel([0, 1, 0.25], 6, 0.9, '#c9d5ff', 0.4); panel([-1, 0.3, -0.25], 2.6, 4.5, '#7a5cff', 0.55);
  panel([1, 0.22, -0.35], 2.2, 4, '#2ad8ff', 0.3); panel([0.55, 0.06, 1], 4, 1.1, '#ff9a4a', 0.25); panel([-0.7, 0.6, 0.6], 3, 1.6, '#ffffff', 0.3);
  return PMREM.fromScene(sc, 0.025).texture; }
// color espectral (λ en nm → RGB, aproximación de Zucconi) para la difracción
const CHP_SPEC = `vec3 chpB3(vec3 x, vec3 y0){ vec3 y = 1. - x * x; return clamp(y - y0, 0., 1.); }
vec3 chpSpec(float w){ float x = clamp((w - 400.) / 300., 0., 1.);
  return chpB3(vec3(3.54585104, 2.93225262, 2.41593945) * (x - vec3(0.69549072, 0.49228336, 0.27699880)), vec3(0.02312639, 0.15225084, 0.52607955))
       + chpB3(vec3(3.90307140, 3.21182957, 3.96587128) * (x - vec3(0.11748627, 0.86755042, 0.66077860)), vec3(0.84897130, 0.88445281, 0.73949448)); }`;

// ---------------------------------------------------------------- EL CHIP: plano de bloques y pistas de cada capa
// bloques del chip (mm, centrado; x0, z0, x1, z1, tipo): dos núcleos grandes, cuatro pequeños, GPU (4 × 5 núcleos iguales), NPU, cachés SRAM, imagen
const CHP_FP = [[-4.45, -4.45, -2.4, -1.85, 'cpu'], [-2.3, -4.45, -0.25, -1.85, 'cpu'], [-4.45, -1.75, -0.25, 0.55, 'sram'], [0.35, -4.45, 4.45, 0.55, 'gpu'],
  [-4.45, 0.65, -1.55, 4.45, 'npu'], [-1.45, 0.65, 0.05, 1.6, 'cpu2'], [0.15, 0.65, 1.6, 1.6, 'cpu2'], [-1.45, 1.7, 0.05, 2.6, 'cpu2'], [0.15, 1.7, 1.6, 2.6, 'cpu2'],
  [1.7, 0.65, 4.45, 2.6, 'isp'], [-1.45, 2.7, 4.45, 4.45, 'sram']];
// rectángulos de una capa L (1–6): [x0, z0, x1, z1, k] en mm (k: 0 pista, 1 vía, 2 pad). Las capas impares van a lo largo de x; las pares, de z.
function chpRects(L) { const R = rng(97 + L * 13), out = [], hor = L % 2 === 1;
  const put = (c, a, b, w, k = 0) => { if (b - a < 0.012) return; out.push(hor ? [a, c - w / 2, b, c + w / 2, k] : [c - w / 2, a, c + w / 2, b, k]); };
  if (L <= 4) { const P0 = [0.045, 0.055, 0.07, 0.15][L - 1];
    for (const [x0, z0, x1, z1, ty] of CHP_FP) { const p = P0 * ({ cpu: 1, cpu2: 0.92, sram: 0.84, gpu: 1.05, npu: 0.95, isp: 1.12 }[ty]), w = p * 0.5;
      if (ty === 'gpu') { const nx = 4, nz = 5, tw = (x1 - x0) / nx, th = (z1 - z0) / nz, ch = 0.09;      // núcleos de la GPU: el mismo dibujo repetido
        for (let ti = 0; ti < nx; ti++) for (let tj = 0; tj < nz; tj++) { const RT = rng(400 + L), tx0 = x0 + ti * tw + ch / 2, tz0 = z0 + tj * th + ch / 2, tx1 = tx0 + tw - ch, tz1 = tz0 + th - ch;
          const d0 = hor ? tz0 : tx0, d1 = hor ? tz1 : tx1, e0 = hor ? tx0 : tz0, e1 = hor ? tx1 : tz1, n = Math.floor((d1 - d0) / p);
          for (let i = 0; i < n; i++) { const c = d0 + (i + 0.5) * p; if (i % 9 === 4) { put(c, e0, e1, w * 1.7); continue; } let a = e0 + RT() * p * 3;
            while (a < e1) { const b = Math.min(e1, a + p * (2 + RT() * RT() * 26)); if (RT() > 0.15) put(c, a, b, w); a = b + p * (0.8 + RT() * 3); } } }
        continue; }
      const c0 = hor ? z0 : x0, c1 = hor ? z1 : x1, a0 = hor ? x0 : z0, a1 = hor ? x1 : z1, n = Math.floor((c1 - c0) / p), off = ((c1 - c0) - n * p) / 2;
      for (let i = 0; i < n; i++) { const c = c0 + off + (i + 0.5) * p;
        if (ty === 'sram') { const sg = p * 4.2, gp = p * 1.4, ph = (i % 2) * (sg + gp) * 0.5; for (let a = a0 + ph; a < a1; a += sg + gp) put(c, a, Math.min(a1, a + sg), w); continue; }
        if (i % 12 === 6) { put(c, a0, a1, w * 1.8); continue; }                                            // raíl de alimentación
        let a = a0 + R() * p * 4; while (a < a1) { const b = Math.min(a1, a + p * (2 + R() * R() * 45)); if (R() > 0.12) put(c, a, b, w); a = b + p * (0.8 + R() * 4.5); } } }
    // anillo de entrada/salida: pistas cortas hacia los pads (perpendiculares al borde) y buses a lo largo del borde
    const p = P0 * 1.3;
    for (let c = -4.45 + p / 2; c < 4.45; c += p) { if (R() > 0.3) { put(c, -4.95, -4.55, p * 0.5); put(c, 4.55, 4.95, p * 0.5); } }
    for (let q = 0; q < 4; q++) { const c = 4.6 + q * 0.09; put(c, -4.5, 4.5, 0.045); put(-c, -4.5, 4.5, 0.045); }
    if (L <= 3) for (const r of out.slice()) if (r[4] === 0 && R() < 0.35) { const l = hor ? r[2] - r[0] : r[3] - r[1], w2 = hor ? r[3] - r[1] : r[2] - r[0], t = R() * Math.max(0, l - w2);  // vías
      out.push(hor ? [r[0] + t, r[1] - w2 * 0.1, r[0] + t + w2 * 1.1, r[3] + w2 * 0.1, 1] : [r[0] - w2 * 0.1, r[1] + t, r[2] + w2 * 0.1, r[1] + t + w2 * 1.1, 1]); } }
  else if (L === 5) { for (const [x0, z0, x1, z1, ty] of CHP_FP) { const p = ty === 'sram' ? 0.5 : 0.3, c0 = z0 + 0.06, c1 = z1 - 0.06;   // a lo largo de x, por bloques
      for (let c = c0 + p / 2; c < c1; c += p) { let a = x0 + 0.05 + R() * 0.3; while (a < x1 - 0.05) { const b = Math.min(x1 - 0.05, a + 0.5 + R() * 2.2); put(c, a, b, ty === 'gpu' ? 0.09 : 0.12); a = b + 0.12 + R() * 0.35; } } } }
  else { for (const [x0, z0, x1, z1] of CHP_FP) { const n = Math.max(2, Math.round((x1 - x0) / 0.8)); for (let i = 0; i < n; i++) put(x0 + (i + 0.5) * (x1 - x0) / n, z0 + 0.02, z1 - 0.02, 0.07);   // rejilla de alimentación por bloque
      out.push([x0, z0, x1, z0 + 0.035, 0], [x0, z1 - 0.035, x1, z1, 0], [x0, z0, x0 + 0.035, z1, 0], [x1 - 0.035, z0, x1, z1, 0]); }                                   // y su contorno
    for (let q = -4.35; q <= 4.36; q += 0.3) for (const s of [-1, 1]) { out.push([q - 0.11, s * 4.72 - 0.11, q + 0.11, s * 4.72 + 0.11, 2]); if (Math.abs(q) < 4.3) out.push([s * 4.72 - 0.11, q - 0.11, s * 4.72 + 0.11, q + 0.11, 2]); }
    for (const e of [4.93, 4.87]) { out.push([-e, -e, e, -e + 0.03, 0], [-e, e - 0.03, e, e, 0], [-e, -e, -e + 0.03, e, 0], [e - 0.03, -e, e, e, 0]); } }       // anillo de sellado
  return out; }
// lámina de una capa fina (lienzo 2048 px = 10 mm): pistas de cobre opacas, vías de wolframio, transparente entre pistas
function chpLayerCanvas(rects, col, viaCol, px = 2048) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / 10;
  for (const [x0, z0, x1, z1, k] of rects) { g.fillStyle = k === 1 ? viaCol : col; g.fillRect((x0 + 5) * s, (z0 + 5) * s, (x1 - x0) * s, (z1 - z0) * s); } return c; }
// el silicio de debajo (transistores: tramas muy finas, cada bloque con su tono)
function chpBaseCanvas(px = 2048) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / 10, R = rng(5);
  g.fillStyle = '#2a2932'; g.fillRect(0, 0, px, px);
  const tone = { cpu: '#353342', cpu2: '#33323f', sram: '#2c3a3c', gpu: '#3a3240', npu: '#3d3632', isp: '#323848' };
  for (const [x0, z0, x1, z1, ty] of CHP_FP) { const X = (x0 + 5) * s, Z = (z0 + 5) * s, Wd = (x1 - x0) * s, Hd = (z1 - z0) * s; g.fillStyle = tone[ty]; g.fillRect(X, Z, Wd, Hd);
    g.fillStyle = 'rgba(160,150,190,0.10)'; const st = ty === 'sram' ? 3 : 4; for (let i = 0; i < Wd; i += st) g.fillRect(X + i, Z, 1, Hd);
    g.fillStyle = 'rgba(20,18,28,0.35)'; for (let k = 0; k < Wd * Hd / 900; k++) g.fillRect(X + R() * Wd, Z + R() * Hd, 2 + R() * 14, 1 + R() * 3); }
  g.strokeStyle = 'rgba(190,195,210,0.5)'; g.lineWidth = s * 0.05; g.strokeRect(s * 0.08, s * 0.08, px - s * 0.16, px - s * 0.16); return c; }

// el chip terminado visto desde fuera (lienzo de px × px = 10 mm): gris plata, cada bloque con su tono y su trama, la rejilla de aluminio y los pads
let CHP_LOOK = null;
function chpDieLook(px = 1024) { if (CHP_LOOK && CHP_LOOK.width === px) return CHP_LOOK; const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / 10;
  g.fillStyle = '#6a6f79'; g.fillRect(0, 0, px, px);
  const tone = { cpu: '#7a7e86', cpu2: '#767a83', sram: '#626d6e', gpu: '#7d7a80', npu: '#837d74', isp: '#6e7581' };
  for (const [x0, z0, x1, z1, ty] of CHP_FP) { g.fillStyle = tone[ty]; g.fillRect((x0 + 5) * s, (z0 + 5) * s, (x1 - x0) * s, (z1 - z0) * s); }
  for (const [L, col] of [[2, 'rgba(140,112,104,0.12)'], [3, 'rgba(150,120,110,0.16)'], [4, 'rgba(160,125,110,0.22)'], [5, 'rgba(170,135,118,0.26)'], [6, 'rgba(176,182,192,0.38)']]) { g.fillStyle = col; for (const [x0, z0, x1, z1] of chpRects(L)) g.fillRect((x0 + 5) * s, (z0 + 5) * s, (x1 - x0) * s, (z1 - z0) * s); }
  if (px >= 512) CHP_LOOK = c; return c; }
// ---------------------------------------------------------------- LA OBLEA, LA MESA Y EL HAZ
function chpBuildWafer(G) { const W = new THREE.Group(); G.add(W); CHP.W = W;
  const tile = document.createElement('canvas'); tile.width = tile.height = 137; { const t = tile.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(chpDieLook(1024), 0, 0, 137, 137); }
  const PX = 4096, mm = PX / 300, wtex = canvasTex(PX, PX, (g) => { g.fillStyle = '#b4b9c1'; g.fillRect(0, 0, PX, PX);   // fuera del dibujo y en las calles: silicio pulido (refleja más)
    g.save(); g.beginPath(); g.arc(PX / 2, PX / 2, 147 * mm, 0, Math.PI * 2); g.clip();
    const P = CHP.pitch * 1000, n = Math.ceil(150 / P);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const cx = i * P, cz = j * P; if (Math.hypot(Math.max(0, Math.abs(cx) - 5), Math.max(0, Math.abs(cz) - 5)) > 147) continue;
      g.drawImage(tile, PX / 2 + (cx - 5) * mm, PX / 2 + (cz - 5) * mm, 10 * mm, 10 * mm); }
    g.restore(); g.strokeStyle = 'rgba(70,74,82,0.6)'; g.lineWidth = 3; g.beginPath(); g.arc(PX / 2, PX / 2, 147 * mm, 0, Math.PI * 2); g.stroke(); });
  wtex.anisotropy = 8;
  // la oblea: disco de 300 mm y 0,78 mm con el canto redondeado y la muesca de orientación
  const sh = new THREE.Shape(), r0 = CHP.wr - 0.0003, NP = 720; for (let i = 0; i <= NP; i++) { const a = i / NP * Math.PI * 2, da = Math.abs(((a - 4.4 + Math.PI) % (2 * Math.PI)) - Math.PI);
    const r = r0 - Math.max(0, 0.0011 - da * r0 * 0.75); if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0002, bevelEnabled: true, bevelThickness: 0.00029, bevelSize: 0.0003, bevelSegments: 4, curveSegments: 1 });
  { const uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.3 + 0.5, p.getY(i) / 0.3 + 0.5); }
  CHP.dfU = { dfLp: { value: new THREE.Vector3() }, dfLc: { value: new THREE.Color() }, dfK: { value: 0.35 }, dfD: { value: 430 }, dfD2: { value: 5200 }, dfL2: { value: new THREE.Vector3(0, 0.42, -1).normalize() }, dfO: { value: CHP.O.clone() } };
  const mkTop = (map, o = {}) => { const top = new THREE.MeshPhysicalMaterial({ map, metalness: 1, roughness: 0.045, iridescence: 0.12, iridescenceIOR: 1.45, iridescenceThicknessRange: [260, 520], envMapIntensity: 1, ...o });
  top.onBeforeCompile = sh2 => { Object.assign(sh2.uniforms, CHP.dfU); chpWorldPos(sh2);
    sh2.fragmentShader = sh2.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 dfLp, dfLc, dfL2, dfO; uniform float dfK, dfD, dfD2;\n' + CHP_SPEC)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V = normalize(cameraPosition - vChpW), L = normalize(dfLp - vChpW); vec2 tg = V.xz + L.xz, t2 = V.xz + dfL2.xz;   // difracción: componente tangencial
        vec3 c = vec3(0.), c2 = vec3(0.);
        for (int k = -1; k <= 1; k++) { float f = 1.0 + float(k) * 0.07; c += chpSpec(dfD * f * abs(tg.x)) + chpSpec(dfD * f * abs(tg.y));
          for (int m = 1; m <= 2; m++) { float fm = float(m); c2 += (chpSpec(dfD2 * f * abs(t2.x) / fm) + chpSpec(dfD2 * f * abs(t2.y) / fm)) / fm; } }
        vec2 q = abs(fract((vChpW.xz - dfO.xz) / ${(CHP.pitch).toFixed(5)} + 0.5) - 0.5) * ${(CHP.pitch).toFixed(5)};   // calles entre chips: no difractan
        float r = length(vChpW.xz - dfO.xz), msk = (1.0 - smoothstep(0.1465, 0.1475, r)) * (1.0 - smoothstep(0.0049, 0.00502, max(q.x, q.y)));
        totalEmissiveRadiance += (c * dfLc * 0.5 + c2 * 0.1) * dfK * msk / 3.0; }`); }; return top; }, top = mkTop(wtex); CHP.mkTop = mkTop;
  const edge = new THREE.MeshStandardMaterial({ color: 0x9aa0aa, metalness: 1, roughness: 0.2 });
  const waf = new THREE.Mesh(geo, [top, edge]); waf.rotation.x = -Math.PI / 2; waf.position.y = -(0.0002 + 0.00029); waf.receiveShadow = true; W.add(waf); CHP.waf = waf;   // la cara de arriba, en y = 0
  // los chips vecinos del central, con más detalle (5 × 5 chips en una lámina de 2048 px; el central es un agujero: ahí está el chip de verdad)
  { const NPX = 2048, ext = CHP.pitch * 5, k = NPX / (ext * 1000), look = chpDieLook(1024), nt = canvasTex(NPX, NPX, (g) => { g.fillStyle = '#b4b9c1'; g.fillRect(0, 0, NPX, NPX); g.imageSmoothingQuality = 'high';
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = NPX / 2 + (i * CHP.pitch * 1000 - 5) * k, y = NPX / 2 + (j * CHP.pitch * 1000 - 5) * k; if (i === 0 && j === 0) g.clearRect(x + 1, y + 1, 10 * k - 2, 10 * k - 2); else g.drawImage(look, x, y, 10 * k, 10 * k); } });
    const nm = mkTop(nt, { alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), near = new THREE.Mesh(new THREE.PlaneGeometry(ext, ext), nm); near.rotation.x = -Math.PI / 2; near.position.y = 0.000004; near.receiveShadow = true; W.add(near); CHP.wafNear = nm; }
  waf.onBeforeRender = () => { const k = S.L && S.L.key; if (k) { CHP.dfU.dfLp.value.copy(k.position); CHP.dfU.dfLc.value.copy(k.color).multiplyScalar(Math.min(2, k.intensity / Math.max(0.01, k.position.distanceTo(CHP.O) ** 1.4) * 0.02)); } };
  // la mesa: el portaobleas negro (con un bisel metálico) y la plataforma, más grande y mate
  const chM = new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.5, metalness: 0.35 }), stM = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.62, metalness: 0.25 }), riM = new THREE.MeshStandardMaterial({ color: 0x5b606a, roughness: 0.25, metalness: 1 });
  const ch = cyl(0.153, 0.153, 0.012, chM, 128); ch.position.y = -0.00078 - 0.006; W.add(ch);
  const ri = new THREE.Mesh(new THREE.TorusGeometry(0.153, 0.0012, 8, 160), riM); ri.rotation.x = Math.PI / 2; ri.position.y = -0.0008; W.add(ri);
  const st = cyl(0.34, 0.34, 0.03, stM, 128); st.position.y = -0.0128 - 0.015; W.add(st);
  CHP.wafMats = [top, edge, chM, stM, riM, CHP.wafNear];
  // el haz: un abanico fino de luz violeta que baja hasta la rendija (dos tiras que miran siempre a la cámara, con perfil gaussiano) + la rendija y su resplandor
  const B = new THREE.Group(); G.add(B); CHP.beam = B;
  const bt = canvasTex(64, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / (w - 1) * 2 - 1, v = 1 - y / (h - 1);   // v = 0 abajo
      const a = Math.exp(-u * u * 3.2) * (0.25 + 0.75 * Math.exp(-v * 3.5)) * (1 - chpSs(0.85, 1, v)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  bt.colorSpace = THREE.NoColorSpace;
  CHP.beamM = new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(0x8f6bff), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const NR = 24; CHP.beamQ = [[CHP.beamM, 1], [CHP.beamM.clone(), 0.28]].map(([m, k]) => { const gq = new THREE.BufferGeometry(), uv = [], ix = [];   // tira de 24 filas (sin la deformación de un trapecio de 2 triángulos)
    for (let r = 0; r <= NR; r++) uv.push(0, r / NR, 1, r / NR); for (let r = 0; r < NR; r++) { const a = r * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    gq.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NR + 1) * 6), 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gq.setIndex(ix);
    const q = new THREE.Mesh(gq, m); q.renderOrder = 8; q.frustumCulled = false; q.userData.k = k; B.add(q); return q; });
  CHP.beamQ[1].material.color.set(0xd8c8ff);
  CHP.slitM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd9c8ff).multiplyScalar(5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.slit = new THREE.Mesh(new THREE.BoxGeometry(0.00011, 0.00002, 0.0104), CHP.slitM); CHP.slit.renderOrder = 9; B.add(CHP.slit);
  const gt = canvasTex(128, 16, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  CHP.slitGM = new THREE.MeshBasicMaterial({ map: gt, color: new THREE.Color(0x9a74ff).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.slitG = new THREE.Mesh(new THREE.PlaneGeometry(0.0022, 0.0112), CHP.slitGM); CHP.slitG.rotation.x = -Math.PI / 2; CHP.slitG.renderOrder = 9; B.add(CHP.slitG);
  // el campo que se expone: un cuadrado violeta muy suave sobre todo el chip
  const ft = canvasTex(128, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1), a = (1 - chpSs(0.78, 1, u)) * (1 - chpSs(0.78, 1, v)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  ft.colorSpace = THREE.NoColorSpace;
  CHP.fieldM = new THREE.MeshBasicMaterial({ map: ft, color: new THREE.Color(0x6d4cff), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.field = new THREE.Mesh(new THREE.PlaneGeometry(0.0124, 0.0124), CHP.fieldM); CHP.field.rotation.x = -Math.PI / 2; CHP.field.position.y = 0.000006; CHP.field.renderOrder = 7; G.add(CHP.field);
  return W; }

// ---------------------------------------------------------------- EL CHIP (en el centro de la oblea): silicio + 6 capas + vías + dieléctrico
function chpBuildDie(G) { const D = new THREE.Group(); G.add(D); CHP.D = D; const s = CHP.die, mm = 0.001;
  const baseT = chpTex(chpBaseCanvas());
  const siM = new THREE.MeshStandardMaterial({ color: 0x3a3c44, metalness: 0.55, roughness: 0.42 }), topM = new THREE.MeshStandardMaterial({ map: baseT, metalness: 0.5, roughness: 0.3 }), botM = new THREE.MeshStandardMaterial({ color: 0x4a4d55, metalness: 0.6, roughness: 0.55 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(s, 0.0003, s), [siM, siM, topM, botM, siM, siM]); base.position.y = 0.000005 - 0.00015; base.castShadow = true; base.receiveShadow = true; D.add(base); CHP.base = base;
  const cols = ['#a9705a', '#b27a62', '#b9846a', '#bd8a6d', '#c39475', '#aeb3bb'], via = '#a3a8b0';
  CHP.L = []; const R = [1, 2, 3, 4, 5, 6].map(chpRects);
  for (let i = 0; i < 6; i++) { const [y0, y1] = CHP.LY[i];
    if (i < 3) { const t = chpTex(chpLayerCanvas(R[i], cols[i], via));
      const m = chpLayerMat({ map: t, metalness: 1, roughness: 0.3, alphaTest: 0.12, alphaToCoverage: true, side: THREE.DoubleSide });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), m); p.rotation.x = -Math.PI / 2; p.position.y = y1; D.add(p); CHP.L.push({ obj: p, mats: [m] }); continue; }
    const m = chpLayerMat({ color: cols[i], metalness: 1, roughness: i === 5 ? 0.32 : 0.26 }), vm = chpLayerMat({ color: via, metalness: 1, roughness: 0.3 });
    vm.clippingPlanes = m.clippingPlanes; vm.userData.U = m.userData.U; vm.onBeforeCompile = m.onBeforeCompile;
    const boxes = R[i].map(([x0, z0, x1, z1]) => [x0 * mm, y0, z0 * mm, x1 * mm, y1, z1 * mm]);
    const grp = new THREE.Group(); D.add(grp); grp.add(new THREE.Mesh(chpBoxes(boxes), m));
    // vías hacia la capa de abajo: en los cruces con las pistas de debajo (las de la capa 4 bajan a la lámina 3)
    const vias = [], yb = CHP.LY[i - 1][1], rnd = rng(700 + i);
    if (i === 3) { for (const b of R[i]) if (rnd() < 0.5) { const w = b[2] - b[0], zc = b[1] + rnd() * (b[3] - b[1] - w); vias.push([b[0] * mm + w * 0.15 * mm, yb, zc * mm, b[2] * mm - w * 0.15 * mm, y0, (zc + w * 0.7) * mm]); } }
    else { const lo = R[i - 1].filter(r => r[4] === 0);   // en los cruces de cada pista con las de la capa de debajo
      for (const b of R[i]) { if (b[4] !== 0) continue; for (const r of lo) { const ix0 = Math.max(b[0], r[0]), ix1 = Math.min(b[2], r[2]), iz0 = Math.max(b[1], r[1]), iz1 = Math.min(b[3], r[3]);
          if (ix1 - ix0 > 0.02 && iz1 - iz0 > 0.02 && rnd() < (i === 5 ? 0.55 : 0.22)) { const ex = (ix1 - ix0) * 0.12, ez = (iz1 - iz0) * 0.12; vias.push([(ix0 + ex) * mm, yb, (iz0 + ez) * mm, (ix1 - ex) * mm, y0, (iz1 - ez) * mm]); } } } }
    if (vias.length) grp.add(new THREE.Mesh(chpBoxes(vias), vm));
    CHP.L.push({ obj: grp, mats: [m, vm] }); }
  // el dieléctrico que crece capa a capa (vidrio: solo reflejos, con un velo azulado muy leve) y la pasivación del chip terminado
  CHP.diel = new THREE.Mesh(new THREE.BoxGeometry(s, 1, s), chpGlass({ envMapIntensity: 1.1, iridescence: 0.6 })); CHP.diel.renderOrder = 4; D.add(CHP.diel);
  CHP.dielT = new THREE.Mesh(new THREE.BoxGeometry(s, 1, s), new THREE.MeshStandardMaterial({ color: 0x1d2436, transparent: true, opacity: 0.12, roughness: 0.3, metalness: 0.3, depthWrite: false })); CHP.dielT.renderOrder = 3; D.add(CHP.dielT);
  CHP.topM = CHP.mkTop(chpTex(chpDieLook(1024)), { transparent: true, opacity: 0, depthWrite: false, iridescence: 0.75, iridescenceThicknessRange: [300, 780], clearcoat: 1, clearcoatRoughness: 0.05, roughness: 0.2, metalness: 0.55 });
  CHP.topM.userData.envK = 1.7; CHP.top = new THREE.Mesh(new THREE.PlaneGeometry(s, s), CHP.topM); CHP.top.rotation.x = -Math.PI / 2; CHP.top.position.y = CHP.LY[5][1] + 0.000012; CHP.top.renderOrder = 5; D.add(CHP.top);
  return D; }

// ---------------------------------------------------------------- LA CIUDAD DE TRANSISTORES (maqueta: 1 unidad = 1 m de mundo; y = 0 en la superficie del silicio)
function chpBuildCity(parent) { const C = new THREE.Group(); C.position.copy(CHP.CO); parent.add(C); CHP.C = C;
  const R = rng(2024), X0 = -0.42, X1 = 0.42, Z0 = -1.35, Z1 = 0.6, TZ = [-0.66, -0.42, -0.16, 0.1], GP = 0.018;   // TZ: dónde empieza (z) cada nivel de cobre: terrazas
  const std = (c, met, rou, o = {}) => chpHaze(new THREE.MeshStandardMaterial({ color: c, metalness: met, roughness: rou, ...o }));
  const M = { si: std(0x262b35, 0.5, 0.36), fin: std(0x9aa6b8, 0.5, 0.25), gate: std(0xc49a4e, 1, 0.3), spc: chpHaze(new THREE.MeshPhysicalMaterial({ color: 0x6f7889, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2 })),
    sdn: std(0x5d7f99, 0.4, 0.3), sdp: std(0xa77f8a, 0.4, 0.3), w: std(0xb4bac4, 1, 0.26), cu: std(0xffffff, 1, 0.26),
    sti: chpHaze(new THREE.MeshPhysicalMaterial({ color: 0x0e1422, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.1 })) }; M.sti.userData.envK = 0.45; M.si.userData.envK = 0.6;
  const beam = chpBeamGeo(0.22, 2), beamF = chpBeamGeo(0.4, 3), box = new THREE.BoxGeometry(1, 1, 1);
  const sdG = chpFacetGeo([[-0.5, 0], [0.5, 0], [0.56, 0.4], [0.3, 0.92], [-0.3, 0.92], [-0.56, 0.4]]);
  const I = {}, put = (key, geo, mat, x, y, z, sx, sy, sz, ry = 0, col = null) => { (I[key] ||= { geo, mat, L: [] }).L.push([x, y, z, sx, sy, sz, ry, col]); };
  const cuCol = [0xbf8060, 0xc48866, 0xc9906c, 0xcd9873].map(h => new THREE.Color(h));
  // sustrato y aislamiento (óxido entre aletas), que siguen hasta perderse en la calima
  const sub = new THREE.Mesh(new THREE.BoxGeometry(4, 0.06, 5), M.si); sub.position.set(0, -0.03, -0.6); sub.receiveShadow = true; C.add(sub);
  const sti = new THREE.Mesh(new THREE.BoxGeometry(4, 0.005, 5), M.sti); sti.position.set(0, 0.0025, -0.6); sti.receiveShadow = true; C.add(sti);
  // aletas (en grupos de 3; un grupo n y uno p forman una fila de celdas), puertas que las cruzan, espaciadores, epitaxias y contactos
  const nb = Math.floor((X1 - X0) / 0.05), xb = b => X0 + 0.025 + b * 0.05, rows = Math.floor((Z1 - Z0) / GP);
  const finAt = []; for (let b = 0; b < nb; b++) { const segs = []; let z = Z0; while (z < Z1) { const len = GP * (5 + Math.floor(R() * 8)), z1 = Math.min(Z1, z + len); segs.push([z + GP * 0.5, z1 - GP * 0.5]); z = z1; }
    finAt.push(segs); for (const [za, zb] of segs) for (let k = 0; k < 3; k++) put('fin', beamF, M.fin, xb(b) + (k - 1) * 0.0095, 0.008, (za + zb) / 2, 0.0036, 0.016, zb - za); }
  const finOn = (b, z) => finAt[b].some(([a, c]) => z > a && z < c);
  for (let k = 0; k < rows; k++) { const zg = Z0 + (k + 0.5) * GP;
    for (let b = 0; b + 1 < nb; b += 2) { const xa = xb(b) - 0.0165, xc = xb(b + 1) + 0.0165, xm = (xa + xc) / 2, L = xc - xa;
      put('gate', beam, M.gate, xm, 0.012, zg, 0.006, 0.014, L, Math.PI / 2);                                          // puerta: abraza las aletas (de 5 a 19 mm)
      put('spc', beam, M.spc, xm, 0.0102, zg - 0.0035, 0.001, 0.0104, L + 0.0008, Math.PI / 2); put('spc', beam, M.spc, xm, 0.0102, zg + 0.0035, 0.001, 0.0104, L + 0.0008, Math.PI / 2);   // espaciadores: algo más bajos que la puerta
      if (R() < 0.12) { const yt = zg > TZ[0] ? 0.0365 : 0.026; put('wc', box, M.w, (xb(b) + xb(b + 1)) / 2, (0.019 + yt) / 2, zg, 0.004, yt - 0.019, 0.004); } }
    if (k + 1 < rows) { const zm = zg + GP / 2; for (let b = 0; b < nb; b++) { if (!finOn(b, zm)) continue;
        if (R() < 0.3 && zm < TZ[0]) continue;                                                                          // aquí y allá, la aleta desnuda entre puertas
        for (let k = 0; k < 3; k++) put(b % 2 ? 'sdp' : 'sdn', sdG, b % 2 ? M.sdp : M.sdn, xb(b) + (k - 1) * 0.0095, 0.005, zm, 0.0072, 0.0128, GP - 0.006 - 0.0038);   // epitaxia: un diamante en cada aleta
        if (R() < (zm > TZ[0] ? 0.45 : 0.15)) { const yt = zm > TZ[0] ? 0.0365 : 0.024; put('wt', beam, M.w, xb(b), (0.016 + yt) / 2, zm, 0.0034, yt - 0.016, 0.022, Math.PI / 2); } } } }
  // cobre: M1 (a lo largo de z), M2 (x), M3 (z), M4 (x), cada nivel más grueso y más espaciado; vías en los cruces
  const lev = [{ d: 'z', p: 0.012, w: 0.0056, y0: 0.0365, y1: 0.0445, z0: TZ[0], l: [0.03, 0.2], g: [0.008, 0.03] }, { d: 'x', p: 0.014, w: 0.0062, y0: 0.0505, y1: 0.0595, z0: TZ[1], l: [0.04, 0.28], g: [0.01, 0.04] },
    { d: 'z', p: 0.022, w: 0.0092, y0: 0.0665, y1: 0.0785, z0: TZ[2], l: [0.06, 0.3], g: [0.012, 0.05] }, { d: 'x', p: 0.036, w: 0.0165, y0: 0.0855, y1: 0.1015, z0: TZ[3], l: [0.1, 0.45], g: [0.015, 0.05] }];
  const segsOf = lev.map((L, li) => { const out = []; if (L.d === 'z') { for (let x = X0 + L.p / 2; x < X1; x += L.p) { let z = L.z0 + R() * L.g[1]; while (z < Z1) { const z1 = Math.min(Z1, z + L.l[0] + R() * R() * (L.l[1] - L.l[0]) * 1.6); if (z1 - z > 0.01 && R() > 0.06) out.push([x, z, z1]); z = z1 + L.g[0] + R() * (L.g[1] - L.g[0]); } } }
    else { for (let z = L.z0 + L.p / 2; z < Z1; z += L.p) { let x = X0 + R() * L.g[1]; while (x < X1) { const x1 = Math.min(X1, x + L.l[0] + R() * R() * (L.l[1] - L.l[0]) * 1.6); if (x1 - x > 0.01 && R() > 0.06) out.push([z, x, x1]); x = x1 + L.g[0] + R() * (L.g[1] - L.g[0]); } } }
    for (const s of out) { const c = cuCol[li].clone().multiplyScalar(0.8 + R() * 0.3), wide = Math.round(((L.d === 'z' ? s[0] - X0 : s[0] - L.z0) / L.p)) % 7 === 3, w = L.w * (wide ? 1.7 : 1);   // cada 7 pistas, un raíl ancho
      if (L.d === 'z') put('cu' + li, beam, M.cu, s[0], (L.y0 + L.y1) / 2, (s[1] + s[2]) / 2, w, L.y1 - L.y0, s[2] - s[1], 0, c);
      else put('cu' + li, beam, M.cu, (s[1] + s[2]) / 2, (L.y0 + L.y1) / 2, s[0], w, L.y1 - L.y0, s[2] - s[1], Math.PI / 2, c); }
    return out; });
  for (let li = 0; li + 1 < lev.length; li++) { const A = segsOf[li], B = segsOf[li + 1], La = lev[li], Lb = lev[li + 1];
    const zs = La.d === 'z' ? A : B, xs = La.d === 'z' ? B : A;   // zs: tramos a lo largo de z [x, z0, z1]; xs: a lo largo de x [z, x0, x1]
    for (const a of zs) for (const b of xs) { if (b[0] <= a[1] || b[0] >= a[2] || a[0] <= b[1] || a[0] >= b[2]) continue; if (R() > 0.16) continue;
      const vw = Math.min(La.w, Lb.w) * 0.9; put('via', box, M.cu, a[0], (La.y1 + Lb.y0) / 2, b[0], vw, Lb.y0 - La.y1 + 0.001, vw, 0, cuCol[li + 1]); } }
  // el dieléctrico entre niveles: una lámina oscura y translúcida bajo cada nivel de cobre (lo de debajo se ve, más apagado), cortada en cada terraza
  [[0.034, 0.22], [0.0475, 0.34], [0.0628, 0.38], [0.0818, 0.4]].forEach(([y, op], k) => { const m = chpHaze(new THREE.MeshStandardMaterial({ color: 0x020308, transparent: true, opacity: op, roughness: 0.7, metalness: 0, depthWrite: false }));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + 0.04, Z1 - TZ[k]), m); f.rotation.x = -Math.PI / 2; f.position.set((X0 + X1) / 2, y, (TZ[k] + Z1) / 2); f.renderOrder = 2 + k; C.add(f); });
  // señales: destellos cian que corren por algunas pistas de M1 y M2 cerca del camino de la cámara (la corriente; s.pulse)
  { const cand = []; segsOf[0].forEach(q => { if (Math.abs(q[0]) < 0.2 && q[2] - q[1] > 0.06 && q[1] > -0.7) cand.push({ d: 'z', c: q[0], a: q[1], b: q[2], y: (lev[0].y0 + lev[0].y1) / 2 + 0.0045, w: lev[0].w }); });
    segsOf[1].forEach(q => { if (q[0] > -0.42 && q[0] < 0.25 && q[2] - q[1] > 0.06 && Math.abs((q[1] + q[2]) / 2) < 0.25) cand.push({ d: 'x', c: q[0], a: q[1], b: q[2], y: (lev[1].y0 + lev[1].y1) / 2 + 0.0047, w: lev[1].w }); });
    const RP = rng(77), NPU = 56; CHP.pulses = []; for (let i = 0; i < NPU && cand.length; i++) { const q = cand[Math.floor(RP() * cand.length)]; CHP.pulses.push({ ...q, ph: RP(), sp: (0.25 + RP() * 0.35) / (q.b - q.a), dir: RP() < 0.5 ? 1 : -1 }); }
    CHP.pulseM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x35c8ff).multiplyScalar(1.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    CHP.pulse = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 12, 8), CHP.pulseM, CHP.pulses.length); CHP.pulse.frustumCulled = false; CHP.pulse.renderOrder = 9; C.add(CHP.pulse); }
  // crea las instancias
  const _m = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _p2 = new THREE.Vector3(), _s2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  CHP.cityN = 0;
  for (const k in I) { const { geo, mat, L } = I[k], im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([x, y, z, sx, sy, sz, ry, col], i) => { _q2.setFromAxisAngle(up, ry); _m.compose(_p2.set(x, y, z), _q2, _s2.set(sx, sy, sz)); im.setMatrixAt(i, _m); if (col) im.setColorAt(i, col); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; C.add(im); CHP.cityN += L.length; }
  return C; }

// ---------------------------------------------------------------- LA YEMA DEL DEDO (mm; la punta hacia −z, el dorso hacia +y; la uña con su centro en x = z = 0)
// UNA sola superficie (campo de distancias → «marching cubes»): falange distal con la yema llena, la punta redonda, el nudillo de la última articulación y parte
// de la falange media. La uña (lámina aparte, abombada) asoma entre los pliegues de piel: los laterales y el de la cutícula montan sobre sus bordes.
const CHP_FG = { zs: -3.2, Lt: 8.3 };
// abertura de la uña (mm): mitad de anchura W(z) (algo más estrecha en la raíz) y raíz en arco zP(x) (la cutícula); el lecho acaba en z ≈ −5 (hiponiquio)
const chpNW = z => 6.7 - 0.45 * chpSs(-2, 6.5, z), chpNP = x => 6.9 - 2.3 * (x / 6.7) ** 2;
function chpFingerSD(x, y, z, base) { const F = CHP_FG, kn = Math.exp(-(((z - 15.5) / 3.6) ** 2)), u = clamp((z - 13) / 12);
  const a = 7.8 + 0.5 * u + 0.3 * kn, bd = 5.95 + 0.35 * u + 0.35 * kn, bp = 6.35 + 0.5 * u;
  let yc = -5.95, s = 1;
  if (z < F.zs) { const q = (F.zs - z) / F.Lt; if (q >= 1) return (q - 1) * F.Lt + 0.02; s = Math.sqrt(1 - q * q); yc -= 2.0 * q * q; }
  const up = y > yc, b = up ? bd : bp, p = up ? 2.6 : 2.15, dx = Math.abs(x) / (a * s), dy = Math.abs(y - yc) / (b * s);
  let d = (Math.pow(Math.pow(dx, p) + Math.pow(dy, p), 1 / p) - 1) * Math.min(a, b) * Math.max(s, 0.35);
  { const ex = x / 6.0, ey = (y + 9.7) / 3.3, ez = (z + 4.8) / 6.2; d = chpSmin(d, (Math.sqrt(ex * ex + ey * ey + ez * ez) - 1) * 3.3, 2.2); }   // la yema, más llena por abajo y delante
  d = Math.max(d, z - 47);
  if (base) return d;
  // los pliegues de piel alrededor de la uña (a los lados y, más alto, el de la raíz) montan sobre sus bordes
  const D = chpSs(yc + 0.35 * bd, yc + 0.75 * bd, y);
  if (D > 0) { const eL = Math.abs(x) - chpNW(z), eP = z - chpNP(x), e = Math.max(eL, eP), w = chpSs(-0.4, 0.4, eP - eL);
    const h = lerp(0.5 * chpSs(-6.5, -2.5, z), 0.6, w), c = lerp(0.2, 0.1, w), si = lerp(0.28, 0.3, w), so = lerp(0.8, 1.3, w);
    d -= h * Math.exp(-(((e - c) / (e > c ? so : si)) ** 2)) * D; }
  return d; }
// marching cubes (tablas de three) con vértices compartidos → malla indexada (de «dedos», 13_skin.js)
const CHP_MCE = [[0, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 0], [0, 0, 1, 1], [0, 0, 0, 2], [1, 0, 0, 2], [1, 1, 0, 2], [0, 1, 0, 2]];
function chpMarch(f, x0, y0, z0, x1, y1, z1, h) { const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, F = new Float32Array(nx * ny * nz); let q = 0;
  for (let k = 0; k < nz; k++) { const z = z0 + k * h; for (let j = 0; j < ny; j++) { const y = y0 + j * h; for (let i = 0; i < nx; i++, q++) F[q] = -f(x0 + i * h, y, z); } }
  const id = (i, j, k) => i + nx * (j + ny * k), vmap = new Map(), P = [], I = [];
  const vert = (i, j, k, ax) => { const key = id(i, j, k) * 3 + ax; let v = vmap.get(key); if (v !== undefined) return v;
    const a = F[id(i, j, k)], b = F[ax === 0 ? id(i + 1, j, k) : ax === 1 ? id(i, j + 1, k) : id(i, j, k + 1)], t = a === b ? 0.5 : a / (a - b);
    v = P.length / 3; P.push(x0 + (i + (ax === 0 ? t : 0)) * h, y0 + (j + (ax === 1 ? t : 0)) * h, z0 + (k + (ax === 2 ? t : 0)) * h); vmap.set(key, v); return v; };
  const CC = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let ci = 0; for (let c = 0; c < 8; c++) if (F[id(i + CC[c][0], j + CC[c][1], k + CC[c][2])] < 0) ci |= 1 << c;
    if (ci === 0 || ci === 255) continue; const o = ci << 4;
    for (let e = 0; triTable[o + e] !== -1; e += 3) for (let m = 0; m < 3; m++) { const E = CHP_MCE[triTable[o + e + m]]; I.push(vert(i + E[0], j + E[1], k + E[2], E[3])); } }
  return { P, I }; }
// altura del dorso (sin el lecho de la uña) en (x, z): bisección del campo
function chpDorsal(x, z) { let lo = -6, hi = 2; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (chpFingerSD(x, m, z, true) < 0) lo = m; else hi = m; } return (lo + hi) / 2; }
// piel: textura de detalle (poros, manchitas), mapa de relieve (poros, líneas finas, arrugas del nudillo, huellas de la yema) — uv cilíndricas
function chpSkinTex() { const Wt = 1024, Ht = 1024, R = rng(31);
  const det = canvasTex(Wt, Ht, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const N = noise2(R, 128, 128, 5), im = g.getImageData(0, 0, w, h);
    const N2 = noise2(rng(32), 128, 128, 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = N[((y >> 3) % 128) * 128 + ((x >> 3) % 128)], n2 = N2[((y >> 1) % 128) * 128 + ((x >> 1) % 128)], i = (y * w + x) * 4, k = 0.88 + n * 0.2 + (n2 - 0.5) * 0.06, rd = Math.max(0, n - 0.55) * 0.25;
      im.data[i] = 255 * Math.min(1, k * (1.0 + rd * 0.2)); im.data[i + 1] = 255 * Math.min(1, k * (0.975 - rd)); im.data[i + 2] = 255 * Math.min(1, k * (0.97 - rd * 0.8)); }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${120 + R() * 40 | 0},${60 + R() * 30 | 0},${50 + R() * 20 | 0},${0.05 + R() * 0.08})`; const r = 0.5 + R() * 1.1; g.beginPath(); g.arc(R() * w, R() * h, r, 0, 7); g.fill(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(200,70,60,${0.04 + R() * 0.05})`; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * 3, 0, 7); g.fill(); } });
  det.wrapS = det.wrapT = THREE.RepeatWrapping;
  const hc = document.createElement('canvas'); hc.width = Wt; hc.height = Ht; const g = hc.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, Wt, Ht);
  const V = z => (1 - (z + 14) / 64) * Ht, U = u => u * Wt;                                                          // uv → lienzo
  for (let i = 0; i < 46000; i++) { g.strokeStyle = `rgba(${R() < 0.6 ? '105,105,105' : '150,150,150'},${0.05 + R() * 0.06})`; g.lineWidth = 0.6 + R() * 0.5; let x = R() * Wt, y = R() * Ht, a = (R() < 0.5 ? 0.6 : -0.6) + (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.7;
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { a += (R() - 0.5) * 0.8; x += Math.cos(a) * (0.8 + R() * 1.4); y += Math.sin(a) * (0.8 + R() * 1.4); g.lineTo(x, y); } g.stroke(); }   // microrrelieve en rombos
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(40,40,40,${0.25 + R() * 0.35})`; g.beginPath(); g.arc(R() * Wt, R() * Ht, 0.5 + R() * 0.9, 0, 7); g.fill(); }   // poros
  // arrugas del dorso sobre la última articulación (z ≈ 11–17 mm), solo por arriba (u ≈ 0,3–0,7)
  for (let k = 0; k < 9; k++) { const z = 11.0 + k * 0.7 + (R() - 0.5) * 0.4, y = V(z), u0 = 0.3 + R() * 0.08, u1 = 0.62 + R() * 0.08, ph = R() * 9, am = 1 + R() * 2.5, cu = (R() - 0.5) * 80;
    for (const [c, lw, dy] of [['rgba(45,45,45,0.4)', 1.4 + R() * 1.2, 0], ['rgba(185,185,185,0.25)', 1.2, 2.2]]) { g.strokeStyle = c; g.lineWidth = lw;
      g.beginPath(); for (let u = u0; u <= u1; u += 0.006) { const x = U(u), yy = y + dy + Math.sin(u * 31 + ph) * am + Math.sin(u * 87 + ph * 2) * 0.7 + (u - 0.5) ** 2 * cu; if (u === u0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke(); } }   // arrugas del nudillo, irregulares
  // huellas: crestas en arcos alrededor del centro de la yema (cara de abajo: u ≈ 1 ≡ 0)
  for (const cu of [0, 1]) { const cx = U(cu), cy = V(-4.6); for (let k = 2; k < 46; k++) { g.strokeStyle = 'rgba(40,40,40,0.4)'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(cx + Math.sin(k) * 2, cy, k * 9.6, k * 6.9, 0.15, 0, Math.PI * 2); g.stroke(); } }
  const nrm = normalFrom(hc, 2.0); return { det, nrm }; }
// la uña: textura (lecho rosado, lúnula, banda distal y borde libre blanco; estrías a lo largo) y su relieve
function chpNailTex() { const Wt = 512, Ht = 1024, R = rng(41);
  const map = canvasTex(Wt, Ht, (g, w, h) => { const Y = v => (1 - v) * h;
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#bf7f7c'); gr.addColorStop(0.15, '#d4948e'); gr.addColorStop(0.5, '#dc9d95'); gr.addColorStop(0.85, '#d4948e'); gr.addColorStop(1, '#bf7f7c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const lu = g.createRadialGradient(w / 2, Y(0.02), 0, w / 2, Y(0.02), w * 0.42); lu.addColorStop(0, 'rgba(238,214,208,0.9)'); lu.addColorStop(0.72, 'rgba(238,214,208,0.75)'); lu.addColorStop(1, 'rgba(238,214,208,0)');
    g.save(); g.scale(1, 0.55); g.fillStyle = lu; g.beginPath(); g.arc(w / 2, Y(0.02) / 0.55, w * 0.42, 0, Math.PI * 2); g.fill(); g.restore();          // lúnula
    g.fillStyle = 'rgba(205,120,115,0.5)'; g.fillRect(0, Y(0.885), w, h * 0.014);                                                                          // banda onicodérmica
    const fe = g.createLinearGradient(0, Y(0.875), 0, Y(1)); fe.addColorStop(0, '#efe4da'); fe.addColorStop(0.5, '#f6efe6'); fe.addColorStop(1, '#ece3d8'); g.fillStyle = fe; g.fillRect(0, 0, w, Y(0.875));   // borde libre
    for (let i = 0; i < 90; i++) { const x = R() * w; g.fillStyle = `rgba(${R() < 0.5 ? '255,240,235' : '170,100,95'},${0.04 + R() * 0.06})`; g.fillRect(x, 0, 1 + R() * 3, h); } });
  const hc = document.createElement('canvas'); hc.width = Wt; hc.height = Ht; const g = hc.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, Wt, Ht);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '100,100,100' : '160,160,160'},${0.25 + R() * 0.3})`; g.fillRect(R() * Wt, 0, 1.5 + R() * 4, Ht); }
  return { map, nrm: normalFrom(hc, 1.5) }; }
// piel que deja pasar la luz (truco de dispersión bajo la superficie): la luz «envuelve» más el rojo y los bordes finos se encienden a contraluz
function chpSkinSSS(m, k = 1) { const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment
      .replace('vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance = dotNL * directLight.color;
        float nlw = dot( geometryNormal, directLight.direction );
        vec3 sw = clamp( ( vec3( nlw ) + vec3( 0.24, 0.1, 0.07 ) ) / vec3( 1.24, 1.1, 1.07 ), 0.0, 1.0 );
        vec3 irrD = sw * sw * directLight.color;
        float bt = pow( saturate( dot( geometryViewDir, -normalize( directLight.direction + geometryNormal * 0.4 ) ) ), 3.0 ) * ${k.toFixed(3)};
        reflectedLight.directDiffuse += bt * 0.14 * dot( directLight.color, vec3( 0.3333 ) ) * vec3( 1.0, 0.42, 0.34 ) * material.diffuseColor;`)
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += irrD * BRDF_Lambert( material.diffuseColor );')); };
  const k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => k0 + '|chpSSS' + k; return m; }
function chpBuildFinger(G) { const F = new THREE.Group(), FI = new THREE.Group(); G.add(F); F.add(FI); CHP.finger = F; F.visible = false;
  FI.scale.setScalar(0.001);                                                                                       // la yema se modela en mm
  // la piel: una sola superficie
  const { P, I } = chpMarch((x, y, z) => chpFingerSD(x, y, z, false), -9.6, -15.2, -12.2, 9.6, 1.6, 47.5, 0.24);
  const n = P.length / 3, N = new Float32Array(n * 3), COL = new Float32Array(n * 3), UV = new Float32Array(n * 2), e = 0.035, sd = (x, y, z) => chpFingerSD(x, y, z, false);
  const base = new THREE.Color('#c39d92'), red = new THREE.Color('#bc7e77'), pale = new THREE.Color('#cda9a0'), cut = new THREE.Color('#e2cdc6'), dark = new THREE.Color('#ad8374'), cc = new THREE.Color(), RN = rng(77), NZ = noise2(RN, 64, 64, 4);
  for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const gx = sd(x + e, y, z) - sd(x - e, y, z), gy = sd(x, y + e, z) - sd(x, y - e, z), gz = sd(x, y, z + e) - sd(x, y, z - e), gl = Math.hypot(gx, gy, gz) || 1;
    N[v * 3] = gx / gl; N[v * 3 + 1] = gy / gl; N[v * 3 + 2] = gz / gl;
    const ang = Math.atan2(x, y + 5.95); UV[v * 2] = ang / (2 * Math.PI) + 0.5; UV[v * 2 + 1] = (z + 14) / 64;
    const dors = chpSs(-4, 0.5, y), palm = 1 - chpSs(-9, -5, y), tip = chpSs(0, -9, z), eL = Math.abs(x) - chpNW(z), eP = z - chpNP(x), en = Math.max(eL, eP);
    cc.copy(base).lerp(pale, 0.3 * chpSs(5, 7.5, Math.abs(x)) * (1 - palm));
    cc.lerp(red, clamp(0.4 * tip * (0.5 + 0.5 * palm) + 0.22 * palm * chpSs(6, -4, z) + 0.35 * dors * Math.exp(-(((en - 0.9) / 0.9) ** 2)) * chpSs(-6.5, -3, z)));   // yema y piel alrededor de la uña, más rojas
    cc.lerp(dark, 0.2 * dors * Math.exp(-(((z - 14.3) / 2.4) ** 2)));                                              // el nudillo, algo más oscuro
    cc.lerp(cut, 0.6 * dors * Math.exp(-(((eP - 0.05) / 0.12) ** 2)) * chpSs(-0.5, 0.2, eP - eL));                // la cutícula, clara y fina
    cc.multiplyScalar(1 - 0.28 * dors * Math.exp(-((en / 0.12) ** 2)) * chpSs(-6.5, -3, z));                       // el surco donde la piel toca la uña
    const nn = NZ[(((z + 14) * 1.6 | 0) & 63) * 64 + ((x * 3 + 64) & 63)]; cc.multiplyScalar(0.91 + nn * 0.18); cc.lerp(red, 0.18 * dors * Math.exp(-(((z - 14) / 3.5) ** 2)));
    COL[v * 3] = cc.r; COL[v * 3 + 1] = cc.g; COL[v * 3 + 2] = cc.b; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(COL, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  const tx = chpSkinTex();
  CHP.skinM = chpSkinSSS(new THREE.MeshPhysicalMaterial({ vertexColors: true, map: tx.det, normalMap: tx.nrm, normalScale: new THREE.Vector2(0.34, 0.34), roughness: 0.46, sheen: 0.16, sheenColor: new THREE.Color(0xffd0c0),
    sheenRoughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.3, clearcoatNormalMap: tx.nrm, clearcoatNormalScale: new THREE.Vector2(0.6, 0.6), specularIntensity: 0.5, emissive: 0x100605, emissiveIntensity: 0.1 }));   // brillo graso de la piel, roto por el microrrelieve
  CHP.skinM.userData.envK = 0.4;
  const skin = new THREE.Mesh(geo, CHP.skinM); skin.castShadow = true; skin.receiveShadow = true; FI.add(skin);
  // la uña: lámina curva de 0,5 mm que sigue el dorso, metida bajo los pliegues por los lados y por la raíz; el borde libre sigue recto más allá de la yema
  const nu = 44, nv = 72, zR = u => chpNP(u * 7) + 0.7, zE = u => -6.55 + 1.0 * u * u, zF = -4.6;
  const top = [], bot = [], uvs = [], crown = (u, x, z) => 0.5 + 0.15 * (1 - u * u) - 0.6 * chpSs(0.88, 1, Math.abs(u)) - 0.6 * chpSs(chpNP(x) - 0.1, chpNP(x) + 0.4, z);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, z = lerp(zR(u), zE(u), v), x = u * (chpNW(Math.max(z, -5)) + 0.35) * (z < -5 ? lerp(1, 0.96, chpSs(-5, -6.6, z)) : 1);
    let y; if (z >= zF) y = chpDorsal(x, z) + crown(u, x, z); else { const y0 = chpDorsal(x, zF) + crown(u, x, zF), y1 = chpDorsal(x, zF + 0.5) + crown(u, x, zF + 0.5); y = y0 + (y0 - y1) / 0.5 * (zF - z) * 0.85; }   // el borde libre sigue recto
    top.push(x, y, z); bot.push(x, y - 0.5, z); uvs.push((u + 1) / 2, v); }
  const ng = new THREE.BufferGeometry(), NV = (nu + 1) * (nv + 1), pos = new Float32Array(NV * 6), uv2 = new Float32Array(NV * 4); pos.set(top, 0); pos.set(bot, NV * 3); uv2.set(uvs, 0); uv2.set(uvs, NV * 2);
  const idx = [], id = (i, j) => j * (nu + 1) + i;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1); idx.push(a, b, c, a, c, d, NV + a, NV + c, NV + b, NV + a, NV + d, NV + c); }
  const rim = (list) => { for (let k = 0; k + 1 < list.length; k++) { const a = list[k], b = list[k + 1]; idx.push(a, b, NV + b, a, NV + b, NV + a); } };
  { const L1 = [], L2 = [], L3 = [], L4 = []; for (let i = 0; i <= nu; i++) { L1.push(id(i, nv)); L3.push(id(nu - i, 0)); } for (let j = 0; j <= nv; j++) { L2.push(id(0, j)); L4.push(id(nu, nv - j)); } rim(L1); rim(L2); rim(L3); rim(L4); }
  ng.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ng.setAttribute('uv', new THREE.BufferAttribute(uv2, 2)); ng.setIndex(idx); ng.computeVertexNormals();
  const nt = chpNailTex();
  CHP.nailM = new THREE.MeshPhysicalMaterial({ map: nt.map, normalMap: nt.nrm, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, specularIntensity: 0.6, emissive: 0x2a0c0a, emissiveIntensity: 0.15 });
  CHP.nailM.userData.envK = 0.9;
  const nail = new THREE.Mesh(ng, CHP.nailM); nail.castShadow = true; nail.receiveShadow = true; FI.add(nail); CHP.nail = nail;
  // colocación: la uña bajo el chip (el centro de la uña toca la cara de abajo del chip)
  CHP.nailTop = chpDorsal(0, 0) + 0.65; FI.position.y = -0.000296 - CHP.nailTop * 0.001;
  F.rotation.y = Math.PI / 2;                                                                                       // la punta hacia −x
  CHP.fingerMats = [CHP.skinM, CHP.nailM];
  return F; }

// ---------------------------------------------------------------- montaje
function buildChip(parent) { const G = new THREE.Group(); G.position.copy(CHP.O); parent.add(G); CHP.G = G;
  CHP.env = chpEnv();
  chpBuildWafer(G); chpBuildDie(G); chpBuildFinger(G);
  // el velo: todo lo de la oblea, el chip y el dedo puede fundirse con el fondo (al picar hacia la ciudad o al volver de ella)
  { const seen = new Set(); CHP.veilAdd = []; G.traverse(o => { for (const m of [].concat(o.material || [])) { if (seen.has(m)) continue; seen.add(m);
      if (m.isMeshStandardMaterial) chpHaze(m, m.blending === THREE.AdditiveBlending, CHP_VL); else if (m.isMeshBasicMaterial) CHP.veilAdd.push(m); } }); }
  useEnv(G, CHP.env, 1);
  chpBuildCity(parent); useEnv(CHP.C, CHP.env, 0.9);
  return G; }
// estado: beam 0–1 (el haz, la rendija y el campo expuesto) · layers 0–6 (capas dibujadas: la capa i la barre la rendija mientras layers va de i a i+1;
// las pares de izquierda a derecha, las impares de vuelta) · city 0–1 (la ciudad sale del color del fondo; con 1 se oculta la oblea) · finger 0–1 (la oblea
// se desvanece, 0–0,6, y aparece la yema con el chip encima, 0,25–0,85; el chip se cubre de su pasivación gris plata) · pulse 0–1 (señales por el cobre,
// 1 por defecto) · wafer (opcional: fuerza la oblea visible/oculta) · on · en el laboratorio: dieOff (sin el chip, para ver la uña), dieTop (pasivación)
const _chpM = new THREE.Matrix4(), _chpQ = new THREE.Quaternion(), _chpP = new THREE.Vector3(), _chpS = new THREE.Vector3(), _chpY = new THREE.Vector3(0, 1, 0);
function chipAt(t, s) { s = s || {}; const bm = clamp(s.beam ?? 0), ly = clamp(s.layers ?? 0, 0, 6), ct = clamp(s.city ?? 0), fg = clamp(s.finger ?? 0), on = s.on !== false;
  // velo automático: si la cámara baja a menos de ≈ 3 cm del plano de la oblea, todo se funde con el fondo (antes de que el plano cercano de la cámara,
  // a 2 cm, corte el chip); por debajo de la oblea, no se dibuja. s.veil lo fuerza (0–1); s.autoVeil = false lo apaga
  const hc = cam.position.y - CHP.O.y, veil = Math.max(s.autoVeil === false ? 0 : 1 - chpSs(CHP.vh[0], CHP.vh[1], hc), clamp(s.veil ?? 0)); CHP_VL.hzFade.value = veil;
  const wv = s.wafer ?? (ct < 0.999 ? 1 : 0); CHP.G.visible = on && wv > 0.001 && veil < 0.999 && hc > -0.001; CHP.C.visible = on && ct > 0.001;
  CHP_HZ.hzFade.value = 1 - eio(ct);
  // las señales por el cobre (aparecen con la ciudad)
  { const pk = (s.pulse ?? 1) * chpSs(0.5, 1, ct); CHP.pulse.visible = pk > 0.01 && CHP.C.visible; CHP.pulseM.opacity = 0.85 * pk;
    if (CHP.pulse.visible) CHP.pulses.forEach((q, i) => { const u = ((q.ph + t * q.sp) % 1 + 1) % 1, v = q.dir > 0 ? u : 1 - u, a = lerp(q.a, q.b, v), f = Math.sin(Math.PI * u);
      if (q.d === 'z') _chpP.set(q.c, q.y, a); else _chpP.set(a, q.y, q.c); _chpQ.setFromAxisAngle(_chpY, q.d === 'z' ? 0 : Math.PI / 2);
      _chpS.set(q.w * 0.5 * f + 1e-5, q.w * 0.3 * f + 1e-5, 0.03 * f + 1e-5); _chpM.compose(_chpP, _chpQ, _chpS); CHP.pulse.setMatrixAt(i, _chpM); });
    CHP.pulse.instanceMatrix.needsUpdate = true; }
  // las capas: cada una la descubre la rendija al pasar (de izquierda a derecha las impares, de vuelta las pares)
  const x0 = CHP.O.x - CHP.die / 2 - 0.0003, span = CHP.die + 0.0006; let slitX = x0, slitY = CHP.LY[0][1], cur = -1;
  CHP.L.forEach((L, i) => { const p = clamp(ly - i), dir = i % 2 === 0 ? 1 : -1, xs = dir > 0 ? x0 + span * p : x0 + span * (1 - p);
    L.obj.visible = p > 0.0005; const U = L.mats[0].userData.U, pl = L.mats[0].clippingPlanes[0]; pl.normal.set(-dir, 0, 0); pl.constant = dir * xs;
    U.gX.value = xs; U.gDir.value = dir; U.gK.value = p < 1 ? 2.2 * Math.max(bm, 0.3) : 0; U.gW.value = 0.00045; U.gA.value = p >= 1 ? 0.12 * Math.exp(-(ly - i - 1) * 4) * bm : 0;
    if (p > 0 && p < 1) { slitX = xs; slitY = CHP.LY[i][1]; cur = i; } });
  if (cur < 0) { const i = Math.floor(ly); slitX = i % 2 === 0 ? x0 : x0 + span; slitY = CHP.LY[clamp(i - 1, 0, 5)][1]; }   // entre capa y capa (y al final), donde acabó la anterior
  // el dieléctrico crece con las capas
  { const i = Math.min(5, Math.floor(ly)), p = clamp(ly - i), yTop = ly <= 0 ? 0.00001 : lerp(i > 0 ? CHP.LY[i - 1][1] + 0.000008 : 0.00001, CHP.LY[i][1] + 0.000008, eio(p));
    for (const d of [CHP.diel, CHP.dielT]) { d.visible = ly > 0.02; d.scale.y = Math.max(0.000001, yTop - 0.000006); d.position.y = 0.000006 + d.scale.y / 2; }
    CHP.dielT.material.opacity = 0.1 + 0.08 * clamp(ly / 6); const fin = chpSs(5.6, 6, ly); CHP.diel.material.iridescence = 0.5 + 0.5 * fin; CHP.diel.material.envMapIntensity = 1.0 + 0.6 * fin; }
  // el haz, la rendija y el campo expuesto
  const B = CHP.beam, bk = bm * (1 - fg); B.visible = bk > 0.002; B.position.set(slitX - CHP.O.x, slitY + 0.000012, 0);
  { const fl = 0.93 + 0.07 * Math.sin(t * 37); CHP.beamQ.forEach(q => { q.material.opacity = (q.userData.k < 1 ? 0.95 : 0.5) * bk * fl; }); }
  CHP.slitM.opacity = bk * (cur >= 0 || ly <= 0 ? 1 : 0.35); CHP.slitGM.opacity = 0.7 * bk;
  CHP.field.visible = bk > 0.002; CHP.fieldM.opacity = 0.1 * bk; CHP.field.position.y = slitY + 0.000004;
  // el abanico mira a la cámara: su anchura aparente depende de por dónde se mire (fino de frente, ancho de lado)
  if (B.visible) { B.updateWorldMatrix(true, false); const bp = _v().setFromMatrixPosition(B.matrixWorld), ph = Math.atan2(cam.position.x - bp.x, cam.position.z - bp.z), cs = Math.abs(Math.cos(ph)), sn = Math.abs(Math.sin(ph));
    CHP.beamQ.forEach(q => { q.rotation.y = ph; const k = q.userData.k, hb = (0.00006 * cs + 0.0053 * sn) * (k < 1 ? 0.8 : 1) + 0.0002 * k, ht = (0.0026 * cs + 0.014 * sn) * k + 0.0006, H = 0.22, a = q.geometry.attributes.position, n = a.count / 2 - 1;
      for (let r = 0; r <= n; r++) { const v = r / n, hw = lerp(hb, ht, v); a.setXYZ(r * 2, -hw, H * v, 0); a.setXYZ(r * 2 + 1, hw, H * v, 0); } a.needsUpdate = true; }); }
  // la oblea se desvanece y aparece el dedo con el chip encima
  const fw = 1 - chpSs(0, 0.6, fg), ff = chpSs(0.25, 0.85, fg);
  CHP.W.visible = fw > 0.002; for (const m of CHP.wafMats) { m.transparent = fw < 0.999; m.opacity = fw; m.depthWrite = fw > 0.5; }
  CHP.finger.visible = ff > 0.002; for (const m of CHP.fingerMats) { m.transparent = ff < 0.999; m.opacity = ff; }
  CHP.finger.position.y = -0.0025 * (1 - eo(ff)); CHP.D.visible = !s.dieOff;
  const tk = Math.max(0.3 * chpSs(5.7, 6, ly), chpSs(0.15, 0.7, fg), s.dieTop ?? 0); CHP.top.visible = tk > 0.002; CHP.topM.opacity = tk; CHP.topM.depthWrite = tk > 0.98;
  const solid = Math.max(chpSs(0.15, 0.7, fg), s.dieTop ?? 0); CHP.dielT.material.opacity = lerp(CHP.dielT.material.opacity, 0.93, solid); CHP.dielT.material.depthWrite = solid > 0.98;
  if (veil > 0) for (const m of CHP.veilAdd) m.opacity *= 1 - veil; }
// ---- las dos transiciones con la ciudad, listas para camAt (u 0→1 en el tramo que se quiera; devuelven la cámara y los valores de city / finger que tocan)
// Acercarse o alejarse en escala logarítmica a lo largo del eje de un encuadre (la mira fija): el zum se ve constante, como un objetivo que entra.
// A mitad (u = 0,5) todo es color de fondo (el velo por un lado, la calima de la ciudad por otro) y la cámara cambia de sitio sin que se note.
// chpDive: del chip (CHP_CAMS.die2) se mete en él hasta fundirse y, ya en la ciudad, baja hacia CHP_CAMS.city mientras la ciudad sale del fondo.
// chpRise: de la ciudad (CHP_CAMS.cityEnd) se aleja mientras se funde y, junto al chip sobre la uña, se aleja de 3 cm a CHP_CAMS.finger (el velo se levanta solo).
function chpAxisCam(E, d) { const l = _v(E[3], E[4], E[5]), dir = _v(E[0], E[1], E[2]).sub(l).normalize(); return { p: l.clone().addScaledVector(dir, d), l, f: E[6] || 30, roll: 0 }; }
const chpCamDist = E => Math.hypot(E[0] - E[3], E[1] - E[4], E[2] - E[5]), chpLog = (a, b, u) => a * Math.pow(b / a, u);
function chpDive(u) { u = clamp(u); const E = CHP_CAMS.die2, C = CHP_CAMS.city;
  if (u < 0.5) { const k = u / 0.5; return { cam: chpAxisCam(E, chpLog(chpCamDist(E), 0.021, k * k)), city: 0, finger: 0 }; }
  const k = (u - 0.5) / 0.5, e = 1 - (1 - k) * (1 - k); return { cam: chpAxisCam(C, chpLog(chpCamDist(C) * 4, chpCamDist(C), e)), city: chpSs(0, 0.75, k), finger: 0 }; }
function chpRise(u) { u = clamp(u); const E = CHP_CAMS.cityEnd, F = CHP_CAMS.finger;
  if (u < 0.5) { const k = u / 0.5; return { cam: chpAxisCam(E, chpLog(chpCamDist(E), chpCamDist(E) * 4, k * k)), city: 1 - chpSs(0.25, 1, k), finger: 1 }; }
  const k = (u - 0.5) / 0.5, e = 1 - (1 - k) * (1 - k); return { cam: chpAxisCam(F, chpLog(0.03, chpCamDist(F), e)), city: 0, finger: 1 }; }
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
// ---------------------------------------------------------------- «Así funciona: el chip»: LOS ESPEJOS Y ALEMANIA (frase 5, 23,6–30,2 s)
// «Su luz rebota en espejos tan lisos que, del tamaño de Alemania, su mayor bulto sería de una décima de milímetro» (ZEISS: si un espejo EUV
// tuviera el tamaño de Alemania, su mayor irregularidad sería de unos 0,1 mm).
// En su propio sitio (MIR.O = (0, −200, 0)): la óptica por dentro, recreada sin marcas. Una cámara de vacío oscura (media virola con nervios) y
// dentro una torre con seis espejos multicapa (molibdeno y silicio: dorado oscuro con tornasol violeta) en módulos de metal negro. La luz llega del
// plasma por arriba, se concentra en el foco intermedio (un punto brillante) y baja en zigzag de espejo en espejo hasta la oblea (beam).
// Luego el último espejo se aplana, se pone de frente y crece mientras la torre se apaga, hasta ser un espejo enorme con el contorno de
// Alemania (germany); en el centro del país una lupa enseña el bulto más grande: «0,1 mm» (bump).
const MIR = { O: new THREE.Vector3(0, -200, 0) };
// ---- el trazado (coordenadas locales del grupo, metros). El zigzag va en un plano vertical girado 40° hacia el fondo (d): los espejos impares a un
// lado (A: delante a la izquierda, se ven por detrás, con su módulo) y los pares al otro (B: detrás a la derecha, se ven de cara).
const MIR_L = (() => { const a = 0.7, d = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), hw = 0.46, ys = [1.36, 1.0, 0.64, 0.28, -0.08, -0.44, -0.8];
  const P = ys.map((y, i) => d.clone().multiplyScalar(i % 2 ? -hw : hw).setY(y));          // P0 = foco intermedio (lado B) · P1…P6 = espejos
  P.push(P[6].clone().add(new THREE.Vector3(-0.1, -0.52, 0.36)));                           // P7 = la oblea (abajo, hacia delante)
  const src = P[0].clone().add(P[0].clone().sub(P[1]).normalize().multiplyScalar(1.6));      // de dónde llega la luz del plasma (fuera de cuadro)
  const N = [null]; for (let i = 1; i <= 6; i++) N.push(P[i + 1].clone().sub(P[i]).normalize().sub(P[i].clone().sub(P[i - 1]).normalize()).normalize());   // normal = bisectriz
  return { d, P, N, path: [src, ...P], rad: [0.13, 0.005, 0.1, 0.085, 0.09, 0.075, 0.085, 0.09, 0.004], R: [0, 0.2, 0.17, 0.19, 0.16, 0.18, 0.2] }; })();
// Alemania sobre el espejo (disco de radio 1): lon/lat → plano (equirectangular a 51° N); alto del país = 1,6 (cabe con margen en el disco)
const mirLL = (lon, lat) => [(lon - 10.45) * Math.cos(51.15 * Math.PI / 180) / 7.79 * 1.6, (lat - 51.15) / 7.79 * 1.6];
// pose final del espejo gigante: centro, normal (hacia la cámara de «germany»), distancia de esa cámara, radio; dónde está el bulto (Hesse/Turingia)
const MIR_G = { C: new THREE.Vector3(0, 0.2, 0.5), N: new THREE.Vector3(-0.21, 0.05, 0.976).normalize(), D: 6.0, R: 0.95, at: mirLL(9.8, 51.45), ring: 0.27 };
// giro que pone +z en la normal n con «arriba» lo más vertical posible
function mirQuat(n) { const z = n.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); }
// encuadres propuestos (coordenadas del MUNDO): [px, py, pz, lx, ly, lz, fov]
const MIR_CAMS = (() => { const O = MIR.O, w = v => [+(v.x + O.x).toFixed(3), +(v.y + O.y).toFixed(3), +(v.z + O.z).toFixed(3)];
  const at = (tx, ty, tz, az, el, dist, fov = 34) => { const T = new THREE.Vector3(tx, ty, tz), D = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); return [...w(T.clone().addScaledVector(D, dist)), ...w(T), fov]; };
  const G = MIR_G, q = mirQuat(G.N), ex = new THREE.Vector3(1, 0, 0).applyQuaternion(q), ey = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const B = G.C.clone().addScaledVector(ex, G.at[0] * G.R).addScaledVector(ey, (G.at[1] - 0.1) * G.R);
  const F = MIR_L.P[0];
  return { focus: [...w(F.clone().add(new THREE.Vector3(-0.35, -0.05, 1.1))), ...w(F), 34], start: at(0.0, 1.02, 0.0, -0.24, 0.1, 2.85), follow: at(0, 0.45, 0, -0.26, 0.07, 3.3), full: at(0, 0.05, 0, -0.24, 0.06, 4.9),
    germany: [...w(G.C.clone().addScaledVector(G.N, G.D).addScaledVector(ex, 0.5).addScaledVector(ey, 0.45)), ...w(G.C), 34], bump: [...w(B.clone().addScaledVector(G.N, 2.9).addScaledVector(ex, 0.12).addScaledVector(ey, 0.1)), ...w(B), 34] }; })();

// ---- sombreadores (con la profundidad logarítmica del motor)
const MIR_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vN; varying vec3 vV; varying vec2 vU; varying vec3 vP;
void main(){ vU = uv; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`;
// el haz: cono de luz que se ve como un volumen (denso en el eje, transparente en los bordes); len = parte dibujada (0–1)
const MIR_BEAM_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; uniform float len, k, pw, time, segL, seed;
varying vec3 vN; varying vec3 vV; varying vec2 vU; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  float d = (len - vU.y) * segL; if (d < 0.0) discard;
  float f = abs(dot(normalize(vN), normalize(vV))), a = pow(f, pw) * k;
  a *= smoothstep(0.0, 0.08, d) * (0.9 + 0.1 * sin(vU.y * segL * 26.0 - time * 16.0 + seed));
  gl_FragColor = vec4(col * a, 1.0); }`;
// el contorno de Alemania: núcleo fino (cinta estrecha); se dibuja con dos «plumas» que salen del norte (draw 0–1)
const MIR_LINE_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aS; attribute float aD; varying float vS; varying float vD;
void main(){ vS = aS; vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#include <logdepthbuf_vertex>
}`;
const MIR_LINE_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 core; uniform float draw, k; varying float vS; varying float vD;
void main(){
#include <logdepthbuf_fragment>
  if (vD > draw) discard;
  float s = abs(vS), c = exp(-s * s * 2.2), head = exp(-pow((draw - vD) * 45.0, 2.0)) * step(draw, 0.999);
  gl_FragColor = vec4(core * c * k * (1.0 + 3.0 * head), 1.0); }`;
// el halo del contorno: una cadena de manchas suaves (instancias) a lo largo del camino; no se puede «doblar» como una cinta ancha
const MIR_BLOB_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 iP; attribute float iD; uniform float size; varying vec2 vQ; varying float vD;
void main(){ vQ = position.xy * 2.0; vD = iD; gl_Position = projectionMatrix * modelViewMatrix * vec4(iP + position.xy * size, 0.0, 1.0);
#include <logdepthbuf_vertex>
}`;
const MIR_BLOB_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 glow; uniform float draw, k; varying vec2 vQ; varying float vD;
void main(){
#include <logdepthbuf_fragment>
  if (vD > draw) discard;
  float head = exp(-pow((draw - vD) * 45.0, 2.0)) * step(draw, 0.999);
  gl_FragColor = vec4(glow * exp(-dot(vQ, vQ) * 5.0) * k * (1.0 + 2.0 * head), 1.0); }`;
// el aro de la lupa (neón) y el cristal con lo que se ve aumentado (una escena pequeña aparte, en su propia textura)
const MIR_RING_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; uniform float k; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  float d = length(vP.xy) - 1.0, c = exp(-d * d * 5200.0), g = exp(-d * d * 150.0);
  gl_FragColor = vec4(col * (c + g * 0.22) * k, 1.0); }`;
const MIR_LENS_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D tI; uniform float k; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  vec2 p = vP.xy; float r = length(p); if (r > 1.0) discard;
  vec2 q = p * (0.9 + 0.1 * r * r);
  vec3 c = texture2D(tI, q * 0.5 + 0.5).rgb * (1.0 - 0.5 * smoothstep(0.6, 1.0, r));
  float arc = smoothstep(0.04, 0.0, abs(r - 0.9)) * smoothstep(0.35, 0.95, dot(p / max(r, 1e-4), vec2(-0.6, 0.8)));
  c += vec3(0.55, 0.5, 0.9) * arc * 0.3;
  gl_FragColor = vec4(c, k * smoothstep(1.0, 0.975, r)); }`;
// fondo del espejo gigante: negro con un resplandor violeta muy suave detrás (tapa el fondo general en este tramo)
const MIR_BACK_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 col; uniform float k; varying vec3 vP;
void main(){
#include <logdepthbuf_fragment>
  float r = length(vP.xy); vec3 c = vec3(0.0025, 0.002, 0.005) + col * exp(-r * r * 40.0);
  gl_FragColor = vec4(c, k); }`;
// los espejos muy pulidos (rugosidad 0,03) dan picos especulares de ~10⁶ con el foco principal: en la imagen de medio flotante eso es infinito
// (un píxel negro en vez de un brillo) y en la captura cúbica el desenfoque lo convierte en NaN por todo el entorno → se recorta la salida
const mirClampOBC = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.rgb = min(gl_FragColor.rgb, vec3(400.0));'); };
function mirShader(fs, uniforms, o = {}) { return new THREE.ShaderMaterial({ vertexShader: o.vs || MIR_VS, fragmentShader: fs, uniforms, transparent: true, depthWrite: false, blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: o.side ?? THREE.DoubleSide }); }

// ---- reflejos de los espejos pulidos: una sala oscura con un cielo en degradado (resplandor violeta en el horizonte) y tiras de luz alrededor,
// para que una cara mire hacia donde mire siempre refleje algo (con darkEnv casi todo era negro y las caras se veían como agujeros)
function mirEnvMap(seed = 11, k = 1) { const sc = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; void main(){ float e = vD.y; vec3 c = vec3(0.006, 0.004, 0.014) + vec3(0.09, 0.045, 0.2) * exp(-abs(e + 0.04) * 6.0) + vec3(0.015, 0.03, 0.07) * smoothstep(0.35, 1.0, e); gl_FragColor = vec4(c * ${k.toFixed(3)}, 1.0); }` }));
  sky.renderOrder = -1; sc.add(sky);
  const R = rng(seed), cols = ['#c4b0ff', '#6f8dff', '#ffd2a8', '#ffffff', '#8a63ff', '#9fd8ff'];
  for (let i = 0; i < 18; i++) { const az = i / 18 * Math.PI * 2 + R() * 0.25, el = (R() - 0.4) * 1.2, w = 0.6 + R() * 3.2, h = 0.08 + R() * 0.25, vert = R() < 0.3;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(vert ? h : w, vert ? w : h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % cols.length]).multiplyScalar((0.7 + R() * 2.2) * k), side: THREE.DoubleSide }));
    m.position.set(Math.sin(az) * Math.cos(el) * 8, Math.sin(el) * 8, Math.cos(az) * Math.cos(el) * 8); m.lookAt(0, 0, 0); sc.add(m); }
  return PMREM.fromScene(sc, 0.012).texture; }

// el espejo protagonista (el 6, el que crece) refleja un estudio suave: cielo oscuro y unas pocas manchas de luz grandes y difusas alrededor de la
// dirección de la cámara de «germany» (así el espejo gigante se ve pulido, con degradados, sin rectángulos duros encima)
function mirSoftEnv() { const sc = new THREE.Scene(), G = MIR_G, q = mirQuat(G.N), ex = new THREE.Vector3(1, 0, 0).applyQuaternion(q), ey = new THREE.Vector3(0, 1, 0).applyQuaternion(q), tex = mirGlowTex(1.0);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vD; void main(){ float e = vD.y; vec3 c = vec3(0.008, 0.006, 0.018) + vec3(0.05, 0.025, 0.11) * exp(-abs(e + 0.04) * 3.0); gl_FragColor = vec4(c, 1.0); }' }));
  sky.renderOrder = -1; sc.add(sky);
  const blob = (th, ph, s, col) => { const d = G.N.clone().multiplyScalar(Math.cos(th)).addScaledVector(ex, Math.sin(th) * Math.cos(ph)).addScaledVector(ey, Math.sin(th) * Math.sin(ph));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(...col), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(d.multiplyScalar(8)); m.lookAt(0, 0, 0); sc.add(m); };
  blob(0.3, 2.55, 6.5, [0.26, 0.25, 0.34]); blob(0.34, 2.4, 7.5, [0.14, 0.08, 0.36]); blob(0.4, -0.55, 6, [0.06, 0.1, 0.32]);      // arriba a la izquierda, un brillo plateado
  blob(0.55, 1.15, 3.2, [0.3, 0.2, 0.12]); blob(0.12, -2.3, 4.5, [0.08, 0.05, 0.2]);                                           // un toque dorado arriba a la derecha
  blob(0.62, -2.5, 5, [0.24, 0.12, 0.52]); blob(0.8, -1.2, 4, [0.3, 0.29, 0.42]); blob(0.95, -2.0, 6, [0.08, 0.05, 0.2]);       // (lo que refleja mientras gira y crece: nunca se queda negro)
  { const d = G.N.clone().multiplyScalar(Math.cos(0.3)).addScaledVector(ex, Math.sin(0.3) * Math.cos(2.35)).addScaledVector(ey, Math.sin(0.3) * Math.sin(2.35));     // una tira de luz larga y fina: el «brillo de espejo»
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.68, 1.0), side: THREE.DoubleSide })); m.position.copy(d.multiplyScalar(8)); m.lookAt(0, 0, 0); m.rotateZ(-0.75); sc.add(m); }
  return PMREM.fromScene(sc, 0.04).texture; }

// ---- piezas
// cara del espejo: disco unidad (cara hacia +z) un poco cóncavo, con un «morph» que lo deja plano (para cuando crece)
function mirDiscGeo(nr = 20, nt = 128, sag = 0.03) { const pos = [], nor = [], uv = [], fp = [], fn = [], idx = [];
  for (let j = 0; j <= nr; j++) { const r = j / nr; for (let k = 0; k <= nt; k++) { const a = k / nt * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, nx = -2 * sag * x, ny = -2 * sag * y, l = Math.hypot(nx, ny, 1);
    pos.push(x, y, sag * (r * r - 1)); nor.push(nx / l, ny / l, 1 / l); uv.push(0.5 + x / 2, 0.5 + y / 2); fp.push(x, y, 0); fn.push(0, 0, 1); } }
  for (let j = 0; j < nr; j++) for (let k = 0; k < nt; k++) { const a = j * (nt + 1) + k, b = a + nt + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(fp, 3)]; g.morphAttributes.normal = [new THREE.Float32BufferAttribute(fn, 3)]; return g; }
// pieza de revolución alrededor de z (perfil [r, z] recorrido de modo que la cara de fuera quede a la derecha)
const mirLathe = (pr, n = 96) => new THREE.LatheGeometry(pr.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2);
// junta las piezas fijas por material en pocas mallas (cientos de tornillos y barras → pocas llamadas de dibujo)
function mirMerge(src, dst) { const A = new Map(); src.updateMatrixWorld(true); dst.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(dst.matrixWorld).invert();
  src.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {}; if (!A.has(o.material)) A.set(o.material, []); A.get(o.material).push(g); });
  for (const [m, gs] of A) { const me = new THREE.Mesh(mergeGeometries(gs), m); me.castShadow = me.receiveShadow = true; dst.add(me); } }
// viga entre dos puntos (sección w × h)
function mirBeam(a, b, w, h, m) { const d = b.clone().sub(a), L = d.length(), me = new THREE.Mesh(new THREE.BoxGeometry(w, h, L), m); me.position.copy(a).add(b).multiplyScalar(0.5); me.lookAt(b); return me; }
function mirGlowTex(r0 = 0.6) { return canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2 * r0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.62)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }

function buildMirrors(parent) { const G = new THREE.Group(); G.position.copy(MIR.O); parent.add(G); MIR.G = G; G.updateMatrixWorld(true);
  const L = MIR_L, env = darkEnv(['#8a63ff', '#3a8cff', '#ffd2a0', '#ffffff'], 1.1), menv = mirEnvMap(); MIR.env = env; MIR.menv = menv; MIR.gt = glowTex(); MIR.fpT = mirGlowTex(0.8);
  const T = new THREE.Group(); G.add(T); MIR.T = T;          // la torre (se apaga cuando el espejo crece)
  const face = () => new THREE.MeshPhysicalMaterial({ color: 0xcfc6b6, metalness: 1, roughness: 0.03, iridescence: 0.85, iridescenceIOR: 1.8, iridescenceThicknessRange: [280, 620] });
  const M = MIR.M = { face: face(), face6: face(), sub: new THREE.MeshPhysicalMaterial({ color: 0x1c1713, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
    bevel: new THREE.MeshStandardMaterial({ color: 0x8e939c, metalness: 1, roughness: 0.2 }), anod: new THREE.MeshStandardMaterial({ color: 0x131419, metalness: 0.75, roughness: 0.36 }),
    anod2: new THREE.MeshStandardMaterial({ color: 0x1f2127, metalness: 0.6, roughness: 0.42 }), steel: new THREE.MeshStandardMaterial({ color: 0x80868f, metalness: 1, roughness: 0.3 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6, metalness: 0.1 }), wall: new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: 0.65, roughness: 0.42 }) };
  M.sub6 = M.sub.clone(); M.bevel6 = M.bevel.clone(); M.wall.userData.envK = 0.6; M.anod.userData.envK = 0.8;
  // ---- los seis espejos (cara + vidrio cerámico + bisel pulido) y sus módulos (aro con tornillos, tapa trasera, bípodes, placa, actuador, brazo)
  const discG = mirDiscGeo(), th = 0.28, sideG = new THREE.CylinderGeometry(1, 1, th, 96, 1, true).rotateX(Math.PI / 2).translate(0, 0, -th / 2), bevG = new THREE.TorusGeometry(1, 0.012, 8, 128).translate(0, 0, -0.008);
  const cellG = mirLathe([[1.03, 0.03], [1.03, -th - 0.09], [1.13, -th - 0.09], [1.16, -th - 0.06], [1.16, 0.0], [1.13, 0.03], [1.035, 0.03]]);
  const potG = mirLathe([[0.0001, -th - 0.2], [0.9, -th - 0.2], [1.02, -th - 0.15], [1.05, -th - 0.09], [1.05, -th]]);
  const boltG = new THREE.CylinderGeometry(0.028, 0.028, 0.03, 10).rotateX(Math.PI / 2), plateS = (() => { const s = new THREE.Shape(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3, b = a + Math.PI * 2 / 3, p = [Math.cos(a) * 0.82, Math.sin(a) * 0.82], q = [Math.cos(b) * 0.82, Math.sin(b) * 0.82];
    const k = 0.22, A = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)], B = [lerp(p[0], q[0], 1 - k), lerp(p[1], q[1], 1 - k)]; if (i === 0) s.moveTo(A[0], A[1]); else s.lineTo(A[0], A[1]); s.lineTo(B[0], B[1]); const c = Math.cos(b) * 0.82, d = Math.sin(b) * 0.82; s.quadraticCurveTo(c, d, lerp(c, Math.cos(b + Math.PI * 2 / 3) * 0.82, k), lerp(d, Math.sin(b + Math.PI * 2 / 3) * 0.82, k)); } return s; })();
  const plateG = new THREE.ExtrudeGeometry(plateS, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 });
  const HW = new THREE.Group(); G.add(HW);                 // piezas fijas (se juntan al final)
  const colA = new THREE.Vector3(-0.9, 0, 0.3), colB = new THREE.Vector3(0.88, 0, -0.56);
  MIR.mir = [null]; MIR.fp = [null];
  for (let i = 1; i <= 6; i++) { const P = L.P[i], q = mirQuat(L.N[i]), r = L.R[i], six = i === 6;
    const core = new THREE.Group(); core.position.copy(P); core.quaternion.copy(q); core.scale.setScalar(r); (six ? G : T).add(core);
    const f = new THREE.Mesh(discG, six ? M.face6 : M.face); f.receiveShadow = true; core.add(f);
    const sd = new THREE.Mesh(sideG, six ? M.sub6 : M.sub), bv = new THREE.Mesh(bevG, six ? M.bevel6 : M.bevel); core.add(sd, bv);
    for (const o of [sd, bv]) { o.castShadow = true; o.receiveShadow = true; }
    if (six) { const bk = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateY(Math.PI).translate(0, 0, -th), M.sub6); core.add(bk); }
    // la mancha de luz del haz sobre la cara (misma forma curva que la cara, un pelo por encima)
    const fpm = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ map: MIR.fpT, color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    fpm.position.z = 0.006; fpm.renderOrder = 3; core.add(fpm); MIR.fp.push(fpm); MIR.mir.push({ core, face: f, P, q, r });
    // el módulo (en un grupo con la pose del espejo; luego se junta todo)
    const mt = new THREE.Group(); mt.position.copy(P); mt.quaternion.copy(q); mt.scale.setScalar(r); HW.add(mt);
    mt.add(new THREE.Mesh(cellG, M.anod)); mt.add(new THREE.Mesh(potG, M.anod2));
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * Math.PI * 2, b = new THREE.Mesh(boltG, M.steel); b.position.set(Math.cos(a) * 1.095, Math.sin(a) * 1.095, 0.045); mt.add(b); }
    const zb = -th - 0.2, zp = -th - 0.5;
    for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 3;
      for (const s of [-1, 1]) { const p0 = new THREE.Vector3(Math.cos(a + s * 0.2) * 0.85, Math.sin(a + s * 0.2) * 0.85, zb), p1 = new THREE.Vector3(Math.cos(a) * 0.62, Math.sin(a) * 0.62, zp + 0.04); mt.add(bar(p0, p1, 0.024, M.steel, 10)); }
      for (const s of [-1, 1]) { const bb = new THREE.Mesh(boltG, M.steel); bb.position.set(Math.cos(a + s * 0.5) * 0.7, Math.sin(a + s * 0.5) * 0.7, zb - 0.01); bb.rotation.x = Math.PI; mt.add(bb); } }
    const pl = new THREE.Mesh(plateG, M.anod2); pl.position.z = zp - 0.06; mt.add(pl);
    const act = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 32).rotateX(Math.PI / 2), M.anod); act.position.z = zp - 0.2; mt.add(act);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 32).rotateX(Math.PI / 2), M.steel); cap.position.z = zp - 0.35; mt.add(cap);
    // brazo hasta su columna (A delante-izquierda, B detrás-derecha) y un cable
    const back = new THREE.Vector3(0, 0, zp - 0.3).multiplyScalar(r).applyQuaternion(q).add(P), side = i % 2 ? colA : colB, cp = new THREE.Vector3(side.x, back.y, side.z);
    HW.add(mirBeam(back, cp, 0.05, 0.07, M.anod2)); const clamp1 = rbox(0.16, 0.12, 0.16, M.anod, 0.015); clamp1.position.copy(cp); HW.add(clamp1);
    const mid = back.clone().lerp(cp, 0.5).add(new THREE.Vector3(0, -0.09, 0)); HW.add(tube([back.clone().add(new THREE.Vector3(0, -0.03, 0)), mid, cp.clone().add(new THREE.Vector3(0, -0.05, 0))], 0.009, M.rubber, 24));
  }
  // ---- estructura: dos columnas, suelo y la cámara de vacío (media virola detrás, con nervios horizontales)
  for (const c of [colA, colB]) { const col = rbox(0.12, 3.5, 0.12, M.anod2, 0.02); col.position.set(c.x, 0.15, c.z); HW.add(col);
    for (let y = -1.4; y < 1.9; y += 0.55) { const fl = rbox(0.17, 0.17, 0.03, M.anod, 0.01); fl.rotation.x = Math.PI / 2; fl.position.set(c.x, y, c.z); HW.add(fl); } }
  { const flo = rbox(2.6, 2.0, 0.1, M.wall, 0.03); flo.rotation.x = Math.PI / 2; flo.position.set(0, -1.56, -0.15); HW.add(flo);
    const RV = 2.1, a1 = Math.PI * 0.76;                                     // la virola rodea la torre salvo ±43° por delante (por donde mira la cámara)
    M.shell = M.wall.clone(); M.shell.side = THREE.BackSide;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(RV, RV, 5.6, 96, 1, true, Math.PI - a1, 2 * a1), M.shell); shell.position.set(0, 0.25, -0.15); HW.add(shell);
    for (let y = -1.55; y <= 2.7; y += 0.42) { const rib = new THREE.Mesh(new THREE.TorusGeometry(RV - 0.03, 0.028, 8, 96, 2 * a1), M.anod2); rib.rotation.set(Math.PI / 2, 0, Math.PI / 2 - a1 + Math.PI); rib.position.set(0, y + 0.2, -0.15); HW.add(rib); }
    for (const az of [-0.9, -0.3, 0.35, 0.95]) { const st = rbox(0.09, 5.5, 0.06, M.anod, 0.015); st.position.set(Math.sin(az) * (RV - 0.06), 0.25, -0.15 - Math.cos(az) * (RV - 0.06)); st.rotation.y = -az; HW.add(st); } }
  // ---- el foco intermedio: diafragma con un agujero, sujeto a la columna B, con una jaula hacia arriba (por donde llega la luz)
  { const P0 = L.P[0], dz = L.P[1].clone().sub(P0).normalize(), q = mirQuat(dz), A = new THREE.Group(); A.position.copy(P0); A.quaternion.copy(q); HW.add(A);
    const pl = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.1, 48), M.anod); A.add(pl); const pb = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.1, 48).rotateY(Math.PI), M.anod); pb.position.z = -0.012; A.add(pb);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 48), M.steel); A.add(rim);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 10, 48), M.anod2); rg.position.z = -0.42; A.add(rg);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.3; A.add(bar(new THREE.Vector3(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0), new THREE.Vector3(Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.42), 0.01, M.anod2, 8)); }
    A.updateMatrixWorld(true); const a0 = new THREE.Vector3(0.12, 0, -0.1).applyMatrix4(A.matrix); HW.add(mirBeam(a0, new THREE.Vector3(colB.x, a0.y, colB.z), 0.04, 0.05, M.anod2)); }
  // ---- la oblea abajo, en su mesa
  { const P7 = L.P[7], ch = cyl(0.2, 0.2, 0.05, M.anod, 64); ch.position.set(P7.x, P7.y - 0.03, P7.z); HW.add(ch); const st = rbox(0.7, 0.55, 0.1, M.anod2, 0.02); st.rotation.x = Math.PI / 2; st.position.set(P7.x, P7.y - 0.11, P7.z); HW.add(st);
    MIR.wafM = new THREE.MeshPhysicalMaterial({ color: 0x9aa3ae, metalness: 1, roughness: 0.06, iridescence: 0.8, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 700] });
    const wf = new THREE.Mesh(new THREE.CircleGeometry(0.15, 96), MIR.wafM); wf.rotation.x = -Math.PI / 2; wf.position.copy(P7).add(new THREE.Vector3(0, -0.004, 0)); wf.receiveShadow = true; T.add(wf); }
  mirMerge(HW, T); G.remove(HW);
  // ---- el haz: 8 tramos (llegada → foco intermedio → 6 espejos → oblea), cada uno un cono de luz, un halo más ancho y un núcleo fino
  const B = new THREE.Group(); G.add(B); MIR.B = B; MIR.segs = []; MIR.Lc = [0];
  const coneG = (r0, r1, n = 40) => new THREE.CylinderGeometry(r1, r0, 1, n, 1, true).translate(0, 0.5, 0);
  for (let i = 0; i < 8; i++) { const a = L.path[i], b = L.path[i + 1], d = b.clone().sub(a), len = d.length(); MIR.Lc.push(MIR.Lc[i] + len);
    const mk = (r0, r1, col, k, pw) => { const u = { col: { value: new THREE.Color(...col) }, len: { value: 0 }, k: { value: k }, pw: { value: pw }, time: { value: 0 }, segL: { value: len }, seed: { value: i * 1.7 } };
      const me = new THREE.Mesh(coneG(r0, r1), mirShader(MIR_BEAM_FS, u)); me.position.copy(a); me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); me.scale.set(1, len, 1); me.frustumCulled = false; me.renderOrder = 4; B.add(me); return { me, u, k0: k }; };
    const parts = [mk(L.rad[i], L.rad[i + 1], [0.42, 0.2, 1.0], 0.8, 2.2), mk(L.rad[i] * 1.9 + 0.01, L.rad[i + 1] * 1.9 + 0.01, [0.3, 0.14, 0.9], 0.12, 3.0), mk(Math.max(0.002, L.rad[i] * 0.07), Math.max(0.002, L.rad[i + 1] * 0.07), [0.8, 0.55, 1.6], 0.45, 1.4)];
    MIR.segs.push({ parts, len }); }
  MIR.Ltot = MIR.Lc[8];
  const spr = (c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: MIR.gt, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.scale.setScalar(s); m.renderOrder = 6; B.add(m); return m; };
  MIR.head = spr(0xc8a8ff, 0.2); MIR.headC = spr(0xffffff, 0.06); MIR.ifG = spr(0x9a6bff, 0.26); MIR.ifC = spr(0xffffff, 0.05); MIR.ifS = spr(0xb59bff, 1); MIR.ifS.scale.set(0.55, 0.012, 1); for (const o of [MIR.ifG, MIR.ifC, MIR.ifS]) o.position.copy(L.P[0]);   // ifS: destello alargado (de objetivo de cine)
  MIR.wfG = spr(0xb08cff, 0.12); MIR.wfG.position.copy(L.P[7]).add(new THREE.Vector3(0, 0.004, 0));
  MIR.headL = new THREE.PointLight(0x9468ff, 0, 1.4, 2); B.add(MIR.headL); MIR.ifL = new THREE.PointLight(0x9a6bff, 0, 1.6, 2); MIR.ifL.position.copy(L.P[0]); B.add(MIR.ifL);
  // ---- Alemania: un grupo pegado a la cara del espejo 6 (coordenadas del disco unidad); el contorno llega al cargar el mapa
  const m6 = MIR.mir[6], MP = new THREE.Group(); MP.position.z = 0.004; m6.core.add(MP); MIR.map = MP;
  MIR.lineU = { core: { value: new THREE.Color(1.5, 1.15, 2.6) }, draw: { value: 0 }, k: { value: 1 } };
  PENDING.push(loadTopo('/engine/geo/countries-50m.json').then(cs => mirGermany(cs)).catch(e => console.error('ERROR mapa ' + e)));
  MIR.backU = { col: { value: new THREE.Color(0.022, 0.011, 0.05) }, k: { value: 0 } };
  MIR.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mirShader(MIR_BACK_FS, MIR.backU, { normal: true })); MIR.back.renderOrder = -50; MIR.back.frustumCulled = false;
  MIR.back.position.copy(MIR_G.C).addScaledVector(MIR_G.N, -7); MIR.back.quaternion.copy(mirQuat(MIR_G.N)); MIR.back.scale.setScalar(16); G.add(MIR.back);
  // ---- la lupa: punto, aro de neón, cristal (con una escena pequeña aumentada) y el rótulo «0,1 mm»
  const [bx, by] = MIR_G.at, rr0 = MIR_G.ring;
  MIR.dot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: MIR.gt, color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  MIR.dot.position.set(bx, by, 0.006); MIR.dot.renderOrder = 9; MP.add(MIR.dot);
  MIR.ringU = { col: { value: new THREE.Color(1.6, 1.25, 2.8) }, k: { value: 0 } };
  MIR.ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.3, 160, 1), mirShader(MIR_RING_FS, MIR.ringU)); MIR.ring.position.set(bx, by, 0.01); MIR.ring.renderOrder = 8; MP.add(MIR.ring);
  mirMini();
  MIR.lensU = { tI: { value: MIR.rt.texture }, k: { value: 0 } };
  MIR.lens = new THREE.Mesh(new THREE.CircleGeometry(1, 96), mirShader(MIR_LENS_FS, MIR.lensU, { normal: true, side: THREE.FrontSide })); MIR.lens.material.depthWrite = true; MIR.lens.position.set(bx, by, 0.008); MIR.lens.renderOrder = 7; MP.add(MIR.lens);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const g = c.getContext('2d'), txt = '0,1 mm'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, txt, 900, 190, 940);
    g.shadowColor = '#9a6bff'; g.shadowBlur = 54; g.fillStyle = '#9a6bff'; g.fillText(txt, 512, 152); g.shadowBlur = 18; g.fillStyle = '#f6f0ff'; g.fillText(txt, 512, 152);
    const tx2 = new THREE.CanvasTexture(c); tx2.colorSpace = THREE.SRGBColorSpace; tx2.anisotropy = 8;
    MIR.lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5 * 300 / 1024), new THREE.MeshBasicMaterial({ map: tx2, color: new THREE.Color(1.5, 1.5, 1.5), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    MIR.lab.position.set(bx + 0.02, by - rr0 - 0.12, 0.012); MIR.lab.renderOrder = 9; MP.add(MIR.lab); }
  MIR.q6 = m6.q.clone(); MIR.qG = mirQuat(MIR_G.N);
  // reflejos: el metal de la torre con la sala oscura del motor; las caras pulidas, el bisel y la oblea con la sala de tiras de luz
  useEnv(G, env, 1);
  // los espejos de la torre reflejan la torre de verdad (una cámara cúbica en su centro, cada fotograma: el haz violeta, las monturas…);
  // el 6 (el que crece) refleja el estudio suave; la oblea, la sala de tiras
  MIR.cubeRT = new THREE.WebGLCubeRenderTarget(Math.max(64, Math.round(192 * PR)), { type: THREE.HalfFloatType }); MIR.cubeCam = new THREE.CubeCamera(0.05, 40, MIR.cubeRT); MIR.cubeCam.position.set(0, 0.28, 0.05); G.add(MIR.cubeCam);
  for (let f = 0; f < 6; f++) { renderer.setRenderTarget(MIR.cubeRT, f); renderer.setClearColor(0x000000, 1); renderer.clear(); } renderer.setRenderTarget(null);
  MIR.senv = mirSoftEnv();
  M.faceS = M.face.clone(); for (const m of [M.face, M.face6, M.faceS, M.bevel, M.bevel6, MIR.wafM]) m.onBeforeCompile = mirClampOBC;
  for (const [m, e, k] of [[M.face, MIR.cubeRT.texture, 1.6], [M.faceS, menv, 0.7], [M.bevel, menv, 0.8], [M.face6, MIR.senv, 1.1], [M.bevel6, MIR.senv, 0.8], [MIR.wafM, menv, 1.2]]) { m.envMap = e; m.envMapIntensity = k; m.needsUpdate = true; }
  T.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { o.castShadow = true; o.receiveShadow = true; } });
  MIR.tmats = new Set(); T.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) MIR.tmats.add(o.material); }); MIR.tmats.add(M.faceS);
  for (const m of MIR.tmats) m.userData.base = { c: m.color.clone(), e: m.envMapIntensity, cc: m.clearcoat ?? 0, si: m.specularIntensity ?? 1, op: m.opacity, tr0: m.transparent, dw: m.depthWrite };
  return G; }

// el contorno de Alemania (TopoJSON de world-atlas: la tierra firme y las islas) → un núcleo fino (cinta estrecha) + un halo de manchas suaves
// y un relleno muy tenue. El camino se re-muestrea cada 0,008 (≈ 4 km) y se suaviza: el neón no hace «pelos» en los picos de la costa.
function mirGermany(cs) { const de = cs.find(c => c.name === 'Germany'); if (!de) { console.error('ERROR sin Alemania en el mapa'); return; }
  const resample = (R, st) => { const n = R.length, cum = [0]; for (let i = 0; i < n; i++) { const a = R[i], b = R[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const T = cum[n], M = Math.max(8, Math.round(T / st)), out = []; let j = 0;
    for (let k = 0; k < M; k++) { const d = k * T / M; while (cum[j + 1] < d) j++; const u = (d - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]), a = R[j], b = R[(j + 1) % n]; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } return out; };
  const smooth = (R, w) => R.map((_, i) => { let x = 0, y = 0; for (let k = -w; k <= w; k++) { const q = R[(i + k + R.length) % R.length]; x += q[0]; y += q[1]; } return [x / (2 * w + 1), y / (2 * w + 1)]; });
  // estuarios y fiordos estrechos (el Elba, el Weser, Kiel…): si el borde vuelve a pasar a menos de 0,012 (≈ 6 km) de sí mismo tras un rodeo largo, se
  // corta el rodeo (si no, al suavizar, la ría se queda en una raya suelta hacia dentro)
  const neck = R => { const out = []; for (let i = 0; i < R.length; i++) { out.push(R[i]); let len = 0;
      for (let j = i + 1; j < Math.min(R.length, i + 160); j++) { len += Math.hypot(R[j][0] - R[j - 1][0], R[j][1] - R[j - 1][1]); if (len > 0.06 && Math.hypot(R[j][0] - R[i][0], R[j][1] - R[i][1]) < 0.012) { i = j - 1; break; } } } return out; };
  const rings = de.rings.map(r => { let R = r.map(([lo, la]) => mirLL(lo, la)); if (R.length > 2 && Math.hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) < 1e-9) R.pop(); if (R.length > 100) R = neck(R); return smooth(smooth(resample(R, 0.008), 2), 1); }).sort((a, b) => b.length - a.length);
  const pos = [], aS = [], aD = [], idx = [], hw = 0.0065, bP = [], bD = [];
  rings.forEach((R, ri) => { const n = R.length; let top = 0; for (let i = 1; i < n; i++) if (R[i][1] > R[top][1]) top = i;
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) { const p = R[(top + i) % n], pa = R[(top + i - 1 + n) % n], pb = R[(top + i + 1) % n]; let tx = pb[0] - pa[0], ty = pb[1] - pa[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const u = i / n, d = ri === 0 ? 2 * Math.min(u, 1 - u) : 0.86 + 0.1 * u + ri * 0.005;     // la tierra firme: dos plumas desde el norte; las islas, al final
      for (const s of [-1, 1]) { pos.push(p[0] - ty * hw * s, p[1] + tx * hw * s, 0); aS.push(s); aD.push(d); }
      if (i < n) { bP.push(p[0], p[1]); bD.push(d); } }
    for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1));
  MIR.line = new THREE.Mesh(g, mirShader(MIR_LINE_FS, MIR.lineU, { vs: MIR_LINE_VS })); MIR.line.renderOrder = 6; MIR.line.frustumCulled = false; MIR.map.add(MIR.line);
  const q = new THREE.PlaneGeometry(1, 1), bg = new THREE.InstancedBufferGeometry(); bg.index = q.index; bg.setAttribute('position', q.attributes.position);
  bg.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(bP), 2)); bg.setAttribute('iD', new THREE.InstancedBufferAttribute(new Float32Array(bD), 1)); bg.instanceCount = bD.length;
  MIR.blobU = { glow: { value: new THREE.Color(0.5, 0.25, 1.1) }, draw: MIR.lineU.draw, k: { value: 0.075 }, size: { value: 0.1 } };
  MIR.blobs = new THREE.Mesh(bg, mirShader(MIR_BLOB_FS, MIR.blobU, { vs: MIR_BLOB_VS })); MIR.blobs.renderOrder = 5; MIR.blobs.frustumCulled = false; MIR.map.add(MIR.blobs);
  const sh = new THREE.Shape(rings[0].map(([x, y]) => new THREE.Vector2(x, y)));
  MIR.fill = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0x8a63ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); MIR.fill.renderOrder = 4; MIR.map.add(MIR.fill); }

// la escena pequeña que se ve dentro de la lupa: la superficie del espejo muy de cerca, rasante, con un bultito liso, una rejilla de medida y la cota
function mirMini() { const n = Math.max(128, Math.round(560 * PR)), rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, samples: 4 }); MIR.rt = rt;
  const sc = new THREE.Scene(); MIR.ms = sc;
  // cielo: negro arriba y un resplandor violeta en el horizonte; el espejo lo refleja (y el bulto, al ser curvo, coge un filo de luz en la cima)
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 vD; void main(){\n#include <logdepthbuf_fragment>\n float e = vD.y; vec3 c = vec3(0.004, 0.003, 0.01) + vec3(0.1, 0.05, 0.22) * exp(-abs(e - 0.01) * 10.0) + vec3(0.02, 0.012, 0.05) * exp(-abs(e - 0.01) * 2.5); gl_FragColor = vec4(c, 1.0); }' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), skyM); sky.renderOrder = -1; sc.add(sky);
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), skyM)); const env = PMREM.fromScene(es, 0.01).texture;
  sc.fog = new THREE.Fog(new THREE.Color(0.06, 0.03, 0.14), 3, 11);
  const H = 0.085, sg = 0.13, pg = new THREE.PlaneGeometry(16, 16, 400, 400).rotateX(-Math.PI / 2), p = pg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H * Math.exp(-(x * x + z * z) / (2 * sg * sg))); } pg.computeVertexNormals(); MIR.miniH = H;
  const grid = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } });
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(16 / 0.6, 16 / 0.6); grid.colorSpace = THREE.NoColorSpace;
  const sm = new THREE.MeshPhysicalMaterial({ color: 0xcfc6b6, metalness: 1, roughness: 0.12, iridescence: 0.6, iridescenceIOR: 1.8, iridescenceThicknessRange: [280, 620], emissive: 0x6a48ff, emissiveMap: grid, emissiveIntensity: 0.2, envMap: env, envMapIntensity: 1.5 }); sm.onBeforeCompile = mirClampOBC;
  sc.add(new THREE.Mesh(pg, sm));
  const key = new THREE.DirectionalLight(0xe6deff, 0.6); key.position.set(-1.2, 1.0, 0.9); const rim = new THREE.DirectionalLight(0xb08cff, 1.2); rim.position.set(0.3, 1.2, -1.0); const gl = new THREE.DirectionalLight(0xf0e8ff, 3.5); gl.position.set(-0.4, 0.85, -0.45); sc.add(key, rim, gl);   // gl: brillo en la ladera del bulto
  // la cota: dos guías (cima del bulto y nivel del espejo) y una barra vertical con topes
  const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.4, 2.6), toneMapped: false }), xm = 0.36; MIR.mk = new THREE.Group(); sc.add(MIR.mk);
  const bar2 = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cm); b.position.set(x, y, z); MIR.mk.add(b); return b; };
  MIR.mkV = bar2(0.006, H, 0.006, xm, H / 2, 0); MIR.mkT = [bar2(0.05, 0.005, 0.005, xm, H, 0), bar2(0.05, 0.005, 0.005, xm, 0.001, 0)];
  MIR.mkG = []; for (let k = 0; k < 9; k++) MIR.mkG.push(bar2(0.018, 0.003, 0.003, 0.05 + k * 0.034, H, 0));
  MIR.mc = new THREE.PerspectiveCamera(24, 1, 0.01, 40); }

// estado por fotograma: s = { beam: 0–1 (la luz recorre los espejos), germany: 0–1 (el espejo crece hasta Alemania), bump: 0–1 (lupa y «0,1 mm») }
function mirrorsAt(t, s) { const L = MIR_L, beam = clamp(s.beam ?? 0), ger = clamp(s.germany ?? 0), bp = clamp(s.bump ?? 0);
  // ---- el haz: la luz que llega del plasma (tramo 0) se enciende en el primer 4 % de «beam»; luego la cabeza va a velocidad constante del foco
  // intermedio a la oblea; detrás, cada tramo queda encendido
  const hd = beam < 0.04 ? MIR.Lc[1] * beam / 0.04 : MIR.Lc[1] + (MIR.Ltot - MIR.Lc[1]) * (beam - 0.04) / 0.96, bk = 1 - ss(seg(ger, 0.0, 0.24));
  let hp = null;
  MIR.segs.forEach((sg, i) => { const u = clamp((hd - MIR.Lc[i]) / sg.len), on = u > 0.0005 && bk > 0.002;
    for (const o of sg.parts) { o.me.visible = on; o.u.len.value = u; o.u.time.value = t; o.u.k.value = o.k0 * bk; }
    if (u > 0 && u < 0.999) hp = L.path[i].clone().lerp(L.path[i + 1], u); });
  const hk = hp ? bk * clamp((MIR.Ltot - hd) / 0.25) : 0; MIR.head.visible = MIR.headC.visible = hk > 0.002;
  if (hp) { MIR.head.position.copy(hp); MIR.headC.position.copy(hp); MIR.headL.position.copy(hp); } MIR.head.material.opacity = MIR.headC.material.opacity = hk; MIR.headL.intensity = 0.9 * hk;
  const ifk = clamp((hd - MIR.Lc[1]) / 0.05) * bk, fl = 0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 13);
  MIR.ifG.material.opacity = 0.9 * ifk * fl; MIR.ifC.material.opacity = ifk; MIR.ifS.material.opacity = 0.35 * ifk * fl; MIR.ifG.visible = MIR.ifC.visible = MIR.ifS.visible = ifk > 0.002; MIR.ifL.intensity = 0.7 * ifk;
  // manchas de luz en los espejos: destello al llegar y luego brillo fijo
  for (let i = 1; i <= 6; i++) { const ar = hd - MIR.Lc[i + 1], kk = ar <= 0 ? 0 : Math.min(1, ar / 0.15) * (1 + 0.9 * Math.exp(-Math.max(0, ar - 0.15) / 0.6));
    const fpm = MIR.fp[i]; fpm.visible = kk > 0.002 && bk > 0.002; fpm.material.color.setRGB(0.42, 0.22, 1.0).multiplyScalar(0.75 * kk * bk * (i === 6 ? 1 - seg(ger, 0, 0.3) : 1)); }
  { const ar = clamp((hd - MIR.Lc[8] + 0.02) / 0.04) * bk; MIR.wfG.visible = ar > 0.002; MIR.wfG.material.opacity = ar; }
  // ---- Alemania: la torre se apaga, el espejo 6 se aplana, gira de frente, crece y sube al centro; el contorno se dibuja encima
  const tk = 1 - ss(seg(ger, 0.1, 0.62)); MIR.T.visible = tk > 0.002;
  // (MIR.live = false → sin reflejo vivo: las caras usan el entorno fijo; más rápido para vistas previas)
  const live = MIR.live !== false, fe = live ? MIR.cubeRT.texture : MIR.menv; if (MIR.M.face.envMap !== fe) { MIR.M.face.envMap = fe; MIR.M.face.envMapIntensity = live ? 1.6 : 0.9; MIR.M.face.userData.base.e = MIR.M.face.envMapIntensity; MIR.M.face.needsUpdate = true; }
  if (MIR.T.visible && live) { const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    // (en la captura las caras llevan el entorno fijo: los espejos se reflejan unos en otros sin bucle; sin el halo ancho, que lo velaría todo)
    for (let i = 1; i <= 5; i++) MIR.mir[i].face.material = MIR.M.faceS; for (const sg of MIR.segs) sg.parts[1].me.visible = false;
    MIR.cubeCam.update(renderer, scene);
    for (let i = 1; i <= 5; i++) MIR.mir[i].face.material = MIR.M.face; for (const sg of MIR.segs) sg.parts[1].me.visible = sg.parts[0].me.visible; renderer.shadowMap.autoUpdate = au; }
  // (la torre no se vuelve transparente: se le apaga la luz; color, reflejos y barniz bajan a negro y queda solo el espejo que crece)
  const tl = tk * tk; for (const m of MIR.tmats) { const B0 = m.userData.base; m.color.copy(B0.c).multiplyScalar(tl); m.envMapIntensity = B0.e * tl; if (m.isMeshPhysicalMaterial) { m.clearcoat = Math.max(1e-4, B0.cc * tl); m.specularIntensity = B0.si * tl; } }
  // (al final del apagado la torre, ya casi negra, se funde con el fondo: si desapareciera de golpe, se vería saltar el fondo y la luz del suelo)
  { const op = clamp(tk / 0.5), tr = op < 0.999; for (const m of MIR.tmats) { const B0 = m.userData.base; if (!!m.userData.tr !== tr) { m.userData.tr = tr; m.transparent = tr || B0.tr0; m.needsUpdate = true; }
      m.opacity = B0.op * op; m.depthWrite = tr ? op > 0.5 && B0.dw : B0.dw; } }
  // (crece de forma exponencial: el mismo «tanto por ciento» cada instante, que es como se ve crecer algo; va por delante de la torre, hacia la cámara)
  const gr = ss(seg(ger, 0.06, 0.86)), m6 = MIR.mir[6], R6 = L.R[6];
  m6.face.morphTargetInfluences[0] = ss(seg(ger, 0.04, 0.4)); MIR.fp[6].morphTargetInfluences[0] = m6.face.morphTargetInfluences[0];
  m6.core.position.copy(m6.P).lerp(MIR_G.C, gr).addScaledVector(MIR_G.N, 0.55 * Math.sin(Math.PI * gr)); m6.core.quaternion.copy(MIR.q6).slerp(MIR.qG, gr); m6.core.scale.setScalar(R6 * Math.pow(MIR_G.R / R6, gr));
  MIR.back.visible = ger > 0.002; MIR.backU.k.value = eio(seg(ger, 0.05, 0.55));
  MIR.M.face6.envMapRotation.set(0, -0.44 + 0.44 * eio(ger) + 0.1 * eio(bp), 0);      // el reflejo resbala por el espejo mientras gira y crece (se nota pulido)
  MIR.map.visible = ger > 0.3;
  if (MIR.line) { MIR.lineU.draw.value = ss(seg(ger, 0.42, 0.97)); MIR.line.visible = MIR.blobs.visible = MIR.lineU.draw.value > 0.001; MIR.fill.material.opacity = 0.035 * seg(ger, 0.85, 1.0); MIR.fill.visible = ger > 0.85; }
  // ---- la lupa: un punto en el centro de Alemania, de él sale el aro; dentro, la superficie de cerca (se acerca: aumento), la cota y «0,1 mm»
  const dk = eo(seg(bp, 0.0, 0.12)) * (1 - seg(bp, 0.3, 0.45)), rk = eo(seg(bp, 0.08, 0.4)), lk = seg(bp, 0.14, 0.42), zk = eio(seg(bp, 0.15, 0.7)), mk = seg(bp, 0.55, 0.78), ak = eo(seg(bp, 0.62, 0.86));
  MIR.dot.visible = dk > 0.002; MIR.dot.material.color.setRGB(1.4, 1.1, 2.4).multiplyScalar(dk); MIR.dot.scale.setScalar(0.07 * (0.6 + 0.4 * dk));
  MIR.ring.visible = rk > 0.002; MIR.ring.scale.setScalar(MIR_G.ring * Math.max(0.02, rk)); MIR.ringU.k.value = Math.min(1, rk * 1.5);
  MIR.lens.visible = lk > 0.002; MIR.lens.scale.setScalar(MIR_G.ring * 0.985 * Math.max(0.02, rk)); MIR.lensU.k.value = lk;
  const fk = ak > 0 ? ak * (ak < 0.5 ? (Math.sin(t * 61) > 0 ? 1 : 0.45) : 1) : 0; MIR.lab.visible = ak > 0.002; MIR.lab.material.opacity = fk;
  if (MIR.lens.visible) { const H = MIR.miniH, dist = lerp(4.2, 1.55, zk), c = MIR.mc; c.position.set(0.04, 0.03 + 0.06 * dist, dist); c.lookAt(0.12, H * 0.45, 0); c.updateMatrixWorld();
    MIR.mk.visible = mk > 0.001; MIR.mkV.scale.y = Math.max(0.001, eio(mk)); MIR.mkV.position.y = H * eio(mk) / 2; MIR.mkT[0].visible = mk > 0.95; MIR.mkT[1].visible = mk > 0.05; MIR.mkG.forEach((b, i) => { b.visible = mk > i / 9 * 0.8; });
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(MIR.rt); renderer.render(MIR.ms, c); renderer.setRenderTarget(prev); }
}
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
  TT.Z2 = TT.luz + 0.15; TT.Z3 = TT.dibuja - 0.25; TT.Z4 = TT.porque - 0.2;
  TT.una2 = WORDS.filter(w => w.li === 6).slice(-1)[0].start - 0.03;        // «uña» (la última palabra de la frase 6; «una» y «uña» se normalizan igual)
  TT.d0 = TT.miles - 0.07; TT.d1 = TT.d0 + 1.1; TT.r0 = TT.una2 - 0.98; TT.r1 = TT.una2 + 0.07; }   // bajada a los transistores y subida a la uña (25_chip.js)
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
// mezcla de dos juegos de luces (A → B, k = 0–1): cada luz pasa poco a poco de su sitio, color e intensidad en A a los de B. A y B: [centro, tamaño, RIG]
const _RGS = [0, 1, 2, 3].map(() => ({ c: new THREE.Color(), g: new THREE.Color(), i: 0, p: new THREE.Vector3(), q: new THREE.Vector3(), d: 0 })), _RGN = ['key', 'rim', 'fill', 'hemi'];
function rigMix(A, B, k) { if (k <= 0.001) return lightRig(...A); if (k >= 0.999) return lightRig(...B);
  lightRig(...A); _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; o.c.copy(l.color); o.i = l.intensity; o.p.copy(l.position); if (l.target) o.q.copy(l.target.position); o.d = l.distance || 0; if (l.groundColor) o.g.copy(l.groundColor); });
  const sc = S.L.key.shadow.camera, n0 = sc.near, f0 = sc.far; lightRig(...B);
  _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; l.color.lerpColors(o.c, l.color.clone(), k); l.intensity = lerp(o.i, l.intensity, k); l.position.lerpVectors(o.p, l.position.clone(), k);
    if (l.target) l.target.position.lerpVectors(o.q, l.target.position.clone(), k); if (o.d && l.distance) l.distance = lerp(o.d, l.distance, k); if (l.groundColor) l.groundColor.lerpColors(o.g, l.groundColor.clone(), k); });
  sc.near = lerp(n0, sc.near, k); sc.far = lerp(f0, sc.far, k); }
function stateAt(t) { const T = TT, s = {};
  if (t < T.Z2) {   // zona 1: fábrica, cámara de vacío, móvil, arena, lingote, oblea, cámara lenta
    s.price = eo(seg(t, 0.0, T.euros + 0.1)); s.lamps = 0.15 + 0.85 * ramp(t, T.maquina - 0.1, T.maquina + 0.4);
    s.drop50 = bump(t, T.n50 - 0.1, T.sin + 0.1, 0.35, 0.35);
    s.morph = seg(t, T.segundo + 0.15, T.sin + 0.75);                              // las gotas forman el móvil
    // de la cámara de vacío al estudio del móvil: la luz del plasma se apaga, las gotas brillan en la oscuridad y forman el móvil, y se enciende el estudio.
    // El cambio de sitio va en el momento oscuro (la pausa entre las frases 1 y 2): no se ve ningún corte
    s.dk = bump(t, T.segundo + 0.05, T.sin - 0.05, 0.35, 0.45); const sw = 0.5 * (T.segundo + 0.4 + T.sin - 0.05);
    s.vacFade = t < sw ? 1 : ramp(t, T.dentro - 0.45, T.dentro + 0.25);           // la cámara de vacío se va (a oscuras) y vuelve
    s.phoneOn = t > T.segundo + 0.35 && t < T.silicio; s.phoneK = eio(seg(t, T.segundo + 0.35, T.sin + 0.75));
    s.phone = { ry: Math.PI * ramp(t, T.chip - 0.1, T.movil + 0.6), screen: 1 - ramp(t, T.final, T.final + 0.6), xray: ramp(t, T.movil + 0.1, T.final + 0.4), glow: ramp(t, T.final - 0.1, T.final + 0.4) * (1 - ramp(t, T.arena - 0.2, T.arena + 0.4)) };
    // el crisol aparece a la vez que la mesa se desvanece; la semilla baja colgada de su varilla antes de que crezca el lingote; unos hilos cortan el lingote
    s.sil = { fall: seg(t, T.todo - 0.05, T.arena + 0.55), melt: seg(t, T.silicio - 0.05, T.silicio + 0.85), scale: lerp(0.18, 1, ramp(t, T.silicio + 0.1, T.crece - 0.05)) * (t > T.silicio - 0.2 ? 1 : 0),
      cr: ramp(t, T.silicio - 0.2, T.silicio + 0.3), seed: seg(t, T.silicio - 0.05, T.crece - 0.2),
      grow: seg(t, T.crece - 0.2, T.cristal + 0.45), cool: seg(t, T.cristal + 0.1, T.corta + 0.3), tilt: seg(t, T.cristal + 0.4, T.corta + 0.15), cut: seg(t, T.corta + 0.15, T.obleas + 0.45), pick: seg(t, T.obleas + 0.2, T.dentro + 0.55), on: t < T.dentro + 0.6 };
    s.slow = t > T.dentro - 0.45 ? { fall: seg(t, T.dentro - 0.2, T.disparo + 0.35), l1: seg(t, T.disparo + 0.1, T.disparo + 0.55), flat: seg(t, T.disparo + 0.45, T.aplasta + 0.75), l2: seg(t, T.otro, T.otro + 0.45), plasma: seg(t, T.otro + 0.35, T.plasma + 0.2) } : null;
    s.where = t < sw || t > T.dentro - 0.45 ? 'fab' : 'studio'; }
  else if (t < T.Z3) { s.where = 'mirrors'; s.mir = { beam: seg(t, T.luz - 0.23, T.lisos + 0.36), germany: win(t, T.tamano - 0.37, 1.6), bump: win(t, T.bulto - 0.19, 1.7) }; }   // tiempos del módulo de los espejos (26_mirrors.js)
  else if (t < T.Z4) { s.where = 'chip'; let city = 0, finger = 0;
    if (t >= T.d0 && t < T.d1 && typeof chpDive === 'function') city = chpDive((t - T.d0) / (T.d1 - T.d0)).city; else if (t >= T.d1 && t < T.r0) city = 1;
    else if (t >= T.r0 && t < T.r1 && typeof chpRise === 'function') { const R = chpRise((t - T.r0) / (T.r1 - T.r0)); city = R.city; finger = R.finger; } else if (t >= T.r1) finger = 1;
    s.chip = { beam: bump(t, T.Z3, T.capa + 1.0, 0.3, 0.4), layers: 6 * seg(t, T.Z3 + 0.15, T.d0 - 0.05), city, finger }; }
  else { s.where = 'fab2'; s.build = seg(t, T.Z4 + 0.2, T.trabajo + 0.45); s.years = Math.round(30 * eo(seg(t, T.n30 - 0.5, T.anos + 0.3)));
    s.pack = seg(t, T.maquina7 - 0.1, T.n250 + 0.3); s.count = 250 * eo(seg(t, T.viaja - 0.2, T.cajas + 0.1)); s.gather = seg(t, T.manda - 0.15, T.manda + 1.3); s.big = seg(t, T.manda + 0.2, T.manda + 1.4);
    s.dark = 1 - ramp(t, T.Z4, T.Z4 + 0.6); }
  return s; }
function stageAt(t, st) { NOW = t; const L = window.LAB ? labOf(t) : null; if (L && L.show) return stageLab(t, st, L); const s = stateAt(t), T = TT, w = s.where;
  const zone1 = w === 'fab' || w === 'studio', fab = w === 'fab' || w === 'fab2';
  S.fab.visible = zone1 || w === 'fab2'; S.mach.visible = (w === 'fab' && !s.slow) || w === 'fab2'; S.room.visible = S.mach.visible;   // en la cámara lenta solo se ve la cámara de vacío S.price.visible = w === 'fab' && t < T.n50 + 0.6;
  S.optics.visible = w === 'mirrors'; S.lab.visible = w === 'chip';
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize();
  if (zone1) {
    S.price.position.set(-0.85, 3.3, 1.05); S.price.scale.setScalar(0.82); neonDraw(S.price, euro(350000000 * (s.price ?? 1)) + ' €', '#ffcf7a'); S.mach.userData.lamps.forEach(m => { m.emissiveIntensity = 2.2 * s.lamps; });
    machineAssembly(S.mach, 1, 0); cratesAt(t, { count: 0 }); S.phoneBig.visible = false;
    // cámara de vacío: rápido (frase 1), se desvanece (móvil, arena), vuelve con la cámara lenta (frase 4)
    EUV.G.visible = s.vacFade > 0.01; EUV.fade.forEach(m => { m.opacity = s.vacFade; m.depthWrite = s.vacFade > 0.98; });
    const dk = s.dk || 0; EUV.keyL.intensity = 0.9 * (1 - dk); EUV.fade.forEach(m => { if (m.userData.e0 === undefined) m.userData.e0 = m.envMapIntensity; m.envMapIntensity = m.userData.e0 * (1 - dk); });
    if (s.slow) euvSlow(s.slow); else euvFast(t, (1 - s.morph) * (1 - dk)); if (s.morph > 0) EUV.streaks.visible = false;
    S.dropSign.visible = s.drop50 > 0.01; if (S.dropSign.visible) { neonDraw(S.dropSign, '50.000 gotas / s', '#c9b2ff'); S.dropSign.material.opacity = s.drop50 * (1 - dk); }
    // las gotas forman el móvil
    S.morphPts.visible = s.morph > 0.001 && s.morph < 0.999; if (S.morphPts.visible) { const a = S.morphPts.geometry.attributes.position, u = eio(s.morph);
      for (let i = 0; i < S.morph.n; i++) { const A = S.morph.a[i], B = S.morph.b[i], ph = ((i * 0.37) % 1) * 0.6, k = eio(clamp((s.morph - ph * 0.4) / 0.6)); a.setXYZ(i, lerp(A[0], B[0], k), lerp(A[1] - t * 0.0, B[1], k), lerp(A[2], B[2], k)); }
      a.needsUpdate = true; S.morphPts.material.opacity = Math.sin(Math.PI * clamp(s.morph)); }
    S.phone.visible = s.phoneOn; if (s.phoneOn) { S.phone.scale.setScalar(Math.max(0.001, 0.2 + 0.8 * s.phoneK)); S.phone.rotation.set(0, s.phone.ry, 0); phoneState(S.phone, s.phone);
      S.phone.position.copy(FW); S.phone.position.y += 0.16 * ramp(t, T.todo + 0.35, T.arena + 0.35); }      // al caer la arena, el móvil se aparta hacia arriba y sale del cuadro
    S.studio.visible = w === 'studio' || (s.sil.on && t > T.todo); siliconAt(t, s.sil);
    // fondo y luces del tramo
    // (entre tramos, fondo y luces se mezclan poco a poco: nunca cambian de un fotograma al siguiente)
    const RF = [_v(-0.5, -48.6, 0.4), 3.5, RIG.fab], RP = [FW, 0.12, RIG.phone], RS = [_v(FW.x, FW.y - 0.12, FW.z), 0.1, RIG.sand], RM = [_v(FW.x, FW.y + 0.2, FW.z), 0.6, RIG.melt],
      RW = [_v(FW.x, FW.y + 0.45, FW.z + 0.4), 0.6, RIG.wafer], RV = [FW, 0.12, RIG.vac];
    if (w === 'fab' && !s.slow) { bgSet(BG.fab); lightRig(...RF); }
    else if (s.slow) { const kv = ramp(t, T.dentro - 0.45, T.dentro + 0.25); bgMix(BG.wafer, BG.vac, kv); rigMix(RW, RV, kv); }
    else if (t < T.todo - 0.15) { bgSet(BG.phone); lightRig(...RP); }
    else if (t < T.silicio - 0.2) { bgMix(BG.phone, BG.sand, ramp(t, T.todo, T.arena)); rigMix(RP, RS, ramp(t, T.todo - 0.15, T.todo + 0.5)); }
    else if (t < T.corta - 0.2) { bgMix(BG.sand, BG.melt, ramp(t, T.silicio - 0.2, T.crece)); rigMix(RS, RM, ramp(t, T.silicio - 0.2, T.silicio + 0.6)); }
    else { bgMix(BG.melt, BG.wafer, ramp(t, T.corta - 0.2, T.obleas + 0.4)); rigMix(RM, RW, ramp(t, T.corta - 0.2, T.corta + 0.4)); }
    // el momento oscuro entre la cámara de vacío y el estudio del móvil
    if (dk > 0.001) { const f = 1 - dk, U = S.bgU; U.top.value.multiplyScalar(f); U.bot.value.multiplyScalar(f); U.halo.value.multiplyScalar(f); S.fog.color.multiplyScalar(f); scene.environmentIntensity *= f;
      for (const n of ['key', 'rim', 'fill', 'hemi']) S.L[n].intensity *= f; }
  } else if (w === 'mirrors') { bgSet(BG.mirrors); lightRig(st.l, 0.8, RIG.mirrors); if (typeof mirrorsAt === 'function') mirrorsAt(t, s.mir); }
  else if (w === 'chip') { bgSet(BG.chip); lightRig(st.l, 0.06, RIG.chip); chipAt(t, s.chip); }
  else { // la máquina se monta (30 años) y viaja en 250 cajas; las cajas forman el móvil
    bgMix(BG.fab, BG.dark, s.dark); lightRig(_v(1.2, -48.6, 0), 3.5, RIG.fab); S.L.key.intensity *= 1 - s.dark; S.L.rim.intensity *= 1 - s.dark;
    EUV.G.visible = false; S.phone.visible = false; S.studio.visible = false; S.morphPts.visible = false; S.dropSign.visible = false;
    machineAssembly(S.mach, s.build, s.pack); cratesAt(t, { count: s.count, gather: s.gather }, _v(1.5, 1.4, 0.4));
    S.phoneBig.visible = s.big > 0.001; S.phoneBig.scale.setScalar(18 * Math.max(0.001, eio(s.big))); if (S.phoneBig.visible) phoneState(S.phoneBig, { screen: 1 });
    S.price.visible = t > T.n30 - 0.6 && t < T.manda; S.price.position.set(1.4, 3.75, 1.2); S.price.scale.setScalar(1.25); if (S.price.visible) neonDraw(S.price, t < T.maquina7 ? (s.years < 30 ? s.years + ' AÑOS' : 'CASI 30 AÑOS') : Math.round(s.count) + ' CAJAS', '#ffcf7a');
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
    [T.dentro - 0.05, Fp(0, 0.56, 1.25), Fp(0, 0.47, 0.3), 40],                    // una oblea viene a cámara y baja de canto…
    [T.dentro + 0.75, Fp(0.08, 0.03, 0.2), Fp(0, 0, 0), 42],                       // …y estamos dentro: la gota a cámara lenta
    [T.aplasta + 0.5, Fp(0.1, 0.02, 0.17), Fp(0, 0, 0), 40],
    [T.plasma + 0.3, Fp(0.12, 0.01, 0.19), Fp(0, 0, 0), 40],
    [T.Z2, Fp(0.12, 0.01, 0.17), Fp(0, 0, 0), 40]];
  const dM = [0, -199.7, 0.9, 0, -200, 0, 40], Z2 = M ? [key(T.Z2, M.start), key(T.espejos, M.follow), key(T.lisos + 0.56, M.full || M.follow), key(T.alemania + 0.85, M.germany), key(T.decima + 0.2, M.bump), key(T.Z3, M.bump)]
    : [key(T.Z2, dM), key(T.Z3, dM)];
  const dC = [0, -149.9, 0.16, 0, -150, 0, 40], Z3 = C ? [key(T.Z3, C.wafer), key(T.circuito, C.die), key(T.d0, C.die2 || C.die), key(T.d1, C.city), key(T.r0, C.cityEnd), key(T.r1, C.finger), key(T.Z4, C.finger2 || C.finger)]
    : [key(T.Z3, dC), key(T.Z4, dC)];
  const Z4 = [[T.Z4, [6.2, -48.25, 8.6], [1.3, -48.8, 0], 44], [T.trabajo, [5.4, -48.3, 7.8], [1.3, -48.8, 0], 44], [T.n250, [4.8, -48.3, 8.4], [1.5, -48.8, 0], 44],
    [T.manda + 0.4, [2.4, -48.35, 6.2], [1.5, -48.6, 0.4], 42], [END, [2.1, -48.36, 5.6], [1.5, -48.6, 0.4], 42]];
  CKZ = [[0, Z1], [T.Z2, Z2], [T.Z3, Z3], [T.Z4, Z4]]; CK = Z1;
  for (const [, Z] of CKZ) for (let i = 1; i < Z.length; i++) if (Z[i][0] <= Z[i - 1][0]) console.error('ERROR claves de cámara desordenadas: ' + Z[i - 1][0].toFixed(2) + ' → ' + Z[i][0].toFixed(2)); }
function camAt(t) { const L = window.LAB ? labOf(t) : null; if (L && L.cam) { const C = L.cam; return { p: _v(C[0], C[1], C[2]), l: _v(C[3], C[4], C[5]), f: C[6] || 30, roll: 0 }; }
  t = clamp(t, 0, END); const T = TT;
  // la bajada a los transistores y la subida a la uña las lleva el módulo del chip (cambia de mundo cuando el cuadro es solo fondo)
  if (t >= T.d0 && t < T.d1 && typeof chpDive === 'function') return chpDive((t - T.d0) / (T.d1 - T.d0)).cam;
  if (t >= T.r0 && t < T.r1 && typeof chpRise === 'function') return chpRise((t - T.r0) / (T.r1 - T.r0)).cam;
  let Z = CKZ[0][1]; for (const [t0, z] of CKZ) if (t >= t0) Z = z; return camKeys(t, Z); }
// el desenfoque de movimiento no cruza los cambios de zona
function prevT(t, dt) { for (const [t0] of CKZ) if (t0 > 0 && t >= t0 && t - dt < t0) return t0; return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
// destellos: el plasma (→ espejos) y el haz (→ oblea)
function flashAt(t) { if (!TT.Z2) return 0; return 0.3 * bump(t, TT.Z2 - 0.28, TT.Z2 + 0.06, 0.24, 0.2) + 0.12 * bump(t, TT.Z3 - 0.18, TT.Z3 + 0.05, 0.15, 0.2); }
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
