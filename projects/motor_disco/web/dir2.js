// «El motor de 13 kilos» · TRAMO 2 (dir2.js): «Los mismos que el V16 del Bugatti… que pesa como veinte de estos» (≈ 4,45 → 11,0 s).
// La pieza es bascula.js (y su laboratorio, lab_bascula.js, con la misma coreografía de cámara). Aquí, su sitio en el vídeo:
//
// TRANSICIÓN DE ENTRADA (≈ 4,45 → 5,8 s), un solo movimiento y sin corte: el disco de 13 kilos (el de verdad: K.MOT = disco + polvo, el
// que flota en la frase 1) deja de embalarse y SUBE, cruza por encima y se posa en el plato derecho de una báscula gigante que se enciende
// saliendo del negro detrás de él; la cámara se va atrás y arriba siguiéndolo hasta el plano del golpe del V16 (el del laboratorio).
// Desde ahí, la coreografía del laboratorio: el V16 cae y golpea (el disco sale despedido y vuelve a caer), llueven 19 discos más y el
// brazo queda recto con 20; «252 KG» encima del V16 y el contador encima de la torre.
//
// DÓNDE ESTÁ LA BÁSCULA: B.G en el mundo en POS = (−0,50, 0, −0,50), girada GIRO = 0,95 rad alrededor de Y. Así el plato derecho (el
// del disco) queda justo detrás del disco de la frase 1 (en x = 0, z = −1,20) y el plano del golpe del laboratorio (azimut −0,95 en el
// marco de la báscula) mira en la misma dirección que la cámara de la frase 1 (azimut 0 del mundo): la transición es casi solo ir hacia
// atrás y arriba. El V16 queda delante a la izquierda (x = −1,0, z = 0,2).
// El disco 0 de la báscula no se pinta (B.verDisco0(false)): en su sitio va K.MOT (calidad 1), puesto con B.matrizDisco0().
//
// SALIDA (para dir3.js): export camara(t, K) → { p, m, fov } (mundo; vale hasta ≈ 12,5 s: sigue derivando despacio) y
// export estado(t, K) → pone la báscula y el disco como están en t (de fondo, para t ≥ 5,45) y devuelve el estado de bascula.js.
// En hasta (≈ 11,0 s): la báscula recta y quieta, el cero encendido, «252 KG» (V16) y «20» (torre) en pantalla; la cámara a la altura de
// los ojos en la diagonal de la derecha (azimut 0,56 del marco de la báscula, a 9,6 m del punto (−0,04, 1,80, 0)), fov 32.
// SONIDO: el disco empieza a subir en ARRANCA (4,55 s) y se posa en POSA (5,45 s); el resto, los tiempos de bascula.js (compose_motor.py).
import * as THREE from 'three';
import * as BASCULA from './bascula.js';

export const tramo = { nombre: 'báscula', desde: M => M.caballosFin - 0.05, hasta: (M, F) => (F && F[3] ? F[3][0] : 11.1) - 0.1 };

const GIRO = 0.95, POS = [-0.50, 0, -0.50];
const ARRANCA = 4.55, POSA = 5.45;                  // el disco deja de embalarse y sube / se posa en el plato
let B = null, CAM = null, P0 = null, P1 = null, Y1 = 0, ANG0 = 0, W0 = 0, OPC = null;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

export async function preparar(K) {
  const { THREE: T3, V, M } = K;
  B = await BASCULA.build(K.S, { calidad: 0.3 });
  B.G.position.set(...POS); B.G.rotation.y = GIRO; B.G.updateMatrixWorld(true);
  K.scene.add(B.G); K.pieza('bascula', B.G); K.S.P.bascula = B;
  K.E.ocultarEnReflejo(B.partes.sombraSuelo);
  B.verDisco0(false);
  // el disco 0 de la báscula «llega» en POSA desde encima del plato (solo cuenta para el brazo y la sombra del plato: el que se ve es K.MOT)
  const Dm = BASCULA.DIMB;
  OPC = { llegada: { desde: [Dm.L, Dm.yPlato + Dm.h0 + 0.6, 0], t0: ARRANCA, t1: POSA } };
  // dónde se posa (mundo) y con qué giro
  B.set(BASCULA.estadoFrase2(POSA + 1e-4, M, OPC));
  const m0 = B.matrizDisco0(); P1 = new T3.Vector3().setFromMatrixPosition(m0);
  Y1 = GIRO + B.estado.discos[0].ry;
  P0 = K.MOTC.clone();
  ANG0 = K.integra(K.F1.w, 0, ARRANCA); W0 = K.F1.w(ARRANCA);
  // cámara: claves en el marco de la báscula [t, az, el, r, cx, cy, cz, fov]; la primera es la de la frase 1 en «desde»
  const T = BASCULA.tiempos(M, { llega0: ARRANCA, llega1: POSA }), g = T.golpe, re = T.recto;
  const t0 = tramo.desde(M), c1 = K.F1.camara(t0);
  const inv = new T3.Matrix4().copy(B.G.matrixWorld).invert();
  const pl = c1.p.clone().applyMatrix4(inv), ml = c1.m.clone().applyMatrix4(inv), d = pl.clone().sub(ml), r1 = d.length();
  CAM = [
    [t0, Math.atan2(d.x, d.z), Math.asin(d.y / r1), r1, ml.x, ml.y, ml.z, c1.fov],
    [4.72, -0.93, 0.58, 1.55, 0.00, 0.35, 0.62, 30.2],
    // el disco sube y cruza: la cámara lo sigue hacia atrás y arriba
    [5.05, -0.93, 0.44, 3.2, 0.18, 1.10, 0.40, 31],
    // se posa: la báscula entera
    [POSA, -0.945, 0.36, 5.3, -0.10, 1.42, 0.15, 32],
    // (laboratorio) el V16 cae y golpea; la cámara encaja el golpe y se queda mientras el disco salta y vuelve a caer
    // (algo más lejos y más a la izquierda que en el laboratorio: el V16 entero, sin cortar los escapes)
    [g - 0.30, -0.97, 0.335, 7.0, -0.56, 1.62, 0.0, 32],
    [g, -0.98, 0.33, 6.8, -0.57, 1.42, 0.0, 32],
    [g + 0.85, -0.96, 0.34, 6.7, -0.55, 1.40, 0.0, 32],
    [7.70, -0.62, 0.31, 7.0, -0.22, 1.55, 0.0, 32],
    // «veinte de estos»: hacia la diagonal de la derecha y abajo, a la altura de los ojos: el brazo SE LEE recto
    [T.lluvia, -0.08, 0.26, 7.6, 0.18, 1.75, 0.0, 32],
    [T.lluvia + 0.73, 0.30, 0.12, 8.7, 0.04, 1.85, 0.0, 32],
    [re + 0.03, 0.52, 0.0, 9.5, -0.04, 1.80, 0.0, 32],
    [re + 0.80, 0.56, -0.01, 9.6, -0.04, 1.80, 0.0, 32],
    [12.5, 0.60, -0.01, 9.6, -0.04, 1.80, 0.0, 32],
  ];
}

// giro del disco (rad, en el mundo) mientras vuela: sigue el de la frase 1 y se va parando hasta posarse
function angVuelo(t, K) {
  if (t < ARRANCA) return K.integra(K.F1.w, 0, t);
  const x = K.cl((t - ARRANCA) / (POSA - ARRANCA));
  return ANG0 + W0 * (POSA - ARRANCA) * (x - x * x * x + 0.5 * x * x * x * x);
}

// cámara en el marco de la báscula (az para las luces) y en el mundo
function camLocal(t, K) {
  const [az, el, r, cx, cy, cz, fov] = K.claveEn(CAM, t);
  const c = new THREE.Vector3(cx, cy, cz), p = K.U.orbita(c, r, az, el);
  return { az, p, m: c, fov };
}
export function camara(t, K) {
  const c = camLocal(t, K), T = BASCULA.tiempos(K.M, { llega0: ARRANCA, llega1: POSA });
  const p = c.p.applyMatrix4(B.G.matrixWorld), m = c.m.applyMatrix4(B.G.matrixWorld);
  // sacudida del golpe (la del laboratorio): un tirón hacia abajo que se amortigua en ≈ 0,3 s
  const tau = t - T.golpe;
  if (tau > 0 && tau < 0.8) {
    const s = 0.045 * Math.exp(-tau / 0.09) * Math.sin(Math.PI * 2 * 9 * tau + 0.2) + 0.012 * Math.exp(-tau / 0.25) * Math.sin(Math.PI * 2 * 4 * tau);
    p.y -= s; m.y -= s * 0.7;
  }
  return { p, m, fov: c.fov, az: c.az };
}

// la báscula y el disco en t (sirve también de fondo para dir3.js)
export function estado(t, K) {
  const e = BASCULA.estadoFrase2(t, K.M, OPC);
  B.G.visible = true;
  B.set(e);
  const MOT = K.MOT;
  if (t < POSA) {
    // en vuelo: Bézier del sitio de la frase 1 al plato, pasando por encima (baja al plato desde arriba, «se posa»)
    const u = K.eio(K.cl((t - ARRANCA) / (POSA - ARRANCA))), v = 1 - u;
    const c1 = P0.clone().add(new THREE.Vector3(0, 0.80, -0.05)), c2 = P1.clone().add(new THREE.Vector3(0, 0.55, 0));
    MOT.position.copy(P0).multiplyScalar(v * v * v).addScaledVector(c1, 3 * v * v * u).addScaledVector(c2, 3 * v * u * u).addScaledVector(P1, u * u * u);
    const lad = Math.sin(Math.PI * u);
    MOT.rotation.set(-0.10 * lad, 0, 0.06 * lad);
    K.D.set({ ang: angVuelo(t, K), exp: 0, onda: 0, luz: 0, base: K.lerp(0.38, 0.04, K.sm(t, ARRANCA, POSA)), cola: 0.7, halo: 0, luzPunto: 0 });
  } else {
    // en el plato: donde diga la báscula (sube con el portazo, vuelve a caer, la torre encima); el giro sigue el del vuelo
    _m.copy(B.matrizDisco0()); _m.decompose(MOT.position, _q, MOT.scale); MOT.quaternion.copy(_q);
    K.D.set({ ang: angVuelo(POSA, K) - Y1, exp: 0, onda: 0, luz: 0, base: 0.04, cola: 0.7, halo: 0, luzPunto: 0 });
  }
  // el polvo: el remolino de la frase 1 se deshace mientras el disco deja de girar
  const w = t < ARRANCA ? K.F1.w(t) : W0 * (1 - K.sm(t, ARRANCA, POSA));
  K.C.set({ t, arcos: 0, ejes: 0, remolino: 1 - K.sm(t, ARRANCA, ARRANCA + 0.7), motas: 0.7 * (1 - K.sm(t, ARRANCA, POSA + 0.3)), w });
  return e;
}

export function dirige(t, r, K) {
  const e = estado(t, K), T = e.T;
  const c = camara(t, K);
  K.camara(c.p, c.m, c.fov);
  // luces: la de la báscula sale del negro y luego gira con la cámara (como en el laboratorio, corregida por el giro de la báscula)
  const ent = K.sm(t, tramo.desde(K.M) + 0.05, POSA - 0.1);
  B.luz({ giro: c.az * 0.3 + GIRO, k: K.eio(ent) });
  const cen = K.MOTC.clone().lerp(new THREE.Vector3(POS[0], 0, POS[2]), ent);
  K.E.set({ centro: cen, altura: K.lerp(Math.max(0.24, K.MOT.position.y), 1.4, ent), sombra: 0.6 * (1 - ent), charco: K.lerp(3.2, 2.5, ent), reflejo: 1.0, giroLuz: K.lerp(0, c.az * 0.6 + GIRO, ent), luz: 1.0 });
  // lo de la frase 1 que se va: «12,7 KG» en el suelo y «1.000 CV». Las letras se apagan deprisa en cuanto el disco despega: con la
  // cámara en marcha bajan por la pantalla y en ≈ 4,55 s pasaban por detrás del subtítulo (10-12)
  K.KG.material.uniforms.prog.value = 1; K.KG.material.uniforms.intens.value = 1 - K.sm(t, 4.45, 4.53);
  const cv = 1 - K.sm(t, 4.55, 4.95);
  if (cv > 0.003) K.cartel(r, { txt: '1.000 CV', x: 0, y: 0.62, fr: 0.56, grande: true, op: cv });
  // desenfoque de movimiento: más subfotogramas cuando algo va deprisa (el vuelo del disco, la caída del V16, el golpe, la lluvia)
  const vuelo = t < POSA + 0.1;
  const rapido = (t > T.golpe - 0.6 && t < T.golpe + 0.9) || (t > T.lluvia - 0.6 && t < T.alineado + 0.1);
  const caida = t > T.golpe - 0.45 && t < T.golpe;
  r.mb = caida ? 48 : rapido ? 28 : vuelo ? 20 : 8;
  // rótulos: «252 KG» encima del V16; el contador al lado de la cima de la torre
  for (const q of e.rotulos) {
    if (q.op <= 0.003) continue;
    const pos = K.junto(B.ancla.sobreV16(), 0, 0.095, 0.62);
    r.rotulos.push({ txt: q.txt, sub: q.sub, pos, w: K.anchoEn(pos, 0.54), op: q.op });
  }
  if (e.contador.op > 0.003 && e.contador.n > 0) {
    const pos = K.junto(B.ancla.cimaPila(), -0.19, 0.03, 0.62);
    r.rotulos.push({ txt: String(e.contador.n), pos, w: K.anchoEn(pos, 0.30), op: e.contador.op, grande: true });
  }
  r.exposicion = 1.0;
}
