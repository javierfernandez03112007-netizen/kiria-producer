// (copiado de projects/bomberados_pavoreal/web/aparato.js: de aquí salen el lote, los tornos, los racores y los materiales del camión)
// EL APARATO de la foto de Adrián: racor de garras de 45 → tubo rojo con asa de pletina y pata plana → collarín → placa en media luna estriada.
// Medidas de la foto (m). Origen en el suelo bajo la placa; eje del tubo a lo largo de Z a 72 mm del suelo; placa hacia −Z, racor hacia +Z.
//   const A = makeAparato();  → { G, U (uniformes: uMoj mojado, uFue fuego que se refleja), zCola (donde nace la manguera), asa (centro, marco de G) }
//   racorBcn(L, m, …): un racor en el lote (lo usa también la boca del camión) · Lote: junta piezas por material (pocas llamadas)
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export const M_AP = { yE: 0.072, W2: 0.1835, alto: 0.145, lado: 0.063, grueso: 0.019, zf: -0.003, zPata: 0.182, zJunta: 0.268, zCola: 0.310, zEspiga: 0.366, rTubo: 0.030 };

// ------------------------------------------------------------------ piezas: todas llevan posición, normal y aCO = (canto gastable, luz ambiente que llega)
export class Lote {
  constructor() { this.L = new Map(); }
  add(g, m, canto = 0, mat4 = null) {
    if (g.index) g = g.toNonIndexed(); if (mat4) g.applyMatrix4(mat4);
    if (!g.attributes.aCO) { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = canto; a[i * 2 + 1] = 1; } g.setAttribute('aCO', new THREE.BufferAttribute(a, 2)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'aCO'].includes(k)) g.deleteAttribute(k);
    if (!this.L.has(m)) this.L.set(m, []); this.L.get(m).push(g); return g;
  }
  // luz ambiente por vértice: esferas que tapan (O: [x, y, z, r]) y el suelo cerca
  luz(O, suelo = true) {
    for (const gs of this.L.values()) for (const g of gs) { const p = g.attributes.position, n = g.attributes.normal, a = g.attributes.aCO;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); let k = 1;
        for (const [ox, oy, oz, r] of O) { const dx = ox - x, dy = oy - y, dz = oz - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d; if (c <= 0) continue; k *= 1 - cl(c * r * r / Math.max(d2, r * r), 0, 0.9); }
        if (suelo) k *= 1 - (0.5 - 0.5 * ny) * mx(0.25, 0.8, Math.exp(-Math.max(0, y) / 0.035));
        a.setY(i, a.getY(i) * k); } }
  }
  monta(G, sombra = true) { const out = []; for (const [m, gs] of this.L) { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = sombra && !m.transparent; o.receiveShadow = true; G.add(o); out.push(o); } this.L.clear(); return out; }
}
// perfil con esquinas matadas: [[r, z, b], …] → [{ r, z, c }]; b = radio de la esquina; junto a ella, dos puntos de guarda (el desgaste no se corre por la cara)
function matado(P) {
  const o = []; P.forEach(([r, z, b = 0], i) => {
    if (!b || i === 0 || i === P.length - 1) { o.push({ r, z, c: 0 }); return; }
    const A = P[i - 1], B = P[i + 1], la = Math.hypot(A[0] - r, A[1] - z), lb = Math.hypot(B[0] - r, B[1] - z), ka = Math.min(b, la * 0.45), kb = Math.min(b, lb * 0.45), ua = [(A[0] - r) / la, (A[1] - z) / la], ub = [(B[0] - r) / lb, (B[1] - z) / lb];
    if (la > ka * 4) o.push({ r: r + ua[0] * ka * 2.2, z: z + ua[1] * ka * 2.2, c: 0 });
    for (let k = 0; k <= 4; k++) { const u = k / 4, p = (1 - u) * (1 - u), q = u * u; o.push({ r: r + ua[0] * ka * p + ub[0] * kb * q, z: z + ua[1] * ka * p + ub[1] * kb * q, c: 1 }); }
    if (lb > kb * 4) o.push({ r: r + ub[0] * kb * 2.2, z: z + ub[1] * kb * 2.2, c: 0 });
  }); return o;
}
// revolución alrededor de Z (perfil recorrido con el sólido a la izquierda: normal = (dz, −dr)); normales suaves pesadas por el largo de cada tramo
export function torno(P, seg = 64, y0 = 0, corte = 50) {
  const Q = matado(P), n = Q.length, S = []; for (let i = 0; i + 1 < n; i++) { const dr = Q[i + 1].r - Q[i].r, dz = Q[i + 1].z - Q[i].z, l = Math.hypot(dr, dz) || 1e-9; S.push([dz / l, -dr / l, l]); }
  const nv = (i, j) => { const a = S[i], b = S[j]; if (!b || a[0] * b[0] + a[1] * b[1] < Math.cos(corte * D2R)) return [a[0], a[1]]; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], l = Math.hypot(x, y); return [x / l, y / l]; };
  const pos = [], nor = [], co = [], idx = [];
  for (let i = 0; i + 1 < n; i++) { const A = Q[i], B = Q[i + 1], na = nv(i, i - 1), nb = nv(i, i + 1), b = pos.length / 3;
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(A.r * c, y0 + A.r * s, A.z, B.r * c, y0 + B.r * s, B.z); nor.push(na[0] * c, na[0] * s, na[1], nb[0] * c, nb[0] * s, nb[1]); co.push(A.c, 1, B.c, 1); }
    for (let j = 0; j < seg; j++) { const a = b + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aCO', new THREE.Float32BufferAttribute(co, 2)); g.setIndex(idx); return g;
}
const conCanto = (pos, co, idx, crease) => {                                 // caras hacia fuera (por el signo del volumen) y normales con aristas
  let v = 0; for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3; v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCO', new THREE.Float32BufferAttribute(co, 2)); g.setIndex(idx); return toCreasedNormals(g, crease); };
// losa de contorno estrellado (C: [[x, y]…] antihorario) entre z0 y z1, con los cantos matados b
function losa(C, z0, z1, b) {
  const n = C.length, cx = C.reduce((s, p) => s + p[0], 0) / n, cy = C.reduce((s, p) => s + p[1], 0) / n, N = C.map((p, i) => { const a = C[(i + n - 1) % n], c = C[(i + 1) % n], e1 = [p[1] - a[1], a[0] - p[0]], e2 = [c[1] - p[1], p[0] - c[0]], l1 = Math.hypot(...e1), l2 = Math.hypot(...e2), x = e1[0] / l1 + e2[0] / l2, y = e1[1] / l1 + e2[1] / l2, l = x * x + y * y; return [2 * x / l, 2 * y / l]; });
  const pos = [], co = [], idx = [], anillo = (d, z, c) => { const k = pos.length / 3; C.forEach((p, i) => { pos.push(p[0] - N[i][0] * d, p[1] - N[i][1] * d, z); co.push(c, 1); }); return k; };
  const F = [[b * 3.2, z1, 0], [b, z1, 1], [b * 0.29, z1 - b * 0.29, 1], [0, z1 - b, 1], [0, z1 - b * 3, 0], [0, z0 + b * 3, 0], [0, z0 + b, 1], [b * 0.29, z0 + b * 0.29, 1], [b, z0, 1], [b * 3.2, z0, 0]].map(a => anillo(...a));
  for (let k = 0; k + 1 < F.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(F[k] + i, F[k + 1] + i, F[k] + j, F[k] + j, F[k + 1] + i, F[k + 1] + j); }
  for (const [f, z, s] of [[F[0], z1, 1], [F[F.length - 1], z0, -1]]) { const c = pos.length / 3; pos.push(cx, cy, z); co.push(0, 1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (s > 0) idx.push(c, f + i, f + j); else idx.push(c, f + j, f + i); } }
  return conCanto(pos, co, idx, 0.7);
}
// barra de sección rectangular con cantos redondos (ancho en X, grueso en la normal) por un camino del plano YZ con las esquinas curvadas
function pletina(P, ancho, grueso, rc) {
  const pts = []; P.forEach(([z, y, r = 0], i) => { if (!r) { pts.push([z, y]); return; } const A = P[i - 1], B = P[i + 1], ua = [A[0] - z, A[1] - y], ub = [B[0] - z, B[1] - y], la = Math.hypot(...ua), lb = Math.hypot(...ub);
    for (let k = 0; k <= 9; k++) { const u = k / 9, p = (1 - u) * (1 - u), q = u * u; pts.push([z + ua[0] / la * r * p + ub[0] / lb * r * q, y + ua[1] / la * r * p + ub[1] / lb * r * q]); } });
  const Q = []; for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), n = Math.max(1, Math.round(l / 0.012)); for (let k = 0; k < n; k++) Q.push([mx(pts[i][0], pts[i + 1][0], k / n), mx(pts[i][1], pts[i + 1][1], k / n)]); } Q.push(pts[pts.length - 1]);
  const S = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let k = 0; k <= 4; k++) { const a = (a0 + k * 22.5) * D2R; S.push([sx * (ancho / 2 - rc) + Math.cos(a) * rc, sy * (grueso / 2 - rc) + Math.sin(a) * rc, Math.cos(a), Math.sin(a), k > 0 && k < 4 ? 1 : 0.35]); }
  const pos = [], nor = [], co = [], idx = [], m = S.length;
  Q.forEach((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tz = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, nz = -ty, ny = tz;   // normal del plano, hacia «arriba» del camino
    for (const [x, h, cx, ch, c] of S) { pos.push(x, q[1] + ny * h, q[0] + nz * h); nor.push(cx, ny * ch, nz * ch); co.push(c, 1); } });
  for (let i = 0; i + 1 < Q.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, b, a + m, b, b + m, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aCO', new THREE.Float32BufferAttribute(co, 2)); g.setIndex(idx);
  { const p = g.attributes.position, a = V(), b = V(), c = V(), n = V(); a.fromBufferAttribute(p, idx[0]); b.fromBufferAttribute(p, idx[1]).sub(a); c.fromBufferAttribute(p, idx[2]).sub(a); n.crossVectors(b, c); if (n.dot(V(nor[0], nor[1], nor[2])) < 0) for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } g.setIndex(idx); }
  return g;
}
// cordón de soldadura por una curva: tubo con el rizo de las gotas
function cordon(pts, r, cerrado, sem = 1) {
  const C = new THREE.CatmullRomCurve3(pts, cerrado), L = C.getLength(), n = Math.max(12, Math.round(L / 0.0016)), g = new THREE.TubeGeometry(C, n, r, 7, cerrado), p = g.attributes.position, q = V();
  for (let i = 0; i <= n; i++) { C.getPointAt(Math.min(1, i / n) % 1.0001, q); const k = 0.9 + 0.2 * Math.sin((cerrado ? i % n : i) * 1.5 + rnd(sem) * 6) + 0.28 * (rnd(sem + Math.floor((cerrado ? i % n : i) / 3) * 0.37) - 0.5); for (let j = 0; j <= 7; j++) { const o = i * 8 + j; p.setXYZ(o, q.x + (p.getX(o) - q.x) * k, q.y + (p.getY(o) - q.y) * k, q.z + (p.getZ(o) - q.z) * k); } }
  g.computeVertexNormals(); const a = new Float32Array(p.count * 2).fill(0.45); for (let i = 1; i < a.length; i += 2) a[i] = 0.9; g.setAttribute('aCO', new THREE.BufferAttribute(a, 2)); return g;
}
const aro = (r, z, y0, n = 28) => Array.from({ length: n }, (_, i) => V(Math.cos(i / n * TAU) * r, y0 + Math.sin(i / n * TAU) * r, z));

// ------------------------------------------------------------------ la placa: malla en rayos desde el eje del tubo; cada estría son cuatro columnas con su hondo
function placa() {
  const { yE, W2, alto, lado, grueso, zf } = M_AP, sag = alto - lado, Ra = (W2 * W2 + sag * sag) / (2 * sag), ya = alto - Ra, zb = zf - grueso, b = 0.0017, NE = 27, w = 0.00135, hondo = 0.0019;
  const fuera = (ox, oy, dx, dy) => { let t = 1; if (dy < 0) t = Math.min(t, (0 - oy) / dy); if (dx > 1e-6) t = Math.min(t, (W2 - ox) / dx); if (dx < -1e-6) t = Math.min(t, (-W2 - ox) / dx); const cx = ox, cy = oy - ya, B = cx * dx + cy * dy, C = cx * cx + cy * cy - Ra * Ra; return Math.min(t, -B + Math.sqrt(Math.max(0, B * B - C))); };
  const col = [], A0 = -6.6, A1 = 186.6, paso = (A1 - A0) / (NE - 1);
  for (let i = 0; i < NE; i++) { const a = A0 + i * paso; for (const [o, k] of [[-w, 0], [-w * 0.55, 1], [w * 0.55, 1], [w, 0]]) col.push([a, o, k, 0]);
    if (i < NE - 1) { const lom = 0.00016 * (0.4 + rnd(i * 3.3)), inc = 0.00022 * (rnd(i * 7.7) - 0.5); for (const u of [0.3, 0.5, 0.7]) col.push([a + paso * u, 0, 0, lom + inc * (u - 0.5) * 4]); } }
  const esq = [Math.atan2(-yE, W2) / D2R, Math.atan2(-yE, -W2) / D2R + 360]; for (let a = A1 + 3; a < 360 + A0 - 2; a += 4.5) if (Math.min(Math.abs(a - 360 - esq[0]), Math.abs(a - esq[1])) > 1.6) col.push([a, 0, 0, 0]);
  for (const e of [esq[0] + 360, esq[1]]) for (const d of [-0.9, -0.35, 0.35, 0.9]) col.push([e + d, 0, 0, 0]);
  for (const e of [Math.atan2(lado - yE, W2) / D2R, Math.atan2(lado - yE, -W2) / D2R]) col.push([e < -90 ? e + 360 : e, 0, 0, 0]);
  col.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const pos = [], co = [], idx = [], NF = 13;
  for (const [a, o, k, l] of col) { const dx = Math.cos(a * D2R), dy = Math.sin(a * D2R), ox = -dy * o, oy = yE + dx * o, R = fuera(ox, oy, dx, dy), h = k * hondo, P = (t, z, c, ao = 1) => { pos.push(ox + dx * t, oy + dy * t, z); co.push(c, ao); };
    const ae = k ? 0.42 : 1, mid = zf + l;
    P(0.016, zf, 0); P(0.0395, zf, 0); P(0.0440, zf - h + (k ? 0 : l * 0.4), 0, ae); P(mx(0.044, R - b * 4, 0.33), k ? zf - h : mid, 0, ae); P(mx(0.044, R - b * 4, 0.7), k ? zf - h : mid, 0, ae); P(R - b * 4, k ? zf - h : zf + l * 0.6, 0, ae);
    P(R - b, k ? zf - h : zf, k ? 0.3 : 1, ae); P(R - b * 0.29, k ? zf - h : zf - b * 0.29, k ? 0.3 : 1, ae); P(R, zf - Math.max(h, b), k ? 0.4 : 1, k ? 0.6 : 1); P(R, zf - b * 3.5, 0); P(R, zb + b, 1); P(R - b, zb, 1); P(0.0, zb, 0); }
  const n = col.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let f = 0; f + 1 < NF; f++) { const a = i * NF + f, c = j * NF + f; idx.push(a, a + 1, c, c, a + 1, c + 1); } }
  return conCanto(pos, co, idx, 0.55);
}

// ------------------------------------------------------------------ racor Barcelona de 45 (cara en z = 0 mirando a +Z, cuerpo hacia −Z; garras a 120° desde «giro»)
const GARRA = [[0.0335, -0.0175], [0.0405, -0.0150], [0.0462, -0.0105], [0.0492, -0.0040], [0.0503, 0.0040], [0.0502, 0.0120], [0.0488, 0.0178], [0.0458, 0.0214], [0.0420, 0.0222], [0.0394, 0.0208], [0.0388, 0.0182], [0.0396, 0.0166], [0.0424, 0.0160], [0.0432, 0.0148], [0.0432, 0.0010], [0.0420, -0.0030], [0.0380, -0.0040], [0.0335, -0.0045]];
const RAMPA = [[0.034, -0.0165], [0.0395, -0.0160], [0.0418, -0.0145], [0.0424, -0.0118], [0.0418, -0.0092], [0.0395, -0.0076], [0.034, -0.0070]];
// barrido de una sección (r, z) por un arco, con las puntas redondeadas
function garfio(S, a0, medio, rho) {
  const n = S.length, area = S.reduce((s, p, i) => { const q = S[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1;
  const N = S.map((p, i) => { const a = S[(i + n - 1) % n], c = S[(i + 1) % n], x = (p[1] - a[1]) + (c[1] - p[1]), y = -((p[0] - a[0]) + (c[0] - p[0])), l = Math.hypot(x, y) || 1; return [x / l * sg, y / l * sg]; });
  const vs = [-1, -0.965, -0.88, -0.74, -0.5, 0, 0.5, 0.74, 0.88, 0.965, 1], pos = [], co = [], idx = [], arco = 0.046 * medio;
  for (const v of vs) { const d = (1 - Math.abs(v)) * arco, e = d >= rho ? 0 : rho - Math.sqrt(Math.max(0, rho * rho - (rho - d) * (rho - d))), a = a0 + v * medio; S.forEach((p, i) => { const r = p[0] - N[i][0] * e, z = p[1] - N[i][1] * e; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); co.push(Math.abs(v) > 0.6 ? 0.7 : 0.35, 1); }); }
  for (let k = 0; k + 1 < vs.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; if (sg > 0) idx.push(a, b, a + n, b, b + n, a + n); else idx.push(a, a + n, b, b, a + n, b + n); }
  const T = THREE.ShapeUtils.triangulateShape(S.map((p, i) => new THREE.Vector2(p[0] - N[i][0] * rho * 0.5, p[1] - N[i][1] * rho * 0.5)), []), u = (vs.length - 1) * n; for (const [a, b, c] of T) { if (sg > 0) { idx.push(a, c, b); idx.push(u + a, u + b, u + c); } else { idx.push(a, b, c); idx.push(u + a, u + c, u + b); } }
  return conCanto(pos, co, idx, 1.15);
}
export function racorBcn(L, mAlu, mGoma, mat4, o = {}) {
  const giro = o.giro ?? 0, cuerpo = o.cuerpo || [[0.0205, -0.040], [0.0205, 0], [0.0225, 0.0], [0.0240, -0.0022], [0.0325, -0.0022], [0.0332, 0.0, 0.0006], [0.0352, 0, 0.0012], [0.0352, -0.0185, 0.0008], [0.0365, -0.0195, 0.0008], [0.0365, -0.0290, 0.0012], [0.0320, -0.0305, 0.0008], [0.0320, -0.0365], [0.0290, -0.0400], [0.0205, -0.0400]];
  L.add(torno(cuerpo.map(p => p.slice()).reverse(), 56), mAlu, 0, mat4); L.add(torno([[0.0242, -0.0020], [0.0322, -0.0020], [0.0322, -0.0006, 0.0006], [0.0242, -0.0006, 0.0006], [0.0242, -0.0020]], 40), mGoma, 0, mat4);
  for (let i = 0; i < 3; i++) { const a = giro + i * TAU / 3; L.add(garfio(GARRA, a, 15.5 * D2R, 0.0032), mAlu, 0, mat4); L.add(garfio(RAMPA, a + TAU / 6, 17 * D2R, 0.0022), mAlu, 0, mat4); }
}

// ------------------------------------------------------------------ los materiales: pintura con desconchones y roces, acero de la placa, aluminio fundido; mojados y con el fuego reflejado
export const GL_RUIDO = `
float qH(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float qN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(qH(i),qH(i+vec3(1,0,0)),f.x),mix(qH(i+vec3(0,1,0)),qH(i+vec3(1,1,0)),f.x),f.y),mix(mix(qH(i+vec3(0,0,1)),qH(i+vec3(1,0,1)),f.x),mix(qH(i+vec3(0,1,1)),qH(i+vec3(1,1,1)),f.x),f.y),f.z); }
float qF(vec3 p){ return qN(p)*.55+qN(p*2.13+3.7)*.29+qN(p*4.31+8.1)*.16; }`;
const CUERPO = {
  // pintura: desconchones hasta el metal en cantos y sueltos, roces finos a lo largo, polvo abajo y en los rincones
  rojo: `float kD, kR, kM, kP; { float a=qF(vP*150.), b=qN(vP*420.), c=qF(vP*vec3(420.,420.,34.)), d=qF(vP*21.+4.);
    float des=a*.55+b*.45+vCO.x*(.10+.17*smoothstep(.44,.68,d)); kD=smoothstep(.755,.785,des); float imp=smoothstep(.722,.750,des)*(1.-kD);
    float roc=smoothstep(.70,.80,c)*smoothstep(.45,.62,d)*.55; kP=clamp(smoothstep(.016,.0,vP.y+.012*(a-.5))*.8+(1.-vCO.y)*.40*smoothstep(.35,.7,a)+.12*smoothstep(.5,.72,d),0.,.85);
    diffuseColor.rgb*=mix(.86,1.10,d)*mix(.95,1.04,b); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+vec3(.045,.03,.025),roc); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.19,.15),imp*.75);
    vec3 me=mix(vec3(.30,.285,.27),vec3(.13,.075,.045),smoothstep(.5,.7,qN(vP*150.+7.))); diffuseColor.rgb=mix(diffuseColor.rgb,me,kD);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.090,.070)*(.8+.4*b),kP*(1.-.65*uMoj)); kM=.7*kD; kR=mix(mix(.40,.30,b*.6),.55,kD); kR=mix(kR+.10*roc,.92,kP); }`,
  // la placa: acero cepillado en rayos, cada sector con su tono, manchas de agua seca, cantos pulidos por el uso
  placa: `float kD, kR, kM, kP; { vec2 q=vP.xy-vec2(0.,.072); float r=length(q), an=atan(q.y,q.x); an+=an<-1.6?6.28318:0.; float ce=qN(vec3(an*62.,r*16.,1.))*.6+qN(vec3(an*150.,r*34.,5.))*.4, ix=floor((an+.1152)*7.7107), d=qF(vP*26.+2.), b=qN(vP*240.), se=ix<0.||ix>25.?.5:qH(vec3(ix,3.,7.));
    float frente=step(.5,normalize(vNormalO).z); kD=vCO.x*smoothstep(.30,.62,qF(vP*70.)+.22*vCO.x); kP=clamp(smoothstep(.022,.0,vP.y+.014*(d-.5))*.7+.30*smoothstep(.52,.74,d),0.,.8);
    diffuseColor.rgb*=mix(.80,1.16,mix(b,ce,frente))*mix(.90,1.10,se); diffuseColor.rgb*=mix(1.,.80,smoothstep(.56,.60,qF(vP*13.+9.))*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.615,.61),kD*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.225,.19)*(.8+.4*b),kP*.6*(1.-.7*uMoj)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.18,.86,.80),.6*smoothstep(.13,.05,r)*frente); kM=mix(.50,.2,kP); kR=mix(.40,.54,ce)+.10*(d-.5); kR=mix(kR,.34,kD); kR=mix(kR,.85,kP*.7); }`,
  // aluminio fundido: poro, tono por zonas, golpes en los cantos y suciedad en los rincones
  alu: `float kD, kR, kM, kP; { float a=qF(vP*88.+1.), b=qN(vP*420.), d=qF(vP*24.); kD=vCO.x*smoothstep(.45,.75,a); kP=clamp((1.-vCO.y)*.85*smoothstep(.25,.6,a+.2)+.22*smoothstep(.55,.72,d),0.,.8);
    diffuseColor.rgb*=mix(.84,1.10,b)*mix(.88,1.08,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.855,.84),kD*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.155,.14),kP*.8); kM=mix(.92,.25,kP); kR=mix(.34,.50,b*.55+a*.45); kR=mix(kR,.86,kP); }`,
  goma: `float kD=0., kR=.78, kM=0., kP=0.; diffuseColor.rgb*=.8+.5*qN(vP*300.);`,
};
export function material(tipo, color, U, fisico = null) {
  const m = fisico ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0, ...fisico }) : new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.5 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCO; varying vec2 vCO; varying vec3 vP, vNormalO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCO=aCO; vP=position; vNormalO=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCO; varying vec3 vP, vNormalO; uniform float uMoj, uFue, uTf;\n' + GL_RUIDO)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + CUERPO[tipo] + `
        float gota=0.; if(uMoj>.01){ vec3 g=vP*170.; vec3 i=floor(g), f=fract(g)-.5; float h=qH(i+2.), d=length(f-(vec3(qH(i+5.),qH(i+9.),qH(i+13.))-.5)*.5); gota=uMoj*step(.52,h)*smoothstep(.34,.20,d); diffuseColor.rgb*=mix(1.,mix(.66,.86,kM),uMoj); kR=mix(kR,max(.16,kR*.42),uMoj*.85); kR=mix(kR,.10,gota); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kM;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=(1.-kD)*(1.-kP); material.clearcoat=max(material.clearcoat,uMoj*.8);\n#endif')
      // el pinar en llamas, en lo que mira hacia −Z y arriba (el cielo de la foto no lo trae)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        { vec3 rw=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); float f=smoothstep(.10,-.75,rw.z)*smoothstep(-.10,.16,rw.y)*smoothstep(.78,.12,rw.y)*(.35+.9*qN(vec3(rw.x*4.,rw.y*4.-uTf*1.5,uTf*.5)))*uFue; radiance=mix(radiance,vec3(1.45,.60,.20),clamp(f*.72,0.,.7));
        #ifdef USE_CLEARCOAT\n clearcoatRadiance=mix(clearcoatRadiance,vec3(1.45,.60,.20),clamp(f*.72,0.,.7));\n#endif
        }`)
      .replace('#include <aomap_fragment>', `{ float o=clamp(vCO.y,0.,1.); reflectedLight.indirectDiffuse*=o; reflectedLight.indirectSpecular*=mix(o*o,1.,.12); float od=mix(1.,smoothstep(.0,.5,o),.85); reflectedLight.directDiffuse*=od; reflectedLight.directSpecular*=od;
        #ifdef USE_CLEARCOAT\n clearcoatSpecularIndirect*=o*o;\n#endif
        }`); };
  m.customProgramCacheKey = () => 'aparato_' + tipo + (fisico ? 'F' : ''); return m;
}

export function materiales() {
  const U = { uMoj: { value: 0 }, uFue: { value: 0 }, uTf: { value: 0 } };
  return { U, rojo: material('rojo', new THREE.Color(0xaa3e29), U, { clearcoat: 0.55, clearcoatRoughness: 0.24 }), placa: material('placa', new THREE.Color(0x848285), U), alu: material('alu', new THREE.Color(0xcfccc4), U), goma: material('goma', new THREE.Color(0x101012), U) };
}

export function makeAparato(MT = materiales()) {
  const G = new THREE.Group(); G.name = 'aparato'; const L = new Lote(), { yE, zPata, zJunta, rTubo: rt } = M_AP, T4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  L.add(placa(), MT.placa);
  // collarín (deja 6 mm de rendija con la placa: por ahí sale el agua), tubo y sus cordones
  L.add(torno([[0.0125, 0.0045], [0.0245, 0.0045], [0.0290, 0.0035, 0.001], [0.0386, 0.0035, 0.0018], [0.0386, 0.0262, 0.0012], [0.0364, 0.0292, 0.0012], [0.0364, 0.0342, 0.0016], [rt - 0.001, 0.0350]], 72, yE), MT.rojo);
  L.add(torno([[rt, 0.0335], [rt, 0.06], [rt, 0.11], [rt, 0.15], [rt, zPata + 0.001]], 64, yE), MT.rojo);
  L.add(cordon(aro(rt + 0.0012, 0.0362, yE), 0.0024, true, 3), MT.rojo); L.add(cordon(aro(rt + 0.001, zPata - 0.0012, yE), 0.0026, true, 5), MT.rojo);
  // pata: chapa plana de 8 mm, redonda por arriba siguiendo el tubo
  { const h = 0.0375, C = [[-h, 0], [h, 0]]; for (let a = -2; a <= 182; a += 8) C.push([Math.cos(a * D2R) * (h + 0.001), yE + Math.sin(a * D2R) * (h + 0.001)]); C.splice(1, 0, [0, 0]); L.add(losa(C, zPata, zPata + 0.008, 0.0011), MT.rojo); }
  // asa: pletina doblada, del canto de la pata al collarín; cordones en los pies y el rabillo de soldadura de delante
  L.add(pletina([[zPata + 0.0035, yE + 0.034], [zPata - 0.0330, 0.1570, 0.021], [0.0205, 0.1605, 0.019], [0.0175, yE + 0.034]], 0.021, 0.0118, 0.0026), MT.rojo);
  { const y = yE + 0.0378, k = 0.0118, w = 0.0118; L.add(cordon([V(-w, y - 0.0016, 0.0175 - k * 0.62), V(0, y + 0.0006, 0.0175 - k * 0.72), V(w, y - 0.0016, 0.0175 - k * 0.62), V(w + 0.001, y - 0.0016, 0.0175), V(w, y - 0.0016, 0.0175 + k * 0.62), V(0, y + 0.0006, 0.0175 + k * 0.72), V(-w, y - 0.0016, 0.0175 + k * 0.62), V(-w - 0.001, y - 0.0016, 0.0175)], 0.0026, true, 8), MT.rojo);
    L.add(cordon([V(-w, yE + 0.036, zPata - 0.0015), V(0, yE + 0.0395, zPata - 0.0025), V(w, yE + 0.036, zPata - 0.0015)], 0.0028, false, 9), MT.rojo);
    L.add(cordon([V(-0.004, yE + 0.0372, 0.030), V(0.0, yE + 0.0378, 0.036), V(0.003, yE + 0.034, 0.0405)], 0.0042, false, 12), MT.rojo); }
  // racor de la pieza: cuello pulido, tuerca grande con el hombro en cono, garganta y el cuerpo con sus garras
  { const M = T4(0, yE, 0), z = zPata + 0.008; L.add(torno([[0.0200, z - 0.002], [0.0252, z - 0.002], [0.0252, z + 0.0032, 0.0005], [0.0262, z + 0.0040], [0.0262, z + 0.0080, 0.0005], [0.0252, z + 0.0088], [0.0252, z + 0.0120], [0.0405, z + 0.0122, 0.0012], [0.0418, z + 0.0140, 0.0008], [0.0418, z + 0.0360, 0.0014], [0.0372, z + 0.0425, 0.0016], [0.0300, z + 0.0432, 0.0008], [0.0300, z + 0.05]], 72), MT.alu, 0, M);
    racorBcn(L, MT.alu, MT.goma, T4(0, yE, zJunta), { giro: 82 * D2R }); }
  // el de la manguera, enganchado cara con cara (sus garras, sobre las rampas del otro), y el atado de alambre
  { const Y = new THREE.Matrix4().makeRotationY(Math.PI), M = T4(0, yE, zJunta + 0.0004).multiply(Y); racorBcn(L, MT.alu, MT.goma, M, { giro: (180 - 82 + 60) * D2R - TAU / 6 + TAU / 6 });
    for (const [z, n] of [[0.323, 4], [0.346, 4]]) for (let k = 0; k < n; k++) L.add(new THREE.TorusGeometry(0.0283, 0.00125, 6, 40), MT.alu, 0.2, T4(0, yE, z + k * 0.0026)); }
  // rendija y ánima: negro
  L.add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.012, 20).rotateX(Math.PI / 2), MT.goma, 0, T4(0, yE, 0.002));
  // lo que se tapan unas piezas a otras: placa (rejilla), tubo, collarín, racores, asa y pata
  const O = []; for (let i = -4; i <= 4; i++) for (let j = 0; j < 4; j++) { const x = i * 0.04, y = 0.018 + j * 0.034; if (Math.hypot(x, y - 0.03) < 0.17 && y < 0.145 - x * x * 2.4) O.push([x, y, -0.0125, 0.0165]); }
  for (let z = 0.045; z < 0.175; z += 0.022) O.push([0, yE, z, rt * 0.95]); O.push([0, yE, 0.018, 0.037]); for (const [z, r] of [[0.212, 0.038], [0.235, 0.034], [0.258, 0.036], [0.278, 0.036], [0.30, 0.030]]) O.push([0, yE, z, r]);
  for (let z = 0.03; z < 0.15; z += 0.015) O.push([0, 0.159, z, 0.0085]); for (let y = 0.008; y < 0.05; y += 0.014) for (const x of [-0.025, -0.008, 0.008, 0.025]) O.push([x, y, zPata + 0.004, 0.0085]);
  L.luz(O); L.monta(G);
  return { G, U: MT.U, MT, asa: V(0, 0.1588, 0.086) };
}

// ------------------------------------------------------------------ sombra de contacto: la huella borrosa del aparato en el suelo (lo que el mapa de sombras, con su margen de 2 cm, no llega a pintar)
export function makeHuella() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), S = N / 0.64, X = v => (v + 0.32) * S, Z = v => (v + 0.14) * S;   // 0,64 m de lado; z de −0,14 a 0,50
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
  const mancha = (f, dibuja) => { x.filter = `blur(${f * S}px)`; dibuja(); };
  x.globalCompositeOperation = 'lighter';
  mancha(0.016, () => { x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(X(-0.186), Z(-0.024), 0.372 * S, 0.026 * S); }); mancha(0.030, () => { x.fillStyle = 'rgba(255,255,255,0.42)'; x.fillRect(X(-0.045), Z(0.0), 0.09 * S, 0.33 * S); });
  mancha(0.007, () => { x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(X(-0.039), Z(0.181), 0.078 * S, 0.011 * S); }); mancha(0.005, () => { x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(X(-0.184), Z(-0.022), 0.368 * S, 0.020 * S); });
  x.filter = 'none'; const t = new THREE.CanvasTexture(c); t.flipY = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07080a, alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  { const u = m.geometry.attributes.uv, p = m.geometry.attributes.position; for (let i = 0; i < 4; i++) u.setXY(i, (p.getX(i) + 0.32) / 0.64, (p.getZ(i) + 0.32) / 0.64); }
  m.position.set(0, 0.0025, 0.18); m.renderOrder = 3; m.name = 'huella'; return m;
}
