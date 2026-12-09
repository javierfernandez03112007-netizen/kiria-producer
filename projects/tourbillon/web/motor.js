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

// ================================================================== TEXTURAS (procedurales, una sola vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  const N = 256;
  // fundición de aluminio: grano fino de arena
  const fund = normalMap(blur(ruido(N, N, 3, 4, 11), N, N, 1), N, N, 2.6);
  // mecanizado / cepillado: rayas finas en una dirección
  const r2 = ruido(N, N, 24, 3, 7), h2 = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h2[y * N + x] = rnd(y * 13.17 + 0.37) * 0.55 + r2[y * N + x] * 0.45;
  const mec = normalMap(blur(h2, N, N, 0), N, N, 1.4);
  // fibra de carbono: sarga 2×2 (8 × 8 mechas por baldosa) con su brillo distinto según la dirección de la mecha
  const hc = new Float32Array(N * N), cc = new Float32Array(N * N), T = N / 8;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = Math.floor(x / T), j = Math.floor(y / T), fx = (x % T) / T, fy = (y % T) / T, urd = ((i + j) % 4) < 2;
    hc[y * N + x] = urd ? 0.55 + 0.45 * Math.sin(PI * fy) * (0.85 + 0.15 * Math.sin(TAU * 3 * fx)) : 0.55 + 0.45 * Math.sin(PI * fx) * (0.85 + 0.15 * Math.sin(TAU * 3 * fy));
    cc[y * N + x] = urd ? 0.17 + 0.05 * Math.sin(PI * fy) : 0.12 + 0.04 * Math.sin(PI * fx);
  }
  const carbN = normalMap(blur(hc, N, N, 1), N, N, 3.0), carbC = texDe(cc, N, N, v => v, true);
  // bruñido de las camisas: rayado cruzado muy fino
  const hb = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hb[y * N + x] = 0.5 * rnd(Math.floor((x + y) / 2) * 3.1) + 0.5 * rnd(Math.floor((x - y + N) / 2) * 5.7 + 9);
  const brun = normalMap(hb, N, N, 0.8);
  // cara del corte: mecanizado con el planeado (arcos muy suaves de la fresa)
  const hp = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - N / 2, y + N * 1.6); hp[y * N + x] = 0.5 + 0.5 * Math.sin(d * 0.9) * 0.4 + 0.3 * rnd(x * 7.3 + y * 1.1); }
  const plan = normalMap(blur(hp, N, N, 1), N, N, 0.7);
  TX = { fund, mec, carbN, carbC, brun, plan };
  for (const t of Object.values(TX)) t.anisotropy = 1;   // SwiftShader: el filtrado anisótropo multiplica las lecturas de textura
  return TX;
}

// ================================================================== EL PLANO DEL CORTE y los planos de los árboles de levas (en el mundo)
// Se queda lo que está DETRÁS del plano (z ≤ zp): normal (0, 0, −1) y constante zp. set() los pasa al mundo con la matriz de G.
const PLANO = new THREE.Plane(V(0, 0, -1), 10), PLANO_LA = new THREE.Plane(V(0, 0, -1), 10), PLANO_LB = new THREE.Plane(V(0, 0, -1), 10);
// «huecos» por los que se ve de un conducto cortado al siguiente (las bocas de los conductos de los cilindros 1 y 9 en la cara de la culata):
// los materiales de la carcasa no pintan lo que queda dentro de estos cilindros cortos (eje, radio, medio largo). En coordenadas del coche:
// las mallas de la carcasa cuelgan de G sin moverse, así su posición local ES la del coche y no hay que tocar nada en set().
const NH = 8, U_HOY = { uHA: { value: Array.from({ length: NH }, () => new THREE.Vector4(0, -99, 0, 0)) }, uHB: { value: Array.from({ length: NH }, () => new THREE.Vector4(0, 1, 0, 0)) } };
// gargantas de las válvulas (cilindros 1 y 9): el suelo de los conductos se abre donde sube la garganta y el techo donde pasa el vástago
const NG = 8, U_GAR = { uGA: { value: Array.from({ length: NG }, () => new THREE.Vector4(0, -99, 0, 0)) }, uGB: { value: Array.from({ length: NG }, () => new THREE.Vector4(0, 1, 0, 0)) } };
function conPosLocal(s) {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvLoc = transformed;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;');
}
function conHuecos(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uHA = U_HOY.uHA; s.uniforms.uHB = U_HOY.uHB; conPosLocal(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uHA[${NH}]; uniform vec4 uHB[${NH}];`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
for (int i = 0; i < ${NH}; i++) { vec3 d = vLoc - uHA[i].xyz; float s = dot(d, uHB[i].xyz);
  if (abs(s) < uHB[i].w && dot(d, d) - s * s < uHA[i].w * uHA[i].w) discard; }`);
  };
  m.customProgramCacheKey = () => 'huecos' + NH;
  return m;
}
function conGargantas(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uGA = U_GAR.uGA; s.uniforms.uGB = U_GAR.uGB; conPosLocal(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uGA[${NG}]; uniform vec4 uGB[${NG}];`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
for (int i = 0; i < ${NG}; i++) { vec3 d = vLoc - uGA[i].xyz; float s = dot(d, uGB[i].xyz), r2 = dot(d, d) - s * s;
  if (s > -0.002 && s < uGB[i].w && r2 < uGA[i].w * uGA[i].w) discard;
  if (s >= uGB[i].w && s < uGB[i].w + 0.045 && r2 < 0.0041 * 0.0041) discard; }`);
  };
  m.customProgramCacheKey = () => 'gargantas' + NG;
  return m;
}

// ================================================================== MATERIALES (todo en grises; cada pieza por su tono y su acabado)
const MT = {};
const VID = { op: [], fade: [] };   // las mallas de la carcasa: opacas y su gemela que se desvanece (fantasma)
function materiales() {
  const T = texturas(), C = m => { m.clippingPlanes = [PLANO]; m.clipShadows = true; return m; };
  const std = o => new THREE.MeshStandardMaterial(o);
  // carcasa (se corta con el plano): aluminio fundido, aluminio mecanizado, magnesio de las tapas, carbono, titanio de los escapes
  MT.aluF = conHuecos(C(std({ color: 0xc3c6c9, metalness: 0.55, roughness: 0.5, normalMap: T.fund, normalScale: k2(0.14) })));
  MT.aluM = conHuecos(C(std({ color: 0xd2d5d8, metalness: 0.85, roughness: 0.27, normalMap: T.mec, normalScale: k2(0.18) })));
  MT.mag = conHuecos(C(std({ color: 0x6b6f73, metalness: 0.35, roughness: 0.42, normalMap: T.fund, normalScale: k2(0.10) })));
  MT.carb = conHuecos(C(std({ color: 0xffffff, map: T.carbC, metalness: 0.1, roughness: 0.3, normalMap: T.carbN, normalScale: k2(0.55) })));
  MT.tit = conHuecos(C(std({ color: 0x9a9ea2, metalness: 0.9, roughness: 0.33, normalMap: T.mec, normalScale: k2(0.12), side: THREE.DoubleSide })));
  MT.aluMd = conHuecos(C(MT.aluM.clone())); MT.aluMd.side = THREE.DoubleSide;   // trompetas (tubos abiertos: se ven por dentro)
  MT.goma = C(std({ color: 0x232527, metalness: 0, roughness: 0.62 }));
  MT.torn = C(std({ color: 0x74787c, metalness: 1, roughness: 0.3 }));
  // paredes de los huecos cortados (por dentro de la fundición) y de las camisas bruñidas
  MT.int = C(std({ color: 0x9da1a5, metalness: 0.45, roughness: 0.62, normalMap: T.fund, normalScale: k2(0.16) }));
  MT.port = conGargantas(C(MT.int.clone()));
  MT.camisa = C(std({ color: 0xb4b8bc, metalness: 0.9, roughness: 0.24, normalMap: T.brun, normalScale: k2(0.12) }));
  // mecanismo (NO se corta)
  MT.aceroF = std({ color: 0x8c9094, metalness: 1, roughness: 0.34, normalMap: T.fund, normalScale: k2(0.07) });
  MT.aceroP = std({ color: 0xb8bcc0, metalness: 1, roughness: 0.18 });
  MT.piston = std({ color: 0xc7cacd, metalness: 0.9, roughness: 0.28, normalMap: T.mec, normalScale: k2(0.05) });
  MT.anillo = std({ color: 0x45484b, metalness: 1, roughness: 0.28 });
  MT.muelle = std({ color: 0x62666a, metalness: 1, roughness: 0.36 });
  MT.ceram = std({ color: 0xececea, metalness: 0, roughness: 0.2 });
  MT.bujia = std({ color: 0xc2c6ca, metalness: 1, roughness: 0.22 });
  MT.bobina = C(std({ color: 0x2c2e31, metalness: 0.05, roughness: 0.45, side: THREE.DoubleSide }));
  // la cara cortada del acero (frente del cigüeñal y los árboles de levas): gris claro mate, como la tapa del corte
  MT.corteAcero = std({ color: 0xa9adb1, metalness: 0.3, roughness: 0.5 });
  // árboles de levas: se cortan con su propio plano (un poco por delante del corte, para que se vean las levas del cilindro 1)
  // (acero rectificado, pero NO metal puro: en las vistas del fantasma reflejaban las dos banderas negras del estudio y se veían negros;
  // con algo de difuso se leen gris acero desde cualquier lado)
  MT.levaA = std({ color: 0xbcc0c4, metalness: 0.8, roughness: 0.35, clippingPlanes: [PLANO_LA], clipShadows: true });
  MT.levaB = MT.levaA.clone(); MT.levaB.clippingPlanes = [PLANO_LB];
  // el frente del cigüeñal (morro, apoyo 0 y brazo delantero) se va con el corte: así se ven las dos bielas en la muñequilla 1
  MT.aceroFc = C(MT.aceroF.clone()); MT.aceroPc = C(MT.aceroP.clone());
  // cristal del fantasma: casi transparente de frente; el canto, gris medio (el contorno del motor se lee sobre el blanco sin tapar el mecanismo)
  MT.cristal = vidrio([PLANO]);
  // turbos fantasma: cristal ahumado con el contorno oscuro (carcasas, ruedas y tubos)
  MT.turbo = ahumado(0xa7aaaf, 0.16, 0.85);
  MT.turboR = ahumado(0x8a8e93, 0.45, 0.7, { metal: 0.5, rough: 0.3 });
  // (los tubos, que ocupan mucha pantalla, con el cristal sin luces del fantasma del motor, más oscuro de canto)
  MT.turboT = vidrio(null, { uOp: { value: 1 }, uCara: { value: 0.10 }, uA1: { value: 0.95 }, uBorde: { value: 0.62 }, uCol: { value: new THREE.Color(0.62, 0.64, 0.67) } });
  // las gemelas que se desvanecen (fantasma entre 0 y 1): mismas texturas, transparentes, escriben profundidad
  for (const n of ['aluF', 'aluM', 'aluMd', 'mag', 'carb', 'tit', 'goma', 'torn', 'int', 'port', 'camisa', 'bobina']) {
    const f = MT[n].clone(); f.transparent = true; f.depthWrite = true; f.clippingPlanes = [PLANO]; f.clipShadows = true;
    if (['aluF', 'aluM', 'aluMd', 'mag', 'carb', 'tit'].includes(n)) conHuecos(f); else if (n === 'port') conGargantas(f);
    MT[n + '_f'] = f;
  }
  // variantes SIN CORTE (sin plano ni huecos) para cuando el corte está cerrado: un sombreador más barato (en SwiftShader cada
  // fragmento que se rasteriza se sombrea entero, tapado o no: lo que cuenta es cuánto se pinta y lo que cuesta cada fragmento)
  const sinCorte = m => { const c = m.clone(); c.clippingPlanes = null; c.clipShadows = false; return c; };
  for (const n of ['aluF', 'aluM', 'aluMd', 'mag', 'carb', 'tit', 'goma', 'torn', 'bobina']) { MT[n + '_s'] = sinCorte(MT[n]); MT[n + '_f_s'] = sinCorte(MT[n + '_f']); }
  for (const n of ['aluMd', 'tit', 'bobina']) MT[n + '_s'].side = MT[n + '_f_s'].side = THREE.FrontSide;   // por dentro solo se ven cortados
  MT.leva = sinCorte(MT.levaA);
  MT.cristal_s = vidrio(null);
  // SwiftShader: en un metal puro la parte difusa del IBL se multiplica por 0; no se calcula (misma imagen, menos coste; como electrico.js)
  for (const n of ['aceroF', 'aceroP', 'anillo', 'muelle', 'bujia', 'aceroFc', 'aceroPc', 'torn', 'torn_s']) metalPuro(MT[n]);
}
function metalPuro(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>',
    '#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n\tradiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n#endif'); };
  m.customProgramCacheKey = () => 'metalPuro';
  return m;
}
// cristal ahumado (turbos fantasma, como el cristal del coche): la cara casi transparente y el BORDE oscuro. Sobre el estudio blanco
// se lee por el contorno, como un dibujo técnico. cara = opacidad de frente; borde = cuánto se oscurece el canto (0–1)
function ahumado(color, cara, borde, o = {}) {
  const p = o.p ?? 1.8, m = new THREE.MeshStandardMaterial({ color, metalness: o.metal ?? 0.1, roughness: o.rough ?? 0.25, transparent: true, depthWrite: false, opacity: 1 });
  m.userData.fr = { uOp: { value: 1 }, uCara: { value: cara }, uA1: { value: o.a1 ?? 1 }, uBorde: { value: borde } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.fr);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOp, uCara, uA1, uBorde;')
      .replace('#include <opaque_fragment>', `{ float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), ${p.toFixed(2)});
  outgoingLight = mix(outgoingLight, vec3(0.016, 0.017, 0.020), uBorde * fr);
  diffuseColor.a = uOp * mix(uCara, uA1, fr); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ahumado' + p;
  return m;
}

// ================================================================== REGISTRO DE LA CARCASA (lo mismo sirve para el 3D y para la cara cortada)
// EXT: extrusiones a lo largo de z de un contorno 2D (x, y del coche) con agujeros. Se pintan en la tapa si z0 ≤ zp ≤ z1.
// SEC: piezas que no son extrusiones (cilindros, conductos, tubos): sec(zp) → [{ p: polígonos, tono, hueco }] (hueco = se borra).
const EXT = [], SEC = [], GEO = {}, GHOST = [];
const TONO = { alu: 0.80, culata: 0.84, camisa: 0.6, junta: 0.3, mag: 0.70, carb: 0.30, tit: 0.66, bobina: 0.24, acero: 0.55, goma: 0.2, alu2: 0.76 };
// DENTRO: piezas que solo se ven por dentro (bancadas, torres de levas, trompetas, tubos de las bujías). Van en sus propias mallas, que
// no se pintan con la carcasa cerrada (no se verían y cuestan: SwiftShader sombrea todo lo que rasteriza, aunque quede tapado).
// 1 = se ven por el corte (las de delante y las trompetas, que se ven en fila dentro de la caja de aire); 2 = solo mientras la carcasa
// se desvanece (las de detrás: con el corte abierto las tapan la primera bancada y la primera torre)
let DENTRO = 0;
function addGeo(mat, g) { const k = DENTRO ? mat + (DENTRO === 1 ? '·d' : '·l') : mat; (GEO[k] || (GEO[k] = [])).push(g); return g; }
// pieza extruida: contorno y agujeros en coordenadas del coche (x, y); b = bisel; lleno = su silueta para el fantasma (sin agujeros)
function pieza(c, h, z0, z1, mat, tono, o = {}) {
  c = ccw(c); h = (h || []).map(ccw);
  const g = extr(d => ({ c: d ? offsetPoli(c, d) : c, h: h.map(a => d ? offsetPoli(a, -d) : a) }), z0, z1, o.b ?? 0.0015, o.seg ?? 2);
  addGeo(mat, g);
  if (o.tapa !== false) EXT.push({ c, h, z0, z1, tono });
  if (o.ghost !== false) GHOST.push(o.lleno ? extr(d => ({ c: d ? offsetPoli(ccw(o.lleno), d) : ccw(o.lleno), h: [] }), z0, z1, o.b ?? 0.0015, 1) : g);
  return g;
}

// ================================================================== PRIMITIVAS QUE SE CORTAN (con su sección exacta en z = zp)
// sólido de revolución alrededor de un eje PERPENDICULAR a z (o = punto del eje en el coche, dir = dirección en el plano xy) con un perfil
// [[s, r], …] (s a lo largo del eje). Sección: banda |w| ≤ √(r² − d²) alrededor del eje proyectado.
function revSec(o, dir, perfil, zp, dr = 0) {
  const d = zp - o.z, px = -dir.y, py = dir.x, out = []; let l1 = [], l2 = [];
  const cierra = () => { if (l1.length > 1) out.push([...l1, ...l2.reverse()]); l1 = []; l2 = []; };
  const S = [];   // perfil muestreado fino (para que los conos y las curvas salgan suaves)
  for (let i = 0; i < perfil.length - 1; i++) { const [s0, r0] = perfil[i], [s1, r1] = perfil[i + 1], n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 0.002)); for (let k = 0; k < n; k++) S.push([lerp(s0, s1, k / n), lerp(r0, r1, k / n)]); }
  S.push(perfil[perfil.length - 1]);
  for (const [s, r0] of S) {
    const r = r0 + dr; if (r <= Math.abs(d)) { cierra(); continue; }
    const w = Math.sqrt(r * r - d * d), cx = o.x + dir.x * s, cy = o.y + dir.y * s;
    l1.push([cx + px * w, cy + py * w]); l2.push([cx - px * w, cy - py * w]);
  }
  cierra(); return out;
}
// barrido de sección elíptica a lo largo de una curva C(t) (x, y del coche) en el plano z = zc (conductos y trompetas):
// a(t) = medio ancho en el plano, b(t) = medio fondo en z
function barridoZ(C, a, b, zc, M = 56, t0 = 0) {
  const pts = [], nor = [], T = [];
  for (let i = 0; i <= M; i++) { const t = lerp(t0, 1, i / M), p = C(t), q = C(t + 1e-4), r = C(t - 1e-4), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; pts.push(p); nor.push([-dy / l, dx / l]); T.push(t); }
  return {
    sec(zp, dr = 0) {
      const d = zp - zc, out = []; let l1 = [], l2 = [];
      const cierra = () => { if (l1.length > 1) out.push([...l1, ...l2.reverse()]); l1 = []; l2 = []; };
      for (let i = 0; i <= M; i++) { const A = a(T[i]) + dr, B = b(T[i]) + dr; if (A <= 0 || Math.abs(d) >= B) { cierra(); continue; }
        const w = A * Math.sqrt(1 - (d / B) ** 2), p = pts[i], m = nor[i]; l1.push([p[0] + m[0] * w, p[1] + m[1] * w]); l2.push([p[0] - m[0] * w, p[1] - m[1] * w]); }
      cierra(); return out;
    },
    malla(dentro = true, N = 28, dr = 0) {
      const P = [], I = [], UV = [];
      for (let i = 0; i <= M; i++) { const A = Math.max(1e-5, a(T[i]) + dr), B = Math.max(1e-5, b(T[i]) + dr), p = pts[i], m = nor[i];
        for (let j = 0; j <= N; j++) { const th = j / N * TAU; P.push(p[0] + m[0] * A * Math.cos(th), p[1] + m[1] * A * Math.cos(th), zc + B * Math.sin(th)); UV.push(i / M * 4, j / N); } }
      for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j, q1 = q + 1, r = q + N + 1, r1 = r + 1;
        if (dentro) I.push(q, r, q1, r, r1, q1); else I.push(q, q1, r, r, q1, r1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
    },
  };
}
// tubo de sección circular a lo largo de una curva 3D (colectores de escape): sección = los dos puntos de cada círculo que tocan z = zp
function tubo3(curva, R, M = 80) {
  const F = curva.computeFrenetFrames(M, false), P = Array.from({ length: M + 1 }, (_, i) => curva.getPointAt(i / M));
  return {
    sec(zp, dr = 0) {
      const out = []; let l1 = [], l2 = []; const r = R + dr;
      const cierra = () => { if (l1.length > 1) out.push([...l1, ...l2.reverse()]); l1 = []; l2 = []; };
      for (let i = 0; i <= M; i++) {
        const c = P[i], n1 = F.normals[i], n2 = F.binormals[i], A = n1.z, B = n2.z, Mz = Math.hypot(A, B), q = (zp - c.z) / (r * Mz);
        if (Mz < 0.35 || Math.abs(q) > 1) { cierra(); continue; }
        const f0 = Math.atan2(B, A), de = Math.acos(q);
        for (const [L, f] of [[l1, f0 + de], [l2, f0 - de]]) L.push([c.x + r * (Math.cos(f) * n1.x + Math.sin(f) * n2.x), c.y + r * (Math.cos(f) * n1.y + Math.sin(f) * n2.y)]);
      }
      cierra(); return out;
    },
  };
}
// registro: sec(zp) → [{ p: polígonos, tono, hueco }]
const secRev = (o, dir, perfil, tono, hueco, dr = 0) => SEC.push({ sec: zp => [{ p: revSec(o, dir, perfil, zp, dr), tono, hueco }] });

// ================================================================== LA CARCASA (bloque, bancadas, culatas, torres de levas, tapas, distribución, cárter,
// caja de aire, trompetas, colectores, caja de cambios)
const PA = (u, v) => [u * BANCO[0].a[0] + v * BANCO[0].n[0], u * BANCO[0].a[1] + v * BANCO[0].n[1]];   // banco A, relativo al eje del cigüeñal
const absY = P => P.map(([x, y]) => [x, y + EJE]);
const espejoX = P => P.map(([x, y]) => [-x, y]);
const YV = 0.133;                                    // suelo del valle entre los bancos (relativo al eje)
const VH_I = -0.086, VH_E = 0.088;                   // caras de la culata: admisión (hacia la V) y escape (fuera)
const PUE = {   // conductos (plano del banco): curva de Bézier del cuenco sobre las válvulas a la boca en la cara de la culata
  adm: { P: [[-0.0255, UD + 0.0294], [-0.052, UD + 0.040], [VH_I, UD + 0.052]], a: [0.0125, 0.0165], b: [0.031, 0.0165] },
  esc: { P: [[0.0263, UD + 0.0268], [0.052, UD + 0.036], [VH_E, UD + 0.046]], a: [0.0115, 0.0145], b: [0.028, 0.0145] },
};
const bez = (P, t) => { if (t < 0) { const d = [P[1][0] - P[0][0], P[1][1] - P[0][1]]; return [P[0][0] + 2 * t * d[0], P[0][1] + 2 * t * d[1]]; }
  const s = 1 - t; return [s * s * P[0][0] + 2 * s * t * P[1][0] + t * t * P[2][0], s * s * P[0][1] + 2 * s * t * P[1][1] + t * t * P[2][1]]; };
const domo = t => (t < 0 ? Math.sqrt(Math.max(0, 1 - (t / 0.16) ** 2)) : 1);   // el cuenco acaba redondo
function puerto(q, b, zc) {   // conducto q ('adm' | 'esc') del cilindro con eje en zc del banco b → barridoZ en el coche
  const D = PUE[q];
  const C = t => { const [v, u] = bez(D.P, t); return xyDe(b, u, v); };
  return barridoZ(C, t => lerp(D.a[0], D.a[1], cl(t)) * domo(t), t => lerp(D.b[0], D.b[1], sm(t, 0, 0.75)) * domo(t), zc, 60, -0.16);
}
const RUN = { r0: 0.0165, r1: 0.020, rb: 0.034, xm: 0.088, ym: 0.455 };   // trompetas: radio en la culata, en el tubo, de la boca; boca (x, y rel.)
function trompeta(b, zc) {   // del conducto de admisión a la boca dentro de la caja de aire (plano z = zc)
  const s = b ? -1 : 1, D = PUE.adm, e = xyDe(b, D.P[2][1], D.P[2][0]), e2 = xyDe(b, D.P[1][1], D.P[1][0]);
  let dx = e[0] - e2[0], dy = e[1] - e2[1]; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
  const Q = [e, [e[0] + dx * 0.07, e[1] + dy * 0.07], [s * RUN.xm, EJE + RUN.ym - 0.075], [s * RUN.xm, EJE + RUN.ym + 0.012]];
  const C = t => { const u = 1 - t; return [0, 1].map(k => u * u * u * Q[0][k] + 3 * u * u * t * Q[1][k] + 3 * u * t * t * Q[2][k] + t * t * t * Q[3][k]); };
  const r = t => (t < 0.86 ? lerp(RUN.r0, RUN.r1, sm(t, 0, 0.3)) : lerp(RUN.r1, RUN.rb, ((t - 0.86) / 0.14) ** 2.2));
  return { bz: barridoZ(C, r, r, zc, 64), C };
}
// colectores de escape: 4 en 1 por cada media bancada. Los 4 tubos de delante bajan y van hacia atrás en un haz 2 × 2 por debajo; los 4 de
// atrás, en otro haz más arriba (así ninguno cruza a otro). Carriles (x, y relativos al eje, banco A) y centro de cada colector.
const CARRIL = [[[0.360, -0.070], [0.360, -0.030], [0.320, -0.070], [0.320, -0.030]], [[0.380, 0.040], [0.380, 0.080], [0.340, 0.040], [0.340, 0.080]]];
const CENTRO_COL = [[0.340, -0.050], [0.360, 0.060]], R_ESC = 0.0185;
const zCol = (b, g) => ZC(8 * b + 4 * g + 3) - 0.10;
function colector(b, k) {   // tubo del cilindro k (0–7) del banco b → curva 3D
  const s = b ? -1 : 1, zc = ZC(8 * b + k), j = k % 4, g = k >> 2, D = PUE.esc;
  const e = xyDe(b, D.P[2][1], D.P[2][0]), e2 = xyDe(b, D.P[1][1], D.P[1][0]);
  let dx = e[0] - e2[0], dy = e[1] - e2[1]; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
  const zm = zCol(b, g), [cx, cy] = CARRIL[g][j], [mx, my] = CENTRO_COL[g];
  const pts = [V(e[0], e[1], zc), V(e[0] + dx * 0.035, e[1] + dy * 0.035, zc), V(e[0] + dx * 0.058 + s * 0.008, e[1] + dy * 0.058 - 0.014, zc - 0.012)];
  if (g === 0) pts.push(V(s * (cx - 0.012), EJE + lerp(e[1] - EJE, cy, 0.62), zc - 0.032));
  pts.push(V(s * cx, EJE + cy, zc - 0.062));
  if (zm + 0.04 < zc - 0.10) pts.push(V(s * cx, EJE + cy, zm + 0.04));
  pts.push(V(s * lerp(cx, mx, 0.55), EJE + lerp(cy, my, 0.55), zm - 0.012));
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

function carcasa() {
  const a = BANCO[0].a, n = BANCO[0].n, uX = (x, v) => (x - v * n[0]) / a[0], uY = (y, v) => (y - v * n[1]) / a[1];
  // ---- BLOQUE: los dos bancos, el valle, los faldones y el cárter abierto por abajo (lo cierran las bancadas y el cárter seco)
  const ladoA = [[XSKO, YRAIL], PA(uX(XSKO, V_BL), V_BL), PA(UD, V_BL), PA(UD, -V_BL), PA(uY(YV, -V_BL), -V_BL)];
  const intA = [[XSK, YRAIL], PA(U_BB, (XSK - U_BB * a[0]) / n[0]), PA(U_BB, (YCC - U_BB * a[1]) / n[1])];
  const fuera = [...ladoA, ...espejoX(ladoA).reverse()];
  const bloque = [...fuera, ...espejoX(intA), ...intA.slice().reverse()];
  const rB = [0.002, 0.004, 0.003, 0.003, 0.010, 0.010, 0.003, 0.003, 0.004, 0.002, 0.001, 0.008, 0.012, 0.012, 0.008, 0.001];
  pieza(absY(redondear(bloque, rB, 4)), [], Z1, Z0, 'aluF', TONO.alu, { lleno: absY(redondear(fuera, 0.004, 4)), b: 0.002 });
  // nervios del faldón (por fuera, uno en cada bancada) y orejas de los soportes del motor
  for (let j = 0; j < 9; j++) for (const s of [1, -1]) pieza(absY(espejoSi(s, rrect(XSKO - 0.001, YRAIL + 0.004, XSKO + 0.007, 0.034, 0.002, 2))), [], ZM(j) - 0.006, ZM(j) + 0.006, 'aluF', TONO.alu, { ghost: false, b: 0.001 });
  for (const s of [1, -1]) for (const z of [Z0 - 0.16, Z1 + 0.20]) pieza(absY(espejoSi(s, rrect(XSKO - 0.002, -0.030, XSKO + 0.034, 0.020, 0.006, 3))), [absY(espejoSi(s, circ(XSKO + 0.018, -0.005, 0.008, 20)))], z - 0.03, z + 0.03, 'aluF', TONO.alu, { ghost: false, b: 0.002 });
  // juntas de culata (acero multicapa: una raya oscura en el corte)
  for (const b of [0, 1]) pieza(vuAxy([[-V_BL, UD], [V_BL, UD], [V_BL, UH], [-V_BL, UH]], b), [], Z1, Z0, 'goma', TONO.junta, { ghost: false, b: 0 });
  // ---- BANCADAS (apoyos del cigüeñal, con su sombrerete y dos ventanas para que respire el cárter)
  const bancada = absY(redondear([[XSK, -0.040], intA[1], intA[2], ...espejoX([intA[2], intA[1], [XSK, -0.040]]), [-0.068, -0.040], [-0.054, -0.066], [0.054, -0.066], [0.068, -0.040]],
    [0.002, 0.006, 0.012, 0.012, 0.006, 0.002, 0.004, 0.012, 0.012, 0.004], 4));
  const agB = [circ(0, EJE, 0.0365, 48), circ(0.090, EJE + 0.026, 0.0145, 28), circ(-0.090, EJE + 0.026, 0.0145, 28)];
  for (let j = 0; j < 9; j++) { DENTRO = j < 3 ? 1 : 2; pieza(bancada, agB, ZM(j) - BW / 2, ZM(j) + BW / 2, 'aluF', TONO.alu, { ghost: false, b: 0.0012 }); } DENTRO = 0;
  // ---- CÁRTER SECO (plano) y la bomba de aceite de varias etapas a su lado
  const carter = [[0.133, YRAIL], [0.133, -0.104], [0.119, -0.118], [-0.119, -0.118], [-0.133, -0.104], [-0.133, YRAIL], [-0.125, YRAIL], [-0.125, -0.102], [-0.113, -0.110], [0.113, -0.110], [0.125, -0.102], [0.125, YRAIL]];
  const carterL = [[0.133, YRAIL], [0.133, -0.104], [0.119, -0.118], [-0.119, -0.118], [-0.133, -0.104], [-0.133, YRAIL]];
  pieza(absY(redondear(carter, [0, 0.004, 0.006, 0.006, 0.004, 0, 0, 0.003, 0.004, 0.004, 0.003, 0], 4)), [], Z1 + 0.006, Z0 - 0.006, 'aluF', TONO.alu2, { lleno: absY(carterL) });
  for (const [z0, z1] of [[Z0 - 0.006, Z0], [Z1, Z1 + 0.006]]) pieza(absY(redondear(carterL, [0, 0.004, 0.006, 0.006, 0.004, 0], 4)), [], z0, z1, 'aluF', TONO.alu2, { ghost: false });
  pieza(circ(-0.080, EJE - 0.142, 0.027, 36), [circ(-0.080, EJE - 0.142, 0.009, 18)], Z1 + 0.10, Z0 - 0.07, 'aluM', TONO.alu, { b: 0.002 });
  for (let k = 0; k < 6; k++) pieza(circ(-0.080, EJE - 0.142, 0.031, 36), [circ(-0.080, EJE - 0.142, 0.009, 18)], lerp(Z1 + 0.11, Z0 - 0.09, k / 5) - 0.006, lerp(Z1 + 0.11, Z0 - 0.09, k / 5) + 0.006, 'aluF', TONO.alu, { ghost: false, b: 0.002 });
  // ---- CULATAS (plano del banco; el B es el espejo del A) con la cámara de levas abierta por arriba y dos galerías de agua
  const culata = [[VH_I + 0.010, UH], [VH_E - 0.010, UH], [VH_E, UH + 0.010], [VH_E, U_JOINT], [VH_E - 0.009, U_JOINT], [VH_E - 0.009, U_FLOOR], [VH_I + 0.009, U_FLOOR], [VH_I + 0.009, U_JOINT], [VH_I, U_JOINT], [VH_I, UH + 0.010]];
  const culataL = [[VH_I + 0.010, UH], [VH_E - 0.010, UH], [VH_E, UH + 0.010], [VH_E, U_JOINT], [VH_I, U_JOINT], [VH_I, UH + 0.010]];
  const rC = [0.002, 0.002, 0.002, 0.001, 0.001, 0.004, 0.004, 0.001, 0.001, 0.002];
  for (const b of [0, 1]) {
    pieza(vuAxy(redondear(culata, rC, 3), b), [vuAxy(circ(-0.066, UD + 0.016, 0.0065, 24), b), vuAxy(circ(0.068, UD + 0.018, 0.0065, 24), b)], Z1, Z0, 'aluF', TONO.culata, { lleno: vuAxy(culataL, b), b: 0.002 });
    // torres de los árboles de levas: en las dos paredes de los extremos y entre cada dos cilindros (con los sombreretes de los apoyos)
    const ci = CAM_I, ce = CAM_E, top = ci[1] + 0.018;
    const torre = vuAxy(redondear([[VH_I + 0.009, U_FLOOR], [VH_E - 0.009, U_FLOOR], [VH_E - 0.009, U_JOINT], [ce[0] + 0.022, U_JOINT], [ce[0] + 0.022, top], [ce[0] - 0.022, top], [ce[0] - 0.022, U_JOINT],
      [ci[0] + 0.022, U_JOINT], [ci[0] + 0.022, top], [ci[0] - 0.022, top], [ci[0] - 0.022, U_JOINT], [VH_I + 0.009, U_JOINT]], [0.004, 0.004, 0, 0.002, 0.005, 0.005, 0.002, 0.002, 0.005, 0.005, 0.002, 0], 3), b);
    const agT = [vuAxy(circ(ci[0], ci[1], 0.0136, 32), b), vuAxy(circ(ce[0], ce[1], 0.0136, 32), b)];
    const zz = [[Z0 - 0.018, Z0], [Z1, Z1 + 0.018]];
    for (let k = 0; k < 7; k++) { const z = ZC(8 * b + k) - PASO / 2; zz.push([z - 0.009, z + 0.009]); }
    zz.forEach(([z0, z1], k) => { DENTRO = k < 2 ? 0 : k === 2 ? 1 : 2; pieza(torre, agT, z0, z1, 'aluF', TONO.culata, { ghost: false, b: 0.0012 }); DENTRO = 0; });   // las de los extremos cierran la cámara de levas
    for (const c of [ci, ce]) pieza(vuAxy(circ(c[0], c[1], 0.0165, 32), b), [], Z1 - 0.004, Z1 + 0.0005, 'aluM', TONO.alu, { ghost: false, b: 0.001 });   // tapones de los apoyos de atrás
    // tapa de levas (magnesio), con su tapa trasera
    const tapa = [[VH_I, U_JOINT], [VH_I + 0.005, U_JOINT], [VH_I + 0.005, U_TOP - 0.005], [VH_E - 0.005, U_TOP - 0.005], [VH_E - 0.005, U_JOINT], [VH_E, U_JOINT], [VH_E, U_TOP - 0.012], [VH_E - 0.012, U_TOP], [VH_I + 0.012, U_TOP], [VH_I, U_TOP - 0.012]];
    const tapaL = [[VH_I, U_JOINT], [VH_E, U_JOINT], [VH_E, U_TOP - 0.012], [VH_E - 0.012, U_TOP], [VH_I + 0.012, U_TOP], [VH_I, U_TOP - 0.012]];
    pieza(vuAxy(redondear(tapa, [0, 0, 0.004, 0.004, 0, 0, 0.004, 0.008, 0.008, 0.004], 4), b), [], Z1 + 0.004, Z0, 'mag', TONO.mag, { lleno: vuAxy(redondear(tapaL, [0, 0, 0.004, 0.008, 0.008, 0.004], 4), b), b: 0.002 });
    pieza(vuAxy(redondear(tapaL, [0, 0, 0.004, 0.008, 0.008, 0.004], 4), b), [], Z1, Z1 + 0.004, 'mag', TONO.mag, { ghost: false, b: 0.001 });
    // el lomo de la tapa (un nervio a lo largo) y los tornillos a los lados
    pieza(vuAxy(rrect(-0.018, U_TOP - 0.001, 0.022, U_TOP + 0.005, 0.003, 3), b), [], Z1 + 0.03, Z0 - 0.03, 'aluM', TONO.alu, { ghost: false, b: 0.0015 });
    for (let k = 0; k <= 7; k++) { const z = k < 7 ? ZC(8 * b + k) - PASO / 2 : Z0 - 0.009; for (const v of [VH_I + 0.007, VH_E - 0.007]) TORN.push({ p: xyDe(b, U_TOP - 0.004, v), z, d: [BANCO[b].a[0], BANCO[b].a[1], 0] }); }
    // bridas de los conductos en las caras de la culata (admisión hacia la V, escape fuera)
    for (let k = 0; k < 8; k++) {
      const zc = ZC(8 * b + k), ei = PUE.adm.P[2], ee = PUE.esc.P[2];
      pieza(vuAxy(rrect(VH_I - 0.011, ei[1] - 0.027, VH_I + 0.0005, ei[1] + 0.027, 0.004, 3), b), [], zc - 0.029, zc + 0.029, 'aluM', TONO.alu, { ghost: false, b: 0.0012 });
      pieza(vuAxy(rrect(VH_E - 0.0005, ee[1] - 0.025, VH_E + 0.010, ee[1] + 0.025, 0.004, 3), b), [], zc - 0.027, zc + 0.027, 'tit', TONO.tit, { ghost: false, b: 0.0012 });
      for (const sz of [-1, 1]) for (const du of [-0.019, 0.019]) TORN.push({ p: xyDe(b, ee[1] + du, VH_E + 0.010), z: zc + sz * 0.021, d: [BANCO[b].n[0], BANCO[b].n[1], 0] });
    }
  }
  // ---- TAPA DE LA DISTRIBUCIÓN (cara delantera, la que da a la cabina): pared con su hueco + tapa delantera con el paso del cigüeñal
  const pP = (u, v) => PA(u, v);
  const media = [[0.122, -0.100], [0.133, -0.088], [0.133, 0.040], pP(UH, VH_E - 0.010), pP(UH + 0.010, VH_E), pP(U_TOP - 0.012, VH_E), pP(U_TOP, VH_E - 0.012), pP(U_TOP, VH_I + 0.012), pP(U_TOP - 0.012, VH_I), pP(U_JOINT - 0.03, VH_I), [0.045, 0.235]];
  const distrib = absY(redondear([...media, ...espejoX(media).reverse()], 0.010, 4));
  const distribIn = offsetPoli(ccw(distrib), 0.0065);
  pieza(distrib, [distribIn], Z0, Z0 + 0.030, 'aluF', TONO.alu, { lleno: distrib, b: 0.002 });
  pieza(distrib, [circ(0, EJE, 0.027, 40)], Z0 + 0.030, Z0 + 0.036, 'aluF', TONO.alu, { ghost: false, b: 0.0015 });
  pieza(circ(0, EJE, 0.041, 48), [circ(0, EJE, 0.027, 40)], Z0 + 0.035, Z0 + 0.041, 'aluM', TONO.alu, { ghost: false, b: 0.001 });
  for (const s of [1, -1]) pieza(absY(espejoSi(s, [[0.05, 0.10], [0.13, 0.17], [0.20, 0.26], [0.19, 0.28], [0.12, 0.20], [0.04, 0.12]])), [], Z0 + 0.035, Z0 + 0.040, 'aluF', TONO.alu, { ghost: false, b: 0.001 });
  { const bo = offsetPoli(ccw(distrib), 0.010); let acc = 0; for (let i = 0; i < bo.length; i++) { const p = bo[i], q = bo[(i + 1) % bo.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let s = (0.055 - acc) % 0.055; s < L; s += 0.055) TORN.push({ p: [lerp(p[0], q[0], s / L), lerp(p[1], q[1], s / L)], z: Z0 + 0.036, d: [0, 0, 1] }); acc = (acc + L) % 0.055; } }
  // ---- CAJA DE AIRE (carbono): una cubierta sobre la V, apoyada en las tapas de levas; tapas delante y detrás
  const caja = [[0.205, 0.315], [0.178, 0.485], [0.110, 0.530], [-0.110, 0.530], [-0.178, 0.485], [-0.205, 0.315], [-0.197, 0.316], [-0.171, 0.478], [-0.107, 0.522], [0.107, 0.522], [0.171, 0.478], [0.197, 0.316]];
  const cajaL = [[0.205, 0.315], [0.178, 0.485], [0.110, 0.530], [-0.110, 0.530], [-0.178, 0.485], [-0.205, 0.315], [-0.171, 0.293], [-0.045, 0.235], [0.045, 0.235], [0.171, 0.293]];
  const rCa = [0.002, 0.03, 0.05, 0.05, 0.03, 0.002, 0.001, 0.026, 0.045, 0.045, 0.026, 0.001];
  pieza(absY(redondear(caja, rCa, 6)), [], Z1 + 0.046, Z0 - 0.006, 'carb', TONO.carb, { lleno: absY(redondear(cajaL, [0.002, 0.03, 0.05, 0.05, 0.03, 0.002, 0.01, 0.01, 0.01, 0.01], 6)), b: 0.002 });
  for (const [z0, z1] of [[Z0 - 0.012, Z0 - 0.006], [Z1 + 0.040, Z1 + 0.046]]) pieza(absY(redondear(cajaL, [0.002, 0.03, 0.05, 0.05, 0.03, 0.002, 0.01, 0.01, 0.01, 0.01], 6)), [], z0, z1, 'carb', TONO.carb, { ghost: false, b: 0.001 });
  // dos tomas de aire detrás, hacia la toma del techo
  for (const s of [1, -1]) pieza(absY(espejoSi(s, rrect(0.035, 0.515, 0.115, 0.585, 0.03, 6))), [absY(espejoSi(s, rrect(0.041, 0.521, 0.109, 0.579, 0.025, 6)))], Z1 + 0.10, Z1 + 0.34, 'carb', TONO.carb, { b: 0.002 });
  // ---- TROMPETAS DE ADMISIÓN (16) y COLECTORES DE ESCAPE (16, 4 en 1)
  DENTRO = 1;
  for (let i = 0; i < 16; i++) {
    const b = i < 8 ? 0 : 1, { bz } = trompeta(b, ZC(i));
    addGeo('aluMd', bz.malla(false, 26)); GHOST.push(bz.malla(false, 16));
    SEC.push({ sec: zp => [{ p: bz.sec(zp, 0.0018), tono: TONO.alu }, { p: bz.sec(zp), hueco: true }] });
    // labio de la boca y la mariposa (en su cuerpo de acelerador)
    const s = b ? -1 : 1, lab = new THREE.TorusGeometry(RUN.rb + 0.002, 0.0035, 8, 40); lab.rotateX(PI / 2); lab.translate(s * RUN.xm, EJE + RUN.ym + 0.012, ZC(i)); addGeo('aluM', lab);
  }
  DENTRO = 0;
  for (let b = 0; b < 2; b++) for (let k = 0; k < 8; k++) {
    const cu = colector(b, k), t3 = tubo3(cu, R_ESC, 90);
    const g = new THREE.TubeGeometry(cu, 90, R_ESC, 14, false); addGeo('tit', g); GHOST.push(new THREE.TubeGeometry(cu, 40, R_ESC, 10, false));
    if (k === 0) SEC.push({ sec: zp => [{ p: t3.sec(zp), tono: TONO.tit }, { p: t3.sec(zp, -0.0016), hueco: true }] });
  }
  // los dos colectores (4 en 1) de cada banco y su salida, que baja y acaba en una brida
  for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) {
    const s = b ? -1 : 1, zm = zCol(b, g), sal = salidaEscape(b, g), [mx, my] = CENTRO_COL[g];
    // el cono, con pared por fuera y por dentro (está abierto por delante: con una sola cara se vería a través de él)
    const pc = [[0.044, 0], [0.040, 0.02], [0.031, 0.05]], cono = revYabierto(pc, 28, 0.6), conoD = fundir([cono, revYabierto(pc, 28, 0.6, true)]);
    for (const g of [cono, conoD]) { g.rotateX(-PI / 2); g.translate(s * mx, EJE + my, zm + 0.004); }
    addGeo('tit', conoD); GHOST.push(cono);
    const t = new THREE.TubeGeometry(sal, 60, 0.031, 16, false); addGeo('tit', t); GHOST.push(new THREE.TubeGeometry(sal, 30, 0.031, 10, false));
    const fin = sal.getPointAt(1), dir = sal.getTangentAt(1), br = new THREE.CylinderGeometry(0.048, 0.048, 0.010, 28); orientar(br, fin, dir); addGeo('tit', br);
  }
  // ---- CAJA DE CAMBIOS DE DOBLE EMBRAGUE (8 marchas) con el diferencial en el eje trasero y la cara para el motor eléctrico
  cajaCambios();
}
const espejoSi = (s, P) => (s > 0 ? P : espejoX(P));
function salidaEscape(b, g) {   // salida del colector g del banco b: la de delante sigue por debajo del haz de atrás; las dos acaban en una brida
  const s = b ? -1 : 1, [mx, my] = CENTRO_COL[g], z0 = zCol(b, g) - 0.046;
  // (empieza 25 mm dentro del cono: así su boca abierta no asoma en la unión)
  const pts = g === 0 ? [V(s * mx, EJE + my, z0 + 0.025), V(s * mx, EJE + my, z0), V(s * mx, EJE + my - 0.004, z0 - 0.12), V(s * mx, EJE + my - 0.006, Z1 - 0.035)]
    : [V(s * mx, EJE + my, z0 + 0.025), V(s * mx, EJE + my, z0), V(s * (mx + 0.02), EJE + my - 0.025, z0 - 0.04), V(s * 0.44, EJE - 0.035, z0 - 0.075)];
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}
function cajaCambios() {
  const LC = LAYOUT.caja, yc = LC.y, zR = LAYOUT.ruedas.tras.z, yR = LAYOUT.ruedas.tras.r, MTc = LAYOUT.motorTrasero;
  const op = { tapa: false };
  // brida de unión al motor (campana) y cárter del diferencial (pegado al motor: el eje trasero pasa 7 cm por detrás de su cara)
  pieza(redondear([[-0.150, yc - 0.150], [0.150, yc - 0.150], [0.175, yc - 0.05], [0.150, yc + 0.130], [-0.150, yc + 0.130], [-0.175, yc - 0.05]], 0.03, 5), [], LC.z0 - 0.014, LC.z0, 'aluM', TONO.alu, op);
  pieza(redondear([[-0.140, yc - 0.140], [0.140, yc - 0.140], [0.160, yc - 0.05], [0.140, yc + 0.120], [-0.140, yc + 0.120], [-0.160, yc - 0.05]], 0.04, 5), [], zR - 0.10, LC.z0 - 0.014, 'aluF', TONO.alu, op);
  const dif = revY([[0, -0.170], [0.050, -0.170], [0.062, -0.150], [0.062, 0.150], [0.050, 0.170], [0, 0.170]], 40, 0.5); dif.rotateZ(PI / 2); dif.translate(0, yR, zR); addGeo('aluF', dif); GHOST.push(dif);
  for (const s of [1, -1]) {   // salidas del diferencial a las ruedas: brida y el arranque del palier
    const f = revY([[0, 0], [0.056, 0], [0.056, 0.022], [0.030, 0.030], [0.030, 0.050], [0, 0.050]], 36, 0.5); f.rotateZ(-s * PI / 2); f.translate(s * 0.165, yR, zR); addGeo('aluM', f); GHOST.push(f);
    const p = new THREE.CylinderGeometry(0.022, 0.022, 0.08, 20); p.rotateZ(PI / 2); p.translate(s * 0.255, yR, zR); addGeo('torn', p);   // arranque del palier
  }
  // cuerpo de los engranajes (estrecho, con nervios) y campana del doble embrague al final
  pieza(redondear([[-0.128, yc - 0.135], [0.128, yc - 0.135], [0.128, yc + 0.125], [-0.128, yc + 0.125]], 0.035, 5), [], LC.z1 + 0.13, zR - 0.06, 'aluF', TONO.alu, op);
  for (let k = 0; k < 6; k++) { const z = lerp(zR - 0.09, LC.z1 + 0.16, k / 5); pieza(redondear([[-0.136, yc - 0.13], [0.136, yc - 0.13], [0.136, yc + 0.12], [-0.136, yc + 0.12]], 0.035, 5), [], z - 0.006, z + 0.006, 'aluF', TONO.alu, { tapa: false, ghost: false }); }
  pieza(circ(0, yc, 0.140, 64), [], LC.z1 + 0.012, LC.z1 + 0.14, 'aluF', TONO.alu, op);
  pieza(circ(0, yc, 0.122, 64), [], LC.z1, LC.z1 + 0.012, 'aluM', TONO.alu, op);
  // unidad hidráulica encima y la cara de montaje del motor eléctrico trasero (a la derecha, −x), con su corona de tornillos
  pieza(rrect(-0.085, yc + 0.122, 0.085, yc + 0.175, 0.012, 4), [], LC.z1 + 0.20, zR - 0.14, 'aluM', TONO.alu, op);
  const xm = -0.150, pad = new THREE.CylinderGeometry(0.105, 0.112, 0.026, 56); pad.rotateZ(PI / 2); pad.translate(xm + 0.013, MTc.c[1], MTc.c[2]); addGeo('aluM', pad); GHOST.push(pad);
  for (let k = 0; k < 10; k++) { const an = k / 10 * TAU; TORN.push({ p: [xm, MTc.c[1] + Math.cos(an) * 0.092], z: MTc.c[2] + Math.sin(an) * 0.092, d: [-1, 0, 0] }); }
}
const TORN = [];   // tornillos: { p: [x, y], z, d: dirección de la cabeza }

// ================================================================== EL MECANISMO (geometrías en su propio marco)
const R_MAIN = 0.034, R_PIN = 0.026, PIN_L = DESF + 0.024, W_WEB = (PASO - BW - PIN_L) / 2, R_CW = 0.066;
const R_BULON = 0.0105;
// brazo del cigüeñal (manivela k): casco de los dos ojos y del contrapeso en abanico
function perfilBrazo(k) {
  const m = MANIV[k], px = RC * Math.sin(m), py = RC * Math.cos(m), P = [];
  for (const p of circ(0, 0, 0.041, 40)) P.push(p);
  for (const p of circ(px, py, 0.034, 40)) P.push(p);
  for (let i = 0; i <= 30; i++) { const an = m + PI + lerp(-62, 62, i / 30) * D2R; P.push([R_CW * Math.sin(an), R_CW * Math.cos(an)]); }
  return ccw(casco(P));
}
function geoCiguenal() {
  const L = { fF: [], fP: [], rF: [], rP: [] };
  const cil = (r, z0, z1, n = 40) => extr(() => ({ c: circ(0, 0, r, n) }), z0, z1, 0.0008, 1);
  for (let j = 0; j < 9; j++) (j ? L.rP : L.fP).push(cil(R_MAIN, ZM(j) - BW / 2, ZM(j) + BW / 2, 48));
  for (let k = 0; k < 8; k++) {
    const m = MANIV[k], px = RC * Math.sin(m), py = RC * Math.cos(m), zf = ZM(k) - BW / 2, zr = ZM(k + 1) + BW / 2;
    L.rP.push(extr(() => ({ c: circ(px, py, R_PIN, 44) }), zr + W_WEB, zf - W_WEB, 0.0008, 1));
    const pb = perfilBrazo(k);
    (k ? L.rF : L.fF).push(extr(d => ({ c: offsetPoli(pb, d) }), zf - W_WEB, zf, 0.0025, 2));
    L.rF.push(extr(d => ({ c: offsetPoli(pb, d) }), zr, zr + W_WEB, 0.0025, 2));
  }
  // morro: eje, polea dentada de la distribución, retén y el amortiguador de vibraciones (todo dentro o delante de la tapa)
  L.fP.push(cil(0.025, ZM(0) + BW / 2, Z0 + 0.044, 36));
  L.fF.push(cil(0.044, Z0 + 0.008, Z0 + 0.022, 48));
  L.fF.push(extr(() => ({ c: circ(0, 0, 0.068, 64), h: [circ(0, 0, 0.030, 40)] }), Z0 + 0.041, Z0 + 0.052, 0.0015, 2));
  L.fP.push(extr(() => ({ c: circ(0, 0, 0.030, 40) }), Z0 + 0.041, Z0 + 0.052, 0.001, 1));
  // cola: brida hacia el embrague de la caja
  L.rP.push(cil(0.030, Z1 - 0.004, ZM(8) - BW / 2, 36));
  L.rF.push(extr(() => ({ c: circ(0, 0, 0.060, 56) }), Z1 - 0.016, Z1 - 0.004, 0.0015, 2));
  const r = {}; for (const n in L) r[n] = fundir(L[n]); return r;
}
// sección del frente del cigüeñal (morro, polea, amortiguador, apoyo 0 y primer brazo) en zp, girado cig (para la tapa del corte)
function secFrenteCig(zp, cig) {
  const C = (r, n = 48) => [circ(0, EJE, r, n)];
  if (zp > Z0 + 0.052) return [];
  if (zp >= Z0 + 0.041) return [circ(0, EJE, 0.068, 64)];
  if (zp >= Z0 + 0.008 && zp <= Z0 + 0.022) return C(0.044);
  if (zp >= ZM(0) + BW / 2) return C(0.025, 36);
  if (zp >= ZM(0) - BW / 2) return C(R_MAIN);
  if (zp >= ZM(0) - BW / 2 - W_WEB) { const c = Math.cos(cig), s = Math.sin(cig); return [perfilBrazo(0).map(([x, y]) => [x * c + y * s, EJE - x * s + y * c])]; }
  return [];
}
function geoBiela() {
  const L = [];
  L.push(extr(d => ({ c: circ(0, 0, 0.0335 - d, 56), h: [circ(0, 0, R_PIN + d, 44)] }), -0.0105, 0.0105, 0.0012));
  L.push(extr(d => ({ c: rrect(-0.0375 + d, -0.021 + d, 0.0375 - d, 0.006 - d, 0.004), h: [circ(0, 0, R_PIN + d, 44)] }), -0.0105, 0.0105, 0.0012));
  L.push(extr(d => ({ c: circ(0, LB, 0.0138 - d, 40), h: [circ(0, LB, R_BULON + 0.0002 + d, 32)] }), -0.0092, 0.0092, 0.001));
  const w = y => lerp(0.0118, 0.0074, (y - 0.028) / (LB - 0.038));
  const y0 = 0.026, y1 = LB - 0.011;
  L.push(extr(d => ({ c: offsetPoli(ccw([[-w(y0), y0], [w(y0), y0], [w(y1), y1], [-w(y1), y1]]), d) }), -0.0034, 0.0034, 0.0008, 1));
  for (const s of [-1, 1]) L.push(extr(d => ({ c: offsetPoli(ccw([[s * w(y0), y0], [s * (w(y0) - 0.0042), y0], [s * (w(y1) - 0.0036), y1], [s * w(y1), y1]]), d) }), -0.0090, 0.0090, 0.0008, 1));
  for (const s of [-1, 1]) {
    const t = new THREE.CylinderGeometry(0.0042, 0.0042, 0.036, 12); t.translate(s * 0.0288, -0.007, 0); L.push(t);
    const c = new THREE.CylinderGeometry(0.0068, 0.0068, 0.0055, 6); c.translate(s * 0.0288, -0.0245, 0); L.push(c);
  }
  return fundir(L);
}
function geoPiston() {
  const R = RB - 0.0002, G = [[0.0215, 0.0200], [0.0170, 0.0155], [0.0125, 0.0095]], P = [[0, 0.0284], [0.030, 0.0281], [R - 0.0012, HC], [R, HC - 0.0012]];
  for (const [ya, yb] of G) P.push([R, ya], [R - 0.003, ya], [R - 0.003, yb], [R, yb]);
  P.push([R, -0.031], [R - 0.0035, -0.031], [R - 0.0035, 0.004], [0.034, 0.012], [0.026, 0.0175], [0, 0.0185]);
  const g = revY(P, 72, 0.5), pin = new THREE.CylinderGeometry(R_BULON, R_BULON, 0.066, 24); pin.rotateX(PI / 2);
  const bos = [-1, 1].map(s => { const b = new THREE.CylinderGeometry(0.0165, 0.0165, 0.012, 24); b.rotateX(PI / 2); b.translate(0, 0, s * 0.026); return b; });
  const an = G.map(([ya, yb]) => revY([[R - 0.0029, yb + 0.0001], [R + 0.00005, yb + 0.0001], [R + 0.00005, ya - 0.0001], [R - 0.0029, ya - 0.0001]], 72, 0.5));
  return { piston: fundir([g, pin, ...bos]), anillos: fundir(an) };
}
function geoValvula(RV) {
  const P = [[0, 0], [RV, 0], [RV, 0.0010], [RV - 0.0025, 0.0035]];
  for (let i = 1; i <= 8; i++) { const t = i / 8; P.push([0.0035 + (RV - 0.0060) * Math.pow(1 - t, 2.2), 0.0035 + 0.0190 * t]); }
  P.push([0.0035, 0.0930], [0.0098, 0.0948], [0.0108, 0.0985], [0.0050, 0.0995], [0.0035, 0.1030], [0.0031, 0.1045], [0, 0.1045]);
  return revY(P, 32, 0.6);
}
const S_ASIENTO_M = 0.0585, S_RETEN = 0.0975, L_MUELLE = S_RETEN - S_ASIENTO_M;
const geoMuelle = () => muelle(0.0094, 0.0018, L_MUELLE, 5.5, 72, 5);
const geoVaso = () => revY([[0, 0], [0.0140, 0], [0.0145, -0.0005], [0.0145, -0.024], [0.0131, -0.024], [0.0131, -0.003], [0, -0.003]], 40, 0.6);
function geoBujia() {   // origen en la punta del electrodo de masa; eje +Y
  const met = [], cer = [];
  const ele = new THREE.BoxGeometry(0.0016, 0.0042, 0.0026); ele.translate(0.0018, 0.0021, 0); met.push(ele);
  const ele2 = new THREE.BoxGeometry(0.0034, 0.0012, 0.0026); ele2.translate(0.0003, 0.0006, 0); met.push(ele2);
  const ce = new THREE.CylinderGeometry(0.0007, 0.0007, 0.0014, 10); ce.translate(0, 0.0028, 0); met.push(ce);   // 0,9 mm de separación
  met.push(revY([[0, 0.0035], [0.0048, 0.0035], [0.0048, 0.0240], [0.0058, 0.0242], [0.0058, 0.0250], [0, 0.0250]], 24, 0.6));
  const hex = new THREE.CylinderGeometry(0.0074, 0.0074, 0.0075, 6); hex.translate(0, 0.0290, 0); met.push(hex);
  met.push(revY([[0, 0.0325], [0.0062, 0.0325], [0.0055, 0.0360], [0, 0.0360]], 24, 0.6));
  const P = [[0, 0.0030], [0.0026, 0.0030], [0.0034, 0.0080], [0.0034, 0.0240], [0.0049, 0.0360]];
  for (let k = 0; k < 6; k++) P.push([0.0049, 0.0380 + k * 0.005], [0.0044, 0.0400 + k * 0.005]);
  P.push([0.0046, 0.0700], [0.0020, 0.0705], [0.0020, 0.0760], [0, 0.0760]);
  cer.push(revY(P, 28, 0.6));
  return { met: fundir(met), cer: fundir(cer) };
}
// bobina (va en el tubo de la bujía y asoma por la tapa de levas): el capuchón es hueco
const COIL = [[0.0074, UD + 0.064], [0.0079, UD + 0.108], [0.0090, UD + 0.112], [0.0090, U_TOP], [0.0140, U_TOP + 0.002], [0.0140, U_TOP + 0.016], [0.0100, U_TOP + 0.019]];
function geoBobina() {
  const capu = revYabierto([[0.0074, UD + 0.064], [0.0079, UD + 0.108], [0.0090, UD + 0.112]], 28, 0.6);
  const cuerpo = revY([[0, UD + 0.110], [0.0090, UD + 0.110], [0.0090, U_TOP], [0.0140, U_TOP + 0.002], [0.0140, U_TOP + 0.016], [0.0100, U_TOP + 0.019], [0, U_TOP + 0.019]], 28, 0.6);
  const con = new THREE.BoxGeometry(0.014, 0.011, 0.012); con.translate(0, U_TOP + 0.011, -0.016);
  return fundir([capu, cuerpo, con]);
}
// ÁRBOLES DE LEVAS: la leva sale de la ley de alzada (envolvente del vaso plano). Marco: eje a lo largo de z por el origen; set() lo gira −cig/2.
function perfilLeva(q) {
  const c = VAL[q], h = ps => { const x = c.dur / 2 + 2 * ps / D2R; return RBASE + c.L * ley(x, c.dur); }, P = [];
  for (let i = 0; i < 180; i++) {
    const ps = -PI + i / 180 * TAU, e = 1e-4, hp = (h(ps + e) - h(ps - e)) / (2 * e), hh = h(ps);
    P.push([hh * Math.sin(ps) + hp * Math.cos(ps), hh * Math.cos(ps) - hp * Math.sin(ps)]);
  }
  return P;
}
const dirValv = (b, q) => { const D = q === 'adm' ? DIR_I : DIR_E, B = BANCO[b]; return V(D[0] * B.n[0] + D[1] * B.a[0], D[0] * B.n[1] + D[1] * B.a[1], 0).normalize(); };
const asiento = (b, q) => { const S = q === 'adm' ? SEAT_I : SEAT_E, [x, y] = xyDe(b, S[1], S[0]); return V(x, y, 0); };
const ejeLeva = (b, q) => { const C = q === 'adm' ? CAM_I : CAM_E, [x, y] = xyDe(b, C[1], C[0]); return V(x, y, 0); };
function geoArbol(b, q) {
  const L = [], zs = i => ZC(8 * b + i), dv = dirValv(b, q), beta = Math.atan2(-dv.x, -dv.y), ZV = q === 'adm' ? ZV_I : ZV_E, perf = perfilLeva(q);
  const cil = (r, z0, z1, n = 32) => extr(() => ({ c: circ(0, 0, r, n) }), z0, z1, 0.0006, 1);
  L.push(cil(0.0110, Z1 + 0.004, Z0 + 0.024, 28));
  L.push(cil(0.0134, Z0 - 0.018, Z0, 36), cil(0.0134, Z1, Z1 + 0.018, 36));
  for (let k = 0; k < 7; k++) L.push(cil(0.0134, zs(k) - PASO / 2 - 0.0085, zs(k) - PASO / 2 + 0.0085, 36));
  L.push(extr(() => ({ c: circ(0, 0, 0.040, 64), h: [circ(0, 0, 0.012, 24)] }), Z0 + 0.008, Z0 + 0.022, 0.0012, 2));
  for (let k = 0; k < 8; k++) {
    const i = 8 * b + k, cm = FUEGO[i] + VAL[q].abre + VAL[q].dur / 2, ph = beta - cm / 2 * D2R, c = Math.cos(ph), s = Math.sin(ph);
    const pr = perf.map(([x, y]) => [x * c + y * s, y * c - x * s]);
    for (const sz of [-1, 1]) L.push(extr(d => ({ c: offsetPoli(ccw(pr), d) }), zs(k) + sz * ZV - 0.0072, zs(k) + sz * ZV + 0.0072, 0.0008, 1, 6, 0.4));
  }
  return fundir(L);
}
// radio del árbol en z (para tapar su corte, que siempre cae en el eje, un apoyo o la polea)
function radioArbol(b, z) {
  if (z >= Z0 + 0.008 && z <= Z0 + 0.022) return 0.040;
  if ((z >= Z0 - 0.018 && z <= Z0) || (z >= Z1 && z <= Z1 + 0.018)) return 0.0134;
  for (let k = 0; k < 7; k++) { const zt = ZC(8 * b + k) - PASO / 2; if (Math.abs(z - zt) <= 0.0085) return 0.0134; }
  return 0.0110;
}

// ================================================================== LO QUE SE VE EN EL CORTE DE LOS CILINDROS 1 Y 9 (huecos con sus paredes)
const PAREDES = { int: [], camisa: [], puerto: [], tubo: [] };   // geometrías de las paredes de los huecos (en el coche)
const GARG = [];   // gargantas de las válvulas de los cilindros 1 y 9 (para abrir el suelo y el techo de los conductos): { o, d, r, sTop }
function cilindroCortado(b) {
  const i = 8 * b, zc = ZC(i), B = BANCO[b], ej = V(0, EJE, zc), da = V(B.a[0], B.a[1], 0);
  const P3 = (u, v, z) => { const [x, y] = xyDe(b, u, v); return V(x, y, z); };
  // --- sección del cilindro y de la cámara (hueco) y de la camisa (maciza)
  SEC.push({ sec: zp => {
    const d = zp - zc, out = [];
    if (Math.abs(d) < RB) { const w = Math.sqrt(RB * RB - d * d); out.push({ hueco: true, p: [vuAxy([[-w, U_BB - 0.003], [w, U_BB - 0.003], [w, roofU(w)], [0, UD + ROOF], [-w, roofU(-w)]], b)] }); }
    const ring = (r0, r1, u0, u1) => { const o = []; for (const r of [r1, r0]) if (r > Math.abs(d)) { const w = Math.sqrt(r * r - d * d); o.push(vuAxy([[-w, u0], [w, u0], [w, u1], [-w, u1]], b)); } return o; };
    out.push({ hueco: true, par: true, p: ring(R_JI, R_JO, U_JB, U_JT) });
    out.push({ tono: TONO.camisa, par: true, p: ring(RB, R_LO, U_LB, UD - 0.0003), despues: true });
    return out;
  } });
  // paredes: camisa bruñida, su asiento abajo, la cámara (anillo hasta el techo + techo a dos aguas con los asientos y la bujía) y el agua
  const cam = cilY(RB, U_LB, UD, 72, true); orientar(cam, ej, da); PAREDES.camisa.push(cam);
  const pie = revYabierto([[RB, U_LB], [R_LO, U_LB], [R_LO, U_BB]], 72, 0.6); orientar(pie, ej, da); PAREDES.camisa.push(pie);
  const agua = alReves(revY([[R_JI, U_JB], [R_JO, U_JB], [R_JO, U_JT], [R_JI, U_JT]], 72, 0.6)); orientar(agua, ej, da); PAREDES.int.push(agua);
  { const P = [], I = [], N = 96;   // anillo de la cámara: del plano de la junta al techo
    for (let k = 0; k <= N; k++) { const th = k / N * TAU, v = RB * Math.cos(th), z = zc + RB * Math.sin(th); P.push(P3(UD, v, z), P3(roofU(v), v, z)); }
    const pos = []; for (let k = 0; k < N; k++) { const a0 = P[2 * k], a1 = P[2 * k + 1], b0 = P[2 * k + 2], b1 = P[2 * k + 3]; pos.push(a0, b0, a1, a1, b0, b1); }
    PAREDES.int.push(haciaDentro(geoDe(pos), ej, da)); }
  for (const q of ['adm', 'esc']) {   // los dos faldones del techo, con los huecos de los asientos y medio paso de la bujía
    const sg = q === 'adm' ? -1 : 1, gam = q === 'adm' ? GI : GE, vs = q === 'adm' ? VS_I : VS_E, ZV = q === 'adm' ? ZV_I : ZV_E, RV = q === 'adm' ? RV_I : RV_E;
    const sh = [], M = 48; for (let k = 0; k <= M; k++) { const th = -PI / 2 + k / M * PI; sh.push([sg * RB * Math.cos(th), RB * Math.sin(th)]); }
    for (let k = 0; k <= 12; k++) { const th = PI / 2 - k / 12 * PI; sh.push([sg * 0.0052 * Math.cos(th), 0.0052 * Math.sin(th)]); }
    const s = new THREE.Shape(ccw(sh).map(p => V2(p[0], p[1])));
    for (const sz of [-1, 1]) s.holes.push(new THREE.Path(ccw(circ(vs, sz * ZV, 1, 40).map(([x, y]) => [vs + (x - vs) * (RV + 0.0005) * Math.cos(gam), sz * ZV + (y - sz * ZV) * (RV + 0.0005)])).map(p => V2(p[0], p[1]))));
    const g = new THREE.ShapeGeometry(s), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const v = p.getX(k), z = p.getY(k), q3 = P3(roofU(v), v, zc + z); p.setXYZ(k, q3.x, q3.y, q3.z); }
    g.computeVertexNormals(); PAREDES.int.push(haciaDentro(g.toNonIndexed(), ej, da, true));
  }
  // --- válvulas: rebaje + asiento + garganta, guía y alojamiento del vaso (huecos y paredes)
  for (const q of ['adm', 'esc']) for (const sz of [-1, 1]) {
    const dv = dirValv(b, q), o = asiento(b, q).setZ(zc + sz * (q === 'adm' ? ZV_I : ZV_E)), RV = q === 'adm' ? RV_I : RV_E, RT = q === 'adm' ? RT_I : RT_E;
    const gar = [[-0.002, RV + 0.0005], [0.0012, RV + 0.0005], [0.0012 + (RV + 0.0005 - RT), RT], [0.019, RT]];
    secRev(o, dv, gar, 0, true); secRev(o, dv, [[0.019, 0.0040], [0.0565, 0.0040]], 0, true); secRev(o, dv, [[0.0560, 0.0150], [0.135, 0.0150]], 0, true);
    const g1 = revYabierto([[RV + 0.0005, 0], [RV + 0.0005, 0.0012], [RT, 0.0012 + (RV + 0.0005 - RT)], [RT, 0.0125]], 40, 0.6, true); orientar(g1, o, dv); PAREDES.int.push(g1);
    const g2 = revYabierto([[0.0040, 0.019], [0.0040, 0.056], [0.0150, 0.056], [0.0150, 0.126]], 40, 0.6, true); orientar(g2, o, dv); PAREDES.int.push(g2);
    GARG.push({ o, d: dv, r: RT, sTop: q === 'adm' ? 0.022 : 0.020 });
  }
  // --- conductos de admisión y escape (huecos con paredes que dejan ver las gargantas), trompeta y colector siguen fuera
  for (const q of ['adm', 'esc']) {
    const pu = puerto(q, b, zc); SEC.push({ sec: zp => [{ hueco: true, p: pu.sec(zp) }] }); PAREDES.puerto.push(pu.malla(true, 36));
    const D = PUE[q], e = xyDe(b, D.P[2][1], D.P[2][0]), e2 = xyDe(b, D.P[1][1], D.P[1][0]), dd = V(e[0] - e2[0], e[1] - e2[1], 0).normalize();
    HOYOS.push({ o: V(e[0], e[1], zc), d: dd, r: D.a[1] - 0.0004, hl: 0.013 });
  }
  // --- bujía: rosca y pozo (huecos) y el tubo que sube por la cámara de levas (macizo); bobina (maciza, oscura)
  secRev(ej, da, [[UD + 0.0105, 0.0050], [UD + 0.031, 0.0050], [UD + 0.031, 0.0095], [U_FLOOR + 0.004, 0.0095]], 0, true);
  const pz = revYabierto([[0.0050, UD + 0.0105], [0.0050, UD + 0.031], [0.0095, UD + 0.031], [0.0095, U_FLOOR + 0.002]], 32, 0.6, true); orientar(pz, ej, da); PAREDES.int.push(pz);
  SEC.push({ sec: zp => [{ tono: TONO.alu, despues: true, par: true, p: [...revSec(ej, da, [[U_FLOOR - 0.004, 0.0125], [U_JOINT + 0.022, 0.0125]], zp), ...revSec(ej, da, [[U_FLOOR - 0.004, 0.0095], [U_JOINT + 0.022, 0.0095]], zp)] },
    { tono: TONO.bobina, despues: true, p: revSec(ej, da, COIL.slice(2).map(([r, u]) => [u, r]), zp) }] });
}
const HOYOS = [];   // bocas de los conductos cortados: la carcasa no se pinta dentro (U_HOY)
const geoDe = pos => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap(p => [p.x, p.y, p.z]), 3)); g.computeVertexNormals(); return g; };
// orienta las caras de una pared hacia el eje del cilindro (o hacia el pistón, si techo)
function haciaDentro(g, ej, da, techo = false) {
  const p = g.attributes.position, n = g.attributes.normal; let s = 0;
  for (let k = 0; k < p.count; k++) { const q = V(p.getX(k), p.getY(k), p.getZ(k)).sub(ej); const ax = q.dot(da); const rad = techo ? da.clone().multiplyScalar(-1) : q.sub(da.clone().multiplyScalar(ax)).multiplyScalar(-1); s += rad.dot(V(n.getX(k), n.getY(k), n.getZ(k))); }
  return s < 0 ? alReves(g) : g;
}

// ================================================================== LA CARA DEL CORTE: un plano en z = zp con un lienzo (R = macizo, G = tono)
// que se pinta con la sección exacta de la carcasa en ese zp (solo cuando zp cambia).
const TAPA = { x0: -0.45, x1: 0.45, y0: EJE - 0.18, y1: EJE + 0.56, W: 3072 };
TAPA.H = Math.round(TAPA.W * (TAPA.y1 - TAPA.y0) / (TAPA.x1 - TAPA.x0));
function prepararTapa() {
  const mk = () => { const c = document.createElement('canvas'); c.width = TAPA.W; c.height = TAPA.H; return c; };
  TAPA.cF = mk(); TAPA.cM = mk(); TAPA.gF = TAPA.cF.getContext('2d'); TAPA.gM = TAPA.cM.getContext('2d');
  const t = new THREE.CanvasTexture(TAPA.cF); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  TAPA.tex = t; TAPA.zp = null;
  const nm = TX.plan.clone(); nm.needsUpdate = true; nm.wrapS = nm.wrapT = THREE.RepeatWrapping; nm.repeat.set(10, 8);
  // opaca: el macizo por alpha-to-coverage (bordes limpios con el MSAA); la que se desvanece: el macizo por descarte y la opacidad aparte
  const mk2 = (fade) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.72, metalness: 0.06, normalMap: nm, normalScale: k2(0.10), alphaTest: fade ? 0 : 0.5, alphaToCoverage: !fade, transparent: fade, depthWrite: true });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec4 txT = texture2D(map, vMapUv);
diffuseColor.rgb *= vec3(pow(max(txT.g, 0.0), 2.2));
${fade ? 'if (txT.r < 0.5) discard;' : 'diffuseColor.a *= txT.r;'}`); };
    m.customProgramCacheKey = () => 'tapaCorte' + fade; return m;
  };
  MT.tapa = mk2(false); MT.tapa_f = mk2(true);
  const g = new THREE.PlaneGeometry(TAPA.x1 - TAPA.x0, TAPA.y1 - TAPA.y0); g.translate((TAPA.x0 + TAPA.x1) / 2, (TAPA.y0 + TAPA.y1) / 2, 0);
  return g;
}
// pinta la sección en zp: el tono (G) dos veces (primero ensanchado unos píxeles, para que el borde filtrado no se oscurezca; luego exacto)
// y el macizo (R): lo lleno, luego los huecos y luego lo que va dentro de los huecos (camisas, tubo de la bujía, bobina)
function pintaTapa(zp) {
  const { W, H, gF, gM } = TAPA, kx = W / (TAPA.x1 - TAPA.x0), ky = H / (TAPA.y1 - TAPA.y0);
  const camino = (g, polys) => { g.beginPath(); for (const P of polys) { if (!P || P.length < 3) continue; g.moveTo((P[0][0] - TAPA.x0) * kx, (TAPA.y1 - P[0][1]) * ky); for (let i = 1; i < P.length; i++) g.lineTo((P[i][0] - TAPA.x0) * kx, (TAPA.y1 - P[i][1]) * ky); g.closePath(); } };
  const ext = EXT.filter(e => zp >= e.z0 && zp <= e.z1);
  const items = []; for (const s of SEC) for (const it of s.sec(zp)) if (it.p && it.p.length) items.push(it);
  gF.globalCompositeOperation = 'source-over'; gF.fillStyle = '#000'; gF.fillRect(0, 0, W, H); gF.lineWidth = 8; gF.lineJoin = 'round';
  const tono = (polys, t, par, dil) => { camino(gF, polys); gF.fillStyle = gF.strokeStyle = `rgb(0,${Math.round(t * 255)},0)`; gF.fill(par ? 'evenodd' : 'nonzero'); if (dil) gF.stroke(); };
  for (const dil of [true, false]) {
    for (const e of ext) tono([e.c, ...e.h], e.tono, true, dil);
    for (const it of items) if (!it.hueco && !it.despues) tono(it.p, it.tono, it.par, dil);
    for (const it of items) if (it.despues) tono(it.p, it.tono, it.par, dil);
  }
  gM.fillStyle = '#000'; gM.fillRect(0, 0, W, H);
  const mas = (polys, par, c) => { camino(gM, polys); gM.fillStyle = c; gM.fill(par ? 'evenodd' : 'nonzero'); };
  for (const e of ext) mas([e.c, ...e.h], true, '#f00');
  for (const it of items) if (!it.hueco && !it.despues) mas(it.p, it.par, '#f00');
  for (const it of items) if (it.hueco) mas(it.p, it.par, '#000');
  for (const it of items) if (it.despues) mas(it.p, it.par, '#f00');
  gF.globalCompositeOperation = 'lighter'; gF.drawImage(TAPA.cM, 0, 0); gF.globalCompositeOperation = 'source-over';
  TAPA.tex.needsUpdate = true;
}

// ================================================================== EFECTOS: mezcla, chispa, llama (cilindro 1) y destellos (los 16)
// La mezcla y la llama son láminas paralelas al corte, detrás de él, que pintan solo lo que cae dentro del gas (entre la cabeza del pistón,
// la camisa y el techo de la cámara): así se ven como un volumen dentro del cilindro abierto.
// el final de los sombreadores propios: tono y espacio de color como los materiales de three (así se ven igual con y sin desenfoque de
// movimiento, que pinta en un búfer lineal y aplica el tono al final)
const FIN_FS = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// el cristal del fantasma del motor, SIN luces: es la malla transparente más grande y con más capas, y con un material PBR costaba más de
// un segundo por fotograma. La cara casi transparente (un poco más clara la que mira arriba) y el canto gris medio (Fresnel)
const U_VID = { uOp: { value: 1 }, uCara: { value: 0.03 }, uA1: { value: 0.42 }, uBorde: { value: 0.38 }, uCol: { value: new THREE.Color(0.86, 0.88, 0.90) } };
const VID_VS = `#include <common>
#include <clipping_planes_pars_vertex>
varying vec3 vN; varying vec3 vV; varying float vArriba;
void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mvPosition.xyz; vArriba = normalize((modelMatrix * vec4(normal, 0.0)).xyz).y;
  gl_Position = projectionMatrix * mvPosition;
#include <clipping_planes_vertex>
}`;
const VID_FS = `#include <common>
#include <clipping_planes_pars_fragment>
uniform float uOp, uCara, uA1, uBorde; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vArriba;
void main() {
#include <clipping_planes_fragment>
  float fr = pow(1.0 - clamp(abs(dot(normalize(vV), normalize(vN))), 0.0, 1.0), 2.4);
  vec3 c = mix(uCol * (0.84 + 0.16 * vArriba), vec3(0.016, 0.017, 0.020), uBorde * fr);
  gl_FragColor = vec4(c, uOp * mix(uCara, uA1, fr));${FIN_FS}}`;
function vidrio(planos, U = U_VID) {
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VID_VS, fragmentShader: VID_FS, transparent: true, depthWrite: false, clipping: !!planos });
  if (planos) { m.clippingPlanes = planos; m.clipShadows = true; }
  m.userData.fr = U; return m;
}
const GAS_VS = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const GAS_COMUN = `varying vec3 vP; uniform float uCorona, uZc, uT, uR, uA, uB, uMez, uLla, uLlena;
uniform vec3 uBuj;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return 0.55 * rn(p) + 0.28 * rn(p * 2.1) + 0.17 * rn(p * 4.3); }
// dentro del gas: devuelve la distancia (m) al borde más cercano (camisa, techo, pistón), o < 0 fuera
float dentro(vec3 p){
  float u = p.x * ${BANCO[0].a[0].toFixed(6)} + (p.y - ${EJE.toFixed(4)}) * ${BANCO[0].a[1].toFixed(6)};
  float v = p.x * ${BANCO[0].n[0].toFixed(6)} + (p.y - ${EJE.toFixed(4)}) * ${BANCO[0].n[1].toFixed(6)};
  float d = uZc - p.z, w2 = ${(RB * RB).toFixed(8)} - d * d;
  if (w2 <= 0.0) return -1.0;
  float roof = ${(UD + ROOF).toFixed(5)} + (v < 0.0 ? v * ${Math.tan(GI).toFixed(5)} : -v * ${Math.tan(GE).toFixed(5)});
  return min(min(sqrt(w2) - abs(v), roof - u), u - uCorona);
}`;
const MEZCLA_FS = GAS_COMUN + `
void main(){ float e = dentro(vP); if (e <= 0.0) discard;
  float n = fbm(vec3(vP.x * 160.0, vP.y * 160.0 + uT * 0.7, vP.z * 160.0 - uT * 0.4));
  float a = uMez * smoothstep(0.0, 0.004, e) * (0.05 + 0.07 * n) * (1.0 - 0.85 * uLla);
  gl_FragColor = vec4(vec3(0.86, 0.88, 0.90), a);${FIN_FS} }`;
const LLAMA_FS = GAS_COMUN + `
void main(){ float e = dentro(vP); if (e <= 0.0) discard;
  float r = length(vP - uBuj), n = fbm(vP * 220.0 + vec3(0.0, -uT * 1.3, uT * 0.6));
  float frente = uR * (0.82 + 0.36 * n), q = max(1.0 - smoothstep(frente - 0.006, frente + 0.002, r), uLlena);
  if (q <= 0.0) discard;
  float borde = smoothstep(frente - 0.012, frente, r) * (1.0 - uLlena);
  vec3 nucleo = mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 0.97, 0.88), smoothstep(0.02, 0.0, r));
  vec3 c = mix(nucleo, vec3(0.95, 0.42, 0.12), max(borde, 0.55 * (1.0 - n) * uLlena));
  float a = q * uLla * smoothstep(0.0, 0.003, e) * (0.16 + 0.12 * n);
  gl_FragColor = vec4(c * a * 2.4, a);${FIN_FS} }`;
// destellos: un plano mirando a la cámara en cada cámara de combustión (intensidad por instancia)
const DEST_VS = `attribute float aI; varying vec2 vUv; varying float vI; uniform float uEsc;
void main(){ vUv = uv; vI = aI; vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float s = uEsc * (0.35 + 0.65 * sqrt(aI)); c.xyz += normalize(-c.xyz) * 0.05; c.xy += position.xy * s; gl_Position = projectionMatrix * c; }`;
const DEST_FS = `varying vec2 vUv; varying float vI; uniform float uK;
void main(){ float r = length(vUv - 0.5) * 2.0; if (r >= 1.0 || vI <= 0.001) discard;
  float n = exp(-r * r * 9.0), h = exp(-r * r * 2.6) * 0.45;
  vec3 c = mix(vec3(1.0, 0.50, 0.16), vec3(1.0, 0.92, 0.75), n);
  gl_FragColor = vec4(c * (n * 1.6 + h) * vI * uK, 1.0);${FIN_FS} }`;
function efectos(G) {
  const E = {}, zc = ZC(0);
  // láminas del gas (detrás del corte, hasta el fondo del cilindro)
  const NS = 12, pos = [], [vx, vy] = BANCO[0].n, [ax, ay] = BANCO[0].a;
  for (let k = 0; k < NS; k++) {
    const z = zc - 0.0015 - k / (NS - 1) * (RB - 0.003), q = [[-RB, UD - 0.105], [RB, UD - 0.105], [RB, UD + ROOF + 0.002], [-RB, UD + ROOF + 0.002]].map(([v, u]) => [u * ax + v * vx, EJE + u * ay + v * vy, z]);
    pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const U = { uCorona: { value: 0 }, uZc: { value: zc }, uT: { value: 0 }, uR: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uMez: { value: 0 }, uLla: { value: 0 }, uLlena: { value: 0 }, uBuj: { value: V(0, 0, 0) } };
  E.U = U;
  E.mezcla = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: GAS_VS, fragmentShader: MEZCLA_FS, transparent: true, depthWrite: false }));
  E.llama = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: GAS_VS, fragmentShader: LLAMA_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  for (const m of [E.mezcla, E.llama]) { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; G.add(m); }
  // la chispa: un hilo azul-blanco entre los electrodos y un halo pequeño
  const cc = document.createElement('canvas'); cc.width = cc.height = 128; const gc = cc.getContext('2d');
  const gr = gc.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(210,230,255,0.9)'); gr.addColorStop(0.4, 'rgba(120,160,255,0.25)'); gr.addColorStop(1, 'rgba(60,90,255,0)');
  gc.fillStyle = gr; gc.fillRect(0, 0, 128, 128);
  const tc = new THREE.CanvasTexture(cc); tc.colorSpace = THREE.SRGBColorSpace;
  E.chispa = new THREE.Sprite(new THREE.SpriteMaterial({ map: tc, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false }));
  E.chispa.renderOrder = 7; E.chispa.visible = false; G.add(E.chispa);
  const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.00022, 0.00022, 1, 6), new THREE.MeshBasicMaterial({ color: 0xeef4ff, toneMapped: false, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  hilo.renderOrder = 7; hilo.visible = false; G.add(hilo); E.hilo = hilo;
  // UNA sola luz cálida sin sombra: la de la llama del cilindro 1 (frase 4) o la de los destellos (nunca a la vez). Siempre encendida
  // (intensidad 0 cuando no hace falta): si se apagara y encendiera, cambiaría el número de luces y se recompilarían todos los materiales.
  E.luz = new THREE.PointLight(0xffa060, 0, 1.4, 2); E.luz.castShadow = false; G.add(E.luz);
  // destellos de los 16 cilindros
  const q = new THREE.PlaneGeometry(1, 1), aI = new THREE.InstancedBufferAttribute(new Float32Array(16), 1); q.setAttribute('aI', aI);
  E.dest = new THREE.InstancedMesh(q, new THREE.ShaderMaterial({ uniforms: { uEsc: { value: 0.12 }, uK: { value: 1 } }, vertexShader: DEST_VS, fragmentShader: DEST_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 16);
  for (let i = 0; i < 16; i++) { const b = i < 8 ? 0 : 1, [x, y] = xyDe(b, UD + 0.004, 0); E.dest.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, ZC(i))); }
  E.dest.frustumCulled = false; E.dest.renderOrder = 8; E.dest.visible = false; E.aI = aI; G.add(E.dest);
  return E;
}
// brillo de la explosión del cilindro i (0–1) a cig: sube en ≈ 4° y se apaga hacia los 40° después del PMS
const destello = (i, cig) => { const x = fase(i, cig); return sm(x, 0, 4) * (1 - sm(x, 10, 40)); };

// ================================================================== CUATRO TURBOS FANTASMA (los del antecesor): dos por banco, por fuera
const TURBO_P = [[0.52, 0.04, -0.84], [0.52, 0.04, -1.15]];   // (x, y relativa al eje, z) del banco A; el B es el espejo, DESF más atrás
// (cada uno junto a su colector 4 en 1; el de delante a la altura del centro del motor, donde mira la cámara de las frases 6–8)
const turboEn = (b, g) => V((b ? -1 : 1) * TURBO_P[g][0], EJE + TURBO_P[g][1], TURBO_P[g][2] - b * DESF);
function geoTurbo() {
  const L = [];
  const tor = (R, r, z) => { const t = new THREE.TorusGeometry(R, r, 20, 48); t.translate(0, 0, z); return t; };
  L.push(tor(0.056, 0.030, 0.052));                                  // caracol del compresor
  L.push(revYabierto([[0.040, 0.074], [0.036, 0.11], [0.040, 0.128], [0.047, 0.133]], 36, 0.5).rotateX(PI / 2).scale(1, 1, -1));   // boca del compresor (se gira a +z)
  L.push(new THREE.CylinderGeometry(0.031, 0.031, 0.06, 28).rotateX(PI / 2));             // cuerpo central
  L.push(tor(0.048, 0.027, -0.056));                                 // caracol de la turbina
  L.push(new THREE.CylinderGeometry(0.034, 0.034, 0.05, 28).rotateX(PI / 2).translate(0, 0, -0.098));   // salida de la turbina
  const sale = new THREE.CylinderGeometry(0.024, 0.024, 0.12, 20); sale.translate(0.060, 0.055, 0.052); L.push(sale);   // salida del compresor (tangente, hacia arriba)
  const ent = new THREE.CylinderGeometry(0.025, 0.025, 0.07, 20); ent.translate(0.055, -0.045, -0.056); L.push(ent);                       // entrada de la turbina
  return fundir(L);   // (con sus normales suaves: recalcularlas sin índice las dejaría planas y se verían las facetas en el contorno)
}
function geoRueda(n, R, z0, z1) {   // rueda de álabes curvos (compresor o turbina) a lo largo de z
  const L = [new THREE.CylinderGeometry(0.010, R * 0.45, Math.abs(z1 - z0), 20).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2)];
  for (let k = 0; k < n; k++) { const a = new THREE.BoxGeometry(0.0016, R * 0.8, Math.abs(z1 - z0) * 0.9, 1, 4, 4), p = a.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + R * 0.55, z = p.getZ(i), tw = z / Math.abs(z1 - z0) * 1.1; p.setXYZ(i, p.getX(i) * Math.cos(tw) - y * Math.sin(tw), p.getX(i) * Math.sin(tw) + y * Math.cos(tw), z); }
    a.computeVertexNormals(); a.rotateZ(k / n * TAU); a.translate(0, 0, (z0 + z1) / 2); L.push(a); }
  return fundir(L);
}
function turbos(G) {
  const T = { G: new THREE.Group() }; G.add(T.G);
  // carcasa del turbo: la del banco B es el espejo (la salida del compresor y la entrada de la turbina miran hacia fuera en los dos lados)
  const gt = geoTurbo();
  T.casco = [new THREE.InstancedMesh(gt, MT.turbo, 2), new THREE.InstancedMesh(espejar(gt), MT.turbo, 2)];
  T.rC = new THREE.InstancedMesh(geoRueda(12, 0.040, 0.040, 0.066), MT.turboR, 4); T.rT = new THREE.InstancedMesh(geoRueda(11, 0.034, -0.068, -0.046), MT.turboR, 4);
  for (const m of [...T.casco, T.rC, T.rT]) { m.frustumCulled = false; m.renderOrder = 4; T.G.add(m); }
  // tubos fantasma: del colector a la turbina y del compresor a la caja de aire; y dentro, las estelas
  const tub = [], est = { aire: [], esc: [] };
  for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) {
    const s = b ? -1 : 1, c = turboEn(b, g), [mx, my] = CENTRO_COL[g], zo = g === 0 ? c.z - 0.02 : zCol(b, 1) - 0.06;
    const pe = [V(s * mx, EJE + my - (g ? 0.02 : 0), zo), V(s * (mx + 0.08), EJE + my - 0.03, lerp(zo, c.z - 0.056, 0.5)), V(c.x + s * 0.055, c.y - 0.08, c.z - 0.056), V(c.x + s * 0.055, c.y - 0.05, c.z - 0.056)];
    // aire: sube pegado al costado de la culata, pasa por encima de la tapa de levas y entra por el lado de la caja de aire
    const pa = [V(c.x + s * 0.060, c.y + 0.112, c.z + 0.052), V(c.x + s * 0.060, c.y + 0.25, c.z + 0.052), V(s * 0.43, EJE + 0.45, c.z + 0.04), V(s * 0.30, EJE + 0.478, c.z + 0.034), V(s * 0.181, EJE + 0.47, c.z + 0.03)];
    const ce = new THREE.CatmullRomCurve3(pe, false, 'centripetal'), ca = new THREE.CatmullRomCurve3(pa, false, 'centripetal');
    tub.push(new THREE.TubeGeometry(ce, 40, 0.026, 12), new THREE.TubeGeometry(ca, 56, 0.025, 12));
    // abrazaderas en las dos puntas del tubo del aire y en la entrada de la turbina
    for (const [p, d] of [[ca.getPointAt(0), ca.getTangentAt(0)], [ca.getPointAt(1), ca.getTangentAt(1)], [pe[2], Y1V]]) { const ab = new THREE.TorusGeometry(0.027, 0.004, 6, 28); orientar(ab, p, d, Z1V); tub.push(ab); }
    est.esc.push(new THREE.TubeGeometry(ce, 40, 0.017, 8)); est.aire.push(new THREE.TubeGeometry(ca, 48, 0.016, 8));
  }
  T.tubos = new THREE.Mesh(fundir(tub), MT.turboT); T.tubos.renderOrder = 4; T.G.add(T.tubos);
  const EST_FS = c => `varying vec2 vUv; uniform float uF, uA; void main(){ float s = fract(vUv.x * 7.0 - uF + 0.25 * sin(vUv.y * 6.2832 * 2.0)); float a = smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.35, 0.9, s)) * uA;
    float r = abs(fract(vUv.y * 2.0) - 0.5) * 2.0; a *= 0.6 + 0.4 * r; if (a < 0.003) discard; gl_FragColor = vec4(${c}, a);${FIN_FS} }`;
  const EST_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  T.uA = { uF: { value: 0 }, uA: { value: 0 } }; T.uE = { uF: { value: 0 }, uA: { value: 0 } };
  // estelas: el aire, gris medio azulado; el escape, gris más oscuro y cálido (las dos se ven sobre el blanco del estudio)
  T.aire = new THREE.Mesh(fundir(est.aire), new THREE.ShaderMaterial({ uniforms: T.uA, vertexShader: EST_VS, fragmentShader: EST_FS('vec3(0.16, 0.19, 0.24)'), transparent: true, depthWrite: false }));
  T.esc = new THREE.Mesh(fundir(est.esc), new THREE.ShaderMaterial({ uniforms: T.uE, vertexShader: EST_VS, fragmentShader: EST_FS('vec3(0.085, 0.075, 0.068)'), transparent: true, depthWrite: false }));
  for (const m of [T.aire, T.esc]) { m.renderOrder = 6; m.frustumCulled = false; T.G.add(m); }
  T.G.visible = false;
  return T;
}

// ================================================================== MONTAJE: build(S) → { G, anc, set }
const UNO = new THREE.Vector3(1, 1, 1);
const _m4 = new THREE.Matrix4(), _m5 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Euler();
// orden de las instancias del mecanismo: los cilindros de delante primero (1, 9, 2, 10, 3, 11…), para poder pintar solo los primeros
const ORD = [0, 8, 1, 9, 2, 10, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15], RANGO = ORD.map((_, i) => ORD.indexOf(i));   // RANGO[i]: puesto del cilindro i
const qDir = (dx, dy) => new THREE.Quaternion().setFromAxisAngle(Z1V, Math.atan2(-dx, dy));   // giro alrededor de z que lleva +Y a (dx, dy)
const QB = BANCO.map(B => qDir(B.a[0], B.a[1]));                                               // +Y → eje de los cilindros del banco
const UVM = { carb: 0.03, aluF: 0.05, aluM: 0.08, aluMd: 0.08, mag: 0.05, tit: 0.08, goma: 0.1, torn: 0.05, int: 0.04, port: 0.04, camisa: 0.05, bobina: 0.1 };
const plano = (P, z, Mw) => P.set(_n.set(0, 0, -1), z).applyMatrix4(Mw);
// la sección del frente del cigüeñal que toca pintar en zp (0 amortiguador, 1 polea, 2 morro, 3 apoyo 0, 4 brazo delantero; −1 nada)
function capaCig(zp) {
  if (zp > Z0 + 0.052) return -1;
  if (zp >= Z0 + 0.041) return 0;
  if (zp >= Z0 + 0.008 && zp <= Z0 + 0.022) return 1;
  if (zp >= ZM(0) + BW / 2) return 2;
  if (zp >= ZM(0) - BW / 2) return 3;
  if (zp >= ZM(0) - BW / 2 - W_WEB) return 4;
  return -1;
}
function geoTornillo() {   // cabeza hexagonal con su arandela, a lo largo de +Y desde la superficie
  const h = toCreasedNormals(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0040, 6), 0.5); h.translate(0, 0.0029, 0);
  const w = new THREE.CylinderGeometry(0.0060, 0.0060, 0.0009, 18); w.translate(0, 0.00045, 0);
  return fundir([w, h]);
}
const fadeT = (t, a, b, e = 0.18) => sm(t, a - 0.02, a + e) * (1 - sm(t, b - e, b));

export async function build(S) {
  texturas(); materiales();
  carcasa(); cilindroCortado(0); cilindroCortado(1);
  // tubos de las bujías (cruzan la cámara de levas) y bobinas de los 16 cilindros; tornillos
  const gBob = geoBobina(), gTub = revY([[0.0095, U_FLOOR - 0.004], [0.0125, U_FLOOR - 0.004], [0.0125, U_JOINT + 0.022], [0.0095, U_JOINT + 0.022]], 32, 0.6);
  for (let i = 0; i < 16; i++) { const b = i < 8 ? 0 : 1, o = V(0, EJE, ZC(i)), da = V(BANCO[b].a[0], BANCO[b].a[1], 0);
    addGeo('bobina', orientar(gBob.clone(), o, da)); DENTRO = i % 8 < 2 ? 1 : 2; addGeo('aluF', orientar(gTub.clone(), o, da)); DENTRO = 0; }
  { const gt = geoTornillo(); for (const b of TORN) addGeo('torn', orientar(gt.clone(), V(b.p[0], b.p[1], b.z), V(...b.d))); }
  // huecos de las bocas y gargantas (coordenadas del coche = locales de G)
  HOYOS.forEach((h, k) => { U_HOY.uHA.value[k].set(h.o.x, h.o.y, h.o.z, h.r); U_HOY.uHB.value[k].set(h.d.x, h.d.y, h.d.z, h.hl); });
  GARG.forEach((g, k) => { U_GAR.uGA.value[k].set(g.o.x, g.o.y, g.o.z, g.r); U_GAR.uGB.value[k].set(g.d.x, g.d.y, g.d.z, g.sTop); });

  const G = new THREE.Group(); G.name = 'motor';
  // ---- carcasa: cada material, una malla opaca y su gemela que se desvanece (misma geometría); paredes de los cilindros cortados
  const VISTA = [];
  // (soloCorte: las paredes de los cilindros cortados, solo con el corte abierto; dentro: las piezas interiores, con el corte abierto o
  // mientras la carcasa se desvanece)
  const mallaCarcasa = (n, g, soloCorte, dentro) => {
    const op = new THREE.Mesh(g, MT[n]), fd = new THREE.Mesh(g, MT[n + '_f']);
    op.castShadow = op.receiveShadow = fd.castShadow = fd.receiveShadow = true; fd.visible = false; G.add(op, fd); VISTA.push({ n, op, fd, soloCorte, dentro });
  };
  for (const k of Object.keys(GEO)) { const n = k.replace(/·[dl]$/, ''); mallaCarcasa(n, uvMetros(fundir(GEO[k]), UVM[n] ?? 0.1), false, k === n ? 0 : k.endsWith('·d') ? 1 : 2); }
  for (const [n, L] of [['int', PAREDES.int], ['camisa', PAREDES.camisa], ['port', PAREDES.puerto]]) if (L.length) mallaCarcasa(n, uvMetros(fundir(L), UVM[n]), true, true);
  const FADES = ['aluF', 'aluM', 'aluMd', 'mag', 'carb', 'tit', 'goma', 'torn', 'int', 'port', 'camisa', 'bobina'];
  // el cristal del fantasma: las siluetas llenas de la carcasa, en una sola malla
  const VIDRIO = new THREE.Mesh(fundir(GHOST), MT.cristal); VIDRIO.renderOrder = 3; VIDRIO.visible = false; G.add(VIDRIO);
  // la cara del corte
  const TAP = new THREE.Mesh(prepararTapa(), MT.tapa); TAP.receiveShadow = true; TAP.visible = false; G.add(TAP);

  // ---- cigüeñal (gira alrededor de su eje) y las caras de su frente cortado (giran con él)
  const CG = geoCiguenal(), CIG = new THREE.Group(); CIG.position.set(0, EJE, 0); G.add(CIG);
  const CIGM = {}; for (const [n, m] of [['fF', MT.aceroFc], ['fP', MT.aceroPc], ['rF', MT.aceroF], ['rP', MT.aceroP]]) { const me = new THREE.Mesh(CG[n], m); me.castShadow = me.receiveShadow = true; CIG.add(me); CIGM[n] = me; }
  const TAPAC = [circ(0, 0, 0.068, 64), circ(0, 0, 0.044, 48), circ(0, 0, 0.025, 36), circ(0, 0, R_MAIN, 48), perfilBrazo(0)].map(P => {
    const me = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ccw(P).map(p => V2(p[0], p[1])))), MT.corteAcero); me.visible = false; CIG.add(me); return me; });

  // ---- pistones, segmentos, bielas, válvulas, muelles, vasos, bujías (InstancedMesh: un draw call por pieza)
  const iM = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); return m; };
  const gp = geoPiston();
  const PIS = iM(gp.piston, MT.piston, 16), ANI = iM(gp.anillos, MT.anillo, 16), BIE = iM(geoBiela(), MT.aceroF, 16);
  const VA = iM(geoValvula(RV_I), MT.aceroP, 32), VE = iM(geoValvula(RV_E), MT.aceroP, 32), VAS = iM(geoVaso(), MT.aceroP, 64), MUE = iM(geoMuelle(), MT.muelle, 64);
  const gb = geoBujia(), BM = iM(gb.met, MT.bujia, 16), BC = iM(gb.cer, MT.ceram, 16);
  for (let i = 0; i < 16; i++) { const b = i < 8 ? 0 : 1, [x, y] = xyDe(b, UD + 0.007, 0); _m4.compose(_v.set(x, y, ZC(i)), QB[b], UNO); BM.setMatrixAt(RANGO[i], _m4); BC.setMatrixAt(RANGO[i], _m4); }
  const DV = [0, 1].map(b => ({ adm: dirValv(b, 'adm'), esc: dirValv(b, 'esc') })), AS = [0, 1].map(b => ({ adm: asiento(b, 'adm'), esc: asiento(b, 'esc') }));
  const QV = DV.map(d => ({ adm: qDir(d.adm.x, d.adm.y), esc: qDir(d.esc.x, d.esc.y) }));
  // ---- árboles de levas (cada uno gira en su eje) y la cara de su corte
  const LEVAS = [], EJES = [];
  for (const b of [0, 1]) for (const q of ['adm', 'esc']) {
    const gr = new THREE.Group(), e = ejeLeva(b, q); gr.position.set(e.x, e.y, 0); gr.userData.b = b; EJES.push(e);
    const me = new THREE.Mesh(geoArbol(b, q), b ? MT.levaB : MT.levaA); me.castShadow = me.receiveShadow = true; gr.add(me); G.add(gr); LEVAS.push(gr);
  }
  const gTope = new THREE.CircleGeometry(1, 36);
  const TOPES = LEVAS.map(() => { const me = new THREE.Mesh(gTope, MT.corteAcero); me.visible = false; G.add(me); return me; });
  const MECA = [PIS, ANI, BIE, VA, VE, VAS, MUE, BM, BC, CIGM.rF, CIGM.rP, ...LEVAS];
  for (const m of [ANI, VA, VE, VAS, MUE, BM, BC]) m.castShadow = false;   // sombras de piezas pequeñas: no se notan y cuestan
  // ---- efectos y turbos fantasma
  const E = efectos(G), T = turbos(G);
  const GAP = (() => { const [x, y] = xyDe(0, UD + 0.007 + 0.00165, 0); return V(x, y, ZC(0)); })();   // entre los electrodos de la bujía 1
  const CAM1 = (() => { const [x, y] = xyDe(0, UD + 0.002, 0); return V(x, y, ZC(0) - 0.012); })();    // dentro de la cámara 1, detrás del corte
  E.chispa.position.copy(GAP); E.hilo.position.copy(GAP); E.hilo.quaternion.copy(QB[0]); E.hilo.scale.set(1, 0.0009, 1);
  const POSD = Array.from({ length: 16 }, (_, i) => { const b = i < 8 ? 0 : 1, [x, y] = xyDe(b, UD + 0.004, 0); return V(x, y, ZC(i)); });
  const TPOS = [0, 1].map(b => [0, 1].map(g => turboEn(b, g)));
  // caras perpendiculares a z por las que pasa el corte (frentes y fondos de las piezas extruidas y del morro del cigüeñal): si el plano
  // cae justo encima, la tapa y la cara se pelean en profundidad (manchas); se aparta 0,8 mm hacia delante
  const CARAS = [...EXT.flatMap(e => [e.z0, e.z1]), Z0 + 0.008, Z0 + 0.022, Z0 + 0.041, Z0 + 0.044, Z0 + 0.052, ZM(0) - BW / 2, ZM(0) + BW / 2]
    .filter(z => z < Z_FRENTE + 0.002 && z > Z_CORTE - 0.002);
  const lejosDeCaras = z => { for (const c of CARAS) if (Math.abs(z - c) < 0.0006) return c + 0.0008; return z; };

  const est = { cig: 0 };
  function set(e = {}) {
    const cig = e.cig ?? 0, f = cl(e.fantasma ?? 0), corte = cl(e.corte ?? 0), t = e.t ?? 0;
    est.cig = cig;
    G.updateWorldMatrix(true, false);
    // ---- el plano del corte (en mm enteros: la tapa solo se repinta cuando cambia) y los de los árboles de levas
    const abierto = corte > 0.0005, zp = abierto ? lejosDeCaras(Math.round(lerp(Z_FRENTE, Z_CORTE, corte) * 1000) / 1000) : 10;
    const zL = [abierto ? Math.max(zp, ZC(0) + 0.03) : 10, abierto ? Math.max(zp, ZC(8) + 0.03) : 10];
    plano(PLANO, zp, G.matrixWorld); plano(PLANO_LA, zL[0], G.matrixWorld); plano(PLANO_LB, zL[1], G.matrixWorld);
    // ---- carcasa opaca → desvaneciéndose → cristal
    const op = f < 0.001, fd = !op && f < 0.999, sc = abierto ? '' : '_s';   // sc: con el corte cerrado, los materiales sin plano
    for (const v of VISTA) {
      const ok = v.soloCorte ? abierto : !v.dentro || fd || (abierto && v.dentro === 1);
      v.op.visible = ok && op; v.fd.visible = ok && fd;
      if (!v.soloCorte) { v.op.material = MT[v.n + sc]; v.fd.material = MT[v.n + '_f' + sc]; }
    }
    if (fd) for (const n of FADES) { MT[n + '_f'].opacity = 1 - f; if (MT[n + '_f_s']) MT[n + '_f_s'].opacity = 1 - f; }
    VIDRIO.visible = !op; VIDRIO.material = abierto ? MT.cristal : MT.cristal_s; MT.cristal.userData.fr.uOp.value = f;
    // el mecanismo solo se pinta si se puede ver (carcasa abierta, cortada o de cristal); el frente del cigüeñal (polea y amortiguador)
    // asoma siempre
    const meca = !op || abierto, pocos = op && abierto;   // pocos: con el corte abierto y la carcasa opaca solo se ven los cilindros 1, 2, 9 y 10
    for (const m of MECA) m.visible = meca;
    for (const [m, n] of [[PIS, 1], [ANI, 1], [BIE, 1], [BM, 1], [BC, 1], [VA, 2], [VE, 2], [VAS, 4], [MUE, 4]]) m.count = n * (pocos ? 4 : 16);
    CIGM.fF.material = abierto ? MT.aceroFc : MT.aceroF; CIGM.fP.material = abierto ? MT.aceroPc : MT.aceroP;
    for (const gr of LEVAS) gr.children[0].material = abierto ? (gr.userData.b ? MT.levaB : MT.levaA) : MT.leva;
    TAP.visible = abierto && f < 0.999;
    if (TAP.visible) {
      TAP.material = op ? MT.tapa : MT.tapa_f; MT.tapa_f.opacity = 1 - f; TAP.position.z = zp;
      if (TAPA.zp !== zp) { pintaTapa(zp); TAPA.zp = zp; }
    }
    // ---- cigüeñal
    CIG.rotation.z = -cig;
    const kc = abierto ? capaCig(zp) : -1; TAPAC.forEach((m, k) => { m.visible = k === kc; m.position.z = zp; });
    // ---- pistones y bielas (biela-manivela de verdad)
    for (let i = 0; i < 16; i++) {
      const p = piston(i, cig), b = p.b, z = ZC(i), [x, y] = xyDe(b, p.s, 0), r = RANGO[i];
      _m4.compose(_v.set(x, y, z), QB[b], UNO); PIS.setMatrixAt(r, _m4); ANI.setMatrixAt(r, _m4);
      const px = RC * Math.sin(p.psi), py = EJE + RC * Math.cos(p.psi);
      _q.setFromAxisAngle(Z1V, Math.atan2(-(x - px), y - py)); _m4.compose(_v.set(px, py, z), _q, UNO); BIE.setMatrixAt(r, _m4);
    }
    PIS.instanceMatrix.needsUpdate = ANI.instanceMatrix.needsUpdate = BIE.instanceMatrix.needsUpdate = true;
    // ---- válvulas, vasos y muelles (la válvula baja su alzada hacia la cámara; el muelle se comprime)
    for (let i = 0; i < 16; i++) {
      const b = i < 8 ? 0 : 1, z = ZC(i), r = RANGO[i];
      for (const q of ['adm', 'esc']) {
        const Lf = alzada(i, cig, q), dv = DV[b][q], o = AS[b][q], Q = QV[b][q], ZV = q === 'adm' ? ZV_I : ZV_E, IM = q === 'adm' ? VA : VE;
        for (const sz of [-1, 1]) {
          const zz = z + sz * ZV, kv = 2 * r + (sz > 0 ? 1 : 0), k = 4 * r + (q === 'adm' ? 0 : 2) + (sz > 0 ? 1 : 0);
          _m4.compose(_v.set(o.x - dv.x * Lf, o.y - dv.y * Lf, zz), Q, UNO); IM.setMatrixAt(kv, _m4);
          _m4.compose(_v.set(o.x + dv.x * (S_TOP - Lf), o.y + dv.y * (S_TOP - Lf), zz), Q, UNO); VAS.setMatrixAt(k, _m4);
          _m4.compose(_v.set(o.x + dv.x * S_ASIENTO_M, o.y + dv.y * S_ASIENTO_M, zz), Q, _s.set(1, (L_MUELLE - Lf) / L_MUELLE, 1)); MUE.setMatrixAt(k, _m4);
        }
      }
    }
    VA.instanceMatrix.needsUpdate = VE.instanceMatrix.needsUpdate = VAS.instanceMatrix.needsUpdate = MUE.instanceMatrix.needsUpdate = true;
    // ---- árboles de levas (media vuelta por vuelta del cigüeñal) y su corte
    for (const gr of LEVAS) gr.rotation.z = -cig / 2;
    TOPES.forEach((m, j) => { const z = zL[j >> 1]; m.visible = z < Z0 + 0.024; if (m.visible) { m.position.set(EJES[j].x, EJES[j].y, z); m.scale.setScalar(radioArbol(j >> 1, z)); } });
    // ---- mezcla, chispa y llama del cilindro 1
    const U = E.U, mez = cl(e.mezcla ?? 0), chi = cl(e.chispa ?? 0), lla = cl(e.llama ?? 0), des = cl(e.destellos ?? 0), dEsc = e.destelloEsc ?? 1;
    U.uCorona.value = piston(0, cig).s + HC; U.uT.value = t; U.uBuj.value.copy(GAP);
    U.uMez.value = mez; E.mezcla.visible = abierto && mez > 0.002;
    const antes = fase(0, cig) > 540;   // la llama crece antes del PMS; después llena la cámara y baja con el pistón
    U.uLla.value = lla; U.uR.value = antes ? 0.062 * eo(lla) : 0.062; U.uLlena.value = antes ? sm(lla, 0.75, 1) : 1;
    E.llama.visible = abierto && lla > 0.002;
    E.chispa.visible = E.hilo.visible = abierto && chi > 0.002;
    if (E.chispa.visible) { const fl = 0.78 + 0.22 * Math.sin(t * 83.0) * Math.sin(t * 37.0 + 1.3); E.chispa.material.opacity = chi * fl; E.chispa.scale.setScalar(0.011 * (0.55 + 0.45 * chi) * fl); E.hilo.material.opacity = chi; }
    let li = 0;
    if (lla > 0.002 || chi > 0.002) {
      const w = lla / (lla + chi + 1e-6);
      E.luz.position.copy(CAM1); E.luz.distance = 0.4; E.luz.color.setRGB(lerp(0.75, 1, w), lerp(0.85, 0.6, w), lerp(1, 0.3, w)); li = 0.0030 * lla + 0.0008 * chi;
    }
    // ---- destellos de los 16 cilindros según el orden de encendido
    E.dest.visible = des > 0.002;
    if (E.dest.visible) {
      let sw = 0; _v.set(0, 0, 0);
      for (let i = 0; i < 16; i++) { const w = destello(i, cig) * des; E.aI.array[i] = w; if (w > 0) { _v.addScaledVector(POSD[i], w); sw += w; } }
      E.aI.needsUpdate = true; E.dest.material.uniforms.uEsc.value = 0.12 * dEsc;
      if (sw > 0 && li === 0) { E.luz.position.copy(_v.multiplyScalar(1 / sw)); E.luz.distance = 1.4; E.luz.color.setRGB(1, 0.55, 0.25); li = 0.03 * Math.min(sw, 1.5) * dEsc; }
    }
    E.luz.intensity = li;
    // ---- turbos fantasma: llegan desde fuera girando y se enganchan
    const tu = cl(e.turbos ?? 0); T.G.visible = tu > 0.002;
    if (T.G.visible) {
      const fu = 1 - eio(tu), gir = e.turboGiro ?? 0; let j = 0;
      for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) {
        const c = TPOS[b][g], s = b ? -1 : 1;
        _m4.compose(_v.set(c.x + s * 0.55 * fu, c.y + 0.35 * fu * fu, c.z + (g ? -0.15 : 0.15) * fu), _q.setFromEuler(_e.set(0.4 * fu, s * 0.8 * fu, 0)), UNO);
        T.casco[b].setMatrixAt(g, _m4);
        _m5.makeRotationZ(gir).premultiply(_m4); T.rC.setMatrixAt(j, _m5); T.rT.setMatrixAt(j, _m5); j++;
      }
      for (const m of [...T.casco, T.rC, T.rT]) m.instanceMatrix.needsUpdate = true;
      MT.turbo.userData.fr.uOp.value = MT.turboR.userData.fr.uOp.value = sm(tu, 0, 0.6);
      MT.turboT.userData.fr.uOp.value = sm(tu, 0.75, 1);
      T.uA.uA.value = cl(e.aireTurbo ?? 0) * sm(tu, 0.85, 1); T.uA.uF.value = gir * 0.12; T.aire.visible = T.uA.uA.value > 0.002;
      T.uE.uA.value = cl(e.escapeTurbo ?? 0) * sm(tu, 0.85, 1); T.uE.uF.value = gir * 0.10; T.esc.visible = T.uE.uA.value > 0.002;
    }
  }

  // ---- puntos de interés (coordenadas del coche)
  const valv1 = q => { const o = AS[0][q], dv = DV[0][q]; return V(o.x + dv.x * 0.045, o.y + dv.y * 0.045, ZC(0) + (q === 'adm' ? ZV_I : ZV_E)); };
  const anc = {
    bloque: V(0, EJE + 0.15, (Z0 + Z1) / 2),
    bujia1: GAP.clone(),
    camara1: CAM1.clone().setZ(ZC(0) - 0.004),
    piston1: () => { const p = piston(0, est.cig), [x, y] = xyDe(0, p.s + HC, 0); return V(x, y, ZC(0)); },
    biela1: () => { const p = piston(0, est.cig), [x, y] = xyDe(0, p.s, 0); return V((x + RC * Math.sin(p.psi)) / 2, (y + EJE + RC * Math.cos(p.psi)) / 2, ZC(0)); },
    muniequilla1: () => { const p = piston(0, est.cig); return V(RC * Math.sin(p.psi), EJE + RC * Math.cos(p.psi), (ZC(0) + ZC(8)) / 2); },
    ciguenal: V(0, EJE, ZM(1) + BW / 2 + W_WEB),
    valvulasAdm1: valv1('adm'), valvulasEsc1: valv1('esc'),
    admision: V(0, EJE + 0.46, (Z0 + Z1) / 2),
    escape: V(CENTRO_COL[0][0], EJE + CENTRO_COL[0][1], zCol(0, 0)),
    turbos: TPOS.flat().map(p => p.clone()),
    caja: V(0, L.caja.y, (L.caja.z0 + L.caja.z1) / 2),
    montajeMotorTrasero: V(-0.150, L.motorTrasero.c[1], L.motorTrasero.c[2]),
  };
  G.userData.partes = { VISTA, MECA, TAP, VIDRIO, CIG, E, T };   // (para medir el coste por partes en el laboratorio)
  set({});
  return { G, anc, set };
}

// ================================================================== PRUEBAS (laboratorio): el motor subido L.levanta como en el vídeo
// el estado de la frase 4 en el segundo tv del vídeo (lo mismo que motorEn/cigEn de main.js)
function frase4(M, F, tv) {
  const a = M.cilindro, b = M.empuja + 0.05, c = M.girar + 0.35, d = F[3][1] + 0.2;
  let cig;
  if (tv < a) cig = -1.2; else if (tv < M.chispa) cig = -1.2 + sm(tv, a, M.chispa); else if (tv < b) cig = -0.2 + 0.2 * sm(tv, M.chispa, b);
  else if (tv < c) cig = PI * sm(tv, b, c); else if (tv < d) cig = PI + 1.4 * (tv - c) / (d - c);
  else { const s = tv - d; cig = PI + 1.4 + 0.6 * TAU * s + 13.4 * TAU * Math.max(0, s - 0.3) ** 2 / 2; }   // ≈ la rampa hasta 14 vueltas/s
  return { t: tv, cig,
    corte: sm(tv, F[3][0] - 0.35, M.cilindro + 0.25) * (1 - sm(tv, M.nueve - 0.1, M.vueltas + 0.2)),
    fantasma: fadeT(tv, M.nueve - 0.1, 46.5, 0.4),
    mezcla: sm(tv, M.cilindro, M.chispa - 0.1) * (1 - sm(tv, M.explotar - 0.05, M.explotar + 0.35)),
    chispa: fadeT(tv, M.chispa + 0.05, M.chispa + 0.55, 0.06),
    llama: sm(tv, M.explotar - 0.05, M.explotar + 0.25) * (1 - sm(tv, M.empuja + 0.2, M.piston + 0.2)),
    destellos: fadeT(tv, M.nueve, 42.3, 0.3) };
}
// las claves de cámara del vídeo de la frase 4 a la 5 (main.js: [t, px, py, pz, mx, my, mz, fov], mundo, motor subido)
const CAM4 = [[14.95, 0.70, 2.20, 1.05, 0.05, 1.62, -0.70, 36], [15.40, 0.55, 2.00, 0.60, 0.12, 1.72, -0.42, 32], [17.20, 0.42, 1.92, 0.36, 0.17, 1.76, -0.44, 30],
  [19.20, 0.40, 1.86, 0.34, 0.15, 1.70, -0.44, 30], [21.10, 0.36, 1.70, 0.40, 0.08, 1.62, -0.44, 32], [22.60, 1.40, 2.40, 1.30, 0.00, 1.68, -0.80, 32], [24.60, 2.00, 2.55, 0.80, 0.00, 1.66, -0.85, 32]];
const CAM6 = [[26.20, 2.20, 2.40, 0.20, 0.00, 1.64, -0.85, 32], [28.40, 2.25, 2.15, -0.50, 0.30, 1.66, -1.00, 32], [31.00, 2.15, 2.20, -0.30, 0.25, 1.66, -0.95, 32],
  [33.60, 2.05, 2.20, -0.10, 0.20, 1.66, -0.95, 32], [36.50, 2.00, 2.30, 0.60, 0.00, 1.66, -0.85, 32]];   // (las de main.js)
function clave(K, t) {   // interpolación suave entre claves (basta para las pruebas)
  if (t <= K[0][0]) return K[0].slice(1); if (t >= K[K.length - 1][0]) return K[K.length - 1].slice(1);
  let i = 0; while (t > K[i + 1][0]) i++;
  const u = eio((t - K[i][0]) / (K[i + 1][0] - K[i][0])); return K[i].slice(1).map((v, j) => lerp(v, K[i + 1][j + 1], u));
}
export function demo(S, n, t) {
  const P = S.P.motor; if (!P) return {};
  const lev = S.L.levanta, G = P.G, c = (p, m, fov) => S.U.camara(S, V(p[0], p[1], p[2]), V(m[0], m[1], m[2]), fov);
  G.position.set(0, lev, 0);
  if (window.LAB && window.LAB.info && !S.mbSub) { const r = S.renderer.info.render; console.error(`INFO motor: ${r.triangles} triángulos, ${r.calls} draw calls (fotograma anterior)`); }
  const foco = V(0, lev + 0.30, -0.8), cen = V(0, lev + EJE + 0.12, (Z0 + Z1) / 2 - 0.15);
  const kc = (tv) => { const k = clave(CAM4, tv); c(k.slice(0, 3), k.slice(3, 6), k[6]); };
  if (n === 'entero') {   // el conjunto girando despacio: tres cuartos desde delante-arriba (t < 1,5) y desde atrás (t ≥ 1,5)
    P.set({ t, cig: t * 3 });
    const az = t < 1.5 ? 0.75 + 0.12 * t : 2.55 + 0.12 * (t - 1.5); c(S.U.orbita(cen, 2.5, az, 0.42).toArray(), cen.toArray(), 32);
    return { foco };
  }
  if (n === 'fantasma') {   // bloque de cristal con el mecanismo y los destellos a ralentí (1 vuelta/s)
    P.set({ t, cig: TAU * t, fantasma: 1, destellos: 1 });
    c(S.U.orbita(cen, 2.2, 0.95 + 0.1 * t, 0.40).toArray(), cen.toArray(), 32);
    return { foco };
  }
  if (n === 'corte' || n === 'cierre') {   // la frase 4 del vídeo (t = 0 → 14,55 s) o el paso de la 4 a la 5 (t = 0 → 21,9 s)
    const tv = (n === 'corte' ? 14.55 : 21.9) + t, e = frase4(S.M, S.F, tv);
    P.set(e); kc(tv);
    return { foco, mb: n === 'cierre' && tv > 22.0 ? 5 : 0 };
  }
  if (n === 'ciclo') {   // corte abierto y el ciclo entero despacio (cuarto de vuelta por segundo): tiempos de las válvulas
    P.set({ t, cig: -0.6 + t * PI / 2, corte: 1 });
    kc(18.2);
    return { foco };
  }
  if (n === 'rapido') {   // fantasma a 14 vueltas/s con desenfoque de movimiento (5 subfotogramas)
    P.set({ t, cig: 14 * TAU * t, fantasma: 1, destellos: 1 });
    kc(24.6);
    return { foco, mb: 5 };
  }
  if (n === 'turbos') {   // los cuatro turbos llegan (t 0 → 1,2), se enganchan y soplan; la cámara de las frases 6–8 del vídeo
    P.set({ t, cig: 2 * TAU * t, fantasma: 1, destellos: 1, destelloEsc: 1.6, turbos: sm(t, 0, 1.2), turboGiro: 12 * t, aireTurbo: sm(t, 1.0, 1.5), escapeTurbo: sm(t, 1.0, 1.5) });
    const k = clave(CAM6, 27.0 + 2.2 * t); c(k.slice(0, 3), k.slice(3, 6), k[6]);
    return { foco };
  }
  return { foco };
}
