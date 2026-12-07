// «El ascensor de Otis» — freno.js: EL FRENO DE OTIS POR DENTRO, en un estudio blanco (planos `muelle` y `garras`), y las piezas que
// comparten las demás: la plataforma con su muelle de carro, bielas y garras (plataformaOtis), la guía de roble dentada (guiaDentada,
// PASO) y la cuerda de cáñamo (materialCuerda, tuboCuerda, fibras).
//
// CÓMO FUNCIONA (FUENTES.md, frases 5 y 6) Y CÓMO ESTÁ HECHO (metros; plataforma: suelo en y = 0, centrada en x = z = 0; las caras
// dentadas de las guías en x = ±SEP/2; todo el mecanismo en el plano z = 0, que es el que mira la cámara):
//  · Encima del travesaño (y 2,12–2,30) va un MUELLE DE CARRO de 6 hojas de acero, abrazado en el centro con una brida. Con la cuerda
//    floja el muelle está recto y su brida descansa en un taco de roble. Sus OJOS (los extremos de la hoja maestra, y = Y_E) van unidos
//    con una BIELA a cada GARRA, un trinquete de hierro que cuelga de un pasador PV junto a la guía. La biela baja del ojo a la garra:
//    así el peso de la plataforma tira de los ojos hacia abajo y el muelle trabaja a flexión (cuerda arriba en el centro, peso abajo en
//    los extremos).
//  · CUERDA TIRANDO: el centro sube (flecha hasta S_MAX), la hoja maestra se arquea con su longitud fija, los ojos se acercan al centro
//    (≈ 2,3 cm cada uno), la biela tira de la oreja A de la garra hacia dentro y la garra gira (horario a la derecha) hasta que su punta
//    queda ≈ 2,5 cm por dentro de los dientes: la plataforma sube y baja libre.
//  · CUERDA ROTA: el muelle se endereza de golpe (la brida vuelve al taco), los ojos se separan, las bielas empujan las garras hacia
//    fuera y la punta entra en el diente. La garra cuelga por debajo de su pasador con la punta hacia fuera: la cara plana del diente la
//    empuja hacia arriba y eso la mete MÁS en el diente (se autobloquea). La plataforma baja como mucho hasta el suelo de ese diente
//    (≤ 3 cm aquí) y se queda apoyada en su cara plana.
//  · El diente (en la madera de la guía): cara plana arriba (el suelo), pared vertical en el fondo (DHR) y rampa por debajo: deja subir
//    (la punta resbala por la rampa) y no deja bajar.
// La cinemática (estadoFreno) y las comprobaciones de choque (penetracion) son funciones puras: las usa el laboratorio (DBG).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { torno, ruido, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

// ------------------------------------------------------------------ MEDIDAS
export const PASO = 0.075;                       // paso de los dientes (la plataforma cae como mucho esto)
const DD = 0.035, DHR = 0.025, LAND = 0.005;     // fondo del diente, alto de su pared vertical, plano de la punta
const GW = 0.15;                                 // guía de roble de 15 × 15 cm
const SEP = 1.90;                                // distancia entre las caras dentadas (planos de las puntas de los dientes)
const TR = { x: 0.80, y0: 2.12, y1: 2.30, z: 0.08 };   // travesaño
const POSTE = { x: 0.72, w: 0.12 };              // montantes (bajo los extremos del travesaño)
const PV = [0.895, 2.40];                        // pasador de la garra derecha
const AV = [-0.025, -0.06];                      // oreja de la biela, respecto al pasador (garra fuera)
const PUNTA = [0.085, -0.165];                   // esquina de abajo de la punta, respecto al pasador (garra fuera)
const Y_PUNTA = PV[1] + PUNTA[1];                // 2,235: altura (local) de la cara de abajo de la punta
const Y_E = 2.395, L0 = 0.665, S_MAX = 0.15;     // ojos del muelle, media longitud de la hoja maestra, flecha máxima
const HOJAS = [[0.665, 0.016], [0.56, 0.014], [0.46, 0.014], [0.36, 0.014], [0.26, 0.014], [0.17, 0.014]];   // [media longitud, grueso]
const W_H = 0.076;                               // ancho de las hojas
const OFF = (() => { const o = [0]; for (let k = 1; k < HOJAS.length; k++) o.push(o[k - 1] + HOJAS[k - 1][1] / 2 + HOJAS[k][1] / 2); return o; })();
const PAQ = OFF[OFF.length - 1] + HOJAS[HOJAS.length - 1][1] / 2;   // alto del paquete sobre la fibra media de la maestra (centro)
const BR = 0.008;                                // grueso de la brida
const Y_TACO = Y_E - HOJAS[0][1] / 2 - BR;       // donde apoya la brida en el taco (muelle recto)
// terminal de la cuerda (alturas sobre la fibra media de la maestra en el centro): orejeta, grillete, guardacabos, gaza y empalme
const T = { orej0: PAQ + BR, orej1: PAQ + BR + 0.048, pas: PAQ + BR + 0.026, arco: PAQ + BR + 0.066, rArco: 0.018, guar: 0.0, top: 0.0 };
T.guar = T.arco + T.rArco + 0.007 + 0.015;       // centro del guardacabos (su hueco apoya en el arco del grillete)
T.top = T.guar + 0.075 + 0.12;                   // arriba del empalme: aquí empieza la cuerda (enganche)
const ZB = [0.044, 0.056];                       // plano de las bielas (delante del muelle y de las garras)

// ------------------------------------------------------------------ MECÁNICA (pura)
const rotH = (p, a) => [p[0] * Math.cos(a) + p[1] * Math.sin(a), -p[0] * Math.sin(a) + p[1] * Math.cos(a)];   // giro horario a
function betaDe(s) {                              // flecha → semiángulo del arco de la hoja maestra (longitud de arco L0 fija)
  if (s < 1e-7) return 0;
  let b = 2 * s / L0;
  for (let i = 0; i < 40; i++) { const f = L0 * (1 - Math.cos(b)) / b - s, df = L0 * (b * Math.sin(b) - (1 - Math.cos(b))) / (b * b); b -= f / df; }
  return b;
}
const hcDe = s => { const b = betaDe(s); return b < 1e-9 ? L0 : L0 * Math.sin(b) / b; };
const A_DE = phi => { const r = rotH(AV, phi); return [PV[0] + r[0], PV[1] + r[1]]; };
const LB = Math.hypot(L0 - (PV[0] + AV[0]), Y_E - (PV[1] + AV[1]));   // largo de la biela (entre pasadores)
function giroDe(hc) {                             // ojo en (hc, Y_E) → giro de la garra que cierra la biela
  let a = -0.3, b = 1.1;
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2, A = A_DE(m); if (Math.hypot(hc - A[0], Y_E - A[1]) - LB > 0) a = m; else b = m; }
  return (a + b) / 2;
}
function hcDeGiro(phi) { const A = A_DE(phi); return A[0] - Math.sqrt(Math.max(0, LB * LB - (Y_E - A[1]) ** 2)); }
function flechaDeHc(hc) { let a = 0, b = 0.4; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (hcDe(m) > hc) a = m; else b = m; } return (a + b) / 2; }
// curva (0 recto … 1 cuerda tirando) → { s flecha, hc medio ancho entre ojos, phi giro de la garra, beta }. giroMin: lo que deja el diente
export function estadoFreno(c, giroMin = -1) {
  let s = Math.max(0, c) * S_MAX, hc = hcDe(s), phi = giroDe(hc);
  if (phi < giroMin) { phi = giroMin; hc = hcDeGiro(phi); s = flechaDeHc(hc); }
  return { s, hc, phi, beta: betaDe(s) };
}
// perfil de la cara dentada: cuánto se mete la superficie en la madera a la altura η sobre el suelo de un diente
function perfilD(eta) {
  eta = ((eta % PASO) + PASO) % PASO;
  if (eta <= DHR) return DD;
  if (eta >= PASO - LAND) return 0;
  return DD * (1 - (eta - DHR) / (PASO - LAND - DHR));
}
// contorno de la garra (respecto al pasador, garra fuera), en sentido antihorario, con las esquinas redondeadas
function redondear(P, R, nb = 5) {
  const out = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], r = R[i] || 0;
    if (r <= 0) { out.push(p1); continue; }
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const a = Math.min(r, l1 * 0.45), b = Math.min(r, l2 * 0.45);
    const A = [p1[0] + (p0[0] - p1[0]) * a / l1, p1[1] + (p0[1] - p1[1]) * a / l1], B = [p1[0] + (p2[0] - p1[0]) * b / l2, p1[1] + (p2[1] - p1[1]) * b / l2];
    for (let k = 0; k <= nb; k++) { const t = k / nb; out.push([(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * p1[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * p1[1] + t * t * B[1]]); }
  }
  return out;
}
const GARRA = (() => {
  const P = [], R = [];
  const add = (x, y, r = 0) => { P.push([x, y]); R.push(r); };
  add(PUNTA[0], PUNTA[1], 0.0015);                 // punta, abajo
  add(PUNTA[0], PUNTA[1] + 0.010, 0.0015);         // punta, arriba (cara exterior de 1 cm)
  add(0.026, -0.103, 0.008);                       // la cara de arriba del pico sube hacia dentro
  const rb = 0.034, a0 = Math.atan2(-Math.sqrt(rb * rb - 0.026 * 0.026), 0.026);
  for (let i = 0; i <= 18; i++) { const a = lerp(a0, PI - a0, i / 18); add(rb * Math.cos(a), rb * Math.sin(a), 0); }   // ojo del pasador
  add(-0.026, -0.042, 0.004);
  add(-0.040, -0.049, 0.006); add(-0.043, -0.060, 0.006); add(-0.040, -0.071, 0.006);   // oreja de la biela
  add(-0.026, -0.079, 0.004);
  add(-0.026, -0.148, 0.008);
  add(-0.012, PUNTA[1], 0.006);
  return redondear(P, R);
})();
function muestrear(P, d = 0.002) {              // puntos cada d mm a lo largo del contorno (para comprobar choques)
  const o = [];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / d)); for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  return o;
}
const GARRA_M = muestrear(GARRA);
// cuánto se mete la garra en la guía (m; > 0 = choque) con giro phi y la plataforma dy por encima de su apoyo (punta en el suelo del diente)
export function penetracion(phi, dy) {
  let p = -1;
  for (const q of GARRA_M) { const r = rotH(q, phi), x = PV[0] + r[0], eta = r[1] - PUNTA[1] + dy; p = Math.max(p, x - (SEP / 2 + perfilD(eta))); }
  return p;
}
// el menor giro que deja el diente (0 = garra fuera del todo)
export function giroContacto(dy) {
  if (penetracion(0, dy) <= 0) return 0;
  let a = 0, b = 0.6; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (penetracion(m, dy) > 0) a = m; else b = m; }
  return b;
}
// los dos planos, como estado mecánico: c (curva del muelle) y dy (lo que está la plataforma por encima de su apoyo)
const DY_ARRIBA = 0.018;
export function mecMuelle(tl, m) {
  const dy = DY_ARRIBA * sm(tl, m.tira - 0.05, m.tira + 0.5);
  const c = 0.22 * sm(tl, m.tira, m.tira + 0.55) + 0.40 * sm(tl, m.curva, m.curva + 0.62) + 0.38 * sm(tl, m.esconde, m.esconde + 0.8);
  return { c, dy };
}
export function mecGarras(tl, m) {
  const r = m.rompe, g = m.golpe, k = m.clavan;
  let c = 1, dy = DY_ARRIBA;
  if (tl >= r) {
    const u = cl((tl - r) / (g - r)); c = u >= 1 ? 0 : Math.cos(PI / 2 * Math.pow(u, 1.3));
    const v = cl((tl - r) / (k - r)); dy = DY_ARRIBA * (1 - v * v * v * v);             // la caída (a cámara lenta que se acelera hasta el golpe)
  }
  if (tl > g) c = 0.035 * Math.abs(Math.sin((tl - g) / 0.13 * PI)) * Math.exp(-(tl - g) / 0.1);   // la brida rebota en el taco
  if (tl > k) dy = 0.0022 * Math.abs(Math.sin((tl - k) / 0.1 * PI)) * Math.exp(-(tl - k) / 0.07);   // el tirón al clavarse
  return { c, dy };
}

// ------------------------------------------------------------------ GEOMETRÍA
function caja(w, h, d, r = 0.006) { return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.4, h * 0.4, d * 0.4)); }
// UV en metros con la veta a lo largo de un eje ('x' | 'y' | 'z'); la textura de roble tiene la veta en v
function uvVeta(geo, eje = 'y', m = 0.9, sem = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal; let uv = geo.attributes.uv;
  if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2); geo.setAttribute('uv', uv); }
  const ou = rnd(sem * 3.7 + 1) * 7, ov = rnd(sem * 5.3 + 2) * 7;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (eje === 'y') { if (ay >= ax && ay >= az) [u, v] = [x, z]; else if (ax >= az) [u, v] = [z, y]; else [u, v] = [x, y]; }
    else if (eje === 'x') { if (ax >= ay && ax >= az) [u, v] = [z, y]; else if (ay >= az) [u, v] = [z, x]; else [u, v] = [y, x]; }
    else { if (az >= ax && az >= ay) [u, v] = [x, y]; else if (ay >= ax) [u, v] = [x, z]; else [u, v] = [y, z]; }
    uv.setXY(i, u / m + ou, v / m + ov);
  }
  uv.needsUpdate = true; return geo;
}
// polígono metido hacia dentro d (inglete)
function meter(P, d) {
  let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const Q = A < 0 ? P.slice().reverse() : P, n = Q.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = Q[(i - 1 + n) % n], p1 = Q[i], p2 = Q[(i + 1) % n];
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const n1 = [-(p1[1] - p0[1]) / l1, (p1[0] - p0[0]) / l1], n2 = [-(p2[1] - p1[1]) / l2, (p2[0] - p1[0]) / l2];
    let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ml = Math.hypot(mx, my);
    if (ml < 1e-9) { out.push([p1[0] + n1[0] * d, p1[1] + n1[1] * d]); continue; }
    mx /= ml; my /= ml; const k = d / Math.max(0.25, mx * n1[0] + my * n1[1]);
    out.push([p1[0] + mx * k, p1[1] + my * k]);
  }
  return out;
}
function limpiar(P) { const o = []; for (const p of P) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) o.push(p); } if (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-6) o.pop(); return o; }
// extrusión entre z0 y z1 con bisel que NO agranda la pieza (el contorno de fuera queda exactamente en P)
function extrudir(P, z0, z1, b = 0.0015, seg = 2) {
  P = limpiar(P);
  const Q = b > 0 ? meter(P, b) : P, s = new THREE.Shape(); s.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length; i++) s.lineTo(Q[i][0], Q[i][1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 2 });
  g.translate(0, 0, z0 + b);
  return toCreasedNormals(g, 0.55);
}
// pasador / perno a lo largo de z: caña de radio r entre z0 y z1, cabeza abombada delante (z1) y tuerca hexagonal detrás (z0) si se pide
function perno(r, z0, z1, o = {}) {
  const gs = [];
  const cana = new THREE.CylinderGeometry(r, r, z1 - z0, 14, 1, true); cana.rotateX(PI / 2); cana.translate(0, 0, (z0 + z1) / 2); gs.push(cana);
  const rc = o.cabeza ?? r * 1.75, hc = o.hc ?? r * 0.9;
  const cab = torno([[0, hc], [rc * 0.55, hc * 0.95], [rc * 0.9, hc * 0.7], [rc, hc * 0.35], [rc, 0], [r, 0]], 30);   // alrededor de z
  cab.translate(0, 0, z1); gs.push(cab);
  if (o.tuerca) { const t = new THREE.CylinderGeometry(rc * 0.98, rc * 0.98, hc * 1.1, 6); t.rotateX(PI / 2); t.translate(0, 0, z0 - hc * 0.55); gs.push(t); const p = new THREE.CircleGeometry(r * 0.98, 12); p.rotateY(PI); p.translate(0, 0, z0 - hc * 1.1 - 0.0005); gs.push(p); }
  else { const p = new THREE.CircleGeometry(r, 14); p.rotateY(PI); p.translate(0, 0, z0); gs.push(p); }
  const g = mergeGeometries(gs.map(x => x.index ? x.toNonIndexed() : x).map(x => { x.deleteAttribute('uv'); return x; }));
  return toCreasedNormals(g, 0.6);
}
// tubo de radio variable por una curva (marcos sin giro: transporte paralelo); radio(u) con u ∈ [0, 1]; lobos: cuerda de 3 cabos
function marcos(curva, N) {
  const T = [], Nn = [], B = [], P = [];
  for (let i = 0; i <= N; i++) { P.push(curva.getPointAt(i / N)); T.push(curva.getTangentAt(i / N).normalize()); }
  const ref = Math.abs(T[0].z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0);
  Nn.push(new THREE.Vector3().crossVectors(T[0], ref).normalize()); B.push(new THREE.Vector3().crossVectors(T[0], Nn[0]));
  for (let i = 1; i <= N; i++) {
    const n = Nn[i - 1].clone(), ax = new THREE.Vector3().crossVectors(T[i - 1], T[i]), l = ax.length();
    if (l > 1e-8) { ax.divideScalar(l); n.applyAxisAngle(ax, Math.acos(cl(T[i - 1].dot(T[i]), -1, 1))); }
    Nn.push(n.normalize()); B.push(new THREE.Vector3().crossVectors(T[i], n));
  }
  return { P, T, N: Nn, B };
}
const LAY = 0.126;                                // una vuelta completa de los cabos (paso de la cuerda de 36 mm)
function geoTubo(puntos, radio, o = {}) {
  const curva = new THREE.CatmullRomCurve3(puntos, false, 'centripetal'), L = curva.getLength();
  const r00 = typeof radio === 'function' ? radio(0, 0) : radio;
  const N = Math.max(o.minSeg ?? 6, Math.min(2400, Math.ceil(L / (o.paso ?? r00 * 1.4)))), M = o.radial ?? 10;
  const F = marcos(curva, N), pos = new Float32Array((N + 1) * (M + 1) * 3), uv = new Float32Array((N + 1) * (M + 1) * 2), idx = [];
  const s0 = o.s0 ?? 0, lob = o.lobos ? 1 : 0, rf = typeof radio === 'function' ? radio : () => radio;
  for (let i = 0; i <= N; i++) {
    const u = i / N, s = s0 + u * L, r0 = rf(u, s), ph = 2 * PI * s / LAY, p = F.P[i];
    for (let j = 0; j <= M; j++) {
      const th = 2 * PI * j / M, r = lob ? r0 * (0.86 + 0.14 * Math.abs(Math.cos(1.5 * (th - ph)))) : r0, c = Math.cos(th), sn = Math.sin(th), k = (i * (M + 1) + j);
      pos[k * 3] = p.x + r * (c * F.N[i].x + sn * F.B[i].x); pos[k * 3 + 1] = p.y + r * (c * F.N[i].y + sn * F.B[i].y); pos[k * 3 + 2] = p.z + r * (c * F.N[i].z + sn * F.B[i].z);
      uv[k * 2] = lob ? s / LAY : s / (o.uvm ?? 0.1); uv[k * 2 + 1] = j / M;
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  const nr = g.attributes.normal;   // costura: la primera y la última columna coinciden
  for (let i = 0; i <= N; i++) { const a = i * (M + 1), b = a + M; const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), l = Math.hypot(x, y, z) || 1; nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l); }
  if (o.tapas) {   // tapas planas en los extremos (para piezas cortas)
    const extra = [];
    for (const [i, sg] of [[0, -1], [N, 1]]) { const c = F.P[i], t = F.T[i].clone().multiplyScalar(sg); const disco = new THREE.CircleGeometry(rf(i / N, 0) * 0.98, M); disco.lookAt(t); disco.translate(c.x, c.y, c.z); extra.push(disco); }
    const base = g.toNonIndexed(); const r = mergeGeometries([base, ...extra.map(e => e.toNonIndexed())]); return r;
  }
  return g;
}

// ------------------------------------------------------------------ MATERIALES (una vez; los usan también palacio.js y fabrica.js)
let MAT = null;
function mats(S) {
  if (MAT) return MAT;
  const R = S.R;
  MAT = {
    // (el roble de Poly Haven ya es color miel: el tinte frío le quita el naranja sin apagarlo)
    roble: R.pbr('roble', { color: 0xcbd0d6, rough: 0.7, normal: 0.8, aoInt: 0.8 }),               // roble aceitado (guías, bastidor)
    tabla: R.pbr('roble', { color: 0xb8bcc2, rough: 0.8, normal: 0.85, aoInt: 0.8 }),               // tablas del suelo (algo más gastadas)
    taco: R.pbr('madera_fina', { color: 0xd8c0a0, rough: 0.8, normal: 0.6 }),                       // taco del muelle
    // hierro forjado limado (garras, bielas, chapas): satinado, sin las manchas de óxido grandes (ao fuera, textura 3 veces más fina)
    hierro: R.pbr('hierro_forjado', { sinColor: true, color: 0x7a766e, metal: 0.75, rough: 0.6, normal: 0.6, ao: false, rep: [3, 3] }),
    acero: R.pbr('hierro_forjado', { sinColor: true, color: 0x6c7888, metal: 0.85, rough: 0.38, normal: 0.22 }),    // acero de muelle pavonado
    fibra: new THREE.MeshStandardMaterial({ color: 0xa99b7c, roughness: 0.9 }),
  };
  return MAT;
}

// ------------------------------------------------------------------ CUERDA DE CÁÑAMO
let MCU = null;
function normalEnvuelto(h, w, H, k) {             // mapa de normales que se repite en las dos direcciones (la cuerda da la vuelta)
  const c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'), im = g.createImageData(w, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const dx = (h[y * w + (x + 1) % w] - h[y * w + (x - 1 + w) % w]) * k, dy = (h[((y + 1) % H) * w + x] - h[((y - 1 + H) % H) * w + x]) * k;
    const nx = -dx, ny = dy, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function materialCuerda(S) {
  if (MCU) return MCU;
  // textura de una vuelta de cabo (u, a lo largo) × la vuelta entera (v, alrededor): 3 cabos en diagonal, hilos dentro, pelusa
  const W = 512, H = 256, h = new Float32Array(W * H), col = new Float32Array(W * H * 3);
  const n1 = ruido(W, H, 6, 4, 31), n2 = ruido(W, H, 40, 3, 47), n3 = ruido(W, H, 3, 2, 59);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, q = 3 * (v - u) + 0.5, w = q - Math.floor(q), i = y * W + x;
    const cabo = Math.sqrt(Math.max(0, 1 - (2 * w - 1) ** 2));                       // sección redonda de cada cabo
    const along = 3 * (v + u * 0.35) * 5, hilo = 0.5 + 0.5 * Math.cos(2 * PI * (along - Math.floor(along)));   // hilos (torcidos al revés)
    const fib = n3[i];
    h[i] = 0.78 * cabo + 0.12 * cabo * hilo + 0.10 * fib;
    const osc = 0.42 + 0.58 * Math.pow(cabo, 0.6), var1 = 0.9 + 0.2 * n1[i], var2 = 0.93 + 0.14 * n2[i];
    const b = osc * var1 * var2 * (0.94 + 0.06 * hilo);
    col[i * 3] = 0.66 * b; col[i * 3 + 1] = 0.60 * b; col[i * 3 + 2] = 0.47 * b;
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { im.data[i * 4] = cl(col[i * 3]) * 255; im.data[i * 4 + 1] = cl(col[i * 3 + 1]) * 255; im.data[i * 4 + 2] = cl(col[i * 3 + 2]) * 255; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  MCU = new THREE.MeshStandardMaterial({ map, normalMap: normalEnvuelto(h, W, H, 5.5), normalScale: new THREE.Vector2(1, 1), roughness: 0.93, metalness: 0, color: 0xffffff });
  MCU.name = 'cuerda';
  return MCU;
}
// la cuerda como Mesh a lo largo de los puntos (UV en metros: la textura se repite cada vuelta de cabo). o.s0: dónde empieza la vuelta
export function tuboCuerda(S, puntos, radio = 0.018, o = {}) {
  const geo = geoTubo(puntos, radio, { lobos: true, radial: o.radial ?? 10, s0: o.s0 ?? 0, paso: o.paso });
  const m = new THREE.Mesh(geo, materialCuerda(S)); m.castShadow = true; m.receiveShadow = true; m.name = 'cuerda';
  m.userData.actualizar = (pts, r = radio, o2 = {}) => { const g = geoTubo(pts, r, { lobos: true, radial: o.radial ?? 10, s0: o2.s0 ?? o.s0 ?? 0, paso: o.paso }); m.geometry.dispose(); m.geometry = g; };
  return m;
}
// fibras sueltas (para el corte y el deshilachado): InstancedMesh de pelos curvados de 1 m de largo (se escalan). Ocultas al nacer.
// userData.fibra(i, p0, p1, grosor = 1) pone la fibra i de p0 a p1 (0,6 mm × grosor de radio y ≈ 2 mm de rizo); userData.ocultar() las esconde.
export function fibras(S, n = 90) {
  const pts = []; for (let i = 0; i <= 7; i++) { const u = i / 7; pts.push(V(0.12 * Math.sin(u * PI * 0.9) - 0.05 * u, u, 0.08 * u * u)); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.03, 3, false);   // radio 0,03 → escala 0,02 = 0,6 mm (el rizo, 2,4 mm)
  const im = new THREE.InstancedMesh(g, mats(S).fibra, n); im.frustumCulled = false; im.castShadow = true; im.name = 'fibras';
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0), d = V(0, 0, 0), sc = V(0, 0, 0);
  im.userData.fibra = (i, p0, p1, gr = 1) => {
    d.subVectors(p1, p0); const L = d.length(); if (L < 1e-6) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); im.instanceMatrix.needsUpdate = true; return; }
    q.setFromUnitVectors(Y, d.divideScalar(L)); sc.set(0.02 * gr, L, 0.02 * gr); m4.compose(p0, q, sc); im.setMatrixAt(i, m4); im.instanceMatrix.needsUpdate = true;
  };
  im.userData.ocultar = () => { m4.makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, m4); im.instanceMatrix.needsUpdate = true; };
  im.userData.ocultar();
  return im;
}

// ------------------------------------------------------------------ GUÍA DENTADA
// guía de roble de `alto` m, base en y = 0, centrada en z = 0; la cara dentada (el plano de las puntas) en x = 0 mirando hacia o.lado (±1);
// la madera queda al otro lado. Los suelos de los dientes (caras planas) en y = k·PASO. o.pie: pie con zapatas y tornapuntas (estudio).
export function guiaDentada(S, alto, o = {}) {
  const lado = o.lado ?? 1, M = mats(S), G = new THREE.Group(); G.name = 'guia';
  const n = Math.floor((alto - 0.04) / PASO) - 1;
  // perfil subiendo por la cara dentada, en coordenada «d» (hacia dentro de la madera)
  const sube = [[0, 0]];
  for (let k = 1; k <= n; k++) { const y = k * PASO; sube.push([0, y], [DD, y], [DD, y + DHR], [0, y + PASO - LAND]); }
  sube.push([0, alto]);
  // contorno antihorario: espalda, arriba, la cara dentada bajando, abajo
  const dx = d => -lado * d;
  let P = [[dx(GW), 0], [dx(GW), alto], ...sube.slice().reverse().map(([d, y]) => [dx(d), y])];
  if (lado > 0) P = P.reverse();   // con la madera en x < 0 el mismo recorrido sale horario
  const geo = uvVeta(extrudir(P, -GW / 2, GW / 2, 0.0025, 1), 'y', 0.95, 3 + lado);
  const guia = new THREE.Mesh(geo, M.roble); guia.castShadow = guia.receiveShadow = true; G.add(guia);
  if (o.pie) {   // pie: dos zapatas a los lados de la guía (en z) y dos tornapuntas
    const xc = dx(GW / 2);
    for (const s of [-1, 1]) {
      const zap = new THREE.Mesh(uvVeta(caja(0.17, 0.13, 0.5, 0.008), 'z', 0.9, 11 + s), M.roble); zap.position.set(xc, 0.065, s * (GW / 2 + 0.25)); G.add(zap);
      const L = Math.hypot(1.05, 0.5), tp = new THREE.Mesh(uvVeta(caja(0.09, L, 0.09, 0.006), 'y', 0.9, 13 + s), M.roble);
      tp.position.set(xc, 0.13 + 1.05 / 2 - 0.02, s * (GW / 2 + 0.25 - 0.02)); tp.rotation.x = s * Math.atan2(0.42, 1.05); G.add(tp);
    }
  }
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  G.userData.cara = 0; G.userData.diente = DD; G.userData.lado = lado; G.userData.paso = PASO;
  return G;
}

// ------------------------------------------------------------------ LA PLATAFORMA DE OTIS
// hoja del muelle: malla con topología fija que se recoloca en cada set() (arco de círculo con la longitud de su fibra media fija)
function hojaGeo(l, t, ojo, NS = 40) {
  const sec = [], rc = Math.min(0.0028, t * 0.42), nc = 3, hw = W_H / 2, ht = t / 2;
  const esq = [[hw - rc, ht - rc, 0], [-(hw - rc), ht - rc, PI / 2], [-(hw - rc), -(ht - rc), PI], [hw - rc, -(ht - rc), PI * 1.5]];
  for (const [cz, cy, a0] of esq) for (let k = 0; k < nc; k++) { const a = a0 + k / (nc - 1) * PI / 2; sec.push([cz + Math.cos(a) * rc, cy + Math.sin(a) * rc]); }
  const M = sec.length, s1 = ojo ? l - 0.012 : l, nv = (NS + 1) * M + 2 * (M + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  const uv = new Float32Array(nv * 2), idx = [];
  for (let i = 0; i <= NS; i++) for (let j = 0; j < M; j++) { uv[(i * M + j) * 2] = lerp(-s1, s1, i / NS) / 0.3; uv[(i * M + j) * 2 + 1] = j / M * 0.5; }
  for (let i = 0; i < NS; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  const c0 = (NS + 1) * M;   // tapas (vértices propios para que tengan su normal)
  for (const [e, base] of [[0, c0], [NS, c0 + M + 1]]) {
    for (let j = 0; j < M; j++) { const k = base + j; uv[k * 2] = sec[j][0] * 10; uv[k * 2 + 1] = sec[j][1] * 10; }
    const cc = base + M; for (let j = 0; j < M; j++) { if (e === 0) idx.push(cc, base + (j + 1) % M, base + j); else idx.push(cc, base + j, base + (j + 1) % M); }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData = { l, t, s1, sec, M, NS, c0 };
  return g;
}
// coloca la hoja: kappa curvatura de la fibra media de la maestra, off altura de esta hoja sobre la maestra, yc centro de la maestra
function posarHoja(g, kappa, off, yc) {
  const { t, s1, sec, M, NS, c0 } = g.userData, p = g.attributes.position;
  const Rm = kappa > 1e-7 ? 1 / kappa : 1e7, Rk = Rm + off, kk = 1 / Rk, punta = HOJAS[0][0] !== g.userData.l;
  const pt = (s, a, b) => {   // s: arco por la fibra media de la hoja; a: través (z); b: grueso (hacia fuera)
    const th = s * kk, tf = punta ? 1 - 0.38 * sm(Math.abs(s), s1 - 0.07, s1) : 1, rr = Rk + b * tf;
    return [Math.sin(th) * rr, yc - Rm + Math.cos(th) * rr, a];
  };
  for (let i = 0; i <= NS; i++) { const s = lerp(-s1, s1, i / NS); for (let j = 0; j < M; j++) { const q = pt(s, sec[j][0], sec[j][1]); p.setXYZ(i * M + j, q[0], q[1], q[2]); } }
  for (const [e, base] of [[0, c0], [NS, c0 + M + 1]]) {
    const s = e === 0 ? -s1 : s1;
    for (let j = 0; j < M; j++) { const q = pt(s, sec[j][0], sec[j][1]); p.setXYZ(base + j, q[0], q[1], q[2]); }
    const q = pt(s, 0, 0); p.setXYZ(base + M, q[0], q[1], q[2]);
  }
  p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}
function grilleteGeo() {           // grillete: dos patas a los lados de la orejeta y el arco por encima (en el plano y-z)
  const gs = [], zc = 0.018, r = 0.0065;
  for (const s of [-1, 1]) {
    const pata = new THREE.CylinderGeometry(r, r, T.arco - T.pas, 12); pata.translate(0, (T.arco + T.pas) / 2, s * zc); gs.push(pata);
    const ojo = new THREE.TorusGeometry(0.0125, 0.0055, 8, 16); ojo.translate(0, T.pas, s * zc); gs.push(ojo);
  }
  const arco = new THREE.TorusGeometry(zc, r, 10, 20, PI); arco.rotateY(PI / 2); arco.translate(0, T.arco, 0); gs.push(arco);
  return toCreasedNormals(mergeGeometries(gs.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })), 0.7);
}
function guardacabosGeo() {        // guardacabos (lágrima de hierro con canal), en el plano x-y
  const pts = []; for (let i = 0; i <= 40; i++) { const a = -PI / 2 + i / 40 * 2 * PI; const r = 0.02 * (1 + 0.55 * sm(Math.sin(a), 0.2, 1)); pts.push(V(Math.cos(a) * 0.02, Math.sin(a) * r, 0)); }
  const c = new THREE.CatmullRomCurve3(pts, true); return new THREE.TubeGeometry(c, 48, 0.0055, 8, true);
}
// la gaza de la cuerda alrededor del guardacabos y el empalme (dos ramales que se juntan, con dos ligaduras)
function terminalCuerda(S, M) {
  const g = new THREE.Group(); g.name = 'terminal';
  const yg = T.guar, rg = 0.02 + 0.0055 + 0.0125;
  const gaza = []; for (let i = 0; i <= 16; i++) { const a = PI * 0.62 + i / 16 * (2 * PI - 2 * PI * 0.31) ; const k = Math.sin(a); gaza.push(V(Math.cos(a) * rg * (1 + 0.1 * Math.max(0, k)), yg + Math.sin(a) * rg * (1 + 0.5 * sm(k, 0.2, 1)), 0)); }
  const ramalI = [V(-0.006, yg + 0.085, 0), V(-0.016, yg + 0.06, 0), gaza[0]], ramalD = [gaza[gaza.length - 1], V(0.016, yg + 0.06, 0), V(0.006, yg + 0.085, 0)];
  const pts = [...ramalI, ...gaza.slice(1, -1), ...ramalD];
  const ojo = tuboCuerda(S, pts, 0.0125, { radial: 9 }); g.add(ojo);
  const emp = tuboCuerda(S, [V(0, yg + 0.07, 0), V(0, yg + 0.12, 0), V(0, T.top + 0.004, 0)], 0.0185, { radial: 10 });
  emp.geometry.dispose(); emp.geometry = geoTubo([V(0, yg + 0.07, 0), V(0, yg + 0.12, 0), V(0, T.top + 0.004, 0)], (u) => 0.0185 + 0.006 * (1 - sm(u, 0.1, 0.95)) * sm(u, 0, 0.12) + 0.002 * (1 - u), { lobos: true, radial: 10 });
  g.add(emp);
  for (const y of [yg + 0.11, yg + 0.165]) {   // ligaduras de bramante
    const lig = new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0255, 0.022, 16, 1), M.fibra); lig.position.y = y; g.add(lig);
  }
  const gu = new THREE.Mesh(guardacabosGeo(), M.hierro); gu.position.y = yg; g.add(gu);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
// o.carga: cajas, barriles y sacos encima (como en el grabado de 1854), dejando sitio delante a la izquierda (Otis)
export function plataformaOtis(S, o = {}) {
  const M = mats(S), G = new THREE.Group(); G.name = 'plataformaOtis';
  const piezas = [];
  const pieza = (obj, grupo, orden = 0) => { const w = new THREE.Group(); w.add(obj); w.userData.grupo = grupo; w.userData.orden = orden; piezas.push(w); return w; };
  const malla = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
  // --- suelo de tablas (9 tablas a lo largo de z) sobre tres durmientes y dos largueros
  for (let i = 0; i < 9; i++) {
    const x = -0.8 + i * 0.2, t = malla(uvVeta(caja(0.196, 0.045, 1.8, 0.005), 'z', 0.95, 20 + i), M.tabla);
    t.position.set(x, -0.0225, 0); t.rotation.z = (rnd(i * 3.1) - 0.5) * 0.004; G.add(pieza(t, 'tablas', i));
  }
  for (const z of [-0.75, 0, 0.75]) { const d = malla(uvVeta(caja(1.84, 0.12, 0.11, 0.006), 'x', 0.95, 40 + z * 7), M.roble); d.position.set(0, -0.045 - 0.06, z); G.add(pieza(d, 'durmientes')); }
  for (const s of [-1, 1]) { const l = malla(uvVeta(caja(0.1, 0.12, 1.84, 0.006), 'z', 0.95, 50 + s), M.roble); l.position.set(s * 0.86, -0.045 - 0.06 - 0.12, 0); G.add(pieza(l, 'durmientes')); }
  // --- bastidor: montantes, travesaño, cartabones y tornapuntas
  for (const s of [-1, 1]) {
    const p = malla(uvVeta(caja(POSTE.w, TR.y0, 0.12, 0.007), 'y', 0.95, 60 + s), M.roble); p.position.set(s * POSTE.x, TR.y0 / 2, 0); G.add(pieza(p, 'montantes'));
    const L = Math.hypot(0.36, 0.37), c = malla(uvVeta(caja(0.075, L, 0.075, 0.005), 'y', 0.95, 63 + s), M.roble);
    c.position.set(s * (POSTE.x - POSTE.w / 2 - 0.18 + 0.02), TR.y0 - 0.185 + 0.012, 0); c.rotation.z = s * Math.atan2(0.36, 0.37); G.add(pieza(c, 'cartabones'));
    for (const e of [-1, 1]) {
      const L2 = Math.hypot(1.45, 0.7), tp = malla(uvVeta(caja(0.07, L2, 0.07, 0.005), 'y', 0.95, 66 + s + e * 3), M.roble);
      tp.position.set(s * POSTE.x, 1.45 / 2 + 0.01, e * (0.06 + 0.35 + 0.035)); tp.rotation.x = -e * Math.atan2(0.7, 1.45); G.add(pieza(tp, 'tornapuntas'));
    }
  }
  const tr = malla(uvVeta(caja(TR.x * 2, TR.y1 - TR.y0, TR.z * 2, 0.008), 'x', 0.95, 70), M.roble); tr.position.set(0, (TR.y0 + TR.y1) / 2, 0); G.add(pieza(tr, 'travesano'));
  const taco = malla(uvVeta(caja(0.24, Y_TACO - TR.y1, 0.13, 0.006), 'x', 0.6, 71), M.roble); taco.position.set(0, (Y_TACO + TR.y1) / 2, 0); G.add(pieza(taco, 'taco'));
  // pletinas de hierro en las esquinas del bastidor (con sus pernos)
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const x0 = s * POSTE.x, P = [[-0.05, 0.11], [0.05, 0.11], [0.05, -0.17], [-0.05, -0.17]];
    const pl = malla(extrudir(P, 0, 0.006, 0.001), M.hierro); pl.position.set(x0, TR.y0, e * 0.06); if (e < 0) pl.rotation.y = PI; G.add(pieza(pl, 'pletinas'));
    for (const y of [0.07, -0.05, -0.13]) { const b = malla(perno(0.0065, -0.004, 0.0045, { cabeza: 0.012, hc: 0.006 }), M.hierro); b.position.set(x0, TR.y0 + y, e * (0.066)); if (e < 0) b.rotation.y = PI; G.add(pieza(b, 'pletinas')); }
  }
  // --- lado derecho y su espejo: soporte de la garra, garra, biela
  const lados = [];
  for (const s of [1, -1]) {
    const L = new THREE.Group(); L.scale.x = s; G.add(L);
    // soporte: chapa de hierro detrás de la garra (z de −0,036 a −0,023), atornillada encima del travesaño
    const sop = [[0.70, TR.y1], [0.80, TR.y1], [0.80, 2.255], [0.86, 2.255], [0.925, 2.33], ...Array.from({ length: 9 }, (_, i) => { const a = -0.15 + i / 8 * (PI * 0.95); return [PV[0] + 0.03 * Math.cos(a), PV[1] + 0.03 * Math.sin(a)]; }), [0.82, 2.42], [0.70, 2.335]];
    const so = malla(extrudir(sop, -0.036, -0.023, 0.0012), M.hierro);
    const pata = malla(extrudir([[0.70, TR.y1], [0.80, TR.y1], [0.80, TR.y1 + 0.012], [0.70, TR.y1 + 0.012]], -0.072, -0.023, 0.0012), M.hierro);
    const pataG = new THREE.Group(); pataG.add(so, pata);
    for (const x of [0.725, 0.775]) { const b = malla(perno(0.006, 0, 0.002, { cabeza: 0.011, hc: 0.006 }), M.hierro); b.rotation.x = -PI / 2; b.position.set(x, TR.y1 + 0.012, -0.05); pataG.add(b); }
    L.add(pieza(pataG, 'soportes', s));
    // garra (gira en su pasador)
    const gar = new THREE.Group(); gar.position.set(PV[0], PV[1], 0);
    const cuerpo = malla(extrudir(GARRA, -0.02, 0.02, 0.0018, 2), M.hierro); gar.add(cuerpo);
    const sep = malla(new THREE.CylinderGeometry(0.0115, 0.0115, ZB[0] - 0.02, 14).rotateX(PI / 2).translate(AV[0], AV[1], (ZB[0] + 0.02) / 2), M.hierro); gar.add(sep);
    const pin = malla(perno(0.0092, -0.046, 0.026, { tuerca: true, cabeza: 0.016, hc: 0.008 }), M.hierro); pin.position.set(PV[0], PV[1], 0);
    const garW = pieza(gar, 'garras', s); L.add(garW); garW.add(pin);
    // biela (pletina con dos ojos) entre el ojo del muelle y la oreja de la garra
    const bl = [], R0 = 0.0165, hw = 0.0115;
    for (let i = 0; i <= 12; i++) { const a = PI / 2 + i / 12 * PI; bl.push([R0 * Math.cos(a), R0 * Math.sin(a)]); }
    bl.push([LB * 0.3, -hw], [LB * 0.7, -hw]);
    for (let i = 0; i <= 12; i++) { const a = -PI / 2 + i / 12 * PI; bl.push([LB + R0 * Math.cos(a), R0 * Math.sin(a)]); }
    bl.push([LB * 0.7, hw], [LB * 0.3, hw]);
    const biela = malla(extrudir(bl, ZB[0], ZB[1], 0.0015), M.hierro);
    const pA = malla(perno(0.0085, ZB[0] - 0.001, ZB[1], { cabeza: 0.0135, hc: 0.007 }), M.hierro); pA.position.x = LB;
    const pE = malla(perno(0.0085, -W_H / 2 - 0.004, ZB[1], { tuerca: true, cabeza: 0.0135, hc: 0.007 }), M.hierro);
    const ar = malla(new THREE.CylinderGeometry(0.015, 0.015, ZB[0] - W_H / 2 - 0.001, 16).rotateX(PI / 2).translate(0, 0, (ZB[0] + W_H / 2 + 0.001) / 2), M.hierro);   // arandela entre ojo y biela
    const bG = new THREE.Group(); bG.add(biela, pA, pE, ar);
    const bW = pieza(bG, 'bielas', s); L.add(bW);
    // ojo del muelle (rodillo de la hoja maestra)
    const ojo = malla(toCreasedNormals(torno([[0.0095, -W_H / 2], [0.0182, -W_H / 2], [0.0188, -W_H / 2 + 0.002], [0.0188, W_H / 2 - 0.002], [0.0182, W_H / 2], [0.0095, W_H / 2], [0.0095, -W_H / 2]], 28), 0.6), M.acero);
    lados.push({ L, gar, bG, ojo, s });
  }
  // --- muelle de carro: 6 hojas, brida, orejeta
  const hojas = [];
  for (let k = 0; k < HOJAS.length; k++) { const h = malla(hojaGeo(HOJAS[k][0], HOJAS[k][1], k === 0), M.acero); h.frustumCulled = false; G.add(pieza(h, 'hojas', k)); hojas.push(h); }
  const ojos = lados.map(l => { const w = pieza(l.ojo, 'hojas', 0); G.add(w); return l.ojo; });
  const centro = new THREE.Group(); G.add(pieza(centro, 'brida'));
  {
    const yb0 = -HOJAS[0][1] / 2 - BR, yb1 = PAQ + BR, zb = W_H / 2 + BR, hx = 0.032;
    const fuera = [[-zb, yb0], [zb, yb0], [zb, yb1], [-zb, yb1]], dentro = [[-W_H / 2, -HOJAS[0][1] / 2], [W_H / 2, -HOJAS[0][1] / 2], [W_H / 2, PAQ], [-W_H / 2, PAQ]];
    const sh = new THREE.Shape(); sh.moveTo(...fuera[0]); for (const p of fuera.slice(1)) sh.lineTo(...p); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(...dentro[0]); for (const p of dentro.slice().reverse().slice(0, 3)) hole.lineTo(...p); hole.closePath(); sh.holes.push(hole);
    const bg = new THREE.ExtrudeGeometry(sh, { depth: hx * 2 - 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 1 });
    bg.translate(0, 0, -hx + 0.0015); bg.rotateY(PI / 2);   // (z, y) → (x a lo largo del muelle)
    const brida = malla(toCreasedNormals(bg, 0.5), M.hierro); centro.add(brida);
    const orej = malla(extrudir([[-0.026, T.orej0 - 0.002], [0.026, T.orej0 - 0.002], [0.016, T.orej1 - 0.012], [0, T.orej1], [-0.016, T.orej1 - 0.012]], -0.0075, 0.0075, 0.0015), M.hierro);
    centro.add(orej);
  }
  // --- terminal de la cuerda: grillete con su pasador, guardacabos, gaza y empalme
  const term = new THREE.Group(); term.name = 'terminalCuerda';
  const grill = malla(grilleteGeo(), M.hierro); term.add(grill);
  const pasador = malla(perno(0.0062, -0.026, 0.026, { cabeza: 0.012, hc: 0.008 }), M.hierro); pasador.position.y = T.pas; term.add(pasador);
  const cuerdaT = terminalCuerda(S, M); term.add(cuerdaT);
  G.add(term);
  // --- carga (opcional)
  if (o.carga) {
    const cajaM = (w, h, d, x, y, z, ry, sem) => { const m = malla(uvVeta(caja(w, h, d, 0.01), 'x', 0.7, sem), M.tabla); m.position.set(x, y + h / 2, z); m.rotation.y = ry; G.add(m); return m; };
    cajaM(0.55, 0.45, 0.5, 0.36, 0, -0.5, 0.08, 81); cajaM(0.45, 0.36, 0.42, 0.34, 0.45, -0.52, -0.06, 82); cajaM(0.5, 0.42, 0.46, -0.42, 0, -0.5, -0.1, 83);
    const barril = torno([[0, 0], [0.2, 0], [0.215, 0.04], [0.245, 0.31], [0.215, 0.58], [0.2, 0.62], [0, 0.62]], 24); barril.rotateX(-PI / 2);
    for (const [x, z, se] of [[0.5, 0.32, 1], [0.05, -0.48, 2]]) { const b = malla(uvVeta(barril.clone(), 'y', 0.5, 90 + se), M.tabla); b.position.set(x, 0, z); G.add(b);
      for (const yy of [0.08, 0.54]) { const aro = malla(new THREE.TorusGeometry(0.228, 0.006, 6, 32).rotateX(PI / 2), M.hierro); aro.position.set(x, yy, z); G.add(aro); } }
    const saco = new THREE.SphereGeometry(0.2, 18, 12); saco.scale(1, 0.62, 0.78); const sp = saco.attributes.position;
    for (let i = 0; i < sp.count; i++) { const y = sp.getY(i); if (y < 0) sp.setY(i, y * 0.35); sp.setX(i, sp.getX(i) * (1 + 0.06 * Math.sin(sp.getY(i) * 30))); } saco.computeVertexNormals();
    const sm1 = malla(saco, M.taco); sm1.position.set(0.28, 0.05, 0.62); sm1.rotation.y = 0.5; G.add(sm1);
  }
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  // --- estado
  const st = { c: 1, phi: 0, yc: Y_E };
  G.userData.enganche = V(0, Y_E + S_MAX + T.top, 0);
  G.userData.separacion = SEP;
  G.userData.garras = lados.map(l => l.gar.children[0]);
  G.userData.terminal = term; G.userData.pasador = pasador; G.userData.piezas = piezas;
  G.userData.yPunta = Y_PUNTA; G.userData.paso = PASO;
  G.userData.terminalLibre = false;
  // la altura (≤ y) a la que la plataforma queda apoyada en los dientes si cae desde y (guías con la base en y = 0 del mismo padre)
  G.userData.alturaApoyo = y => Math.floor((y + Y_PUNTA + 1e-6) / PASO) * PASO - Y_PUNTA;
  G.userData.estado = st;
  // set(curva, { giroMin }): curva 1 = muelle curvado y garras dentro (cuerda tirando), 0 = recto y garras fuera; valores intermedios, continuos
  G.userData.set = (c, op = {}) => {
    const e = estadoFreno(c, op.giroMin ?? -1), kappa = e.beta > 1e-9 ? e.beta / L0 : 0, yc = Y_E + e.s;
    for (let k = 0; k < hojas.length; k++) posarHoja(hojas[k].geometry, kappa, OFF[k], yc);
    const A = A_DE(e.phi), ang = Math.atan2(A[1] - Y_E, A[0] - e.hc);
    for (const l of lados) {
      l.gar.rotation.z = -e.phi;
      l.bG.position.set(e.hc, Y_E, 0); l.bG.rotation.z = ang;
      l.ojo.position.set(l.s * e.hc, Y_E, 0);
    }
    centro.position.y = yc;
    if (!G.userData.terminalLibre) term.position.set(0, yc, 0);
    G.userData.enganche.set(term.position.x, term.position.y + T.top, term.position.z);
    Object.assign(st, { c, phi: e.phi, yc, s: e.s, hc: e.hc });
    return st;
  };
  G.userData.set(1);
  return G;
}

// ------------------------------------------------------------------ EL ESTUDIO (planos muelle y garras)
const H0 = 36 * PASO - Y_PUNTA;                    // 0,465: suelo de la plataforma con las puntas en el suelo del diente 36
const ALTO_G = 5.2;
const E = {};
export const DBG = { E, estadoFreno, penetracion, giroContacto, mecMuelle, mecGarras, GARRA, PV, PUNTA, SEP, H0, Y_E, LB, T };

function texPolvo(w, h, sem) {
  const n = ruido(w, h, 5, 5, sem), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = n[i]; im.data[i * 4] = 255; im.data[i * 4 + 1] = 255; im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = cl(0.35 + 0.9 * (v - 0.35)) * 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function texMancha(w = 128) {   // mancha de sombra de contacto (rectángulo muy suave)
  const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), im = g.createImageData(w, w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / w * 2 - 1), v = Math.abs(y / w * 2 - 1); const a = (1 - sm(u, 0.35, 1)) * (1 - sm(v, 0.35, 1)); const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 0; im.data[i + 3] = a * 255; }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}

export async function build(S) {
  const G = new THREE.Group(); G.name = 'freno'; S.scene.add(G); E.G = G;
  const M = mats(S); materialCuerda(S);
  // suelo blanco infinito: el fondo es el color del estudio; el suelo solo recoge sombras
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-PI / 2), new THREE.ShadowMaterial({ opacity: 0.32, color: 0x2a2622 }));
  suelo.receiveShadow = true; suelo.renderOrder = -1; G.add(suelo);
  const mancha = new THREE.MeshBasicMaterial({ map: texMancha(), transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false, color: 0x000000 });
  // guías con su pie
  E.guias = [];
  for (const s of [-1, 1]) {
    const g = guiaDentada(S, ALTO_G, { lado: -s, pie: true }); g.position.x = s * SEP / 2; G.add(g); E.guias.push(g);
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.35).rotateX(-PI / 2), mancha); mm.position.set(s * (SEP / 2 + GW / 2), 0.001, 0); G.add(mm);
  }
  // la plataforma
  E.plat = plataformaOtis(S, {}); G.add(E.plat);
  E.plat.position.y = H0;
  // cuerda: tramo principal (se rehace cuando cambia), trozos de la rotura, cabos y fibras
  E.cuerda = tuboCuerda(S, [V(0, 3, 0), V(0, 4, 0)]); E.cuerda.frustumCulled = false; G.add(E.cuerda);
  E.arriba = tuboCuerda(S, [V(0, 3, 0), V(0, 4, 0)]); E.arriba.frustumCulled = false; G.add(E.arriba);
  E.cabos = []; for (let i = 0; i < 6; i++) { const c = tuboCuerda(S, [V(0, 3, 0), V(0, 3.1, 0)], RCABO, { radial: 8 }); c.frustumCulled = false; G.add(c); E.cabos.push(c); }
  E.fib = fibras(S, 220); G.add(E.fib);
  // polvo (transición desde la caída de la fábrica): dos velos pegados a la cámara y motas
  E.velos = [texPolvo(256, 256, 3), texPolvo(256, 256, 9)].map((t, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color: 0xf3efe7, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = 990 + i; m.frustumCulled = false; G.add(m); return m;
  });
  // tapa lisa del color del polvo con que acaba fabrica.js (cuadro cubierto, cámara avanzando): el corte entre las dos piezas no se ve
  E.tapa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: POLVO_FAB, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  E.tapa.renderOrder = 995; E.tapa.frustumCulled = false; E.tapa.visible = false; G.add(E.tapa);
  {
    const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (rnd(i * 1.3) - 0.5) * 4; p[i * 3 + 1] = 0.3 + rnd(i * 2.7) * 3.6; p[i * 3 + 2] = (rnd(i * 4.1) - 0.5) * 3 + 1.2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    E.motas = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.02, map: new THREE.CanvasTexture(c), color: 0xe8e1d4, transparent: true, depthWrite: false, opacity: 0 }));
    E.motas.frustumCulled = false; E.motasP0 = p.slice(); G.add(E.motas);
  }
  // luces del estudio (dentro del grupo): principal con sombra, contraluz y cenital
  const key = new THREE.SpotLight(0xfff4e8, 60, 0, 0.42, 0.85, 2); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.00012; key.shadow.normalBias = 0.002;
  const rim = new THREE.SpotLight(0xe4ebff, 30, 0, 0.5, 0.9, 2), top = new THREE.SpotLight(0xfff8f0, 20, 0, 0.6, 0.9, 2);
  G.add(key, key.target, rim, rim.target, top, top.target); E.luz = { key, rim, top };
  // las piezas que se montan solas: dónde está cada una (su envoltorio) y desde dónde llega
  E.vuelos = [];
  const orden = { tablas: [0.22, 0.05], durmientes: [0.12, 0], montantes: [0.5, 0], cartabones: [0.66, 0], tornapuntas: [0.6, 0], travesano: [0.72, 0], taco: [0.86, 0], pletinas: [0.95, 0], soportes: [1.0, 0], hojas: [1.0, 0.07], brida: [1.42, 0], garras: [1.3, 0], bielas: [1.42, 0] };
  for (const w of E.plat.userData.piezas) {
    const gr = w.userData.grupo, [t0, dt] = orden[gr] || [1, 0], i = w.userData.orden || 0, sem = E.vuelos.length;
    const k = typeof i === 'number' ? Math.abs(i) : 0;
    let d;   // desplazamiento de salida (local de la plataforma)
    if (gr === 'tablas' || gr === 'montantes' || gr === 'travesano' || gr === 'taco' || gr === 'hojas' || gr === 'brida' || gr === 'cartabones') d = V((rnd(sem) - 0.5) * 0.4, 2.6 + rnd(sem * 2) * 0.8, (rnd(sem * 3) - 0.5) * 0.6);
    else if (gr === 'durmientes') d = V(0, -0.2, 3.2 + rnd(sem) * 0.5);
    else d = V((rnd(sem) - 0.5) * 0.3, 0.6 + rnd(sem * 2) * 0.4, 2.2 + rnd(sem * 3) * 0.6);
    const r = V((rnd(sem * 5) - 0.5) * 1.2, (rnd(sem * 7) - 0.5) * 1.6, (rnd(sem * 11) - 0.5) * 1.2);
    E.vuelos.push({ w, t0: t0 + dt * k + rnd(sem * 13) * 0.04, dur: 0.42 + rnd(sem * 17) * 0.1, d, r });
  }
  for (const [i, g] of E.guias.entries()) E.vuelos.push({ w: g, base: g.position.clone(), t0: 0.0 + i * 0.06, dur: 0.55, d: V((i ? 1 : -1) * 3.2, 0.4, 0.6), r: V(0, (i ? -1 : 1) * 0.5, (i ? 1 : -1) * 0.25), guia: true });
  E.fib.userData.ocultar();
  return { G };
}

// ------------------------------------------------------------------ ayuda: cámara, luces, rótulos
function camara(S, p, m, fov, near = 0.01, far = 80) {
  const c = S.cam; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(m);
  if (c.fov !== fov || c.near !== near || c.far !== far) { c.fov = fov; c.near = near; c.far = far; c.updateProjectionMatrix(); }
  c.updateMatrixWorld(true);
}
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
// luces según dónde mira la cámara: principal arriba a la izquierda (sombra), contraluz detrás a la derecha, cenital
function luces(S, C, o = {}) {
  const cam = S.cam, az = Math.atan2(cam.position.x - C.x, cam.position.z - C.z), L = E.luz;
  const orb = (a, e, r) => V(C.x + r * Math.cos(e) * Math.sin(a), C.y + r * Math.sin(e), C.z + r * Math.cos(e) * Math.cos(a));
  const rk = o.r ?? 4.5;
  L.key.position.copy(orb(az + (o.kAz ?? -0.75), o.kEl ?? 0.72, rk)); L.key.target.position.copy(C);
  L.rim.position.copy(orb(az + (o.rAz ?? 2.5), o.rEl ?? 0.35, rk)); L.rim.target.position.copy(C);
  L.top.position.copy(orb(az + PI, o.tEl ?? 1.25, rk)); L.top.target.position.copy(C);
  for (const l of [L.key, L.rim, L.top]) l.target.updateMatrixWorld();
  const E0 = o.lux ?? 3.2;
  L.key.intensity = E0 * rk * rk * (o.kI ?? 1); L.rim.intensity = E0 * rk * rk * 0.55 * (o.rI ?? 1); L.top.intensity = E0 * rk * rk * 0.35 * (o.tI ?? 1);
  L.key.angle = o.ang ?? 0.42;
  L.key.shadow.camera.near = Math.max(0.05, rk - 3.5); L.key.shadow.camera.far = rk + 4;
}
function rotulo(S, txt, sx, sy, d, linea, op, o = {}) {
  const cam = S.cam, n = txt.length + 2, base = o.base ?? 0.4;
  const w = anchoPant(cam, base * Math.max(1, n * 74 / 968), d), izq = enPantalla(cam, sx, sy, d);   // (sx, sy): borde izquierdo del rótulo
  const right = V(1, 0, 0).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion);
  const pos = izq.clone().addScaledVector(right, w / 2 - w * 0.02);
  const desde = izq.clone().addScaledVector(right, w * 0.035).addScaledVector(up, -w * 0.25 * 0.3);
  return { txt, punto: true, pos, w, op, linea, lineaDesde: desde, alin: 'izq', color: '#1b1c1e' };
}
const env = (tl, a, b, fi = 0.2, fo = 0.25) => Math.min(sm(tl, a, a + fi), 1 - sm(tl, b - fo, b));
// RECORRIDO CONTINUO DE LA CÁMARA (sin cortes): claves { t, p, m, fov, r, ang, v } unidas por curvas de Hermite de grado 5: la posición (p),
// la mirada (m) y el FOV pasan por cada clave sin esquinas, con la misma velocidad y la misma aceleración a los dos lados (sin parones,
// arranques ni frenazos bruscos).
// v = velocidad en la clave: 'seg' (la media del tramo que empieza → deriva a velocidad constante), 'prev' (la del tramo que acaba),
// 'auto' (de paso: media de los dos), 'pico' (lo más rápido de un vuelo), { p, m, fov } (dada, en m/s; si falta m, la de p) o nada
// (parada). La aceleración en la clave es 0 salvo en las 'auto' (la que piden las velocidades de al lado). Las luces (r, ang; si faltan,
// las de antes) van con smoothstep.
function velClave(K, i, ch) {
  const v = K[i].v, sec = (a, b) => ch === 'fov' ? (K[b].fov - K[a].fov) / (K[b].t - K[a].t) : K[b][ch].clone().sub(K[a][ch]).divideScalar(K[b].t - K[a].t);
  if (v === 'seg' && i < K.length - 1) return sec(i, i + 1);
  if (v === 'prev' && i > 0) return sec(i - 1, i);
  if (v === 'pico' && i > 0 && i < K.length - 1) {   // lo más rápido de un vuelo: en la dirección anterior → siguiente, con la velocidad que deja
    const T1 = K[i].t - K[i - 1].t, T2 = K[i + 1].t - K[i].t;   // los dos tramos acelerando y frenando una sola vez
    if (ch === 'fov') return (K[i + 1].fov - K[i - 1].fov) / (T1 + T2);
    const d = K[i + 1][ch].clone().sub(K[i - 1][ch]), L = d.length(), w = K[i][ch].distanceTo(K[i - 1][ch]) / T1 + K[i + 1][ch].distanceTo(K[i][ch]) / T2;
    return L < 1e-9 ? V(0, 0, 0) : d.multiplyScalar(w / L);
  }
  if (v === 'auto' && i > 0 && i < K.length - 1) {   // media de los dos tramos, pesada por su duración (la del más corto pesa más)
    const T1 = K[i].t - K[i - 1].t, T2 = K[i + 1].t - K[i].t, s1 = sec(i - 1, i), s2 = sec(i, i + 1);
    return ch === 'fov' ? (s1 * T2 + s2 * T1) / (T1 + T2) : s1.multiplyScalar(T2 / (T1 + T2)).addScaledVector(s2, T1 / (T1 + T2));
  }
  if (v && typeof v === 'object') { const x = ch === 'm' ? (v.m ?? v.p) : v[ch]; if (x !== undefined) return ch === 'fov' ? x : x.clone(); }
  return ch === 'fov' ? 0 : V(0, 0, 0);
}
function accClave(K, i, ch) {
  if (K[i].v === 'auto' && i > 0 && i < K.length - 1) {
    const T = K[i + 1].t - K[i - 1].t, a = velClave(K, i - 1, ch), b = velClave(K, i + 1, ch);
    return ch === 'fov' ? (b - a) / T : b.sub(a).divideScalar(T);
  }
  return ch === 'fov' ? 0 : V(0, 0, 0);
}
function recorrido(tl, K) {
  let i = 0; while (i < K.length - 2 && tl > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], T = b.t - a.t, o = {};
  const luz = (j, n, d) => { for (; j >= 0; j--) if (K[j][n] !== undefined) return K[j][n]; return d; };
  if (tl <= a.t || tl >= b.t) {   // fuera de las claves: sigue en línea recta a la velocidad de la clave del borde
    const j = tl <= a.t ? i : i + 1, k = K[j], dt = tl - k.t;
    for (const ch of ['p', 'm']) o[ch] = k[ch].clone().addScaledVector(velClave(K, j, ch), dt);
    o.fov = k.fov + velClave(K, j, 'fov') * dt; o.r = luz(j, 'r', 5); o.ang = luz(j, 'ang', 0.42); return o;
  }
  const s = (tl - a.t) / T, s2 = s * s, s3 = s2 * s, s4 = s3 * s, s5 = s4 * s;
  const H0 = 1 - 10 * s3 + 15 * s4 - 6 * s5, H1 = s - 6 * s3 + 8 * s4 - 3 * s5, H2 = 0.5 * s2 - 1.5 * s3 + 1.5 * s4 - 0.5 * s5;
  const H3 = 0.5 * s3 - s4 + 0.5 * s5, H4 = -4 * s3 + 7 * s4 - 3 * s5, H5 = 10 * s3 - 15 * s4 + 6 * s5;
  for (const ch of ['p', 'm']) o[ch] = a[ch].clone().multiplyScalar(H0).addScaledVector(velClave(K, i, ch), H1 * T).addScaledVector(accClave(K, i, ch), H2 * T * T)
    .addScaledVector(accClave(K, i + 1, ch), H3 * T * T).addScaledVector(velClave(K, i + 1, ch), H4 * T).addScaledVector(b[ch], H5);
  o.fov = H0 * a.fov + H1 * T * velClave(K, i, 'fov') + H2 * T * T * accClave(K, i, 'fov') + H3 * T * T * accClave(K, i + 1, 'fov') + H4 * T * velClave(K, i + 1, 'fov') + H5 * b.fov;
  const e = s2 * (3 - 2 * s);
  o.r = lerp(luz(i, 'r', 5), luz(i + 1, 'r', 5), e); o.ang = lerp(luz(i, 'ang', 0.42), luz(i + 1, 'ang', 0.42), e);
  return o;
}

// LA CÁMARA DE LOS DOS PLANOS: un solo recorrido. «muelle» empieza avanzando dentro del polvo (la cámara viene de la caída de la fábrica,
// hacia delante), sigue acercándose mientras el freno se monta, se arrima a la mitad derecha (cuerda, muelle, biela, garra y guía) cuando
// la cuerda tira, empuja al curvarse el muelle y llega a la garra cuando se esconde. Desde ahí, sin corte, VUELA a la cuerda subiendo por
// el mecanismo (garra → biela → muelle → cuerda, alejándose un poco para no barrer el cuadro): el vuelo cruza el límite entre los dos
// planos y los dos usan las mismas claves (VUELO, en tiempo de «garras»; «muelle» las ve desplazadas su duración), así que en el límite
// la cámara es la misma (posición, mirada, FOV) y va a la misma velocidad. «garras» llega a la cuerda antes de «rompe», se aleja para ver
// estirarse el muelle, empuja hasta la garra cuando se clava, se aleja para enseñar la guía y al final se mete en el hueco entre la garra
// y el diente.
const YB = H0 + DY_ARRIBA + Y_E + S_MAX + T.top + 0.42;   // punto de rotura de la cuerda
const VUELO = [
  { t: -0.62, p: V(1.085, H0 + 2.425, 1.0), m: V(0.855, H0 + 2.325, 0), fov: 32, r: 5, ang: 0.42, v: { p: V(-0.03, 0.07, 0.02), m: V(-0.04, 0.05, 0) } },   // sobre la garra, empieza a subir
  { t: 0.14, p: V(0.6925, 3.3125, 1.5), m: V(0.4275, 3.2625, 0), fov: 40, r: 4, ang: 0.36, v: 'pico' },                                                  // sube por el mecanismo
  { t: 0.92, p: V(0.30, YB - 0.10, 0.97), m: V(0, YB - 0.10, 0), fov: 34, r: 3, ang: 0.3, v: { p: V(-0.004, 0.012, -0.05), m: V(0, 0.012, 0) } },       // la cuerda, al romperse
];
function camMuelle(tl, m, dur) {
  const h = H0;
  const mA = V(0.08, 1.95, 0), A1 = V(0.95, 3.05, 5.5), dA = mA.clone().sub(A1).normalize(), A0 = A1.clone().addScaledVector(dA, -1.05);
  const B0 = { p: V(1.45, h + 2.455, 3.2), m: V(0.47, h + 2.515, 0) }, C0 = { p: V(1.10, h + 2.405, 1.05), m: V(0.86, h + 2.315, 0) };
  const tB0 = m.tira - 0.04, tC = Math.min(m.esconde + 0.41, dur - 0.9);
  const sAB = B0.p.clone().sub(A1).divideScalar(tB0 - 1.35), sABm = B0.m.clone().sub(mA).divideScalar(tB0 - 1.35);
  const K = [
    { t: 0, p: A0, m: mA, fov: 40, r: 5, ang: 0.42, v: { p: dA.clone().multiplyScalar(1.2), m: V(0, 0, 0) } },   // dentro del polvo, avanzando
    { t: 1.35, p: A1, m: mA, fov: 40, v: { p: sAB.clone().multiplyScalar(0.5), m: sABm.clone().multiplyScalar(0.5) } },
    { t: tB0, p: B0.p, m: B0.m, fov: 35, v: 'seg' },                                                           // la mitad derecha
    { t: m.curva, p: V(1.42, h + 2.45, 3.08), m: V(0.48, h + 2.51, 0), fov: 35, v: 'prev' },                 // «se curva»: empuja hacia la garra
    { t: tC, p: C0.p, m: C0.m, fov: 32, v: { p: V(-0.02, 0.02, -0.10), m: V(0, 0.01, 0) } },                   // la garra, que aún gira
    ...VUELO.map(k => ({ ...k, t: dur + k.t })),                                                               // = «garras» desde tl = 0
  ];
  return recorrido(tl, K);
}
function camGarras(tl, m, dur) {
  const h = H0, yT = 36 * PASO;
  const K = [
    ...VUELO,
    { t: 1.00, p: V(0.2997, YB - 0.099, 0.966), m: V(0, YB - 0.099, 0), fov: 34, v: 'prev' },
    { t: 1.643, p: V(0.4751, 3.614, 2.4), m: V(0.094, 3.5852, 0), fov: 38, r: 4.2, ang: 0.38, v: 'pico' },      // se aleja (sobre todo hacia atrás)
    { t: 2.30, p: V(1.47, h + 2.455, 3.25), m: V(0.47, h + 2.515, 0), fov: 35, r: 5, ang: 0.42, v: 'seg' },     // el muelle se estira
    { t: 2.84, p: V(1.44, h + 2.455, 3.13), m: V(0.47, h + 2.515, 0), fov: 35, v: 'prev' },
    { t: 3.248, p: V(1.278, 2.862, 2.23), m: V(0.7025, 2.851, 0), fov: 34, v: 'pico' },                          // empuja a la garra
    { t: 3.86, p: V(1.035, yT + 0.075, 0.88), m: V(0.935, yT + 0.022, 0), fov: 30, r: 2.2, ang: 0.25, v: 'seg' }, // la garra se clava
    { t: 4.70, p: V(1.023, yT + 0.066, 0.71), m: V(0.94, yT + 0.017, 0), fov: 30, v: 'prev' },
    { t: 5.42, p: V(1.12, yT + 0.25, 1.25), m: V(0.95, yT + 0.1, 0), fov: 30, v: 'seg' },                         // la guía dentada
    { t: 5.74, p: V(1.115, yT + 0.245, 1.21), m: V(0.95, yT + 0.1, 0), fov: 30, v: 'prev' },
    { t: dur, p: V(0.958, yT + 0.042, 0.05), m: V(0.985, yT + 0.012, -0.01), fov: 30, v: { p: V(0, 0, -0.6), m: V(0, 0, -0.6) } },   // el hueco
  ];
  const c = recorrido(tl, K);
  // el golpe de la brida en el taco y el tirón al clavarse: sacudidas cortas que empiezan en cero
  if (tl > m.golpe) { const k = Math.exp(-(tl - m.golpe) / 0.09), u = tl - m.golpe, sv = V(0.012 * Math.sin(u * 83) * k, 0.014 * Math.sin(u * 67) * k, 0); c.p.add(sv); c.m.add(sv); }
  if (tl > m.clavan) { const k = Math.exp(-(tl - m.clavan) / 0.08), u = tl - m.clavan; c.p.add(V(0.004 * Math.sin(u * 90) * k, 0.005 * Math.sin(u * 73) * k, 0)); }
  return c;
}

// ------------------------------------------------------------------ las piezas se montan solas (0 → ≈ 1,8 s)
function montar(tl) {
  for (const v of E.vuelos) {
    const k = eo(cl((tl - v.t0) / v.dur)), q = 1 - k;
    if (v.guia) { v.w.position.copy(v.base).addScaledVector(v.d, q); v.w.rotation.set(v.r.x * q, v.r.y * q, v.r.z * q); }
    else { v.w.position.copy(v.d).multiplyScalar(q); v.w.rotation.set(v.r.x * q, v.r.y * q, v.r.z * q); }
    v.w.visible = tl >= v.t0 - 0.01;
  }
}
function montado() { for (const v of E.vuelos) { if (v.guia) v.w.position.copy(v.base); else v.w.position.set(0, 0, 0); v.w.rotation.set(0, 0, 0); v.w.visible = true; } }

// el polvo claro que llena el cuadro al empezar el plano y se despeja. Empieza del color exacto del polvo con que acaba fabrica.js
// (≈ 243, 234, 217 en pantalla, más cálido que el estudio): una tapa lisa casi opaca en el primer fotograma que se abre en 0,2 s, y los
// velos pasan de ese color al blanco del estudio mientras se despejan.
const POLVO_FAB = 0xf3ead9, C_FAB = new THREE.Color(POLVO_FAB), C_VELO = new THREE.Color(0xf3efe7);
function polvo(S, tl) {
  const cam = S.cam, d = 0.05, h = 2 * Math.tan(cam.fov * PI / 360) * d, w = h * cam.aspect;
  const tp = 1 - sm(tl, 0, 0.2); E.tapa.visible = tp > 0.003;
  if (E.tapa.visible) {
    E.tapa.position.copy(cam.position).add(V(0, 0, -d * 0.9).applyQuaternion(cam.quaternion)); E.tapa.quaternion.copy(cam.quaternion);
    E.tapa.scale.set(w * 1.3, h * 1.3, 1); E.tapa.material.opacity = tp;
  }
  E.velos.forEach((m, i) => {
    const op = i === 0 ? 1 - sm(tl, 0.02, 0.3) : 0.85 * (1 - sm(tl, 0.08, 0.42));
    m.visible = op > 0.003; if (!m.visible) return;
    m.position.copy(cam.position).add(V(0, 0, -d).applyQuaternion(cam.quaternion)); m.quaternion.copy(cam.quaternion);
    const s = 1.6 + tl * (i ? 2.2 : 1.4); m.scale.set(w * s, h * s, 1); m.material.opacity = op;
    m.material.color.copy(C_FAB).lerp(C_VELO, sm(tl, 0.05, 0.4));
    m.material.map.offset.set(0.13 * i + tl * 0.05, tl * (i ? -0.12 : 0.08));
  });
  const op = 0.9 * (1 - sm(tl, 0.2, 1.4)); E.motas.visible = op > 0.01;
  if (E.motas.visible) {
    E.motas.material.opacity = op; const p = E.motas.geometry.attributes.position, p0 = E.motasP0;
    for (let i = 0; i < p.count; i++) { p.setXYZ(i, p0[i * 3] + 0.05 * Math.sin(i + tl), p0[i * 3 + 1] - 0.18 * tl * (0.5 + rnd(i * 9.1)), p0[i * 3 + 2] + 0.04 * tl); }
    p.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ cuerda en el estudio
const TOPE = 9, RCABO = 0.0092;   // la cuerda sube hasta aquí (fuera de cuadro)
function cuerdaRecta(S, eng, holgura = 0) {
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(V(holgura * 0.18 * Math.sin(u * PI) * (1 - u), lerp(eng.y, TOPE, u), holgura * 0.12 * Math.sin(u * PI * 2) * (1 - u))); }
  pts[0].copy(eng);
  E.cuerda.userData.actualizar(pts); E.cuerda.visible = true;
}

// ------------------------------------------------------------------ PLANO «muelle»
const MM = { invento: 0.57, freno: 1.13, mientras: 1.79, cuerda: 2.22, tira: 2.62, muelle: 3.26, curva: 3.82, esconde: 4.54, garras: 5.42 };
function planoMuelle(S, tl, o) {
  const m = { ...MM, ...(o.m || {}) }, dur = o.dur ?? 6.01, pl = E.plat, ud = pl.userData;
  montar(tl);
  const mec = mecMuelle(tl, m);
  pl.position.set(0, H0 + mec.dy, 0); ud.set(mec.c);
  // la cuerda baja con su grillete abierto, el grillete abraza la orejeta y entra el pasador («la cuerda», 2,22)
  const tB = m.cuerda - 0.42, kB = eo(cl((tl - tB) / 0.3)), kP = eio(cl((tl - (m.cuerda - 0.12)) / 0.14));
  ud.terminalLibre = true;
  const yc = ud.estado.yc;
  ud.terminal.position.set(0, yc + 1.6 * (1 - kB), 0);
  ud.pasador.position.set(0, T.pas, 0.075 * (1 - kP));
  ud.set(mec.c);
  pl.updateMatrixWorld(true);
  const eng = pl.localToWorld(ud.enganche.clone());
  E.cuerda.visible = tl > tB - 0.05;
  if (E.cuerda.visible) cuerdaRecta(S, eng, 1 - sm(tl, m.cuerda, m.tira + 0.1));
  E.arriba.visible = false; E.cabos.forEach(c => { c.visible = false; }); E.fib.visible = false;
  // cámara (un solo recorrido con «garras»: camMuelle), con lo importante por encima de los subtítulos
  const c = camMuelle(tl, m, dur);
  camara(S, c.p, c.m, c.fov);
  luces(S, c.m, { r: c.r, ang: c.ang });
  polvo(S, tl);
  // rótulos (texto oscuro sobre el blanco)
  const rot = [];
  const cam = S.cam;
  const opC = env(tl, m.cuerda, m.muelle + 0.15);
  if (opC > 0) { const p = V(0, eng.y + 0.32, 0); const d = cam.position.distanceTo(p); rot.push(rotulo(S, 'CUERDA', -0.5, 0.62, d, p, opC)); }
  const opM = env(tl, m.muelle, m.esconde + 0.1);
  if (opM > 0) { const p = pl.localToWorld(V(0.3, ud.estado.yc + 0.03, 0.03)); const d = cam.position.distanceTo(p); rot.push(rotulo(S, 'MUELLE DE CARRO', -0.5, 0.44, d, p, opM)); }
  const opG = env(tl, m.garras - 0.4, dur, 0.2, 0.3);   // con la garra ya escondida y en primer plano; se va cuando la cámara vuela a la cuerda
  if (opG > 0) { const p = pl.localToWorld(V(PV[0] - 0.01, PV[1] - 0.06, 0.02)); const d = cam.position.distanceTo(p); rot.push(rotulo(S, 'GARRA', -0.75, 0.56, d, p, opG)); }
  return { entorno: 'blanco', entornoOpc: { int: 0.85 }, rotulos: rot, fundido: 0, exposicion: 1.0 };
}

// ------------------------------------------------------------------ PLANO «garras»
const MG = { cuerda: 0.36, rompe: 0.92, muelle: 1.64, estira: 2.12, golpe: 2.76, garras: 3.56, clavan: 4.12, dientes: 4.84, guias: 5.48 };
const CABOS = [   // cada cabo se parte a su altura (sobre el punto de rotura) y a su tiempo (antes de «rompe»)
  { dy: 0.012, t: -0.24 }, { dy: -0.016, t: -0.1 }, { dy: 0.02, t: 0 },   // (la cámara llega a la cuerda en «rompe», frenando)
];
Object.assign(DBG, { camMuelle, camGarras, recorrido, MM, MG, YB });
function planoGarras(S, tl, o) {
  const m = { ...MG, ...(o.m || {}) }, dur = o.dur ?? 6.24, pl = E.plat, ud = pl.userData;
  montado(); ud.terminalLibre = false; ud.pasador.position.set(0, T.pas, 0);
  const mec = mecGarras(tl, m);
  pl.position.set(0, H0 + mec.dy, 0);
  ud.set(mec.c, { giroMin: giroContacto(mec.dy) });
  pl.updateMatrixWorld(true);
  const eng = pl.localToWorld(ud.enganche.clone());
  const eng0y = H0 + DY_ARRIBA + Y_E + S_MAX + T.top;   // el enganche cuando se rompe (cuerda tirando)
  const yb = eng0y + 0.42;                              // punto de rotura
  cuerdaRota(S, tl, m, eng, eng0y, yb);
  // cámara (sigue la de «muelle» sin corte: camGarras)
  const yT = 36 * PASO;   // suelo del diente
  const c = camGarras(tl, m, dur);
  camara(S, c.p, c.m, c.fov, tl > 3.0 ? 0.004 : 0.01);
  // al meterse en el hueco entre la garra y el diente se apaga la luz (la principal se cierra sobre la punta) solo en los últimos ≈ 0,13 s,
  // con la cámara ya entrando: el fondo NO se oscurece (lo poco que se ve aún por la rendija sigue blanco hasta que la madera lo tapa en
  // dur − 0,07, comprobado con el fondo en magenta), así que nada pasa por gris; el fundido solo remata los dos últimos fotogramas
  const osc = 1 - sm(tl, dur - 0.15, dur - 0.025);
  luces(S, c.m, { r: c.r, ang: lerp(c.ang, 0.1, 1 - osc), lux: 3.2 * osc, rI: osc, tI: osc });
  polvo(S, 99);
  const rot = [];
  const opG = env(tl, m.dientes + 0.1, dur - 0.5);
  if (opG > 0) { const gw = E.guias[1], p = V(SEP / 2 + 0.05, yT + 0.16, GW / 2); const d = S.cam.position.distanceTo(p); rot.push(rotulo(S, 'GUÍA DENTADA', -0.85, 0.66, d, p, opG)); }
  const fundido = sm(tl, dur - 0.045, dur - 0.008);
  return { entorno: 'blanco', entornoOpc: { int: 0.85 * osc, fondo: DBG.fondo ?? 0xf0f0ee }, rotulos: rot, fundido, exposicion: 1.0 };
}
// la cuerda que se parte: tramo de abajo (con el muelle), tres cabos que se rompen uno a uno, trozo de arriba que sale disparado, fibras
function cuerdaRota(S, tl, m, eng, eng0y, yb) {
  const r = m.rompe, roto = tl >= r, ts = tl - r;
  const baja = eng.y - eng0y;                                   // lo que ha bajado la plataforma desde la rotura
  const sube = roto ? 0.25 * ts + 0.75 * ts * ts : 0;          // el trozo de arriba sale disparado hacia arriba
  const z0 = yb - 0.1, z1 = yb + 0.1;                          // tramo de los cabos
  const inc = roto ? 0.9 * sm(ts, 0.1, 5) : 0;                 // el trozo de abajo se va doblando hacia atrás (−z)
  const ejeAbajo = (y) => {                                    // eje del trozo de abajo (doblándose) a la altura y (en reposo)
    const a = y - eng0y, Lp = z1 - eng0y; if (inc < 1e-4) return V(0, eng0y + a + baja, 0);
    const g = inc * a / Lp, R = Lp / inc; return V(0, eng0y + Math.sin(g) * R + baja - 0.015 * sm(ts, 0, 0.4), -(1 - Math.cos(g)) * R);
  };
  // tramo de abajo: del enganche al inicio de los cabos
  const pa = []; for (let i = 0; i <= 8; i++) pa.push(ejeAbajo(lerp(eng0y, z0 + 0.01, i / 8))); pa[0].copy(eng);
  E.cuerda.userData.actualizar(pa); E.cuerda.visible = true;
  // tramo de arriba: del final de los cabos hasta arriba
  const pb = []; for (let i = 0; i <= 8; i++) { const y = lerp(z1 - 0.01, TOPE, i / 8); pb.push(V(0.02 * Math.sin(ts * 3) * (roto ? sm(ts, 0, 0.5) : 0) * (1 - i / 8), y + sube, 0)); }
  E.arriba.userData.actualizar(pb, 0.018, { s0: (z1 - 0.01) - eng0y }); E.arriba.visible = pb[0].y < TOPE - 0.5;
  // cabos: hélices de radio 0,0088 (cada uno de 0,0092 de radio: por fuera, los 18 mm de la cuerda), con la misma vuelta que la cuerda
  const rh = 0.0088, fase = y => 2 * PI * (y - eng0y) / LAY;
  E.fib.visible = true; let nf = 0;
  for (let i = 0; i < 3; i++) {
    const cb = CABOS[i], tR = r + cb.t, yR = yb + cb.dy, rotoC = tl >= tR, tc = tl - tR;
    const abre = rotoC ? eo(cl(tc / 0.35)) : 0;
    const hel = (y, abajo) => {   // punto del cabo i a la altura y (en reposo), con el extremo suelto que se abre
      const th = fase(y) + 2 * PI * i / 3, cerca = abajo ? sm(y, yR - 0.06, yR) : 1 - sm(y, yR, yR + 0.06);
      const rr = rh + 0.01 * abre * cerca * cerca, c = V(Math.cos(th) * rr, 0, -Math.sin(th) * rr);
      if (abajo) { const e = ejeAbajo(y); return e.add(c).add(V(0, -0.008 * abre * cerca, 0)); }
      return V(c.x, y + sube + 0.008 * abre * cerca, c.z);
    };
    const A = [], B = [];
    if (!rotoC) { for (let k = 0; k <= 24; k++) A.push(hel(lerp(z0, z1, k / 24), true)); }
    else {
      for (let k = 0; k <= 14; k++) A.push(hel(lerp(z0, yR, k / 14), true));
      for (let k = 0; k <= 14; k++) B.push(hel(lerp(yR, z1, k / 14), false));
    }
    // (sin romper, la parte de arriba del cabo va con la de abajo: el eje es el mismo hasta la rotura)
    if (!roto && !rotoC) { /* entero */ }
    // los extremos rotos se afinan (el cabo se abre en hilos: los pelos de abajo)
    const rA = rotoC ? (u => RCABO * (1 - 0.5 * sm(u, 0.72, 1))) : RCABO, rB = u => RCABO * (1 - 0.5 * (1 - sm(u, 0, 0.28)));
    E.cabos[i * 2].userData.actualizar(A, rA, { s0: z0 - eng0y }); E.cabos[i * 2].visible = true;
    E.cabos[i * 2 + 1].visible = B.length > 1; if (B.length > 1) E.cabos[i * 2 + 1].userData.actualizar(B, rB, { s0: yR - eng0y });
    // fibras: al partirse, saltan; luego, los extremos deshilachados
    if (rotoC) {
      const th = fase(yR) + 2 * PI * i / 3, rad = V(Math.cos(th), 0, -Math.sin(th));
      for (let k = 0; k < 18 && nf < 220; k++, nf++) {
        const sem = i * 100 + k, e = (rnd(sem) - 0.5) * 2.2, az = (rnd(sem * 3) - 0.5) * 2.4;
        const dir = rad.clone().applyAxisAngle(V(0, 1, 0), az).multiplyScalar(Math.cos(e)).add(V(0, Math.sin(e), 0)).normalize();
        const v0 = 0.12 + 0.3 * rnd(sem * 5), tau = 0.5 + 0.4 * rnd(sem * 7), dd = v0 * tau * (1 - Math.exp(-tc / tau));
        const p0 = V(rad.x * rh, yR + (rnd(sem * 11) - 0.5) * 0.01, rad.z * rh).addScaledVector(dir, dd);
        p0.y += (k % 2 ? sube : baja) * 0.0 - 0.02 * tc * tc;
        const L = 0.007 + 0.016 * rnd(sem * 13), giro = tc * (rnd(sem * 17) - 0.5) * 6;
        const ax = dir.clone().applyAxisAngle(V(rnd(sem * 19) - 0.5, rnd(sem * 23) - 0.5, rnd(sem * 29) - 0.5).normalize(), giro);
        E.fib.userData.fibra(nf, p0, p0.clone().addScaledVector(ax, L), 0.45 + 0.4 * rnd(sem * 31));
      }
      for (const [ab, sg] of [[true, -1], [false, 1]]) for (let k = 0; k < 9 && nf < 220; k++, nf++) {   // pelos del extremo
        const sem = i * 50 + k + (ab ? 0 : 500), p = hel(yR + sg * 0.002, ab), dir = V((rnd(sem) - 0.5) * 1.2, sg * (0.6 + rnd(sem * 2)), (rnd(sem * 3) - 0.5) * 1.2).normalize();
        E.fib.userData.fibra(nf, p.clone().addScaledVector(dir, -0.004), p.clone().addScaledVector(dir, 0.008 + 0.016 * rnd(sem * 5) * abre), 0.6);
      }
    }
  }
  for (let k = nf; k < 220; k++) E.fib.userData.fibra(k, V(0, 0, 0), V(0, 0, 0));
}

// ------------------------------------------------------------------ PLANOS
export function plano(S, nombre, tl, o = {}) {
  if (nombre === 'muelle') return planoMuelle(S, tl, o);
  if (nombre === 'garras') return planoGarras(S, tl, o);
  return { entorno: 'blanco' };
}
