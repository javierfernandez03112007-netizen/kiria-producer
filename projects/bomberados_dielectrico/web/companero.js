// EL TERCERO en el tiempo (sin guantes: ese es el peligro). El cuerpo, en companero_persona.js; aquí, LO QUE HACE. Todo su papel es una mano que quiere ayudar y casi le mata (PLAN_ESCENA.md, 7.2).
//   const K = await makeCompanero(THREE, R, ctx) → { G, set(t, cam), ancla('cara' | 'mano' | 'manoL' | 'manoR' | 'hombroL' | 'hombroR' | 'pecho'), camino(t) → { brazo, tronco, L, R } }      (valen para el último set)
//   corre    (compaEntra → toca): a la carrera por delante de la banqueta y por el hueco; el brazo derecho sale antes de llegar
//   alarga   (toca → palmas): el joven le engancha el hombro izquierdo: el cuerpo sale despedido hacia atrás y la mano se queda en el aire, a dos palmos · le mira · sigue con los ojos la discontinua: el brazo, el pecho, los pies
//   palmas   (palmas → suelta): retira la mano de golpe, las palmas a la vista, medio paso atrás; y espera, pendiente del gancho, por detrás de la pértiga
//   recibe   (suelta → cambioE): lo coge por las axilas, el peso le dobla las rodillas, y mete el hombro derecho debajo del brazo del hombre
//   cuida    (cambioE → vuelveE): rodilla en tierra junto al sentado, la mano en su hombro; levanta la vista cuando pasa el dron
// Función PURA de t. Los márgenes, con nombre, en «LOS TIEMPOS».
import { makeTercero } from './companero_persona.js';
import { parpadeo, saltitos } from './persona.js';
import { toma } from './camara.js';
import { hz, kf } from './estado.js';
import { cl, mx, sm, GR, TAU, on, pega, tramo } from './actor.js';

export async function makeCompanero(THREE, R, ctx) {
  const { S, SIT, M, KEYS } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), v3 = a => V(a[0], a[1], a[2]), Q4 = THREE.Quaternion;
  const B = await makeTercero(THREE, R);
  const { P, C, CARA, yCad, kH } = B, H = B.H, sg = s => (s === 'L' ? 1 : -1), CO = SIT.COMPA, n3 = (x, y, z) => V(x, y, z).normalize();

  // ================================================================ LOS TIEMPOS (todo cuelga de TB)
  const T0 = TB.toca, CORTE = T0 - 0.36, SALE_BRAZO = T0 - 0.74, TIRON = T0 + 0.03;                                                            // SACUDE: su segundo «¡NO!», con dos sacudidas (novato_rescate.js, NO2) · CORTE: de la carrera (C.marcha) a los pasos contados · SALE_BRAZO: la mano se adelanta · TIRON: el joven le engancha
  const L0 = TB.linea[0], DL = TB.linea[1] - L0, SACUDE = Math.max(L0 + 0.12, (TB.sujeta || T0) + 0.60), MIRA_JOVEN = TIRON + 0.13, MIRA_BRAZO = Math.max(MIRA_JOVEN + 0.30, L0 + 0.08), PASO_L = Math.max(0.25, (TB.linea[1] - MIRA_BRAZO) / 3), MIRA_PECHO = MIRA_BRAZO + PASO_L, MIRA_PIES = MIRA_PECHO + 0.75 * PASO_L, MIRA_EL = TB.linea[1] + 0.02;
  const PA = TB.palmas, G0 = TB.gancho[0], G1 = TB.gancho[1], TI = TB.tira, SU = TB.suelta, COGE = SU + 0.36, CARGA = SU + 0.34, FIN = TB.cambioE;      // COGE: las manos ya en el hombre · CARGA: el peso
  const DRON1 = TB.ventana - 0.42, DRON1F = TB.ventana + 0.40, DRON2 = TB.vuelve - 0.10;                                                         // el dron pasa por delante, a la ida y a la vuelta

  // ================================================================ EL CAMINO: el de S.compa hasta el hueco; ahí se mete por la izquierda de la pértiga del joven (que está de pie en [0,655, 0,549]) y llega de frente al hombre
  const ruta = [[T0 - 1.75, 4.05, 2.02]]; for (const d of [1.42, 1.26, 1.10, 0.94, 0.80, 0.70]) { const s = S.compa(T0 - d + 1e-4); ruta.push([T0 - d, s.x, s.z]); } ruta.push([T0 - 0.60, 0.500, 1.120], [T0 - 0.48, 0.420, 0.900], [T0 - 0.34, 0.435, 0.690], [T0 - 0.20, 0.500, 0.530], [T0 + 0.10, 0.60, 0.32], [T0 + 0.50, 0.66, -0.20]);
  const KM = C.camino(ruta, P.info.H, { paso: 0.86 }), marcha = t => C.marcha(P, KM, t), curva = t => { const a = KM.en(t - 0.06), b = KM.en(t + 0.06); let d = b.ru - a.ru; d = Math.atan2(Math.sin(d), Math.cos(d)); return d / 0.12 * KM.en(t).v / 9.81; };      // tangente del ángulo al que hay que echarse
  const qC = marcha(CORTE);
  // las pisadas contadas: [cuándo, cuánto dura, pie, adónde, altura]. { x, z, yaw (grados) }
  const pi = (x, z, y, ab = 0) => ({ x, z, yaw: y * GR, th: 0, alza: 0, ab, holg: 0 });
  const PASOS = [
    [T0 - 0.33, 0.21, 'R', pi(0.450, 0.300, 252), 0.10], [T0 - 0.17, 0.17, 'L', pi(0.660, 0.520, 242), 0.07],                                  // se planta: el derecho, por delante, hacia el hombre
    [TIRON + 0.03, 0.17, 'L', pi(0.900, 0.375, 292), 0.05], [TIRON + 0.20, 0.15, 'R', pi(0.555, 0.165, 266), 0.030],                           // el tirón: el izquierdo cae atrás para no irse al suelo; el derecho arrastra
    [PA + 0.10, 0.22, 'R', pi(0.530, -0.010, 270), 0.045], [PA + 0.36, 0.22, 'L', pi(0.730, 0.255, 298), 0.030],                                // palmas: medio paso atrás
    [G0 + 0.05, 0.30, 'R', pi(0.560, -0.025, 262), 0.030],
    [TI - 0.16, 0.22, 'L', pi(0.890, 0.310, 288), 0.035], [SU + 0.06, 0.17, 'L', pi(1.060, 0.270, 290), 0.045],                               // abre la base; el hombre se le viene encima y el brazo le pasa por delante: un paso atrás
    [CARGA + 0.05, 0.19, 'R', pi(0.655, 0.045, 264), 0.045], [CARGA + 0.42, 0.22, 'L', pi(1.040, 0.320, 290), 0.028] ];                       // y mete el derecho por debajo para aguantar el peso
  const pisa = (t, s) => { let a = qC.pies[s]; for (const [t0, d, z, f, h] of PASOS) { if (z !== s) continue; const k = (t - t0) / d; if (k <= 0) break; if (k < 1) { const p = C.paso(a, f, k, h); return p; } a = f; } return a; };
  // la cadera: [x, z, rumbo (grados, corridos: 180 al cuadro, 270 al hombre, 300 al hombre y a nosotros)]
  const c0 = marcha(CORTE - 0.05), gd = q => { let y = q.yaw / GR; while (y < 90) y += 360; while (y > 330) y -= 360; return y; };
  const RAIZ = [[CORTE - 0.05, [c0.x, c0.z, gd(c0) + 38]], [CORTE, [qC.x, qC.z, gd(qC) + 38]], [T0 - 0.20, [0.455, 0.525, 238]], [T0 - 0.05, [0.570, 0.395, 256]], [TIRON + 0.01, [0.605, 0.375, 260]], [TIRON + 0.18, [0.760, 0.280, 282]], [TIRON + 0.36, [0.765, 0.245, 283]], [TIRON + 0.62, [0.700, 0.238, 281]], [PA - 0.20, [0.690, 0.238, 280]], [PA + 0.02, [0.685, 0.232, 280]], [PA + 0.30, [0.650, 0.150, 296]], [PA + 0.62, [0.635, 0.105, 300]], [PA + 1.20, [0.635, 0.095, 296]],
    [G0 - 0.30, [0.635, 0.085, 289]], [G0 + 0.40, [0.630, 0.075, 288]], [TI - 0.20, [0.630, 0.075, 286]], [SU - 0.02, [0.700, 0.120, 280]], [SU + 0.18, [0.945, 0.222, 275]], [CARGA, [0.965, 0.222, 274]], [CARGA + 0.26, [0.885, 0.205, 274]], [CARGA + 0.50, [0.872, 0.215, 274]], [CARGA + 0.80, [0.880, 0.217, 275]], [FIN + 0.2, [0.880, 0.217, 275]]];
  const raiz = t => { const [x, z, y] = hz(t, RAIZ); return { x, z, yaw: y * GR }; };

  // ================================================================ adónde mira
  const vic = n => { const a = M.victima && M.victima.ancla && M.victima.ancla(n); return a ? v3(a) : null; }, HOMBRE = V(SIT.ELECTRICISTA.x - 0.01, 1.62, SIT.ELECTRICISTA.z + 0.05), jo = S.nov(T0 + 0.3), JOVEN = V(jo.x - 0.17, 1.72, jo.z - 0.09), CINT = V(-0.36, 1.04, 0.20);
  const PALMA = V(0.200, 1.445, 0.184);                                                                                                           // donde se queda la mano: a 0,35 m del hombro del hombre
  const enMundo = (b, l, a, d) => { const [x, z] = C.del(b, l, d); return V(x, a, z); };

  // ================================================================ brazos
  const deCuerpo = (l, a, d) => P => P._local('spine01').add(V(l, a, d).multiplyScalar(kH).applyQuaternion(P._qCuerpo('spine01').slerp(new Q4(), 0.4)));
  const suelto = (ab = 0.20, fl = 0.35, pu = 0.32) => H.dirs({ ua: [ab, -1, 0.04], la: [0.10, -1, fl], dir: [0.02, -1, fl * 0.8], pal: [-0.9, 0, -0.35], puno: pu });
  const tensa = H.dirs({ ua: [0.42, -1, -0.10], la: [0.16, -0.62, 0.78], dir: [0.02, -0.35, 0.95], pal: [-0.55, -0.80, 0.1], puno: 0.22, hombro: [0, 0.22, 0.20] });            // la izquierda, mientras le sujetan ese hombro
  const mano = (w, o) => H.en({ c: typeof w === 'function' ? w : () => B.aB(w), ...o });
  const palmas = (a, ab, d, pu) => (P, s) => { const g = sg(s); H.en({ c: deCuerpo(ab * g, a, d), dir: V(0.12 * g, 1, 0.30), pal: V(0.50, -0.28, 0.85), codo: V(0.70 * g, -1, 0.05), puno: pu, tope: 0.80, hombro: [0, 0, 0.10] })(P, s); };
  const listas = (a, ab, d, pu = 0.18, co = 0.80) => (P, s) => { const g = sg(s); H.en({ c: deCuerpo(ab * g, a, d), dir: V(-0.10 * g, 0.42, 0.90), pal: V(-0.62 * g, 0.35, 0.70), codo: V(co * g, -1, -0.25), puno: pu, tope: 0.75, hombro: [0, -0.04, 0.04] })(P, s); };
  // el hombre, para cogerlo: su izquierda, arriba y delante, y el centro entre los dos hombros
  const cuerpoDe = () => { const a = vic('hombroL') || V(0.429, 1.283, 0.14), b = vic('hombroR') || V(0.082, 1.341, 0.276), c = vic('cintura') || V(0.045, 1.0, 0.255), m = a.clone().add(b).multiplyScalar(0.5), iz = a.clone().sub(b).normalize(), ar = m.clone().sub(c); ar.addScaledVector(iz, -ar.dot(iz)).normalize(); const de = V(0, 0, 0).crossVectors(iz, ar).normalize(); return { m, iz, ar, de, en: (l, u, d) => m.clone().addScaledVector(iz, l).addScaledVector(ar, u).addScaledVector(de, d) }; };

  // ================================================================ LA POSTURA
  let AN = null;                                                                                                                                 // el hombre, en este fotograma
  function dePie(t) {
    const b = raiz(t), re = Math.sin(t * TAU * 0.30), hold = tramo(t, TIRON + 0.12, PA - 0.04, 0.2, 0.06), jad = Math.sin(t * TAU * 0.85), tie = hold * Math.sin(t * TAU * 7.1) * (0.7 + 0.3 * Math.sin(t * 5.1));
    const esp = sm(PA + 0.6, PA + 1.2, t) * (1 - sm(TI - 0.2, TI, t)), pe = esp * kf(t, [[G0 - 0.9, -1], [G0 - 0.1, 0.7], [G0 + 0.55, -0.5], [TI - 0.1, 0.4]]);
    // el latigazo: lo que el cuerpo sigue hacia delante, la vuelta y el rebote
    const u = t - TIRON, lat = u < 0 ? 0 : Math.exp(-u / 0.22) * Math.sin(TAU * u / 0.56), ade = sm(T0 - 0.42, T0 - 0.02, t) * (1 - sm(TIRON + 0.01, TIRON + 0.18, t));
    const car = sm(CARGA - 0.10, CARGA + 0.16, t), cede = pega(t, CARGA, 0.22, 0.16), ab = sm(TI - 0.10, SU + 0.12, t), hu = sm(SU + 0.02, SU + 0.18, t) * (1 - sm(CARGA - 0.01, CARGA + 0.24, t)), sac = pega(t, SACUDE + 0.07, 0.10, 0.05) - 0.8 * pega(t, SACUDE + 0.21, 0.10, 0.05) + 0.7 * pega(t, SACUDE + 0.35, 0.12, 0.05), enc = tramo(t, SACUDE - 0.14, SACUDE + 0.42, 0.13, 0.3), agr = sm(PA - 0.02, PA + 0.10, t) * (1 - sm(PA + 0.35, PA + 0.9, t));
    // enc: el grito en la oreja le hace encogerse (y saca la cabeza de debajo del codo del joven)
    const lee = tramo(t, MIRA_BRAZO, MIRA_EL, 0.3, 0.25), pies = tramo(t, MIRA_PIES, MIRA_EL, 0.25, 0.2);
    const q = { ...b, y: yCad - 0.040 - 0.020 * ade - 0.020 * lat - 0.022 * hold - 0.020 * agr - 0.040 * esp - 0.030 * enc - 0.070 * ab - 0.030 * hu - 0.045 * car - 0.040 * cede + 0.003 * re, x: b.x + 0.012 * pe * Math.cos(b.yaw), z: b.z - 0.012 * pe * Math.sin(b.yaw),
      pel: [0.04 + 0.05 * ade - 0.10 * hold - 0.04 * lat + 0.05 * ab - 0.06 * car, 0, 0.025 * pe + 0.03 * hold],
      tro: [0.05 + 0.16 * ade - 0.40 * lat - 0.02 * hold + 0.03 * lee + 0.02 * pies + 0.05 * esp + 0.010 * re + 0.012 * jad * hold - 0.05 * agr + 0.16 * ab - 0.44 * hu - 0.06 * car + 0.05 * cede + 0.13 * enc - 0.06 * sac, 0.16 * ade - 0.02 * hold + 0.10 * lat + 0.02 * pe - 0.04 * ab + 0.07 * sac, 0.05 * hold - 0.03 * pe + 0.004 * tie - 0.06 * car - 0.10 * hu],
      cab: [0.10 * enc + 0.07 * sac + 0.12 * hu + 0.30 * Math.max(0, lat) - 0.16 * Math.max(0, -lat) + 0.06 * lee - 0.04 * agr + 0.05 * pega(t, MIRA_JOVEN + 0.24, 0.16, 0.1), 0.02 * on(t, 3, 0.3), 0.06 * hold - 0.10 * tramo(t, MIRA_JOVEN, MIRA_BRAZO, 0.2, 0.2) + 0.03 * pe - 0.14 * hu], pies: { L: pisa(t, 'L'), R: pisa(t, 'R') }, rods: [] };
    const cara = AN ? AN.cara : HOMBRE, cin = AN ? AN.cin : CINT;
    q.mira = [[-9, HOMBRE], [MIRA_JOVEN, JOVEN, 0.26], [MIRA_BRAZO, V(0.40, 1.36, 0.22), 0.28], [MIRA_PECHO, enMundo(raiz(PA - 0.3), 0.04, 1.02, 0.40), 0.26], [MIRA_PIES, enMundo(raiz(PA - 0.3), 0.02, 0.02, 0.42), 0.26], [MIRA_EL, HOMBRE, 0.26], [PA + 0.50, JOVEN, 0.30], [PA + 1.05, HOMBRE, 0.34], [G0 - 0.45, HOMBRE, 0.3], [G0 + 0.10, cin, 0.30], [G1 + 0.02, JOVEN, 0.26], [TI - 0.02, cara, 0.22]];
    q.lat = lat; q.hold = hold; q.lee = lee; q.ade = ade; q.ab = ab; q.car = car; q.esp = esp; q.agr = agr; return q;
  }
  // la mano que va hacia el hombro del hombre: en el mundo, para que se quede clavada en el aire mientras el cuerpo da el latigazo
  const VA = [[SALE_BRAZO, [0.58, 1.26, 0.98]], [T0 - 0.52, [0.30, 1.37, 0.62]], [T0 - 0.30, [0.275, 1.43, 0.37]], [T0 - 0.08, [0.215, 1.460, 0.215]], [TIRON + 0.02, [0.180, 1.462, 0.190]], [TIRON + 0.16, [0.222, 1.478, 0.196]], [TIRON + 0.34, [0.176, 1.440, 0.174]], [TIRON + 0.56, [0.184, 1.448, 0.178]], [PA - 0.30, [0.182, 1.442, 0.177]], [PA + 0.02, [0.178, 1.438, 0.178]]];
  function brazos(t, q, base) {
    const tm = q.hold * (0.6 + 0.4 * Math.sin(t * 3.1)), fino = V(0.0022 * Math.sin(t * TAU * 8.3), 0.0030 * Math.sin(t * TAU * 6.7 + 1), 0.0020 * Math.sin(t * TAU * 9.1 + 2)).multiplyScalar(tm), w = v3(hz(t, VA)).add(fino), kv = sm(SALE_BRAZO, T0 - 0.34, t), kp = sm(PA - 0.01, PA + 0.15, t), kpL = sm(PA + 0.03, PA + 0.22, t), ke = sm(PA + 0.75, PA + 1.35, t), kL = sm(T0 - 0.24, T0 + 0.02, t), ka = sm(TI - 0.12, SU + 0.08, t), kg = sm(SU + 0.16, COGE, t), kgL = sm(SU + 0.18, COGE + 0.03, t);
    const br = 0.012 * on(t, 6, 0.3), R1 = base ? base.R.slice() : [[1, suelto()]], Ll = base ? base.L.slice() : [[1, suelto()]];
    if (kv > 0 && kp < 1) R1.push([kv, mano(w, { dir: () => B.aB(V(w.x - 0.40, w.y + 0.055, w.z - 0.03)).sub(B.aB(w)), pal: V(-0.02, -0.92, 0.35), codo: V(-0.55, -1, -0.20), puno: 0.10 + 0.05 * Math.sin(t * 9) * q.hold, tope: 0.62, hombro: [0, -0.10, 0.06] })]);
    if (kL > 0) Ll.push([kL, tensa]);
    if (kp > 0) R1.push([kp, palmas(0.030 + br, 0.215, 0.30, 0.06)]); if (kpL > 0) Ll.push([kpL, palmas(0.005 - br, 0.225, 0.285, 0.08)]);
    if (ke > 0) { R1.push([ke, listas(-0.225 + br, 0.165, 0.31)]); Ll.push([ke, listas(-0.245 - br, 0.150, 0.30, 0.24, 0.35)]); }
    if (ka > 0) { R1.push([ka, listas(-0.13, 0.27, 0.40, 0.10)]); Ll.push([ka, listas(-0.17, 0.15, 0.43, 0.10, 0.10)]); }
    if (kg > 0 && AN) { const K = AN.K, mete = 1 - sm(COGE - 0.10, COGE + 0.22, t), a = K.en(0.03 + 0.10 * mete, -0.17, -0.164), c = K.en(0.115 + 0.07 * mete, -0.250, 0.160);
      R1.push([kg, mano(a, { dir: () => B.aB(a.clone().addScaledVector(K.iz, -0.9).addScaledVector(K.ar, 0.25)).sub(B.aB(a)), pal: () => B.aB(a.clone().add(K.de)).sub(B.aB(a)), codo: V(-0.55, -1, 0.05), puno: 0.20, tope: 0.80, hombro: [0, -0.22, -0.02] })]);
      Ll.push([kgL, mano(c, { dir: () => B.aB(c.clone().addScaledVector(K.iz, -0.8).addScaledVector(K.ar, 0.35)).sub(B.aB(c)), pal: () => B.aB(c.clone().addScaledVector(K.de, -1)).sub(B.aB(c)), codo: V(0.45, -1, 0.05), puno: 0.22, tope: 0.80, hombro: [0, -0.20, 0.0] })]); }
    q.R = R1; q.L = Ll; return q;
  }
  function corre(t) {
    const m = marcha(t), k = sm(CORTE - 0.16, CORTE + 0.02, t), l = cl(-Math.atan(curva(t)), -0.35, 0.35) * 0.62;                                 // en la curva se echa hacia dentro
    const o = dePie(Math.max(t, CORTE)), q = { ...m, yaw: m.yaw + 38 * GR * sm(T0 - 0.86, T0 - 0.46, t), pel: [m.pel[0] + 0.03, m.pel[1], m.pel[2] + 0.55 * l], tro: [m.tro[0] + 0.05, m.tro[1] + 0.12 * sm(SALE_BRAZO, CORTE, t), m.tro[2] + 0.45 * l], cab: [m.cab[0], m.cab[1], -0.5 * l], mira: o.mira };
    for (const n of ['pel', 'tro', 'cab']) q[n] = q[n].map((v, i) => mx(v, o[n][i], k)); q.y = mx(m.y, o.y, k); Object.assign(q, { lat: 0, hold: 0, lee: 0, ade: o.ade * k, ab: 0, car: 0, esp: 0, agr: 0 }); return q;
  }
  function cuida(t) {
    const b = { x: CO.sentado.x, z: CO.sentado.z, yaw: CO.sentado.yaw * GR }, re = Math.sin(t * TAU * 0.27), w = on(t, 4, 0.15), d1 = tramo(t, DRON1, DRON1F, 0.30, 0.35), d2 = sm(DRON2, DRON2 + 0.30, t), dr = Math.max(d1, d2), cam = v3(toma(KEYS, t).p), cara = AN ? AN.cara : V(2.33, 0.75, 1.66), hL = AN ? AN.hL : V(2.50, 0.55, 1.48);
    const A = C.arrodilla(P, 'R', b, -0.085, 0.10, 0.10), tL = C.pie(b, 0.215, 0.26, 0.62), pa = V(hL.x + 0.035, hL.y + 0.085, hL.z - 0.045);
    return { ...b, x: b.x + 0.008 * w, y: 0.46 * kH, pel: [0.10, 0.06, 0.03], tro: [0.30 - 0.10 * dr + 0.012 * re, 0.20 + 0.05 * dr, 0.03 - 0.02 * w], cab: [0.02, 0, 0.08 - 0.05 * dr], pies: { L: { ...tL, ab: 0.05 }, R: A.pie }, rods: [A.rod], mira: [[-9, cara], [DRON1, cam, 0.34], [DRON1F, cara, 0.4], [DRON2, cam, 0.34]],
      R: [[1, mano(pa, { dir: () => B.aB(pa.clone().add(V(-0.75, -0.25, 0.45))).sub(B.aB(pa)), pal: V(0.05, -1, 0.10), codo: V(-0.7, -0.6, -0.5), puno: 0.24, tope: 0.85, hombro: [0, -0.18, 0] })]], L: [[1, (P, s) => { const K = P._local('lowerleg01.L'); H.en({ c: K.add(V(-0.01, 0.075, 0.055).multiplyScalar(kH)), dir: V(-0.45, -0.45, 0.75), pal: V(0, -0.8, -0.55), codo: V(0.9, -0.4, -0.3), puno: 0.34, tope: 0.8 })(P, s); }]], dr };
  }
  // ================================================================ LA CARA
  const f0 = () => ({ abre: 0, ancha: 0, eleva: 0, cuello: 0, u: 0, cejas: 0, dolor: 0, ceno: 0, ojoAbre: 0, entorna: 0, cierra: 0, sonrie: 0 });
  function gesto(t, q) {
    const f = f0(), add = (k, o) => { if (k > 0) for (const n in o) f[n] = mx(f[n], o[n], cl(k)); };
    if (t >= FIN) { const d = q.dr || 0; add(1, { cejas: 0.30, dolor: 0.25, ceno: 0.10, ojoAbre: 0.10 }); add(d, { cejas: 0.35, dolor: 0, sonrie: 0.55, ancha: 0.12, ojoAbre: 0.15 }); return [f, d > 0.4 ? v3(toma(KEYS, t).p) : AN ? AN.cara : V(2.33, 0.75, 1.66), [DRON1 + 0.03, DRON2 + 0.02]]; }
    add(1, { abre: 0.24, ceno: 0.50, cejas: 0.15, ojoAbre: 0.45, dolor: 0.15, ancha: 0.05 });                                                      // corre: solo ve al hombre
    add(sm(T0 - 0.35, T0 - 0.05, t), { abre: 0.34, ceno: 0.55, ojoAbre: 0.60, cejas: 0.25, dolor: 0.2 });
    add(sm(TIRON, TIRON + 0.08, t), { abre: 0.46, ceno: 0.10, cejas: 0.85, ojoAbre: 0.95, dolor: 0.45, ancha: 0.12, cuello: 0.3 });                 // el tirón
    add(sm(MIRA_JOVEN + 0.12, MIRA_JOVEN + 0.34, t), { abre: 0.20, ceno: 0.30, cejas: 0.60, ojoAbre: 0.65, dolor: 0.35, cuello: 0 });              // «¿qué haces?»
    add(sm(MIRA_BRAZO + 0.05, MIRA_BRAZO + 0.35, t), { abre: 0.10, ceno: 0.25, cejas: 0.45, ojoAbre: 0.55, dolor: 0.45 });
    add(sm(MIRA_PIES, MIRA_PIES + 0.3, t), { abre: 0.24, ceno: 0, cejas: 0.90, ojoAbre: 0.90, dolor: 0.80 });                                      // «me habría matado»
    add(sm(PA, PA + 0.10, t), { abre: 0.34, cejas: 1.0, ojoAbre: 1.0, dolor: 0.70, ancha: 0.10 });
    add(sm(PA + 0.6, PA + 1.2, t), { abre: 0.10, cejas: 0.45, ceno: 0.30, ojoAbre: 0.45, dolor: 0.45, ancha: 0 });                                 // pendiente
    add(sm(G1, G1 + 0.2, t), { abre: 0.08, ceno: 0.45, cejas: 0.30, ojoAbre: 0.55 });
    add(sm(SU - 0.02, SU + 0.08, t), { abre: 0.34, ceno: 0.30, cejas: 0.60, ojoAbre: 0.80, ancha: 0.10, dolor: 0.2 });
    add(sm(CARGA, CARGA + 0.14, t), { abre: 0.20, ancha: 0.32, ceno: 0.75, cejas: 0.10, ojoAbre: 0.05, entorna: 0.45, cuello: 0.55, dolor: 0.2 });  // el esfuerzo
    add(sm(CARGA + 0.42, CARGA + 0.70, t), { abre: 0.22, ancha: 0.10, ceno: 0.30, cejas: 0.45, ojoAbre: 0.35, entorna: 0.05, cuello: 0.1, dolor: 0.35 });
    const cara = AN ? AN.cara : HOMBRE, F = [[-9, HOMBRE], [MIRA_JOVEN - 0.07, JOVEN], [MIRA_BRAZO - 0.07, PALMA], [MIRA_PECHO - 0.06, enMundo(raiz(PA - 0.3), 0, 1.1, 0.28)], [MIRA_PIES - 0.06, enMundo(raiz(PA - 0.3), 0, 0, 0.35)], [MIRA_EL - 0.07, HOMBRE], [PA + 0.44, JOVEN], [PA + 0.98, HOMBRE], [G0 + 0.03, AN ? AN.cin : CINT], [G1 - 0.05, JOVEN], [TI - 0.08, cara]]; let foco = HOMBRE; for (const [a, p] of F) if (t >= a) foco = p;
    return [f, foco, [MIRA_JOVEN + 0.02, MIRA_BRAZO, MIRA_EL, PA + 0.46, G0 + 0.05, G1, COGE + 0.02]];
  }

  // ================================================================ hacia fuera
  const G = new THREE.Group(); G.name = 'companero'; G.add(B.G); let U = null;
  const hue = n => P.bone[n].localToWorld(V(0, 0, 0)), palma = s => B.deB(H.centro(s));
  const arriba = () => P.bone['upperarm01.R'].localToWorld(V(0, 0, 0)).lerp(hue('neck01'), 0.30).add(V(0, 0.062 * kH, 0));                          // lo alto del hombro derecho: donde descansa el antebrazo del hombre
  function set(t, cam) {
    const s = S.compa(t); G.visible = s.visible; U = null; if (!s.visible) return;
    AN = M.victima && M.victima.ancla ? { cara: vic('cara') || HOMBRE, cin: vic('cintura') || CINT, hL: vic('hombroL') || V(-0.118, 1.42, 0.087), K: cuerpoDe() } : { cara: t < SU ? HOMBRE : t < FIN ? V(0.34, 1.50, 0.33) : V(2.33, 0.75, 1.66), cin: CINT, hL: t < FIN ? V(-0.118, 1.42, 0.087) : V(2.50, 0.55, 1.48), K: cuerpoDe() };
    let q; if (t >= FIN) q = cuida(t); else { const c = t < CORTE; q = c ? corre(t) : dePie(t); brazos(t, q, t < T0 + 0.05 ? marcha(Math.min(t, CORTE + 0.1)) : null); }
    C.pon(P, q, t);
    // el antebrazo del hombre descansa en su hombro: baja lo justo para que quede encima, no dentro
    const ks = sm(COGE - 0.04, COGE + 0.22, t); let baja = 0; if (ks > 0 && t < FIN) for (let i = 0; i < 2; i++) { const a = vic('codoL') || V(0.641, 1.421, 0.116), c = vic('munecaL') || V(0.892, 1.437, 0.049), h = arriba(), d = c.clone().sub(a), u = cl(h.clone().sub(a).setY(0).dot(d.clone().setY(0)) / Math.max(1e-6, d.x * d.x + d.z * d.z)), y = a.y + d.y * u - 0.046, so = h.y - y; if (Math.abs(so) < 0.002) break; baja += so * ks; q.y -= so * ks; C.pon(P, q, t); }
    const [f, foco, ped] = gesto(t, q), mi = B.mira(foco), sa = saltitos(t, 3, 0.018); CARA.set({ ...f, parpado: Math.max(parpadeo(t, 3, ped, t > TIRON && t < PA + 0.6 ? 0.4 : 1)), mira: [cl(mi[0], -0.40, 0.40) + sa[0], Math.min(mi[1], 0.05) + sa[1]] });
    if (cam) B.detalle(cam); G.updateMatrixWorld(true); U = { t, q, baja };
  }
  const ancla = n => { if (!U) return null; if (n === 'cara') return B.deB(B.ojosB()).toArray(); if (n === 'mano' || n === 'manoR') return palma('R').toArray(); if (n === 'manoL') return palma('L').toArray(); if (n === 'hombroL' || n === 'hombroR') return hue(`upperarm01.${n[6]}`).toArray(); if (n === 'pecho') return hue('spine01').toArray(); return null; };
  // la corriente que habría pasado, por DENTRO del cuerpo: de la palma derecha al pecho, a la pelvis y a las dos suelas
  const camino = () => { if (!U) return null; const pierna = s => { const p = hue(`foot.${s}`), y = U.q.pies[s].yaw; return ['upperleg01', 'lowerleg01', 'foot'].map(n => hue(`${n}.${s}`).toArray()).concat([[p.x + 0.05 * Math.sin(y), (U.q.pies[s].y || 0) + 0.004, p.z + 0.05 * Math.cos(y)]]); }; return { brazo: [palma('R'), hue('wrist.R'), hue('lowerarm01.R'), hue('upperarm01.R')].map(v => v.toArray()), tronco: ['spine01', 'spine03', 'spine05', 'root'].map(n => hue(n).toArray()), L: pierna('L'), R: pierna('R') }; };
  return { G, set, ancla, camino, B, dbg: { KM, H, marcha, raiz, pisa, PASOS, ruta, arriba, get U() { return U; }, tiempos: { T0, CORTE, TIRON, MIRA_JOVEN, MIRA_BRAZO, MIRA_PECHO, MIRA_PIES, MIRA_EL, PA, COGE, CARGA } } };
}
