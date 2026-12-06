// «El programa de la Luna»: EL ORDENADOR POR DENTRO (plano «tareas», CLAVE, frase 7)
// «El ordenador (ordenador) iba sobrecargado (sobrecargado). Pero el programa (programa) sabía qué hacer: soltó (solto) lo menos
//  importante (importante) y se quedó con lo justo (justo) para posarse (posarse).»
// 1) ≈ 1 s por fuera: el ordenador del Apolo (AGC), caja de 61 × 32 × 17 cm de metal dorado mate (cromatado) con dos campos de módulos
//    enchufados (24 módulos de lógica en dos filas y 6 módulos de memoria con asa) y conectores en la cara delantera. La cámara se acerca a
//    los módulos y se corta en lo oscuro.
// 2) Dentro, «lo que le cabe al ordenador»: una caja pequeña del mismo metal con sitio para seis bloques (las tareas). Los bloques caen dentro
//    hasta llenarla; en «sobrecargado» ya no caben: se amontonan por encima del borde, dos rebosan y se caen fuera, y la caja se tiñe de rojo
//    apagado (el color del metal; sin brillo). En «programa» se marca el bloque «GUIAR LA NAVE»; en «soltó» se abren las trampillas del fondo
//    de las otras cinco celdas y los bloques menos importantes caen fuera; la caja se cierra y vuelve a su color. En «justo», la cámara se
//    acerca al único bloque que queda.
// 3) «para posarse»: el módulo lunar sigue bajando tranquilo sobre la Luna (moduloLunar y sueloLunar de luna.js; provisionales si aún no están).
// Metros, +y arriba. Todo cuelga de o.dur y de las marcas o.m (historia.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ext, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const k2 = v => new THREE.Vector2(v, v);
const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));

// ------------------------------------------------------------------ medidas
const AGC = { L: 0.610, D: 0.320, HC: 0.150 };            // caja del ordenador (sin los módulos, que asoman ≈ 2 cm: 17 cm en total)
const BQ = { b: 0.050, p: 0.054, r: 0.0026 };            // bloque (arista), paso de las celdas, radio de las aristas
const CJ = { e: 0.006, h: 0.058, f0: 0.001, f1: 0.006 }; // caja de tareas: pared, altura, trampilla (de y = f0 a f1)
const NI = 3, NJ = 2;                                     // 3 × 2 celdas
const Wi = NI * BQ.p, Di = NJ * BQ.p, Wo = Wi + 2 * CJ.e, Do = Di + 2 * CJ.e;
const YB = CJ.f1 + BQ.b / 2;                              // centro de un bloque apoyado en el fondo
const GRAV = 6.5;                                         // gravedad «de anuncio» (cámara algo lenta) para que se lea la caída
const cx = i => (i - 1) * BQ.p, cz = j => (j === 0 ? 1 : -1) * BQ.p / 2;   // fila 0 = delante (+z)
const IMP = [1, 1];                                       // la celda del bloque «GUIAR LA NAVE»: atrás, en el centro (nada encima: la línea del rótulo llega limpia)

// ------------------------------------------------------------------ geometría
function rrPts(w, h, r, n = 6) {
  const p = []; r = Math.max(1e-5, Math.min(r, w / 2 - 1e-5, h / 2 - 1e-5));
  for (const [x, y, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, PI / 2], [-w / 2 + r, -h / 2 + r, PI], [w / 2 - r, -h / 2 + r, 1.5 * PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; p.push(new THREE.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r)); }
  return p;
}
const RB = (w, h, d, r, x, y, z, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(x, y, z);
function CY(r, h, x, y, z, n = 16, eje = 'y', r2) { const g = new THREE.CylinderGeometry(r2 ?? r, r, h, n); if (eje === 'z') g.rotateX(PI / 2); if (eje === 'x') g.rotateZ(PI / 2); return g.translate(x, y, z); }
// fusiona geometrías (con índice o sin él); col: color por geometría → atributo «color»
function fusion(lista, col) {
  const L = lista.map((g, k) => {
    const h = g.index ? g.toNonIndexed() : g;
    for (const a of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(a)) h.deleteAttribute(a);
    if (!h.attributes.uv) h.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2));
    if (col) { const c = col[k] || [1, 1, 1], n = h.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); h.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    return h;
  });
  return mergeGeometries(L);
}
// uv en metros según la cara (como R.uvMundo)
function uvM(geo, m) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, a / m, b / m);
  }
  uv.needsUpdate = true; return geo;
}

// ------------------------------------------------------------------ texturas y materiales
let TX = null, M = null;
function texturas() {
  if (TX) return TX; TX = {};
  // metal dorado mate (cromatado del AGC): grano fino en el relieve y manchas suaves de rugosidad (huellas, roce)
  { const n = ruido(512, 512, 1.5, 2, 11); TX.granoN = normalMap(blur(n, 512, 512, 1), 512, 512, 0.8); }
  { const m = ruido(256, 256, 90, 3, 13); TX.manchasR = texDe(m, 256, 256, v => 0.29 + 0.03 * v); }
  // bloques: pintura en polvo (piel de naranja muy fina)
  { const n = ruido(256, 256, 3, 2, 17); TX.polvoN = normalMap(blur(n, 256, 256, 1), 256, 256, 0.8); }
  // lámina dorada arrugada del módulo lunar provisional
  { const n = ruido(256, 256, 6, 4, 21); TX.arrugaN = normalMap(n, 256, 256, 6); }
  // polvo lunar provisional
  { const n = ruido(512, 512, 10, 5, 23); TX.lunaC = texDe(n, 512, 512, v => 0.42 + 0.16 * v, true); TX.lunaN = normalMap(n, 512, 512, 3); }
  return TX;
}
const ORO = new THREE.Color(0.30, 0.22, 0.095), ROJO = new THREE.Color(0.175, 0.046, 0.033);   // lineales (latón: sRGB ≈ #958155; rojo apagado ≈ #743c32)
function materiales() {
  const T = texturas();
  const oro = (o = {}) => new THREE.MeshStandardMaterial({ color: o.color || ORO.clone(), metalness: 1, roughness: o.rough ?? 1, roughnessMap: T.manchasR,
    normalMap: T.granoN, normalScale: k2(o.n ?? 0.06), vertexColors: !!o.vc, flatShading: !!o.flat });
  M = {
    oroVC: oro({ vc: true }),                                            // caja y módulos del ordenador (cada pieza con su tono)
    osc: oro({ color: new THREE.Color(0.26, 0.21, 0.10), rough: 1.4 }),  // conectores (cadmio oliva)
    mol: oro({ color: new THREE.Color(0.26, 0.21, 0.10), rough: 1.2, flat: true }),   // anillos moleteados (las facetas hacen el moleteado)
    neg: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7, metalness: 0 }),
    ace: new THREE.MeshStandardMaterial({ color: 0x8c8c88, roughness: 0.35, metalness: 1 }),
    caja: oro({}),                                                       // la caja de tareas (se tiñe de rojo)
    bloque: new THREE.MeshStandardMaterial({ color: 0xd2cfc8, roughness: 0.5, metalness: 0, normalMap: T.polvoN, normalScale: k2(0.25) }),
  };
  M.manchasRep = T.manchasR;
}

// ------------------------------------------------------------------ 1) EL ORDENADOR DEL APOLO (por fuera)
function ordenador() {
  const g = new THREE.Group();
  const { L, D, HC } = AGC;
  const oro = [], col = [], osc = [], mol = [], neg = [], ace = [];
  const pon = (geo, c = [1, 1, 1]) => { oro.push(geo); col.push(c); };
  // cuerpo: dos bandejas atornilladas (junta a media altura), pestaña de anclaje abajo, reborde arriba alrededor de los módulos
  pon(RB(L - 0.012, 0.070, D - 0.012, 0.005, 0, 0.008 + 0.035, 0, 3), [0.96, 0.95, 0.93]);
  pon(RB(L - 0.012, 0.072, D - 0.012, 0.005, 0, 0.078 + 0.036, 0, 3), [1, 1, 1]);
  pon(RB(L - 0.004, 0.005, D - 0.004, 0.002, 0, 0.0785, 0), [0.9, 0.88, 0.84]);
  pon(RB(L + 0.026, 0.008, D + 0.018, 0.003, 0, 0.004, 0), [0.93, 0.92, 0.9]);
  for (const sz of [-1, 1]) pon(RB(L, 0.012, 0.012, 0.003, 0, HC + 0.002, sz * (D / 2 - 0.006)), [1.02, 1.0, 0.97]);
  for (const sx of [-1, 1]) pon(RB(0.012, 0.012, D, 0.003, sx * (L / 2 - 0.006), HC + 0.002, 0), [1.02, 1.0, 0.97]);
  // pernos de la pestaña
  for (const sx of [-1, 1]) for (const z of [-0.12, 0, 0.12]) ace.push(CY(0.0055, 0.004, sx * (L / 2 + 0.007), 0.010, z, 6));
  for (const sz of [-1, 1]) for (const x of [-0.22, -0.07, 0.07, 0.22]) ace.push(CY(0.0055, 0.004, x, 0.010, sz * (D / 2 + 0.005), 6));
  // costillas en la cara de atrás y en los extremos
  for (let i = 0; i < 8; i++) pon(RB(0.007, 0.120, 0.006, 0.002, -0.25 + i * 0.0714, 0.080, -D / 2 - 0.001), [0.97, 0.96, 0.94]);
  for (const sx of [-1, 1]) for (const z of [-0.09, 0, 0.09]) pon(RB(0.006, 0.120, 0.007, 0.002, sx * (L / 2 - 0.001), 0.080, z), [0.97, 0.96, 0.94]);
  // tornillos de la junta
  for (const sz of [-1, 1]) for (let i = 0; i < 7; i++) ace.push(CY(0.0028, 0.003, -0.27 + i * 0.09, 0.0785, sz * (D / 2 - 0.001), 12, 'z'));
  // CAMPO A: 24 módulos de lógica (2 filas de 12), cada uno con dos tornillos
  for (const zr of [-0.072, 0.072]) for (let k = 0; k < 12; k++) {
    const x = -0.2775 + k * 0.025, v = 0.86 + 0.20 * rnd(k * 3.7 + zr * 50), t = 0.97 + 0.05 * rnd(k * 1.3 + zr * 9);
    pon(RB(0.0228, 0.034, 0.134, 0.0016, x, 0.166 - 0.017, zr), [v, v * t, v * t * t * 0.96]);
    for (const dz of [-0.056, 0.056]) ace.push(CY(0.0032, 0.002, x, 0.1665, zr + dz, 12));
  }
  // separador y CAMPO B: 6 módulos de memoria (los de cuerdas), más anchos, con su asa
  pon(RB(0.008, 0.022, D - 0.03, 0.002, 0.020, 0.158, 0), [0.95, 0.94, 0.9]);
  for (let k = 0; k < 6; k++) {
    const x = 0.048 + k * 0.0365, v = 0.88 + 0.16 * rnd(k * 5.1 + 2);
    pon(RB(0.033, 0.036, 0.288, 0.002, x, 0.168 - 0.018, 0), [v, v * 0.99, v * 0.95]);
    for (const zz of [0.085, 0.125]) pon(RB(0.005, 0.010, 0.005, 0.0015, x, 0.172, zz), [1, 1, 1]);
    pon(RB(0.005, 0.005, 0.045, 0.002, x, 0.1775, 0.105), [1.02, 1.0, 0.98]);
    for (const zz of [-0.130, 0.040]) ace.push(CY(0.0034, 0.002, x, 0.1685, zz, 12));
  }
  // CONECTORES de la cara delantera: dos rectangulares grandes con tornillos de bloqueo y tres redondos con anillo moleteado
  const zf = D / 2 - 0.006;
  for (const x of [-0.205, -0.075]) {
    osc.push(RB(0.124, 0.064, 0.004, 0.002, x, 0.085, zf + 0.002), RB(0.104, 0.050, 0.020, 0.004, x, 0.085, zf + 0.010, 3));
    neg.push(RB(0.090, 0.036, 0.004, 0.0015, x, 0.085, zf + 0.0205));
    for (const s of [-1, 1]) ace.push(CY(0.004, 0.014, x + s * 0.057, 0.085, zf + 0.009, 12, 'z'));
    for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) ace.push(CY(0.0024, 0.002, x + sx * 0.056, 0.085 + sy * 0.026, zf + 0.0045, 10, 'z'));
  }
  for (const x of [0.06, 0.14, 0.22]) {
    osc.push(RB(0.054, 0.054, 0.004, 0.003, x, 0.085, zf + 0.002), CY(0.019, 0.026, x, 0.085, zf + 0.013, 32, 'z'));
    mol.push(CY(0.0235, 0.012, x, 0.085, zf + 0.021, 30, 'z'));
    neg.push(CY(0.015, 0.003, x, 0.085, zf + 0.0265, 24, 'z'));
    for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) ace.push(CY(0.0024, 0.002, x + sx * 0.021, 0.085 + sy * 0.021, zf + 0.0045, 10, 'z'));
  }
  const malla = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  malla(uvM(fusion(oro, col), 0.05), M.oroVC);
  malla(uvM(fusion(osc), 0.09), M.osc);
  malla(uvM(fusion(mol), 0.09), M.mol);
  malla(fusion(neg), M.neg);
  malla(fusion(ace), M.ace);
  return g;
}

// ------------------------------------------------------------------ 2) LA CAJA DE TAREAS
let CAJA = null;   // { g, trampillas: [{ piv, j }], bloques: [...] }
function cajaTareas() {
  const g = new THREE.Group();
  const b = 0.0012, o = 0.9 * b;   // bisel (crece hacia fuera o.9 b: se compensa en los contornos)
  const ext2 = (fuera, huecos, h) => {
    const s = new THREE.Shape(fuera); for (const hh of huecos) s.holes.push(new THREE.Path(hh));
    const geo = ext(s, h - 2 * b, b, 3, 6); geo.translate(0, 0, b); geo.rotateX(-PI / 2); return geo;
  };
  const pared = ext2(rrPts(Wo - 2 * o, Do - 2 * o, 0.008), [rrPts(Wi + 2 * o, Di + 2 * o, 0.0015)], CJ.h);
  const piezas = [pared];
  // orejas de anclaje a los lados con su tornillo, y cuatro tornillos en las esquinas del borde
  const ace = [];
  for (const s of [-1, 1]) {
    piezas.push(RB(0.018, 0.010, 0.042, 0.003, s * (Wo / 2 + 0.008), 0.005, 0, 3));
    ace.push(CY(0.0036, 0.0022, s * (Wo / 2 + 0.010), 0.0108, 0, 14));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ace.push(CY(0.0021, 0.0010, sx * (Wo / 2 - CJ.e / 2), CJ.h + 0.0003, sz * (Do / 2 - CJ.e / 2), 12));
  const mc = new THREE.Mesh(uvM(fusion(piezas), 0.06), M.caja); mc.castShadow = mc.receiveShadow = true; g.add(mc);
  const ma = new THREE.Mesh(fusion(ace), M.ace); ma.castShadow = true; g.add(ma);
  // trampillas: una por celda, con la bisagra en la pared de su fila (las de delante en la pared de delante, las de atrás en la de atrás)
  const tram = [];
  const hT = CJ.f1 - CJ.f0, yT = (CJ.f0 + CJ.f1) / 2;
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
    const zh = j === 0 ? Di / 2 : -Di / 2, s = j === 0 ? -1 : 1;   // bisagra y hacia dónde queda la trampilla desde ella
    const piv = new THREE.Group(); piv.position.set(cx(i), yT, zh); g.add(piv);
    const geo = fusion([RB(BQ.p - 0.0007, hT, BQ.p - 0.0007, 0.0008, 0, 0, s * BQ.p / 2), CY(0.0016, BQ.p * 0.5, 0, 0, s * 0.0012, 12, 'x')]);
    const m = new THREE.Mesh(uvM(geo, 0.06), M.caja); m.castShadow = m.receiveShadow = true; piv.add(m);
    tram.push({ piv, i, j, s });
  }
  // los bloques (las tareas)
  const gb = new RoundedBoxGeometry(BQ.b, BQ.b, BQ.b, 4, BQ.r);
  const bloques = PLAN.map(p => { const m = new THREE.Mesh(gb, M.bloque); m.castShadow = m.receiveShadow = true; g.add(m); return { ...p, m }; });
  CAJA = { g, tram, bloques };
  return g;
}
// cada bloque: celda (i, j) y nivel n (0 en el fondo, 1 encima), o «rebosa» (cae sobre el borde, vuelca y se va fuera); t = clave de su llegada
const PLAN = [
  { i: 0, j: 1, n: 0, t: 'a0' }, { i: 2, j: 0, n: 0, t: 'a1' }, { i: 1, j: 1, n: 0, t: 'a2', imp: true },
  { i: 2, j: 1, n: 0, t: 'a3' }, { i: 0, j: 0, n: 0, t: 'a4' }, { i: 1, j: 0, n: 0, t: 'a5' },
  // los de encima (torres a los lados del importante) no caen perfectos: algo girados. Girados y movidos, como mucho lo que cabe en su
  // celda (5 cm en 5,4): al soltarlos caen por su trampilla sin rozar el bloque importante, su trampilla cerrada ni las paredes
  { i: 0, j: 1, n: 1, t: 'b0', dx: 0.0002, yaw: 0.05 }, { i: 2, j: 1, n: 1, t: 'b1', dx: -0.0002, yaw: -0.05 },
  { i: 0, j: 1, n: 2, t: 'b2', yaw: -0.03 },
  { rebosa: 'der', t: 'c0' }, { rebosa: 'izq', t: 'c1' },
];
// vuelco de los que rebosan (por el borde de delante, hacia la cámara): caen con el centro un poco más allá del canto, giran sobre él y salen
// despedidos (con un poco de giro propio en el aire)
const VUELCO = {
  der: { p: V(cx(2) + 0.006, CJ.h + BQ.b / 2, Do / 2 + 0.006), piv: V(0, CJ.h, Do / 2), eje: V(1, 0, 0), giro: 1.1, yaw: -0.10 },
  izq: { p: V(cx(0) + 0.005, CJ.h + BQ.b / 2, Do / 2 + 0.004), piv: V(0, CJ.h, Do / 2), eje: V(1, 0, 0), giro: -0.8, yaw: 0.14 },
};
const _qy = new THREE.Quaternion(), _Y = V(0, 1, 0);
function poseVuelco(B, tau, out) {
  const d = VUELCO[B.rebosa], al = 46, th1 = 0.95, t1 = Math.sqrt(2 * th1 / al), w1 = al * t1;
  const piv = d.piv.clone().addScaledVector(d.eje, d.p.clone().sub(d.piv).dot(d.eje));   // el punto del canto bajo el bloque
  const r0 = d.p.clone().sub(piv), q = new THREE.Quaternion();
  _qy.setFromAxisAngle(_Y, d.yaw);
  if (tau < t1) {
    const th = 0.5 * al * tau * tau; q.setFromAxisAngle(d.eje, th);
    out.pos.copy(piv).add(r0.clone().applyQuaternion(q)); out.q.copy(q).multiply(_qy); return;
  }
  const q1 = new THREE.Quaternion().setFromAxisAngle(d.eje, th1), r1 = r0.clone().applyQuaternion(q1);
  const v1 = d.eje.clone().cross(r1).multiplyScalar(w1), s = tau - t1;
  out.pos.copy(piv).add(r1).addScaledVector(v1, s).add(V(0, -0.5 * GRAV * s * s, 0));
  out.q.setFromAxisAngle(d.eje, th1 + w1 * 0.75 * s).premultiply(new THREE.Quaternion().setFromAxisAngle(_Y, d.giro * s)).multiply(_qy);
}

// ------------------------------------------------------------------ 3) EL MÓDULO LUNAR (de luna.js; si aún no está, uno provisional)
function lmProvisional() {
  const g = new THREE.Group();
  const foil = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.86, 0.64, 0.28), metalness: 1, roughness: 0.28, normalMap: TX.arrugaN, normalScale: k2(0.35) });
  const gris = new THREE.MeshStandardMaterial({ color: 0xa3a39e, metalness: 0.15, roughness: 0.55 });
  const neg = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, metalness: 0.4, roughness: 0.45 });
  const ace = new THREE.MeshStandardMaterial({ color: 0x9a9a96, metalness: 1, roughness: 0.4 });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const des = add(new THREE.CylinderGeometry(2.1, 2.1, 1.65, 8, 1), foil); des.rotation.y = PI / 8; des.position.y = 2.15;
  add(new THREE.CylinderGeometry(0.45, 0.9, 1.0, 24, 1, true), neg).position.y = 0.95;
  const pies = [];
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2, c = Math.cos(a), s = Math.sin(a);
    const pie = V(c * 4.1, 0.12, s * 4.1), arriba = V(c * 2.1, 2.7, s * 2.1), medio = V(c * 2.2, 1.45, s * 2.2);
    for (const [p0, p1, r] of [[pie, arriba, 0.11], [pie, medio, 0.07]]) {
      const L = p0.distanceTo(p1), cyl = new THREE.CylinderGeometry(r, r, L, 10); cyl.translate(0, L / 2, 0);
      cyl.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize())); cyl.translate(p0.x, p0.y, p0.z);
      add(cyl, foil);
    }
    add(new THREE.CylinderGeometry(0.47, 0.42, 0.14, 24), ace).position.copy(pie);
    pies.push(pie);
  }
  const asc = add(new THREE.CylinderGeometry(1.35, 1.55, 2.3, 6, 1), gris); asc.position.y = 4.1; asc.rotation.y = PI / 6;
  add(new THREE.BoxGeometry(1.2, 1.2, 1.0), gris).position.set(0, 4.3, 1.35);
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), ace).position.set(0.6, 5.8, -0.4);
  g.userData.motor = () => {};
  return g;
}
// caja de lo que se ve (sin el chorro ni el polvo del motor de luna.js, que están apagados y ocupan decenas de metros)
function cajaVisible(obj) {
  const bb = new THREE.Box3(), b = new THREE.Box3(); obj.updateMatrixWorld(true);
  obj.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } });
  return bb;
}
function sueloProvisional() {
  const geo = new THREE.PlaneGeometry(900, 900, 1, 1).rotateX(-PI / 2);
  const c = TX.lunaC.clone(), n = TX.lunaN.clone(); for (const t of [c, n]) { t.repeat.set(60, 60); t.needsUpdate = true; }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, map: c, normalMap: n, normalScale: k2(1.2), roughness: 1, metalness: 0 }));
  m.receiveShadow = true; return m;
}

// ------------------------------------------------------------------ BUILD
let G, GA, GC, GL, LM = null, LUZ = {};
export async function build(S) {
  materiales();
  G = new THREE.Group(); S.scene.add(G);
  // 1) el ordenador en el estudio (luz principal con sombra, contraluz y cenital)
  GA = new THREE.Group(); G.add(GA); GA.add(ordenador());
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), rg = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    rg.addColorStop(0, '#141415'); rg.addColorStop(0.35, '#09090a'); rg.addColorStop(1, '#000000'); x.fillStyle = rg; x.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const suelo = new THREE.Mesh(new THREE.CircleGeometry(2.4, 96).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff, map: t }));
    suelo.receiveShadow = true; GA.add(suelo); }
  const CA = V(0, 0.09, 0);
  const kA = new THREE.SpotLight(0xfff2e4, 34, 0, 0.42, 0.85, 2); kA.position.copy(orbita(CA, 2.6, 0.1, 0.95)); kA.target.position.copy(CA); kA.castShadow = true;
  kA.shadow.mapSize.set(2048, 2048); kA.shadow.bias = -0.00005; kA.shadow.normalBias = 0.001; kA.shadow.camera.near = 1.5; kA.shadow.camera.far = 4;
  kA.shadow.autoUpdate = false; kA.shadow.needsUpdate = true;   // en el ordenador no se mueve nada: la sombra se calcula una vez
  const rA = new THREE.SpotLight(0xdde6ff, 30, 0, 0.5, 0.9, 2); rA.position.copy(orbita(CA, 2.4, 2.9, 0.35)); rA.target.position.copy(CA);
  const tA = new THREE.SpotLight(0xfff8f0, 12, 0, 0.5, 0.9, 2); tA.position.copy(orbita(CA, 2.2, -1.9, 1.15)); tA.target.position.copy(CA);
  GA.add(kA, kA.target, rA, rA.target, tA, tA.target);
  // 2) la caja de tareas, flotando en el estudio negro
  GC = new THREE.Group(); G.add(GC); GC.add(cajaTareas());
  const CC = V(0, 0.03, 0);
  const kC = new THREE.SpotLight(0xfff2e4, 11, 0, 0.34, 0.85, 2); kC.position.copy(orbita(CC, 1.25, -0.55, 0.85)); kC.target.position.copy(CC); kC.castShadow = true;
  kC.shadow.mapSize.set(2048, 2048); kC.shadow.bias = -0.00003; kC.shadow.normalBias = 0.0005; kC.shadow.camera.near = 0.7; kC.shadow.camera.far = 2.2;
  const rC = new THREE.SpotLight(0xdde6ff, 6, 0, 0.42, 0.9, 2); rC.position.copy(orbita(CC, 1.10, 2.85, 0.30)); rC.target.position.copy(CC);
  const tC = new THREE.SpotLight(0xfff8f0, 3.5, 0, 0.42, 0.9, 2); tC.position.copy(orbita(CC, 1.10, PI + 0.3, 1.20)); tC.target.position.copy(CC);
  GC.add(kC, kC.target, rC, rC.target, tC, tC.target);
  // 3) la Luna: el módulo lunar (el de luna.js si ya lo exporta) y el suelo; una sola luz dura (el Sol, bajo)
  GL = new THREE.Group(); G.add(GL);
  let Lm = null;
  try { Lm = await import('./luna.js'); } catch (e) { Lm = null; }
  try { if (Lm && Lm.moduloLunar) LM = Lm.moduloLunar(S, 'alto'); } catch (e) { console.error('ERROR ordenador: moduloLunar de luna.js falló; uso el provisional', e); LM = null; }
  LUZ.real = !!LM;
  if (!LM) LM = lmProvisional();
  if (LM.userData.polvo) LM.userData.polvo.cam = S.cam;
  GL.add(LM);
  { const bb = cajaVisible(LM), c = bb.getCenter(V()), sz = bb.getSize(V());
    LUZ.lmC = c; LUZ.lmR = Math.max(sz.x, sz.z, sz.y) / 2; }
  let suelo = null;
  try { if (Lm && Lm.sueloLunar) suelo = Lm.sueloLunar(S); } catch (e) { console.error('ERROR ordenador: sueloLunar de luna.js falló; uso el provisional', e); suelo = null; }
  if (!suelo) suelo = sueloProvisional();
  GL.add(suelo);
  // el Sol como en luna.js (3,4 y 13° sobre el horizonte); con el suelo provisional, algo más fuerte
  const sol = new THREE.DirectionalLight(0xfffaf2, LUZ.real ? 3.4 : 4.2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  const sc = sol.shadow.camera; sc.left = sc.bottom = -7; sc.right = sc.top = 7; sc.near = 1; sc.far = 120; sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  GL.add(sol, sol.target);
  Object.assign(LUZ, { kA, kC, sol, solDir: V(-0.80, 0.225, 0.56).normalize() });
  return { G };
}

// ------------------------------------------------------------------ cámara y rótulos
function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } S.cam.updateMatrixWorld(true); }
// punto del mundo que se ve en (sx, sy) ∈ [−1, 1] a d metros delante de la cámara, y ancho del mundo que ocupa la fracción f del cuadro
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;

// ------------------------------------------------------------------ PLANO «tareas»
// tiempos del plano a partir de las marcas (con la voz de Javi: ordenador 0,26 · sobrecargado 1,00 · programa 2,35 · soltó 3,95 ·
// importante 4,84 · justo 6,28 · posarse 6,84 · dur 7,63; «El ordenador iba sobrecargado.» acaba en ≈ 1,6 y hay un respiro hasta 2,0)
function tiempos(o) {
  const m = o.m || {}, dur = o.dur || 7.63;
  const T = { dur, mO: m.ordenador ?? 0.26, mS: m.sobrecargado ?? 1.00, mP: m.programa ?? 2.35, mSo: m.solto ?? 3.95, mI: m.importante ?? 4.84, mJ: m.justo ?? 6.28, mPo: m.posarse ?? 6.84 };
  T.tIn = Math.max(T.mO + 0.45, T.mS - 0.28);              // corte en lo oscuro: del ordenador por fuera a la caja
  T.tLM = Math.min(dur - 0.3, Math.max(T.mJ + 0.35, T.mPo - 0.08));   // corte seco al módulo lunar, justo antes de «posarse»
  const { tIn, mS } = T;
  T.lleg = { a0: tIn - 0.95, a1: tIn - 0.70, a2: tIn - 0.42, a3: tIn + 0.06, a4: lerp(tIn, mS, 0.62), a5: mS - 0.02,
    b0: mS + 0.16, b1: mS + 0.33, b2: mS + 0.50, c0: mS + 0.66, c1: mS + 0.88 };
  return T;
}

export function plano(S, nombre, tl, o = {}) {
  const T = tiempos(o);
  GA.visible = tl < T.tIn; GC.visible = tl >= T.tIn && tl < T.tLM; GL.visible = tl >= T.tLM;
  if (GA.visible) return planoOrdenador(S, tl, T);
  if (GC.visible) return planoCaja(S, tl, T);
  return planoLuna(S, tl, T);
}

// 1) «El ordenador»: el AGC entero en tres cuartos, en el estudio; la cámara se acerca a los módulos (cada vez más deprisa) y entra en lo oscuro
function planoOrdenador(S, tl, T) {
  const k = Math.pow(cl(tl / T.tIn), 2.2);   // tranquilo al principio (se ve la caja entera), deprisa al final (ya en lo oscuro)
  const tgt = V(lerp(0.0, -0.150, k), lerp(0.080, 0.166, k), lerp(0.0, 0.0, k));
  camara(S, orbita(tgt, lerp(2.05, 0.14, k), lerp(1.22, 1.10, k), lerp(0.66, 1.15, k)), tgt, 30);
  const fundido = sm(tl, T.tIn - 0.22, T.tIn - 0.04);
  return { entorno: 'softbox', entornoOpc: { int: 0.6, rot: 2.3 }, rotulos: [], fundido, exposicion: 1.0 };
}

// 2) La caja de tareas
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function planoCaja(S, tl, T) {
  const { mS, mP, mSo, mJ } = T;
  // color: se tiñe de rojo apagado cuando ya no cabe nada; vuelve al dorado cuando suelta lo que sobra
  const kr = sm(tl, mS - 0.02, mS + 0.30) * (1 - sm(tl, mSo + 0.30, mSo + 0.85));
  M.caja.color.copy(ORO).lerp(ROJO, kr);
  // trampillas: se abren de golpe en «soltó» (todas menos la del bloque importante) hasta quedar colgando en vertical (abiertas del todo:
  // el bloque cae sin rozarlas) y se cierran cuando ya ha caído todo
  const ab = (PI / 2 - 0.01) * eo(cl((tl - mSo) / 0.10)) * (1 - eio(cl((tl - (mSo + 0.55)) / 0.30)));
  for (const t of CAJA.tram) { const imp = t.i === IMP[0] && t.j === IMP[1]; t.piv.rotation.x = imp ? 0 : t.s * ab; }
  // bloques
  const out = { pos: V(), q: new THREE.Quaternion() };
  let rapido = false;   // ¿algún bloque a la vista cae a más de ≈ 0,8 m/s? → desenfoque de movimiento
  for (const B of CAJA.bloques) {
    const m = B.m, tLand = T.lleg[B.t], tau = tl - tLand;
    m.visible = true;
    if (tau < 0 && tau > -0.28 && -tau * GRAV > 0.8) rapido = true;   // los últimos 0,28 s de la caída: ya dentro del cuadro
    if (B.rebosa) {
      const P = VUELCO[B.rebosa].p;
      if (tau < 0) { out.pos.copy(P).add(V(0, 0.5 * GRAV * tau * tau, 0)); out.q.identity(); }
      else poseVuelco(B, tau, out);
      m.position.copy(out.pos); m.quaternion.copy(out.q);
      if (out.pos.y < -0.45 || out.pos.y > 0.7) m.visible = false;
      else if (tau > 0.2 && out.pos.y > -0.2) rapido = true;
      continue;
    }
    const y0 = YB + B.n * BQ.b, P = V(cx(B.i) + (B.dx || 0), y0, cz(B.j) + (B.dz || 0));
    let y = y0, rx = 0, rz = 0, ry = B.yaw || 0;
    if (tau < 0) { y = y0 + 0.5 * GRAV * tau * tau; ry += 0.25 * (rnd(B.i * 7 + B.j * 3 + B.n) - 0.5) * sm(-tau, 0.02, 0.25); }
    else {   // al llegar: un saltito de pocos milímetros y un leve cabeceo que se apagan (subido lo que baja la esquina al cabecear: no se
      // mete en el bloque de debajo ni en el fondo)
      const a = Math.exp(-tau / 0.045);
      rx = 0.03 * a * Math.sin(tau * 2 * PI / 0.07 + B.i); rz = 0.025 * a * Math.sin(tau * 2 * PI / 0.08 + B.j);
      y += 0.0035 * a * Math.abs(Math.sin(tau * 2 * PI / 0.085)) + 0.5 * BQ.b * (Math.abs(Math.sin(rx)) + Math.abs(Math.sin(rz)));
    }
    // «soltó»: los de las celdas que se abren caen fuera (los de encima, detrás de los de abajo)
    // (vuelcan con el pie hacia el centro de la caja y se apartan 3 mm de su pared: así no rozan la trampilla, que cuelga de esa pared)
    const suelto = !(B.i === IMP[0] && B.j === IMP[1]);
    let dzs = 0;
    if (suelto && tl > mSo) {
      const s = Math.max(0, tl - mSo - 0.015 - 0.045 * rnd(B.i * 3.3 + B.j * 1.7 + 0.4) - 0.03 * B.n);
      y -= 0.5 * GRAV * s * s; if (s * GRAV > 0.8 && y > -0.2) rapido = true;
      rx += (B.j === 0 ? 1 : -1) * 3.2 * s * s * (1 + 0.3 * B.n); rz += (rnd(B.i * 5 + B.n) - 0.5) * 2.0 * s * s;
      dzs = (B.j === 0 ? -1 : 1) * 0.003 * sm(s, 0, 0.07);
    }
    if (tau < 0 && y > 0.75) m.visible = false;
    if (y < -0.45) m.visible = false;
    m.position.set(P.x, y, P.z + dzs); m.quaternion.setFromEuler(_e.set(rx, ry, rz));
  }
  // cámara: tres cuartos desde delante y arriba, a la deriva lenta. Dos acentos, cada uno con su idea: en «programa» se acerca un poco al
  // bloque importante (el programa sabe cuál es); en «justo», empujón hacia el único que queda (lo más rápido, en la palabra)
  const kd = cl((tl - T.tIn) / Math.max(0.5, mP - T.tIn)), kp = eio(sm(tl, mP, mSo - 0.15)), kj = eio(sm(tl, (T.mI + mJ) / 2, mJ + 0.6));
  const BI = V(cx(IMP[0]), YB + BQ.b / 2, cz(IMP[1])), T1 = V(BI.x, BI.y + 0.004, BI.z - 0.004);
  const tgt = V(0, 0.050, -0.004).lerp(T1, 0.25 * kp).lerp(T1, kj);
  const dist = lerp(lerp(lerp(0.775, 0.745, kd), 0.635, kp), 0.45, kj);
  camara(S, orbita(tgt, dist, lerp(0.30, 0.22, kj), lerp(lerp(0.64, 0.66, kp), 0.82, kj)), tgt, 30);
  // rótulo «• GUIAR LA NAVE» con su línea al bloque, desde «programa»
  const cam = S.cam, d = 0.25, rot = [], op = sm(tl, mP - 0.02, mP + 0.16);
  if (op > 0) {
    const bI = CAJA.bloques.find(B => B.imp).m;
    rot.push({ txt: 'GUIAR LA NAVE', punto: true, pos: enPantalla(cam, 0, 0.75, d), w: anchoPant(cam, 0.62, d), op,
      linea: bI.localToWorld(V(0, BQ.b / 2, 0)), lineaDesde: enPantalla(cam, 0, 0.705, d) });
  }
  const fundido = 1 - sm(tl, T.tIn, T.tIn + 0.14);
  // sin desenfoque de movimiento: con 3 subfotogramas los bloques que caen salían repetidos y transparentes, como si se atravesaran
  void rapido;
  return { entorno: 'softbox', entornoOpc: { int: 0.45, rot: 2.3 }, rotulos: rot, fundido, exposicion: 1.0 };
}

// 3) «para posarse»: el módulo lunar sigue bajando tranquilo; la cámara a su altura, a un lado, con el suelo debajo y el horizonte arriba
// (contrapicado suave: el módulo contra el cielo negro, el horizonte de la Luna abajo; baja despacio respecto a la cámara)
function planoLuna(S, tl, T) {
  const s = tl - T.tLM, R = LUZ.lmR || 4.5, alt = 30 - 1.2 * s;
  LM.position.set(-LUZ.lmC.x, alt - LUZ.lmC.y, -LUZ.lmC.z); LM.rotation.set(0, 0, 0);   // el centro de su caja, a la altura alt
  if (LM.userData.motor) LM.userData.motor(1, { t: tl });           // motor de descenso encendido (en el vacío casi no se ve)
  if (LM.userData.sondasSuelo) LM.userData.sondasSuelo(-1000);     // sondas rectas: aún lejos del suelo
  const C = V(0, alt, 0), dist = R * 7.0, camY = 30 - 1.6 * R - 0.25 * s, pitch = 0.122;   // cámara 7° hacia arriba: horizonte abajo
  camara(S, V(-dist * 0.55, camY, dist * 0.84), V(0, camY + Math.tan(pitch) * dist, 0), 35);
  const sol = LUZ.sol; sol.target.position.copy(C); sol.position.copy(C).addScaledVector(LUZ.solDir, 60); sol.target.updateMatrixWorld();
  return { entorno: 'softbox', entornoOpc: { int: LUZ.real ? 0 : 0.04, rot: 0, fondo: 0x000000 }, rotulos: [], fundido: 0, exposicion: 1.0 };
}

export const DBG = { get CAJA() { return CAJA; }, get M() { return M; }, LUZ };
