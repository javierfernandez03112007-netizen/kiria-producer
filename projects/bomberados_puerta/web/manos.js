// LAS MANOS y LA SONRISA del novato (genéricas: valen para cualquier P + CARA del kit).
//   const H = makeManos(THREE, C, P) → H.en(…) lleva la PALMA a un punto · H.palma · H.cierra · H.centro(s) (centro de la palma, en el cuerpo). P._mano y P.puño del kit tienen la derecha del revés: aquí las dos salen de los ejes de verdad (manoReposo).
//   Las capas son para C.pon: q.R = [[peso, H.en({ c, dir, pal, codo, puno, tope, hombro, indice })], …]   c: punto que toca la palma · dir: hacia dónde van los dedos · pal: hacia dónde mira la palma (todo en el CUERPO; pueden ser funciones de (P, s))
//   const sonrie = makeSonrisa(THREE, P, CARA) → sonrie(k): sube las comisuras y las mejillas (k < 0: las baja, «vaya…»). Es una forma más de la cara
import { cl, sm } from './base.js';
export function manoReposo(THREE, P, s) {
  const r = P.rest, V = (x, y, z) => new THREE.Vector3(x, y, z), h = r[`wrist.${s}`].h, k2 = r[`finger2-1.${s}`].h, k5 = r[`finger5-1.${s}`].h, k3 = r[`finger3-1.${s}`].h.clone().lerp(r[`finger4-1.${s}`].h, 0.5);
  const d = k3.clone().sub(h).normalize(), l = k2.clone().sub(k5); l.addScaledVector(d, -l.dot(d)).normalize(); const n = V(0, 0, 0).crossVectors(d, l).normalize();
  const yema = r[`finger3-3.${s}`].t.clone().sub(k3), th = r[`finger1-3.${s}`].t.clone().sub(k2); if (yema.dot(n) + th.dot(n) < 0) n.negate();          // la palma: el lado hacia el que ya se doblan los dedos y el pulgar
  const fa = r[`wrist.${s}`].h.clone().sub(r[`lowerarm02.${s}`].h).normalize(); return { h, d, l, n, fa, k: P.info.H / 1.79 };
}
export function makeManos(THREE, C, P) {
  const { V } = C, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, sg = s => (s === 'L' ? 1 : -1), M = { L: manoReposo(THREE, P, 'L'), R: manoReposo(THREE, P, 'R') }, cr = (a, b) => V(0, 0, 0).crossVectors(a, b), kH = P.info.H / 1.79, EJ = {}, OFF = {}, RI = {};
  for (const s of ['L', 'R']) {
    const m = M[s], n = m.n.clone().addScaledVector(m.d, -m.n.dot(m.d)).normalize(); m.n = n; OFF[s] = m.d.clone().multiplyScalar(0.078 * kH).addScaledVector(n, 0.024 * kH); RI[s] = new Q4().setFromRotationMatrix(new M4().makeBasis(m.d, n, cr(m.d, n))).invert();
    for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = P.rest[`finger${f}-${j}.${s}`], t = b.t.clone().sub(b.h).normalize(); EJ[`finger${f}-${j}.${s}`] = cr(t, f === 1 ? n.clone().addScaledVector(m.l, -0.55) : n).normalize(); }
  }
  // el pulgar, ABRAZADO por fuera a los dedos cerrados (sin esto se queda colgando)
  const yema = (P, s) => { const r = P.rest[`finger1-3.${s}`]; return P._local(`finger1-3.${s}`).add(r.t.clone().sub(r.h).applyQuaternion(P._qCuerpo(`finger1-3.${s}`))); };
  const pulgar = (P, s, m, w = 1, vueltas = 2) => { for (let v = 0; v < vueltas; v++) for (const [i, tope] of [[2, 0.45], [1, 0.75]]) { const n = `finger1-${i}.${s}`, o = P._local(n), d = yema(P, s).sub(o).normalize(), h = m.clone().sub(o).normalize(), an = Math.min(tope, d.angleTo(h)) * w, ej = cr(d, h); if (an < 1e-3 || ej.lengthSq() < 1e-8) continue; ej.normalize().applyQuaternion(P._qCuerpo(n).invert()); P.bone[n].quaternion.multiply(new Q4().setFromAxisAngle(ej, an)); } };
  const abrazaP = (P, s, w) => { const a = P._local(`finger3-2.${s}`), b = P._local(`finger3-3.${s}`), n = M[s].n.clone().applyQuaternion(P._qCuerpo(`wrist.${s}`)); pulgar(P, s, a.lerp(b, 0.45).addScaledVector(n, 0.017 * kH), w, 4); };
  // dedos: k 0 abierta … 1 puño; indice: el índice estirado (señalar); el pulgar se cierra por encima
  const cierra = (P, s, k, indice = false, pul = null) => { for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = `finger${f}-${j}.${s}`, q = indice && f === 2 ? 0.06 : k; P.bone[n].quaternion.setFromAxisAngle(EJ[n], f === 1 ? (j === 1 ? 0.55 : 0.62) * (pul ?? k) : (j === 1 ? 1.12 : j === 2 ? 1.45 : 1.05) * q * (0.90 + 0.05 * (f - 2)) + (f - 3) * 0.02 * (1 - k)); } if (indice) for (let j = 1; j <= 3; j++) P.bone[`finger2-${j}.${s}`].quaternion.copy(REC[`finger2-${j}.${s}`]); if (pul == null && k > 0.7) abrazaP(P, s, sm(0.7, 0.92, k)); };
  // el índice de verdad ESTIRADO: cada falange, en línea con la mano
  const REC = {}; for (const s of ['L', 'R']) { let a = new Q4(); for (let j = 1; j <= 3; j++) { const n = `finger2-${j}.${s}`, b = P.rest[n], q = new Q4().setFromUnitVectors(b.t.clone().sub(b.h).normalize(), M[s].d); REC[n] = a.clone().invert().multiply(q); a = q; } }
  const qMano = (s, dir, pal) => { const d = dir.clone().normalize(), n = pal.clone().addScaledVector(d, -pal.dot(d)).normalize(); return new Q4().setFromRotationMatrix(new M4().makeBasis(d, n, cr(d, n))).multiply(RI[s]); };
  const palma = (P, s, dir, pal) => P._fijarQ(`wrist.${s}`, qMano(s, dir, pal));
  const val = (x, P, s) => (typeof x === 'function' ? x(P, s) : x);
  // la palma en un punto; la muñeca no se dobla más de «tope» rad respecto al antebrazo
  const en = o => (P, s) => {
    const g = sg(s), h = val(o.hombro, P, s) || [0, 0, 0]; P.girar(`clavicle.${s}`, h[0], h[1] * g, h[2] * g); const c = val(o.c, P, s), pal = val(o.pal, P, s), codo = val(o.codo, P, s) || V(0.7 * g, -1, -0.25), tope = o.tope ?? 0.85; let d = val(o.dir, P, s).clone().normalize(), Q = qMano(s, d, pal);
    for (let i = 0; i < 2; i++) { P.ik(s, c.clone().sub(OFF[s].clone().applyQuaternion(Q)), codo); const f = P._local(`wrist.${s}`).sub(P._local(`lowerarm01.${s}`)).normalize(), a = f.angleTo(d); if (a <= tope) break; const e = f.clone().lerp(d, Math.sin(tope) / (Math.sin(tope) + Math.sin(Math.max(0.01, a - tope)))).normalize(); Q = qMano(s, e, pal); if (i) break; }
    P._fijarQ(`wrist.${s}`, Q); cierra(P, s, val(o.puno, P, s) ?? 0.2, !!o.indice, o.pul); H.err[s] = centro(s).distanceTo(c);
  };
  // brazo por direcciones: ua, la, y la mano (dir, pal), con el hombro
  const dirs = o => (P, s) => { const g = sg(s), e = v => { const q = val(v, P, s); return V(q[0] * g, q[1], q[2]).normalize(); }, h = val(o.hombro, P, s) || [0, 0, 0], Qg = o.gira ? val(o.gira, P, s) : null, u = v => (Qg ? e(v).applyQuaternion(Qg) : e(v)); P.girar(`clavicle.${s}`, h[0], h[1] * g, h[2] * g); P.apuntar(C.UA(s), u(o.ua)); P.apuntar(C.LA(s), u(o.la)); palma(P, s, u(o.dir), u(o.pal)); cierra(P, s, val(o.puno, P, s) ?? 0.2, !!o.indice, o.pul); };
  const centro = s => P._local(`wrist.${s}`).add(OFF[s].clone().applyQuaternion(P._qCuerpo(`wrist.${s}`)));
  const H = { pulgar, M, OFF, en, dirs, palma, cierra, centro, qMano, err: { L: 0, R: 0 } }; return H;
}
export function makeSonrisa(THREE, P, CARA) {
  const m = CARA.mesh, g = m.geometry, X = g.attributes.position.array, idx = g.index.array, nv = X.length / 3, gp = g.groups[0], hh = P.rest.head.h, by = CARA.boca.y + hh.y, zb = CARA.boca.z + hh.z, D = new Float32Array(nv * 3), Y = X.slice(), si = new Uint8Array(nv); for (let i = gp.start; i < gp.start + gp.count; i++) si[idx[i]] = 1;
  for (let i = 0; i < nv; i++) { if (!si[i]) continue; const x = X[i * 3], y = X[i * 3 + 1] - by, z = X[i * 3 + 2], s = Math.sign(x), ax = Math.abs(x); if (z < zb - 0.055) continue; const co = Math.exp(-(((ax - 0.0260) / 0.0120) ** 2) - ((y / 0.0130) ** 2)), me = Math.exp(-(((ax - 0.038) / 0.017) ** 2) - (((y - 0.029) / 0.017) ** 2)); D[i * 3] = s * (0.0034 * co + 0.0009 * me); D[i * 3 + 1] = 0.0072 * co + 0.0036 * me; D[i * 3 + 2] = -0.0014 * co + 0.0026 * me; for (let c = 0; c < 3; c++) Y[i * 3 + c] += D[i * 3 + c]; }
  const nor = Q => { const o = new Float32Array(nv * 3); for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2], vx = Q[c] - Q[a], vy = Q[c + 1] - Q[a + 1], vz = Q[c + 2] - Q[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) o[q + k] += n[k]; } for (let i = 0; i < nv; i++) { const l = Math.hypot(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) o[i * 3 + k] /= l; } return o; }, N = nor(Y), B0 = nor(X); for (let i = 0; i < N.length; i++) N[i] -= B0[i];
  g.morphAttributes.position.push(new THREE.BufferAttribute(D, 3)); g.morphAttributes.normal.push(new THREE.BufferAttribute(N, 3)); m.morphTargetInfluences.push(0); const k = m.morphTargetInfluences.length - 1; return v => { m.morphTargetInfluences[k] = cl(v, -1, 1.3); };
}
