// «El programa de la Luna» · RELLENOS: los planos cortos de la frase 2 y de la frase 3 y el plano CLAVE de la frase 9.
//   «kennedy» (RELLENO, «En 1961, Kennedy se propuso llegar a la Luna antes de que acabara la década.»): cinco planos con corte seco,
//     cada corte en la palabra que nombra lo siguiente: «1961» en 3D sobre un atril con micrófonos de la época (sin persona) → en «Kennedy»,
//     los micrófonos de cerca → en «llegar», el cohete en su torre de lanzamiento, de noche, con focos → en «Luna», la Luna llena → el
//     calendario de pared con 1961 que, en «década», salta hasta 1969.
//   «hamilton» (RELLENO, «El equipo de Margaret Hamilton escribió las instrucciones para guiar la nave.»): el papel continuo con código que
//     cae de la impresora y se pliega en zigzag → en «Hamilton», la pila de listados tan alta como una persona (de espaldas) con
//     «• MARGARET HAMILTON Y SU EQUIPO» → en «instrucciones», las líneas de código de cerca.
//   «movil» (CLAVE, «Todo ese programa ocupaba menos que una sola foto de tu móvil.»): el módulo de memoria tejido (de taller.js) con
//     «TODO EL PROGRAMA: ≈ 72 KB»; una mano sube un móvil actual (sin marca) con una foto, «UNA FOTO: ≈ 3 MB», y el módulo encoge hasta
//     caber en una esquina de la foto (su área final es el 2,4 % de la foto: 72 KB de 3 MB).
// Todo cuelga de o.dur y de las marcas o.m (segundos desde el inicio del plano): los tiempos cambiarán con la voz de Javi.
// Metros. Cada escena es un grupo dentro de G con sus propias luces; solo se ve la del plano corto que toca.
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Font, FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { triTable } from 'three/addons/objects/MarchingCubes.js';
import { torno, ruido, normalMap, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI, D2 = PI / 180;
const CACHE = '../../../bomberados/plantillas/realismo/cache/';
let P = null;          // todo lo construido
let TALLER = null;     // taller.js (moduloCuerdas, lunaCielo) si ya existe

// ------------------------------------------------------------------ utilidades
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.c = c; return t;
}
const rrPath = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// rectángulo redondeado con las esquinas a mano (sin puntos casi repetidos: el bisel de ExtrudeGeometry no sale en cuña; lección del móvil)
function rrShape(w, h, r, seg = 24) {
  const x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2, Pt = [];
  const esq = (cx, cy, a0) => { for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * PI / 2; Pt.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a))); } };
  esq(x1 - r, y0 + r, -PI / 2); esq(x1 - r, y1 - r, 0); esq(x0 + r, y1 - r, PI / 2); esq(x0 + r, y0 + r, PI);
  const Q = []; for (const p of Pt) if (!Q.length || Q[Q.length - 1].distanceTo(p) > 1e-7) Q.push(p);
  if (Q[0].distanceTo(Q[Q.length - 1]) < 1e-7) Q.pop();
  return new THREE.Shape(Q);
}
// placa redondeada w × h (plano xy), grosor d centrado en z = 0, radio de esquina r, canto redondeado b
function placa(w, h, d, r, b, hueco = null, cs = 32) {
  const s = rrShape(w - 2 * b, h - 2 * b, Math.max(0.0002, r - b)); if (hueco) s.holes.push(new THREE.Path(rrShape(...hueco).getPoints(48).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.00002, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: cs });
  g.translate(0, 0, -(d - 2 * b) / 2); g.computeVertexNormals(); return g;
}
function uvPlanas(geo, w, h) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; }
const sombras = (o, cast = true, rec = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = rec; } }); return o; };
// cámara: siempre pone posición, mirada, fov y near/far (los de main.js por defecto, para no dejar nada cambiado a las otras piezas)
function camara(S, p, t, fov, near = 0.005, far = 900, roll = 0) {
  const c = S.cam; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(t); if (roll) c.rotateZ(roll);
  if (c.fov !== fov || c.near !== near || c.far !== far) { c.fov = fov; c.near = near; c.far = far; c.updateProjectionMatrix(); }
  c.updateMatrixWorld(true);
}
// punto del mundo que se ve en (sx, sy) de la pantalla (−1…1) a d metros delante de la cámara, y ancho de pantalla a esa distancia
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
const lerpV = (a, b, k) => a.clone().lerp(b, k);
// el plano corto que toca: lista [[nombre, inicio, fin], …] → { n, u (s desde que empezó), d (duración), k (u/d) }
function corte(L, tl) { let c = L[0]; for (const x of L) if (tl >= x[1]) c = x; const d = Math.max(0.01, c[2] - c[1]), u = tl - c[1]; return { n: c[0], u, d, k: cl(u / d) }; }

async function fuente(f, nombre, peso = '400') {
  try { const ff = new FontFace(nombre, `url(../../../engine/fonts/${f})`, { weight: peso }); await ff.load(); document.fonts.add(ff); return true; }
  catch (e) { console.error('ERROR fuente ' + f, e); return false; }
}

// ================================================================== MANO DE VERDAD
// La de «los dedos» y el microondas (projects/microondas/web/src/13_skin.js): UNA superficie suave hecha con un campo de distancias
// (falanges, metacarpos, almohadillas de la palma, pulgar y antebrazo unidos con un mínimo suave) convertido en malla con «marching
// cubes», con esqueleto y pesos (cada dedo se dobla por sus tres articulaciones). Mano derecha en reposo: dorso hacia +z, dedos hacia +y;
// unidades de la mano (el dedo corazón mide ≈ 1): × ≈ 0,1 m.
const hash = rnd;
// UV de la mano: proyección plana de toda la mano (x de −0,9 a 0,7 y y de −0,8 a 2,0 → 0…1), sin repetir: poros, pecas y pliegues
const UVM = (x, y) => [(x + 0.9) / 1.6, (y + 0.8) / 2.8];
// ruido de valor 3D suave (manchas de la piel, en unidades de la mano)
function ruido3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), hh = (a, b, c) => hash(a * 157.3 + b * 311.7 + c * 74.7);
  const L2 = (a, b, k) => a + (b - a) * k;
  return L2(L2(L2(hh(xi, yi, zi), hh(xi + 1, yi, zi), u), L2(hh(xi, yi + 1, zi), hh(xi + 1, yi + 1, zi), u), v),
    L2(L2(hh(xi, yi, zi + 1), hh(xi + 1, yi, zi + 1), u), L2(hh(xi, yi + 1, zi + 1), hh(xi + 1, yi + 1, zi + 1), u), v), w);
}
function skinMat() {
  // los pliegues (blanco sobre negro): la línea de la vida, las dos transversales, la base y las articulaciones de los dedos y otros finos;
  // los de la muñeca, apenas (en el render anterior parecían cicatrices)
  const N = 1024, pl = document.createElement('canvas'); pl.width = pl.height = N; const g = pl.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.strokeStyle = '#fff'; g.lineCap = 'round';
  const px = (x, y) => { const [u, v] = UVM(x, y); return [u * N, (1 - v) * N]; };
  const linea = (pts, wpx, a) => { g.globalAlpha = a; g.lineWidth = wpx; g.beginPath(); pts.forEach((p, i) => { const [X, Y] = px(...p); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); };
  linea([[-0.37, 0.63], [-0.25, 0.56], [-0.15, 0.44], [-0.10, 0.30], [-0.08, 0.16]], 4, 0.8);
  linea([[-0.37, 0.63], [-0.16, 0.585], [0.05, 0.535], [0.27, 0.47]], 3.5, 0.7);
  linea([[0.42, 0.62], [0.24, 0.665], [0.03, 0.72], [-0.17, 0.775]], 3.5, 0.7);
  linea([[-0.25, 0.09], [0, 0.08], [0.25, 0.09]], 2.5, 0.25);
  for (const d of HD.F) for (const s of [0.01, d.L[0], d.L[0] + d.L[1]]) {
    const c = [d.x + d.u[0] * s, d.y + d.u[1] * s], n = [d.u[1], -d.u[0]];
    for (const o of [-0.012, 0.012]) linea([[c[0] - n[0] * d.r * 0.8 + d.u[0] * o, c[1] - n[1] * d.r * 0.8 + d.u[1] * o], [c[0] + n[0] * d.r * 0.8 + d.u[0] * o, c[1] + n[1] * d.r * 0.8 + d.u[1] * o]], 2.2, 0.45);
  }
  for (let i = 0; i < 40; i++) { const x0 = -0.3 + hash(i * 3.3) * 0.6, y0 = 0.15 + hash(i * 5.7) * 0.6, a = hash(i * 7.1) * PI; linea([[x0, y0], [x0 + Math.cos(a) * 0.06, y0 + Math.sin(a) * 0.06]], 1.6, 0.3); }
  const id = g.getImageData(0, 0, N, N).data, hp = new Float32Array(N * N); for (let i = 0; i < N * N; i++) hp[i] = id[i * 4] / 255;
  const hb = blur(hp, N, N, 2, false);
  // color: blanco con poros, pecas muy suaves y los pliegues algo más oscuros y rojizos (la piel no es de un solo color)
  const map = canvasTex(N, N, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = hash(i * 1.3) * w, y = hash(i * 2.7) * h, r = 0.8 + hash(i * 4.1) * 3.2; c.fillStyle = hash(i * 7.7) > 0.5 ? 'rgba(140,82,60,0.05)' : 'rgba(255,236,222,0.07)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (let i = 0; i < 16000; i++) { c.fillStyle = 'rgba(105,55,40,0.08)'; c.fillRect(hash(i * 9.1) * w, hash(i * 3.9) * h, 1, 1); }
    const im = c.getImageData(0, 0, w, h);
    for (let i = 0; i < w * h; i++) { const k = hb[i]; im.data[i * 4] *= 1 - 0.16 * k; im.data[i * 4 + 1] *= 1 - 0.24 * k; im.data[i * 4 + 2] *= 1 - 0.26 * k; }
    c.putImageData(im, 0, 0);
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  // relieve: poros finos y los pliegues hundidos (poco: de lejos solo se notan por el color)
  const h = new Float32Array(N * N), poro = ruido(256, 256, 3, 3, 11);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = poro[((y * 5) % 256) * 256 + ((x * 5) % 256)] * 0.06 - hb[y * N + x] * 0.25;
  const nm = normalMap(h, N, N, 2.6, false); nm.wrapS = nm.wrapT = THREE.ClampToEdgeWrapping;
  // (normalMap de util.js ya sale en el convenio de three.js: normalScale positivo; con y negativa los pliegues salían en relieve)
  return new THREE.MeshPhysicalMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(0.8, 0.8), vertexColors: true, roughness: 0.6, sheen: 0.22, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xf0d6c6),
    clearcoat: 0.06, clearcoatRoughness: 0.5, emissive: 0x2a0f07, emissiveIntensity: 0.05 });
}
const HD = {
  F: [{ x: -0.31, y: 0.86, a: 5, L: [0.42, 0.25, 0.21], r: 0.094 }, { x: -0.1, y: 0.9, a: 0, L: [0.46, 0.29, 0.22], r: 0.098 },
    { x: 0.11, y: 0.87, a: -4, L: [0.43, 0.27, 0.21], r: 0.093 }, { x: 0.3, y: 0.79, a: -9, L: [0.34, 0.21, 0.19], r: 0.08 }],
  T: [[-0.25, 0.12, -0.04], [-0.46, 0.39, 0.01], [-0.585, 0.585, 0.045], [-0.67, 0.745, 0.065]], TR: [0.12, 0.108, 0.1, 0.088],
};
for (const d of HD.F) { const a = d.a * D2; d.u = [-Math.sin(a), Math.cos(a)]; const Pp = [[d.x, d.y]]; let s = 0; for (let j = 0; j < 3; j++) { s += j < 2 ? d.L[j] : d.L[2] - d.r * 0.8; Pp.push([d.x + d.u[0] * s, d.y + d.u[1] * s]); } d.P = Pp; }
function capP(a, b, ra, rb, zs) { const izs = 1 / zs, dx = b[0] - a[0], dy = b[1] - a[1], dz = ((b[2] || 0) - (a[2] || 0)) * izs; return { ax: a[0], ay: a[1], az: a[2] || 0, dx, dy, dz, ra, rb, izs, il2: 1 / (dx * dx + dy * dy + dz * dz) }; }
function capD(x, y, z, Q) { const px = x - Q.ax, py = y - Q.ay, pz = (z - Q.az) * Q.izs; let h = (px * Q.dx + py * Q.dy + pz * Q.dz) * Q.il2; h = h < 0 ? 0 : h > 1 ? 1 : h;
  const qx = px - Q.dx * h, qy = py - Q.dy * h, qz = pz - Q.dz * h; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (Q.ra + (Q.rb - Q.ra) * h); }
function ellD(x, y, z, E) { const a = (x - E[0]) / E[3], b = (y - E[1]) / E[4], c = (z - E[2]) / E[5]; return (Math.sqrt(a * a + b * b + c * c) - 1) * E[6]; }
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function sphD(x, y, z, K) { const a = x - K[0], b = y - K[1], c = (z - K[2]) / K[4]; return Math.sqrt(a * a + b * b + c * c) - K[3]; }
const HP = (() => {
  const meta = HD.F.map(d => capP([d.x * 0.62 - 0.01, 0.16, 0.03], [d.x - d.u[0] * 0.03, d.y - d.u[1] * 0.03, 0.03], 0.085, d.r * 1.05, 1.0));
  const fing = HD.F.map(d => [capP([...d.P[0], 0], [...d.P[1], 0], d.r, d.r * 0.93, 0.86), capP([...d.P[1], 0], [...d.P[2], 0], d.r * 0.93, d.r * 0.86, 0.86), capP([...d.P[2], 0], [...d.P[3], -d.r * 0.06], d.r * 0.86, d.r * 0.8, 0.86)]);
  const knk = HD.F.map(d => [[...d.P[1], 0.005, d.r * 0.955, 0.86], [...d.P[2], 0.004, d.r * 0.875, 0.86]]);
  const thumb = [0, 1, 2].map(j => capP(HD.T[j], HD.T[j + 1], HD.TR[j], HD.TR[j + 1], 0.86));
  const ell = [[-0.03, 0.47, -0.03, 0.38, 0.4, 0.12], [-0.25, 0.27, -0.07, 0.15, 0.2, 0.12], [0.27, 0.32, -0.05, 0.1, 0.3, 0.1]].map(e => [...e, Math.min(e[3], e[4], e[5])]);
  const arm = capP([0, 0.16, 0], [0.02, -2.2, 0], 0.27, 0.3, 0.66);
  return { meta, fing, knk, thumb, ell, arm };
})();
function sdPalm(x, y, z) { let p = capD(x, y, z, HP.meta[0]); for (let i = 1; i < 4; i++) p = smin(p, capD(x, y, z, HP.meta[i]), 0.1); for (const e of HP.ell) p = smin(p, ellD(x, y, z, e), 0.1); return smin(p, capD(x, y, z, HP.arm), 0.16); }
function sdFinger(x, y, z, i) { const F = HP.fing[i]; let f = Math.min(capD(x, y, z, F[0]), capD(x, y, z, F[1]), capD(x, y, z, F[2])); for (const K of HP.knk[i]) f = smin(f, sphD(x, y, z, K), 0.03); return f; }
function sdThumb(x, y, z) { return Math.min(capD(x, y, z, HP.thumb[0]), capD(x, y, z, HP.thumb[1]), capD(x, y, z, HP.thumb[2])); }
const WEB = capP([-0.43, 0.36, -0.01], [-0.29, 0.66, 0.0], 0.05, 0.045, 0.7);
function sdHand(x, y, z) { let d = smin(sdPalm(x, y, z), capD(x, y, z, WEB), 0.09); for (let i = 0; i < 4; i++) d = smin(d, sdFinger(x, y, z, i), 0.05); return smin(d, sdThumb(x, y, z), 0.07); }
const MC_E = [[0, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 0], [0, 0, 1, 1], [0, 0, 0, 2], [1, 0, 0, 2], [1, 1, 0, 2], [0, 1, 0, 2]];
const HAND_Y0 = -0.75;
function handGeo(h = 0.0085) {
  const x0 = -0.86, y0 = HAND_Y0, z0 = -0.27, nx = Math.ceil((0.56 - x0) / h) + 1, ny = Math.ceil((1.9 - y0) / h) + 1, nz = Math.ceil((0.27 - z0) / h) + 1;
  const F = new Float32Array(nx * ny * nz); let q = 0;
  for (let k = 0; k < nz; k++) { const z = z0 + k * h; for (let j = 0; j < ny; j++) { const y = y0 + j * h; for (let i = 0; i < nx; i++, q++) { const x = x0 + i * h; F[q] = -sdHand(x, y, z); } } }
  const id = (i, j, k) => i + nx * (j + ny * k), vmap = new Map(), Pp = [], I = [];
  const vert = (i, j, k, ax) => { const key = id(i, j, k) * 3 + ax; let v = vmap.get(key); if (v !== undefined) return v;
    const a = F[id(i, j, k)], b = F[ax === 0 ? id(i + 1, j, k) : ax === 1 ? id(i, j + 1, k) : id(i, j, k + 1)], t = a === b ? 0.5 : a / (a - b);
    v = Pp.length / 3; Pp.push(x0 + (i + (ax === 0 ? t : 0)) * h, y0 + (j + (ax === 1 ? t : 0)) * h, z0 + (k + (ax === 2 ? t : 0)) * h); vmap.set(key, v); return v; };
  const C = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let ci = 0; for (let c = 0; c < 8; c++) if (F[id(i + C[c][0], j + C[c][1], k + C[c][2])] < 0) ci |= 1 << c;
    if (ci === 0 || ci === 255) continue; const o = ci << 4;
    for (let e = 0; triTable[o + e] !== -1; e += 3) for (let m = 0; m < 3; m++) { const E = MC_E[triTable[o + e + m]]; I.push(vert(i + E[0], j + E[1], k + E[2], E[3])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setIndex(I);
  const n = Pp.length / 3, N = new Float32Array(n * 3), COL = new Float32Array(n * 3), UV = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), e = h * 0.5;
  const base = new THREE.Color(0xd6aa8a), red = new THREE.Color(0xcd9278), pale = new THREE.Color(0xe2bea5), cc = new THREE.Color();
  const ssm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let v = 0; v < n; v++) {
    const x = Pp[v * 3], y = Pp[v * 3 + 1], z = Pp[v * 3 + 2];
    const gx = sdHand(x + e, y, z) - sdHand(x - e, y, z), gy = sdHand(x, y + e, z) - sdHand(x, y - e, z), gz = sdHand(x, y, z + e) - sdHand(x, y, z - e), gl = Math.hypot(gx, gy, gz) || 1;
    N[v * 3] = gx / gl; N[v * 3 + 1] = gy / gl; N[v * 3 + 2] = gz / gl;
    { const [u, w] = UVM(x + z * 0.15, y); UV[v * 2] = u; UV[v * 2 + 1] = w; }
    let best = sdPalm(x, y, z), part = -1; for (let i = 0; i < 4; i++) { const d = sdFinger(x, y, z, i); if (d < best) { best = d; part = i; } } { const d = sdThumb(x, y, z); if (d < best) { best = d; part = 4; } }
    let w = [1, 0, 0, 0], b = [0, 0, 0, 0]; cc.copy(base);
    if (part >= 0 && part < 4) { const d = HD.F[part], s = (x - d.x) * d.u[0] + (y - d.y) * d.u[1];
      const w0 = ssm(-0.05, 0.06, s), w1 = ssm(d.L[0] - 0.035, d.L[0] + 0.035, s), w2 = ssm(d.L[0] + d.L[1] - 0.03, d.L[0] + d.L[1] + 0.03, s);
      const bi = 1 + part * 3; b = [0, bi, bi + 1, bi + 2]; w = [1 - w0, w0 * (1 - w1), w0 * w1 * (1 - w2), w0 * w1 * w2];
      const kn = Math.max(Math.exp(-(((s - d.L[0]) / 0.035) ** 2)), Math.exp(-(((s - d.L[0] - d.L[1]) / 0.03) ** 2)) * 0.8, Math.exp(-((s / 0.045) ** 2)) * 0.6) * ssm(0.035, 0.075, z);
      const tip = ssm(d.L[0] + d.L[1] + d.L[2] * 0.45, d.L[0] + d.L[1] + d.L[2], s);
      cc.lerp(red, cl(kn * 0.4 + tip * 0.4));
    } else if (part === 4) { const A = HD.T[1], B = HD.T[2], ux = B[0] - A[0], uy = B[1] - A[1], ul = Math.hypot(ux, uy), s = ((x - A[0]) * ux + (y - A[1]) * uy) / ul;
      const w1 = ssm(-0.04, 0.05, s), w2 = ssm(ul - 0.03, ul + 0.03, s); b = [0, 13, 14, 0]; w = [1 - w1, w1 * (1 - w2), w1 * w2, 0];
      cc.lerp(red, ssm(ul + 0.05, ul + 0.2, s) * 0.4);
    } else { cc.lerp(pale, ssm(-0.1, 0.12, z) * 0.2 * ssm(0.1, 0.6, y)); }
    // manchas suaves (dos escalas): la piel de verdad no es de un color liso
    const mn = (ruido3(x * 5 + 3, y * 5, z * 5) - 0.5) * 0.07 + (ruido3(x * 17, y * 17 + 5, z * 17) - 0.5) * 0.035;
    COL[v * 3] = cc.r * (1 + mn * 0.8); COL[v * 3 + 1] = cc.g * (1 + mn); COL[v * 3 + 2] = cc.b * (1 + mn * 1.1);
    for (let m = 0; m < 4; m++) { SI[v * 4 + m] = b[m]; SW[v * 4 + m] = w[m]; }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(COL, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  return g;
}
function nailMesh(r, L2) {
  const tex = canvasTex(64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#e7bcaf'); gr.addColorStop(0.16, '#dfa597'); gr.addColorStop(0.84, '#e2a99b'); gr.addColorStop(0.93, '#ecd0c5'); gr.addColorStop(1, '#f1ddd4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const m = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.18 });
  const geo = new THREE.CylinderGeometry(r * 0.76, r * 0.8, L2 * 0.6, 20, 1, true, -0.9, 1.8); geo.scale(1, 1, 0.92);
  const nm = new THREE.Mesh(geo, m); nm.position.y = L2 * 0.6; nm.renderOrder = 2; return nm;
}
// la mano derecha con su esqueleto, uñas y antebrazo (o.manga: color de la manga de punto que tapa el antebrazo)
function manoReal(o = {}) {
  const g = new THREE.Group(), geo = handGeo(o.h ?? 0.0085), om = skinMat();
  const root = new THREE.Bone(), bones = [root], fingers = [];
  for (const d of HD.F) { const b0 = new THREE.Bone(), b1 = new THREE.Bone(), b2 = new THREE.Bone(); b0.position.set(d.x, d.y, 0); b0.rotation.z = d.a * D2; b1.position.y = d.L[0]; b2.position.y = d.L[1];
    root.add(b0); b0.add(b1); b1.add(b2); bones.push(b0, b1, b2); fingers.push({ bones: [b0, b1, b2], L: d.L, r: d.r, d }); }
  const v3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const tq = (A, B) => { const y = v3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), z = v3(-0.7, 0, 0.72).normalize(); const x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const t1 = new THREE.Bone(), t2 = new THREE.Bone(), q1 = tq(HD.T[1], HD.T[2]), q2 = tq(HD.T[2], HD.T[3]);
  t1.position.set(...HD.T[1]); t1.quaternion.copy(q1); root.add(t1); t2.position.copy(v3(...HD.T[2]).sub(v3(...HD.T[1])).applyQuaternion(q1.clone().invert())); t2.quaternion.copy(q1.clone().invert().multiply(q2)); t1.add(t2); bones.push(t1, t2);
  t1.userData.q0 = t1.quaternion.clone(); t2.userData.q0 = t2.quaternion.clone();     // reposo (las poses giran desde aquí)
  const mesh = new THREE.SkinnedMesh(geo, om); mesh.add(root); g.add(mesh);
  g.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  // antebrazo: sigue al corte del campo (su sección en y = HAND_Y0 es la elipse del brazo)
  { const ya = HAND_Y0, x0 = 0.02 * (0.16 - ya) / 2.36, r0 = 0.27 + 0.03 * (0.16 - ya) / 2.36;
    const ag = new THREE.CylinderGeometry(r0, r0 + 0.03, 2.4, 48, 1, true); const c = ag.attributes.position.count, col = new Float32Array(c * 3), ccol = new THREE.Color(0xd99572);
    for (let i = 0; i < c; i++) { col[i * 3] = ccol.r; col[i * 3 + 1] = ccol.g; col[i * 3 + 2] = ccol.b; } ag.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const am = om.clone(); am.normalMap = null;
    const arm = new THREE.Mesh(ag, am); arm.scale.z = 0.66; arm.position.set(x0, ya - 1.2, 0); arm.receiveShadow = true; g.add(arm);
    if (o.manga !== undefined) {     // manga de jersey de punto (canalé); o.mangaY: altura del puño (unidades de la mano; 0 ≈ la muñeca)
      const nm = normalMap(blur(ruido(256, 64, 2, 2, 7).map((v, i) => Math.sin((i % 256) / 256 * PI * 2 * 48) * 0.5 + v * 0.6), 256, 64, 1), 256, 64, 1.2);
      nm.repeat.set(1, 3);
      const mg = new THREE.MeshStandardMaterial({ color: o.manga, roughness: 0.92, normalMap: nm, normalScale: new THREE.Vector2(1.2, 1.2) });
      const yc = o.mangaY ?? ya - 0.05, xc = 0.02 * (0.16 - yc) / 2.36, rc = 0.27 + 0.03 * (0.16 - yc) / 2.36;
      const sg = torno([[rc * 1.1, 0.0], [rc * 1.24, -0.05], [rc * 1.3, -0.14], [rc * 1.36, -0.6], [rc * 1.42, -3.0]], 48);   // (torno gira alrededor de z: z hacia el codo)
      sg.rotateX(-PI / 2); mg.side = THREE.DoubleSide; const sl = new THREE.Mesh(sg, mg); sl.scale.z = 0.74; sl.position.set(xc, yc, 0); sl.castShadow = true; sl.receiveShadow = true; g.add(sl);
      const puno = new THREE.Mesh(new THREE.TorusGeometry(rc * 1.16, 0.03, 10, 48), mg); puno.rotation.x = PI / 2; puno.scale.y = 0.74; puno.position.set(xc, yc - 0.005, 0); g.add(puno);
    }
  }
  fingers.forEach(F => { const nm = nailMesh(F.r, F.L[2]); F.bones[2].add(nm); F.nail = nm; });
  { const nm = nailMesh(HD.TR[2] * 0.98, 0.21); nm.position.y = 0.105; t2.add(nm); }
  g.userData = { fingers, thumb: { bones: [t1, t2] }, mesh };
  return g;
}
// pose: flexión de cada dedo por el nudillo (rad, hacia la palma; [pulgar, índice, corazón, anular, meñique]); abd: separación (rad);
// o.dedos[i] = [nudillo, medio, punta] (rad) para un dedo en concreto; o.tz / o.ty: giro del pulgar hacia los dedos / sobre sí mismo.
// El pulgar gira DESDE SU REPOSO (antes se pisaba la x de su Euler y el giro salía torcido: el pulgar se iba hacia fuera)
function poseMano(h, ang, abd = [], o = {}) {
  h.userData.fingers.forEach((f, i) => {
    const a = ang[i + 1] || 0, j = o.dedos && o.dedos[i];
    f.bones[0].rotation.set(-(j ? j[0] : a), 0, f.d.a * D2 + (abd[i + 1] || 0)); f.bones[1].rotation.set(-(j ? j[1] : a * 0.75), 0, 0); f.bones[2].rotation.set(-(j ? j[2] : a * 0.45), 0, 0);
  });
  const [t1, t2] = h.userData.thumb.bones, a = ang[0] || 0;
  t1.quaternion.copy(t1.userData.q0); if (o.tz) t1.rotateZ(o.tz); if (o.ty) t1.rotateY(o.ty); t1.rotateX(-a * 0.7);
  t2.quaternion.copy(t2.userData.q0); t2.rotateX(-a * 0.6 - (o.t2 || 0));
}

// ================================================================== MÓDULO DE MEMORIA (de taller.js; provisional mientras no exista)
function moduloProvisional() {
  // bastidor de aluminio de 150 × 56 mm con 6 filas de 26 anillos de ferrita (eje a lo largo de la fila: los hilos los enhebran como cuentas)
  // y los haces de hilo de cobre esmaltado que pasan por dentro o por fuera de cada anillo
  const G = new THREE.Group(), L = 0.150, H = 0.056, Dp = 0.020;
  const al = new THREE.MeshStandardMaterial({ color: 0xa9adb2, metalness: 1, roughness: 0.38 });
  const fer = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, metalness: 0.1, roughness: 0.42 });
  const cu = new THREE.MeshPhysicalMaterial({ color: 0xc26a3a, metalness: 1, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const marco = [];
  for (const sy of [-1, 1]) { const b = new RoundedBoxGeometry(L + 0.012, 0.007, Dp, 2, 0.0015); b.translate(0, sy * (H / 2 + 0.0035), 0); marco.push(b); }
  for (const sx of [-1, 1]) { const b = new RoundedBoxGeometry(0.008, H + 0.014, Dp + 0.004, 2, 0.0015); b.translate(sx * (L / 2 + 0.004), 0, 0); marco.push(b); }
  G.add(new THREE.Mesh(mergeGeometries(marco), al));
  const filas = 6, n = 26, R0 = 0.0024;
  const tor = new THREE.TorusGeometry(R0, 0.0009, 8, 20); tor.rotateY(PI / 2);
  const im = new THREE.InstancedMesh(tor, fer, filas * n), m4 = new THREE.Matrix4();
  let k = 0; for (let f = 0; f < filas; f++) for (let i = 0; i < n; i++) { m4.makeTranslation(-L / 2 + 0.006 + i * (L - 0.012) / (n - 1), -H / 2 + 0.006 + f * (H - 0.012) / (filas - 1), 0); im.setMatrixAt(k++, m4); }
  G.add(im);
  const hilos = [];
  for (let f = 0; f < filas; f++) for (let w = 0; w < 9; w++) {
    const y0 = -H / 2 + 0.006 + f * (H - 0.012) / (filas - 1), pts = [];
    for (let i = -1; i <= n; i++) { const x = -L / 2 + 0.006 + i * (L - 0.012) / (n - 1); const dentro = rnd(f * 131 + w * 17 + i * 3.1) > 0.45; const a = w / 9 * PI * 2;
      const rr = dentro ? R0 * 0.45 : R0 * 1.55; pts.push(V(x, y0 + Math.sin(a) * rr, Math.cos(a) * rr)); }
    hilos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 3, 0.00018, 4));
  }
  G.add(new THREE.Mesh(mergeGeometries(hilos), cu));
  sombras(G);
  G.userData.medida = V(L + 0.02, H + 0.014, Dp);
  return G;
}

// ================================================================== MÓVIL (genérico, sin marca; el de «la cámara del móvil», solo lo de delante)
const MV = { W: 0.0715, H: 0.147, T: 0.0078, R: 0.0102, B: 0.0011, GL: 0.00035 };
MV.FW = MV.W - 2 * MV.B + 0.0006; MV.FH = MV.H - 2 * MV.B + 0.0006; MV.FR = MV.R - MV.B + 0.0003;
MV.SW = MV.FW - 0.0026; MV.SH = MV.FH - 0.0026; MV.SR = MV.FR - 0.0013; MV.ZF = MV.T / 2 + MV.GL;
// la foto (vertical 3:4, a todo el ancho de la pantalla, centrada, con negro arriba y abajo como en la galería)
MV.FOTO = { w: MV.SW, h: MV.SW * 4 / 3, yc: 0.0 };
async function fotoMovil() {
  const Wc = 1000, Hc = Math.round(Wc * MV.SH / MV.SW), fh = Math.round(Wc * 4 / 3), top = Math.round((Hc - fh) / 2 - MV.FOTO.yc / MV.SH * Hc);
  let img = null;
  try { img = new Image(); img.src = CACHE + 'ph/hdri/cloud_layers_fondo.jpg'; await img.decode(); } catch (e) { console.error('ERROR foto del móvil (¿python3 projects/luna/preparar.py?)', e); img = null; }
  return canvasTex(Wc, Hc, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    if (img) {     // recorte de la panorámica alrededor del horizonte (≈ 40° × 53°: lo que abarca la cámara de un móvil)
      const ppd = img.width / 360, cx = 27 * ppd, cy = img.height / 2 - 7 * ppd, sw = 40 * ppd, sh = sw * 4 / 3;
      g.drawImage(img, cx - sw / 2, cy - sh / 2, sw, sh, 0, top, w, fh);
    } else {
      const gr = g.createLinearGradient(0, top, 0, top + fh); gr.addColorStop(0, '#5f86c4'); gr.addColorStop(0.55, '#cfe0f2'); gr.addColorStop(0.56, '#6f8a3e'); gr.addColorStop(1, '#556b2f');
      g.fillStyle = gr; g.fillRect(0, top, w, fh);
    }
  });
}
function movilCuerpo(fotoTex) {
  const G = new THREE.Group();
  const M = {
    marco: new THREE.MeshPhysicalMaterial({ color: 0x5a5e66, metalness: 1, roughness: 0.3, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
    banda: new THREE.MeshStandardMaterial({ color: 0x6c6862, metalness: 0.1, roughness: 0.55 }),
    trasera: new THREE.MeshPhysicalMaterial({ color: 0x30343b, metalness: 0, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.55 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x070708, metalness: 0.2, roughness: 0.45 }),
    hueco: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    cristal: new THREE.MeshPhysicalMaterial({ color: 0x030304, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
  };
  const marco = new THREE.Mesh(placa(MV.W, MV.H, MV.T, MV.R, MV.B, [MV.W - 0.003, MV.H - 0.003, MV.R - 0.0015]), M.marco); G.add(marco);
  for (const [x, y] of [[1, 0.052], [-1, 0.052], [1, -0.058], [-1, -0.058]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.0014, MV.T * 0.62), M.banda); b.position.set(x * (MV.W / 2 - 0.00038), y, 0); G.add(b); }
  const boton = (x, y, l) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0012, l, 6, 16), M.marco); b.scale.set(0.55, 1, 1.15); b.position.set(x, y, 0); G.add(b); };
  boton(MV.W / 2 + 0.0001, 0.026, 0.017); boton(-MV.W / 2 - 0.0001, 0.036, 0.009); boton(-MV.W / 2 - 0.0001, 0.019, 0.011); boton(-MV.W / 2 - 0.0001, 0.004, 0.011);
  const frente = new THREE.Mesh(placa(MV.FW, MV.FH, MV.GL * 2, MV.FR, 0.00025), M.cristal); frente.position.z = MV.T / 2; G.add(frente);
  const trasera = new THREE.Mesh(placa(MV.FW, MV.FH, MV.GL * 2, MV.FR, 0.00025), M.trasera); trasera.position.z = -MV.T / 2; G.add(trasera);
  G.add(new THREE.Mesh(placa(MV.W - 0.003, MV.H - 0.003, MV.T - 0.0006, MV.R - 0.0015, 0), M.negro));   // (redondeada: una caja asomaba por las esquinas)
  // la pantalla encendida (la foto); se ve con su brillo propio (no la ilumina la escena)
  const pm = new THREE.MeshBasicMaterial({ map: fotoTex, color: new THREE.Color(0.93, 0.93, 0.93) });
  const pantalla = new THREE.Mesh(uvPlanas(new THREE.ShapeGeometry(rrShape(MV.SW, MV.SH, MV.SR), 20), MV.SW, MV.SH), pm); pantalla.position.z = MV.ZF + 0.00002; G.add(pantalla);
  const frontal = new THREE.Mesh(new THREE.CircleGeometry(0.0017, 32), M.hueco); frontal.position.set(0, MV.SH / 2 - 0.0058, MV.ZF + 0.00004); G.add(frontal);
  // el cristal de delante: solo sus reflejos (negro sumado: las cajas de luz se reflejan encima de la foto, como en uno de verdad)
  const reflejo = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(MV.FW - 0.0004, MV.FH - 0.0004, MV.FR - 0.0002), 20), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.25 }));
  reflejo.position.z = MV.ZF + 0.00007; reflejo.renderOrder = 3; G.add(reflejo);
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
  marco.receiveShadow = trasera.receiveShadow = true;
  return { G, pantalla };
}

async function escenaMovil(S) {
  const G = new THREE.Group(); G.name = 'movil';
  const foto = await fotoMovil();
  const mv = movilCuerpo(foto);
  const telefono = new THREE.Group(); telefono.add(mv.G); G.add(telefono);
  // la mano (derecha) que lo sujeta por detrás: los dedos detrás del móvil, el pulgar por el canto derecho
  const mano = manoReal({ manga: 0x2b2d31, mangaY: 0.03 }); mano.scale.setScalar(0.089);   // (mano de ≈ 16 cm, de la muñeca a la punta del corazón; jersey hasta la muñeca)
  telefono.add(mano);
  // TODO EL PROGRAMA: los seis módulos de memoria tejida del ordenador (36.864 palabras ≈ 72 KB entre los seis; FUENTES.md), uno detrás
  // de otro como en su bandeja; el de delante, abierto (se ven los anillos y los hilos), los de detrás con su tapa. Los de taller.js.
  let mod = null, frente = null;
  if (TALLER && TALLER.moduloCuerdas) {
    try {
      mod = new THREE.Group(); mod.name = 'seisModulos';
      for (let i = 0; i < 6; i++) {
        const mi = TALLER.moduloCuerdas(S, 'bajo'), u = mi.userData;
        if (i > 0) { u.tapa(1); if (u.hilos) u.hilos.visible = false; if (u.nucleos) u.nucleos.visible = false; }   // (tapados: no hace falta pintar sus hilos)
        mi.position.z = -0.018 * i; mod.add(mi); if (!i) frente = mi;
      }
    } catch (e) { console.error('ERROR moduloCuerdas', e); mod = null; }
  }
  const provisional = !mod; if (!mod) { mod = moduloProvisional(); frente = mod; }
  const bb = new THREE.Box3().setFromObject(mod), med = bb.getSize(V()), cen = bb.getCenter(V());
  const bf = new THREE.Box3().setFromObject(frente), caraW = bf.max.x - bf.min.x, caraH = bf.max.y - bf.min.y;   // la cara de delante
  const piv = new THREE.Group(); mod.position.sub(cen); piv.add(mod); G.add(piv);
  // luces: principal (arriba a la izquierda, algo cálida, con sombra), relleno frío desde la derecha y contra desde atrás
  const key = new THREE.SpotLight(0xfff0e0, 11, 0, 0.45, 0.6, 2); key.position.set(-0.62, 0.42, 0.42); key.target.position.set(0, -0.02, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.002; key.shadow.camera.near = 0.2; key.shadow.camera.far = 2;
  const fill = new THREE.SpotLight(0xe6eeff, 1.2, 0, 0.7, 0.8, 2); fill.position.set(0.6, 0.0, 0.5); fill.target.position.set(0, 0, 0);
  const rim = new THREE.SpotLight(0xffffff, 7, 0, 0.5, 0.7, 2); rim.position.set(0.35, 0.40, -0.45); rim.target.position.set(0, -0.03, 0);
  G.add(key, key.target, fill, fill.target, rim, rim.target);
  return { G, telefono, mano, piv, mod, med, caraW, caraH, provisional };
}

// el plano «movil» (CLAVE, un solo plano). «Todo ese programa» → el módulo grande, delante, con «TODO EL PROGRAMA: ≈ 72 KB»; «menos» → la
// mano sube el móvil por detrás (el módulo tapa la foto); «foto» → «UNA FOTO: ≈ 3 MB» y el módulo encoge hasta la esquina de arriba a la
// izquierda de la foto, donde acaba en «móvil» ocupando el 2,4 % de su área.
// La mano por defecto (v las cambia en el laboratorio: plano 'prueba_mano'): pinza de enseñar el móvil, los dedos detrás y el pulgar que
// da la vuelta al canto derecho y apoya la yema en el borde del cristal
const AGARRE = { rot: [0, PI, 0.03], pos: [-0.009, -0.103, -0.0116], ang: [1.08, 0.04, 0.03, 0.05, 0.08], abd: [0, -0.17, -0.05, 0.08, 0.17], tz: 0, ty: 0, t2: 0 };
function poseMovil(E, tl, m, dur, v = {}) {
  const mM = m.menos ?? 0.44 * dur, mF = m.foto ?? 0.70 * dur, mT = m.movil ?? 0.84 * dur;
  // el móvil sube con la mano en «menos» (desde abajo, fuera del cuadro) y se queda, un poco inclinado hacia atrás
  const sube = eo(sm(tl, mM - 0.22, mM + 0.5));
  E.telefono.position.set(0, lerp(-0.26, 0, sube), 0);
  E.telefono.rotation.set(-0.08 + 0.10 * (1 - sube), 0.12, -0.03);
  E.telefono.updateMatrixWorld(true);
  // la mano
  const H = E.mano, A = { ...AGARRE, ...v };
  H.rotation.set(...A.rot); H.position.set(...A.pos);
  poseMano(H, A.ang, A.abd, A);
  // los módulos: delante de la foto, girados para que se vea que son seis → encogen hasta la esquina de arriba a la izquierda de la foto
  // (el área final de la cara de delante = 2,4 % de la foto: 72 KB de 3 MB)
  const F = MV.FOTO, s1 = Math.sqrt(0.024 * F.w * F.h / (E.caraW * E.caraH)), w1 = E.caraW * s1, h1 = E.caraH * s1, marg = F.w * 0.04;
  const pEsq = E.telefono.localToWorld(V(-F.w / 2 + marg + w1 / 2, F.yc + F.h / 2 - marg - h1 / 2, MV.ZF + E.med.z * s1 / 2 + 0.0008));
  const s0 = 0.098 / E.caraW, p0 = E.telefono.localToWorld(V(0.004, F.yc + 0.006, MV.ZF + 0.058));
  p0.y = Math.max(p0.y, 0.006);        // (mientras el móvil aún no ha subido, los módulos se quedan en su sitio)
  const k = eio(sm(tl, mF - 0.05, mT + 0.40));
  E.piv.position.copy(lerpV(p0, pEsq, k));
  E.piv.scale.setScalar(lerp(s0, s1, k));
  const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.10, -0.42 + 0.05 * sm(tl, 0, mM), 0)), q1 = E.telefono.quaternion.clone();
  E.piv.quaternion.slerpQuaternions(q0, q1, eio(sm(tl, mF - 0.25, mT + 0.4)));
  E.piv.updateMatrixWorld(true);
  return { k, F };
}
// laboratorio: variantes de la mano (o.variantes[i] cambia AGARRE); t = i → de frente, t = i + 0,5 → desde la derecha
function planoPruebaMano(S, tl, o) {
  const E = P.movil, i = Math.floor(tl + 1e-3), vs = o.variantes || [{}], v = vs[Math.min(i, vs.length - 1)];
  E.G.visible = true; poseMovil(E, 99, o.m || {}, o.dur || 3.91, v);
  if (tl - i < 0.25) camara(S, V(0.0, 0.0, 0.40), V(0.004, -0.045, 0), 30);
  else camara(S, V(0.26, -0.02, 0.15), V(0.02, -0.06, 0), 30);
  return { entorno: 'softbox', entornoOpc: { int: 0.9, fondo: 0x000000 }, rotulos: [] };
}
function planoMovil(S, tl, o) {
  const E = P.movil, m = o.m || {}, dur = o.dur || 3.91;
  const mP = m.programa ?? 0.17 * dur, mM = m.menos ?? 0.44 * dur, mF = m.foto ?? 0.70 * dur;
  E.G.visible = true;
  const { k, F } = poseMovil(E, tl, m, dur);
  // cámara: un empujón muy suave al módulo; al subir el móvil se aparta un poco para verlo entero; al final se acerca al móvil
  const tA = V(0, 0.018, 0), pA = V(0.006, 0.040, 0.40), tB = V(0, 0.014, 0), pB = V(0.0, 0.036, 0.465), tC = V(-0.003, 0.016, 0), pC = V(-0.003, 0.034, 0.44);
  const kAB = eio(sm(tl, mM - 0.15, mF)), kBC = eio(sm(tl, mF + 0.05, dur + 0.2));
  const pc = lerpV(lerpV(pA, pB, kAB), pC, kBC).add(V(0, 0, 0.012 * (1 - sm(tl, 0, mM)))), tc = lerpV(lerpV(tA, tB, kAB), tC, kBC);
  camara(S, pc, tc, 35);
  // rótulos (arriba del todo: los subtítulos van a y ≈ −0,49): «UNA FOTO» arriba en «foto» y «TODO EL PROGRAMA» baja un hueco
  const cam = S.cam, d = 0.42, rot = [];
  const opP = sm(tl, mP, mP + 0.16), opF = sm(tl, mF - 0.02, mF + 0.14);
  if (opF > 0) rot.push({ txt: 'UNA FOTO: ≈ 3 MB', pos: enPantalla(cam, 0, 0.855, d), w: anchoPant(cam, 0.80, d), op: opF });
  if (opP > 0) {
    const yL = lerp(0.855, 0.70, eio(sm(tl, mF - 0.32, mF - 0.04)));      // («TODO EL PROGRAMA» deja sitio justo antes de «foto»)
    const pm = E.piv.localToWorld(V(-E.med.x * 0.25, E.med.y * 0.5, E.med.z * 0.5));
    rot.push({ txt: 'TODO EL PROGRAMA: ≈ 72 KB', pos: enPantalla(cam, 0, yL, d), w: anchoPant(cam, 0.90, d), op: opP, linea: pm, lineaDesde: enPantalla(cam, lerp(-0.08, -0.30, k), yL - 0.042, d) });
  }
  return { entorno: 'softbox', entornoOpc: { int: 0.9, fondo: 0x000000 }, rotulos: rot, exposicion: 1.0 };
}

// ================================================================== CORTES (planos cortos, colgados de las marcas)
// «kennedy»: «1961» + atril hasta «Kennedy» → micrófonos («Kennedy se propuso») → cohete (≈ «llegar») → Luna («Luna») → calendario
// (≈ «acabara»: enseña 1961 y en «década» salta a 1969). Con la voz de Javi: 1,96 · 0,78 · 0,63 · 0,94 · 1,02 s.
function cortesKennedy(o) {
  const m = o.m || {}, dur = o.dur || 5.33;
  const mk = m.kennedy ?? dur * 0.37, ml = m.luna ?? dur * 0.63, md = m.decada ?? dur * 0.90;
  const cC = lerp(mk, ml, 0.55), cK = Math.min(lerp(ml, md, 0.65), md - 0.3);
  return [['atril', 0, mk], ['micros', mk, cC], ['cohete', cC, ml], ['luna', ml, cK], ['calendario', cK, dur]];
}
// «hamilton»: el papel que cae y se apila → en «Hamilton», la pila con el rótulo → en «instrucciones», el código de cerca (1,12 · 1,20 · 1,63 s)
function cortesHamilton(o) {
  const m = o.m || {}, dur = o.dur || 3.95;
  const mh = m.hamilton ?? dur * 0.28, mi = m.instrucciones ?? dur * 0.59;
  return [['impresora', 0, mh], ['pila', mh, mi], ['codigo', mi, dur]];
}

// ================================================================== BUILD
export async function build(S) {
  const G = new THREE.Group(); G.name = 'rellenos'; S.scene.add(G);
  try { TALLER = await import('./taller.js'); } catch (e) { TALLER = null; }
  P = { G };
  P.movil = await escenaMovil(S); G.add(P.movil.G);
  for (const k in P) if (k !== 'G' && P[k].G) P[k].G.visible = false;
  return { G };
}

export function plano(S, nombre, tl, o = {}) {
  for (const k in P) if (k !== 'G' && P[k].G) P[k].G.visible = false;
  if (nombre === 'movil') return planoMovil(S, tl, o);
  if (nombre === 'prueba_mano') return planoPruebaMano(S, tl, o);
  return { entorno: 'softbox', rotulos: [] };
}
