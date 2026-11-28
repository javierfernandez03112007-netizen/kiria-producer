// ---------------------------------------------------------------- «Intento 200»: LOS PLANOS (cada uno con su cámara, su luz y lo que pasa; cortes secos entre ellos)
// De momento, los fotogramas de estilo para Javi (window.FRAME = 1, 2, 3): el salto a media vuelta de la tabla visto desde abajo y de lado; la tabla y las
// zapatillas de cerca; la cara del chaval sentado en la escalera con la tabla.
const STYLE = {
  1: { mood: { oro: 1 }, act: 'airflip', cam: { p: [2.15, 1.45, -6.6], l: [1.35, 2.25, -1.8], f: 48 }, dof: 0.06, shR: 30, shC: [3, 2, 8] },
  2: { mood: { oro: 1 }, act: 'airflip', cam: { p: [2.25, 1.86, -3.05], l: [1.35, 2.07, -1.8], f: 36 }, dof: 0.32, shR: 2.5, shC: [1.3, 1.9, -1.8] },
  3: { mood: { oro: 1 }, act: 'top', cam: { p: [0.42, 1.5, -2.62], l: [-0.66, 2.12, -1.86], f: 52 }, dof: 0.12, shR: 4, shC: [-0.7, 1.4, -1.8] },
  4: { mood: { oro: 1 }, act: 'face', cam: { p: [-0.02, 2.5, -2.55], l: [-0.7, 2.7, -1.86], f: 32 }, dof: 0.3, shR: 3, shC: [-0.7, 2.0, -1.8] },
};
function shotAt(t) { if (window.LAB) return window.LAB; if (window.FRAME) return STYLE[window.FRAME];
  let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; return SHOTS[i]; }
function camAt(t) { const sh = shotAt(t);
  if (sh.cam && typeof sh.cam === 'function') { if (typeof sh.act === 'function') sh.act(t, t - sh.t0, sh); const c = sh.cam(t, t - sh.t0, sh); return { p: c.p, l: c.l, f: c.f, roll: c.roll || 0 }; }
  const c = sh.cam, st = { p: _v(...c.p), l: _v(...c.l), f: c.f, roll: c.roll || 0 };
  if (sh.follow) { const x = trickState(t + (sh.t0 ?? -1)).board.x; st.p.x += x; st.l.x += x; } return st; }
function buildCam() { }
// el desenfoque de movimiento no cruza los cortes (el instante de antes se busca dentro del mismo plano)
function prevT(t, dt) { const sh = shotAt(t); return Math.max(sh.t0 !== undefined && typeof sh.cam === 'function' ? sh.t0 : 0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return 0; }
function dofAt(t, st) { const f = st.p.distanceTo(st.l), k = shotAt(t).dof ?? 0; return { focus: f, scale: k * f }; }
