// LA LÍNEA de «Faltan tres piezas», la protagonista: camión → 70 roja → (reducción) → 45 roja → (adaptador) → 45 amarilla → (bifurcación) → dos de 25: la vertical del
// balcón y la de la calle. Con sus racores, las tres piezas, las dos lanzas, los aros de tiza de los huecos, la ola de agua, los rayos X y el racor que no se suelta.
//   const L = await makeLinea(THREE, R, { scene, S, T, G, M, SIT });  L.set(t, cam)          // TODO sale de G.obj(n, t), S.lanza(n, t) y S.frente(t): función pura de t
//   L.G · L.mang = { m70, m45, m45b, izq, der, izqB } (Manguera de mangueras.js; izqB = el trozo del suelo del balcón a la lanza) · L.piezas = { 1, 2, 3 } · L.rac = racores · L.lanzas = { balcon, calle } · L.aros
//   L.punto(nombre, s) → Vector3 del eje de esa manguera a s metros de su principio (el lado del camión); s < 0, desde el final · L.largo(nombre) · L.pose(n, t) → { A, P, B | I, D }: { p, g (giro en Y), rx, rz } de cada cosa
// Necesita de otros (todo con repuesto): M.camion.boca ([x, y, z] o { p, d }) · M.acopla.pieza(n, t) → { p, d, giro? } antes de G.posada[n] · M.dotacion.manos(t).atras (por dónde sujeta la manguera el segundo del balcón).
// Ninguna manguera estira: cuando una punta se levanta, lo que falta sale de la S de al lado (se busca la anchura de la S que deja el largo igual) y el resto no se mueve.
import { Manguera, JUEGO, ola, RADIO } from './mangueras.js';
import { materialesPiezas, racor, makeReduccion, makeAdaptador, makeBifurcacion, makeLanza, sombraContacto, MED, ENG } from './piezas.js';
import { cl, mx, sm, pr, e3, eO } from './estado.js';

const TAU = Math.PI * 2, D2R = Math.PI / 180, SEP = 0.0022;
const sm5 = u => { u = cl(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const corto = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };           // de un ángulo a otro por el lado corto
export const COLOR = { 1: 0xff8a1f, 2: 0x22dcc4, 3: 0xb79bff };              // reducción, adaptador, bifurcación (los mismos que en los rótulos)

// ------------------------------------------------------------------ POSTURAS { p, g, rx, rz }: giro en Y, cabeceo y vuelta sobre su eje (orden YXZ; el eje de la pieza es +Z)
const pose = (p, d, rz = 0) => ({ p: [...p], g: Math.atan2(d[0], d[2]), rx: -Math.asin(cl(d[1], -1, 1)), rz });
const mez = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { p: a.p.map((x, i) => mx(x, b.p[i], k)), g: corto(a.g, b.g, k), rx: mx(a.rx, b.rx, k), rz: corto(a.rz, b.rz, k) });
const pon = (o, q) => { o.position.set(q.p[0], q.p[1], q.p[2]); o.rotation.set(q.rx, q.g, q.rz, 'YXZ'); return o; };
const eje = q => [Math.sin(q.g) * Math.cos(q.rx), -Math.sin(q.rx), Math.cos(q.g) * Math.cos(q.rx)];
const dista = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ------------------------------------------------------------------ CÓMO CAE una manguera de su racor al suelo: la elástica pesada (resuelta aparte) → perfil [[metros en planta, altura], …]
// lam = rigidez frente al peso: seca es una cinta que se descuelga enseguida; llena, un tubo que hace un arco largo
const LAM = { 70: [0.115, 0.62], 45: [0.105, 0.50], 25: [0.07, 0.50] };
const TALLO = { 70: 0.05, 45: 0.04, 25: 0.028 };                             // lo que sale recto del manguito (vacía, la tercera parte)
function caida(d, h, kLl, m = 0, kRep = 0) {                                 // h: altura del eje en el racor · kLl: 0 seca, 1 llena · m: pendiente con que sale · kRep: 1 = el racor suelto en el suelo (sale ya bajando)
  const lam = mx(...LAM[d], kLl), yg = mx(0.006, RADIO(d) + SEP, kLl), H = Math.max(h - yg, 0.002), q = H / lam, p = -0.6931 / Math.log(0.5 - 0.042 * Math.min(q, 3)), st = TALLO[d] * mx(0.33, 1, kLl); let xt = 2.12 * Math.pow(H * lam ** 3, 0.25) / (1 + (q / 4.6) ** 3);
  if (h < 0.12) xt = Math.max(xt, 5.8 * H);                               // casi en el suelo baja tendida: la cinta no se retuerce
  const xr = cl(2 * H / Math.max(0.05, -m), 0.10, 0.5), fin = Math.max(st + xt, kRep > 0 ? xr : 0), P = [[0, h]], N = 13;
  for (let i = 1; i <= N; i++) { const s = fin * i / N, a = 1 - sm5(Math.pow(cl((s - st) / xt), p)), b = Math.pow(1 - cl(s / xr), 2); P.push([s, yg + H * mx(a, b, kRep)]); }
  return P;
}
// las caídas altas, 17 puntos a igual longitud: de la boca del camión (0,95 m) y de la cola de la lanza de la calle (1 m)
const ALTA = {
  70: [[[0, .95], [.054, .909], [.079, .845], [.09, .777], [.094, .707], [.097, .638], [.098, .569], [.1, .5], [.102, .43], [.106, .361], [.114, .292], [.128, .224], [.151, .159], [.186, .1], [.236, .051], [.296, .018], [.364, .002]],
    [[0, .95], [.098, .923], [.183, .868], [.256, .796], [.318, .715], [.373, .629], [.426, .542], [.48, .456], [.538, .371], [.601, .291], [.672, .217], [.75, .152], [.837, .098], [.929, .056], [1.027, .027], [1.128, .009], [1.229, .001]]],
  25: [[[0, 1], [.032, .944], [.037, .878], [.0385, .811], [.039, .744], [.0395, .677], [.04, .61], [.0405, .543], [.041, .476], [.0415, .409], [.042, .342], [.043, .275], [.046, .208], [.055, .142], [.078, .079], [.12, .028], [.18, .001]],
    [[0, 1], [.093, .971], [.171, .913], [.235, .838], [.287, .756], [.332, .669], [.374, .581], [.417, .492], [.464, .406], [.516, .323], [.575, .246], [.644, .176], [.722, .116], [.807, .069], [.899, .035], [.994, .013], [1.091, .003]]] };
function caidaAlta(d, h, kLl, m = 0) { const [A, B] = ALTA[d], yg = mx(0.006, RADIO(d) + SEP, kLl), k = (h - yg) / A[0][1], st = TALLO[d]; return [[0, h], ...A.map((a, i) => { const x = st + mx(a[0], B[i][0], kLl); return [x, yg + mx(a[1], B[i][1], kLl) * k + m * x * Math.exp(-((x / mx(0.07, 0.22, kLl)) ** 2))]; })]; }

// ------------------------------------------------------------------ EL RECORRIDO: mandos en planta (centrípeta, como la de mangueras.js) + el perfil de cada punta → [[x, y, z], …] listos para Manguera.set
function planta(P) {                                                         // [[x, z], …] → { L, en(σ) → [x, z] } con σ = metros en planta
  const n = P.length, X = [], Z = [], A = [0], ph = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]], Q = [ph(P[0], P[1]), ...P, ph(P[n - 1], P[n - 2])];
  for (let i = 1; i < n; i++) {
    const [p0, p1, p2, p3] = [Q[i - 1], Q[i], Q[i + 1], Q[i + 2]], dt = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))), d0 = dt(p0, p1), d1 = dt(p1, p2), d2 = dt(p2, p3), m = Math.max(4, Math.ceil(d1 * d1 / 0.02));
    const T1 = [0, 1].map(k => ((p1[k] - p0[k]) / d0 - (p2[k] - p0[k]) / (d0 + d1) + (p2[k] - p1[k]) / d1) * d1), T2 = [0, 1].map(k => ((p2[k] - p1[k]) / d1 - (p3[k] - p1[k]) / (d1 + d2) + (p3[k] - p2[k]) / d2) * d1);
    for (let j = i === 1 ? 0 : 1; j <= m; j++) { const u = j / m, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, e = u3 - u2, x = a * p1[0] + b * T1[0] + c * p2[0] + e * T2[0], z = a * p1[1] + b * T1[1] + c * p2[1] + e * T2[1]; if (X.length) A.push(A[A.length - 1] + Math.hypot(x - X[X.length - 1], z - Z[Z.length - 1])); X.push(x); Z.push(z); }
  }
  const L = A[A.length - 1]; let q = 0; const en = s => { if (s < A[q]) q = 0; while (q < A.length - 2 && A[q + 1] < s) q++; const k = (s - A[q]) / Math.max(1e-9, A[q + 1] - A[q]); return [mx(X[q], X[q + 1], k), mx(Z[q], Z[q + 1], k)]; }; return { L, en };
}
// a, b: puntas { Q: [x, y, z], u: [ux, uz] hacia la manguera, perfil } (b puede faltar) · W: mandos del suelo, en planta
function traza(a, W, b, yg = 0, paso = 0.13) {
  const ex = q => [[q.Q[0], q.Q[2]], ...[0.05, 0.12].map((m, i) => [0, 1].map(c => q.Q[c * 2] + q.u[c] * m + (q.lat ? q.lat[c] * [0.3, 1][i] : 0)))], C = planta([...ex(a), ...W, ...(b ? ex(b).reverse() : [])]), pa = a.perfil, pb = b ? b.perfil : [[0, yg]], sa = pa[pa.length - 1][0], sb = pb[pb.length - 1][0], o = [];
  for (const [s, y] of pa) { const [x, z] = C.en(s); o.push([x, y, z]); }
  const n = Math.max(1, Math.round((C.L - sa - sb) / paso)), y0 = pa[pa.length - 1][1], y1 = pb[pb.length - 1][1]; for (let i = 1; i < n; i++) { const k = i / n, [x, z] = C.en(mx(sa, C.L - sb, k)); o.push([x, mx(y0, y1, k), z]); }
  for (let i = pb.length - 1; i >= 0; i--) { const [x, z] = C.en(C.L - pb[i][0]); o.push([x, pb[i][1], z]); }
  let L = 0; for (let i = 1; i < o.length; i++) L += dista(o[i], o[i - 1]); o.L = L; return o;
}
// la S de una punta: mandos W0 (los del reposo) entre el racor y un ancla fija; con anchura a = 1 está en reposo; con 0, estirada en línea recta
const ese = (q, W0, ancla, a) => { const c = [q.Q[0] + q.u[0] * 0.12, q.Q[2] + q.u[1] * 0.12], T = [c, ...W0, ancla], F = [0]; for (let i = 1; i < T.length; i++) F.push(F[i - 1] + Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1])); return W0.map((w, i) => { const k = F[i + 1] / F[F.length - 1]; return [0, 1].map(j => mx(mx(c[j], ancla[j], k), w[j], a)); }); };
function anchura(largo, L0) { let lo = 0, hi = 1.5, fl = largo(lo) - L0; if (fl >= 0) return 0; for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2; if (largo(m) < L0) lo = m; else hi = m; } return (lo + hi) / 2; }

// ------------------------------------------------------------------ DE LEJOS, MENOS TRIÁNGULOS: junta los vértices de cada cubito de lado c (menos de 1 píxel a esa distancia); las normales se guardan por cara para que no se redondee
function ligera(THREE, g, c) {
  const P = g.attributes.position, N = g.attributes.normal, ix = g.index ? g.index.array : null, n = P.count, celda = new Map(), vert = new Map(), de = new Int32Array(n), orig = [], cel = [], S = [], M = [];
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), e = N.getZ(i), A = Math.abs(a), B = Math.abs(b), E = Math.abs(e), eje = A > B && A > E ? (a > 0 ? 0 : 1) : B > E ? (b > 0 ? 2 : 3) : e > 0 ? 4 : 5, k = ((Math.round(x / c) + 512) * 1024 + Math.round(y / c) + 512) * 1024 + Math.round(z / c) + 512;
    let q = celda.get(k); if (q === undefined) { q = S.length; celda.set(k, q); S.push([0, 0, 0, 0]); } const s = S[q]; s[0] += x; s[1] += y; s[2] += z; s[3]++; const kv = k * 6 + eje; let v = vert.get(kv); if (v === undefined) { v = orig.length; vert.set(kv, v); orig.push(i); cel.push(q); M.push([0, 0, 0]); } const m = M[v]; m[0] += a; m[1] += b; m[2] += e; de[i] = v;
  }
  const o = new THREE.BufferGeometry(), nT = ix ? ix.length : n, I = []; for (const k in g.attributes) { const at = g.attributes[k], w = at.itemSize, F = new Float32Array(orig.length * w); orig.forEach((i, j) => { for (let q = 0; q < w; q++) F[j * w + q] = at.normalized ? at.getComponent(i, q) : at.array[i * w + q]; if (k === 'position') { const s = S[cel[j]]; for (let q = 0; q < 3; q++) F[j * 3 + q] = s[q] / s[3]; } if (k === 'normal') { const m = M[j], l = Math.hypot(...m) || 1; for (let q = 0; q < 3; q++) F[j * 3 + q] = m[q] / l; } }); o.setAttribute(k, new THREE.BufferAttribute(F, w)); }
  for (let i = 0; i < nT; i += 3) { const [a, b, e] = [0, 1, 2].map(k => de[ix ? ix[i + k] : i + k]); if (cel[a] !== cel[b] && cel[b] !== cel[e] && cel[a] !== cel[e]) I.push(a, b, e); } o.setIndex(I); return o;
}

export async function makeLinea(THREE, R, ctx) {
  const { scene, S, T, G: GE, M: MO = {}, SIT } = ctx, TB = S.TB, { HUECOS, TENDIDO, CAMION, VERTICAL, BALCON, ACERA, SITIOS } = SIT, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const G = new THREE.Group(); G.name = 'linea'; scene.add(G);

  // ================================================================ METAL. Un juego de materiales para todo y otro solo para el racor que se pone rojo
  const MT = materialesPiezas(), MR = materialesPiezas({ comparte: MT }), ROJA = { banda: 0xb3190f }, AMAR = { banda: 0x1c4f9c }, pinta = o => { G.add(o); return o; };
  const piezas = { 1: pinta(makeReduccion(MT)), 2: pinta(makeAdaptador(MT)), 3: pinta(makeBifurcacion(MT)) }, lanzas = { balcon: pinta(makeLanza(MT)), calle: pinta(makeLanza(MT)) };
  const rac = { K: racor(MT, 70, 'bcn', ROJA), A1: racor(MT, 70, 'bcn', ROJA), B1: racor(MT, 45, 'bcn', ROJA), A2: racor(MT, 45, 'bcn', ROJA), B2: racor(MT, 45, 'storz', AMAR), A3: racor(MT, 45, 'storz', AMAR), I: racor(MR, 25, 'storz', AMAR), D: racor(MT, 25, 'storz', AMAR), LB: racor(MT, 25, 'storz', AMAR), LC: racor(MT, 25, 'storz', AMAR) };
  for (const k in rac) { pinta(rac[k]); rac[k].name = 'racor_' + k; }

  // la vuelta de cada cosa sobre su eje para que garras y ranuras casen (ENG.base = lo que hay entre dos racores enganchados). FI: la del racor que viene del camión, con una garra hacia abajo y la marca «70-45» a la vista
  const FINAL = { 1: TB.b1, 2: TB.b2, 3: TB.b3 }, FI = { 1: -30 * D2R, 2: 30 * D2R }, BB = ENG.bcn.base, BS = ENG.storz.base, F3 = Math.PI - BS;
  function enObj(n, t) {                                                     // posturas de G.obj, con la vuelta ya puesta. «c»: lo que gira solo la cabeza del racor (la manguera no se retuerce)
    const o = GE.obj(n, t); if (n === 3) return { A: { ...pose(o.A.p, o.A.d, F3), c: -o.A.giro }, P: pose(o.P.p, o.P.d, 0), I: { ...pose(o.I.p, o.I.d, F3), c: -o.I.giro }, D: { ...pose(o.D.p, o.D.d, F3), c: -o.D.giro } };
    if (t > FINAL[n]) { const l = MED[n === 1 ? 'reduccion' : 'adaptador'].largo / 2, e = [0, 1, 2].map(i => o.B.p[i] - o.P.p[i]), a = Math.hypot(...e); o.B.p = o.P.p.map((x, i) => x + e[i] / a * (l + (a - l) * 0.25)); }   // el tirón de comprobación: enganchado cede 1,5 mm, no 6
    return { A: { ...pose(o.A.p, o.A.d, FI[n]), c: 0 }, P: pose(o.P.p, o.P.d, FI[n] + o.P.giro), B: { ...pose(o.B.p, o.B.d, Math.PI - FI[n] - (n === 1 ? BB : BS)), c: -o.B.giro } };
  }
  // suelto en el suelo, caído como cae (userData.reposo), con la vuelta equivalente más cercana a la que tendrá en la mano (el Barcelona se repite cada 120° y el Storz cada 180°)
  const suelto = (o, q, sim) => { const r = o.userData.reposo; let rz = r.rz - (q.c || 0); if (sim) rz += Math.round((q.rz - rz) / sim) * sim; return { p: [q.p[0], r.y, q.p[2]], g: q.g, rx: r.rx, rz, c: q.c }; };
  const REP = {}, SIM = { bcn: TAU / 3, storz: Math.PI }; for (const n of [1, 2, 3]) { const q = enObj(n, -9); REP['P' + n] = suelto(piezas[n], q.P, 0); if (n < 3) for (const l of 'AB') REP[l + n] = suelto(rac[l + n], q[l], SIM[rac[l + n].userData.tipo]); else { REP.A3 = suelto(rac.A3, q.A, SIM.storz); REP.I = suelto(rac.I, q.I, SIM.storz); REP.D = suelto(rac.D, q.D, SIM.storz); } }
  const obj0 = { 1: enObj(1, -9), 2: enObj(2, -9), 3: enObj(3, -9) };
  // la postura de todo en t. kr = cuánto está suelto en el suelo: en cuanto la mano lo mueve 5 cm, manda G.obj
  function pose3(n, t) {
    const q = enObj(n, t), o = {};
    for (const l in q) { const nom = l === 'P' ? 'P' + n : n === 3 && l !== 'A' ? l : l + n, fin = l === 'P' || l === 'A' ? [0, TB.a1, TB.a2, TB.a3][n] : l === 'D' ? TB.b3d : FINAL[n], kr = t < fin - 0.09 ? 1 - sm(0.004, l === 'P' ? 0.07 : 0.05, dista(q[l].p, obj0[n][l].p)) : 0; o[l] = kr > 0 ? { ...mez(q[l], REP[nom], kr), c: q[l].c, kr } : { ...q[l], kr: 0 }; }
    // la pieza, antes de dejarla en el suelo, va en la mano de su bombero
    if (t < GE.posada[n]) { const h = MO.acopla && MO.acopla.pieza && MO.acopla.pieza(n, t); if (h) { const w = pose(h.p, h.d, (h.giro || 0) + REP['P' + n].rz), k = sm(GE.posada[n] - 0.16, GE.posada[n], t); o.P = { ...mez(w, REP['P' + n], k), kr: k * k * k }; } }
    return o;
  }

  // cuánto detalle lleva cada cosa según lo que mide un metro en pantalla. En la pregunta, todo: las lupas las miran de cerca con otra cámara
  const fino = (() => { const K = new Map(), O = [...Object.values(rac), ...Object.values(piezas), ...Object.values(lanzas)].map(o => { const m = []; o.traverse(x => { if (!x.isMesh) return; if (!K.has(x.geometry)) K.set(x.geometry, [x.geometry, ligera(THREE, x.geometry, 0.0024), ligera(THREE, x.geometry, 0.0065)]); m.push([x, K.get(x.geometry)]); }); return [o, m, 0, ![rac.K, rac.LB, rac.LC, lanzas.balcon, lanzas.calle].includes(o)]; });
    return (t, cam) => { const F = cam ? 960 / Math.tan(cam.fov * D2R / 2) : 1e9, lupa = t > T.cual - 0.3 && t < T.elite + 0.5; for (const q of O) { const pm = cam ? F / Math.max(0.1, q[0].position.distanceTo(cam.position)) : 1e9, n = pm > 400 || (lupa && q[3]) ? 0 : pm > 150 ? 1 : 2; if (n !== q[2]) { q[2] = n; for (const [x, g] of q[1]) x.geometry = g[n]; } } }; })();

  // ================================================================ SOMBRAS DE CONTACTO: cada cosa suelta en su sitio y cada unión ya posada
  const SO = []; { const mete = (os, k) => { const c = os[0].position, a = new THREE.Group(), g = new THREE.Group(); a.position.set(c.x, 0, c.z); g.position.set(-c.x, 0, -c.z); G.add(a); a.add(g); for (const o of os) g.add(o); const s = sombraContacto(g); for (const o of os) G.add(o); a.remove(g); s.name = 'contacto'; a.add(s); SO.push([s, k]); };        // sombraContacto trabaja cerca del origen: se le da el sitio en un grupo aparte
    for (const n of [1, 2, 3]) { const Q = { A: rac['A' + n], P: piezas[n], B: rac['B' + n], I: rac.I, D: rac.D }, q0 = pose3(n, -9); for (const l in q0) { const nom = l === 'P' ? 'P' + n : n === 3 && l !== 'A' ? l : l + n; pon(Q[l], REP[nom]); if (Q[l].userData.gira) Q[l].userData.gira.rotation.z = q0[l].c || 0; if (l === 'P' && n === 3) { Q[l].userData.llave(0, 1); Q[l].userData.llave(1, 1); } mete([Q[l]], P => P[n][l].kr ** 2); }
      const q1 = enObj(n, FINAL[n] + 6), y1 = q1.P.p[1], baja = P => 1 - sm(0.0, 0.05, Math.abs(P[n].P.p[1] - y1)); for (const l in q1) { pon(Q[l], q1[l]); if (Q[l].userData.gira) Q[l].userData.gira.rotation.z = 0; }
      if (n < 3) mete([Q.A, Q.P, Q.B], (P, t) => (t > FINAL[n] ? baja(P) : 0)); else { mete([Q.A, Q.P], (P, t) => (t > TB.a3 ? baja(P) : 0)); mete([Q.I], (P, t) => sm(TB.b3 - 0.12, TB.b3, t)); mete([Q.D], (P, t) => sm(TB.b3d - 0.12, TB.b3d, t)); } } }

  // ================================================================ MANGUERAS
  // las semillas están buscadas: medias vueltas de canto en número par (con una sola, la cinta llega retorcida al racor) y lejos de las puntas
  const hT = SIT.hT, mk = (d, j, o) => { const m = new Manguera(THREE, R, { d, ...j, ...o }); G.add(m.G); return m; };
  const mang = { m70: mk(70, JUEGO.camion, { NS: 230, semilla: 4, nombre: 'm70', dobleces: 0 }), m45: mk(45, JUEGO.camion, { NS: 300, semilla: 5.39, nombre: 'm45' }), m45b: mk(45, JUEGO.otro, { NS: 300, semilla: 14.93, nombre: 'm45b' }),
    izq: mk(25, JUEGO.otro, { NS: 460, semilla: 10.2, nombre: 'izq', hS: hT, muro: BALCON.z1 - 0.05, dobleces: 0 }), der: mk(25, JUEGO.otro, { NS: 330, semilla: 18.43, nombre: 'der' }), izqB: mk(25, JUEGO.otro, { NS: 170, semilla: 8, nombre: 'izqB', hS: () => BALCON.y, dobleces: 0 }) };
  if (mang.izq.sM) mang.izq.sM.s.visible = false;                            // detrás de la vertical no hay pared pegada (los balcones salen 1,15 m): la sombra la pone el sol
  // la punta de manguera que sale de un racor (q = su postura)
  const punta = (o, q, kLl, alta) => { const f = o.userData.fin + 0.001, z = eje(q), h = Math.hypot(z[0], z[2]) || 1, Q = q.p.map((x, i) => x + z[i] * f), d = o.userData.d; return { Q, u: [-z[0] / h, -z[2] / h], perfil: alta ? caidaAlta(d, Q[1], kLl, -z[1] / h) : caida(d, Q[1], kLl, -z[1] / h, q.kr || 0) }; };
  // la S de cada punta: mandos en reposo y ancla (el primer punto que ya no se mueve). Más anchas que TENDIDO lo justo para dar la holgura que hace falta al levantar el racor
  const W = {
    m70: { fijo: [[-2.14, 22.2]], an: [-1.78, 22.5], b: [[-1.47, 22.84], [-1.03, 22.82], [-0.75, 22.32], [-0.52, 21.84]] },
    m45: { a: [[0.98, 20.79], [1.68, 20.66], [1.98, 20.08]], an: [1.76, 19.2], b: [[1.98, 18.5], [1.72, 17.96], [1.16, 17.86], [0.66, 17.66]] },
    m45b: { a: [[-0.66, 16.74], [-1.14, 16.52], [-1.68, 16.5], [-1.95, 16.0]], an: [-1.62, 15.1], b: [[-1.62, 14.54], [-1.2, 14.12], [-0.58, 14.26], [-0.1, 14.12], [0, 13.76]] },
    izq: { a: [[-0.32, 12.2], [-0.7, 11.78], [-0.92, 11.26], [-0.72, 10.74]], an: [-0.66, 10.2], fijo: [[-0.86, 9.2], [-0.98, 8.2], [-1.16, 6.9], [-1.24, 5.6], [-1.32, 4.4], [-1.36, 3.4], [-1.52, 2.3]] },
    der: { a: [[0.32, 12.2], [0.52, 11.6], [1.02, 11.1]], an: [1.8, 10.94], fijo: [[2.5, 11.02], [3.3, 10.92], [4.1, 10.84]] },
  };
  const lis = v => (v && v.isVector3 ? v.toArray() : v), boca = () => {              // { p, d, ref } del camión: el racor de la manguera, enganchado ahí
    const b = MO.camion && MO.camion.boca, p = Array.isArray(b) ? b : (b && lis(b.p)) || CAMION.boca, d = (b && lis(b.d)) || [1, 0, 0], q = pose(p, d.map(x => -x), FI[1]); if (!b || !b.ref) return q;
    const e = lis(b.ref), c = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], v = e.map((x, i) => x * Math.cos(BB) + c[i] * Math.sin(BB)), Z = eje(q), X = [Math.cos(q.g), 0, -Math.sin(q.g)], Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]], po = a => a[0] * v[0] + a[1] * v[1] + a[2] * v[2];
    return { ...q, rz: Math.atan2(po(Y), po(X)) };
  };
  // ---- la vertical: de la acera al suelo del balcón, por fuera y por encima de la barandilla (k: llena) → del pie hacia arriba
  const rBar = 0.024, r25 = RADIO(25), BX = VERTICAL.x;
  function vertical(k, desde) {
    const e = rBar + mx(0.0085, r25 + 0.001, k), z = Math.max(BALCON.z1 + r25 + 0.012, BALCON.zBar + e), rc = mx(0.17, 0.42, k), y0 = ACERA.y + mx(0.006, r25 + SEP, k), zi = BALCON.zBar - e, yf = BALCON.y + mx(0.006, r25 + SEP, k), ri = mx(0.13, 0.30, k), yB = BALCON.yBar, dx = desde[0] - BX, dz = desde[1] - z, l = Math.hypot(dx, dz), en = m => [BX + dx / l * m, z + dz / l * m], p = [];
    for (const m of [rc + 0.25, rc]) { const [X, Z] = en(m); p.push([X, y0, Z]); } for (const a of [0.75, 0.5, 0.25]) { const [X, Z] = en(rc * (1 - Math.cos(a * Math.PI / 2))); p.push([X, y0 + rc * (1 - Math.sin(a * Math.PI / 2)), Z]); }
    p.push([BX, y0 + rc, z], [BX, y0 + rc + 0.35, z]); for (const q of [0.22, 0.4, 0.6, 0.8]) p.push([BX, mx(y0 + rc, yB, q), z]); p.push([BX, yB - 0.5, z], [BX, yB - 0.05, BALCON.zBar + e]);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; p.push([BX, yB + e * Math.sin(a), BALCON.zBar + e * Math.cos(a)]); }
    p.push([BX, yB - 0.05, zi], [BX, mx(yf + ri, yB, 0.5), zi], [BX, yf + ri, zi]); for (const a of [0.25, 0.5, 0.75]) p.push([BX - ri * (1 - Math.cos(a * Math.PI / 2)), yf + ri * (1 - Math.sin(a * Math.PI / 2)), zi]); p.push([BX - ri, yf, zi], [BX - ri - 0.16, yf, zi - 0.004]); return p;
  }
  // ---- del suelo del balcón a la lanza: por el pie de la barandilla, sube a las manos del segundo bombero y, por encima de la barra, a la cola de la lanza
  const M2 = [SITIOS.balcon[1][0] + 0.38, BALCON.y + 1.0, SITIOS.balcon[1][1] + 0.24];
  function balcon(t, k, ini, q) {
    const y = BALCON.y, at = MO.dotacion && MO.dotacion.manos && MO.dotacion.manos(t).atras, m1 = at ? at.R.toArray() : M2, m2 = at ? at.L.toArray() : [M2[0] + 0.3, M2[1] + 0.04, M2[2]], yf = ini[1], j = (a, b) => a.map((x, i) => mx(x, b[i], k));
    return [ini, [ini[0] - 0.12, yf, ini[2] - 0.004], [mx(-2.35, -2.52, k), yf, mx(1.035, 1.045, k)], j([-2.86, yf, 1.01], [-2.75, yf, 1.01]), j([-3.1, y + 0.05, 0.98], [-3.0, y + 0.08, 0.98]), j([-3.2, y + 0.34, 0.93], [-3.2, y + 0.3, 0.93]), j([-3.2, y + 0.7, 0.86], [-3.27, y + 0.66, 0.87]), [m1[0] - 0.13, m1[1] - 0.05, m1[2] + 0.01], m1, m2, j([m2[0] + 0.15, m2[1] + 0.035, m2[2] + 0.08], [m2[0] + 0.10, m2[1] + 0.035, m2[2] + 0.075]), ...q];
  }
  // ---- la de la calle: rodea al lancero por detrás y sube por su costado derecho hasta la cola de la lanza
  const RC = (() => { const { p, d } = S.lanza('calle', -9), l = Math.hypot(d[0], d[2]), f = [d[0] / l, d[2] / l], r = [-f[1], f[0]], b = [p[0] - d[0] * 0.27 - f[0] * 0.27 - r[0] * 0.23, p[2] - d[2] * 0.27 - f[1] * 0.27 - r[1] * 0.23]; return Object.assign((a, c) => [b[0] + f[0] * a + r[0] * c, b[1] + f[1] * a + r[1] * c], { r }); })();   // (delante, a su derecha) → [x, z]
  W.der.fijo.push(RC(-1.22, -0.72), RC(-1.36, -0.18), RC(-1.16, 0.26), RC(-0.72, 0.39), RC(-0.3, 0.34));

  // largos en reposo (con el racor suelto en el suelo): son los que se conservan
  const qRac = (P, k) => (k === 'I' || k === 'D' ? P[3][k] : P[+k[1]][k[0]]), P0 = { 1: pose3(1, -9), 2: pose3(2, -9), 3: pose3(3, -9) }, LL = {};
  const s70 = (a, b, k) => traza(a, [...W.m70.fijo, W.m70.an, ...ese(b, [...W.m70.b].reverse(), W.m70.an, k).reverse()], b);
  const dosS = (n, a, b, w, ka, kb) => traza(a, [...ese(a, w.a, w.an, ka), w.an, ...ese(b, [...w.b].reverse(), w.an, kb).reverse()], b);
  { const a = punta(rac.K, boca(), 0, 1), b = punta(rac.A1, P0[1].A, 0); LL.m70 = s70(a, b, 1).L; }
  for (const [n, x, y] of [['m45', 'B1', 'A2'], ['m45b', 'B2', 'A3']]) LL[n] = dosS(n, punta(rac[x], qRac(P0, x), 0), punta(rac[y], qRac(P0, y), 0), W[n], 1, 1).L;
  for (const [n, x] of [['izq', 'I'], ['der', 'D']]) { const a = punta(rac[x], qRac(P0, x), 0); LL[n] = traza(a, [...W[n].a, W[n].an], null).L; }

  // ================================================================ EL AGUA EN LA LÍNEA: x(t) = metros recorridos desde el camión; cada manguera ve el frente en F = x − donde empieza
  const largo0 = {}; let X = null;                                           // largo real de cada una (se mide una vez, seca) y dónde empieza
  const avance = t => { const f = S.frente(t), L = [largo0.m70, largo0.m45, largo0.m45b, largo0.izq + largo0.izqB]; let x = 0; for (let i = 0; i < 4; i++) x += cl(f - i) * L[i]; return x + 10 * (1 - Math.exp(-Math.max(0, t - TB.lanza) / 0.16)); };
  const seca = -3.5, plena = 8.5, NADA = { P: 0, ini: 0, fin: 0, F: -9 }, K_ = {};                                           // antes y después de estos metros la ola ya no se nota
  function agua(n, t) {                                                      // → { F, P, ini, fin }: el frente, el relleno para Manguera.set y cuánto están llenas sus dos puntas
    const L = largo0[n], q = n === 'der' ? (x => (x < X.izq ? x - X.izq : (x - X.izq) * L / (largo0.izq + largo0.izqB)))(avance(t)) : avance(t) - X[n]; const F = n === 'der' && t > TB.lanza ? L + (avance(t) - X.izq - largo0.izq - largo0.izqB) : q;
    return { F, P: F <= seca ? 0 : F >= L + plena ? 1 : ola(F, { ancho: 1.1 }), ini: sm(-0.1, 0.7, F), fin: sm(L - 0.3, L + 0.8, F) };
  }
  const FZ = { m70: 1.25, m45: 1.05, m45b: 1.05, izq: 1.35, der: 1.15, izqB: 0.6 }; let lejosK = 0;                                             // la sacudida de cada una
  // en los planos de dron, lo que ya tiene agua se engorda un poco (a 30 m la de 45 mide 3 píxeles): nada junto a los racores, en la barandilla ni en las manos de los lanceros
  const GORDA = 0.30, COLA = { m70: 0.25, m45: 0.25, m45b: 0.25, izq: 1.4, der: 1.9 };
  function engorda(m, n) {
    const { pos, C, f_, s_, NS, NR, L } = m, R1 = NR + 1; if (lejosK <= 0 || !COLA[n]) return;
    for (let i = 0; i < NS; i++) { const k = GORDA * lejosK * f_[i] * sm(0.05, 0.3, s_[i]) * sm(COLA[n] * 0.4, COLA[n], L - s_[i]); if (k < 0.004) continue; const c = C[i]; let y0 = 1e9; for (let j = 0; j < R1; j++) y0 = Math.min(y0, pos[(i * R1 + j) * 3 + 1]); for (let j = 0; j < R1; j++) { const o = (i * R1 + j) * 3; pos[o] += (pos[o] - c.x) * k; pos[o + 1] += (pos[o + 1] - y0) * k; pos[o + 2] += (pos[o + 2] - c.z) * k; } }
  }
  const UM = {}, toca = (n, k) => { if (UM[n] === k) return false; UM[n] = k; return true; }, cla = a => a.map(p => p.map(x => x.toFixed(4)).join()).join(';');   // si nada ha cambiado, la malla del fotograma anterior vale (mismo resultado, sin recalcular)
  function tiende(n, pts, a, t, lado, extra = {}) {
    const w = S.mojado(t), m = mang[n], din = typeof a.P === 'function', lejos = n === 'izq' ? sm(TB.h2 - 0.1, TB.h3 - 0.05, t) : sm(TB.abre - 0.35, TB.abre + 0.05, t), gor = COLA[n] && a.F > -1 ? lejosK : 0; if (!toca(n, cla(pts) + (din ? a.F.toFixed(4) : a.P) + w.toFixed(3) + lado + lejos.toFixed(3) + gor.toFixed(3))) return m;
    m.set(pts, { P: a.P, lejos, lado, fuerza: FZ[n], moj: w <= 0 ? 0 : (s, L) => w * (0.28 + 0.72 * Math.max(1 - sm(0.35, 1.3, s), 1 - sm(0.35, 1.3, L - s))), ...extra }); engorda(m, n); return m;
  }
  const suelo = p => [p[0], p[1] + ACERA.y * sm(ACERA.z1 + 0.05, ACERA.z1 - 0.65, p[2]), p[2]],            // a la acera, en rampa por debajo del canto: el bordillo lo monta mangueras.js (hS: hT)
    nA = n => { const { n: u } = GE.M[n]; return u; };
  function mangueras(P, t) {
    const q = k => qRac(P, k);
    { const w = X ? agua('m70', t) : NADA, a = punta(rac.K, boca(), w.ini, 1), b = punta(rac.A1, q('A1'), w.fin), k = K_.m70 = anchura(x => s70(punta(rac.K, boca(), 0, 1), punta(rac.A1, q('A1'), 0), x).L, LL.m70), up = cl((q('A1').p[1] - 0.1) / 0.1); tiende('m70', s70(a, b, k * mx(1, 0.72, w.fin)), w, t, [mx(0, nA(1)[0], up), 0, mx(1, nA(1)[2], up)]); }
    for (const [n, x, y, i, j] of [['m45', 'B1', 'A2', 1, 2], ['m45b', 'B2', 'A3', 2, 3]]) {
      const w = X ? agua(n, t) : NADA, a = punta(rac[x], q(x), 0), b = punta(rac[y], q(y), 0), b0 = punta(rac[y], qRac(P0, y), 0), ka = K_[x] = anchura(k => dosS(n, a, b0, W[n], k, 1).L, LL[n]), kb = K_[y] = anchura(k => dosS(n, a, b, W[n], ka, k).L, LL[n]);
      const ups = cl((q(y).p[1] - 0.1) / 0.1), u1 = nA(i), u2 = j === 3 ? [1, 0, 0] : nA(j), a1 = w.ini > 0 ? punta(rac[x], q(x), w.ini) : a, b1 = w.fin > 0 ? punta(rac[y], q(y), w.fin) : b;
      tiende(n, dosS(n, a1, b1, W[n], ka * mx(1, 0.75, w.ini), kb * mx(1, 0.75, w.fin)), w, t, u1.map((v, c) => mx(v, u2[c], ups)));
    }
    { const w = X ? agua('izq', t) : NADA, a0 = punta(rac.I, q('I'), 0), k = K_.I = anchura(x => traza(a0, [...ese(a0, W.izq.a, W.izq.an, x), W.izq.an], null).L, LL.izq), a = w.ini > 0 ? punta(rac.I, q('I'), w.ini) : a0, kv = sm(largo0.izq - 11, largo0.izq + 1, w.F), ve = vertical(X ? kv : 0, W.izq.fijo[W.izq.fijo.length - 1]);
      const sue = traza(a, [...ese(a0, W.izq.a, W.izq.an, k * mx(1, 0.8, w.ini)), W.izq.an, ...W.izq.fijo, [ve[0][0], ve[0][2]]], null).map(suelo); sue.pop(); tiende('izq', [...sue, ...ve], w, t, [1, 0, 0]);
      const wB = X ? agua('izqB', t) : w, kB = wB.fin, qL = punta(rac.LB, P.LB, 0), pL = -eje(P.LB)[1] / Math.hypot(eje(P.LB)[0], eje(P.LB)[2]), ini = ve[ve.length - 1]; tiende('izqB', balcon(t, X ? wB.ini : 0, ini, [0.26, 0.19, 0.12, 0.05, 0].map(m => [qL.Q[0] + qL.u[0] * m, qL.Q[1] + pL * m * (1 - 1.6 * m) - 0.5 * m * m * (1 - 0.8 * kB), qL.Q[2] + qL.u[1] * m * (1 - 0.7 * m)])), wB, t, [0, 0, 1]); }
    { const w = X ? agua('der', t) : NADA, a0 = punta(rac.D, q('D'), 0), k = K_.D = anchura(x => traza(a0, [...ese(a0, W.der.a, W.der.an, x), W.der.an], null).L, LL.der), a = w.ini > 0 ? punta(rac.D, q('D'), w.ini) : a0, b = { ...punta(rac.LC, P.LC, w.fin, 1), lat: RC.r.map(x => x * 0.028) };
      tiende('der', traza(a, [...ese(a0, W.der.a, W.der.an, k * mx(1, 0.8, w.ini)), W.der.an, ...W.der.fijo], b), w, t, [b.u[1], 0, -b.u[0]]); }
  }

  // ================================================================ LAS LANZAS: punta y dirección de S.lanza, sin ladear (Z = d); su racor, enganchado a la cola; la palanca se abre justo antes de que llegue el agua
  const { zCola, zPunta } = MED.lanza;
  function lanzasEn(t, P) {
    for (const [n, k] of [['balcon', 'LB'], ['calle', 'LC']]) { const { p, d } = S.lanza(n, t), q = pose(p.map((x, i) => x - d[i] * zPunta), d, 0), c = p.map((x, i) => x - d[i] * (zPunta - zCola)); pon(lanzas[n], q); P[k] = pose(c, d, F3); lanzas[n].userData.palanca(e3(pr(t, TB.lanza - 0.3, 0.24)) * (1 - e3(pr(t, TB.corta - 0.04, 0.34)))); }
  }

  // ================================================================ LOS AROS DE TIZA de los huecos: pintados en el asfalto (les da el sol y la sombra de la gente), con sus trazos girando
  const aros = {}; {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (const n of [1, 2, 3]) {
      const U = { uTam: { value: 1 }, uR: { value: 0.42 }, uW: { value: 0.03 }, uFase: { value: 0 }, uLleno: { value: 0.6 }, uC: { value: 0 }, uA: { value: 1 }, uRel: { value: 1 }, uCol: { value: new THREE.Color(COLOR[n]) }, uCen: { value: new THREE.Vector2(HUECOS[n].p[0], HUECOS[n].p[2]) } };
      const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
      m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; uniform float uTam;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position.xz*uTam;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying vec2 vQ; uniform float uR,uW,uFase,uLleno,uC,uA,uRel; uniform vec3 uCol; uniform vec2 uCen;
          float aH(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
          float aN(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(aH(i),aH(i+vec2(1,0)),f.x),mix(aH(i+vec2(0,1)),aH(i+vec2(1,1)),f.x),f.y); }`)
          .replace('#include <color_fragment>', `
          { float r=length(vQ), px=max(fwidth(r),1e-5); vec2 w=vQ+uCen; float cer=1.-smoothstep(.0016,.006,px);           // cer: de cerca se ve el grano del asfalto comerse la tiza
            float gr=aN(w*230.)*.6+aN(w*510.)*.4, man=aN(w*17.)*.6+aN(w*41.)*.4, bo=(aN(w*60.)-.5)*.010*cer;
            float a=atan(vQ.y,vQ.x)/6.28318*11.+uFase, u=abs(fract(a)-.5), pa=px/max(r,.05)*11./6.28318; float tr=clamp((uLleno*.5-u+bo*3.)/max(pa,.004)+.5,0.,1.); tr=max(tr,step(.995,uLleno));
            float d=abs(r-uR+bo*.6), an=clamp((uW-d)/px+.5,0.,1.)*tr;
            float tiza=mix(.90,smoothstep(.22,.52,gr+.30*(man-.35)),cer*.85)*mix(.86,1.,man); float aA=an*tiza*uA*mix(.94,1.,uC);
            float den=clamp((uR-r)/px+.5,0.,1.), aF=uRel*den*(.13+.17*smoothstep(.15,1.,r/uR))*mix(1.,.55+.75*gr,cer)*uA;
            vec3 cA=mix(vec3(.93,.92,.88),uCol,uC), cF=vec3(.80,.035,.02); float al=1.-(1.-aA)*(1.-aF); if(al<.004) discard;
            diffuseColor=vec4((cA*aA+cF*aF*(1.-aA))/al,al); }`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*mix(.10,.42,uC);'); };
      m.customProgramCacheKey = () => 'aro_tiza_1'; const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 2.9; o.position.set(HUECOS[n].p[0], 0.003, HUECOS[n].p[2]); o.name = 'aro' + n; G.add(o); aros[n] = { o, U };
    }
  }
  function arosEn(t, cam) {
    for (const n of [1, 2, 3]) {
      const { o, U } = aros[n], b = FINAL[n], v = pr(t, b, 0.35), si = t < b + 0.35; o.visible = si; if (!si) continue;
      const p = HUECOS[n].p, pm = cam ? 960 / Math.tan(cam.fov * D2R / 2) / Math.max(0.5, Math.hypot(cam.position.x - p[0], cam.position.y, cam.position.z - p[2])) : 100;                          // píxeles por metro en ese hueco
      const r0 = Math.max(0.42, 39 / pm), lat = Math.sin((t * 1.25 + n * 0.33) * TAU), R0 = r0 * (1 + 0.035 * lat) * (1 + 0.9 * eO(v)), w = Math.max(0.0165, 2.6 / pm) * (1 + 0.35 * v), ce = sm(150, 420, pm);
      U.uR.value = R0; U.uW.value = w; U.uFase.value = t * 0.42 + n * 0.3; U.uLleno.value = mx(0.60 + 0.03 * lat, 1, sm(b - 0.05, b + 0.03, t)); U.uC.value = sm(b - 0.03, b + 0.04, t); U.uA.value = (0.93 + 0.07 * lat) * Math.pow(1 - v, 1.3); U.uRel.value = (0.86 + 0.14 * lat) * mx(1, 0.5, ce) * (1 - sm(b - 0.04, b + 0.08, t));
      const tam = (R0 + w) * 1.06; U.uTam.value = tam; o.scale.set(tam, 1, tam);
    }
  }

  // ================================================================ EL RACOR QUE NO SE SUELTA: mientras tiran, dos chorritos finos por la junta que enseguida se rompen en gotas (la gota que ahora tiene «e» segundos salió con la fuerza que había entonces)
  const hilos = (() => {
    const N = 12, VH = 0.13, NG = 520, VG = 0.46, CH = [[-0.90, 0.50, 2.6], [0.42, 0.90, 2.9]], nt = CH.length * 2 * N * 2, nv = nt + NG * 4, F = k => new Float32Array(nv * k), g = new THREE.BufferGeometry(), A = { position: [F(3), 3], aT: [F(3), 3], aQ: [F(4), 4] }, ix = [], az = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + 3.3) * 43758.5453; return x - Math.floor(x); };
    for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(...A[k]).setUsage(THREE.DynamicDrawUsage)); for (let h = 0; h < CH.length * 2; h++) for (let i = 0; i + 1 < N; i++) { const a = (h * N + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } for (let i = 0; i < NG; i++) { const a = nt + i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    // aQ: lado (−1, 1) · medio ancho en metros · opacidad · a lo largo (0–1; en las gotas, 2 + 0–1). Lo que es más fino que un píxel se pinta más transparente
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `attribute vec3 aT; attribute vec4 aQ; varying vec4 vQ; varying float vA; void main(){ vec4 c=modelViewMatrix*vec4(position,1.); vec3 t=normalize((modelViewMatrix*vec4(aT,0.)).xyz); float pm=projectionMatrix[1][1]*960./max(.1,-c.z), a0=aQ.y*pm, a=max(a0,.75); vec2 d=normalize(t.xy*(-c.z)+c.xy*t.z+vec2(1e-5,0.)); vec4 p=projectionMatrix*c; p.xy+=vec2(-d.y*projectionMatrix[0][0]/projectionMatrix[1][1],d.x)*aQ.x*(a+.6)/960.*p.w; vQ=vec4(aQ.x*(a+.6),aQ.y,aQ.z*min(1.,a0/a),aQ.w); vA=a; gl_Position=p; }`,
      fragmentShader: `varying vec4 vQ; varying float vA; float h(float x){ return fract(sin(x*91.7+4.1)*43758.5453); } float n(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
        void main(){ float x=abs(vQ.x), px=max(fwidth(vQ.x),.4), go=step(1.5,vQ.w), u=vQ.w-2.*go, an=mix(1.,1.-pow(abs(u*2.-1.),2.5),go); float a=clamp((vA*an-x)/px+.5,0.,1.)*vQ.z; if(a<.01) discard; float z=1.-pow(min(1.,x/max(vA,.01)),2.);
          gl_FragColor=vec4(mix(vec3(.66,.74,.80),vec3(.97,.99,1.),z*.75+.25*go),a);
          #include <colorspace_fragment>
        }` }), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 21; o.visible = false; o.name = 'hilos_junta'; G.add(o);
    return t => {
      let hay = false; for (let e = 0; e <= VG; e += 0.03) if (S.tiron(t - e) > 0.04) hay = true; o.visible = hay; if (!hay) return;
      const { p: C, d: z } = GE.obj(3, t).I, l = Math.hypot(z[0], z[2]), D = [z[2] / l, 0, -z[0] / l], r0 = 0.031, P = A.position[0], Q = A.aT[0], K = A.aQ[0], fz = e => Math.pow(sm(0.03, 0.55, S.tiron(t - e)), 0.7);                // D: hacia la derecha de la unión
      const pun = (dx, dy, v, gz, e) => [C[0] + D[0] * (dx * r0 + dx * v * e) + z[0] * gz * e, C[1] + dy * r0 + dy * v * e - 4.9 * e * e, C[2] + D[2] * (dx * r0 + dx * v * e) + z[2] * gz * e];
      const pon2 = (k, a, b, an, al, w) => { for (let q = 0; q < 2; q++) { P.set(a, (k + q) * 3); Q.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], (k + q) * 3); K.set([q ? 1 : -1, an, al, w], (k + q) * 4); } }, gira = (dx, dy, a) => [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
      CH.forEach(([dx, dy, v0], c) => { for (let b = 0; b < 2; b++) for (let i = 0; i < N; i++) { const e = VH * i / (N - 1), te = t - e, [x, y] = gira(dx, dy, (b ? 0.16 : -0.05) + 0.07 * Math.sin(te * 31 + c * 2 + b)), u = i / (N - 1), a = pun(x, y, v0 * (b ? 0.85 : 1), 0.12 * (b - 0.5), e), q = pun(x, y, v0, 0, e + 0.004); pon2(((c * 2 + b) * N + i) * 2, a, q, 0.0011 + 0.0013 * u, fz(e) * 0.62 * (1 - sm(0.35, 1, u)) * (0.75 + 0.25 * Math.sin(te * 210 + b * 2)), u); } });
      for (let i = 0; i < NG; i++) { const ci = t / VG + az(i, 1), k = Math.floor(ci), e = (ci - k) * VG, s = i * 7 + k * 13.7, f = fz(e), [dx, dy, v0] = CH[i % 2], [x, y] = gira(dx, dy, (az(s, 2) + az(s, 3) - 1) * 0.62), v = v0 * (0.45 + 0.65 * az(s, 4)) * (0.6 + 0.4 * f), gz = (az(s, 5) - 0.5) * 0.7, a = pun(x, y, v, gz, e), b = pun(x, y, v, gz, e + 0.011), an = 0.0009 + 0.0026 * az(s, 6) ** 3, al = a[1] < 0.006 ? 0 : f * 0.85 * sm(0, 0.03, e) * (1 - 0.5 * e / VG); pon2(nt + i * 4, a, b, an, al, 2); pon2(nt + i * 4 + 2, b, [2 * b[0] - a[0], 2 * b[1] - a[1], 2 * b[2] - a[2]], an, al, 3); }
      for (const k in A) g.attributes[k].needsUpdate = true;
    };
  })();

  // ================================================================ RAYOS X de la vertical: una funda azul de ancho fijo EN PANTALLA (la de 25, a 16 m, mide 5 píxeles), el agua dentro, que se enciende de abajo arriba, y las flechas que bajan a apretar contra el racor
  const rayosX = (() => {
    const m = mang.izq, NS = m.NS, F = k => new Float32Array(NS * 2 * k), g = new THREE.BufferGeometry(), A = { position: [F(3), 3], aT: [F(3), 3], aQ: [F(3), 3] }, ix = []; for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(...A[k]).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i + 1 < NS; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const U = { uR: { value: m.r }, uMin: { value: 15 }, uK: { value: 0 }, uNiv: { value: 0 }, uFase: { value: 0 }, uT: { value: 0 }, uFr: { value: 0 }, uF: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `attribute vec3 aT,aQ; varying vec3 vQ; varying vec2 vA; uniform float uR,uMin;
        void main(){ vec4 c=modelViewMatrix*vec4(position,1.); vec3 t=normalize((modelViewMatrix*vec4(aT,0.)).xyz); float pm=projectionMatrix[1][1]*960./max(.1,-c.z), rp=uR*pm, a=max(uMin,rp*1.8), l=length(c.xyz); vec2 d=normalize(t.xy*(-c.z)+c.xy*t.z+vec2(1e-6,0.)), n=vec2(-d.y,d.x);
          vec4 p=projectionMatrix*c; float se=(cameraPosition.y-position.y)/l, st=length(cross(t,c.xyz))/l, sh=.012+uR*1.5/max(.07,st)+(se>.0?min(.9,(a+2.)/pm*abs(n.y)/max(.1,se)):0.);                      // se acerca a la cámara lo justo para que el asfalto no se coma la mitad de abajo
          vec4 q=projectionMatrix*vec4(c.xyz*(1.-sh/l),1.); p.z=q.z/q.w*p.w; p.xy+=n*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*aQ.x*(a+2.)/960.*p.w; vQ=vec3(aQ.x*(a+2.),aQ.yz); vA=vec2(a,rp); gl_Position=p; }`,
      fragmentShader: `varying vec3 vQ; varying vec2 vA; uniform float uK,uNiv,uFase,uT,uFr,uF;
        float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float n(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float x=vQ.x, ax=abs(x), u=vQ.y, w=vQ.z, A=vA.x, px=max(fwidth(x),.3), d=length(vec2(x,max(0.,A+1.-w)))-A, den=clamp(.5-d/px,0.,1.); if(den<.004||u<.02) discard;
          float du=abs(u-uNiv)/max(length(vec2(dFdx(u),dFdy(u))),1e-6)*px, ag=smoothstep(uNiv-.01,uNiv+.01,u), R=clamp(vA.y*1.05,5.2,A-5.), c=clamp((R-ax)/px+.5,0.,1.), z=sqrt(max(0.,1.-ax*ax/(R*R)));
          vec3 co=mix(vec3(.010,.055,.16),vec3(.004,.085,.42),ag); float al=mix(.30,.66,ag), bo=clamp((d+2.3)/px+.5,0.,1.); vec3 cb=mix(vec3(.42,.62,.80),vec3(.26,.74,1.),ag); co=mix(co,cb,bo*.96); al=max(al,bo*mix(.50,.95,ag));
          float on=n(vec2(x/R*1.2+3.,w*.050+uT*2.6))*.6+n(vec2(x/R*2.4,w*.12+uT*4.1))*.4; vec3 wa=mix(vec3(.01,.22,.88),vec3(.16,.66,1.),smoothstep(.32,.74,on)*.7+.3*z); co=mix(co,wa,c*ag); al=max(al,c*ag*.97);
          float me=smoothstep(4.5,2.,du)*step(.02,uNiv)*step(ax,A-2.); co=mix(co,vec3(.86,.97,1.),me); al=max(al,me*.96);
          // flechas: a 58 px unas de otras; en los últimos 170 px se aprietan contra el racor
          float y=max(w-.85*ax,0.), k=min(y,170.), dg=1./58.+(1./31.-1./58.)*(1.-k/170.), q=y/58.+(1./31.-1./58.)*(k-k*k/340.)+uFase, f=abs(fract(q)-.5)/dg, fl=clamp((3.9-f)/px+.5,0.,1.)*clamp((A*.70-ax)/px+.5,0.,1.)*step(u,uFr)*uF; co=mix(co,vec3(1.),fl); al=max(al,fl);
          al*=den*uK*smoothstep(.02,.16,u); if(al<.004) discard; gl_FragColor=vec4(co,al);
          #include <colorspace_fragment>
        }` });
    const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = 28; o.visible = false; o.name = 'rayos_x'; G.add(o); const v = V();
    return (t, cam) => {
      const k = S.rayos(t); if (k <= 0.001 || !cam) { o.visible = false; m.columna(0); return; } m.columna(1, t - T.llena); m.halo.visible = false; m.U.uCol.value = k;
      const { C, T: D, s_ } = m, sT = m.U.uTop.value, Lc = m.U.uLc.value, pie = C.findIndex(c => c.y > ACERA.y + 0.6), Lv = Lc - s_[pie], n = S.columna(t), alto = n < 0.3 ? (Lc - Lv) * n / 0.3 : Lc - Lv + Lv * (n - 0.3) / 0.7, niv = Lc - alto - 0.02; m.U.uNiv.value = Math.max(niv, 0.005);      // el nivel, en metros desde la barandilla: sube deprisa por el suelo y se ve trepar por la fachada
      let w = 0, X = 0, Y = 0, i = 0; for (; i < NS && s_[i] <= sT + 0.001; i++) { v.copy(C[i]).project(cam); const x = v.x * 540, y = v.y * 960; if (i && s_[i] > 0.07) w += Math.hypot(x - X, y - Y); X = x; Y = y; const c = C[i].toArray(), d = D[i].toArray(); for (let q = 0; q < 2; q++) { const j = i * 2 + q; A.position[0].set(c, j * 3); A.aT[0].set(d, j * 3); A.aQ[0].set([q ? 1 : -1, sT - s_[i], w], j * 3); } }
      g.setDrawRange(0, Math.max(0, i - 1) * 6); for (const q in A) g.attributes[q].needsUpdate = true;
      U.uK.value = k; U.uNiv.value = niv; U.uT.value = t - T.llena; U.uFase.value = ((t - T.presion) * 2.5) % 64; const e = S.empuje(t), ya = t > T.bloquea + 0.05; U.uFr.value = ya ? 1e3 : Lc * e * 1.02; U.uF.value = ya ? 1 : sm(0, 0.08, e); o.visible = true;
    };
  })();

  // ================================================================ UN FOTOGRAMA
  function todas(t) { const P = { 1: pose3(1, t), 2: pose3(2, t), 3: pose3(3, t) }; lanzasEn(t, P); return P; }
  function set(t, cam) {
    const P = todas(t); lejosK = cam ? sm(11, 22, Math.hypot(cam.position.x, cam.position.y, cam.position.z - 14)) : 0;
    for (const n of [1, 2, 3]) pon(piezas[n], P[n].P);
    for (const k of ['A1', 'B1', 'A2', 'B2', 'A3', 'I', 'D']) { const q = qRac(P, k); pon(rac[k], q); rac[k].userData.gira.rotation.z = q.c || 0; } pon(rac.K, boca()); pon(rac.LB, P.LB); pon(rac.LC, P.LC);
    for (const [s, k] of SO) { const a = k(P, t); s.visible = a > 0.01; s.material.opacity = a; }
    piezas[3].userData.llave(0, S.llaveI(t)); piezas[3].userData.llave(1, S.llaveD(t)); MT.U.uMoj.value = S.mojado(t); { const k = MR.U.uRojo.value = S.rojo(t) * (0.65 + 0.15 * Math.sin((t - T.bloquea) * TAU * 1.7)); for (const m of [MR.storz, MR.meca]) m.emissive.setRGB(1.35 * k * k, 0.020 * k, 0.010 * k); }      // con algo de luz propia: ahí le da la sombra del bombero
    fino(t, cam); mangueras(P, t); arosEn(t, cam); hilos(t);
    rayosX(t, cam);
  }
  // primera pasada: seca, para medir el largo real de cada manguera
  { const P = todas(-9); for (const n in mang) largo0[n] = 1; largo0.izq = 20; mangueras(P, -9); for (const n in mang) largo0[n] = mang[n].L; X = { m70: 0, m45: largo0.m70, m45b: largo0.m70 + largo0.m45, izq: largo0.m70 + largo0.m45 + largo0.m45b }; X.izqB = X.izq + largo0.izq; X.der = X.izq; for (const n in UM) delete UM[n]; }

  return { G, set, mang, piezas, rac, lanzas, aros, MT, MR, W, LL, punto: (n, s) => mang[n].punto(s < 0 ? mang[n].L + s : s), largo: n => mang[n].L, pose: pose3, dbg: { K_, enObj, traza, planta, agua, X, largo0, SO, punta, REP } };
}
