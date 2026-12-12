// «¿Qué punta va con cuál?» — el RACOR BARCELONA (Adrián, Élite Bomberos), 12 dic. Escena REALISTA de día en un polígono
// industrial: una nave arde (llamas por el portón, humo negro); la autobomba, en la calle, da agua a una línea de 45 mm que
// llega a un bombero que ataca el fuego con la lanza. A mitad de la línea REVIENTA un tramo: el agua sale de lado, la
// manguera de después se aplasta y el chorro de la lanza se cae delante del fuego. Otro bombero llega con un rollo nuevo y lo
// tira (se desenrolla). La lupa (render 3D aparte, en un círculo): las dos puntas son iguales (racor simétrico, tres garras a
// 120°), se enfrentan, giran y se enganchan. Vuelve el agua y el chorro se levanta. Llega una autobomba de otro pueblo y su
// manguera llega hasta la nuestra con un «?». Curiosos con el móvil tras la cinta. Sin desenfoque, sin estelas, sin brillos;
// la cámara no para (una sola curva suave) y no se acerca a menos de 2,5 m de nadie. Todo es función pura de t.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { makeFuegoCasa } from './fuego_casa.js';
import { makeAgua } from './agua.js';
import { makeRacor, makeAtado, RAC } from './racor_obj.js';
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
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const UP = V(0, 1, 0), TAU = Math.PI * 2, GRAV = 9.81;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.95 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 900);
scene.add(cam);

// ------------------------------------------------------------------ el mundo
// Marco: la calle a lo largo de X (calzada |z| < 4, bordillos de 12 cm, aceras hasta |z| = 6). En −Z, la parcela de la nave
// (hormigón, a la altura de la acera) y la nave que arde: fachada en z = −14, portón de 5 m (x −6…−1). La autobomba, en el
// carril de la nave (z = −1,8), morro a +X; su panel de bombeo, detrás (x = 6,75). La línea: tramo 1 (autobomba → J1),
// tramo 2 (J1 → J2, el que revienta) y tramo 3 (J2 → la lanza del bombero B1, a 4,7 m del portón).
const ACERA = 0.12, ZF = -14;
const hS = (x, z) => { const a = Math.abs(z); return a < 4 ? ACERA * sm(3.78, 4.0, a) : ACERA; };   // suelo (con la manguera que «cuelga» del bordillo)
const hR = (x, z) => (Math.abs(z) < 4 ? 0 : ACERA);                                                // suelo real (para personas y objetos)
let E, AB, AB2, B1, B2, B3, B4, F = null, W = null, LANZA = null;
const CUR = [], OTROS = [];
let AZUL = [], AZUL2 = [], LUZAZUL = null, LUZAZUL2 = null;
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
const add3 = (geo, m, padre, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
function caja(w, h, d, m, x, y, z, uvm = 0, padre = scene) { const g = new THREE.BoxGeometry(w, h, d); if (uvm) R.uvMundo(g, uvm); return add3(g, m, padre, x, y, z); }
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }

// ------------------------------------------------------------------ cintas y postes (de cabrestante_real.js)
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

// ------------------------------------------------------------------ la lanza (de perro_real.js): eje +Z hacia delante
function makeLanza() {
  const G = new THREE.Group(); G.name = 'lanza';
  const al = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.85, roughness: 0.35 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xa01812, roughness: 0.45, metalness: 0.2 });
  const cyl = (r1, r2, l, m, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 24).rotateX(Math.PI / 2), m); c.position.z = z; c.castShadow = true; G.add(c); return c; };
  cyl(0.026, 0.028, 0.2, al, 0.0); cyl(0.032, 0.03, 0.06, rojo, 0.12); cyl(0.05, 0.046, 0.075, goma, 0.185); cyl(0.03, 0.03, 0.05, al, -0.12);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.13, 0.045), goma); grip.position.set(0, -0.075, -0.06); grip.rotation.x = 0.25; grip.castShadow = true; G.add(grip);
  const pal = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 24, Math.PI), rojo); pal.position.set(0, 0.0, 0.02); pal.rotation.set(0, Math.PI / 2, 0); G.add(pal);
  G.userData = { punta: V(0, 0, 0.225), cola: V(0, 0, -0.145) };
  return G;
}

// ------------------------------------------------------------------ MANGUERA: tubo de sección elíptica que se aplasta sin agua
// puntos de control: [x, z] (en el suelo) o [x, y, z] (en el aire: el centro). presion(s) 0 (plana) … 1 (redonda), s en m.
// Los primeros/últimos 9 cm (sobre la espiga del racor) siempre redondos. Se puede mostrar solo hasta «visible» m (rollo).
const RH = 0.0272, RF_A = 0.041, RF_B = 0.0065, RESP = 0.0296;
class Manguera {
  constructor(mat, NS = 200, NR = 14, nombre = 'manguera') {
    this.NS = NS; this.NR = NR;
    const nv = NS * (NR + 1);
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.uv = new Float32Array(nv * 2);
    const idx = [];
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = nombre;
    this.ini = { p: V(), d: V() }; this.fin = { p: V(), d: V() }; this.L = 0;
    this.cur = new THREE.CatmullRomCurve3([V(), V(1, 0, 0)], false, 'centripetal');
    this.dense = []; for (let i = 0; i < 360; i++) this.dense.push(V());
  }
  // pts: puntos de control; P(s, L) presión; visible: m desplegados desde el principio (null: todo)
  set(pts, P, visible = null) {
    const C = pts.map(q => (q.length === 2 ? V(q[0], hS(q[0], q[1]), q[1]) : V(q[0], q[1], q[2])));
    const aire = pts.map(q => q.length === 3);
    this.cur.points = C;
    const ND = this.dense.length;
    for (let i = 0; i < ND; i++) this.cur.getPoint(i / (ND - 1), this.dense[i]);
    const acc = [0]; for (let i = 1; i < ND; i++) acc.push(acc[i - 1] + this.dense[i].distanceTo(this.dense[i - 1]));
    const L = acc[ND - 1]; this.L = L;
    const Lv = visible == null ? L : cl(visible, 0.02, L);
    const NS = this.NS, NR = this.NR, c = V(), tg = V(), sd = V(), up = V(), prevS = V(1, 0, 0);
    let k = 0;
    const en = s => { while (k < ND - 2 && acc[k + 1] < s) k++; while (k > 0 && acc[k] > s) k--; const u = (s - acc[k]) / Math.max(1e-6, acc[k + 1] - acc[k]); return c.copy(this.dense[k]).lerp(this.dense[k + 1], cl(u)); };
    const P0 = [];
    for (let i = 0; i < NS; i++) { const s = Lv * i / (NS - 1); P0.push(en(s).clone()); }
    for (let i = 0; i < NS; i++) {
      const s = Lv * i / (NS - 1), p = P0[i];
      tg.copy(P0[Math.min(NS - 1, i + 1)]).sub(P0[Math.max(0, i - 1)]); if (tg.lengthSq() < 1e-12) tg.set(1, 0, 0); tg.normalize();
      sd.crossVectors(tg, UP); if (sd.lengthSq() < 1e-6) sd.copy(prevS); sd.normalize(); prevS.copy(sd);
      up.crossVectors(sd, tg).normalize();
      const pp = cl(P(s, L)), esp = Math.min(s, L - s) < 0.095 ? 1 : 0;
      let a = mx(RF_A, RH, pp), b = mx(RF_B, RH, pp);
      if (esp) { a = b = RESP; } else { const r0 = Math.min(s, L - s); if (r0 < 0.16) { const kk = sm(0.16, 0.095, r0); a = mx(a, RESP, kk); b = mx(b, RESP, kk); } }
      // en el suelo: apoyada (el centro, a b del suelo); en el aire, el centro de la curva
      const g0 = hS(p.x, p.z), cy = Math.max(p.y + (p.y < g0 + 0.03 ? b : 0), g0 + b);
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
    g.computeBoundingSphere();
    return this;
  }
  punto(s) { const ND = this.dense.length; let acc = 0; for (let i = 1; i < ND; i++) { const d = this.dense[i].distanceTo(this.dense[i - 1]); if (acc + d >= s) return this.dense[i - 1].clone().lerp(this.dense[i], (s - acc) / d); acc += d; } return this.dense[ND - 1].clone(); }
}
// el racor de una punta de manguera: la cara mira hacia fuera (d), 5 cm más allá del final del tubo
const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4();
function orientaRacor(Rc, p, d, giro = 0, alzar = 0) {
  const z = d.clone().normalize(), x = new THREE.Vector3().crossVectors(UP, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  _m4.makeBasis(x, y, z); Rc.quaternion.setFromRotationMatrix(_m4).multiply(_q.setFromAxisAngle(V(0, 0, 1), Math.PI / 2 + giro));
  Rc.position.copy(p).addScaledVector(z, 0.05); Rc.position.y += alzar;
}

// ------------------------------------------------------------------ el panel de bombeo (detrás de la autobomba) y sus bocas
const BOCA = [V(-4.50, 0.95, -0.72), V(-4.50, 0.95, 0.72)];    // cara del racor fijo de cada boca (marco de la autobomba)
function panelBombeo(A) {
  const alu = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.38 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xb5150f, roughness: 0.4, metalness: 0.2 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.35 });
  caja(0.05, 1.25, 2.2, alu, -4.28, 1.38, 0, 0, A);
  for (const z of [-0.45, 0.0, 0.45]) { const m = add3(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 32).rotateZ(Math.PI / 2), negro, A, -4.32, 1.78, z); const f = add3(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 32).rotateZ(Math.PI / 2), blanco, A, -4.338, 1.78, z); f.castShadow = false; void m; }
  caja(0.04, 0.18, 0.5, negro, -4.32, 1.5, 0, 0, A);
  for (const b of BOCA) {
    add3(new THREE.CylinderGeometry(0.042, 0.042, 0.13, 24).rotateZ(Math.PI / 2), alu, A, -4.36, b.y, b.z);
    const v = add3(new THREE.BoxGeometry(0.03, 0.2, 0.035), rojo, A, -4.34, b.y + 0.12, b.z); v.name = 'llave';
    const r = makeRacor(); r.name = 'racor_boca'; orientaRacor(r, V(0, 0, 0), V(-1, 0, 0)); r.position.set(b.x, b.y, b.z); A.add(r);
  }
}

// ------------------------------------------------------------------ build
let HUECOS = [];
async function build() {
  E = await R.entorno(renderer, scene, { hdri: 'kloofendal_48d_partly_cloudy', rotacion: ROT_SOL, sombraTam: 56 });
  E.seguir(V(0, 0, -6));
  scene.fog = new THREE.FogExp2(0xc4cdd6, 0.0028);
  await R.cargarCuerpos();
  // ---- suelos: calzada, bordillos, aceras, la parcela de la nave (hormigón) y las de enfrente
  const asf = R.pbr('asfalto', { rep: [1, 1], color: 0x8a8a88, rough: 0.82 });
  plano(400, 8, asf, 0, 0, 0, 3.5);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (let xx = -198; xx < 200; xx += 9) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.12).rotateX(-Math.PI / 2), pint); p.position.set(xx, 0.002, 0); p.receiveShadow = true; scene.add(p); }
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xc9c6bf });
  for (const s of [-1, 1]) caja(400, ACERA, 0.16, bord, 0, ACERA / 2, s * 4.08, 0.6);
  const acera = R.pbr('acera', { rep: [1, 1], color: 0xd8d4cc });
  plano(400, 1.84, acera, 0, ACERA, -5.08, 1.2); plano(400, 1.84, acera, 0, ACERA, 5.08, 1.2);
  const horm = R.pbr('hormigon', { rep: [1, 1], color: 0xb9b6ae });
  plano(400, 40, horm, 0, ACERA, -26, 3.0); plano(400, 40, horm, 0, ACERA, 26, 3.0);
  // juntas de dilatación del hormigón (líneas oscuras finas)
  const junta = new THREE.MeshStandardMaterial({ color: 0x55534f, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (let xx = -40; xx <= 40; xx += 5) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 7.9).rotateX(-Math.PI / 2), junta); p.position.set(xx, ACERA + 0.002, -10.05); p.receiveShadow = true; scene.add(p); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(80, 0.025).rotateX(-Math.PI / 2), junta); p.position.set(0, ACERA + 0.002, -6.02); scene.add(p); }
  // ---- la NAVE que arde
  const chapa = R.pbr('chapa', { sinColor: true, color: 0xd6d3ca, rough: 0.6, metal: 0.55, rep: [1, 1], normal: 0.9 });
  const zocalo = R.pbr('hormigon', { rep: [1, 1], color: 0xa9a59c });
  const T0 = 0.25, Y0 = ACERA, YA = 7.6;
  const muro = (x0, x1, y0, y1) => { const w = x1 - x0, h = y1 - y0; const g = R.uvMundo(new THREE.BoxGeometry(w, h, T0), 1.0); return add3(g, chapa, scene, (x0 + x1) / 2, (y0 + y1) / 2, ZF - T0 / 2); };
  muro(-12, -6, Y0, YA); muro(-6, -1, 4.72, YA); muro(-1, 5.4, Y0, YA); muro(5.4, 8.0, Y0, 5.3); muro(5.4, 8.0, 6.3, YA); muro(8.0, 12, Y0, YA);
  for (const [x0, x1] of [[-12, -6.25], [-0.75, 12]]) caja(x1 - x0, 1.1, 0.08, zocalo, (x0 + x1) / 2, Y0 + 0.55, ZF + 0.04, 1.2);
  // laterales y trasera (cajas), tejado a dos aguas (cumbrera a lo largo de X) y canalón
  caja(0.25, YA, 30, chapa, -12.125, YA / 2, ZF - 15, 1.0); caja(0.25, YA, 30, chapa, 12.125, YA / 2, ZF - 15, 1.0);
  const tejM = R.pbr('chapa', { sinColor: true, color: 0x8f9499, rough: 0.55, metal: 0.6, rep: [1, 1], normal: 0.9 });
  { const Lr = Math.hypot(15, 1.8), g = R.uvMundo(new THREE.BoxGeometry(24.8, 0.08, Lr), 1.0); for (const s of [1, -1]) { const m = add3(g, tejM, scene, 0, (YA + 9.4) / 2, ZF - 7.5 - (s < 0 ? 15 : 0)); m.rotation.x = s * Math.atan2(1.8, 15); } }
  caja(24.8, 0.18, 0.2, new THREE.MeshStandardMaterial({ color: 0x9da2a6, metalness: 0.6, roughness: 0.45 }), 0, YA - 0.05, ZF + 0.1);
  // el portón: marco de acero y la puerta seccional enrollada arriba; ventanas en tira (cristal oscuro)
  const acero = new THREE.MeshStandardMaterial({ color: 0x3a3d41, metalness: 0.6, roughness: 0.5 });
  caja(0.18, 4.66, 0.3, acero, -6.09, Y0 + 2.33, ZF + 0.02); caja(0.18, 4.66, 0.3, acero, -0.91, Y0 + 2.33, ZF + 0.02); caja(5.36, 0.2, 0.3, acero, -3.5, 4.72, ZF + 0.02);
  const lamas = R.pbr('chapa', { sinColor: true, color: 0x6f7377, rough: 0.5, metal: 0.6, rep: [1, 1] });
  caja(5.0, 0.55, 0.32, lamas, -3.5, 4.38, ZF - 0.3, 0.5);
  const vid = new THREE.MeshPhysicalMaterial({ color: 0x1b2229, roughness: 0.08, metalness: 0.2, clearcoat: 1 });
  for (const [x0, x1] of [[-10.6, -7.4], [-0.2, 2.6], [2.9, 4.9], [8.6, 11.4]]) { caja(x1 - x0, 1.0, 0.04, vid, (x0 + x1) / 2, 5.8, ZF + 0.03); caja(x1 - x0 + 0.1, 0.06, 0.08, acero, (x0 + x1) / 2, 5.27, ZF + 0.05); }
  caja(2.7, 0.06, 0.08, acero, 6.7, 5.27, ZF + 0.05);
  // puerta de personal (cerrada) y una placa en blanco
  caja(1.0, 2.15, 0.06, new THREE.MeshStandardMaterial({ color: 0x6d7378, metalness: 0.5, roughness: 0.5 }), 1.6, Y0 + 1.075, ZF + 0.03);
  // dentro: oscuro (lo que se ve por el portón y por la ventana rota)
  const negroDentro = new THREE.MeshStandardMaterial({ color: 0x0f0e0d, roughness: 1, side: THREE.BackSide });
  add3(new THREE.BoxGeometry(9, 6.6, 9), negroDentro, scene, -3.5, Y0 + 3.3, ZF - 0.25 - 4.5).castShadow = false;
  add3(new THREE.BoxGeometry(3.6, 2.6, 3.2), negroDentro, scene, 6.7, 5.8, ZF - 0.25 - 1.6).castShadow = false;
  { const s = R.pbr('hormigon', { rep: [1, 1], color: 0x2a2826 }); const p = plano(8.6, 8.6, s, -3.5, Y0 + 0.005, ZF - 4.6, 2); void p; }
  HUECOS = [
    { nombre: 'porton', centro: V(-3.5, Y0 + 2.3, ZF), normal: V(0, 0, 1), w: 5.0, h: 4.6, tipo: 'llamas', suelo: Y0, techo: 6.2, fondo: 8.4, ancho: 8.0 },
    { nombre: 'ventana', centro: V(6.7, 5.8, ZF), normal: V(0, 0, 1), w: 2.6, h: 1.0, tipo: 'humo', suelo: 4.55, techo: 2.4, fondo: 3.0, ancho: 3.4 },
  ];
  // ---- naves vecinas (cerradas) y las de enfrente
  const nave = (x0, x1, zf, alto, col, fondo = 30) => {
    const m = R.pbr('chapa', { sinColor: true, color: col, rough: 0.6, metal: 0.5, rep: [1, 1], normal: 0.9 });
    const s = Math.sign(zf); const g = R.uvMundo(new THREE.BoxGeometry(x1 - x0, alto, fondo), 1.0);
    add3(g, m, scene, (x0 + x1) / 2, ACERA + alto / 2, zf - s * fondo / 2);
    return m;
  };
  nave(-44, -12.6, -15.5, 8.6, 0x8a9aae); nave(12.6, 44, -14.5, 7.0, 0xcfc2a2);
  nave(-50, -8, 18, 9.0, 0xc8ccd0); nave(-7.5, 22, 17, 7.5, 0xa8b0a0); nave(22.5, 60, 18.5, 8.0, 0xd5cdbb);
  for (const [x, zf, col] of [[-28, -15.5, 0x4a5058], [26, -14.5, 0x55595e]]) caja(4.6, 4.4, 0.06, new THREE.MeshStandardMaterial({ color: col, metalness: 0.5, roughness: 0.5 }), x, ACERA + 2.2, zf + 0.03);
  // ---- la autobomba (y su panel de bombeo), con las luces
  AB = R.autobomba({ luces: true }); AB.position.set(11, 0, -1.8); scene.add(AB);
  AB.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL.push(o.material); } });
  AB.traverse(o => { if (o.isMesh && Math.abs(o.position.x - 4.27) < 0.01 && Math.abs(o.position.y - 0.95) < 0.01) o.material = new THREE.MeshStandardMaterial({ color: 0x3a3c3f, roughness: 0.45, metalness: 0.5 }); });
  panelBombeo(AB); AB.updateMatrixWorld(true);
  LUZAZUL = new THREE.PointLight(0x3a66ff, 0, 16, 2); LUZAZUL.position.copy(AB.localToWorld(V(3.75, 3.2, 0))); scene.add(LUZAZUL);
  // la de OTRO PUEBLO (otro color, sin rótulos): llega por el carril de enfrente
  AB2 = R.autobomba({ luces: true, color: 0xd99a12 }); AB2.position.set(-60, 0, 1.8); scene.add(AB2);
  AB2.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0x2a5cff) { o.material = o.material.clone(); AZUL2.push(o.material); } });
  AB2.traverse(o => { if (o.isMesh && Math.abs(o.position.x - 4.27) < 0.01 && Math.abs(o.position.y - 0.95) < 0.01) o.material = new THREE.MeshStandardMaterial({ color: 0x3a3c3f, roughness: 0.45, metalness: 0.5 }); });
  { const alu = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.38 }); caja(1.1, 0.9, 0.05, alu, 1.2, 1.3, -1.278, 0, AB2);
    add3(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 24).rotateX(Math.PI / 2), alu, AB2, BOCA2.x, BOCA2.y, -1.31); }
  LUZAZUL2 = new THREE.PointLight(0x3a66ff, 0, 16, 2); AB2.add(LUZAZUL2); LUZAZUL2.position.set(3.75, 3.2, 0);
  // ---- mobiliario: farolas, hidrante, armario de la luz; coches aparcados en las parcelas
  try {
    const farola = await R.objeto('street_lamp_01');
    for (const [x, z] of [[-9.5, -5.75], [13.5, -5.75], [-2, 5.75], [20, 5.75]]) { const f = farola.clone(); f.position.set(x, ACERA, z); scene.add(f); }
    const hid = await R.objeto('fire_hydrant'); const h = hid.clone(); h.position.set(8.2, ACERA, -5.3); scene.add(h);
    const ca = await R.objeto('utility_box_01'); const c2 = ca.clone(); c2.position.set(-14.2, ACERA, -5.5); scene.add(c2);
  } catch (e) { console.log('aviso: objetos', e); }
  for (const [x, z, ry, col] of [[-21, -10.5, 0.15, 0xd8d8d4], [17.5, -10.2, Math.PI - 0.1, 0x2f4f6f], [-26.5, 10.5, Math.PI, 0x7c1f1c]]) {
    const o = makeEV(R, { color: col, hoodAngle: 0, damage: false, shards: false, hazards: false }); o.G.position.set(x, hR(x, z), z); o.G.rotation.y = ry; scene.add(o.G);
  }
  // ---- el fuego (portón y ventana rota)
  F = makeFuegoCasa(R, { scene, renderer, huecos: HUECOS, viento: V(1.3, 0, -0.5), seed: 5, humo: 1, tejado: { alero: 7.6, cumbrera: 9.4, vuelo: 0.3 }, planta: { x0: -12, x1: 12, z0: -44, z1: ZF }, resVol: 0.5 });
  // ---- el agua
  W = makeAgua({ scene, renderer, nGotas: 4200, nPuffs: 420, nChorros: 12, nCharcos: 8 });
  // ---- las personas
  B1 = R.bombero({ traje: 'marino', cuerpo: 'hombre_alto', era: true }); B1.G.position.set(PB1.x, ACERA, PB1.z); scene.add(B1.G); mirar(B1, OBJ.x, OBJ.z);
  B2 = R.bombero({ traje: 'marino', cuerpo: 'hombre_ancho' }); scene.add(B2.G);
  B3 = R.bombero({ traje: 'marino', cuerpo: 'hombre' }); B3.G.position.set(5.95, 0, -2.0); scene.add(B3.G); B3.G.rotation.y = Math.PI / 2;
  B3.posar('sujetar', { manos: V(0, 1.05, 0.55), ancho: 0.5, cabeza: [0.1, 0.1] });
  B4 = R.bombero({ traje: 'marino', cuerpo: 'hombre', era: true }); B4.G.position.set(PB4.x, ACERA, PB4.z); scene.add(B4.G); mirar(B4, J2.x, J2.z);
  B4.posar('agachado', { manos: V(0, 0.25, 0.55), cabeza: [0, 0.25] });
  // la lanza en las manos de B1 (mano derecha atrás, en la empuñadura; la izquierda delante)
  LANZA = makeLanza(); scene.add(LANZA);
  poseLanza();
  // ---- mangueras y racores
  const roja = R.pbr('tela_traje', { color: 0xb2261c, rough: 0.82, rep: [1, 1], normal: 0.6 });
  const blanca = R.pbr('tela_traje', { color: 0xe6e1d4, rough: 0.82, rep: [1, 1], normal: 0.6 });
  for (const k of ['T1', 'T2', 'T2n', 'T3', 'RES']) { M[k] = new Manguera(roja, k === 'RES' ? 90 : 200, 14, 'manguera_' + k); scene.add(M[k].mesh); }
  M.BL = new Manguera(blanca, 200, 14, 'manguera_otro'); scene.add(M.BL.mesh);
  for (const k of ['T1a', 'T1b', 'T2a', 'T2b', 'T2na', 'T2nb', 'T3a', 'T3b', 'RESa', 'RESb', 'BLb', 'LZ']) { const r = makeRacor(); r.name = 'racor_' + k; scene.add(r); RC[k] = r;
    if (!/LZ/.test(k)) { const a = makeAtado(); r.add(a); } }
  ROLLO = makeRollo(roja); scene.add(ROLLO.G); ROLLO2 = makeRollo(blanca); scene.add(ROLLO2.G);
  // ---- cintas y curiosos (con el móvil): a la izquierda, a la derecha (tras la autobomba) y enfrente
  cordon([V(-7.4, ACERA, -4.15), V(-7.4, ACERA, -6.0), V(-7.6, ACERA, -9.0), V(-7.8, ACERA, -12.6)]);
  cordon([V(16.2, ACERA, -4.15), V(16.2, ACERA, -6.0), V(16.0, ACERA, -9.0)]);
  cordon([V(-6.5, ACERA, 4.2), V(-2.5, ACERA, 4.2), V(1.5, ACERA, 4.2)]);
  const C = [[61, 'movil', -8.3, -4.75], [62, 'brazos_cruzados', -8.9, -5.7], [63, 'movil', -9.7, -4.9], [64, 'manos_boca', -10.4, -6.0], [65, 'señalando', -11.2, -5.0], [66, 'movil', -12.0, -5.9],
    [67, 'movil', -8.6, -7.6], [68, 'manos_bolsillos', -9.4, -8.4],
    [70, 'movil', 17.0, -4.8], [71, 'manos_bolsillos', 17.7, -5.7], [72, 'movil', 18.5, -5.0],
    [74, 'movil', -5.6, 4.9], [75, 'brazos_cruzados', -4.6, 5.6], [76, 'movil', -3.4, 5.0], [77, 'señalando', -1.9, 5.5], [78, 'movil', -0.5, 5.0]];
  const foco = V(-3.5, 2.0, ZF);
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, hR(px, pz), pz); mirar(c, foco.x + 0.5 * ((s % 3) - 1), foco.z);
    const dd = V(foco.x - px, 0.3, foco.z - pz).normalize(); c.G.updateMatrixWorld(true); dd.applyQuaternion(c.G.quaternion.clone().invert());
    c.posar(pose, { hacia: pose === 'señalando' ? dd : V(0.2, -0.15, 1), cabeza: [0.1 * ((s % 3) - 1), 0.08] }); scene.add(c.G); CUR.push(c);
  }
}

// ------------------------------------------------------------------ dónde está cada cosa (planta)
const ROT_SOL = window.ROT_SOL ?? 2.35;
const OBJ = V(-3.5, ACERA + 1.7, ZF - 0.4);        // adonde apunta la lanza (dentro del portón)
const PB1 = V(-2.7, ACERA, -9.5), PB4 = V(-2.1, ACERA, -8.05);
const J1 = V(2.4, ACERA, -6.5), J2 = V(-1.3, ACERA, -8.3);
const DJ1 = V(-0.82, 0, -0.57).normalize(), DJ2 = V(-0.7, 0, -0.71).normalize();   // sentido del agua en cada unión
const ALT_J = 0.049;                                // altura del eje de los racores acoplados sobre el suelo
const NRM = V(-0.44, 0, 0.9).normalize();            // de lado del tramo 2, hacia la calle
const BOCA2 = V(1.2, 1.0, -1.25);                    // la boca de la otra autobomba (su marco; lado −Z)
const M = {}, RC = {};
let ROLLO, ROLLO2;

// los puntos de cada tramo (planta [x, z] o aire [x, y, z])
const fj = (J, D, s) => [J.x - D.x * s, J.z - D.z * s];           // antes de la unión (s m), sobre el suelo
const fja = (J, D, s, h) => [J.x - D.x * s, J.y + h, J.z - D.z * s]; // antes de la unión, en el aire
function ptsT1() {
  const b = AB.localToWorld(BOCA[0].clone()); const o = b.clone().add(V(-0.05, 0, 0));
  return [[o.x, o.y, o.z], [o.x - 0.2, o.y - 0.03, o.z - 0.02], [o.x - 0.42, o.y - 0.3, o.z - 0.1], [o.x - 0.55, 0.22, o.z - 0.25], [5.6, -3.0], [5.15, -3.4], [4.75, -3.8], [4.45, -4.25],
    [4.05, -4.8], [3.55, -5.4], [3.1, -5.85], fj(J1, DJ1, 0.42), fja(J1, DJ1, 0.16, ALT_J - 0.004), fja(J1, DJ1, 0.05, ALT_J)];
}
const T2PTS = [[1.85, -6.88], [1.05, -7.12], [0.25, -7.24], [-0.45, -7.52], [-0.92, -7.92]];
function ptsT2(sep) {
  // sep: 0 acoplado … 1 desacoplado (las puntas, apartadas 35 cm hacia la nave)
  const a = J1.clone().addScaledVector(DJ1, 0.05), b = J2.clone().addScaledVector(DJ2, -0.05), o = V(0.44, 0, -0.9).multiplyScalar(0.38 * sep);
  return [[a.x + o.x, ALT_J + ACERA - 0.02 * sep, a.z + o.z], [a.x + DJ1.x * 0.14 + o.x * 0.8, ALT_J + ACERA - 0.006 - 0.02 * sep, a.z + DJ1.z * 0.14 + o.z * 0.8], [J1.x + DJ1.x * 0.42 + o.x * 0.5, J1.z + DJ1.z * 0.42 + o.z * 0.5],
    ...T2PTS, [J2.x - DJ2.x * 0.42 + o.x * 0.5, J2.z - DJ2.z * 0.42 + o.z * 0.5], [b.x - DJ2.x * 0.09 + o.x * 0.8, ALT_J + ACERA - 0.006 - 0.02 * sep, b.z - DJ2.z * 0.09 + o.z * 0.8], [b.x + o.x, ALT_J + ACERA - 0.02 * sep, b.z + o.z]];
}
// el tramo nuevo: tirado al lado del roto (hacia la calle); sus puntas, libres (a 50–60 cm de J1 y J2) hasta que se acoplan (c)
const SL = V(2.05, 0, -5.95), EL = V(-1.65, 0, -7.6);
function ptsT2n(c) {
  const a = J1.clone().addScaledVector(DJ1, 0.05), b = J2.clone().addScaledVector(DJ2, -0.05);
  const s0 = SL.clone().lerp(a, c), e0 = EL.clone().lerp(b, c);
  const mid = T2PTS.map(([x, z], i) => { const u = (i + 1) / (T2PTS.length + 1), off = 0.62 * Math.sin(Math.PI * u) + 0.25; return [x + NRM.x * off, z + NRM.z * off]; });
  const d0 = V(-0.85, 0, -0.5).normalize().lerp(DJ1, c).normalize(), d1 = V(-0.75, 0, -0.62).normalize().lerp(DJ2, c).normalize();
  return [[s0.x, mx(RESP, ALT_J, c) + ACERA, s0.z], [s0.x + d0.x * 0.14, mx(RESP, ALT_J - 0.006, c) + ACERA, s0.z + d0.z * 0.14], [s0.x + d0.x * 0.45, s0.z + d0.z * 0.45], ...mid,
    [e0.x - d1.x * 0.45, e0.z - d1.z * 0.45], [e0.x - d1.x * 0.14, mx(RESP, ALT_J - 0.006, c) + ACERA, e0.z - d1.z * 0.14], [e0.x, mx(RESP, ALT_J, c) + ACERA, e0.z]];
}
function ptsT3() {
  const a = J2.clone().addScaledVector(DJ2, 0.05), cola = LANZA.localToWorld(LANZA.userData.cola.clone().add(V(0, 0, -0.06))), dz = LANZA.localToWorld(V(0, 0, -1)).sub(LANZA.position).normalize();
  return [[a.x, ALT_J + ACERA, a.z], [a.x + DJ2.x * 0.14, ALT_J + ACERA - 0.006, a.z + DJ2.z * 0.14], [J2.x + DJ2.x * 0.45, J2.z + DJ2.z * 0.45], [-1.9, -8.82], [-2.2, -8.98],
    [-2.32, 0.3, -9.18], [cola.x + dz.x * 0.25 + 0.05, cola.y - 0.22, cola.z + dz.z * 0.25], [cola.x + dz.x * 0.08, cola.y - 0.03, cola.z + dz.z * 0.08], [cola.x, cola.y, cola.z]];
}
function ptsRES() {
  const b = AB.localToWorld(BOCA[1].clone()); const o = b.clone().add(V(-0.05, 0, 0));
  return [[o.x, o.y, o.z], [o.x - 0.2, o.y - 0.03, o.z + 0.02], [o.x - 0.4, o.y - 0.32, o.z + 0.08], [o.x - 0.55, 0.2, o.z + 0.2], [5.65, -0.62], [5.2, -0.42], [UNION.x + 0.32, UNION.z + 0.02],
    [UNION.x + 0.12, RESP, UNION.z], [UNION.x + 0.02, RESP, UNION.z]];
}
const UNION = V(4.15, 0, -0.38);                    // donde se encuentran nuestra manguera de reserva y la del otro pueblo
function ptsBL(xf) {
  const b = AB2.localToWorld(BOCA2.clone().add(V(0, 0, -0.09)));
  return [[b.x, b.y, b.z], [b.x + 0.02, b.y - 0.2, b.z - 0.12], [b.x + 0.05, 0.25, b.z - 0.35], [b.x + 0.3, b.z - 0.75], [b.x + 1.2, b.z - 1.05], [UNION.x - 1.4, UNION.z + 0.05], [UNION.x - 0.75, UNION.z],
    [UNION.x - 0.5, RESP, UNION.z], [UNION.x - 0.4, RESP, UNION.z]];
}

// ------------------------------------------------------------------ el rollo de manguera (plana, enrollada)
function makeRollo(mat) {
  const G = new THREE.Group(); G.name = 'rollo';
  const cara = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#7a1a14'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#3a0c09'; x.lineWidth = 2;
    for (let r = 20; r < 128; r += 4.2) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const lado = mat.clone();
  const caraM = new THREE.MeshStandardMaterial({ map: cara, roughness: 0.85, color: mat.color });
  const cil = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.085, 48, 1, false), [lado, caraM, caraM]);
  cil.rotation.x = Math.PI / 2; cil.castShadow = cil.receiveShadow = true;
  const pivote = new THREE.Group(); pivote.add(cil); G.add(pivote);
  const r = makeRacor(); r.add(makeAtado()); G.add(r); r.visible = false;
  return { G, cil, pivote, racor: r, set(R0, ang) { cil.scale.set(R0, 1, R0); pivote.rotation.z = ang; } };
}
const radioRollo = Lres => Math.sqrt(0.032 * 0.032 + Math.max(0, Lres) * 0.0042 / Math.PI);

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
// piernas de andar y brazos de otra pose
function andarCon(P, fase, brazos) {
  const nombres = Object.keys(P.bone);
  P.posar('andando', { fase }); const A = snap(P);
  aplica(P, brazos);
  nombres.forEach((n, i) => { if (esPierna(n)) P.bone[n].quaternion.copy(A.q[i]); });
  P.bone.root.position.copy(A.r); P.mesh.updateMatrixWorld(true);
}
// B1: la lanza (mano derecha en la empuñadura, la izquierda delante), apuntando al portón
const LZ_A = V(-0.075, 1.03, 0.30), LZ_B = V(-0.045, 1.13, 0.72);     // cola y punta de la lanza (cuerpo de B1)
function poseLanza() {
  B1.posar('sujetar', { manos: V(-0.05, 1.08, 0.45), ancho: 0.12, cabeza: [-0.05, 0.16] });
  B1.ik('R', LZ_A.clone().lerp(LZ_B, 0.18).add(V(0.0, -0.05, 0))); B1.puño('R', 0.8);
  B1.ik('L', LZ_A.clone().lerp(LZ_B, 0.62).add(V(0.03, -0.03, 0))); B1.puño('L', 0.75);
  B1.G.updateMatrixWorld(true); B1.mesh.updateMatrixWorld(true);
  const a = B1.mesh.localToWorld(LZ_A.clone()), b = B1.mesh.localToWorld(LZ_B.clone()), d = b.clone().sub(a).normalize();
  LANZA.position.copy(a).lerp(b, 0.5); LANZA.quaternion.setFromUnitVectors(V(0, 0, 1), d);
  LANZA.updateMatrixWorld(true);
}

// ------------------------------------------------------------------ tiempos
let T = {}, TL = {};
function setupTimes() {
  T = { ...CUE, end: END };
  TL = {
    revienta: -0.25,                       // el tramo revienta (antes del primer fotograma)
    cierra: T.cambia + 0.3,                // el de la bomba cierra la boca
    andar0: 1.5, andar1: T.ya - 0.2,       // B2 llega con el rollo
    suelta: T.ya - 0.02, toca: T.ya + 0.22, rueda1: T.ya + 1.05,
    agacha0: T.va + 0.25, agacha1: T.va + 0.85,
    separa0: T.da - 0.1, separa1: T.da + 0.6,              // desacoplan el tramo roto
    lupa0: T.da - 0.22, lupa1: T.enganchan + 0.55,
    acopla0: T.enfrentas - 0.05, acopla1: T.giras + 0.1,   // las puntas del tramo nuevo van a J1 y J2
    abre: T.enganchan + 0.2,                                // vuelve el agua
    llega0: T.enfrentas - 0.2, llega1: T.pueblo,           // la autobomba de otro pueblo
    tira2: T.pueblo + 0.25, tira2b: T.pueblo + 1.05,
  };
}
// presiones (0..1)
const Pbomba = t => (1 - sm(TL.cierra, TL.cierra + 0.5, t)) + sm(TL.abre, TL.abre + 0.35, t);
const Pdesp = t => { const caida = mx(1, 0.12, e2(pr(t, TL.revienta, 1.1))); return t < TL.abre ? caida * (1 - sm(TL.cierra, TL.cierra + 0.55, t)) : sm(TL.abre + 0.15, TL.abre + 0.8, t); };
// cuánto del tramo nuevo está desplegado (m) y dónde va el rollo
let L2N = 5.2;
function rolloEstado(t) {
  if (t < TL.suelta) return { fase: 'mano', s: 0 };
  if (t < TL.toca) return { fase: 'aire', k: pr(t, TL.suelta, TL.toca - TL.suelta) };
  const k = pr(t, TL.toca, TL.rueda1 - TL.toca), u = 1 - Math.pow(1 - k, 1.6);
  return { fase: k < 1 ? 'rueda' : 'fin', s: 0.45 + (L2N - 0.45) * u };
}

// ------------------------------------------------------------------ cámara: UNA curva suave (Hermite por los puntos clave)
// [t, posición, foco, desplazamiento vertical del foco en pantalla (fracción de media altura), fov]
let KEYS = [];
function setupCamara() {
  const burst = V(0.55, 0.3, -7.2);
  KEYS = [
    [-1.0, V(7.6, 6.6, 7.4), V(-0.6, 0.9, -8.6), 0.0, 44],
    [0.0, V(7.2, 6.3, 6.6), V(-0.5, 0.9, -8.5), 0.0, 44],
    [2.0, V(6.4, 5.8, 5.0), V(-0.3, 0.8, -8.2), 0.02, 43],
    [4.0, V(6.1, 5.4, 3.0), V(0.4, 0.5, -7.4), 0.04, 42],
    [6.0, V(5.9, 5.1, 1.2), V(0.9, 0.3, -6.9), 0.06, 41],
    [8.5, V(5.3, 5.2, -0.2), V(0.6, 0.3, -7.2), 0.06, 41],
    [11.0, V(4.5, 5.3, -0.9), V(0.4, 0.3, -7.4), 0.06, 41],
    [13.5, V(3.4, 5.6, -0.6), V(-0.6, 0.6, -8.2), 0.04, 42],
    [15.2, V(3.0, 7.4, 4.4), V(0.4, 0.6, -4.6), 0.0, 44],
    [17.0, V(2.4, 8.6, 8.6), V(1.6, 0.4, -2.2), -0.02, 44],
    [20.0, V(1.6, 8.9, 9.6), V(1.9, 0.4, -2.0), -0.02, 44],
    [22.5, V(0.9, 9.4, 10.4), V(1.6, 0.6, -2.6), 0.0, 44],
    [27.0, V(-0.6, 11.6, 12.0), V(0.6, 1.2, -4.0), 0.0, 45],
    [34.5, V(-2.4, 14.0, 13.4), V(-0.6, 2.0, -6.0), 0.0, 46],
    [36.0, V(-2.8, 14.5, 13.7), V(-0.8, 2.2, -6.4), 0.0, 46],
  ];
  void burst;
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
let BURST = V(), BURSTD = V(), CHORRO = { p0: V(), d: V(), aterriza: null }, POS2 = { x: 0 }, ROLLOW = V(), SFREE = V(), EFREE = V(), UNIONW = V(), RB2 = V();
const P2 = { carga: null, suelta: null, mira: null, agacha: null };
function camino(t) {      // B2: de la autobomba al sitio desde donde tira el rollo
  const A = V(8.7, 0, -3.65), B = V(2.75, 0, -5.45), k = e2(pr(t, TL.andar0, TL.andar1 - TL.andar0)), kk = 0.15 * k + 0.85 * e3(k) ;
  const p = A.clone().lerp(B, kk); const d = A.distanceTo(B) * kk; return { p, d, dir: B.clone().sub(A).normalize() };
}
function animaB2(t) {
  const C2 = camino(t);
  const carga = poseS(B2, 'carga', () => B2.posar('sujetar', { manos: V(0, 1.18, 0.34), ancho: 0.3, cabeza: [0, 0.05] }));
  const tira = poseS(B2, 'tira', () => B2.posar('sujetar', { manos: V(0, 1.35, 0.62), ancho: 0.32, cabeza: [0, 0.18] }));
  const mira = poseS(B2, 'mira', () => B2.posar('depie', { cabeza: [0.15, 0.3] }));
  const agacha = poseS(B2, 'agacha', () => B2.posar('agachado', { manos: V(0, 0.28, 0.55), cabeza: [0, 0.3] }));
  const KN = V(2.6, 0, -5.78);
  if (t < TL.andar1) {
    B2.G.position.set(C2.p.x, hR(C2.p.x, C2.p.z) * sm(-3.9, -4.15, C2.p.z) + (C2.p.z < -4 ? 0 : 0), C2.p.z);
    B2.G.position.y = ACERA * sm(-3.95, -4.1, -Math.abs(C2.p.z) * -1 > 0 ? 0 : -Math.abs(C2.p.z)) ;
    B2.G.position.y = ACERA * sm(3.95, 4.15, Math.abs(C2.p.z));
    B2.G.rotation.y = Math.atan2(C2.dir.x, C2.dir.z);
    const mov = t > TL.andar0 ? 1 : 0;
    if (mov) andarCon(B2, C2.d / 1.45, carga); else aplica(B2, carga);
  } else if (t < TL.agacha0) {
    const p = camino(TL.andar1).p; B2.G.position.set(p.x, ACERA, p.z);
    const dirT = V(-0.86, 0, -0.5); B2.G.rotation.y = mx(Math.atan2(C2.dir.x, C2.dir.z), Math.atan2(dirT.x, dirT.z), e2(pr(t, TL.andar1, 0.25)));
    if (t < TL.suelta) mezcla(B2, carga, tira, e2(pr(t, TL.andar1, TL.suelta - TL.andar1)));
    else mezcla(B2, tira, mira, e2(pr(t, TL.suelta + 0.1, 0.5)));
  } else {
    const p = camino(TL.andar1).p, k = e2(pr(t, TL.agacha0, TL.agacha1 - TL.agacha0));
    B2.G.position.set(mx(p.x, KN.x, k), ACERA, mx(p.z, KN.z, k));
    const a0 = Math.atan2(-0.86, -0.5), a1 = Math.atan2(J1.x + 0.15 - KN.x, J1.z + 0.25 - KN.z); B2.G.rotation.y = mx(a0, a1, k);
    mezcla(B2, mira, agacha, k);
  }
  B2.G.updateMatrixWorld(true);
}
function animar(t) {
  // luces de las autobombas
  const f = flash(t), f2 = flash(t + 0.45), g1 = flash(t + 0.2), g2 = flash(t + 0.65);
  AZUL.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(f, f2 * 0.7); }); if (LUZAZUL) LUZAZUL.intensity = 8 * Math.max(f, f2 * 0.6);
  AZUL2.forEach(m => { m.emissiveIntensity = 0.5 + 3.2 * Math.max(g1, g2 * 0.7); }); if (LUZAZUL2) LUZAZUL2.intensity = 8 * Math.max(g1, g2 * 0.6);
  // la autobomba de otro pueblo: entra frenando y se para (morro en x = 1,9)
  const XF = 1.9, D2 = 48, k2 = pr(t, TL.llega0, TL.llega1 - TL.llega0), xf = XF - D2 * Math.pow(1 - k2, 2.2);
  AB2.position.set(xf - 4.25, 0, 1.8); AB2.rotation.z = 0; AB2.position.y = 0.0;
  // cabeceo al frenar
  AB2.rotation.z = -0.012 * Math.sin(Math.PI * cl((t - TL.llega1 + 0.5) / 0.9)) * (t > TL.llega1 - 0.5 ? 1 : 0);
  AB2.updateMatrixWorld(true);
  // B2 con el rollo
  animaB2(t);
  // ---- las mangueras
  const pb = Pbomba(t), pd = Pdesp(t), revS = 0.5;
  M.T1.set(ptsT1(), () => pb);
  const sep = e2(pr(t, TL.separa0, TL.separa1 - TL.separa0));
  M.T2.set(ptsT2(sep), (s, L) => (t < TL.revienta ? 1 : s < L * revS ? pb : pd * (1 - sep)));
  M.T3.set(ptsT3(), () => pd);
  M.RES.set(ptsRES(), () => 0);
  // el tramo nuevo: en el rollo → desplegándose → acoplado (con agua al abrir)
  const cA = e2(pr(t, TL.acopla0, TL.acopla1 - TL.acopla0));
  const RE = rolloEstado(t);
  const pts2n = ptsT2n(cA);
  M.T2n.mesh.visible = RE.fase === 'rueda' || RE.fase === 'fin';
  if (M.T2n.mesh.visible) M.T2n.set(pts2n, () => (t > TL.abre ? sm(TL.abre, TL.abre + 0.5, t) : 0), RE.fase === 'fin' ? null : RE.s);
  else M.T2n.set(pts2n, () => 0, 0.05);
  L2N = M.T2n.L;
  // el rollo: en las manos de B2, en el aire, rodando y desenrollándose; al acabar, desaparece (la punta queda en el suelo)
  {
    const Lres = RE.fase === 'mano' || RE.fase === 'aire' ? L2N : Math.max(0, L2N - RE.s), R0 = radioRollo(Lres);
    ROLLO.G.visible = RE.fase !== 'fin';
    if (RE.fase === 'mano') {
      B2.mesh.updateMatrixWorld(true); const h = B2.bone['wrist.L'].getWorldPosition(V()).add(B2.bone['wrist.R'].getWorldPosition(V())).multiplyScalar(0.5);
      const fw = V(Math.sin(B2.G.rotation.y), 0, Math.cos(B2.G.rotation.y));
      ROLLOW.copy(h).addScaledVector(fw, 0.07).add(V(0, 0.07, 0)); ROLLO.G.position.copy(ROLLOW); ROLLO.G.rotation.set(0, B2.G.rotation.y + Math.PI / 2, 0); ROLLO.set(R0, 0);
    } else if (RE.fase === 'aire') {
      const a = ROLLO.G.userData.suelta || ROLLOW.clone(); ROLLO.G.userData.suelta = a;
      const land = M.T2n.punto(0.45); land.y = hS(land.x, land.z) + R0;
      const k = RE.k, p = a.clone().lerp(land, k); p.y += 0.45 * 4 * k * (1 - k) * 0.6;
      const dir = M.T2n.punto(0.9).sub(M.T2n.punto(0.3)).normalize();
      ROLLO.G.position.copy(p); ROLLO.G.rotation.set(0, Math.atan2(dir.x, dir.z) + Math.PI / 2, 0); ROLLO.set(R0, -k * 3.0);
    } else if (RE.fase === 'rueda') {
      const s = RE.s, p = M.T2n.punto(s), q = M.T2n.punto(Math.min(L2N, s + 0.2)), dir = q.clone().sub(p).normalize();
      p.y = hS(p.x, p.z) + R0; p.addScaledVector(dir, R0 * 0.35);
      ROLLO.G.position.copy(p); ROLLO.G.rotation.set(0, Math.atan2(dir.x, dir.z) + Math.PI / 2, 0); ROLLO.set(R0, -3.0 - s / 0.09);
    }
    if (RE.fase !== 'aire') ROLLO.G.userData.suelta = null;
  }
  // la manguera del otro pueblo: sale de su boca y se despliega hasta la nuestra
  {
    const kb = pr(t, TL.tira2, TL.tira2b - TL.tira2), ver = t >= TL.tira2;
    M.BL.mesh.visible = ver && t > TL.llega1 - 0.01;
    const pts = ptsBL();
    M.BL.set(pts, () => 0, kb < 1 ? 0.3 + 6.0 * (1 - Math.pow(1 - kb, 1.5)) : null);
    const Lb = M.BL.L, sv = kb < 1 ? 0.3 + 6.0 * (1 - Math.pow(1 - kb, 1.5)) : Lb;
    ROLLO2.G.visible = M.BL.mesh.visible && kb < 1 && sv < Lb;
    if (ROLLO2.G.visible) { const R0 = radioRollo(Lb - sv) * 0.85, p = M.BL.punto(sv), q = M.BL.punto(Math.min(Lb, sv + 0.2)), dir = q.clone().sub(p).normalize(); p.y = hS(p.x, p.z) + R0;
      ROLLO2.G.position.copy(p); ROLLO2.G.rotation.set(0, Math.atan2(dir.x, dir.z) + Math.PI / 2, 0); ROLLO2.set(R0, -sv / 0.09); }
  }
  // ---- los racores de las puntas
  const ponR = (k, H, cual, giro = 0, vis = true) => { const e = cual === 'ini' ? H.ini : H.fin; orientaRacor(RC[k], e.p, e.d, giro); RC[k].visible = vis; };
  ponR('T1a', M.T1, 'ini'); ponR('T1b', M.T1, 'fin');
  ponR('T2a', M.T2, 'ini'); ponR('T2b', M.T2, 'fin');
  ponR('T3a', M.T3, 'ini'); ponR('T3b', M.T3, 'fin');
  ponR('RESa', M.RES, 'ini'); ponR('RESb', M.RES, 'fin');
  const v2n = M.T2n.mesh.visible;
  ponR('T2na', M.T2n, 'ini', 0, v2n); ponR('T2nb', M.T2n, 'fin', 0, v2n && RE.fase === 'fin');
  ponR('BLb', M.BL, 'fin', 0, M.BL.mesh.visible && pr(t, TL.tira2, TL.tira2b - TL.tira2) >= 1);
  // el de la lanza, acoplado al del tramo 3
  { const e = M.T3.fin; RC.LZ.position.copy(e.p).addScaledVector(e.d, 0.1); orientaRacor(RC.LZ, e.p.clone().addScaledVector(e.d, 0.1), e.d.clone().negate()); RC.LZ.position.copy(e.p).addScaledVector(e.d, 0.05); }
  SFREE.copy(M.T2n.ini.p); EFREE.copy(M.T2n.fin.p); UNIONW.set(UNION.x - 0.2, RESP + 0.02, UNION.z);
  // el reventón: un punto del tramo 2 (a la mitad), el agua sale de lado (hacia la calle) y hacia arriba
  BURST.copy(M.T2.punto(M.T2.L * 0.5)); BURST.y = hS(BURST.x, BURST.z) + RH * 1.2;
  { const a = M.T2.punto(M.T2.L * 0.5 + 0.1), b = M.T2.punto(M.T2.L * 0.5 - 0.1), tg = a.sub(b).normalize(), n = V(-tg.z, 0, tg.x); if (n.z < 0) n.negate(); BURSTD.copy(n).multiplyScalar(0.62).add(V(0, 0.78, 0)).normalize(); }
}

// ------------------------------------------------------------------ el agua de cada fotograma
function agua(t) {
  W.begin(t, cam);
  // 1 · el chorro de la lanza: velocidad ~ raíz de la presión; misma dirección (la lanza no se mueve)
  const pd = Pdesp(t), tip = LANZA.localToWorld(LANZA.userData.punta.clone()), dir = LANZA.localToWorld(V(0, 0, 1)).sub(LANZA.position).normalize();
  const v = 17.5 * Math.sqrt(pd);
  CHORRO.aterriza = null;
  if (v > 0.6) {
    const vel = dir.clone().multiplyScalar(v);
    // vuelo hasta el suelo, o hasta 1,2 m dentro del portón
    const ya = ACERA + 0.01, a = 0.5 * GRAV, bq = vel.y, cq = ya - tip.y, Tg = (bq + Math.sqrt(bq * bq - 4 * a * cq * -1 * -1 + 4 * a * (tip.y - ya))) / (2 * a);
    const Tz = vel.z < -0.1 ? (ZF - 1.2 - tip.z) / vel.z : 99, Tv = Math.max(0.05, Math.min(Tg, Tz));
    const k = sm(0.6, 2.0, v);
    W.chorro(tip, vel, Tv, k, 0.012, mx(0.075, 0.05, pd));
    const land = tip.clone().addScaledVector(vel, Tv); land.y -= 0.5 * GRAV * Tv * Tv;
    if (Tg <= Tz) CHORRO.aterriza = land;
    // gotas que se sueltan del chorro
    const e1 = V(-dir.z, 0, dir.x).normalize(), e2v = V().crossVectors(e1, dir).normalize();
    for (let i = 0; i < 170; i++) {
      const L = Tv * mx(1.0, 1.15, rnd(i * 1.37)), tt = t + rnd(i * 3.91) * L, cyc = Math.floor(tt / L), aa = tt - cyc * L;
      const r = j => rnd(i * 11.3 + cyc * 29.1 + j * 3.3);
      const ab = Tv * mx(0.45, 0.9, r(1)); if (aa < ab || aa > Tv * mx(0.95, 1.02, r(2))) continue;
      const sp = mx(0.2, 1.1, r(3)) * (aa - ab) + 0.015, ps = r(4) * TAU, ca = Math.cos(ps), sa = Math.sin(ps);
      const x = tip.x + vel.x * aa + (e1.x * ca + e2v.x * sa) * sp, y = tip.y + vel.y * aa - 0.5 * GRAV * aa * aa + (e1.y * ca + e2v.y * sa) * sp, z = tip.z + vel.z * aa + (e1.z * ca + e2v.z * sa) * sp;
      const dt = 1 / 240;
      W.gota(x - vel.x * dt, y - (vel.y - GRAV * aa) * dt, z - vel.z * dt, x, y, z, mx(0.0015, 0.003, r(5)), k * mx(0.3, 0.6, r(6)));
    }
    if (CHORRO.aterriza) salpica(t, CHORRO.aterriza, vel, k * cl(v / 9), 11, 0.9);
  }
  // 2 · el REVENTÓN: abanico de chorros de lado y hacia arriba, gotas y rocío
  const pb = Pbomba(t), kb = t > TL.revienta ? cl(1 - sm(TL.cierra + 0.05, TL.cierra + 0.55, t)) * sm(TL.revienta, TL.revienta + 0.08, t) : 0;
  if (kb > 0.003 && t < TL.abre) {
    const vb = 8.2 * Math.sqrt(Math.max(0.05, pb)), side = V(-BURSTD.z, 0, BURSTD.x).normalize();
    for (let j = 0; j < 6; j++) {
      const a = (j / 5 - 0.5) * 0.9 + 0.12 * Math.sin(t * 3.1 + j * 1.7), b = 0.18 * Math.sin(t * 2.3 + j * 2.9) + (j % 2 ? 0.1 : -0.06);
      const d = BURSTD.clone().addScaledVector(side, Math.sin(a)).add(V(0, b, 0)).normalize(), vel = d.multiplyScalar(vb * mx(0.75, 1.08, rnd(j * 3.3)));
      const Tv = (vel.y + Math.sqrt(vel.y * vel.y + 2 * GRAV * (BURST.y - ACERA))) / GRAV;
      W.chorro(BURST, vel, Tv * 0.98, kb * mx(0.55, 0.9, rnd(j * 7.7)), 0.007, mx(0.06, 0.11, rnd(j * 5.1)));
      const land = BURST.clone().addScaledVector(vel, Tv); land.y = ACERA;
      if (j % 2 === 0) salpica(t + j * 0.37, land, vel, kb * 0.8, 5 + j, 0.5);
    }
    // gotas sueltas del abanico
    for (let i = 0; i < 900; i++) {
      const L = mx(0.5, 1.1, rnd(i * 2.17 + 0.3)), tt = t + rnd(i * 5.03) * L, cyc = Math.floor(tt / L), aa = tt - cyc * L, born = t - aa;
      if (born < TL.revienta) continue;
      const r = j => rnd(i * 7.9 + cyc * 33.3 + j * 2.9);
      const a = (r(1) - 0.5) * 1.25, b = (r(2) - 0.4) * 0.5, d = BURSTD.clone().addScaledVector(side, Math.sin(a)).add(V(0, b, 0)).normalize();
      const pbb = Pbomba(born), vv = 8.2 * Math.sqrt(Math.max(0.03, pbb)) * mx(0.45, 1.15, r(3)) * (born > TL.cierra ? 1 - sm(TL.cierra, TL.cierra + 0.5, born) : 1);
      if (vv < 0.4) continue;
      const x = BURST.x + d.x * vv * aa, y = BURST.y + d.y * vv * aa - 0.5 * GRAV * aa * aa, z = BURST.z + d.z * vv * aa;
      if (y < ACERA) continue;
      const dt = 1 / 200, vy = d.y * vv - GRAV * aa;
      W.gota(x - d.x * vv * dt, y - vy * dt, z - d.z * vv * dt, x, y, z, mx(0.0014, 0.0032, r(4)), mx(0.35, 0.75, r(5)) * sm(0, 0.05, aa));
    }
    // rocío alrededor del abanico (lo arrastra el aire)
    for (let i = 0; i < 70; i++) {
      const L = mx(0.9, 1.8, rnd(i * 4.41)), tt = t + rnd(i * 2.63) * L, cyc = Math.floor(tt / L), aa = tt - cyc * L, born = t - aa;
      if (born < TL.revienta || born > TL.cierra + 0.4) continue;
      const r = j => rnd(i * 5.53 + cyc * 19.7 + j * 6.1);
      const a = (r(1) - 0.5) * 1.2, up = mx(0.5, 2.2, r(2)), d = BURSTD.clone().addScaledVector(side, Math.sin(a));
      const go = (1 - Math.exp(-aa / 0.35)) * mx(0.6, 1.6, r(3));
      const x = BURST.x + d.x * go + 0.35 * aa, y = BURST.y + 0.15 + up * go * 0.6 + 0.25 * aa, z = BURST.z + d.z * go - 0.1 * aa;
      W.puff(x, y, z, 0.12 + 0.35 * aa, 0.22 * sm(0, 0.1, aa) * (1 - sm(0.4, 1, aa / L)) * (born > TL.cierra ? 0.5 : 1), 0.95);
    }
  }
  // 3 · los charcos: bajo el reventón (crece) y donde cae el chorro flojo
  const wb = sm(TL.revienta, TL.cierra + 1, t);
  W.charco(BURST.x + BURSTD.x * 0.9, ACERA, BURST.z + BURSTD.z * 0.9, 0.5 + 1.1 * wb, 0.4 + 0.9 * wb, 0.6, 0.25 + 0.75 * wb);
  W.charco(BURST.x + BURSTD.x * 2.2, ACERA, BURST.z + BURSTD.z * 2.2, 0.3 + 0.9 * wb, 0.25 + 0.6 * wb, 1.9, 0.6 * wb);
  {
    const cae = V(-2.95, ACERA, -11.6), k = sm(0.2, 3.0, t) * (1 - 0.3 * sm(TL.abre + 1, TL.abre + 6, t));
    W.charco(cae.x, ACERA, cae.z, 0.5 + 0.9 * k, 0.4 + 0.7 * k, 0.3, 0.2 + 0.7 * k);
    W.charco(-3.3, ACERA, -13.0, 1.6, 0.9, 0.1, 0.8);
  }
  W.end();
}
// salpicadura donde cae un chorro: gotas que rebotan y algo de rocío
function salpica(t, P, vel, k, seed, esc = 1) {
  const hx = vel.x, hz = vel.z, hl = Math.hypot(hx, hz) || 1, ax = hx / hl, az = hz / hl;
  for (let i = 0; i < 60 * esc; i++) {
    const L = mx(0.25, 0.6, rnd(i * 2.17 + seed * 4.4)), tt = t + rnd(i * 5.03 + seed * 1.7) * L, cyc = Math.floor(tt / L), a = tt - cyc * L;
    const r = j => rnd(i * 7.9 + cyc * 33.3 + j * 2.9 + seed * 0.29);
    const ps = r(1) * TAU, up = mx(0.4, 1.0, r(2)), sp = mx(1.0, 3.6, r(3)) * Math.sqrt(k);
    const dx = ax * 0.7 + Math.cos(ps) * 0.8, dz = az * 0.7 + Math.sin(ps) * 0.8;
    const vx = dx * sp * 0.7, vy = up * sp, vz = dz * sp * 0.7;
    const x = P.x + vx * a, y = P.y + 0.01 + vy * a - 0.5 * GRAV * a * a, z = P.z + vz * a;
    if (y < ACERA) continue;
    const dt = 1 / 150;
    W.gota(x - vx * dt, y - (vy - GRAV * a) * dt, z - vz * dt, x, y, z, mx(0.0015, 0.003, r(5)), k * mx(0.3, 0.6, r(6)) * (1 - sm(0.7, 1, a / L)));
  }
  for (let i = 0; i < 10 * esc; i++) {
    const L = mx(0.7, 1.3, rnd(i * 4.41 + seed * 3.9)), tt = t + rnd(i * 2.63 + seed * 0.3) * L, cyc = Math.floor(tt / L), a = tt - cyc * L;
    const r = j => rnd(i * 5.53 + cyc * 19.7 + j * 6.1 + seed * 0.43);
    const ps = r(1) * TAU, go = 0.7 * (1 - Math.exp(-a / 0.3)) * mx(0.4, 1.2, r(2));
    W.puff(P.x + ax * go + Math.cos(ps) * 0.12, P.y + 0.06 + 0.3 * a, P.z + az * go + Math.sin(ps) * 0.12, 0.08 + 0.25 * a, k * 0.22 * sm(0, 0.06, a) * (1 - sm(0.3, 1, a / L)), 0.95);
  }
}

// ------------------------------------------------------------------ LA LUPA: dos racores en una escena aparte (render a textura)
const LS = new THREE.Scene(), LC = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
let RT = null, DISCO = null, LA = null, LB = null, LUZL = null;
const LUPA = { cx: 540, cy: 870, r: 292 };
function buildLupa() {
  const RS = Math.round(640 * PRX);
  RT = new THREE.WebGLRenderTarget(RS, RS, { type: THREE.HalfFloatType, samples: 4 });
  DISCO = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({ map: RT.texture, toneMapped: true, fog: false, transparent: true, depthTest: false, depthWrite: false }));
  DISCO.renderOrder = 1e6; DISCO.visible = false; DISCO.frustumCulled = false; DISCO.name = 'lupa'; DISCO.raycast = () => {}; cam.add(DISCO);
  LS.environment = scene.environment; LS.environmentRotation.copy(scene.environmentRotation); LS.environmentIntensity = 0.9;
  LS.background = new THREE.Color(0x2a2e33);
  LUZL = new THREE.DirectionalLight(0xfff3e4, 2.6); LUZL.position.set(-0.5, 1.2, 0.8); LUZL.castShadow = true; LUZL.shadow.mapSize.set(1024, 1024);
  const c = LUZL.shadow.camera; c.left = c.bottom = -0.45; c.right = c.top = 0.45; c.near = 0.1; c.far = 4; LUZL.shadow.bias = -0.0003; LUZL.shadow.normalBias = 0.002; LUZL.shadow.radius = 4;
  LS.add(LUZL); LS.add(LUZL.target);
  const suelo = R.pbr('hormigon', { rep: [1, 1], color: 0x9b978f, rough: 0.95 });
  const p = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), 0.7), suelo); p.receiveShadow = true; LS.add(p);
  // mancha mojada bajo los racores
  { const m = new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.15, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48).rotateX(-Math.PI / 2), m); d.position.set(0.05, 0.001, -0.08); d.scale.set(1.3, 1, 0.8); LS.add(d); }
  const roja = R.pbr('tela_traje', { color: 0xb2261c, rough: 0.82, rep: [1, 1], normal: 0.6 });
  const pieza = () => {
    const G = new THREE.Group(), r = makeRacor({ brillo: true }); r.add(makeAtado()); G.add(r);
    // la manguera: sale de la espiga hacia atrás y baja al suelo
    const cur = new THREE.CatmullRomCurve3([V(0, 0, -0.05), V(0, 0, -0.16), V(0, -0.012, -0.28), V(0.01, -0.024, -0.45), V(0.03, -0.026, -0.8), V(0.06, -0.026, -1.6)], false, 'centripetal');
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(cur, 120, RESP, 20, false), roja); tubo.castShadow = tubo.receiveShadow = true;
    const uvs = tubo.geometry.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * 1.6 * 3.2, uvs.getY(i)); uvs.needsUpdate = true;
    G.add(tubo); G.userData = { racor: r, tubo };
    return G;
  };
  LA = pieza(); LB = pieza(); LS.add(LA, LB);
}
// orientación de un racor de la lupa: eje (d), giro sobre su eje
function poseLupa(G, pos, d, giro) {
  const z = d.clone().normalize(), x = new THREE.Vector3().crossVectors(UP, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x); _m4.makeBasis(x, y, z);
  G.quaternion.setFromRotationMatrix(_m4).multiply(_q.setFromAxisAngle(V(0, 0, 1), Math.PI / 2 + giro)); G.position.copy(pos);
}
const HL = 0.05;   // altura del eje de los racores sobre el suelo, en la lupa
function animaLupa(t) {
  // 1 · iguales: uno al lado del otro, mirando a la cámara; al decir «las dos son iguales» giran juntos una vuelta
  // 2 · se enfrentan (A mira a +X, B a −X), se acercan, B gira 30° y las garras quedan enganchadas
  const kE = e3(pr(t, T.enfrentas - 0.15, 0.75)), kA = e3(pr(t, T.enfrentas + 0.5, T.giras - T.enfrentas - 0.45)), kG = e3(pr(t, T.giras, 0.62));
  const spin = TAU * e3(pr(t, T.las3 + 0.05, T.iguales - T.las3 + 0.25));
  const dA = V(Math.sin(spin * (1 - kE)), 0, Math.cos(spin * (1 - kE))).lerp(V(1, 0, 0), kE).normalize();
  const dB = V(Math.sin(spin * (1 - kE)), 0, Math.cos(spin * (1 - kE))).lerp(V(-1, 0, 0), kE).normalize();
  const gap = mx(0.16, 0.0, kA), sepX = mx(0.085, gap / 2, kE);
  // las garras de B: giradas 30° (para meterlas entre las de A) y, al girar, enganchadas (β = 0)
  const beta = (RAC.giro * Math.PI / 180) * (1 - kG) * kE;
  const tiembla = 0.0015 * Math.sin(t * 60) * Math.exp(-Math.max(0, t - T.enganchan) / 0.08) * (t > T.enganchan ? 1 : 0);
  poseLupa(LA, V(-sepX, HL, 0), dA, 0);
  // B = A girado 180° (cara contra cara) y luego −β sobre su eje: en el marco de B, giro = −β; con la base de poseLupa
  // (x = UP × z), girar 180° alrededor de Y cambia el signo de x: el giro equivalente es π − (π/2·2) … se calcula directo:
  poseLupa(LB, V(sepX + tiembla, HL, 0), dB, -beta);
  if (kE > 0.999) {   // acoplados: B exactamente como A·Ry(π)·Rz(−β)
    LB.quaternion.copy(LA.quaternion).multiply(_q.setFromAxisAngle(V(0, 1, 0), Math.PI)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -beta));
    LB.position.set(gap / 2 + tiembla, HL, 0).add(V(0, 0, 0));
    LA.position.set(-gap / 2, HL, 0);
  }
  // garras que brillan (al decir «tres garras») y un destello al enganchar
  const gl = win(t, T.tres - 0.05, T.enganchan + 0.35) * (0.6 + 0.4 * Math.sin(t * 9)) + 0.0;
  for (const G of [LA, LB]) G.userData.racor.userData.garraM.emissiveIntensity = 1.6 * gl;
  // la cámara de la lupa: delante y algo arriba; gira despacio
  const ang = mx(-0.22, 0.18, pr(t, TL.lupa0, TL.lupa1 - TL.lupa0)), dist = mx(0.62, 0.5, kE), alt = mx(0.26, 0.2, kE);
  LC.position.set(Math.sin(ang) * dist, alt, Math.cos(ang) * dist); LC.lookAt(0, HL - 0.005, 0); LC.fov = 30; LC.updateProjectionMatrix();
  LUZL.target.position.set(0, 0, 0);
}
// el disco de la lupa delante de la cámara principal (círculo de pantalla cx, cy, r en px)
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
  agua(t);
  DISCO.visible = false;
}
function render3D(t) {
  update(t);
  const aL = window.SIN_TEXTOS ? 0 : win(t, TL.lupa0, TL.lupa1), s0 = bk(pr(t, TL.lupa0, 0.45)) * (1 - e2(pr(t, TL.lupa1 - 0.3, 0.3)));
  if (aL > 0.01 && s0 > 0.02) {
    animaLupa(t);
    renderer.setRenderTarget(RT); renderer.render(LS, LC); renderer.setRenderTarget(null);
    ponDisco((LUPA.r - 5) * s0); DISCO.visible = true; DISCO.material.opacity = cl(aL * 1.2);
  }
  if (F) F.set(t, cam, { k: 1 - 0.3 * sm(TL.abre + 1.5, TL.abre + 8, t) });
  renderer.render(scene, cam);
  DISCO.visible = false;
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', RED2 = '#FF4B3E', GREEN2 = '#3DDC84';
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
    [['SI', 'QUIERES', 'SER', 'BOMBERO'], ['BOMBERO'], -1, T.ha - 0.1, GOLD2],
    [['¡HA', 'REVENTADO', 'UNA', 'MANGUERA!'], ['REVENTADO'], T.ha - 0.1, T.y1 - 0.05, RED2],
    [['Y', 'EL', 'FUEGO', 'SIGUE'], ['FUEGO', 'SIGUE'], T.y1 - 0.05, T.cambia - 0.1, RED2],
    [['CAMBIA', 'ESE', 'TRAMO', 'YA'], ['TRAMO', 'YA'], T.cambia - 0.1, T.que2 - 0.1, GOLD2],
    [['¿QUÉ', 'PUNTA', 'VA', 'CON', 'CUÁL?'], ['PUNTA'], T.que2 - 0.1, TL.lupa0 + 0.1, CYAN2],
    [['¿Y', 'LAS', 'DE', 'OTRO', 'PUEBLO?'], ['OTRO', 'PUEBLO?'], T.y5 - 0.1, T.a - 0.1, GOLD2],
    [['💬', 'COMENTA', 'TU', 'LETRA'], ['LETRA'], T.adaptador + 0.35, T.compartir - 0.3, GOLD2],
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
function cruz(x, y, s, col, lw = 9) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -12); g.lineTo(12, 12); g.moveTo(12, -12); g.lineTo(-12, 12); g.stroke(); g.restore(); }
function pastilla(x, y, texto, colFondo, colTexto, px = 46) {
  g.font = `400 ${px}px Bebas`; const wt = g.measureText(texto).width + 48;
  rr(x - wt / 2, y - px * 0.66, wt, px * 1.3, 16); g.fillStyle = colFondo; g.fill();
  txt(texto, x, y + px * 0.37, px, colTexto, 400, 'center', 'Bebas');
}
function etiqueta(x, y, lab, col, px = 66) { g.font = `400 ${px}px Bebas`; const tw = g.measureText(lab).width; caja2D(x, y, tw + 70, px * 1.42, col); txt(lab, x, y + px * 0.36, px, '#FFFFFF', 400, 'center', 'Bebas'); }
function etiquetas(t) {
  // el reventón
  rotulo(win(t, -1, T.cambia + 0.2), BURST, 190, -330, 640, (x, y) => {
    const s = 1 + 0.06 * Math.sin(t * 14) * (1 - pr(t, 0, 1.5)); g.save(); g.translate(x, y); g.scale(s, s);
    g.font = '400 84px Bebas'; const tw = g.measureText('¡REVIENTA!').width; rr(-tw / 2 - 36, -56, tw + 72, 112, 24); g.fillStyle = RED2; g.fill();
    txt('¡REVIENTA!', 0, 30, 84, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  }, 880, 1250);
  // las dos puntas del tramo nuevo: ¿MACHO? y ¿HEMBRA?
  rotulo(win(t, T.punta - 0.08, TL.lupa0 + 0.15), SFREE, 160, -260, 640, (x, y) => etiqueta(x, y, '¿MACHO?', CYAN2), 900, 1250);
  rotulo(win(t, T.va - 0.05, TL.lupa0 + 0.15), EFREE, -170, -250, 640, (x, y) => etiqueta(x, y, '¿HEMBRA?', '#FF6FB5'), 900, 1250);
  // la autobomba de otro pueblo y la unión «?»
  { const w = AB2.localToWorld(V(3.2, 3.3, 0)); rotulo(win(t, T.otro - 0.1, T.a - 0.05), w, 120, -260, 640, (x, y) => etiqueta(x, y, 'OTRO PUEBLO', GOLD2, 70), 900, 1000); }
  {
    const a = win(t, TL.tira2b - 0.05, T.compartir - 0.2); if (a > 0.01) { const p = proj(UNIONW); if (p.ok) {
      const s = bk(pr(t, TL.tira2b - 0.05, 0.4)), yy = p.y - 120;
      g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, 34, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(p.x, p.y - 36); g.lineTo(p.x, yy + 46); g.stroke();
      g.translate(p.x, yy); g.scale(s, s); g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fillStyle = GOLD2; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0A0C10'; g.stroke();
      txt('?', 0, 26, 76, '#0A0C10', 400, 'center', 'Bebas'); g.restore(); } }
  }
}
// LA LUPA (el anillo, el hilo, la manguera de jardín tachada, «=», 3 GARRAS · 120° y ¡CLAC!)
function lupa2D(t) {
  const a = win(t, TL.lupa0, TL.lupa1); if (a <= 0.01) return;
  const { cx, cy, r: RL } = LUPA, s0 = bk(pr(t, TL.lupa0, 0.45)) * (1 - e2(pr(t, TL.lupa1 - 0.3, 0.3)));
  const pw = proj(J2.clone().add(V(0, 0.05, 0)));
  g.save(); g.globalAlpha = a;
  if (pw.ok) { const ang = Math.atan2(pw.y - cy, pw.x - cx), d = Math.hypot(pw.y - cy, pw.x - cx); if (d > RL * s0 + 20) { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + Math.cos(ang) * RL * s0, cy + Math.sin(ang) * RL * s0); g.lineTo(pw.x, pw.y); g.stroke(); g.beginPath(); g.arc(pw.x, pw.y, 18, 0, 7); g.stroke(); } }
  g.beginPath(); g.arc(cx, cy, RL * s0, 0, 7); g.lineWidth = 12; g.strokeStyle = '#F4F6F8'; g.stroke();
  // «=» entre los dos racores (al decir «iguales») y la etiqueta
  const ke = win(t, T.iguales - 0.08, T.enfrentas - 0.1);
  if (ke > 0.01) { const ss = bk(pr(t, T.iguales - 0.08, 0.35)); g.save(); g.globalAlpha = a * ke; g.translate(cx, cy - 20); g.scale(ss, ss);
    g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fillStyle = GREEN2; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0A0C10'; g.stroke();
    g.fillStyle = '#0A0C10'; g.fillRect(-26, -18, 52, 11); g.fillRect(-26, 7, 52, 11); g.restore();
    g.save(); g.globalAlpha = a * ke; pastilla(cx, cy + RL * s0 + 50, 'LAS DOS IGUALES', GREEN2, '#08120c', 54); g.restore(); }
  // 3 GARRAS · 120°
  const kg = win(t, T.tres - 0.06, TL.lupa1);
  if (kg > 0.01) { const ss = bk(pr(t, T.tres - 0.06, 0.35)); g.save(); g.globalAlpha = a * kg; g.translate(cx, cy + RL * s0 + 50); g.scale(ss, ss); pastilla(0, 0, '3 GARRAS · 120°', GOLD2, '#141006', 58); g.restore(); }
  // ¡CLAC!
  const kc = pr(t, T.enganchan - 0.02, 0.5);
  if (kc > 0 && kc < 1) { const ss = 0.6 + 0.6 * bk(cl(kc * 2.5)); g.save(); g.globalAlpha = a * (1 - sm(0.6, 1, kc)); g.translate(cx + 130, cy - RL * 0.55); g.rotate(-0.12); g.scale(ss, ss);
    g.fillStyle = '#FFFFFF'; g.beginPath(); for (let i = 0; i < 16; i++) { const an = i / 16 * TAU, rr2 = i % 2 ? 64 : 104; g.lineTo(Math.cos(an) * rr2 * 1.3, Math.sin(an) * rr2); } g.closePath(); g.fill();
    txt('¡CLAC!', 0, 24, 74, '#0A0C10', 400, 'center', 'Bebas'); g.restore(); }
  g.restore();
  manguerasJardin(t);
}
// la manguera de jardín (con macho y hembra), debajo de la lupa; al decir «no hay macho ni hembra», tachada
function manguerasJardin(t) {
  const a = win(t, T.macho - 0.1, T.las3 + 0.35); if (a <= 0.01) return;
  const y = 1268, km = e2(pr(t, T.macho - 0.1, 0.3)), kh = e2(pr(t, T.hembra - 0.1, 0.3)), kx = e2(pr(t, T.hembra + 0.45, 0.3));
  g.save(); g.globalAlpha = a;
  rr(70, y - 92, 940, 184, 26); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
  txt('EN CASA:', 110, y + 12, 46, '#AAB3BF', 400, 'left', 'Bebas');
  const verde = '#3E9B4F', laton = '#D2A64A', latonO = '#8E6A22';
  // MACHO: manguera verde + espiga con rosca (fuera)
  if (km > 0.01) { g.save(); g.globalAlpha = a * km; g.translate(330, y - 8);
    g.fillStyle = verde; rr(-110, -20, 120, 40, 18); g.fill();
    g.fillStyle = laton; g.fillRect(10, -26, 30, 52); g.fillStyle = laton; g.fillRect(40, -17, 62, 34);
    g.strokeStyle = latonO; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(46 + i * 10, -17); g.lineTo(52 + i * 10, 17); g.stroke(); }
    txt('MACHO', -12, 76, 44, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  // HEMBRA: tuerca con la rosca por dentro
  if (kh > 0.01) { g.save(); g.globalAlpha = a * kh; g.translate(690, y - 8);
    g.fillStyle = laton; g.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + Math.PI / 6; g.lineTo(-52 + Math.cos(an) * 46, Math.sin(an) * 46); } g.closePath(); g.fill();
    g.fillStyle = '#2a2015'; g.beginPath(); g.arc(-52, 0, 24, 0, 7); g.fill(); g.strokeStyle = latonO; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-52, 0, 8 + i * 4.5, 0, 7); g.stroke(); }
    g.fillStyle = verde; rr(-6, -20, 140, 40, 18); g.fill();
    txt('HEMBRA', 40, 76, 44, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  if (kx > 0.01) { g.save(); g.globalAlpha = a * kx; cruz(560, y - 6, 4.2 * bk(kx), RED2, 9); g.restore(); }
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
// LA VENTA: la página del temario (hidráulica: el racor Barcelona) → ÉLITE BOMBEROS → 75 €/mes, todo en PDF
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
  txt('TEMARIO · HIDRÁULICA', -w / 2 + 36, -h / 2 + 62, 42, '#FFFFFF', 400, 'left', 'Bebas');
  g.fillStyle = '#D23A2A'; rr(w / 2 - 110, -h / 2 + 22, 80, 48, 8); g.fill(); txt('PDF', w / 2 - 70, -h / 2 + 58, 36, '#FFFFFF', 400, 'center', 'Bebas');
  txt('RACOR BARCELONA', -w / 2 + 36, -h / 2 + 170, 64, '#1E232A', 400, 'left', 'Bebas');
  const linea = (y, f) => { g.fillStyle = '#C9C6BE'; rr(-w / 2 + 36, y, (w - 72) * f, 14, 7); g.fill(); };
  [0.95, 0.88, 0.6].forEach((f, i) => linea(-h / 2 + 205 + i * 34, f));
  const kb = e2(pr(t, T.mucho - 0.15, 0.4));
  { const by = -h / 2 + 330, bh = 290; rr(-w / 2 + 26, by, w - 52, bh, 16); g.fillStyle = `rgba(255,200,61,${0.25 + 0.55 * kb})`; g.fill(); g.lineWidth = 5; g.strokeStyle = '#E2A21F'; g.stroke();
    txt('SIMÉTRICO · 3 GARRAS A 120°', 0, by + 70, 50, '#1E232A', 400, 'center', 'Bebas');
    txt('25 · 45 · 70 · 100 MM', 0, by + 150, 62, '#1E232A', 400, 'center', 'Bebas');
    txt('UNE 23400', 0, by + 232, 56, '#7A4E00', 400, 'center', 'Bebas'); }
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
    lupa2D(t);
    const q1 = T.compartir - 0.2;
    card(1062, 'A', 'ENCAJAN SIEMPRE', win(t, T.a - 0.05, q1));
    card(1177, 'B', 'SOLO LAS DE TU MARCA', win(t, T.b - 0.05, q1));
    card(1292, 'C', 'CON ADAPTADOR', win(t, T.c - 0.05, q1));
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
window.DBG = { scene, cam, THREE, update, get T() { return T; }, get TL() { return TL; }, get E() { return E; }, get personas() { return [B1, B2, B3, B4, ...CUR]; }, get M() { return M; }, get RC() { return RC; }, get W() { return W; }, KEYS: () => KEYS, camVec, LS, LC, BURST };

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
  } catch (e) { window.failed = 'racor: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
