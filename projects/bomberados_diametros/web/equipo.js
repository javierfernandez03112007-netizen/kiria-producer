// EL MATERIAL de «¿Qué manguera subes?»: las mangueras a escala (25 semirrígida · 38 · 45 · 70), sus racores Barcelona de
// aluminio (los de projects/bomberados_racor, escalados al diámetro), las lanzas, la devanadera de la de 25, el panel de bombeo
// de la autobomba con sus bocas y la toma de alimentación, el hidrante de columna y su llave.
import * as THREE from 'three';
import { makeRacor, makeAtado } from '../../bomberados_racor/web/racor_obj.js';
import { hS } from './calle.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const TAU = Math.PI * 2, UP = V(0, 1, 0);

// radio exterior (m) de cada diámetro nominal (mm), redonda (con agua) — y el factor de escala de su racor (el de 45 = 1)
export const RADIO = d => (d + 9) / 2000;
export const KR = d => d / 45;

// ------------------------------------------------------------------ MANGUERA: tubo de sección elíptica que se aplasta sin agua
// (la de 25 es semirrígida: siempre redonda). pts: [x, z] (en el suelo) o [x, y, z] (en el aire: el centro).
// P(s, L): presión 0 (plana) … 1 (redonda), s en m desde el principio. Los extremos (sobre la espiga del racor), redondos.
export class Manguera {
  constructor(mat, d, o = {}) {
    const NS = o.NS ?? 220, NR = o.NR ?? 14;
    this.NS = NS; this.NR = NR; this.d = d; this.semi = !!o.semi;
    const r = RADIO(d), k = KR(d);
    this.RH = r; this.RF_A = 1.55 * r; this.RF_B = 0.24 * r; this.RESP = 1.09 * r; this.ESP = 0.095 * k; this.ESP2 = 0.16 * k;
    const nv = NS * (NR + 1);
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.uv = new Float32Array(nv * 2);
    const idx = [];
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }   // caras hacia fuera
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = o.nombre || 'manguera';
    this.ini = { p: V(), d: V() }; this.fin = { p: V(), d: V() }; this.L = 0;
    this.cur = new THREE.CatmullRomCurve3([V(), V(1, 0, 0)], false, 'centripetal');
    this.dense = []; for (let i = 0; i < 420; i++) this.dense.push(V());
    this.acc = new Float32Array(420);
  }
  set(pts, P = () => 1, visible = null) {
    const C = pts.map(q => (q.isVector3 ? q.clone() : q.length === 2 ? V(q[0], hS(q[0], q[1]), q[1]) : V(q[0], q[1], q[2])));
    this.cur.points = C;
    const ND = this.dense.length, acc = this.acc;
    for (let i = 0; i < ND; i++) this.cur.getPoint(i / (ND - 1), this.dense[i]);
    acc[0] = 0; for (let i = 1; i < ND; i++) acc[i] = acc[i - 1] + this.dense[i].distanceTo(this.dense[i - 1]);
    const L = acc[ND - 1]; this.L = L;
    const Lv = visible == null ? L : cl(visible, 0.02, L);
    const NS = this.NS, NR = this.NR, c = V(), tg = V(), sd = V(), up = V(), prevS = V(1, 0, 0);
    let k = 0;
    const en = s => { while (k < ND - 2 && acc[k + 1] < s) k++; while (k > 0 && acc[k] > s) k--; const u = (s - acc[k]) / Math.max(1e-6, acc[k + 1] - acc[k]); return c.copy(this.dense[k]).lerp(this.dense[k + 1], cl(u)); };
    const P0 = this._P0 || (this._P0 = Array.from({ length: NS }, () => V()));
    for (let i = 0; i < NS; i++) P0[i].copy(en(Lv * i / (NS - 1)));
    for (let i = 0; i < NS; i++) {
      const s = Lv * i / (NS - 1), p = P0[i];
      tg.copy(P0[Math.min(NS - 1, i + 1)]).sub(P0[Math.max(0, i - 1)]); if (tg.lengthSq() < 1e-12) tg.set(1, 0, 0); tg.normalize();
      sd.crossVectors(tg, UP); if (sd.lengthSq() < 1e-6) sd.copy(prevS); sd.normalize(); prevS.copy(sd);
      up.crossVectors(sd, tg).normalize();
      const pp = this.semi ? 1 : cl(P(s, L)), r0 = Math.min(s, L - s);
      let a = mx(this.RF_A, this.RH, pp), b = mx(this.RF_B, this.RH, pp);
      if (r0 < this.ESP) { a = b = this.RESP; } else if (r0 < this.ESP2) { const kk = sm(this.ESP2, this.ESP, r0); a = mx(a, this.RESP, kk); b = mx(b, this.RESP, kk); }
      const g0 = hS(p.x, p.z), cy = Math.max(p.y, g0 + b);     // en el suelo, apoyada; en el aire, el centro de la curva
      for (let j = 0; j <= NR; j++) {
        const th = j / NR * TAU, co = Math.cos(th), si = Math.sin(th), o = (i * (NR + 1) + j);
        this.pos[o * 3] = p.x + sd.x * a * co + up.x * b * si; this.pos[o * 3 + 1] = cy + sd.y * a * co + up.y * b * si; this.pos[o * 3 + 2] = p.z + sd.z * a * co + up.z * b * si;
        let nx = sd.x * co / a + up.x * si / b, ny = sd.y * co / a + up.y * si / b, nz = sd.z * co / a + up.z * si / b; const ln = Math.hypot(nx, ny, nz) || 1;
        this.nor[o * 3] = nx / ln; this.nor[o * 3 + 1] = ny / ln; this.nor[o * 3 + 2] = nz / ln;
        this.uv[o * 2] = s * 3.2; this.uv[o * 2 + 1] = j / NR;
      }
      if (i === 0) { this.ini.p.set(p.x, cy, p.z); this.ini.d.copy(tg).negate(); }
      if (i === NS - 1) { this.fin.p.set(p.x, cy, p.z); this.fin.d.copy(tg); }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.attributes.uv.needsUpdate = true;
    return this;
  }
  // punto a s m del principio (en la curva de control)
  punto(s) { const ND = this.dense.length; for (let i = 1; i < ND; i++) if (this.acc[i] >= s) return this.dense[i - 1].clone().lerp(this.dense[i], (s - this.acc[i - 1]) / Math.max(1e-6, this.acc[i] - this.acc[i - 1])); return this.dense[ND - 1].clone(); }
}

// ------------------------------------------------------------------ racores Barcelona (un solo aluminio para todos)
let ALU = null;
export function racor(d = 45, atado = true) {
  const r = makeRacor({ alu: ALU || undefined }); if (!ALU) ALU = r.userData.alu;
  const G = new THREE.Group(); G.add(r); r.scale.setScalar(KR(d)); G.userData.k = KR(d);
  if (atado) { const a = makeAtado(); a.scale.setScalar(KR(d)); G.add(a); }
  return G;
}
// el racor de una punta: la cara mira hacia fuera (d), un poco más allá del final del tubo; giro sobre su eje
const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4();
export function orientaRacor(Rc, p, d, giro = 0) {
  const z = d.clone().normalize(), x = new THREE.Vector3().crossVectors(UP, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  _m4.makeBasis(x, y, z); Rc.quaternion.setFromRotationMatrix(_m4).multiply(_q.setFromAxisAngle(V(0, 0, 1), Math.PI / 2 + giro));
  Rc.position.copy(p).addScaledVector(z, 0.05 * (Rc.userData.k || 1));
}
export const GB = Math.PI / 3;

// ------------------------------------------------------------------ la lanza (eje +Z hacia delante); esc 1 = la de 45/38
export function makeLanza(esc = 1, color = 0xa01812) {
  const G = new THREE.Group(); G.name = 'lanza';
  const al = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.85, roughness: 0.35 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
  const rojo = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.2 });
  const cyl = (r1, r2, l, m, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 24).rotateX(Math.PI / 2), m); c.position.z = z; c.castShadow = true; G.add(c); return c; };
  cyl(0.026, 0.028, 0.2, al, 0.0); cyl(0.032, 0.03, 0.06, rojo, 0.12); cyl(0.05, 0.046, 0.075, goma, 0.185); cyl(0.03, 0.03, 0.05, al, -0.12);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.13, 0.045), goma); grip.position.set(0, -0.075, -0.06); grip.rotation.x = 0.25; grip.castShadow = true; G.add(grip);
  const pal = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 24, Math.PI), rojo); pal.position.set(0, 0.0, 0.02); pal.rotation.set(0, Math.PI / 2, 0); G.add(pal);
  G.scale.setScalar(esc);
  G.userData = { punta: V(0, 0, 0.225), cola: V(0, 0, -0.145), grip: V(0, -0.1, -0.06), delante: V(0, 0, 0.12) };
  return G;
}

// ------------------------------------------------------------------ la devanadera de la de 25 (detrás, encima del panel)
// tambor con eje a lo largo de Z (marco de la autobomba); la manguera enrollada es un cilindro con surcos; gira al tirar
function texSurcos() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 16, 128);
  for (let y = 0; y < 128; y += 16) { const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#5a5a5a'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#5a5a5a'); x.fillStyle = g; x.fillRect(0, y, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeDevanadera(matManguera) {
  const G = new THREE.Group(), giro = new THREE.Group(); G.add(giro);
  const alu = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.38 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xa3110e, roughness: 0.4, metalness: 0.2 });
  const add = (geo, m, padre, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  for (const z of [-0.36, 0.36]) add(new THREE.CylinderGeometry(0.43, 0.43, 0.025, 40).rotateX(Math.PI / 2), rojo, giro, 0, 0, z);
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.72, 24).rotateX(Math.PI / 2), alu, giro);
  for (let k = 0; k < 6; k++) { const b = add(new THREE.BoxGeometry(0.03, 0.4, 0.03), alu, giro, 0, 0, 0.37); b.rotation.z = k * Math.PI / 3; b.position.set(0, 0, 0.375); }
  const s = texSurcos(); s.repeat.set(1, 6);
  const mm = matManguera.clone(); mm.map = s; mm.needsUpdate = true;
  const rollo = add(new THREE.CylinderGeometry(1, 1, 0.68, 40, 1, false).rotateX(Math.PI / 2), mm, giro);
  // soportes (dos placas) y el eje
  for (const z of [-0.42, 0.42]) add(new THREE.BoxGeometry(0.12, 0.62, 0.025), alu, G, 0.08, -0.22, z);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 12).rotateX(Math.PI / 2), alu, G);
  // el rodillo guía por donde sale la manguera (abajo, hacia fuera = −X del marco de la autobomba)
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 16).rotateX(Math.PI / 2), alu, G, -0.2, -0.47, 0);
  return { G, giro, rollo, radio: Lres => Math.sqrt(0.16 * 0.16 + Math.max(0, Lres) * 0.034 * 0.034 / 0.68 * 1.6) };
}

// ------------------------------------------------------------------ el panel de bombeo (detrás de la autobomba) y sus bocas
// marco de la autobomba: largo en X (morro a +X), la trasera en x = −4,25. BOCA[0]: lado −Z del marco; BOCA[1]: lado +Z.
export const BOCA = [V(-4.50, 0.95, -0.72), V(-4.50, 0.95, 0.72)];
export const TOMA = V(1.6, 1.25, -1.36);      // la toma de alimentación (70) en el costado −Z del marco, entre la última persiana y la cabina
export function panelBombeo(A) {
  const alu = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.38 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xb5150f, roughness: 0.4, metalness: 0.2 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.35 });
  const add3 = (geo, m, padre, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  add3(new THREE.BoxGeometry(0.05, 1.25, 2.2), alu, A, -4.28, 1.38, 0);
  for (const z of [-0.45, 0.0, 0.45]) { add3(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 32).rotateZ(Math.PI / 2), negro, A, -4.32, 1.78, z); const f = add3(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 32).rotateZ(Math.PI / 2), blanco, A, -4.338, 1.78, z); f.castShadow = false; }
  add3(new THREE.BoxGeometry(0.04, 0.18, 0.5), negro, A, -4.32, 1.5, 0);
  const R = [];
  for (const b of BOCA) {
    add3(new THREE.CylinderGeometry(0.042, 0.042, 0.13, 24).rotateZ(Math.PI / 2), alu, A, -4.36, b.y, b.z);
    const v = add3(new THREE.BoxGeometry(0.03, 0.2, 0.035), rojo, A, -4.34, b.y + 0.12, b.z); v.name = 'llave';
    const r = racor(45, false); r.name = 'racor_boca'; orientaRacor(r, V(), V(-1, 0, 0), GB); r.position.copy(b); A.add(r); R.push(r);
  }
  // la toma de alimentación de 70 en el costado (con su llave)
  add3(new THREE.BoxGeometry(0.34, 0.34, 0.05), alu, A, TOMA.x, TOMA.y, -1.272);
  add3(new THREE.CylinderGeometry(0.052, 0.052, 0.1, 24).rotateX(Math.PI / 2), alu, A, TOMA.x, TOMA.y, -1.30);
  add3(new THREE.BoxGeometry(0.04, 0.22, 0.03), rojo, A, TOMA.x + 0.12, TOMA.y + 0.08, -1.32);
  const rt = racor(70, false); orientaRacor(rt, V(), V(0, 0, -1), GB); rt.position.copy(TOMA); A.add(rt);
  return R;
}

// ------------------------------------------------------------------ el hidrante de columna (rojo) y su llave en T
// la salida de 70 que se usa mira a −Z (a la calzada); las otras dos, con tapa, a los lados. Marco del hidrante: el suelo en y = 0.
export function makeHidrante() {
  const G = new THREE.Group();
  const rojo = new THREE.MeshStandardMaterial({ color: 0xb8150f, roughness: 0.5, metalness: 0.25 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x3a3b3d, roughness: 0.6, metalness: 0.5 });
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  add(new THREE.CylinderGeometry(0.17, 0.19, 0.05, 32), hierro, 0, 0.025, 0);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; add(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8), hierro, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15); }
  add(new THREE.CylinderGeometry(0.115, 0.125, 0.62, 32), rojo, 0, 0.36, 0);
  add(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 32), rojo, 0, 0.69, 0);
  add(new THREE.CylinderGeometry(0.12, 0.135, 0.1, 32), rojo, 0, 0.765, 0);
  add(new THREE.SphereGeometry(0.12, 24, 12, 0, TAU, 0, Math.PI / 2), rojo, 0, 0.815, 0);
  const tuerca = add(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 5), hierro, 0, 0.955, 0);
  const salidas = [];
  for (const [dx, dz, usada] of [[0, -1, true], [1, 0, false], [-1, 0, false]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 24).rotateX(Math.PI / 2), rojo);
    b.position.set(dx * 0.15, 0.52, dz * 0.15); b.rotation.y = Math.atan2(dx, dz); b.castShadow = true; G.add(b);
    const cara = V(dx * 0.215, 0.52, dz * 0.215), d = V(dx, 0, dz);
    const r = racor(70, false); orientaRacor(r, cara.clone().addScaledVector(d, -0.05 * KR(70)), d, GB); G.add(r);
    if (!usada) { const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24).rotateX(Math.PI / 2), hierro); tapa.position.copy(cara).addScaledVector(d, 0.07); tapa.rotation.y = Math.atan2(dx, dz); tapa.castShadow = true; G.add(tapa); }
    salidas.push({ cara, d });
  }
  G.userData = { salida: salidas[0], tuerca: V(0, 0.985, 0) };
  return { G, salida: salidas[0], tuerca };
}
export function makeLlave() {
  const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 0.8, roughness: 0.4 });
  const add = (geo, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
  add(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 16), 0, 0.045, 0);          // el vaso (encaja en la tuerca)
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 10), 0, 0.2, 0);            // la barra
  add(new THREE.CylinderGeometry(0.013, 0.013, 0.5, 10).rotateZ(Math.PI / 2), 0, 0.33, 0);   // la cruceta (4 brazos de 0,25)
  add(new THREE.CylinderGeometry(0.013, 0.013, 0.5, 10).rotateX(Math.PI / 2), 0, 0.33, 0);
  return G;     // el origen, en la boca del vaso; la cruceta a 0,33 m
}
