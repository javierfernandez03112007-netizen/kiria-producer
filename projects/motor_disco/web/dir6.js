// «El motor de 13 kilos» · TRAMO DE LA FRASE 6 (dir6.js, con el contrato «TRAMOS DE ARCHIVO» de main.js):
// «Este empuja desde el pomo: sus imanes van en el borde de un plato.» y el PLANO HÉROE del hueco hasta la frase 7.
//   desde F[6][0] − 0,1 (≈ 26,72 s)  hasta F[7][0] − 0,1 (≈ 32,93 s)
//
// ENTRADA (≈ 26,72): la puerta de la frase 5 tal como la deja estadoFrase5 (dir5.js usa la misma puerta: puerta.compartida(K)), colgada
// de su poste en el origen del mundo, sin giro y a escala 1; la flecha «FUERZA» clavada a un palmo de las bisagras y la cota «r».
// Lo de la frase: la flecha viaja hasta el pomo y la «r» crece con ella (la aguja del medidor cae); en «pomo» la puerta sale disparada y
// gira sin parar, nacen hojas de la estela (1 → 24), se aplastan en un plato y los pomos se vuelven imanes, cota «R» (puerta.js). En
// «plato» (traspaso, ≈ 30,26 s) el plato ES el rotor de abajo de K.D: K.MOT toma su sitio (escala 7, centro a PD.Yd = 1,2475 m).
// PLANO HÉROE (≈ 30,5 → 33): el estátor (cobre) y el plato de arriba bajan desde fuera del cuadro, se quedan un instante encima
// (despiece) y el motor se cierra de golpe («clac», ≈ 31,20 s: un efecto de sonido ahí); embalado a 7,5 vueltas/s, el remolino de polvo
// de hierro crece por el borde; la cámara gira despacio alrededor y se aleja. Mientras tanto (≈ 31,40 → 32,75) todo se reescala SIN QUE
// SE NOTE (el motor, el polvo y la cámara juntos): el motor acaba como lo deja limpia() de main.js.
//
// SALIDA para dir7.js (válidas de 30,3 a ≈ 34 s; desde ≈ 32,75 ya sin reescala):
//   camara(t, K) → { p, m, fov, ap, foco }   en el mundo (la cámara de este tramo; se aleja despacio y sigue girando ≈ 9°/s)
//   estado(t, K, aplica = true) → { pos, quat, escala, ang, exp, sep, w, base, remolino, motas }   y, con aplica, deja K.MOT, K.D y K.C
//     como están en t (K.MOT visible, D.partes.estator y rotSup visibles, D.set y C.set completos)
//   Desde ≈ 32,75: K.MOT EN MOTC = (0; 0,24; 0), sin giro, escala 1 · motor cerrado (exp 0, sep DIM.sep) · ang = ángulo integrado
//   (2π·7,5 rad/s: ang(t) = estado(t1).ang + 2π·7,5·(t − t1)) · D.set base 0,18 (brasa tenue), sin ola · C.set remolino 1, motas 0,55,
//   w 20 (el remolino se dibuja con w ≤ 20 rad/s: más tenso no se lee) · E.set: centro (0, 0, 0), altura 0,24, charco 2,2, sombra 0,6,
//   giroLuz GIRO6 (−40°) · cámara a ≈ 1,2 m del motor, 21° por encima, fov 38.
// Sonido (aviso al director): «clac» del motor al cerrarse en TIEMPOS.clac (≈ 31,20 s); el resto como en puerta.js.
import * as THREE from 'three';
import * as U from './util.js';
import * as PUERTA from './puerta.js';
import { F } from './historia.js';

const { cl, sm, lerp, eo, eio } = U;
const { PD, CAM6, GIRO6, AV } = PUERTA;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, GR = Math.PI / 180;
const polar = (az, d, y) => V(d * Math.cos(az), y, -d * Math.sin(az));

export const tramo = { nombre: 'dir6 (frase 6: la puerta → el plato → el motor)', desde: () => F[6][0] - 0.1, hasta: () => F[7][0] - 0.1 };

let P = null, MP = PUERTA.MP;
export async function preparar(K) {
  const c = await PUERTA.compartida(K);
  P = c.P; MP = c.M;
}

// ------------------------------------------------------------------ tiempos del plano héroe (de las marcas de la voz)
export function tiempos(M = MP) {
  const L = PUERTA.ley6(M), pl = M.plato - AV;
  const T = { L, pl, tTr: pl + 0.01 };
  T.h0 = L.fin - 0.05;                  // ≈ 30,50: la cámara empieza a moverse (venía quieta desde ≈ 30,1)
  T.tA = pl + 0.37;                     // ≈ 30,62: el estátor y el plato de arriba entran desde arriba (la «R» ya se está yendo)
  T.tB = T.tA + 0.36;                   // ≈ 30,98: quietos un instante encima del plato (el motor despiezado)
  T.clac = T.tB + 0.22;                 // ≈ 31,20: se cierra de golpe
  T.r0 = T.clac + 0.20; T.r1 = M.f7 - 0.28;   // ≈ 31,40 → 32,75: reescala invisible (escala 7 → 1, K.MOT a MOTC)
  T.sinPuerta = pl + 0.62;              // la puerta ya no tiene nada que enseñar (la «R» se apaga en pl + 0,58)
  return T;
}

// reescala: P.G (la puerta, su mundo y la cámara de sus coreografías) se encoge hacia el suelo y sube un poco; el motor acaba en MOTC
function marco(t, T, K) {
  const s = eio(sm(t, T.r0, T.r1)), q = lerp(1, 1 / PD.k, s);
  return { s, q, gy: s * (K.MOTC.y - PD.Yd / PD.k) };
}
const aMundo = (f, v) => V(f.q * v.x, f.gy + f.q * v.y, f.q * v.z);

// medio hueco entre los platos (unidades del motor: el de arriba a +a, el de abajo a −a, el estátor en medio): bajan desde fuera del
// cuadro frenando, se quedan encima un instante y se cierran de golpe (los imanes tiran: cada vez más deprisa), con el rebote de frase1
const A0 = 0.34, AH = 0.07;
function alto(t, T, DIM) {
  if (t < T.tA) return A0;
  if (t < T.tB) return AH + (A0 - AH) * (1 - eo((t - T.tA) / (T.tB - T.tA)));
  if (t < T.clac) return AH * (1 - Math.pow((t - T.tB) / (T.clac - T.tB), 2.2));
  const d = t - T.clac; return DIM.sep * 0.035 * Math.exp(-d / 0.05) * Math.abs(Math.sin(Math.PI * d / 0.075));
}
// brillo de las bobinas (D.set base): tibias al llegar, un fogonazo con el golpe y brasa tenue después
function brasa(t, T) {
  const golpe = t > T.clac ? 0.36 * Math.exp(-(t - T.clac) / 0.12) : 0;
  return 0.04 + 0.26 * sm(t, T.tA, T.tA + 0.30) - 0.12 * sm(t, T.clac, T.clac + 0.45) + golpe;
}

// ------------------------------------------------------------------ cámara del plano héroe (coordenadas de la puerta)
// Arranca quieta donde la deja la frase 6 (CAM6) y, sin tirón: gira alrededor (≈ 9°/s), se aleja (≈ 1 m/s) para que quepa el remolino,
// baja a 21° y sube la mirada del plato al centro del motor mientras se cierra; un golpecito con el «clac».
function camLocal(t, T) {
  const x = Math.max(0, t - T.h0);
  const rampa = (v, tau) => v * (x - tau * (1 - Math.exp(-x / tau)));       // velocidad 0 → v (sin tirón)
  const az = PD.azCam - rampa(9 * GR, 0.6);
  const d = CAM6.d + rampa(0.70, 0.6);
  const my = lerp(CAM6.my, PD.Yd, eio(sm(t, T.tA - 0.05, T.clac + 0.10)));
  const el0 = Math.atan2(CAM6.y - CAM6.my, CAM6.d), el = lerp(el0, 21 * GR, eio(sm(t, T.h0, T.r1)));
  const dc = t - T.clac, sacude = dc > 0 ? 0.018 * Math.exp(-dc / 0.07) * Math.sin(TAU * dc / 0.06) : 0;
  const p = polar(az, d, my + d * Math.tan(el) + sacude), m = V(0, my + sacude, 0);
  return { p, m, fov: lerp(CAM6.fov, 38, eio(sm(t, T.h0, T.r1))), ap: CAM6.ap };
}
export function camara(t, K) {
  const T = tiempos(), f = marco(t, T, K), c = camLocal(t, T);
  const p = aMundo(f, c.p), m = aMundo(f, c.m);
  return { p, m, fov: c.fov, ap: c.ap * f.q, foco: p.distanceTo(m) };
}

// ------------------------------------------------------------------ el motor del director (K.MOT = D + polvo) desde el traspaso
export function estado(t, K, aplica = true) {
  const T = tiempos(), f = marco(t, T, K), a = alto(t, T, K.DIM);
  const ang = PD.azCam + TAU * T.L.phi(t - T.L.a6), w = TAU * T.L.rps(t - T.L.a6);
  const escala = f.q * PD.k;
  const pos = V(0, f.gy + f.q * PD.Yd + escala * a, 0);        // el plato de abajo se queda donde estaba el plato fundido
  const exp = a / K.DIM.sep, sep = K.DIM.sep;
  const base = brasa(t, T), remolino = 1.6 * eo(sm(t, T.clac - 0.02, T.clac + 0.80)), motas = 0.55 * sm(t, T.tTr, T.tTr + 0.6);
  if (aplica) {
    const MOT = K.MOT;
    MOT.visible = true; MOT.position.copy(pos); MOT.quaternion.identity(); MOT.scale.setScalar(escala); MOT.updateMatrixWorld(true);
    K.D.partes.estator.visible = true; K.D.partes.rotSup.visible = true;      // (siempre a la vista: arriba y fuera del cuadro hasta tA)
    K.D.set({ ang, exp, sep, onda: 0, luz: 0, base, cola: 0.7, halo: 0, luzPunto: 0 });
    K.C.set({ t, arcos: 0, ejes: 0, remolino, motas, w: Math.min(w, 20) });
  }
  return { pos, quat: new THREE.Quaternion(), escala, ang, exp, sep, w, base, remolino, motas };
}

// ------------------------------------------------------------------ el tramo
export function dirige(t, r, K) {
  const T = tiempos(), f = marco(t, T, K);
  P.G.position.set(0, f.gy, 0); P.G.rotation.set(0, 0, 0); P.G.scale.setScalar(f.q); P.G.updateMatrixWorld(true);
  const e = P.estadoEn(t, MP);
  const heroe = t >= T.h0;
  let rem = 0;
  if (e.traspaso) rem = estado(t, K, true).remolino;
  else K.MOT.visible = false;
  const o = { puerta: { sinRotor: !!e.traspaso } };
  if (heroe) {
    o.camara = camara(t, K);
    o.estudio = { centro: V(0, 0, 0), altura: lerp(PD.yB, K.MOTC.y, f.s), sombra: lerp(0.5, 0.55, f.s), charco: lerp(1, 0.8, f.s), reflejo: 1, giroLuz: GIRO6 };
  }
  PUERTA.aplica(P, e, r, K, o);
  if (t > T.sinPuerta) P.G.visible = false;
  // el polvo del remolino florece un poco (como en frase1)
  const kr = cl(rem / 1.6); r.umbral = lerp(1.2, 1.0, kr); r.bloom = lerp(1, 1.35, kr);
}
