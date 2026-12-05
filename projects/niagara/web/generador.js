// «La central del Niágara»: generador.js — dos planos.
//  · electrones (frase 6, «Cada vez que un imán pasa junto al cobre, empuja sus electrones: eso es la corriente.»): muy de cerca, en estudio
//    negro. Un polo del generador de 1895 (zapata de chapas de hierro, núcleo y yugo de hierro oscuro, su bobina de pletina de cobre con
//    vendas y collares de tela barnizada marrón) pasa por detrás de las barras de cobre del inducido, forradas de cinta de tela barnizada.
//    La barra del centro está pelada: su cobre se vuelve translúcido y dentro tiemblan los electrones (puntos mates gris azulado); cuando
//    el polo pasa por detrás se empujan hacia abajo, a lo largo de la barra (fuerza de Lorentz: polo sur que se mueve hacia la derecha), y
//    salen en fila ordenada por el cable de la bobina (la corriente).
//    Geometría de la máquina de verdad (central.js: inducido de 1,45 m de radio, 72 ranuras, 12 polos por fuera): el eje de la máquina
//    queda delante (z = ZC, del lado de la cámara); la cámara mira desde dentro del inducido, con su chapa quitada.
//  · hoy (frase 9, «Hoy, la mayor parte de la electricidad de tu casa sale de lo mismo: imanes que giran junto a cables de cobre.»): una
//    lámpara de casa se enciende de noche; la cámara sigue su cable hasta el enchufe y entra (corte en lo oscuro); sale junto al cable de un
//    generador moderno abierto en corte (le falta un cuarto): rotor de 12 polos con sus bobinas de pletina de cobre girando dentro del
//    estator de chapa con 72 ranuras de barras de cobre.
// Metros, +y arriba. Todo cuelga de o.dur y de las marcas o.m (historia.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { torno, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const k2 = v => new THREE.Vector2(v, v);
const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));

// ================================================================== GEOMETRÍA
// rectángulo redondeado centrado: [[x, y], …] en sentido antihorario
function rrPts(w, h, r, n = 5) {
  const p = []; r = Math.max(1e-5, Math.min(r, w / 2 - 1e-5, h / 2 - 1e-5));
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, PI / 2], [-w / 2 + r, -h / 2 + r, PI], [w / 2 - r, -h / 2 + r, 1.5 * PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return p;
}
const circ = (r, m = 20) => Array.from({ length: m }, (_, i) => [Math.cos(i / m * 2 * PI) * r, Math.sin(i / m * 2 * PI) * r]);
const mover = (sec, a, b) => sec.map(([x, y]) => [x + a, y + b]);

// BARRIDO: la sección cerrada sec ([[a, b], …] antihoraria en el plano (N, B)) a lo largo del camino P (Vector3), con marcos por transporte
// paralelo desde n0 (N ≈ n0). Normales de la sección (lisas). UV: u = metros a lo largo × ku, v = fracción del contorno × kv. tapas: cierra.
function barrido3(P, sec, n0, o = {}) {
  const N = P.length, M = sec.length, ku = o.ku ?? 1, kv = o.kv ?? 1;
  const sn = sec.map((p, j) => { const a = sec[(j - 1 + M) % M], b = sec[(j + 1) % M], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [ty / l, -tx / l]; });
  const L = [0]; for (let j = 1; j <= M; j++) { const a = sec[j - 1], b = sec[j % M]; L.push(L[j - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const pos = [], nor = [], uv = [], idx = [], F = [];
  const tg = i => P[Math.min(N - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
  let T = tg(0), Nn = n0.clone().addScaledVector(T, -n0.dot(T)).normalize(), s = 0;
  const q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    if (i > 0) { s += P[i].distanceTo(P[i - 1]); const T2 = tg(i); q.setFromUnitVectors(T, T2); Nn.applyQuaternion(q).addScaledVector(T2, -Nn.dot(T2)).normalize(); T = T2; }
    const B = T.clone().cross(Nn); F.push([Nn.clone(), B.clone(), T.clone()]);
    for (let j = 0; j <= M; j++) {
      const [a, b] = sec[j % M], [na, nb] = sn[j % M];
      pos.push(P[i].x + Nn.x * a + B.x * b, P[i].y + Nn.y * a + B.y * b, P[i].z + Nn.z * a + B.z * b);
      nor.push(Nn.x * na + B.x * nb, Nn.y * na + B.y * nb, Nn.z * na + B.z * nb);
      uv.push(s * ku + (o.u0 || 0), L[j] / L[M] * kv);
    }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  if (o.tapas) {
    const tri = THREE.ShapeUtils.triangulateShape(sec.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [i, sg] of [[0, -1], [N - 1, 1]]) {
      const [Nn2, B2, T2] = F[i], base = pos.length / 3;
      for (const [a, b] of sec) { pos.push(P[i].x + Nn2.x * a + B2.x * b, P[i].y + Nn2.y * a + B2.y * b, P[i].z + Nn2.z * a + B2.z * b); nor.push(T2.x * sg, T2.y * sg, T2.z * sg); uv.push(a * 30, b * 30); }
      for (const [a, b, c] of tri) {
        const A = sec[a], Bq = sec[b], C = sec[c], ccw = (Bq[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Bq[1] - A[1]) > 0;
        if (ccw === (sg > 0)) idx.push(base + a, base + b, base + c); else idx.push(base + a, base + c, base + b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// recorrido de tramos rectos entre esquinas E con arcos de radio Rb en cada esquina (puntos cada «paso»)
function trazado(E, Rb, paso = 0.004) {
  const out = [E[0].clone()];
  for (let i = 1; i < E.length - 1; i++) {
    const a = E[i - 1], b = E[i], c = E[i + 1], d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize(), ang = Math.acos(cl(d1.dot(d2), -1, 1));
    if (ang < 1e-4) { out.push(b.clone()); continue; }
    const t = Rb * Math.tan(ang / 2), p1 = b.clone().addScaledVector(d1, -t), n1 = d2.clone().addScaledVector(d1, -d1.dot(d2)).normalize(), C = p1.clone().addScaledVector(n1, Rb);
    const m = Math.max(6, Math.ceil(ang * Rb / paso));
    for (let j = 0; j <= m; j++) { const th = ang * j / m; out.push(C.clone().addScaledVector(n1, -Rb * Math.cos(th)).addScaledVector(d1, Rb * Math.sin(th))); }
  }
  out.push(E[E.length - 1].clone());
  const den = [out[0]];
  for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i], k = Math.max(1, Math.ceil(a.distanceTo(b) / paso)); for (let j = 1; j <= k; j++) den.push(a.clone().lerp(b, j / k)); }
  return den.filter((p, i) => i === 0 || p.distanceTo(den[i - 1]) > 1e-7);
}
// camino cerrado de un rectángulo redondeado (semilados hw, hh, radio rc) en el plano xy, antihorario; el último punto = el primero
function caminoRR(hw, hh, rc, paso = 0.01, recto = 0.12) {   // paso: en las esquinas; recto: en los tramos rectos (no hace falta más)
  const C = [[hw - rc, hh - rc, 0], [-hw + rc, hh - rc, PI / 2], [-hw + rc, -hh + rc, PI], [hw - rc, -hh + rc, 1.5 * PI]], pts = [];
  for (let c = 0; c < 4; c++) {
    const [cx, cy, a0] = C[c], na = Math.max(4, Math.ceil(rc * PI / 2 / paso));
    for (let i = 0; i <= na; i++) { const a = a0 + i / na * PI / 2; pts.push(V(cx + Math.cos(a) * rc, cy + Math.sin(a) * rc, 0)); }
    const [nx, ny, nb] = C[(c + 1) % 4], fin = pts[pts.length - 1], sig = V(nx + Math.cos(nb) * rc, ny + Math.sin(nb) * rc, 0), ns = Math.max(1, Math.ceil(fin.distanceTo(sig) / recto));
    for (let i = 1; i < ns; i++) pts.push(fin.clone().lerp(sig, i / ns));
  }
  pts.push(pts[0].clone());
  return pts;
}
// BOBINA alrededor de un rectángulo redondeado: profundidad a ∈ [a0, a1] (eje z), grueso b ∈ [b0, b1] hacia fuera del camino; esquinas
// de la sección con radio rs. tramo: [i0, i1] = solo un trozo del camino (vendas).
function bobinaRR(hw, hh, rc, a0, a1, b0, b1, rs, o = {}) {
  let P = caminoRR(hw, hh, rc, o.paso ?? 0.01, o.recto ?? 0.12);
  if (o.tramo) P = P.slice(o.tramo[0], o.tramo[1] + 1);
  const sec = mover(rrPts(a1 - a0, b1 - b0, rs, 3), (a0 + a1) / 2, (b0 + b1) / 2);
  return barrido3(P, sec, V(0, 0, 1), { ku: o.ku ?? 1, kv: o.kv ?? 1, tapas: !!o.tramo });
}
// sector de corona (en el plano xy, ángulos desde +y hacia +x: x = r sen θ, y = r cos θ) con las esquinas redondeadas (radio rq)
function sectorRR(r0, r1, a0, a1, rq, n = 48) {
  const P = (r, a) => [r * Math.sin(a), r * Math.cos(a)], pts = [];
  for (let i = 0; i <= n; i++) pts.push(P(r1, lerp(a0, a1, i / n)));
  for (let i = n; i >= 0; i--) pts.push(P(r0, lerp(a0, a1, i / n)));
  return redondear(pts, rq);
}
// redondea las esquinas de un polígono [[x, y], …] (solo las que doblan más de 20°) con arcos de radio r
function redondear(pts, r, n = 5) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const p = pts[(i - 1 + N) % N], v = pts[i], q = pts[(i + 1) % N];
    const l1 = Math.hypot(p[0] - v[0], p[1] - v[1]), l2 = Math.hypot(q[0] - v[0], q[1] - v[1]);
    const u1 = [(p[0] - v[0]) / l1, (p[1] - v[1]) / l1], u2 = [(q[0] - v[0]) / l2, (q[1] - v[1]) / l2], ang = Math.acos(cl(u1[0] * u2[0] + u1[1] * u2[1], -1, 1));
    if (ang > PI * 0.89 || r <= 0) { out.push(v); continue; }
    const t = Math.min(r / Math.tan(ang / 2), l1 * 0.45, l2 * 0.45), rr = t * Math.tan(ang / 2);
    const a = [v[0] + u1[0] * t, v[1] + u1[1] * t], b = [v[0] + u2[0] * t, v[1] + u2[1] * t];
    const bx = u1[0] + u2[0], by = u1[1] + u2[1], lb = Math.hypot(bx, by), dc = rr / Math.sin(ang / 2), c = [v[0] + bx / lb * dc, v[1] + by / lb * dc];
    const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let da = Math.atan2(b[1] - c[1], b[0] - c[0]) - a0;
    while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    for (let k = 0; k <= n; k++) out.push([c[0] + Math.cos(a0 + da * k / n) * rr, c[1] + Math.sin(a0 + da * k / n) * rr]);
  }
  return out;
}
// extrusión vertical (de y0 a y1) de una forma dibujada en (X, Y): x = X, z = −Y (con bisel b)
function extY(pts, y0, y1, b = 0.002, seg = 2) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, y1 - y0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: seg, curveSegments: 1 });
  g.translate(0, 0, b); g.rotateX(-PI / 2); g.translate(0, y0, 0);
  g.computeVertexNormals(); return g;
}
// UV por posición: u = f(p), v = g(p) (para texturas en metros)
function uvPor(g, f) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const [u, v] = f(p.getX(i), p.getY(i), p.getZ(i), i); uv[2 * i] = u; uv[2 * i + 1] = v; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }

// ================================================================== TEXTURAS (procedurales, una vez)
let TX = null;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function texF(w, h, f, srgb = false) {
  const [c, g] = lienzo(w, h), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y), i = (y * w + x) * 4, [r, gg, b] = Array.isArray(v) ? v : [v, v, v]; im.data[i] = cl(r) * 255; im.data[i + 1] = cl(gg) * 255; im.data[i + 2] = cl(b) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const rep = (t, a, b = a) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };
const CINTA = { P: 0.011, K: 8 };   // cinta de 22 mm a media vuelta: paso 11 mm; la textura cubre K pasos a lo largo
function texturas() {
  if (TX) return TX; TX = {};
  // CINTA DE TELA BARNIZADA: u = a lo largo (K pasos), v = la vuelta. Cada vuelta tapa media de la anterior: escalón en el borde, barniz
  // más oscuro donde se acumula, tono de cada vuelta un poco distinto y la trama de la tela debajo del barniz.
  { const W = 512, H = 256, K = CINTA.K, n = ruido(W, H, 24, 3, 31), h = new Float32Array(W * H), C = [], R = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = x / W * K - y / H, vuelta = Math.floor(t), q = t - vuelta, vm = ((vuelta % K) + K) % K, i = y * W + x;
      const trama = 0.5 + 0.25 * Math.sin(2 * PI * x / 3.2) + 0.25 * Math.sin(2 * PI * y / 3.2);
      h[i] = 0.55 * Math.pow(q, 0.8) + 0.05 * trama + 0.04 * n[i];
      const borde = 1 - sm(q, 0.0, 0.07), tono = 0.9 + 0.16 * rnd(vm * 7.3 + 1);
      C.push([0.25 * tono * (1 - 0.3 * borde) * (0.93 + 0.12 * n[i]), 0.155 * tono * (1 - 0.32 * borde) * (0.93 + 0.12 * n[i]), 0.075 * tono * (1 - 0.35 * borde)]);
      R.push(0.30 + 0.14 * n[i] + 0.1 * borde + 0.05 * trama);
    }
    TX.cintaN = normalMap(blur(h, W, H, 1), W, H, 2.2);
    TX.cintaC = texF(W, H, (x, y) => C[y * W + x], true); TX.cintaR = texF(W, H, (x, y) => R[y * W + x]); }
  // ESPIRAS de pletina de cobre (bobinas de los polos): 64 vueltas a lo largo de v, con el papel aislante oscuro entre vuelta y vuelta
  { const W = 16, H = 1024, N = 64, h = new Float32Array(W * H), C = [];
    for (let y = 0; y < H; y++) { const e = y / H * N, k = Math.floor(e), f = e - k, papel = f < 0.13, tono = 0.88 + 0.2 * rnd(k * 3.7 + 5);
      for (let x = 0; x < W; x++) { h[y * W + x] = papel ? 0 : Math.sin(PI * (f - 0.13) / 0.87) * 0.8; C.push(papel ? [0.16, 0.10, 0.06] : [0.73 * tono, 0.42 * tono, 0.25 * tono]); } }
    TX.espirasN = normalMap(h, W, H, 1.6); TX.espirasC = texF(W, H, (x, y) => C[y * W + x], true); }
  // CHAPAS (zapata del polo de 1895): 32 chapas a lo largo de v, raya oscura entre chapa y chapa, tono y brillo de cada una
  { const W = 16, H = 512, N = 32, h = new Float32Array(W * H), C = [], R = [];
    for (let y = 0; y < H; y++) { const e = y / H * N, k = Math.floor(e), f = e - k, raya = f < 0.07, tono = 0.9 + 0.14 * rnd(k * 5.1 + 2), ru = 0.42 + 0.16 * rnd(k * 2.3 + 9);
      for (let x = 0; x < W; x++) { h[y * W + x] = raya ? 0 : 0.5; C.push(raya ? [0.17, 0.17, 0.18] : [0.30 * tono, 0.31 * tono, 0.33 * tono]); R.push(raya ? 0.7 : ru); } }
    TX.chapasN = normalMap(h, W, H, 0.6); TX.chapasC = texF(W, H, (x, y) => C[y * W + x], true); TX.chapasR = texF(W, H, (x, y) => R[y * W + x]); }
  // HIERRO oscuro (núcleo y yugo): grano y alguna mancha parda muy suave
  { const w = 512, n = ruido(w, w, 4, 3, 7), m = ruido(w, w, 40, 4, 11);
    TX.grano = normalMap(n, w, w, 1.1);
    TX.hierroC = texDe(m, w, w, (v, i) => { const k = sm(v, 0.62, 0.92) * 0.35, s = 0.9 + 0.16 * n[i]; return [lerp(0.19, 0.23, k) * s, lerp(0.195, 0.18, k) * s, lerp(0.205, 0.15, k) * s]; }, true);
    TX.hierroR = texDe(m, w, w, v => 0.5 + 0.28 * v); }
  // COBRE pelado: tono con manchas de óxido muy suaves y brillo desigual
  { const w = 256, n = ruido(w, w, 10, 4, 17), m = ruido(w, w, 30, 3, 19);
    TX.cobreC = texDe(n, w, w, (v, i) => { const o = sm(m[i], 0.6, 0.9) * 0.4; return [lerp(0.74, 0.52, o) * (0.92 + 0.12 * v), lerp(0.45, 0.30, o) * (0.92 + 0.12 * v), lerp(0.29, 0.21, o) * (0.92 + 0.1 * v)]; }, true);
    TX.cobreR = texDe(n, w, w, (v, i) => 0.24 + 0.14 * v + 0.1 * sm(m[i], 0.6, 0.9)); }
  // TRENZA (algodón del cable de 1895 y cable textil de la lámpara): hilos en diagonal que pasan uno por encima y otro por debajo
  { const W = 256, P = 32, h = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const a = (x + y) / P, b = (x - y + W) / P, fa = a - Math.floor(a), fb = b - Math.floor(b), arriba = (Math.floor(a) + Math.floor(b)) % 2 === 0;
      h[y * W + x] = arriba ? Math.sin(PI * fa) * (0.7 + 0.3 * Math.sin(PI * fb)) : Math.sin(PI * fb) * (0.7 + 0.3 * Math.sin(PI * fa)); }
    TX.trenza = normalMap(blur(h, W, W, 1), W, W, 2.0); }
  // PAQUETES DE CHAPA del estator moderno: v = a lo largo del eje (17 paquetes y 16 canales de ventilación de 8 mm), u = alrededor (grano)
  { const W = 64, H = 1024, n = ruido(W, H, 6, 3, 41), h = new Float32Array(W * H), C = [], P = (1 - 16 * 0.008) / 17;
    for (let y = 0; y < H; y++) { const z = y / H, k = Math.floor(z / (P + 0.008)), f = z - k * (P + 0.008), canal = f > P && k < 16;
      for (let x = 0; x < W; x++) { const i = y * W + x; h[i] = canal ? 0 : 0.6 + 0.05 * n[i]; const v = canal ? 0.08 : (0.26 + 0.04 * n[i]) * (0.94 + 0.08 * rnd(k * 3.1 + 1)); C.push([v, v * 1.01, v * 1.05]); } }
    TX.canalesN = normalMap(h, W, H, 1.2); TX.canalesC = texF(W, H, (x, y) => C[y * W + x], true); }
  // PINTURA de la pared (rodillo) y GRANO fino (plástico, piel de naranja de la pintura de la máquina)
  { const w = 512; TX.pared = normalMap(ruido(w, w, 3, 3, 61), w, w, 0.5); TX.piel = normalMap(ruido(256, 256, 2.5, 2, 71), 256, 256, 0.7); }
  // ROBLE (tapa del aparador): vetas a lo largo de x
  { const W = 1024, H = 512, n = ruido(W, H, 64, 3, 81), s = ruido(128, H, 2, 3, 83), f = ruido(W, H, 24, 3, 85);
    TX.roble = texF(W, H, (x, y) => { const i = y * W + x, v = y / H * 64 + 1.4 * n[i]; const fr = v - Math.floor(v), veta = sm(fr, 0.0, 0.06) * (1 - sm(fr, 0.06, 0.3));
      const k = 0.9 + 0.12 * f[i] + 0.16 * (s[y * 128 + (x >> 3)] - 0.5) - 0.16 * veta; return [0.47 * k, 0.33 * k, 0.215 * k]; }, true); }
  // LINO de la pantalla: trama y algún hilo más grueso (slub)
  { const W = 256, n = ruido(W, W, 16, 2, 91), h = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const sl = sm(n[y * W + x], 0.72, 0.9); h[y * W + x] = 0.5 + 0.22 * Math.sin(2 * PI * x / 4) * (1 + sl) + 0.22 * Math.sin(2 * PI * y / 4); }
    TX.linoN = normalMap(h, W, W, 1.3); TX.linoC = texF(W, W, (x, y) => { const v = 0.95 + 0.06 * n[y * W + x] + 0.03 * Math.sin(2 * PI * y / 4); return [v, v * 0.985, v * 0.955]; }, true); }
  // SUELO del estudio: negro con un poco de gris en el centro
  { const [c, g] = lienzo(512, 512), rg = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    rg.addColorStop(0, '#141415'); rg.addColorStop(0.35, '#0b0b0c'); rg.addColorStop(1, '#000000'); g.fillStyle = rg; g.fillRect(0, 0, 512, 512);
    TX.suelo = new THREE.CanvasTexture(c); TX.suelo.colorSpace = THREE.SRGBColorSpace; }
  return TX;
}

// ================================================================== MATERIALES
let M = null;
function materiales() {
  const T = texturas(), std = o => new THREE.MeshStandardMaterial(o);
  M = {};
  // --- 1895
  M.hierro = std({ color: 0xffffff, map: rep(T.hierroC, 2), metalness: 1, roughness: 1, roughnessMap: rep(T.hierroR, 2), normalMap: rep(T.grano, 5), normalScale: k2(0.35) });
  M.chapas = std({ color: 0xffffff, map: T.chapasC, metalness: 1, roughness: 1, roughnessMap: T.chapasR, normalMap: T.chapasN, normalScale: k2(0.5) });
  M.espiras = std({ color: 0xffffff, map: T.espirasC, metalness: 1, roughness: 0.36, normalMap: T.espirasN, normalScale: k2(0.7) });
  M.cinta = std({ color: 0xffffff, map: T.cintaC, metalness: 0, roughness: 1, roughnessMap: T.cintaR, normalMap: T.cintaN, normalScale: k2(1.0) });
  M.cintaCorte = std({ color: 0x3a2414, metalness: 0, roughness: 0.6 });
  M.carton = std({ color: 0x4f321c, metalness: 0, roughness: 0.5, normalMap: rep(T.grano, 3), normalScale: k2(0.25) });   // collares de cartón barnizado
  M.cobre = std({ color: 0xffffff, map: T.cobreC, metalness: 1, roughness: 1, roughnessMap: T.cobreR });
  // el cobre de la barra pelada (piel que se vuelve translúcida) y su interior (las caras de atrás, cobre oscuro)
  M.piel = std({ color: 0xffffff, map: T.cobreC, metalness: 0.85, roughness: 1, roughnessMap: T.cobreR, transparent: true, opacity: 1 });
  M.dentro = std({ color: 0x6a3a20, metalness: 0.6, roughness: 0.45, side: THREE.BackSide });
  M.electron = std({ color: 0x6f7c90, metalness: 0, roughness: 0.6 });
  M.laton = std({ color: 0x8a7448, metalness: 1, roughness: 0.46, normalMap: rep(T.grano, 2), normalScale: k2(0.15) });
  M.zocalo = std({ color: 0x3a3b3d, metalness: 0, roughness: 0.88, normalMap: rep(T.grano, 3), normalScale: k2(0.3) });
  M.tornillo = std({ color: 0x55585b, metalness: 1, roughness: 0.45 });
  // --- casa
  M.pared = std({ color: 0xcfc8bc, metalness: 0, roughness: 0.92, normalMap: rep(T.pared, 3), normalScale: k2(0.25) });
  M.roble = std({ color: 0xffffff, map: T.roble, metalness: 0, roughness: 0.55 });
  M.lacado = std({ color: 0x3d4440, metalness: 0, roughness: 0.6 });
  M.ceramica = std({ color: 0xd7cfc2, metalness: 0, roughness: 0.38 });
  M.latonLamp = std({ color: 0xb79a5f, metalness: 1, roughness: 0.3 });
  M.pantalla = std({ color: 0xffffff, map: T.linoC, metalness: 0, roughness: 0.92, normalMap: rep(T.linoN, 14, 6), normalScale: k2(0.5), emissive: 0xffa75a, emissiveMap: T.linoC, emissiveIntensity: 0 });
  M.pantallaDentro = std({ color: 0xf2ece2, metalness: 0, roughness: 0.95, side: THREE.BackSide, emissive: 0xffb36b, emissiveIntensity: 0 });
  M.bombilla = std({ color: 0xf4efe6, metalness: 0, roughness: 0.3, emissive: 0xffc98a, emissiveIntensity: 0 });
  M.portalamp = std({ color: 0x151515, metalness: 0, roughness: 0.5 });
  M.enchufe = std({ color: 0x2c2d2f, metalness: 0, roughness: 0.42, normalMap: rep(T.piel, 2), normalScale: k2(0.15) });
  M.clavija = std({ color: 0x141414, metalness: 0, roughness: 0.48, normalMap: rep(T.piel, 1), normalScale: k2(0.15) });
  M.agujero = new THREE.MeshBasicMaterial({ color: 0x020202 });
  M.clip = std({ color: 0xa9abad, metalness: 1, roughness: 0.3 });
  M.textil = std({ color: 0x1b1b1c, metalness: 0, roughness: 0.75, normalMap: rep(T.trenza, 40, 1), normalScale: k2(1.0) });
  M.libro1 = std({ color: 0x4b5a4c, metalness: 0, roughness: 0.75 });
  M.libro2 = std({ color: 0x8b7e68, metalness: 0, roughness: 0.75 });
  M.hojas = std({ color: 0xe0d8c8, metalness: 0, roughness: 0.9 });
  // --- generador moderno
  M.chapaG = std({ color: 0xffffff, map: T.canalesC, metalness: 1, roughness: 0.5, normalMap: T.canalesN, normalScale: k2(0.6) });
  M.barra = std({ color: 0x4a2a18, metalness: 0, roughness: 0.38 });            // barras del estator: aislante de mica con barniz pardo
  M.cuna = std({ color: 0x2a2f2a, metalness: 0, roughness: 0.5 });               // cuñas de las ranuras
  M.cobreG = std({ color: 0xffffff, map: T.cobreC, metalness: 1, roughness: 1, roughnessMap: T.cobreR });
  M.espirasR = std({ color: 0xffffff, map: T.espirasC, metalness: 1, roughness: 0.34, normalMap: T.espirasN, normalScale: k2(0.6) });
  M.polo = std({ color: 0x4b4f54, metalness: 1, roughness: 0.5, normalMap: rep(T.grano, 4), normalScale: k2(0.2) });
  M.ejeG = std({ color: 0x9a9ea3, metalness: 1, roughness: 0.28 });
  M.brida = std({ color: 0x8e9195, metalness: 1, roughness: 0.46, normalMap: rep(T.grano, 2), normalScale: k2(0.15) });
  M.pintura = std({ color: 0x3d4a56, metalness: 0.15, roughness: 0.5, normalMap: rep(T.piel, 8), normalScale: k2(0.2) });
  M.corte = std({ color: 0x8c9095, metalness: 1, roughness: 0.38, normalMap: rep(T.grano, 6), normalScale: k2(0.15) });
  M.aislR = std({ color: 0x2b2420, metalness: 0, roughness: 0.6 });               // collares de las bobinas del rotor
  M.goma = std({ color: 0x161616, metalness: 0, roughness: 0.55, normalMap: rep(T.piel, 30, 1), normalScale: k2(0.1) });
  M.suelo = new THREE.MeshLambertMaterial({ color: 0xffffff, map: T.suelo });
  return M;
}

// ================================================================== PLANO «electrones»: el polo de 1895 y la barra del inducido
const E1 = {
  RA: 1.45,                    // radio del inducido (cara de fuera de las barras, como central.js)
  RC: 0.0125, RI: 0.016,       // barra: cobre de Ø 25 mm y su cinta hasta Ø 32 mm
  HOL: 0.012,                  // entrehierro: de la cinta a la cara del polo
  AH: 0.165, AV: 0.22,         // media anchura (arco) y media altura de la cara del polo
  PASO: 0.127,                 // paso entre barras (72 ranuras)
  YW0: -0.085, YW1: 0.075,     // ventana pelada de la barra del centro
  YB: -0.235,                  // donde acaban las ranuras: las barras doblan (la del centro sigue recta: es la salida de la bobina)
  YK: -0.125,                  // el borne de latón que une la barra con el cable (de YK hacia abajo, 61 mm)
  YC0: -0.31, YC1: -0.20,      // ventana del cable (la trenza abierta)
  CA: 0.007, CG: 0.0095, CT: 0.0122,   // cable: alma de cobre, goma y trenza de algodón (radios)
  V: 0.05,                     // velocidad del polo (m/s; la máquina de verdad va a 40 m/s)
};
E1.ZC = E1.RA - E1.RI;          // el eje de la máquina: delante, en z = ZC (la barra del centro en x = 0, z = 0)
E1.RP = E1.RA + E1.HOL;         // radio de la cara del polo
const XC = 0.0, ZCAB = 0.0;     // el cable baja recto por debajo de la barra
const EL = { W1: [], W2: [] };   // electrones de la barra y del cable
let GE = null, PG = null, ELM = null, LE = {};
function construirElectrones(G) {
  GE = new THREE.Group(); G.add(GE);
  const { RA, RC, RI, RP, ZC, AH, AV } = E1;
  // ---------------- EL POLO (gira alrededor del eje de la máquina, en z = ZC): grupo PG en el eje; sus piezas en (X, Y = radio) → (x, −z)
  PG = new THREE.Group(); PG.position.set(0, 0, ZC); GE.add(PG);
  const al = AH / RP, R1 = RP + 0.04, R2 = 1.635;                  // zapata de RP a R1; núcleo y bobina de R1 a R2 (el yugo)
  // zapata de chapas (3 mm), con una chapa gruesa de hierro arriba y abajo
  const gz = extY(sectorRR(RP, R1, -al, al, 0.005), -AV + 0.01, AV - 0.01, 0.0012, 1); uvPor(gz, (x, y, z) => [Math.atan2(x, -z) * RP * 4, y / (32 * 0.003)]);
  PG.add(new THREE.Mesh(gz, M.chapas));
  for (const [y0, y1] of [[-AV, -AV + 0.01], [AV - 0.01, AV]]) PG.add(new THREE.Mesh(extY(sectorRR(RP + 0.001, R1, -al + 0.002, al - 0.002, 0.005), y0, y1, 0.002, 2), M.hierro));
  // núcleo del polo (20 × 34 cm)
  const NX = 0.10, NY = AV - 0.05;
  PG.add(new THREE.Mesh(extY(rrPts(2 * NX, R2 - R1 + 0.01, 0.006, 2).map(([a, b]) => [a, b + (R1 + R2) / 2]), -NY, NY, 0.004), M.hierro));
  // la bobina del polo: pletina de cobre en canto (alrededor del núcleo), collares de cartón barnizado y vendas de cinta de tela
  const aRadio = g => { const p = g.attributes.position, n = g.attributes.normal;   // z del camino → −radio (como extY)
    for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); }
    const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } return g; };
  const BW = 0.045, BX = NX + 0.004, BY = NY + 0.004, BR = 0.022, B0 = R1 + 0.008, B1 = R2 - 0.008;
  PG.add(new THREE.Mesh(aRadio(bobinaRR(BX, BY, BR, B0, B1, 0, BW, 0.004, { kv: (B1 - B0) / 0.002 / 64 })), M.espiras));
  for (const [a0, a1] of [[R1, B0], [B1, R2]]) PG.add(new THREE.Mesh(aRadio(bobinaRR(BX, BY, BR, a0, a1, -0.004, BW + 0.008, 0.002, {})), M.carton));
  { const C = caminoRR(BX, BY, BR, 0.01, 0.004), L = [0]; for (let i = 1; i < C.length; i++) L.push(L[i - 1] + C[i].distanceTo(C[i - 1]));
    const tot = L[L.length - 1], vendas = [];
    for (const f of [0.06, 0.19, 0.31, 0.44, 0.56, 0.69, 0.81, 0.94]) { const s0 = f * tot - 0.014, s1 = f * tot + 0.014, i0 = L.findIndex(v => v >= s0), i1 = L.findIndex(v => v >= s1); if (i0 < 0 || i1 <= i0) continue;
      vendas.push(aRadio(bobinaRR(BX, BY, BR, B0 + 0.002, B1 - 0.002, -0.0022, BW + 0.0022, 0.003, { tramo: [i0, i1], recto: 0.004, ku: 1 / (CINTA.P * CINTA.K), kv: 1 }))); }
    PG.add(new THREE.Mesh(mergeGeometries(vendas), M.cinta)); }
  // yugo (la corona de hierro que lleva los polos y gira)
  PG.add(new THREE.Mesh(extY(sectorRR(R2, 1.87, -0.75, 0.95, 0.008, 160), -AV - 0.03, AV + 0.03, 0.006, 2), M.hierro));
  PG.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ---------------- LAS BARRAS DEL INDUCIDO (quietas): cobre forrado de cinta; la del centro, pelada en la ventana, baja recta al borne y al cable
  const ku = 1 / (CINTA.P * CINTA.K), sec = circ(RI, 28);
  const pos = th => V((RA - RI) * Math.sin(th), 0, ZC - (RA - RI) * Math.cos(th));
  const forros = [];
  for (const k of [1, 2]) {   // las vecinas (las de la izquierda no están: se ve llegar el polo): al salir de la ranura doblan hacia −x y hacia fuera
    const p = pos(k * E1.PASO / (RA - RI));
    const E = [V(p.x, 0.95, p.z), V(p.x, E1.YB, p.z), V(p.x - 0.09, E1.YB - 0.15, p.z - 0.05), V(p.x - 0.13, -1.0, p.z - 0.06)];
    forros.push(barrido3(trazado(E, 0.05, 0.006), sec, V(1, 0, 0), { ku }));
  }
  forros.push(barrido3(trazado([V(0, 0.95, 0), V(0, E1.YW1, 0)], 0.04, 0.006), sec, V(1, 0, 0), { ku }));
  forros.push(barrido3(trazado([V(0, E1.YW0, 0), V(0, E1.YK - 0.004, 0)], 0.04, 0.006), sec, V(1, 0, 0), { ku, u0: 0.37 }));
  const mf = new THREE.Mesh(mergeGeometries(forros), M.cinta); mf.castShadow = mf.receiveShadow = true; GE.add(mf);
  // bordes de la cinta cortada (anillos) en la ventana
  for (const [y, sg] of [[E1.YW1, 1], [E1.YW0, -1]]) { const r = new THREE.Mesh(new THREE.RingGeometry(RC, RI, 40, 1), M.cintaCorte); r.rotation.x = sg > 0 ? PI / 2 : -PI / 2; r.position.set(0, y, 0); GE.add(r); }
  // el cobre de la ventana: piel (se vuelve translúcida) e interior
  { const g = new THREE.CylinderGeometry(RC, RC, E1.YW1 - E1.YW0 + 0.006, 48, 1, true); g.translate(0, (E1.YW0 + E1.YW1) / 2, 0);
    uvPor(g, (x, y, z) => [Math.atan2(x, z) * RC * 6, y * 6]);
    LE.piel = new THREE.Mesh(g, M.piel); LE.piel.renderOrder = 5; GE.add(LE.piel);
    LE.dentro = new THREE.Mesh(g, M.dentro); GE.add(LE.dentro);
    // el cobre sigue (opaco) bajo la cinta: tapa de abajo de la ventana (si no, se ven los electrones de dentro del forro)
    const t = new THREE.Mesh(new THREE.CircleGeometry(RC, 40).rotateX(-PI / 2), M.cobre); t.position.set(0, E1.YW0 + 0.0004, 0); GE.add(t); }
  // el borne de latón (manguito engastado: barra de Ø 25 arriba, cable de Ø 17 abajo)
  { const g = torno([[0.0005, 0], [0.0163, 0], [0.0172, 0.0015], [0.0172, 0.0085], [0.0165, 0.0095], [0.0165, 0.0115], [0.0172, 0.0125], [0.0172, 0.0185], [0.0165, 0.0195], [0.0165, 0.0215],
      [0.0172, 0.0225], [0.0172, 0.031], [0.0138, 0.040], [0.0138, 0.058], [0.0127, 0.061], [0.0005, 0.061]], 48);
    g.rotateX(PI / 2); g.translate(0, E1.YK, 0); const m = new THREE.Mesh(g, M.laton); m.castShadow = m.receiveShadow = true; GE.add(m); }
  // ---------------- EL CABLE (trenza de algodón sobre goma; alma de cobre de Ø 10 mm), abierto en la ventana hacia la cámara
  { const P = trazado([V(XC, E1.YK - 0.05, ZCAB), V(XC, -1.2, ZCAB)], 0.03, 0.004); LE.cableP = P;
    const nCam = V(Math.sin(0.34), 0, Math.cos(0.34));
    const planos = [new THREE.Plane(nCam.clone().negate(), nCam.dot(V(XC, 0, ZCAB))), new THREE.Plane(V(0, -1, 0), E1.YC0), new THREE.Plane(V(0, 1, 0), -E1.YC1)];
    const corta = m => { m.clippingPlanes = planos; m.clipIntersection = true; m.side = THREE.DoubleSide; return m; };
    M.trenza = corta(new THREE.MeshStandardMaterial({ color: 0x2e241b, metalness: 0, roughness: 0.85, normalMap: rep(TX.trenza, 1, 1), normalScale: k2(1.2) }));
    M.gomaCable = corta(new THREE.MeshStandardMaterial({ color: 0x1d1b1a, metalness: 0, roughness: 0.6 }));
    const gT = barrido3(P, circ(E1.CT, 36), V(1, 0, 0), { ku: 1 / 0.014, kv: 5 }), gG = barrido3(P, circ(E1.CG, 28), V(1, 0, 0), {});
    const mT = new THREE.Mesh(gT, M.trenza), mG = new THREE.Mesh(gG, M.gomaCable); mT.castShadow = true; mT.receiveShadow = mG.receiveShadow = true; GE.add(mT, mG);
    // caras del corte (goma y trenza vistas de canto) a los dos lados del alma, y los medios anillos de arriba y abajo de la ventana
    const e = V(0, 1, 0).cross(nCam).normalize(), mGc = new THREE.MeshStandardMaterial({ color: 0x262321, roughness: 0.6, side: THREE.DoubleSide }), mTc = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9, side: THREE.DoubleSide });
    for (const [r0, r1, mat] of [[E1.CA, E1.CG, mGc], [E1.CG, E1.CT, mTc]]) for (const sg of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r1 - r0, E1.YC1 - E1.YC0), mat); m.position.set(XC, (E1.YC0 + E1.YC1) / 2, ZCAB).addScaledVector(e, sg * (r0 + r1) / 2); m.lookAt(m.position.clone().add(nCam)); GE.add(m); }
    const th0 = Math.atan2(nCam.x, nCam.z);   // en el anillo tumbado, el ángulo θ va hacia (cos θ, −sen θ) en (x, z) mirando arriba
    for (const [y, abajo] of [[E1.YC1, true], [E1.YC0, false]]) for (const [r0, r1, mat] of [[E1.CA, E1.CG, mGc], [E1.CG, E1.CT, mTc]]) {
      const g = new THREE.RingGeometry(r0, r1, 24, 1, abajo ? -th0 : th0 - PI, PI); g.rotateX(abajo ? PI / 2 : -PI / 2); g.translate(XC, y, ZCAB);
      GE.add(new THREE.Mesh(g, mat)); }
    // el alma de cobre en la ventana: piel translúcida e interior
    const g = new THREE.CylinderGeometry(E1.CA, E1.CA, E1.YC1 - E1.YC0 + 0.01, 32, 1, true); g.translate(XC, (E1.YC0 + E1.YC1) / 2, ZCAB);
    uvPor(g, (x, y, z) => [Math.atan2(x - XC, z - ZCAB) * 0.03, y * 6]);
    LE.piel2 = new THREE.Mesh(g, M.piel); LE.piel2.renderOrder = 5; GE.add(LE.piel2); GE.add(new THREE.Mesh(g, M.dentro));
    for (const [y, s] of [[E1.YC0 + 0.0004, -1], [E1.YC1 - 0.0004, 1]]) { const t = new THREE.Mesh(new THREE.CircleGeometry(E1.CA, 32).rotateX(s * PI / 2), M.cobre); t.position.set(XC, y, ZCAB); GE.add(t); } }
  // ---------------- LOS ELECTRONES (una sola malla instanciada)
  { const d = 0.0046, R = E1.RC - 0.0012;
    for (let s = E1.YW0 - 0.014, l = 0; s < E1.YW1 + 0.014; s += d * 0.82, l++)
      for (let a = -R; a <= R; a += d) for (let b = -R; b <= R; b += d * 0.87) {
        const i = EL.W1.length, aa = a + (l % 2) * d * 0.5 + (rnd(i * 1.7 + 3) - 0.5) * d * 0.6, bb = b + (rnd(i * 2.9 + 5) - 0.5) * d * 0.6;
        if (aa * aa + bb * bb > R * R) continue;
        EL.W1.push({ s: s + (rnd(i * 3.3 + 7) - 0.5) * d * 0.5, a: aa, b: bb, f: [5 + 4 * rnd(i + 0.1), 5 + 4 * rnd(i + 0.2), 5 + 4 * rnd(i + 0.3)], p: [rnd(i + 0.4) * 6.28, rnd(i + 0.5) * 6.28, rnd(i + 0.6) * 6.28] });
      }
    for (let s = E1.YC0 - 0.008, j = 0; s < E1.YC1 + 0.008; s += 0.0056, j++) EL.W2.push({ s, a: (rnd(j * 4.1 + 1) - 0.5) * 0.008, b: (rnd(j * 5.3 + 2) - 0.5) * 0.008, f: [5 + 4 * rnd(j + 9.1), 5 + 4 * rnd(j + 9.2), 5 + 4 * rnd(j + 9.3)], p: [rnd(j + 9.4) * 6.28, rnd(j + 9.5) * 6.28, rnd(j + 9.6) * 6.28] });
    ELM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), M.electron, EL.W1.length + EL.W2.length); ELM.frustumCulled = false; GE.add(ELM); }
  // ---------------- LUCES del estudio
  const key = new THREE.SpotLight(0xfff2e4, 16, 0, 0.42, 0.75, 2); key.position.set(0.95, 0.75, 1.25); key.target.position.set(0, -0.05, -0.05); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.00008; key.shadow.normalBias = 0.002; key.shadow.camera.near = 0.8; key.shadow.camera.far = 3.5;
  const rim = new THREE.SpotLight(0xdbe5ff, 7, 0, 0.6, 0.85, 2); rim.position.set(-1.05, 0.25, 0.30); rim.target.position.set(0, -0.05, -0.05);
  const top = new THREE.SpotLight(0xfff6ec, 7, 0, 0.6, 0.9, 2); top.position.set(-0.25, 1.30, -0.75); top.target.position.set(-0.05, 0.1, -0.12);
  GE.add(key, key.target, rim, rim.target, top, top.target); LE.luces = { key, rim, top };
}

// ================================================================== PLANO «hoy»: la casa (lámpara, enchufe, cable) y el generador moderno
const CASA = { LX: -0.12, LZ: 0.205, YT: 0.75, EX: 0.245, EY: 0.97 };   // lámpara (centro de la base), altura de la tapa, enchufe
let GC = null, LC = {};
function construirCasa(G) {
  GC = new THREE.Group(); G.add(GC);
  const { LX, LZ, YT, EX, EY } = CASA, sombra = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  // pared, rodapié lejano no; aparador: tapa de roble y cuerpo lacado con dos puertas
  const pared = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.8), M.pared); pared.position.set(0.1, 1.4, 0); pared.receiveShadow = true; GC.add(pared);
  { const g = new RoundedBoxGeometry(1.46, 0.03, 0.47, 3, 0.006); uvPor(g, (x, y, z) => [x / 1.6, z / 0.9]); const m = sombra(new THREE.Mesh(g, M.roble)); m.position.set(0.05, YT - 0.015, 0.235); GC.add(m); }
  { const m = sombra(new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.62, 0.45, 2, 0.004), M.lacado)); m.position.set(0.05, YT - 0.03 - 0.31, 0.225); GC.add(m);
    const ra = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.58, 0.004), M.agujero); ra.position.set(0.05, YT - 0.34, 0.451); GC.add(ra);
    const ra2 = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.003, 0.004), M.agujero); ra2.position.set(0.05, YT - 0.045, 0.451); GC.add(ra2); }
  // LÁMPARA: pie de cerámica, cuello de latón, portalámparas, bombilla de globo y pantalla de lino (tambor de 36 cm)
  const L = new THREE.Group(); L.position.set(LX, YT, LZ); GC.add(L);
  { const pie = torno([[0.0005, 0.0], [0.060, 0.0], [0.068, 0.004], [0.073, 0.013], [0.080, 0.045], [0.086, 0.090], [0.085, 0.140], [0.078, 0.180], [0.064, 0.214], [0.046, 0.238], [0.031, 0.252], [0.022, 0.259], [0.020, 0.264], [0.0005, 0.265]], 72);
    pie.rotateX(-PI / 2); L.add(sombra(new THREE.Mesh(pie, M.ceramica)));
    const cu = torno([[0.0005, 0.262], [0.019, 0.262], [0.021, 0.266], [0.021, 0.272], [0.010, 0.276], [0.009, 0.300], [0.0005, 0.300]], 40); cu.rotateX(-PI / 2); L.add(sombra(new THREE.Mesh(cu, M.latonLamp)));
    const po = torno([[0.0005, 0.298], [0.017, 0.298], [0.018, 0.302], [0.018, 0.335], [0.016, 0.340], [0.0005, 0.340]], 40); po.rotateX(-PI / 2); L.add(new THREE.Mesh(po, M.portalamp));
    const bo = torno([[0.0005, 0.336], [0.013, 0.336], [0.014, 0.346], ...Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + 0.42 + i / 12 * (PI - 0.42); return [0.035 * Math.cos(a) + 0.0005, 0.38 + 0.035 * Math.sin(a)]; })], 40);
    bo.rotateX(-PI / 2); LC.bombilla = new THREE.Mesh(bo, M.bombilla); L.add(LC.bombilla);
    const pa = torno([[0.18, 0.29], [0.18, 0.53]], 96, { v0: 0, v1: 1 }); pa.rotateX(-PI / 2); uvPor(pa, (x, y, z) => [Math.atan2(x, z) / (2 * PI) * 3, y * 4]);
    const mp = new THREE.Mesh(pa, M.pantalla); mp.castShadow = true; L.add(mp); L.add(new THREE.Mesh(pa, M.pantallaDentro));
    for (const y of [0.29, 0.53]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.1802, 0.0016, 6, 96), M.latonLamp); r.rotation.x = PI / 2; r.position.y = y; L.add(r); }
    for (let k = 0; k < 3; k++) { const a = k / 3 * 2 * PI + 0.3, p0 = V(0.012 * Math.cos(a), 0.322, 0.012 * Math.sin(a)), p1 = V(0.178 * Math.cos(a), 0.53, 0.178 * Math.sin(a));
      const g = new THREE.CylinderGeometry(0.0013, 0.0013, p0.distanceTo(p1), 6); const m = new THREE.Mesh(g, M.latonLamp); m.position.copy(p0).lerp(p1, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize()); L.add(m); } }
  // ENCHUFE schuko en la pared (antracita) con la clavija negra metida
  { const pl = new THREE.Mesh(new RoundedBoxGeometry(0.082, 0.082, 0.011, 3, 0.004), M.enchufe); pl.position.set(EX, EY, 0.0055); pl.castShadow = pl.receiveShadow = true; GC.add(pl);
    const hu = new THREE.Mesh(new THREE.RingGeometry(0.0188, 0.0252, 48), M.agujero); hu.position.set(EX, EY, 0.0112); GC.add(hu);
    const bi = new THREE.Mesh(new THREE.TorusGeometry(0.0254, 0.0012, 6, 48), M.enchufe); bi.position.set(EX, EY, 0.0108); GC.add(bi);
    for (const sg of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.0018, 0.004), M.clip); c.position.set(EX, EY + sg * 0.0222, 0.0105); GC.add(c); }
    const cla = torno([[0.0005, 0.004], [0.0188, 0.004], [0.0197, 0.0085], [0.0203, 0.012], [0.0203, 0.032], [0.0192, 0.040], [0.0165, 0.045], [0.0115, 0.050], [0.0086, 0.056], [0.0068, 0.064], [0.0050, 0.071], [0.0005, 0.072]], 64);
    uvPor(cla, (x, y, z) => [Math.atan2(y, x) * 0.05, z * 5]);
    const mc = new THREE.Mesh(cla, M.clavija); mc.position.set(EX, EY, 0.0); mc.castShadow = mc.receiveShadow = true; GC.add(mc);
    // estrías del agarre
    const es = []; for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; es.push(new THREE.BoxGeometry(0.0016, 0.0012, 0.017).translate(0.0204 * Math.cos(a), 0.0204 * Math.sin(a), 0.023)); }
    const mes = new THREE.Mesh(mergeGeometries(es), M.clavija); mes.position.set(EX, EY, 0); GC.add(mes);
    LC.clavija = V(EX, EY, 0.07); }
  // CABLE textil negro: de la clavija cae junto a la pared, cruza la tapa y entra en el pie de la lámpara
  { const pts = [V(EX, EY, 0.068), V(EX + 0.002, EY - 0.025, 0.082), V(EX + 0.006, EY - 0.09, 0.072), V(EX + 0.006, YT + 0.06, 0.040), V(EX - 0.004, YT + 0.0045, 0.034),
      V(EX - 0.07, YT + 0.0034, 0.05), V(0.05, YT + 0.0034, 0.10), V(LX + 0.105, YT + 0.0034, 0.16), V(LX + 0.066, YT + 0.004, LZ - 0.01)];
    const cu = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); LC.cable = cu;
    const g = new THREE.TubeGeometry(cu, 220, 0.0033, 10, false); uvPor(g, (x, y, z, i) => [Math.floor(i / 11) / 220 * cu.getLength() / 0.012, (i % 11) / 10]);
    const m = new THREE.Mesh(g, M.textil); m.castShadow = m.receiveShadow = true; GC.add(m); }
  // dos libros en la tapa (a la derecha)
  { const libro = (w, h, d, x, z, rot, y0, mat) => { const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = rot;
      g.add(sombra(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.0025), mat)).translateY(h / 2));
      g.add(sombra(new THREE.Mesh(new THREE.BoxGeometry(w - 0.006, h - 0.004, d - 0.012), M.hojas)).translateY(h / 2).translateZ(0.004)); GC.add(g); };
    libro(0.24, 0.032, 0.17, 0.50, 0.20, 0.08, YT, M.libro1); libro(0.21, 0.026, 0.15, 0.505, 0.205, -0.12, YT + 0.032, M.libro2); }
  // LUCES: la bombilla (hacia abajo con sombra, hacia arriba, y lo que pasa a través de la pantalla) y la noche (cielo azulado muy tenue)
  const yb = YT + 0.38, abajo = new THREE.SpotLight(0xffc28a, 0, 0, 1.08, 0.55, 2); abajo.position.set(LX, yb, LZ); abajo.target.position.set(LX, 0, LZ); abajo.castShadow = true;
  abajo.shadow.mapSize.set(1024, 1024); abajo.shadow.bias = -0.0004; abajo.shadow.normalBias = 0.004; abajo.shadow.camera.near = 0.03; abajo.shadow.camera.far = 3;
  const arriba = new THREE.SpotLight(0xffc28a, 0, 0, 0.88, 0.5, 2); arriba.position.set(LX, yb + 0.01, LZ); arriba.target.position.set(LX, 3, LZ);
  const halo = new THREE.PointLight(0xffb878, 0, 0, 2); halo.position.set(LX, yb, LZ + 0.02);
  const noche = new THREE.HemisphereLight(0x8ea3c6, 0x0c0c10, 0.12);
  GC.add(abajo, abajo.target, arriba, arriba.target, halo, noche); LC.luces = { abajo, arriba, halo, noche };
}

// ---------------- EL GENERADOR MODERNO (eje = z, a 1,3 m del suelo; le falta el cuarto x > 0, y > 0, que mira a la cámara)
const GN = { RB: 0.60, RY: 0.92, RH: 1.0, LC: 1.0, NS: 72, ws: 0.024, ds: 0.096, NP: 12, RR: 0.582, H: 1.30 };
let GG = null, ROT = null, LG = {};
function formaEstator() {
  const { RB, RY, NS, ws, ds } = GN, pts = [], a0 = PI / 2, a1 = 2 * PI, ang = k => k / NS * 2 * PI;
  const P = (r, a) => [r * Math.cos(a), r * Math.sin(a)], S = (k, r, o) => { const a = ang(k); return [r * Math.cos(a) - o * Math.sin(a), r * Math.sin(a) + o * Math.cos(a)]; };
  for (let i = 0; i <= 160; i++) pts.push(P(RY, lerp(a0, a1, i / 160)));          // fuera, antihorario
  const rf = RB + ds, hw = ws / 2, rb = o => Math.sqrt(RB * RB - o * o);
  pts.push(S(NS, rf, 0), S(NS, rf, -hw), S(NS, rb(hw), -hw));                         // media ranura del corte de θ = 0
  for (let k = NS - 1; k > NS / 4; k--) {                                               // por el diente hasta la ranura k
    const aPrev = ang(k + 1) - hw / RB, aNext = ang(k) + hw / RB;
    for (let j = 1; j < 4; j++) pts.push(P(RB, lerp(aPrev, aNext, j / 4)));
    pts.push(S(k, rb(hw), hw), S(k, rf, hw), S(k, rf, -hw), S(k, rb(hw), -hw));
  }
  { const aPrev = ang(NS / 4 + 1) - hw / RB, aNext = ang(NS / 4) + hw / RB; for (let j = 1; j < 4; j++) pts.push(P(RB, lerp(aPrev, aNext, j / 4))); }
  pts.push(S(NS / 4, rb(hw), hw), S(NS / 4, rf, hw), S(NS / 4, rf, 0));             // media ranura del corte de θ = 90°
  return pts;
}
function construirGenerador(G) {
  GG = new THREE.Group(); GG.position.set(0, GN.H, 0); G.add(GG);
  const { RB, RY, RH, LC: Lc, NS, ws, ds, NP, RR } = GN, sombra = m => { m.castShadow = true; m.receiveShadow = true; return m; }, recibe = m => { m.receiveShadow = true; return m; };
  // orden de pintado (SwiftShader descarta lo tapado sin sombrearlo si lo de delante va antes): carcasa y cabezas de delante primero
  // ESTATOR: 17 paquetes de chapa con canales de ventilación de 8 mm
  //   (una sola extrusión: los canales son rayas de la textura; 17 paquetes sueltos eran 34 tapas una encima de otra que SwiftShader pintaba todas)
  { const sh = new THREE.Shape(formaEstator().map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Lc, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -Lc / 2); g.computeVertexNormals();
    uvPor(g, (x, y, z) => [Math.atan2(y, x) * 2, z / Lc + 0.5]); GG.add(sombra(new THREE.Mesh(g, M.chapaG))); }
  // BARRAS en las ranuras (dos por ranura: aislante pardo) y cuñas; en las dos medias ranuras del corte, el cobre a la vista
  const rT = RB + 0.006 + 0.021, rBt = rT + 0.043, LB = Lc + 0.05;
  { const gb = [], gc = [], gcu = [], gm = [];
    const caja = (r, a, w, h, l, o = 0) => new THREE.BoxGeometry(h, w, l).translate(r, o, 0).rotateZ(a);
    for (let k = NS / 4; k <= NS; k++) {
      const a = k / NS * 2 * PI;
      if (k === NS / 4 || k === NS) {   // media ranura cortada: lado +θ para k = 18, lado −θ para k = 72
        const sg = k === NS ? -1 : 1;
        for (const r of [rT, rBt]) { gm.push(caja(r, a, 0.011, 0.040, LB, sg * 0.0055)); gcu.push(caja(r, a, 0.0084, 0.032, LB + 0.004, sg * 0.0038)); }
        gc.push(caja(RB + 0.003, a, ws / 2, 0.006, Lc, sg * ws / 4)); continue;
      }
      for (const r of [rT, rBt]) gb.push(caja(r, a, 0.022, 0.040, LB));
      gc.push(caja(RB + 0.003, a, ws, 0.006, Lc));
    }
    GG.add(recibe(new THREE.Mesh(mergeGeometries(gb), M.barra)), new THREE.Mesh(mergeGeometries(gc), M.cuna), new THREE.Mesh(mergeGeometries(gm), M.barra), new THREE.Mesh(mergeGeometries(gcu), M.cobreG)); }
  // CABEZAS DE BOBINA (las barras que salen por delante y por detrás y se doblan en cesta): instancias por ranura, recortadas por el corte
  { const planos = [new THREE.Plane(V(-1, 0, 0), 0), new THREE.Plane(V(0, -1, 0), GN.H)];
    M.cabeza = new THREE.MeshStandardMaterial({ color: 0x9a5a36, metalness: 1, roughness: 0.36, clippingPlanes: planos, clipIntersection: true });
    M.cabezaDentro = new THREE.MeshLambertMaterial({ color: 0x6a3420, side: THREE.BackSide, clippingPlanes: planos, clipIntersection: true });   // la cara cortada (barata)
    M.cabezaCu = new THREE.MeshStandardMaterial({ color: 0xffffff, map: TX.cobreC, metalness: 1, roughness: 0.3, clippingPlanes: planos, clipIntersection: true });
    const D = 12.5 / 360 * 2 * PI, sec = rrPts(0.040, 0.022, 0.005, 1), NC = 16;
    const camino = (r0, sgA, sgZ) => { const P = []; for (let i = 0; i <= NC; i++) { const t = i / NC, z = Lc / 2 + 0.025 + (t < 0.15 ? t / 0.15 * 0.03 : 0.03 + (t - 0.15) / 0.85 * 0.21), u = sm(t, 0.12, 1.0);
        const a = sgA * D * u, r = r0 + 0.05 * Math.pow(u, 1.2); P.push(V(r * Math.cos(a), r * Math.sin(a), sgZ * (z - 0.025))); } return P; };
    for (const sgZ of [1, -1]) {
      const gT = barrido3(camino(rT, 1, sgZ), sec, V(1, 0, 0), {}), gB = barrido3(camino(rBt, -1, sgZ), sec, V(1, 0, 0), {});
      const fin = camino(rT, 1, sgZ)[NC], nar = new THREE.BoxGeometry(0.085, 0.026, 0.03).translate((rT + rBt) / 2 + 0.05, 0, fin.z + sgZ * 0.012).rotateZ(D);   // la grapa de cobre de la punta
      const ins = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, NS); const q = new THREE.Matrix4(); for (let k = 0; k < NS; k++) m.setMatrixAt(k, q.makeRotationZ(k / NS * 2 * PI)); m.receiveShadow = true; m.renderOrder = sgZ > 0 ? -2 : 1; GG.add(m); return m; };
      const gTB = mergeGeometries([gT, gB]); ins(gTB, M.cabeza); ins(gTB, M.cabezaDentro); ins(nar, M.cabezaCu);
    } }
  // CARCASA pintada (3/4 de tubo con sus nervios y bridas) y sus caras cortadas
  { const perfil = [[RY, -0.53], [RH + 0.03, -0.53], [RH + 0.03, -0.50], [RH, -0.50], [RH, 0.50], [RH + 0.03, 0.50], [RH + 0.03, 0.53], [RY, 0.53]];
    const g = torno(perfil, 120, { a0: PI / 2, a1: 2 * PI }); g.computeVertexNormals();
    { const m = sombra(new THREE.Mesh(g, M.pintura)); m.renderOrder = -2; GG.add(m); }
    for (const a of [PI / 2, 2 * PI]) { const s = new THREE.Shape(perfil.map(([r, z]) => new THREE.Vector2(r, z))); const gc = new THREE.ShapeGeometry(s); gc.rotateX(PI / 2); gc.rotateZ(a);
      const m = new THREE.Mesh(gc, Object.assign(M.corte, { side: THREE.DoubleSide })); GG.add(m); }
    const ner = []; for (let k = 0; k < 18; k++) { const a = PI / 2 + (k + 0.5) / 18 * 1.5 * PI; ner.push(new THREE.BoxGeometry(0.05, 0.018, 1.0).translate(RH + 0.025, 0, 0).rotateZ(a)); }
    { const m = sombra(new THREE.Mesh(mergeGeometries(ner), M.pintura)); m.renderOrder = -2; GG.add(m); }
    // patas, bancada y la caja de bornes con su cable
    const pat = []; for (const sx of [-1, 1]) for (const z of [-0.36, 0.36]) pat.push(new THREE.BoxGeometry(0.16, 0.55, 0.12).translate(sx * 0.80, -GN.H + 0.15 + 0.275, z));
    pat.push(new THREE.BoxGeometry(0.42, GN.H - 0.15 - 0.2, 0.28).translate(0, -GN.H + 0.15 + (GN.H - 0.35) / 2, -1.05));
    GG.add(sombra(new THREE.Mesh(mergeGeometries(pat), M.pintura)));
    { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.30, 48).rotateX(PI / 2), M.pintura); c.position.set(0, 0, -1.05); GG.add(sombra(c)); }
    const ab = -0.6, cb = new THREE.Mesh(new RoundedBoxGeometry(0.30, 0.40, 0.48, 2, 0.02), M.pintura); cb.position.set((RH + 0.15) * Math.cos(ab), (RH + 0.15) * Math.sin(ab), 0.15); cb.rotation.z = ab; GG.add(sombra(cb));
    LG.bornes = V((RH + 0.30) * Math.cos(ab), (RH + 0.30) * Math.sin(ab), 0.15).add(GG.position); }
  // ROTOR: llanta, 12 polos (cuerpo y zapata de chapa, bobina de pletina de cobre con sus collares), discos y eje
  ROT = new THREE.Group(); GG.add(ROT);
  { const gp = [], gb = [], ga = [], gd = [];
    // un polo, con su eje en +x
    const zap = []; for (let i = 0; i <= 24; i++) { const a = lerp(-11, 11, i / 24) * PI / 180; zap.push([RR * Math.cos(a), RR * Math.sin(a)]); }
    for (let i = 24; i >= 0; i--) { const a = lerp(-10, 10, i / 24) * PI / 180; zap.push([0.532 * Math.cos(a), 0.532 * Math.sin(a)]); }
    const zs = new THREE.Shape(zap.map(p => new THREE.Vector2(p[0], p[1])));
    const gz = new THREE.ExtrudeGeometry(zs, { depth: Lc - 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2, curveSegments: 1 }); gz.translate(0, 0, -(Lc - 0.01) / 2);
    const cuerpo = new THREE.BoxGeometry(0.14, 0.12, Lc - 0.02).translate(0.465, 0, 0);
    const bob = bobinaRR(0.064, Lc / 2 - 0.004, 0.022, 0.415, 0.522, 0, 0.034, 0.003, { kv: 1.6 }), perm = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);
    bob.applyMatrix4(perm);
    const col = []; for (const [a0, a1] of [[0.408, 0.415], [0.522, 0.529]]) { const g = bobinaRR(0.064, Lc / 2 - 0.004, 0.022, a0, a1, -0.005, 0.04, 0.002, {}); g.applyMatrix4(perm); col.push(g); }
    const amort = []; for (let j = -2; j <= 2; j++) { const a = j * 3.6 * PI / 180; amort.push(new THREE.CylinderGeometry(0.0075, 0.0075, Lc + 0.03, 10).rotateX(PI / 2).translate(0.567 * Math.cos(a), 0.567 * Math.sin(a), 0)); }
    for (const sz of [-1, 1]) { const s = []; for (let i = 0; i <= 16; i++) { const a = lerp(-9, 9, i / 16) * PI / 180; s.push(new THREE.Vector2(0.575 * Math.cos(a), 0.575 * Math.sin(a))); } for (let i = 16; i >= 0; i--) { const a = lerp(-9, 9, i / 16) * PI / 180; s.push(new THREE.Vector2(0.552 * Math.cos(a), 0.552 * Math.sin(a))); }
      amort.push(new THREE.ExtrudeGeometry(new THREE.Shape(s), { depth: 0.008, bevelEnabled: false }).translate(0, 0, sz > 0 ? Lc / 2 + 0.01 : -Lc / 2 - 0.018)); }
    for (let k = 0; k < NP; k++) { const r = new THREE.Matrix4().makeRotationZ(k / NP * 2 * PI);
      gp.push(gz.clone().applyMatrix4(r), cuerpo.clone().applyMatrix4(r)); gb.push(bob.clone().applyMatrix4(r)); for (const c of col) ga.push(c.clone().applyMatrix4(r)); for (const a of amort) gd.push(a.clone().applyMatrix4(r)); }
    const llanta = new THREE.Shape(); llanta.absarc(0, 0, 0.405, 0, 2 * PI, false); const hu = new THREE.Path(); hu.absarc(0, 0, 0.30, 0, 2 * PI, true); llanta.holes.push(hu);
    const gl = new THREE.ExtrudeGeometry(llanta, { depth: Lc, bevelEnabled: false, curveSegments: 96 }); gl.translate(0, 0, -Lc / 2); gp.push(gl);
    const disco = new THREE.Shape(); disco.absarc(0, 0, 0.31, 0, 2 * PI, false); const he = new THREE.Path(); he.absarc(0, 0, 0.115, 0, 2 * PI, true); disco.holes.push(he);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI, h = new THREE.Path(); h.absarc(0.215 * Math.cos(a), 0.215 * Math.sin(a), 0.05, 0, 2 * PI, true); disco.holes.push(h); }
    for (const z of [0.44, -0.47]) { const g = new THREE.ExtrudeGeometry(disco, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 48 }); g.translate(0, 0, z); gp.push(g); }
    ROT.add(sombra(new THREE.Mesh(mergeGeometries(gp.map(g => g.index ? g.toNonIndexed() : g).map(g => { g.deleteAttribute('uv'); return g; })), M.polo)));
    ROT.add(recibe(new THREE.Mesh(mergeGeometries(gb), M.espirasR)), recibe(new THREE.Mesh(mergeGeometries(ga), M.aislR)));
    ROT.add(recibe(new THREE.Mesh(mergeGeometries(gd.map(g => g.index ? g.toNonIndexed() : g).map(g => { g.deleteAttribute('uv'); return g; })), M.cobreG)));
    const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.2, 48).rotateX(PI / 2).translate(0, 0, -0.15), M.ejeG); ROT.add(sombra(eje));
    // brida de acoplamiento en la punta del eje (con sus tornillos: se ve girar)
    const br = torno([[0.105, 0.90], [0.16, 0.90], [0.165, 0.93], [0.235, 0.94], [0.24, 0.945], [0.24, 0.99], [0.235, 0.995], [0.0005, 0.995]], 72); { const m = sombra(new THREE.Mesh(br, M.brida)); m.renderOrder = -2; ROT.add(m); }
    const tor = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; tor.push(new THREE.CylinderGeometry(0.017, 0.017, 0.022, 6).rotateX(PI / 2).translate(0.195 * Math.cos(a), 0.195 * Math.sin(a), 1.005)); }
    ROT.add(new THREE.Mesh(mergeGeometries(tor), M.tornillo)); }
  // suelo del estudio y el cable que sale de la caja de bornes por el suelo hacia la cámara
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(16, 96).rotateX(-PI / 2), M.suelo); suelo.receiveShadow = true; G.add(suelo); LG.suelo = suelo;
  { const z = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.16, 2.9, 2, 0.02), M.zocalo); z.position.set(0, 0.08, -0.1); z.castShadow = z.receiveShadow = true; G.add(z); }
  { const b = LG.bornes, pts = [b.clone().add(V(0.05, -0.12, 0)), V(b.x + 0.12, 0.30, b.z + 0.25), V(b.x + 0.22, 0.04, b.z + 0.8), V(b.x + 0.35, 0.036, 2.0), V(b.x + 0.55, 0.036, 4.0), V(b.x + 0.75, 0.036, 6.5), V(b.x + 0.95, 0.036, 9.5), V(b.x + 1.1, 0.036, 13)];
    const cu = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); LG.cable = cu;
    const m = new THREE.Mesh(new THREE.TubeGeometry(cu, 300, 0.036, 16, false), M.goma); m.castShadow = m.receiveShadow = true; G.add(m); LG.cableM = m; }
  // luces del estudio
  const key = new THREE.SpotLight(0xfff3e6, 290, 0, 0.36, 0.7, 2); key.position.set(-3.2, 6.8, 6.2); key.target.position.set(0.2, 1.0, 0.2); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.012; key.shadow.camera.near = 5; key.shadow.camera.far = 16;
  const rim = new THREE.SpotLight(0xdbe5ff, 160, 0, 0.45, 0.8, 2); rim.position.set(5.0, 3.6, -5.0); rim.target.position.set(0, 1.3, 0);
  // (sin foco cenital: apenas se notaba y cada foco es ≈ 10 % del coste del fotograma)
  G.add(key, key.target, rim, rim.target); LG.luces = { key, rim };
}

// ================================================================== BUILD
const SIN_IBL_DIFUSO = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>',
  '#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n\tradiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n#endif'); };
let G = null, GH = null, GGEN = null;
export async function build(S) {
  S.renderer.localClippingEnabled = true;
  G = new THREE.Group(); S.scene.add(G);
  materiales();
  construirElectrones(G);
  GH = new THREE.Group(); G.add(GH); construirCasa(GH);
  GGEN = new THREE.Group(); G.add(GGEN); construirGenerador(GGEN);
  // SwiftShader: la luz del HDRI (IBL) es más de la mitad del coste de cada píxel. En un metal puro (metalness 1) la parte difusa del IBL se
  // multiplica por 0 (no tiene color difuso), así que no se calcula: la imagen es idéntica y el fotograma cuesta bastante menos
  G.traverse(o => { const m = o.material; if (!m) return; for (const mm of [].concat(m)) if (mm.isMeshStandardMaterial && mm.metalness >= 0.95 && !mm.metalnessMap) mm.onBeforeCompile = SIN_IBL_DIFUSO; });
  // sin filtro anisótropo: en SwiftShader es lo que más cuesta (≈ 30 % del fotograma) y aquí apenas se nota
  G.traverse(o => { const m = o.material; if (!m) return; for (const mm of [].concat(m)) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (mm[k]) mm[k].anisotropy = 1; });
  return { G };
}

// ================================================================== cámara y rótulos
function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } S.cam.updateMatrixWorld(true); }
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
const lerpV = (a, b, k) => a.clone().lerp(b, k);

// ================================================================== PLANOS
export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 5;
  if (nombre === 'hoy') return planoHoy(S, tl, m, dur);
  return planoElectrones(S, tl, m, dur);
}

// «Cada vez que un imán (0,77) pasa junto al cobre (1,81), empuja (2,34) sus electrones (3,09): eso es la corriente (4,77).»
function planoElectrones(S, tl, m, dur) {
  GE.visible = true; GH.visible = false; GGEN.visible = false;
  const mi = m.iman ?? 0.77, mc = m.cobre ?? 1.81, me = m.empuja ?? 2.34, ml = m.electrones ?? 3.09, mr = m.corriente ?? 4.77;
  // el polo: su borde de delante llega a la barra del centro un poco antes de «empuja» y la tapa hasta el final
  const al = E1.AH / E1.RP, w = E1.V / E1.RP, te = me - 0.12, phi = t => -al + w * (t - te);
  PG.rotation.y = -phi(tl);
  const f = t => 1 - sm(Math.abs(phi(t)), al - 0.02, al + 0.004);   // cuánto campo hay en la barra del centro (el borde del polo se abre)
  let D1 = 0, D2 = 0; for (let t = 0; t < tl; t += 1 / 240) { const v = f(t) / 240; D1 += 0.04 * v; D2 += 0.10 * v; }
  // el cobre se vuelve translúcido en «cobre»
  const kv = sm(tl, mc + 0.03, mc + 0.33), op = 1 - 0.74 * kv;
  M.piel.opacity = op; M.piel.depthWrite = op > 0.99;
  const orden = sm(tl, mr - 0.05, mr + 0.45);
  // electrones: temblor térmico (0,7 mm, 5–9 Hz) y el empujón hacia abajo; en el cable, en fila
  ELM.visible = kv > 0.001;
  if (ELM.visible) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = V(1, 1, 1), A = 0.0007, re = 0.00068, t2 = 2 * PI * tl;
    const Y0 = E1.YW0 - 0.014, LW = E1.YW1 + 0.014 - Y0;
    let k = 0;
    s3.setScalar(re);
    for (const e of EL.W1) {
      let y = e.s - D1 - Y0; y = ((y % LW) + LW) % LW + Y0;
      m4.compose(V(e.a + A * Math.sin(t2 * e.f[0] + e.p[0]), y + A * Math.sin(t2 * e.f[1] + e.p[1]), e.b + A * Math.sin(t2 * e.f[2] + e.p[2])), q, s3); ELM.setMatrixAt(k++, m4);
    }
    const Y2 = E1.YC0 - 0.008, L2 = E1.YC1 + 0.008 - Y2, a2 = A * (1 - 0.75 * orden), d = 1 - orden; s3.setScalar(0.001);
    for (const e of EL.W2) {
      let y = e.s - D2 - Y2; y = ((y % L2) + L2) % L2 + Y2;
      m4.compose(V(XC + e.a * d + a2 * Math.sin(t2 * e.f[0] + e.p[0]), y + a2 * Math.sin(t2 * e.f[1] + e.p[1]), ZCAB + e.b * d + a2 * Math.sin(t2 * e.f[2] + e.p[2])), q, s3); ELM.setMatrixAt(k++, m4);
    }
    ELM.instanceMatrix.needsUpdate = true;
  }
  // CÁMARA: deriva lenta mirando el polo y la barra; en «cobre», empujón hasta la ventana; en «corriente», se aparta y baja: la barra y el cable
  const F0 = { t: V(-0.09, 0.0, -0.08), az: 0.58, el: 0.34, d: 1.25 }, F1 = { t: V(0, -0.006, 0.0), az: 0.36, el: 0.07, d: 0.40 }, F2 = { t: V(0, -0.165, 0), az: 0.34, el: 0.06, d: 0.58 };
  const k1 = eo(sm(tl, mc - 0.02, mc + 1.2)), k2v = eio(sm(tl, mr - 0.05, Math.max(mr + 0.6, dur)));
  const fr = (a, b, c) => lerp(lerp(a, b, k1), c, k2v);
  const tgt = lerpV(lerpV(F0.t, F1.t, k1), F2.t, k2v);
  const dist = fr(F0.d * (1 - 0.015 * Math.min(tl, mc)), F1.d * (1 - 0.02 * Math.max(0, tl - mc - 1.2)), F2.d);
  camara(S, orbita(tgt, dist, fr(F0.az, F1.az, F2.az), fr(F0.el, F1.el, F2.el)), tgt, 30);
  // RÓTULOS
  const cam = S.cam, dd = 0.25, rot = [];
  GE.updateMatrixWorld(true);
  const opI = sm(tl, mi - 0.03, mi + 0.15) * (1 - sm(tl, mc + 0.2, mc + 0.5));
  if (opI > 0) rot.push({ txt: 'IMÁN', punto: true, pos: enPantalla(cam, -0.40, 0.62, dd), w: anchoPant(cam, 0.46, dd), op: opI, linea: PG.localToWorld(V(0.06, E1.AV - 0.03, -(E1.RP + 0.11))), lineaDesde: enPantalla(cam, -0.40, 0.585, dd) });
  const opC = sm(tl, mc - 0.03, mc + 0.15) * (1 - sm(tl, mr - 0.1, mr + 0.2));
  if (opC > 0) rot.push({ txt: 'COBRE', punto: true, pos: enPantalla(cam, 0.44, 0.52, dd), w: anchoPant(cam, 0.46, dd), op: opC, linea: V(0.010, 0.05, 0.007), lineaDesde: enPantalla(cam, 0.44, 0.485, dd) });
  const opE = sm(tl, ml - 0.03, ml + 0.15);
  if (opE > 0) rot.push({ txt: 'ELECTRONES', punto: true, pos: enPantalla(cam, -0.30, 0.42, dd), w: anchoPant(cam, 0.46, dd), op: opE, linea: lerpV(V(-0.004, 0.0, 0.006), V(XC - 0.002, (E1.YC0 + E1.YC1) / 2, ZCAB + 0.003), k2v), lineaDesde: enPantalla(cam, -0.30, 0.385, dd) });
  return { entorno: 'softbox', entornoOpc: { int: 0.55, rot: 2.2 }, rotulos: rot, exposicion: 1.0 };
}

// «Hoy (0,15), la mayor parte de la electricidad de tu casa (2,50) sale de lo mismo (3,46): imanes (4,00) que giran (4,58) junto a cables de cobre (5,38).»
function planoHoy(S, tl, m, dur) {
  GE.visible = false;
  const mh = m.hoy ?? 0.15, mc = m.casa ?? 2.5, mm = m.mismo ?? 3.46, mi = m.imanes ?? 4.0, mg = m.giran ?? 4.58, mco = m.cobre ?? 5.38;
  const Tc = mm - 0.2;   // corte en lo oscuro (dentro de la clavija)
  if (tl < Tc) return planoCasa(S, tl, mh, mc, Tc);
  return planoGenerador(S, tl, Tc, mm, mi, mg, mco, dur);
}
function planoCasa(S, tl, mh, mc, Tc) {
  GH.visible = true; GGEN.visible = false;
  // la lámpara se enciende en «Hoy» (una bombilla LED: en 0,12 s)
  const on = sm(tl, mh, mh + 0.12), Lz = LC.luces;
  Lz.abajo.intensity = 2.2 * on; Lz.arriba.intensity = 1.6 * on; Lz.halo.intensity = 0.35 * on; Lz.noche.intensity = 0.10 + 0.02 * on;
  M.pantalla.emissiveIntensity = 0.55 * on; M.pantallaDentro.emissiveIntensity = 1.0 * on; M.bombilla.emissiveIntensity = 3.0 * on;
  // cámara: quieta, a la deriva; en «casa», sigue el cable hasta la clavija y entra (acelerando)
  const P0 = V(-0.01, 1.12, 1.98), L0 = V(-0.01, 0.985, 0.08), k = sm(tl, mc, Tc), ki = k * k * k;
  const deriva = 1 - 0.015 * Math.min(tl, mc);
  const p0 = L0.clone().add(P0.clone().sub(L0).multiplyScalar(deriva));
  const fin = LC.clavija.clone().add(V(0, 0, 0.004)), pm = V(0.20, 0.99, 0.55);
  const pos = ki < 1 ? p0.clone().multiplyScalar((1 - ki) * (1 - ki)).add(pm.clone().multiplyScalar(2 * ki * (1 - ki))).add(fin.clone().multiplyScalar(ki * ki)) : fin;
  const mira = lerpV(L0, LC.cable.getPointAt(cl(0.55 - 0.55 * sm(k, 0, 0.6))), sm(k, 0, 0.35)).lerp(V(CASA.EX, CASA.EY, 0.0), sm(k, 0.45, 0.85));
  camara(S, pos, mira, 35);
  const fundido = sm(tl, Tc - 0.1, Tc);
  return { entorno: 'mono', entornoOpc: { int: 0.05 + 0.07 * on, rot: 0 }, rotulos: [], fundido, exposicion: 1.0 };
}
function planoGenerador(S, tl, Tc, mm, mi, mg, mco, dur) {
  GH.visible = false; GGEN.visible = true;
  // el rotor está quieto (se leen los imanes) y arranca en «giran» hasta ≈ 0,9 vueltas por segundo
  let ang = 0; for (let t = mg - 0.1; t < tl; t += 1 / 240) ang += sm(t, mg - 0.1, mg + 0.5) / 240;
  ROT.rotation.z = -2 * PI * 0.9 * ang;
  // cámara: entra pegada al cable del suelo y llega frenando al generador abierto; en «cobre», empujón hacia las cabezas de bobina
  const ka = eo(sm(tl, Tc, mi + 0.15)), kc = eo(sm(tl, mco - 0.03, Math.min(dur, mco + 1.0)));
  const T0 = V(0.15, 1.0, 0.3), Q0 = orbita(T0, 8.6, 0.50, 0.12);
  const T1 = V(0.12, 1.25, 0.25), Q1 = orbita(T1, 5.4, 0.52, 0.22);
  const T2 = V(0.0, 1.22, 0.5), Q2 = orbita(T2, 3.7, 0.46, 0.24);
  const deriva = Math.max(0, tl - mi - 0.15) * 0.012;
  let pos = lerpV(Q0, Q1, ka), tgt = lerpV(T0, T1, ka);
  pos = lerpV(pos, Q2, kc); tgt = lerpV(tgt, T2, kc);
  pos.add(V(-deriva, 0, -deriva));
  camara(S, pos, tgt, 35);
  const cam = S.cam, d = 0.25, rot = [];
  GGEN.updateMatrixWorld(true);
  const opM = sm(tl, mm - 0.03, mm + 0.2);
  rot.push({ txt: 'LA MAYOR PARTE', pos: enPantalla(cam, 0, 0.74, d), w: anchoPant(cam, 0.78, d), op: opM });
  const opI = sm(tl, mi - 0.03, mi + 0.15);
  if (opI > 0) rot.push({ txt: 'IMANES', punto: true, pos: enPantalla(cam, -0.46, 0.50, d), w: anchoPant(cam, 0.46, d), op: opI, linea: GG.localToWorld(V(-0.40, 0.23, 0.53)), lineaDesde: enPantalla(cam, -0.46, 0.46, d) });
  const opC = sm(tl, mco - 0.03, mco + 0.15);
  if (opC > 0) rot.push({ txt: 'COBRE', punto: true, pos: enPantalla(cam, 0.40, 0.42, d), w: anchoPant(cam, 0.46, d), op: opC, linea: GG.localToWorld(V(0.68, -0.25, 0.64)), lineaDesde: enPantalla(cam, 0.40, 0.38, d) });
  const fundido = 1 - sm(tl, Tc, Tc + 0.2);
  return { entorno: 'softbox', entornoOpc: { int: 0.55, rot: 0.6 }, rotulos: rot, fundido, exposicion: 1.0 };
}

// para depurar desde la consola del laboratorio (window.dbgEval): S.P.generador.M.DBG
export const DBG = { get M() { return M; }, get GE() { return GE; }, get PG() { return PG; }, get GG() { return GG; }, get ROT() { return ROT; }, LE, LC, LG, EL };
