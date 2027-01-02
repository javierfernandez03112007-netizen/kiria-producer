// copia literal de aligera y aligeraMalla de projects/bomberados_ptt/web/abajo_curiosos.js
export function aligera(p, T, M, W, nT) {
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

// una malla del kit (con o sin esqueleto) con menos triángulos: comparte los atributos y solo cambia el índice; los grupos de material invisible desaparecen
export function aligeraMalla(THREE, mesh, nT, peso = () => 1) {
  const g = mesh.geometry, X = g.attributes.position.array, ix = g.index.array, mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material], gs = Array.isArray(mesh.material) && g.groups.length ? g.groups : [{ start: 0, count: ix.length, materialIndex: 0 }], ids = new Map(), p = [], T = [], M = [], W = [], de = new Map();
  for (const gr of gs) { if (!mats[gr.materialIndex].visible) continue; for (let i = gr.start; i < gr.start + gr.count; i++) { const v = ix[i], key = Math.round(X[v * 3] * 2e4) + ',' + Math.round(X[v * 3 + 1] * 2e4) + ',' + Math.round(X[v * 3 + 2] * 2e4); let id = ids.get(key); if (id === undefined) { id = p.length / 3; ids.set(key, id); p.push(X[v * 3], X[v * 3 + 1], X[v * 3 + 2]); W.push(peso(X[v * 3], X[v * 3 + 1], X[v * 3 + 2])); } T.push(id); if ((i - gr.start) % 3 === 2) M.push(gr.materialIndex); const k2 = id * 16 + gr.materialIndex; if (!de.has(k2)) de.set(k2, v); } }
  if (M.length <= nT) return; const r = aligera(p, T, M, W, nT), q = new THREE.BufferGeometry(), por = new Map(); r.M.forEach((m, t) => { if (!por.has(m)) por.set(m, []); for (let j = 0; j < 3; j++) por.get(m).push(de.get(r.T[t * 3 + j] * 16 + m) ?? [...Array(16).keys()].map(k => de.get(r.T[t * 3 + j] * 16 + k)).find(x => x !== undefined)); });
  for (const c in g.attributes) q.setAttribute(c, g.attributes[c]); const I = []; for (const [m, L] of por) { q.addGroup(I.length, L.length, m); for (const v of L) I.push(v); } q.setIndex(I); if (!Array.isArray(mesh.material)) q.clearGroups(); q.boundingSphere = g.boundingSphere; mesh.geometry = q;
}
