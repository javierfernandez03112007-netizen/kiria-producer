// Guante aislante de goma, clase 0 (UNE-EN 60903, 1000 V), hecho para primeros planos. three.js r170; solo depende de 'three'.
// Unidades: METROS. Marco local: borde del puño en y = 0, dedos hacia +Y, palma hacia +Z (dorso hacia −Z), pulgar en +X.
//   const g = makeGlove();  scene.add(g.G);  g.set(inflado, enrollado[, poro = 1]);   // cada fotograma, ≈ 5 ms
//   inflado 0 = vacío (dedos algo aplastados y vencidos), 1 = hinchado como un globo.
//   enrollado 0 = puño abierto; 0–0,1 = se aplasta la boca; 0,1–1 = se enrolla (plano, como un tubo de pasta) hasta 9 cm.
//   g.holeLocal / g.holeNormal (poro en la yema del índice), g.labelLocal / g.labelNormal (marca de clase en el puño, +Z),
//   g.gripL / g.gripR (dónde agarran las manos: los extremos del rollo o los lados de la boca del puño; gripL en +X, gripR en −X,
//   es decir, izquierda y derecha de un bombero que mira el DORSO, con la palma y la marca hacia la cámara).
//   Todo en coordenadas locales de g.G. El poro se apaga solo cuando mide menos de ~3 px en pantalla (poro = 0 lo quita).
// Cómo está hecho: la MANO (de la muñeca, y = 0,15, a las puntas) es una superficie implícita (SDF: tubo de muñeca, palma,
// pulgar y 4 dedos, cada uno un cono redondeado curvado en arco) mallada UNA vez con «surface nets» en el estado hinchado; cada vértice se lleva a los
// estados 0 y 0,5 siguiendo a su pieza (dedo, palma…) y se reproyecta sobre la superficie de ese estado. En cada fotograma
// solo se interpola entre los tres estados. El PUÑO es paramétrico (s = altura sin estirar, θ = vuelta) con cara exterior,
// interior y canto, y se calcula entero en cada fotograma (abierto, aplastado o enrollado). La marca es otra malla con la
// misma función del puño, 0,15 mm por fuera. Relieve fino (grano de goma), costura de molde y poro: en el shader.
import * as THREE from 'three';

const YW = 0.15;                 // corte de la muñeca: debajo, puño paramétrico; encima, mano implícita
const TOPE = YW + 0.0015;        // el puño entra 1,5 mm (por dentro) en la malla de la mano: tapa la junta
const ROLL_MAX = 0.09;           // largo de puño enrollado con enrollado = 1
const T_W = 0.001;               // grosor de la goma (clase 0: ≤ 1 mm)
const T_EFF = 0.003;             // lo que crece el radio del rollo por vuelta (dos paredes algo hinchadas)
const R_CORE = 0.0015;           // hueco del centro del rollo
const HT = 0.032;                // altura de la transición de puño aplastado a puño redondo
const NT = 112;                  // vueltas (θ) del puño
const DS = 0.001;                // paso en altura del puño (1 mm: el rollo sale liso)
const ETQ = { s: 0.118, w: 0.066, h: 0.033 };   // marca: centro (altura) y tamaño sobre la goma

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// ------------------------------------------------------------------ PUÑO (paramétrico)
// semiejes de la sección (a en x, b en z) a la altura s, sin enrollar; k = inflado. Pendiente nula en la muñeca.
function puA(s, k) { const u = Math.max(0, 1 - s / YW), u2 = u * u; return (0.044 + 0.022 * u2) * (1 - k) + (0.041 + 0.013 * u2) * k; }
function puB(s, k) { const u = Math.max(0, 1 - s / YW), u2 = u * u; return (0.022 + 0.010 * u2) * (1 - k) + (0.035 + 0.015 * u2) * k; }
function perim(a, b) { const h = ((a - b) / (a + b)) ** 2; return Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))); }
const aFlat = s => perim(puA(s, 0), puB(s, 0)) / 4;        // medio ancho del puño aplastado (goma sin estirar)
const AS = Math.asin(0.995);
// Punto del puño. capa 0 = cara exterior, 1 = cara interior. L = largo enrollado, rr = radio del rollo, fa = cuánto se
// aplasta la boca (0–1). Devuelve la oclusión ambiental aproximada del punto.
function puntoPu(s, ct, st, k, L, rr, fa, capa, out, o) {
  const xf0 = Math.asin(0.995 * ct) / AS;
  if (s >= L) {
    // vacío, el puño no es un tubo perfecto: ondas suaves que se apagan hacia la muñeca, al aplastar y al hinchar
    const wv = 1 + 0.02 * (1 - k) * (1 - fa) * sst(YW - 0.01, YW - 0.05, s) * (0.6 * (3 * st - 4 * st * st * st) + 0.4 * ct * (16 * ct ** 4 - 20 * ct * ct + 5));
    const m = (s > YW ? 1 - 0.003 * cl((s - YW) / 0.0015) : 1) * wv;
    const a = puA(s, k) * m - capa * T_W, b = puB(s, k) * m - capa * T_W;
    const fl = fa * (1 - sst(L, L + HT, s)), tw = L > 0 ? T_W + (T_EFF / 2 - T_W) * (1 - sst(L, L + 0.006, s)) : T_W;
    const xr = a * ct, zr = b * st, xf = (aFlat(s) - capa * T_W) * xf0, zf = capa ? 0 : tw * st;
    // la banda aplastada baja recta y, al final, se retrasa para entrar tangente por detrás del rollo (centrado en z = 0):
    // así el rollo abulta por delante, del lado de la palma y de la marca
    const zsh = L > 0 ? -rr * (1 - sst(L, L + 0.016, s)) : 0;
    out[o] = xr + (xf - xr) * fl; out[o + 1] = s; out[o + 2] = zr + (zf - zr) * fl + zsh;
    if (capa) return 0.22 + 0.55 * Math.exp(-s / 0.012) * (1 - fa);
    return L > 0 ? 1 - 0.5 * Math.exp(-(s - L) / 0.005) * (st > 0 ? 1 : 0.3) : 1;   // el surco entre la banda y el rollo, por delante
  }
  // enrollado: espiral de Arquímedes centrada en (y = L, z = 0); el borde de la boca queda en el centro del rollo
  const c = T_EFF / (2 * Math.PI), aa = L - s;
  const psi = (rr - Math.sqrt(Math.max(rr * rr - 2 * c * aa, 0))) / c, r = rr - c * psi;
  const off = r - (capa ? 0 : (T_EFF / 2) * st);       // las vueltas apretadas, sin aire entre capas (fuera, la pared de atrás)
  const wf = aFlat(L) * (0.93 + 0.07 * (r - R_CORE) / Math.max(rr - R_CORE, 1e-6)) - capa * T_W;   // extremos algo redondeados
  out[o] = wf * xf0; out[o + 1] = L - off * Math.sin(psi); out[o + 2] = -off * Math.cos(psi);
  if (capa) return 0.2;
  return psi < 2 * Math.PI ? 1 - 0.55 * sst(1.25 * Math.PI, 2 * Math.PI, psi) : 0.4;
}

// ------------------------------------------------------------------ MANO (superficie implícita)
// dedos: base (x, y), abertura a0→a1 (rad, + hacia −X), caída hacia la palma en la base b0→b1, curva a lo largo del dedo
// hacia la palma c0→c1 y de lado e0 (solo vacío), largo l1 + l2 (hasta el centro de la yema) y radios (base, nudillo, yema).
// Guante talla 10.
const DEDOS = [
  { x: 0.0335, y: 0.245, a0: -0.05, a1: -0.24, b0: 0.24, b1: 0.05, c0: 0.30, c1: 0.06, e0: -0.06, l1: 0.046, l2: 0.037, r0: 0.0106, rm: 0.0100, rt: 0.0092 }, // índice
  { x: 0.0112, y: 0.249, a0: -0.01, a1: -0.07, b0: 0.20, b1: 0.04, c0: 0.26, c1: 0.05, e0: 0.05, l1: 0.051, l2: 0.042, r0: 0.0109, rm: 0.0102, rt: 0.0094 }, // corazón
  { x: -0.0112, y: 0.246, a0: 0.03, a1: 0.10, b0: 0.27, b1: 0.05, c0: 0.30, c1: 0.06, e0: -0.04, l1: 0.048, l2: 0.039, r0: 0.0104, rm: 0.0098, rt: 0.0090 }, // anular
  { x: -0.0335, y: 0.238, a0: 0.09, a1: 0.27, b0: 0.33, b1: 0.07, c0: 0.30, c1: 0.07, e0: 0.08, l1: 0.040, l2: 0.031, r0: 0.0095, rm: 0.0089, rt: 0.0082 }, // meñique
];
const K_WP = 0.028, K_TH = 0.012, K_FP = 0.010, K_FF = 0.005;
// dedo (o pulgar): cono redondeado de A hacia (abertura al, caída be), de sección aplastada (fl) en su eje de grosor w,
// CURVADO en arco (sin pliegue en los nudillos): cw = curva total hacia la palma, cv = curva total hacia −X (rad)
function dedo(A, al, be, len, r1, r2, fl, cw, cv) {
  const ca = Math.cos(al), sa = Math.sin(al), cb = Math.cos(be), sb = Math.sin(be);
  const u = [-sa * cb, ca * cb, sb], v = [ca, sa, 0], w = [sa * sb, -ca * sb, cb], phi = Math.hypot(cw, cv);
  const nb = phi < 1e-6 ? w.slice() : [0, 1, 2].map(c => (cw * w[c] - cv * v[c]) / phi);
  const bb = [u[1] * nb[2] - u[2] * nb[1], u[2] * nb[0] - u[0] * nb[2], u[0] * nb[1] - u[1] * nb[0]];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], kb = (r1 - r2) / len;
  const g = { A, u, v, w, nb, bb, kap: phi / len, h: len, r1, r2, fl, kb, ka: Math.sqrt(1 - kb * kb), sf: Math.sqrt(fl),
    vn: dot(v, nb), vb: dot(v, bb), wn: dot(w, nb), wb: dot(w, bb) };
  g.B = enArco(g, len, 0, 0);
  return g;
}
// punto del dedo g a lo largo del arco t, desplazado (pv, pw) en sus ejes de anchura y grosor
function enArco(g, t, pv, pw, o = [0, 0, 0]) {
  const k = g.kap, s = k > 1e-5 ? Math.sin(k * t) / k : t, c1 = k > 1e-5 ? (1 - Math.cos(k * t)) / k : 0;
  const ck = Math.cos(k * t), sk = Math.sin(k * t);
  const rn = pv * g.vn + pw * g.wn, rb = pv * g.vb + pw * g.wb;      // desplazamiento en la base (nb, bb) que gira con el arco
  for (let c = 0; c < 3; c++) o[c] = g.A[c] + g.u[c] * s + g.nb[c] * c1 + rn * (-sk * g.u[c] + ck * g.nb[c]) + rb * g.bb[c];
  return o;
}
// al revés: coordenadas del dedo (t a lo largo del arco, pv, pw) de un punto
function delArco(g, x, y, z, o) {
  const dx = x - g.A[0], dy = y - g.A[1], dz = z - g.A[2];
  const qu = dx * g.u[0] + dy * g.u[1] + dz * g.u[2], qn = dx * g.nb[0] + dy * g.nb[1] + dz * g.nb[2], qb = dx * g.bb[0] + dy * g.bb[1] + dz * g.bb[2];
  let t, rn;
  if (g.kap < 1e-5) { t = qu; rn = qn; } else { const ic = 1 / g.kap, X = ic - qn; t = Math.atan2(qu, X) / g.kap; rn = ic - Math.sqrt(qu * qu + X * X); }
  o[0] = t; o[1] = rn * g.vn + qb * g.vb; o[2] = rn * g.wn + qb * g.wb;
}
function estadoMano(k) {
  const L = (a, b) => a + (b - a) * k, rf = L(1, 1.2), lf = L(1, 1.04), fl = L(0.70, 1);
  // muñeca: tubo elíptico que acaba en cúpula dentro de la palma; palma: caja redondeada que se abomba en el centro
  // (así es más fina junto a los nudillos y los dedos salen a ras)
  const S = { ta: puA(YW, k), tb: puB(YW, k), ty0: YW - 0.03, ty1: 0.168, tc: 0.04,
    pc: [0, 0.222, L(0, 0.002)], ph: [L(0.048, 0.054), L(0.034, 0.037), L(0.0085, 0.026)], pr: L(0.0085, 0.022), pb: L(0.006, 0.016), seg: [] };
  S.seg.push(dedo([L(0.030, 0.032), 0.197, 0.004], L(-0.60, -0.82), L(0.30, 0.20), 0.082 * lf, 0.0168 * rf, 0.0104 * rf, L(0.82, 1), L(0.12, 0.06), L(0.15, 0.12)));
  for (const D of DEDOS) {
    const a = L(D.a0, D.a1);
    S.seg.push(dedo([D.x * L(1, 1.1), D.y, 0], a, L(D.b0, D.b1), (D.l1 + D.l2) * lf, D.r0 * rf, D.rt * rf, fl, L(D.c0, D.c1), 0.1 * a + D.e0 * (1 - k)));
  }
  // esferas que envuelven pulgar y dedos (para saltarlos lejos de ellos)
  S.env = S.seg.map(g => { const c = [0, 1, 2].map(j => (g.A[j] + g.B[j]) / 2); return [...c, Math.hypot(g.B[0] - c[0], g.B[1] - c[1], g.B[2] - c[2]) + 0.004 + g.r1]; });
  return S;
}
const _q = [0, 0, 0];
function dSeg(g, x, y, z) {
  delArco(g, x, y, z, _q);
  const qu = _q[0] > g.h ? g.h + (_q[0] - g.h) * 0.84 : _q[0], qw = _q[2] / g.fl, qr = Math.sqrt(_q[1] * _q[1] + qw * qw);
  const kk = -g.kb * qr + g.ka * qu;
  let d;
  if (kk < 0) d = Math.sqrt(qr * qr + qu * qu) - g.r1;
  else if (kk > g.ka * g.h) d = Math.sqrt(qr * qr + (qu - g.h) * (qu - g.h)) - g.r2;
  else d = qr * g.ka + qu * g.kb - g.r1;
  return d * g.sf;
}
function dPalma(S, x, y, z) {
  const px = x - S.pc[0], py = y - S.pc[1], pz = z - S.pc[2], r = S.pr;
  const qx = Math.abs(px) - (S.ph[0] - r), qy = Math.abs(py) - (S.ph[1] - r), qz = Math.abs(pz) - (S.ph[2] - r);
  const mx = Math.max(qx, 0), my = Math.max(qy, 0), mz = Math.max(qz, 0);
  let d = Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, qy, qz), 0) - r;
  const ux = 1 - (px / S.ph[0]) ** 2, uy = 1 - (py / S.ph[1]) ** 2;
  if (ux > 0 && uy > 0) d -= S.pb * ux * ux * uy * uy;   // las caras se abomban (almohada), sin pliegue en el borde
  return d;
}
function dTubo(S, x, y, z) {    // cilindro elíptico vertical; arriba se cierra en una cúpula de curvatura que empieza en 0
  const a = S.ta, b = S.tb, Yd = Math.max(y - S.ty1, 0) / S.tc, Y2 = Yd * Yd, X = x / a, Z = z / b, rho = Math.sqrt(X * X + Z * Z + Y2 * Y2);
  let dr;
  if (rho < 1e-7) dr = -Math.min(a, b);
  else { const gx = x / (a * a), gz = z / (b * b), gy = 2 * Y2 * Yd / S.tc; dr = (rho - 1) * rho / Math.sqrt(gx * gx + gy * gy + gz * gz); }
  return Math.max(dr, S.ty0 - y);
}
function sdf(S, x, y, z) {
  let d = smin(dTubo(S, x, y, z), dPalma(S, x, y, z), K_WP);
  const sg = S.seg, E = S.env;
  let e = E[0];
  if (Math.hypot(x - e[0], y - e[1], z - e[2]) - e[3] < d + K_TH) d = smin(d, dSeg(sg[0], x, y, z), K_TH);
  let f = 1;
  for (let i = 1; i < 5; i++) {
    e = E[i];
    if (Math.hypot(x - e[0], y - e[1], z - e[2]) - e[3] > Math.min(d, f) + K_FP) continue;
    const g = dSeg(sg[i], x, y, z);
    f = f === 1 ? g : smin(f, g, K_FF);
  }
  return smin(d, f, K_FP);
}
function distPrims(S, x, y, z, out) {   // 0 cuerpo (muñeca + palma), 1 pulgar, 2.. índice, corazón, anular, meñique
  out[0] = smin(dTubo(S, x, y, z), dPalma(S, x, y, z), K_WP);
  for (let i = 0; i < 5; i++) out[1 + i] = dSeg(S.seg[i], x, y, z);
}
const tCuerpo = (S, y) => sst(YW + 0.008, S.pc[1] - 0.004, y);     // 0 = escala de la muñeca, 1 = escala de la palma
// lleva un punto pegado a la primitiva i del estado S0 al estado S1
function mapPrim(i, S0, S1, x, y, z, o) {
  if (i === 0) {     // cuerpo: escala que pasa suavemente de la de la muñeca (exacta en el corte) a la de la palma
    const t = tCuerpo(S0, y), rx = S1.ta / S0.ta, rz = S1.tb / S0.tb;
    const sx = rx + (S1.ph[0] / S0.ph[0] - rx) * t, sz = rz + ((S1.ph[2] + S1.pb) / (S0.ph[2] + S0.pb) - rz) * t;
    const yp = S1.pc[1] + (y - S0.pc[1]) * S1.ph[1] / S0.ph[1];
    o[0] = x * sx; o[1] = y + (yp - y) * t; o[2] = S1.pc[2] * t + (z - S0.pc[2] * t) * sz; return;
  }
  const g0 = S0.seg[i - 1], g1 = S1.seg[i - 1];
  delArco(g0, x, y, z, _q);
  const t = _q[0], r0 = g0.r1 + (g0.r2 - g0.r1) * cl(t / g0.h);
  const t1 = t < 0 ? t * g1.r1 / g0.r1 : t > g0.h ? g1.h + (t - g0.h) * g1.r2 / g0.r2 : t * g1.h / g0.h;
  const r1 = g1.r1 + (g1.r2 - g1.r1) * cl(t1 / g1.h), sc = r1 / r0;
  enArco(g1, t1, _q[1] * sc, _q[2] * sc * g1.fl / g0.fl, o);
}
function grad(F, x, y, z, o) {
  const e = 1e-4;
  o[0] = F(x + e, y, z) - F(x - e, y, z); o[1] = F(x, y + e, z) - F(x, y - e, z); o[2] = F(x, y, z + e) - F(x, y, z - e);
  const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return l / (2 * e);
}
function proyectar(F, P, n, it) {      // Newton: lleva el punto a la superficie F = 0
  const g = [0, 0, 0];
  for (let k = 0; k < it; k++) {
    const x = P[3 * n], y = P[3 * n + 1], z = P[3 * n + 2], d = F(x, y, z);
    if (Math.abs(d) < 2e-7) break;
    const m = grad(F, x, y, z, g), s = d / Math.max(m, 0.2);
    P[3 * n] -= g[0] * s; P[3 * n + 1] -= g[1] * s; P[3 * n + 2] -= g[2] * s;
  }
}
// «surface nets»: un vértice por celda cortada y un cuadrilátero por arista cortada de la rejilla
function surfaceNets(F, mn, nx, ny, nz, h) {
  const nxy = nx * ny, V = new Float32Array(nxy * nz);
  for (let k = 0, n = 0; k < nz; k++) { const z = mn[2] + k * h; for (let j = 0; j < ny; j++) { const y = mn[1] + j * h; for (let i = 0; i < nx; i++, n++) V[n] = F(mn[0] + i * h, y, z); } }
  const cel = new Int32Array(nxy * nz).fill(-1), P = [], borde = [];
  const off = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n0 = i + j * nx + k * nxy; let m = 0;
    for (let c = 0; c < 8; c++) { const v = V[n0 + off[c]]; cv[c] = v; if (v < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (let e = 0; e < 12; e++) {
      const a = ed[e][0], b = ed[e][1], va = cv[a], vb = cv[b];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb), A = co[a], B = co[b];
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; cnt++;
    }
    cel[n0] = P.length / 3; borde.push(j === 0 ? 1 : 0);
    P.push(mn[0] + (i + sx / cnt) * h, mn[1] + (j + sy / cnt) * h, mn[2] + (k + sz / cnt) * h);
  }
  const I = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    const dac = (P[3 * a] - P[3 * c]) ** 2 + (P[3 * a + 1] - P[3 * c + 1]) ** 2 + (P[3 * a + 2] - P[3 * c + 2]) ** 2;
    const dbd = (P[3 * b] - P[3 * d]) ** 2 + (P[3 * b + 1] - P[3 * d + 1]) ** 2 + (P[3 * b + 2] - P[3 * d + 2]) ** 2;
    const T = dac <= dbd ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
    if (flip) { [T[1], T[2]] = [T[2], T[1]]; [T[4], T[5]] = [T[5], T[4]]; }
    I.push(...T);
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const n0 = i + j * nx + k * nxy, s0 = V[n0] < 0;
    if (i < nx - 1 && j > 0 && k > 0 && s0 !== (V[n0 + 1] < 0)) quad(cel[n0 - nx - nxy], cel[n0 - nxy], cel[n0], cel[n0 - nx], !s0);
    if (j < ny - 1 && i > 0 && k > 0 && s0 !== (V[n0 + nx] < 0)) quad(cel[n0 - 1 - nxy], cel[n0 - nxy], cel[n0], cel[n0 - 1], s0);
    if (k < nz - 1 && i > 0 && j > 0 && s0 !== (V[n0 + nxy] < 0)) quad(cel[n0 - 1 - nx], cel[n0 - nx], cel[n0], cel[n0 - 1], !s0);
  }
  return { P: new Float32Array(P), borde: new Uint8Array(borde), I: new Uint32Array(I) };
}
// malla de la mano + sus tres estados (k = 0, 0,5, 1)
function construirMano(paso) {
  const KS = [0, 0.5, 1].map(estadoMano), S1 = KS[2], F1 = (x, y, z) => sdf(S1, x, y, z);
  const mn = [1, 1, 1], mx = [-1, -1, -1];
  const ext = (p, r) => { for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], p[c] - r); mx[c] = Math.max(mx[c], p[c] + r); } };
  for (const g of S1.seg) { ext(g.A, g.r1); ext(g.B, g.r2); }
  ext(S1.pc, Math.max(...S1.ph) + S1.pb); ext([0, S1.ty1, 0], Math.max(S1.ta, S1.tb));
  for (let c = 0; c < 3; c++) { mn[c] -= 3 * paso; mx[c] += 3 * paso; }
  mn[1] = YW - paso / 2;
  const nx = Math.ceil((mx[0] - mn[0]) / paso) + 1, ny = Math.ceil((mx[1] - mn[1]) / paso) + 1, nz = Math.ceil((mx[2] - mn[2]) / paso) + 1;
  const net = surfaceNets(F1, mn, nx, ny, nz, paso), N = net.borde.length, P1 = net.P;
  // al estado de referencia (hinchado): a la superficie exacta; el borde de abajo, a la elipse de la muñeca en y = YW
  for (let n = 0; n < N; n++) {
    if (net.borde[n]) {
      const x = P1[3 * n], z = P1[3 * n + 2], r = Math.hypot(x / S1.ta, z / S1.tb) || 1;
      P1[3 * n] = x / r; P1[3 * n + 1] = YW; P1[3 * n + 2] = z / r;
    } else proyectar(F1, P1, n, 4);
  }
  // pesos de cada vértice respecto a cada pieza (en el estado de referencia), costura de molde (plano medio de cada pieza)
  const NP = 6, W = new Float32Array(N * NP), d = new Float64Array(NP), seam = new Float32Array(4 * N), q = [0, 0, 0];
  const TAU = [0.0035, 0.0035, 0.0025, 0.0025, 0.0025, 0.0025];
  for (let n = 0; n < N; n++) {
    const x = P1[3 * n], y = P1[3 * n + 1], z = P1[3 * n + 2];
    if (net.borde[n]) { W[n * NP] = 1; seam[4 * n + 2] = 1; seam[4 * n + 3] = z; continue; }
    distPrims(S1, x, y, z, d);
    const dm = Math.min(...d); let sw = 0;
    for (let i = 0; i < NP; i++) { const w = Math.exp(-(d[i] - dm) / TAU[i]); W[n * NP + i] = w > 2e-3 ? w : 0; sw += W[n * NP + i]; }
    let sv = 0, nx_ = 0, ny_ = 0, nz_ = 0;
    for (let i = 0; i < NP; i++) {
      const w = (W[n * NP + i] /= sw); if (!w) continue;
      let ax, s;
      if (i === 0) { ax = [0, 0, 1]; s = z - S1.pc[2] * tCuerpo(S1, y); }
      else { const g = S1.seg[i - 1]; delArco(g, x, y, z, q); ax = g.w; s = q[2]; }
      sv += w * s; nx_ += w * ax[0]; ny_ += w * ax[1]; nz_ += w * ax[2];
    }
    seam.set([nx_, ny_, nz_, sv], 4 * n);
  }
  // los tres estados: posición, normal y oclusión ambiental (por la propia SDF)
  const KP = [], KN = [], KA = [], o = [0, 0, 0], g = [0, 0, 0];
  // vecinos de cada vértice (para relajar la malla de los estados 0 y 0,5)
  const deg = new Uint32Array(N + 1), I = net.I;
  for (let t = 0; t < I.length; t++) deg[I[t] + 1] += 2;
  for (let n = 0; n < N; n++) deg[n + 1] += deg[n];
  const adj = new Uint32Array(deg[N]), fill = deg.slice(0, N);
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3]; adj[fill[a]++] = b; adj[fill[b]++] = a; }
  KS.forEach((S, ki) => {
    const F = (x, y, z) => sdf(S, x, y, z);
    const P = ki === 2 ? P1 : new Float32Array(3 * N), Nn = new Float32Array(3 * N), A = new Float32Array(N);
    if (ki < 2) {
      for (let n = 0; n < N; n++) {
        let X = 0, Y = 0, Z = 0;
        for (let i = 0; i < NP; i++) { const w = W[n * NP + i]; if (!w) continue; mapPrim(i, S1, S, P1[3 * n], P1[3 * n + 1], P1[3 * n + 2], o); X += w * o[0]; Y += w * o[1]; Z += w * o[2]; }
        P[3 * n] = X; P[3 * n + 1] = Y; P[3 * n + 2] = Z;
        if (!net.borde[n]) proyectar(F, P, n, 4);
      }
      for (let it = 0; it < 2; it++) {
        const Q = P.slice();
        for (let n = 0; n < N; n++) {
          if (net.borde[n]) continue;
          let X = 0, Y = 0, Z = 0; const c = deg[n + 1] - deg[n]; if (!c) continue;
          for (let j = deg[n]; j < deg[n + 1]; j++) { const m = adj[j]; X += Q[3 * m]; Y += Q[3 * m + 1]; Z += Q[3 * m + 2]; }
          P[3 * n] += 0.5 * (X / c - Q[3 * n]); P[3 * n + 1] += 0.5 * (Y / c - Q[3 * n + 1]); P[3 * n + 2] += 0.5 * (Z / c - Q[3 * n + 2]);
          proyectar(F, P, n, 3);
        }
      }
    }
    for (let n = 0; n < N; n++) {
      const x = P[3 * n], y = P[3 * n + 1], z = P[3 * n + 2];
      grad(F, x, y, z, g);      // en el borde, la normal de la elipse (la del puño)
      if (net.borde[n]) { g[1] = 0; const l = Math.hypot(g[0], g[2]) || 1; g[0] /= l; g[2] /= l; }
      Nn.set(g, 3 * n);
      let occ = 0, ws = 0;
      for (let i = 1; i <= 5; i++) { const hh = 0.0024 * i, dd = F(x + g[0] * hh, y + g[1] * hh, z + g[2] * hh); occ += (hh - dd) / hh / i; ws += 1 / i; }
      A[n] = 1 - 0.72 * cl(occ / ws * 1.7);
    }
    KP.push(P); KN.push(Nn); KA.push(A);
  });
  return { N, I: net.I, KP, KN, KA, seam, KS };
}

// ------------------------------------------------------------------ TEXTURAS (canvas)
function texGrano() {        // R, G = pendientes de un relieve fino periódico (grano de goma); B = manchas suaves de brillo
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N), H = new Float32Array(N * N), M = new Float32Array(N * N);
  const oct = (cells, amp, out, seed) => {
    const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = rnd(i * 7.13 + seed * 101.7) - 0.5;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const fx = i / N * cells, fy = j / N * cells, ix = Math.floor(fx), iy = Math.floor(fy);
      let tx = fx - ix, ty = fy - iy; tx = tx * tx * tx * (tx * (tx * 6 - 15) + 10); ty = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
      const X0 = ix % cells, X1 = (ix + 1) % cells, Y0 = (iy % cells) * cells, Y1 = ((iy + 1) % cells) * cells;
      const a = g[X0 + Y0], b = g[X1 + Y0], cc = g[X0 + Y1], dd = g[X1 + Y1];
      out[j * N + i] += amp * ((a + (b - a) * tx) * (1 - ty) + (cc + (dd - cc) * tx) * ty);
    }
  };
  oct(32, 1.0, H, 1); oct(64, 0.55, H, 2); oct(128, 0.2, H, 3); oct(16, 0.8, H, 4);
  oct(4, 1.0, M, 5); oct(8, 0.6, M, 6); oct(16, 0.3, M, 7);
  let smax = 0, mlo = 1e9, mhi = -1e9;
  const S = new Float32Array(2 * N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const n = j * N + i, sx = H[j * N + (i + 1) % N] - H[j * N + (i + N - 1) % N], sy = H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i];
    S[2 * n] = sx; S[2 * n + 1] = -sy; smax = Math.max(smax, Math.abs(sx), Math.abs(sy));
    mlo = Math.min(mlo, M[n]); mhi = Math.max(mhi, M[n]);
  }
  for (let n = 0; n < N * N; n++) {
    img.data[4 * n] = 128 + 127 * S[2 * n] / smax; img.data[4 * n + 1] = 128 + 127 * S[2 * n + 1] / smax;
    img.data[4 * n + 2] = 255 * (M[n] - mlo) / (mhi - mlo); img.data[4 * n + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
  return t;
}
function texEtiqueta() {     // marca de clase 0: doble triángulo negro sobre blanco + bandera ROJA con letras blancas
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), F = "'Inter', 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif";
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  x.clearRect(0, 0, W, H);
  rr(14, 92, 300, 328, 16); x.fillStyle = '#f3f0e8'; x.fill();
  x.lineWidth = 9; x.strokeStyle = '#151515'; rr(36, 114, 256, 284, 8); x.stroke();
  x.fillStyle = '#151515';         // doble triángulo (IEC 60417-5216, «apto para trabajos en tensión»)
  x.beginPath(); x.moveTo(78, 146); x.lineTo(250, 146); x.lineTo(164, 255); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(78, 366); x.lineTo(250, 366); x.lineTo(164, 257); x.closePath(); x.fill();
  rr(338, 14, 672, 484, 22); x.fillStyle = '#c3171d'; x.fill();
  x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,0.92)'; rr(356, 32, 636, 448, 14); x.stroke();
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const fit = (s, px, wgt, maxW) => { let p = px; x.font = `${wgt} ${p}px ${F}`; while (x.measureText(s).width > maxW && p > 20) { p -= 4; x.font = `${wgt} ${p}px ${F}`; } };
  fit('CLASE 0', 168, 800, 590); x.fillText('CLASE 0', 674, 196);
  fit('1000 V', 128, 800, 560); x.fillText('1000 V', 674, 330);
  fit('EN 60903', 92, 700, 560); x.fillText('EN 60903', 674, 446);
  // tinta impresa sobre goma: algún poro sin tinta y bordes algo irregulares
  const img = x.getImageData(0, 0, W, H), D = img.data;
  for (let n = 0; n < W * H; n++) {
    if (D[4 * n + 3] === 0) continue;
    const r = rnd(n * 0.37 + 9.1);
    if (r < 0.006) D[4 * n + 3] = 60;
    else { const f = 0.94 + 0.06 * rnd(n * 1.31 + 2.2); D[4 * n] *= f; D[4 * n + 1] *= f; D[4 * n + 2] *= f; }
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ------------------------------------------------------------------ MATERIAL: grano triplanar, costura, poro, oclusión
const VDECL = /* glsl */`
attribute vec3 aRef; attribute vec3 aRefN; attribute vec4 aSeam; attribute float aAO;
varying vec3 vRef; varying vec3 vRefN; varying vec4 vSeam; varying float vAO; varying vec3 vNM0; varying vec3 vNM1; varying vec3 vNM2;`;
const VMAIN = /* glsl */`
vRef = aRef; vRefN = aRefN; vSeam = aSeam; vAO = aAO; vNM0 = normalMatrix[0]; vNM1 = normalMatrix[1]; vNM2 = normalMatrix[2];`;
const FDECL = /* glsl */`
uniform sampler2D uGrain; uniform float uGrainSc; uniform float uGrainAmt; uniform float uRoughVar;
uniform vec3 uHole; uniform float uHoleR; uniform float uHoleVis; uniform float uSeamH; uniform float uSeamW; uniform float uBack;
varying vec3 vRef; varying vec3 vRefN; varying vec4 vSeam; varying float vAO; varying vec3 vNM0; varying vec3 vNM1; varying vec3 vNM2;
vec3 triW(vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); return w / (w.x + w.y + w.z + 1e-5); }
vec3 triG(vec3 p, vec3 w, float sc) {   // gradiente del relieve en espacio objeto (proyección triplanar)
  vec2 gx = texture2D(uGrain, p.zy * sc).rg * 2.0 - 1.0;
  vec2 gy = texture2D(uGrain, p.xz * sc).rg * 2.0 - 1.0;
  vec2 gz = texture2D(uGrain, p.xy * sc).rg * 2.0 - 1.0;
  return w.x * vec3(0.0, gx.y, gx.x) + w.y * vec3(gy.x, 0.0, gy.y) + w.z * vec3(gz.x, gz.y, 0.0);
}
float triB(vec3 p, vec3 w, float sc) { return texture2D(uGrain, p.zy * sc).b * w.x + texture2D(uGrain, p.xz * sc).b * w.y + texture2D(uGrain, p.xy * sc).b * w.z; }`;
const FCOLOR = /* glsl */`
vec3 rw = triW(normalize(vRefN));
float blot = triB(vRef, rw, uGrainSc * 0.11);
diffuseColor.rgb *= 1.0 + 0.07 * (blot - 0.5);
float dHole = length(vRef - uHole);
// el poro solo se ve de cerca: se apaga cuando su radio en pantalla baja de unos 3 píxeles
float holeVis = uHoleR > 0.0 ? uHoleVis * smoothstep(2.5, 6.0, uHoleR / max(0.5 * length(fwidth(vRef)), 1e-9)) : 0.0;
float holeK = holeVis * (1.0 - smoothstep(uHoleR * 0.5, uHoleR, dHole));
diffuseColor.rgb *= mix(1.0, 0.04, holeK);
if (!gl_FrontFacing) diffuseColor.rgb *= uBack;`;
const FROUGH = /* glsl */`
float roughnessFactor = roughness * (1.0 + uRoughVar * (blot - 0.5)) + 0.35 * holeK;`;
const FNORMAL = /* glsl */`
{
  mat3 NM = mat3(vNM0, vNM1, vNM2);
  vec3 g = (triG(vRef, rw, uGrainSc) + 0.35 * triG(vRef, rw, uGrainSc * 0.31)) * uGrainAmt;
  float sd = vSeam.w / uSeamW;
  g += normalize(vSeam.xyz + vec3(1e-6)) * (uSeamH * -2.0 * sd * exp(-sd * sd) / uSeamW);
  if (holeVis > 0.0 && dHole < uHoleR * 4.0) {      // cráter del poro: hoyo con el borde algo levantado
    float q = dHole / uHoleR;
    float dh = (0.30 * 4.0 * q * exp(-2.0 * q * q) - 0.08 * 12.0 * (q - 1.3) * exp(-6.0 * (q - 1.3) * (q - 1.3)));
    g += (vRef - uHole) / max(dHole, 1e-7) * dh * holeVis;
  }
  vec3 gv = NM * g;
  normal = normalize(normal - (gv - dot(gv, normal) * normal));
}`;
const FAO = /* glsl */`
{
  float ambientOcclusion = vAO;
  reflectedLight.indirectDiffuse *= ambientOcclusion;
  #if defined( USE_CLEARCOAT )
    clearcoatSpecularIndirect *= ambientOcclusion;
  #endif
  #if defined( USE_SHEEN )
    sheenSpecularIndirect *= ambientOcclusion;
  #endif
  #if defined( USE_ENVMAP ) && defined( STANDARD )
    float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
    reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
  #endif
}`;
function inyectar(mat, U) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VDECL).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VMAIN);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FDECL)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FCOLOR)
      .replace('#include <roughnessmap_fragment>', FROUGH)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FNORMAL)
      .replace('#include <aomap_fragment>', FAO);
  };
  mat.customProgramCacheKey = () => 'guante_goma_v2';
  return mat;
}

// ------------------------------------------------------------------ EL GUANTE
export function makeGlove(opts = {}) {
  const { color = '#c99a30', paso = 0.0013 } = opts;
  const G = new THREE.Group(); G.name = 'guante';
  const grano = texGrano();
  const uni = hole => ({ uGrain: { value: grano }, uGrainSc: { value: 1 / 0.008 }, uGrainAmt: { value: 0.032 }, uRoughVar: { value: 0.4 },
    uHole: { value: new THREE.Vector3() }, uHoleR: { value: hole ? 0.0005 : 0 }, uHoleVis: { value: 1 }, uSeamH: { value: 0.00004 }, uSeamW: { value: 0.0003 }, uBack: { value: 0.28 } });
  const U = uni(true);
  const goma = inyectar(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color), roughness: 0.46, metalness: 0, clearcoat: 0.48, clearcoatRoughness: 0.22,
    sheen: 0.25, sheenRoughness: 0.55, sheenColor: new THREE.Color('#f0d390'), side: THREE.DoubleSide }), U);

  // --- mano
  const M = construirMano(paso), N = M.N;
  const gm = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(new Float32Array(M.KP[0]), 3).setUsage(THREE.DynamicDrawUsage);
  const aNor = new THREE.BufferAttribute(new Float32Array(M.KN[0]), 3).setUsage(THREE.DynamicDrawUsage);
  const aAO = new THREE.BufferAttribute(new Float32Array(M.KA[0]), 1).setUsage(THREE.DynamicDrawUsage);
  gm.setAttribute('position', aPos); gm.setAttribute('normal', aNor); gm.setAttribute('aAO', aAO);
  gm.setAttribute('aRef', new THREE.BufferAttribute(M.KP[2], 3)); gm.setAttribute('aRefN', new THREE.BufferAttribute(M.KN[2], 3));
  gm.setAttribute('aSeam', new THREE.BufferAttribute(M.seam, 4)); gm.setIndex(new THREE.BufferAttribute(M.I, 1));
  const mano = new THREE.Mesh(gm, goma); mano.name = 'guante_mano';

  // --- poro: cerca de la yema del índice, hacia la palma y el pulgar (estado hinchado)
  const gI = M.KS[2].seg[1], tgt = enArco(gI, gI.h * 0.8, 0.55 * 0.02, 0.84 * 0.02);
  let hole = 0, best = 1e9;
  const R1 = M.KP[2];
  for (let n = 0; n < N; n++) { const dd = (R1[3 * n] - tgt[0]) ** 2 + (R1[3 * n + 1] - tgt[1]) ** 2 + (R1[3 * n + 2] - tgt[2]) ** 2; if (dd < best) { best = dd; hole = n; } }
  U.uHole.value.set(R1[3 * hole], R1[3 * hole + 1], R1[3 * hole + 2]);

  // --- puño: cara exterior (NS filas × NT), interior (igual) y canto de la boca (2 × NT)
  const NS = Math.round(TOPE / DS) + 1, NV = NS * NT, nC = 2 * NV + 2 * NT;
  const gc = new THREE.BufferGeometry();
  const cPos = new THREE.BufferAttribute(new Float32Array(3 * nC), 3).setUsage(THREE.DynamicDrawUsage);
  const cNor = new THREE.BufferAttribute(new Float32Array(3 * nC), 3).setUsage(THREE.DynamicDrawUsage);
  const cAO = new THREE.BufferAttribute(new Float32Array(nC), 1).setUsage(THREE.DynamicDrawUsage);
  const cRef = new Float32Array(3 * nC), cRefN = new Float32Array(3 * nC), cSeam = new Float32Array(4 * nC), cI = [];
  const CT = new Float32Array(NT), ST = new Float32Array(NT);
  for (let j = 0; j < NT; j++) { CT[j] = Math.cos(j * 2 * Math.PI / NT); ST[j] = Math.sin(j * 2 * Math.PI / NT); }
  const sOf = i => Math.min(i * DS, TOPE);
  for (let L2 = 0; L2 < 2; L2++) for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) {
    const n = L2 * NV + i * NT + j, s = sOf(i), a = puA(s, 1) - L2 * T_W, b = puB(s, 1) - L2 * T_W;
    cRef.set([a * CT[j], s, b * ST[j]], 3 * n);
    const nx = b * CT[j], nz = a * ST[j], l = Math.hypot(nx, nz); cRefN.set([nx / l, 0, nz / l], 3 * n);
    cSeam.set([0, 0, 1, b * ST[j]], 4 * n);
    if (i < NS - 1) {
      const j2 = (j + 1) % NT, A = n, B = n + NT, C = L2 * NV + i * NT + j2, D = C + NT;
      cI.push(A, B, C, B, D, C);
    }
  }
  for (let j = 0; j < NT; j++) {     // canto de la boca
    const o = 2 * NV + j, nn = 2 * NV + NT + j, j2 = (j + 1) % NT;
    cRef.set(cRef.slice(3 * j, 3 * j + 3), 3 * o); cRef.set(cRef.slice(3 * (NV + j), 3 * (NV + j) + 3), 3 * nn);
    cRefN.set([0, -1, 0], 3 * o); cRefN.set([0, -1, 0], 3 * nn); cSeam.set([0, 0, 1, 1], 4 * o); cSeam.set([0, 0, 1, 1], 4 * nn);
    cI.push(o, 2 * NV + j2, nn, 2 * NV + j2, 2 * NV + NT + j2, nn);
  }
  gc.setAttribute('position', cPos); gc.setAttribute('normal', cNor); gc.setAttribute('aAO', cAO);
  gc.setAttribute('aRef', new THREE.BufferAttribute(cRef, 3)); gc.setAttribute('aRefN', new THREE.BufferAttribute(cRefN, 3));
  gc.setAttribute('aSeam', new THREE.BufferAttribute(cSeam, 4)); gc.setIndex(cI);
  const puno = new THREE.Mesh(gc, goma); puno.name = 'guante_puno';

  // --- marca (calco que sigue al puño)
  const NU = 49, NVv = 25, gl = new THREE.BufferGeometry();
  const lTh = new Float32Array(NU), lS = new Float32Array(NVv);
  {   // reparto de θ por longitud de arco (goma sin estirar) para que la marca no se deforme
    const a = puA(ETQ.s, 0), b = puB(ETQ.s, 0), tab = [[0, 0]];
    for (let f = 0, arc = 0; f < 1.6; f += 0.0005) { const th = Math.PI / 2 - f; arc += Math.sqrt((a * Math.sin(th)) ** 2 + (b * Math.cos(th)) ** 2) * 0.0005; tab.push([arc, f + 0.0005]); }
    const phiOf = u => { const au = Math.abs(u); let k = 1; while (k < tab.length - 1 && tab[k][0] < au) k++; const [a0, f0] = tab[k - 1], [a1, f1] = tab[k]; return Math.sign(u) * (f0 + (f1 - f0) * (au - a0) / (a1 - a0 || 1)); };
    for (let i = 0; i < NU; i++) lTh[i] = Math.PI / 2 - phiOf((i / (NU - 1) - 0.5) * ETQ.w);
    for (let j = 0; j < NVv; j++) lS[j] = ETQ.s - ETQ.h / 2 + ETQ.h * j / (NVv - 1);
  }
  const nL = NU * NVv, lPos = new THREE.BufferAttribute(new Float32Array(3 * nL), 3).setUsage(THREE.DynamicDrawUsage);
  const lNor = new THREE.BufferAttribute(new Float32Array(3 * nL), 3).setUsage(THREE.DynamicDrawUsage);
  const lAO = new THREE.BufferAttribute(new Float32Array(nL), 1).setUsage(THREE.DynamicDrawUsage);
  const lUV = new Float32Array(2 * nL), lRef = new Float32Array(3 * nL), lRefN = new Float32Array(3 * nL), lSeam = new Float32Array(4 * nL), lI = [];
  for (let j = 0; j < NVv; j++) for (let i = 0; i < NU; i++) {
    const n = j * NU + i; lUV.set([i / (NU - 1), j / (NVv - 1)], 2 * n); lSeam.set([0, 0, 1, 1], 4 * n);
    if (i < NU - 1 && j < NVv - 1) lI.push(n, n + 1, n + NU + 1, n, n + NU + 1, n + NU);
  }
  gl.setAttribute('position', lPos); gl.setAttribute('normal', lNor); gl.setAttribute('aAO', lAO); gl.setAttribute('uv', new THREE.BufferAttribute(lUV, 2));
  gl.setAttribute('aRef', new THREE.BufferAttribute(lRef, 3)); gl.setAttribute('aRefN', new THREE.BufferAttribute(lRefN, 3));
  gl.setAttribute('aSeam', new THREE.BufferAttribute(lSeam, 4)); gl.setIndex(lI);
  const tinta = inyectar(new THREE.MeshPhysicalMaterial({ map: texEtiqueta(), transparent: true, roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.4,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), uni(false));
  const marca = new THREE.Mesh(gl, tinta); marca.name = 'guante_marca'; marca.renderOrder = 1;

  [mano, puno, marca].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); });

  // punto de la marca (con su normal) para un estado dado; sirve también para la referencia
  const tmp = new Float32Array(15);
  const puntoMarca = (s, th, k, L, rr, fa, out, o, nrm, oN) => {
    const e = 0.0005, et = 0.004;
    const ao = puntoPu(s, Math.cos(th), Math.sin(th), k, L, rr, fa, 0, tmp, 0);
    puntoPu(s + e, Math.cos(th), Math.sin(th), k, L, rr, fa, 0, tmp, 3); puntoPu(s - e, Math.cos(th), Math.sin(th), k, L, rr, fa, 0, tmp, 6);
    puntoPu(s, Math.cos(th + et), Math.sin(th + et), k, L, rr, fa, 0, tmp, 9); puntoPu(s, Math.cos(th - et), Math.sin(th - et), k, L, rr, fa, 0, tmp, 12);
    const ds = [tmp[3] - tmp[6], tmp[4] - tmp[7], tmp[5] - tmp[8]], dt = [tmp[9] - tmp[12], tmp[10] - tmp[13], tmp[11] - tmp[14]];
    let nx = ds[1] * dt[2] - ds[2] * dt[1], ny = ds[2] * dt[0] - ds[0] * dt[2], nz = ds[0] * dt[1] - ds[1] * dt[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    out[o] = tmp[0] + nx * 0.00015; out[o + 1] = tmp[1] + ny * 0.00015; out[o + 2] = tmp[2] + nz * 0.00015;
    nrm[oN] = nx; nrm[oN + 1] = ny; nrm[oN + 2] = nz; return ao;
  };
  for (let j = 0; j < NVv; j++) for (let i = 0; i < NU; i++) puntoMarca(lS[j], lTh[i], 1, 0, R_CORE, 0, lRef, 3 * (j * NU + i), lRefN, 3 * (j * NU + i));

  const R = {
    G, holeLocal: new THREE.Vector3(), holeNormal: new THREE.Vector3(), labelLocal: new THREE.Vector3(), labelNormal: new THREE.Vector3(),
    gripL: new THREE.Vector3(), gripR: new THREE.Vector3(), inflate: 0, roll: 0, meshes: { mano, puno, marca },
    set(inflate = 0, roll = 0, poro = 1) {
      const k = cl(inflate), rl = cl(roll); R.inflate = k; R.roll = rl; U.uHoleVis.value = cl(poro);
      // mano: interpolar entre los estados 0, 0,5 y 1
      const f = k * 2, i0 = Math.min(1, Math.floor(f)), t = f - i0;
      const P0 = M.KP[i0], P1 = M.KP[i0 + 1], N0 = M.KN[i0], N1 = M.KN[i0 + 1], A0 = M.KA[i0], A1 = M.KA[i0 + 1];
      const pa = aPos.array, na = aNor.array, oa = aAO.array;
      for (let n = 0; n < 3 * N; n++) { pa[n] = P0[n] + (P1[n] - P0[n]) * t; na[n] = N0[n] + (N1[n] - N0[n]) * t; }
      for (let n = 0; n < N; n++) oa[n] = A0[n] + (A1[n] - A0[n]) * t;
      aPos.needsUpdate = aNor.needsUpdate = aAO.needsUpdate = true;
      R.holeLocal.fromArray(pa, 3 * hole); R.holeNormal.fromArray(na, 3 * hole).normalize();
      // puño
      const fa = sst(0, 0.1, rl), L = ROLL_MAX * cl((rl - 0.1) / 0.9), rr = Math.sqrt(L * T_EFF / Math.PI + R_CORE * R_CORE);
      const cp = cPos.array, cn = cNor.array, co = cAO.array;
      for (let L2 = 0; L2 < 2; L2++) for (let i = 0; i < NS; i++) { const s = sOf(i); for (let j = 0; j < NT; j++) { const n = L2 * NV + i * NT + j; co[n] = puntoPu(s, CT[j], ST[j], k, L, rr, fa, L2, cp, 3 * n); } }
      for (let L2 = 0; L2 < 2; L2++) for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) {
        const n = L2 * NV + i * NT + j, up = L2 * NV + Math.min(NS - 1, i + 1) * NT + j, dn = L2 * NV + Math.max(0, i - 1) * NT + j;
        const rt = L2 * NV + i * NT + (j + 1) % NT, lt = L2 * NV + i * NT + (j + NT - 1) % NT;
        const sx = cp[3 * up] - cp[3 * dn], sy = cp[3 * up + 1] - cp[3 * dn + 1], sz = cp[3 * up + 2] - cp[3 * dn + 2];
        const tx = cp[3 * rt] - cp[3 * lt], ty = cp[3 * rt + 1] - cp[3 * lt + 1], tz = cp[3 * rt + 2] - cp[3 * lt + 2];
        let nx = sy * tz - sz * ty, ny = sz * tx - sx * tz, nz = sx * ty - sy * tx; let l = Math.hypot(nx, ny, nz);
        if (sOf(i) > YW - 0.004) { const a = puA(YW, k), b = puB(YW, k); nx = (b * CT[j]); ny = 0; nz = (a * ST[j]); l = Math.hypot(nx, nz); }  // junta: la normal exacta de la elipse
        if (l < 1e-14) { nx = 0; ny = 0; nz = 1; } else { nx /= l; ny /= l; nz /= l; }
        cn[3 * n] = nx; cn[3 * n + 1] = ny; cn[3 * n + 2] = nz;
      }
      for (let j = 0; j < NT; j++) {   // canto: los mismos puntos que la primera fila de cada cara; normal hacia fuera de la goma
        const o = 2 * NV + j, nn = 2 * NV + NT + j;
        for (let c = 0; c < 3; c++) { cp[3 * o + c] = cp[3 * j + c]; cp[3 * nn + c] = cp[3 * (NV + j) + c]; }
        let dx = cp[3 * j] - cp[3 * (NT + j)], dy = cp[3 * j + 1] - cp[3 * (NT + j) + 1], dz = cp[3 * j + 2] - cp[3 * (NT + j) + 2];
        const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        for (const q of [o, nn]) { cn[3 * q] = dx; cn[3 * q + 1] = dy; cn[3 * q + 2] = dz; co[q] = L > 0 ? 0.3 : 0.75; }
      }
      cPos.needsUpdate = cNor.needsUpdate = cAO.needsUpdate = true;
      // marca
      for (let j = 0; j < NVv; j++) for (let i = 0; i < NU; i++) { const n = j * NU + i; lAO.array[n] = puntoMarca(lS[j], lTh[i], k, L, rr, fa, lPos.array, 3 * n, lNor.array, 3 * n); }
      lPos.needsUpdate = lNor.needsUpdate = lAO.needsUpdate = true;
      const mc = ((NVv - 1) / 2) * NU + (NU - 1) / 2;
      R.labelLocal.fromArray(lPos.array, 3 * mc); R.labelNormal.fromArray(lNor.array, 3 * mc);
      // agarres: los extremos del rollo (o, sin rollo, los lados de la boca del puño), un poco por encima
      const yg = L > 0 ? L : 0.035, xg = L > 0 ? aFlat(L) * 0.78 : puA(0.035, k) * 0.92 + (aFlat(0.035) * 0.78 - puA(0.035, k) * 0.92) * fa;
      const zg = 0;
      R.gripL.set(xg, yg, zg); R.gripR.set(-xg, yg, zg);
      return R;
    },
  };
  R.set(0, 0);
  return R;
}
