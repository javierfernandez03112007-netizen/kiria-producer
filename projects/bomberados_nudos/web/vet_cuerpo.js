// EL CUERPO DE LA COMPAÑERA (companera.js): copia de heroe_cuerpo.js con su propio traje (compa_traje.js)
// EL CUERPO: el esqueleto por PARÁMETROS de los bomberos (sacado de projects/bomberados_pavoreal/web/gente.js, el mejor movimiento que tenemos) para que
// acopla.js, dotacion.js y vecinos.js lo compartan sin copiarlo. TODO es función pura de t.   const C = makeCuerpo(THREE, R);
//   C.bombero({ parque: 1 | 2, cuerpo, casco, era, semilla, suciedad, visera }) → P ya vestido (parque 1: marino, casco rojo · parque 2: arena, casco amarillo); hay que hacer G.add(P.G)
//   C.pon(P, q, t)   q = { x, z, yaw, suelo (altura del piso que pisa: ACERA.y, BALCON.y…; 0 = asfalto), y (altura de la cadera sobre ese piso), pel, tro (cadera y tronco: [inclina, gira, ladea]),
//        pies: { L, R } (C.pie, C.arrodilla().pie), rods ([C.arrodilla().rod]: rodillas en el suelo), cab, mira ([[t, punto Vector3 del mundo, dura], …]), L, R (capas de cada brazo: [[peso, función(P, s)], …]) }.
//        Las piernas van SIEMPRE por IK a la pisada: al mezclar dos posturas, los pies no resbalan. Los puntos (mira, agarra, señala, tiende) son del MUNDO.
//   C.mez(a, b, k, lado) mezcla dos posturas · C.pie(b, lx, lz, gy) · C.arrodilla(P, 'L'|'R', b, lx, lz, gy) → { rod, pie } · C.paso(a, b, k, h) lleva un pie de un sitio a otro
//   brazos: C.cuelga() C.corre(al) C.enRodilla('L'|'R') C.escudo() C.cubre() C.agarra(p, e, cierra) C.alzado() C.senala(p) C.duda C.tiende(p) C.susto() C.lleva(W, md, pal, codo, cierra)
//   andar: C.camino([[t, x, z], …], P.info.H, { paso, rumbo0 }) → K · C.marcha(P, K, t) → q · C.ritmo(pts, t0, t1) reparte el tiempo. Ejemplos de todo: pavoreal/web/gente.js.
// P: P.G (grupo), P.info.H (altura), P.mesh.localToWorld(P._local('head')) (sitio de un hueso), P.ik(s, W, codo), P._mano(s, dedos, palma), P._agarrar, P.puño(s, 0–1).
import { vestir, deCara } from './vet_traje.js';
import { cl, mx, sm } from './base.js';

const TAU = Math.PI * 2, Y = 'YXZ';
export const gir = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k;      // giro por el lado corto
export const on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);   // vaivén sin periodo claro (−1 a 1)
export const sube = (t, a, b, da = 0.3, db = 0.4) => sm(a, a + da, t) * (1 - sm(b, b + db, t));   // 1 entre a y b
export const rumbo = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);                              // yaw para mirar de [x, z] a [x, z]
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));

export function makeCuerpo(THREE, R) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
  const eul = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, Y)), ID = new THREE.Quaternion(), n3 = (x, y, z) => V(x, y, z).normalize();
  const del = (b, lx, lz) => [b.x + Math.cos(b.yaw) * lx + Math.sin(b.yaw) * lz, b.z - Math.sin(b.yaw) * lx + Math.cos(b.yaw) * lz];   // de un sitio {x, z, yaw} (izquierda, delante) al mundo
  // ================================================================ el esqueleto por parámetros
  const COL = [['spine05', 0.27], ['spine04', 0.22], ['spine03', 0.2], ['spine02', 0.17], ['spine01', 0.14]], CUE = [['neck01', 0.2], ['neck02', 0.2], ['neck03', 0.2], ['head', 0.4]];
  const HUE = s => ['clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist'].map(n => `${n}.${s}`).concat([1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}.${s}`)));
  const HB = { L: HUE('L'), R: HUE('R') }, sg = s => (s === 'L' ? 1 : -1), alt = P => P.info.H / 1.79;
  const UA = s => [`upperarm01.${s}`, `upperarm02.${s}`], LA = s => [`lowerarm01.${s}`, `lowerarm02.${s}`];
  function brazo(P, s, capas) {                                   // capas [[peso, función(P, s)], …]: cada una tapa a las de antes con su peso
    let i0 = 0; capas.forEach((c, i) => { if (c[0] >= 1) i0 = i; }); capas[i0][1](P, s);
    for (let i = i0 + 1; i < capas.length; i++) { const k = capas[i][0]; if (k <= 0.001) continue;
      const a = HB[s].map(n => P.bone[n].quaternion.clone()); for (const n of HB[s]) P.bone[n].quaternion.identity(); capas[i][1](P, s);
      HB[s].forEach((n, j) => { const b = P.bone[n].quaternion.clone(); P.bone[n].quaternion.copy(a[j]).slerp(b, k); }); }
  }
  // hacia dónde mira: [giro, inclinación] respecto al pecho, con los límites de un cuello con casco y máscara
  function vista(P, L, t) {
    const c = P._local('head').add(V(0, 0.08, 0.02)), Qi = P._qCuerpo('spine01').invert(), LY = 1.08;
    const an = p => { const d = P.mesh.worldToLocal(p.clone()).sub(c).applyQuaternion(Qi), a = Math.atan2(d.x, d.z), q = Math.abs(a); return [q < 2.3 ? cl(a, -LY, LY) : Math.sign(a) * LY * (Math.PI - q) / (Math.PI - 2.3), cl(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.62, 0.6)]; };
    let r = an(L[0][1]); for (const [t0, p, d = 0.42] of L.slice(1).sort((a, b) => a[0] - b[0])) { if (t <= t0) break; const b = an(p), k = sm(t0, t0 + Math.max(d, Math.hypot(b[0] - r[0], b[1] - r[1]) / 6), t); r = [mx(r[0], b[0], k), mx(r[1], b[1], k)]; } return r;     // ningún cuello pasa de ≈ 9 rad/s
  }
  const mirada = (P, q, t) => { if (!q.mx) return q.mira ? vista(P, q.mira, t) : [0, 0]; const [a, b, k] = q.mx, u = mirada(P, a, t), v = mirada(P, b, t); return [mx(u[0], v[0], k), mx(u[1], v[1], k)]; };
  const poseQ = P => { P.reset(); P.pose = 'pon'; P._ikManos = null; P._libres = []; P._quieto = false; P.rollo = null; P.agarre = null; };
  function pon(P, q, t) {
    const { l1, l2, ha } = P._pierna(), B = P.bone, rt = B.root.position, r0 = P.rest, Lm = (l1 + l2) * 0.992;
    poseQ(P); P.G.position.set(q.x, q.suelo ?? 0, q.z); P.G.rotation.set(0, q.yaw, 0); P.G.updateMatrixWorld(true);
    B.root.quaternion.copy(eul(...q.pel)); rt.copy(V(0, r0['upperleg01.L'].h.y - r0.root.h.y, r0['upperleg01.L'].h.z - r0.root.h.z).applyQuaternion(B.root.quaternion).negate()); rt.y += q.y;
    for (const [n, w] of COL) B[n].quaternion.copy(eul(q.tro[0] * w, q.tro[1] * w, q.tro[2] * w));
    // piernas: tobillos en su pisada, la cadera a la altura que dejan las rodillas apoyadas y lo que alcanzan las piernas
    const c = Math.cos(q.yaw), s0 = Math.sin(q.yaw), aC = (x, y, z) => V(c * (x - q.x) - s0 * (z - q.z), y, s0 * (x - q.x) + c * (z - q.z)), tob = {};
    for (const s of ['L', 'R']) { const f = q.pies[s]; tob[s] = P._tobillo({ A: aC(f.x, (f.y ?? 0) + ha, f.z), yaw: f.yaw - q.yaw, th: f.th, alza: f.alza }); }
    for (const r of q.rods || []) if (r.w > 0) { const H = P._local(`upperleg01.${r.s}`), K = aC(r.K.x, r.K.y, r.K.z), d2 = (H.x - K.x) ** 2 + (H.z - K.z) ** 2; rt.y += r.w * (K.y + Math.sqrt(Math.max(l1 * l1 - d2, 0.01)) - H.y); }
    for (const s of ['L', 'R']) { const H = P._local(`upperleg01.${s}`), h2 = (H.x - tob[s].x) ** 2 + (H.z - tob[s].z) ** 2, ym = tob[s].y + Math.sqrt(Math.max(Lm * Lm - h2, 0.02)) + (q.pies[s].holg || 0); if (H.y > ym) rt.y -= H.y - ym; }
    for (const s of ['L', 'R']) { const f = q.pies[s], yr = f.yaw - q.yaw, po = V(sg(s) * (0.14 + (f.ab || 0)), 0, 1).applyAxisAngle(UP, yr);
      for (const r of q.rods || []) if (r.s === s && r.w > 0) { const K = aC(r.K.x, r.K.y, r.K.z), H = P._local(`upperleg01.${s}`); po.lerp(K.sub(H.add(tob[s]).multiplyScalar(0.5)).normalize(), Math.min(1, r.w * 1.6)); }
      P._ikPierna(s, tob[s], po); P._pieQ(s, yr, f.th); }
    // cabeza y brazos
    const v = mirada(P, q, t), e = q.cab || [0, 0, 0], Qh = eul(cl(v[1] + e[0], -0.75, 0.75), cl(v[0] + e[1], -1.2, 1.2), e[2] || 0); for (const [n, w] of CUE) B[n].quaternion.copy(ID).slerp(Qh, w);
    for (const s of ['L', 'R']) brazo(P, s, q[s]);
    P.G.updateMatrixWorld(true); return P;
  }
  // mezcla de dos posturas (las pisadas y las rodillas en el suelo se dan aparte: no se mezclan)
  const giro = (a, b, k, lado) => (lado ? mx(a, a + ((((b - a) * lado % TAU) + TAU) % TAU) * lado, k) : gir(a, b, k));
  const mez = (a, b, k, lado = 0) => k <= 0 ? a : k >= 1 ? b : { ...b, x: mx(a.x, b.x, k), z: mx(a.z, b.z, k), y: mx(a.y, b.y, k), yaw: giro(a.yaw, b.yaw, k, lado), pel: lerpA(a.pel, b.pel, k), tro: lerpA(a.tro, b.tro, k),
    cab: lerpA(a.cab || [0, 0, 0], b.cab || [0, 0, 0], k), pies: k < 0.5 ? a.pies : b.pies, rods: [...(a.rods || []).map(r => ({ ...r, w: r.w * (1 - k) })), ...(b.rods || []).map(r => ({ ...r, w: r.w * k }))], mx: [a, b, k],
    L: [[1, (P, s) => brazo(P, s, a.L)], [k, (P, s) => brazo(P, s, b.L)]], R: [[1, (P, s) => brazo(P, s, a.R)], [k, (P, s) => brazo(P, s, b.R)]] };
  // pies: plano en un sitio, de rodilla (la punta de la bota apoyada detrás) y el paso de uno a otro (k 0–1)
  const pie = (b, lx, lz, gy = 0) => { const [x, z] = del(b, lx, lz); return { x, z, yaw: b.yaw + gy, th: 0, alza: 0 }; };
  function arrodilla(P, s, b, lx, lz, gy = 0, th = -1.12) {
    const { l2, ha } = P._pierna(), k = alt(P), yk = 0.108 * k, yaw = b.yaw + gy, hunde = -0.028 * k, A = P._tobillo({ A: V(0, ha, 0), yaw: 0, th, alza: hunde }), dh = Math.sqrt(Math.max(0.01, l2 * l2 - (A.y - yk) ** 2)), [x, z] = del(b, lx, lz), S0 = Math.sin(yaw), C0 = Math.cos(yaw);
    return { rod: { s, K: V(x, yk, z), w: 1 }, pie: { x: x - S0 * (dh + A.z), z: z - C0 * (dh + A.z), yaw, th, alza: hunde } };
  }
  const paso = (a, b, k, h = 0.09, lado = 0) => { if (k <= 0) return a; if (k >= 1) return b; const e = sm(0, 1, k), th = mx(a.th, b.th, sm(0.25, 0.9, k)) - 0.45 * Math.sin(Math.PI * Math.min(1, k * 1.35)) * (k < 0.74 ? 1 : 0); return { x: mx(a.x, b.x, e), z: mx(a.z, b.z, e), yaw: lado ? mx(a.yaw, b.yaw, e) : gir(a.yaw, b.yaw, e), th, alza: mx(a.alza || 0, b.alza || 0, k) + h * Math.sin(Math.PI * k), ab: mx(a.ab || 0, b.ab || 0, k), holg: mx(a.holg || 0, b.holg || 0, k) }; };

  // ---------------------------------------------------------------- brazos (espacio del cuerpo)
  const cuelga = (sw = 0, ab = 0.2, fl = 0.32) => (P, s) => { const g = sg(s); P.apuntar(UA(s), n3(ab * g, -1, sw)); P.apuntar(LA(s), n3(ab * 0.55 * g, -1, sw + fl)); P.apuntar([`wrist.${s}`], n3(0.04 * g, -1, sw * 0.8 + fl)); P.puño(s, 0.42); };
  const corre = al => (P, s) => { const g = sg(s); P.apuntar(UA(s), n3(0.24 * g, -Math.cos(al), Math.sin(al))); P.apuntar(LA(s), n3(-0.1 * g, -Math.cos(al + 1.5), Math.sin(al + 1.5))); P.apuntar([`wrist.${s}`], n3(-0.1 * g, -Math.cos(al + 1.36), Math.sin(al + 1.36))); P.puño(s, 0.8); };
  // la mano sobre un muslo (el del lado «l»), cerca de la rodilla: palma abajo, dedos hacia delante y un poco hacia dentro
  const enRodilla = (l, u = 0.86, alto = 0.112, dx = 0) => (P, s) => {
    const k = alt(P), H = P._local(`upperleg01.${l}`), K = P._local(`lowerleg01.${l}`), d = K.clone().sub(H).normalize(), n = UP.clone().addScaledVector(d, -d.y).normalize(), W = H.clone().lerp(K, u).addScaledVector(n, alto * k); W.x += dx * k;
    const md = d.clone().addScaledVector(n, -0.12).add(V(-0.35 * sg(s), 0, 0)).normalize(); P.ik(s, W.clone().addScaledVector(md, -0.075 * k).addScaledVector(n, 0.012 * k), V(sg(s), -0.25, -0.45)); P._mano(s, md, n.clone().negate()); P.puño(s, 0.34);
  };
  // el antebrazo delante de la cara, contra el calor (k 0–1: cuánto se tapa)
  const escudo = (alto = 0, fuera = 0) => (P, s) => {
    const k = alt(P), g = sg(s), Q = P._qCuerpo('spine01'); P.girar(`clavicle.${s}`, 0, -0.12 * g, 0.24 * g);
    const h = P._local('head').add(V(0, 0.1 * k, 0.05 * k)), W = h.clone().add(V((-0.085 + fuera) * g * k, (0.075 + alto) * k, 0.235 * k).applyQuaternion(Q.slerp(ID, 0.35)));
    P.ik(s, W, V(1.1 * g, -0.12, 0.35)); P._mano(s, V(-0.75 * g, 0.55, 0.12), V(0.1 * g, 0.1, 1)); P.puño(s, 0.4);
  };
  // se cubre la cara con el ANTEBRAZO, cruzado delante de los ojos: el codo fuera y alto, la mano hacia la sien contraria (de lejos, un brazo delante de la máscara; nunca «manos arriba»)
  const cubre = (alto = 0, mas = 0) => (P, s) => {
    const k = alt(P), g = sg(s), Q = P._qCuerpo('spine01').slerp(ID, 0.3), h = P._local('head').add(V(0, 0.075 * k, 0.03 * k).applyQuaternion(P._qCuerpo('head')));
    P.girar(`clavicle.${s}`, 0, -0.22 * g, 0.2 * g); P.ik(s, h.add(V((-0.055 + mas) * g * k, (0.03 + alto) * k, 0.225 * k).applyQuaternion(Q)), V(1.0 * g, 0.12, 0.25).applyQuaternion(Q)); P._mano(s, V(-1 * g, 0.16, -0.1).applyQuaternion(Q), V(0.05 * g, -0.35, 1).applyQuaternion(Q)); P.puño(s, 0.62);
  };
  // agarrado a una barra: el puño en p, eje e (mundo)
  const agarra = (p, e, cierra = 0.86, suelto = 0, estira = 0) => (P, s) => {
    P.girar(`clavicle.${s}`, 0, -0.3 * estira * sg(s), -0.22 * estira * sg(s)); const q = P.G.rotation.y, a = P.mesh.worldToLocal(p.clone()), ej = e.clone().applyAxisAngle(UP, -q).normalize(), g = sg(s), Sh = P._local(`upperarm01.${s}`), d = a.clone().sub(Sh).setY(0).normalize();
    let md = d.clone().addScaledVector(ej, -d.dot(ej)); if (md.lengthSq() < 0.05) md = V(-g, 0, 0).addScaledVector(ej, ej.x * g); md.normalize(); a.y += suelto;
    P._agarrar(s, a, md.addScaledVector(UP, -0.18), V(0, -1, 0), V(g, 0.15, -0.35), ej, cierra);
  };
  const alzado = (la = 0.22, ade = 0.12, dob = 0.12, palma = null) => (P, s) => { const g = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.42 * g); P.apuntar(UA(s), n3(la * g, 1, ade)); P.apuntar(LA(s), n3((la - dob) * g, 1, ade + 0.1)); P._mano(s, V((la - dob) * 0.8 * g, 1, ade + 0.02), palma || V(0, 0, 1)); P.puño(s, 0.12); };
  const senala = p => (P, s) => { const g = sg(s), d = P.mesh.worldToLocal(p.clone()).sub(P._local(`upperarm01.${s}`)).normalize(); P.girar(`clavicle.${s}`, 0, -0.18 * g, 0.12 * g); P.apuntar(UA(s), d.clone().add(V(0.1 * g, -0.06, 0)).normalize()); P.apuntar(LA(s), d.clone().add(V(-0.05 * g, 0.03, 0)).normalize()); P._mano(s, d, V(0, -1, 0)); P.puño(s, 0.9, true); };
  // las manos abiertas a los lados, palmas arriba: «¿dónde lo pongo?» · y la mano tendida hacia alguien
  const duda = (P, s) => { const g = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.2 * g); P.apuntar(UA(s), n3(0.42 * g, -1, 0.3)); P.apuntar(LA(s), n3(0.72 * g, 0.1, 0.75)); P._mano(s, V(0.85 * g, 0.12, 0.6), V(0, 1, 0.1)); P.puño(s, 0.16); };
  const tiende = p => (P, s) => { const g = sg(s), d = P.mesh.worldToLocal(p.clone()).sub(P._local(`upperarm01.${s}`)).normalize(); P.apuntar(UA(s), d.clone().add(V(0.12 * g, -0.42, 0)).normalize()); P.apuntar(LA(s), d.clone().add(V(-0.1 * g, 0.12, 0)).normalize()); P._mano(s, d, V(-g * 0.9, 0.45, 0)); P.puño(s, 0.14); };
  const susto = (al = 0) => (P, s) => { const g = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.25 * g); P.apuntar(UA(s), n3(0.36 * g, -1, 0.42 + al)); P.apuntar(LA(s), n3(-0.12 * g, 0.75 + al, 0.8)); P._mano(s, V(-0.1 * g, 1, 0.35), V(-0.15 * g, -0.3, 1)); P.puño(s, 0.22); };     // las manos delante, a la altura del pecho
  // la mano a un punto del mundo o del cuerpo, sin agarrar nada
  const lleva = (W, md, pal, codo, cierra = 0.3) => (P, s) => { P.ik(s, W(P), codo); P._mano(s, md, pal); P.puño(s, cierra); };

  // ================================================================ marcha: tabla del camino (sitio, rumbo, fase) y pisadas clavadas en el mundo
  const frac = x => x - Math.floor(x);
  function camino(K, H, { paso: pz = 1, salto = null, rumbo0 = null } = {}) {
    const n = K.length, k = H / 1.79, m = K.map((c, i) => { if (!i || i === n - 1) return [0, 0]; const a = K[i - 1], b = K[i + 1]; if (Math.hypot(c[1] - a[1], c[2] - a[2]) < 0.02 || Math.hypot(b[1] - c[1], b[2] - c[2]) < 0.02) return [0, 0]; return [(b[1] - a[1]) / (b[0] - a[0]), (b[2] - a[2]) / (b[0] - a[0])]; });
    const pos = t => { t = cl(t, K[0][0], K[n - 1][0]); let i = 0; while (i < n - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, f = (w, j) => w[0] * a[j + 1] + w[1] * h * m[i][j] + w[2] * b[j + 1] + w[3] * h * m[i + 1][j], A = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2], D = [6 * u2 - 6 * u, 3 * u2 - 4 * u + 1, -6 * u2 + 6 * u, 3 * u2 - 2 * u]; return [f(A, 0), f(A, 1), f(D, 0) / h, f(D, 1) / h]; };
    const dt = 1 / 120, t0 = K[0][0], N = Math.max(3, Math.ceil((K[n - 1][0] - t0) / dt) + 2), C = {}; for (const c of ['x', 'z', 'v', 'ru', 'ap', 'L', 'km', 'kr', 'F']) C[c] = new Float64Array(N);
    let ru = null; for (let i = 0; i < N; i++) { const [x, z, vx, vz] = pos(t0 + i * dt), v = Math.hypot(vx, vz); if (v > 0.12) { const r = Math.atan2(vx, vz); ru = ru === null ? r : gir(ru, r, 1); } C.x[i] = x; C.z[i] = z; C.v[i] = v; C.ru[i] = ru ?? NaN; C.km[i] = sm(0.08, 0.55, v); C.kr[i] = sm(1.9, 2.5, v); }
    { let r0 = rumbo0; for (let i = 0; i < N && r0 === null; i++) if (!Number.isNaN(C.ru[i])) r0 = C.ru[i]; for (let i = 0; i < N && Number.isNaN(C.ru[i]); i++) C.ru[i] = r0 ?? 0; }
    const suave = (a, tau) => { const c = 1 - Math.exp(-dt / tau); for (let i = 1; i < N; i++) a[i] = a[i - 1] + (a[i] - a[i - 1]) * c; for (let i = N - 2; i >= 0; i--) a[i] = a[i + 1] + (a[i] - a[i + 1]) * c; };
    suave(C.km, 0.05); suave(C.kr, 0.12); suave(C.ru, 0.07);
    const D0 = new Float64Array(N); for (let i = 1; i < N; i++) D0[i] = D0[i - 1] + Math.hypot(C.x[i] - C.x[i - 1], C.z[i] - C.z[i - 1]); const DT = D0[N - 1], bor = (i, d) => sm(0, d * k, Math.min(D0[i], DT - D0[i])); for (let i = 0; i < N; i++) { C.km[i] *= bor(i, 0.3); C.kr[i] *= bor(i, 0.6); }     // en los extremos: de pie, los dos pies planos
    const dF = i => C.v[i] / C.L[i] * dt; for (let i = 0; i < N; i++) { C.ap[i] = mx(0.62, 0.36, C.kr[i]); C.L[i] = pz * mx(1.35 * k * cl(0.5 + 0.5 * C.v[i] / 1.3, 0.5, 1.12), 2.4 * k * cl(C.v[i] / 3.4, 0.62, 1.4) ** 0.75, C.kr[i]) * mx(0.55, 1, sm(0.1, 1.4 * k, DT - D0[i])) * mx(0.75, 1, sm(0, 1 * k, D0[i])); }
    // la fase se estira un poco para que al parar queden los dos pies en el suelo y, si hay salto (un vuelo de «d» s centrado en «t»), para que caiga ahí
    const suma = (a, b) => { let F = 0; for (let i = a; i <= b; i++) F += dF(i); return F; }, ajusta = (F, r) => Math.max(r > 0.3 ? r : 0.5 + r, Math.ceil((F - r) / 0.5 - 0.25) * 0.5 + r) / Math.max(F, 1e-3), ia = salto ? Math.round((salto.t - salto.d / 2 - t0) / dt) : N - 1, ib = salto ? Math.round((salto.t + salto.d / 2 - t0) / dt) : N;
    const e1 = ajusta(suma(1, ia), salto ? C.ap[ia] : 0.06), e2 = salto ? ajusta(suma(ib + 1, N - 1), 0.06) : 1; let F = 0; for (let i = 1; i < N; i++) { F += i <= ia ? dF(i) * e1 : i <= ib ? (0.5 - C.ap[ia]) / (ib - ia) : dF(i) * e2; C.F[i] = F; }
    const en = t => { const u = cl((t - t0) / dt, 0, N - 1), i = Math.min(N - 2, Math.floor(u)), f = u - i, g = a => a[i] + (a[i + 1] - a[i]) * f, o = {}; for (const c in C) o[c] = g(C[c]); const w = salto ? cl(1 - (2 * (t - salto.t) / salto.d) ** 2) : 0; o.vuelo = w; o.alto = salto ? w * 9.81 / 8 * salto.d ** 2 : 0; return o; };
    const tF = f => { const A = C.F; if (f <= A[0]) return t0; if (f > A[N - 1]) return null; let lo = 0, hi = N - 1; while (hi - lo > 1) { const q = (lo + hi) >> 1; if (A[q] >= f) hi = q; else lo = q; } return t0 + (lo + (A[hi] > A[lo] ? (f - A[lo]) / (A[hi] - A[lo]) : 0)) * dt; };
    return { t0, t1: K[n - 1][0], en, tF, k, pos };
  }
  function pisada(P, C, s, f) {                                    // dónde apoya el pie s en la fase f (mundo)
    const tt = C.tF(f), q = C.en(tt ?? C.t1), fw = P.rest['upperleg01.L'].h.z + 0.02 + mx(0.42, 0.3, q.kr) * q.ap * q.L * q.km * (tt === null ? 0 : 1), sd = sg(s) * mx(0.1, 0.075, q.kr * q.km) * C.k, c = Math.cos(q.ru), n = Math.sin(q.ru);
    return { x: q.x + c * sd + n * fw, z: q.z - n * sd + c * fw, yaw: q.ru + sg(s) * 0.09 };
  }
  function marcha(P, C, t) {                                       // postura q en el instante t del camino C
    const e = C.en(t), { km, kr, ap, F } = e, k = C.k, r0 = P.rest, c = Math.cos(TAU * F), pies = {}, talon = mx(0.22, 0.1, kr), punta = 0.88, alza = mx(0.05, 0.21, kr) * k;
    for (const [s, off] of [['R', 0], ['L', 0.5]]) {
      const Fl = F + off, n0 = Math.floor(Fl), ps = Fl - n0, A = pisada(P, C, s, n0 - off), f = { ...A, th: 0, alza: 0, holg: 0 };
      if (ps < ap) { const u = ps / ap; f.th = (talon * (1 - sm(0, 0.22, u)) - punta * sm(0.5, 1, u)) * km; f.holg = mx(0.2 * sm(0.8, 1, u), 0.34 * sm(0.45, 0.95, u), kr) + 0.035 * (1 - sm(0, 0.2, u)); }
      else { const B = pisada(P, C, s, n0 + 1 - off), w = (ps - ap) / (1 - ap), u = sm(0, 1, w), am = Math.max(km, 0.5); f.x = mx(A.x, B.x, u); f.z = mx(A.z, B.z, u); f.yaw = gir(A.yaw, B.yaw, u); f.alza = alza * Math.sin(Math.PI * w ** 0.8) * am; f.th = mx(-punta * km, talon * km, sm(0.15, 0.9, w)); f.holg = (0.2 + 3 * f.alza) * (1 - sm(0.55, 1, w)) + 0.035 * sm(0.55, 1, w); f.alza += e.alto + 0.13 * e.vuelo * k; f.holg += 0.3 * e.vuelo; }
      pies[s] = f;
    }
    const y = P._techo(F, ap, km, kr) + r0['upperleg01.L'].h.y - r0.root.h.y + e.alto, lat = -0.022 * k * km * (1 - 0.55 * kr) * Math.cos(TAU * (F - ap / 2)), am = km;
    const br = g => { const sw = g * c * am; return kr <= 0.001 ? [[1, cuelga(0.38 * sw)]] : [[1, cuelga(0.38 * sw)], [kr, corre(0.66 * sw - 0.12)]]; };
    return { x: e.x + Math.cos(e.ru) * lat, z: e.z - Math.sin(e.ru) * lat, yaw: e.ru, y, pel: [mx(0.02, 0.1, kr) * km, 0.09 * c * am, 0.035 * km * Math.cos(TAU * (F - ap / 2))], tro: [mx(0.05, 0.17, kr) * km + 0.12 * e.vuelo, -mx(0.15, 0.25, kr) * c * am, -0.03 * km * Math.cos(TAU * (F - ap / 2))],
      cab: [mx(-0.02, -0.12, kr) * km, mx(0.05, 0.14, kr) * c * am, 0], pies, rods: [], L: br(1), R: br(-1), est: e };
  }
  // claves con el tiempo repartido por la distancia; el primer y el último tramo, más despacio (arranque y frenada)
  const ritmo = (pts, t0, t1, a = 1.45, b = 1.5) => { const D = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) * (i === 0 ? a : i === pts.length - 2 ? b : p[2] || 1)), S0 = D.reduce((x, y) => x + y, 0); let s = 0; return pts.map((p, i) => { if (i) s += D[i - 1]; return [mx(t0, t1, s / S0), p[0], p[1]]; }); };

  // ================================================================ la ropa: verdugo, letras del faldón y etiquetas de la botella
  const verdugo = P => { const m = P.prendas.piel, f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'if (abs(vBp.x) > 0.105 && abs(vBp.x) < 0.38 && vBp.y > 1.0) discard; /* el hombro y el brazo de debajo: con el brazo cruzado asomaban por la chaqueta */ \ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.020, 0.021, 0.025), smoothstep(0.028, 0.034, abs(vBp.x)));\n#include <roughnessmap_fragment>'); }; m.customProgramCacheKey = () => 'compa_verdugo'; P.prendas.guantes.roughness = 1.25; };     // el verdugo tapa la cara hasta la máscara; guante de cuero, mate
  // letras reflectantes en el faldón de atrás y etiquetas en la botella (con la letra Inter que ya ha cargado scene.js)
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }, azar = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const LET = lienzo(1024, 160, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '700 150px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.setTransform(970 / x.measureText('BOMBEROS').width, 0, 0, 1, w / 2, h / 2 + 8); x.fillText('BOMBEROS', 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = 'rgba(0,0,0,0.55)'; for (let i = 0; i < 90; i++) x.fillRect(azar(i) * w, azar(i + 200) * h, 2 + azar(i + 400) * 22, 1 + azar(i + 600) * 4); });
  const ETI = lienzo(512, 560, (x, w, h) => { const R0 = (a, b, c, d, r) => { x.beginPath(); x.roundRect(a, b, c, d, r); x.fill(); }, tx = (t, X, Y, px, c = '#16181b', al = 'left') => { x.fillStyle = c; x.textAlign = al; x.font = `700 ${px}px Inter`; x.fillText(t, X, Y); };
    x.fillStyle = '#d9dad6'; R0(6, 6, w - 12, h - 12, 26); x.fillStyle = '#1f4f8f'; R0(6, 6, w - 12, 96, 26); x.fillRect(6, 60, w - 12, 42); tx('AIRE RESPIRABLE', w / 2, 74, 50, '#f2f3f1', 'center'); tx('300', 34, 236, 128); tx('bar', 262, 236, 62); tx('6,8 L', 34, 330, 78); x.fillStyle = '#2f8f46'; x.save(); x.translate(408, 290); x.rotate(Math.PI / 4); x.fillRect(-56, -56, 112, 112); x.restore(); tx('2', 408, 312, 62, '#f2f3f1', 'center');
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(20,22,26,0.72)'; x.fillRect(34, 376 + i * 22, 180 + azar(i + 9) * 110, 9); } for (let i = 0; i < 34; i++) { x.fillStyle = '#16181b'; x.fillRect(352 + i * 3.6, 392, 1 + azar(i + 50) * 2.2, 92); } x.fillStyle = 'rgba(60,52,40,0.5)'; for (let i = 0; i < 160; i++) x.fillRect(azar(i + 300) * w, azar(i + 700) * h, 3 + azar(i) * 46, 1 + azar(i + 5) * 3.4); });
  ETI.colorSpace = THREE.SRGBColorSpace; const mE = new THREE.MeshPhysicalMaterial({ map: ETI, alphaTest: 0.5, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  function rotula(P) {
    const k = alt(P); let bot = null; P.G.traverse(o => { if (o.isMesh && o.geometry.type === 'CapsuleGeometry') bot = o; });
    if (bot) for (const [y, h, a, g, v1] of [[0.057, 0.128, 1.5, -0.42, 1], [-0.115, 0.05, 1.2, -0.7, 0.36]]) { const q = new THREE.CylinderGeometry(0.0797, 0.0797, h, 28, 1, true, Math.PI + g - a / 2, a), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * v1); const m = new THREE.Mesh(q, mE); m.position.y = y * k; m.receiveShadow = true; bot.add(m); }
    const t = P.traje && P.traje[0]; if (!t) return; const m = t.material.clone(), f0 = t.material.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.uniforms.uLet = { value: LET }; s.uniforms.uKb = { value: k };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; uniform sampler2D uLet; uniform float uKb; float letra;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 q = vec2(0.5 - vRp.x / (0.36 * uKb), 0.5 + (vRp.y - 0.862 * uKb) / (0.056 * uKb)); letra = vRp.z < 0.0 && min(q.x, q.y) > 0.0 && max(q.x, q.y) < 1.0 ? texture2D(uLet, q).r * 0.9 : 0.0; vec2 qf = vec2(0.5 + (vRp.x + 0.114 * uKb) / (0.100 * uKb), 0.5 + (vRp.y - 1.335 * uKb) / (0.024 * uKb)); float enP = vRp.z > 0.0 ? step(max(abs(qf.x - 0.5) / 0.56, abs(qf.y - 0.5) / 0.78), 1.0) : 0.0; if (enP > 0.0) { diffuseColor.rgb = vec3(0.022, 0.026, 0.036); letra = min(qf.x, qf.y) > 0.0 && max(qf.x, qf.y) < 1.0 ? texture2D(uLet, qf).r * 0.95 : 0.0; } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.62, 0.63), letra); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, letra);'); };
    m.customProgramCacheKey = () => 'compa_letras'; t.material = m;
  }
  // la bota: la caña del cuerpo de debajo sube hasta media pantorrilla y asomaba por la tela (picos negros junto a la banda baja): se corta a la altura del tobillo, dentro de la pernera, y se afina · suela y puntera de goma
  function bota(P) {
    const m = P.prendas.botas, f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey(), k = alt(P), n = x => (x * k).toFixed(4);
    m.onBeforeCompile = (s, q) => { f0.call(m, s, q); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBo;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvBo = position; transformed -= normal * 0.011 * smoothstep(${n(0.10)}, ${n(0.16)}, position.y);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBo;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vBo.y > ${n(0.20)}) discard;`)
        .replace('#include <roughnessmap_fragment>', `float kSu = 1.0 - smoothstep(${n(0.024)}, ${n(0.027)}, vBo.y), kPo = smoothstep(${n(0.15)}, ${n(0.17)}, vBo.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.034, 0.032, 0.029), max(kSu, 0.6 * kPo)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.10, 0.066), 0.10 * (1.0 - smoothstep(0.0, ${n(0.055)}, vBo.y)));\n#include <roughnessmap_fragment>\nroughnessFactor = mix(max(roughnessFactor, 0.50), 0.85, max(kSu, 0.5 * kPo));`); };
    m.customProgramCacheKey = () => k0 + '|compa_bota'; deCara(m);
  }
  // los dos parques: el 1 pone el camión y las mangueras rojas (racor Barcelona); el 2, las amarillas (racor Storz)
  const PARQUE = { 1: { color: 0x232b3d, casco: 0xb3221a }, 2: { color: 0x9a8258, casco: 0xf2c21a } };
  function bombero({ parque = 1, cuerpo = 'hombre', casco, era = false, semilla = 1, suciedad = 0.55, visera = false, color, guantes = 0x4a4034, hunde = 1, ...mas } = {}) {
    const q = PARQUE[parque], P = R.bombero({ era: false, traje: 'arena', cuerpo, casco: casco ?? q.casco, visera, guantes, ...mas }); vestir(P, { era, mascara: 'cara', casco: casco ?? q.casco, color: color ?? q.color, semilla, suciedad, hunde }); P.sem = semilla; bota(P); deCara(P.prendas.guantes); deCara(P.prendas.verdugo); rotula(P); return P;
  }
  return { V, UP, ID, eul, n3, del, alt, sg, UA, LA, brazo, vista, mirada, poseQ, pon, giro, mez, pie, arrodilla, paso, cuelga, corre, enRodilla, escudo, cubre, agarra, alzado, senala, duda, tiende, susto, lleva, camino, pisada, marcha, ritmo, verdugo, rotula, lienzo, bombero };
}
