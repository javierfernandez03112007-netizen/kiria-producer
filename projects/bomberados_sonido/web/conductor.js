// EL CONDUCTOR de la autobomba, el veterano: junto a la boca de llenado del camión, sin casco, en camiseta y tirantes. Tan tranquilo con la mano en la llave, siguiendo con el pie el silbido del otro… hasta el ¡BUM!
// En la pregunta (se le ve entero, abajo a la izquierda) sale a mirar el hongo, se lleva las manos a la nuca, señala, mira a los otros dos, silba de asombro y mira al dron.
//   const Q = await makeConductor(THREE, R, { S, T, SIT, E }) → { G, set(t, cam), ancla('conductor', t) }      conductor_persona.js (cuerpo y ropa) · conductor_cara.js (cabeza) · conductor_cuerpo.js (esqueleto)
// TODO es función pura de t. Vueltas 1–4: S.cuento(t); la quinta (la pregunta): T y TB. Las PISADAS mandan: el cuerpo va donde le llevan los pies, y los pies no resbalan nunca.
import { cl, mx, sm } from './estado.js';
import { makeCuerpo, on } from './conductor_cuerpo.js';
import { makePersona } from './conductor_persona.js';
import { makeMovil, agarre } from './movil.js';

const GR = Math.PI / 180, TAU = Math.PI * 2, hs = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const golpe = (u, a, b, c = 0) => (u < c ? 0 : sm(0, a, u - c) * (1 - sm(a, a + b, u - c)));                 // sube en a segundos y baja en b, desde c
const en = (u, a, b, da = 0.25, db = 0.3) => sm(a, a + da, u) * (1 - sm(b, b + db, u));                       // 1 entre a y b
const peso = (t, s, d = 3.3) => { const u = t / d + hs(3, s) * 5, i = Math.floor(u), v = j => (((j % 2) + 2) % 2 ? 1 : -1) * (0.6 + 0.4 * hs(j, s)), f = (u - i) * d - 0.9 * hs(i, s + 1); return mx(v(i - 1), v(i), sm(0, 0.8, f)) + 0.12 * on(t, s, 0.31); };

export async function makeConductor(THREE, R, { S, T, SIT, E }) {
  const { TB } = S, G = new THREE.Group(), Q = await makePersona(THREE, R), { P, cara, k } = Q, C = makeCuerpo(THREE, R), { V, n3, sg, UA, LA, pie, paso } = C; G.name = 'conductor'; G.add(P.G);
  const base = { x: SIT.CONDUCTOR.x - 0.20, z: SIT.CONDUCTOR.z - 0.05, yaw: 188 * GR }, FUEGO = V(SIT.D, SIT.LLANO, 0);

  // ================================================================ lo que toca: la llave de cuarto de vuelta de la toma y el manómetro del nivel, en la chapa de llenado (z del costado: SIT.CAMION)
  const ZL = SIT.CAMION.z + SIT.CAMION.ancho / 2 + 0.02, LL = V(-3.02, 0.90, ZL), NI = V(-2.63, 1.045, ZL), PU = V(-2.985, 1.055, ZL + 0.075);
  { const met = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.9, roughness: 0.35 }), roj = new THREE.MeshStandardMaterial({ color: 0xa3160f, roughness: 0.5 }), neg = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.5 }), H = Math.PI / 2, pon = (g, m, p, r) => { const o = new THREE.Mesh(g, m); o.position.copy(p); if (r) o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; G.add(o); return o; };
    pon(new THREE.CylinderGeometry(0.020, 0.024, 0.075, 18).rotateX(H), met, LL.clone().add(V(0, 0, 0.037))); pon(new THREE.CylinderGeometry(0.013, 0.013, 0.02, 6).rotateX(H), met, LL.clone().add(V(0, 0, 0.083)));
    const d = PU.clone().sub(LL).setZ(0).normalize(), an = Math.atan2(-d.x, d.y); pon(new THREE.BoxGeometry(0.026, 0.12, 0.009), met, LL.clone().addScaledVector(d, 0.06).add(V(0, 0, 0.072)), [0, 0, an]); pon(new THREE.CapsuleGeometry(0.0145, 0.10, 5, 14), roj, PU.clone(), [0, 0, an]);
    pon(new THREE.CylinderGeometry(0.052, 0.052, 0.035, 32).rotateX(H), met, NI.clone().add(V(0, 0, 0.017))); pon(new THREE.TorusGeometry(0.049, 0.005, 8, 32), neg, NI.clone().add(V(0, 0, 0.035)));
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e8e6dc'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#1a1a1a'; x.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = (135 + 27 * i) * GR, r = i % 5 ? 50 : 44; x.beginPath(); x.moveTo(64 + 58 * Math.cos(a), 64 + 58 * Math.sin(a)); x.lineTo(64 + r * Math.cos(a), 64 + r * Math.sin(a)); x.stroke(); } x.strokeStyle = '#b3160f'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + 46 * Math.cos(300 * GR), 64 + 46 * Math.sin(300 * GR)); x.stroke(); x.fillStyle = '#1a1a1a'; x.font = '700 17px Inter'; x.textAlign = 'center'; x.fillText('NIVEL', 64, 98); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; pon(new THREE.CircleGeometry(0.047, 32), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.3 }), NI.clone().add(V(0, 0, 0.0355))); }

  // ================================================================ LAS PISADAS. Cada pie: [dónde está al principio, [empieza, dura, a dónde, altura], …] en segundos desde el ¡bum! (u)
  const b1 = { x: base.x + 0.04, z: base.z + 0.07, yaw: 184 * GR }, b2 = { x: -1.05, z: -1.80, yaw: 80 * GR }, b3 = { x: -1.12, z: -1.60, yaw: -22 * GR }, pr = (x, z, y, l, d, g) => pie({ x, z, yaw: y * GR }, l, d, g);
  const F0 = { L: { ...pie(base, 0.13, 0.05, 0.20), ab: 0.05 }, R: { ...pie(base, -0.15, -0.05, -0.22), ab: 0.05 } }, F1 = { L: { ...pie(b1, 0.17, 0.05, 0.25), ab: 0.10 }, R: { ...pie(b1, -0.18, -0.03, -0.30), ab: 0.10 } }, F2 = { L: { ...pie(b2, 0.14, -0.07, 0.18), ab: 0.04 }, R: { ...pie(b2, -0.16, 0.09, -0.28), ab: 0.04 } }, F3 = { L: { ...pie(b3, 0.15, 0.04, 0.22), ab: 0.04 }, R: { ...pie(b3, -0.15, -0.05, -0.20), ab: 0.04 } };
  const huye = r => ({ L: [F0.L, [0.035, 0.17, F1.L, 0.05], [0.56 + r, 0.26, { ...F1.L, yaw: 138 * GR }, 0.014], [0.88 + r, 0.33, pr(-1.62, -1.95, 86, 0.10, 0, 0.05), 0.085], [1.60 + r, 0.36, F2.L, 0.06]], R: [F0.R, [0.05, 0.17, F1.R, 0.05], [0.52 + r, 0.34, pr(-2.14, -2.05, 100, -0.10, 0, -0.05), 0.08], [1.22 + r, 0.36, F2.R, 0.085]] });
  const uV = T.comenta - 0.62 - TB.bum5, H5 = huye(0); H5.R.push([uV, 0.36, F3.R, 0.06]); H5.L.push([uV + 0.32, 0.40, F3.L, 0.07]); const H1 = huye(0.42);
  const donde = (H, s, u) => { const L = H[s]; let f = L[0]; for (let i = 1; i < L.length; i++) { const [a, d, b, h] = L[i]; if (u <= a) break; f = paso(f, b, cl((u - a) / d), h); } return f; }, vuela = (H, s, u) => { for (let i = 1; i < H[s].length; i++) { const [a, d] = H[s][i], x = (u - a) / d; if (x > 0 && x < 1) return Math.sin(Math.PI * x); } return 0; };
  // el cuerpo: entre los dos pies, suavizado, y cargado sobre el que está en el suelo
  const centro = (H, u) => { let x = 0, z = 0, sy = 0, cy = 0, n = 0; for (let i = -4; i <= 4; i++) { const v = u + i * 0.05, w = 1 - Math.abs(i) / 5, a = donde(H, 'L', v), b = donde(H, 'R', v), m = 0.5 + 0.17 * (vuela(H, 'R', v) - vuela(H, 'L', v)); x += w * mx(b.x, a.x, m); z += w * mx(b.z, a.z, m); sy += w * (Math.sin(a.yaw) + Math.sin(b.yaw)); cy += w * (Math.cos(a.yaw) + Math.cos(b.yaw)); n += w; } return { x: x / n, z: z / n, yaw: Math.atan2(sy, cy) }; };

  // ================================================================ los brazos
  const suelto = (o = {}) => (P, s) => { const g = sg(s), a = o.a || 0; P.apuntar(UA(s), n3((0.26 + (o.ab || 0)) * g, -1, 0.02 + a)); P.apuntar(LA(s), n3((0.12 + (o.ab || 0) * 0.4) * g, -1, 0.30 + a)); P.apuntar([`wrist.${s}`], n3(0.04 * g, -1, 0.28 + a)); P.puño(s, 0.42); };
  const coge = (p, e, md, pn, h, cierra) => (P, s) => { const q = -P.G.rotation.y, R0 = v => v.clone().applyAxisAngle(C.UP, q); P._agarrar(s, P.mesh.worldToLocal(p.clone()), R0(md), R0(pn), V(h[0] * sg(s), h[1], h[2]), R0(e), cierra); };
  const ejeLl = PU.clone().sub(LL).setZ(0).normalize(), llave = coge(PU, ejeLl, V(0.5, 0.0, -0.85), V(-0.5, 0, -0.85), [0.7, -1, -0.25], 0.86);
  // la yema del índice en el manómetro: k 0 cerca … 1 tocando
  const toca = kk => (P, s) => { const p = P.mesh.worldToLocal(NI.clone().add(V(0.012, 0.01, 0.043 + 0.065 * (1 - kk)))), S0 = P._local(`upperarm01.${s}`), d = p.clone().sub(S0).normalize(), md = V(d.x * 0.6, 0.05, 1).normalize(), l = P.rest[`finger2-3.${s}`].t.distanceTo(P.rest[`wrist.${s}`].h) * 0.985; P.ik(s, p.addScaledVector(md, -l).add(V(0, -0.012, 0)), V(sg(s) * 0.8, -1, -0.2)); P._mano(s, md, V(-0.25 * sg(s), -1, 0)); P.puño(s, 0.62, true); };
  const cabeza = P0 => P0._local('head').add(V(0, 0.095 * k, 0.012 * k).applyQuaternion(P0._qCuerpo('head')));
  const tapa = (ap = 0) => (P, s) => { const g = sg(s), Qh = P._qCuerpo('head'), Qb = P._qCuerpo('spine01'); P.girar(`clavicle.${s}`, 0, -0.12 * g, 0.34 * g); const W = cabeza(P).add(V((0.105 + 0.03 * ap) * g * k, (s === 'L' ? 0.085 : 0.105) * k + 0.03 * ap, -0.045 * k).applyQuaternion(Qh)); P.ik(s, W, V(0.85 * g, -0.25, 0.75).applyQuaternion(Qb)); P._mano(s, V(-0.75 * g, 0.42, -0.45).applyQuaternion(Qh), V(-0.35 * g, -1, 0.1).applyQuaternion(Qh)); P.puño(s, 0.22); };
  const nuca = (P, s) => { const g = sg(s), Qh = P._qCuerpo('head'), Qb = P._qCuerpo('spine01'); P.girar(`clavicle.${s}`, 0, 0.10 * g, 0.36 * g); const W = cabeza(P).add(V(0.095 * g * k, (s === 'L' ? 0.005 : -0.015) * k, -0.100 * k).applyQuaternion(Qh)); P.ik(s, W, V(1.0 * g, 0.18, 0.25).applyQuaternion(Qb)); P._mano(s, V(-0.92 * g, 0.22, -0.30).applyQuaternion(Qh), V(-0.30 * g, 0.05, 1).applyQuaternion(Qh)); P.puño(s, 0.26); };
  // el paso intermedio: la mano por delante del cuerpo (al == 0 el pecho · 1 la cara), con el codo abajo. Sin él, al mezclar dos posturas los brazos se abrirían como alas
  const frente = al => (P, s) => { const g = sg(s), Qb = P._qCuerpo('spine01'), S0 = P._local(`upperarm01.${s}`); P.girar(`clavicle.${s}`, 0, -0.08 * g, 0.10 * al * g); P.ik(s, S0.clone().add(V((-0.035 + 0.02 * al) * g * k, (-0.17 + 0.30 * al) * k, (0.30 - 0.03 * al) * k).applyQuaternion(Qb)), V(0.75 * g, -1, 0.05).applyQuaternion(Qb)); P._mano(s, V(-0.45 * g, 0.75, 0.25 - 0.4 * al).applyQuaternion(Qb), V(-0.55 * g, -0.2, -0.8 + 0.4 * al).applyQuaternion(Qb)); P.puño(s, 0.34); };
  const codazo = (P, s) => { const g = sg(s); P.girar(`clavicle.${s}`, 0, -0.2 * g, 0.22 * g); P.apuntar(UA(s), n3(0.55 * g, -0.30, 0.85)); P.apuntar(LA(s), n3(-0.75 * g, 0.75, 0.10)); P._mano(s, V(-0.6 * g, 0.9, 0.1), V(0, -0.2, 1)); P.puño(s, 0.35); };
  const senala = (p, sube = 0) => (P, s) => { const g = sg(s), d = P.mesh.worldToLocal(p.clone()).sub(P._local(`upperarm01.${s}`)).normalize(); d.y += sube; d.normalize(); P.girar(`clavicle.${s}`, 0, -0.22 * g, 0.12 * g); P.apuntar(UA(s), d.clone().add(V(0.14 * g, -0.13, 0)).normalize()); P.apuntar(LA(s), d.clone().add(V(-0.06 * g, 0.06, 0)).normalize()); P._mano(s, d, V(-0.35 * g, -1, 0)); P.puño(s, 0.92, true); for (const j of [1, 2, 3]) P.apuntar([`finger2-${j}.${s}`], d); };
  const palmas = (al = 0) => (P, s) => { const g = sg(s); P.girar(`clavicle.${s}`, 0, 0, (0.10 + 0.22 * al) * g); P.apuntar(UA(s), n3(0.36 * g, -1, 0.22)); P.apuntar(LA(s), n3(0.62 * g, 0.02 + 0.25 * al, 0.80)); P._mano(s, V(0.75 * g, 0.12 + 0.1 * al, 0.70), V(-0.1 * g, 1, 0.15)); P.puño(s, 0.20); };
  const muslo = (P, s) => { const g = sg(s), Qr = P._qCuerpo('root'), c = P._local('spine05'); P.ik(s, c.clone().add(V(0.235 * g * k, 0.045 * k, 0.03 * k).applyQuaternion(Qr)), V(g, -0.05, -0.8)); P._mano(s, V(-0.30 * g, -0.55, 0.78), V(-g, -0.15, -0.25)); P.puño(s, 0.38); };      // en jarra

  // ================================================================ la música del otro: un golpe en cada nota (sirve igual al empalmar el final con el principio)
  const son = t => { let v = 0; for (const [a, d] of S.notas) for (const q of [a, a - T.end, a + T.end]) { const x = t - q; if (x > -0.12 && x < 0.34) v = Math.max(v, (d > 0.25 ? 1 : 0.7) * sm(-0.12, 0, x) * (1 - sm(0.02, 0.34, x))); } return v; };
  const BOCAv = V(-3.2, 1.0, ZL + 0.1), HER = V(SIT.HEROE.x, 1.62, SIT.HEROE.z), COM = V(SIT.COMPA.llega.x, 1.58, SIT.COMPA.llega.z);
  // u: segundos desde el ¡bum! (muy negativo: tan tranquilo) · h: qué pisadas · q5: es la pregunta · t: el del vídeo
  function pon(t) {
    const quinta = t > TB.vacio && t < TB.precio, u = quinta ? t - TB.bum5 : t < TB.vacio ? S.cuento(t) - TB.bum : -9, H = quinta ? H5 : H1, r = quinta ? 0 : 0.42, rt = S.reloj(t), f = quinta ? 0.85 : 1;
    const ca = 1 - sm(0, 0.05, u), so = son(t) * ca, w = peso(rt, 7, 3.6) * 0.55, re = Math.sin(rt * TAU / 3.4);
    const c = centro(H, u), pies = { L: { ...donde(H, 'L', u) }, R: { ...donde(H, 'R', u) } }; pies.R.th += 0.24 * so;                                                                                        // la punta del pie derecho lleva el compás
    // el susto: respingo (0–0,12), se encoge (hasta 0,5 + r), se asoma
    const res = golpe(u, 0.07, 0.16), enc = sm(0.06, 0.26, u) * (1 - sm(0.36 + r, 0.95 + r, u)), anda = en(u, 0.50 + r, 1.75 + r, 0.3, 0.45), fuera = sm(1.2 + r, 2.0 + r, u), tb = quinta && u > 0 ? t : -1;
    // la pregunta: manos a la nuca · señala · mira a los otros dos · niega · silba · se vuelve al dron
    const nu = quinta ? sm(1.10, 1.50, u) : 0, se = tb > 0 ? en(t, T.distancia - 0.22, T.distancia + 1.25, 0.34, 0.42) : 0, ot = tb > 0 ? en(t, T.distancia + 0.62, T.distancia + 1.75, 0.3, 0.3) : 0, ni = tb > 0 ? en(t, T.b8 - 0.55, T.b8 + 0.62, 0.15, 0.2) : 0, si = tb > 0 ? en(t, T.b8 - 0.35, T.b8 + 0.75, 0.15, 0.2) : 0, dr = tb > 0 ? sm(T.comenta - 0.55, T.comenta + 0.12, t) : 0, enco = tb > 0 ? golpe(t, 0.28, 0.75, T.comenta + 0.10) : 0;
    const nucaL = nu * (1 - sm(T.b8 + 0.55, T.b8 + 1.05, t)), nucaR = nu * (1 - sm(T.distancia - 0.30, T.distancia - 0.02, t)), neg = ni * Math.sin((t - T.b8) * TAU * 1.55);
    const bola = FUEGO.clone().add(V(0, S.edad(t) > 0 ? S.bola.alto(S.edad(t)) * 0.62 : 20, 0)), dron = V(-12.6, 8.0, 0.6);
    const q = { x: c.x + Math.cos(c.yaw) * 0.030 * w, z: c.z - Math.sin(c.yaw) * 0.030 * w, yaw: c.yaw, suelo: 0, y: (0.972 - 0.004 * Math.abs(w)) * k + 0.045 * res * f - (0.235 + 0.007 * on(t, 6, 1.9) + 0.012 * Math.sin(rt * 5.2)) * enc * f - 0.030 * anda - 0.010 * so * 0.4,
      pel: [0.02 + 0.30 * enc * f + 0.05 * anda, 0.03 * w, 0.045 * w * ca], tro: [0.06 * ca + 0.012 * re - 0.16 * res + 0.52 * enc * f + 0.12 * anda - 0.09 * fuera * (1 - dr) + 0.05 * si, 0.10 * ca - 0.03 * w + 0.16 * se * (1 - ot) - 0.24 * ot + 0.10 * neg * 0.4, -0.06 * w * ca + 0.02 * on(rt, 5, 0.17)],
      cab: [0.07 * so + 0.02 * on(rt, 4, 0.3) - 0.25 * res + 0.30 * enc - 0.05 * ca, 0.05 * on(rt, 8, 0.19) + 0.34 * neg, 0.055 * Math.sin(rt * TAU / 1.68) * ca * Math.min(1, S.silba(t) + 0.35) + 0.07 * dr], pies, rods: [],
      mira: u < 0 ? [[-1e3, NI], [0, NI]] : [[-1e3, NI], [0.04, V(-2.4, 0.4, -2.75), 0.1], [0.42 + r, bola, 0.34], ...(quinta ? [[T.distancia + 0.60 - TB.bum5, HER, 0.3], [T.distancia + 1.12 - TB.bum5, COM, 0.2], [T.distancia + 1.78 - TB.bum5, bola, 0.34], [T.comenta - 0.50 - TB.bum5, dron, 0.45]] : [])] };
    // tranquilo: mira el nivel, luego la boca, luego el nivel…; da dos golpecitos cada 4,29 s (T.end / 8)
    const cic = T.end / 8, v = (((rt - 1.25) % cic) + cic) % cic, tap = Math.max(golpe(v, 0.10, 0.10, 0.62), golpe(v, 0.09, 0.12, 0.88)), llega = en(v, 0.10, 1.25, 0.45, 0.55); if (u < 0) q.mira = [[-1e3, NI], [1.75, BOCAv, 0.4], [3.5, NI, 0.4]];
    const tm = u < 0 ? v : u;
    q.L = [[1, llave], [sm(0.02, 0.10, u), codazo], [sm(0.08, 0.24, u), tapa(0)], [sm(0.38 + r, 0.66 + r, u), frente(0.15)], [sm(0.60 + r, 1.0 + r, u), suelto({ a: 0.25 * anda * Math.sin((u - r) * 8.6), ab: 0.12 * anda })], [quinta ? sm(0.86, 1.12, u) * (1 - sm(1.55, 1.7, u)) : 0, frente(0.95)], [nucaL, nuca], [en(t, T.b8 + 0.62, T.b8 + 0.98, 0.26, 0.4) * (quinta ? 1 : 0), frente(0.4)], [dr, palmas(enco)]];
    q.R = [[1, muslo], [llega * ca, toca(tap)], [sm(0.0, 0.07, u), codazo], [sm(0.15, 0.32, u), tapa(1)], [sm(0.44 + r, 0.72 + r, u), frente(0.1)], [sm(0.66 + r, 1.08 + r, u), suelto({ a: -0.25 * anda * Math.sin((u - r) * 8.6), ab: 0.12 * anda })], [quinta ? sm(0.92, 1.18, u) * (1 - sm(1.6, 1.75, u)) : 0, frente(0.95)], [nucaR, nuca], [se, senala(bola, 0.20)], [dr, palmas(enco)]];
    C.pon(P, q, tm); P.G.updateMatrixWorld(true);
    // la cara
    const par = (() => { const i = Math.floor(rt / 2.9), x = rt - i * 2.9 - 0.4 - 1.9 * hs(i, 3); return Math.exp(-((x / 0.055) ** 2)); })(), as = sm(0.45 + r, 0.8 + r, u) * (1 - dr * 0.4);
    cara.set({ parpado: Math.min(1, Math.max(par * (1 - 0.7 * as), 0.95 * res + 0.85 * enc * (1 - sm(0.3 + r, 0.6 + r, u)))), dolor: 0.5 * enc, ceno: 0.5 * enc + 0.10 * ca, cejas: 0.75 * as + 0.5 * enco, ojoAbre: 0.9 * as * (1 - par), entorna: 0.25 * ca + 0.15 * (1 - as), ancha: 0.5 * enc + 0.12 * ca + 0.25 * dr, abre: Math.max(0.35 * res, 0.42 * as * (1 - si) * (1 - 0.75 * dr), 0.10 * si, 0.22 * enco), silbo: si, hunde: 0.5 * si, u: 0, mira: [0.10 * on(rt, 9, 0.4) * ca, 0] });
  }

  // ================================================================ LA VENTA (S.movil): de pie, de cara al dron, con el móvil a un brazo de distancia (la vista cansada) y el índice dándole. Ni las letras gigantes que revientan detrás le hacen levantar los ojos
  // Sigue ahí, enganchado, mientras el dron le deja atrás (TB.casa + 1,05: ya está fuera de cuadro)
  const b9 = { x: SIT.OFERTA.conductor.x, z: SIT.OFERTA.conductor.z, yaw: SIT.OFERTA.conductor.yaw * GR + 0.16 }, F9 = { L: { ...pie(b9, 0.15, 0.05, 0.24), ab: 0.05 }, R: { ...pie(b9, -0.16, -0.04, -0.26), ab: 0.05 } };
  const TEL = makeMovil(THREE, { funda: 0x7a1f18, buena: 2 }), K9 = agarre(THREE, C, TEL, { alto: -0.170, lejos: 0.400, recto: 0.45 }), conMovil = t => t >= TB.movil && t < TB.casa + 1.05;
  const CLIC = [0.95, 1.55, 1.95, 2.30, 2.95, 3.35, 3.95, 4.40].map(x => TB.movil + x);                                                                                              // cuándo toca la pantalla
  function ponMovil(t) {
    const u = t - TB.movil, w = peso(t, 7, 3.1) * 0.6, re = Math.sin(t * TAU / 3.3), ru = S.retumba(t), va = ru * Math.sin((t - TB.precio) * TAU * 3.1), lee = 0.5 + 0.5 * on(t, 12, 0.27), aleja = sm(1.0, 1.5, u) * (1 - sm(3.6, 4.1, u)), acie = en(u, 3.05, 3.55, 0.12, 0.35);
    let tap = 0; for (const x of CLIC) tap = Math.max(tap, golpe(t, 0.09, 0.15, x - 0.07));
    K9.f.lejos = 0.385 + 0.045 * aleja; K9.f.alto = -0.170 - 0.02 * aleja; K9.f.ladea = 0.05 * on(t, 3, 0.21);
    const x = b9.x + Math.cos(b9.yaw) * 0.030 * w, z = b9.z - Math.sin(b9.yaw) * 0.030 * w, P0 = V(x + Math.sin(b9.yaw) * 0.46, 1.33 * k, z + Math.cos(b9.yaw) * 0.46);
    const q = { x: x + 0.012 * va, z: z + 0.030 * va, yaw: b9.yaw, suelo: 0, y: (0.970 - 0.004 * Math.abs(w)) * k - 0.055 * ru, pel: [0.02 + 0.10 * ru, 0.03 * w, 0.045 * w + 0.05 * va], tro: [0.05 + 0.012 * re + 0.08 * ru - 0.05 * aleja, -0.03 * w, -0.06 * w - 0.06 * va],
      cab: [0.02 * on(t, 4, 0.3) - 0.07 * aleja + 0.09 * acie, 0.03 * (lee - 0.5), 0.05 * Math.sin(t * TAU / 4.1)], pies: F9, rods: [], mira: [[-1e3, P0]], L: [[1, K9.dedo(tap)]], R: [[1, K9.una]] };
    C.pon(P, q, t); K9.pon(P); P.G.updateMatrixWorld(true);
    const i = Math.floor(t / 2.7), xp = t - i * 2.7 - 0.4 - 1.8 * hs(i, 3), par = Math.exp(-((xp / 0.055) ** 2));
    cara.set({ parpado: Math.max(par, 0.30 + 0.25 * ru), dolor: 0, ceno: 0.22 * aleja * (1 - acie) + 0.35 * ru, cejas: 0.35 * aleja + 0.5 * acie, ojoAbre: 0, entorna: 0.40 * (1 - acie), ancha: 0.30 + 0.55 * acie, abre: 0.05 + 0.20 * acie, silbo: 0, hunde: 0, u: 0, mira: [0.05 * (lee - 0.5), -0.16] });
  }

  // ================================================================ cuándo se le ve
  const fr = new THREE.Frustum(), mm = new THREE.Matrix4(), es = new THREE.Sphere(V(0, 0, 0), 1.5); let puesto = null;
  function set(t, cam) {
    puesto = null; const y = G.parent ? G.parent.position.y : 0, c = conMovil(t) ? b9 : centro(t > TB.vacio && t < TB.precio ? H5 : H1, t > TB.vacio && t < TB.precio ? t - TB.bum5 : t < TB.vacio ? S.cuento(t) - TB.bum : -9);
    mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(mm); es.center.set(c.x + 0.7, 0.8 + y, c.z - 0.9); es.radius = 2.6;                                                                // con su sombra, que cae hacia (+0,5, −0,85)
    const d = cam.position.distanceTo(es.center), v = fr.intersectsSphere(es) && d < 260 && y > -500; G.visible = v; TEL.visible = false; if (!v) return; cara.fino(d < 2.6); (conMovil(t) ? ponMovil : pon)(t); puesto = t;
  }
  function ancla(n, t) { if (n !== 'conductor') return null; const a = puesto, va = x => (conMovil(x) ? ponMovil : pon)(x); if (a !== t) va(t); P.G.updateMatrixWorld(true); const p = P.mesh.localToWorld(P._local('head').add(V(0, 0.27 * k, 0))).toArray(); if (a !== t && a !== null) { va(a); P.G.updateMatrixWorld(true); } return p; }
  void E;
  return { G, set, ancla, P, cara, pon, ponMovil, K9 };
}
