// «El volante sin barra»: LOS PLANOS (qué pasa en cada instante; todo sale de t). Tiempos de la voz en historia.js (M, F).
//   preparar(K)          una vez (con la voz ya leída)
//   dirige(t, r, K)      estado de las piezas (K.P.set), del coche (K.C.set), del estudio (K.E.set), cámara (K.camara) y rótulos (r.rotulos)
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, GR = Math.PI / 180;
let K = null;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const eio = t => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

export async function preparar(k) {
  K = k;
  const { P, M } = K;
  P.polvoTiempos(M.ya + 0.02, M.existe + 0.42);
}

// ------------------------------------------------------------------ el volante que gira solo (frase 1 y el bucle): ángulo y velocidad
const VOL1 = t => 1.05 * Math.sin(TAU * 0.30 * (t + 0.55)) + 0.25 * Math.sin(TAU * 0.71 * (t + 0.2));
const dVOL1 = t => (VOL1(t + 0.005) - VOL1(t - 0.005)) / 0.01;
const actGiro = (fv, dfv) => te => 0.22 + 0.78 * cl(Math.abs(dfv(te)) / 2.2);

// ------------------------------------------------------------------ estado base (todo apagado; las piezas de la dirección por cable)
function base(t) {
  return {
    t, modo: 'cable', vol: 0, dF: 0, dR: 0, rueda: 0, volVis: 1, mando: 0, sensor: 0.08,
    columna: { vis: 0 }, cremallera: 1, motor: { vis: 1, abre: 0, cobre: 0, gira: 0 },
    discontinua: { vis: 0, borra: 0 }, cable: { vis: 0 }, cable2: { vis: 0 }, ecu: { vis: 0 }, ecu2: { vis: 0 }, bateria: { vis: 0 },
    cuchillas: [], chispas: [], frenos: [0, 0, 0, 0], fantasma: { vis: 0 }, cotas: { vis: 0 }, giroLuz: 0,
  };
}

// ------------------------------------------------------------------ CÁMARA de depuración (window.CAMDBG = [px, py, pz, mx, my, mz, fov])
function camDbg(r) {
  let c = window.CAMDBG;
  if (window.CAMS) c = window.CAMS[Math.min(window.CAMS.length - 1, Math.floor(r.t0 + 1e-6))];
  if (!c) return false;
  K.camara(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6] || 30);
  r.mb = window.MBDBG || 1;
  return true;
}

// ================================================================== FRASE 1 (y la cola del vídeo con t < 0) · FRASE 2
function frase1(t, r) {
  const { P, C, E, M, D } = K;
  const st = base(t);
  st.vol = VOL1(t);
  st.dF = K.PZ.dDeVolCable(VOL1(t - 0.06));
  st.sensor = 0.35 + 0.5 * cl(Math.abs(dVOL1(t)) / 2.2);
  // el contorno de la barra que ya no existe: se ve desde el fotograma 0 y se borra de un tirón en «desconectado»
  const tb = M.desconectado + 0.12;
  st.volPose = 0;
  st.discontinuaF = { vis: 1, borra: sm(t, tb, tb + 0.16) };
  // la señal: pulsos de luz en el aire, del volante a las ruedas
  st.cableF = { vis: 1, nucleo: 0, pulsos: 1, act: actGiro(VOL1, dVOL1), base: 0.25 };
  // ¿Y si falla? → la línea parpadea y se apaga 3 fotogramas; las ruedas tiemblan
  const tf = M.falla1 + 0.05;
  if (t > tf - 0.02 && t < tf + 0.45) {
    const u = t - tf;
    const parpadeo = u < 0.05 ? 0.3 : u < 0.10 ? 1.0 : u < 0.15 ? 0.0 : u < 0.20 ? 1.2 : u < 0.25 ? 0.0 : 1.0;
    st.cableF.pulsos = parpadeo;
    st.dF += 0.035 * Math.sin(u * 95) * Math.exp(-u * 7) * sm(u, 0.0, 0.05);
  }
  P.set(st);
  C.set({ lineas: -1, cristal: -1 });
  if (!camDbg(r)) {
    const c = camF1(t);
    K.camara(c.p, c.m, c.fov);
    r.dof = { ap: 0.0016, foco: c.p.distanceTo(c.foco || c.m) };
    r.mb = 12;
  }
  E.set({ centro: V(0.2, 0, 1.0), altura: 0.37, sombra: 0.5, charco: 2.0, giroLuz: 0.3 });
  r.umbral = 1.0; r.bloom = 1.3;
}
// cámara de la frase 1: claves [t, px, py, pz, mx, my, mz, fov]
const CF1 = [
  [-1.2, 1.55, 1.30, -0.75, 0.25, 0.62, 0.92, 33],
  [0.0, 1.45, 1.22, -0.55, 0.25, 0.60, 0.95, 33],
  [1.6, 1.25, 1.10, -0.25, 0.25, 0.56, 1.02, 33],
  [3.0, 1.05, 0.98, 0.05, 0.25, 0.50, 1.10, 33],
  [4.6, 0.92, 0.90, 0.25, 0.25, 0.47, 1.14, 33],
];
function camF1(t) {
  const k = K.claveEn(CF1, t);
  return { p: V(k[0], k[1], k[2]), m: V(k[3], k[4], k[5]), fov: k[6] };
}

// ================================================================== DIRECCIÓN
export function dirige(t, r, k) {
  K = k; r.t0 = t;
  frase1(t, r);
}
