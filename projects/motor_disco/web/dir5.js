// «El motor de 13 kilos» · TRAMO DE LA FRASE 5 (dir5.js, con el contrato «TRAMOS DE ARCHIVO» de main.js):
// «Un motor normal tiene esos imanes cerca del eje: como empujar una puerta junto a las bisagras.»
//   desde 20,8 s (hasta ahí, frase4 de main.js)  hasta F[6][0] − 0,1 (≈ 26,72 s, empieza dir6.js)
//
// ENTRADA (20,8): frase4 deja el motor despiezado (exp 1), la luz corriendo por las bobinas, los platos girando y la cámara fuera.
// Se sigue de ese estado (K.frase4 en 20,8: D.estado, el giro de los platos, los uniformes del suelo y la luz de la escena) y la cámara
// se funde desde K.F4.camara(t) (si main.js la da; válida hasta 21,5) a la de lata.js entre 20,8 y 21,45.
// 20,8 → 24,18: LA LATA (lata.js, del otro agente; L.estadoFrase5 manda en todo lo suyo: llegada, rayos X, «• IMANES», cámara que sube
// hasta verla desde arriba, cota «r»). Lo único que cambia aquí: el disco del director, que en lata.js se cerraba en «Un» − 0,02, aquí
// se cierra DESPUÉS de 20,8 (la luz de las bobinas se apaga entre 20,8 y TCLAC − 0,04; «clac» en TCLAC = 21,00 s) mientras se aparta.
// 24,18 («puerta» − 0,03) → 26,72: corte a LA PUERTA de puerta.js (la misma instancia que dir3 y dir6: puerta.compartida(K)), en el
// origen del mundo, sin giro y a escala 1, con estadoFrase5: vista alta de tres cuartos con la cota «r» que sale del eje de las bisagras
// (como la «r» de la lata vista desde arriba); se queda quieta mientras la flecha llega y empuja junto a las bisagras y, cuando cruje,
// baja despacio en arco hasta su lado (cam5 de puerta.js: 1,6 s, sin latigazos) mientras el medidor sube al rojo.
// SALIDA (26,72): exactamente lo que dibuja dir6.js antes de «Este» (P.estadoEn → estadoFrase5, K.MOT oculto, umbral 1,2, bloom 1).
// Sonido: «clac» del disco al cerrarse en TCLAC (21,00 s; antes en «Un» − 0,02); lo demás como en lata.js y puerta.js.
import * as THREE from 'three';
import * as U from './util.js';
import * as PUERTA from './puerta.js';
import * as LATA from './lata.js';
import { F } from './historia.js';

const { cl, sm, lerp } = U;
const { AV } = PUERTA;
const T5 = 20.8, TCLAC = 21.0, TFUNDE = 21.45;      // empieza el tramo; el disco se cierra; la cámara ya es la de lata.js
export const tramo = { nombre: 'dir5 (frase 5: la lata y la puerta junto a las bisagras)', desde: () => T5, hasta: () => F[6][0] - 0.1 };

let P = null, MP = PUERTA.MP, L = null, ML = LATA.ML, A4 = null;

export async function preparar(K) {
  ({ P, M: MP } = await PUERTA.compartida(K));
  ML = await LATA.cargarMarcas();
  L = LATA.build(K.S);
  K.scene.add(L.G); K.pieza('lata', L.G);
  K.E.ocultarEnReflejo(L.partes.cota);
}
const tPuerta = () => MP.puerta5 - AV;                // el corte a la puerta (24,18)

// frase4 en 20,8 (una vez): el disco (D.estado y cuánto giran los platos y la ola de luz), el suelo y la luz de la escena
function entrada(K) {
  if (A4) return A4;
  const r4 = { rotulos: [], mb: 1, exposicion: 1, negro: 1, dof: null }, h = 0.01;
  K.frase4(T5 - h, r4); const a = { ...K.D.estado };
  K.frase4(T5, r4); const d = { ...K.D.estado };
  const u = K.E.suelo.material.uniforms;
  A4 = {
    d, w: (d.ang - a.ang) / h, wOla: (d.onda - a.onda) / h,
    suelo: { centro: u.centro.value.clone(), charco: u.charco.value, charcoR: u.charcoR.value, sombra: u.sombra.value, sombraR: u.sombraR.value, fuerza: u.fuerza.value },
    giro: K.scene.environmentRotation.y, luz: K.scene.environmentIntensity, umbral: r4.umbral ?? 1.2, bloom: r4.bloom ?? 1.0,
  };
  return A4;
}
// el estudio de frase4 (A4) → el que pide lata.js (ya puesto con E.set), con el peso w
function fundeEstudio(K, w) {
  if (w >= 1) return;
  const u = K.E.suelo.material.uniforms, s = A4.suelo;
  u.centro.value.lerpVectors(s.centro, u.centro.value.clone(), w);
  for (const k of ['charco', 'charcoR', 'sombra', 'sombraR', 'fuerza']) u[k].value = lerp(s[k], u[k].value, w);
  let dg = K.scene.environmentRotation.y - A4.giro; dg = Math.atan2(Math.sin(dg), Math.cos(dg));      // por el lado corto
  K.scene.environmentRotation.y = A4.giro + dg * w;
  K.scene.environmentIntensity = lerp(A4.luz, K.scene.environmentIntensity, w);
}

function lata(t, r, K) {
  const a = entrada(K);
  const e = L.estadoFrase5(t, ML);                    // (pone la lata: L.set(e), con e.pos)
  L.G.visible = true;
  // ---- el disco del director: sigue el estado de frase4 en 20,8; la luz de las bobinas se apaga, los platos frenan y se cierran
  // (clac en TCLAC) mientras se aparta hacia atrás y arriba (e.disco.pos de lata.js)
  const dsc = e.disco, apaga = 1 - sm(t, T5, TCLAC - 0.04), kC = sm(t, T5, TCLAC);
  const cierra = t >= TCLAC ? 1 : Math.pow(kC, 1.6);
  const wP = s => a.w * (1 - sm(s, T5, T5 + 0.60));
  K.MOT.visible = true; K.MOT.position.copy(dsc.pos);
  K.D.set({
    ang: a.d.ang + K.integra(wP, T5, t), exp: (a.d.exp ?? 1) * (1 - cierra), sep: lerp(a.d.sep, dsc.sep, kC),
    onda: a.d.onda + a.wOla * (t - T5), luz: a.d.luz * apaga, base: lerp(a.d.base, dsc.base, kC), cola: lerp(a.d.cola, 0.8, kC),
    halo: a.d.halo * apaga, luzPunto: a.d.luzPunto * apaga,
  });
  K.C.set({ t, arcos: 0.8 * apaga, ejes: 1.0 * apaga, remolino: 0, motas: lerp(0.5, 0.45, kC), w: wP(t) });
  // ---- cámara: de la de frase4 (K.F4.camara, si la hay) a la de lata.js
  const cL = e.camara, w = sm(t, T5, TFUNDE);
  let p = cL.p, m = cL.m, fov = cL.fov, ap = cL.ap, foco = cL.foco;
  if (w < 1 && K.F4 && typeof K.F4.camara === 'function') {
    const c4 = K.F4.camara(t);
    p = c4.p.clone().lerp(cL.p, w); m = c4.m.clone().lerp(cL.m, w); fov = lerp(c4.fov, cL.fov, w);
    ap = lerp(c4.ap ?? 0, cL.ap, w); foco = lerp(c4.foco ?? c4.p.distanceTo(c4.m) * 0.6, cL.foco, w);
  }
  K.camara(p, m, fov);
  r.dof = ap > 0 ? { ap, foco } : null;
  // ---- estudio (de frase4 al de lata.js), florecido y rótulos («• IMANES» con su línea; «r» sin punto ni línea)
  K.E.set(e.estudio);
  const wE = sm(t, T5, T5 + 0.5);
  fundeEstudio(K, wE);
  r.umbral = lerp(a.umbral, e.umbral, wE); r.bloom = lerp(a.bloom, e.bloom, wE);
  for (const q of e.rotulos) {
    if (!(q.op > 0.003)) continue;
    if (q.punto || q.linea) K.et(r, q.txt, q.ancla, q.op, { dx: q.dx, dy: q.dy, fr: q.fr, punto: q.punto, sub: q.sub });
    else { const pos = K.junto(q.ancla, q.dx, q.dy); r.rotulos.push({ txt: q.txt, pos, w: K.anchoEn(pos, q.fr), op: q.op, grande: q.grande }); }
  }
  r.negro = e.negro ?? 1;
  r.mb = t < TCLAC + 0.15 ? 20 : e.mb;                // (el cierre y la lata que llega volando: más subfotogramas)
}

function puerta(t, r, K) {
  // como dir6.js antes de «Este»: la puerta en el origen, sin giro, a escala 1; el motor fuera
  P.G.position.set(0, 0, 0); P.G.rotation.set(0, 0, 0); P.G.scale.setScalar(1); P.G.updateMatrixWorld(true);
  K.MOT.visible = false;
  const e = P.estadoEn(t, MP);
  PUERTA.aplica(P, e, r, K, { puerta: { sinRotor: !!e.traspaso } });
  r.umbral = 1.2; r.bloom = 1.0;
}

export function dirige(t, r, K) {
  if (t < tPuerta()) lata(t, r, K); else puerta(t, r, K);
  r.exposicion = 1.0;
}
