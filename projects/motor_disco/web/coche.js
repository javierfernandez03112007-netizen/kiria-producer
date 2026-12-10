// «El motor de 13 kilos»: EL COCHE DE LUZ Y CRISTAL (frases 7 y 8), sin marca ni letras.
// Un gran turismo eléctrico de cuatro puertas (5,24 × 1,96 × 1,39 m, batalla 3,04): capó largo, techo en caída hasta la cola (fastback),
// cuatro puertas, ruedas de 22". Se DIBUJA con líneas de luz en una ola que sale del disco (cintura, hombros, techo, parabrisas, puertas,
// pasos de rueda, faros, piloto, ruedas, batería y los tres huecos de los motores), luego se llena de CRISTAL (otra ola, con el frente
// brillante) y aparecen las ruedas, los palieres y la batería. En «tres» el disco se hace tres que vuelan a su sitio (uno entre las ruedas
// de delante, dos juntos detrás; ejes a lo ancho, algo más gruesos: los de serie), «HASTA 1.169 CV», y el coche arranca hacia la cámara y
// le pasa al lado. Frase 8: la cámara se engancha detrás del coche y se mete en el motor de atrás a la derecha; el motor se suelta, el coche
// se va disolviéndose, el disco se tumba, se abre y baja a MOTC: queda el fotograma 0 de main.js (frase1 con t − FIN).
//
// COORDENADAS DEL COCHE (las de la geometría, dentro de K.G): +Z morro, +Y arriba, +X izquierda; origen en el suelo en el centro de la
// batalla. En la escena el coche mira a −Z (K.G gira π). EL MUNDO = la escena + un desplazamiento horizontal Δ(t) que no se ve (el suelo
// es negro y liso, el entorno está en el infinito): al principio el disco del director está donde lo deja el tramo anterior (MOTC por
// defecto) y al final, en MOTC; entre medias el coche arranca y recorre sus metros.
//
// API (como disco.js, lata.js y puerta.js):
//   await cargarMarcas()                  palabras de las frases 7 y 8 de ../tiempos.json → MC (M, si se da, manda sobre MC)
//   const K = build(S, { calidad })       K.G al escenario (el coche y los dos discos de serie que no son el del director); compartido(S)
//                                         devuelve siempre el mismo (dir7.js y dir8.js)
//   const e = estado(t, M, o)             (= K.estado) TODO lo de ese instante entre o.desde y FIN − o.cola (de ahí al final: frase1):
//     K.set(e)                            coche, líneas, cristal, ruedas, discos de serie
//     e.mot { pos, quat, escala }         el grupo del disco del director (MOT: disco + polvo)
//     e.disco                             D.set(e.disco)        e.campo  C.set(e.campo)        e.estudio  E.set(e.estudio)
//     e.camara { p, m, fov, ap, foco }    e.rotulos [{ txt, pantalla: [x, y], op, fr, grande }]   e.mb, e.dof, e.umbral, e.bloom, e.negro
//   o = { fin 41,9, desde (F7 − 0,1), cola 1,0 (s finales que hace frase1), inicio { pos, ang, w, exp, base } (cómo deja el disco el
//         tramo anterior; por defecto en MOTC, cerrado, girando a tope), F1cam(tc) → { p, m, fov } y angF1(tc) (los de main.js: K.F1) }
//   K.ancla.hueco(i) (mundo; 0 delante, 1 atrás izquierda, 2 atrás derecha = el del director), K.ancla.centro()
//   K.partes = { cuerpo, carroceria, lineas, huecos, ruedas[], palieres, bateria, discos[2], mats }
// Sonido (compose_motor.py): líneas en «coche» + 0,02; cristal en «coche» + 0,55; los tres discos salen en «tres» + 0,05 + 0,14·i y
// encajan 0,5 s después; contador en «tres» + 0,88; arranque en «tres» + 1,25 (pasa junto a la cámara ≈ + 0,8); dentro del motor en
// «Mándaselo» + 0,25.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as U from './util.js';
import * as DISCO from './disco.js';
import { lineasLuz, cristalMat, corteMat, corteUniformes, entornoProducto, conEntorno } from './rayosx.js';

const { cl, sm, lerp, eio } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ medidas (m, coordenadas del coche)
export const DC = {
  zN: 2.62, zT: -2.62,                     // punta del morro y de la cola
  zF: 1.50, zR: -1.54, rR: 0.370, rLl: 0.272, anchoR: 0.280, via: 0.842, rPaso: 0.415,
  heroe: V(0, 0.55, -0.10),                // dónde flota el disco mientras se dibuja el coche (en medio de la cabina)
  huecos: [V(0, 0.40, 1.30), V(0.058, 0.40, -1.34), V(-0.058, 0.40, -1.34)],   // delante · atrás izquierda · atrás derecha (el del director)
  escSerie: 1.25,                          // los de serie, algo más gruesos que el prototipo
};
export const MOTC = V(0, 0.24, 0);          // el disco del fotograma 0 (main.js)
// giro (mundo) de cada disco en su hueco: el eje del disco a lo ancho
const QZ = a => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
const Q_HUECO = [QZ(-Math.PI / 2), QZ(-Math.PI / 2), QZ(Math.PI / 2)];
const Q_COCHE = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);
const EJE_Y = V(0, 1, 0), GR = Math.PI / 180;
const PHI_E = -8 * GR;                     // acimut (escena) de la cámara al entrar: desde −Z (delante del coche) hacia +X
const PHI6_GIRO = 230 * GR - 1.5 * Math.PI; // giroLuz con que acaba dir6.js (GIRO6 de puerta.js)

// ------------------------------------------------------------------ perfiles a lo largo del coche (z → valor): Hermite con tangentes de
// Catmull-Rom (de projects/tourbillon/web/coche.js)
function perfil(P) {
  return z => {
    if (z <= P[0][0]) return P[0][1];
    if (z >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0; while (z > P[i + 1][0]) i++;
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const u = (z - p1[0]) / (p2[0] - p1[0]);
    const m1 = (p2[1] - p0[1]) / ((p2[0] - p0[0]) || 1), m2 = (p3[1] - p1[1]) / ((p3[0] - p1[0]) || 1), d = p2[0] - p1[0];
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    return h00 * p1[1] + h10 * d * m1 + h01 * p2[1] + h11 * d * m2;
  };
}
// arriba en el centro: morro bajo, capó largo, parabrisas tumbado, techo y caída larga hasta la cola (fastback), labio de la cola
const yTop = perfil([[-2.62, 0.80], [-2.52, 0.93], [-2.40, 0.985], [-2.22, 1.012], [-2.00, 1.048], [-1.70, 1.118], [-1.35, 1.207], [-1.00, 1.285],
  [-0.65, 1.345], [-0.30, 1.380], [0.00, 1.390], [0.20, 1.374], [0.40, 1.300], [0.60, 1.172], [0.80, 1.028], [0.92, 0.952], [1.10, 0.915],
  [1.50, 0.885], [1.90, 0.850], [2.20, 0.800], [2.40, 0.745], [2.52, 0.690], [2.62, 0.62]]);
// línea de cintura (bajo las ventanillas; delante, el borde del capó; detrás, el de la tapa): sube hacia atrás (cuña)
const yBel = perfil([[-2.62, 0.86], [-2.40, 0.930], [-2.10, 0.955], [-1.70, 0.960], [-1.20, 0.950], [-0.60, 0.935], [0.00, 0.920], [0.50, 0.905],
  [0.90, 0.890], [1.30, 0.870], [1.70, 0.845], [2.10, 0.800], [2.40, 0.735], [2.62, 0.66]]);
// hombro (lo más ancho del lado) y su medio ancho: caderas anchas detrás, aletas delante
const ySho = perfil([[-2.62, 0.70], [-2.20, 0.78], [-1.54, 0.80], [-0.80, 0.765], [0.00, 0.745], [0.80, 0.755], [1.50, 0.780], [2.10, 0.745], [2.62, 0.60]]);
const wSho = perfil([[-2.62, 0.86], [-2.40, 0.94], [-2.10, 0.975], [-1.54, 0.985], [-1.00, 0.968], [-0.40, 0.946], [0.30, 0.940], [0.90, 0.955],
  [1.50, 0.972], [1.95, 0.960], [2.25, 0.925], [2.45, 0.86], [2.62, 0.76]]);
// borde del techo (medio ancho), del parabrisas a la cola
const wRail = perfil([[-2.62, 0.50], [-2.20, 0.52], [-1.80, 0.56], [-1.40, 0.60], [-0.90, 0.635], [-0.30, 0.650], [0.20, 0.645], [0.60, 0.630],
  [0.95, 0.615], [1.50, 0.58], [2.62, 0.50]]);
// fondo: plano entre ejes; sube delante (labio) y detrás (difusor)
const yBot = perfil([[-2.62, 0.42], [-2.45, 0.33], [-2.20, 0.23], [-1.90, 0.165], [-1.50, 0.140], [-1.00, 0.128], [1.20, 0.128], [1.80, 0.140],
  [2.25, 0.175], [2.50, 0.24], [2.62, 0.30]]);
// redondeo del morro y de la cola: la sección se encoge hacia su centro (en planta más que en alzado)
const ZN0 = 2.08, ZT0 = -2.22;
function encoge(z) {
  if (z > ZN0) { const u = cl((z - ZN0) / (DC.zN - ZN0)); return [Math.pow(1 - Math.pow(u, 2.0), 1 / 2.0), Math.pow(1 - Math.pow(u, 4.0), 1 / 4.0)]; }
  if (z < ZT0) { const u = cl((ZT0 - z) / (ZT0 - DC.zT)); return [Math.pow(1 - Math.pow(u, 2.3), 1 / 2.3), Math.pow(1 - Math.pow(u, 5.0), 1 / 5.0)]; }
  return [1, 1];
}
// puntos de control de media sección (x ≥ 0), del fondo (centro) al techo (centro)
//   0 quilla · 1 borde del fondo · 2 canto · 3 talonera · 4 hombro · 5 cintura · 6 base del cristal (corona del capó) · 7 borde del techo · 8 · 9
function controles(z) {
  const yb = yBot(z), ys = ySho(z), hw = wSho(z), yl = yBel(z), yt = Math.max(yTop(z), yl + 0.01), xr = wRail(z);
  const g = sm(yt - yl, 0.08, 0.30);        // 1 en la cabina (ventanillas), 0 en el capó y en la tapa de atrás
  const ySi = Math.min(yb + 0.165, ys - 0.12);
  return [
    [0, yb - 0.004], [hw * 0.74, yb], [hw * 0.905, yb + 0.050], [hw * 0.940, ySi], [hw, ys], [hw * 0.958, yl],
    [lerp(hw * 0.86, hw * 0.925, g), lerp(yl + 0.45 * (yt - yl), yl + 0.022, g)],
    [lerp(hw * 0.62, xr, g), lerp(yt - 0.010, yt - 0.048, g)],
    [lerp(hw * 0.30, xr * 0.55, g), yt - 0.002 - 0.004 * g],
    [0, yt],
  ];
}
// Catmull-Rom centrípeto (de tourbillon) con un número fijo de puntos por tramo (los anillos casan y los brillos salen lisos)
function crc(p0, p1, p2, p3, u) {
  const d = (a, b) => Math.max(1e-5, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), t = lerp(t1, t2, u);
  const Lp = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
  const A1 = Lp(p0, p1, t0, t1), A2 = Lp(p1, p2, t1, t2), A3 = Lp(p2, p3, t2, t3);
  return Lp(Lp(A1, A2, t0, t2), Lp(A2, A3, t1, t3), t1, t2);
}
const CUENTAS = [3, 2, 3, 5, 4, 2, 6, 3, 3];
const IDX = CUENTAS.reduce((a, c) => { a.push(a[a.length - 1] + c); return a; }, [0]);    // índice de cada punto de control en la sección
function muestrea(C, cuentas) {
  const n = C.length, ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]], P = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = i > 0 ? C[i - 1] : ext(C[0], C[1]), p3 = i + 2 < n ? C[i + 2] : ext(C[n - 1], C[n - 2]);
    for (let k = 0; k < cuentas[i]; k++) P.push(crc(p0, C[i], C[i + 1], p3, k / cuentas[i]));
  }
  P.push([...C[n - 1]]);
  return P;
}
function seccion(z) {
  const C = controles(z), [fx, fy] = encoge(z), yc = (C[0][1] + C[C.length - 1][1]) / 2;
  return muestrea(C, CUENTAS).map(([x, y]) => [Math.max(0, x) * fx, yc + (y - yc) * fy]);
}
// x del lado (del canto a la base del cristal) a la altura y
function xLado(z, y) {
  const h = seccion(z);
  for (let i = IDX[2]; i < IDX[6]; i++) { const a = h[i], b = h[i + 1]; if ((a[1] - y) * (b[1] - y) <= 0) { const u = (y - a[1]) / ((b[1] - a[1]) || 1e-9); return lerp(a[0], b[0], cl(u)); } }
  return null;
}
// z de la cara del morro (lado = 1) o de la cola (−1) en (x, y): donde el lado de la sección pasa por x
function zPunta(x, y, lado) {
  let a = lado > 0 ? 1.6 : -1.6, b = lado > 0 ? DC.zN - 1e-4 : DC.zT + 1e-4;
  const f = z => { const xs = xLado(z, y); return xs === null ? -1 : xs - Math.abs(x); };
  if (f(a) < 0) return null;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
  return (a + b) / 2;
}
// superficie por secciones (anillo cerrado: media sección y su espejo), normales hacia fuera
function loft(zs) {
  const P = [], I = [];
  let m = 0;
  for (const z of zs) {
    const h = seccion(z), ring = [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    m = ring.length;
    for (const [x, y] of ring) P.push(x, y, z);
  }
  for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < m; k++) {
    const a = i * m + k, b = i * m + (k + 1) % m, c = (i + 1) * m + k, d = (i + 1) * m + (k + 1) % m; I.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
function zsCarroceria(N) {
  const z = [];
  for (let i = 0; i <= N; i++) { const u = i / N, w = 0.5 - 0.5 * Math.cos(u * Math.PI); z.push(lerp(DC.zT, DC.zN, lerp(u, w, 0.55))); }
  return z;
}

// ------------------------------------------------------------------ materiales
function materiales() {
  const goma = new THREE.MeshStandardMaterial({ color: 0x0e0e10, metalness: 0, roughness: 0.78 });
  const llanta = new THREE.MeshStandardMaterial({ color: 0xa4a8ae, metalness: 1, roughness: 0.20, side: THREE.DoubleSide });
  const llantaOsc = new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.6, roughness: 0.5 });
  const disco = new THREE.MeshStandardMaterial({ color: 0x8b8e93, metalness: 1, roughness: 0.38 });
  const pinza = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.6, roughness: 0.4 });
  const acero = new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.18 });
  const fuelle = new THREE.MeshStandardMaterial({ color: 0x151517, metalness: 0, roughness: 0.65 });
  const bateria = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.8, roughness: 0.35, transparent: true, opacity: 0.30, depthWrite: false });
  return { goma, llanta, llantaOsc, disco, pinza, acero, fuelle, bateria };
}
// recorta los pasos de rueda en la carrocería (posición y normal del coche: la carrocería cuelga de cuerpo, sin giro); encadena el shader
function conPasos(mat) {
  const prev = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  const k0 = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey() : mat.type;
  const f = v => v.toFixed(4);
  mat.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoche; varying float vNx;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoche = position; vNx = normal.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vCoche; varying float vNx;
        bool enPaso(float zc) { return abs(vCoche.x) > 0.62 && abs(vNx) > 0.30 && length(vCoche.yz - vec2(${f(DC.rR)}, zc)) < ${f(DC.rPaso)}; }`)
      .replace('void main() {', `void main() {
        if (enPaso(${f(DC.zF)}) || enPaso(${f(DC.zR)})) discard;`);
  };
  mat.customProgramCacheKey = () => 'pasos1|' + k0;
  return mat;
}

// ------------------------------------------------------------------ rueda (eje local = z, cara de fuera hacia +z) (de tourbillon, más sencilla)
function rueda(M, q) {
  const r = DC.rR, a = DC.anchoR / 2, rLl = DC.rLl;
  const G = new THREE.Group(), gira = new THREE.Group(); G.add(gira);
  const nr = Math.round(96 * q) + 24;
  // neumático: banda, hombros redondos, flancos abombados
  const banda = [], hom = [], fl = [];
  for (let i = 0; i <= 12; i++) { const z = lerp(-a + 0.03, a - 0.03, i / 12); banda.push([r - 0.002 * (2 * z / DC.anchoR) ** 2, z]); }
  for (let i = 0; i <= 6; i++) { const f = i / 6 * Math.PI / 2; hom.push([r - 0.03 + 0.03 * Math.cos(f), a - 0.03 + 0.03 * Math.sin(f)]); }
  for (let i = 0; i <= 8; i++) { const u = i / 8; fl.push([lerp(r - 0.03, rLl + 0.012, u), a + 0.004 * Math.sin(u * Math.PI) - 0.012 * u]); }
  const perfilN = [...fl.map(([x, z]) => [x, -z]).reverse(), ...hom.map(([x, z]) => [x, -z]).reverse(), ...banda, ...hom, ...fl];
  gira.add(new THREE.Mesh(U.torno(perfilN, nr), M.goma));
  // llanta: aro, 10 radios (5 dobles) algo cóncavos, tapa central; fondo oscuro detrás
  const aro = [[rLl + 0.012, -a + 0.012], [rLl, -a + 0.02], [rLl - 0.01, -a + 0.04], [rLl - 0.012, a - 0.05], [rLl - 0.004, a - 0.02], [rLl + 0.01, a - 0.006], [rLl + 0.014, a - 0.016]];
  gira.add(new THREE.Mesh(U.torno(aro, nr), M.llanta));
  const rad = [], zR = rr => a - 0.022 - 0.045 * (1 - rr / rLl) ** 1.5;
  for (let k = 0; k < 5; k++) for (const sg of [-1, 1]) {
    const a0 = k / 5 * TAU + sg * 0.085;
    rad.push(U.barrido(s => { const rr = lerp(0.07, rLl - 0.006, s), ang = a0 + sg * 0.05 * s; return { x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, z: zR(rr), w: lerp(0.016, 0.011, s), h: 0.012, rc: 0.004, copa: 0.002 }; }, 10, 3));
  }
  gira.add(new THREE.Mesh(mergeGeometries(rad), M.llanta));
  // tapa central (perfil de fuera hacia el eje: normales hacia fuera)
  gira.add(new THREE.Mesh(U.torno([[0.075, a - 0.09], [0.075, a - 0.06], [0.065, a - 0.03], [0.04, a - 0.014], [0.0, a - 0.012]], 40), M.llanta));
  gira.add(new THREE.Mesh(new THREE.CircleGeometry(rLl - 0.01, 48).translate(0, 0, -0.03), M.llantaOsc));
  // disco de freno (gira) y pinza (fija)
  const rd = rLl - 0.045;
  gira.add(new THREE.Mesh(U.torno([[rd, a - 0.11], [rd, a - 0.075], [0.09, a - 0.075], [0.09, a - 0.11]], nr), M.disco));
  const pz = new THREE.Mesh(U.ext(U.aShape(U.contorno([[[rd - 0.06, -0.12], [rd + 0.03, -0.12]], [[rd + 0.03, -0.12], [rd + 0.03, 0.12]], [[rd + 0.03, 0.12], [rd - 0.06, 0.12]], [[rd - 0.06, 0.12], [rd - 0.06, -0.12]]], 0.03)), 0.07, 0.006, 2, 12), M.pinza);
  pz.position.z = a - 0.13; pz.rotation.z = Math.PI * 0.62; G.add(pz);
  return { G, gira };
}

// ------------------------------------------------------------------ construcción
let UNICO = null;
export function compartido(S, o) { if (!UNICO) UNICO = build(S, o); return UNICO; }

export function build(S, o = {}) {
  const q = o.calidad ?? 1, M = materiales();
  const G = new THREE.Group(); G.name = 'COCHE';
  const cuerpo = new THREE.Group(); cuerpo.name = 'cuerpo'; G.add(cuerpo);     // lo que lleva la luz de producto (no los discos)
  const UC = corteUniformes();                // ola del cristal (esfera que crece desde el disco) y disolución final (tramada)
  UC.uEsf.value = 1; UC.uBanda.value = 0.06; UC.uBrilloCol.value.setRGB(0.75, 0.88, 1.0);
  const UCg = { ...UC, uKeep: { value: 1 } };   // el cristal no se trama al disolverse: se apaga (opacidad)

  // ---- carrocería de cristal
  const geo = loft(zsCarroceria(Math.round(150 * q) + 40));
  const vidrio = cristalMat({ cara: 0.010, borde: 0.16, rim: 0.50, refl: 0.35, potRim: 3.0, lado: THREE.FrontSide });
  const carroceria = new THREE.Mesh(geo, conPasos(corteMat(vidrio, UCg, +1))); carroceria.name = 'carroceria'; carroceria.renderOrder = 9; cuerpo.add(carroceria);

  // ---- ruedas, palieres y batería (macizos; aparecen con la ola del cristal)
  const ruedas = [];
  for (const [zc, lado] of [[DC.zF, 1], [DC.zF, -1], [DC.zR, 1], [DC.zR, -1]]) {
    const w = rueda(M, q); w.G.position.set(lado * DC.via, DC.rR, zc); w.G.rotation.y = lado * Math.PI / 2; cuerpo.add(w.G); ruedas.push({ ...w, lado });
  }
  const palieres = new THREE.Group(); palieres.name = 'palieres'; cuerpo.add(palieres);
  {
    const ejes = [], fuelles = [];
    const tramo = (a, b) => {
      const d = b.clone().sub(a), L = d.length(), c = new THREE.CylinderGeometry(0.016, 0.016, L, 20, 1, true);
      c.translate(0, L / 2, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); c.translate(a.x, a.y, a.z); ejes.push(c);
      for (const [p, s] of [[a, 1], [b, -1]]) {       // fuelles (juntas homocinéticas) en las dos puntas
        const f = U.torno([[0.016, 0], [0.034, 0.012], [0.028, 0.022], [0.036, 0.034], [0.030, 0.046], [0.038, 0.058], [0.024, 0.075], [0.016, 0.085]], 24);
        f.rotateX(-Math.PI / 2); f.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize().multiplyScalar(s))); f.translate(p.x, p.y, p.z); fuelles.push(f);
      }
    };
    const [h0, h1, h2] = DC.huecos, e = 0.0375 * DC.escSerie + 0.006;
    for (const lado of [1, -1]) {
      tramo(V(h0.x + lado * e, h0.y, h0.z), V(lado * (DC.via - 0.11), DC.rR, DC.zF));
      const h = lado > 0 ? h1 : h2;
      tramo(V(h.x + lado * e, h.y, h.z), V(lado * (DC.via - 0.11), DC.rR, DC.zR));
    }
    const plano = g => (g.index ? g.toNonIndexed() : g);
    palieres.add(new THREE.Mesh(mergeGeometries(ejes.map(plano)), M.acero));
    palieres.add(new THREE.Mesh(mergeGeometries(fuelles.map(g => { g.deleteAttribute('uv'); return plano(g); })), M.fuelle));
  }
  const bateria = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.11, 2.10), M.bateria); bateria.position.set(0, 0.205, -0.02); bateria.name = 'bateria'; cuerpo.add(bateria);
  // a todo lo macizo, el corte de la ola (se ve dentro de la esfera) con el mismo brillo en el frente
  const matsCorte = new Map();
  cuerpo.traverse(m => {
    if (!m.isMesh || m === carroceria) return;
    if (!matsCorte.has(m.material)) matsCorte.set(m.material, corteMat(m.material.clone(), UC, +1));
    m.material = matsCorte.get(m.material);
  });
  // ---- luz de producto propia (rayosx.js) para el cristal, las ruedas y los palieres
  const giraLuz = conEntorno(cuerpo, entornoProducto(S.renderer));

  // ---- los dos discos de serie que no son el del director (delante y atrás a la izquierda): sin sus luces (no hacen falta y cuestan)
  const discos = [0, 1].map(i => {
    const d = DISCO.build(S, { calidad: 0.5 * q + 0.1 });
    const luces = []; d.G.traverse(ob => { if (ob.isLight) luces.push(ob); }); for (const l of luces) l.parent.remove(l);
    const hechos = new Set();
    d.G.traverse(m => { if (m.isMesh) for (const mt of [].concat(m.material)) if (!hechos.has(mt)) { hechos.add(mt); corteMat(mt, UC, +1); } });
    const g = new THREE.Group(); g.name = 'discoSerie' + i; g.add(d.G); g.visible = false; G.add(g);
    return { D: d, g };
  });

  // ---- LÍNEAS DE LUZ: se encienden en una ola que sale del disco (reloj = s desde que empieza la ola; velocidad VL)
  const VL = 3.2, H0 = DC.heroe;
  const lin = lineasLuz({ px: 1.05, profundidad: true, orden: 14, nombre: 'lineasCoche', anchoPunta: 0.07, decae: 0.30 });
  const C1 = [0.80, 0.90, 1.0], C2 = [1.0, 0.24, 0.16];
  const ola = P => P.map(p => p.distanceTo(H0) / VL);
  const pon = (P, k = 1, ancho = 1, col = C1) => { if (P.length > 1) lin.trazo(P, { ts: ola(P), k, ancho, col }); };
  const zDe = (a, b, n) => { const r = []; for (let i = 0; i <= n; i++) r.push(lerp(a, b, i / n)); return r; };
  const lineaK = (k, z0, z1, n, lado) => zDe(z0, z1, n).map(z => { const [x, y] = seccion(z)[IDX[k]]; return V(lado * x * 1.003, y, z); });
  // cruce de una sección entre los puntos de control a y b (de un lado al otro por arriba si ambos)
  const cruce = (z, a, b, ambos = true) => {
    const h = seccion(z), P = []; for (let i = IDX[a]; i <= IDX[b]; i++) P.push(V(h[i][0] * 1.003, h[i][1], z));
    if (!ambos) return P;
    return [...P, ...P.slice(0, -1).reverse().map(p => V(-p.x, p.y, p.z))];
  };
  const enLado = (z, y, lado) => { const x = xLado(z, y); return x === null ? null : V(lado * (x + 0.004), y, z); };
  for (const lado of [1, -1]) {
    pon(lineaK(5, -2.50, 2.50, 90, lado), 1.0, 1.1);                 // cintura (y bordes del capó y de la tapa)
    pon(lineaK(4, -2.52, 2.52, 90, lado), 0.75);                     // hombro
    pon(lineaK(3, DC.zR + 0.45, DC.zF - 0.45, 50, lado), 0.55);      // talonera
    pon(lineaK(7, -1.95, 2.30, 80, lado), 1.0, 1.05);                // borde del techo → montante del parabrisas → pliegue del capó
    for (const z of [-0.12, -1.10]) pon(cruce(z, 5, 7, false).map(p => V(lado * p.x, p.y, p.z)), 0.7);     // pilares B y C
    for (const z of [0.98, -0.12, -1.10]) { const P = []; for (const y of zDe(0.33, 0.86, 10)) { const p = enLado(z, y, lado); if (p) P.push(p); } pon(P, 0.45); }   // puertas
    for (const zc of [DC.zF, DC.zR]) {                               // pasos de rueda
      const P = []; for (const a of zDe(-0.22, Math.PI + 0.22, 36)) { const y = DC.rR + DC.rPaso * Math.sin(a), z = zc + DC.rPaso * Math.cos(a); const p = enLado(z, y, lado); if (p) P.push(p); }
      pon(P, 0.8);
    }
    { const P = []; for (const x of zDe(0.46, 0.83, 14)) { const y = 0.655 - 0.05 * ((x - 0.46) / 0.37) ** 2, z = zPunta(x, y, 1); if (z !== null) P.push(V(lado * x, y, z + 0.004)); } pon(P, 1.8, 1.3); }   // faro
  }
  { const P = []; for (const x of zDe(-0.86, 0.86, 40)) { const y = 0.905 - 0.02 * (x / 0.86) ** 2, z = zPunta(x, y, -1); if (z !== null) P.push(V(x, y, z - 0.004)); } pon(P, 1.6, 1.25, C2); }   // piloto
  {   // toma de aire de delante (sin parrilla de marca): un marco ancho en la parte baja del morro
    const pts = U.contorno([[[-0.55, 0.24], [0.55, 0.24]], [[0.55, 0.24], [0.50, 0.42]], [[0.50, 0.42], [-0.50, 0.42]], [[-0.50, 0.42], [-0.55, 0.24]]], 0.05, 6);
    const P = []; for (const [x, y] of [...pts, pts[0]]) { const z = zPunta(x, y, 1); if (z !== null) P.push(V(x, y, z + 0.004)); }
    pon(P, 0.7);
  }
  pon(cruce(0.90, 6, 9), 0.9); pon(cruce(0.21, 7, 9), 0.9); pon(cruce(-0.52, 7, 9), 0.8); pon(cruce(-2.02, 6, 9), 0.8);   // parabrisas y luneta
  for (const z of [-2.15, -1.35, -0.55, 0.55, 1.35, 2.05]) pon(cruce(z, 3, 9), 0.20, 0.9);                                       // costillas (cortes del escáner)
  for (const [zc, lado] of [[DC.zF, 1], [DC.zF, -1], [DC.zR, 1], [DC.zR, -1]]) {   // ruedas: neumático, llanta y 5 radios
    const x = lado * (DC.via + DC.anchoR / 2 + 0.004), circ = (r, n) => zDe(0, TAU, n).map(a => V(x, DC.rR + r * Math.sin(a), zc + r * Math.cos(a)));
    pon(circ(DC.rR - 0.004, 48), 0.7); pon(circ(DC.rLl, 40), 0.5);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; pon([V(x - lado * 0.03, DC.rR + 0.075 * Math.sin(a), zc + 0.075 * Math.cos(a)), V(x - lado * 0.01, DC.rR + (DC.rLl - 0.01) * Math.sin(a), zc + (DC.rLl - 0.01) * Math.cos(a))], 0.4); }
  }
  {   // batería (el «monopatín» entre los ejes): contorno arriba y los módulos
    const y = 0.262, x0 = 0.70, z0 = -1.07, z1 = 1.03;
    pon([V(x0, y, z0), V(x0, y, z1), V(-x0, y, z1), V(-x0, y, z0), V(x0, y, z0)], 0.45);
    for (const z of zDe(z0, z1, 6).slice(1, -1)) pon([V(x0, y, z), V(-x0, y, z)], 0.22);
    pon([V(0, y, z0), V(0, y, z1)], 0.22);
  }
  lin.fin(); G.add(lin.m);
  // los tres huecos de los motores: un aro de luz cada uno (brilla al encajar su disco)
  const huecos = lineasLuz({ px: 1.15, profundidad: false, orden: 15, nombre: 'huecos', anchoPunta: 0.06, decae: 0.3 });
  DC.huecos.forEach(h => {
    const P = zDe(0, TAU, 48).map(a => V(h.x, h.y + 0.168 * Math.sin(a), h.z + 0.168 * Math.cos(a)));
    huecos.trazo(P, { ts: P.map(p => p.distanceTo(H0) / VL), k: 1, col: [1.0, 0.72, 0.45] });
  });
  huecos.fin(); G.add(huecos.m);

  const K = { G, DC, UC, VL, partes: { cuerpo, carroceria, lineas: lin.m, huecos: huecos.m, ruedas, palieres, bateria, discos, mats: M } };

  // ---- set: acepta el estado entero (e.coche) o solo lo del coche
  K.set = (e = {}) => {
    const c = e.coche || e;
    const st = K.st = { pos: V(0, 0, 0), lineas: -1, reposo: 0.45, cristal: -1, disuelve: 0, ruedas: 0, giroLuz: 0, t: 0, huecos: [0, 0, 0], discos: [], visible: true, ...c };
    G.visible = st.visible !== false;
    G.position.copy(st.pos); G.quaternion.copy(st.quat || Q_COCHE); G.scale.setScalar(1);
    G.updateMatrixWorld(true);
    const keep = 1 - st.disuelve, enc = st.lineas > -0.5 ? 1 : 0;
    lin.set({ reloj: st.lineas, int: 2.0, punta: 6, reposo: st.reposo, apaga: keep * enc });
    huecos.set({ reloj: st.lineas, int: 1.4 + 6 * Math.max(...st.huecos), punta: 5, reposo: 0.35, apaga: keep * enc * (1 - sm(st.lineas, 4.2, 4.6)) });
    // ola del cristal: esfera desde el disco (en el mundo) con el frente brillante; luego, disolver
    const cO = H0.clone().applyMatrix4(G.matrixWorld);
    UC.uPlano.value.set(cO.x, cO.y, cO.z, st.cristal < 0 ? -1 : st.cristal * VL * 1.15);
    UC.uKeep.value = keep; UC.uSemilla.value = (st.t * 60) % 97;
    UC.uBrillo.value = st.cristal > 0 && st.cristal < 1.4 ? 1.0 * (1 - sm(st.cristal, 0.6, 1.3)) : 0;
    vidrio.userData.u.op.value = keep;
    const hay = st.cristal > 0 && keep > 0.002;
    cuerpo.visible = hay;
    for (const r of ruedas) r.gira.rotation.z = r.lado * st.ruedas;
    giraLuz(st.giroLuz);
    discos.forEach((d, i) => {       // [{ pos (coche), quat (coche), escY, ang, base, visible }]
      const s = st.discos[i];
      d.g.visible = !!(s && s.visible) && keep > 0.002;
      if (!d.g.visible) return;
      d.g.position.copy(s.pos); d.g.quaternion.copy(s.quat); d.g.scale.set(1, s.escY ?? 1, 1);
      d.D.set({ ang: s.ang || 0, exp: 0, onda: 0, luz: 0, base: s.base || 0, halo: 0, luzPunto: 0 });
    });
  };
  K.ancla = {
    centro: () => { G.updateMatrixWorld(true); return V(0, 0.6, 0).applyMatrix4(G.matrixWorld); },
    hueco: i => { G.updateMatrixWorld(true); return DC.huecos[i].clone().applyMatrix4(G.matrixWorld); },
  };
  K.estado = (t, Mk, o2) => estado(t, Mk, o2);
  K.estadoFrase7 = K.estado; K.estadoFrase8 = K.estado;
  K.set({});
  return K;
}

// ================================================================== COREOGRAFÍA · FRASES 7 Y 8
export const MC = { f7: 33.03, coche: 33.74, nuevo: 34.59, amg: 34.86, electrico: 35.58, lleva: 36.06, tres: 36.46, f8: 38.638, mandaselo: 38.64,
  quien: 39.16, grande: 39.93, potente: 40.62, f8Fin: 41.019 };
const CLAVES_C = [['coche', 7, 'coche'], ['nuevo', 7, 'nuevo'], ['amg', 7, 'amg'], ['electrico', 7, 'eléctrico'], ['lleva', 7, 'lleva'], ['tres', 7, 'tres'],
  ['mandaselo', 8, 'mándaselo'], ['quien', 8, 'quien'], ['grande', 8, 'grande'], ['potente', 8, 'potente']];
const limpia = s => s.toLowerCase().replace(/[…,.:;¿?¡!«»"]/g, '').trim();
export async function cargarMarcas(url = new URL('../tiempos.json', import.meta.url)) {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    for (const [k, fi, w] of CLAVES_C) {
      const h = d[fi - 1] && d[fi - 1].words.find(x => limpia(x.w) === limpia(w));
      if (h) { MC[k] = h.start; MC[k + 'Fin'] = h.end; } else console.error(`ERROR coche: no encuentro «${w}» en la frase ${fi}`);
    }
    if (d[6]) MC.f7 = d[6].start;
    if (d[7]) { MC.f8 = d[7].start; MC.f8Fin = d[7].end; }
  } catch (e) { console.error('ERROR tiempos.json (coche: uso los de MC)', e); }
  return MC;
}
function crNU(K, t, j) {
  const n = K.length;
  if (t <= K[0][0]) return K[0][j];
  if (t >= K[n - 1][0]) return K[n - 1][j];
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const k1 = K[i], k2 = K[i + 1];
  const k0 = i > 0 ? K[i - 1] : [k1[0] - (k2[0] - k1[0]), ...k1.slice(1)];
  const k3 = i + 2 < n ? K[i + 2] : [k2[0] + (k2[0] - k1[0]), ...k2.slice(1)];
  const [t0, t1, t2, t3] = [k0[0], k1[0], k2[0], k3[0]], [p0, p1, p2, p3] = [k0[j], k1[j], k2[j], k3[j]];
  const A1 = ((t1 - t) * p0 + (t - t0) * p1) / (t1 - t0), A2 = ((t2 - t) * p1 + (t - t1) * p2) / (t2 - t1), A3 = ((t3 - t) * p2 + (t - t2) * p3) / (t3 - t2);
  const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
  return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
}
const claveEn = (K, t) => K[0].slice(1).map((_, j) => crNU(K, t, j + 1));
function integra(w, a, t, h = 1 / 240) { if (t <= a) return 0; let s = a, ang = 0; while (s < t) { const d = Math.min(h, t - s); ang += w(s + d / 2) * d; s += d; } return ang; }
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// el fotograma 0 de main.js (frase1 con t < 0: la cola del vídeo): copia de F1.K para el laboratorio; el director pasa los suyos (K.F1)
export const F1K = [[-1.2, 0.70, 0.36, 0.74, 0.236, 38], [0.0, 0.60, 0.42, 0.92, 0.236, 38], [1.3, 0.44, 0.48, 1.06, 0.215, 35]];
export function F1cam(tc) { const [az, el, rr, my, fov] = claveEn(F1K, tc); const m = V(0, my, 0); return { p: U.orbita(m, rr, az, el), m, fov }; }
export const W_F1 = TAU * 0.25;             // rad/s del disco en el fotograma 0 (F1.w con t < 0,5)
// lo que hace frase1(tc) con tc < 0 (copia para el laboratorio; con el director, opciones() lo graba de K.frase1 en cada instante)
export function F1copia(tc) {
  const c = F1cam(tc), ap = 0.00012;
  return {
    disco: { ang: W_F1 * tc, exp: 1, sep: DISCO.DIM.sep, onda: 0, luz: 0, base: 0.30, cola: 0.7, halo: 0, luzPunto: 0 },
    campo: { t: tc, arcos: 0.85, hilo: 0.9, chispas: 0.7, limaduras: 0.8, ejes: 0, remolino: 0, motas: 0.7, w: W_F1 },
    estudio: { centro: MOTC.clone(), altura: 0.24, sombra: 0.3, charco: 2.2, giroLuz: 0.35 },
    camara: { p: c.p, m: c.m, fov: c.fov, ap },
    r: { mb: 16, umbral: 0.85, bloom: 1.6, dof: { ap, foco: c.p.distanceTo(c.m) } },
  };
}
// la cámara entre dos poses: el punto de mira en línea recta, la dirección por el arco y la distancia en escala logarítmica (un alejamiento
// grande —del disco al coche entero— va igual de suave al principio que al final)
function mezclaCam(a, b, k) {
  if (k <= 0) return { p: a.p.clone(), m: a.m.clone(), fov: a.fov };
  if (k >= 1) return { p: b.p.clone(), m: b.m.clone(), fov: b.fov };
  const m = a.m.clone().lerp(b.m, k);
  const da = a.p.clone().sub(a.m), db = b.p.clone().sub(b.m), la = da.length(), lb = db.length();
  const dir = da.divideScalar(la).lerp(db.divideScalar(lb), k).normalize();
  return { p: m.clone().addScaledVector(dir, Math.exp(lerp(Math.log(la), Math.log(lb), k))), m, fov: lerp(a.fov, b.fov, k) };
}

// tiempos de la coreografía (de las marcas)
function marcas(M, o) {
  const T = {};
  for (const k of Object.keys(MC)) T[k] = M && M[k] !== undefined ? M[k] : MC[k];
  T.fin = o.fin ?? 41.9;
  T.ent = o.desde ?? T.f7 - 0.1;           // entra el tramo (el disco viene del anterior)
  T.ola = T.coche + 0.02;                 // empiezan las líneas
  T.vid = T.coche + 0.55;                 // ola del cristal
  T.sale = i => T.tres + 0.05 + 0.14 * i; // cada disco sale… y encaja 0,5 s después
  T.cont = T.tres + 0.05 + 0.28 + 0.55;   // contador
  T.arr = T.tres + 1.25;                  // arranque
  T.dentro = T.mandaselo + 0.25;          // la cámara llega al motor de atrás
  T.suelta = T.dentro + 0.06;             // el motor se suelta del coche
  T.llega = T.suelta + 1.0;               // y está en MOTC, abierto
  T.cola = T.fin - (o.cola ?? 1.0);       // desde aquí manda frase1(t − FIN)
  return T;
}
// recorrido del coche (m hacia −Z de la escena): 26 m/s² (2,6 g: exagerado a propósito) durante 1 s, luego sigue a 26 m/s
const ACEL = 26, D1 = 1.0;
function recorrido(t, T) {
  const d = t - T.arr; if (d <= 0) return 0;
  return d <= D1 ? 0.5 * ACEL * d * d : 0.5 * ACEL * D1 * D1 + ACEL * D1 * (d - D1);
}
const velocidad = (t, T) => { const d = t - T.arr; return d <= 0 ? 0 : ACEL * Math.min(d, D1); };
const aEsc = (p, s) => V(-p.x, p.y, -p.z - s);          // coche → escena (gira π y avanza s hacia −Z)

// el disco del director en la escena (sin Δ)
function heroeEsc(t, T, inicioY) {
  const H = DC.heroe, h2 = DC.huecos[2], sale2 = T.sale(2);
  if (t < sale2) return aEsc(V(H.x, lerp(inicioY, H.y, eio(sm(t, T.ent + 0.05, T.ola - 0.04))), H.z), 0);
  const u = eio(cl((t - sale2) / 0.5));
  const enCoche = u2 => V(lerp(H.x, h2.x, u2), lerp(H.y, h2.y, u2) + 0.22 * Math.sin(Math.PI * u2), lerp(H.z, h2.z, u2));
  if (t < T.suelta) return aEsc(enCoche(u), recorrido(t, T));
  // suelto: sigue hacia −Z frenando (el coche se le va por delante), baja a la altura de MOTC
  const p = aEsc(h2, recorrido(T.suelta, T)), v0 = velocidad(T.suelta, T);
  p.z -= v0 * integra(x => 1 - sm(x, T.suelta, T.suelta + 0.55), T.suelta, t, 1 / 120);
  p.y = lerp(h2.y, MOTC.y, eio(sm(t, T.suelta + 0.05, T.llega - 0.1)));
  return p;
}

export function estado(t, M, o = {}) {
  const T = marcas(M, o), e = { t, T };
  // cómo deja el disco el tramo anterior (dir6.js: K.MOT en MOTC, cerrado, a 7,5 vueltas/s, con el remolino; su cámara a ≈ 1,1 m)
  const ini = o.inicio || {};
  const iPos = ini.pos || MOTC, w0 = ini.w ?? TAU * 7.5, exp0 = ini.exp ?? 0, base0 = ini.base ?? 0.18;
  const camF1 = o.F1cam || F1cam, angF1 = o.angF1 || (tc => W_F1 * tc), wF1 = o.wF1 ?? W_F1;
  const s = recorrido(t, T);
  const carEsc = V(0, 0, -s);
  const tc = t - T.fin;
  const f1 = t > T.dentro + 0.3 ? (o.F1estado || F1copia)(tc) : null;      // lo que pone frase1 en este instante (el final)

  // ---- el mundo = la escena girada θ alrededor de la vertical + desplazada (no se ve: suelo negro y liso, entorno en el infinito y girado
  // con ella). θ0 hace que la cámara de la entrada sea la del tramo anterior sin dar la vuelta; vuelve a 0 durante la persecución.
  // El desplazamiento pone el disco donde lo dejó el tramo anterior al principio y en MOTC desde el arranque.
  const th0 = o.giro0 ?? 0, th = th0 * (1 - eio(sm(t, T.arr + 0.30, T.dentro)));
  const qY = new THREE.Quaternion().setFromAxisAngle(EJE_Y, th);
  const hIni = aEsc(DC.heroe, 0), hEsc = heroeEsc(t, T, iPos.y);
  const wL = eio(sm(t, T.arr + 0.25, T.arr + 0.95));
  const ref = hIni.clone().lerp(hEsc, wL), obj = iPos.clone().lerp(MOTC, wL);
  const W = p => { const d = V(p.x - ref.x, 0, p.z - ref.z).applyAxisAngle(EJE_Y, th); return V(obj.x + d.x, p.y, obj.z + d.z); };

  // ---- giro del disco del director (en su grupo; en el mundo, + θ): a tope al llegar, medio mientras se dibuja el coche, a tope al
  // arrancar, el del fotograma 0 al final; una corrección repartida en el giro rápido hace que en FIN − cola caiga en el ángulo de frase1
  const w = x => {
    if (x < T.arr - 0.05) return lerp(w0, 2.4, sm(x, T.coche - 0.6, T.coche));
    if (x < T.dentro + 0.2) return lerp(2.4, 17, sm(x, T.arr - 0.05, T.arr + 0.9));
    return lerp(17, wF1, sm(x, T.dentro + 0.2, T.dentro + 1.2));
  };
  const ang0 = (ini.ang ?? 0) - th0;
  const total = ang0 + integra(w, T.ent, T.cola);
  let delta = (angF1(T.cola - T.fin) - total) % TAU; if (delta > Math.PI) delta -= TAU; if (delta < -Math.PI) delta += TAU;
  const ang = ang0 + integra(w, T.ent, t) + delta * sm(t, T.arr + 0.3, T.dentro + 0.5);

  // ---- el disco del director: héroe en la cabina → vuela al hueco 2 → se suelta, se tumba, se abre → MOTC
  const sale2 = T.sale(2), u2 = eio(cl((t - sale2) / 0.5));
  let quat = new THREE.Quaternion().slerp(Q_HUECO[2], u2), escY = lerp(1, DC.escSerie, u2);
  if (t > T.suelta) {
    quat = Q_HUECO[2].clone().slerp(new THREE.Quaternion(), eio(sm(t, T.suelta + 0.10, T.llega - 0.25)));
    escY = lerp(DC.escSerie, 1, sm(t, T.suelta + 0.25, T.llega - 0.2));
  }
  const heroW = W(hEsc);
  e.mot = { pos: heroW, quat: qY.clone().multiply(quat), escala: V(1, escY, 1) };
  const exp = t < T.ola ? lerp(exp0, 0, eio(sm(t, T.ent, T.ent + 0.5))) : eio(sm(t, T.suelta + 0.40, T.llega - 0.05));
  const pulso = (t0, k, tau = 0.35) => (t > t0 ? k * Math.exp(-(t - t0) / tau) : 0);
  const fin0 = sm(t, T.llega - 0.4, T.cola);                                       // entra el estado del fotograma 0
  const base = lerp(base0, 0.10, sm(t, T.ent, T.ent + 0.6)) + pulso(T.ola, 0.6) + pulso(T.sale(2) + 0.5, 0.7, 0.3)
    + 0.40 * sm(t, T.arr, T.arr + 0.6) * (1 - sm(t, T.suelta, T.suelta + 0.6));
  e.disco = { ang, exp, sep: DISCO.DIM.sep, onda: 0, luz: 0, base: f1 ? lerp(base, f1.disco.base, fin0) : base, cola: 0.7, halo: 0, luzPunto: 0 };
  // polvo: el remolino del tramo anterior se va; al abrirse, los arcos del fotograma 0. Su reloj pasa de t a t − FIN (el mismo dibujo que
  // en el segundo 0) en el arranque, con las motas apagadas y la cámara barriendo
  const kc = sm(t, T.llega - 0.45, T.cola - 0.2), cambio = T.arr + 0.50;
  const fc = f1 ? f1.campo : { arcos: 0, hilo: 1, chispas: 0, limaduras: 0, motas: 0.7, remolino: 0, w: wF1 };
  const motas = t < cambio ? lerp(ini.motas ?? 0.55, 0.35, sm(t, T.ent, T.ent + 1.0)) * (1 - sm(t, cambio - 0.30, cambio - 0.05))
    : lerp(0, fc.motas, sm(t, cambio + 0.10, T.cola - 0.3));
  e.campo = { t: t < cambio ? t : tc, arcos: fc.arcos * kc, hilo: fc.hilo, chispas: fc.chispas * kc, limaduras: fc.limaduras * kc, ejes: 0,
    remolino: (ini.remolino ?? 1.6) * (1 - sm(t, T.ent, T.ent + 0.8)) + (fc.remolino || 0) * kc, motas, w: Math.min(20, lerp(w(t), fc.w, fin0)) };

  // ---- el coche: líneas, cristal, discos de serie, ruedas, disolverse
  const disuelve = sm(t, T.suelta, T.suelta + 0.55);
  e.coche = {
    pos: W(carEsc), quat: qY.clone().multiply(Q_COCHE), t,
    lineas: t - T.ola, reposo: lerp(0.5, 0.32, sm(t, T.vid, T.vid + 0.8)),
    cristal: t > T.vid ? t - T.vid : -1, disuelve, ruedas: s / DC.rR,
    huecos: [0, 1, 2].map(i => pulso(T.sale(i) + 0.5, 1, 0.25)), visible: disuelve < 0.999,
    discos: [0, 1].map(i => {
      const ui = eio(cl((t - T.sale(i)) / 0.5)), h = DC.huecos[i], H = DC.heroe;
      return {
        visible: t > T.sale(i) + 0.012,
        pos: V(lerp(H.x, h.x, ui), lerp(H.y, h.y, ui) + 0.22 * Math.sin(Math.PI * ui), lerp(H.z, h.z, ui)),
        quat: Q_COCHE.clone().multiply(new THREE.Quaternion().slerp(Q_HUECO[i], ui)), escY: lerp(1, DC.escSerie, ui),
        ang: ang + 0.4 * (i + 1), base: pulso(T.sale(i) + 0.5, 0.7, 0.3) + 0.40 * sm(t, T.arr, T.arr + 0.6),
      };
    }),
  };

  // ---- cámara. A: junto al disco (relativa a él, la del tramo anterior: gira despacio y se aleja); B: atrás y arriba, el coche entero,
  // y baja delante para el arranque (escena); C: quieta, mira el coche que se le viene encima y le pasa al lado; D: se engancha al motor
  // de atrás; E: la de frase1 (mundo). La entrada empieza en la cámara del tramo anterior (o.cam0)
  const dA = (ini.camD ?? 1.10) + 0.10 * (t - T.ent), elA = ini.camEl ?? 21 * GR, phA = PHI_E + 9 * GR * (t - T.ent);
  const camA = { p: hEsc.clone().add(V(dA * Math.cos(elA) * Math.sin(phA), dA * Math.sin(elA), -dA * Math.cos(elA) * Math.cos(phA))),
    m: hEsc.clone(), fov: ini.camFov ?? 38 };
  const KB = [   // [t, px, py, pz, mx, my, mz, fov]  (escena: el coche en reposo en el origen, morro a −Z)
    [T.ola + 1.10, 1.30, 3.80, -8.30, 0, 0.42, -0.25, 36],
    [T.tres - 0.10, 1.00, 3.55, -8.00, 0, 0.42, -0.20, 36],
    [T.cont, 1.00, 2.65, -8.60, 0, 0.50, -0.05, 37],
    [T.arr, 2.05, 1.30, -9.00, 0, 0.60, 0.10, 40],
  ];
  const kb = claveEn(KB, Math.min(t, T.arr));
  const camB = { p: V(kb[0], kb[1], kb[2]), m: V(kb[3], kb[4], kb[5]), fov: kb[6] };
  let cam = mezclaCam(camA, camB, eio(sm(t, T.ola, T.ola + 1.10)));
  let ap = lerp(0.0011, 0.0032, sm(t, T.ola, T.ola + 1.0));
  if (t > T.arr) cam.m = V(0, lerp(0.60, 0.70, sm(t, T.arr, T.arr + 0.8)), carEsc.z + 0.10);         // C: sigue el coche con la mirada
  const KD = [   // D: detrás del motor de atrás (desplazamientos en ejes de la escena, detrás = +Z)
    [T.arr + 0.89, 1.99, 0.90, 0.00, 40],
    [T.arr + 1.03, 1.15, 0.95, 0.72, 39],
    [T.dentro, 0.66, 0.58, 0.90, 38],
    [T.dentro + 0.30, 0.50, 0.34, 0.72, 38],
    [T.dentro + 0.70, 0.46, 0.25, 0.62, 38],
  ];
  const bD = eio(sm(t, T.arr + 0.66, T.arr + 1.08));
  if (bD > 0) {
    const kd = claveEn(KD, t);
    cam.p.lerp(hEsc.clone().add(V(kd[0], kd[1], kd[2])), bD); cam.m.lerp(hEsc, bD); cam.fov = lerp(cam.fov, kd[3], bD);
    ap = lerp(ap, 0.0006, bD);
  }
  cam = { p: W(cam.p), m: W(cam.m), fov: cam.fov };
  if (o.cam0) {                                                                    // entrada: desde la cámara del tramo anterior
    const k0 = eio(sm(t, T.ent, T.ent + 0.6));
    if (k0 < 1) { const c0 = o.cam0(t); cam = mezclaCam({ p: c0.p.clone(), m: c0.m.clone(), fov: c0.fov }, cam, k0); }
  }
  const bE = eio(sm(t, T.dentro + 0.55, T.cola));                                // E: hacia la cámara de frase1 (mundo)
  if (bE > 0) { const f = f1.camara; cam = mezclaCam(cam, { p: f.p.clone(), m: f.m.clone(), fov: f.fov }, bE); }
  const dist = cam.p.distanceTo(cam.m);
  ap = lerp(ap, f1 ? f1.camara.ap ?? 0.00012 : 0.00012, bE);
  e.camara = { p: cam.p, m: cam.m, fov: cam.fov, ap, foco: dist * lerp(0.92, 1.0, bE) };
  if (t > T.ola + 0.6 && t < T.arr + 0.9 && bD < 0.5) e.camara.foco = cam.p.distanceTo(W(V(0, 0.55, carEsc.z - 0.3)));   // a foco, el coche

  // ---- estudio: el charco bajo el coche y luego bajo el disco; las tiras (giradas con el mundo) pasan de las del tramo anterior a las
  // del coche y al final a las de frase1
  const cE = W(V(0, 0, carEsc.z)).lerp(heroW, sm(t, T.arr + 0.5, T.dentro)), kE = sm(t, T.ent, T.ent + 0.8);
  const alt = lerp(lerp(iPos.y, 1.6, kE), 0.24, sm(t, T.arr + 0.6, T.llega));
  const gEsc = lerp((ini.giroLuz ?? -0.7) - th0, 0.35, eio(sm(t, T.ent, T.ola + 1.1)));
  const fe = f1 ? f1.estudio : { centro: MOTC, altura: 0.24, sombra: 0.3, charco: 2.2, giroLuz: 0.35 }, kF = sm(t, T.suelta, T.cola);
  e.estudio = {
    centro: V(cE.x, 0, cE.z).lerp(V(fe.centro.x, 0, fe.centro.z), fin0), altura: lerp(alt, fe.altura ?? 0.24, fin0),
    sombra: lerp(lerp(ini.sombra ?? 0.55, 0.0, kE), fe.sombra ?? 0.55, kF), charco: lerp(lerp(ini.charco ?? 0.8, 1.2, kE), fe.charco ?? 1, kF),
    giroLuz: lerp(gEsc, fe.giroLuz ?? 0, kF) + th, luz: lerp(1.0, fe.luz ?? 1.0, kF), reflejo: lerp(1.0, fe.reflejo ?? 1.0, kF),
  };
  e.coche.giroLuz = Math.atan2(cam.p.x - cam.m.x, cam.p.z - cam.m.z) + Math.PI * 0.85;

  // ---- render
  e.negro = 1;
  e.mb = t > T.dentro + 0.4 ? (f1 ? f1.r.mb || 16 : 16) : t > T.arr - 0.1 ? 14 : 10;
  e.dof = { ap: e.camara.ap, foco: e.camara.foco };
  const kI = sm(t, T.ent, T.ent + 0.8);
  e.umbral = lerp(lerp(ini.umbral ?? 1.0, 1.1, kI), f1 ? f1.r.umbral ?? 1 : 1, fin0);
  e.bloom = lerp(lerp(ini.bloom ?? 1.35, 1.25, kI), f1 ? f1.r.bloom ?? 1 : 1, fin0);

  // ---- rótulos: «HASTA 1.169 CV» (cuenta de 0 a 1.169)
  e.rotulos = [];
  const opC = sm(t, T.cont - 0.06, T.cont + 0.10) * (1 - sm(t, T.arr + 0.25, T.arr + 0.50));
  if (opC > 0.003) {
    const cv = 1169 * eio(sm(t, T.cont, T.cont + 0.45));
    e.rotulos.push({ txt: 'HASTA', pantalla: [0, 0.755], op: opC, fr: 0.26 });
    e.rotulos.push({ txt: fmt(cv) + ' CV', pantalla: [0, 0.62], op: opC, fr: 0.56, grande: true });
  }
  return e;
}

// ================================================================== PARA EL DIRECTOR (dir7.js y dir8.js, contrato de main.js)
// opciones(K, d6): las de estado() con lo del director (FIN, frase1) y el final del tramo anterior (dir6.js: su estado y su cámara en la
// entrada; θ0 para que la cámara siga girando hacia el mismo lado sin dar la vuelta). Las dos (dir7 y dir8) usan las mismas.
let OPC = null;
export function opciones(K, d6) {
  if (OPC) return OPC;
  const desde = (K.F && K.F[7] ? K.F[7][0] : MC.f7) - 0.1;
  const o = { fin: K.FIN, desde, cola: 1.0,
    F1cam: tc => { const c = K.F1.camara(tc); return { p: c.p, m: c.m, fov: c.fov }; },
    angF1: tc => (tc >= 0 ? K.integra(K.F1.w, 0, tc) : -K.integra(K.F1.w, tc, 0)), wF1: K.F1.w(-0.5),
    // lo que pone frase1(tc) (se graba llamándola con D.set, C.set y E.set cambiados por grabadoras: si main.js cambia el fotograma 0,
    // el final del coche llega igual a él)
    F1estado: tc => {
      const g = {}, sD = K.D.set, sC = K.C.set, sE = K.E.set, r = { rotulos: [] };
      K.D.set = x => { g.disco = { ...x }; }; K.C.set = x => { g.campo = { ...x }; }; K.E.set = x => { g.estudio = { ...x }; };
      try { K.frase1(tc, r); } finally { K.D.set = sD; K.C.set = sC; K.E.set = sE; }
      const c = K.F1.camara(tc);
      g.camara = { p: c.p, m: c.m, fov: c.fov, ap: c.ap }; g.r = r;
      return g;
    } };
  if (d6 && d6.estado && d6.camara) {
    const s6 = d6.estado(desde, K, false), c6 = d6.camara(desde, K);
    const v = c6.p.clone().sub(c6.m), dd = v.length();
    o.inicio = { pos: s6.pos.clone(), ang: s6.ang, w: s6.w, exp: s6.exp, base: s6.base, remolino: s6.remolino, motas: s6.motas,
      camD: dd, camEl: Math.asin(cl(v.y / dd, -1, 1)), camFov: c6.fov, giroLuz: PHI6_GIRO, sombra: 0.55, charco: 0.8, umbral: 1.0, bloom: 1.35 };
    o.giro0 = PHI_E - Math.atan2(v.x, -v.z);              // (en la escena la cámara entra con acimut PHI_E; en el mundo, la de dir6)
    o.cam0 = t => d6.camara(t, K);
  }
  return (OPC = o);
}
// aplica el estado en el fotograma del director: coche, disco (K.MOT, K.D, K.C), estudio, cámara, rótulos y ajustes
export function aplica(e, r, K, car) {
  car.set(e);
  const MOT = K.MOT;
  MOT.visible = true; MOT.position.copy(e.mot.pos); MOT.quaternion.copy(e.mot.quat); MOT.scale.copy(e.mot.escala); MOT.updateMatrixWorld(true);
  K.D.partes.estator.visible = true; K.D.partes.rotSup.visible = true;
  K.D.set(e.disco); K.C.set(e.campo); K.E.set(e.estudio);
  K.camara(e.camara.p, e.camara.m, e.camara.fov);
  r.mb = e.mb; r.negro = e.negro; r.dof = e.dof; r.umbral = e.umbral; r.bloom = e.bloom; r.exposicion = 1.0;
  for (const q of e.rotulos) K.cartel(r, { txt: q.txt, x: q.pantalla[0], y: q.pantalla[1], fr: q.fr, op: q.op, grande: q.grande });
}
