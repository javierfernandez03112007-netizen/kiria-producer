// ---------------------------------------------------------------- «Lotería de Navidad»: LA CÁMARA (engine/REFERENCIAS.md)
// Tranquila por defecto (quieta o a la deriva lenta) y UN solo acento por idea (un empujón o un giro que frena despacio). Claves:
// [t, [posición], [a dónde mira], fov]. Se rellenan tramo a tramo (PLAN.md).
let CK = [];
function buildCam() { const T = TT;
  CK = [[0, [0, 2.2, 9.5], [0, 2.0, 0], 40], [END, [0, 2.2, 9.0], [0, 2.0, 0], 40]];
  for (let i = 1; i < CK.length; i++) if (CK[i][0] <= CK[i - 1][0]) console.error('ERROR claves de cámara desordenadas: ' + CK[i - 1][0].toFixed(2) + ' → ' + CK[i][0].toFixed(2)); }
function camAt(t) { const L = window.LAB ? labOf(t) : null; if (L && L.cam) { const C = L.cam; return { p: _v(C[0], C[1], C[2]), l: _v(C[3], C[4], C[5]), f: C[6] || 30, roll: 0 }; }
  t = clamp(t, 0, END); return camKeys(t, CK); }
function prevT(t, dt) { return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return 0; }
// desenfoque de fondo en los primeros planos (décimo, monedas, bola): suave
function dofAt(t, st) { const f = st.p.distanceTo(st.l), L = window.LAB ? labOf(t) : null; if (L && L.dof !== undefined) return { focus: f, scale: L.dof };
  return { focus: f, scale: f < 1.2 ? 0.02 * f : 0 }; }
