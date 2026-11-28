// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: EL CAMINO DEL BILLETE Y LO QUE HACE CADA UNO
// El billete manda: su camino está fijado por claves (x, y, z) y la gente estira la mano hasta él cuando le llega (cinemática inversa).
const CH = CHAIN.map(([x, z]) => _v(x - 0.2, 1.2, z * 0.69));          // dónde lo coge cada uno (delante de su mano)
const HOLD = 0.25, FLY = 0.45;
function chainTimes() { const T = []; let t = TT.catch1; for (let i = 0; i < CH.length; i++) { T.push([t, t + (i === CH.length - 1 ? TT.E - t : (i === 0 ? TT.D - t : HOLD))]); t = T[i][1] + FLY; } return T; }
const CT = chainTimes();
// claves del vuelo (desde que lo suelta el muñeco hasta que cae en la plaza)
const BK = (() => { const K = [[TT.C, [-10.02, 1.25, 0.33]], [7.55, [-9.7, 1.6, 0.35]], [8.0, [-9.0, 2.25, 0.3]], [8.7, [-7.6, 2.6, 0.2]], [9.4, [-6.0, 2.1, 0.35]], [10.0, [-4.7, 1.45, 0.55]]];
  CT.forEach(([a, b], i) => { const P = CH[i]; K.push([a, [P.x, P.y, P.z]]); if (b - a > 0.02) K.push([b, [P.x, P.y, P.z]]);
    if (i < CT.length - 1) { const Q = CH[i + 1], m = (b + CT[i + 1][0]) / 2; K.push([m, [(P.x + Q.x) / 2, 1.78, (P.z + Q.z) / 2]]); } });
  K.push([16.0, [17.6, 2.2, 0.3]], [16.8, [19.4, 3.1, 0.2]], [17.7, [21.2, 3.3, 0.1]], [18.6, [23.2, 2.9, 0.3]], [19.2, [25.2, 2.2, 1.0]], [19.6, [26.6, 1.8, 1.9]],
    [20.4, [28.6, 1.62, 2.35]], [21.2, [30.6, 1.68, 2.4]], [22.0, [32.6, 1.7, 1.8]], [22.6, [33.8, 2.1, 1.0]], [23.1, [34.6, 2.6, 0.6]], [23.55, [34.8, 2.7, 0.5]], [23.8, [34.2, 2.2, 0.9]], [24.4, [33.6, 0.03, 1.3]], [26.0, [33.6, 0.03, 1.3]]);
  return K; })();
function billPath(t) { const T = BK.map(k => k[0]); return _v(mono(t, T, BK.map(k => k[1][0])), mono(t, T, BK.map(k => k[1][1])), mono(t, T, BK.map(k => k[1][2]))); }
// el primer instante en que el billete pasa por x (para encender farolas y ventanas)
const _BX = (() => { const a = []; for (let t = TT.C; t <= TT.impact; t += 0.01) a.push([t, billPath(t).x]); return a; })();
function billTimeAtX(x) { if (x < -9.5) return TT.C; let mx = -1e9; for (const [t, bx] of _BX) { mx = Math.max(mx, bx); if (mx >= x) return t; } return x < 40 ? TT.G : null; }
// el billete: posición y giro (aleteo al volar; quieto y de cara en la mano); se deshace: un poco en A, por meses en B, y del todo al caer en G
function billAt(t) { const B = S.bill;
  if (t < TT.C) return;                                     // en las manos del muñeco (lo coloca poseHook)
  const P = billPath(t), V = billPath(t + 0.02).sub(billPath(t - 0.02)), sp = V.length() / 0.04; B.position.copy(P);
  const flying = sp > 0.6; B.rotation.set(-0.35 + (flying ? 0.5 * Math.sin(t * 13) : 0.1 * Math.sin(t * 3)), Math.atan2(V.x, V.z) * (flying ? 1 : 0) + (flying ? 0 : 0.2), flying ? 0.35 * Math.sin(t * 9 + 1) : 0);
  const dis = t < TT.impact ? 0.34 : 0.34 + 0.66 * ss(clamp((t - TT.impact - 0.3) / 1.4));
  billState(B, dis, 3, 0.05 + 0.1 * Math.max(0, Math.sin(t * 2))); billDustAt(t, B, t > TT.impact ? clamp((t - TT.impact) / 0.8) : 0.12, V.clone().normalize().multiplyScalar(-0.3).add(_v(0, 0.1, 0))); }
// A–B: el muñeco con el billete en las manos (lo mira; el sello baja tres veces); C: lo suelta y lo sigue con la mirada
function poseHook(t) { const P = PPL.P, J = P.userData.J, B = S.bill; poseReset(P); P.position.copy(VOID); P.rotation.set(0, 0.25, 0); breathe(P, t); breath(P, t, 0.6, 0.25); tone(P, 1);
  const k = P.userData.k; P.updateMatrixWorld(true);
  // el billete delante del pecho, plano hacia arriba e inclinado hacia la cámara; en B, más horizontal (para el sello)
  const flat = ss(clamp((t - TT.B + 0.3) / 0.6)) * (1 - ss(clamp((t - TT.C + 0.35) / 0.3))), hold = P.localToWorld(_v(0.0, 1.16 * k - 0.05 * flat, 0.34 * k));
  if (t < TT.C) { B.position.copy(hold); B.rotation.set(-0.6 - 0.95 * flat, 0.25, 0); B.updateMatrixWorld(true);
    const L = B.localToWorld(_v(-BILL.w * 0.42, 0, -0.01)), R = B.localToWorld(_v(BILL.w * 0.42, 0, -0.01)); reachTo(P, 'L', L.add(_v(0, -0.03, 0)), 1, _v(-0.5, -1, -0.3)); reachTo(P, 'R', R.add(_v(0, -0.03, 0)), 1, _v(0.5, -1, -0.3));
    const nS = TT.stamps.filter(s => t >= s).length, dis = 0.04 + 0.1 * ss(clamp(t / 3)) + nS * 0.075 + (nS > 0 ? 0.03 * Math.max(0, 1 - (t - TT.stamps[nS - 1]) * 4) : 0);
    billState(B, dis, nS, 0); billDustAt(t, B, 0.06 + nS * 0.05, _v(0.2, 0.15, 0.1)); }
  else { const u = clamp((t - TT.C) / 0.4); reachTo(P, 'R', hold.clone().add(_v(0.05 + 0.25 * u, 0.25 * u, 0.1)), 1 - u * 0.6, _v(0.5, -1, -0.3)); }
  P.updateMatrixWorld(true); lookAtP(P, t < TT.C + 0.1 ? hold : billPath(Math.min(t, TT.C + 1.2)), 0.95); J.head.rotation.x += 0.08;
  // el sello: baja, marca y sube (tres meses)
  const st = S.stamp; st.visible = t > TT.B - 0.1 && t < TT.C; if (st.visible) { B.updateMatrixWorld(true); let y = 0.5, nb = 0;
    for (let i = 0; i < 3; i++) { const s0 = TT.stamps[i], d = t - s0; if (d > -0.45 && d < 0.4) { nb = i; y = d < 0 ? 0.32 * Math.pow(-d / 0.45, 2) : 0.32 * ss(clamp(d / 0.4)); } else if (d >= 0.4) nb = Math.min(2, i + 1); }
    const box0 = B.localToWorld(_v(-BILL.w / 2 + BILL.w * (121 + nb * 72) / 1024, BILL.h / 2 - BILL.h * 387 / 512, 0.004)); const n = _v(0, 0, 1).applyQuaternion(B.quaternion);
    st.position.copy(box0).addScaledVector(n, y); st.quaternion.setFromUnitVectors(_v(0, 1, 0), n); } }
// D: la cadena: cada uno estira la mano cuando le llega, lo tiene un momento (se ilumina) y lo lanza al siguiente
function poseChain(t) { PPL.chain.forEach((m, i) => { const [a, b] = CT[i], J = m.userData.J; poseReset(m); m.position.set(m.userData.x, 0, m.userData.z);
  const next = CH[Math.min(CH.length - 1, i + 1)], prev = i ? CH[i - 1] : _v(-9, 1.5, 0), look = t < a ? billPath(Math.max(t, TT.C)) : t < b ? next : next;
  const dir = _v(look.x - m.position.x, 0, look.z - m.position.z), yaw0 = Math.atan2(1, 0); m.rotation.set(0, Math.atan2(dir.x, dir.z) * 0.85 + yaw0 * 0.15, 0); breathe(m, t + i); m.updateMatrixWorld(true);
  const near = ss(clamp(1 - (a - t) / 0.55)) * (1 - ss(clamp((t - b) / 0.5))), holding = t >= a && t <= b;
  if (near > 0.01) reachTo(m, 'R', holding ? billPath(t).add(_v(0, -0.05, 0)) : billPath(Math.min(Math.max(t, a - 0.15), b + 0.15)), near, _v(0.4, -1, -0.3));
  const P = m.userData.prop; if (P) { const k = m.userData.propKind; m.updateMatrixWorld(true);
    if (k === 'shovel') { J.shL.rotation.set(-0.5, 0, -0.25); J.elL.rotation.x = -1.6; m.updateMatrixWorld(true); P.position.copy(J.wrL.localToWorld(_v(0, -0.06, 0.02))); P.quaternion.copy(m.quaternion).multiply(QX(-0.35)); }
    else if (k === 'tray') { J.shL.rotation.set(-0.7, 0, -0.15); J.elL.rotation.x = -1.1; m.updateMatrixWorld(true); P.position.copy(J.wrL.localToWorld(_v(0, -0.06, 0.12))); P.quaternion.copy(m.quaternion); }
    else if (k === 'plank') { J.shL.rotation.set(-0.2, 0, -2.6); J.elL.rotation.x = -1.9; m.updateMatrixWorld(true); P.position.copy(m.localToWorld(_v(-0.1, 1.62 * m.userData.k, 0))); P.quaternion.copy(m.quaternion).multiply(QY(Math.PI / 2)); }
    else { P.position.copy(m.localToWorld(_v(-0.28, 0, 0.1))); P.quaternion.copy(m.quaternion); } }
  tone(m, holding ? 1 : t > b ? 0.55 : 0.12 + 0.3 * near); if (t > TT.impact) tone(m, 0.1); m.updateMatrixWorld(true); lookAtP(m, billPath(clamp(t, TT.C, TT.impact)), 0.85); }); }
const QX = a => new THREE.Quaternion().setFromAxisAngle(_v(1, 0, 0), a), QY = a => new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), a);
// E: los obreros del puente (trabajan cuando llega el billete)
function poseBuilders(t) { PPL.builders.forEach((m, i) => { poseReset(m); const on = t > TT.E + 0.2 * i; m.rotation.set(0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0); if (on) poseWork(m, t * 1.6, 1); breathe(m, t + i); tone(m, t > TT.impact ? 0.1 : on ? 0.85 : 0.15); m.updateMatrixWorld(true); lookAtP(m, billPath(clamp(t, TT.C, TT.impact)), 0.6); }); }
// F: los parados: sentados y grises; al pasar el billete se levantan, se encienden y se van andando hacia el puente
function poseBench(t) { PPL.bench.forEach((m, i) => { const x = 27.6 + i * 1.4, ts = billTimeAtX(x - 0.3) ?? 99, up = ss(clamp((t - ts) / 0.45)), walk = Math.max(0, t - ts - 0.5); poseReset(m);
  if (up < 1) { const J = m.userData.J; poseSit(m, 0.2 * (1 - up)); J.pelvis.position.y = lerp(0.47 * m.userData.k, m.userData.base.pelY, up); J.hpL.rotation.x *= 1 - up; J.hpR.rotation.x *= 1 - up; J.knL.rotation.x *= 1 - up; J.knR.rotation.x *= 1 - up; J.head.rotation.x = 0.45 * (1 - up); J.spine.rotation.x += 0.25 * (1 - up); }
  const d = walk * 1.3; m.position.set(x - d * 0.8, 0, 3.3 - d * 0.6); m.rotation.set(0, Math.PI + (walk > 0 ? -0.95 : 0), 0); if (walk > 0) walkPose(m, d / (STRIDE * 0.9), 0.9 * ss(clamp(walk / 0.3)));
  tone(m, t > TT.impact ? 0.08 : 0.12 + 0.8 * up); }); }
// G: la gente de la plaza mira al cielo al bajar el sello y se queda quieta y gris
function poseSquare(t) { const look = ss(clamp((t - TT.G - 0.2) / 0.5)); PPL.square.forEach((m, i) => { poseReset(m); breathe(m, t + i); m.updateMatrixWorld(true); lookAtP(m, _v(SQUARE.x, 6 + 10 * look, 0), 0.4 + 0.6 * look); m.userData.J.head.rotation.x -= 0.35 * look;
  tone(m, t > TT.impact ? 0.06 : 0.3 + 0.2 * Math.min(1, litAt(m.position.x, t))); }); }
function sealAt(t) { const s = S.seal, k = clamp((t - TT.G) / (TT.impact - TT.G)); s.visible = t > TT.G - 0.1 && t < TT.H; s.position.set(SQUARE.x, lerp(38, 0, Math.pow(k, 2.2)), 0); s.rotation.y = 0.3; }
function animAt(t, st) { const inH = t >= TT.H;
  for (const m of [...PPL.chain, ...PPL.builders, ...PPL.bench, ...PPL.square]) m.visible = !inH && t > TT.C - 0.6; PPL.benchMesh.visible = !inH; S.bill2.visible = inH;
  for (const m of PPL.chain) if (m.userData.prop) m.userData.prop.visible = !inH && t > TT.C - 0.6;
  if (!inH) { poseHook(t); billAt(t); poseChain(t); poseBuilders(t); poseBench(t); poseSquare(t); bridgeAt(t); sealAt(t); }
  else { // H: otra vez el muñeco, con un billete entero, mirándolo
    const P = PPL.P, B = S.bill2, k = P.userData.k; poseReset(P); P.position.copy(VOID); P.rotation.set(0, 0.25, 0); breathe(P, t); tone(P, 1); P.updateMatrixWorld(true); S.bill.visible = false; S.stamp.visible = false; S.seal.visible = false;
    const hold = P.localToWorld(_v(0, 1.18 * k, 0.33 * k)); B.position.copy(hold); B.rotation.set(-0.65, 0.25, 0); B.updateMatrixWorld(true); billState(B, 0.02, 0, 0);
    reachTo(P, 'L', B.localToWorld(_v(-BILL.w * 0.42, 0, -0.01)).add(_v(0, -0.03, 0)), 1, _v(-0.5, -1, -0.3)); reachTo(P, 'R', B.localToWorld(_v(BILL.w * 0.42, 0, -0.01)).add(_v(0, -0.03, 0)), 1, _v(0.5, -1, -0.3));
    P.updateMatrixWorld(true); lookAtP(P, hold, 0.9); BD2.p.visible = false; bridgeAt(t); }
  S.bill.visible = !inH; }
