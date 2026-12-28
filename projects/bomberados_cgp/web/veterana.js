// LA VETERANA (casco rojo): la que sabe. Saca R, S y T («clac, clac, clac»), da medio paso y saca el NEUTRO la última; nos lo enseña; nos presenta la caja; y detrás del arcón hace la pregunta (sin dar ni una pista).
//   const W = await makeVeterana(THREE, R, ctx) → { G, set(t, cam), agarre(n, t) → Matrix4 | null, ancla('cabeza' | 'pieza', t) → [x, y, z], dbg }
// TODO es función pura de t y cuelga de S.T y S.TB. Quien pregunte por otro instante (agarre, ancla) no la deja en esa postura: se vuelve a poner la del fotograma.
import { cl, mx, sm, pr, kf, tramo, pega } from './base.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { agarre, manoReposo } from './epi_electrico.js';
import { on } from './vet_cuerpo.js';
import { toma } from './camara.js';
import { hz } from './estado.js';
export async function makeVeterana(THREE, R, { S, T, SIT, KEYS }) {
  const TB = S.TB, GR = Math.PI / 180, TAU = 2 * Math.PI, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
  const B = await makeBombero(THREE, R, 'veterana', { guantes: 0xf0700f, cara: { luz: 0.80 } }), { P, C, CARA, V, yCad, kH, G } = B, UP = V(0, 1, 0), n3 = (x, y, z) => V(x, y, z).normalize(), sg = s => (s === 'L' ? 1 : -1);
  const eY = a => new Q4().setFromAxisAngle(UP, a), eu = (x, y, z) => new Q4().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), v3 = a => V(a[0], a[1], a[2]);
  // ------------------------------------------------------------------ LA SONRISA: las formas de la cara solo estiran la boca; ésta sube las comisuras y las mejillas (una forma más, al final de la lista)
  const SONRIE = (() => {
    const m = CARA.mesh, g = m.geometry, X = g.attributes.position.array, N0 = g.attributes.normal.array, idx = g.index.array, nv = X.length / 3, gp = g.groups[0], hh = P.rest.head.h, by = CARA.boca.y + hh.y, zb = CARA.boca.z + hh.z, D = new Float32Array(nv * 3), Y = X.slice(), si = new Uint8Array(nv); for (let i = gp.start; i < gp.start + gp.count; i++) si[idx[i]] = 1;
    for (let i = 0; i < nv; i++) { if (!si[i]) continue; const x = X[i * 3], y = X[i * 3 + 1] - by, z = X[i * 3 + 2], s = Math.sign(x), ax = Math.abs(x); if (z < zb - 0.055) continue; const co = Math.exp(-(((ax - 0.0245) / 0.0115) ** 2) - ((y / 0.0125) ** 2)), me = Math.exp(-(((ax - 0.036) / 0.016) ** 2) - (((y - 0.027) / 0.016) ** 2)); D[i * 3] = s * (0.0030 * co + 0.0008 * me); D[i * 3 + 1] = 0.0068 * co + 0.0030 * me; D[i * 3 + 2] = -0.0014 * co + 0.0022 * me; for (let c = 0; c < 3; c++) Y[i * 3 + c] += D[i * 3 + c]; }
    const N = new Float32Array(nv * 3), B0 = new Float32Array(nv * 3), nor = (Q, o) => { for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2], vx = Q[c] - Q[a], vy = Q[c + 1] - Q[a + 1], vz = Q[c + 2] - Q[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) o[q + k] += n[k]; } for (let i = 0; i < nv; i++) { const l = Math.hypot(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) o[i * 3 + k] /= l; } }; nor(Y, N); nor(X, B0); for (let i = 0; i < N.length; i++) N[i] -= B0[i]; void N0;
    g.morphAttributes.position.push(new THREE.BufferAttribute(D, 3)); g.morphAttributes.normal.push(new THREE.BufferAttribute(N, 3)); m.morphTargetInfluences.push(0); const k = m.morphTargetInfluences.length - 1; return v => { m.morphTargetInfluences[k] = v; };
  })();
  // ------------------------------------------------------------------ las manos: A coge el ASA (barra vertical) · A2 sujeta la pieza por abajo, para enseñarla · AB lleva la bolsa por su correa
  const ASA = V(...SIT.ASA), A = agarre(THREE, P, 'R', { medio: [0.013, 0.055, 0.013], d: 0.108, n: 0.036, l: 0, tope: [1.25, 1.35, 0.9] });
  const A2 = agarre(THREE, P, 'R', { medio: [0.046, 0.045, 0.0425], d: 0.118, n: 0.066, l: 0, tope: [0.9, 1.1, 0.8], pulgar: 0.4 }), AB = agarre(THREE, P, 'L', { medio: [0.011, 0.055, 0.011], d: 0.098, n: 0.034, l: 0, tope: [1.3, 1.45, 1.0] });
  const A3 = agarre(THREE, P, 'R', { medio: [0.0425, 0.055, 0.046], d: 0.116, n: 0.063, l: 0, tope: [0.9, 1.1, 0.8], pulgar: 0.3 });                                   // A3: la palma en la espalda de la pieza, los dedos y el pulgar abrazando los cantos (el paso de A a A2)
  const MR = { L: manoReposo(THREE, P, 'L'), R: manoReposo(THREE, P, 'R') };
  const Hu = n => V(...SIT.hueco(SIT.CAJA_B, n)), HN = Hu('N'), LET = ['R', 'S', 'T'], QT = [TB.qR, TB.qS, TB.qT], ABRE = [TB.qS - TB.qR, TB.qT - TB.qS, 0.55].map(d => Math.max(0.16, d));

  // ------------------------------------------------------------------ la bolsa roja de lona
  const BO = new THREE.Group(); BO.name = 'bolsa'; const BA = { a: 0.155, c: 0.135, y: -0.120, h: 0.280 }, SE = 4.2; {
    const lona = new THREE.MeshStandardMaterial({ color: 0x8a2016, roughness: 0.95, side: THREE.DoubleSide }), ne = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.8 }), NU = 48, NV = 12, p = [], ix = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const a = i / NU * TAU, v = j / NV, n = SE, c = Math.cos(a), s = Math.sin(a), r = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n), bo = 1 - 0.09 * v * v + 0.014 * Math.sin(a * 5 + v * 4) * (0.3 + v) + 0.02 * Math.sin(v * 9 + a * 2) * v; p.push(BA.a * r * c * bo, BA.y - BA.h * v, BA.c * r * s * bo); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i; ix.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const q = new THREE.Mesh(g, lona); q.castShadow = q.receiveShadow = true; BO.add(q);
    const f = new THREE.Mesh(new THREE.BoxGeometry(BA.a * 1.72, 0.004, BA.c * 1.72), lona); f.position.y = BA.y - 0.224; BO.add(f);
    // el dobladillo de la boca y las dos asas
    const bo = new THREE.CatmullRomCurve3(Array.from({ length: 32 }, (_, i) => { const a = i / 32 * TAU, n = SE, c = Math.cos(a), s = Math.sin(a), r = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n); return V(BA.a * r * c * 1.005, BA.y, BA.c * r * s * 1.005); }), true), db = new THREE.Mesh(new THREE.TubeGeometry(bo, 96, 0.0055, 6, true), ne); BO.add(db);
    // las asas: cerradas (juntas en el puño) o abiertas (caídas por fuera, a los lados: la boca queda libre). ab: 0 … 1
    const ZA = BA.c - 0.008, ASC = z => [[-0.085, -0.150, z], [-0.080, -0.110, z], [-0.064, -0.045, z * 0.5], [-0.036, -0.004, 0], [0.036, -0.004, 0], [0.064, -0.045, z * 0.5], [0.080, -0.110, z], [0.085, -0.150, z]], ASB = z => { const w = z * 1.16, u = z * 1.22; return [[-0.085, -0.150, z], [-0.084, -0.122, w], [-0.082, -0.150, u], [-0.050, -0.232, u], [0.050, -0.232, u], [0.082, -0.150, u], [0.084, -0.122, w], [0.085, -0.150, z]]; };
    const tubo = (z, ab) => { const a = ASC(z), b = ASB(z); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map((p, i) => V(...p.map((x, c) => mx(x, b[i][c], ab) + (c === 2 ? Math.sign(z) * 0.05 * Math.sin(Math.PI * ab) * (i > 1 && i < 6 ? 1 : 0) : 0))))), 48, 0.0085, 8); };
    const AS = [ZA, -ZA].map(z => { const h = new THREE.Mesh(tubo(z, 0), ne); h.castShadow = true; BO.add(h); return [z, h]; }); let ab0 = 0; BO.abre = ab => { if (ab === ab0) return; ab0 = ab; for (const [z, h] of AS) { h.geometry.dispose(); h.geometry = tubo(z, ab); } }; G.add(BO); }
  // dentro, en los ejes de la bolsa (x, −z hacia la calle): las tres fases de pie, en fila, con el asa hacia la calle; el neutro, tumbado encima
  const BOCA = BA.y, SITIO_B = { R: [0.094, 0.050], S: [0, 0.050], T: [-0.094, 0.050] }, X1 = V(1, 1, 1), QCAE = eY(-Math.PI).multiply(eu(0, 0, 0.30)).multiply(eY(0.80));
  const DENTRO = { N: { p: V(0, BOCA + 0.004, -0.048), q: new Q4().setFromRotationMatrix(new M4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0))) } }, SUELTA = { N: { p: V(0.01, BOCA + 0.040, -0.020), q: null } };
  for (const l of LET) { const [x, z] = SITIO_B[l]; DENTRO[l] = { p: V(x, BOCA - 0.098, z), q: eY(Math.PI) }; SUELTA[l] = { p: V(x * 0.5, BOCA + 0.018, 0.058), q: QCAE }; }
  const enBolsa = n => new M4().compose(DENTRO[n].p, DENTRO[n].q, X1);
  // por dónde la lleva la izquierda: con la boca abierta, el puño abraza el borde (el del lado de ella); cerrada, las dos asas juntas
  const BORDE = V(-0.150, BOCA + 0.006, -0.080);

  // ------------------------------------------------------------------ dónde está: en la caja · medio paso para el neutro · de cara a nosotros · se aparta a la derecha · detrás del arcón
  const st = (o, y = o.yaw) => ({ x: o.x, z: o.z, yaw: y * GR }), VE = SIT.VETERANA, B0 = st(VE.caja), B1 = st(VE.neutro), B2 = st(VE.ensena, VE.ensena.yaw + 360), B3 = { x: B2.x + 0.26, z: B2.z + 0.02, yaw: 344 * GR }, B4 = { x: B2.x + 0.80, z: B2.z + 0.04, yaw: 350 * GR }, B5 = st(VE.pregunta);
  const FB = { a: B.pies(B0, 0.15, -0.05, 0.42, -0.13, 0.11, -0.02), b: B.pies(B1, 0.15, -0.04, 0.42, -0.13, 0.12, -0.02), c: B.pies(B2, 0.14, 0.04, 0.24, -0.14, -0.03, -0.26), d: B.pies(B3, 0.14, 0.03, 0.30, -0.14, 0.00, -0.18), e: B.pies(B4, 0.14, 0.03, 0.30, -0.14, 0.00, -0.18), f: B.pies(B5, 0.15, 0.03, 0.28, -0.14, -0.03, -0.24) };
  const D5 = TB.qN - TB.cogeN, D6 = Math.max(0.5, T.cgp - T.en6), dG = Math.min(0.50, TB.ensena + 0.42 - TB.qN);                                  // lo que tarda en cogerlo · en apartarse · en volverse
  const tG = TB.qN + 0.05, tL = T.en6 + 0.14 * D6, tS = tL + 0.300, tO = tS + 0.035, fuera = T.cgp + 0.55, vuelta = T.y8 - 0.8, adios = TB.casa - 0.5;      // se vuelve · baja el neutro a la bolsa · abre la mano hacia la caja · ya no sale · vuelve a salir · se acabó
  const PASOS = [[TB.cogeN + 0.02, 0.30 * Math.min(1, D5 / 0.8), FB.b, 'R'], [TB.cogeN + 0.02 + 0.26 * Math.min(1, D5 / 0.8), 0.28 * Math.min(1, D5 / 0.8), FB.b, 'L'], [tG - 0.02, dG * 0.54, FB.c, 'L'], [tG + dG * 0.38, dG * 0.56, FB.c, 'R'],
    [T.en6 + 0.20 * D6, 0.22 * D6, FB.d, 'L'], [T.en6 + 0.40 * D6, 0.22 * D6, FB.d, 'R'], [T.en6 + 0.64 * D6, 0.22 * D6, FB.e, 'L'], [T.en6 + 0.84 * D6, 0.26 * D6, FB.e, 'R']];
  const pisa = (t, s) => { let a = FB.a[s]; for (const [t0, d, f, q] of PASOS) { if (q !== s) continue; const k = pr(t, t0, d); if (k <= 0) break; if (k < 1) { const p = C.paso(a, f[s], k, 0.045, 1); p.th *= 0.55; return p; } a = f[s]; } return a; };
  for (const k of ['c', 'd', 'e']) for (const s of ['L', 'R']) void FB[k][s];

  // ------------------------------------------------------------------ la mano derecha en la caja: { p (centro de la pieza que lleva o llevaría), suelta (0 agarrando … 1 abierta) }
  const SACA = 0.165, BAJA = 0.275, tSuelta = QT.map(q => q + BAJA), QA = eY(0.62).multiply(eu(0.10, 0, 0));                                  // QA: cómo entra la mano en el asa (desde la derecha y un poco desde abajo)
  const REPOSO = V(SIT.CAJA_B.x + 0.24, 1.20, 2.44), tN0 = TB.cogeN + 0.10 * D5, tN1 = TB.cogeN + 0.62 * D5, QREP = eu(-0.55, 0.95, 0.15).multiply(QA.clone().invert()), Q0 = new Q4();
  // el centro de la bolsa (sus asas) mientras trabaja en la caja: la boca, justo debajo de los huecos y sin taparlos
  const ced = t => tSuelta.reduce((a, q) => a + pega(t, q + 0.13, 0.09, 0.04), 0), bolsaCaja = t => { const kN = sm(TB.cogeN, TB.cogeN + 0.55 * Math.min(1, D5 / 0.8), t), r = sm(TB.qT + 0.45, TB.cogeN + 0.5 * D5, t); return V(SIT.CAJA_B.x - 0.005 + 0.050 * sm(TB.qS + 0.32, TB.qT + 0.02, t) * (1 - kN) - 0.150 * kN, 1.000 - BOCA - 0.014 * ced(t) - 0.05 * r, 2.530 + 0.045 * r); };
  const enCaja = (t, o) => ({ p: o.p.clone().applyQuaternion(eY(Math.PI)).add(bolsaCaja(t)), q: eY(Math.PI).multiply(o.q) });
  // la mano: p, q de la pieza que lleva (o llevaría) en el puño · suelta 0–1. El tirón («clac») → baja con ella hasta meterla en la boca → la suelta → sube a por la siguiente
  function mano(t) {
    let i = 0; while (i < 2 && t >= tSuelta[i]) i++;
    if (t < tSuelta[2]) {
      const H = Hu(LET[i]), q = QT[i]; if (i === 0 || t > q - 0.045) { const B = enCaja(t, SUELTA[LET[i]]), z = SACA * sm(q - 0.035, q + 0.11, t), kh = sm(q + 0.045, q + BAJA - 0.015, t), ky = sm(q + 0.055, q + BAJA - 0.005, t), p = H.clone().add(V(0, 0, z)); return { p: V(mx(p.x, B.p.x, kh), mx(p.y, B.p.y, ky), mx(p.z, B.p.z, kh)), q: Q0.clone().slerp(B.q, kh), suelta: sm(q + BAJA - 0.02, q + BAJA + 0.03, t) }; }
      const t0 = tSuelta[i - 1], u = cl((t - t0) / (q - 0.05 - t0)), B = enCaja(t0, SUELTA[LET[i - 1]]), kx = sm(0, 0.92, u), ky = sm(0, 0.80, u), kz = sm(0.22, 1, u), fu = Math.sin(Math.PI * cl(u / 0.80)) ** 2, p = V(mx(B.p.x, H.x, kx), mx(B.p.y, H.y, ky), mx(B.p.z, H.z, kz)).add(V(0.045, 0.01, 0.055).multiplyScalar(fu));
      return { p, q: B.q.clone().slerp(Q0, sm(0.05, 0.85, u)), suelta: mx(0.35, 1, sm(0, 0.12, u)) * (1 - sm(0.82, 1, u)) };
    }
    const t0 = tSuelta[2], B = enCaja(t0, SUELTA.T), k = sm(t0, t0 + 0.34, t), p = B.p.lerp(REPOSO, k).add(V(0.02, 0.05, 0).multiplyScalar(Math.sin(Math.PI * k))), q = B.q.slerp(QREP, k); if (t < tN0) return { p, q, suelta: mx(0.35, 1, sm(t0, t0 + 0.05, t)) };
    const u = sm(tN0, tN1, t); p.lerp(HN, u); p.z += 0.10 * Math.sin(Math.PI * u) * (1 - 0.3 * u); return { p, q: q.slerp(Q0, u), suelta: 1 - sm(tN1 - 0.06, tN1 + 0.14 * D5, t) };
  }
  // ------------------------------------------------------------------ LA MANO ALREDEDOR DE LA PIEZA, en los ejes de la pieza: [giro, cuánto hacia los dedos, cuánto hacia la palma, alto, cabeceo] de la muñeca + los dedos. Así la mano cambia de sitio SIN separarse de ella
  const DD = Object.keys(A.ang).filter(h => h.startsWith('finger')), dedos = (Z, k = 0) => { const o = {}; for (const h of DD) o[h] = Z.ang[h].clone().slerp(new Q4().slerp(Z.ang[h], +h[6] === 1 ? 0.55 : 0.35), k); return o; }, mezD = (a, b, k) => { const o = {}; for (const h of DD) o[h] = a[h].clone().slerp(b[h], k); return o; };
  const ejes = f => [V(-Math.sin(f), 0, -Math.cos(f)), V(-Math.cos(f), 0, Math.sin(f))], clave = (Z, pc, f, cab = 0) => { const q = eY(f).multiply(eu(cab, 0, 0)).multiply(Z.qRel.clone().invert()), w = pc.clone().sub(Z.pRel.clone().applyQuaternion(q)), [d, n] = ejes(f); return [f, w.dot(d), w.dot(n), w.y, cab]; };
  const kA = clave(A, ASA, 0.62, 0.10), k3 = clave(A3, V(0, -0.030, 0), Math.PI / 2), k2 = clave(A2, V(0, -0.078, 0), Math.PI), abD = dedos(A3, 1), tR = tG - 0.005;
  // el pulgar de A2 no llega al otro lado de una pieza tan ancha: el giro más pequeño que lo deja APOYADO por fuera
  const dA2c = (() => { const o = dedos(A2), r = P.rest, H = A2.qRel.clone().invert(), M = MR.R, ce = M.h.clone().add(A2.pRel).add(V(0, 0.078, 0).applyQuaternion(A2.qRel)), sd = p => { const q = p.clone().sub(ce).applyQuaternion(H), a = Math.abs(q.x) - 0.046, b = Math.abs(q.y) - 0.125, c = Math.abs(q.z) - 0.0425; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0); }, q0 = o['finger1-1.R'].clone(); let me = 1e9, qm = q0;
    for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) { const g = new Q4().setFromAxisAngle(M.l, i * 0.08).multiply(new Q4().setFromAxisAngle(M.d, j * 0.08)).multiply(q0), q = new Q4(); let p = r['finger1-1.R'].h.clone(), pe = 0, u = 0; for (let k = 1; k <= 3; k++) { const b = r[`finger1-${k}.R`], a = p.clone(); q.multiply(k === 1 ? g : o[`finger1-${k}.R`]); p = p.clone().add((k < 3 ? r[`finger1-${k + 1}.R`].h : b.t).clone().sub(b.h).applyQuaternion(q)); for (const w of [0.5, 1]) { u = sd(a.lerp(p, w)); pe += Math.max(0, 0.010 - u); } } const c = 400 * pe + 12 * Math.max(0, u - 0.012) + 0.5 * g.angleTo(q0); if (c < me) { me = c; qm = g; } }
    o['finger1-1.R'] = qm; return o; })();
  const VUELTA = [[tR - 0.040, kA], [tR, kA], [tR + 0.060, [0.62, -0.185, -0.080, mx(kA[3], k3[3], 0.4), 0.05]], [tR + 0.110, [1.15, -0.160, -0.076, mx(kA[3], k3[3], 0.8), 0]], [tR + 0.170, k3], [tR + 0.235, [2.36, -0.117, -0.080, mx(k3[3], k2[3], 0.5), 0]], [tR + 0.305, k2], [tR + 0.36, k2]], DV = [[tR, dedos(A)], [tR + 0.022, dedos(A, 0.55)], [tR + 0.070, abD], [tR + 0.125, abD], [tR + 0.170, dedos(A3)], [tR + 0.235, mezD(dedos(A3), dA2c, 0.5)], [tR + 0.305, dA2c]];
  const dedV = t => { if (t <= DV[0][0]) return DV[0][1]; for (let i = 1; i < DV.length; i++) if (t < DV[i][0]) return mezD(DV[i - 1][1], DV[i][1], sm(DV[i - 1][0], DV[i][0], t)); return DV[DV.length - 1][1]; };
  // la muñeca y los dedos de esa clave, con la pieza en p, q (mundo)
  const coge = (P, p, q, K, D, codo, hombro) => { P.girar('clavicle.R', hombro[0], -hombro[1], -hombro[2]); P.mesh.updateMatrixWorld(true); const Z = A, [d, n] = ejes(K[0]), w = d.multiplyScalar(K[1]).add(n.multiplyScalar(K[2])).add(V(0, K[3], 0)).applyQuaternion(q).add(p), qw = q.clone().multiply(eY(K[0])).multiply(eu(K[4], 0, 0)).multiply(Z.qRel.clone().invert());
    const W = P.mesh.worldToLocal(w), Q = P.mesh.getWorldQuaternion(new Q4()).invert().multiply(qw); P.ik('R', W, codo); P._fijarQ('wrist.R', Q); A.reparte(); for (const h of DD) P.bone[h].quaternion.copy(D[h]); EST.errC = P._local('wrist.R').distanceTo(W); };
  // el NEUTRO desde que sale: recto hacia fuera, acompaña el giro del cuerpo y se queda a la altura de la cara, con la letra hacia la cámara; luego, a la bolsa
  const CARA2 = V(B2.x, 1.56, B2.z + 0.12), MUESTRA = V(B2.x - 0.290, 1.490, B2.z + 0.335), cEn = v3(toma(KEYS, T.en6).p), yM = Math.atan2(cEn.x - MUESTRA.x, cEn.z - MUESTRA.z), QMU = eu(-0.05, yM, -0.07); void CARA2;
  const camino = new THREE.CatmullRomCurve3([HN.clone().add(V(0, 0, SACA)), V(HN.x + 0.12, 1.29, 2.52), V(HN.x + 0.40, 1.40, 2.98), MUESTRA], false, 'centripetal');
  function neutro(t) {
    const s = sm(TB.qN - 0.03, TB.qN + 0.13, t), p = HN.clone().add(V(0, 0, SACA * s)), q = new Q4(), g = pr(t, tG + 0.03, dG + 0.06); if (g > 0) { const e = 1 - Math.pow(1 - g, 2.4), as = Math.sin(g * Math.PI) * (1 - g); p.copy(camino.getPoint(cl(g < 1 ? sm(0, 1, g) * 0.35 + 0.65 * e * sm(-0.02, 0.18, g) : 1))); p.z -= SACA * (1 - s); q.slerp(QMU, sm(0.2, 0.95, g)); q.multiply(eu(0.16 * as, 0, 0.22 * as)); }
    p.y += 0.004 * on(t, 3, 0.5) * g + 0.018 * pega(t, TB.ensena + 0.34, 0.10, 0.05); return { p, q, g };                                               // un golpecito al llegar: «este»
  }
  // ------------------------------------------------------------------ brazos sueltos
  // la mano de verdad: dedos hacia dir, PALMA hacia pal, repartiendo el giro por el antebrazo; y los dedos, cerrándose hacia la palma en las dos manos (P._mano y P.puño, del motor, tienen la derecha del revés)
  const GRI = { L: AB, R: A }, EJD = {}; for (const s of ['L', 'R']) for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = P.rest[`finger${f}-${j}.${s}`]; EJD[`finger${f}-${j}.${s}`] = V(0, 0, 0).crossVectors(b.t.clone().sub(b.h).normalize(), MR[s].n).normalize(); }
  const cierra = (P, s, k) => { for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = `finger${f}-${j}.${s}`; P.bone[n].quaternion.setFromAxisAngle(EJD[n], f === 1 ? 0.35 * k : (j === 1 ? 0.95 : 1.15) * k * (0.86 + 0.07 * (f - 2))); } };
  const palma = (P, s, dir, pal) => { const d = dir.clone().normalize(), n = pal.clone().addScaledVector(d, -pal.dot(d)).normalize(), l = V(0, 0, 0).crossVectors(d, n).multiplyScalar(s === 'R' ? 1 : -1), Z = GRI[s]; P._fijarQ(`wrist.${s}`, Z.qMano(n, l).multiply(Z.qRel.clone().invert())); Z.reparte(); };
  const cuelga = (P, s) => { C.cuelga(0.10, 0.26, 0.45)(P, s); cierra(P, s, 0.42); };
  const ofrece = (p, k) => (P, s) => { const g = sg(s), d = B.aB(p).sub(P._local(`upperarm01.${s}`)).normalize(); P.girar(`clavicle.${s}`, 0, -0.10 * g, 0.05 * g); P.apuntar(C.UA(s), d.clone().add(V(0.10 * g, -0.75 + 0.2 * k, -0.05)).normalize()); P.apuntar(C.LA(s), d.clone().add(V(0, 0.16, 0.05)).normalize()); palma(P, s, d.clone().add(V(0.05 * g, 0.02, 0)), V(0.0, 0.85, 0.55)); cierra(P, s, 0.14); };       // la mano abierta hacia la caja, palma arriba y hacia nosotros
  // la mano en un punto, sin doblar la muñeca más de «tope» respecto al antebrazo: dir, hacia dónde querrían ir los dedos; pal, hacia dónde mira la palma
  const gesto = (W, codo, dir, pal, puno = 0.15, tope = 0.45, hom = [0, -0.06, 0.03]) => (P, s) => { const g = sg(s); P.girar(`clavicle.${s}`, hom[0], hom[1] * g, hom[2] * g); P.ik(s, B.aB(W), codo); const f = P._local(`wrist.${s}`).sub(P._local(`lowerarm01.${s}`)).normalize(), d = dir.clone().normalize(), a = f.angleTo(d); palma(P, s, a > tope ? f.lerp(d, Math.sin(tope) / (Math.sin(tope) + Math.sin(Math.max(0.01, a - tope)))).normalize() : d, pal); cierra(P, s, puno); };
  const cruza = (P, s) => { const g = sg(s), k = kH, c = P._local('spine01'), q = P._qCuerpo('spine01'), al = s === 'R'; P.girar(`clavicle.${s}`, 0, -0.20 * g, 0.02 * g);                                                                                                                              // brazos cruzados: la derecha por encima
    P.ik(s, c.clone().add(V(al ? 0.060 : -0.075, al ? 0.020 : -0.045, al ? 0.292 : 0.222).multiplyScalar(k).applyQuaternion(q)), V(0.85 * g, -0.9, 0.25)); palma(P, s, V(-0.85 * g, 0.14, al ? -0.50 : -0.45).applyQuaternion(q), V(-0.1 * g, al ? -0.55 : -0.1, -1).applyQuaternion(q)); cierra(P, s, al ? 0.55 : 0.45); };
  const PULSO = [T.luz8, T.cual + 0.02, T.pones, T.primero8];                                                                                     // los golpes de voz de la pregunta: las manos los marcan

  // ================================================================ la postura en el instante t
  const EST = {}; let ultimo = null; const camP = t => v3(toma(KEYS, t).p);
  const en = t => (t > T.pregunta4 - 0.4 && t < fuera ? 1 : t > vuelta && t < adios ? 2 : 0);
  function pose(t) {
    if (ultimo === t) return EST; ultimo = t; EST.fase = en(t); (t < (fuera + vuelta) / 2 ? caja : pregunta)(t); return EST;
  }
  const cola = (t, q) => { C.pon(P, q, t); };
  function caja(t) {
    const re = Math.sin(t * TAU * 0.25), kN = sm(TB.cogeN, TB.cogeN + 0.55 * Math.min(1, D5 / 0.8), t), gi = sm(tG, tG + dG, t), pre = sm(tG - 0.12, tG + 0.7 * dG, t), ap = sm(T.en6 + 0.20 * D6, T.en6 + 0.60 * D6, t), ap2 = sm(T.en6 + 0.64 * D6, T.en6 + 1.02 * D6, t), ens = gi * (1 - ap);
    let tir = 0, gol = 0; QT.forEach(q => { tir += pega(t, q - 0.03, 0.09, 0.07); gol += pega(t, q + BAJA - 0.03, 0.07, 0.05); }); tir += 0.8 * pega(t, TB.qN - 0.03, 0.12, 0.08);
    const car = tramo(t, TB.qR - 0.34, TB.qR - 0.08, 0.2, 0.08), xs = kf(t, [[TB.qR + 0.05, 0], [TB.qS - 0.04, 0.45], [TB.qS + 0.06, 0.45], [TB.qT - 0.04, 1], [tN0, 1], [tN1, 0.10]]), des = sm(TB.qT + 0.12, TB.qT + 0.45, t) * (1 - sm(tN0, tN1, t)), alc = (1 - 0.65 * xs) * (1 - des) * (1 - gi);      // cuánto se estira para llegar
    const bx = mx(mx(mx(mx(B0.x - 0.016 * (1 - xs) + 0.13 * xs - 0.014 * car + 0.022 * tir, B1.x, kN), B2.x, gi), B3.x, ap), B4.x, ap2), bz = mx(mx(mx(mx(B0.z, B1.z, kN), B2.z, gi), B3.z, ap), B4.z, ap2), yaw = mx(mx(mx(mx(B0.yaw, B1.yaw, kN), B2.yaw, gi), B3.yaw, ap), B4.yaw, ap2);
    const andar = Math.sin(Math.PI * kN) + Math.sin(Math.PI * gi) + 0.8 * Math.sin(Math.PI * ap) + 0.8 * Math.sin(Math.PI * ap2), m = t < TB.qN - 0.03 ? mano(t) : null, n = m ? null : neutro(t), hG = m ? m.p : n.p;
    // la mirada: la caja · arriba, a los pisos que se apagan · el neutro · nosotros · la bolsa · nosotros
    const ca = n => Hu(n).add(V(-0.30, 0.02, 0.62)), ARR = V(B0.x - 3.6, 4.1, B0.z + 0.1), ARO = V(B0.x - 3.6, 4.6, B0.z - 1.6), BOL = V(B2.x + 0.12, 0.80, B2.z + 0.45), cam = camP(t), tA = T.primero4 + 0.02, mira = [[-9, ca('R'), 0.1]];
    if (TB.qR - tA > 1.1) mira.push([tA, ARR, 0.34], [tA + 0.62, ca('S'), 0.36]); mira.push([TB.qR + 0.30, ca('T'), 0.3], [TB.qT + 0.15, ARR, 0.26], [Math.max(TB.cogeN - 0.04, TB.qT + 0.5), ca('N'), 0.34], [tG - 0.13, cam, 0.30], [tL - 0.03, BOL, 0.18], [tO - 0.06, cam, 0.24]);
    let vis = 0; QT.slice(0, 2).forEach((q, i) => { vis += tramo(t, q + 0.05, q + 0.05 + 0.30 * ABRE[i], 0.07, 0.08) * mx(0.45, 1, sm(0.35, 0.6, ABRE[i])); });
    const q = { x: bx, z: bz, yaw, y: yCad - 0.022 - 0.016 * andar - 0.010 * alc + 0.003 * re, pel: [0.02 + 0.03 * alc - 0.012 * tir, -0.10 * alc + 0.02 * tir + 0.25 * Math.sin(Math.PI * gi) * (1 - gi), 0.022 * on(t, 2, 0.12) + 0.030 * ens - 0.02 * xs * (1 - gi)],
      tro: [0.04 + 0.08 * alc - 0.075 * tir + 0.010 * re - 0.05 * ens + 0.03 * gol, 0.36 * alc - 0.22 * tir + 0.12 * Math.sin(Math.PI * pre) - 0.06 * ens - 0.22 * ap, -0.035 * ens + 0.015 * on(t, 6, 0.16)], cab: [-0.16 * vis + 0.03 * gol, -0.05 * vis, 0.075 * ens + 0.02 * on(t, 4, 0.22)], pies: { L: pisa(t, 'L'), R: pisa(t, 'R') }, rods: [], mira };
    // la derecha
    const baja = sm(tL - 0.025, tL + 0.215, t), pre2 = sm(tS + 0.06, tS + 0.35, t), codo = V(-0.75, -0.95, -0.15), hom = [0, -0.30 * alc, 0.03 * alc];
    let MN = null; const D = m ? mezD(dA0, dA1, m.suelta) : null;
    q.R = m ? [[1, P => coge(P, m.p, m.q, kA, D, codo, hom)]] : [[1, P => {                                                                         // el neutro: siempre en la mano; al guardarlo, entra a medias en la boca, resbala entre los dedos y entonces lo suelta
      const K = hz(t, VUELTA), p = n.p.clone(), q = n.q.clone(); let des = 0; if (baja > 0) { ponBolsa(); des = 0.125 * sm(tS - 0.115, tS - 0.005, t); const o = SUELTA.N, b = o.p.clone().add(V(0, 0.125 - des, 0)).applyMatrix4(BO.matrixWorld); p.lerp(b, baja); p.y += 0.035 * Math.sin(Math.PI * baja) ** 2; q.slerp(BO.quaternion.clone().multiply(o.q), baja); }
      K[3] += des; MN = new M4().compose(p, q, X1); coge(P, p, q, K, mezD(dedV(t), dA2x, sm(tS - 0.01, tS + 0.05, t)), V(-0.8, -0.95, -0.2), hom); }]];
    if (n) q.R.push([pre2, ofrece(V(SIT.CAJA_B.x + 0.05, 1.16, SIT.CAJA.z + 0.25), 1)]);
    // la izquierda, con la bolsa: debajo de los huecos mientras saca las piezas; luego, colgada a su lado; y delante para recoger el neutro
    const del = sm(T.en6 - 0.02, tL + 0.10, t) * (1 - sm(tS + 0.06, tS + 0.34, t)), ab = Math.max(1 - sm(tG, tG + 0.62 * dG, t), sm(tL - 0.05, tL + 0.13, t)), giB = sm(tG - 0.02, tG + 0.9 * dG, t);
    const PASA = V(0.200, 0.975, 0.430).multiplyScalar(kH), CUEL = V(0.315, 0.87, 0.10).multiplyScalar(kH), DELA = V(0.200, 1.010, 0.500).multiplyScalar(kH), PU = bolsaCaja(t).add(BORDE.clone().applyQuaternion(eY(Math.PI)));
    q.L = [[1, AB.lleva(PU, QBM, V(1.6, -0.3, 0.5), { suelta: 0, hombro: [0, -0.35 * (1 - gi), 0.05 * (1 - gi)] })], [sm(tG - 0.04, tG + 0.42 * dG, t), AB.lleva2(PASA, QBD, V(0.9, -0.7, -0.5), { hueso: 'spine03' })], [sm(tG + 0.36 * dG, tG + 1.15 * dG, t), AB.lleva2(CUEL, QBC, V(0.7, -0.6, -0.8), { hueso: 'spine05' })], [del, AB.lleva2(DELA, QBF, V(0.9, -0.8, -0.3), { hueso: 'spine03' })]];
    const ba = 0.05 * Math.sin((t - tG) * 7.5) * Math.exp(-Math.max(0, t - tG - 0.1) / 0.5) * sm(tG, tG + 0.3, t) * (1 - del) + 0.03 * tSuelta.reduce((a, q) => a + pega(t, q + 0.12, 0.12, 0.05) * Math.sin((t - q - 0.12) * 20), 0);
    BOL_ = { ab, ba, gy: mx(Math.PI, yaw - Math.PI / 2 - 1.22 * del, giB) }; cola(t, q); ponBolsa();
    // las piezas: en la mano, cayendo o en la bolsa
    const MP = EST.MP = {}; LET.forEach((l, i) => { if (t < QT[i] - 0.05) return; MP[l] = t < tSuelta[i] ? new M4().compose(m.p, m.q, X1) : cae(t, tSuelta[i], 0.15, l); });
    if (n) MP.N = t < tS ? MN : cae(t, tS, 0.17, 'N');
    Object.assign(EST, { q, gi, ens, tir, vis, alc, baja, m, n, err: A.err(), err2: A2.err(), errB: AB.err(), hG, cam, ARR: ARO, BOL, q2: q });
  }
  // A2: la palma en el costado de la pieza que da a la izquierda de la imagen, los dedos hacia nosotros y el pulgar por detrás
  const dA0 = dedos(A), dA1 = dedos(A, 1), dA2x = mezD(dA2c, abD, 0.8);
  // la izquierda: QBM, en el borde de la bolsa (palma abajo, dedos por dentro) · QBC, colgada al lado · QBD, de paso · QBF, en el borde y delante de ella
  const QBM = AB.qMano(V(0.35, -0.94, 0.05), V(0, 0, -1)), QBC = AB.qMano(V(-1, 0, 0.05), V(0.0, 0.0, 1)), QBD = AB.qMano(V(-0.25, 0.35, -1), V(-1, 0.05, 0.15)), QBF = AB.qMano(V(0.25, -0.95, -0.15), V(-0.55, 0, -0.82)); let BOL_ = { ab: 0, ba: 0, gy: 0 };
  function ponBolsa() { const { ab, ba, gy } = BOL_; AB.pieza(BO); BO.quaternion.copy(eY(gy)).multiply(eu(ba, 0, ba * 0.5)); BO.position.sub(BORDE.clone().multiplyScalar(ab).applyQuaternion(BO.quaternion)); BO.abre(ab); BO.scale.set(1, 1, 1); BO.updateMatrixWorld(true); }
  function cae(t, t0, d, l) {                                                                                                                      // ya con media pieza dentro de la boca: cae los últimos centímetros, en los ejes de la bolsa
    const u = cl((t - t0) / d), a = SUELTA[l], b = DENTRO[l], h = l === 'N' ? sm(0.45, 1, u) : sm(0, 1, u); return BO.matrixWorld.clone().multiply(new M4().compose(V(mx(a.p.x, b.p.x, h), mx(a.p.y, b.p.y, u * u), mx(a.p.z, b.p.z, h)), a.q.clone().slerp(b.q, h), X1));
  }
  SUELTA.N.q = eY(Math.PI / 2 + 1.22 - 0.20).multiply(eu(0.12, 0, 0.05));

  function pregunta(t) {
    const re = Math.sin(t * TAU * 0.25), hab = sm(T.volver - 0.25, T.volver + 0.10, t), cu = sm(T.cual - 0.26, T.cual + 0.06, t), re2 = sm(T.primero8 - 0.12, T.primero8 + 0.14, t), co = sm(T.comenta - 0.16, T.comenta + 0.10, t), cr = sm(T.comenta + 0.74, T.comenta + 1.12, t), si = pega(t, T.primero8 + 0.02, 0.16, 0.10), lu = sm(TB.vuelve + 0.06, TB.vuelve + 0.45, t); let go = 0; for (const q of PULSO) go += pega(t, q, 0.13, 0.07);
    const peso = kf(t, [[T.y8 - 0.2, -1], [T.volver + 0.2, 0.6], [T.cual, -0.4], [T.comenta - 0.1, -0.2], [T.comenta + 0.35, 1]]), cam = camP(t), LUZ = V(B5.x - 2.6, 4.3, B5.z + 0.9), NO = V(SIT.NOVATO_B.x, 1.62, SIT.NOVATO_B.z);
    const mira = [[-9, cam, 0.1]]; if (T.cual - T.luz8 > 0.1) mira.push([T.volver - 0.35, NO, 0.30], [T.luz8 - 0.30, cam, 0.32], [T.pones + 0.04, NO, 0.24], [T.primero8 + 0.20, cam, 0.28]); mira.push([TB.vuelve + 0.02, LUZ, 0.34]);
    const q = { x: B5.x + 0.022 * peso + 0.05 * cu * (1 - cr), z: B5.z + 0.05 * cu * (1 - cr), yaw: B5.yaw + 0.10 * cu * (1 - cr), y: yCad - 0.022 - 0.012 * go * (1 - cr) + 0.003 * re, pel: [0.03, 0.02, 0.030 * peso], tro: [0.04 + 0.07 * cu * (1 - cr) + 0.030 * go - 0.06 * cr - 0.03 * lu + 0.010 * re, 0.05 * hab * (1 - cu) + 0.05 * cu * (1 - cr) - 0.10 * lu, -0.045 * peso],
      cab: [-0.03 * cu + 0.04 * go + 0.10 * si + 0.03 * cr * (1 - lu) + 0.05 * pega(t, T.comenta + 0.02, 0.16, 0.09), 0.02 * on(t, 7, 0.21), 0.05 * hab + 0.11 * cu * (1 - 0.75 * re2) * (1 - lu) - 0.05 * co * (1 - cr) + 0.015 * on(t, 4, 0.3)], pies: FB.f, rods: [], mira };
    // «¿cuál…»: las dos manos se abren, palmas arriba, con los codos bajos · «…primero?»: se recogen delante del cuerpo · «Comenta»: se tienden las dos, abiertas, hacia nosotros (las dos: con una sola parecería que señala la pieza que tiene debajo)
    const y = 0.030 * go + 0.008 * on(t, 9, 0.35), W = (x, yy, z) => V(q.x + x, yy, q.z + z);
    const abR = gesto(W(-0.325, 1.225 + y, 0.355), V(-0.40, -1, -0.45), V(-0.42, 0.34, 0.82), V(0.10, 0.92, 0.30), 0.16), abL = gesto(W(0.320, 1.205 + y, 0.360), V(0.40, -1, -0.45), V(0.40, 0.30, 0.85), V(-0.12, 0.92, 0.25), 0.19);
    const rcR = gesto(W(-0.165, 1.220 + 0.3 * y - 0.012 * si, 0.285), V(-0.75, -1, -0.15), V(0.72, 0.22, 0.60), V(0.45, -0.15, -0.85), 0.40), rcL = gesto(W(0.175, 1.185 + 0.3 * y - 0.012 * si, 0.265), V(0.75, -1, -0.15), V(-0.78, 0.25, 0.42), V(-0.25, -0.35, -0.9), 0.50);
    const tuL = gesto(W(0.165, 1.190 + 0.5 * y, 0.385 + 0.016 * pega(t, T.comenta + 0.04, 0.16, 0.10)), V(0.50, -1, -0.25), V(0.14, 0.16, 0.95), V(-0.12, 0.95, -0.12), 0.17, 0.45, [0, -0.12, 0.01]);
    const tu = gesto(W(-0.200, 1.215 + 0.5 * y, 0.405 + 0.020 * pega(t, T.comenta + 0.02, 0.16, 0.10)), V(-0.50, -1, -0.25), V(-0.10, 0.22, 0.95), V(0.12, 0.95, -0.15), 0.13, 0.45, [0, -0.14, 0.01]);
    const qR = W(-0.27, 1.20 + 0.035 * go, 0.27), qL = W(0.27, 1.16 + 0.03 * go, 0.26);
    q.R = [[1, cuelga], [hab, gesto(qR, V(-0.5, -1, -0.4), V(-0.3, 0.35, 0.9), V(0.5, 0.75, 0.2), 0.22)], [cu, abR], [re2, rcR], [co, tu], [cr, cruza]]; q.L = [[1, cuelga], [hab * 0.92, gesto(qL, V(0.5, -1, -0.4), V(0.3, 0.35, 0.9), V(-0.5, 0.75, 0.2), 0.24)], [cu, abL], [re2, rcL], [sm(T.comenta - 0.12, T.comenta + 0.15, t), tuL], [cr, cruza]];
    cola(t, q); EST.MP = {}; Object.assign(EST, { hab, cu, cr, co, re2, lu, go, cam, LUZ, NO, q });
    if (t < T.y8 - 0.6) { const M = new M4().makeTranslation(B5.x + 0.5, 0.45, B5.z - 0.1).multiply(new M4().makeRotationY(Math.PI)); for (const l of SIT.ORDEN) EST.MP[l] = M.clone().multiply(enBolsa(l)); }                                       // aún en la bolsa, a sus pies, detrás del arcón (fuera de la toma)
  }

  // ================================================================ la cara
  function cara(t) {
    const e = EST, f = {}; let o, k = 0.02, ped = [], libre = 1;
    if (t < (fuera + vuelta) / 2) {
      const co = sm(tG - 0.05, tG + 0.6 * dG, t), so = sm(TB.ensena + 0.08, TB.ensena + 0.40, t), con = 1 - co; ped = [T.primero4, TB.qT + 0.20, TB.cogeN + 0.02, tG + 0.06, tL + 0.02, tO + 0.02];
      f.sonrisa = 0.75 * so + 0.08; f.abre = 0.02 * con + 0.03 * so; f.ancha = 0.10 + 0.28 * so; f.cejas = 0.12 + 0.20 * e.vis + 0.20 * so + 0.15 * tramo(t, TB.qT + 0.18, TB.cogeN, 0.1, 0.15); f.ceno = 0.28 * con * (1 - e.vis) + 0.25 * Math.min(1, e.tir) * con; f.ojoAbre = 0.14 * con + 0.10; f.entorna = 0.10 * con + 0.20 * so; f.cierra = 0.22 * con + 0.30 * Math.min(1, e.tir) * con + 0.10 * so; f.eleva = 0.06 * so;
      const TA = T.primero4 + 0.02, m = e.m; o = t > tO - 0.05 ? e.cam : t > tL - 0.04 ? e.BOL : t > tG - 0.16 ? e.cam : t > TB.cogeN - 0.07 ? HN : e.vis > 0.3 || (t > TB.qT + 0.10) || (TB.qR - TA > 1.1 && t > TA - 0.03 && t < TA + 0.56) ? e.ARR : m ? m.p : HN; if (t > tG - 0.16 && t < tL) k = 0.007;
    } else {
      const v = ((t - T.volver) * 5.2) % 1, sil = Math.max(0, Math.sin(v * Math.PI)), hb = tramo(t, T.y8, T.primero8 + 0.35, 0.12, 0.12), { cu, cr, co, lu, go } = e; ped = [T.volver - 0.33, T.luz8 - 0.28, T.pones + 0.03, T.primero8 + 0.22, T.comenta + 0.34, TB.vuelve + 0.08]; void sil;
      f.abre = hb * (0.03 + 0.09 * Math.min(1, go)) + 0.28 * lu; f.sonrisa = 0.35 + 0.10 * cu + 0.45 * co + 0.10 * lu; f.ancha = 0.14 + 0.12 * cu + 0.20 * co + 0.17 * lu; f.u = 0.18 * hb * (1 - Math.min(1, go)); f.cejas = 0.15 + 0.50 * cu * (1 - 0.35 * co) + 0.30 * lu + 0.12 * go; f.entorna = 0.12 + 0.24 * co + 0.06 * lu; f.ojoAbre = 0.15 * cu + 0.25 * lu; f.cierra = 0.10 * cr * (1 - lu); f.eleva = 0.06 + 0.16 * lu; f.ceno = 0;
      o = t > TB.vuelve ? e.LUZ : t > T.volver - 0.39 && t < T.luz8 - 0.34 && T.cual - T.luz8 > 0.1 ? e.NO : t > T.pones + 0.01 && t < T.primero8 + 0.17 ? e.NO : e.cam; if (o === e.cam) k = 0.008;
    }
    f.parpado = parpadeo(t, 8, ped, libre); const m = B.mira(o), [x, y] = saltitos(t, 9, k); f.mira = [cl(m[0] + x, -0.40, 0.40), cl(m[1] + y, -0.34, 0.22)]; for (const n in f) if (n !== 'mira') f[n] = cl(f[n], 0, 1.1); return f;
  }

  // ================================================================ hacia fuera
  const ESF = new THREE.Sphere(V(0, 0, 0), 1.55), FR = new THREE.Frustum(), MF = new M4(), PRU = []; let tVe = null;
  let casco = 0.25; { P.G.updateMatrixWorld(true); const bx = new THREE.Box3(); P.G.traverse(o => { if (o.name === 'casco2') bx.setFromObject(o); }); casco = P.mesh.worldToLocal(V(0, bx.max.y, 0)).y - P.rest.head.h.y; if (!(casco > 0.05 && casco < 0.5)) casco = 0.27; }
  const alto = () => { const h = P.mesh.localToWorld(P._local('head').add(V(0, casco, 0).applyQuaternion(P._qCuerpo('head')))); return [h.x, h.y + 0.12, h.z]; };
  const DICHO = new Map(), foto = () => ({ cabeza: alto(), MP: EST.MP });
  function dicho(t) { let r = DICHO.get(t); if (!r) { pose(t); r = foto(); if (DICHO.size > 3000) DICHO.clear(); DICHO.set(t, r); if (tVe !== null && tVe !== t) pose(tVe); } return r; }
  function set(t, cam) {
    tVe = t; const f = en(t); G.visible = f > 0; if (!f && !window.VET_SIEMPRE) return; G.visible = true; const e = pose(t); BO.visible = t < (fuera + vuelta) / 2; DICHO.set(t, foto());
    if (cam) { ESF.center.set(e.q.x, 0.95, e.q.z); FR.setFromProjectionMatrix(MF.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!FR.intersectsSphere(ESF)) { G.visible = false; return; } }
    { const f = cara(t); CARA.set(f); SONRIE(f.sonrisa); } if (cam) EST.px = B.detalle(cam);
    if (window.VET_PIEZAS) { if (!PRU.length) for (const l of SIT.ORDEN) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: l === 'N' ? 0x2e8be6 : 0xeeeae0, roughness: 0.5 }), c = (x, y, z, o) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), m); q.position.set(...o); q.castShadow = true; g.add(q); }; c(SIT.PIEZA.ancho, SIT.PIEZA.alto, SIT.PIEZA.fondo, [0, 0, 0]); c(0.026, 0.11, 0.026, SIT.ASA); for (const s of [1, -1]) c(0.026, 0.02, 0.04, [0, s * 0.05, 0.06]); g.matrixAutoUpdate = false; G.parent.add(g); PRU.push([l, g]); } for (const [l, g] of PRU) { const M = agarreDe(l, t); g.visible = !!M; if (M) { g.matrix.copy(M); g.updateMatrixWorld(true); } } }
  }
  // la pieza n, en el mundo, mientras la tiene ella (en la mano, cayendo a la bolsa o dentro): desde que sale hasta que aparece en el arcón. Si no, null
  const agarreDe = (n, t) => { if (t < { R: TB.qR, S: TB.qS, T: TB.qT, N: TB.qN }[n] - 0.05 || t >= T.y8 - 0.6) return null; const r = dicho(Math.min(t, t < (fuera + vuelta) / 2 ? fuera : t)); return r.MP && r.MP[n] ? r.MP[n].clone() : null; };
  function ancla(n, t) { const r = dicho(t); if (n === 'cabeza') return r.cabeza; if (n === 'pieza') { const M = agarreDe('N', t); if (M) return [M.elements[12], M.elements[13], M.elements[14]]; return SIT.hueco(SIT.CAJA_B, 'N'); } return null; }
  return { G, set, agarre: agarreDe, ancla, B, dbg: { A, A2, A3, AB, EST, BO, ejes, VUELTA, coge, pose, cara, en, PASOS, tiempos: { tG, tL, tO, fuera, vuelta, tN0, tN1, tSuelta } } };
}
