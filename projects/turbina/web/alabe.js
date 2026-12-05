// «La turbina»: EL ÁLABE (la pala) de la turbina de alta presión de un motor grande de avión. Es la geometría que comparten todos los planos.
// Medidas reales aproximadas: perfil de 55 mm de alto y ≈ 38 mm de cuerda (39,6 en la raíz, 36,2 en la punta), muy curvado (desvía el gas
// ≈ 70°), borde de ataque grueso y redondo (radio 3 mm en la raíz) y de salida fino (≈ 1,3 mm), con torsión (≈ 10°) y estrechamiento hacia la
// punta; espesor máximo ≈ 27 % de la cuerda. Punta con su reborde («squealer»: bolsillo de 1,1 mm de hondo, pared de 0,85 mm). Acuerdo de
// 1,6 mm entre el perfil y la plataforma. Plataforma de 2,8 mm que ocupa un paso entero (31,9 mm a r = 0,345 m) con las caras de unión
// inclinadas; faldones delante y detrás con sus alas de sellado («angel wings»); cuello y pie en abeto de 4 lóbulos (23 mm) brochado a lo
// largo del eje del motor.
//
// EJES DEL ÁLABE (metros): radial = +y, eje del motor = x (el gas va hacia +x), tangencial = z.
//   y = 0 es el fondo del pie: EL CENTRO DEL DISCO QUEDA EN (0, −ALABE.rPie, 0) y el eje del disco es paralelo a x.
//   La cara de arriba de la plataforma está en y = ALABE.yPlataforma (r = 0,345) y la punta en y = ALABE.yPunta (r = 0,400).
//   x = 0, z = 0: el plano medio del pie (la ranura del disco) y el centro de la plataforma. Las secciones del perfil se apilan (su centro
//   de áreas) en la línea radial x = ALABE.xApilado, z = ALABE.zApilado.
//   Cara de presión (cóncava) hacia −z; cara de succión (convexa) hacia +z. Visto desde +x (desde detrás del motor), el disco gira en sentido
//   positivo alrededor de +x (regla de la mano derecha): la pala de arriba se mueve hacia +z.
//   Todo está «enrollado» en cilindros alrededor del eje del disco (la plataforma y la punta son arcos de r = 0,345 y 0,400 m; las alas, de
//   su radio): 68 álabes puestos con ALABE.matriz(i) cierran el anillo sin escalones.
//
// API
//   alabeGeo(detalle = 'alto' | 'medio' | 'bajo') → THREE.BufferGeometry indexada (position, normal, uv, uv1) con 4 grupos de material:
//       0 = piel del perfil (paredes y acuerdo)   1 = punta (reborde y bolsillo)   2 = plataforma (su cara de arriba)
//       3 = el resto (cantos y bajos de la plataforma, faldones, alas, cuello y pie)
//     Con un solo material se pinta entera; con [m0, m1, m2, m3], cada parte con el suyo (p. ej. materialesAlabe().revestido).
//     uv = metros (texturas de grano); uv1 = (s, t) de la piel: s = vuelta al perfil (0 y 1 = borde de salida, 0,5 = borde de ataque; cara
//     de presión en s < 0,5), t = (1 + (y − yPlataforma) / envergadura) / 2 (la piel ocupa t ∈ [0,5, 1]; lo de debajo, t < 0,5).
//     'alto' ≈ 30.000 triángulos (primeros planos), 'medio' ≈ 8.000, 'bajo' ≈ 1.700 (para instanciar 68 en un disco). Cada llamada devuelve
//     una copia (se puede transformar sin miedo).
//   ALABE = { rPie, rPlataforma, rPunta, cuerda, envergadura, paso, pasoAng, n, yPlataforma, yPunta, xApilado, zApilado, xPlataforma: [x0, x1],
//     inclinacion (de las caras de unión), perfilPie (medio perfil del abeto [[z, y]], para tallar la ranura del disco), matriz(i, m4?) }
//     ALABE.matriz(i) = Matrix4 del álabe i en un disco con el centro en el origen y el eje en x (i = 0: hacia +y).
//   materialesAlabe() → { metal, ceramica, revestido: [cerámica, metal, cerámica, metal], desnudo: [metal × 4], calor(k) }
//     metal: superaleación de níquel (gris claro algo cálido, metalness 1, rugosidad ≈ 0,35 con variación y grano de fundición);
//     ceramica: revestimiento cerámico (blanco hueso mate). Los dos llevan pintados los agujeros de refrigeración y el brillo de calor:
//     calor(k), k = 0–1, enciende un emisivo naranja apagado (cuerpo negro a ≈ 1.000 °C), más en el borde de ataque y en mitad de la pala,
//     más frío detrás de las filas de agujeros, y nada en el pie.
//   Para quien construye por dentro (pala.js): seccion(v) (la sección a la altura v = 0–1 de la envergadura), enrollar(x, y, z),
//     sitioPiel(d, v) (punto de la piel a d metros del borde de ataque), FILAS y RANURAS (los agujeros de refrigeración), AJUSTE.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { contorno, ruido, normalMap, blur, cl, sm, lerp, rnd } from './util.js';

const PI = Math.PI, GR = PI / 180;

// ------------------------------------------------------------------ medidas (metros)
const N = 68, R_PIE = 0.300;
const Y_PLAT = 0.045, Y_PUNTA = 0.100, SPAN = Y_PUNTA - Y_PLAT;
const E_PLAT = 0.0028;                    // espesor de la plataforma
const R_FIL = 0.0016;                     // acuerdo perfil-plataforma
const BIS = 0.00025;                      // bisel del canto de la punta
const RIM_W = 0.00085, RIM_H = 0.0011;    // reborde de la punta: pared y hondo del bolsillo
const PASO_ANG = 2 * PI / N;
const HOLG = 0.00008;                     // media holgura entre plataformas vecinas
const Y_ALA = 0.0350, Y_ALA2 = 0.0330;    // alas de sellado delante y detrás

// ------------------------------------------------------------------ LA SECCIÓN del perfil a la altura v (0 = plataforma, 1 = punta)
// Línea media (de cuerda c) con el ángulo θ(x) que gira de θ1 (entrada) a θ2 (salida) más deprisa delante (g(x) = 1 − (1 − x)²): la parte de
// atrás casi recta, como en las turbinas de verdad. Espesor (medio) H(x) = a0·√x + a1·x + a2·x² + a3·x³: a0 da el radio del borde de ataque,
// y a1–a3 salen de pedir el espesor del borde de salida, su cuña y el máximo en x = 0,28.
function espesor(c, rle, hte, cuna, xm) {
  const a0 = Math.sqrt(2 * rle * c);
  const A = [[1, 1, 1], [1, 2, 3], [1, 2 * xm, 3 * xm * xm]], b = [hte - a0, -cuna * c - a0 / 2, -a0 / (2 * Math.sqrt(xm))];
  const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A), col = k => A.map((r, i) => r.map((v, j) => (j === k ? b[i] : v)));
  const a1 = det(col(0)) / D, a2 = det(col(1)) / D, a3 = det(col(2)) / D;
  return x => (x <= 0 ? 0 : a0 * Math.sqrt(x) + x * (a1 + x * (a2 + x * a3)));
}
const BASE = new Map();
function seccionBase(v) {
  const k = Math.round(cl(v) * 4000); let S = BASE.get(k); if (S) return S;
  v = k / 4000;
  const c = lerp(0.0396, 0.0362, v), rle = lerp(0.0030, 0.0020, v), hte = lerp(0.00068, 0.00056, v);
  const H = espesor(c, rle, hte, Math.tan(lerp(5.5, 5.0, v) * GR), 0.28);
  const t1 = lerp(20, 6, v) * GR, t2 = lerp(-54, -62, v) * GR, th = x => t1 + (t2 - t1) * (1 - (1 - x) * (1 - x));
  const NS = 256, X = new Float64Array(NS + 1), Z = new Float64Array(NS + 1);
  for (let i = 1; i <= NS; i++) { const a = th((i - 0.5) / NS); X[i] = X[i - 1] + c / NS * Math.cos(a); Z[i] = Z[i - 1] + c / NS * Math.sin(a); }
  let A = 0, cx = 0, cz = 0; for (let i = 0; i <= NS; i++) { const w = H(i / NS); A += w; cx += w * X[i]; cz += w * Z[i]; }
  cx /= A; cz /= A; for (let i = 0; i <= NS; i++) { X[i] -= cx; Z[i] -= cz; }
  S = { v, c, rle, hte, H, th, X, Z, NS }; BASE.set(k, S); return S;
}
// AJUSTE en la plataforma: el perfil se centra en x sobre el pie y se busca la inclinación de las caras de unión (≤ 14°) con la que la
// huella del perfil (con su acuerdo) queda más holgada dentro del paso
export const AJUSTE = (() => {
  const B = seccionBase(0), n = 200, F = [];
  for (const lado of [-1, 1]) for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos(PI * i / n)) / 2, f = cl(x * B.NS, 0, B.NS - 1e-9), j = Math.floor(f), t = f - j, a = B.th(x), h = B.H(x) + R_FIL;
    F.push([lerp(B.X[j], B.X[j + 1], t) - lado * h * Math.sin(a), lerp(B.Z[j], B.Z[j + 1], t) + lado * h * Math.cos(a)]);
  }
  const xs = F.map(p => p[0]), dx = -(Math.min(...xs) + Math.max(...xs)) / 2;
  let best = null;
  for (let a = -14; a <= 14.001; a += 0.5) {
    const t = Math.tan(a * GR), d = F.map(p => p[1] - (p[0] + dx) * t), lo = Math.min(...d), hi = Math.max(...d), ext = (hi - lo) / 2;
    if (!best || ext < best.ext - 1e-7) best = { a, t, ext, dz: -(hi + lo) / 2 };
  }
  const W = PASO_ANG / 2 * (R_PIE + Y_PLAT) - HOLG;
  return { dx, dz: best.dz, ang: best.a * GR, t: best.t, x0: Math.min(...xs) + dx, x1: Math.max(...xs) + dx, holgura: W - best.ext, W };
})();

// la sección colocada (apilada en xApilado, zApilado). Funciones de x (0 = borde de ataque, 1 = borde de salida, a lo largo de la línea media):
//   C(x) → [X, Z] línea media · T(x) tangente · N(x) normal (hacia la succión, +z) · H(x) medio espesor · P(x, lado, d = H) punto a la
//   distancia d de la línea media (lado = +1 succión, −1 presión)
const SEC = new Map();
export function seccion(v) {
  const k = Math.round(cl(v) * 4000); let S = SEC.get(k); if (S) return S;
  const B = seccionBase(v), { dx, dz } = AJUSTE;
  const C = x => { const f = cl(x) * B.NS, i = Math.min(B.NS - 1, Math.floor(f)), t = f - i; return [lerp(B.X[i], B.X[i + 1], t) + dx, lerp(B.Z[i], B.Z[i + 1], t) + dz]; };
  const T = x => { const a = B.th(cl(x)); return [Math.cos(a), Math.sin(a)]; };
  const Nn = x => { const a = B.th(cl(x)); return [-Math.sin(a), Math.cos(a)]; };
  const P = (x, lado, d) => { const [px, pz] = C(x), [nx, nz] = Nn(x), h = d ?? B.H(x); return [px + lado * h * nx, pz + lado * h * nz]; };
  S = { v: B.v, c: B.c, rle: B.rle, hte: B.hte, H: B.H, th: B.th, C, T, N: Nn, P, y: Y_PLAT + B.v * SPAN };
  SEC.set(k, S); return S;
}

// el contorno de la sección: puntos { X, Z, x, lado, f } desde el borde de salida (f = ángulo en su redondeo), por la cara de presión hasta el
// borde de ataque y de vuelta por la de succión. np puntos por cara (espaciado coseno: más juntos en los bordes), nc en cada medio redondeo.
function lazo(S, np, nc) {
  const L = [], xs = []; for (let i = 0; i <= np; i++) xs.push((1 - Math.cos(PI * i / np)) / 2);
  const [cx, cz] = S.C(1), [tx, tz] = S.T(1), [nx, nz] = S.N(1), h = S.hte;
  const cap = (f, lado) => ({ X: cx + h * (Math.cos(f) * tx + lado * Math.sin(f) * nx), Z: cz + h * (Math.cos(f) * tz + lado * Math.sin(f) * nz), x: 1, lado, f });
  for (let j = 0; j < nc; j++) L.push(cap(j / nc * PI / 2, -1));
  for (let i = np; i >= 1; i--) { const [X, Z] = S.P(xs[i], -1); L.push({ X, Z, x: xs[i], lado: -1, f: null }); }
  { const [X, Z] = S.C(0); L.push({ X, Z, x: 0, lado: 0, f: null }); }
  for (let i = 1; i <= np; i++) { const [X, Z] = S.P(xs[i], 1); L.push({ X, Z, x: xs[i], lado: 1, f: null }); }
  for (let j = nc - 1; j >= 1; j--) L.push(cap(j / nc * PI / 2, 1));
  return L;
}
// normal 2D hacia fuera de cada punto de un contorno cerrado [[a, b]] (o de objetos { X, Z })
function normales2(L) {
  const g = p => (Array.isArray(p) ? p : [p.X, p.Z]), n = L.length; let A = 0;
  for (let i = 0; i < n; i++) { const p = g(L[i]), q = g(L[(i + 1) % n]); A += p[0] * q[1] - q[0] * p[1]; }
  const s = A > 0 ? 1 : -1;
  return L.map((_, i) => { const a = g(L[(i - 1 + n) % n]), b = g(L[(i + 1) % n]), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [s * dz / l, -s * dx / l]; });
}

// recorrido por la piel desde el borde de ataque (para la coordenada s de uv1 y para situar los agujeros)
const ARCO = new Map();
function tablaArco(v, lado) {
  const S = seccion(v), k = Math.round(S.v * 4000) * 2 + (lado > 0 ? 1 : 0); let T = ARCO.get(k); if (T) return T;
  const n = 400, X = new Float64Array(n + 1), L = new Float64Array(n + 1); let p = S.P(0, lado);
  for (let i = 1; i <= n; i++) { const x = (1 - Math.cos(PI * i / n)) / 2, q = S.P(x, lado); X[i] = x; L[i] = L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
  T = { X, L, n, lado: L[n], tot: L[n] + S.hte * PI / 2 }; ARCO.set(k, T); return T;
}
function busca(A, val) { let lo = 0, hi = A.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] <= val) lo = m; else hi = m; } return lo; }
const arcoDeX = (T, x) => { const i = busca(T.X, x), t = (x - T.X[i]) / ((T.X[i + 1] - T.X[i]) || 1); return lerp(T.L[i], T.L[i + 1], cl(t)); };
const xDeArco = (T, d) => { if (d >= T.lado) return 1; const i = busca(T.L, d), t = (d - T.L[i]) / ((T.L[i + 1] - T.L[i]) || 1); return lerp(T.X[i], T.X[i + 1], cl(t)); };
// s (uv1) de un punto del contorno
function sDe(p, v) {
  if (p.lado === 0) return 0.5;
  const T = tablaArco(v, p.lado), a = p.f === null ? arcoDeX(T, p.x) : T.lado + seccion(v).hte * (PI / 2 - p.f);
  return 0.5 + p.lado * 0.5 * a / T.tot;
}
// punto de la piel a d metros del borde de ataque (d > 0 por la succión, d < 0 por la presión) a la altura v: { x, lado, s, t, X, Z, n: normal 2D }
export function sitioPiel(d, v) {
  const lado = d >= 0 ? 1 : -1, T = tablaArco(v, lado), S = seccion(v), x = xDeArco(T, Math.abs(d));
  const [X, Z] = S.P(x, lado), e = 2e-4, a = S.P(Math.max(0, x - e), lado), b = S.P(Math.min(1, x + e), lado);
  let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  let nx = tz, nz = -tx; const c = S.C(x); if ((X - c[0]) * nx + (Z - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
  if (x < 1e-4) { const [ux, uz] = S.T(0); nx = -ux; nz = -uz; }
  return { x, lado, s: 0.5 + lado * 0.5 * Math.min(Math.abs(d), T.tot) / T.tot, t: (1 + S.v) / 2, X, Z, n: [nx, nz], tan: [tx * lado, tz * lado] };
}

// ------------------------------------------------------------------ AGUJEROS de refrigeración (por fuera). pala.js los taladra de verdad.
// Cada fila: d = distancia por la piel desde el borde de ataque (m; + succión, − presión), dia = diámetro, paso (m, a lo largo de y), v0–v1 =
// tramo de la envergadura, desfase (en pasos), inc = ángulo del taladro con la superficie, dir = hacia dónde se inclina ('radial': hacia la
// punta; 'corriente': aguas abajo, hacia el borde de salida).
export const FILAS = [
  // la «ducha» del borde de ataque (5 filas alrededor de la línea de remanso)
  ...[-0.0031, -0.00155, 0, 0.00155, 0.0031].map((d, i) => ({ tipo: 'ducha', d, dia: 0.00045, paso: 0.0029, v0: 0.05, v1: 0.95, desfase: (i % 2) * 0.5, inc: 28 * GR, dir: 'radial' })),
  // branquias de la cara de succión
  { tipo: 'succion', d: 0.0078, dia: 0.0005, paso: 0.0033, v0: 0.07, v1: 0.93, desfase: 0.25, inc: 30 * GR, dir: 'corriente' },
  // tres filas en la cara de presión
  { tipo: 'presion', d: -0.0088, dia: 0.0006, paso: 0.0031, v0: 0.06, v1: 0.94, desfase: 0, inc: 30 * GR, dir: 'corriente' },
  { tipo: 'presion', d: -0.0165, dia: 0.0006, paso: 0.0031, v0: 0.06, v1: 0.94, desfase: 0.5, inc: 30 * GR, dir: 'corriente' },
  { tipo: 'presion', d: -0.0245, dia: 0.0006, paso: 0.0031, v0: 0.06, v1: 0.94, desfase: 0, inc: 30 * GR, dir: 'corriente' },
];
// ranuras del borde de salida: el aire sale justo por el borde (expulsión por la línea media), cada ranura de «ancho» a lo largo de y,
// cada «paso»; por dentro van de x0 al borde, entre tabiques
export const RANURAS = { x0: 0.925, ancho: 0.0012, paso: 0.0023, v0: 0.05, v1: 0.95 };
// lista de agujeros: { fila, v, y, d, dia, … }
export function agujeros() {
  const out = [];
  FILAS.forEach((f, fi) => {
    const y0 = Y_PLAT + f.v0 * SPAN, y1 = Y_PLAT + f.v1 * SPAN, n = Math.floor((y1 - y0) / f.paso);
    for (let k = 0; k <= n; k++) { const y = y0 + (k + f.desfase) * f.paso; if (y > y1) continue; out.push({ fila: fi, ...f, y, v: (y - Y_PLAT) / SPAN }); }
  });
  return out;
}
export function ranuras() {
  const R = RANURAS, out = [], y0 = Y_PLAT + R.v0 * SPAN, y1 = Y_PLAT + R.v1 * SPAN;
  for (let y = y0 + R.ancho / 2; y <= y1 - R.ancho / 2; y += R.paso) out.push({ y, v: (y - Y_PLAT) / SPAN });
  return out;
}

// ------------------------------------------------------------------ constructor de mallas (con la cara de cada triángulo hacia su normal)
class Malla {
  constructor() { this.P = []; this.N = []; this.U = []; this.U1 = []; this.I = []; }
  // P, N: [x, y, z, …] (ejes del álabe, sin enrollar); U: uv; U1: uv1 o null (se calcula de y); I: índices
  add(P, N, U, U1, I) {
    const o = this.P.length / 3, nv = P.length / 3;
    for (let t = 0; t < I.length; t += 3) {
      let a = I[t], b = I[t + 1], c = I[t + 2];
      const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2];
      const vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      const nx = N[3 * a] + N[3 * b] + N[3 * c], ny = N[3 * a + 1] + N[3 * b + 1] + N[3 * c + 1], nz = N[3 * a + 2] + N[3 * b + 2] + N[3 * c + 2];
      if (fx * nx + fy * ny + fz * nz < 0) { const k = b; b = c; c = k; }
      this.I.push(a + o, b + o, c + o);
    }
    for (let i = 0; i < nv * 3; i++) { this.P.push(P[i]); this.N.push(N[i]); }
    for (let i = 0; i < nv * 2; i++) this.U.push(U[i]);
    for (let i = 0; i < nv; i++) { if (U1) this.U1.push(U1[2 * i], U1[2 * i + 1]); else this.U1.push(0.25, (1 + (P[3 * i + 1] - Y_PLAT) / SPAN) / 2); }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(this.U1, 2));
    g.setIndex(this.I); return g;
  }
}

// puntos de una rejilla dentro de un polígono (Vector2), lejos del borde (para que las tapas grandes se puedan enrollar sin aplanarse)
function dentro(p, A) { let r = false; for (let i = 0, j = A.length - 1; i < A.length; j = i++) { const a = A[i], b = A[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) r = !r; } return r; }
function distBorde(p, A) {
  let d = Infinity;
  for (let i = 0, j = A.length - 1; i < A.length; j = i++) { const a = A[j], b = A[i], ex = b.x - a.x, ey = b.y - a.y, l2 = ex * ex + ey * ey || 1e-18, t = cl(((p.x - a.x) * ex + (p.y - a.y) * ey) / l2); d = Math.min(d, Math.hypot(p.x - a.x - t * ex, p.y - a.y - t * ey)); }
  return d;
}
function rejilla(A, paso) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of A) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const out = [];
  for (let j = 0, y = y0 + paso * 0.5; y < y1; j++, y += paso * 0.866) for (let x = x0 + paso * (j % 2 ? 1 : 0.5); x < x1; x += paso) {
    const q = new THREE.Vector2(x, y); if (dentro(q, A) && distBorde(q, A) > paso * 0.45) out.push(q);
  }
  return out;
}
// triangula un polígono (con agujeros y puntos interiores) en 2D → caras
function triangula(A, huecos = [], puntos = []) { return THREE.ShapeUtils.triangulateShape(A.map(p => p.clone()), [...huecos.map(h => h.map(p => p.clone())), ...puntos.map(p => [p.clone()])]); }

// PRISMA: polígono cerrado pts [[a, b]] extruido a lo largo de e (de e0 a e1) con las aristas redondeadas (radio rb, nb pasos).
// map(a, b, e) → [x, y, z] tiene que ser lineal (una permutación de ejes): sirve también para las normales. paso > 0: tapas con rejilla.
function prisma(B, pts0, e0, e1, rb, nb, map, paso = 0) {
  // con «paso», los lados largos se parten (para enrollarlos sin cuerdas) y las tapas se hacen con anillos concéntricos (polígono convexo)
  const pts = []; for (let i = 0; i < pts0.length; i++) { const p = pts0[i], q = pts0[(i + 1) % pts0.length], k = paso > 0 ? Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / paso)) : 1; for (let j = 0; j < k; j++) pts.push([lerp(p[0], q[0], j / k), lerp(p[1], q[1], j / k)]); }
  const n = pts.length; let A = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
  const sg = A > 0 ? 1 : -1, en = [];
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; en.push([sg * dy / l, -sg * dx / l]); }
  const vn = [], mi = [];
  for (let i = 0; i < n; i++) { const a = en[(i - 1 + n) % n], b = en[i]; let x = a[0] + b[0], y = a[1] + b[1]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; vn.push([x, y]); mi.push(1 / Math.max(0.35, x * b[0] + y * b[1])); }
  const an = [];
  for (let k = 0; k <= nb; k++) { const a = k / nb * PI / 2; an.push([rb * (1 - Math.sin(a)), e0 + rb * (1 - Math.cos(a)), -Math.cos(a), Math.sin(a)]); }
  for (let k = 0; k <= nb; k++) { const a = PI / 2 + k / nb * PI / 2; an.push([rb * (1 - Math.sin(a)), e1 - rb * (1 + Math.cos(a)), -Math.cos(a), Math.sin(a)]); }
  const P = [], Nr = [], U = [], I = [], m = n + 1;
  for (const [ins, e, ce, cs] of an) {
    let s = 0;
    for (let j = 0; j <= n; j++) {
      const i = j % n; if (j > 0) s += Math.hypot(pts[i][0] - pts[j - 1][0], pts[i][1] - pts[j - 1][1]);
      P.push(...map(pts[i][0] - vn[i][0] * ins * mi[i], pts[i][1] - vn[i][1] * ins * mi[i], e)); Nr.push(...map(vn[i][0] * cs, vn[i][1] * cs, ce)); U.push(s, e);
    }
  }
  for (let r = 0; r < an.length - 1; r++) for (let j = 0; j < n; j++) { const a = r * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, b, c, b, d, c); }
  B.add(P, Nr, U, null, I);
  for (const [k, e, ne] of [[0, e0, -1], [an.length - 1, e1, 1]]) {
    const ins = an[k][0], poly = pts.map((p, i) => new THREE.Vector2(p[0] - vn[i][0] * ins * mi[i], p[1] - vn[i][1] * ins * mi[i]));
    const P2 = [], N2 = [], U2 = [], I2 = [];
    if (paso > 0) {
      // anillos concéntricos hacia el centro de áreas
      const c = poly.reduce((a, q) => a.add(q), new THREE.Vector2()).multiplyScalar(1 / poly.length);
      let R = 0; for (const q of poly) R = Math.max(R, q.distanceTo(c));
      const nr = Math.max(2, Math.ceil(R / paso));
      for (let r = 0; r < nr; r++) { const kk = 1 - r / nr; for (const q of poly) { const x = c.x + (q.x - c.x) * kk, y = c.y + (q.y - c.y) * kk; P2.push(...map(x, y, e)); N2.push(...map(0, 0, ne)); U2.push(x, y); } }
      P2.push(...map(c.x, c.y, e)); N2.push(...map(0, 0, ne)); U2.push(c.x, c.y);
      const L = poly.length, ci = nr * L;
      for (let r = 0; r < nr - 1; r++) for (let j = 0; j < L; j++) { const a = r * L + j, b = r * L + (j + 1) % L, cc = a + L, d = b + L; I2.push(a, b, cc, b, d, cc); }
      for (let j = 0; j < L; j++) I2.push((nr - 1) * L + j, (nr - 1) * L + (j + 1) % L, ci);
    } else {
      const tri = triangula(poly);
      for (const q of poly) { P2.push(...map(q.x, q.y, e)); N2.push(...map(0, 0, ne)); U2.push(q.x, q.y); }
      for (const t of tri) I2.push(t[0], t[1], t[2]);
    }
    B.add(P2, N2, U2, null, I2);
  }
}
// polígono con las esquinas redondeadas (radio ≈ d) a partir de sus vértices
const redondo = (V, d, nb) => contorno(V.map((p, i) => [p, V[(i + 1) % V.length]]), d, nb);

// ------------------------------------------------------------------ el PIE en abeto (medio perfil, z ≥ 0, de abajo arriba) y el cuello
function perfilPie() {
  const P = [[0.0030, 0]]; let z = 0.0030, y = 0;
  for (let i = 0; i < 4; i++) {
    const a = 0.0050 + i * 0.0016;                    // punta del lóbulo
    y += a - z; P.push([a, y]); y += 0.0006; P.push([a, y]);
    const nk = i < 3 ? a - 0.0014 : 0.0062;            // cuello del lóbulo (el último, el cuello de la pala)
    y += (a - nk) * 1.07; P.push([nk, y]);
    if (i < 3) { y += 0.0005; P.push([nk, y]); }
    z = nk;
  }
  P.push([0.0062, 0.0372], [0.0071, 0.0402], [0.0078, Y_PLAT - E_PLAT + 0.0004]);
  return P;
}
const PIE = perfilPie();

// ------------------------------------------------------------------ ENROLLAR: de las coordenadas planas (z = arco a ese radio) al cilindro
export function enrollar(x, y, z) { const r = R_PIE + y, f = z / r; return [x, r * Math.cos(f) - R_PIE, r * Math.sin(f)]; }
function enrollarGeo(g) {
  const P = g.attributes.position, Nn = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), z = P.getZ(i), r = R_PIE + y, f = z / r, c = Math.cos(f), s = Math.sin(f);
    P.setXYZ(i, P.getX(i), r * c - R_PIE, r * s);
    // normal: inversa traspuesta de la jacobiana (n' = (ny + f·nz)·e_r + nz·e_φ)
    const ny = Nn.getY(i), nz = Nn.getZ(i), a = ny + f * nz, b = nz, ry = a * c - b * s, rz = a * s + b * c, nx = Nn.getX(i), l = Math.hypot(nx, ry, rz) || 1;
    Nn.setXYZ(i, nx / l, ry / l, rz / l);
  }
  P.needsUpdate = true; Nn.needsUpdate = true;
}

// ------------------------------------------------------------------ GEOMETRÍA
const DET = {
  alto: { np: 76, nc: 8, nk: 44, nf: 6, nb: 3, rb: 3, cr: 8, paso: 0.0015, npb: 52 },
  medio: { np: 34, nc: 4, nk: 18, nf: 3, nb: 2, rb: 2, cr: 4, paso: 0.0035, npb: 22 },
  bajo: { np: 13, nc: 2, nk: 7, nf: 2, nb: 1, rb: 1, cr: 2, paso: 0.0090, npb: 8 },
};
// contorno del bolsillo de la punta: la piel de la punta metida RIM_W hacia dentro hasta donde el perfil es bastante grueso, y cerrado
// detrás con un semicírculo
function bolsillo(S, np) {
  let xb = 0.97; while (xb > 0.5 && S.H(xb) < RIM_W + 0.00045) xb -= 0.002;
  const xs = []; for (let i = 0; i <= np; i++) xs.push(xb * (1 - Math.cos(PI * i / np)) / 2);
  const dentroDe = (x, lado) => {
    const p = S.P(x, lado); let nx, nz;
    if (x < 1e-6) { const [tx, tz] = S.T(0); nx = -tx; nz = -tz; }
    else {
      const e = 1e-4, a = S.P(Math.max(0, x - e), lado), b = S.P(Math.min(1, x + e), lado); let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
      nx = -tz; nz = tx; const c = S.C(x); if ((p[0] - c[0]) * nx + (p[1] - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
    }
    return [p[0] - RIM_W * nx, p[1] - RIM_W * nz];
  };
  const out = [];
  for (let i = np; i >= 1; i--) out.push(dentroDe(xs[i], -1));
  out.push(dentroDe(0, 0));
  for (let i = 1; i <= np; i++) out.push(dentroDe(xs[i], 1));
  const a = out[out.length - 1], b = out[0], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, [tx, tz] = S.T(xb);
  const ex = (a[0] - m[0]) / (r || 1), ez = (a[1] - m[1]) / (r || 1), nc = 2 * Math.max(1, Math.round(np / 16));
  for (let j = 1; j < nc; j++) { const f = PI / 2 - j / nc * PI; out.push([m[0] + r * (Math.sin(f) * ex + Math.cos(f) * tx), m[1] + r * (Math.sin(f) * ez + Math.cos(f) * tz)]); }
  return out;
}

// la piel: estaciones [y, desplazamiento hacia fuera] (acuerdo abajo, bisel arriba) y, en cada una, el contorno de la sección
export function desplazamiento(y) {
  if (y <= Y_PLAT) return R_FIL;
  if (y < Y_PLAT + R_FIL) { const h = y - Y_PLAT; return R_FIL - Math.sqrt(Math.max(0, R_FIL * R_FIL - (R_FIL - h) * (R_FIL - h))); }
  const y1 = Y_PUNTA - BIS; if (y <= y1) return 0;
  const k = cl((y - y1) / BIS); return -BIS * (1 - Math.sqrt(1 - k * k));
}
function filasPiel(d, extra = []) {
  const st = [[Y_PLAT - 0.0010, R_FIL]];
  for (let k = 0; k <= d.nf; k++) { const a = k / d.nf * PI / 2; st.push([Y_PLAT + R_FIL * (1 - Math.cos(a)), R_FIL * (1 - Math.sin(a))]); }
  const y0 = Y_PLAT + R_FIL, y1 = Y_PUNTA - BIS;
  for (let k = 1; k <= d.nk; k++) { const t = k / d.nk; st.push([lerp(y0, y1, t * t * 0.15 + t * 0.85), 0]); }
  for (let k = 1; k <= d.nb; k++) { const a = k / d.nb * PI / 2; st.push([y1 + BIS * Math.sin(a), -BIS * (1 - Math.cos(a))]); }
  for (const y of extra) if (y > Y_PLAT - 0.001 && y < Y_PUNTA && !st.some(q => Math.abs(q[0] - y) < 2e-5)) st.push([y, desplazamiento(y)]);
  st.sort((a, b) => a[0] - b[0]);
  return st.map(([y, off]) => {
    const v = cl((y - Y_PLAT) / SPAN), S = seccion(v), L = lazo(S, d.np, d.nc), Nn = normales2(L);
    return { y, v, off, pts: L.map((p, i) => ({ X: p.X + Nn[i][0] * off, Z: p.Z + Nn[i][1] * off, s: sDe(p, v), n: Nn[i], x: p.x, lado: p.lado, f: p.f })) };
  });
}
// malla de la piel: columnas c0..c1 del contorno (0 = borde de salida, por la presión, … , m = otra vez el borde de salida) y las filas con
// y ∈ [ya, yb]. Las normales salen siempre del contorno entero (así las dos mitades casan con la pieza entera).
function mallaPiel(filas, c0, c1, ya = -1, yb = 1) {
  const m = filas[0].pts.length, cols = m + 1, P = [], U = [], U1 = [], I = [];
  for (const f of filas) {
    let a = 0;
    for (let j = 0; j <= m; j++) {
      const p = f.pts[j % m]; if (j > 0) { const q = f.pts[j - 1]; a += Math.hypot(p.X - q.X, p.Z - q.Z); }
      P.push(p.X, f.y, p.Z); U.push(a, f.y); U1.push(j === m ? 1 : p.s, (1 + (f.y - Y_PLAT) / SPAN) / 2);
    }
  }
  for (let r = 0; r < filas.length - 1; r++) for (let j = 0; j < m; j++) { const a = r * cols + j, b = a + 1, c = a + cols, e = c + 1; I.push(a, c, b, b, c, e); }
  // normales suaves (y la costura del borde de salida soldada), hacia fuera
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const Nn = g.attributes.normal, rm = Math.floor(filas.length / 2), jm = Math.floor(m / 2), ref = filas[rm].pts[jm].n;
  const flip = Nn.getX(rm * cols + jm) * ref[0] + Nn.getZ(rm * cols + jm) * ref[1] < 0 ? -1 : 1;
  const NA = Array.from(Nn.array).map(v => v * flip);
  for (let r = 0; r < filas.length; r++) {
    const a = 3 * r * cols, b = 3 * (r * cols + m); for (let k = 0; k < 3; k++) { const s = NA[a + k] + NA[b + k]; NA[a + k] = NA[b + k] = s; }
    const l = Math.hypot(NA[a], NA[a + 1], NA[a + 2]) || 1; for (let k = 0; k < 3; k++) { NA[a + k] /= l; NA[b + k] /= l; }
  }
  const filasOk = filas.map((f, r) => (f.y >= ya - 1e-7 && f.y <= yb + 1e-7 ? r : -1)).filter(r => r >= 0), nc = c1 - c0 + 1;
  const o = { P: [], N: [], U: [], U1: [], I: [] };
  for (const r of filasOk) for (let j = c0; j <= c1; j++) { const i = r * cols + j; o.P.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); o.N.push(NA[3 * i], NA[3 * i + 1], NA[3 * i + 2]); o.U.push(U[2 * i], U[2 * i + 1]); o.U1.push(U1[2 * i], U1[2 * i + 1]); }
  for (let k = 0; k < filasOk.length - 1; k++) for (let j = 0; j < nc - 1; j++) { const a = k * nc + j, b = a + 1, c = a + nc, e = c + 1; o.I.push(a, c, b, b, c, e); }
  return o;
}
// LA PIEL DE UNA CARA (para cortar el álabe por la línea media): lado = −1 presión, +1 succión; de la altura ya a yb (con estaciones justo
// ahí). Va del borde de salida al de ataque (presión) o del de ataque al de salida (succión), con las normales de la pieza entera, enrollada.
// plano = true: sin enrollar (un álabe suelto: cortes horizontales planos)
export function pielLado(lado, detalle = 'alto', ya = -1, yb = 1, plano = false) {
  const d = DET[detalle] || DET.alto, filas = filasPiel(d, [ya, yb]), m = filas[0].pts.length, iLE = d.nc + d.np;
  const o = mallaPiel(filas, lado < 0 ? 0 : iLE, lado < 0 ? iLE : m, ya, yb), B = new Malla();
  B.add(o.P, o.N, o.U, o.U1, o.I); const g = B.geo(); if (!plano) enrollarGeo(g); return g;
}
// una fila de la piel de una cara a la altura y (la de arriba: el canto con bisel de la punta): [[X, Z], …] del borde de ataque al de salida
// (sin enrollar), con los mismos puntos que pielLado
export function bordeEn(lado, y = Y_PUNTA, detalle = 'alto') {
  const d = DET[detalle] || DET.alto, f = filasPiel(d, [y]).find(q => Math.abs(q.y - y) < 2.5e-5), iLE = d.nc + d.np, m = f.pts.length, o = [];
  if (lado < 0) for (let j = iLE; j >= 0; j--) o.push([f.pts[j].X, f.pts[j].Z]); else for (let j = iLE; j <= m; j++) { const p = f.pts[j % m]; o.push([p.X, p.Z]); }
  return o;
}
export const bordePunta = (lado, detalle = 'alto') => bordeEn(lado, Y_PUNTA, detalle);
// contorno del bolsillo de la punta [[X, Z], …] (sin enrollar), por si alguien lo necesita
export const bolsilloPunta = (detalle = 'alto') => bolsillo(seccion(1), (DET[detalle] || DET.alto).npb);

function piel(B, BP, d) {
  const filas = filasPiel(d), m = filas[0].pts.length, o = mallaPiel(filas, 0, m);
  B.add(o.P, o.N, o.U, o.U1, o.I);
  // PUNTA: cara de arriba del reborde (del contorno con bisel al bolsillo), pared del bolsillo y su fondo
  const top = filas[filas.length - 1], S1 = seccion(1), bol = bolsillo(S1, d.npb);
  const ext = top.pts.map(p => new THREE.Vector2(p.X, p.Z)), hue = bol.map(p => new THREE.Vector2(p[0], p[1]));
  {
    const tri = triangula(ext, [hue]), todos = [...ext, ...hue], P2 = [], N2 = [], U2 = [], I2 = [];
    for (const q of todos) { P2.push(q.x, Y_PUNTA, q.y); N2.push(0, 1, 0); U2.push(q.x, q.y); }
    for (const t of tri) I2.push(t[0], t[1], t[2]);
    BP.add(P2, N2, U2, todos.map(() => [0.5, 1]).flat(), I2);
  }
  {
    const nb = normales2(bol), n = bol.length, P2 = [], N2 = [], U2 = [], I2 = []; let a = 0;
    for (const [y, k] of [[Y_PUNTA, 0], [Y_PUNTA - RIM_H, 1]]) {
      a = 0;
      for (let j = 0; j <= n; j++) { const i = j % n; if (j) a += Math.hypot(bol[i][0] - bol[j - 1][0], bol[i][1] - bol[j - 1][1]); P2.push(bol[i][0], y, bol[i][1]); N2.push(-nb[i][0], 0, -nb[i][1]); U2.push(a, y); }
    }
    for (let j = 0; j < n; j++) { const a0 = j, b0 = j + 1, c0 = j + n + 1, d0 = c0 + 1; I2.push(a0, b0, c0, b0, d0, c0); }
    BP.add(P2, N2, U2, P2.map(() => 0).slice(0, (P2.length / 3) * 2).map((_, i) => (i % 2 ? 1 : 0.5)), I2);
    const tri = triangula(hue), P3 = [], N3 = [], U3 = [], I3 = [];
    for (const q of hue) { P3.push(q.x, Y_PUNTA - RIM_H, q.y); N3.push(0, 1, 0); U3.push(q.x, q.y); }
    for (const t of tri) I3.push(t[0], t[1], t[2]);
    BP.add(P3, N3, U3, hue.map(() => [0.5, 1]).flat(), I3);
  }
}

// plataforma (paralelogramo con las caras de unión inclinadas), faldones, alas de sellado, cuello y pie
const PLAT = (() => {
  const { x0, x1, t, W } = AJUSTE, X0 = x0 - 0.0026, X1 = x1 + 0.0026;
  return { X0, X1, t, W, zc: x => x * t };
})();
function bajos(BPl, B, d) {
  const { X0, X1, t, W, zc } = PLAT;
  // plataforma: la cara de arriba (grupo 2) aparte del resto (grupo 3)
  const esq = redondo([[X0, zc(X0) - W], [X1, zc(X1) - W], [X1, zc(X1) + W], [X0, zc(X0) + W]], 0.0008, d.cr);
  const tmp = new Malla(); prisma(tmp, esq, Y_PLAT - E_PLAT, Y_PLAT, 0.00035, d.rb, (a, b, e) => [a, e, b], d.paso);
  // separa la tapa de arriba (normal +y exacta) del resto
  {
    const g = tmp, arriba = { P: [], N: [], U: [], I: [] }, resto = { P: [], N: [], U: [], I: [] }, mapa = [new Map(), new Map()];
    for (let k = 0; k < g.I.length; k += 3) {
      const tri = [g.I[k], g.I[k + 1], g.I[k + 2]], top = tri.every(i => g.N[3 * i + 1] > 0.9999 && Math.abs(g.P[3 * i + 1] - Y_PLAT) < 1e-7);
      const D = top ? arriba : resto, M = mapa[top ? 0 : 1];
      for (const i of tri) {
        if (!M.has(i)) { M.set(i, D.P.length / 3); D.P.push(g.P[3 * i], g.P[3 * i + 1], g.P[3 * i + 2]); D.N.push(g.N[3 * i], g.N[3 * i + 1], g.N[3 * i + 2]); D.U.push(g.U[2 * i], g.U[2 * i + 1]); }
        D.I.push(M.get(i));
      }
    }
    BPl.add(arriba.P, arriba.N, arriba.U, null, arriba.I); B.add(resto.P, resto.N, resto.U, null, resto.I);
  }
  // pie y cuello (abeto simétrico), a lo largo de x
  const XR0 = X0 + 0.0007, XR1 = X1 - 0.0007, medio = PIE;
  const perfil = [...medio, ...medio.slice().reverse().map(([z, y]) => [-z, y])];
  prisma(B, redondo(perfil, 0.00045, d.cr), XR0, XR1, 0.0004, d.rb, (a, b, e) => [e, b, a]);
  // faldones (placas bajo los bordes de delante y de detrás de la plataforma, hasta las alas)
  for (const [xa, xb, ya] of [[XR0 - 0.00025, XR0 + 0.0016, Y_ALA], [XR1 - 0.0016, XR1 + 0.00025, Y_ALA2]]) {
    const xm = (xa + xb) / 2, z0 = zc(xm) - W + 0.0004, z1 = zc(xm) + W - 0.0004, yb = Y_PLAT - E_PLAT + 0.0003;
    prisma(B, redondo([[z0, ya - 0.0004], [z1, ya - 0.0004], [z1, yb], [z0, yb]], 0.0006, d.cr), xa, xb, 0.0003, d.rb, (a, b, e) => [e, b, a]);
  }
  // alas de sellado (labios que salen hacia delante y hacia atrás)
  for (const [xa, xb, ya] of [[XR0 - 0.0042, XR0 + 0.0010, Y_ALA], [XR1 - 0.0010, XR1 + 0.0038, Y_ALA2]]) {
    const q = [[xa, zc(xa) - W + 0.0003], [xb, zc(xb) - W + 0.0003], [xb, zc(xb) + W - 0.0003], [xa, zc(xa) + W - 0.0003]];
    prisma(B, redondo(q, 0.0006, d.cr), ya - 0.0007, ya + 0.0007, 0.00045, d.rb, (a, b, e) => [a, e, b], d.paso * 1.5);
  }
}

const CACHE = {};
// o.plano = true: sin enrollar en el cilindro (para un álabe suelto en un estudio; las cotas son las mismas)
export function alabeGeo(detalle = 'alto', o = {}) {
  const d = DET[detalle] || DET.alto, k = detalle + (o.plano ? '_plano' : '');
  if (!CACHE[k]) {
    const piezas = [new Malla(), new Malla(), new Malla(), new Malla()];
    piel(piezas[0], piezas[1], d);
    bajos(piezas[2], piezas[3], d);
    const g = mergeGeometries(piezas.map(p => p.geo()), true);
    if (!o.plano) enrollarGeo(g);
    g.computeBoundingBox(); g.computeBoundingSphere();
    g.userData = { detalle, triangulos: g.index.count / 3 };
    CACHE[k] = g;
  }
  return CACHE[k].clone();
}

// ------------------------------------------------------------------ medidas para las otras piezas
export const ALABE = {
  n: N, rPie: R_PIE, rPlataforma: R_PIE + Y_PLAT, rPunta: R_PIE + Y_PUNTA, yPlataforma: Y_PLAT, yPunta: Y_PUNTA,
  cuerda: 0.038, cuerdaRaiz: 0.0396, cuerdaPunta: 0.0362, envergadura: SPAN, paso: PASO_ANG * (R_PIE + Y_PLAT), pasoPunta: PASO_ANG * (R_PIE + Y_PUNTA), pasoAng: PASO_ANG,
  xApilado: AJUSTE.dx, zApilado: AJUSTE.dz, inclinacion: AJUSTE.ang, xPlataforma: [PLAT.X0, PLAT.X1], espesorPlataforma: E_PLAT, acuerdo: R_FIL,
  alturaPie: 0.0233, yAlas: [Y_ALA, Y_ALA2], bisel: BIS, perfilPie: PIE.map(p => p.slice()), reborde: { ancho: RIM_W, hondo: RIM_H },
  matriz(i, m = new THREE.Matrix4()) { return m.makeRotationX(i * PASO_ANG).multiply(new THREE.Matrix4().makeTranslation(0, R_PIE, 0)); },
};

// ------------------------------------------------------------------ MATERIALES
let TX = null;
function texturas() {
  if (TX) return TX; TX = {};
  // grano de fundición y chorreado (uv en metros: una baldosa = 4 mm) y variación lenta de la rugosidad (baldosa = 30 mm)
  { const n = ruido(256, 256, 1.6, 3, 7); TX.grano = normalMap(blur(n, 256, 256, 1), 256, 256, 1.6); TX.grano.repeat.set(250, 250); }
  { const n = ruido(256, 256, 2.2, 3, 9); TX.granoCer = normalMap(n, 256, 256, 2.4); TX.granoCer.repeat.set(400, 400); }
  {
    const w = 256, n = ruido(w, w, 24, 4, 11), f = ruido(w, w, 3, 2, 13), c = document.createElement('canvas'); c.width = c.height = w;
    const g = c.getContext('2d'), im = g.createImageData(w, w);
    for (let i = 0; i < w * w; i++) { const r = 0.86 + 0.16 * n[i] + 0.08 * (f[i] - 0.5); im.data[4 * i] = im.data[4 * i + 2] = 255; im.data[4 * i + 1] = cl(r) * 255; im.data[4 * i + 3] = 255; }
    g.putImageData(im, 0, 0); TX.rug = new THREE.CanvasTexture(c); TX.rug.wrapS = TX.rug.wrapT = THREE.RepeatWrapping; TX.rug.repeat.set(33, 33);
  }
  // PIEL (uv1): los agujeros pintados (oscuros, con el lado de dentro algo más claro) y un velo muy suave
  const H = Y_PUNTA - Y_PLAT, Ws = 2048, Ht = 2048;
  {
    const c = document.createElement('canvas'); c.width = Ws; c.height = Ht; const g = c.getContext('2d');
    const nv = ruido(256, 256, 30, 3, 17), im = g.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = (0.955 + 0.045 * nv[i]) * 255; im.data[4 * i] = v; im.data[4 * i + 1] = v; im.data[4 * i + 2] = v; im.data[4 * i + 3] = 255; }
    const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 256; cv2.getContext('2d').putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(cv2, 0, 0, Ws, Ht);
    for (const a of agujeros()) {
      const lado = a.d >= 0 ? 1 : -1, T = tablaArco(a.v, lado), ds = 0.5 / T.tot, dt = 0.5 / H, el = 1 / Math.sin(a.inc);
      const s = 0.5 + 0.5 * a.d / T.tot, t = (1 + a.v) / 2, rs = a.dia / 2 * ds * Ws * (a.dir === 'corriente' ? el : 1), rt = a.dia / 2 * dt * Ht * (a.dir === 'radial' ? el : 1);
      const cx = s * Ws, cy = (1 - t) * Ht, R = Math.max(rs, rt);
      g.save(); g.translate(cx, cy); g.scale(rs / R, rt / R);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.18);
      gr.addColorStop(0, 'rgb(26,26,26)'); gr.addColorStop(0.62, 'rgb(34,34,34)'); gr.addColorStop(0.84, 'rgb(92,92,92)'); gr.addColorStop(1, 'rgba(150,150,150,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 1.18, 0, 2 * PI); g.fill(); g.restore();
    }
    // ranuras del borde de salida: rendijas oscuras justo en el borde (en la vuelta del redondeo, a los dos lados de s = 0 / 1)
    for (const r of ranuras()) {
      const t = (1 + r.v) / 2, hh = RANURAS.ancho / 2 * 0.5 / H * Ht, y0 = (1 - t) * Ht, S = seccion(r.v), T = tablaArco(r.v, -1), ds = (S.hte * 0.9) * 0.5 / T.tot * Ws;
      for (const x of [0, Ws]) { const gr = g.createLinearGradient(x, 0, x === 0 ? ds : Ws - ds, 0); gr.addColorStop(0, 'rgb(12,12,12)'); gr.addColorStop(0.7, 'rgb(40,40,40)'); gr.addColorStop(1, 'rgba(120,120,120,0)');
        g.fillStyle = gr; g.fillRect(x === 0 ? 0 : Ws - ds, y0 - hh, ds, 2 * hh); }
    }
    TX.piel = new THREE.CanvasTexture(c); TX.piel.channel = 1; TX.piel.colorSpace = THREE.SRGBColorSpace; TX.piel.anisotropy = 8;
  }
  // CALOR (uv1): más en el borde de ataque y en el de salida, máximo hacia el 60 % de la altura, más frío detrás de cada fila de agujeros y
  // nada en el pie
  {
    const w = 512, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
    const nz = ruido(128, 128, 14, 3, 23), filasS = FILAS.map(f => ({ ...f, s: 0.5 + 0.5 * f.d / tablaArco(0.5, f.d >= 0 ? 1 : -1).tot }));
    for (let j = 0; j < h; j++) {
      const t = 1 - (j + 0.5) / h, v = 2 * t - 1;
      for (let i = 0; i < w; i++) {
        const s = (i + 0.5) / w; let k;
        if (v < 0) k = 0.42 * sm(v, -0.14, 0);
        else {
          const rad = 0.62 + 0.38 * Math.sin(PI * Math.min(1, v / 1.15 + 0.06)), le = Math.exp(-(((s - 0.5) / 0.045) ** 2)), te = Math.exp(-((Math.min(s, 1 - s) / 0.035) ** 2));
          let film = 0;
          for (const f of filasS) { if (f.tipo === 'ducha') continue; const down = f.d < 0 ? f.s - s : s - f.s; if (down > 0) film += 0.28 * Math.exp(-down / 0.06) * sm(down, 0, 0.01); }
          k = rad * (0.62 + 0.32 * le + 0.20 * te) * (1 - Math.min(0.45, film)) * (1 - 0.35 * (1 - sm(v, 0, 0.08))) * (1 - 0.25 * sm(v, 0.94, 1));
        }
        k *= 0.88 + 0.24 * nz[((j >> 2) & 127) * 128 + ((i >> 2) & 127)];
        const q = 4 * (j * w + i); im.data[q] = im.data[q + 1] = im.data[q + 2] = cl(k) * 255; im.data[q + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0); TX.calor = new THREE.CanvasTexture(c); TX.calor.channel = 1;
  }
  return TX;
}
// color del calor: cuerpo negro a ≈ 1.000 °C (naranja rojizo apagado)
const CALOR = new THREE.Color(1.0, 0.30, 0.06).convertSRGBToLinear();
export function materialesAlabe() {
  const T = texturas(), k = v => new THREE.Vector2(v, v);
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9b5ae, metalness: 1, roughness: 0.38, roughnessMap: T.rug, normalMap: T.grano, normalScale: k(0.22), map: T.piel,
    emissive: CALOR, emissiveMap: T.calor, emissiveIntensity: 0 });
  const ceramica = new THREE.MeshStandardMaterial({ color: 0xe0d9cb, metalness: 0, roughness: 0.80, normalMap: T.granoCer, normalScale: k(0.35), map: T.piel,
    emissive: CALOR, emissiveMap: T.calor, emissiveIntensity: 0 });
  return {
    metal, ceramica, revestido: [ceramica, metal, ceramica, metal], desnudo: [metal, metal, metal, metal], texturas: T,
    calor(kk) { metal.emissiveIntensity = 1.6 * cl(kk); ceramica.emissiveIntensity = 1.25 * cl(kk); },
  };
}
