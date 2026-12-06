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
  for (const [A, B] of [[HD.T[2], HD.T[3]], [HD.T[1], HD.T[2]]]) {      // las arrugas de los nudillos del pulgar
    const ux = B[0] - A[0], uy = B[1] - A[1], ul = Math.hypot(ux, uy), u = [ux / ul, uy / ul], n = [u[1], -u[0]];
    for (const o of [-0.018, -0.006, 0.006, 0.018]) linea([[A[0] - n[0] * 0.075 + u[0] * o + 0.015, A[1] - n[1] * 0.075 + u[1] * o], [A[0] + n[0] * 0.075 + u[0] * o + 0.015, A[1] + n[1] * 0.075 + u[1] * o]], 1.8, 0.45);
  }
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
// (proporciones de mano fina, las mismas que la mano de mujer de taller.js: con las de «los dedos» los dedos salían gruesos, de dibujo)
const HD = {
  F: [{ x: -0.30, y: 0.86, a: 5, L: [0.43, 0.26, 0.22], r: 0.083 }, { x: -0.1, y: 0.9, a: 0, L: [0.47, 0.30, 0.23], r: 0.086 },
    { x: 0.10, y: 0.87, a: -4, L: [0.44, 0.28, 0.22], r: 0.082 }, { x: 0.28, y: 0.79, a: -9, L: [0.35, 0.22, 0.20], r: 0.071 }],
  T: [[-0.24, 0.12, -0.04], [-0.44, 0.39, 0.01], [-0.565, 0.585, 0.045], [-0.65, 0.75, 0.065]], TR: [0.11, 0.097, 0.09, 0.079],
};
const ARM = { r0: 0.235, r1: 0.27 };     // radio del antebrazo en la muñeca (y = 0,16) y a 2,36 unidades hacia el codo
for (const d of HD.F) { const a = d.a * D2; d.u = [-Math.sin(a), Math.cos(a)]; const Pp = [[d.x, d.y]]; let s = 0; for (let j = 0; j < 3; j++) { s += j < 2 ? d.L[j] : d.L[2] - d.r * 0.8; Pp.push([d.x + d.u[0] * s, d.y + d.u[1] * s]); } d.P = Pp; }
function capP(a, b, ra, rb, zs) { const izs = 1 / zs, dx = b[0] - a[0], dy = b[1] - a[1], dz = ((b[2] || 0) - (a[2] || 0)) * izs; return { ax: a[0], ay: a[1], az: a[2] || 0, dx, dy, dz, ra, rb, izs, il2: 1 / (dx * dx + dy * dy + dz * dz) }; }
function capD(x, y, z, Q) { const px = x - Q.ax, py = y - Q.ay, pz = (z - Q.az) * Q.izs; let h = (px * Q.dx + py * Q.dy + pz * Q.dz) * Q.il2; h = h < 0 ? 0 : h > 1 ? 1 : h;
  const qx = px - Q.dx * h, qy = py - Q.dy * h, qz = pz - Q.dz * h; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (Q.ra + (Q.rb - Q.ra) * h); }
function ellD(x, y, z, E) { const a = (x - E[0]) / E[3], b = (y - E[1]) / E[4], c = (z - E[2]) / E[5]; return (Math.sqrt(a * a + b * b + c * c) - 1) * E[6]; }
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function sphD(x, y, z, K) { const a = x - K[0], b = y - K[1], c = (z - K[2]) / K[4]; return Math.sqrt(a * a + b * b + c * c) - K[3]; }
const HP = (() => {
  const meta = HD.F.map(d => capP([d.x * 0.62 - 0.01, 0.16, 0.03], [d.x - d.u[0] * 0.03, d.y - d.u[1] * 0.03, 0.03], 0.078, d.r * 1.05, 1.0));
  const fing = HD.F.map(d => [capP([...d.P[0], 0], [...d.P[1], 0], d.r, d.r * 0.92, 0.86), capP([...d.P[1], 0], [...d.P[2], 0], d.r * 0.92, d.r * 0.84, 0.86), capP([...d.P[2], 0], [...d.P[3], -d.r * 0.06], d.r * 0.84, d.r * 0.76, 0.86)]);
  const knk = HD.F.map(d => [[...d.P[1], 0.005, d.r * 0.95, 0.86], [...d.P[2], 0.004, d.r * 0.86, 0.86]]);
  const thumb = [0, 1, 2].map(j => capP(HD.T[j], HD.T[j + 1], HD.TR[j], HD.TR[j + 1], 0.86));
  const ell = [[-0.03, 0.47, -0.03, 0.35, 0.4, 0.11], [-0.24, 0.27, -0.07, 0.14, 0.2, 0.11], [0.25, 0.32, -0.05, 0.09, 0.3, 0.095]].map(e => [...e, Math.min(e[3], e[4], e[5])]);
  const arm = capP([0, 0.16, 0], [0.02, -2.2, 0], ARM.r0, ARM.r1, 0.66);
  return { meta, fing, knk, thumb, ell, arm };
})();
function sdPalm(x, y, z) { let p = capD(x, y, z, HP.meta[0]); for (let i = 1; i < 4; i++) p = smin(p, capD(x, y, z, HP.meta[i]), 0.1); for (const e of HP.ell) p = smin(p, ellD(x, y, z, e), 0.1); return smin(p, capD(x, y, z, HP.arm), 0.16); }
function sdFinger(x, y, z, i) { const F = HP.fing[i]; let f = Math.min(capD(x, y, z, F[0]), capD(x, y, z, F[1]), capD(x, y, z, F[2])); for (const K of HP.knk[i]) f = smin(f, sphD(x, y, z, K), 0.03); return f; }
function sdThumb(x, y, z) { return Math.min(capD(x, y, z, HP.thumb[0]), capD(x, y, z, HP.thumb[1]), capD(x, y, z, HP.thumb[2])); }
const WEB = capP([-0.42, 0.36, -0.01], [-0.28, 0.66, 0.0], 0.045, 0.04, 0.7);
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
      const kn = Math.max(Math.exp(-(((s - d.L[0]) / 0.035) ** 2)), Math.exp(-(((s - d.L[0] - d.L[1]) / 0.03) ** 2)) * 0.8, Math.exp(-((s / 0.045) ** 2)) * 0.6) * ssm(0.03, 0.07, z);
      const tip = ssm(d.L[0] + d.L[1] + d.L[2] * 0.4, d.L[0] + d.L[1] + d.L[2], s);
      cc.lerp(red, cl(kn * 0.55 + tip * 0.5));
    } else if (part === 4) { const A = HD.T[1], B = HD.T[2], ux = B[0] - A[0], uy = B[1] - A[1], ul = Math.hypot(ux, uy), s = ((x - A[0]) * ux + (y - A[1]) * uy) / ul;
      const w1 = ssm(-0.04, 0.05, s), w2 = ssm(ul - 0.03, ul + 0.03, s); b = [0, 13, 14, 0]; w = [1 - w1, w1 * (1 - w2), w1 * w2, 0];
      // la yema más rosada, el nudillo del medio algo rojo por fuera y la base (eminencia tenar) más amarillenta
      const dors = ssm(-0.02, 0.06, z - x * 0.4 - 0.25);
      cc.lerp(pale, ssm(0.05, -0.12, s) * 0.35).lerp(red, cl(ssm(ul + 0.05, ul + 0.22, s) * 0.5 + Math.exp(-(((s - ul) / 0.04) ** 2)) * 0.4 * dors));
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
  { const ya = HAND_Y0, x0 = 0.02 * (0.16 - ya) / 2.36, dr = (ARM.r1 - ARM.r0) / 2.36, r0 = ARM.r0 + dr * (0.16 - ya);
    const ag = new THREE.CylinderGeometry(r0, r0 + dr * 2.4, 2.4, 48, 1, true); const c = ag.attributes.position.count, col = new Float32Array(c * 3), ccol = new THREE.Color(0xd99572);
    for (let i = 0; i < c; i++) { col[i * 3] = ccol.r; col[i * 3 + 1] = ccol.g; col[i * 3 + 2] = ccol.b; } ag.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const am = om.clone(); am.normalMap = null;
    const arm = new THREE.Mesh(ag, am); arm.scale.z = 0.66; arm.position.set(x0, ya - 1.2, 0); arm.receiveShadow = true; g.add(arm);
    if (o.manga !== undefined) {     // manga de jersey de punto (canalé); o.mangaY: altura del puño (unidades de la mano; 0 ≈ la muñeca)
      const nm = normalMap(blur(ruido(256, 64, 2, 2, 7).map((v, i) => Math.sin((i % 256) / 256 * PI * 2 * 48) * 0.5 + v * 0.6), 256, 64, 1), 256, 64, 1.2);
      nm.repeat.set(1, 3);
      const mg = new THREE.MeshStandardMaterial({ color: o.manga, roughness: 0.92, normalMap: nm, normalScale: new THREE.Vector2(1.2, 1.2) });
      const yc = o.mangaY ?? ya - 0.05, xc = 0.02 * (0.16 - yc) / 2.36, rc = ARM.r0 + dr * (0.16 - yc) + 0.02;
      const sg = torno([[rc * 1.1, 0.0], [rc * 1.24, -0.05], [rc * 1.3, -0.14], [rc * 1.36, -0.6], [rc * 1.42, -3.0]], 48);   // (torno gira alrededor de z: z hacia el codo)
      sg.rotateX(-PI / 2); mg.side = THREE.DoubleSide; const sl = new THREE.Mesh(sg, mg); sl.scale.z = 0.74; sl.position.set(xc, yc, 0); sl.castShadow = true; sl.receiveShadow = true; g.add(sl);
      const puno = new THREE.Mesh(new THREE.TorusGeometry(rc * 1.16, 0.03, 10, 48), mg); puno.rotation.x = PI / 2; puno.scale.y = 0.74; puno.position.set(xc, yc - 0.005, 0); g.add(puno);
    }
  }
  fingers.forEach(F => { const nm = nailMesh(F.r, F.L[2]); F.bones[2].add(nm); F.nail = nm; });
  // la uña del pulgar: un poco más grande que la falange (con el radio de antes quedaba DENTRO de la piel y no se veía)
  { const nm = nailMesh(0.106, 0.2); nm.position.y = 0.125; t2.add(nm); }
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
  // (el antebrazo, la manga y el puño quedan siempre por debajo del cuadro, que corta el canto de abajo del móvil: fuera; costaban
  // ≈ 3,8 s por fotograma a PR = 1 sin verse)
  for (const c of mano.children) if (!c.isSkinnedMesh) c.visible = false;
  // (la mano, en penumbra: casi no le llega la luz del estudio; se leen el pulgar y los cantos de los dedos con la luz de contra.
  // Ojo: en three r170, si el material no tiene envMap propio usa la intensidad de la escena e ignora la suya: planoMovil le pone el del entorno)
  const manoMats = []; mano.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if ('envMapIntensity' in m && !manoMats.includes(m)) manoMats.push(m); }); });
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
  piv.traverse(o => { if (o.isMesh) o.receiveShadow = false; });   // (la bandera de abajo no le puede dejar media cara a oscuras)
  // luces: principal (arriba a la izquierda, algo cálida, con sombra), relleno frío desde la derecha y contra desde atrás
  const key = new THREE.SpotLight(0xfff0e0, 11, 0, 0.36, 0.75, 2); key.position.set(-0.62, 0.42, 0.42); key.target.position.set(0.01, 0.035, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.002; key.shadow.camera.near = 0.2; key.shadow.camera.far = 2;
  // relleno estrecho, sobre la foto y el módulo (con el de antes, ancho, la base de la palma salía tan clara como la foto: de maniquí);
  // la mano queda en penumbra y se lee por la luz de contra, que perfila el pulgar y los cantos de los dedos
  const fill = new THREE.SpotLight(0xe6eeff, 1.2, 0, 0.2, 0.6, 2); fill.position.set(0.6, 0.0, 0.5); fill.target.position.set(0, 0.05, 0);
  const rim = new THREE.SpotLight(0xffffff, 7, 0, 0.5, 0.7, 2); rim.position.set(0.35, 0.40, -0.45); rim.target.position.set(0, -0.03, 0);
  G.add(key, key.target, fill, fill.target, rim, rim.target);
  // bandera de fotógrafo (invisible, solo da sombra): corta la principal por debajo del móvil. Su borde de arriba va en la línea
  // luz → un punto algo por encima del canto de abajo y a la profundidad de la mano, que está detrás (si pasa por el canto mismo,
  // la sombra baja por detrás y la base de la palma queda iluminada). Con esto y manoPenumbra, la mano queda en penumbra.
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  { const B = V(0, -0.056, -0.03), K = key.position, s = 0.33; flag.position.copy(B).lerp(K, s); flag.lookAt(K); flag.translateY(-0.15); }
  flag.castShadow = true; flag.receiveShadow = false; telefono.add(flag);
  return { G, telefono, mano, manoMats, piv, mod, med, caraW, caraH, provisional, flag };
}

// el plano «movil» (CLAVE, un solo plano). «Todo ese programa» → el módulo grande, delante, con «TODO EL PROGRAMA: ≈ 72 KB»; «menos» → la
// mano sube el móvil por detrás (el módulo tapa la foto); «foto» → «UNA FOTO: ≈ 3 MB» y el módulo encoge hasta la esquina de arriba a la
// izquierda de la foto, donde acaba en «móvil» ocupando el 2,4 % de su área.
// La mano por defecto (v las cambia en el laboratorio: plano 'prueba_mano'): sujeta el móvil por detrás, los dedos detrás y el pulgar
// pegado al canto derecho (de frente solo se ven el canto del pulgar y la base de la palma; con el pulgar encima del cristal, de cerca,
// la mano de campo de distancias se veía de dibujo animado: corrección del coordinador)
const AGARRE = { rot: [0, PI, 0.03], pos: [-0.004, -0.103, -0.0116], ang: [0.95, 0.04, 0.03, 0.05, 0.08], abd: [0, -0.17, -0.05, 0.08, 0.17], tz: 0, ty: -0.5, t2: 0 };
function poseMovil(E, tl, m, dur, v = {}) {
  const mM = m.menos ?? 0.44 * dur, mF = m.foto ?? 0.70 * dur, mT = m.movil ?? 0.84 * dur;
  // el móvil sube con la mano en «menos» (desde abajo, fuera del cuadro) y se queda, un poco inclinado hacia atrás
  const sube = eo(sm(tl, mM - 0.22, mM + 0.5));
  E.telefono.position.set(0, lerp(-0.26, 0, sube), 0);
  E.telefono.rotation.set(-0.08 + 0.10 * (1 - sube), 0.07, -0.03);
  E.telefono.updateMatrixWorld(true);
  // la mano
  const H = E.mano, A = { ...AGARRE, ...v };
  H.rotation.set(...A.rot); H.position.set(...A.pos);
  poseMano(H, A.ang, A.abd, A);
  // los módulos: delante de la foto, girados para que se vea que son seis → encogen hasta la esquina de arriba a la izquierda de la foto
  // (el área final de la cara de delante = 2,4 % de la foto: 72 KB de 3 MB)
  const F = MV.FOTO, s1 = Math.sqrt(0.024 * F.w * F.h / (E.caraW * E.caraH)), w1 = E.caraW * s1, h1 = E.caraH * s1, marg = F.w * 0.04;
  const pEsq = E.telefono.localToWorld(V(-F.w / 2 + marg + w1 / 2, F.yc + F.h / 2 - marg - h1 / 2, MV.ZF + E.med.z * s1 / 2 + 0.0008));
  // (al principio, 74 mm de ancho y a 48 mm delante del cristal: su esquina de atrás queda a más de 1 cm del móvil, y con la cámara más
  // cerca se ven igual de grandes que antes; LAB.choques lo comprueba)
  const s0 = 0.074 / E.caraW, p0 = E.telefono.localToWorld(V(0.004, F.yc + 0.016, MV.ZF + 0.048));
  p0.y = Math.max(p0.y, 0.016);        // (mientras el móvil aún no ha subido, los módulos se quedan en su sitio)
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
  if (tl - i < 0.25) camara(S, V(0.012, -0.03, 0.17), V(0.02, -0.055, 0), 30);       // de cerca, desde delante (como el plano)
  else camara(S, V(0.20, -0.03, 0.12), V(0.025, -0.06, 0), 30);
  return { entorno: 'softbox', entornoOpc: { int: 0.9, fondo: 0x000000 }, rotulos: [] };
}
// laboratorio (LAB.choques): ¿se atraviesan el módulo, el móvil y la mano? Caja orientada de los módulos contra la caja del móvil
// (ejes separadores) y vértices de la mano (con su esqueleto) dentro de la caja de los módulos; y qué parte de la mano queda en el cuadro
function choquesMovil(S, E, tl) {
  E.G.updateMatrixWorld(true);
  const inv = E.telefono.matrixWorld.clone().invert(), h = E.med.clone().multiplyScalar(0.5), C = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) C.push(V(sx * h.x, sy * h.y, sz * h.z).applyMatrix4(E.piv.matrixWorld).applyMatrix4(inv));
  const B = V(MV.W / 2, MV.H / 2, MV.ZF), ejes = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
  const eo3 = [C[4].clone().sub(C[0]), C[2].clone().sub(C[0]), C[1].clone().sub(C[0])].map(e => e.normalize());
  const todos = [...ejes, ...eo3]; for (const a of ejes) for (const b of eo3) { const c = a.clone().cross(b); if (c.lengthSq() > 1e-10) todos.push(c.normalize()); }
  let separa = false;
  for (const a of todos) { let mn = 1e9, mx = -1e9; for (const p of C) { const d = p.dot(a); mn = Math.min(mn, d); mx = Math.max(mx, d); } const r = B.x * Math.abs(a.x) + B.y * Math.abs(a.y) + B.z * Math.abs(a.z); if (mn > r || mx < -r) { separa = true; break; } }
  const zmin = Math.min(...C.map(p => p.z));
  // la mano: vértices dentro de la caja de los módulos, y los que se ven (en el cuadro y no tapados por el móvil)
  const mesh = E.mano.userData.mesh, pos = mesh.geometry.attributes.position, invP = E.piv.matrixWorld.clone().invert(), v = V(), w = V(), q = V();
  let dentro = 0, vis = 0, ymin = 9, ymax = -9, xmin = 9, xmax = -9, n = 0;
  for (let i = 0; i < pos.count; i += 3) {
    mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); n++;
    w.copy(v).applyMatrix4(invP); if (Math.abs(w.x) < h.x && Math.abs(w.y) < h.y && Math.abs(w.z) < h.z) dentro++;
    q.copy(v).project(S.cam); if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1) continue;
    // ¿lo tapa el móvil? (el rayo de la cámara al vértice corta la cara de delante del móvil)
    const o = S.cam.position.clone().applyMatrix4(inv), t = v.clone().applyMatrix4(inv), dz = t.z - o.z;
    if (t.z < MV.ZF && Math.abs(dz) > 1e-9) { const s = (MV.ZF - o.z) / dz, x = o.x + (t.x - o.x) * s, y = o.y + (t.y - o.y) * s; if (Math.abs(x) < MV.W / 2 - 0.001 && Math.abs(y) < MV.H / 2 - 0.001) continue; }
    vis++; ymin = Math.min(ymin, q.y); ymax = Math.max(ymax, q.y); xmin = Math.min(xmin, q.x); xmax = Math.max(xmax, q.x);
  }
  console.error(`ERROR dbg choques t=${tl.toFixed(2)} modulo-movil:${separa ? 'separados' : 'CHOCAN'} zmin=${(zmin * 1000).toFixed(1)}mm (cristal ${(MV.ZF * 1000).toFixed(1)}) ` +
    `mano-dentro-modulo:${dentro} mano-visible:${vis}/${n}` + (vis ? ` x[${xmin.toFixed(2)},${xmax.toFixed(2)}] y[${ymin.toFixed(2)},${ymax.toFixed(2)}]` : '') +
    ` escala=${E.piv.scale.x.toFixed(3)} med=${[E.med.x, E.med.y, E.med.z].map(a => (a * 1000).toFixed(0)).join('x')}mm cara=${(E.caraW * 1000).toFixed(0)}x${(E.caraH * 1000).toFixed(0)}`);
}
// la mano con el entorno de la escena como envMap propio (así vale su intensidad, baja: queda en penumbra)
function manoPenumbra(S, E) {
  const env = S.scene.environment;
  for (const m of E.manoMats) {
    if (m.envMap !== env) { m.envMap = env; m.needsUpdate = true; } m.envMapIntensity = 0.16;
    if (!m.userData.c0) { m.userData.c0 = m.color.clone(); m.color.multiplyScalar(0.8); }     // (del pulgar solo se ve el canto: que no tire de la vista)
  }
}
function planoMovil(S, tl, o) {
  const E = P.movil, m = o.m || {}, dur = o.dur || 3.91;
  const mP = m.programa ?? 0.17 * dur, mM = m.menos ?? 0.44 * dur, mF = m.foto ?? 0.70 * dur;
  E.G.visible = true;
  manoPenumbra(S, E);
  const { k, F } = poseMovil(E, tl, m, dur);
  // cámara: un empujón muy suave a los módulos; mientras sube el móvil, la cámara sube con él hasta que el borde de abajo del cuadro corta
  // el canto de abajo del móvil (de la mano solo se ve el canto del pulgar; la base de la palma y el puño del jersey quedan siempre fuera:
  // corrección del coordinador); al final, otro empujón suave al móvil sin bajar de ese corte
  const tA = V(0, 0.010, 0), pA = V(0.004, 0.022, 0.303), tB = V(0, 0.0255, 0), pB = V(0.0, 0.033, 0.297), tC = V(-0.002, 0.0255, 0), pC = V(-0.002, 0.031, 0.285);
  const kAB = eio(sm(tl, mM - 0.36, mM + 0.30)), kBC = eio(sm(tl, mF + 0.05, dur + 0.2));
  const pc = lerpV(lerpV(pA, pB, kAB), pC, kBC).add(V(0, 0, 0.012 * (1 - sm(tl, 0, mM)))), tc = lerpV(lerpV(tA, tB, kAB), tC, kBC);
  camara(S, pc, tc, 35);
  // rótulos arriba, pero por debajo de la franja que tapa Instagram (≥ 160 px de 1920: centro del texto a y ≤ 0,76) y lejos de los
  // subtítulos (y ≈ −0,49): «UNA FOTO» en «foto», y «TODO EL PROGRAMA» baja un hueco justo antes para dejarle sitio
  const cam = S.cam, d = 0.42, rot = [];
  const opP = sm(tl, mP, mP + 0.16), opF = sm(tl, mF - 0.02, mF + 0.14);
  if (opF > 0) rot.push({ txt: 'UNA FOTO: ≈ 3 MB', pos: enPantalla(cam, 0, 0.76, d), w: anchoPant(cam, 0.80, d), op: opF });
  if (opP > 0) {
    const yL = lerp(0.76, 0.62, eio(sm(tl, mF - 0.32, mF - 0.04)));      // («TODO EL PROGRAMA» deja sitio justo antes de «foto»)
    const pm = E.piv.localToWorld(V(-E.med.x * 0.25, E.med.y * 0.5, E.med.z * 0.5));
    rot.push({ txt: 'TODO EL PROGRAMA: ≈ 72 KB', pos: enPantalla(cam, 0, yL, d), w: anchoPant(cam, 0.90, d), op: opP, linea: pm, lineaDesde: enPantalla(cam, lerp(-0.08, -0.30, k), yL - 0.042, d) });
  }
  if (window.LAB && window.LAB.choques) choquesMovil(S, E, tl);
  return { entorno: 'softbox', entornoOpc: { int: 0.9, fondo: 0x000000 }, rotulos: rot, exposicion: 1.0 };
}

// ================================================================== KENNEDY (frase 2)
let FUENTE3D = null;
async function fuente3D() {
  if (FUENTE3D) return FUENTE3D;
  try { const L = new TTFLoader(); L.reversed = true; FUENTE3D = new Font(await L.loadAsync('../../../engine/fonts/Inter-Black.otf')); }
  catch (e) { console.error('ERROR fuente 3D (Inter Black)', e); FUENTE3D = await new FontLoader().loadAsync('./node_modules/three/examples/fonts/helvetiker_bold.typeface.json'); }
  return FUENTE3D;
}
// textura de rejilla para micrófonos: 'rayas' (costillas horizontales y una barra en medio, como el de cápsula de los cincuenta) o 'malla'
function texRejilla(tipo, n = 22) {
  const t = canvasTex(256, 512, (g, w, h) => {
    if (tipo === 'rayas') {
      g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < n; i++) { const y0 = (i + 0.18) / n * h, y1 = (i + 0.82) / n * h, gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(0.45, '#f4f4f4'); gr.addColorStop(1, '#7a7a7a'); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0); }
      for (const u of [0.25, 0.75]) { g.fillStyle = '#d8d8d8'; g.fillRect(u * w - 5, 0, 10, h); }
    } else {
      g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#121212';
      for (let y = 0; y < h; y += 7) for (let x = (y / 7) % 2 ? 3.5 : 0; x < w; x += 7) { g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// el tablero del atril (altura de su centro e inclinación: el canto de delante, más alto) y un punto suyo (zl: de atrás a delante,
// yl: desde su plano medio; la cara de arriba está en yl = 0,014)
const ATRIL = { y: 1.088, inc: Math.atan2(1.105 - 1.04, 0.424) };
const sobreTablero = (zl, yl) => V(0, ATRIL.y + yl * Math.cos(ATRIL.inc) + zl * Math.sin(ATRIL.inc), -yl * Math.sin(ATRIL.inc) + zl * Math.cos(ATRIL.inc));
// los micrófonos de la rueda de prensa (de los cincuenta y sesenta, sin marcas): de cápsula con costillas, de bola, de varilla y uno de cinta
function microfonos() {
  const G = new THREE.Group();
  const cromo = new THREE.MeshStandardMaterial({ color: 0xdfe1e3, metalness: 1, roughness: 0.16 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.4, roughness: 0.42 });
  const rayas = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRejilla('rayas'), metalness: 1, roughness: 0.22 });
  const malla = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRejilla('malla'), metalness: 1, roughness: 0.3 });
  const anillos = canvasTex(64, 8, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 120 + 110 * Math.abs(Math.sin(x / w * PI * 2)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } });
  anillos.wrapS = anillos.wrapT = THREE.RepeatWrapping; anillos.repeat.set(70, 1);
  const cuello = new THREE.MeshStandardMaterial({ color: 0xb8bbbe, map: anillos, metalness: 1, roughness: 0.3 });
  const cable = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.55 });
  const boca = V(0, 1.56, -0.42);              // donde estaría la boca de quien habla (detrás del atril)
  const cabezas = [], partes = [];
  // la barra de sujeción, apoyada en dos tacos que descansan sobre el tablero, cerca del canto de delante (antes la barra y los tacos
  // se hundían medio grosor en el tablero)
  // (tacos de 24 mm sobre la cara de arriba, y = 0,014 del tablero; la barra, de radio 8 mm, a 6 mm por encima de la madera)
  const bC = sobreTablero(0.20, 0.028);
  const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.31, 16), cromo); barra.rotation.z = PI / 2; barra.position.copy(bC); G.add(barra);
  partes.push({ n: 'barra', o: barra });
  for (const x of [-0.14, 0.14]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.024, 0.04, 2, 0.004), negro); p.position.copy(sobreTablero(0.20, 0.026)).setX(x); p.rotation.x = -ATRIL.inc; G.add(p);
    partes.push({ n: 'taco' + (x > 0 ? 'D' : 'I'), o: p });
  }
  // cabeza, cuello de cisne desde la barra hasta el pie de la cabeza (entra 4 mm en él, en su dirección) y cable que sale de la barra
  // por delante, pasa por encima del canto del tablero y cae por delante del atril
  const pon = (head, base, x, ancla) => {
    head.position.copy(base); head.lookAt(boca); G.add(head); head.updateMatrixWorld(true); cabezas.push(base.clone());
    const a = head.localToWorld(ancla.clone()), dir = V(0, -1, 0).transformDirection(head.matrixWorld);
    const c0 = bC.clone().setX(x), fin = a.clone().addScaledVector(dir, -0.004);
    const cur = new THREE.CatmullRomCurve3([c0, c0.clone().add(V(0, 0.06, 0.012)), a.clone().addScaledVector(dir, 0.045), fin]);
    const cu = new THREE.Mesh(new THREE.TubeGeometry(cur, 48, 0.0052, 8), cuello); G.add(cu);
    const cab = new THREE.CatmullRomCurve3([c0.clone().add(V(0, -0.001, 0.009)), V(x * 1.05, 1.1495, 0.250), V(x * 1.1, 1.125, 0.262), V(x * 1.2 + 0.01, 1.0, 0.266), V(x * 1.3, 0.6, 0.266), V(x * 1.5, 0.05, 0.40)]);
    const ca = new THREE.Mesh(new THREE.TubeGeometry(cab, 64, 0.0036, 6), cable); G.add(ca);
    const i = partes.filter(p => p.n.startsWith('cabeza')).length;
    partes.push({ n: 'cabeza' + i, o: head }, { n: 'cuello' + i, o: cu }, { n: 'cable' + i, o: ca });
  };
  // 1) de cápsula con costillas (el más famoso de la época) en su horquilla: una U que rodea la cápsula por debajo, con holgura (la de
  // antes era un semicírculo más pequeño que la cápsula y la atravesaba), y el pie debajo de la U
  for (const [x, y, z] of [[-0.075, 1.345, 0.07], [0.085, 1.35, 0.06]]) {
    const h = new THREE.Group(), cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.036, 10, 28), rayas); cap.scale.set(1.05, 1, 0.82); h.add(cap);
    const U = []; for (let j = 0; j <= 24; j++) { const a = j / 24 * PI; U.push(V(0.034 * Math.cos(a), -0.057 * Math.sin(a), 0)); }
    h.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(U), 40, 0.0032, 8), cromo));
    for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 16), cromo); b.rotation.z = PI / 2; b.position.x = sx * 0.031; h.add(b); }
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.03, 12), cromo); pie.position.y = -0.0745; h.add(pie);
    pon(h, V(x, y, z), x, V(0, -0.0895, 0));
  }
  // 2) de bola con rejilla de malla y un aro (el mango negro entra en la bola)
  { const h = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.027, 28, 18), malla); h.add(b);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.0272, 0.0022, 8, 32), cromo); aro.rotation.x = PI / 2; h.add(aro);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.05, 14), negro); v.position.y = -0.045; h.add(v);
    pon(h, V(0.005, 1.375, 0.035), 0.005, V(0, -0.07, 0)); }
  // 3) de varilla (cuerpo negro, punta de malla) en su pinza: abrazadera y vástago por debajo (antes no tenía de dónde colgar)
  { const h = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.011, 0.11, 18), negro); c.rotation.x = PI / 2; c.position.z = -0.03; h.add(c);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 20, 12, 0, PI * 2, 0, PI / 2), malla); p.rotation.x = PI / 2; p.position.z = 0.025; h.add(p);
    const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.012, 18), cromo); ar.rotation.x = PI / 2; ar.position.z = 0.02; h.add(ar);
    const abr = new THREE.Mesh(new THREE.CylinderGeometry(0.0138, 0.0138, 0.016, 18), cromo); abr.rotation.x = PI / 2; abr.position.z = -0.035; h.add(abr);
    const vas = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.026, 12), cromo); vas.position.set(0, -0.024, -0.035); h.add(vas);
    pon(h, V(-0.02, 1.30, 0.11), -0.03, V(0, -0.037, -0.035)); }
  // 4) de cinta (cápsula grande con ranuras verticales) y su pie
  { const h = new THREE.Group(), r = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.05, 10, 28), malla); r.scale.set(1, 1, 0.7); h.add(r);
    for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.10, 0.03), negro); f.position.x = sx * 0.031; h.add(f); }
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.03, 12), cromo); pie.position.y = -0.065; h.add(pie);
    pon(h, V(0.05, 1.395, -0.005), 0.04, V(0, -0.08, 0)); }
  sombras(G);
  return { G, cabezas, partes };
}
// laboratorio (LAB.choques): ¿algún vértice de una pieza queda DENTRO de otra? (rayo y paridad de cortes con sus triángulos; las mallas
// cerradas dan la respuesta exacta). permitidos(a, b) → true para los contactos que tocan (el cuello con su cabeza, el taco con la barra…)
function trisMundo(o) {
  const T = []; o.updateMatrixWorld(true);
  o.traverse(m => { if (!m.isMesh) return; const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
    for (let i = 0; i + 2 < n; i += 3) for (let j = 0; j < 3; j++) T.push(V().fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(m.matrixWorld)); });
  return T;
}
function choquesPartes(nombre, L, permitidos) {
  const D = L.map(p => { const T = trisMundo(p.o), bb = new THREE.Box3(); T.forEach(v => bb.expandByPoint(v)); return { n: p.n, T, bb }; });
  const r = new THREE.Ray(V(), V(0.5774, 0.5771, 0.5777).normalize()), t = V(), res = [];
  for (const A of D) for (const B of D) {
    if (A === B || permitidos(A.n, B.n) || !A.bb.intersectsBox(B.bb)) continue;
    let k = 0;
    for (let i = 0; i < A.T.length; i += 2) {
      const q = A.T[i]; if (!B.bb.containsPoint(q)) continue;
      r.origin.copy(q); let c = 0; for (let j = 0; j < B.T.length; j += 3) if (r.intersectTriangle(B.T[j], B.T[j + 1], B.T[j + 2], false, t)) c++;
      if (c % 2) k++;
    }
    if (k) res.push(`${A.n}>${B.n}:${k}`);
  }
  console.error(`ERROR dbg choques ${nombre}: ${res.length ? res.join(' ') : 'ninguno'}`);
}
// el atril de caoba barnizada: cuerpo trapezoidal, tablero inclinado con su listón, zócalo y molduras en el frente (sin escudos ni letreros)
function atrilMadera(S) {
  const G = new THREE.Group();
  const mad = S.R.pbr('caoba', { rough: 0.55, normal: 0.8, color: 0x8c6a5c }), madOsc = S.R.pbr('caoba', { rough: 0.7, color: 0x5e4c44 });
  const s = new THREE.Shape(); s.moveTo(-0.19, 0.075); s.lineTo(0.19, 0.075); s.lineTo(0.212, 1.105); s.lineTo(-0.212, 1.04); s.closePath();
  const cg = new THREE.ExtrudeGeometry(s, { depth: 0.58, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
  cg.rotateY(-PI / 2); cg.translate(0.29, 0, 0); S.R.uvMundo(cg, 0.9);
  const cuerpo = new THREE.Mesh(cg, mad); G.add(cuerpo);
  const inc = ATRIL.inc;
  const tab = new THREE.Mesh(S.R.uvMundo(new RoundedBoxGeometry(0.66, 0.028, 0.50, 3, 0.008), 0.9), mad); tab.rotation.x = -inc; tab.position.set(0, ATRIL.y, 0.0); G.add(tab);
  G.userData.partes = [{ n: 'cuerpo', o: cuerpo }, { n: 'tablero', o: tab }];
  const lis = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.035, 0.02, 2, 0.006), mad); lis.rotation.x = -inc; lis.position.set(0, 1.075, -0.235); G.add(lis);
  const zoc = new THREE.Mesh(S.R.uvMundo(new RoundedBoxGeometry(0.68, 0.08, 0.47, 2, 0.01), 0.9), madOsc); zoc.position.set(0, 0.04, 0); G.add(zoc);
  // molduras del frente (marco en relieve y una moldura alta), inclinadas como el frente
  const fr = Math.atan2(0.022, 1.03), mol = (w, h, x, y) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.016, 2, 0.005), mad); b.rotation.x = fr; b.position.set(x, y, 0.19 + (y - 0.075) * 0.0214 + 0.008); G.add(b); };
  mol(0.46, 0.022, 0, 0.26); mol(0.46, 0.022, 0, 0.86); mol(0.022, 0.62, -0.219, 0.56); mol(0.022, 0.62, 0.219, 0.56); mol(0.6, 0.035, 0, 0.98);
  sombras(G);
  return G;
}
async function escenaAtril(S) {
  const G = new THREE.Group(); G.name = 'atril';
  const madera = atrilMadera(S); G.add(madera);
  const mic = microfonos(); G.add(mic.G);
  // la pared de paneles de madera y la moqueta
  const pared = new THREE.Mesh(S.R.uvMundo(new THREE.BoxGeometry(6, 4, 0.05), 3.0), S.R.pbr('paneles', { rough: 0.8, color: 0x8a7f76 })); pared.position.set(0, 2, -1.35); pared.receiveShadow = true; G.add(pared);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), S.R.pbr('moqueta', { rep: [10, 10], color: 0x6a6f7a })); suelo.rotation.x = -PI / 2; suelo.receiveShadow = true; G.add(suelo);
  // «1961»: cuatro cifras de chapa con la cara de metacrilato que se enciende (cada cifra cuando se dice)
  const F3 = await fuente3D(), lados = new THREE.MeshStandardMaterial({ color: 0x6e665c, metalness: 1, roughness: 0.38 }), cifras = [];
  let x = 0;
  for (const ch of '1961') {
    const geo = new TextGeometry(ch, { font: F3, size: 0.32, depth: 0.06, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    geo.computeBoundingBox(); const bb = geo.boundingBox, w = bb.max.x - bb.min.x; geo.translate(-bb.min.x, 0, -0.035);
    const cara = new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.3, emissive: 0xfff0d2, emissiveIntensity: 0 });   // (apagada: metacrilato ahumado)
    const m = new THREE.Mesh(geo, [cara, lados]); m.position.x = x; m.castShadow = true; cifras.push({ m, cara }); x += w + 0.04;
  }
  const num = new THREE.Group(); cifras.forEach(c => num.add(c.m)); num.position.set(-(x - 0.04) / 2, 1.74, -0.95); G.add(num);
  const luzCifras = new THREE.PointLight(0xffe6c0, 0, 3.5, 2); luzCifras.position.set(0, 1.92, -0.72); G.add(luzCifras);
  // luces: principal (focos de prensa, arriba a la derecha), relleno frío, contra desde atrás
  const key = new THREE.SpotLight(0xfff1e0, 75, 0, 0.42, 0.55, 2); key.position.set(1.5, 2.7, 2.6); key.target.position.set(0, 1.15, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.01; key.shadow.camera.near = 1; key.shadow.camera.far = 8;
  const fill = new THREE.SpotLight(0xdfe7ff, 14, 0, 0.6, 0.8, 2); fill.position.set(-2.2, 1.7, 2.3); fill.target.position.set(0, 1.2, 0);
  const rim = new THREE.SpotLight(0xffffff, 22, 0, 0.45, 0.6, 2); rim.position.set(-0.9, 2.5, -1.1); rim.target.position.set(0, 1.25, 0.1);
  G.add(key, key.target, fill, fill.target, rim, rim.target);
  return { G, cifras, num, luzCifras, cabezas: mic.cabezas, partes: [...madera.userData.partes, ...mic.partes] };
}
function planoAtril(S, c, tl, m, dur, cerca) {
  const E = P.atril; E.G.visible = true;
  const ma = m.anio ?? 0.05 * dur, mk = m.kennedy ?? 0.37 * dur;
  // cada cifra se enciende cuando se dice: «mil» · «nove-cientos» · «sesenta» · «y uno» (reparto por sílabas del tramo anio → kennedy)
  const fr = [0, 0.09, 0.45, 0.73]; let enc = 0;
  E.cifras.forEach((d, i) => { const k = sm(tl, ma + fr[i] * (mk - ma), ma + fr[i] * (mk - ma) + 0.08); d.cara.emissiveIntensity = 2.4 * k; d.cara.color.setScalar(lerp(0.035, 0.8, k)); enc += k; });
  E.luzCifras.intensity = 0.9 * enc;
  E.num.visible = !cerca;
  if (!cerca) {      // el atril con «1961» encima, centrado, con margen a los lados: un empujón lento
    const k = c.u / Math.max(1, c.d);
    camara(S, V(lerp(0.32, 0.29, k), lerp(1.42, 1.45, k), lerp(3.45, 3.25, k)), V(0.045, 1.47, -0.3), 32, 0.05, 60);
  } else {           // los micrófonos de cerca (el rótulo «1961» queda fuera de este plano)
    const k = c.k;
    camara(S, V(lerp(0.40, 0.36, k), lerp(1.37, 1.38, k), lerp(0.66, 0.62, k)), V(0.0, 1.36, 0.02), 30, 0.02, 60);
  }
  if (window.LAB && window.LAB.choques && cerca) choquesPartes('atril', E.partes, (a, b) => {
    const n = x => x.replace(/[0-9]+$/, ''), i = x => x.match(/[0-9]+$/)?.[0], A = n(a), B = n(b), par = (u, v) => (A === u && B === v) || (A === v && B === u);
    return (par('cuello', 'cabeza') && i(a) === i(b)) || par('cuello', 'barra') || par('cable', 'barra') || par('tacoI', 'barra') || par('tacoD', 'barra') ||
      par('tacoI', 'tablero') || par('tacoD', 'tablero') || par('tablero', 'cuerpo');
  });
  return { entorno: 'estudio', entornoOpc: { int: 0.22, fondo: 0x000000 }, rotulos: [], exposicion: 1.0 };
}

// el cohete (forma del Saturno V, sin letras ni banderas) en su torre de lanzamiento, de noche, con focos
function texCohete() {
  const H = 110.6;
  return canvasTex(512, 4096, (g, w, h) => {
    const Y = m => h * (1 - m / H);                 // metros → píxel (v = 0 abajo)
    g.fillStyle = '#ecebe6'; g.fillRect(0, 0, w, h);
    const banda = (m0, m1, n, fase = 0) => { for (let i = 0; i < n; i++) if ((i + fase) % 2 === 0) { g.fillStyle = '#121212'; g.fillRect(i / n * w, Y(m1), w / n + 0.5, Y(m0) - Y(m1)); } };
    banda(0, 12.5, 4, 0);          // primera etapa: cuadrantes blancos y negros abajo
    banda(19.5, 22.5, 8, 1);       // entre depósitos
    banda(39.5, 42, 8, 0);         // falda de arriba de la primera etapa
    g.fillStyle = '#121212'; g.fillRect(0, Y(66.8), w, Y(66.0) - Y(66.8));   // anillo de arriba de la segunda etapa
    banda(72.5, 76, 8, 0);         // la tercera etapa, abajo
    // juntas entre tramos y un poco de hollín abajo
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (const m of [12.5, 19.5, 22.5, 42, 47.5, 66.8, 72.5, 88, 89, 97.5]) g.fillRect(0, Y(m) - 1.5, w, 3);
    for (let i = 0; i < 64; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(i / 64 * w, 0, 1, h); }
    const gr = g.createLinearGradient(0, Y(0), 0, Y(6)); gr.addColorStop(0, 'rgba(40,36,32,0.55)'); gr.addColorStop(1, 'rgba(40,36,32,0)'); g.fillStyle = gr; g.fillRect(0, Y(6), w, Y(0) - Y(6));
  });
}
function cohete(S) {
  const G = new THREE.Group();
  const pintura = new THREE.MeshStandardMaterial({ map: texCohete(), roughness: 0.55, metalness: 0 });
  // perfil (radio, altura) en metros sobre la base de la primera etapa
  const pf = [[0.01, 0], [5.03, 0], [5.03, 66.8], [3.3, 72.5], [3.3, 89.0], [1.95, 97.5], [1.95, 101.4], [0.42, 104.6], [0.2, 104.9]];
  const geo = torno(pf, 72); const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getZ(i) / 110.6);
  geo.rotateX(-PI / 2); geo.computeVertexNormals();
  const cuerpo = new THREE.Mesh(geo, pintura); G.add(cuerpo);
  const blanco = new THREE.MeshStandardMaterial({ color: 0xe8e7e2, roughness: 0.55 }), oscuro = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.7, metalness: 0.5 });
  // carenados de los motores y aletas (a 45°), toberas debajo
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2, cx = Math.cos(a), cz = Math.sin(a);
    const car = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.7, 9.5, 24), blanco); car.position.set(cx * 4.55, 4.75, cz * 4.55); G.add(car);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(3.0, 0.6); s.lineTo(3.0, 2.6); s.lineTo(0, 6.2); s.closePath();
    const ag = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: false }); ag.translate(0, 0, -0.16);
    const al = new THREE.Mesh(ag, blanco); al.position.set(cx * 5.6, 0.3, cz * 5.6); al.rotation.y = -a; G.add(al);
  }
  const tob = torno([[0.5, 0], [0.9, -1.4], [1.45, -3.8], [1.85, -5.6], [1.78, -5.6], [1.38, -3.8], [0.85, -1.4], [0.45, 0]], 32);
  tob.rotateX(-PI / 2);
  for (const [x, z] of [[0, 0], [3.1, 3.1], [-3.1, 3.1], [3.1, -3.1], [-3.1, -3.1]]) { const t = new THREE.Mesh(tob, oscuro); t.position.set(x * 0.83, 0, z * 0.83); G.add(t); }
  // torre de escape: celosía y motor con su punta
  const te = new THREE.Group(); const barras = [];
  for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; const b0 = V(Math.cos(a) * 0.75, 104.9, Math.sin(a) * 0.75), b1 = V(Math.cos(a) * 0.28, 108.4, Math.sin(a) * 0.28); barras.push([b0, b1]); }
  for (const [a, b] of barras) { const L = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, L, 6), blanco); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateX(PI / 2); te.add(m); }
  const mot = torno([[0.33, 108.4], [0.33, 110.0], [0.12, 110.5], [0.03, 110.6], [0.001, 110.6]], 20); mot.rotateX(-PI / 2); te.add(new THREE.Mesh(mot, blanco));
  G.add(te);
  sombras(G);
  return G;
}
// la torre de lanzamiento (celosía roja con brazos hasta el cohete y la grúa arriba) sobre la plataforma móvil
function torreLanzamiento() {
  const G = new THREE.Group();
  const rojo = new THREE.MeshStandardMaterial({ color: 0x7a2a1c, roughness: 0.7, metalness: 0.3 }), gris = new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.8, metalness: 0.2 });
  const H = 121, Wt = 12, dy = 6.05, niv = Math.round(H / dy), o3 = new THREE.Object3D();
  const caja = new THREE.BoxGeometry(1, 1, 1);
  const n = 4 + niv * 4 + niv * 8, im = new THREE.InstancedMesh(caja, rojo, n); let k = 0;
  const pon = (a, b, s) => { o3.position.copy(a).lerp(b, 0.5); o3.lookAt(b); o3.scale.set(s, s, a.distanceTo(b)); o3.updateMatrix(); im.setMatrixAt(k++, o3.matrix); };
  const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * Wt / 2, z * Wt / 2]);
  for (const [x, z] of esq) pon(V(x, 0, z), V(x, H, z), 0.9);
  for (let i = 1; i <= niv; i++) for (let e = 0; e < 4; e++) { const [x0, z0] = esq[e], [x1, z1] = esq[(e + 1) % 4]; pon(V(x0, i * dy, z0), V(x1, i * dy, z1), 0.45); }
  for (let i = 0; i < niv; i++) for (let e = 0; e < 4; e++) { const [x0, z0] = esq[e], [x1, z1] = esq[(e + 1) % 4]; pon(V(x0, i * dy, z0), V(x1, (i + 1) * dy, z1), 0.3); pon(V(x1, i * dy, z1), V(x0, (i + 1) * dy, z0), 0.3); }
  im.count = k; im.castShadow = true; im.receiveShadow = true; G.add(im);
  // grúa de martillo arriba
  const gr = new THREE.Mesh(new THREE.BoxGeometry(26, 2.4, 2.4), rojo); gr.position.set(4, H + 2.5, 0); G.add(gr);
  const gm = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 3), rojo); gm.position.set(0, H + 1.5, 0); G.add(gm);
  // brazos hasta el cohete (el cohete está a 21 m, en +x)
  for (const y of [20, 31, 44, 55, 66, 77, 86, 95, 101]) { const b = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.2, 2.6), rojo); b.position.set(Wt / 2 + 4.6, y - 13.6, 0); G.add(b); }
  // luces de trabajo de cada planta (puntos pequeños, sin halo)
  const lz = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.35, 0.2), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), niv * 2); let q = 0;
  for (let i = 1; i <= niv; i++) for (const s of [-1, 1]) { o3.position.set(s * Wt * 0.3, i * dy - 0.8, Wt / 2 + 0.3); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); lz.setMatrixAt(q++, o3.matrix); }
  G.add(lz);
  void gris;
  return G;
}
function escenaCohete(S) {
  const G = new THREE.Group(); G.name = 'cohete';
  const hormigon = S.R.pbr('hormigon', { rep: [60, 60], color: 0x8a8a88 });
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(1800, 64), hormigon); suelo.rotation.x = -PI / 2; suelo.receiveShadow = true; G.add(suelo);
  // plataforma móvil (dos pisos de acero gris) sobre sus pedestales
  const gris = new THREE.MeshStandardMaterial({ color: 0x5c5f63, roughness: 0.75, metalness: 0.3 });
  const grisPlat = new THREE.MeshStandardMaterial({ color: 0x4f4e4a, roughness: 0.8, metalness: 0.3 });   // la plataforma, acero gris oscuro y sucio (no se come el plano)
  const plat = new THREE.Mesh(new THREE.BoxGeometry(49, 7.6, 41), grisPlat); plat.position.set(-8, 6 + 3.8, 0); plat.castShadow = plat.receiveShadow = true; G.add(plat);
  for (const [x, z] of [[-28, -16], [-28, 16], [-8, -16], [-8, 16], [12, -16], [12, 16]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(3, 6, 3), grisPlat); p.position.set(x, 3, z); G.add(p); }
  const roc = cohete(S); roc.position.set(0, 13.6 + 5.6, 0); G.add(roc);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2; const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.6, 2.2), gris); b.position.set(Math.cos(a) * 5.2, 13.6 + 2.8, Math.sin(a) * 5.2); G.add(b); }
  const torre = torreLanzamiento(); torre.position.set(-21, 13.6, 0); G.add(torre);
  // cielo de noche (degradado) con estrellas y, a lo lejos, unas pocas luces en el horizonte
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float e = smoothstep(-0.02, 0.45, vP.y); vec3 c = mix(vec3(0.010, 0.014, 0.026), vec3(0.0012, 0.0016, 0.0035), e); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  cielo.frustumCulled = false; cielo.renderOrder = -2; G.add(cielo);
  const ne = 900, pe = new Float32Array(ne * 3), ce = new Float32Array(ne * 3);
  for (let i = 0; i < ne; i++) { const a = rnd(i * 1.7) * PI * 2, e = Math.asin(0.08 + 0.92 * rnd(i * 3.1)), r = 2300; pe[i * 3] = Math.cos(a) * Math.cos(e) * r; pe[i * 3 + 1] = Math.sin(e) * r; pe[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; const b = 0.25 + 0.75 * rnd(i * 5.3) ** 3; ce[i * 3] = ce[i * 3 + 1] = ce[i * 3 + 2] = b; }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pe, 3)); ge.setAttribute('color', new THREE.BufferAttribute(ce, 3));
  const est = new THREE.Points(ge, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, toneMapped: false })); est.frustumCulled = false; G.add(est);
  const nh = 60, ph = new Float32Array(nh * 3), ch = new Float32Array(nh * 3);
  for (let i = 0; i < nh; i++) { const a = -PI * 0.25 - rnd(i * 2.9) * PI * 0.5, r = 1200 + rnd(i * 4.4) * 400; ph[i * 3] = Math.cos(a) * r; ph[i * 3 + 1] = 2 + rnd(i * 7.1) * 6; ph[i * 3 + 2] = Math.sin(a) * r; const b = 0.5 + rnd(i * 1.3) * 0.5; ch[i * 3] = b; ch[i * 3 + 1] = b * 0.85; ch[i * 3 + 2] = b * 0.6; }
  const gh = new THREE.BufferGeometry(); gh.setAttribute('position', new THREE.BufferAttribute(ph, 3)); gh.setAttribute('color', new THREE.BufferAttribute(ch, 3));
  G.add(new THREE.Points(gh, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, toneMapped: false })));
  // focos de xenón desde el suelo (delante, a los lados) que iluminan el cohete de abajo arriba
  const foco = (x, z, ty, I, sombra) => { const f = new THREE.SpotLight(0xf4f6ff, I, 0, 0.13, 0.7, 2); f.position.set(x, 1.5, z); f.target.position.set(0, ty, 0); if (sombra) { f.castShadow = true; f.shadow.mapSize.set(2048, 2048); f.shadow.camera.near = 60; f.shadow.camera.far = 400; f.shadow.bias = -0.0004; f.shadow.normalBias = 0.05; } G.add(f, f.target); return f; };
  foco(-90, 170, 34, 260000, true); foco(120, 140, 26, 170000, false); foco(30, 210, 70, 60000, false);
  const amb = new THREE.HemisphereLight(0x1a2338, 0x050505, 0.35); G.add(amb);
  return { G };
}
function planoCohete(S, c) {
  P.cohete.G.visible = true;
  const k = c.k;
  camara(S, V(lerp(70, 66, k), 2.6, lerp(268, 258, k)), V(-4, lerp(60, 61.5, k), 0), 31, 0.5, 3000);
  return { entorno: 'noche', entornoOpc: { int: 0.12, fondo: 0x000000 }, rotulos: [], exposicion: 1.0 };
}

// la Luna llena (la misma de taller.js, si existe): gris neutro, con sus mares y cráteres
function escenaLuna(S) {
  const G = new THREE.Group(); G.name = 'lunaRelleno';
  let L = null;
  if (TALLER && TALLER.lunaCielo) { try { L = TALLER.lunaCielo(S, { seg: 96 }); } catch (e) { console.error('ERROR lunaCielo', e); L = null; } }
  if (!L) {         // (sin taller.js: esfera gris con manchas)
    const h = ruido(1024, 512, 70, 5, 3), map = texDe(h, 1024, 512, v => { const g = v > 0.55 ? 0.42 : 0.72 + 0.1 * v; return [g, g, g]; }, true);
    L = new THREE.Group(); L.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshBasicMaterial({ map }))); L.userData = { llena() {}, brillo() {} };
  }
  L.position.set(0, 0, -8); L.lookAt(0, 0, 0); G.add(L);
  if (L.userData.llena) L.userData.llena(); if (L.userData.brillo) L.userData.brillo(1.05);
  return { G, L };
}
function planoLuna(S, c) {
  P.luna.G.visible = true;
  const k = c.k;
  camara(S, V(lerp(0.05, 0.02, k), lerp(-0.03, 0, k), lerp(0.25, -0.1, k)), V(0, 0, -8), 30, 0.05, 100);
  return { entorno: 'softbox', entornoOpc: { int: 0, fondo: 0x000000 }, rotulos: [], exposicion: 1.0 };
}

// el calendario de pared (un año en cada hoja, en una pared de paneles): en «década» se levantan de golpe las hojas de 1961 a 1968
const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
function hojaCalendario(anio, sem, anioN) {   // anio: el año escrito arriba ('' en las hojas de en medio); anioN: el año de los días
  return canvasTex(1024, 1414, (g, w, h) => {
    g.fillStyle = '#f2eee3'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd(i * 1.1 + sem) > 0.5 ? '255,255,255' : '120,100,70'},0.05)`; g.fillRect(rnd(i * 2.3 + sem) * w, rnd(i * 3.7 + sem) * h, 2, 2); }
    if (anio) { g.fillStyle = '#b3242a'; g.font = '300px Anton'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(anio, w / 2, 330); }
    g.fillStyle = '#2b2b2b'; g.fillRect(70, 372, w - 140, 5);
    const cw = (w - 140) / 3, chh = (h - 420 - 50) / 4;
    for (let i = 0; i < 12; i++) {
      const cx = 70 + (i % 3) * cw, cy = 405 + Math.floor(i / 3) * chh;
      g.fillStyle = '#1e1e1e'; g.font = '40px BebasNeue'; g.textAlign = 'center'; g.fillText(MESES[i], cx + cw / 2, cy + 40);
      g.font = '24px BebasNeue'; 'LMXJVSD'.split('').forEach((d, j) => { g.fillStyle = j === 6 ? '#b3242a' : '#555'; g.fillText(d, cx + 30 + j * (cw - 60) / 6, cy + 74); });
      // los días de verdad de ese año, con la semana empezando en lunes (1-1-1961 fue domingo; 1-1-1969, miércoles)
      const ini = (new Date(anioN, i, 1).getDay() + 6) % 7, nd = new Date(anioN, i + 1, 0).getDate();
      g.font = '23px BebasNeue';
      for (let d = 0; d < nd; d++) { const q = ini + d, col = q % 7, fil = Math.floor(q / 7); g.fillStyle = col === 6 ? '#b3242a' : '#333'; g.fillText(String(d + 1), cx + 30 + col * (cw - 60) / 6, cy + 102 + fil * 26); }
    }
  });
}
// eje común de las hojas (canto de abajo de la tira, 0,3 mm por delante de su cara), abanico de las colgadas y ángulo final de las
// levantadas (π − adelanto: la primera que sube, la 1961, la más pegada; cada una de las siguientes, 2,5 milésimas más adelantada)
const CAL = { yEje: -0.0212, zEje: 0.0118, abanico: 0.0007, fin: i => PI - (0.003 + (8 - i) * 0.0025) };
function escenaCalendario(S) {
  const G = new THREE.Group(); G.name = 'calendario';
  const pared = new THREE.Mesh(S.R.uvMundo(new THREE.BoxGeometry(3, 3, 0.04), 1.4), S.R.pbr('paneles', { rough: 0.75, color: 0xa69a90 })); pared.position.set(0, -0.3, -0.02); pared.receiveShadow = true; G.add(pared);   // (cara en z = 0: la tira queda a 5 mm, como colgada de un clavo)
  const W = 0.42, Hh = 0.58, hojas = [], matDorsoCal = new THREE.MeshStandardMaterial({ map: texDorso(), roughness: 0.9, side: THREE.BackSide });
  const geoH = new THREE.PlaneGeometry(W, Hh, 8, 12); geoH.translate(0, -Hh / 2, 0);
  { const p = geoH.attributes.position; for (let i = 0; i < p.count; i++) { const v = -p.getY(i) / Hh; p.setZ(i, 0.006 * v * v); } geoH.computeVertexNormals(); }   // (la punta de abajo, algo despegada)
  // todas las hojas giran sobre el MISMO eje: el canto de abajo de la tira, por delante (como el papel que se dobla sobre ese canto).
  // Colgadas, abiertas en abanico una milésima (las de delante, algo más fuera); levantadas, cada una se queda algo más adelantada que la
  // anterior: con eje común, ninguna atraviesa a otra ni a la tira (antes cada hoja tenía su eje y al pasar por arriba se cruzaban)
  for (let i = 0; i < 9; i++) {
    const anio = i === 0 ? '1969' : i === 8 ? '1961' : '';
    const mat = new THREE.MeshStandardMaterial({ map: hojaCalendario(anio, i * 13.1, 1969 - i), roughness: 0.85 });
    const piv = new THREE.Group(); piv.position.set(0, CAL.yEje, CAL.zEje); piv.rotation.x = -CAL.abanico * i;
    const hj = new THREE.Mesh(geoH, mat); hj.castShadow = true; hj.receiveShadow = true; piv.add(hj); G.add(piv); hojas.push(piv);
    const dorso = new THREE.Mesh(geoH, matDorsoCal); dorso.receiveShadow = true; piv.add(dorso);   // por detrás, papel en blanco
  }
  // la tira de chapa que sujeta las hojas (sin clavo a la vista: la cabeza asomaba por delante y las hojas levantadas pasaban por ella)
  const tira = new THREE.Mesh(new RoundedBoxGeometry(W + 0.01, 0.03, 0.006, 2, 0.002), new THREE.MeshStandardMaterial({ color: 0xb9bcbf, metalness: 1, roughness: 0.35 })); tira.position.set(0, -0.006, 0.0085); tira.castShadow = true; G.add(tira);
  const key = new THREE.SpotLight(0xfff3e4, 9, 0, 0.5, 0.6, 2); key.position.set(-0.7, 0.75, 1.1); key.target.position.set(0, -0.2, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.003; key.shadow.camera.near = 0.5; key.shadow.camera.far = 3;
  const fill = new THREE.SpotLight(0xe5ecff, 2.2, 0, 0.7, 0.8, 2); fill.position.set(0.9, 0.1, 1.0); fill.target.position.set(0, -0.2, 0);
  G.add(key, key.target, fill, fill.target);
  return { G, hojas };
}
function planoCalendario(S, c, tl, m, dur) {
  const E = P.calendario; E.G.visible = true;
  const md = m.decada ?? 0.9 * dur;
  // en «década» se levantan de golpe las ocho hojas de encima (1961 … 1968), una tras otra muy seguidas: queda 1969
  // (de su abanico a su ángulo final; las que suben antes van siempre por delante en el giro: el orden se mantiene en todo momento)
  for (let i = 8; i >= 1; i--) { const t0 = md - 0.06 + (8 - i) * 0.012, k = eio(cl((tl - t0) / 0.2)); E.hojas[i].rotation.x = -lerp(CAL.abanico * i, CAL.fin(i), k); }
  E.hojas[0].rotation.x = 0;
  if (window.LAB && window.LAB.choques) {    // laboratorio: el orden de los ángulos (de atrás adelante: 0 … 8 colgadas; levantadas, la 8 la más girada)
    const a = E.hojas.map(h => -h.rotation.x); let mal = 0; for (let i = 1; i < 9; i++) if (a[i] < a[i - 1] - 1e-9) mal++;
    console.error(`ERROR dbg choques calendario t=${tl.toFixed(3)} orden ${mal ? 'MAL ' + mal : 'bien'} giros=${a.map(x => x.toFixed(3)).join(',')}`);
  }
  const k = c.k;
  camara(S, V(lerp(0.05, 0.03, k), lerp(-0.26, -0.265, k), lerp(1.52, 1.44, k)), V(0, -0.275, 0), 32, 0.02, 20);
  return { entorno: 'softbox', entornoOpc: { int: 0.25, fondo: 0x000000 }, rotulos: [], exposicion: 1.0 };
}
function planoKennedy(S, tl, o) {
  const m = o.m || {}, dur = o.dur || 5.33, c = corte(cortesKennedy(o), tl);
  if (c.n === 'atril') return planoAtril(S, c, tl, m, dur, false);
  if (c.n === 'micros') return planoAtril(S, c, tl, m, dur, true);
  if (c.n === 'cohete') return planoCohete(S, c);
  if (c.n === 'luna') return planoLuna(S, c);
  return planoCalendario(S, c, tl, m, dur);
}

// ================================================================== HAMILTON (frase 3)
// Papel continuo de impresora de línea («papel pijama»: bandas verdes de media pulgada, tiras de arrastre con agujeros a los lados,
// 37,8 × 27,9 cm por hoja) con un programa en el estilo del ensamblador del ordenador del Apolo (etiquetas y órdenes; sin cifras).
const COD = [
  ['BURNBABY', 'TC', 'PHASCHNG'], ['', 'CAF', 'ZERO'], ['', 'TS', 'DVTOTAL'], ['', 'EXTEND', ''], ['', 'DCA', 'TIG'], ['', 'DXCH', 'TDEC'],
  ['', 'TC', 'BANKCALL'], ['', 'CADR', 'STOPRATE'], ['', 'TC', 'DOWNFLAG'], ['', 'ADRES', 'IGNFLAG'], ['', 'TC', 'UPFLAG'], ['', 'ADRES', 'ASTNFLAG'],
  ['', 'CA', 'FLAGWRD'], ['', 'MASK', 'BITSIX'], ['', 'EXTEND', ''], ['', 'BZF', 'SERVICER'], ['', '', ''],
  ['SERVICER', 'TC', 'INTPRET'], ['', 'VLOAD', 'VXSC'], ['', '', 'GDT/SC'], ['', 'VAD', 'VAD'], ['', 'STORE', 'VN'], ['', 'EXIT', ''],
  ['', 'TC', 'TASKOVER'], ['', '', ''], ['AVERAGEG', 'CA', 'PIPTIME'], ['', 'TS', 'TPIP'], ['', 'INHINT', ''], ['', 'CAF', 'PRIO'],
  ['', 'TC', 'NOVAC'], ['', 'RELINT', ''], ['', 'TC', 'ENDOFJOB'], ['', '', ''], ['GOTOPOOH', 'TC', 'RELDSP'], ['', 'TC', 'POSTJUMP'],
  ['', 'CADR', 'GOPROG'], ['BAILOUT', 'INHINT', ''], ['', 'CA', 'Q'], ['', 'TS', 'ALMCADR'], ['', 'TC', 'BANKCALL'], ['', 'CADR', 'VAC'],
  ['', 'TC', 'ALARM'], ['', 'TC', 'CURTAINS'], ['', '', ''], ['FINDVAC', 'CA', 'NEWPRIO'], ['', 'TS', 'PRIORITY'], ['', 'CCS', 'LOCCTR'],
  ['', 'TCF', 'WAITLIST'], ['', 'XCH', 'MPAC'], ['', 'INDEX', 'LOCCTR'], ['', 'TC', 'FIXDELAY'], ['', 'AD', 'ONE'], ['', 'BZMF', 'POODOO'],
];
// dibuja papel pijama en g: (x0, y0) arriba a la izquierda, cm = píxeles por centímetro, ancho en cm, alto en cm, l0 = primera línea del programa
function pijama(g, x0, y0, cm, ancho, alto, l0 = 0, sem = 1) {
  g.fillStyle = '#f3f2ea'; g.fillRect(x0, y0, ancho * cm, alto * cm);
  const banda = 1.27, tir = 1.27;
  for (let b = 0; b * banda < alto; b++) if (b % 2 === 0) { g.fillStyle = '#cfe3cc'; g.fillRect(x0 + (tir + 0.6) * cm, y0 + b * banda * cm, (ancho - 2 * tir - 1.2) * cm, banda * cm); }
  // tiras de arrastre con sus agujeros y la línea de trepado
  for (const sx of [0, ancho - tir]) {
    for (let y = 0.635; y < alto; y += 1.27) { g.fillStyle = '#16181b'; g.beginPath(); g.arc(x0 + (sx + tir / 2) * cm, y0 + y * cm, 0.2 * cm, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(90,90,90,0.5)'; const xp = sx === 0 ? tir : ancho - tir; for (let y = 0; y < alto; y += 0.12) g.fillRect(x0 + xp * cm - 0.5, y0 + y * cm, 1.2, 0.06 * cm);
  }
  // el programa: mayúsculas de impresora de línea (cada letra con su golpe: algo de tinta de más o de menos y un saltito)
  const fs = Math.max(6, 0.36 * cm), paso = 0.254, lin = 0.4233;
  g.font = `700 ${fs}px SpaceMonoK, monospace`; g.textBaseline = 'alphabetic';
  for (let l = 0; (l + 1.6) * lin < alto; l++) {
    const c = COD[(l + l0) % COD.length], txt = (c[0].padEnd(11) + c[1].padEnd(8) + c[2]);
    for (let i = 0; i < txt.length; i++) {
      if (txt[i] === ' ') continue; const k = sem * 31.7 + l * 7.3 + i * 1.91;
      g.fillStyle = `rgba(28,30,36,${0.72 + 0.28 * rnd(k)})`;
      g.fillText(txt[i], x0 + (2.4 + i * paso) * cm, y0 + ((l + 1.3) * lin + (rnd(k * 1.7) - 0.5) * 0.03) * cm);
    }
  }
}
function texHoja(cm, l0, sem) {
  const t = canvasTex(Math.round(37.8 * cm), Math.round(27.94 * cm), (g, w, h) => {
    pijama(g, 0, 0, cm, 37.8, 27.94, l0, sem);
    g.fillStyle = 'rgba(80,80,72,0.55)'; for (let x = 0; x < w; x += 0.3 * cm) g.fillRect(x, 0, 0.18 * cm, 1.5);   // el trepado entre hoja y hoja
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// papel sin imprimir por detrás
function texDorso() { return canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#efeee6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(120,110,90,${0.03 + 0.03 * rnd(i)})`; g.fillRect(rnd(i * 2.1) * w, rnd(i * 3.3) * h, 1.5, 1.5); } }); }
const PAP = { W: 0.378, L: 0.2794 };
// suelo de oficina de los sesenta: losetas de vinilo de 9 pulgadas (22,86 cm), moteadas, cada una de un tono algo distinto, con cera
// (la textura son 4 × 4 losetas; los suelos miden 10 m)
let VINILO = null;
function sueloVinilo() {
  if (!VINILO) {
    const N = 4, px = 256, W = N * px, base = [190, 184, 170];
    VINILO = canvasTex(W, W, g => {
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const v = (rnd(i * 13.1 + j * 7.7) - 0.5) * 16, hz = (i + j) % 2 === 0;
        g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.9})`; g.fillRect(i * px, j * px, px, px);
        for (let s = 0; s < 320; s++) {   // el moteado: vetas cortas en el sentido de la loseta (alternan, como se colocaban)
          const k = i * 1000 + j * 100 + s, x = i * px + rnd(k * 1.3) * px, y = j * px + rnd(k * 2.7) * px, L = 4 + rnd(k * 3.1) * 20, w = 1 + rnd(k * 4.3) * 2.4;
          g.fillStyle = (rnd(k * 5.9) < 0.55 ? 'rgba(112,104,90,' : 'rgba(238,233,222,') + (0.10 + 0.22 * rnd(k * 6.1)) + ')';
          hz ? g.fillRect(x, y, L, w) : g.fillRect(x, y, w, L);
        }
      }
      g.strokeStyle = 'rgba(66,60,52,0.6)'; g.lineWidth = 2;
      for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * px, 0); g.lineTo(i * px, W); g.stroke(); g.beginPath(); g.moveTo(0, i * px); g.lineTo(W, i * px); g.stroke(); }
    });
    VINILO.wrapS = VINILO.wrapT = THREE.RepeatWrapping; VINILO.repeat.set(10 / 0.9144, 10 / 0.9144);
  }
  const s = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: VINILO, roughness: 0.42 }));
  s.rotation.x = -PI / 2; s.receiveShadow = true; return s;
}

// la impresora de línea (de los sesenta, sin marca) con el papel que sale, cae y se pliega en zigzag en su cesta
function escenaImpresora(S) {
  const G = new THREE.Group(); G.name = 'impresora';
  G.add(sueloVinilo());
  const pared = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshStandardMaterial({ color: 0x7d8a7c, roughness: 0.92 })); pared.position.set(0, 2, -1.2); pared.receiveShadow = true; G.add(pared);
  // el mueble: cuerpo gris cálido, tapa azul grisácea, panel con pilotos y botones, la ranura por donde sale el papel
  const gris = new THREE.MeshStandardMaterial({ color: 0xb3aea1, roughness: 0.55, metalness: 0.15 }), azul = new THREE.MeshStandardMaterial({ color: 0x45596a, roughness: 0.5, metalness: 0.2 });
  const osc = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.6 });
  const caja = (w, h, d, x, y, z, m, r = 0.012) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; G.add(b); return b; };
  caja(1.28, 0.06, 0.70, 0, 0.03, 0, osc, 0.008);
  caja(1.25, 0.94, 0.72, 0, 0.53, 0, gris);
  caja(1.22, 0.13, 0.68, 0, 1.065, -0.01, azul, 0.03);
  caja(0.86, 0.34, 0.02, -0.08, 0.62, 0.36, new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: 0.5 }), 0.006);
  caja(1.10, 0.012, 0.03, 0, 1.0, 0.36, osc, 0.004);
  for (const [x, c] of [[0.42, 0xffb347], [0.47, 0x7cff8a], [0.52, 0xff6a5a]]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.009, 20), new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, 0.86, 0.3615); G.add(l); }
  for (let i = 0; i < 4; i++) caja(0.032, 0.022, 0.012, 0.40 + i * 0.045, 0.80, 0.364, new THREE.MeshStandardMaterial({ color: i === 3 ? 0xa83a32 : 0xe6e2d6, roughness: 0.4 }), 0.003);
  // rejilla de ventilación en el costado
  const rejilla = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#a29d91'; g.fillRect(0, 0, w, h); for (let y = 8; y < h - 8; y += 11) { g.fillStyle = '#232527'; g.fillRect(10, y, w - 20, 5); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(10, y + 5, w - 20, 1); } });
  const rej = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.44), new THREE.MeshStandardMaterial({ map: rejilla, roughness: 0.6, metalness: 0.2 }));
  rej.position.set(0.6262, 0.40, 0.02); rej.rotation.y = PI / 2; G.add(rej);
  // la cesta de varilla delante
  const alambre = new THREE.MeshStandardMaterial({ color: 0x9a9da0, metalness: 1, roughness: 0.35 });
  { const z0 = 0.50, z1 = 0.83, x0 = -0.22, x1 = 0.22, yb = 0.05, yt = 0.20, tb = (a, b) => { const L = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, L, 6), alambre); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateX(PI / 2); m.castShadow = true; G.add(m); };
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    // (los montantes de las esquinas bajan hasta el suelo: son las patas; sin ellas la cesta flotaba a 5 cm)
    for (let i = 0; i < 4; i++) { const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4]; tb(V(ax, yb, az), V(bx, yb, bz)); tb(V(ax, yt, az), V(bx, yt, bz)); tb(V(ax, 0.0035, az), V(ax, yt, az)); }
    for (let x = x0 + 0.055; x < x1; x += 0.055) tb(V(x, yb, z0), V(x, yb, z1)); }
  // el papel: la pila (caja con los cantos de las hojas y la de arriba impresa), la hoja que cae y la tira que cuelga de la ranura
  const tex = texHoja(27, 0, 1), dorso = texDorso();
  const canto = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#e9e8df'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(110,120,105,${0.15 + 0.2 * rnd(y)})`; g.fillRect(0, y, w, 1); } });
  const mPapel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), mDorso = new THREE.MeshStandardMaterial({ map: dorso, roughness: 0.9 });
  const pila = new THREE.Mesh(new THREE.BoxGeometry(PAP.W, 1, PAP.L), [new THREE.MeshStandardMaterial({ map: canto, roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: canto, roughness: 0.9 }), mPapel, mDorso,
    new THREE.MeshStandardMaterial({ map: canto, roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: canto, roughness: 0.9 })]);
  pila.castShadow = pila.receiveShadow = true; G.add(pila);
  const hoja = new THREE.Group(); { const gH = new THREE.PlaneGeometry(PAP.W, PAP.L); gH.translate(0, PAP.L / 2, 0); const a = new THREE.Mesh(gH, mPapel), b = new THREE.Mesh(gH, mDorso); b.rotation.y = PI; a.castShadow = b.castShadow = true; hoja.add(a, b); } G.add(hoja);
  const nT = 24, gT = new THREE.PlaneGeometry(PAP.W, 1, 1, nT), texT = tex.clone(); texT.needsUpdate = true;
  const tira = new THREE.Mesh(gT, new THREE.MeshStandardMaterial({ map: texT, roughness: 0.9, side: THREE.DoubleSide })); tira.castShadow = true; tira.frustumCulled = false; G.add(tira);
  // luces: fluorescentes del techo (amplia, fría), relleno cálido y un poco de contra
  const key = new THREE.SpotLight(0xf3f7ff, 16, 0, 0.75, 0.9, 2); key.position.set(0.6, 2.6, 1.6); key.target.position.set(0, 0.4, 0.4);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006; key.shadow.camera.near = 0.8; key.shadow.camera.far = 6;
  const fill = new THREE.SpotLight(0xfff0dc, 4, 0, 0.8, 0.9, 2); fill.position.set(-1.6, 1.2, 1.8); fill.target.position.set(0, 0.5, 0.4);
  const rim = new THREE.SpotLight(0xffffff, 6, 0, 0.6, 0.8, 2); rim.position.set(-0.8, 2.0, -0.9); rim.target.position.set(0, 0.5, 0.5);
  G.add(key, key.target, fill, fill.target, rim, rim.target);
  return { G, pila, hoja, tira, texT };
}
function planoImpresora(S, c, tl) {
  const E = P.impresora; E.G.visible = true;
  // una hoja cada Tp segundos (la impresión, más deprisa que la de verdad; la caída de cada hoja, a su velocidad: ≈ 0,4 s para 28 cm)
  const Tp = 0.42, f = tl / Tp + 0.35, n = Math.floor(f), fr = f - n;
  const zF = 0.52, zN = zF + PAP.L, ys = 0.055 + (220 + n) * 0.00016, lejos = n % 2 === 0;
  // (la pila apoyada ENCIMA de las varillas del fondo de la cesta, y = 0,05 + 0,0035: antes las varillas se le metían medio grosor)
  const yF = 0.0538; E.pila.scale.y = ys - yF; E.pila.position.set(0, yF + (ys - yF) / 2, (zF + zN) / 2);
  // cada hoja EMPIEZA a caer con la inclinación con la que la tira llegaba a su doblez (antes empezaba vertical: al cambiar de hoja, la
  // tira que bajaba en diagonal hasta el canto de delante se volvía de golpe una hoja vertical, un salto de un fotograma en t = 9,08 s)
  const Sl = V(0, 1.0, 0.385), H = V(0, ys + 0.0004, lejos ? zF : zN), dH = Sl.clone().lerp(H, 0.5).add(V(0, 0, 0.05)).sub(H).normalize();
  const phi0 = Math.max(0, Math.atan2(lejos ? dH.z : -dH.z, dH.y)), phi = phi0 + (PI / 2 - phi0) * Math.pow(fr, 1.7);
  E.hoja.position.copy(H); E.hoja.rotation.set(lejos ? phi : -phi, 0, 0);
  E.hoja.updateMatrixWorld(true);
  // la tira: de la ranura a la punta de la hoja que cae (una curva suave), con el papel que avanza; en cada trepado el papel guarda su
  // pliegue (monte, valle, monte…), que baja con él
  const Q = E.hoja.localToWorld(V(0, PAP.L, 0)), C = Sl.clone().lerp(Q, 0.5).add(V(0, 0, 0.05));
  const p = E.tira.geometry.attributes.position, nT = p.count / 2 - 1, pts = [], tan = [];
  let len = 0;
  for (let i = 0; i <= nT; i++) {
    const t = i / nT, a = Sl.clone().multiplyScalar((1 - t) * (1 - t)).add(C.clone().multiplyScalar(2 * t * (1 - t))).add(Q.clone().multiplyScalar(t * t));
    tan.push(C.clone().sub(Sl).multiplyScalar(2 * (1 - t)).add(Q.clone().sub(C).multiplyScalar(2 * t)).normalize());
    if (i) len += a.distanceTo(pts[i - 1]); pts.push(a);
  }
  const off = f % 1;
  for (let i = 0; i <= nT; i++) {
    const t = i / nT, X = (1 - t) * len / PAP.L + off, zz = 4 * Math.abs((X / 2) % 1 - 0.5) - 1, A = 0.011 * Math.sqrt(Math.sin(PI * t));
    const a = pts[i], nY = -tan[i].z, nZ = tan[i].y, y = a.y + nY * A * zz, z = a.z + nZ * A * zz;
    p.setXYZ(i * 2, -PAP.W / 2, y, z); p.setXYZ(i * 2 + 1, PAP.W / 2, y, z);
  }
  p.needsUpdate = true; E.tira.geometry.computeVertexNormals();
  E.texT.repeat.set(1, len / PAP.L); E.texT.offset.y = off;
  if (window.LAB && window.LAB.choques) {     // laboratorio: la tira y la hoja contra el frente del mueble y las varillas de arriba de la cesta
    let zMueble = 9, dVar = 9; const v = V(), dq = (q, yR, zR) => Math.hypot(q.y - yR, q.z - zR) - 0.0035;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y < 0.995) zMueble = Math.min(zMueble, v.z - 0.375); dVar = Math.min(dVar, dq(v, 0.20, 0.50), dq(v, 0.20, 0.83)); }
    for (const yy of [0, 0.25, 0.5, 0.75, 1]) { const q = E.hoja.localToWorld(V(0, yy * PAP.L, 0)); dVar = Math.min(dVar, dq(q, 0.20, 0.50), dq(q, 0.20, 0.83)); }
    console.error(`ERROR dbg choques impresora t=${tl.toFixed(2)} tira-frente-mueble=${(zMueble * 1000).toFixed(1)}mm tira/hoja-varillas=${(dVar * 1000).toFixed(1)}mm hoja n=${n} fr=${fr.toFixed(2)}`);
  }
  const k = c.k;
  // de lado y algo bajo (se ve el zigzag de las hojas que caen en la cesta y la tira que baja de la impresora), acercándose un poco
  const T = V(0, 0.45, 0.58), Pc = V(0.85, 0.30, 1.55);
  camara(S, Pc.lerp(T, 0.06 * k), T, 44, 0.05, 40);
  return { entorno: 'softbox', entornoOpc: { int: 0.35, fondo: 0x000000 }, rotulos: [], exposicion: 1.0 };
}

// la pila de listados tan alta como una persona junto a una mesa de oficina; ella, silueta oscura a contraluz delante de una ventana
// de perfiles de acero (de las de los sesenta) y la pila a su lado, contra la pared, con la luz de la ventana de lado
const VENT = { x0: -1.85, x1: -0.24, y0: 0.92, y1: 1.78 };   // (el dintel por debajo del rótulo: el texto blanco va sobre la pared oscura, no sobre el cielo)
async function escenaPila(S) {
  const G = new THREE.Group(); G.name = 'pila';
  G.add(sueloVinilo());
  // la pared con el hueco de la ventana (cuatro paños de 12 cm de grueso, cara en z = −1)
  const mPared = new THREE.MeshStandardMaterial({ color: 0x84907f, roughness: 0.92 }), { x0, x1, y0, y1 } = VENT;
  const paño = (a, b, c, d, dz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, d - c, 0.12), mPared); m.position.set((a + b) / 2, (c + d) / 2, -1.06 + dz); m.castShadow = m.receiveShadow = true; G.add(m); };
  // (los de encima y debajo de la ventana, 2 cm más anchos y medio milímetro por delante: tapan la junta con los de los lados, por donde
  // asomaba una raya de luz)
  paño(-6, x0, 0, 4); paño(x1, 6, 0, 4); paño(x0 - 0.02, x1 + 0.02, 0, y0, 0.0005); paño(x0 - 0.02, x1 + 0.02, y1, 4, 0.0005);
  // carpintería de acero oscuro: marco, dos montantes y un travesaño bajo (a la espalda, no a la altura de los hombros); vierteaguas
  const acero = new THREE.MeshStandardMaterial({ color: 0x2b2e2f, roughness: 0.5, metalness: 0.6 });
  const perfil = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), acero); m.position.set(x, y, -1.06); m.castShadow = true; G.add(m); };
  perfil(x1 - x0, 0.045, (x0 + x1) / 2, y0 + 0.022); perfil(x1 - x0, 0.045, (x0 + x1) / 2, y1 - 0.022); perfil(0.045, y1 - y0, x0 + 0.022, (y0 + y1) / 2); perfil(0.045, y1 - y0, x1 - 0.022, (y0 + y1) / 2);
  for (const f of [1 / 3, 2 / 3]) perfil(0.03, y1 - y0, lerp(x0, x1, f), (y0 + y1) / 2);
  perfil(x1 - x0, 0.03, (x0 + x1) / 2, y0 + 0.24);
  { const v = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 0.08, 0.03, 0.2), new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.6 })); v.position.set((x0 + x1) / 2, y0 - 0.015, -0.98); v.castShadow = v.receiveShadow = true; G.add(v); }
  // fuera: cielo blanco de día nublado (muy claro: hace la silueta)
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfe7f0'); gr.addColorStop(1, '#f4f2ec'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
  cielo.material.color.setScalar(2.4); cielo.position.set((x0 + x1) / 2, 1.4, -1.6); G.add(cielo);
  const zocalo = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: 0x2c2a28, roughness: 0.6 })); zocalo.position.set(0, 0.05, -0.99); G.add(zocalo);
  // mesa de acero de los sesenta (tablero de formica gris verdoso con canto de aluminio, cajonera)
  const mesa = new THREE.Group(), fm = new THREE.MeshStandardMaterial({ color: 0x6f7a72, roughness: 0.45 }), ac = new THREE.MeshStandardMaterial({ color: 0x9a9fa3, metalness: 1, roughness: 0.3 }), cuerpoM = new THREE.MeshStandardMaterial({ color: 0x55605a, roughness: 0.55, metalness: 0.3 });
  const bx = (w, h, d, x, y, z, m, r = 0.006) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; mesa.add(b); return b; };
  bx(1.5, 0.035, 0.76, 0, 0.745, 0, fm); bx(1.51, 0.012, 0.77, 0, 0.725, 0, ac, 0.004);
  bx(0.42, 0.70, 0.70, 0.52, 0.36, 0, cuerpoM); for (let i = 0; i < 3; i++) { bx(0.38, 0.2, 0.02, 0.52, 0.15 + i * 0.22, 0.355, cuerpoM, 0.004); bx(0.12, 0.014, 0.02, 0.52, 0.2 + i * 0.22, 0.37, ac, 0.003); }
  bx(0.04, 0.70, 0.66, -0.71, 0.36, 0, cuerpoM); bx(1.0, 0.3, 0.02, -0.18, 0.55, -0.34, cuerpoM);
  mesa.position.set(1.05, 0, -0.45); mesa.traverse(o => { o.castShadow = false; }); G.add(mesa);
  // la pila: tomos de listados encuadernados (tapas de cartón, cantos de papel con las bandas verdes), algo descolocados
  const canto = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#ecebe2'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = `rgba(100,115,100,${0.1 + 0.25 * rnd(y * 3.1)})`; g.fillRect(0, y, w, 0.6); } for (let x = 0; x < w; x += 9) { g.fillStyle = 'rgba(150,200,150,0.08)'; g.fillRect(x, 0, 4, h); } });
  canto.wrapS = canto.wrapT = THREE.RepeatWrapping;
  const tapas = [0x8b7d68, 0x5d6b7a, 0x6e6a5e, 0x7a5f4a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  const pila = new THREE.Group(); let y = 0; const alto = 1.62;
  for (let i = 0; y < alto - 0.03; i++) {
    const h = Math.min(alto - y, 0.045 + 0.06 * rnd(i * 3.7)), mC = new THREE.MeshStandardMaterial({ map: canto, roughness: 0.9 });
    const t = new THREE.Group(), cuerpoT = new THREE.Mesh(new THREE.BoxGeometry(0.39, h - 0.006, 0.29), [mC, mC, mC, mC, mC, mC]); cuerpoT.position.y = h / 2; t.add(cuerpoT);
    const tm = tapas[i % 4]; for (const yy of [0.0015, h - 0.0015]) { const tp = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.003, 0.30), tm); tp.position.y = yy; t.add(tp); }
    t.position.set((rnd(i * 5.1) - 0.5) * 0.025, y, (rnd(i * 2.3) - 0.5) * 0.02); t.rotation.y = (rnd(i * 7.9) - 0.5) * 0.08; sombras(t); pila.add(t); y += h;
  }
  pila.position.set(0.05, 0, -0.55); G.add(pila);
  // ella, de espaldas (de las personas del kit de realismo), mirando la pila
  let persona = null;
  try {
    await S.R.cargarCuerpos(['mujer']);
    persona = S.R.curioso({ cuerpo: 'mujer', seed: 4, manga: 'larga', abrigo: false, arriba: 0x1f2633, abajo: 0x1c1c20, pelo: 0x2a1c12, zapatos: 0x1a1a1a, movil: false });
    persona.posar('depie'); persona.G.position.set(-0.62, 0, -0.42); persona.G.rotation.y = PI - 0.6; G.add(persona.G);
  } catch (e) { console.error('ERROR persona (pila)', e); persona = null; }
  // luces: la de la ventana (día nublado, desde fuera, por detrás: recorta la silueta, hace el dibujo de la ventana en el suelo
  // y le da a la pila luz de lado); dentro, solo un relleno débil para que se lean los cantos del papel
  const ven = new THREE.SpotLight(0xe9f0ff, 95, 0, 0.42, 0.7, 2); ven.position.set(-1.25, 2.5, -3.6); ven.target.position.set(-0.55, 0.4, 0.3);
  ven.castShadow = true; ven.shadow.mapSize.set(1024, 1024); ven.shadow.bias = -0.0004; ven.shadow.normalBias = 0.01; ven.shadow.camera.near = 1.5; ven.shadow.camera.far = 9;
  // relleno desde la derecha, estrecho y sobre la pila (la propia pila le hace sombra a ella, que se queda a oscuras)
  const fill = new THREE.SpotLight(0xfff0e0, 8, 0, 0.21, 0.45, 2); fill.position.set(2.4, 1.6, 1.6); fill.target.position.set(0.18, 0.85, -0.55);
  fill.castShadow = true; fill.shadow.mapSize.set(1024, 1024); fill.shadow.bias = -0.0004; fill.shadow.normalBias = 0.01; fill.shadow.camera.near = 1.5; fill.shadow.camera.far = 7;
  G.add(ven, ven.target, fill, fill.target);
  return { G, pila, persona, altoPila: y };
}
function planoPila(S, c) {
  const E = P.pila; E.G.visible = true;
  const k = c.k;
  camara(S, V(lerp(-0.50, -0.47, k), lerp(1.26, 1.25, k), lerp(3.15, 3.05, k)), V(-0.30, 0.98, -0.45), 34, 0.05, 40);
  E.G.updateMatrixWorld(true);
  // la línea acaba EN la pila (en la cara de delante, 20 cm por debajo de arriba: con el punto en lo alto parecía señalar al vacío)
  const cam = S.cam, d = 1.2, enPila = E.pila.localToWorld(V(0.02, E.altoPila - 0.20, 0.15));
  const op = sm(c.u, 0.06, 0.24);
  return { entorno: 'softbox', entornoOpc: { int: 0.05, fondo: 0x000000 }, exposicion: 1.0,
    rotulos: [{ txt: '• MARGARET HAMILTON Y SU EQUIPO', pos: enPantalla(cam, 0, 0.76, d), w: anchoPant(cam, 0.92, d), op, linea: enPila, lineaDesde: enPantalla(cam, 0.14, 0.725, d) }] };
}

// el código de cerca: una hoja impresa (las letras con el golpe de la impresora en el papel) y la cámara que se desliza por las líneas
// Una hoja sobre la mesa: 22,86 cm de alto (54 líneas) por 20,5 cm de ancho desde el borde izquierdo; su borde de arriba en z = zt
// (por encima se ve la mesa oscura, y ahí va el rótulo, que es blanco).
const CODG = { cm: 110, wc: 20.5, hc: 22.86, zt: -0.085, curva: x => 0.004 * Math.sin((x / 0.205 + 0.5) * PI * 1.3) };
function escenaCodigo(S) {
  const G = new THREE.Group(); G.name = 'codigo';
  const { cm, wc, hc } = CODG;
  const c = document.createElement('canvas'); c.width = Math.round(wc * cm); c.height = Math.round(hc * cm); const g = c.getContext('2d');
  pijama(g, 0, 0, cm, 37.8, hc, 5, 7);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  // relieve: fibras del papel y las letras un poco hundidas (el golpe), sacado del propio dibujo
  const W2 = 1024, H2 = Math.round(1024 * hc / wc), cc = document.createElement('canvas'); cc.width = W2; cc.height = H2; const g2 = cc.getContext('2d'); g2.drawImage(c, 0, 0, W2, H2);
  const id = g2.getImageData(0, 0, W2, H2).data, fib = ruido(W2, H2, 2, 3, 19), h = new Float32Array(W2 * H2);
  for (let i = 0; i < W2 * H2; i++) h[i] = fib[i] * 0.4 - (1 - id[i * 4 + 1] / 255) * 0.5;
  const nm = normalMap(h, W2, H2, 1.6, false); nm.wrapT = THREE.ClampToEdgeWrapping;
  const geo = new THREE.PlaneGeometry(wc / 100, hc / 100, 60, 60); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, CODG.curva(p.getX(i))); geo.computeVertexNormals(); }
  const hoja = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.92 }));
  hoja.rotation.x = -PI / 2; hoja.position.z = CODG.zt + hc / 200; hoja.castShadow = hoja.receiveShadow = true; G.add(hoja);
  // la mesa: formica oscura con algo de brillo
  const mesa = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ color: 0x2f3532, roughness: 0.55 })); mesa.rotation.x = -PI / 2; mesa.position.y = -0.0005; mesa.receiveShadow = true; G.add(mesa);
  // flexo a la izquierda, algo por delante (rasante: marca el golpe de las letras), y un relleno suave
  const lamp = new THREE.SpotLight(0xfff7f0, 0.5, 0, 0.55, 0.9, 2); lamp.position.set(-0.26, 0.28, 0.06); lamp.target.position.set(-0.05, 0, -0.02);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0002; lamp.shadow.normalBias = 0.002; lamp.shadow.camera.near = 0.1; lamp.shadow.camera.far = 1;
  const fill = new THREE.SpotLight(0xeef2ff, 0.16, 0, 0.8, 0.9, 2); fill.position.set(0.25, 0.35, 0.35); fill.target.position.set(-0.05, 0, -0.03);
  G.add(lamp, lamp.target, fill, fill.target);
  return { G };
}
// punto del mundo de una letra del listado: columna (0 = primera letra) y línea l
function letraCodigo(col, l) {
  const x = -CODG.wc / 200 + (2.4 + (col + 0.5) * 0.254) / 100, z = CODG.zt + ((l + 1.3) * 0.4233 - 0.12) / 100;
  return V(x, CODG.curva(x) + 0.0005, z);
}
function planoCodigo(S, c, tl, o) {
  const E = P.codigo; E.G.visible = true;
  const m = o.m || {}, dur = o.dur || 3.95, mn = m.nave ?? dur * 0.91;
  // la cámara se desliza despacio a lo largo de las líneas (como quien las lee) y frena; SERVICER (la rutina que navega) queda a la vista
  const k = lerp(c.k, eo(c.k), 0.5), T = V(lerp(-0.061, -0.047, k), 0, lerp(-0.035, -0.027, k));
  camara(S, T.clone().add(V(0.004, 0.20, 0.17)), T, 30, 0.005, 5);
  const cam = S.cam, d = 0.1, op = sm(tl, mn - 0.12, mn + 0.12);
  return { entorno: 'softbox', entornoOpc: { int: 0.12, fondo: 0x000000 }, exposicion: 1.0,
    rotulos: [{ txt: 'GUIAR LA NAVE', pos: enPantalla(cam, 0, 0.74, d), w: anchoPant(cam, 0.66, d), op, linea: letraCodigo(3.5, 12), lineaDesde: enPantalla(cam, -0.16, 0.69, d) }] };
}
function planoHamilton(S, tl, o) {
  const c = corte(cortesHamilton(o), tl);
  if (c.n === 'impresora') return planoImpresora(S, c, tl);
  if (c.n === 'pila') return planoPila(S, c);
  return planoCodigo(S, c, tl, o);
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
// «hamilton»: el papel que cae y se apila → en «Hamilton», la pila con el rótulo (≈ 1 s) → justo antes de «instrucciones», el código
// de cerca, con «GUIAR LA NAVE» en «nave» (con la voz de Javi: 1,12 · 1,08 · 1,75 s)
function cortesHamilton(o) {
  const m = o.m || {}, dur = o.dur || 3.95;
  const mh = m.hamilton ?? dur * 0.28, mi = m.instrucciones ?? dur * 0.59, cI = Math.max(mh + 0.9, mi - 0.12);   // la pila ≈ 1 s; el código entra justo antes de «instrucciones»
  return [['impresora', 0, mh], ['pila', mh, cI], ['codigo', cI, dur]];
}

// ================================================================== BUILD
export async function build(S) {
  const G = new THREE.Group(); G.name = 'rellenos'; S.scene.add(G);
  try { TALLER = await import('./taller.js'); } catch (e) { TALLER = null; }
  P = { G };
  await fuente('Anton-Regular.woff', 'Anton'); await fuente('BebasNeue-Regular.ttf', 'BebasNeue'); await fuente('SpaceMono-Bold.ttf', 'SpaceMonoK', '700');
  P.movil = await escenaMovil(S); G.add(P.movil.G);
  P.atril = await escenaAtril(S); G.add(P.atril.G);
  P.cohete = escenaCohete(S); G.add(P.cohete.G);
  P.luna = escenaLuna(S); G.add(P.luna.G);
  P.calendario = escenaCalendario(S); G.add(P.calendario.G);
  P.impresora = escenaImpresora(S); G.add(P.impresora.G);
  P.pila = await escenaPila(S); G.add(P.pila.G);
  P.codigo = escenaCodigo(S); G.add(P.codigo.G);
  for (const k in P) if (k !== 'G' && P[k].G) P[k].G.visible = false;
  return { G };
}

export function plano(S, nombre, tl, o = {}) {
  for (const k in P) if (k !== 'G' && P[k].G) P[k].G.visible = false;
  if (nombre === 'movil') return planoMovil(S, tl, o);
  if (nombre === 'kennedy') return planoKennedy(S, tl, o);
  if (nombre === 'hamilton') return planoHamilton(S, tl, o);
  if (nombre === 'prueba_mano') return planoPruebaMano(S, tl, o);
  return { entorno: 'softbox', rotulos: [] };
}
