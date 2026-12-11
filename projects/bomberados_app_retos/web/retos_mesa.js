// «DÍA 7/7 · Retos diarios» (anuncio de Adrián Luna, fila «DOMINGO 6»; guion del 10 dic, ≤ 35 s). El escritorio de estudio de
// las flashcards v2, que Javi aprobó («la cámara sigue lo que pasa, nada borroso, nada fuera de lo normal»): normal, de día,
// visto desde arriba y nítido (sin desenfoque, sin estelas, sin brillos), y la cámara siempre en movimiento suave.
// Golpes (todo colgado de CUE: al llegar la voz solo cambian los tiempos):
//  1. gancho: UN SOLO DÍA DE 10 HORAS a cámara rápida (el reloj de mesa corre de 8:00 a 18:00, los folios caen y se apilan,
//     aparecen tazas y bolas de papel, las sombras giran con el sol) y el contador «N H».
//  2. «La constancia… Adrián… la disciplina»: amanece otro día y el calendario de mesa pasa días: cada hoja, «HECHO ✓».
//  3. el móvil: RETOS DIARIOS (recreado con el estilo de la app) → el reto de hoy: 10 preguntas → ¡RETO COMPLETADO!
//  4. «cada día, un reto pequeño…»: la semana entera hecha y «mañana, otro reto».
//  5. «90 días…»: el calendario vuela hasta el 90 y el regalo de la mesa se abre: 1 MES DE BOMBERADOS PRO GRATIS.
//  6. «no gana quien más estudia un día… sino quien no se rinde»: la pila del día de 10 horas (✕) → el 90 y el regalo (✓).
//  7. «¿Aceptas el reto…? Comenta: ACEPTO»: el botón ACEPTO EL RETO en el móvil y la caja de comentarios con «ACEPTO».
//  8. placa BOMBERADOS (closing() de scene.js) con el lema (video.json).
// Los sonidos (sfx_track.py) repiten estas mismas cuentas: si se cambia un tiempo aquí, cambiarlo también allí.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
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
const world = new THREE.Group(); scene.add(world);
function put(geo, mat, x, y, z, parent = world) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const std = (c, r = 0.6, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });

// ------------------------------------------------------------------ el escritorio (como el de las flashcards) y lo que hay encima
const DY = 0.75;                                                     // altura de la mesa
// izquierda: el día de 10 horas (reloj, pila de folios, tazas, bolas de papel). Huecos comprobados: nada se toca.
const CLK = V(-0.40, DY, -0.30), CLR = 0.058, CLA = 0.95, CLB = 0.012;   // reloj: sitio, radio de la esfera, inclinación, peana
const CLY = DY + CLB + 0.0612;                                           // centro de la esfera (el aro apoya en la peana)
const PILE = V(-0.38, DY, 0.04), SW = 0.21, SL = 0.297, NSHEET = 30, SHT = 0.0028;   // cada «folio» es un taco de hojas: la pila llega a 8,4 cm
const MUGS = [[-0.535, -0.17, 2.0, Math.PI], [-0.25, -0.19, 5.0, 0], [-0.2, 0.08, 8.0, 0]];   // [x, z, hora, giro (asa hacia fuera de la pila)]
const BALLS = [[-0.56, 0.0, 4.2], [-0.575, 0.11, 6.6], [-0.19, 0.22, 9.1]];
// derecha: el calendario de los retos, el regalo y el móvil
const CAL = V(0.28, DY, -0.25);
const GIFT = V(0.47, DY, -0.16), GB = 0.13, GH = 0.085, GROT = -0.18;
const LID0 = V(GIFT.x, DY + GH, GIFT.z), LID1 = V(0.55, DY, -0.34);     // la tapa salta hacia atrás y cae plana detrás de la caja
const PHONE = V(0.10, DY, 0.30), SCW = 0.069, SCH = 0.1418;
let CLOCK_H, CLOCK_M, SHEETS = [], MUGM = [], BALLM = [], SUN, SUNT;
let CALG, CALPOOL = [], CALUNDER, GIFTG, LID, PRIZE;
let PHC, PHT;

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
// un folio de apuntes a mano: renglones, títulos con fosforito (3 variantes)
function notesTex(seed) {
  return canvasTex(512, 724, (x, w, h) => {
    x.fillStyle = '#FCFAF4'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(70,120,190,0.22)'; x.lineWidth = 2; for (let y = 70; y < h; y += 26) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
    x.strokeStyle = 'rgba(214,64,64,0.35)'; x.beginPath(); x.moveTo(58, 0); x.lineTo(58, h); x.stroke();
    let y = 92;
    for (let i = 0; y < h - 30; i++) {
      const r = rnd(seed * 31 + i * 7.3), title = r < 0.16;
      if (title) { x.fillStyle = 'rgba(255,214,40,0.55)'; x.fillRect(66, y - 18, 140 + 160 * rnd(i + seed), 22); }
      x.strokeStyle = title ? '#1a2a52' : 'rgba(30,40,70,0.8)'; x.lineWidth = title ? 4 : 2.4; x.beginPath();
      let X = 70; const end = 120 + (w - 180) * (0.45 + 0.55 * rnd(seed * 13 + i * 3.7));
      x.moveTo(X, y);
      while (X < end) { const s = 6 + 10 * rnd(X * 0.37 + i + seed); x.lineTo(X + s * 0.5, y - 5 - 4 * rnd(X + i)); x.lineTo(X + s, y + 1); X += s + (rnd(X * 1.3 + i) < 0.18 ? 12 : 0); x.moveTo(X, y); }
      x.stroke(); y += title ? 52 : 26;
    }
  });
}
function clockTex() {
  return canvasTex(512, 512, (x) => {
    x.fillStyle = '#FBFAF6'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
    x.fillStyle = '#16181d';
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0, r0 = big ? 200 : 218;
      x.save(); x.translate(256, 256); x.rotate(i / 60 * Math.PI * 2); x.fillRect(big ? -5 : -2, -236, big ? 10 : 4, 236 - r0); x.restore();
    }
    x.font = '800 64px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; x.fillText(String(k), 256 + 160 * Math.sin(a), 256 - 160 * Math.cos(a) + 3); }
  });
}
// hoja del calendario de los retos: «RETOS DIARIOS», el número del día, «DE 90» y «HECHO ✓» (en el 90, «¡90 DE 90!» dorado)
function drawPage(x, w, h, d) {
  x.fillStyle = '#FDFBF6'; x.fillRect(0, 0, w, h); x.fillStyle = '#D72D30'; x.fillRect(0, 0, w, h * 0.2);
  x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = `400 ${Math.round(h * 0.15)}px Bebas`; x.fillText('RETOS DIARIOS', w / 2, h * 0.165);
  x.fillStyle = '#16181d'; x.font = `900 ${Math.round(h * (d >= 10 ? 0.4 : 0.44))}px Inter`; x.fillText(String(d), w / 2, h * 0.63);
  x.font = `700 ${Math.round(h * 0.075)}px Inter`; x.fillStyle = '#4b505c'; x.fillText('DE 90', w / 2, h * 0.75);
  const fin = d >= 90;
  rr2(x, w * 0.2, h * 0.8, w * 0.6, h * 0.15, h * 0.075); x.fillStyle = fin ? '#E8A21E' : '#1FA35A'; x.fill();
  x.fillStyle = '#FFFFFF'; x.font = `400 ${Math.round(h * 0.12)}px Bebas`; x.fillText(fin ? '¡90 DE 90!' : 'HECHO ✓', w / 2, h * 0.92);
}
function prizeTex() {
  return canvasTex(1000, 640, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#FFD65C'); gr.addColorStop(1, '#E88C1E');
    rr2(x, 6, 6, w - 12, h - 12, 54); x.fillStyle = gr; x.fill(); x.lineWidth = 10; x.strokeStyle = 'rgba(255,248,214,0.85)'; x.stroke();
    x.textAlign = 'center'; x.fillStyle = '#160F05';
    x.font = '400 250px Bebas'; x.fillText('1 MES', w / 2, 270);
    x.font = '400 120px Bebas'; x.fillText('BOMBERADOS PRO', w / 2, 420);
    rr2(x, w / 2 - 190, 462, 380, 120, 60); x.fillStyle = '#160F05'; x.fill();
    x.fillStyle = '#FFD65C'; x.font = '400 104px Bebas'; x.fillText('GRATIS', w / 2, 556);
  });
}
function tissueTex() {                                               // papel de seda arrugado (el relleno del regalo)
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#f4efe6'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      x.strokeStyle = rnd(i) > 0.5 ? 'rgba(160,140,120,0.25)' : 'rgba(255,255,255,0.7)'; x.lineWidth = 1 + 2 * rnd(i * 3);
      x.beginPath(); let X = rnd(i * 5) * w, Y = rnd(i * 7) * h; x.moveTo(X, Y);
      for (let k = 0; k < 4; k++) { X += (rnd(i * 11 + k) - 0.5) * 80; Y += (rnd(i * 13 + k) - 0.5) * 80; x.lineTo(X, Y); } x.stroke();
    }
  });
}

async function buildWorld() {
  try { const f5 = new FontFace('Inter', `url(${F}Inter-Medium.otf)`, { weight: '500' }); await f5.load(); document.fonts.add(f5); } catch (e) { }
  world.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7a68, 0.85));
  SUN = new THREE.DirectionalLight(0xfff1dc, 1.7); SUNT = SUN.target; SUN.castShadow = true;
  SUN.shadow.mapSize.set(2048, 2048); Object.assign(SUN.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.3, far: 6 });
  SUN.shadow.bias = -0.0002; SUN.shadow.normalBias = 0.004; SUN.shadow.radius = 3; world.add(SUN, SUNT);
  // la mesa de madera y la pared
  put(new THREE.BoxGeometry(1.6, 0.04, 1.0), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55 }), 0.05, DY - 0.02, 0.05);
  put(new THREE.PlaneGeometry(6, 3), std(0xece6db, 0.95), 0, DY + 1.0, -0.45);

  // ---- el reloj de mesa: peana, esfera inclinada hacia arriba (se lee desde la cámara), aro rojo, campanas, agujas y una pata detrás
  const red = std(0xc4232b, 0.35, 0.3), metal = std(0x9aa0a8, 0.3, 0.9);
  put(new RoundedBoxGeometry(0.11, CLB, 0.06, 2, 0.004), std(0x2a2c31, 0.45), CLK.x, DY + CLB / 2, CLK.z + 0.04);
  const face = new THREE.Group(); face.position.set(CLK.x, CLY, CLK.z); face.rotation.x = -CLA; world.add(face);   // la esfera mira hacia +z y arriba
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(CLR + 0.008, CLR + 0.008, 0.032, 48), red); rim.rotation.x = Math.PI / 2; rim.position.z = -0.012; rim.castShadow = rim.receiveShadow = true; face.add(rim);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(CLR, 64), new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.6 })); dial.position.z = 0.0045; face.add(dial);
  const handM = std(0x111216, 0.4);
  CLOCK_H = new THREE.Group(); CLOCK_H.position.z = 0.0065; face.add(CLOCK_H);
  const hh = new THREE.Mesh(new THREE.BoxGeometry(0.0055, CLR * 0.55, 0.0016), handM); hh.position.y = CLR * 0.22; CLOCK_H.add(hh);
  CLOCK_M = new THREE.Group(); CLOCK_M.position.z = 0.0085; face.add(CLOCK_M);
  const mh = new THREE.Mesh(new THREE.BoxGeometry(0.0035, CLR * 0.82, 0.0014), handM); mh.position.y = CLR * 0.36; CLOCK_M.add(mh);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.006, 16), red); pin.rotation.x = Math.PI / 2; pin.position.z = 0.009; face.add(pin);
  const bellM = std(0xc4232b, 0.3, 0.4);                             // las dos campanas de arriba (despertador clásico)
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bellM); b.position.set(s * 0.043, 0.06, -0.012); b.rotation.z = -s * 0.6; b.castShadow = true; face.add(b); }
  const sb = V(CLK.x, CLY - 0.0228, CLK.z - 0.016), se = V(CLK.x, DY, CLK.z - 0.072);   // pata de atrás: del aro a la mesa
  const strut = put(new THREE.BoxGeometry(0.008, sb.distanceTo(se), 0.004), metal, (sb.x + se.x) / 2, (sb.y + se.y) / 2, (sb.z + se.z) / 2);
  strut.rotation.x = Math.atan2(sb.z - se.z, sb.y - se.y);
  // ---- los folios (caen y se apilan a cámara rápida)
  const nt = [notesTex(1), notesTex(2), notesTex(3)], sides = [std(0xf2efe6, 0.9), std(0xe8e2d4, 0.9)];
  for (let i = 0; i < NSHEET; i++) {
    const side = sides[i % 2];
    const m = new THREE.Mesh(new THREE.BoxGeometry(SW, SHT * 0.9, SL), [side, side, new THREE.MeshStandardMaterial({ map: nt[i % 3], roughness: 0.85 }), side, side, side]);
    m.userData.p = V(PILE.x + (rnd(i * 3.3) - 0.5) * 0.014, DY + SHT * (i + 0.5), PILE.z + (rnd(i * 5.1) - 0.5) * 0.014);
    m.userData.ry = (rnd(i * 7.7) - 0.5) * 0.12; m.position.copy(m.userData.p); m.rotation.y = m.userData.ry;
    m.castShadow = m.receiveShadow = true; m.visible = false; world.add(m); SHEETS.push(m);
  }
  // ---- tazas de café (el asa hacia fuera de la pila) y bolas de papel
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xf3f3ef, roughness: 0.3, side: THREE.DoubleSide });
  for (const [x, z, , ry] of MUGS) {
    const mug = new THREE.Group(); mug.position.set(x, DY, z); mug.rotation.y = ry; mug.visible = false; world.add(mug);
    put(new THREE.CylinderGeometry(0.041, 0.037, 0.095, 40, 1, true), mugMat, 0, 0.0475, 0, mug);
    put(new THREE.CircleGeometry(0.038, 40), std(0x3b2414, 0.15), 0, 0.072, 0, mug).rotation.x = -Math.PI / 2;
    put(new THREE.CircleGeometry(0.037, 40), std(0xf3f3ef, 0.3), 0, 0.001, 0, mug).rotation.x = -Math.PI / 2;
    const hdl = put(new THREE.TorusGeometry(0.024, 0.006, 12, 28, Math.PI), std(0xf3f3ef, 0.3), 0.04, 0.05, 0, mug); hdl.rotation.z = -Math.PI / 2;
    MUGM.push(mug);
  }
  const paper = std(0xf4f1e8, 0.85);
  BALLS.forEach(([x, z], i) => {
    const gg = new THREE.IcosahedronGeometry(0.022, 2), p = gg.attributes.position;
    for (let k = 0; k < p.count; k++) { const v = V(p.getX(k), p.getY(k), p.getZ(k)), f = 0.72 + 0.5 * rnd(k * 1.7 + i * 11); v.multiplyScalar(f); p.setXYZ(k, v.x, v.y, v.z); }
    gg.computeVertexNormals();
    const b = put(gg, paper, x, DY + 0.0275, z); b.userData.y0 = DY + 0.0275; b.visible = false; BALLM.push(b);   // 0.0275 = radio máximo: nunca entra en la mesa al girar
  });

  // ---- el calendario de los retos (caballete): una hoja debajo y hojas que se pasan por encima de la anilla
  const AL = 0.32, BL = 0.14, HI = BL * Math.cos(AL);
  CALG = new THREE.Group(); CALG.position.set(CAL.x, DY + HI, CAL.z); world.add(CALG);
  const board = s => { const gg = new THREE.Group(); gg.rotation.x = s * AL; CALG.add(gg); const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, BL, 0.004), std(0x26292f, 0.5)); m.position.y = -BL / 2; m.castShadow = m.receiveShadow = true; gg.add(m); return gg; };
  const front = board(-1); board(1);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 16), metal); ring.rotation.z = Math.PI / 2; CALG.add(ring);
  const pgGeo = new THREE.PlaneGeometry(0.13, 0.127);
  const [uc, ut] = mkCanvas(512, 500); CALUNDER = { c: uc, t: ut, d: -1 };
  const under = new THREE.Mesh(pgGeo, new THREE.MeshStandardMaterial({ map: ut, roughness: 0.8 })); under.position.set(0, -0.0675, 0.0032); front.add(under);
  for (let i = 0; i < 16; i++) {                                    // hojas que se pasan (varias a la vez cuando va deprisa)
    const fl = new THREE.Group(); CALG.add(fl);
    const [c, t] = mkCanvas(256, 250);
    const top = new THREE.Mesh(pgGeo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); top.position.set(0, -0.0675, 0.0042 + i * 0.00002); fl.add(top);
    const back = new THREE.Mesh(pgGeo, std(0xf4f1ea, 0.85)); back.position.set(0, -0.0675, 0.0038 + i * 0.00002); back.rotation.y = Math.PI; fl.add(back);
    fl.visible = false; CALPOOL.push({ g: fl, c, t, d: -1, al: AL });
  }
  // ---- el regalo: caja abierta por arriba con papel de seda y lazo; la tapa (aparte) salta; la tarjeta sale del papel
  GIFTG = new THREE.Group(); GIFTG.position.copy(GIFT); GIFTG.rotation.y = GROT; world.add(GIFTG);
  const boxM = new THREE.MeshStandardMaterial({ color: 0xe0531c, roughness: 0.55, side: THREE.DoubleSide }), ribM = new THREE.MeshStandardMaterial({ color: 0xf6c84a, roughness: 0.35, metalness: 0.45 });
  const wall = (w, h, d, x, y, z) => put(new THREE.BoxGeometry(w, h, d), boxM, x, y, z, GIFTG);
  const tw = 0.004;
  wall(GB, GH, tw, 0, GH / 2, GB / 2 - tw / 2); wall(GB, GH, tw, 0, GH / 2, -GB / 2 + tw / 2);
  wall(tw, GH, GB - 2 * tw, GB / 2 - tw / 2, GH / 2, 0); wall(tw, GH, GB - 2 * tw, -GB / 2 + tw / 2, GH / 2, 0); wall(GB - 2 * tw, tw, GB - 2 * tw, 0, tw / 2, 0);
  for (const [w, d, x, z] of [[0.022, 0.0012, 0, GB / 2 + 0.0006], [0.022, 0.0012, 0, -GB / 2 - 0.0006], [0.0012, 0.022, GB / 2 + 0.0006, 0], [0.0012, 0.022, -GB / 2 - 0.0006, 0]])
    put(new THREE.BoxGeometry(w, GH, d), ribM, x, GH / 2, z, GIFTG);
  const tis = put(new THREE.PlaneGeometry(GB - 2 * tw - 0.001, GB - 2 * tw - 0.001), new THREE.MeshStandardMaterial({ map: tissueTex(), roughness: 0.9 }), 0, 0.07, 0, GIFTG); tis.rotation.x = -Math.PI / 2;
  LID = new THREE.Group(); LID.position.copy(LID0); LID.rotation.y = GROT; world.add(LID);
  put(new THREE.BoxGeometry(GB + 0.008, 0.022, GB + 0.008), std(0xe0531c, 0.55), 0, 0.011, 0, LID);
  put(new THREE.BoxGeometry(0.022, 0.0235, GB + 0.0095), ribM, 0, 0.011, 0, LID); put(new THREE.BoxGeometry(GB + 0.0095, 0.0235, 0.022), ribM, 0, 0.011, 0, LID);
  for (const s of [-1, 1]) { const lo = put(new THREE.TorusGeometry(0.016, 0.005, 10, 24), ribM, s * 0.014, 0.03, 0, LID); lo.rotation.set(0, 0, s * 0.5); lo.scale.set(1, 0.7, 0.6); }
  PRIZE = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.0672), new THREE.MeshStandardMaterial({ map: prizeTex(), roughness: 0.4, side: THREE.DoubleSide }));
  PRIZE.castShadow = true; PRIZE.rotation.set(-0.3, 0, 0); GIFTG.add(PRIZE);
  // ---- el móvil (pantalla con la app recreada)
  [PHC, PHT] = mkCanvas(1080, 2220);
  const ph = new THREE.Group(); ph.position.copy(PHONE); world.add(ph);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.0745, 0.0085, 0.1565, 4, 0.0035), std(0x18191c, 0.32, 0.6)); body.position.y = 0.00425; body.castShadow = body.receiveShadow = true; ph.add(body);
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(0.0725, 0.1525), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.2 })); bez.rotation.x = -Math.PI / 2; bez.position.y = 0.0086; ph.add(bez);
  const scrM = new THREE.Mesh(new THREE.PlaneGeometry(SCW, SCH), new THREE.MeshBasicMaterial({ map: PHT, toneMapped: false })); scrM.material.color.setScalar(1.12); scrM.rotation.x = -Math.PI / 2; scrM.position.y = 0.0088; ph.add(scrM);
  // ---- cosas normales de una mesa de estudio: libreta, fosforito y boli
  put(new THREE.BoxGeometry(0.158, 0.006, 0.22), std(0x1f3a7a, 0.6), 0.38, DY + 0.003, 0.25);
  const padT = canvasTex(512, 712, (x, w, h) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(70,130,190,0.22)'; x.lineWidth = 2; for (let g2 = 12; g2 < w; g2 += 24) { x.beginPath(); x.moveTo(g2, 0); x.lineTo(g2, h); x.stroke(); } for (let g2 = 12; g2 < h; g2 += 24) { x.beginPath(); x.moveTo(0, g2); x.lineTo(w, g2); x.stroke(); } });
  put(new THREE.PlaneGeometry(0.15, 0.214), new THREE.MeshStandardMaterial({ map: padT, roughness: 0.85 }), 0.38, DY + 0.0062, 0.25).rotation.x = -Math.PI / 2;
  const hl = new THREE.Group(); hl.position.set(0.215, DY + 0.009, 0.36); hl.rotation.y = 0.5; world.add(hl);
  put(new THREE.CylinderGeometry(0.0085, 0.0085, 0.1, 20), std(0xf2d21b, 0.45), 0, 0, 0, hl).rotation.z = Math.PI / 2;
  put(new THREE.CylinderGeometry(0.009, 0.009, 0.035, 20), std(0x2a2a2a, 0.5), -0.066, 0, 0, hl).rotation.z = Math.PI / 2;
  const pen = new THREE.Group(); pen.position.set(0.47, DY + 0.0045, 0.22); pen.rotation.y = -0.35; world.add(pen);
  put(new THREE.CylinderGeometry(0.004, 0.004, 0.135, 14), std(0x1b3f9a, 0.35), 0, 0, 0, pen).rotation.z = Math.PI / 2;
  put(new THREE.ConeGeometry(0.004, 0.012, 14), std(0xd8d8d8, 0.3, 0.8), 0.0735, 0, 0, pen).rotation.z = -Math.PI / 2;
}

// ------------------------------------------------------------------ tiempos (todos de CUE)
let T = {}, FLIPS = [], PT = {}, SH = [], SHEET_T = [];
const HSTART = 8;                                                    // el día de 10 horas: de 8:00 a 18:00
// horas que han pasado en el gancho: el reloj ya corre en el primer fotograma y frena al llegar a las 10 h
const hoursAt = t => 10 * (1 - Math.pow(1 - pr(t, 0, T.horas10), 1.5));
const tOfHours = h => T.horas10 * (1 - Math.pow(1 - h / 10, 2 / 3));
function setupTimes() {
  T = { ...CUE, end: END };
  T.horas10 = T.diez + 0.42;                                         // el reloj llega a las 18:00 justo después de «diez horas»
  SHEET_T = [];
  for (let i = 0; i < NSHEET; i++) SHEET_T.push(i === 0 ? -1 : tOfHours(10 * i / NSHEET));   // el primero ya está en la mesa
  // el calendario: 7 hojas durante «La constancia… disciplina»; luego del 8 al 90 cada vez más deprisa
  FLIPS = [];
  const a0 = T.constancia - 0.05, a1 = T.poreso - 0.45, nA = 7;
  for (let d = 1; d <= nA; d++) FLIPS.push({ d, t0: a0 + (d - 1) * (a1 - a0) / nA, dur: 0.5 });
  const b0 = T.completas - 0.05, b1 = T.llevas - 0.5, nB = 89 - nA;
  for (let k = 0; k < nB; k++) { const u = k / (nB - 1); FLIPS.push({ d: nA + 1 + k, t0: b0 + (b1 - b0) * Math.pow(u, 0.5), dur: mx(0.42, 0.16, Math.sqrt(u)) }); }
  // el móvil
  PT.tapStart = T.retos + 0.35; PT.quiz = PT.tapStart + 0.3; PT.done = T.pequeno + 0.2;
  // qT[i] = cuándo sale la pregunta i+1 (qT[10] = fin de la última): la primera se lee, las demás cada vez más deprisa
  PT.qT = [PT.quiz]; const q1 = PT.quiz + 0.8, qE = PT.done - 0.1; for (let i = 1; i <= 10; i++) PT.qT.push(q1 + (qE - q1) * Math.pow((i - 1) / 9, 0.8));
  PT.semana = T.habito - 0.15; PT.manana = T.motivacion - 0.1;
  PT.cta = T.aceptas - 0.35; PT.tapAcepto = T.acepto - 0.08;
  // el regalo
  T.tapa = T.llevas - 0.05; T.tarjeta = T.mes - 0.15;
  setupShots();
}
function flipsStarted(t) { let n = 0; for (const f of FLIPS) if (t >= f.t0) n++; return n; }

// ------------------------------------------------------------------ el móvil: pantallas recreadas con el estilo de la app
const UI = { bg: '#0f0f10', card: '#1b1b1d', line: '#2c2c30', text: '#F2F2F4', dim: '#9a9aa2', or: '#F07A2E', orBg: '#3a2214', green: '#3ED07A', greenBg: '#16261c' };
// preguntas con datos ya comprobados en otros vídeos de la cuenta (FUENTES.md de cada uno)
const QS = [['Por cada 10 m de altura, la manguera pierde…', ['0,1 bar', 'Cerca de 1 bar', '10 bar', 'Nada'], 1],
  ['¿Qué es la cavitación?', ['Un nudo', 'Vapor dentro de la bomba', 'Una fuga', 'Un racor'], 1],
  ['V = R · I es la ley de…', ['Pascal', 'Newton', 'Ohm', 'Boyle'], 2],
  ['Cada capa de cable en el tambor…', ['+10 % de fuerza', '≈ −10 % de fuerza', 'No cambia', 'Lo frena'], 1],
  ['La reserva del ERA es para…', ['Seguir dentro', 'Salir', 'El compañero', 'Nada'], 1],
  ['Dos autobombas en serie dan…', ['Más caudal', 'Más presión', 'Menos presión', 'Lo mismo'], 1],
  ['Fuego de metales: clase…', ['A', 'B', 'D', 'F'], 2],
  ['Baterías de litio (ISO 3941:2026)', ['Clase C', 'Clase L', 'Clase A', 'Clase K'], 1],
  ['Guante aislante de clase 0', ['Hasta 1.000 V', 'Hasta 100 V', 'Sin límite', 'Solo baja'], 0],
  ['Un puntal más largo aguanta…', ['Más', 'Igual', 'Menos', 'El doble'], 2]];
let TAPS = [];
function uiStatus(x) { x.fillStyle = UI.text; x.font = '700 30px Inter'; x.fillText('9:41', 52, 64); }
function uiHeader(x, title, sub) {
  uiStatus(x);
  x.fillStyle = UI.dim; x.font = '600 60px Inter'; x.fillText('‹', 34, 196);
  x.fillStyle = UI.text; x.font = '700 46px Inter'; x.fillText(title, 96, 188);
  if (sub) { x.fillStyle = UI.dim; x.font = '500 30px Inter'; x.fillText(sub, 96, 234); }
  x.fillStyle = UI.line; x.fillRect(0, 270, 720, 2);
}
function button(x, X, Y, w, h, label, on = 0, col = UI.or) {
  rr2(x, X, Y, w, h, h / 2); x.fillStyle = on > 0 ? '#ff9450' : col; x.fill();
  x.fillStyle = '#FFFFFF'; x.font = '700 40px Inter'; x.textAlign = 'center'; x.fillText(label, X + w / 2, Y + h / 2 + 14); x.textAlign = 'left';
}
function progressCard(x, Y, n) {                                     // «RETOS COMPLETADOS n / 90»
  rr2(x, 52, Y, 616, 190, 30); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
  flameIcon(x, 104, Y + 70, 0.55);
  x.fillStyle = UI.dim; x.font = '700 28px Inter'; x.fillText('RETOS COMPLETADOS', 150, Y + 62);
  x.fillStyle = UI.text; x.font = '800 54px Inter'; x.fillText(`${n} / 90`, 150, Y + 118);
  rr2(x, 80, Y + 144, 560, 18, 9); x.fillStyle = UI.line; x.fill();
  if (n > 0) { rr2(x, 80, Y + 144, Math.max(18, 560 * n / 90), 18, 9); x.fillStyle = UI.or; x.fill(); }
}
function screenList(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Retos diarios', 'Un reto pequeño cada día');
  progressCard(x, 312, 0);
  x.fillStyle = UI.dim; x.font = '600 28px Inter'; x.fillText('Meta: 90 retos → 1 mes de PRO gratis', 52, 556);
  rr2(x, 52, 600, 616, 330, 34); x.fillStyle = '#1d1712'; x.fill(); x.lineWidth = 3; x.strokeStyle = UI.or; x.stroke();
  x.fillStyle = UI.or; x.font = '800 30px Inter'; x.fillText('RETO DE HOY', 92, 660);
  x.fillStyle = UI.text; x.font = '800 50px Inter'; x.fillText('10 preguntas', 92, 730);
  x.fillStyle = UI.dim; x.font = '600 30px Inter'; x.fillText('Del temario · unos minutos', 92, 778);
  button(x, 92, 810, 536, 96, 'Empezar reto', pr(t, PT.tapStart - 0.05, 0.1) * (1 - pr(t, PT.tapStart + 0.2, 0.1)));
}
function qIndex(t) { let i = 0; for (let k = 0; k < 10; k++) if (t >= PT.qT[k]) i = k; return i; }
function screenQuiz(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  const i = qIndex(t), q = QS[i], t0 = PT.qT[i], t1 = PT.qT[i + 1];
  uiHeader(x, 'Reto de hoy', `Pregunta ${i + 1} de 10`);
  for (let k = 0; k < 10; k++) { rr2(x, 52 + k * 62.4, 296, 54, 12, 6); x.fillStyle = k < i || (k === i && t > mx(t0, t1, 0.6)) ? UI.green : k === i ? UI.or : UI.line; x.fill(); }
  rr2(x, 52, 334, 616, 196, 34); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
  x.fillStyle = UI.text; x.font = '800 44px Inter';
  const words = q[0].split(' '), lines = []; let ln = '';
  for (const w of words) { const s = ln ? ln + ' ' + w : w; if (x.measureText(s).width > 540 && ln) { lines.push(ln); ln = w; } else ln = s; } lines.push(ln);
  lines.forEach((s, j) => x.fillText(s, 92, 448 + j * 58 - (lines.length - 1) * 29));
  const ok = t > mx(t0, t1, 0.55);
  q[1].forEach((s, j) => {
    const Y = 560 + j * 102, good = j === q[2] && ok;
    rr2(x, 52, Y, 616, 88, 26); x.fillStyle = good ? UI.greenBg : UI.card; x.fill(); x.lineWidth = good ? 4 : 2; x.strokeStyle = good ? UI.green : UI.line; x.stroke();
    x.fillStyle = good ? UI.green : UI.text; x.font = '700 38px Inter'; x.fillText(s, 92, Y + 57);
    if (good) checkMark(x, 628, Y + 44, 34, UI.green, 7);
  });
}
function screenDone(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiStatus(x);
  const k = bk(pr(t, PT.done, 0.35));
  x.save(); x.translate(360, 330); x.scale(k, k);
  x.beginPath(); x.arc(0, 0, 110, 0, 7); x.fillStyle = UI.greenBg; x.fill(); x.lineWidth = 8; x.strokeStyle = UI.green; x.stroke();
  checkMark(x, 0, 0, 110, UI.green, 18); x.restore();
  x.textAlign = 'center'; x.fillStyle = UI.text; x.font = '800 54px Inter'; x.fillText('¡RETO COMPLETADO!', 360, 530);
  x.fillStyle = UI.green; x.font = '700 38px Inter'; x.fillText('10 de 10 correctas', 360, 590); x.textAlign = 'left';
  // la semana: un reto cada día
  const ks = pr(t, PT.semana, 0.15);
  if (ks > 0) {
    x.save(); x.globalAlpha = ks;
    rr2(x, 52, 650, 616, 250, 30); x.fillStyle = UI.card; x.fill(); x.lineWidth = 2; x.strokeStyle = UI.line; x.stroke();
    x.fillStyle = UI.dim; x.font = '700 28px Inter'; x.fillText('ESTA SEMANA', 92, 708);
    ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((s, j) => {
      const on = pr(t, PT.semana + 0.1 + j * 0.11, 0.05), cx = 112 + j * 83, cy = 800;
      x.beginPath(); x.arc(cx, cy, 34, 0, 7); x.fillStyle = on > 0.5 ? UI.or : UI.line; x.fill();
      if (on > 0.5) checkMark(x, cx, cy, 30, '#FFFFFF', 6); else { x.fillStyle = UI.dim; x.font = '700 28px Inter'; x.textAlign = 'center'; x.fillText(s, cx, cy + 10); x.textAlign = 'left'; }
      x.fillStyle = UI.dim; x.font = '700 24px Inter'; x.textAlign = 'center'; x.fillText(s, cx, cy + 70); x.textAlign = 'left';
    });
    x.restore();
  }
  const km = pr(t, PT.manana, 0.2);
  if (km > 0) {
    x.save(); x.globalAlpha = km; x.translate(0, 24 * (1 - km));
    rr2(x, 52, 930, 616, 110, 30); x.fillStyle = '#1d1712'; x.fill(); x.lineWidth = 3; x.strokeStyle = UI.or; x.stroke();
    x.fillStyle = UI.text; x.font = '700 38px Inter'; x.fillText('Mañana, otro reto', 92, 998);
    x.restore();
  }
}
function screenCta(x, t) {
  x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480);
  uiHeader(x, 'Retos diarios', 'Reto de los 90 días');
  progressCard(x, 312, 0);
  x.textAlign = 'center'; x.fillStyle = UI.text; x.font = '800 64px Inter'; x.fillText('¿Aceptas', 360, 640); x.fillText('el reto?', 360, 716); x.textAlign = 'left';
  const kt = pr(t, PT.tapAcepto + 0.06, 0.15);
  if (kt < 1) { x.save(); x.globalAlpha = 1 - kt; button(x, 72, 790, 576, 120, 'ACEPTO EL RETO', pr(t, PT.tapAcepto - 0.05, 0.1)); x.restore(); }
  if (kt > 0) { x.save(); x.globalAlpha = kt; button(x, 72, 790, 576, 120, '✓ RETO ACEPTADO', 0, '#1FA35A'); x.restore(); }
}
let PH_KEY = '';
function drawPhone(t) {
  const ta = cl(t, T.poreso - 0.5, T.end);
  const scr = [[-1e9, screenList], [PT.quiz, screenQuiz], [PT.done - 0.05, screenDone], [PT.cta, screenCta]];
  let i = 0; for (let j = 0; j < scr.length; j++) if (ta >= scr[j][0]) i = j;
  const key = i + ':' + ta.toFixed(3);
  if (key === PH_KEY) return; PH_KEY = key;
  const x = PHC.getContext('2d'); x.setTransform(PHC.width / 720, 0, 0, PHC.width / 720, 0, 0);
  const ks = i > 0 ? e3(pr(ta, scr[i][0], 0.3)) : 1;
  if (ks < 1) {                                                      // la pantalla nueva entra desde la derecha
    x.save(); x.translate(-200 * ks, 0); scr[i - 1][1](x, ta); x.restore();
    x.save(); x.translate(720 * (1 - ks), 0); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 40; x.fillStyle = UI.bg; x.fillRect(0, 0, 720, 1480); x.shadowBlur = 0; scr[i][1](x, ta); x.restore();
  } else scr[i][1](x, ta);
  for (const [t0, X, Y] of TAPS) {                                  // el toque del dedo (como en una grabación de pantalla)
    const k = pr(ta, t0 - 0.06, 0.4); if (k <= 0 || k >= 1) continue;
    x.beginPath(); x.arc(X, Y, 34 + 40 * k, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.42 * (1 - k)).toFixed(3)})`; x.fill();
    x.beginPath(); x.arc(X, Y, 30, 0, 7); x.fillStyle = `rgba(255,255,255,${(0.55 * (1 - sm(0.3, 1, k))).toFixed(3)})`; x.fill();
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  PHT.needsUpdate = true;
}

// ------------------------------------------------------------------ cámara: va de cosa en cosa (sin cortes) y nunca se para
function shot(t0, fn, tag, move = 0.75) { SH.push({ t0, fn, tag, move }); }   // move: lo que tarda en llegar desde el plano anterior
const top = (x, z, h, dz = 0.12, fov = 40) => [x, DY + h, z + dz, x, DY, z - 0.004, fov];
const lerpV = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
const drift = (a, b, t0, t1) => t => lerpV(a, b, (t - t0) / (t1 - t0));   // a velocidad constante (sin pararse nunca; los cambios de plano llevan su curva)
// el calendario de 3/4 (de frente y un poco desde arriba): toda la hoja dentro con mesa alrededor
const calView = (dx, dist, hgt, fov = 38) => [CAL.x + dx, DY + hgt, CAL.z + dist, CAL.x + dx * 0.25, DY + 0.07, CAL.z + 0.01, fov];
const MZ = PHONE.z, prow = v => (v / 1480 - 0.5) * SCH;               // fila del lienzo del móvil → z de la pantalla
function setupShots() {
  SH = [];
  // 1 · gancho: el reloj que corre (de cerca) → la pila que crece → todo el día de 10 horas desde arriba
  shot(0, drift(top(CLK.x, CLK.z + 0.02, 0.44, 0.1), top(CLK.x + 0.004, CLK.z + 0.035, 0.5, 0.11), 0, T.hay), 'reloj');
  shot(T.hay - 0.1, drift([-0.38, DY + 0.62, 0.78, -0.39, DY + 0.02, -0.06, 40], [-0.38, DY + 0.78, 0.74, -0.39, DY, -0.07, 40], T.hay - 0.1, T.diez), 'pila', 0.95);
  shot(T.diez - 0.15, drift([-0.39, DY + 0.95, 0.5, -0.39, DY, -0.12, 40], [-0.39, DY + 1.08, 0.44, -0.39, DY, -0.12, 40], T.diez - 0.15, T.constancia), 'dia10');
  // 2 · un día nuevo: el calendario pasa sus hojas; cambia de ángulo con «Adrián» y con «disciplina»
  shot(T.constancia - 0.55, drift(calView(0.0, 0.5, 0.36), calView(0.03, 0.46, 0.33), T.constancia - 0.55, T.adrian), 'calendario', 0.85);   // sale antes: llega con «constancia»
  shot(T.adrian - 0.1, drift(calView(-0.11, 0.46, 0.27), calView(-0.05, 0.42, 0.25), T.adrian - 0.1, T.disciplina), 'calendario');
  shot(T.disciplina - 0.1, drift(calView(0.1, 0.48, 0.4), calView(0.06, 0.51, 0.43), T.disciplina - 0.1, T.poreso), 'calendario');
  // 3–4 · el móvil: la lista de retos, las preguntas, ¡completado!, la semana (filas del lienzo que quedan en el centro)
  const foc = [[T.poreso - 0.15, 565, 0.215], [PT.tapStart + 0.15, 640, 0.2], [PT.qT[1], 650, 0.205], [PT.done - 0.05, 520, 0.205], [PT.semana, 700, 0.21], [PT.manana, 760, 0.215]];
  shot(T.poreso - 0.15, t => {
    let i = 0; for (let j = 0; j < foc.length; j++) if (t >= foc[j][0]) i = j;
    const a = foc[i], prev = foc[Math.max(0, i - 1)], k = e3(pr(t, a[0], 0.45));
    return top(PHONE.x, MZ + prow(mx(prev[1], a[1], k)) + 0.003 * Math.cos(t * 0.85), mx(prev[2], a[2], k) + 0.006 - 0.0015 * (t - foc[0][0]) + 0.009 * Math.sin(t * 0.85), 0.012, 40);   // flota despacio (nunca quieta)
  }, 'movil');
  // 5 · el calendario vuela hasta el 90; el regalo se abre y sale la tarjeta (al final, más cerca de la tarjeta)
  shot(T.completas - 0.15, drift(calView(0.03, 0.5, 0.36), calView(0.06, 0.44, 0.31), T.completas - 0.15, T.llevas), 'calendario90');
  const gv = (dx, dist, h, look, tx = 0.02, fov = 38) => [GIFT.x + dx, DY + h, GIFT.z + dist, GIFT.x + tx, DY + look, GIFT.z - 0.05, fov];
  shot(T.llevas - 0.25, drift(gv(0.03, 0.55, 0.47, 0.07), gv(0.0, 0.5, 0.43, 0.08), T.llevas - 0.25, T.gratis), 'regalo');
  shot(T.gratis - 0.2, drift(gv(-0.01, 0.44, 0.35, 0.1, -0.005), gv(-0.01, 0.41, 0.33, 0.1, -0.005), T.gratis - 0.2, T.porque), 'tarjeta');
  // 6 · la pila del día de 10 horas (✕) y luego el 90 con el regalo (✓)
  shot(T.porque - 0.15, drift([-0.36, DY + 0.68, 0.76, -0.39, DY + 0.02, -0.07, 40], [-0.37, DY + 0.6, 0.7, -0.39, DY + 0.02, -0.06, 40], T.porque - 0.15, T.sino), 'pila2', 0.95);
  const both = k => [0.38 + 0.01 * k, DY + 0.56 - 0.03 * k, 0.56 - 0.04 * k, 0.38, DY + 0.07, -0.19, 40];
  shot(T.sino - 0.15, t => both((t - T.sino + 0.15) / (T.aceptas - T.sino + 0.15)), 'final90', 0.95);
  // 7 · el móvil: ¿aceptas el reto?
  shot(T.aceptas - 0.2, drift(top(PHONE.x, MZ + prow(690), 0.238, 0.014, 40), top(PHONE.x, MZ + prow(780), 0.205, 0.012, 40), T.aceptas - 0.2, T.marca), 'cta');
  // 8 · cierre: la mesa entera
  shot(T.marca - 0.25, t => lerpV([0.02, DY + 1.25, 0.42, 0.02, DY, 0.0, 42], [0.02, DY + 1.38, 0.46, 0.02, DY, 0.0, 42], (t - T.marca + 0.25) / 3), 'cierre', 0.95);
}
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const _m = new THREE.Matrix4();
function pose(v) { const p = V(v[0], v[1], v[2]), tg = V(v[3], v[4], v[5]); _m.lookAt(p, tg, V(0, 1, 0)); return { p, q: new THREE.Quaternion().setFromRotationMatrix(_m), fov: v[6] }; }
function camVecAt(i, t) {                                            // el plano i, viniendo (si aún no ha llegado) de donde estaba la cámara
  const s = SH[i], v = s.fn(t);
  if (i === 0) return v;
  const u = e3(pr(t, s.t0, s.move));
  return u < 1 ? lerpV(camVecAt(i - 1, t), v, u) : v;             // si el plano anterior tampoco había llegado, sale de ese punto: sin saltos
}
function camVec(t) { return camVecAt(SH.indexOf(curShot(t)), t); }
function camAt(t) { return pose(camVec(t)); }

// ------------------------------------------------------------------ cada fotograma
const SUN0 = V(-1.0, 1.9, 0.9);                                      // el sol de siempre (el de las flashcards)
function sunDir(hour) {                                              // el sol del día de 10 horas: de la derecha por la mañana a la izquierda por la tarde
  const u = (hour - HSTART) / 10, az = mx(0.95, -1.15, u), el = mx(0.55, 0.62, 1 - Math.abs(u - 0.5) * 2) + 0.25 * Math.sin(Math.PI * u);
  return V(Math.sin(az) * Math.cos(el) * 2.1, Math.sin(el) * 2.1, Math.cos(az) * Math.cos(el) * 1.6);
}
const FALL = 0.11;                                                   // lo que tarda un folio o una bola de papel en caer
function update(t) {
  const P = camAt(t);
  cam.position.copy(P.p); cam.quaternion.copy(P.q); cam.fov = P.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // el día de 10 horas: reloj, sol, folios, tazas y bolas de papel
  const hrs = hoursAt(t), hour = HSTART + hrs;
  CLOCK_H.rotation.z = -(hour % 12) / 12 * Math.PI * 2;
  CLOCK_M.rotation.z = -(hrs * 60 % 60) / 60 * Math.PI * 2;
  const kNew = e3(pr(t, T.constancia - 0.2, 0.9));                  // amanece otro día: el sol vuelve a su sitio
  const sd = sunDir(hour).lerp(SUN0, kNew);
  SUN.position.set(0.05 + sd.x, DY + sd.y, 0.05 + sd.z); SUNT.position.set(0.05, DY, 0.05);
  SUN.color.setRGB(1, mx(0.95, 0.83, sm(14, 18, hour) * (1 - kNew)), mx(0.86, 0.66, sm(14, 18, hour) * (1 - kNew)));
  SUN.intensity = mx(1.7, 1.45, sm(15, 18, hour) * (1 - kNew));
  SHEETS.forEach((m, i) => {                                          // cada folio cae recto sobre el anterior
    const k = pr(t, SHEET_T[i], FALL); m.visible = t >= SHEET_T[i];
    m.position.set(m.userData.p.x, m.userData.p.y + 0.04 * (1 - k * k), m.userData.p.z); m.rotation.y = m.userData.ry + 0.08 * (1 - k);
  });
  MUGM.forEach((m, i) => { const t0 = tOfHours(MUGS[i][2]), k = pr(t, t0, 0.1); m.visible = t >= t0; m.scale.setScalar(mx(0.9, 1, k)); });
  BALLM.forEach((m, i) => { const t0 = tOfHours(BALLS[i][2]), k = pr(t, t0, FALL); m.visible = t >= t0; m.position.y = m.userData.y0 + 0.05 * (1 - k * k); m.rotation.set(i + 2 * k, i * 2 + k, 0); });
  // el calendario: la hoja de debajo y las que se están pasando
  const dU = Math.min(90, 1 + flipsStarted(t));
  if (CALUNDER.d !== dU) { CALUNDER.d = dU; drawPage(CALUNDER.c.getContext('2d'), 512, 500, dU); CALUNDER.t.needsUpdate = true; }
  for (const p of CALPOOL) p.g.visible = false;
  for (const f of FLIPS) {
    if (t < f.t0 || t >= f.t0 + f.dur) continue;
    const p = CALPOOL[f.d % CALPOOL.length];
    if (p.d !== f.d) { p.d = f.d; drawPage(p.c.getContext('2d'), 256, 250, f.d); p.t.needsUpdate = true; }
    const kf = e3(pr(t, f.t0, f.dur));
    p.g.rotation.x = mx(-p.al, -(2 * Math.PI - p.al - 0.04), kf); p.g.visible = kf < 0.999;
  }
  // el regalo: la tapa salta hacia atrás (el borde de delante sube) y cae plana detrás; la tarjeta sale del papel de seda
  const kl = pr(t, T.tapa, 0.55);
  LID.position.set(mx(LID0.x, LID1.x, kl), mx(LID0.y, LID1.y, kl * kl) + 0.15 * Math.sin(Math.PI * kl), mx(LID0.z, LID1.z, kl));
  LID.rotation.set(-0.45 * Math.sin(Math.PI * kl), mx(GROT, 0.25, e3(kl)), 0);
  const kp = e3(pr(t, T.tarjeta, 0.5));
  PRIZE.position.set(0, mx(0.0366, 0.1, kp) + 0.004 * Math.sin(Math.PI * pr(t, T.tarjeta + 0.45, 0.25)), -0.004);
  PRIZE.visible = t >= T.tapa;
  drawPhone(t);
}

// ------------------------------------------------------------------ capa 2D: rótulos cortos (3–5 palabras) y etiquetas sobre las cosas
const GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#2FD27A', WHITE = '#F4F6F8', ORANGE = '#FF7A1A';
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
const _v = new THREE.Vector3();
function scr(p) { _v.copy(p).project(cam); return [(_v.x * 0.5 + 0.5) * W2, (-_v.y * 0.5 + 0.5) * H2]; }
function tag(p, dy, text, col, a, icon = null, px = 52) {           // etiqueta sobre un punto de la escena (entre los subtítulos y el rótulo)
  if (a <= 0.005) return;
  let [X, Y] = scr(p); Y = cl(Y + dy, 490, 1440); X = cl(X, 200, W2 - 200);
  g.save(); g.globalAlpha *= a; g.font = `400 ${px}px Bebas`;
  const tw = g.measureText(text).width, iw = icon ? px * 0.95 : 0, w = tw + iw + 56, hh = px * 1.4;
  g.translate(X, Y); g.scale(mx(0.85, 1, a), mx(0.85, 1, a));
  rr(-w / 2, -hh / 2, w, hh, hh / 2); g.fillStyle = 'rgba(12,13,16,0.9)'; g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
  if (icon === 'x') { g.strokeStyle = col; g.lineWidth = 8; g.lineCap = 'round'; const c = -w / 2 + 28 + iw / 2 - 4, s = px * 0.26; g.beginPath(); g.moveTo(c - s, -s); g.lineTo(c + s, s); g.moveTo(c + s, -s); g.lineTo(c - s, s); g.stroke(); }
  if (icon === 'ok') checkMark(g, -w / 2 + 24 + iw / 2, 0, px * 0.5, col, 8);
  if (icon === 'clock') { const c = -w / 2 + 26 + iw / 2, r = px * 0.32; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(c, 0, r, 0, 7); g.moveTo(c, 0); g.lineTo(c, -r * 0.65); g.moveTo(c, 0); g.lineTo(c + r * 0.5, 0); g.stroke(); }
  txt(text, iw / 2, px * 0.36, px, WHITE, 400, 'center', 'Bebas');
  g.restore();
}
function commentBox(t) {                                             // «Comenta: ACEPTO» — la caja de comentarios se escribe sola
  const a = sm(T.comenta - 0.15, T.comenta + 0.15, t) * (1 - sm(T.marca - 0.35, T.marca - 0.1, t));
  if (a <= 0.005) return;
  const y = 1395 + 30 * (1 - a);
  g.save(); g.globalAlpha = a;
  rr(120, y - 58, 840, 116, 58); g.fillStyle = 'rgba(250,250,252,0.97)'; g.fill();
  g.beginPath(); g.arc(184, y, 36, 0, 7); g.fillStyle = '#d9dbe0'; g.fill();
  g.fillStyle = '#a7abb4'; g.beginPath(); g.arc(184, y - 10, 13, 0, 7); g.fill(); g.beginPath(); g.ellipse(184, y + 20, 22, 14, 0, Math.PI, 0); g.fill();
  const s = 'ACEPTO', n = Math.round(s.length * pr(t, T.acepto - 0.12, 0.35));
  if (n === 0) txt('Añade un comentario…', 244, y + 14, 40, '#8b8f98', 600);
  else txt(s.slice(0, n), 244, y + 16, 50, '#14161a', 800);
  const ks = pr(t, T.acepto + 0.3, 0.15);
  g.beginPath(); g.arc(900, y, 36, 0, 7); g.fillStyle = ks > 0 ? ORANGE : '#c9ccd3'; g.fill();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(884, y - 18); g.lineTo(920, y); g.lineTo(884, y + 18); g.lineTo(890, y); g.closePath(); g.fill();
  g.restore();
}
const pop = (t, t0, d = 0.3) => bk(pr(t, t0, d));
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (window.SIN_TEXTOS) { g.setTransform(1, 0, 0, 1, 0, 0); return; }
  const win = (t0, t1) => sm(t0 - 0.1, t0 + 0.08, t) * (1 - sm(t1 - 0.18, t1, t));
  const Y = 1560, C = (t0, t1, s, col, px = 64, u = null) => chip(540, Y, s, col, win(t0, t1), 0.9 + 0.1 * pop(t, t0 - 0.05), px, u);
  C(-0.3, T.hay - 0.1, 'SI OPOSITAS A BOMBERO…', ORANGE, 66);            // entero desde el primer fotograma
  C(T.hay - 0.1, T.diez - 0.1, 'HAY ALGO QUE VALE MÁS', GOLD2, 64, 'VALE MÁS');
  C(T.diez - 0.1, T.solo - 0.08, 'MÁS QUE 10 HORAS', RED2, 70, '10 HORAS');
  C(T.solo - 0.08, T.constancia - 0.1, 'EN UN SOLO DÍA', RED2, 70, 'UN SOLO DÍA');
  C(T.constancia - 0.1, T.adrian - 0.1, 'LA CONSTANCIA', GREEN2, 76, 'CONSTANCIA');
  C(T.adrian - 0.1, T.disciplina - 0.1, 'ASÍ SACÓ ADRIÁN SU PLAZA', GOLD2, 62, 'SU PLAZA');
  C(T.disciplina - 0.1, T.poreso - 0.1, 'Y LA DISCIPLINA', GREEN2, 72, 'DISCIPLINA');
  C(T.poreso - 0.1, T.cada - 0.1, 'RETOS DIARIOS', ORANGE, 76, 'DIARIOS');
  C(T.cada - 0.1, T.habito - 0.12, 'CADA DÍA, UN RETO', ORANGE, 70, 'UN RETO');
  C(T.habito - 0.12, T.motivacion - 0.1, 'NO PIERDES EL HÁBITO', GREEN2, 66, 'HÁBITO');
  C(T.motivacion - 0.1, T.completas - 0.1, 'NI LA MOTIVACIÓN', GREEN2, 68, 'MOTIVACIÓN');
  C(T.completas - 0.1, T.llevas - 0.1, '90 DÍAS DE RETOS', GOLD2, 70, '90 DÍAS');
  C(T.llevas - 0.1, T.porque - 0.1, '90 DÍAS = 1 MES PRO', GOLD2, 70, '1 MES PRO');
  C(T.porque - 0.1, T.sino - 0.1, 'NO GANA QUIEN MÁS ESTUDIA', RED2, 60, 'NO GANA');
  C(T.sino - 0.1, T.aceptas - 0.1, 'SINO QUIEN NO SE RINDE', GREEN2, 62, 'NO SE RINDE');
  C(T.aceptas - 0.1, T.comenta - 0.1, '¿ACEPTAS EL RETO?', GOLD2, 72, 'EL RETO');
  C(T.comenta - 0.1, T.marca - 0.25, 'COMENTA «ACEPTO»', ORANGE, 72, 'ACEPTO');
  // las horas del día de estudio, debajo del reloj, durante todo el gancho
  const hrs = hoursAt(t), clkFoot = V(CLK.x, DY, CLK.z + 0.075);
  const kh = 1 - sm(T.constancia - 0.75, T.constancia - 0.55, t);
  tag(clkFoot, 60, `${Math.floor(hrs + 1e-6)} H`, hrs >= 9.999 ? RED2 : GOLD2, kh, 'clock', mx(56, 66, pop(t, T.horas10 - 0.05)));
  // las dos maneras: el día de 10 horas (✕) y los 90 días (✓)
  const kx = sm(T.porque + 0.15, T.porque + 0.4, t) * (1 - sm(T.sino - 0.3, T.sino - 0.1, t));
  tag(V(PILE.x, DY + 0.04, PILE.z + 0.02), 0, '10 H EN UN SOLO DÍA', RED2, kx, 'x', 56);
  const ko = sm(T.sino + 0.4, T.sino + 0.65, t) * (1 - sm(T.aceptas - 0.3, T.aceptas - 0.1, t));
  tag(V(0.38, DY, -0.06), 40, '90 DÍAS SIN RENDIRSE', GREEN2, ko, 'ok', 56);
  commentBox(t);
  closing(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma
window.renderAt = async t => {
  update(t);
  renderer.setRenderTarget(rtMS); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam);
  finMat.uniforms.tSrc.value = rtMS.texture; finMat.uniforms.uTime.value = t;
  finMat.uniforms.uDim.value = (curShot(t).tag === 'cierre' ? mx(1, 0.5, sm(T.marca - 0.2, T.marca + 0.25, t)) : 1) * (1 - sm(T.end - 0.3, T.end, t));
  renderer.setRenderTarget(null); renderer.render(finScene, quadCam);
  await overlay(t);
};
window.__camv = t => camVec(t).map(v => +v.toFixed(5));
window.__cam = t => { const P = camAt(t); return [P.p.x, P.p.y, P.p.z].map(v => +v.toFixed(4)).concat([+P.fov.toFixed(1)]); };
window.__T = () => ({ ...T, PT, flips: FLIPS.map(f => [f.d, +f.t0.toFixed(3), +f.dur.toFixed(3)]), sheets: SHEET_T.map(v => +v.toFixed(3)) });
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? (Q.portada && Q.portada.t) ?? 4.6); };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    await buildWorld();
    setupTimes();
    TAPS = [[PT.tapStart, 360, 858], [PT.tapAcepto, 360, 850]];
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'retos_mesa: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
