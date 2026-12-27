// LA PÁGINA: dónde va cada letra. Cada composición (tabla, ICAO en fila y en columna, IKER, la oferta) se define EN PÍXELES vista por su cámara y aquí se lleva a la ladera:
// se lanza el rayo del píxel, se busca el terreno (hT) y el tamaño en metros sale de la distancia. Así todo encaja en el cuadro y las letras están plantadas de verdad.
import { hT, TABLA } from './sitios.js';
const D2 = Math.PI / 180;
// base de una cámara { p, cabeceo (grados), guiño (grados, + a la izquierda), fov }
export function base(C) { const c = (C.cabeceo || 0) * D2, y = (C.guino || 0) * D2, f = [-Math.sin(y) * Math.cos(c), Math.sin(c), -Math.cos(y) * Math.cos(c)], r = [Math.cos(y), 0, -Math.sin(y)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]].map(x => x); return { f, r, u, F: 960 / Math.tan(C.fov * D2 / 2), p: C.p }; }
export function rayo(B, px, py) { const a = (px - 540) / B.F, b = (960 - py) / B.F; return [0, 1, 2].map(i => B.f[i] + a * B.r[i] + b * B.u[i]); }              // sin normalizar: el parámetro es la profundidad
export function suelo(B, px, py) { const d = rayo(B, px, py), en = s => [B.p[0] + d[0] * s, B.p[1] + d[1] * s, B.p[2] + d[2] * s]; let s = 20; for (; s < 320; s += 1) { const q = en(s); if (q[2] < -40 && q[1] < hT(q[0], q[2])) break; } let a = s - 1, b = s; for (let i = 0; i < 18; i++) { const m = (a + b) / 2, q = en(m); q[1] < hT(q[0], q[2]) ? b = m : a = m; } return { p: en(b), s: b }; }
export function giro(B) { const m = [[B.r[0], B.u[0], -B.f[0]], [B.r[1], B.u[1], -B.f[1]], [B.r[2], B.u[2], -B.f[2]]], t = m[0][0] + m[1][1] + m[2][2], w = Math.sqrt(Math.max(1e-9, 1 + t)) / 2; return [(m[2][1] - m[1][2]) / (4 * w), (m[0][2] - m[2][0]) / (4 * w), (m[1][0] - m[0][1]) / (4 * w), w]; }
// una palabra: base izquierda en (px, py), letras de «alto» píxeles. ancho(texto, 1) → { total, x: [centro de cada letra] } (en altos de letra)
export function fila(B, ancho, texto, px, py, alto, o = {}) {
  const A = ancho(texto, 1), x0 = o.centro ? px - A.total * alto / 2 : px, s = Math.min(...[0, 0.25, 0.5, 0.75, 1].map(u => suelo(B, x0 + u * A.total * alto, py).s)) - 0.25, m = { s }, q = giro(B), k = s / B.F;   // la palabra entera por delante del suelo
  return [...texto].map((ch, i) => { const c = (x0 + A.x[i] * alto - 540) / B.F, v = (960 - py) / B.F; return { ch, i, p: [0, 1, 2].map(j => B.p[j] + m.s * (B.f[j] + c * B.r[j] + v * B.u[j])), q, alto: alto * k, tinta: i === 0 && o.inicial !== undefined ? o.inicial : (o.tinta ?? 0) }; });
}
export const CAM = { tabla: { p: TABLA.cam, cabeceo: TABLA.cabeceo, fov: TABLA.fov }, icao: { p: [0.4, 10, 1.5], cabeceo: -17, fov: 50 }, lejos: { p: [0, 26, 16], cabeceo: 0.2, fov: 52 }, iker: { p: [5.0, 11.4, 21.0], cabeceo: -16.4, guino: 8.5, fov: 50 }, tu: { p: [3.6, 11.6, 19.6], cabeceo: -16.4, guino: 6.5, fov: 50 }, oferta: { p: [3.4, 12.6, 17], cabeceo: -16.6, guino: 5, fov: 50 } };
export function paginas(ancho, PAL) {
  const T = base(CAM.tabla), I = base(CAM.icao), K = base(CAM.iker), O = base(CAM.oferta), P = {};
  P.tabla = PAL.map((w, i) => fila(T, ancho, w, i < 13 ? TABLA.xi : TABLA.xd, TABLA.y0 + (i % 13) * TABLA.paso, TABLA.alto, { inicial: 1 }));
  const U = base(CAM.tu); P.tabla2 = PAL.map((w, i) => fila(U, ancho, w, i < 13 ? 166 : 606, 494 + (i % 13) * 76, 49, { inicial: 1 }));                                             // «¿cómo te llamas?»: las 26, por encima de Iker
  P.icaoFila = fila(I, ancho, 'ICAO', 540, 1000, 262, { centro: true, tinta: 1 });
  P.icaoCol = ['INTERNACIONAL', 'CIVIL', 'AVIACIÓN', 'ORGANIZACIÓN'].map((w, i) => { const y = 700 + i * 235, a = 150, b = 71; const g = fila(I, ancho, w[0], 66, y, a, { tinta: 1 }), wI = ancho(w[0], 1).total * a, r = fila(I, ancho, w.slice(1), 66 + wI + (w[0] === 'A' ? -8 : 12), y, b); return [...g, ...r]; });
  P.iker = ['INDIA', 'KILO', 'ECHO', 'ROMEO'].map((w, i) => fila(K, ancho, w, 235, 600 + i * 180, 128, { inicial: 1 }));
  P.oferta = [[...fila(O, ancho, 'ÉLITE', 545, 610, 110, { centro: true }), ...fila(O, ancho, 'BOMBEROS', 545, 752, 110, { centro: true })], fila(O, ancho, 'TODO EL TEMARIO', 545, 878, 70, { centro: true }), fila(O, ancho, '75 €', 545, 1236, 300, { centro: true, tinta: 1 })];
  return P;
}
