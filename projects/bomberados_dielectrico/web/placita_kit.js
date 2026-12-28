// KIT DE OBRA de la placita (copia de bomberados_cgp/calle_kit.js): mallas fundidas (posición, normal, uv, color, capa) hechas a base de rejillas, cajas de canto matado, tubos y tornos. Puro: sin three ni DOM,
// lo usan igual calle.js (navegador) y calle_hornear.js (node), que hornea la luz de cada vértice EN EL MISMO ORDEN.
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
// hash de enteros (exacto en todas las máquinas): az(1, 2, 3) → 0…1
export const az = (...k) => { let h = 2166136261; for (const x of k) { h = Math.imul(h ^ Math.round(x * 1000), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const ar = (a, b, ...k) => a + (b - a) * az(...k), elige = (L, ...k) => L[Math.min(L.length - 1, Math.floor(az(...k) * L.length))];
const li = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const rgb = (h, f = 1) => [li((h >> 16 & 255) / 255) * f, li((h >> 8 & 255) / 255) * f, li((h & 255) / 255) * f];                                     // 0xrrggbb → lineal
export const tinta = (c, ...k) => { const f = 1 + (az(...k) - 0.5) * 0.16; return [c[0] * f, c[1] * f * (1 + (az(...k, 7) - 0.5) * 0.04), c[2] * f * (1 + (az(...k, 9) - 0.5) * 0.06)]; };

// capas de la textura (calle_mat.js) y cuántos metros mide cada una
export const CAPA = { lad: 0, rev: 1, lis: 2, lam: 3, cie: 4, gr1: 5, gr2: 6, pan: 7, gra: 8, hor: 9, mad: 10, tel: 11, r0: 12, r1: 13, r2: 14, r3: 15, cer: 16 };
export const METROS = { 0: [4, 3.84], 1: [2.56, 2.56], 2: [2, 2], 3: [1.98, 1.98], 4: [3.2, 3.2], 7: [3.2, 3.2], 8: [2, 2], 9: [2.4, 2.4], 10: [1.6, 1.6], 11: [0.8, 0.8], 16: [1.6, 1.6] };

// cortes de un lado de longitud l: finos junto a los bordes (ahí cambia la luz) y de «paso» en medio
export function cortes(l, paso = 0.4, borde = true) {
  const s = new Set([0, l]); if (borde) for (const d of [0.04, 0.12, 0.28]) if (d < l * 0.42) { s.add(d); s.add(l - d); }
  const a = borde && l > 0.7 ? 0.28 : 0, n = Math.max(1, Math.ceil((l - 2 * a) / paso)); for (let i = 1; i < n; i++) s.add(a + (l - 2 * a) * i / n);
  return [...s].sort((p, q) => p - q).filter((x, i, L) => !i || x - L[i - 1] > 1e-5);
}
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const por = (A, B) => { const R = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) R[i * 4 + j] = A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j] + (j === 3 ? A[i * 4 + 3] : 0); return R; };
export const giro = (x, y, z, rx = 0, ry = 0, rz = 0, e = 1) => { const [a, b, c, d, f, g] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)]; return [c * f * e, -c * g * e, d * e, x, (a * g + b * d * f) * e, (a * f - b * d * g) * e, -b * c * e, y, (b * g - a * d * f) * e, (b * f + a * d * g) * e, a * c * e, z]; };

export class Malla {
  constructor(nombre, n4 = 0) { this.nombre = nombre; this.p = []; this.n = []; this.u = []; this.c = []; this.k = []; this.i = []; this.a = []; this.b = []; this.n4 = n4; this.M = I; this.w4 = [0, 0, 0, 0]; this.w5 = [0, 0, 0, 0]; }
  get nv() { return this.p.length / 3; }
  // dentro de fn todo va girado y movido por la matriz m (se encadenan)
  con(m, fn) { const a = this.M; this.M = por(a, m); fn(this); this.M = a; return this; }
  // un vértice. q = { c color lineal, k capa, s suciedad de la fachada 0–1 }
  v(x, y, z, a, b, c, u, w, q) {
    const M = this.M; if (M === I) { this.p.push(x, y, z); this.n.push(a, b, c); }
    else { this.p.push(M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]); const X = M[0] * a + M[1] * b + M[2] * c, Y = M[4] * a + M[5] * b + M[6] * c, Z = M[8] * a + M[9] * b + M[10] * c, l = Math.hypot(X, Y, Z) || 1; this.n.push(X / l, Y / l, Z / l); }
    this.u.push(u, w); this.c.push(q.c[0], q.c[1], q.c[2]); this.k.push(q.k ?? 2, q.s ?? 0); if (this.n4) { this.a.push(...this.w4); if (this.n4 > 1) this.b.push(...this.w5); } return this.nv - 1;
  }
  // uv de mundo según hacia dónde mira la cara, en losas de la capa
  uvm(x, y, z, a, b, c, q) { const m = METROS[q.k ?? 2] || [1, 1], A = Math.abs(a), B = Math.abs(b), C = Math.abs(c), e = q.e || 1; const [s, t] = C >= A && C >= B ? [x, y] : A >= B ? [z, y] : [x, z]; return [(s * e + (q.du || 0)) / m[0], (t * e + (q.dv || 0)) / m[1]]; }
  // rejilla plana: origen o, ejes unitarios a y b, cortes U y V (m) sobre ellos; mira hacia a × b. salta(u, v): celdas que no van. q.uv(u, v): uv propias
  rej(o, a, b, U, V, q, salta) {
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], id = new Int32Array(U.length * V.length).fill(-1), W = U.length;
    const pon = (i, j) => { const k = j * W + i; if (id[k] < 0) { const u = U[i], v = V[j], x = o[0] + a[0] * u + b[0] * v, y = o[1] + a[1] * u + b[1] * v, z = o[2] + a[2] * u + b[2] * v, t = q.uv ? q.uv(u, v) : this.uvm(x, y, z, ...n, q); id[k] = this.v(x, y, z, ...n, t[0], t[1], q.cf ? { ...q, c: q.cf(u, v) } : q); } return id[k]; };
    for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < W - 1; i++) { if (salta && salta((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2)) continue; const A = pon(i, j), B = pon(i + 1, j), C = pon(i + 1, j + 1), D = pon(i, j + 1); if ((i + j) & 1) this.i.push(A, B, C, A, C, D); else this.i.push(A, B, D, B, C, D); }
    return this;
  }
  // cuadrilátero suelto a, b, c, d (antihorario) con uv [[u, v] × 4] o de mundo
  quad(a, b, c, d, q, uv) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); const L = [a, b, c, d].map((p, i) => this.v(...p, ...n, ...(uv ? uv[i] : this.uvm(...p, ...n, q)), q)); this.i.push(L[0], L[1], L[2], L[0], L[2], L[3]); return this; }
  // caja: caras f («xXyYzZ», minúscula = la de menos), canto matado b (redondeado por las normales), paso de la rejilla de luz y g = cortes finos junto a los bordes
  caja(x0, y0, z0, x1, y1, z1, q, { f = 'xXyYzZ', b = 0, paso = 0.6, g = false, uv } = {}) {
    const lo = [x0, y0, z0], hi = [x1, y1, z1], L = [x1 - x0, y1 - y0, z1 - z0]; b = Math.min(b, ...L.map(x => x * 0.49)); const C = [0, 1, 2].map(i => cortes(L[i] - 2 * b, paso, g && L[i] > 0.6));
    const cara = (e, s) => { const i = (e + 1) % 3, j = (e + 2) % 3, o = [0, 0, 0], A = [0, 0, 0], B = [0, 0, 0]; o[e] = s > 0 ? hi[e] : lo[e]; o[i] = lo[i] + b; o[j] = lo[j] + b; if (s > 0) { A[i] = 1; B[j] = 1; this.rej(o, A, B, C[i], C[j], { ...q, uv: uv && uv['xyz'[e]] }); } else { A[j] = 1; B[i] = 1; this.rej(o, A, B, C[j], C[i], { ...q, uv: uv && uv['xyz'[e]] }); } };
    const hay = (e, s) => f.includes(s > 0 ? 'XYZ'[e] : 'xyz'[e]); for (let e = 0; e < 3; e++) for (const s of [-1, 1]) if (hay(e, s)) cara(e, s);
    if (b > 0) for (let e = 0; e < 3; e++) { const i = (e + 1) % 3, j = (e + 2) % 3; for (const si of [-1, 1]) for (const sj of [-1, 1]) { if (!hay(i, si) || !hay(j, sj)) continue;   // las aristas: de la cara i a la j, con las normales de cada una
      const P = (t, enI) => { const p = [0, 0, 0]; p[e] = t; p[i] = (si > 0 ? hi[i] : lo[i]) - (enI ? 0 : si * b); p[j] = (sj > 0 ? hi[j] : lo[j]) - (enI ? sj * b : 0); return p; }, nI = [0, 0, 0], nJ = [0, 0, 0]; nI[i] = si; nJ[j] = sj;
      const w = [[lo[e] + b, 1], [hi[e] - b, 1], [hi[e] - b, 0], [lo[e] + b, 0]].map(([t, k]) => { const p = P(t, k), n = k ? nI : nJ; return this.v(...p, ...n, ...this.uvm(...p, ...n, q), q); }); if (si * sj > 0) this.i.push(w[0], w[2], w[1], w[0], w[3], w[2]); else this.i.push(w[0], w[1], w[2], w[0], w[2], w[3]); } }
    if (b > 0) for (const a of [-1, 1]) for (const c of [-1, 1]) for (const d of [-1, 1]) { if (!hay(0, a) || !hay(1, c) || !hay(2, d)) continue; const P = [a > 0 ? x1 : x0, c > 0 ? y1 : y0, d > 0 ? z1 : z0], S = [a, c, d], w = [0, 1, 2].map(m => { const p = P.map((x, r) => (r === m ? x : x - S[r] * b)), n = [0, 0, 0]; n[m] = S[m]; return this.v(...p, ...n, ...this.uvm(...p, ...n, q), q); }); if (a * c * d > 0) this.i.push(w[0], w[1], w[2]); else this.i.push(w[0], w[2], w[1]); }
    return this;
  }
  // tubo por una lista de puntos; r número o lista. tapas: 0 no, 1 sí
  tubo(P, r, q, seg = 6, tapas = 0, cerr = false) {
    const n = P.length, R = i => (Array.isArray(r) ? r[i] : r), un = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let N = null, d0 = 0; const an = [], t = i => un([0, 1, 2].map(k => (cerr ? P[(i + 1) % n][k] - P[(i + n - 1) % n][k] : P[Math.min(n - 1, i + 1)][k] - P[Math.max(0, i - 1)][k])));
    for (let i = 0; i < n; i++) { const T = t(i); if (!N) N = un(cr(T, Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); else { const k = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; N = un(N.map((x, j) => x - T[j] * k)); } const B = cr(T, N), a = []; if (i) d0 += Math.hypot(...P[i].map((x, j) => x - P[i - 1][j]));
      for (let s = 0; s <= seg; s++) { const w = s / seg * 2 * Math.PI, c = Math.cos(w), e = Math.sin(w), m = [0, 1, 2].map(j => N[j] * c + B[j] * e); a.push(this.v(P[i][0] + m[0] * R(i), P[i][1] + m[1] * R(i), P[i][2] + m[2] * R(i), ...m, s / seg, d0, q)); } an.push(a); if (tapas && (i === 0 || i === n - 1)) { const sg = i ? 1 : -1, c0 = this.v(...P[i], ...T.map(x => x * sg), 0, 0, q), L = []; for (let s = 0; s < seg; s++) { const w = s / seg * 2 * Math.PI, m = [0, 1, 2].map(j => N[j] * Math.cos(w) + B[j] * Math.sin(w)); L.push(this.v(...P[i].map((x, j) => x + m[j] * R(i)), ...T.map(x => x * sg), 0, 0, q)); } for (let s = 0; s < seg; s++) sg > 0 ? this.i.push(c0, L[s], L[(s + 1) % seg]) : this.i.push(c0, L[(s + 1) % seg], L[s]); } }
    for (let i = 0; i < n - (cerr ? 0 : 1); i++) for (let s = 0; s < seg; s++) { const a = an[i], b = an[(i + 1) % n]; this.i.push(a[s], b[s + 1], b[s], a[s], a[s + 1], b[s + 1]); }
    return this;
  }
  // torno vertical: perfil [[r, y], …] de abajo arriba, en (x, z)
  torno(x, y, z, L, q, seg = 12, o = {}) {
    const an = L.map(([r, h], i) => { const [r0, h0] = L[Math.max(0, i - 1)], [r1, h1] = L[Math.min(L.length - 1, i + 1)], dr = r1 - r0, dh = h1 - h0, l = Math.hypot(dr, dh) || 1, a = []; for (let s = 0; s <= seg; s++) { const w = s / seg * 2 * Math.PI, c = Math.cos(w), e = Math.sin(w); a.push(this.v(x + r * c, y + h, z + r * e, c * dh / l, -dr / l, e * dh / l, (o.u0 ?? 0) + s / seg * (o.uw ?? 1), h, q)); } return a; });
    for (let i = 0; i < L.length - 1; i++) for (let s = 0; s < seg; s++) { const a = an[i], b = an[i + 1]; this.i.push(a[s], b[s], b[s + 1], a[s], b[s + 1], a[s + 1]); } return this;
  }
  // losa de contorno convexo [[x, z], …] (antihorario visto desde arriba): tapa a y1 y canto hasta y0
  losa(C, y0, y1, q, qc = q, b = 0) {
    const n = C.length, cx = C.reduce((a, p) => a + p[0], 0) / n, cz = C.reduce((a, p) => a + p[1], 0) / n, m = this.v(cx, y1, cz, 0, 1, 0, ...this.uvm(cx, y1, cz, 0, 1, 0, q), q), T = [], A = [], B = [], D = [];
    for (let i = 0; i < n; i++) { const p = C[i], a = C[(i + n - 1) % n], c = C[(i + 1) % n], tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l * -1, nz = -tx / l; const sx = (p[0] - cx) * nx + (p[1] - cz) * nz > 0 ? 1 : -1, X = nx * sx, Z = nz * sx, u = this.uvm(p[0], y1, p[1], 0, 1, 0, q); T.push(this.v(p[0] - X * b, y1, p[1] - Z * b, 0, 1, 0, ...u, q)); if (b) A.push(this.v(p[0] - X * b, y1, p[1] - Z * b, 0, 1, 0, ...this.uvm(p[0], y1, p[1], 0, 1, 0, qc), qc)); B.push(this.v(p[0], y1 - b, p[1], X, 0, Z, ...this.uvm(p[0], y1 - b, p[1], X, 0, Z, qc), qc)); D.push(this.v(p[0], y0, p[1], X, 0, Z, ...this.uvm(p[0], y0, p[1], X, 0, Z, qc), qc)); }
    const cw = (() => { let s = 0; for (let i = 0; i < n; i++) { const p = C[i], c = C[(i + 1) % n]; s += p[0] * c[1] - c[0] * p[1]; } return s > 0; })(), tri = (a, b, c) => (cw ? this.i.push(a, c, b) : this.i.push(a, b, c));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(m, T[i], T[j]); if (b) { tri(A[i], B[i], B[j]); tri(A[i], B[j], A[j]); } tri(B[i], D[i], D[j]); tri(B[i], D[j], B[j]); } return this;
  }
  // pega otra malla ya hecha (geometría de three o { position, normal, index, uv? }) con un color
  pega(g, q, uv = null) { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, X = g.index, b = this.nv; for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), ...(uv ? uv(U ? U.getX(i) : 0, U ? U.getY(i) : 0) : this.uvm(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), q)), q); if (X) for (let i = 0; i < X.count; i++) this.i.push(b + X.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
}
