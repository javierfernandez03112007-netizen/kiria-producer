// LAS PIEZAS DE METAL de «Faltan tres piezas»: racores (Barcelona y Storz), reducción 70→45, adaptador Barcelona–Storz de 45, bifurcación 45 → 25 + 25 y lanza de 25.
// Metros, Y arriba, el eje de cada pieza a lo largo de Z. Aluminio fundido con su poro, cantos gastados, mugre en los rincones; todo con aCO = (canto gastable, luz ambiente).
//   const MT = materialesPiezas();  MT.U.uMoj.value = 0…1 (mojado) · MT.U.uRojo.value = 0…1 (se enciende en rojo el METAL de todo lo hecho con ese MT: para un solo racor, materialesPiezas({ comparte: MT }))
//   racor(MT, d, tipo, { banda }) · makeReduccion(MT) · makeAdaptador(MT) · makeBifurcacion(MT) · makeLanza(MT)      → Group, con userData.bocas = [{ p, d, ref, diam, tipo }]
//   userData.suelo: y mínima real con el eje horizontal · userData.reposo { y, rx, rz }: la pieza SUELTA en el suelo → apoya(o, x, z, giro, yPiso) y padre.add(sombraContacto(o, yPiso))
//   ENG[tipo] = { giro (rad, para soltar), libre (m, a 45) } · enfrenta(o, i, A, giro, sep): coloca «o» con su boca i contra la boca A (giro 0 y sep 0 = ENGANCHADO)
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const T4 = (x, y, z, s = 1) => new THREE.Matrix4().makeTranslation(x, y, z).scale(V(s, s, s)), RY = a => new THREE.Matrix4().makeRotationY(a);

// esc: escala de la cabeza (Barcelona · Storz) · rCuerpo, rGarras: radio del cuerpo y radio máximo con garras o tetones · rMang: radio por fuera de la manguera llena en la espiga
// fin: z donde empieza la manguera (el manguito del atado llega hasta ahí; por dentro va la manguera) · alto: lo que sobresalen las garras de la cara
export const MED = {
  70: { esc: { bcn: 1.42, storz: 1.40 }, rMang: 0.0385 }, 45: { esc: { bcn: 1, storz: 1 }, rMang: 0.0255 }, 25: { esc: { bcn: 0.64, storz: 0.62 }, rMang: 0.0152 },
  reduccion: { largo: 0.140, z70: -0.070, z45: 0.070 }, adaptador: { largo: 0.104, zBcn: -0.052, zStorz: 0.052 },
  bifurcacion: { zEntrada: -0.085, angulo: 22 * D2R, salida: 0.160, llave: 0.096, yManeral: 0.064, manetaLargo: 0.122, suelo: -0.0545 },
  lanza: { zCola: -0.115, zPunta: 0.237 },
};
const FONDO = 0.034;                                                       // lo que mide una cabeza de 45 de la cara a su espalda
for (const d of [70, 45, 25]) { const m = MED[d], q = Math.pow(m.esc.bcn, 0.6); m.rCuerpo = 0.0365 * m.esc.bcn; m.rGarras = { bcn: 0.0503 * m.esc.bcn, storz: 0.0535 * m.esc.storz }; m.alto = { bcn: 0.0222 * m.esc.bcn, storz: 0.0118 * m.esc.storz };
  m.banda = 0.017 * q; m.atado = 0.052 * q; m.largo = { bcn: FONDO * m.esc.bcn + m.banda + m.atado, storz: FONDO * m.esc.storz + m.banda + m.atado }; m.fin = { bcn: -m.largo.bcn, storz: -m.largo.storz }; }
// para soltar: girar «giro» alrededor del eje de A (mirando la cara de A, + = al revés de las agujas) y luego separar más de «libre» × escala
export const ENG = { bcn: { giro: 30 * D2R, libre: 0.0225, base: Math.PI }, storz: { giro: 42 * D2R, libre: 0.0122, base: Math.PI + 48 * D2R } };

// ------------------------------------------------------------------ piezas por material
class Lote {
  constructor() { this.L = new Map(); }
  add(g, m, canto = 0, mat4 = null, ao = 1) {
    const n = g.attributes.position.count; if (mat4) g.applyMatrix4(mat4);
    if (!g.attributes.aCO) { const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = canto; a[i * 2 + 1] = ao; } g.setAttribute('aCO', new THREE.BufferAttribute(a, 2)); }
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'aCO'].includes(k)) g.deleteAttribute(k);
    if (!this.L.has(m)) this.L.set(m, []); this.L.get(m).push(g); return g;
  }
  luz(O) {                                                                 // esferas que tapan [x, y, z, r]
    for (const gs of this.L.values()) for (const g of gs) { const p = g.attributes.position, n = g.attributes.normal, a = g.attributes.aCO;
      for (let i = 0; i < p.count; i++) { let k = 1; for (const [ox, oy, oz, r] of O) { const dx = ox - p.getX(i), dy = oy - p.getY(i), dz = oz - p.getZ(i), d2 = dx * dx + dy * dy + dz * dz, c = (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / Math.sqrt(d2 + 1e-12); if (c > 0) k *= 1 - cl(c * r * r / Math.max(d2, r * r), 0, 0.85); } a.setY(i, a.getY(i) * k); } }
  }
  monta(G) { for (const [m, gs] of this.L) { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = o.receiveShadow = true; G.add(o); } this.L.clear(); return G; }
}
// perfil [[r, z, b, ao, canto], …] con esquinas de radio b
function matado(P) {
  const o = []; P.forEach(([r, z, b = 0, ao = 1, ct = 1], i) => {
    if (!b || i === 0 || i === P.length - 1) { o.push({ r, z, c: 0, ao }); return; }
    const A = P[i - 1], B = P[i + 1], la = Math.hypot(A[0] - r, A[1] - z), lb = Math.hypot(B[0] - r, B[1] - z), ka = Math.min(b, la * 0.45), kb = Math.min(b, lb * 0.45), ua = [(A[0] - r) / la, (A[1] - z) / la], ub = [(B[0] - r) / lb, (B[1] - z) / lb];
    if (la > ka * 4) o.push({ r: r + ua[0] * ka * 2.2, z: z + ua[1] * ka * 2.2, c: 0, ao });
    for (let k = 0; k <= 3; k++) { const u = k / 3, p = (1 - u) * (1 - u), q = u * u; o.push({ r: r + ua[0] * ka * p + ub[0] * kb * q, z: z + ua[1] * ka * p + ub[1] * kb * q, c: ct, ao }); }
    if (lb > kb * 4) o.push({ r: r + ub[0] * kb * 2.2, z: z + ub[1] * kb * 2.2, c: 0, ao });
  }); return o;
}
// revolución alrededor de Z; el perfil se escribe de dentro-atrás → cara → fuera-atrás
function torno(P0, seg = 56, corte = 50) {
  const Q = matado(P0.slice().reverse()), n = Q.length, S = []; for (let i = 0; i + 1 < n; i++) { const dr = Q[i + 1].r - Q[i].r, dz = Q[i + 1].z - Q[i].z, l = Math.hypot(dr, dz) || 1e-9; S.push([dz / l, -dr / l, l]); }
  const nv = (i, j) => { const a = S[i], b = S[j]; if (!b || a[0] * b[0] + a[1] * b[1] < Math.cos(corte * D2R)) return [a[0], a[1]]; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const pos = [], nor = [], co = [], idx = [];
  for (let i = 0; i + 1 < n; i++) { const A = Q[i], B = Q[i + 1], na = nv(i, i - 1), nb = nv(i, i + 1), b = pos.length / 3;
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(A.r * c, A.r * s, A.z, B.r * c, B.r * s, B.z); nor.push(na[0] * c, na[0] * s, na[1], nb[0] * c, nb[0] * s, nb[1]); co.push(A.c, A.ao, B.c, B.ao); }
    for (let j = 0; j < seg; j++) { const a = b + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  return geo(pos, nor, co, idx);
}
function geo(pos, nor, co, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aCO', new THREE.Float32BufferAttribute(co, 2)); g.setIndex(idx); return g; }
function conCanto(pos, co, idx, crease) {
  let v = 0; for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3; v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; }
  return toCreasedNormals(geo(pos, null, co, idx), crease);
}
// barrido de una sección (r, z) por un arco de ±medio alrededor de a0, con las puntas redondeadas rho
function garfio(S, a0, medio, rho, canto = 0.4) {
  const n = S.length, area = S.reduce((s, p, i) => { const q = S[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1, rm = S.reduce((s, p) => s + p[0], 0) / n;
  const N = S.map((p, i) => { const a = S[(i + n - 1) % n], c = S[(i + 1) % n], x = c[1] - a[1], y = a[0] - c[0], l = Math.hypot(x, y) || 1; return [x / l * sg, y / l * sg]; });
  const arco = rm * medio, e1 = 1 - rho / arco, nm = Math.max(4, Math.ceil(medio * 2 / (6 * D2R))), vs = [-1, -1 + 0.08 * (1 - e1), -1 + 0.3 * (1 - e1), -1 + 0.6 * (1 - e1)]; for (let k = 0; k <= nm; k++) vs.push(mx(-e1, e1, k / nm)); vs.push(1 - 0.6 * (1 - e1), 1 - 0.3 * (1 - e1), 1 - 0.08 * (1 - e1), 1);
  const pos = [], co = [], idx = [];
  for (const v of vs) { const d = (1 - Math.abs(v)) * arco, e = d >= rho ? 0 : rho - Math.sqrt(Math.max(0, rho * rho - (rho - d) * (rho - d))), a = a0 + v * medio; S.forEach((p, i) => { const r = p[0] - N[i][0] * e, z = p[1] - N[i][1] * e; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); co.push(d < rho ? Math.min(1, canto + 0.35) : canto, 1); }); }
  for (let k = 0; k + 1 < vs.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; if (sg > 0) idx.push(a, b, a + n, b, b + n, a + n); else idx.push(a, a + n, b, b, a + n, b + n); }
  const T = THREE.ShapeUtils.triangulateShape(S.map((p, i) => new THREE.Vector2(p[0] - N[i][0] * rho * 0.5, p[1] - N[i][1] * rho * 0.5)), []), u = (vs.length - 1) * n; for (const [a, b, c] of T) { if (sg > 0) idx.push(a, c, b, u + a, u + b, u + c); else idx.push(a, b, c, u + a, u + c, u + b); }
  return conCanto(pos, co, idx, 0.9);
}
const caja = (r0, r1, z0, z1, b) => [[r0, z0], [r1 - b, z0], [r1 - b * 0.3, z0 + b * 0.3], [r1, z0 + b], [r1, z1 - b], [r1 - b * 0.3, z1 - b * 0.3], [r1 - b, z1], [r0 + b, z1], [r0, z1 - b]];
// barra de sección rectangular con cantos redondos (ancho en X) por un camino [z, y, radio] del plano YZ; las puntas, redondeadas en planta
function pletina(P, ancho, grueso, rc) {
  const pts = []; P.forEach(([z, y, r = 0], i) => { if (!r) { pts.push([z, y]); return; } const A = P[i - 1], B = P[i + 1], ua = [A[0] - z, A[1] - y], ub = [B[0] - z, B[1] - y], la = Math.hypot(...ua), lb = Math.hypot(...ub);
    for (let k = 0; k <= 7; k++) { const u = k / 7, p = (1 - u) * (1 - u), q = u * u; pts.push([z + ua[0] / la * r * p + ub[0] / lb * r * q, y + ua[1] / la * r * p + ub[1] / lb * r * q]); } });
  const S = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let k = 0; k <= 4; k++) { const a = (a0 + k * 22.5) * D2R; S.push([sx * (ancho / 2 - rc) + Math.cos(a) * rc, sy * (grueso / 2 - rc) + Math.sin(a) * rc, k > 0 && k < 4 ? 1 : 0.35]); }
  const pos = [], co = [], idx = [], m = S.length, Q = [], n0 = pts.length, R = ancho * 0.42, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, d0 = dir(pts[0], pts[1]), d1 = dir(pts[n0 - 2], pts[n0 - 1]);
  const punta = (p, d, s) => Array.from({ length: 8 }, (_, k) => { const u = k / 7 * Math.PI / 2, x = R * (1 - Math.sin(u)); return [p[0] + d[0] * s * x, p[1] + d[1] * s * x, R * (1 - Math.cos(u)), d]; });
  const I = punta(pts[0], d0, 1).reverse(), F = punta(pts[n0 - 1], d1, -1), fi = I[7];
  Q.push(...I); for (let i = 1; i < n0 - 1; i++) { const p = pts[i]; if ((p[0] - fi[0]) * d0[0] + (p[1] - fi[1]) * d0[1] > 1e-4 && (F[0][0] - p[0]) * d1[0] + (F[0][1] - p[1]) * d1[1] > 1e-4) Q.push([p[0], p[1], 0, dir(pts[i - 1], pts[i + 1])]); } Q.push(...F);
  for (const [z, y, me, t] of Q) for (const [x, h, c] of S) { pos.push(Math.sign(x) * Math.max(0.0004, Math.abs(x) - me), y + t[0] * h, z - t[1] * h); co.push(me > 0 ? Math.max(c, 0.6) : c, 1); }
  for (let i = 0; i + 1 < Q.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, b, a + m, b, b + m, a + m); }
  for (const [i, s] of [[0, 1], [Q.length - 1, -1]]) for (let j = 1; j + 1 < m; j++) { const a = i * m; if (s > 0) idx.push(a, a + j + 1, a + j); else idx.push(a, a + j, a + j + 1); }
  return conCanto(pos, co, idx, 0.75);
}
const tubo = (pts, r, seg = 40, rad = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), seg, r, rad, false);
const cil = (r0, r1, h, y, seg = 14) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, y, 0); return seg < 9 ? g.toNonIndexed() : g; };

// APOYO REAL, medido en los vértices: suelo = y mínima con el eje horizontal (pieza montada en la línea) · reposo = { y, rx, rz }: la pieza SUELTA, caída como cae un trozo de metal
// (el centro de masas lo más bajo posible cerca de la postura de partida), hundida 1 mm en el grano del asfalto. Se aplica con apoya().
function posa(G, rz0 = 0) {
  G.updateMatrixWorld(true); const P = [], v = V(), c = V(), a = V(), b = V(), t = V(); let A = 0, suelo = 9; const inv = G.matrixWorld.clone().invert();
  G.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index?.array, n = P.length, M = inv.clone().multiply(o.matrixWorld);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push([v.x, v.y, v.z]); if (v.y < suelo) suelo = v.y; }
    for (let i = 0, N = ix ? ix.length : p.count; i < N; i += 3) { const [x, y, z] = [0, 1, 2].map(k => P[n + (ix ? ix[i + k] : i + k)]); a.set(y[0] - x[0], y[1] - x[1], y[2] - x[2]); b.set(z[0] - x[0], z[1] - x[1], z[2] - x[2]); const s = t.crossVectors(a, b).length(); A += s; c.x += s * (x[0] + y[0] + z[0]) / 3; c.y += s * (x[1] + y[1] + z[1]) / 3; c.z += s * (x[2] + y[2] + z[2]) / 3; } });
  c.multiplyScalar(1 / A); const alt = (q, rx, rz) => (q[0] * Math.sin(rz) + q[1] * Math.cos(rz)) * Math.cos(rx) - q[2] * Math.sin(rx), H = new Set();
  for (let i = -6; i <= 6; i++) for (let j = -9; j <= 9; j++) { const rx = i * 3 * D2R, rz = rz0 + j * 4 * D2R, nx = Math.sin(rz) * Math.cos(rx), ny = Math.cos(rz) * Math.cos(rx), nz = -Math.sin(rx); let m = 9, w = null; for (const q of P) { const h = q[0] * nx + q[1] * ny + q[2] * nz; if (h < m) { m = h; w = q; } } H.add(w); }
  const base = (rx, rz) => { let m = 9; for (const q of H) m = Math.min(m, alt(q, rx, rz)); return m; }, C = [c.x, c.y, c.z], e = (rx, rz) => alt(C, rx, rz) - base(rx, rz); let rx = 0, rz = rz0, m = e(rx, rz);
  for (let paso = 2 * D2R; paso > 0.01 * D2R; paso /= 2) for (let k = 0; k < 20; k++) { let mj = null; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = rx + i * paso, z = rz + j * paso; if (Math.abs(x) > 18 * D2R || Math.abs(z - rz0) > 36 * D2R) continue; const h = e(x, z); if (h < m - 1e-7) { m = h; mj = [x, z]; } } if (!mj) break; [rx, rz] = mj; }
  return { suelo, reposo: { y: -base(rx, rz) - 0.001, rx, rz } };
}
// deja la pieza suelta en el suelo (altura yPiso) en (x, z), con el eje mirando hacia «giro» alrededor de la vertical
export function apoya(o, x, z, giro = 0, yPiso = 0) { const q = o.userData.reposo; o.rotation.set(q.rx, giro, q.rz, 'YXZ'); o.position.set(x, yPiso + q.y, z); return o; }

// SOMBRA DE CONTACTO de una pieza ya apoyada (la del sol no llega a oscurecer el hueco de debajo y la pieza parece flotar): devuelve una malla en las coordenadas del padre de «o»; hay que añadirla ahí.
// Es fija: si la pieza se levanta, material.opacity de 1 a 0 (o visible = false). Con «hondo» se cambia cuánto oscurece.
export function sombraContacto(o, yPiso = 0, hondo = 0.8) {
  o.updateMatrixWorld(true); const inv = (o.parent ? o.parent.matrixWorld.clone() : new THREE.Matrix4()).invert(), S = [], pq = [V(), V(), V()], B = [9, 9, -9, -9], paso = 0.006, mar = 0.045;
  const mete = (x, y, z) => { if (y > 0.075) return; S.push(x, Math.max(0, y), z); B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], z); B[2] = Math.max(B[2], x); B[3] = Math.max(B[3], z); };
  o.traverse(q => { if (!q.isMesh) return; const p = q.geometry.attributes.position, ix = q.geometry.index.array, M = inv.clone().multiply(q.matrixWorld);
    for (let i = 0; i < ix.length; i += 3) { for (let k = 0; k < 3; k++) { pq[k].fromBufferAttribute(p, ix[i + k]).applyMatrix4(M); pq[k].y -= yPiso; } const [a, b, c] = pq, n = Math.min(24, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / paso)); if (n === 1) { mete((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3); continue; }
      for (let u = 0; u <= n; u++) for (let w = 0; u + w <= n; w++) { const f = u / n, g = w / n, h = 1 - f - g; mete(a.x * h + b.x * f + c.x * g, a.y * h + b.y * f + c.y * g, a.z * h + b.z * f + c.z * g); } } });
  const x0 = B[0] - mar, z0 = B[1] - mar, nx = Math.ceil((B[2] - B[0] + 2 * mar) / paso) + 1, nz = Math.ceil((B[3] - B[1] + 2 * mar) / paso) + 1, H = new Float32Array(nx * nz).fill(1); for (let i = 0; i < S.length; i += 3) { const k = Math.round((S[i] - x0) / paso) + nx * Math.round((S[i + 2] - z0) / paso); if (S[i + 1] < H[k]) H[k] = S[i + 1]; }
  const pos = [], col = [], idx = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let m = 0, s = 0; for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) { const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const h = H[a + nx * b]; if (h > 0.08) continue; const an = 0.006 + 0.45 * h, k = Math.exp(-(u * u + v * v) * paso * paso / (an * an)); m = Math.max(m, k * Math.exp(-h / 0.022)); s += k * paso * paso / (an * an * Math.PI) * Math.exp(-h / 0.040); }
    pos.push(x0 + i * paso, yPiso + 0.0012, z0 + j * paso); col.push(1, 1, 1, i && j && i < nx - 1 && j < nz - 1 ? hondo * cl(0.55 * m + 0.55 * Math.min(1, s)) : 0); if (i && j) { const q = i + nx * j; idx.push(q - nx - 1, q - 1, q - nx, q - nx, q - 1, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  const M = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x08090b, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 })); M.renderOrder = 3; M.name = 'contacto_' + o.name; return M;
}

// ------------------------------------------------------------------ piezas FUNDIDAS: campo de distancias con las uniones suavizadas → malla (surface nets) con normales y rincones del propio campo
const sU = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const dCap = (x, y, z, A, B, r, r2 = r) => { const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], h = cl((px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az)); return Math.hypot(px - ax * h, py - ay * h, pz - az * h) - mx(r, r2, h); };
const dCil = (x, y, z, A, B, r, b = 0.001) => { let ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2]; const L = Math.hypot(ax, ay, az); ax /= L; ay /= L; az /= L; const px = x - A[0], py = y - A[1], pz = z - A[2], t = px * ax + py * ay + pz * az, q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - t * t)), dx = q - r + b, dy = Math.abs(t - L / 2) - L / 2 + b; return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - b; };
const dCaja = (x, y, z, c, h, b) => { const qx = Math.abs(x - c[0]) - h[0] + b, qy = Math.abs(y - c[1]) - h[1] + b, qz = Math.abs(z - c[2]) - h[2] + b; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - b; };
function fundido(f, A, B, paso, tapa = 0.016) {
  const [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((B[i] - A[i]) / paso) + 1), D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), C = new Int32Array(D.length).fill(-1), pos = [], nor = [], co = [], idx = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[id(i, j, k)] = f(A[0] + i * paso, A[1] + j * paso, A[2] + k * paso);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], h = paso * 0.4;
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    const d = []; let m = 0; for (let q = 0; q < 8; q++) { const v = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; d.push(v); if (v < 0) m++; } if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) if ((d[a] < 0) !== (d[b] < 0)) { const t = d[a] / (d[a] - d[b]); x += mx(a & 1, b & 1, t); y += mx(a >> 1 & 1, b >> 1 & 1, t); z += mx(a >> 2, b >> 2, t); c++; }
    x = A[0] + (i + x / c) * paso; y = A[1] + (j + y / c) * paso; z = A[2] + (k + z / c) * paso; let gx, gy, gz;
    for (let r = 0; r < 2; r++) { const v = f(x, y, z); gx = f(x + h, y, z) - f(x - h, y, z); gy = f(x, y + h, z) - f(x, y - h, z); gz = f(x, y, z + h) - f(x, y, z - h); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (r === 0) { const e = cl(v, -paso * 0.6, paso * 0.6); x -= gx * e; y -= gy * e; z -= gz * e; } }
    const ao = cl(0.15 + 0.85 * f(x + gx * tapa, y + gy * tapa, z + gz * tapa) / tapa), q = paso * 1.2, cur = f(x - gx * q, y - gy * q, z - gz * q) + q;   // el canto: donde por dentro queda menos fondo del que toca
    C[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz); co.push(cl(cur / q * 2.2), ao * ao * (3 - 2 * ao));
  }
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) { const a = D[id(i, j, k)] < 0; for (const [b, q] of [[D[id(i + 1, j, k)] < 0, [id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k)]], [D[id(i, j + 1, k)] < 0, [id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1)]], [D[id(i, j, k + 1)] < 0, [id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k)]]]) {
    if (a === b) continue; const [p0, p1, p2, p3] = q.map(e => C[e]); if (Math.min(p0, p1, p2, p3) < 0) continue; if (a) idx.push(p0, p1, p2, p0, p2, p3); else idx.push(p0, p2, p1, p0, p3, p2); } }
  return geo(pos, nor, co, idx);
}
// cifras en relieve, como las que deja el molde: cordones medio hundidos en la superficie. sup(u, v) → punto; u hacia la derecha del que lee, v hacia arriba
const CIF = { 7: [[0, 1], [0.62, 1], [0.2, 0]], '-': [[0.08, 0.5], [0.54, 0.5]], 0: [[0.31, 1], [0.14, 0.94], [0.03, 0.76], [0, 0.5], [0.03, 0.24], [0.14, 0.06], [0.31, 0], [0.48, 0.06], [0.59, 0.24], [0.62, 0.5], [0.59, 0.76], [0.48, 0.94], [0.31, 1]], 4: [[0.46, 0], [0.46, 1], [0, 0.3], [0.64, 0.3]], 5: [[0.58, 1], [0.08, 1], [0.04, 0.56], [0.32, 0.64], [0.58, 0.48], [0.6, 0.24], [0.42, 0.02], [0.18, 0], [0, 0.14]], 2: [[0.02, 0.78], [0.14, 0.96], [0.36, 1], [0.56, 0.86], [0.56, 0.62], [0, 0], [0.62, 0]] };
function cifras(L, m, txt, alto, r, sup) { let u = -(txt.length * 0.86 - 0.24) / 2; for (const c of txt) { const tr = CIF[c], pt = (p, q, k) => sup((u + mx(p[0], q[0], k)) * alto, (mx(p[1], q[1], k) - 0.5) * alto);
  for (let i = 0; i + 1 < tr.length; i++) L.add(tubo([0, 0.5, 1].map(k => pt(tr[i], tr[i + 1], k)), r, 3, 7), m, 0.75); for (const p of tr) { const q = pt(p, p, 0); L.add(new THREE.SphereGeometry(r, 7, 5).translate(q.x, q.y, q.z), m, 0.75); } u += 0.86; } }

// ------------------------------------------------------------------ las CABEZAS (a tamaño de 45; M las escala y las coloca). Cara en z = 0 mirando a +Z, espalda en z = −FONDO con r 0,0325
const GARRA = [[0.0335, -0.0175], [0.0405, -0.0150], [0.0462, -0.0105], [0.0492, -0.0040], [0.0503, 0.0040], [0.0502, 0.0120], [0.0488, 0.0178], [0.0458, 0.0214], [0.0420, 0.0222], [0.0396, 0.0210], [0.0389, 0.0186], [0.0396, 0.0170], [0.0426, 0.0166], [0.0434, 0.0152], [0.0434, 0.0010], [0.0420, -0.0030], [0.0380, -0.0040], [0.0335, -0.0045]];
const RAMPA = [[0.034, -0.0165], [0.0395, -0.0160], [0.0418, -0.0145], [0.0424, -0.0118], [0.0418, -0.0092], [0.0395, -0.0076], [0.034, -0.0070]];
function cabezaBcn(L, MT, M) {
  L.add(torno([[0.0205, -0.030, 0, 0.05], [0.0205, -0.012, 0, 0.12], [0.0205, 0, 0.001, 0.75], [0.0225, 0], [0.0240, -0.0022, 0, 0.6], [0.0325, -0.0022, 0, 0.6], [0.0332, 0, 0.0006], [0.0352, 0, 0.0012], [0.0352, -0.0185, 0.0008, 0.8], [0.0365, -0.0195, 0.0008], [0.0365, -0.0290, 0.0012], [0.0325, -0.0310, 0.0010, 0.7], [0.0325, -FONDO - 0.001, 0, 0.7]], 56), MT.meca, 0, M);
  L.add(torno([[0.0242, -0.0024], [0.0242, -0.0004, 0.0008], [0.0322, -0.0004, 0.0008], [0.0322, -0.0024]], 48), MT.goma, 0, M); L.add(new THREE.CircleGeometry(0.0207, 32).translate(0, 0, -0.029), MT.goma, 0, M, 0);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; L.add(garfio(GARRA, a, 12.5 * D2R, 0.0026, 0.45), MT.fund, 0, M); L.add(garfio(RAMPA, a + TAU / 6, 14.5 * D2R, 0.0020, 0.6), MT.fund, 0, M); }
}
// Storz: dos garras en arco a 0° y 180°; ranuras de 26° a 111° (y a 180° más): boca ancha en 90° ± 21 y, de 26° a 68°, el labio bajo el que se mete la garra del otro
const GARRA_S = [[0.0299, -0.006], [0.0299, 0.0096], [0.0304, 0.0111], [0.0318, 0.0118], [0.0376, 0.0118], [0.0389, 0.0112], [0.0393, 0.0100], [0.0393, 0.0072], [0.0386, 0.0061], [0.0372, 0.0057], [0.0350, 0.0057], [0.0343, 0.0050], [0.0343, -0.006]];
function cabezaStorz(L, MT, M) {
  const fi = M.getMaxScaleOnAxis() < 0.8, a0 = fi ? 0.0191 : 0.0200, a1 = fi ? 0.0214 : 0.0214, b0 = fi ? 0.0269 : 0.0279;   // los labios que abrazan la goma: en el 25, casi 1,5 mm de verdad (más finos salían a puntos)
  L.add(torno([[a0, -0.030, 0, 0.05], [a0, -0.012, 0, 0.12], [a0, -0.0006, 0.0006, 0.75, 0.12], [a1 - 0.0001, -0.0006, 0.0002, 0.9, 0], [a1, -0.0026, 0, 0.5], [b0 - 0.0002, -0.0026, 0, 0.5], [b0, -0.0002, 0.0002, 0.9, 0], [0.0293, -0.0002, 0.0005, 1, 0.12], [0.0293, -0.0060, 0, 0.45], [0.0293, -0.0142, 0, 0.12], [0.0400, -0.0142, 0, 0.12], [0.0400, -0.0060, 0, 0.45], [0.0400, 0, 0.0010], [0.0478, 0, 0.0016], [0.0490, -0.0022, 0.0010], [0.0490, -0.0150, 0.0016], [0.0470, -0.0172, 0.0010], [0.0392, -0.0182, 0.0016, 0.8], [0.0378, -0.0262, 0.0010, 0.9], [0.0352, -0.0266, 0, 0.3], [0.0352, -0.0276, 0, 0.3], [0.0366, -0.0280, 0.0007], [0.0366, -0.0318, 0.0008], [0.0325, -0.0326, 0, 0.6], [0.0325, -FONDO - 0.001, 0, 0.7]], 60), MT.storz, 0, M);
  L.add(torno([[a1 + 0.0003, -0.0033], [a1 + 0.0003, -0.0003, 0.0010], [b0 - 0.0005, -0.0003, 0.0010], [b0 - 0.0005, -0.0033]], 48), MT.goma, 0, M); L.add(new THREE.CircleGeometry(0.0202, 32).translate(0, 0, -0.029), MT.goma, 0, M, 0);
  for (const g of [0, Math.PI]) { const S = (a, b, s, rho, c) => L.add(garfio(s, g + (a + b) / 2 * D2R, (b - a) / 2 * D2R, rho, c), MT.storz, 0, M);
    S(-69, 26, [[0.0289, -0.0141], [0.0404, -0.0141], [0.0404, -0.0007], [0.0289, -0.0007]], 0.0004, 0.1); S(24, 68.5, [[0.0352, -0.0050], [0.0404, -0.0050], [0.0404, -0.0005], [0.0358, -0.0005], [0.0352, -0.0011]], 0.0006, 0.6);
    S(-20, 20, GARRA_S, 0.0030, 0.55); for (const c of [45, 135]) S(c - 8, c + 8, caja(0.0470, 0.0535, -0.0152, -0.0028, 0.0016), 0.0014, 0.6); }                                                      // tetones para la llave
}
const cabeza = (L, MT, tipo, M) => (tipo === 'bcn' ? cabezaBcn : cabezaStorz)(L, MT, M);
const boca = (p, d, diam, tipo, ref) => ({ p, d, diam, tipo, ref });

// ------------------------------------------------------------------ materiales
const RUIDO = `
float qH(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float qN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(qH(i),qH(i+vec3(1,0,0)),f.x),mix(qH(i+vec3(0,1,0)),qH(i+vec3(1,1,0)),f.x),f.y),mix(mix(qH(i+vec3(0,0,1)),qH(i+vec3(1,0,1)),f.x),mix(qH(i+vec3(0,1,1)),qH(i+vec3(1,1,1)),f.x),f.y),f.z); }
float qF(vec3 p){ return qN(p)*.55+qN(p*2.13+3.7)*.29+qN(p*4.31+8.1)*.16; }`;
// kD canto gastado, kP mugre, kR rugosidad, kM metal, kB relieve (m); a grano, b poro, d zonas grandes, ra arañazos
const ALU = (tono, r0, r1, relieve, arana) => `float kD,kR,kM,kP,kB; { vec3 tw=sin(vP.yzx*610.+2.4*sin(vP.zxy*370.+1.3)); float a=qF(vP*92.+1.), b=qN((vP+tw*.00085)*430.)*.62+qN((vP.zxy+tw*.0004)*1010.)*.38, d=qF(vP*23.+uSem), px=length(fwidth(vP)), ra=0.; if(px<.0009){ vec3 vQ=vP+.0050*sin(vP.zxy*58.+1.9*sin(vP.yzx*41.+uSem)), q=vec3(vQ.x*.80+vQ.z*.60,vQ.y,vQ.z*.80-vQ.x*.60), w=vec3(vQ.x*.6-vQ.y*.8,vQ.y*.6+vQ.x*.8,vQ.z+vQ.y*.4); ra=(smoothstep(.76,.86,qN(q.yzx*vec3(1500.,60.,85.)+uSem))+smoothstep(.77,.87,qN(w.zxy*vec3(1400.,95.,55.)+9.)))*(1.-smoothstep(.0003,.0009,px)); }
    kD=clamp(vCO.x*smoothstep(.36,.62,a)+ra*${arana}*smoothstep(.42,.6,d)*(.12+.88*vCO.x),0.,1.); float po=smoothstep(.64,.74,b)*smoothstep(.40,.62,a), mu=smoothstep(.50,.64,qF(vP*38.+uSem*2.+11.)+.10*(a-.5))*.42;
    kP=clamp((1.-vCO.y)*1.1*smoothstep(.15,.55,a+.25)+.50*smoothstep(.47,.70,d)*(.45+.55*a)*(1.-vCO.x)+po*.45+mu*(1.-.7*vCO.x),0.,.9);
    diffuseColor.rgb*=${tono}*mix(.82,1.06,b)*mix(.66,1.08,smoothstep(.25,.75,d)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.795,.78),kD*.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.098,.080)*(.7+.6*a),kP*.82);
    kM=mix(.90,.15,kP); kR=mix(${r0},${r1},b*.45+a*.55); kR=mix(kR,.36,kD*.7); kR=mix(kR,.90,kP); kB=${relieve}*(1.-.6*kD); }`;
const CUERPO = {
  fund: ALU('vec3(1.)', '.46', '.66', '.00034', '.12'), meca: ALU('vec3(1.04)', '.36', '.54', '.00012', '.28'), storz: ALU('vec3(.90,.915,.94)', '.40', '.58', '.00016', '.22'),
  pint: `float kD,kR,kM,kP,kB; { float a=qF(vP*150.), b=qN(vP*420.), d=qF(vP*30.+4.+uSem); float des=a*.62+b*.38+vCO.x*(.06+.20*smoothstep(.40,.66,d))-.03; kD=smoothstep(.715,.740,des); float imp=smoothstep(.675,.715,des)*(1.-kD), roc=smoothstep(.70,.80,qF(vP*vec3(60.,60.,420.)))*.5;
    kP=clamp((1.-vCO.y)*.6*smoothstep(.3,.7,a)+.60*smoothstep(.40,.68,d)*(.35+.65*a)+.35*smoothstep(.55,.68,qF(vP*vec3(75.,75.,75.)+uSem+21.)),0.,.85); diffuseColor.rgb*=mix(.80,1.08,d)*mix(.94,1.04,b); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+.05,roc); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45,imp);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.46,.45,.43),vec3(.16,.10,.065),smoothstep(.45,.62,qN(vP*130.+3.)))*mix(.7,1.1,b),kD); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.11,.09),kP*.7); kM=.8*kD; kR=mix(mix(.40,.56,d),.48,kD); kR=mix(kR,.9,kP); kB=.00010+.0001*kD; }`,
  goma: `float kD=0.,kR,kM=0.,kP=0.,kB=.00016; { float a=qF(vP*70.+uSem), b=qN(vP*330.); kR=.74+.16*b; diffuseColor.rgb*=.75+.5*b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.118,.10),.26*smoothstep(.36,.80,a)*vCO.y); }`,
  lona: `float kD=0.,kR=.88,kM=0.,kP=0.,kB=.0004; { float a=qF(vP*60.+uSem), an=atan(vP.y,vP.x), r=length(vP.xy); float te=sin(an*r*2600.)*sin(vP.z*2600.); diffuseColor.rgb*=.82+.26*te; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.135,.11),.55*smoothstep(.40,.70,a)); }`,
  acero: `float kD=0.,kR,kM,kP,kB=.0001; { float a=qF(vP*110.+uSem); kP=smoothstep(.45,.68,a)*.6; diffuseColor.rgb*=mix(.7,1.1,qN(vP*400.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.12,.075),kP*.7); kM=.88*(1.-kP); kR=mix(.38,.85,kP); }`,
};
const TINTE = { fund: 1, meca: 1, storz: 1 };                               // lo que se enciende en rojo: solo el metal del enganche; goma, lona, alambre y pintura se quedan como son
function material(tipo, color, U, sem = 0) {
  const ro = (TINTE[tipo] || 0).toFixed(2);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.5 }), us = { value: sem };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uSem: us });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCO; varying vec2 vCO; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCO=aCO; vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCO; varying vec3 vP; uniform float uMoj, uRojo, uSem;\n' + RUIDO)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + CUERPO[tipo] + `
        if(uMoj>.01){ vec3 g=vP*230., i=floor(g), f=fract(g)-.5; float h=qH(i+2.), dg=length(f-(vec3(qH(i+5.),qH(i+9.),qH(i+13.))-.5)*.5), gota=uMoj*step(.62,h)*smoothstep(.32,.20,dg); diffuseColor.rgb*=mix(1.,mix(.60,.84,kM),uMoj); kR=mix(kR,max(.20,kR*.48),uMoj*.8); kR=mix(kR,.14,gota); kB*=1.-.4*uMoj; }
        diffuseColor.rgb*=pow(vec3(.60,.010,.006),vec3(uRojo*${ro}));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kM;')
      // el relieve del molde y del desgaste, que se apaga de lejos (donde solo daría chispas)
      .replace('#include <normal_fragment_maps>', `{ float px=length(fwidth(vP)), fa=1.-smoothstep(.0007,.0022,px); if(fa>.01){ float h=(qF(vP*250.)+1.6*qN(vP*70.))*kB*fa; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float de=dot(sx,r1); vec3 g=sign(de)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(de)*normal-g); } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.014,.005)*uRojo*${ro}*(1.-.75*kP)*vCO.y*(.02+.42*pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),2.4));`)
      .replace('#include <aomap_fragment>', '{ float o=clamp(vCO.y,0.,1.); reflectedLight.indirectDiffuse*=o; reflectedLight.indirectSpecular*=mix(o*o,1.,.06); float od=smoothstep(.0,.45,o); reflectedLight.directDiffuse*=od; reflectedLight.directSpecular*=od; }'); };
  m.customProgramCacheKey = () => 'piezas_' + tipo; return m;
}
export function materialesPiezas(o = {}) {
  const U = { uMoj: o.comparte ? o.comparte.U.uMoj : { value: 0 }, uRojo: { value: 0 } }, C = x => new THREE.Color(x), P = new Map();
  const pint = color => { const k = C(color).getHex(); if (!P.has(k)) P.set(k, material('pint', C(color), U, P.size * 1.7)); return P.get(k); };
  return { U, fund: material('fund', C(0xaeaba4), U), meca: material('meca', C(0xbdbab3), U, 2.2), storz: material('storz', C(0xb2b5ba), U, 5.1), goma: material('goma', C(0x121214), U), lona: material('lona', C(0x2a2a2c), U), acero: material('acero', C(0xa9a8a4), U), gris: material('fund', C(0x53565b), U, 3.3), negro: material('goma', C(0x1b1c1f), U, 7), pint, rojo: pint(0xa8180f), amar: pint(0xd99a0a) };
}

// ------------------------------------------------------------------ RACOR con su espiga, su banda de color y la manguera atada con alambre
const _cache = new Map();
export function racor(MT, d, tipo = 'bcn', o = {}) {
  const m = MED[d], s = m.esc[tipo], zb = -FONDO * s, r = 0.0345 * s, q = m.banda, rm = m.rMang + 0.0014, zf = zb - q, fin = m.fin[tipo], B = o.banda ?? 0xb3190f, G = new THREE.Group(), gira = new THREE.Group(), cola = new THREE.Group(); G.name = `racor_${tipo}_${d}`; G.add(gira, cola);
  if (!_cache.has(MT)) _cache.set(MT, new Map()); const K = _cache.get(MT), k = tipo + d;
  if (!K.has(k)) { const a = new Lote(), b = new Lote(), e = 0.0011 * Math.sqrt(s);
    cabeza(a, MT, tipo, T4(0, 0, 0, s));
    b.add(torno([[r * 0.8, zf - 0.004], [r - e, zb + 0.0005, 0, 0.6], [r, zb - 0.0005, e], [r, zb - 0.0030, 0.0006], [r - 0.0009, zb - 0.0036, 0, 0.8]], 48), MT.meca);
    b.add(torno([[r - 0.0009, zb - 0.0035, 0, 0.8], [r - 0.0003, zb - 0.0042, 0.0005], [r - 0.0003, zf + 0.0042, 0.0005], [r - 0.0009, zf + 0.0035, 0, 0.8]], 48), 'banda');
    b.add(torno([[r - 0.0009, zf + 0.0036, 0, 0.8], [r, zf + 0.0030, 0.0006], [r, zf + 0.0006, e], [r * 0.93, zf - 0.0010, 0.001], [rm * 0.8, zf - 0.0014, 0, 0.5]], 48), MT.meca);
    // manguito de lona sobre la espiga, con la cintura que hacen las vueltas de alambre
    const z1 = zf - 0.0012, L1 = z1 - fin, zs = [0.30, 0.68], nV = 5, da = 0.0011 * Math.sqrt(s), w = nV * da * 1.95, P = [[rm * 0.7, z1, 0, 0.3], [rm * 0.97, z1 - 0.0002, 0.001, 0.5]];
    for (let i = 1; i <= 26; i++) { const u = i / 27, z = z1 - L1 * u; let e2 = 0; for (const c of zs) e2 = Math.max(e2, 1 - cl((Math.abs(z - (z1 - L1 * c)) - w / 2) / 0.004)); P.push([rm + 0.0007 * Math.sin(u * 19 + d) - 0.0018 * e2 * e2 * (3 - 2 * e2), z, 0, 1 - 0.35 * e2]); }
    P.push([rm, fin + 0.0006, 0.0008], [m.rMang * 0.93, fin, 0, 0.4]); b.add(torno(P, 48, 70), MT.lona); b.add(new THREE.CircleGeometry(m.rMang * 0.96, 32).rotateY(Math.PI).translate(0, 0, fin + 0.0015), MT.goma, 0, null, 0.2);
    for (const c of zs) { const zc = z1 - L1 * c, pts = [], N = nV * 26, ra = rm - 0.0012 + da * 0.6; for (let i = 0; i <= N; i++) { const a2 = i / 26 * TAU; pts.push(V(Math.cos(a2) * ra, Math.sin(a2) * ra, zc + w / 2 - w * i / N)); } b.add(tubo(pts, da, N, 6), MT.acero, 0.3);
      const T = []; for (let i = 0; i <= 12; i++) { const a2 = i * 1.1; T.push(V(Math.cos(a2) * da * 0.9 + 0.5 * i * da, ra + da * 1.2 + Math.sin(a2) * da * 0.7 + 0.0002 * i, zc + w * 0.5 - i * da * 1.2)); } b.add(tubo(T, da * 0.8, 30, 5), MT.acero, 0.3); }   // la coleta retorcida
    const g1 = a.monta(new THREE.Group()), g2 = b.monta(new THREE.Group()), T = new THREE.Group(); T.add(g1, g2); K.set(k, [g1, g2, posa(T)]); }
  const [ga, gb, ap] = K.get(k); for (const [src, dst] of [[ga, gira], [gb, cola]]) for (const x of src.children) { const y = new THREE.Mesh(x.geometry, x.material === 'banda' ? MT.pint(B) : x.material); y.castShadow = y.receiveShadow = true; dst.add(y); }
  // gira: la cabeza sola (se puede girar sin retorcer la manguera: girar «g» alrededor del eje de A es gira.rotation.z = −g)
  G.userData = { fin, gira, cola, d, tipo, rMang: m.rMang, bocas: [boca(V(0, 0, 0), V(0, 0, 1), d, tipo, V(1, 0, 0))], suelo: ap.suelo, reposo: { ...ap.reposo } }; return G;
}

// ------------------------------------------------------------------ REDUCCIÓN 70 → 45
export function makeReduccion(MT) {
  const G = new THREE.Group(), L = new Lote(), { z70, z45 } = MED.reduccion, s = MED[70].esc.bcn, za = z70 + FONDO * s, zb = z45 - FONDO; G.name = 'reduccion';
  cabeza(L, MT, 'bcn', T4(0, 0, z70).multiply(RY(Math.PI)).scale(V(s, s, s))); cabeza(L, MT, 'bcn', T4(0, 0, z45));
  const c0 = [za + 0.0065, 0.0512], c1 = [zb - 0.0070, 0.0350];             // el cono: de r 51 a r 35 mm
  L.add(torno([[0.030, zb + 0.002, 0, 0.6], [0.0325, zb + 0.0010, 0, 0.7], [0.0335, zb - 0.0030, 0.002, 0.8], [c1[1], c1[0], 0.004], [c0[1], c0[0], 0.004], [0.0500, za + 0.0010, 0.002, 0.8], [0.0455, za - 0.001, 0, 0.6]], 64, 60), MT.fund);
  const rc = z => mx(c0[1], c1[1], (z - c0[0]) / (c1[0] - c0[0])), zm = (c0[0] + c1[0]) / 2;
  for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * D2R, P = []; for (let k = 0; k <= 8; k++) { const z = mx(c0[0] - 0.002, c1[0] + 0.003, k / 8); const h = rc(z) - 0.0016 - 0.0030 * Math.pow(Math.abs(k / 4 - 1), 6); P.push(V(Math.cos(a) * h, Math.sin(a) * h, z)); } L.add(tubo(P, 0.0034, 20, 12), MT.fund, 0.35); }   // nervios
  // la marca del molde, una por cada media caja (±X), derecha se mire desde donde se mire y con cada cifra junto a su boca
  for (const w of [1, -1]) { const S = z0 => (u, v) => { const z = z0 + w * u, r = rc(z) - 0.0001, a = (w > 0 ? Math.PI : 0) - w * v / r; return V(Math.cos(a) * r, Math.sin(a) * r, z); }; cifras(L, MT.fund, '70', 0.0125, 0.0010, S(zm - 0.0118)); cifras(L, MT.fund, '-', 0.0080, 0.0010, S(zm + 0.0014)); cifras(L, MT.fund, '45', 0.0095, 0.0009, S(zm + 0.0122)); }
  L.monta(G); G.userData = { bocas: [boca(V(0, 0, z70), V(0, 0, -1), 70, 'bcn', V(-1, 0, 0)), boca(V(0, 0, z45), V(0, 0, 1), 45, 'bcn', V(1, 0, 0))], ...posa(G) }; return G;
}

// ------------------------------------------------------------------ ADAPTADOR Barcelona 45 – Storz 45
export function makeAdaptador(MT) {
  const G = new THREE.Group(), L = new Lote(), { zBcn, zStorz } = MED.adaptador, za = zBcn + FONDO, zb = zStorz - FONDO, zm = (za + zb) / 2; G.name = 'adaptador';
  cabeza(L, MT, 'bcn', T4(0, 0, zBcn).multiply(RY(Math.PI))); cabeza(L, MT, 'storz', T4(0, 0, zStorz));
  L.add(torno([[0.030, zb + 0.002, 0, 0.6], [0.0325, zb + 0.001, 0, 0.6], [0.0335, zb - 0.002, 0.0015, 0.8], [0.0365, zb - 0.0045, 0.0015], [0.0365, za + 0.0045, 0.0015], [0.0335, za + 0.002, 0.0015, 0.8], [0.0325, za - 0.001, 0, 0.6], [0.030, za - 0.002, 0, 0.6]], 56, 60), MT.fund);
  for (let i = 0; i < 6; i++) L.add(garfio(caja(0.0345, 0.0415, zm - 0.0082, zm + 0.0082, 0.0020), (i * 60 + 30) * D2R, 8 * D2R, 0.0022, 0.6), MT.fund);   // tacos para la llave
  L.monta(G); G.userData = { bocas: [boca(V(0, 0, zBcn), V(0, 0, -1), 45, 'bcn', V(-1, 0, 0)), boca(V(0, 0, zStorz), V(0, 0, 1), 45, 'storz', V(1, 0, 0))], ...posa(G) }; return G;
}

// ------------------------------------------------------------------ BIFURCACIÓN 45 → 25 + 25 con dos llaves de bola. i = 0: la de +X (roja); i = 1: la de −X (amarilla)
export function makeBifurcacion(MT) {
  const G = new THREE.Group(), L = new Lote(), B = MED.bifurcacion, sA = Math.sin(B.angulo), cA = Math.cos(B.angulo), s = MED[25].esc.storz, fi = B.salida - FONDO * s, en = B.zEntrada + FONDO; G.name = 'bifurcacion';
  const R = l => [sA * l, 0, cA * l], P1 = R(fi + 0.001), PV = R(B.llave), a0 = R(-0.004), y0 = B.suelo + 0.0021;                  // las patas, tras suavizar las uniones, acaban en B.suelo
  const f = (x0, y, z) => { const x = Math.abs(x0); let d = dCil(x, y, z, [0, 0, en - 0.001], [0, 0, 0.004], 0.0325, 0.001);
    d = sU(d, dCap(x, y, z, [0, 0, -0.006], [0, 0, 0.026], 0.0335, 0.029), 0.012); d = sU(d, dCil(x, y, z, a0, P1, 0.0209, 0.001), 0.016);
    d = sU(d, dCil(x, y, z, R(B.llave - 0.0215), R(B.llave + 0.0215), 0.0262, 0.005), 0.007); d = sU(d, dCil(x, y, z, [PV[0], 0, PV[2]], [PV[0], 0.0385, PV[2]], 0.0128, 0.001), 0.012);
    d = sU(d, dCaja(x, y, z, [0, 0, 0.066], [0.026, 0.0042, 0.034], 0.003), 0.010);                                     // la membrana entre los dos brazos
    d = sU(d, dCap(x, y, z, [PV[0], -0.012, PV[2]], [PV[0] + 0.004, y0 + 0.006, PV[2] - 0.004], 0.0085, 0.0062), 0.012); d = sU(d, dCil(x, y, z, [PV[0] + 0.004, y0, PV[2] - 0.004], [PV[0] + 0.004, y0 + 0.0062, PV[2] - 0.004], 0.0150, 0.002), 0.008);   // las patas
    return sU(d, dCil(x, y, z, [0, 0, en + 0.0045], [0, 0, en + 0.0115], 0.0362, 0.002), 0.004); };
  L.add(fundido(f, [-0.092, y0 - 0.006, en - 0.006], [0.092, 0.047, 0.150], 0.0025), MT.fund);
  cabeza(L, MT, 'storz', T4(0, 0, B.zEntrada).multiply(RY(Math.PI)));
  cifras(L, MT.fund, '45', 0.013, 0.0010, (u, v) => { const r = 0.0326, a = Math.PI / 2 - u / r; return V(Math.cos(a) * r, Math.sin(a) * r, -0.018 - v); });
  const GI = [], bocas = [boca(V(0, 0, B.zEntrada), V(0, 0, -1), 45, 'storz', V(-1, 0, 0))];
  [1, -1].forEach((sx, i) => { const an = sx * B.angulo, dir = V(Math.sin(an), 0, cA), M = RY(an), pv = V(sx * PV[0], 0, PV[2]), Mv = T4(pv.x, 0, pv.z).multiply(M);
    cabeza(L, MT, 'storz', M.clone().multiply(T4(0, 0, B.salida, s))); bocas.push(boca(dir.clone().multiplyScalar(B.salida), dir.clone(), 25, 'storz', V(Math.cos(an), 0, -Math.sin(an))));
    L.add(torno([[0, 0.0402], [0.0174, 0.0402, 0.0014], [0.0174, 0.0338, 0.0014], [0.0118, 0.0330, 0, 0.35]], 44).rotateX(-Math.PI / 2), MT.fund, 0, Mv);   // el platillo, torneado
    for (let b = 0; b < 4; b++) { const a = (45 + b * 90) * D2R; L.add(cil(0.0024, 0.0024, 0.0026, 0.0412, 6).translate(Math.cos(a) * 0.0138, 0, Math.sin(a) * 0.0138), MT.acero, 0.4, Mv); }
    // el MANERAL: chapa doblada, pintada, con su funda gorda en la mano; gira con la bola
    const g = new THREE.Group(), l = new Lote(), y = B.yManeral, PT = i ? MT.amar : MT.rojo; g.position.copy(pv);
    l.add(cil(0.0074, 0.0070, 0.006, 0.0430, 18), MT.acero, 0.3); l.add(cil(0.0052, 0.0052, 0.012, 0.050), MT.acero, 0.3); l.add(cil(0.0082, 0.0082, 0.0055, 0.0562, 6), MT.acero, 0.6); l.add(cil(0.0044, 0.0040, 0.003, 0.0598, 12), MT.acero, 0.6);
    l.add(pletina([[-0.0130, 0.0505], [0.0220, 0.0505, 0.007], [0.0400, y, 0.009], [B.manetaLargo - 0.004, y]], 0.0225, 0.0052, 0.0016), PT); l.add(pletina([[0.0520, y], [0.0850, y + 0.0002], [B.manetaLargo, y]], 0.0275, 0.0125, 0.0052), PT);
    l.monta(g); G.add(g); GI.push([g, an, sx]); });
  L.luz([[PV[0], 0.058, PV[2], 0.012], [-PV[0], 0.058, PV[2], 0.012]]); L.monta(G);
  const llave = (i, k) => { const [g, an, sx] = GI[i]; g.rotation.y = an + sx * (1 - cl(k)) * Math.PI / 2; }; llave(0, 0); llave(1, 0);
  G.userData = { bocas, llave, manerales: GI.map(q => q[0]), ...posa(G), valvulas: [V(PV[0], 0.05, PV[2]), V(-PV[0], 0.05, PV[2])] }; return G;
}

// ------------------------------------------------------------------ LANZA de 25 con empuñadura de pistola
export function makeLanza(MT) {
  const G = new THREE.Group(), L = new Lote(), { zCola, zPunta } = MED.lanza, s = MED[25].esc.storz, z0 = zCola + FONDO * s; G.name = 'lanza';
  cabeza(L, MT, 'storz', T4(0, 0, zCola).multiply(RY(Math.PI)).scale(V(s, s, s)));
  const f = (x, y, z) => { let d = dCil(x, y, z, [0, 0, z0 - 0.001], [0, 0, 0.078], 0.0185, 0.001); d = sU(d, dCil(x, y, z, [0, 0, -0.027], [0, 0, 0.027], 0.0265, 0.006), 0.010); d = sU(d, dCil(x, y, z, [-0.0305, 0, 0], [0.0305, 0, 0], 0.0125, 0.002), 0.006); d = sU(d, dCil(x, y, z, [0, 0, z0 + 0.004], [0, 0, z0 + 0.012], 0.0212, 0.002), 0.003);
    return sU(d, dCaja(x, y, z, [0, -0.026, -0.022], [0.0125, 0.008, 0.024], 0.004), 0.007); };
  L.add(fundido(f, [-0.036, -0.042, z0 - 0.006], [0.036, 0.033, 0.084], 0.0022), MT.gris);
  const fg = (x, y, z) => { const k = cl((-0.03 - y) / 0.092), zc = mx(-0.0235, -0.0500, k) - 0.004 * Math.sin(k * Math.PI), on = 0.0016 * Math.sin((y + 0.03) * TAU / 0.0215) * cl(k * 8) * cl((1 - k) * 8) * cl((z - zc) / 0.012), a = 0.0145 - 0.0012 * k, b = 0.0195 + 0.002 * k + on, d = Math.max((Math.hypot(x / a, (z - zc) / b) - 1) * a * 0.95, y + 0.029, -0.1265 - y); return sU(d, dCaja(x, y, z, [0, -0.1235, -0.0515], [0.0165, 0.0045, 0.0245], 0.004), 0.006); };
  L.add(fundido(fg, [-0.022, -0.133, -0.082], [0.022, -0.024, 0.004], 0.0022, 0.008), MT.negro);
  // cañón, aro selector con moleta y la boquilla de goma con sus dientes
  L.add(torno([[0.0100, 0.150], [0.0205, 0.150, 0.001], [0.0205, 0.112, 0.001], [0.0225, 0.108, 0.001], [0.0225, 0.080, 0.001], [0.0180, 0.076]], 44), MT.meca); L.add(torno([[0.0205, 0.1200], [0.0212, 0.1198, 0.0004], [0.0212, 0.1130, 0.0004], [0.0205, 0.1128]], 40), MT.rojo);
  L.add(torno([[0.0200, 0.182], [0.0268, 0.182, 0.0018], [0.0268, 0.136, 0.0018], [0.0200, 0.134, 0, 0.5]], 44), MT.negro); for (let i = 0; i < 18; i++) L.add(garfio(caja(0.0255, 0.0290, 0.1395, 0.1785, 0.0010), i * TAU / 18, 4.6 * D2R, 0.0012, 0.5), MT.negro);
  L.add(torno([[0.0000, 0.206, 0, 0.1], [0.0140, 0.206, 0, 0.1], [0.0185, 0.2290, 0.001, 0.7], [0.0215, zPunta - 0.004, 0.001], [0.0290, zPunta - 0.004, 0.002], [0.0312, zPunta - 0.012, 0.003], [0.0312, 0.205, 0.003], [0.0262, 0.190, 0.002], [0.0222, 0.181, 0, 0.5]], 48), MT.goma); for (let i = 0; i < 12; i++) L.add(garfio(caja(0.0225, 0.0300, zPunta - 0.010, zPunta, 0.0014), i * TAU / 12, 8.5 * D2R, 0.0014, 0.5), MT.goma);
  L.add(torno([[0, 0.2200], [0.0085, 0.2200, 0.001], [0.0085, 0.205]], 24), MT.meca, 0, null, 0.6);
  // palanca de apertura (asa en U): 0 = cerrada (hacia delante), 1 = abierta (hacia atrás)
  const g = new THREE.Group(), l = new Lote(), x = 0.0335; for (const sx of [-1, 1]) { l.add(pletina([[-0.010, 0], [0.030, 0], [0.056, 0]], 0.017, 0.0050, 0.0015).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(sx * x, 0, 0), MT.gris); l.add(cil(0.0058, 0.0058, 0.004, 0, 6).rotateZ(Math.PI / 2).translate(sx * (x + 0.0036), 0, 0), MT.acero, 0.6); }
  l.add(tubo([V(-x, 0.050, 0), V(-x, 0.060, 0), V(-x + 0.006, 0.0685, 0), V(-x + 0.015, 0.0700, 0), V(x - 0.015, 0.0700, 0), V(x - 0.006, 0.0685, 0), V(x, 0.060, 0), V(x, 0.050, 0)], 0.0062, 44, 14), MT.negro, 0.3); l.monta(g); G.add(g);
  L.luz([[0, 0, 0, 0.018], [0, -0.03, -0.022, 0.012]]); L.monta(G);
  const palanca = k => { g.rotation.x = mx(0.75, -0.80, cl(k)); }; palanca(0);
  G.userData = { bocas: [boca(V(0, 0, zCola), V(0, 0, -1), 25, 'storz', V(-1, 0, 0))], punta: V(0, 0, zPunta), cola: V(0, 0, zCola), grip: V(0, -0.075, -0.037), delante: V(0, 0, 1), palanca, ...posa(G), reposo: posa(G, 80 * D2R).reposo }; return G;   // suelta en el suelo, tumbada de lado
}

// ------------------------------------------------------------------ montaje: la boca i de «o» (en sus coordenadas) contra la boca A (en las del padre de «o»)
export function bocaEn(o, i = 0) { o.updateMatrix(); const b = o.userData.bocas[i], q = o.quaternion; return { ...b, p: b.p.clone().applyMatrix4(o.matrix), d: b.d.clone().applyQuaternion(q), ref: b.ref.clone().applyQuaternion(q) }; }
export function enfrenta(o, i, A, giro = 0, sep = 0) {
  const b = o.userData.bocas[i], g = ENG[b.tipo].base + giro, ya = A.d.clone().cross(A.ref), Z = A.d.clone().negate(), X = A.ref.clone().multiplyScalar(Math.cos(g)).addScaledVector(ya, Math.sin(g)), M1 = new THREE.Matrix4().makeBasis(X, Z.clone().cross(X), Z), M0 = new THREE.Matrix4().makeBasis(b.ref, b.d.clone().cross(b.ref), b.d);
  o.quaternion.setFromRotationMatrix(M1.multiply(M0.transpose())); o.position.copy(b.p).applyQuaternion(o.quaternion).negate().add(A.p).addScaledVector(A.d, sep); o.updateMatrix(); return o;
}
