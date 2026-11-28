// ---------------------------------------------------------------- «Intento 200»: EL MONTAJE (planos de ~0,6–1 s con cortes secos; la cámara siempre se mueve)
// Cada plano: [t0, t1), número de intento del contador (n; si el «pop» cae dentro del plano, sube en ese instante), luz, lluvia, qué hace cada uno (act)
// y la cámara (cam). u = segundos desde el principio del plano.
const camL = (u, d, p0, p1, l0, l1, f0 = 40, f1 = f0, e = eio) => { const k = e(clamp(u / d)); return { p: _v(...p0).lerp(_v(...p1), k), l: _v(...l0).lerp(_v(...l1), k), f: lerp(f0, f1, k) }; };
function handheld(c, t, a = 0.012, f = 1) { const n = k => Math.sin(t * 6.1 * f + k) * 0.55 + Math.sin(t * 11.7 * f + k * 2.3) * 0.3 + Math.sin(t * 2.3 * f + k * 0.7) * 0.15;
  c.p.x += a * n(1); c.p.y += a * n(2); c.p.z += a * n(3); c.l.x += a * 2 * n(4); c.l.y += a * 2 * n(5); c.l.z += a * 2 * n(6); return c; }
// el chaval según el tipo de intento en el instante τ
function skater(kind, τ) { return kind === 'clean' ? poseTrick(CAST.A, CAST.board, τ) : poseFall(CAST.A, CAST.board, τ, kind); }
const headW = p => p.userData.J.head.localToWorld(_v(0, 0.11 * p.userData.k, 0.02));
// los amigos mirando: él graba de pie en el lado de los talones; ella, sentada en el banco de granito
function friendsWatch(t, aim, laugh = 0) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = true;
  filming(B, t, _v(6.6, 0, 1.9), aim); if (laugh > 0) { const J = B.userData.J; J.spine.rotation.x += 0.25 * laugh + 0.06 * Math.sin(t * 19) * laugh; J.head.rotation.x += -0.2 * laugh; }
  sittingLedge(C, t, _v(0.42, 0, 5.4), Math.PI / 2 - 0.45, aim); if (laugh > 0) { const J = C.userData.J; J.spine.rotation.x += 0.3 * laugh + 0.05 * Math.sin(t * 17) * laugh; J.shR.rotation.set(-0.7, 0, 0.1); J.elR.rotation.x = -1.6; }
  faceSet(B, t, laugh > 0 ? 'risa' : 'sorpresa', laugh > 0 ? { open: 0.6 + 0.3 * Math.sin(t * 21) } : {}); faceSet(C, t, laugh > 0 ? 'risa' : 'alegria', laugh > 0 ? { open: 0.5 + 0.3 * Math.sin(t * 18 + 1) } : { open: 0.1, smile: 0.4 }); }
function friendsGone() { CAST.B.visible = CAST.C.visible = false; CAST.phone.visible = false; }
const SHOTS = [];
const SH = o => { SHOTS.push(o); return o; };
// 1 · INTENTO 1: en el aire, a cámara lenta, desde abajo y de lado (se cae)
SH({ t0: 0.0, t1: 1.25, n: 1, mood: { oro: 1 }, shR: 12, shC: [3.5, 1, -1], dof: 0.05, tau: u => 0.3 + u * 0.43,
  act(t, u, sh) { skater('slam', sh.tau(u)); faceSet(CAST.A, t, 'foco'); friendsWatch(t, CAST.A.position.clone().add(_v(0, 1, 0))); },
  cam(t, u, sh) { const P = trickState(sh.tau(u)).pel; return handheld({ p: _v(4.35 + 0.3 * u, 0.44 - 0.02 * u, -4.15 + 0.25 * u), l: P.clone().add(_v(0.2, -0.25, 0)), f: 50 - 3 * u }, t, 0.006); } });
// 2 · el golpe: desde el suelo, más allá de donde cae; se desliza hacia la cámara
SH({ t0: 1.25, t1: 2.05, n: 1, mood: { oro: 1 }, shR: 8, shC: [5.5, 0.4, -1.5], dof: 0.08, tau: u => 0.84 + u * 0.95,
  act(t, u, sh) { skater('slam', sh.tau(u)); faceSet(CAST.A, t, u < 0.35 ? 'sorpresa' : 'dolor'); friendsWatch(t, CAST.A.position.clone(), clamp((u - 0.4) * 3)); },
  cam(t, u) { const c = camL(u, 0.8, [8.9, 0.22, -2.75], [8.7, 0.2, -2.6], [4.6, 0.75, -1.8], [6.1, 0.3, -1.75], 42, 38); const sh = Math.max(0, 1 - Math.abs(u - 0.42) * 6); c.p.y += 0.02 * sh * Math.sin(t * 70); return c; } });
// 3 · su cara en el suelo, de cerca: aprieta los ojos y los abre
SH({ t0: 2.05, t1: 2.75, n: 1, mood: { oro: 1 }, shR: 2.5, dof: 0.35,
  act(t, u) { skater('slam', 2.4); const A = CAST.A; A.userData.J.chest.rotation.x += 0.02 * Math.sin(t * 9); faceSet(A, t, 'dolor', { blink: u < 0.4 ? 0.95 : 0.95 - 0.7 * ss(clamp((u - 0.4) / 0.2)), open: 0.25 }); friendsWatch(t, A.position.clone(), 1); },
  cam(t, u) { const H = headW(CAST.A); return { p: H.clone().add(_v(-0.12 + 0.06 * u, 0.1 + 0.02 * u, -0.95 + 0.18 * u)), l: H.clone().add(_v(0.04, -0.03, 0)), f: 38 }; } });
// 4 · el amigo que graba se parte de risa (la cámara gira a su alrededor)
SH({ t0: 2.75, t1: 3.4, n: 1, mood: { oro: 1 }, shR: 4, shC: [6.6, 1, 1.9], dof: 0.25,
  act(t, u) { skater('slam', 2.4 + u); faceSet(CAST.A, t, 'dolor', { blink: 0.3 }); friendsWatch(t, _v(6.8, 0.2, -1.6), 1); },
  cam(t, u) { const a = -2.2 + 0.7 * eio(clamp(u / 0.65)), c = _v(6.6, 1.55, 1.9); return handheld({ p: c.clone().add(_v(Math.cos(a) * 1.25, -0.15 + 0.05 * u, Math.sin(a) * 1.25)), l: c.clone().add(_v(0, -0.05, 0)), f: 38 }, t, 0.008); } });

// ---- llevar la tabla bajo el brazo derecho (vertical, junto al costado, a lo largo de la marcha, con la lija hacia el cuerpo)
const _carryM = new THREE.Matrix4().makeBasis(_v(0, 0, 1), _v(-1, 0, 0), _v(0, -1, 0)), _carryQ = new THREE.Quaternion().setFromRotationMatrix(_carryM);
function carryBoard(p, B, side = 'R') { p.updateMatrixWorld(true); const k = p.userData.k, q = p.getWorldQuaternion(new THREE.Quaternion()), sx = side === 'R' ? 1 : -1;
  const c = p.localToWorld(_v(sx * 0.25 * k, 0.86 * k, 0.03 * k)); B.position.copy(c); B.quaternion.copy(q).multiply(_carryQ); if (sx < 0) B.quaternion.multiply(QX(Math.PI)); B.updateMatrixWorld(true);
  reachTo(p, side, B.localToWorld(_v(0.02, 0.0, -BD.W / 2 - 0.01)), 1, _v(sx * 0.3, -1, 0.2)); }
// andar en llano: desde P0 hacia P1 en d segundos (u), con la tabla bajo el brazo; amp = largo del paso
function walkTo(p, P0, P1, u, d, amp = 0.9, board = null) { poseReset(p); const k = clamp(u / d), P = P0.clone().lerp(P1, k), dir = P1.clone().sub(P0); p.position.set(P.x, groundY(P.x, P.z), P.z); p.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
  walkPose(p, P0.distanceTo(P) / (STRIDE * amp), amp); breathe(p, u); p.updateMatrixWorld(true); if (board) carryBoard(p, board); }
// rozadura en las palmas (se pinta encima de la mano: rojo y piel levantada)
function scrapeHands(p) { if (p.userData.scrape) return; const c = cnv(128, 128), g = c.getContext('2d'), R = rng(5); g.fillStyle = 'rgba(205,90,80,0.55)'; g.beginPath(); g.ellipse(64, 70, 34, 40, 0.3, 0, 7); g.fill(); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${160 + R() * 60 | 0},${25 + R() * 30 | 0},${25 + R() * 20 | 0},${0.7 + R() * 0.3})`; g.lineWidth = 2 + R() * 5; const x = 30 + R() * 60, y = 40 + R() * 50; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 20, y + 10 + R() * 25); g.stroke(); }
  const m = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.map.colorSpace = THREE.SRGBColorSpace; const k = p.userData.k;
  for (const n of ['wrL', 'wrR']) for (const sz of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.05 * k, 0.07 * k), m); d.position.set(0, -0.045 * k, sz * 0.0172 * k); if (sz < 0) d.rotation.y = Math.PI; p.userData.J[n].add(d); }
  p.userData.scrape = true; }
// 5 · se levanta y vuelve hacia la escalera con la tabla bajo el brazo (cámara baja, detrás)
SH({ t0: 3.4, t1: 4.15, n: 1, mood: { oro: 1 }, shR: 6, shC: [4.5, 0.5, -1], dof: 0.12,
  act(t, u) { const A = CAST.A; walkTo(A, _v(6.2, 0, PZ.LINE + 0.4), _v(4.95, 0, PZ.LINE + 0.1), u, 0.75, 0.85); carryBoard(A, CAST.board, 'L'); A.userData.J.head.rotation.x = 0.15; faceSet(A, t, 'cansado'); friendsWatch(t, A.position.clone().add(_v(0, 1, 0)), 0.4); },
  cam(t, u) { const P = CAST.A.position; return handheld({ p: P.clone().add(_v(2.3 - 0.15 * u, 0.55, -1.05)), l: P.clone().add(_v(-1.6, 0.85, 0.15)), f: 46 }, t, 0.01); } });
// 6 · INTENTO 2: plano ancho de lado; la tabla cae boca abajo y se cae de culo
SH({ t0: 4.15, t1: 5.25, n: 2, mood: { oro: 0.8, ocaso: 0.2 }, mb: 0.35, shR: 12, shC: [2, 1, 0], dof: 0.04, tau: u => -0.05 + u,
  act(t, u, sh) { skater('upside', sh.tau(u)); faceSet(CAST.A, t, sh.tau(u) > SK.tL + 0.15 ? 'dolor' : 'foco'); friendsWatch(t, CAST.A.position.clone().add(_v(0, 1, 0)), clamp((sh.tau(u) - SK.tL - 0.2) * 3)); },
  cam(t, u, sh) { const x = trickState(Math.min(sh.tau(u), SK.tL + 0.2)).board.x; return handheld({ p: _v(x + 0.4, 2.05, -3.75), l: _v(x + 0.15, 1.05, PZ.LINE), f: 60 }, t, 0.008); } });
// 7 · INTENTO 7: desde arriba (dron girando): la tabla sale volando y él cae de pie y corre
SH({ t0: 5.25, t1: 5.85, n: 7, mood: { oro: 0.7, ocaso: 0.3 }, shR: 9, shC: [5, 0, -1], dof: 0, tau: u => 0.62 + u,
  act(t, u, sh) { skater('runout', sh.tau(u)); faceSet(CAST.A, t, 'sorpresa'); friendsWatch(t, CAST.A.position.clone(), 0); },
  cam(t, u) { const c = _v(4.9, 0, -1.4); return { p: c.clone().add(_v(-0.9 - 0.4 * u, 8.2 - 0.6 * u, -1.6)), l: c.clone().add(_v(0.4 * u, 0, 0)), f: 46, roll: 0.25 - 0.3 * u }; } });
// 8 · INTENTO 12: a ras de la tabla: al girar le da en la espinilla
SH({ t0: 5.85, t1: 6.5, n: 12, mood: { oro: 0.6, ocaso: 0.4 }, shR: 3, shC: [0.5, 1.5, -1.8], dof: 0.18, tau: u => -0.1 + u,
  act(t, u, sh) { skater('shin', sh.tau(u)); faceSet(CAST.A, t, sh.tau(u) > 0.22 ? 'dolor' : 'foco'); friendsWatch(t, CAST.A.position.clone(), 0); },
  cam(t, u, sh) { const s = trickState(Math.min(sh.tau(u), 0.35)); return handheld({ p: _v(1.45 + 0.3 * u, 1.9 - 0.1 * u, PZ.LINE - 2.25), l: _v(lerp(s.board.x, 0.8, 0.4), s.board.y + 0.25, PZ.LINE), f: 50 }, t, 0.006); } });
// 9 · INTENTO 23: por encima del hombro de ella, que mira desde el banco: la tabla sale disparada y él cae de espaldas
SH({ t0: 6.5, t1: 7.15, n: 23, mood: { oro: 0.45, ocaso: 0.55 }, shR: 12, shC: [3, 0.5, 2], dof: 0.1, tau: u => 0.5 + u,
  act(t, u, sh) { skater('back', sh.tau(u)); faceSet(CAST.A, t, 'dolor'); friendsWatch(t, CAST.A.position.clone().add(_v(0, 0.5, 0)), clamp((u - 0.45) * 4) * 0.6); },
  cam(t, u) { return handheld({ p: _v(0.55 + 0.15 * u, 1.78, 6.35 - 0.1 * u), l: _v(4.3 + 0.3 * u, 0.55, PZ.LINE + 0.4), f: 38 }, t, 0.007); } });
// 10 · las palmas raspadas: se sienta y se las mira (el sol ya casi se ha ido)
SH({ t0: 7.15, t1: 7.75, n: 23, mood: { ocaso: 1 }, shR: 2, dof: 0.4,
  act(t, u) { const A = CAST.A, J = A.userData.J; scrapeHands(A); poseReset(A); poseBlend(A, PO.SITFALL, PO.SITFALL, 0);
    placeBody(A, _v(4.55, 0.16, PZ.LINE + 0.06), bodyQ(_v(-0.35, 0.94, 0.05), _v(0.6, 0.1, -0.8))); groundFix(A);
    J.shL.rotation.set(-0.95, 0.4, -0.3); J.elL.rotation.set(-1.45, 0.3, 0); J.wrL.rotation.set(0.5, -1.3, 0); J.shR.rotation.set(0.6, 0, 0.35); J.elR.rotation.x = -0.15;
    A.updateMatrixWorld(true); lookAtP(A, J.wrL.localToWorld(_v(0, -0.05, 0)), 1.0); faceSet(A, t, 'cansado', { gy: -0.5, blink: 0.2 }); A.userData.J.chest.rotation.x += 0.03 * Math.sin(t * 8);
    boardAt(CAST.board, _v(5.6, BD.GY, PZ.LINE - 0.3), 0.4, 0, 0, 0); friendsWatch(t, A.position.clone(), 0); },
  cam(t, u) { const W2 = CAST.A.userData.J.wrL.localToWorld(_v(0, -0.05, 0)); return { p: W2.clone().add(_v(0.3 - 0.05 * u, 0.02, -0.36 + 0.06 * u)), l: W2.clone().add(_v(-0.05, 0.1, 0.05)), f: 42 }; } });
// ---- ayudas para el resto
// mezcla de ambientes por claves: [[k, 'nombre'], …] → { nombre: peso }
function moodKeys(keys, k) { let i = 0; while (i < keys.length - 1 && k >= keys[i + 1][0]) i++; if (i >= keys.length - 1) return { [keys[i][1]]: 1 };
  const u = ss(clamp((k - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); const w = {}; w[keys[i][1]] = (w[keys[i][1]] || 0) + 1 - u; w[keys[i + 1][1]] = (w[keys[i + 1][1]] || 0) + u; return w; }
// a cámara rápida: un intento tras otro (cada uno 2,2 s de acción), de varios tipos
function lapseSkater(T, kinds) { const cyc = 2.2, i = Math.floor(T / cyc), τ = (T % cyc) - 0.55; skater(kinds[i % kinds.length], τ); faceSet(CAST.A, T, 'foco'); }
// los amigos se van (ella se levanta del banco; los dos se alejan por la plaza); k de 0 a 1
function friendsLeave(t, k) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false;
  if (k <= 0) { friendsWatch(t, CAST.A.position.clone()); return; } if (k >= 1) { friendsGone(); return; }
  const kb = clamp((k - 0.1) / 0.9), kc = clamp((k - 0.25) / 0.75);
  walkTo(B, _v(6.6, 0, 1.9), _v(17, 0, 13), kb, 1, 0.95); faceSet(B, t, 'cansado');
  if (kc <= 0) { sittingLedge(C, t, _v(0.42, 0, 5.4), Math.PI / 2 - 0.45, _v(3, 1, 0)); } else walkTo(C, _v(1.2, 0, 5.2), _v(14, 0, 14), kc, 1, 0.9); faceSet(C, t, 'cansado'); }
// sentado en un escalón (pies en el de abajo), antebrazos en las rodillas; look = adónde mira
function sitStep(p, t, x0, look, headDown = 0) { const L = PZ.LINE, ys = groundY(x0, L), J = p.userData.J; poseReset(p); poseSit(p, 0.45);
  p.position.set(x0, ys, L); p.rotation.set(0, Math.PI / 2, 0); J.pelvis.position.y = 0.13; p.updateMatrixWorld(true);
  const xf = x0 + 0.5, yf = groundY(xf, L); footOnGround(p, 'L', _v(xf, yf, L - 0.17), _v(1, 0, -0.2)); footOnGround(p, 'R', _v(xf - 0.02, yf, L + 0.17), _v(1, 0, 0.2));
  J.spine.rotation.x = 0.5; J.chest.rotation.x = 0.12 + 0.03 * Math.sin(t * 2.6); J.shL.rotation.set(-0.85, 0, -0.12); J.elL.rotation.x = -1.25; J.shR.rotation.set(-0.85, 0, 0.12); J.elR.rotation.x = -1.3;
  J.shL.rotation.z -= 0.02 * Math.sin(t * 2.6); J.shR.rotation.z += 0.02 * Math.sin(t * 2.6); p.updateMatrixWorld(true); lookAtP(p, look, 1 - headDown); J.head.rotation.x += 0.6 * headDown; J.neck.rotation.x += 0.2 * headDown; }
// subir la escalera: un pie en cada huella (de la 7 a la 1), el otro se queda; la pelvis sube con la pendiente
function climb(p, u, period = 0.36, board = null) { const L = PZ.LINE, J = p.userData.J, k = p.userData.k; poseReset(p);
  const tread = j => _v((j - 0.5) * PZ.TR, PZ.H - PZ.R * j, L), step = u / period, i = Math.floor(step), f = step - i;
  const posOf = (n) => n < 0 ? _v(PZ.X1 + 0.35 + 0.0, 0, L) : tread(7 - n);           // pie n-ésimo: 0 → huella 7, 1 → 6…
  const lead = i, trail = i - 1, sw = ss(f), A = posOf(lead - 1).clone(), B2 = posOf(lead).clone(); const moving = A.clone().lerp(B2, sw); moving.y += 0.16 * Math.sin(Math.PI * f) + (B2.y - A.y) * 0 ;
  const still = posOf(trail + 0); const fl = lead % 2 === 0 ? 'L' : 'R', fs = fl === 'L' ? 'R' : 'L', zo = s2 => s2 === 'L' ? -0.11 : 0.11;
  const pm2 = moving.clone().add(still).multiplyScalar(0.5); const P = _v(pm2.x - 0.06, Math.max(moving.y, still.y) + 0.84 + 0.03 * Math.sin(Math.PI * f), L);
  placeBody(p, P, bodyQ(_v(-0.12, 1, 0), _v(-1, 0, 0.05))); J.spine.rotation.x = 0.16; J.shL.rotation.x = 0.3 * Math.sin(step * Math.PI); J.shR.rotation.x = -0.3 * Math.sin(step * Math.PI);
  footOnGround(p, fl, moving.clone().add(_v(0, 0, zo(fl))), _v(-1, 0, 0)); footOnGround(p, fs, still.clone().add(_v(0, 0, zo(fs))), _v(-1, 0, 0)); p.updateMatrixWorld(true); if (board) carryBoard(p, board, 'L'); }
// de pie (para los primeros planos): en P, mirando hacia yaw, la cabeza a «look»
function standAt(p, t, P, yaw, look, board = null) { poseReset(p); p.position.copy(P); p.rotation.set(0, yaw, 0); breathe(p, t); breath(p, t, 0.8, 0.9); p.updateMatrixWorld(true); if (board) carryBoard(p, board); lookAtP(p, look, 1); }
// vasos de café para cuando vuelven
const CUPS = []; function cupsOn(on) { if (!CUPS.length) for (const who of ['B', 'C']) { const g = new THREE.Group(); ad(g, cyl(0.04, 0.032, 0.12, stdM(0xf3efe6, 0.6), 18)); const lid = cyl(0.042, 0.042, 0.015, stdM(0x3b2a20, 0.5), 18); lid.position.y = 0.065; g.add(lid);
  const sl = cyl(0.041, 0.037, 0.05, stdM(0xb8864a, 0.8), 18); g.add(sl); shadowAll(g); CAST[who].userData.J[who === 'B' ? 'wrL' : 'wrR'].add(g); g.position.set(0, -0.09, 0.03); CUPS.push(g); }
  for (const c of CUPS) c.visible = on; }
// los amigos llegando (vasos en la mano), parándose de golpe al verlo
function friendsArrive(t, u, d, stopK = 0) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(true);
  const k = Math.min(u, d); walkTo(B, _v(13.2, 0, 7.6), _v(8.6, 0, 3.7), k, d + 0.6, 0.9); walkTo(C, _v(13.9, 0, 6.9), _v(9.3, 0, 3.0), k, d + 0.6, 0.85);
  for (const p of [B, C]) { const J = p.userData.J; if (stopK > 0) { poseBlend(p, {}, {}, 0, true); J.spine.rotation.x = -0.1 * stopK; } }
  if (stopK > 0) { B.userData.J.shL.rotation.set(-0.9, 0, -0.1); B.userData.J.elL.rotation.x = -1.4; C.userData.J.shR.rotation.set(-0.9, 0, 0.1); C.userData.J.elR.rotation.x = -1.4; }
  faceSet(B, t, stopK > 0.3 ? 'sorpresa' : 'alegria', { smile: 0.2 }); faceSet(C, t, stopK > 0.3 ? 'sorpresa' : 'alegria', { smile: 0.25 }); B.updateMatrixWorld(true); C.updateMatrixWorld(true);
  lookAtP(B, CAST.A.position.clone().add(_v(0, 1.5, 0)), 0.9); lookAtP(C, CAST.A.position.clone().add(_v(0, 1.5, 0)), 0.9); }
// los dos amigos de pie mirando; react = 0 nada, 1 manos a la cabeza
function friendsStand(t, react = 0, look = null) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(react < 0.5);
  for (const [p, P, yaw] of [[B, _v(8.6, 0, 3.7), -2.3], [C, _v(9.3, 0, 3.0), -2.5]]) { poseReset(p); p.position.copy(P); p.rotation.set(0, yaw, 0); breathe(p, t); if (react > 0) poseBlend(p, {}, PO.HEAD, react, false); p.updateMatrixWorld(true); lookAtP(p, look || CAST.A.position.clone().add(_v(0, 1, 0)), 0.9); }
  faceSet(B, t, react > 0.3 ? 'dolor' : 'sorpresa', react > 0.3 ? { blink: 0.3, open: 0.6 } : {}); faceSet(C, t, react > 0.3 ? 'dolor' : 'sorpresa', react > 0.3 ? { blink: 0.25, open: 0.7 } : {}); }
// corren hacia él gritando, con los brazos arriba
function friendsRun(t, u, d, to) { const B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(false);
  for (const [p, P0, off, ph] of [[B, _v(8.6, 0, 3.7), _v(0.35, 0, 0.45), 0], [C, _v(9.3, 0, 3.0), _v(0.75, 0, 0.1), 0.4]]) { const P1 = to.clone().add(off); walkTo(p, P0, P1, Math.min(u, d), d, 1.35); const J = p.userData.J;
    poseBlend(p, {}, PO.YES, 0.85, false); J.shL.rotation.z += 0.3 * Math.sin(t * 14 + ph); J.shR.rotation.z -= 0.3 * Math.sin(t * 14 + ph); p.position.y += 0.05 * Math.abs(Math.sin(t * 9 + ph)); faceSet(p, t, 'alegria', { open: 0.75 + 0.2 * Math.sin(t * 13 + ph) }); } }
// el abrazo de los tres (dando saltitos)
function groupHug(t, P) { const A = CAST.A, B = CAST.B, C = CAST.C; B.visible = C.visible = true; CAST.phone.visible = false; cupsOn(false);
  const ps = [[A, P, -Math.PI / 2 + 0.3], [B, P.clone().add(_v(0.32, 0, 0.42)), -2.4], [C, P.clone().add(_v(0.42, 0, -0.38)), -0.9]];
  for (const [p, Q, yaw] of ps) { poseReset(p); p.position.copy(Q); p.rotation.set(0, yaw, 0); p.position.y += 0.06 * Math.max(0, Math.sin(t * 11 + yaw)); p.updateMatrixWorld(true); }
  for (const [p] of ps) { const others = ps.filter(o => o[0] !== p); reachTo(p, 'L', others[0][0].userData.J.chest.localToWorld(_v(0, 0.2, -0.05)), 1); reachTo(p, 'R', others[1][0].userData.J.chest.localToWorld(_v(0, 0.2, -0.05)), 1);
    p.userData.J.spine.rotation.x = 0.15; faceSet(p, t, 'alegria', { open: 0.5 + 0.3 * Math.sin(t * 9 + p.userData.phase) }); } }
// gotas que saltan al caer en el charco (estallido de puntos con parábola)
const SPL = { n: 160 }; function splashBurst(t, t0, P, k = 1) { if (!SPL.p) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPL.n * 3), 3)); SPL.m = new THREE.PointsMaterial({ color: 0xdfe8f5, size: 0.025, transparent: true, opacity: 0.85, depthWrite: false }); SPL.p = new THREE.Points(g, SPL.m); SPL.p.frustumCulled = false; S.G.add(SPL.p); SPL.s = Array.from({ length: SPL.n }, (_, i) => { const R = rng(i + 3); return [R() * TAU, 0.6 + R() * 2.2, 1.2 + R() * 2.6]; }); }
  const a = SPL.p.geometry.attributes.position, u = t - t0; SPL.p.visible = k > 0 && u > 0 && u < 0.9; if (!SPL.p.visible) return;
  SPL.s.forEach(([ang, v, vy], i) => { const x = P.x + Math.cos(ang) * v * u, z = P.z + Math.sin(ang) * v * u, y = Math.max(0.01, P.y + vy * u - 4.9 * u * u); a.setXYZ(i, x, y, z); }); a.needsUpdate = true; SPL.m.opacity = 0.85 * (1 - u / 0.9); }
// hojas que se levantan al caer la tabla del 200
const LB = { n: 40 }; function leafBurst(t, t0, P) { if (!LB.m) { LB.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.1), PM.leafG, LB.n); LB.m.frustumCulled = false; S.G.add(LB.m); LB.s = Array.from({ length: LB.n }, (_, i) => { const R = rng(i + 77); return [R() * TAU, 0.5 + R() * 1.8, 0.8 + R() * 1.8, R() * 9, R() * 9]; }); }
  const u = t - t0; LB.m.visible = u > 0 && u < 3; if (!LB.m.visible) return; const M4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  LB.s.forEach(([ang, v, vy, r1, r2], i) => { const dr = Math.min(u, 1.2), x = P.x + Math.cos(ang) * v * dr * (1 - dr * 0.3), z = P.z + Math.sin(ang) * v * dr * (1 - dr * 0.3), y = Math.max(0.005, P.y + vy * u - 2.2 * u * u);
    q.setFromEuler(new THREE.Euler(r1 + u * 7, r2 + u * 5, 0)); M4.compose(_v(x, y, z), q, _v(1, 1, 1)); LB.m.setMatrixAt(i, M4); }); LB.m.instanceMatrix.needsUpdate = true; }
function hideFx() { if (SPL.p) SPL.p.visible = false; if (LB.m) LB.m.visible = false; cupsOn(false); }
// 11 · A CÁMARA RÁPIDA: el sol se pone, se encienden las farolas, los amigos se aburren y se van; él sigue (23 → 40)
SH({ t0: 7.75, t1: 9.15, n: u => Math.round(lerp(24, 40, clamp(u / 1.4))), shR: 26, shC: [3, 0, 0], dof: 0,
  mood: u => moodKeys([[0, 'ocaso'], [0.45, 'azul'], [0.85, 'noche2']], u / 1.4), lamps: u => ss(clamp((u / 1.4 - 0.38) / 0.2)), wins: u => 0.9 * ss(clamp((u / 1.4 - 0.3) / 0.4)), shops: u => ss(clamp((u / 1.4 - 0.35) / 0.3)),
  act(t, u) { hideFx(); lapseSkater(u * 6.5 + 0.3, ['hands', 'back', 'upside', 'slam', 'runout']); friendsLeave(t, clamp((u / 1.4 - 0.12) / 0.6)); },
  cam(t, u) { return camL(u, 1.4, [15.5, 7.0, -10.5], [13.0, 8.8, -8.0], [1.6, 0.7, -0.8], [2.2, 0.4, 0.2], 44, 46, x => x); } });
// 12 · INTENTO 41, de noche bajo la farola: cae hacia delante, sobre las manos
SH({ t0: 9.15, t1: 9.8, n: 41, mood: { noche2: 1 }, lamps: 1, wins: 0.9, shops: 0.8, shR: 7, shC: [4.5, 0.5, -2], dof: 0.08, tau: u => 0.85 + u,
  act(t, u, sh) { hideFx(); friendsGone(); skater('hands', sh.tau(u)); faceSet(CAST.A, t, sh.tau(u) > SK.tL + 0.2 ? 'dolor' : 'foco'); },
  cam(t, u) { return handheld(camL(u, 0.65, [5.6, 1.35, -4.6], [5.75, 1.2, -4.4], [4.2, 0.75, PZ.LINE - 0.1], [4.85, 0.45, PZ.LINE - 0.3], 48, 46), t, 0.01); } });
// 13 · INTENTO 58: la tabla sale volando hacia la cámara (a ras de suelo, abajo de la escalera)
SH({ t0: 9.8, t1: 10.4, n: 58, mood: { noche2: 1 }, lamps: 1, wins: 0.85, shops: 0.8, shR: 7, shC: [3.5, 0.5, -1.5], dof: 0.05, tau: u => 0.45 + u,
  act(t, u, sh) { hideFx(); friendsGone(); skater('fly', sh.tau(u)); faceSet(CAST.A, t, 'sorpresa'); },
  cam(t, u, sh) { const c = { p: _v(6.55, 0.2, PZ.LINE + 0.22), l: _v(1.6, 1.25, PZ.LINE), f: 46 }; const hit = Math.max(0, 1 - Math.abs(sh.tau(u) - SK.tL - 0.12) * 8); c.p.y += 0.03 * hit * Math.sin(t * 80); c.l.y += 0.05 * hit * Math.sin(t * 63); return c; } });
// 14 · solo, sentado en la escalera bajo la farola; respira; mira la plaza vacía
SH({ t0: 10.4, t1: 11.2, n: 58, mood: { noche2: 1 }, lamps: 1, wins: 0.8, shops: 0.7, shR: 3, shC: [2.1, 0.6, -1.8], dof: 0.3,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; sitStep(A, t, 2.05, _v(9, 1.2, -4), 1 - ss(clamp((u - 0.2) / 0.4))); faceSet(A, t, 'cansado', { blink: u < 0.35 ? 0.6 : 0.3 }); boardAt(CAST.board, _v(2.06, groundY(2.06, 0) + BD.GY, PZ.LINE + 0.62), 0.15, 0, 0, 0); },
  cam(t, u) { const H = headW(CAST.A), a = -2.2 + 0.7 * eio(clamp(u / 0.8)), r = 2.5 - 0.35 * u; return { p: H.clone().add(_v(Math.cos(a) * r, 0.05, Math.sin(a) * r)), l: H.clone().add(_v(0.1, -0.3, 0)), f: 44 }; } });
// 15 · empieza a llover: gotas en el suelo, la tabla boca abajo con una rueda girando, el reflejo de la farola
SH({ t0: 11.2, t1: 11.8, n: 58, mood: u => moodKeys([[0, 'noche2'], [0.6, 'lluvia']], u), lamps: 1, wins: 0.8, shops: 0.7, rain: u => 0.25 + 1.2 * u, wet: u => 0.45 + 0.6 * u, shR: 3, shC: [3.3, 0, -2.3], dof: 0.25,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; sitStep(A, t, 2.05, _v(9, 1.2, -4), 0.4); faceSet(A, t, 'cansado'); boardAt(CAST.board, _v(3.35, UD, PZ.LINE - 0.7), 0.5, 0, Math.PI, 3 + t * 2.2); },
  cam(t, u) { return camL(u, 0.6, [2.75, 0.2, PZ.LINE - 1.55], [2.95, 0.19, PZ.LINE - 1.45], [3.45, 0.07, PZ.LINE - 0.65], [3.4, 0.07, PZ.LINE - 0.62], 40, 38); } });
// 16 · INTENTO 77, bajo la lluvia, a cámara lenta: el golpe levanta agua
SH({ t0: 11.8, t1: 12.6, n: 77, mood: { lluvia: 1 }, lamps: 1, wins: 0.7, shops: 0.6, rain: 1, wet: 1, wetA: 1, shR: 7, shC: [5, 0.4, -1.5], dof: 0.06, tau: u => 0.78 + u * 0.5,
  act(t, u, sh) { hideFx(); friendsGone(); const τ = sh.tau(u); skater('slam', τ); faceSet(CAST.A, t, 'dolor'); splashBurst(τ, SK.tL + 0.3, _v(5.3, 0.02, PZ.LINE + 0.05)); },
  cam(t, u) { return camL(u, 0.8, [6.6, 0.32, PZ.LINE - 1.75], [6.8, 0.28, PZ.LINE - 1.55], [4.6, 0.6, PZ.LINE], [5.6, 0.25, PZ.LINE], 46, 42); } });
// 17 · INTENTO 103: la cara empapada, mirando escalera arriba; decidido
SH({ t0: 12.6, t1: 13.25, n: 103, mood: { lluvia: 1 }, lamps: 1, wins: 0.65, shops: 0.6, rain: 1, wet: 1, wetA: 1, shR: 2.5, shC: [3.1, 1.2, -1.8], dof: 0.3,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; standAt(A, t, _v(3.15, 0, PZ.LINE), -Math.PI / 2, _v(-0.5, 2.6, PZ.LINE), CAST.board); faceSet(A, t, 'decidido', { gy: 0.4, blink: 0.15 + 0.5 * Math.max(0, Math.sin(t * 5)) ** 8 }); },
  cam(t, u) { const H = headW(CAST.A); return { p: H.clone().add(_v(-1.0 + 0.35 * u, -0.28 + 0.05 * u, -0.55 + 0.15 * u)), l: H.clone().add(_v(0, -0.02, 0)), f: 38 }; } });
// 18 · vuelve a subir la escalera bajo la lluvia (desde arriba)
SH({ t0: 13.25, t1: 13.9, n: 103, mood: { lluvia: 1 }, lamps: 1, wins: 0.6, shops: 0.5, rain: 1, wet: 1, wetA: 1, shR: 6, shC: [1.3, 0.8, -1.8], dof: 0.05,
  act(t, u) { hideFx(); friendsGone(); const A = CAST.A; climb(A, u + 0.05, 0.3, CAST.board); faceSet(A, t, 'decidido', { gy: 0.3 }); },
  cam(t, u) { return camL(u, 0.65, [-0.85, 3.25, PZ.LINE - 1.05], [-0.75, 3.15, PZ.LINE - 0.95], [1.9, 0.6, PZ.LINE], [1.35, 0.8, PZ.LINE], 44, 44); } });
// 19 · A CÁMARA RÁPIDA: para de llover, se hace de día, se apagan las farolas; él sigue (103 → 150)
SH({ t0: 13.9, t1: 15.2, n: u => Math.round(lerp(104, 150, clamp(u / 1.3))), shR: 26, shC: [2, 0, 0], dof: 0,
  mood: u => moodKeys([[0, 'lluvia'], [0.25, 'noche2'], [0.62, 'alba'], [1.0, 'amanecer']], u / 1.3), lamps: u => 1 - ss(clamp((u / 1.3 - 0.55) / 0.25)), wins: u => 0.6 * (1 - ss(clamp((u / 1.3 - 0.4) / 0.5))),
  shops: u => 0.5 * (1 - ss(clamp((u / 1.3 - 0.4) / 0.4))), rain: u => 1 - ss(clamp(u / 1.3 / 0.35)), wet: u => 1 - 0.85 * ss(clamp((u / 1.3 - 0.2) / 0.7)), wetA: 0,
  act(t, u) { hideFx(); friendsGone(); lapseSkater(u * 6.5 + 1.0, ['upside', 'hands', 'slam', 'back', 'runout', 'shin']); },
  cam(t, u) { return camL(u, 1.3, [11.5, 2.6, 6.0], [10.0, 4.6, 7.5], [-1.5, 1.6, -1.0], [-1.0, 1.9, -0.5], 46, 48, x => x); } });
// 20 · seis intentos seguidos, un fogonazo cada uno (amanecer)
[[158, 'slam', 1.06, [7.6, 0.45, -4.2], [5.2, 0.6, -1.8]], [166, 'upside', 1.1, [5.2, 5.8, -3.2], [4.6, 0, -1.6]], [173, 'hands', 1.12, [6.4, 0.9, -4.6], [4.8, 0.5, -1.9]],
 [181, 'back', 1.0, [2.6, 1.3, 1.4], [4.3, 0.6, -1.8]], [188, 'runout', 1.05, [9.5, 1.6, -1.2], [5.5, 0.9, -1.8]], [194, 'shin', 0.24, [1.0, 1.55, -3.1], [0.8, 1.7, -1.8]]].forEach(([n, kind, τ0, p, l], i) => {
  SH({ t0: 15.2 + i * 0.2, t1: 15.4 + i * 0.2, n, mood: { amanecer: 0.55, alba: 0.45 }, wet: 0.15, shR: 9, shC: [l[0], 0.5, l[2]], dof: 0.04, tau: u => τ0 + u * 0.9, pop: false,
    act(t, u, sh) { hideFx(); friendsGone(); skater(kind, sh.tau(u)); faceSet(CAST.A, t, 'dolor'); },
    cam(t, u) { return handheld({ p: _v(...p).add(_v(0.4 * u, 0, 0.2 * u)), l: _v(...l), f: 44 }, t, 0.015); } }); });
// 21 · vuelven los amigos con un café: al verlo, se paran en seco
SH({ t0: 16.4, t1: 17.1, n: 194, mood: { amanecer: 1 }, wet: 0.1, shR: 6, shC: [9.5, 0.5, 4], dof: 0.12,
  act(t, u) { hideFx(); const A = CAST.A; skater('clean', -0.95); A.visible = true; friendsArrive(t, u, 0.45, ss(clamp((u - 0.4) / 0.15))); },
  cam(t, u) { return camL(u, 0.7, [6.9, 1.05, 2.0], [7.3, 1.0, 2.25], [10.5, 1.5, 4.9], [9.6, 1.55, 4.2], 42, 40); } });
// 22 · INTENTO 199: cae bien… y una rueda se clava; sale despedido. Ellos se llevan las manos a la cabeza
SH({ t0: 17.1, t1: 18.1, n: 199, mood: { amanecer: 1 }, wet: 0.05, mb: 0.3, shR: 12, shC: [6, 0.5, 0], dof: 0.04, tau: u => 0.5 + u * 1.05,
  act(t, u, sh) { hideFx(); const τ = sh.tau(u); skater('almost', τ); faceSet(CAST.A, t, τ > SK.tL + 0.6 ? 'dolor' : 'foco'); friendsStand(t, ss(clamp((τ - SK.tL - 0.7) / 0.2))); },
  cam(t, u, sh) { const x = poseFallX(sh.tau(u)); return handheld({ p: _v(x + 0.6, 1.5, -6.7), l: _v(x + 0.4, 0.8, PZ.LINE), f: 50 }, t, 0.006); } });
// 23 · arriba de la escalera: su cara, decidida, con el sol de cara (la cámara se acerca deprisa)
SH({ t0: 18.1, t1: 18.8, n: 199, mood: { amanecer: 1 }, shR: 3, shC: [-0.7, 2.0, -1.8], dof: 0.3,
  act(t, u) { hideFx(); friendsStand(t, 0, _v(-0.7, 2.4, PZ.LINE)); const A = CAST.A, J = A.userData.J, L = PZ.LINE; boardAt(CAST.board, _v(-0.5, PZ.H + BD.GY, L + 0.02), 0.05, 0, 0, 0);
    poseReset(A); placeBody(A, _v(-0.78, PZ.H + 0.92 + 0.01 * Math.sin(t * 7), L + 0.05), QY(Math.PI + 0.3)); breath(A, t, 1.0, 1.0); armsA(A, [0.05, -0.12, -0.35, 0.1, 0.16, -0.5]);
    footOnBoard(A, 'L', CAST.board, 0.13, -0.05, 0.45, 0); footOnGround(A, 'R', _v(-1.12, PZ.H, L - 0.02), _v(-0.15, 0, -1)); A.updateMatrixWorld(true); lookAtP(A, _v(4.5, 1.3, L - 1.6), 1.0);
    J.head.rotation.x += u > 0.45 ? 0.12 * Math.sin(clamp((u - 0.45) / 0.2) * Math.PI) : 0; faceSet(A, t, 'decidido', { gx: 0.3, gy: -0.2 }); },
  cam(t, u) { const H = headW(CAST.A); return { p: H.clone().add(_v(0.9 - 0.45 * eio(clamp(u / 0.7)), -0.1, -0.95 + 0.42 * eio(clamp(u / 0.7)))), l: H.clone().add(_v(0, -0.03, 0)), f: 34 }; } });
// 24 · INTENTO 200. (a) empuja con el pie, a ras de suelo
SH({ t0: 18.8, t1: 19.4, n: 200, mood: { amanecer: 1 }, mb: 0.12, shR: 4, shC: [-5.5, 1.3, -1.8], dof: 0.1, tau: u => -1.5 + u,
  act(t, u, sh) { hideFx(); friendsStand(t, 0, _v(-3, 2, PZ.LINE)); skater('clean', sh.tau(u)); faceSet(CAST.A, t, 'decidido'); },
  cam(t, u, sh) { const x = trickState(sh.tau(u)).board.x; return { p: _v(x + 1.05, PZ.H + 0.2, PZ.LINE - 0.72), l: _v(x + 0.05, PZ.H + 0.22, PZ.LINE - 0.05), f: 50 }; } });
// (b) el salto a cámara lenta, con la cámara dando una vuelta entera a su alrededor
const RAMP = (() => { const sp = τ => τ < -0.25 ? 1 : τ < -0.05 ? lerp(1, 0.33, ss((τ + 0.25) / 0.2)) : τ < 0.55 ? 0.33 : lerp(0.33, 0.8, ss(clamp((τ - 0.55) / 0.2))); const tb = [-0.45]; let τ = -0.45;
  for (let i = 0; i < 2.6 * 600; i++) { τ += sp(τ) / 600; tb.push(τ); } return u => { const f = clamp(u, 0, 2.6) * 600, i = Math.floor(f); return lerp(tb[i], tb[Math.min(tb.length - 1, i + 1)], f - i); }; })();
SH({ t0: 19.4, t1: 22.0, n: 200, mood: { amanecer: 1 }, mb: 0.15, shR: 6, dof: 0.05, tau: u => RAMP(u),
  act(t, u, sh) { hideFx(); friendsStand(t, 0, CAST.A.position.clone().add(_v(0, 1.5, 0))); const τ = sh.tau(u); skater('clean', τ); faceSet(CAST.A, t, 'foco'); const P = trickState(τ).pel; S.shC = P.clone().add(_v(0, -0.6, 0)); },
  cam(t, u, sh) { const P = trickState(sh.tau(u)).pel, a = -Math.PI / 2 + TAU * eio(clamp((u - 0.35) / 2.15)), r = 2.45 - 0.25 * Math.sin(Math.PI * clamp(u / 2.6)), h = -0.35 + 0.2 * Math.sin(a * 1.5);
    return { p: P.clone().add(_v(Math.cos(a) * r, h, Math.sin(a) * r)), l: P.clone().add(_v(0, -0.2, 0)), f: 46 }; } });
// (c) cae y rueda limpio: a ras de suelo, se levantan las hojas
SH({ t0: 22.0, t1: 22.5, n: 200, mood: { amanecer: 1 }, shR: 6, shC: [5, 0.4, -1.5], dof: 0.06, tau: u => 0.78 + u,
  act(t, u, sh) { hideFx(); friendsStand(t, 0, CAST.A.position.clone().add(_v(0, 1, 0))); const τ = sh.tau(u); skater('clean', τ); faceSet(CAST.A, t, τ > SK.tL + 0.15 ? 'alegria' : 'foco'); leafBurst(τ, SK.tL, _v(SK.xL, 0.02, PZ.LINE)); },
  cam(t, u, sh) { const s = trickState(sh.tau(u)); const c = { p: _v(5.9, 0.24, PZ.LINE - 1.4), l: s.board.clone().add(_v(0.2, 0.45, 0)), f: 46 }; const hit = Math.max(0, 1 - Math.abs(sh.tau(u) - SK.tL) * 7); c.p.y += 0.02 * hit * Math.sin(t * 70); return c; } });
// 25 · ¡lo ha clavado!: rueda con los brazos arriba gritando y los amigos corren hacia él
SH({ t0: 22.5, t1: 23.8, n: 200, mood: { amanecer: 1 }, mb: 0.3, shR: 10, shC: [8.5, 0.5, 0], dof: 0.05, tau: u => 1.28 + u,
  act(t, u, sh) { hideFx(); const τ = sh.tau(u); poseTrick(CAST.A, CAST.board, τ, { poses: [[SK.tL, 'CATCH'], [SK.tL + 0.12, 'ABSORB'], [SK.tL + 0.55, 'RIDE'], [SK.tL + 0.85, 'YES']] }); const A = CAST.A;
    A.userData.J.shL.rotation.z += 0.15 * Math.sin(t * 12); A.userData.J.shR.rotation.z -= 0.15 * Math.sin(t * 12 + 1); faceSet(A, t, 'alegria', { open: 0.75 + 0.25 * Math.sin(t * 11) });
    friendsRun(t, u, 1.25, trickState(2.6).board.clone().setY(0)); },
  cam(t, u, sh) { const s = trickState(sh.tau(u)); return handheld({ p: _v(s.board.x + 4.3 - 0.8 * u, 1.25, PZ.LINE - 2.6 + 0.5 * u), l: _v(s.board.x + 0.6, 1.05, PZ.LINE + 0.5), f: 48 }, t, 0.012, 1.3); } });
// 26 · el abrazo de los tres y el dron que sube con el sol saliendo; la frase
SH({ t0: 23.8, t1: 26.3, n: 200, mood: { amanecer: 1 }, shR: 18, shC: [10.5, 0, -0.5], dof: 0,
  act(t, u) { hideFx(); const P = _v(11.0, 0, -1.1); groupHug(t, P); boardAt(CAST.board, _v(12.1, BD.GY, -1.9), 0.6, 0, 0, 0); },
  cam(t, u) { return camL(u, 2.5, [14.6, 1.55, 1.2], [21.5, 10.5, 6.5], [11.0, 1.25, -1.1], [9.0, 1.4, -1.6], 40, 48, x => 1 - (1 - x) * (1 - x)); } });
