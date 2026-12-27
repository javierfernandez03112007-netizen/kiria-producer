// LA EMISORA y LA MANO IZQUIERDA con guante que la agarra, para el primerísimo plano del PTT. La usan heroe.js (detalle 1) y abajo.js (detalle 0).
//   const m = await makeEmisora(THREE, R, { renderer, E, detalle })   → { G, set({ dedo, led, boton }), muneca: { p, q }, ptt, antena, altavoz, coste }
// Marco (metros): origen en el centro del cuerpo; +Y hacia la antena; +Z la cara del altavoz; el PTT, en el canto −X. Por dentro todo está en MILÍMETROS y se pasa a metros al mallar.
//   dedo 0 = pulgar levantado, al lado del botón (se ve entero) · 1 = yema hundiéndolo 2,5 mm · led 0 apagado, 1 rojo, 2 verde · boton 0–1 (opcional): el PTT se enciende en naranja.
//   muneca.q: +Y hacia los dedos (el antebrazo sigue por −Y), +Z la palma. El puño del guante sigue 55 mm por debajo de la muñeca, con ≤ 33 mm de radio: la manga se lo come (radio ≥ 40 mm).
// La mano es una superficie implícita mallada una vez con «surface nets» (detalle 1: 2,1 mm); el pulgar son tres huesos que se mueven en la CPU solo cuando cambia dedo. Costuras, pespuntes,
// tejido, cuero, desgaste y la sombra del pulgar sobre el botón van en el shader (el mapa de sombras de la escena no llega a esa escala). TODO es función pura de lo que se le pasa a set().
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), nor = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ medidas (mm)
const CX = 29, CY = 65, CZ = 18;                                                                    // medias medidas del cuerpo
const BOT = { y: 18, z: 3, h: 48, w: 17, sale: 33.2, hunde: 2.5 }, PANEL = 31.6;                    // el PTT: centro, alto, ancho y hasta dónde sale del eje en −X
const LED = [-24, 67.5, 0.5];
// LA MANO. Muñeca, nudillos y falanges de los cuatro dedos [nudillo, 2.ª, 3.ª, yema] con sus radios
const W = [-31, -74, -43], UP = nor([0.24, 0.96, 0.13]);
const DEDOS = [
  { p: [[7, 35, -36], [39.5, 42, -25], [40, 45, 6], [21, 46, 28.8]], r: [12.2, 11.2, 10.6, 10.2] },
  { p: [[14, 13, -36], [40, 19.5, -25], [40.5, 22.5, 9], [16.5, 23.5, 29]], r: [12.6, 11.5, 10.8, 10.4] },
  { p: [[18, -8, -35], [40, -3, -24], [40, 0, 8], [18, 1, 28.8]], r: [12.2, 11.1, 10.5, 10.1] },
  { p: [[18, -28, -33], [38.5, -25, -23], [38.8, -22, 3], [22, -21, 28]], r: [11.4, 10.2, 9.6, 9.3] }];
// EL PULGAR: articulaciones con el botón hundido (1) y levantado (0). Las longitudes salen de la pose 1
const PU1 = [[-24, -44, -42], [-37, -3, -46], [-44.5, 8, -18.5], [-40.6, 13.5, 5]], RP = [18, 14, 11.8, 10.6];
const PU0dir = [nor([-0.36, 0.93, -0.16]), nor([-0.42, 0.79, 0.42]), nor([-0.16, 0.9, 0.36])];
const L3 = [0, 1, 2].map(i => len(sub(PU1[i + 1], PU1[i]))), PU1dir = [0, 1, 2].map(i => nor(sub(PU1[i + 1], PU1[i])));
const posePulgar = k => { const p = [PU1[0]]; const D = []; for (let i = 0; i < 3; i++) { const u = Math.acos(cl(dot(PU0dir[i], PU1dir[i]), -1, 1)), s = Math.sin(u) || 1, d = nor(add(PU0dir[i].map(x => x * Math.sin((1 - k) * u) / s), PU1dir[i], Math.sin(k * u) / s)); D.push(d); p.push(add(p[i], d, L3[i])); } return { p, D }; };
const PM = posePulgar(0.5), PUD = [-0.86, 0.12, -0.5];                                              // la malla se hace a medio camino; PUD: hacia dónde mira el dorso del pulgar

function piezas() {                                                                                 // segmentos cónicos: { A, B, r1, r2, d: dorso, l0, l1: distancia a la yema (mm), g: grupo }
  const S = [], seg = (A, B, r1, r2, d, l0, l1, g, hueso = -1) => { const D = sub(B, A), L2 = dot(D, D), u = nor(D); d = nor(add(d, u, -dot(d, u))); S.push({ A, D, L2, r1, r2, d, l0, l1, g, hueso }); };
  for (const [i, F] of DEDOS.entries()) {
    const [a, b, c, e] = F.p, [r0, r1, r2, r3] = F.r, l3 = len(sub(e, c)), l2 = l3 + len(sub(c, b)), l1 = l2 + len(sub(b, a));
    seg(add(W, [i * 5 - 3, i * -1.5, i * 1.2]), a, 19, r0 + 1.6, [0, 0, -1], l1 + 70, l1, 0);
    seg(a, b, r0, r1, [0, 0, -1], l1, l2, 2 + i); seg(b, c, r1, r2, [1, 0, 0], l2, l3, 2 + i); seg(c, e, r2, r3, [0.35, 0, 1], l3, 0, 2 + i);
  }
  const p = PM.p, l2 = L3[2], l1 = l2 + L3[1];
  seg(add(W, [2, 6, 0]), p[1], 21, RP[1], [-0.75, 0, -0.65], 150, l1, 0, 0); seg(p[1], p[2], RP[1], RP[2], PUD, l1, l2, 1, 1); seg(p[2], p[3], RP[2], RP[3], PUD, l2, 0, 1, 2);
  seg(add(W, UP, -58), add(W, UP, 2), 30.5, 25.5, [0, 0, -1], 260, 190, 0);
  seg(add(W, [22, 12, 5]), [16, -34, -35], 15, 13, [0, 0, -1], 190, 120, 0);                          // el talón de la mano
  return S;
}
const PZ = piezas();
function dSeg(s, x, y, z, o) {
  const ax = x - s.A[0], ay = y - s.A[1], az = z - s.A[2], t = cl((ax * s.D[0] + ay * s.D[1] + az * s.D[2]) / s.L2), qx = ax - s.D[0] * t, qy = ay - s.D[1] * t, qz = az - s.D[2] * t; let r = s.r1 + (s.r2 - s.r1) * t;
  if (o) { o.t = t; o.r = r; o.h = (qx * s.d[0] + qy * s.d[1] + qz * s.d[2]) / r; }
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - r;
}
const caja = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
const cuerpo = (x, y, z) => Math.min(caja(x, y, z, 0, 0, 0, CX + 0.3, CY + 0.3, CZ + 0.3, 5), caja(x, y, z, 0, 2, -21, 9.5, 31, 5.5, 2));
function mano(x, y, z) {
  let P = 1e3, U = 1e3, T = 1e3;
  for (const s of PZ) { const d = dSeg(s, x, y, z); if (s.g === 0) P = smin(P, d, 11); else if (s.g === 1) T = smin(T, d, 3); }
  for (let g = 2; g < 6; g++) { let F = 1e3; for (const s of PZ) if (s.g === g) F = smin(F, dSeg(s, x, y, z), 3); U = smin(U, F, 1.2); }
  let D = smin(smin(P, U, 7), T, 9);
  // el guante no es liso: bolsas y pliegues del tejido, más en la muñeca
  const c = (x - W[0]) * UP[0] + (y - W[1]) * UP[1] + (z - W[2]) * UP[2], m = Math.exp(-(((c - 2) / 26) ** 2));
  D += 0.35 * Math.sin(x * 0.21 + 1.3 * Math.sin(y * 0.13)) * Math.sin(z * 0.19 + y * 0.17 + 1) + 0.95 * m * Math.sin(c * 0.52 + 1.6 * Math.sin(x * 0.07 + z * 0.09) + 0.8);
  D += 0.5 * Math.exp(-(((c - 9.5) / 1.6) ** 2)) - 0.9 * Math.exp(-(((c + 6) / 11) ** 2));           // la correa de la muñeca aprieta
  return -smin(-D, cuerpo(x, y, z), 0.8);
}
function redes(F, mn, mxx, h) {                                                                     // «surface nets»: un vértice por celda cortada
  const nx = Math.ceil((mxx[0] - mn[0]) / h) + 1, ny = Math.ceil((mxx[1] - mn[1]) / h) + 1, nz = Math.ceil((mxx[2] - mn[2]) / h) + 1, a = nx * ny, V = new Float32Array(a * nz);
  // bloques de 4: si en el centro del bloque se está lejos de la superficie, no se evalúa por dentro
  const B = 4, diag = h * B * 0.9; for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    const c = F(mn[0] + (I + 1.5) * h, mn[1] + (J + 1.5) * h, mn[2] + (K + 1.5) * h), lejos = Math.abs(c) > diag + 2.5;
    for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) V[i + j * nx + k * a] = lejos ? c : F(mn[0] + i * h, mn[1] + j * h, mn[2] + k * h);
  }
  const cel = new Int32Array(a * nz).fill(-1), P = [], I = [], off = [0, 1, nx, nx + 1, a, a + 1, a + nx, a + nx + 1], ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n = i + j * nx + k * a; let m = 0; for (let c = 0; c < 8; c++) if (V[n + off[c]] < 0) m |= 1 << c; if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, q = 0; for (const [u, v] of ed) { const A = V[n + off[u]], C = V[n + off[v]]; if ((A < 0) === (C < 0)) continue; const t = A / (A - C); X += mx(u & 1, v & 1, t); Y += mx((u >> 1) & 1, (v >> 1) & 1, t); Z += mx(u >> 2, v >> 2, t); q++; }
    cel[n] = P.length / 3; P.push(mn[0] + (i + X / q) * h, mn[1] + (j + Y / q) * h, mn[2] + (k + Z / q) * h);
  }
  const quad = (p, q, r, s, f) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; f ? I.push(p, r, q, p, s, r) : I.push(p, q, r, p, r, s); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const n = i + j * nx + k * a, s = V[n] < 0; if (s !== V[n + 1] < 0) quad(cel[n - nx - a], cel[n - a], cel[n], cel[n - nx], !s); if (s !== V[n + nx] < 0) quad(cel[n - 1 - a], cel[n - a], cel[n], cel[n - 1], s); if (s !== V[n + a] < 0) quad(cel[n - 1 - nx], cel[n - nx], cel[n], cel[n - 1], !s);
  }
  return { P, I };
}
const MALLAS = {};
function mallaMano(paso) {
  if (MALLAS[paso]) return MALLAS[paso];
  const { P, I } = redes(mano, [-86, -134, -88], [58, 66, 46], paso), n = P.length / 3, pos = new Float32Array(P), N = new Float32Array(3 * n), A = new Float32Array(4 * n), O = new Float32Array(n), WT = [], o = {}, e = 0.35;
  for (let i = 0; i < n; i++) {
    let x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2], g;
    for (let it = 0; it < 2; it++) { const d = mano(x, y, z); g = nor([mano(x + e, y, z) - mano(x - e, y, z), mano(x, y + e, z) - mano(x, y - e, z), mano(x, y, z + e) - mano(x, y, z - e)]); if (it === 0) { const k = cl(d, -paso, paso); x -= g[0] * k; y -= g[1] * k; z -= g[2] * k; } }
    pos.set([x, y, z], 3 * i); N.set(g, 3 * i);
    // oclusión: cuánto espacio libre hay siguiendo la normal (mano + emisora)
    let ao = 0; for (const [d, w] of [[2, 0.3], [5, 0.3], [11, 0.25], [20, 0.2]]) { const X = x + g[0] * d, Y = y + g[1] * d, Z = z + g[2] * d; ao += w * cl(1 - Math.min(mano(X, Y, Z), cuerpo(X, Y, Z)) / d); } O[i] = 1 - 0.95 * ao;
    // de qué pieza es: mezcla suave de cuero (s, mm: > 0 cuero), distancia a la yema, dorso y huesos del pulgar
    let dm = 1e9; const ds = PZ.map(s => { const d = dSeg(s, x, y, z); dm = Math.min(dm, d); return d; }); let sw = 0, s_ = 0, l_ = 0, h_ = 0, cc = 0; const w3 = [0, 0, 0];
    PZ.forEach((s, j) => { const w = Math.exp(-(ds[j] - dm) / 2.6); if (w < 4e-3) return; dSeg(s, x, y, z, o); const l = s.l0 + (s.l1 - s.l0) * o.t; let L = (-0.22 - o.h) * o.r; if (s.g > 0) L = s.g === 1 ? Math.max(L, 15.5 - l - (o.t >= 1 ? 6 : 0)) : L; if (s.g === 0 && s.l0 > 200) L = -9; sw += w; s_ += w * cl(L, -14, 14); l_ += w * l; h_ += w * o.h; if (s.hueso >= 0) w3[s.hueso] += w; });
    cc = dot(sub([x, y, z], W), UP); A.set([s_ / sw, l_ / sw + (w3[1] + w3[2] > 0.5 * sw || l_ / sw > 45 ? 0 : 14 * sm(20, 0, l_ / sw)), h_ / sw, cc], 4 * i);
    const k = (w3[0] + w3[1] + w3[2]) / sw; if (k > 4e-3) { const b0 = w3[0] / sw * sm(0, 45, cc); WT.push(i, b0, w3[1] / sw, w3[2] / sw); }
  }
  // fuera lo que no se verá nunca: lo que está pegado a la emisora y la tapa del puño
  const J = []; for (let i = 0; i < I.length; i += 3) { let v = 0; for (let k = 0; k < 3; k++) { const q = 3 * I[i + k]; const X = pos[q], Y = pos[q + 1], Z = pos[q + 2], tapado = Math.abs(X) < CX - 4 && Math.abs(Y) < CY - 5 && Math.abs(Z) < CZ + 1; if (!tapado && A[4 * I[i + k] + 3] > -70) v = 1; } if (v) J.push(I[i], I[i + 1], I[i + 2]); }
  I.length = 0; for (const v of J) I.push(v);
  return (MALLAS[paso] = { pos, N, A, O, I: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), WT });
}

// ------------------------------------------------------------------ SHADER común: relieve y color por posición propia (mm), sombra del pulgar y reflejo del piloto
const COMUN = /* glsl */`
  varying vec3 vR, vNr, vL, vNl; varying vec4 vA; varying float vO; uniform vec3 uSol, uLedC, uLedP; uniform vec4 uC[4], uD[4]; uniform float uBoton;
  float h3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  vec3 relieve(vec3 n, vec3 p, float hx, float hy) { vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 g = sign(d) * (hx * r1 + hy * r2); return normalize(abs(d) * n - g); }
  float dSegm(vec3 p, vec4 a, vec4 b) { vec3 d = b.xyz - a.xyz, q = p - a.xyz; float t = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * t) - mix(a.w, b.w, t); }
  // sombra de una cápsula sobre p, hacia el sol: distancia del rayo al segmento
  float dRayo(vec3 p, vec3 s, vec4 a, vec4 b, out float lejos) { vec3 d = b.xyz - a.xyz, w = p - a.xyz; float B = dot(s, d), C = dot(d, d), D = dot(s, w), E = dot(d, w), den = max(C - B * B, 1e-3), t = clamp((E - B * D) / den, 0.0, 1.0); lejos = max(0.0, B * t - D); return length(w + s * lejos - d * t) - mix(a.w, b.w, t); }
  float sombraPulgar(vec3 p) { float k = 1.0; for (int i = 0; i < 4; i++) { float f; float d = dRayo(p, uSol, uC[i], uD[i], f); k = min(k, smoothstep(-0.25 - 0.02 * f, 0.35 + 0.03 * f, d)); } return k; }
  float oclu(vec3 p, vec3 n) { float k = 1.0; for (int i = 0; i < 4; i++) { float d = dSegm(p + n * 3.0, uC[i], uD[i]); k *= mix(0.42, 1.0, smoothstep(-3.0, 11.0, d)); } return k; }
`;
const VERT = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vR, vNr, vL, vNl; varying vec4 vA; varying float vO;\n#ifdef MANO\nattribute vec3 aR, aNr; attribute vec4 aA; attribute float aO;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position * 1000.0; vNl = normal;\n#ifdef MANO\n vR = aR; vNr = aNr; vA = aA; vO = aO;\n#else\n vR = vL; vNr = normal; vA = vec4(0.0); vO = 1.0;\n#endif');
// plásticos y gomas: k = { grano (mm de relieve), pelo (tamaño), raspa (cantos raspados), polvo }. El relieve sale de h(p) en tres puntos vecinos (no de dFdx(h), que pinta cuadros de 2 × 2)
const H_PL = /* glsl */`
  vec4 gotas(vec2 u) { u /= 7.0; vec2 c = floor(u); float r3 = h3(vec3(c, 11.0)); if (r3 < 0.86) return vec4(0.0); vec2 d = (u - c - 0.3 - 0.4 * vec2(h3(vec3(c, 3.0)), h3(vec3(c, 7.0)))) * 7.0; d.y *= 0.82 + 0.1 * d.y; float R0 = 0.55 + 1.05 * fract(r3 * 9.7), q = length(d) / R0; return vec4(q < 1.0 ? sqrt(1.0 - q * q * 0.97) * R0 * 0.42 : 0.0, 1.0 - smoothstep(0.86, 1.0, q), d / R0); }
  float arana(vec3 r, vec3 an) { float a = n3(vec3(r.y * 0.42 + r.z * 1.5, r.z * 0.10 - r.y * 0.045, r.x * 0.2)); return smoothstep(0.865, 0.90, a) * smoothstep(0.55, 0.75, n3(r * 0.08 + 4.0)) * step(0.9, max(an.x, an.z)); }
  float altura(vec3 r, vec3 an) { float h = (n3(r * PELO) - 0.5) * GRANO; if (POLVO > 0.0 && max(an.x, an.z) > 0.9) { vec4 g = gotas(an.x > an.z ? r.zy : r.xy); if (g.y > 0.0) h = g.x; } return h; }
`;
const PLASTICO = /* glsl */`
  vec3 an = abs(normalize(vNr)); float canto = 1.0 - smoothstep(0.72, 0.97, max(an.x, max(an.y, an.z)));
  float g2 = n3(vR * 0.42), g3 = n3(vR * vec3(0.06, 0.035, 0.06) + 4.0);
  float ray = RASPA * smoothstep(0.15, 0.9, canto) * smoothstep(0.40, 0.85, n3(vR * 0.16 + 60.0) * 0.6 + g2 * 0.45), ara = RASPA * arana(vR, an);
  float pol = (smoothstep(0.35, 0.9, g3) * 0.5 + 0.35 * max(vNl.y, 0.0) + 0.5 * smoothstep(6.0, 0.0, vL.y + 64.0)) * POLVO;                     // polvo: arriba y en los bajos
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.168, 0.165), max(ray * 0.8, ara * 0.45)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.29, 0.235), clamp(pol, 0.0, 1.0) * 0.17);
  float relH = altura(vR, an), hA = -0.045 * ara, rHx = altura(vR + dFdx(vR), an) - relH + dFdx(hA), rHy = altura(vR + dFdy(vR), an) - relH + dFdy(hA);
  vec4 gt = max(an.x, an.z) > 0.9 && POLVO > 0.0 ? gotas(an.x > an.z ? vR.zy : vR.xy) : vec4(0.0); float gota = gt.y; diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.3 * gota), vec3(0.9), 0.9 * gota * (1.0 - smoothstep(0.16, 0.30, length(gt.zw - vec2(0.12, 0.42)))));
`;
const H_MA = /* glsl */`
  #define PUNO(c) (1.0 - smoothstep(2.3, 2.6, c))
  #define CORREA(c) (smoothstep(2.6, 2.9, c) * (1.0 - smoothstep(16.1, 16.4, c)))
  float rB, rP, rQ, rG;                                                                                                                      // ruidos anchos: se calculan una vez por píxel
  float borde(vec3 r, vec4 a) { return a.x + rB; }
  float puntadas(vec3 r, float s, float ini) { float ar = (r.x + r.y * 1.13 + r.z * 1.27); return smoothstep(0.20, 0.34, abs(fract(ar / 3.1) - 0.5)) * max(1.0 - smoothstep(0.20, 0.45, abs(s - ini)), 1.0 - smoothstep(0.20, 0.45, abs(s - ini - 1.9))); }
  vec2 suv(vec3 r) { vec3 an = abs(normalize(vNr)); return an.x > an.y && an.x > an.z ? r.zy : an.z > an.y ? r.xy : r.xz; }
  float junta(vec4 a) { return a.y < 16.0 ? (a.z - 0.42) * 9.0 : 9.0; }                                                                       // la costura del «uñero»: parte la puntera en dorso y yema
  float pliegue(vec3 r, vec4 a) { float jo = exp(-pow((a.y - 26.0) / 6.0, 2.0)) + 0.8 * exp(-pow((a.y - 60.0) / 8.0, 2.0)); return jo * pow(max(0.0, sin((a.y + rP + 2.0 * a.z) * 1.25)), 4.0) * rQ; }
  float altura(vec3 r, vec4 a) {
    float s = borde(r, a), c = a.w; vec2 u = suv(r); float w = length(fwidth(vR)), fi = 1.0 - smoothstep(0.30, 0.75, w), pu = PUNO(c), co = CORREA(c), libre = (1.0 - pu) * (1.0 - co), cue = smoothstep(-0.18, 0.18, s) * libre, j = junta(a);
    float tr = sin(u.x * 3.9 + u.y * 1.1) * sin(u.y * 3.9 - u.x * 1.1) * fi, rip = max(smoothstep(0.93, 1.0, cos(u.x * 0.9)), smoothstep(0.93, 1.0, cos(u.y * 0.9)));
    float hT = 0.07 * tr + 0.045 * rip, hC = cue > 0.0 ? 0.15 * (n3(r * 1.35) - 0.5) * fi : 0.0, hP = 0.26 * abs(sin(u.x * 1.25 + 0.3 * sin(u.y * 1.9))), h = mix(mix(hT, hP, pu), hC, cue);
    h -= (0.42 * pliegue(r, a) + 0.30 * pow(1.0 - abs(2.0 * n3(vec3(r.x * 0.06, r.y * 0.19 - r.z * 0.05, r.z * 0.07) + 13.0) - 1.0), 4.0)) * (1.0 - co);
    h += libre * (0.5 * smoothstep(-0.6, 0.4, s) - 0.6 * exp(-pow((s + 0.6) / 0.42, 2.0)) + cue * (0.35 * smoothstep(-0.3, 0.5, j) - 0.4 * exp(-pow((j + 0.45) / 0.4, 2.0))) + 0.26 * puntadas(r, s, 1.5) + 0.2 * cue * puntadas(r, j, 1.3));
    return mix(h, 0.9 + 0.05 * tr, co);
  }
`;
const GUANTE = /* glsl */`
  float g1 = n3(vR * 0.16), g2 = n3(vR * 0.55 + 3.0); rB = 0.7 * (n3(vR * 0.22) - 0.5); rP = 3.6 * g1; rQ = smoothstep(0.25, 0.6, n3(vR * 0.13 + 40.0) + 0.12);
  float s = borde(vR, vA), l = vA.y, c = vA.w; vec2 u = suv(vR); float fino = 1.0 - smoothstep(0.30, 0.75, length(fwidth(vR)));
  float puno = PUNO(c), correa = CORREA(c), libre = (1.0 - puno) * (1.0 - correa), cue = smoothstep(-0.18, 0.18, s) * libre, banda = smoothstep(4.8, 5.1, c) * (1.0 - smoothstep(13.9, 14.2, c)), j = junta(vA);
  float relH = altura(vR, vA), rHx = altura(vR + dFdx(vR), vA + dFdx(vA)) - relH, rHy = altura(vR + dFdy(vR), vA + dFdy(vA)) - relH, hA = 0.2 * g2 * cue; rHx += dFdx(hA); rHy += dFdy(hA);
  float tr = sin(u.x * 3.9 + u.y * 1.1) * sin(u.y * 3.9 - u.x * 1.1), rip = max(smoothstep(0.93, 1.0, cos(u.x * 0.9)), smoothstep(0.93, 1.0, cos(u.y * 0.9)));
  vec3 tela = vec3(0.46, 0.325, 0.155) * (0.90 + 0.10 * tr * fino) * (1.0 + 0.07 * rip) * (0.86 + 0.28 * g1), piel = vec3(0.088, 0.086, 0.085) * (0.90 + 0.2 * g2);
  piel = mix(piel, vec3(0.20, 0.188, 0.172), 0.5 * smoothstep(0.35, 0.85, g1) + 0.22 * smoothstep(10.0, -6.0, l));                              // roce en las yemas
  vec3 lana = vec3(0.045, 0.05, 0.062), col = mix(mix(tela, lana, puno), piel, cue);
  col = mix(col, vec3(0.05), correa); col = mix(col, vec3(0.55, 0.74, 0.08), correa * smoothstep(3.6, 3.9, c) * (1.0 - smoothstep(15.1, 15.4, c))); col = mix(col, vec3(0.50, 0.52, 0.54) * (0.90 + 0.10 * sin(u.x * 3.0) * sin(u.y * 3.0) * fino) * (0.82 + 0.3 * g1), banda);
  float suc = smoothstep(0.42, 0.8, n3(vR * 0.05 + 5.0) * 0.8 + g2 * 0.24), hol = smoothstep(0.45, 0.85, n3(vR * 0.045 + 31.0)); col *= mix(1.0, 0.66, suc * 0.7); col = mix(col, vec3(0.07, 0.062, 0.055), 0.40 * hol * smoothstep(90.0, 10.0, l) * (1.0 - cue));
  col *= 1.0 - libre * (0.45 * exp(-pow((s + 0.6) / 0.6, 2.0)) + cue * 0.4 * exp(-pow((j + 0.45) / 0.5, 2.0))); col *= 1.0 - 0.30 * pliegue(vR, vA) * (1.0 - correa);
  col = mix(col, vec3(0.42, 0.37, 0.28), libre * 0.8 * max(puntadas(vR, s, 1.5), cue * puntadas(vR, j, 1.3)));
  diffuseColor.rgb = col; float gota = 0.0;
`;
function mat(THREE, U, tipo, o, k = {}) {
  const m = new THREE.MeshStandardMaterial(o); if (tipo === 'mano') m.defines = { ...m.defines, MANO: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = VERT(s.vertexShader);
    let f = s.fragmentShader; const n = x => (x ?? 0).toFixed(4), cab = tipo === 'mano' ? '' : `#define GRANO ${n(k.grano ?? 0.10)}\n#define PELO ${n(k.pelo ?? 1.5)}\n#define RASPA ${n(k.raspa ?? 1)}\n#define POLVO ${n(k.polvo ?? 1)}\n`;
    f = f.replace('#include <common>', '#include <common>\n' + cab + COMUN + (tipo === 'mano' ? H_MA : H_PL)).replace('#include <map_fragment>', '#include <map_fragment>\n' + (tipo === 'mano' ? GUANTE : PLASTICO) + (k.ptt ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.16, 0.005), uBoton);' : ''));
    f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (tipo === 'mano' ? 'roughnessFactor = mix(mix(0.93, 0.95, puno), 0.50 + 0.18 * g1, cue); roughnessFactor = mix(roughnessFactor, 0.34, banda);' : 'roughnessFactor = clamp(roughnessFactor + 0.2 * pol + 0.12 * ray - 0.12 * (g3 - 0.5), 0.05, 1.0); roughnessFactor = mix(roughnessFactor, 0.05, gota);'));
    f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = relieve(normal, -vViewPosition * 1000.0, rHx, rHy);');
    f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= solP;').replace(/^/, tipo === 'mano' ? 'float solP = mix(0.25, 1.0, smoothstep(0.18, 0.55, vO)); float ocP = vO;\n' : 'float solP = sombraPulgar(vL + vNl * 0.2); float ocP = oclu(vL, vNl);\n'));
    f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= ocP; reflectedLight.indirectSpecular *= ocP; reflectedLight.directDiffuse *= mix(0.75, 1.0, ocP);');
    f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec3 d = uLedP - vL; float q = dot(d, d), w = max(0.0, dot(normalize(vNl), normalize(d)) * 0.8 + 0.2); totalEmissiveRadiance += uLedC * (diffuseColor.rgb * 0.9 + 0.05) * w * 26.0 / (q + 14.0); }' + (k.ptt ? ' totalEmissiveRadiance += vec3(1.0, 0.14, 0.0) * 0.4 * uBoton;' : ''));
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'emisora' + tipo + JSON.stringify(k); return m;
}

export async function makeEmisora(THREE, R, { renderer, E, detalle = 1 } = {}) {
  const t0 = performance.now(), G = new THREE.Group(), fino = detalle > 0, MM = 0.001, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const U = { uSol: { value: V(-0.67, 0.74, 0.03) }, uLedC: { value: new THREE.Color(0, 0, 0) }, uLedP: { value: V(...LED) }, uC: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uD: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uBoton: { value: 0 } };
  const ani = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const MP = {
    pc: mat(THREE, U, 'pl', { color: 0x1e2023, roughness: 0.42 }, { grano: 0.045, pelo: 1.3 }), goma: mat(THREE, U, 'pl', { color: 0x2e3033, roughness: 0.62 }, { grano: 0.055, pelo: 1.0, raspa: 0.7 }),
    ptt: mat(THREE, U, 'pl', { color: 0x606469, roughness: 0.6 }, { grano: 0.05, pelo: 1.2, raspa: 0.6, polvo: 0.6, ptt: 1 }), teclas: mat(THREE, U, 'pl', { color: 0x565a5f, roughness: 0.6 }, { grano: 0.05, pelo: 1.2, raspa: 0.6, polvo: 0.6 }), metal: mat(THREE, U, 'pl', { color: 0xa7a9ab, roughness: 0.34, metalness: 1 }, { grano: 0.02, raspa: 0.3 }),
    antena: mat(THREE, U, 'pl', { color: 0x222427, roughness: 0.6 }, { grano: 0.05, pelo: 1.1, raspa: 0, polvo: 0.5 }), mando: mat(THREE, U, 'pl', { color: 0x232528, roughness: 0.5 }, { grano: 0.03, pelo: 1.2, raspa: 0, polvo: 0.4 }),
    naranja: mat(THREE, U, 'pl', { color: 0xf0560a, roughness: 0.5 }, { grano: 0.04, raspa: 0.4, polvo: 0.7 }), blanco: mat(THREE, U, 'pl', { color: 0xe8e6df, roughness: 0.55 }, { grano: 0.02, raspa: 0.2 }), hueco: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 }),
  };
  const GEO = {}, pon = (k, g) => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); (GEO[k] ||= []).push(g); return g; };
  // rectángulo redondeado (centro, ancho, alto, radio)
  const rr = (C, x, y, w, h, r) => { const X = x - w / 2, Y = y - h / 2; C.moveTo(X + r, Y); C.lineTo(X + w - r, Y); C.absarc(X + w - r, Y + r, r, -Math.PI / 2, 0); C.lineTo(X + w, Y + h - r); C.absarc(X + w - r, Y + h - r, r, 0, Math.PI / 2); C.lineTo(X + r, Y + h); C.absarc(X + r, Y + h - r, r, Math.PI / 2, Math.PI); C.lineTo(X, Y + r); C.absarc(X + r, Y + r, r, Math.PI, 1.5 * Math.PI); return C; };
  const SG = fino ? 4 : 2, BS = fino ? 3 : 1;
  const extr = (forma, prof, bisel) => { const g = new THREE.ExtrudeGeometry(forma, { depth: Math.max(0.01, prof - 2 * bisel), bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: BS, curveSegments: SG, steps: 1 }); g.translate(0, 0, bisel); return fino ? toCreasedNormals(g, 0.7) : g; };
  const alCanto = (g, x0) => g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(-x0, 0, 0));      // (u, v, w) → (z, y, −x): sobre el canto del PTT, desde x = −x0
  const arriba = (g, y0) => g.applyMatrix4(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)).setPosition(0, y0, 0));         // (u, v, w) → (x, −z, y)
  const sh = (...a) => rr(new THREE.Shape(), ...a), ho = (...a) => rr(new THREE.Path(), ...a);
  // ---- el cuerpo: chasis delante, batería detrás, con su junta; cantoneras de goma arriba y abajo
  pon('pc', extr(sh(0, 0, 58, 128, 7), 24.6, 2.6)).translate(0, 0, -6.6);
  pon('pc', extr(sh(0, -12.5, 57, 104, 6), 10.8, 2.4)).translate(0, 0, -18);
  pon('hueco', extr(sh(0, -6, 55, 112, 5), 6, 0)).translate(0, 0, -9);
  pon('goma', extr(sh(0, 58, 60, 14, 5.5), 26.4, 2.4)).translate(0, 0, -7.4); pon('goma', extr(sh(0, -57.5, 60, 15, 5.5), 26.2, 2.4)).translate(0, 0, -7.4);
  pon('pc', extr(sh(0, 53.5, 56, 23, 6), 9.4, 2.2)).translate(0, 0, -17.4);
  if (fino) for (const y of [-26, -30, -34, -38, -42]) pon('goma', extr(sh(-14.3, y, 0.01 + 57 - 28.4, 1.9, 0.9), 1.6, 0.6)).rotateY(-Math.PI / 2).translate(-27.9, 0, -28);   // agarre de la batería
  // ---- el panel del PTT: goma con su cerco, el botón y los dos pequeños debajo
  { const p = sh(BOT.z, 7.5, 23.6, 84, 6.5); p.holes.push(ho(BOT.z, BOT.y, BOT.w + 1.3, BOT.h + 1.3, 5.6), ho(BOT.z, -16.4, 12.4, 9.6, 3.6), ho(BOT.z, -28, 12.4, 9.6, 3.6)); pon('goma', alCanto(extr(p, PANEL - 27.6, 1.1), 27.6)); pon('hueco', alCanto(extr(sh(BOT.z, 7.5, 21, 80, 5), 1.2, 0), 28.2)); }
  { const cerco = sh(BOT.z, BOT.y, BOT.w + 4.6, BOT.h + 4.6, 7); cerco.holes.push(ho(BOT.z, BOT.y, BOT.w + 1.1, BOT.h + 1.1, 5.5)); pon('goma', alCanto(extr(cerco, PANEL + 1.0 - 29, 0.7), 29)); }
  const boton = new THREE.Group(); G.add(boton);
  { const L = [alCanto(extr(sh(BOT.z, BOT.y, BOT.w, BOT.h, 5), BOT.sale - 28.4, 1.5), 28.4)];
    if (fino) { for (let i = -5; i <= 5; i++) { const y = BOT.y + i * 3.9, w = BOT.w - (Math.abs(i) === 5 ? 6.4 : 4.2); L.push(alCanto(extr(sh(BOT.z, y, w, 1.75, 0.87), 1.5, 0.55), BOT.sale - 0.65)); } }
    const g = mergeGeometries(L.map(q => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); return q; })); g.scale(MM, MM, MM); const m = new THREE.Mesh(g, MP.ptt); m.castShadow = m.receiveShadow = true; m.renderOrder = -3.5; boton.add(m); }
  for (const [i, y] of [-16.4, -28].entries()) { pon('teclas', alCanto(extr(sh(BOT.z, y, 11.2, 8.4, 3.2), 4.4, 1.2), 28.4)); if (fino) pon('blanco', alCanto(extr(i ? sh(BOT.z, y, 4.4, 1.1, 0.5) : (() => { const s = new THREE.Shape(); s.absarc(BOT.z, y, 2, 0, 7); s.holes.push(new THREE.Path().absarc(BOT.z, y, 1.15, 0, 7)); return s; })(), 0.35, 0), 32.7)); }
  // ---- tornillos del canto
  const cil = (r1, r2, h, n) => new THREE.CylinderGeometry(r1, r2, h, n), S1 = fino ? 28 : 8;
  if (fino) for (const [y, z] of [[58.5, 12.5], [-59, 12.5], [-59, -1.5], [58.5, -1.5]]) { pon('hueco', cil(2.5, 2.5, 0.5, 20).rotateZ(Math.PI / 2).translate(-29.95, y, z)); pon('metal', toCreasedNormals(cil(1.6, 2.1, 0.8, 20), 0.5).rotateZ(Math.PI / 2).translate(-30.1, y, z)); pon('hueco', cil(0.85, 0.85, 0.3, 6).rotateZ(Math.PI / 2).translate(-30.5, y, z)); }
  // ---- arriba: mandos, piloto, emergencia, antena
  const torno = (pts, n = S1) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n); return fino ? toCreasedNormals(g, 0.6) : g; };
  const mando = (x, z, r, h, n) => { pon('goma', torno([[r + 1.4, 64], [r + 1.4, 66.4], [r + 0.7, 67], [0, 67]]).translate(x, 0, z)); const p = [[r, 67], [r, 67 + h - 1.6], [r - 0.5, 67 + h - 0.5], [r - 1.5, 67 + h], [0, 67 + h]]; pon('mando', torno(p).translate(x, 0, z)); if (fino) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; pon('mando', new RoundedBoxGeometry(1.3, h - 2.2, 1.3, 1, 0.45).translate(0, h / 2 - 0.6, 0.65).translate(0, 67.2, r - 0.55).rotateY(a).translate(x, 0, z)); } };
  mando(-11, -10.6, 5.7, 12, 14); mando(-11, 11.4, 5.5, 9.5, 12);
  pon('blanco', extr(sh(0, 0, 1.3, 7, 0.6), 0.5, 0)).translate(-1.6, 73.6, 6.05).rotateY(-Math.PI / 2 - 0.35).translate(-11, 0, -10.6);       // la raya blanca del volumen
  pon('naranja', torno([[4.8, 64], [4.8, 78.4], [4.2, 79.6], [3, 80.1], [0, 80.2]]).translate(4, 0, 0)); pon('goma', torno([[6.4, 64], [6.4, 67.6], [5.6, 68.4], [4.9, 68.4]]).translate(4, 0, 0));
  { const a = [[0, 64], [8.6, 64], [8.6, 68.5], [7.8, 69.6], [7.8, 74], [7.3, 74.6]]; if (fino) for (let i = 0; i < 5; i++) { const y = 75.4 + i * 2.6; a.push([7.3 - i * 0.12, y], [6.7 - i * 0.12, y + 0.5], [6.7 - i * 0.12, y + 1.3], [7.2 - i * 0.12, y + 1.9]); } a.push([6.5, 90], [5.5, 150], [5.3, 158], [4.6, 160.6], [2.6, 161.9], [0, 162]); pon('antena', torno(a, fino ? 28 : 8).translate(18, 0, 0)); }
  // el piloto: una barra translúcida en el borde de arriba, que se ve desde el canto y desde arriba
  pon('goma', extr(sh(0, 66.6, 13.5, 6, 2.2), 8, 0.9)).rotateY(-Math.PI / 2).translate(-20.6, 0, LED[2]);
  const mLed = new THREE.MeshPhysicalMaterial({ color: 0x4a4341, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x000000 }), gLed = extr(sh(0, 67.4, 9.6, 5.6, 2.3), 6.6, 1.5); gLed.rotateY(-Math.PI / 2).translate(-23.4, 0.6, LED[2]).scale(MM, MM, MM); const led = new THREE.Mesh(gLed, mLed); G.add(led);
  // ---- detrás: la pinza del cinturón (queda dentro de la palma)
  pon('metal', extr(sh(0, 2, 15, 52, 4), 1.4, 0.5)).translate(0, 0, -23.4); pon('goma', extr(sh(0, 24, 18, 12, 3), 5.6, 1)).translate(0, 0, -23.4);
  // ---- la cara del altavoz: pantalla, teclado, ranuras y micro (textura) con marcos en relieve
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ani; return t; };
  const cara = lienzo(fino ? 512 : 128, fino ? 1152 : 288, (g, w, h) => {
    const k = w / 512; g.scale(k, k); g.fillStyle = '#202225'; g.fillRect(0, 0, 512, 1152); const B = (x, y, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); };
    for (let i = 0; i < 9; i++) for (const [x, a] of [[70, 170], [272, 170]]) { B(x, 70 + i * 30, a, 13, 6, '#060607'); B(x, 82 + i * 30, a, 2, 1, '#3c3f43'); }
    B(300, 356, 10, 30, 5, '#050505'); B(56, 400, 400, 236, 18, '#0b0c0d'); B(74, 418, 364, 200, 8, '#b9c9a4'); g.fillStyle = '#18200f'; g.textAlign = 'left'; g.font = 'bold 44px Arial'; g.fillText('CANAL 1', 90, 516); g.font = 'bold 32px Arial'; g.fillText('BOMBEROS', 90, 566); g.textAlign = 'center'; g.fillRect(90, 432, 50, 20); g.fillRect(380, 432, 44, 20);
    const T = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']; for (let i = 0; i < 12; i++) { const x = 66 + (i % 3) * 132, y = 740 + Math.floor(i / 3) * 88; B(x, y, 116, 66, 20, '#0c0d0e'); B(x + 3, y + 2, 110, 56, 18, '#43474c'); g.fillStyle = '#eeece4'; g.font = 'bold 40px Arial'; g.fillText(T[i], x + 58, y + 45); }
    for (let i = 0; i < 3; i++) { B(74 + i * 126, 662, 110, 46, 14, '#0c0d0e'); B(77 + i * 126, 664, 104, 38, 12, i === 1 ? '#7e8184' : '#43474c'); }
  });
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(51 * MM, 114 * MM), new THREE.MeshStandardMaterial({ map: cara, roughness: 0.55 })); p.position.set(0, -2 * MM, 18.08 * MM); p.receiveShadow = true; G.add(p); }
  // ---- la etiqueta «B-12», pegada algo torcida en el canto, y los números del mando de canales
  const etiq = (w, h, f, tw) => { const t = lienzo(tw, Math.round(tw * h / w), f), g = new THREE.PlaneGeometry(w * MM, h * MM), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, transparent: false })); m.receiveShadow = true; G.add(m); return m; };
  { const m = etiq(19, 9.4, (g, w, h) => { const im = (x, y, s, a) => { g.fillStyle = `rgba(60,52,42,${a})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }; g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; g.font = `900 ${Math.round(h * 0.76)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B-12', w / 2, h * 0.54); for (let i = 0; i < 90; i++) im(rnd(i) * w, rnd(i + 200) * h, 1 + 7 * rnd(i + 400) ** 3, 0.05 + 0.2 * rnd(i + 600)); g.strokeStyle = 'rgba(70,60,48,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, fino ? 256 : 64); m.position.set(-30.15 * MM, -45.2 * MM, 3 * MM); m.rotation.set(0, -Math.PI / 2, 0); m.rotateZ(-0.035); }
  if (fino) { const t = lienzo(512, 64, (g, w, h) => { g.fillStyle = '#1c1e20'; g.fillRect(0, 0, w, h); g.fillStyle = '#efece4'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; for (let i = 0; i < 12; i++) g.fillText(String(i % 12 + 1), (i + 0.5) * w / 12, 48); }), m = new THREE.Mesh(new THREE.CylinderGeometry(7.05 * MM, 7.05 * MM, 2.6 * MM, 40, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.position.set(-11 * MM, 65.6 * MM, 11.4 * MM); m.rotation.y = 0.26; G.add(m); }
  let tris = 0; for (const [k, L] of Object.entries(GEO)) { const g = mergeGeometries(L); g.scale(MM, MM, MM); const m = new THREE.Mesh(g, MP[k]); m.renderOrder = { goma: -3, pc: -2 }[k] ?? 0; m.castShadow = k !== 'hueco' && k !== 'blanco'; m.receiveShadow = true; G.add(m); tris += g.attributes.position.count / 3; }

  // ================================================================ LA MANO
  const M = mallaMano(fino ? 2.1 : 4.4), gM = new THREE.BufferGeometry(), pos = new Float32Array(M.pos.length), nn = new Float32Array(M.N), Aat = (n, a, k) => gM.setAttribute(n, new THREE.BufferAttribute(a, k));
  for (let i = 0; i < pos.length; i++) pos[i] = M.pos[i] * MM;
  Aat('position', pos, 3); Aat('normal', nn, 3); Aat('aR', M.pos, 3); Aat('aNr', M.N, 3); Aat('aA', M.A, 4); Aat('aO', M.O, 1); gM.setIndex(new THREE.BufferAttribute(M.I, 1));
  const mM = mat(THREE, U, 'mano', { color: 0xffffff, roughness: 0.9 }), hand = new THREE.Mesh(gM, mM); hand.castShadow = hand.receiveShadow = true; hand.frustumCulled = false; hand.renderOrder = -4; G.add(hand); tris += M.I.length / 3;
  const v3 = a => V(...a), q = [0, 1, 2].map(() => new THREE.Quaternion()), a = V(0, 0, 0), b = V(0, 0, 0), nb = V(0, 0, 0), ns = V(0, 0, 0); let antes = null;
  function pulgar(k, hun) {
    const P = posePulgar(k), D = P.D, sup = BOT.sale - hun;
    for (let i = 0; i < 3; i++) q[i].setFromUnitVectors(v3(PM.D[i]), v3(D[i]));
    const O0 = PM.p.map(v3), O1 = P.p.map(v3), WT = M.WT;
    for (let j = 0; j < WT.length; j += 4) {
      const i = 3 * WT[j], x = M.pos[i], y = M.pos[i + 1], z = M.pos[i + 2], w0 = 1 - WT[j + 1] - WT[j + 2] - WT[j + 3]; a.set(x * w0, y * w0, z * w0); ns.set(M.N[i] * w0, M.N[i + 1] * w0, M.N[i + 2] * w0);
      for (let h = 0; h < 3; h++) { const w = WT[j + 1 + h]; if (w < 1e-4) continue; b.set(x, y, z).sub(O0[h]).applyQuaternion(q[h]).add(O1[h]); a.addScaledVector(b, w); nb.set(M.N[i], M.N[i + 1], M.N[i + 2]).applyQuaternion(q[h]); ns.addScaledVector(nb, w); }
      // la yema se aplasta contra lo que toca: botón, cerco o canto
      if (WT[j + 2] + WT[j + 3] > 0.3 && Math.abs(a.z) < 24) { const eb = Math.max(Math.abs(a.y - BOT.y) - BOT.h / 2, Math.abs(a.z - BOT.z) - BOT.w / 2), xs = eb < 0 ? sup + 0.1 : eb < 3 ? PANEL + 1.1 : mx(CX + 0.3, CX - 6, sm(16, 24, Math.abs(a.z))); if (a.x > -xs) a.x = -xs; }
      ns.normalize(); pos[i] = a.x * MM; pos[i + 1] = a.y * MM; pos[i + 2] = a.z * MM; nn[i] = ns.x; nn[i + 1] = ns.y; nn[i + 2] = ns.z;
    }
    gM.attributes.position.needsUpdate = gM.attributes.normal.needsUpdate = true;
    const p = P.p, C = U.uC.value, F = U.uD.value; [[p[1], RP[1], p[2], RP[2]], [p[2], RP[2], p[3], RP[3]], [p[0], RP[0], p[1], RP[1]], [W, 24, p[0], RP[0]]].forEach(([A, r1, B, r2], i) => { C[i].set(...A, r1); F[i].set(...B, r2); });
  }
  const ROJO = new THREE.Color(1.25, 0.0, 0.0), VERDE = new THREE.Color(0.03, 0.85, 0.12), NADA = new THREE.Color(0, 0, 0);
  function set({ dedo = 0, led: l = 0, boton: bo = 0 } = {}) {
    dedo = cl(dedo); const hun = BOT.hunde * sm(0.72, 1, dedo);
    if (antes !== dedo) { antes = dedo; pulgar(mx(0, 1, dedo), hun); boton.position.x = hun * MM; }
    const c = l === 1 ? ROJO : l === 2 ? VERDE : NADA; mLed.emissive.copy(c); mLed.emissiveIntensity = l ? 1.0 : 0; mLed.color.setHex(l === 1 ? 0x7a0300 : l === 2 ? 0x0f8a2a : 0x57504d); U.uLedC.value.copy(c); U.uBoton.value = bo;
  }
  // el sol, en el marco de la emisora (para la sombra del pulgar)
  const qi = new THREE.Quaternion(); if (E && E.dir) hand.onBeforeRender = () => { G.getWorldQuaternion(qi).invert(); U.uSol.value.copy(E.dir).applyQuaternion(qi).normalize(); };
  if (E && E.dir) for (const m of G.children) if (m !== hand && m.isMesh) { m.onBeforeRender = hand.onBeforeRender; break; }
  set({ dedo: 0, led: 0 });
  const Y = v3(UP), Z = V(0, 0, 1).addScaledVector(Y, -Y.z).normalize(), X = Y.clone().cross(Z);
  return { G, set, muneca: { p: W.map(x => x * MM), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)) }, ptt: [-BOT.sale * MM, BOT.y * MM, BOT.z * MM], antena: [0.018, 0.162, 0], altavoz: [0, 0.036, 0.018], coste: { ms: Math.round(performance.now() - t0), tris: Math.round(tris) } };
}
