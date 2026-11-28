// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: LA CÁMARA (sigue siempre al billete, a distancia de persona, bien enfocada)
// Se mueve con una versión suavizada del camino del billete (sin tirones en los pases de mano en mano) y un desplazamiento por claves.
// En A–B y en H mira al muñeco y su billete; en G sube la mirada al sello que cae y la baja al golpe. Un solo corte: al volver al muñeco (H).
let CK = [];
// [t, desplazamiento de la cámara respecto al billete, desplazamiento del punto al que mira, fov] — por tramos de la voz
function buildCK() { const T = TT;
  CK = [[0.0, [0.42, 0.62, 1.55], [-0.03, 0.5, -0.3], 34], [T.stamps[0] - 0.5, [0.32, 0.6, 1.35], [-0.02, 0.4, -0.25], 34], [T.stamps[0] - 0.1, [0.1, 0.75, 0.8], [0, 0.2, -0.05], 40], [T.stamps[2] + 0.5, [0.12, 0.72, 0.85], [0, 0.18, -0.05], 40],
    [T.reveal + 0.1, [-1.3, 0.55, 1.45], [6.0, 0.4, -0.8], 42], [T.C - 0.15, [-1.5, 0.6, 1.6], [8.0, 0.4, -0.9], 42], [T.C + 0.7, [-1.4, 0.5, 1.45], [2.2, 0.0, -0.4], 44], [T.C + 1.6, [-2.4, 0.5, 1.3], [2.0, -0.1, -0.3], 46],
    [T.pay - 0.2, [-1.8, 0.4, 1.5], [1.4, -0.15, -0.3], 44], [T.pay + 0.6, [1.45, 0.55, -1.15], [-0.45, 0.12, 0.35], 42], [T.chain0 - 0.15, [1.35, 0.55, -1.05], [-0.45, 0.1, 0.35], 42],
    [T.chain0 + 0.35, [-2.4, 0.5, 1.35], [2.2, -0.15, -0.35], 46], [T.calles - 0.3, [-2.6, 0.55, 1.35], [2.2, -0.2, -0.35], 46], [T.lamps, [-3.8, 1.3, -1.9], [2.6, -1.3, 0.9], 50],
    [T.bridge - 0.1, [-1.5, 0.6, -6.2], [2.4, -2.6, 5.4], 54], [T.bridge + 0.9, [-3.2, 0.3, -6.8], [0.6, -2.6, 6.2], 54],
    [T.F + 0.4, [-1.6, 0.9, -4.2], [1.4, -0.7, 2.4], 48], [T.quarter + 0.3, [-1.8, 0.8, -4.2], [0.6, -0.7, 2.4], 48], [T.austria + 0.4, [-3.0, 0.9, -2.2], [2.2, -0.9, -0.6], 48], [T.plus + 0.4, [-3.2, 0.9, -2.1], [2.0, -1.2, -1.2], 48],
    [T.G + 0.6, [-7.2, -1.4, -7.6], [-0.2, 4.6, -1.4], 64], [T.drop - 0.2, [-7.6, -1.65, -7.95], [0.0, 3.6, -1.4], 64], [T.impact - 0.05, [-7.6, -1.65, -7.95], [0.0, 1.2, -1.4], 62], [T.H - 0.05, [-7.0, -1.2, -7.4], [0.0, 0.6, -1.4], 60]]; }
let CAMP = null;
function buildCam() { buildCK(); // camino suavizado del billete (gaussiana de 0,22 s), muestreado a 120 por segundo
  const n = Math.ceil(TT.H * 120) + 1, raw = [], sig = 0.22 * 120, K = Math.round(3 * sig);
  for (let i = 0; i < n; i++) { const t = i / 120; raw.push(t < TT.C ? billHold() : billPath(t)); }
  CAMP = []; for (let i = 0; i < n; i++) { let s = _v(), w = 0; for (let k = -K; k <= K; k++) { const j = clamp(i + k, 0, n - 1), g = Math.exp(-0.5 * (k / sig) ** 2); s.addScaledVector(raw[j], g); w += g; } CAMP.push(s.multiplyScalar(1 / w)); } }
function billHold() { return VOID.clone().add(_v(0.08, 1.1, 0.33)); }
function camTarget(t) { const f = clamp(t * 120, 0, CAMP.length - 1), i = Math.floor(f), u = f - i; return CAMP[i].clone().lerp(CAMP[Math.min(CAMP.length - 1, i + 1)], u); }
function camAt(t) { t = clamp(t, 0, TT.end);
  if (t >= TT.H) { const c = VOID.clone(), u = eio(clamp((t - TT.H) / (TT.mattress - TT.H))), v = eio(clamp((t - TT.mattress) / 1.2));
    const p0 = _v(0.62 - 0.22 * u, 1.74 - 0.06 * u, 2.2 - 0.62 * u), l0 = _v(0.05, 1.62 - 0.1 * u, 0.0), p1 = _v(1.9, 1.55, 2.7), l1 = _v(0.55, 0.62, 0.25);
    return { p: c.clone().add(p0.lerp(p1, v)), l: c.clone().add(l0.lerp(l1, v)), f: lerp(36, 40, v), roll: 0 }; }
  const T = CK.map(k => k[0]), comp = (j, c) => mono(t, T, CK.map(k => k[j][c])), C = camTarget(t);
  const p = C.clone().add(_v(comp(1, 0), comp(1, 1), comp(1, 2))), l = C.clone().add(_v(comp(2, 0), comp(2, 1), comp(2, 2)));
  if (t > TT.G - 0.4 && t < TT.H) { const sh = Math.max(0, 1 - (t - TT.impact) / 0.7) * (t > TT.impact ? 1 : 0); p.x += 0.08 * sh * Math.sin(t * 57); p.y += 0.06 * sh * Math.sin(t * 43 + 1); }
  return { p, l, f: mono(t, T, CK.map(k => k[3])), roll: 0 }; }
// el desenfoque de movimiento no cruza el corte de H
function prevT(t, dt) { return t >= TT.H && t - dt < TT.H ? TT.H : Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return t > TT.impact && t < TT.impact + 0.2 ? 0.07 * (1 - (t - TT.impact) / 0.2) : 0; }
// enfocado en lo importante (el billete / el muñeco): fondo apenas desenfocado
function dofAt(t, st) { const f = st.p.distanceTo(st.l); return { focus: f, scale: 0.06 * f }; }
