// «El Bugatti Tourbillon por dentro»: electrico.js — LOS TRES MOTORES ELÉCTRICOS Y LA BATERÍA EN T, en COORDENADAS DEL COCHE (layout.js:
// metros, +Y arriba, el coche mira a +Z, +X = lado izquierdo, suelo en y = 0). Encargo: PIEZAS.md, «electrico.js».
//
// QUÉ ES (FUENTES.md): el Tourbillon lleva tres motores eléctricos — dos delante, uno para cada rueda, y uno detrás, de 250 kW y 24.000 rpm,
// pegado a la caja de cambios — y una batería en T de ≈ 25 kWh con más de 1.500 celdas cilíndricas, refrigerada por aceite y estructural:
// el palo va en el túnel central y el travesaño detrás de los asientos.
//
// CÓMO ESTÁ HECHO (tres grupos que main.js mueve por separado; todos en coordenadas del coche):
//  · ejeDel — el eje delantero: una carcasa central de aluminio fundido partida en dos mitades (cada mitad con su reductora de dos etapas:
//    piñón 17 → 53 y 19 → 41, 6,7:1, engranajes helicoidales) y un motor a cada lado, con el eje a lo largo de x y el rotor hueco: el árbol de
//    salida vuelve por dentro del rotor y sale por la tapa de fuera, donde empieza el palier (brida, junta trípode con su fuelle, árbol, fuelle
//    y junta exterior hasta el buje). Encima de cada motor, su inversor (caja plana con aletas); de cada inversor sale un cable de alta
//    tensión (funda corrugada, gris) hacia atrás, hasta la cara delantera de la batería. Tubos de aceite de la carcasa a cada motor.
//  · motorTras — el motor trasero (L.motorTrasero: eje a lo largo de z), de la misma familia (mismo diámetro, misma carcasa con costillas,
//    mismas tapas, el mismo inversor encima). Detrás lleva su carcasa de engranajes (piñón 17 → 53), con la cara de montaje plana mirando a
//    x = 0 y atornillada a la caja de cambios de motor.js (llega hasta la cara de la caja sin meterse en ella: anc.montajeMotorTrasero de
//    motor.js si está cargado; si no, x = X_MONTAJE). Su cable de alta tensión baja por fuera y va por abajo, junto al motor de gasolina,
//    hasta la toma de atrás de la batería (es del motor: sale del coche con él y vuelve a enchufarse al bajar).
//  · bateria — la T: carcasa de aluminio con nervios (bandeja + fondo + tapa atornillada), bridas de anclaje (es estructural), tomas de alta
//    tensión (dos delante, una detrás), conectores y racores de aceite; dentro, 1.656 celdas 21700 de pie en filas al tresbolillo (dos
//    pisos de 828 en el palo y el travesaño; con la tapa de cristal se ve el de arriba: un InstancedMesh con la tapa de cada celda —
//    pliegue de la funda, engaste y polo + — en textura).
//  · Por dentro de cada motor (fantasma): estator de chapa (cristal ahumado) con el bobinado de horquillas (barras en las 48 ranuras y sus
//    cabezas a cada lado), rotor de 8 polos con los imanes por fuera (4 tramos por polo), eje, rodamientos; los engranajes en sus carcasas;
//    el inversor con su condensador, el módulo de potencia y las tres pletinas de las fases.
//
// build(S) → { ejeDel, motorTras, bateria, anc, set }
// set(e) (todo opcional): t (s; mueve los pulsos de flujo), giroDel, giroTras (rad: giro de los rotores; los engranajes y los palieres
//   giran con su relación), fantasma (0–1: carcasas de cristal), celdas (0–1: la tapa de la batería se vuelve de cristal), resalte (0–1: los
//   tres motores más claros y con un borde luminoso blanco, también a través de la carrocería), flujo (0–1: pulsos de luz blanca por los
//   cables, de la batería a los motores; con flujo < 0,7 el frente de los pulsos aún no ha llegado al final), empuje (0–1: rotor borroso de
//   tanto girar, el bobinado del estátor brilla con el campo que gira y un brillo suave en la carcasa), fase (m: si se da, sustituye a 1,4·t).
// anc: motorDelIzq, motorDelDer, ejeDel, motorTras, bateria, bateriaPalo, bateriaTravesano, cables ([izq, der, tras]: puntos medios) y
//   además cableDelIzq, cableDelDer, cableTras, inversorDelIzq, inversorDelDer, inversorTras, reductoraDel, reductoraTras, palierIzq,
//   palierDer, celda, conectorBateria.
// demo: 'eje', 'trasero', 'bateria', 'sistema', 'resalte' (y 'cerca', 'celdas', 'empuje').
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LAYOUT as L } from './layout.js';
import { torno, normalMap, ruido, texDe, blur, cl, sm, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI, TAU = 2 * Math.PI;
const k2 = v => new THREE.Vector2(v, v);

// ================================================================== MEDIDAS (las posiciones salen de layout.js; los tamaños son míos)
const RM = L.motorTrasero.r;                       // 0,11: radio de la carcasa de los tres motores (la misma familia)
const MOT = {
  rBrida: RM + 0.008, rCuerpo: RM - 0.0025, rCost: RM + 0.0005,   // bridas de los extremos, cuerpo y costillas
  rEst: 0.099, rAgu: 0.0635, rFondo: 0.0855, wRan: 0.0021,        // estator: radio de fuera, agujero, fondo de las ranuras, medio ancho de ranura
  rIman: 0.0618, rRotor: 0.0577,                                  // imanes (por fuera) y núcleo del rotor
  ranuras: 48, polos: 8, paso: 6,                                 // 48 ranuras; cada horquilla salta 6
  zCab: 0.040,                                                    // sitio de las cabezas de bobina a cada lado del paquete de chapas
  pad: 0.112,                                                     // altura (desde el eje) del asiento plano del inversor
};
const LM_DEL = 0.22, LM_TRAS = L.motorTrasero.largo;              // largo de la carcasa (entre bridas) de los delanteros y del trasero
const ED = { y: L.ejeDelantero.c[1], z: L.ejeDelantero.c[2], x0: L.ejeDelantero.c[0], xc: 0.100 };   // eje delantero; xc = medio ancho de la carcasa central
const X_BUJE = L.ruedas.del.x - L.ruedas.del.ancho / 2 - 0.02;    // donde acaba cada palier (el buje)
const MT = { x: L.motorTrasero.c[0], y: L.motorTrasero.c[1], z: L.motorTrasero.c[2] };
MT.zDE = MT.z - LM_TRAS / 2;                                       // cara del motor trasero del lado de su reductora (detrás)
const X_MONTAJE = -0.14;                                           // cara de la caja de cambios donde se atornilla, si motor.js no la da
// reductoras (módulo, dientes): 1.ª etapa piñón 17 → 53; 2.ª etapa 19 → 41 (solo delante): 6,7:1 en total. Distancia entre ejes 0,105 m.
const ENG = { m1: 0.003, z1: 17, z2: 53, m2: 0.0035, z3: 19, z4: 41 };
const DIST = ENG.m1 * (ENG.z1 + ENG.z2) / 2;
const ANG_B = 20 * PI / 180;                                       // el eje intermedio delantero: delante del eje de las ruedas y 20° arriba
const BP = L.bateria.palo, BT = L.bateria.travesano;
const BAT = { pared: 0.010, tapa: 0.006, rEsq: 0.020, suelo: 0.012 };
const CEL = { r: 0.0105, h: 0.0707, paso: 0.0215 };                // celda 21700 (21 × 70 mm), paso al tresbolillo 21,5 mm
const Y_CEL = { palo: [0.236, 0.314], trav: [0.427, 0.505] };      // base de cada piso de celdas (el de arriba, el segundo)
const R_CABLE = 0.0135;                                            // cable de alta tensión (funda corrugada de ≈ 30 mm)

// ================================================================== GEOMETRÍA
const circ = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// rectángulo redondeado de x0..x1, y0..y1 con un radio por esquina [abajo-izq, abajo-der, arriba-der, arriba-izq], antihorario
function rrect(x0, y0, x1, y1, r, n = 6) {
  const R = Array.isArray(r) ? r : [r, r, r, r], p = [];
  const C = [[x0 + R[0], y0 + R[0], PI, R[0]], [x1 - R[1], y0 + R[1], 1.5 * PI, R[1]], [x1 - R[2], y1 - R[2], 0, R[2]], [x0 + R[3], y1 - R[3], 0.5 * PI, R[3]]];
  for (const [cx, cy, a0, rr] of C) {
    if (rr <= 1e-5) { p.push([cx, cy]); continue; }
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  }
  return p;
}
// envolvente convexa (antihoraria)
function envolvente(P) {
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up = []; for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
// envolvente de varios círculos [[cx, cy, r], …] metida d hacia dentro (d < 0: hacia fuera)
const envCirc = (C, d = 0, n = 120) => envolvente(C.flatMap(([x, y, r]) => circ(x, y, r - d, n)));
// recorta un polígono por el semiplano x ≤ xm
function recortaX(P, xm) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ia = a[0] <= xm, ib = b[0] <= xm;
    if (ia) out.push(a);
    if (ia !== ib) { const t = (xm - a[0]) / (b[0] - a[0]); out.push([xm, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
const forma = (c, h = []) => { const s = new THREE.Shape(c.map(p => new THREE.Vector2(p[0], p[1]))); for (const q of h) s.holes.push(new THREE.Path(q.map(p => new THREE.Vector2(p[0], p[1])))); return s; };
// extrusión a lo largo de z (de z0 a z1) de la sección f(d) — contorno metido d hacia dentro y agujeros abiertos d — con bisel b: así la pieza
// acaba con las medidas de f(0) (el bisel de three.js crece hacia fuera)
function extr(f, z0, z1, b = 0.0015, seg = 2, o = {}) {
  const { c, h = [] } = f(b);
  const g = new THREE.ExtrudeGeometry(forma(c, h), { depth: Math.max(1e-5, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 4, steps: o.pasos || 1 });
  g.translate(0, 0, z0 + b);
  if (o.torcer) torcer(g, o.torcer);
  return toCreasedNormals(g, o.pliegue ?? 0.6);
}
// gira cada vértice alrededor de z un ángulo proporcional a su z (dientes helicoidales)
function torcer(g, k) {
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const a = P.getZ(i) * k, x = P.getX(i), y = P.getY(i); P.setXY(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)); }
  P.needsUpdate = true; return g;
}
// sólido de revolución alrededor de z con aristas vivas: perfil [[r, z], …] (de dentro a fuera y a lo largo de +z: normales hacia fuera)
const rev = (perfil, n = 48, pl = 0.6) => toCreasedNormals(torno(perfil, n), pl);
// UV en metros (proyección por la cara dominante): las texturas de grano no dependen del tamaño de la pieza
function uvMetros(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  let uv = g.attributes.uv; if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2); g.setAttribute('uv', uv); }
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, a, b);
  }
  uv.needsUpdate = true; return g;
}
// pone el eje +z de la geometría en la dirección dir y la lleva a p0
const Z1 = V(0, 0, 1);
function orientar(g, p0, dir, giro = 0) { if (giro) g.rotateZ(giro); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Z1, dir.clone().normalize())); g.translate(p0.x, p0.y, p0.z); return g; }
const noIdx = g => (g.index ? g.toNonIndexed() : g);
// une geometrías (todas sin índice, con position, normal y uv)
function unir(L) {
  const G = L.map(g => { g = noIdx(g); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; });
  return mergeGeometries(G);
}
const caja = (w, h, d, r, x, y, z, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)).translate(x, y, z);
// barrido de una sección cerrada sec ([[a, b], …] en el plano (N, B)) por los puntos P, con N lo más cerca posible de nRef(i) (marco por
// transporte paralelo si nRef no se da)
function barrido(P, sec, nRef) {
  const N = P.length, M = sec.length, pos = [], idx = [];
  const tg = i => P[Math.min(N - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
  let Nn = null;
  for (let i = 0; i < N; i++) {
    const T = tg(i);
    if (nRef) Nn = nRef(i).clone();
    else if (!Nn) Nn = Math.abs(T.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
    Nn.addScaledVector(T, -Nn.dot(T)).normalize();
    const B = T.clone().cross(Nn);
    for (const [a, b] of sec) pos.push(P[i].x + Nn.x * a + B.x * b, P[i].y + Nn.y * a + B.y * b, P[i].z + Nn.z * a + B.z * b);
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  // tapas
  for (const [i, s] of [[0, -1], [N - 1, 1]]) { const o = i * M; for (let j = 1; j < M - 1; j++) s > 0 ? idx.push(o, o + j, o + j + 1) : idx.push(o, o + j + 1, o + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return toCreasedNormals(g, 0.7);
}
// sección de rectángulo redondeado (medios lados a, b; radio r)
function secRR(a, b, r, n = 2) {
  const p = []; r = Math.min(r, a * 0.99, b * 0.99);
  for (const [cx, cy, a0] of [[a - r, b - r, 0], [-a + r, b - r, PI / 2], [-a + r, -b + r, PI], [a - r, -b + r, 1.5 * PI]])
    for (let i = 0; i <= n; i++) { const t = a0 + i / n * PI / 2; p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return p;
}

// --- engranaje recto o helicoidal: N dientes, módulo m, ancho w; eje z, centrado en z = 0. o.helice = ±1 (sentido de la hélice, 20°),
// o.alma: corona + alma fina con agujeros de aligerar + cubo (los grandes); o.agujero: radio del agujero del eje
function engranaje(N, m, w, o = {}) {
  const rp = m * N / 2, ra = rp + m, rf = rp - 1.25 * m, p = TAU / N, A = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const dientes = d => { const q = []; for (let k = 0; k < N; k++) { const c = k * p;
    q.push(A(c - 0.5 * p, rf - d), A(c - 0.31 * p, rf - d), A(c - 0.26 * p + d / rp, rp - d * 0.3), A(c - 0.155 * p + d / ra, ra - d), A(c + 0.155 * p - d / ra, ra - d), A(c + 0.26 * p - d / rp, rp - d * 0.3), A(c + 0.31 * p, rf - d)); } return q; };
  const kH = o.helice ? o.helice * Math.tan(20 * PI / 180) / rp : 0;
  const pasos = Math.max(1, Math.min(4, Math.round(Math.abs(kH) * w / 0.09)));   // tramos de la hélice: uno cada ≈ 5° de giro
  const ag = o.agujero ?? Math.max(0.012, rf * 0.3);
  const G = [];
  if (o.alma) {
    const rIn = rf - 0.0065, rCubo = Math.max(ag + 0.010, rf * 0.42);
    G.push(extr(d => ({ c: dientes(d), h: [circ(0, 0, rIn + d, 48)] }), -w / 2, w / 2, 0.0006, 1, { torcer: kH, pasos, pliegue: 0.5 }));
    const nA = N > 45 ? 6 : 5, rA = (rIn + rCubo) / 2, ra2 = Math.min((rIn - rCubo) * 0.34, rA * Math.sin(PI / nA) * 0.62);
    G.push(extr(d => ({ c: circ(0, 0, rIn + 0.001 - d, 48), h: [circ(0, 0, rCubo - 0.002 + d, 32), ...Array.from({ length: nA }, (_, i) => circ(rA * Math.cos(i / nA * TAU), rA * Math.sin(i / nA * TAU), ra2 + d, 16))] }), -w * 0.2, w * 0.2, 0.0006, 1));
    G.push(rev([[ag, -w / 2 - 0.002], [rCubo - 0.001, -w / 2 - 0.002], [rCubo, -w / 2 - 0.001], [rCubo, w / 2 + 0.001], [rCubo - 0.001, w / 2 + 0.002], [ag, w / 2 + 0.002]], 32));
  } else G.push(extr(d => ({ c: dientes(d), h: [circ(0, 0, ag + d, 24)] }), -w / 2, w / 2, 0.0006, 1, { torcer: kH, pasos, pliegue: 0.5 }));
  return unir(G);
}
// fase para que dos engranajes engranen: a (Na dientes, ángulo θa) con b (Nb) en la dirección φab (de a hacia b): θb = −(Na/Nb)·θa + c
const faseEngrane = (Na, Nb, phiAB) => phiAB - PI - PI / Nb + (Na / Nb) * phiAB;

// --- tornillo: cabeza hexagonal con arandela; eje +z, apoyado en z = 0 (M8 con e = 1)
let GEO_PERNO = null;
function geoPerno() {
  if (GEO_PERNO) return GEO_PERNO;
  // (pocos triángulos: hay cientos; sin tapas de abajo, que van contra la pieza)
  const ar = new THREE.CylinderGeometry(0.0080, 0.0080, 0.0012, 10, 1, true).rotateX(PI / 2).translate(0, 0, 0.0006);
  const art = new THREE.RingGeometry(0.0066, 0.0080, 10, 1).translate(0, 0, 0.0012);
  const ca = new THREE.CylinderGeometry(0.0056, 0.0068, 0.0052, 6, 1).rotateX(PI / 2).translate(0, 0, 0.0012 + 0.0026);
  return (GEO_PERNO = toCreasedNormals(unir([ar, art, ca]), 0.5));
}
// tornillos (una malla instanciada): lista de [punto, dirección del eje] (e: escala; 1 = M8)
function pernos(lista, mat, e = 1) {
  const m = new THREE.InstancedMesh(geoPerno(), mat, lista.length), q = new THREE.Quaternion(), M4 = new THREE.Matrix4();
  lista.forEach(([p, n], i) => { q.setFromUnitVectors(Z1, n.clone().normalize()); M4.compose(p, q, V(e, e, e)); m.setMatrixAt(i, M4); });
  m.castShadow = true; m.receiveShadow = true; return m;
}
// --- fuelle de junta homocinética: perfil [[r, z], …] de z0 (r0) a z1 (r1) con n ondas
function fuelle(z0, z1, r0, r1, n) {
  const P = [], M = n * 10;
  for (let i = 0; i <= M; i++) { const t = i / M, rb = lerp(r0, r1, t), a = 0.2 * rb * (0.5 - 0.5 * Math.cos(TAU * n * t)); P.push([rb + a, lerp(z0, z1, t)]); }
  return P;
}
// --- cable de alta tensión: tubo liso a lo largo de una curva por los puntos P; la funda corrugada (paso 6,5 mm) la pone el sombreado
// (inclina la normal a lo largo del cable: miles de triángulos menos). aU = (metros desde el principio, fracción); aT = tangente
function geoCable(P, r = R_CABLE, o = {}) {
  const curva = new THREE.CatmullRomCurve3(P, false, 'centripetal', 0.5), len = curva.getLength();
  const M = o.lados ?? 10, N = Math.max(8, Math.ceil(len / 0.010));
  const F = curva.computeFrenetFrames(N, false), pos = [], nor = [], uv = [], au = [], at = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N, Pt = curva.getPointAt(s), T = F.tangents[i], Nn = F.normals[i], B = F.binormals[i], u = s * len;
    for (let j = 0; j <= M; j++) {
      const a = j / M * TAU, d = Nn.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      pos.push(Pt.x + d.x * r, Pt.y + d.y * r, Pt.z + d.z * r); nor.push(d.x, d.y, d.z);
      uv.push(u / 0.05, j / M); au.push(u, s); at.push(T.x, T.y, T.z);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 2));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx);
  g.userData = { curva, len };
  return g;
}
// --- enchufe de alta tensión (recto): cuerpo, anillo de cierre estriado y alivio de tensión; empieza en p (la cara de la toma) y va hacia dir
function geoEnchufe(p, dir) {
  const c = rev([[0.0005, 0], [0.0225, 0], [0.0240, 0.0015], [0.0240, 0.010], [0.0262, 0.0115], [0.0262, 0.0235], [0.0240, 0.025], [0.0228, 0.036], [0.0185, 0.046], [0.0168, 0.050], [0.0160, 0.058], [0.0005, 0.058]], 32);
  const est = []; for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; est.push(new THREE.BoxGeometry(0.0022, 0.0016, 0.0108).translate(0.0263 * Math.cos(a), 0.0263 * Math.sin(a), 0.0175).rotateZ(0)); }
  return orientar(unir([c, ...est]), p, dir);
}
// --- toma (en la batería o en el inversor): brida cuadrada con 4 tornillos y el casquillo; cara en p, mirando a dir
function geoToma(p, dir) {
  const br = caja(0.052, 0.052, 0.006, 0.004, 0, 0, 0.003, 2), cas = rev([[0.0005, 0.006], [0.0200, 0.006], [0.0200, 0.016], [0.0185, 0.0175], [0.0005, 0.0175]], 32);
  return orientar(unir([br, cas]), p.clone().addScaledVector(dir, -0.006), dir);
}
function pernosToma(p, dir) {   // los 4 tornillos de una toma (M5)
  const q = new THREE.Quaternion().setFromUnitVectors(Z1, dir.clone().normalize()), L4 = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L4.push([V(a * 0.019, b * 0.019, 0).applyQuaternion(q).add(p), dir]);
  return L4;
}
// --- racor de aceite (tuerca hexagonal y boquilla) en p hacia dir
function geoRacor(p, dir, largo = 0.016) {
  const g = unir([rev([[0.0005, 0], [0.0085, 0], [0.0085, 0.004], [0.0005, 0.004]], 20), new THREE.CylinderGeometry(0.0072, 0.0072, 0.007, 6).rotateX(PI / 2).translate(0, 0, 0.0075),
    rev([[0.0005, 0.011], [0.0050, 0.011], [0.0050, largo], [0.0005, largo]], 16)]);
  return orientar(toCreasedNormals(g, 0.5), p, dir);
}

// ================================================================== TEXTURAS (procedurales, una vez)
let TX = null;
function texturas() {
  if (TX) return TX; TX = {};
  // grano de fundición (arena) y brillo desigual: el aluminio fundido de las carcasas
  { const w = 256, n = ruido(w, w, 2.2, 3, 11), m = ruido(w, w, 30, 3, 13);
    TX.granoN = normalMap(n, w, w, 0.9); TX.granoR = texDe(m, w, w, (v, i) => 0.80 + 0.2 * v * (0.8 + 0.4 * n[i])); }
  // aluminio cepillado (la batería): rayas finas a lo largo de u
  { const W = 512, H = 128, h = new Float32Array(W * H), f = ruido(W, H, 40, 2, 21);
    for (let y = 0; y < H; y++) { const r = rnd(y * 3.17 + 1); for (let x = 0; x < W; x++) h[y * W + x] = 0.55 * r + 0.25 * rnd(y * 1.31 + Math.floor(x / 37) * 0.7) + 0.2 * f[y * W + x]; }
    TX.cepN = normalMap(blur(h, W, H, 1), W, H, 0.7); TX.cepR = texDe(f, W, H, v => 0.85 + 0.15 * v); }
  // chapas del rotor (paquetes) a lo largo del eje: rayas muy finas
  { const W = 8, H = 256, h = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = (y % 4 === 0) ? 0 : 0.6;
    TX.chapaN = normalMap(h, W, H, 0.5); }
  // rotor borroso (girando a toda velocidad): bandas a lo largo del eje (los tramos de imán) y nada alrededor
  { const W = 4, H = 256, c = new Float32Array(W * H); for (let y = 0; y < H; y++) { const t = y / H * 4, f = t - Math.floor(t); for (let x = 0; x < W; x++) c[y * W + x] = f < 0.03 || f > 0.97 ? 0.35 : 0.78 + 0.05 * Math.sin(y * 0.9); }
    TX.borroso = texDe(c, W, H, v => v, true); TX.borroso.wrapS = TX.borroso.wrapT = THREE.ClampToEdgeWrapping; }
  // tapa de una celda 21700 vista desde arriba (el disco ocupa el cuadrado de uv; fuera del círculo, la funda de plástico): color,
  // rugosidad (G) y metal (B) y el relieve en milímetros (pliegue de la funda, engaste, tapa plana y botón del polo +)
  { const N = 128, h = new Float32Array(N * N), c = new Float32Array(N * N), ro = new Float32Array(N * N), me = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, r = Math.hypot((x + 0.5) / N * 2 - 1, (y + 0.5) / N * 2 - 1);
      if (r > 0.90) { const s = Math.min(1, (r - 0.90) / 0.10); h[i] = 0.55 * Math.sqrt(1 - s * s); c[i] = 0.24; ro[i] = 0.36; me[i] = 0; }   // funda
      else if (r > 0.79) { h[i] = 0.20 - 0.16 * Math.sin(Math.PI * (r - 0.79) / 0.11); c[i] = 0.60; ro[i] = 0.34; me[i] = 1; }               // engaste
      else if (r > 0.42) { h[i] = 0.30; c[i] = 0.80; ro[i] = 0.30; me[i] = 1; }                                                                // tapa
      else { h[i] = 0.30 + 0.35 * sm(0.42 - r, 0, 0.05); c[i] = 0.86; ro[i] = 0.24; me[i] = 1; }                                                // polo +
    }
    TX.celdaN = normalMap(blur(h, N, N, 1, false), N, N, 3.5, false);
    TX.celdaC = texDe(c, N, N, v => v, true);
    TX.celdaRM = texDe(ro, N, N, (v, i) => [0, v, me[i]]);
    for (const t of [TX.celdaN, TX.celdaC, TX.celdaRM]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
  return TX;
}

// ================================================================== MATERIALES
let M = null;
const GEMELOS = new Map();          // material opaco → su gemelo transparente (para fundirse al pasar a cristal)
const sinIBLDifuso = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>',
  '#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n\tradiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n#endif'); };
// añade un trozo a onBeforeCompile (sin perder lo que ya tenía) y a la clave del programa
function parche(m, clave, f) {
  const prev = m.onBeforeCompile, prevK = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => { if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(m, s, r); f(s, r); };
  const k0 = prevK && prevK !== THREE.Material.prototype.customProgramCacheKey ? prevK.call(m) : '';
  m.customProgramCacheKey = () => k0 + '|' + clave;
  return m;
}
function gemelo(m) {
  if (GEMELOS.has(m)) return GEMELOS.get(m);
  const g = m.clone(); g.transparent = true; g.depthWrite = false; g.opacity = 1;
  if (m.userData.parches) for (const [k, f] of m.userData.parches) parche(g, k, f);
  g.userData = { ...m.userData };
  GEMELOS.set(m, g); return g;
}
const conParche = (m, k, f) => { (m.userData.parches ||= []).push([k, f]); return parche(m, k, f); };
// cristal gris claro con el borde más visible (Fresnel): uK = opacidad global (0 = no se ve); a0 de frente, a1 en el borde
function vidrio(color, a0, a1, blanco = 0.22) {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.14, transparent: true, depthWrite: false, envMapIntensity: 1.2 });
  m.userData.k = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uK = m.userData.k;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);
          gl_FragColor.a = uK * mix(${a0.toFixed(3)}, ${a1.toFixed(3)}, fr); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), ${blanco.toFixed(3)} * fr); }`);
  };
  m.customProgramCacheKey = () => `vidrioElec${a0}${a1}${blanco}`;
  return m;
}
function materiales() {
  if (M) return M;
  const T = texturas(), std = o => new THREE.MeshStandardMaterial(o);
  const rep = (t, a, b = a) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };
  M = {};
  // --- carcasas (los tres motores son de la misma familia: la misma fundición y las mismas tapas mecanizadas)
  // (el estudio tiene dos banderas negras detrás a la izquierda: un metal puro las refleja y se ve negro; la fundición lleva una parte
  // difusa para quedarse en gris claro desde cualquier lado)
  M.fundido = std({ color: 0xbfc2c5, metalness: 0.45, roughness: 0.52, roughnessMap: rep(T.granoR, 6), normalMap: rep(T.granoN, 16), normalScale: k2(0.10) });
  M.fundidoOsc = std({ color: 0xaeb1b5, metalness: 0.15, roughness: 0.6, roughnessMap: rep(T.granoR, 6), normalMap: rep(T.granoN, 16), normalScale: k2(0.10) });
  M.mecanizado = std({ color: 0xd3d6d9, metalness: 0.85, roughness: 0.30 });
  M.inversor = std({ color: 0x4f5257, metalness: 0.45, roughness: 0.42 });
  M.tapaInv = std({ color: 0xb0b3b7, metalness: 0.8, roughness: 0.32 });
  M.tornillo = std({ color: 0x7a7d82, metalness: 0.85, roughness: 0.34 });
  // --- ejes, engranajes, palieres, gomas, tubos, cables
  M.acero = std({ color: 0xb4b8bc, metalness: 0.85, roughness: 0.30 });
  M.aceroOsc = std({ color: 0x75787d, metalness: 0.8, roughness: 0.38 });
  M.goma = std({ color: 0x2a2b2e, metalness: 0, roughness: 0.6 });
  M.tubo = std({ color: 0xc3c6c9, metalness: 0.9, roughness: 0.24 });
  M.conector = std({ color: 0x313336, metalness: 0, roughness: 0.45 });
  M.cable = std({ color: 0x5f6266, metalness: 0, roughness: 0.48 });
  M.cable.userData.u = { uFlujo: { value: 0 }, uFase: { value: 0 }, uFrente: { value: 0 } };
  conParche(M.cable, 'flujo', s => {
    Object.assign(s.uniforms, M.cable.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aU; attribute vec3 aT; varying vec2 vU; varying vec3 vTv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = aU; vTv = normalize((modelViewMatrix * vec4(aT, 0.0)).xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlujo, uFase, uFrente; varying vec2 vU; varying vec3 vTv;')
      // funda corrugada: r = r0 + a·cos(2π s / p) → la normal se inclina a lo largo del cable; se apaga cuando el paso ocupa < 2 px
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float k = 6.2831853 / 0.0065, fw = fwidth(vU.x) * k, A = 0.95 * (1.0 - smoothstep(1.2, 3.0, fw));
          normal = normalize(normal + normalize(vTv) * (A * sin(vU.x * k))); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float P = 0.36, f = fract((vU.x - uFase) / P), d = (f - 0.5) * P / 0.026;
          float pulso = exp(-d * d) * (1.0 - smoothstep(uFrente - 0.06, uFrente, vU.y));
          totalEmissiveRadiance += vec3(1.0) * uFlujo * (0.05 + 2.4 * pulso); }`);
  });
  // --- por dentro de los motores
  M.chapa = std({ color: 0x6a6d72, metalness: 0.8, roughness: 0.4, normalMap: T.chapaN, normalScale: k2(0.3) });
  M.iman = std({ color: 0xd6d8db, metalness: 0.9, roughness: 0.2 });
  M.borroso = std({ color: 0xffffff, map: T.borroso, metalness: 1, roughness: 0.3, transparent: true, opacity: 0, depthWrite: true });
  M.interno = std({ color: 0x2f3134, metalness: 0.2, roughness: 0.55 });    // condensador del inversor
  M.modulo = std({ color: 0x8b8e92, metalness: 0.6, roughness: 0.4 });
  M.nucleo = vidrio(0x707377, 0.20, 0.62, 0.1);                            // el estator de chapa, como cristal ahumado
  // --- batería
  M.bateria = std({ color: 0xc4c7cb, metalness: 0.65, roughness: 0.38, roughnessMap: rep(T.cepR, 3, 12), normalMap: rep(T.cepN, 3, 12), normalScale: k2(0.25) });
  M.tapaBat = std({ color: 0x8e9196, metalness: 0.6, roughness: 0.45, roughnessMap: rep(T.granoR, 6), normalMap: rep(T.granoN, 16), normalScale: k2(0.08) });
  // cada celda: funda de plástico oscuro y tapa de acero niquelado con el polo +, todo en una textura (una sola malla instanciada)
  M.celda = std({ color: 0xffffff, map: T.celdaC, metalness: 1, metalnessMap: T.celdaRM, roughness: 1, roughnessMap: T.celdaRM, normalMap: T.celdaN });
  M.portador = std({ color: 0x232427, metalness: 0, roughness: 0.7 });
  M.pletina = std({ color: 0xbdc0c4, metalness: 1, roughness: 0.28 });
  // --- cristal (fantasma y tapa de la batería)
  M.vidrio = vidrio(0xdfe2e5, 0.04, 0.42);
  M.vidrioTapa = vidrio(0xdfe2e5, 0.035, 0.40);
  // --- resalte: borde luminoso blanco suave (se ve también a través de la carrocería de cristal)
  M.brillo = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = uK * (0.025 + 0.95 * pow(f, 2.6)); gl_FragColor = vec4(vec3(a), 1.0); }',
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  return M;
}
// bobinado de cada motor (su propio material: el brillo del campo que gira va con su rotor)
function matBobinado() {
  const m = new THREE.MeshStandardMaterial({ color: 0xb4b2ad, metalness: 1, roughness: 0.3 });
  m.userData.u = { uK: { value: 0 }, uFase: { value: 0 } };
  conParche(m, 'bobinado', s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aXY; varying vec2 vXY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvXY = aXY;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK, uFase; varying vec2 vXY;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float c = abs(cos(4.0 * (atan(vXY.y, vXY.x) - uFase))); totalEmissiveRadiance += vec3(0.95, 0.97, 1.0) * uK * (0.12 + 1.1 * pow(c, 5.0)); }`);
  });
  return m;
}

// ================================================================== LISTAS (las usa set)
let CAR = [], INT = [], TAPA = [], CELDAS = [], MOTORES = [], MITADES = [], TR = {}, CABLES = [];
// pieza de carcasa: opaca → se funde → (cristal). Devuelve la malla opaca.
function carcasa(padre, geo, mat, o = {}) {
  const m = geo.isMesh || geo.isInstancedMesh ? geo : new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true; padre.add(m);
  let v = null;   // el cristal puede ser una forma más sencilla (sin nervios): menos líneas a través
  if (o.vidrio) { v = new THREE.Mesh(o.geoVidrio || m.geometry, o.vidrio); v.visible = false; v.renderOrder = 3; v.position.copy(m.position); v.quaternion.copy(m.quaternion); padre.add(v); }
  (o.lista || CAR).push({ m, op: m.material, fu: gemelo(m.material), v });
  return m;
}
function interna(padre, geo, mat, sombra = true) {
  const m = geo.isMesh || geo.isInstancedMesh ? geo : new THREE.Mesh(geo, mat);
  m.castShadow = sombra; m.receiveShadow = true; m.visible = false; m.userData.sombra = sombra; padre.add(m); INT.push(m); return m;
}
function fija(padre, geo, mat, sombra = true) {
  const m = geo.isMesh || geo.isInstancedMesh ? geo : new THREE.Mesh(geo, mat);
  m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m;
}

// ================================================================== UN MOTOR DE LA FAMILIA
// Marco local: eje del motor = +z; z = 0 en la cara del lado de la reductora (DE), z = Lm en la brida del otro extremo (NDE); +y = arriba
// (el inversor va encima). o: { Lm, salida (el árbol de salida vuelve por dentro del rotor hueco y sale por el NDE: delanteros), lado (±1:
// lado x local de la toma de continua del inversor), puertos ([[ángulo, z], …]: racores de aceite en el cuerpo), zPinon (centro del piñón) }
function unidadMotor(o) {
  const Lm = o.Lm, G = new THREE.Group(), rotor = new THREE.Group(); G.add(rotor);
  const zs0 = MOT.zCab, zs1 = Lm - MOT.zCab, mot = { G, rotor, Lm, zs0, zs1 };
  // ---------- CARCASA: brida DE, cuerpo con costillas de refrigeración, brida NDE; asiento del inversor y bocas de los racores, de fundición
  const pf = [[0.100, 0.000], [MOT.rBrida - 0.001, 0.000], [MOT.rBrida, 0.001], [MOT.rBrida, 0.009], [MOT.rBrida - 0.001, 0.010], [MOT.rCuerpo, 0.0125]];
  const nC = Math.max(3, Math.round((Lm - 0.10) / 0.040) + 1);   // pocas costillas bajas (refuerzo), no aletas
  for (let k = 0; k < nC; k++) { const zc = lerp(0.050, Lm - 0.050, k / (nC - 1)); pf.push([MOT.rCuerpo, zc - 0.0045], [MOT.rCuerpo + 0.0022, zc - 0.0028], [MOT.rCuerpo + 0.0030, zc - 0.0012], [MOT.rCuerpo + 0.0030, zc + 0.0012], [MOT.rCuerpo + 0.0022, zc + 0.0028], [MOT.rCuerpo, zc + 0.0045]); }
  pf.push([MOT.rCuerpo, Lm - 0.0125], [MOT.rBrida - 0.001, Lm - 0.010], [MOT.rBrida, Lm - 0.009], [MOT.rBrida, Lm - 0.001], [MOT.rBrida - 0.001, Lm], [0.100, Lm]);
  const pad = caja(0.160, 0.054, Lm - 0.036, 0.005, 0, MOT.pad - 0.027, Lm / 2, 2);
  const bocas = (o.puertos || []).map(([a, z]) => orientar(rev([[0.0005, 0.096], [0.0095, 0.096], [0.0095, 0.1195], [0.0088, 0.1215], [0.0005, 0.1215]], 20), V(0, 0, z), V(Math.cos(a), Math.sin(a), 0)));
  const gCar = uvMetros(unir([rev(pf, 80), pad, ...bocas]));
  const gVid = unir([rev([[0.100, 0], [MOT.rBrida, 0], [MOT.rBrida, 0.010], [MOT.rCuerpo, 0.0125], [MOT.rCuerpo, Lm - 0.0125], [MOT.rBrida, Lm - 0.010], [MOT.rBrida, Lm], [0.100, Lm]], 64, 1.2), pad]);
  carcasa(G, gCar, M.fundido, { vidrio: M.vidrio, geoVidrio: gVid });
  // tapa del NDE (mecanizada): brida, cúpula y, delante, el agujero por el que sale la brida de salida; detrás, la tapa del resólver
  const tz = Lm, pt = [[0.100, tz], [MOT.rBrida - 0.001, tz], [MOT.rBrida - 0.001, tz + 0.006], [MOT.rBrida - 0.0025, tz + 0.0075], [0.101, tz + 0.0075], [0.097, tz + 0.010], [0.082, tz + 0.017],
    [0.062, tz + 0.0235], [0.050, tz + 0.0255], [0.0485, tz + 0.034], [0.0465, tz + 0.036]];
  if (o.salida) pt.push([0.030, tz + 0.036]); else pt.push([0.033, tz + 0.036], [0.0315, tz + 0.044], [0.0285, tz + 0.047], [0.0005, tz + 0.047]);
  carcasa(G, uvMetros(rev(pt, 72)), M.mecanizado, { vidrio: M.vidrio });
  // tornillos: 12 en la brida DE (contra la reductora) y 12 en la tapa del NDE
  const pDE = [], pNDE = [];
  for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * TAU; pDE.push([V(Math.cos(a) * 0.1135, Math.sin(a) * 0.1135, 0.010), Z1]); pNDE.push([V(Math.cos(a) * 0.1085, Math.sin(a) * 0.1085, tz + 0.0075), Z1]); }
  carcasa(G, pernos([...pDE, ...pNDE], M.tornillo, 0.85));
  // ---------- POR DENTRO: estator (paquete de chapa con 48 ranuras abiertas) como cristal ahumado
  const ranurado = d => { const q = [], n = MOT.ranuras, w = MOT.wRan + d, rb = MOT.rAgu - d, rfo = MOT.rFondo + d;
    for (let k = 0; k < n; k++) { const c = k / n * TAU, rad = V(Math.cos(c), Math.sin(c), 0), tan = V(-Math.sin(c), Math.cos(c), 0), P = (r, t) => [rad.x * r + tan.x * t, rad.y * r + tan.y * t];
      const rIn = Math.sqrt(rb * rb - w * w); q.push(P(rIn, -w), P(rfo, -w), P(rfo, w), P(rIn, w));
      const a0 = c + Math.asin(w / rb), a1 = (k + 1) / n * TAU - Math.asin(w / rb); for (let j = 1; j < 3; j++) { const a = lerp(a0, a1, j / 3); q.push([Math.cos(a) * rb, Math.sin(a) * rb]); } }
    return q; };
  mot.estator = interna(G, extr(d => ({ c: circ(0, 0, MOT.rEst - d, 72), h: [ranurado(d)] }), zs0, zs1, 0, 1), M.nucleo, false);
  mot.estator.renderOrder = 2;
  // bobinado de horquillas: dos barras por ranura y, a cada lado, las cabezas (cada horquilla salta 6 ranuras, de la capa de fuera a la de
  // dentro); en el NDE, con la soldadura de las puntas
  const bob = [], r1 = 0.0800, r2 = 0.0700, n = MOT.ranuras, D = TAU / n;
  for (let k = 0; k < n; k++) {
    const c = k * D;
    // (barras sin redondear y cabezas de sección rectangular: son finas, no se nota, y son 96 + 96 por motor)
    for (const r of [r1, r2]) bob.push(new THREE.BoxGeometry(0.0080, 0.0036, zs1 - zs0 + 0.016).translate(r, 0, (zs0 + zs1) / 2).rotateZ(c));
    for (const lado of [0, 1]) {   // cabezas: 0 = DE (z < zs0), 1 = NDE (z > zs1)
      const P = [];
      for (let i = 0; i <= 6; i++) {
        const s = i / 6, a = c + s * MOT.paso * D, r = lerp(r1, r2, s), h = 0.004 + 0.021 * Math.min(1, (1 - Math.abs(2 * s - 1)) * 1.35);
        P.push(V(r * Math.cos(a), r * Math.sin(a), lado ? zs1 + 0.004 + h : zs0 - 0.004 - h));
      }
      P.unshift(V(r1 * Math.cos(c), r1 * Math.sin(c), lado ? zs1 + 0.002 : zs0 - 0.002)); P.push(V(r2 * Math.cos(c + MOT.paso * D), r2 * Math.sin(c + MOT.paso * D), lado ? zs1 + 0.002 : zs0 - 0.002));
      bob.push(barrido(P, [[0.0018, 0.0014], [-0.0018, 0.0014], [-0.0018, -0.0014], [0.0018, -0.0014]], i => { const p = P[i]; return V(p.x, p.y, 0).normalize(); }));
    }
  }
  const gBob = unir(bob), pa = gBob.attributes.position, xy = new Float32Array(pa.count * 2);
  for (let i = 0; i < pa.count; i++) { xy[2 * i] = pa.getX(i); xy[2 * i + 1] = pa.getY(i); }
  gBob.setAttribute('aXY', new THREE.BufferAttribute(xy, 2));
  mot.matBob = matBobinado();
  mot.bobinado = interna(G, gBob, mot.matBob, false);   // (sin sombra: va dentro del estator y la sombra cuesta)
  // rotor: núcleo de chapa, 8 polos de imanes por fuera (4 tramos por polo), discos de equilibrado, eje (hueco delante) y rodamientos
  const nucleo = rev([[0.0245, zs0], [MOT.rRotor, zs0], [MOT.rRotor, zs1], [0.0245, zs1]], 64);
  interna(rotor, uvMetros(nucleo), M.chapa);
  const im = [], nT = 4, lT = (zs1 - zs0 - (nT - 1) * 0.0015) / nT;
  for (let p = 0; p < MOT.polos; p++) for (let t = 0; t < nT; t++) {
    const c = p / MOT.polos * TAU, a = 20.5 * PI / 180, z0 = zs0 + t * (lT + 0.0015);
    im.push(extr(d => { const q = []; for (let i = 0; i <= 5; i++) q.push([Math.cos(c - a + i / 5 * 2 * a) * (MOT.rIman - d), Math.sin(c - a + i / 5 * 2 * a) * (MOT.rIman - d)]);
      for (let i = 5; i >= 0; i--) q.push([Math.cos(c - a + i / 5 * 2 * a) * (MOT.rRotor + 0.0002 + d), Math.sin(c - a + i / 5 * 2 * a) * (MOT.rRotor + 0.0002 + d)]); return { c: q }; }, z0, z0 + lT, 0, 1));
  }
  interna(rotor, unir(im), M.iman);
  const disco = z => rev([[0.0245, z - 0.0045], [0.0595, z - 0.0045], [0.0600, z - 0.004], [0.0600, z + 0.004], [0.0595, z + 0.0045], [0.0245, z + 0.0045]], 64);
  // eje: más fino (r 19,5 mm) donde lleva el piñón, para que la rueda de 53 no lo toque (su punta pasa a 22,5 mm del eje)
  const r0 = o.salida ? 0.0165 : 0.0005, zE = o.salida ? -0.050 : -0.068;
  const eje = rev([[r0, zE], [0.0185, zE], [0.0195, zE + 0.001], [0.0195, -0.014], [0.024, -0.011], [0.024, Lm + 0.028], [0.020, Lm + 0.032], [r0, Lm + 0.032]], 40);
  const rod = z => rev([[0.024, z - 0.006], [0.040, z - 0.006], [0.040, z + 0.006], [0.024, z + 0.006]], 40);
  interna(rotor, unir([disco(zs0 - 0.0045), disco(zs1 + 0.0045), eje]), M.acero);
  interna(G, unir([rod(-0.008), rod(Lm + 0.016)]), M.aceroOsc);
  // rotor borroso (empuje): cilindro con los tramos a lo largo del eje y nada alrededor
  { const g = torno([[MOT.rIman + 0.0004, zs0 - 0.0002], [MOT.rIman + 0.0004, zs1 + 0.0002]], 64); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5);
    mot.borroso = interna(G, g, M.borroso, false); mot.borroso.renderOrder = 1; }
  // piñón de la reductora en el eje del rotor (DE)
  mot.pinon = interna(rotor, engranaje(ENG.z1, ENG.m1, 0.026, { helice: 1, agujero: 0.019 }).translate(0, 0, o.zPinon), M.acero);
  // ---------- INVERSOR encima: caja de aluminio anodizado oscuro con la tapa mecanizada de aletas, sus tomas, racores y la tapa de las fases
  const y0 = MOT.pad, ih = 0.038, iw = 0.160, il = Lm - 0.036, zc = Lm / 2, lado = o.lado ?? 1;
  carcasa(G, caja(iw, ih, il, 0.006, 0, y0 + ih / 2, zc, 3), M.inversor, { vidrio: M.vidrio });
  const tapa = [caja(iw - 0.014, 0.004, il - 0.014, 0.0015, 0, y0 + ih + 0.0015, zc, 2)];
  for (let i = 0; i < 7; i++) tapa.push(caja(0.0026, 0.0135, il - 0.052, 0.0011, -0.06 + i * 0.02, y0 + ih + 0.0035 + 0.0067, zc, 1));
  tapa.push(caja(0.004, 0.026, 0.072, 0.0015, -lado * (iw / 2 + 0.0015), y0 + ih / 2, zc + il * 0.2, 2));   // tapa de las fases (lado contrario a la toma)
  carcasa(G, uvMetros(unir(tapa)), M.tapaInv);
  const tor = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) tor.push([V(sx * (iw / 2 - 0.012), y0 + ih + 0.0035, zc + sz * (il / 2 - 0.012)), V(0, 1, 0)]);
  carcasa(G, pernos(tor, M.tornillo, 0.55));
  // toma de corriente continua (en el lado ±x) y los dos racores del aceite (en la cara del NDE)
  // (la toma se queda opaca con las carcasas de cristal: el enchufe del cable sigue enchufado a algo)
  mot.toma = V(lado * iw / 2, y0 + ih / 2, zc); mot.dirToma = V(lado, 0, 0);
  fija(G, geoToma(mot.toma.clone().add(V(lado * 0.006, 0, 0)), mot.dirToma), M.conector);
  fija(G, pernos(pernosToma(mot.toma.clone().add(V(lado * 0.006, 0, 0)), mot.dirToma), M.tornillo, 0.5));
  for (const dx of [-0.035, 0.035]) carcasa(G, geoRacor(V(dx, y0 + ih * 0.5, zc + il / 2), Z1, 0.018), M.tubo);
  // por dentro del inversor: condensador, módulo de potencia y las tres pletinas de las fases que bajan al motor
  interna(G, unir([caja(0.118, 0.022, il * 0.42, 0.003, lado * 0.012, y0 + 0.013, zc - il * 0.24, 2)]), M.interno);
  // (el módulo encima de las cabezas del NDE; las tres pletinas bajan hasta el bobinado)
  interna(G, unir([caja(0.095, 0.007, 0.060, 0.002, 0, y0 + 0.006, Lm - 0.050, 1), ...[-0.03, 0, 0.03].map(x => caja(0.012, 0.031, 0.004, 0.001, x - lado * 0.02, 0.1015, zs1 + 0.009, 1))]), M.modulo);
  // ---------- RESALTE: la silueta (cuerpo e inversor) un poco más grande
  { const g = unir([rev([[0.0005, -0.008], [MOT.rBrida + 0.006, -0.008], [MOT.rBrida + 0.006, Lm + 0.012], [0.06, Lm + 0.04], [0.0005, Lm + 0.042]], 48, 1.2), caja(iw + 0.010, ih + 0.024, il + 0.010, 0.01, 0, y0 + (ih + 0.016) / 2, zc, 2)]);
    mot.brillo = new THREE.Mesh(g, M.brillo); mot.brillo.visible = false; mot.brillo.renderOrder = 8; mot.brillo.frustumCulled = false; G.add(mot.brillo); }
  MOTORES.push(mot);
  return mot;
}

// ================================================================== EL EJE DELANTERO
function construirEjeDel() {
  const G = new THREE.Group(); G.name = 'ejeDel';
  const y0 = ED.y, z0 = ED.z;
  // centro del eje intermedio (B), en (X2, Y2) = (z0 − z, y − y0): delante del eje de las ruedas y 20° arriba
  const bZ = DIST * Math.cos(ANG_B), bY = DIST * Math.sin(ANG_B);
  const CA = [0, 0, 0.128], CB = [-bZ, bY, 0.098];
  const enX = g => g.rotateY(PI / 2).translate(0, y0, z0);   // extrusión en z local → a lo largo de x; (X2, Y2) → (z = z0 − X2, y = y0 + Y2)
  // ---------- CARCASA CENTRAL: dos mitades (con nervios) y la brida de la junta con sus tornillos
  const mitad = s => enX(extr(d => ({ c: envCirc([CA, CB], d) }), s > 0 ? 0.006 : -ED.xc, s > 0 ? ED.xc : -0.006, 0.003, 2));
  const nerv = x => enX(extr(d => ({ c: envCirc([CA, CB], d - 0.0045) }), x - 0.003, x + 0.003, 0.0015, 1));
  const orejas = [];   // orejas de anclaje al bastidor (con su silentblock) arriba, delante y detrás
  for (const [X2, top] of [[0.058, 0.110], [-bZ - 0.005, bY + 0.093]]) orejas.push(enX(caja(0.07, 0.050, 0.046, 0.006, X2, top + 0.012, 0, 2)));
  const gMit = uvMetros(unir([mitad(1), mitad(-1), nerv(0.05), nerv(-0.05), ...orejas]));
  const gVid = enX(extr(d => ({ c: envCirc([CA, CB], d, 64) }), -ED.xc, ED.xc, 0.003, 2));   // el cristal: una pieza lisa
  carcasa(G, gMit, M.fundido, { vidrio: M.vidrio, geoVidrio: gVid });
  carcasa(G, uvMetros(enX(extr(d => ({ c: envCirc([CA, CB], d - 0.012) }), -0.006, 0.006, 0.0015, 1))), M.fundidoOsc);
  { const C = envCirc([CA, CB], -0.0065, 40), L4 = []; let acc = 0;
    for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length]; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc > 0.034) { acc = 0; L4.push([V(0.006, y0 + a[1], z0 - a[0]), V(1, 0, 0)], [V(-0.006, y0 + a[1], z0 - a[0]), V(-1, 0, 0)]); } }
    carcasa(G, pernos(L4, M.tornillo, 0.7)); }
  // silentblocks de las orejas (casquillo de acero en goma), tapón de llenado arriba y de vaciado abajo
  const sb = [], cq = [];
  for (const [X2, top] of [[0.058, 0.110], [-bZ - 0.005, bY + 0.093]]) {
    sb.push(orientar(rev([[0.0075, -0.027], [0.0150, -0.027], [0.0150, 0.027], [0.0075, 0.027]], 24), V(0, y0 + top + 0.016, z0 - X2), V(1, 0, 0)));
    cq.push(orientar(rev([[0.0045, -0.031], [0.0075, -0.031], [0.0075, 0.031], [0.0045, 0.031]], 16), V(0, y0 + top + 0.016, z0 - X2), V(1, 0, 0)));
  }
  carcasa(G, unir(sb), M.goma); carcasa(G, unir(cq), M.acero);
  carcasa(G, unir([orientar(rev([[0.0005, 0], [0.011, 0], [0.011, 0.004], [0.0005, 0.004]], 6), V(0.03, y0 + 0.126, z0 - 0.02), V(0, 1, 0)), orientar(rev([[0.0005, 0], [0.009, 0], [0.009, 0.005], [0.0005, 0.005]], 6), V(0.03, y0 - 0.127, z0), V(0, -1, 0))]), M.tornillo);
  // ---------- LAS DOS MITADES (la derecha es la izquierda en espejo): motor, reductora, palier, inversor, cable y tubos
  const phiAB = Math.atan2(bY, bZ) + 0;   // dirección de A a B en el ángulo de los engranajes (ver faseEngrane): sen = Y2, −cos = −X2
  const angAB = Math.atan2(bY, -(-bZ));   // (no se usa: ver abajo)
  void angAB;
  for (const s of [1, -1]) {
    const H = new THREE.Group(); if (s < 0) H.scale.x = -1; G.add(H);
    const mot = unidadMotor({ Lm: LM_DEL, salida: true, lado: 1, zPinon: -0.032, puertos: [[(233) * PI / 180, 0.026], [(233) * PI / 180, LM_DEL - 0.026]] });
    mot.G.rotation.y = PI / 2; mot.G.position.set(ED.xc, y0, z0); H.add(mot.G);
    mot.eje = 'del';
    // eje intermedio (B): rueda de 53 (1.ª etapa) y piñón de 19 (2.ª etapa); árbol de salida (A): rueda de 41, árbol que vuelve por dentro
    // del rotor y, ya fuera, la brida de salida y el palier entero (todo gira con la rueda de 41)
    const interm = new THREE.Group(); interm.position.set(0, y0 + bY, z0 + bZ); H.add(interm);
    const salida = new THREE.Group(); salida.position.set(0, y0, z0); H.add(salida);
    const enEje = (g, x) => g.translate(0, 0, x).rotateY(PI / 2);   // engranaje (eje z) → eje x, centrado en x
    interna(interm, enEje(engranaje(ENG.z2, ENG.m1, 0.024, { helice: -1, alma: true, agujero: 0.013 }), 0.068), M.acero);
    interna(interm, enEje(engranaje(ENG.z3, ENG.m2, 0.028, { helice: 1, agujero: 0.013 }), 0.032), M.acero);
    interna(interm, unir([enEje(rev([[0.0005, -0.043], [0.013, -0.043], [0.013, 0.043], [0.0005, 0.043]], 24), 0.052), enEje(rev([[0.013, -0.004], [0.024, -0.004], [0.024, 0.004], [0.013, 0.004]], 24), 0.012), enEje(rev([[0.013, -0.004], [0.024, -0.004], [0.024, 0.004], [0.013, 0.004]], 24), 0.090)]), M.aceroOsc);
    interna(salida, enEje(engranaje(ENG.z4, ENG.m2, 0.026, { helice: -1, alma: true, agujero: 0.016 }), 0.032), M.acero);
    interna(salida, enEje(rev([[0.0005, 0.012], [0.016, 0.012], [0.016, 0.358], [0.0005, 0.358]], 24), 0), M.acero);
    // brida de salida (con su cubo, que entra en la tapa) y sus 6 tornillos
    const x0 = ED.xc + LM_DEL + 0.036;
    const br = rev([[0.016, x0 - 0.006], [0.0285, x0 - 0.006], [0.0285, x0], [0.0405, x0], [0.0415, x0 + 0.001], [0.0415, x0 + 0.009], [0.0405, x0 + 0.010], [0.016, x0 + 0.010]], 48).rotateY(PI / 2);
    fija(salida, br, M.mecanizado);
    const t6 = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; t6.push([V(x0 + 0.010, Math.cos(a) * 0.033, Math.sin(a) * 0.033), V(1, 0, 0)]); }
    fija(salida, pernos(t6, M.tornillo, 0.62));
    // PALIER: junta trípode (vaso), fuelle, árbol, fuelle, junta exterior (campana) y la mangueta estriada hasta el buje
    const X = v => x0 + v, P = [];
    const vaso = rev([[0.016, X(0.010)], [0.040, X(0.010)], [0.045, X(0.016)], [0.046, X(0.024)], [0.046, X(0.052)], [0.043, X(0.060)], [0.036, X(0.064)], [0.0335, X(0.066)], [0.016, X(0.066)]], 48);
    const campana = rev([[0.016, X(0.285)], [0.0335, X(0.285)], [0.040, X(0.292)], [0.0445, X(0.304)], [0.045, X(0.316)], [0.041, X(0.328)], [0.030, X(0.334)], [0.019, X(0.336)], [0.018, X(0.336)], [0.018, X_BUJE - 0.004], [0.0165, X_BUJE], [0.0005, X_BUJE]], 48);
    fija(salida, unir([vaso, campana]).rotateY(PI / 2), M.aceroOsc);
    const f1 = fuelle(X(0.066), X(0.140), 0.0335, 0.0160, 5), f2 = fuelle(X(0.220), X(0.285), 0.0160, 0.0335, 4);
    fija(salida, unir([rev([[0.0005, X(0.062)], ...f1, [0.0005, X(0.144)]], 40), rev([[0.0005, X(0.216)], ...f2, [0.0005, X(0.289)]], 40)]).rotateY(PI / 2), M.goma);
    fija(salida, rev([[0.0005, X(0.138)], [0.0135, X(0.138)], [0.0135, X(0.222)], [0.0005, X(0.222)]], 24).rotateY(PI / 2), M.aceroOsc);
    const abr = (x, r) => rev([[r - 0.001, x - 0.004], [r + 0.0018, x - 0.004], [r + 0.0018, x + 0.004], [r - 0.001, x + 0.004]], 40);
    fija(salida, unir([abr(X(0.071), 0.0335), abr(X(0.136), 0.016), abr(X(0.224), 0.016), abr(X(0.280), 0.0335)]).rotateY(PI / 2), M.acero);
    // fases: rueda de 53 con el piñón; rueda de 41 con el de 19
    const phi = Math.atan2(bY, bZ);   // ángulo (convención de los engranajes en este marco: y = sen α, z = −cos α … ver abajo)
    void phi;
    // en el marco de la mitad, un punto del engranaje a ángulo α queda en (y, z) = (sen α, −cos α): la dirección de A a B (bY, bZ) → α_AB
    const aAB = Math.atan2(bY, -bZ), aBA = aAB - PI;
    MITADES.push({ rotor: mot.rotor, interm, salida, c2: faseEngrane(ENG.z1, ENG.z2, aAB), c4: faseEngrane(ENG.z3, ENG.z4, aBA), mot, H });
    // ---------- CABLE de alta tensión: de la toma del inversor (que mira hacia atrás) a la toma delantera de la batería
    //   en la mitad: un punto (xl, yl, zl) del motor está en (ED.xc + zl, y0 + yl, z0 − xl)
    const tomaInv = V(ED.xc + mot.toma.z, y0 + mot.toma.y, z0 - mot.toma.x - 0.006);   // cara de la toma (el enchufe va hacia −z)
    const tomaBat = V(0.065, 0.300, BP.z[1] + 0.006);                                 // cara de la toma de la batería (hacia +z)
    fija(H, geoEnchufe(tomaInv, V(0, 0, -1)), M.conector);
    fija(H, geoEnchufe(tomaBat, V(0, 0, 1)), M.conector);
    const a0 = tomaBat.clone().add(V(0, 0, 0.058)), a1 = tomaInv.clone().add(V(0, 0, -0.058));
    const gC = geoCable([a0, a0.clone().add(V(0, 0.002, 0.04)), V(0.11, 0.37, 1.15), V(0.18, a1.y - 0.02, a1.z - 0.06), a1.clone().add(V(0, 0, -0.012)), a1]);
    const mc = fija(H, gC, M.cable); mc.userData.medio = gC.userData.curva.getPointAt(0.5);
    CABLES.push({ m: mc, H });
    // ---------- TUBOS DE ACEITE: de la carcasa central (cara del lóbulo de delante) a los racores del cuerpo del motor
    const racMot = (zl) => { const a = 233 * PI / 180, r = 0.1215; return { p: V(ED.xc + zl, y0 + Math.sin(a) * r, z0 - Math.cos(a) * r), d: V(0, Math.sin(a), -Math.cos(a)) }; };
    const rc = [];
    const hA = V(ED.xc, y0 - 0.004, z0 + 0.150), hB = V(ED.xc, y0 + 0.040, z0 + 0.168);
    rc.push(geoRacor(hA, V(1, 0, 0), 0.016), geoRacor(hB, V(1, 0, 0), 0.016));
    const m1 = racMot(LM_DEL - 0.026), m2 = racMot(0.026);
    rc.push(geoRacor(m1.p, m1.d, 0.016), geoRacor(m2.p, m2.d, 0.016));
    fija(H, unir(rc), M.tubo);
    const e1 = m1.p.clone().addScaledVector(m1.d, 0.016), e2 = m2.p.clone().addScaledVector(m2.d, 0.016);
    const t1 = [hA.clone().add(V(0.016, 0, 0)), hA.clone().add(V(0.04, -0.004, 0.0)), V(0.20, y0 - 0.085, z0 + 0.125), V(e1.x, e1.y - 0.01, e1.z + 0.02), e1.clone().addScaledVector(m1.d, 0.012), e1];
    const t2 = [hB.clone().add(V(0.016, 0, 0)), hB.clone().add(V(0.035, -0.02, -0.01)), V(e2.x + 0.01, e2.y - 0.012, e2.z + 0.03), e2.clone().addScaledVector(m2.d, 0.012), e2];
    fija(H, unir([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t1, false, 'centripetal'), 64, 0.0048, 10), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t2, false, 'centripetal'), 48, 0.0048, 10)]), M.tubo);
  }
  return G;
}

// ================================================================== EL MOTOR TRASERO (con su reductora contra la caja de cambios)
function construirMotorTras(xM) {
  const G = new THREE.Group(); G.name = 'motorTras';
  const mot = unidadMotor({ Lm: LM_TRAS, salida: false, lado: -1, zPinon: -0.037, puertos: [[-104 * PI / 180, 0.026], [-104 * PI / 180, LM_TRAS - 0.026]] });
  mot.G.position.set(MT.x, MT.y, MT.zDE); G.add(mot.G); mot.eje = 'tras';
  const U = mot.G;   // marco local del motor: x = x del coche − MT.x, y = y − MT.y, z = z − MT.zDE
  // ---------- REDUCTORA: piñón 17 (en el rotor) → rueda de 53 (C), abajo y hacia la caja; la cara de montaje (plana) en x = xM
  const xl = xM - MT.x;                                   // cara de montaje en el marco local
  const cosA = cl((xl - 0.018 - (ENG.m1 * ENG.z2 / 2 + ENG.m1)) / DIST, Math.cos(PI / 2), Math.cos(55 * PI / 180));
  const al = Math.acos(cosA), C = [DIST * Math.cos(al), -DIST * Math.sin(al)];
  const zG0 = -0.072, zG1 = 0;                            // cuerpo de la reductora (detrás del motor)
  const yTop = 0.090, yBot = C[1] - 0.060;
  const contorno = d => recortaX(envolvente([...circ(0, 0, 0.124 - d, 120), ...circ(C[0], C[1], 0.096 - d, 120), ...circ(xl - 0.012, yTop, 0.012 - d, 24), ...circ(xl - 0.012, yBot, 0.012 - d, 24)]), xl - d);
  carcasa(U, uvMetros(extr(d => ({ c: contorno(d) }), zG0, zG1, 0.003, 2)), M.fundido, { vidrio: M.vidrio, geoVidrio: extr(d => ({ c: contorno(d) }), zG0 - 0.006, zG1, 0.003, 2) });
  // tapa de atrás (más pequeña) con sus tornillos, los tapones de los rodamientos y los nervios
  const cTapa = d => contorno(d + 0.006);
  carcasa(U, uvMetros(extr(d => ({ c: cTapa(d) }), zG0 - 0.006, zG0, 0.0015, 1)), M.fundidoOsc);
  const ner = [];
  for (const [x0, y0_, x1, y1_] of [[0, 0.03, 0, 0.105], [0.03, 0, 0.105, 0.02], [-0.03, -0.01, -0.10, -0.05], [C[0], C[1] - 0.03, C[0] + 0.01, C[1] - 0.085], [C[0] + 0.03, C[1], xl - 0.02, C[1] + 0.01]]) {
    const dx = x1 - x0, dy = y1_ - y0_, l = Math.hypot(dx, dy); ner.push(caja(l, 0.006, 0.010, 0.002, 0, 0, 0, 1).rotateZ(Math.atan2(dy, dx)).translate((x0 + x1) / 2, (y0_ + y1_) / 2, zG0 - 0.006 - 0.004));
  }
  ner.push(rev([[0.0005, 0], [0.036, 0], [0.036, 0.010], [0.033, 0.012], [0.0005, 0.012]], 48).rotateX(PI).translate(0, 0, zG0 - 0.006), rev([[0.0005, 0], [0.030, 0], [0.030, 0.010], [0.027, 0.012], [0.0005, 0.012]], 48).rotateX(PI).translate(C[0], C[1], zG0 - 0.006));
  carcasa(U, uvMetros(unir(ner)), M.fundidoOsc);
  { const Cc = contorno(0.013), L4 = []; let acc = 0;
    for (let i = 0; i < Cc.length; i++) { const a = Cc[i], b = Cc[(i + 1) % Cc.length]; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc > 0.038) { acc = 0; L4.push([V(a[0], a[1], zG0 - 0.006), V(0, 0, -1)]); } }
    carcasa(U, pernos(L4, M.tornillo, 0.65)); }
  // brida de montaje contra la caja de cambios (x = xM), con 4 tornillos por fuera del cuerpo
  const yb0 = yBot - 0.030, yb1 = yTop + 0.030;
  carcasa(U, uvMetros(caja(0.012, yb1 - yb0, 0.122, 0.004, xl - 0.006, (yb0 + yb1) / 2, -0.031, 2)), M.mecanizado);
  const tb = []; for (const y of [yb0 + 0.014, yb1 - 0.014]) for (const z of [-0.084, 0.022]) tb.push([V(xl - 0.012, y, z), V(-1, 0, 0)]);
  carcasa(U, pernos(tb, M.tornillo, 0.85));
  // por dentro: la rueda de 53 con su eje y sus rodamientos
  const ruedaC = new THREE.Group(); ruedaC.position.set(C[0], C[1], -0.037); U.add(ruedaC);
  interna(ruedaC, engranaje(ENG.z2, ENG.m1, 0.028, { helice: -1, alma: true, agujero: 0.014 }), M.acero);
  interna(ruedaC, unir([rev([[0.0005, -0.033], [0.014, -0.033], [0.014, 0.033], [0.0005, 0.033]], 24), rev([[0.014, -0.033], [0.026, -0.033], [0.026, -0.024], [0.014, -0.024]], 24), rev([[0.014, 0.024], [0.026, 0.024], [0.026, 0.033], [0.014, 0.033]], 24)]), M.aceroOsc);
  interna(U, rev([[0.0195, -0.068], [0.036, -0.068], [0.036, -0.057], [0.0195, -0.057]], 40), M.aceroOsc);
  TR.rotor = mot.rotor; TR.ruedaC = ruedaC; TR.cC = faseEngrane(ENG.z1, ENG.z2, Math.atan2(C[1], C[0])); TR.mot = mot; TR.C = C; TR.xl = xl;
  // ---------- TUBOS DE ACEITE: de la cara de delante de la reductora (por debajo de la brida del motor) a los racores del cuerpo
  { const a = -104 * PI / 180, r = 0.1215, d = V(Math.cos(a), Math.sin(a), 0), rc = [];
    const hA = V(C[0] - 0.01, C[1] - 0.064, 0), hB = V(C[0] + 0.03, C[1] - 0.058, 0);
    const m1 = V(Math.cos(a) * r, Math.sin(a) * r, LM_TRAS - 0.026), m2 = V(Math.cos(a) * r, Math.sin(a) * r, 0.026);
    rc.push(geoRacor(hA, Z1, 0.014), geoRacor(hB, Z1, 0.014), geoRacor(m1, d, 0.016), geoRacor(m2, d, 0.016));
    fija(U, unir(rc), M.tubo);
    const e1 = m1.clone().addScaledVector(d, 0.016), e2 = m2.clone().addScaledVector(d, 0.016);
    const t1 = [hA.clone().add(V(0, 0, 0.014)), hA.clone().add(V(0, -0.002, 0.04)), V(e1.x + 0.012, e1.y - 0.03, 0.12), V(e1.x, e1.y - 0.03, e1.z - 0.03), e1.clone().addScaledVector(d, 0.012), e1];
    const t2 = [hB.clone().add(V(0, 0, 0.014)), hB.clone().add(V(-0.01, 0.0, 0.03)), e2.clone().addScaledVector(d, 0.03).add(V(0.0, 0, 0.0)), e2.clone().addScaledVector(d, 0.012), e2];
    fija(U, unir([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t1, false, 'centripetal'), 80, 0.0048, 10), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t2, false, 'centripetal'), 32, 0.0048, 10)]), M.tubo); }
  // ---------- CABLE de alta tensión: de la toma de atrás de la batería, por abajo y por fuera, al inversor (toma en el lado de fuera, −x)
  const tomaBat = V(-0.445, 0.240, BT.z[0] - 0.006);                                 // cara de la toma de la batería (mirando a −z)
  fija(G, geoEnchufe(tomaBat, V(0, 0, -1)), M.conector);
  // en el inversor: enchufe acodado (sale hacia −x y baja)
  const ti = V(MT.x + mot.toma.x - 0.006, MT.y + mot.toma.y, MT.zDE + mot.toma.z);  // cara de la toma del inversor (hacia −x)
  const codo = ti.clone().add(V(-0.060, 0, 0));
  fija(G, unir([orientar(rev([[0.0005, 0], [0.0225, 0], [0.0240, 0.0015], [0.0240, 0.010], [0.0262, 0.0115], [0.0262, 0.0235], [0.0240, 0.025], [0.0232, 0.048], [0.0005, 0.048]], 32), ti, V(-1, 0, 0)),
    new THREE.SphereGeometry(0.0232, 24, 16).translate(codo.x + 0.012, codo.y, codo.z),
    orientar(rev([[0.0005, 0], [0.0232, 0], [0.0232, 0.010], [0.0185, 0.022], [0.0168, 0.026], [0.0160, 0.034], [0.0005, 0.034]], 32), codo.clone().add(V(0.012, 0, 0)), V(0, -1, 0))]), M.conector);
  const fin = codo.clone().add(V(0.012, -0.034, 0));
  const a0 = tomaBat.clone().add(V(0, 0, -0.058));
  const gC = geoCable([a0, a0.clone().add(V(0, -0.004, -0.035)), V(-0.445, 0.170, -0.47), V(-0.445, 0.138, -0.58), V(-0.445, 0.135, -0.95), V(-0.445, 0.135, -1.30), V(-0.443, 0.150, -1.46), V(fin.x - 0.01, 0.25, fin.z + 0.05), V(fin.x, fin.y - 0.06, fin.z + 0.005), fin.clone().add(V(0, -0.012, 0)), fin]);
  const mc = fija(G, gC, M.cable); mc.userData.medio = gC.userData.curva.getPointAt(0.5);
  CABLES.push({ m: mc });
  return G;
}

// ================================================================== LA BATERÍA EN T
function construirBateria() {
  const G = new THREE.Group(); G.name = 'bateria';
  const r = BAT.rEsq;
  // plantas (X, Y) = (x, −z): el palo (esquinas de atrás vivas: va contra el travesaño) y el travesaño
  const pPalo = d => rrect(BP.x[0] + d, -BP.z[1] + d, BP.x[1] - d, -BP.z[0] - d, [Math.max(0.001, r - d), Math.max(0.001, r - d), 0, 0]);
  const pTrav = d => rrect(BT.x[0] + d, -BT.z[1] + d, BT.x[1] - d, -BT.z[0] - d, Math.max(0.001, r - d));
  const extY = (f, y0, y1, b = 0.0015, seg = 2) => extr(f, 0, y1 - y0, b, seg).rotateX(-PI / 2).translate(0, y0, 0);
  const caj = [];
  for (const [pl, Y] of [[pPalo, BP.y], [pTrav, BT.y]]) {
    caj.push(extY(d => ({ c: pl(d), h: [pl(BAT.pared - d)] }), Y[0] + BAT.suelo, Y[1] - BAT.tapa, 0.0015, 2));   // paredes
    caj.push(extY(d => ({ c: pl(d) }), Y[0], Y[0] + BAT.suelo, 0.002, 2));                                       // fondo
  }
  // paredes de perfil extruido: nervios horizontales a lo largo (dos en el palo, tres en el travesaño, con hueco en las tomas); bridas
  // de anclaje abajo
  const nervioX = (x0, x1, y, z, s) => caj.push(caja(x1 - x0, 0.009, 0.010, 0.003, (x0 + x1) / 2, y, z + s * 0.004, 2));
  for (const sx of [-1, 1]) {
    for (const y of [0.205, 0.325]) caj.push(caja(0.010, 0.009, BP.z[1] - BP.z[0] - 0.035, 0.003, sx * (BP.x[1] + 0.004), y, (BP.z[0] + BP.z[1]) / 2 + 0.01, 2));
    caj.push(caja(0.020, 0.006, BP.z[1] - BP.z[0] - 0.03, 0.002, sx * (BP.x[1] + 0.010), BP.y[0] + 0.003, (BP.z[0] + BP.z[1]) / 2 + 0.005, 1));
  }
  for (const y of [0.235, 0.365, 0.495]) {
    for (const [x0, x1] of [[BT.x[0] + 0.03, -0.155], [0.155, BT.x[1] - 0.03]]) nervioX(x0, x1, y, BT.z[1], 1);   // cara de delante (fuera del palo)
    // cara de atrás: hueco en la toma de alta tensión (x = −0,445) y en el conector de baja (x = 0,36)
    const cortes = Math.abs(y - 0.24) < 0.04 ? [[BT.x[0] + 0.03, -0.49], [-0.40, 0.32], [0.40, BT.x[1] - 0.03]] : [[BT.x[0] + 0.03, BT.x[1] - 0.03]];
    for (const [x0, x1] of cortes) nervioX(x0, x1, y, BT.z[0], -1);
  }
  for (const sz of [0, 1]) caj.push(caja(BT.x[1] - BT.x[0] - 0.03, 0.006, 0.020, 0.002, 0, BT.y[0] + 0.003, sz ? BT.z[1] + 0.010 : BT.z[0] - 0.010, 1));
  // escuadras de anclaje en los extremos del travesaño (la batería es parte de la estructura)
  for (const sx of [-1, 1]) caj.push(caja(0.010, 0.36, 0.11, 0.003, sx * (BT.x[1] + 0.005), BT.y[0] + 0.21, (BT.z[0] + BT.z[1]) / 2, 2));
  fija(G, uvMetros(unir(caj)), M.bateria);
  // tornillos: bridas de abajo, escuadras de los extremos
  const tb = [];
  for (const sx of [-1, 1]) for (let k = 0; k < 11; k++) tb.push([V(sx * (BP.x[1] + 0.013), BP.y[0] + 0.006, lerp(BP.z[0] + 0.05, BP.z[1] - 0.04, k / 10)), V(0, 1, 0)]);
  for (const sz of [0, 1]) for (let k = 0; k < 12; k++) { const x = lerp(BT.x[0] + 0.05, BT.x[1] - 0.05, k / 11); if (sz && Math.abs(x) < 0.16) continue; tb.push([V(x, BT.y[0] + 0.006, sz ? BT.z[1] + 0.013 : BT.z[0] - 0.013), V(0, 1, 0)]); }
  for (const sx of [-1, 1]) for (const y of [BT.y[0] + 0.07, BT.y[0] + 0.35]) for (const z of [BT.z[0] + 0.03, BT.z[1] - 0.03]) tb.push([V(sx * (BT.x[1] + 0.010), y, z), V(sx, 0, 0)]);
  fija(G, pernos(tb, M.tornillo, 0.9));
  // ---------- TAPAS (con sus nervios de refuerzo): se vuelven de cristal con «celdas»
  // (con paneles embutidos: uno por módulo en el palo, cuatro en el travesaño)
  const tapa = [extY(d => ({ c: pPalo(d + 0.0015) }), BP.y[1] - BAT.tapa, BP.y[1], 0.0015, 2), extY(d => ({ c: pTrav(d + 0.0015) }), BT.y[1] - BAT.tapa, BT.y[1], 0.0015, 2)];
  const zModT = []; { const z0 = BP.z[0] + BAT.pared + 0.004, z1 = BP.z[1] - BAT.pared - 0.004, gap = 0.008, lm = (z1 - z0 - gap * 4) / 5; for (let m = 0; m < 5; m++) zModT.push([z0 + m * (lm + gap), z0 + m * (lm + gap) + lm]); }
  for (const [za, zb] of zModT) tapa.push(caja(0.188, 0.004, zb - za - 0.034, 0.003, 0, BP.y[1] + 0.0015, (za + zb) / 2, 2));
  for (const [x0, x1] of [[-0.69, -0.44], [-0.41, -0.16], [0.16, 0.41], [0.44, 0.69]]) tapa.push(caja(x1 - x0, 0.004, 0.096, 0.003, (x0 + x1) / 2, BT.y[1] + 0.0015, (BT.z[0] + BT.z[1]) / 2, 2));
  carcasa(G, uvMetros(unir(tapa)), M.tapaBat, { vidrio: M.vidrioTapa, lista: TAPA });
  const tt = [];
  for (const sx of [-1, 1]) for (let k = 0; k < 15; k++) tt.push([V(sx * (BP.x[1] - 0.0095), BP.y[1], lerp(BP.z[0] + 0.012, BP.z[1] - 0.03, k / 14)), V(0, 1, 0)]);
  for (const x of [-0.08, 0, 0.08]) tt.push([V(x, BP.y[1], BP.z[1] - 0.0095), V(0, 1, 0)]);
  for (const sz of [0, 1]) for (let k = 0; k < 19; k++) tt.push([V(lerp(BT.x[0] + 0.03, BT.x[1] - 0.03, k / 18), BT.y[1], sz ? BT.z[1] - 0.0095 : BT.z[0] + 0.0095), V(0, 1, 0)]);
  for (const sx of [-1, 1]) for (const z of [BT.z[0] + 0.05, BT.z[1] - 0.05]) tt.push([V(sx * (BT.x[1] - 0.0095), BT.y[1], z), V(0, 1, 0)]);
  fija(G, pernos(tt, M.tornillo, 0.75));
  // caja de conexiones sobre el travesaño (contactores y fusible) con el seccionador de servicio
  fija(G, unir([caja(0.24, 0.048, 0.092, 0.008, 0, BT.y[1] + 0.024, (BT.z[0] + BT.z[1]) / 2, 2)]), M.inversor);
  fija(G, unir([caja(0.075, 0.020, 0.030, 0.006, 0.04, BT.y[1] + 0.058, (BT.z[0] + BT.z[1]) / 2, 2), caja(0.012, 0.016, 0.022, 0.003, 0.004, BT.y[1] + 0.054, (BT.z[0] + BT.z[1]) / 2, 1)]), M.conector);
  // ---------- TOMAS: dos de alta tensión delante (al eje delantero) y una detrás (al motor trasero); conectores de baja y racores de aceite
  const tomas = [[V(0.065, 0.300, BP.z[1]), Z1], [V(-0.065, 0.300, BP.z[1]), Z1], [V(-0.445, 0.240, BT.z[0]), V(0, 0, -1)]], gt = [], pt = [];
  for (const [p, d] of tomas) { gt.push(geoToma(p.clone().addScaledVector(d, 0.006), d)); pt.push(...pernosToma(p.clone().addScaledVector(d, 0.006), d)); }
  gt.push(caja(0.050, 0.024, 0.022, 0.004, 0, 0.372, BP.z[1] + 0.011, 2), caja(0.050, 0.024, 0.022, 0.004, 0.36, 0.262, BT.z[0] - 0.011, 2));
  fija(G, unir(gt), M.conector); fija(G, pernos(pt, M.tornillo, 0.5));
  fija(G, unir([geoRacor(V(0.07, 0.165, BP.z[1]), Z1, 0.024), geoRacor(V(-0.07, 0.165, BP.z[1]), Z1, 0.024), geoRacor(V(0.50, 0.17, BT.z[0]), V(0, 0, -1), 0.024), geoRacor(V(0.57, 0.17, BT.z[0]), V(0, 0, -1), 0.024)]), M.tubo);
  // ---------- CELDAS: 21700 de pie, al tresbolillo; dos pisos en el palo (5 módulos de 11 filas) y dos en el travesaño (5 filas); el piso
  // de arriba va primero (InstancedMesh.count = solo él: el de abajo queda tapado por el portador)
  const sup = [], inf = [];
  // fila de celdas con los centros entre xc0 y xc1, centrada (par: n + 1 celdas; impar: n, desplazadas medio paso = tresbolillo)
  const filaX = (xc0, xc1, z, par, y, L) => { const n = Math.floor((xc1 - xc0) / CEL.paso + 1e-6) + (par ? 1 : 0), w = (n - 1) * CEL.paso; for (let i = 0; i < n; i++) L.push(V((xc0 + xc1) / 2 - w / 2 + i * CEL.paso, y, z)); };
  const fs = CEL.paso * Math.sqrt(3) / 2;
  const zMod = []; { const z0 = BP.z[0] + BAT.pared + 0.004, z1 = BP.z[1] - BAT.pared - 0.004, nm = 5, gap = 0.008, lm = (z1 - z0 - gap * (nm - 1)) / nm;
    for (let m = 0; m < nm; m++) zMod.push([z0 + m * (lm + gap), z0 + m * (lm + gap) + lm]); }
  for (const [pi, y] of [[0, Y_CEL.palo[1]], [1, Y_CEL.palo[0]]]) for (const [za, zb] of zMod) {
    const nf = Math.floor((zb - za - 2 * CEL.r) / fs) + 1, z0 = (za + zb) / 2 - (nf - 1) * fs / 2;
    for (let f = 0; f < nf; f++) filaX(-0.105, 0.105, z0 + f * fs, f % 2 === 0, y, pi === 0 ? sup : inf);   // 10 y 9 celdas
  }
  for (const [pi, y] of [[0, Y_CEL.trav[1]], [1, Y_CEL.trav[0]]]) {
    const za = BT.z[0] + BAT.pared + 0.004, zb = BT.z[1] - BAT.pared - 0.004, nf = Math.floor((zb - za - 2 * CEL.r) / fs) + 1, z0 = (za + zb) / 2 - (nf - 1) * fs / 2;
    for (let f = 0; f < nf; f++) filaX(BT.x[0] + BAT.pared + 0.012, BT.x[1] - BAT.pared - 0.012 - (f % 2 === 0 ? 0 : CEL.paso), z0 + f * fs, true, y, pi === 0 ? sup : inf);
  }
  // en el travesaño, fuera las celdas que pisarían los separadores de módulo (x = ±0,24 y ±0,47)
  const libre = p => p.z > BP.z[0] || [-0.47, -0.24, 0.24, 0.47].every(s => Math.abs(p.x - s) > CEL.r + 0.0016);
  for (const L of [sup, inf]) { const k = L.filter(libre); L.length = 0; L.push(...k); }
  const todas = [...sup, ...inf];
  // una celda = la parte de arriba de la funda (lo demás queda tapado por las vecinas) + el disco de la tapa con su relieve en textura
  // (36 triángulos); solo se dibuja el piso de arriba: el de abajo queda debajo del portador
  const yT = CEL.h + 0.001, gFunda = new THREE.CylinderGeometry(CEL.r, CEL.r, 0.030, 12, 1, true).translate(0, yT - 0.015, 0);
  gFunda.attributes.uv.array.fill(0.02);                                   // la esquina de la textura: plástico liso
  const gTapa = new THREE.CircleGeometry(CEL.r, 12).rotateX(-PI / 2).translate(0, yT, 0);
  { const uv = gTapa.attributes.uv, k = 1 / Math.cos(PI / 12); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * k, 0.5 + (uv.getY(i) - 0.5) * k); }
  const mC = new THREE.InstancedMesh(mergeGeometries([gFunda, gTapa]), M.celda, sup.length), M4 = new THREE.Matrix4();
  sup.forEach((p, i) => { M4.makeRotationY(rnd(i * 1.3) * TAU).setPosition(p); mC.setMatrixAt(i, M4); });
  mC.receiveShadow = true; mC.castShadow = false; mC.visible = false; G.add(mC); CELDAS.push(mC);
  CELDAS.total = todas.length; CELDAS.arriba = sup.length;
  // portadores (debajo del piso de arriba), separadores de módulo y pletinas de conexión entre filas
  const por = [extY(d => ({ c: pPalo(BAT.pared + 0.001 + d) }), Y_CEL.palo[1] - 0.006, Y_CEL.palo[1], 0.001, 1), extY(d => ({ c: pTrav(BAT.pared + 0.001 + d) }), Y_CEL.trav[1] - 0.006, Y_CEL.trav[1], 0.001, 1)];
  const mP = new THREE.Mesh(unir(por), M.portador); mP.visible = false; mP.receiveShadow = true; G.add(mP); CELDAS.push(mP);
  const sep = [];
  for (let m = 0; m < zMod.length - 1; m++) sep.push(caja(0.236, CEL.h + 0.012, 0.0025, 0.001, 0, Y_CEL.palo[1] + (CEL.h + 0.012) / 2, (zMod[m][1] + zMod[m + 1][0]) / 2, 1));
  for (const x of [-0.47, -0.24, 0.24, 0.47]) sep.push(caja(0.0025, CEL.h + 0.012, BT.z[1] - BT.z[0] - 2 * BAT.pared - 0.002, 0.001, x, Y_CEL.trav[1] + (CEL.h + 0.012) / 2, (BT.z[0] + BT.z[1]) / 2, 1));
  for (const [za, zb] of zMod) sep.push(caja(0.232, 0.0016, 0.006, 0.0006, 0, Y_CEL.palo[1] + CEL.h + 0.0018, za + 0.004, 1), caja(0.232, 0.0016, 0.006, 0.0006, 0, Y_CEL.palo[1] + CEL.h + 0.0018, zb - 0.004, 1));
  // pletinas de conexión sobre las celdas: una cada dos filas (entre fila y fila, pisando el borde de los polos)
  for (const [za, zb] of zMod) { const nf = Math.floor((zb - za - 2 * CEL.r) / fs) + 1, z0 = (za + zb) / 2 - (nf - 1) * fs / 2;
    for (let f = 0; f + 1 < nf; f += 2) sep.push(caja(0.214, 0.0012, 0.0055, 0.0005, 0, Y_CEL.palo[1] + CEL.h + 0.0018, z0 + (f + 0.5) * fs, 1)); }
  { const za = BT.z[0] + BAT.pared + 0.004, zb = BT.z[1] - BAT.pared - 0.004, nf = Math.floor((zb - za - 2 * CEL.r) / fs) + 1, z0 = (za + zb) / 2 - (nf - 1) * fs / 2;
    for (const [x0, x1] of [[-0.70, -0.475], [-0.465, -0.245], [-0.235, 0.235], [0.245, 0.465], [0.475, 0.70]]) for (let f = 0; f + 1 < nf; f += 2) sep.push(caja(x1 - x0, 0.0012, 0.0055, 0.0005, (x0 + x1) / 2, Y_CEL.trav[1] + CEL.h + 0.0018, z0 + (f + 0.5) * fs, 1)); }
  const mS = new THREE.Mesh(unir(sep), M.pletina); mS.visible = false; mS.receiveShadow = true; G.add(mS); CELDAS.push(mS);
  CELDAS.celda = sup[Math.floor(sup.length * 0.3)].clone().add(V(0, CEL.h, 0));
  return G;
}

// ================================================================== BUILD
let ANC = null, GR = null;
export async function build(S) {
  CAR = []; INT = []; TAPA = []; CELDAS = []; MOTORES = []; MITADES = []; TR = {}; CABLES = [];
  materiales();
  // la cara de la caja de cambios donde se atornilla el motor trasero (motor.js, si está cargado)
  let xM = X_MONTAJE;
  try { let p = S?.P?.motor?.anc?.montajeMotorTrasero; if (typeof p === 'function') p = p(); if (p) { const x = p.isVector3 ? p.x : p[0]; if (x > -0.24 && x < -0.06) xM = x; } } catch (e) { /* sin motor.js */ }
  const ejeDel = construirEjeDel(), motorTras = construirMotorTras(xM), bateria = construirBateria();
  GR = { ejeDel, motorTras, bateria, xM };
  // SwiftShader: en un metal puro la parte difusa del IBL se multiplica por 0: no se calcula (misma imagen, menos coste); sin anisótropo
  const vistos = new Set();
  for (const g of [ejeDel, motorTras, bateria]) g.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) vistos.add(m); });
  for (const it of [...CAR, ...TAPA]) vistos.add(it.fu);
  for (const m of vistos) {
    if (m.isMeshStandardMaterial && m.metalness >= 0.95 && !m.metalnessMap && !m.transparent) parche(m, 'sinIBL', sinIBLDifuso);
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 1;
  }
  const y0 = ED.y, z0 = ED.z, xm = ED.xc + LM_DEL / 2;
  ANC = {
    motorDelIzq: V(xm, y0, z0), motorDelDer: V(-xm, y0, z0), ejeDel: V(ED.x0, y0, z0),
    motorTras: V(MT.x, MT.y, MT.z),
    bateria: V(0, BP.y[1], 0.20), bateriaPalo: V(0, BP.y[1], (BP.z[0] + BP.z[1]) / 2), bateriaTravesano: V(0.42, BT.y[1], (BT.z[0] + BT.z[1]) / 2),
    cableDelIzq: CABLES[0].m.userData.medio.clone(), cableDelDer: CABLES[1].m.userData.medio.clone().multiply(V(-1, 1, 1)), cableTras: CABLES[2].m.userData.medio.clone(),
    inversorDelIzq: V(xm, y0 + MOT.pad + 0.05, z0), inversorDelDer: V(-xm, y0 + MOT.pad + 0.05, z0), inversorTras: V(MT.x, MT.y + MOT.pad + 0.05, MT.z),
    reductoraDel: V(0, y0 + 0.13, z0), reductoraTras: V(MT.x + 0.03, MT.y - 0.05, MT.zDE - 0.08),
    palierIzq: V((ED.xc + LM_DEL + X_BUJE) / 2 + 0.05, y0, z0), palierDer: V(-(ED.xc + LM_DEL + X_BUJE) / 2 - 0.05, y0, z0),
    celda: CELDAS.celda, conectorBateria: V(0, 0.30, BP.z[1] + 0.03),
  };
  ANC.cables = [ANC.cableDelIzq, ANC.cableDelDer, ANC.cableTras];
  set({});
  return { ejeDel, motorTras, bateria, anc: ANC, set };
}

// ================================================================== ESTADO
function fundir(lista, f) {   // f: 0 = opaco … 1 = cristal
  const kOp = 1 - sm(f, 0.0, 0.7), kV = sm(f, 0.15, 1.0);
  for (const it of lista) {
    if (f <= 0.001) { it.m.visible = true; it.m.material = it.op; it.m.castShadow = true; if (it.v) it.v.visible = false; continue; }
    it.fu.opacity = kOp;
    if (kOp <= 0.002) it.m.visible = false; else { it.m.visible = true; it.m.material = it.fu; it.m.castShadow = kOp > 0.5; }
    if (it.v) it.v.visible = kV > 0.002;
  }
  return kV;
}
export function set(e = {}) {
  if (!M) return;
  const f = cl(e.fantasma ?? 0), ce = cl(e.celdas ?? 0), re = cl(e.resalte ?? 0), fl = cl(e.flujo ?? 0), em = cl(e.empuje ?? 0), t = e.t ?? 0;
  const gD = e.giroDel ?? 0, gT = e.giroTras ?? 0;
  // giros: rotor → piñón → rueda de 53 (y el piñón de 19) → rueda de 41 → árbol de salida y palier
  for (const h of MITADES) {
    h.rotor.rotation.z = gD;
    const t2 = -gD * ENG.z1 / ENG.z2 + h.c2; h.interm.rotation.x = t2;
    h.salida.rotation.x = -t2 * ENG.z3 / ENG.z4 + h.c4;
  }
  if (TR.rotor) { TR.rotor.rotation.z = gT; TR.ruedaC.rotation.z = -gT * ENG.z1 / ENG.z2 + TR.cC; }
  // fantasma: carcasas de cristal y lo de dentro a la vista
  M.vidrio.userData.k.value = fundir(CAR, f);
  for (const m of INT) { m.visible = f > 0.002; m.castShadow = m.userData.sombra && f > 0.5; }
  M.nucleo.userData.k.value = sm(f, 0.2, 1.0);
  // celdas: la tapa de la batería se vuelve de cristal
  M.vidrioTapa.userData.k.value = fundir(TAPA, ce);
  for (const m of CELDAS) m.visible = ce > 0.002;
  // empuje: rotor borroso, el campo que gira en el bobinado, un brillo suave en la carcasa
  M.borroso.opacity = em; M.borroso.depthWrite = em > 0.98;
  for (const mo of MOTORES) {
    mo.borroso.visible = f > 0.002 && em > 0.002;
    mo.matBob.userData.u.uK.value = em * (0.85 + 0.15 * Math.sin(t * 37.0));
    mo.matBob.userData.u.uFase.value = mo.eje === 'del' ? gD : gT;
    mo.brillo.visible = re > 0.002;
  }
  M.brillo.uniforms.uK.value = re;
  // resalte: los motores más claros
  const cl0 = 0.13 * re + 0.05 * em;
  for (const m of [M.fundido, GEMELOS.get(M.fundido), M.mecanizado, GEMELOS.get(M.mecanizado)]) if (m) m.emissive.setScalar(cl0);
  // flujo: pulsos por los cables (de la batería al motor)
  const u = M.cable.userData.u;
  u.uFlujo.value = sm(fl, 0, 0.2); u.uFase.value = e.fase ?? t * 1.4; u.uFrente.value = fl / 0.7;
}

// ================================================================== LABORATORIO
const DEMOS = ['eje', 'trasero', 'bateria', 'sistema', 'resalte', 'cerca', 'celdas', 'empuje'];
const OSC = '#1b1c1e';
// rótulo junto a un punto p (mundo): desplazado (dx, dy) en la pantalla (−1…1), de ancho fr (fracción del cuadro), con su línea a p
function etiqueta(S, txt, p, dx, dy, fr, op, o = {}) {
  const cam = S.cam; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const q = p.clone().project(cam), en = (x, y) => V(x, y, q.z).unproject(cam);
  const pos = en(q.x + dx, q.y + dy), d = cam.getWorldDirection(V(0, 0, 0)).dot(pos.clone().sub(cam.position));
  const w = fr * 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect;
  return { txt, punto: o.punto ?? true, grande: o.grande, pos, w, op, color: OSC, linea: p, lineaDesde: en(q.x + dx, q.y + dy + (dy >= 0 ? -0.035 : 0.035)) };
}
export function demo(S, nombre, t) {
  const P = S.P.electrico, U = S.U, c = U.camara, orb = U.orbita;
  if (!DEMOS.includes(nombre)) nombre = 'sistema';
  const sube = nombre === 'sistema' ? L.levanta : 0;
  for (const g of [P.ejeDel, P.motorTras, P.bateria]) { g.position.set(0, sube, 0); g.visible = true; }
  const rot = [], mundo = (g, p) => p.clone().add(g.position);
  let foco = V(0, 0.4, 0);
  const D2R = PI / 180;
  if (nombre === 'eje' || nombre === 'cerca') {
    // el eje delantero entero desde delante a la izquierda (el eje de las ruedas se va hacia el fondo); a los 1–2,2 s, carcasas de cristal
    P.bateria.visible = P.motorTras.visible = false;
    const f = sm(t, 1.0, 2.2);
    P.set({ t, giroDel: t * 3, fantasma: f });
    if (nombre === 'cerca') { const C = V(0.20, ED.y + 0.02, ED.z + 0.02); c(S, orb(C, 1.05, (58 + 5 * t) * D2R, 30 * D2R), C, 32); foco = C; }
    else { const C = V(0.08, 0.30, 1.33); c(S, orb(C, 2.5, (70 + 4 * t) * D2R, 27 * D2R), C, 32); foco = C; }
  } else if (nombre === 'trasero') {
    // el motor trasero desde detrás por fuera (cable, inversor, tapa de la reductora) y, girando, por dentro: la cara de montaje que va
    // contra la caja de cambios (x = xM); a los 1,6–2,6 s, carcasas de cristal
    P.bateria.visible = P.ejeDel.visible = false;
    const f = sm(t, 1.6, 2.6);
    P.set({ t, giroTras: t * 3, fantasma: f });
    const C = V(-0.30, 0.34, -1.72);
    c(S, orb(C, 2.0, (-140 - 70 * sm(t, 0.2, 2.8)) * D2R, 30 * D2R), C, 32);
    foco = C;
  } else if (nombre === 'bateria' || nombre === 'celdas') {
    // la T entera desde delante a la izquierda y arriba; a los 1–2 s la tapa se vuelve de cristal y se ven las celdas
    P.ejeDel.visible = P.motorTras.visible = false;
    P.set({ t, celdas: nombre === 'celdas' ? 1 : sm(t, 1.0, 2.0) });
    if (nombre === 'celdas') { const C = V(0.0, 0.40, 0.62); c(S, orb(C, 1.1, (40 + 4 * t) * D2R, 52 * D2R), C, 32); foco = C; }
    else { const C = V(0.19, 0.33, 0.23); c(S, orb(C, 4.9, (32 + 3 * t) * D2R, 45 * D2R), C, 32); foco = C; }
  } else if (nombre === 'sistema') {
    // como en la frase 9: el conjunto 1,30 m más alto, los tres grupos en su sitio vistos desde arriba en 3/4 (delante a la izquierda);
    // el flujo sale de la batería, los tres motores empujan «desde parado» y al final las carcasas se vuelven de cristal
    const fl = sm(t, 0.2, 1.4), em = sm(t, 1.2, 2.0), f = sm(t, 2.0, 2.9);
    const g = t * 6 + 40 * Math.max(0, t - 1.2) ** 2;
    P.set({ t, giroDel: g, giroTras: g * 1.3, flujo: fl, empuje: em, fantasma: f });
    const C = V(-0.23, 1.33, 0.17);
    c(S, orb(C, 7.5 - 0.1 * t, (20 + 1.5 * t) * D2R, 45 * D2R), C, 34);
    foco = V(0, sube + 0.3, -0.3);
    // rótulos de prueba, colocados en la pantalla junto a su pieza (como hace main.js)
    const a = P.anc, op = sm(t, 0.4, 0.8);
    rot.push(etiqueta(S, 'MOTOR ELÉCTRICO × 3', mundo(P.ejeDel, a.motorDelIzq), 0.05, -0.28, 0.62, op));
    rot.push(etiqueta(S, 'BATERÍA', mundo(P.bateria, a.bateriaPalo), 0.42, -0.04, 0.32, op));
  } else if (nombre === 'empuje') {
    // un motor delantero de cerca, con la carcasa de cristal: arranca, el rotor se emborrona y el campo que gira se enciende en el bobinado
    P.bateria.visible = P.motorTras.visible = false;
    const em = sm(t, 0.5, 1.5);
    P.set({ t, giroDel: t * 2 + 60 * Math.max(0, t - 0.5) ** 2, fantasma: 1, empuje: em, flujo: sm(t, 0, 1) });
    const C = V(0.24, ED.y + 0.03, ED.z);
    c(S, orb(C, 1.3, (60 + 3 * t) * D2R, 24 * D2R), C, 32);
    foco = C;
  } else if (nombre === 'resalte') {
    // «tres motores eléctricos»: la carrocería de cristal (coche.js, si está cargado) y los tres motores encendiéndose uno a uno, con su
    // número encima como en main.js. Cámara alta por detrás que deja ver los tres (con la clave de 4,15 s el trasero queda fuera)
    if (S.P.coche) S.P.coche.set({ fantasma: 1 });
    P.set({ t, giroDel: t * 30, giroTras: t * 40, resalte: sm(t, 0.3, 1.0) });
    const C = V(-0.05, 0.40, -0.60);
    c(S, orb(C, 7.8 - 0.15 * t, (160 - 2 * t) * D2R, 37 * D2R), C, 32);
    foco = V(0, 0.5, 0);
    const a = P.anc;
    [['1', a.motorDelIzq, 0.3], ['2', a.motorDelDer, 0.8], ['3', a.motorTras, 1.3]].forEach(([n, p, t0]) =>
      rot.push(etiqueta(S, n, p.clone(), 0, 0.11, 0.30, sm(t, t0, t0 + 0.15), { punto: false, grande: true })));
  }
  return { rotulos: rot, foco, mancha: !!S.P.coche && nombre === 'resalte' };
}

// para depurar desde el laboratorio: S.P.electrico.M.DBG
export const DBG = { get M() { return M; }, get CAR() { return CAR; }, get INT() { return INT; }, get MOTORES() { return MOTORES; }, get MITADES() { return MITADES; }, get TR() { return TR; }, get CELDAS() { return CELDAS; }, get GR() { return GR; } };
