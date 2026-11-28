// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: LA CÁMARA (sigue siempre al billete, a distancia de persona, bien enfocada)
// Se mueve con una versión suavizada del camino del billete (sin tirones en los pases de mano en mano) y un desplazamiento por claves.
// En A–B y en H mira al muñeco y su billete; en G sube la mirada al sello que cae y la baja al golpe. Un solo corte: al volver al muñeco (H).
const CK = [ // [t, desplazamiento de la cámara, desplazamiento del punto al que mira, fov]
  [0.0, [0.55, 0.52, 2.2], [-0.04, 0.42, -0.32], 36], [3.3, [0.42, 0.5, 1.8], [-0.02, 0.32, -0.3], 35], [3.9, [0.12, 0.62, 0.86], [0, 0.02, -0.05], 38], [6.9, [0.1, 0.58, 0.8], [0, 0.0, -0.04], 38],
  [7.6, [-0.9, 0.45, 1.4], [0.9, 0.1, -0.2], 42], [8.6, [-2.4, 0.5, 1.3], [2.0, -0.1, -0.3], 46], [10.4, [-2.5, 0.45, 1.35], [2.2, -0.15, -0.35], 46],
  [15.4, [-2.5, 0.45, 1.4], [2.2, -0.15, -0.35], 46], [16.4, [-3.6, 1.4, 4.2], [1.6, -1.1, -0.8], 48], [19.0, [-3.2, 1.0, 3.6], [1.8, -0.8, -0.6], 48],
  [19.8, [-2.6, 0.55, 1.6], [2.2, -0.3, 0.2], 46], [22.2, [-2.8, 0.4, 0.6], [2.6, 0.2, -0.6], 46], [23.0, [-3.6, -0.6, 0.3], [3.4, 1.9, -1.4], 50], [23.6, [-3.7, -0.7, 0.2], [3.2, -0.6, -1.3], 50],
  [24.6, [-1.5, 1.25, 1.6], [0.2, 0.15, -0.3], 44], [25.6, [-1.3, 1.15, 1.3], [0.15, 0.1, -0.25], 44]];
let CAMP = null;
function buildCam() { // camino suavizado del billete (gaussiana de 0,22 s), muestreado a 120 por segundo
  const n = Math.ceil(TT.H * 120) + 1, raw = [], sig = 0.22 * 120, K = Math.round(3 * sig);
  for (let i = 0; i < n; i++) { const t = i / 120; raw.push(t < TT.C ? billHold() : billPath(t)); }
  CAMP = []; for (let i = 0; i < n; i++) { let s = _v(), w = 0; for (let k = -K; k <= K; k++) { const j = clamp(i + k, 0, n - 1), g = Math.exp(-0.5 * (k / sig) ** 2); s.addScaledVector(raw[j], g); w += g; } CAMP.push(s.multiplyScalar(1 / w)); } }
function billHold() { return VOID.clone().add(_v(0.08, 1.1, 0.33)); }
function camTarget(t) { const f = clamp(t * 120, 0, CAMP.length - 1), i = Math.floor(f), u = f - i; return CAMP[i].clone().lerp(CAMP[Math.min(CAMP.length - 1, i + 1)], u); }
function camAt(t) { t = clamp(t, 0, TT.end);
  if (t >= TT.H) { const u = eio(clamp((t - TT.H) / (TT.end - TT.H))), c = VOID.clone(); // H: de frente al muñeco, acercándose despacio
    return { p: c.clone().add(_v(0.66 - 0.28 * u, 1.66 - 0.05 * u, 2.25 - 0.55 * u)), l: c.clone().add(_v(0.05, 1.5, 0.0)), f: 36, roll: 0 }; }
  const T = CK.map(k => k[0]), comp = (j, c) => mono(t, T, CK.map(k => k[j][c])), C = camTarget(t);
  const p = C.clone().add(_v(comp(1, 0), comp(1, 1), comp(1, 2))), l = C.clone().add(_v(comp(2, 0), comp(2, 1), comp(2, 2)));
  if (t > TT.G - 0.4 && t < TT.H) { const sh = Math.max(0, 1 - (t - TT.impact) / 0.7) * (t > TT.impact ? 1 : 0); p.x += 0.08 * sh * Math.sin(t * 57); p.y += 0.06 * sh * Math.sin(t * 43 + 1); }
  return { p, l, f: mono(t, T, CK.map(k => k[3])), roll: 0 }; }
// el desenfoque de movimiento no cruza el corte de H
function prevT(t, dt) { return t >= TT.H && t - dt < TT.H ? TT.H : Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return t > TT.impact && t < TT.impact + 0.25 ? 0.35 * (1 - (t - TT.impact) / 0.25) : 0; }
// enfocado en lo importante (el billete / el muñeco): fondo apenas desenfocado
function dofAt(t, st) { const f = st.p.distanceTo(st.l); return { focus: f, scale: 0.06 * f }; }
