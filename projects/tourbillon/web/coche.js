// «El Bugatti Tourbillon por dentro»: EL COCHE (carrocería, ruedas y bajos), en coordenadas del coche (layout.js: +Z delante, +X izquierda,
// +Y arriba, origen en el suelo en el centro de la batalla).
//
// Javi (8-12) quiere «el Bugatti exacto al milímetro de detalle, que se diferencia en tonalidades grises». El coche exacto sale del modelo
// 3D del Tourbillon (assets/coche.glb, cuando llegue; ver cargarGLB): aquí se pasa a grises y se le quitan el escudo y las letras. Mientras
// no esté, se usa un COCHE PROVISIONAL con las medidas de Bugatti (largo 4,671, ancho 2,051, alto 1,189, batalla 2,740; neumáticos
// 285/35 R20 y 345/30 R21) y la forma del Tourbillon de la foto de cuatro vistas de Javi (9-12: «que el coche tenga la forma del bugatti, no
// un coche liso normal»), en grises y sin escudo, letras ni matrícula:
//  · la LÍNEA EN C: una cinta de metal pulido que sale de lo alto del parabrisas, va por el borde del techo, baja en una C grande detrás de
//    la puerta y vuelve por la talonera hasta el paso de la rueda de delante. Dentro de la C y todo el frente (capó, aletas de delante,
//    parachoques), gris claro; fuera (techo, aletas de atrás, tapa del motor, cola), grafito. El bitono se pinta en el shader con el mismo
//    dibujo que sigue la cinta, así el cambio de color queda justo debajo de ella;
//  · delante: morro largo, redondo en planta y de punta alta; aletas que asoman por encima del capó, y el capó algo hundido entre ellas y el
//    nervio del centro; herradura alta con marco pulido, malla y barra vertical (sin escudo), dos tomas grandes de malla con una lama pulida
//    encima, faros finos de cuatro tiras, labio de carbono;
//  · de lado: aletas de atrás muy anchas y musculosas, talonera de carbono, espejos ovalados con brazo fino, llantas pulidas de radios en Y;
//    detrás de la rueda de atrás el fondo sube (el difusor) y la cola queda ligera;
//  · arriba: el techo es una GOTA oscura que no acaba en la cabina: sigue por encima de la tapa del motor (con paneles de lamas a los lados)
//    hasta la cola, con una espina en el centro del parabrisas a la cola; entre la gota y cada aleta, un valle;
//  · detrás: las aletas siguen 15 cm detrás del panel de la cola y lo enmarcan (esquinas redondas); el panel, hundido, con una barra de luz
//    fina en arco por su borde de arriba (más alta en el centro, baja en las puntas), malla oscura con dos marcos de escape, y partido por la
//    aleta del centro (la espina que baja); debajo, el difusor en arco con sus aletas, que crecen hacia atrás sin colgar del coche;
//  · silueta muy baja, parabrisas muy tumbado, cabina en gota más estrecha que las aletas, cola alta y cortada.
// La cabina está ABIERTA por dentro (de 5,9 a 14 s la cámara va en el sitio del conductor): la carrocería tiene el hueco de la cabina, el
// techo y los montantes tienen cara interior oscura y la carrocería, una capa interior oscura (lo de dentro lo pone cuadro.js).
//
// build(S) → { G, anc, set }
// set(e): { thDel, thTras (giro de las ruedas, rad), fantasma (0–1: carrocería de cristal gris para ver lo de dentro),
//           interior (1 = la cámara va dentro: se esconde lo que solo sirve por fuera) }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LAYOUT as L } from './layout.js';
import { torno, ext, aShape, contorno, barrido, normalMap, ruido, texDe, cl, sm, lerp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ perfiles a lo largo del coche (z), suaves (Catmull-Rom por los puntos)
function perfil(P) {   // P = [[z, v], …] con z creciente
  return z => {
    if (z <= P[0][0]) return P[0][1];
    if (z >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0; while (z > P[i + 1][0]) i++;
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const u = (z - p1[0]) / (p2[0] - p1[0]);
    // tangentes de Catmull-Rom (por unidad de z) con límite para que no haga barrigas
    const m1 = (p2[1] - p0[1]) / ((p2[0] - p0[0]) || 1), m2 = (p3[1] - p1[1]) / ((p3[0] - p1[0]) || 1), d = p2[0] - p1[0];
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    return h00 * p1[1] + h10 * d * m1 + h01 * p2[1] + h11 * d * m2;
  };
}
const ZR = L.cola, ZF = L.morro;
// la carrocería va del panel de la cola (ZB) a la cara del morro (ZFb); por detrás, las puntas de las aletas siguen 15 cm más, hasta ZR,
// y enmarcan el panel (hundido entre ellas); por delante, la herradura y el labio salen hasta ≈ ZF. XI = medio ancho del panel de la cola
const ZB = ZR + 0.15, ZFb = ZF - 0.045, XI = 0.72;
// el hueco de la cabina va de detrás de los asientos (ZC0) a la base del parabrisas (ZC1); ZH = arriba del parabrisas. La gota del techo
// (oscura) no acaba en ZC0: sigue por encima de la tapa del motor y baja hasta la cola (ZB)
const ZC0 = -0.86, ZC1 = 0.98, ZH = 0.24;
// altura de la carrocería en el eje: cubierta de atrás (el fondo de los valles entre la gota del techo y las aletas), base de la cabina
// (línea de cintura), capó (bajo, entre las aletas)
const yT = perfil([[ZR, 0.93], [ZB, 0.922], [-1.95, 0.899], [-1.75, 0.882], [-1.45, 0.876], [-1.15, 0.888], [ZC0, 0.900], [-0.60, 0.888], [-0.20, 0.862], [0.30, 0.838], [0.70, 0.818], [ZC1, 0.797], [1.30, 0.765], [1.70, 0.728], [2.05, 0.683], [2.25, 0.637], [ZFb, 0.598]]);
// hombro (cresta de las aletas): la de atrás, alta y ancha (más alta que la cubierta); la de delante, bien por encima del capó
const yS = perfil([[ZR, 0.955], [-2.18, 0.97], [-1.95, 0.983], [-1.60, 0.988], [-1.37, 0.982], [-1.05, 0.952], [-0.85, 0.915], [-0.50, 0.845], [-0.10, 0.80], [0.40, 0.785], [0.95, 0.812], [1.37, 0.866], [1.75, 0.848], [2.05, 0.789], [2.25, 0.706], [ZFb, 0.618]]);
// ancho: por delante el morro es redondo en planta (esquinas de radio grande); por detrás, las aletas se cierran hacia las puntas
const wS = perfil([[ZR, 0.935], [-2.17, 0.962], [ZB, 0.97], [-1.90, 0.998], [-1.75, 1.015], [-1.37, 1.0255], [-1.05, 1.005], [-0.80, 0.965], [-0.40, 0.935], [0.30, 0.925], [0.80, 0.95], [1.37, 1.012], [1.75, 0.996], [2.00, 0.968], [2.15, 0.93], [2.25, 0.875], [2.31, 0.80], [ZFb, 0.66]]);
// lado bajo (talonera) y fondo: plano hasta delante del eje de atrás; ahí empieza el DIFUSOR, que sube hasta media cola. yB es la altura del
// borde de fuera (lo que se ve de lado); aD, cuánto más sube el centro (el difusor es un arco: las aletas van dentro y de lado no se ven)
const wB = perfil([[ZR, 0.905], [-2.17, 0.935], [ZB, 0.945], [-1.90, 0.972], [-1.75, 0.988], [-1.37, 1.0], [-1.05, 0.975], [-0.80, 0.94], [-0.40, 0.905], [0.30, 0.895], [0.80, 0.925], [1.37, 0.99], [1.75, 0.985], [2.00, 0.958], [2.15, 0.922], [2.25, 0.868], [2.31, 0.795], [ZFb, 0.65]]);
const yB = perfil([[ZR, 0.45], [ZB, 0.42], [-1.90, 0.372], [-1.70, 0.305], [-1.50, 0.228], [-1.30, 0.152], [-1.12, 0.106], [-1.0, 0.10], [1.90, 0.10], [2.15, 0.112], [ZFb, 0.16]]);
const aD0 = perfil([[ZR, 0.13], [ZB, 0.15], [-1.90, 0.13], [-1.70, 0.10], [-1.45, 0.055], [-1.25, 0.02], [-1.12, 0.0], [-1.0, 0.0]]), aD = z => Math.max(0, aD0(z));
// la gota del techo: alto en el centro, ancho abajo y ancho del techo. Del parabrisas a la cola, sin escalón: sobre la cabina es el techo; detrás,
// la tapa del motor (con las rejillas y la espina). wRb sigue por delante: es donde el capó (plano) se junta con la subida a las aletas
const yR = perfil([[ZB, 0.935], [-1.85, 0.950], [-1.55, 0.966], [-1.25, 0.985], [-1.00, 1.008], [-0.78, 1.042], [-0.50, 1.09], [-0.25, 1.16], [0.0, 1.189], [0.22, 1.178], [0.42, 1.12], [0.62, 1.035], [0.80, 0.93], [ZC1, 0.797]]);
const wRb = perfil([[ZR, 0.24], [ZB, 0.24], [-1.85, 0.27], [-1.55, 0.325], [-1.25, 0.385], [-1.00, 0.43], [ZC0, 0.465], [-0.60, 0.64], [-0.25, 0.74], [0.30, 0.76], [0.70, 0.74], [ZC1, 0.70], [1.30, 0.62], [1.80, 0.52], [ZFb, 0.40]]);
const wRt = perfil([[ZB, 0.12], [-1.85, 0.15], [-1.55, 0.195], [-1.25, 0.245], [-1.00, 0.29], [ZC0, 0.325], [-0.60, 0.50], [-0.20, 0.575], [0.30, 0.585], [0.70, 0.56], [ZC1, 0.52]]);
// el capó se hunde un poco entre el nervio del centro y las aletas
const hundeCapo = z => 0.026 * sm(z, ZC1, ZC1 + 0.3) * (1 - sm(z, 2.10, ZFb));

// Catmull-Rom centrípeto en el tramo p1→p2 (u de 0 a 1): no hace lazos aunque los puntos estén muy desiguales
function crc(p0, p1, p2, p3, u) {
  const d = (a, b) => Math.max(1e-5, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), t = lerp(t1, t2, u);
  const Lp = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
  const A1 = Lp(p0, p1, t0, t1), A2 = Lp(p1, p2, t1, t2), A3 = Lp(p2, p3, t2, t3);
  return Lp(Lp(A1, A2, t0, t2), Lp(A2, A3, t1, t3), t1, t2);
}
// puntos por una polilínea C con un número FIJO de puntos en cada tramo (cuentas[i]): así cada punto cae siempre en el mismo sitio de la
// sección de un anillo al siguiente y los brillos salen lisos (repartir por longitud los hacía bailar y arrugaba los reflejos)
function muestrea(C, cuentas) {
  const n = C.length, ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]], P = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = i > 0 ? C[i - 1] : ext(C[0], C[1]), p3 = i + 2 < n ? C[i + 2] : ext(C[n - 1], C[n - 2]);
    for (let k = 0; k < cuentas[i]; k++) P.push(crc(p0, C[i], C[i + 1], p3, k / cuentas[i]));
  }
  P.push([...C[n - 1]]);
  return P;
}
// sección de la carrocería en z: media sección (x ≥ 0) del fondo al eje de arriba, con NS puntos; el punto KC es el borde de la cabina
const CUENTAS = [3, 2, 2, 2, 4, 5, 3, 6, 3, 3];
const KC = CUENTAS.slice(0, 8).reduce((a, b) => a + b, 0), NS = 1 + CUENTAS.reduce((a, b) => a + b, 0);
function seccion(z) {
  const yb = yB(z), yt = yT(z), ys = Math.max(yS(z), yb + 0.2), ws = wS(z), wb = wB(z), wc = wRb(z), ad = aD(z);
  const yMid = lerp(yb, ys, 0.45);
  const C = [[0, yb + ad], [wb * 0.55, yb + 0.62 * ad], [wb - 0.05, yb + 0.006], [wb - 0.008, yb + 0.05], [wb, yb + 0.12], [lerp(wb, ws, 0.5) + 0.012, yMid],
    [ws, ys - 0.035], [ws - 0.03, ys + 0.005], [wc, yt], [wc * 0.5, yt + 0.001 - hundeCapo(z)], [0, yt]];
  const P = muestrea(C, CUENTAS);
  for (const p of P) p[0] = Math.max(0, p[0]);
  P[0][0] = 0; P[NS - 1][0] = 0;
  return P;
}
const indiceHombro = h => { let k = 0; for (let i = 1; i <= KC; i++) if (h[i][0] > h[k][0]) k = i; return k; };
// x del lado de la carrocería a la altura y (del alto de la talonera al hombro)
function xLado(h, y) {
  const iS = indiceHombro(h);
  for (let i = 3; i < iS; i++) { const a = h[i], b = h[i + 1]; if ((a[1] - y) * (b[1] - y) <= 0) { const u = (y - a[1]) / ((b[1] - a[1]) || 1e-9); return lerp(a[0], b[0], cl(u)); } }
  return h[iS][0];
}
// superficie por secciones (anillo completo: media sección y su espejo); zs = lista de z; secF(z) → media sección; hueco(i, k) → sin cara
function loft(zs, secF, n, hueco) {
  const P = [], UV = [], I = [], m = 2 * n - 2;   // puntos por anillo (sin repetir los del eje)
  for (const z of zs) {
    const h = secF(z), ring = [...h.map(([x, y]) => [x, y]), ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    for (const [x, y] of ring) { P.push(x, y, z); UV.push(x, z); }
  }
  for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < m; k++) {
    if (hueco && hueco(i, k)) continue;
    const a = i * m + k, b = i * m + (k + 1) % m, c = (i + 1) * m + k, d = (i + 1) * m + (k + 1) % m; I.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
// superficie abierta: la media sección (de la base de fuera al centro de arriba) y su espejo, sin cerrar por abajo. aSec = 0 en la base, 1 arriba
function loftAbierto(zs, secF) {
  const P = [], UV = [], Sc = [], I = []; let m = 0;
  for (const z of zs) {
    const h = secF(z), n = h.length;
    const ring = [...h.map(([x, y], j) => [x, y, j / (n - 1)]), ...h.slice(0, -1).reverse().map(([x, y], j) => [-x, y, (n - 2 - j) / (n - 1)])];
    m = ring.length;
    for (const [x, y, s] of ring) { P.push(x, y, z); UV.push(s, z); Sc.push(s); }
  }
  for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + 1, c = (i + 1) * m + k, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aSec', new THREE.Float32BufferAttribute(Sc, 1)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// tapas de los extremos (abanico desde el centro de la sección), con uv = (x, y) en metros (para la malla)
function tapa(z, h, mirando) {
  const ring = [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])], cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const P = [0, cy, z], UV = [0, cy], I = [];
  for (const [x, y] of ring) { P.push(x, y, z); UV.push(x, y); }
  for (let k = 0; k < ring.length; k++) { const a = 1 + k, b = 1 + (k + 1) % ring.length; if (mirando > 0) I.push(0, a, b); else I.push(0, b, a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// reparto de z más denso en los extremos; con un anillo justo en cada borde del hueco de la cabina
function zsCarroceria() {
  const z = []; const N = 150;
  for (let i = 0; i <= N; i++) { const u = i / N, w = 0.5 - 0.5 * Math.cos(u * Math.PI); z.push(lerp(ZB, ZFb, lerp(u, w, 0.45))); }
  for (const c of [ZC0, ZC1]) { let k = 0; z.forEach((v, i) => { if (Math.abs(v - c) < Math.abs(z[k] - c)) k = i; }); z[k] = c; }
  return z;
}
// la cabina: media sección de la base (sobre la cintura, un poco por debajo para no dejar rendija) al centro del techo.
// NCB puntos de la base al borde del techo (el último es el borde) y NCT más hasta el centro
const NCB = 7, NCT = 5, SE = (NCB - 1) / (NCB + NCT - 1);
function secCab(z) {
  const yb = yT(z) - 0.012, yr = Math.max(yR(z), yb + 0.012), wb = wRb(z) + 0.002, wt = Math.min(wRt(z), wb), h = yr - yb, ye = yr - Math.min(0.045, 0.3 * h);
  const C = [[wb, yb], [lerp(wb, wt, 0.42) + 0.012, lerp(yb, ye, 0.5)], [wt, ye], [wt * 0.6, yr - Math.min(0.007, 0.05 * h)], [0, yr]];
  return muestrea(C, [3, 3, 3, 2]);   // (3 + 3 = NCB − 1: el borde del techo; 3 + 2 = NCT)
}
function xCab(z, y) {
  const h = secCab(z);
  if (y >= h[NCB - 1][1]) return h[NCB - 1][0];
  for (let i = 0; i < NCB - 1; i++) { const a = h[i], b = h[i + 1]; if ((a[1] - y) * (b[1] - y) <= 0) return lerp(a[0], b[0], cl((y - a[1]) / ((b[1] - a[1]) || 1e-9))); }
  return h[0][0];
}
// y de la gota del techo en (x, z) (la x va de la base al centro, siempre bajando) y su normal
function yCab(x, z) {
  const h = secCab(z); x = Math.abs(x);
  if (x >= h[0][0]) return h[0][1];
  for (let i = 0; i < h.length - 1; i++) { const a = h[i], b = h[i + 1]; if ((a[0] - x) * (b[0] - x) <= 0) return lerp(a[1], b[1], cl((x - a[0]) / ((b[0] - a[0]) || 1e-9))); }
  return h[h.length - 1][1];
}
function nCab(x, z) { const e = 0.006; return V(-(yCab(x + e, z) - yCab(x - e, z)) / (2 * e), 1, -(yCab(x, z + e) - yCab(x, z - e)) / (2 * e)).normalize(); }
// las PUNTAS de las aletas de atrás (de ZB a ZR, solo |x| ≥ XI): la parte de la sección de fuera de x = XI, de abajo a arriba por fuera,
// con n puntos; hacia la punta se redondean (en planta, con radio grande, y algo también de alto): x → XI + (x − XI)·f, y → yc + (y − yc)·g
const fPunta = z => { const u = cl((ZB - z) / (ZB - ZR)); return Math.sqrt(1 - (0.94 * u) ** 2); };
function contornoPunta(z, n) {
  const h = seccion(z), corte = (a, b) => [XI, lerp(a[1], b[1], (XI - a[0]) / ((b[0] - a[0]) || 1e-9))];
  let k0 = 1; while (h[k0][0] < XI) k0++;
  let k1 = NS - 2; while (h[k1][0] < XI) k1--;
  const C = [corte(h[k0 - 1], h[k0]), ...h.slice(k0, k1 + 1).map(p => [...p]), corte(h[k1 + 1], h[k1])], f = fPunta(z), g = lerp(1, f, 0.45);
  const ys = C.map(p => p[1]), yc = (Math.min(...ys) + Math.max(...ys)) / 2;
  return reparte(C, n).map(([x, y]) => [XI + (x - XI) * f, yc + (y - yc) * g]);
}

// ------------------------------------------------------------------ la LÍNEA EN C (vista de lado): media elipse de centro (z, y), semieje
// rz hacia atrás, ra hacia arriba (hasta el borde del techo) y rb hacia abajo (hasta la talonera); por delante, la talonera hasta zSill
const C_ = { z: -0.30, y: 0.66, rz: 0.65, ra: 0.45, rb: 0.40, sill: 0.262, zSill: 0.93 };
C_.ra = secCab(C_.z)[NCB - 1][1] - C_.y; C_.rb = C_.y - C_.sill;
const zC = y => { const q = cl((y - C_.y) / (y > C_.y ? C_.ra : C_.rb), -1, 1); return C_.z - C_.rz * Math.sqrt(Math.max(0, 1 - q * q)); };
const f4 = v => v.toFixed(4);
// en GLSL: ¿es claro el punto p (coordenadas del coche)? delante de la C, por encima de la talonera (o en el morro) y no en el techo
const GLSL_C = `
  float zCe(float y) { float q = clamp((y - ${f4(C_.y)}) / (y > ${f4(C_.y)} ? ${f4(C_.ra)} : ${f4(C_.rb)}), -1.0, 1.0); return ${f4(C_.z)} - ${f4(C_.rz)} * sqrt(max(0.0, 1.0 - q * q)); }
  float claroC(vec3 p) {
    float w = 0.0035, zc = zCe(p.y);
    float k = smoothstep(zc - w, zc + w, p.z);
    k *= max(smoothstep(${f4(C_.sill)} - w, ${f4(C_.sill)} + w, p.y), smoothstep(${f4(C_.zSill)} - w, ${f4(C_.zSill)} + w, p.z));
    k *= max(1.0 - smoothstep(0.985, 0.995, p.y), smoothstep(${f4(ZC1)} - w, ${f4(ZC1)} + w, p.z));
    return k;
  }`;

// ------------------------------------------------------------------ superficies de delante y de detrás: z de la carrocería en (x, y)
// (secciones muy juntas; la del extremo es la tapa) y su normal, para pegar a la chapa tomas, faros, lamas, la barra de luz…
function dentroSec(h, x, y) {   // ¿(|x|, y) dentro de la media sección h (cerrada por el eje)?
  x = Math.abs(x); let c = false;
  for (let i = 0, j = h.length - 1; i < h.length; j = i++) {
    const xi = h[i][0], yi = h[i][1], xj = h[j][0], yj = h[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
  }
  return c;
}
const SUP = {};
function sup(lado) {   // lado 1: el morro (se mira desde delante); −1: la cola
  if (SUP[lado]) return SUP[lado];
  const N = 480, zA = lado > 0 ? 1.45 : -1.50, zE = lado > 0 ? ZFb : ZB, H = [], Z = [];
  for (let i = 0; i <= N; i++) { const z = lerp(zA, zE, i / N); Z.push(z); H.push(seccion(z)); }
  const zEn = (x, y) => {
    if (dentroSec(H[N], x, y)) return zE;
    if (!dentroSec(H[0], x, y)) return null;
    let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (dentroSec(H[m], x, y)) a = m; else b = m; }
    return (Z[a] + Z[b]) / 2;
  };
  SUP[lado] = (x, y, off = 0) => {
    const z = zEn(x, y) ?? zE, e = 0.008, dx = e * (x < 0 ? -1 : 1);
    const zx = zEn(x + dx, y), zy = zEn(x, y + e);
    const fx = zx == null ? 0 : (zx - z) / dx, fy = zy == null ? 0 : (zy - z) / e;
    const n = V(-lado * fx, -lado * fy, lado).normalize();
    return { p: V(x, y, z).addScaledVector(n, off), n };
  };
  return SUP[lado];
}
// y del fondo en (x, z), del centro a la talonera (en el difusor, un arco más alto en el centro)
function yAbajo(x, z) {
  const h = seccion(z); x = Math.abs(x);
  for (let i = 0; i < 6; i++) { const a = h[i], b = h[i + 1]; if (x <= b[0]) return lerp(a[1], b[1], cl((x - a[0]) / ((b[0] - a[0]) || 1e-9))); }
  return h[6][1];
}
// y de la parte de arriba de la carrocería en (x, z) (capó, cubierta, tapa del motor)
function yArriba(x, z) {
  const h = seccion(z), iS = indiceHombro(h); x = Math.abs(x);
  for (let i = iS; i < NS - 1; i++) { const a = h[i], b = h[i + 1]; if ((a[0] - x) * (b[0] - x) <= 0) return lerp(a[1], b[1], cl((x - a[0]) / ((b[0] - a[0]) || 1e-9))); }
  return yT(z);
}

// ------------------------------------------------------------------ geometrías de ayuda
// rejilla de nu × nv celdas: fn(u, v) → { p, uv }
function banda(nu, nv, fn) {
  const P = [], UV = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = fn(i / nu, j / nv); P.push(r.p.x, r.p.y, r.p.z); UV.push(r.uv[0], r.uv[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
// da la vuelta a las caras si la normal media no mira hacia «hacia» (V o función del punto)
function orienta(g, hacia) {
  const p = g.attributes.position, n = g.attributes.normal; let s = 0;
  for (let i = 0; i < p.count; i++) { const h = typeof hacia === 'function' ? hacia(V(p.getX(i), p.getY(i), p.getZ(i))) : hacia; s += n.getX(i) * h.x + n.getY(i) * h.y + n.getZ(i) * h.z; }
  if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.index.needsUpdate = true; g.computeVertexNormals(); }
  return g;
}
// copia en espejo (x → −x) con las caras bien orientadas
function espejo(g) {
  const e = g.clone(); e.scale(-1, 1, 1);
  const I = e.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  e.index.needsUpdate = true; e.computeVertexNormals(); return e;
}
const conEspejo = g => mergeGeometries([g, espejo(g)]);
// cinta abombada (como un junquillo) a lo largo de unos puntos de una superficie con sus normales: ancho × alto, puntas más finas
function cinta(P, N, ancho, alto, desp = 0.0015) {
  const n = P.length, NP = 9, prof = [];
  for (let j = 0; j < NP; j++) { const a = Math.PI * j / (NP - 1); prof.push([-0.5 * Math.cos(a), Math.sin(a)]); }
  prof.push([0.5, -0.7], [-0.5, -0.7]);
  const m = prof.length, pos = [], idx = [], arr = [];
  for (let i = 0; i < n; i++) {
    const T = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
    const B = new THREE.Vector3().crossVectors(T, N[i]).normalize(), Nn = new THREE.Vector3().crossVectors(B, T).normalize();
    const f = 0.25 + 0.75 * Math.min(1, i / 4, (n - 1 - i) / 4) ** 0.5;
    arr.push(Nn);
    for (const [u, v] of prof) { const q = P[i].clone().addScaledVector(Nn, desp + v * alto * f).addScaledVector(B, u * ancho * f); pos.push(q.x, q.y, q.z); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // la cara de arriba del junquillo tiene que mirar hacia fuera de la chapa
  const i0 = Math.floor(n / 2), k = i0 * m + (NP - 1) / 2, nn = g.attributes.normal;
  if (nn.getX(k) * arr[i0].x + nn.getY(k) * arr[i0].y + nn.getZ(k) * arr[i0].z < 0) volver(g);
  return g;
}
function volver(g) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.index.needsUpdate = true; g.computeVertexNormals(); return g; }
// la normal de la chapa más cercana a un punto (de los vértices de unas geometrías)
function cercano(geos) {
  const P = [], N = [];
  for (const g of geos) {
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { if (n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2] < 0.5) continue; P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); }
  }
  return q => { let b = 0, d = 1e9; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - q.x, dy = P[i + 1] - q.y, dz = P[i + 2] - q.z, e = dx * dx + dy * dy + dz * dz; if (e < d) { d = e; b = i; } } return V(N[b], N[b + 1], N[b + 2]); };
}
// quita puntos casi repetidos
const limpia = P => P.filter((p, i) => i === 0 || p.distanceTo(P[i - 1]) > 0.003);
// reparte n puntos por longitud en una polilínea 2D
function reparte(C, n) {
  const seg = []; let tot = 0; for (let i = 0; i < C.length - 1; i++) { const l = Math.hypot(C[i + 1][0] - C[i][0], C[i + 1][1] - C[i][1]); seg.push(l); tot += l; }
  const P = []; for (let k = 0; k < n; k++) { let s = tot * k / (n - 1), i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; } const u = cl(s / (seg[i] || 1)); P.push([lerp(C[i][0], C[i + 1][0], u), lerp(C[i][1], C[i + 1][1], u)]); }
  return P;
}

// ------------------------------------------------------------------ materiales (todo en grises)
const CLARO = 0xb9bcc0, OSCURO = 0x34373c, INTERIOR = 0x1c1d20;
let MAT = null;
function materiales() {
  if (MAT) return MAT;
  const grano = normalMap(ruido(256, 256, 3, 4, 7), 256, 256, 1.2);
  const fibra = (() => {   // trama de fibra de carbono (2×2 sarga) como mapa de normales y de color
    const w = 128, h = new Float32Array(w * w), c = new Float32Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = Math.floor(x / 16), b = Math.floor(y / 16), dia = (a + b) % 4 < 2; const u = (x % 16) / 16, v = (y % 16) / 16;
      h[y * w + x] = dia ? Math.sin(u * Math.PI) : Math.sin(v * Math.PI); c[y * w + x] = dia ? 0.55 + 0.45 * Math.sin(u * Math.PI) : 0.35 + 0.4 * Math.sin(v * Math.PI); }
    const n = normalMap(h, w, w, 1.6), col = texDe(c, w, w, v => 0.05 + 0.10 * v, true); n.repeat.set(60, 60); col.repeat.set(60, 60); return { n, col };
  })();
  const malla = (() => {   // malla de rombos (parrilla, tomas, rejillas): unas 36 celdas por metro (las uv van en metros)
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#55585d'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.closePath(); g.stroke();
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 36); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const pin = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.4, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: grano, normalScale: new THREE.Vector2(0.02, 0.02), ...o });
  MAT = {
    pintura: pin(CLARO), claro: pin(CLARO), grafito: pin(OSCURO),
    oscura: new THREE.MeshPhysicalMaterial({ color: 0x3a3c40, metalness: 0.5, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05 }),
    carbono: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: fibra.col, normalMap: fibra.n, normalScale: new THREE.Vector2(0.25, 0.25), metalness: 0.1, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06 }),
    cristal: new THREE.MeshPhysicalMaterial({ color: 0x1c1e21, metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: true }),
    goma: new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.88, metalness: 0 }),
    flanco: new THREE.MeshStandardMaterial({ color: 0x202022, roughness: 0.8, metalness: 0, normalMap: grano, normalScale: new THREE.Vector2(0.3, 0.3) }),
    llanta: new THREE.MeshPhysicalMaterial({ color: 0xd0d3d7, metalness: 1, roughness: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.08 }),
    llantaOsc: new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.7, roughness: 0.45 }),
    disco: new THREE.MeshStandardMaterial({ color: 0x55575b, metalness: 0.3, roughness: 0.55 }),
    pinza: new THREE.MeshPhysicalMaterial({ color: 0xb4b7bb, metalness: 0.6, roughness: 0.35, clearcoat: 0.6 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    rejilla: new THREE.MeshStandardMaterial({ color: 0xffffff, map: malla, roughness: 0.5, metalness: 0.55, side: THREE.DoubleSide }),
    cromo: new THREE.MeshStandardMaterial({ color: 0xdfe1e4, metalness: 1, roughness: 0.07 }),
    faro: new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, metalness: 0.3, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }),
    luz: new THREE.MeshPhysicalMaterial({ color: 0xe9ecef, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0 }),
    luzBlanca: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.35, roughness: 0.3, metalness: 0 }),
    luzRoja: new THREE.MeshPhysicalMaterial({ color: 0x5a5c60, emissive: 0x9a9da2, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0 }),
    // la cara de dentro de la carrocería (se ve desde la cabina y por las ventanillas)
    interior: new THREE.MeshStandardMaterial({ color: INTERIOR, roughness: 0.85, metalness: 0, side: THREE.BackSide }),
    difusor: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide }),
  };
  MAT.bitono = bitonoMat(grano);
  MAT.cabina = cabinaMat(grano);
  // la carrocería «fantasma»: cristal gris claro con el borde más visible (Fresnel); deja ver el motor y los eléctricos de dentro
  MAT.fantasma = fantasmaMat(0xa7aaaf);
  MAT.fantasmaOsc = fantasmaMat(0x6f7277);
  return MAT;
}
export function fantasmaMat(color) {
  // uOp: opacidad del borde (1 = macizo); uCara: cuánto se ve la cara de frente respecto al borde (1 = igual; 0,1 = casi transparente).
  // Sobre el estudio blanco el cristal se lee por el BORDE OSCURO (como un dibujo técnico), no por el brillo.
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0.1, roughness: 0.2, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.userData.op = { value: 0.5 }; m.userData.cara = { value: 0.22 };
  m.onBeforeCompile = s => {
    s.uniforms.uOp = m.userData.op; s.uniforms.uCara = m.userData.cara;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOp; uniform float uCara;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.8);
          float trans = 1.0 - uCara;
          gl_FragColor.a = uOp * mix(uCara, 1.0, fr);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.13, 0.135, 0.145), 0.55 * fr * trans); }`);
  };
  m.customProgramCacheKey = () => 'fantasmaCoche2';
  return m;
}
const v3 = c => `${f4(c.r)}, ${f4(c.g)}, ${f4(c.b)}`;
// la posición en coordenadas del coche (vCoche) y la normal hacia arriba (vNy), para los shaders de la carrocería (una sola vez)
function conCoche(s) {
  if (s.vertexShader.includes('vCoche')) return;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoche; varying float vNy;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoche = position; vNy = normal.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoche; varying float vNy;');
}
const propio = (m, k) => Object.prototype.hasOwnProperty.call(m, k);
// la pintura en dos tonos: claro delante de la C (y todo el frente), grafito fuera
function bitonoMat(grano) {
  const m = new THREE.MeshPhysicalMaterial({ color: CLARO, metalness: 0.4, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: grano, normalScale: new THREE.Vector2(0.02, 0.02) });
  const c1 = new THREE.Color(CLARO), c0 = new THREE.Color(OSCURO);
  m.onBeforeCompile = s => {
    conCoche(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_C)
      .replace('#include <color_fragment>', `#include <color_fragment>\n  diffuseColor.rgb = mix(vec3(${v3(c0)}), vec3(${v3(c1)}), claroC(vCoche));`);
  };
  m.customProgramCacheKey = () => 'bitono1';
  return m;
}
// el techo, los montantes y la parte de detrás de la cabina (grafito), con huecos donde van el parabrisas y las ventanillas (dentro de la C);
// por dentro (cara de atrás), oscuro y mate
function cabinaMat(grano) {
  const m = new THREE.MeshPhysicalMaterial({ color: CLARO, metalness: 0.4, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: grano, normalScale: new THREE.Vector2(0.02, 0.02), side: THREE.DoubleSide });
  const c0 = new THREE.Color(OSCURO), ci = new THREE.Color(INTERIOR);
  m.onBeforeCompile = s => {
    conCoche(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSec; varying float vSec;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSec = aSec;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSec;\n' + GLSL_C)
      .replace('void main() {', `bool vidrio() {
          float z = vCoche.z, s = vSec, sA = ${f4(SE)} * clamp((${f4(ZC1)} - z) / ${f4(ZC1 - ZH)}, 0.0, 1.0);
          if (z > ${f4(ZH)} && s > sA + 0.045) return true;                                               // parabrisas
          return s > 0.03 && s < min(${f4(SE - 0.03)}, sA - 0.045) && z > zCe(vCoche.y) + 0.008;          // ventanilla (dentro de la C)
        }
        void main() {
          if (vidrio()) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n  diffuseColor.rgb = vec3(${v3(c0)});`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n  if (!gl_FrontFacing) { diffuseColor.rgb = vec3(${v3(ci)}); roughnessFactor = 0.85; metalnessFactor = 0.0; }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  if (!gl_FrontFacing) material.clearcoat = 0.0;\n#endif');
  };
  m.customProgramCacheKey = () => 'cabinaTecho1';
  return m;
}

// recorta los pasos de rueda en la carrocería (descarta los fragmentos dentro del círculo del paso, por fuera de los bajos); encadena el shader
// propio del material (bitono, fantasma…)
function conPasos(mat) {
  const m = mat.clone(), prev = propio(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null, k0 = propio(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey() : '';
  m.userData = mat.userData;   // (los uniformes del fantasma se comparten)
  m.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    conCoche(s);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `bool enPaso(vec3 p, float zc, float yc, float r) { return abs(p.x) > 0.56 && vNy < 0.5 && length(p.yz - vec2(yc, zc)) < r; }
      void main() {
        if (enPaso(vCoche, ${L.ruedas.del.z.toFixed(3)}, ${L.ruedas.del.r.toFixed(3)}, ${(L.ruedas.del.r + 0.04).toFixed(3)}) ||
            enPaso(vCoche, ${L.ruedas.tras.z.toFixed(3)}, ${L.ruedas.tras.r.toFixed(3)}, ${(L.ruedas.tras.r + 0.04).toFixed(3)})) discard;`);
  };
  m.customProgramCacheKey = () => 'pasos|' + mat.type + '|' + k0;
  return m;
}

// ------------------------------------------------------------------ ruedas (eje local = x; la cara de fuera mira a +x local)
function rueda(M, o) {
  const { r, ancho, rLl } = o, G = new THREE.Group(), gira = new THREE.Group(); G.add(gira);
  const a = ancho / 2;
  // neumático: banda con hombros redondeados y flancos abombados (revolución alrededor de z local, luego se gira a x)
  const banda = [], fl = [];
  for (let i = 0; i <= 16; i++) { const z = lerp(-a + 0.03, a - 0.03, i / 16); banda.push([r - 0.002 * (2 * z / ancho) ** 2, z]); }
  const hom = []; for (let i = 0; i <= 8; i++) { const f = i / 8 * Math.PI / 2; hom.push([r - 0.03 + 0.03 * Math.cos(f), a - 0.03 + 0.03 * Math.sin(f)]); }
  for (let i = 0; i <= 10; i++) { const u = i / 10; fl.push([lerp(r - 0.03, rLl + 0.012, u), a + 0.004 * Math.sin(u * Math.PI) - 0.012 * u]); }
  const perfilN = [...fl.map(([x, z]) => [x, -z]).reverse(), ...hom.map(([x, z]) => [x, -z]).reverse(), ...banda, ...hom, ...fl];
  const neu = new THREE.Mesh(torno(perfilN, 96), M.goma); gira.add(neu);
  // llanta pulida: aro, 6 radios en Y con giro de turbina (cada radio se abre en dos hacia el aro), tapa central
  const aro = [[rLl + 0.012, -a + 0.012], [rLl, -a + 0.02], [rLl - 0.01, -a + 0.04], [rLl - 0.012, a - 0.05], [rLl - 0.004, a - 0.02], [rLl + 0.01, a - 0.006], [rLl + 0.014, a - 0.016]];
  gira.add(new THREE.Mesh(torno(aro, 96), M.llanta));
  const rad = [], zR = rr => a - 0.026 - 0.05 * (1 - rr / rLl) ** 1.5;
  for (let k = 0; k < 6; k++) {
    const a0 = k / 6 * Math.PI * 2, rM = rLl * 0.52, tw = 0.16;
    rad.push(barrido(s => { const rr = lerp(0.065, rM, s), ang = a0 + tw * s * s; return { x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, z: zR(rr), w: lerp(0.021, 0.016, s), h: 0.014, rc: 0.005, copa: 0.003 }; }, 12, 4));
    for (const sg of [-1, 1]) rad.push(barrido(s => { const rr = lerp(rM - 0.012, rLl - 0.006, s), ang = a0 + tw + sg * 0.27 * Math.sin(s * Math.PI / 2) + 0.10 * s; return { x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, z: zR(rr), w: lerp(0.0125, 0.009, s), h: 0.012, rc: 0.004, copa: 0.002 }; }, 14, 4));
  }
  gira.add(new THREE.Mesh(mergeGeometries(rad), M.llanta));
  gira.add(new THREE.Mesh(torno([[0.0, a - 0.012], [0.035, a - 0.014], [0.06, a - 0.03], [0.07, a - 0.06], [0.07, a - 0.09]], 48), M.llanta));
  { const g = torno([[0.032, a - 0.008], [0.032, a + 0.004], [0.0, a + 0.006]], 6); gira.add(new THREE.Mesh(g, M.cromo)); }
  // interior oscuro de la llanta (para que no se vea a través)
  gira.add(new THREE.Mesh(new THREE.CircleGeometry(rLl - 0.01, 48).translate(0, 0, -0.03), M.llantaOsc));
  // disco (gira) y pinza (fija)
  const rd = rLl - 0.045;
  gira.add(new THREE.Mesh(torno([[rd, a - 0.11], [rd, a - 0.075], [0.09, a - 0.075], [0.09, a - 0.11]], 96), M.disco));
  const pz = new THREE.Mesh(ext(aShape(contorno([[[rd - 0.06, -0.12], [rd + 0.03, -0.12]], [[rd + 0.03, -0.12], [rd + 0.03, 0.12]], [[rd + 0.03, 0.12], [rd - 0.06, 0.12]], [[rd - 0.06, 0.12], [rd - 0.06, -0.12]]], 0.03)), 0.07, 0.006, 2, 12), M.pinza);
  pz.position.z = a - 0.13; pz.rotation.z = Math.PI * 0.62; G.add(pz);
  // a coordenadas del coche: eje a lo largo de x
  G.rotation.y = Math.PI / 2;
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { G, gira };
}

// ------------------------------------------------------------------ EL COCHE PROVISIONAL
function provisional(S) {
  const M = materiales(), G = new THREE.Group(); G.name = 'cocheProvisional';
  const cuerpo = new THREE.Group(); G.add(cuerpo);
  const dentro = [], fuera = [], quieto = [];   // dentro: capa interior (fuera en modo fantasma); fuera: solo por fuera (fuera si interior)
  const pon = (g, mat, o = {}) => { const m = new THREE.Mesh(g, mat); m.castShadow = !!o.sombra; m.receiveShadow = true; if (o.ro != null) m.renderOrder = o.ro; cuerpo.add(m); return m; };

  // --- carrocería: secciones, con el hueco de la cabina (entre las bases del cristal, de ZC0 a ZC1)
  const zs = zsCarroceria(), m = 2 * NS - 2;
  const gCarr = loft(zs, seccion, NS, (i, k) => zs[i] >= ZC0 - 1e-6 && zs[i + 1] <= ZC1 + 1e-6 && k >= KC && k < m - KC);
  const pint = pon(gCarr, conPasos(M.bitono), { sombra: true });
  // la cara de dentro (oscura, mate); se pinta después de la de fuera para que no cueste donde no se ve
  const capa = pon(gCarr, M.interior, { ro: 1 }); capa.userData.sinFantasma = true; dentro.push(capa);
  pon(tapa(ZFb, seccion(ZFb), 1), M.bitono, { sombra: true });
  pon(tapa(ZB, seccion(ZB), -1), M.bitono, { sombra: true });   // el panel de la cola, grafito (la malla, la luz y los escapes van encima)

  // --- la gota del techo: el cristal (solo donde puede haber lunas: de la C al parabrisas) y encima el techo de grafito, de la cola al
  // parabrisas, con los huecos de las lunas
  const zDe = (a, b, n) => { const r = []; for (let i = 0; i <= n; i++) r.push(lerp(a, b, i / n)); return r; };
  const gCab = loftAbierto(zDe(-0.90, ZC1, 64), secCab);
  const cab = pon(gCab, M.cristal, { ro: 2 });
  const gTecho = loftAbierto(zDe(ZB, ZC1, 110), secCab);
  { const p = gTecho.attributes.position, n = gTecho.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.0025, p.getY(i) + n.getY(i) * 0.0025, p.getZ(i) + n.getZ(i) * 0.0025); }
  pon(gTecho, M.cabina, { sombra: true });
  // el final de la gota en la cola
  { const h = secCab(ZB), pts = [...h, ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * 1.01, y + 0.0025]);
    const g = new THREE.ShapeGeometry(aShape(pts), 4); g.translate(0, 0, ZB - 0.001); pon(orienta(g, V(0, 0, -1)), M.bitono); }

  // --- la LÍNEA EN C (cinta pulida): borde del techo → C detrás de la puerta → talonera
  const normal = cercano([gCarr, gTecho]);
  const camC = (() => {
    const P = [];
    for (let i = 0; i <= 18; i++) { const z = lerp(ZH, C_.z, i / 18), h = secCab(z)[NCB - 1]; P.push(V(h[0], h[1], z)); }
    const en = a => { const y = C_.y + Math.sin(a) * (a > 0 ? C_.ra : C_.rb); return { y, z: C_.z - C_.rz * Math.cos(a) }; };
    let a = Math.PI / 2; const da = -Math.PI / 180;
    for (a += da; a > -Math.PI / 2; a += da) { const q = en(a); if (q.y <= yT(q.z)) break; P.push(V(xCab(q.z, q.y), q.y, q.z)); }
    const h = seccion(en(a).z), iS = indiceHombro(h);
    for (let k = KC; k >= iS; k--) P.push(V(h[k][0], h[k][1], zC(h[k][1])));      // cruza la cubierta, de la base del cristal al hombro
    for (; a > -Math.PI / 2 - 1e-6; a += da) { const q = en(Math.max(a, -Math.PI / 2)); if (q.y >= h[iS][1]) continue; P.push(V(xLado(seccion(q.z), q.y), q.y, q.z)); }
    for (let i = 1; i <= 28; i++) { const z = lerp(C_.z, C_.zSill, i / 28); P.push(V(xLado(seccion(z), C_.sill), C_.sill, z)); }
    const curva = new THREE.CatmullRomCurve3(limpia(P), false, 'centripetal');
    return curva.getSpacedPoints(260);
  })();
  const nC = camC.map(p => normal(p));
  for (let pasada = 0; pasada < 3; pasada++) for (let i = 1; i < nC.length - 1; i++) nC[i] = nC[i - 1].clone().add(nC[i].clone().multiplyScalar(2)).add(nC[i + 1]).normalize();
  const cromo = [];
  { const g = cinta(camC, nC, 0.033, 0.007, 0.001); cromo.push(g, espejo(g)); }

  // --- talonera de carbono (entre los pasos de rueda, por debajo de la cinta)
  const Y_BAND = 0.25, carbono = [];
  { const zb = []; for (let i = 0; i <= 64; i++) zb.push(lerp(-0.975, 0.965, i / 64));
    const g = banda(10, 64, (u, v) => {
      const z = zb[Math.round(v * 64)], h = seccion(z), iS = indiceHombro(h), C = [];
      for (let i = 1; i <= iS && h[i][1] < Y_BAND; i++) C.push(h[i]);
      C.push([xLado(h, Y_BAND), Y_BAND]);
      const q = reparte(C, 11)[Math.round(u * 10)];
      return { p: V(q[0] * 1.004 + 0.001, q[1] - 0.001, z), uv: [z, q[1]] };
    });
    carbono.push(conEspejo(orienta(g, V(1, -0.3, 0)))); }

  // --- delante: herradura, tomas de aire con su lama, faros de cuatro tiras, nervio del capó, labio
  const fr = sup(1), malla = [], luces = [], faros = [];
  const hz = ZFb;
  const herradura = (dx, dy) => { const s = new THREE.Shape();
    s.moveTo(-0.15 + dx, 0.17 + dy); s.lineTo(0.15 - dx, 0.17 + dy);
    s.bezierCurveTo(0.185 - dx, 0.17 + dy, 0.205 - dx, 0.30, 0.205 - dx, 0.38);
    s.bezierCurveTo(0.205 - dx, 0.47 - dy * 0.3, 0.12 - dx * 0.6, 0.53 - dy, 0, 0.53 - dy);
    s.bezierCurveTo(-0.12 + dx * 0.6, 0.53 - dy, -0.205 + dx, 0.47 - dy * 0.3, -0.205 + dx, 0.38);
    s.bezierCurveTo(-0.205 + dx, 0.30, -0.185 + dx, 0.17 + dy, -0.15 + dx, 0.17 + dy);
    return s; };
  { const fuera_ = herradura(0, 0), dentro_ = herradura(0.026, 0.024);
    const marco = new THREE.Shape(fuera_.getPoints(48)); marco.holes.push(new THREE.Path(dentro_.getPoints(48).reverse()));
    const g = new THREE.ExtrudeGeometry(marco, { depth: 0.042, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 12 });
    g.translate(0, 0, hz - 0.004); g.deleteAttribute('uv'); cromo.push(g);
    const red = new THREE.ShapeGeometry(dentro_, 24); red.translate(0, 0, hz + 0.01); malla.push(red);
    const barra = new THREE.BoxGeometry(0.012, 0.31, 0.03); barra.translate(0, 0.35, hz + 0.024); barra.deleteAttribute('uv'); cromo.push(barra); }
  for (const sx of [1, -1]) {
    const S2 = g => (sx < 0 ? espejo(g) : g);
    // toma de aire: banda redondeada pegada a la chapa (x 0,265–0,88; y 0,15–0,38), malla oscura
    const toma = banda(40, 8, (u, v) => {
      const x = lerp(0.265, 0.88, u), yb = 0.152 + 0.025 * u * u, yt = 0.382 - 0.01 * u, e = Math.pow(1 - Math.pow(Math.abs(2 * u - 1), 6), 1 / 6);
      const ym = (yb + yt) / 2, y = ym + (v - 0.5) * (yt - yb) * e;
      return { p: fr(x, y, 0.003).p, uv: [x, y] }; });
    malla.push(S2(orienta(toma, V(0, 0, 1))));
    // lama pulida encima de la toma, que dobla la esquina hacia la rueda
    { const P = [], N = []; for (let i = 0; i <= 40; i++) { const u = i / 40, q = fr(lerp(0.27, 0.905, u), 0.405 + 0.016 * u * u, 0); P.push(q.p); N.push(q.n); }
      cromo.push(S2(cinta(P, N, 0.017, 0.0055, 0.001))); }
    // faro: caja de cristal oscuro, fina y barrida hacia arriba y atrás, con cuatro tiras de luz escalonadas
    const yc = u => 0.532 + 0.058 * Math.pow(u, 1.2), hc = u => lerp(0.058, 0.044, u), xf = u => lerp(0.39, 0.86, u);
    const caja = banda(36, 3, (u, v) => { const e = Math.pow(1 - Math.pow(Math.abs(2 * u - 1), 6), 1 / 6), x = xf(u), y = yc(u) + (v - 0.5) * hc(u) * e; return { p: fr(x, y, 0.0025).p, uv: [x, y] }; });
    caja.deleteAttribute('uv'); faros.push(S2(orienta(caja, V(0, 0.3, 1))));
    for (let k = 0; k < 4; k++) {
      const u0 = 0.05 + 0.045 * (3 - k), u1 = 0.95 - 0.03 * k;
      const t = banda(30, 1, (u, v) => { const uu = lerp(u0, u1, u), x = xf(uu), y = yc(uu) + (k - 1.5) * 0.24 * hc(uu) + (v - 0.5) * 0.0055; return { p: fr(x, y, 0.0045).p, uv: [x, y] }; });
      t.deleteAttribute('uv'); luces.push(S2(orienta(t, V(0, 0.3, 1))));
    }
  }
  // labio de carbono bajo el morro, siguiendo su planta
  { const pts = []; for (let i = 0; i <= 40; i++) { const x = lerp(-0.86, 0.86, i / 40); pts.push([x, fr(x, 0.165).p.z + 0.035]); }
    pts.push([0.86, ZF - 0.32], [-0.86, ZF - 0.32]);
    const g = new THREE.ExtrudeGeometry(aShape(pts), { depth: 0.022, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 0.124, 0); carbono.push(g); }

  // --- nervio central: capó (claro) → línea por el parabrisas → ESPINA (grafito) por el techo y la tapa del motor hasta la cola, donde baja
  // como una aleta que parte el panel de atrás
  const cresta = (z0, z1, n, yBase, hw, h, puntas = [true, true]) => {
    const zz = []; for (let i = 0; i <= n; i++) zz.push(lerp(z0, z1, i / n));
    return loftAbierto(zz, z => { const t = Math.min(1, puntas[0] ? (z - z0) / 0.06 : 1, puntas[1] ? (z1 - z) / 0.06 : 1), f = 0.35 + 0.65 * sm(t, 0, 1), H = (typeof h === 'function' ? h(z) : h) * f, W = hw * (0.6 + 0.4 * f), y = yBase(z), P = [];
      for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; P.push([W * Math.cos(a), y - 0.012 + (H + 0.012) * Math.sin(a)]); }
      return P; });
  };
  pon(cresta(ZC1 - 0.01, ZFb - 0.07, 60, z => yT(z), 0.03, 0.015), M.claro, { sombra: true });
  const hEsp = z => lerp(0.012, 0.045, sm(z, -0.55, -1.40)), yEsp = z => yR(z) + 0.0025 + hEsp(z);
  pon(cresta(ZB, ZH + 0.01, 120, z => yR(z) + 0.0025, 0.022, hEsp, [false, true]), M.grafito, { sombra: true });
  { const zA = ZB + 0.05, zT = ZB - 0.09, s = new THREE.Shape();   // la aleta de la cola (de perfil: z, y), de 3,4 cm de grueso
    const yd = yAbajo(0, ZB);
    s.moveTo(zA, yEsp(zA) - 0.006); s.quadraticCurveTo(zT + 0.01, yEsp(zA) - 0.008, zT, 0.90); s.lineTo(zT, yd + 0.025); s.lineTo(ZB + 0.03, yd - 0.01); s.lineTo(ZB + 0.03, yEsp(zA) - 0.04); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 12 });
    g.rotateY(-Math.PI / 2); g.translate(0.011, 0, 0); g.deleteAttribute('uv'); pon(g, M.grafito, { sombra: true }); }
  { const pts = []; for (let i = 0; i <= 30; i++) { const z = lerp(ZH + 0.01, ZC1 - 0.03, i / 30); pts.push(V(0, yR(z) + 0.0042, z)); }
    const lin = pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0035, 6), M.grafito); lin.userData.sinFantasma = true; fuera.push(lin); }

  // --- la tapa del motor (la gota detrás de la cabina): a cada lado de la espina, un panel de lamas oscuro
  { const z0 = -1.93, z1 = -1.10, zm = (z0 + z1) / 2, base = [], lamas = [];
    const xa = 0.046, xb = z => 0.80 * wRb(z), e = u => Math.pow(1 - Math.pow(Math.abs(2 * u - 1), 8), 1 / 8);
    base.push(banda(14, 44, (u, v) => { const zu = lerp(zm - (zm - z0) * (0.86 + 0.14 * e(u)), zm + (z1 - zm) * (0.86 + 0.14 * e(u)), v), x = lerp(xa, xb(zu), u); return { p: V(x, yCab(x, zu) + 0.0045, zu), uv: [x, zu] }; }));
    const NL = 13;
    for (let i = 0; i < NL; i++) {
      const z = lerp(z0 + 0.045, z1 - 0.045, i / (NL - 1)), P = [], N = [];
      for (let k = 0; k <= 12; k++) { const x = lerp(xa + 0.012, xb(z) - 0.014, k / 12); P.push(V(x, yCab(x, z) + 0.005, z)); N.push(nCab(x, z)); }
      lamas.push(cinta(P, N, 0.022, 0.0055, 0.0005));
    }
    const mb = pon(conEspejo(orienta(mergeGeometries(base), V(0, 1, 0))), M.negro), ml = pon(conEspejo(mergeGeometries(lamas)), M.oscura, { sombra: true });
    for (const m of [mb, ml]) { m.userData.sinFantasma = true; fuera.push(m); } }

  // --- la COLA: las puntas de las aletas (siguen 15 cm detrás del panel y lo enmarcan, redondas en planta), la barra de luz fina en arco por
  // el borde de arriba del panel, la malla oscura con los dos marcos de escape y el difusor
  { const NP = 26, NZ = 14, zz = []; for (let j = NZ; j >= 0; j--) zz.push(lerp(ZB, ZR, Math.sin(j / NZ * Math.PI / 2)));   // de ZR a ZB
    const an = zz.map(z => contornoPunta(z, NP)), P = [], UV = [], I = [];
    zz.forEach((z, j) => an[j].forEach(([x, y]) => { P.push(x, y, z); UV.push(x, z); }));
    for (let j = 0; j < NZ; j++) for (let k = 0; k < NP - 1; k++) { const a = j * NP + k, b = a + 1, c = a + NP, d = c + 1; I.push(a, b, c, b, d, c); }
    const piel = new THREE.BufferGeometry(); piel.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); piel.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); piel.setIndex(I); piel.computeVertexNormals();
    const pared = banda(1, NZ, (u, v) => { const j = Math.round(v * NZ), r = an[j], y = lerp(r[0][1], r[NP - 1][1], u); return { p: V(XI, y, zz[j]), uv: [zz[j], y] }; });
    const fin = new THREE.ShapeGeometry(aShape(an[0]), 1); fin.translate(0, 0, ZR);
    pon(conEspejo(mergeGeometries([piel, orienta(pared, V(-1, 0, 0)), orienta(fin, V(0, 0, -1))])), M.bitono, { sombra: true }); }
  const yBarra = x => 0.888 + 0.018 * (1 - (x / XI) ** 2);
  { const xe = XI - 0.014, Q = [V(xe, 0.80, 0), V(xe - 0.002, 0.845, 0), V(xe - 0.016, 0.876, 0)];
    for (let i = 0; i <= 24; i++) { const x = lerp(xe - 0.045, -(xe - 0.045), i / 24); Q.push(V(x, yBarra(x), 0)); }
    Q.push(V(-(xe - 0.016), 0.876, 0), V(-(xe - 0.002), 0.845, 0), V(-xe, 0.80, 0));
    const C = new THREE.CatmullRomCurve3(Q, false, 'centripetal').getSpacedPoints(200);
    const tira = (ancho, z) => banda(200, 1, (u, v) => { const i = Math.round(u * 200), a = C[Math.max(0, i - 1)], b = C[Math.min(200, i + 1)], t = b.clone().sub(a).normalize();
      return { p: V(C[i].x - t.y * (v - 0.5) * ancho, C[i].y + t.x * (v - 0.5) * ancho, z), uv: [C[i].x, C[i].y] }; });
    const caja = tira(0.024, ZB - 0.0015); caja.deleteAttribute('uv'); faros.push(orienta(caja, V(0, 0, -1)));
    const luz = tira(0.0085, ZB - 0.003); luz.deleteAttribute('uv'); luces.push(orienta(luz, V(0, 0, -1))); }
  const rectR = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
  const ESC = [[0.235, 0.665], [-0.235, 0.665]], escF = rectR(0.105, 0.048, 0.024), escD = rectR(0.09, 0.034, 0.015);
  { const xm = XI - 0.034, y0 = x => yAbajo(x, ZB) + 0.014, s = new THREE.Shape();   // la malla del panel, con los huecos de los escapes
    s.moveTo(-xm + 0.03, y0(xm - 0.03));
    for (let i = 1; i <= 24; i++) { const x = lerp(-xm + 0.03, xm - 0.03, i / 24); s.lineTo(x, y0(x)); }
    s.quadraticCurveTo(xm, y0(xm), xm, y0(xm) + 0.03);
    for (let i = 0; i <= 24; i++) { const x = lerp(xm, -xm, i / 24); s.lineTo(x, yBarra(x) - 0.017); }
    s.lineTo(-xm, y0(xm) + 0.03); s.quadraticCurveTo(-xm, y0(xm), -xm + 0.03, y0(xm - 0.03));
    for (const [ex, ey] of ESC) s.holes.push(new THREE.Path(escF.getPoints(8).map(p => new THREE.Vector2(p.x + ex, p.y + ey))));
    const g = new THREE.ShapeGeometry(s, 8); g.translate(0, 0, ZB - 0.002); malla.push(orienta(g, V(0, 0, -1))); }
  for (const [ex, ey] of ESC) {   // los marcos de los escapes, pulidos, metidos en la malla; dentro, negro
    const marco = new THREE.Shape(escF.getPoints(10)); marco.holes.push(new THREE.Path(escD.getPoints(10).reverse()));
    const g = new THREE.ExtrudeGeometry(marco, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 8 });
    g.translate(ex, ey, ZB - 0.012); g.deleteAttribute('uv'); cromo.push(g);
    const hueco = new THREE.ShapeGeometry(escD, 8); hueco.translate(ex, ey, ZB - 0.004); pon(orienta(hueco, V(0, 0, -1)), M.negro);
  }
  // el difusor: sale del fondo plano delante del eje de atrás y sube hasta media cola, en arco (oscuro y mate); las aletas van dentro, sobre
  // él, y crecen hacia atrás; ninguna baja del borde de fuera (de lado no se ven y nada cuelga)
  const ZD = -1.13;
  { const g = banda(16, 36, (u, v) => { const x = lerp(-0.64, 0.64, u), z = lerp(ZD, ZB - 0.001, v); return { p: V(x, yAbajo(x, z) - 0.004, z), uv: [x, z] }; });
    pon(orienta(g, V(0, -1, -0.3)), M.difusor); }
  for (const xf of [-0.60, -0.40, -0.20, 0, 0.20, 0.40, 0.60]) {
    const n = 28, pts = [], gr = xf === 0 ? 0.014 : 0.008;
    for (let i = 0; i <= n; i++) { const z = lerp(ZD - 0.02, ZB - 0.003, i / n); pts.push([z, yAbajo(xf, z) + 0.006]); }
    for (let i = n; i >= 0; i--) { const z = lerp(ZD - 0.02, ZB - 0.003, i / n), ya = yAbajo(xf, z); pts.push([z, ya - 0.88 * (ya - yB(z))]); }
    const g = new THREE.ExtrudeGeometry(aShape(pts), { depth: gr, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(xf + gr / 2, 0, 0); carbono.push(g);
  }

  // --- espejos: carcasa ovalada (clara, media gota hacia delante) en un brazo fino (grafito) que sale de lo alto de la puerta, y luna oscura
  // (con los espejos, 2,165 m de ancho)
  const espejos = [], lunas = [];
  for (const sx of [1, -1]) {
    const xe = 0.985, ye = 0.892, ze = 0.66, giro = g => { g.rotateY(sx * 0.10); g.translate(sx * xe, ye, ze); return g; };
    const c = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI); c.scale(0.10, 0.046, 0.08); espejos.push(giro(c));             // la mitad de z ≥ 0
    const aro = new THREE.CircleGeometry(1, 28); aro.scale(0.10, 0.046, 1); aro.rotateY(Math.PI); espejos.push(giro(aro));
    const luna = new THREE.CircleGeometry(1, 28); luna.scale(0.089, 0.036, 1); luna.rotateY(Math.PI); luna.translate(0, 0, -0.002); lunas.push(giro(luna));
    const y0 = yArriba(0.80, 0.70);
    const brazo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(sx * 0.80, y0 - 0.008, 0.70), V(sx * 0.85, y0 + 0.032, 0.69), V(sx * 0.905, ye - 0.004, 0.672)]), 16, 0.009, 8);
    pon(brazo, M.grafito, { sombra: true });
  }
  pon(mergeGeometries(espejos), M.claro, { sombra: true });
  pon(mergeGeometries(lunas), M.faro);

  // --- juntar por material (menos llamadas de dibujo)
  pon(mergeGeometries(cromo.map(g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g : g; }).map(g => (g.index ? g.toNonIndexed() : g))), M.cromo);
  pon(mergeGeometries(luces.map(g => g.toNonIndexed())), M.luzBlanca);
  pon(mergeGeometries(faros.map(g => g.toNonIndexed())), M.faro);
  pon(mergeGeometries(malla.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; })), M.rejilla);
  pon(mergeGeometries(carbono.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; })), M.carbono, { sombra: true });

  // pasos de rueda por dentro (negros) para que no se vea el interior de la carrocería
  // (detrás, el arco acaba a la altura del eje: detrás de la rueda el fondo ya ha subido con el difusor; el disco de dentro no baja del fondo)
  for (const [rr, b] of [[L.ruedas.del, 0.72], [L.ruedas.tras, 0.06]]) for (const sx of [1, -1]) {
    const R = rr.r + 0.046, x0 = 0.60, x1 = wS(rr.z) - 0.035, g = new THREE.CylinderGeometry(R, R, x1 - x0, 40, 1, true, -Math.PI / 2 - 0.72, Math.PI + 0.72 + b);   // arco de delante-abajo, por arriba, a detrás
    g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2);
    const m1 = pon(g, M.negro); m1.position.set(sx * (x0 + x1) / 2, rr.r, rr.z);
    const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, z = rr.z + R * Math.sin(a); pts.push([rr.z - z, Math.max(rr.r + R * Math.cos(a), yB(z) + 0.004) - rr.r]); }
    const d = pon(new THREE.ShapeGeometry(aShape(pts)), M.negro); d.rotation.y = Math.PI / 2; d.position.set(sx * 0.60, rr.r, rr.z);
  }
  // bajos (plano oscuro) para que desde abajo-lejos no se vea a través (sin tapar el difusor)
  { const g = new THREE.PlaneGeometry(1.30, 3.10).rotateX(Math.PI / 2); const m1 = pon(g, M.negro); m1.position.set(0, 0.098, 0.45); }
  // ruedas
  const ruedas = [];
  for (const [rr, rl, del] of [[L.ruedas.del, 0.254, true], [L.ruedas.tras, 0.2667, false]]) for (const sx of [1, -1]) {
    const w = rueda(M, { r: rr.r, ancho: rr.ancho, rLl: rl });
    const piv = new THREE.Group(); piv.position.set(sx * rr.x, rr.r, rr.z); piv.add(w.G); if (sx < 0) w.G.rotation.y = -Math.PI / 2;
    G.add(piv); ruedas.push({ gira: w.gira, del, sx });
  }
  cab.castShadow = false;
  return { G, cuerpo, ruedas, mallas: [pint], dentro, fuera };
}

// ------------------------------------------------------------------ EL COCHE DE VERDAD (assets/coche.glb, cuando llegue)
// Vale para cualquier GLB de coche (p. ej. el de Sketchfab): lo gira para que mire a +Z (si GLB.rotY es null, lo adivina: el eje largo va a
// z y el morro es el extremo más bajo), lo escala a 4,671 m de largo, lo apoya en el suelo y lo deja entre los ejes de layout.js. Los
// materiales se quedan (relieve, rugosidad, metal) pero su color pasa a GRIS en el shader: la luminancia, apretada entre un gris oscuro y uno
// claro (lo oscuro queda gris oscuro, no negro; lo claro, gris claro). El cristal pasa a nuestro cristal y las luces a nuestro blanco. Se
// esconden escudo, letras y matrícula (por nombre de malla, de sus padres o de su material). Las ruedas (por nombre) se agrupan por
// esquinas y giran sobre su centro; las pinzas de freno no giran.
const GLB = { archivo: window.COCHE_GLB || '../assets/coche.glb', rotY: window.COCHE_ROTY ?? null,
  ocultar: /logo|badge|emblem|macaron|bugatti|letter|lettering|text|script|plate|matricul|licen/i,
  ruedas: /wheel|tire|tyre|rim|rueda|llanta|neum|disc|rotor/i, fijo: /caliper|pinza|brake_?cal|steer|volante/i,
  cristal: /glass|window|windshield|windscreen|cristal|vidrio|lens/i, luz: /light|lamp|led|faro|emiss|drl/i };
async function cargarGLB() {
  try { const r = await fetch(GLB.archivo, { method: 'HEAD' }); if (!r.ok) return null; } catch (e) { return null; }
  const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
  const ld = new GLTFLoader(); const dr = new DRACOLoader(); dr.setDecoderPath('./node_modules/three/examples/jsm/libs/draco/gltf/');
  ld.setDRACOLoader(dr); ld.setMeshoptDecoder(MeshoptDecoder);
  const gl = await ld.loadAsync(GLB.archivo);
  return gl.scene;
}
const nombres = o => { let s = ''; for (let p = o; p; p = p.parent) s += ' ' + (p.name || ''); return s; };
// pasa el color de un material a gris (en el shader, después de la textura de color)
function aGris(mat) {
  if (mat.userData.gris) return mat;
  mat.userData.gris = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float lu = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = vec3(0.035 + 0.62 * pow(lu, 0.62)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance = vec3(dot(totalEmissiveRadiance, vec3(0.2126, 0.7152, 0.0722)));`);
  };
  const k = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.customProgramCacheKey = () => k() + '|gris';
  mat.needsUpdate = true;
  return mat;
}
function normalizarGLB(raiz, M) {
  const G = new THREE.Group(); G.name = 'cocheGLB';
  const caja = new THREE.Box3(), tam = new THREE.Vector3(), cen = new THREE.Vector3();
  // 0) fuera el suelo o el plano de sombra que traen muchos modelos (plano y tan grande como todo): si no, falsearía la caja
  { raiz.updateMatrixWorld(true); const todo = new THREE.Box3().setFromObject(raiz, true).getSize(new THREE.Vector3()), mx = Math.max(todo.x, todo.z), fuera = [];
    raiz.traverse(o => { if (!o.isMesh) return; const z = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
      if (z.y < 0.004 * mx && Math.max(z.x, z.z) > 0.9 * mx) fuera.push(o); });
    for (const o of fuera) { o.parent.remove(o); console.error(`INFO coche GLB: quito el plano «${o.name}» (suelo o sombra)`); } }
  // 1) giro: el eje largo a z; el morro (extremo más bajo) a +z
  let rot = GLB.rotY;
  if (rot == null) {
    raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam);
    rot = tam.x > tam.z ? Math.PI / 2 : 0;
    raiz.rotation.y += rot; raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam); caja.getCenter(cen);
    // altura máxima en el 15 % de cada extremo (muestreando vértices)
    const v = new THREE.Vector3(); let hD = 0, hT = 0;
    raiz.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position, paso = Math.max(1, Math.floor(P.count / 4000));
      for (let i = 0; i < P.count; i += paso) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const u = (v.z - caja.min.z) / tam.z;
        if (u > 0.85) hD = Math.max(hD, v.y); else if (u < 0.15) hT = Math.max(hT, v.y); } });
    if (hD > hT) { raiz.rotation.y += Math.PI; rot += Math.PI; }
    console.error(`INFO coche GLB: giro ${(rot * 180 / Math.PI).toFixed(0)}° (altura delante ${hD.toFixed(2)}, detrás ${hT.toFixed(2)})`);
  } else raiz.rotation.y += rot;
  raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam);
  // 2) escala al largo de Bugatti y 3) al suelo, centrado de lado y con los voladizos de layout.js
  const e = L.largo / tam.z; raiz.scale.multiplyScalar(e); raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true);
  raiz.position.x -= (caja.min.x + caja.max.x) / 2; raiz.position.y -= caja.min.y; raiz.position.z += ZR - caja.min.z;
  raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam);
  console.error(`INFO coche GLB: ${tam.x.toFixed(3)} × ${tam.y.toFixed(3)} × ${tam.z.toFixed(3)} m (Bugatti: ${L.ancho} × ${L.alto} × ${L.largo})`);
  G.add(raiz);
  // 4) materiales: gris, cristal, luces; esconder marcas
  const mallas = [];
  raiz.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material], nm = nombres(o) + ' ' + mats.map(m => m.name || '').join(' ');
    if (GLB.ocultar.test(nm)) { o.visible = false; return; }
    const m0 = mats[0], vidrio = GLB.cristal.test(nm) || (m0.transparent && m0.opacity < 0.9) || (m0.transmission || 0) > 0.05;
    const luz = !vidrio && (GLB.luz.test(nm) || (m0.emissive && m0.emissive.getHex() !== 0 && (m0.emissiveIntensity ?? 1) > 0.05));
    const nuevo = mats.map(m => vidrio ? M.cristal : luz ? M.luz : aGris(m));
    o.material = Array.isArray(o.material) ? nuevo : nuevo[0];
    o.castShadow = !vidrio; o.receiveShadow = true; mallas.push(o);
  });
  // 5) ruedas: las mallas con nombre de rueda, por esquinas (signo de x y de z); cada esquina gira sobre el centro de su caja
  const esquinas = new Map();
  raiz.updateMatrixWorld(true);
  raiz.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const nm = nombres(o) + ' ' + ((Array.isArray(o.material) ? o.material[0] : o.material).name || '');
    if (!GLB.ruedas.test(nm) || GLB.fijo.test(nm)) return;
    const b = new THREE.Box3().setFromObject(o, true), c = b.getCenter(new THREE.Vector3());
    if (c.y > 0.9) return;                                   // (un «wheel» que no está abajo: el volante u otra cosa)
    const k = (c.x > 0 ? 'I' : 'D') + (c.z > 0 ? 'del' : 'tras');
    if (!esquinas.has(k)) esquinas.set(k, { mallas: [], caja: new THREE.Box3(), mayor: null, d: 0 });
    const q = esquinas.get(k), d = b.getSize(new THREE.Vector3()).length(); q.mallas.push(o); q.caja.union(b);
    if (d > q.d) { q.d = d; q.mayor = b; }                  // la malla más grande de la esquina (el neumático) marca el centro del giro
  });
  // las ruedas tocan el suelo (y = 0) aunque el modelo traiga algo más bajo que ellas
  if (esquinas.size) {
    let y0 = 0; for (const q of esquinas.values()) y0 += q.mayor.min.y; y0 /= esquinas.size;
    raiz.position.y -= y0; raiz.updateMatrixWorld(true); for (const q of esquinas.values()) q.mayor.translate(V(0, -y0, 0));
    if (Math.abs(y0) > 0.005) console.error(`INFO coche GLB: bajo el coche ${(y0 * 100).toFixed(1)} cm para que las ruedas toquen el suelo`);
  }
  const ruedas = [];
  for (const [k, q] of esquinas) {
    const c = q.mayor.getCenter(new THREE.Vector3()), piv = new THREE.Group(); piv.name = 'rueda_' + k; piv.position.copy(c); G.add(piv);
    G.updateMatrixWorld(true);
    for (const o of q.mallas) piv.attach(o);
    ruedas.push({ gira: piv, del: k.endsWith('del'), sx: k[0] === 'I' ? 1 : -1, eje: 'x' });
    console.error(`INFO coche GLB: rueda ${k} en (${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)}) con ${q.mallas.length} mallas`);
  }
  return { G, cuerpo: raiz, ruedas, mallas: [] };
}

// ------------------------------------------------------------------ build / set
export async function build(S) {
  const G = new THREE.Group(); G.name = 'coche';
  const glb = await cargarGLB();
  let C;
  if (glb) { C = normalizarGLB(glb, materiales()); G.add(C.G); }
  else { C = provisional(S); G.add(C.G); }
  // materiales originales de cada malla de la carrocería (para volver de «fantasma»)
  const M = materiales(), orig = new Map(), fant = new Map();
  const oscuro = m => m.material === M.oscura || m.material === M.carbono || (m.material.color && m.material.color.getHSL({}).l < 0.12);
  C.cuerpo.traverse(m => { if (m.isMesh && m.visible && !m.userData.sinFantasma) { orig.set(m, m.material); fant.set(m, conPasosSi(oscuro(m) ? M.fantasmaOsc : M.fantasma, m)); } });
  function conPasosSi(f, m) { return C.mallas.includes(m) ? conPasos(f) : f; }
  const anc = { morro: V(0, 0.5, ZF), cola: V(0, 0.8, ZR), techo: V(0, L.alto, 0), tapaMotor: V(0, 0.98, -1.2), parabrisas: V(0, 1.0, 0.7) };
  let ult = -1, ultI = -1;
  function set(e = {}) {
    for (const w of C.ruedas) { const th = w.del ? (e.thDel || 0) : (e.thTras || 0); if (w.eje === 'x') w.gira.rotation.x = th; else w.gira.rotation.z = th * w.sx; }
    const f = cl(e.fantasma || 0), int = e.interior ? 1 : 0;
    if (f !== ult || int !== ultI) {
      ult = f; ultI = int;
      C.cuerpo.traverse(m => {
        if (!m.isMesh || !orig.has(m)) return;
        if (f > 0.02) { const fm = fant.get(m), u = sm(f, 0, 1); m.material = fm; fm.userData.op.value = lerp(1.0, 0.62, u); fm.userData.cara.value = lerp(1.0, 0.08, u); m.castShadow = false; m.renderOrder = 5; }
        else { m.material = orig.get(m); m.castShadow = m.material !== M.cristal; m.renderOrder = m.material === M.cristal ? 2 : 0; }
      });
      for (const m of C.dentro || []) m.visible = f <= 0.02;            // la capa interior, fuera en modo fantasma (se vería el doble)
      for (const m of C.fuera || []) m.visible = f <= 0.02 && !int;     // lo que solo sirve por fuera, fuera con la cámara dentro
    }
  }
  set({});
  return { G, anc, set };
}

// laboratorio: el coche quieto y una vuelta de cámara
export function demo(S, nombre, t) {
  const P = S.P.coche;
  if (nombre === 'fantasma') P.set({ fantasma: 0.5 + 0.5 * Math.sin(t * 2) });
  else P.set({ thDel: t * 4, thTras: t * 4 });
  const az = nombre === 'detras' ? Math.PI + 0.6 : nombre === 'lado' ? Math.PI / 2 : 0.7 + t * 0.4;
  const r = nombre === 'cerca' ? 3.2 : 6.5;
  S.U.camara(S, V(Math.sin(az) * r, nombre === 'arriba' ? 4.5 : 1.6, Math.cos(az) * r), V(0, 0.55, 0), 32);
  return { mancha: true, foco: V(0, 0.5, 0) };
}
