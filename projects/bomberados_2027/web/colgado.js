// EL COMPAÑERO DE LA CUERDA: «que estudiar sea tu mayor ADICCIÓN», hecho imagen. El compañero 1 (el ancho, el del cañón de confeti, el que se aburría con todo) cuelga sentado en su arnés debajo del rollo de la lona, enganchadísimo al móvil.
// La lona baja a tramos y el rollo le da en el casco (TB.topes): baja con ella SIN levantar la vista. En TB.suelta la mira venir, se le abren los ojos y se deja caer por la cuerda, siempre por delante del rollo.
//   const c = await makeColgado(THREE, R, ctx) → { G, set(t, cam), ancla('cabeza' | 'movil', t) → [x, y, z] | null, cabeza(t), tramo: [t0, t1], tFin, u(t) }      va DETRÁS de companeros (usa su Q[1]: cuerpo, traje, cara y móvil). Fuera del tramo no toca nada
// Función pura de t: el viaje de la cabeza (muelle de la cuerda + empujón del rollo + caída) se calcula UNA vez, al cargar, con S.lona; luego solo se lee la tabla. Todo cuelga de S.T y S.TB.
import { cl, mx, sm, kf } from './estado.js';
import { tramo as entre, pega } from './base.js';
import { parpadeo, saltitos } from './persona.js';
import { agarre } from './movil_mano.js';
import { makeArnes } from './novato_arnes.js';
import { toma } from './camara.js';
const TAU = Math.PI * 2, GR = Math.PI / 180, on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);

export async function makeColgado(THREE, R, ctx) {
  const { S, T, SIT, KEYS, M } = ctx, TB = S.TB, G = new THREE.Group(); G.name = 'colgado'; if (!M.companeros || !M.companeros.Q) return { G, set() {}, ancla: () => null };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), q = M.companeros.Q[1], { C, P, B, CARA } = q, e = q.e, kH = q.kH, CO = SIT.COLGADO, LO = SIT.LONA, K = agarre(THREE, C, q.M);
  const X0 = CO.x, Z0 = CO.z, HUECO = CO.hueco, YAW = CO.yaw;                                        // YAW: un poco hacia el sol (con 22° la cara le quedaba a contraluz)

  // ================================================================ EL ROLLO: su borde de abajo en el instante t (las mismas cuentas que lona.js: metros de tela, radio y el tironcito de cada parada)
  const ESC = LO.ancho / 6.7, H = (LO.y1 - LO.y0) / ESC, PARA = [TB.marca + 0.05, TB.linea1, TB.linea2], tiron = t => PARA.reduce((a, p) => a + (t > p ? 0.055 * Math.exp(-7 * (t - p)) * Math.sin(21 * (t - p)) : 0), 0), radio = L => 1.03 * Math.sqrt(0.062 * 0.062 + Math.max(0, H - L) * 0.0068);
  const rollo = t => { const k = S.lona(t), L = Math.min(H, k * H + (k > 0 ? tiron(t) : 0)), r = radio(L); return { y: LO.y1 - L * ESC, r: r * ESC, abajo: LO.y1 - (L + r) * ESC, z: LO.z + (0.05 + r) * ESC }; }, bajo = t => rollo(t).abajo;

  // ================================================================ EL VIAJE: u(t), la altura de lo más alto del casco. Quieto en su cuerda; el rollo le empuja; al parar, la cuerda lo recoge con un botecito; y en CAE se suelta
  const T0 = T.marca - 0.60, ENT = [TB.cae10, TB.lema, TB.linea2 - 0.30], REPO = [TB.lema - 0.02, TB.linea2 - 0.32, TB.suelta - 0.02].map(x => bajo(x) - HUECO), CAE = Math.min(TB.suelta, TB.precio + 0.42 - 0.88), GV = 9.4, DT = 1 / 480, T1 = CAE + 2.2, N = Math.ceil((T1 - T0) / DT) + 1;
  const tu = new Float64Array(N), tv = new Float64Array(N), TOQ = [];
  { let u = REPO[0] + 0.065, v = 0, d = u, i3 = 0, u0 = 0, v0 = 0; for (let n = 0; n < N; n++) { const t = T0 + n * DT, b = bajo(t) - 0.004, vb = (bajo(t + DT) - bajo(t - DT)) / (2 * DT);
    if (t < CAE) { const a = cl(-225 * (u - d) - 15 * v, -9.4, 42); v += a * DT; u += v * DT; if (u > b) { u = b; if (i3 < 3 && t > ENT[i3]) { while (i3 < 2 && t > ENT[i3 + 1]) i3++; d = REPO[i3]; TOQ.push([t, i3++]); } v = Math.min(v, vb); } u0 = u; v0 = v; }
    else { const x = t - CAE; v = v0 - GV * x; u = u0 + v0 * x - GV * x * x / 2; }
    tu[n] = u; tv[n] = v; } }
  const lee = (A, t) => { const x = cl((t - T0) / DT, 0, N - 1), i = Math.min(N - 2, Math.floor(x)); return mx(A[i], A[i + 1], x - i); }, u = t => lee(tu, t), v = t => lee(tv, t);
  // cuándo sale por abajo (lo dice la cámara)
  const enPx = (t, p) => { const c = toma(KEYS, t), a = V(...c.p), f = V(...c.f).sub(a).normalize(), r = V(-f.z, 0, f.x).normalize(), up = V(0, 0, 0).crossVectors(r, f), d = V(...p).sub(a), F = 960 / Math.tan(c.fov * GR / 2) / d.dot(f); return [540 + F * d.dot(r), 960 - F * d.dot(up)]; };
  let tFin = CAE + 0.3; while (tFin < T1 - 0.02 && enPx(tFin, [X0, u(tFin) + 0.04, Z0])[1] < 1925) tFin += 1 / 240;
  const TR = tFin + 0.05, T2 = TR + 1.35;                                                             // en TR ya está abajo y recupera la cuerda: cae detrás de él y la oferta se queda sola

  // ================================================================ EL ARNÉS (el mismo tipo que el del novato, sobre su traje), la anilla del ombligo, el descensor y la cuerda
  // el faldón, sentado: en el kit cuelga de la cadera (por detrás y por los lados quedaba como un aro); aquí va CON los muslos, como cuando lo aprietan las perneras. La misma malla con otros pesos, solo en su tramo
  const SENT = P.traje.map(m => { const g = m.geometry, X = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, kk = kH, bi = n => P.mesh.skeleton.bones.indexOf(P.bone[n]), sp = bi('spine05'), uL = bi('upperleg02.L'), uR = bi('upperleg02.R'); if (!X.count) return [m, g, g]; const si = SI.clone(), sw = SW.clone(); let hay = 0;
    for (let i = 0; i < X.count; i++) { const y = X.getY(i) / kk, x = X.getX(i), z = X.getZ(i); if (y > 1.03 || y < 0.62 || Math.abs(x) > 0.30) continue; const w = new Map(); for (let c = 0; c < 4; c++) { const v = SW.getComponent(i, c); if (v > 0) w.set(SI.getComponent(i, c), (w.get(SI.getComponent(i, c)) || 0) + v); }
      const pi = (w.get(uL) || 0) + (w.get(uR) || 0); if (!w.has(sp) || !pi || (y < 0.9 && [...w.keys()].some(b => b !== sp && b !== uL && b !== uR))) continue;
      const uu = sm(1.03, 0.9, y), de = sm(-0.06 * kk, 0.07 * kk, z), q0 = mx(mx(1, 0.26, sm(0.95, 0.72, y)), mx(1, 0.02, sm(1.00, 0.86, y)), de), q1 = Math.min(q0, mx(1, 0.03, sm(1.01, 0.85, y))), d = Math.min(w.get(sp), uu * (q0 - q1)), l = sm(-0.10, 0.10, x); if (d < 1e-4) continue;
      w.set(sp, w.get(sp) - d); w.set(uL, (w.get(uL) || 0) + d * l); w.set(uR, (w.get(uR) || 0) + d * (1 - l)); const L4 = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), to = L4.reduce((a, b) => a + b[1], 0); for (let c = 0; c < 4; c++) { si.setComponent(i, c, L4[c] ? L4[c][0] : 0); sw.setComponent(i, c, L4[c] ? L4[c][1] / to : 0); } hay++; }
    if (!hay) return [m, g, g]; const n = new THREE.BufferGeometry(); for (const [a, v] of Object.entries(g.attributes)) n.setAttribute(a, v); n.setAttribute('skinIndex', si); n.setAttribute('skinWeight', sw); n.setIndex(g.index); n.boundingSphere = g.boundingSphere; return [m, g, n]; });
  const u0 = P.traje[0].userData.geo; P.traje[0].userData.geo = [SENT[0][2], SENT[0][2]]; const AR = makeArnes(THREE, P); P.traje[0].userData.geo = u0; const k = kH, PLA = P.traje[0].geometry.attributes.position; let zO = 0; for (let i = 0; i < PLA.count; i++) if (Math.abs(PLA.getX(i)) < 0.05 && Math.abs(PLA.getY(i) - 1.03 * k) < 0.035) zO = Math.max(zO, PLA.getZ(i));
  const PIEZAS = [AR.malla], viste = si => { for (const [m, a, b] of SENT) m.geometry = si ? b : a; }; { const vistos = new Set(); for (const h of ['spine02', 'spine05']) for (const o of P.bone[h].children) if (o.isGroup && P.extra.includes(o) && o.children.some(c => c.geometry && c.geometry.type === 'TubeGeometry') && !vistos.has(o)) { vistos.add(o); PIEZAS.push(o); } }
  const OMB = V(0, 1.030 * k, zO + 0.030).sub(P.rest.spine05.h);                                      // la anilla, en su hueso
  const alu = new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.34, metalness: 0.92 }), azul = new THREE.MeshStandardMaterial({ color: 0x2b5c9c, roughness: 0.42, metalness: 0.6 }), neg = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6 });
  const DES = new THREE.Group(), mete = (g, m, x = 0, y = 0, z = 0, a = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(...a); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; DES.add(o); return o; };      // origen en la anilla, +Y a lo largo de la cuerda
  { const ovalo = (rx, ry, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return V(rx * Math.cos(a), ry * Math.sin(a), 0); }), true), 32, r, 8, true);
    const placa = z => { const s = new THREE.Shape(); s.moveTo(-0.020, 0.052); s.quadraticCurveTo(-0.034, 0.10, -0.030, 0.160); s.quadraticCurveTo(-0.022, 0.196, 0.004, 0.196); s.quadraticCurveTo(0.032, 0.190, 0.032, 0.150); s.quadraticCurveTo(0.030, 0.10, 0.018, 0.052); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 6 }); return g.translate(0, 0, z); };
    mete(ovalo(0.026, 0.026, 0.0052), alu, 0, -0.006, 0, [0, 0.35, 0]); mete(ovalo(0.021, 0.046, 0.0050), alu, 0, 0.036, 0.002); mete(new THREE.CylinderGeometry(0.0078, 0.0078, 0.036, 10), neg, 0.021, 0.036, 0.002);
    mete(placa(0.010), azul); mete(placa(-0.016), alu); for (const [x, y, r] of [[-0.004, 0.165, 0.015], [0.006, 0.110, 0.017]]) mete(new THREE.CylinderGeometry(r, r, 0.034, 16).rotateX(Math.PI / 2), alu, x, y, 0); mete(new THREE.CapsuleGeometry(0.0085, 0.075, 4, 10), neg, 0.052, 0.128, 0.010, [0, 0, -0.95]); }
  G.add(DES);
  const NC = 84, NR = 6, RC = 0.0062, pos = new Float32Array((NC + 1) * (NR + 1) * 3), nor = new Float32Array(pos.length), uv = new Float32Array((NC + 1) * (NR + 1) * 2), ix = []; for (let i = 0; i < NC; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + 1, c = a + NR + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gC.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); gC.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gC.setIndex(ix);
  const lc = document.createElement('canvas'); lc.width = lc.height = 64; { const x = lc.getContext('2d'); x.fillStyle = '#e4e2d8'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#c8541c'; x.lineWidth = 8; for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(o, 0); x.lineTo(o + 64, 64); x.stroke(); } x.strokeStyle = 'rgba(60,58,50,0.30)'; x.lineWidth = 2; for (let o = -64; o < 64; o += 10) { x.beginPath(); x.moveTo(o + 64, 0); x.lineTo(o, 64); x.stroke(); } }
  const tC = new THREE.CanvasTexture(lc); tC.wrapS = tC.wrapT = THREE.RepeatWrapping; tC.colorSpace = THREE.SRGBColorSpace; tC.anisotropy = 4;
  const CU = new THREE.Mesh(gC, new THREE.MeshStandardMaterial({ map: tC, roughness: 0.88, side: THREE.DoubleSide })); CU.castShadow = CU.receiveShadow = true; CU.frustumCulled = false; G.add(CU);
  const p0 = V(0, 0, 0), tg = V(0, 0, 0), a1 = V(0, 0, 0), a2 = V(0, 0, 0), FRE = V(0, 0, 1);
  function cuerda(pts, NN) { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); for (let i = 0; i <= NC; i++) { const w = i / NC; c.getPoint(w, p0); c.getTangent(w, tg); a1.crossVectors(tg, FRE).normalize(); a2.crossVectors(tg, a1); for (let j = 0; j <= NR; j++) { const an = j / NR * TAU, x = Math.cos(an), y = Math.sin(an), o = i * (NR + 1) + j; for (let d = 0; d < 3; d++) { const n = a1.getComponent(d) * x + a2.getComponent(d) * y; nor[o * 3 + d] = n; pos[o * 3 + d] = p0.getComponent(d) + n * RC; } uv[o * 2] = j / NR; uv[o * 2 + 1] = (p0.y - NN) * 14; } } for (const n of ['position', 'normal', 'uv']) gC.attributes[n].needsUpdate = true; }

  // ================================================================ LA POSTURA: sentado en el arnés (rodillas a la altura de la cadera, las piernas colgando y balanceándose), con la espalda un poco echada hacia atrás y la cabeza metida en el móvil
  const TOP = TOQ, tPuno = mx(TB.linea2, CAE, 0.36), golpes = t => TOP.reduce((a, [x]) => a + pega(t, x, 0.13, 0.03), 0), ALZA = CAE - 0.27;
  const pulgar = (s, t, f) => { const w = Math.max(0, Math.sin(t * f)) ** 3; P.girar(`finger1-2.${s}`, 0.24 * w, 0, 0.18 * w * (s === 'L' ? 1 : -1)); P.girar(`finger1-3.${s}`, 0.28 * w, 0, 0); };
  // a dos manos: cogido por la mitad de abajo, con los dedos por detrás; así, desde el dron, el aparato asoma por encima de los guantes
  const dosM = (t, f) => (Pe, s) => { const g = s === 'L' ? 1 : -1, a = V(g * 0.096, -0.146, -0.010), E3 = (x, y, z) => V(g * x, y, z).applyQuaternion(K.q); K.una(P, s); P.ik(s, a.applyQuaternion(K.q).multiplyScalar(kH).add(K.p), V(0.42 * g, -1, -0.15)); B.H.palma(P, s, E3(-0.46, 0.86, -0.22), E3(-0.74, -0.16, 0.60)); B.H.cierra(P, s, 0.52, false, 0.15); pulgar(s, t + (s === 'L' ? 0 : 0.13), f); };
  const coge = (que, s0, t, f) => (Pe, s) => { const ik = P.ik, g = s === 'L' ? 1 : -1; P.ik = (a, W) => ik.call(P, a, W, V(0.42 * g, -1, -0.15)); K[que](P, s); delete P.ik; pulgar(s, t + (s === 'L' ? 0 : 0.13), f); };
  function gestos(t) {
    const g = { t }; g.pu = entre(t, tPuno - 0.20, tPuno + 0.46, 0.18, 0.26); g.zas = pega(t, tPuno, 0.12, 0.05) + 0.8 * pega(t, tPuno + 0.24, 0.12, 0.05); g.al = sm(ALZA, ALZA + 0.15, t); g.cae = sm(CAE - 0.02, CAE + 0.16, t); g.toc = golpes(t);
    g.risa = Math.max(0.85 * entre(t, TB.linea1 + 0.16, TB.linea2 - 0.12, 0.16, 0.25), entre(t, TB.linea2 + 0.22, ALZA - 0.05, 0.25, 0.15) * (0.55 + 0.45 * sm(tPuno - 0.1, tPuno + 0.15, t))) * (1 - g.al); g.ja = Math.sin(t * TAU * 4.2) * g.risa; return g;
  }
  const piernas = (t, g) => {                                         // muslo: grados por encima de la horizontal · rodilla: el ángulo de la espinilla con la vertical (péndulos, cada uno a su aire; al bajar de golpe se quedan arriba y luego caen)
    const vv = v(t - 0.03), va = cl(-0.055 * vv, -0.12, 0.30) * (1 - g.cae), r = {};
    for (const [s, f] of [['L', 0], ['R', 2.5]]) { const d = s === 'L' ? 1 : -1, b = Math.sin((t - T0) * TAU * 0.74 + f); r[s] = { mu: 0.39 + 0.035 * b + 0.9 * va + (s === 'R' ? 0.03 : -0.02) + g.cae * (s === 'L' ? 0.20 : -0.22), ab: 0.17 + 0.02 * b + 0.10 * g.cae, es: 0.08 + 0.33 * b + 1.4 * va + g.cae * (s === 'L' ? 0.10 : -0.50), pie: -0.32 + 0.16 * Math.sin((t - T0) * TAU * 0.74 + f - 0.7) - 0.25 * g.cae, d }; }
    return r;
  };
  // la coronilla de verdad: los puntos de arriba del casco (en su hueso); el más alto de ellos, con la cabeza como esté, es el que toca el rollo
  const CORO = []; { const inv = new THREE.Matrix4(), w = V(0, 0, 0); P.G.updateMatrixWorld(true); inv.copy(P.bone.head.matrixWorld).invert(); const L = []; P.bone.head.traverse(o => { let d = o, si = false; while (d && d !== P.bone.head) { if (d.name === 'casco2') si = true; d = d.parent; } if (!si || !o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) L.push(w.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).clone()); });
    let ym = -9; for (const a of L) ym = Math.max(ym, a.y); const vis = new Set(); for (const a of L) { if (a.y < ym - 0.16) continue; const c = [a.x, a.y, a.z].map(n => Math.round(n / 0.012)).join(); if (!vis.has(c)) { vis.add(c); CORO.push(a); } } }
  const alto = () => { const m = P.bone.head.matrixWorld.elements; let y = -1e9; for (const a of CORO) y = Math.max(y, m[1] * a.x + m[5] * a.y + m[9] * a.z + m[13]); return y; };
  function postura(t) {
    const g = gestos(t), re = Math.sin(t * TAU * 0.30), lado = 0.010 * Math.sin((t - T0) * TAU * 0.31 + 0.6), gi = 3.5 * Math.sin((t - T0) * TAU * 0.23 + 0.5) + TOP.reduce((a, [x, i]) => a + (t > x ? (i % 2 ? -5 : 5) * Math.exp(-2.2 * (t - x)) * Math.sin(5.2 * (t - x)) : 0), 0);
    const yaw = (YAW + gi * (1 - 0.6 * g.cae)) * GR, x = (X0 + lado) / e, z = (Z0 + 0.03 * g.cae) / e, hip = 1.2, f = K.f;
    f.alto = mx(-0.085, -0.175, g.al) + 0.004 * on(t, 2, 0.6); f.lejos = mx(0.350, 0.265, g.al) + P.gordo; f.lado = mx(-0.004, 0.05, Math.max(g.pu * 0.4, g.al)); f.ladea = 0.05 * Math.sin(t * 1.9) + 0.10 * g.pu; f.recto = mx(0.55, 0.25, g.al);
    const est = { x, z, yaw, y: hip, suelo: 0, rods: [], pies: { L: { x, z, y: hip - 0.62, yaw, th: 0, alza: 0 }, R: { x, z, y: hip - 0.62, yaw, th: 0, alza: 0 } },
      pel: [-0.40 - 0.05 * g.cae + 0.02 * g.toc, 0, 0.03], tro: [0.37 + 0.012 * re + 0.10 * g.toc + 0.03 * g.ja + 0.05 * g.risa - 0.14 * g.al - 0.03 * g.zas, 0.03 * on(t, 1, 0.2), 0.05 + 0.02 * g.ja + 0.05 * g.pu],
      cab: [0.09 + 0.16 * g.toc + 0.05 * g.ja - 0.03 * g.risa + 0.05 * g.zas - 0.44 * g.al, 0.05 * g.al, 0.05 + 0.05 * g.risa + 0.05 * Math.sin(t * 1.3)] };
    // con las dos manos; en el acierto la derecha se suelta y hace el puño pequeño; al ver venir la lona, el móvil contra el pecho y la derecha a la maneta del descensor
    const puno = B.H.dirs({ ua: [0.42, -0.95, 0.30 - 0.18 * g.zas], la: [0.34, 0.95 - 0.55 * g.zas, 0.62], dir: [0.20, 1 - 0.5 * g.zas, 0.55], pal: [-0.8, 0.1, -0.4], puno: 0.96, hombro: [0, 0, 0.10] });
    const desc = (Pe, s) => { const o = P._local('spine05').add(OMB.clone().add(V(-0.075, 0.115, 0.02)).applyQuaternion(P._qCuerpo('spine05'))); B.mano(s, o, V(-0.9, -0.7, 0.1), V(0.80, 0.25, 0.35), V(0.1, 0.1, -1), { puno: 0.62, tope: 0.8 }); };
    est.L = [[1, dosM(t, 3.3 * TAU)], [Math.max(g.pu, g.al), coge('una', 'L', t, 0.001)]]; est.R = [[1, dosM(t, 3.9 * TAU)], [g.pu, puno], [sm(ALZA + 0.06, CAE + 0.10, t), desc]];
    C.pon(P, est, t);
    // las piernas, colgando
    const PI = piernas(t, g); for (const s of ['L', 'R']) { const a = PI[s], n = V(Math.sin(a.ab) * a.d * Math.cos(a.mu), Math.sin(a.mu), Math.cos(a.mu) * Math.cos(a.ab)), w = V(0.03 * a.d, -Math.cos(a.es), Math.sin(a.es)); P.apuntar([`upperleg01.${s}`, `upperleg02.${s}`], n); P.apuntar([`lowerleg01.${s}`, `lowerleg02.${s}`], w); P._pieQ(s, 0.14 * a.d, a.pie + 0.5 * a.es); }
    // la cabeza, a su altura: lo más alto del casco en u(t) (y nunca por encima del borde del rollo)
    P.G.updateMatrixWorld(true); P.G.position.y += (u(t) - alto()) / e; P.G.updateMatrixWorld(true); K.pon(P); return g;
  }
  const S1 = V(0, 0, 0), MB = new THREE.Matrix4();
  function pinta(t) {
    // la cuerda: de detrás de la lona, por encima de su hombro izquierdo y por delante del pecho, al descensor; y por debajo, entre las piernas, hasta el suelo
    const RO = rollo(t), xc = X0 + 0.165, zc = 0.105, pts = [], cae = t > TR ? 0.5 * 9.4 * (t - TR) ** 2 : 0;
    if (t <= tFin + 0.02) {
      const w = (h, a, b, c) => P.mesh.localToWorld(P._local(h).add(V(a, b, c).multiplyScalar(kH).applyQuaternion(P._qCuerpo('spine01')))), an = P.bone.spine05.localToWorld(OMB.clone()), ho = w('neck01', 0.150, 0.040, 0.01), pe = w('neck01', 0.118, -0.05, 0.135 + P.gordo * 0.5), di = pe.clone().sub(an).normalize(), Z = V(Math.sin(P.G.rotation.y), 0, Math.cos(P.G.rotation.y)); Z.addScaledVector(di, -Z.dot(di)).normalize();
      DES.visible = true; DES.position.copy(an); DES.quaternion.setFromRotationMatrix(MB.makeBasis(S1.clone().crossVectors(di, Z), di, Z)); DES.scale.setScalar(e);
      const dA = an.clone().addScaledVector(di, 0.185), dB = an.clone().addScaledVector(di, 0.115), ar = Math.max(RO.y, ho.y + 0.25), lg = cl(-0.05 * v(t - 0.05), -0.05, 0.12);
      pts.push(V(xc, LO.y1 - 0.25, zc), V(xc, Math.max(ar + 0.4, mx(ar, LO.y1, 0.5)), zc), V(xc, ar, zc), V(mx(xc, ho.x, 0.8), mx(ar, ho.y, 0.62), mx(zc, ho.z, 0.62)), ho, pe, dA, dB, an.clone().add(V(0.012, -0.02, 0.055)), an.clone().add(V(0.01, -0.30, 0.10 - lg)), an.clone().add(V(0.0, -0.95, 0.06 + 0.03 * Math.sin(t * 2.3))), V(X0 + 0.02 * Math.sin(t * 1.9), an.y - 2.2, 0.40), V(X0, Math.min(6.2, an.y - 3.2), 0.36));
    } else { DES.visible = false; const w = 0.05 * Math.sin((t - tFin) * 9); pts.push(V(xc, LO.y1 - 0.25 - cae, zc), V(xc, 13 - cae, zc), V(xc + 0.2 * w, 11 - cae, zc), V(xc + w, 9 - cae, 0.18), V(xc - w, 7 - cae, 0.25), V(xc, 5 - cae, 0.30)); }
    cuerda(pts, -cae);
  }
  function cara(t, g) {
    const Qh = P._qCuerpo('head'), o = P._local('head').add(CARA.ojos.clone().applyQuaternion(Qh)), aL = (g.al > 0.5 ? V(X0 + 0.1, rollo(t).y, 0.7) : K.mira(P)), d = P.mesh.worldToLocal(aL).sub(o).applyQuaternion(Qh.invert()), [sx, sy] = saltitos(t, 5, 0.03 * (1 - g.al)), mi = [cl(Math.atan2(d.x, d.z), -0.40, 0.40) - 0.10 * (1 - g.al) + sx, cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.32, 0.15) + sy];
    const f = { mira: mi, abre: 0.03 + g.risa * (0.16 + 0.10 * Math.max(0, g.ja)) + 0.16 * g.zas * g.pu + 0.52 * g.al, u: 0.22 * g.al, sonrie: (0.75 + 0.45 * g.risa + 0.3 * g.pu) * (1 - g.al), ancha: (0.25 + 0.40 * g.risa + 0.2 * g.pu) * (1 - g.al), eleva: 0.30 * g.risa, cejas: 0.22 + 0.30 * g.pu + 0.20 * g.toc + 0.85 * g.al, entorna: (0.08 + 0.22 * g.risa) * (1 - g.al), ojoAbre: 0.18 + 0.95 * g.al, ceno: 0 };
    f.parpado = Math.max(parpadeo(t, 2.1, [], 1 - g.al), 0.8 * pega(t, (TOP[1] || [0])[0], 0.07, 0.03)); f.parpado = cl(f.parpado + (1 - f.parpado) * 0.55 * Math.max(0, -mi[1] - 0.08)); CARA.set(f);
    const br = 0.030 * (1 - g.al) * (0.85 + 0.15 * Math.sin(t * 5)); CARA.mesh.material.emissive.setRGB(0.70 * br, 0.92 * br, 1.25 * br);      // la pantalla le ilumina un poco la cara
  }

  // ================================================================ montaje. Foto de su postura para que las anclas, pedidas para otro instante, no dejen huella
  const HU = Object.values(P.bone), guarda = () => ({ q: HU.map(b => b.quaternion.clone()), r: P.bone.root.position.clone(), p: P.G.position.clone(), y: P.G.rotation.y, mp: q.M.position.clone(), mq: q.M.quaternion.clone(), mv: q.M.visible, f: { ...K.f } });
  const repon = s => { HU.forEach((b, i) => b.quaternion.copy(s.q[i])); P.bone.root.position.copy(s.r); P.G.position.copy(s.p); P.G.rotation.set(0, s.y, 0); q.M.position.copy(s.mp); q.M.quaternion.copy(s.mq); q.M.visible = s.mv; Object.assign(K.f, s.f); P.G.updateMatrixWorld(true); };
  const PAPEL = []; for (const n of ['head', 'clavicle.L', 'clavicle.R']) P.bone[n].traverse(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.geometry.parameters.width - 0.020) < 1e-6) PAPEL.push(o); });
  const enTramo = t => t >= T0 && t <= tFin; let act = null; const DICHO = new Map();
  function set(t) {
    act = t; const si = enTramo(t); for (const o of PIEZAS) o.visible = si; viste(si); q.M.scale.setScalar(si ? 1.12 : 1); G.visible = t >= T0 && t < T2; if (!si) { CARA.mesh.material.emissive.setRGB(0, 0, 0); if (G.visible) pinta(t); return; }
    q.G.visible = true; for (const s of q.SO) s.visible = false; for (const m of PAPEL) m.visible = true; const g = postura(t); q.M.visible = true; cara(t, g); pinta(t);
  }
  const mide = () => { const c = P.mesh.localToWorld(P._local('head').add(q.top.clone().applyQuaternion(P._qCuerpo('head')))); return { cabeza: [c.x, c.y + 0.12, c.z], movil: K.mira(P).toArray() }; };
  function ancla(n, t) { if (!enTramo(t)) return null; let r = DICHO.get(t); if (!r) { if (t === act) r = mide(); else { const s = guarda(); postura(t); r = mide(); repon(s); } if (DICHO.size > 4000) DICHO.clear(); DICHO.set(t, r); } return r[n] || null; }
  set(-1); return { G, set, ancla, cabeza: t => ancla('cabeza', t), tramo: [T0, tFin], tFin, cae: CAE, toques: TOQ, u, v, bajo, postura, q };
}
