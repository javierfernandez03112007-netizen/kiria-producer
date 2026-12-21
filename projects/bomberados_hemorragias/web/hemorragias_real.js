// «¿Hay que detenerla?» — HEMORRAGIAS (Adrián, ficha «LUNES 14» en Notion): las 8 hemorragias de la ficha y la venta del
// temario Élite (75 €). SIN historia inventada (no se ve cómo se ha hecho daño).
// Exterior y de día, en la acera de la calle de naves: un hombre con ropa de calle, tumbado boca arriba sobre una manta;
// un hilo FINO de sangre le sale del oído derecho y le baja por el cuello (sin charcos ni heridas); un bombero de
// uniforme, de rodillas a su lado (al otro lado: no tapa el oído); la autobomba aparcada más allá, el cordón y curiosos.
//  1 · ALARMA: la víctima y el hilo de sangre; «⚠️ SANGRE» → «⚠️ SANGRE POR EL OÍDO»; «¿HAY QUE DETENERLA?»;
//      «💬 COMENTA SÍ O NO» y «RESPUESTA AL FINAL», cada palabra al oírla;
//  2 · una SILUETA del cuerpo (pictograma de frente) sobre la escena: se enciende la nariz («EPISTAXIS · NARIZ») y dos
//      dedos hacen la pinza: «COMPRIMIR EL TABIQUE CON PULGAR E ÍNDICE»;
//  3 · el aparato digestivo («HEMATEMESIS · VÓMITO CON SANGRE» → «PLS») y los pulmones con burbujas («HEMOPTISIS · PULMÓN
//      O BRONQUIOS, CON BURBUJAS» → «SEMISENTADO»);
//  4 · melenas, rectorragia, hematuria y metrorragia: cada una enciende su zona y deja su tarjeta (lo que pone la ficha);
//  5 · vuelta a la víctima: «OTORRAGIA · OÍDO»; «NO SE DETIENE ✓» (el «NO» del gancho); el bombero lo gira sobre el lado
//      que sangra (el oído hacia abajo): «TUMBADO HACIA EL LADO QUE SANGRA»;
//  6 · el móvil ENTERO: apuntes que no se acaban nunca; el temario Élite se descarga en la propia pantalla y se abre (el
//      PDF con la tabla de las 8); «✓ RESUMIDO ✓ ORGANIZADO ✓ ACTUALIZADO»; la placa ÉLITE BOMBEROS, 75 € y
//      «PDF · TODO DESDE EL MINUTO 1».
// Reglas de Javi: sin cortes; UNA cámara que no para (Hermite, camara.js); el móvil entero y no muy cerca; lo que cambia,
// cambia dentro de la pantalla. Cámara a ≥ 2,5 m de las personas. Nada atraviesa nada. Sin desenfoque, estelas ni brillos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeEV } from '../../bomberados_rociador/web/coche_ev.js';
import { keysCamara } from './camara.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const n3 = (x, y, z) => V(x, y, z).normalize();
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, UP = V(0, 1, 0);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.03, 4000);
scene.add(cam);                                   // el móvil y el velo van colgados de la cámara

// ------------------------------------------------------------------ el mundo (metros). La calle va a lo largo de X.
// Acera / explanada de hormigón z ∈ [0, 4,55], canaleta, vial de asfalto z ∈ [4,7, 17], todo a y = 0; las fachadas de
// las naves en z = 0 (mirando a +Z) y en z = 17 (mirando a −Z).
const MANTA = { x0: 1.0, x1: 2.12, z0: 1.0, z1: 3.32, h: 0.012 };
const VP = V(1.6, 0, 3.12);                        // la víctima: los pies (origen del grupo); la cabeza hacia la fachada (−Z)
const B1P = V(2.24, 0, 2.38), AB_POS = V(12.6, 0, 4.4);
let E, AB, PH, VELO, VIC, B1, MANCHA = null;
const CUR = [];

// ------------------------------------------------------------------ geometría
const add3 = (geo, m, padre = scene, x = 0, y = 0, z = 0, sombra = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
const cajaG = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
function malla(geos, m, uvm, sombra = true) { const g = mergeGeometries(geos); if (uvm) R.uvMundo(g, uvm); const o = new THREE.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; scene.add(o); return o; }
function plano(x0, x1, z0, z1, y, mat, uvm = 1) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  R.uvMundo(g, uvm); const p = new THREE.Mesh(g, mat); p.receiveShadow = true; scene.add(p); return p;
}
function texRayas(w, h, n, c1, c2, horiz = true) {
  const c = lienzo(w, h), x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2;
  for (let i = 0; i < n; i++) { if (horiz) x.fillRect(0, (i + 0.62) * h / n, w, h / n * 0.22); else x.fillRect((i + 0.62) * w / n, 0, w / n * 0.22, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

let M = {};
function materiales() {
  M = {
    hormigon: R.pbr('hormigon', { color: 0xd3cfc6 }),
    asfalto: R.pbr('asfalto'),
    zocalo: R.pbr('hormigon', { color: 0xa8a49c, rough: 0.9 }),
    pilastra: R.pbr('fachada2', { color: 0xdad7d0 }),
    chapas: [0xc4c9ce, 0xb0bcc8, 0xd2ccbd, 0x93a7b9, 0xdcdcd7].map(c => R.pbr('chapa', { sinColor: true, color: c, rough: 0.5, metal: 0.35, normal: 0.9 })),
    vidrio: new THREE.MeshPhysicalMaterial({ color: 0x1d252c, metalness: 0.55, roughness: 0.07 }),
    marco: new THREE.MeshStandardMaterial({ color: 0x5d6166, metalness: 0.5, roughness: 0.45 }),
    puerta: new THREE.MeshStandardMaterial({ color: 0x454a50, metalness: 0.4, roughness: 0.5 }),
    cierre: new THREE.MeshStandardMaterial({ color: 0xb7bbbf, metalness: 0.7, roughness: 0.45, map: texRayas(64, 256, 30, '#c9ccd0', '#8f9398') }),
    rejilla: new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.7, roughness: 0.5, map: texRayas(64, 16, 6, '#55585c', '#141516', false), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    pintura: new THREE.MeshStandardMaterial({ color: 0xe3b21c, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
}

// ------------------------------------------------------------------ la explanada y las naves (las de bomberados_ph)
function patio() {
  plano(-180, 180, 0, 4.55, 0, M.hormigon, 2.2);
  plano(-180, 180, 4.7, 17.0, 0, M.asfalto, 4);
  plano(-180, 180, 4.55, 4.7, 0.0005, M.rejilla, 0.16);
  const lin = [];
  for (let x = -40.4; x < 40; x += 6.3) if (Math.abs(x - 1.6) > 1.4) lin.push(cajaG(x - 0.06, x + 0.06, 0.001, 0.004, 0.25, 4.35));   // ninguna raya bajo la manta
  malla(lin, M.pintura, 0, false);
}
function naves() {
  const geo = { zoc: [], pil: [], cor: [], vid: [], cie: [], mar: [], pue: [], ch: M.chapas.map(() => []) };
  const pl = (x0, x1, y0, y1, z, s) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); if (s < 0) g.rotateY(Math.PI); return g.translate((x0 + x1) / 2, (y0 + y1) / 2, z); };
  const zr = (zf, s, a, b) => [Math.min(zf - s * a, zf - s * b), Math.max(zf - s * a, zf - s * b)];
  const lado = (zf, s, sem) => {
    let x = -190, i = 0;
    while (x < 190) {
      const w = 20 + Math.floor(rnd(sem + i * 3.1) * 4) * 3, h = 7.0 + Math.floor(rnd(sem + i * 5.7) * 4) * 0.7, x0 = x, x1 = x + w;
      let [a, b] = zr(zf, s, 0.4, 0); geo.zoc.push(cajaG(x0, x1, -0.2, 1.0, a, b));
      [a, b] = zr(zf, s, 0.5, 0.03); geo.ch[(i * 2 + sem) % M.chapas.length].push(cajaG(x0, x1, 1.0, h, a, b));
      [a, b] = zr(zf, s, 0.5, -0.07); geo.cor.push(cajaG(x0 - 0.05, x1 + 0.05, h, h + 0.45, a, b));
      [a, b] = zr(zf, s, 0.5, -0.1); geo.pil.push(cajaG(x1, x1 + 0.45, -0.2, h + 0.6, a, b));
      const xd = x0 + 2.5 + rnd(sem + i * 1.7) * (w - 10), hd = 4.6;
      geo.cie.push(pl(xd, xd + 5, 0, hd, zf + s * 0.012, s));
      [a, b] = zr(zf, s, 0.05, -0.06);
      geo.mar.push(cajaG(xd - 0.16, xd, 0, hd + 0.16, a, b), cajaG(xd + 5, xd + 5.16, 0, hd + 0.16, a, b), cajaG(xd - 0.16, xd + 5.16, hd, hd + 0.16, a, b));
      const xp = xd + 6.0; if (xp + 1.0 < x1 - 0.5) geo.pue.push(pl(xp, xp + 1.0, 0, 2.1, zf + s * 0.012, s));
      geo.vid.push(pl(x0 + 1.2, x1 - 1.2, h - 2.3, h - 1.3, zf - s * 0.025, s));
      x = x1 + 0.45; i++;
    }
  };
  lado(0, 1, 3); lado(17, -1, 11);
  geo.ch[2].push(cajaG(190, 190.6, -0.2, 9.5, -25, 42));
  for (const [k, m, u] of [['zoc', M.zocalo, 1.5], ['pil', M.pilastra, 1.5], ['cor', M.pilastra, 1.5], ['vid', M.vidrio, 0], ['cie', M.cierre, 4], ['mar', M.marco, 0], ['pue', M.puerta, 0]])
    if (geo[k].length) malla(geo[k], m, u);
  geo.ch.forEach((l, j) => { if (l.length) malla(l, M.chapas[j], 2.4); });
}
let CINTA = null;
function cintaTex() {
  if (CINTA) return CINTA;
  const c = lienzo(256, 16), x2 = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); }
  CINTA = new THREE.CanvasTexture(c); CINTA.colorSpace = THREE.SRGBColorSpace; CINTA.wrapS = THREE.RepeatWrapping; return CINTA;
}
function cordon(L) {
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 }), pie = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  for (const p of L) { add3(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste, scene, p.x, p.y + 0.5, p.z); add3(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 20), pie, scene, p.x, p.y + 0.02, p.z); }
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], len = a.distanceTo(b), t = cintaTex().clone(); t.repeat.set(len * 3, 1); t.needsUpdate = true;
    const mid = a.clone().lerp(b, 0.5).add(V(0, -0.05, 0)), curva = new THREE.QuadraticBezierCurve3(a.clone().add(V(0, 0.98, 0)), mid.add(V(0, 0.98, 0)), b.clone().add(V(0, 0.98, 0)));
    const N = 16, pos = [], uv = [], idx = [];
    for (let k = 0; k <= N; k++) { const p = curva.getPoint(k / N); pos.push(p.x, p.y + 0.035, p.z, p.x, p.y - 0.035, p.z); uv.push(k / N, 1, k / N, 0); if (k < N) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    add3(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }));
  }
}
function texCielo() {
  const c = lienzo(16, 512), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5e8fcb'); gr.addColorStop(0.3, '#8fb4dd'); gr.addColorStop(0.47, '#cfdbe6'); gr.addColorStop(0.5, '#dde3e7'); gr.addColorStop(1, '#9a9a96');
  x.fillStyle = gr; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ------------------------------------------------------------------ la manta (de lana, gris azulada, con el dobladillo)
function texManta() {
  const W = 512, H = 1024, c = lienzo(W, H), x = c.getContext('2d');
  x.fillStyle = '#5f6d7d'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 14000; i++) { const px = rnd(i * 1.13) * W, py = rnd(i * 2.71) * H; x.fillStyle = rnd(i * 3.3) > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; x.fillRect(px, py, 2 + rnd(i * 0.7) * 4, 1.4); }
  x.fillStyle = '#434e5b'; x.fillRect(0, 0, W, 16); x.fillRect(0, H - 16, W, 16); x.fillRect(0, 0, 16, H); x.fillRect(W - 16, 0, 16, H);
  x.fillStyle = '#8391a1'; x.fillRect(0, 64, W, 12); x.fillRect(0, H - 76, W, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function manta() {
  const w = MANTA.x1 - MANTA.x0, l = MANTA.z1 - MANTA.z0;
  const g = new RoundedBoxGeometry(w, MANTA.h, l, 2, 0.005).translate((MANTA.x0 + MANTA.x1) / 2, MANTA.h / 2, (MANTA.z0 + MANTA.z1) / 2);
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texManta(), roughness: 0.97 })); o.castShadow = false; o.receiveShadow = true; scene.add(o);
}

// ------------------------------------------------------------------ la víctima, el hilo de sangre y el bombero
const _p = V();
const vtx = (P, i, out = _p) => P.mesh.getVertexPosition(i, out).applyMatrix4(P.mesh.matrixWorld);
function bajo(P, filtro, paso = 3) {          // lo más bajo del cuerpo (espacio del mundo), con la piel deformada por los huesos
  P.G.updateMatrixWorld(true); let m = 1e9; const reg = P.C.reg;
  for (let i = 0; i < P.C.nv; i += paso) { if (filtro && !filtro(reg[i])) continue; const y = vtx(P, i).y; if (y < m) m = y; }
  return m;
}
const CAB0 = {}, GIRO = { yaw: 0.38, flex: 0, s: 1 }, HILO = { ear: -1, loc: [], oreja: V() };
const UA0 = n3(-0.1, -1, 0.05), LA0 = n3(-0.05, -1, 0.27), WR0 = n3(-0.02, -1, 0.25);     // el brazo derecho a lo largo del cuerpo (brazosAbajo)
const UA1 = n3(-0.24, 1, 0.1), LA1 = n3(-0.2, 1, 0.12), WR1 = n3(-0.18, 1, 0.16);         // … y estirado por encima de la cabeza (la cabeza descansa en él)
const nl = (a, b, k) => a.clone().lerp(b, k).normalize();
function poseVic(k, kb = k) {                 // k = 0 boca arriba (la cara algo vuelta a su izquierda) · 1 de lado, sobre el derecho; kb: el brazo
  const y = GIRO.yaw * (1 - k), f = GIRO.s * GIRO.flex * k;
  VIC.bone.neck01.quaternion.copy(CAB0.n); VIC.bone.head.quaternion.copy(CAB0.h);
  VIC.girar('neck01', 0, y * 0.4, f * 0.6); VIC.girar('head', 0, y * 0.6, f * 0.4);
  VIC.apuntar(['upperarm01.R', 'upperarm02.R'], nl(UA0, UA1, kb)); VIC.apuntar(['lowerarm01.R', 'lowerarm02.R'], nl(LA0, LA1, kb)); VIC.apuntar(['wrist.R'], nl(WR0, WR1, kb), 0);
  VIC.G.rotation.set(-Math.PI / 2, -Math.PI / 2 * k, 0);
  VIC.G.position.set(VP.x - 0.15 * k, 0, VP.z);
  VIC.G.updateMatrixWorld(true);
}
function hiloMundo() { const M4 = VIC.bone.head.matrixWorld; return HILO.loc.map(p => p.clone().applyMatrix4(M4)); }
function apoyaVic() {                         // lo más bajo (piel, ropa y el hilo) justo encima de la manta: nada la atraviesa
  let m = bajo(VIC); for (const p of hiloMundo()) m = Math.min(m, p.y - 0.003);
  VIC.G.position.y += MANTA.h + 0.002 - m; VIC.G.updateMatrixWorld(true);
}
const oreja = () => HILO.oreja.clone().applyMatrix4(VIC.bone.head.matrixWorld);
function buscaOreja() {                       // el vértice de la piel que más sale por la derecha a la altura del oído
  const P = VIC, reg = P.C.reg; P.G.updateMatrixWorld(true);
  const Hb = P.mesh.worldToLocal(P.mundo('head'));
  let best = -1, bx = 1e9;
  for (let i = 0; i < P.C.nv; i++) {
    if (reg[i] !== 0) continue; P.mesh.getVertexPosition(i, _p);
    if (_p.y < Hb.y + 0.015 || _p.y > Hb.y + 0.095 || _p.z > Hb.z + 0.045 || _p.z < Hb.z - 0.075) continue;
    if (_p.x < bx) { bx = _p.x; best = i; }
  }
  return best;
}
const SANGRE = () => new THREE.MeshPhysicalMaterial({ color: 0x6a0709, emissive: 0x1a0203, roughness: 0.2, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.08 });
function hiloSangre() {                       // del oído hacia abajo, pegado a la piel (a 2,6 mm), hasta la manta
  const P = VIC, reg = P.C.reg; P.G.updateMatrixWorld(true);
  const Hw = P.mundo('head'), S = [];
  for (let i = 0; i < P.C.nv; i++) { const r = reg[i]; if (r > 3) continue; vtx(P, i); if (_p.distanceTo(Hw) < 0.34) S.push(_p.clone()); }
  const E0 = vtx(P, HILO.ear, V()), N = 26, pts = [];
  let x = E0.x;
  for (let k = 0; k <= N; k++) {
    const u = k / N, y = mx(E0.y - 0.006, MANTA.h + 0.004, u), z = E0.z + 0.004 + 0.06 * Math.sin(u * Math.PI / 2);
    let m = 1e9; for (const q of S) if (Math.abs(q.y - y) < 0.009 && Math.abs(q.z - z) < 0.011 && q.x < m) m = q.x;
    if (m < 1e8) x = m;
    pts.push(V(x - 0.0026, y, z));
  }
  for (let r = 0; r < 2; r++) for (let i = 1; i < pts.length - 1; i++) pts[i].x = Math.min(pts[i].x, (pts[i - 1].x + pts[i].x + pts[i + 1].x) / 3);
  const tubo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0027, 8, false);
  const gota = new THREE.SphereGeometry(0.0062, 14, 10).scale(0.7, 1, 1.15).translate(pts[0].x + 0.002, pts[0].y + 0.004, pts[0].z - 0.002);
  const hb = P.bone.head; hb.updateMatrixWorld(true); const inv = hb.matrixWorld.clone().invert();
  const geo = mergeGeometries([tubo.toNonIndexed(), gota.toNonIndexed()]); geo.applyMatrix4(inv);
  const m = new THREE.Mesh(geo, SANGRE()); m.castShadow = false; m.receiveShadow = true; hb.add(m);
  HILO.loc = pts.filter((_, i) => i % 2 === 0).map(p => p.clone().applyMatrix4(inv));
  HILO.oreja = E0.clone().applyMatrix4(inv);
  // donde llega a la manta, una mancha pequeña (la lana lo empapa): sin charco
  const L = pts[pts.length - 1], sh = new THREE.Shape();
  for (let j = 0; j <= 28; j++) { const a = j / 28 * TAU, r = 1 + 0.16 * Math.sin(3 * a + 1) + 0.09 * Math.sin(5 * a + 2), X = Math.cos(a) * 0.013 * r, Y = Math.sin(a) * 0.022 * r; j ? sh.lineTo(X, Y) : sh.moveTo(X, Y); }
  MANCHA = add3(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3d0406, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), scene, L.x - 0.004, MANTA.h + 0.0006, L.z + 0.004, false);
}
function arrodillar(P) {                      // 'rodilla' con la otra rodilla también en el suelo (de rodillas)
  const a = -0.05, k = 1.6;
  P.apuntar(['upperleg01.L', 'upperleg02.L'], n3(0.06, -Math.cos(a), Math.sin(a)));
  P.apuntar(['lowerleg01.L', 'lowerleg02.L'], n3(0.03, -Math.cos(a - k), Math.sin(a - k)));
  P.apuntar(['foot.L'], n3(0.06, -Math.sin(a - k) * 0.3 - 0.2, 1));
  P.apoyar(0);
}
let B1SP = null;                              // la inclinación de su espalda tal como sale de posar()
function manosB1(k = 0) {                     // sus manos en el brazo y la cadera izquierdos de la víctima (el lado de arriba)
  if (!B1SP) B1SP = B1.bone.spine05.quaternion.clone();
  B1.bone.spine05.quaternion.copy(B1SP);      // mientras sube el hombro de la víctima se echa algo atrás (el casco no la roza)
  B1.girar('spine05', -(0.24 * sm(0, 0.45, k) - 0.12 * sm(0.75, 1, k)), 0, 0);
  VIC.G.updateMatrixWorld(true);
  const H = VIC.mundo('upperarm01.L').lerp(VIC.mundo('lowerarm01.L'), 0.4).add(V(mx(0.08, 0.03, k), mx(0.12, 0.11, k), 0));
  const C = VIC.mundo('upperleg01.L').add(V(mx(0.11, 0.04, k), mx(0.125, 0.145, k), 0));
  B1.G.updateMatrixWorld(true);
  B1.ik('R', B1.mesh.worldToLocal(H)); B1.puño('R', 0.3);
  B1.ik('L', B1.mesh.worldToLocal(C)); B1.puño('L', 0.3);
}
let kGiro = -1;
function tumbar(t) {                          // primero el brazo derecho arriba (deslizando por la manta) y luego el giro
  const kb = e3(pr(t, TL.brazo, 0.55)), k = e3(pr(t, TL.gira, TL.giraD));
  if (Math.abs(k + 3 * kb - kGiro) < 1e-6) return; kGiro = k + 3 * kb;
  poseVic(k, kb); apoyaVic(); manosB1(k);
}
function orejaDePiel() {                      // el pelo corto del kit tapa la oreja: sus triángulos pasan a la piel (un corte que la deja al aire)
  const P = VIC, geo = P.mesh.geometry, mats = P.mesh.material;
  if (!Array.isArray(mats) || !geo.groups.length) return;
  if (!geo.index) { const n = geo.attributes.position.count, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; geo.setIndex(new THREE.BufferAttribute(a, 1)); }
  const idx = geo.index.array, cache = new Map(), pos = v => { if (!cache.has(v)) cache.set(v, P.mesh.getVertexPosition(v, V())); return cache.get(v); };
  const matDe = v => { for (const gr of geo.groups) for (let i = gr.start; i < gr.start + gr.count; i++) if (idx[i] === v) return gr.materialIndex; return -1; };
  let nariz = -1, nz = -1e9; for (let i = 0; i < P.C.nv; i++) if (P.C.reg[i] === 0) { const z = pos(i).z; if (z > nz) { nz = z; nariz = i; } }
  const pelo = matDe(HILO.ear), piel = matDe(nariz); if (pelo < 0 || piel < 0 || pelo === piel) return;
  const E = pos(HILO.ear).clone().add(V(0.008, -0.008, 0)), cerca = v => { const q = pos(v); return q.distanceTo(E) < 0.036 && q.x < E.x + 0.022; };
  const out = [], mov = [], grupos = [];
  for (const gr of geo.groups) {
    const s0 = out.length;
    for (let i = gr.start; i < gr.start + gr.count; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      if (gr.materialIndex === pelo && cerca(a) && cerca(b) && cerca(c)) mov.push(a, b, c); else out.push(a, b, c); }
    grupos.push([s0, out.length - s0, gr.materialIndex]);
  }
  grupos.push([out.length, mov.length, piel]); for (const v of mov) out.push(v);
  geo.setIndex(out); geo.clearGroups(); grupos.forEach(([a, b, m]) => geo.addGroup(a, b, m));
  console.log('oreja: triángulos a la piel', mov.length / 3);
}
async function personas() {
  await R.cargarCuerpos();
  // la víctima: ropa de calle (jersey, vaqueros); de pie con los brazos a lo largo del cuerpo y el grupo tumbado boca arriba
  VIC = R.curioso({ seed: 41, cuerpo: 'hombre', arriba: 0x6f7f92, abajo: 0x2b3546, abrigo: false, manga: 'larga', zapatos: 0x2a2623 });
  VIC.posar('depie'); scene.add(VIC.G);
  CAB0.n = VIC.bone.neck01.quaternion.clone(); CAB0.h = VIC.bone.head.quaternion.clone();
  HILO.ear = buscaOreja();
  orejaDePiel();
  // la cara algo vuelta hacia su izquierda (el oído derecho mira a la cámara): el signo que sube el oído
  const Y0 = GIRO.yaw, alto = s => { GIRO.yaw = s * Y0; poseVic(0); return vtx(VIC, HILO.ear).y; };
  GIRO.yaw = (alto(1) > alto(-1) ? 1 : -1) * Y0;
  poseVic(0); apoyaVic();
  hiloSangre();
  apoyaVic();
  // el bombero: de uniforme, de rodillas al otro lado (no tapa el oído), inclinado sobre él
  B1 = R.bombero({ traje: 'marino', guantes: 0x232427, cuerpo: 'hombre', casco: 0xa3221c, visera: false });
  B1.G.position.copy(B1P); scene.add(B1.G); mirar(B1, 1.6, 1.9);
  B1.posar('rodilla', { inclina: 1.2, cabeza: [0, 0.15], manos: V(0, 0.35, 0.45) });
  arrodillar(B1);
  manosB1();
  // curiosos (trabajadores de las naves; tres con chaqueta de alta visibilidad) detrás del cordón
  cordon([V(19.0, 0, 0.35), V(19.0, 0, 3.4), V(19.0, 0, 6.6), V(19.0, 0, 9.8), V(19.0, 0, 13.0), V(19.0, 0, 16.6)]);
  [[20.6, 2.2, 'movil', 1], [21.4, 4.1, 'brazos_cruzados', 1], [20.8, 7.4, 'manos_boca', 0], [22.4, 9.0, 'movil', 1], [21.6, 11.6, 'manos_bolsillos', 0]].forEach(([x, z, po, av], i) => {
    const cu = R.curioso({ seed: 23 + i * 11, arriba: av ? 0xcfdc2c : undefined, abrigo: av ? true : undefined }); cu.G.position.set(x, 0, z); scene.add(cu.G); mirar(cu, 1.6, 2.2); cu.posar(po, { cabeza: [0, 0.1] }); CUR.push(cu);
  });
}

// ------------------------------------------------------------------ el móvil (el de bomberados_ph, sin bloom)
const SCR_W = 600, SCR_H = 1304, PH_H = 2.13, PH_S = 0.07;
function makePhone() {
  const G = new THREE.Group(); G.scale.setScalar(PH_S);
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.13, 0.085, 6, 0.11), new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.85, roughness: 0.28 })));
  G.add(new THREE.Mesh(new RoundedBoxGeometry(1.012, 2.142, 0.06, 6, 0.112), new THREE.MeshStandardMaterial({ color: 0x5b5f66, metalness: 1, roughness: 0.22 })));
  const c = lienzo(SCR_W, SCR_H), x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const s = new THREE.Shape(), w = 0.93, h = 2.02, r = 0.08;
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ShapeGeometry(s, 6), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const scr = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); scr.position.z = 0.0435; G.add(scr);
  const gc = lienzo(64, 128), gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 64, 128);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#000'); gr.addColorStop(1, '#000'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 128);
  const glare = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: new THREE.CanvasTexture(gc) }));
  glare.position.z = 0.0445; glare.renderOrder = 60; G.add(glare);
  G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } });
  return { group: G, tex, x };
}

// ------------------------------------------------------------------ build
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', sombraTam: 46, sombraRes: 4096 });
  const quiero = Math.atan2(-0.62, 0.78), az0 = Math.atan2(E.dir.x, E.dir.z), rot = quiero - az0;    // el sol detrás de la cámara, a la derecha
  E.dir.applyAxisAngle(UP, rot); scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot; E.seguir(V(8, 0, 4));
  scene.fog = new THREE.FogExp2(0xc9d1d8, 0.0042);
  scene.background = texCielo();
  materiales();
  patio();
  naves();
  manta();
  for (const [x, z, r] of [[-45, 0.45, Math.PI], [15, 0.45, Math.PI], [45, 0.45, Math.PI], [75, 0.45, Math.PI], [-30, 16.55, 0], [0, 16.55, 0], [30, 16.55, 0], [60, 16.55, 0], [90, 16.55, 0]]) {
    try { const l = await R.objeto('street_lamp_01'); l.position.set(x, 0, z); l.rotation.y = r; scene.add(l); } catch (e) { }
  }
  for (const [n, x, z, r] of [['power_box_01', -4.0, 16.55, Math.PI], ['utility_box_01', 27.0, 0.45, 0]]) {
    try { const o = await R.objeto(n); o.position.set(x, 0, z); o.rotation.y = r; scene.add(o); } catch (e) { }
  }
  try {
    const c1 = makeEV(R, { color: 0x3b4450, hoodAngle: 0, damage: false, shards: false, hazards: false }); c1.G.position.set(-6.0, 0, 13.2); scene.add(c1.G);
    const c2 = makeEV(R, { color: 0xd8dadd, hoodAngle: 0, damage: false, shards: false, hazards: false }); c2.G.position.set(31.0, 0, 6.3); c2.G.rotation.y = Math.PI; scene.add(c2.G);
  } catch (e) { console.log('coches', e); }
  AB = R.autobomba({ luces: true }); AB.position.copy(AB_POS); AB.rotation.y = Math.PI; scene.add(AB);
  await personas();
  PH = makePhone(); PH.group.visible = false; cam.add(PH.group);
  VELO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  VELO.renderOrder = 50; VELO.position.z = -0.9; VELO.visible = false; VELO.frustumCulled = false; cam.add(VELO);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {}, KEYS = [], HELP = {};
function setupTimes() {
  T = { ...CUE, end: END };
  TL.brazo = T.tumbalo - 0.05;                                  // el brazo derecho, por encima de la cabeza
  TL.gira = T.tumbalo + 0.35; TL.giraD = 0.95;                 // el giro sobre el lado que sangra
  TL.ph0 = T.apuntes - 0.3;                                     // el móvil sube
  TL.dl = T.temario - 0.05;                                     // la hoja de descarga sube dentro de la pantalla
  TL.dl1 = T.elite + 0.45;                                      // descargado
  TL.pdf = TL.dl1 + 0.2;                                        // se abre el PDF (una ventana nueva, dentro del móvil)
  TL.placa = T.precio - 0.45;                                   // la placa ÉLITE BOMBEROS
  HELP = { V, T, TL };
  KEYS = keysCamara(T, V);
  kGiro = -1;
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

// ------------------------------------------------------------------ el móvil: entra desde abajo y queda ENTERO (58 % del alto); con la placa, más pequeño y abajo
function colocarMovil(t) {
  const vis = t > TL.ph0 - 0.25;
  PH.group.visible = vis; if (!vis) return;
  const kin = e3(pr(t, TL.ph0, 0.75)), kfin = e3(pr(t, TL.placa, 0.6));
  const tf = Math.tan(cam.fov * Math.PI / 360), frac = mx(0.58, 0.34, kfin), ys = mx(1010, 1352, kfin);
  const hPh = PH_H * PH_S, d = hPh / (frac * 2 * tf), fh = 2 * d * tf;
  const yT = (960 - ys) / 1920 * fh;
  PH.group.position.set(0, mx(-(fh / 2 + hPh * 0.62), yT, kin), -d);
  const dr = Math.sin(t * 0.9) * 0.022 * (1 - kfin);
  PH.group.rotation.set(mx(-0.4, 0.035, kin) + dr * 0.5, mx(0.5, -0.075, kin) * (1 - 0.8 * kfin) + dr, mx(0.1, 0, kin));
}
const silA = t => sm(T.nariz - 0.42, T.nariz - 0.12, t) * (1 - sm(T.oido5 - 0.25, T.oido5 + 0.05, t));
function colocarVelo(t) {
  const op = Math.max(0.42 * silA(t), t > TL.ph0 - 0.25 ? 0.64 * e2(pr(t, TL.ph0 - 0.25, 0.8)) : 0);
  VELO.visible = op > 0.004; if (!VELO.visible) return;
  const tf = Math.tan(cam.fov * Math.PI / 360), hv = 2 * 0.9 * tf * 1.15; VELO.scale.set(hv * W2 / H2 * 1.15, hv, 1); VELO.material.opacity = op;
}

// ------------------------------------------------------------------ la pantalla del móvil: los apuntes, la descarga y el PDF del temario
const T2 = (x, s, X, Y, px, col, al = 'center', fam = 'Bebas', w = 400) => { x.font = `${w} ${px}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); };
const rrx = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function envolver(x, s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (x.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }
function cabecera(x, titulo, dcha) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 56, SCR_W, 84);
  T2(x, titulo, 36, 112, 50, '#fff', 'left');
  if (dcha) T2(x, dcha, SCR_W - 34, 108, 26, 'rgba(255,255,255,0.75)', 'right', 'Inter', 700);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 138, SCR_W, 2);
}
function estado(x) {
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SCR_W, 56);
  T2(x, '9:41', 44, 36, 24, '#fff', 'left', 'Inter', 700);
  x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(SCR_W - 120 + i * 10, 33 - i * 4, 7, 7 + i * 4);
  rrx(x, SCR_W - 72, 18, 40, 20, 5); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillRect(SCR_W - 69, 21, 29, 14);
}
// 1 · los apuntes: páginas y páginas que no se acaban (el scroll se acelera; la barra, cada vez más pequeña)
const PAG_H = 760, PAG_G = 26;
function paginaApuntes(x, n, y) {
  const W = SCR_W - 64;
  x.save(); x.translate(24, y);
  rrx(x, 0, 0, W, PAG_H, 14); x.fillStyle = '#f2efe6'; x.fill();
  T2(x, `TEMA ${n}`, 28, 62, 42, '#2b2e33', 'left');
  x.fillStyle = '#c8433b'; x.fillRect(28, 76, 110 + rnd(n) * 80, 4);
  for (let i = 0; i < 15; i++) {
    const yy = 116 + i * 42, w2 = (W - 56) * (0.45 + 0.5 * rnd(n * 13.1 + i * 2.7));
    if (rnd(n * 3.3 + i * 1.9) > 0.8) { x.fillStyle = 'rgba(255,214,61,0.7)'; x.fillRect(24, yy - 9, w2 * 0.6 + 10, 26); }
    x.fillStyle = 'rgba(60,64,72,0.55)'; x.fillRect(28, yy, w2, 8);
  }
  if (rnd(n * 7.7) > 0.4) { x.save(); x.translate(W - 160, 380 + rnd(n * 5.1) * 230); x.rotate(0.07 - rnd(n * 2.2) * 0.14); x.fillStyle = '#ffd84a'; x.fillRect(0, 0, 128, 116); x.fillStyle = 'rgba(80,70,20,0.45)'; for (let k = 0; k < 4; k++) x.fillRect(14, 22 + k * 22, 78 + rnd(n + k) * 24, 6); x.restore(); }
  x.restore();
}
function pantallaApuntes(x, t) {
  const d = Math.max(0, t - TL.ph0), sc = 430 * d + 300 * d * d, paso = PAG_H + PAG_G, n0 = Math.floor(sc / paso);
  x.fillStyle = '#16181c'; x.fillRect(0, 0, SCR_W, SCR_H);
  for (let n = n0; n < n0 + 3; n++) { const y = 156 + n * paso - sc; if (y > SCR_H) break; paginaApuntes(x, n + 1, y); }
  const tot = 8 + 5 * d * d + 6 * d, th = cl(1140 / tot, 16, 240);
  rrx(x, SCR_W - 16, 150, 8, 1140, 4); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fill();
  rrx(x, SCR_W - 16, 150 + (1140 - th) * cl((n0 + 1) / tot), 8, th, 4); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fill();
  const kc = pr(t, T.nunca - 0.1, 0.3);
  if (kc > 0) { x.save(); x.globalAlpha = kc; rrx(x, 110, SCR_H - 126, 380, 76, 38); x.fillStyle = 'rgba(13,14,17,0.94)'; x.fill();
    x.lineWidth = 6; x.lineCap = 'round'; x.strokeStyle = '#FF9A4A'; x.beginPath(); x.arc(160, SCR_H - 88, 18, t * 9, t * 9 + 4.2); x.stroke();
    T2(x, 'CARGANDO MÁS…', 196, SCR_H - 74, 38, '#fff', 'left'); x.restore(); }
  cabecera(x, 'MIS APUNTES', `PÁG. ${n0 + 1} / ${Math.floor(tot * 3.4) + 12}`);
}
// 2 · la hoja de descarga, dentro de la misma pantalla
function hojaDescarga(x, t) {
  const k = e3(pr(t, TL.dl, 0.4)); if (k <= 0) return;
  x.fillStyle = `rgba(0,0,0,${0.55 * k})`; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  x.save(); x.translate(0, mx(SCR_H, 690, k));
  rrx(x, 0, 0, SCR_W, SCR_H - 650, 34); x.fillStyle = '#1f2228'; x.fill();
  rrx(x, SCR_W / 2 - 40, 14, 80, 8, 4); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fill();
  T2(x, 'DESCARGA', 40, 78, 34, 'rgba(255,255,255,0.6)', 'left');
  rrx(x, 40, 110, 122, 152, 16); x.fillStyle = '#E5483B'; x.fill(); T2(x, 'PDF', 101, 206, 52, '#fff');
  T2(x, 'TEMARIO ÉLITE', 186, 164, 58, '#fff', 'left'); T2(x, 'BOMBEROS · PDF', 186, 216, 38, 'rgba(255,255,255,0.65)', 'left');
  const p = e2(pr(t, T.temario, TL.dl1 - T.temario)), ok = t >= TL.dl1;
  rrx(x, 40, 296, SCR_W - 80, 24, 12); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fill();
  rrx(x, 40, 296, Math.max(24, (SCR_W - 80) * p), 24, 12); x.fillStyle = ok ? '#34D399' : '#FF7A1A'; x.fill();
  T2(x, ok ? 'DESCARGADO ✓' : `DESCARGANDO… ${Math.round(p * 100)} %`, 40, 370, 34, ok ? '#34D399' : '#fff', 'left', 'Inter', 700);
  rrx(x, 40, 410, SCR_W - 80, 96, 26); x.fillStyle = ok ? '#FF7A1A' : 'rgba(255,255,255,0.1)'; x.fill(); T2(x, 'ABRIR', SCR_W / 2, 477, 54, ok ? '#160F05' : 'rgba(255,255,255,0.4)');
  const kt = pr(t, TL.pdf - 0.22, 0.4);
  if (kt > 0 && kt < 1) { x.beginPath(); x.arc(SCR_W * 0.62, 458, 20 + 60 * kt, 0, TAU); x.fillStyle = `rgba(255,255,255,${0.45 * (1 - kt)})`; x.fill(); }
  x.restore();
}
// 3 · el PDF del temario: la tabla de las 8 (solo lo que pone la ficha de Adrián)
const TABLA = [
  ['EPISTAXIS', 'NARIZ', 'COMPRIMIR EL TABIQUE CON PULGAR E ÍNDICE'],
  ['HEMATEMESIS', 'VÓMITO CON SANGRE (APARATO DIGESTIVO)', 'PLS'],
  ['HEMOPTISIS', 'PULMÓN O BRONQUIOS, CON BURBUJAS DE AIRE', 'SEMISENTADO'],
  ['MELENAS', 'ANO, PARTE ALTA DIGESTIVA (MAL OLOR)', 'SEMISENTADO'],
  ['RECTORRAGIA', 'ANO, PARTE BAJA DIGESTIVA', '—'],
  ['HEMATURIA', 'SANGRE EN LA ORINA (VEJIGA)', '—'],
  ['METRORRAGIA', 'FUERA DEL PERIODO MENSTRUAL', '—'],
  ['OTORRAGIA', 'OÍDO', 'NO DETENER: TUMBADO HACIA EL LADO QUE SANGRA'],
];
function pantallaPDF(x, ox) {
  x.save(); x.translate(ox, 0);
  x.fillStyle = '#2a2d33'; x.fillRect(0, 56, SCR_W, SCR_H - 56);
  const X0 = 16, Y0 = 154, W = SCR_W - 32, H = SCR_H - 170;
  x.fillStyle = '#ffffff'; x.fillRect(X0, Y0, W, H);
  T2(x, 'ÉLITE BOMBEROS · TEMARIO', X0 + 24, Y0 + 44, 28, '#8a8f96', 'left');
  T2(x, 'HEMORRAGIAS', X0 + 24, Y0 + 110, 66, '#121417', 'left');
  x.fillStyle = '#E5483B'; x.fillRect(X0 + 24, Y0 + 124, 156, 6);
  const C = [X0 + 14, X0 + 176, X0 + 384], CW = [156, 200, W - 384 - 10], top = Y0 + 150;
  x.fillStyle = '#2b2f36'; x.fillRect(X0 + 6, top, W - 12, 46);
  ['TIPO', 'DE DÓNDE', 'QUÉ HACER'].forEach((s, i) => T2(x, s, C[i], top + 34, 30, '#fff', 'left'));
  const RH = 110;
  TABLA.forEach((f, j) => {
    const y = top + 50 + j * RH;
    x.fillStyle = j === 7 ? '#fff0a3' : j % 2 ? '#f3f4f6' : '#ffffff'; x.fillRect(X0 + 6, y, W - 12, RH);
    x.fillStyle = '#d9dce1'; x.fillRect(X0 + 6, y + RH - 2, W - 12, 2);
    T2(x, f[0], C[0], y + RH / 2 + 12, 34, '#121417', 'left');
    for (const [i, col] of [[1, '#3c4148'], [2, '#0b7a43']]) {
      x.font = '400 27px Bebas'; const L = envolver(x, f[i], CW[i]).slice(0, 3);
      L.forEach((l, q) => T2(x, l, C[i], y + RH / 2 + 10 + (q - (L.length - 1) / 2) * 29, 27, col, 'left'));
    }
  });
  cabecera(x, 'TEMARIO ÉLITE', 'PDF');
  x.restore();
}
function pintarPantalla(t) {
  const x = PH.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const kp = e3(pr(t, TL.pdf, 0.45));
  if (kp < 1) { pantallaApuntes(x, t); hojaDescarga(x, t); }
  if (kp > 0) { if (kp < 1) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(SCR_W * (1 - kp) - 18, 56, 18, SCR_H); } pantallaPDF(x, SCR_W * (1 - kp)); }
  estado(x);
  PH.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ fotograma
const _m = new THREE.Matrix4();
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  tumbar(t);
  colocarMovil(t);
  colocarVelo(t);
  if (PH.group.visible) pintarPantalla(t);
  cam.updateMatrixWorld(true);
}
function render3D(t) { update(t); renderer.render(scene, cam); }

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
const pop = (t, t0, d = 0.35) => bk(pr(t, t0, d));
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
}
function apoyo(lineas, a, y, px = 50, col = '#FFFFFF') {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); g.font = `400 ${px}px Bebas`;
  const w = Math.max(...lineas.map(s => g.measureText(s).width)) + 64, lh = px * 1.1, h = lineas.length * lh + px * 0.42;
  const s = 0.9 + 0.1 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.8)'; g.fill();
  lineas.forEach((l, i) => txt(l, 0, -h / 2 + px * 0.21 + lh * (i + 0.5) + px * 0.36, px, col, 400, 'center', 'Bebas'));
  g.restore();
}
// un bloque de renglones donde cada palabra aparece al oírla (la caja y el sitio de cada palabra no se mueven)
// renglones: [{ px, col, w: [[palabra, t0], …], key: [palabras en kcol, subrayadas] }]
function bloque(t, a, renglones, o = {}) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  const L = renglones.map(rg => { g.font = `400 ${rg.px}px Bebas`; const sp = g.measureText(' ').width, ws = rg.w.map(([p]) => g.measureText(p).width); return { ...rg, sp, ws, W: ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1) }; });
  const Wm = Math.max(...L.map(l => l.W)), esc = Wm > 940 ? 940 / Wm : 1;
  const lh = L.map(l => l.px * 1.12 * esc), h = lh.reduce((p, q) => p + q, 0) + 30 * esc, w = Wm * esc + 76;
  const y = o.top !== undefined ? o.top + h / 2 : o.y;
  const t0 = Math.min(...renglones.flatMap(rg => rg.w.map(q => q[1])));
  const s = 0.9 + 0.1 * bk(pr(t, t0, 0.35)); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  if (o.borde) { g.lineWidth = 5; g.strokeStyle = o.borde; g.stroke(); }
  let yy = -h / 2 + 15 * esc;
  L.forEach((l, j) => {
    const px = l.px * esc, base = yy + px * 0.92; let x = -l.W * esc / 2;
    l.w.forEach(([p, tp], i) => {
      const k = pr(t, tp, 0.16), ww = l.ws[i] * esc;
      if (k > 0) { g.save(); g.globalAlpha *= k; const kk = l.key && l.key.includes(p), col = kk ? l.kcol : l.col;
        txt(p, x, base + (1 - e2(k)) * 12, px, col, 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, base + px * 0.14, ww, 8); } g.restore(); }
      x += ww + l.sp * esc;
    });
    yy += lh[j];
  });
  g.restore();
}
function check(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-16, 1); g.lineTo(-5, 13); g.lineTo(17, -13); g.stroke(); g.restore(); }
function rotulo(a, world, dx, dy, w, h, dibuja, ymax = 1300) {
  if (a <= 0.01 || !world) return null;
  let p = world.isVector3 ? proj(world) : world; if (!p.ok) return null;
  const bx = cl(p.x + dx, w / 2 + 26, W2 - w / 2 - 26), by = cl(p.y + dy, 480 + h / 2, ymax - h / 2);
  g.save(); g.globalAlpha = cl(a);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
  if (p.y < 470 && by > p.y) { const s = (470 - p.y) / (by - p.y); p = { x: p.x + (bx - p.x) * s, y: 470 }; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); }
  else { g.beginPath(); g.arc(p.x, p.y, 22, 0, 7); g.stroke(); }
  const ang = Math.atan2(by - p.y, bx - p.x);
  if (Math.hypot(by - p.y, bx - p.x) > 60) { g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 24, p.y + Math.sin(ang) * 24); g.lineTo(bx, by); g.stroke(); }
  g.translate(bx, by); dibuja(); g.restore(); return { x: bx, y: by };
}
function etiqueta(texto, col, px = 60) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(texto).width, w = tw + 70, h = px * 1.42;
  rr(-w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 5; g.strokeStyle = col; g.stroke(); txt(texto, 0, px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); return w; }
function pastilla(x, y, texto, col, colT = '#0A0C10', px = 50) { g.font = `400 ${px}px Bebas`; const w = g.measureText(texto).width + 56, h = px * 1.3; rr(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = col; g.fill(); txt(texto, x, y + px * 0.36, px, colT, 400, 'center', 'Bebas'); }
function envolverG(s, maxW) { const L = []; let cur = ''; for (const w of s.split(' ')) { const p = cur ? cur + ' ' + w : w; if (g.measureText(p).width > maxW && cur) { L.push(cur); cur = w; } else cur = p; } if (cur) L.push(cur); return L; }

// 1 y 5 · el oído
function rotuloOido(t) {
  let s, a, sp, col;
  if (t < T.nariz) { a = win(t, T.sangre1 - 0.1, T.nariz - 0.38); const o = t > T.oido1 - 0.08; s = o ? '⚠️ SANGRE POR EL OÍDO' : '⚠️ SANGRE'; sp = o ? pop(t, T.oido1 - 0.08, 0.4) : pop(t, T.sangre1 - 0.1, 0.4); col = RED2; }
  else { a = win(t, T.oido5 - 0.08, T.tumbalo - 0.02); const o = t > T.otorragia - 0.08; s = o ? 'OTORRAGIA · OÍDO' : 'OÍDO'; sp = o ? pop(t, T.otorragia - 0.08, 0.4) : pop(t, T.oido5 - 0.08, 0.4); col = GOLD2; }
  if (a <= 0.01) return;
  g.font = '400 60px Bebas'; const w = g.measureText(s).width + 70;
  rotulo(a, oreja(), 0, -300, w, 86, () => { g.scale(sp, sp); etiqueta(s, col, 60); }, 1300);
}

// 2 a 4 · la SILUETA (pictograma de frente) y sus zonas
const SIL = { cx: 540, top: 506, s: 6.85 }, CARD = { x: 316, y: 484, w: 448, h: 744 };
const SX = u => SIL.cx + u * SIL.s, SY = v => SIL.top + v * SIL.s;
function silCuerpo() {
  const s = SIL.s, X = SX, Y = SY;
  g.fillStyle = '#C9D1DA'; g.strokeStyle = '#C9D1DA'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.ellipse(X(0), Y(7.2), 5.6 * s, 6.9 * s, 0, 0, TAU); g.fill();
  for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(X(sg * 5.6), Y(8.0), 1.1 * s, 2.0 * s, 0, 0, TAU); g.fill(); }
  rr(X(-2.7), Y(12.4), 5.4 * s, 6.4 * s, 1.5 * s); g.fill();
  g.beginPath();
  g.moveTo(X(-9), Y(17.2)); g.quadraticCurveTo(X(-13.6), Y(17.6), X(-13.9), Y(22)); g.quadraticCurveTo(X(-12.6), Y(31), X(-11), Y(38));
  g.quadraticCurveTo(X(-10.2), Y(43), X(-11.4), Y(49)); g.quadraticCurveTo(X(-11.8), Y(54), X(-9.6), Y(57)); g.lineTo(X(0), Y(58.6)); g.lineTo(X(9.6), Y(57));
  g.quadraticCurveTo(X(11.8), Y(54), X(11.4), Y(49)); g.quadraticCurveTo(X(10.2), Y(43), X(11), Y(38)); g.quadraticCurveTo(X(12.6), Y(31), X(13.9), Y(22));
  g.quadraticCurveTo(X(13.6), Y(17.6), X(9), Y(17.2)); g.closePath(); g.fill();
  for (const sg of [-1, 1]) {
    g.lineWidth = 4.8 * s; g.beginPath(); g.moveTo(X(sg * 12.4), Y(21)); g.lineTo(X(sg * 15.2), Y(35.5)); g.lineTo(X(sg * 16.6), Y(49)); g.stroke();
    g.beginPath(); g.ellipse(X(sg * 17.1), Y(52.4), 2.3 * s, 3.0 * s, 0, 0, TAU); g.fill();
    g.lineWidth = 8.6 * s; g.beginPath(); g.moveTo(X(sg * 5.6), Y(53)); g.lineTo(X(sg * 6.1), Y(75)); g.stroke();
    g.lineWidth = 6.2 * s; g.beginPath(); g.moveTo(X(sg * 6.1), Y(75)); g.lineTo(X(sg * 5.9), Y(93.5)); g.stroke();
    g.beginPath(); g.ellipse(X(sg * 7.0), Y(96.6), 3.5 * s, 1.9 * s, 0, 0, TAU); g.fill();
  }
}
function aro(u, v, r, t) { g.save(); g.lineWidth = 5; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.arc(SX(u), SY(v), r * SIL.s * (1 + 0.05 * Math.sin(t * 7)), 0, TAU); g.stroke(); g.restore(); }
function estomago() { const s = SIL.s; g.beginPath(); g.ellipse(SX(3.7), SY(32.6), 4.5 * s, 3.0 * s, -0.4, 0, TAU); g.fill(); }
function ano(t) { g.beginPath(); g.arc(SX(0), SY(57.4), 1.0 * SIL.s, 0, TAU); g.fill(); aro(0, 57.4, 2.4, t); }
function zona(nombre, k, t) {
  if (k <= 0.01) return;
  const s = SIL.s, X = SX, Y = SY;
  g.save(); g.globalAlpha *= k * (0.84 + 0.16 * Math.sin(t * 7));
  g.fillStyle = RED2; g.strokeStyle = RED2; g.lineCap = 'round'; g.lineJoin = 'round';
  switch (nombre) {
    case 'nariz': g.beginPath(); g.moveTo(X(0), Y(5.4)); g.lineTo(X(2.0), Y(10.3)); g.quadraticCurveTo(X(0), Y(11.3), X(-2.0), Y(10.3)); g.closePath(); g.fill(); aro(0, 8.4, 4.4, t); break;
    case 'digestivo': g.lineWidth = 1.7 * s; g.beginPath(); g.moveTo(X(0), Y(11.6)); g.quadraticCurveTo(X(0.2), Y(22), X(1.2), Y(30.4)); g.stroke(); estomago();
      g.beginPath(); g.arc(X(0), Y(11.4), 1.1 * s, 0, TAU); g.fill(); break;
    case 'pulmones': g.lineWidth = 1.4 * s; g.beginPath(); g.moveTo(X(0), Y(13.8)); g.lineTo(X(0), Y(21.4)); g.moveTo(X(0), Y(21.4)); g.lineTo(X(-3.4), Y(24.4)); g.moveTo(X(0), Y(21.4)); g.lineTo(X(3.4), Y(24.4)); g.stroke();
      g.beginPath(); g.ellipse(X(-5.3), Y(27), 4.4 * s, 7.4 * s, 0.08, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X(5.2), Y(27), 4.2 * s, 7.2 * s, -0.08, 0, TAU); g.fill(); break;
    case 'melenas': estomago(); g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(X(5.6), Y(34.6)); g.quadraticCurveTo(X(4.8), Y(38.5), X(2.2), Y(37.8)); g.stroke();
      g.setLineDash([1.2 * s, 1.3 * s]); g.lineWidth = 1.0 * s; g.beginPath(); g.moveTo(X(2.2), Y(38)); g.quadraticCurveTo(X(-1.5), Y(47), X(0), Y(55.6)); g.stroke(); g.setLineDash([]); ano(t); break;
    case 'rectorragia': g.lineWidth = 2.3 * s; g.beginPath(); g.moveTo(X(-5.6), Y(49)); g.lineTo(X(-6.4), Y(40)); g.quadraticCurveTo(X(-6.2), Y(38.6), X(-4.6), Y(38.8)); g.lineTo(X(4.6), Y(38.8));
      g.quadraticCurveTo(X(6.3), Y(38.6), X(6.4), Y(40)); g.lineTo(X(5.8), Y(48)); g.quadraticCurveTo(X(4.4), Y(51.6), X(0.8), Y(52.2)); g.lineTo(X(0), Y(55.8)); g.stroke(); ano(t); break;
    case 'hematuria': g.beginPath(); g.ellipse(X(0), Y(51.2), 2.8 * s, 2.3 * s, 0, 0, TAU); g.fill(); g.lineWidth = 1.0 * s; g.beginPath(); g.moveTo(X(0), Y(53.4)); g.lineTo(X(0), Y(56.6)); g.stroke(); aro(0, 51.6, 4.6, t); break;
    case 'metrorragia': g.beginPath(); g.moveTo(X(-3.2), Y(45.4)); g.quadraticCurveTo(X(0), Y(44.2), X(3.2), Y(45.4)); g.lineTo(X(1.3), Y(50.4)); g.lineTo(X(-1.3), Y(50.4)); g.closePath(); g.fill();
      g.lineWidth = 0.9 * s; g.beginPath(); g.moveTo(X(-3.0), Y(45.6)); g.lineTo(X(-5.4), Y(44.6)); g.moveTo(X(3.0), Y(45.6)); g.lineTo(X(5.4), Y(44.6)); g.stroke(); aro(0, 47.6, 5.2, t); break;
  }
  g.restore();
}
function pinza(t) {                    // dos dedos (pulgar e índice) que aprietan los lados de la nariz
  const k = e3(pr(t, T.comprime - 0.06, 0.4)), a = k * (1 - sm(T.vomita - 0.3, T.vomita - 0.12, t)); if (a <= 0.01) return;
  const s = SIL.s, apr = 0.25 * Math.max(0, Math.sin((t - T.comprime) * 6)) * pr(t, T.indice - 0.08, 0.2);
  [[-1, T.pulgar], [1, T.indice]].forEach(([sg, td]) => {
    const on = t > td - 0.08, x = SX(sg * (6.6 - 4.3 * k + apr)), y = SY(8.9);
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(sg * 0.32);
    rr(-1.25 * s, -3.2 * s, 2.5 * s, 6.4 * s, 1.25 * s); g.fillStyle = on ? GOLD2 : '#FFFFFF'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0A0C10'; g.stroke();
    g.restore();
  });
}
function burbujas(t) {
  const a = pr(t, T.burbujas - 0.08, 0.2) * (1 - sm(T.melenas - 0.3, T.melenas - 0.12, t)); if (a <= 0.01) return;
  g.save(); g.globalAlpha *= a; g.strokeStyle = '#FFFFFF'; g.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const per = 1.1 + 0.4 * rnd(i * 2.3), ph = ((t + rnd(i * 5.1) * per) % per) / per, sg = i % 2 ? 1 : -1;
    const u = sg * (2.6 + 4.6 * rnd(i * 3.7)) * (1 - 0.6 * ph), v = mx(32.5, 15.5, ph);
    g.globalAlpha = a * (1 - ph * ph); g.beginPath(); g.arc(SX(u), SY(v), (0.55 + 0.6 * rnd(i * 1.9)) * SIL.s, 0, TAU); g.stroke();
  }
  g.restore();
}
const ZONAS = () => [['nariz', T.nariz, T.vomita], ['digestivo', T.vomita, T.tose], ['pulmones', T.tose, T.melenas], ['melenas', T.melenas, T.rectorragia],
  ['rectorragia', T.rectorragia, T.hematuria], ['hematuria', T.hematuria, T.metrorragia], ['metrorragia', T.metrorragia, T.oido5 + 1]];
function silueta(t) {
  const a = silA(t); if (a <= 0.01) return;
  const s0 = mx(0.92, 1, bk(pr(t, T.nariz - 0.42, 0.45)));
  g.save(); g.globalAlpha = a; g.translate(540, CARD.y + CARD.h / 2); g.scale(s0, s0); g.translate(-540, -(CARD.y + CARD.h / 2));
  rr(CARD.x, CARD.y, CARD.w, CARD.h, 34); g.fillStyle = 'rgba(8,10,14,0.82)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.16)'; g.stroke();
  silCuerpo();
  for (const [z, t0, t1] of ZONAS()) zona(z, sm(t0 - 0.1, t0 + 0.06, t) * (1 - sm(t1 - 0.1, t1 + 0.06, t)), t);
  pinza(t); burbujas(t);
  g.restore();
}
// los rótulos de la silueta: el término y de dónde sale (arriba), lo que se hace (abajo)
const TOP1 = 1244, TOP2 = 1460;
function rotulosSilueta(t) {
  const f1 = T.vomita - 0.12, f2 = T.tose - 0.12, f3 = T.melenas - 0.12, W = '#FFFFFF';
  bloque(t, win(t, T.nariz - 0.1, f1), [{ px: 96, col: GOLD2, w: [['EPISTAXIS', T.epistaxis - 0.08]] }, { px: 58, col: W, w: [['NARIZ', T.nariz - 0.08]] }], { top: TOP1 });
  bloque(t, win(t, T.comprime - 0.1, f1), [{ px: 54, col: W, w: [['COMPRIMIR', T.comprime - 0.08], ['EL', T.tabique - 0.12], ['TABIQUE', T.tabique - 0.08]] },
    { px: 54, col: W, w: [['CON', T.pulgar - 0.12], ['PULGAR', T.pulgar - 0.08], ['E', T.indice - 0.12], ['ÍNDICE', T.indice - 0.08]] }], { top: TOP2, borde: GREEN2 });
  bloque(t, win(t, T.vomita - 0.1, f2), [{ px: 96, col: GOLD2, w: [['HEMATEMESIS', T.hematemesis - 0.08]] }, { px: 58, col: W, w: [['VÓMITO', T.vomita - 0.08], ['CON', T.vomita - 0.08], ['SANGRE', T.vomita - 0.08]] }], { top: TOP1 });
  bloque(t, win(t, T.pls - 0.1, f2), [{ px: 72, col: W, w: [['PLS', T.pls - 0.08]] }], { top: TOP2, borde: GREEN2 });
  bloque(t, win(t, T.tose - 0.1, f3), [{ px: 96, col: GOLD2, w: [['HEMOPTISIS', T.hemoptisis - 0.08]] },
    { px: 54, col: W, w: [['PULMÓN', T.tose - 0.08], ['O', T.tose - 0.08], ['BRONQUIOS,', T.tose - 0.08], ['CON', T.burbujas - 0.12], ['BURBUJAS', T.burbujas - 0.08]] }], { top: TOP1 });
  bloque(t, win(t, T.semisentado - 0.1, f3), [{ px: 72, col: W, w: [['SEMISENTADO', T.semisentado - 0.08]] }], { top: TOP2, borde: GREEN2 });
}
// 4 · las otras cuatro: una tarjeta cada una al oírla (se quedan hasta que vuelve la víctima)
const CUATRO = [['melenas', 'MELENAS', 'ANO, PARTE ALTA DIGESTIVA (MAL OLOR) · SEMISENTADO'], ['rectorragia', 'RECTORRAGIA', 'ANO, PARTE BAJA DIGESTIVA'],
  ['hematuria', 'HEMATURIA', 'SANGRE EN LA ORINA (VEJIGA)'], ['metrorragia', 'METRORRAGIA', 'FUERA DEL PERIODO MENSTRUAL']];
function tarjetas4(t) {
  const fin = T.oido5 - 0.05;
  CUATRO.forEach(([c, tit, desc], i) => {
    const t0 = T[c] - 0.08, a = win(t, t0, fin); if (a <= 0.01) return;
    const w = 494, h = 196, x = 40 + (i % 2) * (w + 12) + w / 2, y = TOP1 + 8 + Math.floor(i / 2) * (h + 12) + h / 2;
    const activa = i === 3 || t < T[CUATRO[i + 1][0]] - 0.08, s = mx(0.85, 1, bk(pr(t, t0, 0.35)));
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
    rr(-w / 2, -h / 2, w, h, 26); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = activa ? 6 : 3; g.strokeStyle = activa ? RED2 : 'rgba(255,255,255,0.25)'; g.stroke();
    txt(tit, -w / 2 + 28, -h / 2 + 72, 62, GOLD2, 400, 'left', 'Bebas');
    g.font = '400 40px Bebas'; envolverG(desc, w - 56).slice(0, 3).forEach((l, j) => txt(l, -w / 2 + 28, -h / 2 + 124 + j * 44, 40, '#FFFFFF', 400, 'left', 'Bebas'));
    g.restore();
  });
}
// 6 · las tres palabras (debajo del móvil) y la placa ÉLITE BOMBEROS con el precio y el PDF
function tresPalabras(t) {
  const a = win(t, T.resumido - 0.1, TL.placa + 0.12); if (a <= 0.01) return;
  const P = [['RESUMIDO', T.resumido], ['ORGANIZADO', T.organizado], ['ACTUALIZADO', T.actualizado]];
  g.save(); g.globalAlpha = a; g.font = '400 48px Bebas';
  const ws = P.map(([s]) => g.measureText(s).width + 104), gap = 14, tot = ws.reduce((p, q) => p + q, 0) + gap * 2, k = Math.min(1, 1020 / tot);
  let x = 540 - tot * k / 2;
  P.forEach(([s, t0], i) => {
    const kk = pr(t, t0 - 0.08, 0.2), w = ws[i] * k;
    if (kk > 0) { g.save(); g.globalAlpha *= kk; const sc = mx(0.7, 1, bk(pr(t, t0 - 0.08, 0.35))) * k; g.translate(x + w / 2, 1664); g.scale(sc, sc);
      const ww = ws[i], hh = 76; rr(-ww / 2, -hh / 2, ww, hh, hh / 2); g.fillStyle = 'rgba(8,10,14,0.92)'; g.fill(); g.lineWidth = 4; g.strokeStyle = GREEN2; g.stroke();
      check(-ww / 2 + 42, 0, 0.85, GREEN2); txt(s, -ww / 2 + 72, 17, 48, '#FFFFFF', 400, 'left', 'Bebas'); g.restore(); }
    x += w + gap * k;
  });
  g.restore();
}
function placa(t) {
  const a = pr(t, TL.placa, 0.3); if (a <= 0) return;
  const s = mx(0.6, 1, bk(pr(t, TL.placa, 0.55)));
  g.save(); g.globalAlpha = a; g.translate(540, 566); g.scale(s, s);
  let px = 132; g.font = `400 ${px}px Bebas`; let tw = g.measureText('ÉLITE BOMBEROS').width;
  if (tw > 860) { px = Math.floor(px * 860 / tw); g.font = `400 ${px}px Bebas`; tw = g.measureText('ÉLITE BOMBEROS').width; }
  const pw = tw + 110, ph = px * 1.42;
  rr(-pw / 2, -ph / 2, pw, ph, 32);
  const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
  g.fillStyle = pg; g.fill();
  rr(-pw / 2 + 8, -ph / 2 + 8, pw - 16, 22, 11); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
  txt('ÉLITE BOMBEROS', 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas');
  g.restore();
  const kp = pr(t, T.precio - 0.08, 0.3);
  if (kp > 0) { g.save(); g.globalAlpha = kp; const s2 = mx(0.7, 1, bk(pr(t, T.precio - 0.08, 0.45))); g.translate(540, 748); g.scale(s2, s2); pastilla(0, 0, '75 €', '#FFFFFF', '#0A0C10', 72); g.restore(); }
  apoyo(['PDF · TODO DESDE EL MINUTO 1'], pr(t, T.minuto - 0.1, 0.3), 906, 50, '#FFFFFF');
}

async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) {
    // 1 · el gancho
    rotuloOido(t);
    punchText(['¿HAY', 'QUE', 'DETENERLA?'], ['DETENERLA?'], win(t, -1, T.comenta - 0.1), TY, GOLD2, 112);
    bloque(t, win(t, T.comenta - 0.1, T.nariz - 0.35), [{ px: 104, col: '#FFFFFF', key: ['SÍ', 'NO'], kcol: GOLD2,
      w: [['💬', T.comenta - 0.1], ['COMENTA', T.comenta - 0.1], ['SÍ', T.si - 0.08], ['O', T.no - 0.12], ['NO', T.no - 0.08]] }], { y: TY - 38 });
    apoyo(['RESPUESTA AL FINAL'], win(t, T.respuesta - 0.12, T.nariz - 0.35), TY + 150, 52);
    // 2 a 4 · la silueta
    silueta(t);
    rotulosSilueta(t);
    tarjetas4(t);
    // 5 · la respuesta y el giro
    bloque(t, win(t, T.no5 - 0.1, TL.ph0 - 0.05), [{ px: 104, col: '#FFFFFF', key: ['NO', '✓'], kcol: GREEN2,
      w: [['NO', T.no5 - 0.08], ['SE', T.detiene - 0.12], ['DETIENE', T.detiene - 0.08], ['✓', T.detiene - 0.08]] }], { y: TY - 38, borde: GREEN2 });
    bloque(t, win(t, T.tumbalo - 0.1, TL.ph0 - 0.05), [{ px: 54, col: '#FFFFFF',
      w: [['TUMBADO', T.tumbalo - 0.08], ['HACIA', T.lado - 0.16], ['EL', T.lado - 0.12], ['LADO', T.lado - 0.08], ['QUE', T.sangra5 - 0.14], ['SANGRA', T.sangra5 - 0.08]] }], { top: TY + 70, borde: GREEN2 });
    // 6 · la venta
    tresPalabras(t);
    placa(t);
  }
  if (window.DBG_MARK && VIC) { for (const [P, c] of [[oreja(), '#ff0'], [VIC.mundo('upperarm01.L'), '#0ff'], [B1.mundo('wrist.R'), '#f0f']]) { const p = proj(P); g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); } }
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, camVec, lookAt, apunta, V, get T() { return T; }, get TL() { return TL; }, KEYS: () => KEYS, get AB() { return AB; }, get VIC() { return VIC; }, get B1() { return B1; }, GIRO, HILO, oreja, proj, bajo };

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
  } catch (e) { window.failed = 'hemorragias: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
