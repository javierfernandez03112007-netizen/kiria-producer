// ESCENARIO REALISTA del barranco para «¿Sabrías diferenciar estos tipos de camillas?» (Bomberados). three.js r170.
// Carretera de montaña de día junto a un barranco de caliza (España): dos carriles con marcas viales, arcenes, bionda de
// doble onda con postes (con un tramo doblado por el golpe del coche), pared casi vertical de ≈ 13,5 m hasta un río de
// montaña con orilla de grava y cantos, una repisa estrecha a media pared, un pozo de registro sin tapa en un apartadero
// junto al arcén, pinar y matorral, montañas de fondo y el cielo de una foto HDRI (Poly Haven, CC0). Todo en METROS.
//
//   import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
//   import { makeBarranco } from './barranco_obj.js';
//   R.prepararRenderer(renderer, { exposicion: 1 });
//   const B = await makeBarranco(R, { renderer, scene });   // pone también el HDRI, el sol (B.E.sol) y el cielo
//   scene.add(B.G);   … personas, camillas, R.autobomba() en B.autobombaSitio …   await R.listo();
//   en cada fotograma: B.set(t, cam, renderer); renderer.render(scene, cam);       (la cámara con far ≥ 3000)
//
// EJES: X a lo largo de la carretera (recta entre x = −110 y 110; más allá se curva suavemente hacia +Z). Y arriba.
//   +Z = hacia el barranco: la pared cae hacia +Z (B.normalPared = (0, 0, 1), la normal media de la pared, hacia el río).
//   Carretera: y = 0 (B.carreteraY). Eje de la calzada en z = 0; carril de la montaña z ∈ [−3,3, 0], carril del barranco
//   z ∈ [0, 3,3]; arcén del barranco hasta z = 4,35; bionda en z ≈ 4,6 (cara de la onda) con postes en z = 4,85; borde
//   de la pared en z ≈ 5,4–6,3. Cuneta de hormigón (lado montaña) en z ∈ [−4,75, −3,85] y desmonte de roca detrás.
//   Río: lámina a y = B.rioY(x) ≈ −14,2 (baja 2 mm por metro hacia −X: el agua corre hacia −X), entre z ≈ 10 y 20.
//
// ANCLAJES (THREE.Vector3 en coordenadas del mundo; G está en el origen sin girar):
//   bionda { zG, yCrestas, yCentro, y0, y1, x0, x1, postesZ, golpe, caraZ(x), apoyar(obj, pLocal, nLocal, x) }
//                               la recta de la bionda: entre x0 = −110 y x1 = 110 la cara de las crestas (lado carretera)
//                               es el plano z = zG = 4,62; crestas a y = 0,5225 y 0,6775 (centro 0,6; la onda de 0,445 a
//                               0,755). golpe {x: 1, zG ≈ 5,11, plano: [0,1, 1,9], x0: −3, x1: 5}: el tramo empujado
//                               ≈ 0,5 m hacia +Z por el coche, con la cara PLANA (z = golpe.zG) entre plano[0] y plano[1]
//                               y pliegues en las esquinas del morro; opts.golpe = false lo quita (bionda recta entera,
//                               golpe = null). caraZ(x): z de la cara en cualquier x (con golpe y curva).
//                               apoyar(obj, pL, nL, x = 1): gira obj en Y para que su normal local nL apunte a +Z y lo
//                               mueve para que su punto local pL quede en la cara: B.bionda.apoyar(C.G, C.biondaLocal,
//                               C.biondaNormal) con el coche de camillas_carretera.js (makeCoche).
//   cocheSitio {pos, rotY}      = apoyar() con el coche por defecto de makeCoche (morro hacia +X local; rotY ≈ −1,33: el
//                               coche casi de frente contra la bionda, cruzado en el carril del barranco)
//   autobombaSitio {pos, rotY}  autobomba del kit (8,5 m, morro +X) en el carril del barranco, detrás del coche
//   asfaltoHerido               sitio libre en el asfalto (carril de la montaña) para un herido tumbado a lo largo de X
//   tableroSitio                sitio libre en el asfalto para la camilla de la ambulancia con el tablero espinal
//   paredArriba                 el borde de la pared junto a la bionda (para el trípode / polipasto); cuerdaArriba: el
//                               punto 1,15 m fuera del borde por donde cuelga la cuerda (libre hasta el suelo)
//   paredAbajo                  la orilla al pie de la pared, en la vertical de la cuerda (sitio para herido + camilla
//                               de 2,2 × 0,6 a lo largo de X); normalPared (0,0,1)
//   repisa                      centro de la repisa (≈ 1,1 m de fondo × 4,4 m a lo largo de X, a y ≈ −7,2)
//   pozoBoca, pozoFondo         centro de la boca (Ø 0,8 m) y del fondo (≈ 4,6 m más abajo); pozoRadio
//   B.set(t, cam, renderer): agua (solo depende de t), sombras ajustadas a la cámara, cielo, árboles cerca/lejos y el
//                               orden de pintado (de delante a atrás salvo con la cámara junto al río). Las mallas del
//                               barranco llevan renderOrder ≥ 10: lo de la escena con renderOrder 0 se pinta antes.
//   B.luzCielo(p): fracción de cielo que ve p (0…1; en el pozo, la que entra por la boca): envMapIntensity de lo encajonado.
//   B.alturaSuelo(x, z): altura del suelo en (x, z) (la superficie de arriba: carretera, desmonte, orilla, laderas).
//   B.pozoCorte(true|false): corta la tierra delante del pozo (hacia +Z) para ver el pozo entero de lado.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const fr = x => x - Math.floor(x);
const h1 = i => fr(Math.sin(i * 127.1 + 311.7) * 43758.5453);
const h2 = (i, j) => fr(Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453);
const gauss = (x, s) => Math.exp(-(x / s) * (x / s));
function n1(x) { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return mix(h1(i), h1(i + 1), s); }
function n2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm1(x, o = 3) { let s = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < o; k++) { s += a * n1(x * f + k * 17.3); t += a; a *= 0.5; f *= 2.03; } return s / t; }
function fbm2(x, y, o = 4) { let s = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < o; k++) { s += a * n2(x * f + k * 17.3, y * f - k * 9.1); t += a; a *= 0.5; f *= 2.03; } return s / t; }
const sn2 = (x, y, o) => 2 * fbm2(x, y, o) - 1;          // −1…1
function cresta(x, y) { let s = 0, a = 0.5, f = 1; for (let k = 0; k < 4; k++) { s += a * (1 - Math.abs(2 * n2(x * f + k * 5.1, y * f + k * 3.3) - 1)) ** 2; a *= 0.5; f *= 2.1; } return s; }
const sMin = (a, b, k) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
const fx = v => (Number.isInteger(v) ? v.toFixed(1) : String(v));

// ================================================================== TRAZADO (coordenadas del pasillo: u = x, n = z − zc(u))
// u a lo largo de la carretera, n perpendicular (+n hacia el barranco). Entre u = −110 y 110, (u, n) = (x, z).
export const U_IMP = 1.0;                 // centro del golpe del coche en la bionda
export const U_CUERDA = 9.5;              // donde sube la camilla por la pared (cuerda vertical)
export const U_REP = -10.5, Y_REP = -7.2; // repisa
export const U_POZO = 20.5, N_POZO = -5.45;
const N_ASF0 = -3.85, N_ASF1 = 4.35, N_CUN = -4.75, N_POSTE = 4.85, N_ONDA = 4.62;
const ALCANCE = 420;                       // el terreno detallado llega a |u|, |n| ≤ 420; más allá, el anillo de montañas
export const zc = u => { const a = Math.abs(u) - 110; return a > 0 ? a * a / 1200 : 0; };
export const rioY = u => -14.2 + 0.002 * u;
const mundo = (u, y, n) => [u, y, n + zc(u)];

// borde de la pared (lado del barranco) y la berma de tierra entre el asfalto y el borde
export function nBorde(u) {
  let n = 5.85 + 1.0 * (fbm1(u / 11 + 3.1) - 0.5) + 0.35 * (n1(u / 3.3 + 7) - 0.5);
  n = mix(n, 5.75, gauss(u - U_CUERDA, 2.5));
  return Math.max(n, 5.4);
}
function yBerma(u, n) {
  const t = Math.max(0, n - 4.25);
  return -0.028 - t * 0.085 - 0.06 * (fbm2(u / 1.3, n / 1.3, 3) - 0.5) * sm(4.3, 4.9, n);
}
export const yBorde = u => yBerma(u, nBorde(u));
// lado de la montaña: cuneta, apartadero del pozo y desmonte (talud de roca)
const apartadero = u => sm(7, 14.5, u) * (1 - sm(26, 35, u));     // (entradas largas: el desmonte no hace caras de lado)
const hayCuneta = u => u < 10 || u > 30.5;
const nTalud = u => N_CUN - 0.15 * n1(u / 4) - 5.6 * apartadero(u);
const hTal = u => 7.5 + 6 * (fbm1(u / 23 + 11) - 0.5);
// relieve lejano (montañas): sube con la distancia al eje del río, crestas y lomas
function relieve(x, z) {
  const n = z - zc(x), dn = Math.abs(n - 15);
  let y = -14 + (dn < 220 ? 0.42 * dn : 92 + 0.2 * (dn - 220));
  const A = 18 + 0.06 * dn;
  y += A * sn2(x / 380 + 3.7, z / 380 - 1.3, 5) + 0.9 * A * cresta(x / 190 + 1.1, z / 190 - 2.3);
  return y;
}
export function yArriba(u, n) {   // altura del terreno del lado de la carretera (n ≤ nBorde)
  if (n >= N_ASF1 - 0.15) return yBerma(u, n);
  if (n > N_ASF0) return -0.09;                         // bajo el asfalto (no se ve)
  const nt = nTalud(u);
  if (n > N_CUN && hayCuneta(u)) return -0.45;          // bajo la cuneta de hormigón
  if (n > nt) return -0.04 + 0.025 * sn2(u / 1.7, n / 1.7, 3) - 0.03 * sm(nt + 0.9, nt, n);   // grava del apartadero
  const d = nt - n, H = hTal(u), pend = 1.6 + 0.4 * (n1(u / 9 + 2) - 0.5);
  const dTop = H / pend;
  let y = sMin(d * pend, H + (d - dTop) * 0.5, 0.9);
  y += 0.35 * sn2(u / 2.2, y / 1.6, 3) * sm(0.2, 1.5, d) + 0.12 * Math.sin(y * 4.1 + n1(u / 3) * 3) * sm(0.3, 1, d) * (1 - sm(dTop, dTop + 2, d));
  y += 5 * sn2(u / 40 + 4, n / 40, 3) * sm(dTop, dTop + 25, d) + 2 * cresta(u / 18, n / 18) * sm(dTop + 3, dTop + 12, d);
  const k = sm(70, 220, d);
  if (k > 0) { const [x, , z] = mundo(u, 0, n); y = mix(y, relieve(x, z), k); }
  return y;
}
// pared: labio redondeado arriba, inclinación media, estratos horizontales, diaclasas, repisa
const ESTR = (() => {   // estratos (bancos de caliza): límites absolutos en y, de arriba abajo
  const L = []; let y = 0.4, k = 0;
  while (y > -17) {
    const t = 0.32 + 1.05 * Math.pow(h1(k * 7.31 + 2), 1.6);
    // bancos finos de marga (más blandos): se erosionan hacia dentro y dejan viseras encima
    const blando = k > 0 && t < 0.6 && h1(k * 9.7 + 4) < 0.6;
    const off = blando ? -0.17 - 0.22 * h1(k * 3.1 + 1) : 0.2 * (2 * h1(k * 3.1 + 1) - 1);
    L.push({ y0: y - t, y1: y, off, blando, sep: 1.4 + 3.4 * h1(k * 11.3 + 5), tono: (0.88 + 0.22 * h1(k * 5.7 + 3)) * (blando ? 0.9 : 1), k }); y -= t; k++;
  }
  return L;
})();
// los estratos no son rectas: se ondulan y buzan un poco (no en la repisa, que va a una altura fija)
const alabeo = u => (0.3 * (2 * fbm1(u / 26 + 4.2) - 1) + 0.0035 * u) * (1 - gauss(u - U_REP, 6));
const estrato = y => { for (const e of ESTR) if (y >= e.y0) return e; return ESTR[ESTR.length - 1]; };
const inclina = u => mix(0.045 + 0.05 * (2 * fbm1(u / 37 + 1) - 1), -0.04, gauss(u - U_CUERDA, 3.2));
const calma = u => 1 - 0.8 * gauss(u - U_CUERDA, 2.4);
const repisaW = u => sm(U_REP - 3.3, U_REP - 2.1, u) * (1 - sm(U_REP + 2.1, U_REP + 3.3, u));
const R_LABIO = 0.55;
// devuelve n de la cara de roca a la altura y, y de paso el «hueco» (0…1, grietas y juntas) y el estrato
function cara(u, y, info) {
  const yE = yBorde(u), nE = nBorde(u), d = yE - y;
  if (d <= R_LABIO) {
    const q = 1 - d / R_LABIO;
    if (info) { info.hueco = 0; info.e = ESTR[0]; }
    return nE + R_LABIO * Math.cbrt(Math.max(0, 1 - q * q * q)) + 0.05 * sn2(u / 0.9, d, 2) * (d / R_LABIO);
  }
  const k = sm(R_LABIO, R_LABIO + 0.7, d) * calma(u);
  let n = nE + R_LABIO + inclina(u) * (d - R_LABIO);
  const yw = y + alabeo(u), e = estrato(yw);
  // ondulación grande (contrafuertes y entrantes) y la de cada estrato
  let dsp = 0.85 * sn2(u / 14 + 7, y / 10 - 2, 3) + 0.3 * sn2(u / 4.5, y / 3.5 + 9, 2);
  dsp += e.off + 0.14 * (2 * n1(u / 6 + e.k * 5.3) - 1);
  // diaclasas (juntas verticales) del estrato: surco y bloques con salientes distintos
  const s = e.sep, m = Math.floor(u / s);
  let dj = 9, bm = m;
  for (let q = m - 1; q <= m + 1; q++) { const pj = (q + 0.5 + 0.6 * (h1(e.k * 17.1 + q * 1.37) - 0.5)) * s; const dd = Math.abs(u - pj); if (dd < dj) { dj = dd; bm = u < pj ? q - 1 : q; } }
  const surco = (1 - Math.min(dj / 0.16, 1)) ** 2;
  dsp += 0.13 * (2 * h2(e.k + 3, bm) - 1) - 0.16 * surco;
  // juntas de estratificación: los bordes del banco se gastan (entrante redondeado)
  const db = Math.min(yw - e.y0, e.y1 - yw), junta = 1 - sm(0, 0.075, db);
  dsp -= 0.065 * junta;
  dsp += 0.035 * sn2(u / 0.8, y / 0.8, 2);
  // abajo, la roca pulida por las crecidas: menos aristas
  const pul = sm(rioY(u) + 2.2, rioY(u) + 0.4, y);
  n += k * dsp * (1 - 0.45 * pul);
  // repisa: entra por encima de Y_REP y sale por debajo
  const w = repisaW(u);
  if (w > 0) n += w * (y > Y_REP ? -0.62 + 0.15 * sm(Y_REP + 0.05, Y_REP + 2.5, y) : 0.55 * sm(Y_REP - 1.2, Y_REP - 0.02, y) + 0.12);
  if (info) { info.hueco = Math.max(surco, junta * 0.8); info.e = e; }
  return n;
}
// pie de la pared (el n más saliente cerca del río) y la orilla, el río y la otra ladera
const _pie = new Map();
export function nPie(u) {
  const key = Math.round(u * 1000);
  if (_pie.has(key)) return _pie.get(key);
  const r = rioY(u); let mx = -1e9;
  for (let y = r - 1.2; y <= r + 1.0; y += 0.2) mx = Math.max(mx, cara(u, y));
  _pie.set(key, mx); return mx;
}
function anchoOrilla(u) {
  let w = 3.0 + 2.6 * (2 * fbm1(u / 17 + 2.2) - 1);
  w = mix(w, 4.3, gauss(u - U_CUERDA, 5));
  w = mix(w, -0.7, gauss(u - U_REP, 6.5));             // bajo la repisa el río lame la pared
  return w;
}
export const nAgua0 = u => nPie(u) + anchoOrilla(u);
const anchoRio = u => 8.2 + 2.2 * (2 * fbm1(u / 23 + 5) - 1);
export const nAgua1 = u => nAgua0(u) + anchoRio(u);
export function yAbajo(u, n) {   // orilla, lecho del río, barra de grava de enfrente y la otra ladera (n ≥ nPie − 0,8)
  const r = rioY(u), a0 = nAgua0(u), a1 = nAgua1(u), p = nPie(u);
  let y;
  if (n < a0) {
    const w = Math.max(a0 - p, 0.4), t = cl((a0 - n) / w);
    y = r + 0.04 + 0.34 * Math.pow(t, 0.75) + 0.08 * sn2(u / 1.6, n / 1.6, 3) + 0.03 * sn2(u / 0.4, n / 0.4, 2);
  } else if (n < a1) {
    const t = (n - a0) / (a1 - a0);
    const prof = (0.12 + 0.85 * (0.55 + 0.9 * (fbm2(u / 11, t * 2.5 + 4, 3) - 0.5))) * Math.pow(Math.sin(Math.PI * t), 0.6);
    y = r + 0.04 - prof + 0.05 * sn2(u / 1.3, n / 1.3, 2);
  } else {
    const d = n - a1;
    y = r + 0.04 + 0.5 * sm(0, 4, d) + 0.06 * sn2(u / 1.5, n / 1.5, 3);
    if (d > 4) {
      const e = d - 4;
      y += sMin(e * 1.05, 15 + e * 0.33, 2.5) + 2.2 * cresta(u / 9 + 3, n / 9) * sm(2, 9, e) + 4 * sn2(u / 30, n / 30, 3) * sm(5, 30, e);
      const k = sm(60, 200, e);
      if (k > 0) { const [x, , z] = mundo(u, 0, n); y = mix(y, relieve(x, z), k); }
    }
  }
  return y;
}

// densidad de pinar en el monte (0…1); los pinos de verdad están en |u| < REG_U, |n| < REG_N, fuera se pintan copas
const REG_U = 165, REG_N = 135;
function densBosque(x, z, ny) {
  const d = cl(0.12 + 0.95 * sm(0.32, 0.62, fbm2(x / 260 + 9, z / 260 - 4, 4)));
  return d * sm(0.5, 0.72, ny ?? 1) * (1 - 0.6 * sm(0.62, 0.8, fbm2(x / 90 - 3, z / 90 + 5, 3)));
}
const fueraRegion = (u, n) => 1 - sm(REG_U + 18, REG_U, Math.abs(u)) * sm(REG_N + 18, REG_N, Math.abs(n));

// ================================================================== REJILLAS DE ALTURA (para la luz de cielo horneada)
// H(u, n) = altura del sólido más alto en esa vertical (la pared, en su cara media). Fina (0,5 m) cerca y gruesa (4 m) lejos.
function hSolido(u, n) {
  if (n <= nBorde(u)) return yArriba(u, n);
  const p = nPie(u);
  if (n < p + 0.4) {
    const yE = yBorde(u);
    for (let y = yE - 0.25; y > rioY(u) - 0.5; y -= 0.45) if (cara(u, y) >= n) return y;
  }
  return yAbajo(u, Math.max(n, p - 0.8));
}
function rejilla(u0, u1, n0, n1_, paso) {
  const NU = Math.round((u1 - u0) / paso) + 1, NN = Math.round((n1_ - n0) / paso) + 1, H = new Float32Array(NU * NN);
  for (let i = 0; i < NU; i++) for (let j = 0; j < NN; j++) H[i * NN + j] = hSolido(u0 + i * paso, n0 + j * paso);
  return { u0, n0, paso, NU, NN, H, u1: u0 + (NU - 1) * paso, n1: n0 + (NN - 1) * paso };
}
function muestra(R, u, n) {
  const fu = (u - R.u0) / R.paso, fn = (n - R.n0) / R.paso;
  const i = Math.min(Math.max(Math.floor(fu), 0), R.NU - 2), j = Math.min(Math.max(Math.floor(fn), 0), R.NN - 2);
  const a = fu - i, b = fn - j, H = R.H, N = R.NN;
  return (H[i * N + j] * (1 - a) + H[(i + 1) * N + j] * a) * (1 - b) + (H[i * N + j + 1] * (1 - a) + H[(i + 1) * N + j + 1] * a) * b;
}
let FINA = null, GRUESA = null;
function alturaH(u, n) {
  if (u > FINA.u0 && u < FINA.u1 && n > FINA.n0 && n < FINA.n1) return muestra(FINA, u, n);
  return muestra(GRUESA, u, n);
}
// direcciones repartidas por el coseno alrededor de +Y (las mismas para todos los vértices: sin ruido entre vecinos)
const RAYOS = (() => {
  const D = [], N = 20;
  for (let i = 0; i < N; i++) { const r = Math.sqrt((i + 0.5) / N), a = i * 2.39996323; D.push([r * Math.cos(a), Math.sqrt(1 - r * r), r * Math.sin(a)]); }
  return D;
})();
// fracción de cielo que ve un punto (u, y, n) con normal (nu, ny, nn); los rayos hacia abajo cuentan como «suelo lejano»
// (el HDRI ya trae su suelo iluminado) salvo que choquen muy cerca
function visCielo(u, y, n, nu, ny, nn) {
  let tx, ty, tz;      // base ortonormal alrededor de la normal
  if (Math.abs(ny) < 0.9) { tx = -nn; ty = 0; tz = nu; } else { tx = 1; ty = 0; tz = 0; }
  let l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
  const bx = ny * tz - nn * ty, by = nn * tx - nu * tz, bz = nu * ty - ny * tx;
  let vis = 0;
  const ou = u + nu * 0.15, oy = y + ny * 0.15, on = n + nn * 0.15;
  for (const [a, c, b] of RAYOS) {
    const du = tx * a + bx * b + nu * c, dy = ty * a + by * b + ny * c, dn = tz * a + bz * b + nn * c;
    let t = 0.2, libre = 1;
    while (t < 500) {
      const qy = oy + dy * t;
      if (qy > 320) break;
      const qu = ou + du * t, qn = on + dn * t;
      if (qy < alturaH(qu, qn) - 0.02) { libre = dy < -0.2 && t > 3 ? 0.55 : 0; break; }
      t = t * 1.22 + 0.12;
    }
    vis += libre;
  }
  return vis / RAYOS.length;
}

// ================================================================== TEXTURAS (procedurales y recortes de Poly Haven)
const CACHE = new URL('../../../bomberados/plantillas/realismo/cache/', import.meta.url).href;
const imagen = src => new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ko(new Error('no carga ' + src)); i.src = src; });
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function texOlas(N = 256) {          // ondas periódicas: normal (rg) + altura (a)
  const h = new Float32Array(N * N), gx = new Float32Array(N * N), gy = new Float32Array(N * N);
  for (let k = 0; k < 46; k++) {
    const ang = h1(k * 3.7 + 1) * Math.PI * 2, f = 2 + Math.floor(Math.pow(h1(k * 5.1 + 2), 1.6) * 26);
    const kx = Math.round(Math.cos(ang) * f), ky = Math.round(Math.sin(ang) * f); if (!kx && !ky) continue;
    const a = 1 / Math.pow(Math.hypot(kx, ky), 1.25), ph = h1(k * 9.3 + 4) * 6.283;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = 6.2832 * (kx * x + ky * y) / N + ph, i = y * N + x;
      h[i] += a * Math.sin(t); gx[i] += a * Math.cos(t) * 6.2832 * kx / N; gy[i] += a * Math.cos(t) * 6.2832 * ky / N;
    }
  }
  let mn = 1e9, mx = -1e9, gm = 0; for (let i = 0; i < N * N; i++) { mn = Math.min(mn, h[i]); mx = Math.max(mx, h[i]); gm = Math.max(gm, Math.abs(gx[i]), Math.abs(gy[i])); }
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = (0.5 - 0.5 * gx[i] / gm) * 255; d[i * 4 + 1] = (0.5 - 0.5 * gy[i] / gm) * 255; d[i * 4 + 2] = 255; d[i * 4 + 3] = (h[i] - mn) / (mx - mn) * 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function texCausticas(N = 256) {      // red de luz del fondo del río (Voronoi periódico: bordes F2 − F1)
  const P = []; for (let k = 0; k < 30; k++) P.push([h1(k * 2.1 + 7) * N, h1(k * 4.3 + 9) * N]);
  const d = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let f1 = 1e9, f2 = 1e9;
    for (const [px, py] of P) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const dd = Math.hypot(x - px - ox * N, y - py - oy * N); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
    }
    d[y * N + x] = Math.pow(1 - sm(0, 9, f2 - f1), 2.2) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function texGalvanizado() {           // chapa galvanizada: moteado del cinc, polvo y mugre de la carretera abajo
  const W = 512, H = 128, c = lienzo(W, H), x = c.getContext('2d'), im = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W * 16, v = j / H * 4;
    const mot = n2(u * 1.7, v * 1.7) * 0.5 + n2(u * 5.3 + 3, v * 5.3) * 0.3 + n2(u * 13, v * 13) * 0.2;
    const mug = sm(0.45, 1.0, j / H) * (0.55 + 0.45 * n2(u * 0.9 + 9, v * 3));   // la parte de abajo, más sucia
    const ra = Math.pow(n2(u * 2.2 + 40, v * 2.2), 6) * 1.6;                    // alguna mancha de óxido blanco
    let g = 0.74 + 0.18 * (mot - 0.5) - 0.22 * mug + 0.1 * ra;
    const k = (j * W + i) * 4;
    im.data[k] = cl(g * 0.98 + mug * 0.05) * 255; im.data[k + 1] = cl(g * 0.99 + mug * 0.025) * 255; im.data[k + 2] = cl(g * 1.0 - mug * 0.02) * 255;
    im.data[k + 3] = cl(0.42 + 0.3 * mot + 0.3 * mug) * 255;     // rugosidad en alfa
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// recorta una isla de un atlas con transparencia (relleno desde una semilla) y rellena el color de lo transparente con la
// media de lo opaco (así los mipmaps no hacen halos oscuros)
function recorte(dif, alf, x0, y0, w, h, semilla) {
  const c1 = lienzo(w, h), c2 = lienzo(w, h), a = c1.getContext('2d', { willReadFrequently: true }), b = c2.getContext('2d', { willReadFrequently: true });
  a.drawImage(dif, x0, y0, w, h, 0, 0, w, h); b.drawImage(alf, x0, y0, w, h, 0, 0, w, h);
  const D = a.getImageData(0, 0, w, h), A = b.getImageData(0, 0, w, h).data;
  const op = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) op[i] = A[i * 4] > 90 ? 1 : 0;
  let keep = op;
  if (semilla) {
    keep = new Uint8Array(w * h); let [sx, sy] = semilla, best = 1e9;
    for (let y = Math.max(0, sy - 40); y < Math.min(h, sy + 40); y++) for (let x = Math.max(0, sx - 40); x < Math.min(w, sx + 40); x++) if (op[y * w + x]) { const d = (x - semilla[0]) ** 2 + (y - semilla[1]) ** 2; if (d < best) { best = d; sx = x; sy = y; } }
    const st = [sy * w + sx]; keep[sy * w + sx] = 1;
    while (st.length) { const p = st.pop(), px = p % w, py = (p - px) / w; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue; const q = qy * w + qx; if (op[q] && !keep[q]) { keep[q] = 1; st.push(q); } } }
  }
  let s = [0, 0, 0], n = 0;
  for (let i = 0; i < w * h; i++) if (keep[i]) { s[0] += D.data[i * 4]; s[1] += D.data[i * 4 + 1]; s[2] += D.data[i * 4 + 2]; n++; }
  s = s.map(v => v / Math.max(n, 1));
  for (let i = 0; i < w * h; i++) { if (keep[i]) D.data[i * 4 + 3] = A[i * 4]; else { D.data[i * 4] = s[0]; D.data[i * 4 + 1] = s[1]; D.data[i * 4 + 2] = s[2]; D.data[i * 4 + 3] = 0; } }
  a.putImageData(D, 0, 0); return c1;
}
async function texVegetacion() {
  const [td, ta, gd, ga] = await Promise.all(['pine_tree_01_twig_diff_2k', 'pine_tree_01_twig_alpha_2k', 'grass_medium_01_dry_diff_2k', 'grass_medium_01_Alpha_2k'].map(n => imagen(`${CACHE}ph/extra/${n}.jpg`)));
  const twB = recorte(td, ta, 40, 120, 440, 810, [230, 580]);     // ramita vertical (base abajo, en x ≈ 230)
  const twA = recorte(td, ta, 1320, 680, 620, 380, [180, 210]);   // ramita tendida (base a la izquierda, y ≈ 260)
  // ATLAS DE PINO 1024×512: (0) racimo en abanico desde la punta de una rama; (1) ramo a lo largo de un eje
  const P = lienzo(1024, 512), x = P.getContext('2d');
  const ramita = (cx, cy, ang, largo, k, br) => {   // ang 0 = hacia arriba
    x.save(); x.translate(cx, cy); x.rotate(ang); x.filter = `brightness(${br})`;
    if (k === 0) { const s = largo / 780; x.scale(s, s); x.drawImage(twB, -230, -790); }
    else { const s = largo / 600; x.scale(s, s); x.rotate(-Math.PI / 2); x.drawImage(twA, -20, -260); }
    x.restore();
  };
  for (let i = 0; i < 15; i++) {               // abanico (detrás más oscuras)
    const a = (h1(i * 3.3 + 1) - 0.5) * 2.5, L = 210 + 150 * h1(i * 5.7 + 2);
    ramita(256 + (h1(i * 2.2) - 0.5) * 30, 500 - h1(i * 1.9) * 30, a, L, i % 3 === 0 ? 1 : 0, 0.62 + 0.38 * i / 14);
  }
  for (let i = 0; i < 13; i++) {               // ramo: ramitas alternas a lo largo del eje vertical
    const t = i / 12, side = i % 2 ? 1 : -1, cy = 500 - t * 400, a = side * (0.5 + 0.5 * h1(i * 7.1)) * (1 - 0.5 * t);
    ramita(768 + side * 6, cy, a, 170 + 120 * (1 - t) * h1(i * 4.4 + 3) + 60, i % 4 === 1 ? 1 : 0, 0.66 + 0.34 * h1(i * 8.8 + 1));
  }
  ramita(768, 120, 0, 140, 0, 1.0);
  // relleno del color de lo transparente con el verde medio (sin halos en los mipmaps)
  { const D = x.getImageData(0, 0, 1024, 512), d = D.data; let s = [0, 0, 0], n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = s[0] / n; d[i + 1] = s[1] / n; d[i + 2] = s[2] / n; }
    x.putImageData(D, 0, 0); }
  const pino = new THREE.CanvasTexture(P); pino.colorSpace = THREE.SRGBColorSpace; pino.anisotropy = 4; pino.premultiplyAlpha = false;
  // ATLAS DE HIERBA SECA 1024×512: cuatro matas (2 × 2), apoyadas abajo
  const Hc = lienzo(1024, 512), y = Hc.getContext('2d');
  const matas = [[402, 1540, 618, 259], [1201, 1550, 499, 210], [61, 1784, 351, 246], [1181, 1772, 436, 260]];
  matas.forEach(([mx0, my0, w, h], k) => {
    const c = recorte(gd, ga, mx0, my0, w, h, null), cx = (k % 2) * 512, cy = Math.floor(k / 2) * 256;
    const s = Math.min(500 / w, 250 / h); y.drawImage(c, cx + 256 - w * s / 2, cy + 254 - h * s, w * s, h * s);
  });
  { const D = y.getImageData(0, 0, 1024, 512), d = D.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 150; d[i + 1] = 125; d[i + 2] = 85; }
    y.putImageData(D, 0, 0); }
  const hierba = new THREE.CanvasTexture(Hc); hierba.colorSpace = THREE.SRGBColorSpace; hierba.anisotropy = 4;
  return { pino, hierba };
}
// detalle del cielo: luminancia del JPG de 8k (mitad de arriba) para dar nitidez a las nubes del HDR de 2k
async function texCieloDetalle(nombre) {
  const im = await imagen(`${CACHE}ph/hdri/${nombre}_tonemapped.jpg`);
  const W = im.width, H = im.height / 2, c = lienzo(W, H), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, W, H, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, L = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) { const o = (H - 1 - j) * W; for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; L[o + i] = 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; } }
  const t = new THREE.DataTexture(L, W, H, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ================================================================== SHADERS (trozos comunes)
const GL_RUIDO = `
float bHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bRuido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bHash(i), bHash(i + vec2(1.0, 0.0)), f.x), mix(bHash(i + vec2(0.0, 1.0)), bHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float bFbm(vec2 p) { return 0.5 * bRuido(p) + 0.3 * bRuido(p * 2.03 + 7.1) + 0.2 * bRuido(p * 4.1 - 3.3); }`;
// copas de pino vistas de lejos (celdas de 5,5 m): normal de la copa (como media esfera) y cobertura
const GL_COPAS = `
#ifdef B_COPAS
vec4 bCopa(vec2 p, float dens) {
  vec2 q = p / 5.5, i = floor(q), f = fract(q);
  float best = 9.0; vec2 bn = vec2(0.0);
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
    vec2 g = vec2(float(a), float(b)), h = vec2(bHash(i + g), bHash(i + g + 31.7));
    if (h.x > dens) continue;
    float rad = 0.4 + 0.24 * h.y;
    vec2 r = (f - g - 0.15 - 0.7 * h) / rad;
    float d = length(r);
    if (d < best) { best = d; bn = r; }
  }
  bn *= min(1.0, 0.98 / max(length(bn), 1e-4));
  return vec4(normalize(vec3(bn.x, sqrt(max(0.0, 1.0 - dot(bn, bn))) + 0.15, bn.y)), 1.0 - smoothstep(0.82, 1.0, best));
}
#endif`;
// patch de materiales MeshStandard: luz de cielo horneada (aVis), mezcla de dos texturas (aMez), bajo el agua, pozo, corte
// o: { mez: [texColB, texNorB, rel, satA, satB, tintB], agua, pozo, corte, asfalto, roughB, inst }
function parche(m, o, U) {
  const def = [o.mez ? 'B_MEZ' : '', o.agua ? 'B_AGUA' : '', o.pozo ? 'B_POZO' : '', o.corte ? 'B_CORTE' : '', o.asfalto ? 'B_ASF' : '', o.lejos ? 'B_LEJOS' : '', o.hoja ? 'B_HOJA' : '', o.copas ? 'B_COPAS' : ''].filter(Boolean);
  const key = 'barr_' + def.join('_') + (o.sat !== undefined ? '_s' : '');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.uT, uPozo: U.uPozo, uCorte: U.uCorte, uCam: U.uCam, uHaze: U.uHaze, uSol: U.uSol });
    if (o.mez) Object.assign(s.uniforms, { tColB: { value: o.mez[0] }, tNorB: { value: o.mez[1] }, uRelB: { value: o.mez[2] }, uSatA: { value: o.mez[3] }, uSatB: { value: o.mez[4] }, uTintB: { value: o.mez[5] }, uRoughB: { value: o.roughB ?? 0.9 } });
    if (o.agua) s.uniforms.tCaus = U.tCaus;
    if (o.hoja) s.uniforms.uTexTam = { value: o.hoja };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
${def.map(d => '#define ' + d).join('\n')}
attribute float aVis; varying float vVis; varying vec3 vW;
#ifdef B_MEZ
attribute float aMez; varying float vMez;
#endif
#ifdef B_ASF
attribute vec2 aUN; varying vec2 vUN;
#endif
#ifdef B_COPAS
attribute float aBos; varying float vBos;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 bw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  bw = instanceMatrix * bw;
#endif
  vW = (modelMatrix * bw).xyz; vVis = aVis; }
#ifdef B_MEZ
vMez = aMez;
#endif
#ifdef B_ASF
vUN = aUN;
#endif
#ifdef B_COPAS
vBos = aBos;
#endif`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
${def.map(d => '#define ' + d).join('\n')}
uniform float uT; uniform vec4 uPozo; uniform vec4 uCorte; uniform vec3 uCam, uHaze, uSol;
varying float vVis; varying vec3 vW;
#ifdef B_MEZ
uniform sampler2D tColB, tNorB; uniform float uRelB, uSatA, uSatB, uRoughB; uniform vec3 uTintB; varying float vMez;
#endif
#ifdef B_AGUA
uniform sampler2D tCaus;
#endif
#ifdef B_ASF
varying vec2 vUN;
#endif
#ifdef B_HOJA
uniform float uTexTam;
#endif
#ifdef B_COPAS
varying float vBos;
#endif
${GL_RUIDO}
${GL_COPAS}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
#ifdef B_POZO
if (length(vW.xz - uPozo.xz) < uPozo.w && vW.y > uPozo.y - 2.5) discard;
#endif
#ifdef B_CORTE
if (uCorte.w > 0.5 && abs(vW.x - uCorte.x) < uCorte.y && vW.z > uCorte.z && vW.z < uCorte.z + 9.0 && vW.y < 1.5) discard;
#endif
`);
    if (o.mez) f = f.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec3 cA = texture2D(map, vMapUv).rgb;
  vec3 cB = texture2D(tColB, vMapUv * uRelB + vec2(0.37, 0.61)).rgb;
  cA = mix(vec3(dot(cA, vec3(0.3333))), cA, uSatA);
  cB = mix(vec3(dot(cB, vec3(0.3333))), cB, uSatB) * uTintB;
  diffuseColor.rgb *= mix(cA, cB, vMez);
#endif`).replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
  vec3 mapNB = texture2D(tNorB, vNormalMapUv * uRelB + vec2(0.37, 0.61)).xyz * 2.0 - 1.0;
  mapN = mix(mapN, mapNB, vMez); mapN.xy *= normalScale;
  normal = normalize(tbn * mapN);
#endif`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, uRoughB, vMez);`);
    if (o.sat !== undefined) f = f.replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3333))), diffuseColor.rgb, ${o.sat.toFixed(3)});`);
    if (o.hoja) f = f.replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 tx = vMapUv * uTexTam; float lod = 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))));
  diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + max(lod, 0.0) * 0.32)); }`);
    if (o.lejos) f = f.replace('#include <color_fragment>', `#include <color_fragment>
{ float mt = bFbm(vW.xz / 23.0), mt2 = bFbm(vW.xz / 6.5 + 13.0); diffuseColor.rgb *= 0.7 + 0.55 * mt * (0.65 + 0.7 * mt2); }`);
    if (o.copas) f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec3 copaN = vec3(0.0, 1.0, 0.0); float copaC = 0.0;
if (vBos > 0.01) {
  vec2 cp = vW.xz; float det = 1.0 - smoothstep(0.16, 0.42, fwidth(cp.x) / 5.5);
  vec4 c1 = bCopa(cp, vBos); float s1 = bCopa(cp + normalize(uSol.xz + 1e-4) * 5.0, vBos).w;
  copaC = mix(vBos * 0.55, c1.w, det); copaN = normalize(mix(vec3(0.0, 1.0, 0.0), c1.xyz, det));
  float sombra = mix(vBos * 0.35, s1, det) * (1.0 - copaC);
  diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.55 * sombra), vec3(0.055, 0.075, 0.04) * (0.75 + 0.5 * bHash(floor(cp / 5.5) + 3.1)), copaC);
}`).replace('#include <emissivemap_fragment>', `normal = normalize(mix(normal, normalize((viewMatrix * vec4(copaN, 0.0)).xyz), copaC * 0.85));
#include <emissivemap_fragment>`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.8, copaC);`);
    if (o.hoja) f = f.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
#ifdef DOUBLE_SIDED
normal *= faceDirection;
#endif`);
    if (o.asfalto) f = f.replace('#include <color_fragment>', `#include <color_fragment>
float asfU = vUN.x, asfN = vUN.y, asfW = fwidth(asfN) * 0.7 + 0.0015;
#define BANDA(a, b) (smoothstep(a - asfW, a + asfW, asfN) * (1.0 - smoothstep(b - asfW, b + asfW, asfN)))
float asfLum = dot(diffuseColor.rgb, vec3(0.333));
float asfPin = BANDA(-0.05, 0.05) + BANDA(3.30, 3.45) + BANDA(-3.45, -3.30);
if (asfPin > 0.0) asfPin *= clamp(0.25 + 1.6 * smoothstep(0.08, 0.3, asfLum + 0.18 * bFbm(vec2(asfU * 2.1, asfN * 7.0))), 0.0, 1.0);
// rodadas: algo más oscuras y lisas por donde pisan las ruedas
float asfRod = 0.0; for (int k = 0; k < 4; k++) { float c = (k < 2 ? -1.65 : 1.65) + (k % 2 == 0 ? -0.82 : 0.82); asfRod += 1.0 - smoothstep(0.12, 0.42, abs(asfN - c)); }
diffuseColor.rgb *= 1.0 - 0.07 * asfRod;
// frenada del coche (dos marcas de goma que se van hacia la bionda) y la mancha de líquido bajo el morro
float asfFr = 0.0, asfMan = 0.0;
if (asfU > ${fx(U_IMP - 21.5)} && asfU < ${fx(U_IMP + 1.5)} && asfN > 0.4) {
  float asfS = clamp((asfU - ${fx(U_IMP - 21)}) / 19.5, 0.0, 1.0), asfC = mix(1.6, 4.05, asfS * asfS);
  for (int k = 0; k < 2; k++) { float c = asfC + (k == 0 ? -0.78 : 0.78); asfFr += 1.0 - smoothstep(0.05, 0.11, abs(asfN - c)); }
  asfFr *= smoothstep(${fx(U_IMP - 21)}, ${fx(U_IMP - 17)}, asfU) * (1.0 - smoothstep(${fx(U_IMP - 1.6)}, ${fx(U_IMP - 0.6)}, asfU)) * (0.55 + 0.45 * bRuido(vec2(asfU * 0.8, asfN * 50.0)));
  asfMan = 1.0 - smoothstep(0.25, 0.75, length(vec2(asfU - ${fx(U_IMP - 0.2)}, (asfN - 3.75) * 1.4)) + 0.35 * bFbm(vec2(asfU, asfN) * 2.5));
}
diffuseColor.rgb *= (1.0 - 0.6 * asfFr) * (1.0 - 0.45 * asfMan);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.80, 0.77), asfPin);`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.55, asfPin); roughnessFactor *= 1.0 - 0.08 * asfRod; roughnessFactor = mix(roughnessFactor, 0.18, asfMan);`)
      .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
  mapN.xy *= normalScale * (1.0 - 0.55 * asfPin) * (1.0 - 0.8 * asfMan);
  normal = normalize(tbn * mapN);
#endif`);
    if (o.agua) f = f.replace('#include <color_fragment>', `#include <color_fragment>
float bajoP = (-14.2 + 0.002 * vW.x) - vW.y;
if (bajoP > 0.0) {
  diffuseColor.rgb *= exp(-vec3(0.62, 0.17, 0.13) * (bajoP * 2.3 + 0.04));
  float cau = texture2D(tCaus, vW.xz * 0.47 + vec2(uT * 0.06, uT * 0.025)).r * texture2D(tCaus, vW.xz * 0.36 + vec2(-uT * 0.035, uT * 0.05)).r;
  diffuseColor.rgb *= 1.0 + 3.2 * cau * exp(-bajoP * 1.2);
}
float mojado = 1.0 - smoothstep(0.0, 0.07 + 0.06 * bRuido(vW.xz * 2.7), -bajoP);
diffuseColor.rgb *= 1.0 - 0.38 * mojado;`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.32, mojado);`);
    f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= vVis; reflectedLight.indirectSpecular *= vVis;`);
    if (o.lejos) f = f.replace('#include <opaque_fragment>', `{ float dd = length(vW - uCam); outgoingLight = mix(outgoingLight, uHaze, (1.0 - exp(-dd / 8500.0)) * 0.85); }
#include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// material de profundidad (sombras) que hace los mismos agujeros (pozo, corte) y respeta el alfa de las tarjetas
function depthParche(o, U, mapa) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mapa || null, alphaTest: mapa ? 0.5 : 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uPozo = U.uPozo; s.uniforms.uCorte = U.uCorte;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 bw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  bw = instanceMatrix * bw;
#endif
  vW = (modelMatrix * bw).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uPozo; uniform vec4 uCorte; varying vec3 vW;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${o.pozo ? 'if (length(vW.xz - uPozo.xz) < uPozo.w && vW.y > uPozo.y - 2.5) discard;' : ''}
${o.corte ? 'if (uCorte.w > 0.5 && abs(vW.x - uCorte.x) < uCorte.y && vW.z > uCorte.z && vW.z < uCorte.z + 9.0 && vW.y < 1.5) discard;' : ''}`);
  };
  m.customProgramCacheKey = () => 'barrD' + (o.pozo ? 1 : 0) + (o.corte ? 1 : 0) + (mapa ? 1 : 0);
  return m;
}

// ================================================================== MALLAS DE REJILLA
// columnas comunes a la pared y a los dos terrenos (finas cerca de los anclajes, cada vez más anchas lejos)
function muestrasU() {
  const out = []; let u = -ALCANCE;
  while (u < ALCANCE) {
    out.push(u); const a = Math.abs(u);
    u += a < 26 ? 0.22 : a < 50 ? mix(0.22, 0.6, (a - 26) / 24) : a < 150 ? mix(0.6, 2.0, (a - 50) / 100) : mix(2.0, 6.0, cl((a - 150) / 270));
  }
  out.push(ALCANCE); return out;
}
// P: posiciones (NI × NJ × 3, columna a columna). Normales por diferencias en la rejilla (sin costuras entre trozos).
// giro = true si la normal sale con cross(dj, di). Trozos de ≈ 48 columnas (el recorte por cámara descarta los que no se ven).
function rejillaMalla(NI, NJ, P, giro) {
  const N = new Float32Array(NI * NJ * 3), at = (i, j) => (i * NJ + j) * 3;
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
    let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;
    for (let w = 1; w <= 4 && ax * ax + ay * ay + az * az < 1e-10; w++) { const a = at(Math.min(i + w, NI - 1), j), b = at(Math.max(i - w, 0), j); ax = P[a] - P[b]; ay = P[a + 1] - P[b + 1]; az = P[a + 2] - P[b + 2]; }
    for (let w = 1; w <= 6 && bx * bx + by * by + bz * bz < 1e-10; w++) { const a = at(i, Math.min(j + w, NJ - 1)), b = at(i, Math.max(j - w, 0)); bx = P[a] - P[b]; by = P[a + 1] - P[b + 1]; bz = P[a + 2] - P[b + 2]; }
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (giro) { nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1; const k = at(i, j); N[k] = nx / l; N[k + 1] = ny / l; N[k + 2] = nz / l;
  }
  return N;
}
// separación de cada fila con la anterior, medida en la columna más cercana a u = 0 (para el nivel de detalle)
function sepFilas(P, NI, NJ, US) {
  let iR = 0; for (let i = 0; i < NI; i++) if (Math.abs(US[i]) < Math.abs(US[iR])) iR = i;
  const S = new Float32Array(NJ);
  for (let j = 1; j < NJ; j++) { const a = (iR * NJ + j) * 3, b = a - 3; S[j] = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); }
  S[0] = 1e9; return S;
}
// geometrías por trozos (columnas i0…i1, filas j0…j1) con los atributos dados (Float32Array por vértice de la rejilla).
// lod = { u: columnas, sep: sepFilas(…) }: lejos de x = 0 los trozos se quedan con una de cada m filas (m = 2, 4, 8; las
// filas ya separadas se quedan siempre; los conjuntos están anidados) y la columna que un trozo comparte con otro más
// grueso se pone sobre los segmentos del grueso (sin grietas).
const LOD_S = { 1: 0, 2: 0.45, 4: 1.4, 8: 4 };
// los trozos son baldosas de ≤ paso columnas × ≤ PASO_J filas: el recorte por la cámara y por la sombra quita las lejanas
const PASO_J = 40;
function trozos(NI, NJ, attrs, giro, j0 = 0, j1 = NJ - 1, paso = 48, lod = null) {
  const out = [], P = attrs.find(a => a[0] === 'position')[1];
  const nivel = (c0, c1) => { if (!lod) return 1; let a = 1e9; for (let c = c0; c <= c1; c++) a = Math.min(a, Math.abs(lod.u[c])); return a < 30 ? 1 : a < 75 ? 2 : a < 180 ? 4 : 8; };
  const filas = m => { const F = []; for (let j = j0; j <= j1; j++) if (m === 1 || j === j0 || j === j1 || (j - j0) % m === 0 || lod.sep[j] >= LOD_S[m] || (j < j1 && lod.sep[j + 1] >= LOD_S[m])) F.push(j); return F; };
  const T = []; for (let c0 = 0; c0 < NI - 1; c0 += paso) { const c1 = Math.min(c0 + paso, NI - 1); T.push([c0, c1, nivel(c0, c1)]); }
  T.forEach(([c0, c1, m], q) => {
    const FT = filas(m), Fv0 = q > 0 && T[q - 1][2] > m ? filas(T[q - 1][2]) : null, Fv1 = q < T.length - 1 && T[q + 1][2] > m ? filas(T[q + 1][2]) : null;
    for (let g0 = 0; g0 < FT.length - 1; g0 += PASO_J) {
    const F = FT.slice(g0, Math.min(g0 + PASO_J, FT.length - 1) + 1), ni = c1 - c0 + 1, nj = F.length, g = new THREE.BufferGeometry();
    for (const [nombre, A, k] of attrs) {
      const a = new Float32Array(ni * nj * k);
      for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const s = ((c0 + i) * NJ + F[j]) * k, d = (i * nj + j) * k; for (let w = 0; w < k; w++) a[d + w] = A[s + w]; }
      g.setAttribute(nombre, new THREE.BufferAttribute(a, k));
    }
    // costuras con trozos más gruesos
    const pos = g.attributes.position.array;
    for (const [col, Fv] of [[c0, Fv0], [c1, Fv1]]) {
      if (!Fv) continue;
      const i = col - c0;
      for (let t = 0; t < Fv.length - 1; t++) {
        const ja = Fv[t], jb = Fv[t + 1], pa = (col * NJ + ja) * 3, pb = (col * NJ + jb) * 3;
        F.forEach((j, jj) => { if (j <= ja || j >= jb) return; const r = (j - ja) / (jb - ja), d = (i * nj + jj) * 3; for (let w = 0; w < 3; w++) pos[d + w] = mix(P[pa + w], P[pb + w], r); });
      }
    }
    const idx = [];
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
      const a = i * nj + j, b = (i + 1) * nj + j, c = (i + 1) * nj + j + 1, d = i * nj + j + 1;
      if (giro) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
    }
    g.setIndex(ni * nj > 65000 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.nivel = m; out.push(g);
    }
  });
  return out;
}
// filas del terreno de arriba (n por columna): berma relativa al borde, luego n absolutos (escasas bajo el asfalto)
function filasArriba() {
  const F = [];
  for (let k = 0; k <= 9; k++) F.push({ f: k / 9 });                       // del borde (0) a n = 4,42 (1)
  for (const n of [4.3, 4.15, 3.4, 1.7, 0, -1.7, -3.4, -3.75, -3.85, -3.97, -4.12, -4.28, -4.45, -4.6, -4.75]) F.push({ n });
  let n = -4.9; while (n > -17) { F.push({ n }); n -= 0.2; }
  let s = 0.25; while (n > -ALCANCE) { F.push({ n }); n -= s; s = Math.min(s * 1.09 + 0.05, 9); }
  F.push({ n: -ALCANCE }); return F;
}
function filasAbajo() {           // relativas al pie (f) y luego absolutas
  const F = [{ f: 0 }, { f: 0.45 }, { f: 0.7 }];
  let f = 0.84; while (f < 6.6) { F.push({ f }); f += 0.135; }
  while (f < 26) { F.push({ f }); f += 0.26; }
  let n = 34, s = 0.6; while (n < ALCANCE) { F.push({ n }); n += s; s = Math.min(s * 1.08 + 0.05, 9); }
  F.push({ n: ALCANCE }); return F;
}
function filasPared() {           // labio relativo al borde y luego alturas absolutas (con un par de filas en cada junta)
  const F = [0, 0.02, 0.07, 0.15, 0.26, 0.4, 0.55].map(d => ({ d }));
  const Y = new Set();
  for (let y = -0.8; y > -16.4; y -= 0.16) Y.add(+y.toFixed(3));
  for (const e of ESTR) if (e.y1 < -0.7 && e.y1 > -16.3) { Y.add(+(e.y1 + 0.025).toFixed(3)); Y.add(+(e.y1 - 0.025).toFixed(3)); }
  for (let y = Y_REP - 0.35; y < Y_REP + 0.4; y += 0.06) Y.add(+y.toFixed(3));
  [...Y].sort((a, b) => b - a).forEach(y => F.push({ y }));
  return F;
}

// ================================================================== CONSTRUCCIÓN
export async function makeBarranco(R, opts = {}) {
  const o = { entorno: true, azimutSol: 52, hdri: 'kloofendal_48d_partly_cloudy', arboles: true, ...opts };
  const renderer = o.renderer, scene = o.scene;
  const G = new THREE.Group(); G.name = 'barranco';
  const tCero = performance.now(), LOG = [];
  const marca = s => LOG.push(`${s} ${Math.round(performance.now() - tCero)} ms`);
  // uniformes comunes
  const U = {
    uT: { value: 0 }, uPozo: { value: new THREE.Vector4(U_POZO, 0, N_POZO, 0.4) }, uCorte: { value: new THREE.Vector4(U_POZO, 2.6, N_POZO, 0) },
    uCam: { value: V(0, 0, 0) }, uHaze: { value: V(0.62, 0.7, 0.82) }, uSol: { value: V(0, 1, 0) }, tCaus: { value: texCausticas() },
  };

  // ---------------------------------------------------------------- entorno: HDRI, sol y cielo
  let E = null;
  if (o.entorno && renderer && scene) {
    E = await R.entorno(renderer, scene, { hdri: o.hdri, fondo: false, rotacion: 0, sombraTam: 40, sombraRes: 2048 });
    const az0 = Math.atan2(E.dir.z, E.dir.x), quiero = o.azimutSol * Math.PI / 180, rot = az0 - quiero;
    // girar el HDRI por rot alrededor de Y mueve el sol de az0 a az0 − rot (convención de three: x' = x cos + z sin)
    E.dir.applyAxisAngle(V(0, 1, 0), rot); scene.environmentRotation.y = rot; E.rot = rot;
    scene.background = null; E.seguir(V(0, 0, 0));
    E.sol.shadow.camera.far = 900; E.sol.shadow.bias = -0.0002; E.sol.shadow.normalBias = 0.03;
    U.uSol.value.copy(E.dir);
  }
  marca('entorno');

  // ---------------------------------------------------------------- materiales
  const tex = await texVegetacion();
  marca('texturas vegetación');
  const pbr = (n, esc, op = {}) => { const m = R.pbr(n, { rep: [1 / esc, 1 / esc], ...op }); return m; };
  const mezcla = (A, escA, B, escB, op = {}) => {
    const m = pbr(A, escA, { ao: false }); const mb = R.pbr(B, { rep: [1 / escB, 1 / escB], ao: false });
    m.roughnessMap = op.roughMap ? m.roughnessMap : null; m.roughness = op.rough ?? 0.92; m.vertexColors = true;
    m.normalScale.set(op.normal ?? 1, op.normal ?? 1);
    return parche(m, { mez: [mb.map, mb.normalMap, escA / escB, op.satA ?? 1, op.satB ?? 1, new THREE.Color(...(op.tintB ?? [1, 1, 1]))], roughB: op.roughB ?? 0.9, agua: op.agua, pozo: op.pozo, corte: op.corte, copas: op.copas }, U);
  };
  const mPared = mezcla('caliza', 2.4, 'roca_grieta', 3.1, { satA: 0.75, satB: 0.32, tintB: [1.12, 1.1, 1.08], rough: 0.86, roughB: 0.9, roughMap: true, agua: true });
  const mArriba = mezcla('tierra_seca', 2.6, 'caliza', 2.6, { satA: 0.62, satB: 0.7, rough: 0.95, roughB: 0.85, pozo: true, corte: true, copas: true });
  const mOrilla = mezcla('grava_rio', 1.5, 'grava', 2.2, { satA: 0.42, satB: 0.55, tintB: [1.05, 1.03, 1.0], rough: 0.88, roughB: 0.92, agua: true });
  const mLadera = mezcla('tierra_seca', 3.0, 'caliza', 2.8, { satA: 0.6, satB: 0.7, rough: 0.95, roughB: 0.85, agua: true, copas: true });

  // ---------------------------------------------------------------- columnas y rejillas de altura para la luz de cielo
  const US = muestrasU(), NI = US.length;
  FINA = rejilla(-70, 70, -45, 70, 0.5);
  GRUESA = rejilla(-640, 640, -640, 640, 5);
  marca('rejillas H');

  // ---------------------------------------------------------------- PARED
  const FP = filasPared(), NJp = FP.length;
  const Pp = new Float32Array(NI * NJp * 3), UVp = new Float32Array(NI * NJp * 2), Cp = new Float32Array(NI * NJp * 3), Mp = new Float32Array(NI * NJp), Vp = new Float32Array(NI * NJp);
  const Hp = new Float32Array(NI * NJp), info = {};
  for (let i = 0; i < NI; i++) {
    const u = US[i], yE = yBorde(u), yBot = rioY(u) - 1.45;
    for (let j = 0; j < NJp; j++) {
      const F = FP[j]; let y = F.d !== undefined ? yE - F.d : Math.min(F.y - alabeo(u), yE - 0.6 - 0.001 * j);   // filas en el espacio de los estratos
      y = Math.max(y, yBot);
      const n = cara(u, y, info), [x, , z] = mundo(u, y, n), k = i * NJp + j;
      Pp[k * 3] = x; Pp[k * 3 + 1] = y; Pp[k * 3 + 2] = z; Hp[k] = info.hueco;
      // color: tono del estrato, chorreras oscuras, pátina ocre, roca clara recién caída, verdina junto al agua
      const e = info.e, tono = e.tono, rio = rioY(u);
      // chorreras (escorrentía y líquenes): bandas verticales estrechas y anchas que bajan desde arriba y se van apagando
      const uc = u + 0.18 * Math.sin(y * 0.55 + 2.1 * n1(u / 3.1));
      const ch = Math.max(sm(0.6, 0.8, fbm1(uc / 0.55 + 3.3, 3)) * (0.45 + 0.55 * sm(yE - 15, yE - 1.5, y)), 0.75 * sm(0.62, 0.85, fbm1(uc / 2.1 - 8.1, 3)) * sm(yE - 11, yE - 2, y)) * sm(yE - 0.3, yE - 1.6, y);
      const oc = sm(0.5, 0.72, fbm2(u / 6 + 11, y / 4, 3)), cla = sm(0.66, 0.8, fbm2(u / 3.1 - 4, y / 2.4 + 6, 3));
      const ver = sm(rio + 1.2, rio + 0.15, y), cre = sm(rio + 2.7, rio + 1.7, y) * (1 - ver), tie = sm(yE - 1.5, yE - 0.15, y);
      let r = tono * (1 - 0.6 * ch) * (1 - 0.3 * info.hueco), g = r * 0.975, b = r * 0.93;
      r *= 1 + 0.16 * oc; g *= 1 - 0.04 * oc; b *= 1 - 0.3 * oc;            // costra anaranjada
      r = mix(r, 1.1, cla * 0.45); g = mix(g, 1.08, cla * 0.45); b = mix(b, 1.04, cla * 0.45);
      r *= 1 - 0.45 * ver; g *= 1 - 0.36 * ver; b *= 1 - 0.5 * ver;
      r *= 1 - 0.14 * cre; g *= 1 - 0.14 * cre; b *= 1 - 0.1 * cre;
      r *= 1 - 0.08 * tie; g *= 1 - 0.18 * tie; b *= 1 - 0.32 * tie;
      Cp[k * 3] = r; Cp[k * 3 + 1] = g; Cp[k * 3 + 2] = b;
      Mp[k] = sm(0.45, 0.7, fbm2(u / 7 + 3, y / 5.5, 3)) * 0.85;
    }
  }
  // UV: u = x (igual en todas las filas: sin cizalla) y v = longitud de arco por la columna (no se estira en las repisas),
  // con los tramos de cada fila promediados entre columnas vecinas (si no, la rugosidad de cada columna los desfasa)
  { const DS = new Float32Array(NI * NJp);
    for (let i = 0; i < NI; i++) for (let j = 1; j < NJp; j++) { const k = i * NJp + j, q = k - 1; DS[k] = Math.hypot(Pp[k * 3 + 1] - Pp[q * 3 + 1], Pp[k * 3 + 2] - Pp[q * 3 + 2]); }
    for (let i = 0; i < NI; i++) { let s = 0; for (let j = 0; j < NJp; j++) {
      if (j) { let a = 0, w = 0; for (let ii = Math.max(0, i - 5); ii <= Math.min(NI - 1, i + 5); ii++) { a += DS[ii * NJp + j]; w++; } s += a / w; }
      const k = i * NJp + j; UVp[k * 2] = US[i]; UVp[k * 2 + 1] = -s; } } }
  const Np = rejillaMalla(NI, NJp, Pp, true);
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJp; j++) {
    const k = i * NJp + j, u = US[i];
    Vp[k] = (Math.abs(u) < 160 ? visCielo(u, Pp[k * 3 + 1], Pp[k * 3 + 2] - zc(u), Np[k * 3], Np[k * 3 + 1], Np[k * 3 + 2]) : 0.75) * (1 - 0.45 * Hp[k]);
  }
  for (const g of trozos(NI, NJp, [['position', Pp, 3], ['normal', Np, 3], ['uv', UVp, 2], ['color', Cp, 3], ['aMez', Mp, 1], ['aVis', Vp, 1]], true, 0, NJp - 1, 48, { u: US, sep: sepFilas(Pp, NI, NJp, US) })) {
    const me = new THREE.Mesh(g, mPared); me.castShadow = me.receiveShadow = true; me.name = 'pared'; G.add(me);
  }
  marca('pared');

  // ---------------------------------------------------------------- TERRENO DE ARRIBA (berma, plataforma, apartadero, desmonte, monte)
  const FA = filasArriba(), NJa = FA.length;
  const Pa = new Float32Array(NI * NJa * 3), UVa = new Float32Array(NI * NJa * 2), Ca = new Float32Array(NI * NJa * 3), Ma = new Float32Array(NI * NJa), Va = new Float32Array(NI * NJa), Ba = new Float32Array(NI * NJa);
  for (let i = 0; i < NI; i++) {
    const u = US[i], nE = nBorde(u);
    for (let j = 0; j < NJa; j++) {
      const F = FA[j], n = F.f !== undefined ? mix(nE, 4.42, F.f) : F.n;
      const y = F.f === 0 ? yBorde(u) : yArriba(u, n), [x, , z] = mundo(u, y, n), k = i * NJa + j;
      Pa[k * 3] = x; Pa[k * 3 + 1] = y; Pa[k * 3 + 2] = z;
      UVa[k * 2] = u; UVa[k * 2 + 1] = n - y;            // v = n − y: el desmonte (que mira a +n) no se estira
    }
  }
  const Na = rejillaMalla(NI, NJa, Pa, false);
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJa; j++) {
    const k = i * NJa + j, u = US[i], y = Pa[k * 3 + 1], n = Pa[k * 3 + 2] - zc(u), ny = Na[k * 3 + 1];
    const roca = sm(0.8, 0.6, ny), lejos = Math.abs(n) > 60 || Math.abs(u) > 120;
    Ma[k] = cl(roca * 0.95 + 0.35 * (fbm2(u / 5, n / 5, 3) - 0.5) + (n > nBorde(u) - 0.5 ? 0.6 * sm(nBorde(u) - 0.5, nBorde(u), n) : 0));
    // color: hierba seca (amarillenta) en lo llano, tierra más oscura en el monte; roca algo más clara
    const hs = sm(0.45, 0.7, fbm2(u / 3.5 + 7, n / 3.5, 3)) * (1 - roca), os = sm(0.5, 0.75, fbm2(u / 9 - 3, n / 9 + 2, 3));
    let r = 1.0 + 0.12 * hs - 0.12 * os, g = 0.98 + 0.06 * hs - 0.1 * os, b = 0.94 - 0.12 * hs - 0.06 * os;
    if (n < N_ASF0 && n > nTalud(u) && apartadero(u) > 0.02) { r *= 0.96; g *= 0.95; b *= 0.93; }
    Ca[k * 3] = r; Ca[k * 3 + 1] = g; Ca[k * 3 + 2] = b;
    Va[k] = lejos ? 0.95 : visCielo(u, y, n, Na[k * 3], Na[k * 3 + 1], Na[k * 3 + 2]);
    Ba[k] = fueraRegion(u, n) > 0 ? fueraRegion(u, n) * densBosque(Pa[k * 3], Pa[k * 3 + 2], ny) : 0;
  }
  for (const g of trozos(NI, NJa, [['position', Pa, 3], ['normal', Na, 3], ['uv', UVa, 2], ['color', Ca, 3], ['aMez', Ma, 1], ['aVis', Va, 1], ['aBos', Ba, 1]], false, 0, NJa - 1, 48, { u: US, sep: sepFilas(Pa, NI, NJa, US) })) {
    const me = new THREE.Mesh(g, mArriba); me.castShadow = me.receiveShadow = true; me.name = 'terreno';
    me.customDepthMaterial = depthParche({ pozo: true, corte: true }, U); G.add(me);
  }
  marca('terreno de arriba');

  // ---------------------------------------------------------------- TERRENO DE ABAJO (orilla, lecho, barra de grava, ladera de enfrente)
  const FB = filasAbajo(), NJb = FB.length;
  const Pb = new Float32Array(NI * NJb * 3), UVb = new Float32Array(NI * NJb * 2), Cb = new Float32Array(NI * NJb * 3), Mb = new Float32Array(NI * NJb), Vb = new Float32Array(NI * NJb), Bb = new Float32Array(NI * NJb);
  let jLadera = NJb - 1;
  for (let i = 0; i < NI; i++) {
    const u = US[i], n0 = nPie(u) - 0.8;
    for (let j = 0; j < NJb; j++) {
      const F = FB[j], n = F.f !== undefined ? n0 + F.f : F.n;
      const y = yAbajo(u, n), [x, , z] = mundo(u, y, n), k = i * NJb + j;
      Pb[k * 3] = x; Pb[k * 3 + 1] = y; Pb[k * 3 + 2] = z;
      UVb[k * 2] = u; UVb[k * 2 + 1] = n + Math.max(0, y - rioY(u) - 0.6);
      if (i === 0 && F.f !== undefined && F.f >= 20 && jLadera === NJb - 1) jLadera = j;
    }
  }
  const Nb = rejillaMalla(NI, NJb, Pb, true);
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJb; j++) {
    const k = i * NJb + j, u = US[i], y = Pb[k * 3 + 1], n = Pb[k * 3 + 2] - zc(u), ny = Nb[k * 3 + 1], r0 = rioY(u);
    const a1 = nAgua1(u), roca = sm(0.78, 0.55, ny);
    // orilla: grava de río (A) con manchas de grava basta (B); la ladera: tierra (A) y roca (B)
    Mb[k] = n < a1 + 4 ? cl(0.5 * sm(0.45, 0.7, fbm2(u / 2.5, n / 2.5, 3)) + 0.5 * sm(r0 + 0.25, r0 + 0.5, y) * (1 - sm(nPie(u), nPie(u) + 1.6, n))) : cl(roca + 0.3 * (fbm2(u / 6, n / 6, 3) - 0.5));
    const sec = sm(r0 + 0.08, r0 + 0.5, y), hs = sm(0.45, 0.7, fbm2(u / 4 + 2, n / 4, 3)) * (1 - roca) * sm(a1 + 3, a1 + 6, n);
    let r = 0.97 + 0.06 * sec + 0.1 * hs, g = 0.97 + 0.05 * sec + 0.05 * hs, b = 0.95 + 0.04 * sec - 0.1 * hs;
    Cb[k * 3] = r; Cb[k * 3 + 1] = g; Cb[k * 3 + 2] = b;
    Vb[k] = Math.abs(u) > 150 || n > 120 ? 0.92 : visCielo(u, y, n, Nb[k * 3], Nb[k * 3 + 1], Nb[k * 3 + 2]);
    Bb[k] = n > a1 + 6 && fueraRegion(u, n) > 0 ? fueraRegion(u, n) * densBosque(Pb[k * 3], Pb[k * 3 + 2], ny) : 0;
  }
  const attB = [['position', Pb, 3], ['normal', Nb, 3], ['uv', UVb, 2], ['color', Cb, 3], ['aMez', Mb, 1], ['aVis', Vb, 1], ['aBos', Bb, 1]];
  const lodB = { u: US, sep: sepFilas(Pb, NI, NJb, US) };
  for (const g of trozos(NI, NJb, attB, true, 0, jLadera, 48, lodB)) { const me = new THREE.Mesh(g, mOrilla); me.castShadow = me.receiveShadow = true; me.name = 'orilla'; G.add(me); }
  for (const g of trozos(NI, NJb, attB, true, jLadera, NJb - 1, 48, lodB)) { const me = new THREE.Mesh(g, mLadera); me.castShadow = me.receiveShadow = true; me.name = 'ladera'; G.add(me); }
  marca('terreno de abajo');

  // ---------------------------------------------------------------- CARRETERA: asfalto (marcas viales, rodadas y frenada en el shader)
  {
    // la última fila es el borde roto del asfalto (va en la geometría, no con discard)
    const FN = [-3.85, -3.45, -3.3, 0, 3.3, 3.45, 4.0, 4.42], NJ = FN.length, bordeAsf = u => 4.36 - 0.1 * n1(u * 1.3) - 0.04 * n1(u * 3.7 + 5);
    const yR = n => n < -3.3 ? -0.012 * (-3.3 - n) / 0.55 : n > 3.3 ? -0.012 * (n - 3.3) / 1.05 : 0;
    const P = new Float32Array(NI * NJ * 3), UV = new Float32Array(NI * NJ * 2), UN = new Float32Array(NI * NJ * 2), VV = new Float32Array(NI * NJ);
    for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
      const u = US[i], n = j === NJ - 1 ? bordeAsf(u) : FN[j], y = yR(n), [x, , z] = mundo(u, y, n), k = i * NJ + j;
      P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; UV[k * 2] = u; UV[k * 2 + 1] = n; UN[k * 2] = u; UN[k * 2 + 1] = n;
      VV[k] = Math.abs(u) < 150 ? visCielo(u, y + 0.03, n, 0, 1, 0) : 0.95;
    }
    const N = rejillaMalla(NI, NJ, P, true);
    const mAsf = parche(pbr('asfalto', 3.4, { rough: 1, aoInt: 0.8 }), { asfalto: true }, U);
    for (const g of trozos(NI, NJ, [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['aUN', UN, 2], ['aVis', VV, 1]], true)) {
      const me = new THREE.Mesh(g, mAsf); me.receiveShadow = true; me.castShadow = false; me.name = 'asfalto'; G.add(me);
    }
  }
  // ---------------------------------------------------------------- CUNETA de hormigón (lado de la montaña), en losas de 3 m
  {
    const prof = [[-3.85, -0.014], [-3.96, -0.04], [-4.3, -0.3], [-4.64, -0.045], [-4.8, 0.03]];
    const geos = [], ends = [[-ALCANCE, 10], [30.5, ALCANCE]];
    const losa = (u0, u1) => {
      const cols = Math.abs(u0) > 100 ? 3 : 2, pos = [], uv = [], col = [], vis = [], idx = [];
      for (let c = 0; c < cols; c++) {
        const u = mix(u0, u1, c / (cols - 1)); let s = 0;
        prof.forEach(([n, y], j) => {
          if (j) s += Math.hypot(n - prof[j - 1][0], y - prof[j - 1][1]);
          const [x, , z] = mundo(u, y, n); pos.push(x, y, z); uv.push(u, s);
          const fondo = 1 - Math.abs(j - 2) / 2, suc = 0.72 + 0.2 * fbm2(u / 2, j, 2) - 0.2 * fondo;
          col.push(suc, suc * 0.97, suc * 0.92); vis.push(Math.abs(u) < 150 ? visCielo(u, y + 0.05, n, 0, 1, 0) * (0.8 + 0.2 * (1 - fondo)) : 0.9);
        });
      }
      for (let c = 0; c < cols - 1; c++) for (let j = 0; j < 4; j++) { const a = c * 5 + j, b = (c + 1) * 5 + j; idx.push(a, b + 1, b, a, a + 1, b + 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aVis', new THREE.Float32BufferAttribute(vis, 1));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    for (const [a, b] of ends) for (let u = a; u < b - 0.01; u += 3) geos.push(losa(u + 0.012, Math.min(u + 3, b) - 0.012));
    for (const u of [10, 30.5]) {     // tapas donde la cuneta se corta (apartadero)
      const pos = [], vis = [], uv = [], col = [];
      for (let j = 0; j < 4; j++) for (const [n, y] of [prof[j], prof[j + 1], [prof[j + 1][0], -0.45], [prof[j][0], -0.45]]) { const [x, , z] = mundo(u, y, n); pos.push(x, y, z); uv.push(n, y); col.push(0.7, 0.68, 0.64); vis.push(0.8); }
      const idx = []; for (let j = 0; j < 4; j++) { const a = j * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3, a, a + 2, a + 1, a, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aVis', new THREE.Float32BufferAttribute(vis, 1)); g.setIndex(idx); g.computeVertexNormals(); geos.push(g);
    }
    const mCun = parche(Object.assign(pbr('hormigon', 1.6, { rough: 1 }), { vertexColors: true }), {}, U);
    const me = new THREE.Mesh(mergeGeometries(geos), mCun); me.receiveShadow = true; me.castShadow = true; me.name = 'cuneta'; G.add(me);
  }
  marca('carretera y cuneta');

  // ---------------------------------------------------------------- BIONDA (barrera de doble onda) con el tramo doblado
  // el golpe: la bionda empujada ≈ 0,48 m hacia +Z con un tramo PLANO del ancho del morro (x = U_IMP ± 0,9), donde se
  // apoya el morro aplastado del coche (B.bionda.apoyar), y un pliegue en cada esquina del morro. opts.golpe = false: recta.
  const GOLPE_ON = o.golpe !== false;
  const golpe = u => (GOLPE_ON ? Math.exp(-((Math.max(0, Math.abs(u - U_IMP) - 0.9) / 1.3) ** 2)) : 0);
  const pliegue = u => (GOLPE_ON ? Math.exp(-(((Math.abs(u - U_IMP) - 1.0) / 0.35) ** 2)) : 0);
  const YC = 0.6;
  const bionda = (() => {
    const NS = 26, perfil = [];
    for (let k = 0; k < NS; k++) { const s = k / (NS - 1), c = Math.cos(4 * Math.PI * s); perfil.push([0.155 - 0.31 * s, 0.083 * (0.5 + 0.5 * Math.sign(c) * Math.pow(Math.abs(c), 0.62)), s]); }
    perfil[0][1] += 0.012; perfil[NS - 1][1] += 0.012;
    const cols = []; for (let u = -152; u <= 152; u += (GOLPE_ON && Math.abs(u - U_IMP) < 4.5 ? 0.08 : 0.5)) cols.push(u);
    const NIb = cols.length, P = new Float32Array(NIb * NS * 3), UV = new Float32Array(NIb * NS * 2), VV = new Float32Array(NIb * NS).fill(0.85);
    const transf = (u, a, b) => {   // (a: altura relativa al centro de la onda, b: fondo) → mundo, con la deformación del golpe
      const g = golpe(u), kk = pliegue(u), th = 0.2 * g + 0.12 * kk, crush = 1 - 0.5 * kk - 0.2 * g;
      b = (b - 0.042) * crush;
      const a2 = a * Math.cos(th) - b * Math.sin(th), b2 = a * Math.sin(th) + b * Math.cos(th);
      return mundo(u, YC - 0.09 * g - 0.04 * kk + a2, N_ONDA + 0.042 + b2 + 0.48 * g + 0.06 * kk);
    };
    for (let i = 0; i < NIb; i++) for (let j = 0; j < NS; j++) {
      const [x, y, z] = transf(cols[i], perfil[j][0], perfil[j][1]), k = i * NS + j;
      P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; UV[k * 2] = cols[i] / 8; UV[k * 2 + 1] = perfil[j][2];
    }
    const N = rejillaMalla(NIb, NS, P, false);
    const galv = texGalvanizado();
    const mG = parche(new THREE.MeshStandardMaterial({ map: galv, metalness: 0.72, roughness: 0.56, side: THREE.DoubleSide }), {}, U);
    for (const g of trozos(NIb, NS, [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['aVis', VV, 1]], false, 0, NS - 1, 120)) {
      const me = new THREE.Mesh(g, mG); me.castShadow = me.receiveShadow = true; me.name = 'bionda'; G.add(me);
    }
    // postes (perfil C), separadores, tornillos y captafaros
    const piezas = [], tornillos = [], capta = [];
    const caja = (w, h, d, x, y, z) => R.uvMundo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), 0.5);
    for (let u = -150; u <= 150; u += Math.abs(u) < 40 ? 2 : 4) {
      const g = golpe(u), th = 0.62 * g, yb = yBerma(u, N_POSTE) - 0.12;
      const post = mergeGeometries([caja(0.12, 0.84 - yb, 0.006, 0, (0.72 + yb) / 2, 0), caja(0.006, 0.84 - yb, 0.055, -0.057, (0.72 + yb) / 2, 0.027), caja(0.006, 0.84 - yb, 0.055, 0.057, (0.72 + yb) / 2, 0.027),
        caja(0.07, 0.32, 0.11, 0, YC, -0.062)]);
      // giro del poste doblado alrededor de su pie (hacia +Z) y desplazamiento con la onda
      const m4 = new THREE.Matrix4().makeTranslation(...mundo(u, 0, N_POSTE - 0.03)).multiply(new THREE.Matrix4().makeTranslation(0, yb, 0)).multiply(new THREE.Matrix4().makeRotationX(th)).multiply(new THREE.Matrix4().makeTranslation(0, -yb, 0));
      piezas.push(post.applyMatrix4(m4));
      const [bx, by, bz] = transf(u, 0, 0.083 - 0.006);
      tornillos.push(new THREE.Matrix4().makeTranslation(bx, by, bz));
      if (Math.round(u) % 4 === 0 && Math.abs(u - U_IMP) > 3) {
        const [cx, cy, cz] = transf(u, 0.162, 0.07); capta.push(new THREE.Matrix4().makeTranslation(cx, cy + 0.04, cz));
      }
    }
    for (let u = -148; u <= 148; u += 4) for (const du of [-0.13, -0.045, 0.045, 0.13]) for (const a of [-0.03, 0.03]) {   // empalmes (8 tornillos)
      const [x, y, z] = transf(u + du, a, 0.083 - 0.007); tornillos.push(new THREE.Matrix4().makeTranslation(x, y, z));
    }
    const geoP = mergeGeometries(piezas); geoP.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(geoP.attributes.position.count).fill(0.8), 1));
    const mP = parche(new THREE.MeshStandardMaterial({ map: galv, metalness: 0.7, roughness: 0.6 }), {}, U);
    const postes = new THREE.Mesh(geoP, mP); postes.castShadow = postes.receiveShadow = true; postes.name = 'postes'; G.add(postes);
    const gT = new THREE.SphereGeometry(0.014, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.6);
    gT.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(gT.attributes.position.count).fill(0.8), 1));
    const imT = new THREE.InstancedMesh(gT, mP, tornillos.length); tornillos.forEach((m, k) => imT.setMatrixAt(k, m)); imT.castShadow = false; imT.receiveShadow = true; G.add(imT);
    const gC = mergeGeometries([new THREE.BoxGeometry(0.004, 0.09, 0.05).translate(0, 0, 0), new THREE.BoxGeometry(0.05, 0.012, 0.05).translate(0, -0.05, 0)]);
    gC.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(gC.attributes.position.count).fill(0.85), 1));
    const imC = new THREE.InstancedMesh(gC, parche(new THREE.MeshStandardMaterial({ color: 0xe9e9e2, roughness: 0.35 }), {}, U), capta.length);
    capta.forEach((m, k) => imC.setMatrixAt(k, m.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)))); imC.castShadow = true; imC.receiveShadow = true; G.add(imC);
    return { transf };
  })();
  marca('bionda');

  // ---------------------------------------------------------------- POZO DE REGISTRO (sin tapa) en el apartadero
  const RB = 0.39, RC = 0.6, DESP = 0.2, FONDO = 4.55;
  const yPozo = yArriba(U_POZO, N_POZO);
  U.uPozo.value.set(U_POZO, yPozo, N_POZO, 0.6);
  const pozo = await (async () => {
    const GP = new THREE.Group(); GP.name = 'pozo';
    const mHorm = parche(Object.assign(pbr('hormigon', 1.4, { rough: 1 }), { vertexColors: true }), {}, U);
    // forma de la vista del cielo desde dentro: factor de forma hacia el disco de la boca
    const DISCO = []; for (let k = 0; k < 40; k++) { const r = RB * Math.sqrt((k + 0.5) / 40), a = k * 2.39996; DISCO.push([U_POZO + r * Math.cos(a), yPozo + 0.05, N_POZO + r * Math.sin(a)]); }
    const vistaBoca = (x, y, z, nx, ny, nz) => {
      let F = 0; const A = Math.PI * RB * RB / DISCO.length;
      for (const [sx, sy, sz] of DISCO) { const dx = sx - x, dy = sy - y, dz = sz - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); F += Math.max(0, (nx * dx + ny * dy + nz * dz) / d) * Math.max(0, dy / d) * A / (Math.PI * d2); }
      return cl(1.45 * F + 0.022, 0, 1);
    };
    // cuerpo: cono excéntrico (el lado de los pates, −Z, queda vertical) y anillos de 1 m con juntas
    const ys = [-0.32, -0.44, -0.58, -0.74, -0.95]; for (let y = -0.95; y > -FONDO; ) { const yn = Math.max(y - 1, -FONDO); for (const q of [0.02, 0.25, 0.5, 0.75, 0.98]) ys.push(mix(y, yn, q)); y = yn; }
    const NA = 44, pos = [], nor = [], uv = [], col = [], vis = [], idx = [];
    const seccion = y => { const t = cl((-0.32 - y) / 0.63); return [mix(RB, RC, t), N_POZO + DESP * t]; };
    ys.forEach((y, j) => {
      const [r, cz] = seccion(y), junta = Math.min(...[-0.95, -1.95, -2.95, -3.95].map(q => Math.abs(y - q))) < 0.03;
      for (let a = 0; a <= NA; a++) {
        const th = a / NA * Math.PI * 2, cx = Math.cos(th), sz = Math.sin(th), x = U_POZO + r * cx, z = cz + r * sz, yy = yPozo + y;
        pos.push(x, yy, z); nor.push(-cx, 0, -sz); uv.push(th * 0.5, yy);
        const prof = -y / FONDO, chor = sm(0.55, 0.8, fbm2(th * 3, y * 0.4, 3)) * sm(-0.9, -1.6, y);
        let c = (0.86 - 0.3 * prof - 0.22 * chor) * (junta ? 0.55 : 1); const verde = sm(-3.6, -4.4, y);
        col.push(c * (1 - 0.15 * verde), c * (1 + 0.02 * verde), c * (0.95 - 0.25 * verde));
        vis.push(vistaBoca(x, yy, z, -cx, 0, -sz));
      }
    });
    for (let j = 0; j < ys.length - 1; j++) for (let a = 0; a < NA; a++) { const p = j * (NA + 1) + a, q = p + NA + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const gB = new THREE.BufferGeometry(); gB.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gB.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    gB.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gB.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gB.setAttribute('aVis', new THREE.Float32BufferAttribute(vis, 1)); gB.setIndex(idx);
    const mPozo = parche(Object.assign(pbr('hormigon', 1.2, { rough: 1, normal: 1.2 }), { vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), {}, U);
    const cuerpo = new THREE.Mesh(gB, mPozo); cuerpo.castShadow = cuerpo.receiveShadow = true; GP.add(cuerpo);
    // fondo con media caña (canal a lo largo de X) y un poco de agua sucia
    { const yf = yPozo - FONDO, cz = N_POZO + DESP, P2 = [], C2 = [], V2 = [], UV2 = [], I2 = [], NR = 9;
      for (let i = 0; i <= NR; i++) for (let a = 0; a <= NA; a++) {
        const r = RC * i / NR, th = a / NA * Math.PI * 2, x = U_POZO + r * Math.cos(th), z = cz + r * Math.sin(th), dzc = z - cz;
        const y = yf + 0.13 - (Math.abs(dzc) < 0.17 ? Math.sqrt(0.17 * 0.17 - dzc * dzc) * 0.9 : 0) + 0.01 * sn2(x * 6, z * 6, 2);
        P2.push(x, y, z); UV2.push(x, z); const c = 0.42 + 0.1 * fbm2(x * 4, z * 4, 2); C2.push(c * 0.95, c * 0.9, c * 0.78); V2.push(vistaBoca(x, y, z, 0, 1, 0));
      }
      for (let i = 0; i < NR; i++) for (let a = 0; a < NA; a++) { const p = i * (NA + 1) + a, q = p + NA + 1; I2.push(p, p + 1, q, p + 1, q + 1, q); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV2, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C2, 3)); g.setAttribute('aVis', new THREE.Float32BufferAttribute(V2, 1)); g.setIndex(I2); g.computeVertexNormals();
      const f = new THREE.Mesh(g, mHorm); f.receiveShadow = true; GP.add(f);
      const ga = new THREE.PlaneGeometry(2 * RC - 0.1, 0.3).rotateX(-Math.PI / 2).translate(U_POZO, yf + 0.03, cz);
      ga.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(4).fill(vistaBoca(U_POZO, yf, cz, 0, 1, 0)), 1));
      GP.add(new THREE.Mesh(ga, parche(new THREE.MeshStandardMaterial({ color: 0x2a2418, roughness: 0.06, metalness: 0 }), {}, U)));
      for (const s of [-1, 1]) {      // bocas de los tubos (entrada y salida) en los lados del canal
        const gt = new THREE.CircleGeometry(0.17, 24).rotateY(-s * Math.PI / 2).translate(U_POZO + s * (RC - 0.004), yf + 0.12, cz);
        gt.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(gt.attributes.position.count).fill(0.0), 1));
        GP.add(new THREE.Mesh(gt, parche(new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }), {}, U)));
        const gr = new THREE.RingGeometry(0.17, 0.2, 24).rotateY(-s * Math.PI / 2).translate(U_POZO + s * (RC - 0.006), yf + 0.12, cz);
        gr.setAttribute('aVis', new THREE.BufferAttribute(new Float32Array(gr.attributes.position.count).fill(0.03), 1));
        gr.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gr.attributes.position.count * 3).fill(0.4), 3));
        GP.add(new THREE.Mesh(gr, mHorm));
      }
    }
    // brocal de hormigón alrededor de la boca
    { const pr = [[RB, -0.33], [RB, 0.035], [0.43, 0.05], [0.6, 0.05], [0.66, 0.015], [0.69, -0.14]].map(([r, y]) => new THREE.Vector2(r, y));
      const g = new THREE.LatheGeometry(pr, 56).translate(U_POZO, yPozo, N_POZO);
      const p = g.attributes.position, a = new Float32Array(p.count), c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i) - U_POZO, p.getZ(i) - N_POZO); a[i] = r < RB + 0.01 && p.getY(i) < yPozo ? vistaBoca(p.getX(i), p.getY(i), p.getZ(i), -(p.getX(i) - U_POZO) / r, 0, -(p.getZ(i) - N_POZO) / r) : 0.9; c[i * 3] = 0.82; c[i * 3 + 1] = 0.8; c[i * 3 + 2] = 0.76; }
      g.setAttribute('aVis', new THREE.BufferAttribute(a, 1)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const m = new THREE.Mesh(g, parche(Object.assign(pbr('hormigon', 1.0, { rough: 1 }), { vertexColors: true, side: THREE.DoubleSide }), {}, U)); m.castShadow = m.receiveShadow = true; GP.add(m); }
    // pates (acero con polipropileno naranja), cada 30 cm en el lado vertical (−Z)
    { const geos = [], cyl = (a, b) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(0.0135, 0.0135, d.length(), 10, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; };
      for (let y = -0.52; y > -FONDO + 0.4; y -= 0.3) {
        const zw = N_POZO - RB + 0.004, yy = yPozo + y, A = V(U_POZO - 0.165, yy, zw), B = V(U_POZO - 0.165, yy + 0.01, zw + 0.14), C = V(U_POZO + 0.165, yy + 0.01, zw + 0.14), D = V(U_POZO + 0.165, yy, zw);
        geos.push(cyl(A, B), cyl(B, C), cyl(C, D));
      }
      const g = mergeGeometries(geos), p = g.attributes.position, a = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) a[i] = vistaBoca(p.getX(i), p.getY(i), p.getZ(i), 0, 0.3, 0.95);
      g.setAttribute('aVis', new THREE.BufferAttribute(a, 1));
      const m = new THREE.Mesh(g, parche(new THREE.MeshStandardMaterial({ color: 0xd2561a, roughness: 0.5 }), {}, U)); m.castShadow = m.receiveShadow = true; GP.add(m); }
    // marco de fundición en la boca y la tapa quitada, en el suelo junto al pozo (objeto escaneado de Poly Haven)
    const GLTF = [];
    try {
      const obj = await R.objeto('water_manhole_cover');
      const marco = obj.getObjectByName('water_manhole_cover_frame'), tapa = obj.getObjectByName('water_manhole_cover');
      if (marco) { marco.removeFromParent(); marco.scale.setScalar(1.3); marco.position.set(U_POZO, yPozo + 0.04, N_POZO); marco.traverse(m => { m.castShadow = m.receiveShadow = true; }); GP.add(marco); GLTF.push(marco); }
      if (tapa) { tapa.removeFromParent(); tapa.scale.setScalar(1.3); tapa.position.set(U_POZO + 0.62, yPozo - 0.012, N_POZO - 0.95); tapa.rotation.set(0.035, 0.7, -0.025); tapa.traverse(m => { m.castShadow = m.receiveShadow = true; }); GP.add(tapa); }
    } catch (e) { console.warn('sin tapa de pozo', e); }
    G.add(GP);
    return { GP, vistaBoca, marco: GLTF[0] || null };
  })();
  marca('pozo');

  // ---------------------------------------------------------------- REPISA: suelo de tierra y piedra sobre el escalón de la pared
  const repisa = (() => {
    const NUr = 74, NNr = 16, P = new Float32Array(NUr * NNr * 3), UV = new Float32Array(NUr * NNr * 2), C = new Float32Array(NUr * NNr * 3), M = new Float32Array(NUr * NNr), VV = new Float32Array(NUr * NNr);
    let centro = null;
    for (let i = 0; i < NUr; i++) {
      const u = mix(U_REP - 3.7, U_REP + 3.7, i / (NUr - 1)), nA = cara(u, Y_REP + 0.14), nB = cara(u, Y_REP - 0.1), hay = nB - nA > 0.25;
      for (let j = 0; j < NNr; j++) {
        const t = j / (NNr - 1); let n = mix(nA - 0.14, nB + 0.035, t), y;
        if (hay) y = Y_REP + 0.07 + 0.035 * sn2(u / 0.5, n / 0.5, 3) + 0.05 * sm(nA + 0.35, nA - 0.1, n) - 0.13 * sm(nB - 0.25, nB + 0.035, n);
        else { n = nA - 0.3; y = Y_REP; }
        const k = i * NNr + j; P[k * 3] = u; P[k * 3 + 1] = y; P[k * 3 + 2] = n; UV[k * 2] = u; UV[k * 2 + 1] = n;
        M[k] = cl(0.35 + 0.6 * (fbm2(u / 0.8, n / 0.8, 3) - 0.5) + 0.5 * sm(nB - 0.3, nB, n)); C[k * 3] = 0.95; C[k * 3 + 1] = 0.9; C[k * 3 + 2] = 0.82;
      }
      if (Math.abs(u - U_REP) < 0.06) centro = V(u, Y_REP + 0.07, (nA + nB) / 2);
    }
    const N = rejillaMalla(NUr, NNr, P, true);
    for (let k = 0; k < NUr * NNr; k++) VV[k] = visCielo(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], N[k * 3], N[k * 3 + 1], N[k * 3 + 2]);
    for (const g of trozos(NUr, NNr, [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['color', C, 3], ['aMez', M, 1], ['aVis', VV, 1], ['aBos', new Float32Array(NUr * NNr), 1]], true, 0, NNr - 1, 80)) {
      const me = new THREE.Mesh(g, mArriba); me.castShadow = me.receiveShadow = true; me.name = 'repisa'; G.add(me);
    }
    const nA = cara(U_REP, Y_REP + 0.14), nB = cara(U_REP, Y_REP - 0.1);
    return { centro: centro || V(U_REP, Y_REP + 0.07, (nA + nB) / 2), fondo: nB - nA };
  })();
  marca('repisa');

  // ---------------------------------------------------------------- ROCAS: bloques caídos, cantos rodados, piedras sueltas
  const geoRoca = (seed, redondo, det = 2) => {
    let g = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position, planos = [];
    for (let k = 0; k < 11; k++) { const a = h1(seed * 13 + k) * Math.PI * 2, c = 2 * h1(seed * 7 + k * 3) - 1, s = Math.sqrt(1 - c * c); planos.push([s * Math.cos(a), c, s * Math.sin(a), 0.62 + 0.3 * h1(seed * 5 + k * 11)]); }
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      let r = 1;
      if (!redondo) for (const [a, b, c, d] of planos) { const dd = x * a + y * b + z * c; if (dd > 0.05) r = Math.min(r, d / dd); }
      r *= 1 + (redondo ? 0.09 : 0.045) * sn2(x * 2.3 + seed + z, y * 2.3 - z * 1.7, 3);
      p.setXYZ(i, x * r, y * r * (redondo ? 0.6 : 0.82), z * r);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal, uv = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3), m = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const [a, b] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
      uv[i * 2] = a + seed * 0.37; uv[i * 2 + 1] = b;
      const k = 0.92 + 0.1 * sn2(p.getX(i) * 3 + seed, p.getZ(i) * 3 + p.getY(i), 2) - 0.12 * cl(-p.getY(i)); c[i * 3] = k; c[i * 3 + 1] = k * 0.98; c[i * 3 + 2] = k * 0.94;
      m[i] = sm(0.45, 0.7, fbm2(p.getX(i) * 1.5 + seed, p.getY(i) * 1.5 + p.getZ(i), 2));
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aMez', new THREE.BufferAttribute(m, 1));
    return g;
  };
  const mRoca = mezcla('caliza', 1.3, 'roca_grieta', 1.7, { satA: 0.75, satB: 0.32, tintB: [1.1, 1.08, 1.05], rough: 0.85, roughMap: true, agua: true });
  const mCanto = mezcla('caliza', 0.9, 'grava_rio', 0.9, { satA: 0.55, satB: 0.4, rough: 0.7, roughB: 0.75, agua: true, normal: 0.6 });
  const instancias = (geo, mat, lista, sombra = true, nombre = '') => {
    const n = Math.max(lista.length, 1), im = new THREE.InstancedMesh(geo.clone(), mat, n), vis = new Float32Array(n);
    lista.forEach((it, k) => { im.setMatrixAt(k, it.m); vis[k] = it.vis; im.setColorAt(k, it.col || new THREE.Color(1, 1, 1)); });
    if (!lista.length) im.setColorAt(0, new THREE.Color(1, 1, 1));
    im.count = lista.length; im.geometry.setAttribute('aVis', new THREE.InstancedBufferAttribute(vis, 1));
    im.castShadow = sombra; im.receiveShadow = true; im.frustumCulled = false; im.name = nombre; G.add(im); return im;
  };
  const matriz = (x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
  const libreCamilla = (u, n) => !(Math.abs(u - U_CUERDA) < 3.0 && n < nPie(U_CUERDA) + 3.2);   // el sitio de la camilla al pie de la cuerda, limpio
  const enRio = [];       // bloques dentro del agua (para la espuma)
  {
    const R0 = [geoRoca(1, false), geoRoca(2, false), geoRoca(3, false)], R1 = [geoRoca(4, true), geoRoca(5, true)];
    const L0 = [[], [], []], L1 = [[], []];
    let s = 0;
    // bloques caídos al pie de la pared
    for (let k = 0; k < 90; k++) {
      s++; const u = -70 + 140 * h1(s * 1.3), n = nPie(u) + 0.25 + 1.6 * Math.pow(h1(s * 2.7), 1.5);
      if (!libreCamilla(u, n)) continue;
      const sc = 0.18 + 0.75 * Math.pow(h1(s * 3.9), 2.2), y = yAbajo(u, n) + sc * 0.35;
      L0[k % 3].push({ m: matriz(u, y, n + zc(u), h1(s * 5) * 3, h1(s * 6) * 6.3, h1(s * 7) * 3, sc, sc * (0.7 + 0.4 * h1(s * 8)), sc), vis: visCielo(u, y + sc, n, 0, 1, 0) });
    }
    // bloques grandes en el río (asoman) y en la barra de enfrente
    for (let k = 0; k < 18; k++) {
      s++; const u = -65 + 130 * h1(s * 1.7), a0 = nAgua0(u), a1 = nAgua1(u), n = mix(a0 + 1, a1 - 0.8, h1(s * 2.1)), sc = 0.4 + 0.45 * h1(s * 3.3);
      const y = Math.max(yAbajo(u, n), rioY(u) - 0.55) + sc * 0.25;
      L1[k % 2].push({ m: matriz(u, y, n + zc(u), 0, h1(s * 4.4) * 6.3, 0, sc * 1.3, sc, sc * 1.1), vis: visCielo(u, y + sc, n, 0, 1, 0) * 0.9 }); enRio.push([u, n, sc * 1.25]);
    }
    for (let k = 0; k < 60; k++) {
      s++; const u = -90 + 180 * h1(s * 1.9), n = nAgua1(u) + 0.3 + 6 * h1(s * 2.3), sc = 0.2 + 0.8 * Math.pow(h1(s * 3.1), 2);
      const y = yAbajo(u, n) + sc * 0.3;
      (k % 4 ? L0[k % 3] : L1[k % 2]).push({ m: matriz(u, y, n + zc(u), h1(s * 5) * 3, h1(s * 6) * 6.3, 0, sc, sc * 0.8, sc), vis: visCielo(u, y + sc, n, 0, 1, 0) });
    }
    // peñascos en la ladera de enfrente y en el monte de encima del desmonte
    for (let k = 0; k < 40; k++) {
      s++; const u = -120 + 240 * h1(s * 1.1), lado = k % 2, sc = 0.7 + 1.8 * h1(s * 2.9);
      const n = lado ? nAgua1(u) + 8 + 40 * h1(s * 3.7) : nTalud(u) - hTal(u) / 1.6 - 2 - 30 * h1(s * 4.1);
      const y = (lado ? yAbajo(u, n) : yArriba(u, n)) + sc * 0.2;
      L0[k % 3].push({ m: matriz(u, y, n + zc(u), h1(s * 5) * 0.6, h1(s * 6) * 6.3, h1(s * 7) * 0.6, sc * 1.2, sc * 0.75, sc), vis: 0.85 });
    }
    // piedras sueltas en la berma (tras la bionda), en el apartadero y en la cuneta
    for (let k = 0; k < 70; k++) {
      s++; const u = -40 + 80 * h1(s * 1.3), sel = k % 3, sc = 0.04 + 0.1 * Math.pow(h1(s * 2.2), 2);
      const n = sel === 0 ? mix(4.45, nBorde(u) - 0.1, h1(s * 3.3)) : sel === 1 ? mix(nTalud(u) + 0.2, N_ASF0 - 0.2, h1(s * 3.3)) : -4.3 + 0.2 * (h1(s * 3.3) - 0.5);
      if (sel === 1 && apartadero(u) < 0.5) continue;
      if (sel === 2 && !hayCuneta(u)) continue;
      const y = (sel === 2 ? -0.28 : yArriba(u, n)) + sc * 0.3;
      L0[k % 3].push({ m: matriz(u, y, n, h1(s * 5) * 3, h1(s * 6) * 6.3, h1(s * 7) * 3, sc), vis: 0.85 });
    }
    R0.forEach((g, k) => instancias(g, mRoca, L0[k], true, 'rocas'));
    R1.forEach((g, k) => instancias(g, mRoca, L1[k], true, 'bolos'));
    // cantos rodados pequeños en la orilla y la barra
    const C0 = [geoRoca(6, true, 1), geoRoca(7, true, 1)], LC = [[], []];
    for (let k = 0; k < 700; k++) {
      s++; const u = -45 + 90 * h1(s * 1.37), lado = k % 3 === 0;
      const n = lado ? nAgua1(u) + 4 * h1(s * 2.9) : mix(nPie(u) + 0.15, nAgua0(u) + 0.4, Math.pow(h1(s * 2.9), 0.8));
      if (!lado && nAgua0(u) - nPie(u) < 0.5) continue;
      const sc = 0.035 + 0.11 * Math.pow(h1(s * 4.1), 2.5), y = yAbajo(u, n) + sc * 0.22;
      if (!libreCamilla(u, n) && h1(s * 9.1) < 0.7) continue;
      const tono = 0.85 + 0.3 * h1(s * 6.6);
      LC[k % 2].push({ m: matriz(u, y, n + zc(u), h1(s * 5) * 0.4, h1(s * 6) * 6.3, h1(s * 7) * 0.4, sc * 1.3, sc, sc), vis: 0.7, col: new THREE.Color(tono, tono * 0.98, tono * 0.94) });
    }
    C0.forEach((g, k) => instancias(g, mCanto, LC[k], k === 0, 'cantos'));
  }
  marca('rocas');

  // ---------------------------------------------------------------- VEGETACIÓN: pinos (dos niveles de detalle), matas y hierba seca
  const tarjeta = (A, b, up, side, w, h, cl0, cen, R) => {
    const P4 = [b.clone().addScaledVector(side, -w / 2), b.clone().addScaledVector(side, w / 2), b.clone().addScaledVector(side, w / 2).addScaledVector(up, h), b.clone().addScaledVector(side, -w / 2).addScaledVector(up, h)];
    const u0 = cl0 * 0.5, UV4 = [[u0 + 0.01, 0], [u0 + 0.49, 0], [u0 + 0.49, 1], [u0 + 0.01, 1]], k0 = A.pos.length / 3;
    P4.forEach((q, i) => {
      A.pos.push(q.x, q.y, q.z); A.uv.push(...UV4[i]);
      const d = q.clone().sub(cen), dist = d.length(); d.normalize(); d.y += 0.45; d.normalize();
      A.nor.push(d.x, d.y, d.z); const ao = cl(0.4 + 0.6 * dist / R, 0.4, 1.05); A.col.push(ao, ao, ao);
    });
    A.idx.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
  };
  const geoDe = A => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3)); g.setIndex(A.idx); return g; };
  const pinoGeo = (seed, H, lod) => {
    const mad = [], hoj = { pos: [], nor: [], uv: [], col: [], idx: [] };
    const r0 = 0.09 + 0.017 * H, hc = H * (0.44 + 0.14 * h1(seed * 3.1));
    const ix = (h1(seed * 5.1) - 0.5) * 0.06 * H, iz = (h1(seed * 6.7) - 0.5) * 0.06 * H;
    const eje = y => V(ix * Math.pow(y / H, 1.6) + 0.07 * Math.sin(y * 1.3 + seed), y, iz * Math.pow(y / H, 1.6) + 0.07 * Math.cos(y * 1.1 + seed));
    { const lados = lod ? 5 : 8, an = lod ? 4 : 9, pos = [], nor = [], uv = [], idx = [];
      for (let a = 0; a <= an; a++) {
        const y = a === 0 ? -0.4 : H * a / an * 0.97, c = eje(Math.max(y, 0)), r = r0 * (1 - 0.85 * a / an) * (a <= 1 ? 1.2 : 1);
        for (let s = 0; s <= lados; s++) { const th = s / lados * Math.PI * 2; pos.push(c.x + r * Math.cos(th), y, c.z + r * Math.sin(th)); nor.push(Math.cos(th), 0.12, Math.sin(th)); uv.push(s / lados * 2, y / 0.9); }
      }
      for (let a = 0; a < an; a++) for (let s = 0; s < lados; s++) { const p = a * (lados + 1) + s, q = p + lados + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); mad.push(g); }
    const cen = V(0, (hc + H) / 2 + 0.5, 0), crR = 0.24 * H;
    let y = hc, w = 0;
    while (y < H - 0.4) {
      const t = (y - hc) / (H - hc), nb = 3 + Math.floor(h1(seed * 9 + w) * 3);
      if (!lod || w % 2 === 0) for (let b = 0; b < nb; b++) {
        const az = (b / nb + h1(seed * 17 + w * 3 + b) * 0.35 + w * 0.37) * Math.PI * 2;
        const L = (0.35 + 0.25 * H * Math.pow(1 - t, 1.05)) * (0.75 + 0.5 * h1(seed * 23 + w * 7 + b));
        const el = mix(-0.25, 0.55, t) + 0.3 * (h1(seed * 29 + w + b * 5) - 0.5);
        const d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), base = eje(y);
        const punta = base.clone().addScaledVector(d, L).add(V(0, 0.15 * L * (1 - t), 0));
        if (!lod) {
          const g = new THREE.CylinderGeometry(0.012 + 0.005 * L, 0.022 + 0.012 * L, L, 5, 1, true).translate(0, L / 2, 0);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), punta.clone().sub(base).normalize())); g.translate(base.x, base.y, base.z); mad.push(g);
        }
        const nc = lod ? 2 : Math.max(2, Math.round(L / 0.4));
        for (let c = 0; c < nc; c++) {
          const f = 0.38 + 0.62 * c / (nc - 1), p0 = base.clone().lerp(punta, f), q = seed * 31 + w * 11 + b * 3 + c;
          const tam = (lod ? 1.55 : 0.95) * (0.8 + 0.4 * h1(q));
          const up = d.clone().add(V((h1(q * 2.1) - 0.5) * 0.5, 0.3, (h1(q * 3.3) - 0.5) * 0.5)).normalize();
          const side = V(0, 1, 0).cross(up).normalize().applyAxisAngle(up, (h1(q * 1.7) - 0.5) * 2.4);
          tarjeta(hoj, p0.clone().addScaledVector(up, -0.22 * tam), up, side, tam * 0.95, tam, c === nc - 1 || h1(q * 5.3) < 0.55 ? 0 : 1, cen, crR);
        }
      }
      y += 0.48 + 0.3 * h1(seed * 41 + w); w++;
    }
    for (let k = 0; k < (lod ? 2 : 5); k++) { const az = k * 1.9 + seed, up = V(0.4 * Math.cos(az), 1, 0.4 * Math.sin(az)).normalize(); tarjeta(hoj, eje(H - 1.0), up, V(Math.cos(az + 1.57), 0, Math.sin(az + 1.57)), 1.05, 1.15, k % 2, cen, crR); }
    const gm = mergeGeometries(mad.map(g => g.index ? g : g)), gm2 = gm.index ? gm : gm;
    return { madera: gm2, hojas: geoDe(hoj), H };
  };
  const mHoja = parche(new THREE.MeshStandardMaterial({ map: tex.pino, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78, vertexColors: true, color: new THREE.Color(0.78, 0.86, 0.72) }), { hoja: 1024 }, U);
  const mCorteza = parche(pbr('corteza_pino', 1.0, { rough: 1, ao: true }), {}, U);
  const mHierba = parche(new THREE.MeshStandardMaterial({ map: tex.hierba, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, color: new THREE.Color(0.95, 0.9, 0.82) }), { hoja: 1024 }, U);
  const arboles = [];   // {x, y, z, ry, s, v, vis, col}
  const VAR = [[11, 9.0], [12, 11.5], [13, 13.5], [14, 16]];
  if (o.arboles !== false) {
    const PASO = 6.4;
    for (let gu = -REG_U; gu < REG_U; gu += PASO) for (let gn = -REG_N; gn < REG_N; gn += PASO) {
      const q = h2(gu * 0.37 + 11, gn * 0.53 - 7), u = gu + PASO * h2(gu + 3.3, gn), n = gn + PASO * h2(gu, gn + 5.5);
      let y, ok = 0;
      if (n < nTalud(u) - hTal(u) / 1.6 - 1.4) { y = yArriba(u, n); ok = 1; }
      else if (n > nAgua1(u) + 6.5) { y = yAbajo(u, n); ok = 2; }
      if (!ok) continue;
      const f = ok === 1 ? yArriba : yAbajo, ny = 1 / Math.hypot(1, (f(u + 0.7, n) - f(u - 0.7, n)) / 1.4, (f(u, n + 0.7) - f(u, n - 0.7)) / 1.4);
      const dens = 0.45 + 0.55 * sm(0.3, 0.65, fbm2(u / 45 + 3, n / 45, 3));
      if (ny < 0.62 || q > dens) continue;
      const Ht = 7.5 + 9 * h1(q * 77.7 + u), v = Ht < 10 ? 0 : Ht < 12.5 ? 1 : Ht < 14.5 ? 2 : 3, [x, , z] = mundo(u, y, n);
      const tono = 0.82 + 0.3 * h1(q * 5.5 + 1);
      arboles.push({ x, y: y - 0.15, z, ry: h1(q * 9.9) * 6.283, s: Ht / VAR[v][1], v, vis: Math.abs(u) < 150 ? visCielo(u, y + 4, n, 0, 1, 0) : 0.95, col: new THREE.Color(tono * (0.94 + 0.12 * h1(q * 3)), tono, tono * (0.9 + 0.15 * h1(q * 4))) });
    }
    // algún pino agarrado a la pared (en una junta, lejos de la cuerda y de la repisa)
    for (const [u, y] of [[-24, -4.2], [27, -9.6], [-37, -2.8]]) { const n = cara(u, y) + 0.1; arboles.push({ x: u, y: y - 0.2, z: n, ry: u, s: 0.42, v: 0, vis: 0.7, col: new THREE.Color(0.9, 0.95, 0.85) }); }
  }
  const pinos = VAR.map(([seed, H], v) => {
    const cerca = pinoGeo(seed, H, 0), lejos = pinoGeo(seed, H, 1), mk = (geo, mat, sombra, dm) => {
      const n = Math.max(1, arboles.filter(a => a.v === v).length), im = new THREE.InstancedMesh(geo, mat, n);
      im.geometry.setAttribute('aVis', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      im.castShadow = sombra; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.name = 'pinos'; if (dm) im.customDepthMaterial = dm; G.add(im); return im;
    };
    return { cerca: [mk(cerca.madera, mCorteza, true), mk(cerca.hojas, mHoja, true)], lejos: [mk(lejos.madera, mCorteza, true), mk(lejos.hojas, mHoja, true)] };
  });
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  // cada fotograma: los pinos que se ven (o cuya sombra puede caer en lo que se ve) pasan a las instancias de cerca (< 65 m)
  // o de lejos; el resto no se pinta. Solo depende de la cámara.
  const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere();
  let dPinos = 1e9;
  function repartirArboles(cam) {
    const cnt = pinos.map(() => [0, 0]), conFr = !!cam.isCamera;
    if (conFr) { cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); _fr.setFromProjectionMatrix(_pm); }
    const dS = E ? V(-E.dir.x, 0, -E.dir.z).normalize().multiplyScalar(0.5 / Math.max(0.2, Math.tan(Math.asin(cl(E.dir.y, -1, 1))))) : V(0, 0, 0);
    dPinos = 1e9;
    for (const a of arboles) {
      const H = a.s * VAR[a.v][1];
      if (conFr) {
        _sph.center.set(a.x, a.y + 0.55 * H, a.z); _sph.radius = 0.62 * H;
        if (!_fr.intersectsSphere(_sph)) { _sph.center.set(a.x + dS.x * H, a.y, a.z + dS.z * H); _sph.radius = 0.9 * H; if (!_fr.intersectsSphere(_sph)) continue; }
      }
      const d = Math.hypot(a.x - cam.position.x, a.y - cam.position.y, a.z - cam.position.z), lod = d < 65 ? 0 : 1, P = pinos[a.v], k = cnt[a.v][lod]++;
      dPinos = Math.min(dPinos, d - 0.6 * H);
      _m.compose(V(a.x, a.y, a.z), _q.setFromEuler(_e.set(0, a.ry, 0)), V(a.s, a.s, a.s));
      for (const im of (lod ? P.lejos : P.cerca)) { im.setMatrixAt(k, _m); im.geometry.attributes.aVis.array[k] = a.vis; im.setColorAt(k, a.col); }
    }
    pinos.forEach((P, v) => { [0, 1].forEach(l => (l ? P.lejos : P.cerca).forEach(im => { im.count = cnt[v][l]; im.instanceMatrix.needsUpdate = true; im.geometry.attributes.aVis.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; })); });
  }
  // matas (enebro, coscoja): racimos de ramitas en forma de cúpula
  {
    const geoMata = seed => {
      const A = { pos: [], nor: [], uv: [], col: [], idx: [] }, cen = V(0, 0.15, 0), nT = 22;
      for (let k = 0; k < nT; k++) {
        const a = k * 2.39996 + seed, e = Math.acos(1 - 0.9 * (k + 0.5) / nT), dir = V(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a));
        const base = dir.clone().multiplyScalar(0.16).setY(0.02 + 0.1 * Math.cos(e)), up = dir.clone().add(V(0, 0.25, 0)).normalize();
        const side = V(0, 1, 0).cross(up).normalize(); if (side.lengthSq() < 0.1) side.set(1, 0, 0);
        side.applyAxisAngle(up, (h1(seed * 7 + k) - 0.5) * 2.2);
        tarjeta(A, base, up, side, 0.55, 0.58, k % 3 === 0 ? 1 : 0, cen, 0.55);
      }
      return geoDe(A);
    };
    const GM = [geoMata(1), geoMata(2), geoMata(3)], LM = [[], [], []];
    let s = 500;
    for (let gu = -95; gu < 95; gu += 2.1) for (let gn = -45; gn < 70; gn += 2.1) {
      s++; const u = gu + 2.1 * h2(gu * 1.3, gn), n = gn + 2.1 * h2(gu, gn * 1.7), q = h2(gu * 0.71 + 3, gn * 0.93);
      let y, p = 0;
      if (n > 4.95 && n < nBorde(u) - 0.15) { y = yArriba(u, n); p = 0.45; }                       // berma tras la bionda
      else if (n < nTalud(u) - 0.3 && n > nTalud(u) - 25) { y = yArriba(u, n); p = n > nTalud(u) - hTal(u) / 1.6 ? 0.2 : 0.55; }   // desmonte y monte
      else if (n > nAgua1(u) + 3.5 && n < nAgua1(u) + 45) { y = yAbajo(u, n); p = 0.5; }            // ladera de enfrente
      if (!p || q > p) continue;
      if (Math.abs(u - U_POZO) < 4 && n < 0 && n > -9) continue;                                // libre alrededor del pozo
      if (Math.abs(u - U_CUERDA) < 2.2 && n > 4.5) continue;                                     // libre en el borde de la cuerda
      const sc = 0.55 + 1.2 * Math.pow(h1(s * 3.3), 1.5), [x, , z] = mundo(u, y, n), tono = 0.7 + 0.35 * h1(s * 4.4);
      LM[s % 3].push({ m: matriz(x, y - 0.05 * sc, z, 0, h1(s * 5.5) * 6.3, 0, sc, sc * (0.75 + 0.4 * h1(s * 6)), sc), vis: Math.abs(u) < 150 ? visCielo(u, y + 0.3, n, 0, 1, 0) : 0.9, col: new THREE.Color(tono * 0.78, tono * 0.92, tono * 0.72) });
    }
    // matas en la repisa (en los extremos, sin estorbar a la camilla) y en alguna junta de la pared
    for (const [u, du] of [[U_REP - 2.6, 0.2], [U_REP + 2.5, -0.1], [U_REP + 1.9, 0.25]]) { const nA = cara(u, Y_REP + 0.14); LM[0].push({ m: matriz(u, Y_REP + 0.05, nA + 0.25 + du, 0, u, 0, 0.75, 0.6, 0.75), vis: 0.55, col: new THREE.Color(0.6, 0.72, 0.55) }); }
    GM.forEach((g, k) => instancias(g, mHoja, LM[k], true, 'matas'));   // (la sombra con alfa la hace three: map + alphaTest)
    // hierba seca: matas de gramíneas (cuatro dibujos), tres tarjetas cruzadas cada una
    const geoHierba = k => {
      const A = { pos: [], nor: [], uv: [], col: [], idx: [] }, cu = (k % 2) * 0.5, cv = k < 2 ? 0.5 : 0;
      for (let c = 0; c < 3; c++) {
        const a = c * Math.PI / 3, sx = Math.cos(a), sz = Math.sin(a), k0 = A.pos.length / 3;
        [[-0.5, 0, cu, cv], [0.5, 0, cu + 0.5, cv], [0.5, 0.55, cu + 0.5, cv + 0.5], [-0.5, 0.55, cu, cv + 0.5]].forEach(([s, h, uu, vv]) => {
          A.pos.push(s * sx, h, s * sz); A.uv.push(uu, vv); A.nor.push(0, 1, 0); const ao = 0.65 + 0.35 * h / 0.55; A.col.push(ao, ao, ao);
        });
        A.idx.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
      }
      return geoDe(A);
    };
    const GH = [0, 1, 2, 3].map(geoHierba), LH = [[], [], [], []];
    s = 900;
    for (let gu = -70; gu < 70; gu += 0.95) for (let gn = -30; gn < 45; gn += 0.95) {
      s++; const u = gu + 0.95 * h2(gu * 2.1, gn), n = gn + 0.95 * h2(gu, gn * 2.3), q = h2(gu * 0.61, gn * 0.83 + 1);
      let y, p = 0;
      if (n > 4.45 && n < nBorde(u) - 0.05) { y = yArriba(u, n); p = 0.75; }
      else if (n < N_ASF0 && n > nTalud(u) && apartadero(u) > 0.3) { y = yArriba(u, n); p = n < nTalud(u) + 1.2 ? 0.5 : 0.08; }
      else if (n < nTalud(u) - 0.2 && n > nTalud(u) - 30) { y = yArriba(u, n); p = n > nTalud(u) - hTal(u) / 1.6 ? 0.18 : 0.6; }
      else if (n > nPie(u) - 0.2 && n < nPie(u) + 0.7 && nAgua0(u) - nPie(u) > 0.8) { y = yAbajo(u, n); p = 0.3; }
      else if (n > nAgua1(u) + 2.5 && n < nAgua1(u) + 40) { y = yAbajo(u, n); p = 0.55; }
      if (!p || q > p) continue;
      if (Math.abs(u - U_POZO) < 1.3 && Math.abs(n - N_POZO) < 1.3) continue;
      if (!libreCamilla(u, n)) continue;
      const sc = 0.45 + 0.8 * h1(s * 2.7), [x, , z] = mundo(u, y, n), tono = 0.75 + 0.4 * h1(s * 3.9);
      LH[s % 4].push({ m: matriz(x, y - 0.03, z, 0, h1(s * 4.9) * 6.3, 0, sc, sc * (0.7 + 0.5 * h1(s * 5.2)), sc), vis: Math.abs(u) < 150 ? visCielo(u, y + 0.2, n, 0, 1, 0) : 0.9, col: new THREE.Color(tono, tono * 0.95, tono * 0.85) });
    }
    for (let i = 0; i < 26; i++) { const u = U_REP - 3 + 6 * h1(i * 3.3), nA = cara(u, Y_REP + 0.14), nB = cara(u, Y_REP - 0.1); if (nB - nA < 0.5 || Math.abs(u - U_REP) < 1.4) continue; const n = mix(nA + 0.05, nB - 0.1, h1(i * 5.1)); LH[i % 4].push({ m: matriz(u, Y_REP + 0.05, n, 0, i, 0, 0.6), vis: 0.5, col: new THREE.Color(1, 0.95, 0.85) }); }
    GH.forEach((g, k) => instancias(g, mHierba, LH[k], false, 'hierba'));
  }
  marca('vegetación');

  // ---------------------------------------------------------------- AGUA DEL RÍO (corre hacia −X)
  const tOla = texOlas();
  const agua = (() => {
    const cols = US.filter(u => Math.abs(u) <= 300), NIa = cols.length, NR = 46;
    const P = new Float32Array(NIa * NR * 3), PR = new Float32Array(NIa * NR), ES = new Float32Array(NIa * NR), VV = new Float32Array(NIa * NR);
    for (let i = 0; i < NIa; i++) {
      const u = cols[i], a0 = nAgua0(u), a1 = nAgua1(u), r = rioY(u);
      for (let j = 0; j < NR; j++) {
        const n = mix(a0 - 0.9, a1 + 0.9, j / (NR - 1)), [x, , z] = mundo(u, r, n), k = i * NR + j;
        P[k * 3] = x; P[k * 3 + 1] = r; P[k * 3 + 2] = z;
        const prof = r - yAbajo(u, Math.max(n, nPie(u) - 0.8));
        let esp = 0;
        // espuma: pegada a los bolos (almohada aguas arriba) y en estela aguas abajo (el agua va hacia −X); y en lo muy somero
        for (const [bu, bn, br] of enRio) {
          // (poca: el río va lento; una almohada fina aguas arriba del bolo y una estela rota aguas abajo)
          const d = Math.hypot(u - bu, n - bn), core = sm(br + 0.3, br * 0.95, d) * (0.3 + 0.7 * sm(-0.3, 0.7, (u - bu) / Math.max(d, 1e-3)));
          const estela = u < bu ? Math.exp(-(((n - bn) / (0.35 + 0.1 * (bu - u))) ** 2)) * Math.exp(-(bu - u) / 2.2) * sm(br * 0.6, br + 0.3, bu - u + br) : 0;
          esp = Math.max(esp, 0.6 * core, 0.4 * estela);
        }
        esp = Math.max(esp, 0.3 * sm(0.12, 0.02, prof) * sm(-0.05, 0.02, prof));
        PR[k] = prof; ES[k] = esp; VV[k] = Math.abs(u) < 150 ? visCielo(u, r + 0.05, n, 0, 1, 0) : 0.9;
      }
    }
    const N = new Float32Array(NIa * NR * 3); for (let k = 0; k < NIa * NR; k++) N[k * 3 + 1] = 1;
    const UV = new Float32Array(NIa * NR * 2);
    const uA = { tOla: { value: tOla }, uSonda: { value: 0 }, uBoxMin: { value: V(-80, -15, 5) }, uBoxMax: { value: V(80, 40, 30) }, uProbe: { value: V(0, -12, 14) } };
    const mA = new THREE.MeshStandardMaterial({ color: 0x0b1714, roughness: 0.04, metalness: 0, transparent: true, depthWrite: true });
    mA.onBeforeCompile = s => {
      Object.assign(s.uniforms, uA, { uT: U.uT });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aProf, aEsp, aVis; varying float vProf, vEsp, vVis; varying vec3 vW;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vProf = aProf; vEsp = aEsp; vVis = aVis; vW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      const env = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
      if (uSonda > 0.5) { vec3 rd = normalize(reflectVec), t1 = (uBoxMax - vW) / rd, t2 = (uBoxMin - vW) / rd, tf = max(t1, t2);
        reflectVec = normalize(vW + rd * min(min(tf.x, tf.y), tf.z) - uProbe); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tOla; uniform float uT, uSonda; uniform vec3 uBoxMin, uBoxMax, uProbe; varying float vProf, vEsp, vVis; varying vec3 vW;`)
        .replace('#include <envmap_physical_pars_fragment>', env)
        .replace('#include <color_fragment>', `#include <color_fragment>
float prof = max(vProf, 0.0);
float aW = 1.0 - exp(-prof * 1.2);
// espuma en hilos a lo largo de la corriente (texturas estiradas en X que corren con el agua)
float tx1 = texture2D(tOla, vec2(vW.x * 0.11 + uT * 0.33, vW.z * 1.3)).a, tx2 = texture2D(tOla, vec2(vW.x * 0.37 + uT * 0.85, vW.z * 2.9 + 0.3)).a;
float pat = tx1 * 0.55 + tx2 * 0.45;
float esp = clamp(smoothstep(0.8 - 0.45 * vEsp, 0.93 - 0.4 * vEsp, pat) * min(vEsp * 1.3, 1.0), 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.75, 0.73), esp);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.55, esp);`)
        .replace('#include <normal_fragment_maps>', `{ vec2 p = vW.xz;
  vec2 d = (texture2D(tOla, vec2(p.x * 0.3 + uT * 0.24, p.y * 0.72)).xy * 2.0 - 1.0) * 0.5
         + (texture2D(tOla, vec2(p.x * 0.9 + uT * 0.55, p.y * 1.7 + 0.3)).xy * 2.0 - 1.0) * 0.33
         + (texture2D(tOla, vec2(p.x * 2.3 + uT * 1.05, p.y * 3.6 - 0.2)).xy * 2.0 - 1.0) * 0.2;
  d *= 0.5 + 1.3 * vEsp + 0.6 * (1.0 - smoothstep(0.0, 0.3, prof));
  normal = normalize((viewMatrix * vec4(normalize(vec3(d.x, 1.0, d.y)), 0.0)).xyz); }`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= vVis; if (uSonda < 0.5) reflectedLight.indirectSpecular *= vVis;`)
        .replace('#include <opaque_fragment>', `{ float Fw = 0.02 + 0.98 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
  vec3 spec = reflectedLight.directSpecular + reflectedLight.indirectSpecular, body = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  float aE = mix(aW, 1.0, esp), A = 1.0 - (1.0 - Fw) * (1.0 - aE);
  outgoingLight = (spec + (1.0 - Fw) * aE * body) / max(A, 0.002); diffuseColor.a = A; }
#include <opaque_fragment>`);
    };
    mA.customProgramCacheKey = () => 'barrAgua';
    const geos = trozos(NIa, NR, [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['aProf', PR, 1], ['aEsp', ES, 1], ['aVis', VV, 1]], true, 0, NR - 1, 64, { u: cols, sep: sepFilas(P, NIa, NR, cols) });
    const meshes = geos.map(g => { const me = new THREE.Mesh(g, mA); me.receiveShadow = true; me.renderOrder = 2; me.name = 'agua'; G.add(me); return me; });
    return { meshes, mA, uA };
  })();
  marca('agua');

  // ---------------------------------------------------------------- CIELO (HDR 2k + detalle del JPG de 8k) y MONTAÑAS LEJANAS
  let cielo = null;
  if (E) {
    let det = null; try { det = await texCieloDetalle(o.hdri); } catch (e) { console.warn('cielo sin detalle', e); }
    const mC = new THREE.ShaderMaterial({
      uniforms: { tHdr: { value: E.hdr }, tDet: { value: det }, uRot: { value: E.rot }, uK: { value: det ? 1.6 : 0 } },
      vertexShader: `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `#include <common>
uniform sampler2D tHdr, tDet; uniform float uRot, uK; varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir); float c = cos(uRot), s = sin(uRot);
  vec2 uv = equirectUv(vec3(d.x * c - d.z * s, d.y, d.x * s + d.z * c));
  vec3 col = texture2D(tHdr, uv).rgb;
  if (uK > 0.0 && uv.y > 0.5) { vec2 ud = vec2(uv.x, (uv.y - 0.5) * 2.0);
    // derivadas sin el salto de u = 0/1 (si no, sale una raya en la costura)
    vec2 gx = dFdx(ud), gy = dFdy(ud); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5);
    float lh = pow(textureGrad(tDet, ud, gx, gy).r, 2.2), ll = pow(textureGrad(tDet, ud, gx * 4.0, gy * 4.0).r, 2.2);
    col *= clamp(pow((lh + 0.004) / (ll + 0.004), uK), 0.3, 3.0); }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`, side: THREE.BackSide, depthWrite: false, depthTest: true,
    });
    // se pinta el último de los opacos: solo se sombrean los píxeles donde no hay nada (prueba de profundidad temprana)
    cielo = new THREE.Mesh(new THREE.SphereGeometry(2900, 64, 32), mC); cielo.frustumCulled = false; cielo.renderOrder = 1e6; cielo.name = 'cielo'; G.add(cielo);
  }
  {
    const radios = []; for (let r = 360; r < 2750; r *= 1.045) radios.push(r); radios.push(2750);
    const NA = 240, NIr = NA + 1, NJr = radios.length, P = new Float32Array(NIr * NJr * 3), C = new Float32Array(NIr * NJr * 3), Bo = new Float32Array(NIr * NJr), VV = new Float32Array(NIr * NJr).fill(1), UV = new Float32Array(NIr * NJr * 2);
    for (let i = 0; i < NIr; i++) for (let j = 0; j < NJr; j++) {
      const a = i / NA * Math.PI * 2, r = radios[j], x = r * Math.cos(a), z = r * Math.sin(a), n = z - zc(x), k = i * NJr + j;
      const dentro = Math.abs(x) < ALCANCE && Math.abs(n) < ALCANCE;
      P[k * 3] = x; P[k * 3 + 1] = relieve(x, z) - (dentro ? 6 : 0); P[k * 3 + 2] = z;
    }
    const N = rejillaMalla(NIr, NJr, P, false);
    for (let k = 0; k < NIr * NJr; k++) {
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], ny = N[k * 3 + 1];
      // matorral y tierra (oliva oscuro, pardo) y la roca caliza (gris claro algo cálido) en lo muy empinado y en las cumbres
      const roca = cl(sm(0.7, 0.52, ny) + 0.45 * sm(0.62, 0.8, fbm2(x / 140, z / 140, 3)) * sm(150, 420, y)), hs = fbm2(x / 70 + 3, z / 70, 3);
      C[k * 3] = mix(mix(0.08, 0.14, hs), 0.27, roca); C[k * 3 + 1] = mix(mix(0.078, 0.115, hs), 0.26, roca); C[k * 3 + 2] = mix(mix(0.045, 0.07, hs), 0.235, roca);
      Bo[k] = densBosque(x, z, ny) * (1 - roca);
    }
    const mL = parche(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { lejos: true, copas: true }, U);
    for (const g of trozos(NIr, NJr, [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['color', C, 3], ['aBos', Bo, 1], ['aVis', VV, 1]], false, 0, NJr - 1, 40)) {
      const me = new THREE.Mesh(g, mL); me.name = 'lejos'; G.add(me);
    }
    // faldones en los bordes del terreno detallado (tapan rendijas con el anillo)
    const faldon = (P, NIx, NJx, lista, mat, attrs) => {
      const pos = [], idx = [], extra = attrs.map(() => []);
      lista.forEach(([i, j], q) => {
        const k = i * NJx + j; pos.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], P[k * 3], P[k * 3 + 1] - 60, P[k * 3 + 2]);
        attrs.forEach(([, A, s], w) => { for (let t = 0; t < 2; t++) for (let c = 0; c < s; c++) extra[w].push(A[k * s + c]); });
        if (q) { const a = (q - 1) * 2, b = q * 2; idx.push(a, b, a + 1, b, b + 1, a + 1, a, a + 1, b, b, a + 1, b + 1); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      attrs.forEach(([nm, , s], w) => g.setAttribute(nm, new THREE.Float32BufferAttribute(extra[w], s))); g.setIndex(idx);   // (normal: la del borde del terreno)
      const me = new THREE.Mesh(g, mat); me.name = 'faldon'; G.add(me);
    };
    const bordes = (NIx, NJx) => [[...Array(NJx).keys()].map(j => [0, j]), [...Array(NJx).keys()].map(j => [NIx - 1, j]), [...Array(NIx).keys()].map(i => [i, NJx - 1])];
    for (const l of bordes(NI, NJa)) faldon(Pa, NI, NJa, l, mArriba, [['normal', Na, 3], ['color', Ca, 3], ['uv', UVa, 2], ['aMez', Ma, 1], ['aVis', Va, 1], ['aBos', Ba, 1]]);
    for (const l of bordes(NI, NJb)) faldon(Pb, NI, NJb, l, mLadera, [['normal', Nb, 3], ['color', Cb, 3], ['uv', UVb, 2], ['aMez', Mb, 1], ['aVis', Vb, 1], ['aBos', Bb, 1]]);
  }
  marca('cielo y lejos');

  // ---------------------------------------------------------------- CORTE del pozo (vista de lado): tapas de tierra y roca
  const tapasCorte = (() => {
    const GT = new THREE.Group(); GT.visible = false; GT.name = 'corte';
    const x0 = U_POZO - 2.6, x1 = U_POZO + 2.6, z0 = N_POZO, yb = yPozo - 6.2;
    // media cuerda del pozo en el plano del corte (z = N_POZO): el cono es excéntrico (centro en N_POZO + DESP·t)
    const seccion = y => { const t = cl((-0.32 - (y - yPozo)) / 0.63), r = mix(RB, RC, t); return Math.sqrt(Math.max(r * r - (DESP * t) ** 2, 0)); };
    const cuadro = (pts, nrm) => { const g = new THREE.BufferGeometry(), pos = [], uv = [], col = [], mz = [], vis = [];
      for (const [x, y, z] of pts) { pos.push(x, y, z); uv.push(nrm[0] ? z : x, y); const k = 0.7 + 0.15 * fbm2(x * 2 + z * 2, y * 2, 2); col.push(k, k * 0.95, k * 0.88); mz.push(sm(yPozo - 0.8, yPozo - 1.6, y)); vis.push(0.55); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('aMez', new THREE.Float32BufferAttribute(mz, 1)); g.setAttribute('aVis', new THREE.Float32BufferAttribute(vis, 1));
      const idx = []; for (let k = 1; k < pts.length - 1; k++) idx.push(0, k, k + 1); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getZ(0) * nrm[2] + g.attributes.normal.getX(0) * nrm[0] + g.attributes.normal.getY(0) * nrm[1] < 0) { g.setIndex(idx.map((v, q) => idx[q - (q % 3) + 2 - (q % 3)])); g.computeVertexNormals(); }
      return g; };
    const geos = [];
    // cara principal (z = N_POZO) a los dos lados del pozo, en tiras de 0,1 m siguiendo el perfil del cono
    for (let y = yPozo; y > yb + 0.001; y -= 0.1) {
      const y2 = Math.max(y - 0.1, yb), dentro = y2 >= yPozo - FONDO - 0.02;
      const ra = dentro ? seccion(y) : 0, rb = dentro ? seccion(y2) : 0;
      for (const s of [-1, 1]) geos.push(cuadro([[U_POZO + s * ra, y, z0], [s < 0 ? x0 : x1, y, z0], [s < 0 ? x0 : x1, y2, z0], [U_POZO + s * rb, y2, z0]], [0, 0, 1]));
    }
    for (const x of [x0, x1]) geos.push(cuadro([[x, 0.05, z0], [x, 0.05, z0 + 9], [x, yb, z0 + 9], [x, yb, z0]], [x < U_POZO ? 1 : -1, 0, 0]));
    geos.push(cuadro([[x0, yb, z0], [x1, yb, z0], [x1, yb, z0 + 9], [x0, yb, z0 + 9]], [0, 1, 0]));
    const me = new THREE.Mesh(mergeGeometries(geos.map(g => g.toNonIndexed())), mezcla('tierra_seca', 1.5, 'caliza', 2.0, { satA: 0.7, satB: 0.6, rough: 1 }));
    me.material.side = THREE.DoubleSide; GT.add(me); G.add(GT); return GT;
  })();

  // ================================================================ ANCLAJES
  const yB = yBorde(U_CUERDA), nB = nBorde(U_CUERDA), nCu = nB + 1.15;
  // cara de la bionda (las crestas, del lado de la carretera) a lo largo de x: media de las dos crestas
  const caraBionda = x => (bionda.transf(x, 0.0775, 0)[2] + bionda.transf(x, -0.0775, 0)[2]) / 2;
  // pone un objeto (p. ej. el coche de camillas_carretera.js) con su plano local (punto pL, normal nL hacia fuera) sobre la
  // cara de la bionda en x: gira en Y para que nL apunte a +Z y lo mueve para que pL caiga en la cara (y del objeto = 0)
  function apoyar(obj, pL, nL, x = U_IMP) {
    const th = Math.atan2(nL.z, nL.x) - Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
    obj.rotation.set(0, th, 0);
    obj.position.set(x - (pL.x * c + pL.z * s), 0, caraBionda(x) - (-pL.x * s + pL.z * c));
    return obj;
  }
  // el coche de camillas_carretera.js por defecto (morro x = 2,33, hundido 0,15, angBionda 0,24): su sitio exacto
  const sitioCoche = apoyar(new THREE.Object3D(), V(2.33 - 0.15, 0.6, 0), V(Math.cos(0.24), 0, Math.sin(0.24)));
  const B = {
    G, E, U, LOG, texturas: tex,
    carreteraY: 0, rioY, normalPared: V(0, 0, 1),
    cocheSitio: { pos: sitioCoche.position.clone(), rotY: sitioCoche.rotation.y },
    // la bionda: en el tramo recto (x de x0 a x1) la cara de las crestas es el plano z = zG; crestas a yCrestas, la onda
    // entre y0 e y1. Más allá de ±110 sigue curvándose hacia +Z hasta ±152. golpe: el tramo empujado por el coche (cara
    // plana a z = golpe.zG entre golpe.plano[0] y [1]; deformada entre golpe.x0 y x1); null con opts.golpe = false.
    // caraZ(x): z de la cara en cualquier x. apoyar(obj, pLocal, nLocal, x = golpe.x): ver arriba (para el coche:
    // B.bionda.apoyar(C.G, C.biondaLocal, C.biondaNormal)).
    bionda: {
      zG: N_ONDA, yCrestas: [YC - 0.0775, YC + 0.0775], yCentro: YC, y0: YC - 0.155, y1: YC + 0.155, x0: -110, x1: 110,
      postesZ: N_POSTE - 0.03,       // postes en las x pares: cada 2 m si |x| < 40, cada 4 m más allá
      golpe: GOLPE_ON ? { x: U_IMP, zG: caraBionda(U_IMP), plano: [U_IMP - 0.9, U_IMP + 0.9], x0: U_IMP - 4, x1: U_IMP + 4 } : null,
      caraZ: caraBionda, apoyar,
    },
    autobombaSitio: { pos: V(-11.6, 0, 1.62), rotY: 0 },
    asfaltoHerido: V(6.5, 0, -1.65),
    tableroSitio: V(-4.2, 0, -1.85),
    paredArriba: V(U_CUERDA, yB, nB),
    cuerdaArriba: V(U_CUERDA, yB, nCu),
    paredAbajo: V(U_CUERDA, yAbajo(U_CUERDA, nCu), nCu),
    repisa: repisa.centro, repisaFondo: repisa.fondo, repisaLargo: 4.4,
    pozoBoca: V(U_POZO, yPozo + 0.05, N_POZO), pozoFondo: V(U_POZO, yPozo - FONDO + 0.13, N_POZO + DESP), pozoRadio: RB,
    alturaSuelo: (x, z) => alturaH(x, z - zc(x)),
    // fracción del cielo que ve un punto (0…1; dentro del pozo, la que entra por la boca): para oscurecer lo que se ponga
    // en sitios encajonados, p. ej. material.envMapIntensity = B.luzCielo(p) (personas y camillas en el pozo o al pie de la pared)
    luzCielo(p) {
      if (p.y < yPozo - 0.05 && Math.hypot(p.x - U_POZO, p.z - N_POZO - DESP / 2) < RC + 0.15) return pozo.vistaBoca(p.x, p.y, p.z, 0, 1, 0);
      return visCielo(p.x, p.y + 0.3, p.z - zc(p.x), 0, 1, 0);
    },
    pozoCorte(on) { U.uCorte.value.w = on ? 1 : 0; tapasCorte.visible = !!on; if (pozo.marco) pozo.marco.visible = !on; },
    set,
  };
  // pozo cortado: las piezas del pozo (materiales con parche) también se cortan; una sola vez por material. Sus sombras
  // también (la mitad de delante, quitada, ya no tapa el sol: con el corte entra la luz como en una zanja abierta)
  const dCorte = depthParche({ corte: true }, U);
  pozo.GP.traverse(m => {
    if (m.isMesh && m.castShadow && !m.customDepthMaterial) m.customDepthMaterial = dCorte;
    const mt = m.isMesh && m.geometry.attributes.aVis ? m.material : null;
    if (!mt || mt.userData.corte) return;
    mt.userData.corte = true;
    const key = mt.customProgramCacheKey(), prev = mt.onBeforeCompile;
    // (con el corte abierto entra la luz del cielo por el lado: la luz horneada de dentro del pozo ya no vale)
    mt.onBeforeCompile = (s, r) => { prev(s, r); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (uCorte.w > 0.5 && abs(vW.x - uCorte.x) < uCorte.y && vW.z > uCorte.z && vW.z < uCorte.z + 9.0 && vW.y < 1.5) discard;`)
      .replace('reflectedLight.indirectDiffuse *= vVis; reflectedLight.indirectSpecular *= vVis;', `float bVisC = uCorte.w > 0.5 ? max(vVis, 0.42) : vVis;
reflectedLight.indirectDiffuse *= bVisC; reflectedLight.indirectSpecular *= bVisC;`); };
    mt.customProgramCacheKey = () => key + 'C';
  });

  // ================================================================ POR FOTOGRAMA
  let sondaHecha = false;
  const _o = new THREE.Object3D();
  function sombraCaja(cen, r) {     // sombra fija: cubo de lado 2r alrededor de cen (para la sonda del agua; no depende de la cámara)
    const L = E.sol;
    L.target.position.copy(cen); L.position.copy(cen).addScaledVector(E.dir, 450); L.updateMatrixWorld(); L.target.updateMatrixWorld();
    const c = L.shadow.camera; c.left = -r; c.right = r; c.bottom = -r; c.top = r; c.near = 1; c.far = 450 + 2 * r; c.updateProjectionMatrix();
    L.shadow.normalBias = Math.max(0.012, 2 * r / L.shadow.mapSize.x * 1.6); L.shadow.bias = -0.00015;
  }
  function ajustarSombra(cam) {
    cam.updateMatrixWorld();
    const dir = cam.getWorldDirection(V()), p = cam.position;
    let d0 = 80; for (let t = 0.5; t < 400; t *= 1.06) { const q = p.clone().addScaledVector(dir, t); if (q.y < B.alturaSuelo(q.x, q.z)) { d0 = t; break; } }
    const dMax = cl(d0 * 1.7 + 2, 9, 130);
    const ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect, pts = [];
    for (const d of [Math.max(cam.near, 0.05), dMax]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) pts.push(V(sx * tx * d, sy * ty * d, -d).applyMatrix4(cam.matrixWorld));
    const cen = pts.reduce((a, b) => a.add(b), V()).multiplyScalar(1 / pts.length);
    const L = E.sol;
    L.target.position.copy(cen); L.position.copy(cen).addScaledVector(E.dir, 450); L.updateMatrixWorld(); L.target.updateMatrixWorld();
    _o.position.copy(L.position); _o.lookAt(cen); _o.updateMatrixWorld();
    const inv = _o.matrixWorld.clone().invert(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = -1e9;
    // (el +Z local de _o apunta hacia cen: v.z es la distancia desde la luz)
    for (const q of pts) { const v = q.clone().applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z1 = Math.max(z1, v.z); }
    const c = L.shadow.camera, mg = 0.5 + 0.02 * (x1 - x0);
    // la cámara de la sombra mira hacia −Z local con «arriba» +Y: x de la vista = derecha (los signos de lookAt de Object3D y de cámara difieren)
    c.left = -x1 - mg; c.right = -x0 + mg; c.bottom = y0 - mg; c.top = y1 + mg; c.near = 1; c.far = z1 + 60; c.updateProjectionMatrix();
    const texel = (x1 - x0 + 2 * mg) / L.shadow.mapSize.x;
    L.shadow.normalBias = Math.max(0.012, texel * 1.6); L.shadow.bias = -0.00015;
  }
  function capturarSonda(rend) {
    let root = G; while (root.parent) root = root.parent;
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.5, 3500, rt);
    const pu = U_CUERDA - 6, pn = (nAgua0(pu) + nAgua1(pu)) / 2, pr = V(pu, rioY(pu) + 2.2, pn);
    cc.position.copy(pr); cc.updateMatrixWorld(true);
    // estado fijo para la captura (determinista: no depende de qué fotograma se pinta primero)
    U.uT.value = 0; U.uCam.value.copy(pr); repartirArboles({ position: pr }); if (E) sombraCaja(V(pu, rioY(pu) + 8, pn), 90);
    agua.meshes.forEach(m => { m.visible = false; }); if (cielo) cielo.position.copy(pr);
    cc.update(rend, root);
    agua.meshes.forEach(m => { m.visible = true; });
    agua.mA.envMap = rt.texture; agua.mA.needsUpdate = true; agua.uA.uSonda.value = 1; agua.uA.uProbe.value.copy(pr);
    agua.uA.uBoxMin.value.set(-90, rioY(0) - 0.3, nPie(0) - 0.3); agua.uA.uBoxMax.value.set(90, 45, nAgua1(0) + 12);
    sondaHecha = true;
  }
  // orden de pintado de delante a atrás (los píxeles tapados no se sombrean): baldosas por la distancia a su esfera,
  // las instancias por la de su conjunto. Lo demás de la escena (renderOrder 0) va antes; el cielo, el último.
  const ORDEN = [];
  G.traverse(m => {
    if (!m.isMesh || m === cielo || m.material.transparent) return;
    if (m.isInstancedMesh) { if (m.name !== 'pinos') { m.computeBoundingSphere(); ORDEN.push({ m, s: m.boundingSphere }); } else ORDEN.push({ m, pinos: true }); }
    else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); ORDEN.push({ m, s: m.geometry.boundingSphere, mw: m.matrixWorld }); }
  });
  const _c = V(0, 0, 0);
  function ordenar(cam) {
    for (const it of ORDEN) {
      if (it.pinos) { it.d = dPinos; continue; }
      _c.copy(it.s.center); if (it.mw) { it.m.updateMatrixWorld(); _c.applyMatrix4(it.m.matrixWorld); }
      it.d = Math.max(0, _c.distanceTo(cam.position) - it.s.radius);
      // lo enorme (montes del fondo, faldones) al final: con la cámara dentro de su esfera saldría el primero y se
      // sombrearía entero aunque luego lo tape la pared
      if (it.s.radius > 150) it.d = 1e5 + it.s.radius;
    }
    ORDEN.sort((a, b) => a.d - b.d).forEach((it, k) => { it.m.renderOrder = 10 + k; });
  }
  ORDEN.forEach(it => { it.r0 = it.m.renderOrder; });
  // abajo, junto al río, sale más barato el orden normal de three.js (por material): la pared, que lo tapa casi todo,
  // se pinta la primera (medido: 0,88 s frente a 1,15 s); arriba y desde el aire, de delante a atrás (1,47 s frente a 1,76 s)
  function sinOrden() { for (const it of ORDEN) it.m.renderOrder = it.r0; }
  function set(t, cam, rend) {
    if (!sondaHecha && rend && o.sonda !== false) capturarSonda(rend);
    U.uT.value = t;
    if (cam) {
      U.uCam.value.copy(cam.position);
      repartirArboles(cam);
      if (E) ajustarSombra(cam);
      if (cielo) cielo.position.copy(cam.position);
      if (cam.position.y > rioY(cam.position.x) + 4) ordenar(cam); else sinOrden();
    }
  }
  repartirArboles({ position: V(0, 5, 0) });
  marca('listo');
  let tri = 0; G.traverse(m => { if (m.isMesh && m.geometry && m.visible) { const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tri += m.isInstancedMesh ? n * m.count : n; } });
  B.triangulos = Math.round(tri);
  return B;
}
