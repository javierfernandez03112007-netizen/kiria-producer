// LA MANO IZQUIERDA del bombero que silba, con su guante, apoyada de verdad en el lomo de la tubería: la palma encima, los dedos cayendo por el otro lado, el pulgar hacia el dron.
// Y LA DERECHA, con el pulgar metido por dentro del cinturón y los otros dedos cayendo por fuera: makeMano(THREE, { pose: 'cinto' }); su marco, el del cinturón: +X hacia su izquierda, +Y arriba, +Z hacia fuera, origen en la cara de fuera de la cinta.
//   const M = await makeMano(THREE, { E })  → { G, muneca: [x, y, z] (m) }     Marco: el del mundo, con el origen en SIT.MANO (el punto más alto de la tubería); +Z cruza la tubería, −X hacia el dron
// Copiada de la mano de projects/bomberados_ptt/web/emisora.js: superficie implícita (en milímetros) mallada una vez con «surface nets»; costuras, pespuntes, tejido y cuero, en el shader.
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), nor = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ------------------------------------------------------------------ medidas (mm). La tubería: eje en y = −RT, z = 0
const RT = 110; let W = [0, 27, -86], UP = nor([0.02, -0.24, 0.97]);
const enT = (x, a, r) => [x, (RT + r) * Math.cos(a) - RT, (RT + r) * Math.sin(a)];                 // un punto pegado a la tubería: x a lo largo, a: ángulo desde arriba, r: lo que sobresale
const dedo = (x0, x1, a0, L, r, alza = 0) => { let a = a0; const p = [enT(x0, a, r[0] + 1.5)]; L.forEach((l, i) => { a += l / (RT + r[i + 1]); p.push(enT(mx(x0, x1, (i + 1) / 3), a, r[i + 1] - 0.6 + alza * [7, 9, 5][i])); }); return { p, r }; };
let DEDOS = [dedo(-31, -42, 0.10, [43, 26, 21], [12.4, 11.3, 10.7, 10.2], 0.55), dedo(-9.5, -13, 0.15, [47, 29, 22], [12.8, 11.6, 10.9, 10.4]), dedo(12, 14, 0.11, [43, 27, 21.5], [12.3, 11.2, 10.6, 10.1]), dedo(31, 38, 0.02, [35, 21, 19], [11.4, 10.2, 9.7, 9.3], 0.3)];
const PU = [[-20, 22, -62], [-47, 17, -34], [-66, 13.5, -6], [-74, 10.0, 20]], RP = [18, 14.2, 12, 10.8];      // el pulgar, tumbado sobre el lomo, hacia el dron
function piezas() {                                                                                 // segmentos cónicos: { A, B, r1, r2, d: dorso, l0, l1: distancia a la yema (mm), g: grupo }
  const S = [], seg = (A, B, r1, r2, d, l0, l1, g) => { const D = sub(B, A), L2 = dot(D, D), u = nor(D); d = nor(add(d, u, -dot(d, u))); S.push({ A, D, L2, r1, r2, d, l0, l1, g }); }, fuera = p => nor([0, p[1] + RT, p[2]]);
  for (const [i, F] of DEDOS.entries()) {
    const [a, b, c, e] = F.p, [r0, r1, r2, r3] = F.r, l3 = len(sub(e, c)), l2 = l3 + len(sub(c, b)), l1 = l2 + len(sub(b, a));
    seg(add(W, [i * 9 - 13, 0, 4]), a, 18.5, r0 + 1.8, [0, 1, 0], l1 + 70, l1, 0);
    seg(a, b, r0, r1, fuera(b), l1, l2, 2 + i); seg(b, c, r1, r2, fuera(c), l2, l3, 2 + i); seg(c, e, r2, r3, fuera(e), l3, 0, 2 + i);
  }
  const l3 = len(sub(PU[3], PU[2])), l2 = l3 + len(sub(PU[2], PU[1])), dp = nor([-0.35, 0.93, 0]);
  seg(PU[0], PU[1], 19, RP[1], dp, 150, l2, 0); seg(PU[1], PU[2], RP[1], RP[2], dp, l2, l3, 1); seg(PU[2], PU[3], RP[2], RP[3], dp, l3, 0, 1);
  seg(add(W, UP, -64), add(W, UP, 2), 31, 25.5, [0, 1, 0], 260, 190, 0);
  seg(add(W, [20, -4, 10]), [27, 11, -18], 16, 14, [0, 1, 0], 190, 120, 0);                          // el canto de la mano
  return S;
}
let PZ = piezas(), CAJA = [[-98, -78, -166], [62, 66, 118]];
const smin2 = (a, b) => smin(a, b, 6); let enCinto = false;
function piezasCinto() {
  const d = nor([0.72, -0.69, 0]), e = nor([0.69, 0.72, 0]), S = [], K = [6, -13, 31]; W = add(add(K, d, -88), [0, 0, -5]); UP = nor([0.88, -0.44, 0.16]);
  const seg = (A, B, r1, r2, dd, l0, l1, g) => { const D = sub(B, A), L2 = dot(D, D), u = nor(D); dd = nor(add(dd, u, -dot(dd, u))); S.push({ A, D, L2, r1, r2, d: dd, l0, l1, g }); }, cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const F = [[31, 0, [43, 26, 21], [12.4, 11.3, 10.7, 10.2], 0.10], [10, 4, [47, 29, 22], [12.8, 11.6, 10.9, 10.4], 0], [-11, 1, [43, 27, 21.5], [12.3, 11.2, 10.6, 10.1], -0.08], [-31, -7, [35, 21, 19], [11.4, 10.2, 9.7, 9.3], -0.16]];
  DEDOS = F.map(([o, ad, L, r, ab], i) => { const a = add(add(K, e, o), d, ad); a[2] -= 0.006 * (o - 5) * (o - 5); const p = [a]; let q = a; for (const [j, cu] of [0.10, 0.72 + 0.06 * i, 1.35 + 0.08 * i].entries()) { const h = nor([0.40 + ab, -0.92, 0]), dir = [h[0] * Math.cos(cu), h[1] * Math.cos(cu), -Math.sin(cu)]; if (j === 0) dir[2] = 0.02; q = add(q, dir, L[j]); p.push(q); } return { p, r }; });
  for (const [i, D] of DEDOS.entries()) { const [a, b, c, f] = D.p, [r0, r1, r2, r3] = D.r, l3 = len(sub(f, c)), l2 = l3 + len(sub(c, b)), l1 = l2 + len(sub(b, a)), ej = nor([0.92, 0.40, 0]), fu = (p, q) => cru(nor(sub(q, p)), ej); seg(add(add(W, e, 13 - 9 * i), d, 4), a, 18.0, r0 + 1.8, [0, 0, 1], l1 + 70, l1, 0); seg(a, b, r0, r1, fu(a, b), l1, l2, 2 + i); seg(b, c, r1, r2, fu(b, c), l2, l3, 2 + i); seg(c, f, r2, r3, fu(c, f), l3, 0, 2 + i); }
  const T = [add(add(W, d, 26), e, 14), add(add(W, d, 50), e, 38), add(add(W, d, 62), e, 52), [38, 2, -24]]; T[0][2] = 22; T[1][2] = 13; T[2][2] = -5; const l3 = len(sub(T[3], T[2])), l2 = l3 + len(sub(T[2], T[1])), dp = nor([0.3, 0.8, 0.5]);
  seg(T[0], T[1], 18, 13.6, dp, 150, l2, 0); seg(T[1], T[2], 13.6, 12, dp, l2, l3, 1); seg(T[2], T[3], 12, 10.8, dp, l3, 0, 1);
  seg(add(W, UP, -64), add(W, UP, 2), 31, 25.5, [0, 0, 1], 260, 190, 0); seg(add(add(W, e, -13), d, 12), add(add(K, e, -29), d, -22), 16, 14, [0, 0, 1], 190, 120, 0);
  CAJA = [[-150, -112, -36], [92, 122, 78]]; return S;
}
function dSeg(s, x, y, z, o) {
  const ax = x - s.A[0], ay = y - s.A[1], az = z - s.A[2], t = cl((ax * s.D[0] + ay * s.D[1] + az * s.D[2]) / s.L2), qx = ax - s.D[0] * t, qy = ay - s.D[1] * t, qz = az - s.D[2] * t; let r = s.r1 + (s.r2 - s.r1) * t;
  if (o) { o.t = t; o.r = r; o.h = (qx * s.d[0] + qy * s.d[1] + qz * s.d[2]) / r; }
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - r;
}
const tubo = (x, y, z) => (enCinto ? smin2(z + 13, Math.max(z, Math.abs(y) - 26)) : Math.hypot(y + RT, z) - RT);              // el sólido en que se apoya: la tubería, o la chaqueta con su cinturón
function mano(x, y, z) {
  let P = 1e3, U = 1e3, T = 1e3;
  for (const s of PZ) { const d = dSeg(s, x, y, z); if (s.g === 0) P = smin(P, d, 13); else if (s.g === 1) T = smin(T, d, 3); }
  for (let g = 2; g < 6; g++) { let F = 1e3; for (const s of PZ) if (s.g === g) F = smin(F, dSeg(s, x, y, z), 3); U = smin(U, F, 1.2); }
  let D = smin(smin(P, U, 8), T, 10);
  const c = (x - W[0]) * UP[0] + (y - W[1]) * UP[1] + (z - W[2]) * UP[2], m = Math.exp(-(((c - 2) / 26) ** 2));                                 // bolsas y pliegues del guante, más en la muñeca y en los nudillos
  D += 0.40 * Math.sin(x * 0.21 + 1.3 * Math.sin(z * 0.13)) * Math.sin(y * 0.19 + z * 0.17 + 1) + 0.95 * m * Math.sin(c * 0.52 + 1.6 * Math.sin(x * 0.07 + y * 0.09) + 0.8);
  D += 0.5 * Math.exp(-(((c - 9.5) / 1.6) ** 2)) - 0.9 * Math.exp(-(((c + 6) / 11) ** 2));           // la correa de la muñeca aprieta
  for (const F of DEDOS) { const k = F.p[1], q = Math.hypot(x - k[0], y - k[1], z - k[2]); D -= 1.0 * Math.exp(-((q / 13) ** 2)); }                                             // los nudillos abultan
  return -smin(-D, tubo(x, y, z) - 0.2, 0.8);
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
function malla(paso) {
  const { P, I } = redes(mano, CAJA[0], CAJA[1], paso), n = P.length / 3, pos = new Float32Array(P), N = new Float32Array(3 * n), A = new Float32Array(4 * n), O = new Float32Array(n), o = {}, e = 0.35;
  for (let i = 0; i < n; i++) {
    let x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2], g;
    for (let it = 0; it < 2; it++) { const d = mano(x, y, z); g = nor([mano(x + e, y, z) - mano(x - e, y, z), mano(x, y + e, z) - mano(x, y - e, z), mano(x, y, z + e) - mano(x, y, z - e)]); if (it === 0) { const k = cl(d, -paso, paso); x -= g[0] * k; y -= g[1] * k; z -= g[2] * k; } }
    pos.set([x, y, z], 3 * i); N.set(g, 3 * i);
    let ao = 0; for (const [d, w] of [[2, 0.3], [5, 0.3], [11, 0.25], [20, 0.2]]) { const X = x + g[0] * d, Y = y + g[1] * d, Z = z + g[2] * d; ao += w * cl(1 - Math.min(mano(X, Y, Z), tubo(X, Y, Z)) / d); } O[i] = 1 - 0.95 * ao;      // oclusión: el espacio libre siguiendo la normal
    let dm = 1e9; const ds = PZ.map(s => { const d = dSeg(s, x, y, z); dm = Math.min(dm, d); return d; }); let sw = 0, s_ = 0, l_ = 0, h_ = 0, th = 0;                      // de qué pieza es: cuero (s > 0), distancia a la yema, dorso
    PZ.forEach((s, j) => { const w = Math.exp(-(ds[j] - dm) / 2.6); if (w < 4e-3) return; dSeg(s, x, y, z, o); const l = s.l0 + (s.l1 - s.l0) * o.t; let L = (-0.22 - o.h) * o.r; if (s.g > 0) L = s.g === 1 ? Math.max(L, 15.5 - l - (o.t >= 1 ? 6 : 0)) : Math.max(L, 9 - l); if (s.g === 0 && s.l0 > 200) L = -9; sw += w; s_ += w * cl(L, -14, 14); l_ += w * l; h_ += w * o.h; if (s.g === 1) th += w; });
    A.set([s_ / sw, l_ / sw + (th > 0.5 * sw || l_ / sw > 45 ? 0 : 14 * sm(20, 0, l_ / sw)), h_ / sw, dot(sub([x, y, z], W), UP)], 4 * i);
  }
  return { pos, N, A, O, I: n > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
// ------------------------------------------------------------------ el shader: relieve y color por posición propia (mm)
const COMUN = /* glsl */`
  varying vec3 vR, vNr, vL, vNl; varying vec4 vA; varying float vO; 
  float h3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  vec3 relieve(vec3 n, vec3 p, float hx, float hy) { vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 g = sign(d) * (hx * r1 + hy * r2); return normalize(abs(d) * n - g); }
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

export async function makeMano(THREE, { E, pose = 'tubo' } = {}) {
  if (pose === 'cinto') { enCinto = true; PZ = piezasCinto(); }
  const G = new THREE.Group(), M = malla(2.1), g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k)); G.name = 'heroe_mano';
  at('position', M.pos.map(v => v * 0.001), 3); at('normal', M.N, 3); at('aR', M.pos, 3); at('aA', M.A, 4); at('aO', M.O, 1); g.setIndex(new THREE.BufferAttribute(M.I, 1));
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR, vNr, vL, vNl; varying vec4 vA; varying float vO; attribute vec3 aR; attribute vec4 aA; attribute float aO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position * 1000.0; vNl = normal; vR = aR; vNr = normal; vA = aA; vO = aO;');
    let f = s.fragmentShader; f = f.replace('#include <common>', '#include <common>\n' + COMUN + H_MA).replace('#include <map_fragment>', '#include <map_fragment>\n' + GUANTE);
    f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.93, 0.95, puno), 0.50 + 0.18 * g1, cue); roughnessFactor = mix(roughnessFactor, 0.34, banda);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = relieve(normal, -vViewPosition * 1000.0, rHx, rHy);');
    f = f.replace('#include <lights_fragment_begin>', 'float solP = mix(0.25, 1.0, smoothstep(0.12, 0.45, vO)), ocP = vO;\n' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= solP;'));
    s.fragmentShader = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= ocP; reflectedLight.indirectSpecular *= ocP;');
  }; m.customProgramCacheKey = () => 'heroe_mano';
  const h = new THREE.Mesh(g, m); h.castShadow = h.receiveShadow = true; G.add(h);
  return { G, muneca: W.map(v => v * 0.001), tris: M.I.length / 3 };
}
