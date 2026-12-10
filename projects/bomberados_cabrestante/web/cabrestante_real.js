// «El cabrestante NO puede con él» — física del cabrestante (Adrián, Élite Bomberos), 10 dic. Escena REALISTA de día en
// una carretera comarcal: un coche (2 t) se ha salido y está de morro en la cuneta; la autobomba, en la calzada, tira de él
// con el cabrestante delantero y el cable tenso vibra, pero el coche no sale. El motor está bien: el tambor lleva cinco
// capas de cable y cada capa le quita fuerza (≈ 10 % menos por capa, con cable de acero). Un bombero maneja el mando con
// cable apartado de la línea del cable; otro vigila el coche. Curiosos tras las cintas a los dos lados y en el campo; dos
// coches parados con los warnings. Sin desenfoque, sin estelas, sin brillos; la cámara no para. Todo es función pura de t.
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
// el cable libre: del tambor al guiacabos y de ahí al gancho; tenso, con una vibración pequeña cuando tira
function cablePuntos(t) {
  AB.updateMatrixWorld(true); HOOK.updateMatrixWorld(true);
  const p0 = AB.localToWorld(DEP_LOC.clone()), p1 = AB.localToWorld(FL_LOC.clone()), p2 = HOOK.localToWorld(HOOK.userData.fin.clone());
  const pts = [p0, AB.localToWorld(V(DEP_LOC.x + 0.12, (DEP_LOC.y + FL_LOC.y) / 2, (DEP_LOC.z + FL_LOC.z) / 2)), p1];
  const d = p2.clone().sub(p1), Lh = d.length(), lat = V(-d.z, 0, d.x).normalize();
  const amp = tension(t) * 0.0045;
  for (let i = 1; i <= 14; i++) {
    const u = i / 15, p = p1.clone().addScaledVector(d, u);
    p.y -= 0.018 * 4 * u * (1 - u) * (1 - 0.6 * tension(t));
    const v = Math.sin(Math.PI * u) * (Math.sin(t * 2 * Math.PI * 6.3 + u * 1.3) * amp + Math.sin(t * 2 * Math.PI * 11.1) * amp * 0.35);
    p.addScaledVector(lat, v); p.y += v * 0.4;
    pts.push(p);
  }
  pts.push(p2);
  return { pts, Lh };
}
function actualizaCable(t) {
  const { pts, Lh } = cablePuntos(t);
  const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const geo = new THREE.TubeGeometry(curva, 220, WIN.d / 2, 8, false);
  if (CABLE.geometry) CABLE.geometry.dispose();
  CABLE.geometry = geo;
  CABLE.material.map.repeat.set((Lh + 0.4) / 0.018, 1);
}
// la tensión del cable (0..1): el operador acciona el cabrestante en el gancho (tira y se para), luego lo suelta
let TENS = [];
function tension(t) { let k = 0; for (const [a, b] of TENS) k = Math.max(k, sm(a - 0.25, a + 0.15, t) * (1 - sm(b - 0.1, b + 0.35, t))); return k; }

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
function makeFrenada() {
  // dos rodadas oscuras (ruedas izquierdas y derechas) que se tuercen hacia el arcén y entran en la grava
  const c = lienzo(64, 256), x = c.getContext('2d');
  const im = x.createImageData(64, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 64; i++) {
    const u = (i + 0.5) / 64, e = sm(0, 0.18, u) * sm(1, 0.82, u), n = 0.75 + 0.25 * vn(i * 0.4, j * 0.08) - 0.25 * vn(i * 1.7, j * 0.5);
    const o = (j * 64 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 20; im.data[o + 3] = Math.round(255 * cl(e * n));
  }
  x.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ color: 0x141414, map: tex, transparent: true, opacity: 0.6, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const cur = new THREE.CatmullRomCurve3([V(-34, 0, 1.5), V(-24, 0, 1.75), V(-15, 0, 2.25), V(-8, 0, 2.95), V(-4.2, 0, 3.6), V(-2.4, 0, 4.0)]);
  for (const s of [-0.77, 0.77]) {
    const N = 120, pos = [], uv = [], idx = [];
    for (let k = 0; k <= N; k++) {
      const u = k / N, p = cur.getPoint(u), tg = cur.getTangent(u), n = V(-tg.z, 0, tg.x).normalize(), c0 = p.clone().addScaledVector(n, s);
      for (const w of [-0.11, 0.11]) { const q = c0.clone().addScaledVector(n, w); pos.push(q.x, hT(q.x, q.z) + 0.006 + (Math.abs(q.z) > RH ? 0.02 : 0), q.z); }
      uv.push(0, u * 30, 1, u * 30);
      if (k < N) { const b = k * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  }
}

// ------------------------------------------------------------------ build
async function build() {
  // el sol (≈ 48° de alto) viene de +X −Z: ilumina el costado derecho del coche y el frente del cabrestante
  E = await R.entorno(renderer, scene, { hdri: 'kloofendal_48d_partly_cloudy', rotacion: 1.314, sombraTam: 40 });
  E.seguir(V(-2.5, 0, 2.0));
  scene.fog = new THREE.FogExp2(0xbfcad3, 0.0032);
  await R.cargarCuerpos();
  // el coche: su pose sobre el terreno, la argolla y, desde ahí, dónde queda la autobomba (cable alineado con el coche)
  CARPOSE = poseCoche(0, 5.4, HD);
  EV = makeEV(R, { color: 0x2f5d8a, hoodAngle: 0, damage: false, shards: false, hazards: true });
  EV.G.position.copy(CARPOSE.pos); EV.G.quaternion.copy(CARPOSE.q); scene.add(EV.G); EV.G.updateMatrixWorld(true);
  EYE.copy(EV.G.localToWorld(EYE_LOC.clone()));
  CARMID.copy(EV.G.localToWorld(V(0.1, 0.75, 0)));
  FWD.set(Math.cos(PSI_T), 0, -Math.sin(PSI_T)); SIDE.set(Math.sin(PSI_T), 0, Math.cos(PSI_T));
  FLW.copy(EYE).addScaledVector(HD, -DCAB); FLW.y = FL_LOC.y;
  TC.copy(FLW).addScaledVector(FWD, -FL_LOC.x).addScaledVector(SIDE, -FL_LOC.z); TC.y = 0;
  // las rodadas del coche en el talud (de las ruedas delanteras hacia atrás, hasta el borde)
  for (const sz of [0.77, -0.77]) { const a = EV.G.localToWorld(V(1.4, 0, sz)), b = a.clone().addScaledVector(HD, -2.9); RODADAS.push([a.x, a.z, b.x, b.z]); }
  // terreno: calzada, arcenes de grava y el campo a los dos lados
  const campo = R.pbr('hierba_seca', { rep: [1, 1] }); campo.vertexColors = true; campo.needsUpdate = true;
  malla(XS, [...lin(RH, 12, 88), ...lin(12.5, 30, 36), ...lin(32, 100, 30)], hT, campo, 3.2, colorCampo);
  malla(XS, [...lin(-RH, -11, 78), ...lin(-11.5, -30, 38), ...lin(-32, -100, 30)], hT, campo, 3.2, colorCampo);
  const grava = R.pbr('grava', { rep: [1, 1], color: 0xb9b2a6 });
  grava.polygonOffset = true; grava.polygonOffsetFactor = -1; grava.polygonOffsetUnits = -1;
  malla(XS, lin(RH - 0.02, RH + 0.8, 9), (x, z) => hT(x, z) + 0.004, grava, 1.6);
  malla(XS, lin(-RH + 0.02, -RH - 0.65, 8), (x, z) => hT(x, z) + 0.004, grava, 1.6);
  const asf = R.pbr('asfalto', { rep: [1, 1], color: 0x8a8a88, rough: 0.82 });
  plano(320, RH * 2, asf, 0, 0, 0, 3.5);
  // marcas viales: bordes continuos y eje discontinuo
  const pint = new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const zz of [-(RH - 0.22), RH - 0.22]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(320, 0.15).rotateX(-Math.PI / 2), pint); p.position.set(0, 0.002, zz); p.receiveShadow = true; scene.add(p); }
  for (let xx = -158; xx < 160; xx += 12) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.12).rotateX(-Math.PI / 2), pint); p.position.set(xx, 0.002, 0); p.receiveShadow = true; scene.add(p); }
  makeFrenada();
  makePostes();
  // hitos de arista cada 16 m; el de donde se salió el coche, tumbado en el talud
  for (let xx = -60; xx <= 60; xx += 16) { if (Math.abs(xx - -4) < 1) continue; hito(xx, RH + 0.62, 0); hito(xx + 8, -(RH + 0.55), Math.PI); }
  hito(-3.4, RH + 1.55, 0.9, [1.35, 0.2]);
  // la autobomba con las luces, calzos en las ruedas delanteras, el cabrestante
  AB = R.autobomba({ luces: true }); AB.position.copy(TC); AB.rotation.y = PSI_T; scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  // el parachoques: pintado en gris oscuro (el cromo del kit, visto de cerca y desde arriba, refleja el suelo como un espejo)
  AB.traverse(o => { if (o.isMesh && Math.abs(o.position.x - 4.27) < 0.01 && Math.abs(o.position.y - 0.95) < 0.01) o.material = new THREE.MeshStandardMaterial({ color: 0x3a3c3f, roughness: 0.45, metalness: 0.5 }); });
  WG = makeCabrestante(); AB.add(WG);
  { const cz = new THREE.MeshStandardMaterial({ color: 0xe6b81c, roughness: 0.6 }), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.3, 0); sh.lineTo(0, 0.17); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false });
    for (const s of [-1, 1]) { const c = add3(geo, cz, AB, 2.75 + 0.52 + 0.01, 0, s * 1.02 - 0.08); c.rotation.y = 0; } }
  AB.updateMatrixWorld(true);
  OCUPADO.push([TC.x, TC.z, 0]);
  WINW.copy(AB.localToWorld(V(WIN.x, WIN.y, 0))); MOTW.copy(AB.localToWorld(V(WIN.x, WIN.y, -(WIN.len / 2 + 0.165))));
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 18, 2); LUZAZUL.position.copy(AB.localToWorld(V(3.75, 3.2, 0))); scene.add(LUZAZUL);
  // el gancho (en la argolla, mirando al guiacabos) y el cable
  HOOK = makeGancho(); scene.add(HOOK);
  { const d = FLW.clone().sub(EYE).normalize(); HOOK.position.copy(EYE); HOOK.quaternion.setFromUnitVectors(V(1, 0, 0), d); }
  { const argolla = add3(new THREE.TorusGeometry(0.028, 0.0075, 10, 28), new THREE.MeshStandardMaterial({ color: 0x9fa3a7, roughness: 0.4, metalness: 0.85 }), EV.G, EYE_LOC.x + 0.01, EYE_LOC.y, EYE_LOC.z);
    argolla.rotation.y = Math.PI / 2; add3(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 10), argolla.material, EV.G, EYE_LOC.x + 0.05, EYE_LOC.y, EYE_LOC.z).rotation.z = Math.PI / 2; }
  { const tx = CABTEX.clone(); tx.needsUpdate = true; CABLE = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xc9cdd1, map: tx, roughness: 0.42, metalness: 0.85 })); CABLE.castShadow = true; CABLE.receiveShadow = true; scene.add(CABLE); }
  // el bombero del mando (apartado de la línea del cable) y el que vigila el coche
  B1 = R.bombero({ traje: 'marino', cuerpo: 'hombre_alto' }); B1.G.position.copy(TC).addScaledVector(FWD, 4.3).addScaledVector(SIDE, -2.9); scene.add(B1.G);
  mirar(B1, mx(EYE.x, CARMID.x, 0.4), mx(EYE.z, CARMID.z, 0.4));
  MANDO = makeMando();
  B1.posar('sujetar', { manos: V(0.02, 1.1, 0.3), ancho: 0.1, cabeza: [0.05, 0.25] });
  B1.pegar(MANDO, 'wrist.R', V(0.0, 0.09, 0.035), new THREE.Euler(0, 0, 0));
  B2 = R.bombero({ traje: 'marino', cuerpo: 'hombre_ancho' }); B2.G.position.set(2.7, 0, 2.15); scene.add(B2.G);
  mirar(B2, EYE.x + 0.6, EYE.z + 0.8);
  { const dd = V(EYE.x + 0.3 - 2.7, 0.2, EYE.z + 0.6 - 2.15).normalize(); B2.G.updateMatrixWorld(true); dd.applyQuaternion(B2.G.quaternion.clone().invert());
    B2.posar('señalando', { hacia: dd, cabeza: [0, 0.18] }); }
  OCUPADO.push([B1.G.position.x, B1.G.position.z, 0.6], [B2.G.position.x, B2.G.position.z, 0.6]);
  // el cable del mando: de la mano baja al suelo, va por el asfalto y sube a la caja de control
  scene.updateMatrixWorld(true);
  { const a = MANDO.localToWorld(MANDO.userData.salida.clone()), b = AB.localToWorld(V(4.37, 0.655, -0.25)), f = B1.G.position.clone();
    const pts = [a, a.clone().add(V(0, -0.35, 0)).addScaledVector(FWD, 0.08), V(f.x, 0.25, f.z).addScaledVector(FWD, 0.25).addScaledVector(SIDE, 0.2),
      V(f.x, 0.012, f.z).addScaledVector(FWD, 0.35).addScaledVector(SIDE, 0.55), AB.localToWorld(V(4.55, 0, -0.75)).setY(0.012), AB.localToWorld(V(4.5, 0.2, -0.42)), AB.localToWorld(V(4.4, 0.52, -0.3)), b];
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 120, 0.0055, 6, false), new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.55 }));
    m.castShadow = true; scene.add(m); }
  // las cintas (la calzada cortada a los dos lados) y los curiosos
  cordon([V(9.2, hT(9.2, -4.0), -4.0), V(9.2, 0, -1.6), V(9.2, 0, 1.6), V(9.2, hT(9.2, 4.0), 4.0)]);
  cordon([V(-15.2, hT(-15.2, -4.0), -4.0), V(-15.2, 0, -1.6), V(-15.2, 0, 1.6), V(-15.2, hT(-15.2, 4.0), 4.0)]);
  const C = [[61, 'movil', 10.1, -2.3], [62, 'manos_boca', 10.7, -0.9], [63, 'brazos_cruzados', 10.2, 0.5], [64, 'movil', 11.2, 1.4], [65, 'señalando', 10.3, 2.6], [66, 'manos_bolsillos', 11.9, -1.7],
    [68, 'movil', -16.1, -2.1], [69, 'brazos_cruzados', -16.7, -0.6], [70, 'manos_boca', -16.2, 0.9], [71, 'movil', -17.0, 2.3],
    [72, 'brazos_cruzados', 8.2, 13.2], [74, 'señalando', 9.3, 14.1]];
  const foco = V(-1.0, 0.4, 3.6);
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, hT(px, pz), pz); mirar(c, foco.x + 0.4 * ((s % 3) - 1), foco.z);
    const dd = V(foco.x - px, 0.25, foco.z - pz).normalize(); c.G.updateMatrixWorld(true); dd.applyQuaternion(c.G.quaternion.clone().invert());
    c.posar(pose, { hacia: pose === 'señalando' ? dd : V(0.2, -0.15, 1), cabeza: [0.1 * ((s % 3) - 1), 0.06] }); scene.add(c.G); CUR.push(c); OCUPADO.push([px, pz, 0.45]);
  }
  // los coches parados, con los warnings (a cada lado, tras los curiosos)
  for (const [x, z, ry, col] of [[17.5, -1.7, Math.PI, 0xd8d8d4], [-22.5, 1.7, 0, 0x7c1f1c]]) {
    const o = makeEV(R, { color: col, hoodAngle: 0, damage: false, shards: false, hazards: true }); o.G.position.set(x, 0, z); o.G.rotation.y = ry; scene.add(o.G); OTROS.push(o);
  }
  await makeHierba();
}

// ------------------------------------------------------------------ tiempos, personas y cámara
let T = {}, SH = [], HELP = {};
function kf(t, L, d = 0.4) { let v = L[0][1]; for (let i = 1; i < L.length; i++) { const k = e2(pr(t, L[i][0], d)); if (k <= 0) break; v = v.map((a, j) => mx(a, L[i][1][j], k)); } return v; }
function setupTimes() {
  T = { ...CUE, end: END };
  // el cabrestante tira (y no puede) en el gancho; vuelve a probar un momento al decir «no puede»
  TENS = [[-1, T.no1 + 0.2], [T.no1 + 0.55, T.no2 + 0.6]];
  HELP = { V, look, lookAt, apunta, EYE, FLW, TC, FWD, SIDE, CARMID, WINW, MOTW, HD };
  SH = [];
  const pp = V(-HD.z, 0, HD.x);   // a la izquierda del coche
  // 0 · GANCHO: el dron, en el campo, a 3/4 del coche (de morro en la cuneta): detrás, el cable tenso hasta la autobomba
  const ganchoP = k => CARMID.clone().addScaledVector(HD, mx(8.8, 6.9, k)).addScaledVector(pp, mx(6.4, 5.4, k)).add(V(0, mx(6.2, 4.9, k), 0));
  shot(-1, t => { const u = pr(t, 0, T.le2), k = 0.3 * u + 0.7 * e3(u);
    return apunta(ganchoP(k), CARMID.clone().lerp(FLW, mx(0.42, 0.5, k)), mx(-0.02, 0.05, k), 46); }, 'gancho', true);
  // 1 · ¿Le falta motor? No… le sobra cable enrollado: el cabrestante de cerca, desde arriba y del lado del motor
  const dA = FWD.clone().multiplyScalar(0.85).addScaledVector(SIDE, -0.5).normalize();
  const orb = (ang, r, h, d, fov) => { const P = WINW.clone().addScaledVector(dA.clone().applyAxisAngle(V(0, 1, 0), ang), r).add(V(0, h, 0)); return apunta(P, WINW, d, fov); };
  shot(T.le2 - 0.25, t => { const k = e2(pr(t, T.le2 - 0.25, T.cada - T.le2)); return orb(mx(0.1, -0.06, k), mx(1.85, 1.62, k), mx(1.55, 1.4, k), mx(0.02, 0.06, k), 40); }, 'motor', true);
  // 2 · la lupa: el dron sube y se aparta; el tambor queda abajo (la lupa, arriba)
  shot(T.cada - 0.25, t => { const k = e2(pr(t, T.cada - 0.25, T.que4 - T.cada)); return orb(mx(-0.06, -0.2, k), mx(1.7, 2.2, k), mx(1.5, 1.95, k), mx(0.3, 0.44, k), 40); }, 'lupa');
  // 3 · la pregunta: el dron, alto, delante del coche: abajo el coche, arriba la autobomba (las tarjetas, debajo)
  const preg = k => CARMID.clone().addScaledVector(HD, mx(16.5, 18, k)).addScaledVector(pp, mx(5.5, 4, k)).add(V(0, mx(15.5, 17, k), 0));
  shot(T.que4 - 0.25, t => { const k = e2(pr(t, T.que4 - 0.25, T.compartir - T.que4));
    return apunta(preg(k), CARMID.clone().lerp(FLW, 0.5), 0.11, 40); }, 'pregunta', true);
  // 4 · ¡mándaselo! y la venta: el dron sigue subiendo y se aleja
  shot(T.compartir - 0.2, t => { const k = e3(pr(t, T.compartir - 0.2, T.end - T.compartir));
    const P = preg(1).addScaledVector(HD, 6 * k).add(V(0, 8 * k, 0));
    return apunta(P, CARMID.clone().lerp(FLW, mx(0.5, 0.9, k)), mx(0.11, 0.0, k), mx(40, 44, k)); }, 'cierre');
}
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag, corte = false) { SH.push({ t0, fn, tag, corte }); }
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (P, foco, despl, fov) => { const D = foco.clone().sub(P), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize();
  return lookAt(P, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
const flash = t => { const u = ((t % 0.9) + 0.9) % 0.9; return (u < 0.07 || (u > 0.14 && u < 0.21)) ? 1 : 0; };
function animar(t) {
  VIENTO.value = t;
  // el tambor: al tirar, gira un poco y se clava (patina); el coche tiembla un centímetro y no sale
  const k = tension(t);
  DRUM.rotation.z = -0.05 * k - 0.012 * k * Math.sin(t * 2 * Math.PI * 3.1);
  const tr = k * (0.004 + 0.003 * Math.sin(t * 2 * Math.PI * 4.3));
  EV.G.position.copy(CARPOSE.pos).addScaledVector(CARPOSE.f, -tr * 1.5);
  EV.G.quaternion.copy(CARPOSE.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -tr * 0.5));
  EV.G.updateMatrixWorld(true);
  { const e = EV.G.localToWorld(EYE_LOC.clone()), d = FLW.clone().sub(e).normalize(); HOOK.position.copy(e); HOOK.quaternion.setFromUnitVectors(V(1, 0, 0), d); }
  actualizaCable(t);
  const on = ((t * 1.45) % 1) < 0.5;
  EV.setHazards(on); OTROS.forEach((o, i) => o.setHazards(((t * 1.45 + 0.3 * (i + 1)) % 1) < 0.5));
  const f = flash(t), f2 = flash(t + 0.45);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); });
  if (LUZAZUL) LUZAZUL.intensity = 9 * Math.max(f, f2 * 0.6);
}
const MOVE = 0.7;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0 && !s.corte) { const a = SH[i - 1].fn(s.t0), d = Math.hypot(a[0] - v[0], a[1] - v[1], a[2] - v[2]); if (d < 5) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(a, v, u); } }
  return v;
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
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', SAND2 = '#E9D3A0', GREEN2 = '#3DDC84';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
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
    [['SI', 'QUIERES', 'SER', 'BOMBERO'], ['BOMBERO'], -1, T.coche - 0.12, GOLD2],
    [['ESTE', 'COCHE', 'PESA', '2', 'TONELADAS'], ['2', 'TONELADAS'], T.coche - 0.12, T.cabrestante1 - 0.15, GOLD2],
    [['Y', 'EL', 'CABRESTANTE', 'NO', 'PUEDE'], ['NO', 'PUEDE'], T.cabrestante1 - 0.15, T.le2 - 0.2, RED2],
    [['¿LE', 'FALTA', 'MOTOR?'], ['MOTOR?'], T.le2 - 0.2, T.no2 - 0.1, CYAN2],
    [['LE', 'SOBRA', 'CABLE', 'ENROLLADO'], ['SOBRA', 'CABLE'], T.no2 - 0.1, T.cada - 0.25, GOLD2],
    [['CADA', 'CAPA', '–10 %', 'DE', 'FUERZA'], ['–10 %'], T.diez - 0.1, T.que4 - 0.25, RED2],
    [['¿QUÉ', 'HACES?'], ['HACES?'], T.que4 - 0.2, T.c - 0.05, GOLD2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.c - 0.05, T.compartir - 0.3, GOLD2],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col, 100);
}
function rotulo(a, world, dx, dy, ymin, dibuja, xmax = 880, ymax = 1330) {
  if (a <= 0.01 || !world) return null;
  const p = proj(world); if (!p.ok) return null;
  const bx = cl(p.x + dx, 200, xmax), by = cl(p.y + dy, ymin, ymax);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.stroke();
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 17, p.y + Math.sin(ang) * 17); g.lineTo(bx, by); g.stroke(); }
  dibuja(bx, by); g.restore(); return { x: bx, y: by };
}
function caja2D(x, y, w, h, col) { rr(x - w / 2, y - h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); }
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function cruz(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -12); g.lineTo(12, 12); g.moveTo(12, -12); g.lineTo(-12, 12); g.stroke(); g.restore(); }
function pastilla(x, y, texto, colFondo, colTexto, icono = null) {
  g.font = '400 46px Bebas'; const wt = g.measureText(texto).width + (icono ? 100 : 48);
  rr(x - wt / 2, y - 30, wt, 60, 16); g.fillStyle = colFondo; g.fill();
  if (icono) { icono(x - wt / 2 + 36, y, 1, colTexto); txt(texto, x + 26, y + 17, 46, colTexto, 400, 'center', 'Bebas'); }
  else txt(texto, x, y + 17, 46, colTexto, 400, 'center', 'Bebas');
}
function etiquetas(t) {
  // el coche: 2.000 KG y, al decir «no puede», ✕ NO SALE
  rotulo(win(t, T.pesa - 0.12, T.le2 - 0.15), CARMID, 170, -300, 560, (x, y) => {
    g.font = '400 70px Bebas'; const tw = g.measureText('2.000 KG').width; caja2D(x, y, tw + 70, 96, GOLD2); txt('2.000 KG', x, y + 25, 70, '#FFFFFF', 400, 'center', 'Bebas');
    const kn = e2(pr(t, T.no1 - 0.1, 0.25)); if (kn > 0) { g.globalAlpha *= kn; pastilla(x, y + 92, 'NO SALE', RED2, '#FFFFFF', cruz); }
  }, 880, 1250);
  // el cabrestante (en el plano general)
  rotulo(win(t, T.cabrestante1 - 0.1, T.le2 - 0.15), WINW, -150, -330, 640, (x, y) => {
    g.font = '400 64px Bebas'; const tw = g.measureText('CABRESTANTE').width; caja2D(x, y, tw + 64, 90, '#FFFFFF'); txt('CABRESTANTE', x, y + 23, 64, '#FFFFFF', 400, 'center', 'Bebas');
  }, 880, 1250);
  // el motor: «MOTOR?» → al decir «No…», MOTOR ✓
  rotulo(win(t, T.motor - 0.15, T.cada - 0.25), MOTW, 120, -330, 620, (x, y) => {
    const ok = t > T.no2 - 0.05, lab = ok ? 'MOTOR' : 'MOTOR?'; g.font = '400 66px Bebas'; const tw = g.measureText(lab).width, w = tw + (ok ? 140 : 70);
    caja2D(x, y, w, 94, ok ? GREEN2 : CYAN2); txt(lab, x - (ok ? 35 : 0), y + 24, 66, '#FFFFFF', 400, 'center', 'Bebas');
    if (ok) { const kk = bk(pr(t, T.no2 - 0.05, 0.3)); g.save(); g.translate(x + w / 2 - 50, y); g.scale(kk, kk); g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fillStyle = GREEN2; g.fill(); check(0, 1, 1, '#08120c'); g.restore(); }
  }, 900, 1280);
  // el tambor: CABLE ENROLLADO · 5 CAPAS
  rotulo(win(t, T.sobra - 0.1, T.cada - 0.2), WINW, -130, 190, 620, (x, y) => {
    g.font = '400 66px Bebas'; const tw = g.measureText('CABLE ENROLLADO').width; caja2D(x, y, tw + 70, 94, GOLD2); txt('CABLE ENROLLADO', x, y + 24, 66, '#FFFFFF', 400, 'center', 'Bebas');
    const kc = e2(pr(t, T.enrollado - 0.1, 0.3)); if (kc > 0) { g.globalAlpha *= kc; pastilla(x, y + 90, '5 CAPAS', GOLD2, '#141006'); }
  }, 880, 1220);
}
// LA LUPA: el corte del tambor; las capas aparecen una a una (el tambor engorda) y la barra de fuerza baja un 10 % por capa
function lupa(t) {
  const t0 = T.cada - 0.25, t1 = T.que4 - 0.25, a = win(t, t0, t1); if (a <= 0.01) return;
  const cx = 540, cy = 790, RL = 300, s0 = bk(pr(t, t0, 0.45));
  const LT = [t0, T.capa + 0.08, T.engorda + 0.05, T.engorda + 0.38, T.tambor + 0.05];
  const FT = [T.quita - 0.05, T.diez - 0.12, T.diez + 0.33, T.fuerza - 0.1];
  const nC = LT.filter(x => t >= x).length, nF = FT.filter(x => t >= x).length;
  const pw = proj(WINW);
  g.save(); g.globalAlpha = a;
  // el hilo de la lupa al tambor
  if (pw.ok) { const ang = Math.atan2(pw.y - cy, pw.x - cx); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + Math.cos(ang) * RL * s0, cy + Math.sin(ang) * RL * s0); g.lineTo(pw.x, pw.y); g.stroke(); g.beginPath(); g.arc(pw.x, pw.y, 18, 0, 7); g.stroke(); }
  g.translate(cx, cy); g.scale(s0, s0);
  g.beginPath(); g.arc(0, 0, RL, 0, 7); const bg = g.createRadialGradient(0, -60, 40, 0, 0, RL); bg.addColorStop(0, '#2a3038'); bg.addColorStop(1, '#0c0f13'); g.fillStyle = bg; g.fill();
  g.lineWidth = 12; g.strokeStyle = '#F4F6F8'; g.stroke();
  g.save(); g.beginPath(); g.arc(0, 0, RL - 6, 0, 7); g.clip();
  // la brida (detrás), el núcleo y las capas de cable (circulitos de acero)
  const RC = 62, D = 30;
  g.beginPath(); g.arc(0, 0, RC + 5 * D + 26, 0, 7); g.fillStyle = '#1d2228'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#3b434c'; g.stroke();
  g.beginPath(); g.arc(0, 0, RC, 0, 7); const gc = g.createRadialGradient(-18, -18, 5, 0, 0, RC); gc.addColorStop(0, '#9aa1a8'); gc.addColorStop(1, '#4b5157'); g.fillStyle = gc; g.fill();
  g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fillStyle = '#20252b'; g.fill();
  for (let i = 0; i < nC; i++) {
    const r = RC + D * (i + 0.5), n = Math.floor(2 * Math.PI * r / (D * 1.02)), kin = e2(pr(t, LT[i], 0.3));
    const hl = nF > 0 && i === nF ? 1 : 0, nuevo = i === nC - 1 ? 1 - kin : 0;
    for (let j = 0; j < n; j++) {
      const an = j / n * 2 * Math.PI + i * 0.21 + nuevo * 0.6, px = Math.cos(an) * r, py = Math.sin(an) * r;
      g.globalAlpha = a * kin;
      const gg = g.createRadialGradient(px - 5, py - 5, 1, px, py, D / 2); gg.addColorStop(0, hl ? '#FFE2A0' : '#E3E7EB'); gg.addColorStop(1, hl ? '#B8860B' : '#6C737A');
      g.beginPath(); g.arc(px, py, D / 2 - 1.2, 0, 7); g.fillStyle = gg; g.fill();
    }
  }
  g.globalAlpha = a;
  // el radio: del eje a la capa de arriba (crece con cada capa) y el cable que sale tangente hacia la derecha
  const rTop = RC + D * (Math.max(nC, 1) - 0.5) + (nC > 0 ? (e2(pr(t, LT[nC - 1], 0.3)) - 1) * D : 0);
  g.strokeStyle = GOLD2; g.lineWidth = 7; g.setLineDash([16, 10]); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -rTop); g.stroke(); g.setLineDash([]);
  txt('r', 22, -rTop / 2 + 18, 56, GOLD2, 400, 'left', 'Bebas');
  g.strokeStyle = '#C9CED3'; g.lineWidth = D - 4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(0, -rTop); g.lineTo(RL + 20, -rTop); g.stroke();
  g.restore();
  // la etiqueta de las capas (arriba de la lupa) y el −10 % de cada capa nueva
  const lab = nC <= 1 ? '1 CAPA' : `${nC} CAPAS`;
  g.font = '400 58px Bebas'; const wl = g.measureText(lab).width + 50;
  rr(-wl / 2, -RL - 46, wl, 76, 20); g.fillStyle = GOLD2; g.fill(); txt(lab, 0, -RL + 10, 58, '#141006', 400, 'center', 'Bebas');
  if (nF > 0) { const kp = pr(t, FT[nF - 1], 0.4), s = bk(kp); g.save(); g.translate(RL - 30, -RL + 120); g.scale(s, s); g.globalAlpha = a * (1 - sm(0.7, 1.4, (t - FT[nF - 1]))); g.beginPath(); g.arc(0, 0, 64, 0, 7); g.fillStyle = RED2; g.fill(); txt('–10 %', 0, 18, 52, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  g.restore();
  // la barra de fuerza (debajo de la lupa): 100 % → 60 %
  const ab = a * e2(pr(t, T.quita - 0.4, 0.35)); if (ab <= 0.01) return;
  let val = 100; for (let i = 0; i < nF; i++) val -= 10 * e2(pr(t, FT[i], 0.3));
  g.save(); g.globalAlpha = ab;
  const bx = 150, by = 1145, bw = 780, bh = 66;
  rr(bx - 20, by - 70, bw + 40, bh + 100, 26); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  txt('FUERZA DEL CABRESTANTE', bx, by - 22, 46, '#D7DCE3', 400, 'left', 'Bebas');
  txt(`${Math.round(val)} %`, bx + bw, by - 22, 60, val < 99 ? RED2 : '#FFFFFF', 400, 'right', 'Bebas');
  rr(bx, by, bw, bh, 18); g.fillStyle = '#20262d'; g.fill();
  const fg = g.createLinearGradient(bx, 0, bx + bw, 0); fg.addColorStop(0, '#FF4B3E'); fg.addColorStop(1, '#FFC83D');
  rr(bx, by, bw * val / 100, bh, 18); g.fillStyle = fg; g.fill();
  for (let i = 1; i < 10; i++) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(bx + bw * i / 10 - 1.5, by, 3, bh); }
  g.restore();
}
// LAS OPCIONES sobre la escena: A (teal) el camión hacia el coche, B (naranja) el camión hacia atrás (más cable fuera),
// C (rosa) tirar más rápido (el tambor gira deprisa)
const LETC = { A: '#2DD4BF', B: '#FF8A3D', C: '#F0457A' };
function flechaSuelo(a, P0, P1, ancho, col, letra, k) {
  if (a <= 0.01) return;
  const d = P1.clone().sub(P0), L = d.length(); d.normalize(); const n = V(-d.z, 0, d.x);
  const Lk = L * e2(k), cab = Math.min(1.1, Lk * 0.5), q = (u, w) => proj(P0.clone().addScaledVector(d, u).addScaledVector(n, w));
  const pts = [q(0, -ancho / 2), q(Lk - cab, -ancho / 2), q(Lk - cab, -ancho * 1.25), q(Lk, 0), q(Lk - cab, ancho * 1.25), q(Lk - cab, ancho / 2), q(0, ancho / 2)];
  if (!pts.every(p => p.ok)) return;
  g.save(); g.globalAlpha = a * 0.92; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(8,10,14,0.85)'; g.stroke();
  const b = q(0, 0); g.globalAlpha = a; g.beginPath(); g.arc(b.x, b.y, 40, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0A0C10'; g.stroke();
  txt(letra, b.x, b.y + 20, 58, '#0A0C10', 400, 'center', 'Bebas');
  g.restore();
}
function opciones(t) {
  const q1 = T.compartir - 0.2;
  const y0 = 0.05;
  const nA = V(HD.z, 0, -HD.x);   // a la derecha del cable (visto desde la autobomba)
  const A0 = FLW.clone().addScaledVector(HD, 0.35).addScaledVector(nA, 0.7).setY(y0), A1 = FLW.clone().addScaledVector(HD, 2.5).addScaledVector(nA, 0.7).setY(y0);
  flechaSuelo(win(t, T.a - 0.05, q1), A0, A1, 0.55, LETC.A, 'A', pr(t, T.a - 0.05, 0.45));
  const B0 = TC.clone().addScaledVector(FWD, 3.2).addScaledVector(SIDE, 1.85).setY(y0), B1p = TC.clone().addScaledVector(FWD, -0.8).addScaledVector(SIDE, 1.85).setY(y0);
  flechaSuelo(win(t, T.b - 0.05, q1), B0, B1p, 0.55, LETC.B, 'B', pr(t, T.b - 0.05, 0.45));
  // C: flecha circular alrededor del tambor (gira deprisa)
  const aC = win(t, T.c - 0.05, q1);
  if (aC > 0.01) {
    const p = proj(WINW); if (p.ok) {
      const kk = e2(pr(t, T.c - 0.05, 0.4)), R0 = 70, rot = t * 5;
      g.save(); g.globalAlpha = aC; g.translate(p.x + 120, p.y - 40); g.lineWidth = 16; g.strokeStyle = LETC.C; g.lineCap = 'round';
      for (const o of [0, Math.PI]) { g.beginPath(); g.arc(0, 0, R0, rot + o, rot + o + 2.2 * kk); g.stroke();
        const ea = rot + o + 2.2 * kk, ex = Math.cos(ea) * R0, ey = Math.sin(ea) * R0, tx = -Math.sin(ea), ty = Math.cos(ea);
        g.beginPath(); g.moveTo(ex + tx * 28, ey + ty * 28); g.lineTo(ex - ty * 20, ey + tx * 20); g.lineTo(ex + ty * 20, ey - tx * 20); g.closePath(); g.fillStyle = LETC.C; g.fill(); }
      g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fillStyle = LETC.C; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0A0C10'; g.stroke();
      txt('C', 0, 20, 58, '#0A0C10', 400, 'center', 'Bebas');
      g.restore();
    }
  }
}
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
// LA VENTA: la página del temario (material de rescate: el cabestrante) → ÉLITE BOMBEROS → 75 €/mes, todo en PDF
function temario(t) {
  const a = win(t, T.descripcion - 0.1, T.end + 1) * (1 - e2(pr(t, T.marca - 0.25, 0.4)));
  if (a <= 0.01) return;
  const s = 0.75 + 0.25 * bk(pr(t, T.descripcion - 0.1, 0.5));
  g.save(); g.globalAlpha = a;
  txt('ESTO Y MUCHO MÁS', 540, 520, 92, GOLD2, 400, 'center', 'Bebas');
  g.translate(540, 1000); g.rotate(-0.035); g.scale(s, s);
  const w = 640, h = 820;
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; rr(-w / 2, -h / 2, w, h, 18); g.fillStyle = '#F7F5EF'; g.fill(); g.shadowBlur = 0;
  rr(-w / 2, -h / 2, w, 92, 18); g.fillStyle = '#20252C'; g.fill(); g.fillRect(-w / 2, -h / 2 + 60, w, 32);
  txt('TEMARIO · MATERIAL DE RESCATE', -w / 2 + 36, -h / 2 + 62, 42, '#FFFFFF', 400, 'left', 'Bebas');
  g.fillStyle = '#D23A2A'; rr(w / 2 - 110, -h / 2 + 22, 80, 48, 8); g.fill(); txt('PDF', w / 2 - 70, -h / 2 + 58, 36, '#FFFFFF', 400, 'center', 'Bebas');
  txt('EL CABRESTANTE', -w / 2 + 36, -h / 2 + 170, 60, '#1E232A', 400, 'left', 'Bebas');
  const linea = (y, f) => { g.fillStyle = '#C9C6BE'; rr(-w / 2 + 36, y, (w - 72) * f, 14, 7); g.fill(); };
  [0.95, 0.88, 0.92, 0.6].forEach((f, i) => linea(-h / 2 + 205 + i * 34, f));
  const kb = e2(pr(t, T.mucho - 0.15, 0.4));
  { const by = -h / 2 + 370, bh = 240; rr(-w / 2 + 26, by, w - 52, bh, 16); g.fillStyle = `rgba(255,200,61,${0.25 + 0.55 * kb})`; g.fill(); g.lineWidth = 5; g.strokeStyle = '#E2A21F'; g.stroke();
    txt('FUERZA Y CAPAS DE CABLE', -w / 2 + 50, by + 56, 40, '#7A4E00', 400, 'left', 'Bebas');
    txt('CADA CAPA EN EL TAMBOR', 0, by + 124, 52, '#1E232A', 400, 'center', 'Bebas');
    txt('≈ –10 % DE FUERZA', 0, by + 196, 66, '#1E232A', 400, 'center', 'Bebas'); }
  [0.9, 0.97, 0.7, 0.93, 0.85, 0.5].forEach((f, i) => linea(-h / 2 + 650 + i * 30, f));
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
    const kp = e2(pr(t, T.todo - 0.1, 0.4)); g.globalAlpha = a * kp;
    g.save(); g.translate(540, 1370);
    g.font = '400 60px Bebas'; const lt = 'TODO EL TEMARIO EN PDF · DESDE EL MINUTO 1', wt = g.measureText(lt).width, w = wt + 150;
    rr(-w / 2, -56, w, 112, 28); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 4; g.strokeStyle = GOLD2; g.stroke();
    g.fillStyle = '#D23A2A'; rr(-w / 2 + 28, -34, 64, 68, 8); g.fill(); txt('PDF', -w / 2 + 60, 12, 30, '#FFFFFF', 400, 'center', 'Bebas');
    txt(lt, 40, 21, 60, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
    g.globalAlpha = a * pr(t, T.minuto, 0.4);
    txt('elitebomberos.com · enlace en la bio', 540, 1500, 42, '#D5DBE4', 700, 'center');
  }
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    captions(t);
    etiquetas(t);
    lupa(t);
    opciones(t);
    const q1 = T.compartir - 0.2;
    // (las tarjetas, arriba: la escena de la pregunta va debajo)
    card(455, 'A', 'ACERCAR EL CAMIÓN', win(t, T.a - 0.05, q1));
    card(570, 'B', 'ALEJARLO Y SACAR MÁS CABLE', win(t, T.b - 0.05, q1));
    card(685, 'C', 'TIRAR MÁS RÁPIDO', win(t, T.c - 0.05, q1));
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
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, get H() { return HELP; }, get E() { return E; }, get T() { return T; }, get B1() { return B1; }, get B2() { return B2; }, get EV() { return EV; }, get AB() { return AB; }, EYE, FLW, TC, WINW, CARMID };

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
  } catch (e) { window.failed = 'cabrestante: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
