// «El volante sin barra»: LOS PLANOS (qué pasa en cada instante; todo sale de t). Tiempos de la voz en historia.js (M, F).
//   preparar(K)          una vez (con la voz ya leída)
//   dirige(t, r, K)      estado de las piezas (K.P.set), del coche (K.C.set), del estudio (K.E.set), cámara (K.camara) y rótulos (r.rotulos)
//
// EL COCHE NO SE MUEVE NUNCA DE SU SITIO: en la frase 9 «avanza» el mundo (la estela de luz del suelo corre hacia atrás y gira, las ruedas
// ruedan y la luz del estudio gira con el rumbo). Todo va en coordenadas del coche y el bucle (último fotograma → fotograma 0) es exacto.
//
//   1 GANCHO       el volante (de verdad: cuero, aluminio, botones táctiles) flota grande delante y gira solo; abajo, el eje entero con
//                  las DOS ruedas, que giran con él; entre los dos, solo una línea de pulsos de luz (versión 2)
//   2 ¿Y SI FALLA? la línea parpadea y se apaga; las ruedas tiemblan; un empujón de cámara
//   3 TU COCHE     se dibuja el coche con líneas de luz → cristal; el volante vuela a su sitio; aparece la barra de acero (de arriba abajo);
//                  el volante gira: barra, piñón, cremallera y las dos ruedas (la cámara se aparta para verlas)
//   4 ESTE         destello en el coche y en la barra; la barra se deshace en polvo de acero de abajo arriba
//   5 MANDO        el volante se vuelve mando de consola y vuelve; el anillo sensor se enciende y da la lectura en grados
//   6 ORDENADOR    la lectura se vuelve pulsos por el cable → la caja del ordenador (despiece) → el motor en la cremallera (cobre) → ruedas
//   7 APARCAR      el fantasma de un volante normal da vueltas y vueltas; el nuevo va de tope a tope: arco de 170°, sin llegar a media vuelta
//   8 DOBLE        dos cables, dos ordenadores y la batería de reserva; una cuchilla corta uno; el otro sigue
//   9 TODO         se corta el otro: todo se apaga; vuelve el coche: giran las ruedas de atrás (10°) y frena cada rueda por separado → curva
//  10 CIERRE       el coche se endereza y se apaga; el volante vuelve a flotar: fotograma 0
//
// Sin saltos entre frases: la cámara (CAM), el estudio y las luces (AMB) y el volante de las frases 5–8 (VOLG) son UNA sola función del
// tiempo para todo el vídeo; cada frase empieza con el estado en que acabó la anterior.
import * as THREE from 'three';
import { lineasLuz } from './rayosx.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, GR = Math.PI / 180;
let K = null;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const eio = t => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const pulso = (t, a, d = 0.25) => Math.exp(-Math.pow((t - a) / d, 2));
const ven = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));          // ventana suave: entra de a a b, sale de c a d
const derivada = f => t => (f(t + 0.005) - f(t - 0.005)) / 0.01;

let T = null;           // instantes de la coreografía (de las marcas de la voz)
let RUTA = null;        // el «avance» de las frases 9–10, tabulado
let ESTELA = null, ANG = null;

export async function preparar(k) {
  K = k;
  const { P, M, F, FIN } = K;
  T = {
    fin: FIN, cola: FIN - 1.6,
    // 1–2
    burst: M.desconectado + 0.05, falla: M.falla1 + 0.04,
    // 3
    // versión 2: el volante vuela a su sitio en cuanto empieza la frase (desde el gancho hay 5,6 m) y llega justo antes de «volante»
    lineas: M.coche + 0.02, cristal: M.coche + 0.62, baja: [F[3][0] + 0.04, M.volante3 - 0.12], normal: M.volante3 - 0.17,
    barra: [M.barra3 - 0.02, M.acero + 0.30],
    // 4
    este: M.este, polvo: [M.ya + 0.02, M.existe + 0.42], fuera: [M.existe + 0.10, F[5][0] - 0.62],
    // 5
    mando: [M.mando + 0.04, M.mando + 0.44], vuelve: [M.consola + 0.62, M.consola + 1.02], lectura: M.solo - 0.05,
    // 6
    cable: M.ordenador - 0.25, ecu: M.ordenador, abre: M.lee - 0.10, motor: M.motor, cobre: M.junto + 0.05,
    // 7
    fantasma: [M.aparcar - 0.1, M.tope1 - 0.25], izq: [M.tope1 - 0.30, M.tope1 + 0.10], barre: [M.tope1 + 0.12, M.menos - 0.05],
    media: M.media - 0.15, centro7: [M.vuelta + 0.50, M.vuelta + 1.35],
    // 8
    falla8: M.falla8 + 0.04, doble: M.doble - 0.05, corta: M.corta + 0.06,
    // 9
    corta2: M.fallara + 0.10, vuelve9: M.puede - 0.30, atras: M.ruedas9,
    frenos: [M.frenando + 0.05, M.cada, M.rueda9 + 0.12, M.separado + 0.05],
    // 10
    // (versión 2) el volante sube cuando la cámara ya está delante y apartada (antes salía por el borde del cuadro); acaba antes de la cola
    endereza: M.fiarias, para: M.mandaselo + 0.75, sube: [M.mandaselo + 0.57, M.mandaselo + 1.72],
  };
  T.arranca = T.vuelve9 + 0.40;
  relojCamara();
  P.polvoTiempos(T.polvo[0], T.polvo[1]);
  RUTA = ruta();
  ESTELA = estela(P.G);
  ANG = angulo(P.G);
}

// ================================================================== EL VOLANTE: ángulo (rad, + = a la izquierda) en cada tramo
// gancho y bucle: gira solo
const VOL1 = t => 1.05 * Math.sin(TAU * 0.30 * (t + 0.55)) + 0.25 * Math.sin(TAU * 0.71 * (t + 0.2));
const dVOL1 = derivada(VOL1);
// coche normal (frases 3–4): una vuelta larga a cada lado (el piñón empuja la cremallera)
const VOL3 = t => 4.6 * sm(t, 5.75, 7.25) - 9.0 * sm(t, 7.35, 9.9) + 4.4 * sm(t, 9.95, 11.2);
// frases 5–9 (una sola función)
function VOLG(t) {
  let v = 0.45 * Math.sin(TAU * 0.24 * (t - 12.9)) * ven(t, 12.5, 13.3, 13.8, 14.2)        // «El volante es como…»
    + 0.32 * Math.sin(TAU * 0.55 * (t - 15.6)) * ven(t, 15.5, 16.0, 18.4, 19.2)             // «cuánto lo giras» → «lo lee»
    + 0.85 * Math.sin(TAU * 0.42 * (t - 20.45)) * ven(t, 20.35, 20.85, 21.9, 22.5)          // «las gira»
    + 0.55 * Math.sin(TAU * 0.33 * (t - 29.0)) * ven(t, 28.8, 29.4, 33.6, 34.2);            // frase 8: sigue girando
  // frase 7: al tope izquierdo, barre hasta el derecho (170°), espera y vuelve al centro
  if (T && t > T.izq[0] && t < T.centro7[1]) {
    const L = 85 * GR;
    if (t < T.izq[1]) v += L * eio((t - T.izq[0]) / (T.izq[1] - T.izq[0]));
    else if (t < T.barre[0]) v += L;
    else if (t < T.barre[1]) v += lerp(L, -L, eio((t - T.barre[0]) / (T.barre[1] - T.barre[0])));
    else if (t < T.centro7[0]) v -= L;
    else v -= L * (1 - eio((t - T.centro7[0]) / (T.centro7[1] - T.centro7[0])));
  }
  return v;
}
const dVOLG = derivada(VOLG);
// actividad de la señal (brillo de los pulsos que salen en te): algo siempre (el sensor manda aunque no gire), más cuanto más deprisa gira
const actGiro = (dfv, extra = () => 0) => te => 0.25 + 0.75 * cl(Math.abs(dfv(te)) / 2.0) + extra(te);
const parpadeo = u => u < 0.05 ? 0.35 : u < 0.10 ? 1.3 : u < 0.15 ? 0.0 : u < 0.20 ? 1.2 : u < 0.25 ? 0.0 : 1.0;

// ------------------------------------------------------------------ estado base (todo apagado; dirección por cable)
function base(t) {
  return {
    t, modo: 'cable', vol: 0, dF: 0, dR: 0, rueda: 0, volVis: 1, volPose: 1, mando: 0, mandoInc: 0, sensor: 0.06,
    columna: { vis: 0 }, cremallera: 1, motor: { vis: 1, abre: 0, cobre: 0, gira: 0 },
    discontinua: { vis: 0 }, discontinuaF: { vis: 0 }, cable: { vis: 0 }, cable2: { vis: 0 }, cableF: { vis: 0 },
    ecu: { vis: 0 }, ecu2: { vis: 0 }, bateria: { vis: 0 }, cuchillas: [], chispas: [], frenos: [0, 0, 0, 0],
    fantasma: { vis: 0 }, cotas: { vis: 0 }, giroLuz: 0.3,
  };
}
// el giro del rotor del motor (lo que se mueve la cremallera / radio del husillo: solo se ve girar)
const giroRotor = dF => -K.PZ.desplaza(dF) / 0.004;

// ================================================================== CÁMARA: UNA lista de claves para todo el vídeo (cúbica monótona:
// pasa por cada clave sin saltos entre frases y sin pasarse de largo). Clave = [t, px, py, pz, mx, my, mz, fov, apertura]
const CAM = [
  // 1–2 · gancho (versión 2): tres cuartos por delante y a la izquierda, lejos (34°): el eje entero con las DOS ruedas abajo, sin salirse
  //     por los lados, y el volante flotando grande arriba (está a 2,7 m; el eje, a 7,5). La cámara avanza por su eje sin parar (el volante
  //     crece de 410 a 470 px de ancho); en «falla», el acento (un empujón corto)
  [-1.6, 4.544, 2.190, 7.715, 0.008, 0.780, 1.494, 34, 0.002],
  [0.0, 4.449, 2.163, 7.601, 0.000, 0.780, 1.500, 34, 0.002],
  [1.6, 4.373, 2.142, 7.511, -0.006, 0.780, 1.505, 34, 0.002],
  [3.25, 4.297, 2.120, 7.420, -0.013, 0.780, 1.509, 34, 0.002],
  [3.62, 4.168, 2.071, 7.249, -0.015, 0.770, 1.513, 34, 0.002],
  [4.50, 4.143, 2.063, 7.218, -0.017, 0.770, 1.514, 34, 0.002],
  // 3 · el volante vuela a su sitio y la cámara se aparta y sube (lo ve meterse en el coche, que se dibuja alrededor: nunca pasa cerca de él)
  //     → da la vuelta por delante del coche hasta la cadena: volante, barra, piñón y cremallera; (versión 2) en «que mueve las ruedas» se
  //     aparta y se ven las DOS ruedas delanteras girando con el volante (las de atrás quedan del todo fuera: nada cortado por los bordes)
  [5.15, 3.40, 2.70, 7.70, 0.15, 0.68, 0.90, 37, 0.0010],
  [6.55, -2.25, 2.05, 3.90, -0.35, 0.42, 1.00, 40, 0.0006],
  [8.10, -4.25, 2.84, 4.72, 0.20, 0.42, 1.50, 40, 0.0005],
  [9.40, -3.90, 2.68, 4.46, 0.17, 0.44, 1.40, 40, 0.0005],
  // 4 · «esa barra»: empuje hacia ella; se deshace de abajo arriba y la cámara sube con el polvo hasta el volante. (versión 2) Las claves de
  //     aquí a la 5 van repartidas por igual en el tiempo del VÍDEO (el silencio entre 4 y 5 se acortó: antes la vuelta por encima del
  //     volante se hacía en 0,25 s, un latigazo de 350°/s; ahora ≈ 2 m/s y ≈ 100°/s)
  [10.40, -1.45, 1.68, 3.02, 0.18, 0.53, 0.86, 40, 0.0007],
  [10.80, -1.00, 1.55, 2.60, 0.30, 0.60, 0.80, 40, 0.0008],
  [11.46, -0.35, 1.80, 1.40, 0.35, 0.74, 0.48, 40, 0.0008],
  [12.90, 0.32, 2.08, 0.12, 0.37, 0.84, 0.30, 40, 0.0006],
  // 5 · lo que ve el conductor (un poco desde la izquierda: las dos ruedas quedan fuera; se acerca despacio mientras el volante se vuelve
  //     mando) → vuelta por la derecha: anillo y lectura
  [13.60, 0.70, 1.45, -0.95, 0.36, 0.84, 0.30, 40, 0.0006],
  [15.25, 0.60, 1.37, -0.84, 0.36, 0.84, 0.30, 40, 0.0006],
  [15.90, -0.55, 1.15, -0.35, 0.37, 0.80, 0.34, 40, 0.0007],
  [16.50, -0.45, 1.25, 0.75, 0.37, 0.80, 0.36, 40, 0.0008],
  [17.40, -0.32, 1.22, 0.92, 0.33, 0.76, 0.42, 40, 0.0008],
  // 6 · arriba: el cable crece del volante hacia abajo hasta el ordenador; el ordenador; el motor; el eje visto desde arriba (las dos
  //     ruedas giran); por encima del volante, al sitio del conductor
  [18.20, -0.30, 1.90, 1.10, 0.26, 0.70, 0.62, 40, 0.0008],
  [19.20, -0.50, 1.20, 0.50, 0.15, 0.58, 0.85, 40, 0.0012],
  [19.95, -0.55, 0.88, 0.80, 0.20, 0.38, 1.22, 40, 0.0012],
  [20.70, -0.50, 0.70, 0.90, 0.22, 0.30, 1.28, 40, 0.0012],
  [21.55, -2.50, 3.30, 1.45, 0.05, 0.28, 1.35, 40, 0.0006],
  [23.00, -0.60, 2.40, -0.10, 0.37, 0.80, 0.30, 40, 0.0006],
  // 7 · el volante de frente, como lo ve el conductor (versión 2: se aleja despacio y sin parar, ≈ 4 cm/s, para que el plano no se quede
  //     quieto; lo que más se mueve sigue siendo el volante, el fantasma y el arco). Un poco desde la izquierda, como antes: más al centro
  //     asoma cortada la rueda izquierda por el borde. Llega en «aparcar ya no» (el silencio entre 6 y 7 se acortó: el viaje desde el eje
  //     se reparte hasta aquí)
  [23.85, 0.66, 1.44, -0.90, 0.38, 0.81, 0.30, 40, 0.0006],
  [25.40, 0.65, 1.46, -0.97, 0.38, 0.81, 0.30, 40, 0.0006],
  [27.60, 0.66, 1.50, -1.07, 0.38, 0.81, 0.30, 40, 0.0006],
  [28.30, 0.40, 1.65, -0.55, 0.25, 0.72, 0.50, 40, 0.0006],
  // 8 · por encima y por detrás: los dos cables, las dos cajas y la batería; el corte de cerca; de lejos: el otro cable sigue
  //     (versión 2: arriba ya no se queda quieta 1,7 s: se acerca despacio girando ≈ 12° alrededor de las cajas)
  [29.20, 0.18, 1.74, 0.14, 0.10, 0.50, 1.00, 40, 0.0008],
  [30.90, 0.02, 1.62, 0.30, 0.10, 0.50, 1.00, 40, 0.0008],
  [31.80, 0.62, 0.78, 1.32, 0.15, 0.53, 1.00, 40, 0.0010],
  [32.55, 0.65, 0.75, 1.36, 0.15, 0.53, 1.00, 40, 0.0010],
  [33.35, 0.05, 1.70, 2.00, 0.06, 0.50, 1.00, 40, 0.0008],
  // 9 · el segundo corte de cerca; sube por encima del capó mientras vuelve el coche; detrás y arriba (las cuatro ruedas); la rueda de
  //     atrás y su cota; otra vez arriba: los frenos de uno en uno
  [34.35, -0.30, 0.80, 1.40, 0.00, 0.53, 1.00, 40, 0.0010],
  [35.10, -0.33, 0.84, 1.45, 0.00, 0.53, 1.00, 40, 0.0010],
  [35.80, -0.25, 2.30, 0.90, 0.00, 0.50, 0.60, 40, 0.0006],
  [36.70, 0.60, 4.90, -7.10, -0.25, 0.45, 0.30, 40, 0.0003],
  [37.50, 2.00, 1.60, -3.60, 0.95, 0.15, -1.90, 40, 0.0005],
  [38.25, 2.10, 1.65, -3.75, 0.92, 0.15, -1.90, 40, 0.0005],
  [39.20, 0.60, 4.90, -7.10, -0.25, 0.45, 0.30, 40, 0.0003],
  // 10 · (versión 2) sale de arriba en cuanto se encienden los frenos y da la vuelta al coche por la izquierda (lejos: no atraviesa nada)
  //     hasta delante, apartada (desde ahí se ve al volante salir del coche y subir a flotar), y se acerca al encuadre del gancho: las dos
  //     últimas claves son las del gancho (−1,6 y 0) + FIN, así la mezcla del bucle no cambia nada
  [42.10, 4.40, 3.70, -3.00, 0.02, 0.45, 0.20, 39, 0.0004],
  [43.10, 5.90, 3.15, 2.40, 0.06, 0.56, 0.62, 38, 0.0006],
  [44.30, 5.35, 2.55, 8.15, 0.38, 0.89, 1.50, 36, 0.0011],
  [44.95, 4.544, 2.190, 7.715, 0.008, 0.780, 1.494, 34, 0.002],
  [46.55, 4.449, 2.163, 7.601, 0.000, 0.780, 1.500, 34, 0.002],
];
// Interpolación de las claves: cúbica MONÓTONA por coordenada (Fritsch–Butland, tiempos no uniformes). Pasa por cada clave sin
// pasarse nunca de largo (Catmull-Rom se salía en las esperas: dos claves casi iguales junto a un movimiento grande); donde una
// coordenada cambia de sentido su velocidad es cero, y entre dos claves casi iguales la cámara casi se para (una espera de verdad).
const TANG = new Map();
function tangentes(Kk) {
  let tg = TANG.get(Kk);
  if (tg) return tg;
  const n = Kk.length, nj = Kk[0].length;
  tg = Kk.map(() => new Array(nj).fill(0));
  for (let j = 1; j < nj; j++) {
    const h = [], d = [];
    for (let i = 0; i < n - 1; i++) { h.push(Kk[i + 1][0] - Kk[i][0]); d.push((Kk[i + 1][j] - Kk[i][j]) / h[i]); }
    tg[0][j] = d[0]; tg[n - 1][j] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) { tg[i][j] = 0; continue; }
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      tg[i][j] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  TANG.set(Kk, tg);
  return tg;
}
function claveMono(Kk, t) {
  const n = Kk.length;
  if (t <= Kk[0][0]) return Kk[0].slice(1);
  if (t >= Kk[n - 1][0]) return Kk[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > Kk[i + 1][0]) i++;
  const tg = tangentes(Kk), a = Kk[i], b = Kk[i + 1], h = b[0] - a[0], u = (t - a[0]) / h;
  const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
  return a.slice(1).map((_, k) => h00 * a[k + 1] + h10 * h * tg[i][k + 1] + h01 * b[k + 1] + h11 * h * tg[i + 1][k + 1]);
}
// La cámara va con el RELOJ DEL VÍDEO (versión 2): las claves siguen en segundos de la escena (las mismas marcas de la voz) pero se
// interpolan en segundos del vídeo. En los silencios recortados el reloj de la escena corre más deprisa (en el 9→10, hasta 3 veces) y un
// vuelo que cruzaba un silencio se aceleraba y frenaba a golpes; así cada vuelo va a su ritmo y pasa por las mismas claves en el mismo sitio.
let CAMV = CAM, TV = null;
function aVideo(o) {                       // segundo de la escena → del vídeo (escena(n) de main.js es creciente: bisección)
  const S = window.escena;
  if (!S) return o;
  let a = o - 30, b = o + 30;
  for (let i = 0; i < 64; i++) { const m = (a + b) / 2; if (S(m) < o) a = m; else b = m; }
  return (a + b) / 2;
}
function relojCamara() {
  CAMV = CAM.map(k => [aVideo(k[0]), ...k.slice(1)]);
  TV = { cola: aVideo(T.cola), fin: aVideo(T.fin) };
}
function camEn(tv) {
  const k = claveMono(CAMV, tv);
  return { p: V(k[0], k[1], k[2]), m: V(k[3], k[4], k[5]), fov: k[6], ap: k[7] ?? 0 };
}
function camDbg(r) {
  let c = window.CAMDBG;
  if (window.CAMS) c = window.CAMS[Math.min(window.CAMS.length - 1, Math.floor(r.t0 + 1e-6))];
  if (!c) return false;
  K.camara(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6] || 30);
  r.dof = null; r.camDbg = true;
  return true;
}
// en la cola se funde con la del principio (tv − fin del vídeo): en el último instante es exactamente la del fotograma 0
function camara(t, r) {
  if (camDbg(r)) return;
  const tv = r.tv ?? t;
  let c = camEn(tv);
  if (tv > TV.cola) {
    const k = eio((tv - TV.cola) / (TV.fin - TV.cola)), b = camEn(tv - TV.fin);
    c = { p: c.p.lerp(b.p, k), m: c.m.lerp(b.m, k), fov: lerp(c.fov, b.fov, k), ap: lerp(c.ap, b.ap, k) };
  }
  K.camara(c.p, c.m, c.fov);
  r.dof = c.ap > 0 ? { ap: c.ap, foco: c.p.distanceTo(c.m) } : null;
}

// ================================================================== ESTUDIO Y LUCES (como la cámara: claves en el tiempo, sin saltos)
// [t, centro x, centro z, altura, sombra, charco, contra, clave, suelo, lado]. Gancho (versión 2): más contraluz y más luz principal (las
// ruedas y el cuero del volante se leían negro sobre negro) y un charco de luz en el suelo bajo el eje
const AMB = [
  [-1.6, 0.00, 1.45, 0.37, 0.50, 5.0, 9.0, 4.8, 1.2, 1],
  [4.5, 0.00, 1.45, 0.37, 0.50, 5.0, 9.0, 4.8, 1.2, 1],
  [5.5, 0.30, 0.90, 0.50, 0.35, 2.0, 3.0, 1.4, 0.5, 1],
  [11.8, 0.30, 0.90, 0.50, 0.35, 2.0, 3.0, 1.4, 0.5, 1],
  [12.7, 0.37, 0.30, 0.84, 0.20, 1.6, 3.0, 1.5, 0.5, -1],
  [17.3, 0.37, 0.30, 0.84, 0.20, 1.6, 3.0, 1.5, 0.5, -1],
  [18.4, 0.20, 1.10, 0.40, 0.35, 2.0, 3.0, 1.4, 0.5, 1],
  [22.0, 0.20, 1.10, 0.40, 0.35, 2.0, 3.0, 1.4, 0.5, 1],
  [23.0, 0.37, 0.60, 0.84, 0.20, 1.6, 2.8, 1.5, 0.5, -1],
  [28.3, 0.37, 0.60, 0.84, 0.20, 1.6, 2.8, 1.5, 0.5, -1],
  [29.3, 0.10, 0.90, 0.55, 0.30, 1.8, 3.0, 1.4, 0.5, 1],
  [34.5, 0.10, 0.90, 0.55, 0.30, 1.8, 3.0, 1.4, 0.5, 1],
  [36.0, 0.00, 0.00, 0.50, 0.40, 2.6, 3.2, 1.3, 0.5, 1],
  [43.4, 0.00, 0.00, 0.50, 0.40, 2.6, 3.2, 1.3, 0.5, 1],
  [44.7, 0.00, 1.45, 0.37, 0.50, 5.0, 9.0, 4.8, 1.2, 1],
  [46.6, 0.00, 1.45, 0.37, 0.50, 5.0, 9.0, 4.8, 1.2, 1],
];
function tramos(Kk, t) {
  if (t <= Kk[0][0]) return Kk[0].slice(1);
  for (let i = 0; i < Kk.length - 1; i++) {
    const a = Kk[i], b = Kk[i + 1];
    if (t <= b[0]) { const k = sm(t, a[0], b[0]); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); }
  }
  return Kk[Kk.length - 1].slice(1);
}
function ambiente(t, r, giroLuz, fondo = 1) {      // fondo: el halo de color del horizonte (versión 2b); se apaga con el apagón de la 9
  const a = tramos(AMB, t);
  K.E.set({ centro: V(a[0], 0, a[1]), altura: a[2], sombra: a[3], charco: a[4], giroLuz, fondo });
  r.luces = { contra: a[5], clave: a[6], suelo: a[7], lado: a[8] };
  r.umbral = 1.0; r.bloom = 1.25;
  // el gancho (y la vuelta a él al final) con un punto más de luz: es el fotograma que decide si se quedan (sin saltos: entra y sale suave)
  const kG = t < 20 ? 1 - sm(t, 3.9, 4.6) : sm(t, 44.0, 44.9);
  r.exposicion = 1 + 0.2 * kG;
  r.mb = r.camDbg ? (window.MBDBG || 1) : 12;
}

// ================================================================== 1–2 · GANCHO (y la cola del vídeo, con t − FIN)
function frase1(t, r) {
  const { P, C } = K;
  const st = base(t);
  st.volPose = 0;
  st.traseras = 0;                 // en el gancho, solo el eje de delante: el volante y las DOS ruedas que manda
  st.vol = VOL1(t); st.dF = K.PZ.dDeVolCable(VOL1(t - 0.06));
  st.motor.gira = giroRotor(st.dF);
  st.sensor = 0.35 + 0.5 * cl(Math.abs(dVOL1(t)) / 2.2);
  // la señal: pulsos de luz en el aire, del volante a las ruedas; en «desconectado», una ráfaga más brillante
  st.cableF = { vis: 1, nucleo: 0, pulsos: 1, base: 0.42, act: actGiro(dVOL1, te => 1.4 * pulso(te, T.burst, 0.10)) };
  // ¿Y si falla? → la línea parpadea y se apaga dos veces; las ruedas y el volante tiemblan
  const u = t - T.falla;
  if (u > -0.01 && u < 0.5) {
    st.cableF.pulsos = parpadeo(u);
    st.dF += 0.04 * Math.sin(u * 95) * Math.exp(-u * 6) * sm(u, 0.0, 0.04);
    st.vol += 0.03 * Math.sin(u * 80) * Math.exp(-u * 6);
  }
  P.set(st);
  C.set({ lineas: -1, cristal: -1 });
  ambiente(t, r, st.giroLuz);
  enfocaVolante(r);
}
// en el gancho el foco va al volante (lo que manda); el eje y las ruedas, 7,5 m detrás, quedan apenas suaves (≈ 1,5 px)
function enfocaVolante(r, k = 1) {
  if (!r.dof || r.camDbg) return;
  r.dof.foco = lerp(r.dof.foco, K.cam.position.distanceTo(K.P.ancla.volante()), k);
}

// ================================================================== 3–4 · EN TU COCHE / EN ESTE
function frase34(t, r) {
  const { P, C, M } = K;
  const st = base(t);
  // el volante deja de girar solo, baja a su sitio mientras se dibuja el coche y luego gira de verdad (coche normal)
  st.volPose = cl((t - T.baja[0]) / (T.baja[1] - T.baja[0]));        // lineal: poseVolante lo suaviza
  st.fijo = 1 - sm(t, T.baja[1] - 0.30, T.baja[1]);                   // la caja corta de detrás se recoge al llegar
  st.traseras = sm(t, T.lineas + 0.15, T.lineas + 0.65);     // las ruedas de atrás crecen en su sitio mientras se dibuja el coche
  const vF = x => VOL1(x) * (1 - sm(x, K.F[3][0], K.F[3][0] + 0.45));      // deja de girar solo al empezar a volar
  const pz = P._polvo;
  const normal = t >= T.normal && t < pz.t1;
  st.modo = normal ? 'normal' : 'cable';
  if (t < T.normal) {
    st.vol = vF(t); st.dF = K.PZ.dDeVolCable(vF(t - 0.06));
    st.sensor = (0.35 + 0.5 * cl(Math.abs(dVOL1(t)) / 2.2)) * (1 - sm(t, K.F[3][0], T.normal - 0.1));
  } else {
    st.vol = VOL3(t); st.dF = normal ? K.PZ.dDeVolNormal(st.vol) : 0;
  }
  // la línea de pulsos del gancho se apaga en cuanto el volante deja de girar solo; el motor se recoge (en el coche normal no está)
  st.cableF = { vis: 1 - sm(t, K.F[3][0] + 0.05, T.baja[0] + 0.2), nucleo: 0, pulsos: 1, base: 0.42, act: actGiro(dVOL1) };
  st.motor = { vis: t < T.normal ? 1 - sm(t, K.F[3][0] + 0.05, T.normal - 0.02) : 0, abre: 0, cobre: 0, gira: giroRotor(st.dF) };
  // la barra: se dibuja del volante hacia abajo en «barra de acero»; en «ya no existe» se deshace (P.polvoTiempos)
  st.columna = { vis: sm(t, T.barra[0], T.barra[1]) };
  // brillo de producto en «esa barra»: la luz del estudio barre la barra pulida (y vuelve mientras vuela el polvo)
  st.giroLuz = 0.3 + 1.1 * ven(t, M.esa - 0.15, M.ya + 0.05, 11.5, 12.3);
  P.set(st);
  // el coche: solo líneas de luz (sin cristal: se ve la barra por dentro); en «En este» un destello lo recorre; se apaga con la barra
  const ap = 1 - sm(t, T.fuera[0], T.fuera[1]);
  C.set({ lineas: t - T.lineas, reposo: 0.40 + 0.9 * pulso(t, T.este + 0.12, 0.16), cristal: -1, apaga: ap, t, giroLuz: st.giroLuz });
  ambiente(t, r, st.giroLuz);
  enfocaVolante(r, 1 - sm(t, T.baja[0], T.baja[1] + 0.3));      // el foco sigue al volante en su vuelo y luego pasa al encuadre (sin saltos)
  K.et(r, 'BARRA DE ACERO', P.ancla.barra(), K.fade(t, M.acero + 0.05, M.ruedas3 + 0.40), { dy: 0.12, dx: 0.14, fr: 0.46 });
}

// ================================================================== 5 · EL MANDO
function frase5(t, r) {
  const { P, C } = K;
  const st = base(t);
  st.vol = VOLG(t);
  st.motor.vis = 0;
  // el mando: el escáner baja por el volante (volante → mando), se inclina como al jugar, y sube otra vez (mando → volante)
  const ida = sm(t, T.mando[0], T.mando[1]), vuelta = sm(t, T.vuelve[0], T.vuelve[1]);
  st.mando = t < T.vuelve[0] ? ida : 1 - vuelta;
  st.mandoInc = 0.20 * Math.sin(TAU * 1.1 * (t - T.mando[1])) * ven(t, T.mando[1] - 0.1, T.mando[1] + 0.15, T.vuelve[0] - 0.25, T.vuelve[0]);
  // el anillo sensor se enciende en «solo dice»
  st.sensor = 0.06 + 0.9 * sm(t, T.lectura, T.lectura + 0.25);
  st.ruedasLuz = 1 - 0.88 * sm(t, 12.45, 12.95) * (1 - sm(t, 16.9, 17.5));     // las ruedas, en penumbra (quedan en el borde)
  P.set(st);
  C.set({ lineas: -1, cristal: -1 });
  ambiente(t, r, st.giroLuz);
  lectura(st.vol, sm(t, T.lectura + 0.1, T.lectura + 0.3) * (1 - sm(t, T.cable + 0.05, T.cable + 0.35)));
}
// la lectura del sensor (grados que gira el volante en ese instante), flotando junto al anillo; en la frase 6 se va con los pulsos
function lectura(vol, op) {
  const { P } = K, m = P.txt.lectura;
  m.visible = op > 0.003;
  if (!m.visible) return;
  m.userData.pon(Math.round(Math.abs(vol) / GR) + '°', { peso: 700 });
  m.position.copy(P.ancla.sensor()).add(V(0.07, 0.10, 0.0));
  m.quaternion.copy(K.cam.quaternion);
  m.material.color.setScalar(1.7 * op);
}

// ================================================================== 6 · EL ORDENADOR Y EL MOTOR
function frase6(t, r) {
  const { P, C, M } = K;
  const st = base(t);
  st.vol = VOLG(t);
  st.sensor = 0.96;
  // el motor aparece en «motor» y desde entonces las ruedas obedecen al volante
  const kMot = sm(t, T.motor - 0.05, T.motor + 0.30);
  st.dF = K.PZ.dDeVolCable(VOLG(t - 0.08)) * sm(t, T.motor + 0.2, T.motor + 0.6);
  // el cable aparece desde el sensor (la lectura se vuelve pulsos) y los pulsos corren por él
  const kc = sm(t, T.cable, T.cable + 0.60), ke = sm(t, T.ecu - 0.10, T.ecu + 0.25);
  st.cable = { vis: kc > 0.001 ? 1 : 0, revela: kc, pulsos: 1, base: 0.3, act: actGiro(dVOLG, te => 0.9 * pulso(te, M.ordenador + 0.05, 0.25)), esconde: ke > 0.5 ? P.ecuEsconde : null };
  st.ecu = {
    vis: ke, abre: sm(t, T.abre, T.abre + 0.45) * (1 - sm(t, M.junto + 0.5, M.junto + 1.0)),
    chips: sm(t, T.abre + 0.3, T.abre + 0.55) * (1 - 0.5 * sm(t, 21.4, 22.0)), reloj: t - (T.abre + 0.3),
  };
  st.motor = {
    vis: kMot, abre: sm(t, T.motor + 0.15, T.motor + 0.6) * (1 - sm(t, 21.7, 22.3)),
    cobre: sm(t, T.cobre, T.cobre + 0.3) * (0.8 + 0.2 * Math.sin(t * 31)) * (1 - sm(t, 21.8, 22.3)), gira: giroRotor(st.dF),
  };
  P.set(st);
  C.set({ lineas: -1, cristal: -1 });
  ambiente(t, r, st.giroLuz);
  lectura(st.vol, 1 - sm(t, T.cable + 0.05, T.cable + 0.35));
  K.et(r, 'ORDENADOR', P.ancla.ordenador(), K.fade(t, T.abre + 0.1, T.motor + 0.05), { dy: 0.13, dx: 0.10, fr: 0.40 });
  K.et(r, 'MOTOR', P.ancla.motor(), K.fade(t, T.motor + 0.35, 22.3), { dy: 0.16, dx: -0.08, fr: 0.30 });
}

// ================================================================== 7 · PARA APARCAR
function frase7(t, r) {
  const { P, C } = K;
  const st = base(t);
  st.vol = VOLG(t);
  st.dF = K.PZ.dDeVolCable(VOLG(t - 0.05));
  st.motor.gira = giroRotor(st.dF);
  st.sensor = 0.96;
  st.cable = { vis: 1, pulsos: 1, base: 0.3, act: actGiro(dVOLG), esconde: P.ecuEsconde };
  st.ecu = { vis: 1, chips: 0.5, reloj: 3 };
  // el fantasma (un volante normal de cristal) da vueltas y vueltas de tope a tope (como cruzando las manos)
  const kf = ven(t, T.fantasma[0], T.fantasma[0] + 0.25, T.fantasma[1] - 0.25, T.fantasma[1] + 0.1);
  st.fantasma = { vis: 0.9 * kf, ang: 1.15 * TAU - 2.3 * TAU * eio((t - T.fantasma[0]) / (T.fantasma[1] - T.fantasma[0] - 0.1)) };
  // el arco (se dibuja siguiendo la marca de las 12 mientras el volante barre de tope a tope) y las marcas de media vuelta
  const kA = t < T.barre[0] ? (t > T.izq[1] - 0.1 ? 0.001 : -1) : t > T.barre[1] ? 1 : cl((85 * GR - st.vol) / (170 * GR));
  st.ruedasLuz = 1 - 0.88 * sm(t, 22.5, 23.1) * (1 - sm(t, 28.0, 28.6));     // las ruedas, en penumbra (en los topes asoman por el borde)
  st.cotas = { vis: sm(t, T.izq[1] - 0.15, T.izq[1] + 0.05) * (1 - sm(t, 27.70, 28.00)), arco: kA, marcas: t > T.media ? (t - T.media) * 2 : -1 };
  P.set(st);
  C.set({ lineas: -1, cristal: -1 });
  ambiente(t, r, st.giroLuz);
  cotas(t);
}
// textos de las cotas en el plano del volante: «170°» encima del arco, «MEDIA VUELTA» debajo del volante
function cotas(t) {
  const { P, M } = K;
  const b = P.base, q = b.getWorldQuaternion(new THREE.Quaternion()), c = b.getWorldPosition(V(0, 0, 0));
  const R = K.D.rVol + 0.075, Y = V(0, 1, 0).applyQuaternion(q), X = V(1, 0, 0).applyQuaternion(q), Z = V(0, 0, 1).applyQuaternion(q);
  const m = P.txt.cota, op = sm(t, M.tope2 + 0.25, M.tope2 + 0.45) * (1 - sm(t, 27.70, 28.00));
  m.visible = op > 0.003;
  if (m.visible) { m.userData.pon('170°', { peso: 900 }); m.position.copy(c).addScaledVector(Y, R + 0.075).addScaledVector(Z, 0.02); m.quaternion.copy(q); m.material.color.setScalar(1.7 * op); }
  const om = sm(t, T.media, T.media + 0.2) * (1 - sm(t, 27.70, 28.00)), mm = P.txt.media1;
  mm.visible = om > 0.003;
  if (mm.visible) {
    mm.userData.pon('MEDIA VUELTA', { peso: 800 });
    mm.position.copy(c).addScaledVector(Y, -(R + 0.055)).addScaledVector(Z, 0.02);
    mm.quaternion.copy(q); mm.material.color.setScalar(1.3 * om);
  }
}

// ================================================================== 8 · TODO DOBLE
function frase8(t, r) {
  const { P, C, M } = K;
  const st = base(t);
  st.vol = VOLG(t);
  st.dF = K.PZ.dDeVolCable(VOLG(t - 0.06));
  st.motor.gira = giroRotor(st.dF);
  st.sensor = 0.96;
  const u = t - T.falla8, parp = u > -0.01 && u < 0.4 ? parpadeo(u) : 1;
  const kd = sm(t, T.doble, T.doble + 0.5);
  st.cable = { vis: 1, pulsos: parp, base: 0.3, act: actGiro(dVOLG), esconde: P.ecuEsconde, corte: { u: K.D.corteU, t: T.corta }, hueco: t > T.corta ? 0.006 : 0 };
  st.cable2 = { vis: kd > 0.001 ? 1 : 0, revela: kd, pulsos: 1, base: 0.3, act: actGiro(dVOLG), esconde: kd > 0.5 ? P.ecuEsconde2 : null };
  st.ecu = { vis: 1, chips: 0.5, reloj: 3 };
  st.ecu2 = { vis: kd, chips: 0.5 * kd, reloj: 3 };
  st.bateria = { vis: sm(t, T.doble + 0.2, T.doble + 0.6), luz: sm(t, T.doble + 0.45, T.doble + 0.7) };
  st.cuchillas = [{ vis: sm(t, M.senal - 0.2, M.senal + 0.2) * (1 - sm(t, 33.3, 33.75)), baja: sm(t, T.corta - 0.09, T.corta) }];
  st.chispas = [{ t: t - T.corta }];
  P.set(st);
  C.set({ lineas: -1, cristal: -1 });
  ambiente(t, r, st.giroLuz);
}

// ================================================================== 9–10 · SI FALLARA TODO / CIERRE
// el «avance» (el coche no se mueve: se mueve el mundo): velocidad y curvatura en el tiempo → camino del centro del eje de atrás, tabulado.
// La velocidad se ajusta para que, al pararse, las ruedas hayan girado vueltas enteras (el último fotograma enlaza con el 0)
function ruta() {
  const dt = 1 / 240, t0 = T.arranca, t1 = T.fin + 0.2, RC = 7.5;
  const kap = t => sm(t, T.atras, T.atras + 0.45) * (1 - sm(t, T.endereza, T.endereza + 0.8)) / RC;
  const calc = VEL => {
    const tab = []; let s = 0, psi = 0, x = 0, z = 0;
    for (let t = t0; t <= t1 + 1e-9; t += dt) {
      tab.push([s, psi, x, z]);
      const v = VEL * sm(t, t0, t0 + 0.6) * (1 - sm(t, T.endereza + 0.3, T.para));
      s += v * dt; psi += v * kap(t) * dt; x += v * Math.sin(psi) * dt; z += v * Math.cos(psi) * dt;
    }
    return tab;
  };
  let VEL = 2.0, tab = calc(VEL);
  const vuelta = TAU * K.D.rR, sFin = tab[tab.length - 1][0];
  VEL *= Math.max(1, Math.round(sFin / vuelta)) * vuelta / sFin;
  tab = calc(VEL);
  return {
    VEL, sFin: tab[tab.length - 1][0],
    en(t) {
      if (t <= t0) return { s: 0, psi: 0, x: 0, z: 0 };
      const f = Math.min(tab.length - 1.001, (t - t0) / dt), i = Math.floor(f), k = f - i, a = tab[i], b = tab[i + 1];
      return { s: lerp(a[0], b[0], k), psi: lerp(a[1], b[1], k), x: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k) };
    },
  };
}
// los frenos: cada disco se pone al rojo y se enfría (delante izq., atrás izq., delante der., atrás der.)
const ORD_FRENOS = [0, 2, 1, 3];
const frenos = t => [0, 1, 2, 3].map(i => { const a = T.frenos[ORD_FRENOS[i]]; return ven(t, a - 0.05, a + 0.25, a + 0.9, a + 1.6); });
// el avance (frases 9–10): rodadura, rumbo, giro de atrás, frenos, luz que gira con el rumbo y la estela del suelo
function avance(t, st) {
  const R = RUTA.en(t);
  st.rueda = R.s / K.D.rR;
  st.dR = -10 * GR * sm(t, T.atras, T.atras + 0.45) * (1 - sm(t, T.endereza, T.endereza + 0.8));
  st.frenos = window.FRENOS_DBG ? [1, 1, 1, 1] : frenos(t);
  st.giroLuz = 0.3 - R.psi;
  const cota = ven(t, T.atras - 0.3, T.atras + 0.1, K.M.frenando - 0.15, K.M.frenando + 0.25);
  ESTELA.pon(t, R, sm(t, T.arranca + 0.2, T.arranca + 0.6) * (1 - sm(t, T.endereza + 0.4, T.para + 0.2)) * (1 - 0.7 * cota));
  return R;
}

function frase9(t, r) {
  const { P, C, M } = K;
  const st = base(t);
  st.vol = VOLG(t); st.dF = K.PZ.dDeVolCable(VOLG(t - 0.06));
  st.motor.gira = giroRotor(st.dF);
  // el segundo corte: las chispas y luego todo se apaga (más oscuro, nunca negro); los cables quedan muertos
  const muerto = sm(t, T.corta2, T.corta2 + 0.06), vivo = te => 1 - sm(te, T.corta2, T.corta2 + 0.06);
  st.sensor = 0.96 * (1 - muerto) + 0.1 * sm(t, T.vuelve9, T.vuelve9 + 0.4);
  const ag = actGiro(dVOLG);
  st.cable = { vis: 1, pulsos: 1, base: 0.3 * (1 - muerto), act: te => ag(te) * vivo(te), esconde: P.ecuEsconde, corte: { u: K.D.corteU, t: T.corta }, hueco: 0.006 };
  st.cable2 = { vis: 1, pulsos: 1, base: 0.3 * (1 - muerto), act: te => ag(te) * vivo(te), esconde: P.ecuEsconde2, corte: { u: K.D.corteU, t: T.corta2 }, hueco: t > T.corta2 ? 0.006 : 0 };
  st.ecu = { vis: 1, chips: 0.5 * (1 - muerto), reloj: 3 };
  st.ecu2 = { vis: 1, chips: 0.5 * (1 - muerto), reloj: 3 };
  st.bateria = { vis: 1, luz: 1 - muerto };
  st.cuchillas = [{ vis: 0 }, { vis: sm(t, 33.9, 34.25) * (1 - sm(t, T.vuelve9, T.vuelve9 + 0.4)), baja: sm(t, T.corta2 - 0.09, T.corta2) }];
  st.chispas = [null, { t: t - T.corta2 }];
  const apagon = sm(t, T.corta2 + 0.05, T.corta2 + 0.15) * (1 - sm(t, T.vuelve9 - 0.15, T.vuelve9 + 0.25));
  // ruedas de atrás: 10° (en «ruedas de atrás»); el coche avanza en curva frenando cada rueda por separado (calor del disco)
  avance(t, st);
  P.set(st);
  // el coche vuelve a dibujarse (más deprisa) en «aún puede girar»
  const vl = t - T.vuelve9;
  C.set({ lineas: vl > 0 ? vl * 1.4 : -1, reposo: 0.45, cristal: vl > 0.45 ? (vl - 0.45) * 1.3 : -1, vidrio: 1 - 0.65 * ven(t, 37.1, 37.45, 38.2, 38.7), apaga: 1, t, giroLuz: st.giroLuz });
  ambiente(t, r, st.giroLuz, 1 - 0.8 * apagon);
  // el apagón es que se mueren las luces (cables, chips, batería) y la imagen baja un poco: con 0,62 la media del fotograma caía a 2,4
  // durante 1 s (58 fotogramas «oscuros»; regla de Javi: como mucho 3–4); con 0,2 queda entre 6,4 y 9,1 y las cajas muertas se ven
  r.exposicion = 1 - 0.2 * apagon;
  // la cota en el suelo junto a la rueda de atrás izquierda: recto, la rueda (10°), el arco entre los dos; «10°» de pie, de cara a la cámara
  // la cota se va cuando la cámara empieza a subir (si no, el «10°» bajaría hasta los subtítulos)
  const opA = sm(t, T.atras - 0.1, T.atras + 0.15) * (1 - sm(t, M.frenando - 0.15, M.frenando + 0.15));
  ANG.pon(t, st.dR, opA);
  const m = P.txt.trasera, op = sm(t, T.atras + 0.30, T.atras + 0.55) * (1 - sm(t, M.frenando - 0.15, M.frenando + 0.15));
  m.visible = op > 0.003;
  if (m.visible) {
    m.userData.pon('10°', { peso: 900 });
    m.position.copy(ANG.texto());
    m.quaternion.copy(K.cam.quaternion);
    m.scale.setScalar(0.42 * K.cam.position.distanceTo(m.position));    // ≈ 70 px de alto a cualquier distancia
    m.material.color.setScalar(1.8 * op);
  }
}

function frase10(t, r) {
  const { P, C, M } = K;
  const st = base(t - T.fin);      // las piezas ya van con el reloj del bucle: los pulsos del gancho enlazan sin salto con el fotograma 0
  // el volante sube de su sitio al gancho y vuelve a girar solo
  const ks = sm(t, T.sube[0], T.sube[1]), kv = sm(t, T.sube[0] + 0.2, Math.min(T.sube[1] + 0.15, T.cola - 0.03));
  st.volPose = 1 - cl((t - T.sube[0]) / (T.sube[1] - T.sube[0]));    // lineal: poseVolante lo suaviza
  st.traseras = 1 - sm(t, 43.9, 44.6);             // y se encogen antes de volver al encuadre del gancho
  st.vol = VOL1(t - T.fin) * kv;
  st.dF = K.PZ.dDeVolCable(VOL1(t - T.fin - 0.06)) * kv;
  st.motor.gira = giroRotor(st.dF);
  st.sensor = 0.10 + (0.35 + 0.5 * cl(Math.abs(dVOL1(t - T.fin)) / 2.2) - 0.10) * kv;
  st.cableF = { vis: sm(t, T.sube[1] - 0.25, T.sube[1] + 0.1), nucleo: 0, pulsos: 1, base: 0.42, act: actGiro(dVOL1) };
  // los cables muertos se recogen hacia el volante; las cajas y la batería se encogen al apagarse el coche
  const rec = 1 - sm(t, M.mandaselo, M.mandaselo + 0.6);
  st.cable = { vis: rec > 0.001 ? 1 : 0, revela: rec, pulsos: 0, base: 0, act: () => 0, esconde: P.ecuEsconde, corte: { u: K.D.corteU, t: T.corta }, hueco: 0.006 };
  st.cable2 = { vis: rec > 0.001 ? 1 : 0, revela: rec, pulsos: 0, base: 0, act: () => 0, esconde: P.ecuEsconde2, corte: { u: K.D.corteU, t: T.corta2 }, hueco: 0.006 };
  st.ecu = { vis: rec, chips: 0 }; st.ecu2 = { vis: rec, chips: 0 }; st.bateria = { vis: rec, luz: 0 };
  const R = avance(t, st);
  st.giroLuz = 0.3 - R.psi * (1 - ks);
  P.set(st);
  C.set({ lineas: 20, reposo: 0.45, cristal: 20, apaga: 1 - sm(t, M.mandaselo, M.mandaselo + 0.9), t, giroLuz: st.giroLuz });
  ambiente(t, r, st.giroLuz);
  enfocaVolante(r, sm(t, T.sube[0], T.sube[1]));                // el foco pasa al volante mientras sube (en el gancho va en él)
}

// ------------------------------------------------------------------ ESTELA (frases 9–10): las huellas de las cuatro ruedas, de luz, en el
// suelo (en coordenadas del coche: corren hacia atrás y giran con la curva)
function estela(padre) {
  const NS = 64, RUEDAS = [[1, 'F'], [-1, 'F'], [1, 'R'], [-1, 'R']], DUR = 3.2;
  const L = lineasLuz({ px: 2.0, profundidad: true, orden: 6, nombre: 'estela', anchoPunta: 0.1, decae: 0.6 });
  for (let i = 0; i < NS * RUEDAS.length; i++) L.trazo([V(0, 0, 0), V(0, 0, 0.01)], { t0: 0, t1: 0.01, k: 1, col: [0.78, 0.88, 1.0] });
  L.fin(); L.m.visible = false; padre.add(L.m);
  const A = L.m.geometry.attributes.aA, B = L.m.geometry.attributes.aB, KK = L.m.geometry.attributes.aK;
  // posición (en el «mundo» del avance) de la rueda (lado, eje) cuando el eje de atrás estaba en R
  const pos = (R, lado, eje) => {
    const h = [Math.sin(R.psi), Math.cos(R.psi)], izq = [Math.cos(R.psi), -Math.sin(R.psi)], dz = eje === 'F' ? K.D.zF - K.D.zR : 0;
    return [R.x + lado * K.D.via * izq[0] + dz * h[0], R.z + lado * K.D.via * izq[1] + dz * h[1]];
  };
  return {
    pon(t, R, op) {
      L.m.visible = op > 0.003 && R.s > 0.02;
      if (!L.m.visible) return;
      const c = Math.cos(R.psi), s = Math.sin(R.psi);
      const aCoche = ([x, z]) => { const dx = x - R.x, dz = z - R.z; return [dx * c - dz * s, dx * s + dz * c + K.D.zR]; };
      RUEDAS.forEach(([lado, eje], w) => {
        let prev = null;
        for (let j = 0; j <= NS; j++) {
          const tj = t - DUR * (1 - j / NS), Rj = RUTA.en(tj), p = aCoche(pos(Rj, lado, eje));
          if (prev) {
            const i = w * NS + j - 1, edad = 1 - j / NS;
            A.setXYZ(i, prev[0], 0.004, prev[1]); B.setXYZ(i, p[0], 0.004, p[1]);
            KK.setX(i, (Rj.s > 0.01 ? 1 : 0) * Math.pow(1 - edad, 1.3) * (eje === 'R' ? 1.0 : 0.7));
          }
          prev = p;
        }
      });
      A.needsUpdate = B.needsUpdate = KK.needsUpdate = true;
      L.set({ reloj: 10, int: 1.5 * op, punta: 0, reposo: 1, apaga: 1 });
    },
    ocultar() { L.m.visible = false; },
  };
}

// ------------------------------------------------------------------ COTA DE LAS RUEDAS DE ATRÁS (frase 9): en el suelo, junto a la rueda de
// atrás izquierda, una línea recta hacia atrás, otra que gira con la rueda y el arco entre las dos (se dibuja al girar: 0 → 10°)
function angulo(padre) {
  const O = V(K.D.via + 0.16, 0.005, K.D.zR), L0 = 1.0, RA = 0.42;     // arco y «10°» cerca de la rueda: por encima de los subtítulos
  const G = new THREE.Group(); G.position.copy(O); G.visible = false; padre.add(G);
  const mk = n => lineasLuz({ px: 3.0, profundidad: true, orden: 7, nombre: n, anchoPunta: 0.08, decae: 0.4 });
  const A = mk('cotaRecta'); A.trazo([V(0, 0, 0), V(0, 0, -L0)], { t0: 0, t1: 0.3, k: 0.8 }); A.fin(); G.add(A.m);
  const giro = new THREE.Group(); G.add(giro);
  const B = mk('cotaRueda'); B.trazo([V(0, 0, 0), V(0, 0, -L0)], { t0: 0, t1: 0.3, k: 1.2 }); B.fin(); giro.add(B.m);
  const AR = mk('cotaArco'), PA = [];
  for (let i = 0; i <= 24; i++) { const a = -10 * GR * i / 24; PA.push(V(-RA * Math.sin(a), 0, -RA * Math.cos(a))); }
  AR.trazo(PA, { t0: 0, t1: 1, k: 1.4 }); AR.fin(); G.add(AR.m);
  return {
    pon(t, dR, op) {
      G.visible = op > 0.003;
      if (!G.visible) return;
      const u = t - T.atras + 0.1;
      A.set({ reloj: u, int: 1.4 * op, punta: 3, reposo: 0.7, apaga: 1 });
      B.set({ reloj: u, int: 1.6 * op, punta: 3, reposo: 0.9, apaga: 1 });
      giro.rotation.y = dR;
      AR.set({ reloj: cl(dR / (-10 * GR)), int: 1.8 * op, punta: 4, reposo: 0.9, apaga: 1 });
    },
    ocultar() { G.visible = false; },
    texto: () => O.clone().add(V(-(RA + 0.28) * Math.sin(-5 * GR), 0.10, -(RA + 0.28) * Math.cos(-5 * GR))),
  };
}

// ================================================================== DIRECCIÓN
export function dirige(t, r, k) {
  K = k; r.t0 = t;
  // depuración: window.CAMS[i] = [px, py, pz, mx, my, mz, fov, t del estado] → la cámara i (i = segundo entero) con el estado de ese t
  if (window.CAMS) { const cd = window.CAMS[Math.min(window.CAMS.length - 1, Math.floor(t + 1e-6))]; if (cd && cd[7] !== undefined) t = cd[7]; }
  const { P, D } = K;
  if (!P.ecuEsconde) {   // tramos del cable que van dentro de las cajas (no se ven: dentro manda la placa)
    P.ecuEsconde = [P.cabA.uDe(D.ECU.clone().add(V(0, 0.004, -0.058))), P.cabA.uDe(D.ECU.clone().add(V(0, 0.004, 0.058)))];
    P.ecuEsconde2 = [P.cabB.uDe(D.ECU2.clone().add(V(0, 0.004, -0.058))), P.cabB.uDe(D.ECU2.clone().add(V(0, 0.004, 0.058)))];
  }
  ESTELA.ocultar(); ANG.ocultar();
  for (const m of Object.values(P.txt)) m.visible = false;
  camara(t, r);                    // primero la cámara: los textos 3D se orientan con ella
  if (t < K.F[3][0]) frase1(t, r);
  else if (t < 12.4) frase34(t, r);
  else if (t < 17.6) frase5(t, r);
  else if (t < 22.4) frase6(t, r);
  else if (t < 28.7) frase7(t, r);
  else if (t < 33.8) frase8(t, r);
  else if (t < 42.0) frase9(t, r);
  else if (t < T.cola) frase10(t, r);
  else frase1(t - T.fin, r);
}
