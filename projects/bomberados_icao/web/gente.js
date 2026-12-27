// LOS CUATRO del mirador: Iker (la emisora), el mando (guía al helicóptero), punta y ayuda (la manguera), con su traje forestal (gente_traje.js) y el esqueleto por parámetros
// de gente_cuerpo.js. La manguera sale de la autobomba, serpentea por la pista y acaba en la lanza de punta; el chorro (manguera.js) va hacia las llamas de la izquierda.
//   makeGente(THREE, R, { S, T, SIT, KEYS, M }) → { G, set(t, cam), ancla('radio' | 'cabeza', t) → [x, y, z], donde(t) → [[nombre, x, z], …] }
// TODO es función pura de t. El vídeo enlaza consigo mismo: al final, «rel(t) = t − T.end» (los mismos vaivenes que al principio) y todos en su postura de t = 0.
import { makeCuerpo, on, sube } from './gente_cuerpo.js';
import { makeManguera } from './manguera.js';
import { toma } from './camara.js';
import { cl, mx, sm } from './estado.js';
const D2 = Math.PI / 180, TAU = Math.PI * 2;

export async function makeGente(THREE, R, { S, T, SIT, KEYS, M }) {
  await R.cargarCuerpos();
  const C = makeCuerpo(THREE, R), { V, del, alt } = C, TB = S.TB, G = new THREE.Group(); G.name = 'gente'; const hT = SIT.hT, W = SIT.GENTE;
  // -------------------------------------------------------------- el tiempo de los vaivenes: al final es t − T.end, y se funde cuando casi no se les ve
  const TA = T.precio, TZ = T.mandaselo - 0.1, kr = t => sm(TA, TZ, t), nz = (t, s, f) => { const k = kr(t); return k <= 0 ? on(t, s, f) : k >= 1 ? on(t - T.end, s, f) : mx(on(t, s, f), on(t - T.end, s, f), k); };
  const camP = t => V(...toma(KEYS, cl(t, 0, T.end)).p), heP = (t, d = 0) => { const p = S.heli(t).pos, k = sm(T.contigo, T.end - 0.1, t), q = k > 0 ? S.heli(t - T.end).pos : p; return V(mx(p[0], q[0], k), mx(p[1], q[1], k) + d, mx(p[2], q[2], k)); };
  // el viento de las palas: fuerte con el helicóptero encima (la descarga y cuando habla Iker), flojo después
  const palas = t => 0.26 + 0.42 * sube(t, 0.0, T.error, 0.01, 1.2) + 0.55 * sube(t, TB.cae + 0.2, TB.golpe + 0.9, 0.5, 0.9) + 0.75 * sube(t, T.kilo2 + 0.6, T.es, 0.9, 1.0) + 0.42 * sm(T.euros, T.mandaselo + 0.6, t);
  const agacha = t => sube(t, TB.cae + 0.22, TB.golpe + 0.75, 0.42, 0.6);

  // -------------------------------------------------------------- las personas
  const AM = 0xd8b018, VE = 0x26352a, P = {
    iker: C.bombero({ cuerpo: 'hombre_alto', casco: 0xe8b512, color: AM, color2: VE, semilla: 2, suciedad: 0.62, letras: ['BOMBEROS', 'IKER'], barba: 1, piel: 0xb57f62, det: 1 }),
    mando: C.bombero({ cuerpo: 'hombre', casco: 0xd8d8d2, color: 0xcfa21a, color2: VE, semilla: 5, suciedad: 0.45, letras: ['BOMBEROS', 'INCENDIOS FORESTALES'], barba: 0.8, piel: 0xa9745a, det: 0.62 }),
    punta: C.bombero({ cuerpo: 'hombre_ancho', casco: 0xe8b512, color: 0xc99c14, color2: 0x223026, semilla: 8, suciedad: 0.85, letras: ['BOMBEROS', 'INCENDIOS FORESTALES'], det: 0.58 }),
    ayuda: C.bombero({ cuerpo: 'mujer', casco: 0xe8b512, color: 0xd6ab1a, color2: 0x2a3a2e, semilla: 11, suciedad: 0.7, letras: ['BOMBEROS', 'INCENDIOS FORESTALES'], det: 0.58 }),
  };
  for (const p of Object.values(P)) G.add(p.G);

  // -------------------------------------------------------------- dónde pisan: un sitio y unos giros [desde, hasta, rumbo°] dados con pasos cortos
  const giroFin = [T.comenta + 0.6, T.comenta + 2.1];
  const PISA = {
    iker: { ...W.iker, ab: 0.135, ade: 0.06, giros: [[T.kilo2 + 0.9, T.kilo2 + 1.7, 184], [T.iker - 0.15, T.iker + 1.25, 16], [...giroFin, W.iker.yaw]] },
    mando: { ...W.mando, ab: 0.15, ade: -0.05, giros: [[T.iker - 0.3, T.iker + 1.1, 32], [giroFin[0] + 0.2, giroFin[1] + 0.2, W.mando.yaw]] },
    punta: { ...W.punta, yaw: 222, ab: 0.17, ade: 0.17, giros: [[T.iker - 0.1, T.iker + 1.2, 112], [giroFin[0] + 0.1, giroFin[1] + 0.3, 222]] },
    ayuda: { ...W.ayuda, yaw: 224, ab: 0.16, ade: 0.14, giros: [[T.iker + 0.1, T.iker + 1.4, 100], [giroFin[0], giroFin[1] + 0.1, 224]] },
  };
  function planta(n, t) {
    const K = PISA[n], b0 = { x: K.x, z: K.z, yaw: K.yaw * D2, alto: (x, z) => hT(x, z) - hT(K.x, K.z) }, pone = (y, s) => C.pie({ ...b0, yaw: y }, (s === 'L' ? 1 : -1) * K.ab, (s === 'L' ? 1 : -1) * K.ade, (s === 'L' ? 1 : -1) * 0.2);
    let yaw = K.yaw * D2, pies = { L: pone(yaw, 'L'), R: pone(yaw, 'R') }, anda = 0;
    for (const [a, b, y1] of K.giros) { if (t <= a) break; const Y1 = y1 * D2, n0 = Math.max(1, Math.ceil(Math.abs(Y1 - yaw) / (60 * D2))), d = (b - a) / n0, pr = Y1 < yaw ? ['R', 'L'] : ['L', 'R'], Y0 = yaw;
      for (let j = 0; j < n0; j++) { const y = mx(Y0, Y1, (j + 1) / n0), t0 = a + j * d; pies[pr[0]] = C.paso(pies[pr[0]], pone(y, pr[0]), cl((t - t0) / (0.52 * d)), 0.045, 1); pies[pr[1]] = C.paso(pies[pr[1]], pone(y, pr[1]), cl((t - t0 - 0.46 * d) / (0.52 * d)), 0.045, 1); }
      yaw = mx(Y0, Y1, sm(a - 0.05, b, t)); anda = Math.max(anda, sube(t, a, b - 0.15, 0.15, 0.15)); if (t >= b) yaw = Y1; }
    return { x: K.x, z: K.z, yaw, pies, suelo: hT(K.x, K.z) - 0.012, anda };
  }
  // de pie, vivo: reparte el peso de una pierna a otra, respira, y se encoge con el viento (ag)
  const dePie = (n, t, { ag = 0, inc = 0, gira = 0, fl = 0.02 } = {}) => { const p = P[n], s = p.sem, k = alt(p), b = planta(n, t), pe = nz(t, s, 0.11), re = Math.sin((kr(t) > 0.5 ? t - T.end : t) * 1.75 + s), c = Math.cos(b.yaw), z = Math.sin(b.yaw), lx = 0.035 * pe * k, lz = (0.02 * nz(t, s + 3, 0.17) - 0.03 * ag) * k;
    return { ...b, x: b.x + c * lx + z * lz, z: b.z - z * lx + c * lz, y: p.rest['upperleg01.L'].h.y - (fl + 0.17 * ag + 0.012 * b.anda) * k, pel: [0.03 + 0.2 * ag, 0.05 * nz(t, s + 5, 0.13), -0.035 * pe], tro: [0.05 + inc + 0.34 * ag + 0.012 * re, gira + 0.06 * nz(t, s + 9, 0.19), 0.03 * pe], cab: [0.03 * nz(t, s + 2, 0.37), 0.09 * nz(t, s + 4, 0.23), 0.04 * nz(t, s + 6, 0.29)], rods: [] }; };

  // -------------------------------------------------------------- posturas de los brazos que faltan en el kit
  const boca = p => p._local('head').add(V(0, p.info.top - 0.19 - p.rest.head.h.y, p.info.cz - p.rest.head.h.z + 0.092).applyQuaternion(p._qCuerpo('head')));
  // la emisora en el puño derecho, pegada a la boca: antena arriba y hacia fuera, el codo abierto y vivo
  const RAD = { md: V(0.8, 0.42, 0.3), pn: V(0.28, 0.1, -1), eje: V(-0.68, 0.9, 0.06) };
  const enBoca = (co = 0, sep = 0) => (p, s) => { const k = alt(p), Q = p._qCuerpo('head').slerp(C.ID, 0.25), at = v => v.clone().applyQuaternion(Q), c = boca(p).add(at(V(-0.052, -0.066 - 0.05 * sep, 0.05 + 0.05 * sep)).multiplyScalar(k)); p.girar('clavicle.R', 0, 0.04, -0.12 - 0.05 * co); p._agarrar(s, c, at(RAD.md), at(RAD.pn), V(-1, -0.55 + 0.2 * co, -0.05), at(RAD.eje), 0.78); };
  // la emisora baja al pecho, sin soltarla
  const enPecho = (dy = 0) => (p, s) => { const k = alt(p), Q = p._qCuerpo('spine02'), c = p._local('spine01').add(V(-0.13 * k, (-0.09 + dy) * k, 0.24 * k).applyQuaternion(Q)); p._agarrar(s, c, V(0.75, 0.35, 0.3), V(0.3, 0, -1), V(-0.8, -0.9, -0.1), V(-0.3, 1, 0.25), 0.78); };
  const ofrece = q => (p, s) => { const d = p.mesh.worldToLocal(q.clone()).sub(p._local('upperarm01.R')).normalize(), k = alt(p), e = V(d.x - 0.5, cl(d.y, -0.2, 0.5) + 0.02, d.z).normalize(), c = p._local('upperarm01.R').addScaledVector(e, 0.59 * k); p.girar('clavicle.R', 0, 0.22, -0.1); p._agarrar(s, c, e, V(1, 0.1, 0.1), V(-0.7, -1, -0.1), V(0.08, 1, -0.12), 0.78); };
  const cadera = (p, s) => { const k = alt(p), g = C.sg(s); p.ik(s, V(0.262 * g * k, 1.03 * k, 0.055 * k), V(g, 0.1, -0.75)); p._mano(s, V(-0.45 * g, -0.45, 0.75), V(-0.9 * g, 0, -0.4)); p.puño(s, 0.45); };
  const enCasco = (p, s) => { const k = alt(p), g = C.sg(s), Q = p._qCuerpo('head'), c = p._local('head').add(V(0.175 * g, p.info.top - p.rest.head.h.y - 0.035, 0.045).applyQuaternion(Q)); p.girar(`clavicle.${s}`, 0, 0, 0.3 * g); p.ik(s, c, V(1 * g, 0.25, 0.3)); p._mano(s, V(-0.62 * g, 0.8, 0).applyQuaternion(Q), V(-0.8 * g, -0.6, 0).applyQuaternion(Q)); p.puño(s, 0.3); };
  const pulgar = (gol = 0) => (p, s) => { const k = alt(p), g = C.sg(s), Q = p._qCuerpo('spine02'), c = p._local('spine01').add(V(0.045 * g * k, (-0.035) * k, (0.33 - 0.115 * gol) * k).applyQuaternion(Q)); p._agarrar(s, c, V(-1 * g, 0.12, -0.05), V(0, -1, -0.15), V(1 * g, -0.2, 0.35), V(-0.1, 0, 1), 0.95); for (const j of [1, 2, 3]) p.bone[`finger1-${j}.${s}`].quaternion.identity(); };
  const punoAlto = (la, ade) => (p, s) => { const g = C.sg(s); p.girar(`clavicle.${s}`, 0, 0, 0.4 * g); p.apuntar(C.UA(s), C.n3((la + 0.16) * g, 1, ade)); p.apuntar(C.LA(s), C.n3(la * 0.5 * g, 1, ade * 0.6)); p._mano(s, V(la * 0.3 * g, 1, 0), V(0, 0, 1)); p.puño(s, 0.95); };
  const saluda = (la, ol) => (p, s) => { const g = C.sg(s); p.girar(`clavicle.${s}`, 0, 0, 0.32 * g); p.apuntar(C.UA(s), C.n3(0.75 * g, 0.62, 0.25)); p.apuntar(C.LA(s), C.n3((la + 0.34 * ol) * g, 1, 0.22)); p._mano(s, V((la + 0.55 * ol) * g, 1, 0.1), V(0, 0, 1)); p.puño(s, 0.1); };
  const llama = ol => (p, s) => { const g = C.sg(s); p.girar(`clavicle.${s}`, 0, 0, 0.4 * g); p.apuntar(C.UA(s), C.n3(0.3 * g, 1, 0.1 + 0.12 * ol)); p.apuntar(C.LA(s), C.n3(0.1 * g, 1, 0.05 + 0.55 * ol)); p._mano(s, V(0.05 * g, 1, 0.05 + 0.75 * ol), V(-g, 0, 0)); p.puño(s, 0.1); };   // saluda a alguien que está a su derecha
  const guia = (q, dob) => (p, s) => { const g = C.sg(s), d = p.mesh.worldToLocal(q.clone()).sub(p._local(`upperarm01.${s}`)).normalize(); p.girar(`clavicle.${s}`, 0, -0.16 * g, 0.16 * g); p.apuntar(C.UA(s), d.clone().add(V(0.22 * g * dob, -0.25 * dob, 0)).normalize()); p.apuntar(C.LA(s), d.clone().add(V(-0.1 * g * dob, 0.5 * dob, 0)).normalize()); p._mano(s, d.clone().add(V(0, 0.55 * dob, 0)), V(-0.5 * g, -1, 0)); p.puño(s, 0.9, true); };

  // -------------------------------------------------------------- la línea de la manguera: por dónde va en las manos de los dos (mundo)
  const DIANA = V(-16, -4, -9), abre = [T.precio + 0.15, T.end + 9], cierra = [S.TB.cierra];       // el chorro: abierto desde antes de empezar hasta que cae el agua; vuelve para el final
  const sigue = t => 0.75 * sube(t, T.iker - 0.1, giroFin[0] + 0.3, 1.0, 1.4);                                       // lanza abajo mientras saludan a la cámara
  function linea(t) {
    const p = W.punta, a = W.ayuda, az = Math.atan2(DIANA.x - p.x, DIANA.z - p.z) + 0.035 * nz(t, 31, 0.16), ba = sigue(t), el = 0.2 + 0.02 * nz(t, 33, 0.21) - 0.62 * ba, em = (1 - ba) * (0.008 * nz(t, 35, 1.6));
    const ce = Math.cos(el), D = V(Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce), h = V(Math.sin(az), 0, Math.cos(az)), r = V(-Math.cos(az), 0, Math.sin(az)), yp = hT(p.x, p.z), ya = hT(a.x, a.z), ag = agacha(t);
    const m1 = V(p.x, yp + 1.0 - 0.12 * ag - 0.06 * ba, p.z).addScaledVector(r, 0.2).addScaledVector(h, 0.13 + em), m2 = m1.clone().addScaledVector(D, 0.4), boq = m1.clone().addScaledVector(D, 0.86);
    const aa = Math.atan2(p.x - a.x, p.z - a.z), ha = V(Math.sin(aa), 0, Math.cos(aa)), ra = V(-Math.cos(aa), 0, Math.sin(aa)), y2 = 0.94 - 0.12 * ag + 0.012 * nz(t, 37, 0.4) - 0.05 * ba, n1 = V(a.x, ya + y2, a.z).addScaledVector(ra, 0.21).addScaledVector(ha, 0.1), n2 = V(a.x, ya + y2 + 0.05, a.z).addScaledVector(ra, 0.18).addScaledVector(ha, 0.46);
    return { D, m1, m2, boq, n1, n2, ej: D, eja: n2.clone().sub(n1).normalize() };
  }
  const suelo = [[4.05, 4.85], [3.62, 5.6], [3.0, 6.55], [1.9, 7.15], [0.75, 6.6], [-0.2, 6.0], [-1.25, 6.6], [-2.0, 7.2], [-2.35, 6.4], [-1.95, 5.55]].map(([x, z], i) => V(x, hT(x, z) + (i ? 0.03 : 0.10), z));
  const BO = M && M.camion && M.camion.boca ? V(...M.camion.boca) : V(4.78, hT(4.7, 4.5) + 0.9, 4.5);              // el racor de la trasera del camión, mirando a −X
  const MG = makeManguera(THREE, { R, hT, radio: 0.0245 }); G.add(MG.G);

  // -------------------------------------------------------------- cada uno, en cada instante
  const PUNTO = V(SIT.CAIDA.x + 4, -1, SIT.CAIDA.z), agua = t => heP(TB.cae).lerp(V(SIT.CAIDA.x, -9, SIT.CAIDA.z), sm(TB.cae, TB.golpe, t)), lente = t => camP(t);
  const habla = t => { const k = Math.max(1 - sm(TB.cae - 0.1, TB.cae + 0.25, t), sube(t, T.con, T.no + 0.2, 0.4, 0.5), sm(T.mandaselo, T.mandaselo + 0.5, t)); return k; };
  const POSE = {
    iker(t) {
      const p = P.iker, ag = agacha(t), hb = habla(t), si = kr(t) > 0.5 ? t - T.end : t, gol = hb * (0.6 * Math.sin(si * 8.3) * Math.max(0, Math.sin(si * 2.3 + 0.6)) + 0.4 * Math.sin(si * 5.1 + 1)), q = dePie('iker', t, { ag, inc: 0.03 * hb + 0.03 * gol * hb, gira: 0.03 * gol }), cu = cl(1.25 * sube(t, T.con - 0.5, T.es, 0.5, 0.6));
      const yo = sube(t, T.india + 0.1, T.y10 - 0.1, 0.45, 0.4), tu = sube(t, T.y10 + 0.05, T.comenta + 0.75, 0.55, 0.5), vuelto = sube(t, T.iker, T.comenta + 0.7, 0.5, 0.6);
      q.cab[0] += 0.055 * gol; q.cab[1] += 0.03 * Math.sin(si * 3.1) * hb; q.cab[2] += -0.05 * hb;
      q.mira = [[0, heP(t).lerp(V(-10, 6, -30), 0.4 * cu)], [TB.cae + 0.1, agua(t), 0.4], [T.kilo2 - 0.2, heP(t).lerp(V(-4, 9, -30), 0.35 * cu), 0.6], [T.leelo, V(0, -8, -80), 0.6], [T.iker + 0.12, lente(t), 0.55], [giroFin[0], heP(Math.max(t, T.mandaselo + 0.6)), 0.7]];
      const ge = 0.5 + 0.5 * Math.sin(si * 4.3), pal = sube(t, TB.rompeK + 0.05, TB.saleKilo + 0.25, 0.35, 0.4);
      q.R = [[1, enBoca(gol + 0.5 * nz(t, 41, 0.33), 0.12 * (1 - hb))], [0.92 * ag, enPecho(0.05)], [vuelto * (1 - tu), C.cuelga(0.03 * nz(t, 43, 0.3), 0.36, 0.5)], [tu, ofrece(lente(t).addScaledVector(V(0.3 * nz(t, 45, 0.3), 0.35 * nz(t, 47, 0.27), 0), 1.6))]];
      q.L = [[1, C.cuelga(0.04 * nz(t, 49, 0.2) + 0.1 * gol, 0.3, 0.42)], [ag, enCasco], [0.95 * pal, C.lleva(p2 => p2._local('head').add(V(0.142, -0.005, 0.045).applyQuaternion(p2._qCuerpo('head'))), V(-0.12, 1, -0.18), V(-1, -0.1, -0.1), V(1, -0.35, 0.35), 0.25)], [yo, pulgar(ge)], [0.9 * tu, cadera]];
      return q;
    },
    mando(t) {
      const ag = 0.8 * agacha(t - 0.08), si = kr(t) > 0.5 ? t - T.end : t, q = dePie('mando', t, { ag, inc: 0.02, gira: -0.12 * (1 - sm(TB.golpe, TB.golpe + 0.5, t)) });
      const sen = Math.max(1 - sm(TB.cae + 0.1, TB.cae + 0.5, t), sm(T.mandaselo - 0.2, T.mandaselo + 0.6, t)), cam = sube(t, T.iker + 0.3, T.comenta + 0.8, 0.6, 0.6), ok = sube(t, T.con + 1.1, TB.llegaKilo - 0.4, 0.5, 0.5), bat = 0.5 + 0.5 * Math.sin(si * 3.4);
      q.mira = [[0, heP(t)], [TB.cae + 0.15, agua(t), 0.4], [T.kilo2, heP(t), 0.6], [T.leelo, V(5, -8, -80), 0.6], [T.iker + 0.1, lente(t), 0.6], [T.romeo, V(W.iker.x, 1.75, W.iker.z), 0.5], [T.radio, lente(t), 0.5], [giroFin[0], heP(Math.max(t, T.mandaselo + 0.6)), 0.7]];
      const blanco = heP(t, -5).lerp(PUNTO, 0.45);
      q.L = [[1, cadera], [sen, guia(blanco, 0.10 + 0.5 * bat * bat)]]; q.R = [[1, C.cuelga(0.05 * nz(t, 51, 0.2), 0.24, 0.35)], [ag, enCasco], [ok, punoAlto(0.35 + 0.05 * bat, 0.25)], [cam, saluda(0.25, Math.sin(si * 7.2) * sube(t, T.radio, T.comenta + 0.4, 0.3, 0.4))]];
      return q;
    },
    punta(t, L) {
      const ag = 0.9 * agacha(t - 0.05), ba = sigue(t) / 0.75, si = kr(t) > 0.5 ? t - T.end : t, q = dePie('punta', t, { ag, inc: 0.12 * (1 - ba), fl: 0.05, gira: -0.35 * ba }), pu = sube(t, TB.golpe + 0.55, T.error + 0.9, 0.3, 0.5), cam = sube(t, T.india, T.comenta + 0.6, 0.6, 0.5);
      q.mira = [[0, DIANA.clone().lerp(heP(t), 0.18)], [TB.cae - 0.05, agua(t), 0.4], [T.kilo2, DIANA, 0.6], [T.iker + 0.2, lente(t), 0.7], [giroFin[0], DIANA.clone().lerp(heP(T.end), 0.18), 0.7]];
      const ag1 = C.agarra(L.m1, L.ej, 0.8), ag2 = C.agarra(L.m2, L.ej, 0.8), bot = 0.5 + 0.5 * Math.sin(si * 7.5);
      q.R = [[1, ag1], [pu, punoAlto(0.2, 0.12 + 0.12 * bot)], [cam, llama(Math.sin(si * 6.3 + 1))]]; q.L = [[1, ag2]]; return q;
    },
    ayuda(t, L) {
      const ag = agacha(t - 0.12), ba = sigue(t) / 0.75, si = kr(t) > 0.5 ? t - T.end : t, q = dePie('ayuda', t, { ag, inc: 0.09 * (1 - ba), fl: 0.045, gira: -0.3 * ba }), ca = sube(t, TB.cae + 0.45, TB.golpe + 0.7, 0.35, 0.45), cam = sube(t, T.kilo3, T.comenta + 0.7, 0.6, 0.5);
      q.mira = [[0, heP(t).lerp(DIANA, 0.35)], [TB.cae + 0.05, agua(t), 0.4], [T.kilo2 + 0.2, heP(t), 0.7], [T.con + 1.2, V(W.punta.x - 3, 0.6, W.punta.z - 3), 0.6], [T.iker + 0.35, lente(t), 0.7], [giroFin[0] + 0.1, heP(Math.max(t, T.mandaselo + 0.6)).lerp(DIANA, 0.35), 0.7]];
      q.R = [[1, C.agarra(L.n1, L.eja, 0.8)], [ca, enCasco], [cam, llama(0.8 * Math.sin(si * 7.7))]]; q.L = [[1, C.agarra(L.n2, L.eja, 0.8)]]; return q;
    },
  };

  // -------------------------------------------------------------- la emisora (en la mano derecha de Iker) y su cable rizado hasta la petaca del cinturón
  const neg = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.55 }), gris = new THREE.MeshStandardMaterial({ color: 0x3a3e43, roughness: 0.6 }), nar = new THREE.MeshStandardMaterial({ color: 0xd0480c, roughness: 0.5 }), pan = new THREE.MeshStandardMaterial({ color: 0x6f8a5a, roughness: 0.25, emissive: 0x3a5a20, emissiveIntensity: 0.5 });
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const RA = new THREE.Group(); const pz = (g, m, x, y, z, rx = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); q.castShadow = q.receiveShadow = true; RA.add(q); return q; };
  pz(new RoundedBoxGeometry(0.06, 0.135, 0.036, 3, 0.009), neg, 0, 0.012, 0); pz(new RoundedBoxGeometry(0.05, 0.05, 0.006, 2, 0.003), gris, 0, 0.04, 0.0185); for (let i = 0; i < 5; i++) pz(new THREE.BoxGeometry(0.036, 0.003, 0.003), neg, 0, 0.024 + i * 0.008, 0.0218); pz(new THREE.BoxGeometry(0.03, 0.016, 0.003), pan, 0, -0.012, 0.0185);
  pz(new THREE.CylinderGeometry(0.0085, 0.0095, 0.018, 14), nar, 0.018, 0.088, 0); pz(new THREE.CylinderGeometry(0.0075, 0.0085, 0.03, 14), neg, -0.017, 0.092, 0); const ant = pz(new THREE.CylinderGeometry(0.0062, 0.0092, 0.235, 10), neg, -0.017, 0.22, 0); pz(new THREE.SphereGeometry(0.0095, 10, 8), nar, -0.017, 0.339, 0); pz(new THREE.BoxGeometry(0.006, 0.035, 0.02), nar, 0.031, 0.03, 0);
  const PUNTA = V(-0.017, 0.342, 0), SALE = V(0.012, -0.058, 0); void ant;
  const petaca = new THREE.Group(); { const s5 = P.iker.rest.spine05.h, k = alt(P.iker), b = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.12, 0.066, 3, 0.01), neg); b.position.set(-0.222 * k, 1.0 * k, -0.02 * k).sub(s5); b.rotation.z = -0.08; b.castShadow = b.receiveShadow = true; petaca.add(b); P.iker.pegar(petaca, 'spine05', V(0, 0, 0)); petaca.userData.boca = b.position.clone().add(V(0, 0.062, 0)); }
  const NC = 300, NL = 5, cabG = new THREE.BufferGeometry(), cabP = new Float32Array(NC * NL * 3), cabN = new Float32Array(NC * NL * 3); { const I = []; for (let i = 0; i < NC - 1; i++) for (let j = 0; j < NL; j++) { const a = i * NL + j, b = i * NL + (j + 1) % NL; I.push(a, a + NL, b, b, a + NL, b + NL); } cabG.setIndex(I); cabG.setAttribute('position', new THREE.BufferAttribute(cabP, 3)); cabG.setAttribute('normal', new THREE.BufferAttribute(cabN, 3)); }
  const cable = new THREE.Mesh(cabG, neg); cable.castShadow = true; cable.frustumCulled = false; G.add(cable);
  function tiendeCable(t) {
    const a = RA.localToWorld(SALE.clone()), ab = V(0, -1, 0).transformDirection(RA.matrixWorld), b = petaca.localToWorld(petaca.userData.boca.clone()), der = V(-1, 0, 0).transformDirection(P.iker.mesh.matrixWorld), m = a.clone().lerp(b, 0.55).addScaledVector(der, 0.05).add(V(0.02 * nz(t, 61, 0.9), -0.07, 0.02 * nz(t, 63, 1.1)));
    const Cu = new THREE.CatmullRomCurve3([a, a.clone().addScaledVector(ab, 0.05), m, b.clone().add(V(0, 0.07, 0)).addScaledVector(der, 0.02), b], false, 'centripetal'), H = [], T0 = V(), up = V(0.3, 0.1, 1).normalize();
    for (let i = 0; i < NC; i++) { const u = i / (NC - 1), c = Cu.getPoint(u); Cu.getTangent(u, T0); const x = V().crossVectors(T0, up).normalize(), y = V().crossVectors(T0, x), r = 0.0085 * sm(0.06, 0.14, u) * (1 - sm(0.88, 0.95, u)), g = u * TAU * 26; H.push(c.addScaledVector(x, r * Math.cos(g)).addScaledVector(y, r * Math.sin(g))); }
    for (let i = 0; i < NC; i++) { const d = H[Math.min(NC - 1, i + 1)].clone().sub(H[Math.max(0, i - 1)]).normalize(), x = V().crossVectors(d, up).normalize(), y = V().crossVectors(d, x); for (let j = 0; j < NL; j++) { const o = (i * NL + j) * 3, g = j / NL * TAU, n = x.clone().multiplyScalar(Math.cos(g)).addScaledVector(y, Math.sin(g)); cabN.set([n.x, n.y, n.z], o); cabP.set([H[i].x + n.x * 0.0027, H[i].y + n.y * 0.0027, H[i].z + n.z * 0.0027], o); } }
    cabG.attributes.position.needsUpdate = cabG.attributes.normal.needsUpdate = true;
  }
  { // la emisora se clava en la mano una vez, con la postura de t = 0
    const p = P.iker, q = POSE.iker(0); q.R = [[1, enBoca(0, 0)]]; C.pon(p, q, 0); const Qh = p._qCuerpo('head').slerp(C.ID, 0.25), y = RAD.eje.clone().applyQuaternion(Qh).normalize(), z = RAD.pn.clone().applyQuaternion(Qh), x = V().crossVectors(y, z).normalize(); z.crossVectors(x, y).normalize();
    const Qw = p._qCuerpo('wrist.R'), Qi = Qw.clone().invert(), c = p._puñoC('R').sub(p._local('wrist.R')).applyQuaternion(Qi); p.pegar(RA, 'wrist.R', c); RA.quaternion.copy(Qi.multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)))); }

  // -------------------------------------------------------------- la sombra de contacto de cada bota (la del sol, a 1,5 cm por punto, se queda corta justo debajo de la suela)
  const CO = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vQ; void main() { vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vQ; void main() { float d = pow(pow(abs(vQ.x), 2.4) + pow(abs(vQ.y), 2.4), 1.0 / 2.4); gl_FragColor = vec4(0.012, 0.010, 0.009, 0.86 * (1.0 - smoothstep(0.38, 1.0, d))); }' }), 8);
  CO.frustumCulled = false; CO.renderOrder = 2; G.add(CO); const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _n = V(), _x = V();
  function contacto(i, f, ve) {                                    // sobre el terreno, con su pendiente; se aclara y se encoge cuando el pie sube
    const k = ve ? 1 - sm(0.0, 0.06, f.alza || 0) : 0, x = f.x + Math.sin(f.yaw) * 0.055, z = f.z + Math.cos(f.yaw) * 0.055; _n.set(...SIT.normal(x, z, 0.12)); _x.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)); const zz = V().crossVectors(_x, _n).normalize(); _x.crossVectors(_n, zz);
    _m.makeBasis(_x.multiplyScalar(0.27 * k + 1e-5), _n.clone(), zz.multiplyScalar(0.47 * k + 1e-5)).setPosition(x, hT(x, z) + 0.012, z); CO.setMatrixAt(i, _m); void _q;
  }

  // -------------------------------------------------------------- un fotograma
  const FR = new THREE.Frustum(), MF = new THREE.Matrix4(), ES = new THREE.Sphere(V(0, 0, 0), 2.9);              // a quien no sale (ni su sombra), ni se le mueve ni se pinta
  const veo = (x, y, z, r) => { ES.center.set(x, y, z); ES.radius = r; return FR.intersectsSphere(ES); };
  for (const p of Object.values(P)) for (const m of [p.traje[1], p.traje[2], p.traje[3]]) m.castShadow = false;
  let ult = null; const memo = new Map();
  function pose(n, t, L) { const q = POSE[n](t, L); C.pon(P[n], q, t); return q; }
  function set(t, cam) {
    FR.setFromProjectionMatrix(MF.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const L = linea(t), vi = palas(t), tv = kr(t) > 0.5 ? t - T.end : t;
    let ic = 0; CO.visible = false; for (const n in P) { const w0 = W[n]; if (!(P[n].G.visible = veo(w0.x + 0.6, hT(w0.x, w0.z) + 0.8, w0.z + 0.2, 2.7))) { contacto(ic++, { x: w0.x, z: w0.z, yaw: 0 }, false); contacto(ic++, { x: w0.x, z: w0.z, yaw: 0 }, false); continue; } const q = pose(n, t, L); CO.visible = true; contacto(ic++, q.pies.L, true); contacto(ic++, q.pies.R, true); const a = P[n].aire, w = V(-0.75, 0.12, -0.66).applyAxisAngle(C.UP, -q.yaw); const h = V(...S.heli(t).pos), dx = q.x - h.x, dz = q.z - h.z, d = Math.hypot(dx, dz); w.lerp(V(dx / d, 0.1, dz / d).applyAxisAngle(C.UP, -q.yaw), cl(vi - 0.3)); a.uVi.value = vi * (0.85 + 0.3 * nz(t, P[n].sem, 0.5)); a.uTv.value = tv; a.uDv.value.copy(w); }
    CO.instanceMatrix.needsUpdate = true;
    if (cable.visible = P.iker.G.visible) tiendeCable(t);
    const S1 = [BO, BO.clone().add(V(-0.16, -0.012, 0)), BO.clone().add(V(-0.36, -0.24, 0.05)), ...suelo, V(-1.5, hT(-1.5, 4.95) + 0.36, 4.95), L.n1.clone().addScaledVector(L.eja, -0.12), L.n1, L.n2, L.n2.clone().lerp(L.m1, 0.5).add(V(0, -0.06, 0)), L.m1.clone().addScaledVector(L.D, -0.14), L.m1, L.m2.clone().addScaledVector(L.D, -0.12)];
    if (MG.manga(veo(1.2, 0.3, 5.0, 5.6))) MG.set(S1, L); MG.chorro(t, tv, t > TA ? abre : [-9, cierra[0]], cam, linea, t > TA ? T.end : 0);
    ult = t;
  }
  function ancla(n, t) {
    const kk = n + Math.round(t * 1000); if (memo.has(kk)) return memo.get(kk); if (t !== ult) pose('iker', t); P.iker.G.updateMatrixWorld(true);
    for (const [m, v] of [['radio', RA.localToWorld(PUNTA.clone())], ['cabeza', P.iker.bone.head.localToWorld(V(0, P.iker.info.top + 0.05 - P.iker.rest.head.h.y, P.iker.info.cz - P.iker.rest.head.h.z))]]) memo.set(m + Math.round(t * 1000), [v.x, v.y, v.z]);
    if (t !== ult && ult !== null) pose('iker', ult); return memo.get(kk);
  }
  const donde = t => Object.keys(P).map(n => { const b = planta(n, t); return [n, b.x, b.z]; });
  return { G, set, ancla, donde, P, linea };
}
