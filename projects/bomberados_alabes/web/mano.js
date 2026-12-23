// LA MANO de la regla «CON BESO = CONVEXO»: una mano grande de plástico (derecha, dedos juntos) que se TRANSFORMA en el álabe.
// Marco de la mano: +X de la muñeca a la punta de los dedos, +Y el DORSO (la cara convexa), +Z a lo ancho (el pulgar en −Z).
// La palma (−Y) es hueca (cóncava); el dorso abomba (convexo). Con k = 1 la mano es exactamente un álabe del rodete
// (bomba.js) a escala: espiral logarítmica con el mismo enroscado (la cara del dorso = la cara convexa, la que empuja),
// la altura a lo ancho (Z) y la punta en X = LV. Todo función pura de k (set(k)); el beso va pegado al dorso.
import * as THREE from 'three';
import { B } from './bomba.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const TAU = Math.PI * 2;

export const LV = 1.0, HV = 0.40;                       // el álabe que sale de la mano: largo (X) y alto (Z)
const Bk = B.WRAP / Math.log(B.R2 / B.R1), RR = B.R2 / B.R1 - 1;
const XK = 0.47;                                         // los nudillos
// los dedos: [centro en Z, medio ancho, largo desde los nudillos, retraso de los nudillos]
const DEDOS = [[-0.142, 0.047, 0.40, 0.0], [-0.047, 0.048, 0.45, 0.0], [0.048, 0.047, 0.42, 0.012], [0.140, 0.043, 0.33, 0.04]];

// ángulo de la línea media a la distancia A (curvado hacia −Y: el dorso queda por fuera)
const thMano = A => -(0.32 * Math.min(A, XK) + 0.95 * Math.max(0, A - XK) + 0.6 * Math.max(0, A - XK - 0.2));
const thAlabe = A => -Bk * Math.log(1 + cl(A / LV) * RR);
// tabla de la línea media para un k (integral de la tangente)
const NT = 240, AMAX = 1.06;
function tablaCurva(k) {
  const P = new Float32Array((NT + 1) * 2), TH = new Float32Array(NT + 1);
  let x = 0, y = 0;
  for (let i = 0; i <= NT; i++) {
    const A = AMAX * i / NT, th = mx(thMano(A), thAlabe(A), k);
    TH[i] = th; P[i * 2] = x; P[i * 2 + 1] = y;
    const dA = AMAX / NT; x += Math.cos(th) * dA; y += Math.sin(th) * dA;
  }
  return { P, TH };
}
function enCurva(tb, A) {
  const f = cl(A / AMAX) * NT, i = Math.min(NT - 1, Math.floor(f)), u = f - i;
  const x = mx(tb.P[i * 2], tb.P[i * 2 + 2], u), y = mx(tb.P[i * 2 + 1], tb.P[i * 2 + 3], u), th = mx(tb.TH[i], tb.TH[i + 1], u);
  return { x, y, th };
}
// un punto del sólido: A a lo largo, Z a lo ancho, e (−1 palma … +1 dorso) por el grosor, ya con medio grosor h
function punto(tb, A, Z, off, out) {
  const c = enCurva(tb, A), nx = -Math.sin(c.th), ny = Math.cos(c.th);      // la normal del dorso (+Y al principio)
  return out.set(c.x + nx * off, c.y + ny * off, Z);
}

// ------------------------------------------------------------------ una «tira» (la palma, un dedo o el pulgar)
// fA(u, k) → A, fZ(u, w, k) → Z, fT(u, w, k) → medio grosor, fC(u, w, k) → desplazamiento de la superficie media (ahuecar)
class Tira {
  constructor(mat, NU, NW, f) {
    this.NU = NU; this.NW = NW; this.f = f;
    const NR = 2 * (NW + 1), nv = NU * NR;
    this.pos = new Float32Array(nv * 3);
    const idx = [];
    for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NR; j++) { const a = i * NR + j, b = i * NR + (j + 1) % NR, c = a + NR, d = b + NR; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = false;   // sin acné de sombra en la mano que flota this.mesh.frustumCulled = false;
  }
  set(tb, k, xf = null) {
    const { NU, NW, f } = this, NR = 2 * (NW + 1), p = V();
    for (let i = 0; i < NU; i++) {
      const u = i / (NU - 1);
      for (let j = 0; j < NR; j++) {
        const lado = j <= NW ? 1 : -1, jj = j <= NW ? j : NR - 1 - j, w = -1 + 2 * jj / NW;
        const A = f.A(u, k), Z = f.Z(u, w, k), th = f.T(u, w, k), c = f.C ? f.C(u, w, k) : 0;
        punto(tb, A, Z, c + lado * th, p);
        if (xf) xf(p, u, k);
        const o = (i * NR + j) * 3; this.pos[o] = p.x; this.pos[o + 1] = p.y; this.pos[o + 2] = p.z;
      }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  }
}

// perfiles
const redondo = w => Math.sqrt(Math.max(0, 1 - w * w));
const plano = (w, n = 8) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(w), n)), 0.5);
const punta = (u, u0) => (u < u0 ? 1 : redondo((u - u0) / (1 - u0)));
// grosor del álabe (medio, en unidades de la mano): de la entrada a la punta, como en bomba.js
const sL = (B.R2 - B.R1) / Math.cos(Math.atan(Bk));                          // largo real del álabe (m) = LV de la mano
const gAlabe = s => (0.0105 * (1 - 0.6 * s) + 0.0012) / 2 / sL;
// la altura del álabe baja hacia la punta (como en bomba.js): el canto de arriba (Z = +HV/2) baja con s
const zAlabe = (z01, s) => -HV / 2 + HV * z01 * (1 - 0.394 * s);

export function makeMano() {
  const G = new THREE.Group(); G.name = 'mano';
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xf0c09c, roughness: 0.4, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.22 });
  const piel = new THREE.Color(0xf0c09c), bronce = new THREE.Color(0xc8935a);
  const T = [];
  // la palma (de la muñeca a los nudillos y un poco más, metida en los dedos)
  const WP = u => 0.198 * mx(0.78, 1.0, sm(0, 0.55, u));
  T.push(new Tira(mat, 34, 20, {
    A: (u, k) => u * (XK + 0.05),
    Z: (u, w, k) => mx(w * WP(u) + 0.006, zAlabe((w + 1) / 2, u * (XK + 0.05) / LV), k),
    T: (u, w, k) => { const s = u * (XK + 0.05) / LV;
      const hm = 0.064 * redondo(w) ** 0.7 * Math.min(1, Math.sqrt(cl(u / 0.09)));
      const ha = gAlabe(s) * plano(w) * Math.min(1, Math.sqrt(cl(u / 0.03))) * 0.985;
      return mx(hm, ha, k); },
    C: (u, w, k) => -0.055 * w * w * (1 - k) * sm(0.05, 0.4, u),
  }));
  // los cuatro dedos
  DEDOS.forEach(([zc, wf, lf, rt], i) => {
    const zc1 = -HV / 2 + (i + 0.5) * HV / 4;
    T.push(new Tira(mat, 30, 12, {
      A: (u, k) => mx(XK - 0.04 - rt, XK - 0.04, k) + u * mx(lf + 0.04, LV - XK + 0.04, k),
      Z: (u, w, k) => { const W = wf * (u > 0.82 ? redondo((u - 0.82) / 0.18) * 0.7 + 0.3 : 1);
        const zh = zc + w * W * (1 - k) + 0, za = zAlabe((zc1 + HV / 2 + w * HV / 8) / HV, cl(mx(XK - 0.04, XK - 0.04, k) / LV + u * (LV - XK + 0.04) / LV));
        return mx(zh, za, k); },
      T: (u, w, k) => { const hm = 0.044 * redondo(w) ** 0.75 * punta(u, 0.8);
        const s = cl((XK - 0.04) / LV + u * (LV - XK + 0.04) / LV), zz = zc1 + w * HV / 8;
        const ha = gAlabe(s) * plano(2 * zz / HV) * punta(s, 0.985);
        return mx(hm, ha, k); },
      C: (u, w, k) => -0.03 * (zc / 0.2) ** 2 * (1 - k) - 0.004 * (1 - k),
    }));
  });
  // el pulgar: sale del lado −Z de la palma, hacia delante y hacia la palma; con la transformación se encoge dentro
  const pul = new Tira(mat, 26, 12, {
    A: (u, k) => u * 0.34, Z: (u, w, k) => w * 0.05 * (u > 0.78 ? redondo((u - 0.78) / 0.22) * 0.7 + 0.3 : 1),
    T: (u, w, k) => 0.047 * redondo(w) ** 0.75 * punta(u, 0.78) * (0.85 + 0.15 * u), C: () => 0,
  });
  const curvaP = tablaCurva(0);           // el pulgar se curva poco (su propia línea media, recta casi)
  const Qp = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0.75, -0.25, 'YXZ'));
  const baseP = V(0.12, -0.035, -0.15);
  G.add(...T.map(t => t.mesh), pul.mesh);
  // el beso: unos labios rojos (textura) pegados al dorso
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
  x.translate(128, 84);
  const labio = (sup) => { x.beginPath();
    if (sup) { x.moveTo(-112, 0); x.bezierCurveTo(-80, -30, -46, -62, -16, -44); x.quadraticCurveTo(0, -36, 16, -44); x.bezierCurveTo(46, -62, 80, -30, 112, 0); x.quadraticCurveTo(0, -8, -112, 0); }
    else { x.moveTo(-112, 4); x.quadraticCurveTo(0, 0, 112, 4); x.bezierCurveTo(80, 52, 40, 70, 0, 70); x.bezierCurveTo(-40, 70, -80, 52, -112, 4); }
    x.closePath(); };
  const gr = x.createLinearGradient(0, -60, 0, 70); gr.addColorStop(0, '#e0162b'); gr.addColorStop(1, '#a50b1d');
  x.fillStyle = gr; labio(true); x.fill(); labio(false); x.fill();
  x.globalAlpha = 0.35; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-30, 36, 26, 8, -0.1, 0, TAU); x.fill(); x.beginPath(); x.ellipse(40, -30, 16, 5, 0.3, 0, TAU); x.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const labios = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  labios.renderOrder = 5; labios.visible = false; labios.castShadow = false;
  let tb = tablaCurva(0), kAct = -1;
  const api = {
    G, mat, labios,
    // k 0 = mano … 1 = álabe
    set(k) {
      k = cl(k); if (Math.abs(k - kAct) < 1e-5) return; kAct = k; tb = tablaCurva(k);
      T.forEach(t => t.set(tb, k));
      const kp = 1 - sm(0.0, 0.55, k);
      pul.mesh.visible = kp > 0.01;
      if (pul.mesh.visible) pul.set(curvaP, 0, p => { p.multiplyScalar(kp).applyQuaternion(Qp).add(baseP); });
      mat.color.copy(piel).lerp(bronce, sm(0.15, 0.85, k)); mat.metalness = mx(0, 1, sm(0.2, 0.9, k)); mat.roughness = mx(0.4, 0.22, k); mat.clearcoat = mx(0.6, 0.15, k);
    },
    // un punto del dorso (lado +1) o de la palma (−1) en el marco de la mano, y la normal hacia fuera
    sup(A, Z, lado = 1, extra = 0) {
      const k = Math.max(0, kAct), s = A / LV;
      const hm = 0.064 * redondo(Z / 0.2) ** 0.7, ha = gAlabe(s);
      const off = lado * (mx(hm, ha, k) + extra) - 0.055 * (Z / 0.2) ** 2 * (1 - k);
      const c2 = enCurva(tb, A), n = V(-Math.sin(c2.th), Math.cos(c2.th), 0).multiplyScalar(lado);
      return { p: V(c2.x, c2.y, Z).addScaledVector(V(-Math.sin(c2.th), Math.cos(c2.th), 0), off), n, t: V(Math.cos(c2.th), Math.sin(c2.th), 0) };
    },
    // pegar los labios al dorso (A, Z) con su orientación (o, con «suelto», dejarlos en una posición del marco de la mano)
    beso(A, Z, k = 1, signo = 1) {
      const s = api.sup(A, Z, 1, 0.004), x = s.t.clone().multiplyScalar(signo), y = s.n.clone().cross(x).normalize();
      const m = new THREE.Matrix4().makeBasis(x, y, s.n);
      labios.quaternion.setFromRotationMatrix(m); labios.position.copy(s.p); labios.scale.setScalar(k);
    },
  };
  api.set(0);
  return api;
}
