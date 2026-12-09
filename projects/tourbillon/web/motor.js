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
  return TX;
}

// ================================================================== EL PLANO DEL CORTE y los planos de los árboles de levas (en el mundo)
// Se queda lo que está DETRÁS del plano (z ≤ zp): normal (0, 0, −1) y constante zp. set() los pasa al mundo con la matriz de G.
const PLANO = new THREE.Plane(V(0, 0, -1), 10), PLANO_LA = new THREE.Plane(V(0, 0, -1), 10), PLANO_LB = new THREE.Plane(V(0, 0, -1), 10);
// «huecos» por los que se ve de un conducto cortado al siguiente (las bocas de los conductos de los cilindros 1 y 9 en la cara de la culata):
// los materiales de la carcasa no pintan lo que queda dentro de estos cilindros cortos (eje, radio, medio largo; en el mundo)
const NH = 8, U_HOY = { uHA: { value: Array.from({ length: NH }, () => new THREE.Vector4(0, -99, 0, 0)) }, uHB: { value: Array.from({ length: NH }, () => new THREE.Vector4(0, 1, 0, 0)) } };
function conHuecos(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uHA = U_HOY.uHA; s.uniforms.uHB = U_HOY.uHB;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPh;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPh = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWPh; uniform vec4 uHA[${NH}]; uniform vec4 uHB[${NH}];`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
for (int i = 0; i < ${NH}; i++) { vec3 d = vWPh - uHA[i].xyz; float s = dot(d, uHB[i].xyz);
  if (abs(s) < uHB[i].w && dot(d, d) - s * s < uHA[i].w * uHA[i].w) discard; }`);
  };
  m.customProgramCacheKey = () => 'huecos' + NH;
  return m;
}

// ================================================================== MATERIALES (todo en grises; cada pieza por su tono y su acabado)
const MT = {};
const VID = { op: [], fade: [] };   // las mallas de la carcasa: opacas y su gemela que se desvanece (fantasma)
function materiales() {
  const T = texturas(), C = m => { m.clippingPlanes = [PLANO]; m.clipShadows = true; return m; };
  const std = o => new THREE.MeshStandardMaterial(o);
  // carcasa (se corta con el plano): aluminio fundido, aluminio mecanizado, magnesio de las tapas, carbono, titanio de los escapes
  MT.aluF = conHuecos(C(std({ color: 0xc3c6c9, metalness: 0.55, roughness: 0.5, normalMap: T.fund, normalScale: k2(0.45) })));
  MT.aluM = conHuecos(C(std({ color: 0xd2d5d8, metalness: 0.85, roughness: 0.27, normalMap: T.mec, normalScale: k2(0.18) })));
  MT.mag = conHuecos(C(std({ color: 0x6b6f73, metalness: 0.35, roughness: 0.42, normalMap: T.fund, normalScale: k2(0.25) })));
  MT.carb = conHuecos(C(std({ color: 0xffffff, map: T.carbC, metalness: 0.1, roughness: 0.3, normalMap: T.carbN, normalScale: k2(0.55) })));
  MT.tit = C(std({ color: 0x9a9ea2, metalness: 0.9, roughness: 0.33, normalMap: T.mec, normalScale: k2(0.12), side: THREE.DoubleSide }));
  MT.goma = C(std({ color: 0x232527, metalness: 0, roughness: 0.62 }));
  MT.torn = C(std({ color: 0x74787c, metalness: 1, roughness: 0.3 }));
  // paredes de los huecos cortados (por dentro de la fundición) y de las camisas bruñidas
  MT.int = C(std({ color: 0x9da1a5, metalness: 0.45, roughness: 0.62, normalMap: T.fund, normalScale: k2(0.5) }));
  MT.camisa = C(std({ color: 0xb4b8bc, metalness: 0.9, roughness: 0.24, normalMap: T.brun, normalScale: k2(0.12) }));
  // mecanismo (NO se corta)
  MT.aceroF = std({ color: 0x7b7f83, metalness: 1, roughness: 0.3, normalMap: T.fund, normalScale: k2(0.15) });
  MT.aceroP = std({ color: 0xaeb2b6, metalness: 1, roughness: 0.13 });
  MT.piston = std({ color: 0xc7cacd, metalness: 0.9, roughness: 0.26, normalMap: T.mec, normalScale: k2(0.1) });
  MT.anillo = std({ color: 0x45484b, metalness: 1, roughness: 0.28 });
  MT.muelle = std({ color: 0x55585b, metalness: 1, roughness: 0.34 });
  MT.ceram = std({ color: 0xececea, metalness: 0, roughness: 0.2 });
  MT.bobina = C(std({ color: 0x2c2e31, metalness: 0.05, roughness: 0.45 }));
  // árboles de levas: se cortan con su propio plano (un poco por delante del corte, para que se vean las levas del cilindro 1)
  MT.levaA = std({ color: 0xa6aaae, metalness: 1, roughness: 0.16, clippingPlanes: [PLANO_LA], clipShadows: true });
  MT.levaB = MT.levaA.clone(); MT.levaB.clippingPlanes = [PLANO_LB];
  // el frente del cigüeñal (morro, apoyo 0 y brazo delantero) se va con el corte: así se ven las dos bielas en la muñequilla 1
  MT.aceroFc = C(MT.aceroF.clone()); MT.aceroPc = C(MT.aceroP.clone());
  // cristal del fantasma: gris claro, casi transparente de frente y más visible de canto (Fresnel); no escribe profundidad
  MT.cristal = C(std({ color: 0xdfe3e7, metalness: 0, roughness: 0.22, transparent: true, depthWrite: false, opacity: 1, envMapIntensity: 1.2 }));
  fresnel(MT.cristal, 0.035, 0.42, 2.6);
  // turbos fantasma: cristal esmerilado muy claro
  MT.turbo = std({ color: 0xf2f4f6, metalness: 0, roughness: 0.5, transparent: true, depthWrite: false, opacity: 1 });
  fresnel(MT.turbo, 0.10, 0.55, 2.2);
  MT.turboR = std({ color: 0xe6e9ec, metalness: 0.2, roughness: 0.35, transparent: true, depthWrite: false, opacity: 1 });
  fresnel(MT.turboR, 0.30, 0.7, 2.0);
  // las gemelas que se desvanecen (fantasma entre 0 y 1): mismas texturas, transparentes, escriben profundidad
  for (const n of ['aluF', 'aluM', 'mag', 'carb', 'tit', 'goma', 'torn', 'int', 'camisa', 'bobina']) {
    const f = MT[n].clone(); f.transparent = true; f.depthWrite = true; f.clippingPlanes = [PLANO];
    if (MT[n].onBeforeCompile && n !== 'tit' && n !== 'goma' && n !== 'torn' && n !== 'int' && n !== 'camisa' && n !== 'bobina') conHuecos(f);
    MT[n + '_f'] = f;
  }
}
// transparencia de cristal: alfa = a0 de frente → a1 de canto
function fresnel(m, a0, a1, p) {
  m.userData.fr = { uA0: { value: a0 }, uA1: { value: a1 }, uOp: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.fr);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uA0, uA1, uOp;')
      .replace('#include <opaque_fragment>', `float fre = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), ${p.toFixed(2)});
diffuseColor.a = uOp * mix(uA0, uA1, fre);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fresnel' + p;
}

// ================================================================== REGISTRO DE LA CARCASA (lo mismo sirve para el 3D y para la cara cortada)
// EXT: extrusiones a lo largo de z de un contorno 2D (x, y del coche) con agujeros. Se pintan en la tapa si z0 ≤ zp ≤ z1.
// SEC: piezas que no son extrusiones (cilindros, conductos, tubos): sec(zp) → [{ p: polígonos, tono, hueco }] (hueco = se borra).
const EXT = [], SEC = [], GEO = {}, GHOST = [];
const TONO = { alu: 0.80, culata: 0.84, camisa: 0.6, junta: 0.3, mag: 0.70, carb: 0.30, tit: 0.66, bobina: 0.24, acero: 0.55, goma: 0.2, alu2: 0.76 };
function addGeo(mat, g) { (GEO[mat] || (GEO[mat] = [])).push(g); return g; }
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
  for (const s of [1, -1]) for (const z of [Z0 - 0.16, Z1 + 0.20]) pieza(absY(espejoSi(s, rrect(XSKO - 0.002, -0.030, XSKO + 0.034, 0.020, 0.006, 3))), [circ(XSKO + 0.018, -0.005, 0.008, 20)], z - 0.03, z + 0.03, 'aluF', TONO.alu, { ghost: false, b: 0.002 });
  // juntas de culata (acero multicapa: una raya oscura en el corte)
  for (const b of [0, 1]) pieza(vuAxy([[-V_BL, UD], [V_BL, UD], [V_BL, UH], [-V_BL, UH]], b), [], Z1, Z0, 'goma', TONO.junta, { ghost: false, b: 0 });
  // ---- BANCADAS (apoyos del cigüeñal, con su sombrerete y dos ventanas para que respire el cárter)
  const bancada = absY(redondear([[XSK, -0.040], intA[1], intA[2], ...espejoX([intA[2], intA[1], [XSK, -0.040]]), [-0.068, -0.040], [-0.054, -0.066], [0.054, -0.066], [0.068, -0.040]],
    [0.002, 0.006, 0.012, 0.012, 0.006, 0.002, 0.004, 0.012, 0.012, 0.004], 4));
  const agB = [circ(0, EJE, 0.0365, 48), circ(0.090, EJE + 0.026, 0.0145, 28), circ(-0.090, EJE + 0.026, 0.0145, 28)];
  for (let j = 0; j < 9; j++) pieza(bancada, agB, ZM(j) - BW / 2, ZM(j) + BW / 2, 'aluF', TONO.alu, { ghost: false, b: 0.0012 });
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
    for (const [z0, z1] of zz) pieza(torre, agT, z0, z1, 'aluF', TONO.culata, { ghost: false, b: 0.0012 });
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
  for (let i = 0; i < 16; i++) {
    const b = i < 8 ? 0 : 1, { bz } = trompeta(b, ZC(i));
    addGeo('aluMd', bz.malla(false, 26)); GHOST.push(bz.malla(false, 16));
    SEC.push({ sec: zp => [{ p: bz.sec(zp, 0.0018), tono: TONO.alu }, { p: bz.sec(zp), hueco: true }] });
    // labio de la boca y la mariposa (en su cuerpo de acelerador)
    const s = b ? -1 : 1, lab = new THREE.TorusGeometry(RUN.rb + 0.002, 0.0035, 8, 40); lab.rotateX(PI / 2); lab.translate(s * RUN.xm, EJE + RUN.ym + 0.012, ZC(i)); addGeo('aluM', lab);
  }
  for (let b = 0; b < 2; b++) for (let k = 0; k < 8; k++) {
    const cu = colector(b, k), t3 = tubo3(cu, R_ESC, 90);
    const g = new THREE.TubeGeometry(cu, 90, R_ESC, 14, false); addGeo('tit', g); GHOST.push(new THREE.TubeGeometry(cu, 40, R_ESC, 10, false));
    if (k === 0) SEC.push({ sec: zp => [{ p: t3.sec(zp), tono: TONO.tit }, { p: t3.sec(zp, -0.0016), hueco: true }] });
  }
  // los dos colectores (4 en 1) de cada banco y su salida, que baja y acaba en una brida
  for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) {
    const s = b ? -1 : 1, zm = zCol(b, g), sal = salidaEscape(b, g), [mx, my] = CENTRO_COL[g];
    const cono = revYabierto([[0.044, 0], [0.040, 0.02], [0.031, 0.05]], 28, 0.6); cono.rotateX(-PI / 2); cono.translate(s * mx, EJE + my, zm + 0.004); addGeo('tit', cono); GHOST.push(cono);
    const t = new THREE.TubeGeometry(sal, 60, 0.031, 16, false); addGeo('tit', t); GHOST.push(new THREE.TubeGeometry(sal, 30, 0.031, 10, false));
    const fin = sal.getPointAt(1), dir = sal.getTangentAt(1), br = new THREE.CylinderGeometry(0.048, 0.048, 0.010, 28); orientar(br, fin, dir); addGeo('tit', br);
  }
  // ---- CAJA DE CAMBIOS DE DOBLE EMBRAGUE (8 marchas) con el diferencial en el eje trasero y la cara para el motor eléctrico
  cajaCambios();
}
const espejoSi = (s, P) => (s > 0 ? P : espejoX(P));
function salidaEscape(b, g) {   // salida del colector g del banco b: la de delante sigue por debajo del haz de atrás; las dos acaban en una brida
  const s = b ? -1 : 1, [mx, my] = CENTRO_COL[g], z0 = zCol(b, g) - 0.046;
  const pts = g === 0 ? [V(s * mx, EJE + my, z0), V(s * mx, EJE + my - 0.004, z0 - 0.12), V(s * mx, EJE + my - 0.006, Z1 - 0.035)]
    : [V(s * mx, EJE + my, z0), V(s * (mx + 0.02), EJE + my - 0.025, z0 - 0.04), V(s * 0.44, EJE - 0.035, z0 - 0.075)];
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
    const p = new THREE.CylinderGeometry(0.022, 0.022, 0.16, 20); p.rotateZ(PI / 2); p.translate(s * 0.29, yR, zR); addGeo('torn', p);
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

// @@SIGUE@@
