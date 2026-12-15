// DÍA 4/7 · TESTS PERSONALIZADOS · BOMBERADOS PRO — versión REALISTA (regla de Javi del 2 dic, «EL GIRO»).
// La casa del opositor de día: el salón con la ventana al jardín (HDRI 8k de Poly Haven «lythwood_room», CC0, luz y fondo) y un
// escritorio de madera escaneado delante de la ventana con lo que tiene cualquiera que estudia: el móvil en un soporte con las
// grabaciones REALES de la app (ruleta, menú PRO, modo estudio), un portátil con la versión web REAL (simulacro: temas, número de
// preguntas, opciones, tiempo, corrección y el examen con su reloj), libros, lámpara, reloj, gafas, libretas y una planta (CC0).
// v2 (15 dic, lo que pidió Javi al ver la v1): SIN CORTES — la cámara hace todo el vídeo en UN movimiento continuo: estaciones
// que derivan despacio delante de cada aparato y deslizamientos de ~1 s entre ellas con la velocidad continua (nunca se para
// ni da tirones). SIN ACERCARSE TANTO — el móvil entero con su soporte (≈ 55–60 % del alto) y el portátil entero con el borde
// del teclado (≈ 85–95 % del ancho). LOS CAMBIOS, DENTRO DEL APARATO — en el móvil la pantalla nueva entra deslizándose (como en
// un iPhone) y un toque marca dónde se pulsa; en el portátil las ventanas se abren desde el centro, la página se desplaza dentro
// de la ventana y un aro naranja (con el resto de la ventana en penumbra) señala lo que se nombra. Rótulos abajo (la franja de
// los subtítulos, y 250–420, cae sobre la pared y la ventana). Sin desenfoque ni resplandor.
import { THREE, cl, mx, sm, pr, eO, e3, bk, pulse, COL, T, scene, cam, makePhone, paintRec, recFrame, statusBar, tap, rr, T2,
  canvasTex, RoundedBoxGeometry, title2D, chip, plate2D, FX, start, realism, model } from '../../bomberados_app_comun/web/app.js';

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

  // ---------------- tiempos
  const t1 = L[1].s, t2 = L[2].s, t3 = L[3].s, t4 = L[4].s, t5 = L[5].s, t6 = L[6].s, t7 = L[7].s;
  // tramos: seg(t, [[t0, v0], [t1, v1, suave?], ...]) → lineal entre nudos (o suave si el nudo lo pide), fijo fuera
  const seg = (t, k) => { if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb, e] = k[i], u = b > a ? (t - a) / (b - a) : 1; return mx(va, vb, e ? e3(u) : u); }
    return k[k.length - 1][1]; };

  // ---------------- MÓVIL: la app de verdad; la pantalla nueva entra deslizándose y un toque marca dónde se pulsa
  // (coordenadas de la pantalla: x de la grabación − 24, y igual; las grabaciones del modo estudio son de 600 × 1200)
  const RIVAL = [[188, 296, 120, 26, 'RIVAL']], TOP = [[0, 0, 600, 92, '']];
  const RUL = R => ['ruleta', R, { cover: RIVAL.concat(TOP) }];
  const MENU = R => ['estudio', R, { cover: [[0, 0, 600, 300, '']], coverFill: '#090909' }];   // menú PRO: tapa la cabecera y la foto del fondo
  const EST = R => ['estudio', R, { cover: TOP }];
  function phoneAt(t) {                                  // { a: pantalla, b: la que entra, k: 0..1 del deslizamiento }
    if (t < 4.15) return { a: RUL(1.8 + t) };                                                     // la ruleta gira
    if (t < 4.5) return { a: RUL(1.8 + t), b: MENU(0), k: pr(t, 4.15, 0.35) };                    // «algo para ti»: el menú PRO
    if (t < 6.6) return { a: MENU(seg(t, [[4.5, 0], [6.36, 0.4], [6.6, 0.5]])) };                  // toca «Estudio» (se marca)
    if (t < 6.95) return { a: MENU(0.5), b: EST(1.7), k: pr(t, 6.6, 0.35) };
    if (t < 11) return { a: EST(seg(t, [[6.95, 1.7], [7.15, 2.0], [7.5, 3.45, 1], [7.58, 3.6], [7.8, 3.87], [8.5, 4.05], [11, 6.5]])) };   // temas: «Altura ✓»
    if (t < 13.62) return { a: EST(seg(t, [[11, 16.0], [12.9, 17.3], [13.07, 17.47], [13.62, 18.0]])) };   // pregunta 1: ✓
    if (t < 13.97) return { a: EST(18.0), b: EST(18.8), k: pr(t, 13.62, 0.35) };                   // «Siguiente»
    return { a: EST(seg(t, [[13.97, 18.8], [14.3, 19.95], [14.42, 20.1], [15.6, 20.6], [30, 24.4]])) };   // pregunta 2: ✗
  }
  const TAPS = [[6.36, 141, 758], [7.45, 261, 685], [12.9, 276, 476], [13.5, 440, 915], [14.26, 276, 512]];
  const SW = phone.w, SH = phone.h;
  const off = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = SW; c.height = SH; return c.getContext('2d'); });
  async function scr2(x, s) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#0d0e11'; x.fillRect(0, 0, SW, SH);
    await paintRec(x, s[0], s[1], Object.assign({ status: false }, s[2])); }
  // aro (en el lienzo de una pantalla): aparece con un pequeño golpe; dim: el resto de `clip`, en penumbra
  function ring(x, [X, Y, W, H], t, t0, t1, o = {}) {
    const a = sm(t0 - 0.05, t0 + 0.12, t) * (1 - sm(t1 - 0.15, t1, t)); if (a <= 0) return;
    if (o.dim) { const [cx, cy, cw, ch] = o.dim; x.save(); x.beginPath(); x.rect(cx, cy, cw, ch); x.roundRect(X, Y, W, H, o.r ?? 12);
      x.fillStyle = `rgba(0,0,0,${0.42 * a})`; x.fill('evenodd'); x.restore(); }
    const s = 1 + 0.22 * (1 - eO(pr(t, t0 - 0.05, 0.3))) + 0.05 * pulse(t, o.beat ?? -9, 0.09);
    x.save(); x.globalAlpha = a; x.translate(X + W / 2, Y + H / 2); x.scale(s, s);
    rr(x, -W / 2, -H / 2, W, H, o.r ?? 12); x.lineWidth = o.lw ?? 5; x.strokeStyle = o.col || COL.ORANGE; x.stroke(); x.restore();
  }
  async function paintPhone(t) {
    const s = phoneAt(t);
    await scr2(off[0], s.a);
    if (s.b) await scr2(off[1], s.b);
    await phone.paint(x => {
      if (!s.b) x.drawImage(off[0].canvas, 0, 0);
      else {                                                        // la nueva entra por la derecha; la vieja se va un poco y se apaga
        const k = eO(s.k) * 0.15 + e3(s.k) * 0.85;
        x.drawImage(off[0].canvas, -0.3 * SW * k, 0);
        x.fillStyle = `rgba(0,0,0,${0.4 * k})`; x.fillRect(0, 0, SW, SH);
        x.save(); x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 24; x.drawImage(off[1].canvas, SW * (1 - k), 0); x.restore();
      }
      statusBar(x);
      for (const [t0, X, Y] of TAPS) tap(x, X, Y, pr(t, t0, 0.38));
      ring(x, [24, 484, 504, 58], t, T.mejorar - 0.45, t4 + 0.1, { col: COL.RED, dim: [0, 46, SW, SH - 46] });   // lo que te falla
    });
  }

  // ---------------- PORTÁTIL: escritorio; las ventanas se abren desde el centro y la página se desplaza dentro
  // La web (grabación de 900 × 1016 que baja por la página): la página se monta con tres trozos de la grabación, cada uno
  // con su desplazamiento medido (0, 645 y 1174 px) y su propio instante, así la ventana se desplaza a mano por la página
  // entera y cada trozo enseña lo que pasa en él (temas que se marcan, el deslizador, la corrección).
  const W1 = [30, 36, 1040, 652], W2 = [58, 48, 1012, 640], TB = 34;        // ventanas [x, y, ancho, alto]; barra de título
  const XC0 = 48, XCW = 778, YB = 1566, CE = 40, BG = '#141412';
  const REG = [[0, 1016, 0], [1016, YB, 645], [YB, 2190, 1174]];
  const k1 = W1[2] / XCW, k2 = W2[2] / XCW;
  async function page(x, [cx, cy, cw, ch], P, Rs) {
    const k = cw / XCW, P1 = P + ch / k;
    x.fillStyle = BG; x.fillRect(cx, cy, cw, ch);
    for (let i = 0; i < 3; i++) {
      const [y0, y1, s] = REG[i], a0 = Math.max(y0, P), a1 = Math.min(y1 + (i < 2 ? 1 : 0), P1);
      if (a1 <= a0) continue;
      const im = await recFrame('simu', Rs[i]); if (!im) continue;
      x.drawImage(im, XC0, a0 - s, XCW, a1 - a0, cx, cy + (a0 - P) * k, cw, (a1 - a0) * k);
    }
  }
  async function examPage(x, [cx, cy, cw, ch], R) {
    const k = cw / XCW, hh = Math.min(ch / k, 1016 - CE);
    x.fillStyle = BG; x.fillRect(cx, cy, cw, ch);
    const im = await recFrame('simu', R); if (im) x.drawImage(im, XC0, CE, XCW, hh, cx, cy, cw, hh * k);
  }
  function desktop(x) {
    const g0 = x.createLinearGradient(0, 0, LW * 0.4, LH); g0.addColorStop(0, '#2c3140'); g0.addColorStop(1, '#13151b');
    x.fillStyle = g0; x.fillRect(0, 0, LW, LH);
    const g1 = x.createRadialGradient(LW * 0.78, LH * 0.9, 10, LW * 0.78, LH * 0.9, 520); g1.addColorStop(0, 'rgba(255,122,26,0.28)'); g1.addColorStop(1, 'rgba(255,122,26,0)');
    x.fillStyle = g1; x.fillRect(0, 0, LW, LH);
    x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(0, 0, LW, 26);
    T2(x, '9:41', LW - 22, 18, 14, 'rgba(255,255,255,0.8)', 'right', 'Inter', 600);
  }
  async function win(x, R, title, a, s, content, shade = 0) {             // a: opacidad, s: escala desde el centro
    if (a <= 0) return;
    const [X, Y, W, H] = R;
    x.save(); x.globalAlpha = a; x.translate(X + W / 2, Y + H / 2); x.scale(s, s); x.translate(-(X + W / 2), -(Y + H / 2));
    x.save(); x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 26; x.shadowOffsetY = 8; rr(x, X, Y, W, H, 10); x.fillStyle = BG; x.fill(); x.restore();
    x.save(); rr(x, X, Y, W, H, 10); x.clip();
    await content([X, Y + TB, W, H - TB]);
    x.fillStyle = '#232429'; x.fillRect(X, Y, W, TB); x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(X, Y + TB - 1, W, 1);
    for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(X + 20 + i * 20, Y + TB / 2, 6, 0, 7); x.fillStyle = '#4b4d55'; x.fill(); }
    T2(x, title, X + W / 2, Y + 22, 15, 'rgba(255,255,255,0.72)', 'center', 'Inter', 600);
    if (shade > 0) { x.fillStyle = `rgba(0,0,0,${shade})`; x.fillRect(X, Y, W, H); }
    x.restore();
    rr(x, X + 0.5, Y + 0.5, W - 1, H - 1, 10); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,0.12)'; x.stroke();
    x.restore();
  }
  // la página: dónde está (px de la grabación arriba de la ventana) y el instante de cada trozo
  const Pg = t => seg(t, [[9.45, 470], [9.9, 1175, 1], [11.15, 1175], [11.55, 1560, 1], [12.4, 1560], [16.0, 1660, 1], [17.45, 1660],
    [19.3, 1540, 1], [23.3, 1540], [23.9, 1380, 1]]);
  const RA = t => seg(t, [[8.85, 1.4], [9.6, 3.4]]);                                           // temas que se marcan
  const RB = t => seg(t, [[9.8, 16.9], [10.15, 17.3], [11.2, 17.44]]);                          // nº de preguntas: 20 → 100
  const RC = t => seg(t, [[16.0, 20.0], [19.5, 20.4], [20.55, 20.66], [20.75, 20.9], [23.0, 21.45]]);   // corrección: «Resta 1 acierto por fallo»
  const RE = t => seg(t, [[17.42, 24.22], [19.5, 25.6], [30, 25.9]]);                           // el examen: el reloj (99:59, 99:58…)
  // de la página al lienzo del portátil (ventana 1)
  const pc = (x0, y0, x1, y1, P) => [W1[0] + (x0 - XC0) * k1, W1[1] + TB + (y0 - P) * k1, (x1 - x0) * k1, (y1 - y0) * k1];
  const CLK = [[9.82, 989, 527], [17.25, 549, 650], [19.46, 44, 380], [20.62, 362, 313]];        // clics (ondas en la pantalla)
  function click(x, X, Y, k) { if (k <= 0 || k >= 1) return;
    x.beginPath(); x.arc(X, Y, 10 + 34 * eO(k), 0, 7); x.lineWidth = 4; x.strokeStyle = `rgba(255,122,26,${0.9 * (1 - k)})`; x.stroke();
    x.beginPath(); x.arc(X, Y, 9, 0, 7); x.fillStyle = `rgba(255,255,255,${0.75 * (1 - sm(0.3, 1, k))})`; x.fill(); }
  async function paintLap(t) {
    const x = lctx; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    desktop(x);
    const P = Pg(t), Rs = [RA(t), RB(t), RC(t)];
    const o1 = eO(pr(t, 8.5, 0.32)), o2 = eO(pr(t, 17.42, 0.32)), front2 = t >= 17.42 && t < 19.5;
    const c1 = [W1[0], W1[1] + TB, W1[2], W1[3] - TB], c2 = [W2[0], W2[1] + TB, W2[2], W2[3] - TB];
    const W1draw = async (shade, s = 1) => win(x, W1, 'Bomberados PRO · Simulacro de examen', o1, mx(0.86, 1, o1) * s, async c => {
      await page(x, c, P, Rs);
      if (front2) return;
      const D = { dim: c1 };
      ring(x, pc(64, 512, 810, 878, P), t, T.tema - 0.05, T.numero - 0.15, D);                          // los temas
      ring(x, pc(64, 1470, 810, 1552, P), t, T.numero + 0.1, T.respuestas - 0.45, D);                   // nº de preguntas
      ring(x, pc(64, 1833, 810, 1928, P), t, T.respuestas - 0.05, t3 + 0.1, Object.assign({ beat: T.respuestas + 0.1 }, D));   // opciones
      ring(x, pc(64, 1575, 810, 1655, P), t, 19.56, T.correccion - 0.45, D);                            // tiempo disponible
      ring(x, pc(64, 1675, 810, 1810, P), t, T.correccion - 0.42, t5 - 0.2, Object.assign({ beat: T.correccion + 0.1 }, D));   // corrección
      ring(x, pc(64, 1470, 810, 1552, P), t, T.cuantas + 0.2, T.end + 1, D);                          // ¿cuántas preguntas?
    }, shade);
    const W2draw = async shade => win(x, W2, 'Bomberados PRO · Examen', o2, mx(0.86, 1, o2), async c => {
      await examPage(x, c, RE(t));
      ring(x, [74, 131, 125, 58], t, 17.82, 19.5, { dim: c2, beat: T.tiempo5 + 0.1 });                // el reloj
    }, shade);
    if (front2) { await W1draw(0.25); await W2draw(0); }
    else { if (o2 > 0) await W2draw(0.35); await W1draw(0, t >= 19.5 ? mx(0.985, 1, eO(pr(t, 19.5, 0.18))) : 1); }
    for (const [t0, X, Y] of CLK) click(x, X, Y, pr(t, t0, 0.4));
    ltex.needsUpdate = true;
  }

  // ---------------- CÁMARA: un solo movimiento. Estaciones delante de cada aparato (deriva lenta y uniforme) y, entre dos
  // estaciones, un deslizamiento de Hermite que sale y llega con la velocidad de la deriva: la cámara nunca se para.
  // Coordenadas del escritorio: centro de la pantalla del móvil y del portátil, su «arriba» y hacia dónde miran.
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const PHN = { c: [-0.3586, 0.915, -0.9381], u: [-0.0308, 0.9664, -0.2553], az: 0.12, el: 0.26 };
  const LAP = { c: [0.172, 0.951, -1.1694], u: [0.0251, 0.9492, -0.3136], az: -0.08, el: 0.32 };
  const view = (D, d, yaw = 0, pitch = 0, lift = 0) => { const l = add(D.c, D.u, lift), az = D.az + yaw, el = D.el + pitch;
    return { p: add(l, [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], d), l }; };
  const free = (l, d, az, el) => ({ p: add(l, [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], d), l });
  const ST = [                                                            // [desde, hasta, encuadre al empezar, al acabar]
    [-0.6, 7.9, view(PHN, 0.47, 0.15, 0.05, 0.013), view(PHN, 0.43, -0.05, 0.0, 0.012)],          // el móvil: ruleta, menú PRO, temas
    [9.05, 12.0, view(LAP, 1.34, -0.07, 0.0, -0.03), view(LAP, 1.28, 0.05, -0.01, -0.03)],        // el portátil: temas, nº, opciones
    [13.1, 15.4, view(PHN, 0.46, 0.09, 0.03, 0.012), view(PHN, 0.43, -0.03, 0.0, 0.012)],        // el móvil: acierto y fallo
    [16.6, 21.2, view(LAP, 1.35, -0.06, 0.0, -0.03), view(LAP, 1.28, 0.05, 0.0, -0.03)],          // el portátil: simulacro
    [22.95, 23.4, view(LAP, 2.0, 0.06, 0.07, -0.09), view(LAP, 1.98, 0.04, 0.07, -0.09)],          // a tu manera: el escritorio
    [24.6, 27.0, view(LAP, 1.34, -0.04, 0.0, -0.03), view(LAP, 1.29, 0.03, 0.0, -0.03)],           // ¿cuántas preguntas?
    [28.4, 30.6, free([0.08, 1.0, -1.15], 2.25, -0.02, 0.2), free([0.08, 1.0, -1.15], 2.2, -0.06, 0.2)]];   // la placa
  const vel = (s, f) => [0, 1, 2].map(i => (s[3][f][i] - s[2][f][i]) / (s[1] - s[0]));
  const herm = (p0, v0, p1, v1, h, u) => { const u2 = u * u, u3 = u2 * u;
    return [0, 1, 2].map(i => (2 * u3 - 3 * u2 + 1) * p0[i] + (u3 - 2 * u2 + u) * h * v0[i] + (-2 * u3 + 3 * u2) * p1[i] + (u3 - u2) * h * v1[i]); };
  const lerp3 = (a, b, u) => [0, 1, 2].map(i => mx(a[i], b[i], u));
  function camAt(t) {
    for (let i = 0; i < ST.length; i++) {
      const s = ST[i];
      if (t > s[1] && i < ST.length - 1) continue;
      if (t >= s[0] || i === 0) { const u = (t - s[0]) / (s[1] - s[0]); return { p: lerp3(s[2].p, s[3].p, u), l: lerp3(s[2].l, s[3].l, u) }; }
      const a = ST[i - 1], h = s[0] - a[1], u = (t - a[1]) / h;
      return { p: herm(a[3].p, vel(a, 'p'), s[2].p, vel(s, 'p'), h, u), l: herm(a[3].l, vel(a, 'l'), s[2].l, vel(s, 'l'), h, u) };
    }
  }
  const Yax = new THREE.Vector3(0, 1, 0);
  const camF = t => { const c = camAt(t); return { p: new THREE.Vector3(...c.p).applyAxisAngle(Yax, YAW), l: new THREE.Vector3(...c.l).applyAxisAngle(Yax, YAW), fov: 34 }; };

  return {
    cam: camF,
    async update(t) {
      await paintPhone(t);
      await paintLap(t);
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
      chip(540, 1680, 'LO QUE *TE FALLA*', COL.RED, on(T.mejorar - 0.5, t4 - 0.1), 1, 72);
      chip(540, 1680, '¿UN PASO *MÁS ALLÁ*?', COL.ORANGE, on(t4, T.simulacros - 0.1), 1, 70);
      chip(540, 1680, 'SIMULACRO *EN TIEMPO REAL*', COL.ORANGE, on(T.simulacros, T.tiempo5 - 0.15), 1, 62);
      chip(540, 1680, 'TU *TIEMPO*', COL.ORANGE, on(T.tiempo5 - 0.1, T.correccion - 0.5), 1, 76);
      chip(540, 1680, 'TU *CORRECCIÓN*', COL.ORANGE, on(T.correccion - 0.45, t5 - 0.1), 1, 76);
      // tres sesiones distintas (rótulos apilados bajo el portátil)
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
