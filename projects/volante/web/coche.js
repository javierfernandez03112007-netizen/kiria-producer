// «El volante sin barra»: EL COCHE DE LUZ Y CRISTAL (frases 3, 7, 9 y 10), sin marca ni letras: la carrocería de «El motor de 13 kilos»
// (projects/motor_disco/web/coche.js: una berlina eléctrica grande de 5,24 × 1,96 × 1,39 m, batalla 3,04 m, como el EQS) sin sus motores.
// Se DIBUJA con líneas de luz en una ola que sale del volante y luego se llena de CRISTAL (rayos X: se ve todo lo de dentro).
// Las ruedas, el volante y la dirección son de piezas.js (cuelgan del mismo grupo: P.G).
//
//   const C = buildCoche(S, P.G)
//   C.set({ lineas (reloj de la ola: s desde que empieza; −1 = apagadas), reposo, cristal (s desde que empieza la ola del cristal; −1 = sin
//           cristal), apaga 0–1 (las dos cosas se apagan), giroLuz })
import * as THREE from 'three';
import * as U from './util.js';
import { lineasLuz, cristalMat, corteMat, corteUniformes, entornoProducto, conEntorno } from './rayosx.js';

const { cl, sm, lerp, eio } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ medidas (m, coordenadas del coche)
export const DC = {
  zN: 2.62, zT: -2.62,                     // punta del morro y de la cola
  zF: 1.50, zR: -1.54, rR: 0.370, rLl: 0.272, anchoR: 0.280, via: 0.842, rPaso: 0.415,
  heroe: V(0.37, 0.84, 0.30),              // de dónde sale la ola de las líneas: el volante
};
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

export function buildCoche(S, padre, o = {}) {
  const q = o.calidad ?? 1;
  const G = new THREE.Group(); G.name = 'carroceria'; padre.add(G);
  const UC = corteUniformes(); UC.uEsf.value = 1; UC.uBanda.value = 0.06; UC.uBrilloCol.value.setRGB(0.75, 0.88, 1.0);
  const geo = loft(zsCarroceria(Math.round(150 * q) + 40));
  const vidrio = cristalMat({ cara: 0.010, borde: 0.16, rim: 0.50, refl: 0.35, potRim: 3.0, lado: THREE.FrontSide, rimCol: [0.50, 0.80, 1.0] });
  const carroceria = new THREE.Mesh(geo, conPasos(corteMat(vidrio, UC, +1))); carroceria.renderOrder = 9; G.add(carroceria);
  const giraLuz = conEntorno(G, entornoProducto(S.renderer));

  // ---- LÍNEAS DE LUZ: ola desde el volante (reloj = s desde que empieza; velocidad VL)
  const VL = 3.2, H0 = DC.heroe;
  const lin = lineasLuz({ px: 1.05, profundidad: true, orden: 14, nombre: 'lineasCoche', anchoPunta: 0.07, decae: 0.30, col: [0.50, 0.82, 1.0] });   // (2b) líneas azul eléctrico
  const C1 = [0.80, 0.90, 1.0], C2 = [1.0, 0.24, 0.16];
  const ola = P => P.map(p => p.distanceTo(H0) / VL);
  const pon = (P, k = 1, ancho = 1, col = C1) => { if (P.length > 1) lin.trazo(P, { ts: ola(P), k, ancho, col }); };
  const zDe = (a, b, n) => { const r = []; for (let i = 0; i <= n; i++) r.push(lerp(a, b, i / n)); return r; };
  const lineaK = (k, z0, z1, n, lado) => zDe(z0, z1, n).map(z => { const [x, y] = seccion(z)[IDX[k]]; return V(lado * x * 1.003, y, z); });
  const cruce = (z, a, b, ambos = true) => {
    const h = seccion(z), P = []; for (let i = IDX[a]; i <= IDX[b]; i++) P.push(V(h[i][0] * 1.003, h[i][1], z));
    if (!ambos) return P;
    return [...P, ...P.slice(0, -1).reverse().map(p => V(-p.x, p.y, p.z))];
  };
  const enLado = (z, y, lado) => { const x = xLado(z, y); return x === null ? null : V(lado * (x + 0.004), y, z); };
  for (const lado of [1, -1]) {
    pon(lineaK(5, -2.50, 2.50, 90, lado), 1.0, 1.1);
    pon(lineaK(4, -2.52, 2.52, 90, lado), 0.75);
    pon(lineaK(3, DC.zR + 0.45, DC.zF - 0.45, 50, lado), 0.55);
    pon(lineaK(7, -1.95, 2.30, 80, lado), 1.0, 1.05);
    for (const z of [-0.12, -1.10]) pon(cruce(z, 5, 7, false).map(p => V(lado * p.x, p.y, p.z)), 0.7);
    for (const z of [0.98, -0.12, -1.10]) { const P = []; for (const y of zDe(0.33, 0.86, 10)) { const p = enLado(z, y, lado); if (p) P.push(p); } pon(P, 0.45); }
    for (const zc of [DC.zF, DC.zR]) {
      const P = []; for (const a of zDe(-0.22, Math.PI + 0.22, 36)) { const y = DC.rR + DC.rPaso * Math.sin(a), z = zc + DC.rPaso * Math.cos(a); const p = enLado(z, y, lado); if (p) P.push(p); }
      pon(P, 0.8);
    }
    { const P = []; for (const x of zDe(0.46, 0.83, 14)) { const y = 0.655 - 0.05 * ((x - 0.46) / 0.37) ** 2, z = zPunta(x, y, 1); if (z !== null) P.push(V(lado * x, y, z + 0.004)); } pon(P, 1.8, 1.3); }
  }
  { const P = []; for (const x of zDe(-0.86, 0.86, 40)) { const y = 0.905 - 0.02 * (x / 0.86) ** 2, z = zPunta(x, y, -1); if (z !== null) P.push(V(x, y, z - 0.004)); } pon(P, 1.6, 1.25, C2); }
  {
    const pts = U.contorno([[[-0.55, 0.24], [0.55, 0.24]], [[0.55, 0.24], [0.50, 0.42]], [[0.50, 0.42], [-0.50, 0.42]], [[-0.50, 0.42], [-0.55, 0.24]]], 0.05, 6);
    const P = []; for (const [x, y] of [...pts, pts[0]]) { const z = zPunta(x, y, 1); if (z !== null) P.push(V(x, y, z + 0.004)); }
    pon(P, 0.7);
  }
  pon(cruce(0.90, 6, 9), 0.9); pon(cruce(0.21, 7, 9), 0.9); pon(cruce(-0.52, 7, 9), 0.8); pon(cruce(-2.02, 6, 9), 0.8);
  for (const z of [-2.15, -1.35, -0.55, 0.55, 1.35, 2.05]) pon(cruce(z, 3, 9), 0.20, 0.9);
  lin.fin(); G.add(lin.m);

  const C = { G, DC, UC, VL, carroceria, lineas: lin.m, vidrio };
  C.set = (e = {}) => {
    const st = { lineas: -1, reposo: 0.45, cristal: -1, apaga: 1, giroLuz: 0, t: 0, ...e };
    const ap = st.apaga;
    G.visible = ap > 0.002 && (st.lineas > -0.5 || st.cristal > 0);
    if (!G.visible) return;
    padre.updateMatrixWorld(true);
    lin.set({ reloj: st.lineas, int: 2.0, punta: 6, reposo: st.reposo, apaga: ap * (st.lineas > -0.5 ? 1 : 0) });
    const cO = H0.clone().applyMatrix4(padre.matrixWorld);
    UC.uPlano.value.set(cO.x, cO.y, cO.z, st.cristal < 0 ? -1 : st.cristal * VL * 1.15);
    UC.uKeep.value = 1; UC.uSemilla.value = (st.t * 60) % 97;
    UC.uBrillo.value = st.cristal > 0 && st.cristal < 1.4 ? 1.0 * (1 - sm(st.cristal, 0.6, 1.3)) : 0;
    const kv = st.vidrio ?? 1;                       // el cristal se puede quitar (de cerca tapa las piezas): quedan las líneas
    vidrio.userData.u.op.value = ap * kv;
    carroceria.visible = st.cristal > 0 && kv > 0.002;
    giraLuz(st.giroLuz);
  };
  C.set({});
  return C;
}
