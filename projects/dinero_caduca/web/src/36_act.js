// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: EL CAMINO DEL BILLETE Y LO QUE HACE CADA UNO (al ritmo de la voz)
// El billete manda: su camino está fijado por claves (x, y, z) y la gente estira la mano hasta él cuando le llega (cinemática inversa).
const QX = a => new THREE.Quaternion().setFromAxisAngle(_v(1, 0, 0), a), QY = a => new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), a);
const CH = CHAIN.map(([x, z]) => _v(x - 0.2, 1.2, z * 0.69));          // dónde lo coge cada uno (delante de su mano)
const NCH = 6, HOLD = 0.17, FLY = 0.36;                                   // pasa por seis manos
let CT = [], BK = [];
function buildPath() {
  // la cadena: el primero lo cobra («pagaba») y lo tiene hasta «Nadie…» (le ponen el sello); luego vuela de mano en mano
  CT = []; let t = TT.pay; for (let i = 0; i < NCH; i++) { const end = i === 0 ? TT.chain0 : t + HOLD; CT.push([t, end]); t = end + FLY; }
  const K2 = [[TT.C, [-10.0, 1.2, 0.36]], [TT.C + 0.35, [-9.6, 1.7, 0.4]], [TT.C + 0.95, [-8.6, 2.4, 0.35]], [TT.C + 1.8, [-7.0, 2.5, 0.3]], [TT.C + 2.5, [-5.5, 1.85, 0.5]]];
  CT.forEach(([a, b], i) => { const P = CH[i]; K2.push([a, [P.x, P.y, P.z]]); if (b - a > 0.02) K2.push([b, [P.x, P.y, P.z]]);
    if (i < NCH - 1) { const Q = CH[i + 1], m = (b + CT[i + 1][0]) / 2; K2.push([m, [(P.x + Q.x) / 2, 1.7, (P.z + Q.z) / 2]]); } });
  const t6 = CT[NCH - 1][1];
  K2.push([t6 + 0.5, [14.6, 2.0, 0.0]], [TT.lamps, [16.4, 2.6, 0.2]], [TT.bridge + 0.1, [18.4, 3.0, 0.2]], [TT.bridge + 0.55, [21.0, 3.1, 0.2]], [TT.F, [24.0, 2.6, 0.9]],
    [TT.F + 0.6, [26.6, 1.75, 2.2]], [TT.quarter, [29.2, 1.65, 2.3]], [TT.austria - 0.1, [33.4, 1.75, 2.0]], [TT.austria + 0.5, [37.5, 2.3, 1.0]], [TT.austria + 1.1, [42.5, 2.3, 0.4]], [TT.plus, [47.2, 1.9, 0.6]],
    [TT.G, [48.0, 2.1, 0.6]], [TT.G + 0.8, [44.5, 2.6, 0.3]], [TT.G + 1.7, [40.6, 2.85, 0.3]], [TT.G + 2.4, [38.7, 2.9, 0.45]], [TT.drop, [38.55, 2.8, 0.45]], [TT.impact - 0.05, [38.5, 2.6, 0.4]], [TT.impact + 0.3, [38.5, 0.05, 0.4]], [TT.H, [38.5, 0.05, 0.4]]);
  BK = K2; }
function billPath(t) { const T = BK.map(k => k[0]); return _v(mono(t, T, BK.map(k => k[1][0])), mono(t, T, BK.map(k => k[1][1])), mono(t, T, BK.map(k => k[1][2]))); }
function billTimeAtX(x) { for (let t = TT.C; t <= TT.impact; t += 0.02) if (billPath(t).x >= x) return t; return null; }
// el billete en vuelo: aletea; en la mano de alguien, quieto; con el primero, plano boca arriba para el sello
function billAt(t) { const B = S.bill; if (t < TT.C) return;
  const P = billPath(t), V = billPath(t + 0.02).sub(billPath(t - 0.02)), sp = V.length() / 0.04; B.position.copy(P);
  const flying = sp > 0.6, firstHold = t >= CT[0][0] && t <= CT[0][1], flat = firstHold ? ss(clamp((t - CT[0][0]) / 0.5)) * (1 - ss(clamp((t - CT[0][1] + 0.3) / 0.3))) : 0;
  B.rotation.set(-0.35 - 1.2 * flat + (flying ? 0.5 * Math.sin(t * 13) : 0.08 * Math.sin(t * 3)), (flying ? Math.atan2(V.x, V.z) : 0.6) * (1 - flat), flying ? 0.35 * Math.sin(t * 9 + 1) : 0);
  const nS = 3 + (t >= TT.stampW ? 1 : 0), crush = t > TT.impact - 0.05;
  B.visible = !crush; billState(B, 0.2 + (t >= TT.stampW ? 0.03 : 0), nS, t > TT.valer && t < TT.valer + 0.6 ? 0.6 * Math.sin((t - TT.valer) / 0.6 * Math.PI) : 0.04);
  billDustAt(t, B, crush ? 0 : 0.1, V.clone().normalize().multiplyScalar(-0.3).add(_v(0, 0.1, 0)));
  // el sello del cuarto mes, sobre el billete del primero
  const st = S.stamp, d = t - TT.stampW; st.visible = d > -0.5 && d < 0.45; if (st.visible) { B.updateMatrixWorld(true); const y = d < 0 ? 0.3 * Math.pow(-d / 0.5, 2) : 0.3 * ss(clamp(d / 0.45));
    const box0 = B.localToWorld(_v(-BILL.w / 2 + BILL.w * (121 + 3 * 72) / 1024, BILL.h / 2 - BILL.h * 387 / 512, 0.004)), n = _v(0, 0, 1).applyQuaternion(B.quaternion); st.position.copy(box0).addScaledVector(n, y); st.quaternion.setFromUnitVectors(_v(0, 1, 0), n); } }
// A–C: el muñeco con su billete (lo mira; el sello baja tres veces y el billete se va comiendo); al decir «Austria» lo suelta y lo sigue con la mirada
function poseHook(t) { const P = PPL.P, J = P.userData.J, B = S.bill; poseReset(P); P.position.copy(VOID); P.rotation.set(0, 0.25, 0); breathe(P, t); breath(P, t, 0.6, 0.25); tone(P, 1);
  const k = P.userData.k; P.updateMatrixWorld(true);
  const flat = ss(clamp((t - TT.stamps[0] + 0.55) / 0.4)) * (1 - ss(clamp((t - TT.stamps[2] - 0.5) / 0.4))), hold = P.localToWorld(_v(0.0, 1.16 * k - 0.05 * flat, 0.34 * k));
  if (t < TT.C) { B.position.copy(hold); B.rotation.set(-0.6 - 0.95 * flat, 0.25, 0); B.updateMatrixWorld(true);
    reachTo(P, 'L', B.localToWorld(_v(-BILL.w * 0.42, 0, -0.01)).add(_v(0, -0.03, 0)), 1, _v(-0.5, -1, -0.3)); reachTo(P, 'R', B.localToWorld(_v(BILL.w * 0.42, 0, -0.01)).add(_v(0, -0.03, 0)), 1, _v(0.5, -1, -0.3));
    const nS = TT.stamps.filter(s => t >= s).length, dis = 0.05 + nS * 0.05 + (nS > 0 ? 0.03 * Math.max(0, 1 - (t - TT.stamps[nS - 1]) * 4) : 0);
    billState(B, dis, nS, 0); billDustAt(t, B, 0.06 + nS * 0.05, _v(0.2, 0.15, 0.1)); }
  else { const u = clamp((t - TT.C) / 0.4); reachTo(P, 'R', hold.clone().add(_v(0.05 + 0.25 * u, 0.25 * u, 0.1)), 1 - u * 0.6, _v(0.5, -1, -0.3)); }
  P.updateMatrixWorld(true); lookAtP(P, t < TT.C + 0.05 ? hold : billPath(Math.min(t, TT.C + 1.5)), 0.95); J.head.rotation.x += 0.08;
  const st = S.stamp; if (t < TT.C) { st.visible = t > TT.stamps[0] - 0.5 && t < TT.stamps[2] + 0.45; if (st.visible) { B.updateMatrixWorld(true); let y = 0.5, nb = 0;
    for (let i = 0; i < 3; i++) { const d = t - TT.stamps[i]; if (d > -0.45 && d < 0.4) { nb = i; y = d < 0 ? 0.28 * Math.pow(-d / 0.45, 2) : 0.28 * ss(clamp(d / 0.4)); } else if (d >= 0.4) nb = Math.min(2, i + 1); }
    const box0 = B.localToWorld(_v(-BILL.w / 2 + BILL.w * (121 + nb * 72) / 1024, BILL.h / 2 - BILL.h * 387 / 512, 0.004)), n = _v(0, 0, 1).applyQuaternion(B.quaternion);
    st.position.copy(box0).addScaledVector(n, y); st.quaternion.setFromUnitVectors(_v(0, 1, 0), n); } } }
// la cadena: cada uno estira la mano cuando le llega, lo tiene (se ilumina) y lo lanza al siguiente; el séptimo arregla la calle
function poseChain(t) { PPL.chain.forEach((m, i) => { const J = m.userData.J; poseReset(m); m.position.set(m.userData.x, 0, m.userData.z);
  if (i >= NCH) { m.rotation.set(0, Math.PI / 2, 0); if (t > TT.calles - 0.3) poseWork(m, t * 1.7, 1); breathe(m, t + i); tone(m, t > TT.impact ? 0.1 : t > TT.calles - 0.3 ? 0.8 : 0.15); m.updateMatrixWorld(true); lookAtP(m, billPath(clamp(t, TT.C, TT.impact)), 0.5); return; }
  const [a, b] = CT[i], next = CH[Math.min(NCH - 1, i + 1)], look = t < a ? billPath(Math.max(t, TT.C)) : next;
  const dir = _v(look.x - m.position.x, 0, look.z - m.position.z); m.rotation.set(0, Math.atan2(dir.x, dir.z) * 0.85 + Math.PI / 2 * 0.15, 0); breathe(m, t + i); m.updateMatrixWorld(true);
  const near = ss(clamp(1 - (a - t) / 0.45)) * (1 - ss(clamp((t - b) / 0.4))), holding = t >= a && t <= b;
  if (near > 0.01) reachTo(m, 'R', holding ? billPath(t).add(_v(0, -0.05, 0)) : billPath(Math.min(Math.max(t, a - 0.12), b + 0.12)), near, _v(0.4, -1, -0.3));
  const P = m.userData.prop; if (P) { const kd = m.userData.propKind; m.updateMatrixWorld(true);
    if (kd === 'shovel') { J.shL.rotation.set(-0.5, 0, -0.25); J.elL.rotation.x = -1.6; m.updateMatrixWorld(true); P.position.copy(J.wrL.localToWorld(_v(0, -0.06, 0.02))); P.quaternion.copy(m.quaternion).multiply(QX(-0.35)); }
    else if (kd === 'tray') { J.shL.rotation.set(-0.7, 0, -0.15); J.elL.rotation.x = -1.1; m.updateMatrixWorld(true); P.position.copy(J.wrL.localToWorld(_v(0, -0.06, 0.12))); P.quaternion.copy(m.quaternion); }
    else if (kd === 'plank') { J.shL.rotation.set(-0.2, 0, -2.6); J.elL.rotation.x = -1.9; m.updateMatrixWorld(true); P.position.copy(m.localToWorld(_v(-0.1, 1.62 * m.userData.k, 0))); P.quaternion.copy(m.quaternion).multiply(QY(Math.PI / 2)); }
    else { P.position.copy(m.localToWorld(_v(-0.28, 0, 0.1))); P.quaternion.copy(m.quaternion); } }
  tone(m, holding ? 1 : t > b ? 0.55 : 0.12 + 0.3 * near); if (t > TT.impact) tone(m, 0.1); m.updateMatrixWorld(true); lookAtP(m, billPath(clamp(t, TT.C, TT.impact)), 0.85); }); }
// los que hacen el puente (trabajan al decir «puente»)
function poseBuilders(t) { PPL.builders.forEach((m, i) => { poseReset(m); const on = t > TT.bridge - 0.2; m.rotation.set(0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0); if (on) poseWork(m, t * 1.6, 1); breathe(m, t + i); tone(m, t > TT.impact ? 0.1 : on ? 0.85 : 0.15); m.updateMatrixWorld(true); lookAtP(m, billPath(clamp(t, TT.C, TT.impact)), 0.6); }); }
// el paro del pueblo: cuatro sentados y grises; al decir «bajó un cuarto», uno se levanta, se enciende y se va a trabajar
function sitOn(m, k, x, z, yaw) { const J = m.userData.J; poseReset(m); poseSit(m, 0.2 * k); J.pelvis.position.y = lerp(m.userData.base.pelY, 0.47 * m.userData.k, k); J.hpL.rotation.x *= k; J.hpR.rotation.x *= k; J.knL.rotation.x *= k; J.knR.rotation.x *= k; J.head.rotation.x = 0.45 * k; J.spine.rotation.x += 0.25 * k; m.position.set(x, 0, z); m.rotation.set(0, yaw, 0); }
function poseBench(t) { PPL.bench.forEach((m, i) => { const x = 28.0 + i * 1.4, up = i === 1 ? ss(clamp((t - TT.quarter + 0.6) / 0.6)) : 0, walk = i === 1 ? Math.max(0, t - TT.quarter - 0.1) : 0;
  sitOn(m, 1 - up, x, 3.3, Math.PI); if (walk > 0) { const d = walk * 1.25; m.position.set(x - d * 0.75, 0, 3.3 - d * 0.65); m.rotation.set(0, Math.PI - 0.85, 0); walkPose(m, d / (STRIDE * 0.9), 0.9 * ss(clamp(walk / 0.3))); }
  tone(m, t > TT.impact ? 0.08 : i === 1 ? 0.12 + 0.85 * up : 0.12); m.updateMatrixWorld(true); }); }
// «en Austria, subió un 20 %»: fuera del pueblo, cinco sentados en el suelo; al decir «20 %» aparece el sexto
function poseAustria(t) { PPL.austria.forEach((m, i) => { const J = m.userData.J, x = 48.6 + (i % 3) * 1.25, z = -2.2 + Math.floor(i / 3) * 1.4 + (i % 2) * 0.25; poseReset(m); poseSit(m, 0.35);
  J.pelvis.position.y = 0.16 * m.userData.k; J.hpL.rotation.x = J.hpR.rotation.x = -1.35; J.knL.rotation.x = J.knR.rotation.x = 1.9; J.shL.rotation.set(-0.9, 0, -0.1); J.shR.rotation.set(-0.9, 0, 0.1); J.elL.rotation.x = J.elR.rotation.x = -0.6; J.head.rotation.x = 0.5;
  m.position.set(x, 0, z); m.rotation.set(0, -Math.PI / 2 + 0.3 * (i % 2 ? 1 : -1), 0); const app = i === 5 ? ss(clamp((t - TT.plus + 0.1) / 0.35)) : 1; m.scale.setScalar(Math.max(0.001, app)); m.visible = app > 0.01 && t < TT.H;
  tone(m, 0.1); }); }
// la plaza: miran al cielo cuando baja el sello; se quedan quietos y grises
function poseSquare(t) { const look = ss(clamp((t - TT.G - 0.3) / 0.8)); PPL.square.forEach((m, i) => { poseReset(m); breathe(m, t + i); m.updateMatrixWorld(true); lookAtP(m, _v(SQUARE.x, 6 + 10 * look, SQUARE.z), 0.4 + 0.6 * look); m.userData.J.head.rotation.x -= 0.35 * look;
  tone(m, t > TT.impact ? 0.06 : 0.35); }); }
// el sello del banco central: aparece arriba en «Entonces», baja despacio hasta «1933» y cae de golpe en «prohibieron»
function sealAt(t) { const s = S.seal, k1 = clamp((t - TT.G) / (TT.drop - TT.G)), k2 = clamp((t - TT.drop) / (TT.impact - TT.drop)); s.visible = t > TT.G - 0.1 && t < TT.H;
  const y = t < TT.drop ? lerp(22, 7.5, eio(k1)) : lerp(7.5, 0, Math.pow(k2, 3)); s.position.set(SQUARE.x, y, SQUARE.z); s.rotation.y = 0.3 + 0.05 * Math.sin(t); }
// las losas de la calle que se colocan al decir «calles» (entre la cadena y el río)
const PAVE = []; function buildExtras(G) { const m = new THREE.MeshStandardMaterial({ color: 0x3c3c3c, roughness: 0.85 }), R = rng(4);
  for (let i = 0; i < 10; i++) for (const z of [-1.6, 0, 1.6]) { const b = box(0.4, 0.06, 1.55, m, 14.4 + i * 0.4, 0.03, z); G.add(b); PAVE.push({ b, P: b.position.clone(), from: b.position.clone().add(_v((R() - 0.5) * 2, 2.5 + R() * 2, (R() - 0.5) * 3)), d: i * 0.045 + (z + 1.6) * 0.03, r: R() * 3 }); }
  // el colchón del final (acolchado, con la tela a rayas suaves)
  const c = cnv(512, 256), x = c.getContext('2d'); x.fillStyle = '#d9d9d9'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 512; i += 18) { x.fillStyle = 'rgba(0,0,0,0.06)'; x.fillRect(i, 0, 8, 256); }
  for (let i = 32; i < 512; i += 64) for (let j = 32; j < 256; j += 64) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(i, j, 4, 0, 7); x.fill(); }
  S.matt = rboxM(1.0, 0.22, 1.9, 0.08, new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.9 }), 3); G.add(S.matt); S.matt.visible = false;
  // el billete de hoy (otro dibujo, moderno y sin país)
  const c2 = cnv(1024, 512), y = c2.getContext('2d'), gr = y.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(1, '#a8a8a8'); y.fillStyle = gr; y.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 40; i++) { y.strokeStyle = `rgba(40,40,40,${0.08 + (i % 3) * 0.04})`; y.lineWidth = 2; y.beginPath(); y.ellipse(700, 256, 60 + i * 9, 30 + i * 5, 0.2, 0, 7); y.stroke(); }
  y.fillStyle = '#202020'; y.font = '900 170px Inter'; y.textAlign = 'left'; y.textBaseline = 'middle'; y.fillText('100', 60, 150); y.font = '900 90px Inter'; y.textAlign = 'right'; y.fillText('100', 980, 430);
  S.bill2.userData.mesh.material = billMat(texOf(c2), S.noiseT); S.bill2.userData.stamps.forEach(s => { s.visible = false; s.material = new THREE.MeshBasicMaterial({ visible: false }); }); }
function paveAt(t) { for (const p of PAVE) { const k = clamp((t - TT.calles + 0.15 - p.d) / 0.35), e = 1 - Math.pow(1 - k, 3); p.b.visible = k > 0; p.b.position.copy(p.from).lerp(p.P, e); p.b.rotation.set(p.r * (1 - e), 0, p.r * 0.5 * (1 - e)); } }
// H–J: otra vez el muñeco, con un billete de hoy: pierde valor (se come por los bordes), encoge con la inflación, lo mira, mira a cámara,
// y al decir «Mándaselo…» aparece un colchón: se arrodilla y lo mete debajo
function poseEnd(t) { const P = PPL.P, B = S.bill2, k = P.userData.k, J = P.userData.J; poseReset(P); P.position.copy(VOID); P.rotation.set(0, 0.25, 0); breathe(P, t); tone(P, 1);
  const kneel = ss(clamp((t - TT.mattress - 0.35) / 0.7)); if (kneel > 0) poseKneel(P, kneel); P.updateMatrixWorld(true);
  const dis = 0.02 + 0.16 * ss(clamp((t - TT.lose) / 0.9)), sc = 1 - 0.12 * ss(clamp((t - TT.infl) / 0.7));
  const M = S.matt, mk = ss(clamp((t - TT.mattress) / 0.4)); M.visible = mk > 0.01; M.position.set(VOID.x + 0.95, 0.11, 0.35); M.rotation.set(0, 0.25, 0); M.scale.set(mk, mk, mk);
  let hold = P.localToWorld(_v(0, 1.18 * k, 0.33 * k)); const under = M.localToWorld(_v(-0.48, 0.0, 0.0)), slide = ss(clamp((t - TT.colchon + 0.6) / 0.6));
  if (kneel > 0) hold = hold.clone().lerp(under.clone().add(_v(-0.05, 0.05, 0)), ss(clamp((t - TT.mattress - 0.6) / 0.6)));
  B.position.copy(hold).lerp(under.clone().add(_v(0.25, 0.0, 0)), slide); B.rotation.set(-0.65 - 0.9 * ss(clamp((t - TT.mattress - 0.6) / 0.6)), 0.25, 0); B.scale.setScalar(sc); B.updateMatrixWorld(true); billState(B, dis, 0, 0);
  if (slide < 0.98) { reachTo(P, 'R', B.localToWorld(_v(BILL.w * 0.42, 0, -0.01)).add(_v(0, -0.03, 0)), 1, _v(0.5, -1, -0.3)); if (kneel < 0.5) reachTo(P, 'L', B.localToWorld(_v(-BILL.w * 0.42, 0, -0.01)).add(_v(0, -0.03, 0)), 1, _v(-0.5, -1, -0.3)); }
  B.visible = slide < 0.95; P.updateMatrixWorld(true);
  const up = ss(clamp((t - TT.ask - 1.6) / 0.5)) * (1 - kneel); lookAtP(P, hold.clone().lerp(_v(VOID.x + 0.9, 1.55, 2.2), up), 0.95);
  billDustAt(t, B, t > TT.lose && slide < 0.9 ? 0.08 : 0, _v(0.2, 0.15, 0.1)); }
function animAt(t, st) { const inH = t >= TT.H;
  for (const m of [...PPL.chain, ...PPL.builders, ...PPL.bench, ...PPL.square]) m.visible = !inH && t > TT.reveal - 0.3; PPL.benchMesh.visible = !inH;
  for (const m of PPL.chain) if (m.userData.prop) m.userData.prop.visible = !inH && t > TT.reveal - 0.3;
  S.bill2.visible = inH; S.matt.visible = false;
  if (!inH) { poseHook(t); billAt(t); poseChain(t); poseBuilders(t); poseBench(t); poseAustria(t); poseSquare(t); bridgeAt(t); paveAt(t); sealAt(t);
    if (t > TT.impact - 0.05) sealDust(t); }
  else { S.bill.visible = false; S.stamp.visible = false; S.seal.visible = false; for (const m of PPL.austria) m.visible = false; poseEnd(t); bridgeAt(t); }
  if (!inH && t < TT.C) S.bill.visible = true; }
// polvo que sale de debajo del sello al aplastar el billete
function sealDust(t) { const a = BD2.p.geometry.attributes.position, u = t - TT.impact; BD2.p.visible = u > 0 && u < 1.6; if (!BD2.p.visible) return;
  BD2.s.forEach(([q, v, ph, sp, z], i) => { const ang = q * Math.PI * 2, r = 3.25 + (0.5 + sp) * 2.5 * (1 - Math.exp(-u * 3)); a.setXYZ(i, SQUARE.x + Math.cos(ang) * r, 0.05 + v * 0.8 * (1 - Math.exp(-u * 2.5)) * (1 - u / 1.6), SQUARE.z + Math.sin(ang) * r); });
  a.needsUpdate = true; BD2.m.size = 0.05; BD2.m.opacity = 0.7 * (1 - u / 1.6); }
