// DÍA 5/7 · RANKING NACIONAL ELO (anuncio de Adrián, pautas de Javi del 1 dic). Motor: ../../bomberados_app_comun/web/app.js.
// El mapa de España por puntos (los opositores) que se enciende por zonas; tu ficha TÚ · ? → 1.200 · ELO; el móvil con las
// pantallas del ranking RECREADAS al estilo de la app (no hay grabación todavía; cifras de EJEMPLO): duelo, +24 al ganar a uno
// con más puntos, −8 al perder, tu puesto que sube y baja, PROVINCIA / NACIONAL y RETAR; líneas de tu punto a toda España;
// podio con el 1.º «?»; placa BOMBERADOS. Todo claro, sin desenfoque, un corte cada 1–2 s.
import { THREE, cl, mx, sm, pr, eO, bk, rnd, pulse, V, COL, T, scene, stage, makePhone, makePlate, cardMesh, redraw, appCard, richText,
  icon, T2, rr, vis, camShots, title2D, chip, FX, start, spainPoints, geo, screenBg, statusBar, appHeader, tap, SCR_W, SCR_H } from '../../bomberados_app_comun/web/app.js';

start(async () => {
  const L = T.L;
  const st = stage({ floorY: -1.62 });
  const MY = -1.5;                                                 // el mapa, tumbado en el suelo
  // ---------------- mapa de puntos
  const pts = spainPoints(0.15);
  const disc = new THREE.CircleGeometry(0.03, 10); disc.rotateX(-Math.PI / 2);
  const mapM = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length);
  const M4 = new THREE.Matrix4(), col = new THREE.Color();
  const P = pts.map(([lo, la], i) => { const [x, z] = geo(lo, la); M4.makeTranslation(x, MY, z); mapM.setMatrixAt(i, M4); return { x, z, r: rnd(i * 1.7), d: Math.hypot(x, z) }; });
  scene.add(mapM);
  const ME = geo(-3.9, 40.3);                                      // tu punto (cualquiera: el centro)
  const meDot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false }));
  meDot.position.set(ME[0], MY + 0.05, ME[1]); scene.add(meDot);
  const meRing = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 32), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
  meRing.rotation.x = -Math.PI / 2; meRing.position.set(ME[0], MY + 0.02, ME[1]); scene.add(meRing);
  // ficha TÚ sobre el mapa
  const meCard = cardMesh(520, 230, () => {}, { order: 9 });
  const drawMe = (x, w, h, val, k) => { appCard(x, 6, 6, w - 12, h - 12, { r: 40, lw: 5, stroke: COL.ORANGE });
    x.beginPath(); x.arc(110, h / 2, 62, 0, 7); x.fillStyle = COL.ORANGE; x.fill(); icon(x, 'persona', 110, h / 2 + 4, 80, '#0d0e11');
    T2(x, 'TÚ', 200, 92, 70, '#fff', 'left'); T2(x, val, 200, 182, 96, k ? COL.GOLD2 : COL.DIM, 'left'); if (k) T2(x, 'ELO', w - 40, 182, 50, COL.ORANGE, 'right'); };
  // líneas de tu punto a toda España (partidas)
  const arcs = Array.from({ length: 34 }, (_, i) => {
    const q = P[Math.floor(rnd(i * 5.3 + 1) * P.length)];
    const a = V(ME[0], MY + 0.05, ME[1]), b = V(q.x, MY + 0.05, q.z), m = a.clone().lerp(b, 0.5); m.y += 0.25 + a.distanceTo(b) * 0.35;
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 30, 0.008, 5), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xff9a3a : 0x2dd4bf, transparent: true, toneMapped: false }));
    scene.add(tube); return tube; });
  // podio
  const podM = new THREE.MeshStandardMaterial({ color: 0x1c1d22, metalness: 0.4, roughness: 0.4 });
  const pod = [[0, 1.1, '1º', COL.GOLD2], [-0.82, 0.75, '2º', '#C9D1DA'], [0.82, 0.5, '3º', '#D08A4E']].map(([x0, hh, lab, c]) => {
    const gP = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometryLike(0.78, hh, 0.7), podM); b.position.y = hh / 2; gP.add(b);
    const face = cardMesh(300, 300 * hh / 0.78 > 380 ? 380 : 300, (x, w, h) => { T2(x, lab, w / 2, 120, 110, c); }, { order: 6 }); face.scale.setScalar(0.9); face.position.set(0, hh * 0.62, 0.36); gP.add(face);
    const who = cardMesh(240, 240, (x, w, h) => { x.beginPath(); x.arc(w / 2, h / 2, 100, 0, 7); x.fillStyle = 'rgba(14,15,18,0.95)'; x.fill(); x.lineWidth = 8; x.strokeStyle = c; x.stroke();
      if (lab === '1º') T2(x, '?', w / 2, h / 2 + 56, 160, c); else icon(x, 'persona', w / 2, h / 2 + 8, 120, c); }, { order: 7 }); who.scale.setScalar(0.85); who.position.set(0, hh + 0.38, 0.1); gP.add(who);
    gP.position.set(x0, -1.55, 0.6); scene.add(gP); return gP; });
  function RoundedBoxGeometryLike(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
  const plate = makePlate();
  const phone = makePhone();

  // ---------------- pantallas recreadas del móvil (estilo de la app; cifras de EJEMPLO)
  const t1 = L[1].s, t2 = L[2].s, t3 = L[3].s, t4 = L[4].s, t5 = L[5].s, t6 = L[6].s, t7 = L[7].s, t8 = L[8].s;
  const eloAt = t => Math.round(1200 + 24 * sm(T.conseguir, T.conseguir + 0.6, t) - 8 * sm(T.perderlos - 0.1, T.perderlos + 0.5, t) + 24 * sm(t4 + 0.2, t4 + 0.9, t));
  function avatar(x, X, Y, r, c, lab) { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = 'rgba(255,255,255,0.06)'; x.fill(); x.lineWidth = 5; x.strokeStyle = c; x.stroke(); icon(x, 'persona', X, Y + 4, r * 1.3, c); if (lab) T2(x, lab, X, Y + r + 50, 44, '#fff'); }
  function duel(x, t, rival, rv, res, d, t0) {
    screenBg(x); statusBar(x); appHeader(x, 'PARTIDA 1 VS 1');
    T2(x, 'RANKING ELO', SCR_W / 2, 210, 40, COL.ORANGE);
    avatar(x, 140, 400, 90, COL.ORANGE, 'TÚ'); avatar(x, SCR_W - 140, 400, 90, COL.PINK, rival);
    T2(x, 'VS', SCR_W / 2, 425, 90, '#fff');
    T2(x, String(eloAt(t)).replace(/(\d)(\d{3})$/, '$1.$2'), 140, 610, 62, COL.GOLD2); T2(x, rv, SCR_W - 140, 610, 62, COL.DIM);
    const k = pr(t, t0, 0.35);
    if (k > 0) { x.save(); x.globalAlpha = k; const win = d > 0;
      appCard(x, 50, 700, SCR_W - 100, 300, { stroke: win ? COL.GREEN : COL.RED, lw: 5 });
      T2(x, res, SCR_W / 2, 800, 80, win ? COL.GREEN : COL.RED);
      const s = 1 + 0.25 * Math.exp(-Math.pow((t - t0 - 0.25) / 0.12, 2));
      x.translate(SCR_W / 2, 930); x.scale(s, s); T2(x, (win ? '+' : '−') + Math.abs(d), 0, 0, 150, win ? COL.GREEN : COL.RED); x.restore(); }
  }
  function ranking(x, t, tab, pos, hiPos, retar) {
    screenBg(x); statusBar(x); appHeader(x, 'RANKING');
    ['PROVINCIA', 'NACIONAL'].forEach((n, i) => { rr(x, 40 + i * 240, 160, 230, 70, 35); x.fillStyle = tab === i ? COL.ORANGE : 'rgba(255,255,255,0.06)'; x.fill(); T2(x, n, 155 + i * 240, 210, 40, tab === i ? '#0d0e11' : '#fff'); });
    const rows = 9, y0 = 270, rh = 98;
    const first = Math.max(1, Math.round(pos) - 4);
    for (let i = 0; i < rows; i++) {
      const n = first + i, me = Math.abs(n - pos) < 0.5, y = y0 + i * rh;
      appCard(x, 30, y, SCR_W - 60, rh - 14, { r: 20, stroke: me ? COL.ORANGE : 'rgba(255,255,255,0.1)', lw: me ? 5 : 2, fill: me ? 'rgba(255,122,26,0.16)' : 'rgba(21,22,26,0.96)' });
      T2(x, '#' + n, 60, y + 56, 40, me ? COL.ORANGE : COL.DIM, 'left');
      x.beginPath(); x.arc(185, y + 42, 26, 0, 7); x.fillStyle = me ? COL.ORANGE : ['#2DD4BF', '#8B7CF6', '#F0457A', '#6B7280'][n % 4]; x.fill();
      T2(x, me ? 'TÚ' : 'OPOSITOR', 230, y + 56, 40, '#fff', 'left');
      T2(x, me ? String(eloAt(t)).replace(/(\d)(\d{3})$/, '$1.$2') : String(eloAt(t) + Math.round((pos - n) * 13)).replace(/(\d)(\d{3})$/, '$1.$2'), SCR_W - 60, y + 56, 40, me ? COL.GOLD2 : '#fff', 'right');
      if (retar && i === 2) { const k = pr(t, retar, 0.5); rr(x, SCR_W - 220, y + 14, 150, 56, 28); x.fillStyle = COL.ORANGE; x.fill(); T2(x, 'RETAR', SCR_W - 145, y + 56, 38, '#0d0e11'); tap(x, SCR_W - 145, y + 42, k); }
    }
  }
  async function screen(t) {
    if (t < t3) await phone.paint(x => duel(x, t, 'RIVAL', '1.450', '¡GANAS!', 24, 99));
    else if (t < T.pierdes - 0.1) await phone.paint(x => duel(x, t, 'RIVAL', '1.450', '¡GANAS A UNO MEJOR!', 24, T.conseguir - 0.1));
    else if (t < t4) await phone.paint(x => duel(x, t, 'RIVAL', '1.180', 'PIERDES', -8, T.perderlos - 0.15));
    else if (t < t5) await phone.paint(x => ranking(x, t, 0, mx(41, 33, eO(pr(t, t4 + 0.2, 0.8))), 50));
    else if (t < T.nacional - 0.1) await phone.paint(x => ranking(x, t, 0, 33, 50));
    else if (t < T.reta - 0.1) await phone.paint(x => ranking(x, t, 1, 812, 820));
    else await phone.paint(x => ranking(x, t, 1, 812, 820, T.reta + 0.15));
  }

  // ---------------- cámara
  const top = { p: [0, 7.6, 6.2], l: [0, MY, 0.25], fov: 34 };
  const cam = camShots([
    { t: 0, p: [0.6, 5.2, 4.2], p2: [0, 8.2, 6.6], l: [0, MY, 0.2], fov: 34 },                           // el mapa se enciende
    { t: T.espana - 0.6, p: [0, 9.0, 7.0], p2: [0, 9.3, 7.2], l: [0, MY, 0.3], fov: 34 },                 // toda España
    { t: t1 - 0.05, p: [ME[0] + 0.5, 1.4, ME[1] + 3.6], p2: [ME[0] + 0.2, 1.2, ME[1] + 3.0], l: [ME[0], -0.6, ME[1]], fov: 34 },   // tu ficha
    { t: t2 - 0.05, p: [0.2, 0.45, 5.4], p2: [0, 0.45, 4.9], l: [0, 0.4, 1.2], fov: 34 },                 // el móvil: duelo
    { t: T.mueve - 0.5, p: [-0.25, 0.4, 5.0], p2: [-0.1, 0.4, 4.8], l: [0, 0.4, 1.2], fov: 34 },
    { t: T.conseguir - 0.2, p: [0.25, 0.35, 4.9], p2: [0.1, 0.35, 4.7], l: [0, 0.35, 1.2], fov: 34 },
    { t: T.pierdes - 0.15, p: [-0.2, 0.35, 4.9], p2: [-0.05, 0.35, 4.7], l: [0, 0.35, 1.2], fov: 34 },
    { t: t4 - 0.05, p: [0.2, 0.45, 5.2], p2: [0, 0.45, 4.9], l: [0, 0.4, 1.2], fov: 34 },                 // cada partida cuenta: subes
    { t: t5 - 0.05, p: [-0.2, 0.45, 5.1], p2: [0, 0.45, 4.9], l: [0, 0.4, 1.2], fov: 34 },                // provincia
    { t: T.nacional - 0.1, p: [0.2, 0.45, 5.1], p2: [0.05, 0.45, 4.9], l: [0, 0.4, 1.2], fov: 34 },       // nacional
    { t: T.reta - 0.1, p: [0.1, 0.4, 4.6], p2: [0.05, 0.4, 4.45], l: [0.1, 0.4, 1.2], fov: 34 },          // retar
    { t: t6 - 0.05, p: [ME[0] + 1.0, 3.0, ME[1] + 4.4], p2: [0, 8.2, 6.8], l: [ME[0] * 0.5, MY, ME[1] * 0.5 + 0.2], fov: 34 },   // líneas a toda España
    { t: t7 - 0.05, p: [0.3, 0.3, 7.0], p2: [0, 0.2, 6.5], l: [0, -0.45, 0.6], fov: 34 },                  // podio
    { t: t8 - 0.05, p: [0, 1.6, 6.4], p2: [0, 1.8, 6.0], l: [0, 0.3, 0.2], fov: 34 }]);                   // placa

  return {
    cam,
    async update(t, c) {
      st.update(t);
      // mapa: se enciende desde el centro hacia fuera; los opositores en naranja
      const wave = mx(0, 3.6, eO(pr(t, 0.05, 2.2)));
      const allOn = sm(t6 - 0.1, t6 + 0.8, t);
      for (let i = 0; i < P.length; i++) {
        const p = P[i], on = cl((wave - p.d) / 0.4), opo = p.r < 0.22;
        const tw = 0.75 + 0.25 * Math.sin(t * 3 + p.r * 40);
        if (opo) col.setRGB(1.6 * on * tw, 0.62 * on * tw, 0.15 * on * tw); else col.setRGB(0.1 + 0.12 * on, 0.11 + 0.12 * on, 0.13 + 0.14 * on);
        if (allOn > 0 && opo) col.multiplyScalar(1 + 0.6 * allOn);
        mapM.setColorAt(i, col);
      }
      mapM.instanceColor.needsUpdate = true;
      meRing.scale.setScalar(1 + 0.6 * ((t * 1.2) % 1)); meRing.material.opacity = 1 - ((t * 1.2) % 1);
      // ficha TÚ: ? → 1.200 · ELO
      const known = t > T.elo - 0.1;
      redraw(meCard, (x, w, h) => drawMe(x, w, h, known ? String(eloAt(t)).replace(/(\d)(\d{3})$/, '$1.$2') : '?', known));
      meCard.position.set(ME[0], MY + 0.75 + 0.03 * Math.sin(t * 2), ME[1]); meCard.lookAt(c.p);
      meCard.scale.setScalar((t < t1 ? 1.7 : 0.9) * (1 + 0.15 * pulse(t, T.elo, 0.12)));
      vis(meCard, sm(T.numero - 0.1, T.numero + 0.2, t) * (1 - sm(t2 - 0.2, t2, t)));
      // móvil (de pie delante del mapa)
      phone.group.visible = t > t2 - 0.1 && t < t6 - 0.05;
      phone.group.position.set(0, 0.42, 1.2); phone.group.rotation.set(0, -0.05 + 0.03 * Math.sin(t * 0.8), 0);
      if (phone.group.visible) await screen(t);
      // líneas
      arcs.forEach((a, i) => { const k = eO(pr(t, t6 - 0.05 + i * 0.03, 0.6)); a.geometry.setDrawRange(0, Math.floor(a.geometry.index.count * k));
        a.visible = k > 0 && t < t7 - 0.05 || (t > t8 - 0.1); });
      // podio
      pod.forEach((p, i) => { const k = bk(pr(t, t7 - 0.05 + i * 0.12, 0.5)); p.scale.set(1, Math.max(0.01, k), 1); vis(p, sm(t7 - 0.1, t7, t) * (1 - sm(t8 - 0.1, t8, t))); });
      // placa
      plate.position.set(0, 0.55, 0.3); plate.scale.setScalar(0.55 * (0.6 + 0.4 * bk(pr(t, t8 - 0.1, 0.5)))); plate.rotation.y = 0.06 * Math.sin(t);
      vis(plate, sm(t8 - 0.15, t8 + 0.05, t));
      FX.flash = 0.25 * pulse(t, T.elo, 0.08) + 0.3 * pulse(t, T.marca, 0.09);
    },
    async overlay(t) {
      const on = (a, b) => sm(a - 0.12, a + 0.08, t) * (1 - sm(b - 0.15, b, t));
      title2D(['TU NIVEL FRENTE', 'A *TODA ESPAÑA*'], 1520, 116, on(T.numero, t1 - 0.05), { scale: 0.85 + 0.15 * bk(pr(t, T.numero - 0.12, 0.4)) });
      title2D('RANKING *ELO*', 1600, 150, on(T.elo - 0.4, t2 - 0.05));
      chip(540, 1700, 'TU PUNTUACIÓN *SE MUEVE*', COL.ORANGE, on(T.enfrentas, t3 - 0.05), 1, 62);
      chip(540, 1700, 'GANAS A UNO MEJOR: *+24*', COL.GREEN, on(T.conseguir - 0.1, T.pierdes - 0.15), 1, 62);
      chip(540, 1700, 'PIERDES: *−8*', COL.RED, on(T.pierdes - 0.1, t4 - 0.05), 1, 70);
      chip(540, 1700, 'CADA PARTIDA *CUENTA*', COL.ORANGE, on(T.cada, t5 - 0.05), 1, 66);
      chip(540, 1700, 'TU *PROVINCIA*', COL.ORANGE, on(T.provincia6 - 0.4, T.nacional - 0.1), 1, 72);
      chip(540, 1700, 'RANKING *NACIONAL*', COL.ORANGE, on(T.nacional - 0.1, T.reta - 0.1), 1, 72);
      chip(540, 1700, '*RETA* A QUIEN QUIERAS', COL.ORANGE, on(T.reta - 0.1, t6 - 0.05), 1, 66);
      title2D('NO ESTUDIAS *SOLO*', 1640, 120, on(t6 + 0.1, t7 - 0.05));
      title2D(['¿QUIÉN ES', 'EL *NÚMERO 1*?'], 1460, 120, on(T.quien, t8 - 0.05));
      chip(540, 1700, '💬 DE *TU PROVINCIA*', COL.ORANGE, on(T.uno, t8 - 0.05), 1, 60);
      chip(540, 1800, 'CIFRAS DE EJEMPLO', 'rgba(255,255,255,0.25)', on(t2, t6 - 0.05) * 0.8, 1, 30, { txt: 'rgba(255,255,255,0.55)' });
    },
  };
});
