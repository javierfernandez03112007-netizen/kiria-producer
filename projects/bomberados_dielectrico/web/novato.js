// EL JOVEN, el protagonista: su cuerpo, sus tres herramientas y QUIÉN MANDA EN CADA MOMENTO. Aquí NO se actúa: la actuación va en tres partes, cada una en su archivo (PLAN_ESCENA.md, 7.3):
//   novato_banqueta.js  parteBanqueta(X)   de TB.pon, por el fotograma 0, hasta TB.toca − 0,25     ('pie', 'sube', 'mira')
//   novato_rescate.js   parteRescate(X)    de TB.toca − 0,25 a TB.cambioE + 0,35                   ('sujeta', 'pertiga', 'tiron')
//   novato_suelo.js     parteSuelo(X)      de TB.vaCizalla[0] a TB.pon                             ('cizalla', 'columna', 'puerta', 'saluda', 'trae')
// Cada parte: parteX(X) → { pon(t, s) → E }   con s = S.nov(t) y E:
//   { q: estado de C.pon, cara: { gestos de CARA.set; además «sonrie» −1…1 }, foco: Vector3 del mundo al que miran los OJOS, visera: 1 bajada … 0 subida, botas: [[x, z, yaw°, k]…] (suelas apoyadas EN EL TABLERO), guantes: Vector3 (opcional, para el rótulo),
//     coloca(t) → deja cada herramienta donde la lleva la mano (se llama DESPUÉS de poner el cuerpo; quien no se coloca, no se ve) }
// LAS COSTURAS: en X.guardia(t) (TB.toca − 0,25) y X.plantada(t) (TB.pon) las dos partes tienen que estar IGUAL: pies, manos y herramientas. Aquí se funden en 0,2 s.
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { puno } from './pertiga_kit.js';
import { makePertiga, PIES, Z as ZP } from './pertiga.js';
import { makeCizalla } from './cizalla.js';
import { makeBanqueta } from './banqueta.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { cl, mx, sm, GR, sitio, enMano, alMundo, funde, quieto, on } from './actor.js';
import { parteBanqueta } from './novato_banqueta.js';
import { parteRescate } from './novato_rescate.js';
import { parteSuelo } from './novato_suelo.js';

// donde pisa en TB.pon: detrás de la banqueta, mirando al hombre. La IZQUIERDA ya no se mueve hasta que se sube (es la bota del suelo del fotograma 0)
export const PISA_PON = { L: { x: 1.545, z: 0.900, yaw: -72 }, R: { x: 1.520, z: 0.610, yaw: -98 } };

export async function makeNovato(THREE, R, ctx) {
  const { S, SIT } = ctx, TB = S.TB, { BANQUETA: BQ } = SIT, B = await makeBombero(THREE, R, 'novato', { goma: true, pantalla: {} }), { P, C, CARA, PF, V, yCad, kH } = B, G = new THREE.Group(); G.name = 'novato'; G.add(B.G);
  const H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), PE = makePertiga(THREE, R, ctx), CZ = makeCizalla(THREE, R, ctx), KB = makeBanqueta(THREE, R, ctx);
  for (const o of [PE, CZ, KB]) { o.G.matrixAutoUpdate = false; G.add(o.G); }
  const AP = { L: puno(THREE, P, 'L', PE.OPC.mano), R: puno(THREE, P, 'R', PE.OPC.mano) }, AC = { L: puno(THREE, P, 'L', CZ.OPC.mano), R: puno(THREE, P, 'R', CZ.OPC.mano) };
  const EN_SITIO = new THREE.Matrix4().makeRotationY((BQ.yaw || 0) * GR).setPosition(BQ.x, 0, BQ.z);
  // cómo coge la pértiga cada mano: lo mismo de pie que horizontal (medido una vez en la postura de pertiga.js), para que el puño no cambie nunca de sitio en el tubo
  const relP = {}; { const o = PE.posturaPertiga(0, { N: B, A: AP }); C.pon(P, o.q, 0); for (const s of ['L', 'R']) relP[s] = enMano(AP[s]).invert().multiply(o.M); }
  const mete = (X, M) => { X.G.matrix.copy(M); X.G.visible = true; X.G.updateMatrixWorld(true); return M; };
  const pertigaEnMano = (s = 'R') => mete(PE, enMano(AP[s]).multiply(relP[s]));

  // ---------------------------------------------------------------- las dos posturas de costura
  const pieEn = s => ({ x: BQ.x + PIES[s][0], z: BQ.z + PIES[s][1], yaw: PIES[s][2] * GR, th: 0, alza: 0, y: BQ.alto }), botasTablero = ['L', 'R'].map(s => { const p = pieEn(s); return [p.x + 0.068 * Math.sin(p.yaw), p.z + 0.068 * Math.cos(p.yaw), PIES[s][2], 1]; });
  // la pértiga DE PIE en la derecha (el puño de delante, el gancho por encima del casco). en: [izquierda+, alto, delante] del puño respecto a sus pies · palma: hacia dónde mira (rumbo del mundo, grados) · cae: hacia dónde se vence la punta (mundo)
  const pertigaDePie = (b, h, { en = [-0.345, 1.10, 0.27], palma = 40, cae = [0, 1, 0], codo = [-0.75, -1, -0.30], hombro = [0, 0, 0] } = {}) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), p = V(b.x + (en[0] * c + en[2] * s) * kH, h + en[1] * kH, b.z + (-en[0] * s + en[2] * c) * kH); return AP.R.lleva(p, AP.R.qMano(V(Math.sin(palma * GR), 0, Math.cos(palma * GR)), V(...cae)), V(...codo), { hombro }); };
  const HOMBRE = V(SIT.ELECTRICISTA.x, 1.56, SIT.ELECTRICISTA.z + 0.05);
  // EN GUARDIA: de pie en el tablero, vuelto hacia el hombre, la pértiga de pie en la derecha y la izquierda lista
  const guardia = t => { const b = { x: BQ.x + 0.030, z: BQ.z - 0.105, yaw: -52 * GR }, w = on(t, 5, 0.17), re = Math.sin(t * 1.9);
    return { q: { x: b.x + 0.010 * w, z: b.z, yaw: b.yaw, y: BQ.alto + yCad - 0.030 + 0.003 * re, pel: [0.03, 0, 0.018 * w], tro: [0.08 + 0.012 * re, -0.10, -0.022 * w], cab: [0, 0, 0], pies: { L: pieEn('L'), R: pieEn('R') }, rods: [], mira: [[-9, HOMBRE]],
      R: [[1, pertigaDePie(b, BQ.alto)]], L: [[1, H.dirs({ ua: [0.34, -1, 0.18], la: [0.10, -0.42, 0.95], dir: [-0.05, -0.20, 1], pal: [-0.75, -0.55, 0.1], puno: 0.28, hombro: [0, 0, 0.05] })]] },
      cara: { abre: 0.10, cejas: 0.25, ceno: 0.35, ojoAbre: 0.35, dolor: 0.20 }, foco: HOMBRE, visera: 1, botas: botasTablero, coloca: () => pertigaEnMano('R') }; };
  // RECIÉN PLANTADA la banqueta: agachado detrás de ella, la izquierda todavía en el canto del tablero, la pértiga en la derecha, y ya mira al hombre
  const CANTO = V(BQ.x + BQ.lado / 2 - 0.02, BQ.alto + 0.004, BQ.z + 0.06), pisaPon = s => ({ x: PISA_PON[s].x, z: PISA_PON[s].z, yaw: PISA_PON[s].yaw * GR, th: 0, alza: 0, y: 0 });
  const plantada = t => { const b = { x: 1.520, z: 0.765, yaw: -88 * GR };
    return { q: { x: b.x - 0.06, z: b.z, yaw: b.yaw, y: yCad - 0.175, pel: [0.30, 0, 0], tro: [0.52, 0.10, 0.05], cab: [-0.35, 0, 0], pies: { L: pisaPon('L'), R: pisaPon('R') }, rods: [], mira: [[-9, HOMBRE]],
      R: [[1, pertigaDePie(b, 0, { en: [-0.33, 1.00, 0.50], palma: -30 })]], L: [[1, (P, s) => H.en({ c: B.aB(CANTO), dir: V(-0.1, -0.35, 1), pal: V(0, -1, -0.2), codo: V(0.8, -0.4, -0.5), puno: 0.45, tope: 0.9 })(P, s)]] },
      cara: { abre: 0.30, cejas: 0.35, ceno: 0.45, ojoAbre: 0.5, dolor: 0.25 }, foco: HOMBRE, visera: 1, botas: [], coloca: () => pertigaEnMano('R') }; };

  // lo que recibe cada parte. AP: puños de la pértiga · AC: de la cizalla · PE, CZ, KB: las herramientas (KB: la banqueta) · mete(PE|CZ|KB, Matrix4): la deja ahí y se ve · N: B (persona.js) · M: los demás actores (ctx.M)
  const X = { THREE, R, ctx, S, T: S.T, TB, SIT, M: ctx.M, N: B, P, C, CARA, V, yCad, kH, H, AP, AC, PE, CZ, KB, ZP, EN_SITIO, HOMBRE, CANTO, mete, pertigaEnMano, pertigaDePie, guardia, plantada, pieEn, pisaPon, botasTablero, quieto: (b, t, o) => quieto(B, b, t, { H, sem: 5, ...o }) };
  const CAMBIO = TB.toca - 0.25, PARTES = { banqueta: parteBanqueta(X), rescate: parteRescate(X), suelo: parteSuelo(X) }, COSTURAS = [[CAMBIO, 0.20, 'banqueta'], [TB.pon, 0.16, 'suelo']];
  const cual = t => (t >= TB.pon || t < CAMBIO ? 'banqueta' : t < TB.cambioE + 0.35 ? 'rescate' : 'suelo');
  let U = null;
  function set(t, cam) {
    const s = S.nov(t), bq = S.banqueta(t), j = S.corriente(t).joven; B.G.visible = s.visible; PE.G.visible = CZ.G.visible = false; KB.G.visible = false; U = null;
    if (bq.visible && bq.suelta) mete(KB, EN_SITIO);
    if (!s.visible) { KB.pon({ suelo: 1, botas: [] }); return; }
    let E = PARTES[cual(t)].pon(t, s); for (const [t0, d, de] of COSTURAS) if (t >= t0 && t < t0 + d) E = funde(C, PARTES[de].pon(t, s), E, sm(t0, t0 + d, t));
    C.pon(P, alMundo(E.q), t); const f = E.cara || {}, mi = B.mira(E.foco || HOMBRE), sa = saltitos(t, 5, 0.02); sonrie(f.sonrie || 0); CARA.set({ ...f, parpado: Math.max(f.parpado || 0, parpadeo(t, 5)), mira: [mi[0] + sa[0], mi[1] + sa[1]] });
    PF.baja(E.visera ?? 1); if (cam) B.detalle(cam);
    KB.pon({ suelo: bq.suelta ? 1 : 0, botas: E.botas || [], luz: j.patas.map(k => 0.62 * k), tablero: j.tablero, baja: true });
    if (E.coloca) E.coloca(t); G.updateMatrixWorld(true); U = { t, s, E };
  }
  // ---------------------------------------------------------------- lo que leen los rótulos, la corriente y los demás (valen para el último set)
  const hue = n => P.bone[n].localToWorld(V(0, 0, 0)), palma = s => B.deB(H.centro(s));
  const ancla = n => { if (!U) return null; if (n === 'cara') return B.deB(B.ojosB()).toArray(); if (n === 'guantes') { if (U.E.guantes) return U.E.guantes.toArray(); const a = palma('L'), b = palma('R'); return (a.distanceTo(b) < 0.62 ? a.lerp(b, 0.5) : b).toArray(); } if (n === 'gancho') return PE.G.visible ? PE.gancho.centro.clone().applyMatrix4(PE.G.matrix).toArray() : null; if (n === 'manoL' || n === 'manoR') return palma(n[4]).toArray(); if (n === 'hombroL' || n === 'hombroR') return hue(`upperarm01.${n[6]}`).toArray(); return null; };
  // por DENTRO del cuerpo: del puño derecho (la pértiga) al hombro, al pecho, a la pelvis y a cada suela (encima del tablero si está subido)
  const camino = () => { if (!U) return null; const q = alMundo(U.E.q), pierna = s => ['upperleg01', 'lowerleg01', 'foot'].map(n => hue(`${n}.${s}`).toArray()).concat([(() => { const p = hue(`foot.${s}`); return [p.x + 0.05 * Math.sin(q.pies[s].yaw), (q.pies[s].y || 0) + 0.004, p.z + 0.05 * Math.cos(q.pies[s].yaw)]; })()]); return { brazo: [palma('R'), hue('wrist.R'), hue('lowerarm01.R'), hue('upperarm01.R')].map(v => v.toArray()), tronco: ['spine01', 'spine03', 'spine05', 'root'].map(n => hue(n).toArray()), L: pierna('L'), R: pierna('R') }; };
  return { G, set, ancla, camino, KB, N: B, X, get E() { return U && U.E; }, cual };
}
