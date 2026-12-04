// «El ABS»: EL MÓDULO DEL ABS (el grupo hidráulico), pieza a pieza y a su medida real: bloque de aluminio mecanizado de 100 × 80 × 44 mm
// con 6 puertos roscados (4 de las ruedas, M10, y 2 del cilindro maestro, M12) y sus tubos de acero de 4,75 mm con tuercas de abocardado,
// la centralita de plástico negro con su conector de muchas patillas, el motor de la bomba (lata de acero) y el soporte de chapa con tres
// tacos de goma (≈ 13 × 11 × 10 cm en total). Dentro, para los planos en corte: las válvulas de admisión y de escape de la rueda delantera
// izquierda con sus bobinas, el acumulador de baja presión y la bomba de dos pistones con su excéntrica y sus válvulas de bola.
// Ejes del MÓDULO: centro del bloque en el origen; x a lo ancho (puertos de rueda de izquierda a derecha: DEL. IZQ., TRAS. IZQ., TRAS. DCHA.,
// DEL. DCHA.), y arriba, z hacia la centralita (el motor queda en −z). Metros. En el mundo, el soporte apoya en el suelo (y = 0).
// Planos (historia.js): 'sistema' (entero, con las cuatro velocidades), 'valvula' (cortado por x = XA: el circuito de la rueda DEL. IZQ.)
// y 'bomba' (cortado por z = ZB: la bomba). El corte = un plano de recorte de three.js en todos los materiales del módulo + «tapas»: cada
// malla cerrada cortada por el plano y rellenada (la del bloque, con los taladros como agujeros; detrás, el líquido de frenos).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { torno, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './rueda.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

// ------------------------------------------------------------------ medidas
const MB = { X: 0.050, Y: 0.040, Z: 0.022, CH: 0.0012 };          // bloque (medias medidas) y chaflán de las aristas
const XA = -0.0345, ZB = -0.010;                                   // planos de corte: A (x = XA, se mira desde −x) y B (z = ZB, desde +z)
const XR = { FL: -0.0345, RL: -0.0115, RR: 0.0115, FR: 0.0345 };    // puertos de rueda (y columnas de válvulas)
const ZR = 0.008;                                                  // z de los puertos de rueda y del canal que baja a sus válvulas
const XM = 0.022;                                                  // puertos del cilindro maestro: x = ±XM, z = ZB
const YIN = 0.016, YOUT = -0.008, YP = -0.020;                     // filas de válvulas (admisión, escape) y eje de la bomba
const LPA = { z: 0.002, r: 0.0065 };                               // acumuladores de baja presión (taladros desde abajo)
const ECU = { X: 0.057, y0: -0.045, y1: 0.043, z0: 0.0226, z1: 0.0436, z2: 0.0462, rc: 0.007, e: 0.0024 };
const TB = { R: 0.002375, Ri: 0.0016 };                            // tubo de freno de 4,75 mm
const EXC = { e: 0.0010, Rb: 0.0068 };                             // excéntrica: descentrado (carrera = 2e) y radio del rodamiento
const H0 = 0.066;                                                  // altura del centro del bloque sobre el suelo
const CORTE = { A: { n: V(1, 0, 0), c: -XA }, B: { n: V(0, 0, -1), c: ZB } };   // se queda n·p + c ≥ 0 (ejes del módulo)
const LIENZO = { A: { u: 'z', v: 'y', u0: -0.024, u1: 0.048, v0: -0.042, v1: 0.042 }, B: { u: 'x', v: 'y', u0: -0.052, u1: 0.052, v0: -0.042, v1: 0.042 } };
const PXM = 20000;                                                 // píxeles por metro de las máscaras del corte (0,05 mm)
const PLANO = new THREE.Plane(V(1, 0, 0), 100);                    // el plano de recorte (en el mundo); lejos = sin corte
// líquido de frenos (DOT 4, ámbar): se pinta como un FILTRO que multiplica lo que hay detrás (la pared del taladro) por la transmitancia
// del espesor de líquido que atraviesa la mirada, canal a canal (Beer-Lambert): T = e^(−K·espesor). Un canal fino queda ámbar claro y el
// acumulador, más hondo, ámbar oscuro: se ve líquido dentro del metal, no pintura. Encima, un poco de la luz que el líquido dispersa.
const KT = [60, 200, 560], KLIQ = 650, LUZ_LIQ = 0x24140a;   // absorción por canal R, G, B (1/m); KLIQ y LUZ_LIQ: la luz dispersada
const transm = d => KT.map(k => Math.exp(-k * d));
const BAR = { w: 0.0042, h: 0.024, lt: 0.0002 };                  // indicador de PRESIÓN (medidas a 0,25 m de la cámara)

// ------------------------------------------------------------------ geometría
// normales con pliegue (como toCreasedNormals, pero soldando vértices a 0,5 µm: las piezas son de milímetros)
function pliegue(g, ang = 0.6) {
  const r = g.index ? g.toNonIndexed() : g, P = r.attributes.position, nt = P.count / 3, cd = Math.cos(ang);
  const fN = new Float32Array(nt * 3), M = new Map(), K = new Array(P.count);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < nt; t++) {
    a.fromBufferAttribute(P, 3 * t); b.fromBufferAttribute(P, 3 * t + 1); c.fromBufferAttribute(P, 3 * t + 2);
    c.sub(b); a.sub(b); c.cross(a); const l = c.length(); if (l > 0) c.multiplyScalar(1 / l);
    fN[3 * t] = c.x; fN[3 * t + 1] = c.y; fN[3 * t + 2] = c.z;
    for (let k = 0; k < 3; k++) {
      const i = 3 * t + k, h = Math.round(P.getX(i) * 2e6) + ',' + Math.round(P.getY(i) * 2e6) + ',' + Math.round(P.getZ(i) * 2e6);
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
// sólido de revolución: perfil CERRADO [[r, s], …] (s a lo largo del eje), normales hacia fuera, aristas vivas; n = 6 → hexágono
function rev(perfil, n = 48, ang = 0.6) { const p = perfil.slice(); if (areaPerfil(p) < 0) p.reverse(); return pliegue(torno([...p, p[0]], n), ang); }
// pared de un taladro: perfil ABIERTO con s creciente hacia dentro → normales hacia el eje
const hueco = (perfil, n = 40) => pliegue(torno(perfil.slice().reverse(), n), 0.75);
const Z1 = V(0, 0, 1);
function orientar(g, p0, dir, giro = 0) { if (giro) g.rotateZ(giro); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Z1, dir.clone().normalize())); g.translate(p0.x, p0.y, p0.z); return g; }
// rosca vista en corte: dientes entre rA y rB (empieza y acaba en rA), paso p
function rosca(rA, rB, s0, s1, p = 0.001) { const o = []; for (let s = s0; s < s1 - p * 0.7; s += p) o.push([rA, s], [rA, s + p * 0.125], [rB, s + p * 0.5], [rB, s + p * 0.625]); o.push([rA, s1]); return o; }
const anillo = (r0, r1, s0, s1) => [[r0, s0], [r1, s0], [r1, s1], [r0, s1]];
function bola(r, sc, n = 14) { const p = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n; p.push([Math.max(0, Math.cos(a) * r), sc + Math.sin(a) * r]); } return p; }
function circulo(rc, sc, rr, n = 14) { const p = []; for (let i = 0; i < n; i++) { const a = 2 * PI * i / n; p.push([rc + Math.cos(a) * rr, sc + Math.sin(a) * rr]); } return p; }
// muelle helicoidal a lo largo de +z (de 0 a L), con media espira asentada en cada extremo
function muelle(rc, rw, L, vueltas, seg = 140) {
  const pts = [], e = 0.6 / vueltas;
  for (let i = 0; i <= seg; i++) { const t = i / seg, a = t * vueltas * 2 * PI;
    const z = t < e ? rw * (t / e) : t > 1 - e ? L - rw * ((1 - t) / e) : lerp(rw, L - rw, (t - e) / (1 - 2 * e)); pts.push(V(Math.cos(a) * rc, Math.sin(a) * rc, z)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, rw, 8, false);
}
// rectángulo redondeado (puntos en sentido antihorario, sin puntos repetidos)
function rr(x0, y0, x1, y1, r, n = 8) {
  const p = []; r = Math.max(1e-5, Math.min(r, (x1 - x0) / 2 - 1e-6, (y1 - y0) / 2 - 1e-6));
  for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, PI / 2], [x0 + r, y0 + r, PI], [x1 - r, y0 + r, 1.5 * PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * PI / 2; p.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
  return p;
}
// extrusión en z de z0 a z1 con bisel que NO agranda la pieza: f(d) da el contorno (y agujeros) metidos d hacia dentro
function extr(f, z0, z1, b = 0, seg = 3) {
  const bs = b * 0.9, { c, h = [] } = f(bs), s = new THREE.Shape(c); for (const a of h) s.holes.push(new THREE.Path(a));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-5, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: bs, bevelSegments: seg, curveSegments: 1 });
  g.translate(0, 0, z0 + b); return pliegue(g, 0.6);
}
// poliedro convexo desde sus planos [[nx, ny, nz, d]] (n·p ≤ d) → caras con sus vértices en orden antihorario visto desde fuera
function poliedro(planos) {
  const P = planos.map(([a, b, c, d]) => { const l = Math.hypot(a, b, c); return { n: V(a / l, b / l, c / l), d: d / l }; }), vs = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    const m = new THREE.Matrix3().set(P[i].n.x, P[i].n.y, P[i].n.z, P[j].n.x, P[j].n.y, P[j].n.z, P[k].n.x, P[k].n.y, P[k].n.z);
    if (Math.abs(m.determinant()) < 1e-9) continue;
    const p = V(P[i].d, P[j].d, P[k].d).applyMatrix3(m.invert());
    if (P.every(q => q.n.dot(p) <= q.d + 1e-9) && !vs.some(v => v.distanceTo(p) < 1e-9)) vs.push(p);
  }
  return P.map(q => {
    const pts = vs.filter(v => Math.abs(q.n.dot(v) - q.d) < 1e-9); if (pts.length < 3) return null;
    const c = pts.reduce((a, v) => a.add(v), V(0, 0, 0)).multiplyScalar(1 / pts.length), e1 = pts[0].clone().sub(c).normalize(), e2 = q.n.clone().cross(e1);
    const ang = v => { const d = v.clone().sub(c); return Math.atan2(d.dot(e2), d.dot(e1)); };
    pts.sort((a, b) => ang(a) - ang(b)); return { n: q.n, pts };
  }).filter(Boolean);
}
// TAPA: corta una malla cerrada (en su propio espacio) por el plano pl y rellena la sección. Mira hacia −pl.normal (hacia la cámara).
function tapa(geo, pl, uvf) {
  const P = geo.attributes.position, I = geo.index ? geo.index.array : null, nI = I ? I.length : P.count;
  const n = pl.normal, c = pl.constant, nv = P.count, f = new Float64Array(nv), K = new Array(nv);
  for (let i = 0; i < nv; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    f[i] = n.x * x + n.y * y + n.z * z + c - 2e-7; if (f[i] === 0) f[i] = -1e-15;
    K[i] = Math.round(x * 2e6) + ',' + Math.round(y * 2e6) + ',' + Math.round(z * 2e6);
  }
  const PT = new Map(), AD = new Map();
  const corte = (a, b) => { const k = K[a] < K[b] ? K[a] + '|' + K[b] : K[b] + '|' + K[a];
    if (!PT.has(k)) { const t = f[a] / (f[a] - f[b]); PT.set(k, V(P.getX(a) + (P.getX(b) - P.getX(a)) * t, P.getY(a) + (P.getY(b) - P.getY(a)) * t, P.getZ(a) + (P.getZ(b) - P.getZ(a)) * t)); }
    return k; };
  const une = (a, b) => { let s = AD.get(a); if (!s) AD.set(a, s = new Set()); s.add(b); };
  for (let t = 0; t < nI; t += 3) {
    const v = I ? [I[t], I[t + 1], I[t + 2]] : [t, t + 1, t + 2], s = v.map(i => f[i] > 0);
    if (s[0] === s[1] && s[1] === s[2]) continue;
    const ks = [];
    for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3]; if (s[e] !== s[(e + 1) % 3] && K[a] !== K[b]) ks.push(corte(a, b)); }
    if (ks.length === 2 && ks[0] !== ks[1]) { une(ks[0], ks[1]); une(ks[1], ks[0]); }
  }
  const visto = new Set(), lazos = [];
  for (const k0 of AD.keys()) {
    if (visto.has(k0)) continue;
    const L = [k0]; visto.add(k0); let cur = k0, cerrado = false;
    for (;;) {
      let sig = null; for (const x of AD.get(cur)) if (!visto.has(x)) { sig = x; break; }
      if (sig === null) { cerrado = L.length > 2 && AD.get(cur).has(k0); break; }
      L.push(sig); visto.add(sig); cur = sig;
    }
    if (cerrado) lazos.push(L.map(k => PT.get(k)));
  }
  if (!lazos.length) return null;
  const e1 = (Math.abs(n.x) < 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(n).normalize(), e2 = n.clone().cross(e1), o = n.clone().multiplyScalar(-c);
  const L2 = lazos.map(L => { const A = []; for (const p of L) { const q = new THREE.Vector2(p.clone().sub(o).dot(e1), p.clone().sub(o).dot(e2)); if (!A.length || A[A.length - 1].distanceTo(q) > 1e-8) A.push(q); }
    if (A.length > 1 && A[0].distanceTo(A[A.length - 1]) < 1e-8) A.pop(); return A; }).filter(A => A.length > 2);
  const area = A => { let s = 0; for (let i = 0; i < A.length; i++) { const p = A[i], q = A[(i + 1) % A.length]; s += p.x * q.y - q.x * p.y; } return s / 2; };
  const dentro = (p, A) => { let r = false; for (let i = 0, j = A.length - 1; i < A.length; j = i++) { const a = A[i], b = A[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) r = !r; } return r; };
  const ar = L2.map(A => Math.abs(area(A))), prof = L2.map((A, i) => L2.reduce((s, B, j) => s + (j !== i && ar[j] > ar[i] && dentro(A[0], B) ? 1 : 0), 0));
  const pos = [], uv = [], nor = [];
  L2.forEach((A, i) => {
    if (prof[i] % 2) return;
    const H = L2.filter((B, j) => prof[j] === prof[i] + 1 && dentro(B[0], A)), todo = [...A, ...H.flat()];
    for (const [a, b, cc] of THREE.ShapeUtils.triangulateShape(A.slice(), H.map(h => h.slice()))) {
      const p = todo[a], q = todo[b], r = todo[cc], ccw = (q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y) > 0;
      for (const w of ccw ? [p, r, q] : [p, q, r]) {
        const P3 = o.clone().addScaledVector(e1, w.x).addScaledVector(e2, w.y);
        pos.push(P3.x, P3.y, P3.z); nor.push(-n.x, -n.y, -n.z); uv.push(...(uvf ? uvf(P3) : [w.x / 0.01, w.y / 0.01]));
      }
    }
  });
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// tubo de pared cerrada (fuera, dentro y los anillos de los extremos) por una curva → se puede cortar a lo largo
function tuboHueco(curva, segs, R, Ri, rs = 16) {
  const F = new THREE.TubeGeometry(curva, segs, R, rs, false), D = new THREE.TubeGeometry(curva, segs, Ri, rs, false);
  const di = D.index.array; for (let i = 0; i < di.length; i += 3) { const t = di[i + 1]; di[i + 1] = di[i + 2]; di[i + 2] = t; }
  const dn = D.attributes.normal; for (let i = 0; i < dn.count; i++) dn.setXYZ(i, -dn.getX(i), -dn.getY(i), -dn.getZ(i));
  const anillos = [0, segs].map(j => {
    const pos = [], nor = [], uv = [], idx = [], t = curva.getTangentAt(j / segs).multiplyScalar(j ? 1 : -1);
    for (let k = 0; k <= rs; k++) { const a = j * (rs + 1) + k; pos.push(F.attributes.position.getX(a), F.attributes.position.getY(a), F.attributes.position.getZ(a), D.attributes.position.getX(a), D.attributes.position.getY(a), D.attributes.position.getZ(a)); nor.push(t.x, t.y, t.z, t.x, t.y, t.z); uv.push(k / rs, 0, k / rs, 1); }
    for (let k = 0; k < rs; k++) { const a = 2 * k, b = 2 * k + 1, c = 2 * k + 2, d = 2 * k + 3; if (j) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  });
  return mergeGeometries([F, D, ...anillos]);
}
// recorrido de un tubo doblado: tramos rectos entre esquinas y arcos de radio Rb en cada esquina
function trazado(E, Rb, paso = 0.002) {
  const out = [E[0].clone()];
  for (let i = 1; i < E.length - 1; i++) {
    const a = E[i - 1], b = E[i], c = E[i + 1], d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize(), ang = Math.acos(cl(d1.dot(d2), -1, 1));
    if (ang < 1e-4) { out.push(b.clone()); continue; }
    const t = Rb * Math.tan(ang / 2), p1 = b.clone().addScaledVector(d1, -t), n1 = d2.clone().addScaledVector(d1, -d1.dot(d2)).normalize(), C = p1.clone().addScaledVector(n1, Rb);
    const m = Math.max(6, Math.ceil(ang * Rb / paso * 3));
    for (let j = 0; j <= m; j++) { const th = ang * j / m; out.push(C.clone().addScaledVector(n1, -Rb * Math.cos(th)).addScaledVector(d1, Rb * Math.sin(th))); }
  }
  out.push(E[E.length - 1].clone());
  const den = [out[0]];   // tramos rectos con puntos cada «paso» (la curva sigue exactamente)
  for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i], k = Math.ceil(a.distanceTo(b) / paso); for (let j = 1; j <= k; j++) den.push(a.clone().lerp(b, j / k)); }
  return den;
}
// sección de una chapa doblada: línea media por las esquinas E [[a, b]] con radio Rb, espesor t → contorno cerrado (Vector2)
function chapa(E, Rb, t, paso = 0.0008) {
  const Q = []; for (const p of trazado(E.map(([a, b]) => V(a, b, 0)), Rb, paso)) if (!Q.length || Q[Q.length - 1].distanceTo(p) > 1e-7) Q.push(p);
  const L = [], R = [];
  for (let i = 0; i < Q.length; i++) {
    const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], d = b.clone().sub(a).normalize(), nx = -d.y * t / 2, ny = d.x * t / 2;
    L.push(new THREE.Vector2(Q[i].x + nx, Q[i].y + ny)); R.push(new THREE.Vector2(Q[i].x - nx, Q[i].y - ny));
  }
  return [...L, ...R.reverse()];
}

// ------------------------------------------------------------------ texturas (procedurales, una vez)
let TX = null;
// MARCAS DE MECANIZADO a la escala en que se ven: no cada surco (0,4–0,6 mm), sino cómo brillan. Planeado con plato (radio R, avance f)
// en pasadas de ancho P: el brillo de cada punto depende de hacia dónde va el surco ahí (asin(dv/R)), así que salen bandas suaves a lo largo
// del avance y una costura entre pasadas; encima, un velo de grano. La textura cubre 1 UV = 0,1 m.
// o: rugosidad = r0 + rb·banda + rg·grano + re·costura; color = 1 − cb·(1 − banda) − cg·grano − ce·costura; k = fuerza del relieve fino.
function mecanizado(w, R, f, P, sem, o) {
  const N = w * w, B = new Float32Array(N), E = new Float32Array(N), A = new Float32Array(N), n = ruido(128, 128, 10, 4, sem);
  for (let y = 0; y < w; y++) {
    const v = y / w * 0.1, pas = Math.floor(v / P), dv = v - (pas + 0.5) * P, q = R - Math.sqrt(Math.max(0, R * R - dv * dv)), borde = sm(Math.abs(dv) / P, 0.46, 0.5);
    const b = 0.5 + 0.5 * Math.cos(2 * (Math.asin(cl(dv / R, -1, 1)) - (o.f0 ?? 0.4)));
    for (let x = 0; x < w; x++) {
      const k = (x / w * 0.1 + q) / f + pas * 0.37, i = y * w + x;
      B[i] = b; E[i] = borde; A[i] = 0.5 + 0.5 * Math.cos((k - Math.floor(k)) * 2 * PI);
    }
  }
  const gr = i => n[(((i / w) | 0) >> 3 & 127) * 128 + ((i % w) >> 3 & 127)];
  return { r: texDe(B, w, w, (b, i) => o.r0 + o.rb * b + o.rg * gr(i) + o.re * E[i]),
    c: texDe(B, w, w, (b, i) => 1 - o.cb * (1 - b) - o.cg * gr(i) - o.ce * E[i], true),
    n: normalMap(blur(A, w, w, 1), w, w, o.k) };
}
function texturas() {
  if (TX) return TX; TX = {};
  // caras del bloque (planeadas con un plato grande: arcos muy abiertos) y caras del corte (plato de Ø 90 mm en una sola pasada: sin costura a la vista)
  { const t = mecanizado(1024, 0.065, 0.0006, 0.2, 41, { r0: 0.32, rb: 0.08, rg: 0.04, re: 0, cb: 0.04, cg: 0.025, ce: 0, k: 0.35, f0: 0.5 }); TX.aluR = t.r; TX.aluC = t.c; TX.aluN = t.n; }
  { const t = mecanizado(1024, 0.045, 0.0005, 0.09, 43, { r0: 0.26, rb: 0.08, rg: 0.03, re: 0.03, cb: 0.04, cg: 0.02, ce: 0.015, k: 0.35, f0: 0.3 }); TX.corteR = t.r; TX.corteC = t.c; TX.corteN = t.n; }
  // plástico de la centralita: grano fino del molde
  { const n = ruido(256, 256, 1.3, 2, 51); TX.grano = normalMap(n, 256, 256, 1.4); }
  // lata del motor: rayas de la embutición a lo largo del eje (u = alrededor)
  { const w = 1024, H = 16, h = new Float32Array(w * H); let a = 0.5; for (let x = 0; x < w; x++) { a = 0.6 * a + 0.4 * rnd(x * 1.71 + 3); for (let y = 0; y < H; y++) h[y * w + x] = a * 0.6; } TX.lataN = normalMap(h, w, H, 0.9); }
  // hilo de cobre esmaltado de la bobina, visto en corte (8 × 8 hilos por baldosa)
  { const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s; const g = cv.getContext('2d'), d = s / 8;
    g.fillStyle = '#2b1a10'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = (i + 0.5 + (j % 2) * 0.08) * d, y = (j + 0.5) * d, k = rnd(i * 13 + j * 7);
      g.fillStyle = '#6e3518'; g.beginPath(); g.arc(x, y, d * 0.47, 0, 2 * PI); g.fill();
      g.fillStyle = `rgb(${200 + k * 25 | 0},${120 + k * 20 | 0},${72 + k * 12 | 0})`; g.beginPath(); g.arc(x, y, d * 0.40, 0, 2 * PI); g.fill(); }
    TX.cobre = new THREE.CanvasTexture(cv); TX.cobre.colorSpace = THREE.SRGBColorSpace; TX.cobre.wrapS = TX.cobre.wrapT = THREE.RepeatWrapping; TX.cobre.anisotropy = 8; TX.cobre.repeat.set(6, 6); }
  // suelo del estudio
  { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), rg = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    rg.addColorStop(0, '#0c0c0d'); rg.addColorStop(0.3, '#070707'); rg.addColorStop(1, '#000000'); g.fillStyle = rg; g.fillRect(0, 0, 512, 512);
    TX.suelo = new THREE.CanvasTexture(c); TX.suelo.colorSpace = THREE.SRGBColorSpace; }
  return TX;
}

// ------------------------------------------------------------------ materiales (todos los del módulo con el plano de recorte)
let M = null;
const TAPA_DE = new Map();
function materiales() {
  const T = texturas(), k = v => new THREE.Vector2(v, v), C = { clippingPlanes: [PLANO], clipShadows: true };
  const std = (o, clip = true) => new THREE.MeshStandardMaterial({ ...o, ...(clip ? C : {}) });
  const rep = (t, a) => { const c = t.clone(); c.repeat.set(a, a); c.needsUpdate = true; return c; };
  M = {};
  // (MeshStandard en todo: el Physical con anisotropía costaba ~2 s por fotograma en SwiftShader)
  M.alu = std({ color: 0xc2c5c9, map: T.aluC, metalness: 1, roughness: 1, roughnessMap: T.aluR, normalMap: T.aluN, normalScale: k(0.25) });
  M.aluArriba = std({ color: 0xc2c5c9, map: T.aluC, metalness: 1, roughness: 1, roughnessMap: T.aluR, normalMap: T.aluN, normalScale: k(0.25), alphaTest: 0.5, alphaToCoverage: true });
  M.aluCorte = {};
  for (const q of ['A', 'B']) M.aluCorte[q] = std({ color: 0xcdd0d3, map: T.corteC, metalness: 1, roughness: 1, roughnessMap: T.corteR, normalMap: T.corteN, normalScale: k(0.2), envMapIntensity: 0.62, alphaTest: 0.5, alphaToCoverage: true }, false);
  M.taladro = std({ color: 0x86898d, metalness: 1, roughness: 0.42, envMapIntensity: 0.45 });
  M.acero = std({ color: 0x9da1a5, metalness: 1, roughness: 0.28 });
  M.aceroC = std({ color: 0x8f959b, metalness: 1, roughness: 0.24 }, false);   // acero cortado: más oscuro y pulido que el aluminio, para que se distingan las piezas
  M.aceroOsc = std({ color: 0x5c5f63, metalness: 1, roughness: 0.42 });
  M.aceroOscC = std({ color: 0x8a8d90, metalness: 1, roughness: 0.38 }, false);
  M.zinc = std({ color: 0xbabdc0, metalness: 1, roughness: 0.27 });
  M.esparrago = std({ color: 0x46494d, metalness: 1, roughness: 0.5 });   // espárragos y casquillos de los tacos (fosfatados, oscuros)
  M.tubo = std({ color: 0xa7aaad, metalness: 1, roughness: 0.30 });
  M.tuboC = std({ color: 0xbfc2c4, metalness: 1, roughness: 0.28 }, false);
  M.ecu = std({ color: 0x161718, metalness: 0, roughness: 0.55, normalMap: rep(T.grano, 90), normalScale: k(0.35) });
  M.ecuIn = std({ color: 0x111213, metalness: 0, roughness: 0.75, envMapIntensity: 0.45, side: THREE.DoubleSide });
  M.ecuC = std({ color: 0x1d1e20, metalness: 0, roughness: 0.62 }, false);
  M.conector = std({ color: 0x121213, metalness: 0, roughness: 0.40 });
  M.pin = std({ color: 0xcfcdc5, metalness: 1, roughness: 0.30 });
  M.goma = std({ color: 0x0f0f0f, metalness: 0, roughness: 0.80 });
  M.gomaC = std({ color: 0x151515, metalness: 0, roughness: 0.85 }, false);
  M.soporte = std({ color: 0x141517, metalness: 0, roughness: 0.55 });   // cataforesis negra, semimate
  M.soporteC = std({ color: 0x8e9194, metalness: 1, roughness: 0.36 }, false);
  M.cobre = std({ color: 0x9a5a2e, metalness: 1, roughness: 0.34 });
  M.cobreC = std({ color: 0xffffff, map: T.cobre, metalness: 1, roughness: 0.30 }, false);
  M.bobina = std({ color: 0x2a241d, metalness: 0, roughness: 0.6 });
  M.bobinaC = std({ color: 0x332c24, metalness: 0, roughness: 0.6 }, false);
  M.pcb = std({ color: 0x15301f, metalness: 0, roughness: 0.45 });
  M.pcbC = std({ color: 0x2c3a2c, metalness: 0, roughness: 0.6 }, false);
  M.chip = std({ color: 0x0e0e0f, metalness: 0, roughness: 0.45 });
  M.lata = std({ color: 0x989ca1, metalness: 1, roughness: 0.38, normalMap: T.lataN, normalScale: k(0.5) });
  M.oscuro = std({ color: 0x060606, metalness: 0, roughness: 0.9 });
  // el líquido: filtro multiplicativo (destino × transmitancia); sin luz propia y sin transmission
  const tinte = o => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.CustomBlending,
    blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation, depthWrite: false, toneMapped: false, ...o });
  M.tinte = { A: tinte({}), B: tinte({}) };
  M.tinteT = tinte({ color: new THREE.Color().setRGB(...transm(0.0026)) });   // dentro del tubo (Ø 3,2 mm; la luz entra y vuelve: ≈ 2,6 mm de líquido)
  M.tinteAcu = tinte({});
  M.burbuja = new THREE.MeshStandardMaterial({ color: 0xffe8c0, metalness: 0, roughness: 0.55 });
  M.luzLiq = { A: null, B: null };
  M.luzT = new THREE.MeshBasicMaterial({ color: 0x3c220a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });   // la luz que dispersa el líquido del tubo
  for (const q of ['A', 'B']) M.luzLiq[q] = new THREE.MeshBasicMaterial({ color: LUZ_LIQ, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const [a, b] of [[M.acero, M.aceroC], [M.zinc, M.aceroC], [M.lata, M.aceroC], [M.aceroOsc, M.aceroOscC], [M.tubo, M.tuboC], [M.ecu, M.ecuC], [M.ecuIn, M.ecuC], [M.conector, M.ecuC],
    [M.goma, M.gomaC], [M.soporte, M.soporteC], [M.esparrago, M.aceroOscC], [M.cobre, M.cobreC], [M.bobina, M.bobinaC], [M.pcb, M.pcbC], [M.chip, M.ecuC], [M.pin, M.aceroC]]) TAPA_DE.set(a, b);
  return M;
}

// ------------------------------------------------------------------ registro de piezas (taladros, piezas que se cortan, visibilidad por plano)
const TALADROS = [], CORTABLES = [], VIS = [], TAPAS = [], LIQEXTRA = [], ENTEROS = [];   // LIQEXTRA: huecos con líquido que no son taladros del bloque
// ENTEROS: [malla, material, el mismo sin recorte]. En el plano B (bomba) el soporte y sus tacos no se cortan: hacen de peana del corte.
const SIN_CORTE = new Map();
// (el espárrago y el casquillo, que en B quedan a la vista por arriba, más mates: zincado sin pulir)
function entero(m) { const a = m.material; if (!SIN_CORTE.has(a)) { const b = a.clone(); b.clippingPlanes = null; if (b.metalness > 0.5) { b.roughness = 0.55; b.color.multiplyScalar(0.75); } SIN_CORTE.set(a, b); } ENTEROS.push([m, a, SIN_CORTE.get(a)]); return m; }
let MOD = null, G = null;
const ver = (o, v) => { VIS.push([o, v]); return o; };          // v = planos en los que se ve: 'S' (entero), 'A', 'B'
function grupo(padre, v) { const g = new THREE.Group(); padre.add(g); if (v) ver(g, v); return g; }
// taladro: perfil abierto [[r, s]] desde la boca (p0) hacia dentro (dir); seco = sin líquido; vis = planos donde se ve su pared
function taladro(p0, dir, perfil, o = {}) { TALADROS.push({ p0, dir: dir.clone().normalize(), perfil, seco: !!o.seco, vis: o.vis || 'AB', n: o.n || 40, liq: o.liq }); }
// pieza de revolución (perfil cerrado) colocada con su eje en dir desde p0; se corta en los planos «planos»
function solido(padre, perfil, mat, p0, dir, o = {}) {
  const g = orientar(rev(perfil, o.n ?? 48, o.ang ?? 0.6), p0, dir, o.giro || 0);
  return malla(padre, g, mat, o);
}
function malla(padre, g, mat, o = {}) {
  const m = new THREE.Mesh(g, mat); m.castShadow = o.sombra ?? true; m.receiveShadow = true; padre.add(m);
  if (o.corte !== false) CORTABLES.push({ m, mc: o.mc, planos: o.planos || 'AB', geo: o.geoCorte, desp: o.desp || 0 });
  return m;
}

// ------------------------------------------------------------------ EL BLOQUE de aluminio
let GEO_BLOQUE = null;
function bloque(P) {
  const { X, Y, Z, CH } = MB, pl = [[1, 0, 0, X], [-1, 0, 0, X], [0, 1, 0, Y], [0, -1, 0, Y], [0, 0, 1, Z], [0, 0, -1, Z]], L = [X, Y, Z];
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) for (const sa of [1, -1]) for (const sb of [1, -1]) { const n = [0, 0, 0]; n[a] = sa; n[b] = sb; pl.push([...n, L[a] + L[b] - CH]); }
  const D = { a: { pos: [], nor: [], uv: [], uv1: [] }, r: { pos: [], nor: [], uv: [] } };
  for (const c of poliedro(pl)) {
    const top = c.n.y > 0.999, d = top ? D.a : D.r, ax = Math.abs(c.n.x), ay = Math.abs(c.n.y), az = Math.abs(c.n.z);
    const uvf = ay >= ax && ay >= az ? p => [(p.x + 0.05) / 0.1, (p.z + 0.05) / 0.1] : ax >= az ? p => [(p.z + 0.05) / 0.1, (p.y + 0.05) / 0.1] : p => [(p.x + 0.05) / 0.1, (p.y + 0.05) / 0.1];
    for (let i = 1; i < c.pts.length - 1; i++) for (const p of [c.pts[0], c.pts[i], c.pts[i + 1]]) {
      d.pos.push(p.x, p.y, p.z); d.nor.push(c.n.x, c.n.y, c.n.z); d.uv.push(...uvf(p)); if (top) d.uv1.push((p.x + X) / (2 * X), (p.z + Z) / (2 * Z));
    }
  }
  const mk = d => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2)); if (d.uv1) g.setAttribute('uv1', new THREE.Float32BufferAttribute(d.uv1, 2)); return g; };
  malla(P, mk(D.a), M.aluArriba, { corte: false }); malla(P, mk(D.r), M.alu, { corte: false });
  GEO_BLOQUE = new THREE.BufferGeometry(); GEO_BLOQUE.setAttribute('position', new THREE.Float32BufferAttribute([...D.a.pos, ...D.r.pos], 3));
  // tapones a ras en las caras de los lados (los taladros que se hicieron desde fuera): anillo de la junta y la cara del tapón
  const dec = new THREE.MeshStandardMaterial({ color: 0x3c3e41, metalness: 1, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, clippingPlanes: [PLANO], clipShadows: true });
  const cara = new THREE.MeshStandardMaterial({ color: 0xb8bbbe, metalness: 1, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, clippingPlanes: [PLANO], clipShadows: true });
  for (const sg of [-1, 1]) for (const [y, z, r] of [[YP, ZB, 0.0050], [0.008, ZB, 0.0019], [0.016, -0.007, 0.0018]]) {
    if (sg > 0 && y === 0.016) continue;
    const q = new THREE.Quaternion().setFromUnitVectors(Z1, V(sg, 0, 0)), p = V(sg * (MB.X + 0.00002), y, z);
    const a = new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r * 1.12, 48), dec); a.position.copy(p); a.quaternion.copy(q); P.add(a);
    const b = new THREE.Mesh(r < 0.003 ? new THREE.SphereGeometry(r * 0.93, 24, 12, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 0.12) : new THREE.CircleGeometry(r * 0.93, 48), cara);
    b.position.copy(p); b.quaternion.copy(q); P.add(b);
  }
  // tapas de los acumuladores, abajo (taladros desde la cara de abajo)
  for (const sg of [-1, 1]) { const m = new THREE.Mesh(new THREE.RingGeometry(LPA.r * 1.03, LPA.r * 1.22, 48), dec); m.position.set(sg * 0.0345, -MB.Y - 0.00002, LPA.z); m.rotation.x = PI / 2; P.add(m); }
}

// ------------------------------------------------------------------ PUERTOS roscados, tuercas de abocardado y el abocardado del tubo
// k = 0: rueda (M10 × 1, tuerca de 11 mm); k = 1: cilindro maestro (M12 × 1, tuerca de 13 mm). s = profundidad desde la cara de arriba.
const PU = k => ({ rs: k ? 0.0092 : 0.0082, rM: k ? 0.0060 : 0.0050, rm: k ? 0.00535 : 0.00446, sR: k ? 0.0108 : 0.0100, sF: k ? 0.0104 : 0.0096, sA: k ? 0.0118 : 0.0112, rc: k ? 0.0020 : 0.0015, hex: k ? 0.00751 : 0.00635 });
function perfilPuerto(k) {
  const u = PU(k), rl = k ? 0.0052 : 0.0045;
  return [[u.rs, 0], [u.rs, 0.00035], [u.rM + 0.0009, 0.00035], [u.rM, 0.0012], ...rosca(u.rM, u.rm, 0.0012, u.sR).slice(1), [rl, u.sR + 0.0002], [rl, u.sA], [0.0036, u.sA], [u.rc, u.sA + 0.0016]];
}
const PUERTOS = [];
function puerto(P, x, z, k, vis, planos) {
  const u = PU(k), p0 = V(x, MB.Y, z), dir = V(0, -1, 0), g = grupo(P, vis);
  taladro(p0, dir, perfilPuerto(k), { vis: 'SAB', liq: [u.sA - 0.0005, 1] });
  // tuerca: hexágono (con un vértice en el plano de corte) y caña roscada
  const ri = TB.R + 0.00008, giro = planos === 'A' ? PI / 2 : 0;
  solido(g, [[ri, -0.0085], [u.hex * 0.87, -0.0085], [u.hex, -0.0079], [u.hex, -0.0011], [u.hex * 0.95, -0.0005], [ri, -0.0005]], M.zinc, p0, dir, { n: 6, giro, planos, ang: 0.5 });
  const rA = u.rM - 0.0001, rB = u.rm - 0.00006;
  solido(g, [[ri, -0.0005], [rA, -0.0005], [rA, 0.0012], ...rosca(rA, rB, 0.0012, u.sF - 0.0004).slice(1), [rB, u.sF], [ri, u.sF]], M.zinc, p0, dir, { planos });
  // abocardado ISO (bola) del tubo, apoyado en el asiento cónico del fondo
  const sF = u.sF;
  solido(g, [[TB.Ri, sF], [TB.R, sF], [0.0031, sF + 0.0006], [0.0034, sF + 0.0012], [0.0031, sF + 0.0018], [0.0023, sF + 0.0023], [TB.Ri, sF + 0.0023]], M.tubo, p0, dir, { planos });
  PUERTOS.push({ x, z, k, tope: V(x, MB.Y + 0.0085, z) });
  return g;
}

// ------------------------------------------------------------------ TUBOS de freno (acero de 4,75 mm), doblados con radio de 12–14 mm
const LINEAS = {};
function linea(P, nombre, E, Rb, cortado, vis) {
  const pts = trazado(E.map(e => V(...e)), Rb), curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = curva.getLength(), segs = Math.ceil(L / 0.0018);
  const g = grupo(P, vis);
  let m;
  if (cortado) {
    const geo = tuboHueco(curva, segs, TB.R, TB.Ri, 18);
    m = malla(g, geo, M.tubo, { planos: cortado });
    const liq = new THREE.TubeGeometry(curva, segs, TB.Ri * 0.985, 18, false);   // el líquido de dentro (solo para su corte)
    LINEAS[nombre] = { curva, L, liq, m };
  } else { m = malla(g, new THREE.TubeGeometry(curva, segs, TB.R, 16, false), M.tubo, { corte: false }); LINEAS[nombre] = { curva, L, m }; }
  return g;
}

// ------------------------------------------------------------------ VÁLVULAS de la rueda DEL. IZQ. (admisión arriba, escape abajo) y las 8 bobinas
const VAL = {};
// inducido + varilla con bola (cerrado: la bola en el asiento); bolsillo para el muelle
const ARM = (() => { const p = [[0.0012, -0.0128], [0.0029, -0.0128], [0.0029, -0.0020], [0.0006, -0.0016], [0.0006, 0.0189]];
  for (let i = 1; i <= 8; i++) { const a = -0.927 + (PI / 2 + 0.927) * i / 8; p.push([Math.max(0, 0.001 * Math.cos(a)), 0.0197 + 0.001 * Math.sin(a)]); }
  p.push([0, -0.0060], [0.0012, -0.0060]); return p; })();
function valvula(P, y, escape) {
  const p0 = V(XA, y, MB.Z), dir = V(0, 0, -1), g = grupo(P);
  taladro(p0, dir, [[0.0061, 0], [0.0061, 0.0035], [0.0051, 0.0040], [0.0051, 0.0165], [0.0041, 0.0170], [0.0041, 0.0220], [0, 0.0245]]);
  const ax = escape ? 0.005 : 0.0090;   // agujero del eje: el de escape baja al acumulador, el de admisión al canal del cilindro maestro
  taladro(V(XA, y, MB.Z - 0.0215), dir, [[0.0012, 0], [0.0012, ax], [0, ax + 0.0007]]);
  LIQEXTRA.push({ p0, dir, perfil: [[0.0031, -0.0178], [0.0031, 0.0005]], q: 'A' });   // dentro de la cúpula de la válvula también hay líquido
  solido(g, [[0.0016, -0.0012], [0.0031, -0.0012], [0.0031, 0.0], [0.0060, 0.0003], [0.0060, 0.0034], [0.0050, 0.0039], [0.0050, 0.0129], [0.0016, 0.0129]], M.acero, p0, dir);
  solido(g, [[0.0016, 0.0150], [0.0050, 0.0150], [0.0050, 0.0163], [0.0040, 0.0168], [0.0040, 0.0216], [0.0005, 0.0216], [0.0005, 0.0206], [0.0016, 0.0200]], M.acero, p0, dir);
  solido(g, [[0.0031, -0.0012], [0.0036, -0.0012], [0.0036, -0.0160], [0.0033, -0.0172], [0.0024, -0.0180], [0, -0.0183], [0, -0.0178], [0.0021, -0.0175], [0.0029, -0.0168], [0.0031, -0.0158]], M.acero, p0, dir);
  solido(g, [[0, -0.0177], [0.0020, -0.0174], [0.0028, -0.0167], [0.00305, -0.0157], [0.00305, -0.0141], [0, -0.0141]], M.aceroOsc, p0, dir);
  const ar = grupo(g); solido(ar, ARM, M.acero, p0, dir);
  // muelle entre el núcleo y el fondo del bolsillo del inducido (se encoge cuando el inducido sube)
  const L0 = 0.0081, mu = new THREE.Mesh(muelle(0.0008, 0.00018, L0, 6, 120), M.acero); mu.position.set(XA, y, MB.Z + 0.0141); mu.quaternion.setFromUnitVectors(Z1, dir); g.add(mu);
  CORTABLES.push({ m: mu, planos: 'A' });
  VAL[escape ? 'out' : 'in'] = { g, ar, mu, L0 };
}
function bobina(P, x, y, conPatillas) {
  const p0 = V(x, y, MB.Z), dir = V(0, 0, -1), g = grupo(P);
  solido(g, [[0.0039, -0.0172], [0.0082, -0.0172], [0.0082, -0.0168], [0.0043, -0.0168], [0.0043, -0.0030], [0.0082, -0.0030], [0.0082, -0.0026], [0.0039, -0.0026]], M.bobina, p0, dir, { n: 40 });
  solido(g, anillo(0.00432, 0.0080, -0.01678, -0.00302), M.cobre, p0, dir, { n: 40 });
  solido(g, anillo(0.0084, 0.0091, -0.0180, -0.0010), M.aceroOsc, p0, dir, { n: 40 });
  solido(g, anillo(0.0038, 0.00838, -0.0180, -0.0174), M.aceroOsc, p0, dir, { n: 40 });
  solido(g, anillo(0.0038, 0.00838, -0.0016, -0.0010), M.aceroOsc, p0, dir, { n: 40 });
  if (conPatillas) for (const dy of [-0.0062, 0.0062]) {   // patillas de la bobina a la placa
    const b = new THREE.BoxGeometry(0.0006, 0.0009, 0.0034); b.translate(x, y + dy, ECU.z1 - 0.0028); malla(g, b, M.pin, { planos: 'A' });
  }
}

// ------------------------------------------------------------------ ACUMULADOR de baja presión de la rueda DEL. IZQ. (taladro desde abajo)
const ACU = {};
const ACU_Y0 = -0.0255, ACU_CARRERA = 0.0062;   // fondo del pistón en reposo (arriba del todo) y lo que baja al llenarse
function acumulador(P) {
  const p0 = V(XA, -MB.Y, LPA.z), up = V(0, 1, 0), g = grupo(P);
  taladro(p0, up, [[0.0072, 0], [0.0072, 0.0025], [0.0065, 0.0028], [0.0065, 0.0225], [0, 0.0245]], { liq: [0.0205, 1] });
  solido(g, [[0.0006, 0.0001], [0.0071, 0.0001], [0.0072, 0.0004], [0.0072, 0.0025], [0.0006, 0.0025]], M.acero, p0, up);
  const pg = grupo(g), pp = V(XA, ACU_Y0, LPA.z);
  solido(pg, [[0.0040, 0], [0.0061, 0], [0.0063, 0.0004], [0.0063, 0.0016], [0.0056, 0.0016], [0.0056, 0.0032], [0.0063, 0.0032], [0.0063, 0.0056], [0.0060, 0.0060], [0, 0.0060], [0, 0.0030], [0.0040, 0.0030]], M.acero, pp, up);
  solido(pg, circulo(0.00578, 0.0024, 0.00072), M.goma, pp, up, { n: 40 });
  const L0 = ACU_Y0 + 0.0030 - (-MB.Y + 0.0025), mu = new THREE.Mesh(muelle(0.0033, 0.00045, L0, 5, 160), M.acero);
  mu.position.set(XA, -MB.Y + 0.0025, LPA.z); mu.quaternion.setFromUnitVectors(Z1, up); g.add(mu); CORTABLES.push({ m: mu, planos: 'A' });
  Object.assign(ACU, { pg, mu, L0 });
}

// ------------------------------------------------------------------ LA BOMBA: dos pistones a los lados de la excéntrica del motor
const BOM = { lado: {} };
function bomba(P) {
  const g = grupo(P);
  // cámara de la excéntrica (seca) desde la cara de atrás, con el rodamiento del eje
  taladro(V(0, YP, -MB.Z), V(0, 0, 1), [[0.0080, 0], [0.0080, 0.0060], [0.0090, 0.0062], [0.0090, 0.0180], [0, 0.0200]], { seco: true });
  solido(g, anillo(0.0066, 0.0080, 0.0002, 0.0058), M.acero, V(0, YP, -MB.Z), V(0, 0, 1));
  solido(g, anillo(0.0040, 0.0054, 0.0002, 0.0058), M.acero, V(0, YP, -MB.Z), V(0, 0, 1));
  { const bs = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; bs.push(new THREE.SphereGeometry(0.00072, 14, 10).translate(Math.cos(a) * 0.0060, YP + Math.sin(a) * 0.0060, -MB.Z + 0.003)); } malla(g, mergeGeometries(bs), M.acero); }
  // eje y excéntrica (giran con el motor): eje Ø 8 y muñón Ø 10 descentrado e
  const ex = grupo(g); ex.position.set(0, YP, 0);
  solido(ex, [[0, -0.040], [0.0040, -0.040], [0.0040, -0.0149], [0, -0.0149]], M.acero, V(0, 0, 0), Z1);
  solido(ex, [[0, -0.0145], [0.0047, -0.0145], [0.0050, -0.0142], [0.0050, -0.0058], [0.0047, -0.0055], [0, -0.0055]], M.acero, V(EXC.e, 0, 0), Z1, { n: 56 });
  // rodamiento de agujas: aro exterior (no gira: lo sujetan los pistones) y 14 agujas que ruedan
  const ani = grupo(g);
  solido(ani, anillo(0.00646, EXC.Rb, -0.0146, -0.0054), M.acero, V(0, 0, 0), Z1, { n: 64 });
  const ag = grupo(ani), ags = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; ags.push(new THREE.CylinderGeometry(0.00071, 0.00071, 0.0084, 16).rotateX(PI / 2).translate(Math.cos(a) * 0.00573, Math.sin(a) * 0.00573, -0.010)); }
  malla(ag, mergeGeometries(ags), M.acero);
  Object.assign(BOM, { ex, ani, ag });
  for (const sg of [-1, 1]) {
    const L = {}, cara = V(sg * MB.X, YP, ZB), dentro = V(-sg, 0, 0);
    taladro(cara, dentro, [[0.0050, 0], [0.0050, 0.0080], [0.0040, 0.0082], [0.0040, 0.0190], [0.0033, 0.0192], [0.0033, 0.0280], [0.00305, 0.0282], [0.00305, 0.0410]], { liq: [0, 0.031] });
    solido(g, [[0, 0.0012], [0.0030, 0.0012], [0.0033, 0.0003], [0.0049, 0.0003], [0.0050, 0.0007], [0.0050, 0.0078], [0, 0.0078]], M.acero, cara, dentro);      // tapón
    solido(g, [[0.0008, 0.0178], [0.0040, 0.0178], [0.0040, 0.0190], [0.0033, 0.0192], [0.0033, 0.0200], [0.0008, 0.0200]], M.acero, cara, dentro);              // asiento de admisión
    solido(g, bola(0.0011, 0.02076), M.acero, cara, dentro, { n: 32 });
    // pistón (en reposo = excéntrica en θ = 0) con su retén
    const tip = sg < 0 ? EXC.e - EXC.Rb : EXC.e + EXC.Rb, pg = grupo(g), pp = V(tip, YP, ZB), fuera = V(sg, 0, 0);
    solido(pg, [[0, 0], [0.0026, 0], [0.0030, 0.0004], [0.0030, 0.0030], [0.0026, 0.0033], [0.0026, 0.0043], [0.0030, 0.0046], [0.0030, 0.0156], [0.0027, 0.0160], [0, 0.0160]], M.acero, pp, fuera);
    solido(pg, anillo(0.0026, 0.00303, 0.0033, 0.0043), M.goma, pp, fuera, { n: 40 });
    // muelle de retorno: del asiento al pistón
    const sAs = 0.0200, L0 = 0.0082, mu = new THREE.Mesh(muelle(0.0024, 0.00032, L0, 4.5, 140), M.acero);
    mu.position.copy(cara).addScaledVector(dentro, sAs); mu.quaternion.setFromUnitVectors(Z1, dentro); g.add(mu); CORTABLES.push({ m: mu, planos: 'AB' });
    // salida: taladro vertical desde arriba (cerrado con una bola a presión) con la válvula de bola de salida, y el canal hacia el cilindro maestro
    const xs = sg * 0.026, ps = V(xs, MB.Y, ZB), abajo = V(0, -1, 0);
    taladro(ps, abajo, [[0.0016, 0], [0.0016, 0.0036], [0.0012, 0.0038], [0.0012, 0.0495], [0.0021, 0.0497], [0.0021, 0.0555], [0.0010, 0.0562], [0.0010, 0.0572]], { vis: 'SAB', liq: [0.0038, 1] });
    solido(g, bola(0.0016, 0.0019), M.acero, ps, abajo, { n: 32 });
    const bg = grupo(g); solido(bg, bola(0.0014, 0.0552), M.acero, ps, abajo, { n: 32 });
    const mb = new THREE.Mesh(muelle(0.0011, 0.00022, 0.0039, 4, 100), M.acero); mb.position.set(xs, MB.Y - 0.0499, ZB); mb.quaternion.setFromUnitVectors(Z1, abajo); g.add(mb); CORTABLES.push({ m: mb, planos: 'AB' });
    taladro(V(sg * MB.X, 0.008, ZB), dentro, [[0.0019, 0], [0.0019, 0.0034], [0.0015, 0.0036], [0.0015, 0.0280], [0, 0.0289]], { liq: [0.0035, 1] });
    solido(g, bola(0.0019, 0.0021), M.acero, V(sg * MB.X, 0.008, ZB), dentro, { n: 32 });
    taladro(V(sg * XM, MB.Y - PU(1).sA - 0.0016, ZB), abajo, [[0.0020, 0], [0.0020, 0.0177], [0, 0.0189]]);
    Object.assign(L, { pg, mu, L0, sAs, cara, dentro, bg, mb, tip });
    BOM.lado[sg] = L;
  }
  // canal de aspiración: del acumulador DEL. IZQ. a la cámara de admisión de la bomba (se ve en el corte A)
  taladro(V(XA, -0.0180, -0.0015), V(0, 0, -1), [[0.0011, 0], [0.0011, 0.0072]]);
  // canales de la rueda DEL. IZQ.: del puerto a la válvula de admisión, de ahí a la de escape; de la de escape al acumulador; y el del cilindro maestro
  taladro(V(XA, MB.Y - PU(0).sA - 0.0016, ZR), V(0, -1, 0), [[0.0015, 0], [0.0015, MB.Y - PU(0).sA - 0.0016 - (YIN + 0.0051) + 0.0006]]);
  taladro(V(XA, YIN - 0.0051 + 0.0006, ZR), V(0, -1, 0), [[0.0015, 0], [0.0015, (YIN - 0.0051) - (YOUT + 0.0051) + 0.0012]]);
  taladro(V(XA, YOUT, -0.003), V(0, -1, 0), [[0.0012, -0.0012], [0.0012, 0.0105]]);
  taladro(V(-MB.X, 0.016, -0.007), V(1, 0, 0), [[0.0018, 0], [0.0018, 0.0030], [0.0015, 0.0032], [0.0015, 0.0285], [0, 0.0294]]);
}

// ------------------------------------------------------------------ EL MOTOR de la bomba (lata de acero zincado en la cara de atrás)
function motor(P) {
  const g = grupo(P), z0 = -MB.Z - 0.0005, dir = V(0, 0, -1), c = V(0, YP, z0);
  // brida de chapa con dos orejas atornilladas
  const br = []; for (let i = 0; i < 160; i++) { const a = i / 160 * 2 * PI, r = 0.0235 + 0.0058 * Math.pow(Math.max(0, Math.cos(a - PI / 6)), 14) + 0.0058 * Math.pow(Math.max(0, Math.cos(a - PI / 6 - PI)), 14); br.push(new THREE.Vector2(Math.cos(a) * r, YP + Math.sin(a) * r)); }
  const gb = extr(() => ({ c: br }), z0 - 0.0020, z0, 0.0004, 3); malla(g, gb, M.zinc, { corte: false });
  for (const a of [PI / 6, PI / 6 + PI]) {
    const p = V(Math.cos(a) * 0.0272, YP + Math.sin(a) * 0.0272, z0 - 0.002);
    solido(g, [[0, 0], [0.0036, 0], [0.0036, 0.0008], [0.0031, 0.0016], [0.0018, 0.0019], [0, 0.0019]], M.zinc, p, dir, { corte: false, n: 40 });
    const tx = []; for (let i = 0; i < 12; i++) { const b = i / 12 * 2 * PI, r = i % 2 ? 0.0009 : 0.0014; tx.push(new THREE.Vector2(Math.cos(b) * r, Math.sin(b) * r)); }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(tx)), M.oscuro); m.position.copy(p).add(V(0, 0, -0.00191)); m.rotation.y = PI; g.add(m);
  }
  // lata con el borde engatillado a la brida, esquina redondeada, tapa y el tetón del cojinete
  const pf = [[0, 0.0], [0.0222, 0.0], [0.0222, 0.0014], [0.0215, 0.0019]];
  for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; pf.push([0.0185 + 0.0030 * Math.cos(a), 0.0300 + 0.0030 * Math.sin(a)]); }
  pf.push([0.0072, 0.0330], [0.0068, 0.0336], [0.0061, 0.0352], [0.0050, 0.0356], [0, 0.0357]);
  const lata = rev(pf, 96, 0.5); orientar(lata, V(0, YP, z0 - 0.0020), dir); malla(g, lata, M.lata, { corte: false });
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, b = new THREE.BoxGeometry(0.0045, 0.0012, 0.0032); b.translate(0, 0.0224, 0); b.rotateZ(a - PI / 2); b.translate(0, YP, z0 - 0.0026); malla(g, b, M.zinc, { corte: false }); }
}

// ------------------------------------------------------------------ LA CENTRALITA: caja de plástico negro con tapa, respiradero y el conector
function centralita(P) {
  const E = ECU, g = grupo(P, 'SA'), dentro = grupo(g, 'A');
  const caja = extr(d => ({ c: rr(-E.X + d, E.y0 + d, E.X - d, E.y1 - d, E.rc - d), h: [rr(-E.X + E.e - d, E.y0 + E.e - d, E.X - E.e + d, E.y1 - E.e + d, E.rc - E.e + d)] }), E.z0, E.z1, 0.0010, 4);
  malla(g, caja, M.ecu, { planos: 'A' });
  const tapaE = extr(d => ({ c: rr(-E.X + 0.0006 + d, E.y0 + 0.0006 + d, E.X - 0.0006 - d, E.y1 - 0.0006 - d, E.rc - 0.0006 - d) }), E.z1, E.z2, 0.0009, 4);
  malla(g, tapaE, M.ecu, { planos: 'A' });
  const panel = extr(d => ({ c: rr(-E.X + 0.009 + d, E.y0 + 0.009 + d, E.X - 0.009 - d, E.y1 - 0.009 - d, 0.004 - d) }), E.z2 - 0.0004, E.z2 + 0.0005, 0.00035, 3);
  malla(g, panel, M.ecu, { planos: 'A' });
  // respiradero con su membrana
  solido(g,[[0, 0], [0.0042, 0], [0.0042, 0.0010], [0.0038, 0.0014], [0, 0.0014]], M.ecu, V(-0.040, 0.028, E.z2 - 0.0002), Z1, { corte: false });
  { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0031, 40), M.oscuro); m.position.set(-0.040, 0.028, E.z2 + 0.00125); g.add(m); }
  // junta entre la caja y el bloque
  malla(g, extr(d => ({ c: rr(-MB.X + 0.0015 + d, -MB.Y + 0.0015 + d, MB.X - 0.0015 - d, MB.Y - 0.0015 - d, 0.003 - d), h: [rr(-MB.X + 0.0035 - d, -MB.Y + 0.0035 - d, MB.X - 0.0035 + d, MB.Y - 0.0035 + d, 0.002 + d)] }), MB.Z - 0.0001, E.z0 + 0.0001, 0), M.goma, { planos: 'A' });
  // CONECTOR (sale por +x): base, funda con su cerradura y 3 filas de patillas + 2 de potencia
  const cy = -0.001, cz = (E.z0 + E.z2) / 2, cn = grupo(g);
  const enX = (geo, x0) => { geo.rotateY(PI / 2); geo.translate(x0, cy, cz); return geo; };   // extrusión en z local → +x del mundo
  malla(cn, enX(extr(d => ({ c: rr(-0.0125 + d, -0.0265 + d, 0.0125 - d, 0.0265 - d, 0.004 - d) }), 0, 0.0028, 0.0006, 3), E.X - 0.0006), M.conector, { corte: false });
  malla(cn, enX(extr(d => ({ c: rr(-0.0095 + d, -0.0235 + d, 0.0095 - d, 0.0235 - d, 0.003 - d), h: [rr(-0.0081 - d, -0.0221 - d, 0.0081 + d, 0.0221 + d, 0.0018 + d)] }), 0, 0.0190, 0.0005, 3), E.X + 0.0022), M.conector, { corte: false });
  malla(cn, enX(extr(d => ({ c: rr(-0.0085 + d, -0.0225 + d, 0.0085 - d, 0.0225 - d, 0.002 - d) }), 0, 0.0012, 0), E.X + 0.0022), M.oscuro, { corte: false });
  malla(cn, enX(extr(d => ({ c: rr(-0.0030 + d, 0.0228 + d, 0.0030 - d, 0.0262 - d, 0.0008) }), 0, 0.012, 0.0004, 2), E.X + 0.0100), M.conector, { corte: false });   // cerradura
  { const ps = [];
    for (let f = 0; f < 3; f++) for (let i = 0; i < 11; i++) ps.push(new THREE.BoxGeometry(0.0074, 0.00064, 0.00064).translate(E.X + 0.0034 + 0.0037, cy - 0.0150 + i * 0.0030 + (f % 2) * 0.0015, cz - 0.0046 + f * 0.0046));
    for (const dz of [-0.0040, 0.0040]) ps.push(new THREE.BoxGeometry(0.0080, 0.0028, 0.0008).translate(E.X + 0.0034 + 0.0040, cy + 0.0185, cz + dz));
    malla(cn, mergeGeometries(ps), M.pin, { corte: false }); }
  // DENTRO (solo se ve en el corte A): placa, componentes, y las 8 bobinas sobre las válvulas
  malla(dentro, new THREE.BoxGeometry(0.104, 0.080, 0.0016).translate(0, -0.001, E.z1 - 0.0016 - 0.0004), M.pcb, { planos: 'A' });
  for (const [x, y, w, h] of [[XA, 0.031, 0.010, 0.008], [-0.012, 0.032, 0.008, 0.006], [0.020, 0.030, 0.012, 0.010], [XA, -0.031, 0.007, 0.006], [0.010, -0.032, 0.006, 0.005]])
    malla(dentro, new THREE.BoxGeometry(w, h, 0.0012).translate(x, y, E.z1 - 0.0004 + 0.0006 - 0.0002), M.chip, { planos: 'A' });
  for (const [x, y] of [[-0.046, 0.004], [-0.046, -0.010], [0.044, 0.018], [0.044, -0.020]]) solido(dentro, [[0, 0], [0.0016, 0], [0.0016, 0.0030], [0, 0.0030]], M.chip, V(x, y, E.z1 - 0.0004), Z1, { n: 24 });
  for (const x of Object.values(XR)) for (const y of [YIN, YOUT]) bobina(dentro, x, y, x === XA);
  return g;
}

// ------------------------------------------------------------------ SOPORTE de chapa (negro) con tres tacos de goma
// Perfil de sombrero (chapa de 2 mm con pintura negra de cataforesis): placa arriba con los 3 agujeros de los tacos, dos alas dobladas hacia
// abajo y dos patas hacia fuera que apoyan en el suelo (donde iría atornillado a la carrocería).
function soporte(P) {
  const g = grupo(P), tacos = [[-0.025, ZB], [0.025, ZB], [0, 0.014]], t = 0.002, yP = -0.053, yS = -H0 + t / 2, Rb = 0.003, xL = 0.056;
  const zF = 0.027, zT = -0.034, za = zT + Rb, zb = zF - Rb;   // esquinas de los dobleces y dónde empiezan
  // la placa (lo plano, entre los dos dobleces), con los agujeros de los tacos
  const sh = new THREE.Shape([new THREE.Vector2(-xL, za), new THREE.Vector2(xL, za), new THREE.Vector2(xL, zb), new THREE.Vector2(-xL, zb)]);
  for (const [x, z] of tacos) { const p = []; for (let i = 0; i < 40; i++) { const a = -i / 40 * 2 * PI; p.push(new THREE.Vector2(x + Math.cos(a) * 0.0052, z + Math.sin(a) * 0.0052)); } sh.holes.push(new THREE.Path(p)); }
  const placa = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 });
  placa.rotateX(PI / 2); placa.translate(0, yP + t / 2, 0); entero(malla(g, pliegue(placa, 0.6), M.soporte, { planos: 'A' }));
  // alas y patas: la sección (z, y) extruida a lo largo de x; (a, b, c) → (xL − c, b, a) es un giro (no invierte las caras)
  for (const E of [[[zb, yP], [zF, yP], [zF, yS], [zF + 0.013, yS]], [[za, yP], [zT, yP], [zT, yS], [zT - 0.013, yS]]]) {
    const ge = new THREE.ExtrudeGeometry(new THREE.Shape(chapa(E, Rb, t)), { depth: 2 * xL, bevelEnabled: false, curveSegments: 1 });
    const pos = ge.attributes.position; for (let i = 0; i < pos.count; i++) { const a = pos.getX(i), b = pos.getY(i), c = pos.getZ(i); pos.setXYZ(i, xL - c, b, a); }
    entero(malla(g, pliegue(ge, 0.5), M.soporte, { planos: 'A' }));
  }
  for (const [x, z] of tacos) {   // taco de goma (con la cintura en el agujero de la chapa), casquillo, espárrago y tuerca
    const p0 = V(x, -0.057, z), up = V(0, 1, 0), o = { planos: 'A' };
    entero(solido(g, [[0.0030, 0], [0.0064, 0], [0.0068, 0.0006], [0.0068, 0.0026], [0.0050, 0.0030], [0.0050, 0.0050], [0.0074, 0.0052], [0.0078, 0.0060], [0.0078, 0.0158], [0.0074, 0.0166], [0.0060, 0.0170], [0.0030, 0.0170]], M.goma, p0, up, o));
    entero(solido(g, anillo(0.0025, 0.0030, 0, 0.0170), M.esparrago, p0, up, { ...o, n: 32 }));
    entero(solido(g, anillo(0.0, 0.0025, -0.0035, 0.0170), M.esparrago, p0, up, { ...o, n: 32 }));
    entero(solido(g, [[0.0025, -0.0045], [0.0052, -0.0045], [0.0052, -0.0003], [0.0025, -0.0003]], M.zinc, p0, up, { ...o, n: 6 }));
  }
}

// ------------------------------------------------------------------ MÁSCARAS del corte: agujeros de los taladros (tapa del bloque) y líquido
function mascaras() {
  const T = {};
  for (const q of ['A', 'B']) {
    const Lz = LIENZO[q], W = Math.round((Lz.u1 - Lz.u0) * PXM), H = Math.round((Lz.v1 - Lz.v0) * PXM), n = CORTE[q].n, c = CORTE[q].c;
    const px = p => [(p[Lz.u] - Lz.u0) * PXM, (1 - (p[Lz.v] - Lz.v0) / (Lz.v1 - Lz.v0)) * H];
    const lienzo = (fondo) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = fondo; g.fillRect(0, 0, W, H); return { cv, g }; };
    const A = lienzo('#fff');
    const dibuja =(g, t, s0 = -1, s1 = 1) => {
      const d0 = n.dot(t.p0) + c, nd = n.dot(t.dir);
      if (Math.abs(nd) < 1e-6) {          // eje paralelo al plano: polígono (medio ancho = cuerda a la distancia d0)
        const rmax = Math.max(...t.perfil.map(p => p[0])); if (Math.abs(d0) >= rmax) return;
        const e = n.clone().cross(t.dir).normalize(), lado = sg => t.perfil.filter(p => p[1] >= s0 - 1e-9 && p[1] <= s1 + 1e-9).map(([r, s]) => t.p0.clone().addScaledVector(t.dir, s).addScaledVector(e, sg * Math.sqrt(Math.max(0, r * r - d0 * d0))));
        const pts = [...lado(1), ...lado(-1).reverse()]; if (pts.length < 3) return;
        g.beginPath(); pts.forEach((p, i) => { const [x, y] = px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill();
      } else if (Math.abs(nd) > 0.999) {   // eje perpendicular: círculo
        const s = -d0 / nd; if (s < s0 || s > s1) return; let r = 0;
        for (let i = 0; i < t.perfil.length - 1; i++) { const [ra, sa] = t.perfil[i], [rb, sb] = t.perfil[i + 1]; if (s >= Math.min(sa, sb) && s <= Math.max(sa, sb)) r = Math.max(r, sb === sa ? Math.max(ra, rb) : lerp(ra, rb, (s - sa) / (sb - sa))); }
        if (r <= 0) return; const [x, y] = px(t.p0.clone().addScaledVector(t.dir, s));
        g.beginPath(); g.arc(x, y, r * PXM, 0, 2 * PI); g.fill();
      }
    };
    A.g.fillStyle = '#000'; for (const t of TALADROS) dibuja(A.g, t, -1, 1);
    // líquido: espesor de líquido que hay detrás de cada punto del corte (en un canal cortado por su eje, √(r² − w²) + d0; en un taladro
    // que se aleja de la cámara, su largo) → opacidad del filtro ámbar. El acumulador, por debajo del pistón, está seco (lo llena una hoja aparte).
    const D = new Float32Array(W * H);
    for (const t of [...TALADROS.filter(t => !t.seco), ...LIQEXTRA.filter(t => t.q.includes(q))]) {
      const d0 = n.dot(t.p0) + c, nd = n.dot(t.dir), [s0, s1] = t.liq || [-1, 1];
      const ss = t.perfil.map(p => p[1]), sMin = Math.max(s0, Math.min(...ss)), sMax = Math.min(s1, Math.max(...ss)); if (sMax <= sMin) continue;
      const NS = Math.ceil((sMax - sMin) / 2e-5) + 1, RS = new Float32Array(NS);
      for (let k = 0; k < NS; k++) {
        const s = sMin + (sMax - sMin) * k / (NS - 1); let r = 0;
        for (let i = 0; i < t.perfil.length - 1; i++) { const [ra, sa] = t.perfil[i], [rb, sb] = t.perfil[i + 1]; if (s >= Math.min(sa, sb) - 1e-9 && s <= Math.max(sa, sb) + 1e-9) r = Math.max(r, Math.abs(sb - sa) < 1e-12 ? Math.max(ra, rb) : lerp(ra, rb, (s - sa) / (sb - sa))); }
        RS[k] = r;
      }
      const rAt = s => RS[Math.round((s - sMin) / (sMax - sMin) * (NS - 1))];
      const pu = t.p0[Lz.u], pv = t.p0[Lz.v], du = t.dir[Lz.u], dv = t.dir[Lz.v], rmax = Math.max(...RS);
      let caja, f;
      if (Math.abs(nd) < 1e-6) {
        if (Math.abs(d0) >= rmax) continue;
        const e0 = [pu + du * sMin, pv + dv * sMin], e1 = [pu + du * sMax, pv + dv * sMax];
        caja = [Math.min(e0[0], e1[0]) - rmax, Math.max(e0[0], e1[0]) + rmax, Math.min(e0[1], e1[1]) - rmax, Math.max(e0[1], e1[1]) + rmax];
        f = (u, v) => { const a = u - pu, b = v - pv, s = a * du + b * dv; if (s < sMin || s > sMax) return 0; const w = b * du - a * dv, r = rAt(s), h2 = r * r - w * w; return h2 <= d0 * d0 ? 0 : Math.sqrt(h2) + d0; };
      } else if (Math.abs(nd) > 0.999) {
        const sp = -d0 / nd; if (sp < sMin || sp > sMax) continue;
        const r = rAt(sp), largo = nd > 0 ? sMax - sp : sp - sMin, cu = pu + du * sp, cv = pv + dv * sp;
        caja = [cu - r, cu + r, cv - r, cv + r];
        f = (u, v) => (u - cu) * (u - cu) + (v - cv) * (v - cv) < r * r ? largo : 0;
      } else continue;
      const i0 = Math.max(0, Math.floor((caja[0] - Lz.u0) * PXM)), i1 = Math.min(W - 1, Math.ceil((caja[1] - Lz.u0) * PXM));
      const j0 = Math.max(0, Math.floor((Lz.v1 - caja[3]) * PXM)), j1 = Math.min(H - 1, Math.ceil((Lz.v1 - caja[2]) * PXM));
      for (let j = j0; j <= j1; j++) { const v = Lz.v1 - (j + 0.5) / PXM; for (let i = i0; i <= i1; i++) { const e = f(Lz.u0 + (i + 0.5) / PXM, v); if (e > D[j * W + i]) D[j * W + i] = e; } }
    }
    const F = lienzo('#000'), FT = lienzo('#fff'), im = F.g.createImageData(W, H), it = FT.g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const e = D[i], a = e > 0 ? (1 - Math.exp(-KLIQ * e)) * 255 : 0, t = transm(e);
      im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = a; im.data[4 * i + 3] = 255;
      it.data[4 * i] = t[0] * 255; it.data[4 * i + 1] = t[1] * 255; it.data[4 * i + 2] = t[2] * 255; it.data[4 * i + 3] = 255;
    }
    F.g.putImageData(im, 0, 0); FT.g.putImageData(it, 0, 0);
    const tex = cv => { const t = new THREE.CanvasTexture(cv); t.channel = 1; t.anisotropy = 4; t.generateMipmaps = true; return t; };
    T[q] = { hueco: tex(A.cv), liq: tex(F.cv), trans: tex(FT.cv) };
  }
  // cara de arriba del bloque: los 6 puertos y las 2 bolas a presión
  { const W = 2048, H = Math.round(2048 * MB.Z / MB.X), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000';
    const px = (x, z) => [(x + MB.X) / (2 * MB.X) * W, (1 - (z + MB.Z) / (2 * MB.Z)) * H];
    for (const p of PUERTOS) { const [x, y] = px(p.x, p.z); g.beginPath(); g.arc(x, y, PU(p.k).rs / (2 * MB.X) * W, 0, 2 * PI); g.fill(); }
    for (const sg of [-1, 1]) { const [x, y] = px(sg * 0.026, ZB); g.beginPath(); g.arc(x, y, 0.0016 / (2 * MB.X) * W, 0, 2 * PI); g.fill(); }
    T.arriba = new THREE.CanvasTexture(cv); T.arriba.channel = 1; T.arriba.anisotropy = 8; }
  return T;
}

// ------------------------------------------------------------------ líquido de frenos y burbujas
const LIQ = {};
const NB = 150;
function liquido(P, T) {
  for (const q of ['A', 'B']) {
    const Lz = LIENZO[q], n = CORTE[q].n, c = CORTE[q].c, d = 0.00016;   // la hoja, 0,16 mm por detrás del plano
    const pos = [], uv1 = [];
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const u = lerp(Lz.u0, Lz.u1, a), v = lerp(Lz.v0, Lz.v1, b), p = V(0, 0, 0); p[Lz.u] = u; p[Lz.v] = v; p.addScaledVector(n, -(n.dot(p) + c) + d);
      pos.push(p.x, p.y, p.z); uv1.push(a, b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv1, 2));
    g.computeVertexNormals(); if (g.attributes.normal.getX(0) * -n.x + g.attributes.normal.getY(0) * -n.y + g.attributes.normal.getZ(0) * -n.z < 0) { const p = g.attributes.position; for (let i = 0; i < 6; i += 3) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t); } g.computeVertexNormals(); }
    M.tinte[q].map = T[q].trans; M.tinte[q].needsUpdate = true; M.luzLiq[q].alphaMap = T[q].liq; M.luzLiq[q].needsUpdate = true;
    const m = new THREE.Mesh(g, M.tinte[q]); m.renderOrder = 2; P.add(m); ver(m, q); LIQ[q] = m;
    const m2 = new THREE.Mesh(g, M.luzLiq[q]); m2.renderOrder = 3; P.add(m2); ver(m2, q);
  }
  // el líquido que entra en el acumulador (encima del pistón): una hoja que crece hacia abajo; su espesor, el de un cilindro cortado por el eje
  { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 2; const g2 = cv.getContext('2d'), im = g2.createImageData(64, 2);
    for (let i = 0; i < 128; i++) { const w = ((i % 64) + 0.5) / 32 - 1, t = transm(LPA.r * Math.sqrt(Math.max(0, 1 - w * w))); for (let c = 0; c < 3; c++) im.data[4 * i + c] = t[c] * 255; im.data[4 * i + 3] = 255; }
    g2.putImageData(im, 0, 0); M.tinteAcu.map = new THREE.CanvasTexture(cv);
    const g = new THREE.PlaneGeometry(2 * LPA.r, 1).translate(0, -0.5, 0).rotateY(-PI / 2).translate(XA + 0.00016, 0, LPA.z);
    const m = new THREE.Mesh(g, M.tinteAcu); m.renderOrder = 2; P.add(m); ver(m, 'A'); LIQ.acu = m; }
  // partículas diminutas que arrastra el líquido (se ven moverse por los canales cortados)
  const bu = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), M.burbuja, NB); bu.frustumCulled = false; bu.castShadow = false; P.add(bu); LIQ.bu = bu;
  const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < NB; i++) bu.setMatrixAt(i, z);
}

// ------------------------------------------------------------------ TAPAS de todas las piezas cortables (una vez, con todo en reposo)
function hacerTapas(T) {
  MOD.updateMatrixWorld(true);
  const inv = MOD.matrixWorld.clone().invert();
  for (const q of ['A', 'B']) {   // la del bloque: su sección con los taladros como agujeros
    const Lz = LIENZO[q], gb = tapa(GEO_BLOQUE, new THREE.Plane(CORTE[q].n.clone(), CORTE[q].c), p => [(p[Lz.u] + 0.05) / 0.1, (p[Lz.v] + 0.05) / 0.1]);
    const uv1 = []; const pp = gb.attributes.position; for (let i = 0; i < pp.count; i++) { const p = V(pp.getX(i), pp.getY(i), pp.getZ(i)); uv1.push((p[Lz.u] - Lz.u0) / (Lz.u1 - Lz.u0), (p[Lz.v] - Lz.v0) / (Lz.v1 - Lz.v0)); }
    gb.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
    M.aluCorte[q].alphaMap = T[q].hueco; M.aluCorte[q].needsUpdate = true;
    // (las tapas no reciben sombra: todo lo que podría hacérsela está delante del corte, recortado; así cada fotograma cuesta ~10 % menos)
    const m = new THREE.Mesh(gb, M.aluCorte[q]); m.userData.corte = q; m.visible = false; MOD.add(m); TAPAS.push(m);
  }
  for (const { m, mc, planos } of CORTABLES) for (const q of planos) {
    const rel = inv.clone().multiply(m.matrixWorld), pl = new THREE.Plane(CORTE[q].n.clone(), CORTE[q].c).applyMatrix4(rel.clone().invert());
    const g = tapa(m.geometry, pl); if (!g) continue;
    const t = new THREE.Mesh(g, mc || TAPA_DE.get(m.material) || M.aceroC); t.userData.corte = q; t.visible = false; m.add(t); TAPAS.push(t);
  }
  // el líquido de dentro de los tubos cortados a lo largo
  for (const [nombre, q] of [['FL', 'A'], ['MC1', 'B'], ['MC2', 'B'], ['MC1', 'A']]) {
    const Ln = LINEAS[nombre]; if (!Ln || !Ln.liq) continue;
    // cerrado por los dos extremos con abanicos hechos con los mismos vértices del tubo (si no, el corte a lo largo no cierra el contorno)
    const fin = k => { const P = Ln.liq.attributes.position, R = Ln.liq.parameters.radialSegments + 1, i0 = k ? P.count - R : 0, pos = [], idx = [];
      const c = V(); for (let j = 0; j < R - 1; j++) c.add(V(P.getX(i0 + j), P.getY(i0 + j), P.getZ(i0 + j))); c.divideScalar(R - 1); pos.push(c.x, c.y, c.z);
      for (let j = 0; j < R; j++) pos.push(P.getX(i0 + j), P.getY(i0 + j), P.getZ(i0 + j));
      for (let j = 0; j < R - 1; j++) idx.push(0, j + 1, j + 2);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; };
    const cuerpo = Ln.liq.clone(); cuerpo.deleteAttribute('uv'); cuerpo.deleteAttribute('normal');
    const geo = mergeGeometries([cuerpo, fin(0), fin(1)]);
    const pl = new THREE.Plane(CORTE[q].n.clone(), CORTE[q].c), g = tapa(geo, pl); if (!g) continue;
    g.translate(...CORTE[q].n.clone().multiplyScalar(0.00012).toArray());
    const t = new THREE.Mesh(g, M.tinteT); t.renderOrder = 2; t.userData.corte = q; t.visible = false; Ln.m.add(t); TAPAS.push(t);
    const l = new THREE.Mesh(g, M.luzT); l.renderOrder = 3; l.userData.corte = q; l.visible = false; Ln.m.add(l); TAPAS.push(l);
  }
}

// ------------------------------------------------------------------ BUILD
const LUZ = {};
export async function build(S) {
  S.renderer.localClippingEnabled = true;
  G = new THREE.Group(); S.scene.add(G);
  materiales();
  MOD = new THREE.Group(); MOD.position.set(0, H0, 0); G.add(MOD);
  const todo = grupo(MOD), gA = grupo(MOD, 'A'), gAB = grupo(MOD, 'AB');
  bloque(todo);
  for (const [n, x] of Object.entries(XR)) puerto(todo, x, ZR, 0, 'SA', n === 'FL' ? 'A' : '');
  for (const sg of [-1, 1]) puerto(todo, sg * XM, ZB, 1, 'SAB', 'AB');
  valvula(gA, YIN, false); valvula(gA, YOUT, true);
  acumulador(gA);
  bomba(gAB);
  motor(todo);
  centralita(todo);
  soporte(todo);
  // tubos: los cuatro de las ruedas suben y se van hacia atrás, por encima del motor (hacia las ruedas; el de la DEL. IZQ. sin salir del
  // plano x = XA, para verse cortado a lo largo); los dos del cilindro maestro suben y se abren a los lados
  const yF0 = MB.Y - PU(0).sF, yF1 = MB.Y - PU(1).sF, dir = (x, y, z, l) => V(x, y, z).normalize().multiplyScalar(l);
  const L4 = [['FL', XR.FL, 0.070, dir(0, 0.64, -0.77, 0.34)], ['RL', XR.RL, 0.078, dir(0, 0.60, -0.80, 0.34)], ['RR', XR.RR, 0.086, dir(0.06, 0.62, -0.78, 0.34)], ['FR', XR.FR, 0.073, dir(0.22, 0.60, -0.77, 0.34)]];
  for (const [n, x, yc, d] of L4) linea(todo, n, [[x, yF0, ZR], [x, yc, ZR], [x + d.x, yc + d.y, ZR + d.z]], 0.012, n === 'FL' ? 'A' : '', 'SA');
  for (const sg of [-1, 1]) { const x = sg * XM, a = V(x, 0.125, ZB), c = a.clone().add(V(sg * 0.5, 0.866, 0).multiplyScalar(0.32));
    linea(todo, sg < 0 ? 'MC1' : 'MC2', [[x, yF1, ZB], a.toArray(), c.toArray()], 0.014, sg < 0 ? 'AB' : 'B', 'SAB'); }
  const T = mascaras();
  M.aluArriba.alphaMap = T.arriba; M.aluArriba.needsUpdate = true;
  // paredes de los taladros, agrupadas por los planos en que se ven. En un plano de corte, solo las de los taladros que ese plano corta: los
  // demás quedan dentro del metal, detrás de la tapa, y dibujarlos (sin descarte temprano por el recorte) costaba ~1/3 del fotograma
  const corta = (t, q) => { const n = CORTE[q].n, d0 = n.dot(t.p0) + CORTE[q].c, nd = n.dot(t.dir), k = Math.sqrt(Math.max(0, 1 - nd * nd)); let lo = 1, hi = -1;
    for (const [r, s] of t.perfil) { const d = d0 + nd * s; lo = Math.min(lo, d - r * k); hi = Math.max(hi, d + r * k); }
    return lo <= 0.0015 && hi >= -0.0015; };
  const porVis = {};
  for (const t of TALADROS) { const v = (t.vis.includes('S') ? 'S' : '') + ['A', 'B'].filter(q => t.vis.includes(q) && corta(t, q)).join('');
    if (v) (porVis[v] ||= []).push(orientar(hueco(t.perfil, t.n), t.p0, t.dir)); }
  for (const v in porVis) { const m = new THREE.Mesh(mergeGeometries(porVis[v]), M.taladro); MOD.add(m); ver(m, v); }
  liquido(MOD, T);
  hacerTapas(T);
  // estudio: suelo negro mate que recoge la sombra de contacto; luz principal con sombra arriba a la izquierda, contraluces detrás
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(3, 96).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff, map: TX.suelo }));
  suelo.receiveShadow = true; G.add(suelo);
  const C = V(0, H0, 0);
  const key = new THREE.SpotLight(0xfff3e6, 9, 0, 0.30, 0.9, 2); key.position.set(-0.50, 0.95 + H0, 0.80); key.target.position.copy(C); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.00002; key.shadow.normalBias = 0.0004; key.shadow.camera.near = 0.6; key.shadow.camera.far = 2.2;
  const rim = new THREE.SpotLight(0xdde6ff, 6, 0, 0.40, 0.9, 2); rim.position.set(0.75, 0.40 + H0, -0.70); rim.target.position.copy(C);
  const top = new THREE.SpotLight(0xfff8f0, 4, 0, 0.40, 0.9, 2); top.position.set(0.10, 1.05 + H0, -0.35); top.target.position.copy(C);
  G.add(key, key.target, rim, rim.target, top, top.target); Object.assign(LUZ, { key, rim, top });
  // indicador de presión (marco blanco fino y su relleno, limpio como los rótulos); medidas para verse a 0,25 m de la cámara
  const mb = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const bar = new THREE.Group(), lt = BAR.lt, bw = BAR.w, bh = BAR.h;
  const fm = new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(bw, lt).translate(0, lt / 2, 0), new THREE.PlaneGeometry(bw, lt).translate(0, bh - lt / 2, 0),
    new THREE.PlaneGeometry(lt, bh).translate(-bw / 2 + lt / 2, bh / 2, 0), new THREE.PlaneGeometry(lt, bh).translate(bw / 2 - lt / 2, bh / 2, 0)]), mb);
  const rl = new THREE.Mesh(new THREE.PlaneGeometry(bw - 4 * lt, 1).translate(0, 0.5, 0), mb.clone()); rl.position.y = 2 * lt;
  fm.renderOrder = rl.renderOrder = 31; bar.add(fm, rl); bar.visible = false; G.add(bar); LUZ.bar = { bar, rl, fm };
  return { G };
}

// ------------------------------------------------------------------ estado por plano
let Q_ACT = '', SOMBRA = '';   // el corte puesto ahora; la clave del último mapa de sombras
function cortar(q) {
  Q_ACT = q;
  MOD.updateMatrixWorld(true);
  if (!q) PLANO.set(V(1, 0, 0), 100); else PLANO.set(CORTE[q].n.clone(), CORTE[q].c).applyMatrix4(MOD.matrixWorld);
  for (const [o, v] of VIS) o.visible = v.includes(q || 'S');
  for (const t of TAPAS) t.visible = t.userData.corte === q;
  for (const [m, a, b] of ENTEROS) m.material = q === 'B' ? b : a;
}
// la bomba en el ángulo θ de la excéntrica (abre 0–1: si está bombeando, las bolas de salida se levantan en la carrera de empuje)
function poseBomba(th, abre = 0) {
  const c = Math.cos(th), s = Math.sin(th);
  BOM.ex.rotation.z = th;
  BOM.ani.position.set(EXC.e * c, YP + EXC.e * s, 0);   // el aro exterior no gira (lo sujetan los pistones): se traslada con el muñón
  BOM.ag.rotation.z = th * 0.45;                         // las agujas ruedan entre muñón y aro
  for (const sg of [-1, 1]) {
    const L = BOM.lado[sg], dx = EXC.e * (c - 1); L.pg.position.x = dx;
    L.mu.scale.z = (Math.abs(sg * MB.X - (L.tip + dx + sg * 0.016)) - L.sAs) / L.L0;
    const emp = Math.max(0, -sg * s);                    // el izquierdo empuja (hacia −x) con sen θ > 0; el derecho, con sen θ < 0
    L.bg.position.y = 0.0006 * emp * abre; L.mb.scale.z = (0.0039 - 0.0006 * emp * abre) / 0.0039;
  }
}
// luces del estudio según dónde está la cámara: principal arriba a su izquierda (la que da sombra), contraluz detrás a la derecha, cenital detrás
function luces(az, o = {}) {
  const C = V(0, H0, 0), pon = (L, a, e, r) => { L.position.copy(orbita(C, r, a, e)); L.target.position.copy(C); L.target.updateMatrixWorld(); };
  pon(LUZ.key, az + (o.kAz ?? -0.85), o.kEl ?? 0.80, 1.25);
  pon(LUZ.rim, az + (o.rAz ?? 2.55), o.rEl ?? 0.30, 1.10);
  pon(LUZ.top, az + (o.tAz ?? PI), o.tEl ?? 1.20, 1.10);
  LUZ.key.intensity = o.kI ?? 9; LUZ.rim.intensity = o.rI ?? 6; LUZ.top.intensity = o.tI ?? 4;
  // el mapa de sombras solo se rehace si cambian la luz, el corte o el giro del módulo (el temblor y las piezas que se mueven por dentro no
  // cambian nada que se vea): rehacerlo en cada fotograma costaba casi un tercio del tiempo
  const k = [LUZ.key.position.x, LUZ.key.position.y, LUZ.key.position.z].map(v => v.toFixed(4)).join(',') + MOD.rotation.y.toFixed(2) + Q_ACT;
  LUZ.key.shadow.autoUpdate = false; if (k !== SOMBRA) { LUZ.key.shadow.needsUpdate = true; SOMBRA = k; }
}

// ------------------------------------------------------------------ cámara y rótulos
const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));
function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } S.cam.updateMatrixWorld(true); }
// punto del mundo que se ve en (sx, sy) ∈ [−1, 1] a d metros delante de la cámara, y ancho del mundo que ocupa la fracción f del cuadro
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
const W = (x, y, z) => MOD.localToWorld(V(x, y, z));
const ENT = { entorno: 'softbox', entornoOpc: { int: 0.8, rot: Math.PI } };

// burbujas a lo largo de recorridos (puntos del módulo): cada una a su distancia s (m) + avance, con un desvío lateral dentro del canal
function burbujas(rutas, visibles) {
  const bu = LIQ.bu, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = V(1, 1, 1);
  let k = 0;
  for (const r of rutas) {
    const n = r.n, P = r.pts, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
    const tot = L[L.length - 1];
    for (let i = 0; i < n && k < NB; i++, k++) {
      let s = ((rnd(i * 3.1 + r.sem) * tot + r.av) % tot + tot) % tot; let j = 1; while (j < P.length - 1 && L[j] < s) j++;
      const t = (s - L[j - 1]) / ((L[j] - L[j - 1]) || 1), p = P[j - 1].clone().lerp(P[j], t), dl = P[j].clone().sub(P[j - 1]).normalize();
      const lat = r.lat(dl), w = lerp(r.w[j - 1] ?? r.w[0], r.w[j] ?? r.w[0], t) * (rnd(i * 7.7 + r.sem) * 2 - 1);
      p.addScaledVector(lat, w).addScaledVector(r.n0, r.prof);
      const fin = Math.min(sm(s, 0, 0.004), 1 - sm(s, tot - 0.006, tot)), rad = r.rad * (0.55 + 0.6 * rnd(i * 5.3 + r.sem)) * fin * visibles;
      s3.setScalar(Math.max(rad, 1e-7)); m4.compose(p, q, s3); bu.setMatrixAt(k, m4);
    }
  }
  const z = new THREE.Matrix4().makeScale(0, 0, 0); for (; k < NB; k++) bu.setMatrixAt(k, z);
  bu.instanceMatrix.needsUpdate = true;
}

// ------------------------------------------------------------------ PLANOS
export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 3;
  LUZ.bar.bar.visible = false;
  if (nombre === 'valvula') return planoValvula(S, tl, m, dur);
  if (nombre === 'bomba') return planoBomba(S, tl, m, dur);
  return planoSistema(S, tl, m, dur);
}

// «Si una se frena (0,66) de golpe (1,14), el ordenador (1,78) sabe que va a bloquearse (3,06).»
const AZS = 1.20;   // el módulo entero, en tres cuartos: la cara de la centralita a la izquierda y el costado del bloque (con el conector) a la derecha
const GIRO_S = -0.8;   // módulo, cámara y luces girados en el estudio: la cara de arriba no se quema y el costado queda de aluminio claro
function planoSistema(S, tl, m, dur) {
  MOD.position.set(0, H0, 0); MOD.rotation.set(0, GIRO_S, 0); cortar('');
  poseBomba(0); LIQ.bu.visible = false;
  const mf = m.frena ?? 0.66, mo = m.ordenador ?? 1.78, mb = m.bloquearse ?? 3.06;
  // cámara: deriva lenta hacia el módulo; en «ordenador», empujón (que frena suave) hacia la centralita, girando un poco para verla de frente
  const k1 = eo(sm(tl, mo - 0.04, mo + 1.10));
  const T1 = W(0.012, -0.004, 0.020), T2 = W(0.010, 0.002, 0.030), tgt = T1.clone().lerp(T2, k1);
  const az = lerp(AZS, AZS - 0.45, k1) + GIRO_S, el = lerp(0.40, 0.30, k1), dist = lerp(0.60 - 0.012 * tl, 0.40, k1);
  camara(S, orbita(tgt, dist, az, el), tgt, 30); luces(az);
  // velocidades (km/h, contadores ilustrativos): las cuatro frenan juntas; la DEL. IZQ. cae de golpe en «frena»
  const base = 50 - 3.0 * tl, kf = eo(cl((tl - mf) / 0.42)), vFL = tl < mf ? base : lerp(base, 9 - 1.4 * Math.max(0, tl - mf - 0.42), kf);
  const vel = { FL: vFL, FR: base + 0.3, RL: base - 0.4, RR: base - 0.2 };
  const d = 0.25, cam = S.cam, rot = [];
  // en «ordenador» las otras tres se apagan un poco; en «bloquearse» se van y queda la que se bloquea, con su aviso encima
  const destaca = sm(tl, mb - 0.05, mb + 0.15), atenua = (1 - 0.45 * sm(tl, mo, mo + 0.3)) * (1 - destaca);
  const lugar = { RL: ['TRAS. IZQ.', -0.30, 0.80], RR: ['TRAS. DCHA.', 0.30, 0.80], FL: ['DEL. IZQ.', -0.58, 0.56], FR: ['DEL. DCHA.', 0.58, 0.56] };
  for (const n of ['FL', 'RL', 'RR', 'FR']) {
    const [sub, sx, sy] = lugar[n], esFL = n === 'FL', esc = esFL ? 1 + 0.10 * destaca : 1, op = sm(tl, 0.0, 0.12) * (esFL ? 1 : atenua);
    const pu = PUERTOS.find(p => Math.abs(p.x - XR[n]) < 1e-6 && p.k === 0), destino = MOD.localToWorld(pu.tope.clone());
    rot.push({ txt: String(Math.max(0, Math.round(vel[n]))), sub: sub + ' · KM/H', grande: true, pos: enPantalla(cam, sx, sy, d), w: anchoPant(cam, 0.40 * esc, d), op,
      linea: destino, lineaDesde: enPantalla(cam, sx, sy - 0.062 * esc, d) });
  }
  // «el ordenador»: la centralita
  const opC = sm(tl, mo - 0.02, mo + 0.18);
  if (opC > 0) rot.push({ txt: 'CENTRALITA', punto: true, pos: enPantalla(cam, 0.36, -0.22, d), w: anchoPant(cam, 0.46, d), op: opC, linea: W(0.0, 0.012, ECU.z2 + 0.0005), lineaDesde: enPantalla(cam, 0.24, -0.185, d) });
  // «va a bloquearse»
  if (destaca > 0) rot.push({ txt: 'VA A BLOQUEARSE', pos: enPantalla(cam, -0.50, 0.685, d), w: anchoPant(cam, 0.46, d), op: destaca });
  return { ...ENT, rotulos: rot, exposicion: 1.0 };
}

// «Y abre (0,27) una válvula (0,73): le quita (1,46) presión (1,86) a esa rueda (2,50),»
const AZV = -PI / 2 + 0.26;   // de frente al corte x = XA (desde −x), un poco desde el lado de la centralita
function planoValvula(S, tl, m, dur) {
  MOD.position.set(0, H0, 0); MOD.rotation.set(0, 0, 0); cortar('A');
  poseBomba(0.6);
  const ma = m.abre ?? 0.27, mv = m.valvula ?? 0.73, mq = m.quita ?? 1.46, mp = m.presion ?? 1.86, mr = m.rueda ?? 2.50;
  // válvulas: la de admisión se cierra (aísla la rueda del pedal) y la de escape se abre en «abre»
  const kIn = sm(tl, ma - 0.10, ma), kOut = eo(sm(tl, ma, ma + 0.07));
  VAL.in.ar.position.z = 0.0008 * (1 - kIn); VAL.in.mu.scale.z = (VAL.in.L0 - 0.0008 * (1 - kIn)) / VAL.in.L0;
  VAL.out.ar.position.z = 0.0012 * kOut; VAL.out.mu.scale.z = (VAL.out.L0 - 0.0012 * kOut) / VAL.out.L0;
  // caudal: empieza al abrirse y es fuerte en «quita presión»; el acumulador se llena (su pistón baja contra el muelle)
  const q = t => 0.25 * sm(t, ma, ma + 0.15) + 0.75 * sm(t, mq - 0.15, mq + 0.15) - 0.6 * sm(t, mr, mr + 0.5);
  let av = 0; for (let t = 0; t < tl; t += 1 / 120) av += q(t) / 120;
  const llen = cl(av / 1.7), yb = -ACU_CARRERA * eo(llen), top = ACU_Y0 + 0.0060;
  ACU.pg.position.y = yb; ACU.mu.scale.z = (ACU.L0 + yb) / ACU.L0;
  LIQ.acu.position.y = top; LIQ.acu.scale.y = Math.max(1e-5, -yb);   // el líquido ocupa lo que deja el pistón al bajar
  // partículas: bajan por el tubo de la rueda, por el canal, cruzan la válvula de escape y caen al acumulador
  const fl = LINEAS.FL, ruta = [];
  for (let i = 60; i >= 0; i--) ruta.push(fl.curva.getPointAt(Math.min(1, i / 60 * 0.40)));
  ruta.push(V(XA, MB.Y - PU(0).sA - 0.0016, ZR), V(XA, YOUT + 0.0018, ZR), V(XA, YOUT, 0.0060), V(XA, YOUT, 0.0010), V(XA, YOUT, -0.0030), V(XA, -0.0175, -0.0030), V(XA, -0.0195, LPA.z));
  const wv = ruta.map((p, i) => i < 61 ? 0.0010 : 0.0008);
  LIQ.bu.visible = true;
  burbujas([{ pts: ruta, n: 64, sem: 1, av: av * 0.11, w: wv, lat: dl => V(1, 0, 0).cross(dl).normalize(), n0: V(1, 0, 0), prof: 0.00036, rad: 0.00030 }], sm(tl, ma, ma + 0.2));
  // cámara: la sección de frente, un poco desde delante y desde arriba; en «abre», empujón suave hacia las válvulas
  const k1 = eo(sm(tl, ma - 0.04, ma + 1.0)), tgt = W(XA, lerp(0.012, 0.002, k1), lerp(0.012, 0.008, k1));
  camara(S, orbita(tgt, lerp(0.44, 0.335, k1) - 0.008 * tl, AZV, 0.12), tgt, 30); luces(AZV, { kAz: -1.05, kEl: 0.95 });
  const cam = S.cam, rot = [], d = 0.25;
  const opV = sm(tl, mv - 0.03, mv + 0.15);
  // (abajo a la izquierda, sobre lo oscuro bajo el motor: encima del corte, gris claro, el blanco no se leía bien)
  if (opV > 0) rot.push({ txt: 'VÁLVULA', punto: true, pos: enPantalla(cam, -0.60, 0.16, d), w: anchoPant(cam, 0.40, d), op: opV, linea: W(XA, YOUT, 0.0030), lineaDesde: enPantalla(cam, -0.40, 0.13, d) });   // arriba a la izquierda, sobre el negro: abajo chocaba con los subtítulos
  // «presión»: barra a la derecha, arriba, que baja (sin cifras)
  const opP = sm(tl, mp - 0.03, mp + 0.12);
  if (opP > 0) {
    const nivel = lerp(0.90, 0.16, eo(sm(tl, mp + 0.05, mp + 0.85))), b = LUZ.bar, sx = 0.56, sy = 0.30;
    b.bar.visible = true; b.bar.position.copy(enPantalla(cam, sx, sy, d)); b.bar.quaternion.copy(cam.quaternion);
    b.rl.scale.y = Math.max(1e-4, (BAR.h - 4 * BAR.lt) * nivel); b.fm.material.opacity = opP; b.rl.material.opacity = opP * 0.9;
    rot.push({ txt: 'PRESIÓN', sub: 'RUEDA DEL. IZQ.', pos: enPantalla(cam, sx, sy + BAR.h / (Math.tan(cam.fov * PI / 360) * d) + 0.075, d), w: anchoPant(cam, 0.40, d), op: opP,
      linea: MOD.localToWorld(LINEAS.FL.curva.getPointAt(0.05).clone()), lineaDesde: enPantalla(cam, sx - 0.06, sy + 0.02, d) });
  }
  return { ...ENT, rotulos: rot, exposicion: 1.0 };
}

// «Y ese temblor (0,44) es su bomba (1,40) devolviendo (1,72) el líquido de frenos (2,44)…»
const VB = 3.0;
const AZB = 0.62;   // de frente al corte z = ZB (desde el lado de la centralita, que no está), un poco desde la derecha
// el módulo (y con él la cámara y las luces) girado en el estudio: así la cara del corte refleja la zona del estudio que le da un degradado
// de gris metálico, en vez de la caja de luz entera (que la dejaba blanca y plana)
const GIRO_B = 2.0;
function planoBomba(S, tl, m, dur) {
  const mt = m.temblor ?? 0.44, mb = m.bomba ?? 1.40, md = m.devolviendo ?? 1.72, ml = m.liquido ?? 2.44;
  // el motor arranca en «temblor». La excéntrica de verdad gira a miles de rpm; aquí VB = 3 vueltas por segundo (36° por fotograma), para que
  // se vea a los pistones empujar a golpes en vez de un salto distinto en cada fotograma (a 7 v/s parecía un parpadeo)
  let th = 0; for (let t = 0; t < tl; t += 1 / 240) th += 2 * PI * VB * sm(t, mt - 0.04, mt + 0.25) / 240;
  // temblor del módulo entero (décimas de milímetro), con la frecuencia de la bomba y vibración del motor
  const A = 0.00030 * sm(tl, mt - 0.02, mt + 0.12), f = 2 * PI;
  MOD.position.set(A * (0.55 * Math.sin(f * 31 * tl) + 0.35 * Math.sin(f * 47 * tl + 1.3) + 0.4 * Math.sin(th)), H0 + A * (0.5 * Math.sin(f * 37 * tl + 0.7) + 0.35 * Math.sin(f * 53 * tl + 2.1) + 0.3 * Math.cos(th)), A * 0.6 * Math.sin(f * 43 * tl + 0.4));
  MOD.rotation.set(A * 2.2 * Math.sin(f * 29 * tl + 1.1), GIRO_B + A * 1.8 * Math.sin(f * 41 * tl), A * 2.5 * Math.sin(f * 33 * tl + 2.4));
  cortar('B');
  poseBomba(th, sm(tl, mt, mt + 0.2));
  // partículas: de cada pistón suben por la salida, pasan la bola, van al puerto del cilindro maestro y salen por su tubo hacia el pedal,
  // a empujones (cada carrera del pistón)
  let av = 0; for (let t = 0; t < tl; t += 1 / 240) { const th2 = 2 * PI * VB * Math.max(0, t - mt); av += (0.30 + 0.70 * Math.max(0, Math.sin(th2))) * sm(t, md - 0.15, md + 0.15) / 240; }
  const rutas = [];
  for (const sg of [-1, 1]) {
    const Ln = LINEAS[sg < 0 ? 'MC1' : 'MC2'], r = [V(sg * 0.027, YP, ZB), V(sg * 0.026, YP + 0.0035, ZB), V(sg * 0.026, 0.008, ZB), V(sg * XM, 0.008, ZB), V(sg * XM, MB.Y - PU(1).sF, ZB)];
    for (let i = 1; i <= 90; i++) r.push(Ln.curva.getPointAt(i / 90 * 0.62));
    rutas.push({ pts: r, n: sg < 0 ? 72 : 44, sem: sg < 0 ? 3 : 7, av: av * 0.16, w: r.map((p, i) => i < 2 ? 0.0010 : i < 5 ? 0.0007 : 0.0010), lat: dl => V(0, 0, 1).cross(dl).normalize(), n0: V(0, 0, -1), prof: 0.00036, rad: 0.00032 });
  }
  LIQ.bu.visible = true; burbujas(rutas, sm(tl, md - 0.1, md + 0.15));
  // cámara: la sección de la bomba, en tres cuartos suaves; en «líquido de frenos» sigue el tubo que sale hacia arriba a la izquierda
  const k1 = eio(sm(tl, ml - 0.05, Math.min(dur, ml + 0.95))), Ln = LINEAS.MC1;
  const t0 = W(0.006, -0.010, ZB), t1 = MOD.localToWorld(Ln.curva.getPointAt(0.17).clone()), tgt = t0.clone().lerp(t1, k1);
  const az = lerp(AZB, AZB - 0.20, k1) + GIRO_B;
  camara(S, orbita(tgt, lerp(0.37, 0.33, k1) - 0.010 * Math.min(tl, ml), az, lerp(0.19, 0.14, k1)), tgt, 30); luces(az, { kAz: -1.05, kEl: 0.95 });
  const cam = S.cam, rot = [], d = 0.25;
  const opB = sm(tl, mb - 0.03, mb + 0.15) * (1 - sm(tl, ml + 0.25, ml + 0.55));
  if (opB > 0) rot.push({ txt: 'BOMBA', punto: true, pos: enPantalla(cam, -0.42, -0.29, d), w: anchoPant(cam, 0.36, d), op: opB, linea: W(-0.012, YP + 0.002, ZB), lineaDesde: enPantalla(cam, -0.42, -0.255, d) });   // un poco más arriba: rozaba los subtítulos
  const opL = sm(tl, ml - 0.03, ml + 0.15);
  if (opL > 0) rot.push({ txt: 'LÍQUIDO DE FRENOS', punto: true, pos: enPantalla(cam, 0.30, 0.60, d), w: anchoPant(cam, 0.52, d), op: opL,
    linea: MOD.localToWorld(Ln.curva.getPointAt(lerp(0.08, 0.21, k1)).clone()), lineaDesde: enPantalla(cam, 0.30, 0.565, d) });   // señala un punto del tubo que está en cuadro
  return { ...ENT, rotulos: rot, exposicion: 1.0 };
}

// para depurar desde la consola del laboratorio (window.dbgEval): S.P.modulo.M.DBG
export const DBG = { get M() { return M; }, get MOD() { return MOD; }, LIQ, LUZ, TAPAS, VIS, BOM, VAL, ACU, TX: () => TX };
