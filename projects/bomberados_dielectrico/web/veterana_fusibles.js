// LA VETERANA, parte B: de TB.abre al final (PLAN_ESCENA.md, 7.4). Abre la pinza y la retira; se vuelve hacia el cuadro y, tapada por su cuerpo, la cambia por la maneta; saca los tres fusibles (2, 1, 0: de la derecha a la izquierda), cada uno a su manera;
// se aparta para que corte el joven; vuelve a su alfombra con la maneta en alto; cae UN bloque a sus pies («¿solo uno?»); y empuja la hoja izquierda.
//   parteFusibles(X) → { pon(t, s) → E }   ·   GOLPES(TB) → { pinza, pasos, muerde, sale, suelta, cae, rebota, clac, respingo, empuja } (segundos; lo que suena)
// OJO: S.vet recorre VET.fusible en el orden 0, 1, 2 y los fusibles salen 2, 1, 0: desde allí no llega. Aquí s.x, s.z y s.yaw no se usan: se pone a la IZQUIERDA de cada fusible (SITIO), con el hombro derecho enfrente: la muñeca va recta y el fusible asoma por la derecha de su silueta.
// Las botas: una lista de pasos (CAMINO), cada uno clavado en su sitio del mundo hasta el siguiente. El cuerpo va por claves. La maneta va por el MUNDO (manMano) y la mano, con ella; el fusible, con la mano hasta que lo suelta y luego cae solo, sin memoria (caida).
import { sitio, mx, sm, cl, GR, TAU, on, pega, tramo, enMano } from './actor.js';
import { toma } from './camara.js';

const ORD = [2, 1, 0];                                                                            // en qué orden salen
const ENG = [0.42, 0.115, 0.115], SUE = [0.27, 0.23, 0.44];                                          // cuánto antes de TB.sale llega la maneta a las pestañas · cuánto después abre las garras y lo suelta
const VUELO = 0.40, BOTE = [0.20, 0.09];                                                          // lo que tarda en caer un fusible, y sus dos botes
const SITIO = [[-0.64, -172], [-0.52, -176], [-0.29, -176]], ZF = 0.27;                            // [x, rumbo] del cuerpo para sacar el fusible i, y su z: las dos botas, enteras en la goma
const YUNO = 0.16;                                                                                // cuánto después de TB.caeUno levanta la vista y el dedo: la cámara la deja unos 0,65 s después de que caiga
const TROPIEZO = 0.24, SEVA = 0.62, VENIR = 0.36;                                                 // el paso atrás del tercer tirón · cuándo empieza a apartarse · cuánto antes de TB.gira echa a andar para volver
const tiempos = TB => { const D = TB.vaFusible[1] - TB.vaFusible[0], V0 = TB.vaFusible[0], TS = ORD.map(i => TB.sale[i]), tA = TS[2] + SEVA, tG = TB.gira - VENIR, dG = (TB.extractor + 0.04 - tG) / 4; return { D, V0, TS, tA, tG, dG, tC: V0 + 0.62 * D }; };      // tC: el cambio de la pinza por la maneta

// los pasos: [bota, sale, llega, dónde (nombre), alto]
const pasos = TB => { const { D, V0, TS, tA, tG, dG } = tiempos(TB), L = [];
  L.push(['R', V0 + 0.02 * D, V0 + 0.25 * D, 'v1', 0.07], ['L', V0 + 0.25 * D, V0 + 0.48 * D, 'v2', 0.07], ['R', V0 + 0.50 * D, V0 + 0.73 * D, 'f2', 0.06], ['L', V0 + 0.73 * D, V0 + 0.95 * D, 'f2', 0.06]);
  for (const j of [0, 1]) { const k = (TS[j + 1] - TS[j]) / 0.675, n = 'f' + ORD[j + 1]; L.push(['L', TS[j] + 0.17 * k, TS[j] + 0.36 * k, n, 0.045], ['R', TS[j] + 0.33 * k, TS[j] + 0.52 * k, n, 0.045]); }
  L.push(['R', TS[2] + 0.05, TS[2] + 0.05 + TROPIEZO, 'atras', 0.05]);
  L.push(['R', tA, tA + 0.27, 'a1', 0.08], ['L', tA + 0.23, tA + 0.55, 'a2', 0.09], ['R', tA + 0.51, tA + 0.79, 'a3', 0.09], ['L', tA + 0.77, tA + 1.03, 'a4', 0.09], ['R', tA + 1.04, tA + 1.26, 'a5', 0.06], ['L', tA + 1.26, tA + 1.48, 'a6', 0.06], ['R', tA + 1.48, tA + 1.70, 'ap', 0.06], ['L', tA + 1.68, tA + 1.90, 'ap', 0.05]);
  L.push(['R', tG, tG + 1.05 * dG, 'g1', 0.08], ['L', tG + 0.95 * dG, tG + 2.05 * dG, 'g2', 0.08], ['R', tG + 2 * dG, tG + 3.1 * dG, 'ex', 0.08], ['L', tG + 3.05 * dG, tG + 4 * dG, 'ex', 0.05]);
  return L; };
export const GOLPES = TB => { const { V0, D, TS } = tiempos(TB), cae = TS.map((q, j) => q + SUE[j] + VUELO); return { pinza: [TB.abre + 0.02, V0 + 0.30 * D], pasos: pasos(TB).map(p => p[2]), muerde: TS.map((q, j) => q - ENG[j] + (j ? 0.03 : 0.10)), sale: TS.slice(), suelta: TS.map((q, j) => q + SUE[j]), cae, rebota: cae.map(q => [q + BOTE[0], q + BOTE[0] + BOTE[1]]), clac: [TB.extractor + 0.20, TB.extractor + 0.34], respingo: TB.caeUno, empuja: TB.cierran }; };

export function parteFusibles(X) {
  const { TB, V, SIT, S, T, MA, AM, AZ, PZ, THREE, C, P, H, N, kH, yCad, enGoma, bota, LCD } = X, { FUSIBLE: F, VET, ALFOMBRA: AL, BLOQUES: BL, SACA } = SIT, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, X1 = V(1, 1, 1), { D, V0, TS, tA, tG, dG, tC } = tiempos(TB), G0 = AL.grosor, PO = PZ.POSTURA, KEYS = X.ctx.KEYS;
  const v3 = a => V(...a), camP = t => (KEYS && KEYS.length ? v3(toma(KEYS, t).p) : V(-0.4, 1.6, 4.6)), eu = (x, y, z) => new Q4().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), dentro = p => p.x > AL.x - AL.ancho / 2 - 0.05 && p.x < AL.x + AL.ancho / 2 + 0.05 && p.z > -0.02 && p.z < AL.z + AL.fondo / 2 + 0.05;
  // claves sin parar y sin pasarse: donde el valor se queda quieto, la velocidad es cero
  const mono = (t, K) => { const n = K.length; if (t <= K[0][0]) return K[0][1].slice(); if (t >= K[n - 1][0]) return K[n - 1][1].slice(); let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u, d = (j, c) => (K[j + 1][1][c] - K[j][1][c]) / (K[j + 1][0] - K[j][0]), m = (j, c) => { if (!j || j === n - 1) return 0; const a = d(j - 1, c), b = d(j, c); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    return K[i][1].map((_, c) => K[i][1][c] * (2 * u3 - 3 * u2 + 1) + h * (u3 - 2 * u2 + u) * m(i, c) + K[i + 1][1][c] * (-2 * u3 + 3 * u2) + h * (u3 - u2) * m(i + 1, c)); };
  const uno = (t, K) => mono(t, K.map(([a, b]) => [a, [b]]))[0];

  // ================================================================ las botas
  const st = (b, o = [0.13, 0.05, 0.25, -0.13, -0.06, -0.25]) => N.pies(sitio(b), ...o), FE = SITIO.map(([x, yaw], i) => st({ x, z: ZF, yaw }, i ? undefined : [0.085, 0.03, -0.04, -0.15, -0.06, -0.25])), P0 = st(VET.pinza), EX = { x: VET.extractor.x, z: VET.extractor.z - 0.07, yaw: VET.extractor.yaw }, AP = { x: VET.aparta.x - 0.06, z: VET.aparta.z + 0.26, yaw: VET.aparta.yaw };      // aparta: un poco más hacia nosotros: los fusibles del suelo quedan entre las dos y no los pisa · extractor: 7 cm atrás, para que las punteras no se salgan de la goma
  const pi = (x, z, yaw) => ({ x, z, yaw: yaw * GR, th: 0, alza: 0 }), SI = { v1: { R: pi(-0.245, 0.275, -125) }, v2: { L: pi(-0.475, 0.275, -110) }, f0: FE[0], f1: FE[1], f2: FE[2], atras: { R: pi(SITIO[0][0] + 0.17, 0.53, -196) }, a1: { R: pi(-0.32, 0.84, 118) }, a2: { L: pi(-0.13, 0.725, 94) }, a3: { R: pi(0.27, 1.03, 86) }, a4: { L: pi(0.52, 0.85, 70) }, a5: { R: pi(0.40, 0.94, 0) }, a6: { L: pi(0.60, 1.02, -50) }, ap: st(AP), g1: { R: pi(0.16, 0.81, -95) }, g2: { L: pi(-0.13, 0.90, -52) }, ex: st(EX, [0.13, 0.02, 0.20, -0.13, -0.05, -0.27]) };
  const CAMINO = pasos(TB), enSuelo = p => ({ ...p, y: dentro(p) ? G0 : 0 });
  function pisa(t, s) { let a = enSuelo(P0[s]), f = a; for (const [q, i, e, n, h] of CAMINO) { if (q !== s || t < i) continue; const b = enSuelo(SI[n][s]); if (t >= e) { f = a = b; continue; } const k = (t - i) / (e - i); f = { ...C.paso(a, b, k, h), y: mx(a.y, b.y, sm(0.3, 0.7, k)) }; f.holg = 0.04 * Math.sin(Math.PI * k); break; } return f; }

  // ================================================================ el cuerpo: x, z, rumbo (grados seguidos, sin saltos de vuelta)
  const fx = i => SITIO[i][0], K3 = (TS[2] - TS[1]) / 0.675, K2 = (TS[1] - TS[0]) / 0.675;
  const CU = [[V0 - 0.08, [VET.pinza.x + PO.dx, VET.pinza.z + PO.dz, -45]], [V0 + 0.25 * D, [-0.42, 0.24, -92]], [V0 + 0.50 * D, [-0.35, 0.26, -135]], [V0 + 0.75 * D, [-0.31, ZF, -166]],
    [TS[0] - ENG[0], [fx(2), ZF, SITIO[2][1]]], [TS[0] - 0.03, [fx(2), ZF, SITIO[2][1]]], [TS[0] + 0.14, [fx(2) + 0.02, 0.32, SITIO[2][1] - 4]], [TS[1] - ENG[1] - 0.02, [fx(1), ZF, SITIO[1][1]]], [TS[1] - 0.03, [fx(1), ZF, SITIO[1][1]]], [TS[1] + 0.14, [fx(1) + 0.02, 0.33, SITIO[1][1] - 5]], [TS[2] - ENG[2] - 0.02, [fx(0), ZF, SITIO[0][1]]], [TS[2] - 0.01, [fx(0), ZF, SITIO[0][1]]], [TS[2] + 0.30, [fx(0) + 0.05, 0.42, SITIO[0][1] - 12]], [tA - 0.08, [fx(0) + 0.07, 0.40, SITIO[0][1] - 16]],
    [tA + 0.27, [-0.45, 0.56, -230]], [tA + 0.55, [-0.14, 0.80, -262]], [tA + 0.79, [0.12, 0.90, -272]], [tA + 1.03, [0.42, 0.93, -285]], [tA + 1.24, [0.49, 0.93, -335]], [tA + 1.48, [0.52, 0.90, -400]], [tA + 1.90, [AP.x, AP.z, -458]],
    [tG + 0.02, [AP.x, AP.z, -458]], [tG + 1.05 * dG, [0.27, 0.86, -454]], [tG + 2.05 * dG, [0.00, 0.80, -432]], [tG + 3.1 * dG, [-0.21, 0.63, -388]], [tG + 4 * dG, [EX.x, EX.z, -368]]];

  // ================================================================ la maneta, por el mundo: p(t) y q(t) de la pieza (= del puño). d: hacia dónde apuntan las garras; l: hacia dónde va el pulgar
  const qD = (d, l) => { const a = v3(d).normalize(), b = v3(l); b.addScaledVector(a, -b.dot(a)).normalize(); return AM.qMano(V(0, 0, 0).crossVectors(b, a), b); }, DZ = MA ? MA.DZ : 0.122, E0 = i => V(F.x[i], F.y, F.z + DZ), ID = new Q4(), QT = qD([-0.24, 0.30, -0.92], [0, 1, 0]);
  const saca = (i, t) => S.saca(i, t), QS = [qD([0.55, -0.35, -0.75], [0, 1, 0]), qD([0.60, -0.30, -0.74], [0, 1, 0]), qD([0.76, -0.50, -0.42], [0, 1, 0])];
  // Hermite por claves con la velocidad de entrada dada: enlaza con el tirón sin un frenazo
  const curva = (t, K, v0, v1 = [0, 0, 0]) => { const n = K.length; t = cl(t, K[0][0], K[n - 1][0]); let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u, m = (j, c) => (j === 0 ? v0[c] : j === n - 1 ? v1[c] : (K[j + 1][1][c] - K[j - 1][1][c]) / (K[j + 1][0] - K[j - 1][0])); return V(...[0, 1, 2].map(c => K[i][1][c] * (2 * u3 - 3 * u2 + 1) + h * (u3 - 2 * u2 + u) * m(i, c) + K[i + 1][1][c] * (-2 * u3 + 3 * u2) + h * (u3 - u2) * m(i + 1, c))); };
  const T1 = 0.07, VT = i => (saca(i, TB.sale[i] + T1 + 0.004) - saca(i, TB.sale[i] + T1 - 0.004)) / 0.008;
  const libre = j => { const i = ORD[j], e = E0(i), q = TS[j], z = e.z + saca(i, q + T1), at = (x, y, zz) => [e.x + x, e.y + y, zz];
    if (j === 2) return { K: [[q + T1, at(0, 0, z)], [q + 0.17, at(0.05, 0.01, -0.12)], [q + 0.30, at(0.26, -0.07, 0.07)], [q + SUE[2], at(0.49, -0.22, 0.19)], [q + 0.56, at(0.53, -0.28, 0.24)]], v: [0, 0, VT(i)], w: [0, 0, 0] };
    const n = E0(ORD[j + 1]), dT = TS[j + 1] - q, a = q + SUE[j], b = q + dT - ENG[j + 1] - 0.05; return { K: [[q + T1, at(0, 0, z)], [q + 0.14, at(0.08, -0.02, -0.17)], [a, at(0.22, -0.11, -0.05)], [a + 0.045, at(0.225, -0.115, -0.04)], [mx(a + 0.045, b, 0.52), [mx(e.x + 0.225, n.x, 0.54), n.y - 0.03, -0.20]], [b, [n.x, n.y, n.z + 0.055]], [q + dT - ENG[j + 1], [n.x, n.y, n.z]]], v: [0, 0, VT(i)], w: [0, 0, -0.5] }; };
  const LI = [0, 1, 2].map(libre), ENT = [[TS[0] - ENG[0] - 0.24, [E0(2).x + 0.02, F.y - 0.03, E0(2).z + 0.14]], [TS[0] - ENG[0] - 0.08, [E0(2).x, F.y, E0(2).z + 0.045]], [TS[0] - ENG[0], E0(2).toArray()]];
  function maneta(t) {                                                                             // → { p, q }
    let j = 0; while (j < 2 && t > TS[j + 1] - ENG[j + 1]) j++; const i = ORD[j], q = TS[j];
    if (t <= q + T1) return { p: t < q - ENG[j] ? curva(t, ENT, [0, 0, -0.5]) : E0(i).add(V(0, 0, saca(i, t))), q: ID.clone() };
    const a = q + SUE[j], n = j < 2 ? TS[j + 1] - ENG[j + 1] : a + 9; return { p: curva(t, LI[j].K, LI[j].v, LI[j].w), q: ID.clone().slerp(QS[j], sm(j < 2 ? q + 0.07 : mx(q, a, 0.52), a - 0.01, t)).slerp(ID, sm(a + 0.04, n - 0.05, t)).slerp(QT, j < 2 ? tramo(t, a + 0.05, n - 0.01, 0.10, 0.09) : 0) };
  }
  // ---------------------------------------------------------------- el fusible: con la mano hasta que lo suelta; luego cae, da dos botes y se queda tumbado. Sin memoria: todo sale de dónde estaba la maneta al abrir
  const PT = []; for (const x of [-1, 1]) for (const y of [-1, 1]) { for (const z of [-0.037, 0.037]) PT.push(V(x * 0.031, y * 0.0625, z)); for (const z of [-0.029, 0.001]) PT.push(V(x * 0.003, y * 0.103, z)); PT.push(V(x * 0.0105, y * 0.075, 0.0415)); }      // por dónde puede tocar el suelo
  const wV = V(0, 0, 0), apoya = q => { let m = 0; for (const p of PT) m = Math.max(m, -wV.copy(p).applyQuaternion(q).y); return m; };
  const QUEDA = [{ x: 0.245, z: 0.36, q: eu(-Math.PI / 2, 0.55, 0) }, { x: 0.115, z: 0.585, q: eu(0, 1.30, Math.PI / 2) }, { x: -0.090, z: 0.40, q: eu(-Math.PI / 2, -0.45, 0) }];      // j: con la etiqueta hacia arriba · de canto · con la etiqueta hacia arriba
  const CA = [null, null, null], G9 = 9.81;
  function caida(j, t) {
    const q = CA[j] ||= (() => { const m = maneta(TS[j] + SUE[j]), M = MA.fusible(new M4().compose(m.p, m.q, X1)), p = V(0, 0, 0), g = new Q4(); M.decompose(p, g, V(0, 0, 0)); return { p, g, b: p.y - G0 - apoya(g) }; })(), Z = QUEDA[j], u = t - TS[j] - SUE[j], u1 = VUELO, u2 = u1 + BOTE[0], u3 = u2 + BOTE[1], v = (0.5 * G9 * u1 * u1 - q.b) / u1;
    const b = u < u1 ? Math.max(0, q.b + v * u - 0.5 * G9 * u * u) : u < u2 ? 0.5 * G9 * (u - u1) * (u2 - u) : u < u3 ? 0.5 * G9 * (u - u2) * (u3 - u) : 0, w = (A, B, c) => (u < u1 ? A * u / u1 : u < u2 ? mx(A, B, (u - u1) / BOTE[0]) : u < u3 ? mx(B, c, (u - u2) / BOTE[1]) : mx(c, 1, 1 - (1 - cl((u - u3) / 0.10)) ** 2));
    const h = w(0.74, 0.92, 0.98), g = q.g.clone().slerp(Z.q, w(0.66, 0.93, 0.985)); return new M4().compose(V(mx(q.p.x, Z.x, h), G0 + apoya(g) + b, mx(q.p.z, Z.z, h)), g, X1);
  }
  const LEJOS = new M4().makeTranslation(0, -6, 0);

  // ================================================================ los brazos
  const cae = (sw = 0, ab = 0.18, fl = 0.30, pu = 0.36) => H.dirs({ ua: [ab, -1, sw], la: [ab * 0.4, -1, sw + fl], dir: [0.02, -1, sw + fl * 0.85], pal: [-0.9, 0, -0.35], puno: pu });
  const bB = V(-0.115, 1.10, 0.300).multiplyScalar(kH), qB = AZ.qMano(V(1, 0.05, -0.15), V(0.10, 0.96, -0.20)), qB2 = AM.qMano(V(1, 0.05, -0.15), V(0.10, 0.96, -0.20));      // delante de la barriga: ahí cambia de herramienta, tapada por su cuerpo
  const LADO = V(-0.325, 0.925, 0.160).multiplyScalar(kH), qL = AM.qMano(V(1, 0, 0.18), V(-0.15, 0.30, 1));                                                                       // colgada al lado, con las garras hacia abajo
  const ALTO = V(-0.325, 1.560, 0.295), qAlto = (g = 0) => qD([0.42 + 0.1 * g, 0.90, 0.06], [0.90, -0.42, -0.42 * g]), BAJO = V(-0.250, 1.190, 0.335), qBajo = qD([0.30, 0.42, 0.85], [0.25, 1, -0.45]);      // (en el cuerpo) a la altura del casco, de lado: el asa y las garras, en forma de C · y luego, delante del pecho
  const wZ = d => PZ.AGARRE.R.deMundo(PZ.EN_CABLE.M.clone().multiply(new M4().makeTranslation(0, 0, d)));                                                                   // la pinza, retirándose del cable en línea recta (hacia la muñeca)

  // ================================================================ dónde mira la cabeza (y, un poco antes, los ojos)
  const FUS = i => V(F.x[i], F.y, F.z), Z0 = QUEDA[0], NOVO = V(SIT.NOV.cizalla.x, 1.35, SIT.NOV.cizalla.z), CORTE = V(-1.0, 1.15, 0.0), COL = n => V(BL.columna.x, BL.lado * n, BL.columna.z), UNO = V(BL.uno.x, BL.lado * 0.7, BL.uno.z), ARR = V(1.6, 3.7, 1.9), dC = TB.columna[1] - TB.columna[0];
  const MAN = V(EX.x - 0.30, ALTO.y + 0.10, EX.z + 0.27), MIRA = [[-9, LCD, 0.1], [TB.abre + 0.06, camP(TB.abre + 0.25), 0.22], [V0 + 0.24 * D, FUS(2), 0.34], [TS[0] + 0.12, V(Z0.x, 0.3, Z0.z), 0.20], [TS[0] + 0.30, FUS(1), 0.24], [TS[1] + 0.28, FUS(0), 0.24], [TS[2] + 0.20, V(0.10, 0.5, 0.5), 0.26], [TS[2] + 0.50, ARR, 0.30], [tA + 0.46, V(1.5, 1.2, 1.1), 0.30], [tA + 1.30, NOVO, 0.35], [TB.corta - 0.20, CORTE, 0.25], [TB.columna[0] + 0.02, COL(3), 0.25], [TB.columna[0] + 0.35 * dC, COL(10), 0.4], [TB.columna[0] + 0.68 * dC, COL(18), 0.4], [TB.columna[1] - 0.1, COL(25), 0.3], [TB.gira - 0.26, V(-0.6, 1.2, 1.4), 0.30], [TB.extractor - 0.22, MAN, 0.24], [TB.extractor + 0.36, camP(TB.extractor + 0.5), 0.26], [TB.uno + 0.14, UNO, 0.16], [TB.caeUno + YUNO, camP(TB.caeUno + 0.4), 0.22]];
  const foco = t => { let a = MIRA[0][1], b = a, k = 1; for (const [q, p] of MIRA) { if (t < q - 0.05) break; a = b; b = p; k = sm(q - 0.05, q + 0.03, t); } return a.clone().lerp(b, k); };

  // ================================================================ LA PUERTA: desde fuera, la hoja izquierda; casi no se ve
  const BP = sitio(VET.puerta), FP = { L: C.pie(BP, 0.12, 0.30, 0.10), R: C.pie(BP, -0.12, -0.24, -0.35) };
  function puerta(t) {
    const pre = sm(TB.cierran - 0.40, TB.cierran - 0.05, t), em = sm(TB.cierran - 0.03, TB.cierran + 0.30, t), re = Math.sin(t * 1.7), cam = camP(t), y = 1.30;
    const ma = g => H.en({ c: () => V(0.15 * g, y, mx(0.36, 0.60, em)), dir: V(0.05 * g, 0.85, 0.5), pal: V(0, -0.1, 1), codo: V(0.8 * g, -0.8, -0.2), puno: 0.12, tope: 0.8, hombro: [0, -0.15 * em, 0] }); const des = sm(TB.cierran + 0.55, TB.cierran + 0.95, t);
    const q = { x: BP.x + Math.sin(BP.yaw) * (0.04 + 0.12 * em), z: BP.z + Math.cos(BP.yaw) * (0.04 + 0.12 * em), yaw: BP.yaw, y: yCad - 0.05 - 0.03 * em + 0.003 * re, pel: [0.05 + 0.10 * em, 0, 0], tro: [0.06 + 0.12 * em * (1 - des), 0, 0.02 * on(t, 9, 0.15)], cab: [-0.10, 0, 0], pies: FP, rods: [], mira: [[-9, V(-1.4, 1.4, 0.7)]], L: [[1, cae(0.04)], [pre * (1 - des), ma(1)]], R: [[1, cae(-0.04)], [pre * (1 - des), ma(-1)]] };
    return { q, cara: { ceno: 0.3 * em * (1 - des), cierra: 0.3 * em }, foco: V(-1.4, 1.4, 0.7), visera: 1, botas: [], garras: 1, fus: [0, 1, 2].map(() => ({ saca: 1, M: LEJOS })), coloca() {} };
  }

  // ================================================================ y todo junto
  return { pon(t, s) {
    if (t >= TB.recoge) return puerta(t);
    const [bx, bz, yw] = mono(t, CU), re = Math.sin(t * TAU * 0.27), w = on(t, 9, 0.16), pL = pisa(t, 'L'), pR = pisa(t, 'R'), va = f => cl((f.alza || 0) / 0.05), an = Math.max(va(pL), va(pR));
    const pin = 1 - sm(V0 - 0.05, V0 + 0.45 * D, t), abre = sm(TB.abre + 0.02, TB.abre + 0.15, t) * (1 - sm(V0 + 0.20 * D, V0 + 0.42 * D, t));
    // el tronco: se echa encima para llegar (inc) y se va hacia atrás con cada tirón. FZ: cuánto le echa a cada uno
    const FZ = [0.75, 1.0, 1.7]; let tir = 0, eng = 0, car = 0; TS.forEach((q, j) => { tir += FZ[j] * pega(t, q - 0.02, j === 2 ? 0.20 : 0.13, 0.10); car += tramo(t, q - (j ? 0.12 : 0.26), q - 0.02, j ? 0.07 : 0.20, 0.05); });
    eng = uno(t, [[V0 + 0.70 * D, 0], [TS[0] - ENG[0] - 0.04, 1], [TS[0] - 0.06, 0.93], [TS[0] + 0.16, 0.18], [TS[0] + 0.30 * K2, 0.25], [TS[1] - ENG[1], 1], [TS[1] - 0.05, 0.96], [TS[1] + 0.15, 0.10], [TS[1] + 0.30 * K3, 0.22], [TS[2] - ENG[2], 1], [TS[2] - 0.05, 0.98], [TS[2] + 0.26, -0.28], [TS[2] + 0.50, 0.10], [tA, 0.05], [tA + 0.3, 0]]);
    const andar = sm(tA - 0.05, tA + 0.15, t) * (1 - sm(tA + 1.0, tA + 1.3, t)) + sm(tG - 0.05, tG + 0.1, t) * (1 - sm(TB.extractor - 0.15, TB.extractor + 0.05, t)), alto = sm(TB.extractor - 0.42, TB.extractor - 0.02, t), res = pega(t, TB.caeUno + 0.02, 0.10, 0.05), mu = sm(TB.uno + 0.12, TB.uno + 0.30, t) * (1 - sm(TB.caeUno + YUNO, TB.caeUno + YUNO + 0.22, t)), solo = sm(TB.caeUno + YUNO - 0.04, TB.caeUno + YUNO + 0.29, t), rs = pega(t, TS[2] + 0.62, 0.35, 0.25), arr = tramo(t, TS[2] + 0.42, tA + 0.24, 0.24, 0.25), sweep = TS.reduce((a, q, j) => a + tramo(t, q + 0.12, q + SUE[j], 0.12, 0.16) * (j === 2 ? 1.25 : 1), 0);
    const q = { x: bx + 0.006 * w, z: bz, yaw: yw * GR, y: G0 + yCad - 0.012 - (PO.baja - 0.012) * pin - 0.045 * Math.max(0, eng) - 0.020 * car - 0.022 * an - 0.03 * Math.max(0, -eng) - 0.012 * res + 0.003 * re,
      pel: [0.20 * eng + 0.03 * andar - 0.03 * tir, mx(0, PO.pel[1], pin), mx(0, PO.pel[2], pin) + 0.05 * (va(pL) - va(pR)) * (1 - pin) + 0.02 * w],
      tro: [0.02 + 0.40 * eng + 0.05 * andar - 0.05 * tir + 0.05 * mu + 0.012 * re - 0.06 * res - 0.05 * rs, mx(0, PO.tro[1], pin) - 0.24 * sweep - 0.42 * arr + 0.10 * alto * (1 - solo), mx(0, PO.tro[2], pin) - 0.05 * (va(pL) - va(pR)) * (1 - pin) - 0.02 * w + 0.04 * alto - 0.05 * mu],
      cab: [-0.06 + 0.06 * res + 0.05 * pega(t, TB.caeUno + YUNO + 0.30, 0.16, 0.10), 0, 0.03 * w + 0.07 * solo - 0.05 * alto * (1 - solo)], pies: { L: pL, R: pR }, rods: [], mira: MIRA };
    // la derecha: la pinza → la barriga → la maneta por el mundo → colgada → en alto
    const ret = 0.11 * sm(TB.abre + 0.12, TB.abre + 0.34, t), m = maneta(t), R = [], pre = t >= tC, codo = V(-0.90, -0.60, -0.10), hom = [0, -0.10 * Math.max(0, eng), -0.02], cu = sm(TS[2] + SUE[2] + 0.03, TS[2] + SUE[2] + 0.34, t) * (1 - sm(TB.extractor - 0.60, TB.extractor + 0.04, t)), baja = sm(TB.uno + 0.12, TB.caeUno + 0.16, t);
    if (!pre) R.push([1, PZ.AGARRE.R.capa(AZ, wZ(ret), v3(PO.codo), { hombro: PO.hombro, abre })], [sm(TB.abre + 0.22, V0 + 0.42 * D, t), AZ.lleva2(bB, qB, null, { hueso: 'spine03' })]);
    else if (t < TS[2] + SUE[2] + 0.40) R.push([1, AM.lleva2(bB, qB2, null, { hueso: 'spine03' })], [sm(tC, TS[0] - ENG[0] - 0.10, t), AM.lleva(m.p, m.q, codo, { hombro: hom })]);
    if (pre) { R.push([t < TS[2] + SUE[2] + 0.40 ? cu : 1, AM.lleva2(LADO.clone().add(V(0, 0, 0.10 * andar * Math.sin((t - tG) * Math.PI / (2 * dG)))), qL, V(-0.8, -0.7, -0.5), { hueso: 'spine05' })]); if (t > TB.extractor - 0.7) { const g = Math.sin((t - TB.extractor) * TAU * 0.9) * tramo(t, TB.extractor + 0.02, TB.extractor + 0.55, 0.15, 0.25); R.push([sm(TB.extractor - 0.60, TB.extractor + 0.04, t), AM.lleva2(ALTO.clone().add(V(-0.01 * w, 0.004 * re + 0.02 * pega(t, TB.extractor + 0.04, 0.12, 0.08), 0.02 * g)), qAlto(0.6 * g), V(-0.55, -1, -0.10), { hueso: null, hombro: [0, -0.05, 0.16] })], [baja, AM.lleva2(BAJO.clone().add(V(-0.006 * w, 0.004 * re + 0.03 * solo, 0)), qBajo, V(-0.6, -1, -0.3), { hueso: null })]); } }
    // la izquierda: cuelga, hace de contrapeso en cada tirón (y se abre del todo en el tercero), acompaña al andar; y con el bloque, un dedo: uno
    const br = Math.sin((t - tG) * Math.PI / (2 * dG)), L = [[1, cae(0.05 * w - 0.25 * andar * br, 0.20 + 0.20 * pin, 0.34 + 0.30 * pin)]];
    L.push([mx(0, 1, cl(eng + 0.3 * tir)) * (1 - pin), H.dirs({ ua: [0.10 + 0.05 * tir, -1, 0.05 - 0.38 * tir], la: [0.02, -1, 0.42 - 0.10 * tir], dir: [0.0, -1, 0.42], pal: [-0.9, 0, -0.35], puno: 0.45 })], [tramo(t, TS[2] - 0.03, TS[2] + 0.36, 0.38, 0.32), H.dirs({ ua: [0.95, -0.55, 0.10], la: [0.85, -0.10, 0.55], dir: [0.85, 0.15, 0.45], pal: [0.1, -1, 0.15], puno: 0.10, hombro: [0, 0, 0.12] })]);
    L.push([solo, H.dirs({ ua: [0.22, -1, 0.22], la: [0.10, 0.62, 0.80], dir: [0.02, 0.96, 0.26], pal: [-0.25, -0.20, 1], puno: 0.88, indice: true })]);
    q.R = R; q.L = L;
    // la cara
    const cono = sm(TB.extractor + 0.30, TB.extractor + 0.55, t) * (1 - mu), cara = { ceno: 0.35 * pin + 0.40 * Math.min(1, car + 0.5 * tir) + 0.10 * eng, entorna: 0.12 + 0.12 * alto * (1 - mu), cierra: 0.28 * Math.min(1, car + tir), cejas: 0.22 * cono + 0.62 * solo + 0.18 * mu + 0.25 * arr, ojoAbre: 0.28 * res + 0.16 * solo + 0.10 * arr, abre: 0.05 * rs + 0.04 * res, sonrie: 0.30 * cono * (1 - solo) - 0.22 * solo };
    // los tres fusibles
    const fus = [null, null, null]; let garras = 1; ORD.forEach((i, j) => { const T0 = TS[j], b = T0 - ENG[j] + (j ? 0.005 : 0.06); fus[i] = t < T0 + SUE[j] ? { saca: saca(i, t) / SACA, M: null } : { saca: 1, M: MA ? caida(j, t) : null }; garras -= sm(b, b + 0.05, t) * (1 - sm(T0 + SUE[j] - 0.01, T0 + SUE[j] + 0.03, t)); });
    garras -= tramo(t, TB.extractor + 0.14, TB.extractor + 0.22, 0.05, 0.06);
    const E = { q, cara, foco: foco(t), visera: 1, botas: [pL, pR].filter(dentro).map(f => { const b = bota(f); b[3] = 1 - va(f); return b; }), garras: cl(garras), fus, pinza: pre ? null : { abre } };
    E.coloca = () => { if (!pre) return X.pinzaEnMano(); X.manetaEnMano(); if (MA) ORD.forEach((i, j) => { if (t > TS[j] - 0.10 && t < TS[j] + SUE[j]) fus[i] = { saca: 0, M: MA.fusible(enMano(AM)) }; }); };
    return E;
  }, medir: X.fusB = { maneta, caida, pisa, CU: t => mono(t, CU), QUEDA, TS } };
}
