// EL HOMBRE PEGADO A LA CORRIENTE, en el tiempo: la ACTUACIÓN del electricista (electricista.js pone el cuerpo). TODO es función pura de t.   const M = await makeVictima(THREE, R, ctx) → { G, X, set(t, cam), ancla(n), camino(t) }
// Lo que cuenta (contrato 7.1): NO PUEDE SOLTARSE. Fotograma 0: colgado de su propia mano, le tiende la otra al joven · 1.er tirón: coge impulso hacia el cable y se tira hacia atrás con todo el cuerpo: el brazo se tensa y la mano no se abre · se la mira, no se lo cree
// · 2.º tirón: planta un pie hacia el cable, se agarra el antebrazo con la izquierda y tira con las dos: nada · se rinde y suplica · la ve llegar a ella; mira la maneta; se hunde cuando ella no puede · ve la mano del tercero: ¡no me toques! · el gancho le abraza
// · SUELTA: la mano se abre de golpe, el cuerpo sale, se mira la mano libre, aire · sentado: mueve los dedos; al pasar el dron, nos mira y levanta el pulgar.
// El tiempo del principio es el CUENTO c = S.cuento(t) (negativo al final del vídeo): así el último fotograma y el primero son el mismo. Cada gesto es una POSTURA que se SUMA a la de siempre (e.cu de electricista.js): { dx, dz, dy (m), gy, pel, tro, cab, hom (rad: inclina, gira, ladea), L: brazo izquierdo }.
import { cl, mx, sm } from './estado.js';
import { pega, tramo, on, GR, TAU } from './actor.js';
import { makeElectricista } from './electricista.js';

const Z3 = [0, 0, 0], BASE = { dx: 0, dz: 0, dy: 0, gy: 0, pel: Z3, tro: Z3, cab: Z3, hom: Z3, codo: Z3 };
const mezP = (a, b, k) => { const o = {}; for (const n in BASE) { const u = a[n] ?? BASE[n], v = b[n] ?? BASE[n]; o[n] = Array.isArray(u) ? u.map((x, i) => mx(x, v[i], k)) : mx(u, v, k); } return o; };
const mezC = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = mx(a[n] || 0, b[n] || 0, k); return o; };
// cómo se llega a una postura: e = con arranque y frenada · g = de golpe (sale fuerte y se pasa un poco) · c = cae (lento y luego deprisa)
const CURVA = { e: u => u * u * (3 - 2 * u), g: u => { const v = 1 - Math.pow(1 - Math.pow(u, 1.25), 3); return v + 0.10 * Math.sin(Math.PI * u) * u; }, c: u => u * u * (2.2 - 1.2 * u) };

// ================================================================ las posturas
const PO = {
  base: {},
  pide: { dx: 0.035, dz: 0.05, dy: -0.045, gy: 0.10, pel: [0.02, 0.05, 0.07], tro: [0.05, 0.14, 0.13], hom: [0, 0.02, 0.05], L: 'pide' },                                    // colgado de la mano, tendiéndole la otra al joven
  carga1: { dx: -0.11, dz: 0.0, dy: -0.10, gy: -0.12, pel: [0.08, 0, -0.06], tro: [0.20, -0.16, -0.16], cab: [0.05, 0, 0], hom: [0, 0.10, 0.10], codo: [0, 0.2, -0.5], L: 'recoge' },  // coge impulso: se mete hacia el cable
  tiron1: { dx: 0.24, dz: 0.11, dy: -0.135, gy: -0.06, pel: [-0.05, -0.04, 0.18], tro: [-0.12, -0.10, 0.30], cab: [-0.20, 0, -0.34], hom: [0, -0.06, -0.04], L: 'balan' },            // y se tira: la cadera se va, el hombro se queda
  flojo1: { dx: -0.045, dz: 0.02, dy: -0.055, gy: -0.10, pel: [0.02, 0, 0.02], tro: [0.20, -0.12, 0.04], cab: [0.06, 0, 0], hom: [0, 0.02, -0.06], L: 'mira' },                       // se afloja y se mira la mano
  carga2: { dx: -0.12, dz: 0.03, dy: -0.10, gy: -0.44, pel: [0.10, -0.06, -0.02], tro: [0.24, -0.36, -0.02], hom: [0, 0.05, 0.04], codo: [0.1, 0.1, -0.4], L: 'recoge' },            // las dos manos al brazo pegado
  tiron2: { dx: 0.26, dz: 0.10, dy: -0.125, gy: -0.40, pel: [-0.17, -0.05, 0.06], tro: [-0.26, -0.26, 0.10], cab: [-0.34, 0.26, -0.14], hom: [0, -0.04, -0.04], L: 'balan' },               // sentado hacia atrás, las piernas empujan
  rendido: { dx: 0.0, dz: 0.05, dy: -0.085, gy: -0.30, pel: [0.04, 0, 0], tro: [0.26, -0.22, 0.02], cab: [0.10, 0, 0], hom: [0, 0.02, -0.10], L: 'mira' },
  suplica: { dx: 0.02, dz: 0.06, dy: -0.050, gy: 0.12, pel: [0.02, 0.06, 0.05], tro: [0.08, 0.16, 0.09], hom: [0, 0.02, 0.02], L: 'pide' },
  aparta: { dx: 0.015, dz: -0.02, dy: -0.01, pel: [-0.02, 0, 0.02], tro: [-0.05, 0.03, 0.05], L: 'puno' },                                                                          // le deja sitio a la maneta
  hunde: { dx: 0.0, dz: 0.02, dy: -0.045, pel: [0.02, 0, 0], tro: [0.13, 0.02, 0.0], cab: [0.16, 0, 0.02], hom: [0, 0, -0.12], L: 'puno' },
  no: { dx: -0.05, dz: 0.0, dy: -0.030, gy: 0.04, pel: [0, 0, -0.03], tro: [-0.04, 0.06, -0.10], cab: [-0.03, 0, 0], hom: [0, 0, 0.06], L: 'para' },                                // se encoge lejos de la mano que viene
};
for (const n in PO) PO[n] = { ...BASE, ...PO[n] };
// ================================================================ las caras (se suman a la de agarrotado de electricista.js: aquí va ENTERA, y lo que no se nombra vale 0)
const CA = {
  pide: { abre: 0.30, dientes: 0.26, dolor: 1.6, cejas: 0.35, ojoAbre: 1.7, tension: 0.5, cuello: 0.20 },
  carga: { dientes: 0.22, cierra: 0.15, dolor: 0.8, ceno: 0.75, ojoAbre: 0.5, tension: 0.7, cuello: 0.20, eleva: 0.15 },
  fuerza: { dientes: 1, tension: 1, cuello: 0.42, entorna: 0.75, ceno: 0.95, dolor: 0.45, eleva: 0.45 },
  incredulo: { abre: 0.22, dolor: 0.9, cejas: 0.95, ojoAbre: 1.9, tension: 0.25, cuello: 0.08 },
  agota: { abre: 0.32, dientes: 0.22, dolor: 1.4, cejas: 0.2, entorna: 0.25, parpado: 0.12, tension: 0.4, cuello: 0.12 },
  susto: { dientes: 0.85, tension: 0.9, cuello: 0.30, ojoAbre: 2.0, dolor: 1.5, cejas: 0.4, eleva: 0.2 },
  teme: { abre: 0.12, dientes: 0.40, dolor: 1.5, cejas: 0.45, ojoAbre: 1.7, tension: 0.6, cuello: 0.18 },
  cierra: { dientes: 0.75, tension: 0.8, cuello: 0.25, parpado: 0.92, dolor: 1.3, ceno: 0.2, eleva: 0.25 },
  libre: { abre: 0.42, dientes: 0.20, cejas: 0.9, dolor: 0.7, ojoAbre: 1.8, tension: 0.1 },
  aire: { abre: 0.38, dientes: 0.26, dolor: 1.15, cejas: 0.35, ojoAbre: 0.55, cuello: 0.05 },
  descansa: { abre: 0.24, dolor: 0.85, cejas: 0.30, parpado: 0.16, sonrie: 0.15 },
  mano: { abre: 0.10, dolor: 0.75, cejas: 0.15, parpado: 0.22, entorna: 0.15 },
  sonrisa: { sonrie: 0.66, abre: 0.10, dolor: 0.80, cejas: 0.22, ojoAbre: 0.30, entorna: 0.12 },
};

export async function makeVictima(THREE, R, ctx) {
  const { S, SIT } = ctx, TB = S.TB, T = S.T, X = await makeElectricista(THREE, R, ctx), { C, PE, H, dir, manoCable } = X.dbg, V = (x, y, z) => new THREE.Vector3(x, y, z), E0 = SIT.ELECTRICISTA, MA = SIT.PELADO.p, G = X.G; G.name = 'victima';
  const [T1, T2] = TB.tirones;
  // ---------------------------------------------------------------- los instantes de cada gesto, todos colgados de TB (c: el cuento)
  const CARGA1 = T1 - 0.38, SE1 = T1 - 0.03, FLOJO1 = T1 + 0.34, CARGA2 = T2 - 0.46, SE2 = T2 - 0.03, FLOJO2 = T2 + 0.52, SUPLICA = Math.min(T2 + 1.05, TB.vetEntra - 0.55), LLEGA = TB.vetEntra + 0.30, PLANTA = TB.vetEntra + 0.42, VIENE = TB.compaEntra + 0.42 * (TB.toca - TB.compaEntra), HUNDE = Math.min(TB.rinde + 0.08, VIENE - 0.36), NO = TB.toca - 0.30, SALVO = TB.palmas + 0.10, ENTRA = TB.gancho[0], ABRAZA = TB.gancho[1], SU = TB.suelta;
  const LOOP0 = TB.vuelveE - T.end, PRUEBA = mx(LOOP0, 0, 0.42);                                                                      // al final del vídeo reaparece detrás de la hoja: un tironcito más y le tiende la mano al joven, que vuelve
  // [cuándo empieza, cuánto tarda, postura, cómo]
  const GESTOS = [[-99, 1, 'suplica'], [PRUEBA - 0.30, 0.28, 'carga1'], [PRUEBA, 0.26, 'tiron1', 'g'], [PRUEBA + 0.40, 0.5, 'pide'], [CARGA1, 0.32, 'carga1'], [SE1, 0.24, 'tiron1', 'g'], [FLOJO1, 0.28, 'flojo1'], [CARGA2, 0.42, 'carga2'], [SE2, 0.28, 'tiron2', 'g'], [FLOJO2, 0.46, 'rendido'], [SUPLICA, 0.68, 'suplica'], [PLANTA, 0.50, 'base'], [TB.busca[0] - 0.18, 0.30, 'aparta'], [HUNDE, 0.50, 'hunde'], [VIENE, 0.24, 'no', 'g'], [SALVO, 0.55, 'base']];
  const CARAS = [[-99, 1, 'pide'], [PRUEBA - 0.25, 0.2, 'carga'], [PRUEBA - 0.02, 0.10, 'fuerza'], [PRUEBA + 0.45, 0.3, 'pide'], [CARGA1 + 0.05, 0.22, 'carga'], [SE1, 0.09, 'fuerza'], [FLOJO1 + 0.04, 0.18, 'incredulo'], [CARGA2 + 0.05, 0.24, 'carga'], [SE2, 0.09, 'fuerza'], [FLOJO2 + 0.05, 0.34, 'agota'], [SUPLICA + 0.10, 0.30, 'pide'], [LLEGA, 0.26, 'teme'], [TB.busca[1] - 0.05, 0.3, 'susto'], [HUNDE + 0.04, 0.22, 'cierra'], [VIENE - 0.05, 0.12, 'susto'], [SALVO, 0.35, 'agota'], [ENTRA - 0.1, 0.25, 'teme'], [ABRAZA + 0.02, 0.2, 'pide'], [TB.tira - 0.05, 0.10, 'fuerza'], [SU + 0.02, 0.12, 'libre'], [SU + 0.48, 0.35, 'aire']];
  const pliega = (L, c, tabla, mezcla) => { let p = tabla[L[0][2]]; for (const [t0, d, n, w] of L.slice(1)) { if (c <= t0) break; p = mezcla(p, tabla[n], CURVA[w || 'e'](cl((c - t0) / d))); } return p; };
  // ---------------------------------------------------------------- el brazo izquierdo
  const B0 = { x: E0.x, z: E0.z, yaw: E0.yaw * GR }, tiem = (c, s, m) => X.dbg.tem(c, s) * m;
  // el antebrazo derecho, agarrado por la izquierda desde arriba: hay que poner antes el derecho (el cuerpo mueve primero el izquierdo)
  const HR = Object.keys(X.P.bone).filter(n => /^(clavicle|shoulder01|upperarm0\d|lowerarm0\d|wrist|finger\d-\d)\.R$/.test(n)), limpia = P => { for (const n of HR) P.bone[n].quaternion.identity(); };
  const coge = e => (P, s) => { limpia(P); manoCable(e)(P); const a = P._local('lowerarm01.R'), b = P._local('wrist.R'); limpia(P); const u = b.clone().sub(a).normalize(), Q = P._qCuerpo('spine01'), up = V(0, 1, 0).addScaledVector(u, -u.y).normalize(), ad = V(0, 0, 0).crossVectors(up, u).normalize(); if (ad.dot(V(0, 0, 1).applyQuaternion(Q)) < 0) ad.negate();
    const c = a.clone().lerp(b, 0.52).addScaledVector(up, 0.030).addScaledVector(ad, 0.012); H.en({ c, dir: u.clone().multiplyScalar(0.42).addScaledVector(ad, -0.95).addScaledVector(up, -0.12), pal: up.clone().negate().addScaledVector(ad, -0.25), codo: V(0.75, -0.75, 0.35), puno: 0.60, hombro: [0, -0.22, 0.10], tope: 0.85 })(P, s); };
  const BR = c => ({
    puno: null,
    pide: dir([0.74, -0.46 + tiem(c, 31, 0.012), 0.42], [0.80, 0.16 + tiem(c, 32, 0.02), 0.56], [0.72, 0.42, 0.55], [0.10, -0.80, 0.58], 0.14, [0, -0.10, 0.20]),                          // la mano abierta hacia el joven: ¡ayúdame!
    recoge: dir([0.42, -0.86, 0.12], [-0.10, -0.10, 0.98], [-0.25, 0.10, 0.96], [-0.85, -0.45, -0.1], 0.80, [0, 0, 0.12]),
    balan: dir([0.90, -0.16 + tiem(c, 33, 0.02), -0.24], [0.66, 0.70, 0.18], [0.45, 0.86, 0.22], [-0.45, 0.05, 0.88], 0.82, [0, 0.10, 0.22]),                                              // el puño fuera, de contrapeso
    mira: dir([0.40, -0.84, 0.36], [-0.30, 0.42, 0.86], [-0.42, 0.55, 0.72], [-0.55, 0.75, -0.20], 0.24, [0, 0, 0.06]),
    para: dir([0.40, -0.90, 0.02 + tiem(c, 34, 0.013)], [-0.04, 0.66, 0.74], [0.22, 0.90, 0.36], [0.90, -0.12, 0.20], 0.10, [0, 0.02, 0.24]),                                               // la palma, en alto: ¡no!
    coge: coge(ECU),
  });
  const ECU = {};                                                                                         // el estado que se pinta ahora: «coge» necesita saber dónde está el brazo derecho
  const brazoL = c => { const F = BR(c), o = []; let n0 = 'puno'; const ca = X.dbg.puno; for (const [t0, d, n, w] of GESTOS) { const m = PO[n].L || 'puno', u = c - 0.03; if (u <= t0) break; if (m === n0) continue; const k = t0 < -50 ? 1 : CURVA[w || 'e'](cl((u - t0) / Math.max(0.34, d))); o.push([k, F[m] || ca(c)]); n0 = m; } return o; };
  // ---------------------------------------------------------------- los pies: abiertos para tirar; el derecho se planta hacia el cable en el segundo tirón; antes de que ella llegue, a su sitio
  const pie = (la, de, gy, ab = -0.05) => ({ ...C.pie(B0, la, de, gy), ab }), PIES = { L: { base: pie(0.205, 0.05, 0.24), ancho: pie(0.315, 0.09, 0.34, -0.02), atras: pie(0.300, 0.16, 0.10, -0.02) }, R: { base: pie(-0.125, -0.02, -0.20), cable: pie(-0.285, 0.05, -0.45, 0.0) } };
  const PASOS = { L: [['ancho'], [T2 - 0.30, 0.22, 'atras'], [SUPLICA + 0.05, 0.28, 'ancho'], [PLANTA + 0.02, 0.28, 'base']], R: [['base'], [CARGA2 + 0.02, 0.26, 'cable'], [SUPLICA + 0.24, 0.30, 'base']] };
  const pisa = (c, s) => { let a = PIES[s][PASOS[s][0][0]]; for (const [t0, d, n] of PASOS[s].slice(1)) { const k = cl((c - t0) / d); if (k <= 0) break; const b = PIES[s][n]; if (k < 1) return C.paso(a, b, k, 0.055); a = b; } return a; };
  // ---------------------------------------------------------------- a quién mira (los demás aún no están puestos en este fotograma: salen de estado.js)
  const cabN = t => { const n = S.nov(t), B = SIT.BANQUETA, w = t < TB.entraN[0] ? 1 : sm(TB.pon, T.end - 0.05, t); return [mx(n.x, B.x + 0.22 * (1 - (t > TB.pon ? 0 : n.alto)), w), 1.70 + B.alto * n.alto, mx(n.z, B.z, w)]; }, cabV = t => { const v = S.vet(t); return [v.x, 1.60, v.z]; }, cabC = t => { const q = S.compa(t); return [q.x, 1.68, q.z]; }, manoC = t => { const q = S.compa(t); return [q.x - 0.44, 1.42, q.z - 0.02]; };
  const Q = { nov: cabN, mano: () => MA, vet: cabV, compa: cabC, manoC, bajo: () => [-0.78, 0.98, 0.40], alto: () => [-0.78, 1.60, 0.46], suelo: () => [-0.55, 0.2, 1.0], gancho: () => [0.06, 0.96, 0.62], aire: () => [0.62, 1.62, 3.2], libre: () => X.ancla('manoR') };
  const MIRAS = [[-99, 'nov', 0.3], [PRUEBA - 0.32, 'mano', 0.18], [PRUEBA + 0.42, 'nov', 0.28], [CARGA1 - 0.05, 'mano', 0.17], [FLOJO1 + 0.52, 'nov', 0.20], [CARGA2 + 0.06, 'mano', 0.20], [SUPLICA - 0.12, 'nov', 0.30], [LLEGA, 'vet', 0.26], [TB.busca[0] - 0.06, 'bajo', 0.22], [TB.busca[1] - 0.06, 'alto', 0.20], [TB.rinde - 0.02, 'vet', 0.18], [HUNDE + 0.10, 'suelo', 0.30], [VIENE - 0.10, 'compa', 0.20], [TB.toca - 0.16, 'manoC', 0.14], [TB.toca + 0.62, 'compa', 0.20], [TB.linea[0] + 0.55, 'manoC', 0.24], [TB.linea[1] - 0.35, 'compa', 0.24], [TB.palmas + 0.35, 'nov', 0.30], [ENTRA - 0.12, 'gancho', 0.24], [ABRAZA + 0.03, 'nov', 0.20], [TB.tira - 0.10, 'mano', 0.14], [SU + 0.40, 'aire', 0.36]];
  if (FLOJO1 + 0.52 > CARGA2 - 0.02) MIRAS.splice(MIRAS.findIndex(m => m[0] === FLOJO1 + 0.52), 1);                               // entre los dos tirones, si no cabe mirar al joven, sigue con la mano
  for (const L of [GESTOS, CARAS, MIRAS]) L.sort((a, b) => a[0] - b[0]);                                                            // si la voz corre, el orden manda
  // parpadeos: pocos, y con la mirada que cambia
  const PARP = [PRUEBA + 0.46, FLOJO1 + 0.18, SUPLICA + 0.02, LLEGA + 0.02, TB.busca[0] + 0.28, TB.toca + 0.66, SALVO + 0.30, ENTRA + 0.30, SU + 0.42], parp = c => PARP.reduce((a, p) => Math.max(a, Math.exp(-(((c - p) / 0.045) ** 2))), 0);
  const lucha = c => [[PRUEBA, 0.32], [T1, 0.30], [T2, 0.50]].reduce((a, [q, d]) => a + sm(q + 0.08, q + 0.18, c) * (1 - sm(q + d - 0.06, q + d + 0.10, c)), 0), respira = c => 0.5 + 0.5 * Math.sin(TAU * 1.35 * c + 0.8);        // jadea: 1,35 veces por segundo

  let ult = {};
  function set(t, cam) {
    const s = S.victima(t), c = S.cuento(t), e = { ...s, casco: s.pose === 'sentado' ? false : undefined };
    if (c !== null) {
      e.t = c; const g = pliega(GESTOS, c, PO, mezP), f = pliega(CARAS, c, CA, mezC), lu = lucha(c), ja = respira(c), quieto = 1 - lu, agarrado = s.pose === 'agarrotado';
      // lo vivo encima de la postura: jadea; en el tirón, tres sacudidas de rabia; al soltarse la hoja del gancho en el talle, un respingo
      const sa = lu * Math.sin(TAU * 4.3 * (c - T1)), hu = pega(c, ABRAZA - 0.04, 0.12, 0.05) - 0.6 * pega(c, ABRAZA + 0.10, 0.14, 0.08), ne = c > NO && c < NO + 1.3 ? Math.sin(TAU * 2.3 * (c - NO)) * tramo(c, NO, NO + 0.85, 0.12, 0.3) : 0, ti = tramo(c, HUNDE + 0.25, HUNDE + 0.5, 0.15, 0.2) * Math.sin(TAU * 1.6 * (c - HUNDE));
      const cu = { ...g, dx: g.dx + 0.018 * sa, dy: g.dy - 0.010 * sa + 0.004 * ja * quieto - 0.050 * sm(TB.tira - 0.14, SU, c) * (c < 0 ? 0 : 1 - (agarrado ? 0 : sm(0.3, 0.8, s.k))), tro: [g.tro[0] - 0.030 * ja * quieto, g.tro[1] + 0.035 * sa, g.tro[2] + 0.030 * sa + 0.05 * hu], pel: [g.pel[0], g.pel[1], g.pel[2] + 0.03 * hu], cab: [g.cab[0] + 0.05 * sa + 0.018 * ja * quieto, g.cab[1] + 0.20 * ne + 0.07 * ti, g.cab[2] + 0.05 * sa], hom: [g.hom[0], g.hom[1], g.hom[2] + 0.05 * ja * quieto] };
      cu.pies = { L: pisa(c, 'L'), R: pisa(c, 'R') }; e.cu = cu; e.tira = agarrado ? (t < TB.vuelveE && c > 0 ? sm(TB.tira, SU, t) : 0) : s.tira; e.tiembla = s.tiembla * (0.75 + 0.75 * Math.min(1, lu)); ECU.mano = undefined; ECU.t = c; ECU.cu = cu; cu.L = brazoL(c);
      e.miras = MIRAS.map(([t0, n, d]) => { const p = Q[n](t); return [t0, p, d, n === 'nov' ? [p[0] - 0.55, p[1] - 0.05, p[2] + 0.85] : p]; }); e.cuello = 0.92;      // [cuándo, los ojos, tarda, la cabeza]: al joven le mira con la cabeza a tres cuartos, para que se le vea la cara
      const pa = Math.max(f.parpado || 0, parp(c)); f.parpado = pa; f.ojoAbre = (f.ojoAbre || 0) * (1 - pa); f.entorna = (f.entorna || 0) * (1 - pa); f.abre = (f.abre || 0) * (1 + 0.22 * (ja - 0.5) * 2 * quieto); f.dientes = (f.dientes || 0) + 0.05 * tiem(c, 22, 1) * (f.tension || 0); f.eleva = (f.eleva || 0) + 0.10 * tiem(c, 21, 1) * (f.tension || 0);
      e.cara = { ...CERO, ...f };
    } else {
      // sentado, a salvo: los dedos; cuando el dron pasa (camino de la casa, y de vuelta), nos mira y el pulgar
      e.t = t; e.k = sm(TB.ventana - 0.95, TB.ventana - 0.12, t); const PA = TB.ventana - 0.62, VU = TB.vuelve + 0.02, ME = TB.ventana + 0.62, k = Math.max(tramo(t, PA, ME, 0.30, 0.3), sm(VU, VU + 0.2, t)), ca = cam ? cam.position.toArray() : [1.5, 1.7, 5.4], dd = () => [e.x - 0.42, 0.46, e.z + 0.55], tre = [2.88, 0.95, 1.16];
      e.miras = [[-9, dd(), 0.3], [TB.niega, tre, 0.4], [TB.niega + 1.6, dd(), 0.4], [PA, ca, 0.32], [ME, dd(), 0.4], [VU, ca, 0.25]]; e.cuello = 1;
      const pa = [PA + 0.02, VU - 0.02].reduce((a, p) => Math.max(a, Math.exp(-(((t - p) / 0.05) ** 2))), 0), f = mezC(mezC(CA.descansa, CA.mano, tramo(t, TB.cambioE + 1, PA - 0.2, 0.5, 0.3)), CA.sonrisa, k); f.parpado = Math.max(f.parpado || 0, pa); e.cara = { ...CERO, ...f };
    }
    if (window.VIC) Object.assign(e, typeof window.VIC === 'function' ? window.VIC(t, e) : window.VIC); ult = e; X.pon(e); return e;
  }
  const CERO = {}; for (const n of X.CARA.nom) CERO[n] = 0;
  const ancla = n => (n === 'cintura' ? X.cintura.p : X.ancla(n)), camino = () => X.camino(); set(0, null);
  return { G, X, P: X.P, set, ancla, camino, tri: X.tri, get cintura() { return X.cintura; }, TI: { GESTOS, MIRAS, CARAS, PASOS }, get e() { return ult; } };
}
