// LOS COCHES Y FURGONETAS aparcados: copia de projects/bomberados_ptt/web/abajo_coche.js. coche('furgoneta' | 'berlina' | 'utilitario' | 'todocamino') → { P pintura, V varios, C cristal }: cada Lote, .geo(THREE); x hacia el morro
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const az = (...k) => { let h = 2166136261; for (const x of k) { h = Math.imul(h ^ Math.round(x * 1000), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const ar = (a, b, ...k) => a + (b - a) * az(...k), el = (L, ...k) => L[Math.min(L.length - 1, Math.floor(az(...k) * L.length))];
const li = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const rgb = (h, f = 1) => [li((h >> 16 & 255) / 255) * f, li((h >> 8 & 255) / 255) * f, li((h & 255) / 255) * f];
export const por = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

export class Lote {                                                // una malla que crece: posición, normal, uv y color
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(P, N, U, C) { this.p.push(P[0], P[1], P[2]); this.n.push(N[0], N[1], N[2]); this.u.push(U[0], U[1]); this.c.push(C[0], C[1], C[2]); return this.p.length / 3 - 1; }
  // cuadrilátero antihorario; uv: [[u, v] × 4] o nada (metros de mundo según la normal); C: un color o cuatro
  q(a, b, c, d, C, uv, N) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = N || n.map(x => x / l);
    const A = n.map(Math.abs), w = p => (A[1] >= A[0] && A[1] >= A[2] ? [p[0], -p[2]] : A[0] > A[2] ? [p[2], p[1]] : [p[0], p[1]]), four = Array.isArray(C[0]), L = [a, b, c, d].map((p, i) => this.v(p, n, uv ? uv[i] : w(p), four ? C[i] : C));
    this.i.push(L[0], L[1], L[2], L[0], L[2], L[3]); return this;
  }
  // caja en un marco (o, u, v, n) de ejes unitarios: a = [u0, v0, d0], b = [u1, v1, d1]; caras «uUvVnN» (minúscula, la de menos)
  caja(M, a, b, C, caras = 'uUvVnN') {
    const P = (i, j, k) => M([a[0], b[0]][i], [a[1], b[1]][j], [a[2], b[2]][k]);
    if (caras.includes('N')) this.q(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), C); if (caras.includes('n')) this.q(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), C);
    if (caras.includes('U')) this.q(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), C); if (caras.includes('u')) this.q(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), C);
    if (caras.includes('V')) this.q(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), C); if (caras.includes('v')) this.q(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), C); return this;
  }
  // tubo de a a b (radios r0, r1), n lados; tapa arriba si se pide
  tubo(a, b, r0, r1, C, n = 8, tapa = false, uvE = 1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map(x => x / l), s = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], x = cz(s, w), y = cz(w, x), A = [], B = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 2 * Math.PI, c = Math.cos(t), e = Math.sin(t), N = [0, 1, 2].map(k => x[k] * c + y[k] * e); A.push(this.v([0, 1, 2].map(k => a[k] + N[k] * r0), N, [i / n * uvE, 0], C)); B.push(this.v([0, 1, 2].map(k => b[k] + N[k] * r1), N, [i / n * uvE, l * uvE], C)); }
    for (let i = 0; i < n; i++) this.i.push(A[i], A[i + 1], B[i + 1], A[i], B[i + 1], B[i]);
    if (tapa) { const o = this.v(b, w, [0.5, 0.5], C), T = []; for (let i = 0; i <= n; i++) { const j = B[i] * 3; T.push(this.v([this.p[j], this.p[j + 1], this.p[j + 2]], w, [0.5, 0.5], C)); } for (let i = 0; i < n; i++) this.i.push(o, T[i], T[i + 1]); } return this;
  }
  geo(THREE) { const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g; }
}
const cz = (a, b) => { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; return c.map(x => x / l); };
// marco de una pared: origen o, u unitario horizontal; v = arriba; la normal n = u × v
export const marco = (o, u) => { const n = [-u[1], 0, u[0]]; return Object.assign((a, b, d) => [o[0] + u[0] * a + n[0] * d, o[1] + b, o[2] + u[1] * a + n[2] * d], { o, u, nor: n }); };
const NEG = rgb(0x232425), GOM = rgb(0x17181a), ALU = rgb(0xb9bdbf), HOR = rgb(0xb7b0a4);
const TIPOS = {
  utilitario: { est: [[2.0, 0.62, 0.36, 0.60], [1.93, 0.76, 0.24, 0.70], [1.65, 0.845, 0.2, 0.80], [1.05, 0.87, 0.2, 0.92], [0.2, 0.88, 0.2, 0.95], [-1.0, 0.88, 0.2, 0.98], [-1.65, 0.865, 0.22, 0.99], [-1.92, 0.81, 0.27, 0.95], [-2.0, 0.70, 0.36, 0.86]], cab: { a: 1.16, b: 0.08, c: -1.30, d: -1.90, h: 1.47, w0: 0.815, w1: 0.60, p: -0.34 }, ej: [1.27, -1.27], r: 0.325 },
  berlina: { est: [[2.27, 0.64, 0.38, 0.58], [2.18, 0.79, 0.25, 0.67], [1.8, 0.875, 0.2, 0.78], [1.05, 0.9, 0.2, 0.89], [0.2, 0.905, 0.2, 0.93], [-1.0, 0.905, 0.2, 0.97], [-1.8, 0.88, 0.22, 0.99], [-2.17, 0.82, 0.28, 0.95], [-2.27, 0.70, 0.40, 0.86]], cab: { a: 1.14, b: 0.02, c: -0.85, d: -1.84, h: 1.43, w0: 0.835, w1: 0.59, p: -0.4 }, ej: [1.42, -1.38], r: 0.335 },
  todocamino: { est: [[2.16, 0.68, 0.44, 0.74], [2.07, 0.82, 0.3, 0.88], [1.7, 0.9, 0.26, 0.97], [1.0, 0.92, 0.26, 1.04], [0.2, 0.925, 0.26, 1.07], [-1.0, 0.925, 0.26, 1.10], [-1.75, 0.905, 0.28, 1.11], [-2.07, 0.86, 0.33, 1.06], [-2.16, 0.74, 0.44, 0.96]], cab: { a: 1.16, b: 0.2, c: -1.45, d: -2.03, h: 1.64, w0: 0.855, w1: 0.65, p: -0.36 }, ej: [1.33, -1.33], r: 0.37 },
  furgoneta: { est: [[2.42, 0.72, 0.42, 0.80], [2.33, 0.86, 0.28, 0.98], [2.0, 0.93, 0.24, 1.10], [1.45, 0.95, 0.24, 1.20], [0.3, 0.955, 0.24, 1.22], [-1.2, 0.955, 0.24, 1.22], [-2.1, 0.95, 0.26, 1.22], [-2.4, 0.93, 0.32, 1.22], [-2.44, 0.88, 0.40, 1.2]], cab: { a: 1.86, b: 0.95, c: -2.30, d: -2.41, h: 1.95, w0: 0.92, w1: 0.80, p: 0.0, ciega: true }, ej: [1.5, -1.5], r: 0.33 },
};
export function coche(tipo) {
  const D = TIPOS[tipo], P = new Lote(), V = new Lote(), C = new Lote(), W1 = [1, 1, 1];                          // P pintura (color de la instancia) · V varios · C cristal
  const sec = ([x, w, yb, yt]) => { const m = mx(yb, yt, 0.5), L = [[w * 0.90, yb], [w * 0.975, yb + 0.07], [w * 1.0, mx(yb, yt, 0.36)], [w * 1.0, m], [w * 0.975, mx(yb, yt, 0.8)], [w * 0.94, yt - 0.02], [w * 0.86, yt + 0.004], [w * 0.45, yt + 0.022], [0, yt + 0.028]]; return L.map(([z, y]) => [x, y, z]).concat(L.slice(0, -1).reverse().map(([z, y]) => [x, y, -z])); };
  // malla continua con normales suaves
  const S = D.est.map(sec), ns = S.length, np = S[0].length, id = S.map(s => s.map(p => P.v(p, [0, 0, 0], [0, 0], W1))); const suma = (a, b, c) => { const g = i => P.p.slice(i * 3, i * 3 + 3), A = g(a), B = g(b), K = g(c), e = B.map((q, i) => q - A[i]), f = K.map((q, i) => q - A[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const i of [a, b, c]) for (let j = 0; j < 3; j++) P.n[i * 3 + j] += n[j]; P.i.push(a, b, c); };
  for (let i = 0; i < ns - 1; i++) for (let j = 0; j < np - 1; j++) { suma(id[i][j], id[i][j + 1], id[i + 1][j + 1]); suma(id[i][j], id[i + 1][j + 1], id[i + 1][j]); }
  const tapa = (k, inv) => { const o = P.v([S[k][0][0] + (inv ? -0.03 : 0.03), mx(S[k][0][1], S[k][8][1], 0.5), 0], [0, 0, 0], [0, 0], W1); for (let j = 0; j < np - 1; j++) inv ? suma(o, id[k][j], id[k][j + 1]) : suma(o, id[k][j + 1], id[k][j]); }; tapa(0, false); tapa(ns - 1, true);
  for (let i = 0; i < P.n.length; i += 3) { const l = Math.hypot(P.n[i], P.n[i + 1], P.n[i + 2]) || 1; P.n[i] /= l; P.n[i + 1] /= l; P.n[i + 2] /= l; }
  // la cabina: anillos por x (parabrisas curvo, techo abombado, luneta), con las normales suavizadas; cada cara, a la pintura o al cristal
  const { a, b, c, d, h, w0, w1, p, ciega } = D.cab, yb = x => { const E = D.est; for (let i = 0; i < E.length - 1; i++) if (x <= E[i][0] && x >= E[i + 1][0]) return mx(E[i][3], E[i + 1][3], (E[i][0] - x) / (E[i][0] - E[i + 1][0])); return E[E.length - 1][3]; };
  const xs = [0, 0.2, 0.45, 0.72, 0.9, 1].map(k => mx(a, b, k)).concat([0.18, 0.4, 0.62, 0.84, 1].map(k => mx(b, c, k)), [0.25, 0.55, 0.8, 1].map(k => mx(c, d, k))), alt = x => (x > b ? mx(yb(a) - 0.01, h - 0.035, Math.pow((a - x) / (a - b), 0.88)) : x > c ? h - 0.035 + 0.035 * Math.sin(Math.PI * Math.pow((b - x) / (b - c), 0.8)) : mx(yb(d) - 0.01, h - 0.035, Math.pow((x - d) / (c - d), 0.72)));
  const anc = y => { const k = cl((y - yb(0)) / (h - yb(0))); return mx(w0, w1, 0.8 * k + 0.2 * k * k); }, ring = x => { const t = alt(x), v = yb(x) - 0.012, r = Math.max(v, t - 0.075), e = Math.max(0.02, Math.min(0.075, t - v)); return [[x, v, anc(v)], [x, mx(v, r, 0.5), anc(mx(v, r, 0.5)) + 0.008], [x, r, anc(r)], [x, t - 0.018, anc(t) - e * 0.35], [x, t, anc(t) - e], [x, t + 0.022, (anc(t) - e) * 0.5], [x, t + 0.028, 0]]; };
  const RG = xs.map(ring).map(r => r.concat(r.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z]))), nr = RG[0].length, NG = RG.map(r => r.map(() => [0, 0, 0])), car = [];
  for (let i = 0; i < RG.length - 1; i++) for (let j = 0; j < nr - 1; j++) { const A = RG[i][j], B = RG[i][j + 1], K = RG[i + 1][j + 1], F = RG[i + 1][j], e = [0, 1, 2].map(q => K[q] - A[q]), f = [0, 1, 2].map(q => F[q] - B[q]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]].map(q => -q), jj = Math.min(j, nr - 2 - j), xm = (xs[i] + xs[i + 1]) / 2, zona = xm > b ? 0 : xm > c ? 1 : 2; for (const [u, v] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) for (let q = 0; q < 3; q++) NG[u][v][q] += n[q];
    const vid = jj < 2 ? !(ciega && xm < 0.1) && xm > c + (ciega ? 0 : 0.05) : jj >= 4 ? (zona === 0 && i > 0) || (zona === 2 && !ciega && i < RG.length - 2) : false; car.push([i, j, vid]); }
  const nm = n => { const l = Math.hypot(...n) || 1; return n.map(q => q / l); }, sg = nm(NG[7][6])[1] < 0 ? -1 : 1; for (const [i, j, vid] of car) { const l = vid ? C : P, I = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([u, v]) => l.v(RG[u][v], nm(NG[u][v]).map(q => q * sg), [0, 0], W1)); l.i.push(I[0], I[1], I[2], I[0], I[2], I[3]); }
  for (const s of [1, -1]) { const lado = (L, p0, p1, p2, p3, k) => (s > 0 ? L.q(p0, p1, p2, p3, k) : L.q(p1, p0, p3, p2, k));
    if (!ciega) for (const [x, g] of [[p, 0.05], [mx(c, p, 0.12), 0.035]]) { const o = 0.012, y0 = yb(x), y1 = alt(x) - 0.07; lado(V, [x - g, y0, s * (anc(y0) + o)], [x + g, y0, s * (anc(y0) + o)], [x + g * 0.8, y1, s * (anc(y1) + o)], [x - g * 0.8, y1, s * (anc(y1) + o)], GOM); }
    // costado: ruedas, pasos, estribo, juntas de puerta, retrovisor, manilla
    const wz = D.est[4][1]; for (const e of D.ej) { V.tubo([e, D.r, s * (wz - 0.2)], [e, D.r + 0.02, s * (wz + 0.006)], D.r + 0.075, D.r + 0.07, rgb(0x0b0b0c), 20, true); V.tubo([e, D.r, s * (wz - 0.2)], [e, D.r, s * (wz + 0.018)], D.r, D.r - 0.02, GOM, 20, true); V.tubo([e, D.r, s * (wz - 0.1)], [e, D.r, s * (wz + 0.024)], D.r * 0.66, D.r * 0.62, ALU, 14, true); V.tubo([e, D.r, s * (wz - 0.1)], [e, D.r, s * (wz + 0.028)], D.r * 0.2, D.r * 0.18, NEG, 8, true); for (let i = 0; i < 5; i++) { const f = i * 1.2566 + 0.6, q = [e + Math.cos(f) * D.r * 0.42, D.r + Math.sin(f) * D.r * 0.42]; V.tubo([q[0], q[1], s * wz], [q[0], q[1], s * (wz + 0.027)], D.r * 0.12, D.r * 0.12, rgb(0x3a3c3e), 6, true); } }
    for (const x of ciega ? [0.72, -0.35] : [a - 0.16, p, D.ej[1] + 0.42]) lado(V, [x - 0.007, 0.34, s * (wz + 0.004)], [x + 0.007, 0.34, s * (wz + 0.004)], [x + 0.007, yb(x) - 0.12, s * (wz + 0.002)], [x - 0.007, yb(x) - 0.12, s * (wz + 0.002)], rgb(0x101112));
    lado(V, [D.ej[1] + 0.36, 0.2, s * (wz * 0.985)], [D.ej[0] - 0.36, 0.2, s * (wz * 0.985)], [D.ej[0] - 0.36, 0.33, s * (wz + 0.003)], [D.ej[1] + 0.36, 0.33, s * (wz + 0.003)], NEG);
    const Mr = marco([a - 0.42, yb(a) + 0.03, s * (w0 + 0.05)], [1, 0]); P.caja(Mr, [-0.06, 0, s > 0 ? 0 : -0.16], [0.09, 0.14, s > 0 ? 0.16 : 0], W1); }
  // morro y zaga: faros, pilotos, parrilla, paragolpes, matrícula en blanco
  const fx = D.est[1][0], fw = D.est[1][1], fy = D.est[1][3], rx = D.est[ns - 2][0], rw = D.est[ns - 2][1], ry = D.est[ns - 2][3], Mf = marco([D.est[0][0] + 0.012, 0, 0], [0, -1]), Mt = marco([D.est[ns - 1][0] - 0.012, 0, 0], [0, 1]);
  V.caja(Mf, [-0.46, 0.38, -0.1], [0.46, fy - 0.14, 0.035], NEG, 'NVv'); V.caja(Mf, [-0.26, 0.42, 0], [0.26, 0.53, 0.045], rgb(0xe9e9e6), 'NVv'); V.caja(Mt, [-0.26, ry - 0.36, -0.1], [0.26, ry - 0.25, 0.03], rgb(0xe9e9e6), 'NVv'); V.caja(Mt, [-0.62, 0.32, -0.15], [0.62, 0.46, 0.02], NEG, 'NVv');
  for (const s of [1, -1]) { V.q([fx + 0.075, fy - 0.2, s * (fw - 0.28)], [fx - 0.13, fy - 0.18, s * (fw + 0.055)], [fx - 0.2, fy - 0.035, s * (fw + 0.045)], [fx + 0.045, fy - 0.06, s * (fw - 0.3)], rgb(0xdfe6ea), null); V.q([fx - 0.13, fy - 0.18, s * (fw + 0.055)], [fx + 0.075, fy - 0.2, s * (fw - 0.28)], [fx + 0.045, fy - 0.06, s * (fw - 0.3)], [fx - 0.2, fy - 0.035, s * (fw + 0.045)], rgb(0xdfe6ea)); const T = [[rx - 0.085, ry - 0.36, s * (rw - 0.2)], [rx + 0.12, ry - 0.36, s * (rw + 0.065)], [rx + 0.12, ry - 0.07, s * (rw + 0.05)], [rx - 0.07, ry - 0.07, s * (rw - 0.2)]]; V.q(...T, rgb(0xa3140f)); V.q(T[1], T[0], T[3], T[2], rgb(0xa3140f)); }
  return { P, V, C };
}
