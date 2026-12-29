// LA VETERANA, la que corta la luz: su cuerpo, la alfombra, la pinza y la maneta, y QUIÉN MANDA EN CADA MOMENTO. Aquí NO se actúa: la actuación va en dos partes, cada una en su archivo (PLAN_ESCENA.md, 7.4):
//   veterana_llega.js     parteLlega(X)      de TB.vetEntra a TB.abre        ('corre', 'busca', 'pinza')
//   veterana_fusibles.js  parteFusibles(X)   de TB.abre al final             ('fusibles', 'aparta', 'extractor', 'puerta')
// Cada parte: parteX(X) → { pon(t, s) → E }   con s = S.vet(t) y E:
//   { q: estado de C.pon, cara: { gestos de CARA.set; además «sonrie» −1…1 }, foco: Vector3 del mundo al que miran los OJOS, visera: 1 bajada … 0 subida, botas: [[x, z, yaw°, k]…] (suelas apoyadas EN LA ALFOMBRA),
//     pinza: { abre: 0–1 } | null (la pinza se ve; la cifra la pone S.amp), garras: 0 muerden … 1 sueltas (la maneta), fus: [{ saca: 0–1, M: Matrix4|null }×3] (por defecto, S.saca),
//     coloca(t) → deja cada herramienta donde la lleva la mano (se llama DESPUÉS de poner el cuerpo; la que no se coloca, no se ve) }
// LA COSTURA: en X.enPinza(t) (TB.abre) las dos partes tienen que estar IGUAL: pies, mano y pinza cerrada en el cable. Aquí se funden en 0,2 s.
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { agarre } from './epi_electrico.js';
import { puno } from './pertiga_kit.js';
import { makeAlfombra } from './banqueta.js';
import { makePinza } from './pinza.js';
import { makeManos, makeSonrisa } from './novato_manos.js';
import { cl, mx, sm, GR, sitio, enMano, alMundo, funde, quieto, on } from './actor.js';
import { parteLlega } from './veterana_llega.js';
import { parteFusibles } from './veterana_fusibles.js';

export async function makeVeterana(THREE, R, ctx) {
  const { S, SIT } = ctx, TB = S.TB, { ALFOMBRA: AL, VET } = SIT, B = await makeBombero(THREE, R, 'veterana', { goma: true, pantalla: {} }), { P, C, CARA, PF, V, yCad, kH } = B, G = new THREE.Group(); G.name = 'veterana'; G.add(B.G);
  const H = makeManos(THREE, C, P), sonrie = makeSonrisa(THREE, P, CARA), KA = makeAlfombra(THREE, R, ctx), PZ = makePinza(THREE, R, ctx), MA = ctx.M.cuadro ? ctx.M.cuadro.maneta : null; G.add(PZ.G); KA.G.matrixAutoUpdate = false; G.add(KA.G);
  const AM = puno(THREE, P, 'R', { r: 0.0165, d: 0.104, n: 0.050 }), AZ = agarre(THREE, P, 'R', PZ.AGARRE.R.mano), EN_SUELO = new THREE.Matrix4().setPosition(AL.x, 0, AL.z);
  const mete = (O, M) => { O.G.matrix.copy(M); O.G.visible = true; O.G.updateMatrixWorld(true); return M; };
  const manetaEnMano = () => MA && mete(MA, enMano(AM));                                                 // la maneta, donde la lleva la mano derecha (marco de la maneta = marco de la pieza)
  const pinzaEnMano = () => { PZ.enMano(AZ); PZ.G.visible = true; PZ.G.updateMatrixWorld(true); };
  const rolloEn = (p, eje, gira = 0) => mete(KA, KA.enRollo.matriz(p, eje, gira));                       // la alfombra enrollada, en cualquier sitio (bajo el brazo): p centro, eje a lo largo

  // ---------------------------------------------------------------- la postura de costura: midiendo, las dos botas en la alfombra y la pinza en el cable
  const PO = PZ.POSTURA, bP = sitio(VET.pinza), piesP = B.pies(bP, 0.13, 0.05, 0.25, -0.13, -0.06, -0.25), wP = PZ.AGARRE.R.deMundo(PZ.EN_CABLE.M), LCD = PZ.pantalla.centro.clone().applyMatrix4(PZ.EN_CABLE.M), enGoma = f => ({ ...f, y: AL.grosor });
  const bota = f => [f.x + 0.068 * Math.sin(f.yaw), f.z + 0.068 * Math.cos(f.yaw), f.yaw / GR, 1];
  const enPinza = (t, { abre = 0 } = {}) => { const w = on(t, 9, 0.15), re = Math.sin(t * 1.7);
    return { q: { x: bP.x + PO.dx + 0.004 * w, z: bP.z + PO.dz, yaw: bP.yaw, y: AL.grosor + yCad - PO.baja + 0.002 * re, pel: PO.pel, tro: [PO.tro[0] + 0.008 * re, PO.tro[1], PO.tro[2]], cab: [-0.10, 0, 0], pies: { L: enGoma(piesP.L), R: enGoma(piesP.R) }, rods: [], mira: [[-9, LCD]],
      R: [[1, PZ.AGARRE.R.capa(AZ, wP, V(...PO.codo), { hombro: PO.hombro, abre })]], L: [[1, H.dirs({ ua: [0.26, -1, 0.10], la: [0.12, -0.75, 0.75], dir: [0.05, -0.5, 0.85], pal: [-0.85, -0.2, 0.1], puno: 0.32 })]] },
      cara: { ceno: 0.35, entorna: 0.15 }, foco: LCD, visera: 1, botas: [bota(piesP.L), bota(piesP.R)], pinza: { abre }, coloca: pinzaEnMano }; };

  // lo que recibe cada parte. AM: puño de la maneta (derecha) · AZ: agarre de la pinza (derecha; el pulgar en el gatillo: PZ.AGARRE.R.capa) · MA: la maneta (del cuadro; null si no está cargado): engancha(i, saca 0–1), fusible(M), deFusible(M) · KA: la alfombra · mete(MA|KA, Matrix4): la deja ahí y se ve
  const X = { THREE, R, ctx, S, T: S.T, TB, SIT, M: ctx.M, N: B, P, C, CARA, V, yCad, kH, H, AM, AZ, PZ, MA, KA, EN_SUELO, LCD, mete, manetaEnMano, pinzaEnMano, rolloEn, enPinza, enGoma, bota, quieto: (b, t, o) => quieto(B, b, t, { H, sem: 9, ...o }) };
  const PARTES = { llega: parteLlega(X), fusibles: parteFusibles(X) }, cual = t => (t < TB.abre ? 'llega' : 'fusibles'), COSTURAS = [[TB.abre, 0.20, 'llega']], fusDe = t => [0, 1, 2].map(i => ({ saca: S.saca(i, t) / SIT.SACA, M: null }));
  let U = null;
  function set(t, cam) {
    const s = S.vet(t), al = S.alfombra(t); B.G.visible = s.visible; PZ.G.visible = KA.G.visible = false; if (MA) MA.G.visible = false; U = null;
    if (al.visible && !al.enMano) mete(KA, EN_SUELO);
    if (!s.visible) { KA.pon({ rollo: al.rollo, suelo: al.enMano ? 0 : 1, botas: [] }); U = { t, s, E: null }; return; }
    let E = PARTES[cual(t)].pon(t, s); for (const [t0, d, de] of COSTURAS) if (t >= t0 && t < t0 + d) E = funde(C, PARTES[de].pon(t, s), E, sm(t0, t0 + d, t));
    C.pon(P, alMundo(E.q), t); const f = E.cara || {}, mi = B.mira(E.foco || LCD, 0.29, 0.24), sa = saltitos(t, 9, 0.02); sonrie(f.sonrie || 0); CARA.set({ ...f, parpado: Math.max(f.parpado || 0, parpadeo(t, 9)), mira: [mi[0] + sa[0], mi[1] + sa[1]] });
    PF.baja(E.visera ?? 1); if (cam) B.detalle(cam); KA.pon({ rollo: al.rollo, suelo: al.enMano ? 0 : 1, botas: E.botas || [] }); if (E.pinza) PZ.pon({ abre: E.pinza.abre || 0, amp: S.amp(t), encendida: 1 });
    if (E.coloca) E.coloca(t); G.updateMatrixWorld(true); U = { t, s, E };
  }
  // ---------------------------------------------------------------- lo que leen los rótulos, el cuadro y los demás (valen para el último set)
  const hue = n => P.bone[n].localToWorld(V(0, 0, 0)), palma = s => B.deB(H.centro(s)), de = X0 => V(0, 0, 0).setFromMatrixPosition(X0.G.matrixWorld).toArray();
  const ancla = n => { if (!U || !U.E) return null; if (n === 'cara') return B.deB(B.ojosB()).toArray(); if (n === 'mano' || n === 'manoR') return palma('R').toArray(); if (n === 'manoL') return palma('L').toArray(); if (n === 'maneta') return MA && MA.G.visible ? de(MA) : null; if (n === 'pinza') return PZ.G.visible ? PZ.pantalla.centro.clone().applyMatrix4(PZ.G.matrixWorld).toArray() : null; if (n === 'hombroL' || n === 'hombroR') return hue(`upperarm01.${n[6]}`).toArray(); return null; };
  const fus = t => (U && U.E && U.E.fus) || fusDe(t), garras = () => (U && U.E && U.E.garras != null ? U.E.garras : 1);
  return { G, set, ancla, fus, garras, N: B, X, get E() { return U && U.E; }, cual };
}
