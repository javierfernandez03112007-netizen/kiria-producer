// ---------------------------------------------------------------- «Así funciona: el chip»: LA CÁMARA (a distancia de persona, despacio; ver PLAN.md)
// Cuatro tramos de claves (uno por zona). Entre zonas, la cámara salta tapada por un destello (plasma → espejos), el haz (espejos → oblea) o el fundido
// a oscuro (uña → la máquina que se monta). Dentro de cada zona, siempre en movimiento suave.
let CK = [], CKZ = [];
const Fp = (x, y, z) => [FW.x + x, FW.y + y, FW.z + z];
function buildCam() { const T = TT, M = typeof MIR_CAMS !== 'undefined' ? MIR_CAMS : null, C = typeof CHP_CAMS !== 'undefined' ? CHP_CAMS : null;
  const key = (t, A) => [t, [A[0], A[1], A[2]], [A[3], A[4], A[5]], A[6] || 40];
  const Z1 = [
    [0, [0.9, -48.25, 5.4], [-0.95, -47.85, 0.8], 42],                            // la máquina y su precio encima (3/4, a la altura de los ojos)
    [T.maquina, [0.3, -48.32, 4.3], [-1.25, -48.2, 1.0], 41],
    [T.dispara + 0.2, [-1.3, -48.5, 2.3], [-1.5, -48.55, 1.2], 40],              // de frente a la ventanilla
    [T.n50 + 0.5, [-1.5, -48.55, 1.42], [-1.5, -48.55, 0.55], 42],               // entra por la ventanilla
    [T.gotas + 0.5, [-1.5, -48.55, 1.0], [FW.x, FW.y, FW.z], 44],                 // las gotas cayendo (a 45 cm)
    [T.segundo + 0.2, [-1.49, -48.54, 0.97], [FW.x, FW.y, FW.z], 40],
    [T.sin + 0.4, Fp(0, 0.005, 0.4), Fp(0, 0, 0), 30],                            // el móvil, de frente
    [T.chip, Fp(0.03, 0.01, 0.4), Fp(0, 0, 0), 30],                               // se da la vuelta…
    [T.movil + 0.6, Fp(-0.05, 0.02, 0.36), Fp(0, 0.02, 0), 30],                   // …por detrás se vuelve transparente
    [T.final + 0.5, Fp(-0.03, 0.035, 0.24), Fp(0.01, 0.036, 0), 30],              // el chip brilla
    [T.todo, Fp(0.0, 0.04, 0.17), Fp(0.01, 0.034, 0), 32],
    [T.arena + 0.3, Fp(0, -0.065, 0.19), Fp(0, -0.125, 0), 40],                   // la arena cae y hace un montón
    [T.crece, Fp(0, 0.25, 1.15), Fp(0, -0.1, 0), 40],                              // se funde: aparece el crisol
    [T.cristal + 0.4, Fp(0.1, 0.5, 1.6), Fp(0, 0.33, 0), 40],                      // crece el lingote
    [T.obleas, Fp(0.05, 0.6, 1.5), Fp(0, 0.55, 0), 40],                            // se corta en obleas
    [T.dentro - 0.05, Fp(0, 0.56, 1.25), Fp(0, 0.47, 0.3), 40],                    // una oblea viene a cámara y baja de canto…
    [T.dentro + 0.75, Fp(0.08, 0.03, 0.2), Fp(0, 0, 0), 42],                       // …y estamos dentro: la gota a cámara lenta
    [T.aplasta + 0.5, Fp(0.1, 0.02, 0.17), Fp(0, 0, 0), 40],
    [T.plasma + 0.3, Fp(0.12, 0.01, 0.19), Fp(0, 0, 0), 40],
    [T.Z2, Fp(0.12, 0.01, 0.17), Fp(0, 0, 0), 40]];
  const dM = [0, -199.7, 0.9, 0, -200, 0, 40], Z2 = M ? [key(T.Z2, M.start), key(T.espejos, M.follow), key(T.lisos + 0.56, M.full || M.follow), key(T.alemania + 0.85, M.germany), key(T.decima + 0.2, M.bump), key(T.Z3, M.bump)]
    : [key(T.Z2, dM), key(T.Z3, dM)];
  const dC = [0, -149.9, 0.16, 0, -150, 0, 40], Z3 = C ? [key(T.Z3, C.wafer), key(T.circuito, C.die), key(T.d0, C.die2 || C.die), key(T.d1, C.city), key(T.r0, C.cityEnd), key(T.r1, C.finger), key(T.Z4, C.finger2 || C.finger)]
    : [key(T.Z3, dC), key(T.Z4, dC)];
  const Z4 = [[T.Z4, [6.2, -48.25, 8.6], [1.3, -48.8, 0], 44], [T.trabajo, [5.4, -48.3, 7.8], [1.3, -48.8, 0], 44], [T.n250, [4.8, -48.3, 8.4], [1.5, -48.8, 0], 44],
    [T.manda + 0.4, [2.4, -48.35, 6.2], [1.5, -48.6, 0.4], 42], [END, [2.1, -48.36, 5.6], [1.5, -48.6, 0.4], 42]];
  CKZ = [[0, Z1], [T.Z2, Z2], [T.Z3, Z3], [T.Z4, Z4]]; CK = Z1;
  for (const [, Z] of CKZ) for (let i = 1; i < Z.length; i++) if (Z[i][0] <= Z[i - 1][0]) console.error('ERROR claves de cámara desordenadas: ' + Z[i - 1][0].toFixed(2) + ' → ' + Z[i][0].toFixed(2)); }
function camAt(t) { const L = window.LAB ? labOf(t) : null; if (L && L.cam) { const C = L.cam; return { p: _v(C[0], C[1], C[2]), l: _v(C[3], C[4], C[5]), f: C[6] || 30, roll: 0 }; }
  t = clamp(t, 0, END); const T = TT;
  // la bajada a los transistores y la subida a la uña las lleva el módulo del chip (cambia de mundo cuando el cuadro es solo fondo)
  if (t >= T.d0 && t < T.d1 && typeof chpDive === 'function') return chpDive((t - T.d0) / (T.d1 - T.d0)).cam;
  if (t >= T.r0 && t < T.r1 && typeof chpRise === 'function') return chpRise((t - T.r0) / (T.r1 - T.r0)).cam;
  let Z = CKZ[0][1]; for (const [t0, z] of CKZ) if (t >= t0) Z = z; return camKeys(t, Z); }
// el desenfoque de movimiento no cruza los cambios de zona
function prevT(t, dt) { for (const [t0] of CKZ) if (t0 > 0 && t >= t0 && t - dt < t0) return t0; return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
// destellos: el plasma (→ espejos) y el haz (→ oblea)
function flashAt(t) { if (!TT.Z2) return 0; return 0.3 * bump(t, TT.Z2 - 0.28, TT.Z2 + 0.06, 0.24, 0.2) + 0.12 * bump(t, TT.Z3 - 0.18, TT.Z3 + 0.05, 0.15, 0.2); }
// desenfoque de fondo en los primeros planos (móvil, arena, chip): suave
function dofAt(t, st) { const f = st.p.distanceTo(st.l), L = window.LAB ? labOf(t) : null; if (L && L.dof !== undefined) return { focus: f, scale: L.dof };
  return { focus: f, scale: f < 0.6 ? 0.025 * f : 0 }; }
