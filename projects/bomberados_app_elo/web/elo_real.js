// «DÍA 5/7 · Ranking ELO» (anuncio de Adrián Luna, fila «VIERNES 4», vídeo 1; guion del 12 dic, ≤ 35 s). La mesa de estudio
// de los retos (vida real, de día, nítida: sin desenfoque, sin estelas, sin brillos; la cámara siempre en movimiento suave) con:
//  · un marcador de tablillas (de los de estación) que gira de verdad: cada tablilla cae por delante, una detrás de otra, y
//    solo hacia delante (para bajar un número da la vuelta entera, como los de verdad);
//  · un mapa de España impreso con chinchetas (sin nombres) y la tuya dorada; hilos rojos de la tuya a otras;
//  · el móvil con la app (pantallas RECREADAS con el estilo de la app: Ranking ELO, partida 1 contra 1, ranking);
//  · el podio de tu provincia con el 1.º tapado («?»).
// Golpes (todo colgado de CUE: al llegar la voz solo cambian los tiempos):
//  1. gancho: el marcador con «? ? ? ?» (las tablillas aún caen en el primer fotograma) sobre el mapa de chinchetas;
//     «hay un número»: los cuatro «?» dan una vuelta entera y vuelven a «?».
//  2. «tu nivel frente a toda España»: tu chincheta (TÚ) y una onda que recorre todas las de España (el mapa entero).
//  3. «Se llama ranking ELO»: las letras corren hasta «ELO» y los números hasta «1.200».
//  4. «Y está en BOMBERADOS… te enfrentas a otro opositor»: el móvil: Ranking ELO → Jugar → TÚ 1.200 · VS · RIVAL 1.450.
//  5. «Si ganas… sumas más»: ¡GANAS! +26 y el marcador gira a 1.226. «Si pierdes…»: otra partida (RIVAL 1.050): PIERDES −23
//     y el marcador da la vuelta hasta 1.203.
//  6. «Así, cada partida cuenta»: el marcador gira partida a partida (+16, −8, +25 → 1.236).
//  7. «Mira el ranking de tu provincia, el nacional… y reta»: TÚ 7.º de tu provincia, 312.º de España, y RETAR.
//  8. «Ya no estudias solo»: hilos rojos de tu chincheta a otras de toda España.
//  9. «¿Serás tú el número 1 de tu provincia? Comenta la tuya»: el podio con el 1.º tapado y el comentario «Mi provincia es…».
// 10. placa BOMBERADOS (closing() de scene.js) con el lema (video.json) y, con «Pruébala gratis 5 días» (cue prueba), su botón;
//     la cámara sube despacio sobre la mesa hasta el último fotograma.
// Cifras de EJEMPLO con la fórmula Elo clásica (K = 32): ver FUENTES.md. Los sonidos (sfx_track.py) repiten estas mismas
// cuentas (cada tablilla, los toques, los cambios de plano): si se cambia un tiempo aquí, cambiarlo también allí.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eO = x => 1 - Math.pow(1 - cl(x), 3);
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const fmt = n => n >= 1000 ? `${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, '0')}` : String(n);
const PRX = window.PR || 1;
const W2 = 1080, H2 = 1920, RW = Math.round(W2 * PRX), RH = Math.round(H2 * PRX);

// ------------------------------------------------------------------ renderer, cámara y pase final (un solo pase: nítido)
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;                                    // capa 2D de scene.js, encima

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe4ddd2);
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.01, 30);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
function quad(mat) { const s = new THREE.Scene(); s.add(new THREE.Mesh(quadGeo, mat)); return s; }
const rtMS = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples: 2 });
const finMat = new THREE.ShaderMaterial({
  uniforms: { tSrc: { value: null }, uTime: { value: 0 }, uExp: { value: 1.1 }, uVig: { value: 0.3 }, uGrain: { value: 0.01 }, uDim: { value: 1 } },
  vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D tSrc; uniform float uTime, uExp, uVig, uGrain, uDim; varying vec2 vUv;
  vec3 neutral(vec3 c){   // Khronos PBR Neutral: comprime solo las luces y no cambia el tono de los colores
    float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off;
    float pk = max(c.r, max(c.g, c.b)); if (pk < 0.76) return c;
    float d = 0.24, np = 1.0 - d * d / (pk + d - 0.76); c *= np / pk;
    float gg = 1.0 - 1.0 / (0.15 * (pk - np) + 1.0); return mix(c, vec3(np), gg); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
  void main(){
    vec2 d = vUv - 0.5;
    vec3 c = neutral(texture2D(tSrc, vUv).rgb * uExp);
    c *= mix(1.0, smoothstep(1.08, 0.3, length(d * vec2(0.92, 1.0))), uVig);
    c *= uDim;
    c = srgb(clamp(c, 0.0, 1.0));
    c += (h(vUv * vec2(1080.0, 1920.0) + fract(uTime * 7.31)) - 0.5) * uGrain;
    gl_FragColor = vec4(c, 1.0);
  }` });
const finScene = quad(finMat);

// ------------------------------------------------------------------ lienzos y materiales
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = o.aniso || 16; return t;
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return [c, t]; }
function rr2(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
function flameIcon(x, cx, cy, s) {      // llama de pictograma (la de la marca)
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.beginPath(); x.moveTo(0, -60); x.bezierCurveTo(30, -25, 48, 0, 30, 40); x.bezierCurveTo(18, 62, -18, 62, -30, 40);
  x.bezierCurveTo(-46, 8, -20, -8, -10, -30); x.bezierCurveTo(-4, -10, 4, -8, 0, -60); x.fillStyle = '#d62a1e'; x.fill();
  x.beginPath(); x.moveTo(2, -18); x.bezierCurveTo(18, 4, 22, 22, 12, 40); x.bezierCurveTo(4, 52, -14, 50, -18, 36);
  x.bezierCurveTo(-24, 18, -6, 10, 2, -18); x.fillStyle = '#f7a21b'; x.fill(); x.restore();
}
function checkMark(x, cx, cy, s, col, lw) { x.save(); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - 0.5 * s, cy); x.lineTo(cx - 0.12 * s, cy + 0.38 * s); x.lineTo(cx + 0.55 * s, cy - 0.42 * s); x.stroke(); x.restore(); }
function crossMark(x, cx, cy, s, col, lw) { x.save(); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - s / 2, cy - s / 2); x.lineTo(cx + s / 2, cy + s / 2); x.moveTo(cx + s / 2, cy - s / 2); x.lineTo(cx - s / 2, cy + s / 2); x.stroke(); x.restore(); }
// contorno suave por los puntos medios (los polígonos del mapa son de pocos puntos)
function smooth(x, pts) {
  const n = pts.length, m = i => { const a = pts[(i + n) % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  x.beginPath(); const s = m(n - 1); x.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], e = m(i); x.quadraticCurveTo(p[0], p[1], e[0], e[1]); }
  x.closePath();
}
const world = new THREE.Group(); scene.add(world);
function put(geo, mat, x, y, z, parent = world) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const std = (c, r = 0.6, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });

// ------------------------------------------------------------------ dónde está cada cosa (huecos comprobados: nada se toca)
const DY = 0.75;                                                     // altura de la mesa (la de los retos: x −0,75…0,85, z −0,45…0,55)
// el mapa de papel (con su margen blanco) y la proyección lon/lat → papel (norte hacia la pared, −z)
const MAPC = V(-0.10, DY, 0.03), PW = 0.53, PD = 0.45, MW = 0.50, MD = 0.42, MROT = -0.03;
const LON0 = -9.8, LON1 = 4.6, LAT0 = 34.7, LAT1 = 44.0;
// el marcador de tablillas: caja de 30 × 20 × 6,5 cm sobre dos patas, al fondo, detrás del mapa
const DISP = V(-0.10, DY, -0.30), HW = 0.30, HH = 0.20, HD = 0.065, FEET = 0.012;
const DCY = DY + FEET + HH / 2, DFZ = DISP.z + HD / 2;               // centro de la cara y su z
const TOPY = 0.05, DIGY = -0.035, TW_ = 0.048, TH_ = 0.064, DW_ = 0.060, DH_ = 0.084;
const TOPX = [-0.054, 0, 0.054], DIGX = [-0.104, -0.030, 0.037, 0.104];
// el móvil, al lado del marcador; el podio, al fondo a la derecha
const PHONE = V(0.235, DY, -0.19), SCW = 0.069, SCH = 0.1418, PHL = 0.1565;
const POD = V(0.47, DY, -0.25);
let MAPG, PINM, NECKM, MEPIN, THREADS = [], DOT, PHC, PHT, SUN, SUNT, PODG;

// ------------------------------------------------------------------ el mapa: contornos (lon, lat) y chinchetas
const SPAIN = [[-9.3, 42.9], [-9.2, 43.2], [-8.3, 43.55], [-7.7, 43.75], [-7.0, 43.55], [-5.8, 43.65], [-4.5, 43.4], [-3.8, 43.48], [-3.0, 43.35], [-1.8, 43.38],
  [-1.4, 43.1], [-0.7, 42.85], [0.7, 42.85], [1.45, 42.45], [2.2, 42.43], [3.18, 42.43], [3.2, 41.9], [2.2, 41.35], [1.0, 41.05], [0.6, 40.6], [-0.2, 39.7],
  [-0.3, 39.4], [0.2, 38.75], [-0.5, 38.3], [-0.75, 37.6], [-1.33, 37.55], [-2.0, 36.75], [-2.9, 36.7], [-4.4, 36.7], [-5.0, 36.45], [-5.6, 36.0], [-6.0, 36.3],
  [-6.35, 36.8], [-6.9, 37.2], [-7.4, 37.2], [-7.5, 37.5], [-7.0, 38.2], [-7.3, 38.6], [-7.0, 39.0], [-7.5, 39.6], [-6.9, 40.25], [-6.85, 41.0], [-6.2, 41.6],
  [-6.6, 41.95], [-7.9, 41.85], [-8.2, 42.1], [-8.87, 41.87], [-8.9, 42.4]];
const PORTUGAL = [[-7.4, 37.2], [-7.5, 37.5], [-7.0, 38.2], [-7.3, 38.6], [-7.0, 39.0], [-7.5, 39.6], [-6.9, 40.25], [-6.85, 41.0], [-6.2, 41.6], [-6.6, 41.95],
  [-7.9, 41.85], [-8.2, 42.1], [-8.87, 41.87], [-8.75, 41.2], [-8.65, 40.6], [-8.9, 40.1], [-9.05, 39.6], [-9.35, 39.35], [-9.45, 38.8], [-9.15, 38.65],
  [-8.95, 38.45], [-8.8, 38.0], [-8.85, 37.6], [-8.95, 37.0], [-8.6, 37.1], [-7.9, 37.0]];
const FRANCIA = [[-1.8, 43.38], [-1.4, 43.1], [-0.7, 42.85], [0.7, 42.85], [1.45, 42.45], [2.2, 42.43], [3.18, 42.43], [3.05, 42.9], [3.4, 43.3], [4.2, 43.45],
  [5.4, 43.25], [5.6, 44.8], [-1.6, 44.8], [-1.25, 44.0], [-1.45, 43.6]];
const AFRICA = [[-6.6, 34.0], [-6.25, 34.9], [-6.0, 35.5], [-5.92, 35.79], [-5.4, 35.92], [-5.3, 35.6], [-4.8, 35.25], [-4.0, 35.2], [-3.3, 35.2], [-2.95, 35.42],
  [-2.2, 35.1], [-1.4, 35.3], [-1.0, 35.15], [-0.6, 35.75], [0.2, 35.95], [1.0, 36.5], [2.5, 36.6], [3.5, 36.8], [5.6, 36.9], [5.6, 34.0]];
const BALEARES = [[[2.35, 39.6], [2.75, 39.88], [3.2, 39.95], [3.47, 39.72], [3.3, 39.45], [3.05, 39.27], [2.75, 39.47], [2.5, 39.48]],
  [[3.8, 40.0], [4.1, 40.07], [4.3, 39.87], [4.1, 39.84], [3.85, 39.92]], [[1.2, 38.95], [1.38, 39.1], [1.62, 39.05], [1.55, 38.85], [1.3, 38.86]],
  [[1.38, 38.72], [1.58, 38.69], [1.48, 38.64]]];
// Canarias en su recuadro (abajo a la izquierda, en el Atlántico): coordenadas de verdad → recuadro
const CANBOX = [-9.72, 34.78, -6.62, 36.02];
const can = (lon, lat) => [-9.62 + (lon + 18.2) * 0.62, 34.88 + (lat - 27.6) * 0.62];
const CANARIAS = [[-18.02, 27.73, 0.13, 0.07, 0.3], [-17.86, 28.65, 0.09, 0.2, 0], [-17.23, 28.11, 0.1, 0.09, 0], [-16.6, 28.28, 0.33, 0.18, 0.55],
  [-15.6, 27.95, 0.2, 0.2, 0], [-14.05, 28.4, 0.17, 0.42, -0.6], [-13.62, 29.03, 0.14, 0.22, -0.5]];   // [lon, lat, rx, ry, giro]
// chinchetas repartidas por toda España (sin nombres; las de callejeros + Extremadura, Toledo, Salamanca, Huesca y Canarias)
const PINS = [[-8.4, 43.35], [-7.55, 43.0], [-8.55, 42.85], [-8.65, 42.25], [-7.85, 42.35], [-6.6, 42.55], [-5.85, 43.35], [-4.8, 43.4], [-3.8, 43.45],
  [-2.95, 43.25], [-1.98, 43.3], [-2.67, 42.85], [-1.65, 42.8], [-2.45, 42.45], [-3.7, 42.35], [-4.53, 42.0], [-5.57, 42.6], [-4.73, 41.65],
  [-5.75, 41.5], [-2.47, 41.75], [-0.88, 41.65], [0.62, 41.62], [1.25, 41.12], [2.17, 41.39], [2.82, 41.98], [-3.12, 40.63], [-4.0, 40.95],
  [-4.68, 40.65], [-3.7, 40.42], [-2.13, 40.07], [-1.1, 40.34], [-0.05, 39.98], [-0.38, 39.47], [-1.86, 38.99], [-0.48, 38.35], [-1.13, 37.98],
  [-3.93, 38.98], [-4.78, 37.88], [-3.79, 37.77], [-3.6, 37.18], [-2.46, 36.84], [-4.42, 36.72], [-5.98, 37.39], [-6.95, 37.26], [-6.29, 36.53],
  [-5.35, 36.14], [2.65, 39.57], [1.43, 38.91], [4.1, 39.89], [-6.37, 39.47], [-6.97, 38.88], [-6.34, 38.92], [-6.09, 40.03], [-4.02, 39.86],
  [-5.66, 40.96], [-0.41, 42.14], can(-16.35, 28.45), can(-15.45, 28.05), can(-13.6, 29.05)];
const ME = [-2.75, 39.45];                                           // tu chincheta (dorada): en el centro, sin provincia concreta
const PIN_H = 0.0105, PIN_R = 0.0052, ME_H = 0.0135, ME_R = 0.0068;  // altura de la cabeza sobre el papel y su radio
const mapUV = (lon, lat) => [(lon - LON0) / (LON1 - LON0), (LAT1 - lat) / (LAT1 - LAT0)];
const mapLocal = (lon, lat, y = 0) => { const [u, v] = mapUV(lon, lat); return V((u - 0.5) * MW, y, (v - 0.5) * MD); };
const mapWorld = (lon, lat, y = 0) => MAPG.localToWorld(mapLocal(lon, lat, y));

function woodTex() {
  return canvasTex(2048, 1024, (x, w, h) => {
    x.fillStyle = '#a97c53'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = rnd(i * 3.1) * h, a = 0.03 + 0.07 * rnd(i * 7.7);
      x.strokeStyle = rnd(i) > 0.5 ? `rgba(110,68,34,${a.toFixed(3)})` : `rgba(236,198,150,${a.toFixed(3)})`; x.lineWidth = 1 + 4 * rnd(i * 2.3);
      x.beginPath(); x.moveTo(0, y); for (let X = 0; X <= w; X += 64) x.lineTo(X, y + 7 * Math.sin(X * 0.004 + i) + 3 * Math.sin(X * 0.019 + i * 2)); x.stroke();
    }
  });
}
// el mapa impreso: mar, países vecinos en gris, España en crema, líneas de agua en la costa, retícula, Canarias en su
// recuadro, rosa de los vientos, escala y el grano del papel. Sin nombres de sitios.
function mapTex() {
  const TW = 2048, TH = Math.round(TW * PD / PW), mgx = TW * (PW - MW) / 2 / PW, mgy = TH * (PD - MD) / 2 / PD;
  const iw = TW - 2 * mgx, ih = TH - 2 * mgy, kx = iw / (LON1 - LON0), ky = ih / (LAT1 - LAT0);
  const P = (lon, lat) => { const [u, v] = mapUV(lon, lat); return [mgx + u * iw, mgy + v * ih]; };
  const path = (x, pts) => smooth(x, pts.map(p => P(p[0], p[1])));
  const isla = (x, lon, lat, rx, ry, rot) => { const [X, Y] = P(lon, lat); x.beginPath(); x.ellipse(X, Y, rx * kx, ry * ky, rot, 0, 7); };
  return canvasTex(TW, TH, (x, w, h) => {
    x.fillStyle = '#f7f3e8'; x.fillRect(0, 0, w, h);                 // el papel
    x.save(); x.beginPath(); x.rect(mgx, mgy, iw, ih); x.clip();
    x.fillStyle = '#cfe2e9'; x.fillRect(0, 0, w, h);                  // el mar
    const tierras = [PORTUGAL, FRANCIA, AFRICA, SPAIN, ...BALEARES];
    x.lineJoin = 'round';
    for (const [lw, a] of [[34, 0.08], [20, 0.13], [9, 0.2]]) {       // líneas de agua a lo largo de la costa (mapa impreso)
      x.lineWidth = lw; x.strokeStyle = `rgba(60,120,150,${a})`;
      for (const L of tierras) { path(x, L); x.stroke(); }
    }
    for (const L of [PORTUGAL, FRANCIA, AFRICA]) { path(x, L); x.fillStyle = '#e5e1d5'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#e5e1d5'; x.stroke(); }
    for (const L of [SPAIN, ...BALEARES]) { path(x, L); x.fillStyle = '#f3e3bf'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#7c6747'; x.stroke(); }
    for (const [lon, lat] of [[-5.32, 35.89], [-2.94, 35.29]]) { const [X, Y] = P(lon, lat); x.beginPath(); x.arc(X, Y, 6, 0, 7); x.fillStyle = '#f3e3bf'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#7c6747'; x.stroke(); }   // Ceuta y Melilla
    for (const L of [PORTUGAL, FRANCIA]) { path(x, L); x.lineWidth = 3; x.strokeStyle = 'rgba(124,103,71,0.55)'; x.setLineDash([10, 8]); x.stroke(); x.setLineDash([]); }
    // retícula cada 2°
    x.strokeStyle = 'rgba(70,110,130,0.28)'; x.lineWidth = 2;
    for (let lon = -8; lon <= 4; lon += 2) { const [X] = P(lon, 0); x.beginPath(); x.moveTo(X, 0); x.lineTo(X, h); x.stroke(); }
    for (let lat = 36; lat <= 44; lat += 2) { const [, Y] = P(0, lat); x.beginPath(); x.moveTo(0, Y); x.lineTo(w, Y); x.stroke(); }
    // Canarias en su recuadro
    { const [X0, Y0] = P(CANBOX[0], CANBOX[3]), [X1, Y1] = P(CANBOX[2], CANBOX[1]);
      x.fillStyle = '#cfe2e9'; x.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      for (const [lw, a] of [[22, 0.1], [9, 0.2]]) { x.lineWidth = lw; x.strokeStyle = `rgba(60,120,150,${a})`; for (const [lo, la, rx, ry, rot] of CANARIAS) { const [a2, b2] = can(lo, la); isla(x, a2, b2, rx * 0.62, ry * 0.62, rot); x.stroke(); } }
      for (const [lo, la, rx, ry, rot] of CANARIAS) { const [a2, b2] = can(lo, la); isla(x, a2, b2, rx * 0.62, ry * 0.62, rot); x.fillStyle = '#f3e3bf'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#7c6747'; x.stroke(); }
      x.setLineDash([14, 10]); x.lineWidth = 3; x.strokeStyle = '#6d6250'; x.strokeRect(X0, Y0, X1 - X0, Y1 - Y0); x.setLineDash([]);
      x.fillStyle = '#6d6250'; x.font = '600 30px Inter'; x.fillText('Islas Canarias', X0 + 18, Y0 + 40); }
    // rosa de los vientos (en el Mediterráneo) y escala
    { const [X, Y] = P(3.85, 40.95); x.save(); x.translate(X, Y);
      x.strokeStyle = '#6d6250'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 44, 0, 7); x.stroke();
      for (let k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2); x.beginPath(); x.moveTo(0, -70); x.lineTo(12, 0); x.lineTo(-12, 0); x.closePath(); x.fillStyle = k === 0 ? '#b8322b' : '#6d6250'; x.fill(); x.restore(); }
      x.fillStyle = '#6d6250'; x.font = '800 34px Inter'; x.textAlign = 'center'; x.fillText('N', 0, -80); x.restore(); x.textAlign = 'left'; }
    { const [X, Y] = P(-0.2, 37.25), L100 = 100 / (111.32 * Math.cos(37.25 * Math.PI / 180)) * kx;   // 100 km
      x.fillStyle = '#3d3628'; x.fillRect(X, Y, L100 / 2, 10); x.strokeStyle = '#3d3628'; x.lineWidth = 3; x.strokeRect(X, Y, L100, 10);
      x.font = '600 26px Inter'; x.fillText('0', X - 6, Y - 10); x.fillText('100 km', X + L100 - 40, Y - 10); }
    x.restore();
    // marco del mapa (doble línea), grados en el margen y el grano del papel
    x.strokeStyle = '#3d3628'; x.lineWidth = 4; x.strokeRect(mgx, mgy, iw, ih); x.lineWidth = 2; x.strokeRect(mgx - 12, mgy - 12, iw + 24, ih + 24);
    x.fillStyle = '#7a705c'; x.font = '600 24px Inter'; x.textAlign = 'center';
    for (let lon = -8; lon <= 4; lon += 2) { const [X] = P(lon, 0); x.fillText(lon === 0 ? '0°' : `${Math.abs(lon)}° ${lon < 0 ? 'O' : 'E'}`, X, mgy - 22); }
    x.textAlign = 'right'; for (let lat = 36; lat <= 44; lat += 2) { const [, Y] = P(0, lat); x.fillText(`${lat}°`, mgx - 18, Y + 8); }
    x.textAlign = 'left';
    for (let i = 0; i < 9000; i++) { x.fillStyle = rnd(i * 1.7) > 0.5 ? 'rgba(90,70,40,0.05)' : 'rgba(255,255,255,0.08)'; x.fillRect(rnd(i * 3.3) * w, rnd(i * 5.9) * h, 2 + 2 * rnd(i), 2); }
  });
}
// tablillas: un atlas con todas las letras (cada celda, una tablilla entera: mitad de arriba y de abajo con la raya en medio)
const GLYPHS = [' ', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '?', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const DIGD = [' ', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '?'];   // tambor de los números
const TOPD = [' ', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];                   // tambor de las letras
const AC = 8, AR = Math.ceil(GLYPHS.length / AC), ACW = 176, ACH = 240;
function atlasTex() {
  return canvasTex(AC * ACW, AR * ACH, (x) => {
    GLYPHS.forEach((ch, i) => {
      const X = (i % AC) * ACW, Y = Math.floor(i / AC) * ACH;
      const gr = x.createLinearGradient(0, Y, 0, Y + ACH);
      gr.addColorStop(0, '#2b2c31'); gr.addColorStop(0.5, '#1e1f23'); gr.addColorStop(0.5, '#18191c'); gr.addColorStop(1, '#232428');
      x.fillStyle = gr; x.fillRect(X, Y, ACW, ACH);
      if (ch !== ' ') { const fs = ACH * 0.8; x.fillStyle = '#F3EFE6'; x.font = `400 ${fs}px Bebas`; x.textAlign = 'center'; x.fillText(ch, X + ACW / 2, Y + ACH / 2 + fs * 0.35); }
      x.fillStyle = 'rgba(0,0,0,0.9)'; x.fillRect(X, Y + ACH / 2 - 3, ACW, 6);   // la raya entre las dos mitades
    });
  });
}
function podTex(n, hh, col) {                                        // la cara de delante de cada cajón del podio
  return canvasTex(256, Math.round(256 * hh / 0.055), (x, w, h) => {
    x.fillStyle = '#eeeee8'; x.fillRect(0, 0, w, h); x.fillStyle = col; x.fillRect(0, 0, w, Math.max(14, h * 0.08));
    x.fillStyle = '#1d2a44'; x.font = `900 ${Math.round(Math.min(h * 0.62, w * 0.72))}px Inter`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, w / 2, h * 0.57);
  });
}
function questionCardTex() {                                         // la tarjeta del 1.º: «?»
  return canvasTex(400, 360, (x, w, h) => {
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e3dccd'; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = '#F07A2E'; x.font = '400 330px Bebas'; x.textAlign = 'center'; x.fillText('?', w / 2, h * 0.5 + 115);
  });
}
const PAD_T = () => canvasTex(512, 712, (x, w, h) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(70,130,190,0.22)'; x.lineWidth = 2; for (let g2 = 12; g2 < w; g2 += 24) { x.beginPath(); x.moveTo(g2, 0); x.lineTo(g2, h); x.stroke(); } for (let g2 = 12; g2 < h; g2 += 24) { x.beginPath(); x.moveTo(0, g2); x.lineTo(w, g2); x.stroke(); } });

// ------------------------------------------------------------------ el marcador de tablillas
// Cada módulo: mitad de arriba y de abajo fijas, y una tablilla que gira sobre el eje de en medio (por delante: la mitad de
// arriba del carácter que se va; por detrás: la mitad de abajo del que llega). Solo gira hacia delante.
const STEP = 0.065, FLIP = 0.065;                                    // una tablilla cada 65 ms (≈ 15 por segundo)
const MODS = [], TOPM = [], DIGM = [];
let FLAPMAT;
function setUV(mesh, ch, half) {                                     // half 0 = mitad de arriba, 1 = de abajo
  const key = ch + half; if (mesh.userData.k === key) return; mesh.userData.k = key;
  const i = GLYPHS.indexOf(ch), X = (i % AC) * ACW, Y = Math.floor(i / AC) * ACH, AW = AC * ACW, AH = AR * ACH;
  const u0 = (X + 1) / AW, u1 = (X + ACW - 1) / AW, y0 = Y + (half ? ACH / 2 : 0), y1 = y0 + ACH / 2, vt = 1 - y0 / AH, vb = 1 - y1 / AH;
  const uv = mesh.geometry.attributes.uv; uv.setXY(0, u0, vt); uv.setXY(1, u1, vt); uv.setXY(2, u0, vb); uv.setXY(3, u1, vb); uv.needsUpdate = true;
}
function flapModule(parent, cx, cy, w, h, drum) {
  const gr = new THREE.Group(); gr.position.set(cx, cy, 0); parent.add(gr);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.006, h + 0.006), std(0x0a0a0c, 0.85)); win.position.z = -0.0005; win.receiveShadow = true; gr.add(win);
  const half = y => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h / 2), FLAPMAT); m.position.y = y; m.receiveShadow = true; return m; };
  const top = half(h / 4), bot = half(-h / 4); gr.add(top, bot);
  const piv = new THREE.Group(); piv.position.z = 0.0016; gr.add(piv);
  const ff = half(h / 4); ff.position.z = 0.0003; ff.castShadow = true; piv.add(ff);
  const fb = half(h / 4); fb.position.z = -0.0003; fb.rotation.x = Math.PI; fb.castShadow = true; piv.add(fb);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, w + 0.004, 8), std(0x3a3b40, 0.4, 0.6)); axle.rotation.z = Math.PI / 2; axle.position.z = 0.0016; gr.add(axle);
  piv.visible = false;
  const M = { gr, top, bot, piv, ff, fb, drum, ev: [], init: 0, cur: 0, tc: -99 }; MODS.push(M); return M;
}
// el programa de giros: change() desde tStart (o cuando acabe lo anterior) hasta el carácter target, con vueltas enteras extra
function change(M, tStart, target, revs = 0) {
  const D = M.drum.length, t0 = Math.max(tStart, M.tc), n = ((target - M.cur) % D + D) % D + revs * D;
  for (let k = 0; k < n; k++) M.ev.push({ t: t0 + k * STEP, a: (M.cur + k) % D, b: (M.cur + k + 1) % D });
  M.cur = target; M.tc = t0 + n * STEP; return M.tc;
}
function landAt(M, tLand, target, revs = 0) { const D = M.drum.length, n = ((target - M.cur) % D + D) % D + revs * D; return change(M, tLand - n * STEP, target, revs); }
function modState(M, t) {
  let lo = 0, hi = M.ev.length - 1, i = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (M.ev[m].t <= t) { i = m; lo = m + 1; } else hi = m - 1; }
  if (i < 0) return { c: M.init, k: -1 };
  const e = M.ev[i], k = (t - e.t) / FLIP;
  return k < 1 ? { a: e.a, b: e.b, k } : { c: e.b, k: -1 };
}
function updModule(M, t) {
  const s = modState(M, t);
  if (s.k < 0) { const c = M.drum[s.c]; setUV(M.top, c, 0); setUV(M.bot, c, 1); M.piv.visible = false; return; }
  const a = M.drum[s.a], b = M.drum[s.b];
  setUV(M.top, b, 0); setUV(M.bot, a, 1); setUV(M.ff, a, 0); setUV(M.fb, b, 1);
  M.piv.visible = true; M.piv.rotation.x = Math.PI * Math.pow(s.k, 1.6);   // cae cada vez más deprisa (gravedad)
}
const showNum = (n, tStart, gap = 0) => String(n).split('').forEach((d, j) => change(DIGM[j], tStart + gap * j, DIGD.indexOf(d)));

async function buildWorld() {
  try { const f5 = new FontFace('Inter', `url(${F}Inter-Medium.otf)`, { weight: '500' }); await f5.load(); document.fonts.add(f5); } catch (e) { }
  world.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7a68, 0.85));
  SUN = new THREE.DirectionalLight(0xfff1dc, 1.7); SUNT = SUN.target; SUN.castShadow = true;
  SUN.shadow.mapSize.set(2048, 2048); Object.assign(SUN.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.3, far: 6 });
  SUN.shadow.bias = -0.0002; SUN.shadow.normalBias = 0.004; SUN.shadow.radius = 3; world.add(SUN, SUNT);
  SUN.position.set(0.05 - 1.0, DY + 1.9, 0.05 + 0.9); SUNT.position.set(0.05, DY, 0.05);   // el sol de siempre (el de las flashcards y los retos)
  // la mesa de madera y la pared
  put(new THREE.BoxGeometry(1.6, 0.04, 1.0), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55 }), 0.05, DY - 0.02, 0.05);
  put(new THREE.PlaneGeometry(6, 3), std(0xece6db, 0.95), 0, DY + 1.0, -0.45);

  // ---- el mapa de papel y las chinchetas (cabeza roja brillante sobre una aguja)
  MAPG = new THREE.Group(); MAPG.position.set(MAPC.x, DY + 0.0006, MAPC.z); MAPG.rotation.y = MROT; world.add(MAPG);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: mapTex(), roughness: 0.8 }));
  paper.rotation.x = -Math.PI / 2; paper.receiveShadow = true; MAPG.add(paper);
  const headM = new THREE.MeshStandardMaterial({ color: 0xe0262c, roughness: 0.22, emissive: 0x3a0404 });
  const needleM = std(0xb9bec6, 0.3, 0.9);
  PINM = new THREE.InstancedMesh(new THREE.SphereGeometry(PIN_R, 20, 14), headM, PINS.length);
  NECKM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0011, 0.0011, PIN_H, 8), needleM, PINS.length);
  const mt = new THREE.Matrix4();
  PINS.forEach(([lo, la], i) => {
    const p = mapLocal(lo, la);
    mt.makeTranslation(p.x, PIN_H, p.z); PINM.setMatrixAt(i, mt);
    mt.makeTranslation(p.x, PIN_H / 2, p.z); NECKM.setMatrixAt(i, mt);
  });
  for (const m of [PINM, NECKM]) { m.castShadow = m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; MAPG.add(m); }
  { const p = mapLocal(ME[0], ME[1]);
    MEPIN = put(new THREE.SphereGeometry(ME_R, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf2b233, roughness: 0.2, metalness: 0.35, emissive: 0x2a1a02 }), p.x, ME_H, p.z, MAPG);
    put(new THREE.CylinderGeometry(0.0012, 0.0012, ME_H, 8), needleM, p.x, ME_H / 2, p.z, MAPG); }
  MAPG.updateMatrixWorld(true);
  // ---- los hilos rojos (de tu chincheta a otras de toda España): solo los que no rozan ninguna otra chincheta
  { const me = mapLocal(ME[0], ME[1]), segD = (a, b, p) => { const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz, u = cl(((p.x - a.x) * dx + (p.z - a.z) * dz) / L2); return Math.hypot(a.x + u * dx - p.x, a.z + u * dz - p.z); };
    const L = PINS.map((q, i) => ({ i, p: mapLocal(q[0], q[1]) }));
    const cand = L.map(c => ({ ...c, d: Math.hypot(c.p.x - me.x, c.p.z - me.z), a: Math.atan2(c.p.z - me.z, c.p.x - me.x) }))
      .filter(c => c.d > 0.07 && L.every(o => o.i === c.i || segD(me, c.p, o.p) > 0.0095)).sort((A, B) => B.d - A.d);
    const sel = []; for (const c of cand) { if (sel.every(o => Math.abs(Math.atan2(Math.sin(o.a - c.a), Math.cos(o.a - c.a))) > 0.4)) sel.push(c); if (sel.length >= 12) break; }
    sel.sort((A, B) => A.a - B.a);
    const thM = new THREE.MeshStandardMaterial({ color: 0xc8161d, roughness: 0.7 });
    THREADS = sel.map(c => {
      const geo = new THREE.TubeGeometry(new THREE.LineCurve3(V(me.x, 0.0072, me.z), V(c.p.x, 0.0068, c.p.z)), 24, 0.00065, 5, false);
      const m = new THREE.Mesh(geo, thM); m.castShadow = true; m.visible = false; MAPG.add(m); return { mesh: m, i: c.i, d: c.d };
    }); }

  // ---- el marcador de tablillas: caja, cara, patas, ventanas, módulos y el punto de los miles
  put(new RoundedBoxGeometry(HW, HH, HD, 4, 0.01), std(0x232428, 0.5, 0.1), DISP.x, DCY, DISP.z);
  put(new THREE.PlaneGeometry(HW - 0.02, HH - 0.02), std(0x141518, 0.75), DISP.x, DCY, DFZ + 0.0003).castShadow = false;
  for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.05, FEET, 0.07), std(0x1a1b1e, 0.6), DISP.x + s * 0.1, DY + FEET / 2, DISP.z);
  put(new THREE.SphereGeometry(0.0022, 12, 8), new THREE.MeshStandardMaterial({ color: 0xff3b2f, roughness: 0.3, emissive: 0x8a120c }), DISP.x + 0.128, DCY - 0.088, DFZ + 0.001);
  FLAPMAT = new THREE.MeshStandardMaterial({ map: atlasTex(), roughness: 0.6, envMapIntensity: 0.35 });
  const DG = new THREE.Group(); DG.position.set(DISP.x, DCY, DFZ + 0.0012); world.add(DG);
  TOPX.forEach(x => TOPM.push(flapModule(DG, x, TOPY, TW_, TH_, TOPD)));
  DIGX.forEach(x => DIGM.push(flapModule(DG, x, DIGY, DW_, DH_, DIGD)));
  DOT = new THREE.Mesh(new THREE.PlaneGeometry(0.0068, 0.0068), std(0xf3efe6, 0.5)); DOT.position.set((DIGX[0] + DIGX[1]) / 2, DIGY - DH_ / 2 + 0.007, 0.0012); DG.add(DOT);

  // ---- el móvil (pantalla con la app recreada)
  [PHC, PHT] = mkCanvas(1080, 2220);
  const ph = new THREE.Group(); ph.position.copy(PHONE); world.add(ph);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.0745, 0.0085, PHL, 4, 0.0035), std(0x18191c, 0.32, 0.6)); body.position.y = 0.00425; body.castShadow = body.receiveShadow = true; ph.add(body);
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(0.0725, 0.1525), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.2 })); bez.rotation.x = -Math.PI / 2; bez.position.y = 0.0086; ph.add(bez);
  const scrM = new THREE.Mesh(new THREE.PlaneGeometry(SCW, SCH), new THREE.MeshBasicMaterial({ map: PHT, toneMapped: false })); scrM.material.color.setScalar(1.12); scrM.rotation.x = -Math.PI / 2; scrM.position.y = 0.0088; ph.add(scrM);

  // ---- el podio de tu provincia: 2 · 1 · 3, peones en el 2.º y el 3.º y en el 1.º una tarjeta con «?»
  PODG = new THREE.Group(); PODG.position.copy(POD); world.add(PODG);
  const side = std(0xe9e9e4, 0.55);
  for (const [dx, hh, n, col] of [[-0.0555, 0.050, '2', '#a9b0bb'], [0, 0.074, '1', '#e2a92c'], [0.0555, 0.036, '3', '#c47f45']]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.055, hh, 0.052), [side, side, std(new THREE.Color(col), 0.45), side, new THREE.MeshStandardMaterial({ map: podTex(n, hh, col), roughness: 0.55 }), side]);
    m.position.set(dx, hh / 2, 0); m.castShadow = m.receiveShadow = true; PODG.add(m);
  }
  const pawnM = std(0x2b3140, 0.35, 0.1);
  const pawnG = new THREE.LatheGeometry([[0, 0], [0.0125, 0], [0.0126, 0.003], [0.0105, 0.0052], [0.0068, 0.011], [0.0048, 0.021], [0.0078, 0.0235], [0.0078, 0.026], [0.0042, 0.0275], [0, 0.0275]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  for (const [dx, hh] of [[-0.0555, 0.050], [0.0555, 0.036]]) { put(pawnG, pawnM, dx, hh, 0.002, PODG); put(new THREE.SphereGeometry(0.0072, 24, 16), pawnM, dx, hh + 0.0335, 0.002, PODG); }
  { const L = 0.036, ang = 0.21, cardM = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.7 });
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.04, L, 0.0008), [cardM, cardM, cardM, cardM, new THREE.MeshStandardMaterial({ map: questionCardTex(), roughness: 0.65 }), cardM]);
    front.position.set(0, 0.074 + L / 2 * Math.cos(ang), L / 2 * Math.sin(ang)); front.rotation.x = -ang;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.04, L, 0.0008), cardM); back.position.set(0, 0.074 + L / 2 * Math.cos(ang), -L / 2 * Math.sin(ang)); back.rotation.x = ang;
    for (const m of [front, back]) { m.castShadow = m.receiveShadow = true; PODG.add(m); } }

  // ---- cosas normales de una mesa de estudio: taza, libros, libreta, fosforito y boli
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xf3f3ef, roughness: 0.3, side: THREE.DoubleSide });
  { const mug = new THREE.Group(); mug.position.set(-0.52, DY, -0.25); mug.rotation.y = Math.PI * 0.85; world.add(mug);
    put(new THREE.CylinderGeometry(0.041, 0.037, 0.095, 40, 1, true), mugMat, 0, 0.0475, 0, mug);
    put(new THREE.CircleGeometry(0.038, 40), std(0x3b2414, 0.15), 0, 0.072, 0, mug).rotation.x = -Math.PI / 2;
    put(new THREE.CircleGeometry(0.037, 40), std(0xf3f3ef, 0.3), 0, 0.001, 0, mug).rotation.x = -Math.PI / 2;
    put(new THREE.TorusGeometry(0.024, 0.006, 12, 28, Math.PI), std(0xf3f3ef, 0.3), 0.04, 0.05, 0, mug).rotation.z = -Math.PI / 2; }
  { const bkG = new THREE.Group(); bkG.position.set(-0.56, DY, -0.02); bkG.rotation.y = 0.12; world.add(bkG);
    const pages = std(0xf1ece0, 0.9);
    put(new THREE.BoxGeometry(0.17, 0.032, 0.235), [pages, std(0x7a1f22, 0.6), std(0x7a1f22, 0.6), std(0x7a1f22, 0.6), pages, pages], 0, 0.016, 0, bkG);
    put(new THREE.BoxGeometry(0.155, 0.026, 0.215), [pages, std(0x1f3a5f, 0.6), std(0x1f3a5f, 0.6), std(0x1f3a5f, 0.6), pages, pages], 0.006, 0.045, -0.004, bkG).rotation.y = -0.08; }
  put(new THREE.BoxGeometry(0.158, 0.006, 0.22), std(0x1f3a7a, 0.6), -0.57, DY + 0.003, 0.24);
  put(new THREE.PlaneGeometry(0.15, 0.214), new THREE.MeshStandardMaterial({ map: PAD_T(), roughness: 0.85 }), -0.57, DY + 0.0062, 0.24).rotation.x = -Math.PI / 2;
  const hl = new THREE.Group(); hl.position.set(0.34, DY + 0.009, 0.10); hl.rotation.y = 0.5; world.add(hl);
  put(new THREE.CylinderGeometry(0.0085, 0.0085, 0.1, 20), std(0xf2d21b, 0.45), 0, 0, 0, hl).rotation.z = Math.PI / 2;
  put(new THREE.CylinderGeometry(0.009, 0.009, 0.035, 20), std(0x2a2a2a, 0.5), -0.066, 0, 0, hl).rotation.z = Math.PI / 2;
  const pen = new THREE.Group(); pen.position.set(0.44, DY + 0.0045, 0.24); pen.rotation.y = -0.35; world.add(pen);
  put(new THREE.CylinderGeometry(0.004, 0.004, 0.135, 14), std(0x1b3f9a, 0.35), 0, 0, 0, pen).rotation.z = Math.PI / 2;
  put(new THREE.ConeGeometry(0.004, 0.012, 14), std(0xd8d8d8, 0.3, 0.8), 0.0735, 0, 0, pen).rotation.z = -Math.PI / 2;
}

// ------------------------------------------------------------------ tiempos (todos de CUE)
let T = {}, PT = {}, SH = [], MEW, PINW = [], WAVE = [];
const P1 = 1200, R1 = 1450, P2 = 1226, R2 = 1050, P3 = 1203, PF = 1236;   // Elo K = 32 (FUENTES.md): +26, −23; luego +16, −8, +25
function setupFlaps() {
  for (const M of MODS) { M.ev = []; M.tc = -99; }
  // antes del primer fotograma todo estaba girando: en el primer segundo las letras se quedan en blanco y los números en «?»
  [5, 18, 9].forEach((c, i) => { const M = TOPM[i]; M.init = M.cur = c; landAt(M, 0.30 + 0.06 * i, 0, 1); });
  [8, 3, 6, 1].forEach((c, j) => { const M = DIGM[j]; M.init = M.cur = c; landAt(M, 0.12 + 0.07 * j, 11, 1); });
  // «hay un número»: los cuatro «?» dan una vuelta entera
  DIGM.forEach((M, j) => landAt(M, T.hay + 0.05 + 12 * STEP + 0.06 * j, 11, 1));
  // «Se llama ranking ELO»: E, L, O (las letras corren desde «Se llama») y 1.200
  ['E', 'L', 'O'].forEach((c, i) => landAt(TOPM[i], T.elo + 0.07 * i, TOPD.indexOf(c)));
  String(P1).split('').forEach((d, j) => landAt(DIGM[j], T.elo + 0.2 + 0.07 * j, DIGD.indexOf(d)));
  T.dotOn = T.elo + 0.25;
  showNum(P2, T.sumas + 0.05);                                       // ganas: +26 → 1.226
  showNum(P3, T.perderlos + 0.08);                                   // pierdes: −23 → 1.203 (da la vuelta entera)
  showNum(1219, T.asi + 0.05); showNum(1211, T.partida - 0.05); showNum(PF, T.cuenta + 0.02);   // cada partida cuenta
}
function setupTimes() {
  T = { ...CUE, end: END };
  setupFlaps();
  // el móvil
  PT.tapJugar = T.cada3 + 0.2; PT.duel1 = PT.tapJugar + 0.22;
  PT.found1 = Math.max(PT.duel1 + 0.35, T.otro ?? T.enfrentas + 0.05);   // «a otro opositor»: aparece el rival
  PT.q1 = [0, 1, 2, 3, 4].map(i => mx(PT.found1 + 0.3, T.ganas - 0.3, i / 4)); PT.res1 = T.ganas + 0.08; PT.mas = T.mas4 - 0.05;
  PT.duel2 = T.pierdes - 0.75; PT.q2 = [0, 1, 2, 3, 4].map(i => mx(PT.duel2 + 0.4, T.pierdes + 0.25, i / 4)); PT.res2 = T.pierdes + 0.4;
  PT.rank = T.mira - 0.7; PT.natTap = T.nacional - 0.08; PT.retar = T.reta + 0.12;
  // el mapa: la onda de «toda España» sale de tu chincheta; los hilos de «ya no estudias solo», uno detrás de otro
  MEW = mapWorld(ME[0], ME[1], ME_H);
  PINW = PINS.map(([lo, la]) => mapWorld(lo, la, PIN_H));
  const dmax = Math.max(...PINW.map(p => Math.hypot(p.x - MEW.x, p.z - MEW.z)));
  WAVE = PINW.map(p => T.toda + 0.05 + 0.75 * Math.hypot(p.x - MEW.x, p.z - MEW.z) / dmax);
  THREADS.forEach((th, k) => { th.t0 = T.ya + 0.05 + k * 0.06; });
  setupShots();
}

// ------------------------------------------------------------------ el móvil: pantallas recreadas con el estilo de la app
const UI = { bg: '#0f0f10', card: '#1b1b1d', line: '#2c2c30', text: '#F2F2F4', dim: '#9a9aa2', or: '#F07A2E', orBg: '#3a2214', green: '#3ED07A', greenBg: '#16261c', red: '#FF5A4E', redBg: '#2e1715', gold: '#F2B233' };
const t2 = (x, s, X, Y, px, col, w = 700, al = 'left', fam = 'Inter') => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); x.textAlign = 'left'; };
function card(x, X, Y, w, h, r = 30, fill = UI.card, stroke = UI.line, lw = 2) { rr2(x, X, Y, w, h, r); x.fillStyle = fill; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = stroke; x.stroke(); } }
function uiStatus(x) { t2(x, '9:41', 52, 64, 30, UI.text, 700); }
function uiHeader(x, title, sub) {
  uiStatus(x);
  t2(x, '‹', 34, 196, 60, UI.dim, 600); t2(x, title, 96, 188, 46, UI.text, 700);
  if (sub) t2(x, sub, 96, 234, 30, UI.dim, 500);
  x.fillStyle = UI.line; x.fillRect(0, 270, 720, 2);
}
function button(x, X, Y, w, h, label, on = 0, col = UI.or) {
  rr2(x, X, Y, w, h, h / 2); x.fillStyle = on > 0 ? '#ff9450' : col; x.fill();
  t2(x, label, X + w / 2, Y + h / 2 + 14, 40, '#FFFFFF', 700, 'center');
}
function avatar(x, cx, cy, r, ring, q = false) {                     // avatar genérico (silueta), sin foto ni nombre
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#2a2b30'; x.fill();
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip();
  if (q) t2(x, '?', cx, cy + r * 0.36, r * 1.0, '#8d9099', 800, 'center');
  else { x.fillStyle = '#8d9099'; x.beginPath(); x.arc(cx, cy - r * 0.18, r * 0.36, 0, 7); x.fill(); x.beginPath(); x.ellipse(cx, cy + r * 0.78, r * 0.62, r * 0.5, 0, Math.PI, 0); x.fill(); }
  x.restore();
  if (ring) { x.lineWidth = Math.max(3, r * 0.08); x.strokeStyle = ring; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
}
function screenHome(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Ranking ELO', 'Tu nivel frente a toda España');
  card(x, 40, 296, 640, 280);
  t2(x, 'TU ELO', 84, 354, 28, UI.dim, 700); flameIcon(x, 626, 356, 0.42);
  t2(x, fmt(P1), 76, 505, 150, UI.text, 800);
  t2(x, 'Sube ganando partidas', 84, 552, 28, UI.dim, 600);
  card(x, 40, 600, 640, 250, 30, '#1d1712', UI.or, 3);
  t2(x, 'PARTIDA ELO', 84, 656, 28, UI.or, 800); t2(x, '1 contra 1', 84, 712, 46, UI.text, 800);
  button(x, 84, 740, 552, 84, 'Jugar partida', pr(t, PT.tapJugar - 0.05, 0.1) * (1 - pr(t, PT.tapJugar + 0.2, 0.1)));
  for (const [Y, s] of [[874, 'Ranking de tu provincia'], [972, 'Ranking nacional']]) { card(x, 40, Y, 640, 84, 24); t2(x, s, 84, Y + 54, 32, UI.text, 700); t2(x, '›', 640, Y + 58, 50, UI.dim, 600, 'right'); }
}
const DUELS = [
  { n: 1, me: P1, me2: P2, riv: R1, win: true, my: [1, 1, 0, 1, 1], rv: [1, 0, 1, 0, 1] },
  { n: 2, me: P2, me2: P3, riv: R2, win: false, my: [1, 0, 0, 1, 0], rv: [1, 1, 0, 1, 1] }];
function screenDuel(x, t, D) {
  const qT = D.n === 1 ? PT.q1 : PT.q2, tRes = D.n === 1 ? PT.res1 : PT.res2, found = D.n === 2 || t >= PT.found1;
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Partida ELO', `Partida ${D.n} · 1 contra 1`);
  const kc = e3(pr(t, tRes + 0.2, 0.5)), myNow = Math.round(mx(D.me, D.me2, kc));
  for (const s of [0, 1]) {
    const X = s ? 376 : 40, me = s === 0, cx = X + 152;
    const hi = !me && D.win && t >= PT.mas ? 0.6 + 0.4 * Math.cos((t - PT.mas) * 9) : 0;   // el rival con más puntos
    card(x, X, 296, 304, 420, 30, me ? '#1d1712' : UI.card, hi > 0 ? UI.gold : me ? UI.or : UI.line, hi > 0 ? 3 + 3 * hi : me ? 3 : 2);
    if (!me && !found) { avatar(x, cx, 400, 66, '#4a4b52', true); t2(x, 'Buscando…', cx, 530, 34, UI.dim, 700, 'center'); continue; }
    avatar(x, cx, 400, 66, me ? UI.or : '#8d9099');
    t2(x, me ? 'TÚ' : 'RIVAL', cx, 518, 40, UI.text, 800, 'center');
    t2(x, fmt(me ? myNow : D.riv), cx, 596, 64, hi > 0 ? UI.gold : UI.text, 800, 'center');
    t2(x, 'ELO', cx, 630, 24, UI.dim, 700, 'center');
    if (hi > 0) t2(x, '▲', cx + 118, 588, 34, UI.gold, 800, 'center');
    for (let q = 0; q < 5; q++) {                                    // las 5 preguntas de la partida
      const qx = cx + (q - 2) * 46, qy = 674, done = t >= qT[q], ok = (me ? D.my : D.rv)[q];
      x.beginPath(); x.arc(qx, qy, 16, 0, 7);
      if (!done) { x.lineWidth = 3; x.strokeStyle = UI.line; x.stroke(); continue; }
      x.fillStyle = ok ? UI.green : UI.red; x.fill();
      if (ok) checkMark(x, qx, qy, 16, '#0f0f10', 4); else crossMark(x, qx, qy, 12, '#0f0f10', 4);
    }
  }
  const kv = found ? bk(pr(t, D.n === 1 ? PT.found1 : -9, 0.3)) : 0;   // «VS»
  if (kv > 0) { x.save(); x.translate(360, 400); x.scale(kv, kv); x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fillStyle = UI.or; x.fill(); x.lineWidth = 6; x.strokeStyle = UI.bg; x.stroke(); t2(x, 'VS', 0, 17, 50, '#FFFFFF', 400, 'center', 'Bebas'); x.restore(); }
  const kr = pr(t, tRes, 0.3);
  if (kr > 0) {                                                      // el resultado: ¡GANAS! +26 / PIERDES −23
    const s = mx(1.3, 1, eO(kr)), col = D.win ? UI.green : UI.red;
    x.save(); x.globalAlpha = cl(kr * 2.5); x.translate(360, 826); x.scale(s, s);
    card(x, -320, -86, 640, 172, 34, D.win ? UI.greenBg : UI.redBg, col, 4);
    t2(x, D.win ? '¡GANAS!' : 'PIERDES', -284, 26, 72, col, 800);
    t2(x, (D.win ? '+' : '−') + Math.abs(D.me2 - D.me), 290, 38, 116, col, 800, 'right');
    x.restore();
    x.save(); x.globalAlpha = cl(kr * 2.5);
    t2(x, 'Tu ELO', 84, 986, 32, UI.dim, 700); t2(x, `${fmt(D.me)} → ${fmt(myNow)}`, 636, 986, 44, kc > 0.02 ? col : UI.text, 800, 'right');
    x.restore();
  }
}
// el ranking: tu provincia (eres el 7.º) y el nacional (el 312.º), con RETAR en cada fila; nombres tapados (barra gris)
const PROV = [[1, 1684], [2, 1611], [3, 1570], [4, 1498], [5, 1430], [6, 1377], [7, PF], [8, 1199], [9, 1145]];
const NATN = { 308: 1251, 309: 1248, 310: 1244, 311: 1240, 312: PF, 313: 1233, 314: 1229, 315: 1226, 316: 1221 };
const natScore = i => NATN[i] || Math.round(1251 + (1909 - 1251) * (1 - Math.pow((i - 1) / 307, 0.35)));
const MEPOS = { prov: 7, nat: 312 }, RETAR_POS = 311;
function rankRow(x, Y, pos, sc, me, t, retar) {
  card(x, 40, Y, 640, 84, 22, me ? '#2a1a10' : UI.card, me ? UI.or : UI.line, me ? 3 : 2);
  t2(x, `#${pos}`, 60, Y + 53, pos > 99 ? 26 : 30, me ? UI.or : UI.dim, 800);
  avatar(x, 166, Y + 42, 27, me ? UI.or : null);
  if (me) t2(x, 'TÚ', 208, Y + 54, 34, UI.text, 800);
  else { rr2(x, 208, Y + 34, 96 + 70 * rnd(pos * 1.3), 16, 8); x.fillStyle = '#38393f'; x.fill(); }
  t2(x, fmt(sc), me ? 652 : 526, Y + 54, 34, me ? UI.or : UI.text, 800, 'right');
  if (me) return;
  const done = retar && t >= PT.retar + 0.08;
  rr2(x, 544, Y + 17, 120, 50, 25);
  if (done) { x.fillStyle = '#1FA35A'; x.fill(); checkMark(x, 566, Y + 42, 18, '#FFFFFF', 4); t2(x, 'RETADO', 614, Y + 51, 22, '#FFFFFF', 800, 'center'); }
  else { x.fillStyle = retar && t >= PT.retar - 0.05 ? '#ff9450' : UI.orBg; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.or; x.stroke(); t2(x, 'RETAR', 604, Y + 51, 24, UI.or, 800, 'center'); }
}
function screenRanking(x, t) {
  const kn = pr(t, PT.natTap + 0.02, 0.14), nat = kn >= 0.5;
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Ranking ELO', nat ? 'Nacional · toda España' : 'Tu provincia');
  card(x, 40, 292, 640, 76, 38);
  rr2(x, mx(46, 364, e3(kn)), 298, 310, 64, 32); x.fillStyle = UI.or; x.fill();
  t2(x, 'Tu provincia', 201, 341, 30, nat ? UI.dim : '#FFFFFF', 800, 'center'); t2(x, 'Nacional', 519, 341, 30, nat ? '#FFFFFF' : UI.dim, 800, 'center');
  x.save(); x.beginPath(); x.rect(0, 384, 720, 776); x.clip();       // 8 filas: el resto queda debajo del rótulo de abajo
  if (!nat) PROV.forEach(([p, s], i) => rankRow(x, 392 + i * 96, p, s, p === MEPOS.prov, t, false));
  else {
    const s = 307 * e3(pr(t, PT.natTap + 0.12, 0.75)), i0 = Math.floor(s);   // la lista baja hasta tu puesto
    for (let i = i0; i < i0 + 10; i++) rankRow(x, 392 + (i - s) * 96, i + 1, natScore(i + 1), i + 1 === MEPOS.nat, t, i + 1 === RETAR_POS);
  }
  x.restore();
  // tu fila se ilumina al decir «tu provincia» y al llegar al nacional
  for (const [t0, pos] of [[T.provincia6 - 0.05, MEPOS.prov], [PT.natTap + 0.9, MEPOS.nat]]) {
    const k = pr(t, t0, 0.6); if (k <= 0 || k >= 1 || (pos === MEPOS.nat) !== nat) continue;
    const Y = 392 + (pos === MEPOS.nat ? 4 : 6) * 96;
    rr2(x, 40 - 10 * k, Y - 10 * k, 640 + 20 * k, 84 + 20 * k, 22 + 10 * k); x.lineWidth = 6; x.strokeStyle = `rgba(240,122,46,${(0.8 * (1 - k)).toFixed(3)})`; x.stroke();
  }
}
let TAPS = [];
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), PHS = new THREE.Sphere(V(PHONE.x, DY + 0.005, PHONE.z), 0.09);
function drawPhone(t) {
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  if (!_fr.intersectsSphere(PHS)) return;                            // no se ve: no se redibuja (ahorra tiempo)
  const scr = [[-1e9, x => screenHome(x, t)], [PT.duel1, x => screenDuel(x, t, DUELS[0])], [PT.duel2, x => screenDuel(x, t, DUELS[1])], [PT.rank, x => screenRanking(x, t)]];
  let i = 0; for (let j = 0; j < scr.length; j++) if (t >= scr[j][0]) i = j;
  const x = PHC.getContext('2d'); x.setTransform(PHC.width / 720, 0, 0, PHC.width / 720, 0, 0);
  const ks = i > 0 ? e3(pr(t, scr[i][0], 0.3)) : 1;
  if (ks < 1) {                                                      // la pantalla nueva entra desde la derecha
    x.save(); x.translate(-200 * ks, 0); scr[i - 1][1](x); x.restore();
    x.save(); x.translate(720 * (1 - ks), 0); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 40; x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480); x.shadowBlur = 0; scr[i][1](x); x.restore();
  } else scr[i][1](x);
  for (const [t0, X, Y] of TAPS) {                                  // el toque del dedo (como en una grabación de pantalla)
    const k = pr(t, t0 - 0.06, 0.4); if (k <= 0 || k >= 1) continue;
    x.beginPath(); x.arc(X, Y, 34 + 40 * k, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.42 * (1 - k)).toFixed(3)})`; x.fill();
    x.beginPath(); x.arc(X, Y, 30, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.55 * (1 - sm(0.3, 1, k))).toFixed(3)})`; x.fill();
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  PHT.needsUpdate = true;
}

// ------------------------------------------------------------------ cámara: va de cosa en cosa (sin cortes) y nunca se para
function shot(t0, fn, tag, move = 0.75) { SH.push({ t0, fn, tag, move }); }   // move: lo que tarda en llegar desde el plano anterior
const lerpV = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
const drift = (a, b, t0, t1) => t => lerpV(a, b, (t - t0) / (t1 - t0));   // a velocidad constante (sin pararse nunca)
// el marcador de frente y un poco desde arriba (dist: distancia horizontal a la cara; h: altura sobre la mesa)
const dispV = (dx, dist, h, fov = 38, ty = 0.107) => [DISP.x + dx, DY + h, DFZ + dist, DISP.x + dx * 0.35, DY + ty, DFZ - 0.01, fov];
// el mapa en 3/4 desde el sur (centro cx, cz)
const mapV = (cx, cz, dist, h, dx = 0, fov = 40) => [cx + dx, DY + h, cz + dist, cx, DY + 0.005, cz - 0.01, fov];
// el móvil desde arriba con el borde de arriba del móvil en la fila yTop del vídeo (la cabecera, debajo de los subtítulos)
const phoneV = (h, yTop = 462, dx = 0, dz = 0.022, fov = 40) => {
  const f = 960 / Math.tan(fov * Math.PI / 360), hh = h - 0.0088, zc = PHONE.z - PHL / 2 + (960 - yTop) * hh / f;
  return [PHONE.x + dx, DY + h, zc + dz, PHONE.x + dx, DY + 0.0088, zc, fov];   // misma x: la cámara no se ladea
};
const podV = (dx, dist, h, fov = 38) => [POD.x + dx, DY + h, POD.z + dist, POD.x + dx * 0.3, DY + 0.035, POD.z, fov];
function setupShots() {
  SH = [];
  // 1 · gancho: el marcador «? ? ? ?» con el norte del mapa delante; se acerca despacio
  { const A = dispV(-0.01, 0.45, 0.16, 38, 0.09), B = dispV(0.0, 0.80, 0.40, 38, 0.06), C = dispV(0.04, 0.74, 0.37, 38, 0.06), t1 = T.nivel - 0.35;
    shot(0, t => A.map((a, i) => a + (B[i] - a) * eO(pr(t, 0, 1.35)) + (C[i] - B[i]) * pr(t, 0, t1)), 'gancho'); }
  // 2 · «tu nivel»: tu chincheta; «frente a toda España»: se aleja hasta ver el mapa entero (la onda recorre las chinchetas)
  shot(T.nivel - 0.35, drift(mapV(MEW.x, MEW.z, 0.30, 0.40, 0.03), mapV(MEW.x, MEW.z, 0.27, 0.37, -0.01), T.nivel - 0.35, T.toda - 0.3), 'tu', 0.8);
  shot(T.toda - 0.3, drift(mapV(MAPC.x, MAPC.z, 0.76, 1.24, 0.02), mapV(MAPC.x, MAPC.z, 0.72, 1.29, -0.02), T.toda - 0.3, T.ranking - 0.45), 'mapa', 1.0);
  // 3 · «Se llama ranking ELO»: el marcador de cerca
  shot(T.ranking - 0.45, drift(dispV(-0.04, 0.80, 0.36), dispV(0.03, 0.74, 0.33), T.ranking - 0.45, T.bomberados2 - 0.4), 'marcador', 0.8);
  // 4 · el móvil: Ranking ELO → Jugar → la partida (se acerca un poco al empezar la partida; la cabecera siempre por debajo de 440)
  const foc = [[T.bomberados2 - 0.4, 0.336, 0], [PT.duel1, 0.323, 1], [PT.res1 - 0.1, 0.316, 2]];
  shot(T.bomberados2 - 0.4, t => {
    let i = 0; for (let j = 0; j < foc.length; j++) if (t >= foc[j][0]) i = j;
    const a = foc[i], prev = foc[Math.max(0, i - 1)], k = e3(pr(t, a[0], 0.5)), hh = mx(prev[1], a[1], k) - 0.0008 * (t - foc[0][0]);
    return phoneV(hh, 462, 0.006 * Math.sin(t * 0.8), 0.022 + 0.004 * Math.cos(t * 0.7));   // flota despacio (nunca quieta)
  }, 'movil', 0.8);
  // 5 · ganas: el marcador gira a 1.226
  shot(T.sumas - 0.4, drift(dispV(0.05, 0.74, 0.34), dispV(0.01, 0.71, 0.32), T.sumas - 0.4, T.pierdes - 0.3), 'marcador2', 0.75);
  // 6 · pierdes: la otra partida en el móvil
  shot(T.pierdes - 0.3, drift(phoneV(0.323, 462, 0.004), phoneV(0.316, 462, -0.004), T.pierdes - 0.3, T.perderlos - 0.15), 'movil2', 0.7);
  // 7 · −23 y «cada partida cuenta»: el marcador gira partida a partida (la cámara lo rodea despacio)
  shot(T.perderlos - 0.15, drift(dispV(-0.06, 0.76, 0.34), dispV(0.06, 0.80, 0.37), T.perderlos - 0.15, T.mira - 0.4), 'marcador3', 0.75);
  // 8 · el ranking en el móvil
  shot(T.mira - 0.4, drift(phoneV(0.349, 462, 0.004), phoneV(0.343, 462, -0.004), T.mira - 0.4, T.ya - 0.35), 'ranking', 0.8);
  // 9 · «ya no estudias solo»: los hilos sobre el mapa
  shot(T.ya - 0.35, drift(mapV(MEW.x, MEW.z, 0.66, 0.99, 0.03), mapV(MEW.x, MEW.z, 0.62, 0.95, -0.02), T.ya - 0.35, T.seras - 0.3), 'solo', 0.9);
  // 10 · el podio de tu provincia
  shot(T.seras - 0.3, drift(podV(-0.04, 0.64, 0.19), podV(0.03, 0.60, 0.175), T.seras - 0.3, T.marca - 0.25), 'podio', 0.9);
  // 11 · cierre (placa + «Pruébala gratis 5 días»): la mesa entera desde arriba, subiendo despacio hasta el último fotograma
  shot(T.marca - 0.25, drift([0.04, DY + 1.25, 0.42, 0.04, DY, -0.02, 42], [0.015, DY + 1.42, 0.48, 0.015, DY, -0.02, 42], T.marca - 0.25, T.end), 'cierre', 0.95);
}
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const _m = new THREE.Matrix4();
function pose(v) { const p = V(v[0], v[1], v[2]), tg = V(v[3], v[4], v[5]); _m.lookAt(p, tg, V(0, 1, 0)); return { p, q: new THREE.Quaternion().setFromRotationMatrix(_m), fov: v[6] }; }
function camVecAt(i, t) {                                            // el plano i, viniendo (si aún no ha llegado) de donde estaba la cámara
  const s = SH[i], v = s.fn(t);
  if (i === 0) return v;
  const u = e3(pr(t, s.t0, s.move));
  return u < 1 ? lerpV(camVecAt(i - 1, t), v, u) : v;
}
function camVec(t) { return camVecAt(SH.indexOf(curShot(t)), t); }
function camAt(t) { return pose(camVec(t)); }

// ------------------------------------------------------------------ cada fotograma
function update(t) {
  const P = camAt(t);
  cam.position.copy(P.p); cam.quaternion.copy(P.q); cam.fov = P.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  for (const M of MODS) updModule(M, t);
  DOT.visible = t >= T.dotOn;
  for (const th of THREADS) { const k = e3(pr(t, th.t0, 0.35)); th.mesh.visible = k > 0; th.mesh.geometry.setDrawRange(0, Math.ceil(k * 24) * 5 * 6); }
  drawPhone(t);
}

// ------------------------------------------------------------------ capa 2D: rótulos (3–5 palabras), etiquetas, anillos, comentario
const GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#2FD27A', WHITE2 = '#F4F6F8', OR = '#FF7A1A';
const TY = 1478;                                                     // el rótulo de abajo (como en callejeros)
const _v = new THREE.Vector3();
function scr(p) { _v.copy(p).project(cam); return { x: (_v.x * 0.5 + 0.5) * W2, y: (-_v.y * 0.5 + 0.5) * H2, ok: _v.z > -1 && _v.z < 1 }; }
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
// rótulo de abajo: palabras en Bebas, la clave en color y subrayada
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd > 940) { px = Math.floor(px * 940 / Wd); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd / 2 - 40, -px * 0.9, Wd + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.86)'; g.fill();
  let X = -Wd / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, X, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(X, px * 0.33, ws[i], 9); } X += ws[i] + sp; });
  g.restore();
}
// etiqueta sobre un punto de la escena (siempre entre los subtítulos y el rótulo de abajo), con su piquito hacia el punto
function tagAt(p3, dy, text, col, a, px = 56, icon = null) {
  if (a <= 0.005) return;
  const p = scr(p3); if (!p.ok) return;
  const X = cl(p.x, 190, W2 - 190), Y = cl(p.y + dy, 480, 1340);
  g.save(); g.globalAlpha *= cl(a); g.font = `400 ${px}px Bebas`;
  const tw = g.measureText(text).width, iw = icon ? px * 0.8 : 0, w = tw + iw + 60, hh = px * 1.4, s = mx(0.8, 1, bk(cl(a * 1.3)));
  g.translate(X, Y); g.scale(s, s);
  if (dy < 0 && Math.abs(p.y - Y) > hh * 0.7) { g.beginPath(); g.moveTo(-14, hh / 2 - 2); g.lineTo(14, hh / 2 - 2); g.lineTo(0, hh / 2 + 18); g.closePath(); g.fillStyle = col; g.fill(); }
  rr(-w / 2, -hh / 2, w, hh, hh / 2); g.fillStyle = 'rgba(12,13,16,0.92)'; g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
  if (icon) { const c = -w / 2 + 30 + iw / 2 - 6, s2 = px * 0.3; g.beginPath(); if (icon === 'up') { g.moveTo(c, -s2); g.lineTo(c + s2, s2 * 0.7); g.lineTo(c - s2, s2 * 0.7); } else { g.moveTo(c, s2); g.lineTo(c + s2, -s2 * 0.7); g.lineTo(c - s2, -s2 * 0.7); } g.closePath(); g.fillStyle = col; g.fill(); }
  txt(text, iw / 2, px * 0.36, px, WHITE2, 400, 'center', 'Bebas');
  g.restore();
}
function ring(p3, t, t0, dur, r0, r1, col, lw = 6) {                // anillo que se abre desde un punto
  const k = pr(t, t0, dur); if (k <= 0 || k >= 1) return;
  const p = scr(p3); if (!p.ok || p.x < -60 || p.x > W2 + 60 || p.y < 380 || p.y > H2 + 60) return;
  g.save(); g.globalAlpha = (1 - k) * 0.95; g.strokeStyle = col; g.lineWidth = lw * (1 - 0.6 * k);
  g.beginPath(); g.arc(p.x, p.y, mx(r0, r1, eO(k)), 0, 7); g.stroke(); g.restore();
}
function comentario(t) {                                             // «Comenta la tuya»: la caja de comentarios se escribe sola
  const a = sm(T.comenta - 0.2, T.comenta + 0.1, t) * (1 - sm(T.marca - 0.35, T.marca - 0.1, t)); if (a <= 0.005) return;
  const y = 1268 + 30 * (1 - a);
  g.save(); g.globalAlpha = a;
  rr(110, y - 58, 860, 116, 58); g.fillStyle = 'rgba(250,250,252,0.97)'; g.fill();
  g.beginPath(); g.arc(174, y, 36, 0, 7); g.fillStyle = '#d9dbe0'; g.fill();
  g.fillStyle = '#a7abb4'; g.beginPath(); g.arc(174, y - 10, 13, 0, 7); g.fill(); g.beginPath(); g.ellipse(174, y + 20, 22, 14, 0, Math.PI, 0); g.fill();
  const s = 'Mi provincia es…', n = Math.round(s.length * pr(t, T.comenta + 0.15, 0.55));
  if (n === 0) txt('Añade un comentario…', 234, y + 14, 40, '#8b8f98', 600);
  else {
    txt(s.slice(0, n), 234, y + 16, 48, '#14161a', 800);
    g.font = '800 48px Inter'; const cw = g.measureText(s.slice(0, n)).width;
    if (Math.floor(t * 2.4) % 2 === 0) { g.fillStyle = OR; g.fillRect(240 + cw, y - 22, 4, 48); }
  }
  const ks = pr(t, T.comenta + 0.75, 0.15);                         // se envía
  g.beginPath(); g.arc(908, y, 36, 0, 7); g.fillStyle = ks > 0 ? OR : '#c9ccd3'; g.fill();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(892, y - 18); g.lineTo(928, y); g.lineTo(892, y + 18); g.lineTo(898, y); g.closePath(); g.fill();
  g.restore();
}
function captions(t) {
  const C = [
    [['SI', 'OPOSITAS', 'A', 'BOMBERO…'], ['BOMBERO…'], -1, T.hay - 0.1, OR],
    [['TU', 'NIVEL', 'EN', 'TODA', 'ESPAÑA'], ['TODA', 'ESPAÑA'], T.hay - 0.1, T.ranking - 0.12, GOLD2],
    [['RANKING', 'ELO'], ['ELO'], T.ranking - 0.12, T.cada3 - 0.12, OR],
    [['TU', 'NÚMERO', 'SE', 'MUEVE'], ['SE', 'MUEVE'], T.cada3 - 0.12, T.ganas - 0.12, GOLD2],
    [['GANAS', 'A', 'UNO', 'MEJOR:', '+26'], ['+26'], T.ganas - 0.12, T.pierdes - 0.12, GREEN2],
    [['PIERDES:', '−23'], ['−23'], T.pierdes - 0.12, T.asi - 0.12, RED2],
    [['CADA', 'PARTIDA', 'CUENTA'], ['CUENTA'], T.asi - 0.12, T.mira - 0.12, OR],
    [['PROVINCIA', '·', 'NACIONAL', '·', 'RETA'], ['RETA'], T.mira - 0.12, T.ya - 0.12, OR],
    [['NO', 'ESTUDIAS', 'SOLO'], ['SOLO'], T.ya - 0.12, T.seras - 0.12, GREEN2],
    [['¿SERÁS', 'EL', 'NÚMERO', '1?'], ['EL', 'NÚMERO', '1?'], T.seras - 0.12, T.comenta - 0.12, GOLD2],
    [['COMENTA', 'TU', 'PROVINCIA'], ['TU', 'PROVINCIA'], T.comenta - 0.12, T.marca - 0.25, OR],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col, 100);
}
const DTOP = () => V(DISP.x + 0.07, DY + FEET + HH + 0.012, DFZ);   // encima del marcador, a la derecha
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    // el mapa: tu chincheta y la onda de «toda España»
    tagAt(MEW, -64, 'TÚ', GOLD2, win(t, T.nivel + 0.15, T.ranking - 0.5), 60);
    if (t > T.toda - 0.1 && t < T.ranking) PINW.forEach((p, i) => ring(p, t, WAVE[i], 0.5, 6, 40, 'rgba(255,214,120,1)', 5));
    ring(MEW, t, T.nivel + 0.2, 0.6, 8, 70, GOLD2, 7);
    // el marcador: lo que suma o resta cada partida
    const D = DTOP();
    tagAt(D, -40, '+26', GREEN2, win(t, T.sumas + 0.05, T.pierdes - 0.32), 70, 'up');
    tagAt(D, -40, '−23', RED2, win(t, T.perderlos + 0.35, T.asi - 0.02), 70, 'down');
    tagAt(D, -40, '+16', GREEN2, win(t, T.asi + 0.05, T.partida - 0.08), 62, 'up');
    tagAt(D, -40, '−8', RED2, win(t, T.partida - 0.05, T.cuenta - 0.02), 62, 'down');
    tagAt(D, -40, '+25', GREEN2, win(t, T.cuenta + 0.02, T.mira - 0.42), 62, 'up');
    // «ya no estudias solo»: tu chincheta y cada hilo que llega a otra
    tagAt(MEW, -64, 'TÚ', GOLD2, win(t, T.ya - 0.05, T.seras - 0.35), 56);
    for (const th of THREADS) ring(PINW[th.i], t, th.t0 + 0.33, 0.45, 6, 34, 'rgba(255,214,120,1)', 5);
    // el podio
    tagAt(V(POD.x, DY + 0.118, POD.z), -40, 'TU PROVINCIA', GOLD2, win(t, T.seras + 0.35, T.marca - 0.3), 54);
    ring(V(POD.x, DY + 0.074 + 0.018, POD.z + 0.004), t, T.uno - 0.08, 0.6, 40, 150, OR, 8);
    comentario(t);
    captions(t);
    // la placa: una banda oscura suave detrás de la placa, el lema y el botón (para que se lean sobre el mapa)
    const ca = sm(T.marca - 0.1, T.marca + 0.3, t);
    if (ca > 0) {
      const gb = g.createLinearGradient(0, 640, 0, 1560);
      gb.addColorStop(0, 'rgba(6,7,9,0)'); gb.addColorStop(0.22, 'rgba(6,7,9,0.5)'); gb.addColorStop(0.82, 'rgba(6,7,9,0.5)'); gb.addColorStop(1, 'rgba(6,7,9,0)');
      g.save(); g.globalAlpha = ca; g.fillStyle = gb; g.fillRect(0, 640, W2, 920); g.restore();
    }
    closing(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma
window.renderAt = async t => {
  update(t);
  renderer.setRenderTarget(rtMS); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam);
  finMat.uniforms.tSrc.value = rtMS.texture; finMat.uniforms.uTime.value = t;
  finMat.uniforms.uDim.value = (curShot(t).tag === 'cierre' ? mx(1, 0.45, sm(T.marca - 0.2, T.marca + 0.25, t)) : 1) * (1 - sm(T.end - 0.3, T.end, t));
  renderer.setRenderTarget(null); renderer.render(finScene, quadCam);
  await overlay(t);
};
window.__camv = t => camVec(t).map(v => +v.toFixed(5));
window.__T = () => ({ ...T, PT, flips: MODS.map(M => M.ev.map(e => [+e.t.toFixed(4), e.a, e.b])), threads: THREADS.map(th => [th.i, +th.t0.toFixed(3)]) });
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? (Q.portada && Q.portada.t) ?? 1.6); };
window.DBG = { scene, cam, THREE, update, scr, get T() { return T; }, PHONE, POD, DISP, MAPG, mapWorld, camVec, shotTag: t => curShot(t).tag, get PINW() { return PINW; }, get MEW() { return MEW; } };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    await buildWorld();
    setupTimes();
    TAPS = [[PT.tapJugar, 360, 782], [PT.natTap, 519, 330], [PT.retar, 604, 392 + 3 * 96 + 42]];
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'elo_real: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
