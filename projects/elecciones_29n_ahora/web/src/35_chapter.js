// ---------------------------------------------------------------- 29N · ¿Y AHORA QUÉ? (30-11-2026, el día después de las generales).
// Gancho: de cerca, el atril de Sánchez con su rótulo «SECRETARIO GENERAL DEL PSOE»; con «dimite» el rótulo cae y su pantalla se apaga. Se abre: el hemiciclo
// de la pantalla grande con los 350 escaños; se encienden los 132 del PP y los 52 de Vox (184; la raya de la mayoría, 176). «Si Vox le apoya»: un haz de luz
// de la pantalla de Abascal a la de Feijóo. Lo que prometió el PP, sobre su atril (la nómina sin IRPF, la cesta con IVA 0 %); lo que prometió Vox, sobre el
// suyo (los hijos y el IRPF, el avión, el podio). «Dependerá del pacto». Vuelta a Sánchez: gestora, el acta que no recogerá y el reloj de arena «en funciones».
const CH = { id: 'ahora', next: 'pp' };
const BEAM_Y = 2.86, PAPER = '#f6f2e8', AMB = '#ffd66a', OXK = -0.26;
// los 350 escaños de la pantalla grande, de izquierda a derecha (el resto, 37, en gris; no se dice quiénes son)
const HEMI = [['fa', 13], ['psoe', 116], ['otros', 37], ['pp', 132], ['vox', 52]];
// ---- haz de luz de una pantalla a otra (crece del que da el apoyo al que lo recibe) y punta de flecha
function beam(a, b, col, r = 0.022, dz = 0.25) { const A = S.top[a], B = S.top[b], d = A.distanceTo(B), mid = A.clone().add(B).multiplyScalar(0.5); mid.y += 0.25 + 0.05 * d; mid.z += dz;
  const curve = new THREE.QuadraticBezierCurve3(A.clone().add(_v(0, 0, dz)), mid, B.clone().add(_v(0, 0, dz))), geo = new THREE.TubeGeometry(curve, 90, r, 8, false);
  const m = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true, opacity: 1 }); const mesh = new THREE.Mesh(geo, m); mesh.visible = false; S.G.add(mesh);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 3.2, r * 9, 14), m); tip.visible = false; S.G.add(tip); const end = curve.getPoint(1), tan = curve.getTangent(1);
  tip.position.copy(end); tip.quaternion.setFromUnitVectors(_v(0, 1, 0), tan); return { mesh, tip, n: geo.index.count, m }; }
function beamAt(B, t, wins) { let a = -1, b = -1; for (const w of wins) if (t > w[0] && t < w[1]) { a = w[0]; b = w[1]; } const vis = a >= 0; B.mesh.visible = vis; B.tip.visible = false; if (!vis) return;
  const k = clamp((t - a) / 0.5); B.mesh.geometry.setDrawRange(0, Math.max(6, Math.round(B.n * sm5(k) / 6) * 6)); B.tip.visible = k >= 1; B.tip.scale.setScalar(Math.max(0.01, pop(t, a + 0.5, 0.3)));
  B.m.opacity = Math.min(1, (b - t) / 0.25); }
function flat(w, h, px, draw) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(px, Math.round(px * h / w), draw), transparent: true, toneMapped: false, alphaTest: 0.05 })); m.renderOrder = 5; return m; }
function buildHook(G) { G.updateMatrixWorld(true); S.top = {}; ORDER.forEach(o => { S.tot[o].g.updateWorldMatrix(true, true); const bb = new THREE.Box3().setFromObject(S.tot[o].g); S.top[o] = _v((bb.min.x + bb.max.x) / 2, BEAM_Y, (bb.min.z + bb.max.z) / 2 + 0.1); });
  S.bm = beam('vox', 'pp', 0xffd66a); }
// ---- los objetos, sobre los atriles (a la izquierda el objeto, a la derecha su rótulo; mismo sitio y tamaño que en toda la serie)
function buildProps(G) { const P = {}, OX = -0.26, PX = 0.275, PW = 0.54, PH = 0.34, PY = 0.19, S3 = { sz: [0.4, 0.2, 0.17], ys: [0.28, 0.62, 0.84], nbig: 1 }, S3c = { sz: [0.26, 0.2, 0.2], ys: [0.24, 0.55, 0.8], nbig: 1 }, S2 = { sz: [0.34, 0.34], ys: [0.32, 0.71], nbig: 2 };
  const top = id => { const g = new THREE.Group(); g.position.set(0, STAGE.Y, 0.02); S.lect[id].add(g); return g; }, GP = { pp: top('pp'), psoe: top('psoe'), vox: top('vox') };
  const grp = id => { const q = new THREE.Group(); q.visible = false; GP[id].add(q); return q; }, pl = (id, txt, o = {}) => { const p = plate(txt, PW, PH, { edge: PARTY[id].css, ...o }); p.position.set(PX, PY, 0.1); return p; }, slab = (w, d) => box(w, 0.02, d, stdM(0x1a2230, 0.5), OX, 0.01, 0);
  const lit = (col, I = 0.5) => nightMat(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: I, roughness: 0.5 }));
  // ===== SÁNCHEZ (atril del PSOE)
  // el gancho: «SECRETARIO GENERAL DEL PSOE» (cae con «dimite») → «DIMITE COMO LÍDER DEL PSOE»
  { const q = P.hook = grp('psoe'); q.visible = true; q.add(slab(0.5, 0.2)); P.sg = pl('psoe', ['SECRETARIO', 'GENERAL', 'DEL PSOE'], { sz: [0.26, 0.26, 0.22], ys: [0.24, 0.53, 0.8], nbig: 2 }); q.add(P.sg);
    P.dim = pl('psoe', ['DIMITE', 'COMO LÍDER', 'DEL PSOE'], { sz: [0.36, 0.2, 0.2], ys: [0.27, 0.6, 0.82], nbig: 1, ink: AMB }); q.add(P.dim);
    // el carné del partido, de pie: se tumba con «dimite»
    P.card0 = flat(0.3, 0.2, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f1ea'; rr(c, 4, 4, w - 8, h - 8, 26); c.fill(); c.fillStyle = PARTY.psoe.css; rr(c, 4, 4, w - 8, 92, 26); c.fill(); c.fillRect(4, 60, w - 8, 36);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 56px Inter'; c.fillText('PSOE', w / 2, 52); c.fillStyle = '#14161a'; fitFont(c, 'SECRETARIO GENERAL', 900, 40, w - 50); c.fillText('SECRETARIO GENERAL', w / 2, 170); c.fillStyle = '#bdb7aa'; c.fillRect(60, 225, w - 120, 14); c.fillRect(60, 262, w - 200, 14); });
    const cg = new THREE.Group(); cg.position.set(OX, 0.02, 0); q.add(cg); P.card0.position.y = 0.1; cg.add(P.card0); P.cardG = cg; }
  // «deja el PSOE en manos de una gestora y no recogerá su acta de diputado»
  { const q = P.ges = grp('psoe'); q.add(slab(0.5, 0.2)); P.gA = pl('psoe', ['PSOE', 'EN MANOS DE', 'UNA GESTORA'], { sz: [0.32, 0.2, 0.22], ys: [0.26, 0.56, 0.8], nbig: 1 }); q.add(P.gA);
    P.gB = pl('psoe', ['SU ACTA', 'DE DIPUTADO', 'NO LA RECOGERÁ'], { sz: [0.26, 0.24, 0.2], ys: [0.24, 0.53, 0.8], nbig: 2 }); q.add(P.gB);
    P.acta = flat(0.27, 0.34, 512, (c, w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8ad94'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#14161a'; c.textAlign = 'center'; c.textBaseline = 'middle';
      fitFont(c, 'CONGRESO DE LOS DIPUTADOS', 800, 30, w - 70); c.fillText('CONGRESO DE LOS DIPUTADOS', w / 2, 70); c.font = '900 64px Inter'; c.fillText('ACTA', w / 2, 160); fitFont(c, 'DE DIPUTADO', 900, 46, w - 80); c.fillText('DE DIPUTADO', w / 2, 220);
      c.fillStyle = '#bdb7aa'; for (let i = 0; i < 5; i++) c.fillRect(60, 290 + i * 36, w - 120 - (i % 2) * 90, 12); c.strokeStyle = '#8b8577'; c.lineWidth = 4; c.beginPath(); c.moveTo(w - 210, h - 80); c.lineTo(w - 70, h - 80); c.stroke(); });
    P.acta.position.set(OX, 0.21, 0.02); q.add(P.acta);
    P.desk = flat(0.3, 0.2, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e4002b'; rr(c, 8, 8, w - 16, h - 16, 40); c.fill(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitFont(c, 'GESTORA', 900, 110, w - 70); c.fillText('GESTORA', w / 2, h / 2 + 4); });
    P.desk.position.set(OX, 0.15, 0.05); q.add(P.desk); }
  // «sigue de presidente en funciones hasta que haya Gobierno nuevo»: un reloj de arena (la arena cae mientras tanto)
  { const q = P.fun = grp('psoe'); q.add(slab(0.5, 0.2)); P.fA = pl('psoe', ['PRESIDENTE', 'EN FUNCIONES'], S2); q.add(P.fA); P.fB = pl('psoe', ['EN FUNCIONES', 'HASTA QUE HAYA', 'GOBIERNO NUEVO'], { sz: [0.3, 0.2, 0.22], ys: [0.25, 0.56, 0.8], nbig: 1 }); q.add(P.fB);
    const hg = new THREE.Group(); hg.position.set(OX, 0.02, 0); q.add(hg); P.hg = hg; const fr = stdM(0x6b4a2a, 0.6), gl = new THREE.MeshBasicMaterial({ color: 0xbfd6ff, transparent: true, opacity: 0.22, depthWrite: false });
    for (const y of [0.0, 0.34]) hg.add(cyl(0.11, 0.11, 0.022, fr, 24)).position.y = y + 0.011; for (const a of [0, 2.09, 4.19]) hg.add(cyl(0.008, 0.008, 0.34, fr, 8)).position.set(0.095 * Math.cos(a), 0.18, 0.095 * Math.sin(a));
    for (const s of [-1, 1]) { const cn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.15, 24, 1, true), gl); cn.rotation.x = s > 0 ? 0 : Math.PI; cn.position.y = 0.18 + s * 0.08; hg.add(cn); }
    const sand = lit(0xe9c46a, 0.55); P.sTop = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 20), sand); P.sTop.rotation.x = Math.PI; P.sTop.position.y = 0.255; hg.add(P.sTop);
    P.sBot = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 20), sand); P.sBot.position.y = 0.09; hg.add(P.sBot); P.sStr = cyl(0.004, 0.004, 0.16, sand, 6); P.sStr.position.y = 0.18; hg.add(P.sStr); }
  // ===== FEIJÓO (atril del PP)
  // «Feijóo podría ser presidente en enero»: la hoja del calendario
  { const q = P.ene = grp('pp'); q.add(slab(0.5, 0.2)); P.eA = pl('pp', ['¿PRESIDENTE', 'EN ENERO?'], S2); q.add(P.eA); P.eB = pl('pp', ['SI VOX LE APOYA'], { sz: [0.3], ys: [0.5], nbig: 1, ink: AMB }); q.add(P.eB);
    P.cal = flat(0.26, 0.3, 512, (c, w, h) => { c.fillStyle = '#f4f1ea'; rr(c, 4, 4, w - 8, h - 8, 24); c.fill(); c.fillStyle = '#d23b2f'; rr(c, 4, 4, w - 8, 150, 24); c.fill(); c.fillRect(4, 110, w - 8, 44);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 84px Inter'; c.fillText('ENERO', w / 2, 84); c.fillStyle = '#14161a'; c.font = '900 64px Inter'; c.fillText('2027', w / 2, 222);
      c.fillStyle = '#c9c2b2'; for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) c.fillRect(46 + k * 62, 290 + r * 66, 40, 40); c.fillStyle = '#ffb547'; c.fillRect(46 + 3 * 62, 290 + 66, 40, 40); });
    P.cal.position.set(OX, 0.2, 0.02); P.cal.rotation.set(-0.05, 0.12, 0.04); q.add(P.cal); }
  // «tu primer año de trabajo sin IRPF hasta los 35»: la nómina con la fila del IRPF a 0 %
  { const q = P.irpf = grp('pp'); q.add(slab(0.5, 0.2)); P.iA = pl('pp', ['SIN IRPF', 'TU PRIMER AÑO', 'DE TRABAJO'], { sz: [0.34, 0.2, 0.2], ys: [0.27, 0.58, 0.82], nbig: 1 }); q.add(P.iA);
    P.iB = pl('pp', ['SIN IRPF', 'EL PRIMER AÑO', 'HASTA LOS 35'], { sz: [0.34, 0.2, 0.2], ys: [0.27, 0.58, 0.82], nbig: 1 }); q.add(P.iB);
    P.slip = flat(0.27, 0.36, 512, (c, w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = '#5b6672'; c.fillRect(0, 0, w, 84); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 50px Inter'; c.fillText('NÓMINA', w / 2, 44);
      c.fillStyle = '#bdb7aa'; for (let i = 0; i < 4; i++) c.fillRect(40, 130 + i * 46, w - 80 - (i % 2) * 120, 14); c.fillStyle = '#fff3c4'; c.fillRect(24, 330, w - 48, 110); c.strokeStyle = '#d9a93a'; c.lineWidth = 6; c.strokeRect(24, 330, w - 48, 110);
      c.fillStyle = '#14161a'; c.textAlign = 'left'; c.font = '900 52px Inter'; c.fillText('IRPF', 50, 386); c.textAlign = 'right'; c.fillText('0 %', w - 50, 386); c.fillStyle = '#bdb7aa'; c.fillRect(40, 490, w - 160, 14); c.fillRect(40, 530, w - 80, 14); c.fillRect(40, 570, w - 220, 14); });
    P.slip.position.set(OX - 0.03, 0.21, 0.02); P.slip.rotation.set(-0.04, 0.1, -0.04); q.add(P.slip); P.zero = badge('0 %', 0.17, AMB, '#12100a'); P.zero.position.set(OX + 0.13, 0.33, 0.1); q.add(P.zero); }
  // «IVA cero en la comida básica mientras dure la crisis»: la cesta de la compra (la misma del capítulo del PP)
  { const q = P.com = grp('pp'); q.add(slab(0.5, 0.2)); const bk = new THREE.Group(); bk.position.set(OX - 0.04, 0.02, 0); q.add(bk); P.basket = bk; const wk = stdM(0xb98a4e, 0.8);
    bk.add(box(0.3, 0.012, 0.2, wk, 0, 0.006, 0)); for (const sx of [-1, 1]) bk.add(box(0.012, 0.12, 0.2, wk, sx * 0.15, 0.06, 0)); for (const sz of [-1, 1]) bk.add(box(0.3, 0.12, 0.012, wk, 0, 0.06, sz * 0.1));
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 8, 28, Math.PI), wk); hd.position.y = 0.12; bk.add(hd);
    P.food = []; { const br = cyl(0.035, 0.035, 0.2, stdM(0xc98d4b, 0.8), 14); br.rotation.z = 1.1; br.position.set(-0.07, 0.17, 0); bk.add(br); P.food.push(br); }
    { const mk = box(0.07, 0.15, 0.07, lit(0xf4f6f8, 0.35), 0.03, 0.15, -0.02); bk.add(mk); mk.add(box(0.072, 0.04, 0.072, lit(0x2f7fd0, 0.4), 0, 0.02, 0)); P.food.push(mk); }
    { const ap = sph(0.042, lit(0xd62f2f, 0.35), 16, 12); ap.position.set(0.1, 0.13, 0.03); bk.add(ap); P.food.push(ap); } { const eg = sph(0.03, lit(0xf3e9d8, 0.3), 14, 10); eg.scale.y = 1.25; eg.position.set(-0.01, 0.125, 0.05); bk.add(eg); P.food.push(eg); }
    P.iva0 = badge('0 %', 0.19, AMB, '#12100a'); P.iva0.position.set(OX + 0.19, 0.3, 0.12); q.add(P.iva0); P.ivaL = plate('IVA', 0.13, 0.06, {}); P.ivaL.position.set(OX + 0.19, 0.42, 0.12); q.add(P.ivaL);
    P.cA = pl('pp', ['IVA 0 %', 'COMIDA BÁSICA'], { sz: [0.4, 0.22], ys: [0.36, 0.74], nbig: 1 }); q.add(P.cA); P.cB = pl('pp', ['IVA 0 %', 'COMIDA BÁSICA', 'MIENTRAS DURE LA CRISIS'], S3); q.add(P.cB); }
  // ===== ABASCAL (atril de Vox)
  // «menos IRPF según tus hijos»: tres niños que van apareciendo y la etiqueta del IRPF que baja
  { const q = P.hij = grp('vox'); q.add(slab(0.5, 0.2)); P.hA = pl('vox', ['MENOS IRPF', 'SEGÚN TUS HIJOS'], { sz: [0.36, 0.24], ys: [0.35, 0.72], nbig: 1 }); q.add(P.hA);
    P.kids = [0, 1, 2].map(i => { const k = new THREE.Group(), m = lit(0xf2efe8, 0.35), h = 0.1 + 0.02 * i; const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, h * 0.6, 6, 12), m); b.position.y = 0.02 + h * 0.45; k.add(b); const hd = sph(0.03, m, 14, 10); hd.position.y = 0.02 + h * 0.98; k.add(hd); k.position.set(OX - 0.13 + i * 0.09, 0.0, 0.02 - 0.01 * i); q.add(k); return k; });
    P.tag = badge('IRPF', 0.15, '#8a93a6', '#ffffff'); P.tag.position.set(OX + 0.18, 0.33, 0.1); q.add(P.tag); P.arrow = plate('▼', 0.08, 0.08, { bg: 'rgba(0,0,0,0)', ink: AMB }); P.arrow.position.set(OX + 0.18, 0.2, 0.1); q.add(P.arrow); }
  // «repatriar a quien esté en situación irregular»: el avión que despega (el mismo del capítulo de Vox)
  { const q = P.inm = grp('vox'); q.add(slab(0.5, 0.2)); const pn = new THREE.Group(); q.add(pn); P.plane = pn; const wm = lit(0xeef2f6, 0.55); const fu = cyl(0.024, 0.024, 0.2, wm, 14); fu.rotation.z = Math.PI / 2; pn.add(fu); const ns = sph(0.024, wm, 12, 10); ns.position.x = -0.1; ns.scale.x = 1.6; pn.add(ns);
    pn.add(box(0.06, 0.007, 0.24, wm, 0.0, -0.004, 0)); pn.add(box(0.035, 0.006, 0.09, wm, 0.09, 0.004, 0)); const fin = box(0.04, 0.055, 0.006, wm, 0.085, 0.03, 0); fin.rotation.z = -0.35; pn.add(fin); shadowAll(pn, false, false); pn.scale.setScalar(1.3);
    P.rA = pl('vox', ['REPATRIAR', 'A QUIEN ESTÉ EN', 'SITUACIÓN IRREGULAR'], S3c); q.add(P.rA); }
  // «los españoles, primero en las ayudas»: el podio «1.º» con la casa, el cubo y la moneda (los del capítulo de Vox)
  { const q = P.ayu = grp('vox'); q.add(slab(0.5, 0.2)); P.first = badge('1.º', 0.2, AMB, '#12100a'); P.first.position.set(OX - 0.15, 0.25, 0.1); q.add(P.first); P.pod = box(0.2, 0.11, 0.14, lit(0xdfe5ee, 0.35), OX - 0.15, 0.075, 0); q.add(P.pod);
    P.it = []; { const h = miniHouse(0xf2efe8, 0x4a78b8, 0.62); h.position.set(OX + 0.0, 0.02, 0.02); q.add(h); P.it.push(h); }
    { const b = box(0.085, 0.085, 0.085, stdM(0x58b368, 0.6), OX + 0.115, 0.063, 0.02); const l = plate('A', 0.075, 0.075, { bg: 'rgba(0,0,0,0)' }); l.position.z = 0.044; b.add(l); q.add(b); P.it.push(b); }
    { const cn = new THREE.Group(); cn.position.set(OX + 0.215, 0.085, 0.02); const c = cyl(0.062, 0.062, 0.022, lit(0xc9962e, 0.4), 28); c.rotation.x = Math.PI / 2; cn.add(c); const b = badge('€', 0.125, '#f0c648', '#5a3d08'); b.position.z = 0.0125; cn.add(b); q.add(cn); P.it.push(cn); }
    P.aA = pl('vox', ['ESPAÑOLES, PRIMERO', 'EN LAS AYUDAS'], { sz: [0.26, 0.26], ys: [0.34, 0.7], nbig: 2 }); q.add(P.aA); }
  // «dependerá del pacto: Abascal aún no dice si quiere ministros»
  { const q = P.min = grp('vox'); q.add(slab(0.5, 0.2)); P.mA = pl('vox', ['¿MINISTROS?', 'AÚN NO LO DICE'], { sz: [0.34, 0.24], ys: [0.35, 0.72], nbig: 1 }); q.add(P.mA);
    P.q = badge('?', 0.24, AMB, '#12100a'); P.q.position.set(OX, 0.27, 0.1); q.add(P.q); P.chair = new THREE.Group(); P.chair.position.set(OX, 0.02, -0.02); q.add(P.chair); const cm = stdM(0x3a3f4a, 0.6);
    P.chair.add(box(0.16, 0.03, 0.15, cm, 0, 0.1, 0)); P.chair.add(box(0.16, 0.18, 0.025, cm, 0, 0.2, -0.065)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.chair.add(box(0.02, 0.1, 0.02, cm, sx * 0.065, 0.05, sz * 0.06)); P.chair.scale.setScalar(0.9); }
  return P; }
// brillo de cada pantalla (1 = encendida; 0,3 = en penumbra), por claves
function totK(o, t) { const T = TL, E = END; if (!T.L) return 0.3; const K = {
    psoe: [[0, 1], [T.dimite + 0.1, 1], [T.dimite + 1.1, 0.3], [T.L[6] - 0.4, 0.3], [T.sanchez6 + 0.3, 0.55], [T.sigue, 0.55], [T.funciones + 0.3, 0.85], [T.manda, 0.85], [T.manda + 0.8, 0.45], [E - 0.8, 0.45], [E, 1]],
    pp: [[0, 0.3], [T.pp1 - 0.05, 0.3], [T.pp1 + 0.35, 1], [T.L[4] - 0.2, 1], [T.L[4] + 0.4, 0.5], [T.L[5] - 0.1, 0.5], [T.L[5] + 0.3, 0.9], [T.L[6] - 0.2, 0.9], [T.L[6] + 0.4, 0.35], [T.manda, 0.35], [T.manda + 0.5, 0.8], [E - 0.8, 0.8], [E, 0.3]],
    vox: [[0, 0.3], [T.vox1 - 0.05, 0.3], [T.vox1 + 0.35, 1], [T.L[3] - 0.2, 1], [T.L[3] + 0.4, 0.5], [T.L[4] - 0.2, 0.5], [T.L[4] + 0.3, 1], [T.L[6] - 0.2, 1], [T.L[6] + 0.4, 0.35], [T.manda, 0.35], [T.manda + 0.5, 0.8], [E - 0.8, 0.8], [E, 0.3]],
    fa: [[0, 0.3], [E, 0.3]] }[o]; return keyed(t, K); }
function chapterAt(t, st) { const P = S.P, T = TL;
  for (const o of ORDER) S.tot[o].mat.color.setScalar(SCREEN_I * totK(o, t));
  S.dims.forEach(d => { d.userData.pl.emissiveIntensity = 0; d.userData.tm.color.setScalar(0.1); });
  beamAt(S.bm, t, [[T.apoya - 0.12, T.L[3] - 0.25], [T.pacto - 0.1, T.L[6] - 0.25]]);
  // la pantalla grande: el hemiciclo (se encienden PP y Vox), la raya de la mayoría y un rótulo
  { const q2 = x => Math.round(x * 20) / 20, on = (a, b, i = 0.25, o = 0.25) => q2(bump(t, a, b, i, o)), pp = 0.25 + 0.75 * win(t, T.pp1, 0.3), vx = 0.25 + 0.75 * win(t, T.vox1, 0.3);
    const pk = 0.25 + 0.75 * Math.max(1 - win(t, T.pp1 - 0.2, 0.3), bump(t, T.L[6] - 0.3, T.E[7] + 0.2, 0.3, 0.3));
    let pill = '', pc = '#eef2fc', pa = 0; const P_ = (s, a, b, c = '#eef2fc') => { const k = on(a, b); if (k > pa) { pill = s; pc = c; pa = k; } };
    P_('PP 132', T.pp1 + 0.2, T.vox1 - 0.05); P_('PP 132 + VOX 52', T.vox1 - 0.05, T.n184 - 0.05); P_('184 · MAYORÍA: 176', T.n184 - 0.05, T.cambia - 0.25); P_('¿QUÉ TE CAMBIA A TI?', T.cambia - 0.25, T.L[2] + 0.4, '#ffd66a');
    P_('SI VOX LE APOYA…', T.apoya - 0.1, T.L[3] - 0.2); P_('¿PACTO?', T.pacto - 0.15, T.L[6] - 0.2, '#ffd66a'); P_('PSOE: GESTORA', T.gestora - 0.1, T.L[7] - 0.2); P_('PRESIDENTE EN FUNCIONES', T.funciones - 0.1, T.manda - 0.1, '#ffd66a');
    P_('PP 132 + VOX 52 = 184', T.manda + 0.2, END - 0.6);
    wallDraw({ band: ORDER.map(o => q2(0.25 + 0.65 * (totK(o, t) - 0.3) / 0.7)), hemi: [0.25, q2(pk), 0.25, q2(pp), q2(vx)], maj: on(T.suman - 0.1, T.L[2] + 0.4), big: on(T.n184 - 0.08, T.cambia - 0.2) > 0.5 ? '184' : '',
      pill, pillC: pc, pillA: pa, pillY: 150, next: 0 }); }
  // los objetos (cada uno aparece con su palabra)
  const vis = (g, a, b) => { const k = bump(t, a, b, 0.001, 0.2); g.visible = k > 0.01; if (g.visible) g.scale.setScalar(Math.max(0.01, pop(t, a, 0.4)) * Math.min(1, k * 1.2)); return g.visible; }, ps = (o, t0, d = 0.35, s = 1) => o.scale.setScalar(Math.max(0.001, pop(t, t0, d)) * s);
  const sw = (a, b, t0) => { const f = t > t0; a.visible = !f; b.visible = f; ps(b, t0); };
  // gancho: el rótulo «SECRETARIO GENERAL» cae y sale «DIMITE»; el carné se tumba
  { const q = P.hook, k = 1 - win(t, T.L[2] - 0.35, 0.25); q.visible = k > 0.01; if (q.visible) { q.scale.setScalar(Math.max(0.01, k));
      const f = sm5(seg(t, T.dimite + 0.02, T.dimite + 0.5)); P.sg.visible = f < 0.99; P.sg.position.set(0.275 + 0.03 * f, 0.19 - 0.42 * f * f, 0.1 + 0.05 * f); P.sg.rotation.z = -0.5 * f; P.sg.material.opacity = 1 - f;
      P.dim.visible = t > T.dimite + 0.3; ps(P.dim, T.dimite + 0.3, 0.35); const c = sm5(seg(t, T.dimite + 0.1, T.dimite + 0.7)); P.cardG.rotation.x = -1.45 * c; } }
  if (vis(P.ges, T.deja - 0.1, T.L[7] - 0.22)) { sw(P.gA, P.gB, T.recogera - 0.1); ps(P.gA, T.deja - 0.1); const a = t > T.acta - 0.15; P.desk.visible = !a; P.acta.visible = a; ps(P.desk, T.gestora - 0.12); ps(P.acta, T.acta - 0.15);
    if (a) { const g = sm5(seg(t, T.acta + 0.45, T.acta + 1.1)); P.acta.material.color.setScalar(1 - 0.55 * g); P.acta.rotation.z = 0.25 * g; P.acta.position.y = 0.21 - 0.04 * g; } }
  if (vis(P.fun, T.sigue - 0.15, END - 0.35)) { sw(P.fA, P.fB, T.hasta - 0.1); ps(P.fA, T.sigue - 0.15); const u = seg(t, T.sigue, END); P.sTop.scale.set(1, Math.max(0.05, 1 - u), 1); P.sBot.scale.set(1, Math.max(0.05, u), 1);
    P.sTop.position.y = 0.19 + 0.065 * Math.max(0.05, 1 - u); P.sBot.position.y = 0.035 + 0.065 * Math.max(0.05, u); P.hg.rotation.y = 0.4 * Math.sin(t * 0.8); }
  if (vis(P.ene, T.presidente2 - 0.12, T.L[3] - 0.22)) { ps(P.cal, T.enero - 0.12); ps(P.eA, T.presidente2 - 0.12); P.eB.visible = false; P.cal.rotation.y = 0.12 + 0.08 * Math.sin(t * 1.4); }
  if (vis(P.irpf, T.primer - 0.12, T.iva - 0.25)) { sw(P.iA, P.iB, T.n35 - 0.12); ps(P.iA, T.primer - 0.12); ps(P.slip, T.primer - 0.05); ps(P.zero, T.irpf3 - 0.08, 0.3); P.zero.rotation.z = 0.15 * Math.sin(t * 3); }
  if (vis(P.com, T.iva - 0.1, T.L[4] - 0.22)) { sw(P.cA, P.cB, T.mientras - 0.1); ps(P.cA, T.iva - 0.1); ps(P.ivaL, T.iva - 0.08); ps(P.iva0, T.cero - 0.08); P.food.forEach((f, i) => ps(f, T.comida - 0.15 + i * 0.08, 0.3)); P.basket.rotation.y = 0.2 * Math.sin(t * 1.3); }
  if (vis(P.hij, T.menos - 0.12, T.repatriar - 0.22)) { ps(P.hA, T.menos - 0.12); ps(P.tag, T.irpf4 - 0.08); P.kids.forEach((k, i) => ps(k, T.hijos - 0.35 + i * 0.12, 0.3)); P.arrow.visible = t > T.irpf4 + 0.2; P.arrow.position.y = 0.2 - 0.03 * Math.abs(Math.sin(t * 5)); }
  if (vis(P.inm, T.repatriar - 0.1, T.espanoles - 0.22)) { ps(P.rA, T.repatriar - 0.1); const k = seg(t, T.repatriar + 0.05, T.repatriar + 2.0), e = sm5(k); P.plane.visible = k < 1; P.plane.position.set(OXK + 0.05 - 0.45 * e, 0.12 + 0.4 * e * e, 0.1); P.plane.rotation.z = -0.1 - 0.35 * e; }
  if (vis(P.ayu, T.espanoles - 0.1, T.L[5] - 0.22)) { ps(P.aA, T.espanoles - 0.1); ps(P.pod, T.espanoles - 0.1); ps(P.first, T.primero - 0.1); P.it.forEach((o, i) => ps(o, T.ayudas - 0.25 + i * 0.1, 0.3)); P.it[2].rotation.y = 0.5 * Math.sin(t * 2); }
  if (vis(P.min, T.abascal - 0.1, T.L[6] - 0.22)) { ps(P.mA, T.abascal - 0.1); ps(P.q, T.ministros - 0.1); ps(P.chair, T.ministros - 0.25); P.q.position.y = 0.4 + 0.02 * Math.sin(t * 4); P.chair.rotation.y = 0.4 * Math.sin(t * 1.1); }
}
