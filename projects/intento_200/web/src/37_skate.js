// ---------------------------------------------------------------- «Intento 200»: EL TRUCO Y LAS CAÍDAS (todo depende de τ, los segundos desde el «pop»; antes, negativo)
// Física de verdad en lo que se ve: la pelvis sigue una parábola (g = 9,81) desde que despega; la tabla gira una vuelta entera sobre su eje largo en 0,28 s;
// llega a la plaza de abajo cuando sus ruedas tocan el suelo (SK.tL); al caer, el cuerpo amortigua (rodillas) y sigue rodando.
// Va «de regular»: pie izquierdo delante, mirando a −z, avanzando hacia +x (el morro de la tabla).
const SK = { v: 4.6, x0: -0.3, vy: 3.0, g: 9.81 };
SK.deckT = PZ.H + BD.GY + BD.TH / 2; SK.gDeck = BD.GY + BD.TH / 2;                  // altura de la lija con la tabla plana arriba (terraza) y abajo (plaza)
// distancia pelvis–planta del pie: montando 0,80; agachado 0,56; estirado al saltar 0,70; recogido 0,42; al coger la tabla 0,60; al llegar al suelo 0,72
const DK = { T: [-0.32, -0.06, 0.0, 0.1, 0.22, 0.4, 0.62], V: [0.8, 0.56, 0.7, 0.52, 0.42, 0.6, 0.72] };
const dAir = τ => mono(τ, DK.T, DK.V);
const yBall = τ => SK.deckT + 0.7 + SK.vy * τ - 0.5 * SK.g * τ * τ;
SK.tL = (() => { let a = 0.3, b = 1.5; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (yBall(m) - dAir(m) > SK.gDeck) a = m; else b = m; } return (a + b) / 2; })();
SK.xL = SK.x0 + SK.v * SK.tL;
const DL = { T: [0, 0.05, 0.13, 0.35, 0.75], V: [0.72, 0.6, 0.48, 0.62, 0.8] };        // al caer: amortigua y se levanta
// ---- posturas (ángulos de las articulaciones; lo que no está, como de pie). Brazos: hombro x<0 adelante, z hacia fuera; codo x<0 doblado.
// Piernas (solo cuando van sueltas): cadera x<0 muslo adelante; rodilla x>0 doblada; tobillo x>0 punta abajo.
const PO = {
  RIDE: { spine: [0.12, 0, 0], chest: [0.05, -0.22, 0], neck: [0, -0.25, 0], head: [0.05, -0.55, 0], shL: [-0.15, 0, -0.32], elL: [-0.45, 0, 0], shR: [0.1, 0, 0.36], elR: [-0.4, 0, 0] },
  CROUCH: { spine: [0.55, 0, 0], chest: [0.18, -0.15, 0], neck: [-0.15, -0.2, 0], head: [0.1, -0.45, 0], shL: [-0.65, 0, -0.38], elL: [-1.0, 0, 0], shR: [0.55, 0, 0.42], elR: [-0.55, 0, 0] },
  AIRUP: { spine: [0.28, 0, 0], chest: [0.08, -0.1, 0], neck: [0.15, 0, 0], head: [0.35, -0.2, 0], shL: [-0.45, 0, -1.15], elL: [-0.55, 0, 0], shR: [0.4, 0, 1.05], elR: [-0.7, 0, 0] },
  CATCH: { spine: [0.22, 0, 0], chest: [0.06, -0.12, 0], neck: [0.12, 0, 0], head: [0.3, -0.25, 0], shL: [-0.3, 0, -0.95], elL: [-0.45, 0, 0], shR: [0.3, 0, 0.88], elR: [-0.5, 0, 0] },
  ABSORB: { spine: [0.42, 0, 0], chest: [0.12, -0.15, 0], neck: [-0.05, -0.1, 0], head: [0.15, -0.4, 0], shL: [-0.55, 0, -0.65], elL: [-0.65, 0, 0], shR: [0.45, 0, 0.7], elR: [-0.6, 0, 0] },
  YES: { spine: [-0.08, 0, 0], chest: [-0.1, -0.1, 0], neck: [-0.2, 0, 0], head: [-0.25, -0.3, 0], shL: [-0.3, 0, -2.55], elL: [-0.5, 0, 0], shR: [-0.3, 0, 2.5], elR: [-0.55, 0, 0] },
  // caídas
  FLAIL: { spine: [-0.1, 0.2, 0.1], chest: [0, 0.1, 0], head: [-0.25, 0, 0], shL: [-1.9, 0, -0.5], elL: [-0.3, 0, 0], shR: [0.6, 0, 1.7], elR: [-0.25, 0, 0], hpL: [-0.6, 0, -0.15], knL: [0.7, 0, 0], hpR: [0.15, 0, 0.2], knR: [0.4, 0, 0] },
  BRACE: { spine: [0.3, 0, 0], chest: [0.1, 0, 0], neck: [-0.35, 0, 0], head: [-0.3, 0, 0], shL: [-1.5, 0, -0.3], elL: [-0.2, 0, 0], shR: [-1.4, 0, 0.35], elR: [-0.2, 0, 0], hpL: [-0.55, 0, -0.1], knL: [0.75, 0, 0], hpR: [-0.15, 0, 0.1], knR: [0.55, 0, 0], anL: [0.4, 0, 0], anR: [0.4, 0, 0] },
  PRONE: { spine: [0.05, 0, 0], neck: [-0.3, 0.35, 0], head: [-0.15, 1.05, 0], shL: [-2.3, 0, -0.45], elL: [-1.35, 0, 0], shR: [-0.35, 0, 0.55], elR: [-0.45, 0, 0], hpL: [-0.45, 0, -0.25], knL: [0.95, 0, 0], hpR: [0.05, 0, 0.1], knR: [0.2, 0, 0], anL: [0.55, 0, 0], anR: [0.75, 0, 0] },
  SITFALL: { spine: [0.1, 0, 0], chest: [0.05, 0, 0], head: [0.2, 0, 0], shL: [0.75, 0, -0.35], elL: [-0.2, 0, 0], shR: [0.7, 0, 0.35], elR: [-0.2, 0, 0], hpL: [-1.35, 0, -0.2], knL: [0.85, 0, 0], hpR: [-1.2, 0, 0.2], knR: [0.5, 0, 0] },
  SUPINE: { spine: [0.15, 0, 0], neck: [0.25, 0, 0], head: [0.2, 0.3, 0], shL: [-0.2, 0, -0.9], elL: [-1.2, 0, 0], shR: [-2.35, 0, 0.55], elR: [-2.25, 0, 0], hpL: [-1.0, 0, -0.15], knL: [1.5, 0, 0], hpR: [-0.3, 0, 0.15], knR: [0.4, 0, 0] },
  KNEES: { spine: [0.2, 0, 0], neck: [-0.4, 0, 0], head: [-0.3, 0, 0], shL: [-1.55, 0, -0.12], elL: [-0.1, 0, 0], shR: [-1.55, 0, 0.12], elR: [-0.1, 0, 0], hpL: [-1.45, 0, -0.08], knL: [1.65, 0, 0], hpR: [-1.4, 0, 0.08], knR: [1.6, 0, 0], anL: [0.9, 0, 0], anR: [0.9, 0, 0] },
  TIRED: { spine: [0.85, 0, 0], chest: [0.15, 0, 0], neck: [-0.35, 0, 0], head: [-0.25, 0, 0], shL: [-0.95, 0, -0.12], elL: [-0.25, 0, 0], shR: [-0.95, 0, 0.12], elR: [-0.25, 0, 0], hpL: [-0.45, 0, -0.1], knL: [0.45, 0, 0], hpR: [-0.45, 0, 0.1], knR: [0.45, 0, 0], anL: [-0.05, 0, 0], anR: [-0.05, 0, 0] },
  HEAD: { spine: [0.05, 0, 0], head: [-0.15, 0, 0], shL: [-2.3, 0, -0.55], elL: [-2.0, 0, 0], shR: [-2.3, 0, 0.55], elR: [-2.0, 0, 0] },
  RUNA: { spine: [0.25, 0, 0], chest: [0.05, 0, 0], head: [-0.15, 0, 0], shL: [-0.2, 0, -0.45], elL: [-1.1, 0, 0], shR: [-0.2, 0, 0.45], elR: [-1.1, 0, 0] },
  SHINSIT: { spine: [0.6, 0, 0], chest: [0.15, 0, 0], head: [0.4, 0, 0], shL: [-1.0, 0, -0.05], elL: [-0.55, 0, 0], shR: [-1.05, 0, 0.1], elR: [-0.5, 0, 0], hpL: [-1.8, 0, -0.1], knL: [2.1, 0, 0], hpR: [-1.25, 0, 0.2], knR: [0.35, 0, 0] },
  SHIN: { spine: [0.55, 0, 0], chest: [0.15, 0, 0], neck: [0.1, 0, 0], head: [0.35, 0, 0], shL: [-0.9, 0, -0.05], elL: [-0.5, 0, 0], shR: [-0.95, 0, 0.1], elR: [-0.45, 0, 0], hpL: [-1.35, 0, -0.1], knL: [1.9, 0, 0], hpR: [-0.15, 0, 0.05], knR: [0.25, 0, 0] },
};
const JN = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'wrL', 'shR', 'elR', 'wrR', 'hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'], LEGJ = new Set(['hpL', 'knL', 'anL', 'hpR', 'knR', 'anR']);
const PREST = { shL: [0, 0, -0.06], shR: [0, 0, 0.06], elL: [-0.12, 0, 0], elR: [-0.12, 0, 0] };
const pv = (P, n) => P[n] || PREST[n] || [0, 0, 0];
// mezcla de dos posturas (u de 0 a 1); legs = false deja las piernas como estén
function poseBlend(p, A, B, u, legs = true) { const J = p.userData.J; for (const n of JN) { if (!legs && LEGJ.has(n)) continue; const a = pv(A, n), b = pv(B, n); J[n].rotation.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)); } }
// pista de posturas: [[τ, 'NOMBRE'], …] → la mezcla que toca en τ (con suavizado)
function poseTrack(p, keys, τ, legs = true) { let i = 0; while (i < keys.length - 1 && τ >= keys[i + 1][0]) i++;
  if (i >= keys.length - 1 || τ <= keys[0][0]) { const k = τ <= keys[0][0] ? keys[0] : keys[keys.length - 1]; poseBlend(p, PO[k[1]], PO[k[1]], 0, legs); return; }
  const u = ss(clamp((τ - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); poseBlend(p, PO[keys[i][1]], PO[keys[i + 1][1]], u, legs); }
// giro del cuerpo a partir de hacia dónde va la columna (S) y hacia dónde mira el pecho (F)
function bodyQ(S, F) { const Y = S.clone().normalize(), Z = F.clone().addScaledVector(Y, -F.dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
// pistas de vectores: [[τ, [x, y, z]], …] con interpolación monótona por componente
function vtrack(keys, τ) { const T = keys.map(k => k[0]); return _v(mono(τ, T, keys.map(k => k[1][0])), mono(τ, T, keys.map(k => k[1][1])), mono(τ, T, keys.map(k => k[1][2]))); }
function strack(keys, τ) { return mono(τ, keys.map(k => k[0]), keys.map(k => k[1])); }
// ---- el suelo: nada del cuerpo lo atraviesa (si algo se mete, se sube el cuerpo entero)
const PROBES = [['head', 0, 0.11, 0, 0.13], ['chest', 0, 0.16, 0, 0.13], ['spine', 0, 0.05, 0, 0.13], ['pelvis', 0, -0.03, 0, 0.13], ['elL', 0, 0, 0, 0.045], ['elR', 0, 0, 0, 0.045], ['wrL', 0, -0.05, 0, 0.035], ['wrR', 0, -0.05, 0, 0.035],
  ['knL', 0, 0, 0, 0.065], ['knR', 0, 0, 0, 0.065], ['anL', 0, -0.06, 0.1, 0.03], ['anR', 0, -0.06, 0.1, 0.03], ['anL', 0, -0.06, -0.05, 0.03], ['anR', 0, -0.06, -0.05, 0.03], ['shL', 0, 0, 0, 0.06], ['shR', 0, 0, 0, 0.06]];
function groundFix(p) { p.updateMatrixWorld(true); const J = p.userData.J, k = p.userData.k; let lift = 0;
  for (const [n, x, y, z, r] of PROBES) { const w = J[n].localToWorld(_v(x * k, y * k, z * k)); const g = groundY(w.x, w.z); lift = Math.max(lift, g + r * k - w.y); }
  if (lift > 0) { p.position.y += lift; p.updateMatrixWorld(true); } return lift; }
// ---- la tabla durante el truco (marco «virtual» sin la vuelta: para poner los pies)
const PITCH = { T: [-0.06, 0.0, 0.06, 0.18, 0.4], V: [0, 0.36, 0.3, 0.0, 0.0] };
const GAP = { T: [0, 0.06, 0.14, 0.24, 0.34, 0.38], V: [0, 0.03, 0.1, 0.11, 0.03, 0] };
const flipRoll = (τ, t0 = 0.08, d = 0.28, turns = 1) => { const u = clamp((τ - t0) / d); return turns * (2 * Math.PI * u - Math.sin(2 * Math.PI * u)); };
// pies sobre la tabla (u a lo largo, v a lo ancho, lift encima, a = giro del pie): delante (izquierdo) y detrás (derecho)
const FEET = { T: [-0.32, -0.1, 0.0, 0.08, 0.16, 0.3, 0.38],
  L: { u: [0.17, 0.06, 0.08, 0.24, 0.2, 0.15, 0.15], v: [0, 0, 0, 0.3, 1.6, 0.4, 0], lift: [0, 0, 0, 0.04, 0.12, 0.1, 0], a: [0.5, 0.35, 0.35, 0.6, 0.8, 0.4, 0.3] },
  R: { u: [-0.2, -0.33, -0.34, -0.3, -0.25, -0.2, -0.17], v: [0, 0, 0, 0, 0, 0, 0], lift: [0, 0, 0, 0.02, 0.1, 0.09, 0], a: [0.12, 0.25, 0.25, 0.2, 0.15, 0.1, 0.1] } };
// estado del truco limpio en τ: tabla (centro, rumbo, cabeceo, vuelta, metros rodados) y cuerpo (pelvis, distancia a la planta)
function trickState(τ) { const L = PZ.LINE, s = {}; const xb = τ <= SK.tL ? SK.x0 + SK.v * τ : SK.xL + 4.3 * (τ - SK.tL) - 0.15 * (τ - SK.tL) ** 2;
  s.pitch = mono(τ, PITCH.T, PITCH.V); s.roll = flipRoll(τ); s.yaw = 0.06 * Math.sin(clamp(τ, 0, 0.8) * 7) * (τ > 0 && τ < SK.tL ? 1 : 0);
  let ys, yp, yb;
  if (τ < 0) { ys = SK.deckT; yp = ys + dAir(τ); yb = PZ.H + BD.GY + (τ > -0.06 ? 0.18 * Math.sin(s.pitch) : 0); }
  else if (τ < SK.tL) { yp = yBall(τ); ys = yp - dAir(τ); const yf = ys - BD.TH / 2 - mono(τ, GAP.T, GAP.V), ypv = PZ.H + BD.GY + 0.18 * Math.sin(s.pitch); yb = lerp(ypv, yf, ss(clamp(τ / 0.1))); }
  else { ys = SK.gDeck; yp = ys + mono(τ - SK.tL, DL.T, DL.V); yb = BD.GY; }
  s.board = _v(xb, yb, L); s.pel = _v(xb + 0.02, yp, L + 0.03); s.sole = ys; s.dist = xb + 8;
  return s; }
// pies: punto de apoyo y orientación en el marco virtual de la tabla (sin la vuelta)
function trickFeet(p, s, τ, w = 1) { const Rv = QY(s.yaw).multiply(QZ(s.pitch)), up = _v(0, 1, 0).applyQuaternion(Rv);
  for (const side of ['L', 'R']) { const F = FEET[side], u = mono(τ, FEET.T, F.u), v = mono(τ, FEET.T, F.v), lf = mono(τ, FEET.T, F.lift), a = mono(τ, FEET.T, F.a);
    const tr = ss(clamp((τ - PUSH.end) / 0.3)); let aa = side === 'L' ? lerp(Math.PI / 2 - 0.15, a, tr) : a;
    const loc = _v(u, deckTopY(u, clamp(v, -1, 1)) + lf, v * deckHW(u) * 0.9).applyQuaternion(Rv); let P = s.board.clone().add(loc); const toe = _v(Math.sin(aa), 0, -Math.cos(aa)).applyQuaternion(Rv);
    if (side === 'R' && tr < 1) { const G0 = _v(s.board.x - 0.54, PZ.H, PZ.LINE - 0.2); P = G0.lerp(P, tr); P.y += 0.12 * Math.sin(Math.PI * tr); }
    footOnGround(p, side, P, toe, up, toe.clone().multiplyScalar(0.8).add(_v(side === 'L' ? 0.15 : -0.1, 0.35, 0))); } }
// el chaval haciendo el truco limpio en τ (también la base de las caídas hasta que se separan)
const PUSH = { P: 0.72, c: 0.3, end: -0.62 };
function posePush(p, B, τ) { const s = trickState(τ), J = p.userData.J, ph = ((τ - PUSH.end) / PUSH.P % 1 + 1) % 1, x0 = s.board.x, L = PZ.LINE; poseReset(p);
  boardAt(B, s.board, 0, 0, 0, s.dist); const k = p.userData.k;
  // fases: 0–c apoyado (el pie se queda quieto en el suelo y la tabla avanza), c–1 vuelve por el aire hacia delante
  const contact = ph < PUSH.c, cs = contact ? ph / PUSH.c : (ph - PUSH.c) / (1 - PUSH.c), xs = 0.38 - 0.92 * (contact ? cs : 1 - cs);
  const foot = _v(x0 + xs, PZ.H + (contact ? 0 : 0.11 * Math.sin(Math.PI * cs)), L - 0.2), D = 0.78 - (contact ? 0.07 * Math.sin(Math.PI * cs) : 0);
  poseBlend(p, PO.RIDE, PO.RIDE, 0, false); J.chest.rotation.set(0.05, 0.1, 0); J.head.rotation.set(0.12, 0, 0); J.neck.rotation.set(0, 0, 0);
  J.shL.rotation.set(0.25 * Math.sin(ph * TAU), 0, -0.18); J.shR.rotation.set(-0.35 * Math.sin(ph * TAU), 0, 0.2); J.elL.rotation.x = -0.35; J.elR.rotation.x = -0.4;
  placeBody(p, _v(x0 + 0.02, SK.deckT + D + 0.02, L - 0.08), bodyQ(_v(0.12, 1, 0), _v(1, 0, -0.12)));
  footOnBoard(p, 'L', B, 0.1, -0.1, Math.PI / 2 - 0.15, 0, _v(1, 0.2, 0)); footOnGround(p, 'R', foot, _v(1, 0, -0.05), _v(0, 1, 0), _v(1, 0.3, 0));
  p.updateMatrixWorld(true); lookAtP(p, _v(x0 + 4, PZ.H + 0.3, L), 0.8); return s; }
function poseTrick(p, B, τ, o = {}) { if (τ < PUSH.end) return posePush(p, B, τ); const s = trickState(τ); poseReset(p);
  boardAt(B, s.board, s.yaw, s.pitch, s.roll, s.dist);
  poseTrack(p, o.poses || [[-0.6, 'RIDE'], [-0.2, 'CROUCH'], [0.0, 'AIRUP'], [0.3, 'CATCH'], [SK.tL, 'CATCH'], [SK.tL + 0.12, 'ABSORB'], [SK.tL + 0.7, 'RIDE']], τ, false);
  const lean = τ > 0 && τ < SK.tL ? 0.1 : 0.04, tr = ss(clamp((τ - PUSH.end) / 0.3)); placeBody(p, s.pel, bodyQ(_v(lean, 1, 0), _v(lerp(1, 0.12, tr), 0, lerp(-0.12, -1, tr))));
  trickFeet(p, s, τ); p.updateMatrixWorld(true);
  if (τ > -0.4 && τ < SK.tL + 0.25) lookAtP(p, s.board.clone().add(_v(0.25, 0, 0)), 0.75); else lookAtP(p, s.board.clone().add(_v(4, 1.2, 0)), 0.7);
  return s; }

// ---- LAS CAÍDAS: hasta «sep» es el truco (con la vuelta de la tabla que toque: turns); luego el cuerpo y la tabla siguen sus claves (tiempos desde que la
// tabla llega al suelo, s = τ − SK.tL; posiciones con z relativa a la línea). Cuerpo: [s, pelvis, columna S, pecho F, postura]. Tabla: [s, centro, [rumbo, cabeceo, vuelta]].
// run: tramo en que corre (las piernas con el paso de andar sin patinar, ph = metros / 1,05 / amplitud).
const TAU = Math.PI * 2, UD = BD.KH + BD.TH / 2;                                          // UD: altura del centro con la tabla boca abajo (apoyada en morro y cola)
const FALLS = {
  slam: { turns: 1.11, sep: -0.03, poses: [[0.1, 'FLAIL'], [0.3, 'BRACE'], [0.62, 'PRONE']],
    body: [[0.1, [4.28, 0.64, 0.05], [0.42, 0.9, 0], [0.25, -0.1, -1]], [0.22, [4.75, 0.48, 0.06], [0.78, 0.62, -0.1], [0.3, -0.35, -0.9]], [0.36, [5.25, 0.3, 0.08], [0.95, 0.3, -0.12], [0.2, -0.75, -0.6]],
      [0.48, [5.6, 0.2, 0.1], [1, 0.12, -0.15], [0.05, -0.95, -0.3]], [0.8, [6.3, 0.15, 0.14], [1, 0.03, -0.18], [0, -1, -0.08]], [1.3, [6.55, 0.14, 0.15], [1, 0.02, -0.2], [0.02, -1, -0.05]]],
    board: [[0.02, [3.86, 0.1, 0], [0, 0, TAU + 0.9]], [0.18, [4.75, 0.3, 0.12], [0.3, -0.2, TAU + 2.2]], [0.4, [5.7, UD, 0.3], [0.55, 0, 3 * Math.PI]], [1.3, [7.6, UD, 0.6], [0.75, 0, 3 * Math.PI]]] },
  upside: { turns: 0.5, sep: 0.0, poses: [[0.12, 'FLAIL'], [0.28, 'SITFALL'], [0.55, 'SUPINE']],
    body: [[0.12, [4.25, 0.62, 0.12], [0.2, 0.92, 0.35], [0.1, 0.35, -0.95]], [0.28, [4.65, 0.24, 0.3], [0.25, 0.7, 0.65], [0.05, 0.65, -0.75]], [0.5, [4.95, 0.16, 0.4], [0.2, 0.35, 0.92], [0, 0.92, -0.35]], [1.1, [5.05, 0.15, 0.42], [0.15, 0.3, 0.95], [0, 0.95, -0.3]]],
    board: [[0.0, [3.77, UD + 0.02, 0], [0, 0, Math.PI]], [0.25, [5.2, UD, -0.6], [0.6, 0, Math.PI]], [1.0, [6.8, UD, -1.5], [1.1, 0, Math.PI]]] },
  back: { turns: 1, sep: 0.02, poses: [[0.08, 'FLAIL'], [0.25, 'SITFALL'], [0.5, 'SUPINE']],
    body: [[0.08, [4.1, 0.68, 0.0], [-0.25, 0.97, 0.05], [0.1, 0, -1]], [0.25, [4.35, 0.3, 0.05], [-0.6, 0.8, 0.1], [0.05, 0.3, -0.95]], [0.45, [4.5, 0.17, 0.06], [-0.92, 0.38, 0.1], [0, 0.8, -0.6]], [1.0, [4.55, 0.15, 0.06], [-0.95, 0.3, 0.05], [0, 0.95, -0.3]]],
    board: [[0.3, [5.6, BD.GY, 0], [0, 0, TAU]], [1.5, [9.5, BD.GY, 0.3], [0.08, 0, TAU]]], roll: [[0, 0], [0.3, 1.8], [1.5, 7.2]] },
  hands: { turns: 1, sep: 0.06, poses: [[0.15, 'FLAIL'], [0.32, 'BRACE'], [0.55, 'KNEES']],
    body: [[0.15, [4.4, 0.6, -0.05], [0.1, 0.95, -0.3], [0.12, -0.3, -0.95]], [0.32, [4.75, 0.45, -0.3], [0.1, 0.6, -0.8], [0.05, -0.8, -0.6]], [0.55, [4.9, 0.52, -0.3], [0.05, 0.22, -0.98], [0, -1, -0.15]], [1.4, [4.95, 0.5, -0.3], [0.05, 0.25, -0.97], [0, -1, -0.18]]],
    board: [[0.4, [6.0, BD.GY, 0.1], [0.05, 0, TAU]], [1.6, [9.4, BD.GY, 0.4], [0.12, 0, TAU]]], roll: [[0, 0], [0.4, 2.2], [1.6, 6.8]] },
  runout: { turns: 2.3, sep: 0.3, run: [0.0, 1.25], poses: [[0.0, 'CATCH'], [0.15, 'RUNA'], [1.2, 'RUNA'], [1.5, 'TIRED']],
    body: [[0.0, [3.78, 0.86, 0.0], [0.15, 1, 0], [0.2, 0, -1]], [0.3, [4.9, 0.9, -0.1], [0.3, 1, -0.1], [0.8, 0, -0.6]], [0.7, [6.1, 0.9, -0.15], [0.25, 1, 0], [1, 0, -0.1]], [1.25, [6.9, 0.88, -0.15], [0.1, 1, 0], [1, 0, 0.05]], [1.6, [7.05, 0.74, -0.15], [0.45, 0.9, 0], [1, -0.3, 0.05]]],
    board: [[0.0, [3.95, 0.25, 0.9], [0.4, 0.3, 4.2 * Math.PI]], [0.18, [4.6, 0.32, 1.25], [0.9, 0.1, 4.7 * Math.PI]], [0.36, [5.3, UD, 1.45], [1.3, 0, 5 * Math.PI]], [1.2, [6.7, UD, 2.1], [2.0, 0, 5 * Math.PI]]] },
  shin: { turns: 1, sep: 0.2, poses: [[0.2 - SK.tL + 0.08, 'SHIN'], [0.4, 'SHIN'], [0.6, 'SHINSIT']],
    body: [[0.0, [3.77, 0.97, 0.0], [0.15, 1, 0], [0.15, 0, -1]], [0.18, [4.3, 0.82, 0.02], [0.2, 0.95, 0.15], [0.15, 0, -1]], [0.45, [4.6, 0.24, 0.15], [0.15, 0.85, 0.5], [0.1, 0.4, -0.9]], [1.0, [4.7, 0.2, 0.2], [0.1, 0.8, 0.6], [0.1, 0.5, -0.85]]],
    board: [[0.3 - SK.tL, [1.3, 1.45, -0.15], [0.2, -0.3, 2.6]], [-0.1, [4.25, UD, -0.4], [0.5, 0, Math.PI]], [0.8, [5.6, UD, -0.7], [0.9, 0, Math.PI]]] },
};
FALLS.fly = { turns: 1.6, sep: -0.55, run: [0.0, 1.2], poses: [[-0.2, 'CATCH'], [0.15, 'RUNA'], [1.15, 'RUNA'], [1.45, 'TIRED']],
  body: FALLS.runout.body, board: [[-0.42, [2.4, 1.2, 0.05], [0.4, -0.2, 2.6 * Math.PI]], [-0.2, [4.1, 0.62, 0.15], [1.2, -0.1, 3.4 * Math.PI]], [0.0, [5.6, 0.3, 0.2], [2.0, 0.0, 4.0 * Math.PI]], [0.2, [7.0, 0.22, 0.25], [2.6, 0.1, 4.5 * Math.PI]]] };
// el 199: cae bien, rueda, y una rueda se clava en una junta: la tabla se para en seco y él sale despedido corriendo, se lleva las manos a la cabeza
FALLS.almost = { turns: 1, sep: 0.5, run: [0.52, 1.3], poses: [[0.5, 'RIDE'], [0.62, 'FLAIL'], [0.8, 'RUNA'], [1.3, 'RUNA'], [1.6, 'HEAD']],
  body: [[0.62, [6.25, 0.8, 0.0], [0.45, 0.9, 0], [0.5, 0, -0.85]], [0.8, [6.95, 0.86, -0.05], [0.35, 1, 0], [0.9, 0, -0.4]], [1.3, [8.3, 0.9, -0.1], [0.15, 1, 0], [1, 0, -0.1]], [1.65, [8.75, 0.9, -0.1], [0, 1, 0], [0.6, 0, -0.8]]],
  board: [[0.56, [5.97, BD.GY + 0.02, 0], [0, -0.12, TAU]], [0.7, [6.05, BD.GY, 0.02], [0.05, 0, TAU]], [1.6, [6.08, BD.GY, 0.03], [0.08, 0, TAU]]], roll: [[0, 0], [0.5, 2.1], [0.6, 2.6], [1.6, 2.65]] };
const _legQ = {};
function legQuats(p) { const J = p.userData.J; return ['hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'].map(n => J[n].quaternion.clone()); }
function poseFall(p, B, τ, kind) { const F = FALLS[kind], L = PZ.LINE, sepT = SK.tL + F.sep;
  const turns = F.turns ?? 1, tState = τ2 => { const s = trickState(τ2); s.roll = flipRoll(τ2, 0.08, 0.28 * Math.max(1, turns), turns); return s; };
  if (τ <= sepT) { const s = poseTrick(p, B, τ); boardAt(B, s.board, s.yaw, s.pitch, flipRoll(τ, 0.08, 0.28 * Math.max(1, turns), turns), s.dist); return s; }
  // pose de las piernas justo al separarse (para mezclar sin saltos)
  if (!_legQ[kind]) { poseTrick(p, B, sepT); _legQ[kind] = legQuats(p); }
  const s0 = tState(sepT), sτ = τ - SK.tL, s1 = F.sep;
  const bk = [[s1, [s0.pel.x, s0.pel.y, s0.pel.z - L], [0.1, 1, 0], [0.12, 0, -1]], ...F.body.filter(k => k[0] > s1)];
  const P = vtrack(bk.map(k => [k[0], k[1]]), sτ); P.z += L; const Sv = vtrack(bk.map(k => [k[0], k[2]]), sτ), Fv = vtrack(bk.map(k => [k[0], k[3]]), sτ);
  poseReset(p); const pk = [[s1, sepT < 0.3 ? 'AIRUP' : 'CATCH'], ...F.poses.filter(k => k[0] > s1)]; poseTrack(p, pk.map(k => [k[0] + SK.tL, k[1]]), τ, true);
  // corre: piernas con el paso sin patinar; la distancia es la recorrida por la pelvis desde que empieza a correr
  if (F.run && sτ > F.run[0]) { let d = 0, prev = vtrack(bk.map(k => [k[0], k[1]]), F.run[0]); for (let u = F.run[0] + 0.02; u <= Math.min(sτ, F.run[1] + 0.3); u += 0.02) { const q = vtrack(bk.map(k => [k[0], k[1]]), u); d += Math.hypot(q.x - prev.x, q.z - prev.z); prev = q; }
    const amp = 1.25 * (1 - ss(clamp((sτ - F.run[1]) / 0.3))); if (amp > 0.02) walkPose(p, d / (STRIDE * 1.25), amp); }
  placeBody(p, P, bodyQ(Sv, Fv));
  // las piernas pasan de lo que tenían al separarse a la postura de la caída en 0,12 s
  const w = ss(clamp((τ - sepT) / 0.12)), J = p.userData.J, Q0 = _legQ[kind]; ['hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'].forEach((n, i) => { const q = J[n].quaternion.clone(); J[n].quaternion.copy(Q0[i]).slerp(q, w); });
  groundFix(p);
  // la tabla
  const bk2 = [[s1, [s0.board.x, s0.board.y, s0.board.z - L], [s0.yaw, s0.pitch, s0.roll]], ...F.board.filter(k => k[0] > s1)];
  const BP = vtrack(bk2.map(k => [k[0], k[1]]), sτ); BP.z += L; const BR = vtrack(bk2.map(k => [k[0], k[2]]), sτ);
  const dist = F.roll ? s0.dist + strack(F.roll, sτ) : s0.dist + 1.5 * (1 - Math.exp(-Math.max(0, sτ - s1) * 2));
  boardAt(B, BP, BR.x, BR.y, BR.z, dist);
  const up = Sv.clone().normalize().y; if (up > 0.55) { const J0 = p.userData.J, hx = J0.head.rotation.x, hy = J0.head.rotation.y; p.updateMatrixWorld(true); lookAtP(p, P.clone().add(Fv.clone().normalize().multiplyScalar(2)).add(_v(0, -0.6, 0)), 0.6);
    const k = ss(clamp((up - 0.55) / 0.3)); J0.head.rotation.x = lerp(hx, J0.head.rotation.x, k); J0.head.rotation.y = lerp(hy, J0.head.rotation.y, k); }
  return { board: BP, pel: P }; }

// x de la tabla en una caída (para que la cámara la siga)
function poseFallX(τ) { return trickState(Math.min(τ, SK.tL + 0.5)).board.x; }
