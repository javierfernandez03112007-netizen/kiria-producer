// «¿Hacia dónde abre?» — la BARRA HALLIGAN (Adrián, Élite Bomberos), 13 dic. Escena REALISTA de día en una calle de barrio:
// la puerta cerrada de una vivienda en planta baja echa humo gris por debajo, por el canto de la cerradura y por arriba
// (humo_rendijas.js); por la ventana de al lado (con reja) se ve la casa llena de humo y una vecina la señala: hay alguien
// dentro. Un bombero con ERA llega con las «irons» (la Halligan en la mano izquierda, el hacha en la derecha), enseña la barra
// (lupa: PICO, PARTE PLANA, GARRA) y, al final, apoya la garra junto a la cerradura SIN abrir (la respuesta no se enseña).
// La puerta de al lado (salida de un local, de chapa) tiene tres bisagras de pernio por fuera: otro bombero tira de ella y se
// abre hacia él. Lupas: la Halligan (escena aparte) y las bisagras / el canto sin bisagras (la misma escena, con otra cámara).
// Curiosos con el móvil tras la cinta, la autobomba con las luces. Sin desenfoque, sin estelas, sin brillos; la cámara no
// para (una sola curva suave) y no se acerca a menos de 2,5 m de nadie. Todo es función pura de t.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeHalligan, makeHacha } from './halligan_obj.js';
import { makeHumoRendijas } from './humo_rendijas.js';

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.95 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 900);
scene.add(cam);

// ------------------------------------------------------------------ el mundo
// Calle a lo largo de X (calzada |z| < 3,55, aceras de 14 cm hasta las fachadas en z = ±6,5). En la fachada −Z: la vivienda
// (puerta de madera en x = 0, ventana con reja en x = −1,5) y el local de al lado (puerta de chapa en x = 2,75, bisagras a la
// derecha, por fuera). La autobomba, en la calzada, mirando a −X.
const SY = 0.14, FZ = -6.5, HDRI_ROT = 0.283;
const DX = 0.0, DW = 0.9, DH = 2.1;                 // la puerta que humea (hoja de 0,9 × 2,1)
const WX = -1.5, WW = 0.95, WY0 = SY + 0.95, WH = 1.3;   // su ventana
const MX = 2.75, MW = 0.9, MH = 2.05;               // la puerta de chapa del local (abre hacia fuera)
const ABPOS = V(10.2, 0, -1.8);
let E, AB, B1, B2, VEC, HAL, HACHA, HUMO, PIVOTE = null, VENT = null, BRILLO = null;
const CUR = [];
let AZUL = [], LUZAZUL = null;
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
function caja(w, h, d, mat, x, y, z, m = 1, padre = scene) { const g2 = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g2, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; padre.add(b); return b; }
function cil(r, h, mat, x, y, z, padre = scene, seg = 16) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; padre.add(c); return c; }

// cinta de balizamiento entre dos postes (de litio_real.js)
let CINTA = null;
function cinta(a, b, padre = scene) {
  if (!CINTA) { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x2 = c.getContext('2d'); for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); } CINTA = new THREE.CanvasTexture(c); CINTA.colorSpace = THREE.SRGBColorSpace; CINTA.wrapS = THREE.RepeatWrapping; }
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
  for (const p of [a, b]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, p.y + 0.5, p.z); m.castShadow = true; padre.add(m); const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 })); pie.position.set(p.x, p.y + 0.02, p.z); pie.castShadow = true; padre.add(pie); }
  const L = a.distanceTo(b), t = CINTA.clone(); t.repeat.set(L * 3, 1); t.needsUpdate = true;
  const mid = a.clone().lerp(b, 0.5).add(V(0, -0.05, 0)), pts = [a.clone().add(V(0, 0.98, 0)), mid.add(V(0, 0.98, 0)), b.clone().add(V(0, 0.98, 0))];
  const curva = new THREE.QuadraticBezierCurve3(pts[0], pts[1], pts[2]), N = 16, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const p = curva.getPoint(i / N); pos.push(p.x, p.y + 0.035, p.z, p.x, p.y - 0.035, p.z); uv.push(i / N, 1, i / N, 0); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); m.castShadow = true; padre.add(m);
}

// ------------------------------------------------------------------ la vivienda: puerta de madera (sin bisagras por fuera) y ventana
function makeVivienda() {
  const G = new THREE.Group(); G.name = 'vivienda';
  const piedra = R.pbr('caliza', { color: 0xe6dfd0, rep: [1, 1] });
  const zocalo = R.pbr('piedra', { color: 0xb9b2a6, rep: [1, 1] });
  const madera = R.pbr('madera', { color: 0x8a5a36, rep: [1, 1] });
  const maderaO = R.pbr('madera', { color: 0x6e4529, rep: [1, 1] });
  const laton = new THREE.MeshStandardMaterial({ color: 0xc9a24e, metalness: 1, roughness: 0.3 });
  const cromo = new THREE.MeshStandardMaterial({ color: 0xc4c7ca, metalness: 1, roughness: 0.25 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 });
  // zócalo de piedra (0,9 m) a los dos lados de la puerta
  caja(3.0, 0.9, 0.03, zocalo, DX - 0.62 - 1.5, SY + 0.45, FZ + 0.015, 0.8, G);
  caja(0.6, 0.9, 0.03, zocalo, DX + 0.62 + 0.3, SY + 0.45, FZ + 0.015, 0.8, G);
  // jambas y dintel de piedra (6 cm hacia fuera: la hoja queda metida) y el umbral
  const xL = DX - DW / 2, xR = DX + DW / 2, yT = SY + 0.03 + DH;
  caja(0.16, DH + 0.2, 0.07, piedra, xL - 0.08, SY + (DH + 0.2) / 2, FZ + 0.035, 0.6, G);
  caja(0.16, DH + 0.2, 0.07, piedra, xR + 0.08, SY + (DH + 0.2) / 2, FZ + 0.035, 0.6, G);
  caja(DW + 0.32, 0.2, 0.08, piedra, DX, yT + 0.1, FZ + 0.04, 0.6, G);
  caja(DW + 0.5, 0.03, 0.26, piedra, DX, SY + 0.015, FZ + 0.12, 0.6, G);
  // la rendija de abajo (negra) y, al fondo, un resplandor naranja muy débil que parpadea
  caja(DW, 0.014, 0.01, negro, DX, SY + 0.037, FZ + 0.006, 1, G).castShadow = false;
  BRILLO = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff6a1a, emissiveIntensity: 0.0, roughness: 1 });
  { const b = caja(DW - 0.04, 0.006, 0.004, BRILLO, DX, SY + 0.036, FZ + 0.002, 1, G); b.castShadow = false; }
  // la hoja: cuatro cuarterones, el pomo en el centro, la cerradura a la derecha y la mirilla
  const y0 = SY + 0.044, hh = DH - 0.014, zc = FZ + 0.012;
  caja(DW - 0.006, hh, 0.024, madera, DX, y0 + hh / 2, zc, 0.5, G);
  for (const [cx, cy, w, h] of [[-0.2, 1.42, 0.3, 0.86], [0.2, 1.42, 0.3, 0.86], [-0.2, 0.5, 0.3, 0.66], [0.2, 0.5, 0.3, 0.66]]) {
    caja(w + 0.05, h + 0.05, 0.012, maderaO, DX + cx, y0 + cy, zc + 0.012, 0.5, G);
    caja(w, h, 0.018, madera, DX + cx, y0 + cy, zc + 0.016, 0.5, G);
  }
  { const p = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), laton); p.position.set(DX, y0 + 1.02, zc + 0.07); p.castShadow = true; G.add(p);
    cil(0.03, 0.04, laton, DX, y0 + 1.02, zc + 0.03, G).rotation.x = Math.PI / 2; }
  caja(0.045, 0.2, 0.008, laton, xR - 0.075, y0 + 0.98, zc + 0.016, 1, G);                 // escudo de la cerradura
  { const k = cil(0.011, 0.012, cromo, xR - 0.075, y0 + 0.93, zc + 0.024, G); k.rotation.x = Math.PI / 2; }
  caja(0.006, 0.014, 0.006, negro, xR - 0.075, y0 + 0.93, zc + 0.031, 1, G);
  { const k = cil(0.012, 0.012, cromo, DX, y0 + 1.58, zc + 0.024, G); k.rotation.x = Math.PI / 2; }
  // la ventana: marco blanco, cristal (refleja el cielo), detrás la casa llena de humo (shader), alféizar y reja
  const marco = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.5, metalness: 0.6 });
  const wy = WY0 + WH / 2;
  caja(WW + 0.08, 0.05, 0.05, marco, WX, WY0 + WH - 0.025, FZ + 0.025, 1, G); caja(WW + 0.08, 0.05, 0.05, marco, WX, WY0 + 0.025, FZ + 0.025, 1, G);
  caja(0.05, WH, 0.05, marco, WX - WW / 2, wy, FZ + 0.025, 1, G); caja(0.05, WH, 0.05, marco, WX + WW / 2, wy, FZ + 0.025, 1, G); caja(0.04, WH, 0.04, marco, WX, wy, FZ + 0.03, 1, G);
  VENT = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
      void main(){
        vec2 p = vUv * vec2(2.2, 3.0);
        float q = fbm(p + vec2(0.15 * t, -0.35 * t)); float m = fbm(p * 1.7 + vec2(-0.1 * t, -0.55 * t) + q);
        float dens = smoothstep(0.25, 0.85, m) * (0.55 + 0.45 * vUv.y);
        vec3 c = mix(vec3(0.012, 0.011, 0.01), vec3(0.13, 0.125, 0.12), dens);
        c += vec3(0.11, 0.03, 0.0) * (1.0 - smoothstep(0.0, 0.45, vUv.y)) * (0.6 + 0.4 * sin(t * 7.0 + vUv.x * 5.0)) * (1.0 - dens * 0.6);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(WW - 0.06, WH - 0.06), VENT); p.position.set(WX, wy, FZ + 0.008); G.add(p); }
  { const cr = new THREE.MeshPhysicalMaterial({ color: 0xb9c3ca, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.28, depthWrite: false, envMapIntensity: 1.4 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(WW - 0.06, WH - 0.06), cr); p.position.set(WX, wy, FZ + 0.03); p.renderOrder = 2; G.add(p); }
  caja(WW + 0.2, 0.04, 0.16, piedra, WX, WY0 - 0.02, FZ + 0.08, 0.6, G);
  for (let x = WX - WW / 2 + 0.07; x < WX + WW / 2 - 0.03; x += 0.115) cil(0.008, WH + 0.06, hierro, x, wy, FZ + 0.13, G, 8);
  for (const y of [WY0 + 0.05, WY0 + WH * 0.5, WY0 + WH - 0.03]) caja(WW + 0.06, 0.03, 0.008, hierro, WX, y, FZ + 0.13, 1, G);
  for (const x of [WX - WW / 2 - 0.02, WX + WW / 2 + 0.02]) for (const y of [WY0 + 0.05, WY0 + WH - 0.03]) caja(0.02, 0.02, 0.13, hierro, x, y, FZ + 0.065, 1, G);
  return G;
}

// ------------------------------------------------------------------ el local: puerta de chapa con tres bisagras de pernio por fuera
const HINGE_X = MX + MW / 2 + 0.012, HINGE_Z = FZ + 0.06, HINGE_Y = [SY + 0.24, SY + 1.05, SY + 1.86];
function makeSalida() {
  const G = new THREE.Group(); G.name = 'salida_local';
  const chapa = new THREE.MeshStandardMaterial({ color: 0x737a80, metalness: 0.55, roughness: 0.48 });
  const marcoM = new THREE.MeshStandardMaterial({ color: 0x5d6368, metalness: 0.55, roughness: 0.5 });
  const acero = new THREE.MeshStandardMaterial({ color: 0xa9adb1, metalness: 0.95, roughness: 0.3 });
  const zocaloM = new THREE.MeshStandardMaterial({ color: 0x9a9fa3, metalness: 0.8, roughness: 0.38 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 1 });
  // el hueco (oscuro: se ve al abrir) y el marco de acero
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), oscuro); p.position.set(MX, SY + MH / 2, FZ + 0.004); G.add(p); }
  caja(0.06, MH + 0.06, 0.05, marcoM, MX - MW / 2 - 0.03, SY + (MH + 0.06) / 2, FZ + 0.025, 1, G);
  caja(0.06, MH + 0.06, 0.05, marcoM, MX + MW / 2 + 0.03, SY + (MH + 0.06) / 2, FZ + 0.025, 1, G);
  caja(MW + 0.12, 0.06, 0.05, marcoM, MX, SY + MH + 0.03, FZ + 0.025, 1, G);
  // la hoja gira sobre el eje de las bisagras (a la derecha): ángulo > 0 = hacia fuera (hacia la calle)
  PIVOTE = new THREE.Group(); PIVOTE.position.set(HINGE_X, 0, HINGE_Z); G.add(PIVOTE);
  const lx = -MW / 2 - 0.012;                       // centro de la hoja en el marco del pivote
  caja(MW - 0.01, MH - 0.01, 0.045, chapa, lx, SY + MH / 2, -0.035, 1, PIVOTE);
  caja(MW - 0.03, 0.28, 0.004, zocaloM, lx, SY + 0.16, -0.01, 1, PIVOTE);                                 // chapa de patadas
  for (const y of [0.6, 1.25]) caja(MW - 0.12, 0.012, 0.006, chapa, lx, SY + y, -0.01, 1, PIVOTE);      // nervios
  // tirador y bombín (en el canto libre, a la izquierda)
  { const xh = lx - MW / 2 + 0.1; caja(0.02, 0.22, 0.02, acero, xh, SY + 1.02, 0.03, 1, PIVOTE); caja(0.02, 0.02, 0.05, acero, xh, SY + 1.12, 0.005, 1, PIVOTE); caja(0.02, 0.02, 0.05, acero, xh, SY + 0.92, 0.005, 1, PIVOTE);
    const k = cil(0.016, 0.01, acero, xh, SY + 1.24, -0.008, PIVOTE); k.rotation.x = Math.PI / 2; }
  // las tres bisagras: el pernio (cilindro en el eje, por fuera) con las dos alas atornilladas, una a la hoja y otra al marco
  for (const y of HINGE_Y) {
    cil(0.016, 0.054, acero, HINGE_X, y + 0.0285, HINGE_Z, G, 24); cil(0.016, 0.054, acero, HINGE_X, y - 0.0285, HINGE_Z, G, 24);
    cil(0.009, 0.012, acero, HINGE_X, y + 0.062, HINGE_Z, G, 12); cil(0.009, 0.012, acero, HINGE_X, y - 0.062, HINGE_Z, G, 12);
    caja(0.06, 0.11, 0.005, acero, -0.035, y, -0.01, 1, PIVOTE);                                            // ala de la hoja
    caja(0.045, 0.11, 0.005, acero, HINGE_X + 0.03, y, FZ + 0.053, 1, G);                                  // ala del marco
  }
  return G;
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: HDRI_ROT, sombraTam: 30 });
  E.seguir(V(1.0, 0, -4.5));
  await R.cargarCuerpos();
  const asf = R.pbr('asfalto', { rep: [1, 1] }), acera = R.pbr('acera', { rep: [1, 1] });
  plano(160, 7, asf, 0, 0, 0, 3.5);
  plano(160, 3, acera, 0, SY, -5, 2.0); plano(160, 3, acera, 0, SY, 5, 2.0);
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xcfcac2 });
  caja(160, 0.15, 0.25, bord, 0, 0.075, -3.55, 0.8); caja(160, 0.15, 0.25, bord, 0, 0.075, 3.55, 0.8);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  for (let x = -78; x < 80; x += 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), pint); m.position.set(x, 0.004, 0); m.receiveShadow = true; scene.add(m); }
  // fachadas (de litio_real.js): revoco PBR, ventanas que reflejan el cielo, balcones; bajos con persiana salvo los nuestros
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 });
  const marco = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.5, metalness: 0.6 });
  const pers = R.pbr('chapa', { sinColor: true, rep: [1, 1], color: 0xb4b6b8, metal: 0.7, rough: 0.6 });
  const fach = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('fachada2', { color: 0xe8d9cf }), R.pbr('fachada', { color: 0xd9c3a3 }), R.pbr('ladrillo', {})];
  const losa = R.pbr('hormigon', { color: 0xd8d4cc });
  const edificio = (x0, w, h, z, dir, k, bajos = true) => {
    const m = fach[k % fach.length];
    caja(w, h, 10, m, x0 + w / 2, h / 2, z - dir * 5, 3);
    for (let px = x0 + 1.6; px < x0 + w - 1; px += 3.2) {
      if (bajos) { if ((Math.floor(px) + k) % 3) caja(2.4, 2.6, 0.06, pers, px, 1.5, z + dir * 0.03, 2.6); else caja(2.4, 2.6, 0.06, cristal, px, 1.5, z + dir * 0.03, 1); }
      for (let py = 4.6; py < h - 1.5; py += 3.1) {
        caja(1.3, 1.9, 0.08, marco, px, py, z + dir * 0.02, 1);
        caja(1.1, 1.7, 0.1, cristal, px, py, z + dir * 0.025, 1);
        if ((Math.floor(px * 0.7 + py) + k) % 2 === 0) { caja(1.9, 0.12, 0.8, losa, px, py - 1.0, z + dir * 0.4, 1); caja(1.9, 0.9, 0.03, hierro, px, py - 0.5, z + dir * 0.79, 1); }
      }
    }
  };
  let x = -70, k = 0; while (x < 70) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, 6.5, -1, k); x += w; k++; }
  x = -70; k = 2; while (x < -3.6) { const w = Math.min(10 + (k * 29 % 6), -3.6 - x); edificio(x, w, 15 + (k * 41 % 3) * 3, FZ, 1, k); x += w; k++; }
  edificio(-3.6, 4.85, 12, FZ, 1, 0, false);          // la de la vivienda (revoco claro)
  edificio(1.25, 6.75, 15, FZ, 1, 3, false);          // la del local (ladrillo)
  x = 8.0; k = 5; while (x < 70) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, FZ, 1, k); x += w; k++; }
  caja(2.3, 2.6, 0.06, pers, 5.6, 1.5, FZ + 0.03, 2.6);                                     // el escaparate del local, cerrado
  scene.add(makeVivienda()); scene.add(makeSalida());
  // farolas y objetos de la calle
  const add = async (n, px, pz, ry = 0, s = 1, py = SY) => { const o = await R.objeto(n); o.position.set(px, py, pz); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  for (const lx of [-16, -32, 14, 30]) await add('street_lamp_01', lx, 6.1, Math.PI);
  for (const lx of [-9, 9, 26]) await add('street_lamp_01', lx, -6.1, 0);
  await add('potted_plant_02', -2.75, -6.15, 0); await add('metal_trash_can', 7.1, -6.12, 0.3);
  await add('fire_hydrant', -2.2, -3.92, 0.4); await add('utility_box_01', -6.5, 6.1, Math.PI); await add('power_box_01', -11, -6.2, 0);
  await add('modular_street_seating', 11.5, 5.4, 0); await add('potted_plant_02', 4.2, 6.1, 0);
  // la autobomba con las luces
  AB = R.autobomba({ luces: true }); AB.position.copy(ABPOS); AB.rotation.y = Math.PI; scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.updateMatrixWorld(true);
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 18, 2); LUZAZUL.position.copy(AB.localToWorld(V(3.75, 3.2, 0))); scene.add(LUZAZUL);
  // la cinta: de la fachada al bordillo, a los dos lados
  cinta(V(-3.15, SY, -6.25), V(-3.15, SY, -3.78)); cinta(V(4.35, SY, -6.25), V(4.35, SY, -3.78));
  // curiosos tras la cinta y en la acera de enfrente
  const C = [[61, 'movil', -3.75, -4.35], [62, 'manos_boca', -4.2, -5.4], [63, 'brazos_cruzados', -4.9, -4.7], [64, 'movil', -5.7, -5.6], [73, 'manos_bolsillos', -6.5, -4.6],
    [65, 'movil', 4.95, -4.45], [66, 'brazos_cruzados', 5.5, -5.5], [67, 'manos_bolsillos', 6.3, -4.9], [74, 'movil', 7.1, -5.7],
    [68, 'movil', -2.2, 4.55], [69, 'brazos_cruzados', -1.0, 5.25], [70, 'manos_boca', 0.3, 4.65], [71, 'movil', 1.6, 5.35], [72, 'movil', 2.9, 4.75]];
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, SY, pz); mirar(c, DX + 0.4 * ((s % 3) - 1), FZ);
    c.posar(pose, { hacia: V(0.2, -0.15, 1), cabeza: [0.1 * ((s % 3) - 1), 0.05] }); scene.add(c.G); CUR.push(c);
  }
  // la vecina que señala la ventana
  VEC = R.curioso({ seed: 80, cuerpo: 'mujer' }); VEC.G.position.set(-1.05, SY, -4.85); scene.add(VEC.G);
  mirar(VEC, WX + 0.2, FZ);
  { const dd = V(WX - VEC.G.position.x, WY0 + WH * 0.6 - 1.35, FZ - VEC.G.position.z).normalize(); VEC.G.updateMatrixWorld(true); dd.applyQuaternion(VEC.G.quaternion.clone().invert());
    VEC.posar('señalando', { hacia: dd, cabeza: [0.05, 0.12] }); }
  CUR.push(VEC);
  // los bomberos y las herramientas
  B1 = R.bombero({ traje: 'marino', cuerpo: 'hombre_alto', era: true }); scene.add(B1.G);
  B2 = R.bombero({ traje: 'marino', cuerpo: 'hombre', era: true }); B2.G.position.copy(B2POS); scene.add(B2.G);
  HAL = makeHalligan(); scene.add(HAL);
  HACHA = makeHacha(); scene.add(HACHA);
  // el humo de las rendijas (puerta: abajo, cerradura, arriba y el canto de las bisagras; ventana: por arriba)
  const xL = DX - DW / 2, xR = DX + DW / 2, yT = SY + 0.044 + DH - 0.014;
  HUMO = makeHumoRendijas({ scene, seed: 3, viento: V(0.1, 0, 0.03), emisores: [
    { a: V(xL + 0.02, SY + 0.04, FZ + 0.03), b: V(xR - 0.02, SY + 0.04, FZ + 0.03), n: V(0, 0.15, 1).normalize(), tasa: 38, vida: 3.0, r0: 0.035, r1: 0.3, alfa: 0.55, col: 0.21, sale: 0.55, sube: 0.62, vmax: 0.6, muro: FZ },
    { a: V(xR - 0.01, SY + 0.35, FZ + 0.04), b: V(xR - 0.01, SY + 1.95, FZ + 0.04), n: V(0.3, 0, 1).normalize(), tasa: 12, vida: 2.4, r0: 0.025, r1: 0.18, alfa: 0.34, col: 0.24, sale: 0.14, sube: 0.5, vmax: 0.45, muro: FZ },
    { a: V(xL + 0.03, yT + 0.01, FZ + 0.05), b: V(xR - 0.03, yT + 0.01, FZ + 0.05), n: V(0, 0.4, 1).normalize(), tasa: 16, vida: 2.8, r0: 0.04, r1: 0.34, alfa: 0.42, col: 0.2, sale: 0.22, sube: 0.6, vmax: 0.55, muro: FZ },
    { a: V(xL + 0.01, SY + 0.6, FZ + 0.04), b: V(xL + 0.01, SY + 1.9, FZ + 0.04), n: V(-0.2, 0, 1).normalize(), tasa: 5, vida: 2.2, r0: 0.025, r1: 0.16, alfa: 0.24, col: 0.25, sale: 0.1, sube: 0.5, vmax: 0.4, muro: FZ },
    { a: V(WX - WW / 2 + 0.05, WY0 + WH + 0.01, FZ + 0.16), b: V(WX + WW / 2 - 0.05, WY0 + WH + 0.01, FZ + 0.16), n: V(0, 0.3, 1).normalize(), tasa: 14, vida: 3.0, r0: 0.04, r1: 0.38, alfa: 0.45, col: 0.19, sale: 0.15, sube: 0.6, vmax: 0.55, muro: FZ },
  ] });
}

// ------------------------------------------------------------------ poses
const snapCache = new Map();
function snap(P) { return { q: Object.values(P.bone).map(b => b.quaternion.clone()), r: P.bone.root.position.clone() }; }
function aplica(P, S) { Object.values(P.bone).forEach((b, i) => b.quaternion.copy(S.q[i])); P.bone.root.position.copy(S.r); P.mesh.updateMatrixWorld(true); }
function poseS(P, key, fn) { const k = P.G.id + ':' + key; if (!snapCache.has(k)) { fn(); snapCache.set(k, snap(P)); } return snapCache.get(k); }
function mezcla(P, A, B, k) {
  if (k <= 0) return aplica(P, A); if (k >= 1) return aplica(P, B);
  Object.values(P.bone).forEach((b, i) => b.quaternion.copy(A.q[i]).slerp(B.q[i], k)); P.bone.root.position.copy(A.r).lerp(B.r, k); P.mesh.updateMatrixWorld(true);
}
const esPierna = n => /leg|foot|toe|pelvis|root/.test(n);
function andarCon(P, fase, brazos, w = 1) {
  const nombres = Object.keys(P.bone);
  P.posar('andando', { fase }); const A = snap(P);
  aplica(P, brazos);
  nombres.forEach((n, i) => { if (esPierna(n)) P.bone[n].quaternion.copy(brazos.q[i]).slerp(A.q[i], w); });
  P.bone.root.position.copy(brazos.r).lerp(A.r, w); P.mesh.updateMatrixWorld(true);
}
const trap = (k, a = 0.18) => { k = cl(k); const v = 1 / (1 - a); return k < a ? v * k * k / (2 * a) : k > 1 - a ? 1 - v * (1 - k) * (1 - k) / (2 * a) : v * (k - a / 2); };

// dónde está cada uno
const B1A = V(1.3, SY, -3.95), B1B = V(0.98, SY, -5.32), B1C = V(0.86, SY, -5.48);
const B2POS = V(2.08, SY, -5.93);
const GARRA_OBJ = V(DX + DW / 2 - 0.02, SY + 1.19, FZ + 0.035);     // donde apoya la garra: el canto, encima de la cerradura
const yawPaso = Math.atan2(B1B.x - B1A.x, B1B.z - B1A.z);
const yawPuerta = Math.atan2(DX - 0.1 - B1B.x, FZ - B1B.z);
const yawCam = Math.atan2(-0.9 - B1B.x, 0.0 - B1B.z);
const yawGarra = Math.atan2(GARRA_OBJ.x - 0.12 - B1C.x, GARRA_OBJ.z - B1C.z);
// la herramienta en la mano: el punto de agarre (en su marco) va a la palma; dir y arriba en el marco del cuerpo
function palma(P, s) { const w = P.mundo('wrist.' + s), f = P.mundo('finger3-1.' + s); return w.lerp(f, 0.6); }
const _bx = V(), _by = V(), _bz = V(), _m4 = new THREE.Matrix4();
function ponObjeto(O, agarre, dirW, arribaW, puntoW) {
  _bz.copy(dirW).normalize(); _bx.crossVectors(arribaW, _bz); if (_bx.lengthSq() < 1e-6) _bx.set(1, 0, 0); _bx.normalize(); _by.crossVectors(_bz, _bx);
  _m4.makeBasis(_bx, _by, _bz); O.quaternion.setFromRotationMatrix(_m4);
  O.position.copy(puntoW).sub(agarre.clone().applyQuaternion(O.quaternion)); O.updateMatrixWorld(true);
}
const aMundo = (P, v) => v.clone().applyQuaternion(P.G.quaternion);
// marco de la Halligan: barra = +Z, pico = +Y. Hacha: mango = +Y, filo = +X (para ponObjeto, su «dir» es +Y: lo resolvemos aparte)
function ponHacha(P, dirMangoW, filoW, puntoW, agarreY) {
  _by.copy(dirMangoW).normalize(); _bz.crossVectors(filoW, _by); if (_bz.lengthSq() < 1e-6) _bz.set(0, 0, 1); _bz.normalize(); _bx.crossVectors(_by, _bz);
  _m4.makeBasis(_bx, _by, _bz); HACHA.quaternion.setFromRotationMatrix(_m4);
  HACHA.position.copy(puntoW).sub(V(0, agarreY, 0).applyQuaternion(HACHA.quaternion)); HACHA.updateMatrixWorld(true);
}
let POSES = null;
function posesB1() {
  if (POSES) return POSES;
  const carga = poseS(B1, 'carga', () => { B1.posar('depie', { cabeza: [0, 0.12] }); B1.ik('L', V(0.25, 0.86, 0.1), V(1, -0.4, -0.3)); B1.puño('L', 0.85); B1.ik('R', V(-0.25, 0.86, 0.1), V(-1, -0.4, -0.3)); B1.puño('R', 0.85); });
  const muestra = poseS(B1, 'muestra', () => { B1.posar('depie', { cabeza: [0.08, 0.05] }); B1.ik('L', V(0.12, 1.3, 0.38), V(1, -0.5, -0.2)); B1.puño('L', 0.85); B1.ik('R', V(-0.25, 0.86, 0.1), V(-1, -0.4, -0.3)); B1.puño('R', 0.85); });
  // coloca: la garra contra el canto, encima de la cerradura; el hacha arriba, lista para golpear (no golpea)
  const coloca = poseS(B1, 'coloca', () => {
    B1.G.position.copy(B1C); B1.G.rotation.set(0, yawGarra, 0); B1.G.updateMatrixWorld(true); B1.mesh.updateMatrixWorld(true);
    const dirB = V(Math.sin(yawGarra), -0.08, Math.cos(yawGarra)).normalize();
    const manoW = GARRA_OBJ.clone().addScaledVector(dirB, -0.7);
    const manoL = B1.mesh.worldToLocal(manoW.clone());
    B1.posar('depie', { cabeza: [-0.05, 0.3] });
    B1.ik('L', manoL.add(V(0.02, -0.03, -0.06)), V(1, -0.5, -0.4)); B1.puño('L', 0.85);
    B1.ik('R', V(-0.2, 1.42, 0.16), V(-1, -0.2, -0.6)); B1.puño('R', 0.85);
  });
  POSES = { carga, muestra, coloca };
  return POSES;
}
const TP = {};
function animaB1(t) {
  const { carga, muestra, coloca } = posesB1();
  let kHal = 0, kCol = 0;
  if (t < TL.llega) {
    const D = B1A.distanceTo(B1B), k = trap(pr(t, TL.anda0, TL.llega - TL.anda0)), p = B1A.clone().lerp(B1B, k);
    B1.G.position.copy(p); B1.G.rotation.set(0, mx(yawPaso, yawPuerta, sm(TL.llega - 0.5, TL.llega, t)), 0);
    const w = (1 - sm(TL.llega - 0.35, TL.llega, t));
    if (w > 0) andarCon(B1, D * k / 1.4, carga, w); else aplica(B1, carga);
  } else if (t < TL.coloca0) {
    B1.G.position.copy(B1B);
    const kM = e2(pr(t, TL.muestra0, TL.muestra1 - TL.muestra0));
    B1.G.rotation.set(0, mx(yawPuerta, yawCam, kM), 0);
    mezcla(B1, carga, muestra, kM); kHal = kM;
  } else {
    const kC = e2(pr(t, TL.coloca0, TL.coloca1 - TL.coloca0));
    B1.G.position.copy(B1B).lerp(B1C, kC); B1.G.rotation.set(0, mx(yawCam, yawGarra, kC), 0);
    mezcla(B1, muestra, coloca, kC); kHal = 1; kCol = kC;
  }
  B1.G.updateMatrixWorld(true); B1.mesh.updateMatrixWorld(true);
  // la Halligan (mano izquierda)
  {
    const pL = palma(B1, 'L'), f = aMundo(B1, V(0, 0, 1)), izq = aMundo(B1, V(1, 0, 0));
    const dCarga = f.clone().add(V(0, -0.12, 0)), uCarga = V(0, 1, 0);
    const dMuestra = izq.clone().multiplyScalar(-0.55).add(V(0, 0.8, 0)).addScaledVector(f, 0.2), uMuestra = f.clone().multiplyScalar(-1).add(izq.clone().multiplyScalar(-0.3));
    let d = dCarga.clone().lerp(dMuestra, kHal), u = uCarga.clone().lerp(uMuestra, kHal), agarre = V(0, 0, mx(0.02, -0.02, kHal));
    if (kCol > 0) {
      const dC = GARRA_OBJ.clone().sub(pL).normalize().negate(), uC = V(0, 1, 0);
      d.lerp(dC, kCol); u.lerp(uC, kCol); agarre.z = mx(agarre.z, 0.24, kCol);
    }
    ponObjeto(HAL, agarre, d, u, pL);
    if (kCol > 0.999) {   // la punta de la garra, justo en el canto: corrige deslizando la barra en la mano
      const tip = HAL.localToWorld(HAL.userData.garra.clone()), err = GARRA_OBJ.clone().sub(tip);
      HAL.position.add(err); HAL.updateMatrixWorld(true);
    }
  }
  // el hacha (mano derecha): colgando (el filo hacia delante) → arriba, lista para golpear
  {
    const pR = palma(B1, 'R'), f = aMundo(B1, V(0, 0, 1)), izq = aMundo(B1, V(1, 0, 0));
    const dA = f.clone().multiplyScalar(-0.85).add(V(0, -0.5, 0)), fA = V(0, -1, 0).addScaledVector(f, 0.3);
    const dC = V(0, 0.8, 0).addScaledVector(f, -0.55).addScaledVector(izq, 0.1), fC = f.clone();
    ponHacha(B1, dA.lerp(dC, kCol), fA.lerp(fC, kCol), pR, mx(0.74, 0.2, kCol));
  }
  TP.kCol = kCol;
}
// B2: tira de la puerta de chapa (la mano derecha en el tirador), que se abre hacia él
function anguloSalida(t) { return 0.68 * e3(pr(t, TL.abre0, TL.abre1 - TL.abre0)); }
function animaB2(t) {
  const ang = anguloSalida(t);
  PIVOTE.rotation.y = ang; PIVOTE.updateMatrixWorld(true);
  const tir = PIVOTE.localToWorld(V(-MW / 2 - 0.012 - MW / 2 + 0.1, SY + 1.02, 0.07));
  const pie = B2POS.clone().add(V(-0.12, 0, 0.16).multiplyScalar(e2(pr(t, TL.abre0, TL.abre1 - TL.abre0))));
  B2.G.position.copy(pie); mirar(B2, tir.x, tir.z); B2.G.rotation.y += 0.35; B2.G.updateMatrixWorld(true); B2.mesh.updateMatrixWorld(true);
  const base = poseS(B2, 'base', () => { B2.posar('depie', { cabeza: [-0.25, 0.2] }); });
  aplica(B2, base);
  B2.ik('R', B2.mesh.worldToLocal(tir.clone().add(V(0, -0.02, 0.05))), V(-1, -0.6, -0.3)); B2.puño('R', 0.8);
  B2.G.updateMatrixWorld(true);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {};
function setupTimes() {
  T = { ...CUE, end: END };
  TL = {
    anda0: -0.4, llega: T.hay - 0.3,                                    // B1 llega con las herramientas
    muestra0: T.sabes - 0.15, muestra1: T.sabes + 0.55,                  // enseña la barra
    coloca0: T.esta - 0.2, coloca1: T.esta + 0.75,                       // apoya la garra junto a la cerradura (sin abrir)
    abre0: T.abre3 - 0.3, abre1: T.abre3 + 0.55,                         // la puerta de chapa se abre hacia B2
    lupa1a: T.sabes - 0.1, lupa1b: T.pero - 0.12,                        // lupa: la Halligan
    lupa2a: T.bisagras - 0.15, lupa2b: T.esta - 0.22,                    // lupa: las bisagras
    lupa3a: T.esta - 0.05, lupa3b: T.a - 0.18,                           // lupa: el canto sin bisagras
  };
}

// ------------------------------------------------------------------ cámara: UNA curva suave (Hermite por los puntos clave)
// [t, posición, foco, desplazamiento vertical del foco en pantalla (fracción de media altura), fov]
let KEYS = [];
function setupCamara() {
  KEYS = [
    [-1.0, V(0.45, 2.05, 1.5), V(0.0, 1.05, -6.5), 0.0, 48],
    [0.0, V(0.42, 2.0, 1.2), V(0.0, 1.05, -6.5), 0.0, 48],          // la puerta humea, la vecina señala, llega el bombero
    [T.hay, V(0.45, 1.95, 0.3), V(-0.3, 1.1, -6.5), 0.0, 47],
    [T.sabes, V(0.62, 1.9, -0.55), V(0.45, 1.05, -5.9), 0.36, 46],   // el bombero con la barra, abajo; la lupa arriba
    [T.puerta2, V(0.75, 1.86, -1.0), V(0.4, 1.05, -6.1), 0.34, 46],
    [T.pero + 0.25, V(1.45, 1.82, -1.15), V(1.7, 1.0, -6.4), 0.3, 46],
    [T.bisagras + 0.35, V(2.05, 1.78, -1.3), V(2.75, 1.0, -6.5), 0.3, 46], // la puerta de chapa y sus bisagras
    [T.ti3, V(2.0, 1.8, -1.45), V(2.6, 1.0, -6.5), 0.3, 46],
    [T.ensena + 0.2, V(0.3, 1.85, -1.9), V(0.6, 1.05, -6.4), 0.3, 46],  // vuelve a la puerta que humea, por la izquierda
    [T.a - 0.3, V(-0.75, 1.98, -1.75), V(0.5, 1.1, -6.3), -0.2, 46],   // se ve la garra junto a la cerradura
    [T.c + 0.5, V(-0.9, 2.0, -1.6), V(0.48, 1.1, -6.3), -0.2, 46],
    [T.compartir + 0.4, V(0.2, 3.1, 0.3), V(0.1, 1.2, -6.3), 0.0, 47],
    [T.end - 1.0, V(1.2, 7.6, 5.2), V(0.3, 1.3, -6.0), 0.0, 48],
    [T.end + 1.5, V(1.4, 8.5, 6.0), V(0.3, 1.4, -6.0), 0.0, 48],
  ];
}
function hermite(t, get) {
  const K = KEYS, n = K.length;
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, u = (t - t0) / h;
  const sl = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return get(K[b]).clone().sub(get(K[a])).multiplyScalar(1 / (K[b][0] - K[a][0])); };
  const p0 = get(K[i]), p1 = get(K[i + 1]), m0 = sl(i).multiplyScalar(h), m1 = sl(i + 1).multiplyScalar(h);
  if (u < 0) return p0.clone().addScaledVector(m0, u);
  if (u > 1) return p1.clone().addScaledVector(m1, u - 1);
  const u2 = u * u, u3 = u2 * u;
  return p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(m0, u3 - 2 * u2 + u).addScaledVector(p1, -2 * u3 + 3 * u2).addScaledVector(m1, u3 - u2);
}
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
function camVec(t) {
  const P = hermite(t, k => k[1]), Fo = hermite(t, k => k[2]), s = hermite(t, k => V(k[3], k[4], 0));
  return apunta(P, Fo, s.x, s.y);
}

// ------------------------------------------------------------------ animación de la escena
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
function animar(t) {
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); }); if (LUZAZUL) LUZAZUL.intensity = 8 * Math.max(f, f2 * 0.6);
  if (BRILLO) BRILLO.emissiveIntensity = 0.55 + 0.35 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1);
  if (VENT) VENT.uniforms.t.value = t;
  animaB1(t);
  animaB2(t);
}

// ------------------------------------------------------------------ LAS LUPAS (render a textura, en un círculo)
// 1 · la Halligan, en una escena aparte (en el suelo, la cámara gira despacio);
// 2 · las bisagras de la puerta de chapa y 3 · el canto de la puerta que humea: la MISMA escena, con una cámara cercana.
const LS = new THREE.Scene(), LC = new THREE.PerspectiveCamera(30, 1, 0.01, 20), LC2 = new THREE.PerspectiveCamera(50, 1, 0.02, 200);
let RT = null, DISCO = null, LHAL = null;
const LUPA = { cx: 540, cy: 800, r: 265 };
function buildLupa() {
  const RS = Math.round(640 * PRX);
  RT = new THREE.WebGLRenderTarget(RS, RS, { type: THREE.HalfFloatType, samples: 4 });
  DISCO = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ map: RT.texture, toneMapped: true, fog: false, transparent: true, depthTest: false, depthWrite: false }));
  DISCO.renderOrder = 1e6; DISCO.visible = false; DISCO.frustumCulled = false; DISCO.name = 'lupa'; DISCO.raycast = () => {}; cam.add(DISCO);
  LS.environment = scene.environment; LS.environmentRotation.copy(scene.environmentRotation); LS.environmentIntensity = 0.9;
  LS.background = new THREE.Color(0x2a2e33);
  const LUZL = new THREE.DirectionalLight(0xfff3e4, 3.3); LUZL.position.set(-0.6, 1.3, 0.7); LUZL.castShadow = true; LUZL.shadow.mapSize.set(1024, 1024);
  const c = LUZL.shadow.camera; c.left = c.bottom = -0.6; c.right = c.top = 0.6; c.near = 0.1; c.far = 4; LUZL.shadow.bias = -0.0003; LUZL.shadow.normalBias = 0.002; LUZL.shadow.radius = 4;
  LS.add(LUZL); LS.add(LUZL.target);
  const suelo = R.pbr('acera', { rep: [1, 1], color: 0xe2ddd4, rough: 0.95 });
  const p = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), 0.9), suelo); p.receiveShadow = true; LS.add(p);
  LHAL = makeHalligan(); LHAL.rotation.set(0, 0.75, -Math.PI / 2); LHAL.position.set(0.02, 0.026, 0.0); LS.add(LHAL);
}
function animaLupa1(t) {
  const k = pr(t, TL.lupa1a, TL.lupa1b - TL.lupa1a), ang = mx(-0.28, 0.22, k);
  LC.position.set(Math.sin(ang) * 0.4, 0.86, Math.cos(ang) * 0.4); LC.lookAt(0, 0, 0); LC.fov = 48; LC.updateProjectionMatrix(); LC.updateMatrixWorld();
}
function camLupa2(t) {      // las bisagras (a la derecha de la puerta de chapa): de lado y algo de frente
  const k = pr(t, TL.lupa2a, TL.lupa2b - TL.lupa2a);
  LC2.position.set(HINGE_X + mx(0.26, 0.2, k), SY + 1.12, FZ + mx(0.46, 0.4, k)); LC2.lookAt(HINGE_X - 0.015, SY + 1.05, HINGE_Z);
  LC2.fov = 44; LC2.updateProjectionMatrix(); LC2.updateMatrixWorld();
}
function camLupa3(t) {      // el canto de las bisagras de la puerta que humea: no se ve ninguna
  const k = pr(t, TL.lupa3a, TL.lupa3b - TL.lupa3a), xL = DX - DW / 2;
  LC2.position.set(xL - mx(0.6, 0.5, k), SY + 1.05, FZ + mx(1.4, 1.25, k)); LC2.lookAt(xL + 0.1, SY + 1.05, FZ + 0.03);
  LC2.fov = 64; LC2.updateProjectionMatrix(); LC2.updateMatrixWorld();
}
function lupaActiva(t) {
  if (t > TL.lupa1a && t < TL.lupa1b) return { n: 1, a: TL.lupa1a, b: TL.lupa1b };
  if (t > TL.lupa2a && t < TL.lupa2b) return { n: 2, a: TL.lupa2a, b: TL.lupa2b };
  if (t > TL.lupa3a && t < TL.lupa3b) return { n: 3, a: TL.lupa3a, b: TL.lupa3b };
  return null;
}
const escLupa = (t, L) => bk(pr(t, L.a, 0.45)) * (1 - e2(pr(t, L.b - 0.3, 0.3)));
function ponDisco(r) {
  const d = 1.0, hh = d * Math.tan(cam.fov * Math.PI / 360), ww = hh * cam.aspect;
  DISCO.position.set((LUPA.cx / W2 * 2 - 1) * ww, (1 - LUPA.cy / H2 * 2) * hh, -d);
  const s = r / (H2 / 2) * hh; DISCO.scale.set(s, s, 1); DISCO.quaternion.identity();
}

// ------------------------------------------------------------------ fotograma
const _mm = new THREE.Matrix4();
function update(t) {
  animar(t);
  const v = (window.CAM_OVR && window.CAM_OVR(t, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _mm.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_mm);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (DISCO) DISCO.visible = false;
}
let LUPAS = null;
function render3D(t) {
  update(t);
  HUMO.set(t, cam);
  LUPAS = null;
  const L = window.SIN_TEXTOS ? null : lupaActiva(t);
  if (L) {
    const s0 = escLupa(t, L), aL = win(t, L.a, L.b);
    if (aL > 0.01 && s0 > 0.02) {
      renderer.setRenderTarget(RT);
      if (L.n === 1) { animaLupa1(t); renderer.render(LS, LC); }
      else { (L.n === 2 ? camLupa2 : camLupa3)(t); renderer.render(scene, LC2); }
      renderer.setRenderTarget(null);
      ponDisco((LUPA.r - 5) * s0); DISCO.visible = true; DISCO.material.opacity = cl(aL * 1.2);
      LUPAS = { ...L, s0, aL, C: L.n === 1 ? LC : LC2 };
    }
  }
  renderer.render(scene, cam);
  DISCO.visible = false;
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
function proj(v, C = cam) { const p = v.clone().project(C); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1, nx: p.x, ny: p.y }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function captions(t) {
  const C = [
    [['SALE', 'HUMO', 'POR', 'DEBAJO'], ['HUMO', 'DEBAJO'], T.sale - 0.1, T.sabes - 0.1, RED2],
    [['¿PARA', 'QUÉ', 'SIRVE?'], ['SIRVE?'], T.sabes - 0.1, T.halligan - 0.1, CYAN2],
    [['LA', 'BARRA', 'HALLIGAN'], ['HALLIGAN'], T.halligan - 0.1, T.para2 - 0.1, GOLD2],
    [['PARA', 'ABRIR', 'ESA', 'PUERTA'], ['ABRIR'], T.para2 - 0.1, T.pero - 0.1, GOLD2],
    [['MIRA', 'LAS', 'BISAGRAS'], ['BISAGRAS'], T.pero - 0.1, T.si3 - 0.1, CYAN2],
    [['BISAGRAS', 'A', 'LA', 'VISTA', '→', 'ABRE', 'HACIA', 'TI'], ['HACIA', 'TI'], T.si3 - 0.1, T.esta - 0.1, GOLD2],
    [['¿HACIA', 'DÓNDE', 'ABRE?'], ['ABRE?'], T.esta - 0.1, T.c + 0.4, GOLD2],
    [['💬', 'COMENTA', 'TU', 'LETRA'], ['LETRA'], T.c + 0.4, T.compartir - 0.1, GOLD2],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col, 100);
  // la toma empieza en «Sale humo…» (sin «Si quieres ser bombero»): la frase que segmenta va escrita encima, el primer segundo y medio
  punchText(['SI', 'QUIERES', 'SER', 'BOMBERO'], ['BOMBERO'], win(t, -1, 1.7), TY - 165, GOLD2, 100);
}
function rotulo(a, world, dx, dy, ymin, dibuja, xmax = 880, ymax = 1330, xmin = 200) {
  if (a <= 0.01 || !world) return null;
  const p = proj(world); if (!p.ok) return null;
  const bx = cl(p.x + dx, xmin, xmax), by = cl(p.y + dy, ymin, ymax);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke();
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  dibuja(bx, by); g.restore(); return { x: bx, y: by };
}
function caja2D(x, y, w, h, col) { rr(x - w / 2, y - h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); }
function pastilla(x, y, texto, colFondo, colTexto, px = 46) {
  g.font = `400 ${px}px Bebas`; const wt = g.measureText(texto).width + 48;
  rr(x - wt / 2, y - px * 0.66, wt, px * 1.3, 16); g.fillStyle = colFondo; g.fill();
  txt(texto, x, y + px * 0.37, px, colTexto, 400, 'center', 'Bebas');
}
function etiqueta(x, y, lab, col, px = 66) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(lab).width; caja2D(x, y, tw + 70, px * 1.42, col); txt(lab, x, y + px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); }
// flecha en arco en el mundo (la que dibuja la hoja al abrirse): eje de giro (x, z), radio, ángulos
function arco3D(a, eje, r, y, ang0, ang1, col, punta = true) {
  if (a <= 0.01) return null;
  const P = []; for (let i = 0; i <= 24; i++) { const an = mx(ang0, ang1, i / 24); const w = V(eje.x - r * Math.cos(an), y, eje.z + r * Math.sin(an)); const p = proj(w); if (!p.ok) return null; P.push(p); }
  g.save(); g.globalAlpha = cl(a); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [lw, c] of [[16, 'rgba(8,10,14,0.85)'], [9, col]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); }
  if (punta) { const p1 = P[P.length - 1], p0 = P[P.length - 3], an = Math.atan2(p1.y - p0.y, p1.x - p0.x); g.fillStyle = col; g.beginPath(); g.moveTo(p1.x + Math.cos(an) * 30, p1.y + Math.sin(an) * 30); g.lineTo(p1.x + Math.cos(an + 2.3) * 26, p1.y + Math.sin(an + 2.3) * 26); g.lineTo(p1.x + Math.cos(an - 2.3) * 26, p1.y + Math.sin(an - 2.3) * 26); g.closePath(); g.fill(); }
  g.restore(); return P[P.length - 1];
}
function etiquetas(t) {
  // ¡HAY ALGUIEN DENTRO! (la ventana)
  rotulo(win(t, T.hay - 0.1, T.sabes - 0.15), V(WX, WY0 + WH * 0.55, FZ + 0.1), -60, -330, 640, (x, y) => {
    const s = bk(pr(t, T.hay - 0.1, 0.4)); g.save(); g.translate(x, y); g.scale(s, s);
    g.font = '400 80px Bebas'; const tw = g.measureText('¡HAY ALGUIEN DENTRO!').width; rr(-tw / 2 - 34, -54, tw + 68, 108, 24); g.fillStyle = RED2; g.fill();
    txt('¡HAY ALGUIEN DENTRO!', 0, 28, 80, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }, 730, 1250, 350);
  // el humo, por debajo de la puerta
  rotulo(win(t, T.humo - 0.1, T.hay - 0.15), V(DX + 0.1, SY + 0.12, FZ + 0.2), 200, -150, 640, (x, y) => etiqueta(x, y, 'HUMO', '#B9BEC6', 64), 900, 1300);
  // las tres bisagras, a la vista (anillos dorados en la vista principal)
  { const a = win(t, T.bisagras - 0.05, T.esta - 0.2);
    if (a > 0.01) HINGE_Y.forEach((y, i) => { const kk = e2(pr(t, T.bisagras - 0.05 + i * 0.12, 0.3)); const p = proj(V(HINGE_X, y, HINGE_Z)); if (!p.ok || kk <= 0.01 || p.y > 1370 || Math.hypot(p.x - LUPA.cx, p.y - LUPA.cy) < LUPA.r + 20) return;
      g.save(); g.globalAlpha = a * kk; g.strokeStyle = GOLD2; g.lineWidth = 6; g.beginPath(); g.arc(p.x, p.y, 26 * bk(kk), 0, 7); g.stroke(); g.restore(); }); }
  // la puerta de chapa se abre hacia ti (el arco que hace el canto libre, hacia la calle)
  { const a = win(t, T.abre3 - 0.15, T.esta - 0.15);
    const fin = arco3D(a, V(HINGE_X, 0, HINGE_Z), MW * 0.92, SY + 1.35, 0.05, 1.05, GOLD2);
    if (fin && a > 0.01) { g.save(); g.globalAlpha = a; etiqueta(cl(fin.x - 40, 200, 880), cl(fin.y + 80, 640, 1250), 'HACIA TI', GOLD2, 70); g.restore(); } }
}
// las lupas en 2D: el anillo, el hilo y lo de cada una
function lupa2D(t) {
  const L = LUPAS; if (!L) return;
  const { cx, cy, r: RL } = LUPA, s0 = L.s0, a = L.aL, R0 = (RL - 5) * s0;
  const enLupa = w => { const p = w.clone().project(L.C); return { x: cx + p.x * R0, y: cy - p.y * R0 }; };
  // hilo hacia lo que se amplía (en la escena principal)
  const ref = L.n === 2 ? V(HINGE_X, SY + 1.05, HINGE_Z) : L.n === 3 ? V(DX - DW / 2, SY + 1.05, FZ + 0.03) : HAL.localToWorld(V(0, 0, 0.1));
  const pw = proj(ref);
  g.save(); g.globalAlpha = a;
  if (pw.ok && Math.hypot(pw.x - cx, pw.y - cy) > R0 + 40) { const ang = Math.atan2(pw.y - cy, pw.x - cx); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + Math.cos(ang) * R0, cy + Math.sin(ang) * R0); g.lineTo(pw.x, pw.y); g.stroke(); g.beginPath(); g.arc(pw.x, pw.y, 18, 0, 7); g.stroke(); }
  g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.lineWidth = 12; g.strokeStyle = '#F4F6F8'; g.stroke();
  if (L.n === 1) {
    LHAL.updateMatrixWorld(true);
    const cab = enLupa(LHAL.localToWorld(LHAL.userData.cabeza.clone())), cen = enLupa(LHAL.localToWorld(V(0, 0, -0.05)));
    const items = [['PICO', LHAL.userData.pico, T.barra - 0.05, GOLD2, cab], ['PARTE PLANA', LHAL.userData.plana, T.barra + 0.3, CYAN2, cab], ['GARRA', LHAL.userData.garra, T.halligan - 0.05, RED2, cen]];
    for (const [lab, lp, t0, col, o] of items) {
      const k = e2(pr(t, t0, 0.3)); if (k <= 0.01) continue;
      const p = enLupa(LHAL.localToWorld(lp.clone())), an = Math.atan2(p.y - o.y, p.x - o.x);
      const lx = cl(p.x + Math.cos(an) * 120, 180, 900), ly = cl(p.y + Math.sin(an) * 110, 590, 1030);
      g.save(); g.globalAlpha = a * k; g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, 13, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(lx, ly); g.stroke(); etiqueta(lx, ly, lab, col, 58); g.restore();
    }
  } else if (L.n === 2) {
    const kk = e2(pr(t, T.bisagras - 0.05, 0.3));
    if (kk > 0.01) { const p = enLupa(V(HINGE_X, SY + 1.05, HINGE_Z)); g.save(); g.globalAlpha = a * kk; g.strokeStyle = GOLD2; g.lineWidth = 8; g.beginPath(); g.ellipse(p.x, p.y, 70 * bk(kk), 140 * bk(kk), 0, 0, 7); g.stroke(); g.restore(); }
  } else {
    const p = enLupa(V(DX - DW / 2, SY + 1.05, FZ + 0.03)), kq = e2(pr(t, T.ensena - 0.1, 0.35));
    if (kq > 0.01) { const ss = bk(kq); g.save(); g.globalAlpha = a * kq; g.translate(cl(p.x, cx - R0 * 0.6, cx + R0 * 0.6), cy - 20); g.scale(ss, ss);
      g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fillStyle = GOLD2; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0A0C10'; g.stroke();
      txt('?', 0, 32, 96, '#0A0C10', 400, 'center', 'Bebas'); g.restore();
      g.save(); g.globalAlpha = a * kq; pastilla(cx, cy + R0 + 52, 'NO SE VEN BISAGRAS', '#F4F6F8', '#0A0C10', 56); g.restore(); }
  }
  g.restore();
}
// LAS OPCIONES (tarjetas, debajo de la escena; los subtítulos van arriba)
const LETC = { A: '#2DD4BF', B: '#FF8A3D', C: '#F0457A' };
function card(y, L, text, a) {
  if (a <= 0.01) return;
  const s = 0.8 + 0.2 * bk(cl(a)), w = 900, h = 104;
  g.save(); g.globalAlpha = cl(a); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 66, 0, 42, 0, 7); g.fillStyle = LETC[L]; g.fill();
  txt(L, -w / 2 + 66, 21, 62, '#0A0C10', 400, 'center', 'Bebas');
  g.font = '400 60px Bebas'; const tw = g.measureText(text).width, px = tw > w - 170 ? Math.floor(60 * (w - 170) / tw) : 60;
  txt(text, -w / 2 + 132, 22, px, '#F4F6F8', 400, 'left', 'Bebas');
  g.restore();
}
function velo(t) {
  const a = e2(pr(t, T.descripcion - 0.15, 0.45)); if (a <= 0) return;
  g.save(); g.globalAlpha = a; const sg = g.createLinearGradient(0, 0, 0, H2);
  sg.addColorStop(0, 'rgba(4,6,9,0.5)'); sg.addColorStop(0.45, 'rgba(4,6,9,0.72)'); sg.addColorStop(1, 'rgba(4,6,9,0.62)');
  g.fillStyle = sg; g.fillRect(0, 0, W2, H2); g.restore();
}
// LA VENTA: la página del temario (herramientas: la barra Halligan) → ÉLITE BOMBEROS → 75 €/mes, todo en PDF
function temario(t) {
  const a = win(t, T.descripcion - 0.1, T.end + 1) * (1 - e2(pr(t, T.marca - 0.25, 0.4)));
  if (a <= 0.01) return;
  const s = 0.75 + 0.25 * bk(pr(t, T.descripcion - 0.1, 0.5));
  g.save(); g.globalAlpha = a;
  txt('ESTO Y MUCHO MÁS', 540, 640, 92, GOLD2, 400, 'center', 'Bebas');
  g.translate(540, 1100); g.rotate(-0.035); g.scale(s, s);
  const w = 640, h = 760;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; rr(-w / 2, -h / 2, w, h, 18); g.fillStyle = '#F7F5EF'; g.fill(); g.shadowBlur = 0;
  rr(-w / 2, -h / 2, w, 92, 18); g.fillStyle = '#20252C'; g.fill(); g.fillRect(-w / 2, -h / 2 + 60, w, 32);
  txt('TEMARIO · HERRAMIENTAS', -w / 2 + 36, -h / 2 + 62, 42, '#FFFFFF', 400, 'left', 'Bebas');
  g.fillStyle = '#D23A2A'; rr(w / 2 - 110, -h / 2 + 22, 80, 48, 8); g.fill(); txt('PDF', w / 2 - 70, -h / 2 + 58, 36, '#FFFFFF', 400, 'center', 'Bebas');
  txt('BARRA HALLIGAN', -w / 2 + 36, -h / 2 + 170, 64, '#1E232A', 400, 'left', 'Bebas');
  const linea = (y, f) => { g.fillStyle = '#C9C6BE'; rr(-w / 2 + 36, y, (w - 72) * f, 14, 7); g.fill(); };
  [0.95, 0.88, 0.6].forEach((f, i) => linea(-h / 2 + 205 + i * 34, f));
  const kb = e2(pr(t, T.mucho - 0.15, 0.4));
  { const by = -h / 2 + 330, bh = 290; rr(-w / 2 + 26, by, w - 52, bh, 16); g.fillStyle = `rgba(255,200,61,${0.25 + 0.55 * kb})`; g.fill(); g.lineWidth = 5; g.strokeStyle = '#E2A21F'; g.stroke();
    txt('PALANCA, CORTE,', 0, by + 72, 56, '#1E232A', 400, 'center', 'Bebas');
    txt('GOLPE Y PERFORACIÓN', 0, by + 142, 56, '#1E232A', 400, 'center', 'Bebas');
    txt('PICO · PARTE PLANA · GARRA', 0, by + 230, 50, '#7A4E00', 400, 'center', 'Bebas'); }
  [0.9, 0.97, 0.7, 0.93, 0.5].forEach((f, i) => linea(-h / 2 + 650 + i * 22, f));
  g.restore();
}
function venta(t) {
  const a = pr(t, T.marca - 0.1, 0.35);
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const hg = g.createRadialGradient(540, 860, 50, 540, 860, 620); hg.addColorStop(0, 'rgba(255,122,47,0.4)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.fillRect(0, 300, W2, 1200);
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.1, 0.55)));
  g.save(); g.translate(540, 820); g.scale(s, s);
  g.font = '400 132px Bebas'; const tw = g.measureText('ÉLITE BOMBEROS').width, pw = tw + 100, ph = 200;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.shadowColor = 'rgba(255,122,47,0.9)'; g.shadowBlur = 60; g.fill(); g.shadowBlur = 0;
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, 48, 132, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  const la = e2(pr(t, T.marca + 0.5, 0.4)); g.globalAlpha = a * la;
  txt('Temario resumido, organizado y actualizado.', 540, 1010 + 20 * (1 - la), 46, '#EEF2F6', 800, 'center');
  const pa = pr(t, T.prueba - 0.05, 0.45);
  if (pa > 0) {
    const ps = bk(pa); g.globalAlpha = a * cl(pa * 2);
    g.save(); g.translate(540, 1190); g.scale(ps, ps);
    rr(-300, -86, 600, 172, 86); g.fillStyle = '#FF7A2F'; g.shadowColor = 'rgba(255,122,47,0.8)'; g.shadowBlur = 40; g.fill(); g.shadowBlur = 0;
    txt('75 €/MES', 0, 40, 120, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
    const kp = e2(pr(t, T.prueba + 0.55, 0.4)); g.globalAlpha = a * kp;
    g.save(); g.translate(540, 1370);
    g.font = '400 60px Bebas'; const lt = 'TODO EL TEMARIO EN PDF · DESDE EL MINUTO 1', wt = g.measureText(lt).width, w = wt + 150;
    rr(-w / 2, -56, w, 112, 28); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 4; g.strokeStyle = GOLD2; g.stroke();
    g.fillStyle = '#D23A2A'; rr(-w / 2 + 28, -34, 64, 68, 8); g.fill(); txt('PDF', -w / 2 + 60, 12, 30, '#FFFFFF', 400, 'center', 'Bebas');
    txt(lt, 40, 21, 60, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
    g.globalAlpha = a * pr(t, T.prueba + 0.95, 0.4);
    txt('elitebomberos.com · enlace en la bio', 540, 1500, 42, '#D5DBE4', 700, 'center');
  }
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    captions(t);
    etiquetas(t);
    lupa2D(t);
    const q1 = T.compartir - 0.2;
    card(1062, 'A', 'HACIA TI', win(t, T.a - 0.05, q1));
    card(1177, 'B', 'HACIA DENTRO', win(t, T.b - 0.05, q1));
    card(1292, 'C', 'NO SE SABE', win(t, T.c - 0.05, q1));
    share(t);
    velo(t);
    temario(t);
    venta(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.2); };
window.DBG = { scene, cam, THREE, update, get T() { return T; }, get TL() { return TL; }, get E() { return E; }, get personas() { return [B1, B2, ...CUR]; }, KEYS: () => KEYS, camVec, LS, LC, LC2, get HAL() { return HAL; } };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    setupTimes();
    await build();
    buildLupa();
    await R.listo();
    setupCamara();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
    console.log('SOL', E.dir.x.toFixed(3), E.dir.y.toFixed(3), E.dir.z.toFixed(3));
  } catch (e) { window.failed = 'halligan: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
