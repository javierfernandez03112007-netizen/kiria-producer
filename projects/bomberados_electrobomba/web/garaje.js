// EL GARAJE INUNDADO de «¿Se para sola?»: un sótano debajo del bloque de pisos de la calle de bomberados_diametros (calle.js,
// sin tocarla). Metros, el mismo marco que la calle (fachada en z = 0, mira a +Z).
//  · la PUERTA del garaje en la fachada (x de 4,6 a 7,4; el hueco lo abre la escena) y la RAMPA, dentro del edificio, de
//    z = −0,3 (a la altura de la acera) a z = −13,3 (el suelo del garaje, GY), con su techo, paredes y dos pantallas;
//  · el garaje: techo bajo (2,25 m) con tubos de luz, columnas con la marca del agua y una regla de nivel, plazas pintadas,
//    un coche medio hundido (sin marcas) que el agua ha movido y una rueda suelta en el suelo;
//  · el AGUA: un plano con ondas a la altura L(t) (la escena la mueve: el nivel baja) y los reflejos de los tubos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { SY, hP } from '../../bomberados_diametros/web/calle.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texDe = (c, rep = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

export const GY = -2.35, HC = 2.25;                                // suelo del garaje y alto del techo
export const GX0 = -1.5, GX1 = 13.5, GZ0 = -25.3, GZ1 = -13.3;    // la planta del garaje
export const RX0 = 4.6, RX1 = 7.4, ZR0 = -0.3, ZR1 = -13.3;       // la rampa (y la puerta)
export const PUERTA = { x0: RX0, x1: RX1, h: HC };
export const COLS = [[3.6, -17.4], [8.4, -17.4], [3.6, -22.4], [8.4, -22.4], [7.65, -13.95]];   // la última, junto a la rampa, con la regla
const LR = ZR0 - ZR1, AR = 1.5, SMAX = (SY - GY) / (LR - AR);
// la altura de la rampa en z (curvas suaves arriba y abajo; pendiente máxima ≈ 21,7 %)
export function yR(z) {
  const d = cl(ZR0 - z, 0, LR);
  let caida;
  if (d < AR) caida = SMAX * d * d / (2 * AR);
  else if (d < LR - AR) caida = SMAX * (AR / 2 + d - AR);
  else { const e = LR - d; caida = (SY - GY) - SMAX * e * e / (2 * AR); }
  return SY - caida;
}
export const pendienteR = z => { const d = 0.01; return (yR(z + d) - yR(z - d)) / (2 * d); };
// el suelo en (x, z): la calle (acera, bordillo y calzada de calle.js), la rampa o el garaje
export function suelo(x, z) {
  if (z >= ZR0) return hP(x, z);
  if (z > ZR1 && x > RX0 - 0.02 && x < RX1 + 0.02) return yR(z);
  return GY;
}

// ------------------------------------------------------------------ texturas
function texRegla() {           // la regla de nivel pintada en la columna: blanco con marcas rojas cada 10 cm (0 a 150 cm)
  const c = lienzo(64, 960), x = c.getContext('2d');
  x.fillStyle = '#f1efe8'; x.fillRect(0, 0, 64, 960);
  x.fillStyle = '#c5281f'; x.font = 'bold 26px Inter, Arial'; x.textAlign = 'left';
  for (let i = 0; i <= 15; i++) { const y = 960 - i * 64; x.fillRect(0, y - 4, i % 5 ? 30 : 48, 8); if (i % 5 === 0 && i > 0) x.fillText(String(i * 10), 4, y - 10); }
  for (let i = 0; i < 150; i += 2) { const y = 960 - i * 6.4; x.fillRect(0, y - 1, 14, 2); }
  return texDe(c);
}
function texFranjas() {         // la franja amarilla y negra de las columnas
  const c = lienzo(128, 64), x = c.getContext('2d'); x.fillStyle = '#e8b81c'; x.fillRect(0, 0, 128, 64);
  x.fillStyle = '#17181a'; for (let i = -2; i < 6; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 16, 64); x.lineTo(i * 32 + 48, 0); x.lineTo(i * 32 + 32, 0); x.fill(); }
  return texDe(c, true);
}
function texMancha() {          // la marca del agua: una banda oscura con el borde de arriba irregular
  const c = lienzo(512, 64), x = c.getContext('2d'); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(60,50,35,0)'); g.addColorStop(0.35, 'rgba(60,50,35,0.55)'); g.addColorStop(1, 'rgba(70,60,45,0.25)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 64);
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(r() * 512, r() * 14, 10 + r() * 30, 3 + r() * 6, 0, 0, TAU); x.fill(); }
  return texDe(c, true);
}
export function texOndas() {    // mapa de normales de las ondas del agua (ruido suave periódico)
  const N = 256, h = new Float32Array(N * N); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ond = []; for (let i = 0; i < 26; i++) ond.push([1 + Math.floor(r() * 7), Math.floor(r() * 7) - 3, r() * TAU, 0.3 + r()]);
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) { let v = 0; for (const [a, b, p, w] of ond) v += w * Math.sin(TAU * (a * xx + b * y) / N + p) / (a + Math.abs(b) + 1); h[y * N + xx] = v; }
  const c = lienzo(N, N), x = c.getContext('2d'), im = x.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
    const dx = h[y * N + (xx + 1) % N] - h[y * N + (xx + N - 1) % N], dy = h[((y + 1) % N) * N + xx] - h[((y + N - 1) % N) * N + xx];
    const nx = -dx * 3, ny = -dy * 3, nz = 1, l = Math.hypot(nx, ny, nz), o = (y * N + xx) * 4;
    im.data[o] = (nx / l * 0.5 + 0.5) * 255; im.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[o + 2] = (nz / l * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function texRejilla() {
  const c = lienzo(128, 64), x = c.getContext('2d'); x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, 128, 64);
  x.fillStyle = '#3b3d40'; x.fillRect(0, 0, 128, 6); x.fillRect(0, 58, 128, 6); x.fillRect(0, 0, 6, 64); x.fillRect(122, 0, 6, 64);
  for (let i = 1; i < 12; i++) x.fillRect(i * 10.5, 0, 4, 64);
  return texDe(c);
}
export { texRejilla };

// ------------------------------------------------------------------ el coche (genérico, sin marcas): frente hacia +X
export function makeCoche(color = 0x4d5a6b) {
  const G = new THREE.Group();
  const pint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.5, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const vid = new THREE.MeshPhysicalMaterial({ color: 0x0d1115, metalness: 0.6, roughness: 0.06 });
  const neg = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.6 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x0f0f10, roughness: 0.85 });
  const llanta = new THREE.MeshStandardMaterial({ color: 0xa9adb3, metalness: 0.9, roughness: 0.3 });
  const add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; G.add(k); return k; };
  add(new RoundedBoxGeometry(4.2, 0.62, 1.76, 4, 0.16), pint, 0, 0.62, 0);
  const capo = add(new RoundedBoxGeometry(1.25, 0.2, 1.7, 3, 0.09), pint, 1.42, 0.86, 0); capo.rotation.z = -0.1;
  add(new RoundedBoxGeometry(2.25, 0.52, 1.54, 4, 0.16), vid, -0.28, 1.16, 0);
  add(new RoundedBoxGeometry(1.9, 0.07, 1.48, 3, 0.03), pint, -0.35, 1.43, 0);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.07, 0.5, 0.05), pint, 0.78, 1.16, s * 0.75).rotation.z = -0.55; add(new THREE.BoxGeometry(0.08, 0.48, 0.05), pint, -0.3, 1.16, s * 0.76); add(new THREE.BoxGeometry(0.07, 0.48, 0.05), pint, -1.33, 1.15, s * 0.74).rotation.z = 0.45; }
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.1, 0.07, 0.14), pint, 0.6, 1.0, s * 0.95); }
  for (const [x, y, z, w, h, d, c] of [[2.1, 0.74, 0.58, 0.04, 0.12, 0.3, 0xeef2f5], [2.1, 0.74, -0.58, 0.04, 0.12, 0.3, 0xeef2f5], [-2.1, 0.78, 0.6, 0.04, 0.12, 0.3, 0xb3120c], [-2.1, 0.78, -0.6, 0.04, 0.12, 0.3, 0xb3120c]])
    add(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, emissive: c === 0xb3120c ? 0x400000 : 0x000000 }), x, y, z);
  add(new THREE.BoxGeometry(0.02, 0.11, 0.5), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }), 2.115, 0.5, 0);
  add(new THREE.BoxGeometry(0.02, 0.11, 0.5), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }), -2.115, 0.55, 0);
  add(new THREE.BoxGeometry(0.12, 0.16, 1.7), neg, 2.06, 0.38, 0); add(new THREE.BoxGeometry(0.12, 0.16, 1.7), neg, -2.06, 0.42, 0);
  for (const x of [1.33, -1.33]) for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.31, 0.31, 0.21, 28).rotateX(Math.PI / 2), goma, x, 0.31, s * 0.77);
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 24).rotateX(Math.PI / 2), llanta, x, 0.31, s * 0.882);
  }
  return G;
}
function rueda() {   // una rueda suelta, tumbada
  const G = new THREE.Group();
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.095, 14, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x121213, roughness: 0.85 })); t.position.y = 0.095; t.castShadow = true; G.add(t);
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0x8d9196, metalness: 0.9, roughness: 0.35 })); l.position.y = 0.09; G.add(l);
  return G;
}

// una tira (malla) a lo largo de z: f(z, s) → [x, y, zz] con s ∈ {0, 1} los dos bordes
function tira(z0, z1, n, f, mat, uvm = 1) {
  const P = [], UV = [], idx = [];
  for (let i = 0; i <= n; i++) { const z = mx(z0, z1, i / n); for (const s of [0, 1]) { const [a, b, c] = f(z, s); P.push(a, b, c); UV.push(s * uvm, (z - z0) / uvm); } }
  for (let i = 0; i < n; i++) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

// ------------------------------------------------------------------ construir
export function construirGaraje() {
  const G = new THREE.Group(); G.name = 'garaje';
  const add = (o, par = G) => { par.add(o); return o; };
  const caja = (w, h, d, m, x, y, z, par = G) => { const k = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(w, h, d), 1.2), m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; par.add(k); return k; };
  const suel = R.pbr('hormigon', { color: 0x8e8b84, rough: 0.75 });
  const pared = R.pbr('fachada2', { color: 0xd9d5cc, rough: 0.9 });
  const techo = R.pbr('hormigon', { color: 0xb3b0a9, rough: 0.95 });
  const colM = R.pbr('fachada2', { color: 0xe6e3dc, rough: 0.85 });
  for (const m of [pared, techo, colM]) m.shadowSide = THREE.DoubleSide;
  // suelo, paredes y techo del garaje
  { const g = R.uvMundo(new THREE.PlaneGeometry(GX1 - GX0, GZ1 - GZ0).rotateX(-Math.PI / 2), 2.0); const m = new THREE.Mesh(g, suel); m.position.set((GX0 + GX1) / 2, GY, (GZ0 + GZ1) / 2); m.receiveShadow = true; G.add(m); }
  const T = 0.3;
  caja(GX1 - GX0 + 2 * T, HC, T, pared, (GX0 + GX1) / 2, GY + HC / 2, GZ0 - T / 2);
  caja(T, HC, GZ1 - GZ0, pared, GX0 - T / 2, GY + HC / 2, (GZ0 + GZ1) / 2);
  caja(T, HC, GZ1 - GZ0, pared, GX1 + T / 2, GY + HC / 2, (GZ0 + GZ1) / 2);
  caja(RX0 - GX0 + T, HC, T, pared, (GX0 - T + RX0) / 2, GY + HC / 2, GZ1 + T / 2);
  caja(GX1 + T - RX1, HC, T, pared, (RX1 + GX1 + T) / 2, GY + HC / 2, GZ1 + T / 2);
  caja(GX1 - GX0 + 2 * T, 0.3, GZ1 - GZ0 + 2 * T, techo, (GX0 + GX1) / 2, GY + HC + 0.15, (GZ0 + GZ1) / 2);
  // las vigas del techo (cada 5 m) para que se lea la profundidad
  for (const z of [-15.9, -20.9]) caja(GX1 - GX0, 0.28, 0.35, techo, (GX0 + GX1) / 2, GY + HC - 0.14, z);
  // columnas: blancas con la franja amarilla y negra arriba, la marca del agua y, en la de la bomba, la regla de nivel
  const fr = texFranjas(); fr.repeat.set(2, 1);
  const franja = new THREE.MeshStandardMaterial({ map: fr, roughness: 0.55 });
  for (const [x, z] of COLS) {
    caja(0.42, HC, 0.42, colM, x, GY + HC / 2, z);
    caja(0.425, 0.22, 0.425, franja, x, GY + 1.62, z);
  }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 1.5), new THREE.MeshStandardMaterial({ map: texRegla(), roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.position.set(COLS[4][0] - 0.2135, GY + 0.75, COLS[4][1] - 0.06); m.rotation.y = -Math.PI / 2; m.receiveShadow = true; G.add(m); }
  // la marca del agua (a 86 cm del suelo) en paredes y columnas
  { const tm = texMancha(); const mm = new THREE.MeshStandardMaterial({ map: tm, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const band = (w, x, z, ry) => { const t2 = tm.clone(); t2.repeat.set(w / 2.5, 1); t2.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.16), mm.clone()); m.material.map = t2; m.position.set(x, GY + 0.8, z); m.rotation.y = ry; m.renderOrder = 3; G.add(m); };
    band(GX1 - GX0, (GX0 + GX1) / 2, GZ0 + 0.002, 0); band(GZ1 - GZ0, GX0 + 0.002, (GZ0 + GZ1) / 2, Math.PI / 2); band(GZ1 - GZ0, GX1 - 0.002, (GZ0 + GZ1) / 2, -Math.PI / 2);
    band(RX0 - GX0, (GX0 + RX0) / 2, GZ1 - 0.002, Math.PI); band(GX1 - RX1, (RX1 + GX1) / 2, GZ1 - 0.002, Math.PI);
    for (const [x, z] of COLS) for (const [dx, dz, ry] of [[0, 0.2115, 0], [0, -0.2115, Math.PI], [0.2115, 0, Math.PI / 2], [-0.2115, 0, -Math.PI / 2]]) band(0.42, x + dx, z + dz, ry); }
  // las plazas: líneas blancas; el pasillo: dos líneas continuas y una central discontinua amarilla; una flecha
  { const blanca = new THREE.MeshStandardMaterial({ color: 0xe9e8e1, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const amar = new THREE.MeshStandardMaterial({ color: 0xe0b42a, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const linea = (x0, z0, x1, z1, m, w = 0.1) => { const L = Math.hypot(x1 - x0, z1 - z0), k = new THREE.Mesh(new THREE.PlaneGeometry(L, w).rotateX(-Math.PI / 2), m); k.position.set((x0 + x1) / 2, GY + 0.002, (z0 + z1) / 2); k.rotation.y = -Math.atan2(z1 - z0, x1 - x0); k.receiveShadow = true; G.add(k); };
    for (let z = -13.8; z > GZ0; z -= 2.5) { linea(8.75, z, 13.3, z, blanca); linea(-1.3, z, 3.25, z, blanca); }
    linea(3.9, -13.6, 3.9, GZ0 + 0.3, blanca, 0.12); linea(8.1, -13.6, 8.1, GZ0 + 0.3, blanca, 0.12);
    for (let z = -13.8; z > GZ0 + 0.5; z -= 1.6) linea(6.0, z, 6.0, z - 0.8, amar, 0.1);
    const fl = new THREE.Shape(); fl.moveTo(-0.18, 0); fl.lineTo(0.18, 0); fl.lineTo(0.18, 0.9); fl.lineTo(0.42, 0.9); fl.lineTo(0, 1.5); fl.lineTo(-0.42, 0.9); fl.lineTo(-0.18, 0.9); fl.closePath();
    const f = new THREE.Mesh(new THREE.ShapeGeometry(fl).rotateX(-Math.PI / 2), blanca); f.position.set(7.0, GY + 0.002, -19.6); f.rotation.y = Math.PI; G.add(f); }
  // los tubos de luz (pantallas) del techo; sus reflejos en el agua los pone la escena (una mancha en la superficie, según la cámara)
  const TUBOS = [];
  const carcasa = new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.5, metalness: 0.2 });
  const luzT = new THREE.MeshBasicMaterial({ color: 0xf3f7ff, toneMapped: false });
  const yT = GY + HC - 0.045;
  for (const [x, z, ry] of [[6.0, -14.6, 0], [6.0, -18.6, 0], [6.0, -22.6, 0], [1.2, -16.6, Math.PI / 2], [1.2, -21.6, Math.PI / 2], [10.8, -16.6, Math.PI / 2], [10.8, -21.6, Math.PI / 2]]) {
    const k = new THREE.Group(); k.position.set(x, yT, z); k.rotation.y = ry; G.add(k);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.32), carcasa); c.castShadow = false; k.add(c);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 1.24), luzT); t.position.y = -0.045; k.add(t);
    TUBOS.push({ x, z, ry, y: yT - 0.045, L: 1.24 });
  }
  // la rampa: suelo, paredes, techo (siguen la pendiente) y dos pantallas encendidas
  const suelR = R.pbr('hormigon', { color: 0x9b978f, rough: 0.8 });
  const N = 70;
  { const m = tira(ZR1, ZR0, N, (z, s) => [s ? RX1 : RX0, yR(z), z], suelR, 1); m.castShadow = false;
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.8 / 1.2, uv.getY(i) / 1.2); G.add(m); }
  const pr2 = pared.clone(); pr2.side = THREE.DoubleSide;
  add(tira(ZR1, ZR0, N, (z, s) => [RX0, s ? yR(z) + HC : yR(z) - 0.05, z], pr2, 1));
  add(tira(ZR1, ZR0, N, (z, s) => [RX1, s ? yR(z) - 0.05 : yR(z) + HC, z], pr2, 1));
  { const tc = techo.clone(); tc.side = THREE.DoubleSide; add(tira(ZR1, ZR0, N, (z, s) => [s ? RX0 : RX1, yR(z) + HC, z], tc, 1)); }
  for (const z of [-3.6, -8.4]) { const k = new THREE.Group(); k.position.set(6.0, yR(z) + HC - 0.04, z); k.rotation.x = Math.atan(pendienteR(z)); G.add(k);
    k.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.2), carcasa)); const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 1.12), luzT); t.position.y = -0.045; k.add(t); }
  // la marca del agua también en las paredes de la rampa (a la altura que llegó: 86 cm sobre el suelo del garaje)
  // el coche medio hundido, movido por el agua, y una rueda suelta
  const coche = makeCoche(); coche.position.set(2.15, GY, -15.4); coche.rotation.y = -0.22; G.add(coche);
  const ru = rueda(); ru.position.set(5.05, GY, -14.05); ru.rotation.z = 0.06; G.add(ru);
  // las luces del garaje (sin sombras): las pone la escena en su grupo para encenderlas y apagarlas
  const LUCES = [[6.0, -15.2], [6.0, -21.4]].map(([x, z]) => { const L = new THREE.PointLight(0xeef3ff, 6.6, 13.5, 1.3); L.position.set(x, GY + HC - 0.2, z); return L; });
  // el AGUA
  const ondas = texOndas(); ondas.repeat.set(6, 8);
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(GX1 - GX0, -6.0 - GZ0, 1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x31443b, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.4, normalMap: ondas, normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.6 }));
  agua.position.set((GX0 + GX1) / 2, GY + 0.8, (GZ0 - 6.0) / 2); agua.renderOrder = 10; agua.receiveShadow = false; agua.castShadow = false; agua.name = 'agua'; G.add(agua);
  // la luz de la rampa (a media subida)
  const LUZR = new THREE.PointLight(0xeef3ff, 3.2, 9, 1.4); LUZR.position.set(6.0, yR(-6.0) + HC - 0.25, -6.0);
  return { G, agua, ondas, TUBOS, LUCES, LUZR, coche };
}

// ------------------------------------------------------------------ la puerta: marco, la persiana subida y el imbornal de la calle
export function construirPuerta(scene, IMB) {
  const G = new THREE.Group(); G.name = 'puerta';
  const hierro = new THREE.MeshStandardMaterial({ color: 0x2f3236, metalness: 0.6, roughness: 0.45 });
  const lamas = (() => { const c = lienzo(16, 128), x = c.getContext('2d'); for (let y = 0; y < 128; y += 16) { const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#6d7177'); g.addColorStop(0.5, '#a8acb1'); g.addColorStop(1, '#55595e'); x.fillStyle = g; x.fillRect(0, y, 16, 16); } const t = texDe(c, true); t.repeat.set(1, 1.2); return t; })();
  const caja = (w, h, d, m, x, y, z) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; G.add(k); return k; };
  const P = PUERTA, xc = (P.x0 + P.x1) / 2, W = P.x1 - P.x0;
  caja(0.09, P.h, 0.12, hierro, P.x0 - 0.045, SY + P.h / 2, 0.03); caja(0.09, P.h, 0.12, hierro, P.x1 + 0.045, SY + P.h / 2, 0.03);
  caja(W + 0.18, 0.1, 0.12, hierro, xc, SY + P.h + 0.05, 0.03);
  caja(W, 0.16, 0.05, new THREE.MeshStandardMaterial({ map: lamas, metalness: 0.6, roughness: 0.45 }), xc, SY + P.h - 0.08, -0.12);
  // el grueso del muro (jambas) entre z = −0,3 y 0
  const lad = R.pbr('ladrillo', { color: 0xd9b39a, rough: 0.95 });
  caja(0.06, P.h, 0.3, lad, P.x0 - 0.03, SY + P.h / 2, -0.15).material = lad; caja(0.06, P.h, 0.3, lad, P.x1 + 0.03, SY + P.h / 2, -0.15);
  caja(W + 0.12, 0.06, 0.3, lad, xc, SY + P.h + 0.03, -0.15);
  // el imbornal (rejilla del desagüe de la calle) junto al bordillo, delante de la puerta y algo a la izquierda
  { const k = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.34).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texRejilla(), metalness: 0.6, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    k.position.copy(IMB).add(V(0, 0.004, 0)); k.receiveShadow = true; G.add(k); }
  // el charco oscuro (mojado) alrededor del imbornal
  { const c = lienzo(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(20,22,24,0.55)'); g.addColorStop(1, 'rgba(20,22,24,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const k = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, depthWrite: false, roughness: 0.15, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    k.position.copy(IMB).add(V(0.15, 0.003, -0.1)); k.renderOrder = 2; G.add(k); }
  scene.add(G);
  return { G, IMB };
}
