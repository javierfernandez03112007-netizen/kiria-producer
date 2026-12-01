// DÍA 4/7 · TESTS PERSONALIZADOS · BOMBERADOS PRO (anuncio de Adrián, pautas de Javi del 1 dic). Motor: ../../bomberados_app_comun/web/app.js.
// Plató oscuro con la rejilla de la app; todo claro, sin desenfoque, cortes cada 1–2 s y la cámara siguiendo lo que pasa:
// la ruleta (grabación REAL en el móvil + la 3D detrás) que encoge → placa BOMBERADOS PRO → modo estudio REAL (tema, número de
// preguntas) y simulacro web REAL («opciones por pregunta») → aciertos y fallos REALES → monitor con el simulacro REAL (tiempo,
// sistema de corrección, el examen con su reloj) → tres sesiones a tu manera → pregunta final → placa.
import { THREE, cl, mx, sm, pr, eO, bk, el, rnd, pulse, V, COL, T, scene, stage, makePhone, makeMonitor, paintRec, makeWheel, makePlate,
  cardMesh, appCard, richText, icon, T2, rr, vis, camShots, title2D, chip, FX, start } from '../../bomberados_app_comun/web/app.js';

start(async () => {
  const L = T.L;
  const st = stage();
  const wheel = makeWheel({ r: 1.25 });
  const phone = makePhone();
  const mon = makeMonitor();
  const plate = makePlate('BOMBERADOS', 'PRO');
  // tres sesiones distintas (a tu manera)
  const ses = [['10 PREGUNTAS', '15 MIN', COL.TEAL], ['50 PREGUNTAS', 'SIN TIEMPO', COL.ORANGE], ['100 PREGUNTAS', 'EXAMEN · CON PENALIZACIÓN', COL.PINK]].map(([a, b, c]) =>
    cardMesh(760, 200, (x, w, h) => { appCard(x, 6, 6, w - 12, h - 12, { r: 34, lw: 4, stroke: c }); x.beginPath(); x.arc(100, h / 2, 54, 0, 7); x.fillStyle = c; x.fill();
      icon(x, 'reloj', 100, h / 2 + 2, 62, '#0d0e11'); T2(x, a, 190, 100, 84, '#fff', 'left'); T2(x, b, 190, 160, 46, c, 'left'); }));

  const t1 = L[1].s, t2 = L[2].s, t3 = L[3].s, t4 = L[4].s, t5 = L[5].s, t6 = L[6].s, t7 = L[7].s;
  const cam = camShots([
    { t: 0, p: [0.2, 0.55, 5.3], p2: [0, 0.5, 4.8], l: [0, 0.45, 0.6], fov: 34 },                       // el móvil con la ruleta
    { t: T.corta - 0.1, p: [0.5, 0.7, 7.6], p2: [0.2, 0.7, 7.9], l: [0, 0.6, 0], fov: 34 },              // la ruleta encoge
    { t: t1 - 0.05, p: [0, 1.0, 7.0], p2: [0, 1.0, 6.4], l: [0, 0.85, 0.4], fov: 34 },                   // placa PRO
    { t: T.tema - 0.15, p: [0.15, 0.45, 5.0], p2: [0, 0.45, 4.75], l: [0, 0.42, 1.2], fov: 34 },          // tema
    { t: T.numero - 0.1, p: [-0.25, 0.35, 4.9], p2: [-0.1, 0.35, 4.65], l: [0, 0.32, 1.2], fov: 34 },     // número de preguntas
    { t: T.respuestas - 0.2, p: [0.2, 0.6, 4.7], p2: [0.05, 0.6, 4.45], l: [0, 0.55, 0], fov: 34 },        // opciones por pregunta (monitor)
    { t: t3 - 0.1, p: [0.2, 0.45, 5.0], p2: [0, 0.45, 4.75], l: [0, 0.42, 1.2], fov: 34 },                // aciertos y fallos
    { t: T.mejorar - 0.2, p: [-0.3, 0.4, 5.0], p2: [-0.1, 0.4, 4.8], l: [0, 0.38, 1.2], fov: 34 },
    { t: t4 - 0.1, p: [0.6, 0.8, 6.2], p2: [0.2, 0.7, 5.4], l: [0, 0.55, 0], fov: 34 },                  // el monitor: simulacro
    { t: T.simulacros - 0.1, p: [0, 0.6, 4.6], p2: [0, 0.6, 4.3], l: [0, 0.55, 0], fov: 34 },
    { t: T.tiempo5 - 0.15, p: [-0.2, 0.6, 4.4], p2: [0, 0.6, 4.2], l: [0, 0.55, 0], fov: 34 },
    { t: T.correccion - 0.2, p: [0.15, 0.6, 4.6], p2: [0.03, 0.6, 4.45], l: [0, 0.55, 0], fov: 34 },
    { t: t5 - 0.1, p: [0, 0.5, 6.6], p2: [0, 0.5, 6.1], l: [0, 0.45, 0.8], fov: 34 },                    // tres sesiones
    { t: t6 - 0.1, p: [0.3, 0.8, 4.9], p2: [0, 0.8, 4.6], l: [0, 0.75, 0], fov: 34 },                     // la pregunta
    { t: t7 - 0.1, p: [0, 0.9, 6.0], p2: [0, 0.9, 5.4], l: [0, 0.85, 0.4], fov: 34 }]);                  // placa

  async function screens(t) {
    // móvil
    if (t < t1 - 0.05) await phone.paint(x => paintRec(x, 'ruleta', mx(1.6, 6.6, pr(t, 0, t1)), { cover: [[188, 296, 120, 26, 'RIVAL']] }));
    else if (t < T.respuestas - 0.2) {
      if (t < T.numero - 0.1) await phone.paint(x => paintRec(x, 'estudio', mx(5.6, 8.6, pr(t, T.tema - 0.3, T.numero - T.tema)), { zoom: 1.35, cx: 0.5, cy: 0.32 }));
      else await phone.paint(x => paintRec(x, 'estudio', mx(9.6, 12.4, pr(t, T.numero - 0.1, T.respuestas - T.numero)), { zoom: 1.6, cx: 0.5, cy: 0.66 }));
    } else if (t < t4) {
      const k = pr(t, t3 - 0.1, L[3].e - t3 + 0.4);
      const sec = k < 0.45 ? mx(15.2, 16.6, k / 0.45) : mx(18.6, 20.0, (k - 0.45) / 0.55);
      await phone.paint(x => paintRec(x, 'estudio', sec, { zoom: 1.3, cx: 0.5, cy: 0.4 }));
    }
    // monitor (versión web del simulacro)
    if (t > T.respuestas - 0.3 && t < t3 - 0.05) await mon.paint(x => paintRec(x, 'simu', 21.6, { zoom: 2.0, cx: 0.32, cy: 0.69, status: false }));
    else if (t >= t4 - 0.2 && t < t5) {
      let sec, o;
      if (t < T.simulacros - 0.1) { sec = mx(16.2, 18.4, pr(t, t4, T.simulacros - t4)); o = { zoom: 1.0 }; }
      else if (t < T.tiempo5 - 0.15) { sec = mx(23.8, 26.8, pr(t, T.simulacros, T.tiempo5 - T.simulacros)); o = { zoom: 1.7, cx: 0.36, cy: 0.16 }; }   // el examen arranca con su reloj
      else if (t < T.correccion - 0.2) { sec = mx(18.0, 19.6, pr(t, T.tiempo5 - 0.15, T.correccion - T.tiempo5)); o = { zoom: 1.9, cx: 0.32, cy: 0.8 }; }   // tiempo disponible
      else { sec = mx(20.4, 22.4, pr(t, T.correccion - 0.2, 1.4)); o = { zoom: 1.9, cx: 0.32, cy: 0.56 }; }                                     // sistema de corrección
      await mon.paint(x => paintRec(x, 'simu', sec, Object.assign(o, { status: false })));
    } else if (t >= t6 - 0.2 && t < t7) await mon.paint(x => paintRec(x, 'simu', mx(25.2, 27.5, pr(t, t6, L[6].e - t6)), { zoom: 1.4, cx: 0.5, cy: 0.2, status: false }));
  }

  return {
    cam,
    async update(t, c) {
      st.update(t);
      // ruleta 3D detrás del móvil; en «corta» encoge y se va a un lado
      const sh = eO(pr(t, T.corta - 0.1, 0.6));
      wheel.group.position.set(mx(0, 0.95, sh), mx(0.7, 1.75, sh), mx(-1.6, -0.6, sh));
      wheel.group.scale.setScalar(mx(1, 0.32, sh));
      wheel.update(t, -t * mx(3, 0.8, sh), 1);
      vis(wheel.group, 1 - sm(t1 + 0.2, t1 + 0.5, t));
      // móvil
      const phOn = t < T.respuestas - 0.2 || (t > t3 - 0.1 && t < t4 - 0.1);
      phone.group.visible = phOn;
      const ph0 = t < t1 - 0.05;
      phone.group.position.set(ph0 ? mx(0, -0.45, sh) : 0, ph0 ? 0.45 : (t < t2 ? 0.25 : 0.42), ph0 ? 1.0 : 1.2);
      phone.group.rotation.set(0, (ph0 ? mx(0, 0.25, sh) : -0.06) + 0.03 * Math.sin(t * 0.9), 0);
      if (t > t1 - 0.05 && t < t2) phone.group.position.set(0, 0.2, 0.6);
      // monitor
      const monOn = (t > T.respuestas - 0.3 && t < t3 - 0.05) || (t >= t4 - 0.2 && t < t5) || (t >= t6 - 0.2 && t < t7);
      mon.group.visible = monOn;
      mon.group.position.set(0, 0.55 + (t >= t6 - 0.2 ? 0.25 : 0), 0); mon.group.rotation.y = 0.02 * Math.sin(t * 0.7);
      await screens(t);
      // placa PRO: cae encima del móvil (línea 1) y vuelve al final
      const pa = (t > t1 - 0.05 && t < t2 - 0.05) ? 1 : sm(t7 - 0.15, t7 + 0.1, t);
      const pk = t < t2 ? bk(pr(t, t1, 0.5)) : bk(pr(t, t7 - 0.1, 0.5));
      plate.position.set(0, t < t2 ? mx(3.2, 1.75, eO(pr(t, t1, 0.45))) : 0.9, t < t2 ? 0.9 : 0.4);
      plate.scale.setScalar((t < t2 ? 0.5 : 0.55) * (0.6 + 0.4 * pk)); plate.rotation.y = 0.06 * Math.sin(t * 0.9);
      vis(plate, pa);
      // tres sesiones (apiladas)
      ses.forEach((m, i) => { const t0 = t5 + i * 0.35, k = bk(pr(t, t0 - 0.1, 0.4));
        m.position.set(mx(i % 2 ? 2 : -2, 0, eO(pr(t, t0 - 0.1, 0.4))), 1.15 - i * 0.62, 1.0); m.scale.setScalar(0.62 * (0.7 + 0.3 * k)); m.lookAt(c.p);
        vis(m, sm(t0 - 0.1, t0 + 0.05, t) * (1 - sm(t6 - 0.25, t6 - 0.05, t))); });
      FX.flash = 0.25 * pulse(t, t1 + 0.4, 0.08) + 0.3 * pulse(t, T.marca, 0.09);
    },
    async overlay(t) {
      const on = (a, b) => sm(a - 0.12, a + 0.08, t) * (1 - sm(b - 0.15, b, t));
      title2D(['¿LA RULETA SE', 'QUEDA *CORTA*?'], 1520, 120, on(T.corta, t1), { scale: 0.85 + 0.15 * bk(pr(t, T.corta - 0.12, 0.4)) });
      title2D('TESTS A *TU MEDIDA*', 1640, 110, on(T.medida - 0.6, t2));
      chip(540, 1660, '*TEMA* ✓', COL.ORANGE, on(T.tema, T.numero - 0.1), 1, 70);
      chip(540, 1660, 'Nº DE *PREGUNTAS*', COL.ORANGE, on(T.numero, T.respuestas - 0.2), 1, 70);
      chip(540, 1660, '*4 Ó 3* RESPUESTAS', COL.ORANGE, on(T.respuestas - 0.1, t3 - 0.05), 1, 70);
      chip(540, 1660, 'LO QUE *TE FALLA*', COL.RED, on(T.mejorar - 0.6, t4 - 0.1), 1, 72);
      chip(540, 1660, '¿UN PASO *MÁS ALLÁ*?', COL.ORANGE, on(t4, T.simulacros - 0.1), 1, 70);
      chip(540, 1660, 'SIMULACRO *EN TIEMPO REAL*', COL.ORANGE, on(T.simulacros, T.tiempo5 - 0.15), 1, 62);
      chip(540, 1660, 'TU *TIEMPO*', COL.ORANGE, on(T.tiempo5 - 0.1, T.correccion - 0.2), 1, 76);
      chip(540, 1660, 'TU *CORRECCIÓN*', COL.ORANGE, on(T.correccion - 0.15, t5 - 0.1), 1, 76);
      title2D('A *TU MANERA*', 1600, 130, on(T.manera - 0.5, t6 - 0.1));
      title2D(['¿CUÁNTAS PREGUNTAS', '*PONDRÍAS*?'], 1480, 110, on(T.cuantas, t7 - 0.1));
      ['20', '50', '100'].forEach((n, i) => chip(300 + i * 240, 1730, `💬 *${n}*`, COL.ORANGE, on(T.simulacro7 - 0.3 + i * 0.15, t7 - 0.1), 1 + 0.1 * pulse(t, T.simulacro7 - 0.2 + i * 0.15, 0.1), 60));
      title2D('TU OPOSICIÓN, *A TU MANERA*', 1320, 70, sm(t7 + 0.3, t7 + 0.6, t));
    },
  };
});
