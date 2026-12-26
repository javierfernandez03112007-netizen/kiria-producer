// LA OBRA de la calle: toda la geometría fija (bloque de los 70, bajos, acera, bordillo, mobiliario), en mallas fundidas y SIEMPRE en el mismo orden. Puro (sin DOM ni three):
// calle.js la pinta y calle_hornear.js le calcula la luz de cada vértice.   obra() → { fac, vid, tel, cal, asf, hoj, … }
// Planos de la fachada (z): 0 forjados y recercados (por ahí pasa el hollín de fuego.js, a 0,012) · −0,025 ladrillo · −0,05 antepechos · −0,6 fondo de las terrazas.
import { FACHADA as F, ACERA, VENTANA, VENTANA2, BALCON, BALCONES, MUPI, CAMION, CONTENEDOR } from './sitios.js';
import { Malla, CAPA as K, cl, mx, sm, az, ar, elige, rgb, tinta, cortes, giro } from './calle_kit.js';
import { COCHE, SILLA, abre } from './calle_modelos.js';

export const yP = n => F.bajo + (n - 1) * F.alto, FORJ = 0.3, ZL = -0.025, ZA = -0.05, ZT = -0.6, SUELO = ACERA.y;
// columnas de ventanas (a la altura de VENTANA en todas las plantas) y sus huecos
const alf = VENTANA.y - VENTANA.h / 2 - yP(2), din = VENTANA.y + VENTANA.h / 2 - yP(2);
export const COL = { a: { x: -13.4, w: 1.8 }, b: { x: -6.25, w: 2.0 }, c: { x: VENTANA.x, w: VENTANA.w }, d: { x: VENTANA2.x, w: VENTANA2.w }, e: { x: 8.25, w: 0.66, y0: alf + 0.72 }, f: { x: 14.1, w: 1.6 } };
const Q = {   // colores (lineales) y capa
  crema: rgb(0xd3c7ae), crema2: rgb(0xc9bda6), tierra: rgb(0xb08c68), tierra2: rgb(0xa2835f), blanco: rgb(0xe6e2d8), alu: rgb(0xb4b6b6), bronce: rgb(0x55402f), gris: rgb(0x8d9090), negro: rgb(0x242424), reja: rgb(0x34302c), piedra: rgb(0xb9ae9b), zocalo: rgb(0x6f675d), barro: rgb(0xa5694a), madera: rgb(0x7a5236), verde: rgb(0x2f5a3c), naranja: rgb(0xb8743f), toldoV: rgb(0x446f55), rojo: rgb(0xa8281f), hierro: rgb(0x4a4744), galva: rgb(0x9aa0a2),
};
const ANTE = [0xb08c68, 0xa2835f, 0xb39878, 0x9b7e5e, 0xad8a62, 0xb9a282].map(c => rgb(c));
const PERS = [0xd8cdb2, 0xd3c9b0, 0xddd5c2, 0xe9e6de, 0xd0c4a6, 0x6e4c31, 0x9d9c97, 0xe4dfd2, 0xc9bb9b, 0x7b5a3c].map(c => rgb(c));
const rv = (c, s = 1, e = 1) => ({ c, k: K.rev, s, e }), li = (c, s = 0) => ({ c, k: K.lis, s });

// ---------------------------------------------------------------- carpintería: marco, hojas correderas, cristales, persiana. z = cara del paramento donde va
//  v = { x0, x1, y0, y1, z, hojas, col, ab (0–1: cuánto se ha corrido la última), per [cuánto baja 0–1, color, torcida m], cort [tipo, cuánto, color], s semilla, fondo (tipo de cuarto), puerta }
function carpinteria(o, v) {
  const { fac, vid } = o, { x0, x1, y0, y1, z = 0 } = v, w = x1 - x0, h = y1 - y0, zf = z - 0.15, q = li(v.col || Q.alu), n = v.hojas || 2, e = 0.042, s = v.s || 0;
  const mar = (a, b, c, d, z0, z1, g, zoc = g) => { fac.caja(a, c, z0, a + g, d, z1, q, { f: 'xXZ' }); fac.caja(b - g, c, z0, b, d, z1, q, { f: 'xXZ' }); fac.caja(a + g, d - g, z0, b - g, d, z1, q, { f: 'yZ' }); fac.caja(a + g, c, z0, b - g, c + zoc, z1, q, { f: 'YZ' }); };
  mar(x0, x1, y0, y1, zf - 0.06, zf, e);
  const a = x0 + e, b = x1 - e, W = (b - a) / n, so = 0.028, co = v.cort || [0, 0, [0.8, 0.8, 0.8]]; vid.w4 = [x0, y0, w, h];
  for (let i = 0; i < n; i++) {
    const zh = zf - (i % 2 ? 0.045 : 0.018); let p = a + W * i - (i ? so : 0), r = a + W * (i + 1) + (i < n - 1 ? so : 0); if (i === n - 1 && v.ab) { const d = v.ab * (W - 0.06); p -= d; r -= d; }
    mar(p, r, y0 + e, y1 - e, zh - 0.022, zh, 0.045, v.puerta ? 0.16 : 0.055);
    const t = [az(s, i, 1) - 0.5, az(s, i, 2) - 0.5]; vid.w5 = [s + i * 0.013, co[0] + cl(co[1], 0, 0.98), v.fondo || 0, t[0]]; const c = co[2] || [0.8, 0.8, 0.78], qv = { c, k: 0, s: t[1] };
    vid.quad([p + 0.04, y0 + e + 0.05, zh - 0.012], [r - 0.04, y0 + e + 0.05, zh - 0.012], [r - 0.04, y1 - e - 0.04, zh - 0.012], [p + 0.04, y1 - e - 0.04, zh - 0.012], qv, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  if (v.ab) { const r = b, p = b - v.ab * (W - 0.06); vid.w5 = [s + 0.7, co[0] + cl(co[1], 0, 0.98), 100 + (v.fondo || 0), 0]; vid.quad([p, y0 + e, zf - 0.06], [r, y0 + e, zf - 0.06], [r, y1 - e, zf - 0.06], [p, y1 - e, zf - 0.06], { c: co[2] || [0.8, 0.8, 0.78], k: 0, s: 0 }, [[0, 0], [1, 0], [1, 1], [0, 1]]); }   // el hueco abierto: cuarto sin cristal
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
  const m = o.tel, base = m.nv, pt = (i, j) => P(i / nu, j / nv);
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
const ROPA = [0xe8e4dc, 0x3f5f86, 0xb0463c, 0xd9d2c0, 0x2d3f4f, 0x7e9a76, 0xe0b64a, 0x8c8f96, 0xc9798a, 0xf0ede6].map(c => rgb(c));
function tendal(o, x0, x1, y, z, s, lista) {                                  // cuerda con ropa (y su pequeña catenaria)
  const w = x1 - x0, cat = x => y - 0.05 * (1 - ((x - x0) / w * 2 - 1) ** 2), P = []; for (let i = 0; i <= 8; i++) { const x = mx(x0, x1, i / 8); P.push([x, cat(x), z]); } o.fac.tubo(P, 0.004, li(Q.blanco), 4);
  const an = [0.56, 0.62, 0.42, 1.3, 0.14]; let x = x0 + 0.1, i = 0; while (true) { const t = lista[i % lista.length], a = an[t]; if (x + a > x1 - 0.05) break; prenda(o, x + a / 2, cat(x + a / 2) - 0.006, z, t, tinta(elige(ROPA, s, i), s, i), s + i); x += a + ar(0.03, 0.12, s, i, 3); i++; }
}

// ---------------------------------------------------------------- cachivaches
function lamina(m, n, x0, y0, x1, y1, z, c = [1, 1, 1], s = 0) { const [k, a, b, d, e] = DIB[n]; return m.rej([x0, y0, z], [1, 0, 0], [0, 1, 0], cortes(x1 - x0, 0.5, false), cortes(y1 - y0, 0.5, false), { c, k, s, uv: (u, v) => [mx(a, d, u / (x1 - x0)), mx(b, e, v / (y1 - y0))] }); }   // un dibujo del atlas, plano, mirando a +z
const dib = (k, x, y, w, h) => [k, (x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024];                            // [capa, u0, v0, u1, v1] con el recuadro en píxeles desde arriba
export const DIB = {
  bar: dib(K.r0, 0, 0, 1024, 144), farmacia: dib(K.r0, 0, 144, 1024, 144), fruteria: dib(K.r0, 0, 288, 1024, 144), merceria: dib(K.r0, 0, 432, 720, 128), papeleria: dib(K.r0, 0, 560, 720, 128),
  aire: dib(K.r0, 0, 688, 448, 336), aire2: dib(K.r0, 448, 688, 448, 336), num: dib(K.r0, 720, 432, 128, 128), portero: dib(K.r0, 848, 432, 176, 256), rejilla: dib(K.r0, 720, 560, 128, 128), cruz: dib(K.r0, 896, 688, 128, 128), vado: dib(K.r0, 896, 816, 128, 208),
  iBar: dib(K.r1, 0, 0, 1024, 512), iFarma: dib(K.r1, 0, 512, 512, 512), pos1: dib(K.r1, 512, 512, 171, 256), pos2: dib(K.r1, 683, 512, 171, 256), pos3: dib(K.r1, 854, 512, 170, 256),
  iPortal: dib(K.r2, 0, 0, 512, 512), iFruta: dib(K.r2, 512, 0, 512, 512), fiestas: dib(K.r2, 0, 512, 192, 272), alquila: dib(K.r2, 192, 512, 256, 176), menu: dib(K.r2, 448, 512, 160, 272), ofertas: dib(K.r2, 608, 512, 416, 272), avisos: dib(K.r2, 192, 688, 256, 96), cajas: dib(K.r2, 0, 784, 1024, 240),
  tag1: dib(K.r3, 0, 0, 512, 256), tag2: dib(K.r3, 512, 0, 512, 256), tag3: dib(K.r3, 640, 896, 256, 128), puerta: dib(K.r3, 0, 256, 384, 768), buzon: dib(K.r3, 384, 256, 256, 256), papelera: dib(K.r3, 640, 256, 256, 256), arqueta: dib(K.r3, 384, 512, 256, 256), tapa: dib(K.r3, 640, 512, 384, 384), sumidero: dib(K.r3, 384, 768, 256, 128), matricula: dib(K.r3, 384, 896, 256, 64),
};
// aparato de aire en la pared: ménsulas, caja de canto redondo, frontal con su rejilla, tubo forrado y gotera
function aire(o, x, y, z0, s) {
  const { fac } = o, w = 0.8, h = 0.55, d = 0.28, z = z0 + 0.07, c = tinta(az(s) < 0.55 ? rgb(0xe3e0d6) : rgb(0xcfc7b2), s), q = li(c, 0);
  fac.caja(x - w / 2, y, z, x + w / 2, y + h, z + d, q, { f: 'xXyYZ', b: 0.022 }); lamina(fac, az(s, 2) < 0.6 ? 'aire' : 'aire2', x - w / 2 + 0.02, y + 0.02, x + w / 2 - 0.02, y + h - 0.02, z + d + 0.002, c);
  for (const dx of [-0.26, 0.26]) { fac.caja(x + dx - 0.02, y - 0.035, z0, x + dx + 0.02, y, z + d + 0.03, li(Q.galva), { f: 'xXyZ' }); fac.quad([x + dx, y - 0.3, z0 + 0.005], [x + dx + 0.012, y - 0.3, z0 + 0.005], [x + dx + 0.012, y - 0.03, z + d], [x + dx, y - 0.03, z + d], li(Q.galva)); }
  const g = az(s, 4) < 0.5 ? 1 : -1, X = x + g * (w / 2 - 0.06); fac.tubo([[X, y + 0.1, z + 0.05], [X + g * 0.1, y + 0.02, z0 + 0.06], [X + g * 0.12, y - 0.12, z0 + 0.035], [X + g * 0.12, y - 0.55, z0 + 0.03]], 0.02, li(rgb(0xd8d2c2)), 6);
}
function parabolica(o, x, y, z, r, s) {                                         // antena de plato con su brazo
  const { fac } = o, q = li(tinta(rgb(0xcfcdc6), s)), L = []; for (let i = 0; i <= 5; i++) { const a = r * i / 5; L.push([Math.max(0.001, a), a * a * 0.55 / r]); }
  fac.con(giro(x, y, z, 0.95, ar(-0.5, 0.2, s), 0), m => { m.torno(0, 0, 0, L, q, 16); m.torno(0, 0, 0, L.slice().reverse().map(([a, b]) => [a, b - 0.006]), li(rgb(0x9b9a95)), 16); m.tubo([[0, 0.02, -r * 0.95], [0, r * 0.62, 0]], 0.008, li(Q.galva), 5); m.caja(-0.025, r * 0.58, -0.03, 0.025, r * 0.72, 0.03, li(rgb(0x8a8a88))); });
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
  const m = o.hoj, [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)], U = [cy, 0, -sy], V = [sy * sx, cx, cy * sx], W = [sy * cx, -sx, cy * cx], g = [x - C[0], (y - C[1]) * 1.2 + 0.05, z - C[2]], l = Math.hypot(...g) || 1, n = [0, 1, 2].map(i => g[i] / l * 0.8 + W[i] * 0.35 * (W[2] < 0 ? -1 : 1)), b = m.nv, rg = [[0, 0.5, 0.5, 1], [0.5, 0.5, 1, 1], [0, 0, 0.5, 0.5], [0.5, 0, 0.75, 0.25], [0.75, 0, 1, 0.25]][d], L = Math.hypot(...n), f = az(s, 77), co = [mx(0.8, 1.2, f), mx(0.85, 1.12, az(s, 78)), mx(0.7, 1.1, az(s, 79))]; m.w4 = [4, 1, az(s, 5) * 6.28, 0.02 + 0.03 * az(s, 6)];
  for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) m.v(x + (U[0] * i + V[0] * (j - 0.3)) * t, y + (U[1] * i + V[1] * (j - 0.3)) * t, z + (U[2] * i + V[2] * (j - 0.3)) * t, n[0] / L, n[1] / L, n[2] / L, mx(rg[0], rg[2], i + 0.5), mx(rg[1], rg[3], j), { c: co, k: d, s: 0 });
  m.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
}

// ---------------------------------------------------------------- terrazas: retranqueadas 0,6 m y con vuelo; barandilla de barrotes de 12 mm y pasamanos redondo de 24 mm de radio
function baranda(o, x0, x1, y, zb, z0, c, s) {
  const m = o.fac, yb = y + (BALCON.yBar - BALCON.y), q = li(c, 0.25), xa = x0 + 0.035, xb = x1 - 0.035, r = 0.024, k = 0.07, e = 0.006;
  m.tubo([[xa, yb, z0], [xa, yb, zb - k], [xa + k * 0.13, yb, zb - k * 0.5], [xa + k * 0.5, yb, zb - k * 0.13], [xa + k, yb, zb], ...[1, 2, 3, 4, 5, 6, 7].map(i => [mx(xa + k, xb - k, i / 8), yb, zb]), [xb - k, yb, zb], [xb - k * 0.5, yb, zb - k * 0.13], [xb - k * 0.13, yb, zb - k * 0.5], [xb, yb, zb - k], [xb, yb, z0]], r, q, 8);
  const pal = (x, z, a, y0, y1) => m.caja(x - a, y0, z - a, x + a, y1, z + a, { ...q, c: tinta(c, x, z, y) }, { f: 'xXZ', paso: 0.6 });
  m.caja(xa, y + 0.07, zb - 0.015, xb, y + 0.082, zb + 0.015, q, { f: 'yYZ' }); for (const x of [xa, xb]) m.caja(x - 0.015, y + 0.07, z0, x + 0.015, y + 0.082, zb, q, { f: 'xXyY' });
  for (const x of [xa, mx(xa, xb, 1 / 3), mx(xa, xb, 2 / 3), xb]) pal(x, zb, 0.014, y, yb - r * 0.7);
  const n = Math.round((xb - xa) / 0.112), nz = Math.round((zb - z0) / 0.112); for (let i = 1; i < n; i++) { const x = mx(xa, xb, i / n); if (Math.abs(((i / n * 3) % 1 + 1.5) % 1 - 0.5) < 0.02) continue; const d = az(s, i) < 0.03 ? 0.02 : 0; pal(x + d, zb, e, y + 0.08, yb - r * 0.7); } for (let i = 1; i < nz; i++) for (const x of [xa, xb]) pal(x, mx(z0, zb, i / nz), e, y + 0.08, yb - r * 0.7);
}
function terraza(o, B, n, v) {
  const { fac } = o, { x0, x1 } = B, y = yP(n), z1 = v.z1 || BALCON.z1, zb = z1 - (BALCON.z1 - BALCON.zBar), yt = y + F.alto - 0.16, s = n * 17 + Math.round(x0 * 3), X = cortes(x1 - x0, 0.36), pa = rv(v.pared || Q.crema2, 0.35), pd = { x0: v.px ?? x0 + 0.42, w: v.pw || 1.75, h: 2.14 }, d0 = pd.x0, d1 = pd.x0 + pd.w, yd = y + 0.03;
  // la caja: fondo con su puerta, costados, techo (lo pone el forjado de arriba) y suelo de baldosa
  { const U = [...new Set([...cortes(d0 - x0, 0.36), ...cortes(d1 - d0, 0.36).map(u => u + d0 - x0), ...cortes(x1 - d1, 0.36).map(u => u + d1 - x0)].map(u => +u.toFixed(4)))].sort((a, b) => a - b), V = [...new Set([...cortes(pd.h + 0.03, 0.36), ...cortes(yt - yd - pd.h, 0.3).map(t => t + pd.h + 0.03)].map(u => +u.toFixed(4)))].sort((a, b) => a - b); fac.rej([x0, y, ZT], [1, 0, 0], [0, 1, 0], U, V, pa, (u, t) => u > d0 - x0 && u < d1 - x0 && t > 0.03 && t < pd.h + 0.03); }
  const Z = cortes(ZL - ZT, 0.3), V = cortes(yt - y, 0.36); fac.rej([x0, y, ZL], [0, 0, -1], [0, 1, 0], Z, V, pa); fac.rej([x1, y, ZT], [0, 0, 1], [0, 1, 0], Z, V, pa);
  const pue = { x0: d0, x1: d1, y0: yd, y1: yd + pd.h, z: ZT + 0.02, hojas: 2, puerta: true, s, ...v.puerta }; hueco(o, pue, ZT, v.pared || Q.crema2);
  if (!v.abierta) carpinteria(o, pue); else interior(o, d0, d1, y, yt, s);
  // barandilla o cerramiento
  if (v.cierre) {
    const c = v.cierre, h0 = y + 0.98, za = zb + 0.02; fac.caja(x0 + 0.01, y, za - 0.05, x1 - 0.01, h0, za, li(c, 0.6), { f: 'xXYZ', paso: 0.4 }); for (let i = 1; i < 5; i++) { const x = mx(x0, x1, i / 5); fac.caja(x - 0.012, y + 0.04, za, x + 0.012, h0 - 0.04, za + 0.008, li(c.map(t => t * 0.8), 0.5), { f: 'xXZ' }); }
    carpinteria(o, { x0: x0 + 0.02, x1: x1 - 0.02, y0: h0, y1: yt - 0.01, z: za + 0.13, hojas: 4, col: c, s: s + 3, cort: v.cortC || [2, 0.55, rgb(0xe8e3d6)], ab: v.abC || 0 }); for (const x of [x0 + 0.02, x1 - 0.02]) { const g = x < (x0 + x1) / 2; fac.caja(x - 0.012, y, 0, x + 0.012, h0, za - 0.05, li(c, 0.4), { f: g ? 'x' : 'X', paso: 0.4 }); fac.caja(x - 0.012, h0, 0, x + 0.012, yt - 0.01, 0.05, li(c, 0.4), { f: g ? 'xZ' : 'XZ' }); o.vid.w4 = [0, h0, 1, 1.6]; o.vid.w5 = [s + 5, 2.6, 0, 0.1]; const a = [x, h0 + 0.04, 0.05], b = [x, h0 + 0.04, za - 0.05], t = yt - 0.05; o.vid.quad(...(g ? [a, b, [x, t, za - 0.05], [x, t, 0.05]] : [b, a, [x, t, 0.05], [x, t, za - 0.05]]), { c: rgb(0xe8e3d6), k: 0, s: 0 }, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  } else baranda(o, x0, x1, y, zb, 0, v.reja || Q.reja, s);
  if (v.brezo) fac.rej([x0 + 0.05, y + 0.09, zb - 0.02], [1, 0, 0], [0, 1, 0], cortes(x1 - x0 - 0.1, 0.4), cortes(0.9, 0.3), { c: v.brezo, k: K.mad, s: 0.1 });
  if (v.toldo) toldo(o, x0 + 0.06, x1 - 0.06, { yA: y + F.alto - 0.27, zA: z1 - 0.1, yB: y + (v.toldo.baja ?? 1.35), zB: z1 + (v.toldo.sale ?? 0.6), s, ...v.toldo });
  if (v.ropa) tendal(o, x0 + 0.1, x1 - 0.1, y + (v.ropa.y ?? 2.0), v.ropa.z ?? zb - 0.18, s, v.ropa.l);
  for (const [x, z, r, t, h = 0] of v.plantas || []) maceta(o, x, y + h, z, r, t, s + x * 7);
  for (const [x, z] of v.butano || []) butano(o, x, y, z, s + x);
  if (v.plato) parabolica(o, v.plato[0], y + 1.32, zb + 0.06, v.plato[1], s);
  if (v.aire) aire(o, v.aire[0], y + v.aire[1], v.aire[2] ?? ZT, s + 9);
}
// el forjado que vuela: techo de la terraza de abajo, canto y suelo de la de arriba
function vuelo(o, B, n, z1) {
  const { fac } = o, { x0, x1 } = B, y = yP(n), t = 0.16, X = cortes(x1 - x0, 0.36), Z = cortes(z1 - ZT, 0.3), c = tinta(Q.crema, n, x0), q = rv(c, 0.9), g = 0.012;
  fac.rej([x0, y - t, ZT], [1, 0, 0], [0, 0, 1], X, Z, rv(c.map(v => v * 0.96), 0.6)); fac.rej([x0, y, ZT], [0, 0, 1], [1, 0, 0], Z, X, { c: tinta(rgb(0xa88a70), n, x0, 3), k: K.gra, s: 0 });
  fac.rej([x0, y - t, z1], [1, 0, 0], [0, 1, 0], X, [0, 0.03, t - g, t], q); fac.rej([x0, y - t, 0], [0, 0, 1], [0, 1, 0], cortes(z1, 0.3), [0, t], q); fac.rej([x1, y - t, z1], [0, 0, -1], [0, 1, 0], cortes(z1, 0.3), [0, t], q);
}
// el cuarto oscuro de detrás del balcón abierto (2.ª planta, columna del medio): paredes, suelo, una puerta al fondo y un mueble
function interior(o, d0, d1, y, yt, s) {
  const m = o.fac, a = d0 - 0.5, b = d1 + 0.5, z0 = ZT - 0.24, z1 = ZT - 3.6, h = 2.55, q = c => ({ c: rgb(c), k: K.rev, s: 0 }), X = cortes(b - a, 0.5), Y = cortes(h, 0.5), Z = cortes(z0 - z1, 0.5), y0 = y + 0.02;
  m.rej([a, y0, z1], [1, 0, 0], [0, 1, 0], X, Y, q(0xc9b48f)); m.rej([a, y0, z0], [0, 0, -1], [0, 1, 0], Z, Y, q(0xc9b48f)); m.rej([b, y0, z1], [0, 0, 1], [0, 1, 0], Z, Y, q(0xc9b48f)); m.rej([a, y0, z1], [0, 0, 1], [1, 0, 0], Z, X, { c: rgb(0x8a6647), k: K.mad, s: 0 }); m.rej([a, y0 + h, z1], [1, 0, 0], [0, 0, 1], X, Z, q(0xd8d2c6));
  for (const [x, w] of [[a, d0 - a], [d1, b - d1]]) m.rej([x + w, y0, z0], [-1, 0, 0], [0, 1, 0], [0, w], Y, q(0xc9b48f)); m.rej([d1, y0 + 2.16, z0], [-1, 0, 0], [0, 1, 0], [0, d1 - d0], [0, h - 2.16], q(0xc9b48f));
  m.caja(a + 0.25, y0, z1, a + 1.05, y0 + 2.05, z1 + 0.04, li(rgb(0x6b4a30)), { f: 'xXYZ' }); m.caja(b - 0.5, y0, z1 + 0.6, b - 0.02, y0 + 0.85, z1 + 2.1, li(rgb(0x5a4030)), { f: 'xYzZ', b: 0.01 }); m.caja(b - 1.25, y0 + 1.25, z1, b - 0.6, y0 + 1.75, z1 + 0.03, li(rgb(0x3b5560)), { f: 'xXyYZ' });
  const qa = li(Q.alu, 0), zf = ZT - 0.13; for (const x of [d0, d1 - 0.04]) m.caja(x, y + 0.03, zf - 0.07, x + 0.04, y + 2.17, zf, qa, { f: 'xXZ' }); m.caja(d0, y + 2.13, zf - 0.07, d1, y + 2.17, zf, qa, { f: 'yZ' }); m.caja(d0, y + 0.03, zf - 0.07, d1, y + 0.05, zf, qa, { f: 'YZ' });
  // la hoja corrida a la izquierda, y la cortina que sale con el aire
  const w = (d1 - d0) / 2; for (const x of [d0 + 0.04, d0 + w - 0.04]) m.caja(x, y + 0.05, zf - 0.06, x + 0.05, y + 2.13, zf - 0.03, qa, { f: 'xXZ' }); m.caja(d0 + 0.04, y + 0.05, zf - 0.06, d0 + w, y + 0.2, zf - 0.03, qa, { f: 'YZ' }); o.vid.w4 = [d0, y, w, 2.1]; o.vid.w5 = [s + 1, 0, 0, 0.2]; o.vid.quad([d0 + 0.09, y + 0.2, zf - 0.05], [d0 + w - 0.04, y + 0.2, zf - 0.05], [d0 + w - 0.04, y + 2.13, zf - 0.05], [d0 + 0.09, y + 2.13, zf - 0.05], { c: [0.8, 0.8, 0.78], k: 0, s: 0 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  tela(o, (u, v) => { const x = mx(d1 - 0.62, d1 - 0.05, u); return [x + (1 - v) * 0.05, mx(y + 0.12, y + 2.12, v), zf - 0.1 + 0.035 * Math.sin(u * 22) * (1 - 0.3 * v)]; }, 14, 10, { cf: () => rgb(0xe9e4d8), uw: 0.7, vh: 2 }, (u, v) => [5, Math.pow(1 - v, 1.3), 1 + u * 1.2, 0.2]);
}

// ---------------------------------------------------------------- los pisos: vida distinta en cada ventana.  per [cuánto, color, torcida] · cort [0 nada, 1 visillo, 2 visillo a los lados, 3 cortina gruesa, 4 estor; cuánto; color]
const V0 = rgb(0xece8de), cC = PERS[0], cB = PERS[3], cM = PERS[5], cG = PERS[6], cM2 = PERS[9];
const VENT = {
  b: { 1: { per: [0.18, cC], cort: [1, 0.95, V0], reja: Q.negro }, 2: { per: [0.58, PERS[1], 0.09], cort: [2, 0.6, V0], aire: -7.72 }, 3: { per: [0, cC], cort: [2, 0.5, rgb(0xe3cfa4)], ab: 0.8, ropa: true }, 4: { per: [1, cM], cort: [0, 0] }, 5: { per: [0.35, cC], cort: [4, 0.5, rgb(0xcdbf9d)], aire: -4.74 }, 6: { per: [0.5, cG] }, 7: { per: [0.2, cC] } },
  c: { 1: { per: [0.3, PERS[2]], cort: [1, 0.9, V0] }, 3: { per: [0.86, PERS[4], -0.05], cort: [0, 0], sucia: 1 }, 4: { per: [0.22, cC], cort: [3, 0.7, rgb(0x9a5a45)], sucia: 0.5 }, 5: { per: [0.55, PERS[8], 0.13], cort: [1, 0.9, V0] }, 6: { per: [1, cC] }, 7: { per: [0.3, cB] } },
  d: { 1: { per: [0.0, cB], cort: [2, 0.7, rgb(0xf0ece2)], macetas: 3, col: Q.blanco }, 3: { per: [0.5, cC], cort: [1, 0.9, V0], sucia: 0.8 }, 4: { per: [1, cB], col: Q.blanco }, 5: { per: [0.12, cC], cort: [2, 0.5, rgb(0xb9c4c9)] }, 6: { per: [0.6, cM] }, 7: { per: [0.4, cC] } },
  e: { 1: { cort: [5, 0.9, V0] }, 2: { cort: [5, 0.9, V0], ab: 0.7 }, 3: { cort: [5, 0.9, V0] }, 4: { per: [0.5, cC], cort: [5, 0.9, V0] }, 5: { cort: [5, 0.9, V0], ab: 0.6 }, 6: {}, 7: {} },
  a: { 1: { per: [0.4, cC], cort: [1, 0.9, V0], reja: Q.blanco }, 2: { per: [0.75, cM2], cort: [2, 0.5, V0] }, 3: { per: [0.1, cC], cort: [2, 0.7, V0], toldo: [Q.toldoV, null] }, 4: { per: [0.5, cG, 0.06] }, 5: { per: [1, cC] }, 6: { per: [0.3, cC] }, 7: { per: [0.6, cC] } },
  f: { 1: { per: [0.35, cC], cort: [2, 0.6, V0], reja: Q.negro }, 2: { per: [0.62, PERS[7], -0.07], cort: [1, 0.9, V0], toldo: [Q.naranja, null] }, 3: { per: [0.3, cM], cort: [3, 0.6, rgb(0x6f7f6a)] }, 4: { per: [0.8, cC] }, 5: { per: [0.2, cC] }, 6: { per: [0.5, cC] }, 7: { per: [1, cC] } },
};
const BL = BALCONES[0], BM = BALCONES[1], BR = BALCONES[2];
const TERR = [
  { 1: { puerta: { per: [0.32, cC], cort: [2, 0.6, V0] }, plantas: [[-8.62, 0.86, 0.13, 0], [-8.6, 0.5, 0.15, 2], [-10.72, 0.3, 0.12, 0]] }, 2: { puerta: { per: [0.12, cC], cort: [2, 0.4, V0], ab: 0.9 }, plantas: [[-8.6, 0.25, 0.16, 2]] }, 3: { cierre: rgb(0xcfcabd), cortC: [2, 0.6, V0] },
    4: { puerta: { per: [0.5, cM], cort: [1, 0.9, V0] }, toldo: { L: [Q.toldoV, null], baja: 1.25, sale: 0.62 }, plato: [-8.7, 0.34] }, 5: { puerta: { per: [0.2, cC], cort: [2, 0.6, V0] }, toldo: { L: [rgb(0xe2ddd0), Q.toldoV], rec: true }, ropa: { l: [0, 1, 2, 0, 4, 4, 1] } }, 6: { puerta: { per: [0.6, cC] } }, 7: { puerta: { per: [0.4, cC] } } },
  { 1: { z1: 1.12, puerta: { per: [0.45, cC], cort: [2, 0.5, V0] }, butano: [[-3.98, 0.22], [-3.68, 0.2]], plantas: [[-2.55, 0.18, 0.13, 0], [-2.2, 0.2, 0.15, 2]], aire: [-1.98, 0.02, -0.55] }, 2: { abierta: true, pared: rgb(0xcfc4ad), px: BM.x0 + 0.5, pw: 1.75 },
    3: { puerta: { per: [1, cC, 0.04] }, toldo: { L: [rgb(0xd9d2c0), Q.toldoV], rec: true }, plantas: [[-3.9, 0.9, 0.13, 0], [-3.55, 0.92, 0.11, 1]] }, 4: { puerta: { per: [0.3, cC], cort: [1, 0.9, V0] }, toldo: { L: [Q.naranja, null], baja: 1.62, sale: 0.45 }, brezo: rgb(0xb59a68) }, 5: { cierre: Q.bronce, cortC: [4, 0.5, V0], abC: 0.8 }, 6: { puerta: { per: [0.3, cC] } }, 7: { puerta: { per: [0.7, cC] } } },
  { 1: { puerta: { per: [0.25, cC], cort: [2, 0.6, V0] }, brezo: rgb(0x9c8552), plantas: [[10.25, 0.86, 0.14, 2], [12.2, 0.84, 0.13, 0]] }, 2: { puerta: { per: [0.0, cC], cort: [1, 0.9, V0] }, toldo: { L: [Q.toldoV, null], rec: true }, ropa: { l: [1, 0, 1, 2, 4, 4, 0] }, plato: [12.35, 0.36] }, 3: { puerta: { per: [0.5, cC] }, toldo: { L: [Q.naranja, rgb(0xe6dcc6)], baja: 1.3, sale: 0.6 } }, 4: { puerta: { per: [0.4, cM] } }, 5: { cierre: Q.blanco }, 6: { puerta: { per: [0.3, cC] } }, 7: { puerta: { per: [0.5, cC] } } },
];
function pisos(o) {
  const { fac } = o, re = 0.12, ZON = [[F.x0, BL.x0, ['a']], [BL.x1, BM.x0, ['b']], [BM.x1, BR.x0, ['c', 'd', 'e']], [BR.x1, F.x1, ['f']]];
  for (let n = 1; n < F.plantas; n++) {
    const y = yP(n), yt = yP(n + 1) - FORJ, lejos = n > 5, V = cortes(yt - y, lejos ? 1 : 0.34, !lejos);
    if (lejos) { fac.rej([F.x0, y, ZL], [1, 0, 0], [0, 1, 0], [0, F.x1 - F.x0], [0, F.alto], { c: [1, 1, 1], k: K.lad, s: 1 }); if (n === 6) for (const B of BALCONES) baranda(o, B.x0, B.x1, y, BALCON.zBar, 0, Q.reja, n); continue; }   // las de arriba no salen nunca en cuadro: solo dan sombra
    BALCONES.forEach((B, i) => terraza(o, B, n, TERR[i][n]));
    for (const [xa, xb, cs] of ZON) {
      let x = xa; const ma = (a, b) => { if (b - a > 0.01) { const t = 1 + (az(n, a) - 0.5) * 0.1; fac.rej([a, y, ZL], [1, 0, 0], [0, 1, 0], cortes(b - a, 0.34, !lejos), V, { c: [t, t * (1 + (az(n, a, 2) - 0.5) * 0.04), t], k: K.lad, s: 1, du: 0, dv: az(n, a, 5) < 0.5 ? 0 : 0.06 }); } };
      for (const c of cs) {
        const W = COL[c], w0 = W.x - W.w / 2, w1 = W.x + W.w / 2, y0 = y + (W.y0 || alf), y1 = y + din, v = VENT[c][n], arde = n === 2 && (c === 'c' || c === 'd'), D = { x0: w0, x1: w1, y0, y1, s: n * 7 + W.x, hojas: c === 'c' ? 3 : c === 'e' ? 1 : 2, ...v };
        if (c === 'e') {                                              // el ventanuco del baño: hueco en el ladrillo con su recercado
          ma(x, w0 - 0.07); ma(w1 + 0.07, xb); x = w1 + 0.07; const a = w0 - 0.07, b = w1 + 0.07, U = cortes(b - a, 0.5), qb = { c: [1, 1, 1], k: K.lad, s: 1 }; fac.rej([a, y, ZL], [1, 0, 0], [0, 1, 0], U, cortes(y0 - 0.07 - y, 0.34), qb); fac.rej([a, y1 + 0.07, ZL], [1, 0, 0], [0, 1, 0], U, cortes(yt - y1 - 0.07, 0.34), qb);
          const m = rv(Q.crema2, 0.7); for (const [p, q0, r, t] of [[a, y0 - 0.07, w0, y1 + 0.07], [w1, y0 - 0.07, b, y1 + 0.07], [w0, y1, w1, y1 + 0.07], [w0, y0 - 0.07, w1, y0]]) fac.caja(p, q0, ZL, r, t, 0, m, { f: 'xXyYZ' }); hueco(o, D, 0, Q.crema2); carpinteria(o, D); continue;
        }
        ma(x, w0 - re); x = w1 + re; const cj = tinta(Q.crema, n, W.x), ct = tinta(elige(ANTE, n, W.x, 4), n, W.x, 1), q = rv(cj, 1), ys = y0 - 0.035;
        for (const [a, b, f] of [[w0 - re, w0, 'x'], [w1, w1 + re, 'X']]) { fac.rej([a, y, 0], [1, 0, 0], [0, 1, 0], [0, re], V, q); fac.caja(a, y, ZL, b, yt, 0, q, { f, paso: 0.4 }); fac.caja(a, y, ZA, b, ys, 0, q, { f: f === 'x' ? 'X' : 'x', paso: 0.4 }); }
        fac.rej([w0, y1, 0], [1, 0, 0], [0, 1, 0], cortes(W.w, 0.4), [0, yt - y1], q); fac.rej([w0, y, ZA], [1, 0, 0], [0, 1, 0], cortes(W.w, 0.4), cortes(ys - y, 0.3), rv(ct, 1));
        if (arde) { fac.caja(w0, ys, ZA, w1, y0, 0, q, { f: 'YZ', paso: 0.4 }); continue; }
        hueco(o, D, 0, cj, (c === 'c' || c === 'd') && n > 2 ? 0.008 : 0.045); carpinteria(o, D);
        if (v.reja) { const m = o.fac, qr = li(v.reja, 0.3), z = 0.055; for (let i = 0; i <= Math.round(W.w / 0.125); i++) { const X = mx(w0 + 0.02, w1 - 0.02, i / Math.round(W.w / 0.125)); m.caja(X - 0.007, y0 + 0.02, z, X + 0.007, y1 - 0.04, z + 0.014, qr, { f: 'xXZ' }); } for (const Y of [y0 + 0.1, (y0 + y1) / 2, y1 - 0.12]) m.caja(w0 - 0.05, Y, z - 0.004, w1 + 0.05, Y + 0.025, z, qr, { f: 'yYZ' }); for (const X of [w0 - 0.05, w1 + 0.03]) for (const Y of [y0 + 0.1, y1 - 0.12]) m.caja(X, Y, 0, X + 0.02, Y + 0.025, z, qr, { f: 'xXyY' }); }
        if (v.macetas) for (let i = 0; i < v.macetas; i++) maceta(o, mx(w0 + 0.3, w1 - 0.3, i / (v.macetas - 1)) + ar(-0.08, 0.08, n, i), y0, 0.0 - 0.045, 0.085, i % 2 ? 1 : 0, n * 31 + i);
        if (v.toldo) toldo(o, w0 - 0.08, w1 + 0.08, { yA: y1 + 0.02, zA: 0.09, yB: y0 + 0.75, zB: 0.95, L: v.toldo, s: n + W.x });
        if (v.ropa) { for (const X of [w0 + 0.05, w1 - 0.05]) o.fac.tubo([[X, y0 - 0.2, 0.0], [X, y0 - 0.14, 0.5]], 0.008, li(Q.galva), 5); tendal(o, w0 + 0.05, w1 - 0.05, y0 - 0.15, 0.42, n * 3, [1, 0, 4, 4, 1, 2]); tendal(o, w0 + 0.05, w1 - 0.05, y0 - 0.17, 0.24, n * 5, [0, 2, 4, 1, 4]); }
        if (v.aire) aire(o, v.aire, y + 0.95, ZL, n * 5 + W.x);
      }
      ma(x, xb);
      // canto del forjado, corrido entre terrazas
      const cf = tinta(Q.crema, n, xa, 8), qf = rv(cf, 1), X = cortes(xb - xa, 0.34); fac.rej([xa, yt, 0], [1, 0, 0], [0, 1, 0], X, [0, 0.05, 0.17, FORJ - 0.02, FORJ], qf); fac.rej([xa, yt, ZA], [1, 0, 0], [0, 0, 1], X, [0, -ZA], qf); fac.rej([xa, yt + FORJ, ZA], [0, 0, 1], [1, 0, 0], [0, -ZA], X, qf);
      for (const [a, f] of [[xa, 'x'], [xb, 'X']]) fac.caja(a, yt, ZA, a, yt + FORJ, 0, qf, { f });
    }
  }
  for (let n = 1; n <= F.plantas; n++) BALCONES.forEach((B, i) => vuelo(o, B, n, (TERR[i][n] || {}).z1 || BALCON.z1));
  // el peto y la cornisa de arriba; aires, bajantes, tubos de gas y cables de antena
  { const y = yP(F.plantas), X = cortes(F.x1 - F.x0, 1.2, false); fac.rej([F.x0, y, ZL], [1, 0, 0], [0, 1, 0], X, [0, 1], { c: [1, 1, 1], k: K.lad, s: 1 }); fac.caja(F.x0, y + 1, -0.3, F.x1, y + 1.08, 0.06, rv(Q.crema, 1), { paso: 2 }); }
  for (const [x, n] of [[7.33, 1], [7.33, 4], [9.25, 2], [9.25, 5], [-4.74, 3], [-7.72, 4], [12.95 - 0.02, 2]]) if (x < 12) aire(o, x, yP(n) + 1.25, ZL, n * 13 + x);
  const pvc = (x, c, y0 = SUELO, y1 = yP(F.plantas) + 0.3) => { fac.tubo([[x, y0, 0.055], ...Array.from({ length: 9 }, (_, i) => [x, mx(y0, y1, (i + 1) / 9), 0.055])], 0.045, li(c, 0.5), 8); for (let y = y0 + 1; y < y1; y += 1.9) fac.torno(x, y, 0.055, [[0.045, 0], [0.056, 0.01], [0.056, 0.07], [0.045, 0.08]], li(c.map(v => v * 0.85), 0.5), 8); };
  pvc(-8.12, tinta(rgb(0x9a9a94), 1)); pvc(9.72, tinta(rgb(0xb9ad98), 2)); pvc(-12.3, rgb(0x8f8f8a)); pvc(12.78, rgb(0x9a9a94));
  { const x = -4.32, q = li(rgb(0xb7a06a), 0.6), r = 0.014; fac.tubo([[x, 0.5, 0.03], ...[1, 2, 3, 4, 5, 6].map(n => [x, yP(n) + 0.7, 0.03])], r, q, 6); for (let n = 1; n <= 5; n++) fac.tubo([[x, yP(n) + 0.45, 0.03], [x - 0.3, yP(n) + 0.45, 0.03], [x - 0.3, yP(n) + 0.2, 0.03]], r * 0.8, q, 5); }
  const cab = (P, r = 0.006) => fac.tubo(P, r, li(rgb(0x1f1f1f)), 5); for (const [x, a, b] of [[7.02, 24, 12.9], [-7.3, 24, 7.7], [9.0, 24, 6.4], [-5.12, 24, 4.4], [-0.32, 24, 15.8], [3.72, 24, 16.5]]) { const P = []; for (let y = a; y > b; y -= 0.7) P.push([x + 0.03 * Math.sin(y * 0.9 + x) + (y - b < 0.8 ? -0.1 : 0), y, 0.012]); cab(P); }
}

// ---------------------------------------------------------------- los bajos: locales de barrio, de izquierda a derecha (el portal, detrás de la manguera vertical)
const placa = (m, n, x0, z0, x1, z1, y, c = [1, 1, 1]) => { const [k, a, b, d, e] = DIB[n], w = x1 - x0, l = z1 - z0; return m.rej([x0, y, z1], [1, 0, 0], [0, 0, -1], cortes(w, 0.4, false), cortes(l, 0.4, false), { c, k, s: 0.4, uv: (u, v) => [mx(a, d, u / w), mx(b, e, v / l)] }); };      // un dibujo en el suelo
export const BAJOS = [
  { t: 'cierre', x0: -15.2, x1: -12.95, k: K.gr2 }, { t: 'bar', x0: -12.55, x1: -7.75 }, { t: 'cierre', x0: -7.02, x1: -4.72, k: K.cie, c: [0.60, 0.60, 0.55], rot: 'merceria', tag: 'tag1', papel: 'alquila' }, { t: 'portal', x0: -3.98, x1: -1.72 },
  { t: 'cierre', x0: -1.02, x1: 1.28, k: K.gr1, c: [0.8, 0.8, 0.82] }, { t: 'cierre', x0: 1.66, x1: 3.88, k: K.gr2, c: [0.78, 0.8, 0.78], du: 0.35 }, { t: 'farmacia', x0: 4.38, x1: 7.42 }, { t: 'puerta', x0: 7.96, x1: 8.84 },
  { t: 'fruteria', x0: 9.5, x1: 12.62 }, { t: 'cierre', x0: 13.1, x1: 15.25, k: K.cie, c: [0.52, 0.55, 0.57], rot: 'papeleria', tag: 'tag2' },
];
function bajos(o) {
  const { fac, vid } = o, h = yP(1) - FORJ, y0 = SUELO, D = 2.72;                                    // D: dintel de los locales
  const acab = x => (x < -12.75 ? rgb(0xa79c8a) : x < -7.4 ? rgb(0x5b3a2a) : x < -4.4 ? rgb(0xb4a790) : x < -1.38 ? rgb(0xc4b49a) : x < 4.12 ? rgb(0xa89d8c) : x < 7.7 ? rgb(0xe0ded6) : x < 9.15 ? rgb(0xa89d8c) : x < 12.86 ? rgb(0xc9bfa6) : rgb(0xa99f8f));
  const HU = BAJOS.map(b => ({ ...b, y1: b.t === 'portal' ? 2.78 : b.t === 'puerta' ? 2.42 : D }));
  // el paño, por tramos de acabado, con los huecos restados
  const lim = [F.x0, -12.75, -7.4, -4.4, -1.38, 4.12, 7.7, 9.15, 12.86, F.x1];
  for (let i = 0; i < lim.length - 1; i++) {
    const a = lim[i], b = lim[i + 1], q = rv(tinta(acab((a + b) / 2), i, 3), 0.9), U = new Set([...cortes(b - a, 0.4)]), V = new Set([...cortes(h - y0, 0.3)]), H = HU.filter(r => r.x1 > a && r.x0 < b);
    for (const r of H) { for (const x of [r.x0, r.x1]) for (const d of [0, -0.06, 0.06]) { const u = x - a + d; if (u > 0 && u < b - a) U.add(+u.toFixed(4)); } for (const d of [0, 0.06, 0.2]) V.add(+(r.y1 - y0 + d).toFixed(4)); }
    const or = S => [...S].sort((p, r) => p - r).filter((x, i, L) => !i || x - L[i - 1] > 0.004); fac.rej([a, y0, 0], [1, 0, 0], [0, 1, 0], or(U), or(V), q, (u, v) => H.some(r => a + u > r.x0 && a + u < r.x1 && y0 + v < r.y1));
  }
  for (let i = 0; i < HU.length - 1; i++) { const a = HU[i].x1, b = HU[i + 1].x0; fac.caja(a, y0, 0, b, y0 + 0.62, 0.022, { c: tinta(Q.zocalo, i, 1), k: K.gra, s: 0.8 }, { f: 'xXYZ', b: 0.004, paso: 0.35 }); }       // zócalo de piedra
  // canto del forjado de los bajos: una visera corrida
  { const X = cortes(F.x1 - F.x0, 0.35), q = rv(Q.crema2, 1); fac.rej([F.x0, h, 0.09], [1, 0, 0], [0, 1, 0], X, [0, 0.04, 0.26, FORJ], q); fac.rej([F.x0, h, 0], [1, 0, 0], [0, 0, 1], X, [0, 0.09], q); fac.rej([F.x0, h + FORJ, ZA], [0, 0, 1], [1, 0, 0], [0, 0.09 - ZA], X, q); }
  const jam = (r, z1, q) => { const V = cortes(r.y1 - y0, 0.4), d = -z1, P = [0, d * 0.4, d]; fac.rej([r.x0, y0, 0], [0, 0, -1], [0, 1, 0], P, V, q); fac.rej([r.x1, y0, z1], [0, 0, 1], [0, 1, 0], [0, d * 0.6, d], V, q); fac.rej([r.x0, r.y1, z1], [1, 0, 0], [0, 0, 1], cortes(r.x1 - r.x0, 0.4), [0, d * 0.6, d], q); fac.rej([r.x0, y0 + 0.012, z1], [0, 0, 1], [1, 0, 0], [0, d], cortes(r.x1 - r.x0, 0.4), { c: tinta(Q.zocalo, r.x0, 8), k: K.gra, s: 0 }); };
  const rotulo = (n, x0, x1, ya, yb, c) => { fac.caja(x0, ya, 0, x1, yb, 0.11, li(c, 0.3), { f: 'xXyY', b: 0, paso: 0.4 }); lamina(fac, n, x0, ya, x1, yb, 0.11, [1, 1, 1], 0.3); };
  const vidrio = (x0, x1, ya, yb, z, f, s, W) => { vid.w4 = W || [x0, ya, x1 - x0, yb - ya]; vid.w5 = [s, 0, f, az(s, 3) - 0.5]; const m = cortes(x1 - x0, 0.8, false); for (let i = 0; i < m.length - 1; i++) { const u0 = m[i] / (x1 - x0), u1 = m[i + 1] / (x1 - x0); vid.quad([x0 + m[i], ya, z], [x0 + m[i + 1], ya, z], [x0 + m[i + 1], yb, z], [x0 + m[i], yb, z], { c: [0.8, 0.8, 0.78], k: 0, s: 0 }, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]); } };
  const marco = (x0, x1, ya, yb, z, g, q, f = 'xXyYZ') => { fac.caja(x0, ya, z - 0.05, x0 + g, yb, z, q, { f: 'XZ' }); fac.caja(x1 - g, ya, z - 0.05, x1, yb, z, q, { f: 'xZ' }); fac.caja(x0 + g, yb - g, z - 0.05, x1 - g, yb, z, q, { f: 'yZ' }); fac.caja(x0 + g, ya, z - 0.05, x1 - g, ya + g, z, q, { f: 'YZ' }); void f; };
  for (const r of HU) {
    const { x0, x1, y1 } = r, w = x1 - x0, s = Math.round(x0 * 10);
    if (r.t === 'cierre') {
      jam(r, -0.16, rv(tinta(rgb(0x9c9284), s), 0.6)); const c = r.c || [0.85, 0.85, 0.85], z = -0.075, yb = y1 - 0.02;
      fac.rej([x0 + 0.03, y0 + 0.03, z], [1, 0, 0], [0, 1, 0], cortes(w - 0.06, 0.4), cortes(yb - y0 - 0.03, 0.35), { c, k: r.k, s: 0.5, uv: r.k === K.cie ? undefined : (u, v) => [(r.du || 0) + u / (w - 0.06) * (r.du ? 0.65 : 1), v / (yb - y0 - 0.03)] });
      fac.caja(x0 + 0.03, y0 + 0.012, z - 0.02, x1 - 0.03, y0 + 0.09, z + 0.018, li(c.map(v => v * 0.6), 0.5), { f: 'YZ', paso: 0.4 }); for (const x of [x0, x1 - 0.045]) fac.caja(x, y0, -0.14, x + 0.045, y1, z + 0.035, li(c.map(v => v * 0.72), 0.5), { f: x === x0 ? 'XZ' : 'xZ' }); fac.caja((x0 + x1) / 2 - 0.05, y0 + 0.03, z + 0.016, (x0 + x1) / 2 + 0.05, y0 + 0.1, z + 0.04, li(Q.galva, 0.4), { b: 0.006 });
      if (r.rot) rotulo(r.rot, x0 + 0.05, x1 - 0.05, 2.76, 3.2, rgb(0x6b6256)); if (r.tag) lamina(o.man, r.tag, x0 + 0.3, 0.72, x0 + 1.35, 1.245, z + 0.012); if (r.papel) lamina(fac, r.papel, x1 - 0.95, 1.55, x1 - 0.35, 1.96, z + 0.006);
    } else if (r.t === 'puerta') { jam(r, -0.12, rv(rgb(0x9c9284), 0.6)); lamina(fac, 'puerta', x0, y0, x1, y1, -0.06, [1, 1, 1], 0.4); lamina(fac, 'rejilla', x0 + 0.25, 2.6, x1 - 0.25, 2.98, 0.006, [0.8, 0.8, 0.8], 0.6); }
    else if (r.t === 'portal') {                                    // portal de los 70: aluminio bronce, dos fijos y una hoja, con el vestíbulo detrás; número, portero y buzón de publicidad
      const q = li(Q.bronce, 0.2), z = -0.24, xp = x0 + 0.78, xq = xp + 0.98, F0 = [x0, y0, w, y1 - y0]; jam(r, z - 0.06, { c: tinta(rgb(0xb3a083), 5), k: K.gra, s: 0.4 }); marco(x0, x1, y0 + 0.012, y1, z, 0.05, q); fac.caja(x0 + 0.05, 2.28, z - 0.05, x1 - 0.05, 2.34, z, q, { f: 'yYZ' });
      for (const x of [xp, xq]) fac.caja(x - 0.03, y0 + 0.012, z - 0.05, x + 0.03, y1 - 0.05, z, q, { f: 'xXZ' });
      for (const [a, b, ya, yb, i] of [[x0 + 0.05, xp - 0.03, 0.2, 2.28, 0], [xq + 0.03, x1 - 0.05, 0.2, 2.28, 1], [x0 + 0.05, xp - 0.03, 2.34, y1 - 0.05, 2], [xp + 0.03, xq - 0.03, 2.34, y1 - 0.05, 3], [xq + 0.03, x1 - 0.05, 2.34, y1 - 0.05, 4]]) vidrio(a, b, ya, yb, z - 0.025, 12, 40 + i, F0);
      const a = xp + 0.035, b = xq - 0.035; fac.caja(a, y0 + 0.03, z - 0.045, a + 0.07, 2.27, z + 0.012, q, { f: 'xXZ' }); fac.caja(b - 0.07, y0 + 0.03, z - 0.045, b, 2.27, z + 0.012, q, { f: 'xXZ' }); fac.caja(a, 2.18, z - 0.045, b, 2.27, z + 0.012, q, { f: 'yZ' }); fac.caja(a, y0 + 0.03, z - 0.045, b, 0.42, z + 0.012, q, { f: 'YZ' }); vidrio(a + 0.07, b - 0.07, 0.42, 2.18, z - 0.02, 12, 47, F0);
      for (let i = 1; i < 6; i++) { const x = mx(a + 0.07, b - 0.07, i / 6); fac.caja(x - 0.008, 0.42, z - 0.005, x + 0.008, 2.18, z + 0.011, q, { f: 'xXZ' }); } fac.tubo([[b - 0.035, 0.85, z + 0.02], [b - 0.035, 0.87, z + 0.06], [b - 0.035, 1.5, z + 0.06], [b - 0.035, 1.52, z + 0.02]], 0.013, li(rgb(0xb9a06a)), 7);
      lamina(fac, 'num', -1.62, 2.1, -1.42, 2.3, 0.004); lamina(fac, 'portero', -1.66, 1.25, -1.42, 1.6, 0.012); fac.caja(x0 + 0.2, y0, -0.02, x1 - 0.2, y0 + 0.012, 0.0, li(Q.galva), { f: 'YZ' }); lamina(fac, 'avisos', x0 + 0.12, 1.42, x0 + 0.62, 1.62, z + 0.002);
      placa(o.cal, 'rejilla', xp - 0.05, 0.12, xq + 0.05, 0.72, SUELO + 0.008, [0.2, 0.17, 0.14]);
    } else {                                                        // bar, farmacia, frutería: puerta y escaparate con el local detrás
      const T = { bar: { c: Q.madera, f: 10, z: -0.2, g: 0.075, base: 0.78, pu: [0.12, 1.05] }, farmacia: { c: Q.blanco, f: 11, z: -0.16, g: 0.055, base: 0.42, pu: [2.0, 2.92] }, fruteria: { c: rgb(0x2f5a40), f: 13, z: -0.5, g: 0.06, base: 0.0, pu: [0.1, 1.1] } }[r.t], q = li(T.c, 0.2), z = T.z, F0 = [x0, y0, w, y1 - y0], [pa, pb] = T.pu.map(v => x0 + v); jam(r, z - 0.05, rv(T.c, 0.3));
      marco(x0, x1, y0 + 0.012, y1, z, T.g, q); for (const x of [pa, pb]) fac.caja(x - 0.035, y0 + 0.012, z - 0.05, x + 0.035, y1 - T.g, z, q, { f: 'xXZ' }); fac.caja(pa + 0.035, 2.2, z - 0.05, pb - 0.035, 2.26, z, q, { f: 'yYZ' }); vidrio(pa + 0.035, pb - 0.035, y0 + 0.2, 2.2, z - 0.03, T.f, s + 1, F0); vidrio(pa + 0.035, pb - 0.035, 2.26, y1 - T.g, z - 0.03, T.f, s + 2, F0); fac.caja(pa + 0.035, y0 + 0.012, z - 0.045, pb - 0.035, y0 + 0.2, z - 0.005, q, { f: 'YZ' });
      for (const [a, b] of [[x0 + T.g, pa - 0.035], [pb + 0.035, x1 - T.g]]) { if (b - a < 0.25) { if (b > a) fac.caja(a, y0, z - 0.04, b, y1 - T.g, z - 0.01, q, { f: 'Z' }); continue; } const n = Math.max(1, Math.round((b - a) / 1.5)); if (T.base) { fac.caja(a, y0 + 0.012, z - 0.05, b, y0 + T.base, z + 0.04, q, { f: 'YZ', paso: 0.35 }); } for (let i = 0; i < n; i++) { const p = mx(a, b, i / n) + (i ? 0.025 : 0), t = mx(a, b, (i + 1) / n) - (i < n - 1 ? 0.025 : 0); if (i) fac.caja(p - 0.05, y0 + T.base, z - 0.05, p, y1 - T.g, z, q, { f: 'xXZ' }); vidrio(p, t, y0 + T.base + 0.02, y1 - T.g, z - 0.03, T.f, s + 5 + i, F0); } }
      if (r.t === 'bar') { rotulo('bar', x0 + 0.05, x1 - 0.05, 2.76, 3.24, rgb(0x3a2418)); toldo(o, x0 + 0.05, x1 - 0.05, { yA: 2.7, zA: 0.09, yB: 2.28, zB: 1.75, L: [Q.toldoV, rgb(0xe8e3d4)], s: 71, fal: 0.24 }); lamina(fac, 'menu', x0 + 1.25, 1.15, x0 + 1.6, 1.75, z + 0.003); }
      if (r.t === 'farmacia') {                                    // la cruz de leds, en bandera, y su rótulo
        rotulo('farmacia', x0 + 0.02, x1 - 0.02, 2.76, 3.24, rgb(0xd8d8d2)); for (const [n, a, y] of [['pos1', 0.2, 1.12], ['pos2', 1.12, 0.98]]) lamina(fac, n, x0 + a, y, x0 + a + 0.68, y + 1.02, z - 0.024); lamina(fac, 'pos3', pa + 0.2, 1.25, pa + 0.62, 1.88, z - 0.024); lamina(fac, 'avisos', pa + 0.24, 1.02, pa + 0.56, 1.14, z - 0.024); const X = 7.62, zc = 0.55, yc = 3.02, a = 0.125, b = 0.37, t = 0.055, qc = li(rgb(0xc9ccca)); fac.caja(X - 0.02, yc - 0.02, 0, X + 0.02, yc + 0.02, zc - b, li(Q.galva));
        for (const [ya, yb, za, zb] of [[yc - b, yc + b, zc - a, zc + a], [yc - a, yc + a, zc - b, zc - a], [yc - a, yc + a, zc + a, zc + b]]) { fac.caja(X - t, ya, za, X + t, yb, zb, qc, { f: 'yYzZ' }); for (const sx of [-1, 1]) { const [k, u0, v0, u1, v1] = DIB.cruz, uv = (zz, yy) => [mx(u0, u1, (zz - zc + b) / (2 * b)), mx(v0, v1, (yy - yc + b) / (2 * b))], P = sx > 0 ? [[X + t, ya, zb], [X + t, ya, za], [X + t, yb, za], [X + t, yb, zb]] : [[X - t, ya, za], [X - t, ya, zb], [X - t, yb, zb], [X - t, yb, za]]; fac.quad(...P, { c: [1, 1, 1], k, s: 0 }, P.map(p => uv(p[2], p[1]))); } } }
      if (r.t === 'fruteria') { rotulo('fruteria', x0 + 0.02, x1 - 0.02, 2.76, 3.24, rgb(0x2f5a40)); toldo(o, x0 + 0.05, x1 - 0.05, { yA: 2.7, zA: 0.09, yB: 2.32, zB: 1.35, L: [rgb(0xe6e0cf), Q.toldoV], s: 73, fal: 0.22 }); lamina(fac, 'ofertas', x0 + 1.35, 1.75, x0 + 2.05, 2.2, z + 0.004); puesto(o, x0 + 1.25, x1 - 0.08, 0.05, 0.95); }
    }
  }
  for (const [n, x, y, w, z] of [['tag3', 1.29, 0.98, 0.36, 0.006], ['tag2', 8.02, 0.5, 0.7, -0.055], ['tag3', -12.92, 1.25, 0.34, 0.006], ['tag1', 9.0, 0.95, 0.42, 0.006], ['tag3', -7.36, 1.4, 0.3, 0.006]]) lamina(o.man, n, x, y, x + w, y + w * 0.5, z);
  lamina(fac, 'fiestas', -4.36, 1.1, -4.03, 1.57, 0.006); lamina(fac, 'fiestas', 4.02, 0.95, 4.3, 1.35, 0.006, [0.86, 0.84, 0.8]); lamina(fac, 'avisos', 7.52, 1.35, 7.9, 1.5, 0.006); lamina(fac, 'alquila', 13.02 - 0.75, 0.9, 13.02 - 0.28, 1.22, 0.006, [0.9, 0.88, 0.8]); lamina(fac, 'vado', 1.35, 1.7, 1.59, 2.1, 0.006);
  // cables de teléfono grapados bajo la visera y sus cajas
  for (let c = 0; c < 4; c++) { const P = []; for (let x = -15.3; x <= 15.4; x += 0.26) { const g = Math.abs(((x + 40) % 0.78) - 0.39); P.push([x, h - 0.045 - c * 0.02 - 0.018 * Math.cos(g / 0.39 * 1.57) * (0.4 + az(Math.floor((x + 40) / 0.78), c)), 0.014 + c * 0.004]); } fac.tubo(P, 0.0065 + 0.002 * (c % 2), li(rgb(c === 2 ? 0x8a867c : 0x1c1c1c)), 4); }
  for (const [x, a, b, y] of [[-4.25, 0.2, 0.26, 2.86], [4.0, 0.16, 0.2, 2.9], [9.3, 0.24, 0.3, 2.75]]) { fac.caja(x - a / 2, y - b, 0, x + a / 2, y, 0.08, li(rgb(0xc9c4b6), 0.6), { f: 'xXyYZ', b: 0.008 }); fac.tubo([[x, y, 0.02], [x, h - 0.05, 0.02]], 0.008, li(rgb(0x1c1c1c)), 5); }
}
// cajas de fruta en un banco inclinado
function puesto(o, x0, x1, z0, z1) {
  const m = o.fac, n = 5, w = (x1 - x0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = x0 + w * i + 0.02, b = a + w - 0.04, za = mx(z0, z1, j / 2) + 0.03, zb = za + (z1 - z0) / 2 - 0.05, y = 0.62 - j * 0.24, q = { c: tinta(rgb(0xb08a58), i, j), k: K.mad, s: 0 }; m.caja(a, y - 0.16, za, b, y, zb, q, { f: 'xXYZ' }); const [k, u0, v0, u1, v1] = DIB.cajas, t = (i + j * 3) % 8; m.rej([a + 0.015, y + 0.004, zb - 0.015], [1, 0, 0], [0, 0, -1], [0, b - a - 0.03], [0, zb - za - 0.03], { c: [1, 1, 1], k, s: 0, uv: (u, v) => [mx(u0, u1, (t + u / (b - a - 0.03)) / 8), mx(v0, v1, v / (zb - za - 0.03))] }); }
  for (const x of [x0 + 0.04, x1 - 0.06]) m.caja(x, SUELO, z0 + 0.1, x + 0.04, 0.5, z0 + 0.14, { c: Q.madera, k: K.mad, s: 0 }, { f: 'xXZ' }); m.caja(x0, SUELO, z1 - 0.1, x1, 0.22, z1 - 0.06, { c: Q.madera, k: K.mad, s: 0 }, { f: 'xXYZ' });
}

// ---------------------------------------------------------------- la calle: acera, bordillo, rigola, isleta del mupi y mobiliario
export const ARBOLES = [[-12.0, 3.55, 5.6, 11], [11.0, 3.5, 5.9, 23], [-15.4, 3.5, 6.2, 5], [18.2, 3.5, 6, 31]];                // [x, z, alto, semilla]
export const FAROLAS = [[-6.95, 4.22], [9.0, 4.22]];
export const BATERIA = { z0: 4.95, paso: 2.5, n: 6, izq: [-14.6, -9.5], der: [9.75, 14.6] };   // las rayas de las plazas: a los lados, cada 2,5 m
export const COCHES = [                                             // [x, z, giro (morro hacia +x), color de la chapa, suciedad]
  { x: -12.0, z: 6.25, giro: 0.012, c: rgb(0xb9bdbf) }, { x: -12.15, z: 8.62, giro: -0.018, c: rgb(0x7e1f22) }, { x: 12.12, z: 6.22, giro: Math.PI + 0.01, c: rgb(0xc3c5c1) }, { x: 12.38, z: 8.78, giro: Math.PI - 0.022, c: rgb(0x24405f) },
];
const anillo = (x0, x1, z0, z1, r, n = 5) => { const P = []; for (const [cx, cz, a] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]]) for (let i = 0; i <= n; i++) { const w = (a + i / n) * Math.PI / 2; P.push([cx + r * Math.cos(w), cz + r * Math.sin(w)]); } return P; };
function calle(o) {
  const { cal, asf } = o, y = SUELO, z1 = ACERA.z1, x0 = -26, x1 = 26, bo = 0.15, piedra = rgb(0xaaa69e);
  // la acera: finos junto a la fachada; los alcorques, restados
  { const U = new Set(), V = new Set(cortes(z1 - bo, 0.3)); for (let x = x0; x <= x1 + 1e-6; x += Math.abs(x) < 14 ? 0.32 : 1) U.add(+(x - x0).toFixed(3)); U.add(x1 - x0); const al = 0.52; for (const [x, z] of ARBOLES) for (const s of [-al, al]) { U.add(+(x + s - x0).toFixed(3)); V.add(+(z + s).toFixed(3)); } const or = S => [...S].sort((a, b) => a - b).filter((x, i, L) => !i || x - L[i - 1] > 0.004), Us = or(U), Vs = or(V), zt = z1 - bo;
    cal.rej([x0, y, zt], [1, 0, 0], [0, 0, -1], Us, or(new Set(Vs.map(v => +(zt - v).toFixed(4)))), { c: [1, 1, 1], k: K.pan, s: 1 }, (u, v) => ARBOLES.some(([x, z]) => Math.abs(x0 + u - x) < al - 0.002 && Math.abs(zt - v - z) < al - 0.002));
    for (const [x, z, , s] of ARBOLES) { const q = { c: tinta(rgb(0xa39c90), s), k: K.gra, s: 0.6 }, e = 0.09; for (const [a, b, c, d] of [[x - al, z - al, x + al, z - al + e], [x - al, z + al - e, x + al, z + al], [x - al, z - al + e, x - al + e, z + al - e], [x + al - e, z - al + e, x + al, z + al - e]]) cal.caja(a, y - 0.1, b, c, y + 0.012, d, q, { f: 'xXYzZ', b: 0.006 }); cal.rej([x - al, y - 0.05, z + al], [1, 0, 0], [0, 0, -1], cortes(2 * al, 0.3), cortes(2 * al, 0.3), { c: rgb(0x5a4632), k: K.rev, s: 0.5 }); } }
  // bordillo de granito: piezas de ≈ 1 m, cada una con su tono y su pelo de desnivel; la rigola, de losas claras
  for (let x = x0, i = 0; x < x1; i++) { const l = ar(0.86, 1.02, i, 3), d = (az(i, 5) - 0.5) * 0.007, c = tinta(piedra, i, 6).map(v => v * ar(0.9, 1.08, i, 7)); cal.con(giro(x + l / 2, 0, z1 - bo / 2, 0, (az(i, 8) - 0.5) * 0.008, 0), m => m.caja(-l / 2 + 0.004, -0.05, -bo / 2, l / 2 - 0.004, y + d, bo / 2, { c, k: K.gra, s: 0.9, du: i * 0.7, dv: i * 0.37 }, { f: 'xXYzZ', b: 0.018, paso: 0.5 })); x += l; }
  for (let x = x0, i = 0; x < x1; i++) { const l = 0.5, c = rgb(0xa39f96).map(v => v * ar(0.82, 1.08, i, 9)); cal.rej([x + 0.004, 0.003, z1 + 0.3], [1, 0, 0], [0, 0, -1], [0, l - 0.008], [0, 0.08, 0.2, 0.3], { c, k: K.hor, s: 0.9, du: i * 0.9 }); x += l; }
  // la isleta del mupi
  { const [a, b, c, d, h] = MUPI.isleta, q = { c: tinta(piedra, 77), k: K.gra, s: 0.8 }; cal.losa(anillo(a, b, c, d, 0.4), -0.05, h, q, q, 0.02); cal.losa(anillo(a + 0.15, b - 0.15, c + 0.15, d - 0.15, 0.27), h, h + 0.004, { c: [1, 1, 1], k: K.cer, s: 1 }, q); }
  // tapas y arquetas (fuera del centro)
  for (const [n, x, z, w, yy] of [['arqueta', -5.6, 2.4, 0.42, y], ['arqueta', 3.4, 1.2, 0.36, y], ['arqueta', 7.9, 3.1, 0.6, y], ['arqueta', -9.6, 0.9, 0.42, y], ['arqueta', 12.9, 1.9, 0.5, y], ['tapa', -7.35, 13.9, 0.66, 0.002], ['tapa', 7.35, 12.3, 0.66, 0.002], ['tapa', -3.2, 6.45, 0.62, 0.002]]) placa(cal, n, x - w / 2, z - w / 2, x + w / 2, z + w / 2, yy + 0.003);
  for (const x of [-5.3, 6.9]) placa(cal, 'sumidero', x - 0.3, z1 + 0.01, x + 0.3, z1 + 0.29, 0.006);
  for (const [x, z] of FAROLAS) farola(o, x, z); for (const [x, z, s] of [[-5.2, 4.05, 1], [8.25, 4.05, 2]]) papelera(o, x, z, s); buzon(o, -4.72, 0.42);
  for (const x of [-9.9, -8.4, 6.1, 7.4]) { const q = li(rgb(0x3b3f42), 0); cal.torno(x, y, 4.2, [[0.055, 0], [0.055, 0.03], [0.045, 0.05], [0.045, 0.78], [0.052, 0.8], [0.052, 0.86], [0.035, 0.9], [0.001, 0.91]], q, 12); cal.torno(x, y, 4.2, [[0.0465, 0.62], [0.0465, 0.7]], li(rgb(0xd8d6cc)), 12); }
  mesa(o, -10.92, 2.6, 1); silla(o, -11.55, 2.52, 1.45, 1); silla(o, -10.3, 2.72, -1.7, 2); silla(o, -10.86, 1.95, 0.12, 3); mesa(o, -8.95, 2.72, 2); silla(o, -9.55, 2.6, 1.35, 4); silla(o, -8.3, 2.95, -2.2, 5); silla(o, -9.35, 3.62, 2.3, 6, true); anicos(o); coche(o);
  // el asfalto: rejilla de luz fina en lo que se ve y alrededor de lo que hace sombra
  { const U = new Set(), V = new Set(), Xa = -34, Xb = 34, za = z1 + 0.3, zb = 48; for (let x = Xa; x <= Xb; x += x >= -14 && x < 15 ? 0.25 : 1) U.add(+(x - Xa).toFixed(3)); for (let z = za; z <= zb; z += z < 27 ? 0.25 : 1) V.add(+(zb - z).toFixed(3)); U.add(Xb - Xa); V.add(0); V.add(zb - za);
    for (const x of [CAMION.caja[0], CAMION.caja[1], MUPI.isleta[0], MUPI.isleta[1], CONTENEDOR.x - 0.7, CONTENEDOR.x + 0.7]) for (const d of [-0.06, 0, 0.06]) U.add(+(x + d - Xa).toFixed(3)); for (const z of [CAMION.caja[4], CAMION.caja[5], MUPI.isleta[2], MUPI.isleta[3], CONTENEDOR.z - 0.55, CONTENEDOR.z + 0.55]) for (const d of [-0.06, 0, 0.06]) V.add(+(zb - z + d).toFixed(3));
    const or = S => [...S].sort((a, b) => a - b).filter((x, i, L) => !i || x - L[i - 1] > 0.01); asf.rej([Xa, 0, zb], [1, 0, 0], [0, 0, -1], or(U), or(V), { c: [1, 1, 1], k: 0, s: 1, uv: (u, v) => [Xa + u, zb - v] }); }
}
function farola(o, x, z) {                                         // columna de chapa galvanizada, brazo y luminaria plana
  const m = o.cal, y = SUELO, q = li(rgb(0x8f9698), 0), H = 7.6; m.caja(x - 0.17, y, z - 0.17, x + 0.17, y + 0.02, z + 0.17, q, { f: 'xXYzZ', b: 0.004 }); m.torno(x, y, z, [[0.085, 0.02], [0.085, 0.95], [0.075, 1.0], [0.07, 1.02], [0.045, H - 0.2], [0.045, H]], q, 12); m.quad([x - 0.045, y + 0.42, z + 0.086], [x + 0.045, y + 0.42, z + 0.086], [x + 0.045, y + 0.78, z + 0.086], [x - 0.045, y + 0.78, z + 0.086], li(rgb(0x767c7e)));
  m.tubo([[x, y + H - 0.05, z], [x, y + H + 0.12, z + 0.1], [x, y + H + 0.2, z + 0.4], [x, y + H + 0.24, z + 0.95]], 0.03, q, 8, 1); m.con(giro(x, y + H + 0.22, z + 1.2, -0.08), k => { k.caja(-0.13, -0.03, -0.32, 0.13, 0.04, 0.34, li(rgb(0x6d7375)), { b: 0.02 }); k.caja(-0.1, -0.036, -0.26, 0.1, -0.03, 0.28, li(rgb(0xd5d3c4)), { f: 'y' }); });
  for (let i = 0; i < 3; i++) m.quad([x - 0.075, y + 1.25 + i * 0.32, z + 0.079], [x + 0.06, y + 1.25 + i * 0.32, z + 0.079], [x + 0.06, y + 1.5 + i * 0.32, z + 0.079], [x - 0.075, y + 1.5 + i * 0.32, z + 0.079], { c: [0.9, 0.88, 0.8], k: DIB[['alquila', 'fiestas', 'avisos'][i]][0], s: 0 }, (([, a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]])(DIB[['alquila', 'fiestas', 'avisos'][i]]));
}
function papelera(o, x, z, s) { const m = o.cal, y = SUELO, q = li(rgb(0x3f6b4a)); m.torno(x, y, z, [[0.035, 0], [0.035, 1.05], [0.001, 1.06]], li(rgb(0x55595b)), 8); m.con(giro(x, y, z + 0.2, 0, (az(s) - 0.5) * 0.2), k => { k.torno(0, 0.45, 0, [[0.001, 0], [0.13, 0.0], [0.16, 0.48], [0.17, 0.5]], q, 14); k.torno(0, 0.45, 0, [[0.155, 0.5], [0.12, 0.05]], li(rgb(0x1c2a20)), 14); k.torno(0, 0.95, 0, [[0.175, -0.02], [0.178, 0.02], [0.155, 0.025]], li(rgb(0x2d4f37)), 14); }); }
// la terraza del bar: mesas de chapa y sillas de plástico; una, tirada (se han levantado corriendo)
let SI = null; function silla(o, x, z, ry, s, tirada = false) { SI ||= abre(SILLA); const m = o.cal, c = tinta(rgb(0xd9d6cc), s, 3), q = { c, k: K.lis, s: 0 }, M = tirada ? giro(x, SUELO + 0.02, z, 0, ry, 0) : giro(x, SUELO, z, 0, ry, 0); m.con(M, () => m.con(tirada ? giro(0, 0.325, 0, 0.0, 0, 1.571) : giro(0, 0, 0), () => { const b = m.nv, { p, n, i } = SI; for (let k = 0; k < p.length; k += 3) m.v(p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2], (p[k] + p[k + 1]) * 0.6, (p[k + 2] - p[k + 1]) * 0.6, q); for (const k of i) m.i.push(b + k); })); }
function mesa(o, x, z, s) { const m = o.cal, y = SUELO, q = li(tinta(rgb(0xa9adaf), s)), H = 0.72; m.torno(x, y, z, [[0.001, H - 0.012], [0.34, H - 0.012], [0.352, H - 0.004], [0.352, H + 0.012], [0.34, H + 0.018], [0.001, H + 0.018]], q, 22); m.torno(x, y, z, [[0.026, 0.05], [0.026, H - 0.01]], q, 8); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.5 + s, c = Math.cos(a), e = Math.sin(a); m.tubo([[x + c * 0.02, y + 0.1, z + e * 0.02], [x + c * 0.18, y + 0.055, z + e * 0.18], [x + c * 0.27, y + 0.016, z + e * 0.27]], 0.014, q, 6, 1); } }
// los cristales que han caído de las ventanas que arden: trocitos por la acera, algunos dando el destello del sol, y algo de carbonilla
function anicos(o) { const m = o.cal; for (let i = 0; i < 300; i++) { const W = az(i, 1) < 0.68 ? VENTANA : VENTANA2, x = W.x + (az(i, 2) + az(i, 3) - 1) * (W.w * 0.62 + 0.35), z = 0.32 + 2.9 * Math.pow(az(i, 4), 1.7), r = 0.012 + 0.05 * Math.pow(az(i, 5), 2.2), neg = i % 6 === 5, c = neg ? [0.02, 0.018, 0.016] : az(i, 6) < 0.16 ? [2.6, 2.7, 2.6] : [0.24, 0.31, 0.30].map(v => v * ar(0.7, 1.5, i, 7)), n = 3 + Math.floor(az(i, 8) * 2), g = az(i, 9) * 6.28, b = m.nv; for (let k = 0; k < n; k++) { const a = g + k / n * 6.283, l = r * ar(0.55, 1.25, i, k, 10); m.v(x + Math.cos(a) * l, SUELO + 0.005 + (neg ? 0.004 : 0.012 * az(i, k, 11) * (k % 2)), z + Math.sin(a) * l, 0, 1, 0, x + Math.cos(a) * l, z + Math.sin(a) * l, { c, k: K.lis, s: 0 }); } for (let k = 1; k < n - 1; k++) m.i.push(b, b + k + 1, b + k); } }
// el coche en su sitio (morro +x, suelo en 0): k = [acabado, 0]; la chapa va en blanco y la tiñe cada coche
const ACAB = [[1, 1, 1], [0.028, 0.029, 0.031], [0.010, 0.012, 0.014], [0.012, 0.012, 0.013], [0.42, 0.44, 0.45], [0.42, 0.13, 0.02], [0.004, 0.004, 0.004], [0.5, 0.52, 0.54], [0.021, 0.021, 0.022], [0.42, 0.43, 0.45], [0.07, 0.07, 0.072], [0.30, 0.015, 0.012], [1, 1, 1]];
function coche(o) { const { p, n, f, i } = abre(COCHE), m = o.coc, [, u0, v0, u1, v1] = DIB.matricula; for (let k = 0; k < f.length; k++) { const a = f[k], z = p[k * 3 + 2], y = p[k * 3 + 1], del = p[k * 3] > 0; m.v(p[k * 3], y, z, n[k * 3], n[k * 3 + 1], n[k * 3 + 2], a === 12 ? mx(u0, u1, cl((del ? -z : z) / 0.52 + 0.5)) : 0, a === 12 ? mx(v0, v1, cl(del ? (y - 0.37) / 0.11 : (y - 0.52) / 0.11)) : 0, { c: ACAB[a], k: a, s: 0 }); } for (const k of i) m.i.push(k); }
function buzon(o, x, z) { const m = o.cal, y = SUELO, q = li(rgb(0xd9a51f)); m.torno(x, y, z, [[0.2, 0], [0.2, 0.08], [0.21, 0.1], [0.21, 1.12], [0.225, 1.14], [0.225, 1.2], [0.17, 1.3], [0.08, 1.35], [0.001, 1.36]], q, 18); m.quad([x - 0.11, y + 0.92, z + 0.212], [x + 0.11, y + 0.92, z + 0.212], [x + 0.11, y + 1.0, z + 0.212], [x - 0.11, y + 1.0, z + 0.212], li(rgb(0x1c1a16))); m.quad([x - 0.1, y + 0.5, z + 0.212], [x + 0.1, y + 0.5, z + 0.212], [x + 0.1, y + 0.78, z + 0.212], [x - 0.1, y + 0.78, z + 0.212], { c: [1, 1, 1], k: DIB.buzon[0], s: 0 }, (([, a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]])(DIB.buzon)); }

// ---------------------------------------------------------------- falsa acacia: tronco, ramas que se bifurcan y hojas compuestas en las puntas
function arbol(o, [x, z, H, s]) {
  const m = o.cal, y = SUELO - 0.05, cor = rgb(0x6d5f50), q = i => ({ c: tinta(cor, s, i), k: K.mad, s: 0 }), C = [x, y + H * 0.72, z], un = v => { const l = Math.hypot(...v) || 1; return v.map(t => t / l); }; let k = 0;
  const rama = (p, d, l, r, niv) => { const P = [p]; let a = p, e = d; const n = niv ? 3 : 5; for (let i = 1; i <= n; i++) { e = un([e[0] + ar(-0.16, 0.16, s, k, i, 1), e[1] + ar(-0.05, 0.12, s, k, i, 2) - niv * 0.03, e[2] + ar(-0.16, 0.16, s, k, i, 3)]); a = [0, 1, 2].map(j => a[j] + e[j] * l / n); P.push(a); } const id = k++; m.tubo(P, P.map((_, i) => r * mx(1, niv ? 0.5 : 0.66, i / n)), q(id), niv ? 5 : 9);
    if (niv < 3) { const N = niv === 0 ? 5 : 4; for (let i = 0; i < N; i++) { const w = (i + ar(0, 0.6, s, id, i)) / N * 6.283, inc = ar(0.45, 0.85, s, id, i, 2) * (niv ? 1 : 0.85), b = un([e[0] * 0.8 + Math.cos(w) * inc, e[1] * 0.8 + 0.18, e[2] * 0.8 + Math.sin(w) * inc]), t = niv && i < 2 ? P[n - 1] : a; rama(t, b, l * ar(0.5, 0.72, s, id, i, 3) * (niv ? 1 : 0.62), r * (niv ? 0.52 : 0.55), niv + 1); } }
    if (niv > 1) for (let i = 0; i < (niv === 3 ? 7 : 4); i++) { const t = P[1 + Math.floor(az(s, id, i, 5) * n)], w = az(s, id, i, 6) * 6.283; hoja(o, t[0] + ar(-0.16, 0.16, s, id, i, 7), t[1] + ar(-0.14, 0.14, s, id, i, 8), t[2] + ar(-0.16, 0.16, s, id, i, 9), ar(0.34, 0.52, s, id, i, 10), w, ar(-1.2, 0.5, s, id, i, 11), Math.floor(az(s, id, i, 12) * 3), C, id * 9 + i); } };
  rama([x, y, z], un([ar(-0.05, 0.05, s, 1), 1, ar(-0.05, 0.05, s, 2)]), H * 0.42, 0.1, 0);
}
// los bloques de al lado: medianeras lisas, un poco más atrás
function vecindad(o) { const { fac } = o; for (const [a, b, z, c, h] of [[F.x1, 27, -0.35, rgb(0xcdb7a2), 21], [-27, F.x0, -0.5, rgb(0xbfb6a4), 23]]) { fac.rej([a, 0, z], [1, 0, 0], [0, 1, 0], cortes(b - a, 0.6), cortes(h, 0.6), rv(c, 0.4)); if (a > 0) for (let n = 0; n < 6; n++) fac.caja(a, 3.4 + n * 3.1, z, b, 3.62 + n * 3.1, z + 0.05, rv(c.map(v => v * 1.1), 0.5), { f: 'yYZ' }); } }

export function obra() {
  const o = { fac: new Malla('fac'), vid: new Malla('vid', 2), tel: new Malla('tel', 1), cal: new Malla('cal'), asf: new Malla('asf'), hoj: new Malla('hoj', 1), coc: new Malla('coc'), man: new Malla('man') };
  bajos(o); pisos(o); vecindad(o); calle(o); for (const a of ARBOLES) arbol(o, a);
  return o;
}
