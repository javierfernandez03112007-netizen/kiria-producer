// DÍA 6/7 · GEOGRAFÍA Y CALLEJEROS (anuncio de Adrián, pautas de Javi del 1 dic). Motor: ../../bomberados_app_comun/web/app.js.
// Una ciudad en 3D vista desde arriba con una autobomba que avanza por sus calles (¿llegarías sin GPS?) → el callejero con los
// nombres en las calles → el móvil con la grabación REAL («Mi oposición»: España › Castilla-La Mancha › Ciudad Real; el grupo
// con 943 preguntas, el botón «Callejero» y etiquetas como Geografía o Carreteras; logo y fotos de usuarios tapados) → el juego
// recreado: ¿DÓNDE ESTÁ…? y ✓ → precio → el mapa de España con chinchetas (cae la de una zona nueva) → pregunta → placa.
import { THREE, cl, mx, sm, pr, eO, bk, el, rnd, pulse, V, COL, T, scene, stage, makePhone, paintRec, makePlate, cardMesh, appCard, richText,
  icon, T2, rr, vis, camShots, title2D, chip, FX, start, spainPoints, geo } from '../../bomberados_app_comun/web/app.js';

start(async () => {
  const L = T.L;
  const st = stage({ floorY: -1.62 });
  const GY = -1.6;                                               // suelo de la ciudad
  // ---------------- ciudad: manzanas, calles con nombre
  const NX = 8, NZ = 10, P = 0.85, BS = 0.5;
  const streetX = k => (k - NX / 2) * P, streetZ = k => (k - NZ / 2) * P;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(NX * P + 2, NZ * P + 2), new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = GY + 0.005; scene.add(ground);
  const nB = NX * NZ, bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.75 }), nB);
  const M4 = new THREE.Matrix4(), cc = new THREE.Color(), BCOL = ['#8f877c', '#7d746a', '#9a9288', '#6f6a63', '#88796a'];
  let bi = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const h = 0.06 + rnd(i * 13 + j * 7) * 0.24, park = (i === 2 && j === 6);
    M4.compose(V((i - NX / 2 + 0.5) * P, GY + (park ? 0.01 : h / 2), (j - NZ / 2 + 0.5) * P), new THREE.Quaternion(), V(BS, park ? 0.02 : h, BS));
    bm.setMatrixAt(bi, M4); bm.setColorAt(bi, cc.set(park ? '#3f6b3a' : BCOL[(i * 3 + j) % 5])); bi++;
  }
  scene.add(bm);
  // aceras (bordes claros) y líneas de las calles
  const lineM = new THREE.MeshBasicMaterial({ color: 0x6b6e75 });
  for (let k = 0; k <= NX; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, NZ * P), lineM); m.rotation.x = -Math.PI / 2; m.position.set(streetX(k), GY + 0.008, 0); scene.add(m); }
  for (let k = 0; k <= NZ; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(NX * P, 0.012), lineM); m.rotation.x = -Math.PI / 2; m.position.set(0, GY + 0.008, streetZ(k)); scene.add(m); }
  const label = (s, x, z, rotY = 0, px = 70) => { const m = cardMesh(Math.max(300, s.length * px * 0.52 + 40), 90, (c, w, h) => { T2(c, s, w / 2, 68, px, 'rgba(255,255,255,0.92)'); }, { order: 4 });
    m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, GY + 0.02, z); m.scale.setScalar(0.62); return m; };
  const TARGET_Z = streetZ(6), TARGET2_X = streetX(5);
  const labels = [label('CALLE MAYOR', streetX(3.5) + 0.39 - P / 2 + 0.4, TARGET_Z), label('CALLE REAL', TARGET2_X, streetZ(3), Math.PI / 2),
    label('AV. DE LA CONSTITUCIÓN', streetX(2), streetZ(2.5), Math.PI / 2), label('C/ DEL ROSARIO', streetX(5.5), streetZ(8)), label('PLAZA DE ESPAÑA', streetX(2.5), streetZ(6.5) + 0.02)];
  // calle buscada (franja que se ilumina) y la del juego
  const strip = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, toneMapped: false, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
  const stripA = strip(NX * P, 0.16); stripA.position.set(0, GY + 0.012, TARGET_Z);
  const stripB = strip(0.16, NZ * P); stripB.position.set(streetX(6), GY + 0.012, 0);
  const lab2 = label('C/ DEL PILAR', streetX(6), streetZ(7.6), Math.PI / 2);
  // autobomba (pequeña): caja roja, cabina, luces azules
  const truck = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xc8161e, roughness: 0.45, metalness: 0.2 });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.15), red); tb.position.set(-0.03, 0.09, 0); truck.add(tb);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.15), red); cab.position.set(0.19, 0.085, 0); truck.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.13), new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.8, roughness: 0.1 })); glass.position.set(0.245, 0.11, 0); truck.add(glass);
  const stripeT = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.015, 0.152), new THREE.MeshBasicMaterial({ color: 0xffd65c })); stripeT.position.set(-0.03, 0.07, 0); truck.add(stripeT);
  const blue = [0, 1].map(k => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.05), new THREE.MeshBasicMaterial({ color: 0x3b82f6, toneMapped: false })); b.position.set(0.19, 0.155, k ? 0.04 : -0.04); truck.add(b); return b; });
  for (const [x, z] of [[-0.14, 0.08], [-0.14, -0.08], [0.17, 0.08], [0.17, -0.08]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })); w.rotation.x = Math.PI / 2; w.position.set(x, 0.035, z); truck.add(w); }
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.07), new THREE.MeshStandardMaterial({ color: 0x8c9198, metalness: 0.2, roughness: 0.7 })); ladder.position.set(-0.04, 0.162, 0); truck.add(ladder);
  truck.position.y = GY; truck.scale.setScalar(1.6); scene.add(truck);
  // ruta: por la Calle Real hacia arriba y gira a la izquierda en la Calle Mayor
  const route = [[TARGET2_X, streetZ(0.4)], [TARGET2_X, TARGET_Z], [streetX(1.2), TARGET_Z]];
  function truckAt(u) {
    const seg = route.slice(1).map((b, i) => Math.hypot(b[0] - route[i][0], b[1] - route[i][1])), tot = seg.reduce((a, b) => a + b);
    let d = u * tot, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
    const a = route[i], b = route[i + 1], k = cl(d / seg[i]);
    return { x: mx(a[0], b[0], k), z: mx(a[1], b[1], k), ang: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
  }
  // destino: chincheta
  const pinM = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0.4, roughness: 0.4 });
  const mkPin = (s = 1) => { const gP = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), pinM); b.position.y = 0.3; gP.add(b);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 16), pinM); c.rotation.x = Math.PI; c.position.y = 0.14; gP.add(c);
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.position.set(0, 0.32, 0.075); gP.add(d);
    gP.scale.setScalar(s); scene.add(gP); return gP; };
  const dest = mkPin(1.2); dest.position.set(streetX(1.2), GY, TARGET_Z);
  // ---------------- España con chinchetas (en otra zona del plató)
  const X0 = 16, MY = -1.5;
  const pts = spainPoints(0.2);
  const disc = new THREE.CircleGeometry(0.04, 10); disc.rotateX(-Math.PI / 2);
  const mapM = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ color: 0x3a3d44, toneMapped: false }), pts.length);
  pts.forEach(([lo, la], i) => { const [x, z] = geo(lo, la); M4.makeTranslation(X0 + x, MY, z); mapM.setMatrixAt(i, M4); }); scene.add(mapM);
  const towns = [[-3.7, 40.4], [-0.4, 39.5], [2.2, 41.4], [-5.98, 37.4], [-4.4, 36.7], [-3.6, 37.2], [-1.13, 37.99], [-0.48, 38.35], [-8.4, 43.4], [-5.85, 43.36], [-3.8, 43.46],
    [-2.93, 43.26], [-1.64, 42.82], [-0.88, 41.65], [-4.72, 41.65], [-5.66, 40.97], [-6.97, 38.88], [-3.93, 38.99], [-1.86, 38.99], [-6.29, 36.53], [-4.78, 37.88], [-2.46, 36.84], [-3.0, 39.86], [-1.13, 40.34], [2.65, 39.57], [-15.4, 28.1 - 6.9 + 0.0]];
  const pins = towns.slice(0, 24).map(([lo, la]) => { const p = mkPin(0.5); const [x, z] = geo(lo, la); p.position.set(X0 + x, MY, z); return p; });
  const newPin = mkPin(0.7); { const [x, z] = geo(-6.4, 39.5); newPin.position.set(X0 + x, MY, z); }   // la zona que «no estaba»
  const plate = makePlate();
  const phone = makePhone();
  // etiqueta de precio
  const tag = cardMesh(620, 400, (x, w, h) => {
    x.save(); x.shadowColor = 'rgba(255,122,26,0.9)'; x.shadowBlur = 40;
    x.beginPath(); x.moveTo(120, 20); x.lineTo(w - 30, 20); x.quadraticCurveTo(w - 10, 20, w - 10, 40); x.lineTo(w - 10, h - 40); x.quadraticCurveTo(w - 10, h - 20, w - 30, h - 20);
    x.lineTo(120, h - 20); x.lineTo(20, h / 2); x.closePath(); const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#FF8A2A'); gr.addColorStop(1, '#E2541A'); x.fillStyle = gr; x.fill(); x.restore();
    x.beginPath(); x.arc(92, h / 2, 20, 0, 7); x.fillStyle = '#07080A'; x.fill();
    T2(x, '11,90 €', w / 2 + 50, 220, 190, '#fff'); T2(x, 'AL MES', w / 2 + 50, 320, 84, '#160F05'); }, { order: 8 });

  const t1 = L[1].s, t2 = L[2].s, t3 = L[3].s, t4 = L[4].s, t5 = L[5].s, t6 = L[6].s, t7 = L[7].s, t8 = L[8].s;
  // logo del servicio de emergencias y fotos de usuarios de la grabación del grupo: tapados (x, y, ancho, alto en px de 600 de ancho)
  const COVER_G = [[0, 0, 600, 92, ''], [22, 146, 132, 136, ''], [404, 186, 150, 56, '']];
  async function screen(t) {
    if (t < T.geografia - 0.1) await phone.paint(x => paintRec(x, 'grupo', 0.2 + 0.35 * pr(t, t2, 4), { zoom: 1.25, cx: 0.5, cy: 0.33, cover: [[0, 0, 600, 92, '']] }));   // Mi oposición: España › Castilla-La Mancha › Ciudad Real
    else if (t < t3) await phone.paint(x => paintRec(x, 'grupo', mx(2.3, 2.8, pr(t, T.geografia, 2)), { zoom: 1.45, cx: 0.45, cy: 0.86, cover: COVER_G }));   // etiquetas: Geografía, Carreteras…
    else await phone.paint(x => paintRec(x, 'grupo', mx(2.3, 2.9, pr(t, t4, 3)), { zoom: mx(1.05, 1.3, pr(t, t4, 4)), cx: 0.5, cy: 0.3, cover: COVER_G }));   // 943 preguntas, Callejero, Hacer test
  }

  const cam = camShots([
    { t: 0, p: [streetX(5) + 1.6, 1.8, streetZ(2) + 1.2], p2: [streetX(5) + 1.0, 1.2, streetZ(3.5) + 1.2], l: [TARGET2_X, GY, streetZ(4.5)], fov: 34 },   // la autobomba por la ciudad
    { t: T.calle - 0.2, p: [0, 13.0, 5.2], p2: [0, 12.4, 5.0], l: [0, GY, 0.4], fov: 34 },                       // desde arriba: ¿qué calle?
    { t: t1 - 0.05, p: [-1.0, 4.6, TARGET_Z + 4.2], p2: [-0.6, 4.2, TARGET_Z + 3.6], l: [-0.6, GY, TARGET_Z], fov: 34 },   // nombres de las calles
    { t: T.callejero - 0.25, p: [0, 12.2, 4.8], p2: [0, 12.8, 5.0], l: [0, GY, 0.3], fov: 34 },
    { t: t2 - 0.05, p: [0.2, 0.45, 5.2], p2: [0, 0.45, 4.9], l: [0, 0.4, 1.2], fov: 34 },                      // el móvil: Mi oposición
    { t: T.geografia - 0.15, p: [-0.2, 0.4, 5.0], p2: [-0.05, 0.4, 4.8], l: [0, 0.38, 1.2], fov: 34 },
    { t: t3 - 0.05, p: [0, 12.6, 5.0], p2: [0, 12.0, 4.8], l: [0, GY, 0.6], fov: 34 },                           // el juego: ¿dónde está?
    { t: T.modos - 0.1, p: [1.4, 6.0, 6.4], p2: [0.8, 5.6, 5.8], l: [streetX(6), GY, 0.6], fov: 34 },
    { t: t4 - 0.05, p: [0.2, 0.45, 5.2], p2: [0, 0.45, 4.9], l: [0, 0.4, 1.2], fov: 34 },                      // preguntas del territorio
    { t: T.examenes - 0.15, p: [-0.25, 0.4, 5.1], p2: [-0.05, 0.4, 4.85], l: [0, 0.38, 1.2], fov: 34 },
    { t: t5 - 0.05, p: [0, 3.0, 6.2], p2: [0, 2.6, 5.6], l: [0, 0.1, 0.8], fov: 34 },                          // precio
    { t: t6 - 0.05, p: [X0, 9.2, 6.6], p2: [X0, 8.8, 6.3], l: [X0, MY, 0.4], fov: 34 },                        // España con chinchetas
    { t: T.preguntanos - 0.1, p: [X0 + geo(-6.4, 39.5)[0] + 0.6, 2.6, geo(-6.4, 39.5)[1] + 2.6], p2: [X0 + geo(-6.4, 39.5)[0] + 0.3, 2.2, geo(-6.4, 39.5)[1] + 2.1], l: [X0 + geo(-6.4, 39.5)[0], MY + 0.2, geo(-6.4, 39.5)[1]], fov: 34 },
    { t: t7 - 0.05, p: [0, 12.8, 5.0], p2: [0, 12.2, 4.8], l: [0, GY, 0.4], fov: 34 },                           // ¿cuál es tu callejero?
    { t: t8 - 0.05, p: [0, 2.2, 6.2], p2: [0, 2.0, 5.6], l: [0, 0.4, 0.2], fov: 34 }]);                        // placa

  const camChase = t => { const u = eO(pr(t, 0, t1 + 1.0)) * 0.98, tp = truckAt(u), fx = Math.cos(tp.ang), fz = -Math.sin(tp.ang);
    return { p: V(tp.x - fx * 2.3 + fz * 0.5, GY + 1.7, tp.z - fz * 2.3 - fx * 0.5), l: V(tp.x + fx * 0.6, GY + 0.1, tp.z + fz * 0.6), fov: 38 }; };
  const camF = t => t < T.calle - 0.2 ? camChase(t) : cam(t);
  return {
    cam: camF,
    async update(t, c) {
      st.update(t); st.embers.visible = t > T.calle - 0.2;
      // autobomba: avanza en el gancho y se para; luces azules
      const u = eO(pr(t, 0, t1 + 1.0)) * 0.98;
      const tp = truckAt(u); truck.position.set(tp.x, GY, tp.z); truck.rotation.y = tp.ang;
      blue.forEach((b, k) => b.material.color.setRGB(0.1, 0.3, 1.6 * (((Math.floor(t * 6) + k) % 2) ? 1 : 0.1)));
      truck.visible = t < t2 + 0.1 || (t > t3 - 0.1 && t < t4);
      dest.position.y = GY + 0.04 * Math.sin(t * 3); dest.rotation.y = t * 1.5;
      vis(dest, sm(0.1, 0.4, t) * (1 - sm(t2 - 0.2, t2, t)));
      // franjas: la calle buscada (naranja); en el juego, la del Pilar en verde al acertar
      stripA.material.opacity = 0.85 * sm(T.calle - 0.1, T.calle + 0.3, t) * (1 - sm(t2 - 0.2, t2, t)) * (0.7 + 0.3 * Math.sin(t * 6));
      const hit = T.ayuntamiento + 0.35;
      stripB.material.color.set(t > hit ? 0x34d399 : 0xff7a1a);
      stripB.material.opacity = 0.9 * sm(hit - 0.05, hit + 0.1, t) * (1 - sm(t4 - 0.2, t4, t));
      labels.forEach((m, i) => vis(m, sm(t1 + 0.1 + i * 0.25, t1 + 0.4 + i * 0.25, t) * (t < t2 ? 1 : 0) + (t > t3 - 0.1 && t < t4 ? 0.9 : 0) + (t > t7 - 0.1 && t < t8 ? 0.9 : 0)));
      vis(lab2, (t > t3 - 0.1 && t < t4 ? 1 : 0) * sm(hit - 0.1, hit + 0.1, t));
      // móvil
      phone.group.visible = (t > t2 - 0.1 && t < t3 - 0.05) || (t > t4 - 0.1 && t < t5 - 0.05);
      phone.group.position.set(0, 0.42, 1.2); phone.group.rotation.set(0, -0.05 + 0.03 * Math.sin(t * 0.8), 0);
      if (phone.group.visible) await screen(t);
      // precio
      const tk = pr(t, T.once - 0.2, 0.7);
      tag.position.set(0, mx(3.5, 0.3, el(tk)), 1.2); tag.rotation.set(0, 0, mx(0.5, -0.06, eO(tk)) + 0.03 * Math.sin(t * 2));
      tag.scale.setScalar(0.85 * (1 + 0.1 * pulse(t, T.once + 0.5, 0.15))); vis(tag, sm(T.once - 0.2, T.once - 0.1, t) * (1 - sm(t6 - 0.2, t6, t)));
      // chinchetas de España: caen una a una; la nueva cae en «pregúntanos»
      pins.forEach((p, i) => { const t0 = t6 + i * 0.05; p.position.y = MY + mx(1.2, 0, eO(pr(t, t0, 0.35))); vis(p, sm(t0, t0 + 0.05, t)); });
      newPin.position.y = MY + mx(2.5, 0, el(pr(t, T.preguntanos + 0.1, 0.6))); vis(newPin, sm(T.preguntanos + 0.05, T.preguntanos + 0.15, t));
      // placa
      plate.position.set(0, 0.6, 0.3); plate.scale.setScalar(0.55 * (0.6 + 0.4 * bk(pr(t, t8 - 0.1, 0.5)))); plate.rotation.y = 0.06 * Math.sin(t);
      vis(plate, sm(t8 - 0.15, t8 + 0.05, t));
      FX.flash = 0.2 * pulse(t, T.once + 0.3, 0.08) + 0.3 * pulse(t, T.marca, 0.09);
    },
    async overlay(t) {
      const on = (a, b) => sm(a - 0.12, a + 0.08, t) * (1 - sm(b - 0.15, b, t));
      title2D(['¿LLEGARÍAS A CUALQUIER', 'CALLE *SIN GPS*?'], 1500, 104, on(T.calle, t1 - 0.05), { scale: 0.85 + 0.15 * bk(pr(t, T.calle - 0.12, 0.4)) });
      if (on(T.gps - 0.1, t1 - 0.05) > 0) { g.save(); g.globalAlpha = on(T.gps - 0.1, t1 - 0.05); chip(540, 1740, 'GPS', COL.RED, 1, 1, 70);
        g.strokeStyle = COL.RED; g.lineWidth = 10; g.beginPath(); g.moveTo(470, 1700); g.lineTo(610, 1780); g.stroke(); g.restore(); }
      title2D('ES EL *CALLEJERO*', 1640, 120, on(T.callejero - 0.4, t2 - 0.05));
      chip(540, 1700, 'CALLEJEROS *INTERACTIVOS*', COL.ORANGE, on(T.interactivos - 0.1, T.geografia - 0.15), 1, 64);
      chip(540, 1700, 'Y *GEOGRAFÍA*', COL.ORANGE, on(T.geografia - 0.1, t3 - 0.05), 1, 72);
      // el juego
      const q = on(t3 + 0.05, T.modos - 0.1);
      if (q > 0) { g.save(); g.globalAlpha = q; g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 30; appCard(g, 120, 1470, 840, 230, { r: 40, lw: 5, stroke: COL.ORANGE });
        g.shadowBlur = 0; T2(g, '¿DÓNDE ESTÁ…', 540, 1560, 70, '#fff'); richText(g, '*C/ DEL PILAR*?', 540, 1660, 90); g.restore(); }
      chip(540, 1780, '✓ *¡CORRECTO!*', COL.GREEN, on(T.ayuntamiento + 0.4, T.modos - 0.1), 1 + 0.15 * pulse(t, T.ayuntamiento + 0.5, 0.1), 60);
      chip(540, 1700, 'MODOS *AVANZADOS*', COL.ORANGE, on(T.modos - 0.05, t4 - 0.05), 1, 72);
      chip(540, 1700, '*MILES* DE PREGUNTAS', COL.ORANGE, on(T.miles - 0.1, T.examenes - 0.15), 1, 70);
      chip(540, 1700, 'EXÁMENES OFICIALES *GRATIS*', COL.ORANGE, on(T.examenes - 0.1, t5 - 0.05), 1, 60);
      title2D('¿TU ZONA? *PREGÚNTANOS*', 1640, 96, on(T.zona - 0.3, t7 - 0.05));
      title2D(['¿CUÁL ES', '*TU CALLEJERO*?'], 1500, 124, on(T.cual, t8 - 0.05));
      chip(540, 1760, '💬 TE LEO EN *COMENTARIOS*', COL.ORANGE, on(T.cual + 0.7, t8 - 0.05), 1, 54);
    },
  };
});
