// ---------------------------------------------------------------- «Así funciona: el chip»: LA CÁMARA (a distancia de persona; ver PLAN.md)
let CK = [];
function buildCam() { CK = [[0, [0, 0, 0.42], [0, 0, 0], 30], [END, [0, 0, 0.42], [0, 0, 0], 30]]; }
function camAt(t) { const L = window.LAB ? labOf(t) : null; if (L && L.cam) { const C = L.cam; return { p: _v(C[0], C[1], C[2]), l: _v(C[3], C[4], C[5]), f: C[6] || 30, roll: 0 }; } return camKeys(clamp(t, 0, END), CK); }
function prevT(t, dt) { return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return 0; }
function dofAt(t, st) { const f = st.p.distanceTo(st.l); return { focus: f, scale: (window.LAB && labOf(t).dof) ?? 0.02 * f }; }
