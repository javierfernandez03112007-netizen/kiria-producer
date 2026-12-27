// LA OBRA de las dos casas: toda la geometría fija, en mallas fundidas y SIEMPRE en el mismo orden. Puro (sin DOM ni three): edificio.js la pinta y edificio_hornear.mjs le calcula la luz de cada vértice.
//   obra('A' | 'B') → { fac, tel, hoj, win }      fac: la obra · tel: lo que mueve el aire (ropa, toldos) · hoj: tarjetas de hojas · win: los huecos con luz, [{ a, b, c, d, trozos, c: columna, f: planta, … }] (edificio_ventanas.js)
// Se dibuja en ejes de la casa (x desde su centro, y desde la acera, z = 0 en la cara de la fachada) y sale ya en su sitio del mundo. Planos: 0 paramento de las terrazas · 0,12 machones · 0,15 forjados.
// Las piezas (carpinterías, persianas, toldos, ropa, aires, macetas, barandillas) son las de «Faltan tres piezas».
import { CASA, A as CA, B as CB, TEJADO, yPiso, PISO } from './sitios.js';
import { Malla, CAPA as K, cl, mx, sm, az, ar, elige, rgb, tinta, cortes, giro } from './edificio_kit.js';
import { SILLA, abre } from './edificio_silla.js';

const Q = {   // colores (lineales) y capa
  crema: rgb(0xd3c7ae), crema2: rgb(0xc9bda6), enf: rgb(0xe0cfac), enf2: rgb(0xd3c19e), banda: rgb(0xe9e2d2), tierra: rgb(0xb08c68), blanco: rgb(0xe6e2d8), alu: rgb(0xb4b6b6), bronce: rgb(0x55402f), gris: rgb(0x8d9090), negro: rgb(0x242424), reja: rgb(0x1e1d1c), piedra: rgb(0xb9ae9b), zocalo: rgb(0x6f675d), barro: rgb(0xa5694a), madera: rgb(0x7a5236), naranja: rgb(0xb8743f), toldoV: rgb(0x446f55), hierro: rgb(0x4a4744), galva: rgb(0x9aa0a2),
};
const PERS = [0xd8cdb2, 0xd3c9b0, 0xddd5c2, 0xe9e6de, 0xd0c4a6, 0x6e4c31, 0x9d9c97, 0xe4dfd2, 0xc9bb9b, 0x7b5a3c].map(c => rgb(c));
const rv = (c, s = 1, e = 1) => ({ c, k: K.rev, s, e }), li = (c, s = 0) => ({ c, k: K.lis, s });
const dib = (x, y, w, h) => [K.dib, (x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024];
export const DIB = { aire: dib(0, 0, 448, 336), aire2: dib(448, 0, 448, 336), puerta: dib(0, 336, 344, 688), num: dib(896, 0, 128, 128), num2: dib(896, 128, 128, 128), portero: dib(344, 336, 176, 256), rejilla: dib(520, 336, 128, 128), avisos: dib(648, 336, 256, 96), vado: dib(520, 464, 128, 208) };
const mueve = (m, p) => { const M = m.M; return [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7], M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]]; };
// un hueco con luz: de qué piso es (columna c, planta f), a cuánto luce (k) y sus cristales (trozos)
function ventana(o, v, z) { const { x0, x1, y0, y1 } = v, V = { a: mueve(o.fac, [x0, y0, z]), b: mueve(o.fac, [x1, y0, z]), c: mueve(o.fac, [x1, y1, z]), d: mueve(o.fac, [x0, y1, z]), trozos: [], puerta: !!v.puerta, piso: v.piso, k: v.k ?? 1, hueco: !!v.vacio, seed: v.seed ?? az(v.s || 0, 3, 1), casa: o.casa }; o.win.push(V); return V; }

// ---------------------------------------------------------------- carpintería: marco, hojas correderas, cristales, persiana. z = cara del paramento donde va
//  v = { x0, x1, y0, y1, z, hojas, col, fino, ab (0–1: cuánto se ha corrido la última), per [cuánto baja 0–1, color, torcida m], s semilla, seed (su cuarto), piso [c, f], puerta }
function carpinteria(o, v) {
  const { fac } = o, { x0, x1, y0, y1, z = 0 } = v, w = x1 - x0, h = y1 - y0, zf = z - 0.15, q = li(v.col || Q.alu, 0.1), n = v.hojas || 2, e = v.fino ? 0.03 : 0.042, em = v.fino ? 0.03 : 0.045, s = v.s || 0, V = ventana(o, v, zf - 0.03);
  const mar = (a, b, c, d, z0, z1, g, zoc = g) => { fac.caja(a, c, z0, a + g, d, z1, q, { f: 'xXZ' }); fac.caja(b - g, c, z0, b, d, z1, q, { f: 'xXZ' }); fac.caja(a + g, d - g, z0, b - g, d, z1, q, { f: 'yZ' }); fac.caja(a + g, c, z0, b - g, c + zoc, z1, q, { f: 'YZ' }); };
  mar(x0, x1, y0, y1, zf - 0.06, zf, e);
  const a = x0 + e, b = x1 - e, W = (b - a) / n, so = n > 1 ? 0.028 : 0; 
  for (let i = 0; i < n; i++) {
    const zh = zf - (i % 2 ? 0.045 : 0.018); let p = a + W * i - (i ? so : 0), r = a + W * (i + 1) + (i < n - 1 ? so : 0); if (i === n - 1 && v.ab) { const d = v.ab * (W - 0.06); p -= d; r -= d; }
    mar(p, r, y0 + e, y1 - e, zh - 0.022, zh, em, v.puerta ? 0.16 : 0.055);
    V.trozos.push([[p + em - 0.005, y0 + e + (v.puerta ? 0.155 : 0.05), zh - 0.012], [r - em + 0.005, y0 + e + (v.puerta ? 0.155 : 0.05), zh - 0.012], [r - em + 0.005, y1 - e - em + 0.005, zh - 0.012], [p + em - 0.005, y1 - e - em + 0.005, zh - 0.012]].map(k => mueve(fac, k)));
  }
  if (v.per && v.per[0] > 0) {                                      // la persiana: lamas por delante del cristal, en sus guías; torcida: un lado baja más
    const [k, c, tor = 0] = v.per, zp = z - 0.085, yb = y1 - 0.02 - (h - 0.02) * k, xa = x0 + 0.012, xb = x1 - 0.012, U = cortes(xb - xa, 0.45), n = Math.max(1, Math.ceil((y1 - yb) / 0.3)), L = [], f = (u, w) => { const bj = yb + tor * (u / (xb - xa) - 0.5) + 0.006 * Math.sin(u * 2.1 + s * 9), y = y1 + (bj - y1) * w; return [y, w]; };
    for (let j = 0; j <= n; j++) for (const u of U) { const [y] = f(u, j / n), c1 = tinta(c, s, Math.round(y / 0.045 * 0.2)); L.push(fac.v(xa + u, y, zp - 0.012 * Math.sin(j / n * 3.1), 0, 0, 1, (xa + u) / 1.98, (y - f(u, 1)[0]) / 1.98, { c: c1, k: K.lam, s: 0.35 })); }
    const N = U.length; for (let j = 0; j < n; j++) for (let i = 0; i < N - 1; i++) { const A = L[(j + 1) * N + i], B = A + 1, C = L[j * N + i + 1], D = C - 1; fac.i.push(A, B, C, A, C, D); }
    const y = yb - tor / 2, y2 = yb + tor / 2; for (const [dz, dy] of [[0.01, 0]]) fac.quad([xa, y - 0.03, zp + dz], [xb, y2 - 0.03, zp + dz], [xb, y2 + 0.015, zp + dz], [xa, y + 0.015, zp + dz], li(c.map(x => x * 0.78), 0.2)); fac.quad([xa, y - 0.03, zp - 0.02], [xb, y2 - 0.03, zp - 0.02], [xb, y2 - 0.03, zp + 0.01], [xa, y - 0.03, zp + 0.01], li(c.map(x => x * 0.6)));
    for (const x of [x0, x1 - 0.026]) fac.caja(x, y0, z - 0.115, x + 0.026, y1, z - 0.055, q, { f: x === x0 ? 'XZ' : 'xZ' });
  }
}
// mochetas (jambas, dintel) desde la cara zc hasta el marco y, si hay, el vierteaguas
function hueco(o, v, zc, col, vuelo) {
  const { fac } = o, { x0, x1, y0, y1, z = 0 } = v, zf = z - 0.215, d = zc - zf, q = rv(col, 0.5), V = cortes(y1 - y0, 0.5), P = [0, d * 0.35, d];
  fac.rej([x0, y0, zc], [0, 0, -1], [0, 1, 0], P, V, q); fac.rej([x1, y0, zf], [0, 0, 1], [0, 1, 0], [0, d * 0.65, d], V, q); fac.rej([x0, y1, zf], [1, 0, 0], [0, 0, 1], cortes(x1 - x0, 0.5), [0, d * 0.65, d], q);
  if (vuelo !== undefined) { const t = 0.035, a = vuelo > 0.02 ? 0.05 : 0; fac.caja(x0 - a, y0 - t, zf, x1 + a, y0, vuelo, rv(tinta(Q.piedra, x0, y0), 0.6), { f: 'xXyYZ', b: 0.006, paso: 0.5 }); }
}

// ---------------------------------------------------------------- tela: rejilla que se mueve con el aire. mov(u, v) → [tipo, peso, fase, amplitud]
function tela(o, P, nu, nv, q, mov, dos = true) {
  const m = o.tel, base = m.nv; m.M = o.fac.M; const pt = (i, j) => P(i / nu, j / nv);
  for (const cara of dos ? [1, -1] : [1]) { const b = m.nv; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = pt(i, j), e = 1e-3, a = P(Math.min(1, i / nu + e), j / nv), a0 = P(Math.max(0, i / nu - e), j / nv), c = P(i / nu, Math.min(1, j / nv + e)), c0 = P(i / nu, Math.max(0, j / nv - e)), U = a.map((x, k) => x - a0[k]), V = c.map((x, k) => x - c0[k]); let n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l * cara); m.w4 = mov(i / nu, j / nv); const c1 = q.cf ? q.cf(i / nu, j / nv) : q.c; m.v(p[0] + n[0] * 0.002, p[1] + n[1] * 0.002, p[2] + n[2] * 0.002, ...n, (q.u0 || 0) + i / nu * (q.uw || 1), j / nv * (q.vh || 1), { c: c1, k: q.k ?? K.tel, s: q.s || 0 }); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + 1, d = c + nu + 1, e = a + nu + 1; cara > 0 ? m.i.push(a, c, d, a, d, e) : m.i.push(a, d, c, a, e, d); } }
  return base;
}
// toldo: lona de la pared (yA, zA) a la barra (yB, zB), con faldón ondulado y brazos. rec: recogido (rollo, faldón y brazos plegados). L = [color, color de raya | null]
function toldo(o, x0, x1, { yA, zA, yB, zB, L, rec = false, fal = 0.2, s = 0, brazo = true }) {
  const w = x1 - x0, [c0, c1] = L, r = 0.15, N = Math.max(2, Math.round(w / r)), sol = (c, u, v) => c.map(x => x * (1 + 0.1 * (az(s, Math.floor(u * 7)) - 0.5)) * mx(1, 0.9, v)), q = li(Q.blanco), f = i => (c1 && i % 2 ? c1 : c0), fase = az(s, 5) * 6.28;
  const yb = rec ? yA - 0.05 : yB, zb = rec ? zA + 0.13 : zB;
  o.fac.tubo([[x0 - 0.03, yA, zA], [x1 + 0.03, yA, zA]], rec ? 0.062 : 0.04, li(rec ? c0.map(x => x * 0.9) : Q.alu), 10, 1);
  for (let i = 0; i < N; i++) { const a = x0 + w * i / N, b = x0 + w * (i + 1) / N, c = f(i);
    if (!rec) tela(o, (u, v) => { const y = mx(yA + 0.03, yB, v), z = mx(zA, zB, v), k = Math.sin(Math.PI * v), g = 0.03 * Math.sin((a + (b - a) * u) * 2.2 + fase); return [mx(a, b, u), y - 0.05 * k - g * k, z]; }, 1, 7, { cf: (u, v) => sol(c, i / N, 1 - v), k: K.tel, s: 0.45, uw: r / 0.8, u0: a, vh: 1.6 }, (u, v) => [1, Math.sin(Math.PI * cl(v)) * 0.7, fase + (a + (b - a) * u) * 1.6, 0.03]);
    tela(o, (u, v) => { const y = yb - (1 - v) * (fal - 0.045 * (1 - Math.sin(Math.PI * u)) ), x = mx(a, b, u); return [x, y, zb + 0.012 + 0.012 * Math.sin(x * 5 + fase) * (1 - v)]; }, 4, 2, { cf: () => c.map(x => x * 0.97), k: K.tel, s: 0.45, uw: r / 0.8, u0: a, vh: 0.25 }, (u, v) => [2, 1 - v, fase + (a + (b - a) * u) * 3.1, 0.035]); }
  if (!rec) o.fac.tubo([[x0 - 0.02, yB, zB], [x1 + 0.02, yB, zB]], 0.022, q, 8, 1);
  if (brazo) for (const x of [x0 + 0.03, x1 - 0.03]) o.fac.tubo(rec ? [[x, yA - 0.6, zA - 0.01], [x, yA - 0.05, zA + 0.05]] : [[x, yB - 0.75 * Math.min(1, zB - zA), zA - 0.02], [x, yB, zB]], 0.012, q, 6);
}
// una prenda colgada de la cuerda en (x, y, z): 0 toalla · 1 camiseta · 2 pantalón · 3 sábana · 4 calcetín
function prenda(o, x, y, z, tipo, c, s) {
  const f = az(s, 1) * 6.28, paño = (a, b, h, nv, inc = 0) => tela(o, (u, v) => [x + mx(a, b, u) + inc * (1 - v), y - (1 - v) * h, z + 0.018 * Math.sin((mx(a, b, u) + x) * 17 + s) * (1 - v * 0.6)], Math.max(2, Math.round((b - a) / 0.09)), nv, { cf: () => c, uw: (b - a) / 0.8, vh: h / 0.8 }, (u, v) => [3, 1 - v, f + mx(a, b, u) * 1.6, 0.072]);
  if (tipo === 0) paño(-0.24, 0.24, 0.62, 5); else if (tipo === 1) { paño(-0.23, 0.23, 0.6, 5); paño(-0.38, -0.2, 0.24, 2, -0.05); paño(0.2, 0.38, 0.24, 2, 0.05); } else if (tipo === 2) { paño(-0.18, -0.01, 0.85, 6, -0.02); paño(0.01, 0.18, 0.85, 6, 0.02); } else if (tipo === 3) paño(-0.62, 0.62, 1.05, 6); else paño(-0.045, 0.045, 0.3, 3);
}
const ROPA = [0xe8e4dc, 0x3f5f86, 0xb0463c, 0xd9d2c0, 0x2d3f4f, 0x7e9a76, 0xe0b64a, 0x8c8f96, 0xb98a92, 0xf0ede6].map(c => rgb(c));
function tendal(o, x0, x1, y, z, s, lista) {                                  // cuerda con ropa (y su pequeña catenaria)
  const w = x1 - x0, cat = x => y - 0.05 * (1 - ((x - x0) / w * 2 - 1) ** 2), P = []; for (let i = 0; i <= 8; i++) { const x = mx(x0, x1, i / 8); P.push([x, cat(x), z]); } o.fac.tubo(P, 0.004, li(Q.blanco), 4);
  const an = [0.56, 0.62, 0.42, 1.3, 0.14]; let x = x0 + 0.1, i = 0; while (true) { const t = lista[i % lista.length], a = an[t]; if (x + a > x1 - 0.05) break; prenda(o, x + a / 2, cat(x + a / 2) - 0.006, z, t, tinta(elige(ROPA, s, i), s, i), s + i); x += a + ar(0.03, 0.12, s, i, 3); i++; }
}

function lamina(m, n, x0, y0, x1, y1, z, c = [1, 1, 1], s = 0) { const [k, a, b, d, e] = DIB[n]; return m.rej([x0, y0, z], [1, 0, 0], [0, 1, 0], cortes(x1 - x0, 0.5, false), cortes(y1 - y0, 0.5, false), { c, k, s, uv: (u, v) => [mx(a, d, u / (x1 - x0)), mx(b, e, v / (y1 - y0))] }); }   // un dibujo del atlas, plano, mirando a +z

// aparato de aire en la pared: ménsulas, caja de canto redondo, frontal con su rejilla, tubo forrado y gotera
function aire(o, x, y, z0, s, h = 0.55) {
  const { fac } = o, w = 0.8, d = 0.28, z = z0 + 0.07, c = tinta(az(s) < 0.55 ? rgb(0xe3e0d6) : rgb(0xcfc7b2), s), q = li(c, 0);
  fac.caja(x - w / 2, y, z, x + w / 2, y + h, z + d, q, { f: 'xXyYZ', b: 0.022 }); lamina(fac, az(s, 2) < 0.6 ? 'aire' : 'aire2', x - w / 2 + 0.02, y + 0.02, x + w / 2 - 0.02, y + h - 0.02, z + d + 0.002, c);
  for (const dx of [-0.26, 0.26]) { fac.caja(x + dx - 0.02, y - 0.035, z0, x + dx + 0.02, y, z + d + 0.03, li(Q.galva), { f: 'xXyZ' }); fac.quad([x + dx, y - 0.3, z0 + 0.005], [x + dx + 0.012, y - 0.3, z0 + 0.005], [x + dx + 0.012, y - 0.03, z + d], [x + dx, y - 0.03, z + d], li(Q.galva)); }
  const g = az(s, 4) < 0.5 ? 1 : -1, X = x + g * (w / 2 - 0.06); fac.tubo([[X, y + 0.1, z + 0.05], [X + g * 0.1, y + 0.02, z0 + 0.06], [X + g * 0.12, y - 0.12, z0 + 0.035], [X + g * 0.12, y - 0.55, z0 + 0.03]], 0.02, li(rgb(0xd8d2c2)), 6);
}
function parabolica(o, x, y, z, r, s) {                                         // antena de plato con su brazo
  const { fac } = o, q = li(tinta(rgb(0xcfcdc6), s)), L = []; for (let i = 0; i <= 5; i++) { const a = r * i / 5; L.push([Math.max(0.001, a), a * a * 0.55 / r]); }
  fac.con(giro(x, y, z, 1.22, ar(-0.5, 0.2, s), 0), m => { m.torno(0, 0, 0, L, q, 16); m.torno(0, 0, 0, L.slice().reverse().map(([a, b]) => [a, b - 0.006]), li(rgb(0x9b9a95)), 16); m.tubo([[0, 0.02, -r * 0.95], [0, r * 0.62, 0]], 0.008, li(Q.galva), 5); m.caja(-0.025, r * 0.58, -0.03, 0.025, r * 0.72, 0.03, li(rgb(0x8a8a88))); });
  fac.tubo([[x, y - 0.5, z - 0.08], [x, y + 0.02, z - 0.03]], 0.018, li(Q.galva), 6, 1);
}
// la bombona: aro del pie, cuerpo de hombros redondos, faja blanca gastada, asa de aro y grifo
const butano = (o, x, y, z, s) => { const c = tinta(rgb(0xb8602c), s), m = o.fac; m.torno(x, y, z, [[0.115, 0], [0.115, 0.045], [0.138, 0.055], [0.149, 0.09], [0.15, 0.2], [0.15, 0.38], [0.143, 0.42], [0.12, 0.455], [0.08, 0.478], [0.03, 0.485], [0.028, 0.54], [0.001, 0.54]], rv(c, 0), 16); m.torno(x, y, z, [[0.102, 0.465], [0.108, 0.56], [0.1, 0.565], [0.095, 0.465]], rv(c.map(v => v * 0.85), 0), 14); m.torno(x, y, z, [[0.1512, 0.24], [0.1512, 0.3]], rv(rgb(0xc9b9a0), 0), 16); };
// maceta y mata (tarjetas de hojas). tipo 0 geranio, 1 verde colgante, 2 alta
function maceta(o, x, y, z, r, tipo, s) {
  const m = o.fac, c = tinta(az(s, 1) < 0.7 ? Q.barro : rgb(0xd9d6cd), s), h = r * 1.7; m.torno(x, y, z, [[r * 0.72, 0], [r * 0.95, h * 0.82], [r * 1.05, h * 0.82], [r * 1.05, h], [r * 0.9, h], [r * 0.86, h * 0.86], [0.001, h * 0.86]], rv(c, 0, 1), 12);
  const n = tipo === 2 ? 16 : 13, R = tipo === 2 ? r * 1.6 : r * 1.9, H = tipo === 2 ? r * 5 : r * 2.2; for (let i = 0; i < n; i++) { const a = az(s, i, 1) * 6.283, d = Math.sqrt(az(s, i, 2)) * R * 0.75, yy = y + h + (tipo === 1 ? ar(-H * 0.6, H * 0.35, s, i, 3) : ar(0.0, H, s, i, 3)); hoja(o, x + Math.cos(a) * d, yy, z + Math.sin(a) * d * 0.8, r * ar(1.5, 2.4, s, i, 4), a, ar(-0.2, 0.9, s, i, 5), tipo === 0 ? (i % 4 ? 3 : 4) : 3, [x, y + h + H * 0.4, z], s + i); }
}
// tarjeta de hojas: centro, tamaño, rumbo, cabeceo, dibujo (0–2 ramas de falsa acacia, 3 mata, 4 flor); la normal, repartida entre la de la tarjeta y la que sale del centro de la copa
function hoja(o, x, y, z, t, ry, rx, d, C, s) {
  const m = o.hoj; m.M = o.fac.M; const [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)], U = [cy, 0, -sy], V = [sy * sx, cx, cy * sx], W = [sy * cx, -sx, cy * cx], g = [x - C[0], (y - C[1]) * 1.2 + 0.05, z - C[2]], l = Math.hypot(...g) || 1, n = [0, 1, 2].map(i => g[i] / l * 0.8 + W[i] * 0.35 * (W[2] < 0 ? -1 : 1)), b = m.nv, rg = [[0, 0.5, 0.5, 1], [0.5, 0.5, 1, 1], [0, 0, 0.5, 0.5], [0.5, 0, 0.75, 0.25], [0.75, 0, 1, 0.25]][d], L = Math.hypot(...n), f = az(s, 77), co = [mx(0.8, 1.2, f), mx(0.85, 1.12, az(s, 78)), mx(0.7, 1.1, az(s, 79))]; m.w4 = [4, 1, az(s, 5) * 6.28, 0.02 + 0.03 * az(s, 6)];
  for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) m.v(x + (U[0] * i + V[0] * (j - 0.3)) * t, y + (U[1] * i + V[1] * (j - 0.3)) * t, z + (U[2] * i + V[2] * (j - 0.3)) * t, n[0] / L, n[1] / L, n[2] / L, mx(rg[0], rg[2], i + 0.5), mx(rg[1], rg[3], j), { c: co, k: d, s: 0 });
  m.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
}

function baranda(o, x0, x1, y, zb, z0, c, s) {
  const m = o.fac, yb = y + CASA.balcon.baranda - 0.024, q = li(c, 0.25), xa = x0 + 0.035, xb = x1 - 0.035, r = 0.024, k = 0.07, e = 0.006;
  m.tubo([[xa, yb, z0], [xa, yb, zb - k], [xa + k * 0.13, yb, zb - k * 0.5], [xa + k * 0.5, yb, zb - k * 0.13], [xa + k, yb, zb], ...[1, 2, 3, 4, 5, 6, 7].map(i => [mx(xa + k, xb - k, i / 8), yb, zb]), [xb - k, yb, zb], [xb - k * 0.5, yb, zb - k * 0.13], [xb - k * 0.13, yb, zb - k * 0.5], [xb, yb, zb - k], [xb, yb, z0]], r, q, 8);
  const pal = (x, z, a, y0, y1) => m.caja(x - a, y0, z - a, x + a, y1, z + a, { ...q, c: tinta(c, x, z, y) }, { f: 'xXZ', paso: 0.6 });
  m.caja(xa, y + 0.07, zb - 0.015, xb, y + 0.082, zb + 0.015, q, { f: 'yYZ' }); for (const x of [xa, xb]) m.caja(x - 0.015, y + 0.07, z0, x + 0.015, y + 0.082, zb, q, { f: 'xXyY' });
  for (const x of [xa, mx(xa, xb, 1 / 3), mx(xa, xb, 2 / 3), xb]) pal(x, zb, 0.014, y, yb - r * 0.7);
  const n = Math.round((xb - xa) / 0.112), nz = Math.round((zb - z0) / 0.112); for (let i = 1; i < n; i++) { const x = mx(xa, xb, i / n); if (Math.abs(((i / n * 3) % 1 + 1.5) % 1 - 0.5) < 0.02) continue; const d = az(s, i) < 0.03 ? 0.02 : 0; pal(x + d, zb, e, y + 0.08, yb - r * 0.7); } for (let i = 1; i < nz; i++) for (const x of [xa, xb]) pal(x, mx(z0, zb, i / nz), e, y + 0.08, yb - r * 0.7);
}

let SI = null; function silla(o, x, y, z, ry, s) { SI ||= abre(SILLA); const m = o.fac, c = tinta(rgb(0xd9d6cc), s, 3), q = { c, k: K.lis, s: 0 }, M = giro(x, y, z, 0, ry, 0); m.con(M, () => m.con(giro(0, 0, 0), () => { const b = m.nv, { p, n, i } = SI; for (let k = 0; k < p.length; k += 3) m.v(p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2], (p[k] + p[k + 1]) * 0.6, (p[k + 2] - p[k + 1]) * 0.6, q); for (const k of i) m.i.push(b + k); })); }

// ================================================================ LA CASA
const { ancho: AN, planta: PL, bajo: BJ, n: NP, peto: PE, cols: COLS, fondo: FO, balcon: BA, puerta: PU } = CASA, X0 = -AN / 2, X1 = AN / 2, ZM = 0.12, ZB = 0.15, yT = y => y + PL - BA.losa;
const PEAL = { x0: -BA.ancho / 2, x1: BA.ancho / 2 };
// un paño con huecos rectangulares H = [{ x0, x1, y0, y1 }] (en las coordenadas del plano), con los cortes de la rejilla en sus bordes
function pano(m, a, b, y0, y1, z, q, H = [], paso = 0.36) {
  const U = new Set(cortes(b - a, paso)), V = new Set(cortes(y1 - y0, paso)); for (const h of H) { for (const x of [h.x0, h.x1]) for (const d of [0, -0.07, 0.07]) if (x + d > a && x + d < b) U.add(+(x + d - a).toFixed(4)); for (const y of [h.y0, h.y1]) for (const d of [0, -0.07, 0.07]) if (y + d > y0 && y + d < y1) V.add(+(y + d - y0).toFixed(4)); }
  const fijo = (S, L, e) => { const N = new Set([0, L]); for (const h of H) for (const x of e(h)) if (x > 1e-4 && x < L - 1e-4) N.add(+x.toFixed(4)); return [...S].sort((p, r) => p - r).filter((x, i, A) => N.has(x) || N.has(+x.toFixed(4)) || ![...N].some(n => Math.abs(n - x) < 0.02)).filter((x, i, A) => !i || x - A[i - 1] > 0.003); };
  return m.rej([a, y0, z], [1, 0, 0], [0, 1, 0], fijo(U, b - a, h => [h.x0 - a, h.x1 - a]), fijo(V, y1 - y0, h => [h.y0 - y0, h.y1 - y0]), q, H.length ? (u, v) => H.some(h => a + u > h.x0 && a + u < h.x1 && y0 + v > h.y0 && y0 + v < h.y1) : null);
}
const cC = PERS[0], cB = PERS[3], cM = PERS[5], cG = PERS[6], cM2 = PERS[9];
// la vida de cada terraza: [columna][planta]. per: persiana [cuánto baja, color, torcida]; seed: el cuarto que se ve. Lo que va en el suelo, a los lados: el centro es de los vecinos y el borde de la barandilla por fuera, de la guirnalda
const VIDA = {
  A: [
    { 1: { per: [0.07, cC], seed: 0.4269, plantas: [[-1.28, 0.9, 0.15, 2], [-0.98, 0.95, 0.12, 0], [1.3, 0.92, 0.13, 0]] }, 2: { per: [0.16, cC, 0.03], seed: 0.8128, toldo: [Q.toldoV, null], ropa: [0.1, 1.42, [1, 0, 2, 4, 4]] }, 3: { per: [0.05, cC], seed: 0.5254, plantas: [[-1.3, 0.35, 0.16, 2]], aire: -1 }, 4: { per: [0.22, cM], seed: 0.8538, toldo: [Q.naranja, rgb(0xe6dcc6)], plantas: [[1.27, 0.9, 0.12, 1]] } },
    { 1: { per: [0.12, cC], seed: 0.419, butano: [[-1.32, 0.25], [-1.3, 0.56]], plantas: [[1.28, 0.9, 0.14, 0]] }, 2: { per: [0.00, cB], seed: 0.713, toldo: [rgb(0xe2ddd0), Q.toldoV], silla: [1.12, 0.6, 2.6], plantas: [[-1.28, 0.9, 0.13, 0], [-0.95, 0.93, 0.11, 0]] }, 3: { per: [0.30, cM], seed: 0.353, brezo: rgb(0xa98c5c), aire: 1 }, 4: { per: [0.09, cC], seed: 0.961 } },
    { 1: { per: [0.10, cC], seed: 0.3448, toldo: [Q.naranja, null], plantas: [[1.28, 0.55, 0.16, 2]] }, 2: { abierta: true, seed: 0.5, plantas: [[-1.3, 0.92, 0.14, 0], [-1.3, 0.55, 0.12, 1], [1.3, 0.92, 0.13, 2]] }, 3: { per: [0.13, cC, -0.04], seed: 0.9277, silla: [-1.1, 0.55, 0.6], ropa: [0.1, 1.42, [0, 1, 4, 4, 1]] }, 4: { per: [0.18, cG], seed: 0.1478, toldo: [rgb(0xd9d2c0), Q.toldoV], aire: -1 } },
  ],
  B: [
    { 1: { per: [0.10, cM], seed: 0.247, toldo: [rgb(0x8f2f2a), null], plantas: [[-1.3, 0.9, 0.14, 0], [1.3, 0.6, 0.15, 2]] }, 2: { per: [0.06, cM], seed: 0.831, silla: [1.1, 0.55, 2.4], plantas: [[-1.28, 0.9, 0.15, 2]], aire: 1 }, 3: { per: [0.24, cM, 0.04], seed: 0.377, ropa: [-1.42, -0.1, [2, 1, 0, 4, 4]] }, 4: { per: [0.08, cM], seed: 0.519, toldo: [rgb(0x8f2f2a), rgb(0xe8dfcb)] } },
    { 1: { per: [0.14, cM], seed: 0.609, plantas: [[-1.27, 0.9, 0.13, 0], [-0.95, 0.94, 0.11, 1], [1.3, 0.9, 0.14, 0]] }, 2: { per: [0.32, cM], seed: 0.143, brezo: rgb(0x9c8552), toldo: [rgb(0xe2ddd0), rgb(0x8f2f2a)] }, 3: { per: [0.05, cM], seed: 0.923, butano: [[1.32, 0.25]], plantas: [[-1.3, 0.85, 0.15, 2]] }, 4: { per: [0.12, cM], seed: 0.287, silla: [-1.1, 0.5, 0.7], plantas: [[1.28, 0.9, 0.12, 0]] } },
    { 1: { per: [0.07, cM], seed: 0.449, silla: [1.1, 0.5, 2.5], butano: [[-1.32, 0.25]] }, 2: { per: [0.11, cM], seed: 0.079, plantas: [[-1.3, 0.9, 0.14, 0], [1.3, 0.9, 0.13, 0]], aire: -1, toldo: [Q.toldoV, null] }, 3: { per: [0.15, cM], seed: 0.697, plantas: [[1.3, 0.5, 0.16, 2]] }, 4: { per: [0.20, cM, -0.05], seed: 0.351, ropa: [0.1, 1.42, [0, 4, 1]] } },
  ],
};
// las ventanas estrechas de los machones de dentro: [machón (0 entre las columnas 0 y 1, 1 entre la 1 y la 2), planta]: cuelgan de la columna de fuera
const ESTRECHAS = { A: [[0, 1], [0, 2], [0, 4], [1, 1], [1, 3], [1, 4]], B: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 1], [1, 2], [1, 3], [1, 4]] };

function terraza(o, c, f, v) {
  const { fac, casa } = o, xc = COLS[c], x0 = xc - BA.ancho / 2, x1 = xc + BA.ancho / 2, y = yPiso(f), yt = yT(y), s = (casa === 'A' ? 100 : 200) + c * 10 + f, d0 = xc - PU.ancho / 2, d1 = xc + PU.ancho / 2, yd = y + 0.02, y1 = y + PU.alto, zb = BA.vuelo - 0.035;
  const t = 1 + (az(s, 1) - 0.5) * 0.1, muro = casa === 'A' ? { c: [t * 1.28, t * 1.42 * (1 + (az(s, 2) - 0.5) * 0.04), t * 1.42], k: K.lad, s: 0.8, dv: az(s, 5) < 0.5 ? 0 : 0.06 } : rv(tinta(Q.enf, s), 0.8), cj = casa === 'A' ? Q.crema : Q.banda, P = v.piso || [c, f];
  pano(fac, x0, x1, y, yt, 0, muro, [{ x0: d0, x1: d1, y0: yd, y1 }]);
  { const g = 0.11, q = rv(tinta(cj, s, 7), 0.7); for (const [a, b, p, r] of [[d0 - g, d0, y, y1 + g], [d1, d1 + g, y, y1 + g], [d0, d1, y1, y1 + g]]) fac.caja(a, p, 0, b, r, 0.022, q, { f: 'xXyYZ', b: 0.004, paso: 0.4 }); }
  const D = { x0: d0, x1: d1, y0: yd, y1, z: 0, hojas: 2, puerta: true, s, piso: P, seed: v.seed, per: v.per, col: casa === 'A' ? Q.alu : Q.bronce };
  if (!v.abierta) { hueco(o, D, 0.022, cj); carpinteria(o, D); }
  else {                                                            // EL PISO: el hueco de verdad (2,0 × 2,25), con el marco y las dos hojas recogidas en su cajón, a la izquierda: detrás va el salón de piso.js
    const q = rv(cj, 0.4), V = cortes(y1 - yd, 0.4), qa = li(Q.alu, 0.1), z0 = -0.2, e = 0.035; fac.rej([d0, yd, 0.022], [0, 0, -1], [0, 1, 0], [0, 0.08, 0.222], V, q); fac.rej([d1, yd, z0], [0, 0, 1], [0, 1, 0], [0, 0.14, 0.222], V, q); fac.rej([d0, y1, z0], [1, 0, 0], [0, 0, 1], cortes(2, 0.4), [0, 0.14, 0.222], q);
    for (const [a, b, p, r] of [[d0, d0 + e, yd, y1], [d1 - e, d1, yd, y1], [d0 + e, d1 - e, y1 - e, y1]]) fac.caja(a, p, -0.19, b, r, -0.12, qa, { f: 'xXyYZ', paso: 0.5 }); fac.caja(d0 + e, yd, -0.19, d1 - e, yd + 0.012, -0.12, qa, { f: 'YZ', paso: 0.5 });
    for (const [z, w] of [[-0.135, 0.07], [-0.162, 0.10]]) fac.caja(d0 + e, yd + 0.02, z - 0.022, d0 + e + w, y1 - e, z, qa, { f: 'XZ', paso: 0.5 }); fac.caja(d0 + e + 0.055, y + 0.95, -0.135, d0 + e + 0.066, y + 1.13, -0.118, li(Q.negro), { f: 'xXZ' });
    ventana(o, { ...D, vacio: true }, -0.2); }
  baranda(o, x0, x1, y, zb, ZM, Q.reja, s);
  if (v.brezo) { fac.rej([x0 + 0.05, y + 0.09, zb - 0.02], [1, 0, 0], [0, 1, 0], cortes(BA.ancho - 0.1, 0.4), cortes(0.84, 0.3), { c: v.brezo, k: K.mad, s: 0.1 }); }
  if (v.toldo) toldo(o, x0 + 0.07, x1 - 0.07, { yA: yt - 0.075, zA: BA.vuelo - 0.13, L: v.toldo, rec: true, fal: 0.17, s, brazo: false });
  if (v.ropa) tendal(o, xc + v.ropa[0], xc + v.ropa[1], y + 1.98, zb - 0.22, s, v.ropa[2]);
  for (const [x, z, r, tipo] of v.plantas || []) maceta(o, xc + x, y, z, r, tipo, s + x * 7);
  for (const [x, z] of v.butano || []) butano(o, xc + x, y, z, s + z);
  if (v.silla) silla(o, xc + v.silla[0], y, v.silla[1], v.silla[2], s);
  if (v.plato) parabolica(o, xc + v.plato[0], y + 1.3, zb + 0.02, v.plato[1], s);
  if (v.aire) aire(o, xc + v.aire * 1.02, y + 2.29, 0.02, s, 0.48);
  { const x = xc + (c === 1 ? -1.2 : 1.2); if (!v.aire || Math.sign(v.aire) !== Math.sign(x - xc)) { fac.caja(x - 0.05, y + 2.08, 0, x + 0.05, y + 2.2, 0.03, li(Q.gris), { f: 'xXyYZ' }); fac.torno(x, y + 2.02, 0.075, [[0.02, 0], [0.055, 0.02], [0.06, 0.09], [0.045, 0.13]], li(rgb(0xd8d6cc)), 10); } }       // el aplique de la pared (apagado)
}
// el forjado que vuela: techo de la terraza de abajo, canto con su vierteaguas de barro y suelo de la de arriba
function vuelo(o, c, f) {
  const { fac, casa } = o, xc = COLS[c], x0 = xc - BA.ancho / 2, x1 = xc + BA.ancho / 2, y = yPiso(f), t = BA.losa, z1 = BA.vuelo, X = cortes(x1 - x0, 0.3), Z = cortes(z1, 0.24), cr = tinta(casa === 'A' ? Q.crema : Q.banda, f, x0), q = rv(cr, 0.95);
  fac.rej([x0, y - t, 0], [1, 0, 0], [0, 0, 1], X, Z, rv(cr.map(v => v * 0.97), 0.75)); fac.rej([x0, y, 0], [0, 0, 1], [1, 0, 0], Z, X, { c: tinta(rgb(0xa88a70), f, x0, 3), k: K.gra, s: 0 });
  for (const [o0, a, L] of [[[x0, y - t, z1], [1, 0, 0], X], [[x0, y - t, ZM], [0, 0, 1], cortes(z1 - ZM, 0.3)], [[x1, y - t, z1], [0, 0, -1], cortes(z1 - ZM, 0.3)]]) fac.rej(o0, a, [0, 1, 0], L, [0, 0.03, t - 0.03, t], q);
  const qv = { c: tinta(rgb(0x9a6248), f, c, 5), k: K.rev, s: 0.5 }; fac.caja(x0 - 0.018, y - 0.004, z1 - 0.14, x1 + 0.018, y + 0.016, z1 + 0.022, qv, { f: 'xXyYZ', b: 0.005, paso: 0.3 }); for (const x of [x0 + 0.7, x1 - 0.7]) fac.tubo([[x, y - 0.05, z1 - 0.05], [x, y - 0.06, z1 + 0.09]], 0.014, li(Q.galva), 7);
}
// lo que va entre terrazas: machones con sus forjados y sus ventanas estrechas
function machones(o) {
  const { fac, casa } = o, L = [[X0, COLS[0] - 1.5, -1], [COLS[0] + 1.5, COLS[1] - 1.5, 0], [COLS[1] + 1.5, COLS[2] - 1.5, 1], [COLS[2] + 1.5, X1, -1]], cb = casa === 'A' ? Q.crema : Q.banda;
  L.forEach(([a, b, d], i) => {
    for (let f = 1; f <= NP; f++) {
      const y = yPiso(f), y0 = y, y1 = y + PL - 0.24, t = 1 + (az(f, i, 4) - 0.5) * 0.12, lad = casa === 'A' || d >= 0, q = lad ? { c: casa === 'A' ? [t * 1.28, t * 1.42, t * 1.42] : [t * 1.12, t * 1.16, t * 1.14], k: K.lad, s: 0.9, dv: az(f, i, 5) < 0.5 ? 0 : 0.06 } : rv(tinta(Q.enf2, f, i), 1), H = [];
      if (d >= 0 && ESTRECHAS[casa].some(e => e[0] === d && e[1] === f)) { const xm = (a + b) / 2, D = { x0: xm - 0.19, x1: xm + 0.19, y0: y + 1.02, y1: y + 2.08, z: ZM, hojas: 1, fino: true, s: f * 7 + i, piso: [d === 0 ? 0 : 2, f], k: 0.8, per: az(f, i, 9) < 0.4 ? [0.25, casa === 'A' ? cC : cM] : null, col: casa === 'A' ? Q.alu : Q.bronce }; H.push(D); hueco(o, D, ZM, cb, ZM + 0.04); carpinteria(o, D); fac.caja(D.x0 - 0.06, D.y1, ZM, D.x1 + 0.06, D.y1 + 0.09, ZM + 0.014, rv(cb, 0.8), { f: 'xXyYZ', paso: 0.4 }); }
      pano(fac, a, b, y0, y1, ZM, q, H, 0.3);
      const V = cortes(y1 - y0, 0.4); if (i > 0) fac.rej([a, y0, 0], [0, 0, 1], [0, 1, 0], [0, ZM], V, q); if (i < 3) fac.rej([b, y0, ZM], [0, 0, -1], [0, 1, 0], [0, ZM], V, q);
    }
    for (let f = 1; f <= NP + 1; f++) { const y = yPiso(f), q = rv(tinta(cb, f, i, 8), 1), e = i === 0 ? 0.03 : 0, g = i === 3 ? 0.03 : 0; fac.caja(a - e, y - 0.24, f > 0 ? 0 : 0, b + g, y + 0.0, ZB, q, { f: 'xXyYZ', b: 0.006, paso: 0.2 }); }
  });
}
// el remate: visera sobre las terrazas de arriba, peto con su albardilla y sus gárgolas
function remate(o) {
  const { fac, casa } = o, y = TEJADO, cb = casa === 'A' ? Q.crema : Q.banda, q = rv(tinta(cb, 3, 3), 1), z1 = 0.78, t = 0.2;
  fac.rej([X0 - 0.03, y - t + 0.02, 0], [1, 0, 0], [0, 0, 1], cortes(AN + 0.06, 0.32), cortes(z1, 0.24), rv(cb.map(v => v * 0.97), 0.75)); fac.caja(X0 - 0.03, y - t + 0.02, 0, X1 + 0.03, y + 0.02, z1, q, { f: 'xXYZ', b: 0.006, paso: 0.32 });
  const mu = casa === 'A' ? { c: [1.24, 1.38, 1.38], k: K.lad, s: 1 } : rv(tinta(Q.enf2, 9), 1), yp = y + PE; pano(fac, X0, X1, y + 0.02, yp - 0.07, 0.06, mu, [], 0.4); for (const s of [-1, 1]) fac.con(giro(s * X1, 0, 0, 0, s * Math.PI / 2, 0), m => (s > 0 ? pano(m, -0.06, FO, y - 0.26, yp - 0.07, 0.004, rv(tinta(casa === 'A' ? Q.crema2 : Q.enf2, 4, s), 1), [], 0.6) : pano(m, -FO, 0.06, y - 0.26, yp - 0.07, 0.004, rv(tinta(casa === 'A' ? Q.crema2 : Q.enf2, 4, s), 1), [], 0.6)));
  const al = rv(tinta(Q.piedra, casa === 'A' ? 1 : 2), 0.7); fac.caja(X0 - 0.05, yp - 0.07, -0.24, X1 + 0.05, yp, 0.115, al, { b: 0.01, paso: 0.5 }); for (const s of [-1, 1]) fac.caja(s * X1 - (s > 0 ? 0.22 : 0.05), yp - 0.07, -FO, s * X1 + (s > 0 ? 0.05 : 0.22), yp, -0.24, al, { f: 'xXyYz', b: 0.01, paso: 1 });
  for (const x of [-4.2, -0.9, 2.6, 4.7]) fac.tubo([[x, y + 0.14, 0.03], [x, y + 0.11, 0.26]], 0.035, li(Q.galva, 0.3), 9);
  // el peto por dentro y el suelo de la azotea
  const qi = rv(tinta(Q.crema2, 6), 0.3); fac.rej([X1, y, -0.2], [-1, 0, 0], [0, 1, 0], cortes(AN, 1.5, false), [0, PE - 0.07], qi); fac.rej([X0, y, 0], [0, 0, -1], [1, 0, 0], cortes(FO, 1.5, false), cortes(AN, 1.5, false), { c: rgb(0x9a6f58), k: K.rev, s: 0 }); fac.rej([X0 + 0.2, y, 0], [0, 0, -1], [0, 1, 0], cortes(FO, 1.5, false), [0, PE - 0.07], qi); fac.rej([X1 - 0.2, y, -FO], [0, 0, 1], [0, 1, 0], cortes(FO, 1.5, false), [0, PE - 0.07], qi);
}
// lo de la azotea que asoma por encima del peto: casetón de la escalera, chimeneas y antenas (en B, bajo y al fondo: delante va el letrero)
function azotea(o) {
  const { fac, casa } = o, y = TEJADO, mA = casa === 'A', chi = (x, z, w, d, h, s) => { const q = mA ? { c: [0.9, 0.9, 0.9], k: K.lad, s: 0 } : rv(tinta(Q.enf2, s), 0); fac.caja(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, q, { f: 'xXzZ', paso: 0.5 }); const g = rv(tinta(Q.piedra, s), 0); fac.caja(x - w / 2 - 0.07, y + h, z - d / 2 - 0.07, x + w / 2 + 0.07, y + h + 0.09, z + d / 2 + 0.07, g, { b: 0.012 });
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fac.caja(x + dx * (w / 2 - 0.07) - 0.045, y + h + 0.09, z + dz * (d / 2 - 0.07) - 0.045, x + dx * (w / 2 - 0.07) + 0.045, y + h + 0.32, z + dz * (d / 2 - 0.07) + 0.045, q, { f: 'xXzZ' }); fac.caja(x - w / 2 - 0.08, y + h + 0.32, z - d / 2 - 0.08, x + w / 2 + 0.08, y + h + 0.4, z + d / 2 + 0.08, g, { b: 0.012 }); };
  const mastil = (x, z, h, s, yagi = 1) => { const q = li(Q.galva), g = az(s, 2) * 1.2 - 0.6; fac.tubo([[x, y, z], [x, y + h, z]], 0.02, q, 7, 1); for (let k = 0; k < yagi; k++) { const Y = y + h - 0.12 - k * 0.62, L = k ? 0.7 : 1.25; fac.con(giro(x, Y, z, 0, g + k * 0.5, 0), m => { m.tubo([[-L * 0.35, 0, 0], [L * 0.65, 0, 0]], 0.011, q, 5, 1); for (let i = 0; i < 9 - k * 3; i++) { const X = mx(-L * 0.33, L * 0.63, i / (8 - k * 3)), l = 0.24 - i * 0.012; m.tubo([[X, 0, -l], [X, 0, l]], 0.005, q, 4); } m.quad([-L * 0.36, -0.2, -0.16], [-L * 0.36, -0.2, 0.16], [-L * 0.33, 0.2, 0.16], [-L * 0.33, 0.2, -0.16], li(Q.gris)); }); }
    for (const [dx, dz] of [[-1.3, -0.3], [1.1, -0.9]]) fac.tubo([[x, y + h * 0.72, z], [x + dx, y + 0.9, z + dz]], 0.0035, li(rgb(0x55575a)), 4); };
  const cas = (x0, x1, z0, z1, h, q) => { fac.caja(x0, y, z0, x1, y + h, z1, q, { f: 'xXzZ', paso: 0.6, g: true }); fac.caja(x0 - 0.15, y + h, z0 - 0.15, x1 + 0.15, y + h + 0.16, z1 + 0.15, rv(Q.piedra, 0.3), { b: 0.012, paso: 0.6 }); };
  if (mA) { cas(-1.2, 1.9, -7.6, -4.4, 2.75, rv(tinta(Q.crema2, 11), 0.3)); lamina(fac, 'rejilla', 0.9, y + 1.75, 1.5, y + 2.35, -4.395, [0.8, 0.8, 0.8]); chi(-3.9, -2.4, 0.62, 0.9, 1.75, 1); chi(3.5, -3.1, 0.62, 1.2, 1.9, 2); chi(4.7, -1.5, 0.5, 0.5, 1.6, 3); mastil(-2.2, -1.2, 4.3, 1, 2); mastil(2.7, -1.0, 3.5, 2, 1); mastil(4.95, -0.6, 2.9, 3, 1); mastil(-4.9, -1.6, 3.1, 4, 1); }
  else { cas(-1.4, 1.7, -9.6, -7.4, 1.7, rv(tinta(Q.enf2, 11), 0.3)); chi(-4.4, -8.4, 0.6, 0.9, 1.2, 1); chi(4.2, -8.8, 0.6, 0.9, 1.3, 2); }
}
// las paredes de los lados. s = 1: la que da a +X · −1: a −X. De cerca se ven las dos de la placita: revoco viejo, ventanucos con reja, bajantes, aires y cables; las otras dos, lisas
function medianera(o, s, buena) {
  const { fac, casa } = o, cr = casa === 'A' ? rgb(0xb9a78f) : rgb(0xc4b59c), cb = casa === 'A' ? Q.crema : Q.banda;
  fac.con(giro(s * X1, 0, 0, 0, s * Math.PI / 2, 0), m => {        // en este plano, u va hacia el fondo en la de +X y hacia la calle en la de −X
    const U = u => (s > 0 ? u : -u), lado = (a, b) => (s > 0 ? [a, b] : [-b, -a]), q = rv(cr, 1), H = [], yf = TEJADO - 0.2;
    { const [a, b] = lado(-ZM, 0.32); for (let f = 0; f <= NP; f++) { const y0 = f ? yPiso(f) : 0, y1 = (f ? yPiso(f) + PL : BJ) - 0.24, t = 1 + (az(f, s, 6) - 0.5) * 0.12; pano(m, a, b, y0, y1, 0, f === 0 ? rv(tinta(casa === 'A' ? rgb(0xa89d8c) : Q.enf2, 5), 1) : casa === 'A' ? { c: [t * 1.28, t * 1.42, t * 1.42], k: K.lad, s: 0.9 } : rv(tinta(Q.enf2, f, s), 1), [], 0.3); m.caja(a, y1, -0.02, b, y1 + 0.24, 0.03, rv(tinta(cb, f, s), 1), { f: 'xXyYZ', b: 0.005, paso: 0.3 }); } }       // la fachada vuelve 0,3 m por la esquina
    const [a, b] = lado(0.32, FO);
    if (!buena) { pano(m, a, b, 0, yf, 0, q, [], 1.2); return; }
    const c = s > 0 ? 2 : 0, W = [];
    for (let f = 1; f <= NP; f++) { W.push([2.35, f, 0.62, 0.9, 1.05, 0], [5.7, f, 0.5, 0.62, 1.4, 1]); if (f !== 2) W.push([7.9, f, 0.9, 1.05, 0.95, 2]); }
    for (const [u, f, w, h, dy, t] of W) { const y = yPiso(f) + dy, x = U(u), n = f * 11 + t, D = { x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z: 0, hojas: w > 0.7 ? 2 : 1, fino: w < 0.7, s: 300 + n + (s > 0 ? 0 : 50), piso: [c, f], k: 0.85, per: az(n, 1) < 0.5 ? [ar(0.1, 0.4, n, 2), elige([cC, cM, cG], n, 3)] : null, col: az(n, 4) < 0.4 ? Q.blanco : Q.alu }; H.push(D); hueco(o, D, 0, cr.map(v => v * 0.95), 0.045); carpinteria(o, D);
      if ((f === 1 && t !== 1) || (t === 0 && f === 2)) { const qr = li(Q.hierro, 0.3), z = 0.06, N = Math.round(w / 0.11); for (let i = 0; i <= N; i++) { const X = mx(D.x0 - 0.02, D.x1 + 0.02, i / N); m.caja(X - 0.007, y - 0.04, z, X + 0.007, y + h + 0.04, z + 0.014, qr, { f: 'xXZ' }); } for (const Y of [y + 0.06, y + h - 0.08]) { m.caja(D.x0 - 0.06, Y, z - 0.005, D.x1 + 0.06, Y + 0.025, z, qr, { f: 'yYZ' }); for (const X of [D.x0 - 0.06, D.x1 + 0.04]) m.caja(X, Y, 0, X + 0.02, Y + 0.025, z, qr, { f: 'xXyY' }); } }
      if (t === 0 && f === 3) { const lx = [D.x0 - 0.05, D.x1 + 0.05]; for (const X of lx) m.tubo([[X, y - 0.2, 0], [X, y - 0.14, 0.42]], 0.008, li(Q.galva), 5); tendal(o, lx[0], lx[1] + 0.02, y - 0.15, 0.34, 71, [1, 4, 4]); } }
    pano(m, a, b, 0, yf, 0, q, H, 0.55);
    // remiendos del revoco, tubos de bajada, aires, cables grapados y una caja de registro
    const pvc = (u, col, r, y0, y1, n) => { const x = U(u), z = r + 0.02; m.tubo(Array.from({ length: 10 }, (_, i) => [x + 0.006 * Math.sin(i * 1.7 + n), mx(y0, y1, i / 9), z]), r, li(col, 0.6), 9); for (let y = y0 + 0.9; y < y1; y += 2.05) { m.torno(x, y, z, [[r, 0], [r + 0.012, 0.01], [r + 0.012, 0.08], [r, 0.09]], li(col.map(v => v * 0.85), 0.5), 9); m.caja(x - r - 0.03, y + 0.6, 0, x + r + 0.03, y + 0.63, z, li(Q.hierro), { f: 'xXyYZ' }); } };
    pvc(0.62, tinta(rgb(0x8d8f8c), casa === 'A' ? 1 : 2), 0.05, 0.1, TEJADO + 0.3, 1); pvc(4.55, tinta(rgb(0xa79c8a), 3), 0.055, 0.1, TEJADO - 1.0, 2); pvc(4.78, rgb(0x6d5a4a), 0.03, 3.6, TEJADO - 3, 3);
    for (const [u, y, n] of casa === 'A' ? [[3.55, 4.6, 1], [3.6, 10.7, 2], [6.75, 8.2, 3]] : [[3.5, 7.5, 4], [1.45, 10.35, 5], [3.62, 13.3, 6], [6.7, 5.0, 7]]) aire(o, U(u), y, 0, n * 13);
    for (const [u, y0, y1, r] of [[1.2, 0.4, 14.9, 0.007], [1.24, 3.1, 12.2, 0.005], [3.05, 6.2, 15.2, 0.006], [5.2, 2.6, 11.4, 0.006]]) { const P = []; for (let y = y0; y <= y1; y += 0.55) P.push([U(u) + 0.02 * Math.sin(y * 1.3 + u * 5), y, 0.012]); m.tubo(P, r, li(rgb(0x1d1d1d)), 5); }
    { const P = []; for (let u = 0.5; u < 9.6; u += 0.3) { const g = ((u + 9) % 1.2) / 1.2; P.push([U(u), 3.28 - 0.05 * Math.sin(g * Math.PI), 0.015]); } if (s < 0) P.reverse(); m.tubo(P, 0.011, li(rgb(0x1d1d1d)), 5); m.tubo(P.map(p => [p[0], p[1] - 0.035, p[2]]), 0.007, li(rgb(0x77736a)), 4); }
    m.caja(U(1.75) - 0.14, 3.0, 0, U(1.75) + 0.14, 3.36, 0.1, li(rgb(0xc4bfb0), 0.6), { f: 'xXyYZ', b: 0.008 });
  });
}
// los bajos: portal en el centro, ventanas con reja y puerta de garaje. Delante van el seto y la tapia
function bajos(o) {
  const { fac, casa } = o, mA = casa === 'A', h = BJ - BA.losa, qz = { c: tinta(mA ? rgb(0x8b7f70) : rgb(0x9a8d78), 2), k: K.gra, s: 0.7 }, qm = rv(tinta(mA ? rgb(0xb3a68f) : Q.enf2, 1), 0.9), P = { x0: -1.15, x1: 1.15, y0: 0.02, y1: 2.55 }, g = mA ? 3.55 : -3.55, G = { x0: g - 1.35, x1: g + 1.35, y0: 0.02, y1: 2.5 }, v = -g, VV = [[v - 0.95, 1.0], [v + 0.75, 1.0]].map(([x, w]) => ({ x0: x - w / 2, x1: x + w / 2, y0: 1.05, y1: 2.35 }));
  pano(fac, X0, X1, 0.86, h, 0, qm, [P, G, ...VV], 0.36); pano(fac, X0, X1, 0, 0.86, 0.02, qz, [P, G], 0.36); for (const [a, b] of [[X0, P.x0], [P.x1, X1]]) { const [p, r] = a < G.x0 && b > G.x0 ? [[a, G.x0], [G.x1, b]] : [[a, b]]; for (const w of [p, r]) if (w && w[1] - w[0] > 0.02) fac.rej([w[0], 0.86, 0], [0, 0, 1], [1, 0, 0], [0, 0.02], cortes(w[1] - w[0], 0.5), qz); }
  for (const [a, b] of [[X0, COLS[0] - 1.5], [COLS[0] + 1.5, COLS[1] - 1.5], [COLS[1] + 1.5, COLS[2] - 1.5], [COLS[2] + 1.5, X1]]) { fac.rej([a, h, 0], [1, 0, 0], [0, 1, 0], cortes(b - a, 0.3), [0, BJ - h], qm); }
  const jam = (r, z1, q) => { const V = cortes(r.y1 - r.y0, 0.4), d = 0.02 - z1; fac.rej([r.x0, r.y0, 0.02], [0, 0, -1], [0, 1, 0], [0, d * 0.4, d], V, q); fac.rej([r.x1, r.y0, z1], [0, 0, 1], [0, 1, 0], [0, d * 0.6, d], V, q); fac.rej([r.x0, r.y1, z1], [1, 0, 0], [0, 0, 1], cortes(r.x1 - r.x0, 0.4), [0, d * 0.6, d], q); };
  // el portal: aluminio, dos fijos y una hoja; número, portero y su visera
  { const q = li(mA ? Q.bronce : Q.negro, 0.2), z = -0.3; jam(P, z - 0.06, { c: tinta(rgb(0xb3a083), 5), k: K.gra, s: 0.4 }); const V = ventana(o, { ...P, s: 77, seed: mA ? 0.27 : 0.62, piso: [1, 1], k: 0.7, puerta: true }, z - 0.03), xs = [P.x0, P.x0 + 0.7, P.x1 - 0.55, P.x1]; for (const x of xs) fac.caja(x - (x === P.x0 ? 0 : 0.03), P.y0, z - 0.05, x + (x === P.x1 ? 0 : 0.03), P.y1, z, q, { f: 'xXZ' }); for (const [a, b] of [[0.02, 0.12], [2.12, 2.18], [2.5, 2.55]]) fac.caja(P.x0, a, z - 0.05, P.x1, b, z, q, { f: 'yYZ' }); fac.tubo([[0.36, 0.85, z + 0.05], [0.36, 1.5, z + 0.05]], 0.014, li(rgb(0xb9a06a)), 7);
    for (let i = 0; i < 3; i++) { V.trozos.push([[xs[i], 0.12, z - 0.03], [xs[i + 1], 0.12, z - 0.03], [xs[i + 1], 2.5, z - 0.03], [xs[i], 2.5, z - 0.03]].map(k => mueve(fac, k))); } fac.caja(-1.5, 2.72, 0, 1.5, 2.84, 0.85, rv(tinta(mA ? Q.crema : Q.banda, 21), 1), { f: 'xXyYZ', b: 0.008, paso: 0.35 });
    lamina(fac, mA ? 'num2' : 'num', 1.24, 2.2, 1.46, 2.42, 0.006); lamina(fac, 'portero', 1.24, 1.2, 1.46, 1.55, 0.012); lamina(fac, 'avisos', xs[1] + 0.1, 1.5, xs[1] + 0.55, 1.67, z + 0.002); }
  // el garaje y las ventanas
  { jam(G, -0.16, rv(rgb(0x9c9284), 0.6)); fac.rej([G.x0 + 0.03, 0.05, -0.1], [1, 0, 0], [0, 1, 0], cortes(2.64, 0.4), cortes(2.43, 0.35), { c: mA ? [0.45, 0.47, 0.46] : [0.42, 0.36, 0.30], k: K.cie, s: 0.4 }); for (const x of [G.x0, G.x1 - 0.045]) fac.caja(x, 0.02, -0.14, x + 0.045, G.y1, -0.07, li(Q.gris, 0.4), { f: x === G.x0 ? 'XZ' : 'xZ' }); lamina(fac, 'vado', G.x1 + 0.08, 1.6, G.x1 + 0.30, 1.96, 0.006); }
  VV.forEach((w, i) => { const D = { ...w, z: 0, hojas: 2, s: 88 + i, piso: [mA ? 0 : 2, 1], k: 0.8, per: [0.25 + i * 0.2, mA ? cC : cM], col: mA ? Q.alu : Q.bronce }; hueco(o, D, 0, Q.crema2, 0.045); carpinteria(o, D); const qr = li(Q.reja, 0.3), z = 0.055; for (let k = 0; k <= 8; k++) { const X = mx(w.x0 + 0.02, w.x1 - 0.02, k / 8); fac.caja(X - 0.007, w.y0 + 0.02, z, X + 0.007, w.y1 - 0.04, z + 0.014, qr, { f: 'xXZ' }); } for (const Y of [w.y0 + 0.1, w.y1 - 0.12]) fac.caja(w.x0 - 0.05, Y, z - 0.004, w.x1 + 0.05, Y + 0.025, z, qr, { f: 'yYZ' }); });
}
// tubos, cables y cajas de la fachada
function instalaciones(o) {
  const { fac, casa } = o, mA = casa === 'A', pvc = (x, c, y0, y1) => { const z = ZB + 0.05; fac.tubo(Array.from({ length: 12 }, (_, i) => [x, mx(y0, y1, i / 11), z]), 0.042, li(c, 0.5), 9); for (let y = y0 + 0.8; y < y1; y += 1.9) fac.torno(x, y, z, [[0.042, 0], [0.053, 0.01], [0.053, 0.07], [0.042, 0.08]], li(c.map(v => v * 0.85), 0.5), 9); };
  pvc(mA ? 5.36 : -5.36, tinta(rgb(mA ? 0x94948e : 0xb9ad98), 1), 0.1, TEJADO - 0.2); pvc(mA ? -5.34 : 5.34, tinta(rgb(0x9a9a94), 2), 0.1, TEJADO - 0.2);
  if (mA) { const x = -5.16, q = li(rgb(0xb7a06a), 0.6), z = ZB + 0.025; fac.tubo([[x, 0.5, z], ...[1, 2, 3, 4].map(n => [x, yPiso(n) + 0.7, z])], 0.014, q, 6); for (let n = 1; n <= 4; n++) fac.tubo([[x, yPiso(n) + 0.45, z], [x + 0.09, yPiso(n) + 0.45, z], [x + 0.115, yPiso(n) + 0.45, 0.03], [x + 0.115, yPiso(n) + 0.25, 0.03]], 0.011, q, 5); }
  const cab = (P, r = 0.006) => fac.tubo(P, r, li(rgb(0x1f1f1f)), 5); for (const [x, b, z] of mA ? [[-1.58, 4.4, ZB], [1.98, 7.3, ZB], [-4.86, 13.4, 0], [4.9, 10.6, 0]] : [[-1.97, 6.6, ZB], [1.58, 4.2, ZB], [-4.8, 10.2, 0]]) { const P = []; for (let y = TEJADO + PE; y > b; y -= 0.6) P.push([x + 0.028 * Math.sin(y * 0.9 + x) + (y - b < 0.7 ? -0.08 : 0), y, y > TEJADO - 0.3 ? (y > TEJADO + 0.1 ? 0.13 : 0.81) : z + 0.012]); cab(P); }
  // el haz de teléfono y luz, grapado bajo las terrazas de la primera
  for (let c = 0; c < 4; c++) { const P = []; for (let x = X0 + 0.05; x <= X1 - 0.03; x += 0.25) { const g = Math.abs(((x + 40) % 0.78) - 0.39); P.push([x, BJ - BA.losa - 0.09 - c * 0.02 - 0.018 * Math.cos(g / 0.39 * 1.57) * (0.4 + az(Math.floor((x + 40) / 0.78), c)), 0.016 + c * 0.004]); } fac.tubo(P, 0.0065 + 0.002 * (c % 2), li(rgb(c === 2 ? 0x8a867c : 0x1c1c1c)), 4); }
  for (const [x, a, b, y] of [[-1.72, 0.2, 0.26, 2.98], [2.0, 0.24, 0.3, 2.9]]) fac.caja(x - a / 2, y - b, 0, x + a / 2, y, 0.08, li(rgb(0xc9c4b6), 0.6), { f: 'xXyYZ', b: 0.008 });
}

export function obra(id) {
  const casa = id === 'A' ? CA : CB, o = { casa: id, fac: new Malla('fac'), tel: new Malla('tel', 1), hoj: new Malla('hoj', 1), win: [] }, L = [o.fac, o.tel, o.hoj], pon = i => { if (i === 3) return todo(); L[i].con(giro(casa.x, 0, CASA.z), () => pon(i + 1)); };
  const todo = () => {
    for (let c = 0; c < 3; c++) for (let f = 1; f <= NP; f++) { vuelo(o, c, f); terraza(o, c, f, VIDA[id][c][f]); }
    machones(o); remate(o); bajos(o); medianera(o, 1, id === 'A'); medianera(o, -1, id === 'B'); instalaciones(o); azotea(o);
  }; pon(0);
  // las partes que se giran (medianeras) van con la matriz de fac: la ropa y las hojas que se cuelguen allí usan la misma
  return o;
}
// en qué hoja de la mugre cae un vértice del mundo: [u, v, capa] · 0 fachada A · 1 fachada B · 2 medianera de A · 3 medianera de B
export const MUGRE = { x0: -5.6, w: 11.2, y0: 0, h: 17, z0: -10.2, d: 10.4 };
export function mugre(id, x, y, z, nx, ny) { const c = id === 'A' ? CA : CB, l = x - c.x, k = z - CASA.z, m = id === 'A' ? 0 : 1, M = MUGRE; return Math.abs(l) > 5.3 && Math.abs(nx) > 0.7 && k < 0.13 ? [(k - M.z0) / M.d, (y - M.y0) / M.h, 2 + m] : [(l - M.x0) / M.w, (y - M.y0) / M.h, m]; }
