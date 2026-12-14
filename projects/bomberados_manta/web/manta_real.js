// «¿Por qué ponemos una manta encima del cable del cabrestante?» — CURIOSIDAD del cabrestante (Adrián, Élite Bomberos;
// Notion «VIERNES 11»): «Siempre deberemos colocar algo con cierto peso (una manta) sobre el cable, para que, en caso de
// rotura, caiga al suelo y neutralice el efecto látigo». SOLO eso (regla de Javi, 14 dic): la carretera del vídeo del
// cabrestante, de día; la autobomba tira con el cabrestante delantero del coche de morro en la cuneta. Sin personas, sin
// curiosos, sin coches parados, sin historia.
//  1 · la manta sobre el cable tenso y el «?»; CABLE y CABRESTANTE al oírlos;
//  2 · la manta se levanta y cae sobre el cable (ALGO CON PESO: el cable se hunde con ella); SOBRE EL CABLE · UNA MANTA;
//  3 · el cable se rompe junto al coche y la manta lo lleva al suelo; el fantasma rojo (SIN MANTA) da el latigazo y queda
//      tachado (EFECTO LÁTIGO) frente a CON MANTA ✓; 4 · ¿lo sabías? SÍ / NO; 5–7 · la venta con las frases de Adrián.
// Sin desenfoque, sin estelas, sin brillos; la cámara no para (una curva Hermite). Nada atraviesa nada. Todo es función de t.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeEV } from './coche_ev.js';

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
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm2 = (x, y) => 0.55 * vn(x * 1.7, y * 1.7) + 0.3 * vn(x * 4.1 + 3.1, y * 4.1 + 1.7) + 0.15 * vn(x * 9.3 + 7.7, y * 9.3 + 2.9);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const CACHE = new URL('../../../bomberados/plantillas/realismo/cache/', import.meta.url).href;
const imagen = src => new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ko(new Error('no carga ' + src)); i.src = src; });
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.92 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 700);

// ------------------------------------------------------------------ el mundo
// Marco: la carretera a lo largo de X (calzada |z| ≤ 3,3, arcén de grava hasta 4,1). En +Z, la cuneta: talud que baja
// 1,1 m, fondo y el campo; en −Z, una cuneta pequeña y una ladera que sube (con la línea de postes de la luz).
// El coche iba hacia +X por su carril (z > 0), se fue a la derecha y quedó de morro en el fondo de la cuneta, con la
// cola arriba, junto al arcén. La autobomba, en la calzada detrás de él, le tira por la cola con el cabrestante.
const RH = 3.3, DB = -1.1;
const HD = V(0.643, 0, 0.766).normalize();          // hacia dónde mira el coche (en planta)
const PSI_T = -0.349;                               // giro de la autobomba (mira a +X, 20° hacia la cuneta)
const DCAB = 3.0;                                   // cable fuera (en planta), del rodillo a la argolla del coche
// el cabrestante en el marco de la autobomba (delante, debajo del parachoques)
const WIN = { x: 4.40, y: 0.42, rc: 0.06, d: 0.014, capas: 5, len: 0.30, rf: 0.162 };
const RWOUND = WIN.rc + WIN.capas * WIN.d;          // radio del cable enrollado (5 capas)
const FL_LOC = V(4.64, WIN.y - RWOUND + WIN.d * 0.5 + 0.007, 0.0715);   // por donde sale el cable del guiacabos (rodillo de abajo)
const DEP_LOC = V(WIN.x, WIN.y - (RWOUND - WIN.d * 0.5), 0.06);         // por donde sale del tambor (por abajo)
const EYE_LOC = V(-2.29, 0.37, 0.30);               // la argolla de remolque del coche (en su marco)
function hT(x, z) {
  if (z >= RH) {
    const s = z - RH;
    let y = -0.04 * sm(0, 0.9, s) - 1.06 * sm(1.1, 3.0, s) + 0.9 * sm(3.6, 5.2, s);
    y += 0.03 * (fbm2(x * 1.3, z * 1.3) - 0.5) * sm(0.9, 1.5, s);
    y += sm(5.2, 9, s) * (0.35 * (fbm2(x * 0.045, z * 0.045) - 0.5) + 0.05 * (fbm2(x * 0.6, z * 0.6) - 0.5));
    y += 2.6 * sm(22, 85, z) * (0.6 + 0.4 * fbm2(x * 0.02, 1.3));
    return y;
  }
  if (z <= -RH) {
    const s = -z - RH;
    let y = -0.04 * sm(0, 0.6, s) - 0.3 * sm(0.6, 1.3, s) + 0.3 * sm(1.5, 2.1, s) + 1.4 * sm(2.1, 7.0, s);
    y += 0.03 * (fbm2(x * 1.3, z * 1.3) - 0.5) * sm(0.6, 1.2, s);
    y += sm(4, 9, s) * (0.4 * (fbm2(x * 0.05, z * 0.05) - 0.5) + 0.05 * (fbm2(x * 0.6, z * 0.6) - 0.5));
    y += 4.5 * sm(12, 75, s) * (0.5 + 0.5 * fbm2(x * 0.02, 3.1));
    return y;
  }
  return 0;
}
let E, AB, EV, B1, B2, WG, DRUM, CABLE = null, HOOK, MANDO, OTROS = [];
const CUR = [];
let AZUL = [], LUZAZUL = null, CARPOSE = null, EYE = V(), FLW = V(), TC = V(), FWD = V(), SIDE = V(), CARMID = V(), WINW = V(), MOTW = V();
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
const add3 = (geo, m, padre, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };

// ------------------------------------------------------------------ terreno (malla con más detalle cerca de la cuneta)
function lin(a, b, n) { const L = []; for (let i = 0; i < n; i++) L.push(a + (b - a) * i / (n - 1)); return L; }
function malla(xs, zs, fy, mat, uvm = 3, colorF = null) {
  const NX = xs.length, NZ = zs.length, pos = new Float32Array(NX * NZ * 3), uv = new Float32Array(NX * NZ * 2), col = colorF ? new Float32Array(NX * NZ * 3) : null, idx = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = xs[i], z = zs[j], y = fy(x, z);
    pos.set([x, y, z], k * 3); uv.set([x / uvm, z / uvm], k * 2);
    if (col) col.set(colorF(x, z, y), k * 3);
  }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  // las normales deben mirar arriba (el orden de los triángulos depende del sentido de zs)
  const n = geo.attributes.normal; let up = 0; for (let k = 0; k < n.count; k += 97) up += n.getY(k);
  if (up < 0) { for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } geo.setIndex(idx); geo.computeVertexNormals(); }
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; scene.add(m); return m;
}
const XS = [...lin(-160, -32, 40), ...lin(-31.75, 31.75, 255), ...lin(32, 160, 40)];
// distancia de un punto (planta) a un segmento
function dSeg(px, pz, ax, az, bx, bz) { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz, k = cl(((px - ax) * vx + (pz - az) * vz) / L2); return Math.hypot(px - ax - vx * k, pz - az - vz * k); }
let RODADAS = [];
function colorCampo(x, z, y) {
  const s = Math.abs(z) - RH, f = fbm2(x * 0.35, z * 0.35), g = fbm2(x * 0.08 + 5, z * 0.08);
  let r = 0.6 + 0.16 * (f - 0.5), gg = 0.66 + 0.15 * (f - 0.5), b = 0.46 + 0.12 * (f - 0.5);
  { const v = sm(0.35, 0.65, fbm2(x * 0.05 + 11, z * 0.05)); r *= 1 - 0.12 * v; gg *= 1 + 0.06 * v; b *= 1 - 0.1 * v; }
  // el fondo de la cuneta, más húmedo: más verde y oscuro
  const hum = z > 0 ? sm(-0.55, -1.0, y) : sm(-0.15, -0.3, y) * 0.6;
  r *= 1 - 0.25 * hum; gg *= 1 - 0.06 * hum; b *= 1 - 0.28 * hum;
  // manchas de tierra en los taludes y alguna de hierba más verde en el campo
  const tierra = sm(0.62, 0.78, g) * sm(0.8, 1.6, s);
  r = mx(r, r * 1.02, tierra); gg = mx(gg, gg * 0.86, tierra); b = mx(b, b * 0.78, tierra);
  // las rodadas del coche en el talud (tierra removida)
  for (const [ax, az, bx, bz] of RODADAS) { const d = dSeg(x, z, ax, az, bx, bz), k = 1 - sm(0.07, 0.17, d); if (k > 0) { r *= 1 - 0.42 * k; gg *= 1 - 0.47 * k; b *= 1 - 0.5 * k; } }
  return [r, gg, b];
}

// ------------------------------------------------------------------ la pose del coche sobre el terreno (4 ruedas)
function poseCoche(cx, cz, hd) {
  let n = V(0, 1, 0), y = 0; const f = V(), r = V();
  for (let it = 0; it < 40; it++) {
    f.copy(hd).addScaledVector(n, -hd.dot(n)).normalize(); r.crossVectors(f, n).normalize();
    const P = [];
    for (const ax of [1.4, -1.4]) for (const sz of [0.77, -0.77]) { const p = V(cx, y, cz).addScaledVector(f, ax).addScaledVector(r, sz); P.push(V(p.x, hT(p.x, p.z), p.z)); }
    const c = P.reduce((a, b) => a.add(b), V()).multiplyScalar(0.25);
    n = P[0].clone().sub(P[3]).cross(P[1].clone().sub(P[2])).normalize(); if (n.y < 0) n.negate();
    y = c.y - (n.x * (cx - c.x) + n.z * (cz - c.z)) / n.y;
  }
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, n, r));
  return { pos: V(cx, y, cz), q, f: f.clone(), n: n.clone(), r: r.clone() };
}

// ------------------------------------------------------------------ texturas
function texCable() {      // cordones del cable de acero (franjas en diagonal), en gris para multiplicar el color
  const c = lienzo(128, 64), x = c.getContext('2d');
  x.fillStyle = '#8c8f92'; x.fillRect(0, 0, 128, 64);
  for (let i = -4; i < 12; i++) {
    const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
    g.addColorStop(0, '#5d6064'); g.addColorStop(0.45, '#d7dade'); g.addColorStop(1, '#55585c');
    x.fillStyle = g; x.beginPath(); x.moveTo(i * 16, 64); x.lineTo(i * 16 + 16, 64); x.lineTo(i * 16 + 16 + 32, 0); x.lineTo(i * 16 + 32, 0); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function recorte(dif, alf, x0, y0, w, h) {
  const c1 = lienzo(w, h), c2 = lienzo(w, h), a = c1.getContext('2d', { willReadFrequently: true }), b = c2.getContext('2d', { willReadFrequently: true });
  a.drawImage(dif, x0, y0, w, h, 0, 0, w, h); b.drawImage(alf, x0, y0, w, h, 0, 0, w, h);
  const D = a.getImageData(0, 0, w, h), A = b.getImageData(0, 0, w, h).data;
  for (let i = 0; i < w * h; i++) D.data[i * 4 + 3] = A[i * 4];
  a.putImageData(D, 0, 0); return c1;
}
async function texHierba() {
  const [gd, ga] = await Promise.all(['grass_medium_01_dry_diff_2k', 'grass_medium_01_Alpha_2k'].map(n => imagen(`${CACHE}ph/extra/${n}.jpg`)));
  const Hc = lienzo(1024, 512), y = Hc.getContext('2d');
  const matas = [[402, 1540, 618, 259], [1201, 1550, 499, 210], [61, 1784, 351, 246], [1181, 1772, 436, 260]];
  matas.forEach(([mx0, my0, w, h], k) => {
    const c = recorte(gd, ga, mx0, my0, w, h), cx = (k % 2) * 512, cy = Math.floor(k / 2) * 256;
    const s = Math.min(500 / w, 250 / h); y.drawImage(c, cx + 256 - w * s / 2, cy + 254 - h * s, w * s, h * s);
  });
  { const D = y.getImageData(0, 0, 1024, 512), d = D.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 150; d[i + 1] = 125; d[i + 2] = 85; }
    y.putImageData(D, 0, 0); }
  const t = new THREE.CanvasTexture(Hc); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ------------------------------------------------------------------ hierba: matas (dos planos cruzados) instanciadas, con viento
const VIENTO = { value: 0 };
async function makeHierba() {
  const tex = await texHierba();
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.92 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uViento = VIENTO;
    sh.vertexShader = 'uniform float uViento;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 o = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float h = max(position.y, 0.0) * 2.0, ph = o.x * 0.61 + o.z * 0.47;
        float w = sin(uViento * 1.9 + ph) * 0.6 + sin(uViento * 3.7 + ph * 1.7) * 0.25;
        transformed.x += w * 0.07 * h * h; transformed.z += w * 0.03 * h * h; }`);
  };
  const geos = [0, 1, 2, 3].map(k => {
    const u0 = (k % 2) * 0.5, v1 = 1 - Math.floor(k / 2) * 0.5, v0 = v1 - 0.5;
    const ps = [], uv = [], id = [];
    for (let q = 0; q < 3; q++) {
      const a = q * Math.PI / 3, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, b = ps.length / 3;
      const lx = -Math.sin(a) * 0.13 * (q === 1 ? -1 : 1), lz = Math.cos(a) * 0.13 * (q === 1 ? -1 : 1);   // cada plano se inclina hacia un lado
      ps.push(-c, 0, -s, c, 0, s, c + lx, 0.47, s + lz, -c + lx, 0.47, -s + lz); uv.push(u0, v0, u0 + 0.5, v0, u0 + 0.5, v1, u0, v1); id.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
    // normales hacia arriba (la luz de la hierba no depende de hacia dónde mira el plano)
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    return g;
  });
  // dónde: cuneta (mucha), campo (menos), la otra cuneta y la ladera; nada bajo el coche ni en la calzada ni el arcén
  const rn = mulberry(77), L = [[], [], [], []];
  const dentroCoche = (x, z) => { const p = V(x, 0, z).sub(CARPOSE.pos), a = p.dot(CARPOSE.f), b = p.dot(CARPOSE.r); return Math.abs(a) < 2.35 && Math.abs(b) < 1.0; };
  const evita = [[CARMID.x, CARMID.z, 0]];
  const tries = 60000;
  for (let i = 0; i < tries; i++) {
    const norte = rn() < 0.68;
    const x = -48 + rn() * 96, z = norte ? RH + 0.55 + Math.pow(rn(), 1.6) * 34 : -(RH + 0.55 + Math.pow(rn(), 1.6) * 30);
    const s = Math.abs(z) - RH;
    let dens = norte ? (s < 0.8 ? 0.12 : s < 5.6 ? 1.0 : s < 12 ? 0.45 : 0.25) : (s < 0.7 ? 0.1 : s < 4 ? 0.6 : 0.3);
    dens *= 1 - 0.75 * sm(26, 48, Math.abs(x));
    if (rn() > dens) continue;
    if (dentroCoche(x, z)) continue;
    if (Math.hypot(x - EYE.x, z - EYE.z) < 0.45) continue;
    let lejos = true; for (const [px, pz, r0] of OCUPADO) if (Math.hypot(x - px, z - pz) < r0) { lejos = false; break; } if (!lejos) continue;
    const y = hT(x, z), k = Math.floor(rn() * 4), sc = (0.42 + rn() * 0.45) * (norte && s > 1 && s < 5.4 ? 1.25 : 1);
    L[k].push([x, y - 0.02, z, rn() * 6.283, sc, rn()]);
  }
  // matas grandes (más oscuras) sueltas por el campo
  for (let i = 0; i < 90; i++) { const x = -45 + rn() * 90, z = (rn() < 0.6 ? 1 : -1) * (RH + 6 + rn() * 28); L[Math.floor(rn() * 4)].push([x, hT(x, z) - 0.04, z, rn() * 6.283, 1.6 + rn() * 1.4, -1]); }
  const col = new THREE.Color();
  L.forEach((lst, k) => {
    const im = new THREE.InstancedMesh(geos[k], mat, lst.length); im.receiveShadow = true; im.castShadow = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    lst.forEach(([x, y, z, a, s, v], i) => {
      e.set(0, a, 0); q.setFromEuler(e); m.compose(V(x, y, z), q, V(s, s * (0.85 + 0.3 * Math.abs(Math.sin(a * 3))), s)); im.setMatrixAt(i, m);
      const hum = z > 0 ? sm(-0.5, -1.0, y) : 0;
      if (v < 0) col.setRGB(0.5, 0.56, 0.38); else col.setRGB(mx(0.78, 0.66, hum) * (0.82 + 0.28 * v), mx(0.84, 0.82, hum) * (0.82 + 0.28 * v), mx(0.6, 0.46, hum) * (0.82 + 0.28 * v));
      im.setColorAt(i, col);
    });
    im.frustumCulled = false; scene.add(im);
  });
}
const OCUPADO = [];

// ------------------------------------------------------------------ el cabrestante (en el marco de la autobomba)
let CABTEX = null;
function makeCabrestante() {
  const G = new THREE.Group();
  const negro = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.55, metalness: 0.35 });
  const gris = new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.45, metalness: 0.7 });
  const zinc = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.35, metalness: 0.9 });
  CABTEX = texCable();
  const acero = new THREE.MeshStandardMaterial({ color: 0xc9cdd1, map: CABTEX, roughness: 0.42, metalness: 0.85 });
  const T1 = CABTEX.clone(); T1.repeat.set(90, 1); T1.needsUpdate = true;
  const aceroT = new THREE.MeshStandardMaterial({ color: 0xc9cdd1, map: T1, roughness: 0.42, metalness: 0.85 });
  // la cuna (placa de montaje atornillada al chasis) y las dos barras de atado
  add3(new THREE.BoxGeometry(0.06, 0.4, 0.92), negro, G, 4.18, 0.42, 0);
  for (const [y, xo] of [[0.6, 4.3], [0.24, 4.3]]) { const b = add3(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 12), gris, G, xo, y, 0); b.rotation.x = Math.PI / 2; }
  // el tambor (gira entero): núcleo, bridas y el cable enrollado (5 capas; la de fuera, vuelta a vuelta)
  DRUM = new THREE.Group(); DRUM.position.set(WIN.x, WIN.y, 0); G.add(DRUM);
  const ejeZ = g => g.rotateX(Math.PI / 2);
  add3(ejeZ(new THREE.CylinderGeometry(RWOUND - WIN.d * 0.9, RWOUND - WIN.d * 0.9, WIN.len, 48)), new THREE.MeshStandardMaterial({ color: 0x4a4d51, roughness: 0.6, metalness: 0.7 }), DRUM);
  for (const s of [-1, 1]) {
    const b = add3(ejeZ(new THREE.CylinderGeometry(WIN.rf, WIN.rf, 0.012, 56)), zinc, DRUM, 0, 0, s * (WIN.len / 2 + 0.006));
    // tornillos de la brida (se ve que gira)
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; add3(ejeZ(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8)), gris, DRUM, Math.cos(a) * 0.115, Math.sin(a) * 0.115, s * (WIN.len / 2 + 0.015)); }
  }
  const nV = Math.floor(WIN.len / WIN.d);
  const toro = new THREE.TorusGeometry(RWOUND - WIN.d / 2, WIN.d / 2, 10, 96);
  for (let k = 0; k < nV; k++) { const o = add3(toro, aceroT, DRUM, 0, 0, -WIN.len / 2 + WIN.d / 2 + k * WIN.d + (WIN.len - nV * WIN.d) / 2); o.rotation.z = k * 0.37; }
  // el motor (a un lado) y la reductora (al otro)
  add3(ejeZ(new THREE.CylinderGeometry(0.085, 0.085, 0.27, 40)), negro, G, WIN.x, WIN.y, -(WIN.len / 2 + 0.03 + 0.135));
  add3(ejeZ(new THREE.CylinderGeometry(0.07, 0.085, 0.03, 40)), gris, G, WIN.x, WIN.y, -(WIN.len / 2 + 0.03 + 0.285));
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const al = add3(new THREE.BoxGeometry(0.012, 0.012, 0.22), negro, G, WIN.x + Math.cos(a) * 0.088, WIN.y + Math.sin(a) * 0.088, -(WIN.len / 2 + 0.03 + 0.135)); al.rotation.z = a; }
  add3(new THREE.BoxGeometry(0.22, 0.24, 0.12), negro, G, WIN.x, WIN.y, WIN.len / 2 + 0.03 + 0.06);
  add3(ejeZ(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20)), gris, G, WIN.x, WIN.y + 0.06, WIN.len / 2 + 0.03 + 0.13);   // palanca del embrague
  // la caja de control (contactores) encima, con la toma del mando
  add3(new THREE.BoxGeometry(0.2, 0.09, 0.34), negro, G, 4.37, 0.655, -0.04);
  add3(ejeZ(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 16)), gris, G, 4.37, 0.655, -0.23);
  // el guiacabos de rodillos (marco + 2 rodillos verticales + 2 horizontales)
  const FX = 4.64;
  for (const s of [-1, 1]) { add3(new THREE.BoxGeometry(0.03, 0.34, 0.05), negro, G, FX, WIN.y, s * 0.15); add3(new THREE.BoxGeometry(0.03, 0.05, 0.35), negro, G, FX, WIN.y + s * 0.145, 0); }
  for (const s of [-1, 1]) add3(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 20), zinc, G, FX - 0.026, WIN.y, s * 0.1);
  for (const s of [-1, 1]) add3(ejeZ(new THREE.CylinderGeometry(0.022, 0.022, 0.25, 20)), zinc, G, FX + 0.026, WIN.y + s * 0.098, 0);
  // los dos brazos de abajo que sujetan el guiacabos a la cuna
  for (const s of [-1, 1]) add3(new THREE.BoxGeometry(0.48, 0.03, 0.04), negro, G, 4.42, 0.235, s * 0.17);
  G.userData = { acero };
  return G;
}

// ------------------------------------------------------------------ el gancho en la argolla del coche
function makeGancho() {
  const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xc7a225, roughness: 0.4, metalness: 0.6 });
  const ac = new THREE.MeshStandardMaterial({ color: 0x9fa3a7, roughness: 0.4, metalness: 0.85 });
  const gancho = add3(new THREE.TorusGeometry(0.034, 0.009, 10, 32, 4.5), m, G); gancho.rotation.z = 0.5 * Math.PI + 0.25;
  const vas = add3(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 12), m, G, 0.07, 0, 0); vas.rotation.z = Math.PI / 2;
  const ojo = add3(new THREE.TorusGeometry(0.02, 0.0055, 8, 24), ac, G, 0.125, 0, 0); ojo.rotation.x = Math.PI / 2;
  const cas = add3(new THREE.CylinderGeometry(0.0095, 0.0075, 0.06, 12), ac, G, 0.17, 0, 0); cas.rotation.z = Math.PI / 2;   // casquillo prensado
  G.userData.fin = V(0.2, 0, 0);
  return G;
}

// ------------------------------------------------------------------ cintas, postes, el mando
let CINTA = null;
function cintaTex() {
  if (CINTA) return CINTA;
  const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x2 = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); }
  CINTA = new THREE.CanvasTexture(c); CINTA.colorSpace = THREE.SRGBColorSpace; CINTA.wrapS = THREE.RepeatWrapping; return CINTA;
}
function cordon(L) {
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 }), pie = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  for (const p of L) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, p.y + 0.5, p.z); m.castShadow = true; scene.add(m);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 20), pie); b.position.set(p.x, p.y + 0.02, p.z); b.castShadow = b.receiveShadow = true; scene.add(b); OCUPADO.push([p.x, p.z, 0.3]); }
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], len = a.distanceTo(b), t = cintaTex().clone(); t.repeat.set(len * 3, 1); t.needsUpdate = true;
    const mid = a.clone().lerp(b, 0.5).add(V(0, -0.05, 0)), curva = new THREE.QuadraticBezierCurve3(a.clone().add(V(0, 0.98, 0)), mid.add(V(0, 0.98, 0)), b.clone().add(V(0, 0.98, 0)));
    const N = 16, pos = [], uv = [], idx = [];
    for (let k = 0; k <= N; k++) { const p = curva.getPoint(k / N); pos.push(p.x, p.y + 0.035, p.z, p.x, p.y - 0.035, p.z); uv.push(k / N, 1, k / N, 0); if (k < N) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); m.castShadow = true; scene.add(m);
  }
}
// hito de arista (poste blanco con banda negra y captafaros)
function hito(x, z, ry = 0, tumbado = null) {
  const G = new THREE.Group(), bl = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5 }), ng = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5 });
  const am = new THREE.MeshStandardMaterial({ color: 0xffa21a, roughness: 0.3, emissive: 0x281400 });
  add3(new THREE.BoxGeometry(0.1, 1.05, 0.12), bl, G, 0, 0.525, 0);
  add3(new THREE.BoxGeometry(0.104, 0.22, 0.124), ng, G, 0, 0.86, 0);
  add3(new THREE.BoxGeometry(0.04, 0.1, 0.006), am, G, 0, 0.86, 0.064);
  G.rotation.y = ry;
  if (tumbado) { G.rotation.set(tumbado[0], ry, tumbado[1]); }
  G.position.set(x, hT(x, z) - (tumbado ? 0.03 : 0.02), z); scene.add(G); return G;
}
function makeMando() {
  const G = new THREE.Group(), am = new THREE.MeshStandardMaterial({ color: 0xe8b21a, roughness: 0.5 }), ng = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 });
  add3(new THREE.BoxGeometry(0.06, 0.13, 0.035), am, G);
  add3(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12), new THREE.MeshStandardMaterial({ color: 0x1c9c3c, roughness: 0.4 }), G, 0, 0.025, 0.02).rotation.x = Math.PI / 2;
  add3(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12), new THREE.MeshStandardMaterial({ color: 0xc02020, roughness: 0.4 }), G, 0, -0.01, 0.02).rotation.x = Math.PI / 2;
  add3(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 10), ng, G, 0, -0.08, 0);
  G.userData.salida = V(0, -0.1, 0);
  return G;
}

// ------------------------------------------------------------------ postes de la luz con sus cables, y marcas de frenada
function makePostes() {
  const madera = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.85 }), metal = new THREE.MeshStandardMaterial({ color: 0x6b6e72, roughness: 0.5, metalness: 0.6 });
  const vid = new THREE.MeshStandardMaterial({ color: 0x5d7a6a, roughness: 0.25 }), cab = new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: 0.6 });
  const XP = [-110, -70, -30, 10, 50, 90, 130], Z = -8.2, HP = 8.4, tops = [];
  for (const x of XP) {
    const y0 = hT(x, Z), G = new THREE.Group(); G.position.set(x, y0, Z); scene.add(G);
    add3(new THREE.CylinderGeometry(0.11, 0.15, HP, 14), madera, G, 0, HP / 2, 0);
    add3(new THREE.BoxGeometry(0.1, 0.1, 1.7), metal, G, 0, HP - 0.5, 0);
    const P = [];
    for (const dz of [-0.75, 0, 0.75]) { add3(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 10), vid, G, 0, HP - 0.37 + (dz === 0 ? 0.35 : 0), dz); P.push(V(x, y0 + HP - 0.29 + (dz === 0 ? 0.35 : 0), Z + dz)); }
    tops.push(P);
  }
  for (let i = 0; i + 1 < tops.length; i++) for (let k = 0; k < 3; k++) {
    const a = tops[i][k], b = tops[i + 1][k], pts = [];
    for (let j = 0; j <= 24; j++) { const u = j / 24, p = a.clone().lerp(b, u); p.y -= 0.9 * 4 * u * (1 - u); pts.push(p); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.009, 5, false), cab); m.castShadow = false; scene.add(m);
  }
}

// ------------------------------------------------------------------ el cable, la manta y la rotura
// u: 0 = sale del guiacabos, 1 = el gancho del coche. La manta va en UM (encima de la calzada); el cable se rompe en UB
// (junto al coche). MW: lo que mide la manta a lo largo del cable; MH: lo que cuelga por cada lado.
const UM = 0.40, UB = 0.86, DIP = 0.055, MW = 0.8, MH = 0.25, RM = WIN.d / 2 + 0.005, NA = 20, NS = 28;
let TENS = [];
function tension(t) { let k = 0; for (const [a, b] of TENS) k = Math.max(k, sm(a - 0.25, a + 0.15, t) * (1 - sm(b - 0.04, b + 0.02, t))); return k; }
let TL = {}, MANTA = null, MGEO = null, FANT = null, FANTPTS = [], TRAMO2 = null;
const P0 = V(), PMID = V(), P1 = V(), P2 = V(), DH = V(), LAT = V(), M0 = V(), MID = V(), PB = V();
let LH = 3, L3 = 3;
const TMPA = V();
// la manta: altura sobre el cable (se levanta y cae), peso sobre el cable (con rebote al caer) y vuelo de los lados
function mantaAlt(t) {
  if (t < TL.sube0) return 0;
  if (t < TL.sube1) return 0.6 * e3(pr(t, TL.sube0, TL.sube1 - TL.sube0));
  const h0 = t2 => 0.6 + 0.025 * Math.sin((t2 - TL.sube1) * 5.5);
  if (t < TL.cae0) return h0(t);
  const k = pr(t, TL.cae0, TL.cae1 - TL.cae0);
  return Math.max(0, h0(TL.cae0) * (1 - k * k));
}
function peso(t) {
  if (t < TL.sube0) return 1;
  if (t < TL.cae1) return 1 - e2(pr(t, TL.sube0, 0.2));
  const u = t - TL.cae1; return 1 + 0.6 * Math.exp(-u * 7) * Math.sin(u * 26);
}
function flare(t) {          // ángulo de los lados (0: cuelgan rectos); al caer, el aire los levanta
  if (t < TL.cae0) return 0.13;
  if (t < TL.cae1) { const k = pr(t, TL.cae0, TL.cae1 - TL.cae0); return 0.13 + 0.85 * sm(0, 0.55, k) * (1 - sm(0.8, 1, k)); }
  const u = t - TL.cae1; return 0.13 + 0.12 * Math.exp(-u * 6) * Math.sin(u * 20);
}
// el cable tenso (antes de romperse): recto del guiacabos al gancho, un poco de comba, la uve de la manta y una vibración
function tensoEn(u, t, out) {
  out.copy(P1).lerp(P2, u);
  const tn = tension(t), w = peso(t);
  out.y -= 0.012 * 4 * u * (1 - u) * (1 - 0.6 * tn);
  out.y -= DIP * w * (u < UM ? u / UM : (1 - u) / (1 - UM));
  const amp = tn * 0.003 * (1 - 0.5 * cl(w));
  const v = Math.sin(Math.PI * u) * (Math.sin(t * 2 * Math.PI * 6.3 + u * 1.3) * amp + Math.sin(t * 2 * Math.PI * 11.1) * amp * 0.35);
  out.addScaledVector(LAT, v); out.y += v * 0.4;
  return out;
}
const sueloEn = (x, z) => hT(x, z) + WIN.d / 2 + 0.002;
const RETRO = 0.2;           // lo que recula el trozo roto hacia la autobomba (el resto de la tensión)
// el trozo de la autobomba (del guiacabos a la rotura): la manta lo lleva al suelo (primero el centro, con gravedad)
function tramo1En(v, t, out) {
  if (t <= TL.rompe) return tensoEn(v * UB, t, out);
  const a = tensoEn(v * UB, TL.rompe, TMPA);
  const rec = RETRO * e2(pr(t, TL.rompe, 0.35)), s = v * (UB * LH - rec);
  const x = P1.x + DH.x * s, z = P1.z + DH.z * s, yg = sueloEn(x, z), v0 = 0.55 / (UB * LH);
  const yf = v < v0 ? mx(P1.y, yg, e2(v / v0)) : yg;
  const dur = TL.suelo - TL.rompe, kv = cl((t - TL.rompe - 0.1 * Math.abs(v * UB - UM)) / dur), kk = kv * kv;
  const tb = t - TL.rompe - 0.1 * Math.abs(v * UB - UM) - dur;
  const reb = tb > 0 ? 0.022 * Math.exp(-tb * 9) * Math.abs(Math.sin(tb * 22)) * Math.min(1, v / v0) : 0;
  return out.set(mx(a.x, x, e2(kv)), mx(a.y, yf, kk) + reb, mx(a.z, z, e2(kv)));
}
// el trozo del coche: cuelga del gancho y cae al suelo
function tramo2En(v, t, out) {
  if (t <= TL.rompe) return tensoEn(1 - v * (1 - UB), t, out);
  const a = tensoEn(1 - v * (1 - UB), TL.rompe, TMPA);
  const s = v * (1 - UB) * LH * 0.75, x = P2.x - DH.x * s, z = P2.z - DH.z * s, yg = sueloEn(x, z);
  const yf = mx(P2.y, yg, e2(Math.min(1, v * 1.7))), kv = pr(t, TL.rompe, 0.34);
  return out.set(mx(a.x, x, kv), mx(a.y, yf, kv * kv), mx(a.z, z, kv));
}
function tubo(M, pts, r) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const geo = new THREE.TubeGeometry(c, Math.max(24, pts.length * 5), r, 8, false);
  if (M.geometry) M.geometry.dispose();
  M.geometry = geo;
  if (M.material.map) M.material.map.repeat.set(c.getLength() / 0.018, 1);
}
function actualizaCable(t) {
  const pts = [P0.clone(), PMID.clone()], N = 44;
  for (let i = 0; i <= N; i++) pts.push(t <= TL.rompe ? tensoEn(i / N, t, V()) : tramo1En(i / N, t, V()));
  tubo(CABLE, pts, WIN.d / 2);
  TRAMO2.visible = t > TL.rompe;
  if (TRAMO2.visible) { const q = []; for (let i = 0; i <= 10; i++) q.push(tramo2En(i / 10, t, V())); tubo(TRAMO2, q, WIN.d / 2); }
}
const cableEn = (u, t, out) => t <= TL.rompe ? tensoEn(u, t, out) : tramo1En(u / UB, t, out);
// la manta: una malla (a lo largo del cable × de borde a borde) que se apoya en el cable y cuelga por los dos lados;
// lo que no cabe colgando queda tumbado en el suelo, hacia fuera
const _c = V();
function actualizaManta(t) {
  const P = MGEO.attributes.position, h = mantaAlt(t), b = flare(t), s0 = Math.PI / 2 * RM, Lt = 2 * (s0 + MH);
  for (let i = 0; i < NA; i++) {
    const a = (i / (NA - 1) - 0.5) * MW;
    cableEn(UM + a / L3, t, _c); _c.y += h;
    for (let j = 0; j < NS; j++) {
      const s = (j / (NS - 1) - 0.5) * Lt, as = Math.abs(s), sg = s < 0 ? -1 : 1;
      let dx, dy;
      if (as <= s0) { const f = as / RM; dx = sg * RM * Math.sin(f); dy = RM * Math.cos(f); }
      else {
        const l = as - s0, wr = (0.014 * Math.sin(a * 23 + sg * 1.7) + 0.006 * Math.sin(a * 51 + 0.6)) * Math.min(1, l / 0.08);
        dx = sg * (RM + l * Math.sin(b)) + wr; dy = -l * Math.cos(b);
        const x = _c.x + LAT.x * dx, z = _c.z + LAT.z * dx, gy = hT(x, z) + 0.007;
        if (_c.y + dy < gy) { const lt = Math.max(0, (_c.y - gy) / Math.max(0.3, Math.cos(b))); dx = sg * (RM + lt * Math.sin(b) + (l - lt)) + wr * 0.4; dy = gy - _c.y; }
      }
      P.setXYZ(i * NS + j, _c.x + LAT.x * dx, _c.y + dy, _c.z + LAT.z * dx);
    }
  }
  P.needsUpdate = true; MGEO.computeVertexNormals(); MGEO.computeBoundingSphere();
}
function texManta() {
  const c = lienzo(512, 512), x = c.getContext('2d'), rn = mulberry(11);
  x.fillStyle = '#8b2b22'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 4) { x.fillStyle = `rgba(0,0,0,${0.05 + 0.05 * rn()})`; x.fillRect(0, i, 512, 1.5); x.fillStyle = `rgba(255,200,180,${0.03 + 0.03 * rn()})`; x.fillRect(i, 0, 1.5, 512); }
  for (let i = 0; i < 2500; i++) { x.fillStyle = rn() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,210,190,0.06)'; x.fillRect(rn() * 512, rn() * 512, 3, 1.5); }
  for (const v of [0.08, 0.12, 0.88, 0.92]) { x.fillStyle = 'rgba(24,17,15,0.92)'; x.fillRect(0, v * 512 - 7, 512, 14); }
  x.fillStyle = 'rgba(30,22,18,0.9)'; x.fillRect(0, 0, 512, 6); x.fillRect(0, 506, 512, 6); x.fillRect(0, 0, 6, 512); x.fillRect(506, 0, 6, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function makeManta() {
  const n = NA * NS, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i < NA; i++) for (let j = 0; j < NS; j++) { const k = i * NS + j; uv[k * 2] = i / (NA - 1); uv[k * 2 + 1] = j / (NS - 1); }
  for (let i = 0; i < NA - 1; i++) for (let j = 0; j < NS - 1; j++) { const a = i * NS + j, b = a + 1, c = a + NS, d = c + 1; idx.push(a, b, c, b, d, c); }
  MGEO = new THREE.BufferGeometry(); MGEO.setAttribute('position', new THREE.BufferAttribute(pos, 3)); MGEO.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); MGEO.setIndex(idx);
  const m = new THREE.Mesh(MGEO, new THREE.MeshStandardMaterial({ map: texManta(), roughness: 0.97, metalness: 0, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; scene.add(m); return m;
}
// SIN MANTA (el fantasma rojo): el mismo trozo, suelto, da el latigazo hacia arriba en el plano del cable
function actualizaFantasma(t) {
  const on = t > TL.lat0 - 0.02 && t < TL.fade1;
  FANT.visible = on; if (!on) return;
  const ph = pr(t, TL.lat0, TL.lat1 - TL.lat0), N = 30, ds = UB * L3 / N, p = P1.clone(), pts = [P1.clone()];
  const W = V(0, Math.cos(0.45), 0).addScaledVector(LAT, -Math.sin(0.45));   // el plano del latigazo, ladeado hacia el campo (lejos del frontal)
  for (let i = 1; i <= N; i++) {
    const v = (i - 0.5) / N, x = cl(ph * 1.4 - 0.4 * v);     // la forma final: sube inclinado hacia el coche y la punta se riza hacia atrás
    const th = (0.7 + 1.35 * v * v) * e3(x) + 0.3 * Math.sin(Math.PI * x) * v;
    p.addScaledVector(DH, Math.cos(th) * ds).addScaledVector(W, Math.sin(th) * ds);
    pts.push(p.clone());
  }
  FANTPTS = pts;
  tubo(FANT, pts, 0.012);
  FANT.material.opacity = 0.7 * (1 - sm(TL.fade0, TL.fade1, t));
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'kloofendal_48d_partly_cloudy', rotacion: 1.314, sombraTam: 40 });
  E.seguir(V(-2.5, 0, 2.0));
  scene.fog = new THREE.FogExp2(0xbfcad3, 0.0032);
  await R.cargarCuerpos();
  CARPOSE = poseCoche(0, 5.4, HD);
  EV = makeEV(R, { color: 0x2f5d8a, hoodAngle: 0, damage: false, shards: false, hazards: true });
  EV.G.position.copy(CARPOSE.pos); EV.G.quaternion.copy(CARPOSE.q); scene.add(EV.G); EV.G.updateMatrixWorld(true);
  EYE.copy(EV.G.localToWorld(EYE_LOC.clone()));
  CARMID.copy(EV.G.localToWorld(V(0.1, 0.75, 0)));
  FWD.set(Math.cos(PSI_T), 0, -Math.sin(PSI_T)); SIDE.set(Math.sin(PSI_T), 0, Math.cos(PSI_T));
  FLW.copy(EYE).addScaledVector(HD, -DCAB); FLW.y = FL_LOC.y;
  TC.copy(FLW).addScaledVector(FWD, -FL_LOC.x).addScaledVector(SIDE, -FL_LOC.z); TC.y = 0;
  for (const sz of [0.77, -0.77]) { const a = EV.G.localToWorld(V(1.4, 0, sz)), b = a.clone().addScaledVector(HD, -2.9); RODADAS.push([a.x, a.z, b.x, b.z]); }
  const campo = R.pbr('hierba_seca', { rep: [1, 1] }); campo.vertexColors = true; campo.needsUpdate = true;
  malla(XS, [...lin(RH, 12, 88), ...lin(12.5, 30, 36), ...lin(32, 100, 30)], hT, campo, 3.2, colorCampo);
  malla(XS, [...lin(-RH, -11, 78), ...lin(-11.5, -30, 38), ...lin(-32, -100, 30)], hT, campo, 3.2, colorCampo);
  const grava = R.pbr('grava', { rep: [1, 1], color: 0xb9b2a6 });
  grava.polygonOffset = true; grava.polygonOffsetFactor = -1; grava.polygonOffsetUnits = -1;
  malla(XS, lin(RH - 0.02, RH + 0.8, 9), (x, z) => hT(x, z) + 0.004, grava, 1.6);
  malla(XS, lin(-RH + 0.02, -RH - 0.65, 8), (x, z) => hT(x, z) + 0.004, grava, 1.6);
  const asf = R.pbr('asfalto', { rep: [1, 1], color: 0x8a8a88, rough: 0.82 });
  plano(320, RH * 2, asf, 0, 0, 0, 3.5);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const zz of [-(RH - 0.22), RH - 0.22]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(320, 0.15).rotateX(-Math.PI / 2), pint); p.position.set(0, 0.002, zz); p.receiveShadow = true; scene.add(p); }
  for (let xx = -158; xx < 160; xx += 12) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.12).rotateX(-Math.PI / 2), pint); p.position.set(xx, 0.002, 0); p.receiveShadow = true; scene.add(p); }
  makePostes();
  for (let xx = -60; xx <= 60; xx += 16) { if (Math.abs(xx - -4) < 1) continue; hito(xx, RH + 0.62, 0); hito(xx + 8, -(RH + 0.55), Math.PI); }
  // la autobomba con las luces, calzos en las ruedas delanteras, el cabrestante
  AB = R.autobomba({ luces: true }); AB.position.copy(TC); AB.rotation.y = PSI_T; scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.traverse(o => { if (o.isMesh && Math.abs(o.position.x - 4.27) < 0.01 && Math.abs(o.position.y - 0.95) < 0.01) o.material = new THREE.MeshStandardMaterial({ color: 0x3a3c3f, roughness: 0.45, metalness: 0.5 }); });
  WG = makeCabrestante(); AB.add(WG);
  { const cz = new THREE.MeshStandardMaterial({ color: 0xe6b81c, roughness: 0.6 }), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.3, 0); sh.lineTo(0, 0.17); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false });
    for (const s of [-1, 1]) add3(geo, cz, AB, 2.75 + 0.52 + 0.01, 0, s * 1.02 - 0.08); }
  AB.updateMatrixWorld(true);
  OCUPADO.push([TC.x, TC.z, 0]);
  WINW.copy(AB.localToWorld(V(WIN.x, WIN.y, 0))); MOTW.copy(AB.localToWorld(V(WIN.x, WIN.y, -(WIN.len / 2 + 0.165))));
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 18, 2); LUZAZUL.position.copy(AB.localToWorld(V(3.75, 3.2, 0))); scene.add(LUZAZUL);
  // el gancho (en la argolla, mirando al guiacabos) y el cable (dos mallas: la del cabrestante y, roto, el trozo del coche)
  HOOK = makeGancho(); scene.add(HOOK);
  { const d = FLW.clone().sub(EYE).normalize(); HOOK.position.copy(EYE); HOOK.quaternion.setFromUnitVectors(V(1, 0, 0), d); }
  { const argolla = add3(new THREE.TorusGeometry(0.028, 0.0075, 10, 28), new THREE.MeshStandardMaterial({ color: 0x9fa3a7, roughness: 0.4, metalness: 0.85 }), EV.G, EYE_LOC.x + 0.01, EYE_LOC.y, EYE_LOC.z);
    argolla.rotation.y = Math.PI / 2; add3(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 10), argolla.material, EV.G, EYE_LOC.x + 0.05, EYE_LOC.y, EYE_LOC.z).rotation.z = Math.PI / 2; }
  const matCable = () => { const tx = CABTEX.clone(); tx.needsUpdate = true; return new THREE.MeshStandardMaterial({ color: 0xc9cdd1, map: tx, roughness: 0.42, metalness: 0.85 }); };
  CABLE = new THREE.Mesh(new THREE.BufferGeometry(), matCable()); CABLE.castShadow = CABLE.receiveShadow = true; scene.add(CABLE);
  TRAMO2 = new THREE.Mesh(new THREE.BufferGeometry(), matCable()); TRAMO2.castShadow = TRAMO2.receiveShadow = true; scene.add(TRAMO2);
  FANT = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0x9a1208, roughness: 0.5, transparent: true, opacity: 0.7, depthWrite: false }));
  FANT.castShadow = false; FANT.visible = false; scene.add(FANT);
  // los puntos del cable
  scene.updateMatrixWorld(true);
  P0.copy(AB.localToWorld(DEP_LOC.clone())); PMID.copy(AB.localToWorld(V(DEP_LOC.x + 0.12, (DEP_LOC.y + FL_LOC.y) / 2, (DEP_LOC.z + FL_LOC.z) / 2)));
  P1.copy(AB.localToWorld(FL_LOC.clone())); P2.copy(HOOK.localToWorld(HOOK.userData.fin.clone()));
  DH.copy(P2).sub(P1).setY(0); LH = DH.length(); DH.normalize(); L3 = P2.distanceTo(P1);
  LAT.set(DH.z, 0, -DH.x);           // el lado del sol (y de la cámara): hacia la calzada
  M0.copy(P1).lerp(P2, UM); M0.y -= DIP; MID.copy(P1).lerp(P2, 0.5);
  MANTA = makeManta();
  await makeHierba();
}

// ------------------------------------------------------------------ tiempos y cámara
let T = {}, HELP = {}, KEYS = [];
function setupTimes() {
  T = { ...CUE, end: END };
  TL.sube0 = T.siempre + 0.04; TL.sube1 = TL.sube0 + 0.5;
  TL.cae1 = T.peso + 0.05; TL.cae0 = TL.cae1 - 0.36;
  TL.rompe = T.rompe + 0.03; TL.suelo = TL.rompe + 0.5;
  TL.lat0 = T.y3 - 0.22; TL.lat1 = TL.lat0 + 0.72;
  TL.fade0 = T.efecto + 0.38; TL.fade1 = TL.fade0 + 0.5;
  TENS = [[-1, TL.rompe]];
  PB.copy(tensoEn(UB, TL.rompe, V()));
  HELP = { V, P1, P2, M0, MID, DH, LAT, EYE, FLW, TC, WINW, CARMID };
  setupCamara();
}
// [t, posición, foco, desplazamiento vertical del foco en pantalla, fov]
function setupCamara() {
  const U = V(0, 1, 0), S = LAT;
  const at = (base, s, d, u) => base.clone().addScaledVector(S, s).addScaledVector(DH, d).addScaledVector(U, u);
  const K = [
    [-1.0, at(MID, 5.3, -3.6, 2.45), at(MID, 0, -0.55, 0.12), 0.0, 44],
    [0.0, at(MID, 5.2, -3.5, 2.4), at(MID, 0, -0.55, 0.12), 0.0, 44],
    [T.siempre - 0.2, at(MID, 4.5, -2.9, 2.1), at(MID, 0, -0.5, 0.16), 0.0, 44],
    [T.peso, at(M0, 2.6, -0.95, 1.3), at(M0, 0, 0.05, 0.22), 0.0, 44],
    [T.manta2 + 0.2, at(M0, 2.75, -0.45, 1.3), at(M0, 0, 0.3, 0.08), 0.0, 44],
    [T.rompe - 0.45, at(MID, 5.0, -2.2, 2.2), at(MID, 0, 0.2, 0.1), 0.0, 44],
    [TL.suelo + 0.1, at(MID, 5.3, -2.0, 2.3), at(MID, 0, 0.1, 0.25), 0.0, 44],
    [TL.lat1, at(MID, 5.8, -1.6, 2.6), at(MID, 0, -0.2, 0.9), 0.0, 44],
    [T.efecto + 0.5, at(MID, 6.0, -1.3, 2.8), at(MID, 0, -0.2, 0.8), 0.0, 44],
    [T.sabias, at(MID, 5.6, -0.6, 4.0), at(MID, 0, 0.0, 0.1), 0.0, 44],
    [T.no4 + 0.2, at(MID, 5.2, 0.4, 5.2), at(MID, 0, 0.2, 0.0), 0.0, 46],
    [T.end + 1.5, at(MID, 5.0, 2.2, 7.2), at(MID, 0, 0.6, 0.0), 0.0, 48],
  ];
  for (let i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.15) K[i][0] = K[i - 1][0] + 0.15;
  KEYS = K;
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
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
function animar(t) {
  VIENTO.value = t;
  const k = tension(t);
  DRUM.rotation.z = -0.05 * k - 0.012 * k * Math.sin(t * 2 * Math.PI * 3.1);
  actualizaCable(t);
  actualizaManta(t);
  actualizaFantasma(t);
  EV.setHazards(((t * 1.45) % 1) < 0.5);
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); });
  if (LUZAZUL) LUZAZUL.intensity = 9 * Math.max(f, f2 * 0.6);
}
const _m = new THREE.Matrix4();
function update(t) {
  animar(t);
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return null;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
  return { w: Wd2 * s, px: px * s };
}
function caja2D(x, y, w, h, col) { rr(x - w / 2, y - h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); }
function etiqueta(x, y, lab, col, px = 66) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(lab).width; caja2D(x, y, tw + 70, px * 1.42, col); txt(lab, x, y + px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return tw + 70; }
function pastilla(x, y, texto, colFondo, colTexto, px = 46) {
  g.font = `400 ${px}px Bebas`; const wt = g.measureText(texto).width + 48;
  rr(x - wt / 2, y - px * 0.66, wt, px * 1.3, 16); g.fillStyle = colFondo; g.fill();
  txt(texto, x, y + px * 0.37, px, colTexto, 400, 'center', 'Bebas');
}
// un rótulo con su línea al punto de la escena (fuera de la franja de los subtítulos: y ≥ 470)
function rotulo(a, world, dx, dy, dibuja, xmin = 190, xmax = 890, ymin = 480, ymax = 1260) {
  if (a <= 0.01 || !world) return null;
  const p = proj(world); if (!p.ok) return null;
  const bx = cl(p.x + dx, xmin, xmax), by = cl(p.y + dy, ymin, ymax);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke();
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  dibuja(bx, by); g.restore(); return { x: bx, y: by };
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function cruz(x, y, s, col, lw = 9) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -12); g.lineTo(12, 12); g.moveTo(12, -12); g.lineTo(-12, 12); g.stroke(); g.restore(); }
const pop = (t, t0, d = 0.35) => bk(pr(t, t0, d));

// 1 · ¿POR QUÉ ESTA MANTA? · el «?» sobre la manta; CABLE y CABRESTANTE al oírlos
function interrogante(t) {
  const a = win(t, -0.5, T.siempre - 0.1); if (a <= 0.01) return;
  const p = proj(M0.clone().add(V(0, 0.55, 0))); if (!p.ok) return;
  const s = bk(pr(t, -0.3, 0.5)) * (1 + 0.05 * Math.sin(t * 6));
  g.save(); g.globalAlpha = a; g.translate(cl(p.x, 200, 880), cl(p.y, 560, 1200)); g.rotate(0.08 * Math.sin(t * 2.3)); g.scale(s, s);
  g.beginPath(); g.arc(0, 0, 95, 0, 7); g.fillStyle = GOLD2; g.fill(); g.lineWidth = 8; g.strokeStyle = '#0A0C10'; g.stroke();
  txt('?', 0, 54, 160, '#0A0C10', 400, 'center', 'Bebas'); g.restore();
}
function nombres(t) {
  const ac = win(t, T.cable1 - 0.08, T.siempre - 0.1);
  rotulo(ac, cableEn(0.78, t, V()), 120, -260, (x, y) => { const s = pop(t, T.cable1 - 0.08); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'CABLE', '#FFFFFF', 62); });
  const ak = win(t, T.cabrestante - 0.08, T.siempre - 0.1);
  rotulo(ak, WINW, -60, 260, (x, y) => { const s = pop(t, T.cabrestante - 0.08); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'CABRESTANTE', GOLD2, 62); });
}
// 2 · ALGO CON PESO: la flecha sobre la manta que cae; SOBRE EL CABLE
function flechaPeso(t) {
  const a = win(t, T.algo - 0.1, T.una2 - 0.1); if (a <= 0.01) return;
  cableEn(UM, t, _c); const p = proj(_c.clone().add(V(0, mantaAlt(t) + 0.62, 0))); if (!p.ok) return;
  const s = pop(t, T.algo - 0.1), bob = 10 * Math.sin(t * 9) * (t < TL.cae1 ? 1 : 0.3);
  g.save(); g.globalAlpha = a; g.translate(cl(p.x, 200, 880), Math.max(520, p.y) + bob); g.scale(s, s);
  g.fillStyle = GOLD2; g.strokeStyle = '#0A0C10'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(-26, -110); g.lineTo(26, -110); g.lineTo(26, -30); g.lineTo(62, -30); g.lineTo(0, 40); g.lineTo(-62, -30); g.lineTo(-26, -30); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function sobreCable(t) {
  const a = win(t, T.sobre - 0.08, T.una2 - 0.1);
  rotulo(a, cableEn(UM + 0.22, t, V()), 150, 230, (x, y) => { const s = pop(t, T.sobre - 0.08); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'SOBRE EL CABLE', GOLD2, 60); });
}
// 3 · se rompe (destello en la rotura); SIN MANTA (el fantasma) y CON MANTA ✓ (la de verdad, en el suelo)
function rotura(t) {
  const k = pr(t, TL.rompe - 0.02, 0.32); if (k <= 0 || k >= 1) return;
  const p = proj(PB); if (!p.ok) return;
  g.save(); g.globalAlpha = 1 - k; g.strokeStyle = GOLD2; g.lineWidth = 8; g.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const an = i / 10 * 2 * Math.PI + 0.3, r0 = 20 + 60 * k, r1 = r0 + 34 + 30 * (i % 2); g.beginPath(); g.moveTo(p.x + Math.cos(an) * r0, p.y + Math.sin(an) * r0); g.lineTo(p.x + Math.cos(an) * r1, p.y + Math.sin(an) * r1); g.stroke(); }
  g.restore();
}
function sinCon(t) {
  // primero CON MANTA ✓ (la de verdad: el cable cae al suelo con ella, «cae al suelo»)…
  const ac = win(t, T.cae - 0.05, TL.lat0 - 0.04);
  rotulo(ac, cableEn(UM, t, V()), 120, 260, (x, y) => { const s = pop(t, T.cae - 0.05); g.translate(x, y); g.scale(s, s);
    g.font = '400 64px Bebas'; const tw = g.measureText('CON MANTA').width, w = tw + 150; caja2D(0, 0, w, 92, GREEN2); txt('CON MANTA', -36, 23, 64, '#FFFFFF', 400, 'center', 'Bebas');
    g.beginPath(); g.arc(w / 2 - 48, 0, 30, 0, 7); g.fillStyle = GREEN2; g.fill(); check(w / 2 - 48, 1, 1, '#08120c'); });
  // …y después SIN MANTA (el fantasma rojo da el latigazo; con «efecto látigo», tachado)
  const af = win(t, TL.lat0 - 0.02, TL.fade1);
  if (af > 0.01 && FANTPTS.length) {
    const tip = FANTPTS[Math.round(FANTPTS.length * 0.72)];
    rotulo(af, tip, -230, -40, (x, y) => { const s = pop(t, TL.lat0); g.translate(x, y); g.scale(s, s); etiqueta(0, 0, 'SIN MANTA', RED2, 64); });
    const kx = bk(pr(t, T.efecto + 0.12, 0.3)) * (1 - sm(TL.fade0, TL.fade1, t)); if (kx > 0.01) { const q = proj(FANTPTS[Math.round(FANTPTS.length * 0.5)]); if (q.ok) { g.save(); g.globalAlpha = cl(kx); g.beginPath(); g.arc(q.x, q.y, 70 * kx, 0, 7); g.fillStyle = RED2; g.fill(); cruz(q.x, q.y, 2.1 * kx, '#FFFFFF', 8); g.restore(); } }
  }
}
// EFECTO LÁTIGO, tachado
function latigo(t) {
  const a = win(t, T.efecto - 0.08, T.lo - 0.1); if (a <= 0.01) return;
  const r = punchText(['EFECTO', 'LÁTIGO'], ['EFECTO', 'LÁTIGO'], a, TY, RED2, 104); if (!r) return;
  const k = e2(pr(t, T.efecto + 0.15, 0.3)); if (k <= 0) return;
  g.save(); g.globalAlpha = a; g.strokeStyle = '#FFFFFF'; g.lineWidth = 14; g.lineCap = 'round';
  g.beginPath(); g.moveTo(540 - r.w / 2 - 20, TY - r.px * 0.28 + 10); g.lineTo(540 - r.w / 2 - 20 + (r.w + 40) * k, TY - r.px * 0.28 - 10 * k + 10); g.stroke(); g.restore();
}
// 4 · ¿LO SABÍAS? · COMENTA SÍ O NO
function comenta(t) {
  punchText(['¿LO', 'SABÍAS?'], ['SABÍAS?'], win(t, T.lo - 0.1, T.comenta - 0.08), TY, GOLD2, 104);
  const a = win(t, T.comenta - 0.1, T.todavia - 0.12); if (a <= 0.01) return;
  punchText(['💬', 'COMENTA', 'SÍ', 'O', 'NO'], ['SÍ', 'NO'], a, TY, GOLD2, 100);
  [['SÍ', GREEN2, T.si4, -170], ['NO', RED2, T.no4, 170]].forEach(([lab, col, t0, dx]) => {
    const k = bk(pr(t, t0 - 0.06, 0.3)); if (k <= 0.01) return;
    const hl = 1 + 0.06 * Math.max(0, Math.sin((t - t0) * 7));
    g.save(); g.globalAlpha = a; g.translate(540 + dx, 1250); g.scale(k * hl, k * hl);
    rr(-125, -70, 250, 140, 70); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#0A0C10'; g.stroke();
    txt(lab, 0, 38, 108, '#0A0C10', 400, 'center', 'Bebas'); g.restore();
  });
}
// 5–7 · LA VENTA: el tocho de apuntes → la ficha del temario → ÉLITE BOMBEROS → 75 €/mes, desde el minuto 1, en PDF
function velo(t) {
  const a = e2(pr(t, T.todavia - 0.15, 0.45)); if (a <= 0) return;
  g.save(); g.globalAlpha = a; const sg = g.createLinearGradient(0, 0, 0, H2);
  sg.addColorStop(0, 'rgba(4,6,9,0.55)'); sg.addColorStop(0.45, 'rgba(4,6,9,0.74)'); sg.addColorStop(1, 'rgba(4,6,9,0.66)');
  g.fillStyle = sg; g.fillRect(0, 0, W2, H2); g.restore();
}
function tocho(t) {
  const a = win(t, T.todavia - 0.1, T.temario + 0.35); if (a <= 0.01) return;
  const enc = e3(pr(t, T.temario - 0.12, 0.42));
  const crece = pr(t, T.todavia - 0.1, Math.max(0.6, T.nunca + 0.4 - T.todavia));
  const n = Math.round(mx(6, 120, Math.pow(crece, 1.4)));
  g.save(); g.globalAlpha = a * (1 - enc * 0.9);
  const base = 1430, hh = 9 * (1 - enc * 0.85);
  for (let i = 0; i < n; i++) {
    const y = base - i * hh, dx = Math.sin(i * 1.7) * 14 * (1 - enc), w = 560 - 40 * enc;
    if (y < -20) break;
    rr(540 - w / 2 + dx, y - 7, w, 8, 2); g.fillStyle = i % 2 ? '#F2EFE7' : '#E4E0D6'; g.fill();
  }
  g.restore();
  punchText(['APUNTES', 'QUE', 'NO', 'TERMINAN', 'NUNCA'], ['NUNCA'], win(t, T.apuntes - 0.1, T.temario - 0.05), 560, RED2, 92);
}
function temario(t) {
  const a = win(t, T.temario - 0.12, T.pagas - 0.05); if (a <= 0.01) return;
  const s = 0.7 + 0.3 * bk(pr(t, T.temario - 0.12, 0.5)), y = mx(1060, 1180, e2(pr(t, T.marca - 0.1, 0.4)));
  g.save(); g.globalAlpha = a; g.translate(540, y); g.rotate(-0.03); g.scale(s * 0.86, s * 0.86);
  const w = 640, h = 720;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; rr(-w / 2, -h / 2, w, h, 18); g.fillStyle = '#F7F5EF'; g.fill(); g.shadowBlur = 0;
  rr(-w / 2, -h / 2, w, 92, 18); g.fillStyle = '#20252C'; g.fill(); g.fillRect(-w / 2, -h / 2 + 60, w, 32);
  txt('TEMARIO · CABRESTANTE', -w / 2 + 36, -h / 2 + 62, 42, '#FFFFFF', 400, 'left', 'Bebas');
  g.fillStyle = '#D23A2A'; rr(w / 2 - 110, -h / 2 + 22, 80, 48, 8); g.fill(); txt('PDF', w / 2 - 70, -h / 2 + 58, 36, '#FFFFFF', 400, 'center', 'Bebas');
  txt('CURIOSIDAD', -w / 2 + 36, -h / 2 + 168, 64, '#1E232A', 400, 'left', 'Bebas');
  const L = [['ALGO CON PESO (UNA MANTA)', '#7A4E00'], ['SOBRE EL CABLE:', '#1E232A'], ['SI SE ROMPE,', '#1E232A'], ['CAE AL SUELO', '#1E232A'], ['Y NEUTRALIZA', '#1E232A'], ['EL EFECTO LÁTIGO', '#1E232A']];
  { const by = -h / 2 + 200, bh = 470; rr(-w / 2 + 26, by, w - 52, bh, 16); g.fillStyle = 'rgba(255,200,61,0.32)'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#E2A21F'; g.stroke();
    L.forEach(([s2, c], i) => txt(s2, 0, by + 70 + i * 72, 50, c, 400, 'center', 'Bebas')); }
  g.restore();
}
function venta(t) {
  const a = pr(t, T.marca - 0.12, 0.35); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const s = mx(0.6, 1, bk(pr(t, T.marca - 0.12, 0.55)));
  g.save(); g.translate(540, 520); g.scale(s, s);
  g.font = '400 128px Bebas'; const tw = g.measureText('ÉLITE BOMBEROS').width, pw = tw + 100, ph = 190;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, 46, 128, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  [['RESUMIDO', 'resumido'], ['ORGANIZADO', 'organizado'], ['ACTUALIZADO', 'actualizado']].forEach(([lab, c], i) => {
    const k = bk(pr(t, T[c] - 0.06, 0.3)); if (k <= 0.01) return;
    g.save(); g.globalAlpha = a * cl(k); g.translate(540 + (i - 1) * 330, 700); g.scale(k, k); pastilla(0, 0, lab, '#F4F6F8', '#0A0C10', 58); g.restore();
  });
  const pa = pr(t, T.prueba - 0.06, 0.45);
  if (pa > 0) {
    const ps = bk(pa); g.globalAlpha = a * cl(pa * 2);
    g.save(); g.translate(540, 1000); g.scale(ps, ps);
    rr(-300, -86, 600, 172, 86); g.fillStyle = '#FF7A2F'; g.fill();
    txt('75 €/MES', 0, 40, 120, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }
  const km = bk(pr(t, T.minuto - 0.08, 0.35));
  if (km > 0.01) { g.save(); g.globalAlpha = a * cl(km); g.translate(540, 1185); g.scale(km, km);
    g.font = '400 76px Bebas'; const lt = 'DESDE EL MINUTO 1', wt = g.measureText(lt).width, w = wt + 110;
    rr(-w / 2, -62, w, 124, 30); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
    txt(lt, 0, 27, 76, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  const kp = bk(pr(t, T.pdf - 0.1, 0.35));
  if (kp > 0.01) { g.save(); g.globalAlpha = a * cl(kp); g.translate(540, 1360); g.scale(kp, kp);
    rr(-120, -78, 240, 156, 20); g.fillStyle = '#D23A2A'; g.fill(); txt('PDF', 0, 34, 104, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    punchText(['¿POR', 'QUÉ', 'ESTA', 'MANTA?'], ['MANTA?'], win(t, -1, T.siempre - 0.12), TY, GOLD2, 104);
    punchText(['SIEMPRE'], ['SIEMPRE'], win(t, T.siempre - 0.12, T.algo - 0.1), TY, GOLD2, 110);
    punchText(['ALGO', 'CON', 'PESO'], ['PESO'], win(t, T.algo - 0.1, T.una2 - 0.1), TY, GOLD2, 108);
    punchText(['UNA', 'MANTA'], ['MANTA'], win(t, T.una2 - 0.1, T.si3 - 0.12), TY, GOLD2, 110);
    punchText(['SI', 'SE', 'ROMPE'], ['ROMPE'], win(t, T.si3 - 0.12, T.cae - 0.08), TY, RED2, 108);
    punchText(['CAE', 'AL', 'SUELO'], ['SUELO'], win(t, T.cae - 0.08, T.y3 - 0.05), TY, GOLD2, 108);
    punchText(['Y', 'NEUTRALIZA'], ['NEUTRALIZA'], win(t, T.y3 - 0.05, T.efecto - 0.08), TY, GREEN2, 108);
    latigo(t);
    interrogante(t);
    nombres(t);
    flechaPeso(t);
    sobreCable(t);
    rotura(t);
    sinCon(t);
    comenta(t);
    velo(t);
    tocho(t);
    temario(t);
    venta(t);
  }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, camVec, get T() { return T; }, get TL() { return TL; }, get E() { return E; }, get EV() { return EV; }, get AB() { return AB; }, P1, P2, M0, MID, DH, LAT, PB, EYE, FLW, TC, WINW, CARMID, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    await build();
    await R.listo();
    setupTimes();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'manta: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
