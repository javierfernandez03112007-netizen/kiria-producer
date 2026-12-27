// LAS PIEZAS de la tubería (geometrías fundidas por material): bridas con sus tornillos, abrazaderas del vidrio, soportes, la columna del hidrante y la manguera al camión. Las usa solo tubo.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const SEP = -0.385;                                       // fase de las bridas y de la textura: una junta en SEP + 6k (la primera, soldada a la reducción roja de la columna)
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
// revolución alrededor de Y con cantos vivos donde el perfil dobla más de 32°. perfil = [[radio, altura], …]; uv en metros / esc
export function torno(p, n = 32, esc = 0.5, a0 = 0, a1 = 2 * PI) {
  const P = [], N = [], U = [], I = [], sg = []; for (let i = 0; i < p.length - 1; i++) { const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dy) || 1; sg.push([dy / l, -dx / l]); }
  const une = (a, b) => (a && b && a[0] * b[0] + a[1] * b[1] > 0.85 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : null); let largo = 0;
  for (let i = 0; i < sg.length; i++) {
    const A = p[i], B = p[i + 1], na = une(sg[i - 1], sg[i]) || sg[i], nb = une(sg[i], sg[i + 1]) || sg[i], b0 = P.length / 3, L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    for (const [q, m, s] of [[A, na, largo], [B, nb, largo + L]]) for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n, c = Math.cos(a), z = Math.sin(a), l = Math.hypot(m[0], m[1]); P.push(q[0] * c, q[1], q[0] * z); N.push(m[0] * c / l, m[1] / l, m[0] * z / l); U.push(a * Math.max(0.03, Math.max(A[0], B[0])) / esc, s / esc); }
    for (let j = 0; j < n; j++) { const a = b0 + j, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } largo += L;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const plano = g => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; }, funde = a => mergeGeometries(a.map(g => (g.index ? g.toNonIndexed() : g)).map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }));
const pon = (g, x, y, z) => g.translate(x, y, z), aX = g => g.rotateZ(-PI / 2), aZ = g => g.rotateX(PI / 2);                         // el eje Y pasa a +X · a +Z
const hexa = (r, h, a = 0) => plano(new THREE.CylinderGeometry(r, r, h, 6).rotateY(a)), caja = (x, y, z, r = 0.004) => new RoundedBoxGeometry(x, y, z, 2, r);

// ------------------------------------------------------------------ brida doble con junta y ocho tornillos (eje X, centrada en 0)
export function brida(T, r, cerca, mB, mT) {
  const n = cerca ? 56 : 9, R = 0.165, e = 0.022, cu = aX(torno(!cerca ? [[r, -0.03], [R, -0.022], [R, 0.022], [r, 0.03]] : [[r, -0.085], [r + 0.012, -0.055], [r + 0.022, -e - 0.003], [R - 0.004, -e - 0.003], [R, -e + 0.001], [R, -0.004], [R - 0.003, -0.0022], [R - 0.012, -0.002], [R - 0.012, 0.002], [R - 0.003, 0.0022], [R, 0.004], [R, e - 0.001], [R - 0.004, e + 0.003], [r + 0.022, e + 0.003], [r + 0.012, 0.055], [r, 0.085]], n));
  if (!cerca) return [[cu, mB]];
  const t = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4, y = Math.cos(a) * 0.143, z = Math.sin(a) * 0.143; for (const s of [-1, 1]) { t.push(pon(aX(torno([[0, 0.028 * s], [0.0155, 0.028 * s], [0.0155, 0.025 * s], [0, 0.025 * s]].sort((p, q) => q[1] - p[1] || p[0] - q[0]), 12)), 0, y, z)); t.push(pon(aX(hexa(0.0125, 0.012, i * 0.7 + s)), 0.034 * s, y, z)); } t.push(pon(aX(new THREE.CylinderGeometry(0.0068, 0.0068, 0.106, 8)), -0.004 + 0.006 * Math.sin(i * 5), y, z)); }
  return [[cu, mB], [funde(t), mT]];
}
// ------------------------------------------------------------------ abrazadera fina de acero para el vidrio
export function abrazadera(T, r, m) {
  const g = [aX(torno([[r + 0.0005, -0.016], [r + 0.0035, -0.016], [r + 0.0045, -0.012], [r + 0.0035, -0.008], [r + 0.0035, 0.008], [r + 0.0045, 0.012], [r + 0.0035, 0.016], [r + 0.0005, 0.016]], 48))];
  g.push(pon(caja(0.03, 0.03, 0.007, 0.002), 0, 0.045, r + 0.012), pon(caja(0.03, 0.03, 0.007, 0.002), 0, 0.045, r + 0.026), pon(aZ(new THREE.CylinderGeometry(0.0042, 0.0042, 0.05, 8)), 0, 0.045, r + 0.02), pon(aZ(hexa(0.008, 0.007)), 0, 0.045, r + 0.034)); return [[funde(g), m]];
}
// ------------------------------------------------------------------ soporte: dado de hormigón, placa con pernos, perfil en H, cuna y abarcón (y = 0 en el suelo)
export function soporte(T, U, cerca, m) {
  const y1 = U.alto - U.r - 0.035, yb = 0.16;
  const h = cerca ? caja(0.34, 0.46, 0.38, 0.018) : new THREE.BoxGeometry(0.34, 0.46, 0.38); pon(h, 0, yb - 0.23, 0); { const p = h.attributes.position, n = h.attributes.normal, u = h.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); u.setXY(i, (ax > 0.6 ? p.getZ(i) : p.getX(i)) / 0.9, (ay > 0.6 ? p.getZ(i) : p.getY(i)) / 0.9); } }
  const H = y1 - yb, my = yb + H / 2, pf = [];
  if (!cerca) { pf.push(pon(new THREE.BoxGeometry(0.09, H, 0.09), 0, my, 0)); return [[h, m.horm], [funde(pf), m.perfil]]; }
  pf.push(pon(new THREE.BoxGeometry(0.1, H, 0.007), 0, my, 0.0465), pon(new THREE.BoxGeometry(0.1, H, 0.007), 0, my, -0.0465), pon(new THREE.BoxGeometry(0.006, H, 0.09), 0, my, 0), pon(caja(0.22, 0.012, 0.22, 0.003), 0, yb + 0.006, 0), pon(caja(0.16, 0.01, 0.2, 0.003), 0, y1 + 0.004, 0));
  const cu = []; for (const x of [-0.07, 0.07]) { const s = new THREE.Shape(); s.moveTo(-0.095, -0.028); s.lineTo(0.095, -0.028); for (let i = 0; i <= 14; i++) { const a = -0.9 + 1.8 * i / 14; s.lineTo(Math.sin(-a) * (U.r + 0.002), U.r - Math.cos(a) * (U.r + 0.002) + 0.001); } const q = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }).rotateY(PI / 2); cu.push(pon(q, x - 0.004, U.alto - U.r, 0)); } pf.push(...cu);
  const t = []; for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) t.push(pon(hexa(0.011, 0.012, x * 40 + z), x, yb + 0.019, z), pon(new THREE.CylinderGeometry(0.006, 0.006, 0.034, 8), x, yb + 0.024, z));
  const ab = new THREE.TorusGeometry(U.r + 0.006, 0.0055, 8, 28, PI).rotateY(PI / 2); t.push(pon(ab, 0, U.alto, 0)); for (const s of [-1, 1]) t.push(pon(new THREE.CylinderGeometry(0.0055, 0.0055, U.r + 0.06, 8), 0, U.alto - (U.r + 0.06) / 2, s * (U.r + 0.006)), pon(hexa(0.0105, 0.01, s), 0, y1 - 0.008, s * (U.r + 0.006)), pon(hexa(0.0105, 0.01, s), 0, y1 + 0.015, s * (U.r + 0.006)));
  return [[h, m.horm], [funde(pf), m.perfil], [funde(t), m.torn]];
}
// ------------------------------------------------------------------ EL VIADUCTO: los soportes de la bajada, cada uno de su altura. Bajos: el de siempre, alargado, cada 6 m. Altos (más de 3,2 m): caballete esbelto en A con travesaños, cada 42 m, con un dado en cada pie, a la altura del suelo de ese pie
export function viaducto(T, U, xs, yT, hT, m) {
  const ho = [], pe = [], to = [], viga = (a, b, w) => { const d = b.clone().sub(a), l = d.length(); return new THREE.BoxGeometry(w, l, w).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }; let ult = -99;
  for (const x of xs) {
    const y = yT(x), g0 = hT(x, 0), H = y - g0;
    if (H < 3.2) { const q = soporte(T, { ...U, alto: H }, x < 26, m); [ho, pe, to].forEach((a, i) => { if (q[i]) a.push(pon(q[i][0], x, g0, 0)); }); continue; }
    if (x - ult < 41.9) continue; ult = x; const yc = y - U.r - 0.10, w = 0.16 + 0.004 * H, zb = 0.28 + 0.055 * H, P = s => { const g = hT(x, s * zb); return [V(x, yc, s * 0.16), V(x, g + 0.25, s * zb)]; }, A = P(-1), B = P(1), en = (Q, k) => Q[0].clone().lerp(Q[1], k), n = Math.max(1, Math.round(H / 9));
    pe.push(viga(...A, w), viga(...B, w), pon(new THREE.BoxGeometry(0.30, 0.12, 0.62), x, yc + 0.04, 0)); for (let i = 1; i <= n; i++) { const k = i / (n + 0.35); pe.push(viga(en(A, k), en(B, k), w * 0.62)); }
    for (const s of [-1, 1]) ho.push(pon(new THREE.BoxGeometry(0.8, 0.9, 0.8), x, hT(x, s * zb) - 0.15, s * zb));
  }
  return [[funde(ho), m.horm], [funde(pe), m.perfil], [funde(to), m.torn]];
}
// racor Barcelona (eje Y, de y = 0 hacia arriba, largo l): cuerpo, garganta y dos patillas en cuña
const racor = (r, l = 0.052, a = 0) => { const g = [torno([[r - 0.006, 0], [r + 0.012, 0.0], [r + 0.015, 0.003], [r + 0.015, 0.015], [r + 0.011, 0.019], [r + 0.011, 0.026], [r + 0.005, 0.030], [r + 0.004, l - 0.004], [r - 0.002, l]].reverse().map(q => [q[0], l - q[1]]), 40)]; for (const s of [0, PI]) { const q = torno([[r + 0.010, 0.002], [r + 0.024, 0.002], [r + 0.025, 0.004], [r + 0.025, 0.015], [r + 0.022, 0.018], [r + 0.010, 0.018]], 14, 0.5, a + s - 0.42, a + s + 0.42); g.push(pon(q, 0, l - 0.02, 0)); for (const e of [-0.42, 0.42]) { const c = caja(0.015, 0.016, 0.004, 0.001); c.translate(r + 0.0172, l - 0.010, 0).rotateY(-(a + s + e)); g.push(c); } } return g; };

// ------------------------------------------------------------------ LA COLUMNA DEL HIDRANTE: esbelta (Ø 14 cm), con la T a la altura del tubo, volante plano arriba (por debajo del lomo, para no tapar su mano), dos bocas con tapón y cadenilla y, delante, la del racor
export function columna(T, SIT, m, X0) {
  const { HIDRANTE: H, TUBO: U } = SIT, x = H.x, YT = 0.965, ro = [], ne = [], al = [], zi = [], ho = [];
  ro.push(pon(torno([[0.155, 0.045], [0.155, 0.068], [0.150, 0.073], [0.104, 0.075], [0.088, 0.105], [0.079, 0.16], [0.0745, 0.26], [0.070, 0.40], [0.070, 0.455], [0.078, 0.462], [0.080, 0.470], [0.080, 0.482], [0.078, 0.490], [0.070, 0.497], [0.070, 0.80], [0.077, 0.806], [0.079, 0.813], [0.079, 0.825], [0.077, 0.832], [0.071, 0.838], [0.074, 0.880], [0.080, 0.925], [0.082, YT], [0.080, YT + 0.03], [0.072, YT + 0.056], [0.066, YT + 0.066], [0.066, YT + 0.078], [0.062, YT + 0.082], [0.040, YT + 0.086], [0.030, YT + 0.092], [0.024, YT + 0.105], [0.0, YT + 0.106]], 48), x, 0, 0));
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.3; zi.push(pon(hexa(0.0115, 0.012, i), x + Math.cos(a) * 0.13, 0.081, Math.sin(a) * 0.13)); } for (let i = 0; i < 6; i++) { const a = i * PI / 3; zi.push(pon(hexa(0.0065, 0.008, i), x + Math.cos(a) * 0.052, YT + 0.088, Math.sin(a) * 0.052)); }
  ho.push(pon(torno([[0.0, 0.048], [0.21, 0.046], [0.225, 0.036], [0.235, -0.1]].reverse(), 40, 0.9), x, 0, 0));
  // la T hacia el tubo: brida pequeña y reducción excéntrica soldada al tubo
  ro.push(pon(aX(torno([[0.118, -0.054], [0.120, -0.052], [0.120, -0.038], [0.117, -0.0365]].concat([[0.108, -0.036]]), 48)), x + 0.13, YT, 0), pon(aX(torno([[0.060, 0.03], [0.066, 0.05], [0.070, 0.076], [0.117, 0.076]], 40)), x, YT, 0), pon(aX(torno([[0.108, 0.097], [0.117, 0.0975], [0.120, 0.099], [0.120, 0.113], [0.117, 0.115], [0.074, 0.115]], 48)), x, YT, 0));
  { const L = X0 - 0.002 - (x + 0.112), k = 24, n = 48, P = [], Q = [], U2 = [], I = []; for (let i = 0; i <= k; i++) { const u = i / k, s = u * u * (3 - 2 * u), r = 0.074 + (U.r - 0.074) * s, yc = YT + (U.alto - YT) * s, dr = (U.r - 0.074) * 6 * u * (1 - u) / L; for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI + PI, c = Math.cos(a), z = Math.sin(a), l = Math.hypot(1, dr); P.push(x + 0.112 + L * u, yc + r * c, r * z); Q.push(-dr / l, c / l, z / l); U2.push(u * L / 0.5, a * 0.1 / 0.5); } } for (let i = 0; i < k; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.setIndex(I); ro.push(g); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4, y = YT + Math.cos(a) * 0.098, z = Math.sin(a) * 0.098; zi.push(pon(aX(hexa(0.0095, 0.009, i)), x + 0.0712, y, z), pon(aX(hexa(0.0095, 0.009, i * 2)), x + 0.1195, y, z), pon(aX(new THREE.CylinderGeometry(0.0052, 0.0052, 0.07, 8)), x + 0.096, y, z)); }
  zi.push(pon(aX(new THREE.TorusGeometry(U.r + 0.0008, 0.0042, 8, 48).rotateX(PI / 2)), X0 - 0.001, U.alto, 0));                                                                              // el cordón de soldadura
  // el volante: aro, cuatro radios curvados, cubo y tuerca
  const yv = YT + 0.128; ne.push(pon(new THREE.TorusGeometry(0.088, 0.0078, 10, 44).rotateX(PI / 2), x, yv, 0), pon(torno([[0.0, 0.012], [0.017, 0.011], [0.020, 0.006], [0.020, -0.010], [0.015, -0.014], [0, -0.0145]].reverse(), 20), x, yv - 0.004, 0)); zi.push(pon(new THREE.CylinderGeometry(0.0085, 0.0085, 0.05, 12), x, yv - 0.012, 0), pon(hexa(0.0125, 0.009, 0.4), x, yv + 0.0125, 0));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.55, c = Math.cos(a), s = Math.sin(a), q = new THREE.QuadraticBezierCurve3(V(x + c * 0.015, yv - 0.004, s * 0.015), V(x + c * 0.05, yv - 0.014, s * 0.05), V(x + c * 0.086, yv, s * 0.086)); ne.push(new THREE.TubeGeometry(q, 8, 0.0062, 8)); }
  // dos bocas a los lados, con tapón de racor y cadenilla
  const yb = 0.715, cad = []; for (const s of [-1, 1]) {
    const pz = g => (s > 0 ? aZ(g) : g.rotateX(-PI / 2)); ro.push(pon(pz(torno([[0.050, 0.03], [0.044, 0.075], [0.044, 0.092], [0.052, 0.095], [0.052, 0.104], [0.040, 0.105]].map(q => q), 32)), x, yb, 0));
    for (const g of racor(0.035, 0.050, 0.5 + s * 0.4)) al.push(pon(pz(g), x, yb, 0.090 * s)); al.push(pon(pz(torno([[0.050, 0.046], [0.050, 0.056], [0.046, 0.060], [0.020, 0.062], [0.017, 0.072], [0.013, 0.074], [0.0, 0.074]], 32)), x, yb, 0.090 * s));
    const a = V(x - 0.012, yb - 0.004, s * 0.166), b = V(x - 0.052, yb + 0.105, s * 0.048), n = 17; let pr = null; for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= 0.17 * u * (1 - u) * 1.5 * (1 - 0.35 * u); p.x -= 0.10 * u * (1 - u); if (pr) { const d = p.clone().sub(pr), g = new THREE.TorusGeometry(0.0050, 0.0013, 5, 10).scale(1.55, 1, 1), M = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 * PI / 2 + 0.3))); g.applyMatrix4(M); cad.push(g.translate((p.x + pr.x) / 2, (p.y + pr.y) / 2, (p.z + pr.z) / 2)); } pr = p; }
  }
  // la boca de delante, con el racor de la manguera
  const bx = g => g.rotateZ(PI / 2); ro.push(pon(bx(torno([[0.056, 0.03], [0.049, 0.08], [0.049, 0.095], [0.058, 0.098], [0.058, 0.108], [0.044, 0.109]], 36)), x, 0.575, 0)); for (const g of racor(0.040, 0.05, 0.9)) al.push(pon(bx(g), x - 0.106, 0.575, 0));
  return [[funde(ro), m.rojo], [funde(ne), m.negro], [funde(al), m.alu], [funde(zi), m.zinc], [funde(cad), m.zinc], [funde(ho), m.horm]];
}
// ------------------------------------------------------------------ LA MANGUERA: DN 70 amarilla, llena y dura, de la boca de delante a la de llenado del camión (−3,2 · 0,95 · −2,78)
export function manguera(T, SIT, m) {
  const x = SIT.HIDRANTE.x, y = 0.575, s = 0.038, h = (a, b) => SIT.hT(a, b) + s - 0.003, k = [[x - 0.17, y, 0], [x - 0.30, y - 0.012, 0], [x - 0.47, y - 0.11, -0.005], [x - 0.62, y - 0.30, -0.02], [x - 0.76, 0.11, -0.06], [x - 0.93, h(0, 0), -0.17], [x - 1.12, h(0, 0), -0.46], [x - 1.24, h(0, 0), -0.88], [x - 1.52, h(0, 0), -1.30], [x - 2.02, h(0, 0), -1.42], [x - 2.45, h(0, 0), -1.58], [-3.16, h(0, 0), -1.90], [-3.21, 0.11, -2.16], [-3.20, 0.34, -2.34], [-3.20, 0.66, -2.42], [-3.20, 0.88, -2.52], [-3.20, 0.948, -2.64], [-3.20, 0.95, -2.69]].map(q => V(...q));
  const c = new THREE.CatmullRomCurve3(k, false, 'centripetal'), g = new THREE.TubeGeometry(c, 260, s, 22), L = c.getLength(), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) { u.setX(i, u.getX(i) * L / 0.1); if (p.getY(i) < 0.004) p.setY(i, 0.004); }
  const al = []; for (const q of racor(0.040, 0.05, 0.9)) al.push(pon(q.rotateZ(-PI / 2), x - 0.206, y, 0)); for (const q of racor(0.040, 0.05, 0.4)) al.push(pon(q.rotateX(-PI / 2), -3.2, 0.95, -2.70)); for (const q of racor(0.040, 0.05, 0.4)) al.push(pon(q.rotateX(PI / 2), -3.2, 0.95, -2.80));
  const ne = [pon(new THREE.CylinderGeometry(0.0405, 0.0405, 0.035, 28, 1).rotateZ(PI / 2), x - 0.215, y, 0), pon(new THREE.CylinderGeometry(0.0405, 0.0405, 0.035, 28, 1).rotateX(PI / 2), -3.2, 0.95, -2.685)];
  return [[g, m.lona], [funde(al), m.alu], [funde(ne), m.negro]];
}
