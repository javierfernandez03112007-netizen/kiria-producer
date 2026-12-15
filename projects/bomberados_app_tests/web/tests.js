// DÍA 4/7 · TESTS PERSONALIZADOS · BOMBERADOS PRO — versión REALISTA (regla de Javi del 2 dic, «EL GIRO»).
// La casa del opositor de día: el salón con la ventana al jardín (HDRI 8k de Poly Haven «lythwood_room», CC0, luz y fondo) y un
// escritorio de madera escaneado delante de la ventana con lo que tiene cualquiera que estudia: el móvil en un soporte con las
// grabaciones REALES de la app (ruleta, modo estudio), un portátil con la versión web REAL (simulacro: opciones por pregunta,
// tiempo, corrección y el examen con su reloj), libros, lámpara, reloj, gafas, libretas y una planta (objetos escaneados CC0).
// Primeros planos del móvil y del portátil, un corte cada 1–2 s, sin desenfoque ni resplandor; rótulos de 3–5 palabras abajo.
// 15 dic (guion nuevo, cierre «¿Cuántas preguntas le pondrías a tu primer simulacro? Comenta tu número»): el móvil y el portátil,
// más abajo en el encuadre (la franja de los subtítulos, y 250–420, cae sobre el fondo); el reloj del simulacro, de frente y en
// el centro; «COMENTA TU NÚMERO» al decir «Comenta».
import { THREE, cl, mx, sm, pr, eO, bk, pulse, V, COL, T, scene, cam, makePhone, paintRec, canvasTex, RoundedBoxGeometry,
  camShots, title2D, chip, plate2D, FX, start, realism, model } from '../../bomberados_app_comun/web/app.js';

start(async () => {
  const L = T.L;
  await realism({ hdri: 'lythwood_room_2k.hdr', jpg: 'lythwood_room_tm.jpg', exposure: 1.05 });
  cam.near = 0.01;
  // todo en un grupo girado para que la ventana del HDRI quede delante (−z local)
  const YAW = -3 * Math.PI / 4, room = new THREE.Group(); room.rotation.y = YAW; scene.add(room);
  const put = (o, x, y, z, ry = 0) => { scene.remove(o); room.add(o); o.position.set(x, y, z); o.rotation.y = ry; return o; };
  const DY = 0.83;                                                   // altura del tablero
  put(await model('WoodenTable_03'), 0, 0, -1.0);
  put(await model('book_encyclopedia_set_01'), -0.72, DY, -1.22, 0.25);
  put(await model('desk_lamp_arm_01', { scale: 0.75 }), 0.56, DY, -1.18, -0.6);
  put(await model('alarm_clock_01'), 0.5, DY, -0.86, -0.4);
  put(await model('round_spectacles'), 0.02, DY + 0.02, -0.8, 0.5);
  put(await model('office_notepads', { scale: 0.42 }), -0.3, DY, -0.82, 0.15);
  put(await model('potted_plant_01', { scale: 0.85 }), -1.0, 0, -1.15);
  // sombra en el suelo (el suelo es la foto: solo recibe sombra)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  // luz de la ventana (nublado: suave) con sombras
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.4); sun.position.set(0.4, 2.6, -3.2); sun.target.position.set(0, DY, -1.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 8 });
  room.add(sun, sun.target);

  // ---------------- móvil en un soporte (tamaño real: 7,3 × 15,5 cm)
  const phone = makePhone(); scene.remove(phone.group);
  const PH = new THREE.Group(); PH.add(phone.group); phone.group.scale.setScalar(0.073); phone.group.rotation.x = -0.26; phone.group.position.set(0, 0.085, 0.012);
  const standM = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.55, metalness: 0.3 });
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.006, 0.07), standM); sb.position.y = 0.003; PH.add(sb);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.006), standM); sp.position.set(0, 0.045, -0.018); sp.rotation.x = -0.26; PH.add(sp);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.012), standM); lip.position.set(0, 0.012, 0.03); PH.add(lip);
  PH.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  put(PH, -0.36, DY, -0.95, 0.12);
  // ---------------- portátil (aluminio) con la versión web de la app
  const LP = new THREE.Group(), alu = new THREE.MeshStandardMaterial({ color: 0x7d8086, metalness: 0.85, roughness: 0.38 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.014, 0.235, 3, 0.006), alu); base.position.y = 0.007; LP.add(base);
  const keyT = canvasTex(580, 200, (x, w, h) => { x.fillStyle = '#2a2c30'; x.fillRect(0, 0, w, h); x.fillStyle = '#0f1012';
    for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) { const kw = (w - 30) / 14; x.beginPath(); x.roundRect(15 + k * kw + 2, 12 + r * 37, kw - 4, 32, 5); x.fill(); } });
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.1), new THREE.MeshStandardMaterial({ map: keyT, roughness: 0.7 }));
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.0145, -0.035); LP.add(keys);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.065), new THREE.MeshStandardMaterial({ color: 0xa9adb3, metalness: 0.7, roughness: 0.4 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.0146, 0.07); LP.add(pad);
  const lid = new THREE.Group(); lid.position.set(0, 0.014, -0.115); lid.rotation.x = -0.32; LP.add(lid);
  const lidB = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.225, 0.008, 3, 0.004), alu); lidB.position.set(0, 0.1125, -0.004); lid.add(lidB);
  const LW = 1100, LH = 704, ltex = canvasTex(LW, LH, (x, w, h) => { x.fillStyle = '#0d0e11'; x.fillRect(0, 0, w, h); });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.318, 0.2035), new THREE.MeshBasicMaterial({ map: ltex, toneMapped: false }));
  scr.position.set(0, 0.1125, 0.0005); lid.add(scr);
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(0.332, 0.217), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.3 })); bez.position.set(0, 0.1125, 0.0002); lid.add(bez);
  LP.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  put(LP, 0.16, DY, -1.02, -0.08);
  const lctx = ltex.userData.ctx;
  const paintLap = async (fn) => { lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.fillStyle = '#0d0e11'; lctx.fillRect(0, 0, LW, LH); await fn(lctx); ltex.needsUpdate = true; };

  // ---------------- tiempos y pantallas
  const t1 = L[1].s, t2 = L[2].s, t3 = L[3].s, t4 = L[4].s, t5 = L[5].s, t6 = L[6].s, t7 = L[7].s;
  const RIVAL = [[188, 296, 120, 26, 'RIVAL']], TOP = [[0, 0, 600, 92, '']];
  async function screens(t) {
    // móvil
    let ps;
    if (t < t2) ps = ['ruleta', mx(1.8, 7.0, pr(t, 0, t1 + 0.4)), { cover: RIVAL.concat([[0, 0, 600, 92, '']]) }];
    else if (t < T.numero - 0.1) ps = ['estudio', mx(5.6, 8.6, pr(t, T.tema - 0.3, T.numero - T.tema)), { zoom: 1.35, cx: 0.5, cy: 0.32, cover: TOP }];
    else if (t < t3 - 0.05) ps = ['estudio', mx(9.6, 12.4, pr(t, T.numero - 0.1, T.respuestas - T.numero + 1)), { zoom: 1.6, cx: 0.5, cy: 0.66, cover: TOP }];
    else { const k = pr(t, t3 - 0.1, L[3].e - t3 + 0.4); ps = ['estudio', k < 0.45 ? mx(15.2, 16.6, k / 0.45) : mx(18.6, 20.0, (k - 0.45) / 0.55), { zoom: 1.3, cx: 0.5, cy: 0.4, cover: TOP }]; }
    await phone.paint(x => paintRec(x, ps[0], ps[1], ps[2]));
    // portátil (versión web)
    let ls;
    if (t < T.respuestas - 0.2) ls = ['simu', mx(0.5, 3.5, pr(t, 0, T.respuestas)), { zoom: 1.0, cx: 0.5, cy: 0.0 }];
    else if (t < t4 - 0.1) ls = ['simu', 21.6, { zoom: 1.9, cx: 0.32, cy: 0.69 }];                                   // opciones por pregunta
    else if (t < T.simulacros - 0.1) ls = ['simu', mx(16.2, 18.4, pr(t, t4, T.simulacros - t4)), { zoom: 1.0, cy: 0.5 }];
    else if (t < T.tiempo5 - 0.15) ls = ['simu', mx(23.8, 26.8, pr(t, T.simulacros, T.tiempo5 - T.simulacros)), { zoom: 2.0, cx: 0.14, cy: 0.10 }];   // el examen: su reloj (99:58 bajando), en el centro del plano
    else if (t < T.correccion - 0.2) ls = ['simu', mx(18.0, 19.6, pr(t, T.tiempo5 - 0.15, T.correccion - T.tiempo5)), { zoom: 1.8, cx: 0.32, cy: 0.8 }];   // tiempo
    else if (t < t5) ls = ['simu', mx(20.4, 22.4, pr(t, T.correccion - 0.2, 1.4)), { zoom: 1.8, cx: 0.32, cy: 0.56 }];  // corrección
    else ls = ['simu', mx(25.2, 30.0, pr(t, t5, T.end - t5)), { zoom: 1.4, cx: 0.5, cy: 0.2 }];
    await paintLap(x => paintRec(x, ls[0], ls[1], Object.assign(ls[2], { status: false })));
  }

  // ---------------- planos (coordenadas del escritorio; móvil en (−0,36, 0,92, −0,95), portátil en (0,16, 0,93, −1,02))
  // Los subtítulos de compose.py van en y≈250–420 px: en los primeros planos el móvil y la pantalla del portátil quedan MÁS ABAJO
  // (la cámara, un poco más lejos y apuntando por encima del aparato) y arriba queda el fondo: la ventana, los libros, la pared.
  const Pm = [-0.36, 0.915, -0.95], Lp = [0.15, 0.95, -1.07];
  const near = (c, dx, dy, dz) => [c[0] + dx, c[1] + dy, c[2] + dz];
  const PU = 0.016, PB = 0.1, LU = 0.012;     // móvil: cámara y mira 1,6 cm más arriba (baja en el encuadre) y 10 cm más lejos; portátil: 1,2 cm
  const mov = (t, a, b, l = [0, 0, 0]) => ({ t, p: near(Pm, a[0], a[1] + PU, a[2] + PB), p2: near(Pm, b[0], b[1] + PU, b[2] + PB), l: near(Pm, l[0], l[1] + PU, l[2]), fov: 34 });
  const lap = (t, a, b) => ({ t, p: near(Lp, a[0], a[1] + LU, a[2]), p2: near(Lp, b[0], b[1] + LU, b[2]), l: near(Lp, 0, LU, 0), fov: 34 });
  // el reloj del simulacro en la pantalla del portátil (zoom 2,0 de la grabación: 27 % desde la izquierda, 34 % desde arriba) y la
  // normal de la pantalla (tapa inclinada 0,32 rad, portátil girado −0,08): la cámara se acerca de frente al reloj
  const Clk = [0.1, 0.981, -1.186], Nl = [-0.076, 0.315, 0.946];
  const along = (d, dx = 0) => [Clk[0] + Nl[0] * d + dx, Clk[1] + Nl[1] * d, Clk[2] + Nl[2] * d];
  const shots = camShots([
    mov(0, [0.05, 0.04, 0.36], [0.03, 0.03, 0.3]),                                                                   // el móvil: la ruleta gira
    { t: T.corta - 0.1, p: [-0.05, 1.24, 0.15], p2: [-0.02, 1.22, 0.05], l: [-0.1, 0.95, -1.0], fov: 34 },          // el escritorio entero y la ventana
    lap(t1 - 0.05, [0.06, 0.08, 0.62], [0.03, 0.06, 0.52]),                                                          // el portátil: BOMBERADOS PRO
    mov(T.tema - 0.15, [-0.04, 0.04, 0.33], [-0.02, 0.03, 0.29]),                                                    // tema
    mov(T.numero - 0.1, [0.05, 0.02, 0.31], [0.03, 0.02, 0.28]),                                                     // número de preguntas
    lap(T.respuestas - 0.2, [-0.05, 0.05, 0.5], [-0.03, 0.04, 0.44]),                                                // opciones por pregunta (web)
    mov(t3 - 0.1, [0.04, 0.04, 0.33], [0.02, 0.03, 0.3]),                                                            // aciertos y fallos
    { t: T.mejorar - 0.2, p: [-0.62, 1.12, -0.35], p2: [-0.58, 1.1, -0.42], l: near(Pm, 0, -0.01, 0), fov: 34 },    // desde un lado
    { t: t4 - 0.1, p: [0.35, 1.2, -0.2], p2: [0.3, 1.16, -0.32], l: Lp, fov: 34 },                                   // el portátil: simulacro
    { t: T.simulacros - 0.1, p: along(0.42, 0.02), p2: along(0.35, -0.01), l: Clk, fov: 34 },                         // el reloj del examen, de frente
    lap(T.tiempo5 - 0.15, [-0.06, 0.04, 0.46], [-0.04, 0.04, 0.42]),                                                 // tu tiempo
    lap(T.correccion - 0.2, [0.06, 0.04, 0.46], [0.04, 0.04, 0.42]),                                                 // tu corrección
    { t: t5 - 0.1, p: [0.1, 1.3, 0.35], p2: [0.05, 1.28, 0.22], l: [0.0, 1.0, -1.1], fov: 34 },                       // a tu manera: la casa
    lap(t6 - 0.1, [0.1, 0.1, 0.62], [0.05, 0.08, 0.55]),                                                             // ¿cuántas preguntas? · comenta tu número
    { t: t7 - 0.1, p: [0.0, 1.32, 0.45], p2: [0.0, 1.3, 0.3], l: [0.0, 1.05, -1.2], fov: 34 }]);                     // placa
  const Yax = new THREE.Vector3(0, 1, 0);
  const camF = t => { const c = shots(t); c.p.applyAxisAngle(Yax, YAW); c.l.applyAxisAngle(Yax, YAW); return c; };

  return {
    cam: camF,
    async update(t) {
      await screens(t);
      FX.flash = 0;
    },
    async overlay(t) {
      if (window.COVER_T !== undefined) return;                     // portada (COVER=1): el fotograma limpio, sin rótulos; el título lo pone portada.py
      const on = (a, b) => sm(a - 0.12, a + 0.08, t) * (1 - sm(b - 0.15, b, t));
      title2D(['¿LA RULETA SE', 'QUEDA *CORTA*?'], 1540, 120, on(T.corta, t1 - 0.05), { scale: 0.85 + 0.15 * bk(pr(t, T.corta - 0.12, 0.4)) });
      plate2D(t, t1 + 0.1, 'PRO', 1480, t2);
      title2D('TESTS A *TU MEDIDA*', 1700, 96, on(T.medida - 0.6, t2));
      chip(540, 1680, '*TEMA* ✓', COL.ORANGE, on(T.tema, T.numero - 0.1), 1, 70);
      chip(540, 1680, 'Nº DE *PREGUNTAS*', COL.ORANGE, on(T.numero, T.respuestas - 0.2), 1, 70);
      chip(540, 1680, '*4 Ó 3* RESPUESTAS', COL.ORANGE, on(T.respuestas - 0.1, t3 - 0.1), 1, 70);
      chip(540, 1680, 'LO QUE *TE FALLA*', COL.RED, on(T.mejorar - 0.6, t4 - 0.1), 1, 72);
      chip(540, 1680, '¿UN PASO *MÁS ALLÁ*?', COL.ORANGE, on(t4, T.simulacros - 0.1), 1, 70);
      chip(540, 1680, 'SIMULACRO *EN TIEMPO REAL*', COL.ORANGE, on(T.simulacros, T.tiempo5 - 0.15), 1, 62);
      chip(540, 1680, 'TU *TIEMPO*', COL.ORANGE, on(T.tiempo5 - 0.1, T.correccion - 0.2), 1, 76);
      chip(540, 1680, 'TU *CORRECCIÓN*', COL.ORANGE, on(T.correccion - 0.15, t5 - 0.1), 1, 76);
      // tres sesiones distintas (rótulos apilados sobre la casa)
      [['10 PREGUNTAS · *15 MIN*', COL.TEAL], ['50 PREGUNTAS · *SIN TIEMPO*', COL.ORANGE], ['100 PREGUNTAS · *EXAMEN*', COL.PINK]].forEach(([s, c], i) =>
        chip(540, 1240 + i * 130, s, c, on(t5 + i * 0.3, t6 - 0.1), 0.9 + 0.1 * bk(pr(t, t5 + i * 0.3 - 0.1, 0.4)), 58));
      title2D('A *TU MANERA*', 1700, 120, on(T.manera - 0.5, t6 - 0.1));
      title2D(['¿CUÁNTAS PREGUNTAS', '*PONDRÍAS*?'], 1500, 110, on(T.cuantas, T.comenta - 0.05));
      title2D('💬 COMENTA *TU NÚMERO*', 1545, 104, on(T.comenta, t7 - 0.1), { scale: 0.85 + 0.15 * bk(pr(t, T.comenta - 0.12, 0.4)) });
      ['20', '50', '100'].forEach((n, i) => chip(300 + i * 240, 1750, `💬 *${n}*`, COL.ORANGE, on(T.simulacro7 - 0.3 + i * 0.15, t7 - 0.1),
        1 + 0.1 * pulse(t, T.simulacro7 - 0.2 + i * 0.15, 0.1) + 0.08 * pulse(t, T.comenta + 0.7 + i * 0.12, 0.1), 60));
      if (t > t7 - 0.15) { plate2D(t, t7, 'PRO', 1380); title2D('TU OPOSICIÓN, *A TU MANERA*', 1580, 70, sm(t7 + 0.3, t7 + 0.6, t)); }
    },
  };
});
