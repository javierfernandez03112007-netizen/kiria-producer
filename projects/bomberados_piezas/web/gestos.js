// LOS GESTOS de los tres acoples: dónde está cada racor, cada pieza y cada mano en cada instante. Es el CONTRATO entre linea.js (pone los objetos) y
// acopla.js (los bomberos B1, B2 y B3: sus manos van a donde dice «mano»). Sin THREE: listas [x, y, z]. TODO es función pura de t.
//   const G = makeGestos(S);
//   G.obj(n, t) → n = 1, 2, 3: { A, P, B } y en el 3 { A, P, I, D }. Cada uno { p, d, giro }:
//        A = racor de la manguera que viene del camión · B (I y D en el 3: izquierda y derecha) = racor de la que sigue · P = la pieza (p = su centro)
//        p = centro de la CARA del racor · d = hacia dónde mira esa cara (en P, hacia dónde va el agua) · giro = vuelta sobre su eje (rad; 0 = enganchado; ENG de piezas.js para soltar)
//   G.mano(quien, lado, t) → { p, e, k }: el puño en p, agarrando un cilindro de eje e; k 0–1 = cuánto manda ese agarre (0: el brazo va suelto)
//   G.puesta(n, t) → 0 / 1 (la pieza ya une las dos mangueras) · G.palanca(t) → { p, e, a }: el puño del maneral de la bomba · G.maneral(t) → { p, e }: la punta del maneral derecho de la bifurcación
//   G.posada[n]: desde ese instante la pieza está donde dice «obj»; antes la lleva su bombero en la mano → M.acopla.pieza(n, t) → { p, d } (o null)
// Coordenadas propias de cada hueco: [s, h, l] = metros a lo largo del agua, altura y hacia la cámara (en el 3, hacia la derecha).
import { cl, mx, sm, kf, e3 } from './estado.js';
import { HUECOS, PALANCA } from './sitios.js';

export const LARGO = { 1: [0.070, 0.070], 2: [0.052, 0.052], 3: [0.085, 0.160] };           // del centro de la pieza a su boca de entrada y a la de salida (MED de piezas.js)
const A22 = 22 * Math.PI / 180, SUELO = { 1: 0.072, 2: 0.055, 3: 0.0545 }, G45 = 30 * Math.PI / 180, GST = 42 * Math.PI / 180;

export function makeGestos(S) {
  const { T, TB } = S, M = {};
  for (const n of [1, 2, 3]) { const { p, d } = HUECOS[n]; M[n] = { p, d, n: n === 3 ? [1, 0, 0] : d[0] > 0 ? [-d[2], 0, d[0]] : [d[2], 0, -d[0]] }; }
  const mundo = (n, [s, h, l]) => { const { p, d, n: u } = M[n]; return [p[0] + d[0] * s + u[0] * l, h, p[2] + d[2] * s + u[2] * l]; };
  const rumbo = (n, a) => { const { d } = M[n], c = Math.cos(a), s = Math.sin(a); return [d[0] * c - d[2] * s, 0, d[0] * s + d[2] * c]; };       // d girado «a» (+ hacia la derecha del agua)
  const neg = v => v.map(x => -x), H = n => HUECOS[n].alto;

  // ---------------------------------------------------------------- huecos 1 y 2: comparar las bocas · coger la pieza · CLAC · CLAC · posar
  const { a1, b1, a2, b2, a3, b3, b3d, coge1, coge2, coge3, choca1, choca2 } = TB;
  const DOS = {
    1: { a: a1, b: b1, coge: coge1, posa: [b1 + 0.48, b1 + 0.86], eng: [G45, G45], piso: [0.16, SUELO[1], -0.27],          // posa: la deja en el suelo cuando el nombre ya se ha leído con la pieza a la vista
      A: [[T.gorda - 0.2, [-0.27, SUELO[1], 0]], [T.gorda + 0.2, [-0.1, H(1), 0]], [T.fina - 0.05, [-0.1, H(1), 0]], [T.fina + 0.2, [-0.07, H(1), 0]]],
      B: [[T.otra - 0.32, [0.27, 0.052, 0]], [T.otra + 0.08, [0.1, H(1), 0]], [T.fina - 0.05, [0.1, H(1), 0]], [T.fina + 0.2, [0.0, H(1), 0]]] },
    2: { a: a2, b: b2, coge: coge2, posa: [b2 + 0.5, b2 + 0.84], eng: [G45, GST], piso: [0.14, SUELO[2], -0.27],
      A: [[T.igual - 0.2, [-0.27, 0.052, 0]], [T.gordas - 0.12, [-0.052, H(2), 0]]],
      B: [[T.igual - 0.12, [0.27, 0.055, 0]], [T.gordas - 0.06, [0.052, H(2), 0]], [choca1 - 0.16, [0.05, H(2), 0]], [choca1, [-0.03, H(2), 0]], [choca1 + 0.13, [0.03, H(2), 0]], [choca2 - 0.15, [0.03, H(2), 0]], [choca2, [-0.03, H(2), 0]], [choca2 + 0.16, [0.045, H(2), 0]]] },
  };
  function dos(n, t) {
    const q = DOS[n], [la, lb] = LARGO[n], baja = sm(q.posa[0], q.posa[1], t), h0 = H(n), y = mx(h0, SUELO[n], baja), tir = Math.exp(-Math.pow((t - q.b - 0.17) / 0.05, 2)) * 0.006, cla = (c, a) => Math.max(0, t - c) < 0.12 && t > c ? a * Math.sin((t - c) * 90) * Math.exp(-(t - c) * 28) : 0;
    const A = kf(t, q.A).slice(), v = cla(q.a, 0.003) + cla(q.b, 0.003);
    if (t > q.coge) A[0] = mx(A[0], -la, sm(q.coge, q.coge + 0.3, t)); if (t > q.b) A[1] = y;
    // la pieza: del suelo a la boca de A (a 3 cm), empuja y gira
    const cero = [A[0] + la, A[1], 0], sep = [cero[0] + 0.035, cero[1], 0], P = t < q.coge + 0.24 ? q.piso : kf(t, [[q.coge + 0.24, q.piso], [q.a - 0.18, sep], [q.a - 0.09, cero]]), gP = q.eng[0] * (1 - sm(q.a - 0.09, q.a, t)), yaw = 0.5 * (1 - sm(q.coge + 0.24, q.a - 0.2, t));
    // la que sigue: comparada con A, apartada al suelo mientras se coge la pieza y, luego, a la boca de salida
    const espera = [0.27, n === 1 ? 0.052 : 0.055, 0], fin = [cero[0] + la - la + lb + tir, A[1], 0], B = t < q.coge ? kf(t, q.B) : kf(t, [[q.coge, kf(q.coge, q.B)], [q.coge + 0.26, espera], [q.a + 0.18, espera], [q.b - 0.2, [fin[0] + 0.035, h0, 0]], [q.b - 0.1, [fin[0], h0, 0]]]);
    if (t >= q.b - 0.1) { B[0] = fin[0]; B[1] = A[1]; } const gB = q.eng[1] * (1 - sm(q.b - 0.1, q.b, t)) + (n === 2 && t < q.coge ? 0.2 * (sm(choca2 - 0.1, choca2, t) - sm(choca2, choca2 + 0.14, t)) : 0);
    const D = M[n].d, w = p => { const o = mundo(n, p); o[1] += v; return o; };
    return { A: { p: w(A), d: D, giro: 0 }, P: { p: w(P), d: rumbo(n, yaw), giro: gP }, B: { p: w(B), d: neg(D), giro: gB } };
  }
  // ---------------------------------------------------------------- hueco 3: la entrada en el aire, se posa y entran las dos salidas
  const ALZA = 0.26, PISO3 = [0.02, SUELO[3], -0.46];
  const salida = (sg, k = 0) => [Math.cos(A22) * (LARGO[3][1] + k), SUELO[3], sg * Math.sin(A22) * (LARGO[3][1] + k)];        // la boca de cada salida (sg −1 izquierda, +1 derecha), a «k» metros por delante de ella
  function tres(t) {
    const la = LARGO[3][0], baja = sm(a3 + 0.06, a3 + 0.3, t), y = mx(ALZA, SUELO[3], baja), A = kf(t, [[T.manguera3 - 0.15, [-0.3, 0.055, 0]], [T.manguera3 + 0.25, [-la, ALZA, 0]]]).slice(); if (t > a3) A[1] = y;
    const P = t < coge3 + 0.1 ? PISO3 : kf(t, [[coge3 + 0.1, PISO3], [a3 - 0.2, [0.035, ALZA, 0]], [a3 - 0.1, [0, ALZA, 0]]]).slice(); if (t >= a3 - 0.1) { P[0] = 0; P[1] = A[1]; }
    const yaw = -0.35 * (1 - sm(coge3 + 0.1, a3 - 0.25, t)), o = { A: { p: mundo(3, A), d: M[3].d, giro: GST * (1 - sm(a3 - 0.1, a3, t)) }, P: { p: mundo(3, P), d: rumbo(3, yaw), giro: 0 } };
    for (const [c, sg, tc] of [['I', -1, b3], ['D', 1, b3d]]) { const s = kf(t, [[tc - 0.36, 0.17], [tc - 0.1, 0]]), g = GST * (1 - sm(tc - 0.1, tc, t)) - (c === 'I' ? 0.035 * S.tiron(t) : 0); o[c] = { p: mundo(3, salida(sg, s)), d: neg(rumbo(3, sg * A22)), giro: g }; }
    return o;
  }
  // la ola al pasar: cada pieza, con sus racores, da un saltito de 1,2 cm
  const salto = (n, t) => { const u = (t - TB['h' + n]) / 0.22; return u <= 0 || u >= 1 ? 0 : 0.012 * Math.sin(Math.PI * Math.pow(u, 0.7)); };
  const obj = (n, t) => { const o = n === 3 ? tres(t) : dos(n, t), y = salto(n, t); if (y) for (const k in o) o[k].p[1] += y; return o; };
  // el maneral de la bomba: cruzado (hacia la fachada) = cerrado; hacia abajo = abierto. k: cuánto lo agarra el de la bomba con la derecha
  const palanca = t => { const { p, r } = PALANCA, a = Math.PI / 2 * S.bomba(t); return { p: [p[0] + 0.05, p[1] - r * Math.sin(a), p[2] - r * Math.cos(a)], e: [1, 0, 0], a, k: 1 }; };
  const puesta = (n, t) => +(t >= [0, b1, b2, b3][n]);

  // la llave de la salida DERECHA (en la pieza es i = 1, la amarilla): abierta, a lo largo del tubo; cerrada, cruzada hacia fuera. → { p: donde se coge el maneral, e: su eje }
  const maneral = t => { const { P } = tres(t), v = rumbo(3, A22), q = [P.p[0] + v[0] * 0.096, P.p[1] + 0.07, P.p[2] + v[2] * 0.096], a = A22 + (1 - S.llaveD(t)) * Math.PI / 2, d = rumbo(3, a); return { p: [q[0] + d[0] * 0.095, q[1], q[2] + d[2] * 0.095], e: d }; };
  // ---------------------------------------------------------------- las manos. at(o, a): el punto a «a» metros POR DETRÁS de la cara del racor (donde se agarra), con el eje
  const at = (o, a) => ({ p: [0, 1, 2].map(i => o.p[i] - o.d[i] * a), e: o.d }), en = (o, s, h = 0) => ({ p: [o.p[0] + o.d[0] * s, o.p[1] + h, o.p[2] + o.d[2] * s], e: o.d });
  // tramos [[t0, función(t) → agarre], …]: la mano pasa de un agarre al siguiente en «d» segundos y está suelta (k = 0) antes del primero y después de t1
  const ruta = (R, t0, t1) => t => { if (t < t0 - 0.35 || t > t1 + 0.4) return null; let i = 0; while (i < R.length - 1 && t >= R[i + 1][0]) i++; let g = R[i][1](t); if (i && t < R[i][0] + (R[i][2] ?? 0.16)) { const u = sm(R[i][0], R[i][0] + (R[i][2] ?? 0.16), t), a = R[i - 1][1](t); g = { p: a.p.map((x, j) => mx(x, g.p[j], u) + (j === 1 ? 0.05 * Math.sin(Math.PI * u) : 0)), e: a.e.map((x, j) => mx(x, g.e[j], u)) }; } return { ...g, k: sm(t0 - 0.35, t0, t) * (1 - sm(t1, t1 + 0.4, t)) }; };
  const suelta1 = DOS[1].posa[1] + 0.02, suelta2 = DOS[2].posa[1] + 0.02, suelta3 = b3d + 0.14, vuelve = T.vertical - 0.35, deja = T.con - 0.25;
  const RUTAS = {
    B1: { R: [ruta([[0, t => at(obj(1, t).A, 0.075)]], T.gorda - 0.25, suelta1)],                                                                    // la derecha, siempre en la de 70
      L: [ruta([[0, t => at(obj(1, t).B, 0.06)], [coge1 + 0.03, t => en(obj(1, t).P, 0.012), 0.21], [a1 + 0.02, t => at(obj(1, t).B, 0.06), 0.2]], T.otra - 0.34, suelta1)] },
    B2: { L: [ruta([[0, t => at(obj(2, t).A, 0.06)]], T.igual - 0.25, suelta2), ruta([[0, t => en(obj(3, t).P, -0.03, 0.02)]], T.salen + 0.12, suelta3), ruta([[0, t => en(obj(3, t).P, -0.05, 0.02)]], vuelve, deja)],
      R: [ruta([[0, t => at(obj(2, t).B, 0.06)], [coge2 + 0.03, t => en(obj(2, t).P, 0.01), 0.21], [a2 + 0.02, t => at(obj(2, t).B, 0.06), 0.2]], T.igual - 0.2, suelta2), ruta([[0, t => at(obj(3, t).D, 0.05)]], T.salen + 0.06, suelta3), ruta([[0, maneral]], TB.cierra - 0.02, TB.cierra + 0.46)] },
    B3: { R: [ruta([[0, t => at(obj(3, t).A, 0.06)]], T.manguera3 - 0.2, suelta3), ruta([[0, t => at(obj(3, t).I, 0.115)]], vuelve + 0.05, deja)],
      L: [ruta([[0, t => en(obj(3, t).P, 0.03, 0.02)], [a3 + 0.3, t => at(obj(3, t).I, 0.05)]], coge3 + 0.05, suelta3), ruta([[0, t => at(obj(3, t).I, 0.05)]], vuelve, deja)] },
  };
  const mano = (q, l, t) => { for (const f of RUTAS[q][l]) { const g = f(t); if (g && g.k > 0) return g; } return null; };
  return { obj, mano, puesta, palanca, maneral, posada: { 1: T.sin + 0.75, 2: T.sin + 0.95, 3: T.sin + 1.05 }, mundo, M, tiempos: { suelta1, suelta2, suelta3, vuelve, deja } };
}
