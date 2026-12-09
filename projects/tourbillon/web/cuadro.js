// «El Bugatti Tourbillon por dentro»: cuadro.js — EL VOLANTE DE BUJE FIJO CON SU CUADRO DE RELOJERÍA, Y LA CABINA.
//
// Lo que se sabe (FUENTES.md, frase 2): el cuadro lo hizo la firma suiza de relojería Concepto y se monta a mano; más de 600 piezas de titanio
// con zafiros y rubíes (los rubíes son los cojinetes que quitan rozamiento; el zafiro, el cristal que protege); tolerancias de 5 a 50 micras;
// ≈ 700 g. Va en el BUJE del volante, que está FIJO: al girar el volante gira solo el aro con sus radios alrededor del buje, y los relojes se
// quedan quietos (como en el Citroën C4). Cómo es aquí: un velocímetro grande en el centro con una segunda aguja central (el cuentavueltas);
// a la izquierda, un reloj con tres pequeños (temperatura, gasolina, batería) y a la derecha otro (potencia). Esferas esqueletadas: por
// dentro se ven los trenes de engranajes que mueven las agujas (rueda de la aguja ← rueda intermedia ← piñón del motor), los puentes con
// Côtes de Genève y cantos anglados, la platina con perlado, los tornillos y los rubíes en los ejes. Todo en grises (titanio, acero,
// cristal); los rubíes, con un rojo muy apagado.
//
// EJES DEL CUADRO Y DEL VOLANTE (grupo «mm», en MILÍMETROS): el plano del volante; x hacia la DERECHA del conductor, y hacia arriba, z hacia
// el conductor (a lo largo del eje del volante). El origen, en L.volante.c, a la altura de la cara de abajo del cristal del velocímetro. En el
// coche, el plano del volante está inclinado L.volante.incl respecto a la vertical y su cara mira arriba, hacia el conductor (la parte de
// arriba del aro queda más lejos de él, como en cualquier coche): así el conductor ve el cuadro de frente desde L.cabina.ojo.
// La CABINA va en coordenadas del coche (metros) con las medidas de L.cabina.
//
// build(S) → { G, cabina, anc, set }    (G = volante + cuadro; cabina = interior mínimo; ninguno de los dos añadido a la escena)
// set(e), todos opcionales:
//   giro (rad; + = a la izquierda, antihorario visto por el conductor): gira el aro con sus radios; el buje y el cuadro NO giran
//   vel (km/h, 0–550) · rpm (0–10.000) · potencia (CV, 0–1.800; por defecto ≈ 0,55·vel) · temp (°C, 50–130; 90) · gasolina, bateria (0–1)
//   despiece (0–1): vista despiezada de relojería: las capas se separan a lo largo del eje del volante hacia el conductor (caja · platina ·
//     engranajes · puentes · tornillos y rubíes sueltos · esferas · agujas · cristal y biseles), primero las de delante
//   engranajes (rad): giro de las ruedas intermedias (las más grandes a la vista); las demás, con su relación (piñones de los motores ×5–6,
//     ruedas de las agujas ÷4–6). Las agujas mueven también sus trenes. Para verlos girar sin parpadeo: ≈ 0,5–1,5 rad/s.
//   zafiro (0–1): el cristal se marca con un reflejo que lo cruza (va con e.t si llega: una pasada cada 1,4 s) · rubi (0–1): rubíes más vivos
//   cabina (0–1; 1): 0 la esconde
// anc (coordenadas del coche): centro, cristal(), rubi(), engranaje(), aguja(), buje, aro(), asiento, consola
// demo: volante, cerca, despiece, cabina, marcas, video (el tramo 5–13,5 s con la cámara y el estado de main.js), y con «_sombra» (p. ej.
// 'cerca_sombra') el techo del coche hace sombra (como dentro del coche).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LAYOUT as L } from './layout.js';
import { torno, ruido, cl, sm, eio, lerp, rnd } from './util.js';

const PI = Math.PI, TAU = 2 * PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const V2 = (x, y) => new THREE.Vector2(x, y);
const k2 = v => new THREE.Vector2(v, v);
const gr = g => g * PI / 180;
const pol = (r, th) => [r * Math.sin(th), r * Math.cos(th)];     // ángulo de reloj: desde las 12, en el sentido de las agujas

// ================================================================== GEOMETRÍA
// normales con pliegue soldando vértices a «prec» por unidad (el cuadro va en mm: 1e4 → 0,1 µm)
function pliegue(g, ang = 0.6, prec = 1e4) {
  const r = g.index ? g.toNonIndexed() : g, P = r.attributes.position, nt = P.count / 3, cd = Math.cos(ang);
  const fN = new Float32Array(nt * 3), Mp = new Map(), K = new Array(P.count);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < nt; t++) {
    a.fromBufferAttribute(P, 3 * t); b.fromBufferAttribute(P, 3 * t + 1); c.fromBufferAttribute(P, 3 * t + 2);
    c.sub(b); a.sub(b); c.cross(a); const l = c.length(); if (l > 0) c.multiplyScalar(1 / l);
    fN[3 * t] = c.x; fN[3 * t + 1] = c.y; fN[3 * t + 2] = c.z;
    for (let k = 0; k < 3; k++) {
      const i = 3 * t + k, h = Math.round(P.getX(i) * prec) + ',' + Math.round(P.getY(i) * prec) + ',' + Math.round(P.getZ(i) * prec);
      K[i] = h; let Ls = Mp.get(h); if (!Ls) Mp.set(h, Ls = []); Ls.push(t);
    }
  }
  const N = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const t = (i / 3) | 0, fx = fN[3 * t], fy = fN[3 * t + 1], fz = fN[3 * t + 2]; let sx = 0, sy = 0, sz = 0;
    for (const u of Mp.get(K[i])) { const ux = fN[3 * u], uy = fN[3 * u + 1], uz = fN[3 * u + 2]; if (fx * ux + fy * uy + fz * uz > cd) { sx += ux; sy += uy; sz += uz; } }
    const l = Math.hypot(sx, sy, sz) || 1; N[3 * i] = sx / l; N[3 * i + 1] = sy / l; N[3 * i + 2] = sz / l;
  }
  r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return r;
}
// UV por función de la posición
function uvPor(g, f) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const [u, v] = f(p.getX(i), p.getY(i), p.getZ(i)); uv[2 * i] = u; uv[2 * i + 1] = v; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
const mover = (g, x, y, z = 0) => { g.translate(x, y, z); return g; };
// sólido o superficie de revolución alrededor de z: perfil [[r, z], …]; cerrado → se orienta solo (normales hacia fuera). UV: u = vuelta, v = mm
function rev(perfil, n = 48, o = {}) {
  const p = perfil.slice();
  if (o.cerrado) { let A = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; A += x1 * y2 - x2 * y1; } if (A < 0) p.reverse(); p.push(p[0]); }
  const g = torno(p, n, o.a0 !== undefined ? { a0: o.a0, a1: o.a1 } : {});
  let tot = 0; for (let i = 1; i < p.length; i++) tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * tot);
  return pliegue(g, o.ang ?? 0.6);
}
// extrusión en z de z0 a z1 de una o varias formas ({ c: contorno, h: agujeros }) con un chaflán b que NO agranda la pieza
function extruir(formas, z0, z1, b = 0, seg = 1, ang = 0.7) {
  const S = formas.map(f => { const sh = new THREE.Shape(f.c.map(p => V2(p[0], p[1]))); for (const h of f.h || []) sh.holes.push(new THREE.Path(h.map(p => V2(p[0], p[1])))); return sh; });
  const g = new THREE.ExtrudeGeometry(S, { depth: Math.max(1e-4, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 4 });
  g.translate(0, 0, z0 + b);
  return pliegue(g, ang);
}
// separa una geometría por grupos (ExtrudeGeometry: 0 = tapas, 1 = cantos)
function porGrupo(g) {
  const out = [];
  for (const q of g.groups) {
    const p = new THREE.BufferGeometry();
    for (const k in g.attributes) { const a = g.attributes[k]; p.setAttribute(k, new THREE.BufferAttribute(a.array.slice(q.start * a.itemSize, (q.start + q.count) * a.itemSize), a.itemSize)); }
    out[q.materialIndex] = out[q.materialIndex] ? mergeGeometries([out[q.materialIndex], p]) : p;
  }
  return out;
}
// une geometrías quitando grupos y atributos que no tengan todas
function unir(gs) {
  gs = gs.filter(Boolean);
  const comun = Object.keys(gs[0].attributes).filter(k => gs.every(g => g.attributes[k]));
  const L2 = gs.map(g => { const h = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(h.attributes)) if (!comun.includes(k)) h.deleteAttribute(k); h.clearGroups(); return h; });
  return mergeGeometries(L2);
}

// ------------------------------------------------------------------ formas 2D por campo de distancias (SDF) → contornos (marching squares)
const sdC = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
function sdSeg(x, y, ax, ay, bx, by, ra, rb = ra) { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, t = cl((px * dx + py * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(px - dx * t, py - dy * t) - lerp(ra, rb, t); }
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = cl(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
// cadena de cápsulas por puntos [[x, y], …] (radio r) unidas con suavidad k
function sdCadena(x, y, P, r, k) { let d = 1e9; for (let i = 0; i < P.length - 1; i++) d = smin(d, sdSeg(x, y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], r), k); return d; }
function rdp(P, tol) {
  const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let im = -1, dm = tol; const [ax, ay] = P[a], [bx, by] = P[b], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / l; if (d > dm) { dm = d; im = i; } }
    if (im >= 0) { keep[im] = 1; st.push([a, im], [im, b]); }
  }
  return P.filter((_, i) => keep[i]);
}
function simplificar(Lz, tol) {
  if (Lz.length < 10) return Lz;
  let far = 0, dm = -1; for (let i = 1; i < Lz.length; i++) { const d = (Lz[i][0] - Lz[0][0]) ** 2 + (Lz[i][1] - Lz[0][1]) ** 2; if (d > dm) { dm = d; far = i; } }
  const A = rdp(Lz.slice(0, far + 1), tol), B = rdp([...Lz.slice(far), Lz[0]], tol);
  const out = [...A.slice(0, -1), ...B.slice(0, -1)];
  return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-7; });
}
const areaPol = A => { let s = 0; for (let i = 0; i < A.length; i++) { const p = A[i], q = A[(i + 1) % A.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
function dentroPol(p, A) { let r = false; for (let i = 0, j = A.length - 1; i < A.length; j = i++) { const a = A[i], b = A[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; }
// f(x, y) < 0 dentro; caja [x0, y0, x1, y1]; paso h → [{ c (antihorario), h: [agujeros] }]
function formas(f, caja, h, tol = h * 0.1) {
  let [x0, y0, x1, y1] = caja; x0 -= 2 * h; y0 -= 2 * h; x1 += 2 * h; y1 += 2 * h;
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, F = new Float64Array(nx * ny);
  // (el borde de la rejilla cuenta siempre como fuera: si la forma se sale de la caja, se corta recta en vez de dejar contornos abiertos)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let v = f(x0 + i * h, y0 + j * h); if (v === 0 || v !== v) v = 1e-12; if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) v = Math.max(v, h * 0.5); F[j * nx + i] = v; }
  const sig = new Map(), pos = new Map();
  const P = id => { if (pos.has(id)) return; const k = id >> 1, i = k % nx, j = (k / nx) | 0, a = F[k];
    if (id & 1) { const b = F[k + nx], t = a / (a - b); pos.set(id, [x0 + i * h, y0 + (j + t) * h]); } else { const b = F[k + 1], t = a / (a - b); pos.set(id, [x0 + (i + t) * h, y0 + j * h]); } };
  const sg = (a, b) => { P(a); P(b); sig.set(a, b); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, A = F[k] < 0, B = F[k + 1] < 0, C = F[k + nx + 1] < 0, D = F[k + nx] < 0;
    const code = (A ? 1 : 0) | (B ? 2 : 0) | (C ? 4 : 0) | (D ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const e0 = 2 * k, e1 = 2 * (k + 1) + 1, e2 = 2 * (k + nx), e3 = 2 * k + 1;
    const cen = F[k] + F[k + 1] + F[k + nx + 1] + F[k + nx] < 0;
    switch (code) {
      case 1: sg(e0, e3); break; case 2: sg(e1, e0); break; case 4: sg(e2, e1); break; case 8: sg(e3, e2); break;
      case 3: sg(e1, e3); break; case 6: sg(e2, e0); break; case 12: sg(e3, e1); break; case 9: sg(e0, e2); break;
      case 7: sg(e2, e3); break; case 11: sg(e1, e2); break; case 13: sg(e0, e1); break; case 14: sg(e3, e0); break;
      case 5: if (cen) { sg(e0, e1); sg(e2, e3); } else { sg(e0, e3); sg(e2, e1); } break;
      case 10: if (cen) { sg(e3, e0); sg(e1, e2); } else { sg(e1, e0); sg(e3, e2); } break;
    }
  }
  const lazos = [], visto = new Set();
  for (const s of sig.keys()) {
    if (visto.has(s)) continue;
    const Lz = []; let cur = s;
    while (cur !== undefined && !visto.has(cur)) { visto.add(cur); Lz.push(pos.get(cur)); cur = sig.get(cur); }
    if (Lz.length > 2) { const q = simplificar(Lz, tol); if (q.length > 2 && Math.abs(areaPol(q)) > h * h * 0.5) lazos.push(q); }
  }
  const ext = lazos.filter(A => areaPol(A) > 0).map(c => ({ c, h: [], a: areaPol(c) })), hs = lazos.filter(A => areaPol(A) < 0);
  for (const hh of hs) { let best = null; for (const e of ext) if (dentroPol(hh[0], e.c) && (!best || e.a < best.a)) best = e; if (best) best.h.push(hh); }
  return ext;
}

// ------------------------------------------------------------------ ruedas dentadas de relojería
// contorno de N dientes de módulo m (mm): flancos radiales hasta el círculo primitivo, punta en ojiva y fondo redondeado (dentado
// cicloidal de reloj). o: ha, hf (alto de la punta y del fondo, × m), esp (grueso del diente en el primitivo, fracción del paso)
function dentado(N, m, o = {}) {
  const rp = m * N / 2, ha = (o.ha ?? 1.35) * m, hf = (o.hf ?? 1.6) * m, ra = rp + ha, rf = rp - hf;
  const paso = TAU / N, b = (o.esp ?? 0.46) * paso / 2, nt = o.nt ?? 5, nr = o.nr ?? 4, pts = [];
  const P = (r, a) => pts.push([r * Math.cos(a), r * Math.sin(a)]);
  for (let i = 0; i < N; i++) {
    const a = i * paso;
    P(rf, a - b); P(rp, a - b);
    for (let k = 1; k < nt; k++) { const f = k / nt * PI / 2; P(rp + ha * Math.sin(f), a - b * Math.cos(f)); }
    P(ra, a);
    for (let k = nt - 1; k >= 1; k--) { const f = k / nt * PI / 2; P(rp + ha * Math.sin(f), a + b * Math.cos(f)); }
    P(rp, a + b); P(rf, a + b);
    for (let k = 1; k < nr; k++) { const t = k / nr; P(rf - 0.28 * m * Math.sin(PI * t), lerp(a + b, a + paso - b, t)); }
  }
  return pts;
}
// agujeros de los brazos (croisillons): n brazos curvos de ancho w entre el cubo (rc) y la llanta (ri); esquinas redondeadas
function brazos(rc, ri, n, w, curva = 0.5, h = 0.03) {
  const f = (x, y) => {
    const r = Math.hypot(x, y); if (r < rc - 0.5 || r > ri + 0.5) return 1;
    let a = Math.atan2(y, x) - curva * (r - rc) / (ri - rc); const p = TAU / n; a = ((a % p) + p) % p; a = Math.min(a, p - a);
    const dArm = a * r - w / 2;
    return smax(smax(rc - r, r - ri, w * 0.5), -dArm, w * 0.45);
  };
  return formas(f, [-ri, -ri, ri, ri], h).map(s => s.c);
}

// ================================================================== TEXTURAS (procedurales, una vez)
let TX = null;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function texF(w, h, f, srgb = false) {   // f(i) → v o [r, g, b] (0–1)
  const c = lienzo(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = f(i), [r, gg, b] = Array.isArray(v) ? v : [v, v, v]; im.data[4 * i] = cl(r) * 255; im.data[4 * i + 1] = cl(gg) * 255; im.data[4 * i + 2] = cl(b) * 255; im.data[4 * i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function normales(H, w, h, k) {    // relieve → mapa de normales (se repite en los dos sentidos)
  const c = lienzo(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xl = (x - 1 + w) % w, xr = (x + 1) % w, yu = (y - 1 + h) % h, yd = (y + 1) % h;
    const dx = (H[y * w + xr] - H[y * w + xl]) * k, dy = (H[yd * w + x] - H[yu * w + x]) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const repetir = (t, a, b = a, ox = 0, oy = 0) => { const c = t.clone(); c.repeat.set(a, b); c.offset.set(ox, oy); c.needsUpdate = true; return c; };
function texturas() {
  if (TX) return TX; TX = {};
  // PERLADO de la platina: círculos de 1,6 mm que se pisan (cada uno encima del anterior), cada uno con su cuenco, su inclinación y sus
  // surcos concéntricos; la baldosa cubre 6,2 mm
  { const W = 512, T = 6.2, k = W / T, paso = 0.62, rc = 0.80, n = Math.round(T / paso), due = new Int32Array(W * W).fill(-1), C = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) C.push([(i + 0.5 * (j % 2)) * paso * k, j * paso * k]);
    C.forEach(([cx, cy], q) => { const r = rc * k; for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) due[((y % W + W) % W) * W + ((x % W + W) % W)] = q; });
    const H = new Float32Array(W * W), R = new Float32Array(W * W), Cc = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, q = due[i]; if (q < 0) { H[i] = 0; R[i] = 0.4; Cc[i] = 1; continue; }
      let dx = x - C[q][0], dy = y - C[q][1]; dx -= Math.round(dx / W) * W; dy -= Math.round(dy / W) * W;
      const d = Math.hypot(dx, dy) / (rc * k), al = rnd(q * 3.1 + 1) * TAU, dmm = Math.hypot(dx, dy) / k;
      H[i] = 0.9 * d * d + 0.35 * (dx * Math.cos(al) + dy * Math.sin(al)) / (rc * k) + 0.05 * Math.sin(TAU * dmm / 0.045 + q);
      R[i] = 0.26 + 0.14 * rnd(q * 7.7 + 2) + 0.06 * d; Cc[i] = 0.9 + 0.12 * rnd(q * 5.3 + 4);
    }
    TX.perlN = normales(H, W, W, 2.2); TX.perlR = texF(W, W, i => R[i]); TX.perlC = texF(W, W, i => Cc[i], true); TX.perlT = T; }
  // CÔTES DE GENÈVE de los puentes: franjas de 1,6 mm, cada una abombada y con su degradado, y arcos finos de la muela; baldosa de 8 mm
  { const W = 512, T = 8, k = W / T, w = 1.6, H = new Float32Array(W * W), R = new Float32Array(W * W), n = ruido(W, W, 3, 3, 21);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, ym = y / k, xm = x / k, s = Math.floor(ym / w), v = ym / w - s;
      const xc = (Math.round(xm / 1.0 + s * 0.37) - s * 0.37) * 1.0, dist = Math.hypot(xm - xc, ym - (s * w - 1.1));
      H[i] = 0.55 * Math.sin(PI * v) + 0.45 * v + 0.035 * Math.sin(TAU * dist / 0.05) + 0.02 * n[i];
      R[i] = 0.17 + 0.07 * (0.5 + 0.5 * Math.sin(TAU * dist / 0.05)) + 0.05 * n[i] + 0.06 * sm(v, 0.85, 1);
    }
    TX.cotesN = normales(H, W, W, 2.6); TX.cotesR = texF(W, W, i => R[i]); TX.cotesT = T; }
  // GRANO CIRCULAR (ruedas y biseles): surcos concéntricos al azar; varía solo en u (u = radio en mm); la baldosa cubre 3 mm
  { const W = 1024, Hh = 4, h = new Float32Array(W * Hh), R = new Float32Array(W * Hh); let a = 0.5, b = 0.5;
    for (let x = 0; x < W; x++) { a = 0.55 * a + 0.45 * rnd(x * 1.37 + 5); b = 0.92 * b + 0.08 * rnd(x * 0.71 + 9); for (let y = 0; y < Hh; y++) { h[y * W + x] = a * 0.5 + b; R[y * W + x] = 0.16 + 0.12 * a; } }
    TX.granoN = normales(h, W, Hh, 0.9); TX.granoR = texF(W, Hh, i => R[i]); TX.granoT = 3; }
  // CEPILLADO recto (aluminio de los radios y de la consola): rayas a lo largo de u; varía en v; baldosa de 4 mm
  { const W = 4, Hh = 1024, h = new Float32Array(W * Hh), R = new Float32Array(W * Hh); let a = 0.5, b = 0.5;
    for (let y = 0; y < Hh; y++) { a = 0.5 * a + 0.5 * rnd(y * 1.91 + 3); b = 0.95 * b + 0.05 * rnd(y * 0.37 + 8); for (let x = 0; x < W; x++) { h[y * W + x] = 0.4 * a + b; R[y * W + x] = 0.28 + 0.14 * a; } }
    TX.cepN = normales(h, W, Hh, 0.8); TX.cepR = texF(W, Hh, i => R[i]); TX.cepT = 4; }
  // FIBRA DE CARBONO (sarga 2×2): mechas de 2,5 mm; baldosa = 8 mechas (20 mm); color, relieve y brillo distintos según la dirección
  { const W = 512, n = 8, p = W / n, H = new Float32Array(W * W), C = new Float32Array(W * W), R = new Float32Array(W * W), g = ruido(W, W, 2, 2, 33);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, a = Math.floor(x / p), b = Math.floor(y / p), hor = ((a + b) % 4) < 2, u = (x % p) / p, v = (y % p) / p;
      const s = hor ? Math.sin(PI * v) : Math.sin(PI * u), fib = hor ? Math.sin(TAU * y / 3.3) : Math.sin(TAU * x / 3.3);
      H[i] = 0.8 * Math.pow(s, 0.6) + 0.06 * fib; C[i] = (hor ? 0.105 : 0.075) * (0.85 + 0.3 * Math.pow(s, 0.5)) * (0.95 + 0.1 * g[i]); R[i] = hor ? 0.3 : 0.42;
    }
    TX.carbN = normales(H, W, W, 1.6); TX.carbC = texF(W, W, i => C[i], true); TX.carbR = texF(W, W, i => R[i]); TX.carbT = 0.02; }
  return TX;
}

// ------------------------------------------------------------------ las esferas (lienzos): escalas, números y rótulos impresos
// El lienzo cubre ±D/2 mm alrededor del centro de la esfera; la malla lleva UV = (x, y) en mm → repeat 1/D, offset 0,5.
const TINTA = '#e9e9e4', FONDO_ESF = '#2a2c2f', FONDO_ESF2 = '#212326';
function lienzoEsfera(px, D) {
  const c = lienzo(px, px), g = c.getContext('2d'), k = px / D, X = x => px / 2 + x * k, Y = y => px / 2 - y * k;
  const F = window.FontFace && document.fonts && document.fonts.check && document.fonts.check('600 20px InterK') ? 'InterK' : 'Arial';
  const anillo = (r0, r1, col) => { g.fillStyle = col; g.beginPath(); g.arc(px / 2, px / 2, r1 * k, 0, TAU); g.arc(px / 2, px / 2, r0 * k, 0, TAU, true); g.fill(); };
  const raya = (r0, r1, th, w, col = TINTA, cx = 0, cy = 0) => { const [a, b] = pol(r0, th), [c2, d] = pol(r1, th); g.strokeStyle = col; g.lineWidth = w * k; g.lineCap = 'butt'; g.beginPath(); g.moveTo(X(cx + a), Y(cy + b)); g.lineTo(X(cx + c2), Y(cy + d)); g.stroke(); };
  const texto = (s, x, y, alto, peso = 600, col = TINTA) => { g.fillStyle = col; g.font = `${peso} ${alto * k * 1.32}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, X(x), Y(y)); };
  const arco = (r, a0, a1, w, col = TINTA, cx = 0, cy = 0) => { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); g.arc(X(cx), Y(cy), r * k, a0 - PI / 2, a1 - PI / 2); g.stroke(); };
  return { c, g, k, X, Y, anillo, raya, texto, arco };
}
const ANG0 = gr(-135), BARRIDO = gr(270);
const angEscala = (v, max) => ANG0 + BARRIDO * cl(v / max);
function texEsferaCentral() {
  const E = lienzoEsfera(2048, 104), { anillo, raya, texto, arco } = E;
  anillo(41.0, 52, FONDO_ESF); anillo(28.0, 37.0, FONDO_ESF2);
  // velocímetro: 0–550 km/h; rayas cada 5 y cada 10; los números cada 50 (los índices de cada 50 van aplicados, en relieve)
  arco(51.0, ANG0, ANG0 + BARRIDO, 0.12);
  for (let v = 0; v <= 550; v += 5) { const th = angEscala(v, 550); if (v % 50) raya(v % 10 ? 49.6 : 48.9, 50.95, th, v % 10 ? 0.14 : 0.2); }
  for (let v = 0; v <= 550; v += 50) { const [x, y] = pol(44.6, angEscala(v, 550)); texto(String(v), x, y, 2.55); }
  texto('km/h', 0, -46.2, 2.0, 600);
  // cuentavueltas: 0–10 (×1000/min); rayas cada 250; zona alta (9–10) rayada
  for (let v = 0; v <= 10000; v += 250) { const th = angEscala(v, 10000); if (v % 1000) raya(v % 500 ? 35.4 : 34.9, 36.2, th, v % 500 ? 0.12 : 0.18); }
  for (let v = 0; v <= 10; v++) { const [x, y] = pol(31.0, angEscala(v * 1000, 10000)); texto(String(v), x, y, 2.3); }
  for (let v = 9000; v <= 10000; v += 62.5) raya(28.6, 29.7, angEscala(v, 10000), 0.1, '#a7a9ab');
  arco(29.9, angEscala(9000, 10000), angEscala(10000, 10000), 0.1, '#a7a9ab');
  texto('×1000/min', 0, 26.0 + 3.2, 1.25, 600, '#b9bbbc');
  const t = new THREE.CanvasTexture(E.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / 104, 1 / 104); t.offset.set(0.5, 0.5); return t;
}
// reloj de la izquierda: tres pequeños (temperatura arriba, gasolina abajo a la izquierda, batería abajo a la derecha), cada uno de 120°
const MINI = [
  { n: 'temp', c: [0, 9.0], min: 50, max: 130, marcas: [[50, '50'], [90, '90'], [130, '130']], rot: '°C' },
  { n: 'gas', c: [-8.3, -5.2], min: 0, max: 1, marcas: [[0, '0'], [0.5, '½'], [1, '1']], rot: 'gas' },
  { n: 'bat', c: [8.3, -5.2], min: 0, max: 1, marcas: [[0, '0'], [0.5, '50'], [1, '100']], rot: '%' },
];
const MINI_A = gr(120);
const angMini = (q, v) => -MINI_A / 2 + MINI_A * cl((v - q.min) / (q.max - q.min));
function texEsferaIzq() {
  const E = lienzoEsfera(1024, 52), { anillo, raya, texto, arco, g, X, Y, k } = E;
  anillo(20.6, 26, FONDO_ESF);
  for (let i = 0; i < 120; i++) raya(i % 5 ? 24.1 : 23.4, 25.2, i * TAU / 120, i % 5 ? 0.11 : 0.16);
  for (const q of MINI) {
    const [cx, cy] = q.c; g.fillStyle = FONDO_ESF2; g.beginPath(); g.arc(X(cx), Y(cy), 6.75 * k, 0, TAU); g.arc(X(cx), Y(cy), 4.45 * k, 0, TAU, true); g.fill();
    for (let i = 0; i <= 8; i++) { const th = -MINI_A / 2 + MINI_A * i / 8; const [a, b] = pol(5.6, th), [c2, d] = pol(6.55, th); g.strokeStyle = TINTA; g.lineWidth = (i % 4 ? 0.12 : 0.2) * k; g.beginPath(); g.moveTo(X(cx + a), Y(cy + b)); g.lineTo(X(cx + c2), Y(cy + d)); g.stroke(); }
    for (const [v, s] of q.marcas) { const [a, b] = pol(4.95, angMini(q, v)); texto(s, cx + a * 0.9, cy + b * 0.9 - 0.15, 0.95); }
    if (q.rot === 'gas') {   // surtidor (dibujo, no letras)
      g.fillStyle = TINTA; const x0 = X(cx - 0.55), y0 = Y(cy - 2.6); g.fillRect(x0, y0 - 1.3 * k, 0.8 * k, 1.3 * k); g.fillRect(x0 + 0.85 * k, y0 - 1.0 * k, 0.25 * k, 0.8 * k);
    } else if (q.rot === '%') {   // batería
      g.strokeStyle = TINTA; g.lineWidth = 0.12 * k; g.strokeRect(X(cx - 0.75), Y(cy - 2.0), 1.4 * k, 0.75 * k); g.fillStyle = TINTA; g.fillRect(X(cx + 0.65), Y(cy - 2.2), 0.18 * k, 0.35 * k);
    } else texto(q.rot, cx, cy - 2.4, 1.0);
  }
  const t = new THREE.CanvasTexture(E.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / 52, 1 / 52); t.offset.set(0.5, 0.5); return t;
}
function texEsferaDer() {
  const E = lienzoEsfera(1024, 52), { anillo, raya, texto, arco } = E;
  anillo(18.6, 26, FONDO_ESF);
  arco(25.0, ANG0, ANG0 + BARRIDO, 0.1);
  for (let v = 0; v <= 1800; v += 50) { const th = angEscala(v, 1800); raya(v % 300 ? (v % 100 ? 24.0 : 23.5) : 23.0, 24.95, th, v % 300 ? 0.11 : 0.2); }
  for (let v = 0; v <= 1800; v += 300) { const [x, y] = pol(20.9, angEscala(v, 1800)); texto(String(v), x, y, 1.35); }
  texto('CV', 0, -21.6, 1.5);
  const t = new THREE.CanvasTexture(E.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / 52, 1 / 52); t.offset.set(0.5, 0.5); return t;
}

// ================================================================== MATERIALES
let MAT = null;
function materiales(S) {
  if (MAT) return MAT;
  const T = texturas(), R = S.R, std = o => new THREE.MeshStandardMaterial(o);
  const M = MAT = {};
  const perl = 1 / T.perlT, cot = 1 / T.cotesT;
  // el reloj (los colores van todos en grises; se distinguen por el tono y el acabado)
  M.platina = std({ color: 0x8a8e93, map: repetir(T.perlC, perl), metalness: 1, roughness: 1, roughnessMap: repetir(T.perlR, perl), normalMap: repetir(T.perlN, perl), normalScale: k2(0.55) });
  M.puente = std({ color: 0xb9bdc1, metalness: 1, roughness: 1, roughnessMap: repetir(T.cotesR, cot), normalMap: repetir(T.cotesN, cot), normalScale: k2(0.5) });
  M.anglado = std({ color: 0xd6d9dc, metalness: 1, roughness: 0.07 });                         // cantos de los puentes, pulidos a espejo
  M.rueda = std({ color: 0xc6c9cc, metalness: 1, roughness: 1, roughnessMap: repetir(T.granoR, 1 / T.granoT, 1), normalMap: repetir(T.granoN, 1 / T.granoT, 1), normalScale: k2(0.35) });
  M.tambor = std({ color: 0x5d6166, metalness: 1, roughness: 1, roughnessMap: repetir(T.granoR, 1 / T.granoT, 1), normalMap: repetir(T.granoN, 1 / T.granoT, 1), normalScale: k2(0.3) });
  M.tornillo = std({ color: 0x45494e, metalness: 1, roughness: 0.14 });   // los «tornillos azulados» de relojería, aquí acero pavonado gris
  M.engaste = std({ color: 0xcfd2d5, metalness: 1, roughness: 0.09 });
  M.rubi = new THREE.MeshPhysicalMaterial({ color: 0x66323a, roughness: 0.06, metalness: 0, ior: 1.77, emissive: 0x1a0507 });
  M.esfera = std({ map: texEsferaCentral(), roughness: 0.52, metalness: 0 });
  M.esferaIzq = std({ map: texEsferaIzq(), roughness: 0.52, metalness: 0 });
  M.esferaDer = std({ map: texEsferaDer(), roughness: 0.52, metalness: 0 });
  M.indice = std({ color: 0xdcdfe1, metalness: 1, roughness: 0.08 });
  M.aguja = std({ color: 0xd2d5d8, metalness: 1, roughness: 0.1 });
  M.agujaOsc = std({ color: 0x52565b, metalness: 1, roughness: 0.12 });
  M.lume = std({ color: 0xe4e4df, metalness: 0, roughness: 0.55 });
  M.bisel = std({ color: 0xb1b5b9, metalness: 1, roughness: 1, roughnessMap: repetir(T.granoR, 1, 1 / T.granoT), normalMap: repetir(T.granoN, 1, 1 / T.granoT), normalScale: k2(0.25) });
  M.marco = std({ color: 0x8d9195, metalness: 1, roughness: 1, roughnessMap: repetir(T.cepR, 1, 1 / T.cepT), normalMap: repetir(T.cepN, 1, 1 / T.cepT), normalScale: k2(0.25) });
  M.marcoCanto = std({ color: 0xc8cbce, metalness: 1, roughness: 0.12 });
  M.caja = std({ color: 0x3b3e42, metalness: 0.9, roughness: 0.42 });
  M.hueco = std({ color: 0x17181a, metalness: 0.5, roughness: 0.6 });
  // el cristal de zafiro: solo refleja (mezcla aditiva: la luz del reflejo se suma a lo de detrás), con el índice del zafiro
  M.U = { zaf: { value: 0 }, barr: { value: -1 } };
  M.cristal = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.03, ior: 1.77, specularIntensity: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  M.cristal.onBeforeCompile = s => {
    s.uniforms.uZaf = M.U.zaf; s.uniforms.uBarr = M.U.barr;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl; uniform float uZaf, uBarr;')
      .replace('#include <opaque_fragment>', `{ float d = (vPl.x * 0.6 - vPl.y * 0.8) / 70.0 - uBarr; float b = exp(-d * d * 420.0) + 0.35 * exp(-(d - 0.06) * (d - 0.06) * 2600.0);
          outgoingLight += vec3(0.62, 0.63, 0.65) * b * uZaf; }
        #include <opaque_fragment>`);
  };
  M.cristal.customProgramCacheKey = () => 'cristalZafiro';
  // el volante
  M.cuero = R.pbr('cuero', { rep: [1 / 60, 1 / 60], color: 0x2c2d30, rough: 1, sinColor: true, normal: 0.7, ao: false });
  M.cuero.vertexColors = true;
  M.costura = std({ color: 0x9d9fa1, roughness: 0.75, metalness: 0 });
  M.alu = std({ color: 0xaeb2b6, metalness: 1, roughness: 1, roughnessMap: repetir(T.cepR, 1, 1 / T.cepT), normalMap: repetir(T.cepN, 1, 1 / T.cepT), normalScale: k2(0.3) });
  M.aluPul = std({ color: 0xc9ccd0, metalness: 1, roughness: 0.14 });
  M.buje = std({ color: 0x45484d, metalness: 0.85, roughness: 0.38 });
  M.columna = std({ color: 0x1e1f21, metalness: 0, roughness: 0.6 });
  // la cabina (metros)
  M.asiento = R.pbr('cuero', { rep: [6, 6], color: 0xffffff, rough: 1, sinColor: true, normal: 0.8, ao: false }); M.asiento.vertexColors = true;
  M.salpicadero = R.pbr('cuero', { rep: [5, 5], color: 0x2a2b2d, rough: 1, sinColor: true, normal: 0.7, ao: false });
  M.moqueta = R.pbr('moqueta', { rep: [3, 3], color: 0x37383b, rough: 1, sinColor: true, normal: 1, ao: false });
  M.carbono = std({ color: 0xffffff, map: repetir(T.carbC, 1 / T.carbT), metalness: 0.15, roughness: 1, roughnessMap: repetir(T.carbR, 1 / T.carbT), normalMap: repetir(T.carbN, 1 / T.carbT), normalScale: k2(0.35) });
  M.aluCab = std({ color: 0xb3b7bb, metalness: 1, roughness: 0.3 });
  M.goma = std({ color: 0x1c1d1f, metalness: 0, roughness: 0.85 });
  M.oscuro = std({ color: 0x101112, metalness: 0, roughness: 0.7 });
  M.vidrioCab = new THREE.MeshPhysicalMaterial({ color: 0xa8adb2, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false });
  return M;
}

// ================================================================== EL CUADRO (en mm)
// Las capas del despiece, de atrás adelante, y cuánto se separan a despiece = 1 (mm, hacia el conductor)
const CAPAS = ['caja', 'platina', 'engranajes', 'puentes', 'sueltos', 'esferas', 'agujas', 'cristal'];
const SEP = [0, 10, 20, 31, 42, 54, 66, 80];
// las tres esferas: centro (mm) y cotas de su pila (z): central y laterales (estas, algo más atrás)
const DC = { x: 0, y: 0 }, DI = { x: -94, y: -10 }, DD = { x: 94, y: -10 };
const ZC = { platina: [-19.0, -17.0], tambor: -14.1, LA: -15.8, LB: -14.6, LC: -13.4, puente: [-12.6, -11.2], tacom: [-9.6, -9.0], aro: [-7.0, -6.5, -3.0], aguja: [-2.25, -2.0], tacAg: [-3.05, -2.79] };
const ZL = { platina: [-13.0, -11.0], tambor: -10.1, LB: -9.6, LR: -10.2, LRi: -9.3, puente: [-8.8, -7.6] };
const MC = 0.24, ML = 0.2;   // módulos (mm) de los trenes del centro y de los laterales

// los trenes de engranajes: cada «móvil» (rueda + piñón + eje) con su sitio, sus dientes y a quién engrana. «ref»: la rueda intermedia de su
// tren (la de referencia para «engranajes»). Ángulo de cada móvil = fase + rel·(engranajes + ángulo que pone la aguja en la intermedia).
function trenes() {
  const T = [];
  // velocímetro: rueda de la aguja (72) ← piñón de 12 de la intermedia (60) ← piñón de 10 del motor
  const aS = gr(-105), IS = pol(MC * (72 + 12) / 2, aS), MS = [IS[0] + 8.4 * Math.sin(gr(-35)), IS[1] + 8.4 * Math.cos(gr(-35))];
  T.push({ id: 'HS', d: DC, x: 0, y: 0, N: 72, m: MC, z: ZC.LB, eje: [ZC.platina[1], ZC.aguja[0] + 0.2], rEje: 0.5, br: 5, cur: 0.55, aguja: 'vel' });
  T.push({ id: 'IS', d: DC, x: IS[0], y: IS[1], N: 60, n: 12, m: MC, z: ZC.LC, pin: [ZC.LB - 0.45, ZC.LC - 0.2], eje: [ZC.platina[1], ZC.puente[1] - 0.25], br: 4, cur: 0.35, de: 'HS' });
  T.push({ id: 'MS', d: DC, x: MS[0], y: MS[1], n: 10, m: MC, pin: [ZC.LC - 0.3, ZC.LC + 0.3], eje: [ZC.tambor, ZC.puente[1] - 0.25], de: 'IS', motor: 4.6 });
  // cuentavueltas: rueda de la aguja (56) ← piñón de 14 de la intermedia (50) ← piñón de 10 del motor
  const aT = gr(100), IT = pol(MC * (56 + 14) / 2, aT), MT = [IT[0] + 7.2 * Math.sin(gr(40)), IT[1] + 7.2 * Math.cos(gr(40))];
  T.push({ id: 'HT', d: DC, x: 0, y: 0, N: 56, m: MC, z: ZC.LA, eje: [ZC.platina[1], ZC.tacAg[0] + 0.2], rEje: 0.8, br: 5, cur: -0.5, aguja: 'rpm' });
  T.push({ id: 'IT', d: DC, x: IT[0], y: IT[1], N: 50, n: 14, m: MC, z: ZC.LC, pin: [ZC.LA - 0.45, ZC.LC - 0.2], eje: [ZC.platina[1], ZC.puente[1] - 0.25], br: 4, cur: -0.35, de: 'HT' });
  T.push({ id: 'MT', d: DC, x: MT[0], y: MT[1], n: 10, m: MC, pin: [ZC.LC - 0.3, ZC.LC + 0.3], eje: [ZC.tambor, ZC.puente[1] - 0.25], de: 'IT', motor: 4.2 });
  // reloj de la izquierda: en cada pequeño, rueda de la aguja (30) ← piñón de 8 del motor
  const dirM = { temp: 40, gas: -120, bat: 120 };
  for (const q of MINI) {
    const [cx, cy] = q.c, a = gr(dirM[q.n]), mx = cx + ML * (30 + 8) / 2 * Math.sin(a), my = cy + ML * (30 + 8) / 2 * Math.cos(a);
    T.push({ id: 'H' + q.n, d: DI, x: cx, y: cy, N: 30, m: ML, z: ZL.LB, eje: [ZL.platina[1], -5.1], rEje: 0.3, br: 4, cur: 0.4, aguja: q.n, ref: true });
    T.push({ id: 'M' + q.n, d: DI, x: mx, y: my, n: 8, m: ML, pin: [ZL.LB - 0.4, ZL.LB + 0.4], eje: [ZL.tambor, ZL.puente[0] - 0.3], de: 'H' + q.n, motor: 2.0 });
  }
  // reloj de la derecha (potencia): rueda de la aguja (60) ← piñón de 12 de la intermedia (40) ← piñón de 8 del motor
  const IP = pol(ML * (60 + 12) / 2, gr(-125)), MP = [IP[0] + ML * (40 + 8) / 2 * Math.sin(gr(-50)), IP[1] + ML * (40 + 8) / 2 * Math.cos(gr(-50))];
  T.push({ id: 'HP', d: DD, x: 0, y: 0, N: 60, m: ML, z: ZL.LR, eje: [ZL.platina[1], -3.3], rEje: 0.4, br: 5, cur: 0.5, aguja: 'pot' });
  T.push({ id: 'IP', d: DD, x: IP[0], y: IP[1], N: 40, n: 12, m: ML, z: ZL.LRi, pin: [ZL.LR - 0.4, ZL.LRi - 0.2], eje: [ZL.platina[1], ZL.puente[1] - 0.25], br: 4, cur: 0.35, de: 'HP' });
  T.push({ id: 'MP', d: DD, x: MP[0], y: MP[1], n: 8, m: ML, pin: [ZL.LRi - 0.3, ZL.LRi + 0.3], eje: [ZL.tambor + 0.4, ZL.puente[1] - 0.25], de: 'IP', motor: 2.4 });
  // relaciones y fases: el que engrana con su «de» gira al revés, con la relación de dientes; las fases se eligen para que los dientes
  // de uno caigan en los huecos del otro en la línea de centros (sA + sB = ½ de paso)
  const P = {}; for (const t of T) P[t.id] = t;
  for (const t of T) {
    if (!t.de) { t.rel0 = 1; t.fase = 0; continue; }
    const p = P[t.de];
    // engrana: si p tiene rueda y t piñón (p → t por el piñón de t) o p tiene piñón y t rueda
    const Np = p.n && !t.n ? p.n : p.N, Nt = t.n || t.N;   // dientes que se tocan
    t.rel0 = -p.rel0 * Np / Nt;
    const ax = p.x - t.x, ay = p.y - t.y, phi = Math.atan2(t.y - p.y, t.x - p.x);   // dirección de p a t (ángulo matemático)
    const pA = TAU / Np, pB = TAU / Nt, sA = (phi - p.fase) / pA;
    t.fase = phi + PI - pB * (0.5 - sA);
    void ax; void ay;
  }
  // «rel»: relación respecto a la intermedia de su tren (o a la rueda de la aguja, en los pequeños de la izquierda)
  for (const t of T) {
    let r = t; while (r.de) r = P[r.de];
    const tren = T.filter(u => { let q = u; while (q.de) q = P[q.de]; return q === r; });
    const ref = tren.find(u => u.ref) || tren.find(u => u.de === r.id && u.N) || r;
    t.rel = t.rel0 / ref.rel0; t.H = r;
    t.relH = t.rel0;       // relación respecto a la rueda de la aguja (rel0 de la rueda de la aguja = 1)
    t.refH = ref.rel0;     // la intermedia gira refH veces lo que la rueda de la aguja
  }
  return T;
}

// geometría de un móvil: rueda con brazos, piñón, eje con sus pivotes y el collar donde se remacha la rueda (todo en una malla)
function geoMovil(t) {
  const gs = [];
  if (t.N) {
    const rp = t.m * t.N / 2, rf = rp - 1.6 * t.m, ri = rf - Math.max(0.55, 0.11 * rp), rc = Math.max(t.rEje ? t.rEje + 0.9 : 1.0, 0.2 * rp);
    const huecos = t.br ? brazos(rc, ri, t.br, Math.max(0.42, 0.085 * rp), t.cur, Math.min(0.03, rp / 300)) : [];
    const g = extruir([{ c: dentado(t.N, t.m), h: huecos }], t.z - 0.2, t.z + 0.2, 0.04, 1, 0.75);
    gs.push(g);
    gs.push(rev([[t.rEje || 0.4, t.z + 0.2], [rc * 0.72, t.z + 0.2], [rc * 0.7, t.z + 0.42], [rc * 0.5, t.z + 0.5], [t.rEje || 0.4, t.z + 0.5]], 32));   // collar (abierto: se ve por arriba)
  }
  if (t.n) gs.push(extruir([{ c: dentado(t.n, t.m, { ha: 0.95, hf: 1.8, esp: 0.52, nt: 4, nr: 3 }) }], t.pin[0], t.pin[1], 0.03, 1, 0.75));
  const re = t.rEje || 0.32, [e0, e1] = t.eje;
  gs.push(rev([[0, e0], [re * 0.45, e0], [re * 0.45, e0 + 0.35], [re, e0 + 0.5], [re, e1 - 0.5], [re * 0.45, e1 - 0.35], [re * 0.45, e1 - 0.05], [0, e1]], 16, { cerrado: true }));
  const g = unir(gs);
  return uvPor(g, (x, y, z) => [Math.hypot(x, y), z]);
}

// tornillo de relojería (cabeza de radio 1, combada y con su ranura; caña hacia abajo). Origen: centro de la cara de abajo de la cabeza
function geoTornillo() {
  const R = 1, Rt = 0.86, H = 0.62, cu = 0.1, s = 0.13, zs = H - 0.3, n = 10, gs = [];
  const zt = r => H - cu * (r / Rt) ** 2;
  // las dos mitades de la cabeza (x > s y x < −s) como rejillas que siguen la cúpula
  for (const sg of [1, -1]) {
    const P = [], I = [];
    for (let i = 0; i <= n; i++) { const x = lerp(s, Rt, i / n) * 0.9999, Ym = Math.sqrt(Math.max(0, Rt * Rt - x * x)); for (let j = 0; j <= n; j++) { const y = lerp(-Ym, Ym, j / n); P.push(sg * x, y, zt(Math.hypot(x, y))); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; if (sg > 0) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); gs.push(g);
    // pared de la ranura (x = ±s) y fondo
    const W = [], Wi = [];
    for (let j = 0; j <= n; j++) { const Ym = Math.sqrt(Rt * Rt - s * s), y = lerp(-Ym, Ym, j / n); W.push(sg * s, y, zs, sg * s, y, zt(Math.hypot(s, y))); }
    for (let j = 0; j < n; j++) { const a = 2 * j, b = a + 2; if (sg > 0) Wi.push(a, b, a + 1, b, b + 1, a + 1); else Wi.push(a, a + 1, b, b, a + 1, b + 1); }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); w.setIndex(Wi); gs.push(w);
  }
  { const Ym = Math.sqrt(Rt * Rt - s * s), P = [-s, -Ym, zs, s, -Ym, zs, s, Ym, zs, -s, Ym, zs]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); gs.push(g); }
  // extremos de la ranura (de su fondo al borde de la cúpula)
  for (const sy of [1, -1]) { const P = [], I = []; const m = 4; for (let i = 0; i <= m; i++) { const x = lerp(-s, s, i / m), y = sy * Math.sqrt(Rt * Rt - x * x); P.push(x, y, zs, x, y, zt(Rt)); } for (let i = 0; i < m; i++) { const a = 2 * i, b = a + 2; if (sy > 0) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); gs.push(g); }
  // chaflán pulido, costado, cara de abajo y caña
  gs.push(torno([[0.45, -1.5], [0.45, 0], [R, 0], [R, H - 0.22], [Rt, zt(Rt)]], 40));
  gs.push(torno([[0, -1.62], [0.45, -1.5]], 16));
  const g = unir(gs.map(q => q.index ? q.toNonIndexed() : q));
  return uvPor(pliegue(g, 0.5), () => [0, 0]);
}
// joya (rubí de agujero con su cuenco de aceite) y su engaste (chatón pulido + pivote de acero). Radio del rubí 1; origen: cara de abajo
const geoRubi = () => uvPor(rev([[0.12, 0], [1, 0], [1, 0.25], [0.9, 0.4], [0.62, 0.48], [0.34, 0.45], [0.2, 0.37], [0.12, 0.35]], 32, { cerrado: true, ang: 0.5 }), () => [0, 0]);
const geoEngaste = () => uvPor(unir([
  rev([[1.01, -0.05], [1.42, -0.05], [1.42, 0.33], [1.3, 0.42], [1.01, 0.42]], 32, { cerrado: true, ang: 0.5 }),
  rev([[0, 0.1], [0.12, 0.1], [0.12, 0.42], [0.09, 0.47], [0, 0.48]], 12, { cerrado: true }),
]), () => [0, 0]);

// ------------------------------------------------------------------ construcción del cuadro
function construirCuadro(S, M) {
  const C = new THREE.Group(); C.name = 'cuadro';
  const capa = {}; for (const n of CAPAS) { capa[n] = new THREE.Group(); capa[n].name = 'capa_' + n; C.add(capa[n]); }
  const malla = (g, m, padre, o = {}) => { const me = new THREE.Mesh(g, m); me.castShadow = !!o.sombra; me.receiveShadow = true; padre.add(me); return me; };
  const TORN = [], JOYAS = [];   // [x, y, z, escala, giro] · [x, y, zTop, escala]
  const tornillo = (x, y, z, e = 0.75) => TORN.push([x, y, z, e, rnd(TORN.length * 7.3 + 1) * PI]);
  const joya = (x, y, zTop, e = 0.85) => JOYAS.push([x, y, zTop, e]);
  const ANC = {};

  // ---------- la CAJA: cuerpo de titanio oscuro en tres lóbulos con los huecos de las esferas y el marco delantero cepillado
  const lob = (x, y) => smin(smin(sdC(x, y, DC.x, DC.y, 62.5), sdC(x, y, DI.x, DI.y, 35.5), 10), sdC(x, y, DD.x, DD.y, 35.5), 10);
  const cajaBox = [-132, -64, 132, 64];
  const fFondo = formas(lob, cajaBox, 0.25);
  const fPared = formas((x, y) => Math.max(lob(x, y), -sdC(x, y, DC.x, DC.y, 52.0), -sdC(x, y, DI.x, DI.y, 26.0), -sdC(x, y, DD.x, DD.y, 26.0)), cajaBox, 0.25);
  const fMarco = formas((x, y) => Math.max(lob(x, y) + 0.35, -sdC(x, y, DC.x, DC.y, 58.4), -sdC(x, y, DI.x, DI.y, 31.4), -sdC(x, y, DD.x, DD.y, 31.4)), cajaBox, 0.2);
  malla(unir([extruir(fFondo, -24, -20.6, 1.6, 2), extruir(fPared, -21.0, -4.0, 0.3, 1)]), M.caja, capa.caja, { sombra: true });
  // el fondo de los huecos (lo que se ve por las ventanas de las platinas): oscuro
  for (const [d, r] of [[DC, 52.0], [DI, 26.0], [DD, 26.0]]) { const g = new THREE.CircleGeometry(r, 64); g.translate(d.x, d.y, -20.98); malla(g, M.hueco, capa.caja); }
  const [mTap, mCan] = porGrupo(extruir(fMarco, -3.95, -1.0, 0.55, 1));
  malla(uvPor(mTap, (x, y) => [x, y]), M.marco, capa.caja, { sombra: true }); malla(mCan, M.marcoCanto, capa.caja, { sombra: true });

  // ---------- PLATINAS (perlado) con sus ventanas, y los tambores de los motores encima
  const plat = [];
  plat.push(extruir(formas((x, y) => {
    let f = sdC(x, y, 0, 0, 50.0); const r = Math.hypot(x, y), a = Math.atan2(x, y);
    for (const [a0, a1, r0, r1] of [[-28, 28, 18.5, 30.5], [62, 118, 22.5, 33.0], [-118, -62, 22.5, 33.0], [152, 208, 21.0, 30.0]]) {
      const am = gr((a0 + a1) / 2), da = gr((a1 - a0) / 2); let dd = a - am; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      const w = smax(smax(r0 - r, r - r1, 1.2), (Math.abs(dd) - da) * r, 1.2); f = smax(f, -w, 0.6);
    }
    return f;
  }, [-51, -51, 51, 51], 0.1), ...ZC.platina, 0.35, 1));
  const platLat = (d, ventanas) => extruir(formas((x, y) => { let f = sdC(x, y, 0, 0, 25.5); for (const w of ventanas) f = smax(f, -w(x, y), 0.5); return f; }, [-26, -26, 26, 26], 0.08).map(s => ({ c: s.c.map(([x, y]) => [x + d.x, y + d.y]), h: s.h.map(h => h.map(([x, y]) => [x + d.x, y + d.y])) })), ...ZL.platina, 0.3, 1);
  plat.push(platLat(DI, [(x, y) => sdCadena(x, y, [[-3, 16.5], [3, 16.5]], 2.2, 0), (x, y) => sdCadena(x, y, [[-15.5, 2], [-13.5, 8]], 2.0, 0), (x, y) => sdCadena(x, y, [[15.5, 2], [13.5, 8]], 2.0, 0)]));
  plat.push(platLat(DD, [(x, y) => sdCadena(x, y, [[6, 14], [13, 8]], 2.4, 0), (x, y) => sdCadena(x, y, [[8, -10], [2, -14]], 2.4, 0)]));
  malla(uvPor(unir(plat), (x, y) => [x, y]), M.platina, capa.platina);

  // ---------- TRENES DE ENGRANAJES
  const TR = trenes(), MOV = [];
  for (const t of TR) {
    const me = malla(geoMovil(t), M.rueda, capa.engranajes); me.position.set(t.d.x + t.x, t.d.y + t.y, 0); MOV.push({ t, me });
    if (t.motor) {   // tambor del motor (sobre la platina): cuerpo, tapa con grano circular y tres tornillos
      const zb = t.d === DC ? ZC.platina[1] : ZL.platina[1], zt = t.d === DC ? ZC.tambor : ZL.tambor, r = t.motor;
      const g = rev([[r - 0.15, zb], [r, zb + 0.15], [r, zt - 0.3], [r - 0.3, zt], [1.1, zt], [1.1, zt + 0.15], [0.6, zt + 0.15]], 48);
      const me2 = malla(uvPor(g, (x, y, z) => [Math.hypot(x, y), z]), M.tambor, capa.platina); me2.position.set(t.d.x + t.x, t.d.y + t.y, 0);
      for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.4; tornillo(t.d.x + t.x + Math.sin(a) * (r - 1.0), t.d.y + t.y + Math.cos(a) * (r - 1.0), zt, r > 3 ? 0.5 : 0.36); }
    }
  }
  const P = {}; for (const t of TR) P[t.id] = t;
  const abs = id => [P[id].d.x + P[id].x, P[id].d.y + P[id].y];

  // ---------- PUENTES (Côtes de Genève arriba, cantos anglados y pulidos), con los agujeros de los rubíes y de los tornillos
  const PU = [];   // { f (sdf en coordenadas absolutas), caja, z, joyas: [[x, y]], pies: [[x, y, ángulo]] }
  const pie = th => pol(39.6, gr(th));
  { // central: del pie de las 12 al de las 6 pasando por el centro (sujeta los tubos de las agujas)
    const A = pie(0), B = pie(180);
    PU.push({ f: (x, y) => smin(smin(sdSeg(x, y, A[0], A[1], B[0], B[1], 1.75), sdC(x, y, 0, 0, 4.2), 2.2), Math.min(sdC(x, y, A[0], A[1], 3.0), sdC(x, y, B[0], B[1], 3.0)), 1.6),
      caja: [-6, -43, 6, 43], z: ZC.puente, joyas: [], anillo: [0, 0], pies: [[A[0], A[1], 0], [B[0], B[1], PI]] });
  }
  for (const [id, ia, a0, a1] of [['S', 'IS', -50, -140], ['T', 'IT', 50, 140]]) {   // los de los trenes del velocímetro y del cuentavueltas
    const A = pie(a0), B = pie(a1), Mm = abs('M' + id), I = abs(ia);
    PU.push({ f: (x, y) => smin(smin(sdCadena(x, y, [A, Mm, I, B], 1.45, 1.6), Math.min(sdC(x, y, Mm[0], Mm[1], 2.55), sdC(x, y, I[0], I[1], 2.55)), 1.2), Math.min(sdC(x, y, A[0], A[1], 3.0), sdC(x, y, B[0], B[1], 3.0)), 1.6),
      caja: [Math.min(A[0], B[0], Mm[0], I[0]) - 5, Math.min(A[1], B[1], Mm[1], I[1]) - 5, Math.max(A[0], B[0], Mm[0], I[0]) + 5, Math.max(A[1], B[1], Mm[1], I[1]) + 5], z: ZC.puente, joyas: [Mm, I], pies: [[A[0], A[1], gr(a0)], [B[0], B[1], gr(a1)]] });
  }
  { // izquierda: estrella de seis brazos (a los tres ejes de las agujas y a tres pies)
    const c = [DI.x, DI.y + 0.6], H = MINI.map(q => [DI.x + q.c[0], DI.y + q.c[1]]), Fp = [61, -61, 180].map(th => { const [x, y] = pol(18.6, gr(th)); return [DI.x + x, DI.y + y, gr(th)]; });
    PU.push({ f: (x, y) => { let d = sdC(x, y, c[0], c[1], 3.0); for (const h of H) d = smin(d, smin(sdSeg(x, y, c[0], c[1], h[0], h[1], 1.05), sdC(x, y, h[0], h[1], 1.95), 0.9), 1.0); for (const p of Fp) d = smin(d, smin(sdSeg(x, y, c[0], c[1], p[0], p[1], 1.15), sdC(x, y, p[0], p[1], 2.5), 1.0), 1.0); return d; },
      caja: [DI.x - 22, DI.y - 22, DI.x + 22, DI.y + 22], z: ZL.puente, joyas: H, pies: Fp.map(([x, y, a]) => [x, y, a]), estrella: true });
  }
  { // derecha: un puente para la rueda de la aguja (del centro a un pie) y otro para la intermedia y el motor
    const c = [DD.x, DD.y], F1 = (() => { const [x, y] = pol(18.6, gr(40)); return [DD.x + x, DD.y + y]; })();
    PU.push({ f: (x, y) => smin(smin(sdSeg(x, y, c[0], c[1], F1[0], F1[1], 1.3, 1.6), sdC(x, y, c[0], c[1], 2.6), 1.0), sdC(x, y, F1[0], F1[1], 2.5), 1.0),
      caja: [DD.x - 5, DD.y - 5, F1[0] + 5, F1[1] + 5], z: ZL.puente, joyas: [], anillo: c, pies: [[F1[0], F1[1], gr(40)]], lat: true });
    const A = [DD.x + pol(18.6, gr(-80))[0], DD.y + pol(18.6, gr(-80))[1]], B = [DD.x + pol(18.6, gr(-160))[0], DD.y + pol(18.6, gr(-160))[1]], Mm = abs('MP'), I = abs('IP');
    PU.push({ f: (x, y) => smin(smin(sdCadena(x, y, [A, Mm, I, B], 1.2, 1.2), Math.min(sdC(x, y, Mm[0], Mm[1], 2.0), sdC(x, y, I[0], I[1], 2.1)), 1.0), Math.min(sdC(x, y, A[0], A[1], 2.5), sdC(x, y, B[0], B[1], 2.5)), 1.2),
      caja: [DD.x - 24, DD.y - 24, DD.x + 2, DD.y + 8], z: ZL.puente, joyas: [Mm, I], pies: [[A[0], A[1], gr(-80)], [B[0], B[1], gr(-160)]] });
  }
  const gTap = [], gCan = [];
  for (const p of PU) {
    const rj = 1.0, rt = 0.33, tor = [];
    for (const [x, y, a] of p.pies) { const tx = Math.cos(a), ty = -Math.sin(a); for (const s of [-1, 1]) tor.push([x + s * 1.25 * tx, y + s * 1.25 * ty]); }
    const agu = [...p.joyas.map(j => [j[0], j[1], rj]), ...tor.map(t => [t[0], t[1], rt])];
    if (p.anillo) agu.push([p.anillo[0], p.anillo[1], p.lat ? 0.75 : 1.25]);
    const f = (x, y) => { let d = p.f(x, y); for (const [ax, ay, r] of agu) d = Math.max(d, -sdC(x, y, ax, ay, r)); return d; };
    const [t1, c1] = porGrupo(extruir(formas(f, p.caja, 0.05, 0.004), p.z[0], p.z[1], 0.16, 1));
    gTap.push(t1); gCan.push(c1);
    for (const [x, y] of tor) tornillo(x, y, p.z[1], p.z === ZC.puente ? 0.78 : 0.62);
    for (const [x, y] of p.joyas) joya(x, y, p.z[1], p.z === ZC.puente ? 0.95 : 0.8);
    if (p.anillo && !p.lat) joya(p.anillo[0], p.anillo[1], p.z[1], 1.55);   // rubí anillo alrededor de los tubos de las agujas
    if (p.anillo && p.lat) joya(p.anillo[0], p.anillo[1], p.z[1], 0.85);
  }
  malla(uvPor(unir(gTap), (x, y) => [x * 0.94 + y * 0.34, -x * 0.34 + y * 0.94]), M.puente, capa.puentes);
  malla(unir(gCan), M.anglado, capa.puentes);

  // ---------- TORNILLOS y RUBÍES (instancias; en el despiece van sueltos, en su propia capa)
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const iT = new THREE.InstancedMesh(geoTornillo(), M.tornillo, TORN.length);
  TORN.forEach(([x, y, z, e, a], i) => { q.setFromAxisAngle(V(0, 0, 1), a); mtx.compose(V(x, y, z), q, sc.set(e, e, e)); iT.setMatrixAt(i, mtx); });
  iT.receiveShadow = true; capa.sueltos.add(iT);
  const iR = new THREE.InstancedMesh(geoRubi(), M.rubi, JOYAS.length), iE = new THREE.InstancedMesh(geoEngaste(), M.engaste, JOYAS.length);
  JOYAS.forEach(([x, y, z, e], i) => { mtx.compose(V(x, y, z - 0.3 * e), q.identity(), sc.set(e, e, e)); iR.setMatrixAt(i, mtx); iE.setMatrixAt(i, mtx); });
  iR.receiveShadow = iE.receiveShadow = true; capa.sueltos.add(iR, iE);
  ANC.rubi = [...JOYAS[4].slice(0, 2), JOYAS[4][2] + 0.15];   // el rubí del motor del velocímetro (arriba a la izquierda del centro)
  ANC.rubiDes = JOYAS.map(j => j);

  // ---------- ESFERAS: anillo del velocímetro (inclinado), anillo del cuentavueltas (300°), las de los laterales; índices aplicados
  const [zi, zo] = [ZC.aro[1], ZC.aro[2]];
  const gVel = rev([[41.5, ZC.aro[0]], [51.5, ZC.aro[0]], [51.5, zo], [51.2, zo + 0.05], [41.8, zi + 0.02], [41.5, zi]], 160, { cerrado: true, ang: 0.4 });
  const gTac = extruir(formas((x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, y); return smax(smax(28.5 - r, r - 36.5, 0.3), Math.abs(a) - gr(150) > 0 ? (Math.abs(a) - gr(150)) * r : (Math.abs(a) - gr(150)) * r, 0.6); }, [-37, -37, 37, 37], 0.05), ...ZC.tacom, 0.12, 1);
  malla(uvPor(unir([gVel, gTac]), (x, y) => [x, y]), M.esfera, capa.esferas);
  // índices aplicados (barritas facetadas y pulidas) en el velocímetro (cada 50) y en el cuentavueltas (cada 1.000)
  const barra = (largo, ancho, alto) => { const s = new THREE.Shape([V2(-ancho / 2, 0), V2(ancho / 2, 0), V2(ancho / 2, alto * 0.6), V2(0, alto), V2(-ancho / 2, alto * 0.6)]); const g = new THREE.ExtrudeGeometry(s, { depth: largo, bevelEnabled: false }); g.translate(0, 0, -largo / 2); return pliegue(g, 0.3); };
  const gi = [], incl = Math.atan2(zo - zi, 51.5 - 41.5);
  for (let v = 0; v <= 550; v += 50) { const th = angEscala(v, 550), rm = 49.2, g = barra(2.9, 0.62, 0.42); g.rotateX(-PI / 2); g.rotateX(0); g.rotateY(0); g.rotateX(incl * 0); g.rotateZ(0);
    // la barrita a lo largo del radio, apoyada en la pendiente del anillo
    g.rotateX(incl); g.rotateZ(-th); const z = zi + (rm - 41.5) * Math.tan(incl); const [x, y] = pol(rm, th); g.translate(x, y, z); gi.push(g); }
  for (let v = 0; v <= 10; v++) { const th = angEscala(v * 1000, 10000), g = barra(2.0, 0.5, 0.32); g.rotateX(-PI / 2); g.rotateZ(-th); const [x, y] = pol(33.5, th); g.translate(x, y, ZC.tacom[1]); gi.push(g); }
  malla(uvPor(unir(gi), () => [0, 0]), M.indice, capa.esferas);
  // laterales: anillo inclinado de cada uno y, en el de la izquierda, los tres pequeños (anillos planos)
  const gIz = [rev([[21.0, -4.6], [25.5, -4.6], [25.5, -2.6], [25.2, -2.55], [21.3, -4.18], [21.0, -4.2]], 128, { cerrado: true, ang: 0.4 })];
  for (const q2 of MINI) gIz.push(mover(rev([[4.45, -6.2], [6.75, -6.2], [6.75, -5.8], [4.45, -5.8]], 64, { cerrado: true, ang: 0.4 }), q2.c[0], q2.c[1]));
  const mIz = malla(uvPor(unir(gIz), (x, y) => [x, y]), M.esferaIzq, capa.esferas); mIz.position.set(DI.x, DI.y, 0);
  const mDe = malla(uvPor(rev([[18.6, -4.8], [25.5, -4.8], [25.5, -2.6], [25.2, -2.55], [18.9, -4.38], [18.6, -4.4]], 128, { cerrado: true, ang: 0.4 }), (x, y) => [x, y]), M.esferaDer, capa.esferas); mDe.position.set(DD.x, DD.y, 0);

  // ---------- AGUJAS (velocímetro, cuentavueltas, potencia y las tres pequeñas) con su punta clara
  const AG = {};
  const aguja = (nombre, d, cx, cy, f, caja, z0, z1, mat, lume, lumeCaja) => {
    const g = new THREE.Group(); g.position.set(d.x + cx, d.y + cy, 0); capa.agujas.add(g);
    malla(uvPor(extruir(formas(f, caja, 0.02, 0.002), z0, z1, Math.min(0.06, (z1 - z0) * 0.3), 1, 0.5), () => [0, 0]), mat, g);
    if (lume) malla(uvPor(extruir(formas(lume, lumeCaja, 0.02, 0.002), z1 - 0.02, z1 + 0.05, 0.015, 1), () => [0, 0]), M.lume, g);
    AG[nombre] = g; return g;
  };
  aguja('vel', DC, 0, 0, (x, y) => { let d = smin(smin(sdSeg(x, y, 0, -11, 0, 46.6, 0.92, 0.2), sdC(x, y, 0, -9.4, 2.45), 0.7), sdC(x, y, 0, 0, 1.9), 0.6); d = Math.max(d, -sdSeg(x, y, 0, 8.5, 0, 33.0, 0.4, 0.12), -sdC(x, y, 0, -9.4, 1.3), -sdC(x, y, 0, 0, 0.52)); return d; },
    [-3, -12.5, 3, 47.5], ...ZC.aguja, M.aguja, (x, y) => sdSeg(x, y, 0, 35.2, 0, 45.4, 0.33, 0.14), [-1, 34, 1, 46.5]);
  aguja('rpm', DC, 0, 0, (x, y) => { let d = smin(smin(sdSeg(x, y, 0, -7.8, 0, 32.6, 1.2, 0.45), sdC(x, y, 0, -6.2, 2.0), 0.6), sdC(x, y, 0, 0, 2.3), 0.6); d = Math.max(d, -sdSeg(x, y, 0, 6.5, 0, 21.5, 0.5, 0.28), -sdC(x, y, 0, -6.2, 1.0), -sdC(x, y, 0, 0, 0.82)); return d; },
    [-3, -9, 3, 33.5], ...ZC.tacAg, M.agujaOsc, (x, y) => sdSeg(x, y, 0, 24.0, 0, 31.6, 0.55, 0.32), [-1, 23, 1, 32.5]);
  aguja('pot', DD, 0, 0, (x, y) => { let d = smin(smin(sdSeg(x, y, 0, -5, 0, 21.6, 0.62, 0.16), sdC(x, y, 0, -4.2, 1.6), 0.5), sdC(x, y, 0, 0, 1.35), 0.5); d = Math.max(d, -sdSeg(x, y, 0, 4.6, 0, 15.2, 0.26, 0.1), -sdC(x, y, 0, -4.2, 0.8), -sdC(x, y, 0, 0, 0.42)); return d; },
    [-2, -6, 2, 22], -3.5, -3.27, M.aguja, (x, y) => sdSeg(x, y, 0, 16.2, 0, 21.0, 0.24, 0.11), [-1, 15.5, 1, 21.5]);
  for (const q2 of MINI) aguja(q2.n, DI, q2.c[0], q2.c[1], (x, y) => smin(sdSeg(x, y, 0, -1.6, 0, 6.1, 0.36, 0.13), sdC(x, y, 0, 0, 0.85), 0.4), [-1.2, -2.2, 1.2, 6.5], -5.32, -5.14, M.aguja);
  // tapas de los centros (pulidas) y tubos de las agujas
  { const g = rev([[0, ZC.aguja[1] + 0.32], [0.9, ZC.aguja[1] + 0.3], [1.55, ZC.aguja[1] + 0.12], [1.62, ZC.aguja[1]], [1.62, ZC.aguja[1] - 0.05], [0, ZC.aguja[1] - 0.05]], 40, { cerrado: true }); malla(uvPor(g, () => [0, 0]), M.aguja, AG.vel); AG.vel.children.at(-1).position.set(0, 0, 0); }
  { const g = rev([[0, -3.0], [1.0, -3.0], [1.0, -3.2], [0, -3.2]], 24, { cerrado: true }); malla(uvPor(g, () => [0, 0]), M.aguja, AG.pot); }

  // ---------- CRISTALES DE ZAFIRO y BISELES
  const cristal = (r, z0, z1, cupula) => { const p = [[0, z0], [r, z0], [r, z1 - 0.12], [r - 0.3, z1]]; for (let i = 1; i <= 12; i++) { const rr = (r - 0.3) * (1 - i / 12); p.push([rr, z1 + cupula * (1 - (rr / (r - 0.3)) ** 2)]); } return rev(p, 96, { cerrado: true, ang: 0.3 }); };
  const gCr = [cristal(51.9, 0.4, 1.95, 0.42), mover(cristal(25.9, -1.6, -0.4, 0.25), DI.x, DI.y), mover(cristal(25.9, -1.6, -0.4, 0.25), DD.x, DD.y)];
  const mCr = malla(uvPor(unir(gCr), () => [0, 0]), M.cristal, capa.cristal); mCr.renderOrder = 5;
  const bisel = (ri, ro, z0, zt, lab) => rev([[ri, z0], [ro, z0], [ro, zt - 1.4], [ro - 0.8, zt - 0.2], [ri + 2.0, zt], [ri - 1.0, zt - 0.55], [ri - 1.0, lab], [ri, lab]], 128, { cerrado: true, ang: 0.45 });
  const gBi = [bisel(52.0, 58.0, -3.95, 3.1, 2.05), mover(bisel(26.0, 31.0, -3.95, 0.7, -0.3), DI.x, DI.y), mover(bisel(26.0, 31.0, -3.95, 0.7, -0.3), DD.x, DD.y)];
  malla(uvPor(unir(gBi), (x, y, z) => [Math.atan2(y, x), Math.hypot(x - (x > 40 ? DD.x : x < -40 ? DI.x : 0), y - (Math.abs(x) > 40 ? DI.y : 0)) + z * 0.2]), M.bisel, capa.cristal, { sombra: true });

  ANC.engranaje = [abs('IS')[0], abs('IS')[1], ZC.LC];
  return { C, capa, MOV, AG, M, ANC, TORN, JOYAS };
}

// ================================================================== EL VOLANTE (mm): aro de cuero con su costura, radios y anillo de aluminio que giran
// alrededor del buje fijo; botones; buje y columna
const ARO = { Rc: 159.5, a: 15.0, b: 13.0, zc: -22 };
function geoAro() {
  const { Rc, a, b, zc } = ARO, us = [], vs = [];
  // vueltas (con vértices justo en los bordes de la franja de arriba) y sección (con vértices en la costura de dentro)
  const banda = gr(4.2), fr = [PI / 2 - banda, PI / 2 + banda];
  for (let i = 0; i <= 360; i++) us.push(i / 360 * TAU); us.push(...fr); us.sort((p, q) => p - q);
  for (let j = 0; j <= 32; j++) vs.push(j / 32 * TAU); vs.push(PI - 0.05, PI + 0.05); vs.sort((p, q) => p - q);
  const P = [], N = [], UV = [], C = [], I = [], nv = vs.length;
  for (const u of us) {
    const cu = Math.cos(u), su = Math.sin(u), marca = u > fr[0] - 1e-6 && u < fr[1] + 1e-6;
    for (const v of vs) {
      const cv = Math.cos(v), sv = Math.sin(v), r = Rc + a * cv;
      P.push(r * cu, r * su, zc + b * sv);
      const nx = b * cv, nz = a * sv, l = Math.hypot(nx, nz); N.push(nx / l * cu, nx / l * su, nz / l);
      UV.push(u * Rc, v * 15);
      const cost = Math.abs(v - PI) < 0.051 ? 0.55 : 1;
      const c = marca ? 0.62 : 0.115; C.push(c * cost, c * cost, c * cost * 1.02);
    }
  }
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < nv - 1; j++) { const p = i * nv + j, q = p + nv; I.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}
function construirVolante(S, M) {
  const W = new THREE.Group(); W.name = 'volante';
  const aro = new THREE.Group(); aro.name = 'aro'; W.add(aro);
  const malla = (g, m, padre, sombra = true) => { const me = new THREE.Mesh(g, m); me.castShadow = sombra; me.receiveShadow = true; padre.add(me); return me; };
  malla(geoAro(), M.cuero, aro);
  // costura: puntadas cruzadas sobre la junta del cuero (por dentro del aro)
  { const { Rc, a, b, zc } = ARO, n = 300, g = new THREE.CapsuleGeometry(0.42, 2.4, 2, 6); g.rotateZ(PI / 2);
    const im = new THREE.InstancedMesh(g, M.costura, n), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * TAU, r = Rc - a - 0.15, x = r * Math.cos(u), y = r * Math.sin(u);
      // la puntada cruza la junta en diagonal (una a cada lado), tumbada sobre la superficie de dentro del aro (que mira al centro)
      e.set(0, 0, 0); q.setFromEuler(e);
      const m1 = new THREE.Matrix4().makeRotationZ(u), m2 = new THREE.Matrix4().makeRotationY(PI / 2), m3 = new THREE.Matrix4().makeRotationX((i % 2 ? 1 : -1) * 0.6);
      mtx.copy(m1).multiply(m2).multiply(m3); mtx.setPosition(x, y, zc); im.setMatrixAt(i, mtx);
    }
    im.castShadow = false; im.receiveShadow = true; aro.add(im); }
  // radios (aluminio cepillado) y anillo que gira alrededor del buje, detrás del cuadro
  const radio = (sg) => formas((x, y) => { const X = sg * x; let d = sdSeg(X, y, 64, -1.5, 152, -5.5, 15.5, 11.5); d = smin(d, sdC(X, y, 84, -2, 17.5), 14); return Math.max(d, 63 - Math.hypot(x, y)); }, sg > 0 ? [58, -30, 160, 26] : [-160, -30, -58, 26], 0.2);
  const [rT, rC] = porGrupo(extruir([...radio(1), ...radio(-1)], -42, -29.5, 3.2, 3, 0.9));
  malla(uvPor(rT, (x, y) => [y, x]), M.alu, aro); malla(rC, M.alu, aro);
  malla(uvPor(rev([[57.5, -42.5], [74.5, -42.5], [74.5, -31], [73.2, -29.6], [59, -29.6], [57.5, -31]], 96, { cerrado: true, ang: 0.5 }), (x, y, z) => [z, Math.hypot(x, y)]), M.alu, aro);
  // botones de los radios (aro moleteado y tapa pulida)
  for (const sg of [1, -1]) {
    const gB = rev([[0, -27.2], [4.8, -27.2], [5.6, -27.7], [6.4, -28.4], [6.4, -29.6], [0, -29.6]], 48, { cerrado: true, ang: 0.4 });
    const gM = rev([[6.2, -29.8], [7.4, -29.8], [7.4, -27.0], [6.2, -27.0]], 60, { cerrado: true, ang: 0.3 });
    const b1 = malla(uvPor(gB, () => [0, 0]), M.aluPul, aro), b2 = malla(uvPor(gM, () => [0, 0]), M.aluPul, aro);
    b1.position.set(sg * 113, -2.5, 0); b2.position.set(sg * 113, -2.5, 0);
  }
  // buje fijo (detrás de la caja del cuadro) y columna de dirección hacia el salpicadero
  const fijo = new THREE.Group(); fijo.name = 'buje'; W.add(fijo);
  malla(uvPor(rev([[0, -23.9], [55, -23.9], [55, -50], [52, -54], [31, -68], [30, -300], [0, -300]], 64, { cerrado: true, ang: 0.5 }), () => [0, 0]), M.buje, fijo);
  malla(uvPor(rev([[30.5, -150], [44, -165], [46, -200], [46, -330], [30.5, -330]], 48, { cerrado: true, ang: 0.6 }), () => [0, 0]), M.columna, fijo);
  return { W, aro };
}

// ================================================================== LA CABINA (metros, coordenadas del coche)
// sección cerrada suave por puntos de control (Catmull-Rom cerrado) con n puntos
function suave(P, n) {
  const out = [], m = P.length;
  for (let i = 0; i < n; i++) {
    const t = i / n * m, k = Math.floor(t), u = t - k, p0 = P[(k - 1 + m) % m], p1 = P[k % m], p2 = P[(k + 1) % m], p3 = P[(k + 2) % m];
    const c = j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u ** 3);
    out.push([c(0), c(1)]);
  }
  return out;
}
// superficie por secciones (Vector3, todas con el mismo número de puntos, cerradas) con tapas; color por vértice opcional
function loft(secs, col) {
  const K = secs.length, Mn = secs[0].length, P = [], UV = [], C = [], I = [];
  const cen = s => s.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / s.length);
  // orientación: que las normales salgan hacia fuera
  const c0 = cen(secs[0]), ax = cen(secs[K - 1]).sub(c0); let Nw = V(0, 0, 0);
  for (let j = 0; j < Mn; j++) { const a = secs[0][j], b = secs[0][(j + 1) % Mn]; Nw.x += (a.y - b.y) * (a.z + b.z); Nw.y += (a.z - b.z) * (a.x + b.x); Nw.z += (a.x - b.x) * (a.y + b.y); }
  if (Nw.dot(ax) < 0) secs = secs.map(s => s.slice().reverse());
  let sv = 0;
  for (let k = 0; k < K; k++) {
    if (k) sv += cen(secs[k]).distanceTo(cen(secs[k - 1]));
    let su = 0;
    for (let j = 0; j <= Mn; j++) { const p = secs[k][j % Mn]; if (j) su += p.distanceTo(secs[k][j - 1]); P.push(p.x, p.y, p.z); UV.push(su, sv); const c = col ? col(p, k, j % Mn) : 1; C.push(c, c, c); }
  }
  for (let k = 0; k < K - 1; k++) for (let j = 0; j < Mn; j++) { const a = k * (Mn + 1) + j, b = a + 1, c = a + Mn + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  for (const [k, sg] of [[0, -1], [K - 1, 1]]) {
    const cc = cen(secs[k]), base = P.length / 3; P.push(cc.x, cc.y, cc.z); UV.push(0, 0); const c = col ? col(cc, k, -1) : 1; C.push(c, c, c);
    for (let j = 0; j < Mn; j++) { const p = secs[k][j]; P.push(p.x, p.y, p.z); UV.push(p.x, p.y); const c2 = col ? col(p, k, j) : 1; C.push(c2, c2, c2); }
    for (let j = 0; j < Mn; j++) { const a = base + 1 + j, b = base + 1 + (j + 1) % Mn; if (sg > 0) I.push(base, a, b); else I.push(base, b, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// caja redondeada (metros) con UV en metros
function cajaR(x0, x1, y0, y1, z0, z1, r = 0.01, seg = 3) { const g = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, seg, Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return uvPor(g, (x, y, z) => [x + z, y + z * 0.5]); }
// extrusión a lo largo de x de un perfil (z, y) de x0 a x1 con chaflán redondeado
function perfilX(pts, x0, x1, b = 0.006) {
  const s = new THREE.Shape(pts.map(([z, y]) => V2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, x0 + b);
  // (z_forma, y_forma, x) → (x, y, z)
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), y = p.getY(i), c = p.getZ(i); p.setXYZ(i, c, y, a); }
  g.index && g.index.array.reverse && (() => { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } })();
  if (!g.index) { const P2 = g.attributes.position.array, N2 = g.attributes.uv.array; for (let i = 0; i < P2.length; i += 9) for (let c = 0; c < 3; c++) { const t = P2[i + 3 + c]; P2[i + 3 + c] = P2[i + 6 + c]; P2[i + 6 + c] = t; } for (let i = 0; i < N2.length; i += 6) for (let c = 0; c < 2; c++) { const t = N2[i + 2 + c]; N2[i + 2 + c] = N2[i + 4 + c]; N2[i + 4 + c] = t; } }
  g.computeVertexNormals();
  return uvPor(pliegue(g, 0.6, 1e5), (x, y, z) => [x + z, y + z]);
}
function construirCabina(S, M) {
  const Cb = new THREE.Group(); Cb.name = 'cabina';
  const malla = (g, m, sombra = true) => { const me = new THREE.Mesh(g, m); me.castShadow = sombra; me.receiveShadow = true; Cb.add(me); return me; };
  const cab = L.cabina, yS = cab.suelo, tw = cab.tunel + 0.008, zR = cab.respaldo, zM = cab.mampara;
  // SUELO (moqueta) a los lados del túnel, y la tabla de los pies que sube hacia delante
  for (const sg of [1, -1]) {
    const x0 = sg > 0 ? tw : -0.73, x1 = sg > 0 ? 0.73 : -tw;
    malla(cajaR(x0, x1, yS - 0.012, yS, zM + 0.14, 1.0, 0.004, 1), M.moqueta, false);
    const g = cajaR(x0, x1, -0.006, 0.006, 0, 0.3, 0.003, 1); g.rotateX(-0.83); g.translate(0, yS + 0.002, 0.995); malla(g, M.moqueta, false);
  }
  // TÚNEL central (piel) que tapa el palo de la batería, y el trasdós de los asientos (carbono) que tapa el travesaño
  const bt = L.bateria.travesano;
  malla(cajaR(-tw, tw, yS - 0.03, L.bateria.palo.y[1] + 0.025, bt.z[1] + 0.004, L.bateria.palo.z[1] + 0.03, 0.022), M.salpicadero);
  malla(cajaR(bt.x[0] - 0.012, bt.x[1] + 0.012, yS - 0.03, bt.y[1] + 0.018, bt.z[0] - 0.006, bt.z[1] + 0.006, 0.012), M.carbono);
  // CONSOLA CENTRAL: dos costillas de aluminio, losa de cristal encima, palancas y un mando giratorio
  const yTop = L.bateria.palo.y[1] + 0.025, consP = [[0.30, yTop], [0.93, yTop], [0.93, 0.705], [0.855, 0.705], [0.30, 0.505]];
  for (const sg of [1, -1]) malla(perfilX(consP, sg * 0.062 - 0.004, sg * 0.062 + 0.004, 0.0018), M.aluCab);
  const ang = Math.atan2(0.705 - 0.505, 0.855 - 0.30), largo = Math.hypot(0.855 - 0.30, 0.2);
  { const g = cajaR(-0.072, 0.072, -0.007, 0.007, 0, largo, 0.003, 2); g.rotateX(-ang); g.translate(0, 0.505 + 0.009, 0.30); const m = malla(g, M.vidrioCab, false); m.renderOrder = 3; }
  const sobre = s => [0, 0.505 + 0.018 + s * Math.sin(ang), 0.30 + s * Math.cos(ang)];
  for (let i = 0; i < 5; i++) {
    const s = 0.33 + i * 0.045, [, y, z] = sobre(s);
    const base = rev([[0, 0], [0.0095, 0], [0.0095, 0.004], [0.006, 0.007], [0, 0.007]], 24, { cerrado: true }); base.rotateX(-PI / 2 + 0); const bm = malla(uvPor(base, () => [0, 0]), M.aluCab); bm.position.set(0, y - 0.004, z); bm.rotation.x = -ang;
    const pal = rev([[0, 0], [0.0032, 0], [0.0026, 0.026], [0.0042, 0.028], [0.0042, 0.033], [0, 0.034]], 16, { cerrado: true }); const pm = malla(uvPor(pal, () => [0, 0]), M.aluCab); pm.position.set(0, y, z); pm.rotation.x = -PI / 2 - ang + (i % 2 ? 0.35 : -0.35) + PI / 2 - 0.0; pm.rotation.order = 'YXZ'; pm.rotation.set(-ang - 0.25, 0, 0);
  }
  { const [, y, z] = sobre(0.11); const g = rev([[0, 0], [0.028, 0], [0.03, 0.004], [0.03, 0.019], [0.026, 0.024], [0, 0.025]], 64, { cerrado: true, ang: 0.4 }); g.rotateX(-PI / 2); const m = malla(uvPor(g, () => [0, 0]), M.aluCab); m.position.set(0, y - 0.004, z); m.rotation.x = -ang; }
  // SALPICADERO (piel) de lado a lado, con su moldura de aluminio y dos salidas de aire redondas
  const sal = [[1.22, 0.36], [1.02, 0.40], [0.935, 0.47], [0.885, 0.56], [0.872, 0.66], [0.878, 0.735], [0.905, 0.772], [0.95, 0.788], [1.0, 0.782], [1.08, 0.758], [1.22, 0.725]];
  malla(perfilX(sal, -0.735, 0.735, 0.012), M.salpicadero);
  for (const [x0, x1] of [[-0.70, 0.26], [0.46, 0.70]]) malla(cajaR(x0, x1, 0.598, 0.612, 0.868, 0.885, 0.004, 1), M.aluCab);
  for (const sg of [1, -1]) {
    const g = rev([[0.034, -0.01], [0.046, -0.01], [0.046, 0.004], [0.040, 0.010], [0.034, 0.010]], 48, { cerrado: true, ang: 0.4 });
    const ven = new THREE.Group(); ven.position.set(sg * 0.585, 0.69, 0.874); ven.rotation.set(PI + 0.08, 0, 0); Cb.add(ven);
    const a = new THREE.Mesh(uvPor(g, () => [0, 0]), M.aluCab); ven.add(a);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(0.035, 32), M.oscuro); fondo.position.z = -0.008; ven.add(fondo);
    for (let i = -2; i <= 2; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.002, 0.012), M.aluCab); l.position.set(0, i * 0.012, -0.001); l.rotation.x = 0.4; ven.add(l); }
  }
  // PUERTAS: panel bajo de carbono y panel alto de piel con su reposabrazos; tirador de aluminio
  for (const sg of [1, -1]) {
    malla(cajaR(sg > 0 ? 0.715 : -0.745, sg > 0 ? 0.745 : -0.715, yS, 0.46, 0.0, 0.98, 0.01), M.carbono);
    const pts = [[0.745, 0.455], [0.745, 0.75], [0.733, 0.75], [0.728, 0.62], [0.70, 0.565], [0.688, 0.535], [0.70, 0.5], [0.72, 0.475], [0.72, 0.455]];
    const s = new THREE.Shape(pts.map(([x, y]) => V2(sg * x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelOffset: -0.008, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, 0.04); malla(uvPor(pliegue(g, 0.6, 1e5), (x, y, z) => [z, y]), M.salpicadero);
    const t = new THREE.Mesh(uvPor(rev([[0, 0], [0.007, 0], [0.007, 0.13], [0, 0.13]], 16, { cerrado: true }), () => [0, 0]), M.aluCab); t.position.set(sg * 0.705, 0.615, 0.66); Cb.add(t); t.castShadow = true;
  }
  // PEDALES (lado del conductor): acelerador de suelo, freno colgado y reposapiés
  { const xA = L.cabina.cadera[0] + 0.09, xF = L.cabina.cadera[0] - 0.07;
    const acc = cajaR(-0.026, 0.026, -0.004, 0.004, 0, 0.13, 0.003, 1); acc.rotateX(-0.95); acc.translate(xA, yS + 0.03, 1.02); malla(acc, M.aluCab);
    for (let i = 0; i < 5; i++) { const g = cajaR(-0.022, 0.022, -0.0015, 0.0015, 0, 0.006, 0.001, 1); g.translate(0, 0.0045, 0.015 + i * 0.022); g.rotateX(-0.95); g.translate(xA, yS + 0.03, 1.02); malla(g, M.goma, false); }
    const brazo = cajaR(-0.008, 0.008, 0, 0.22, -0.008, 0.008, 0.004, 1); brazo.rotateX(0.25); brazo.translate(xF, 0.2, 1.08); malla(brazo, M.aluCab);
    const pad = cajaR(-0.04, 0.04, -0.035, 0.035, -0.005, 0.005, 0.004, 1); pad.rotateX(-0.55); pad.translate(xF, 0.215, 1.058); malla(pad, M.aluCab);
    const rep = cajaR(-0.04, 0.04, 0, 0.12, -0.004, 0.004, 0.004, 1); rep.rotateX(-0.75); rep.translate(L.cabina.cadera[0] + 0.24, yS + 0.03, 1.0); malla(rep, M.aluCab); }
  // ASIENTOS baquet: casco de carbono y almohadillado de piel en dos grises (centro más claro), con los pasos del arnés
  for (const sg of [1, -1]) {
    const xc = sg * (L.cabina.cadera[0] + 0.005);
    // banqueta: secciones a lo largo de z
    const z0 = 0.05, z1 = 0.56, K = 14, secB = [], secBc = [];
    for (let k = 0; k <= K; k++) {
      const u = k / K, z = lerp(z0, z1, u), yc = 0.212 + 0.055 * u, W = 0.215 - 0.018 * u * u, hb = 0.064 * (1 - 0.45 * u), redondo = k === K ? 0.82 : k === K - 1 ? 0.95 : 1;
      const ctrl = [[-W * 0.98, yc - 0.045], [W * 0.98, yc - 0.045], [W, yc + hb * 0.6], [W - 0.03, yc + hb], [W - 0.075, yc + hb * 0.8], [0.12, yc + 0.012], [0, yc], [-0.12, yc + 0.012], [-W + 0.075, yc + hb * 0.8], [-W + 0.03, yc + hb], [-W, yc + hb * 0.6]];
      secB.push(suave(ctrl, 44).map(([x, y]) => V(xc + x * redondo, lerp(yc, y, redondo), z)));
      const cc = [[-W - 0.012, yc - 0.01], [-W - 0.016, yS + 0.012], [W + 0.016, yS + 0.012], [W + 0.012, yc - 0.01], [W + 0.006, yc + 0.02], [-W - 0.006, yc + 0.02]];
      if (k <= K - 1) secBc.push(suave(cc, 28).map(([x, y]) => V(xc + x, y, z + (k === K - 1 ? 0.015 : 0))));
    }
    const tono = p => Math.abs(p.x - xc) < 0.115 ? 0.36 : 0.2;
    malla(loft(secB, tono), M.asiento); malla(loft(secBc), M.carbono);
    // respaldo: secciones a lo largo de la espina (de abajo arriba), inclinado hacia atrás
    const A0 = V(xc, 0.235, 0.085), A1 = V(xc, 0.975, -0.078), ax = A1.clone().sub(A0).normalize(), fr = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), lat = V(1, 0, 0);
    const KR = 22, secR = [], secRc = [];
    for (let k = 0; k <= KR; k++) {
      const s = k / KR, P0 = A0.clone().lerp(A1, s);
      const W = s < 0.55 ? lerp(0.225, 0.25, s / 0.55) : s < 0.78 ? lerp(0.25, 0.15, sm(s, 0.55, 0.78)) : 0.15 - 0.012 * (s - 0.78) / 0.22;
      const B = s < 0.62 ? 0.075 : lerp(0.075, 0.032, sm(s, 0.62, 0.8)), top = k >= KR - 2 ? [0.84, 0.95, 1][k - (KR - 2)] : 1, tt = k === KR ? 0.75 : k === KR - 1 ? 0.92 : 1;
      const ctrl = [[-W, -0.035], [-W - 0.006, 0.02], [-W + 0.012, B], [-W + 0.065, B * 0.82], [-0.11, 0.014], [0, 0], [0.11, 0.014], [W - 0.065, B * 0.82], [W - 0.012, B], [W + 0.006, 0.02], [W, -0.035], [W * 0.55, -0.05], [0, -0.052], [-W * 0.55, -0.05]];
      secR.push(suave(ctrl, 48).map(([x, d]) => P0.clone().addScaledVector(lat, x * tt).addScaledVector(fr, d * tt)));
      const cc = [[-W - 0.012, B * 0.55], [-W - 0.02, -0.01], [-W * 0.55, -0.072], [0, -0.078], [W * 0.55, -0.072], [W + 0.02, -0.01], [W + 0.012, B * 0.55], [W + 0.004, -0.004], [W * 0.5, -0.058], [0, -0.062], [-W * 0.5, -0.058], [-W - 0.004, -0.004]];
      secRc.push(suave(cc, 36).map(([x, d]) => P0.clone().addScaledVector(lat, x * (k === KR ? 0.9 : 1)).addScaledVector(fr, d)));
      void top;
    }
    const tonoR = p => { const x = Math.abs(p.x - xc); return x < 0.105 ? 0.36 : 0.2; };
    malla(loft(secR, tonoR), M.asiento); malla(loft(secRc), M.carbono);
    // pasos del arnés en la parte alta (rectángulos oscuros) y el hueco del cinturón
    for (const dx of [-0.065, 0.065]) { const p = A0.clone().lerp(A1, 0.86).addScaledVector(lat, dx).addScaledVector(fr, 0.002); const g = cajaR(-0.022, 0.022, -0.01, 0.01, -0.004, 0.004, 0.004, 1); g.rotateX(-Math.atan2(ax.z, ax.y)); g.translate(p.x, p.y, p.z); malla(g, M.oscuro, false); }
  }
  return Cb;
}

// ================================================================== build / set / anc
export async function build(S) {
  const M = materiales(S);
  const G = new THREE.Group(); G.name = 'cuadro_volante';
  G.position.set(...L.volante.c); G.rotation.set(L.volante.incl, PI, 0, 'XYZ'); G.updateMatrix();
  const mm = new THREE.Group(); mm.scale.setScalar(0.001); G.add(mm);
  const Q = construirCuadro(S, M); mm.add(Q.C);
  const Vo = construirVolante(S, M); mm.add(Vo.W);
  const cabina = construirCabina(S, M);
  // ángulos de las agujas (rad, en el sentido de las del reloj desde las 12)
  const angAgujas = e => {
    const vel = e.vel ?? 0;
    return { vel: angEscala(vel, 550), rpm: angEscala(e.rpm ?? 0, 10000), pot: angEscala(e.potencia ?? vel * 0.55, 1800),
      temp: angMini(MINI[0], e.temp ?? 90), gas: angMini(MINI[1], e.gasolina ?? 0.62), bat: angMini(MINI[2], e.bateria ?? 0.8) };
  };
  const capaZ = d => CAPAS.map((n, k) => SEP[k] * eio(cl(d * 1.45 - 0.45 * (CAPAS.length - 1 - k) / (CAPAS.length - 1))));
  let est = { giro: 0, des: 0, A: angAgujas({}) };
  const set = (e = {}) => {
    const giro = e.giro ?? 0, des = cl(e.despiece ?? 0), eng = e.engranajes ?? 0, A = angAgujas(e);
    Vo.aro.rotation.z = giro;
    for (const n in Q.AG) Q.AG[n].rotation.z = -A[n];
    for (const { t, me } of Q.MOV) {
      // ángulo de la rueda de la aguja (−aguja) llevado a cada móvil con su relación, más «engranajes» en la intermedia
      const th = t.H.aguja ? -A[t.H.aguja] : 0;
      me.rotation.z = t.fase + t.relH * th + t.rel * eng;
    }
    const z = capaZ(des); CAPAS.forEach((n, k) => { Q.capa[n].position.z = z[k]; });
    const zaf = cl(e.zafiro ?? 0), rub = cl(e.rubi ?? 0);
    M.U.zaf.value = zaf; M.U.barr.value = e.t !== undefined ? ((e.t / 1.4) % 1) * 1.7 - 0.85 : lerp(-0.85, 0.85, zaf);
    M.rubi.color.setHex(0x66323a).lerp(new THREE.Color(0x9c2834), rub);
    M.rubi.emissive.setHex(0x1a0507).lerp(new THREE.Color(0x5a0c14), rub);
    M.cristal.specularIntensity = 0.55 + 0.35 * zaf;
    cabina.visible = (e.cabina ?? 1) > 0.001;
    est = { giro, des, A, z };
  };
  set({});
  // puntos de interés (coordenadas del coche)
  const enCoche = (x, y, z) => V(x, y, z).multiplyScalar(0.001).applyMatrix4(G.matrix);
  const zCapa = n => (est.z ? est.z[CAPAS.indexOf(n)] : 0);
  const anc = {
    centro: enCoche(0, 0, -6),
    cristal: () => enCoche(-30, 31, 2.25 + zCapa('cristal')),
    rubi: () => enCoche(Q.ANC.rubi[0], Q.ANC.rubi[1], Q.ANC.rubi[2] + zCapa('sueltos')),
    engranaje: () => enCoche(Q.ANC.engranaje[0], Q.ANC.engranaje[1], Q.ANC.engranaje[2] + zCapa('engranajes')),
    aguja: () => { const [x, y] = pol(45, est.A.vel); return enCoche(x, y, ZC.aguja[1] + zCapa('agujas')); },
    buje: enCoche(0, 0, -40),
    aro: () => enCoche(-ARO.Rc * Math.sin(est.giro), ARO.Rc * Math.cos(est.giro), ARO.zc),
    asiento: V(L.cabina.cadera[0], 0.45, 0.02),
    consola: V(0, 0.58, 0.62),
  };
  return { G, cabina, anc, set };
}

// ================================================================== PRUEBAS (laboratorio)
let SOMBRA = null;
export function demo(S, nombre, t) {
  const P = S.P.cuadro, { THREE: T3 } = S, c = V(...L.volante.c);
  if (P.cabina && !P.cabina.parent) S.scene.add(P.cabina);
  // «_sombra»: el techo del coche (invisible) hace sombra sobre la cabina, como en el vídeo
  const conSombra = nombre.endsWith('_sombra'); nombre = nombre.replace('_sombra', '');
  if (conSombra && !SOMBRA) { SOMBRA = new T3.Mesh(new T3.BoxGeometry(1.5, 0.02, 1.9), new T3.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); SOMBRA.position.set(0, 1.17, 0.1); SOMBRA.castShadow = true; S.scene.add(SOMBRA); }
  if (SOMBRA) SOMBRA.visible = conSombra;
  const n = V(0, Math.sin(L.volante.incl), -Math.cos(L.volante.incl)), xd = V(-1, 0, 0), yd = V(0, Math.cos(L.volante.incl), Math.sin(L.volante.incl));
  const enC = (x, y, z) => c.clone().addScaledVector(xd, x).addScaledVector(yd, y).addScaledVector(n, z);   // metros en los ejes del volante
  const ojo = V(...L.cabina.ojo);
  if (nombre === 'volante') {   // desde el ojo del conductor: el aro gira y el cuadro se queda quieto
    P.set({ t, giro: 0.9 * Math.sin(t * 1.3), vel: 96 - 8 * t, rpm: 5200 - 400 * t, engranajes: t * 0.9 });
    S.U.camara(S, ojo, c.clone().add(V(0, 0.01, 0)), 44);
    return { foco: c };
  }
  if (nombre === 'cerca') {     // a 15–20 cm: los trenes girando y los rubíes
    P.set({ t, vel: 60 + 25 * Math.sin(t * 0.8), rpm: 3500 + 1500 * Math.sin(t * 0.6), engranajes: t * 1.2, rubi: 0.5 + 0.5 * Math.sin(t * 2) });
    const d = 0.165 - 0.004 * t;
    S.U.camara(S, enC(-0.012 + 0.004 * t, 0.006, d), enC(-0.016, 0.002, 0), 40);
    return { foco: c };
  }
  if (nombre === 'despiece') {  // 0 → 1 → 0 en 6 s, en tres cuartos
    const d = t < 3 ? sm(t, 0.2, 2.6) : 1 - sm(t, 3.4, 5.8);
    P.set({ t, despiece: d, vel: 80, rpm: 4200, engranajes: t * 0.8 });
    S.U.camara(S, enC(0.17, 0.12, 0.30), enC(0, -0.005, 0.035), 38);
    return { foco: c };
  }
  if (nombre === 'cabina') {    // vista general y mirando hacia atrás entre los asientos
    P.set({ t, vel: 0, rpm: 1100 });
    if (t < 2.5) S.U.camara(S, V(-0.55, 1.55, -0.55), V(0.15, 0.45, 0.45), 46);
    else S.U.camara(S, V(0.06, 1.0, 0.03), V(0.0, 0.6, -0.85), 44);
    return { foco: V(0, 0.5, 0.3) };
  }
  if (nombre === 'marcas') {    // zafiro y rubí, con sus rótulos de prueba
    const z = sm(t, 0.2, 0.5) * (1 - sm(t, 2.6, 2.9)), r = sm(t, 3.0, 3.3);
    P.set({ t, vel: 40, rpm: 2600, zafiro: z, rubi: r, engranajes: t * 0.6 });
    S.U.camara(S, enC(0.01, -0.02, 0.24), enC(-0.006, 0.006, 0), 38);
    const rot = [];
    if (z > 0.01) { const p = P.anc.cristal(); rot.push({ txt: 'ZAFIRO', punto: true, pos: p.clone().addScaledVector(yd, 0.03).addScaledVector(xd, -0.01), linea: p, w: 0.05, op: z, color: '#ffffff' }); }
    if (r > 0.01) { const p = P.anc.rubi(); rot.push({ txt: 'RUBÍ', punto: true, pos: p.clone().addScaledVector(yd, 0.035).addScaledVector(xd, -0.03), linea: p, w: 0.04, op: r, color: '#ffffff' }); }
    return { foco: c, rotulos: rot };
  }
  if (nombre === 'video') {     // el tramo 5,0–13,5 s del vídeo: la cámara y el estado que pone main.js (sin coche)
    const tv = 5.0 + t;
    try {
      const k = window.dbgEval(`claveEn(CAM, ${tv})`);
      const e = window.dbgEval(`(() => { const t = ${tv}; const c = cocheEn(t); const kmh = Math.abs(c.v) * 3.6; return { t, giro: 0.55 * Math.sin((t - M.sus) * 1.6) * fade(t, M.sus, M.relojeros + 0.4, 0.4), vel: kmh, rpm: t < 13 ? 1200 + kmh * 42 : 0, despiece: fade(t, M.seiscientas - 0.1, M.zafiros + 0.35, 0.45), zafiro: fade(t, M.zafiros, F[1][1] + 0.4), rubi: fade(t, M.rubies, F[1][1] + 0.4) }; })()`);
      P.set(e);
      S.U.camara(S, V(k[0], k[1], k[2]), V(k[3], k[4], k[5]), k[6]);
    } catch (er) { console.error('ERROR demo video', er); }
    return { foco: c };
  }
  P.set({ t });
  S.U.camara(S, enC(0, 0, 0.5), c, 40);
  return { foco: c };
}
