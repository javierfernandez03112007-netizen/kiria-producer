// LA CALLE DE PISOS de «¿Qué manguera subes?» (Bomberados), de día. Metros; la calle va a lo largo de X.
//  · la fachada del bloque que arde, en z = 0 (mira a +Z): ladrillo, 5 plantas sobre los bajos; el PORTAL abierto en x = 0
//    (con su vestíbulo iluminado dentro) y, en el 2.º piso, la BALCONERA de encima del portal abierta, con la habitación oscura detrás
//    (de ahí sale el humo, humo.js);
//  · la acera z ∈ [0, 3,4] (a SY), el bordillo, la calzada z ∈ [3,55, 13,45], la acera de enfrente z ∈ [13,6, 17] y sus
//    fachadas en z = 17 (miran a −Z); a los lados, más bloques; al fondo de la calle, otro frente que la cierra.
// Mallas fusionadas (Malla) y cajas repetidas en InstancedMesh (Lote): pocas llamadas de dibujo.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mx = (a, b, k) => a + (b - a) * k;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texDe = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

export const SY = 0.14, ZB = 3.40, ZC = 3.55, ZC2 = 13.45, ZB2 = 13.60, ZF2 = 17.0, ZM = 8.5;
export const PB = 3.9, PIS = 2.95, COLW = 3.0;
export const yPiso = f => SY + PB + f * PIS;                 // suelo de la planta f (0 = el 1.º)
export const PORTAL = { x: 0, w: 1.7, h: 2.85, fondo: 6.2, ancho: 2.8, muro: 0.3 };
export const BALC = { x: 0.0, f: 1, w: 1.3, h: 2.25 };       // la balconera del 2.º que echa humo (encima del portal)
// suelo para las mangueras (se doblan sobre el canto del bordillo) y para las personas (el escalón, suavizado)
// el escalón del portal (4 cm, de z −0,16 a 0,26)
const escalon = (x, z) => (Math.abs(x - PORTAL.x) < PORTAL.w / 2 + 0.05 ? 0.04 * sm(0.3, 0.24, z) * sm(-0.2, -0.14, z) : 0);
export const hS = (x, z) => (z < ZM ? SY * sm(ZC + 0.25, ZC, z) + escalon(x, z) : SY * sm(ZC2 - 0.25, ZC2, z));
export const hP = (x, z) => (z < ZM ? SY * sm(ZC + 0.16, ZC - 0.06, z) + escalon(x, z) : SY * sm(ZC2 - 0.16, ZC2 + 0.06, z));

// mallas fusionadas: muchos cuadriláteros de un material en una sola malla
class Malla {
  constructor(mat) { this.mat = mat; this.p = []; this.n = []; this.uv = []; }
  pared(ax, az, bx, bz, y0, y1, s0, uvf) {
    const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
    const A = [ax, y0, az, s0, y0], B = [bx, y0, bz, s0 + L, y0], C = [bx, y1, bz, s0 + L, y1], D = [ax, y1, az, s0, y1];
    for (const q of [A, B, C, A, C, D]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, 0, nz); this.uv.push(...uvf(q[3], q[4])); }
  }
  techo(x0, z0, x1, z1, y, m = 4) {
    const A = [x0, z1], B = [x1, z1], C = [x1, z0], D = [x0, z0];
    for (const q of [A, B, C, A, C, D]) { this.p.push(q[0], y, q[1]); this.n.push(0, 1, 0); this.uv.push(q[0] / m, q[1] / m); }
  }
  crear(scene, sombra = true) {
    if (!this.p.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, this.mat); m.castShadow = sombra; m.receiveShadow = true; scene.add(m); return m;
  }
}
// muchas cajas iguales de un material: una InstancedMesh (escala y giro por caja; color por caja si se da)
class Lote {
  constructor(mat, sombra = false, geo = null) { this.mat = mat; this.L = []; this.sombra = sombra; this.geo = geo || new THREE.BoxGeometry(1, 1, 1); }
  add(x, y, z, sx, sy, sz, ry = 0, col = null) { this.L.push([x, y, z, sx, sy, sz, ry, col]); }
  crear(scene) {
    if (!this.L.length) return null;
    const m = new THREE.InstancedMesh(this.geo, this.mat, this.L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(), p = V(), Y = V(0, 1, 0), c = new THREE.Color();
    const colores = this.L.some(e => e[7] !== null);
    this.L.forEach((e, i) => { p.set(e[0], e[1], e[2]); s.set(e[3], e[4], e[5]); q.setFromAxisAngle(Y, e[6]); M.compose(p, q, s); m.setMatrixAt(i, M); if (colores) { c.set(e[7] ?? 0xffffff); m.setColorAt(i, c); } });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = this.sombra; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
  }
}

// ------------------------------------------------------------------ texturas pintadas
function texLamas() {   // persiana enrollable: lamas horizontales
  const c = lienzo(64, 128), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 8) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, y, 64, 1.5); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(0, y + 2, 64, 1); }
  return texDe(c);
}
function texBarrotes() {   // barandilla de hierro: pasamanos, barra de abajo y barrotes (alfa)
  const c = lienzo(256, 128), x = c.getContext('2d');
  x.clearRect(0, 0, 256, 128); x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 256, 10); x.fillRect(0, 112, 256, 8);
  for (let k = 0; k < 16; k++) x.fillRect(k * 16 + 6, 0, 4, 128);
  return texDe(c);
}
function texCierre() {    // cierre metálico de un bajo: lamas finas
  const c = lienzo(64, 256), x = c.getContext('2d');
  x.fillStyle = '#c9ccd0'; x.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 8) { x.fillStyle = '#8f9398'; x.fillRect(0, y + 5, 64, 2); x.fillStyle = '#e1e3e5'; x.fillRect(0, y, 64, 1); }
  return texDe(c);
}
function texRotulo(s, bg, fg) {   // rótulo de tienda (genérico, sin marcas)
  const c = lienzo(1024, 160), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 160);
  x.fillStyle = fg; x.font = '800 104px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 512, 86);
  const t = texDe(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// las fachadas de los extremos de la calle (lejos): ventanas pintadas
function texPisos(base, seed) {
  const W = 512, H = 236, c = lienzo(W, H), x = c.getContext('2d'), r = mulberry(seed);
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  for (let k = 0; k < 1400; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${(0.025 + 0.04 * r()).toFixed(3)})`; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
  for (let f = 0; f < 2; f++) for (let k = 0; k < 4; k++) {
    const cx = 64 + k * 128, yb = H - f * 118, y0 = yb - 84, y1 = yb - 16;
    x.fillStyle = '#e9e7e2'; x.fillRect(cx - 27, y0 - 3, 54, y1 - y0 + 6);
    const gr = x.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#5d6d7c'); gr.addColorStop(0.5, '#27313b'); gr.addColorStop(1, '#1b2128');
    x.fillStyle = gr; x.fillRect(cx - 24, y0, 48, y1 - y0);
    const sh = (0.15 + 0.7 * r()) * (y1 - y0); x.fillStyle = '#ece5d4'; x.fillRect(cx - 25, y0, 50, sh);
  }
  return texDe(c);
}

// ------------------------------------------------------------------ un bloque de pisos con su fachada en z = zf
// s = +1: mira a +Z (el cuerpo del edificio, en z < zf); s = −1: mira a −Z. huecos: [{x0, x1, y0, y1}] agujeros en el muro.
// bajos: lista de { x, w, tipo: 'portal' | 'cierre' | 'escaparate' | 'nada', rot } en la planta baja.
function bloque(ctx, o) {
  const { x0, x1, zf, s, nf } = o, r = mulberry(o.seed || 1);
  const yT = SY + PB + nf * PIS + 0.35;
  // ---- el muro: forma con agujeros (en el plano local (u, y) con u = s·x), girada si mira a −Z
  const sh = new THREE.Shape();
  const u0 = s > 0 ? x0 : -x1, u1 = s > 0 ? x1 : -x0;
  sh.moveTo(u0, -0.2); sh.lineTo(u1, -0.2); sh.lineTo(u1, yT); sh.lineTo(u0, yT); sh.lineTo(u0, -0.2);
  for (const h of o.huecos || []) {
    const a = s > 0 ? h.x0 : -h.x1, b = s > 0 ? h.x1 : -h.x0, p = new THREE.Path();
    p.moveTo(a, h.y0); p.lineTo(a, h.y1); p.lineTo(b, h.y1); p.lineTo(b, h.y0); p.lineTo(a, h.y0); sh.holes.push(p);
  }
  const g = new THREE.ShapeGeometry(sh, 1), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.0, uv.getY(i) / 2.0);
  if (s < 0) g.rotateY(Math.PI);
  g.translate(0, 0, zf);
  const muro = new THREE.Mesh(g, o.mat); muro.castShadow = !ctx.sinSombra; muro.receiveShadow = true; ctx.scene.add(muro);
  // costados y azotea (solo se ven de lejos); la normal de cada costado, hacia fuera
  const fondo = 12, zb = zf - s * fondo, uvm = (a, y) => [a / 3, y / 3];
  if (s > 0) { ctx.med.pared(x0, zb, x0, zf, -0.2, yT, 0, uvm); ctx.med.pared(x1, zf, x1, zb, -0.2, yT, 0, uvm); }
  else { ctx.med.pared(x0, zf, x0, zb, -0.2, yT, 0, uvm); ctx.med.pared(x1, zb, x1, zf, -0.2, yT, 0, uvm); }
  ctx.techo.techo(x0, Math.min(zf, zb), x1, Math.max(zf, zb), yT, 4);
  const pc = o.pretil ?? 0xd8d2c6;
  ctx.cornisa.add((x0 + x1) / 2, yT + 0.45, zf - s * 0.12, x1 - x0, 0.9, 0.24, 0, pc);
  ctx.cornisa.add((x0 + x1) / 2, SY + PB - 0.1, zf + s * 0.1, x1 - x0, 0.22, 0.2, 0, pc);
  ctx.cornisa.add((x0 + x1) / 2, yT - 0.15, zf + s * 0.14, x1 - x0, 0.2, 0.28, 0, pc);
  // ---- columnas de huecos
  const nc = Math.max(1, Math.floor((x1 - x0 - 1.0) / COLW)), mar = (x1 - x0 - nc * COLW) / 2;
  const at = (x, off) => [x, zf + s * off];
  const put = (L, x, y, w, h, d, off, col = null) => { const [px, pz] = at(x, off); L.add(px, y, pz, w, h, d, 0, col); };
  const est = { marco: o.marco ?? 0xf2f2ee, pers: o.pers ?? 0xece5d4, bal: o.bal ?? 0.4 };
  for (let c = 0; c < nc; c++) {
    const x = x0 + mar + COLW * (c + 0.5);
    for (let f = 0; f < nf; f++) {
      if (o.salta && o.salta(x, f)) continue;
      const y0 = yPiso(f), bal = o.balcon ? o.balcon(x, f) : r() < est.bal;
      if (bal) {     // balconera con balcón
        const yc = y0 + 1.12;
        put(ctx.marco, x, yc, 1.4, 2.36, 0.06, 0.01, est.marco);
        put(ctx.vidrio, x, yc, 1.2, 2.16, 0.02, 0.04);
        put(ctx.marco, x, yc, 0.06, 2.16, 0.03, 0.06, est.marco);
        const shh = 0.2 + 0.9 * r(); put(ctx.persiana, x, y0 + 2.24 - shh / 2, 1.26, shh, 0.05, 0.08, est.pers);
        put(ctx.losa, x, y0 - 0.06, 1.95, 0.12, 0.9, 0.45);
        put(ctx.baranda, x, y0 + 0.5, 1.95, 0.96, 0.02, 0.88);
        for (const sg of [-1, 1]) { const [px, pz] = at(x + sg * 0.965, 0.45); ctx.baranda.add(px, y0 + 0.5, pz, 0.86, 0.96, 0.02, Math.PI / 2); }
      } else {       // ventana con persiana
        const yc = y0 + 1.35;
        put(ctx.marco, x, yc, 1.36, 1.6, 0.06, 0.01, est.marco);
        put(ctx.vidrio, x, yc, 1.16, 1.4, 0.02, 0.04);
        put(ctx.marco, x, yc, 0.06, 1.4, 0.03, 0.06, est.marco);
        put(ctx.alfeizar, x, y0 + 0.5, 1.5, 0.06, 0.16, 0.06, 0xdcd6ca);
        const shh = 0.15 + 0.85 * r(); put(ctx.persiana, x, yc + 0.7 - shh / 2, 1.22, shh, 0.05, 0.085, est.pers);
      }
    }
  }
  // ---- los bajos
  for (const b of o.bajos || []) {
    if (b.tipo === 'cierre') { put(ctx.cierre, b.x, SY + 1.45, b.w, 2.75, 0.06, 0.035); put(ctx.marco, b.x, SY + 1.45, b.w + 0.16, 2.9, 0.04, 0.012, 0x3c3f43); }
    else if (b.tipo === 'escaparate') { put(ctx.marco, b.x, SY + 1.5, b.w + 0.16, 2.9, 0.06, 0.012, 0x2a2d30); put(ctx.vidrio, b.x, SY + 1.5, b.w, 2.72, 0.04, 0.045); }
    if (b.rot) { const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.42, 0.08), new THREE.MeshStandardMaterial({ map: texRotulo(b.rot[0], b.rot[1], b.rot[2]), roughness: 0.45 }));
      if (s < 0) m.rotation.y = Math.PI; const [px, pz] = at(b.x, 0.06); m.position.set(px, SY + 3.25, pz); m.castShadow = true; ctx.scene.add(m); }
  }
  return { yT };
}

// ------------------------------------------------------------------ la calle entera
export async function construirCalle(scene, renderer) {
  const ctx = { scene };
  // ---- suelos: calzada, aceras, bordillos, rayas
  const asf = R.pbr('asfalto', { rep: [1, 1], color: 0x7c7c7a, rough: 0.9 });
  { const g = R.uvMundo(new THREE.PlaneGeometry(260, ZC2 - ZC, 26, 2).rotateX(-Math.PI / 2), 3.5); const m = new THREE.Mesh(g, asf); m.position.set(0, 0, (ZC + ZC2) / 2); m.receiveShadow = true; scene.add(m); }
  const acera = R.pbr('baldosa', { rep: [1, 1], color: 0xd2cbbf, rough: 0.9 });
  for (const [z0, z1] of [[-0.3, ZB], [ZB2, ZF2 + 0.3]]) { const g = R.uvMundo(new THREE.PlaneGeometry(260, z1 - z0, 26, 2).rotateX(-Math.PI / 2), 1.2); const m = new THREE.Mesh(g, acera); m.position.set(0, SY, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); }
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xc4c0b8 });
  for (const [z0, z1] of [[ZB, ZC], [ZC2, ZB2]]) { const g = R.uvMundo(new THREE.BoxGeometry(260, SY, z1 - z0), 0.6); const m = new THREE.Mesh(g, bord); m.position.set(0, SY / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m); }
  const pint = new Lote(new THREE.MeshStandardMaterial({ color: 0xe9e8e2, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  for (let x = -130; x < 130; x += 6) pint.add(x + 1.5, 0.004, ZM, 3.0, 0.006, 0.12);
  for (let x = -130; x < 130; x += 5.2) { pint.add(x, 0.004, ZC + 2.1, 0.1, 0.006, 0.0); }
  pint.crear(scene);
  // alcorques y el canalón de la calzada (una banda oscura junto al bordillo)
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 0.32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5e5d5a, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    for (const z of [ZC + 0.16, ZC2 - 0.16]) { const k = m.clone(); k.position.set(0, 0.002, z); k.receiveShadow = true; scene.add(k); } }
  // ---- materiales de las fachadas
  const ladrillo = R.pbr('ladrillo', { rep: [1, 1], color: 0xd9b39a, rough: 0.95 });
  const FAC = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('fachada2', { color: 0xe8e2d6 }), R.pbr('fachada', { color: 0xe2c6a2 }), R.pbr('fachada', { color: 0xe8cdc2 })];
  ctx.med = new Malla(R.pbr('fachada2', { color: 0xcfc4b2 }));
  ctx.techo = new Malla(R.pbr('hormigon', { color: 0xb5b0a6 }));
  ctx.marco = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  ctx.vidrio = new Lote(new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.05, metalness: 0.85 }));
  const lamas = texLamas(); lamas.repeat.set(1, 3);
  ctx.persiana = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, map: lamas, roughness: 0.6 }));
  ctx.losa = new Lote(R.pbr('hormigon', { color: 0xd8d3c8 }), true);
  ctx.baranda = new Lote(new THREE.MeshStandardMaterial({ color: 0x1d1e20, map: texBarrotes(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 }), true);
  const ci = texCierre(); ci.repeat.set(1, 3);
  ctx.cierre = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, map: ci, metalness: 0.55, roughness: 0.5 }));
  ctx.cornisa = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), true);
  ctx.alfeizar = new Lote(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), true);
  // ---- EL BLOQUE QUE ARDE (x ∈ [−15, 13]): portal en x = 0, la balconera del 2.º en x = 3
  const yB = yPiso(BALC.f);
  const HP = { x0: PORTAL.x - PORTAL.w / 2, x1: PORTAL.x + PORTAL.w / 2, y0: SY - 0.01, y1: SY + PORTAL.h };
  const HB = { x0: BALC.x - BALC.w / 2, x1: BALC.x + BALC.w / 2, y0: yB + 0.02, y1: yB + BALC.h };
  const nuestro = bloque(ctx, { x0: -15, x1: 15, zf: 0, s: 1, nf: 5, seed: 7, mat: ladrillo, marco: 0xeeeeea, pers: 0xe9e2d0, pretil: 0xd6cfc2,
    huecos: [HP, HB], salta: (x, f) => Math.abs(x - BALC.x) < 0.5 && f === BALC.f,
    balcon: (x, f) => (Math.abs(x - BALC.x) < 0.5 ? false : Math.abs(x - PORTAL.x) < 0.5 ? false : rnd2(x * 3.1 + f * 7.7) < 0.42),
    bajos: [{ x: -12.0, w: 2.6, tipo: 'cierre', rot: ['FERRETERÍA', '#2f4a63', '#ffffff'] }, { x: -9.0, w: 2.6, tipo: 'escaparate' }, { x: -6.0, w: 2.6, tipo: 'cierre' },
      { x: -3.0, w: 2.6, tipo: 'escaparate', rot: ['PANADERÍA', '#7a2b22', '#f4e9d0'] }, { x: 3.0, w: 2.6, tipo: 'escaparate', rot: ['FARMACIA', '#3d5b3a', '#ffffff'] },
      { x: 6.0, w: 2.6, tipo: 'cierre' }, { x: 9.0, w: 2.6, tipo: 'escaparate' }, { x: 12.0, w: 2.6, tipo: 'cierre' }] });
  // vecinos y la acera de enfrente
  const BL = [
    { x0: -44, x1: -15.2, zf: 0, s: 1, nf: 4, seed: 3, mat: FAC[0], bajos: [-42, -39, -36, -33, -30, -27, -24, -21, -18].map((x, i) => ({ x, w: 2.6, tipo: i % 3 === 1 ? 'escaparate' : 'cierre' })) },
    { x0: 15.2, x1: 44, zf: 0, s: 1, nf: 6, seed: 5, mat: FAC[1], bajos: [18, 21, 24, 27, 30, 33, 36, 39, 42].map((x, i) => ({ x, w: 2.6, tipo: i % 2 ? 'escaparate' : 'cierre' })) },
    { x0: -44, x1: -12, zf: ZF2, s: -1, nf: 5, seed: 11, mat: FAC[2], bajos: [-42, -39, -36, -33, -30, -27, -24, -21, -18, -15].map((x, i) => ({ x, w: 2.6, tipo: i % 2 ? 'cierre' : 'escaparate' })) },
    { x0: -11.7, x1: 10, zf: ZF2, s: -1, nf: 5, seed: 13, mat: ladrillo, marco: 0x3a2f28, pers: 0x8d6446,
      bajos: [-10, -7, -4, -1, 2, 5, 8].map((x, i) => ({ x, w: 2.6, tipo: i === 3 ? 'nada' : i % 2 ? 'escaparate' : 'cierre', rot: i === 2 ? ['BAR', '#5a4630', '#f4e9d0'] : null })) },
    { x0: 10.3, x1: 44, zf: ZF2, s: -1, nf: 4, seed: 17, mat: FAC[3], bajos: [12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42].map((x, i) => ({ x, w: 2.6, tipo: i % 3 ? 'cierre' : 'escaparate' })) },
  ];
  // los de enfrente no echan sombra: con el sol por detrás de ellos dejarían la calle entera a oscuras (y casi nunca se ven)
  const ctx2 = { scene, sinSombra: true };
  for (const k of ['med', 'techo']) ctx2[k] = new Malla(ctx[k].mat);
  for (const k of ['marco', 'vidrio', 'persiana', 'losa', 'baranda', 'cierre', 'cornisa', 'alfeizar']) ctx2[k] = new Lote(ctx[k].mat, false);
  for (const b of BL) bloque(b.s < 0 ? ctx2 : ctx, b);
  ctx2.med.crear(scene, false); ctx2.techo.crear(scene, false);
  for (const k of ['marco', 'vidrio', 'persiana', 'losa', 'baranda', 'cierre', 'cornisa', 'alfeizar']) ctx2[k].crear(scene);
  // el portal de enfrente (cerrado, de madera)
  { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 0.08), new THREE.MeshStandardMaterial({ color: 0x5a3b26, roughness: 0.6 })); m.position.set(-1, SY + 1.4, ZF2 - 0.03); m.castShadow = true; scene.add(m); }
  // al fondo de la calle, a los dos lados: un frente de pisos que la cierra (ventanas pintadas)
  for (const [xa, sg] of [[-44, -1], [44, 1]]) {
    const mt = new THREE.MeshStandardMaterial({ map: texPisos(sg < 0 ? '#e6d8bf' : '#ddd5c8', sg < 0 ? 21 : 29), roughness: 0.9 });
    const g = new THREE.PlaneGeometry(24, 21); const uvs = g.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * 24 / 12.8, uvs.getY(i) * 21 / 5.9);
    const m = new THREE.Mesh(g, mt); m.position.set(xa + sg * 14, 10.5, 8.5); m.rotation.y = -sg * Math.PI / 2; scene.add(m);
  }
  ctx.med.crear(scene); ctx.techo.crear(scene);
  for (const L of [ctx.marco, ctx.vidrio, ctx.persiana, ctx.losa, ctx.baranda, ctx.cierre, ctx.cornisa, ctx.alfeizar]) L.crear(scene);
  // ---- EL PORTAL: jambas (el grueso del muro), marco, las dos hojas abiertas hacia dentro y el vestíbulo
  const P = PORTAL, Z0 = -P.muro;
  const yeso = R.pbr('fachada2', { color: 0xeae6de, rough: 0.9 });
  const marmol = R.pbr('baldosa', { color: 0xd9d4cb, rough: 0.35 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x2b2d30, metalness: 0.6, roughness: 0.45 });
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x9fb2bd, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false });
  const caja = (w, h, d, m, x, y, z, sombra = true) => { const k = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(w, h, d), 1), m); k.position.set(x, y, z); k.castShadow = sombra; k.receiveShadow = true; scene.add(k); return k; };
  caja(0.06, P.h, P.muro, ladrillo, P.x - P.w / 2 - 0.03, SY + P.h / 2, Z0 / 2); caja(0.06, P.h, P.muro, ladrillo, P.x + P.w / 2 + 0.03, SY + P.h / 2, Z0 / 2);
  caja(P.w + 0.12, 0.06, P.muro, ladrillo, P.x, SY + P.h + 0.03, Z0 / 2);
  caja(P.w + 0.3, 0.1, 0.12, hierro, P.x, SY + P.h + 0.05, 0.04);
  for (const sg of [-1, 1]) caja(0.1, P.h, 0.1, hierro, P.x + sg * (P.w / 2 + 0.05), SY + P.h / 2, 0.03);
  caja(P.w + 0.1, 0.04, 0.42, R.pbr('hormigon', { color: 0x9c978e }), P.x, SY + 0.02, 0.05);          // el escalón del portal
  // hojas: abiertas 88° hacia dentro, pegadas a las jambas
  for (const sg of [-1, 1]) {
    const H = new THREE.Group(); H.position.set(P.x + sg * (P.w / 2 - 0.02), SY, Z0 - 0.02);
    const w = P.w / 2 - 0.04;
    const add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; H.add(k); return k; };
    const hx = -sg * w / 2;
    add(new THREE.BoxGeometry(w, 0.08, 0.05), hierro, hx, 0.04, 0); add(new THREE.BoxGeometry(w, 0.08, 0.05), hierro, hx, P.h - 0.12, 0);
    add(new THREE.BoxGeometry(0.06, P.h - 0.1, 0.05), hierro, -sg * 0.03, (P.h - 0.1) / 2, 0); add(new THREE.BoxGeometry(0.06, P.h - 0.1, 0.05), hierro, -sg * (w - 0.03), (P.h - 0.1) / 2, 0);
    add(new THREE.BoxGeometry(w, 0.05, 0.04), hierro, hx, 0.95, 0);
    const v = add(new THREE.BoxGeometry(w - 0.1, P.h - 0.28, 0.012), cristal, hx, (P.h - 0.1) / 2, 0); v.castShadow = false; v.renderOrder = 2;
    H.rotation.y = -sg * (Math.PI / 2 - 0.03);
    scene.add(H);
  }
  // el vestíbulo: suelo de mármol, paredes, techo, buzones y el arranque de la escalera; una luz cálida
  const VX = P.ancho / 2, VZ = -P.fondo;
  { const g = R.uvMundo(new THREE.PlaneGeometry(P.ancho, P.fondo + 0.02).rotateX(-Math.PI / 2), 0.6); const m = new THREE.Mesh(g, marmol); m.position.set(P.x, SY + 0.001, Z0 - P.fondo / 2); m.receiveShadow = true; scene.add(m); }
  const pVest = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.85, side: THREE.DoubleSide });
  caja(0.1, 3.2, P.fondo, pVest, P.x - VX - 0.05, SY + 1.6, Z0 - P.fondo / 2, false); caja(0.1, 3.2, P.fondo, pVest, P.x + VX + 0.05, SY + 1.6, Z0 - P.fondo / 2, false);
  caja(P.ancho + 0.2, 0.1, P.fondo, pVest, P.x, SY + 3.25, Z0 - P.fondo / 2, false);
  caja(P.ancho + 0.2, 3.2, 0.1, pVest, P.x, SY + 1.6, VZ + Z0 - 0.05, false);
  // el muro por dentro a los lados del portal
  for (const sg of [-1, 1]) caja(VX - P.w / 2, 3.2, 0.06, pVest, P.x + sg * (P.w / 2 + (VX - P.w / 2) / 2), SY + 1.6, Z0 - 0.03, false);
  caja(P.ancho, 3.2 - P.h, 0.06, pVest, P.x, SY + P.h + (3.2 - P.h) / 2, Z0 - 0.03, false);
  const madera = new THREE.MeshStandardMaterial({ color: 0x6e4a2e, roughness: 0.6 });
  caja(0.12, 0.7, 1.1, madera, P.x - VX + 0.06, SY + 1.45, Z0 - 2.2, false);                          // buzones
  for (let k = 0; k < 7; k++) caja(P.ancho - 0.2, 0.17 * (k + 1), 0.3, marmol, P.x, SY + 0.085 * (k + 1), VZ + Z0 + 0.15 + 0.3 * (6 - k), false);   // escalera
  const luz = new THREE.PointLight(0xffe0b0, 7, 9, 1.6); luz.position.set(P.x, SY + 2.9, Z0 - 2.5); scene.add(luz);
  // ---- LA BALCONERA DEL 2.º (abierta, con la habitación llena de humo detrás)
  const B = BALC;
  caja(0.06, B.h, 0.3, ladrillo, B.x - B.w / 2 - 0.03, yB + B.h / 2, -0.15); caja(0.06, B.h, 0.3, ladrillo, B.x + B.w / 2 + 0.03, yB + B.h / 2, -0.15);
  caja(B.w + 0.12, 0.06, 0.3, ladrillo, B.x, yB + B.h + 0.03, -0.15);
  const ahum = new THREE.MeshStandardMaterial({ color: 0x17140f, roughness: 1, side: THREE.BackSide });
  { const k = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.75, 4.2), ahum); k.position.set(B.x, yB + 1.375, -0.3 - 2.1); scene.add(k); }
  // marco de la balconera y las dos hojas abiertas (ennegrecidas)
  const marcoB = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: 0.6 });
  caja(B.w + 0.08, 0.07, 0.07, marcoB, B.x, yB + B.h - 0.03, -0.32);
  for (const sg of [-1, 1]) {
    const H = new THREE.Group(); H.position.set(B.x + sg * (B.w / 2 - 0.02), yB + 0.02, -0.34);
    const w = B.w / 2 - 0.03, hx = -sg * w / 2;
    const add = (geo, m, x, y) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, 0); H.add(k); return k; };
    const mH = new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.7 });
    add(new THREE.BoxGeometry(w, 0.06, 0.05), mH, hx, 0.03); add(new THREE.BoxGeometry(w, 0.06, 0.05), mH, hx, B.h - 0.12);
    add(new THREE.BoxGeometry(0.05, B.h - 0.1, 0.05), mH, -sg * 0.025, (B.h - 0.1) / 2); add(new THREE.BoxGeometry(0.05, B.h - 0.1, 0.05), mH, -sg * (w - 0.025), (B.h - 0.1) / 2);
    const vv = add(new THREE.BoxGeometry(w - 0.08, B.h - 0.22, 0.01), new THREE.MeshPhysicalMaterial({ color: 0x2a2724, roughness: 0.2, metalness: 0.3 }), hx, (B.h - 0.1) / 2); void vv;
    H.rotation.y = -sg * (sg < 0 ? 1.25 : 0.95);
    scene.add(H);
  }
  // el balcón (losa y barandilla) y el hollín sobre el hueco
  caja(2.0, 0.12, 0.95, R.pbr('hormigon', { color: 0xcfcac0 }), B.x, yB - 0.06, 0.475);
  const bar = new THREE.MeshStandardMaterial({ color: 0x1d1e20, map: texBarrotes(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  { const k = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.96), bar); k.position.set(B.x, yB + 0.48, 0.93); k.castShadow = true; scene.add(k);
    for (const sg of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.96), bar); q.position.set(B.x + sg * 1.0, yB + 0.48, 0.48); q.rotation.y = Math.PI / 2; q.castShadow = true; scene.add(q); } }
  { const c = lienzo(256, 512), x = c.getContext('2d'), gr = x.createRadialGradient(128, 470, 10, 128, 380, 260);
    gr.addColorStop(0, 'rgba(10,8,6,0.95)'); gr.addColorStop(0.45, 'rgba(18,15,12,0.7)'); gr.addColorStop(1, 'rgba(30,26,22,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 512);
    const k = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    k.position.set(B.x, yB + B.h + 2.35, 0.012); k.renderOrder = 1; scene.add(k); }
  // el resplandor débil al fondo de la habitación (parpadea en humo.js)
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.0, depthWrite: false, fog: false }));
  brillo.position.set(B.x, yB + 0.9, -4.35); scene.add(brillo);
  const luzB = new THREE.PointLight(0xff7a30, 0, 6, 2); luzB.position.set(B.x, yB + 1.0, -2.6); scene.add(luzB);
  // ---- mobiliario: farolas, papeleras, un armario; coches aparcados
  try {
    const farola = await R.objeto('street_lamp_01');
    for (const [x, z, ry] of [[-16, 3.0, Math.PI], [11, 3.0, Math.PI], [-26, 14.1, 0], [-6.5, 14.1, 0], [15, 14.1, 0], [36, 3.0, Math.PI]]) { const f = farola.clone(); f.position.set(x, SY, z); f.rotation.y = ry; scene.add(f); }
    const ca = await R.objeto('utility_box_01'); const c2 = ca.clone(); c2.position.set(-17.5, SY, 0.45); scene.add(c2);
  } catch (e) { console.log('aviso: objetos', e); }
  return { portal: P, balc: B, brillo, luzB, luzVest: luz, yT: nuestro.yT };
}
const rnd2 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ cintas y postes (de cabrestante_real.js)
let CINTA = null;
function cintaTex() {
  if (CINTA) return CINTA;
  const c = lienzo(256, 16), x2 = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); }
  CINTA = new THREE.CanvasTexture(c); CINTA.colorSpace = THREE.SRGBColorSpace; CINTA.wrapS = THREE.RepeatWrapping; return CINTA;
}
export function cordon(scene, L) {
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 }), pie = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  for (const p of L) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, p.y + 0.5, p.z); m.castShadow = true; scene.add(m);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 20), pie); b.position.set(p.x, p.y + 0.02, p.z); b.castShadow = b.receiveShadow = true; scene.add(b); }
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], len = a.distanceTo(b), t = cintaTex().clone(); t.repeat.set(len * 3, 1); t.needsUpdate = true;
    const mid = a.clone().lerp(b, 0.5).add(V(0, -0.05, 0)), curva = new THREE.QuadraticBezierCurve3(a.clone().add(V(0, 0.98, 0)), mid.add(V(0, 0.98, 0)), b.clone().add(V(0, 0.98, 0)));
    const N = 16, pos = [], uv = [], idx = [];
    for (let k = 0; k <= N; k++) { const p = curva.getPoint(k / N); pos.push(p.x, p.y + 0.035, p.z, p.x, p.y - 0.035, p.z); uv.push(k / N, 1, k / N, 0); if (k < N) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); m.castShadow = true; scene.add(m);
  }
}
export { mx };
