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
const GEN = { y0: PISO, ra0: 1.02, ra1: 1.45, ya0: 1.20, ya1: 2.25, ry0: 1.635, ry1: 1.87, yy0: 0.98, yy1: 2.48, polos: 12, ranuras: 72 };   // generador

// ------------------------------------------------------------------ plano del corte (compartido por todos los materiales que se cortan)
const PLANO = new THREE.Plane(V(0, 0, -1), 1e4);     // se queda z ≤ zc (constante = zc); lejos = sin corte
const UPLANO = { value: new THREE.Vector4(0, 0, -1, 1e4) };
function ponCorte(zc) { PLANO.constant = zc; UPLANO.value.set(PLANO.normal.x, PLANO.normal.y, PLANO.normal.z, PLANO.constant); }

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
// el mismo sólido, pero solo entre los ángulos a0 y a1 (alrededor de +y, desde +x hacia −z), cerrado con sus dos tapas radiales
function revParcial(perfil, a0, a1, n = 32, ang = 0.6) {
  const p = perfil.slice(); if (areaPerfil(p) < 0) p.reverse();
  const g = torno([...p, p[0]], n, { a0, a1 }); g.rotateX(-PI / 2);
  const tapa = (a, flip) => {
    const tri = THREE.ShapeUtils.triangulateShape(p.map(([r, y]) => new THREE.Vector2(r, y)), []), pos = [];
    for (const t of tri) { const o = flip ? [t[0], t[2], t[1]] : t; for (const k of o) { const [r, y] = p[k]; pos.push(r * Math.cos(a), y, -r * Math.sin(a)); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return q;
  };
  const base = g.toNonIndexed(); base.deleteAttribute('normal');
  return pliegue(mergeGeometries([base, tapa(a0, true), tapa(a1, false)]), ang);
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
      if (sg > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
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

// ------------------------------------------------------------------ texturas procedurales (una vez)
let TX = null;
function texturas() {
  if (TX) return TX; TX = {};
  // HIERRO FUNDIDO: gris oscuro con grano y un óxido pardo muy suave
  { const w = 512, n = ruido(w, w, 4, 3, 7), m = ruido(w, w, 46, 4, 11), o = ruido(w, w, 18, 3, 19);
    TX.granoN = normalMap(n, w, w, 1.2);
    TX.fundido = texDe(m, w, w, (v, i) => { const k = sm(v, 0.55, 0.95) * 0.55, s = 0.86 + 0.2 * n[i], r = sm(o[i], 0.62, 0.9) * 0.4;
      return [lerp(0.20, 0.30, k + r) * s, lerp(0.20, 0.21, k + r) * s, lerp(0.205, 0.16, k + r) * s]; }, true);
    TX.fundidoR = texDe(m, w, w, (v, i) => 0.55 + 0.22 * v + 0.12 * sm(o[i], 0.6, 0.9)); }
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
  m.side = THREE.DoubleSide; m.clippingPlanes = [PLANO]; m.clipShadows = true;
  const capC = new THREE.Color(cap), tipo = o.tipo || 0;   // tipo 1: bobina (vueltas de hilo de cobre vistas de lado)
  m.onBeforeCompile = s => {
    s.uniforms.uCapC = { value: capC }; s.uniforms.uPlano = UPLANO;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        #ifdef USE_INSTANCING
          vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; uniform vec3 uCapC; uniform vec4 uPlano; ${NOISE_GLSL}
        vec3 capPos(){ vec3 rd = normalize(vWP - cameraPosition); float t = -(dot(uPlano.xyz, cameraPosition) + uPlano.w) / dot(uPlano.xyz, rd); return cameraPosition + rd * t; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (!gl_FrontFacing) { vec3 pc = capPos(); float g = 0.55 * vn(pc * 9.0) + 0.3 * vn(pc * 31.0) + 0.15 * vn(pc * 97.0);
          vec3 cc = uCapC * (0.88 + 0.2 * g);
          ${tipo === 1 ? 'float vu = fract(pc.y * 90.0 + 0.5 * vn(pc * 40.0)); cc = mix(cc * 0.55, cc, smoothstep(0.1, 0.35, vu) * smoothstep(0.95, 0.7, vu));' : ''}
          diffuseColor.rgb = cc; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nif (!gl_FrontFacing) roughnessFactor = ${tipo === 1 ? '0.45' : '0.86'};`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nif (!gl_FrontFacing) metalnessFactor = ${tipo === 1 ? '0.6' : '0.0'};`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (!gl_FrontFacing) normal = normalize((viewMatrix * vec4(-uPlano.xyz, 0.0)).xyz);')
      .replace('#include <aomap_fragment>', 'if (gl_FrontFacing) {\n#include <aomap_fragment>\n}')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance = vec3(0.0);')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('directLight.visible && receiveShadow', 'directLight.visible && receiveShadow && gl_FrontFacing'));
  };
  m.customProgramCacheKey = () => 'cortable' + tipo;
  return m;
}
// solo recorte (sin caras de corte): superficies abiertas, remaches, piezas que no se ven cortadas
function recortado(m) { m.clippingPlanes = [PLANO]; m.clipShadows = true; return m; }

const MATS = {};
function mat(nombre, f) { return MATS[nombre] || (MATS[nombre] = f()); }
// materiales de la turbina: cortables (en la escena de la central) o enteros (para otras piezas)
function matsTurbina(corte) {
  const T = texturas(), k = corte ? 'C' : 'E', fin = m => corte ? cortable(m, m.userData.cap ?? 0x5d5f61) : m;
  const std = (o, cap) => { const m = new THREE.MeshStandardMaterial(o); m.userData.cap = cap; return fin(m); };
  return {
    fundido: mat('fundido' + k, () => std({ color: 0xffffff, map: T.fundido, metalness: 1, roughness: 1, roughnessMap: T.fundidoR, normalMap: T.granoN, normalScale: new THREE.Vector2(0.35, 0.35) }, 0x5f6163)),
    rodete: mat('rodete' + k, () => std({ color: 0xd8d4cf, map: T.fundido, metalness: 1, roughness: 0.85, roughnessMap: T.fundidoR, normalMap: T.granoN, normalScale: new THREE.Vector2(0.3, 0.3) }, 0x6a6c6e)),
    acero: mat('acero' + k, () => std({ color: 0x8e9195, metalness: 1, roughness: 0.36 }, 0x77797b)),
    bronce: mat('bronce' + k, () => std({ color: 0x8a6a3c, metalness: 1, roughness: 0.42 }, 0x7a6448)),
    tornillo: mat('tornillo' + k, () => { const m = new THREE.MeshStandardMaterial({ color: 0x3e4042, metalness: 1, roughness: 0.5 }); return corte ? recortado(m) : m; }),
  };
}

// ------------------------------------------------------------------ LA TURBINA DE 1895 (diseño Fourneyron, de flujo hacia fuera)
// Origen en el plano medio del rodete, eje = +y, metros. Rodete (gira): disco de abajo con su cubo y 30 palas curvas abiertas por
// arriba (se ven desde arriba). Distribuidor (fijo): suelo con 24 palas directrices curvas, tubo central, caja cilíndrica con su tapa,
// la prensaestopas y la entrada lateral (por +x) con su brida. o.corte: materiales del corte de la central; o.entrada: con el trozo de
// tubo de entrada (true por defecto).
const TB_SENT = 1;   // sentido de giro (visto desde arriba, antihorario)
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
  const corte = !!o.corte, M = matsTurbina(corte), alto = detalle !== 'bajo', nr = alto ? 96 : 48;
  const G = new THREE.Group(); G.name = 'turbina1895';
  const malla = (g, m, padre = G, sombra = true) => { const x = new THREE.Mesh(g, m); x.castShadow = sombra; x.receiveShadow = true; padre.add(x); return x; };
  // ---- RODETE (gira)
  const rod = new THREE.Group(); rod.name = 'rodete'; G.add(rod);
  const { r1, r2, y0, y1, n } = TU;
  // disco de abajo (corona) con su borde redondeado y el cubo que abraza el eje
  malla(rev([[0.12, y0 - 0.20], [0.34, y0 - 0.20], [0.36, y0 - 0.16], [0.40, y0 - 0.10], [0.62, y0 - 0.075], [r2 + 0.02, y0 - 0.07], [r2 + 0.035, y0 - 0.05], [r2 + 0.035, y0 - 0.012], [r2 + 0.02, y0],
    [0.40, y0], [0.33, y0 + 0.05], [0.33, y0 + 0.16], [0.12, y0 + 0.16]], nr, 0.5), M.rodete, rod);
  malla(geoPalas(n, r1, r2, y0, y1, 0.034, -0.62 * TB_SENT), M.rodete, rod);
  // aro de arriba, estrecho (solo en el canto de fuera: deja ver las palas desde arriba)
  malla(rev([[r2 - 0.035, y1 - 0.012], [r2 + 0.03, y1 - 0.012], [r2 + 0.03, y1 + 0.025], [r2 - 0.035, y1 + 0.025]], nr, 0.5), M.rodete, rod);
  malla(pernos(12, 0.24, y0 + 0.16, 0.03, 0.04), M.tornillo, rod, false);
  // ---- DISTRIBUIDOR (fijo): suelo, palas directrices, tubo central
  malla(rev([[ZT.tubo, y0 + 0.05], [TU.gv1 + 0.03, y0 + 0.07], [TU.gv1 + 0.03, -0.16], [ZT.tubo + 0.06, -0.16], [ZT.tubo, -0.10]], nr, 0.5), M.fundido);
  malla(geoPalas(TU.ngv, TU.gv0, TU.gv1, -0.16, 0.16, 0.03, 0.85 * TB_SENT, 0.13), M.fundido);
  malla(rev([[ZT.tubo - 0.04, -0.12], [ZT.tubo, -0.12], [ZT.tubo, TU.ycB + 0.30], [ZT.tubo - 0.04, TU.ycB + 0.30]], 48, 0.5), M.fundido);
  // ---- CAJA: pared cilíndrica con la ventana de la entrada (por +x), bridas y tapa con nervios
  const { rc, ec, ycA, ycB } = TU, ri = rc - ec, re = rc + ec, th = Math.asin(RI / rc) + 0.02;
  const pared = [[ri, ycA], [re, ycA], [re, ycB], [ri, ycB]];
  malla(revParcial(pared, th, 2 * PI - th, alto ? 72 : 36), M.fundido);
  for (const [a, b] of [[ycA, 0.5 - RI + 0.02], [0.5 + RI - 0.02 + 0.5, ycB]]) {}   // (abajo)
  const yA = YI - YT - RI, yB = YI - YT + RI;   // la ventana: de yA a yB
  if (yA > ycA + 0.01) malla(revParcial([[ri, ycA], [re, ycA], [re, yA], [ri, yA]], -th, th, 12), M.fundido);
  if (yB < ycB - 0.01) malla(revParcial([[ri, yB], [re, yB], [re, ycB], [ri, ycB]], -th, th, 12), M.fundido);
  malla(rev([[ri, ycA - 0.07], [re + 0.11, ycA - 0.07], [re + 0.11, ycA], [ri, ycA]], nr, 0.5), M.fundido);                 // brida de abajo
  malla(rev([[ri, ycB], [re + 0.11, ycB], [re + 0.11, ycB + 0.07], [ri, ycB + 0.07]], nr, 0.5), M.fundido);                 // brida de arriba
  malla(rev([[ZT.tubo + 0.02, ycB + 0.07], [re + 0.11, ycB + 0.07], [re + 0.11, ycB + 0.14], [re - 0.1, ycB + 0.17], [0.62, ycB + 0.34], [0.46, ycB + 0.40],
    [0.46, ycB + 0.62], [ZT.tubo + 0.02, ycB + 0.62]], nr, 0.5), M.fundido);                                                      // tapa abombada y prensaestopas
  { const ns = 8, gs = []; for (let k = 0; k < ns; k++) { const a = (k + 0.5) / ns * 2 * PI, g = new THREE.BoxGeometry(re + 0.05 - 0.5, 0.2, 0.05); g.translate((re + 0.05 + 0.5) / 2, ycB + 0.25, 0);
      const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); if (y > ycB + 0.25) pos.setY(i, ycB + 0.14 + 0.26 * sm(re + 0.05 - x, 0, re + 0.05 - 0.5) + 0.02); else pos.setY(i, ycB + 0.12); }
      g.computeVertexNormals(); g.rotateY(a); gs.push(g); }
    malla(pliegue(mergeGeometries(gs), 0.6), M.fundido); }                                                                       // nervios de la tapa
  malla(pernos(36, re + 0.06, ycB + 0.07, 0.022, 0.03), M.tornillo, G, false);
  malla(pernos(36, re + 0.06, ycA - 0.07, 0.022, 0.03, 0, true), M.tornillo, G, false);
  malla(pernos(8, 0.40, ycB + 0.62, 0.02, 0.05), M.tornillo, G, false);
  // ---- EJE: gorrón macizo que baja por el tubo central hasta el cubo del rodete (gira con él)
  malla(rev([[0, y0 - 0.22], [ZT.gor, y0 - 0.22], [ZT.gor, ycB + 1.0], [0, ycB + 1.0]], 40, 0.5), M.acero, rod);
  malla(rev([[ZT.gor, ycB + 0.62], [0.36, ycB + 0.66], [0.36, ycB + 0.82], [ZT.gor, ycB + 0.86]], 48, 0.5), M.acero, rod);        // collar de empuje
  // ---- ENTRADA (por +x): trozo de tubo con brida, recortado en silla contra la caja
  if (o.entrada !== false) {
    const yi = YI - YT, x1 = rc + 0.9, pts = []; for (let i = 0; i <= 12; i++) pts.push(V(lerp(x1, rc - 0.4, i / 12), yi, 0));
    const silla = (p, a) => { const zz = p.z; return (x1 - (rc - 0.4)) * 0 + ((rc - 0.4) - Math.sqrt(Math.max(0, (rc - 0.01) ** 2 - zz * zz))); };
    const g = tuboCamino(pts, () => RI + 0.035, () => RI, alto ? 40 : 24, (p) => -(Math.sqrt(Math.max(0, (rc - 0.01) ** 2 - p.z * p.z)) - (rc - 0.4)) * -1);
    malla(g, M.fundido);
    malla(rev([[RI, -0.04], [RI + 0.16, -0.04], [RI + 0.16, 0.04], [RI, 0.04]], 64, 0.5).rotateZ(PI / 2).translate(x1 - 0.04, yi, 0), M.fundido);
    malla(pernos(20, RI + 0.10, 0.045, 0.02, 0.03).rotateZ(-PI / 2).translate(x1 - 0.04, yi, 0), M.tornillo, G, false);
  }
  G.userData.rodete = rod;
  G.userData.girar = a => { rod.rotation.y = a * TB_SENT; };
  return G;
}
