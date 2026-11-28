// ---------------------------------------------------------------- «Intento 200»: CUERPOS (pies pegados a la tabla con cinemática inversa, posturas de patinar y de caerse)
const _lq = new THREE.Quaternion(), _lm = new THREE.Matrix4(), _lv = new THREE.Vector3();
// pierna de dos huesos: lleva el tobillo a un punto del mundo con la rodilla hacia «poleW» (dirección en el mundo) y, si se da, deja el pie con la
// orientación del mundo qFoot (eje +z del tobillo = punta del pie, +y = planta hacia arriba)
function legTo(p, side, ankleW, poleW, qFoot) {
  const J = p.userData.J, hp = J['hp' + side], kn = J['kn' + side], an = J['an' + side], k = p.userData.k, L1 = 0.42 * k, L2 = 0.41 * k, pel = J.pelvis;
  p.updateMatrixWorld(true);
  const A = pel.worldToLocal(ankleW.clone()), H = hp.position.clone(), o = pel.localToWorld(_v()), Pl = pel.worldToLocal(o.clone().add(poleW)).normalize();
  const d = A.clone().sub(H); let D = d.length(); D = clamp(D, Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.9995); const dir = d.normalize();
  const perp = Pl.clone().addScaledVector(dir, -Pl.dot(dir)); if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1); perp.normalize();
  const cosA = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const K = H.clone().addScaledVector(dir, L1 * cosA).addScaledVector(perp, L1 * sinA), t = K.clone().sub(H).normalize(), sv = H.clone().addScaledVector(dir, D).sub(K).normalize();
  const Y = t.clone().negate(); let Z = t.clone().multiplyScalar(sv.dot(t)).sub(sv); if (Z.lengthSq() < 1e-8) Z = perp.clone(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z);
  _lm.makeBasis(X, Y, Z); hp.quaternion.setFromRotationMatrix(_lm); kn.rotation.set(Math.acos(clamp(t.dot(sv), -1, 1)), 0, 0);
  if (qFoot) { kn.updateMatrixWorld(true); kn.getWorldQuaternion(_lq); an.quaternion.copy(_lq.invert().multiply(qFoot)); } }
// orientación del mundo de un pie: punta hacia «toe», planta sobre la superficie de normal «up»
function footQ(toe, up) { const Y = up.clone().normalize(), Z = toe.clone().addScaledVector(Y, -toe.dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
// un pie apoyado en la tabla: punto de la lija (u a lo largo, v a lo ancho de −1 a 1), giro del pie (a, radianes respecto a cruzado) y altura sobre ella
function footOnBoard(p, side, B, u, v, a, lift = 0, poleW = null) { B.updateMatrixWorld(true); const q = B.getWorldQuaternion(new THREE.Quaternion());
  const up = _v(0, 1, 0).applyQuaternion(q), toe = _v(Math.sin(a), 0, -Math.cos(a)).applyQuaternion(q);          // cruzado = la punta hacia −z de la tabla (el lado de los dedos)
  const F = B.localToWorld(_v(u, deckTopY(u, v * 0.9), v * deckHW(u) * 0.9)).addScaledVector(up, lift);
  const sY = p.userData.soleY, tZ = p.userData.toeZ, ank = F.clone().addScaledVector(up, sY).addScaledVector(toe, -tZ);
  legTo(p, side, ank, poleW || toe.clone().multiplyScalar(0.7).add(_v(0, 0.3, 0)), footQ(toe, up)); }
// un pie en el suelo (punto F, punta hacia toe)
function footOnGround(p, side, F, toe, up = _v(0, 1, 0), poleW = null) { const sY = p.userData.soleY, tZ = p.userData.toeZ, t = toe.clone().normalize(), ank = F.clone().addScaledVector(up, sY).addScaledVector(t, -tZ);
  legTo(p, side, ank, poleW || t.clone().add(_v(0, 0.2, 0)), footQ(t, up)); }
// coloca la persona para que la pelvis quede en el punto P del mundo con el giro q (cuerpo entero)
function placeBody(p, P, q) { p.quaternion.copy(q); const pelY = p.userData.J.pelvis.position.y; p.position.copy(P).addScaledVector(_v(0, 1, 0).applyQuaternion(q), -pelY); p.updateMatrixWorld(true); }
// brazos por ángulos (hombro x, z; codo x) en los dos lados: a = [shLx, shLz, elL, shRx, shRz, elR]
function armsA(p, a) { const J = p.userData.J; J.shL.rotation.set(a[0], 0, a[1]); J.elL.rotation.set(a[2], 0, 0); J.shR.rotation.set(a[3], 0, a[4]); J.elR.rotation.set(a[5], 0, 0); }
// cara: dolor, concentración, alegría, cansancio, sorpresa
const FACES = { dolor: { blink: 0.92, open: 0.45, smile: -0.6, brow: 0.3, tilt: -0.9 }, foco: { blink: 0.18, open: 0.04, smile: -0.1, brow: -0.35, tilt: 0.55, gy: -0.6 },
  alegria: { blink: 0.15, open: 0.85, smile: 1.0, brow: 0.6, tilt: -0.2 }, cansado: { blink: 0.45, open: 0.12, smile: -0.25, brow: 0.1, tilt: -0.5 }, sorpresa: { blink: 0, open: 0.7, smile: 0.1, brow: 0.9, tilt: -0.1 },
  risa: { blink: 0.55, open: 0.75, smile: 1.0, brow: 0.35, tilt: -0.25 }, decidido: { blink: 0.12, open: 0.0, smile: -0.05, brow: -0.5, tilt: 0.7 } };
function faceSet(p, t, name, extra = {}) { faceAt(p, t, { ...FACES[name], ...extra }); }
