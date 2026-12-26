// PESQUEROS AL PODER · motor de dibujos animados (three.js): sombreado por tonos, línea de tinta de color, sombras recortadas, mar con olas dibujadas y reflejos.
// Todo se modela con `Pieza` (formas sencillas con color por vértice) y se pinta con UN solo material, así todos los episodios salen con el mismo estilo.
// Los colores se escriben tal cual se ven (sRGB directo): lo que pone la paleta es lo que sale al sol.
import * as THREE from 'three';
export { THREE };
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mez = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), PI = Math.PI, TAU = Math.PI * 2;
export const azar = s => { let a = (s * 2654435761) >>> 0; const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.e = (a, b) => lerp(a, b, f()); f.de = L => L[Math.floor(f() * L.length)]; f.i = n => Math.floor(f() * n); return f; };
const hh = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hh(i, j), hh(i + 1, j), a), lerp(hh(i, j + 1), hh(i + 1, j + 1), a), b); };
export const fbm = (x, y, n = 4) => { let s = 0, a = .5, t = 0; for (let k = 0; k < n; k++) { s += a * ruido(x, y); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; };

// ───────── formas ─────────
// Color: '#rrggbb' fijo, o 'A' (color del barco o pared), 'B' (franja o tejado), 'F0' 'F1' 'F2' (bandera de la región). tono: multiplica.
// mat: 0 mate · 1 cristal · 2 luz · 3 hojas · 4 pintura con brillo · 5 tablas · 6 tejas · 7 ladrillo · 8 chapa ondulada · 9 tela · 10 paja · 11 plancha con remaches · 12 nieve · 13 nube · 14 número pintado · 15 piedra · 16 cuerda · 17 agua que cae
export const MAT = { mate: 0, cristal: 1, luz: 2, hoja: 3, brillo: 4, tabla: 5, teja: 6, ladrillo: 7, chapa: 8, tela: 9, paja: 10, plancha: 11, nieve: 12, nube: 13, numero: 14, piedra: 15, cuerda: 16, cascada: 17, terreno: 20 };
const MASC = { A: 1, B: 2, F0: 3, F1: 4, F2: 5 }, _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
export class Pieza {
  constructor(id = 1) { this.p = []; this.n = []; this.u = []; this.c = []; this.d = []; this.i = []; this.m = new THREE.Matrix4(); this.id = (id * 37) % 250; }
  con(x, y, z, f, r = {}) { const a = this.m; this.m = a.clone().multiply(M4(x, y, z, r.x || 0, r.y || 0, r.z || 0, r.s || 1, r.sy ?? r.s ?? 1, r.sz ?? r.s ?? 1)); f(this); this.m = a; return this; }
  mete(P, N, U, I, col, o = {}) {
    const m = this.m.clone().multiply(M4(o.x || 0, o.y || 0, o.z || 0, o.rx || 0, o.ry || 0, o.rz || 0, o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1)), nm = new THREE.Matrix3().getNormalMatrix(m), b = this.p.length / 3, v = new THREE.Vector3(), t = o.tono ?? 1, k = MASC[col] || 0, c = k ? [t, t, t] : rgb(col).map(q => cl(q * t)); if (!o.mismo) this.id = (this.id + 37) % 250;
    const id = (o.id ?? this.id) / 255, da = m.determinant() < 0; for (let i = 0; i < P.length / 3; i++) { v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.set(N[3 * i], N[3 * i + 1], N[3 * i + 2]).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(U[2 * i], U[2 * i + 1]); this.c.push(...c); this.d.push(k, o.mat || 0, id, o.peso || 0); }
    for (let i = 0; i < I.length; i += 3) da ? this.i.push(b + I[i], b + I[i + 2], b + I[i + 1]) : this.i.push(b + I[i], b + I[i + 1], b + I[i + 2]); return this;
  }
  geo(g, col, o = {}) { const U = g.attributes.uv ? [...g.attributes.uv.array] : new Array(g.attributes.position.count * 2).fill(0), e = o.uv || [1, 1]; for (let i = 0; i < U.length; i += 2) { U[i] *= e[0]; U[i + 1] *= e[1]; } const I = g.index ? [...g.index.array] : [...Array(g.attributes.position.count).keys()]; this.mete(g.attributes.position.array, g.attributes.normal.array, U, I, col, o); g.dispose(); return this; }
  /** caja apoyada en y (de y a y+h), con medidas en metros también en las texturas */
  caja(w, h, d, col, o = {}) {
    const x = w / 2, z = d / 2, P = [], N = [], U = [], I = [], cara = (a, b, c, e, n, uw, uh) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...e); for (let i = 0; i < 4; i++) N.push(...n); U.push(0, 0, uw, 0, uw, uh, 0, uh); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, a = o.arriba ?? 1, X = x * a, Z = z * (o.arribaz ?? a);
    cara([-x, 0, z], [x, 0, z], [X, h, Z], [-X, h, Z], [0, 0, 1], w, h); cara([x, 0, -z], [-x, 0, -z], [-X, h, -Z], [X, h, -Z], [0, 0, -1], w, h); cara([x, 0, z], [x, 0, -z], [X, h, -Z], [X, h, Z], [1, 0, 0], d, h); cara([-x, 0, -z], [-x, 0, z], [-X, h, Z], [-X, h, -Z], [-1, 0, 0], d, h); cara([-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], [0, 1, 0], w, d); if (!o.sinBase) cara([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [0, -1, 0], w, d);
    return this.mete(P, N, U, I, col, o);
  }
  cil(r0, r1, h, col, o = {}) { const g = new THREE.CylinderGeometry(r1, r0, h, o.n || 12, o.v || 1, !!o.abierto, o.a0 || 0, o.a1 || TAU); g.translate(0, h / 2, 0); return this.geo(g, col, { uv: [TAU * Math.max(r0, r1), h], ...o }); }
  esf(r, col, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.n || 12, o.v || 8, 0, TAU, 0, o.corte || PI), col, { uv: [TAU * r, PI * r], ...o }); }
  bola(r, col, o = {}) { return this.geo(new THREE.IcosahedronGeometry(r, o.det ?? 1).deleteAttribute('uv'), col, o); }
  torno(L, col, o = {}) { return this.geo(new THREE.LatheGeometry(L.map(q => new THREE.Vector2(q[0], q[1])), o.n || 16), col, { uv: [6, 6], ...o }); }
  aro(R, r, col, o = {}) { return this.geo(new THREE.TorusGeometry(R, r, o.v || 8, o.n || 20, o.arco || TAU), col, { uv: [TAU * R, TAU * r], ...o }); }
  /** contorno [[x,y]…] (sentido antihorario) estirado en z, centrado */
  prisma(L, f, col, o = {}) {
    const S = new THREE.Shape(L.map(q => new THREE.Vector2(q[0], q[1]))); if (o.huecos) for (const h of o.huecos) S.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(q[0], q[1])))); const g = new THREE.ExtrudeGeometry(S, { depth: f, bevelEnabled: !!o.bisel, bevelSize: o.bisel || 0, bevelThickness: o.bisel || 0, bevelSegments: o.bs || 1, curveSegments: o.curvas || 8 }); g.translate(0, 0, -f / 2); return this.geo(g, col, o);
  }
  tubo(L, r, col, o = {}) { const V = L.map(q => new THREE.Vector3(...q)), c = o.recto ? new THREE.CurvePath() : new THREE.CatmullRomCurve3(V, !!o.cerrado, 'centripetal'); if (o.recto) for (let i = 0; i + 1 < V.length; i++) c.add(new THREE.LineCurve3(V[i], V[i + 1])); const l = c.getLength(); return this.geo(new THREE.TubeGeometry(c, o.t || Math.max(4, L.length * 4), r, o.n || 6, !!o.cerrado), col, { uv: [l, TAU * r], ...o }); }
  barra(a, b, r, col, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), g = new THREE.CylinderGeometry(o.r1 ?? r, r, l, o.n || 6); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize())); g.translate(...a); return this.geo(g, col, { uv: [TAU * r, l], ...o }); }
  /** vela, bandera u otra lámina: función (u,v) → [x,y,z]; dos caras */
  lamina(f, nu, nv, col, o = {}) {
    const P = [], U = [], I = [], g = new THREE.BufferGeometry(), W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu * (o.lu || 1), j / nv * (o.lv || 1)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; I.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return this.geo(g, col, o);
  }
  fin() { const g = new THREE.BufferGeometry(), a = (k, L, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(L, n)); a('position', this.p, 3); a('normal', this.n, 3); a('uv', this.u, 2); a('color', this.c, 3); a('dat', this.d, 4); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

// ───────── luz de cada ambiente ─────────
export const AMBIENTES = {
  dia: { sol: [-.52, .74, .42], luz: [1.07, 1.035, .955], sombra: [.585, .62, .845], relleno: [.030, .042, .080], cielo: ['#1F7FE8', '#5DB9F7', '#CDEEFB'], halo: '#FFF6D8', niebla: '#A9DDF6', nd: .00075, tinta: '#14244A', nubes: ['#FFFFFF', '#CFE4F8', '#9DBCE6'], noche: 0 },
  tarde: { sol: [-.72, .40, -.42], luz: [1.10, .97, .82], sombra: [.56, .50, .80], relleno: [.06, .035, .075], cielo: ['#3B4FB8', '#F58B6B', '#FFD98A'], halo: '#FFE9A8', niebla: '#FFC49A', nd: .0011, tinta: '#2A1A46', nubes: ['#FFE6C4', '#F79C86', '#A8689E'], noche: .35 },
  norte: { sol: [-.60, .52, .50], luz: [1.04, 1.035, 1.0], sombra: [.52, .62, .90], relleno: [.03, .055, .10], cielo: ['#2C6FB8', '#86C9EA', '#E6F6FB'], halo: '#FFFFFF', niebla: '#C6E6F4', nd: .0012, tinta: '#132B4F', nubes: ['#FFFFFF', '#D3E7F5', '#A3C2E0'], noche: 0 },
  tormenta: { sol: [.45, .70, .35], luz: [.80, .82, .98], sombra: [.40, .40, .68], relleno: [.03, .03, .075], cielo: ['#1D1B45', '#463E80', '#8E86C6'], halo: '#CFC6FF', niebla: '#6C68A8', nd: .0022, tinta: '#0E0C2A', nubes: ['#8B84BE', '#544E8E', '#2F2B60'], noche: .75 },
  industrial: { sol: [-.62, .56, .42], luz: [1.07, 1.0, .90], sombra: [.55, .56, .78], relleno: [.04, .04, .07], cielo: ['#3E7FB5', '#A9CBD6', '#F6E3BE'], halo: '#FFF0CC', niebla: '#DCD9C6', nd: .0014, tinta: '#1B2740', nubes: ['#FFF8EA', '#DFD9D4', '#A9B0BF'], noche: 0 },
  misterio: { sol: [.38, .66, -.42], luz: [.86, .84, 1.06], sombra: [.36, .38, .74], relleno: [.02, .06, .10], cielo: ['#120B38', '#3A2284', '#8A5BD8'], halo: '#9FFFE8', niebla: '#6A52C0', nd: .0026, tinta: '#0B0626', nubes: ['#9C86E6', '#5B45AE', '#2C1E70'], noche: .9 },
};

// ───────── sombreadores ─────────
export const U = {
  uT: { value: 0 }, uSol: { value: new THREE.Vector3(-.5, .75, .4).normalize() }, uLuz: { value: new THREE.Vector3() }, uSom: { value: new THREE.Vector3() }, uRel: { value: new THREE.Vector3() }, uNiebla: { value: new THREE.Vector4() }, uNoche: { value: 0 }, uOjo: { value: new THREE.Vector3() }, uMapa: { value: 0 }, uPx: { value: 1 }, uFlash: { value: 0 },
  tSombra: { value: null }, uLuzM: { value: new THREE.Matrix4() }, uSomR: { value: 1 / 4096 }, uEspejo: { value: 0 }, tNum: { value: null }, uBand: { value: Array.from({ length: 18 }, () => new THREE.Vector3()) }, uTie: { value: Array.from({ length: 48 }, () => new THREE.Vector3()) }, uCima: { value: new Float32Array(8).fill(99) }, uNub: { value: [0, 1, 2].map(() => new THREE.Vector3()) },
  tCampo: { value: null }, uCampo: { value: new THREE.Vector4(0, 0, 1, 1) }, uCen: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uAgua: { value: Array.from({ length: 18 }, () => new THREE.Vector3()) }, tEspuma: { value: null }, uEsp: { value: new THREE.Vector4(0, 0, 1, 1) }, tReflejo: { value: null }, uHayRef: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uOla: { value: .35 }, uSolW: { value: new THREE.Vector4() },
};
const COMUN = /* glsl */`
precision highp float; precision highp int;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return vn(p) * .5 + vn(p * 2.03 + 17.1) * .3 + vn(p * 4.1 + 9.7) * .2; }
uniform float uT, uNoche, uMapa, uPx, uFlash, uSomR, uEspejo, uOla; uniform vec3 uSol, uLuz, uSom, uRel, uOjo; uniform vec4 uNiebla; uniform mat4 uLuzM; uniform sampler2D tSombra;
vec3 olas(vec2 p, float t){ vec4 a = vec4(p.x * .115 + p.y * .055 + t * .95, p.x * -.062 + p.y * .131 + t * .74, p.x * .19 - p.y * .16 + t * 1.35, 0.); float y = sin(a.x) * .55 + sin(a.y) * .4 + sin(a.z) * .16; vec2 g = cos(a.x) * .55 * vec2(.115, .055) + cos(a.y) * .4 * vec2(-.062, .131) + cos(a.z) * .16 * vec2(.19, -.16); return vec3(y, g); }
float alSol(vec3 w, vec3 n){ vec4 q = uLuzM * vec4(w + n * .10, 1.); vec3 s = q.xyz * .5 + .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1. || s.z > 1.) return 1.; float a = 0.; vec2 f = fract(s.xy / uSomR - .5), b = (floor(s.xy / uSomR - .5) + .5) * uSomR; float z = s.z - .0006;
  for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) { float w0 = (i == -1 ? 1. - f.x : i == 2 ? f.x : 1.) * (j == -1 ? 1. - f.y : j == 2 ? f.y : 1.); a += w0 * step(z, texture(tSombra, b + vec2(i, j) * uSomR).r); } return a / 9.; }
vec3 aire(vec3 c, vec3 w){ if (uMapa > .5) return c; float d = distance(w, uOjo); return mix(c, uNiebla.rgb, (1. - exp(-pow(d * uNiebla.w, 1.35))) * .92); }
`;
const VERT = /* glsl */`
in vec3 color; in vec4 dat;
#ifdef USE_INSTANCING
in vec3 iA; in vec3 iB; in vec4 iC;
#endif
uniform vec3 uBand[18];
out vec3 vC, vW, vN, vNv; out vec2 vU; out vec4 vX; flat out vec4 vD; flat out vec4 vI; flat out float vId;
`, VCUERPO = /* glsl */`
  mat4 M = modelMatrix; vec4 ic = vec4(0.); vec3 a = vec3(1.), b = vec3(1.); float gi = 0.;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix; a = iA; b = iB; ic = iC; gi = float(gl_InstanceID);
  #endif
  vec3 q = position; int mt = int(dat.y + .5); vec4 w = M * vec4(q, 1.); float fase = ic.z * 6.283;
  if (mt == 3 || mt == 9) { float k = dat.w; w.x += k * sin(uT * 1.7 + w.x * .35 + w.z * .28 + fase) * .16; w.z += k * cos(uT * 1.3 + w.x * .31 + fase) * .12; if (mt == 9) w.y += k * sin(uT * 3.1 + uv.x * 5. + fase) * .10; }
`;
const FRAG = /* glsl */`
in vec3 vC, vW, vN, vNv; in vec2 vU; in vec4 vX; flat in vec4 vD; flat in vec4 vI; flat in float vId; layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oG;
uniform sampler2D tNum; uniform vec3 uTie[48], uNub[3]; uniform float uCima[8];
float raya(float x, float paso, float an){ float q = fwidth(x), d = abs(fract(x / paso) - .5) * paso; return (1. - smoothstep(paso * .5 - an - q, paso * .5 - an + q * .2, paso * .5 - (paso * .5 - d))) ; }
float junta(float x, float paso, float an){ float q = fwidth(x), d = min(fract(x / paso), 1. - fract(x / paso)) * paso; return (1. - smoothstep(an, an + q * 1.2, d)) * clamp(1.6 - q * 3.5 / paso, 0., 1.); }
void main(){
  #ifdef PROF
  oC = vec4(1.); oG = vec4(1.); return;
  #endif
  int mt = int(vD.y + .5); vec3 N = normalize(vN), V = uMapa > .5 ? normalize(uOjo) : normalize(uOjo - vW); vec3 c = vC; float br = 0., em = 0., li = 1.; vec2 u = vU; float lejos = clamp(fwidth(u.x) + fwidth(u.y), 0., 1.);
  if (!gl_FrontFacing && (mt == 9 || mt == 3)) N = -N;
  if (uEspejo > .5 && vW.y < 0.02) discard;
  if (mt == 1) { float d = smoothstep(.47, .5, abs(fract((u.x + u.y * .8) * .55 + .2) - .5)); c = mix(c, c * .72 + vec3(.05, .12, .2), smoothstep(.0, 1.2, u.y) * .0 + .15); c = mix(c, vec3(.93, .985, 1.), d * .55); br = .6; float en = step(.42, fract(vI.z * 7.13 + vD.z * 31.7)); float k = uNoche * en; c = mix(c, vec3(1., .80, .36), k * .92); em = k * .85; }
  else if (mt == 2) { em = .35 + .65 * uNoche; }
  else if (mt == 3) { vec2 g = vec2(vW.x * 1.7 + vW.y * .9, vW.z * 1.7 - vW.y * 1.3); vec2 i = floor(g), o = h2(i) * .5 + .25; float l = 1. - smoothstep(.16, .20 + fwidth(g.x), length((fract(g) - o) * vec2(1., 1.9))); l *= clamp(1.5 - fwidth(g.x) * 2.2, 0., 1.); c *= mix(1., h1(i + 3.) < .5 ? .84 : 1.17, l * step(h1(i), .72)); }
  else if (mt == 4) { br = 1.; }
  else if (mt == 5) { float j = junta(u.y, .34, .022); float t = h1(vec2(floor(u.y / .34), 3.)); j = max(j, junta(u.x + t * 3., 2.6, .02) * .8); c *= mix(.93, 1.06, t); c *= 1. - .38 * j; }
  else if (mt == 6) { float f = floor(u.y / .42), x = u.x / .5 + mod(f, 2.) * .5, y = fract(u.y / .42), k = abs(fract(x) - .5) * 2.; float b = 1. - smoothstep(.0, .16 + lejos, abs(y - .22 - (1. - sqrt(max(0., 1. - k * k))) * .5)); c *= mix(.92, 1.07, h1(vec2(floor(x), f))); c *= 1. - .34 * b * clamp(1.5 - lejos * 4., 0., 1.); }
  else if (mt == 7) { float f = floor(u.y / .32); float j = max(junta(u.y, .32, .025), junta(u.x + mod(f, 2.) * .4, .8, .025)); c *= mix(.9, 1.08, h1(vec2(floor((u.x + mod(f, 2.) * .4) / .8), f))); c = mix(c, c * 1.22 + .04, j * .55); }
  else if (mt == 8) { float s = sin(u.x * 6.283 / .36); c *= 1. + .11 * s * clamp(1.4 - lejos * 5., 0., 1.); br = .35; }
  else if (mt == 9) { c *= 1. - .10 * junta(u.x, .9, .02); }
  else if (mt == 10) { float f = floor(u.y / .55), y = fract(u.y / .55); c *= mix(.82, 1.08, smoothstep(.0, .5, y)) * mix(.90, 1.08, h1(vec2(floor(u.x * 7.), f))); }
  else if (mt == 11) { float j = max(junta(u.x, 1.7, .02), junta(u.y, 1.25, .02)); vec2 r = abs(vec2(fract(u.x / 1.7 * 5.) - .5, fract(u.y / 1.25) - .12)); c *= 1. - .28 * j; br = .45; }
  else if (mt == 12) { c = mix(c, vec3(1.), step(.93, h1(floor(vW.xz * 2.2))) * .4); }
  else if (mt == 14) { vec2 e = fwidth(vU); float n = vI.y; int k = int(floor(vU.x * 7.)); float x = fract(vU.x * 7.); int d = k == 0 || k == 1 ? 10 : k == 2 ? 11 : int(mod(floor(n / pow(10., float(6 - k)) + .0001), 10.)); vec4 t = texture(tNum, vec2((float(d) + clamp(x, .02, .98)) / 12., vU.y)); if (t.r < .5) discard; li = 0.; }
  else if (mt == 15) { float f = floor(u.y / .62), x = u.x / 1.15 + h1(vec2(f, 7.)) * .9; c *= mix(.90, 1.09, h1(vec2(floor(x), f))); c *= 1. - .30 * max(junta(u.y, .62, .03), junta(x * 1.15, 1.15, .03)); }
  else if (mt == 16) { c *= 1. - .3 * junta(u.x + u.y * .8, .22, .03); }
  else if (mt == 17) { float s = vn(vec2(u.x * 2.4, u.y * .35 + uT * 2.2)); c = mix(c, vec3(1.), smoothstep(.55, .62, s)); em = .25; li = .25; }
  else if (mt == 20) {
    int r = int(vD.x + .5) * 8; float n = fb(vW.xz * .11), n2 = vn(vW.xz * .55), y = vW.y, s = N.y; vec3 ar = uTie[r], ar2 = uTie[r + 1], hi = uTie[r + 2], hi2 = uTie[r + 3], ro = uTie[r + 4], ro2 = uTie[r + 5], ci = uTie[r + 6], ciu = uTie[r + 7];
    float q = fwidth(n) + .008; c = mix(hi, hi2, smoothstep(.5 - q, .5 + q, n + (n2 - .5) * .08)); c = mix(c, hi * 1.09, smoothstep(.66 - q, .66 + q, n) * .8);
    vec2 g = floor(vW.xz * .9), o = h2(g); vec2 e = fract(vW.xz * .9) - .25 - o * .5; float mota = step(h1(g + 5.), .34) * (1. - smoothstep(.10, .14 + fwidth(vW.x) * .9, length(e * vec2(1., 2.4)))) * clamp(1.4 - fwidth(vW.x) * 3., 0., 1.); c = mix(c, hi * 1.22, mota * .65);
    c = mix(c, ciu, smoothstep(.45, .55, vX.x + (n2 - .5) * .35)); float ca = smoothstep(uCima[r / 8] - .4, uCima[r / 8] + .4, y + (n - .5) * 9. + (n2 - .5) * 1.5);
    float st = smoothstep(.45, .55, fract(y * .42 + n * 1.4)); vec3 pe = mix(ro, ro2, st) * mix(.93, 1.05, step(.5, vn(vec2(vW.x + vW.z, y * 1.5) * .7))); float cor = smoothstep(.76, .72, s + (n2 - .5) * .10); c = mix(c, ci, ca * smoothstep(.55, .66, s + (n2 - .5) * .1)); c = mix(c, pe, cor * (1. - ca * smoothstep(.55, .66, s)));
    float pl = smoothstep(1.75, 1.35, y + (n2 - .5) * .7) * (1. - smoothstep(.45, .55, vX.x)); c = mix(c, mix(ar, ar2, smoothstep(.75, .42, y + (n2 - .5) * .25)), pl * smoothstep(.6, .75, s)); li = .55 * cor + .12;
  }
  vec3 L = uSol; float nl = dot(N, L), so = 1.;
  if (mt == 13) { float t = nl * .62 + N.y * .38; c = mix(uNub[2], uNub[1], smoothstep(-.42, -.30, t)); c = mix(c, uNub[0], smoothstep(.10, .20, t)); c += vec3(.5, .5, .65) * uFlash * smoothstep(-.2, .6, vD.w); oC = vec4(aire(c, vW), 1.); oG = vec4(vNv.xy * .5 + .5, vId, .0); return; }
  so = uEspejo > .5 ? 1. : alSol(vW, N); float tr = mt == 3 || mt == 9 ? .22 : 0.;
  float dir = smoothstep(-.02 - tr, .05 - tr, nl) * so, cla = smoothstep(.52, .58, nl) * so; vec3 luz = c * uLuz, som = c * uSom + uRel * (.55 + .45 * N.y); vec3 r = mix(som, mix(luz * .90, luz * 1.035 + .012, cla), dir);
  r += c * .055 * max(0., -N.y) * uLuz; float f = pow(1. - max(0., dot(N, V)), 3.); r = mix(r, mix(c, vec3(1.), .45), smoothstep(.55, .72, f) * .30 * mix(.3, 1., dir));
  if (br > 0.) { vec3 H = normalize(L + V); r = mix(r, vec3(1.), smoothstep(.955, .97, dot(N, H)) * so * br * .75); r = mix(r, mix(r, vec3(.72, .88, 1.), .5), smoothstep(.35, .55, f) * br * .5); }
  r = mix(r, c * 1.12 + .03, em); r += c * uFlash * .55 * max(0., .4 + .6 * N.y);
  oC = vec4(aire(clamp(r, 0., 1.), vW), clamp(em * uNoche, 0., 1.) * .5 + .5); oG = vec4(normalize(vNv).xy * .5 + .5, vId, li);
}`;
const vertice = `${COMUN}${VERT}void main(){ ${VCUERPO}
  vec3 n = normalize(mat3(M) * normal); vC = color; int k = int(dat.x + .5); if (mt != 20) { if (k == 1) vC *= a; else if (k == 2) vC *= b; else if (k > 2) vC *= uBand[int(ic.x + .5) * 3 + k - 3]; }
  vW = w.xyz; vN = n; vX = vec4(color, 0.); if (uEspejo > .5) { vW.y = -vW.y; vN.y = -vN.y; } vNv = mat3(viewMatrix) * n; vU = uv; vD = dat; vI = ic; vId = mt == 20 ? 0.996 : fract(dat.z + gi * .3819); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: vertice, fragmentShader: COMUN + FRAG, side: THREE.DoubleSide });
export const matSombra = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, defines: { PROF: 1 }, vertexShader: vertice, fragmentShader: COMUN + FRAG, side: THREE.DoubleSide });

// Mar: color por distancia a la costa y por región, redes de espuma, olas dibujadas a trazos, estelas, reflejos y sombras de nubes.
export const matMar = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, side: THREE.DoubleSide, vertexShader: `${COMUN} out vec3 vW, vN; out float vH; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vec3 o = olas(w.xz, uT); float lej = uMapa > .5 ? 0. : 1. - smoothstep(180., 420., distance(w.xz, uOjo.xz)); w.y += o.x * uOla * lej; vH = o.x; vN = normalize(vec3(-o.y * uOla * lej, 1., -o.z * uOla * lej)); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: /* glsl */`${COMUN}
in vec3 vW, vN; in float vH; layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oG; uniform sampler2D tCampo, tEspuma, tReflejo; uniform vec4 uCampo, uEsp, uCen[6], uSolW; uniform vec3 uAgua[18]; uniform float uHayRef; uniform vec2 uRes;
float red(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), q = h2(i + o); q = .5 + .42 * sin(uT * .55 + 6.283 * q); float d = length(o + q - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
float trazos(vec2 p, vec2 cel, float prob, float lon, float gr){ vec2 g = p / cel, i = floor(g); float s = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 k = i + vec2(x, y), h = h2(k); if (h1(k + 31.) > prob) continue; float t = fract(uT * .10 + h.x * 7.), vi = smoothstep(0., .25, t) * smoothstep(1., .7, t); vec2 c = (k + .5 + (h - .5) * .62) * cel; vec2 q = p - c; q.x -= t * 1.6; float L = lon * mix(.65, 1.2, h.y), u = q.x / L; if (abs(u) > 1.05) continue; float arco = q.y - (L * .20) * (cos(u * 3.1416) * .5 - .5 + .35 * cos(u * 9.42) * .25); float an = gr * (1. - u * u) * vi, aa = fwidth(p.y) * .9; s = max(s, 1. - smoothstep(an - aa, an + aa, abs(arco))) ; } return s; }
void main(){
  vec2 p = vW.xz; vec2 cu = (p - uCampo.xy) / uCampo.zw; float dc = 60.; if (cu.x > 0. && cu.y > 0. && cu.x < 1. && cu.y < 1.) dc = texture(tCampo, cu).r * 80. - 20.; else dc = 60.;
  float n = fb(p * .035 + uT * .01), n1 = vn(p * .16 + uT * .06), n2 = vn(p * .55 - uT * .12); vec3 po = vec3(0.), me = vec3(0.), ho = vec3(0.); float sw = 0.; vec2 pw = p + (n - .5) * 130.; for (int i = 0; i < 6; i++) { vec2 d = (pw - uCen[i].xy) / uCen[i].z; float w = exp(-dot(d, d) * 2.6) + 1e-5; w *= w; po += uAgua[i * 3] * w; me += uAgua[i * 3 + 1] * w; ho += uAgua[i * 3 + 2] * w; sw += w; } po /= sw; me /= sw; ho /= sw;
  float d = dc + (n1 - .5) * 2.6 + (n - .5) * 7.; vec3 c = mix(po, me, smoothstep(4., 9., d) * .55 + smoothstep(9., 17., d) * .45); c = mix(c, ho, smoothstep(20., 32., d) * .5 + smoothstep(34., 58., d) * .5);
  c *= mix(.95, 1.05, smoothstep(.46, .54, n)); float arre = smoothstep(.60, .66, vn(p * .13 + 40.)) * smoothstep(1.5, 5., dc) * smoothstep(24., 14., dc); c = mix(c, me * .82, arre * .42);
  float px = fwidth(p.x) + fwidth(p.y), cerca = clamp(1.5 - px * .55, 0., 1.); float o3 = smoothstep(.15, .5, vH) - smoothstep(-.15, -.6, vH) * .8; c *= 1. + .055 * o3 * cerca * (1. - uMapa);
  vec2 q = p + vec2(n1, n2) * 2.2; float v = red(q / 8.5); float w1 = (1. - smoothstep(.035, .06 + px * .05, v)) * cerca, w2 = (1. - smoothstep(.03, .055 + px * .08, red(q / 4.1 + 9.))) * clamp(1.4 - px * 1.1, 0., 1.); float zo = smoothstep(.42, .62, vn(p * .045 + 3.)); c = mix(c, mix(po, vec3(1.), .28), w1 * (.16 + .30 * zo) * smoothstep(1., 5., dc)); c = mix(c, vec3(1.), w2 * .42 * smoothstep(15., 6., dc) * smoothstep(1.2, 3., dc));
  float so = alSol(vec3(p.x, 0., p.y), vec3(0., 1., 0.)); vec3 r = c * mix(uSom * 1.12, uLuz, so); r = mix(r, r * vec3(.80, .85, .95), smoothstep(.565, .60, fb(p * .0065 + vec2(uT * .004, 7.))) * .55);
  vec3 V = uMapa > .5 ? normalize(uOjo) : normalize(uOjo - vW); if (uHayRef > .5 && uMapa < .5) { vec2 s = gl_FragCoord.xy / uRes; float dist = distance(uOjo, vW); s.y += (vN.z * 1.2 + (n2 - .5) * .10) * .10 * clamp(30. / dist, .1, 1.); s.x += (vN.x * 1.2 + (n1 - .5) * .12) * .10 * clamp(30. / dist, .1, 1.); vec4 re = texture(tReflejo, s); float fr = pow(1. - max(0., dot(normalize(mix(vec3(0., 1., 0.), vN, .5)), V)), 2.2); r = mix(r, mix(r * .86, re.rgb, .72), re.a * smoothstep(.02, .06, fr) * (.26 + .5 * fr)); r = mix(r, uNiebla.rgb, fr * fr * .28 * (1. - re.a)); }
  float t1 = uMapa > .5 ? trazos(p, vec2(30., 21.), .42, 8.5, .95) * .72 : trazos(p, vec2(15., 9.), .40, 4.4, .20) * .85 * clamp(1.6 - px * .8, 0., 1.); r = mix(r, vec3(1.), t1 * smoothstep(5., 10., dc) * mix(.55, 1., so) * (uMapa > .5 ? .62 : .8));
  float a = 1.1 + .55 * sin(uT * .9 + n * 14.) + n2 * .9; float es = 1. - smoothstep(a, a + .22 + px, dc); float pos = 3.6 + 1.1 * sin(uT * .6 + n * 11.) + n1 * 1.4, es2 = (1. - smoothstep(.16, .30 + px, abs(dc - pos))) * step(.38, n2 * .6 + n1 * .5); r = mix(r, mix(uSom + .28, vec3(1.), so) , max(es, es2 * .8));
  vec2 eu = (p - uEsp.xy) / uEsp.zw; if (eu.x > 0. && eu.y > 0. && eu.x < 1. && eu.y < 1.) { vec4 e = texture(tEspuma, eu); float k = e.r + (n2 - .5) * .35 * step(.02, e.r); r = mix(r, mix(uSom + .30, vec3(1.), so), smoothstep(.44, .52, k)); r = mix(r, mix(r, vec3(1.), .35), smoothstep(.16, .24, k) * .7); }
  if (uMapa < .5) { vec3 R = reflect(-V, normalize(vN + vec3(n2 - .5, 0., n1 - .5) * .35)); float g = pow(max(0., dot(R, uSol)), 60.); vec2 k = floor(p * 1.4); float ch = step(.90, h1(k + floor(uT * 2.5 + h1(k) * 9.))) * (1. - smoothstep(.12, .2, length(fract(p * 1.4) - .5))); r = mix(r, vec3(1., .98, .9), clamp(g * 2.2, 0., 1.) * ch * so); r = mix(r, uSolW.rgb, clamp(g * 1.2, 0., .55) * uSolW.w); }
  r += r * uFlash * .5; oC = vec4(aire(clamp(r, 0., 1.), vW), .5); oG = vec4(.5, .5, 0., 0.);
}` });
export const olaY = (x, z, t) => { const a = x * .115 + z * .055 + t * .95, b = x * -.062 + z * .131 + t * .74, c = x * .19 - z * .16 + t * 1.35; return [Math.sin(a) * .55 + Math.sin(b) * .4 + Math.sin(c) * .16, Math.cos(a) * .55 * .115 + Math.cos(b) * .4 * -.062 + Math.cos(c) * .16 * .19, Math.cos(a) * .55 * .055 + Math.cos(b) * .4 * .131 + Math.cos(c) * .16 * -.16]; };

// Espuma de cada barco: se dibuja vista desde arriba en una textura que lee el mar (vale para miles de barcos).
export const matEspuma = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, vertexShader: `${COMUN} in vec4 iE; out vec2 vP; flat out vec4 vE; void main(){ vE = iE; float L = iE.x, B = iE.y; vP = vec2(mix(-L * (1.05 + iE.z * 3.2), L * .85, position.x), position.y * (B * 1.5 + iE.z * L * .75)); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(vP.x, 0., vP.y, 1.); }`, fragmentShader: `${COMUN} in vec2 vP; flat in vec4 vE; layout(location = 0) out vec4 oC;
void main(){ float L = vE.x * .5, B = vE.y * .5, v = vE.z; vec2 p = vP; float t = clamp((p.x + L) / (2. * L), 0., 1.), an = B * (t < .55 ? 1. : sqrt(max(0., 1. - pow((t - .55) / .45, 2.2)))); float dx = max(max(-L - p.x, p.x - L), 0.), dy = max(abs(p.y) - an, 0.), d = length(vec2(dx, dy)); float n = vn(p * 1.9 + vec2(uT * 1.5 * (v + .2), vE.w * 40.)); float k = (1. - smoothstep(.25, .75 + v * .5, d + (n - .5) * .7)) * .95;
  if (v > .02 && p.x < L) { float x = L - p.x, a = abs(p.y) - (.30 * x * (1. - .25 * smoothstep(0., 6. * L, x)) + B * .15), g = mix(.55, 1.5, smoothstep(0., 5. * L, x)); float V = (1. - smoothstep(g * .4, g, abs(a) + (n - .5) * 1.1)) * smoothstep(L * (2. + v * 6.2), L * 2., x); float es = p.x < -L ? (1. - smoothstep(an * .55, B * 1.1, abs(p.y) + (n - .5) * 1.4)) * smoothstep(L * (2. + v * 5.), L * 2., x) : 0.; k = max(k, max(V * .85, es * (.35 + .5 * step(.5, vn(p * vec2(.8, 1.7) + vec2(uT * 2., 0.)))))); } oC = vec4(k, 0., 0., 1.); }` });

const PANT = 'out vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', pasada = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: PANT, fragmentShader: 'precision highp float; in vec2 vU; out vec4 o;' + f, depthTest: false, depthWrite: false });
/** Dibujante: junta todas las pasadas. ancho × alto finales; ss = cuántas veces más grande se pinta para que la línea salga limpia. */
export class Estudio {
  constructor(ancho, alto, ss = 2, sombra = 4096) {
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; THREE.ColorManagement.enabled = false; r.autoClear = false; r.setPixelRatio(1); document.body.appendChild(r.domElement); r.info.autoReset = false;
    this.mira = sombra; const S = this.S = new THREE.WebGLRenderTarget(sombra, sombra, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); S.depthTexture = new THREE.DepthTexture(sombra, sombra, THREE.UnsignedIntType); U.tSombra.value = S.depthTexture; U.uSomR.value = 1 / sombra; this.camSol = new THREE.OrthographicCamera(); this.E = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: false }); U.tEspuma.value = this.E.texture; this.camEsp = new THREE.OrthographicCamera(); this.escEsp = new THREE.Scene();
    this.escena = new THREE.Scene(); this.mar = null; this.tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.tri.frustumCulled = false; this.escP = new THREE.Scene(); this.escP.add(this.tri); this.camP = new THREE.Camera();
    const u = this.u = { tC: { value: null }, tG: { value: null }, tD: { value: null }, uR: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector4() }, uTinta: { value: new THREE.Vector3() }, uGr: { value: 1 }, uAO: { value: 1 }, uOrto: { value: 0 }, uCielo: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uHalo: { value: new THREE.Vector3() }, uInv: { value: new THREE.Matrix4() }, uSol: U.uSol, uNoche: U.uNoche, uT: U.uT, uFlash: U.uFlash, tB: { value: null }, uV: { value: .22 }, uBr: { value: .5 }, uDir: { value: new THREE.Vector2() }, uMar: { value: new THREE.Vector4(0, 0, 1, 1) } };
    this.pTinta = pasada(/* glsl */`uniform sampler2D tC, tG, tD; uniform vec2 uR; uniform vec4 uNF; uniform vec3 uTinta, uCielo[3], uHalo, uSol; uniform float uGr, uAO, uOrto, uNoche, uT, uFlash; uniform mat4 uInv;
      float z(vec2 p){ float d = texture(tD, p).r; return uOrto > .5 ? mix(uNF.x, uNF.y, d) : uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
      float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      void main(){ vec4 c = texture(tC, vU), g = texture(tG, vU); float raw = texture(tD, vU).r, d0 = z(vU);
        if (raw >= 1. && uOrto < .5) { vec4 a = uInv * vec4(vU * 2. - 1., 1., 1.); vec3 v = normalize(a.xyz / a.w); float e = v.y; vec3 s = mix(uCielo[2], uCielo[1], smoothstep(.0, .17, e)); s = mix(s, uCielo[0], smoothstep(.12, .62, e)); float k = max(0., dot(v, uSol)); s = mix(s, uHalo, smoothstep(.80, 1., k) * .35 + smoothstep(.985, .988, k) * .4 + smoothstep(.9952, .9958, k) * .6 * step(uNoche, .6));
          if (uNoche > .5) { vec2 q = v.xz / (v.y + .35) * 46.; vec2 i = floor(q); float b = step(.955, h1(i)) * (1. - smoothstep(.06, .13, length(fract(q) - .5))); s = mix(s, vec3(1.), b * smoothstep(.12, .4, e) * .9); } s += uFlash * vec3(.25, .22, .4); c = vec4(s, .5); }
        float t = clamp(uGr * (uOrto > .5 ? 1. : clamp(70. / d0, .55, 1.55)), .7, 6.), b = 0.; vec2 e = t / uR; vec3 n0 = vec3(g.xy * 2. - 1., 0.); n0.z = sqrt(max(0., 1. - dot(n0.xy, n0.xy)));
        for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)) * e; vec4 h = texture(tG, vU + o); float d1 = z(vU + o); vec3 n1 = vec3(h.xy * 2. - 1., 0.); n1.z = sqrt(max(0., 1. - dot(n1.xy, n1.xy))); float w = d1 < d0 ? h.w : g.w, dif = abs(d1 - d0), k = 0.; if (abs(h.z - g.z) > .003) k = smoothstep(.0, .001, dif + .01); else k = max(smoothstep(.72, .45, dot(n0, n1)) * .75, smoothstep(.035, .07, dif / min(d0, d1) * (uOrto > .5 ? 400. : 1.))); b = max(b, k * w); }
        if (uAO > 0. && raw < 1.) { float o = 0., uRa = uOrto > .5 ? 2.2 : uAO, R = uOrto > .5 ? uAO : uAO / d0, q0 = 1. / d0; for (int i = 0; i < 9; i++) { float a = float(i) * 2.4, q = sqrt((float(i) + .5) / 9.); vec2 k = vec2(cos(a), sin(a) * uR.x / uR.y) * q * R; float z1 = z(vU + k), z2 = z(vU - k), a1 = uOrto > .5 ? d0 - z1 : (1. / z1 - q0) * d0 * d0, a2 = uOrto > .5 ? d0 - z2 : (1. / z2 - q0) * d0 * d0; a1 *= smoothstep(uRa * 2.6, uRa, abs(a1)); a2 *= smoothstep(uRa * 2.6, uRa, abs(a2)); o += smoothstep(.02, .5, (a1 + a2) * .5 / uRa); } o /= 9.; c.rgb *= mix(vec3(1.), vec3(.58, .58, .78), smoothstep(.10, .62, o) * .8); }
        float lej = uOrto > .5 ? 1. : smoothstep(620., 120., d0); vec3 ti = mix(uTinta, c.rgb * .30, .38); o = vec4(mix(c.rgb, ti, b * .92 * mix(.12, 1., lej)), c.a); }`, u);
    this.pBrillo = pasada(`uniform sampler2D tC; uniform float uNoche; void main(){ vec4 c = texture(tC, vU); float l = max(c.r, max(c.g, c.b)), em = max(0., c.a * 2. - 1.); o = vec4(c.rgb * (smoothstep(.94, 1.06, l) * .22 + em * 2.2), 1.); }`, u); this.pBorra = pasada(`uniform sampler2D tC; uniform vec2 uDir; void main(){ vec4 s = texture(tC, vU) * .227; s += (texture(tC, vU + uDir * 1.385) + texture(tC, vU - uDir * 1.385)) * .316; s += (texture(tC, vU + uDir * 3.23) + texture(tC, vU - uDir * 3.23)) * .0703; o = s; }`, u);
    this.pFin = pasada(`uniform sampler2D tC, tB; uniform float uV, uBr; uniform vec4 uMar; void main(){ vec3 c = texture(tC, vU).rgb + texture(tB, vU).rgb * uBr; vec2 q = uMar.xy + vU * uMar.zw - .5; c *= 1. - uV * smoothstep(.32, .86, length(q * vec2(.92, 1.))); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.08); c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), .16); o = vec4(c, 1.); }`, u); this.tam(ancho, alto, ss);
  }
  tam(w, h, ss = this.ss) {
    this.w = w; this.h = h; this.ss = ss; const W = Math.round(w * ss), H = Math.round(h * ss); for (const k of ['A', 'T', 'R', 'B1', 'B2']) this[k]?.dispose(); this.r.setSize(w, h, false); const A = this.A = new THREE.WebGLRenderTarget(W, H, { count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); A.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.T = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }); this.R = new THREE.WebGLRenderTarget(W >> 1, H >> 1); this.B1 = new THREE.WebGLRenderTarget(w >> 2, h >> 2, { depthBuffer: false }); this.B2 = new THREE.WebGLRenderTarget(w >> 2, h >> 2, { depthBuffer: false });
  }
  ambiente(a) { const q = typeof a === 'string' ? AMBIENTES[a] : a, v = (u, c) => u.set(...(typeof c === 'string' ? rgb(c) : c)); this.amb = q; U.uSol.value.set(...q.sol).normalize(); v(U.uLuz.value, q.luz); v(U.uSom.value, q.sombra); v(U.uRel.value, q.relleno); U.uNiebla.value.set(...rgb(q.niebla), q.nd); U.uNoche.value = q.noche; q.nubes.forEach((c, i) => v(U.uNub.value[i], c)); q.cielo.forEach((c, i) => v(this.u.uCielo.value[i], c)); v(this.u.uHalo.value, q.halo); v(this.u.uTinta.value, q.tinta); U.uSolW.value.set(...rgb(q.halo), q.brilloSol ?? .5); }
  paso(m, des, hacia) { this.tri.material = m; this.r.setRenderTarget(hacia); if (hacia) this.r.clear(true, false, false); this.r.render(this.escP, this.camP); }
  /** zona: [x, z, radio] que cubren las sombras y la espuma */
  pinta(cam, { zona = [0, 0, 80], tinta = 1.6, ao = .9, reflejo = true, alto = 60, brillo = .55, vineta = .22, trozo = null } = {}) {
    const r = this.r, [zx, zz, R] = zona, s = U.uSol.value; cam.updateMatrixWorld(); U.uOjo.value.copy(cam.isOrthographicCamera ? cam.getWorldDirection(new THREE.Vector3()).negate() : cam.position); U.uMapa.value = cam.isOrthographicCamera ? 1 : 0; const fondo = this.amb ? rgb(this.amb.niebla) : [1, 1, 1];
    const cs = this.camSol; cs.left = -R; cs.right = R; cs.top = R; cs.bottom = -R; cs.near = 1; cs.far = 4 * R + alto * 4; cs.position.set(zx, 0, zz).addScaledVector(s, 2 * R + alto * 2); cs.up.set(0, 1, 0); cs.lookAt(zx, 0, zz); const paso = 2 * R / this.mira, q = new THREE.Vector3(zx, 0, zz).applyQuaternion(cs.quaternion.clone().invert()), aj = new THREE.Vector3(Math.round(q.x / paso) * paso - q.x, Math.round(q.y / paso) * paso - q.y, 0).applyQuaternion(cs.quaternion); cs.position.add(aj); cs.updateProjectionMatrix(); cs.updateMatrixWorld(); U.uLuzM.value.multiplyMatrices(cs.projectionMatrix, cs.matrixWorldInverse);
    const ver = this.mar?.visible, no = []; if (this.mar) this.mar.visible = false; this.escena.traverse(o => { if (o.userData.sinSombra && o.visible) { no.push(o); o.visible = false; } }); this.escena.overrideMaterial = matSombra; U.tSombra.value = null; r.setRenderTarget(this.S); r.setClearColor(0xffffff, 1); r.clear(); r.render(this.escena, cs); this.escena.overrideMaterial = null; U.tSombra.value = this.S.depthTexture; for (const o of no) o.visible = true;
    const ce = this.camEsp; ce.left = -R; ce.right = R; ce.top = R; ce.bottom = -R; ce.near = 0; ce.far = 200; ce.position.set(zx, 100, zz); ce.up.set(0, 0, -1); ce.lookAt(zx, 0, zz); ce.updateProjectionMatrix(); U.uEsp.value.set(zx - R, zz + R, 2 * R, -2 * R); r.setRenderTarget(this.E); r.setClearColor(0x000000, 1); r.clear(); if (this.escEsp.children.length) r.render(this.escEsp, ce);
    const ref = reflejo && !cam.isOrthographicCamera && this.mar; U.uHayRef.value = ref ? 1 : 0; if (ref) { U.uEspejo.value = 1; U.tReflejo.value = null; this.escena.scale.y = -1; this.escena.updateMatrixWorld(true); r.setRenderTarget(this.R); r.setClearColor(new THREE.Color(...fondo), 0); r.clear(); r.render(this.escena, cam); this.escena.scale.y = 1; this.escena.updateMatrixWorld(true); U.uEspejo.value = 0; U.tReflejo.value = this.R.texture; } if (this.mar) this.mar.visible = ver;
    U.uRes.value.set(this.A.width, this.A.height); r.setRenderTarget(this.A); r.setClearColor(new THREE.Color(...fondo), .5); r.clear(); r.render(this.escena, cam);
    const u = this.u; u.tC.value = this.A.textures[0]; u.tG.value = this.A.textures[1]; u.tD.value = this.A.depthTexture; u.uR.value.set(this.A.width, this.A.height); u.uNF.value.set(cam.near, cam.far, 0, 0); u.uGr.value = tinta * this.ss / 2; u.uAO.value = ao; u.uOrto.value = cam.isOrthographicCamera ? 1 : 0; u.uInv.value.copy(cam.projectionMatrixInverse).premultiply(new THREE.Matrix4().extractRotation(cam.matrixWorld)); u.uBr.value = brillo; u.uV.value = vineta; trozo ? u.uMar.value.set(...trozo) : u.uMar.value.set(0, 0, 1, 1);
    this.paso(this.pTinta, 0, this.T); u.tC.value = this.T.texture; this.paso(this.pBrillo, 0, this.B1); for (let i = 0; i < 3; i++) { const k = 1 + i * 1.7; u.tC.value = this.B1.texture; u.uDir.value.set(k / this.B1.width, 0); this.paso(this.pBorra, 0, this.B2); u.tC.value = this.B2.texture; u.uDir.value.set(0, k / this.B1.height); this.paso(this.pBorra, 0, this.B1); } u.tC.value = this.T.texture; u.tB.value = this.B1.texture; this.paso(this.pFin, 0, null);
  }
}

/** Copias de una pieza: lista de { m: Matrix4, a: [r,g,b], b: [r,g,b], c: [región, número, fase, extra] } */
export function copias(geo, L, o = {}) {
  const n = L.length, g = geo.clone ? geo : geo.fin(), k = new THREE.InstancedMesh(g, material, Math.max(1, n)); k.count = n; const A = new Float32Array(Math.max(1, n) * 3).fill(1), B = new Float32Array(Math.max(1, n) * 3).fill(1), C = new Float32Array(Math.max(1, n) * 4); L.forEach((q, i) => { k.setMatrixAt(i, q.m); if (q.a) A.set(q.a, 3 * i); if (q.b) B.set(q.b, 3 * i); if (q.c) C.set(q.c, 4 * i); });
  const h = new THREE.BufferGeometry(); for (const t in g.attributes) h.setAttribute(t, g.attributes[t]); h.setIndex(g.index); h.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 3)); h.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 3)); h.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); h.boundingSphere = g.boundingSphere; k.geometry = h; k.frustumCulled = o.corta ?? false; Object.assign(k.userData, o); return k;
}
