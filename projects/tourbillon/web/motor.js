// «El Bugatti Tourbillon por dentro» — motor.js: EL V16 DE 8,3 L SIN TURBO, SU CAJA DE CAMBIOS Y LOS CUATRO TURBOS «FANTASMA».
//
// QUÉ ES (FUENTES.md y lo razonable): V16 a 90° atmosférico (desarrollado con Cosworth), 8,3 l, 9.000 rpm, 1.000 CV, 252 kg, cigüeñal de casi
// un metro. Banco A a la izquierda (+X) con los cilindros 1–8 de delante (cara z0, la que da a la cabina) hacia atrás; banco B a la derecha
// (−X) con los 9–16, desplazado hacia atrás el grueso de una biela (dos bielas por muñequilla, lado a lado). Cuatro árboles de levas, cuatro
// válvulas por cilindro con empujadores de vaso, bujía en el centro de la cámara de techo a dos aguas con su bobina encima. Admisión en la V
// (caja de aire de carbono con 16 conductos, mariposas e inyectores), escapes por fuera (colectores 4 en 1), cárter seco (cárter plano y bomba
// de aceite de varias etapas), tapa de la distribución delante y, detrás, la caja de doble embrague de 8 marchas con el diferencial en el eje
// trasero y la cara de montaje del motor eléctrico trasero (lo hace electrico.js).
//
// COORDENADAS: las del coche (layout.js): metros, +Y arriba, el coche mira a +Z, +X = izquierda. Cigüeñal a lo largo de z en y = L.motor.eje.
// Dentro de cada banco se dibuja en su «plano del banco»: u = distancia a lo largo del eje de los cilindros desde el eje del cigüeñal, v =
// lado (v > 0 hacia fuera de la V: el lado del escape; v < 0 hacia la V: el de la admisión). El banco B es el espejo del A (x → −x) movido
// DESF hacia atrás.
//
// CÓMO FUNCIONA (todo sale de e.cig): biela-manivela de verdad en una V a 90°; cigüeñal de 8 muñequillas a 45° unas de otras (cada ángulo
// una vez), así un V16 a 90° con bielas compartidas explota con regularidad cada 45°. Gira en el sentido de las agujas del reloj visto desde
// delante. ORDEN DE ENCENDIDO: 1-11-7-13-8-14-2-12-15-4-16-3-10-5-9-6 (alterna bancos salvo dos veces por ciclo; cig = 0: el cilindro 1 en el
// punto muerto superior al empezar su explosión). Válvulas: admisión abre 15° antes del PMS de cruce y cierra 85° después del PMI (280°),
// escape abre 60° antes del PMI y cierra 35° después del PMS (275°); alzada 9 / 8,5 mm. Cada leva está calculada a partir de esa ley de
// alzada (perfil de la leva = envolvente del vaso plano), así el vaso toca siempre la leva.
//
// EL CORTE (estado `corte`): un plano z = zp que avanza desde delante de la tapa de la distribución hasta el eje del cilindro 1. La carcasa
// (bloque, culatas, tapas, cárter, admisión, escape) se recorta con ese plano y la cara cortada es una TAPA plana pintada en un lienzo: para
// cada zp se dibuja la sección exacta de las mismas primitivas con las que está hecho el 3D (contornos extruidos a lo largo de z, cilindros
// perpendiculares a z, conductos de sección variable cuyo eje está en un plano z = cte, tubos 3D), rellenando lo macizo y borrando los
// huecos; por esos huecos se ven sus paredes (mallas con las normales hacia dentro). El mecanismo no se corta.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYOUT } from './layout.js';
import { torno, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const V2 = (x, y) => new THREE.Vector2(x, y);
const PI = Math.PI, TAU = 2 * PI, D2R = PI / 180;
const k2 = v => new THREE.Vector2(v, v);

// ================================================================== MEDIDAS (de layout.js; los tamaños de las piezas son míos)
const L = LAYOUT, LM = L.motor;
const EJE = LM.eje;                                   // y del eje del cigüeñal
const Z0 = LM.z0, Z1 = LM.z1;                         // caras delantera y trasera del bloque
const RB = LM.diametro / 2;                           // radio del cilindro
const RC = LM.carrera / 2;                            // radio de la manivela
const LB = 0.152;                                     // biela (entre centros)
const HC = 0.028;                                     // altura de compresión del pistón (bulón → cabeza)
const UD = RC + LB + HC + 0.0002;                     // cara superior del bloque (junta) a lo largo del eje del banco
const UH = UD + 0.0012;                               // cara inferior de la culata (junta de 1,2 mm)
const DESF = 0.024;                                   // banco B desplazado hacia atrás (grueso de una biela)
const EF = 0.072;                                     // de la cara delantera al eje del cilindro 1
const PASO = (Z0 - Z1 - 2 * EF - DESF) / 7;           // entre cilindros del mismo banco (≈ 110 mm)
const ZC = i => (i < 8 ? Z0 - EF - i * PASO : Z0 - EF - DESF - (i - 8) * PASO);   // z del eje del cilindro i (0–15) = cilindro i + 1
const ZM = j => Z0 - EF - DESF / 2 + PASO / 2 - j * PASO;   // z del centro del apoyo de bancada j (0–8)
const BW = 0.022;                                     // ancho de los apoyos de bancada (tabiques)
// camisas, agua, bloque
const R_LO = 0.0465, R_JI = 0.0505, R_JO = 0.0590;    // camisa (fuera), agua (dentro / fuera)
const U_BB = 0.120, U_LB = 0.117, U_JB = 0.140, U_JT = UD - 0.0045;   // fondo del cilindro, de la camisa, del agua; techo del agua
const V_BL = 0.066;                                   // medio ancho del bloque a la altura de la junta
const XSK = 0.125, XSKO = 0.133, YRAIL = -0.092;      // faldón del cárter (dentro, fuera) y cara de abajo (relativo al eje)
const YCC = 0.1234;                                   // techo del cárter en el centro (relativo al eje)
// culata (plano del banco)
const ROOF = 0.012, GI = 13 * D2R, GE = 14 * D2R;     // altura del techo a dos aguas y ángulos de las válvulas
const VS_I = -0.0175, VS_E = 0.0185;                  // v del centro de los asientos (admisión, escape)
const ZV_I = 0.0175, ZV_E = 0.016;                    // ± z de cada válvula respecto al eje del cilindro
const RV_I = 0.016, RV_E = 0.0135, RT_I = 0.0135, RT_E = 0.0115;   // radio de la cabeza de la válvula y de su garganta
const LIFT_I = 0.0090, LIFT_E = 0.0085, RBASE = 0.0175;            // alzadas y círculo base de las levas
const S_TOP = 0.1085;                                 // del asiento a la cara de arriba del vaso (válvula cerrada)
const S_CAM = S_TOP + RBASE;                          // del asiento al eje del árbol de levas
const U_FLOOR = UD + 0.108;                           // suelo de la cámara de levas
const U_JOINT = UD + 0.132;                           // junta culata / tapa de levas
const U_TOP = UD + 0.172;                             // lo alto de la tapa de levas
const roofU = v => UD + ROOF + (v < 0 ? v * Math.tan(GI) : -v * Math.tan(GE));   // techo de la cámara
const DIR_I = [-Math.sin(GI), Math.cos(GI)], DIR_E = [Math.sin(GE), Math.cos(GE)]; // ejes de las válvulas (v, u), del asiento a la leva
const SEAT_I = [VS_I, roofU(VS_I)], SEAT_E = [VS_E, roofU(VS_E)];                 // asientos (v, u)
const CAM_I = [SEAT_I[0] + DIR_I[0] * S_CAM, SEAT_I[1] + DIR_I[1] * S_CAM];       // ejes de los árboles de levas (v, u)
const CAM_E = [SEAT_E[0] + DIR_E[0] * S_CAM, SEAT_E[1] + DIR_E[1] * S_CAM];
// el plano del corte: de delante de la tapa de la distribución (corte = 0) al eje del cilindro 1 (corte = 1)
const Z_FRENTE = Z0 + 0.052, Z_CORTE = ZC(0);

// ================================================================== CINEMÁTICA (funciones puras)
// Bancos: ángulo del eje de los cilindros desde +Y hacia +X; a = eje, n = lado de fuera (escape)
const BANCO = [0, 1].map(b => { const s = b ? -1 : 1, al = s * PI / 4; return { s, al, a: [Math.sin(al), Math.cos(al)], n: [s * Math.cos(al), -s * Math.sin(al)] }; });
const xyDe = (b, u, v) => [u * BANCO[b].a[0] + v * BANCO[b].n[0], EJE + u * BANCO[b].a[1] + v * BANCO[b].n[1]];   // plano del banco → coche (x, y)
// Manivelas: ángulo de cada muñequilla (desde +Y hacia +X) con cig = 0. Cada múltiplo de 45° una vez; simétrico respecto al centro
// (la 9 − k a 180° de la k), lo que equilibra las fuerzas de primer orden.
const MANIV = [45, 135, 270, 0, 180, 90, 315, 225].map(a => a * D2R);
// PMS de explosión de cada cilindro (grados de cigüeñal, ciclo de 720°). Banco A en el PMS cuando su muñequilla mira a +45°; el B, 90° antes.
const FUEGO = [0, 270, 495, 405, 585, 675, 90, 180, 630, 540, 45, 315, 135, 225, 360, 450];
export const ORDEN = FUEGO.map((f, i) => [f, i + 1]).sort((a, b) => a[0] - b[0]).map(x => x[1]);   // 1-11-7-13-8-14-2-12-15-4-16-3-10-5-9-6
(function comprobar() {   // cada 45° uno, y cada uno en su PMS
  const vistos = new Set(FUEGO); if (vistos.size !== 16 || FUEGO.some(f => f % 45)) console.error('ERROR motor: encendido no regular');
  FUEGO.forEach((f, i) => { const k = i % 8, b = i < 8 ? 0 : 1, pms = ((BANCO[b].al - MANIV[k]) / D2R % 360 + 360) % 360; if (Math.abs(pms - f % 360) > 1e-6) console.error('ERROR motor: cilindro', i + 1, 'fuera de su PMS'); });
})();
const fase = (i, cig) => (((cig / D2R - FUEGO[i]) % 720) + 720) % 720;   // grados desde su PMS de explosión
// pistón i a cig: distancia del bulón al eje del cigüeñal a lo largo del eje del banco, y ángulo de la biela
function piston(i, cig) {
  const b = i < 8 ? 0 : 1, psi = MANIV[i % 8] + cig, be = psi - BANCO[b].al;
  const sb = RC * Math.sin(be), s = RC * Math.cos(be) + Math.sqrt(LB * LB - sb * sb);
  return { s, psi, be, b };
}
// ley de alzada (0–1) a x grados de cigüeñal desde que abre, duración D: desaceleración uniforme en el centro (punta de leva redonda)
const TAU1 = 0.72;
function ley(x, D) {
  if (x <= 0 || x >= D) return 0;
  const t = Math.abs(x - D / 2) / (D / 2);
  return t <= TAU1 ? 1 - t * t / TAU1 : (1 - t) * (1 - t) / (1 - TAU1);
}
const VAL = { adm: { abre: 345, dur: 280, L: LIFT_I }, esc: { abre: 120, dur: 275, L: LIFT_E } };
const alzada = (i, cig, q) => { const c = VAL[q]; return c.L * ley(((fase(i, cig) - c.abre) % 720 + 720) % 720, c.dur); };

// ================================================================== GEOMETRÍA: utilidades
// matriz del plano de un banco: local x = v, y = u, z = z (para el banco A; el B se hace con espejar)
const M_BANCO_A = new THREE.Matrix4().set(BANCO[0].n[0], BANCO[0].a[0], 0, 0, BANCO[0].n[1], BANCO[0].a[1], 0, EJE, 0, 0, 1, 0, 0, 0, 0, 1);
const enBancoA = g => g.applyMatrix4(M_BANCO_A);
// espejo x → −x (con las caras dadas la vuelta para que sigan mirando hacia fuera) y movida dz
function espejar(g, dz = 0) {
  const e = g.clone(); e.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)); if (dz) e.translate(0, 0, dz);
  if (e.index) { const I = e.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } e.index.needsUpdate = true; }
  else { for (const n in e.attributes) { const A = e.attributes[n], k = A.itemSize; for (let i = 0; i < A.count; i += 3) for (let c = 0; c < k; c++) { const t = A.array[(i + 1) * k + c]; A.array[(i + 1) * k + c] = A.array[(i + 2) * k + c]; A.array[(i + 2) * k + c] = t; } A.needsUpdate = true; } }
  return e;
}
// da la vuelta a una malla (las normales hacia dentro: paredes de los huecos)
function alReves(g) {
  if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
  else { const ns = Object.keys(g.attributes); for (let i = 0; i < g.attributes.position.count; i += 3) for (const n of ns) { const A = g.attributes[n], k = A.itemSize; for (let c = 0; c < k; c++) { const t = A.array[(i + 1) * k + c]; A.array[(i + 1) * k + c] = A.array[(i + 2) * k + c]; A.array[(i + 2) * k + c] = t; } } }
  const N = g.attributes.normal; if (N) for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  return g;
}
const Z1V = V(0, 0, 1), Y1V = V(0, 1, 0);
// orienta una geometría hecha a lo largo de +Y (o de +Z con desde = Z1V) para que ese eje vaya a dir, y la pone en p0
function orientar(g, p0, dir, desde = Y1V, giro = 0) { if (giro) { if (desde === Y1V) g.rotateY(giro); else g.rotateZ(giro); } g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(desde, dir.clone().normalize())); g.translate(p0.x, p0.y, p0.z); return g; }
// sólido de revolución alrededor de +Y desde un perfil CERRADO [[r, y], …] (normales hacia fuera, aristas vivas)
const areaP = p => { let A = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; A += x1 * y2 - x2 * y1; } return A / 2; };
function revY(perfil, n = 40, pl = 0.6) {
  const p = perfil.slice(); if (areaP(p) < 0) p.reverse();
  const g = torno([...p, p[0]], n);            // alrededor de z, pts [r, z]
  g.rotateX(-PI / 2);                          // z → y
  return toCreasedNormals(g, pl);
}
// perfil ABIERTO (r, y) alrededor de +Y (para piezas huecas o superficies): normales según el sentido del perfil
function revYabierto(perfil, n = 40, pl = 0.6, dentro = false) { const g = torno(dentro ? perfil.slice().reverse() : perfil, n); g.rotateX(-PI / 2); return toCreasedNormals(g, pl); }
// extrusión en z de z0 a z1 con bisel que NO agranda la pieza (f(d) → { c: contorno, h: agujeros } metidos d)
function extr(f, z0, z1, b = 0, seg = 2, cs = 6, pl = 0.55) {
  const bs = b * 0.9, { c, h = [] } = f(bs), s = new THREE.Shape(c.map(p => p.isVector2 ? p : V2(p[0], p[1])));
  for (const a of h) s.holes.push(new THREE.Path(a.map(p => p.isVector2 ? p : V2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-5, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: bs, bevelSegments: seg, curveSegments: cs });
  g.translate(0, 0, z0 + b); return toCreasedNormals(g, pl);
}
// desplaza un polígono [[x, y], …] (antihorario) d hacia dentro (d > 0) o hacia fuera (d < 0), esquinas a inglete limitadas
function offsetPoli(P, d) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    let e1x = b[0] - a[0], e1y = b[1] - a[1], l1 = Math.hypot(e1x, e1y) || 1; e1x /= l1; e1y /= l1;
    let e2x = c[0] - b[0], e2y = c[1] - b[1], l2 = Math.hypot(e2x, e2y) || 1; e2x /= l2; e2y /= l2;
    const n1 = [-e1y, e1x], n2 = [-e2y, e2x];   // normales hacia dentro (antihorario: a la izquierda)
    let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const lm = Math.hypot(mx, my) || 1; mx /= lm; my /= lm;
    const k = Math.min(3, 1 / Math.max(0.2, mx * n1[0] + my * n1[1]));
    out.push([b[0] + mx * d * k, b[1] + my * d * k]);
  }
  return out;
}
// redondea las esquinas de un polígono [[x, y], …] con arcos de radio r (r puede ser un número o un array por vértice)
function redondear(pts, r, n = 6) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const rr0 = Array.isArray(r) ? r[i] : r, p = pts[(i - 1 + N) % N], v = pts[i], q = pts[(i + 1) % N];
    const l1 = Math.hypot(p[0] - v[0], p[1] - v[1]), l2 = Math.hypot(q[0] - v[0], q[1] - v[1]);
    const u1 = [(p[0] - v[0]) / l1, (p[1] - v[1]) / l1], u2 = [(q[0] - v[0]) / l2, (q[1] - v[1]) / l2], ang = Math.acos(cl(u1[0] * u2[0] + u1[1] * u2[1], -1, 1));
    if (ang > PI * 0.97 || !(rr0 > 0)) { out.push(v); continue; }
    const t = Math.min(rr0 / Math.tan(ang / 2), l1 * 0.48, l2 * 0.48), rr = t * Math.tan(ang / 2);
    const a = [v[0] + u1[0] * t, v[1] + u1[1] * t], b = [v[0] + u2[0] * t, v[1] + u2[1] * t];
    const bx = u1[0] + u2[0], by = u1[1] + u2[1], lb = Math.hypot(bx, by), dc = rr / Math.sin(ang / 2), c = [v[0] + bx / lb * dc, v[1] + by / lb * dc];
    const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let da = Math.atan2(b[1] - c[1], b[0] - c[0]) - a0;
    while (da > PI) da -= TAU; while (da < -PI) da += TAU;
    for (let k = 0; k <= n; k++) out.push([c[0] + Math.cos(a0 + da * k / n) * rr, c[1] + Math.sin(a0 + da * k / n) * rr]);
  }
  return out;
}
const ccw = P => (areaP(P) < 0 ? P.slice().reverse() : P);
const circ = (cx, cy, r, m = 40, a0 = 0) => Array.from({ length: m }, (_, i) => [cx + Math.cos(a0 + i / m * TAU) * r, cy + Math.sin(a0 + i / m * TAU) * r]);
const rrect = (x0, y0, x1, y1, r, n = 5) => redondear([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);
// pasa un polígono del plano del banco (v, u) al plano del coche (x, y) del banco b
const vuAxy = (P, b = 0) => P.map(([v, u]) => xyDe(b, u, v));
// cilindro abierto a lo largo de +Y de y0 a y1 (radio r), con las normales hacia dentro si dentro
function cilY(r, y0, y1, n = 40, dentro = false) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, n, 1, true); g.translate(0, (y0 + y1) / 2, 0);
  return dentro ? alReves(g) : g;
}
// tubo por una curva 3D con los extremos cerrados (para que haga sombra y se vea macizo)
function tuboCerrado(curva, segs, r, rs = 12) {
  const g = new THREE.TubeGeometry(curva, segs, r, rs, false), tapas = [];
  for (const [t, sg] of [[0, -1], [1, 1]]) {
    const p = curva.getPointAt(t), d = curva.getTangentAt(t).multiplyScalar(sg), c = new THREE.CircleGeometry(r, rs);
    orientar(c, p, d, Z1V); tapas.push(c);
  }
  const lim = x => { x.deleteAttribute('uv'); return x.index ? x.toNonIndexed() : x; };
  return mergeGeometries([lim(g), ...tapas.map(lim)]);
}
// muelle helicoidal a lo largo de +Y (de 0 a Lm) con espiras de asiento en los extremos
function muelle(rc, rw, Lm, vueltas, seg = 90, rs = 6) {
  const pts = [], e = 0.55 / vueltas;
  for (let i = 0; i <= seg; i++) { const t = i / seg, a = t * vueltas * TAU;
    const y = t < e ? rw * (t / e) : t > 1 - e ? Lm - rw * ((1 - t) / e) : lerp(rw, Lm - rw, (t - e) / (1 - 2 * e)); pts.push(V(Math.cos(a) * rc, y, Math.sin(a) * rc)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, rw, rs, false);
}
// casco convexo 2D (para las muñequillas y los contrapesos)
function casco(P) {
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
const limpia = g => { const r = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(r.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') r.deleteAttribute(n); if (!r.attributes.uv) r.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(r.attributes.position.count * 2), 2)); return r; };
const fundir = L => mergeGeometries(L.filter(Boolean).map(limpia));
// UV en metros (proyección por la normal dominante): para las texturas de fundición
function uvMetros(g, m = 0.25) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; uv[2 * i] = a / m; uv[2 * i + 1] = b / m; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

// @@SIGUE@@
