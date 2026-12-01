// DÍA 7/7 · RETOS DIARIOS (anuncio de Adrián, pautas de Javi del 1 dic). Motor: ../../bomberados_app_comun/web/app.js.
// Gancho: una columna que sube de golpe a «10 H · 1 DÍA» y se queda ahí, y al lado una torre que crece día a día con 1 hora
// (30 días = 30 H) hasta pasarla → CONSTANCIA · DISCIPLINA (Adrián Luna) → el móvil con el RETO DE HOY (recreado al estilo de
// la app: 10 preguntas → ¡RETO COMPLETADO!, racha) → calendario que se marca con la racha → barra 0/90 → 90/90 y el regalo que se
// abre: 1 MES PRO GRATIS → vuelven las columnas → ¿ACEPTAS EL RETO? → placa. Todo claro, sin desenfoque, un corte cada 1–2 s.
import { THREE, cl, mx, sm, pr, eO, bk, el, rnd, pulse, V, COL, T, scene, stage, makePhone, makePlate, cardMesh, redraw, appCard, richText,
  icon, T2, rr, vis, camShots, title2D, chip, FX, start, screenBg, statusBar, appHeader, tap, SCR_W, SCR_H, RoundedBoxGeometry } from '../../bomberados_app_comun/web/app.js';

start(async () => {
  const L = T.L;
  const st = stage({ floorY: -1.6 });
  const FY = -1.6, U = 0.08;                                      // 1 hora = 9,5 cm
  // ---------------- columna de un solo día (10 H) y torre de días (1 H cada uno)
  const spikeM = new THREE.MeshStandardMaterial({ color: 0x8b93a3, emissive: 0x3b4250, emissiveIntensity: 0.5, roughness: 0.4, metalness: 0.2 });
  const spike = new THREE.Mesh(new RoundedBoxGeometry(0.42, 1, 0.42, 4, 0.03), spikeM); spike.position.x = -0.62; scene.add(spike);
  const NS = 30, slabs = [];
  const slabG = new RoundedBoxGeometry(0.46, U * 0.92, 0.46, 3, 0.02);
  for (let i = 0; i < NS; i++) { const m = new THREE.Mesh(slabG, new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0.35, roughness: 0.4 }));
    m.position.set(0.62, FY + U * (i + 0.5), 0); scene.add(m); slabs.push(m); }
  const lab = (s, c) => cardMesh(520, 150, (x, w, h) => { appCard(x, 6, 6, w - 12, h - 12, { r: 36, lw: 4, stroke: c }); richText(x, s, w / 2, 100, 74, '#fff', c); }, { order: 9 });
  const labSpike = lab('*10 H* · 1 DÍA', COL.DIM), labTower = cardMesh(560, 150, () => {}, { order: 9 });
  const tStack0 = 0.7, tStack1 = T.constancia + 0.2;               // la torre crece de tStack0 a tStack1 (30 días)
  const daysAt = t => Math.floor(NS * cl((t - tStack0) / (tStack1 - tStack0)) + (t >= tStack1 ? 0 : 0));
  // ---------------- regalo
  const gift = new THREE.Group();
  const boxM = new THREE.MeshStandardMaterial({ color: 0xe8541a, roughness: 0.5 }), ribM = new THREE.MeshStandardMaterial({ color: 0xffd65c, metalness: 0.6, roughness: 0.3, emissive: 0x6a3a06, emissiveIntensity: 0.4 });
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), boxM); gb.position.y = 0.35; gift.add(gb);
  for (const r of [[0.16, 0.71, 0.92], [0.92, 0.71, 0.16]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(...r), ribM); m.position.y = 0.35; gift.add(m); }
  const lid = new THREE.Group(); const lb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 1.0), boxM); lid.add(lb);
  for (const r of [[0.16, 0.19, 1.02], [1.02, 0.19, 0.16]]) lid.add(new THREE.Mesh(new THREE.BoxGeometry(...r), ribM));
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.1, 0.035, 48, 8), ribM); bow.position.y = 0.16; lid.add(bow);
  gift.add(lid); gift.position.set(0, FY, 0.6); scene.add(gift);
  const prize = cardMesh(640, 330, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#FFD65C'); gr.addColorStop(1, '#E88C1E');
    rr(x, 8, 8, w - 16, h - 16, 40); x.fillStyle = gr; x.fill(); T2(x, '1 MES', w / 2, 150, 140, '#160F05'); T2(x, 'BOMBERADOS PRO GRATIS', w / 2, 250, 64, '#160F05'); }, { order: 10 });
  const glow = new THREE.PointLight(0xffc060, 0, 6, 1.5); glow.position.set(0, FY + 1, 0.6); scene.add(glow);
  // ---------------- calendario (5 semanas) que se marca
  const cal = cardMesh(760, 760, () => {}, { order: 6 });
  function drawCal(x, w, h, n, t) {
    appCard(x, 6, 6, w - 12, h - 12, { r: 40, lw: 4, stroke: 'rgba(255,122,26,0.6)' });
    T2(x, 'RETOS DIARIOS', 50, 92, 64, '#fff', 'left'); icon(x, 'llama', w - 150, 70, 60, COL.ORANGE); T2(x, String(n), w - 60, 94, 70, COL.ORANGE, 'right');
    ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((d, i) => T2(x, d, 80 + i * 100, 170, 36, COL.DIM));
    for (let i = 0; i < 35; i++) { const cx = 80 + (i % 7) * 100, cy = 230 + Math.floor(i / 7) * 100, done = i < n;
      rr(x, cx - 40, cy - 40, 80, 80, 18); x.fillStyle = done ? 'rgba(255,122,26,0.9)' : 'rgba(255,255,255,0.06)'; x.fill();
      if (done) icon(x, 'check', cx, cy, 40, '#0d0e11'); else T2(x, String(i + 1), cx, cy + 13, 34, COL.DIM); }
  }
  const plate = makePlate();
  const phone = makePhone();

  const t1 = L[1].s, t2 = L[2].s, t3 = L[3].s, t4 = L[4].s, t5 = L[5].s, t6 = L[6].s, t7 = L[7].s;
  // ---------------- el reto de hoy (recreado al estilo de la app)
  function retoScreen(x, t) {
    screenBg(x); statusBar(x); appHeader(x, 'RETO DE HOY');
    const k = pr(t, t2 + 0.2, (L[2].e - t2) * 0.75), n = Math.floor(10 * k);
    T2(x, `${n}/10 PREGUNTAS`, SCR_W / 2, 205, 44, COL.ORANGE);
    rr(x, 50, 230, SCR_W - 100, 18, 9); x.fillStyle = 'rgba(255,255,255,0.1)'; x.fill(); rr(x, 50, 230, (SCR_W - 100) * k, 18, 9); x.fillStyle = COL.ORANGE; x.fill();
    if (n < 10) {
      appCard(x, 40, 290, SCR_W - 80, 230, {});
      x.fillStyle = 'rgba(255,255,255,0.85)'; [0.85, 0.7, 0.5].forEach((f, i) => { rr(x, 80, 340 + i * 50, (SCR_W - 160) * f, 20, 10); x.fill(); });
      ['A', 'B', 'C', 'D'].forEach((l, i) => { const ok = i === (n % 4), y = 560 + i * 120, pick = ((t - t2) * 10 / ((L[2].e - t2) * 0.75)) % 1 > 0.6;
        appCard(x, 40, y, SCR_W - 80, 96, { r: 22, stroke: ok && pick ? COL.GREEN : 'rgba(255,255,255,0.12)', fill: ok && pick ? 'rgba(52,211,153,0.15)' : undefined });
        T2(x, l, 85, y + 62, 46, [COL.TEAL, COL.ORANGE, COL.PINK, COL.VIOLET][i]); x.fillStyle = 'rgba(255,255,255,0.5)'; rr(x, 130, y + 38, 240, 18, 9); x.fill(); });
    } else {
      const s = bk(pr(t, t2 + 0.2 + (L[2].e - t2) * 0.75, 0.5));
      x.save(); x.translate(SCR_W / 2, 560); x.scale(s, s); icon(x, 'trofeo', 0, 0, 220, COL.GOLD2); x.restore();
      T2(x, '¡RETO', SCR_W / 2, 790, 110, '#fff'); T2(x, 'COMPLETADO!', SCR_W / 2, 900, 110, COL.GREEN);
      icon(x, 'llama', SCR_W / 2 - 110, 1010, 70, COL.ORANGE); T2(x, 'RACHA: 12 DÍAS', SCR_W / 2 + 40, 1035, 54, COL.ORANGE);
    }
  }

  const cam = camShots([
    { t: 0, p: [-0.4, -0.7, 3.6], p2: [-0.3, -0.5, 4.2], l: [-0.55, -1.05, 0], fov: 34 },
    { t: 0.95, p: [0.3, 0.2, 7.6], p2: [0.1, 0.3, 8.0], l: [0, 0.1, 0], fov: 34 },                         // la columna de 10 H y la torre que crece
    { t: T.dia - 0.6, p: [0.7, 0.3, 7.9], p2: [0.4, 0.4, 8.1], l: [0, 0.12, 0], fov: 34 },
    { t: T.constancia - 0.15, p: [-0.5, 0.6, 7.8], p2: [-0.2, 0.7, 8.1], l: [0.05, 0.15, 0], fov: 34 },      // la torre pasa a la columna
    { t: T.adrian - 0.1, p: [0.5, 0.2, 7.9], p2: [0.25, 0.3, 8.1], l: [0, 0.15, 0], fov: 34 },
    { t: t2 - 0.05, p: [0.2, 0.45, 5.1], p2: [0, 0.45, 4.85], l: [0, 0.4, 1.2], fov: 34 },                // el reto de hoy
    { t: T.retos + 0.4, p: [-0.2, 0.4, 5.0], p2: [-0.05, 0.4, 4.8], l: [0, 0.38, 1.2], fov: 34 },
    { t: t3 - 0.05, p: [0.2, 0.45, 5.0], p2: [0, 0.45, 4.6], l: [0, 0.4, 1.0], fov: 34 },                 // calendario
    { t: T.habito - 0.1, p: [-0.25, 0.4, 4.9], p2: [-0.05, 0.4, 4.7], l: [0, 0.38, 1.0], fov: 34 },
    { t: t4 - 0.05, p: [0, -0.4, 5.4], p2: [0, -0.5, 4.9], l: [0, -1.0, 0.6], fov: 34 },                    // 0/90 → regalo
    { t: T.gratis - 0.9, p: [0.4, -0.1, 5.8], p2: [0.2, 0.0, 5.6], l: [0, -0.55, 0.6], fov: 34 },
    { t: t5 - 0.05, p: [0.7, 0.4, 7.8], p2: [0.4, 0.5, 8.1], l: [0, 0.12, 0], fov: 34 },                  // las columnas otra vez
    { t: T.rinde - 0.5, p: [-0.6, 0.6, 7.9], p2: [-0.3, 0.7, 8.1], l: [0.1, 0.15, 0], fov: 34 },
    { t: t6 - 0.05, p: [0, 0.5, 6.4], p2: [0, 0.5, 6.0], l: [0, 0.3, 0], fov: 34 },                       // ¿aceptas el reto?
    { t: t7 - 0.05, p: [0, 0.9, 6.0], p2: [0, 0.9, 5.5], l: [0, 0.8, 0.3], fov: 34 }]);                   // placa

  return {
    cam,
    async update(t, c) {
      st.update(t);
      const cols = t < t2 - 0.05 || (t > t5 - 0.05 && t < t6 - 0.05);
      // columna de un solo día: sube de golpe a 10 H y luego se queda gris; en «no se rinde» se apaga
      const sp = el(pr(t, 0.02, 0.5)), sh = Math.max(0.01, 10 * U * sp);
      spike.scale.y = sh; spike.position.y = FY + sh / 2;
      spikeM.emissiveIntensity = 0.5 + 2.5 * pulse(t, 0.3, 0.25); spikeM.color.set(t < 0.9 ? 0xd7dde8 : 0x8b93a3);
      vis(spike, cols ? 1 - 0.65 * sm(T.rinde - 0.6, T.rinde - 0.1, t) : 0);
      // torre: un bloque por día
      const n = t > t5 - 0.05 ? NS : daysAt(t);
      slabs.forEach((m, i) => { const tin = tStack0 + (tStack1 - tStack0) * i / NS, k = eO(pr(t, tin, 0.18));
        m.position.y = FY + U * (i + 0.5) + (1 - k) * 0.6; vis(m, cols && (i < n || t > t5 - 0.05) ? Math.min(1, k * 1.5) : 0);
        m.material.emissiveIntensity = 0.35 + 1.4 * pulse(t, tin + 0.15, 0.1) + (t > T.rinde - 0.3 ? 0.4 * sm(T.rinde - 0.3, T.rinde, t) : 0); });
      // rótulos de las columnas
      labSpike.position.set(-0.62, FY + 10 * U + 0.28, 0.2); labSpike.scale.setScalar(0.62); labSpike.lookAt(c.p); vis(labSpike, cols ? sm(0.35, 0.6, t) : 0);
      const nn = Math.max(1, t > t5 - 0.05 ? NS : n);
      redraw(labTower, (x, w, h) => { appCard(x, 6, 6, w - 12, h - 12, { r: 36, lw: 4, stroke: COL.ORANGE }); richText(x, `*${nn} H* · ${nn} ${nn === 1 ? 'DÍA' : 'DÍAS'}`, w / 2, 100, 74, '#fff', COL.ORANGE); });
      labTower.position.set(0.62, FY + U * nn + 0.28, 0.2); labTower.scale.setScalar(0.62); labTower.lookAt(c.p); vis(labTower, cols ? sm(tStack0 + 0.2, tStack0 + 0.5, t) : 0);
      // móvil: el reto de hoy
      phone.group.visible = t > t2 - 0.1 && t < t3 - 0.05;
      phone.group.position.set(0, 0.42, 1.2); phone.group.rotation.set(0, -0.05 + 0.03 * Math.sin(t * 0.8), 0);
      if (phone.group.visible) await phone.paint(x => retoScreen(x, t));
      // calendario con la racha
      const cn = Math.min(35, Math.floor(1 + 34 * eO(pr(t, t3 + 0.2, L[3].e - t3))));
      if (t > t3 - 0.1 && t < t4) redraw(cal, (x, w, h) => drawCal(x, w, h, cn, t));
      cal.position.set(0, 0.42, 1.0); cal.scale.setScalar(0.62 * (0.85 + 0.15 * bk(pr(t, t3 - 0.05, 0.4)))); cal.lookAt(c.p.x * 0.2, c.p.y, c.p.z);
      vis(cal, t > t3 - 0.1 && t < t4 - 0.05 ? 1 : 0);
      // regalo: aparece con la barra; en «gratis» se abre y sale el premio
      const gOn = t > t4 - 0.1 && t < t5 - 0.05;
      gift.visible = gOn; const open = eO(pr(t, T.gratis - 0.85, 0.6));
      gift.rotation.y = 0.5 + 0.15 * Math.sin(t * 0.8); gift.scale.setScalar(bk(pr(t, t4 - 0.05, 0.45)));
      gift.position.y = FY + 0.04 * Math.sin(t * 4) * (1 - open) * sm(t4, T.noventa, t);
      lid.position.set(open * 0.5, 0.79 + open * 0.9, -open * 0.3); lid.rotation.set(-open * 0.9, 0, open * 0.6);
      prize.position.set(0, FY + mx(0.4, 1.75, eO(pr(t, T.gratis - 0.7, 0.7))), 0.65); prize.scale.setScalar(0.62); prize.lookAt(c.p);
      vis(prize, gOn ? sm(T.gratis - 0.75, T.gratis - 0.6, t) : 0);
      glow.intensity = gOn ? 14 * sm(T.gratis - 0.85, T.gratis - 0.5, t) : 0;
      // placa
      plate.position.set(0, 0.95, 0.3); plate.scale.setScalar(0.55 * (0.6 + 0.4 * bk(pr(t, t7 - 0.1, 0.5)))); plate.rotation.y = 0.06 * Math.sin(t);
      vis(plate, sm(t7 - 0.15, t7 + 0.05, t));
      FX.flash = 0.18 * pulse(t, 0.3, 0.08) + 0.3 * pulse(t, T.gratis - 0.6, 0.1) + 0.3 * pulse(t, T.marca, 0.09);
    },
    async overlay(t) {
      const on = (a, b) => sm(a - 0.12, a + 0.08, t) * (1 - sm(b - 0.15, b, t));
      title2D(['¿10 HORAS UN DÍA…', 'O *1 HORA CADA DÍA*?'], 1560, 104, on(T.diez - 0.3, T.constancia - 0.15));
      title2D('*CONSTANCIA*', 1560, 160, on(T.constancia - 0.1, T.disciplina - 0.15), { scale: 1 + 0.1 * pulse(t, T.constancia, 0.12) });
      title2D(['CONSTANCIA', 'Y *DISCIPLINA*'], 1520, 130, on(T.disciplina - 0.1, t2 - 0.05));
      chip(540, 1780, 'ADRIÁN LUNA · *BOMBERO*', COL.ORANGE, on(T.adrian - 0.1, t2 - 0.05), 1, 50);
      chip(540, 1700, 'RETOS *DIARIOS*', COL.ORANGE, on(T.retos - 0.1, t3 - 0.05), 1, 76);
      chip(540, 1700, 'CADA DÍA, *UN RETO*', COL.ORANGE, on(T.cada - 0.1, T.habito - 0.1), 1, 70);
      chip(540, 1700, 'EL *HÁBITO*, CADA DÍA', COL.ORANGE, on(T.habito - 0.1, t4 - 0.05), 1, 70);
      // barra 0/90
      const ba = on(t4, t5 - 0.05);
      if (ba > 0) { g.save(); g.globalAlpha = ba; const k = eO(pr(t, T.noventa - 0.6, 1.0)), n = Math.round(90 * k);
        rr(g, 120, 1640, 840, 70, 35); g.fillStyle = 'rgba(14,15,18,0.92)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.2)'; g.stroke();
        rr(g, 126, 1646, Math.max(58, 828 * k), 58, 29); g.fillStyle = k >= 1 ? COL.GREEN : COL.ORANGE; g.fill();
        g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 20; richText(g, `*${n}*/90 DÍAS`, 540, 1600, 90); g.restore(); }
      chip(540, 1790, '*1 MES PRO* GRATIS', COL.GOLD2, on(T.gratis - 0.6, t5 - 0.05), 1 + 0.12 * pulse(t, T.gratis - 0.4, 0.12), 62);
      title2D(['NO GANA QUIEN MÁS', 'ESTUDIA *UN DÍA*'], 1540, 104, on(t5, T.rinde - 0.5));
      title2D(['GANA QUIEN', '*NO SE RINDE*'], 1540, 130, on(T.rinde - 0.5, t6 - 0.05));
      title2D(['¿ACEPTAS', '*EL RETO*?'], 1380, 140, on(T.aceptas - 0.1, t7 - 0.05));
      const ac = on(T.aceptas + 0.4, t7 - 0.05);
      if (ac > 0) { g.save(); g.globalAlpha = ac; const s = 1 + 0.06 * Math.sin(t * 6); g.translate(540, 1690); g.scale(s, s);
        rr(g, -330, -70, 660, 140, 70); g.fillStyle = COL.ORANGE; g.shadowColor = 'rgba(255,122,26,0.8)'; g.shadowBlur = 40; g.fill(); g.shadowBlur = 0;
        T2(g, 'ACEPTO EL RETO', 0, 26, 76, '#fff'); g.restore(); tap(g, 700, 1700, pr(t, T.aceptas + 1.1, 0.5)); }
      title2D('*90 DÍAS* DE CONSTANCIA', 1340, 84, sm(t7 + 0.3, t7 + 0.6, t));
    },
  };
});
