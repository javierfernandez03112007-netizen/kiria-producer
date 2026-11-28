// ---------------------------------------------------------------- «Intento 200»: LO QUE HACE CADA UNO EN CADA PLANO
const QY = a => new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), a);
const QX = a => new THREE.Quaternion().setFromAxisAngle(_v(1, 0, 0), a);
const QZ = a => new THREE.Quaternion().setFromAxisAngle(_v(0, 0, 1), a);
// la tabla: centro, giro (rumbo, cabeceo con el morro arriba positivo, vuelta sobre su eje largo) y metros rodados
function boardAt(B, P, yaw = 0, pitch = 0, roll = 0, dist = 0) { B.position.copy(P); B.quaternion.copy(QY(yaw)).multiply(QZ(pitch)).multiply(QX(roll)); boardRoll(B, dist); B.updateMatrixWorld(true); }
// el amigo que graba: de pie, móvil delante de la cara apuntando a «aim»
function filming(p, t, P, aim) { poseReset(p); const d = aim.clone().sub(P); p.position.copy(P); p.rotation.set(0, Math.atan2(d.x, d.z), 0); breathe(p, t); p.updateMatrixWorld(true);
  const J = p.userData.J, head = J.head.localToWorld(_v(0, 0.1, 0)), fw = aim.clone().sub(head).normalize(), ph = CAST.phone;
  const pp = head.clone().addScaledVector(fw, 0.36).add(_v(0, -0.06, 0)); ph.position.copy(pp); ph.lookAt(head); ph.rotateY(0); ph.updateMatrixWorld(true);
  reachTo(p, 'R', ph.localToWorld(_v(-0.032, -0.035, -0.012)), 1, _v(0.4, -1, -0.2)); reachTo(p, 'L', ph.localToWorld(_v(0.036, -0.045, -0.012)), 1, _v(-0.4, -1, -0.2));
  lookAtP(p, aim, 0.6); faceSet(p, t, 'risa'); }
// sentada en el banco de granito, mirando al chaval
function sittingLedge(p, t, P, yaw, look) { poseReset(p); poseSit(p, 0.18); p.position.copy(P); p.rotation.set(0, yaw, 0); breathe(p, t); const J = p.userData.J;
  J.shL.rotation.set(-0.5, 0, -0.18); J.elL.rotation.x = -0.9; J.shR.rotation.set(-0.45, 0, 0.2); J.elR.rotation.x = -1.0; J.knL.rotation.x += 0.15; J.anL.rotation.x = -0.2;
  p.updateMatrixWorld(true); lookAtP(p, look, 0.8); faceSet(p, t, 'risa'); }
function animAt(t, sh, st) { const A = CAST.A, B = CAST.B, C = CAST.C, bd = CAST.board, L = PZ.LINE;
  for (const p of [A, B, C]) p.visible = true; CAST.phone.visible = true; bd.visible = true;
  if (typeof sh.act === 'function') { sh.act(t, t - sh.t0, sh); return; }
  if (sh.act === 'lab') { const τ = t + (sh.t0 ?? -1); if (sh.clip === 'clean') poseTrick(A, bd, τ); else poseFall(A, bd, τ, sh.clip); faceSet(A, t, 'foco'); B.visible = C.visible = false; CAST.phone.visible = false; return; }
  if (sh.act === 'airflip') {
    // en el aire sobre la escalera, a media vuelta de la tabla (se ve el dibujo de abajo), rodillas recogidas, brazos abiertos, mirando la tabla
    const bc = _v(1.32, 1.98, L); boardAt(bd, bc, 0.06, 0.1, 2.35, 3.1);
    poseReset(A); const J = A.userData.J; placeBody(A, _v(1.24, 2.74, L - 0.03), QY(Math.PI + 0.12));
    J.spine.rotation.x = 0.32; J.chest.rotation.x = 0.12; J.neck.rotation.x = 0.18; J.head.rotation.set(0.42, 0.18, 0); J.pelvis.rotation.y = 0.1;
    armsA(A, [-0.55, -1.2, -0.55, 0.5, 1.05, -0.75]); J.elL.rotation.y = 0.4;
    const ax = _v(1, 0, 0).applyQuaternion(bd.quaternion), up = _v(0, 1, 0);
    footOnGround(A, 'L', bc.clone().addScaledVector(ax, 0.13).add(_v(0, 0.2, -0.02)), _v(0.35, -0.1, -1), _v(0.15, 1, 0.05), _v(0.05, 0.45, -1));
    footOnGround(A, 'R', bc.clone().addScaledVector(ax, -0.3).add(_v(0, 0.27, 0.01)), _v(-0.1, -0.25, -1), _v(-0.1, 1, 0.2), _v(0.0, 0.45, -1));
    faceSet(A, t, 'foco', { gx: 0.15, gy: -0.9 });
    filming(B, t, _v(4.4, 0, 0.9), _v(1.3, 2.2, L));
    sittingLedge(C, t, _v(0.42, 0, 5.6), Math.PI / 2 - 0.5, _v(1.3, 2.2, L));
  } else if (sh.act === 'top' || sh.act === 'face') {
    // arriba de la escalera: el pie de delante en la tabla, el de atrás en el suelo; mira escalera abajo, al sol, decidido
    const bc = _v(-0.5, PZ.H + BD.GY, L + 0.02); boardAt(bd, bc, 0.05, 0, 0, 0);
    poseReset(A); const J = A.userData.J; placeBody(A, _v(-0.78, PZ.H + 0.92, L + 0.05), QY(Math.PI + 0.3));
    J.spine.rotation.x = 0.06; J.pelvis.rotation.y = -0.05; armsA(A, [0.05, -0.12, -0.35, 0.1, 0.16, -0.5]); J.elL.rotation.y = 0.2;
    footOnBoard(A, 'L', bd, 0.13, -0.05, 0.45, 0); footOnGround(A, 'R', _v(-1.12, PZ.H, L - 0.02), _v(-0.15, 0, -1));
    A.updateMatrixWorld(true); if (sh.act === 'face') { lookAtP(A, _v(3.5, 1.4, L - 3.4), 1.0); faceSet(A, t, 'decidido', { gx: 0.25, gy: -0.25 }); } else { lookAtP(A, _v(4.5, 1.3, L - 1.2), 1.0); J.neck.rotation.y = 0.25; faceSet(A, t, 'decidido', { gx: 0.35, gy: -0.15 }); }
    filming(B, t, _v(5.5, 0, 2.5), _v(-0.6, 2.3, L)); sittingLedge(C, t, _v(0.42, 0, 5.6), Math.PI / 2 - 0.5, _v(-0.6, 2.3, L));
  } else if (sh.act === 'sitface') {
    // sentado en el sexto escalón, cansado, con la tabla de pie a su lado; mira hacia arriba, a lo alto de la escalera
    const x0 = 2.1, ys = groundY(x0, L); poseReset(A); poseSit(A, 0.3); const J = A.userData.J; A.position.set(x0, ys, L); A.rotation.set(0, Math.PI / 2 + 0.45, 0);
    J.pelvis.position.y = 0.13; A.updateMatrixWorld(true);
    footOnGround(A, 'L', _v(x0 + 0.72, 0, L - 0.2), _v(1, 0, -0.3)); footOnGround(A, 'R', _v(x0 + 0.62, 0, L + 0.22), _v(1, 0, 0.3));
    J.spine.rotation.x = 0.35; J.chest.rotation.x = 0.1; armsA(A, [-0.9, -0.12, -1.1, -0.85, 0.15, -1.15]); J.elL.rotation.y = 0.3; J.elR.rotation.y = -0.3;
    A.updateMatrixWorld(true); lookAtP(A, _v(-1.2, 2.6, L - 0.6), 0.9); J.neck.rotation.x = -0.1;
    faceSet(A, t, 'decidido', { gx: -0.2, gy: 0.35 });
    const bc = _v(x0 + 0.35, 0.405, L + 0.55); boardAt(bd, bc, 0.4, Math.PI / 2 - 0.08, Math.PI, 0);
    filming(B, t, _v(6.5, 0, 1.4), _v(2.3, 1.0, L)); B.visible = false; CAST.phone.visible = false;
    sittingLedge(C, t, _v(0.42, 0, 5.6), Math.PI / 2 - 0.5, _v(2.3, 1.0, L)); }
}
