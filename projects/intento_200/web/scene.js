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
// ---------------------------------------------------------------- el cielo y la luz: 'dia' (mañana soleada en Kiria World) y 'salon' (dentro del ayuntamiento: luz de las ventanas y lámparas).
// moodSet(nombre) pone uno; moodMix({vice: 0.3, noche: 0.7}) mezcla. Cielo de degradado (cúpula que sigue a la cámara) + reflejos (PMREM de ese cielo).
const _o = new THREE.Object3D();      // objeto de trabajo para las matrices de las instancias
const ASSET = '/projects/intento_200/web/assets/';
const ENV = { rot: 0, env: 1 };
const TEXL = new THREE.TextureLoader(), PENDING = [];
function tx(path, srgb = true, rep = null) { let ok; PENDING.push(new Promise(a => { ok = a; })); const t = TEXL.load(ASSET + path, () => ok(), undefined, () => { console.error('ERROR textura ' + path); ok(); });
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
function waitLoads() { return Promise.all(PENDING); }
const C3 = h => new THREE.Color(h);
// sky: cénit, horizonte, suelo (bajo el horizonte), sol (dirección, color, tamaño); fog: color y densidad (FogExp2, por unidad); key: sol/foco; fill; hemi: cielo, suelo, intensidad
const MOODS = {
  dia:   { zen: 0x5d9be0, hor: 0xd6e8f4, gnd: 0x7d8a6a, sunD: [-0.5, 0.62, 0.6], sunC: 0xfff1d6, sunS: 0.9, stars: 0.0, fogC: 0xd2e2ee, fogD: 0.0035,
           key: [0xfff0d8, 3.4], keyD: [-0.5, 0.62, 0.6], fill: [0xbcd4ff, 0.35], hemi: [0xdfeaff, 0x8a7a60, 0.55], env: 0.65, exp: 1.0 },
  noche: { zen: 0x050a1c, hor: 0x1d2a4c, gnd: 0x07090f, sunD: [0.36, 0.40, -0.84], sunC: 0xdbe6ff, sunS: 0.55, stars: 1.0, fogC: 0x111a33, fogD: 0.0075,
           key: [0x9db4ff, 0.42], keyD: [0.36, 0.55, -0.84], fill: [0x4a6aa8, 0.05], hemi: [0x2a3c66, 0x0b0c12, 0.16], env: 0.12, exp: 1.0 },
  atardecer: { zen: 0x34447e, hor: 0xffa070, gnd: 0x5a4a52, sunD: [-0.86, 0.1, 0.5], sunC: 0xffb070, sunS: 1.1, stars: 0.0, clouds: 1.0, fogC: 0xe8a684, fogD: 0.004,
           key: [0xffb582, 2.7], keyD: [-0.86, 0.22, 0.5], fill: [0x8a86e0, 0.3], hemi: [0xffd2b0, 0x4a3e52, 0.55], env: 0.6, exp: 1.0 },
  salonT: { zen: 0x34447e, hor: 0xffa070, gnd: 0x5a4a52, sunD: [-0.86, 0.1, 0.5], sunC: 0xffb070, sunS: 1.1, stars: 0.0, clouds: 1.0, fogC: 0xe8a684, fogD: 0.0,
           key: [0xffa86a, 2.6], keyD: [-0.86, 0.3, 0.42], fill: [0xffd2a0, 0.3], hemi: [0xffdcb8, 0x5a4232, 0.7], env: 0.5, exp: 1.0 },
  salon: { zen: 0x5d9be0, hor: 0xd6e8f4, gnd: 0x7d8a6a, sunD: [-0.5, 0.62, 0.6], sunC: 0xfff1d6, sunS: 0.9, stars: 0.0, fogC: 0xd2e2ee, fogD: 0.0,
           key: [0xfff0d8, 3.1], keyD: [-0.5, 0.62, 0.6], fill: [0xffd9a8, 0.35], hemi: [0xffe6c8, 0x5a4232, 0.75], env: 0.55, exp: 1.0 },
};
const SKY_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vD; void main(){ vD = normalize(position); vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`;
const SKY_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 zen, hor, gnd, sunD, sunC; uniform float sunS, stars, clouds; varying vec3 vD;
float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
void main(){
#include <logdepthbuf_fragment>
  vec3 d = normalize(vD); float y = d.y;
  vec3 c = y > 0. ? mix(hor, zen, pow(clamp(y, 0., 1.), 0.55)) : mix(hor, gnd, clamp(-y * 6., 0., 1.));
  float s = max(dot(d, normalize(sunD)), 0.);
  c += sunC * (pow(s, 6.) * 0.35 + pow(s, 60.) * 0.9 + smoothstep(0.9993, 0.9997, s) * 6.) * sunS;
  // nubes del atardecer (día 5): capa plana proyectada; encendidas en naranja/rosa hacia el sol y malva al otro lado
  if (clouds > 0. && y > 0.0) { vec2 uv = d.xz / (y + 0.1) * 0.9; float n = fbm(uv * 1.3 + vec2(4.1, 2.3)), n2 = fbm(uv * 3.1 + vec2(1.3, 7.7));
    float cov = smoothstep(0.5, 0.72, n * 0.8 + n2 * 0.3) * smoothstep(0.015, 0.09, y) * (1. - smoothstep(0.45, 0.8, y));
    vec3 hs = normalize(vec3(sunD.x, 0., sunD.z)); float sd = max(dot(normalize(vec3(d.x, 0.0001, d.z)), hs), 0.);
    vec3 cl = mix(vec3(0.72, 0.56, 0.6), vec3(1.0, 0.6, 0.4), 0.3 + 0.7 * pow(sd, 1.2)); cl = mix(cl, vec3(1.0, 0.82, 0.6), pow(s, 10.) * 0.8);
    cl *= 0.75 + 0.45 * smoothstep(0.45, 0.85, n2); c = mix(c, cl, cov * clouds * 0.92); }
  if (stars > 0. && y > 0.02) { vec3 q = floor(d * 420.); float r = h3(q); c += vec3(0.9, 0.95, 1.) * step(0.9965, r) * stars * (0.4 + 0.6 * h3(q + 3.1)) * smoothstep(0.02, 0.25, y); }
  gl_FragColor = vec4(c, 1.); }`;
function skyMat() { return new THREE.ShaderMaterial({ uniforms: { zen: { value: C3(0) }, hor: { value: C3(0) }, gnd: { value: C3(0) }, sunD: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: C3(0) }, sunS: { value: 0 }, stars: { value: 0 }, clouds: { value: 0 } },
  vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false }); }
function skyUniforms(u, M) { u.zen.value.set(M.zen); u.hor.value.set(M.hor); u.gnd.value.set(M.gnd); u.sunD.value.set(...M.sunD).normalize(); u.sunC.value.set(M.sunC); u.sunS.value = M.sunS; u.stars.value = M.stars; u.clouds.value = M.clouds || 0; }
let PMREM = null; const ENVS = {};
async function loadEnv() {
  PMREM = new THREE.PMREMGenerator(renderer);
  // reflejos de cada ambiente: su cielo en una escena pequeña (+ una «sala» neutra muy suave para que el plástico tenga brillos)
  for (const k in MOODS) { const sc = new THREE.Scene(), m = skyMat(); skyUniforms(m.uniforms, MOODS[k]); const s = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), m); sc.add(s);
    { const room = new RoomEnvironment(); room.scale.setScalar(0.6); room.traverse(o => { if (o.material) { o.material = o.material.clone(); if (o.material.color) o.material.color.multiplyScalar(0.12); if (o.material.emissive) o.material.emissiveIntensity *= 0.12; } }); sc.add(room); }
    ENVS[k] = PMREM.fromScene(sc, 0.03).texture; }
  S.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 64, 32), skyMat()); S.sky.renderOrder = -10; S.sky.frustumCulled = false; scene.add(S.sky);
  scene.background = null; S.fog = new THREE.FogExp2(0x000000, 0); scene.fog = S.fog;
}
// la luz: un «sol» que da sombras (sigue a lo que mira la cámara), un relleno y una luz de cielo/suelo
function buildLights() {
  const key = new THREE.DirectionalLight(0xffffff, 2); key.castShadow = true; key.shadow.mapSize.set(window.SHMAP || 2048, window.SHMAP || 2048); key.shadow.radius = 4; key.shadow.bias = -0.0003;
  scene.add(key, key.target); const fill = new THREE.DirectionalLight(0xffffff, 0.4); scene.add(fill, fill.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.4); scene.add(hemi); S.L = { key, fill, hemi, keyD: new THREE.Vector3(0, 1, 0), fillD: new THREE.Vector3(-0.95, 0.22, -0.1) };
  moodSet('dia');
}
// mezcla de ambientes: w = { museo: 0.2, brasil: 0.8 } (se normaliza). Los reflejos son los del que más pesa.
const _ca = new THREE.Color(), _cb = new THREE.Color();
function moodMix(w) {
  let tot = 0; for (const k in w) tot += w[k]; if (tot <= 0) return; const ks = Object.keys(w).filter(k => w[k] > 0);
  const col = f => { _ca.setRGB(0, 0, 0); for (const k of ks) { _cb.set(f(MOODS[k])); _ca.r += _cb.r * w[k] / tot; _ca.g += _cb.g * w[k] / tot; _ca.b += _cb.b * w[k] / tot; } return _ca; };
  const num = f => ks.reduce((s, k) => s + f(MOODS[k]) * w[k] / tot, 0);
  const vec = f => { const v = new THREE.Vector3(); for (const k of ks) v.addScaledVector(new THREE.Vector3(...f(MOODS[k])).normalize(), w[k] / tot); return v.normalize(); };
  const u = S.sky.material.uniforms; u.zen.value.copy(col(M => M.zen)); u.hor.value.copy(col(M => M.hor)); u.gnd.value.copy(col(M => M.gnd)); u.sunC.value.copy(col(M => M.sunC));
  u.sunD.value.copy(vec(M => M.sunD)); u.sunS.value = num(M => M.sunS); u.stars.value = num(M => M.stars); u.clouds.value = num(M => M.clouds || 0);
  S.fog.color.copy(col(M => M.fogC)); S.fog.density = Math.exp(num(M => Math.log(M.fogD + 1e-7))) * (S.fogK ?? 1);
  const L = S.L; L.key.color.copy(col(M => M.key[0])); L.key.intensity = num(M => M.key[1]); L.keyD.copy(vec(M => M.keyD));
  L.fill.color.copy(col(M => M.fill[0])); L.fill.intensity = num(M => M.fill[1]);
  L.hemi.color.copy(col(M => M.hemi[0])); L.hemi.groundColor.copy(col(M => M.hemi[1])); L.hemi.intensity = num(M => M.hemi[2]);
  let best = ks[0]; for (const k of ks) if (w[k] > w[best]) best = k; S.mood = best;
  scene.environment = ENVS[best]; S.envI = num(M => M.env) * ENV.env; scene.environmentIntensity = S.envI;
  for (const m of ENVMATS) envMat(m);
}
function moodSet(k) { moodMix({ [k]: 1 }); }
// la sombra sigue a lo que mira la cámara (más fina cuanto más cerca: sirve de cerca y en planos de cientos de unidades)
function lightsAt(c, d) {
  if (S.shC) c = S.shC; const L = S.L, R = S.shR || clamp(d * 0.75, 1.5, 900), sc = L.key.shadow.camera, far = 400 + 3 * R;
  S.sky.position.copy(cam.position);
  L.key.position.copy(c).addScaledVector(L.keyD, far * 0.5); L.key.target.position.copy(c);
  sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = Math.max(0.1, far * 0.5 - 3 * R - 60); sc.far = far * 0.5 + 3 * R + 120; sc.updateProjectionMatrix(); L.key.shadow.normalBias = R * 0.0012;
  L.fill.position.copy(c).addScaledVector(L.fillD, 300); L.fill.target.position.copy(c);
}
// materiales que llevan sus propios reflejos (con intensidad propia): se les cambia el mapa al cambiar de ambiente
const ENVMATS = new Set();
function envMat(m, k) { if (!m || !m.isMeshStandardMaterial || !scene.environment) return; if (m.userData.env0 === undefined) m.userData.env0 = m.envMapIntensity; if (k !== undefined) m.userData.envK = k; ENVMATS.add(m);
  const em = m.userData.envMapFixed ? ENVS[m.userData.envMapFixed] : scene.environment; if (m.envMap !== em) { m.envMap = em; m.needsUpdate = true; } m.envMapIntensity = m.userData.envFixed ?? m.userData.env0 * (m.userData.envK ?? 1) * (S.envI ?? 1); }
function envAll(root, k) { root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) envMat(m, k); }); }
// ---------------------------------------------------------------- EL PUEBLO (día 3, más realista): plaza de piedra con el pedestal, ayuntamiento con pórtico y salón del trono,
// la calle de las tiendas con calzada, aceras y bordillos, franjas de césped de verdad (briznas), árboles, farolas, bancos y edificios alrededor.
const T = {};       // materiales del pueblo
function townMats() {
  const [pc, ph] = tileCanvases([190, 182, 170], 7, 512, 5, 7, 5); T.plaza = texMat(pc, ph, [10, 10], { r: 0.88, ns: 0.8 });
  const [sc, sh] = tileCanvases([176, 176, 172], 19, 512, 4, 4, 4); T.walk = texMat(sc, sh, [1, 1], { r: 0.85, ns: 0.7 });
  const [ac, ah] = asphaltCanvases(13); T.road = texMat(ac, ah, [1, 1], { r: 0.92, ns: 0.6 });
  T.curb = stdM(0xb8b4ac, 0.75); T.mark = stdM(0xf2f0e8, 0.6, { emissive: 0x111111 });
  T.lawn = new THREE.MeshStandardMaterial({ map: texOf(lawnCanvas(), [6, 6]), roughness: 0.95 });
  const [hc, hh] = stuccoCanvases([226, 214, 190], 21); T.stone = texMat(hc, hh, [3, 3], { r: 0.8, ns: 0.6 });
  T.stoneW = stdM(0xeee7da, 0.55); T.gold = new THREE.MeshStandardMaterial({ color: 0xffc85a, roughness: 0.25, metalness: 1 }); T.goldD = new THREE.MeshStandardMaterial({ color: 0xc8922e, roughness: 0.35, metalness: 1 });
  T.iron = stdM(0x23272b, 0.45, { metalness: 0.6 }); T.woodD = stdM(0x4a2e1c, 0.6); T.bark = stdM(0x5a4433, 0.95); T.glassDark = new THREE.MeshPhysicalMaterial({ color: 0x2a3a48, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.85, envMapIntensity: 1.4 });
  T.glass = new THREE.MeshPhysicalMaterial({ color: 0xdfeef2, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.08, envMapIntensity: 0.55, depthWrite: false });
  T.frame = stdM(0x2c2f33, 0.4, { metalness: 0.5 }); T.velvet = stdM(0x8c1426, 0.75); T.purple = stdM(0x4b2a78, 0.7);
  T.lampGlow = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd89a, emissiveIntensity: 1.6, roughness: 0.3 });
  { const c = cnv(256, 256), g = c.getContext('2d'), R = rng(77); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const v = (90 + R() * 120) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 6, 2 + R() * 3, R() * 3.14, 0, 7); g.fill(); }
    const ln = normalFrom(c, 4); ln.repeat.set(3, 3); const lc = cnv(256, 256), lg = lc.getContext('2d'), R2 = rng(78); lg.fillStyle = '#7a7a7a'; lg.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { const v = (110 + R2() * 145) | 0; lg.fillStyle = `rgb(${v},${v},${v})`; lg.beginPath(); lg.ellipse(R2() * 256, R2() * 256, 3 + R2() * 5, 2 + R2() * 2, R2() * 3.14, 0, 7); lg.fill(); }
    const lmap = texOf(lc, [3, 3]); T.leaf = [0x3f7a35, 0x4f8a3b, 0x356b2e, 0x5c9440].map(col => new THREE.MeshStandardMaterial({ color: col, map: lmap, normalMap: ln, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.82 })); }
  T.hedge = stdM(0x3a6f30, 0.9);
}
function plane(w, d, m, x, y, z, rep) { const g = new THREE.PlaneGeometry(w, d); if (rep) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep[0], uv.getY(i) * rep[1]); } const p = new THREE.Mesh(g, m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; return p; }

// ---- suelo: plaza, aceras con bordillo, calzada con rayas, franjas de césped
function buildGround(G) {
  G.add(plane(29, 30, T.plaza, -0.5, 0, 0, [1, 1]));                                            // plaza x ∈ [−15, 14], z ∈ [−15, 15]
  G.add(plane(200, 200, T.lawn, 0, -0.02, 0, [20, 20]));                                         // fondo verde (lejos)
  // calle norte-sur de las tiendas: acera oeste x ∈ [13.6, 15.6], calzada [15.6, 22.4], acera este [22.4, 25]
  // (día 4) las aceras y bordillos se cortan en el cruce con la calle del sur (z ∈ [16, 22]) y siguen hacia el sur
  for (const [za, zb] of [[-30, 15.0], [22.0, 40]]) { const L = zb - za, zc = (za + zb) / 2; G.add(plane(2.0, L, T.walk, 14.6, 0.14, zc, [1, L / 2])); G.add(plane(2.6, L, T.walk, 23.7, 0.14, zc, [1.3, L / 2]));
    for (const x of [15.6, 22.4]) G.add(box(0.22, 0.15, L, T.curb, x, 0.075, zc)); }
  G.add(plane(6.8, 80, T.road, 19.0, 0.0, 0, [3.4, 40]));
  for (let z = -30; z < 30; z += 3.2) G.add(plane(0.14, 1.6, T.mark, 20.0, 0.012, z, null));     // raya discontinua (aparcamiento al oeste, un carril por sentido)
  // calle este-oeste del sur (la esquina de la cola): calzada z ∈ [16, 22]
  G.add(plane(80, 6, T.road, 10, 0.001, 19, [40, 3])); for (let x = -30; x < 50; x += 3.2) { const m = plane(1.6, 0.14, T.mark, x, 0.013, 19, null); G.add(m); }
  for (const [xa, xb] of [[-30, 15.6], [22.4, 40]]) { const L = xb - xa, xc = (xa + xb) / 2; G.add(plane(L, 1.6, T.walk, xc, 0.14, 15.8, [L / 2, 0.8])); G.add(box(L, 0.15, 0.22, T.curb, xc, 0.075, 16.6));
    G.add(plane(L, 1.5, T.walk, xc, 0.14, 22.75, [L / 2, 0.75])); G.add(box(L, 0.15, 0.22, T.curb, xc, 0.075, 21.9)); }   // acera del sur (ferretería y hotel)
  for (let i = 0; i < 5; i++) G.add(plane(2.6, 0.5, T.mark, 12.4, 0.014, 17.2 + i * 1.0, null));   // paso de cebra antes del cruce
  // césped: entre la plaza y la acera (con árboles) y dos parterres en la plaza
  T.lawns = [[12.0, 13.6, -14, 14], [-14.5, -11.5, -12, 12], [-8.5, -4.5, 7.5, 12.5], [4.5, 8.5, 7.5, 12.5]];
  for (const [x0, x1, z0, z1] of T.lawns) { G.add(plane(x1 - x0, z1 - z0, T.lawn, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, [(x1 - x0) / 4, (z1 - z0) / 4]));
    for (const [w, d, x, z] of [[x1 - x0 + 0.24, 0.12, (x0 + x1) / 2, z0], [x1 - x0 + 0.24, 0.12, (x0 + x1) / 2, z1], [0.12, z1 - z0, x0, (z0 + z1) / 2], [0.12, z1 - z0, x1, (z0 + z1) / 2]]) G.add(box(w, 0.14, d, T.curb, x, 0.07, z)); }
}
// ---- briznas de hierba (instancias con vaivén de viento): miles en los céspedes cercanos
const GRASS_VS_INJ = `
  float sway = sin(time * 1.7 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.9) * 0.08 + sin(time * 3.1 + instanceMatrix[3].z * 2.1) * 0.03;
  transformed.x += sway * position.y * position.y * 6.0;`;
function grassField(G, rects, n, seed = 1) { const R = rng(seed), g = new THREE.BufferGeometry(), w = 0.012, hgt = 0.11;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.6, hgt * 0.5, 0.004, w * 0.6, hgt * 0.5, 0.004, 0, hgt, 0.012], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide, vertexColors: false });
  m.onBeforeCompile = sh => { sh.uniforms.time = S.grassTime = S.grassTime || { value: 0 }; sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + GRASS_VS_INJ); };
  const area = rects.reduce((s, r) => s + (r[1] - r[0]) * (r[3] - r[2]), 0), im = new THREE.InstancedMesh(g, m, n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let i = 0;
  for (const [x0, x1, z0, z1] of rects) { const cnt = Math.round(n * (x1 - x0) * (z1 - z0) / area); for (let j = 0; j < cnt && i < n; j++, i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), s = 0.6 + R() * 0.9;
    q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.5, R() * Math.PI * 2, (R() - 0.5) * 0.5)); M4.compose(_v(x, 0.05, z), q, _v(s, s * (0.7 + R() * 0.8), s)); im.setMatrixAt(i, M4);
    c.setHSL(0.26 + R() * 0.06, 0.45 + R() * 0.2, 0.22 + R() * 0.16); im.setColorAt(i, c); } }
  im.count = i; im.receiveShadow = true; im.castShadow = false; G.add(im); return im; }
// ---- árbol: tronco torneado con ramas y copa de varios racimos de hojas (esferas deformadas, de colores distintos)
const _leafG = []; function leafBlob(seed) { if (_leafG[seed % 6]) return _leafG[seed % 6]; const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, R = rng(seed + 50), N = Array.from({ length: 8 }, () => [_v(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), R() * 0.25]);
  for (let i = 0; i < p.count; i++) { const v = _v(p.getX(i), p.getY(i), p.getZ(i)); let d = 1; for (const [n, a] of N) d += a * Math.max(0, v.dot(n)) ** 2; v.multiplyScalar(d); p.setXYZ(i, v.x, v.y * 0.85, v.z); }
  g.computeVertexNormals(); return (_leafG[seed % 6] = g); }
function tree(seed, hgt = 6) { const R = rng(seed), g = new THREE.Group(), k = hgt / 6;
  const trunk = new THREE.Mesh(new THREE.LatheGeometry([[0.22, 0], [0.17, 0.4], [0.14, 2.0], [0.11, 3.2], [0.07, 4.2]].map(q => new THREE.Vector2(q[0] * k, q[1] * k)), 12), T.bark); trunk.castShadow = trunk.receiveShadow = true; g.add(trunk);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + R(), b = bar(_v(0, (2.4 + R() * 1.2) * k, 0), _v(Math.cos(a) * 1.2 * k, (3.4 + R()) * k, Math.sin(a) * 1.2 * k), 0.06 * k, T.bark, 6); g.add(b); }
  const n = 7 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = (0.4 + R() * 1.2) * k, y = (3.6 + R() * 2.0) * k, s = (0.9 + R() * 0.8) * k, l = new THREE.Mesh(leafBlob(seed + i), T.leaf[(seed + i) % 4]);
    l.position.set(Math.cos(a) * r, y, Math.sin(a) * r); l.scale.setScalar(s); l.rotation.set(R() * 3, R() * 3, R() * 3); l.castShadow = l.receiveShadow = true; g.add(l); }
  return g; }
// ---- farola de hierro con farol, banco de listones, papelera, seto
function lampPost() { const g = new THREE.Group(); ad(g, cyl(0.09, 0.12, 0.4, T.iron, 16)).position.y = 0.2; const p = cyl(0.05, 0.065, 3.6, T.iron, 12); p.position.y = 2.2; g.add(p);
  const arm = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 8, 16, Math.PI), T.iron); arm.position.set(0.28, 4.0, 0); g.add(arm);
  const lan = new THREE.Group(); lan.position.set(0.56, 3.72, 0); g.add(lan); ad(lan, cyl(0.06, 0.16, 0.12, T.iron, 6)).position.y = 0.08; const gl = cyl(0.13, 0.09, 0.3, T.lampGlow, 6); gl.position.y = -0.12; lan.add(gl); ad(lan, cyl(0.1, 0.05, 0.06, T.iron, 6)).position.y = -0.3;
  shadowAll(g, true, true); return g; }
function bench() { const g = new THREE.Group(), w = stdM(0x8a5a34, 0.7); for (let i = 0; i < 4; i++) g.add(box(1.7, 0.035, 0.09, w, 0, 0.45, -0.18 + i * 0.12)); for (let i = 0; i < 3; i++) { const b = box(1.7, 0.09, 0.035, w, 0, 0.62 + i * 0.12, -0.26); b.rotation.x = -0.15; g.add(b); }
  for (const x of [-0.7, 0.7]) { g.add(box(0.06, 0.45, 0.06, T.iron, x, 0.22, 0.15)); g.add(box(0.06, 0.9, 0.06, T.iron, x, 0.45, -0.24)); g.add(box(0.06, 0.06, 0.46, T.iron, x, 0.42, -0.04)); } return g; }
function hedge(w, d, h) { return rboxM(w, h, d, Math.min(0.25, h * 0.4), T.hedge, 2); }

// ---- el pedestal del centro de la plaza (mármol, canto de oro, placa) y la estatua de oro que aparecerá
function pedestal() { const g = new THREE.Group(), mt = texOf(marbleCanvas(31, 512, false), [1, 1]), mar = new THREE.MeshPhysicalMaterial({ color: 0xf6f2ea, map: mt, roughness: 0.22, clearcoat: 0.5, clearcoatRoughness: 0.15 });
  ad(g, cyl(1.75, 1.85, 0.25, stdM(0xcfc8bb, 0.6), 48)).position.y = 0.125; ad(g, cyl(1.45, 1.5, 0.2, mar, 48)).position.y = 0.35;
  const prof = [[0.95, 0], [0.95, 0.12], [0.82, 0.22], [0.8, 0.3], [0.68, 0.36], [0.66, 1.9], [0.78, 1.98], [0.8, 2.08], [0.92, 2.16], [0.92, 2.3], [0, 2.3]];
  const col = new THREE.Mesh(new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0], q[1])), 4, Math.PI / 4), mar); col.position.y = 0.45; col.castShadow = col.receiveShadow = true; g.add(col);
  ad(g, box(1.42, 0.08, 1.42, T.gold, 0, 2.8, 0)); ad(g, box(1.36, 0.06, 1.36, T.gold, 0, 0.85, 0));
  const plates = []; for (const [rx, x, z] of [[0, 0, 0.475], [Math.PI / 2, 0.475, 0], [Math.PI, 0, -0.475], [-Math.PI / 2, -0.475, 0]]) { const pl = signPlane(0.78, 0.42, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e6bf5c'); gr.addColorStop(1, '#a87c26'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = '#6e4c12'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#4a3108'; c.font = '900 150px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', w / 2, h / 2 + 8); }, { metal: 0.85, r: 0.3 });
    pl.position.set(x, 1.62, z); pl.rotation.y = rx; g.add(pl); plates.push(pl); }
  g.userData.plates = plates; g.userData.top = 2.84; shadowAll(g); return g; }
// la estatua de oro: una persona de pie con el brazo en alto, toda de oro pulido (aparece al final)
function goldStatue() { const p = person({ seed: 777, hairStyle: 'short', topType: 'long' }), gold = new THREE.MeshStandardMaterial({ color: 0xffc95a, roughness: 0.18, metalness: 1 });
  p.traverse(o => { if (o.isMesh) o.material = gold; }); poseReset(p); const J = p.userData.J; J.shR.rotation.z = 2.7; J.elR.rotation.z = 0.3; J.shL.rotation.z = -0.25; J.shL.rotation.x = -0.2; J.head.rotation.x = -0.12; J.hpL.rotation.x = -0.1; J.knL.rotation.x = 0.15;
  p.scale.setScalar(1.25); return p; }
// ---------------------------------------------------------------- LA GENTE (día 3, Javi: «personas con boca y ojos, más realistas»)
// Cuerpo articulado (cadera, columna, pecho, cuello, cabeza, hombros, codos, muñecas, caderas, rodillas, tobillos), ropa y pelo variados, y una CARA
// pintada en el sombreador de la cabeza: ojos con iris, pupila y brillo que parpadean y miran, cejas, mejillas, nariz en relieve y una boca con
// labios que habla, sonríe y mastica. Sin texturas: la cara se ve nítida tanto de cerca (el rey) como a varios metros (la gente tras los cristales).
const FACE_FN = `
float fFill(float d){ float w = fwidth(d) * 0.8 + 1e-4; return 1.0 - smoothstep(-w, w, d); }
float fEll(vec2 p, vec2 r){ return (length(p / r) - 1.0) * min(r.x, r.y); }
void kwFace(inout vec3 col, inout vec3 em, inout float eyeM){
  vec3 d = normalize(vObj); if (d.z < 0.15) return;
  vec2 p = vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.)));
  // mejillas
  for (int s = 0; s < 2; s++) { float sx = s == 0 ? -1. : 1.; col = mix(col, col * vec3(1.06, 0.80, 0.80), blush * (1. - smoothstep(0.02, 0.16, length(p - vec2(0.40 * sx, -0.20))))); }
  // ojos
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? -1. : 1.; vec2 c = vec2(0.33 * sx, 0.06); vec2 r = vec2(0.17, 0.1);
    vec2 q = p - c; float ky = max(0.25, 1.0 - 0.32 * pow(q.x / r.x, 2.));
    float de = fEll(vec2(q.x, q.y / ky), r);
    float lidTop = c.y + r.y * (1.0 - 2.05 * blink) - 0.004;
    float vis = fFill(de) * fFill(p.y - lidTop);
    vec2 ic = c + vec2(gaze.x * 0.055, gaze.y * 0.03 - 0.004);
    float di = length(p - ic);
    vec3 ecol = vec3(0.93, 0.92, 0.89);
    ecol = mix(ecol, mix(eyeC * 0.45, eyeC, smoothstep(0.07, 0.025, di)), fFill(di - 0.066));
    ecol = mix(ecol, vec3(0.015), fFill(di - 0.03));
    ecol *= 1.0 - 0.25 * smoothstep(0.0, 0.05, q.y - (lidTop - c.y) + 0.05) * step(0.5, vis);   // sombra del párpado
    col = mix(col, ecol, vis); eyeM = max(eyeM, vis);
    em += vec3(0.75) * fFill(length(p - (ic + vec2(-0.02 * sx * 0.0 - 0.018, 0.024))) - 0.013) * vis;
    // pestañas / línea del párpado de arriba
    float topEdge = min(lidTop, c.y + r.y * ky * sqrt(max(0., 1. - pow(q.x / r.x, 2.))));
    float lash = fFill(abs(p.y - topEdge) - 0.011) * fFill(abs(q.x) - r.x * 1.04);
    col = mix(col, lashC, lash * 0.92);
    // línea suave de abajo
    float botEdge = c.y - r.y * ky * sqrt(max(0., 1. - pow(q.x / r.x, 2.)));
    col = mix(col, col * 0.82, fFill(abs(p.y - botEdge) - 0.006) * fFill(abs(q.x) - r.x * 0.9) * 0.6);
    // ceja
    vec2 bq = p - vec2(0.33 * sx, 0.235 + brow * 0.035);
    float by = 0.03 * (1. - pow(bq.x / 0.16, 2.)) + sx * bq.x * 0.08 * browTilt;
    float bw = 0.021 * (1. - 0.55 * smoothstep(0.0, 0.16, sx * bq.x));
    col = mix(col, browC, fFill(abs(bq.y - by) - bw) * fFill(abs(bq.x) - 0.165));
  }
  // boca
  vec2 mq = p - vec2(0., -0.335);
  float w = 0.165 + 0.035 * smile; float xn = mq.x / w;
  float yy = mq.y - smile * 0.045 * xn * xn + 0.012 * smile;
  float hh = 0.005 + 0.07 * open;
  float lipsD = fEll(vec2(mq.x, yy - 0.002), vec2(w * 1.06, hh + 0.026));
  col = mix(col, lipC, fFill(lipsD) * 0.95);
  float dm = fEll(vec2(mq.x, yy), vec2(w * 0.9, hh));
  vec3 inner = mix(vec3(0.30, 0.06, 0.07), vec3(0.9, 0.88, 0.84), smoothstep(0.3, 0.55, open) * step(hh * 0.35, yy));
  col = mix(col, inner, fFill(dm) * smoothstep(0.0, 0.08, open));
  col = mix(col, lipC * 0.45, fFill(abs(yy) - 0.005) * fFill(abs(xn) - 0.92) * (1. - smoothstep(0.02, 0.1, open)));
  // sombra bajo la nariz y en las comisuras
  col *= 1.0 - 0.12 * (1. - smoothstep(0.0, 0.06, length(p - vec2(0., -0.2))));
}`;
let FACE_MATS = [];
function faceMat(o) {
  const m = new THREE.MeshStandardMaterial({ color: o.skin, roughness: 0.52, metalness: 0 });
  const U = { blink: { value: 0 }, open: { value: 0 }, smile: { value: o.smile ?? 0.35 }, gaze: { value: new THREE.Vector2() }, brow: { value: 0 }, browTilt: { value: 0 }, blush: { value: o.blush ?? 0.22 },
    eyeC: { value: new THREE.Color(o.eye) }, browC: { value: new THREE.Color(o.brow) }, lipC: { value: new THREE.Color(o.lip) }, lashC: { value: new THREE.Color(0x1a1210) } };
  m.userData.U = U;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
    sh.fragmentShader = 'varying vec3 vObj; uniform float blink, open, smile, brow, browTilt, blush; uniform vec2 gaze; uniform vec3 eyeC, browC, lipC, lashC;\n' + FACE_FN + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n vec3 faceE = vec3(0.); float eyeM = 0.; kwFace(diffuseColor.rgb, faceE, eyeM);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.12, eyeM);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += faceE;'); };
  m.customProgramCacheKey = () => 'kwFace3';
  FACE_MATS.push(m); return m; }

// ---- piezas
const SKINS = [0xf2d3be, 0xe8c1a4, 0xd9ab8c, 0xc79473, 0xa97a5c, 0x8c5f45, 0x6b4634, 0xf6e0d0];
const HAIRC = [0x1d1512, 0x2e2018, 0x4a2f1d, 0x6b4426, 0x8c5a2e, 0xc79a5a, 0xe2c27e, 0x9a3b1c, 0x7d7d80, 0xd8d5d0];
const EYEC = [0x3b2414, 0x4d2f17, 0x5e3a1c, 0x2f6b8a, 0x4b7a45, 0x6e5a30];
const TOPC = [0xc63d3d, 0x2f5fa8, 0x3f8a5e, 0xe2b13c, 0x2b2f38, 0xe8e4dc, 0x7a4fa0, 0xd9773a, 0x5e8fb8, 0x9a2f4f, 0x33706f, 0xb7a68a, 0x1e3352];
const LEGC = [0x2a3346, 0x1f2229, 0x4a4f58, 0x6b5a45, 0x3a4a6b, 0x8a7a62, 0x23262c];
const _mc = new Map();
const matOf = (c, r = 0.85, extra = {}) => { const k = c + '|' + r + JSON.stringify(extra); if (!_mc.has(k)) _mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra })); return _mc.get(k); };
const capsG = new Map(); const capG = (r, l) => { const k = r.toFixed(3) + ',' + l.toFixed(3); if (!capsG.has(k)) { const g = new THREE.CapsuleGeometry(r, l, 6, 14); g.translate(0, -l / 2 - r * 0.15, 0); capsG.set(k, g); } return capsG.get(k); };
function pm(g, m) { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; }
// torso: perfil torneado (cintura → pecho → hombros), aplanado de delante a atrás
function torsoGeo(wW, wC, wS, h, flat = 0.64) { const P = [[0.0, 0], [wW, 0.0], [wW * 1.04, h * 0.25], [wC, h * 0.62], [wC * 1.02, h * 0.82], [wS * 0.82, h * 0.95], [wS * 0.35, h * 1.02], [0.0, h * 1.03]].map(q => new THREE.Vector2(q[0], q[1]));
  const g = new THREE.LatheGeometry(P, 28); g.scale(1, 1, flat); g.computeVertexNormals(); return g; }
// la cabeza: esfera con barbilla algo más estrecha (en unidades de cabeza; la malla se escala a metros)
let _headG = null;
function headGeo() { if (_headG) return _headG; const g = new THREE.SphereGeometry(1, 48, 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const jaw = y < -0.1 ? 1 - 0.22 * Math.min(1, (-y - 0.1) / 0.8) : 1; x *= jaw; z *= y < -0.2 ? 1 - 0.08 * Math.min(1, (-y - 0.2) / 0.7) : 1; if (z > 0.6 && y < 0.25 && y > -0.55) z += 0.02 * (1 - Math.abs(x)); p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return (_headG = g); }
// pelo: casquete (y melena, moño, coleta o rizos según el estilo)
function hairGeo(style) { const G = []; const cap = new THREE.SphereGeometry(1.07, 36, 24, 0, Math.PI * 2, 0, style === 'buzz' ? 1.25 : 1.45); cap.rotateX(-0.28); cap.translate(0, 0.06, -0.05); G.push(cap);
  if (style === 'long' || style === 'bob') { const L = style === 'long' ? 1.9 : 1.15, back = new THREE.CylinderGeometry(1.0, 1.08, L, 32, 4, true, Math.PI * 0.55, Math.PI * 0.9); back.translate(0, -L / 2 + 0.25, -0.12); G.push(back); }
  if (style === 'bun') { const b = new THREE.SphereGeometry(0.42, 18, 14); b.translate(0, 0.72, -0.72); G.push(b); }
  if (style === 'pony') { const b = new THREE.SphereGeometry(0.3, 14, 10); b.translate(0, 0.35, -1.0); G.push(b); const t = new THREE.CapsuleGeometry(0.22, 0.9, 6, 12); t.rotateX(0.35); t.translate(0, -0.3, -1.12); G.push(t); }
  if (style === 'curly') { const R = rng(7); for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, e = R() * 1.2 + 0.05, s = new THREE.SphereGeometry(0.32 + R() * 0.12, 10, 8); s.translate(Math.cos(a) * Math.cos(e) * 1.02, 0.15 + Math.sin(e) * 1.02, Math.sin(a) * Math.cos(e) * 1.02 - 0.12); G.push(s); } }
  const g = mergeGeometries(G.map(x => x.index ? x.toNonIndexed() : x)); g.computeVertexNormals(); return g; }
const _hairG = {}; const hairOf = s => _hairG[s] || (_hairG[s] = hairGeo(s));
let _hairN = null;
function hairNormal() { if (_hairN) return _hairN; const c = cnv(256, 256), g = c.getContext('2d'), R = rng(5); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) { const x = R() * 256, v = (100 + R() * 120) | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.6 + R() * 1.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (R() - 0.5) * 20, 90, x + (R() - 0.5) * 20, 170, x + (R() - 0.5) * 12, 256); g.stroke(); }
  _hairN = normalFrom(c, 3.5); _hairN.repeat.set(6, 1); return _hairN; }

// zapatilla: perfil lateral (z = a lo largo del pie, y = arriba) extruido a lo ancho con canto redondeado; marco del tobillo: el tobillo está en (0, 0, 0)
const _snk = new Map();
function sneakerGeo(k) { const key = k.toFixed(3); if (_snk.has(key)) return _snk.get(key); const s = k;
  const prof = (pts, w, bev) => { const sh = new THREE.Shape(); pts.forEach(([z, y], i) => i ? sh.lineTo(z * s, y * s) : sh.moveTo(z * s, y * s)); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, (w - 2 * bev) * s), bevelEnabled: true, bevelThickness: bev * s, bevelSize: bev * s * 0.9, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -(w - 2 * bev) * s / 2); g.rotateY(-Math.PI / 2); g.computeVertexNormals(); return g; };
  // la caña: del talón (z −0,075) a la punta (z 0,17), con el cuello a 0,03 sobre el tobillo
  const upper = prof([[-0.058, -0.046], [-0.064, -0.004], [-0.057, 0.018], [-0.04, 0.03], [-0.006, 0.022], [0.035, 0.016], [0.085, -0.008], [0.13, -0.024], [0.152, -0.034], [0.154, -0.046]], 0.096, 0.032);
  const sole = prof([[-0.084, -0.074], [-0.086, -0.05], [0.172, -0.05], [0.184, -0.058], [0.18, -0.074]], 0.106, 0.008);
  const toe = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); toe.scale(0.047 * s, 0.03 * s, 0.035 * s); toe.rotateX(Math.PI / 2); toe.translate(0, -0.045 * s, 0.15 * s);
  const laces = new THREE.BoxGeometry(0.034 * s, 0.01 * s, 0.085 * s); laces.rotateX(0.32); laces.translate(0, 0.028 * s, 0.052 * s);
  const collar = new THREE.TorusGeometry(0.042 * s, 0.012 * s, 8, 20); collar.rotateX(Math.PI / 2 - 0.25); collar.scale(1.05, 1, 1.25); collar.translate(0, 0.036 * s, -0.022 * s);
  const r = { upper, sole, toe, laces, collar }; _snk.set(key, r); return r; }
let _knitN = null;
function knitNormal() { if (_knitN) return _knitN; const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) for (let y = 0; y < 256; y += 6) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, '#404040'); gr.addColorStop(0.5, '#d0d0d0'); gr.addColorStop(1, '#404040'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + 4, y + 3, 3.6, 3.2, 0, 0, 7); g.fill(); }
  _knitN = normalFrom(c, 2.2); _knitN.repeat.set(8, 3); return _knitN; }
// ---- una persona. o: { h, skin, hair:{style,color}, top, topType:'tee'|'long'|'coat'|'apron'|'chef'|'vet'|'king', legs, skirt, shoes, eye, female, seed }
// miembro torneado (cilindro con radios distintos y casquetes redondos): cuelga hacia −y desde la articulación
const _limbG = new Map();
function limbG(r0, r1, L) { const key = [r0, r1, L].map(x => x.toFixed(4)).join(','); if (_limbG.has(key)) return _limbG.get(key);
  const P = [], n = 7; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * (1 - i / n); P.push(new THREE.Vector2(r0 * Math.cos(a), r0 * Math.sin(a))); }
  P.push(new THREE.Vector2(r0, 0)); for (let i = 1; i <= 6; i++) { const u = i / 6, r = r0 + (r1 - r0) * u + Math.sin(u * Math.PI) * (r0 - r1) * 0.25; P.push(new THREE.Vector2(r, -L * u)); }
  for (let i = 1; i <= n; i++) { const a = -Math.PI / 2 * i / n; P.push(new THREE.Vector2(r1 * Math.cos(a), -L + r1 * Math.sin(a))); }
  const g = new THREE.LatheGeometry(P.map(v => new THREE.Vector2(Math.max(v.x, 1e-4), v.y)), 18); g.computeVertexNormals(); _limbG.set(key, g); return g; }
function person(o = {}) {
  const R = rng(o.seed ?? 1), h = o.h ?? (o.female ? 1.64 + R() * 0.1 : 1.73 + R() * 0.12), k = h / 1.72;
  const skin = o.skin ?? pick(R, SKINS), hairC = o.hairC ?? pick(R, HAIRC), top = o.top ?? pick(R, TOPC), legs = o.legs ?? pick(R, LEGC), shoes = o.shoes ?? pick(R, [0x1b1b1d, 0x3b2a20, 0xe8e6e0, 0x5a4636]);
  const style = o.hat === 'beanie' ? 'buzz' : o.hairStyle ?? (o.female ? pick(R, ['long', 'bob', 'bun', 'pony', 'curly', 'long']) : pick(R, ['short', 'short', 'buzz', 'curly', 'short', 'bald']));
  const topEff = ['vet', 'chef'].includes(o.topType) ? 0xf6f6f2 : top; const mSkin = matOf(skin, 0.55), mTop = matOf(topEff, 0.8), mTop2 = matOf(new THREE.Color(topEff).multiplyScalar(0.8).getHex(), 0.8), mLegs = matOf(legs, 0.82), mShoe = matOf(shoes, 0.45), mSole = matOf(0x2a2622, 0.7), mHair = matOf(hairC, 0.55, { normalMap: hairNormal(), normalScale: new THREE.Vector2(0.9, 0.9) });
  const root = new THREE.Group(), J = {}; root.userData = { J, k, h, seed: o.seed ?? 1, R, o, phase: R() * 100 };
  const jt = (name, parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[name] = g; return g; };
  const F = o.female ? 1 : 0;
  const pel = jt('pelvis', root, 0, 0.9 * k, 0), spine = jt('spine', pel, 0, 0.0, 0), chest = jt('chest', spine, 0, 0.27 * k, 0), neck = jt('neck', chest, 0, 0.19 * k, 0), head = jt('head', neck, 0, 0.07 * k, 0);
  root.userData.base = { pelY: 0.9 * k };
  // tronco: cadera → cintura → pecho → hombros caídos → base del cuello (un solo torneado, aplanado)
  const prof = [[0.0, -0.06], [0.13 + 0.015 * F, -0.06], [0.138 + 0.02 * F, 0.02], [0.123 - 0.008 * F, 0.13], [0.142 + 0.006 * F, 0.27], [0.15, 0.36], [0.128 - 0.012 * F, 0.425], [0.075, 0.46], [0.045, 0.47], [0.0, 0.47]];
  const tg = new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0] * k, q[1] * k)), 32); tg.scale(1, 1, 0.68); tg.computeVertexNormals(); const torso = pm(tg, mTop); spine.add(torso);
  // cinturón y cuello de la camisa
  if (!['vet', 'chef', 'king', 'coat'].includes(o.topType) && !o.skirt) { const belt = pm(new THREE.CylinderGeometry(0.137 * k, 0.139 * k, 0.03 * k, 32, 1, true), matOf(0x2a2420, 0.5)); belt.scale.z = 0.68; belt.position.y = 0.02 * k; spine.add(belt); }
  const col = pm(new THREE.TorusGeometry(0.05 * k, 0.012 * k, 8, 24), mTop2); col.rotation.x = Math.PI / 2; col.position.y = 0.455 * k; spine.add(col);
  if (o.hood) { // sudadera: capucha caída sobre la espalda, cuello grueso, cordones, bolsillo canguro y la goma de abajo
    const col2 = pm(new THREE.TorusGeometry(0.068 * k, 0.026 * k, 10, 28), mTop); col2.rotation.x = Math.PI / 2 + 0.12; col2.scale.set(1, 0.85, 1); col2.position.set(0, 0.452 * k, -0.008 * k); spine.add(col2);
    const hb = pm(new THREE.SphereGeometry(1, 22, 16), mTop); hb.scale.set(0.115 * k, 0.085 * k, 0.06 * k); hb.position.set(0, 0.405 * k, -0.1 * k); hb.rotation.x = 0.35; spine.add(hb);
    const hb2 = pm(new THREE.SphereGeometry(1, 18, 12), mTop2); hb2.scale.set(0.085 * k, 0.05 * k, 0.03 * k); hb2.position.set(0, 0.43 * k, -0.135 * k); hb2.rotation.x = 0.6; spine.add(hb2);
    const mStr = matOf(o.stringC ?? 0xf1ece0, 0.6); for (const sx of [-1, 1]) { const st = pm(new THREE.CylinderGeometry(0.0035 * k, 0.0035 * k, 0.14 * k, 6), mStr); st.position.set(sx * 0.028 * k, 0.37 * k, 0.083 * k); st.rotation.x = -0.12; spine.add(st);
      const tip = pm(new THREE.CylinderGeometry(0.005 * k, 0.005 * k, 0.018 * k, 8), matOf(0xb8b8b8, 0.3, { metalness: 0.8 })); tip.position.set(sx * 0.028 * k, 0.295 * k, 0.092 * k); spine.add(tip); }
    const pk = rboxM(0.2 * k, 0.11 * k, 0.012 * k, 0.004 * k, mTop2, 2); pk.position.set(0, 0.085 * k, 0.093 * k); pk.rotation.x = -0.06; spine.add(pk);
    const wb = pm(new THREE.CylinderGeometry(0.14 * k, 0.137 * k, 0.045 * k, 32, 1, true), mTop2); wb.scale.z = 0.7; wb.position.y = -0.035 * k; spine.add(wb); }
  // pierna de los pantalones arriba (la cadera)
  const hip = pm(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), mLegs); hip.scale.set((0.135 + 0.015 * F) * k, 0.12 * k, 0.095 * k); hip.position.y = -0.03 * k; pel.add(hip);
  const nk = pm(new THREE.CylinderGeometry(0.04 * k, 0.046 * k, 0.12 * k, 16), mSkin); nk.position.y = 0.02 * k; neck.add(nk);
  // cabeza (grande, estilo animación: la cara se lee de lejos), nariz, orejas y pelo
  const HS = [0.112 * k, 0.136 * k, 0.122 * k], HY = 0.11 * k;
  const fm = faceMat({ skin, eye: o.eye ?? pick(R, EYEC), brow: new THREE.Color(hairC).multiplyScalar(0.7).getHex(), lip: new THREE.Color(skin).lerp(new THREE.Color(0xb4555a), 0.55).getHex(), blush: o.female ? 0.28 : 0.15 });
  const hd = pm(headGeo(), fm); hd.scale.set(...HS); hd.position.y = HY; head.add(hd);
  const nose = pm(new THREE.SphereGeometry(1, 16, 12), mSkin); nose.scale.set(0.0145 * k, 0.024 * k, 0.018 * k); nose.position.set(0, HY - 0.016 * k, HS[2] * 0.955); nose.rotation.x = -0.3; head.add(nose);
  for (const s of [-1, 1]) { const ear = pm(new THREE.SphereGeometry(1, 12, 10), mSkin); ear.scale.set(0.013 * k, 0.032 * k, 0.022 * k); ear.position.set(s * HS[0] * 0.97, HY - 0.005 * k, -0.005 * k); head.add(ear); }
  if (style !== 'bald') { const hr = pm(hairOf(style), mHair); hr.scale.set(...HS); hr.position.y = HY; head.add(hr); }
  // brazos (hombro algo metido en el tronco; manga corta o larga)
  const longSleeve = ['long', 'coat', 'chef', 'vet', 'king'].includes(o.topType);
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    const sh = jt('sh' + n, chest, s * (0.132 + 0.008 * (1 - F)) * k, 0.128 * k, 0); const shp = pm(new THREE.SphereGeometry(0.042 * k, 16, 12), mTop); sh.add(shp);
    const up = pm(limbG(0.041 * k, 0.033 * k, 0.26 * k), longSleeve ? mTop : mSkin); sh.add(up);
    if (!longSleeve) { const sl = pm(limbG(0.047 * k, 0.044 * k, 0.1 * k), mTop); sh.add(sl); }
    const el = jt('el' + n, sh, 0, -0.27 * k, 0); const fo = pm(limbG(0.034 * k, 0.026 * k, 0.23 * k), longSleeve ? mTop : mSkin); el.add(fo);
    if (o.hood) { const cf = pm(new THREE.CylinderGeometry(0.029 * k, 0.028 * k, 0.045 * k, 16), mTop2); cf.position.y = -0.215 * k; el.add(cf); }
    const wr = jt('wr' + n, el, 0, -0.24 * k, 0); const hand = pm(new THREE.SphereGeometry(1, 14, 10), mSkin); hand.scale.set(0.03 * k, 0.05 * k, 0.017 * k); hand.position.y = -0.04 * k; wr.add(hand);
    const th = pm(limbG(0.01 * k, 0.008 * k, 0.035 * k), mSkin); th.position.set(-s * 0.02 * k, -0.012 * k, 0.012 * k); th.rotation.z = s * 0.7; wr.add(th);
    sh.rotation.z = s * 0.06; el.rotation.x = -0.12; }
  // piernas (muslo y pierna torneados; zapato con suela)
  const bg = o.baggy ?? 1, mHem = matOf(new THREE.Color(legs).multiplyScalar(0.82).getHex(), 0.85), mSoleW = matOf(o.soleC ?? 0xf2efe8, 0.6), mLace = matOf(o.laceC ?? 0xf4f2ee, 0.7);
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    const hp = jt('hp' + n, pel, s * 0.075 * k, -0.04 * k, 0); const th = pm(limbG(0.072 * k * bg, 0.05 * k * (1 + (bg - 1) * 1.3), 0.4 * k), o.skirt ? mSkin : mLegs); hp.add(th);
    const kn = jt('kn' + n, hp, 0, -0.42 * k, 0); const sn = pm(limbG(0.05 * k * (1 + (bg - 1) * 1.3), 0.034 * k * (1 + (bg - 1) * 2.4), 0.38 * k), o.shorts || o.skirt ? mSkin : mLegs); kn.add(sn);
    if (bg > 1.05) { const hem = pm(new THREE.TorusGeometry(0.034 * k * (1 + (bg - 1) * 2.4), 0.007 * k, 6, 20), mHem); hem.rotation.x = Math.PI / 2; hem.position.y = -0.37 * k; kn.add(hem); }
    const an = jt('an' + n, kn, 0, -0.41 * k, 0);
    if (o.skate) { // zapatillas de patinar (perfil de verdad extruido: talón, cuello acolchado, lengüeta, puntera), suela blanca gruesa con la puntera de goma y cordones
      const SG = sneakerGeo(k); const up = pm(SG.upper, mShoe); an.add(up); const so = pm(SG.sole, mSoleW); an.add(so); const tc = pm(SG.toe, mSoleW); an.add(tc); const ln = pm(SG.laces, mLace); an.add(ln);
      const cl = pm(SG.collar, matOf(new THREE.Color(shoes).multiplyScalar(0.8).getHex(), 0.7)); an.add(cl); }
    else { const shoe = pm(new THREE.SphereGeometry(1, 18, 12), mShoe); shoe.scale.set(0.045 * k, 0.042 * k, 0.115 * k); shoe.position.set(0, -0.015 * k, 0.04 * k); an.add(shoe);
      const sole = pm(new THREE.BoxGeometry(0.085 * k, 0.018 * k, 0.24 * k), mSole); sole.position.set(0, -0.045 * k, 0.04 * k); an.add(sole); } }
  root.userData.soleY = (o.skate ? 0.081 : 0.054) * k; root.userData.toeZ = (o.skate ? 0.048 : 0.04) * k;
  // falda, delantal, bata, chaqueta de cocinero, capa de rey
  if (o.skirt) { const sk = pm(new THREE.CylinderGeometry(0.135 * k, 0.21 * k, 0.4 * k, 28, 1, true), matOf(o.skirt, 0.85, { side: THREE.DoubleSide })); sk.scale.z = 0.8; sk.position.y = -0.2 * k; pel.add(sk); }
  if (o.topType === 'apron' || o.topType === 'chef') { const ap = pm(new THREE.BoxGeometry(0.27 * k, 0.6 * k, 0.01 * k), matOf(o.apron ?? 0xf4f1ea, 0.9)); ap.position.set(0, -0.08 * k, 0.122 * k); spine.add(ap); }
  if (o.topType === 'vet' || o.topType === 'coat' || o.topType === 'chef') { const cc = o.topType === 'coat' ? top : 0xf6f6f2, coat = pm(new THREE.CylinderGeometry(0.15 * k, 0.2 * k, 0.48 * k, 28, 1, true), matOf(cc, 0.85, { side: THREE.DoubleSide })); coat.scale.z = 0.72; coat.position.y = -0.2 * k; spine.add(coat);
    if (o.topType === 'vet') { const st = pm(new THREE.TorusGeometry(0.07 * k, 0.006 * k, 8, 24, Math.PI * 1.2), matOf(0x2a2c30, 0.4)); st.rotation.set(Math.PI / 2 + 0.35, 0, Math.PI * 0.9); st.position.set(0, 0.18 * k, 0.06 * k); chest.add(st); } }
  if (o.topType === 'king') { const cape = pm(new THREE.CylinderGeometry(0.17 * k, 0.4 * k, 1.2 * k, 32, 6, true, Math.PI * 0.62, Math.PI * 0.76), matOf(0x8e1424, 0.62, { side: THREE.DoubleSide })); cape.position.set(0, -0.4 * k, -0.03 * k); chest.add(cape);
    const fur = pm(new THREE.TorusGeometry(0.15 * k, 0.04 * k, 10, 32), matOf(0xf4f0e6, 0.95)); fur.rotation.x = Math.PI / 2; fur.scale.set(1, 0.78, 1); fur.position.y = 0.17 * k; chest.add(fur);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, sp = pm(new THREE.SphereGeometry(0.011 * k, 6, 5), matOf(0x111111, 0.6)); sp.position.set(Math.cos(a) * 0.15 * k * 1.18, 0.18 * k, Math.sin(a) * 0.15 * k * 0.92); chest.add(sp); }
    const cr = crown(k * 1.12); cr.position.y = HY + HS[1] * 0.9; head.add(cr); root.userData.crown = cr; }
  if (o.hat === 'chef') { const hb = pm(new THREE.CylinderGeometry(0.115 * k, 0.115 * k, 0.12 * k, 24), matOf(0xf7f7f3, 0.9)); hb.position.y = HY + HS[1] * 0.85; head.add(hb); const pf = pm(new THREE.SphereGeometry(0.15 * k, 18, 12), matOf(0xf7f7f3, 0.9)); pf.scale.y = 0.6; pf.position.y = HY + HS[1] * 0.85 + 0.1 * k; head.add(pf); }
  if (o.hat === 'band') { const b = pm(new THREE.TorusGeometry(HS[0] * 1.03, 0.013 * k, 8, 32), matOf(0xf2f0ea, 0.8)); b.rotation.x = Math.PI / 2 - 0.25; b.scale.z = HS[2] / HS[0]; b.position.set(0, HY + HS[1] * 0.4, -0.01 * k); head.add(b); }
  if (o.hat === 'beanie') { const mB = matOf(o.hatC ?? 0xd9a030, 0.92, { normalMap: knitNormal(), normalScale: new THREE.Vector2(0.8, 0.8) });
    const cap = pm(new THREE.SphereGeometry(1.14, 32, 18, 0, Math.PI * 2, 0, 1.55), mB); cap.scale.set(...HS); cap.scale.y *= 1.06; cap.rotation.x = -0.3; cap.position.set(0, HY + 0.012 * k, -0.012 * k); head.add(cap);
    const cuff = pm(new THREE.CylinderGeometry(1.155, 1.165, 0.36, 32, 1, true), mB); cuff.scale.set(...HS); cuff.rotation.x = -0.3; cuff.position.set(0, HY + 0.035 * k, -0.002 * k); head.add(cuff);
    root.userData.hatM = mB; }
  if (o.hat === 'capB') { const mC = matOf(o.hatC ?? 0x22344f, 0.7);
    const dome = pm(new THREE.SphereGeometry(1.08, 28, 14, 0, Math.PI * 2, 0, 1.3), mC); dome.scale.set(...HS); dome.rotation.x = 0.12; dome.position.set(0, HY + 0.01 * k, 0); head.add(dome);
    const brim = rboxM(0.17 * k, 0.012 * k, 0.11 * k, 0.005 * k, mC, 2); brim.position.set(0, HY + 0.045 * k, -0.17 * k); brim.rotation.x = -0.25; head.add(brim);
    const btn = pm(new THREE.SphereGeometry(0.012 * k, 10, 8), mC); btn.position.set(0, HY + HS[1] * 1.07, 0.01 * k); head.add(btn); }
  root.userData.face = fm; root.userData.headMesh = hd; root.userData.HS = HS;
  return root; }
// corona del rey: aro de oro con puntas, gemas y terciopelo dentro
function crown(k = 1) { const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffc84a, roughness: 0.22, metalness: 1 }), gem = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.05, metalness: 0.2, emissive: c, emissiveIntensity: 0.35 });
  const band = pm(new THREE.CylinderGeometry(0.1 * k, 0.095 * k, 0.05 * k, 40, 1, true), gold); band.material.side = THREE.DoubleSide; g.add(band);
  const vel = pm(new THREE.SphereGeometry(0.093 * k, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), matOf(0x7a0f22, 0.7)); vel.position.y = 0.0; vel.scale.y = 0.75; g.add(vel);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, sp = pm(new THREE.ConeGeometry(0.018 * k, 0.07 * k, 10), gold); sp.position.set(Math.sin(a) * 0.1 * k, 0.055 * k, Math.cos(a) * 0.1 * k); g.add(sp);
    const ball = pm(new THREE.SphereGeometry(0.011 * k, 10, 8), gold); ball.position.set(Math.sin(a) * 0.1 * k, 0.095 * k, Math.cos(a) * 0.1 * k); g.add(ball);
    const gm = pm(new THREE.SphereGeometry(0.011 * k, 12, 8), gem(i % 2 ? 0xd0102a : 0x1060d0)); gm.position.set(Math.sin(a + 0.39) * 0.101 * k, 0.0, Math.cos(a + 0.39) * 0.101 * k); g.add(gm); }
  return g; }

// ---- poses y gestos (todo por ángulos de las articulaciones; t en segundos)
const _P = { blink: 0 };
function blinkAt(t, ph) { const u = (t + ph) % 3.7; return u < 0.12 ? Math.sin(u / 0.12 * Math.PI) : 0; }
function talkAt(t, ph, k = 1) { const s = Math.sin(t * 15 + ph) * 0.5 + 0.5, s2 = Math.sin(t * 9.3 + ph * 2) * 0.5 + 0.5; return k * Math.max(0, s * s2 * 1.3 - 0.15); }
// postura base: de pie, quieto, respirando; mirada a un punto (cabeza y ojos)
function poseReset(p) { const J = p.userData.J; for (const n in J) { const j = J[n]; j.rotation.set(0, 0, 0); } J.pelvis.position.y = p.userData.base.pelY;
  J.shL.rotation.z = -0.06; J.shR.rotation.z = 0.06; J.elL.rotation.x = -0.12; J.elR.rotation.x = -0.12; }
function faceAt(p, t, o = {}) { const U = p.userData.face.userData.U, ph = p.userData.phase; U.blink.value = o.blink ?? blinkAt(t, ph); U.open.value = o.open ?? (o.talk ? talkAt(t, ph, o.talk) : 0); U.smile.value = o.smile ?? 0.35;
  U.gaze.value.set(o.gx ?? Math.sin(t * 0.37 + ph) * 0.25, o.gy ?? 0); U.brow.value = o.brow ?? 0; U.browTilt.value = o.tilt ?? 0; }
function breathe(p, t) { const J = p.userData.J, ph = p.userData.phase; J.chest.rotation.x = Math.sin(t * 1.6 + ph) * 0.015; J.head.rotation.y = Math.sin(t * 0.31 + ph) * 0.12; J.head.rotation.x = Math.sin(t * 0.23 + ph * 1.3) * 0.04; }
// sentado en una silla (altura del asiento ≈ 0,46): caderas a 90°, rodillas a 90°
function poseSit(p, lean = 0.08) { const J = p.userData.J, k = p.userData.k; J.pelvis.position.y = 0.47 * k; J.hpL.rotation.x = J.hpR.rotation.x = -Math.PI / 2 + 0.05; J.knL.rotation.x = J.knR.rotation.x = Math.PI / 2 - 0.05; J.spine.rotation.x = lean; J.hpL.rotation.z = -0.05; J.hpR.rotation.z = 0.05; }
// andar: piernas y brazos en vaivén (fase en metros recorridos)
function poseWalk(p, s, amp = 1) { const J = p.userData.J, k = p.userData.k, a = Math.sin(s * 2.6) * 0.42 * amp, b = Math.max(0, -Math.sin(s * 2.6 - 0.6)) * 0.7 * amp, b2 = Math.max(0, Math.sin(s * 2.6 - 0.6 + Math.PI)) * 0.7 * amp;
  J.hpL.rotation.x = a; J.hpR.rotation.x = -a; J.knL.rotation.x = b2; J.knR.rotation.x = b; J.shL.rotation.x = -a * 0.7; J.shR.rotation.x = a * 0.7; J.elL.rotation.x = -0.25; J.elR.rotation.x = -0.25;
  J.pelvis.position.y = p.userData.base.pelY + Math.abs(Math.sin(s * 2.6)) * 0.02 * k; J.chest.rotation.y = a * 0.12; }
// llevar la mano a la boca (comer con palillos, morder un pastel): k = 0 abajo … 1 en la boca
function poseEat(p, side, k) { const J = p.userData.J, sh = J['sh' + side], el = J['el' + side], s = side === 'L' ? -1 : 1; sh.rotation.x = -0.35 - 0.55 * k; sh.rotation.z = s * (0.15 + 0.15 * k); el.rotation.x = -1.2 - 1.05 * k; el.rotation.y = -s * 0.4 * k; }
// saludar con la mano (los que ven la cámara)
function poseWave(p, side, t, k = 1) { const J = p.userData.J, sh = J['sh' + side], el = J['el' + side], s = side === 'L' ? -1 : 1; sh.rotation.z = s * (0.08 + 2.5 * k); sh.rotation.x = -0.2 * k; el.rotation.x = 0; el.rotation.z = s * (0.35 + 0.35 * Math.sin(t * 9)) * k; }
// brazos sobre una mesa o mostrador (trabajar): manos delante a la altura del pecho
function poseWork(p, t, amp = 1) { const J = p.userData.J, ph = p.userData.phase; for (const [n, s] of [['L', -1], ['R', 1]]) { J['sh' + n].rotation.x = -0.75 + Math.sin(t * 4 + ph + s) * 0.08 * amp; J['sh' + n].rotation.z = s * 0.18; J['el' + n].rotation.x = -1.0 + Math.sin(t * 6 + ph + s * 2) * 0.12 * amp; J['el' + n].rotation.y = s * 0.35; } J.spine.rotation.x = 0.12; J.head.rotation.x = 0.25; }
function lookAtP(p, target, k = 1) { const J = p.userData.J; p.updateMatrixWorld(true); const lp = J.neck.worldToLocal(target.clone()); const yaw = Math.atan2(lp.x, lp.z), pitch = -Math.atan2(lp.y - 0.1, Math.hypot(lp.x, lp.z));
  J.head.rotation.y = clamp(yaw, -1.0, 1.0) * k; J.head.rotation.x = clamp(pitch, -0.5, 0.5) * k; }

// brazo con cinemática inversa de dos huesos: lleva la mano (muñeca) a un punto del mundo; el codo se dobla hacia abajo y atrás
const _q1 = new THREE.Quaternion(), _q2b = new THREE.Quaternion(), _yA = new THREE.Vector3(0, -1, 0), _yU = new THREE.Vector3(0, 1, 0);
function reachTo(p, side, target, k = 1, pole = new THREE.Vector3(0, -1, -0.4)) { if (k <= 0.001) return; const J = p.userData.J, sh = J['sh' + side], el = J['el' + side], kk = p.userData.k;
  p.updateMatrixWorld(true); const d = J.chest.worldToLocal(target.clone()).sub(sh.position), L1 = 0.27 * kk, L2 = 0.28 * kk; let D = d.length(); if (D < 1e-4) return;
  D = Math.min(D, (L1 + L2) * 0.995); const dir = d.clone().normalize(), cosA = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), A = Math.acos(cosA);
  const n = new THREE.Vector3().crossVectors(dir, pole).normalize(); if (n.lengthSq() < 1e-6) n.set(1, 0, 0); const u = dir.clone().applyAxisAngle(n, A);
  _q1.setFromUnitVectors(_yA, u); const t1 = d.clone().applyQuaternion(_q1.clone().invert()); const psi = Math.atan2(t1.x, t1.z); _q2b.setFromAxisAngle(_yU, psi);
  const qs = _q1.clone().multiply(_q2b), cosE = clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1), bend = Math.PI - Math.acos(cosE);
  if (k >= 0.999) { sh.quaternion.copy(qs); el.rotation.set(-bend, 0, 0); } else { sh.quaternion.slerp(qs, k); el.rotation.x = lerp(el.rotation.x, -bend, k); el.rotation.y *= 1 - k; el.rotation.z *= 1 - k; } }
// ---------------------------------------------------------------- «La sombra»: ANDAR SIN QUE PATINEN LOS PIES y posturas de miedo.
// walkPose(p, ph, amp): ph en ciclos (1 ciclo = 2 pasos); el pie de apoyo barre ≈ 0,53·amp m por paso, así que la fase se saca de la distancia andada:
// ph = distancia / (1,05·amp). En three.js la flexión de cadera (muslo adelante) es rotation.x negativa; la de rodilla, positiva.
const STRIDE = 1.05;
function walkPose(p, ph, amp = 1) { const J = p.userData.J, k = p.userData.k, TAU = Math.PI * 2;
  for (const [n, o] of [['L', 0], ['R', 0.5]]) { const u = ((ph + o) % 1 + 1) % 1;
    const hip = 0.42 * Math.cos(TAU * u) + 0.06;                                            // + = muslo adelante
    const knee = u < 0.6 ? 0.1 + 0.16 * Math.sin(Math.PI * u / 0.6) : 0.12 + 1.0 * Math.sin(Math.PI * (u - 0.6) / 0.4);
    const ank = u < 0.12 ? -0.22 * (1 - u / 0.12) : (u > 0.42 && u < 0.62 ? 0.38 * Math.sin(Math.PI * (u - 0.42) / 0.2) : 0);
    J['hp' + n].rotation.x = -hip * amp; J['kn' + n].rotation.x = knee * amp; J['an' + n].rotation.x = ank * amp; }
  J.pelvis.position.y = p.userData.base.pelY - 0.03 * k * amp + 0.018 * k * amp * Math.cos(TAU * 2 * ph);
  J.pelvis.rotation.y = 0.07 * amp * Math.cos(TAU * ph); J.chest.rotation.y = -0.09 * amp * Math.cos(TAU * ph); J.spine.rotation.z = 0.025 * amp * Math.sin(TAU * ph);
  J.shL.rotation.x = 0.3 * amp * Math.cos(TAU * ph); J.shR.rotation.x = -0.3 * amp * Math.cos(TAU * ph); J.elL.rotation.x = J.elR.rotation.x = -0.22 - 0.12 * amp;
  J.shL.rotation.z = -0.07; J.shR.rotation.z = 0.07; }
// encogido de miedo: rodillas dobladas, brazos cruzados sobre la cabeza, cabeza baja (k = 0…1)
function poseCower(p, k) { const J = p.userData.J, kk = p.userData.k;
  J.pelvis.position.y -= 0.3 * kk * k; J.hpL.rotation.x += -0.95 * k; J.hpR.rotation.x += -0.8 * k; J.knL.rotation.x += 1.6 * k; J.knR.rotation.x += 1.45 * k; J.anL.rotation.x += -0.55 * k; J.anR.rotation.x += -0.5 * k;
  J.spine.rotation.x += 0.42 * k; J.chest.rotation.x += 0.2 * k; J.neck.rotation.x += 0.3 * k; J.head.rotation.x += 0.25 * k;
  J.shL.rotation.x += -2.45 * k; J.shR.rotation.x += -2.35 * k; J.shL.rotation.z += -0.35 * k; J.shR.rotation.z += 0.35 * k; J.elL.rotation.x += -1.75 * k; J.elR.rotation.x += -1.8 * k; J.elL.rotation.y += 0.5 * k; J.elR.rotation.y += -0.5 * k; }
// sobresalto: hombros arriba, brazos a medio subir delante del pecho, cabeza atrás
function poseStartle(p, k) { const J = p.userData.J; J.shL.rotation.z += -0.12 * k; J.shR.rotation.z += 0.12 * k; J.shL.rotation.x += -0.75 * k; J.shR.rotation.x += -0.7 * k; J.elL.rotation.x += -1.35 * k; J.elR.rotation.x += -1.3 * k;
  J.chest.rotation.x += -0.1 * k; J.head.rotation.x += -0.18 * k; J.spine.rotation.x += -0.06 * k; }
// temblor (ruido rápido y pequeño en pecho, brazos y cabeza)
function shake(p, t, k) { if (k <= 0.001) return; const J = p.userData.J, n = (a, b) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 1.73 + b * 2.1) * 0.4;
  J.chest.rotation.z += 0.025 * k * n(41, 1); J.chest.rotation.x += 0.02 * k * n(37, 2); J.head.rotation.y += 0.04 * k * n(29, 3); J.shL.rotation.x += 0.05 * k * n(47, 4); J.shR.rotation.x += 0.05 * k * n(43, 5); J.pelvis.position.y += 0.004 * k * n(53, 6); }
// respiración marcada (pecho y hombros), k = intensidad
function breath(p, t, k, f = 1.2) { const J = p.userData.J, s = Math.sin(t * f * Math.PI * 2); J.chest.rotation.x += -0.035 * k * s; J.shL.rotation.z += -0.03 * k * s; J.shR.rotation.z += 0.03 * k * s; J.neck.rotation.x += 0.02 * k * s; }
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
// ---------------------------------------------------------------- «Intento 200»: LA PLAZA (una plaza de una ciudad española donde se patina; metros, y arriba)
// Arriba, una terraza de losas a 1,2 m; la escalera de 8 escalones (7 huellas de 0,38 m) baja hacia +x hasta la plaza de abajo, con una barandilla en el
// centro y bordillos de granito inclinados a los lados («hubbas»); a los lados, el muro de la terraza con su albardilla y un banco corrido de granito abajo.
// Farolas de hierro, plátanos con alcorque, bancos, papeleras y bolardos; alrededor, bloques de pisos con revoco de colores, persianas a medio bajar,
// balcones con barandilla de hierro, aparatos de aire, y en los bajos, persianas metálicas, un bar con toldo y una farmacia con su cruz verde.
// El chaval va por la terraza hacia +x por la línea z = PZ.LINE, salta la escalera entera y cae en la plaza de abajo.
const PZ = { H: 1.2, N: 8, TR: 0.38, W: 4.0, HW: 0.55, LINE: -1.8 };
PZ.R = PZ.H / PZ.N; PZ.X1 = PZ.TR * (PZ.N - 1);                           // contrahuella 0,15 m; la escalera acaba en x = 2,66
const HUBBA = x => PZ.H + 0.35 - 0.46 * x;                                // altura de arriba de los bordillos inclinados
// altura del suelo en (x, z): terraza, escalones, bordillos inclinados o plaza de abajo
function groundY(x, z) { const az = Math.abs(z);
  if (az < PZ.W) { if (x < 0) return PZ.H; if (x < PZ.X1) return PZ.H - PZ.R * (Math.floor(x / PZ.TR) + 1); return 0; }
  if (az < PZ.W + PZ.HW && x > -0.25 && x < PZ.X1 + 0.65) return Math.max(x < 0 ? PZ.H : 0, HUBBA(x));
  if (x < 0 && az < 11) return PZ.H; return 0; }
const PM = {};      // materiales de la plaza
// granito claro con grano (negro, blanco, rosado) y su relieve; s = metros que ocupa el lienzo
function graniteCanvases(base, seed, W2 = 512, dens = 1) { const R = rng(seed), c = cnv(W2, W2), h = cnv(W2, W2), g = c.getContext('2d'), gh = h.getContext('2d'), N = noise2(R, 128, 128, 5), id = g.createImageData(W2, W2), ih = gh.createImageData(W2, W2);
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const n = N[((y >> 2) % 128) * 128 + ((x >> 2) % 128)], i = (y * W2 + x) * 4, k = 0.9 + n * 0.2 + (R() - 0.5) * 0.05;
    id.data[i] = base[0] * k; id.data[i + 1] = base[1] * k; id.data[i + 2] = base[2] * k; id.data[i + 3] = 255; ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = 120 + n * 50; ih.data[i + 3] = 255; }
  const cols = [[38, 37, 38], [62, 60, 58], [236, 233, 228], [196, 168, 158], [112, 108, 104], [24, 24, 26]];
  for (let j = 0; j < 14000 * dens; j++) { const x0 = Math.floor(R() * W2), y0 = Math.floor(R() * W2), r = R() < 0.8 ? 1 : 2, cc = cols[Math.floor(R() * cols.length)], a = 0.55 + R() * 0.45, up = R() < 0.5 ? 40 : -30;
    for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r + (R() < 0.4 ? 1 : 0); dx++) { const x = (x0 + dx) % W2, y = (y0 + dy) % W2, i = (y * W2 + x) * 4;
      for (let q = 0; q < 3; q++) id.data[i + q] = id.data[i + q] * (1 - a) + cc[q] * a; ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = clamp(ih.data[i] + up, 0, 255); } }
  g.putImageData(id, 0, 0); gh.putImageData(ih, 0, 0); return [c, h]; }
// losas grandes (plaza): piezas de 0,6 × 0,4 m en hiladas con junta, cada una de un tono, con grano y alguna mancha
function slabCanvases(base, seed, W2 = 1024, nx = 4, ny = 6) { const [c0, h0] = tileCanvases(base, seed, W2, nx, ny, 5), R = rng(seed + 3), g = c0.getContext('2d');
  for (let j = 0; j < 22000; j++) { const v = R() < 0.5 ? 60 + R() * 30 : 200 + R() * 40; g.fillStyle = `rgba(${v | 0},${v | 0},${(v * 0.98) | 0},${0.25 + R() * 0.35})`; g.fillRect(R() * W2, R() * W2, 1 + R() * 1.6, 1 + R() * 1.6); }
  for (let j = 0; j < 9; j++) { const x = R() * W2, y = R() * W2, r = 20 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,64,58,0.16)'); gr.addColorStop(1, 'rgba(70,64,58,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return [c0, h0]; }
// caja con las coordenadas de textura en metros (s = metros por repetición) para que el granito no se estire en las piezas largas
function gbox(w, h, d, m, x = 0, y = 0, z = 0, s = 1) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], o = hash(x * 3.1 + z * 7.7 + y) * 3;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / s + o, uv.getY(i) * dims[f][1] / s + o * 0.7); }
  const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; }
function plazaMats() {
  { const [c, h] = graniteCanvases([178, 174, 168], 41); PM.granite = texMat(c, h, [1, 1], { r: 0.78, ns: 0.45 }); }
  { const [c, h] = graniteCanvases([150, 146, 142], 43, 512, 1.3); PM.graniteD = texMat(c, h, [1, 1], { r: 0.82, ns: 0.5 }); }
  { const [c, h] = slabCanvases([196, 188, 176], 45); PM.slab = texMat(c, h, [1, 1], { r: 0.86, ns: 0.6 }); }
  { const [c, h] = slabCanvases([186, 180, 170], 47, 1024, 5, 5); PM.slabT = texMat(c, h, [1, 1], { r: 0.86, ns: 0.6 }); }
  PM.wax = stdM(0x4a4642, 0.32);                                                                       // la cera de los patinadores oscurece y abrillanta los cantos
  PM.steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.28, metalness: 0.92 }); PM.steelD = new THREE.MeshStandardMaterial({ color: 0x8d9196, roughness: 0.4, metalness: 0.85 });
  PM.iron = stdM(0x1f2421, 0.5, { metalness: 0.55 }); PM.ironG = stdM(0x24382c, 0.5, { metalness: 0.45 });
  PM.strip = stdM(0x3a3836, 0.6);
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#26241f'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#121110'; g.lineWidth = 7; for (let r = 20; r < 128; r += 18) g.strokeRect(128 - r, 128 - r, 2 * r, 2 * r);
    g.fillStyle = '#3b2f24'; g.fillRect(104, 104, 48, 48); PM.grate = new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.6, metalness: 0.4 }); }
  { const c = cnv(512, 512), g = c.getContext('2d'), R = rng(51); g.fillStyle = '#8a8270'; g.fillRect(0, 0, 512, 512);           // corteza del plátano: placas grises, verdes y crema
    for (let i = 0; i < 260; i++) { const v = R(); g.fillStyle = v < 0.33 ? '#b9b39a' : v < 0.66 ? '#6f7558' : '#d8d1b8'; g.beginPath(); g.ellipse(R() * 512, R() * 512, 12 + R() * 40, 8 + R() * 24, R() * 3, 0, 7); g.fill(); }
    PM.bark = new THREE.MeshStandardMaterial({ map: texOf(c, [1, 2]), roughness: 0.9 }); }
  PM.leafM = [71, 72, 73].map(sd => leafMat(sd));
  { const c = cnv(64, 64), g = c.getContext('2d'); g.fillStyle = '#c98a3a'; g.beginPath(); for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + (i / 10 - 0.5) * Math.PI * 1.55, rr = i % 2 ? 13 : 28; const px = 32 + Math.cos(t) * rr, py = 38 + Math.sin(t) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; PM.leafG = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }); }
  PM.bin = stdM(0x2c4a34, 0.5, { metalness: 0.3 });
  // ventanas: cristal oscuro que refleja; persianas de lamas; marcos
  PM.glass = new THREE.MeshPhysicalMaterial({ color: 0x1d2630, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.6 });
  PM.frameW = stdM(0xf1eee6, 0.5); PM.frameA = stdM(0x9a9c9e, 0.35, { metalness: 0.6 }); PM.frameB = stdM(0x5a3a26, 0.6);
  PM.shutter = [0xe9e4d6, 0x6b4a32, 0x3c5a3c, 0xd9d2c0].map(col => { const c = cnv(64, 256), g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(col).getHexString(); g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 8) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y + 6, 64, 2); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, 64, 1); } return new THREE.MeshStandardMaterial({ map: texOf(c, [1, 1]), roughness: 0.6 }); });
  { const c = cnv(128, 256), g = c.getContext('2d'); g.fillStyle = '#9a9ea2'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 6) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y + 4, 128, 2); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y, 128, 1); }
    PM.metalShutter = new THREE.MeshStandardMaterial({ map: texOf(c, [1, 1]), roughness: 0.45, metalness: 0.55 }); }
  PM.awning = [0x2f6b4a, 0xa8322e, 0xd9a032].map(c => stdM(c, 0.85, { side: THREE.DoubleSide }));
  PM.ac = stdM(0xd9d8d2, 0.6); PM.acG = stdM(0x5a5a58, 0.6); PM.pot = stdM(0xa0583a, 0.8); PM.plant = stdM(0x3f6a30, 0.85);
  PM.door = stdM(0x5c3a22, 0.55); PM.plinth = stdM(0x8a847a, 0.75); PM.roof = stdM(0x9a9086, 0.85);
  PM.shopIn = nightMat(new THREE.MeshStandardMaterial({ color: 0x2a2218, emissive: 0xffd9a0, emissiveIntensity: 1.6, roughness: 0.5 }), 'shop');
  PM.green = nightMat(new THREE.MeshStandardMaterial({ color: 0x1e8a3a, emissive: 0x22ff66, emissiveIntensity: 2.2, roughness: 0.4 }), 'shop');
  PM.lit = [0xffc982, 0xffb46a, 0xffe0b0, 0x9fc4ff].map((col, i) => nightMat(new THREE.MeshStandardMaterial({ color: 0x302418, emissive: col, emissiveIntensity: [2.0, 1.6, 2.4, 1.2][i], roughness: 0.4 }), 'win'));
}
// ---- acumulador de piezas: se juntan por material en una sola malla (miles de cajas → pocas llamadas de dibujo)
function GAcc() { const A = new Map(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1);
  return { add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { E.set(rx, ry, rz); Q.setFromEuler(E); M4.compose(_v(x, y, z), Q, S1); const gg = (g.index ? g : g).clone(); gg.applyMatrix4(M4); if (!A.has(m)) A.set(m, []); A.get(m).push(gg); },
    box(m, w, h, d, x, y, z, s = 1, ry = 0) { const b = gbox(w, h, d, m, 0, 0, 0, s); this.add(m, b.geometry, x, y, z, 0, ry, 0); },
    build(G, cast = true) { const out = []; for (const [m, gs] of A) { const ok = gs.map(g => g.index ? g.toNonIndexed() : g); for (const g of ok) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
      const mg = mergeGeometries(ok.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })); const me = new THREE.Mesh(mg, m); me.castShadow = cast; me.receiveShadow = true; G.add(me); out.push(me); } A.clear(); return out; } }; }

// ---- la escalera, los bordillos inclinados, la terraza con su muro y la barandilla
function buildStairs(G) { const A = GAcc();
  for (let i = 1; i < PZ.N; i++) { const x0 = (i - 1) * PZ.TR, y = PZ.H - PZ.R * i; A.box(PM.granite, PZ.TR + 0.02, y, 2 * PZ.W, x0 + PZ.TR / 2 + 0.01, y / 2, 0, 0.9);
    A.box(PM.strip, 0.035, 0.004, 2 * PZ.W - 0.3, x0 + 0.06, y + 0.002, 0); }                     // tira antideslizante junto al canto
  // canto del borde de la terraza (donde salta): granito algo más oscuro y gastado
  A.box(PM.graniteD, 0.4, 0.06, 2 * PZ.W, -0.2, PZ.H - 0.03 + 0.001, 0, 0.9);
  // bordillos inclinados (perfil en x–y extruido 0,55 m en z) con su canto de cera
  const sh = new THREE.Shape(); sh.moveTo(-0.25, 0); sh.lineTo(-0.25, HUBBA(-0.25)); sh.lineTo(PZ.X1 + 0.65, HUBBA(PZ.X1 + 0.65)); sh.lineTo(PZ.X1 + 0.65, 0); sh.closePath();
  const hg = new THREE.ExtrudeGeometry(sh, { depth: PZ.HW, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); { const uv = hg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9); }
  for (const s of [-1, 1]) { A.add(PM.granite, hg, 0, 0, s > 0 ? PZ.W : -PZ.W - PZ.HW);
    const L = Math.hypot(PZ.X1 + 0.9, 0.46 * (PZ.X1 + 0.9)), wx = (PZ.X1 + 0.4) / 2, wy = HUBBA(wx) + 0.008; A.add(PM.wax, new THREE.BoxGeometry(L, 0.012, 0.05), wx, wy, s * (PZ.W + 0.03), 0, 0, -Math.atan(0.46)); }
  // terraza: suelo de losas, muro delantero a los lados de la escalera con albardilla, y el banco corrido de abajo
  G.add(plane(18, 22, PM.slabT, -9, PZ.H, 0, [18 / 2.4, 22 / 2.4]));
  for (const s of [-1, 1]) { const z0 = PZ.W + PZ.HW, z1 = 11, zc = s * (z0 + z1) / 2, L = z1 - z0;
    A.box(PM.graniteD, 0.5, PZ.H, L, -0.25, PZ.H / 2, zc, 1.1); A.box(PM.granite, 0.62, 0.09, L, -0.22, PZ.H + 0.045, zc, 0.9);
    A.box(PM.wax, 0.03, 0.012, L, 0.08, PZ.H + 0.092, zc);
    A.box(PM.granite, 0.6, 0.46, L - 1.4, 0.3, 0.23, s * (z0 + 0.7 + (L - 1.4) / 2), 0.9); A.box(PM.wax, 0.03, 0.012, L - 1.4, 0.59, 0.466, s * (z0 + 0.7 + (L - 1.4) / 2)); }
  A.box(PM.graniteD, 0.5, PZ.H, 22, -18.25, PZ.H / 2, 0, 1.1);                                       // fondo de la terraza (detrás, los edificios)
  for (const s of [-1, 1]) A.box(PM.graniteD, 18, PZ.H, 0.5, -9, PZ.H / 2, s * 11.25, 1.1);
  const ms = A.build(G); S.stairMeshes = ms;
  // barandilla de acero en el centro: tramo arriba, tramo inclinado y tramo abajo, con curvas; tres postes con su placa
  const P = [[-0.85, 2.1], [-0.15, 2.1], [0.1, 2.0], [PZ.X1 - 0.05, 0.93], [PZ.X1 + 0.3, 0.9], [PZ.X1 + 0.95, 0.9]].map(([x, y]) => _v(x, y, 0));
  const cp = new THREE.CurvePath(); cp.add(new THREE.LineCurve3(P[0], P[1])); cp.add(new THREE.QuadraticBezierCurve3(P[1], _v(0.02, 2.1, 0), P[2])); cp.add(new THREE.LineCurve3(P[2], P[3]));
  cp.add(new THREE.QuadraticBezierCurve3(P[3], _v(PZ.X1 + 0.12, 0.9, 0), P[4])); cp.add(new THREE.LineCurve3(P[4], P[5]));
  const rail = new THREE.Mesh(new THREE.TubeGeometry(cp, 120, 0.024, 14, false), PM.steel); rail.castShadow = rail.receiveShadow = true; G.add(rail); S.rail = rail;
  for (const [x, yr] of [[-0.6, 2.1], [1.33, 2.0 - (1.33 - 0.1) * (2.0 - 0.93) / (PZ.X1 - 0.15)], [PZ.X1 + 0.75, 0.9]]) { const y0 = groundY(x, 0); const po = cyl(0.021, 0.021, yr - y0, PM.steel, 14); po.position.set(x, y0 + (yr - y0) / 2, 0); G.add(po);
    const pl = cyl(0.06, 0.06, 0.012, PM.steelD, 18); pl.position.set(x, y0 + 0.006, 0); G.add(pl); for (const e of [_v(x, yr, 0)]) { const cap = sph(0.026, PM.steel, 12, 8); cap.position.copy(e); G.add(cap); } }
}
// ---- el suelo de abajo (losas), alcorques con plátanos, farolas, bancos, papeleras, bolardos
// ---- plátanos de otoño (finales de noviembre): tronco con placas, ramas y una copa de «tarjetas» de hojas (cada una un racimo dibujado con transparencia)
// en grupos irregulares, verdes, amarillas, ocres y marrones; la luz de la copa se calcula con normales que salen del centro (se ve redonda y suave)
function leafCanvas(seed, cols) { const c = cnv(256, 256), g = c.getContext('2d'), R = rng(seed);
  const leaf = (x, y, r, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath();
    for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + (i / 10 - 0.5) * Math.PI * 1.55, rr = i % 2 ? r * 0.48 : r * (i === 4 || i === 6 ? 1 : i === 5 ? 1 : 0.82); const px = Math.cos(t) * rr, py = Math.sin(t) * rr + r * 0.25; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,40,20,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, r * 0.3); g.lineTo(0, -r * 0.7); g.moveTo(0, r * 0.1); g.lineTo(-r * 0.5, -r * 0.35); g.moveTo(0, r * 0.1); g.lineTo(r * 0.5, -r * 0.35); g.stroke(); g.restore(); };
  for (let i = 0; i < 34; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 96, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, col = cols[Math.floor(R() * cols.length)], v = 0.8 + R() * 0.35;
    const cc = new THREE.Color(col).multiplyScalar(v); leaf(x, y, 15 + R() * 13, R() * 6.28, '#' + cc.getHexString()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function leafMat(seed) { const tx2 = leafCanvas(seed, ['#7a8a3a', '#9a9a3a', '#c9a23a', '#d98a2a', '#b8662a', '#8a5a2a', '#6a7a32']);
  const m = new THREE.MeshStandardMaterial({ map: tx2, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78 });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalMatrix * normalize(normalize((instanceMatrix * vec4(position, 1.0)).xyz) + 0.35 * mat3(instanceMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'leafcard'; return m; }
function pzTree(seed, hgt = 9) { const R = rng(seed), g = new THREE.Group(), k = hgt / 9;
  const tr = new THREE.Mesh(new THREE.LatheGeometry([[0.27, 0], [0.21, 0.5], [0.18, 2.2], [0.15, 3.4], [0.1, 4.6]].map(q => new THREE.Vector2(q[0] * k, q[1] * k)), 14), PM.bark); tr.castShadow = tr.receiveShadow = true; g.add(tr);
  const cy = 6.0 * k, br = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + R(), e = _v(Math.cos(a) * (1.8 + R()) * k, (5.2 + R() * 1.6) * k, Math.sin(a) * (1.8 + R()) * k); br.push(e);
    g.add(bar(_v(0, (3.0 + R() * 1.0) * k, 0), e, 0.075 * k, PM.bark, 7)); g.add(bar(e, e.clone().add(_v((R() - 0.5) * 1.6 * k, 1.1 * k, (R() - 0.5) * 1.6 * k)), 0.035 * k, PM.bark, 6)); }
  const n = 520, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), PM.leafM[seed % PM.leafM.length], n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const cl = Array.from({ length: 7 }, (_, i) => { const a = R() * Math.PI * 2, d = R() * 1.6 * k; return [_v(Math.cos(a) * d, (R() - 0.35) * 1.9 * k, Math.sin(a) * d), (1.2 + R() * 0.9) * k]; });
  for (let i = 0; i < n; i++) { const [cc, rr] = cl[i % cl.length], u = _v(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); if (u.length() > 1) u.normalize(); u.multiplyScalar(rr * (0.55 + 0.45 * Math.sqrt(R()))); const P = cc.clone().add(u); P.y *= 0.85;
    q.setFromEuler(new THREE.Euler(R() * 6.28, R() * 6.28, R() * 6.28)); const s = (0.75 + R() * 0.5) * k; M4.compose(P, q, _v(s, s, s)); im.setMatrixAt(i, M4); c.setHSL(0.1 + R() * 0.03, 0.15, 0.85 + R() * 0.25); im.setColorAt(i, c); }
  im.position.y = cy; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); g.userData.leaves = im; return g; }
// hojas caídas por el suelo (y en los escalones): tarjetas pequeñas tumbadas
function fallenLeaves(G, n, area, seed) { const R = rng(seed), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.11), PM.leafG, n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let i = 0;
  while (i < n) { const x = area[0] + R() * (area[1] - area[0]), z = area[2] + R() * (area[3] - area[2]); const y = groundY(x, z);
    q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (R() - 0.5) * 0.3, 0, R() * 6.28, 'YXZ')); q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (R() - 0.5) * 0.25, R() * 6.28, 0, 'YXZ')); const s = 0.7 + R() * 0.7;
    M4.compose(_v(x, y + 0.004, z), q, _v(s, s, s)); im.setMatrixAt(i, M4); c.setHSL(0.08 + R() * 0.05, 0.2, 0.7 + R() * 0.4); im.setColorAt(i, c); i++; }
  im.receiveShadow = true; im.castShadow = false; G.add(im); return im; }
function pzLamp(G, x, y, z, ry = 0) { const l = lampPost(); l.position.set(x, y, z); l.rotation.y = ry; G.add(l);
  l.traverse(o => { if (o.isMesh && o.material === T.lampGlow) o.material = lampMat('lamps'); });
  l.updateMatrixWorld(true); const head = l.localToWorld(_v(0.56, 3.6, 0)); nightSrc(head, 0xffc58a, 8, 4.6, 'lamps'); nightGlow(G, head, 0xffcf8a, 1.4, 0.8, 'lamps'); S.lampHeads.push(head); return l; }
function buildLowerPlaza(G) {
  G.add(plane(40, 44, PM.slab, PZ.X1 + 20, 0, 0, [40 / 2.4, 44 / 2.4])); S.floorM = PM.slab;
  G.add(plane(400, 400, stdM(0x6a6258, 0.95), 0, -0.03, 0, null));
  S.lampHeads = [];
  for (const [x, z, ry] of [[3.7, -5.1, -Math.PI / 2], [3.7, 5.1, Math.PI / 2], [7.5, -8.5, Math.PI / 2], [7.5, 8.5, -Math.PI / 2], [19, -8.5, Math.PI / 2], [19, 8.5, -Math.PI / 2], [30, -8.5, Math.PI / 2], [30, 8.5, -Math.PI / 2]]) pzLamp(G, x, 0, z, ry);
  for (const [x, z, ry] of [[-3.2, -6.5, Math.PI / 2], [-3.2, 6.5, -Math.PI / 2], [-12, -6.5, Math.PI / 2], [-12, 6.5, -Math.PI / 2]]) pzLamp(G, x, PZ.H, z, ry);
  let sd = 3; for (const z of [-13.5, 13.5]) for (const x of [6, 12.5, 19, 25.5, 32]) { const t = pzTree(sd++, 8.5 + hash(sd) * 2); t.position.set(x, 0, z); t.rotation.y = sd; G.add(t);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), PM.grate); gr.rotation.x = -Math.PI / 2; gr.position.set(x, 0.004, z); gr.receiveShadow = true; G.add(gr); }
  fallenLeaves(G, 1400, [3, 34, -16, 16], 5); fallenLeaves(G, 260, [-0.3, 2.66, -3.9, 3.9], 6); fallenLeaves(G, 500, [-17, -0.5, -10.5, 10.5], 7);
  for (const z of [-9.6, 9.6]) for (const x of [-6, -14]) { const t = pzTree(sd++, 8 + hash(sd) * 2); t.position.set(x, PZ.H, z); t.rotation.y = sd; G.add(t); }
  for (const [x, z, ry] of [[12.5, -10.6, 0], [25.5, -10.6, 0], [12.5, 10.6, Math.PI], [25.5, 10.6, Math.PI], [-9, -7.6, 0], [-9, 7.6, Math.PI]]) { const b = bench(); b.position.set(x, x < 0 ? PZ.H : 0, z); b.rotation.y = ry; shadowAll(b); G.add(b); }
  for (const [x, z] of [[9.5, -10.4], [22, 10.4], [-5, 7.8]]) { const b = new THREE.Group(); ad(b, cyl(0.21, 0.19, 0.75, PM.bin, 18)).position.y = 0.42; ad(b, cyl(0.03, 0.03, 0.9, PM.iron, 8)).position.set(0, 0.45, -0.24); b.position.set(x, x < 0 ? PZ.H : 0, z); shadowAll(b); G.add(b); }
  const A = GAcc(); for (let z = -16; z <= 16; z += 1.6) A.add(PM.iron, new THREE.CylinderGeometry(0.06, 0.07, 0.9, 12), 38.6, 0.45, z);
  A.box(PM.granite, 1.6, 0.42, 6, 15, 0.21, -6.5, 0.9); A.box(PM.wax, 0.03, 0.01, 6, 14.2, 0.42, -6.5);                                // un banco de granito en la plaza (para un «manual»)
  A.build(G);
}
// revoco envejecido: color con manchas suaves, chorretones de lluvia bajo las ventanas, zócalo más sucio y alguna mancha de humedad (el lienzo = 4 × 4 m)
function facadeCanvases(rgb, seed, W2 = 512) { const [c, h] = stuccoCanvases(rgb, seed, W2), g = c.getContext('2d'), R = rng(seed + 9);
  for (let i = 0; i < 26; i++) { const x = R() * W2, y = R() * W2 * 0.6, w = 3 + R() * 10, L = 60 + R() * 260, gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(60,50,40,0.16)'); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(x, y, w, L); }
  for (let i = 0; i < 7; i++) { const x = R() * W2, y = R() * W2, r = 30 + R() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r); const lt = R() < 0.5; gr.addColorStop(0, lt ? 'rgba(255,250,240,0.12)' : 'rgba(70,60,50,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return [c, h]; }
// ---- un bloque de pisos (fachada en z = 0 mirando a +z; el edificio va hacia −z). o: { w, n (pisos), col, seed, bal (balcones), shop, ac }
function bloque(o) { const g = new THREE.Group(), R = rng(o.seed), A = GAcc(), w = o.w, n = o.n, G0 = 4.1, FH = 2.95, Ht = G0 + n * FH, d = 9;
  const [sc, shh] = facadeCanvases(o.col.map(v => v * 0.93 + 9), o.seed, 512); const wall = texMat(sc, shh, [w / 4, Ht / 4], { r: 0.9, ns: 0.5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, Ht, d), wall); body.position.set(w / 2, Ht / 2, -d / 2); body.castShadow = body.receiveShadow = true; g.add(body);
  const shut = PM.shutter[o.seed % 4], bays = Math.max(2, Math.round(w / 3.2)), bw = w / bays, band = stdM(new THREE.Color(...o.col.map(c => c / 255)).multiplyScalar(0.86).getHex(), 0.85);
  for (let f = 1; f <= n; f++) A.box(band, w + 0.1, 0.16, 0.06, w / 2, G0 + (f - 1) * FH - 0.02, 0.03);                         // impostas entre pisos
  for (let f = 0; f < n; f++) for (let b = 0; b < bays; b++) { const cx = (b + 0.5) * bw, yf = G0 + f * FH, bal = o.bal && (o.bal === 2 || (b + f + o.seed) % 2 === 0), ww = bal ? 1.0 : 1.15, wh = bal ? 2.2 : 1.45, y0 = bal ? yf + 0.06 : yf + 0.95;
    const lit = R() < 0.36, glass = new THREE.PlaneGeometry(ww, wh); A.add(lit ? PM.lit[Math.floor(R() * 4)] : PM.glass, glass, cx, y0 + wh / 2, 0.005);
    // jambas, dintel y alféizar (sobresalen: la ventana parece hundida y da sombra)
    for (const s of [-1, 1]) A.box(band, 0.12, wh + 0.14, 0.14, cx + s * (ww / 2 + 0.06), y0 + wh / 2, 0.07);
    A.box(band, ww + 0.24, 0.13, 0.14, cx, y0 + wh + 0.065, 0.07); if (!bal) A.box(band, ww + 0.34, 0.06, 0.24, cx, y0 - 0.03, 0.12);
    // marco y persiana bajada a medias (cada una a una altura)
    const fm = o.seed % 3 === 0 ? PM.frameA : PM.frameW; A.box(fm, 0.05, wh, 0.04, cx, y0 + wh / 2, 0.03); A.box(fm, ww, 0.05, 0.04, cx, y0 + 0.025, 0.03);
    const p = R() < 0.15 ? 1 : R() * 0.75; if (p > 0.02) A.box(shut, ww, wh * p, 0.03, cx, y0 + wh - wh * p / 2, 0.045);
    if (bal) { const yb = yf; A.box(PM.plinth, ww + 0.7, 0.12, 0.8, cx, yb - 0.06, 0.4);
      for (const yy of [yb + 0.1, yb + 1.0]) A.box(PM.iron, ww + 0.68, 0.035, 0.035, cx, yy, 0.78); for (const s of [-1, 1]) A.box(PM.iron, 0.035, 0.035, 0.76, cx + s * (ww / 2 + 0.33), yb + 1.0, 0.4);
      for (let k = 0, nb = Math.round((ww + 0.66) / 0.11); k <= nb; k++) A.box(PM.iron, 0.014, 0.9, 0.014, cx - (ww + 0.66) / 2 + k * (ww + 0.66) / nb, yb + 0.55, 0.78);
      for (const s of [-1, 1]) for (let k = 1; k < 6; k++) A.box(PM.iron, 0.014, 0.9, 0.014, cx + s * (ww / 2 + 0.33), yb + 0.55, 0.78 - k * 0.13);
      const r = R(); if (r < 0.22) { A.box(PM.ac, 0.78, 0.52, 0.28, cx - 0.2, yb + 0.26, 0.55); A.add(PM.acG, new THREE.CircleGeometry(0.18, 18), cx - 0.2, yb + 0.26, 0.692); }
      else if (r < 0.45) { A.box(PM.pot, 0.5, 0.25, 0.25, cx + 0.25, yb + 0.12, 0.6); A.add(PM.plant, new THREE.IcosahedronGeometry(0.24, 1), cx + 0.25, yb + 0.42, 0.6); } }
    else if (o.ac && R() < 0.14) { A.box(PM.ac, 0.78, 0.52, 0.3, cx, y0 - 0.42, 0.17); A.add(PM.acG, new THREE.CircleGeometry(0.18, 18), cx, y0 - 0.42, 0.322); } }
  // cornisa, pretil y cosas del tejado
  A.box(band, w + 0.3, 0.26, 0.42, w / 2, Ht + 0.13, 0.12); A.box(wall, w, 0.75, 0.26, w / 2, Ht + 0.5, 0.0); A.box(PM.roof, w - 0.4, 0.05, d - 0.6, w / 2, Ht + 0.02, -d / 2);
  for (let k = 0; k < 2; k++) if (R() < 0.7) A.add(PM.steelD, new THREE.CylinderGeometry(0.5, 0.5, 1.2, 16), 1.5 + R() * (w - 3), Ht + 0.6, -2 - R() * 5);
  if (R() < 0.6) A.add(PM.steelD, new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), 1 + R() * (w - 2), Ht + 1.2, -1.5);
  // planta baja: zócalo, locales con persiana metálica (bajada o subida con el local encendido) y el portal
  A.box(PM.plinth, w, 0.7, 0.08, w / 2, 0.35, 0.04, 1);
  for (let b = 0; b < bays; b++) { const cx = (b + 0.5) * bw, wo = bw - 0.7, kind = o.shop && o.shop[b] !== undefined ? o.shop[b] : (R() < 0.5 ? 'cerrado' : 'abierto');
    for (const s of [-1, 1]) A.box(band, 0.3, G0 - 0.1, 0.16, cx + s * (wo / 2 + 0.15), (G0 - 0.1) / 2, 0.08);
    A.box(band, wo + 0.6, 0.35, 0.16, cx, G0 - 0.28, 0.08);
    if (kind === 'portal') { A.box(PM.door, 1.3, 2.6, 0.06, cx, 1.3, 0.02); A.add(PM.glass, new THREE.PlaneGeometry(0.9, 0.9), cx, 2.0, 0.055); A.box(PM.frameA, 0.03, 0.4, 0.04, cx + 0.45, 1.25, 0.07); A.add(PM.glass, new THREE.PlaneGeometry(wo, 0.8), cx, 3.2, 0.005); }
    else if (kind === 'cerrado') A.box(PM.metalShutter, wo, 3.0, 0.05, cx, 1.5 + 0.2, 0.02);
    else { A.add(PM.shopIn, new THREE.PlaneGeometry(wo, 2.9), cx, 1.65, -0.02); A.box(PM.frameA, wo, 0.06, 0.06, cx, 2.0, 0.03); A.box(PM.frameA, 0.06, 2.9, 0.06, cx, 1.65, 0.03); A.box(PM.metalShutter, wo, 0.55, 0.08, cx, 3.05, 0.03);
      if (kind === 'bar' || kind === 'toldo') { const aw = new THREE.Mesh(new THREE.PlaneGeometry(wo + 0.4, 1.6), PM.awning[(o.seed + b) % 3]); aw.position.set(cx, 3.1, 0.65); aw.rotation.x = -1.05; aw.castShadow = true; g.add(aw); }
    } }
  if (o.farmacia) { const fx = (o.farmacia + 0.5) * bw, cr = new THREE.Group(); cr.position.set(fx, G0 + 0.6, 0.6); g.add(cr); ad(cr, box(0.18, 0.62, 0.12, PM.green)); ad(cr, box(0.62, 0.18, 0.12, PM.green)); ad(cr, box(0.05, 0.05, 0.5, PM.iron, 0, 0, -0.3)); g.userData.cross = cr; }
  A.build(g); g.userData.w = w; g.userData.H = Ht; return g; }
// los edificios que rodean la plaza (cuatro hileras con calle o acera delante)
function buildBlocks(G) { const cols = [[214, 172, 116], [194, 130, 98], [230, 218, 192], [224, 204, 152], [212, 162, 142], [236, 232, 222], [200, 166, 126], [222, 194, 156]];
  let sd = 11; const put = (x, z, ry, w, n, extra = {}) => { const b = bloque({ w, n, col: cols[sd % cols.length], seed: sd, bal: sd % 3 === 0 ? 2 : 1, ac: true, ...extra }); sd++; b.position.set(x, 0, z); b.rotation.y = ry; G.add(b); return b; };
  // al oeste (al fondo cuando se mira escalera abajo): fachadas en x = 40 mirando a −x
  let z = -22; for (const [w, n, ex] of [[11, 6, {}], [9.5, 5, { shop: ['toldo', 'portal', 'cerrado'] }], [12.5, 7, { farmacia: 1, shop: ['abierto', 'abierto', 'portal', 'cerrado'] }], [10, 6, {}], [9, 5, { shop: ['bar', 'bar', 'portal'] }]]) { put(40, z + w, -Math.PI / 2, w, n, ex); z += w + 0.2; }
  // al norte y al sur (a los lados): fachadas en z = ∓22 mirando al centro
  let x = -20; for (const [w, n] of [[12, 6], [10, 5], [11.5, 7], [9.5, 5], [12, 6], [10.5, 6]]) { put(x, -22, 0, w, n); put(x + w, 22, Math.PI, w, n); x += w + 0.2; }
  // al este (detrás de la terraza, al fondo cuando se mira escalera arriba): fachadas en x = −20 mirando a +x
  z = 22; for (const [w, n] of [[10, 6], [12, 7], [9, 5], [11, 6], [10, 6]]) { put(-20, z - w, Math.PI / 2, w, n); z -= w + 0.2; }
  // calle de asfalto delante de la hilera del oeste, con bordillo
  const [ac, ah] = asphaltCanvases(13); const road = texMat(ac, ah, [1, 1], { r: 0.9, ns: 0.5 }); G.add(plane(7, 48, road, 36, 0.005, 0, [3.5, 24])); G.add(gbox(0.22, 0.14, 48, PM.granite, 32.5, 0.07, 0));
  S.roadM = road;
  // una iglesia con campanario al fondo (encima de los tejados, por el este)
  const tw = new THREE.Group(); tw.position.set(-34, 0, -6); G.add(tw); const [tc, th] = stuccoCanvases([214, 196, 160], 99, 256); const tm = texMat(tc, th, [2, 6], { r: 0.9, ns: 0.5 });
  ad(tw, box(5, 30, 5, tm, 0, 15, 0)); ad(tw, box(5.6, 0.5, 5.6, tm, 0, 30.2, 0)); ad(tw, box(4.2, 4, 4.2, tm, 0, 32.4, 0)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, ar = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), PM.glass); ar.position.set(Math.sin(a) * 2.11, 32.3, Math.cos(a) * 2.11); ar.rotation.y = a; tw.add(ar); }
  const sp = new THREE.Mesh(new THREE.ConeGeometry(3.0, 5, 4), stdM(0x7a4a36, 0.8)); sp.position.y = 36.9; sp.rotation.y = Math.PI / 4; tw.add(sp); shadowAll(tw);
}
function buildPlaza(G) { townMats(); plazaMats(); buildStairs(G); buildLowerPlaza(G); buildBlocks(G); }
// ---------------------------------------------------------------- «Intento 200»: EL MONOPATÍN (tabla de arce de 7 capas con lija gastada, ejes de aluminio y ruedas de 53 mm)
// Ejes de la tabla: x a lo largo (morro en +x, cola en −x), y arriba (normal del tablero), z a lo ancho (ruedas en ±z). El origen es el centro de la
// tabla, a media altura del tablero en la parte plana: apoyada en el suelo queda a BD.GY de él. Medidas reales: 81 × 20,5 cm, distancia entre ejes
// 36 cm, colas que suben 5,8 cm en 16,5 cm, cóncavo de 5,5 mm, ruedas de 53 mm de diámetro y 33 mm de ancho, ejes de 21 cm.
const BD = { L: 0.81, W: 0.205, TH: 0.012, KICK: 0.165, KH: 0.058, CONC: 0.0055, WB: 0.36, WR: 0.0265, WW: 0.033, AXL: 0.105, TRH: 0.052 };
BD.GY = BD.TH / 2 + BD.TRH + BD.WR;
const deckHW = u => { const e = BD.L / 2 - BD.W / 2, a = Math.abs(u); return a <= e ? BD.W / 2 : Math.sqrt(Math.max(0, (BD.W / 2) ** 2 - (a - e) ** 2)); };
const deckKick = u => { const a = Math.abs(u) - (BD.L / 2 - BD.KICK); return a > 0 ? BD.KH * Math.pow(a / BD.KICK, 1.6) : 0; };
// altura de la cara de arriba de la tabla en (u, v) (v de −1 a 1 a lo ancho), en el marco de la tabla
const deckTopY = (u, v) => BD.TH / 2 + deckKick(u) + BD.CONC * v * v * (1 - ss(clamp((Math.abs(u) - 0.17) / 0.12)));
// lija (casi negra, con grano que brilla un poco) y desgaste donde van los pies; dibujo de abajo (original: un sol con rayas) con arañazos de deslizar
function boardTextures() {
  const c = cnv(1024, 256), g = c.getContext('2d'), R = rng(61); g.fillStyle = '#151515'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 26000; i++) { const v = 20 + R() * 40; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(R() * 1024, R() * 256, 1 + R(), 1 + R()); }
  for (const [x, r] of [[205, 110], [640, 120], [890, 70]]) { const gr = g.createRadialGradient(x, 128, 0, x, 128, r); gr.addColorStop(0, 'rgba(120,118,112,0.32)'); gr.addColorStop(1, 'rgba(120,118,112,0)'); g.fillStyle = gr; g.fillRect(x - r, 0, 2 * r, 256); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(150,150,145,${0.1 + R() * 0.15})`; g.lineWidth = 1 + R() * 2; const x = 120 + R() * 800, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 60, y + (R() - 0.5) * 30); g.stroke(); }
  const grip = texOf(c, [1, 1]); const hc = cnv(512, 128), hg2 = hc.getContext('2d'), R2 = rng(62); hg2.fillStyle = '#808080'; hg2.fillRect(0, 0, 512, 128); for (let i = 0; i < 22000; i++) { const v = (60 + R2() * 160) | 0; hg2.fillStyle = `rgb(${v},${v},${v})`; hg2.fillRect(R2() * 512, R2() * 128, 1, 1); }
  const gripN = normalFrom(hc, 5);
  const b = cnv(1024, 256), bg = b.getContext('2d'), R3 = rng(63); const gr = bg.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#f2a23a'); gr.addColorStop(0.5, '#e0523a'); gr.addColorStop(1, '#8e2a5a'); bg.fillStyle = gr; bg.fillRect(0, 0, 1024, 256);
  bg.fillStyle = '#f6e7c6'; bg.beginPath(); bg.arc(512, 150, 92, Math.PI, 0); bg.fill(); for (let k = 0; k < 6; k++) { bg.fillStyle = k % 2 ? '#f6e7c6' : '#2a1630'; bg.fillRect(380, 156 + k * 14, 264, 7); }
  bg.fillStyle = '#2a1630'; bg.fillRect(0, 236, 1024, 20); bg.fillRect(0, 0, 1024, 12);
  for (let i = 0; i < 160; i++) { const x = R3() < 0.5 ? R3() * 260 : 760 + R3() * 264, y = R3() * 256; bg.strokeStyle = `rgba(235,222,200,${0.25 + R3() * 0.5})`; bg.lineWidth = 0.6 + R3() * 1.8; bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + 30 + R3() * 120, y + (R3() - 0.5) * 6); bg.stroke(); }
  for (let i = 0; i < 70; i++) { const x = 300 + R3() * 420, y = 100 + R3() * 60; bg.strokeStyle = `rgba(235,222,200,${0.2 + R3() * 0.4})`; bg.lineWidth = 0.8 + R3() * 2.2; bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + (R3() - 0.5) * 16, y + 20 + R3() * 50); bg.stroke(); }
  const art = texOf(b, [1, 1]);
  const p = cnv(256, 32), pg = p.getContext('2d'); for (let k = 0; k < 7; k++) { pg.fillStyle = k % 2 ? '#d8b98a' : '#ecd5a8'; pg.fillRect(0, k * 32 / 7, 256, 32 / 7 + 0.5); pg.fillStyle = 'rgba(90,60,30,0.5)'; pg.fillRect(0, k * 32 / 7, 256, 0.6); }
  const plies = texOf(p, [6, 1]);
  return { grip, gripN, art, plies }; }
function deckGeo(NU = 64, NV = 10) { const top = [], bot = [], uvT = [], uvB = [], idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = -BD.L / 2 + BD.L * i / NU, v = j / NV * 2 - 1, z = v * deckHW(u), y = deckTopY(u, v);
    top.push(u, y, z); bot.push(u, y - BD.TH, z); uvT.push(i / NU, j / NV); uvB.push(i / NU, j / NV); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const mk = (pos, uv, flip) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(flip ? idx.map((_, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]]) : idx.slice()); g.computeVertexNormals(); return g; };
  const gT = mk(top, uvT, false), gB = mk(bot, uvB, true);
  // canto: la vuelta al contorno, de la cara de arriba a la de abajo
  const ring = []; for (let i = 0; i <= NU; i++) ring.push([i, NV]); for (let i = NU - 1; i >= 1; i--) ring.push([i, 0]);
  const rp = [], ru = [], ri = []; let s = 0;
  for (let k = 0; k <= ring.length; k++) { const [i, j] = ring[k % ring.length], q = (i * (NV + 1) + j) * 3; if (k > 0) { const [pi, pj] = ring[(k - 1) % ring.length], pq = (pi * (NV + 1) + pj) * 3; s += Math.hypot(top[q] - top[pq], top[q + 2] - top[pq + 2]); }
    rp.push(top[q], top[q + 1], top[q + 2], bot[q], bot[q + 1], bot[q + 2]); ru.push(s * 4, 1, s * 4, 0); }
  for (let k = 0; k < ring.length; k++) { const a = k * 2; ri.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const gR = new THREE.BufferGeometry(); gR.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); gR.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); gR.setIndex(ri); gR.computeVertexNormals();
  return { gT, gB, gR }; }
// rueda: perfil torneado (canto redondeado, banda de rodadura) alrededor del eje z; con el rodamiento y su tapa en el centro
function wheelGeo() { const r = BD.WR, w = BD.WW / 2, c = 0.0065, P = [new THREE.Vector2(0.011, -w)];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * i / 6; P.push(new THREE.Vector2(r - c + Math.cos(a) * c, -w + c + Math.sin(a) * c)); }
  for (let i = 0; i <= 6; i++) { const a = (Math.PI / 2) * i / 6; P.push(new THREE.Vector2(r - c + Math.cos(a) * c, w - c + Math.sin(a) * c)); }
  P.push(new THREE.Vector2(0.011, w)); const g = new THREE.LatheGeometry(P, 36); g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g; }
function skateboard(o = {}) { const B = new THREE.Group(), tx2 = S.boardTex || (S.boardTex = boardTextures());
  const grip = new THREE.MeshStandardMaterial({ map: tx2.grip, normalMap: tx2.gripN, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.92 });
  const art = new THREE.MeshStandardMaterial({ map: tx2.art, roughness: 0.42, clearcoat: 0 }), wood = new THREE.MeshStandardMaterial({ map: tx2.plies, roughness: 0.7 });
  const D = deckGeo(); for (const [g, m] of [[D.gT, grip], [D.gB, art], [D.gR, wood]]) { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; B.add(me); }
  const alu = new THREE.MeshStandardMaterial({ color: 0xc4c7cb, roughness: 0.32, metalness: 0.9 }), aluD = new THREE.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.38, metalness: 0.85 }), steelB = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.35, metalness: 0.9 });
  const bush = stdM(o.bush ?? 0xe8a22a, 0.55), ureth = new THREE.MeshPhysicalMaterial({ color: o.wheel ?? 0xf1e7d2, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 }), core = stdM(0x2a2a2e, 0.35, { metalness: 0.6 }), shield = stdM(o.shield ?? 0xc8332e, 0.4);
  const wg = wheelGeo(); B.userData.wheels = []; B.userData.trucks = [];
  for (const s of [-1, 1]) { const T2 = new THREE.Group(); T2.position.set(s * BD.WB / 2, -BD.TH / 2, 0); B.add(T2); B.userData.trucks.push(T2);
    ad(T2, box(0.056, 0.007, 0.078, alu, 0, -0.0035, 0));
    for (const [dx, dz] of [[-0.027, -0.02], [-0.027, 0.02], [0.027, -0.02], [0.027, 0.02]]) { const bt = cyl(0.0045, 0.0045, 0.0012, steelB, 10); bt.position.set(s * BD.WB / 2 + dx, deckTopY(s * BD.WB / 2 + dx, dz / (BD.W / 2)) + 0.0004, dz); B.add(bt); }
    const kp = cyl(0.0052, 0.0052, 0.036, steelB, 10); kp.position.set(-s * 0.006, -0.022, 0); kp.rotation.z = -s * 0.6; T2.add(kp);
    for (const y of [-0.016, -0.034]) { const bu = cyl(0.0125, 0.0125, 0.011, bush, 16); bu.position.set(-s * 0.004 * (y < -0.02 ? 2 : 1), y, 0); bu.rotation.z = -s * 0.6; T2.add(bu); }
    const hb = rboxM(0.034, 0.028, 0.062, 0.008, alu, 2); hb.position.set(s * 0.004, -0.037, 0); T2.add(hb);
    const hg = cyl(0.0112, 0.0112, 0.158, alu, 18); hg.rotation.x = Math.PI / 2; hg.position.set(0, -BD.TRH, 0); T2.add(hg);
    const ax = cyl(0.004, 0.004, 2 * BD.AXL + 0.012, steelB, 8); ax.rotation.x = Math.PI / 2; ax.position.set(0, -BD.TRH, 0); T2.add(ax);
    for (const z of [-1, 1]) { const W = new THREE.Group(); W.position.set(0, -BD.TRH, z * (BD.AXL - BD.WW / 2 - 0.001)); T2.add(W); B.userData.wheels.push(W);
      const wm = new THREE.Mesh(wg, ureth); wm.castShadow = true; wm.receiveShadow = true; W.add(wm);
      const c1 = cyl(0.0112, 0.0112, BD.WW * 0.86, core, 18); c1.rotation.x = Math.PI / 2; W.add(c1); const c2 = cyl(0.0085, 0.0085, BD.WW * 0.9, shield, 16); c2.rotation.x = Math.PI / 2; W.add(c2);
      const nut = cyl(0.0055, 0.0055, 0.006, steelB, 6); nut.rotation.x = Math.PI / 2; nut.position.z = z * BD.WW * 0.5; W.add(nut); } }
  B.userData.spin = 0; return B; }
// giro de las ruedas (d = metros recorridos)
function boardRoll(B, d) { for (const W of B.userData.wheels) W.rotation.z = -d / BD.WR; }
// ---------------------------------------------------------------- «Intento 200» (sin voz; ~25 s; color cálido de cine). LA HISTORIA Y LA LUZ.
// Un chaval intenta un kickflip escaleras abajo en una plaza; se cae una y otra vez (el contador de arriba sube) mientras pasa la tarde, la noche, la
// lluvia y el amanecer; los amigos se aburren y se van. En el intento 200, al amanecer, lo clava; la cámara da una vuelta entera a su alrededor y los
// amigos, que volvían, gritan. Frase final: «EL INTENTO 200 / SOLO LO VE QUIEN HACE / LOS 199 ANTERIORES.»
let TL = {};
// la luz del día que pasa: tarde dorada, puesta de sol, anochecer, noche, lluvia, alba y amanecer (el sol se pone por el oeste, +x, y sale por el este, −x)
Object.assign(MOODS, {
  oro: { zen: 0x2f62b0, hor: 0xffb478, gnd: 0x6a5a50, sunD: [0.74, 0.17, -0.5], sunC: 0xffc890, sunS: 1.0, stars: 0.0, clouds: 0.55, fogC: 0xf0b48a, fogD: 0.0032,
    key: [0xffb874, 3.4], keyD: [0.74, 0.2, -0.5], fill: [0x8fa4e8, 0.3], hemi: [0xffd9bb, 0x5e4a3c, 0.5], env: 0.55, exp: 1.0 },
  ocaso: { zen: 0x2c3a72, hor: 0xff8a5a, gnd: 0x4a3a44, sunD: [0.8, 0.04, -0.45], sunC: 0xff8c50, sunS: 1.2, stars: 0.0, clouds: 1.0, fogC: 0xd88a72, fogD: 0.0045,
    key: [0xff9a5c, 2.2], keyD: [0.8, 0.09, -0.45], fill: [0x7a7ad8, 0.32], hemi: [0xffb898, 0x3e3240, 0.5], env: 0.5, exp: 1.0 },
  azul: { zen: 0x101a3e, hor: 0x5a5a8e, gnd: 0x1c1a24, sunD: [0.8, -0.08, -0.45], sunC: 0xff7a50, sunS: 0.25, stars: 0.3, clouds: 0.5, fogC: 0x3a3c5e, fogD: 0.006,
    key: [0x8a9ae0, 0.5], keyD: [0.3, 0.7, -0.5], fill: [0x5a6ab8, 0.18], hemi: [0x5a6aa8, 0x1a1820, 0.32], env: 0.25, exp: 1.0 },
  noche2: { zen: 0x040814, hor: 0x16203c, gnd: 0x07080c, sunD: [0.36, 0.40, -0.84], sunC: 0xdbe6ff, sunS: 0.5, stars: 1.0, clouds: 0.0, fogC: 0x0d1428, fogD: 0.007,
    key: [0x8fa6ff, 0.32], keyD: [0.36, 0.6, -0.7], fill: [0x4a6aa8, 0.05], hemi: [0x24345a, 0x0a0b10, 0.14], env: 0.1, exp: 1.0 },
  lluvia: { zen: 0x070a12, hor: 0x1e2430, gnd: 0x07080c, sunD: [0.36, 0.40, -0.84], sunC: 0x9aa6c0, sunS: 0.0, stars: 0.0, clouds: 0.0, fogC: 0x1a202c, fogD: 0.022,
    key: [0x9aa8c8, 0.22], keyD: [0.2, 0.8, -0.4], fill: [0x5a6a88, 0.06], hemi: [0x2a3446, 0x0a0b10, 0.2], env: 0.18, exp: 1.0 },
  alba: { zen: 0x2a4a86, hor: 0xe8a8b8, gnd: 0x4a4250, sunD: [-0.86, -0.02, 0.4], sunC: 0xffb0a0, sunS: 0.6, stars: 0.0, clouds: 0.9, fogC: 0xb8a6c0, fogD: 0.005,
    key: [0xc8b0e0, 0.9], keyD: [-0.5, 0.6, 0.4], fill: [0x8aa0e0, 0.3], hemi: [0xd8c8e8, 0x4a4250, 0.5], env: 0.45, exp: 1.0 },
  amanecer: { zen: 0x4a7ac0, hor: 0xffc898, gnd: 0x6a5a50, sunD: [-0.86, 0.1, 0.42], sunC: 0xffd2a0, sunS: 1.15, stars: 0.0, clouds: 0.8, fogC: 0xf0c8a8, fogD: 0.004,
    key: [0xffc890, 3.0], keyD: [-0.86, 0.16, 0.42], fill: [0x9ab0ee, 0.35], hemi: [0xffe2c8, 0x5e4e44, 0.6], env: 0.6, exp: 1.0 },
});
async function buildScene() {
  TL = { end: END };
  const G = new THREE.Group(); scene.add(G); S.G = G;
  buildPlaza(G); buildCast(G); buildRain(G);
  S.flow = [];
  envAll(scene); nightify(scene); NIGHT.on = true;
  NIGHT.zones.lamps = t => S.lampK ?? 0; NIGHT.zones.win = t => S.winK ?? 0; NIGHT.zones.shop = t => S.shopK ?? 0;
}
// el estado de la escena en un instante: luz (mezcla de ambientes), farolas y ventanas, mojado del suelo, y lo que hace cada uno
function stageAt(t, st) { NOW = t; const sh = shotAt(t); S.shot = sh;
  const m = typeof sh.mood === 'function' ? sh.mood(t - sh.t0) : (sh.mood || { oro: 1 }); moodMix(m); S.shR = sh.shR || 0; S.shC = sh.shC ? _v(...sh.shC) : null; lightsAt(st.l, st.p.distanceTo(st.l));
  const fv = (v, d = 0) => typeof v === 'function' ? v(t - sh.t0) : (v ?? d); S.lampK = fv(sh.lamps); S.winK = fv(sh.wins); S.shopK = fv(sh.shops);
  post.uniforms.ca.value = 0.05; post.uniforms.vig.value = 0.3; post.uniforms.bloom.value = 0.16; post.uniforms.mbk.value = sh.mb ?? 0.8;
  animAt(t, sh, st); rainAt(t, sh.rain ? (typeof sh.rain === 'function' ? sh.rain(t - sh.t0) : sh.rain) : 0, sh.wet ? (typeof sh.wet === 'function' ? sh.wet(t - sh.t0) : sh.wet) : 0);
  wetPerson(CAST.A, sh.wetA ?? 0); }
function fillAt(t) { return { k: 0, c: [0, 0, 0] }; }
// ---------------------------------------------------------------- «Intento 200»: LOS PLANOS (cada uno con su cámara, su luz y lo que pasa; cortes secos entre ellos)
// De momento, los fotogramas de estilo para Javi (window.FRAME = 1, 2, 3): el salto a media vuelta de la tabla visto desde abajo y de lado; la tabla y las
// zapatillas de cerca; la cara del chaval sentado en la escalera con la tabla.
const STYLE = {
  1: { mood: { oro: 1 }, act: 'airflip', cam: { p: [2.15, 1.45, -6.6], l: [1.35, 2.25, -1.8], f: 48 }, dof: 0.06, shR: 30, shC: [3, 2, 8] },
  2: { mood: { oro: 1 }, act: 'airflip', cam: { p: [2.25, 1.86, -3.05], l: [1.35, 2.07, -1.8], f: 36 }, dof: 0.32, shR: 2.5, shC: [1.3, 1.9, -1.8] },
  3: { mood: { oro: 1 }, act: 'top', cam: { p: [0.42, 1.5, -2.62], l: [-0.66, 2.12, -1.86], f: 52 }, dof: 0.12, shR: 4, shC: [-0.7, 1.4, -1.8] },
  4: { mood: { oro: 1 }, act: 'face', cam: { p: [-0.02, 2.5, -2.55], l: [-0.7, 2.7, -1.86], f: 32 }, dof: 0.3, shR: 3, shC: [-0.7, 2.0, -1.8] },
};
function shotAt(t) { if (window.LAB) return window.LAB; if (window.FRAME) return STYLE[window.FRAME];
  let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; return SHOTS[i]; }
function camAt(t) { const sh = shotAt(t);
  if (sh.cam && typeof sh.cam === 'function') { if (typeof sh.act === 'function') sh.act(t, t - sh.t0, sh); const c = sh.cam(t, t - sh.t0, sh); return { p: c.p, l: c.l, f: c.f, roll: c.roll || 0 }; }
  const c = sh.cam, st = { p: _v(...c.p), l: _v(...c.l), f: c.f, roll: c.roll || 0 };
  if (sh.follow) { const x = trickState(t + (sh.t0 ?? -1)).board.x; st.p.x += x; st.l.x += x; } return st; }
function buildCam() { }
// el desenfoque de movimiento no cruza los cortes (el instante de antes se busca dentro del mismo plano)
function prevT(t, dt) { const sh = shotAt(t); return Math.max(sh.t0 !== undefined && typeof sh.cam === 'function' ? sh.t0 : 0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return 0; }
function dofAt(t, st) { const f = st.p.distanceTo(st.l), k = shotAt(t).dof ?? 0; return { focus: f, scale: k * f }; }
// ---------------------------------------------------------------- «Intento 200»: LOS PERSONAJES
// El chaval (sudadera roja con capucha, gorro de lana mostaza, vaqueros anchos y zapatillas blancas de patinar) y sus dos amigos: él con gorra del revés
// y camiseta blanca, que lo graba todo con el móvil; ella con coleta y chaqueta verde, sentada en el banco de granito. Más el monopatín.
const CAST = {};
function phone() { const g = new THREE.Group(); const body = rboxM(0.074, 0.152, 0.009, 0.008, stdM(0x18191c, 0.3, { metalness: 0.5 }), 2); g.add(body);
  const c = cnv(256, 512), x = c.getContext('2d'); const grd = x.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, '#6a8fb8'); grd.addColorStop(0.6, '#e0a070'); grd.addColorStop(1, '#8a7a6a'); x.fillStyle = grd; x.fillRect(0, 0, 256, 512);
  x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, 256, 40); x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(30, 20, 9, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 22px Inter'; x.fillText('00:14', 48, 28);
  x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 5; x.beginPath(); x.arc(128, 460, 26, 0, 7); x.stroke(); x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(128, 460, 18, 0, 7); x.fill();
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.142), new THREE.MeshStandardMaterial({ map: texOf(c), emissive: 0xffffff, emissiveMap: texOf(c), emissiveIntensity: 0.9, roughness: 0.15 }));
  scr.position.z = 0.0048; scr.rotation.y = 0; const back = scr.clone(); back.material = stdM(0x2a2b2f, 0.35, { metalness: 0.4 }); back.position.z = -0.0048; back.rotation.y = Math.PI; g.add(scr, back);
  const lens = cyl(0.006, 0.006, 0.003, stdM(0x050505, 0.1, { metalness: 0.7 }), 14); lens.rotation.x = Math.PI / 2; lens.position.set(-0.022, 0.058, -0.006); g.add(lens); shadowAll(g, true, false); return g; }
function buildCast(G) {
  const A = person({ seed: 21, h: 1.74, skin: 0xe0b392, hairStyle: 'short', hairC: 0x3a2618, eye: 0x4d2f17, top: 0xb5342b, topType: 'long', hood: true, legs: 0x4f6f9e, baggy: 1.32, skate: true, shoes: 0xece9e2, soleC: 0xf6f3ec, hat: 'beanie', hatC: 0xd99a2e, stringC: 0xf1e6d0 });
  G.add(A); CAST.A = A;
  const B = person({ seed: 33, h: 1.8, skin: 0xa97a5c, hairStyle: 'buzz', hairC: 0x1d1512, eye: 0x3b2414, top: 0xeeebe4, topType: 'tee', legs: 0x23262c, baggy: 1.22, skate: true, shoes: 0x1e1f22, soleC: 0xf0ede6, hat: 'capB', hatC: 0x1f3a5e });
  G.add(B); CAST.B = B; const ph = phone(); G.add(ph); CAST.phone = ph;
  const C = person({ seed: 47, h: 1.66, female: true, skin: 0xf0cdb4, hairStyle: 'pony', hairC: 0x2e2018, eye: 0x2f6b8a, top: 0x5f6e3c, topType: 'coat', legs: 0x3a4a6b, baggy: 1.1, skate: true, shoes: 0xd8d2c4, soleC: 0xf0ede6 });
  G.add(C); CAST.C = C;
  const bd = skateboard(); G.add(bd); CAST.board = bd;
  const bd2 = skateboard({ wheel: 0xf3d36a, bush: 0x4a9ad8, shield: 0x2a6ad8 }); G.add(bd2); CAST.board2 = bd2; bd2.visible = false;     // la del amigo (en el suelo, junto a él)
}
// ---------------------------------------------------------------- «Intento 200»: CUERPOS (pies pegados a la tabla con cinemática inversa, posturas de patinar y de caerse)
const _lq = new THREE.Quaternion(), _lm = new THREE.Matrix4(), _lv = new THREE.Vector3();
// pierna de dos huesos: lleva el tobillo a un punto del mundo con la rodilla hacia «poleW» (dirección en el mundo) y, si se da, deja el pie con la
// orientación del mundo qFoot (eje +z del tobillo = punta del pie, +y = planta hacia arriba)
function legTo(p, side, ankleW, poleW, qFoot) {
  const J = p.userData.J, hp = J['hp' + side], kn = J['kn' + side], an = J['an' + side], k = p.userData.k, L1 = 0.42 * k, L2 = 0.41 * k, pel = J.pelvis;
  p.updateMatrixWorld(true);
  const A = pel.worldToLocal(ankleW.clone()), H = hp.position.clone(), o = pel.localToWorld(_v()), Pl = pel.worldToLocal(o.clone().add(poleW)).normalize();
  const d = A.clone().sub(H); let D = d.length(); D = clamp(D, Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.9995); const dir = d.normalize();
  const perp = Pl.clone().addScaledVector(dir, -Pl.dot(dir)); if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1); perp.normalize();
  const cosA = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const K = H.clone().addScaledVector(dir, L1 * cosA).addScaledVector(perp, L1 * sinA), t = K.clone().sub(H).normalize(), sv = H.clone().addScaledVector(dir, D).sub(K).normalize();
  const Y = t.clone().negate(); let Z = t.clone().multiplyScalar(sv.dot(t)).sub(sv); if (Z.lengthSq() < 1e-8) Z = perp.clone(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z);
  _lm.makeBasis(X, Y, Z); hp.quaternion.setFromRotationMatrix(_lm); kn.rotation.set(Math.acos(clamp(t.dot(sv), -1, 1)), 0, 0);
  if (qFoot) { kn.updateMatrixWorld(true); kn.getWorldQuaternion(_lq); an.quaternion.copy(_lq.invert().multiply(qFoot)); } }
// orientación del mundo de un pie: punta hacia «toe», planta sobre la superficie de normal «up»
function footQ(toe, up) { const Y = up.clone().normalize(), Z = toe.clone().addScaledVector(Y, -toe.dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
// un pie apoyado en la tabla: punto de la lija (u a lo largo, v a lo ancho de −1 a 1), giro del pie (a, radianes respecto a cruzado) y altura sobre ella
function footOnBoard(p, side, B, u, v, a, lift = 0, poleW = null) { B.updateMatrixWorld(true); const q = B.getWorldQuaternion(new THREE.Quaternion());
  const up = _v(0, 1, 0).applyQuaternion(q), toe = _v(Math.sin(a), 0, -Math.cos(a)).applyQuaternion(q);          // cruzado = la punta hacia −z de la tabla (el lado de los dedos)
  const F = B.localToWorld(_v(u, deckTopY(u, v * 0.9), v * deckHW(u) * 0.9)).addScaledVector(up, lift);
  const sY = p.userData.soleY, tZ = p.userData.toeZ, ank = F.clone().addScaledVector(up, sY).addScaledVector(toe, -tZ);
  legTo(p, side, ank, poleW || toe.clone().multiplyScalar(0.7).add(_v(0, 0.3, 0)), footQ(toe, up)); }
// un pie en el suelo (punto F, punta hacia toe)
function footOnGround(p, side, F, toe, up = _v(0, 1, 0), poleW = null) { const sY = p.userData.soleY, tZ = p.userData.toeZ, t = toe.clone().normalize(), ank = F.clone().addScaledVector(up, sY).addScaledVector(t, -tZ);
  legTo(p, side, ank, poleW || t.clone().add(_v(0, 0.2, 0)), footQ(t, up)); }
// coloca la persona para que la pelvis quede en el punto P del mundo con el giro q (cuerpo entero)
function placeBody(p, P, q) { p.quaternion.copy(q); const pelY = p.userData.J.pelvis.position.y; p.position.copy(P).addScaledVector(_v(0, 1, 0).applyQuaternion(q), -pelY); p.updateMatrixWorld(true); }
// brazos por ángulos (hombro x, z; codo x) en los dos lados: a = [shLx, shLz, elL, shRx, shRz, elR]
function armsA(p, a) { const J = p.userData.J; J.shL.rotation.set(a[0], 0, a[1]); J.elL.rotation.set(a[2], 0, 0); J.shR.rotation.set(a[3], 0, a[4]); J.elR.rotation.set(a[5], 0, 0); }
// cara: dolor, concentración, alegría, cansancio, sorpresa
const FACES = { dolor: { blink: 0.92, open: 0.45, smile: -0.6, brow: 0.3, tilt: -0.9 }, foco: { blink: 0.18, open: 0.04, smile: -0.1, brow: -0.35, tilt: 0.55, gy: -0.6 },
  alegria: { blink: 0.15, open: 0.85, smile: 1.0, brow: 0.6, tilt: -0.2 }, cansado: { blink: 0.45, open: 0.12, smile: -0.25, brow: 0.1, tilt: -0.5 }, sorpresa: { blink: 0, open: 0.7, smile: 0.1, brow: 0.9, tilt: -0.1 },
  risa: { blink: 0.55, open: 0.75, smile: 1.0, brow: 0.35, tilt: -0.25 }, decidido: { blink: 0.12, open: 0.0, smile: -0.05, brow: -0.5, tilt: 0.7 } };
function faceSet(p, t, name, extra = {}) { faceAt(p, t, { ...FACES[name], ...extra }); }
// ---------------------------------------------------------------- «Intento 200»: LO QUE HACE CADA UNO EN CADA PLANO
const QY = a => new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), a);
const QX = a => new THREE.Quaternion().setFromAxisAngle(_v(1, 0, 0), a);
const QZ = a => new THREE.Quaternion().setFromAxisAngle(_v(0, 0, 1), a);
// la tabla: centro, giro (rumbo, cabeceo con el morro arriba positivo, vuelta sobre su eje largo) y metros rodados
function boardAt(B, P, yaw = 0, pitch = 0, roll = 0, dist = 0) { B.position.copy(P); B.quaternion.copy(QY(yaw)).multiply(QZ(pitch)).multiply(QX(roll)); boardRoll(B, dist); B.updateMatrixWorld(true); }
// el amigo que graba: de pie, móvil delante de la cara apuntando a «aim»
function filming(p, t, P, aim) { poseReset(p); const d = aim.clone().sub(P); p.position.copy(P); p.rotation.set(0, Math.atan2(d.x, d.z), 0); breathe(p, t); p.updateMatrixWorld(true);
  const J = p.userData.J, head = J.head.localToWorld(_v(0, 0.1, 0)), fw = aim.clone().sub(head).normalize(), ph = CAST.phone;
  const pp = head.clone().addScaledVector(fw, 0.36).add(_v(0, -0.06, 0)); ph.position.copy(pp); ph.lookAt(head); ph.rotateY(0); ph.updateMatrixWorld(true);
  reachTo(p, 'R', ph.localToWorld(_v(-0.032, -0.035, -0.012)), 1, _v(0.4, -1, -0.2)); reachTo(p, 'L', ph.localToWorld(_v(0.036, -0.045, -0.012)), 1, _v(-0.4, -1, -0.2));
  lookAtP(p, aim, 0.6); faceSet(p, t, 'risa'); }
// sentada en el banco de granito, mirando al chaval
function sittingLedge(p, t, P, yaw, look) { poseReset(p); poseSit(p, 0.18); p.position.copy(P); p.rotation.set(0, yaw, 0); breathe(p, t); const J = p.userData.J;
  J.shL.rotation.set(-0.5, 0, -0.18); J.elL.rotation.x = -0.9; J.shR.rotation.set(-0.45, 0, 0.2); J.elR.rotation.x = -1.0; J.knL.rotation.x += 0.15; J.anL.rotation.x = -0.2;
  p.updateMatrixWorld(true); lookAtP(p, look, 0.8); faceSet(p, t, 'risa'); }
function animAt(t, sh, st) { const A = CAST.A, B = CAST.B, C = CAST.C, bd = CAST.board, L = PZ.LINE;
  for (const p of [A, B, C]) p.visible = true; CAST.phone.visible = true; bd.visible = true;
  if (typeof sh.act === 'function') { sh.act(t, t - sh.t0, sh); return; }
  if (sh.act === 'lab') { const τ = t + (sh.t0 ?? -1); if (sh.clip === 'clean') poseTrick(A, bd, τ); else poseFall(A, bd, τ, sh.clip); faceSet(A, t, 'foco'); B.visible = C.visible = false; CAST.phone.visible = false; return; }
  if (sh.act === 'airflip') {
    // en el aire sobre la escalera, a media vuelta de la tabla (se ve el dibujo de abajo), rodillas recogidas, brazos abiertos, mirando la tabla
    const bc = _v(1.32, 1.98, L); boardAt(bd, bc, 0.06, 0.1, 2.35, 3.1);
    poseReset(A); const J = A.userData.J; placeBody(A, _v(1.24, 2.74, L - 0.03), QY(Math.PI + 0.12));
    J.spine.rotation.x = 0.32; J.chest.rotation.x = 0.12; J.neck.rotation.x = 0.18; J.head.rotation.set(0.42, 0.18, 0); J.pelvis.rotation.y = 0.1;
    armsA(A, [-0.55, -1.2, -0.55, 0.5, 1.05, -0.75]); J.elL.rotation.y = 0.4;
    const ax = _v(1, 0, 0).applyQuaternion(bd.quaternion), up = _v(0, 1, 0);
    footOnGround(A, 'L', bc.clone().addScaledVector(ax, 0.13).add(_v(0, 0.2, -0.02)), _v(0.35, -0.1, -1), _v(0.15, 1, 0.05), _v(0.05, 0.45, -1));
    footOnGround(A, 'R', bc.clone().addScaledVector(ax, -0.3).add(_v(0, 0.27, 0.01)), _v(-0.1, -0.25, -1), _v(-0.1, 1, 0.2), _v(0.0, 0.45, -1));
    faceSet(A, t, 'foco', { gx: 0.15, gy: -0.9 });
    filming(B, t, _v(4.4, 0, 0.9), _v(1.3, 2.2, L));
    sittingLedge(C, t, _v(0.42, 0, 5.6), Math.PI / 2 - 0.5, _v(1.3, 2.2, L));
  } else if (sh.act === 'top' || sh.act === 'face') {
    // arriba de la escalera: el pie de delante en la tabla, el de atrás en el suelo; mira escalera abajo, al sol, decidido
    const bc = _v(-0.5, PZ.H + BD.GY, L + 0.02); boardAt(bd, bc, 0.05, 0, 0, 0);
    poseReset(A); const J = A.userData.J; placeBody(A, _v(-0.78, PZ.H + 0.92, L + 0.05), QY(Math.PI + 0.3));
    J.spine.rotation.x = 0.06; J.pelvis.rotation.y = -0.05; armsA(A, [0.05, -0.12, -0.35, 0.1, 0.16, -0.5]); J.elL.rotation.y = 0.2;
    footOnBoard(A, 'L', bd, 0.13, -0.05, 0.45, 0); footOnGround(A, 'R', _v(-1.12, PZ.H, L - 0.02), _v(-0.15, 0, -1));
    A.updateMatrixWorld(true); if (sh.act === 'face') { lookAtP(A, _v(3.5, 1.4, L - 3.4), 1.0); faceSet(A, t, 'decidido', { gx: 0.25, gy: -0.25 }); } else { lookAtP(A, _v(4.5, 1.3, L - 1.2), 1.0); J.neck.rotation.y = 0.25; faceSet(A, t, 'decidido', { gx: 0.35, gy: -0.15 }); }
    filming(B, t, _v(5.5, 0, 2.5), _v(-0.6, 2.3, L)); sittingLedge(C, t, _v(0.42, 0, 5.6), Math.PI / 2 - 0.5, _v(-0.6, 2.3, L));
  } else if (sh.act === 'sitface') {
    // sentado en el sexto escalón, cansado, con la tabla de pie a su lado; mira hacia arriba, a lo alto de la escalera
    const x0 = 2.1, ys = groundY(x0, L); poseReset(A); poseSit(A, 0.3); const J = A.userData.J; A.position.set(x0, ys, L); A.rotation.set(0, Math.PI / 2 + 0.45, 0);
    J.pelvis.position.y = 0.13; A.updateMatrixWorld(true);
    footOnGround(A, 'L', _v(x0 + 0.72, 0, L - 0.2), _v(1, 0, -0.3)); footOnGround(A, 'R', _v(x0 + 0.62, 0, L + 0.22), _v(1, 0, 0.3));
    J.spine.rotation.x = 0.35; J.chest.rotation.x = 0.1; armsA(A, [-0.9, -0.12, -1.1, -0.85, 0.15, -1.15]); J.elL.rotation.y = 0.3; J.elR.rotation.y = -0.3;
    A.updateMatrixWorld(true); lookAtP(A, _v(-1.2, 2.6, L - 0.6), 0.9); J.neck.rotation.x = -0.1;
    faceSet(A, t, 'decidido', { gx: -0.2, gy: 0.35 });
    const bc = _v(x0 + 0.35, 0.405, L + 0.55); boardAt(bd, bc, 0.4, Math.PI / 2 - 0.08, Math.PI, 0);
    filming(B, t, _v(6.5, 0, 1.4), _v(2.3, 1.0, L)); B.visible = false; CAST.phone.visible = false;
    sittingLedge(C, t, _v(0.42, 0, 5.6), Math.PI / 2 - 0.5, _v(2.3, 1.0, L)); }
}
// ---------------------------------------------------------------- «Intento 200»: EL TRUCO Y LAS CAÍDAS (todo depende de τ, los segundos desde el «pop»; antes, negativo)
// Física de verdad en lo que se ve: la pelvis sigue una parábola (g = 9,81) desde que despega; la tabla gira una vuelta entera sobre su eje largo en 0,28 s;
// llega a la plaza de abajo cuando sus ruedas tocan el suelo (SK.tL); al caer, el cuerpo amortigua (rodillas) y sigue rodando.
// Va «de regular»: pie izquierdo delante, mirando a −z, avanzando hacia +x (el morro de la tabla).
const SK = { v: 4.6, x0: -0.3, vy: 3.0, g: 9.81 };
SK.deckT = PZ.H + BD.GY + BD.TH / 2; SK.gDeck = BD.GY + BD.TH / 2;                  // altura de la lija con la tabla plana arriba (terraza) y abajo (plaza)
// distancia pelvis–planta del pie: montando 0,80; agachado 0,56; estirado al saltar 0,70; recogido 0,42; al coger la tabla 0,60; al llegar al suelo 0,72
const DK = { T: [-0.32, -0.06, 0.0, 0.1, 0.22, 0.4, 0.62], V: [0.8, 0.56, 0.7, 0.52, 0.42, 0.6, 0.72] };
const dAir = τ => mono(τ, DK.T, DK.V);
const yBall = τ => SK.deckT + 0.7 + SK.vy * τ - 0.5 * SK.g * τ * τ;
SK.tL = (() => { let a = 0.3, b = 1.5; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (yBall(m) - dAir(m) > SK.gDeck) a = m; else b = m; } return (a + b) / 2; })();
SK.xL = SK.x0 + SK.v * SK.tL;
const DL = { T: [0, 0.05, 0.13, 0.35, 0.75], V: [0.72, 0.6, 0.48, 0.62, 0.8] };        // al caer: amortigua y se levanta
// ---- posturas (ángulos de las articulaciones; lo que no está, como de pie). Brazos: hombro x<0 adelante, z hacia fuera; codo x<0 doblado.
// Piernas (solo cuando van sueltas): cadera x<0 muslo adelante; rodilla x>0 doblada; tobillo x>0 punta abajo.
const PO = {
  RIDE: { spine: [0.12, 0, 0], chest: [0.05, -0.22, 0], neck: [0, -0.25, 0], head: [0.05, -0.55, 0], shL: [-0.15, 0, -0.32], elL: [-0.45, 0, 0], shR: [0.1, 0, 0.36], elR: [-0.4, 0, 0] },
  CROUCH: { spine: [0.55, 0, 0], chest: [0.18, -0.15, 0], neck: [-0.15, -0.2, 0], head: [0.1, -0.45, 0], shL: [-0.65, 0, -0.38], elL: [-1.0, 0, 0], shR: [0.55, 0, 0.42], elR: [-0.55, 0, 0] },
  AIRUP: { spine: [0.28, 0, 0], chest: [0.08, -0.1, 0], neck: [0.15, 0, 0], head: [0.35, -0.2, 0], shL: [-0.45, 0, -1.15], elL: [-0.55, 0, 0], shR: [0.4, 0, 1.05], elR: [-0.7, 0, 0] },
  CATCH: { spine: [0.22, 0, 0], chest: [0.06, -0.12, 0], neck: [0.12, 0, 0], head: [0.3, -0.25, 0], shL: [-0.3, 0, -0.95], elL: [-0.45, 0, 0], shR: [0.3, 0, 0.88], elR: [-0.5, 0, 0] },
  ABSORB: { spine: [0.42, 0, 0], chest: [0.12, -0.15, 0], neck: [-0.05, -0.1, 0], head: [0.15, -0.4, 0], shL: [-0.55, 0, -0.65], elL: [-0.65, 0, 0], shR: [0.45, 0, 0.7], elR: [-0.6, 0, 0] },
  YES: { spine: [-0.08, 0, 0], chest: [-0.1, -0.1, 0], neck: [-0.2, 0, 0], head: [-0.25, -0.3, 0], shL: [-0.3, 0, -2.55], elL: [-0.5, 0, 0], shR: [-0.3, 0, 2.5], elR: [-0.55, 0, 0] },
  // caídas
  FLAIL: { spine: [-0.1, 0.2, 0.1], chest: [0, 0.1, 0], head: [-0.25, 0, 0], shL: [-1.9, 0, -0.5], elL: [-0.3, 0, 0], shR: [0.6, 0, 1.7], elR: [-0.25, 0, 0], hpL: [-0.6, 0, -0.15], knL: [0.7, 0, 0], hpR: [0.15, 0, 0.2], knR: [0.4, 0, 0] },
  BRACE: { spine: [0.3, 0, 0], chest: [0.1, 0, 0], neck: [-0.35, 0, 0], head: [-0.3, 0, 0], shL: [-1.5, 0, -0.3], elL: [-0.2, 0, 0], shR: [-1.4, 0, 0.35], elR: [-0.2, 0, 0], hpL: [-0.55, 0, -0.1], knL: [0.75, 0, 0], hpR: [-0.15, 0, 0.1], knR: [0.55, 0, 0], anL: [0.4, 0, 0], anR: [0.4, 0, 0] },
  PRONE: { spine: [0.05, 0, 0], neck: [-0.3, 0.35, 0], head: [-0.15, 1.05, 0], shL: [-2.3, 0, -0.45], elL: [-1.35, 0, 0], shR: [-0.35, 0, 0.55], elR: [-0.45, 0, 0], hpL: [-0.45, 0, -0.25], knL: [0.95, 0, 0], hpR: [0.05, 0, 0.1], knR: [0.2, 0, 0], anL: [0.55, 0, 0], anR: [0.75, 0, 0] },
  SITFALL: { spine: [0.1, 0, 0], chest: [0.05, 0, 0], head: [0.2, 0, 0], shL: [0.75, 0, -0.35], elL: [-0.2, 0, 0], shR: [0.7, 0, 0.35], elR: [-0.2, 0, 0], hpL: [-1.35, 0, -0.2], knL: [0.85, 0, 0], hpR: [-1.2, 0, 0.2], knR: [0.5, 0, 0] },
  SUPINE: { spine: [0.15, 0, 0], neck: [0.25, 0, 0], head: [0.2, 0.3, 0], shL: [-0.2, 0, -0.9], elL: [-1.2, 0, 0], shR: [-2.35, 0, 0.55], elR: [-2.25, 0, 0], hpL: [-1.0, 0, -0.15], knL: [1.5, 0, 0], hpR: [-0.3, 0, 0.15], knR: [0.4, 0, 0] },
  KNEES: { spine: [0.2, 0, 0], neck: [-0.4, 0, 0], head: [-0.3, 0, 0], shL: [-1.55, 0, -0.12], elL: [-0.1, 0, 0], shR: [-1.55, 0, 0.12], elR: [-0.1, 0, 0], hpL: [-1.45, 0, -0.08], knL: [1.65, 0, 0], hpR: [-1.4, 0, 0.08], knR: [1.6, 0, 0], anL: [0.9, 0, 0], anR: [0.9, 0, 0] },
  TIRED: { spine: [0.85, 0, 0], chest: [0.15, 0, 0], neck: [-0.35, 0, 0], head: [-0.25, 0, 0], shL: [-0.95, 0, -0.12], elL: [-0.25, 0, 0], shR: [-0.95, 0, 0.12], elR: [-0.25, 0, 0], hpL: [-0.45, 0, -0.1], knL: [0.45, 0, 0], hpR: [-0.45, 0, 0.1], knR: [0.45, 0, 0], anL: [-0.05, 0, 0], anR: [-0.05, 0, 0] },
  HEAD: { spine: [0.05, 0, 0], head: [-0.15, 0, 0], shL: [-2.3, 0, -0.55], elL: [-2.0, 0, 0], shR: [-2.3, 0, 0.55], elR: [-2.0, 0, 0] },
  RUNA: { spine: [0.25, 0, 0], chest: [0.05, 0, 0], head: [-0.15, 0, 0], shL: [-0.2, 0, -0.45], elL: [-1.1, 0, 0], shR: [-0.2, 0, 0.45], elR: [-1.1, 0, 0] },
  SHINSIT: { spine: [0.6, 0, 0], chest: [0.15, 0, 0], head: [0.4, 0, 0], shL: [-1.0, 0, -0.05], elL: [-0.55, 0, 0], shR: [-1.05, 0, 0.1], elR: [-0.5, 0, 0], hpL: [-1.8, 0, -0.1], knL: [2.1, 0, 0], hpR: [-1.25, 0, 0.2], knR: [0.35, 0, 0] },
  SHIN: { spine: [0.55, 0, 0], chest: [0.15, 0, 0], neck: [0.1, 0, 0], head: [0.35, 0, 0], shL: [-0.9, 0, -0.05], elL: [-0.5, 0, 0], shR: [-0.95, 0, 0.1], elR: [-0.45, 0, 0], hpL: [-1.35, 0, -0.1], knL: [1.9, 0, 0], hpR: [-0.15, 0, 0.05], knR: [0.25, 0, 0] },
};
const JN = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'wrL', 'shR', 'elR', 'wrR', 'hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'], LEGJ = new Set(['hpL', 'knL', 'anL', 'hpR', 'knR', 'anR']);
const PREST = { shL: [0, 0, -0.06], shR: [0, 0, 0.06], elL: [-0.12, 0, 0], elR: [-0.12, 0, 0] };
const pv = (P, n) => P[n] || PREST[n] || [0, 0, 0];
// mezcla de dos posturas (u de 0 a 1); legs = false deja las piernas como estén
function poseBlend(p, A, B, u, legs = true) { const J = p.userData.J; for (const n of JN) { if (!legs && LEGJ.has(n)) continue; const a = pv(A, n), b = pv(B, n); J[n].rotation.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)); } }
// pista de posturas: [[τ, 'NOMBRE'], …] → la mezcla que toca en τ (con suavizado)
function poseTrack(p, keys, τ, legs = true) { let i = 0; while (i < keys.length - 1 && τ >= keys[i + 1][0]) i++;
  if (i >= keys.length - 1 || τ <= keys[0][0]) { const k = τ <= keys[0][0] ? keys[0] : keys[keys.length - 1]; poseBlend(p, PO[k[1]], PO[k[1]], 0, legs); return; }
  const u = ss(clamp((τ - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); poseBlend(p, PO[keys[i][1]], PO[keys[i + 1][1]], u, legs); }
// giro del cuerpo a partir de hacia dónde va la columna (S) y hacia dónde mira el pecho (F)
function bodyQ(S, F) { const Y = S.clone().normalize(), Z = F.clone().addScaledVector(Y, -F.dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
// pistas de vectores: [[τ, [x, y, z]], …] con interpolación monótona por componente
function vtrack(keys, τ) { const T = keys.map(k => k[0]); return _v(mono(τ, T, keys.map(k => k[1][0])), mono(τ, T, keys.map(k => k[1][1])), mono(τ, T, keys.map(k => k[1][2]))); }
function strack(keys, τ) { return mono(τ, keys.map(k => k[0]), keys.map(k => k[1])); }
// ---- el suelo: nada del cuerpo lo atraviesa (si algo se mete, se sube el cuerpo entero)
const PROBES = [['head', 0, 0.11, 0, 0.13], ['chest', 0, 0.16, 0, 0.13], ['spine', 0, 0.05, 0, 0.13], ['pelvis', 0, -0.03, 0, 0.13], ['elL', 0, 0, 0, 0.045], ['elR', 0, 0, 0, 0.045], ['wrL', 0, -0.05, 0, 0.035], ['wrR', 0, -0.05, 0, 0.035],
  ['knL', 0, 0, 0, 0.065], ['knR', 0, 0, 0, 0.065], ['anL', 0, -0.06, 0.1, 0.03], ['anR', 0, -0.06, 0.1, 0.03], ['anL', 0, -0.06, -0.05, 0.03], ['anR', 0, -0.06, -0.05, 0.03], ['shL', 0, 0, 0, 0.06], ['shR', 0, 0, 0, 0.06]];
function groundFix(p) { p.updateMatrixWorld(true); const J = p.userData.J, k = p.userData.k; let lift = 0;
  for (const [n, x, y, z, r] of PROBES) { const w = J[n].localToWorld(_v(x * k, y * k, z * k)); const g = groundY(w.x, w.z); lift = Math.max(lift, g + r * k - w.y); }
  if (lift > 0) { p.position.y += lift; p.updateMatrixWorld(true); } return lift; }
// ---- la tabla durante el truco (marco «virtual» sin la vuelta: para poner los pies)
const PITCH = { T: [-0.06, 0.0, 0.06, 0.18, 0.4], V: [0, 0.36, 0.3, 0.0, 0.0] };
const GAP = { T: [0, 0.06, 0.14, 0.24, 0.34, 0.38], V: [0, 0.03, 0.1, 0.11, 0.03, 0] };
const flipRoll = (τ, t0 = 0.08, d = 0.28, turns = 1) => { const u = clamp((τ - t0) / d); return turns * (2 * Math.PI * u - Math.sin(2 * Math.PI * u)); };
// pies sobre la tabla (u a lo largo, v a lo ancho, lift encima, a = giro del pie): delante (izquierdo) y detrás (derecho)
const FEET = { T: [-0.32, -0.1, 0.0, 0.08, 0.16, 0.3, 0.38],
  L: { u: [0.17, 0.06, 0.08, 0.24, 0.2, 0.15, 0.15], v: [0, 0, 0, 0.3, 1.6, 0.4, 0], lift: [0, 0, 0, 0.04, 0.12, 0.1, 0], a: [0.5, 0.35, 0.35, 0.6, 0.8, 0.4, 0.3] },
  R: { u: [-0.2, -0.33, -0.34, -0.3, -0.25, -0.2, -0.17], v: [0, 0, 0, 0, 0, 0, 0], lift: [0, 0, 0, 0.02, 0.1, 0.09, 0], a: [0.12, 0.25, 0.25, 0.2, 0.15, 0.1, 0.1] } };
// estado del truco limpio en τ: tabla (centro, rumbo, cabeceo, vuelta, metros rodados) y cuerpo (pelvis, distancia a la planta)
function trickState(τ) { const L = PZ.LINE, s = {}; const xb = τ <= SK.tL ? SK.x0 + SK.v * τ : SK.xL + 4.3 * (τ - SK.tL) - 0.15 * (τ - SK.tL) ** 2;
  s.pitch = mono(τ, PITCH.T, PITCH.V); s.roll = flipRoll(τ); s.yaw = 0.06 * Math.sin(clamp(τ, 0, 0.8) * 7) * (τ > 0 && τ < SK.tL ? 1 : 0);
  let ys, yp, yb;
  if (τ < 0) { ys = SK.deckT; yp = ys + dAir(τ); yb = PZ.H + BD.GY + (τ > -0.06 ? 0.18 * Math.sin(s.pitch) : 0); }
  else if (τ < SK.tL) { yp = yBall(τ); ys = yp - dAir(τ); const yf = ys - BD.TH / 2 - mono(τ, GAP.T, GAP.V), ypv = PZ.H + BD.GY + 0.18 * Math.sin(s.pitch); yb = lerp(ypv, yf, ss(clamp(τ / 0.1))); }
  else { ys = SK.gDeck; yp = ys + mono(τ - SK.tL, DL.T, DL.V); yb = BD.GY; }
  s.board = _v(xb, yb, L); s.pel = _v(xb + 0.02, yp, L + 0.03); s.sole = ys; s.dist = xb + 8;
  return s; }
// pies: punto de apoyo y orientación en el marco virtual de la tabla (sin la vuelta)
function trickFeet(p, s, τ, w = 1) { const Rv = QY(s.yaw).multiply(QZ(s.pitch)), up = _v(0, 1, 0).applyQuaternion(Rv);
  for (const side of ['L', 'R']) { const F = FEET[side], u = mono(τ, FEET.T, F.u), v = mono(τ, FEET.T, F.v), lf = mono(τ, FEET.T, F.lift), a = mono(τ, FEET.T, F.a);
    const tr = ss(clamp((τ - PUSH.end) / 0.3)); let aa = side === 'L' ? lerp(Math.PI / 2 - 0.15, a, tr) : a;
    const loc = _v(u, deckTopY(u, clamp(v, -1, 1)) + lf, v * deckHW(u) * 0.9).applyQuaternion(Rv); let P = s.board.clone().add(loc); const toe = _v(Math.sin(aa), 0, -Math.cos(aa)).applyQuaternion(Rv);
    if (side === 'R' && tr < 1) { const G0 = _v(s.board.x - 0.54, PZ.H, PZ.LINE - 0.2); P = G0.lerp(P, tr); P.y += 0.12 * Math.sin(Math.PI * tr); }
    footOnGround(p, side, P, toe, up, toe.clone().multiplyScalar(0.8).add(_v(side === 'L' ? 0.15 : -0.1, 0.35, 0))); } }
// el chaval haciendo el truco limpio en τ (también la base de las caídas hasta que se separan)
const PUSH = { P: 0.72, c: 0.3, end: -0.62 };
function posePush(p, B, τ) { const s = trickState(τ), J = p.userData.J, ph = ((τ - PUSH.end) / PUSH.P % 1 + 1) % 1, x0 = s.board.x, L = PZ.LINE; poseReset(p);
  boardAt(B, s.board, 0, 0, 0, s.dist); const k = p.userData.k;
  // fases: 0–c apoyado (el pie se queda quieto en el suelo y la tabla avanza), c–1 vuelve por el aire hacia delante
  const contact = ph < PUSH.c, cs = contact ? ph / PUSH.c : (ph - PUSH.c) / (1 - PUSH.c), xs = 0.38 - 0.92 * (contact ? cs : 1 - cs);
  const foot = _v(x0 + xs, PZ.H + (contact ? 0 : 0.11 * Math.sin(Math.PI * cs)), L - 0.2), D = 0.78 - (contact ? 0.07 * Math.sin(Math.PI * cs) : 0);
  poseBlend(p, PO.RIDE, PO.RIDE, 0, false); J.chest.rotation.set(0.05, 0.1, 0); J.head.rotation.set(0.12, 0, 0); J.neck.rotation.set(0, 0, 0);
  J.shL.rotation.set(0.25 * Math.sin(ph * TAU), 0, -0.18); J.shR.rotation.set(-0.35 * Math.sin(ph * TAU), 0, 0.2); J.elL.rotation.x = -0.35; J.elR.rotation.x = -0.4;
  placeBody(p, _v(x0 + 0.02, SK.deckT + D + 0.02, L - 0.08), bodyQ(_v(0.12, 1, 0), _v(1, 0, -0.12)));
  footOnBoard(p, 'L', B, 0.1, -0.1, Math.PI / 2 - 0.15, 0, _v(1, 0.2, 0)); footOnGround(p, 'R', foot, _v(1, 0, -0.05), _v(0, 1, 0), _v(1, 0.3, 0));
  p.updateMatrixWorld(true); lookAtP(p, _v(x0 + 4, PZ.H + 0.3, L), 0.8); return s; }
function poseTrick(p, B, τ, o = {}) { if (τ < PUSH.end) return posePush(p, B, τ); const s = trickState(τ); poseReset(p);
  boardAt(B, s.board, s.yaw, s.pitch, s.roll, s.dist);
  poseTrack(p, o.poses || [[-0.6, 'RIDE'], [-0.2, 'CROUCH'], [0.0, 'AIRUP'], [0.3, 'CATCH'], [SK.tL, 'CATCH'], [SK.tL + 0.12, 'ABSORB'], [SK.tL + 0.7, 'RIDE']], τ, false);
  const lean = τ > 0 && τ < SK.tL ? 0.1 : 0.04, tr = ss(clamp((τ - PUSH.end) / 0.3)); placeBody(p, s.pel, bodyQ(_v(lean, 1, 0), _v(lerp(1, 0.12, tr), 0, lerp(-0.12, -1, tr))));
  trickFeet(p, s, τ); p.updateMatrixWorld(true);
  if (τ > -0.4 && τ < SK.tL + 0.25) lookAtP(p, s.board.clone().add(_v(0.25, 0, 0)), 0.75); else lookAtP(p, s.board.clone().add(_v(4, 1.2, 0)), 0.7);
  return s; }

// ---- LAS CAÍDAS: hasta «sep» es el truco (con la vuelta de la tabla que toque: turns); luego el cuerpo y la tabla siguen sus claves (tiempos desde que la
// tabla llega al suelo, s = τ − SK.tL; posiciones con z relativa a la línea). Cuerpo: [s, pelvis, columna S, pecho F, postura]. Tabla: [s, centro, [rumbo, cabeceo, vuelta]].
// run: tramo en que corre (las piernas con el paso de andar sin patinar, ph = metros / 1,05 / amplitud).
const TAU = Math.PI * 2, UD = BD.KH + BD.TH / 2;                                          // UD: altura del centro con la tabla boca abajo (apoyada en morro y cola)
const FALLS = {
  slam: { turns: 1.11, sep: -0.03, poses: [[0.1, 'FLAIL'], [0.3, 'BRACE'], [0.62, 'PRONE']],
    body: [[0.1, [4.28, 0.64, 0.05], [0.42, 0.9, 0], [0.25, -0.1, -1]], [0.22, [4.75, 0.48, 0.06], [0.78, 0.62, -0.1], [0.3, -0.35, -0.9]], [0.36, [5.25, 0.3, 0.08], [0.95, 0.3, -0.12], [0.2, -0.75, -0.6]],
      [0.48, [5.6, 0.2, 0.1], [1, 0.12, -0.15], [0.05, -0.95, -0.3]], [0.8, [6.3, 0.15, 0.14], [1, 0.03, -0.18], [0, -1, -0.08]], [1.3, [6.55, 0.14, 0.15], [1, 0.02, -0.2], [0.02, -1, -0.05]]],
    board: [[0.02, [3.86, 0.1, 0], [0, 0, TAU + 0.9]], [0.18, [4.75, 0.3, 0.12], [0.3, -0.2, TAU + 2.2]], [0.4, [5.7, UD, 0.3], [0.55, 0, 3 * Math.PI]], [1.3, [7.6, UD, 0.6], [0.75, 0, 3 * Math.PI]]] },
  upside: { turns: 0.5, sep: 0.0, poses: [[0.12, 'FLAIL'], [0.28, 'SITFALL'], [0.55, 'SUPINE']],
    body: [[0.12, [4.25, 0.62, 0.12], [0.2, 0.92, 0.35], [0.1, 0.35, -0.95]], [0.28, [4.65, 0.24, 0.3], [0.25, 0.7, 0.65], [0.05, 0.65, -0.75]], [0.5, [4.95, 0.16, 0.4], [0.2, 0.35, 0.92], [0, 0.92, -0.35]], [1.1, [5.05, 0.15, 0.42], [0.15, 0.3, 0.95], [0, 0.95, -0.3]]],
    board: [[0.0, [3.77, UD + 0.02, 0], [0, 0, Math.PI]], [0.25, [5.2, UD, -0.6], [0.6, 0, Math.PI]], [1.0, [6.8, UD, -1.5], [1.1, 0, Math.PI]]] },
  back: { turns: 1, sep: 0.02, poses: [[0.08, 'FLAIL'], [0.25, 'SITFALL'], [0.5, 'SUPINE']],
    body: [[0.08, [4.1, 0.68, 0.0], [-0.25, 0.97, 0.05], [0.1, 0, -1]], [0.25, [4.35, 0.3, 0.05], [-0.6, 0.8, 0.1], [0.05, 0.3, -0.95]], [0.45, [4.5, 0.17, 0.06], [-0.92, 0.38, 0.1], [0, 0.8, -0.6]], [1.0, [4.55, 0.15, 0.06], [-0.95, 0.3, 0.05], [0, 0.95, -0.3]]],
    board: [[0.3, [5.6, BD.GY, 0], [0, 0, TAU]], [1.5, [9.5, BD.GY, 0.3], [0.08, 0, TAU]]], roll: [[0, 0], [0.3, 1.8], [1.5, 7.2]] },
  hands: { turns: 1, sep: 0.06, poses: [[0.15, 'FLAIL'], [0.32, 'BRACE'], [0.55, 'KNEES']],
    body: [[0.15, [4.4, 0.6, -0.05], [0.1, 0.95, -0.3], [0.12, -0.3, -0.95]], [0.32, [4.75, 0.45, -0.3], [0.1, 0.6, -0.8], [0.05, -0.8, -0.6]], [0.55, [4.9, 0.52, -0.3], [0.05, 0.22, -0.98], [0, -1, -0.15]], [1.4, [4.95, 0.5, -0.3], [0.05, 0.25, -0.97], [0, -1, -0.18]]],
    board: [[0.4, [6.0, BD.GY, 0.1], [0.05, 0, TAU]], [1.6, [9.4, BD.GY, 0.4], [0.12, 0, TAU]]], roll: [[0, 0], [0.4, 2.2], [1.6, 6.8]] },
  runout: { turns: 2.3, sep: 0.3, run: [0.0, 1.25], poses: [[0.0, 'CATCH'], [0.15, 'RUNA'], [1.2, 'RUNA'], [1.5, 'TIRED']],
    body: [[0.0, [3.78, 0.86, 0.0], [0.15, 1, 0], [0.2, 0, -1]], [0.3, [4.9, 0.9, -0.1], [0.3, 1, -0.1], [0.8, 0, -0.6]], [0.7, [6.1, 0.9, -0.15], [0.25, 1, 0], [1, 0, -0.1]], [1.25, [6.9, 0.88, -0.15], [0.1, 1, 0], [1, 0, 0.05]], [1.6, [7.05, 0.74, -0.15], [0.45, 0.9, 0], [1, -0.3, 0.05]]],
    board: [[0.0, [3.95, 0.25, 0.9], [0.4, 0.3, 4.2 * Math.PI]], [0.18, [4.6, 0.32, 1.25], [0.9, 0.1, 4.7 * Math.PI]], [0.36, [5.3, UD, 1.45], [1.3, 0, 5 * Math.PI]], [1.2, [6.7, UD, 2.1], [2.0, 0, 5 * Math.PI]]] },
  shin: { turns: 1, sep: 0.2, poses: [[0.2 - SK.tL + 0.08, 'SHIN'], [0.4, 'SHIN'], [0.6, 'SHINSIT']],
    body: [[0.0, [3.77, 0.97, 0.0], [0.15, 1, 0], [0.15, 0, -1]], [0.18, [4.3, 0.82, 0.02], [0.2, 0.95, 0.15], [0.15, 0, -1]], [0.45, [4.6, 0.24, 0.15], [0.15, 0.85, 0.5], [0.1, 0.4, -0.9]], [1.0, [4.7, 0.2, 0.2], [0.1, 0.8, 0.6], [0.1, 0.5, -0.85]]],
    board: [[0.3 - SK.tL, [1.3, 1.45, -0.15], [0.2, -0.3, 2.6]], [-0.1, [4.25, UD, -0.4], [0.5, 0, Math.PI]], [0.8, [5.6, UD, -0.7], [0.9, 0, Math.PI]]] },
};
FALLS.fly = { turns: 1.6, sep: -0.55, run: [0.0, 1.2], poses: [[-0.2, 'CATCH'], [0.15, 'RUNA'], [1.15, 'RUNA'], [1.45, 'TIRED']],
  body: FALLS.runout.body, board: [[-0.42, [2.4, 1.2, 0.05], [0.4, -0.2, 2.6 * Math.PI]], [-0.2, [4.1, 0.62, 0.15], [1.2, -0.1, 3.4 * Math.PI]], [0.0, [5.6, 0.3, 0.2], [2.0, 0.0, 4.0 * Math.PI]], [0.2, [7.0, 0.22, 0.25], [2.6, 0.1, 4.5 * Math.PI]]] };
// el 199: cae bien, rueda, y una rueda se clava en una junta: la tabla se para en seco y él sale despedido corriendo, se lleva las manos a la cabeza
FALLS.almost = { turns: 1, sep: 0.5, run: [0.52, 1.3], poses: [[0.5, 'RIDE'], [0.62, 'FLAIL'], [0.8, 'RUNA'], [1.3, 'RUNA'], [1.6, 'HEAD']],
  body: [[0.62, [6.25, 0.8, 0.0], [0.45, 0.9, 0], [0.5, 0, -0.85]], [0.8, [6.95, 0.86, -0.05], [0.35, 1, 0], [0.9, 0, -0.4]], [1.3, [8.3, 0.9, -0.1], [0.15, 1, 0], [1, 0, -0.1]], [1.65, [8.75, 0.9, -0.1], [0, 1, 0], [0.6, 0, -0.8]]],
  board: [[0.56, [5.97, BD.GY + 0.02, 0], [0, -0.12, TAU]], [0.7, [6.05, BD.GY, 0.02], [0.05, 0, TAU]], [1.6, [6.08, BD.GY, 0.03], [0.08, 0, TAU]]], roll: [[0, 0], [0.5, 2.1], [0.6, 2.6], [1.6, 2.65]] };
const _legQ = {};
function legQuats(p) { const J = p.userData.J; return ['hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'].map(n => J[n].quaternion.clone()); }
function poseFall(p, B, τ, kind) { const F = FALLS[kind], L = PZ.LINE, sepT = SK.tL + F.sep;
  const turns = F.turns ?? 1, tState = τ2 => { const s = trickState(τ2); s.roll = flipRoll(τ2, 0.08, 0.28 * Math.max(1, turns), turns); return s; };
  if (τ <= sepT) { const s = poseTrick(p, B, τ); boardAt(B, s.board, s.yaw, s.pitch, flipRoll(τ, 0.08, 0.28 * Math.max(1, turns), turns), s.dist); return s; }
  // pose de las piernas justo al separarse (para mezclar sin saltos)
  if (!_legQ[kind]) { poseTrick(p, B, sepT); _legQ[kind] = legQuats(p); }
  const s0 = tState(sepT), sτ = τ - SK.tL, s1 = F.sep;
  const bk = [[s1, [s0.pel.x, s0.pel.y, s0.pel.z - L], [0.1, 1, 0], [0.12, 0, -1]], ...F.body.filter(k => k[0] > s1)];
  const P = vtrack(bk.map(k => [k[0], k[1]]), sτ); P.z += L; const Sv = vtrack(bk.map(k => [k[0], k[2]]), sτ), Fv = vtrack(bk.map(k => [k[0], k[3]]), sτ);
  poseReset(p); const pk = [[s1, sepT < 0.3 ? 'AIRUP' : 'CATCH'], ...F.poses.filter(k => k[0] > s1)]; poseTrack(p, pk.map(k => [k[0] + SK.tL, k[1]]), τ, true);
  // corre: piernas con el paso sin patinar; la distancia es la recorrida por la pelvis desde que empieza a correr
  if (F.run && sτ > F.run[0]) { let d = 0, prev = vtrack(bk.map(k => [k[0], k[1]]), F.run[0]); for (let u = F.run[0] + 0.02; u <= Math.min(sτ, F.run[1] + 0.3); u += 0.02) { const q = vtrack(bk.map(k => [k[0], k[1]]), u); d += Math.hypot(q.x - prev.x, q.z - prev.z); prev = q; }
    const amp = 1.25 * (1 - ss(clamp((sτ - F.run[1]) / 0.3))); if (amp > 0.02) walkPose(p, d / (STRIDE * 1.25), amp); }
  placeBody(p, P, bodyQ(Sv, Fv));
  // las piernas pasan de lo que tenían al separarse a la postura de la caída en 0,12 s
  const w = ss(clamp((τ - sepT) / 0.12)), J = p.userData.J, Q0 = _legQ[kind]; ['hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'].forEach((n, i) => { const q = J[n].quaternion.clone(); J[n].quaternion.copy(Q0[i]).slerp(q, w); });
  groundFix(p);
  // la tabla
  const bk2 = [[s1, [s0.board.x, s0.board.y, s0.board.z - L], [s0.yaw, s0.pitch, s0.roll]], ...F.board.filter(k => k[0] > s1)];
  const BP = vtrack(bk2.map(k => [k[0], k[1]]), sτ); BP.z += L; const BR = vtrack(bk2.map(k => [k[0], k[2]]), sτ);
  const dist = F.roll ? s0.dist + strack(F.roll, sτ) : s0.dist + 1.5 * (1 - Math.exp(-Math.max(0, sτ - s1) * 2));
  boardAt(B, BP, BR.x, BR.y, BR.z, dist);
  const up = Sv.clone().normalize().y; if (up > 0.55) { const J0 = p.userData.J, hx = J0.head.rotation.x, hy = J0.head.rotation.y; p.updateMatrixWorld(true); lookAtP(p, P.clone().add(Fv.clone().normalize().multiplyScalar(2)).add(_v(0, -0.6, 0)), 0.6);
    const k = ss(clamp((up - 0.55) / 0.3)); J0.head.rotation.x = lerp(hx, J0.head.rotation.x, k); J0.head.rotation.y = lerp(hy, J0.head.rotation.y, k); }
  return { board: BP, pel: P }; }

// x de la tabla en una caída (para que la cámara la siga)
function poseFallX(τ) { return trickState(Math.min(τ, SK.tL + 0.5)).board.x; }
// ---------------------------------------------------------------- «Intento 200»: EL MONTAJE (planos de ~0,6–1 s con cortes secos; la cámara siempre se mueve)
// Cada plano: [t0, t1), número de intento del contador (n; si el «pop» cae dentro del plano, sube en ese instante), luz, lluvia, qué hace cada uno (act)
// y la cámara (cam). u = segundos desde el principio del plano.
const camL = (u, d, p0, p1, l0, l1, f0 = 40, f1 = f0, e = eio) => { const k = e(clamp(u / d)); return { p: _v(...p0).lerp(_v(...p1), k), l: _v(...l0).lerp(_v(...l1), k), f: lerp(f0, f1, k) }; };
function handheld(c, t, a = 0.012, f = 1) { const n = k => Math.sin(t * 6.1 * f + k) * 0.55 + Math.sin(t * 11.7 * f + k * 2.3) * 0.3 + Math.sin(t * 2.3 * f + k * 0.7) * 0.15;
  c.p.x += a * n(1); c.p.y += a * n(2); c.p.z += a * n(3); c.l.x += a * 2 * n(4); c.l.y += a * 2 * n(5); c.l.z += a * 2 * n(6); return c; }
// el chaval según el tipo de intento en el instante τ
function skater(kind, τ) { return kind === 'clean' ? poseTrick(CAST.A, CAST.board, τ) : poseFall(CAST.A, CAST.board, τ, kind); }
const headW = p => p.userData.J.head.localToWorld(_v(0, 0.11 * p.userData.k, 0.02));
// los amigos mirando: él graba de pie en el lado de los talones; ella, sentada en el banco de granito
function friendsWatch(t, aim, laugh = 0) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = true;
  filming(B, t, _v(6.6, 0, 1.9), aim); if (laugh > 0) { const J = B.userData.J; J.spine.rotation.x += 0.25 * laugh + 0.06 * Math.sin(t * 19) * laugh; J.head.rotation.x += -0.2 * laugh; }
  sittingLedge(C, t, _v(0.42, 0, 5.4), Math.PI / 2 - 0.45, aim); if (laugh > 0) { const J = C.userData.J; J.spine.rotation.x += 0.3 * laugh + 0.05 * Math.sin(t * 17) * laugh; J.shR.rotation.set(-0.7, 0, 0.1); J.elR.rotation.x = -1.6; }
  faceSet(B, t, laugh > 0 ? 'risa' : 'sorpresa', laugh > 0 ? { open: 0.6 + 0.3 * Math.sin(t * 21) } : {}); faceSet(C, t, laugh > 0 ? 'risa' : 'alegria', laugh > 0 ? { open: 0.5 + 0.3 * Math.sin(t * 18 + 1) } : { open: 0.1, smile: 0.4 }); }
function friendsGone() { CAST.B.visible = CAST.C.visible = false; CAST.phone.visible = false; }
const SHOTS = [];
const SH = o => { SHOTS.push(o); return o; };
// 1 · INTENTO 1: en el aire, a cámara lenta, desde abajo y de lado (se cae)
SH({ t0: 0.0, t1: 1.25, n: 1, mood: { oro: 1 }, shR: 12, shC: [3.5, 1, -1], dof: 0.05, tau: u => 0.3 + u * 0.43,
  act(t, u, sh) { skater('slam', sh.tau(u)); faceSet(CAST.A, t, 'foco'); friendsWatch(t, CAST.A.position.clone().add(_v(0, 1, 0))); },
  cam(t, u, sh) { const P = trickState(sh.tau(u)).pel; return handheld({ p: _v(4.35 + 0.3 * u, 0.44 - 0.02 * u, -4.15 + 0.25 * u), l: P.clone().add(_v(0.2, -0.25, 0)), f: 50 - 3 * u }, t, 0.006); } });
// 2 · el golpe: desde el suelo, más allá de donde cae; se desliza hacia la cámara
SH({ t0: 1.25, t1: 2.05, n: 1, mood: { oro: 1 }, shR: 8, shC: [5.5, 0.4, -1.5], dof: 0.08, tau: u => 0.84 + u * 0.95,
  act(t, u, sh) { skater('slam', sh.tau(u)); faceSet(CAST.A, t, u < 0.35 ? 'sorpresa' : 'dolor'); friendsWatch(t, CAST.A.position.clone(), clamp((u - 0.4) * 3)); },
  cam(t, u) { const c = camL(u, 0.8, [8.9, 0.22, -2.75], [8.7, 0.2, -2.6], [4.6, 0.75, -1.8], [6.1, 0.3, -1.75], 42, 38); const sh = Math.max(0, 1 - Math.abs(u - 0.42) * 6); c.p.y += 0.02 * sh * Math.sin(t * 70); return c; } });
// 3 · su cara en el suelo, de cerca: aprieta los ojos y los abre
SH({ t0: 2.05, t1: 2.75, n: 1, mood: { oro: 1 }, shR: 2.5, dof: 0.35,
  act(t, u) { skater('slam', 2.4); const A = CAST.A; A.userData.J.chest.rotation.x += 0.02 * Math.sin(t * 9); faceSet(A, t, 'dolor', { blink: u < 0.4 ? 0.95 : 0.95 - 0.7 * ss(clamp((u - 0.4) / 0.2)), open: 0.25 }); friendsWatch(t, A.position.clone(), 1); },
  cam(t, u) { const H = headW(CAST.A); return { p: H.clone().add(_v(-0.12 + 0.06 * u, 0.1 + 0.02 * u, -0.95 + 0.18 * u)), l: H.clone().add(_v(0.04, -0.03, 0)), f: 38 }; } });
// 4 · el amigo que graba se parte de risa (la cámara gira a su alrededor)
SH({ t0: 2.75, t1: 3.4, n: 1, mood: { oro: 1 }, shR: 4, shC: [6.6, 1, 1.9], dof: 0.25,
  act(t, u) { skater('slam', 2.4 + u); faceSet(CAST.A, t, 'dolor', { blink: 0.3 }); friendsWatch(t, _v(6.8, 0.2, -1.6), 1); },
  cam(t, u) { const a = -2.2 + 0.7 * eio(clamp(u / 0.65)), c = _v(6.6, 1.55, 1.9); return handheld({ p: c.clone().add(_v(Math.cos(a) * 1.25, -0.15 + 0.05 * u, Math.sin(a) * 1.25)), l: c.clone().add(_v(0, -0.05, 0)), f: 38 }, t, 0.008); } });

// ---- llevar la tabla bajo el brazo derecho (vertical, junto al costado, a lo largo de la marcha, con la lija hacia el cuerpo)
const _carryM = new THREE.Matrix4().makeBasis(_v(0, 0, 1), _v(-1, 0, 0), _v(0, -1, 0)), _carryQ = new THREE.Quaternion().setFromRotationMatrix(_carryM);
function carryBoard(p, B, side = 'R') { p.updateMatrixWorld(true); const k = p.userData.k, q = p.getWorldQuaternion(new THREE.Quaternion()), sx = side === 'R' ? 1 : -1;
  const c = p.localToWorld(_v(sx * 0.25 * k, 0.86 * k, 0.03 * k)); B.position.copy(c); B.quaternion.copy(q).multiply(_carryQ); if (sx < 0) B.quaternion.multiply(QX(Math.PI)); B.updateMatrixWorld(true);
  reachTo(p, side, B.localToWorld(_v(0.02, 0.0, -BD.W / 2 - 0.01)), 1, _v(sx * 0.3, -1, 0.2)); }
// andar en llano: desde P0 hacia P1 en d segundos (u), con la tabla bajo el brazo; amp = largo del paso
function walkTo(p, P0, P1, u, d, amp = 0.9, board = null) { poseReset(p); const k = clamp(u / d), P = P0.clone().lerp(P1, k), dir = P1.clone().sub(P0); p.position.set(P.x, groundY(P.x, P.z), P.z); p.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
  walkPose(p, P0.distanceTo(P) / (STRIDE * amp), amp); breathe(p, u); p.updateMatrixWorld(true); if (board) carryBoard(p, board); }
// rozadura en las palmas (se pinta encima de la mano: rojo y piel levantada)
function scrapeHands(p) { if (p.userData.scrape) return; const c = cnv(128, 128), g = c.getContext('2d'), R = rng(5); g.fillStyle = 'rgba(205,90,80,0.55)'; g.beginPath(); g.ellipse(64, 70, 34, 40, 0.3, 0, 7); g.fill(); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${160 + R() * 60 | 0},${25 + R() * 30 | 0},${25 + R() * 20 | 0},${0.7 + R() * 0.3})`; g.lineWidth = 2 + R() * 5; const x = 30 + R() * 60, y = 40 + R() * 50; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 20, y + 10 + R() * 25); g.stroke(); }
  const m = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.map.colorSpace = THREE.SRGBColorSpace; const k = p.userData.k;
  for (const n of ['wrL', 'wrR']) for (const sz of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.05 * k, 0.07 * k), m); d.position.set(0, -0.045 * k, sz * 0.0172 * k); if (sz < 0) d.rotation.y = Math.PI; p.userData.J[n].add(d); }
  p.userData.scrape = true; }
// 5 · se levanta y vuelve hacia la escalera con la tabla bajo el brazo (cámara baja, detrás)
SH({ t0: 3.4, t1: 4.15, n: 1, mood: { oro: 1 }, shR: 6, shC: [4.5, 0.5, -1], dof: 0.12,
  act(t, u) { const A = CAST.A; walkTo(A, _v(6.2, 0, PZ.LINE + 0.4), _v(4.95, 0, PZ.LINE + 0.1), u, 0.75, 0.85); carryBoard(A, CAST.board, 'L'); A.userData.J.head.rotation.x = 0.15; faceSet(A, t, 'cansado'); friendsWatch(t, A.position.clone().add(_v(0, 1, 0)), 0.4); },
  cam(t, u) { const P = CAST.A.position; return handheld({ p: P.clone().add(_v(2.3 - 0.15 * u, 0.55, -1.05)), l: P.clone().add(_v(-1.6, 0.85, 0.15)), f: 46 }, t, 0.01); } });
// 6 · INTENTO 2: plano ancho de lado; la tabla cae boca abajo y se cae de culo
SH({ t0: 4.15, t1: 5.25, n: 2, mood: { oro: 0.8, ocaso: 0.2 }, mb: 0.35, shR: 12, shC: [2, 1, 0], dof: 0.04, tau: u => -0.05 + u,
  act(t, u, sh) { skater('upside', sh.tau(u)); faceSet(CAST.A, t, sh.tau(u) > SK.tL + 0.15 ? 'dolor' : 'foco'); friendsWatch(t, CAST.A.position.clone().add(_v(0, 1, 0)), clamp((sh.tau(u) - SK.tL - 0.2) * 3)); },
  cam(t, u, sh) { const x = trickState(Math.min(sh.tau(u), SK.tL + 0.2)).board.x; return handheld({ p: _v(x + 0.45, 2.4, -4.05), l: _v(x + 0.2, 1.55, PZ.LINE), f: 62 }, t, 0.008); } });
// 7 · INTENTO 7: desde arriba (dron girando): la tabla sale volando y él cae de pie y corre
SH({ t0: 5.25, t1: 5.85, n: 7, mood: { oro: 0.7, ocaso: 0.3 }, shR: 9, shC: [5, 0, -1], dof: 0, tau: u => 0.62 + u,
  act(t, u, sh) { skater('runout', sh.tau(u)); faceSet(CAST.A, t, 'sorpresa'); friendsWatch(t, CAST.A.position.clone(), 0); },
  cam(t, u) { const c = _v(4.9, 0, -1.4); return { p: c.clone().add(_v(-0.9 - 0.4 * u, 8.2 - 0.6 * u, -1.6)), l: c.clone().add(_v(0.4 * u, 0, 0)), f: 46, roll: 0.25 - 0.3 * u }; } });
// 8 · INTENTO 12: a ras de la tabla: al girar le da en la espinilla
SH({ t0: 5.85, t1: 6.5, n: 12, mood: { oro: 0.6, ocaso: 0.4 }, shR: 3, shC: [0.5, 1.5, -1.8], dof: 0.18, tau: u => -0.1 + u,
  act(t, u, sh) { skater('shin', sh.tau(u)); faceSet(CAST.A, t, sh.tau(u) > 0.22 ? 'dolor' : 'foco'); friendsWatch(t, CAST.A.position.clone(), 0); },
  cam(t, u, sh) { const s = trickState(Math.min(sh.tau(u), 0.35)); return handheld({ p: _v(1.45 + 0.3 * u, 1.9 - 0.1 * u, PZ.LINE - 2.25), l: _v(lerp(s.board.x, 0.8, 0.4), s.board.y + 0.25, PZ.LINE), f: 50 }, t, 0.006); } });
// 9 · INTENTO 23: por encima del hombro de ella, que mira desde el banco: la tabla sale disparada y él cae de espaldas
SH({ t0: 6.5, t1: 7.15, n: 23, mood: { oro: 0.45, ocaso: 0.55 }, shR: 12, shC: [3, 0.5, 2], dof: 0.1, tau: u => 0.5 + u,
  act(t, u, sh) { skater('back', sh.tau(u)); faceSet(CAST.A, t, 'dolor'); friendsWatch(t, CAST.A.position.clone().add(_v(0, 0.5, 0)), clamp((u - 0.45) * 4) * 0.6); },
  cam(t, u) { return handheld({ p: _v(0.55 + 0.15 * u, 1.78, 6.35 - 0.1 * u), l: _v(4.3 + 0.3 * u, 0.55, PZ.LINE + 0.4), f: 38 }, t, 0.007); } });
// 10 · las palmas raspadas: se sienta y se las mira (el sol ya casi se ha ido)
SH({ t0: 7.15, t1: 7.75, n: 23, mood: { ocaso: 1 }, shR: 2, dof: 0.4,
  act(t, u) { const A = CAST.A, J = A.userData.J; scrapeHands(A); poseReset(A); poseBlend(A, PO.SITFALL, PO.SITFALL, 0);
    placeBody(A, _v(4.55, 0.16, PZ.LINE + 0.06), bodyQ(_v(-0.35, 0.94, 0.05), _v(0.6, 0.1, -0.8))); groundFix(A);
    J.shL.rotation.set(-0.95, 0.4, -0.3); J.elL.rotation.set(-1.45, 0.3, 0); J.wrL.rotation.set(0.5, -1.3, 0); J.shR.rotation.set(0.6, 0, 0.35); J.elR.rotation.x = -0.15;
    A.updateMatrixWorld(true); lookAtP(A, J.wrL.localToWorld(_v(0, -0.05, 0)), 1.0); faceSet(A, t, 'cansado', { gy: -0.5, blink: 0.2 }); A.userData.J.chest.rotation.x += 0.03 * Math.sin(t * 8);
    boardAt(CAST.board, _v(5.6, BD.GY, PZ.LINE - 0.3), 0.4, 0, 0, 0); friendsWatch(t, A.position.clone(), 0); },
  cam(t, u) { const W2 = CAST.A.userData.J.wrL.localToWorld(_v(0, -0.05, 0)); return { p: W2.clone().add(_v(0.3 - 0.05 * u, 0.02, -0.36 + 0.06 * u)), l: W2.clone().add(_v(-0.05, 0.1, 0.05)), f: 42 }; } });
// ---- ayudas para el resto
// mezcla de ambientes por claves: [[k, 'nombre'], …] → { nombre: peso }
function moodKeys(keys, k) { let i = 0; while (i < keys.length - 1 && k >= keys[i + 1][0]) i++; if (i >= keys.length - 1) return { [keys[i][1]]: 1 };
  const u = ss(clamp((k - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); const w = {}; w[keys[i][1]] = (w[keys[i][1]] || 0) + 1 - u; w[keys[i + 1][1]] = (w[keys[i + 1][1]] || 0) + u; return w; }
// a cámara rápida: un intento tras otro (cada uno 2,2 s de acción), de varios tipos
function lapseSkater(T, kinds) { const cyc = 2.2, i = Math.floor(T / cyc), τ = (T % cyc) - 0.55; skater(kinds[i % kinds.length], τ); faceSet(CAST.A, T, 'foco'); }
// los amigos se van (ella se levanta del banco; los dos se alejan por la plaza); k de 0 a 1
function friendsLeave(t, k) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false;
  if (k <= 0) { friendsWatch(t, CAST.A.position.clone()); return; } if (k >= 1) { friendsGone(); return; }
  const kb = clamp((k - 0.1) / 0.9), kc = clamp((k - 0.25) / 0.75);
  walkTo(B, _v(6.6, 0, 1.9), _v(17, 0, 13), kb, 1, 0.95); faceSet(B, t, 'cansado');
  if (kc <= 0) { sittingLedge(C, t, _v(0.42, 0, 5.4), Math.PI / 2 - 0.45, _v(3, 1, 0)); } else walkTo(C, _v(1.2, 0, 5.2), _v(14, 0, 14), kc, 1, 0.9); faceSet(C, t, 'cansado'); }
// sentado en un escalón (pies en el de abajo), antebrazos en las rodillas; look = adónde mira
function sitStep(p, t, x0, look, headDown = 0) { const L = PZ.LINE, ys = groundY(x0, L), J = p.userData.J; poseReset(p); poseSit(p, 0.45);
  p.position.set(x0, ys, L); p.rotation.set(0, Math.PI / 2, 0); J.pelvis.position.y = 0.13; p.updateMatrixWorld(true);
  const xf = x0 + 0.5, yf = groundY(xf, L); footOnGround(p, 'L', _v(xf, yf, L - 0.17), _v(1, 0, -0.2)); footOnGround(p, 'R', _v(xf - 0.02, yf, L + 0.17), _v(1, 0, 0.2));
  J.spine.rotation.x = 0.5; J.chest.rotation.x = 0.12 + 0.03 * Math.sin(t * 2.6); J.shL.rotation.set(-0.85, 0, -0.12); J.elL.rotation.x = -1.25; J.shR.rotation.set(-0.85, 0, 0.12); J.elR.rotation.x = -1.3;
  J.shL.rotation.z -= 0.02 * Math.sin(t * 2.6); J.shR.rotation.z += 0.02 * Math.sin(t * 2.6); p.updateMatrixWorld(true); lookAtP(p, look, 1 - headDown); J.head.rotation.x += 0.6 * headDown; J.neck.rotation.x += 0.2 * headDown; }
// subir la escalera: un pie en cada huella (de la 7 a la 1), el otro se queda; la pelvis sube con la pendiente
function climb(p, u, period = 0.36, board = null) { const L = PZ.LINE, J = p.userData.J, k = p.userData.k; poseReset(p);
  const tread = j => _v((j - 0.5) * PZ.TR, PZ.H - PZ.R * j, L), step = u / period, i = Math.floor(step), f = step - i;
  const posOf = (n) => n < 0 ? _v(PZ.X1 + 0.35 + 0.0, 0, L) : tread(7 - n);           // pie n-ésimo: 0 → huella 7, 1 → 6…
  const lead = i, trail = i - 1, sw = ss(f), A = posOf(lead - 1).clone(), B2 = posOf(lead).clone(); const moving = A.clone().lerp(B2, sw); moving.y += 0.16 * Math.sin(Math.PI * f) + (B2.y - A.y) * 0 ;
  const still = posOf(trail + 0); const fl = lead % 2 === 0 ? 'L' : 'R', fs = fl === 'L' ? 'R' : 'L', zo = s2 => s2 === 'L' ? -0.11 : 0.11;
  const pm2 = moving.clone().add(still).multiplyScalar(0.5); const P = _v(pm2.x - 0.06, Math.max(moving.y, still.y) + 0.84 + 0.03 * Math.sin(Math.PI * f), L);
  placeBody(p, P, bodyQ(_v(-0.12, 1, 0), _v(-1, 0, 0.05))); J.spine.rotation.x = 0.16; J.shL.rotation.x = 0.3 * Math.sin(step * Math.PI); J.shR.rotation.x = -0.3 * Math.sin(step * Math.PI);
  footOnGround(p, fl, moving.clone().add(_v(0, 0, zo(fl))), _v(-1, 0, 0)); footOnGround(p, fs, still.clone().add(_v(0, 0, zo(fs))), _v(-1, 0, 0)); p.updateMatrixWorld(true); if (board) carryBoard(p, board, 'L'); }
// de pie (para los primeros planos): en P, mirando hacia yaw, la cabeza a «look»
function standAt(p, t, P, yaw, look, board = null) { poseReset(p); p.position.copy(P); p.rotation.set(0, yaw, 0); breathe(p, t); breath(p, t, 0.8, 0.9); p.updateMatrixWorld(true); if (board) carryBoard(p, board); lookAtP(p, look, 1); }
// vasos de café para cuando vuelven
const CUPS = []; function cupsOn(on) { if (!CUPS.length) for (const who of ['B', 'C']) { const g = new THREE.Group(); ad(g, cyl(0.04, 0.032, 0.12, stdM(0xf3efe6, 0.6), 18)); const lid = cyl(0.042, 0.042, 0.015, stdM(0x3b2a20, 0.5), 18); lid.position.y = 0.065; g.add(lid);
  const sl = cyl(0.041, 0.037, 0.05, stdM(0xb8864a, 0.8), 18); g.add(sl); shadowAll(g); CAST[who].userData.J[who === 'B' ? 'wrL' : 'wrR'].add(g); g.position.set(0, -0.09, 0.03); CUPS.push(g); }
  for (const c of CUPS) c.visible = on; }
// los amigos llegando (vasos en la mano), parándose de golpe al verlo
function friendsArrive(t, u, d, stopK = 0) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(true);
  const k = Math.min(u, d); walkTo(B, _v(13.2, 0, 7.6), _v(8.6, 0, 3.7), k, d + 0.6, 0.9); walkTo(C, _v(13.9, 0, 6.9), _v(9.3, 0, 3.0), k, d + 0.6, 0.85);
  for (const p of [B, C]) { const J = p.userData.J; if (stopK > 0) { poseBlend(p, {}, {}, 0, true); J.spine.rotation.x = -0.1 * stopK; } }
  if (stopK > 0) { B.userData.J.shL.rotation.set(-0.9, 0, -0.1); B.userData.J.elL.rotation.x = -1.4; C.userData.J.shR.rotation.set(-0.9, 0, 0.1); C.userData.J.elR.rotation.x = -1.4; }
  faceSet(B, t, stopK > 0.3 ? 'sorpresa' : 'alegria', { smile: 0.2 }); faceSet(C, t, stopK > 0.3 ? 'sorpresa' : 'alegria', { smile: 0.25 }); B.updateMatrixWorld(true); C.updateMatrixWorld(true);
  lookAtP(B, CAST.A.position.clone().add(_v(0, 1.5, 0)), 0.9); lookAtP(C, CAST.A.position.clone().add(_v(0, 1.5, 0)), 0.9); }
// los dos amigos de pie mirando; react = 0 nada, 1 manos a la cabeza
function friendsStand(t, react = 0, look = null) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(react < 0.5);
  for (const [p, P, yaw] of [[B, _v(8.6, 0, 3.7), -2.3], [C, _v(9.3, 0, 3.0), -2.5]]) { poseReset(p); p.position.copy(P); p.rotation.set(0, yaw, 0); breathe(p, t); if (react > 0) poseBlend(p, {}, PO.HEAD, react, false); p.updateMatrixWorld(true); lookAtP(p, look || CAST.A.position.clone().add(_v(0, 1, 0)), 0.9); }
  faceSet(B, t, react > 0.3 ? 'dolor' : 'sorpresa', react > 0.3 ? { blink: 0.3, open: 0.6 } : {}); faceSet(C, t, react > 0.3 ? 'dolor' : 'sorpresa', react > 0.3 ? { blink: 0.25, open: 0.7 } : {}); }
// corren hacia él gritando, con los brazos arriba
function friendsRun(t, u, d, to) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(false);
  for (const [p, P0, off, ph] of [[B, _v(8.6, 0, 3.7), _v(0.35, 0, 0.45), 0], [C, _v(9.3, 0, 3.0), _v(0.75, 0, 0.1), 0.4]]) { const P1 = to.clone().add(off); walkTo(p, P0, P1, Math.min(u, d), d, 1.35); const J = p.userData.J;
    poseBlend(p, {}, PO.YES, 0.85, false); J.shL.rotation.z += 0.3 * Math.sin(t * 14 + ph); J.shR.rotation.z -= 0.3 * Math.sin(t * 14 + ph); p.position.y += 0.05 * Math.abs(Math.sin(t * 9 + ph)); faceSet(p, t, 'alegria', { open: 0.75 + 0.2 * Math.sin(t * 13 + ph) }); } }
// el abrazo de los tres (dando saltitos)
function groupHug(t, P) { const A = CAST.A, B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(false);
  const ps = [[A, P, -Math.PI / 2 + 0.3], [B, P.clone().add(_v(0.32, 0, 0.42)), -2.4], [C, P.clone().add(_v(0.42, 0, -0.38)), -0.9]];
  for (const [p, Q, yaw] of ps) { poseReset(p); p.position.copy(Q); p.rotation.set(0, yaw, 0); p.position.y += 0.06 * Math.max(0, Math.sin(t * 11 + yaw)); p.updateMatrixWorld(true); }
  for (const [p] of ps) { const others = ps.filter(o => o[0] !== p); reachTo(p, 'L', others[0][0].userData.J.chest.localToWorld(_v(0, 0.2, -0.05)), 1); reachTo(p, 'R', others[1][0].userData.J.chest.localToWorld(_v(0, 0.2, -0.05)), 1);
    p.userData.J.spine.rotation.x = 0.15; faceSet(p, t, 'alegria', { open: 0.5 + 0.3 * Math.sin(t * 9 + p.userData.phase) }); } }
// gotas que saltan al caer en el charco (estallido de puntos con parábola)
const SPL = { n: 160 }; function splashBurst(t, t0, P, k = 1) { if (!SPL.p) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPL.n * 3), 3)); SPL.m = new THREE.PointsMaterial({ color: 0xdfe8f5, size: 0.025, transparent: true, opacity: 0.85, depthWrite: false }); SPL.p = new THREE.Points(g, SPL.m); SPL.p.frustumCulled = false; S.G.add(SPL.p); SPL.s = Array.from({ length: SPL.n }, (_, i) => { const R = rng(i + 3); return [R() * TAU, 0.6 + R() * 2.2, 1.2 + R() * 2.6]; }); }
  const a = SPL.p.geometry.attributes.position, u = t - t0; SPL.p.visible = k > 0 && u > 0 && u < 0.9; if (!SPL.p.visible) return;
  SPL.s.forEach(([ang, v, vy], i) => { const x = P.x + Math.cos(ang) * v * u, z = P.z + Math.sin(ang) * v * u, y = Math.max(0.01, P.y + vy * u - 4.9 * u * u); a.setXYZ(i, x, y, z); }); a.needsUpdate = true; SPL.m.opacity = 0.85 * (1 - u / 0.9); }
// hojas que se levantan al caer la tabla del 200
const LB = { n: 40 }; function leafBurst(t, t0, P) { if (!LB.m) { LB.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.1), PM.leafG, LB.n); LB.m.frustumCulled = false; S.G.add(LB.m); LB.s = Array.from({ length: LB.n }, (_, i) => { const R = rng(i + 77); return [R() * TAU, 0.5 + R() * 1.8, 0.8 + R() * 1.8, R() * 9, R() * 9]; }); }
  const u = t - t0; LB.m.visible = u > 0 && u < 3; if (!LB.m.visible) return; const M4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  LB.s.forEach(([ang, v, vy, r1, r2], i) => { const dr = Math.min(u, 1.2), x = P.x + Math.cos(ang) * v * dr * (1 - dr * 0.3), z = P.z + Math.sin(ang) * v * dr * (1 - dr * 0.3), y = Math.max(0.005, P.y + vy * u - 2.2 * u * u);
    q.setFromEuler(new THREE.Euler(r1 + u * 7, r2 + u * 5, 0)); M4.compose(_v(x, y, z), q, _v(1, 1, 1)); LB.m.setMatrixAt(i, M4); }); LB.m.instanceMatrix.needsUpdate = true; }
function hideFx() { if (SPL.p) SPL.p.visible = false; if (LB.m) LB.m.visible = false; cupsOn(false); }
// 11 · A CÁMARA RÁPIDA: el sol se pone, se encienden las farolas, los amigos se aburren y se van; él sigue (23 → 40)
SH({ t0: 7.75, t1: 9.15, n: u => Math.round(lerp(24, 40, clamp(u / 1.4))), shR: 26, shC: [3, 0, 0], dof: 0,
  mood: u => moodKeys([[0, 'ocaso'], [0.45, 'azul'], [0.85, 'noche2']], u / 1.4), lamps: u => ss(clamp((u / 1.4 - 0.38) / 0.2)), wins: u => 0.9 * ss(clamp((u / 1.4 - 0.3) / 0.4)), shops: u => ss(clamp((u / 1.4 - 0.35) / 0.3)),
  act(t, u) { hideFx(); lapseSkater(u * 6.5 + 0.3, ['hands', 'back', 'upside', 'slam', 'runout']); friendsLeave(t, clamp((u / 1.4 - 0.12) / 0.6)); },
  cam(t, u) { return camL(u, 1.4, [15.5, 7.0, -10.5], [13.0, 8.8, -8.0], [1.6, 0.7, -0.8], [2.2, 0.4, 0.2], 44, 46, x => x); } });
// 12 · INTENTO 41, de noche bajo la farola: cae hacia delante, sobre las manos
SH({ t0: 9.15, t1: 9.8, n: 41, mood: { noche2: 1 }, lamps: 1, wins: 0.9, shops: 0.8, shR: 7, shC: [4.5, 0.5, -2], dof: 0.08, tau: u => 0.85 + u,
  act(t, u, sh) { hideFx(); friendsGone(); skater('hands', sh.tau(u)); faceSet(CAST.A, t, sh.tau(u) > SK.tL + 0.2 ? 'dolor' : 'foco'); },
  cam(t, u) { return handheld(camL(u, 0.65, [5.6, 1.35, -4.6], [5.75, 1.2, -4.4], [4.2, 0.75, PZ.LINE - 0.1], [4.85, 0.45, PZ.LINE - 0.3], 48, 46), t, 0.01); } });
// 13 · INTENTO 58: la tabla sale volando hacia la cámara (a ras de suelo, abajo de la escalera)
SH({ t0: 9.8, t1: 10.4, n: 58, mood: { noche2: 1 }, lamps: 1, wins: 0.85, shops: 0.8, shR: 7, shC: [3.5, 0.5, -1.5], dof: 0.05, tau: u => 0.45 + u,
  act(t, u, sh) { hideFx(); friendsGone(); skater('fly', sh.tau(u)); faceSet(CAST.A, t, 'sorpresa'); },
  cam(t, u, sh) { const c = { p: _v(6.55, 0.2, PZ.LINE + 0.22), l: _v(1.6, 1.25, PZ.LINE), f: 46 }; const hit = Math.max(0, 1 - Math.abs(sh.tau(u) - SK.tL - 0.12) * 8); c.p.y += 0.03 * hit * Math.sin(t * 80); c.l.y += 0.05 * hit * Math.sin(t * 63); return c; } });
// 14 · solo, sentado en la escalera bajo la farola; respira; mira la plaza vacía
SH({ t0: 10.4, t1: 11.2, n: 58, mood: { noche2: 1 }, lamps: 1, wins: 0.8, shops: 0.7, shR: 3, shC: [2.1, 0.6, -1.8], dof: 0.3,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; sitStep(A, t, 2.05, _v(9, 1.2, -4), 1 - ss(clamp((u - 0.2) / 0.4))); faceSet(A, t, 'cansado', { blink: u < 0.35 ? 0.6 : 0.3 }); boardAt(CAST.board, _v(2.06, groundY(2.06, 0) + BD.GY, PZ.LINE + 0.62), 0.15, 0, 0, 0); },
  cam(t, u) { const H = headW(CAST.A), a = -2.2 + 0.7 * eio(clamp(u / 0.8)), r = 2.5 - 0.35 * u; return { p: H.clone().add(_v(Math.cos(a) * r, 0.05, Math.sin(a) * r)), l: H.clone().add(_v(0.1, -0.3, 0)), f: 44 }; } });
// 15 · empieza a llover: gotas en el suelo, la tabla boca abajo con una rueda girando, el reflejo de la farola
SH({ t0: 11.2, t1: 11.8, n: 58, mood: u => moodKeys([[0, 'noche2'], [0.6, 'lluvia']], u), lamps: 1, wins: 0.8, shops: 0.7, rain: u => 0.25 + 1.2 * u, wet: u => 0.45 + 0.6 * u, shR: 3, shC: [3.3, 0, -2.3], dof: 0.25,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; sitStep(A, t, 2.05, _v(9, 1.2, -4), 0.4); faceSet(A, t, 'cansado'); boardAt(CAST.board, _v(3.35, UD, PZ.LINE - 0.7), 0.5, 0, Math.PI, 3 + t * 2.2); },
  cam(t, u) { return camL(u, 0.6, [2.75, 0.2, PZ.LINE - 1.55], [2.95, 0.19, PZ.LINE - 1.45], [3.45, 0.07, PZ.LINE - 0.65], [3.4, 0.07, PZ.LINE - 0.62], 40, 38); } });
// 16 · INTENTO 77, bajo la lluvia, a cámara lenta: el golpe levanta agua
SH({ t0: 11.8, t1: 12.6, n: 77, mood: { lluvia: 1 }, lamps: 1, wins: 0.7, shops: 0.6, rain: 1, wet: 1, wetA: 1, shR: 7, shC: [5, 0.4, -1.5], dof: 0.06, tau: u => 0.78 + u * 0.5,
  act(t, u, sh) { hideFx(); friendsGone(); const τ = sh.tau(u); skater('slam', τ); faceSet(CAST.A, t, 'dolor'); splashBurst(τ, SK.tL + 0.3, _v(5.3, 0.02, PZ.LINE + 0.05)); },
  cam(t, u) { return camL(u, 0.8, [6.6, 0.32, PZ.LINE - 1.75], [6.8, 0.28, PZ.LINE - 1.55], [4.6, 0.6, PZ.LINE], [5.6, 0.25, PZ.LINE], 46, 42); } });
// 17 · INTENTO 103: la cara empapada, mirando escalera arriba; decidido
SH({ t0: 12.6, t1: 13.25, n: 103, mood: { lluvia: 1 }, lamps: 1, wins: 0.65, shops: 0.6, rain: 1, wet: 1, wetA: 1, shR: 2.5, shC: [3.1, 1.2, -1.8], dof: 0.3,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; standAt(A, t, _v(3.15, 0, PZ.LINE), -Math.PI / 2, _v(-0.5, 2.6, PZ.LINE), CAST.board); faceSet(A, t, 'decidido', { gy: 0.4, blink: 0.15 + 0.5 * Math.max(0, Math.sin(t * 5)) ** 8 }); },
  cam(t, u) { const H = headW(CAST.A); return { p: H.clone().add(_v(-1.0 + 0.35 * u, -0.28 + 0.05 * u, -0.55 + 0.15 * u)), l: H.clone().add(_v(0, -0.02, 0)), f: 38 }; } });
// 18 · vuelve a subir la escalera bajo la lluvia (desde arriba)
SH({ t0: 13.25, t1: 13.9, n: 103, mood: { lluvia: 1 }, lamps: 1, wins: 0.6, shops: 0.5, rain: 1, wet: 1, wetA: 1, shR: 6, shC: [1.3, 0.8, -1.8], dof: 0.05,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; climb(A, u + 0.05, 0.3, CAST.board); faceSet(A, t, 'decidido', { gy: 0.3 }); },
  cam(t, u) { return camL(u, 0.65, [-0.85, 3.25, PZ.LINE - 1.05], [-0.75, 3.15, PZ.LINE - 0.95], [1.9, 0.6, PZ.LINE], [1.35, 0.8, PZ.LINE], 44, 44); } });
// 19 · A CÁMARA RÁPIDA: para de llover, se hace de día, se apagan las farolas; él sigue (103 → 150)
SH({ t0: 13.9, t1: 15.2, n: u => Math.round(lerp(104, 150, clamp(u / 1.3))), shR: 26, shC: [2, 0, 0], dof: 0,
  mood: u => moodKeys([[0, 'lluvia'], [0.25, 'noche2'], [0.62, 'alba'], [1.0, 'amanecer']], u / 1.3), lamps: u => 1 - ss(clamp((u / 1.3 - 0.55) / 0.25)), wins: u => 0.6 * (1 - ss(clamp((u / 1.3 - 0.4) / 0.5))),
  shops: u => 0.5 * (1 - ss(clamp((u / 1.3 - 0.4) / 0.4))), rain: u => 1 - ss(clamp(u / 1.3 / 0.35)), wet: u => 1 - 0.85 * ss(clamp((u / 1.3 - 0.2) / 0.7)), wetA: 0,
  act(t, u) { hideFx(); friendsGone(); lapseSkater(u * 6.5 + 1.0, ['upside', 'hands', 'slam', 'back', 'runout', 'shin']); },
  cam(t, u) { return camL(u, 1.3, [11.5, 2.6, 6.0], [10.0, 4.6, 7.5], [-1.5, 1.6, -1.0], [-1.0, 1.9, -0.5], 46, 48, x => x); } });
// 20 · seis intentos seguidos, un fogonazo cada uno (amanecer)
[[158, 'slam', 1.06, [7.6, 0.45, -4.2], [5.2, 0.6, -1.8]], [166, 'upside', 1.1, [5.2, 5.8, -3.2], [4.6, 0, -1.6]], [173, 'hands', 1.12, [6.4, 0.9, -4.6], [4.8, 0.5, -1.9]],
 [181, 'back', 1.0, [2.6, 1.3, 1.4], [4.3, 0.6, -1.8]], [188, 'runout', 1.05, [9.5, 1.6, -1.2], [5.5, 0.9, -1.8]], [194, 'shin', 0.24, [1.0, 1.55, -3.1], [0.8, 1.7, -1.8]]].forEach(([n, kind, τ0, p, l], i) => {
  SH({ t0: 15.2 + i * 0.2, t1: 15.4 + i * 0.2, n, mood: { amanecer: 0.55, alba: 0.45 }, wet: 0.15, shR: 9, shC: [l[0], 0.5, l[2]], dof: 0.04, tau: u => τ0 + u * 0.9, pop: false,
    act(t, u, sh) { hideFx(); friendsGone(); skater(kind, sh.tau(u)); faceSet(CAST.A, t, 'dolor'); },
    cam(t, u) { return handheld({ p: _v(...p).add(_v(0.4 * u, 0, 0.2 * u)), l: _v(...l), f: 44 }, t, 0.015); } }); });
// 21 · vuelven los amigos con un café: al verlo, se paran en seco
SH({ t0: 16.4, t1: 17.1, n: 194, mood: { amanecer: 1 }, wet: 0.1, shR: 6, shC: [9.5, 0.5, 4], dof: 0.12,
  act(t, u) { hideFx(); const A = CAST.A; skater('clean', -0.95); A.visible = true; friendsArrive(t, u, 0.45, ss(clamp((u - 0.4) / 0.15))); },
  cam(t, u) { return camL(u, 0.7, [6.9, 1.05, 2.0], [7.3, 1.0, 2.25], [10.5, 1.5, 4.9], [9.6, 1.55, 4.2], 42, 40); } });
// 22 · INTENTO 199: cae bien… y una rueda se clava; sale despedido. Ellos se llevan las manos a la cabeza
SH({ t0: 17.1, t1: 18.1, n: 199, mood: { amanecer: 1 }, wet: 0.05, mb: 0.3, shR: 12, shC: [6, 0.5, 0], dof: 0.04, tau: u => 0.5 + u * 1.05,
  act(t, u, sh) { hideFx(); const τ = sh.tau(u); skater('almost', τ); faceSet(CAST.A, t, τ > SK.tL + 0.6 ? 'dolor' : 'foco'); friendsStand(t, ss(clamp((τ - SK.tL - 0.7) / 0.2))); },
  cam(t, u, sh) { const x = poseFallX(sh.tau(u)); return handheld({ p: _v(x + 0.6, 1.5, -6.7), l: _v(x + 0.4, 0.8, PZ.LINE), f: 50 }, t, 0.006); } });
// 23 · arriba de la escalera: su cara, decidida, con el sol de cara (la cámara se acerca deprisa)
SH({ t0: 18.1, t1: 18.8, n: 199, mood: { amanecer: 1 }, shR: 3, shC: [-0.7, 2.0, -1.8], dof: 0.3,
  act(t, u) { hideFx(); friendsStand(t, 0, _v(-0.7, 2.4, PZ.LINE)); const A = CAST.A, J = A.userData.J, L = PZ.LINE; boardAt(CAST.board, _v(-0.5, PZ.H + BD.GY, L + 0.02), 0.05, 0, 0, 0);
    poseReset(A); placeBody(A, _v(-0.78, PZ.H + 0.92 + 0.01 * Math.sin(t * 7), L + 0.05), QY(Math.PI + 0.3)); breath(A, t, 1.0, 1.0); armsA(A, [0.05, -0.12, -0.35, 0.1, 0.16, -0.5]);
    footOnBoard(A, 'L', CAST.board, 0.13, -0.05, 0.45, 0); footOnGround(A, 'R', _v(-1.12, PZ.H, L - 0.02), _v(-0.15, 0, -1)); A.updateMatrixWorld(true); lookAtP(A, _v(4.5, 1.3, L - 1.6), 1.0);
    J.head.rotation.x += u > 0.45 ? 0.12 * Math.sin(clamp((u - 0.45) / 0.2) * Math.PI) : 0; faceSet(A, t, 'decidido', { gx: 0.3, gy: -0.2 }); },
  cam(t, u) { const H = headW(CAST.A); return { p: H.clone().add(_v(0.9 - 0.45 * eio(clamp(u / 0.7)), -0.1, -0.95 + 0.42 * eio(clamp(u / 0.7)))), l: H.clone().add(_v(0, -0.03, 0)), f: 34 }; } });
// 24 · INTENTO 200. (a) empuja con el pie, a ras de suelo
SH({ t0: 18.8, t1: 19.4, n: 200, mood: { amanecer: 1 }, mb: 0.12, shR: 4, shC: [-5.5, 1.3, -1.8], dof: 0.1, tau: u => -1.5 + u,
  act(t, u, sh) { hideFx(); friendsStand(t, 0, _v(-3, 2, PZ.LINE)); skater('clean', sh.tau(u)); faceSet(CAST.A, t, 'decidido'); },
  cam(t, u, sh) { const x = trickState(sh.tau(u)).board.x; return { p: _v(x + 1.05, PZ.H + 0.2, PZ.LINE - 0.72), l: _v(x + 0.05, PZ.H + 0.22, PZ.LINE - 0.05), f: 50 }; } });
// (b) el salto a cámara lenta, con la cámara dando una vuelta entera a su alrededor
const RAMP = (() => { const sp = τ => τ < -0.25 ? 1 : τ < -0.05 ? lerp(1, 0.33, ss((τ + 0.25) / 0.2)) : τ < 0.55 ? 0.33 : lerp(0.33, 0.8, ss(clamp((τ - 0.55) / 0.2))); const tb = [-0.45]; let τ = -0.45;
  for (let i = 0; i < 2.6 * 600; i++) { τ += sp(τ) / 600; tb.push(τ); } return u => { const f = clamp(u, 0, 2.6) * 600, i = Math.floor(f); return lerp(tb[i], tb[Math.min(tb.length - 1, i + 1)], f - i); }; })();
SH({ t0: 19.4, t1: 22.0, n: 200, mood: { amanecer: 1 }, mb: 0.15, shR: 6, dof: 0.05, tau: u => RAMP(u),
  act(t, u, sh) { hideFx(); friendsStand(t, 0, CAST.A.position.clone().add(_v(0, 1.5, 0))); const τ = sh.tau(u); skater('clean', τ); faceSet(CAST.A, t, 'foco'); const P = trickState(τ).pel; S.shC = P.clone().add(_v(0, -0.6, 0)); },
  cam(t, u, sh) { const P = trickState(sh.tau(u)).pel, a = -Math.PI / 2 + TAU * eio(clamp((u - 0.35) / 2.15)), r = 3.05 - 0.25 * Math.sin(Math.PI * clamp(u / 2.6)), h = -0.3 + 0.2 * Math.sin(a * 1.5);
    return { p: P.clone().add(_v(Math.cos(a) * r, h, Math.sin(a) * r)), l: P.clone().add(_v(0, 0.02, 0)), f: 46 }; } });
// (c) cae y rueda limpio: a ras de suelo, se levantan las hojas
SH({ t0: 22.0, t1: 22.5, n: 200, mood: { amanecer: 1 }, shR: 6, shC: [5, 0.4, -1.5], dof: 0.06, tau: u => 0.78 + u,
  act(t, u, sh) { hideFx(); friendsStand(t, 0, CAST.A.position.clone().add(_v(0, 1, 0))); const τ = sh.tau(u); skater('clean', τ); faceSet(CAST.A, t, τ > SK.tL + 0.15 ? 'alegria' : 'foco'); leafBurst(τ, SK.tL, _v(SK.xL, 0.02, PZ.LINE)); },
  cam(t, u, sh) { const s = trickState(sh.tau(u)); const c = { p: _v(5.9, 0.24, PZ.LINE - 1.4), l: s.board.clone().add(_v(0.2, 0.45, 0)), f: 46 }; const hit = Math.max(0, 1 - Math.abs(sh.tau(u) - SK.tL) * 7); c.p.y += 0.02 * hit * Math.sin(t * 70); return c; } });
// 25 · ¡lo ha clavado!: rueda con los brazos arriba gritando y los amigos corren hacia él
SH({ t0: 22.5, t1: 23.8, n: 200, mood: { amanecer: 1 }, mb: 0.3, shR: 10, shC: [8.5, 0.5, 0], dof: 0.05, tau: u => 1.28 + u,
  act(t, u, sh) { hideFx(); const τ = sh.tau(u); poseTrick(CAST.A, CAST.board, τ, { poses: [[SK.tL, 'CATCH'], [SK.tL + 0.12, 'ABSORB'], [SK.tL + 0.55, 'RIDE'], [SK.tL + 0.85, 'YES']] }); const A = CAST.A;
    A.userData.J.shL.rotation.z += 0.15 * Math.sin(t * 12); A.userData.J.shR.rotation.z -= 0.15 * Math.sin(t * 12 + 1); faceSet(A, t, 'alegria', { open: 0.75 + 0.25 * Math.sin(t * 11) });
    friendsRun(t, u, 1.25, trickState(2.6).board.clone().setY(0)); },
  cam(t, u, sh) { const s = trickState(sh.tau(u)); return handheld({ p: _v(s.board.x + 4.3 - 0.8 * u, 1.25, PZ.LINE - 2.6 + 0.5 * u), l: _v(s.board.x + 0.6, 1.05, PZ.LINE + 0.5), f: 48 }, t, 0.012, 1.3); } });
// 26 · el abrazo de los tres y el dron que sube con el sol saliendo; la frase
SH({ t0: 23.8, t1: 26.3, n: 200, mood: { amanecer: 1 }, shR: 18, shC: [10.5, 0, -0.5], dof: 0,
  act(t, u) { hideFx(); const P = _v(11.0, 0, -1.1); groupHug(t, P); boardAt(CAST.board, _v(12.1, BD.GY, -1.9), 0.6, 0, 0, 0); },
  cam(t, u) { return camL(u, 2.5, [14.6, 1.55, 1.2], [21.5, 10.5, 6.5], [11.0, 1.25, -1.1], [9.0, 1.4, -1.6], 40, 48, x => 1 - (1 - x) * (1 - x)); } });
// ---------------------------------------------------------------- «Intento 200»: LA LLUVIA (gotas que caen alrededor de la cámara, salpicaduras en el suelo, suelo mojado
// que brilla y refleja las farolas como estelas, y la ropa empapada)
const RAIN = { n: 5200, box: [16, 12, 16] };
function buildRain(G) {
  const pos = new Float32Array(RAIN.n * 6), R = rng(31), seeds = []; for (let i = 0; i < RAIN.n; i++) seeds.push([R(), R(), R(), 0.75 + R() * 0.5]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: 0xc8d4e8, transparent: true, opacity: 0.0, depthWrite: false, fog: true });
  RAIN.lines = new THREE.LineSegments(g, m); RAIN.lines.frustumCulled = false; G.add(RAIN.lines); RAIN.seeds = seeds; RAIN.m = m;
  // salpicaduras: anillos que se abren y se apagan (puntos con textura de anillo)
  const ns = 900, sp = new Float32Array(ns * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const c = cnv(64, 64), x = c.getContext('2d'); x.strokeStyle = 'rgba(230,236,248,0.95)'; x.lineWidth = 4; x.beginPath(); x.ellipse(32, 40, 26, 12, 0, 0, 7); x.stroke(); x.fillStyle = 'rgba(240,244,255,0.9)'; x.beginPath(); x.arc(32, 22, 4, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); RAIN.splM = new THREE.PointsMaterial({ map: t, size: 0.09, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, color: 0xdfe6f2 });
  RAIN.spl = new THREE.Points(sg, RAIN.splM); RAIN.spl.frustumCulled = false; G.add(RAIN.spl); RAIN.ns = ns; RAIN.splSeeds = Array.from({ length: ns }, () => [R(), R(), R()]);
  // estelas de las farolas en el suelo mojado (planos tumbados, alargados hacia la cámara)
  const sc = cnv(64, 256), sx = sc.getContext('2d'), gr = sx.createRadialGradient(32, 128, 0, 32, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 256);
  const st = new THREE.CanvasTexture(sc); RAIN.streaks = S.lampHeads.map(h => { const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st, color: 0xffc58a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    me.rotation.x = -Math.PI / 2; me.renderOrder = 2; G.add(me); return { me, h }; });
}
// cada fotograma: k = cuánto llueve (0–1), wet = cuánto brilla el suelo (0–1), dt para alargar las gotas como una cámara (obturador)
function rainAt(t, k, wet) { const L = RAIN.lines, a = L.geometry.attributes.position, B = RAIN.box, C = cam.position, v = 9.5, len = clamp(v / 60 * 1.1, 0.08, 0.4);
  RAIN.m.opacity = 0.34 * k; L.visible = k > 0.01;
  if (L.visible) { const nOn = Math.floor(RAIN.n * k); for (let i = 0; i < RAIN.n; i++) { const s = RAIN.seeds[i];
    if (i >= nOn) { a.setXYZ(i * 2, 0, -99, 0); a.setXYZ(i * 2 + 1, 0, -99, 0); continue; }
    const x = C.x + (((s[0] * B[0] + 37.1 * i) % B[0]) - B[0] / 2), z = C.z + (((s[2] * B[2] + 53.7 * i) % B[2]) - B[2] / 2), y = ((s[1] * B[1] - t * v * s[3]) % B[1] + B[1]) % B[1] + Math.max(-1, C.y - B[1] * 0.45);
    a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x + 0.03 * len, y - len * s[3], z + 0.01 * len); } a.needsUpdate = true; }
  // salpicaduras: cada una vive 0,14 s en un sitio al azar cerca de la cámara
  const sp = RAIN.spl.geometry.attributes.position; RAIN.splM.opacity = 0.75 * k; RAIN.spl.visible = k > 0.01;
  if (RAIN.spl.visible) { for (let i = 0; i < RAIN.ns; i++) { const s = RAIN.splSeeds[i], ph = (t / 0.14 + s[2] * 40) | 0, R = rng(i * 7919 + ph * 104729), x = C.x + (R() - 0.5) * 12, z = C.z + (R() - 0.5) * 12;
    if (R() > k) { sp.setXYZ(i, 0, -99, 0); continue; } sp.setXYZ(i, x, groundY(x, z) + 0.02, z); } sp.needsUpdate = true; }
  // suelo mojado: más oscuro y liso (brilla), y las estelas de las farolas
  for (const m of [PM.slab, PM.slabT, PM.granite, PM.graniteD, S.roadM]) { if (!m) continue; if (m.userData.r0 === undefined) { m.userData.r0 = m.roughness; m.userData.c0 = m.color.clone(); }
    m.roughness = lerp(m.userData.r0, 0.22, wet); m.color.copy(m.userData.c0).multiplyScalar(lerp(1, 0.62, wet)); }
  for (const { me, h } of RAIN.streaks) { const lit = S.lampK ?? 0; if (wet * lit < 0.02) { me.visible = false; continue; } me.visible = true;
    const M = _v(h.x, -h.y, h.z), d = M.clone().sub(C), s = C.y / Math.max(1e-3, C.y - M.y), P = C.clone().addScaledVector(d, s); P.y = groundY(P.x, P.z) + 0.012;
    const dist = C.distanceTo(P), fw = _v(d.x, 0, d.z).normalize(); me.position.copy(P); me.rotation.set(-Math.PI / 2, 0, Math.atan2(fw.x, fw.z) + Math.PI);
    me.scale.set(0.35 + dist * 0.025, 1.2 + dist * 0.28, 1); me.material.opacity = 0.55 * wet * lit; }
}
// ropa y piel mojadas (más oscuras y con brillo)
function wetPerson(p, k) { p.traverse(o => { if (!o.isMesh || !o.material || o.material.userData.U) return; const m = o.material; if (m.userData.wc0 === undefined) { m.userData.wc0 = m.color.clone(); m.userData.wr0 = m.roughness; }
  m.color.copy(m.userData.wc0).multiplyScalar(lerp(1, 0.68, k)); m.roughness = lerp(m.userData.wr0, 0.35, k); }); }
// ---------------------------------------------------------------- «Intento 200»: EL CONTADOR de arriba («INTENTO» y el número) y la frase final.
function buildHudPlan() { HFONT = MONO; }
function attemptAt(t) { const sh = shotAt(t), u = t - (sh.t0 ?? 0); const n = typeof sh.n === 'function' ? sh.n(u) : (sh.n ?? 1); return sh.tau && sh.pop !== false && sh.tau(u) < 0 ? n - 1 : n; }
const PHRASE = ['EL INTENTO 200', 'SOLO LO VE QUIEN HACE', 'LOS 199 ANTERIORES.'], PH0 = 24.25;
function hudAt(t) { hudBegin(); const n = attemptAt(t); hg.save(); hg.textAlign = 'center'; hg.textBaseline = 'middle';
  const cA = 1 - ss(clamp((t - (PH0 - 0.35)) / 0.3)); hg.globalAlpha = cA;
  // al clavar el 200, el número late y se vuelve dorado un momento
  const land = 22.0 + (SK.tL - 0.78), pk = clamp(1 - Math.abs(t - land - 0.12) / 0.35), sc = 1 + 0.22 * pk * pk;
  hg.shadowColor = 'rgba(0,0,0,0.75)'; hg.shadowBlur = 18; hg.fillStyle = '#F4EFE6';
  if (cA > 0) { hg.letterSpacing = '14px'; hfont(38); hg.fillText('INTENTO', W / 2 + 7, 236);
    hg.save(); hg.translate(W / 2 + 2, 330); hg.scale(sc, sc); hg.letterSpacing = '4px'; hfont(132); if (n === 200 && t > land) hg.fillStyle = `rgb(${244},${Math.round(lerp(239, 206, Math.min(1, (t - land) * 3)))},${Math.round(lerp(230, 110, Math.min(1, (t - land) * 3)))})`;
    hg.fillText(String(n), 0, 0); hg.restore(); }
  const pA = ss(clamp((t - PH0) / 0.35)); if (pA > 0) { hg.save(); hg.globalAlpha = pA * 0.55; hg.shadowBlur = 0; const gr = hg.createLinearGradient(0, 120, 0, 560); gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); hg.fillStyle = gr; hg.fillRect(0, 120, W, 440); hg.restore(); hg.globalAlpha = pA; hg.fillStyle = '#F6F1E8'; hg.letterSpacing = '6px'; hfont(54); PHRASE.forEach((l, i) => hg.fillText(l, W / 2 + 3, 250 + i * 72 + (1 - pA) * 12)); }
  hg.restore(); }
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
