// EL BOMBERO DE LA CESTA: el protagonista de «Le cortan el agua», SOLO a 20 m de altura. TODO es función pura de t.
//   const H = await makeHeroe(THREE, R, { S, T, M, SIT, … }) → { G, set(t, cam), ancla('cabeza' | 'boca' | 'radio' | 'ptt' | 'antena', t) → [x, y, z] }
// Cuerpo: esqueleto por parámetros (heroe_cuerpo.js) con el traje de volumen del kit (heroe_traje.js, la máscara colgada del pecho). Cara: heroe_cara.js (malla fina de MakeHuman con bocas que hablan,
// horneada en heroe_cara.json). La emisora y su mano izquierda: emisora.js. Vive en el marco de la cesta (SIT.matrizCesta): origen en el centro del suelo; todo se calcula ahí.
// Las dos posturas: «cañón» (kc = 1: principio, vuelta del agua, pregunta y final) y «sitio» (kc = 0: medio paso atrás, con la boca detrás de SIT.RADIO).
import { cl, mx, sm, pr, kf } from './estado.js';
import { makeCuerpo, on } from './heroe_cuerpo.js';
import { makeCara, silabas, habla, N3 } from './heroe_cara.js';

export async function makeHeroe(THREE, R, ctx) {
  const { S, T, M, SIT } = ctx, TB = S.TB, { CESTA, HEROE, RADIO, MONITOR } = SIT, GR = Math.PI / 180;
  await R.cargarCuerpos(['hombre']);
  const C = makeCuerpo(THREE, R), { V, UP } = C, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, eu = (x, y, z) => new Q4().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  const G = new THREE.Group(); G.name = 'heroe'; const K = new THREE.Group(); K.name = 'heroe_cesta'; K.matrixAutoUpdate = false; G.add(K);
  const P = C.bombero({ parque: 2, cuerpo: 'hombre', era: true, semilla: 3, suciedad: 0.85, piel: 0xb27a5e, cejas: 0x2a1a10, barba: 0.7, guantes: 0xa08a62 }); K.add(P.G);
  const CARA = await makeCara(THREE, P);

  // ---------------------------------------------------------------- la emisora y su mano izquierda (de otro módulo; mientras no exista, una caja)
  let EM = null; try { EM = await (await import('./emisora.js')).makeEmisora(THREE, R, { renderer: ctx.renderer, E: ctx.E, detalle: 1 }); } catch (e) { console.log('> heroe: sin emisora.js (' + e.message + '), va una caja'); }
  const caja = !EM; if (caja) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.13, 0.036), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.6 })), a = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.15, 10), m.material); a.position.set(0.018, 0.14, -0.006); m.castShadow = a.castShadow = true; g.add(m, a); EM = { G: g, set() {}, muneca: { p: [0.03, -0.09, -0.055], q: [0, 0, 0, 1] }, ptt: [-0.031, 0.022, 0], antena: [0.018, 0.215, -0.006], altavoz: [0, 0.01, 0.018] }; }
  K.add(EM.G); EM.G.matrixAutoUpdate = false;
  const v3 = a => (Array.isArray(a) ? V(...a) : V(a.x, a.y, a.z)), qd = q => (Array.isArray(q) ? new Q4(...q) : new Q4(q.x, q.y, q.z, q.w)), muP = v3(EM.muneca.p), muQ = qd(EM.muneca.q), pttL = v3(EM.ptt), antL = v3(EM.antena), altL = v3(EM.altavoz);
  if (!caja) {   // la mano izquierda del kit desaparece: se encoge dentro del puño de la manga
    const g = P.mesh.geometry, kG = P.mesh.material.indexOf(P.prendas.guantes), pos = g.attributes.position, w = P.rest['wrist.L'].h, e = P.rest['lowerarm02.L'].h, c = w.clone().lerp(e, 0.35);
    for (const u of g.groups) if (u.materialIndex === kG) for (let i = u.start; i < u.start + u.count; i++) { const j = g.index.getX(i); if (pos.getX(j) > 0) pos.setXYZ(j, c.x, c.y, c.z); }
  }

  // ---------------------------------------------------------------- medidas
  const yaw = HEROE.yaw * GR, h0 = { x: HEROE.x - CESTA.x, z: HEROE.z - CESTA.z, yaw }, adel = V(Math.sin(yaw), 0, Math.cos(yaw)), izq = V(Math.cos(yaw), 0, -Math.sin(yaw));
  const yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y, RL = V(RADIO.x - CESTA.x, RADIO.y - CESTA.y, RADIO.z - CESTA.z);
  const bocaL = CARA.boca;                                                                                                                        // la boca, en el marco del hueso de la cabeza
  const agarre = t => { const a = M.escala && M.escala.agarre && M.escala.agarre(t); if (a) return v3(a).applyMatrix4(K.matrix.clone().invert()); return V(MONITOR.x - CESTA.x, MONITOR.y - CESTA.y, MONITOR.z - CESTA.z + 0.42); };
  const inv = new M4(), enK = p => p.applyMatrix4(K.matrixWorld), aB = p => P.mesh.worldToLocal(enK(p.clone()));                                   // marco de la cesta → mundo → cuerpo
  const deB = p => P.mesh.localToWorld(p.clone()).applyMatrix4(inv.copy(K.matrixWorld).invert());                                              // cuerpo → marco de la cesta

  // ---------------------------------------------------------------- el guion del cuerpo (todo colgado de la voz). El final empalma con el principio: a partir de T.elite se cuenta hacia el 0
  const T9 = T.elite, ti = t => (t > T9 ? t - T.end : t);
  const CO = TB.corta + 0.5;                                        // cuándo se entera él: el primer medio segundo sigue gritando a la emisora, con la cara a la vista; luego mira la boca del cañón, que se queda seca
  const kC = t => { t = ti(t); return t < TB.vuelve - 0.5 ? 1 - sm(CO + 0.42, CO + 1.2, t) : sm(TB.vuelve - 0.2, TB.vuelve + 0.45, t); };          // 1 en el cañón
  const pega = (t, t0, d) => (t < t0 ? 0 : Math.exp(-(t - t0) / d) * Math.sin(Math.min(1, (t - t0) / 0.07) * Math.PI / 2));                     // un golpe que se apaga
  function guion(t0) {
    const t = ti(t0), r = S.reloj(t0), F = S.fuego(t0), kc = kC(t0), agua = S.chorro(t0);
    const mano = t < T.preguntan ? 1 - sm(CO + 0.5, CO + 0.8, t) : sm(T.ahora, T.ahora + 0.5, t);                     // la derecha en la empuñadura
    const tiron = Math.exp(-(((t - CO - 0.34) / 0.1) ** 2)) * 0.09;                                                                      // le da un tirón al cañón muerto
    const cubre = sm(CO + 0.5, Math.max(CO + 1.15, T.grita + 0.05), t) * (1 - sm(TB.atras + 0.4, T.ahora, t)) + 0.0;                                          // el antebrazo contra el calor
    const miraC = sm(CO + 0.05, CO + 0.3, t) * (1 - sm(CO + 0.75, CO + 1.05, t));                                       // mira la boca del cañón, que se queda seca
    const grito = Math.max(sm(T.grita - 0.1, T.grita + 0.2, t) * (1 - sm(T.preguntan, T.preguntan + 0.4, t)), sm(TB.sale2 - 0.1, TB.sale2 + 0.1, t) * (1 - sm(TB.llega2, TB.llega2 + 0.3, t)), sm(-0.5, -0.3, t) * (1 - sm(CO - 0.1, CO + 0.15, t)));
    const duda = sm(T.y9, T.bombero2 + 0.35, t0) * (1 - sm(T9 + 0.2, T9 + 0.8, t0)), hombros = Math.max(sm(TB.duda1 - 0.12, TB.duda1 + 0.22, t0) * (1 - sm(TB.duda1 + 0.62, TB.duda1 + 0.85, t0)), sm(TB.duda2 - 0.1, TB.duda2 + 0.2, t0) * (1 - sm(T.comenta + 0.3, T.comenta + 0.8, t0)));
    const retro = pega(t, TB.vuelve, 0.35) * 0.9;                                                                                                // el retroceso cuando revienta el chorro
    return { t, r, F, kc, agua, mano, tiron, cubre, miraC, grito, duda, hombros, retro };
  }
  const jadeo = (r, t, f = 0.62) => Math.sin(r * f * 6.2832);                                                                                    // respiración fuerte (r: S.reloj)

  // los pies: clavados en cada postura; entre una y otra, dos pasos cortos
  const bC = { x: h0.x + adel.x * 0.16 + 0.03, z: h0.z + adel.z * 0.16 - 0.13, yaw }, bS = h0;
  const pC = { L: C.pie(bC, 0.17, 0.16, 0.16), R: C.pie(bC, -0.15, -0.2, -0.3) }, pS = { L: C.pie(bS, 0.17, 0.13, 0.18), R: C.pie(bS, -0.16, -0.15, -0.32) };
  function pies(t0) {
    const t = ti(t0), ida = [CO + 0.48, CO + 0.72], vta = [TB.vuelve + 0.02, TB.vuelve + 0.2];
    if (t < TB.vuelve - 0.3) return { R: C.paso(pC.R, pS.R, pr(t, ida[0], 0.3), 0.06), L: C.paso(pC.L, pS.L, pr(t, ida[1], 0.32), 0.06) };
    return { L: C.paso(pS.L, pC.L, pr(t, vta[0], 0.24), 0.05), R: C.paso(pS.R, pC.R, pr(t, vta[1], 0.26), 0.05) };
  }

  // ---------------------------------------------------------------- la emisora en el marco de la cesta: { p (centro), q }
  const marco = (d, incl) => { const y = V(0, 1, 0).addScaledVector(d, incl).normalize(), z = d.clone().negate(); z.addScaledVector(y, -z.dot(y)).normalize(); const x = V().crossVectors(y, z); return new Q4().setFromRotationMatrix(new M4().makeBasis(x, y, z)); };   // d: de la boca a la emisora
  const qFija = marco(adel, 0.2), cFija = RL.clone().sub(pttL.clone().applyQuaternion(qFija));                                                     // retrato: el PTT, justo en SIT.RADIO
  const HOLG = 0.058;                                                                                                                            // de los labios al altavoz
  const bocaFija = cFija.clone().add(altL.clone().applyQuaternion(qFija)).addScaledVector(adel, -HOLG);                                            // dónde tiene que estar la boca para hablarle
  function radio(g, bo, dirCab) {                                                                                                                 // bo: la boca · dirCab: hacia dónde mira la cabeza (marco de la cesta)
    const d = adel.clone().lerp(dirCab.clone().setY(0).normalize(), 0.35).normalize(), q = marco(d, 0.2), p = bo.clone().addScaledVector(d, HOLG + 0.004 * g.grito).sub(altL.clone().applyQuaternion(q)); p.y -= 0.006;
    const kf0 = 1 - g.kc; q.slerp(qFija, kf0); p.lerp(cFija, kf0);
    if (g.duda > 0.001) {                                                                                                                        // la enseña a un lado, encogiéndose de hombros: el pulgar queda por dentro, fuera de la vista
      const s = P._local('upperarm01.L'), y = V(0.22, 1, 0.12).normalize(), x = V(0.95, 0, 0.3); x.addScaledVector(y, -x.dot(y)).normalize(); const qb = new Q4().setFromRotationMatrix(new M4().makeBasis(x, y, V().crossVectors(x, y)));
      const pb = deB(s.clone().add(V(0.19, -0.10 + 0.06 * g.hombros, 0.33))), qk = qb.premultiply(new Q4().setFromAxisAngle(UP, P.G.rotation.y)); p.lerp(pb, g.duda); q.slerp(qk, g.duda);
    }
    return { p, q };
  }

  // ---------------------------------------------------------------- la postura entera
  const EST = { p: V(), q: new Q4(), boca: V(), cab: V() }; let ultimo = null;
  function pose(t0) {
    if (ultimo === t0) return EST; ultimo = t0;
    K.matrix.copy(SIT.matrizCesta(THREE, S, t0)); K.matrixWorldNeedsUpdate = true; G.updateMatrixWorld(true);
    const g = guion(t0), { r, kc } = g, res = jadeo(r), fr = 0.6 + 0.4 * (1 - kc), tem = on(r, 3, 1.9) * 0.006 * g.agua * kc;
    // tronco y cabeza en cada postura: [inclina, gira (+ a su izquierda, hacia el dron), ladea]
    const pel = [mx(0.05, 0.16, kc) - 0.12 * g.retro + 0.05 * g.miraC, mx(0.06, 0.16, kc), 0.02 * on(r, 1, 0.21)];
    const tro = [mx(0.10, 0.15, kc) - 0.10 * g.cubre * (1 - 0.4 * g.grito) - 0.14 * g.retro + 0.018 * res * fr + 0.07 * g.grito * (1 - kc) + tem + 0.5 * g.tiron - 0.1 * g.hombros, mx(0.10, 0.26, kc) - 0.7 * g.tiron + 0.02 * on(r, 5, 0.17), 0.02 * on(r, 2, 0.19) - 0.05 * g.hombros];
    // la cabeza: por defecto hacia el dron, a tres cuartos; mira el cañón cuando se seca, las llamas de reojo, la emisora con «este botón»
    const llamas = kf(t0, [[TB.boton - 0.6, 0.25], [TB.boton - 0.1, 0], [T.ptt + 0.25, 0], [T.push, 0.3], [T.pulsador, 0.12], [T.transmision, 0.35], [T.sirve - 0.05, 0]]) * sm(T.perdio, T.perdio + 0.1, t0) * (1 - sm(T.sirve, T.sirve + 0.1, t0));
    const alza = (1 - kc) * (1 - sm(T.preguntan + 0.5, T.corto, t0) * (1 - sm(T.dure, T.ahora3 - 0.1, t0))) * (1 - g.miraC);                          // cuando el dron mira desde arriba, levanta la cara hacia él
    const cab = [mx(0.02, -0.34, kc) - 0.36 * alza - 0.12 * g.grito + 0.12 * g.miraC + 0.02 * on(r, 6, 0.31) - 0.012 * res, mx(0.62, 0.66, kc) + 0.14 * alza - 0.75 * g.miraC - 0.3 * llamas + 0.05 * on(r, 7, 0.23) + 0.18 * g.duda + 0.16 * g.cubre, 0.03 * on(r, 8, 0.27) + 0.07 * g.grito - 0.14 * g.hombros];
    const b = { x: mx(bS.x, bC.x, kc), z: mx(bS.z, bC.z, kc) };
    const q = { x: b.x + adel.x * (0.05 * g.tiron - 0.1 * g.retro) + izq.x * 0.012 * on(r, 9, 0.24), z: b.z + adel.z * (0.05 * g.tiron - 0.1 * g.retro) + izq.z * 0.012 * on(r, 9, 0.24), yaw, y: yCad - mx(0.03, 0.055, kc) + 0.004 * res, pel, tro, cab, pies: pies(t0), L: [[1, () => {}]], R: [[1, () => {}]] };
    // con la emisora fija en SIT.RADIO, el cuerpo se coloca para tener la boca detrás de ella
    const kF = (1 - kc) * (1 - g.miraC);
    if (kF > 0.001) for (let i = 0; i < 2; i++) { C.pon(P, q, t0); const m = deB(P._local('head').add(bocaL.clone().applyQuaternion(P._qCuerpo('head')))); q.x += (bocaFija.x - m.x) * kF; q.z += (bocaFija.z - m.z) * kF; q.y += Math.max(-0.09, Math.min(0.0, bocaFija.y + 0.004 * res - m.y)) * kF; }
    const izquierda = P => {
      P.girar('clavicle.L', 0, 0, 0.05 + 0.02 * res + 0.3 * g.hombros);
      const Qc = P._qCuerpo('head'), bo = deB(P._local('head').add(bocaL.clone().applyQuaternion(Qc))), dc = V(0, 0, 1).applyQuaternion(Qc).applyAxisAngle(UP, yaw), E = radio(g, bo, dc);
      EST.p.copy(E.p); EST.q.copy(E.q); EST.boca.copy(bo);
      const W = aB(muP.clone().applyQuaternion(E.q).add(E.p)), qm = E.q.clone().multiply(muQ), dedos = V(0, 1, 0).applyQuaternion(qm).applyAxisAngle(UP, -yaw), S0 = P._local('upperarm01.L');
      // el codo, por donde pide la mano: abajo y un poco afuera
      const co = W.clone().addScaledVector(dedos, -0.27).sub(S0); P.ik('L', W, co.add(V(0.12, -0.14, -0.02)));
      const el = P._local('lowerarm01.L'); P.apuntar(['wrist.L'], W.clone().sub(el).normalize().lerp(dedos, 0.35)); if (caja) { P._mano('L', dedos, V(0, 0, 1).applyQuaternion(qm).applyAxisAngle(UP, -yaw)); P.puño('L', 0.7); }
    };
    const pA = agarre(t0).addScaledVector(adel, -g.tiron), ejeA = M.escala && M.escala.agarreEje ? V(...M.escala.agarreEje(t0)) : V(1, 0, 0.25);
    // la derecha en la empuñadura, con el codo bajo y pegado (empuja contra el retroceso)
    const empuna = (p, e) => (P, s) => { P.girar('clavicle.R', 0, 0.12, 0.02 - 0.22 * g.hombros); const ej = e.clone().applyAxisAngle(UP, -P.G.rotation.y).normalize(), a = P.mesh.worldToLocal(p), md = a.clone().sub(P._local('upperarm01.R')).setY(0).normalize(); md.addScaledVector(ej, -md.dot(ej)).normalize(); P._agarrar('R', a, md.addScaledVector(UP, 0.12), V(0, -1, 0), V(-0.55, -1, -0.35), ej, 0.9); };
    const suelta = C.lleva(P => P._local('spine02').add(V(-0.27, -0.12 + 0.01 * res, 0.24)), V(0.35, 0.05, 1), V(0.8, -0.5, 0), V(-1, -0.6, -0.3), 0.62);
    q.L = [[1, izquierda]]; q.R = [[1, (P, s) => { P.girar('clavicle.R', 0, 0, -0.02 * res - 0.22 * g.hombros); suelta(P, s); }], [g.mano, empuna(enK(pA.clone()), ejeA)], [g.cubre, C.cubre(0.03 + 0.006 * res, 0.01)]];
    C.pon(P, q, t0);
    EM.G.matrix.compose(EST.p, EST.q, V(1, 1, 1)); EM.G.matrixWorldNeedsUpdate = true; G.updateMatrixWorld(true);
    EST.cab.copy(deB(P._local('head').add(V(0, 0.16, 0.02).applyQuaternion(P._qCuerpo('head'))))); EST.g = g;
    return EST;
  }
  // ---------------------------------------------------------------- la cara: lo que dice, lo que grita, y hacia dónde mira
  const LIN = T.L || await (await fetch('../tiempos.json')).json(), pal = (l, a, b, f, largo) => silabas(LIN[l - 1].words.slice(a, b), f, largo), g3 = (t, L) => L.map(([dt, d, v, f]) => ({ t: t + dt, d, v, f, junta: 0 }));
  const EV = habla([
    ...g3(0, [[-0.42, 0.07, 'a', 0.8], [-0.29, 0.06, 'o', 0.9], [-0.05, 0.17, 'a', 1.1], [0.27, 0.12, 'o', 1.05], [0.5, 0.1, 'o', 0.7]]),                 // el grito del primer fotograma: «¡ahora no!» con la boca abierta en el 0
    ...g3(T.grita, [[-0.02, 0.07, 'a', 0.95], [0.12, 0.06, 'o', 0.9], [0.28, 0.1, 'a', 1.1]]), ...g3(T.no, [[0.06, 0.16, 'o', 1.15], [0.34, 0.16, 'o', 1.1]]), ...g3(T.preguntan, [[0.0, 0.1, 'a', 0.9], [0.22, 0.1, 'o', 0.9]]),
    ...pal(5, 0, 3, 0.66), ...pal(5, 3, 9, 0.92), ...pal(6, 6, 8, 1.15, 1.1)]);
  const fijo = (r, k) => { const u = r / k, i = Math.floor(u), h = Math.sin(i * 91.7) * 43758.5; return [i, u - i, h - Math.floor(h)]; };
  function cara(t0, g) {
    const { t, r } = g, h = EV(t), v = cl(h.abre), jad = 0.5 + 0.5 * jadeo(r), habl = sm(0.05, 0.3, v), gr = g.grito, mudo = sm(TB.suelta, TB.suelta + 0.2, t0) * (1 - sm(TB.pulsa2, TB.pulsa2 + 0.3, t0));
    const [, f1, h1] = fijo(r + 40, 2.3), par = Math.max(0, 1 - Math.abs(f1 - 0.2 - 0.6 * h1) * 2.3 / 0.085) * (1 - 0.8 * gr);                                    // parpadeos
    const reojo = kf(t0, [[TB.boton - 0.7, 1], [TB.boton - 0.25, 1], [TB.boton - 0.12, 0], [T.ptt + 0.3, 0], [T.ptt + 0.42, 1], [T.pulsador - 0.3, 1], [T.pulsador - 0.18, 0], [T.transmision - 0.1, 0], [T.transmision + 0.02, 1], [T.sirve - 0.12, 1], [T.sirve, 0]]) * (t0 < T.sirve + 1 && t0 > T.perdio ? 1 : 0);
    const mirR = sm(TB.boton - 0.25, TB.boton - 0.1, t0) * (1 - sm(T.sirve + 1, T.sirve + 1.2, t0)) * (1 - reojo), [i2, f2] = fijo(r + 9, 0.83), sac = Math.sin(i2 * 12.9) * 0.05 * (1 - sm(0.93, 1, f2)) + Math.sin((i2 + 1) * 12.9) * 0.05 * sm(0.93, 1, f2);
    const f = { abre: Math.max(v * (0.9 + 0.1 * gr), 0.10 + 0.13 * jad * (1 - habl)) * (1 - 0.75 * g.duda), ancha: h.ancha * 0.8 + 0.25 * gr + 0.12 * g.duda, u: h.u * 0.9, cierra: h.cierra * 0.9 + 0.55 * g.duda * (1 - v), eleva: 0.75 * gr + 0.18 + 0.25 * mudo * v + 0.2 * h.abre, cuello: 0.9 * gr + 0.15 * v + 0.25 * mudo * v,
      ceno: 0.55 + 0.45 * gr - 0.55 * g.duda + 0.2 * mudo, dolor: 0.45 * (1 - gr) + 0.5 * g.hombros, cejas: 0.9 * g.hombros + 0.12 * g.duda, entorna: 0.30 + 0.35 * gr * v + 0.05 * reojo - 0.3 * g.duda, ojoAbre: 0.35 * g.duda, parpado: par };
    // la mirada: al dron; a las llamas, de reojo (a su derecha); a la emisora, delante y abajo
    f.mira = [mx(mx(0.18, -0.40, reojo), -0.40, mirR) + sac + 0.12 * g.duda - 0.1 * g.miraC, mx(mx(0.02, -0.20, reojo), -0.30, mirR) + sac * 0.4 - 0.2 * g.miraC + 0.1 * g.duda];
    return f;
  }
  // ---------------------------------------------------------------- el arnés: del cinturón a la anilla de la cesta, un cabo con dos mosquetones (cuelga como pesa)
  const NC = 30, NR = 8, cabG = new THREE.BufferGeometry(), cabP = new Float32Array((NC + 1) * NR * 3), cabN = new Float32Array((NC + 1) * NR * 3), cabU = new Float32Array((NC + 1) * NR * 2), cabI = []; for (let i = 0; i < NC; i++) for (let j = 0; j < NR; j++) { const a = i * NR + j, b = i * NR + (j + 1) % NR; cabI.push(a, b, a + NR, b, b + NR, a + NR); } for (let i = 0; i <= NC; i++) for (let j = 0; j < NR; j++) { cabU[(i * NR + j) * 2] = j / NR; cabU[(i * NR + j) * 2 + 1] = i / NC; }
  cabG.setAttribute('position', new THREE.BufferAttribute(cabP, 3)); cabG.setAttribute('normal', new THREE.BufferAttribute(cabN, 3)); cabG.setAttribute('uv', new THREE.BufferAttribute(cabU, 2)); cabG.setIndex(cabI);
  const mCab = new THREE.MeshStandardMaterial({ color: 0xc8411c, roughness: 0.85 }); mCab.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCu = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCu;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float h = fract(vCu.x * 2.0 + vCu.y * 46.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.50, 0.40), step(h, 0.22)) * (0.75 + 0.25 * sin(vCu.y * 900.0)); }'); }; mCab.customProgramCacheKey = () => 'heroe_cabo';
  const cabo = new THREE.Mesh(cabG, mCab); cabo.castShadow = cabo.receiveShadow = true; cabo.frustumCulled = false; K.add(cabo);
  const mMos = new THREE.MeshStandardMaterial({ color: 0xc3c7cb, metalness: 1, roughness: 0.3 }), gMos = (() => { const c = new THREE.CatmullRomCurve3([[0, 0.05, 0], [0.022, 0.038, 0], [0.02, -0.03, 0], [0, -0.05, 0], [-0.016, -0.035, 0], [-0.018, 0.036, 0]].map(p => V(...p)), true); return new THREE.TubeGeometry(c, 40, 0.0052, 8, true); })(), mosq = [0, 1].map(() => { const m = new THREE.Mesh(gMos, mMos); m.castShadow = true; K.add(m); return m; });
  const cint = V(0.15, 1.022, 0.185).sub(P.rest.spine05.h), LCAB = 1.12;
  function ponCabo(t) {
    const a = P.bone.spine05.localToWorld(cint.clone()).applyMatrix4(inv.copy(K.matrixWorld).invert()), an = M.escala && M.escala.ancla && M.escala.ancla('anilla', t), b = an ? v3(an).applyMatrix4(inv.copy(K.matrix).invert()) : V(-0.61, 0.77, 0.3); b.y -= 0.028;
    const r = S.reloj(t), d = b.clone().sub(a), h = V(d.x, 0, d.z).normalize(), n = V(-h.z, 0, h.x), A = a.clone().add(V(0, -0.055, 0)).addScaledVector(h, 0.02), B = b.clone().add(V(0, -0.06, 0)).addScaledVector(h, -0.02), L = A.distanceTo(B), sag = Math.min(0.5, Math.sqrt(Math.max(0.0004, (LCAB * LCAB - L * L) * 0.19))), pt = u => A.clone().lerp(B, u).add(V(0, -4 * sag * u * (1 - u), 0)).addScaledVector(n, 0.02 * Math.sin(r * 2.3 + 2) * Math.sin(Math.PI * u));
    for (let i = 0; i <= NC; i++) { const u = i / NC, p = pt(u), g = pt(u + 0.01).sub(pt(u - 0.01)).normalize(), w = V().crossVectors(g, n).normalize(); for (let j = 0; j < NR; j++) { const f = j / NR * 6.2832, c = Math.cos(f), s = Math.sin(f), k = (i * NR + j) * 3, x = n.x * c + w.x * s, y = n.y * c + w.y * s, z = n.z * c + w.z * s, R0 = 0.0062; cabP[k] = p.x + x * R0; cabP[k + 1] = p.y + y * R0; cabP[k + 2] = p.z + z * R0; cabN[k] = x; cabN[k + 1] = y; cabN[k + 2] = z; } }
    cabG.attributes.position.needsUpdate = cabG.attributes.normal.needsUpdate = true; const gy = Math.atan2(h.x, h.z); mosq[0].position.copy(a).lerp(A, 0.5); mosq[1].position.copy(b).lerp(B, 0.5); mosq[0].rotation.set(0, gy + 1.57, 0.25); mosq[1].rotation.set(0, gy + 1.57, -0.25);
  }
  // el casco ha visto muchos fuegos: tizne arriba y por detrás, roces hasta el plástico y polvo
  P.G.traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.isMeshPhysicalMaterial || m.userData.tizne || !(o.parent && o.parent.name === 'casco2')) return; m.userData.tizne = 1; const oro = m.metalness > 0.5;
    m.onBeforeCompile = s => { s.uniforms.uN3 = { value: N3(THREE) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCp = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCp; float hC(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } uniform highp sampler3D uN3; float nC(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uN3, (i + f + 0.5) / 32.0).r; } float kMug = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float a = nC(vCp * 17.0 + 3.0) * 0.6 + nC(vCp * 43.0) * 0.28 + nC(vCp * 120.0) * 0.12, tz = smoothstep(0.44, 0.80, a + 0.10 * smoothstep(0.02, 0.13, vCp.y)), pi = smoothstep(0.76, 0.82, nC(vCp * 480.0)) * smoothstep(0.52, 0.72, nC(vCp * 22.0 + 9.0)), ra = smoothstep(0.80, 0.86, nC(vec3(vCp.x * 40.0 + vCp.y * 60.0, vCp.y * 900.0 + vCp.z * 500.0, vCp.z * 30.0))) * smoothstep(0.5, 0.7, nC(vCp * 14.0 + 21.0));
        kMug = clamp(tz * ${oro ? '0.5' : '0.72'} + 0.5 * pi, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.045, 0.036), ${oro ? '0.35' : '0.58'} * tz + 0.4 * pi); diffuseColor.rgb = mix(diffuseColor.rgb, ${oro ? 'vec3(0.20, 0.17, 0.12)' : 'vec3(0.72, 0.62, 0.40)'}, ra * 0.5); diffuseColor.rgb *= 0.93 + 0.10 * nC(vCp * 8.0); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.72, kMug);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - 0.75 * kMug;\n#endif'); }; m.customProgramCacheKey = () => 'heroe_casco' + oro; m.needsUpdate = true; });
  // ---------------------------------------------------------------- el resplandor de las llamas en el traje, el casco y la cara (sin luces nuevas): le viene de la fachada, a su derecha
  const UF = { uFuD: { value: V(0, 0, 1) }, uFuC: { value: V(0, 0, 0) } }, hechos = new Set(), dF = V(0.42, 0.16, -0.9).normalize();
  const fuego = m => { if (!m || hechos.has(m) || !m.isMeshStandardMaterial || m.userData.sinFuego) return; hechos.add(m); const f = m.onBeforeCompile, k = m.customProgramCacheKey, k0 = k ? k.call(m) : '';
    m.onBeforeCompile = (s, r) => { if (f) f.call(m, s, r); Object.assign(s.uniforms, UF); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uFuD, uFuC; const float kBri = ${(m.userData.brilloFuego ?? 1).toFixed(2)};`).replace('#include <opaque_fragment>', '{ float dl = dot(normal, uFuD), nl = smoothstep(-0.25, 1.0, dl); nl *= nl; vec3 hv = normalize(uFuD + normalize(vViewPosition)); float ro = max(0.12, roughnessFactor), sp = pow(max(0.0, dot(normal, hv)), 2.0 / (ro * ro * ro * ro) * 0.25 + 2.0) * mix(0.015, 0.8, (1.0 - ro) * (1.0 - ro) * (1.0 - ro)); outgoingLight += uFuC * (diffuseColor.rgb * nl * mix(0.3, 1.0, kBri) + kBri * sp * smoothstep(0.0, 0.35, dl)); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => k0 + '|fu' + (m.userData.brilloFuego ?? 1); m.needsUpdate = true; };
  G.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(fuego); });
  const luzFuego = (t, cam) => { const r = S.reloj(t), k = 1.5 * Math.pow(S.fuego(t), 1.6) * (0.82 + 0.10 * Math.sin(r * 21) + 0.08 * Math.sin(r * 34.7 + 1) + 0.07 * Math.sin(r * 9.1)); UF.uFuC.value.set(1.0, 0.40, 0.09).multiplyScalar(k); if (cam) UF.uFuD.value.copy(dF).transformDirection(cam.matrixWorldInverse); };

  if (P.ajustaCorreas) { P.ajustaCorreas([() => pose(TB.boton + 0.5), () => pose(TB.corta - 0.2), () => pose(TB.corta + 1.5)]); ultimo = null; }

  const _f = new THREE.Frustum(), _m = new M4(), _e = new THREE.Sphere(); let tVe = null;      // tVe: el instante que se está viendo
  function set(t, cam) {
    tVe = t; const c = SIT.matrizCesta(THREE, S, t); _e.center.set(0, 0.9, 0.1).applyMatrix4(c); _e.radius = 1.9;
    if (cam) { _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_m); G.visible = _f.intersectsSphere(_e); if (!G.visible) return; }
    if (cam) { _e.center.y += 0.75; const px = 960 / (Math.max(0.5, cam.position.distanceTo(_e.center)) * Math.tan(cam.fov * GR / 2)), si = window.HEROE_FINO ?? px > 330; P.trajeFino(si); CARA.fino(si); }      // de lejos (menos de 0,33 px por mm), las mallas ligeras
    const e = pose(t); ponCabo(t); CARA.set(cara(t, e.g)); luzFuego(t, cam); EM.set({ dedo: S.dedo(t), led: S.led(t), boton: S.boton ? S.boton(t) : 0 });
  }
  // preguntar dónde estaba en OTRO instante (los aros de la voz nacen en la antena) no puede dejarlo en esa postura: se apunta la respuesta y vuelve a la del fotograma
  const DICHO = new Map();
  function ancla(n, t) {
    let r = t === tVe ? null : DICHO.get(t);
    if (!r) {
      const e = pose(t), w = v => { const p = v.clone().applyMatrix4(K.matrix); return [p.x, p.y, p.z]; }, de = l => l.clone().applyQuaternion(e.q).add(e.p);
      r = { cabeza: w(e.cab), boca: w(e.boca), radio: w(e.p), ptt: w(de(pttL)), antena: w(de(antL)) };
      if (t !== tVe) { DICHO.set(t, r); if (tVe !== null) pose(tVe); }
    }
    return r[n] || null;
  }
  return { G, set, ancla, dbg: { CARA, P, EM, K, pose, C } };
}
