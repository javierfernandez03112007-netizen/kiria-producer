// «La central del Niágara»: LA CENTRAL DE 1895 (pieza central.js). Planos 'central' (fuera, de día), 'dentro' (el edificio y la tierra
// se cortan: el pozo, la tubería forzada con el agua que cae y la turbina del fondo) y 'eje' (el eje que sube por el pozo hasta el
// generador de campo giratorio exterior, abierto en corte). Exporta turbina1895() para la pieza de las cataratas.
//
// Ejes del mundo (metros): y arriba (suelo en y = 0); el edificio es largo en z (de −22,5 a 22,5) y ancho en x (de −9 a 9); el canal
// que trae el agua del río va a su derecha (x de 12 a 26) y el río queda detrás (z < −80). Debajo del edificio, el pozo (x de −3,5 a 3,5,
// hasta y = −51) con tres grupos en fila (z = 0, −9, −18): tubería forzada (x = XP) que baja del canal, turbina en el fondo y eje
// vertical (x = XT) hasta el generador de la sala. El CORTE es el plano z = zc (se queda lo de detrás, z ≤ zc): cada malla cerrada
// pinta sus caras de atrás como cara de corte (gris mate, con la normal del plano), así que vale para piezas que giran y para un
// plano que se mueve; la roca tiene su cara de corte dibujada aparte (rocaCorte).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { torno, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

// ------------------------------------------------------------------ medidas (metros)
const ED = { x0: -9, x1: 9, z0: -22.5, z1: 22.5, e: 1.0, alero: 13.0, pend: Math.tan(30 * PI / 180) };   // edificio
const CANAL = { x0: 12, x1: 26, agua: -1.2, fondo: -6.5, z0: -90, z1: 46 };                               // canal de entrada
const POZO = { x0: -3.5, x1: 3.5, z0: -21.5, z1: 21.5, fondo: -51 };                                     // pozo de las turbinas
const PISO = 0.5;                                    // suelo de la sala de generadores
const UNI = [0, -9, -18];                            // z de cada grupo (el primero, en el plano del corte)
const XT = -1.3, XP = 2.0;                           // eje de la turbina y del generador; eje de la tubería forzada
const RP = 1.0, RPi = 0.965;                          // tubería forzada de 2 m (chapa de 3,5 cm)
const YT = -47.5;                                    // plano medio del rodete
const YI = YT + 1.0, RI = 0.75;                      // entrada horizontal a la caja de la turbina (de 1,5 m)
const YTOMA = -4.5;                                  // eje de la toma (tramo horizontal desde el canal)
const RB1 = 1.6, RB2 = 1.5;                           // radios de los codos (arriba y abajo)
const TU = { r1: 1.10, r2: 1.34, y0: -0.27, y1: 0.16, n: 30, gv0: 0.70, gv1: 1.06, ngv: 24, rc: 1.115, ec: 0.035, ycA: 0.18, ycB: 1.95 };   // turbina (relativo a YT)
const ZT = { tubo: 0.29, gor: 0.225 };                // tubo fijo central y gorrón del eje que lo cruza
const RE = 0.42;                                     // eje hueco de chapa remachada (Ø 0,84 m)
const NIV = [-39, -29.5, -20, -10.5];                // cojinetes del eje (vigas que cruzan el pozo)
const YG = PISO + 1.72;                              // altura de la muesca del generador (a media altura de los polos)
const YM = YT - 0.06;                                 // altura de la muesca de la turbina (corte horizontal bajo: se ve el fondo de los canales)
const GEN = { ra0: 1.02, ra1: 1.38, ya0: 1.20, ya1: 2.25, rp0: 1.40, rp1: 1.66, ry1: 1.90, yy0: 0.98, yy1: 2.48, polos: 12, ranuras: 72 };   // generador (desde el suelo de la sala)

// ------------------------------------------------------------------ plano del corte (compartido por todos los materiales que se cortan)
const PLANO = new THREE.Plane(V(0, 0, -1), 1e4);     // se queda z ≤ zc (constante = zc); lejos = sin corte
const UPLANO = { value: new THREE.Vector4(0, 0, -1, 1e4) };
// MUESCA de la turbina: con clipIntersection solo se quita lo que está a la vez delante del corte (z > zc) y por encima de PLANO_H
// (y > yh): el cuarto de delante y de arriba. Así, delante del corte, el rodete y el distribuidor quedan cortados en horizontal y se ven
// desde arriba (las palas curvas y el agua que pasa entre ellas). yh = −1e4: sin muesca (corte vertical normal).
const PLANO_H = new THREE.Plane(V(0, -1, 0), -1e4);
const UPLANO_H = { value: new THREE.Vector4(0, -1, 0, -1e4) };
// la misma muesca para el generador (a media altura de los polos): se ve en planta la corona de imanes alrededor del inducido
const PLANO_G = new THREE.Plane(V(0, -1, 0), -1e4);
const UPLANO_G = { value: new THREE.Vector4(0, -1, 0, -1e4) };
function ponCorte(zc, yh = -1e4, yg = -1e4) { PLANO.constant = zc; UPLANO.value.set(PLANO.normal.x, PLANO.normal.y, PLANO.normal.z, PLANO.constant);
  PLANO_H.constant = yh; UPLANO_H.value.set(0, -1, 0, yh); PLANO_G.constant = yg; UPLANO_G.value.set(0, -1, 0, yg); }

// ------------------------------------------------------------------ geometría
// normales con pliegue soldando vértices a 0,5 mm (las piezas son de metros)
function pliegue(g, ang = 0.6) {
  const r = g.index ? g.toNonIndexed() : g, P = r.attributes.position, nt = P.count / 3, cd = Math.cos(ang);
  const fN = new Float32Array(nt * 3), M = new Map(), K = new Array(P.count);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < nt; t++) {
    a.fromBufferAttribute(P, 3 * t); b.fromBufferAttribute(P, 3 * t + 1); c.fromBufferAttribute(P, 3 * t + 2);
    c.sub(b); a.sub(b); c.cross(a); const l = c.length(); if (l > 0) c.multiplyScalar(1 / l);
    fN[3 * t] = c.x; fN[3 * t + 1] = c.y; fN[3 * t + 2] = c.z;
    for (let k = 0; k < 3; k++) {
      const i = 3 * t + k, h = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000);
      K[i] = h; let L = M.get(h); if (!L) M.set(h, L = []); L.push(t);
    }
  }
  const N = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const t = (i / 3) | 0, fx = fN[3 * t], fy = fN[3 * t + 1], fz = fN[3 * t + 2]; let sx = 0, sy = 0, sz = 0;
    for (const u of M.get(K[i])) { const ux = fN[3 * u], uy = fN[3 * u + 1], uz = fN[3 * u + 2]; if (fx * ux + fy * uy + fz * uz > cd) { sx += ux; sy += uy; sz += uz; } }
    const l = Math.hypot(sx, sy, sz) || 1; N[3 * i] = sx / l; N[3 * i + 1] = sy / l; N[3 * i + 2] = sz / l;
  }
  r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return r;
}
const areaPerfil = p => { let A = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; A += x1 * y2 - x2 * y1; } return A / 2; };
// sólido de revolución alrededor de +y: perfil CERRADO [[r, y], …], normales hacia fuera, aristas vivas
function rev(perfil, n = 48, ang = 0.6) {
  const p = perfil.slice(); if (areaPerfil(p) < 0) p.reverse();
  const g = torno([...p, p[0]], n); g.rotateX(-PI / 2); return pliegue(g, ang);
}
// rectángulo redondeado (Vector2, antihorario, sin puntos repetidos)
function rr(x0, y0, x1, y1, r, n = 6) {
  const p = []; r = Math.max(1e-4, Math.min(r, (x1 - x0) / 2 - 1e-5, (y1 - y0) / 2 - 1e-5));
  for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, PI / 2], [x0 + r, y0 + r, PI], [x1 - r, y0 + r, 1.5 * PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * PI / 2; p.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
  return p;
}
// extrusión en z de z0 a z1 con bisel que no agranda la pieza: f(d) da el contorno (y agujeros) metidos d hacia dentro
function extr(f, z0, z1, b = 0, seg = 2, cs = 6) {
  const bs = b * 0.9, { c, h = [] } = f(bs), s = new THREE.Shape(c); for (const a of h) s.holes.push(new THREE.Path(a));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: bs, bevelSegments: seg, curveSegments: cs });
  g.translate(0, 0, z0 + b); return pliegue(g, 0.6);
}
// caja con las aristas biseladas (closed), centrada en c, medidas totales s
function caja(sx, sy, sz, b = 0.01) {
  const g = extr(d => ({ c: rr(-sx / 2 + d, -sy / 2 + d, sx / 2 - d, sy / 2 - d, Math.max(0.0005, b - d), 2) }), -sz / 2, sz / 2, b, 2);
  return g;
}
// UV en metros según la cara (caja o pared): u, v del plano que más mira la normal
function uvMetros(g, m = 1, o = [0, 0]) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[2 * i] = a / m + o[0]; uv[2 * i + 1] = b / m + o[1];
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// tubo de pared cerrada a lo largo de un camino de puntos (Vector3) con radio exterior R(s) e interior Ri(s) (s = metros desde el
// principio). UV: u = alrededor (0–1), v = metros a lo largo. fin(φ) opcional: desplaza el último anillo a lo largo del eje (recorte en
// silla contra la caja de la turbina). Normales suaves; anillos de los extremos con su normal.
function tuboCamino(pts, R, Ri, rs = 40, fin = null, ini = null) {
  const n = pts.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  // marcos de referencia sin giro (transporte paralelo)
  const T = pts.map((p, i) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  const N0 = Math.abs(T[0].z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0); const Nn = [N0.clone().sub(T[0].clone().multiplyScalar(N0.dot(T[0]))).normalize()];
  for (let i = 1; i < n; i++) { const q = new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i]); Nn.push(Nn[i - 1].clone().applyQuaternion(q).normalize()); }
  const pos = [], nor = [], uv = [], idx = [];
  const capa = (rad, sg) => {
    const o = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const B = T[i].clone().cross(Nn[i]).normalize(), r = rad(L[i], i);
      for (let k = 0; k <= rs; k++) {
        const a = k / rs * 2 * PI, d = Nn[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        const p = pts[i].clone().addScaledVector(d, r);
        if (i === n - 1 && fin) p.addScaledVector(T[i], fin(p, a));
        if (i === 0 && ini) p.addScaledVector(T[i], ini(p, a));
        pos.push(p.x, p.y, p.z); nor.push(d.x * sg, d.y * sg, d.z * sg); uv.push(k / rs, L[i]);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < rs; k++) {
      const a = o + i * (rs + 1) + k, b = a + rs + 1;
      if (sg < 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    return o;
  };
  const oF = capa((s, i) => R(s, i), 1), oD = capa((s, i) => Ri(s, i), -1);
  for (const [i, sg] of [[0, -1], [n - 1, 1]]) {   // anillos de los extremos
    const o = pos.length / 3, t = T[i];
    for (let k = 0; k <= rs; k++) for (const base of [oF, oD]) { const j = base + i * (rs + 1) + k; pos.push(pos[3 * j], pos[3 * j + 1], pos[3 * j + 2]); nor.push(t.x * sg, t.y * sg, t.z * sg); uv.push(k / rs, L[i]); }
    for (let k = 0; k < rs; k++) { const a = o + 2 * k, b = a + 1, c = a + 2, d = a + 3; if (sg > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// camino de un tubo doblado: tramos rectos entre esquinas E y arcos de radio Rb en cada esquina, con puntos cada «paso»
function trazado(E, Rb, paso = 0.25) {
  const out = [E[0].clone()];
  for (let i = 1; i < E.length - 1; i++) {
    const a = E[i - 1], b = E[i], c = E[i + 1], d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize(), ang = Math.acos(cl(d1.dot(d2), -1, 1));
    const rb = Array.isArray(Rb) ? Rb[i - 1] : Rb;
    if (ang < 1e-4) { out.push(b.clone()); continue; }
    const t = rb * Math.tan(ang / 2), p1 = b.clone().addScaledVector(d1, -t), n1 = d2.clone().addScaledVector(d1, -d1.dot(d2)).normalize(), C = p1.clone().addScaledVector(n1, rb);
    const m = Math.max(8, Math.ceil(ang * rb / paso * 2.5));
    for (let j = 0; j <= m; j++) { const th = ang * j / m; out.push(C.clone().addScaledVector(n1, -rb * Math.cos(th)).addScaledVector(d1, rb * Math.sin(th))); }
  }
  out.push(E[E.length - 1].clone());
  const den = [out[0]];
  for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i], k = Math.max(1, Math.ceil(a.distanceTo(b) / paso)); for (let j = 1; j <= k; j++) den.push(a.clone().lerp(b, j / k)); }
  return den.filter((p, i) => i === 0 || p.distanceTo(den[i - 1]) > 1e-6);
}
// remaches (cabezas en casquete) en una lista de puntos con su normal → una geometría
function remaches(lista, r = 0.018) {
  const base = new THREE.SphereGeometry(r, 7, 3, 0, 2 * PI, 0, PI / 2), gs = [];
  base.scale(1, 0.55, 1);
  for (const [p, nrm] of lista) { const g = base.clone(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), nrm)); g.translate(p.x, p.y, p.z); gs.push(g); }
  return gs.length ? mergeGeometries(gs) : null;
}
// virola cilíndrica cerrada (entre los radios R0 y R1, de y0 a y1, eje +y) con un agujero redondo hacia +x a la altura yc: el de un tubo
// horizontal de radio rh que entra por ahí. Las aristas del agujero se muestrean igual que su borde (sin rendijas).
function cascoHueco(R0, R1, y0, y1, yc, rh, nU = 96, nF = 40) {
  const fis = []; for (let k = 0; k <= 2 * nF; k++) fis.push(-PI / 2 + k / nF * PI);   // vuelta entera al agujero (φ)
  const A = new Set(); for (let j = 0; j < nU; j++) A.add(-PI + (j + 0.5) / nU * 2 * PI);
  for (const R of [R0, R1]) for (const f of fis) A.add(Math.asin(cl(-rh * Math.sin(f) / R, -1, 1)));
  const As = [...A].sort((a, b) => a - b); As.push(As[0] + 2 * PI);
  const pos = [], P = (R, a, y) => V(R * Math.cos(a), y, -R * Math.sin(a));
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const h = (R, a) => { const s = R * Math.sin(a); return Math.cos(a) > 0 && Math.abs(s) < rh ? Math.sqrt(rh * rh - s * s) : 0; };
  for (const [R, sg] of [[R1, 1], [R0, -1]]) for (let j = 0; j < As.length - 1; j++) {
    const a = As[j], b = As[j + 1], ha = h(R, a), hb = h(R, b);
    const q = (ya0, ya1, yb0, yb1) => { const p00 = P(R, a, ya0), p01 = P(R, a, ya1), p10 = P(R, b, yb0), p11 = P(R, b, yb1);
      if (sg > 0) { tri(p00, p10, p01); tri(p10, p11, p01); } else { tri(p00, p01, p10); tri(p10, p01, p11); } };
    if (ha === 0 && hb === 0) q(y0, y1, y0, y1); else { q(y0, yc - ha, y0, yc - hb); q(yc + ha, y1, yc + hb, y1); }
  }
  for (let j = 0; j < As.length - 1; j++) {   // aros de arriba y de abajo
    const a = As[j], b = As[j + 1];
    { const ia = P(R0, a, y1), oa = P(R1, a, y1), ib = P(R0, b, y1), ob = P(R1, b, y1); tri(ia, oa, ib); tri(oa, ob, ib); }
    { const ia = P(R0, a, y0), oa = P(R1, a, y0), ib = P(R0, b, y0), ob = P(R1, b, y0); tri(ia, ib, oa); tri(oa, ib, ob); }
  }
  for (let k = 0; k < fis.length - 1; k++) {   // la pared del agujero
    const f0 = fis[k], f1 = fis[k + 1];
    const pt = (R, f) => { const z = rh * Math.sin(f); return V(Math.sqrt(R * R - z * z), yc + rh * Math.cos(f), z); };
    const o0 = pt(R1, f0), o1 = pt(R1, f1), i0 = pt(R0, f0), i1 = pt(R0, f1);
    tri(o0, o1, i0); tri(o1, i1, i0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const r = pliegue(g, 0.6), p = r.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = Math.atan2(-p.getZ(i), p.getX(i)) * R1; uv[2 * i + 1] = p.getY(i); }
  r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return r;
}

// ------------------------------------------------------------------ texturas procedurales (una vez)
let TX = null;
function texturas() {
  if (TX) return TX; TX = {};
  // HIERRO FUNDIDO: gris oscuro con grano y un óxido pardo muy suave
  { const w = 512, n = ruido(w, w, 4, 3, 7), m = ruido(w, w, 46, 4, 11), o = ruido(w, w, 18, 3, 19);
    TX.granoN = normalMap(n, w, w, 1.2);
    TX.fundido = texDe(m, w, w, (v, i) => { const k = sm(v, 0.6, 0.97) * 0.3, s = 0.9 + 0.16 * n[i], r = sm(o[i], 0.7, 0.93) * 0.22;
      return [lerp(0.33, 0.40, k + r) * s, lerp(0.33, 0.31, k + r) * s, lerp(0.335, 0.25, k + r) * s]; }, true);
    TX.fundidoR = texDe(m, w, w, (v, i) => 0.58 + 0.16 * v + 0.1 * sm(o[i], 0.6, 0.9)); }
  // CHAPA REMACHADA de la tubería forzada (u = alrededor, v = metros; baldosa de 2,4 m): costuras circulares con doble fila de remaches
  // cada 2,4 m, dos costuras longitudinales por virola (al tresbolillo), solapes de la chapa y abolladuras suaves
  { const W = 1024, H = 512, h = new Float32Array(W * H), cir = 2 * PI * RP, Lt = 2.4;
    const bump = (cx, cy, rx, ry, a) => { for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(H - 1, Math.ceil(cy + ry)); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d2 = dx * dx + dy * dy; if (d2 < 1) h[y * W + ((x % W) + W) % W] += a * Math.sqrt(1 - d2); } };
    const n = ruido(W, H, 90, 3, 31); for (let i = 0; i < W * H; i++) h[i] = 0.25 * n[i];
    const ry = 0.022 / Lt * H, rx = 0.022 / cir * W;
    for (let y = 0; y < H; y++) { const s = y / H * Lt; if (s > 0.06) for (let x = 0; x < W; x++) h[y * W + x] += 0.35; }   // solape: la virola siguiente monta sobre esta
    for (const s of [0.035, 0.1]) for (let k = 0; k < 96; k++) bump((k + (s > 0.05 ? 0.5 : 0)) / 96 * W, s / Lt * H, rx, ry, 1.6);
    for (const u0 of [0.18, 0.68]) for (let j = 0; j < 22; j++) for (const du of [-0.012, 0.012]) bump((u0 + du + (j % 2) * 0.0) * W, (0.16 + j * 0.1) / Lt * H, rx, ry, 1.4);
    TX.remacheN = normalMap(blur(h, W, H, 1), W, H, 2.2); TX.remacheN.wrapT = THREE.RepeatWrapping; }
  // EJE de chapa remachada (u = alrededor, v = metros; baldosa de 3 m): 4 costuras longitudinales y una circular
  { const W = 512, H = 512, h = new Float32Array(W * H), cir = 2 * PI * RE, Lt = 3;
    const bump = (cx, cy, rx, ry, a) => { for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(H - 1, Math.ceil(cy + ry)); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d2 = dx * dx + dy * dy; if (d2 < 1) h[y * W + ((x % W) + W) % W] += a * Math.sqrt(1 - d2); } };
    const ry = 0.016 / Lt * H, rx = 0.016 / cir * W;
    for (let q = 0; q < 4; q++) { const u = (q + 0.5) / 4; for (let x = Math.floor((u - 0.018) * W); x < (u + 0.018) * W; x++) for (let y = 0; y < H; y++) h[y * W + x] += 0.4; for (let j = 0; j < 30; j++) bump(u * W, (j + 0.5) / 30 * H, rx, ry, 1.5); }
    for (let k = 0; k < 48; k++) bump((k + 0.5) / 48 * W, 0.06 / Lt * H, rx, ry, 1.5);
    TX.ejeN = normalMap(blur(h, W, H, 1), W, H, 2.0);
    const c = new Float32Array(W * H); for (let x = 0; x < W; x++) { const u = x / W, k = Math.min(...[0, 1, 2, 3].map(q => Math.abs(u - (q + 0.5) / 4))); for (let y = 0; y < H; y++) c[y * W + x] = k < 0.02 ? 0.85 : 1; }
    TX.ejeC = texDe(c, W, H, (v, i) => { const g = 0.36 * v; return [g * 1.02, g, g * 0.97]; }, true); }
  // CHAPAS DEL NÚCLEO (laminado del inducido y de los polos): rayas finas horizontales
  { const W = 8, H = 512, h = new Float32Array(W * H); for (let y = 0; y < H; y++) { const v = (y % 4 === 0) ? 0 : 1; for (let x = 0; x < W; x++) h[y * W + x] = v * 0.5; }
    TX.laminaN = normalMap(h, W, H, 1.2); }
  // corte: grano de piedra serrada (para la roca y los sillares cortados)
  { const w = 256, n = ruido(w, w, 6, 4, 41); TX.corteN = normalMap(n, w, w, 0.5); }
  return TX;
}

// ------------------------------------------------------------------ materiales
// CORTABLE: un MeshStandardMaterial que se recorta con PLANO y pinta sus caras de ATRÁS como cara de corte (gris mate con un grano
// fijo al plano, normal = la del plano hacia la cámara, sin sombras propias). Vale para cualquier malla cerrada, también si gira.
const NOISE_GLSL = `
float hq(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hq(i), hq(i + vec3(1,0,0)), f.x), mix(hq(i + vec3(0,1,0)), hq(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hq(i + vec3(0,0,1)), hq(i + vec3(1,0,1)), f.x), mix(hq(i + vec3(0,1,1)), hq(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
function cortable(m, cap = 0x8c8c8a, o = {}) {
  m.side = THREE.DoubleSide; m.clippingPlanes = o.muesca ? [PLANO, o.muesca === 'G' ? PLANO_G : PLANO_H] : [PLANO]; m.clipIntersection = !!o.muesca; m.clipShadows = true;
  const capC = new THREE.Color(cap), tipo = o.tipo || 0;   // tipo 1: bobina (vueltas de hilo de cobre vistas de lado)
  const cm = (o.metal ?? (m.metalness > 0.5 ? 0.45 : 0)).toFixed(2), cr = (o.rough ?? (m.metalness > 0.5 ? 0.42 : 0.86)).toFixed(2);
  m.onBeforeCompile = s => {
    s.uniforms.uCapC = { value: capC }; s.uniforms.uPlano = UPLANO; s.uniforms.uPlanoH = o.muesca === 'G' ? UPLANO_G : UPLANO_H;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vAx;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vAx = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #ifdef USE_INSTANCING
          vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP, vAx; uniform vec3 uCapC; uniform vec4 uPlano, uPlanoH; vec3 gCapN; ${NOISE_GLSL}
        vec3 capPos(){ vec3 rd = normalize(vWP - cameraPosition); float t = -(dot(uPlano.xyz, cameraPosition) + uPlano.w) / dot(uPlano.xyz, rd); gCapN = -uPlano.xyz;
          ${o.muesca ? 'float th = -(dot(uPlanoH.xyz, cameraPosition) + uPlanoH.w) / dot(uPlanoH.xyz, rd); if (th > 0.0 && (th < t || t < 0.0)) { t = th; gCapN = -uPlanoH.xyz; }' : ''}
          return cameraPosition + rd * t; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (!gl_FrontFacing) { vec3 pc = capPos(); float g = 0.55 * vn(pc * 9.0) + 0.3 * vn(pc * 31.0) + 0.15 * vn(pc * 97.0);
          vec3 cc = uCapC * (0.88 + 0.2 * g);
          ${tipo === 1 ? 'float vu = fract((gCapN.y > 0.5 ? length(pc.xz - vAx.xz) : pc.y) * 90.0 + 0.5 * vn(pc * 40.0)); cc = mix(cc * 0.55, cc, smoothstep(0.1, 0.35, vu) * smoothstep(0.95, 0.7, vu));' : ''}
          diffuseColor.rgb = cc; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nif (!gl_FrontFacing) roughnessFactor = ${tipo === 1 ? '0.45' : cr};`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nif (!gl_FrontFacing) metalnessFactor = ${tipo === 1 ? '0.6' : cm};`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (!gl_FrontFacing) normal = normalize((viewMatrix * vec4(gCapN, 0.0)).xyz);')
      .replace('#include <aomap_fragment>', 'if (gl_FrontFacing) {\n#include <aomap_fragment>\n}' + (o.cavidad ? `
        // por dentro de la caja (caras que miran al eje vertical de la pieza) apenas llega la luz del cielo
        if (gl_FrontFacing) { vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz); vec2 rad = vWP.xz - vAx.xz;
          if (dot(nW.xz, rad) < -0.2 * length(rad)) { reflectedLight.indirectDiffuse *= 0.3; reflectedLight.indirectSpecular *= 0.25; } }` : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance = vec3(0.0);')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('directLight.visible && receiveShadow', 'directLight.visible && receiveShadow && gl_FrontFacing'))
      ;
  };
  m.customProgramCacheKey = () => 'cortable' + tipo + cm + cr + (o.muesca ? 'M' + o.muesca : '') + (o.cavidad ? 'C' : '');
  return m;
}
// solo recorte (sin caras de corte): superficies abiertas, remaches, piezas que no se ven cortadas
function recortado(m, muesca = false) { m.clippingPlanes = muesca ? [PLANO, PLANO_H] : [PLANO]; m.clipIntersection = muesca; m.clipShadows = true; return m; }

const MATS = {};
function mat(nombre, f) { return MATS[nombre] || (MATS[nombre] = f()); }
// materiales de la turbina: cortables (en la escena de la central) o enteros (para otras piezas)
function matsTurbina(corte) {
  const T = texturas(), k = corte ? 'C' : 'E', fin = m => corte ? cortable(m, m.userData.cap ?? 0x5d5f61, { muesca: true, cavidad: true }) : m;
  const std = (o, cap) => { const m = new THREE.MeshStandardMaterial(o); m.userData.cap = cap; return fin(m); };
  return {
    fundido: mat('fundido' + k, () => std({ color: 0xffffff, map: T.fundido, metalness: 0.65, roughness: 1, roughnessMap: T.fundidoR, normalMap: T.granoN, normalScale: new THREE.Vector2(0.35, 0.35) }, 0x6a6b6d)),
    directriz: mat('directriz' + k, () => std({ color: 0x8a8a8a, map: T.fundido, metalness: 0.55, roughness: 1, roughnessMap: T.fundidoR, normalMap: T.granoN, normalScale: new THREE.Vector2(0.35, 0.35) }, 0x4e5052)),
    rodete: mat('rodete' + k, () => std({ color: 0xa8a49c, metalness: 0.9, roughness: 0.4, normalMap: T.granoN, normalScale: new THREE.Vector2(0.22, 0.22) }, 0xa09d96)),
    acero: mat('acero' + k, () => std({ color: 0x8e9195, metalness: 1, roughness: 0.36 }, 0x7c7e80)),
    bronce: mat('bronce' + k, () => std({ color: 0x8a6a3c, metalness: 1, roughness: 0.42 }, 0x7a6448)),
    tornillo: mat('tornillo' + k, () => { const m = new THREE.MeshStandardMaterial({ color: 0x3e4042, metalness: 1, roughness: 0.5 }); return corte ? recortado(m, true) : m; }),
    // lo que gira con el eje no se corta (norma de los planos: los ejes no se seccionan; así se ve girar)
    ejeAcero: mat('ejeAcero', () => new THREE.MeshStandardMaterial({ color: 0x9a9da1, metalness: 1, roughness: 0.34 })),
    ejeFundido: mat('ejeFundido', () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: texturas().fundido, metalness: 0.65, roughness: 1, roughnessMap: texturas().fundidoR, normalMap: texturas().granoN, normalScale: new THREE.Vector2(0.35, 0.35) })),
    ejeTornillo: mat('ejeTornillo', () => new THREE.MeshStandardMaterial({ color: 0x3e4042, metalness: 1, roughness: 0.5 })),
  };
}

// ------------------------------------------------------------------ LA TURBINA DE 1895 (diseño Fourneyron, de flujo hacia fuera)
// Origen en el plano medio del rodete, eje = +y, metros. Rodete (gira): disco de abajo con su cubo y 30 palas curvas abiertas por
// arriba (se ven desde arriba). Distribuidor (fijo): suelo con 24 palas directrices curvas, tubo central, caja cilíndrica con su tapa,
// la prensaestopas y la entrada lateral (por +x) con su brida. o.corte: materiales del corte de la central; o.entrada: con el trozo de
// tubo de entrada (true por defecto).
const TB_SENT = 1;   // sentido de giro: las directrices echan el agua hacia +ψ (ψ = atan2(z, x): horario visto desde arriba) y el rodete gira hacia allí
function geoPalas(n, r1, r2, y0, y1, e, curva, fase = 0, bisel = 0.006) {
  // línea media en planta: φ(r) = curva · ((r − r1)/(r2 − r1))^1.4; grueso e (más fino en los cantos)
  const N = 14, sh = [], L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = lerp(r1, r2, t), ph = curva * Math.pow(t, 1.4), p = V(r * Math.cos(ph), r * Math.sin(ph), 0);
    const t2 = Math.min(1, t + 0.01), r2_ = lerp(r1, r2, t2), ph2 = curva * Math.pow(t2, 1.4), q = V(r2_ * Math.cos(ph2), r2_ * Math.sin(ph2), 0);
    const d = t2 > t ? q.clone().sub(p).normalize() : V(Math.cos(ph), Math.sin(ph), 0), nn = V(-d.y, d.x, 0);
    const ee = e * (0.45 + 0.55 * Math.sin(PI * Math.min(1, 0.08 + t * 0.92)));
    L.push(new THREE.Vector2(p.x + nn.x * ee / 2, p.y + nn.y * ee / 2)); R.push(new THREE.Vector2(p.x - nn.x * ee / 2, p.y - nn.y * ee / 2));
  }
  sh.push(...L, ...R.reverse());
  const base = new THREE.ExtrudeGeometry(new THREE.Shape(sh), { depth: y1 - y0 - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.8, bevelSegments: 1, curveSegments: 1 });
  base.translate(0, 0, bisel); base.rotateX(PI / 2); base.translate(0, y1, 0);   // extruido hacia abajo: de y1 a y0 (la planta queda en x, −z)
  const gs = []; for (let k = 0; k < n; k++) { const g = base.clone(); g.rotateY(fase + k / n * 2 * PI); gs.push(g); }
  return pliegue(mergeGeometries(gs), 0.7);
}
function pernos(n, r, y, rp = 0.028, h = 0.03, fase = 0, abajo = false) {
  const gs = []; const b = new THREE.CylinderGeometry(rp, rp, h, 6); b.translate(0, abajo ? -h / 2 : h / 2, 0);
  for (let k = 0; k < n; k++) { const a = fase + k / n * 2 * PI, g = b.clone(); g.rotateY(a * 0.37); g.translate(r * Math.cos(a), y, -r * Math.sin(a)); gs.push(g); }
  return mergeGeometries(gs);
}
export function turbina1895(S, detalle = 'alto', o = {}) {
  const corte = !!o.corte, M = matsTurbina(corte), alto = detalle !== 'bajo', n = alto ? 72 : 40;
  const { r1, r2, y0, y1, rc, ec, ycA, ycB } = TU, Ri = rc - ec / 2, Ro = rc + ec / 2, Rf = Ro + 0.085;
  const G = new THREE.Group(); G.name = 'turbina1895';
  const malla = (g, m, padre = G) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; padre.add(x); return x; };
  // ---- RODETE (gira): disco de abajo con el cubo, 30 palas curvas, aro de arriba (estrecho: las palas se ven desde arriba), gorrón,
  // collar de empuje y plato de acoplamiento con sus tornillos
  const rod = new THREE.Group(); rod.name = 'rodete'; G.add(rod);
  malla(rev([[0, y0 - 0.22], [0.40, y0 - 0.22], [0.52, y0 - 0.11], [r1 - 0.05, y0 - 0.075], [r2, y0 - 0.055], [r2, y0], [0.46, y0], [0.40, y0 + 0.05], [0, y0 + 0.05]], n), M.rodete, rod);
  malla(geoPalas(TU.n, r1, r2, y0, y1, 0.034, -0.62 * TB_SENT), M.rodete, rod);
  malla(rev([[r2 - 0.075, y1], [r2, y1], [r2, y1 + 0.045], [r2 - 0.075, y1 + 0.045]], n), M.rodete, rod);
  const yJ = ycB + 0.88;
  malla(rev([[0, y0 + 0.055], [ZT.gor, y0 + 0.055], [ZT.gor, yJ], [0, yJ]], 40), M.ejeAcero, rod);
  malla(rev([[ZT.gor + 0.002, ycB + 0.66], [0.38, ycB + 0.68], [0.38, ycB + 0.78], [ZT.gor + 0.002, ycB + 0.80]], 40), M.ejeAcero, rod);
  malla(rev([[0, yJ + 0.005], [0.60, yJ + 0.005], [0.62, yJ + 0.025], [0.62, yJ + 0.12], [0, yJ + 0.12]], 48), M.ejeFundido, rod);
  malla(pernos(12, 0.52, yJ + 0.12, 0.03, 0.035), M.ejeTornillo, rod);
  // ---- DISTRIBUIDOR (fijo): suelo, 24 palas directrices curvas al revés que las del rodete, tubo central por el que pasa el gorrón
  malla(rev([[0.235, -0.215], [1.08, -0.215], [1.08, -0.165], [0.235, -0.165]], n), M.fundido);
  malla(geoPalas(TU.ngv, TU.gv0, TU.gv1, -0.16, 0.16, 0.03, 0.85 * TB_SENT, 0.13), M.directriz);
  malla(rev([[0.235, -0.16], [0.29, -0.16], [0.29, ycB + 0.295], [0.235, ycB + 0.295]], 40), M.fundido);
  // ---- CAJA: virola con el agujero de la entrada (+x), bridas, nervios, tapa abombada con la prensaestopas
  malla(cascoHueco(Ri, Ro, ycA + 0.075, ycB - 0.075, YI - YT, RI - 0.035, alto ? 120 : 64, alto ? 40 : 20), M.fundido);
  malla(rev([[Ri, ycA], [Rf, ycA], [Rf, ycA + 0.07], [Ri, ycA + 0.07]], n), M.fundido);
  malla(rev([[Ri, ycB - 0.07], [Rf, ycB - 0.07], [Rf, ycB - 0.002], [Ri, ycB - 0.002]], n), M.fundido);
  { const nerv = []; for (let k = 0; k < 8; k++) { const a = (k + 0.5) * PI / 4; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.95) continue;
      const g = caja(0.075, ycB - ycA - 0.16, 0.045, 0.008); g.translate(Ro + 0.0385, (ycA + ycB) / 2, 0); g.rotateY(a); nerv.push(g); }
    malla(mergeGeometries(nerv), M.fundido); }
  { const d = [[Ri, ycB], [Rf, ycB], [Rf, ycB + 0.07]];
    for (let k = 1; k <= 12; k++) { const t = k / 12 * PI / 2; d.push([0.40 + (Rf - 0.40) * Math.cos(t), ycB + 0.07 + 0.36 * Math.sin(t)]); }
    d.push([0.40, ycB + 0.62], [0.24, ycB + 0.62], [0.24, ycB + 0.30]);
    for (let k = 12; k >= 1; k--) { const t = k / 12 * PI / 2; d.push([0.29 + (Ri - 0.29) * Math.cos(t), ycB + 0.30 * Math.sin(t)]); }
    malla(rev(d, n, 0.5), M.fundido);
    // nervios radiales sobre la tapa (siguen la curva de la tapa)
    const nv = []; for (let k = 0; k < 8; k++) {
      const sup = [], inf = []; for (let i = 0; i <= 10; i++) { const t = 0.08 + i / 10 * 1.35, r = 0.40 + (Rf - 0.40) * Math.cos(t), y = ycB + 0.07 + 0.36 * Math.sin(t); inf.push(new THREE.Vector2(r, y)); sup.push(new THREE.Vector2(r, y + 0.05 * (0.5 + 0.5 * Math.sin(t)))); }
      const sh = new THREE.Shape([...inf, ...sup.reverse()]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -0.025); g.rotateY(k * PI / 4 + PI / 8); nv.push(g); }
    malla(pliegue(mergeGeometries(nv), 0.5), M.fundido); }
  malla(mergeGeometries([pernos(32, Ro + 0.045, ycA + 0.07, 0.022, 0.03, PI / 32), pernos(40, Ro + 0.045, ycB + 0.07, 0.022, 0.03, PI / 40), pernos(8, 0.32, ycB + 0.62, 0.022, 0.03)]), M.tornillo);
  // ---- TUBO DE ENTRADA (por +x) con su brida
  if (o.entrada !== false) {
    const xe = Ro - 0.004, x1 = Ro + 0.62, Rh = RI - 0.035, yi = YI - YT;
    malla(tuboCamino([V(x1, yi, 0), V(xe, yi, 0)], () => RI, () => Rh, alto ? 48 : 28, p => xe - Math.sqrt(Math.max(0, xe * xe - p.z * p.z))), M.fundido);
    const fl = rev([[Rh, 0], [RI + 0.16, 0], [RI + 0.16, 0.075], [Rh, 0.075]], 48); fl.rotateZ(-PI / 2); fl.translate(x1 - 0.075, yi, 0); malla(fl, M.fundido);
    const pb = pernos(16, RI + 0.09, 0, 0.026, 0.035); pb.rotateZ(-PI / 2); pb.translate(x1, yi, 0); malla(pb, M.tornillo);
    G.userData.brida = V(x1, yi, 0);
  }
  G.userData.rodete = rod;
  G.userData.girar = a => { rod.rotation.y = -a * TB_SENT; };
  return G;
}


// ------------------------------------------------------------------ LA ESCENA: texturas y materiales
// ruido de valor suave que se repite sin costuras, con celdas de ex × ey píxeles (octavas: celdas a la mitad, amplitud a la mitad); 0–1
function ruidoAniso(w, H, ex, ey, oct, sem) {
  const o = new Float32Array(w * H);
  for (let k = 0; k < oct; k++) {
    const gw = Math.max(2, Math.round(w / ex * (1 << k))), gh = Math.max(2, Math.round(H / ey * (1 << k))), a = 1 / (1 << k), G = new Float32Array(gw * gh);
    for (let i = 0; i < G.length; i++) G[i] = rnd(i * 1.37 + k * 101 + sem * 977);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const fx = x / w * gw, fy = y / H * gh, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const g = (i, j) => G[((iy + j) % gh) * gw + (ix + i) % gw];
      o[y * w + x] += a * lerp(lerp(g(0, 0), g(1, 0), sx), lerp(g(0, 1), g(1, 1), sx), sy);
    }
  }
  let mn = 1e9, mx = -1e9; for (const v of o) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - mn) / (mx - mn);
  return o;
}
function texturasEscena() {
  const T = texturas(); if (T.aguaN) return T;
  // superficie del río y del canal (olas pequeñas que se repiten sin costura)
  { const w = 512, a = ruido(w, w, 22, 4, 51), b = ruido(w, w, 7, 3, 57), h = new Float32Array(w * w); for (let i = 0; i < w * w; i++) h[i] = 0.65 * a[i] + 0.35 * b[i];
    T.aguaN = normalMap(h, w, w, 4.0); }
  // espuma: chorretones (celdas largas a lo largo de v, la caída) para la falda y manchas grandes y suaves para la poza
  { const a = ruidoAniso(256, 256, 7, 70, 4, 61); T.espuma = texDe(a.map(v => sm(v, 0.5, 0.8)), 256, 256, v => v);
    const b = ruidoAniso(256, 256, 44, 44, 4, 67); T.espumaP = texDe(b.map(v => sm(v, 0.55, 0.85)), 256, 256, v => v); }
  // chapa de la tubería: gris pardo con chorretones de óxido a lo largo
  { const w = 256, H = 512, a = ruido(w, H, 30, 4, 71), b = ruido(w, H, 6, 3, 73), c = new Float32Array(w * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const i = y * w + x; c[i] = 0.6 * a[i] + 0.4 * b[(Math.floor(y / 8) * w + x) % (w * H)]; }
    T.chapa = texDe(c, w, H, v => { const k = sm(v, 0.55, 0.9) * 0.45; return [lerp(0.34, 0.36, k), lerp(0.33, 0.27, k), lerp(0.32, 0.21, k)]; }, true); }
  return T;
}
let MAT = null;
const UA = { uT: { value: 0 }, uLuz: { value: 1 } };   // tiempo y luz del agua en corte
function materialesEscena(S) {
  if (MAT) return MAT;
  const R = S.R, T = texturasEscena(), V2 = (a, b = a) => new THREE.Vector2(a, b); MAT = {};
  MAT.sillar = cortable(R.pbr('sillar', { color: 0xe9e3d8 }), 0xa29c92);
  MAT.zocalo = cortable(R.pbr('sillar', { color: 0xc9c2b6 }), 0x98928a);
  MAT.pizarra = cortable(R.pbr('pizarra', { color: 0xa4aab2 }), 0x6c6e72);
  MAT.techo = cortable(R.pbr('madera', { color: 0x8a7258 }), 0x7a6a58);
  MAT.muroCanal = cortable(R.pbr('sillar', { color: 0xb3ada3 }), 0x928c83);
  MAT.roca = recortado(R.pbr('cantera', { color: 0xc4bdb2, normal: 1.2 }));
  // hierba vista desde lo alto (verde apagado), con manchas grandes más claras y más oscuras para que no se vea repetida
  MAT.hierba = recortado(R.pbr('pradera', { color: 0x9db584, normal: 0.6 }));
  MAT.hierba.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float m1 = vn(vec3(vWP.xz * 0.018, 1.0)) * 0.6 + vn(vec3(vWP.xz * 0.06, 4.0)) * 0.4, m2 = vn(vec3(vWP.xz * 0.009, 7.0));
        diffuseColor.rgb *= mix(vec3(0.78, 0.84, 0.72), vec3(1.08, 1.06, 0.92), m1) * mix(vec3(1.0), vec3(1.1, 0.98, 0.8), smoothstep(0.55, 0.8, m2) * 0.6);`);
  };
  MAT.hierba.customProgramCacheKey = () => 'hierbaK';
  MAT.grava = recortado(R.pbr('tierra', { color: 0xc2b8a8 }));
  MAT.orilla = recortado(R.pbr('roca', { color: 0x9a948a }));
  MAT.baldosa = cortable(R.pbr('baldosa', { color: 0xd8d2c8 }), 0x9a958c);
  MAT.hormigon = cortable(R.pbr('hormigon', { color: 0xbab4aa }), 0x9a958c);
  MAT.madera = cortable(R.pbr('madera', { color: 0x6a5440 }), 0x6a5a48);
  T.chapa.repeat.set(2, 1 / 6); T.remacheN.repeat.set(1, 1 / 2.4);
  MAT.chapa = cortable(new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.chapa, metalness: 0.55, roughness: 0.62, normalMap: T.remacheN, normalScale: V2(0.9) }), 0x6e6f71);
  MAT.acero = cortable(new THREE.MeshStandardMaterial({ color: 0x4a4c4f, metalness: 0.7, roughness: 0.5, normalMap: T.granoN, normalScale: V2(0.2) }), 0x77797b);
  const G_ = { muesca: 'G' };
  MAT.pintura = cortable(new THREE.MeshStandardMaterial({ color: 0x3a4038, metalness: 0.3, roughness: 0.48, normalMap: T.granoN, normalScale: V2(0.15) }), 0x6e706c, G_);
  MAT.marco = recortado(new THREE.MeshStandardMaterial({ color: 0x2b2d2f, metalness: 0.5, roughness: 0.5 }));
  MAT.tornillo = recortado(new THREE.MeshStandardMaterial({ color: 0x3e4042, metalness: 1, roughness: 0.5 }));
  // el eje y lo que gira con él: SIN cortar (los ejes no se seccionan: así se ve que giran)
  T.ejeN.repeat.set(1, 1 / 3); T.ejeC.repeat.set(1, 1 / 3);
  MAT.eje = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.ejeC, normalMap: T.ejeN, metalness: 0.85, roughness: 0.42 });
  MAT.ejeAcero = new THREE.MeshStandardMaterial({ color: 0x9a9da1, metalness: 1, roughness: 0.32 });
  MAT.ejeTornillo = new THREE.MeshStandardMaterial({ color: 0x3e4042, metalness: 1, roughness: 0.5 });
  // generador: hierro de los polos y la culata, chapas del núcleo, cobre, aislante de tela barnizada
  T.laminaN.repeat.set(1, 1 / 0.64);
  MAT.hierroOsc = cortable(new THREE.MeshStandardMaterial({ color: 0x3c3e41, metalness: 0.8, roughness: 0.46, normalMap: T.granoN, normalScale: V2(0.25) }), 0x6f7174, G_);
  MAT.nucleo = cortable(new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 0.85, roughness: 0.4, normalMap: T.laminaN, normalScale: V2(0.6) }), 0x707276, G_);
  MAT.cobre = cortable(new THREE.MeshStandardMaterial({ color: 0xc27a4e, metalness: 1, roughness: 0.33 }), 0xb7764a, { tipo: 1, ...G_ });
  MAT.barras = cortable(new THREE.MeshStandardMaterial({ color: 0xc8805a, metalness: 1, roughness: 0.3 }), 0xb7764a, G_);
  MAT.aislante = cortable(new THREE.MeshStandardMaterial({ color: 0x4e3320, metalness: 0, roughness: 0.42 }), 0x5a4030, G_);
  // vidrio: por fuera oscuro con reflejos; por dentro (cara de atrás) la luz del día
  MAT.vidrio = recortado(new THREE.MeshStandardMaterial({ color: 0x1c2428, metalness: 0.1, roughness: 0.05, side: THREE.DoubleSide }));
  MAT.vidrio.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = vec3(0.74, 0.79, 0.84);'); };
  MAT.vidrio.customProgramCacheKey = () => 'vidrioK';
  // agua de superficie (río, canal, poza): reflejos del cielo y olas que corren
  const agua = (c, rep, ns) => { const n = T.aguaN.clone(); n.needsUpdate = true; n.repeat.set(rep, rep); return recortado(new THREE.MeshStandardMaterial({ color: c, roughness: 0.07, metalness: 0, normalMap: n, normalScale: V2(ns) })); };
  MAT.rio = agua(0x07191a, 1 / 9, 0.55); MAT.canal = agua(0x061614, 1 / 5, 0.45); MAT.poza = agua(0x0a1c1a, 1 / 4, 0.5); MAT.poza.envMapIntensity = 0.4;
  // espuma (capa blanca con transparencia que corre con el agua)
  const esp = (rep, t = T.espuma) => { const a = t.clone(); a.needsUpdate = true; a.repeat.set(...rep);
    return recortado(new THREE.MeshStandardMaterial({ color: 0xe8ecea, roughness: 0.75, alphaMap: a, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide })); };
  MAT.espumaPoza = esp([1 / 8, 1 / 8], T.espumaP); MAT.falda = recortado(esp([3, 1]), true); MAT.espumaCanal = esp([1 / 4, 1 / 4]);
  MAT.falda.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>\nif (vWP.z > 0.0) diffuseColor.a *= smoothstep(${(YT - 1.6).toFixed(2)}, ${(YT - 0.6).toFixed(2)}, vWP.y);`);
  };
  MAT.falda.customProgramCacheKey = () => 'faldaK';
  MAT.gota = recortado(new THREE.MeshStandardMaterial({ color: 0xdfe6e6, roughness: 0.6 }));
  // roca cortada (la cara del corte del terreno): gris mate como las demás caras de corte, con el grano de la piedra, estratos de caliza
  // y la capa de tierra de arriba
  MAT.rocaCorte = R.pbr('cantera', { color: 0xffffff, normal: 0.25 });
  MAT.rocaCorte.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 p = vWP; float l = clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.073, 0.45, 1.7);
        float banda = 0.55 * vn(vec3(p.y * 0.45 + 0.02 * p.x, 1.0, 2.0)) + 0.3 * vn(vec3(p.y * 1.9 + 0.015 * p.x, 5.0, 1.0)) + 0.15 * vn(vec3(p.y * 6.0, 3.0, 9.0));
        vec3 roca = mix(vec3(0.17, 0.165, 0.155), vec3(0.32, 0.31, 0.29), banda) * mix(1.0, l, 0.5);
        float tierra = smoothstep(-1.7, -1.0, p.y + 0.35 * vn(p * 0.7));
        vec3 suelo = vec3(0.13, 0.10, 0.075) * (0.8 + 0.4 * vn(p * 2.5)) * mix(1.0, l, 0.5);
        diffuseColor.rgb = mix(roca, suelo, tierra) * mix(1.0, 0.3, smoothstep(-6.0, -40.0, p.y));   // más oscura cuanto más honda`);
  };
  MAT.rocaCorte.customProgramCacheKey = () => 'rocaCorteK3';
  MAT.tunel = recortado(new THREE.MeshStandardMaterial({ color: 0x0d0e0f, roughness: 1 }));
  return MAT;
}

// AGUA EN CORTE (como el líquido del módulo del ABS): una lámina justo detrás del plano del corte pintada en dos pasadas: un filtro que
// multiplica lo de detrás (la luz que deja pasar el agua según lo gruesa que es) y la luz que devuelve el agua (verde azulada) con la
// espuma blanca. Modos: TUBO (a lo largo de una tubería: aS = metros, aW = −1…1 de pared a pared, aR = radio), CAJA (dentro de la caja de
// la turbina), PLANA (canal, poza). El frente del agua avanza con uFrente.
function matsAguaCorte(modo, o = {}) {
  const U = { uT: UA.uT, uLuz: UA.uLuz, uFrente: { value: 1e5 }, uVel: { value: o.vel ?? 9 }, uSigma: { value: new THREE.Vector3(...(o.sigma || [1.45, 0.42, 0.5])) },
    uAire: { value: o.aire ?? 0.5 }, uEsp: { value: 0 }, uC: { value: new THREE.Vector3() }, uSup: { value: 0 }, uAng: { value: 0 } };
  const vs = `attribute float aS; attribute float aW; attribute float aR; varying float vS, vW, vR; varying vec3 vP;
    void main(){ vS = aS; vW = aW; vR = aR; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const fs = `uniform float uT, uLuz, uFrente, uVel, uAire, uEsp, uSup, uAng; uniform vec3 uSigma, uC; varying float vS, vW, vR; varying vec3 vP;
    ${NOISE_GLSL}
    void main(){
      float s = vS, w = clamp(vW, -1.0, 1.0), prof, q, qw, fr;
      #if defined(CAJA)
        vec2 l = vP.xy - uC.xy; float ax = abs(l.x);
        float rr = l.y > 0.16 ? ${(TU.rc - TU.ec / 2).toFixed(4)} : ${TU.r2.toFixed(3)};
        prof = sqrt(max(0.0, rr * rr - ax * ax)); w = l.x / rr;
        s = length(l - vec2(${(TU.rc).toFixed(3)}, ${(YI - YT).toFixed(3)}));
        q = l.y > 0.2 ? (s * 0.7 - uT * 3.5) : (ax * 2.0 - uT * 9.0); qw = l.y > 0.2 ? l.x * 2.0 : l.y * 6.0;
        fr = uFrente - 0.5 * vn(vec3(atan(l.y - ${(YI - YT).toFixed(3)}, l.x - ${TU.rc.toFixed(3)}) * 2.0, uT * 4.0, 3.0));
      #elif defined(PLANTA)
        // en planta (muesca): radial hasta las directrices, luego a lo largo de las directrices (fijas) y de las palas del rodete (giran)
        vec2 l = vec2(vP.x - uC.x, vP.z - uC.z); float r = length(l), psi = atan(l.y, l.x);
        float tv = clamp((r - ${TU.gv0.toFixed(3)}) / ${(TU.gv1 - TU.gv0).toFixed(3)}, 0.0, 1.0), tb = clamp((r - ${TU.r1.toFixed(3)}) / ${(TU.r2 - TU.r1).toFixed(3)}, 0.0, 1.0);
        float c = r < 1.08 ? psi - 0.85 * pow(tv, 1.4) : psi - uAng + 0.62 * pow(tb, 1.4);
        s = r; w = 0.0; prof = vR; q = r * 3.2 - uT * uVel; qw = c * 7.64; fr = uFrente;
      #else
        prof = vR * sqrt(max(0.03, 1.0 - w * w)); q = s - uT * uVel; qw = w * 2.6;
        fr = uFrente - 0.6 * w * w - 0.7 * vn(vec3(w * 2.5, uT * 6.0, 2.0));
      #endif
      if (s > fr) discard;
      float n1 = vn(vec3(q * 0.42, qw, 1.7)), n2 = vn(vec3(q * 1.5, qw * 2.7, 4.1)), n3 = vn(vec3(q * 3.8, qw * 6.0, 7.3));
      #if defined(CAJA)
        float ef = smoothstep(1.2, 0.0, fr - s);
      #elif defined(PLANTA)
        float ef = smoothstep(0.35, 0.0, fr - s);
      #else
        float ef = smoothstep(3.0, 0.0, fr - s);
      #endif
      float burb = smoothstep(0.64, 0.9, 0.6 * n3 + 0.4 * n2) * uAire;
      float pared = smoothstep(0.82, 1.0, abs(w)) * uAire * 0.6;
      float esp = clamp(ef * (0.45 + 0.7 * n2) + burb + pared + uEsp * smoothstep(0.35, 0.75, n2 * 0.7 + n3 * 0.3), 0.0, 1.0);
      #if defined(PLANA)
        esp = clamp(esp + uSup * smoothstep(0.45, 0.0, uC.y - vP.y) * (0.3 + 0.7 * n2), 0.0, 1.0);
      #elif defined(PLANTA)
        esp = clamp(esp + 0.55 * smoothstep(0.5, 0.82, n2 * 0.75 + n3 * 0.25), 0.0, 1.0);
      #endif
      vec3 tr = exp(-uSigma * prof * (0.75 + 0.5 * n1));
      #ifdef TINTE
        gl_FragColor = vec4(mix(tr, vec3(0.05), esp * 0.92), 1.0);
        #include <colorspace_fragment>
      #else
        vec3 disp = (1.0 - tr) * DISP * (0.7 + 0.6 * n1);
        vec3 add = (disp + vec3(0.82, 0.86, 0.86) * esp * (0.75 + 0.25 * n2)) * uLuz;
        // la suma se hace en el espacio de la salida: en el lienzo (sRGB) se suma lo que «add» aclararía un fondo oscuro típico (0,02);
        // en el RT lineal del desenfoque de movimiento, «add» tal cual
        gl_FragColor = vec4(linearToOutputTexel(vec4(add + 0.02, 1.0)).rgb - linearToOutputTexel(vec4(vec3(0.02), 1.0)).rgb, 1.0);
      #endif
    }`;
  const d = { [modo]: 1, DISP: `vec3(${(o.disp || [0.085, 0.19, 0.18]).map(v => v.toFixed(3)).join(', ')})` };
  const tinte = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, defines: { ...d, TINTE: 1 }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation });
  const luz = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, defines: d, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  return { tinte, luz, U };
}
// lámina de agua a lo largo de un camino (en un plano z = cte): aS = metros, aW = ±1, aR = radio interior
function cintaAgua(pts, Rf, z) {
  const n = pts.length, pos = [], aS = [], aW = [], aR = [], idx = []; let L = 0;
  for (let i = 0; i < n; i++) {
    if (i) L += pts[i].distanceTo(pts[i - 1]);
    const t = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), nn = V(-t.y, t.x, 0), r = Rf(L);
    for (const w of [-1, 1]) { const p = pts[i].clone().addScaledVector(nn, w * r); pos.push(p.x, p.y, z); aS.push(L); aW.push(w); aR.push(r); }
    if (i) { const a = 2 * (i - 1); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setAttribute('aW', new THREE.Float32BufferAttribute(aW, 1)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
  g.setIndex(idx); return g;
}
function laminaRect(x0, y0, x1, y1, z, prof) {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  const n = g.attributes.position.count; g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aW', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aR', new THREE.Float32BufferAttribute(new Float32Array(n).fill(prof), 1));
  return g;
}
function dosPasadas(P, g, M, orden = 2) {
  const a = new THREE.Mesh(g, M.tinte), b = new THREE.Mesh(g, M.luz); a.renderOrder = orden; b.renderOrder = orden + 1;
  a.frustumCulled = b.frustumCulled = false; P.add(a, b); return [a, b];
}

// ------------------------------------------------------------------ geometría de la escena
const V2 = (x, y) => new THREE.Vector2(x, y);
// hueco de arco de medio punto (ventana o puerta): lados de y0 a ys y medio círculo de radio «half» encima
function arco(cx, half, y0, ys, n = 16) {
  const p = [V2(cx - half, y0), V2(cx + half, y0)];
  for (let i = 0; i <= n; i++) { const a = i / n * PI; p.push(V2(cx + half * Math.cos(a), ys + half * Math.sin(a))); }
  return p;
}
const circ = (cx, cy, r, n = 28) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; p.push(V2(cx + r * Math.cos(a), cy + r * Math.sin(a))); } return p; };
const rect = (x0, y0, x1, y1) => [V2(x0, y0), V2(x1, y0), V2(x1, y1), V2(x0, y1)];
function extrusion(contorno, huecos, prof) {
  const sh = new THREE.Shape(contorno); for (const h of huecos) sh.holes.push(new THREE.Path(h));
  return new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: false, curveSegments: 1 });
}
const fin = (g, m = 4.6) => uvMetros(pliegue(g, 0.5), m);   // sillares grandes (la baldosa de la textura: 4,6 m)
// reparte los triángulos de una geometría (sin índices, con normales) en dos grupos de material según su normal
function grupos(g, f) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, nt = P.count / 3, A = [], B = [];
  for (let t = 0; t < nt; t++) { const nx = N.getX(3 * t) + N.getX(3 * t + 1) + N.getX(3 * t + 2), ny = N.getY(3 * t) + N.getY(3 * t + 1) + N.getY(3 * t + 2), nz = N.getZ(3 * t) + N.getZ(3 * t + 1) + N.getZ(3 * t + 2);
    (f(V(nx, ny, nz).normalize()) ? A : B).push(t); }
  const r = new THREE.BufferGeometry(), orden = [...A, ...B];
  for (const [nom, at] of [['position', P], ['normal', N], ['uv', U]]) { if (!at) continue; const k = at.itemSize, a = new Float32Array(orden.length * 3 * k);
    orden.forEach((t, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < k; c++) a[(3 * j + v) * k + c] = at.array[(3 * t + v) * k + c]; }); r.setAttribute(nom, new THREE.BufferAttribute(a, k)); }
  r.addGroup(0, A.length * 3, 0); r.addGroup(A.length * 3, B.length * 3, 1); return r;
}
function malla(P, g, m, o = {}) { const x = new THREE.Mesh(g, m); x.castShadow = o.sombra ?? true; x.receiveShadow = o.recibe ?? true; P.add(x); return x; }

// EL EDIFICIO de 1895: sillares claros, ventanales de arco en los muros largos, hastiales con puerta grande, óculo, zócalo, cornisa,
// tejado de pizarra a dos aguas, cerchas de hierro y el suelo de la sala (baldosa) con los pasos de los ejes
const VENT = [-18.75, -11.25, -3.75, 3.75, 11.25, 18.75];
function edificio(P, M) {
  const sill = [], zoc = [], vid = [], mar = [], mad = [];
  // muros largos (x = ±9…±8)
  for (const [x0, sg] of [[-8, -1], [9, 1]]) {
    const g = extrusion(rect(ED.z0, 0, ED.z1, ED.alero), VENT.map(z => arco(z, 1.7, 2.2, 8.5)), 1); g.rotateY(-PI / 2); g.translate(x0, 0, 0); sill.push(fin(g));
  }
  // hastiales (z = ±22,5…±21,5): delante, la puerta grande; detrás, un ventanal
  const tri = ED.alero + 9 * ED.pend;
  for (const del of [true, false]) {
    const c = [V2(-8, 0)];
    if (del) { c.push(V2(-2.2, 0)); for (let i = 0; i <= 16; i++) { const a = PI - i / 16 * PI; c.push(V2(2.2 * Math.cos(a), 9.0 + 2.2 * Math.sin(a))); } c.push(V2(2.2, 0)); }
    c.push(V2(8, 0), V2(8, ED.alero), V2(9, ED.alero), V2(0, tri), V2(-9, ED.alero), V2(-8, ED.alero));
    const h = [arco(-5.2, 0.9, 2.2, 8.0), arco(5.2, 0.9, 2.2, 8.0), circ(0, 14.6, 1.0, 32)]; if (!del) h.push(arco(0, 2.2, 2.2, 9.0));
    const g = extrusion(c, h, 1); g.translate(0, 0, del ? ED.z1 - 1 : ED.z0); sill.push(fin(g));
  }
  // durmientes (cuña entre lo alto de los muros largos y el tejado)
  for (const sg of [-1, 1]) { const g = extrusion([V2(sg * 9, ED.alero), V2(sg * 8, ED.alero), V2(sg * 8, ED.alero + ED.pend)], [], 43); g.translate(0, 0, -21.5); sill.push(fin(g)); }
  // zócalo y cornisa
  for (const sg of [-1, 1]) {
    const g = caja(0.22, 1.3, 45.44, 0.03); g.translate(sg * 9.11, 0.65, 0); zoc.push(fin(g));
    const pr = [[0, 12.2], [0.1, 12.2], [0.1, 12.32], [0.2, 12.42], [0.32, 12.52], [0.42, 12.6], [0.42, 12.68], [0, 12.68]].map(([d, y]) => V2(sg * (9 + d), y));
    const k = extrusion(pr, [], 45.8); k.translate(0, 0, -22.9); zoc.push(fin(k));
  }
  for (const [xa, xb] of [[-9, -2.2], [2.2, 9]]) { const g = caja(xb - xa, 1.3, 0.22, 0.03); g.translate((xa + xb) / 2, 0.65, ED.z1 + 0.11); zoc.push(fin(g)); }
  { const g = caja(18, 1.3, 0.22, 0.03); g.translate(0, 0.65, ED.z0 - 0.11); zoc.push(fin(g)); }
  malla(P, mergeGeometries(sill), M.sillar); malla(P, mergeGeometries(zoc), M.zocalo);
  // tejado (losa de 32 cm con pizarra encima y tablazón debajo)
  const cos30 = Math.cos(PI / 6), sin30 = 0.5, t = 0.32;
  for (const sg of [-1, 1]) {
    const pts = [V2(0, tri), V2(sg * 9.6, ED.alero - 0.6 * ED.pend), V2(sg * (9.6 + t * sin30), ED.alero - 0.6 * ED.pend + t * cos30), V2(0, tri + t / cos30)];
    const g = extrusion(pts, [], 46.2); g.translate(0, 0, -23.1); const r = pliegue(g, 0.5), p = r.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[2 * i] = p.getZ(i) / 3; uv[2 * i + 1] = (Math.abs(p.getX(i)) * cos30 - (p.getY(i) - tri) * sin30) / 3; }
    r.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    malla(P, grupos(r, n => n.y > 0.5), [M.pizarra, M.techo]);
  }
  // ventanas: vidrio metido 35 cm y carpintería de hierro
  const ventana = (cx, half, y0, ys, colocar) => {
    const v = new THREE.ShapeGeometry(new THREE.Shape(arco(cx, half, y0, ys)), 1); colocar(v); vid.push(v);
    const b = [], bar = (w, h, x, y, a = 0) => { const g = new THREE.BoxGeometry(w, h, 0.09); g.rotateZ(a); g.translate(x, y, 0.0); b.push(g); };
    for (const k of [-1, 1]) bar(0.07, ys - y0, cx + k * half / 3, (y0 + ys) / 2);
    for (let y = y0 + 1.15; y < ys - 0.2; y += 1.15) bar(2 * half, 0.07, cx, y);
    bar(2 * half, 0.07, cx, ys);
    for (const a of [PI / 4, PI / 2, 3 * PI / 4]) bar(0.07, half, cx + Math.cos(a) * half / 2, ys + Math.sin(a) * half / 2, a - PI / 2);
    { const fr = []; for (let i = 0; i < 16; i++) { const a0 = i / 16 * PI, a1 = (i + 1) / 16 * PI; const g = new THREE.BoxGeometry(0.1, half * (a1 - a0) + 0.02, 0.1); g.rotateZ((a0 + a1) / 2); g.translate(cx + Math.cos((a0 + a1) / 2) * (half - 0.05), ys + Math.sin((a0 + a1) / 2) * (half - 0.05), 0); b.push(g); } }
    for (const k of [-1, 1]) bar(0.1, ys - y0, cx + k * (half - 0.05), (y0 + ys) / 2);
    bar(2 * half, 0.1, cx, y0 + 0.05);
    const gb = mergeGeometries(b.map(g => g.toNonIndexed())); colocar(gb); mar.push(gb);
  };
  for (const z of VENT) {
    ventana(z, 1.7, 2.2, 8.5, g => { g.rotateY(-PI / 2); g.translate(-9 + 0.35, 0, 0); });
    ventana(-z, 1.7, 2.2, 8.5, g => { g.rotateY(PI / 2); g.translate(9 - 0.35, 0, 0); });
  }
  for (const [zf, rot] of [[ED.z1 - 0.35, 0], [ED.z0 + 0.35, PI]]) {
    for (const x of [-5.2, 5.2]) ventana(x, 0.9, 2.2, 8.0, g => { g.rotateY(rot); g.translate(0, 0, zf); });
    ventana(0, 2.2, rot ? 2.2 : 5.7, 9.0, g => { g.rotateY(rot); g.translate(0, 0, zf); });
    { const o = new THREE.ShapeGeometry(new THREE.Shape(circ(0, 14.6, 1.0, 32)), 1); o.rotateY(rot); o.translate(0, 0, zf); vid.push(o);
      const b = []; for (const a of [0, PI / 2]) { const g = new THREE.BoxGeometry(2.0, 0.07, 0.09); g.rotateZ(a); g.translate(0, 14.6, 0); b.push(g.toNonIndexed()); }
      const gb = mergeGeometries(b); gb.rotateY(rot); gb.translate(0, 0, zf); mar.push(gb); }
  }
  { const g = caja(4.4, 5.6, 0.16, 0.02); g.translate(0, 2.8, ED.z1 - 0.38); mad.push(fin(g, 1.5)); const d = caja(4.6, 0.18, 0.2, 0.02); d.translate(0, 5.68, ED.z1 - 0.38); mar.push(d.toNonIndexed()); }
  malla(P, mergeGeometries(vid.map(g => g.toNonIndexed())), M.vidrio, { sombra: false });
  malla(P, mergeGeometries(mar.map(g => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; })), M.marco);
  malla(P, mergeGeometries(mad), M.madera);
  // suelo de la sala: losa de 50 cm (baldosa arriba) con los pasos de los ejes
  { const g = extrusion(rect(-8, -21.5, 8, 21.5), UNI.map(z => circ(XT, -z, 0.55, 32)), PISO); g.rotateX(-PI / 2);
    const r = uvMetros(pliegue(g, 0.5), 2); malla(P, grupos(r, n => Math.abs(n.y) > 0.5), [M.baldosa, M.hormigon]); }
  // cerchas de hierro (sobre los machones entre ventanas)
  { const b = [], miembro = (a, c, w = 0.2) => { const d = c.clone().sub(a), L = d.length(), g = new THREE.BoxGeometry(L, w, 0.2); g.rotateZ(Math.atan2(d.y, d.x)); const m = a.clone().add(c).multiplyScalar(0.5); g.translate(m.x, m.y, 0); return g; };
    const yb = ED.alero - 0.35, yt = x => ED.alero + (9 - Math.abs(x)) * ED.pend - 0.32;
    for (const z of [-15, -7.5, 0, 7.5, 15]) {
      const gs = [miembro(V2(-8, yb), V2(8, yb), 0.24), miembro(V2(-8, yt(-8)), V2(0, yt(0)), 0.26), miembro(V2(0, yt(0)), V2(8, yt(8)), 0.26)];
      for (const x of [-5.33, -2.67, 0, 2.67, 5.33]) gs.push(miembro(V2(x, yb), V2(x, yt(x)), 0.12));
      for (const [xa, xb] of [[-8, -5.33], [-5.33, -2.67], [-2.67, 0], [8, 5.33], [5.33, 2.67], [2.67, 0]]) gs.push(miembro(V2(xa, yb), V2(xb, yt(xb)), 0.1));
      const g = mergeGeometries(gs.map(x => x.toNonIndexed())); g.translate(0, 0, z); b.push(g);
    }
    malla(P, pliegue(mergeGeometries(b), 0.5), M.acero); }
}

// TERRENO, RÍO Y ORILLA DE ENFRENTE
function exterior(P, M) {
  const plano = (pts, y, m, uvm, o = {}) => {   // polígono horizontal (x, z) a la altura y, mirando arriba
    const sh = new THREE.Shape(pts.map(([x, z]) => V2(x, -z))); for (const h of (o.huecos || [])) sh.holes.push(new THREE.Path(h.map(([x, z]) => V2(x, -z))));
    const g = new THREE.ShapeGeometry(sh, 1); g.rotateX(-PI / 2); g.translate(0, y, 0);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / uvm, p.getZ(i) / uvm);
    return malla(P, g, m, { sombra: false, ...o });
  };
  const L = 3000;
  plano([[-L, -80], [CANAL.x0 - 1, -80], [CANAL.x0 - 1, CANAL.z1 + 1], [CANAL.x1 + 1, CANAL.z1 + 1], [CANAL.x1 + 1, -80], [L, -80], [L, L], [-L, L]], 0, M.hierba, 16);
  plano([[-12.5, -26], [10.6, -26], [10.6, 40], [2.6, 40], [2.6, 27], [-12.5, 27]], 0.015, M.grava, 3, { huecos: [[[-9.25, -22.75], [9.25, -22.75], [9.25, 22.75], [-9.25, 22.75]]] });
  // orilla de escollera hasta el río
  for (const [xa, xb] of [[-L, CANAL.x0 - 1], [CANAL.x1 + 1, L]]) {
    const g = new THREE.PlaneGeometry(xb - xa, 5.2, 1, 1); g.rotateX(-PI / 2 + Math.atan2(1.6, 4.6)); g.translate((xa + xb) / 2, -0.8, -82.3);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3, p.getY(i) / 3 + p.getZ(i) / 3);
    malla(P, g, M.orilla, { sombra: false });
  }
  plano([[-L, -84.6], [L, -84.6], [L, -1150], [-L, -1150]], CANAL.agua, M.rio, 1, { recibe: true });
  // la orilla de enfrente: tierra baja y una fila de árboles (siluetas con relieve, de lejos)
  { const pos = [], idx = []; const n = 900;
    for (const [z0, hb, sem] of [[-1150, 14, 1], [-1185, 20, 2]]) { const o = pos.length / 3;
      for (let i = 0; i <= n; i++) { const x = -L + 2 * L * i / n, h = hb + 9 * (0.5 * rnd(i * 3.1 + sem) + 0.3 * rnd(i * 0.37 + sem * 7) + 0.2 * Math.sin(i * 0.05 + sem)); pos.push(x, -1.4, z0, x, h, z0 - 6 * rnd(i + sem)); }
      for (let i = 0; i < n; i++) { const a = o + 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    malla(P, g, new THREE.MeshStandardMaterial({ color: 0x2a3424, roughness: 1 }), { sombra: false, recibe: false }); }
}

// EL CANAL que trae el agua del río (muros de sillería, solera, agua) con las tomas de las tuberías y sus compuertas
const TOMA = {};
function canal(P, M) {
  const { x0, x1, fondo, z1 } = CANAL, z0 = -84.6, cor = 0.4;
  { const g = extrusion(rect(z0, fondo - 1, z1, cor), UNI.map(z => circ(z, YTOMA, RP + 0.02, 40)), 1); g.rotateY(-PI / 2); g.translate(x0, 0, 0);
    const h = extrusion(rect(z0, fondo - 1, z1, cor), [], 1); h.rotateY(-PI / 2); h.translate(x1 + 1, 0, 0);
    const e = caja(x1 - x0 + 2, cor - fondo + 1, 1, 0.01); e.translate((x0 + x1) / 2, (cor + fondo - 1) / 2, z1 + 0.5);
    const s = caja(x1 - x0, 1, z1 - z0, 0.01); s.translate((x0 + x1) / 2, fondo - 0.5, (z0 + z1) / 2);
    malla(P, mergeGeometries([fin(g), fin(h), fin(e), fin(s)]), M.muroCanal); }
  { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, CANAL.agua, (z0 + z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
    malla(P, g, M.canal, { sombra: false }); }
  // compuertas: guías de hierro en la pared del canal, tablero que sube, puente con el husillo
  for (const zu of UNI) {
    const gs = [];
    for (const k of [-1, 1]) { const g = caja(0.3, cor - fondo + 1.6, 0.22, 0.01); g.translate(x0 + 0.15, (fondo + cor + 1.6) / 2, zu + k * 1.5); gs.push(g); }
    { const g = caja(0.36, 0.3, 3.4, 0.01); g.translate(x0 + 0.18, cor + 1.75, zu); gs.push(g); }
    malla(P, mergeGeometries(gs), M.acero);
    const tab = new THREE.Group(); P.add(tab);
    { const g = caja(0.14, 2.7, 2.76, 0.01); g.translate(x0 + 0.1, YTOMA, zu); malla(tab, g, M.acero);
      const h = new THREE.CylinderGeometry(0.045, 0.045, 6.2, 12); h.translate(x0 + 0.1, YTOMA + 1.35 + 3.1, zu); malla(tab, h, M.marco); }
    TOMA[zu] = tab;
  }
}

// EL POZO de las turbinas: paredes de roca volada, suelo, la boca del túnel de desagüe al fondo
function pozo(P, M) {
  const { x0, x1, z0, z1, fondo } = POZO, uvr = 3.6;
  const ponUV = (g, f) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, ...f(V(p.getX(i), p.getY(i), p.getZ(i)))); return g; };
  { const g = new THREE.PlaneGeometry(z1 - z0, -fondo); g.rotateY(PI / 2); g.translate(x0, fondo / 2, (z0 + z1) / 2); malla(P, ponUV(g, p => [p.z / uvr, p.y / uvr]), M.roca); }
  { const g = new THREE.ShapeGeometry(Object.assign(new THREE.Shape(rect(z0, fondo, z1, 0)), { holes: UNI.map(z => new THREE.Path(circ(z, YTOMA, RP + 0.02, 40))) }), 1);
    g.rotateY(-PI / 2); g.translate(x1, 0, 0); malla(P, ponUV(g, p => [p.z / uvr + 0.37, p.y / uvr]), M.roca); }
  { const sh = new THREE.Shape(rect(x0, fondo, x1, 0)); const t = arco(0, 2.6, fondo, fondo + 2.6, 20);
    const g = new THREE.ShapeGeometry(Object.assign(sh, { holes: [new THREE.Path(t.map(v => V2(v.x, Math.max(fondo + 0.001, v.y))))] }), 1);
    g.translate(0, 0, z0); malla(P, ponUV(g, p => [p.x / uvr, p.y / uvr]), M.roca); }
  { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-PI / 2); g.translate(0, fondo, (z0 + z1) / 2); malla(P, ponUV(g, p => [p.x / uvr, p.z / uvr]), M.roca); }
  // el túnel (oscuro)
  { const g = new THREE.CylinderGeometry(2.6, 2.6, 9, 24, 1, true, -PI / 2, PI); g.rotateX(PI / 2); g.scale(-1, 1, 1); g.translate(0, fondo + 2.6, z0 - 4.5);
    const w = new THREE.PlaneGeometry(9, 2.6); w.rotateY(PI / 2); const w2 = w.clone(); w.translate(-2.6, fondo + 1.3, z0 - 4.5); w2.rotateY(PI); w2.translate(2.6, fondo + 1.3, z0 - 4.5);
    const f = new THREE.PlaneGeometry(9, 9); f.translate(0, fondo + 2.6, z0 - 9);
    malla(P, mergeGeometries([g.toNonIndexed(), w.toNonIndexed(), w2.toNonIndexed(), f.toNonIndexed()]), M.tunel, { sombra: false }); }
}

// LA CARA DEL CORTE del terreno: un rectángulo partido en celdas, sin las celdas de los huecos (pozo, canal, túnel de la tubería)
let ROCA = null, ROCA_Z = null;
function rocaCorte(zc) {
  if (AG.mCanal) {
    for (const m of AG.mCanal) { m.position.z = zc - 0.003; m.visible = zc > -84.6 && zc < CANAL.z1; }
    for (const m of AG.mPoza) { m.position.z = zc; m.visible = zc > POZO.z0 - 9 && zc < POZO.z1; }
    for (const m of [...AG.mTubo, ...AG.mCaja, ...AG.mPlanta]) m.visible = zc < 1.5;
  }
  if (ROCA_Z === zc) return; ROCA_Z = zc;
  const X = [-150, 160], Y = [-130, 0], huecos = [];
  if (zc > POZO.z0 && zc < POZO.z1) huecos.push([POZO.x0, POZO.fondo, POZO.x1, 0]);
  if (zc > -84.6 && zc < CANAL.z1 + 1) huecos.push([CANAL.x0 - 1, CANAL.fondo - 1, CANAL.x1 + 1, 0]);
  for (const zu of UNI) { const d = Math.abs(zc - zu); if (d < RP + 0.02) { const h = Math.sqrt((RP + 0.02) ** 2 - d * d); huecos.push([POZO.x1 - 0.01, YTOMA - h, CANAL.x0 - 0.99, YTOMA + h]); } }
  for (const [a, b, c, d] of huecos) { X.push(a, c); Y.push(b, d); }
  const xs = [...new Set(X)].sort((a, b) => a - b), ys = [...new Set(Y)].sort((a, b) => a - b), pos = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (huecos.some(([a, b, c, d]) => cx > a && cx < c && cy > b && cy < d)) continue;
    const [x0, x1, y0, y1] = [xs[i], xs[i + 1], ys[j], ys[j + 1]];
    pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const n = pos.length / 3; g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, i) => i % 3 === 2 ? 1 : 0), 3));
  const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[2 * i] = pos[3 * i] / 6; uv[2 * i + 1] = pos[3 * i + 1] / 6; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  ROCA.geometry.dispose(); ROCA.geometry = g; ROCA.position.z = zc - 0.002; ROCA.visible = zc < 500;
}

// LA TUBERÍA FORZADA (chapa remachada de 2 m): sale de la pared del canal, codo, baja por el pozo, codo y reducción hasta la turbina
const TUB = {};
function caminoTuberia(zu) {
  const xF = XT + TU.rc + TU.ec / 2 + 0.62;   // cara de la brida del tubo de entrada de la turbina
  const pts = trazado([V(CANAL.x0, YTOMA, zu), V(XP, YTOMA, zu), V(XP, YI, zu), V(xF + 0.002, YI, zu)], [RB1, RB2], 0.2);
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const i1 = pts.findIndex(p => p.y < YI + RB2 - 1e-4), i2 = pts.findIndex(p => p.x < XP - RB2 + 1e-4);
  const s1 = L[Math.max(0, i1 - 1)], s2 = L[i2 < 0 ? L.length - 1 : i2], R = s => s <= s1 ? RP : lerp(RP, RI, sm(s, s1, s2));
  const sY = y => { for (let i = 1; i < pts.length; i++) if (pts[i].y <= y) return lerp(L[i - 1], L[i], (pts[i - 1].y - y) / ((pts[i - 1].y - pts[i].y) || 1)); return L[L.length - 1]; };
  return { pts, L, s1, s2, sFin: L[L.length - 1], R, Ri: s => R(s) - 0.035, xF, sY, yEn: s => { for (let i = 1; i < pts.length; i++) if (L[i] >= s) return lerp(pts[i - 1].y, pts[i].y, (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1)); return YI; } };
}
function tuberia(P, M, zu) {
  const c = caminoTuberia(zu); TUB[zu] = c;
  malla(P, tuboCamino(c.pts, c.R, c.Ri, 56), M.chapa);
  { const fl = rev([[RI - 0.035, 0], [RI + 0.16, 0], [RI + 0.16, 0.075], [RI - 0.035, 0.075]], 56); fl.rotateZ(-PI / 2); fl.translate(c.xF + 0.002, YI, zu); malla(P, fl, M.acero);
    const pb = pernos(16, RI + 0.09, 0, 0.026, 0.035); pb.rotateZ(-PI / 2); pb.translate(c.xF + 0.077, YI, zu); malla(P, pb, M.tornillo); }
  // abrazaderas y ménsulas contra la pared del pozo
  const gs = [];
  for (const y of [-12, -20.5, -29, -37.5]) {
    const a = rev([[RP + 0.003, -0.15], [RP + 0.09, -0.15], [RP + 0.09, 0.15], [RP + 0.003, 0.15]], 56); a.translate(XP, y, zu); gs.push(a);
    const b = caja(POZO.x1 - (XP + RP + 0.09) - 0.004, 0.26, 0.5, 0.01); b.translate((POZO.x1 + XP + RP + 0.09) / 2, y, zu); gs.push(b);
    const d = caja(0.06, 0.7, 0.5, 0.006); d.translate(POZO.x1 - 0.034, y - 0.48, zu); gs.push(d);
  }
  malla(P, mergeGeometries(gs), M.acero);
}

// EL EJE (gira; no se corta): tramos de tubo de chapa remachada de 0,84 m, bridas atornilladas, muñones de acero en los cojinetes,
// y arriba el muñón macizo que sube por el suelo de la sala hasta el cubo del generador
function ejeUnidad(P, M, zu) {
  const G = new THREE.Group(); G.position.set(XT, 0, zu); P.add(G);
  const yA = YT + TU.ycB + 1.0 + 0.005, yB = PISO + GEN.yy1 + 0.86, tubos = [], acero = [], torn = [];
  const tubo = (a, b) => { const g = new THREE.CylinderGeometry(RE, RE, b - a, 56, 1, true); g.translate(0, (a + b) / 2, 0); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i)); tubos.push(g); };
  const brida = (y, r = 0.6) => { acero.push(rev([[0, y], [r - 0.02, y], [r, y + 0.02], [r, y + 0.08], [r - 0.02, y + 0.1], [0, y + 0.1]], 48)); torn.push(pernos(12, r - 0.09, y + 0.1, 0.026, 0.03)); torn.push(pernos(12, r - 0.09, y, 0.026, 0.03, 0, true)); };
  const munon = (a, b, r) => acero.push(rev([[0, a], [r, a], [r, b], [0, b]], 40));
  let y = yA; brida(y, 0.62); y += 0.1;
  for (const yb of NIV) { tubo(y, yb - 0.65); brida(yb - 0.75); munon(yb - 0.65, yb + 0.65, 0.26); brida(yb + 0.65); y = yb + 0.75; }
  tubo(y, -1.85); brida(-1.85); munon(-1.75, yB, 0.30); y = yB;
  acero.push(rev([[0, yB], [0.36, yB], [0.36, yB + 0.08], [0.3, yB + 0.14], [0, yB + 0.14]], 40));
  malla(G, mergeGeometries(tubos), M.eje); malla(G, mergeGeometries(acero), M.ejeAcero); malla(G, mergeGeometries(torn), M.ejeTornillo);
  return G;
}
// cojinetes del eje sobre vigas que cruzan el pozo (detrás de la tubería)
function cojinetes(P, M, zu) {
  const gs = [];
  for (const yb of NIV) {
    const h = rev([[0.272, -0.3], [0.56, -0.3], [0.56, 0.22], [0.5, 0.3], [0.272, 0.3]], 48); h.translate(XT, yb, zu); gs.push(h);
    const b = caja(0.36, 0.42, 1.175 - 0.565, 0.01); b.translate(XT, yb, zu - (0.565 + 1.175) / 2); gs.push(b);
    const v = caja(POZO.x1 - POZO.x0 - 0.01, 0.5, 0.35, 0.012); v.translate(0, yb, zu - 1.35); gs.push(v);
  }
  malla(P, mergeGeometries(gs), M.acero);
}

// EL GENERADOR de 1895 (campo giratorio exterior): inducido quieto por dentro (núcleo de chapas con 72 ranuras y sus barras de cobre)
// y por fuera la corona que gira: culata de acero, 12 polos de chapas con sus bobinas de cobre, araña de 6 brazos y el cubo en el eje
function generador(P, M, zu) {
  const G = new THREE.Group(); G.position.set(XT, PISO, zu); P.add(G);
  const rot = new THREE.Group(); G.add(rot);
  const { ra0, ra1, ya0, ya1, rp0, rp1, ry1, yy0, yy1 } = GEN;
  // pedestal (fijo)
  malla(G, rev([[0.47, 0], [1.30, 0], [1.30, 0.10], [1.18, 0.16], [0.95, 0.24], [0.95, 0.88], [0.47, 0.88]], 72), M.pintura);
  malla(G, rev([[0.47, 0.885], [1.015, 0.885], [1.015, ya0 - 0.005], [0.47, ya0 - 0.005]], 72), M.pintura);
  // núcleo del inducido con sus ranuras
  { const ns = GEN.ranuras, sw = 0.035, sd = 0.085, c = [];
    for (let k = 0; k < ns; k++) {
      const a = (k + 0.5) / ns * 2 * PI, h1 = sw / 2 / ra1, h0 = sw / 2 / (ra1 - sd), an = (k + 1.5) / ns * 2 * PI;
      c.push(V2(ra1 * Math.cos(a - h1), ra1 * Math.sin(a - h1)), V2((ra1 - sd) * Math.cos(a - h0), (ra1 - sd) * Math.sin(a - h0)), V2((ra1 - sd) * Math.cos(a + h0), (ra1 - sd) * Math.sin(a + h0)), V2(ra1 * Math.cos(a + h1), ra1 * Math.sin(a + h1)));
      for (let j = 1; j < 3; j++) { const b = lerp(a + h1, an - h1, j / 3); c.push(V2(ra1 * Math.cos(b), ra1 * Math.sin(b))); }
    }
    const g = extrusion(c, [circ(0, 0, ra0, 144).reverse()], ya1 - ya0); g.rotateX(-PI / 2); g.translate(0, ya0, 0);
    const r = pliegue(g, 0.5), p = r.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[2 * i] = Math.atan2(p.getZ(i), p.getX(i)) * 1.2; uv[2 * i + 1] = p.getY(i); }
    r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); malla(G, r, M.nucleo);
    const bs = []; for (let k = 0; k < ns; k++) { const a = (k + 0.5) / ns * 2 * PI, b = caja(sd - 0.01, ya1 - ya0 + 0.6, sw - 0.01, 0.004);
      b.translate((ra1 - sd + 0.006 + ra1 - 0.004) / 2, (ya0 + ya1) / 2, 0); b.rotateY(a); bs.push(b); }
    malla(G, mergeGeometries(bs), M.barras);
    for (const yb of [ya1 + 0.17, ya0 - 0.26]) malla(G, rev([[ra1 - 0.001, yb], [ra1 + 0.02, yb], [ra1 + 0.02, yb + 0.09], [ra1 - 0.001, yb + 0.09]], 96), M.aislante);
  }
  // la corona que gira: culata, polos y bobinas, araña y cubo
  malla(rot, rev([[rp1 + 0.002, yy0], [ry1, yy0], [ry1, yy1], [rp1 + 0.002, yy1]], 96), M.hierroOsc);
  { const hs = 0.2 / rp0, pol = [], bob = [];
    const sh = []; for (let i = 0; i <= 10; i++) { const a = -hs + 2 * hs * i / 10; sh.push(V2(rp0 * Math.cos(a), rp0 * Math.sin(a))); }
    sh.push(V2(1.47, 0.2), V2(1.47, 0.13), V2(rp1 - 0.002, 0.13), V2(rp1 - 0.002, -0.13), V2(1.47, -0.13), V2(1.47, -0.2));
    const base = new THREE.ExtrudeGeometry(new THREE.Shape(sh.reverse()), { depth: 1.1, bevelEnabled: false }); base.rotateX(-PI / 2); base.translate(0, 1.17, 0);
    const anillo = extrusion(rr(-0.195, -0.615, 0.195, 0.615, 0.06, 4), [rr(-0.132, -0.552, 0.132, 0.552, 0.01, 2).reverse()], 0.178);
    anillo.rotateY(PI / 2); anillo.translate(1.474, 1.72, 0);
    for (let k = 0; k < GEN.polos; k++) { const a = k / GEN.polos * 2 * PI; const g = base.clone(); g.rotateY(a); pol.push(g); const b = anillo.clone(); b.rotateY(a); bob.push(b); }
    const gp = pliegue(mergeGeometries(pol), 0.5), p = gp.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[2 * i] = (p.getX(i) + p.getZ(i)) * 2; uv[2 * i + 1] = p.getY(i); }
    gp.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); malla(rot, gp, M.nucleo);
    malla(rot, pliegue(mergeGeometries(bob), 0.5), M.cobre); }
  { const brazos = []; for (let k = 0; k < 6; k++) { const g = extrusion([V2(0.622, yy1 + 0.25), V2(rp1, yy1 + 0.003), V2(ry1 - 0.02, yy1 + 0.003), V2(ry1 - 0.02, yy1 + 0.1), V2(0.622, yy1 + 0.75)], [], 0.14);
      g.translate(0, 0, -0.07); g.rotateY(k / 6 * 2 * PI + PI / 6); brazos.push(g); }
    malla(rot, pliegue(mergeGeometries(brazos), 0.5), M.hierroOsc);
    malla(rot, rev([[0.305, yy1 + 0.2], [0.62, yy1 + 0.2], [0.62, yy1 + 0.8], [0.305, yy1 + 0.8]], 48), M.hierroOsc);
    malla(rot, pernos(8, 0.48, yy1 + 0.8, 0.03, 0.035), M.tornillo); }
  return { G, rot };
}

// ------------------------------------------------------------------ BUILD
let G = null, ROT1 = null;
const UNID = [];   // por grupo: { tur, eje, gen }
const AG = {};     // el agua: tubería, caja, canal, poza, falda, gotas
const LUZ = {};
export async function build(S) {
  S.renderer.localClippingEnabled = true;
  G = new THREE.Group(); G.name = 'central'; S.scene.add(G);
  const M = materialesEscena(S);
  edificio(G, M); exterior(G, M); canal(G, M); pozo(G, M);
  ROCA = malla(G, new THREE.BufferGeometry(), M.rocaCorte); rocaCorte(1e4);
  for (const zu of UNI) {
    tuberia(G, M, zu); cojinetes(G, M, zu);
    const tur = turbina1895(S, zu === 0 ? 'alto' : 'bajo', { corte: true }); tur.position.set(XT, YT, zu); G.add(tur);
    const eje = ejeUnidad(G, M, zu), gen = generador(G, M, zu);
    UNID.push({ zu, tur, eje, gen });
  }
  // AGUA EN CORTE del grupo 1 (z = 0): tubería, caja de la turbina, canal y poza
  const c = TUB[0];
  AG.tubo = matsAguaCorte('TUBO', { vel: 14, aire: 0.55 });
  const pts = c.pts.concat([V(XT + TU.rc, YI, 0)]);
  AG.mTubo = dosPasadas(G, cintaAgua(pts, s => s <= c.sFin ? c.Ri(s) - 0.002 : RI - 0.037, -0.003), AG.tubo);
  AG.caja = matsAguaCorte('CAJA', { aire: 0.35, sigma: [2.2, 0.75, 0.85], disp: [0.03, 0.075, 0.07] }); AG.caja.U.uC.value.set(XT, YT, 0);
  { const ri = TU.rc - TU.ec / 2, gs = [];
    // (6 cm detrás del corte: así las caras de corte de las palas, que se pintan en su cara de atrás, quedan delante del agua)
    for (const sg of [-1, 1]) { gs.push(laminaRect(XT + sg * 0.29, YM, XT + sg * ri, YT + TU.ycB + 0.3, -0.06, 1), laminaRect(XT + sg * ri, YM, XT + sg * 1.42, YT + 0.17, -0.06, 1)); }
    for (const g of gs) for (const k of ['aS', 'aW', 'aR']) g.deleteAttribute(k);
    const g = mergeGeometries(gs.map(x => x.toNonIndexed())), n = g.attributes.position.count;
    for (const k of ['aS', 'aW', 'aR']) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    AG.mCaja = dosPasadas(G, g, AG.caja); }
  // en planta, en el fondo de los canales de la muesca (debajo de las palas: así las palas tapan el agua)
  AG.planta = matsAguaCorte('PLANTA', { vel: 7, aire: 0.5, sigma: [3.6, 1.25, 1.35] }); AG.planta.U.uC.value.set(XT, YT, 0);
  { const anillo = (r0, r1, y, prof) => { const g = new THREE.RingGeometry(r0, r1, 96, 2, PI, PI); g.rotateX(-PI / 2); g.translate(XT, y, 0);
      const n = g.attributes.position.count; g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aW', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
      g.setAttribute('aR', new THREE.Float32BufferAttribute(new Float32Array(n).fill(prof), 1)); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g.toNonIndexed(); };
    AG.mPlanta = dosPasadas(G, mergeGeometries([anillo(0.292, 1.08, YT - 0.162, YM - YT + 0.162), anillo(1.08, TU.r2, YT + TU.y0 + 0.003, YM - YT - TU.y0)]), AG.planta); }
  AG.canal = matsAguaCorte('PLANA', { vel: 2, aire: 0.15, sigma: [0.9, 0.3, 0.33] });
  AG.mCanal = dosPasadas(G, laminaRect(CANAL.x0, CANAL.fondo, CANAL.x1, CANAL.agua, 0, 6), AG.canal); AG.canal.U.uFrente.value = 1e5;
  AG.poza = matsAguaCorte('PLANA', { vel: 1, aire: 0.3, sigma: [1.1, 0.36, 0.4] }); AG.poza.U.uC.value.set(0, -50.25, 0);
  AG.mPoza = dosPasadas(G, laminaRect(POZO.x0, POZO.fondo, POZO.x1, -50.25, -0.003, 3), AG.poza); AG.poza.U.uFrente.value = 1e5;
  // poza del fondo (superficie con espuma que corre hacia el túnel)
  { const g = new THREE.PlaneGeometry(POZO.x1 - POZO.x0, POZO.z1 - POZO.z0 + 9); g.rotateX(-PI / 2); g.translate(0, -50.25, (POZO.z0 + POZO.z1 - 9) / 2);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
    malla(G, g, M.poza, { sombra: false }); const e = malla(G, g.clone().translate(0, 0.012, 0), M.espumaPoza, { sombra: false }); e.renderOrder = 1; }
  // falda de agua que sale del rodete hacia fuera y cae a la poza; gotas
  { const pr = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pr.push([TU.r2 + 0.02 + 1.05 * u, TU.y0 + 0.08 - (TU.y0 + 0.08 - (-50.25 - YT)) * u * u]); }
    const g = torno(pr, 64); g.rotateX(-PI / 2); g.translate(XT, YT, 0); AG.falda = malla(G, g, M.falda, { sombra: false }); AG.falda.renderOrder = 4; }
  { const n = 260; AG.gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), M.gota, n); AG.gotas.frustumCulled = false; AG.gotas.castShadow = false; G.add(AG.gotas);
    AG.gd = Array.from({ length: n }, (_, i) => ({ a: rnd(i * 1.3) * PI, f: rnd(i * 2.7 + 1), v: 2.2 + 3.2 * rnd(i * 4.1 + 2), r: 0.018 + 0.035 * rnd(i * 5.9 + 3), y: rnd(i * 7.7 + 4) })); }
  // luces: foco principal con sombra y foco de relleno (se colocan en cada plano)
  LUZ.key = new THREE.SpotLight(0xfff1e0, 0, 0, 0.55, 0.85, 0); LUZ.key.castShadow = false; LUZ.key.shadow.mapSize.set(1024, 1024);
  LUZ.key.shadow.bias = -0.0003; LUZ.key.shadow.normalBias = 0.03; LUZ.key.shadow.camera.near = 1; LUZ.key.shadow.camera.far = 80;
  LUZ.fill = new THREE.SpotLight(0xdde6f2, 0, 0, 0.8, 0.9, 0);
  G.add(LUZ.key, LUZ.key.target, LUZ.fill, LUZ.fill.target);
  return { G };
}

// ------------------------------------------------------------------ PLANOS
const OM = 0.75 * 2 * PI;   // giro del grupo en marcha (rad/s): 0,75 vueltas por segundo (más deprisa, las 30 palas «van hacia atrás» a 60 fps)
function pose(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); S.cam.fov = fov; S.cam.updateProjectionMatrix(); S.cam.updateMatrixWorld(); }
const P_ = (p, m, fov) => ({ p, m, fov });
const mezcla = (A, B, k) => P_(A.p.clone().lerp(B.p, k), A.m.clone().lerp(B.m, k), lerp(A.fov, B.fov, k));
function cerca(S, n, f) {   // near/far de este plano; se dejan como estaban en cuanto se pinta (las demás piezas usan los de main.js)
  S.cam.near = n; S.cam.far = f; S.cam.updateProjectionMatrix();
  S.scene.onAfterRender = () => { S.cam.near = 0.005; S.cam.far = 900; S.cam.updateProjectionMatrix(); S.scene.onAfterRender = () => {}; };
}
function enPantalla(S, nx, ny, d) {   // punto del mundo que se ve en (nx, ny) de la pantalla, a d metros por delante de la cámara
  const v = V(nx, ny, 0.5).unproject(S.cam).sub(S.cam.position).normalize(), f = new THREE.Vector3(); S.cam.getWorldDirection(f);
  return S.cam.position.clone().addScaledVector(v, d / v.dot(f));
}
const anchoEn = (S, d, frac) => 2 * d * Math.tan(S.cam.fov * PI / 360) * S.cam.aspect * frac;
const rotulo = (S, txt, nx, ny, o = {}) => { const d = o.d ?? 8; return { txt, pos: enPantalla(S, nx, ny, d), w: anchoEn(S, d, o.w ?? 0.8), op: o.op ?? 1, punto: o.punto, grande: o.grande, sub: o.sub, linea: o.linea, lineaDesde: o.linea ? enPantalla(S, nx + (o.dx ?? 0), ny - 0.035, d) : undefined }; };
// ángulo girado con una velocidad que sube suave (smoothstep) de 0 a w entre t0 y t1
const giro = (t, t0, t1, w) => { if (t <= t0) return 0; const D = t1 - t0, u = Math.min(1, (t - t0) / D); return w * D * (u ** 3 - u ** 4 / 2) + (t > t1 ? w * (t - t1) : 0); };

// estado del agua y de las máquinas
function estado(tl, e) {
  UA.uT.value = tl;
  const M = MAT;
  M.rio.normalMap.offset.set(tl * 0.17, tl * 0.03); M.canal.normalMap.offset.set(tl * 0.02, -tl * 0.11); M.poza.normalMap.offset.set(0.1 * Math.sin(tl), tl * 0.35);
  for (const [i, u] of UNID.entries()) {
    const a = i === 0 ? e.ang : [0.4, 1.7, 2.9][i];
    u.tur.userData.girar(a); u.eje.rotation.y = u.gen.rot.rotation.y = -a * TB_SENT;
  }
  TOMA[0].position.y = 2.75 * e.compuerta;
  AG.tubo.U.uFrente.value = e.frente; AG.caja.U.uFrente.value = e.caja;
  const sp = e.chorro;
  AG.planta.U.uFrente.value = e.planta ?? (e.caja > 5 ? 10 : -1); AG.planta.U.uAng.value = e.ang; AG.planta.U.uEsp.value = 0.3 * sp;
  AG.caja.U.uEsp.value = 0.08 * sp; AG.poza.U.uSup.value = 0.25 + 0.75 * sp;
  M.espumaPoza.opacity = 0.25 + 0.6 * sp; M.espumaPoza.alphaMap.offset.set(0.02 * Math.sin(tl * 2), tl * 0.45);
  M.falda.opacity = 0.8 * sp; M.falda.alphaMap.offset.set(tl * 0.35, -tl * 2.4); AG.falda.visible = sp > 0.01;
  // gotas: salen del rodete hacia fuera y caen a la poza
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), g = 9.81, h = YT + TU.y0 - (-50.25);
  for (let i = 0; i < AG.gd.length; i++) {
    const d = AG.gd[i], tau = Math.sqrt(2 * h / g) * (0.85 + 0.3 * d.y), u = ((tl / tau + d.f) % 1 + 1) % 1, tt = u * tau, r = TU.r2 + 0.05 + d.v * tt, a = d.a + tl * 0.4;
    ps.set(XT + r * Math.cos(a), YT + TU.y0 + 0.05 - 0.5 * g * tt * tt, -r * Math.sin(a)); sc.setScalar(d.r * sp * (u < 0.04 ? u / 0.04 : 1));
    m4.compose(ps, q, sc); AG.gotas.setMatrixAt(i, m4);
  }
  AG.gotas.instanceMatrix.needsUpdate = true; AG.gotas.visible = sp > 0.01;
}
// el frente del agua en la tubería (metros desde la toma) según las marcas: llega a la turbina cuando se dice «empuja»; el contador
// (metros que ha bajado el frente desde la toma) marca 40 justo en «cuarenta»
function agua(tl, m) {
  const c = TUB[0], sCae = c.sY(YTOMA - 0.7), s40 = c.sY(YTOMA - 40), sCaja = c.sFin + (c.xF - XT - TU.rc) + 0.4;
  const ag = m.agua ?? 0.9, ca = m.cae ?? 1.6, me = m.metros ?? 3.1, em = m.empuja ?? 4.3, tLl = me + 0.32;
  let s = 0;
  if (tl < ag + 0.08) s = 0.6 * sm(tl, ag - 0.05, ag + 0.08);
  else if (tl < ca) s = 0.6 + (sCae - 0.6) * Math.pow((tl - ag - 0.08) / (ca - ag - 0.08), 1.5);
  else if (tl < me) s = sCae + (s40 - sCae) * Math.pow((tl - ca) / (me - ca), 1.35);
  else if (tl < tLl) s = s40 + (sCaja - s40) * eo((tl - me) / (tLl - me));
  else s = sCaja + 30;
  const caja = tl < tLl - 0.05 ? -1 : 0.2 + 7 * eo((tl - tLl + 0.05) / Math.max(0.2, em - 0.3 - tLl));
  const planta = tl < tLl + 0.2 ? -1 : 0.29 + (TU.r2 + 0.2 - 0.29) * sm(tl, tLl + 0.25, em);   // el agua se abre paso por las directrices y las palas
  return { frente: s, caja, planta, prof: Math.max(0, YTOMA - c.yEn(Math.min(s, c.sFin))), compuerta: sm(tl, ag - 0.12, ag + 0.42), chorro: sm(tl, em - 0.32, em + 0.2), ang: giro(tl, em - 0.3, em + 0.9, OM) };
}
function luces(S, foco, k, kRel = 0.5) {   // foco de modelado delante del corte (arriba a la izquierda) y relleno (abajo a la derecha)
  LUZ.key.intensity = 3.2 * k; LUZ.fill.intensity = 1.6 * k * kRel;
  LUZ.key.visible = LUZ.fill.visible = k > 0.001;
  LUZ.key.position.copy(foco).add(V(-7, 9, 15)); LUZ.key.target.position.copy(foco);
  LUZ.fill.position.copy(foco).add(V(8, -3, 13)); LUZ.fill.target.position.copy(foco);
  LUZ.key.target.updateMatrixWorld(); LUZ.fill.target.updateMatrixWorld();
}

// el plano general del edificio (fin de «central» y principio de «dentro»)
// desde lo alto (el canal a la derecha, el río detrás) bajando despacio hacia el hastial, con el sol de lado
const CAM_C0 = P_(V(-27, 47, 106), V(10, 0, -24), 38), CAM_C1 = P_(V(-24, 30, 76), V(6, 2, -12), 36), CAM_C2 = P_(V(-21, 24, 66), V(5, 3, -8), 36);
function camCentral(tl, m, dur) {
  const k1 = eio(tl / (m.central ?? 3.1)), k2 = eo((tl - (m.central ?? 3.1)) / Math.max(0.5, dur - (m.central ?? 3.1)));
  return tl < (m.central ?? 3.1) ? mezcla(CAM_C0, CAM_C1, k1) : mezcla(CAM_C1, CAM_C2, k2);
}

export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 6;
  const r = { entorno: 'cielo2', entornoOpc: { int: 1, sol: 1 }, rotulos: [], exposicion: 1 };
  const e = S.entorno('cielo2');
  if (nombre === 'central') {
    ponCorte(1e4); rocaCorte(1e4);
    estado(tl, { ang: 0, compuerta: 0, frente: -1, caja: -1, chorro: 0 });
    const c = camCentral(tl, m, dur); pose(S, c.p, c.m, c.fov); cerca(S, 0.5, 6000);
    if (e) e.seguir(V(0, 0, -6)); luces(S, V(), 0);
    const a = m.anio ?? 0.25, cen = m.central ?? 3.1, al = m.alterna ?? 5.4;
    // «1895» quieto en el aire sobre el río (se acerca con la cámara)
    const c0 = camCentral(a, m, dur); pose(S, c0.p, c0.m, c0.fov); const p1895 = enPantalla(S, 0, 0.56, 400), w1895 = anchoEn(S, 400, 0.85); pose(S, c.p, c.m, c.fov);
    r.rotulos.push({ txt: '1895', grande: true, pos: p1895, w: w1895, op: sm(tl, a - 0.02, a + 0.3) * (1 - sm(tl, cen + 0.1, cen + 0.5)) });
    if (tl > al - 0.1) r.rotulos.push(rotulo(S, 'CORRIENTE ALTERNA', 0, 0.5, { punto: true, w: 0.9, d: 30, op: sm(tl, al - 0.05, al + 0.25), linea: V(0, 15.2, ED.z1 + 0.6) }));
    return r;
  }
  if (nombre === 'dentro') {
    const dn = m.dentro ?? 0.15, ag = m.agua ?? 0.9, ca = m.cae ?? 1.6, me = m.metros ?? 3.1, em = m.empuja ?? 4.3, pa = m.palas ?? 4.9, tu = m.turbina ?? 5.5;
    const w = agua(tl, m); estado(tl, w);
    // el corte barre del frente del edificio hasta z = 0
    const kc = eio((tl - dn) / 0.7), zc = lerp(58, 0, kc); ponCorte(zc, YM); rocaCorte(zc);
    // cámara
    const WS = P_(V(2.5, -1.5, 60), V(2.5, -2.5, 0), 40), IE = P_(V(5.8, -3.6, 17.5), V(5.2, -5.6, 0), 40);
    const c = TUB[0], yF = c.yEn(Math.min(w.frente, c.sFin)), yc = Math.max(-44.6, Math.min(-4.2, yF + 0.9));
    const SG = P_(V(1.1, yc + 0.9, 13.8), V(1.1, yc - 1.1, 0), 40);
    // abajo: la turbina entera (el agua entra y llena la caja), luego desde arriba, en la muesca: las palas y el agua entre ellas
    const BP = P_(V(0.4, -45.3, 9.0), V(-0.6, -46.7, 0), 40), BP2 = P_(V(0.25, -45.05, 8.2), V(-0.6, -46.8, 0), 40);
    const PAL = P_(V(XT + 0.92, YT + 3.36, 2.26), V(XT + 0.61, YT - 0.12, 0.51), 42), PAL2 = P_(V(XT + 2.2, YT + 4.9, 6.0), V(XT + 0.4, YT + 0.5, 0), 42);
    let C;
    if (tl < dn) C = CAM_C2;
    else if (tl < dn + 0.75) C = mezcla(CAM_C2, WS, eio((tl - dn) / 0.75));
    else if (tl < ca) C = mezcla(WS, IE, eio((tl - dn - 0.75) / Math.max(0.3, ca - dn - 0.75)));
    else if (tl < me - 0.1) C = mezcla(IE, SG, eio((tl - ca) / 0.4));
    else if (tl < me + 0.45) C = mezcla(SG, BP, eio((tl - me + 0.1) / 0.55));
    else if (tl < em) C = mezcla(BP, BP2, sm(tl, me + 0.45, em));
    else if (tl < pa + 0.1) C = mezcla(BP2, PAL, eio((tl - em) / Math.max(0.3, pa + 0.1 - em)));
    else C = mezcla(PAL, PAL2, eio((tl - pa - 0.1) / Math.max(0.5, dur - pa - 0.1)));
    pose(S, C.p, C.m, C.fov);
    const prof = sm(C.p.y, 2, -12);   // 0 fuera, 1 dentro del pozo
    cerca(S, prof > 0.5 ? 0.1 : 0.5, prof > 0.5 ? 500 : 6000);
    if (e) e.seguir(V(C.m.x, Math.max(C.m.y, -46), 0));
    luces(S, C.m, prof, 0.6);
    r.entornoOpc = { int: lerp(1, 0.55, prof), sol: 1 }; r.exposicion = lerp(1, 1.12, prof);
    UA.uLuz.value = lerp(1.0, 0.75, prof);
    // contador de metros (sube con el frente; «MÁS DE 40 m» cuando ya ha bajado)
    if (tl > ca - 0.05 && tl < pa) {
      const op = sm(tl, ca - 0.05, ca + 0.15) * (1 - sm(tl, pa - 0.45, pa - 0.15));
      r.rotulos.push(rotulo(S, tl < me + 0.12 ? `${Math.round(Math.min(40, w.prof))} m` : 'MÁS DE 40 m', 0, 0.6, { grande: true, w: tl < me + 0.12 ? 0.62 : 0.95, d: 8, op }));
    }
    if (tl > tu - 0.1) r.rotulos.push(rotulo(S, 'TURBINA', 0.05, 0.48, { punto: true, w: 0.62, d: 4, op: sm(tl, tu - 0.05, tu + 0.25), linea: V(XT + 1.0, YM, 0.62) }));
    return r;
  }
  if (nombre === 'eje') {
    const ej = m.eje ?? 1.2, im = m.imanes ?? 3.3, en = m.enormes ?? 3.9, co = m.cobre ?? 4.7;
    estado(tl, { ang: 1.3 + OM * tl, compuerta: 1, frente: 1e4, caja: 10, chorro: 1 });
    ponCorte(0, YM, YG); rocaCorte(0);
    // la turbina girando (como acaba «dentro»), la cámara mira hacia arriba por el eje, sube con él por delante del corte (sin chocar
    // con nada: lo de delante está quitado) y sale a la sala, frente al generador abierto
    const E0 = P_(V(XT + 2.2, YT + 4.4, 6.4), V(XT + 0.3, YT + 0.7, 0), 42), E0b = P_(V(XT + 1.6, YT + 3.2, 6.2), V(XT, YT + 4.2, 0), 42);
    const yr = lerp(YT + 3.2, PISO + 2.2, eio((tl - ej) / 1.75));
    const SUB = P_(V(XT + 1.6, yr, 6.2), V(XT, yr + 1.0, 0), 42);
    // el generador desde arriba, en la muesca: la corona de imanes gira alrededor del inducido con sus barras de cobre
    const GP = P_(V(XT + 1.41, PISO + 7.91, 5.78), V(XT, PISO + 1.4, 0.5), 40), GP2 = P_(V(XT + 0.71, PISO + 7.35, 4.62), V(XT, PISO + 1.3, 0.6), 42);
    let C;
    if (tl < ej) C = mezcla(E0, E0b, eio(tl / ej));
    else if (tl < ej + 1.75) C = SUB;
    else if (tl < en) C = mezcla(SUB, GP, eio((tl - ej - 1.75) / Math.max(0.3, im + 0.15 - ej - 1.75)));
    else C = mezcla(GP, GP2, eo((tl - en) / Math.max(0.5, dur - en)));
    pose(S, C.p, C.m, C.fov);
    cerca(S, 0.1, 500);
    if (e) e.seguir(V(C.m.x, Math.max(C.m.y, -46), 0));
    const arriba = sm(C.p.y, -3, 1);   // en la sala
    luces(S, C.m, 1, 0.6);
    r.entornoOpc = { int: lerp(0.55, 0.7, arriba), sol: 1 }; r.exposicion = 1.12; UA.uLuz.value = 0.75;
    if (tl > ej - 0.1 && tl < im - 0.1) r.rotulos.push(rotulo(S, 'EJE', 0.42, 0.42, { punto: true, w: 0.42, d: 4, op: sm(tl, ej - 0.05, ej + 0.2) * (1 - sm(tl, im - 0.45, im - 0.15)), linea: V(XT + 0.45, C.p.y + 1.2, 0.2), dx: -0.14 }));
    const pR = (r, a) => V(XT + r * Math.cos(a), YG, r * Math.sin(a));   // punto de la planta de la muesca (a = ángulo desde +x hacia +z)
    if (tl > im - 0.1) r.rotulos.push(rotulo(S, 'IMANES', -0.42, 0.5, { punto: true, w: 0.5, d: 6, op: sm(tl, im - 0.05, im + 0.2), linea: pR(1.56, 2.35) }));
    if (tl > co - 0.1) r.rotulos.push(rotulo(S, 'COBRE', 0.4, 0.36, { punto: true, w: 0.42, d: 6, op: sm(tl, co - 0.05, co + 0.2), linea: pR(1.33, 0.75) }));
    return r;
  }
  // laboratorio: vistas sueltas
  ponCorte(nombre === 'corte' ? 0 : 1e4, YM); rocaCorte(nombre === 'corte' ? 0 : 1e4);
  estado(tl, { ang: tl * OM, compuerta: 1, frente: 1e4, caja: 10, chorro: 1 });
  pose(S, V(60, 40, 120), V(0, -10, 0), 40); cerca(S, 0.5, 6000);
  if (e) e.seguir(V(0, 0, 0)); luces(S, V(), 0);
  return r;
}
