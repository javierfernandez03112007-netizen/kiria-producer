// TRAJE FORESTAL: chaqueta ignífuga amarilla, pantalón verde, casco con gafas y cubrenucas, cinturón con bolsas. Sale de realismo/traje.js (superficies alrededor del cuerpo en reposo,
// con su esqueleto) con otro corte y dos cosas nuevas: la tela VUELA (atributo «aF», uniforms uVi: fuerza, uTv: tiempo, uDv: hacia dónde) y lleva letras en la espalda (textura uLet).
//   vestir(P, { color, color2, casco, suciedad, semilla, letras: ['BOMBEROS', 'IKER'], det: 1 })  → P.aire = { uVi, uTv, uDv }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbr } from '../../../bomberados/plantillas/realismo/realismo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fb = (x, y) => n2(x, y) * 0.55 + n2(x * 2.07 + 5.1, y * 2.07 + 1.7) * 0.3 + n2(x * 4.13 + 9.2, y * 4.13 + 3.3) * 0.15;
// tabla [y, …valores] con curva cúbica: la tangente es continua y la tela no enseña facetas
const tab = (T, y) => { const N = T.length; y = cl(y, T[0][0], T[N - 1][0]); let i = 0; while (i < N - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], h = b[0] - a[0], u = (y - a[0]) / h, p = T[Math.max(0, i - 1)], q = T[Math.min(N - 1, i + 2)], u2 = u * u, u3 = u2 * u;
  return a.slice(1).map((v, k) => { const w = b[k + 1], m0 = (w - p[k + 1]) / (b[0] - p[0]), m1 = (q[k + 1] - v) / (q[0] - a[0]); return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * w + (u3 - u2) * h * m1; }); };

// ------------------------------------------------------------------ materiales (compartidos)
let MAT = null;
function materiales() {
  if (MAT) return MAT;
  const tr = pbr('tela_traje').normalMap.clone(); tr.wrapS = tr.wrapT = THREE.RepeatWrapping; tr.repeat.set(1, 1); tr.needsUpdate = true;
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  MAT = {
    tela: std({ roughness: 0.96, normalMap: tr, normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide }),
    ama: std({ roughness: 0.62, emissive: 0x5a6a00, emissiveIntensity: 0.16 }),
    plata: std({ roughness: 0.36, metalness: 0.5, emissive: 0x9aa0a8, emissiveIntensity: 0.05 }),
    negro: std({ roughness: 0.82, normalMap: tr, normalScale: new THREE.Vector2(0.4, 0.4) }),
    goma: new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.55 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.28 }),
    botella: new THREE.MeshPhysicalMaterial({ color: 0x24272b, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    lente: new THREE.MeshPhysicalMaterial({ color: 0x0c1116, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.42, depthWrite: false }),
    oro: new THREE.MeshPhysicalMaterial({ color: 0x6b4a16, metalness: 0.85, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 }),
    cuello: new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.92, side: THREE.DoubleSide }),
    forro: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.95, side: THREE.DoubleSide }),
  };
  return MAT;
}

// la espalda: letras oscuras serigrafiadas, algo comidas por el uso
function espalda(l) {
  const c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 704, x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const linea = (t, y0, y1, an, peso) => { x.save(); x.font = `${peso} 200px Inter`; const m = x.measureText(t), al = m.actualBoundingBoxAscent; x.translate(w / 2, y1); x.scale(an / m.width, (y1 - y0) / al); x.fillText(t, 0, 0); x.restore(); };
  if (l[1] && l[1].length < 7) { linea(l[0], 24, 150, 760, 800); linea(l[1], 216, 690, 690, 900); } else { linea(l[0], 60, 250, 860, 800); if (l[1]) linea(l[1], 310, 400, 800, 800); }
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${0.25 + 0.5 * h2(i, 3)})`; x.fillRect(h2(i, 1) * w, h2(i, 2) * h, 2 + 26 * h2(i, 4) ** 3, 1 + 3 * h2(i, 5)); } x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
const RUI = `float hq(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float nq(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hq(i), hq(i + vec3(1, 0, 0)), f.x), mix(hq(i + vec3(0, 1, 0)), hq(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hq(i + vec3(0, 0, 1)), hq(i + vec3(1, 0, 1)), f.x), mix(hq(i + vec3(0, 1, 1)), hq(i + 1.0), f.x), f.y), f.z); }`;
function telaViva(base, U, letras) {
  const m = base.clone(); m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aF; uniform float uVi, uTv, uKb; uniform vec3 uDv; varying vec3 vRp;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vRp = position; { vec3 q = position * 9.0; float a = uTv * 19.0;
  float o = sin(a + q.x * 2.1 - q.y * 2.6 + q.z * 1.7) * 0.55 + sin(a * 1.63 - q.x * 3.7 + q.y * 1.4 + 1.3) * 0.3 + sin(a * 2.4 + q.z * 4.4 - q.y * 3.1) * 0.15;
  transformed += (normal * (o * 0.034 + 0.012) + uDv * (0.034 + 0.030 * o)) * aF * uVi; }`);
    if (letras) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; uniform sampler2D uLet; uniform float uKb, uSu; float letra;\n' + RUI).replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 b = vRp * 7.0 + uSu * 31.0; float g1 = nq(b * vec3(1.0, 0.55, 1.0)), g2 = nq(b * 3.7), g3 = nq(b * 14.0), m = g1 * 0.5 + g2 * 0.32 + g3 * 0.18;
  float ho = smoothstep(0.50, 0.80, m) * 0.5, po = smoothstep(0.42, 0.70, 0.5 * g2 + 0.3 * g1 + 0.2 * nq(b * 31.0) + 0.12 * smoothstep(1.0, 0.1, vRp.y)) * 0.42;
  diffuseColor.rgb *= 0.80 + 0.40 * g3 * g2 + 0.18 * g1; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.145, 0.085), po); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.027, 0.024), ho); }
{ vec2 q = vec2(0.5 - vRp.x / (0.35 * uKb), (vRp.y / uKb - 1.182) / 0.2406); letra = vRp.z < 0.0 && min(q.x, q.y) > 0.0 && max(q.x, q.y) < 1.0 ? texture2D(uLet, q).r * 0.95 : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.014, 0.022), letra); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.6, letra);'); };
  m.customProgramCacheKey = () => 'forestal' + (letras ? 1 : 0); return m;
}

// ------------------------------------------------------------------ pesos del esqueleto: los del cuerpo más cercano en reposo
function pesador(P, k) {
  const C = P.C, hb = {}; C.huesos.forEach((b, i) => { hb[b.n] = i; });
  const L = {}; for (const [n, rs] of Object.entries({ torso: [1, 2, 3], tronco: [1, 2], brazo: [3, 4, 2], pierna: [6, 7] })) { const a = []; for (let i = 0; i < C.nv; i += n === 'torso' ? 2 : 1) if (rs.includes(C.reg[i])) a.push(i); L[n] = Int32Array.from(a); }
  const top4 = m => { const e = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); while (e.length < 4) e.push([0, 0]); const s = e.reduce((a, b) => a + b[1], 0) || 1; return e.map(([i, w]) => [i, w / s]); };
  const cerca = (p, zona, lado) => {
    const I = L[zona], X = C.pos, b = [[9, 0], [9, 0], [9, 0], [9, 0]];
    for (let q = 0; q < I.length; q++) { const i = I[q], dx = X[i * 3] - p.x; if (lado && X[i * 3] * lado < -0.01) continue; const dy = X[i * 3 + 1] - p.y, dz = X[i * 3 + 2] - p.z, d = dx * dx + dy * dy + dz * dz; if (d < b[3][0]) { b[3] = [d, i]; for (let j = 3; j > 0 && b[j][0] < b[j - 1][0]; j--) [b[j], b[j - 1]] = [b[j - 1], b[j]]; } }
    const m = new Map(); for (const [d, i] of b) { const w = 1 / (d + 4e-4); for (let c = 0; c < 4; c++) m.set(C.si[i * 4 + c], (m.get(C.si[i * 4 + c]) || 0) + w * C.sw[i * 4 + c]); }
    let s = 0; for (const v of m.values()) s += v; for (const [a, v] of m) m.set(a, v / s); return m;
  };
  const suma = (m, i, w) => { if (w > 0) m.set(i, (m.get(i) || 0) + w); };
  return {
    // el faldón cuelga de la cadera y acompaña a los dos muslos, sin meterse entre las piernas
    torso: p => { const u = sm(1.03 * k, 0.9 * k, p.y); const alto = sm(1.37 * k, 1.45 * k, p.y); if (u <= 0) { if (alto >= 1) return top4(cerca(p, 'torso')); const m = new Map(); for (const [a, v] of cerca(p, 'tronco')) if (!/arm/.test(C.huesos[a].n)) suma(m, a, v * (1 - alto)); if (alto > 0) for (const [a, v] of cerca(p, 'torso')) suma(m, a, v * alto); return top4(m); } const m = new Map(), q = mx(1, 0.26, sm(0.95 * k, 0.72 * k, p.y)), l = sm(-0.13, 0.13, p.x);
      if (u < 1) for (const [a, v] of cerca(p, 'tronco')) suma(m, a, v * (1 - u)); suma(m, hb['spine05'], u * q); suma(m, hb['upperleg02.L'], u * (1 - q) * l); suma(m, hb['upperleg02.R'], u * (1 - q) * (1 - l)); return top4(m); },
    brazo: (p, s) => top4(cerca(p, 'brazo', s)), pierna: (p, s) => top4(cerca(p, 'pierna', s)),
    reparte: (a, b, w) => { const m = new Map(); suma(m, hb[a], 1 - w); suma(m, hb[b], w); return top4(m); },
    tubo: (a, b) => (p, s, u) => { const m = new Map(); suma(m, hb[a], 1 - sm(0.12, 0.7, u)); suma(m, hb[b], sm(0.12, 0.7, u)); return top4(m); }, hb,
  };
}

// ------------------------------------------------------------------ acumulador de geometría por material
class Pieza {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.si = []; this.sw = []; this.i = []; this.f = []; this.det = 1; }
  // malla (nu × nv) de f(u, v) en [u0, u1] × [v0, v1]; off(a, b) la separa por la normal; peso(p, a, b), color(p, a, b)
  poner(f, [u0, u1], [v0, v1], nu, nv, { off = 0, peso, color, uv = [1, 1], girar = false, vuela = null }) {
    if (this.det < 1) { nu = Math.max(2, Math.round(nu * this.det)); nv = Math.max(2, Math.round(nv * this.det)); }
    const b0 = this.p.length / 3, e = 1e-3, du = (u1 - u0), dv = (v1 - v0);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, b = j / nv, u = u0 + du * a, v = v0 + dv * b, p = f(u, v), tu = f(u + e, v).sub(f(u - e, v)), tv = f(u, v + e).sub(f(u, v - e));
      const n = tu.cross(tv); if (n.lengthSq() < 1e-16) n.set(0, 1, 0); n.normalize(); if (girar) n.negate();
      const o = typeof off === 'function' ? off(a, b) : off, w = peso(p, a, b), c = color(p, a, b); p.addScaledVector(n, o);
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u * uv[0], v * uv[1]); this.c.push(c[0], c[1], c[2]); { const vu = vuela || f.vuela; this.f.push(vu ? vu(p, a, b, v) : 0); } for (const [q, x] of w) { this.si.push(q); this.sw.push(x); }
    }
    const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * W + i, b = a + 1, c = a + W, d = c + 1; girar ? this.i.push(a, c, b, b, c, d) : this.i.push(a, b, c, b, d, c); }
    return this;
  }
  malla(P, mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aF', new THREE.Float32BufferAttribute(this.f, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i);
    const m = new THREE.SkinnedMesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.G.add(m); m.position.copy(P.mesh.position); m.quaternion.copy(P.mesh.quaternion); m.scale.copy(P.mesh.scale); m.updateMatrixWorld(true); m.bind(P.mesh.skeleton, P.mesh.bindMatrix); m.name = 'traje'; return m;
  }
}

export function vestir(P, o = {}) {
  const M = materiales(), k = P.info.H / 1.79, S = o.semilla ?? 1, W = pesador(P, k), col = new THREE.Color(o.color ?? 0xd9a92c), col2 = new THREE.Color(o.color2 ?? 0x2c3d2a), suc = o.suciedad ?? 0.6, era = !!o.era;
  const pr = P.prendas; if (pr) { pr.chaq.visible = false; pr.pant.visible = false; }
  const viejo = P.extra.find(e => e.name === 'casco'); if (viejo) viejo.removeFromParent();
  const T = new Pieza(), A = new Pieza(), PL = new Pieza(), N = new Pieza(); for (const q of [T, A, PL, N]) q.det = o.det ?? 1;

  // -------------------------------------------------------------- superficies en reposo (u: 0–1 alrededor, u = 0,25 delante)
  // torso y faldón: [y, medio ancho, delante, detrás]
  const TT = [[0.775, 0.262, 0.196, -0.146], [0.82, 0.255, 0.192, -0.146], [0.88, 0.243, 0.184, -0.144], [0.98, 0.214, 0.168, -0.130], [1.03, 0.196, 0.158, -0.114], [1.1, 0.210, 0.172, -0.118], [1.2, 0.220, 0.176, -0.122], [1.3, 0.231, 0.176, -0.126], [1.37, 0.238, 0.168, -0.126], [1.42, 0.234, 0.158, -0.116], [1.46, 0.206, 0.138, -0.1], [1.5, 0.166, 0.122, -0.082], [1.54, 0.122, 0.112, -0.062], [1.57, 0.098, 0.104, -0.05]];
  const y0 = 0.775, y1 = 1.57, sup = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
  const torso = (u, v) => {
    const y = mx(y0, y1, v), [w, f, b] = tab(TT, y), a = u * TAU, n = mx(2.45, 2.1, sm(1.4, 1.55, y)), zc = (f + b) / 2, d = (f - b) / 2;
    const cae = sm(1.0, 0.72, y), lom = sm(1.44, 1.3, y);      // pliegues: el faldón ondula hacia abajo; arriba, arrugas en diagonal
    let r = cae * (0.011 * Math.sin(a * 6 + 1.1 * Math.sin(a * 2 + S) + S) + 0.006 * Math.sin(a * 13 + 2 * S)) + lom * 0.036 * (fb(Math.cos(a) * 1.9 + S, Math.sin(a) * 1.9 + y * 7) - 0.5) + lom * 0.024 * (fb(Math.cos(a) * 4 + 3 * S, Math.sin(a) * 4 + y * 17) - 0.5);
    if (era) r *= 1 - 0.85 * Math.exp(-(((y - 1.026) / 0.04) ** 2));
    r += 0.012 * Math.exp(-(((y - 1.085) / 0.035) ** 2)) - (era ? 0.012 : 0.005) * Math.exp(-(((y - 1.025) / 0.022) ** 2));   // la tela abulta por encima del cinturón
    if (era) r *= 1 - 0.75 * Math.exp(-(((Math.abs(w * Math.cos(a)) - 0.118) / 0.045) ** 2)) * sm(0.98, 1.1, y);
    const c = sup(Math.cos(a), n), s = sup(Math.sin(a), n), yo = 0.006 * cae * Math.sin(a * 5 + S);
    const p = V((w + r) * c, y + yo * (1 - sm(0, 0.2, v)), zc + (d + r) * s);
    for (const [A0, B0, ra] of o.aprieta || []) { const ab = B0.clone().sub(A0), q = A0.clone().addScaledVector(ab, cl(p.clone().sub(A0).dot(ab) / ab.lengthSq())), d = p.distanceTo(q); if (d < 3 * ra) p.x -= Math.sign(q.x) * 0.8 * ra * Math.exp(-((d / ra) ** 2)) * sm(0.8, 0.9, y); }
    return p.multiplyScalar(k);
  };
  // tubo a lo largo de una línea de puntos con radio [s, rx, rz] y pliegues; u = 0,25 mira a «frente»
  const tubo = (pts, R, frente, arr) => {
    const C = new THREE.CatmullRomCurve3(pts.map(p => p.clone().multiplyScalar(k)), false, 'centripetal', 0.5), TB = [];
    for (let i = 0; i <= 60; i++) { const s = i / 60, t = C.getTangentAt(s), z = frente.clone().addScaledVector(t, -frente.dot(t)).normalize(); TB.push([C.getPointAt(s), z, new THREE.Vector3().crossVectors(t, z).normalize()]); }
    return (u, v) => { const q = cl(v) * 60, i = Math.min(59, Math.floor(q)), f = q - i, a = u * TAU, [rx, rz] = tab(R, cl(v)), r = arr(u, cl(v), a); const g = j => TB[i][j].clone().lerp(TB[i + 1][j], f);
      return g(0).addScaledVector(g(2), (rx + r) * k * Math.cos(a)).addScaledVector(g(1), (rz + r) * k * Math.sin(a)); };
  };
  const brazo = sg => tubo([V(sg * 0.118, 1.452, 0.022), V(sg * 0.193, 1.43, 0.022), V(sg * 0.27, 1.342, 0.019), V(sg * 0.364, 1.237, 0.02), V(sg * 0.432, 1.172, 0.116), V(sg * 0.494, 1.113, 0.204)],
    [[0, 0.062, 0.07], [0.2, 0.089, 0.094], [0.4, 0.083, 0.086], [0.62, 0.078, 0.079], [0.84, 0.069, 0.069], [0.97, 0.066, 0.066], [1, 0.066, 0.066]], V(0, 0, 1),
    (u, v, a) => { const co = Math.exp(-(((v - 0.61) / 0.13) ** 2)); const pa = sm(0.3, 0.62, fb(Math.cos(a) * 1.3 + S * 5 + sg, Math.sin(a) * 1.3 + v * 7)); return (0.0012 + 0.0062 * co) * pa * Math.sin(v * (40 + 5 * S) + 2.6 * Math.sin(a + S + sg) + 1.2 * Math.sin(2 * a)) * sm(0.1, 0.25, v) * (1 - sm(0.9, 0.96, v)) + 0.02 * sm(0.02, 0.24, v) * (fb(Math.cos(a) * 1.5 + sg * 3 + S, Math.sin(a) * 1.5 + v * 10) - 0.5) + 0.008 * (fb(Math.cos(a) * 3 + S, Math.sin(a) * 3 + v * 24) - 0.5); });
  const pierna = sg => tubo([V(sg * 0.104, 0.95, 0.012), V(sg * 0.114, 0.8, 0.036), V(sg * 0.133, 0.64, 0.036), V(sg * 0.153, 0.52, 0.03), V(sg * 0.178, 0.36, 0.004), V(sg * 0.192, 0.2, 0.006), V(sg * 0.2, 0.085, 0.014)],
    [[0, 0.090, 0.105], [0.2, 0.099, 0.110], [0.38, 0.096, 0.106], [0.52, 0.094, 0.102], [0.7, 0.092, 0.098], [0.88, 0.096, 0.104], [1, 0.104, 0.116]], V(0, 0, 1),
    (u, v, a) => { const ro = Math.exp(-(((v - 0.5) / 0.09) ** 2)), ab = sm(0.72, 0.96, v); const pa = sm(0.3, 0.62, fb(Math.cos(a) * 1.3 + S * 3 + sg, Math.sin(a) * 1.3 + v * 8)); return (0.001 + 0.005 * ro + 0.008 * ab) * pa * Math.sin(v * (38 + 4 * S) + 2.4 * Math.sin(a + 2 * S + sg) + 1.1 * Math.sin(2 * a + S)) + 0.024 * (fb(Math.cos(a) * 1.4 + sg * 2 + S, Math.sin(a) * 1.4 + v * 7) - 0.5) + 0.009 * (fb(Math.cos(a) * 3 + S, Math.sin(a) * 3 + v * 22) - 0.5); });

  // -------------------------------------------------------------- color: variación de la tela, hollín arriba y barro abajo
  const tinte = (base, mul = 1) => (p) => { const y = p.y / k, nn = fb(p.x * 9 + S * 3 + p.z * 5, y * 9), n3 = fb(p.x * 31 + p.z * 23, y * 31 + S), h = suc * 0.55 * sm(0.45, 0.8, fb(p.x * 4 + S * 7, y * 3.2 + p.z * 4)) * sm(0.7, 1.35, y), b = suc * sm(0.42, 0.1, y + 0.16 * (nn - 0.5));
    let m = mul * (0.8 + 0.34 * nn) * (0.93 + 0.14 * n3); const c = [base.r * m, base.g * m, base.b * m]; const H = [0.018, 0.017, 0.016], B = [0.085, 0.05, 0.03]; return c.map((x, i) => mx(mx(x, H[i], h), B[i], 0.8 * b)); };
  const cT = tinte(col), cP = tinte(col2), cO = tinte(col, 0.78), cO2 = tinte(col2, 0.7), plano = (r, g, b) => p => { const s = 1 - 0.4 * suc * sm(0.4, 0.75, fb(p.x * 12 + S, p.y * 12 + p.z * 9)); return [r * s, g * s, b * s]; };
  const cA = plano(0.50, 0.58, 0.03), cS = plano(0.62, 0.64, 0.67), cN = plano(0.018, 0.019, 0.021), cR = plano(0.05, 0.05, 0.055);
  const yv = y => (y - y0) / (y1 - y0), bis = (a, b, h, e = 0.12, d = 0.12) => h * Math.min(1, sm(0, e, a) * sm(0, e, 1 - a) * 1) * Math.min(1, sm(0, d, b) * sm(0, d, 1 - b)) - 0.001;
  const wT = p => W.torso(p), uvT = [22, 14], vT = p => { const y = p.y / k; return 0.75 * sm(0.93, 0.79, y) + 0.20 * sm(1.02, 1.12, y) * sm(1.46, 1.3, y); }, vB = (p, a, b, v) => 0.30 * sm(0.1, 0.35, v) * (1 - sm(0.85, 0.98, v)), vP = (p, a, b, v) => 0.42 * sm(0.2, 0.8, v); torso.vuela = vT;
  T.poner(torso, [0, 1], [0, 1], 132, 92, { peso: wT, color: cT, uv: uvT, girar: true});
  T.poner((u, v) => { const p = torso(u, Math.max(0, v)); return p; }, [0, 1], [0, 0.035], 132, 2, { off: 0.004, peso: wT, color: cO, uv: uvT, girar: true});      // dobladillo
  T.poner(torso, [0.5, 1.0], [yv(1.445), yv(1.452)], 40, 2, { off: 0.0035, peso: wT, color: cO, uv: uvT, girar: true});      // costura del canesú
  // bandas: plata sola en la chaqueta; amarillo flúor con la plata en medio en el pantalón
  const banda = (f, v0, v1, nu, peso, girar, u0 = 0, u1 = 1) => { const m = (v0 + v1) / 2, h = (v1 - v0) * 0.24; A.poner(f, [u0, u1], [v0, v1], nu, 4, { off: (a, b) => 0.008 - 0.005 * sm(0.8, 1, Math.abs(b - 0.5) * 2), peso, color: cA, girar }); PL.poner(f, [u0, u1], [m - h, m + h], nu, 2, { off: 0.01, peso, color: cS, girar }); };
  const lista = (f, v0, v1, nu, peso, girar) => { T.poner(f, [0, 1], [v0, v1], nu, 3, { off: 0.0035, peso, color: cO2, girar, uv: uvT }); const e = (v1 - v0) * 0.14; PL.poner(f, [0, 1], [v0 + e, v1 - e], nu, 3, { off: 0.007, peso, color: cS, girar }); };
  lista(torso, yv(1.092), yv(1.152), 132, wT, true); lista(torso, yv(0.835), yv(0.89), 132, wT, true);
  // cierre delantero con solapa, y dos bolsillos en el pecho con su tapeta
  T.poner(torso, [0.234, 0.28], [0.005, yv(1.555)], 8, 92, { off: (a, b) => bis(a, b, 0.0048, 0.16, 0.004), peso: wT, color: cT, uv: uvT, girar: true });
  for (const uu of [0.115, 0.31]) {
    T.poner(torso, [uu, uu + 0.075], [yv(1.18), yv(1.32)], 12, 12, { off: (a, b) => bis(a, b, 0.013, 0.14, 0.1), peso: wT, color: cT, uv: uvT, girar: true });
    T.poner(torso, [uu - 0.004, uu + 0.079], [yv(1.285), yv(1.335)], 12, 5, { off: (a, b) => bis(a, b, 0.018, 0.08, 0.14), peso: wT, color: cT, uv: uvT, girar: true });
  }
  // cuello subido, algo abierto por delante
  { const f = (u, v) => { const a = u * TAU, d = Math.sin(a), y = mx(1.515, 1.628 - 0.026 * sm(0.55, 1, d) - 0.05 * sm(0.1, 0.9, -d), v), r = mx(0.108, 0.094, v) + 0.024 * (1 - sm(-0.05, 0.42, v)) + 0.003 * Math.sin(a * 5 + S); return V(r * 0.98 * Math.cos(a), y, 0.026 + r * 0.9 * Math.sin(a) + 0.012 * sm(0.4, 1, d)).multiplyScalar(k); };
    T.poner(f, [0, 1], [0, 1], 60, 12, { peso: wT, color: cT, uv: [9, 1.6], girar: true }); T.poner(f, [0, 1], [0.86, 1], 48, 2, { off: 0.004, peso: wT, color: cO, uv: [9, 1.6], girar: true }); }

  for (const sg of [1, -1]) {
    const wB = p => W.brazo(p, sg), wP = p => W.pierna(p, sg), fB = brazo(sg), fP = pierna(sg); fB.vuela = vB; fP.vuela = vP; const gB = true, gP = true, uB = [9, 11], uP = [11, 15];
    T.poner(fB, [0, 1], [0, 1], 40, 62, { peso: wB, color: cT, uv: uB, girar: gB });
    T.poner(fB, [0, 1], [0.925, 0.998], 40, 3, { off: (a, b) => bis(0.5, b, 0.007, 0.1, 0.2), peso: wB, color: cO, uv: uB, girar: gB });                 // puño
    T.poner(fB, [0.52, 0.98], [0.54, 0.7], 12, 10, { off: (a, b) => bis(a, b, 0.006), peso: wB, color: cO, uv: uB, girar: gB });                         // codera
    lista(fB, 0.36, 0.43, 40, wB, gB); lista(fB, 0.80, 0.86, 40, wB, gB);
    T.poner(fP, [0, 1], [0, 1], 48, 74, { peso: wP, color: cP, uv: uP, girar: gP });
    T.poner(fP, [0, 1], [0.965, 0.999], 48, 2, { off: 0.004, peso: wP, color: cO2, uv: uP, girar: gP });                                                 // bajo
    N.poner(fP, [0.13, 0.37], [0.42, 0.6], 14, 12, { off: (a, b) => bis(a, b, 0.012, 0.16, 0.14), peso: wP, color: cR, uv: uP, girar: gP });            // rodillera
    banda(fP, 0.675, 0.755, 48, wP, gP);
    { const o0 = sg > 0 ? 0.93 : 0.43; T.poner(fP, [o0, o0 + 0.15], [0.26, 0.42], 10, 10, { off: (a, b) => bis(a, b, 0.012), peso: wP, color: cP, uv: uP, girar: gP }); }
  }

  // -------------------------------------------------------------- cinturón de faena, con la funda del refugio detrás, cantimplora y linterna
  N.poner(torso, [0, 1], [yv(1.0), yv(1.048)], 132, 5, { off: (a, b) => 0.013 - 0.006 * sm(0.6, 1, Math.abs(b - 0.5) * 2), peso: wT, color: cN, uv: uvT, girar: true });
  PL.poner(torso, [0.236, 0.264], [yv(0.998), yv(1.05)], 4, 3, { off: (a, b) => bis(a, b, 0.021), peso: wT, color: cS, girar: true });
  { const G = new THREE.Group(), s5 = P.rest.spine05.h, lona = M.lona || (M.lona = new THREE.MeshStandardMaterial({ color: 0x4a4c30, roughness: 0.95, normalMap: M.tela.normalMap })), nar = M.nar || (M.nar = new THREE.MeshStandardMaterial({ color: 0xa8430f, roughness: 0.8 }));
    const pon = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x * k, y * k, z * k).sub(s5); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; G.add(q); return q; };
    pon(new RoundedBoxGeometry(0.21, 0.115, 0.075, 3, 0.02), lona, 0, 1.0, -0.165, 0.1); pon(new RoundedBoxGeometry(0.215, 0.05, 0.082, 3, 0.018), nar, 0, 1.038, -0.166, 0.1); for (const x of [-0.06, 0.06]) pon(new THREE.BoxGeometry(0.022, 0.1, 0.006), M.negro2 || (M.negro2 = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.8 })), x, 0.995, -0.206, 0.1);
    pon(new THREE.CapsuleGeometry(0.04, 0.09, 6, 16), lona, 0.185, 0.975, -0.075, 0.1, 0, 0.08); pon(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 14), M.goma, 0.185, 1.055, -0.075);
    P.pegar(G, 'spine05', V(0, 0, 0)); }

  // -------------------------------------------------------------- casco: concha con cresta, ala corta, visera recogida, bandas y cubrenucas
  const K = new THREE.Group(); K.name = 'casco2'; { const hh = P.rest.head.h, C0 = V(0, P.info.top - 0.092 - hh.y, P.info.cz - 0.014 - hh.z), cc = new THREE.Color(o.casco ?? 0xf2c21a), mC = new THREE.MeshPhysicalMaterial({ color: cc, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14, side: THREE.DoubleSide });
    const Hc = 0.138, NC = 2.35, borde = f => { const c = Math.cos(f); return c > 0 ? mx(-0.058, 0.02, sm(0.3, 0.86, c)) : mx(-0.058, -0.09, sm(0, 0.8, -c)); };       // f = 0 delante
    // punto de la concha a la altura y en la dirección f: por encima de 0, cúpula; por debajo, falda que se abre un poco hacia la nuca
    const sh = (f, y, o = 0) => { const c = Math.cos(f), s = Math.sin(f), r = y > 0 ? Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, y / Hc), NC)), 1 / NC) : 1, w = cl(-y / 0.09), x = (0.13 + o + 0.004 * w) * r * s, z = ((c > 0 ? 0.156 : 0.166) + o) * r * c - 0.016 * w * w * sm(0, 0.8, -c), cr = 0.0075 * Math.exp(-((x / 0.03) ** 2)) * sm(-0.02, 0.05, y); return V(x, y + cr + (y > 0 ? o * (y / Hc) : 0), z + cr * 0.5 * c); };
    const conc = (u, v) => { const f = u * TAU, yb = borde(f), q1 = yb >= 0 ? Math.acos(Math.pow(yb / Hc, NC / 2)) / (Math.PI / 2) : 1 - yb / 0.13, q = v * q1; return sh(f, q < 1 ? Hc * Math.pow(Math.max(0, Math.cos(q * Math.PI / 2)), 2 / NC) : -(q - 1) * 0.13); };
    const gm = (f, nu, nv, U, Vv, off, gi = true) => { const q = new Pieza(); q.poner(f, U, Vv, nu, nv, { off, peso: () => [], color: () => [1, 1, 1], girar: gi }); if (f === conc && Vv[0] < 0.01) for (let i = 0; i <= nu; i++) { q.n[i * 3] = 0; q.n[i * 3 + 1] = 1; q.n[i * 3 + 2] = 0; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setIndex(q.i); return g; };
    const mete = (g, m) => { const q = new THREE.Mesh(g, m); q.position.copy(C0); q.castShadow = q.receiveShadow = true; K.add(q); return q; };
    mete(gm(conc, 96, 34, [0, 1], [0.001, 1], 0), mC); { const d = mete(gm(conc, 60, 18, [0, 1], [0.001, 1], 0), M.forro); d.scale.setScalar(0.965); d.castShadow = false; } mete(gm(conc, 96, 2, [0, 1], [0.955, 1.004], 0.003), M.goma);                          // concha y ribete
    mete(gm((u, v) => { const f = (u - 0.5) * 1.75, p = conc(f / TAU + 1, 1), q = Math.pow(Math.max(0, Math.cos(f * 1.79)), 0.5); return p.add(V(Math.sin(f) * 0.016 * v * q, (-0.007 * v * v - 0.001) * q, Math.cos(f) * 0.02 * v * q)); }, 28, 4, [0, 1], [0, 1], 0), mC);          // ala corta
    // gafas de goma recogidas sobre el casco, con su cinta alrededor
    mete(gm((u, v) => sh(u * TAU, mx(0.030, 0.052, v) + 0.012 * Math.cos(u * TAU), 0.0035), 72, 2, [0, 1], [0, 1], 0, false), M.cinta || (M.cinta = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.85, side: THREE.DoubleSide })));
    { const gaf = (o0, r0) => (u, v) => { const f = (u - 0.5) * 1.42, q = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.5) * 2, 5)), 0.5) * (1 - 0.22 * Math.exp(-((f / 0.13) ** 2))), w = (v - 0.5) * 2, y = 0.062 + 0.036 * r0 * w * q; return sh(f, y, 0.004 + o0 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(w), 6))) * (0.4 + 0.6 * q)); };
      mete(gm(gaf(0.022, 1), 48, 12, [0.004, 0.996], [0, 1], 0, false), M.cinta); mete(gm(gaf(0.0265, 0.74), 44, 8, [0.05, 0.95], [0.02, 0.98], 0, false), M.gafa || (M.gafa = new THREE.MeshPhysicalMaterial({ color: 0x1a1410, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }))); }
    for (const [a, b] of [[0.2, 0.4], [0.6, 0.8]]) { const bd = (y0b, y1b) => (u, v) => sh(u * TAU, mx(y0b, y1b, v), 0); mete(gm(bd(-0.006, 0.026), 18, 2, [a, b], [0, 1], 0.0024, false), M.ama3 || (M.ama3 = new THREE.MeshStandardMaterial({ color: 0xd8e010, roughness: 0.5, side: THREE.DoubleSide }))); mete(gm(bd(0.004, 0.016), 18, 2, [a, b], [0, 1], 0.0036, false), M.plataC || (M.plataC = new THREE.MeshStandardMaterial({ color: 0xc4c8ce, roughness: 0.35, metalness: 0.4 }))); }
    for (const s of [1, -1]) { const d = mete(new THREE.CylinderGeometry(0.026, 0.03, 0.02, 24), M.goma); d.rotation.z = Math.PI / 2; d.position.add(V(s * 0.134, -0.012, 0.012)); const e = mete(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 16), M.metal); e.rotation.z = Math.PI / 2; e.position.add(V(s * 0.136, -0.012, 0.012)); }
    { const Ca = C0.clone().add(hh), wN = (p, a, b) => W.reparte('head', 'spine01', 0.8 * sm(0.1, 1, b));      // cubrenucas: arriba va con el casco y abajo se queda en los hombros
      T.poner((u, v) => { const f = mx(0.235, 0.765, u) * TAU, q = conc(f / TAU, 0.97), vv = cl(v), e = 0.98 + 0.42 * vv * vv; return V(q.x * e + 0.006 * vv * Math.sin(f * 9 + S), q.y - 0.168 * v, q.z * (0.99 + 0.27 * vv) - 0.004 * vv * Math.sin(f * 11 + S)).add(Ca); }, [0, 1], [0, 1], 44, 12, { peso: wN, color: tinte(col, 0.9), uv: [6, 2], girar: true, vuela: (p, a, b) => 0.95 * Math.pow(b, 1.3) }); }
    K.position.set(0, 0, 0); P.pegar(K, 'head', V(0, 0, 0));

    // barboquejo
    { const ey = P.info.top - 0.118 - hh.y, zf = P.info.cz - hh.z, pts = [V(0.092, ey + 0.02, zf + 0.02), V(0.078, ey - 0.05, zf + 0.045), V(0.045, ey - 0.112, zf + 0.07), V(0, ey - 0.128, zf + 0.078), V(-0.045, ey - 0.112, zf + 0.07), V(-0.078, ey - 0.05, zf + 0.045), V(-0.092, ey + 0.02, zf + 0.02)]; const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0042, 6), M.goma); K.add(q); }
  }
  const aire = { uVi: { value: 0 }, uTv: { value: 0 }, uDv: { value: V(0, 0, 0) }, uKb: { value: k }, uSu: { value: S * 0.37 } }, U = { ...aire, uLet: { value: espalda(o.letras || ['BOMBEROS']) } };
  const r = [T.malla(P, telaViva(M.tela, U, true)), A.malla(P, telaViva(M.ama, U)), PL.malla(P, telaViva(M.plata, U)), N.malla(P, telaViva(M.negro, U))];
  P.traje = r; P.aire = aire; return P;
}
