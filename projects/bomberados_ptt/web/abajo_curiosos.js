// LOS CURIOSOS y los dos policías: personas del kit (R.curioso) horneadas en dos posturas y aligeradas (≈ 2.300 triángulos), todas en UNA malla. El movimiento (pasar de una postura a otra, mecerse,
// respirar) lo hace el sombreador con uT = S.reloj(t): cuestan una llamada de dibujo y nada de CPU. Van a 25 m o más del dron.
//   const Q = makeCuriosos(THREE, R, lista) → { mesh, uT }      lista: [{ x, z, y, yaw, tipo, seed, pose: [nombre, opciones, nombre, opciones], poli }]
import { cl, mx } from './estado.js';
const h1 = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// junta cada vértice con un vecino que ya existe (Garland y Heckbert): así valen sus pesos. Copiado de bomberados_piezas/web/vecinos.js
function aligera(p, T, M, W, nT) {
  const nV = p.length / 3, nF = T.length / 3, Q = new Float64Array(nV * 10), F = Array.from({ length: nV }, () => []), vivo = new Uint8Array(nF).fill(1), sello = new Int32Array(nV), borde = new Uint8Array(nV), E = new Map(); let n = 0;
  const pl = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z) || 1e-14; return [x / l, y / l, z / l, l]; };
  const mete = (v, a, b, c, w) => { const d = -(a * p[v * 3] + b * p[v * 3 + 1] + c * p[v * 3 + 2]), q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
  for (let f = 0; f < nF; f++) {
    const v = [T[f * 3], T[f * 3 + 1], T[f * 3 + 2]]; if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) { vivo[f] = 0; continue; } n++;
    const [x, y, z, l] = pl(...v); for (let i = 0; i < 3; i++) { mete(v[i], x, y, z, l * W[v[i]]); F[v[i]].push(f); const a = v[i], b = v[(i + 1) % 3], k = a < b ? a * nV + b : b * nV + a, e = E.get(k); if (e) e.push(f); else E.set(k, [f]); }
  }
  for (const [k, fs] of E) {                                       // los bordes (y donde el pelo toca la piel) no se comen: un plano de canto los sujeta
    if (fs.length === 2 && M[fs[0]] === M[fs[1]]) continue; const u = Math.floor(k / nV), v = k % nV, f = fs[0] * 3, [x, y, z] = pl(T[f], T[f + 1], T[f + 2]), ex = p[v * 3] - p[u * 3], ey = p[v * 3 + 1] - p[u * 3 + 1], ez = p[v * 3 + 2] - p[u * 3 + 2], a = ey * z - ez * y, b = ez * x - ex * z, c = ex * y - ey * x, l = Math.hypot(a, b, c) || 1e-14;
    borde[u] = borde[v] = 1; mete(u, a / l, b / l, c / l, l * l * 6); mete(v, a / l, b / l, c / l, l * l * 6);
  }
  const H = [], mete1 = e => { let i = H.length; H.push(e); while (i > 0) { const j = (i - 1) >> 1; if (H[j][0] <= e[0]) break; H[i] = H[j]; i = j; } H[i] = e; };
  const saca = () => { const r = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= H.length) break; if (j + 1 < H.length && H[j + 1][0] < H[j][0]) j++; if (H[j][0] >= e[0]) break; H[i] = H[j]; i = j; } H[i] = e; } return r; };
  const coste = (u, v) => { const a = u * 10, b = v * 10, x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], q = i => Q[a + i] + Q[b + i], d = (p[u * 3] - x) ** 2 + (p[u * 3 + 1] - y) ** 2 + (p[u * 3 + 2] - z) ** 2; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9) + d * 1e-7; };
  const echa = (u, v) => { if (!(borde[u] && !borde[v])) mete1([coste(u, v), u, v, sello[u], sello[v]]); }, tiene = (f, v) => T[f * 3] === v || T[f * 3 + 1] === v || T[f * 3 + 2] === v;
  for (const k of E.keys()) { const u = Math.floor(k / nV), v = k % nV; echa(u, v); echa(v, u); }
  const vec = v => { const s = new Set(); for (const f of F[v]) if (vivo[f]) for (let i = 0; i < 3; i++) { const w = T[f * 3 + i]; if (w !== v) s.add(w); } return s; };
  while (n > nT && H.length) {
    const [, u, v, su, sv] = saca(); if (sello[u] !== su || sello[v] !== sv) continue; const com = [], res = []; for (const f of F[u]) if (vivo[f]) (tiene(f, v) ? com : res).push(f);
    if (!com.length || com.length > 2 || (borde[u] && com.length === 2 && M[com[0]] === M[com[1]])) continue; const nu = vec(u); let c = 0; for (const w of vec(v)) if (nu.has(w)) c++; if (c !== com.length) continue;
    let ok = true; for (const f of res) { const a = T[f * 3], b = T[f * 3 + 1], d = T[f * 3 + 2], q = pl(a, b, d), r = pl(a === u ? v : a, b === u ? v : b, d === u ? v : d); if (r[3] < 1e-11 || q[0] * r[0] + q[1] * r[1] + q[2] * r[2] < 0.3) { ok = false; break; } } if (!ok) continue;
    for (const f of com) { vivo[f] = 0; n--; } for (const f of res) { for (let i = 0; i < 3; i++) if (T[f * 3 + i] === u) T[f * 3 + i] = v; F[v].push(f); } F[v] = F[v].filter(f => vivo[f]); F[u] = []; for (let i = 0; i < 10; i++) Q[v * 10 + i] += Q[u * 10 + i]; sello[u] = -1; sello[v]++;
    for (const w of vec(v)) { echa(v, w); echa(w, v); }
  }
  const t = [], m = []; for (let f = 0; f < nF; f++) if (vivo[f]) { t.push(T[f * 3], T[f * 3 + 1], T[f * 3 + 2]); m.push(M[f]); } return { T: t, M: m };
}

const ARR = [0xd8d4cc, 0x7a2e2e, 0x3d5a80, 0xc9b26a, 0x2f5a44, 0x222428, 0xb86a3a, 0x8fa6bd, 0xe6e4de, 0x6a3f5e, 0x46525e, 0xc4574a, 0xd8c7a8, 0x31577a], ABA = [0x2b3954, 0x1e2433, 0x5b5f66, 0x8a7a5e, 0x3f5470, 0x17181b, 0xa89a80], PEL = [0x2b1d12, 0x15110d, 0x4a3320, 0x8a6a40, 0x8c8a88, 0x3a2a1c], PI = [0xd0a184, 0xbd8468, 0xa06a50, 0xdab094, 0x8a5a40, 0xc6927a];
export function makeCuriosos(THREE, R, lista, nT = 2300) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), lin = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; }, MO = new Map();
  // un modelo aligerado por tipo de cuerpo: triángulos con su material (0 arriba, 1 abajo, 2 zapatos, 3 piel, 4 pelo)
  const modelo = tipo => { if (MO.has(tipo)) return MO.get(tipo); const P = R.curioso({ seed: { hombre: 3, mujer: 5, hombre_ancho: 8, hombre_alto: 13 }[tipo], cuerpo: tipo, manga: tipo === 'hombre_alto' ? 'larga' : 'corta', abrigo: false, arriba: 0xff0000, abajo: 0x00ff00, zapatos: 0x0000ff }), g = P.mesh.geometry, X = g.attributes.position.array, ix = g.index.array, mats = P.mesh.material, ids = new Map(), p = [], o = [], T = [], M = [], W = [];
    for (const gr of g.groups) { const m = mats[gr.materialIndex]; if (!m.visible) continue; const c = m.customProgramCacheKey(), q = /pelo/.test(c) ? 4 : /piel/.test(c) ? 3 : -1; const mi = q >= 0 ? q : m.color.r > 0.9 ? 0 : m.color.g > 0.9 ? 1 : 2; for (let i = gr.start; i < gr.start + gr.count; i++) { const v = ix[i], key = Math.round(X[v * 3] * 2e4) + ',' + Math.round(X[v * 3 + 1] * 2e4) + ',' + Math.round(X[v * 3 + 2] * 2e4); let id = ids.get(key); if (id === undefined) { id = p.length / 3; ids.set(key, id); p.push(X[v * 3], X[v * 3 + 1], X[v * 3 + 2]); o.push(v); W.push(X[v * 3 + 1] > 1.42 && Math.abs(X[v * 3]) < 0.13 ? 3 : 1); } T.push(id); if ((i - gr.start) % 3 === 2) M.push(mi); } }
    const r = aligera(p, T, M, W, nT), us = [...new Set(r.T)], nu = new Map(us.map((v, i) => [v, i])); const q = { P, v: us.map(v => o[v]), T: r.T.map(v => nu.get(v)), M: r.M, alt: P.info.H, mats }; MO.set(tipo, q); return q; };
  const A = [], B = [], NA = [], NB = [], C = [], F = [], I = [];
  const normales = (p, T) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(T); g.computeVertexNormals(); return g.attributes.normal.array; };
  lista.forEach((d, i) => {
    const m = modelo(d.tipo), { P } = m, s = d.seed ?? i, v = V(0, 0, 0), saca = (n, o) => { P.posar(n, { suelo: 0, ...o }); P.G.position.set(d.x, d.y, d.z); P.G.rotation.set(0, d.yaw + (o?.gira || 0), 0); P.G.updateMatrixWorld(true); P.mesh.skeleton.update(); const out = []; for (const q of m.v) { P.mesh.getVertexPosition(q, v); v.applyMatrix4(P.mesh.matrixWorld); out.push(v.x, v.y, v.z); } let mv = null; if (P.movil && P.movil.visible) { P.movil.updateMatrixWorld(true); mv = P.movil.matrixWorld.clone(); } return [out, mv]; };
    const [a, ma] = saca(d.pose[0], d.pose[1]), [b, mb] = saca(d.pose[2] ?? d.pose[0], d.pose[3] ?? d.pose[1]), na = normales(a, m.T), nb = normales(b, m.T), pal = d.poli ? [lin(0x1b2a44), lin(0x151d2e), lin(0x121212), lin(PI[Math.floor(h1(s + 4) * 6)]), lin(0x1c1712)] : [lin(ARR[Math.floor(h1(s + 1) * ARR.length)]), lin(ABA[Math.floor(h1(s + 2) * ABA.length)]), lin(h1(s + 3) > 0.5 ? 0xdedcd6 : 0x26262a), lin(PI[Math.floor(h1(s + 4) * 6)]), lin(PEL[Math.floor(h1(s + 5) * 6)])];
    // vértices sin compartir entre materiales, para que el color no se corra
    const id = new Map(), fase = h1(s + 9) * 50, X0 = P.mesh.geometry.attributes.position.array;
    for (let t = 0; t < m.M.length; t++) for (let j = 0; j < 3; j++) { const w = m.T[t * 3 + j], key = w * 8 + m.M[t]; let q = id.get(key); if (q === undefined) { q = A.length / 3; id.set(key, q); A.push(a[w * 3], a[w * 3 + 1], a[w * 3 + 2]); B.push(b[w * 3], b[w * 3 + 1], b[w * 3 + 2]); NA.push(na[w * 3], na[w * 3 + 1], na[w * 3 + 2]); NB.push(nb[w * 3], nb[w * 3 + 1], nb[w * 3 + 2]);
        const mt = m.M[t], yr = X0[m.v[w] * 3 + 1] / m.alt, xr = Math.abs(X0[m.v[w] * 3]); let c = pal[mt] || pal[0], so = 0.86 + 0.24 * h1(w * 1.7 + s); if (mt === 0 && d.poli && xr < 0.19 && yr > 0.60 && yr < 0.83) { c = lin(0xc6d81a); if (Math.abs(yr - 0.70) < 0.016) c = [0.62, 0.64, 0.64]; } if (mt === 0 && !d.poli && h1(s + 7) > 0.7) c = Math.floor(yr * 46) % 2 ? c : c.map(x => mx(x, 0.75, 0.75)); if (mt === 0) so *= 0.9 + 0.2 * h1(Math.floor(yr * 30) + Math.floor(xr * 14) * 9 + s); C.push(c[0] * so, c[1] * so, c[2] * so); F.push(fase, d.y, 0.8 + 0.5 * h1(s + 12)); }
      I.push(q); }
    const suelta = (g, ca, cb, col) => { const q0 = A.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let k = 0; k < p.count; k++) for (const [mm, X, N] of [[ca, A, NA], [cb, B, NB]]) { const u = V(p.getX(k), p.getY(k), p.getZ(k)).applyMatrix4(mm), w = V(n.getX(k), n.getY(k), n.getZ(k)).transformDirection(mm); X.push(u.x, u.y, u.z); N.push(w.x, w.y, w.z); } for (let k = 0; k < p.count; k++) { C.push(...col); F.push(fase, d.y, 1); } for (const k of g.index.array) I.push(q0 + k); };
    if (ma && mb) suelta(new THREE.BoxGeometry(0.078, 0.155, 0.012), ma, mb, [0.012, 0.013, 0.016]);
    if (d.poli) { const cab = (n, o) => { saca(n, o); return new THREE.Matrix4().compose(P.mesh.localToWorld(P._local('head').add(V(0, 0.115, 0.03))), P.G.quaternion.clone().multiply(P._qCuerpo('head')), V(1, 1, 1)); }, ha = cab(d.pose[0], d.pose[1]), hb = cab(d.pose[2], d.pose[3]); suelta(new THREE.CylinderGeometry(0.118, 0.105, 0.075, 16), ha, hb, lin(0x18243c)); suelta(new THREE.CylinderGeometry(0.106, 0.106, 0.018, 16).translate(0, -0.028, 0), ha, hb, [0.6, 0.6, 0.62]); suelta(new THREE.BoxGeometry(0.15, 0.010, 0.10).translate(0, -0.036, 0.125), ha, hb, [0.012, 0.014, 0.02]); }
  });
  const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', A, 3); f('normal', NA, 3); f('aB', B, 3); f('aNB', NB, 3); f('color', C, 3); f('aF', F, 3); g.setIndex(I); g.computeBoundingSphere();
  const uT = { value: 0 }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }), GL = '\nattribute vec3 aB, aNB, aF; uniform float uT; float kQ(){ float a=sin(uT*.62*aF.z+aF.x)+.7*sin(uT*1.37*aF.z+aF.x*2.3); return smoothstep(-.9,.9,a); }\nvec3 mece(vec3 p){ float h=max(p.y-aF.y,0.), w=sin(uT*.9*aF.z+aF.x*3.1)+.5*sin(uT*2.1+aF.x); p.x+=.020*h*w*step(.05,h); p.z+=.016*h*sin(uT*1.2*aF.z+aF.x*1.7)*step(.05,h); p.y+=.004*h*sin(uT*2.+aF.x); return p; }';
  m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + GL).replace('#include <beginnormal_vertex>', 'float kq=kQ(); vec3 objectNormal=normalize(mix(normal,aNB,kq));').replace('#include <begin_vertex>', 'vec3 transformed=mece(mix(position,aB,kq));'); }; m.customProgramCacheKey = () => 'abajo_curiosos';
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.name = 'curiosos'; return { mesh: o, uT, tri: I.length / 3 };
}
void cl;
