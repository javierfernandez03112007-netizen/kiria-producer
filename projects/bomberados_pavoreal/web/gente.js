// LA GENTE de «¿Un pavo real?»: TÚ (B1), sus dos compañeros junto a los surtidores (B2, B3) y cuatro curiosos.
//   makeGente(THREE, R, { scene, S, T, M }) → { G, set(t, cam), ancla('tu'), donde(t) }
// Las personas son las del kit (R.bombero + vestir, R.curioso), pero se mueven con un esqueleto propio por PARÁMETROS del mundo:
//   pon(P, q)   q = { x, z, yaw, y (altura de la cadera), pel, tro (cadera y tronco: [inclina, gira, ladea]), pies: { L, R }, rods (rodillas en el
//               suelo), mira ([[t, punto, dura], …]), L, R (capas de cada brazo: [[peso, función], …]) }. Las piernas van SIEMPRE por IK a la pisada:
//               al mezclar dos posturas, los pies no resbalan.
//   camino()    marcha y carrera por unas claves [t, x, z], con las pisadas clavadas en el mundo y un salto (la manguera).
// Retoques sobre el kit, sin tocarlo: verdugo hasta la máscara, BOMBEROS en el faldón y etiquetas en la botella (verdugo, rotula).
// TODO es función pura de t. En el rebobinado, TÚ es una cinta: se graba de PD a P1 y se pasa al revés.
import { vestir } from '../../../bomberados/plantillas/realismo/traje.js';
import { SITIOS, MANGUERA, LETRAS, COPA, VOLANTE, FUEGO2 } from './sitios.js';
import { cl, mx, sm, pr, e3, eO } from './estado.js';

const TAU = Math.PI * 2, Y = 'YXZ';
const gir = (a, b, k) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k;             // giro por el lado corto
const on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);   // vaivén sin periodo claro (−1 a 1)
const sube = (t, a, b, da = 0.3, db = 0.4) => sm(a, a + da, t) * (1 - sm(b, b + db, t));          // 1 entre a y b
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));

export async function makeGente(THREE, R, { scene, S, T, M }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TB = S.TB, G = new THREE.Group(); G.name = 'gente'; scene.add(G);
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
    poseQ(P); P.G.position.set(q.x, 0, q.z); P.G.rotation.set(0, q.yaw, 0); P.G.updateMatrixWorld(true);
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

  // ================================================================ las personas
  await R.cargarCuerpos();
  const verdugo = P => { const m = P.prendas.piel, f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.020, 0.021, 0.025), smoothstep(0.028, 0.034, abs(vBp.x)));\n#include <roughnessmap_fragment>'); }; m.customProgramCacheKey = () => 'piel2_verdugo'; P.prendas.guantes.roughness = 1.25; };     // el verdugo tapa la cara hasta la máscara; guante de cuero, mate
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
    const t = P.traje && P.traje[0]; if (!t) return; const m = t.material.clone(); m.onBeforeCompile = s => { s.uniforms.uLet = { value: LET }; s.uniforms.uKb = { value: k };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; uniform sampler2D uLet; uniform float uKb; float letra;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 q = vec2(0.5 - vRp.x / (0.36 * uKb), 0.5 + (vRp.y - 0.897 * uKb) / (0.056 * uKb)); letra = vRp.z < 0.0 && min(q.x, q.y) > 0.0 && max(q.x, q.y) < 1.0 ? texture2D(uLet, q).r * 0.9 : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.62, 0.63), letra); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, letra);'); };
    m.customProgramCacheKey = () => 'traje_letras'; t.material = m;
  }
  const bom = (cuerpo, casco, semilla, suciedad) => { const P = R.bombero({ era: false, traje: 'arena', cuerpo, casco, visera: false, guantes: 0x4a4034 }); vestir(P, { era: true, casco, semilla, suciedad }); P.sem = semilla; verdugo(P); rotula(P); G.add(P.G); return P; };
  const B1 = bom('hombre_alto', 0xf2c21a, 2, 0.7), B2 = bom('hombre', 0xa81d16, 3, 0.8), B3 = bom('hombre_ancho', 0xf2c21a, 5, 0.6);
  const CUR = [{ seed: 11, cuerpo: 'hombre', manga: 'larga', abrigo: true, arriba: 0x2c5878, abajo: 0x6b6151, zapatos: 0xe9e9e6 }, { seed: 4, cuerpo: 'mujer', manga: 'larga', abrigo: false, arriba: 0xc9c2b4, abajo: 0x2b3954, zapatos: 0xe9e9e6 },
    { seed: 7, cuerpo: 'hombre_ancho', manga: 'larga', abrigo: false, arriba: 0x8a352c, abajo: 0x3a3a3c, zapatos: 0x1c1c1c }, { seed: 19, cuerpo: 'mujer', manga: 'larga', abrigo: true, arriba: 0x9c7f35, abajo: 0x4a5568, zapatos: 0xd8d4cc }].map(o => { const P = R.curioso(o); P.sem = o.seed; if (P.movil) P.movil.visible = false; G.add(P.G); return P; });

  // ================================================================ TÚ
  const at = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]), k1 = alt(B1), v2 = a => ({ x: a[0], z: a[1] });
  const P1 = { ...v2(SITIOS.P1), yaw: at(SITIOS.P1, [0.2, -2]) }, P2 = { ...v2(SITIOS.P2), yaw: at(SITIOS.P2, [-1.2, -14]) };
  const PA = [mx(SITIOS.PD[0], 0, 0.27), mx(SITIOS.PD[1], 0.09, 0.3)], PD = { x: PA[0], z: PA[1], yaw: at(PA, [-0.02, 0.09]) };     // de rodillas junto al aparato, al alcance del asa
  const asa = t => { const e = M && M.equipo; if (e && e.asa) return [e.asa().clone(), e.asaEje ? e.asaEje().clone() : V(0, 0, 1)]; const a = S.aparato(t), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.g)); return [V(0, 0.155, 0.11).applyQuaternion(q).add(V(...a.p)), V(0, 0, 1).applyQuaternion(q)]; };
  const F = { izq: V(-9, 4, -14), cen: V(0.5, 6, -14), der: V(9, 5, -14), copa: V(COPA.x, 10, COPA.z), agua: V(0, 7.5, 0), aguaI: V(-7.5, 2.5, 0), aguaD: V(7.5, 2.5, 0), tubo: V(0, 0.2, 0), camion: V(VOLANTE[0], 1.6, VOLANTE[2] + 0.5), nuevo: V(mx(FUEGO2.x0, FUEGO2.x1, 0.5), 1.6, FUEGO2.z0 + 1), nuevoD: V(6, 1.8, FUEGO2.z0 + 2), nuevoI: V(-11, 1.8, FUEGO2.z0 + 2), A: V(LETRAS.A[0], 1, LETRAS.A[2]), B: V(...LETRAS.B), C: V(LETRAS.C[0], 0.6, LETRAS.C[2]), pinar: V(-1, 4, -14) };

  // --- 1 · agachado en P1, detrás de la cola de agua
  const r1 = arrodilla(B1, 'R', P1, -0.13, 0.05, -0.08), l1 = { ...pie(P1, 0.17, 0.5, 0.14), ab: 0.12 };
  const VISTA1 = [[-9, F.cen], [0.15, F.izq], [TB.copa + 0.05, F.copa, 0.22], [T.gasolina, F.agua, 0.6], [T.solo, F.tubo, 0.5], [T.pavo + 0.2, F.agua, 0.6], [T.llama - 0.1, F.izq, 0.5], [T.verdad - 0.1, F.der, 0.6], [T.esta - 0.05, F.agua, 0.5], [T.protegerte - 0.35, V(3.4, 5.6, 0), 0.8]];
  function enP1(t, r) {
    const calor = Math.max(sube(t, TB.copa, T.gasolina + 0.25, 0.16, 0.6), 0.9 * sube(t, T.verdad + 0.32, T.esta + 0.15, 0.3, 0.5)), enc = 0.75 * sube(t, TB.copa, TB.copa + 0.7, 0.14, 0.8), esc = Math.max(calor, enc), sereno = sm(T.esta + 0.05, T.protegerte - 0.1, t);
    const [x, z] = del(P1, 0.03 + 0.018 * on(r, 1, 0.13) + 0.03 * sube(t, T.llama, T.verdad, 0.6, 0.6), -0.06 - 0.16 * enc + 0.012 * on(r, 2, 0.21)), re = Math.sin(r * TAU / 2.6), gira = 0.2 * (sube(t, T.llama, T.verdad, 0.5, 0.6) - sube(t, T.verdad, T.esta, 0.5, 0.5));
    return { x, z, yaw: P1.yaw, y: 0.5, pel: [0.2 + 0.16 * enc - 0.05 * sereno, 0.04 * on(r, 4, 0.09) + 0.3 * gira, 0.02 * on(r, 5, 0.12)], tro: [0.34 + 0.34 * enc - 0.17 * sereno + 0.014 * re, 0.05 * on(r, 6, 0.1) + 0.7 * gira, 0.03 * on(r, 7, 0.15)], cab: [0.16 * enc, 0, 0.04 * on(r, 8, 0.17)],
      pies: { L: l1, R: r1.pie }, rods: [r1.rod], mira: VISTA1, L: [[1, enRodilla('L')], [esc, cubre(0.015 * on(r, 9, 0.5))]], R: [[1, enRodilla('L', 0.62, 0.125, -0.05)]] };
  }

  // --- 2 · la cinta: de PD a P1 a la carrera; en el rebobinado se pasa al revés
  const c0 = [PD.x + 0.06, PD.z + 0.1], f1 = [P1.x - 0.42, P1.z - 0.62], C1 = camino(ritmo([c0, [mx(c0[0], f1[0], 0.18), mx(c0[1], f1[1], 0.22)], [mx(c0[0], f1[0], 0.64), mx(c0[1], f1[1], 0.66)], f1], 0, 1.75, 1.6, 1.7), B1.info.H);     // se para un paso antes de P1, a la izquierda: al pasarla al revés, se levanta y se vuelve sin salirse del cuadro
  const dRe = (() => { for (let u = 0.5; u < TB.reb1 - TB.reb0; u += 1 / 480) if (S.alza(TB.reb0 + u) > 0.012) return u; return TB.reb1 - TB.reb0 - 0.05; })();     // tiene que estar de rodillas, con la mano en el asa, cuando el aparato empieza a subir
  const CIN = [[-3, 2.35], [0, 2.35], [0.05, 2.33], [0.4, 1.6], [0.79, 0.16], [1, -0.55], [4, -0.55]],     // [parte del rebobinado, s de la cinta]: se levanta y se vuelve, corre de espaldas y se arrodilla
    tau = t => { let s = 0; for (let j = -3; j <= 3; j++) { const u = (t - TB.reb0 + j * 0.011) / dRe; let i = 0; while (CIN[i + 1][0] < u && i < CIN.length - 2) i++; s += mx(CIN[i][1], CIN[i + 1][1], cl((u - CIN[i][0]) / (CIN[i + 1][0] - CIN[i][0]))); } return s / 7; };
  const r2 = arrodilla(B1, 'L', PD, 0.15, 0.03, 0.12), d2 = { ...pie(PD, -0.25, 0.36, -0.42), ab: 0.1 };
  function enPD(t) {                                               // de rodillas junto al aparato: la izquierda en el asa, la derecha en la rodilla
    const u = S.alza(t), [p, e] = asa(t), r = t, sol = sm(TB.suelta, TB.suelta + 0.14, t), [x, z] = del(PD, 0.02 + 0.03 * (1 - u), mx(0.1, -0.04, u)), g = sm(TB.pon - 0.02, TB.pon + 0.1, t) * (1 - sm(TB.pon + 0.1, TB.pon + 0.35, t));
    return { x, z, yaw: PD.yaw, y: 0.5, pel: [mx(0.62, 0.3, u) + 0.02 * g, mx(-0.1, 0.02, u), mx(0.1, 0.03, u)], tro: [mx(0.62, 0.3, u) + 0.01 * Math.sin(r * TAU / 2.6), mx(-0.34, -0.1, u), mx(0.2, 0.06, u)], cab: [0, 0, 0], pies: { L: r2.pie, R: d2 }, rods: [r2.rod], mira: [[-9, V(0, 0.2, 0.1)]],
      L: [[1, agarra(p, e, mx(0.86, 0.2, sol), 0.05 * sol, 1 - 0.7 * u)]], R: [[1, enRodilla('R', 0.9)]] };
  }
  function cinta(t) {
    const w = tau(t), q = marcha(B1, C1, w); q.mira = [[-9, V(-3, 1.2, 12)]];
    if (w < 0.42) { const k = 1 - sm(-0.5, 0.42, w), a = enPD(t), m = mez(q, a, k); m.pies = { L: paso(r2.pie, q.pies.L, pr(w, -0.42, 0.3)), R: paso(d2, q.pies.R, pr(w, -0.2, 0.25)) }; m.rods = [{ ...r2.rod, w: 1 - sm(-0.5, -0.3, w) }]; m.y = mx(q.y, 0.6, k); m.tro = [m.tro[0] + 0.3 * k * (1 - k) * 4 * 0.6, m.tro[1], m.tro[2]]; return m; }     // sale de la rodilla ya corriendo, sin ponerse firme
    if (w > 1.42) { const k = sm(1.56, 2.34, w), a = enP1(TB.reb0, TB.reb0), m = mez(q, a, k, -1); m.yaw = giro(q.yaw, a.yaw, sm(1.42, 2.12, w), -1); m.pies = { L: paso(q.pies.L, l1, pr(w, 1.62, 0.36)), R: paso(q.pies.R, r1.pie, pr(w, 1.86, 0.36)) }; m.rods = [{ ...r1.rod, w: sm(2.08, 2.33, w) }]; m.y = mx(q.y, 0.52, k); return m; }     // al revés: primero se incorpora, de espaldas, y luego se vuelve
    return q;
  }

  // --- 3 · suelta el asa y se levanta con peso: la mano en la rodilla, primero sube la cadera y luego se endereza; retrocede hasta PR (la marcha hacia delante, pasada al revés) y pide agua al de la bomba
  const D3 = TB.abre - TB.suelta, dA = cl(0.45 * D3, 0.5, 0.72), PR0 = [0.95, 1.9], S3 = [PD.x + 0.1, PD.z + 0.16], t3a = TB.suelta + dA, C2 = camino([[0, ...PR0], [TB.abre + 0.12 - t3a, ...S3]], B1.info.H, { paso: 0.8 }), t3 = t => C2.t1 - (t - t3a), f20 = marcha(B1, C2, -1).pies;
  const PR = { ...v2(PR0), yaw: C2.en(0).ru };
  function aPR(t) {
    const w = t3(t), q = marcha(B1, C2, w), u = (t - TB.suelta) / dA, pide = sm(t3a + 0.08, t3a + 0.4, t), lat = sm(t3a + 0.02, t3a + 0.45, t), al = Math.sin((t - TB.suelta) * TAU * 1.5);
    q.mira = [[-9, V(0, 0.2, 0.1)], [t3a - 0.06, F.camion, 0.35], [TB.abre + 0.02, F.tubo, 0.2]]; q.tro = [q.tro[0], q.tro[1] - 0.45 * lat, q.tro[2]]; q.R = [...q.R, [pide, alzado(0.24 + 0.1 * al, 0.1, 0.14 + 0.05 * al)]];
    if (u < 1.25) {
      const a = enPD(t), k = sm(0.34, 1.2, u), m = { ...mez(a, q, k) }, kx = sm(0.12, 1.0, u), at0 = TB.suelta;
      m.x = mx(a.x, q.x, kx); m.z = mx(a.z, q.z, kx); m.yaw = gir(a.yaw, q.yaw, sm(0.4, 1.15, u)); m.y = mx(0.54, q.y, sm(0.14, 1.02, u)); m.rods = [{ ...r2.rod, w: 1 - sm(0.12, 0.36, u) }];
      m.pies = { L: paso(r2.pie, q.pies.L, pr(t, at0 + 0.2 * dA, 0.44 * dA), 0.05), R: paso(d2, q.pies.R, pr(t, at0 + 0.8 * dA, 0.45 * dA), 0.07) };
      m.L = [[1, (P, s) => brazo(P, s, a.L)], [sm(0.16, 0.46, u), enRodilla('L', 0.52, 0.118, 0.02)], [sm(0.68, 1.1, u), (P, s) => brazo(P, s, q.L)]]; m.R = [[1, (P, s) => brazo(P, s, a.R)], [sm(0.66, 1.0, u), (P, s) => brazo(P, s, q.R)]];     // cada mano empuja en su pierna hasta que está casi de pie
      return m;
    }
    return q;
  }

  // --- 4 · sale el agua: se echa atrás, se tapa y mira cómo se abre la cola
  const RT = [[0, 0, 0], [0.5, 0.33, 0.06], [1.0, 0.66, 0.12], [1.44, 0.96, 0.16]].map(([a, b, y]) => ({ x: PR.x + a, z: PR.z + b, yaw: PR.yaw + y })), PR2 = RT[3], t4 = [TB.abre + 0.02, TB.abre + 0.58, Math.max(TB.abre + 1.2, T.abanico - 0.2)], gR = RT.map((b, i) => (i ? { L: pie(b, 0.15, 0.1, 0.16), R: pie(b, -0.15, -0.12, -0.32) } : f20)), g0 = gR[3];     // recula en tres veces, sin dejar de mirar el agua
  const VISTA4 = [[-9, F.tubo], [TB.abre + 0.25, F.agua, 0.5], [T.cola + 0.25, F.aguaI, 0.55], [T.abanico + 0.1, F.agua, 0.5], [T.abanico + 0.65, F.aguaD, 0.55], [T.proteccion + 0.1, V(-3, 2.6, 12), 0.4]];
  const recula = t => { const K = t4.map((a, i) => sm(a, a + [0.46, 0.62, 0.62][i], t)); return { mov: K.reduce((m, k) => Math.max(m, 4 * k * (1 - k)), 0), en: c => K.reduce((v, k, i) => v + (RT[i + 1][c] - RT[i][c]) * k, RT[0][c]) }; };
  function enPR(t) {
    const g = eO(pr(t, TB.abre + 0.02, 0.24)) * (1 - 0.72 * sm(TB.abre + 0.4, TB.abre + 1.1, t)), esc = sube(t, TB.abre + 0.03, T.cola + 0.12, 0.16, 0.6), es2 = sube(t, TB.abre + 0.02, T.abanico + 0.3, 0.18, 0.7), re = Math.sin(t * TAU / 2.6), pu = sube(t, T.proteccion - 0.05, T.g180 - 0.35, 0.3, 0.3), ab = sube(t, T.cola + 0.5, T.proteccion - 0.3, 0.6, 0.5);
    const { mov, en } = recula(t), pasos = (s, d) => t4.reduce((p, a, i) => paso(p, gR[i + 1][s], pr(t, a + (i ? d * 1.35 : d), i ? 0.3 : 0.25), 0.07), gR[0][s]);
    const q = { x: en('x') + 0.02 * on(t, 1, 0.16), z: en('z') + 0.04 * g, yaw: en('yaw'), y: 0.985 * k1 - 0.1 * g - 0.03 * mov, pel: [0.05 + 0.1 * g, 0.03 * on(t, 2, 0.12), 0.02 * on(t, 3, 0.14)], tro: [0.06 + 0.2 * g - 0.12 * ab + 0.05 * mov + 0.012 * re, 0.05 * on(t, 4, 0.11) + 0.3 * pu, 0.02 * on(t, 5, 0.13)], cab: [0.12 * g, 0, 0.03 * on(t, 6, 0.19)],
      pies: { L: pasos('L', 0.22), R: pasos('R', 0.01) }, rods: [], mira: VISTA4,
      L: [[1, cuelga(0.12 + 0.05 * on(t, 7, 0.2), 0.36, 0.62)], [esc, cubre(0.015 * on(t, 8, 0.9))]], R: [[1, alzado(0.24, 0.1, 0.14)], [sm(TB.abre, TB.abre + 0.18, t), cuelga(0.05 * on(t, 9, 0.2), 0.24, 0.42)], [es2, cuelga(0.34, 0.55 + 0.04 * on(t, 10, 0.7), 0.8)], [pu, alzado(0.3, 0.05, 0.2)]] };
    const k0 = sm(TB.abre, TB.abre + 0.22, t); if (k0 >= 1) return q; const m = mez(aPR(t), q, k0); m.pies = q.pies; m.rods = []; return m;
  }

  // --- 5 · corre a P2 por la izquierda de la marquesina y salta la manguera
  const t5a = T.g180 + 0.12, t5b = Math.max(t5a + 3.2, T.es - 0.62), pts5 = [[PR2.x, PR2.z], [mx(PR2.x, -1.2, 0.5), mx(PR2.z, 6.5, 0.47)], [-1.2, 6.5], [-4.3, 10.5], [-4.8, 14.5], [-3.9, 18], SITIOS.P2];
  const cruce = (() => { const K = ritmo(pts5, t5a, t5b), C = camino(K, B1.info.H), mg = z => { for (let i = 1; i < MANGUERA.length; i++) if (z <= MANGUERA[i][1]) { const a = MANGUERA[i - 1], b = MANGUERA[i]; return mx(a[0], b[0], cl((z - a[1]) / (b[1] - a[1]))); } return 9; }; for (let t = t5a; t < t5b; t += 1 / 240) { const [x, z] = C.pos(t); if (x < mg(z)) return t; } return (t5a + t5b) / 2; })();
  const C3 = camino(ritmo(pts5, t5a, t5b), B1.info.H, { salto: { t: cruce + 0.02, d: 0.3 } });
  // --- 6 · agachado en P2; 7 · el fuego nuevo, a su espalda: gira, medio se incorpora y busca dónde poner el pavo real
  const r6 = arrodilla(B1, 'R', P2, -0.13, 0.04, -0.06), l6 = { ...pie(P2, 0.17, 0.5, 0.12), ab: 0.1 };
  const Y7 = [0, -2.45, -3.0, -1.35, -1.9, -1.5].map(a => P2.yaw + a), tg = T.fuego2 + 0.15, P7 = { ...P2, x: P2.x + 0.05, z: P2.z - 0.2 }, b7 = (y, e = 1) => { const b = { x: P7.x, z: P7.z, yaw: y }; return { L: { ...pie(b, 0.19, 0.17 * e, 0.18), ab: 0.12 }, R: { ...pie(b, -0.19, -0.17 * e, -0.3), ab: 0.12 } }; }, Q7 = [b7(Y7[1]), b7(Y7[2], 0.85), b7(Y7[3], 0.8), b7(Y7[4], 0.9), b7(Y7[5], 0.8)];
  const c2 = V(SITIOS.B2[0], 1.3, SITIOS.B2[1]), tY = [[tg + 0.03, 0.62], [T.donde + 0.12, 0.52], [T.a - 0.68, 0.62], [T.c - 0.3, 0.42], [T.contigo - 0.4, 0.5]];
  const VISTA7 = [[-9, F.pinar], [T.es + 0.4, F.agua, 0.5], [T.pavo2 + 0.1, V(-2.4, 13, 8), 0.4], [tg - 0.02, F.nuevo, 0.24], [tg + 0.75, F.nuevoD, 0.35], [T.donde - 0.1, F.nuevoI, 0.45], [T.donde + 0.42, V(-4.5, 0, 24), 0.35], [T.donde + 0.85, V(3, 0, 23.5), 0.4], [T.a - 0.42, F.A, 0.34], [T.b - 0.18, F.B, 0.26], [T.c - 0.2, F.C, 0.28], [T.comenta + 0.35, F.nuevo, 0.4], [T.elite + 0.3, F.nuevoD, 0.6], [T.todo + 0.4, F.nuevo, 0.6], [T.mandaselo - 0.2, F.nuevoI, 0.6], [T.contigo - 0.3, c2, 0.4]];
  function enP2(t) {
    const re = Math.sin(t * TAU / 2.6), [x, z] = del(P2, 0.02 + 0.015 * on(t, 1, 0.14), -0.08);
    const a = { x, z, yaw: P2.yaw, y: 0.5, pel: [0.22, 0.03 * on(t, 2, 0.1), 0], tro: [0.36 + 0.012 * re, 0.05 * on(t, 3, 0.1), 0.02 * on(t, 4, 0.13)], cab: [0, 0, 0.03 * on(t, 5, 0.17)], pies: { L: l6, R: r6.pie }, rods: [r6.rod], mira: VISTA7, L: [[1, enRodilla('L')]], R: [[1, enRodilla('L', 0.62, 0.125, -0.05)]] };
    if (t < tg - 0.02) return a;
    // la cabeza va delante, luego los hombros, la cadera y al final los pies
    let yaw = Y7[0], tu = 0; tY.forEach(([t0, d], i) => { const D = Y7[i + 1] - Y7[i]; yaw += D * sm(t0, t0 + d, t); tu += 0.15 * D * (sm(t0 - 0.05, t0 + 0.25 * d, t) - sm(t0 + 0.4 * d, t0 + 1.1 * d, t)); });
    const pasos = (s, l) => tY.reduce((p, [t0, d], i) => paso(p, Q7[i][s], pr(t, t0 + d * (s === 'L' ? 0.08 : 0.5), 0.27)), l), su = sm(tg + 0.05, tg + 0.55, t), sus = sube(t, tg, tg + 0.45, 0.14, 0.7), du = sube(t, T.donde - 0.12, T.a - 0.62, 0.32, 0.34);
    const kAB = sm(T.b - 0.2, T.b + 0.02, t), sAB = sube(t, T.a - 0.4, T.c - 0.3, 0.32, 0.3), sC = sube(t, T.c - 0.22, T.comenta + 0.15, 0.26, 0.45), sN = sube(t, T.comenta + 0.7, T.elite + 0.3, 0.35, 0.5), sT = sube(t, T.contigo - 0.15, T.contigo + 1.3, 0.35, 0.5);
    return { x: mx(x, P7.x, su) + 0.02 * on(t, 6, 0.17) + 0.05 * du * Math.sin((t - T.donde) * 3.1), z: mx(z, P7.z, su), yaw, y: mx(0.5, 0.8 * k1, su) - 0.05 * sus + 0.05 * Math.max(du, sT), pel: [mx(0.22, 0.2, su), 0.05 * on(t, 2, 0.1), 0], tro: [mx(0.36, 0.3, su) + 0.1 * sus - 0.1 * Math.max(du, sT) + 0.012 * re, 0.08 * on(t, 3, 0.12) + tu + 0.16 * sAB - 0.16 * sC, 0.02 * on(t, 4, 0.13)], cab: [0, 0, 0.03 * on(t, 5, 0.17) + 0.09 * du * Math.sin((t - T.donde) * 4.2)],
      pies: { L: pasos('L', l6), R: pasos('R', r6.pie) }, rods: [{ ...r6.rod, w: 1 - sm(tg, tg + 0.22, t) }], mira: VISTA7,
      L: [[1, enRodilla('L')], [sm(tg, tg + 0.18, t), cubre()], [sm(tg + 0.65, tg + 1.15, t), enRodilla('L', 0.7)], [du, duda], [sAB, senala(F.A.clone().lerp(F.B, kAB))]],
      R: [[1, enRodilla('L', 0.62, 0.125, -0.05)], [su, cuelga(0.2, 0.32, 0.55)], [du, duda], [sC, senala(F.C)], [sN, senala(F.nuevo)], [sT, tiende(c2)]] };
  }
  function corriendo(t) {
    const q = marcha(B1, C3, t); q.mira = [[-9, V(-1.2, 1.2, 7)], [C3.t0 + 0.9, V(-4.8, 1.3, 14)], [mx(C3.t0, C3.t1, 0.42), F.agua, 0.4], [mx(C3.t0, C3.t1, 0.55), V(-4.2, 1.3, 19), 0.35]];
    if (t < t5a + 0.3) { const k = e3(pr(t, t5a - 0.32, 0.55)), a = enPR(t), m = mez(a, q, k, 1); m.pies = { L: paso(g0.L, q.pies.L, pr(t, t5a - 0.3, 0.26)), R: paso(g0.R, q.pies.R, pr(t, t5a - 0.08, 0.24)) }; return m; }
    if (t > C3.t1 - 0.05) { const k = e3(pr(t, C3.t1 - 0.05, 0.62)), a = enP2(t), m = mez(q, a, k); m.pies = { L: paso(q.pies.L, l6, pr(t, C3.t1, 0.28)), R: paso(q.pies.R, r6.pie, pr(t, C3.t1 + 0.2, 0.3)) }; m.rods = [{ ...r6.rod, w: sm(C3.t1 + 0.34, C3.t1 + 0.6, t) }]; m.y = mx(q.y, 0.52, k); return m; }
    return q;
  }
  function animB1(t) {
    const q = t < TB.reb0 ? enP1(t, t) : t < TB.reb0 + dRe ? cinta(t) : t < TB.suelta ? enPD(t) : t < TB.abre ? aPR(t) : t < t5a - 0.32 ? enPR(t) : t < C3.t1 + 0.6 ? corriendo(t) : enP2(t);
    pon(B1, q, t);
  }

  // ================================================================ B2, el mando (casco rojo): agachado junto a los surtidores; cuando salta el fuego nuevo se pone de pie, lo señala y busca a TÚ
  const cara = P => V(P[0], 1.05, P[1]);
  const animB2 = (() => {
    const P = B2, k = alt(P), b = { ...v2(SITIOS.B2), yaw: at(SITIOS.B2, [0.2, -2]) }, r = arrodilla(P, 'R', b, -0.13, 0.04, -0.07), l = { ...pie(b, 0.17, 0.49, 0.12), ab: 0.1 }, t0 = T.fuego2 + 0.24, tu = cara(SITIOS.P2);
    const GI = [[t0, 0.6, 2.55], [T.donde + 0.28, 0.5, -0.55], [T.donde + 1.12, 0.46, 0.4], [T.contigo - 0.25, 0.5, -0.75]], ys = GI.reduce((a, g) => [...a, a[a.length - 1] + g[2]], [b.yaw]), dx = [0.04, -0.05, 0.03, 0];     // [cuándo, cuánto tarda, cuánto gira]: con cada giro, dos pasos cortos
    const E = GI.map((g, i) => { const c = { x: b.x + dx[i], z: b.z - 0.15, yaw: ys[i + 1] }, a = i ? 0.09 : 0.15; return { c, L: { ...pie(c, 0.15, a, 0.18), ab: 0.06 }, R: { ...pie(c, -0.15, -a, -0.25), ab: 0.06 } }; });
    const mira = [[-9, F.camion], [0.22, F.copa, 0.3], [T.gasolina - 0.1, cara(SITIOS.P1), 0.4], [T.solo - 0.2, F.agua, 0.5], [T.pavo2, V(-2, 13, 8), 0.4], [T.fuego2 + 0.2, F.nuevo, 0.26], [T.espalda + 0.25, tu, 0.35], [T.donde - 0.05, F.nuevoI, 0.45], [T.donde + 0.55, F.nuevoD, 0.5], [T.donde + 1.1, tu, 0.4], [T.a + 0.05, F.A, 0.35], [T.b + 0.05, F.B, 0.3], [T.c - 0.05, F.C, 0.3], [T.comenta + 0.3, tu, 0.4], [T.elite + 0.6, F.nuevo, 0.5], [T.contigo - 0.1, tu, 0.35]];
    return t => {
      const rr = S.reloj(t), enc = Math.max(sube(t, TB.copa + 0.06, TB.copa + 0.62, 0.13, 0.7), 0.45 * sube(t, T.mismo + 0.2, T.pavo2, 0.3, 0.6)), re = Math.sin(rr * TAU / 2.7 + 3), hab = sube(t, -1, TB.copa, 0.1, 0.1) + sube(t, T.solo - 0.4, T.pavo, 0.3, 0.3) + sube(t, T.espalda + 0.3, T.donde + 0.2, 0.2, 0.3), [x, z] = del(b, 0.02 + 0.02 * on(rr, 3, 0.13), -0.07 - 0.14 * enc);
      let yaw = b.yaw, tw = 0, px = 0; GI.forEach(([a, d, g], i) => { const kk = sm(a, a + d, t); yaw += g * kk; px += (dx[i] - (i ? dx[i - 1] : 0)) * kk; tw += 0.14 * g * (sm(a - 0.05, a + 0.25 * d, t) - sm(a + 0.4 * d, a + 1.1 * d, t)); });
      const pasos = (s, f) => GI.reduce((p, [a, d], i) => paso(p, E[i][s], pr(t, a + d * (s === 'L' ? 0.1 : 0.52), 0.27), i ? 0.05 : 0.09), f);
      const su = sm(t0 + 0.04, t0 + 0.55, t), pie0 = sm(t0 + 0.6, t0 + 1.25, t), sus = sube(t, t0, t0 + 0.4, 0.14, 0.7), sen = sube(t, t0 + 0.66, T.donde + 0.15, 0.32, 0.45), se2 = sube(t, T.comenta + 0.5, T.elite + 0.4, 0.35, 0.5), da = sube(t, T.espalda + 0.35, T.donde + 0.55, 0.35, 0.5), peso = 0.035 * pie0 * on(t, 13, 0.24), ani = sube(t, T.contigo + 0.25, T.end + 1, 0.3, 0.5), seN = 1 - sm(TB.copa - 0.02, TB.copa + 0.16, t) + sube(t, T.solo - 0.3, T.pavo, 0.4, 0.5);
      pon(P, { x: mx(x, b.x + px + peso, su), z: mx(z, b.z - 0.15, su), yaw, y: mx(mx(0.5, 0.82 * k, su), 0.978 * k, pie0) - 0.05 * sus, pel: [mx(0.2, 0.04, pie0) + 0.16 * enc, 0.04 * on(rr, 5, 0.1), -0.7 * peso], tro: [mx(0.32, 0.07, pie0) + 0.36 * enc - 0.08 * su * (1 - pie0) + 0.1 * sus + 0.013 * re + 0.03 * hab * on(rr, 3, 1.1), 0.06 * on(rr, 6, 0.12) - 0.16 * sube(t, T.gasolina - 0.1, T.solo - 0.1, 0.4, 0.5) - 0.3 * enc + tw, 0.025 * on(rr, 7, 0.14) + 0.7 * peso], cab: [0.16 * enc + 0.05 * hab * on(rr, 8, 1.3), 0.05 * hab * on(rr, 9, 0.9), 0.04 * on(rr, 10, 0.2)],
        pies: { L: pasos('L', l), R: pasos('R', r.pie) }, rods: [{ ...r.rod, w: 1 - sm(t0, t0 + 0.2, t) }], mira,
        L: [[1, enRodilla('L')], [seN, senala(F.copa)], [enc, cubre(0.01 * on(rr, 4, 0.8))], [sm(t0, t0 + 0.18, t), cubre()], [sm(t0 + 0.6, t0 + 1.0, t), cuelga(0.1 + 0.04 * on(t, 11, 0.3), 0.18, 0.4)], [Math.max(sen, se2), senala(F.nuevo)]],
        R: [[1, enRodilla('L', 0.6, 0.128, -0.05)], [su, cuelga(0.14, 0.24, 0.45 + 0.05 * on(t, 12, 0.3))], [da, tiende(tu)], [ani, (Q, s) => { alzado(0.3, 0.32, 0.3)(Q, s); Q.puño(s, 0.95); }]] }, t);
    };
  })();

  // ================================================================ B3, en la bomba del camión, junto a la boca de donde sale la manguera: la mano en el volante, atento a la cola de agua. Da el agua y la corta; con el fuego nuevo se gira hacia él y levanta el brazo a TÚ
  const BOMBA = [VOLANTE[0] + 0.17, VOLANTE[2] + 0.56], donB3 = () => BOMBA;
  const animB3 = (() => {
    const P = B3, k = alt(P), vol = V(VOLANTE[0], VOLANTE[1], VOLANTE[2] + 0.02), b = { ...v2(BOMBA), yaw: -2.42 }, t0 = T.fuego2 + 0.42, tu = cara(SITIOS.P2), man = V(VOLANTE[0] + 0.1, 2.0, VOLANTE[2]);
    const GI = [[t0, 0.8, 1.72], [T.donde + 0.55, 0.5, -0.3], [T.a + 0.5, 0.5, 0.25]], ys = GI.reduce((a, g) => [...a, a[a.length - 1] + g[2]], [b.yaw]), dz = [0.1, 0.05, 0.12];
    const f0 = { L: { ...pie(b, 0.13, 0.1, 0.14), ab: 0.04 }, R: { ...pie(b, -0.13, -0.08, -0.2), ab: 0.04 } }, E = GI.map((g, i) => { const c = { x: b.x, z: b.z + dz[i], yaw: ys[i + 1] }; return { L: pie(c, 0.13, 0.05, 0.14), R: pie(c, -0.13, -0.05, -0.2) }; });
    const mira = [[-9, man], [TB.copa + 0.25, F.copa, 0.35], [T.gasolina + 0.3, man, 0.5], [T.pavo, F.agua, 0.5], [T.verdad, man, 0.5], [T.abanico, F.agua, 0.6], [T.ojo, man, 0.5], [T.formador, F.agua, 0.5], [TB.corta - 0.4, man, 0.4], [t0 - 0.06, F.nuevo, 0.32], [T.donde + 0.5, tu, 0.45], [T.a + 0.35, F.nuevoD, 0.4], [T.c + 0.1, tu, 0.4], [T.elite, F.nuevo, 0.5]];
    return t => {
      const rr = S.reloj(t), re = Math.sin(rr * TAU / 2.9 + 5), gira = Math.max(sube(t, TB.llena - 0.3, TB.llena + 0.5, 0.15, 0.2), sube(t, TB.corta - 0.35, TB.corta + 0.3, 0.12, 0.2)), a = 0.8 * Math.sin(t * 8) * gira, asaV = vol.clone().add(V(0.075 * Math.sin(a), 0.075 * Math.cos(a), 0)), su = sm(t0, t0 + 0.7, t), peso = 0.03 * on(rr, 13, 0.21) * (0.5 + 0.5 * su);
      let yaw = b.yaw, tw = 0, pz = 0; GI.forEach(([a0, d, g], i) => { const kk = sm(a0, a0 + d, t); yaw += g * kk; pz += (dz[i] - (i ? dz[i - 1] : 0)) * kk; tw += 0.16 * g * (sm(a0 - 0.05, a0 + 0.25 * d, t) - sm(a0 + 0.4 * d, a0 + 1.1 * d, t)); });
      const pasos = (s, f) => GI.reduce((p, [a0, d, g], i) => paso(p, E[i][s], pr(t, a0 + d * (s === (g > 0 ? 'L' : 'R') ? 0.1 : 0.52), 0.28), 0.06), f), avisa = sube(t, t0 + 0.75, T.a - 0.1, 0.35, 0.45), va = 0.10 * Math.sin((t - t0) * TAU * 1.3);     // el pie de fuera abre el giro
      pon(P, { x: b.x + peso, z: b.z + pz, yaw, y: 0.978 * k, pel: [0.04, 0.03 * on(rr, 5, 0.1), 0.6 * peso], tro: [0.1 + 0.05 * gira + 0.012 * re - 0.04 * su, 0.05 * on(rr, 6, 0.12) + tw, -0.6 * peso], cab: [0, 0, 0.03 * on(rr, 7, 0.2)], pies: { L: pasos('L', f0.L), R: pasos('R', f0.R) }, rods: [], mira,
        R: [[1, agarra(asaV, V(Math.cos(a), -Math.sin(a), 0))], [sm(t0 - 0.05, t0 + 0.4, t), cuelga(0.1, 0.18, 0.4)]], L: [[1, cuelga(0.12, 0.16, 0.5)], [avisa, alzado(0.26 + va, 0.12, 0.12 + 0.5 * va)]] }, t);
    };
  })();

  // ================================================================ los curiosos: miran detrás de la cinta; en cuanto prende el matorral se van corriendo, todos por la punta izquierda (evacuación: nadie se queda a grabar)
  const iz = SITIOS.cinta[0], tc = TB.f2 - 0.2;
  const CALLE = [[[iz[0] + 0.5, iz[1] + 1.05], [iz[0] - 1.1, iz[1] + 0.1], [iz[0] - 1.9, iz[1] - 3.2]], [[iz[0] + 0.7, iz[1] + 0.95], [iz[0] - 0.95, iz[1] + 0.2], [iz[0] - 1.35, iz[1] - 3.0]], [[iz[0] + 1.6, iz[1] + 1.35], [iz[0] - 0.6, iz[1] + 1.0], [iz[0] - 1.75, iz[1] - 0.6], [iz[0] - 2.3, iz[1] - 3.4]], [[iz[0] + 2.9, iz[1] + 1.25], [iz[0] - 0.2, iz[1] + 1.25], [iz[0] - 1.55, iz[1] - 0.2], [iz[0] - 1.75, iz[1] - 3.4]]];
  const RUTA = SITIOS.curiosos.map((q, i) => { const t0 = tc + [0, 0.1, 0.26, 0.16][i], pts = [q, ...CALLE[i], SITIOS.huida[i]], L = pts.slice(1).reduce((s, p, j) => s + Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]), 0); return { claves: ritmo(pts, t0, t0 + L / [4.5, 4.1, 4.2, 4.3][i], 1.25, 1.4), t0 }; });
  const CAM = RUTA.map((r, i) => camino(r.claves, CUR[i].info.H, { paso: 0.94 + 0.05 * i }));
  const animC = CUR.map((P, i) => { const q0 = SITIOS.curiosos[i], C = CAM[i], b = { ...v2(q0), yaw: at(q0, [0.5 + i, 0]) }, k = alt(P), t0 = C.t0, nat = { L: pie(b, 0.12, 0.05, 0.12), R: pie(b, -0.12, -0.03, -0.14) }, he = SITIOS.huida[i], yF = at(he, [-2, 33]);
    const bf = { x: he[0], z: he[1], yaw: yF }, nf = { L: pie(bf, 0.13, 0.08, 0.15), R: pie(bf, -0.13, -0.08, -0.2) }, M0 = [F.cen, F.copa, F.agua, F.der][i];
    const boca = lleva(Q => Q._local('head').add(V(-0.02 * k, 0.012 * k, 0.145 * k).applyQuaternion(Q._qCuerpo('head'))).add(V(-0.05 * k, -0.06 * k, 0)), V(0.55, 0.8, 0.1), V(0.2, 0, -1), V(-0.5, -1, 0.1), 0.18);
    return t => {
      const r = S.reloj(t), su = sube(t, t0 - 0.32, t0 + 0.1, 0.2, 0.3), re = Math.sin(r * TAU / 3.1 + i * 2), pe = on(r, i + 3, 0.11);
      const quieto = { x: b.x + 0.025 * pe, z: b.z + 0.01 * on(r, i + 6, 0.2), yaw: b.yaw, y: 0.995 * k - 0.05 * su, pel: [0.02 + 0.06 * su, 0.05 * on(r, i, 0.09), 0.03 * pe], tro: [0.03 + 0.012 * re - 0.06 * (i === 0) + 0.14 * su, 0.08 * on(r, i + 1, 0.1), -0.03 * pe], cab: [0.03 * on(r, i + 2, 0.3), 0, 0.04 * on(r, i + 4, 0.15)], pies: nat, rods: [], mira: [[-9, M0], [TB.copa, F.copa, 0.25], [T.solo, F.agua, 0.6], [T.verdad, M0, 0.6], [T.g180, F.agua, 0.5], [T.formador, F.der, 0.6], [T.es, F.pinar, 0.5], [t0 - 0.36, F.nuevoI, 0.24]],
        L: [[1, cuelga(0.05 * on(r, i + 5, 0.16), 0.1, 0.3)], [su, susto(0.1 * i - 0.1)]], R: [[1, i === 1 ? boca : cuelga(0.04 * on(r, i + 7, 0.14), 0.1, i === 2 ? 0.5 : 0.28)], [i === 1 ? 0 : su, susto(0.08)]] };
      if (t < t0 - 0.22) { pon(P, quieto, t); return; }
      const q = marcha(P, C, t); q.mira = [[-9, F.nuevoI], [t0 + 0.12, V(he[0], 1.4, he[1]), 0.3], [C.t1 - 0.35, F.nuevo, 0.4], [T.a, F.nuevoI, 0.5], [T.comenta, F.nuevo, 0.5]];
      if (t < t0 + 0.3) { const kk = sm(t0 - 0.24, t0 + 0.3, t), m = mez(quieto, q, kk); m.pies = { L: paso(nat.L, q.pies.L, pr(t, t0 - 0.2, 0.2), 0.07), R: paso(nat.R, q.pies.R, pr(t, t0 - 0.06, 0.2), 0.07) }; pon(P, m, t); return; }
      if (t > C.t1 - 0.05) { const kk = e3(pr(t, C.t1 - 0.05, 0.6)), a = { ...quieto, x: he[0] + 0.02 * pe, z: he[1], yaw: yF, mira: q.mira, y: 0.985 * k, tro: [0.16 + 0.03 * Math.sin(t * TAU / 0.9) * (1 - sm(C.t1 + 2, C.t1 + 6, t)), 0.08 * on(t, i + 1, 0.13), 0], L: [[1, cuelga(0.1, 0.12, 0.45)]], R: [[1, i === 1 ? boca : cuelga(0.1, 0.12, 0.45)]] }, m = mez(q, a, kk); m.pies = { L: paso(q.pies.L, nf.L, pr(t, C.t1, 0.26), 0.05), R: paso(q.pies.R, nf.R, pr(t, C.t1 + 0.2, 0.26), 0.05) }; pon(P, m, t); return; }
      pon(P, q, t);
    }; });

  // ================================================================ dónde está cada uno (sin tocar el esqueleto) y qué se ve
  const enC = (C, t) => { const [x, z] = C.pos(t); return [x, z]; };
  const dB1 = t => t < TB.reb0 ? SITIOS.P1 : t < TB.reb0 + dRe ? enC(C1, tau(t)) : t < t3a ? [PD.x, PD.z] : t < TB.abre ? enC(C2, t3(t)) : t < t5a ? ['x', 'z'].map(recula(t).en) : enC(C3, t);
  const donde = t => [['TU', ...dB1(t)], ['B2', ...SITIOS.B2], ['B3', ...donB3()], ...CAM.map((C, i) => ['C' + (i + 1), ...(t < C.t0 ? SITIOS.curiosos[i] : enC(C, t))])];
  const fr = new THREE.Frustum(), mm = new THREE.Matrix4(), es = new THREE.Sphere(V(0, 0, 0), 1), TODOS = [B1, B2, B3, ...CUR], ANIM = [animB1, animB2, animB3, ...animC];
  const seVe = (x, z) => { es.center.set(x, 1, z); es.radius = 1.35; if (fr.intersectsSphere(es)) return true; es.center.set(x + 0.7, 0.2, z - 0.9); es.radius = 1.3; return fr.intersectsSphere(es); };     // la persona o su sombra
  function set(t, cm) {
    if (cm) { mm.multiplyMatrices(cm.projectionMatrix, cm.matrixWorldInverse); fr.setFromProjectionMatrix(mm); }
    donde(t).forEach(([, x, z], i) => { const P = TODOS[i], v = !cm || seVe(x, z); P.G.visible = v; if (v || i === 0) ANIM[i](t); });
  }
  const ancla = n => { const P = n === 'b2' ? B2 : B1; return P.mesh.localToWorld(P._local('head').add(V(0, 0.2, 0))).add(V(0, 0.2, 0)); };
  return { G, set, ancla, donde, B1, B2, B3, CUR, dbg: { C1, C2, C3, CAM, marcha, cruce, t5a, t3a, asa, PD, PR, PR2, P1, P2 } };
}
