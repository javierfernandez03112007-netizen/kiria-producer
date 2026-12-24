// RÓTULOS de «¡Ni una gota!» (la bomba centrífuga), con el estilo de los virales: el de «¿Serie o paralelo?»
// (projects/bomberados_acoplamiento/web/acoplamiento.js: chip, banner, tarjetas de la trampa, bocadillos, 💬 COMENTA) y las
// etiquetas con raya y sello de «Este incendio tiene cabeza, cola… ¡y dedos!». Pocas palabras, pegadas a la cosa.
//
//   import { makeRotulos } from './rotulos.js';
//   const ROT = makeRotulos({ g, txt, rr, proj, W2, H2, T, wt, P });      // T = { cue: s, …, end }, wt(línea, palabra, k, def)
//   ROT.dibujar(t);                                                       // en la capa 2D ya limpia y con su setTransform
//
// P(nombre) → Vector3 del mundo ('rio', 'lanza', 'cebado', 'rodete', 'chorro', 'temario'); si falta alguno, va a un sitio fijo.
// proj(v) → { x, y, ok } en px de 1080 × 1920. Opcional: pos: { gota, adecuada, sello, bocadillos, trampa, venta, precio, mandaselo } (y en px).
// Nada entre y = 250 y 420 (subtítulos) ni por debajo de 1660; márgenes de 60 px. TODO es función pura de t.
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const eO = x => 1 - Math.pow(1 - cl(x), 3);
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const NARANJA = '#FF8A1F', AZUL = '#3FB6FF', ROJO = '#FF5A4E', ORO = '#FFC83D', VERDE = '#3EF08A', CIAN = '#48E0E8', BLANCO = '#F4F6F8', NEGRO = '#0b0d10';
const FONDO = 'rgba(8,10,14,0.84)', M = 60, Y0 = 470, Y1 = 1655;

export function makeRotulos(h) {
  const { g, txt, rr, proj } = h, W2 = h.W2 || 1080;
  const Y = { gota: 1330, adecuada: 1400, sello: 1490, trampa: 1130, tarjetas: 1355, bocadillos: 1450, cuantas: 600, venta: 522, precio: 1500, mandaselo: 1500, ...(h.pos || {}) };
  const wt = (l, w, k, def) => { const v = h.wt ? h.wt(l, w, k, null) : null; return v === null || v === undefined || v === 0 ? def : v; };
  const win = (t, t0, t1, a = 0.12, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.3, s0 = 0.72) => mx(s0, 1, bk(pr(t, t0, d)));
  const punto = n => { try { const v = h.P && h.P(n); if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) ? p : null; } catch (e) { return null; } };
  const reg = (n, x, y, w, alto) => { if (h.registro) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };

  // ---------------------------------------------------------------- iconos: gota, gota tachada, manómetro, ✓
  function icono(tipo, cx, col, s = 1) {
    g.save(); g.translate(cx, 0); g.scale(s, s);
    if (tipo === 'gota' || tipo === 'nogota') {
      g.beginPath(); g.moveTo(0, -25); g.bezierCurveTo(20, 0, 17, 20, 0, 20); g.bezierCurveTo(-17, 20, -20, 0, 0, -25); g.fillStyle = col; g.fill();
      if (tipo === 'nogota') { g.lineCap = 'round'; g.strokeStyle = NEGRO; g.lineWidth = 13; g.beginPath(); g.moveTo(-20, 20); g.lineTo(20, -22); g.stroke(); g.strokeStyle = BLANCO; g.lineWidth = 6; g.stroke(); }
    } else if (tipo === 'reloj') {
      g.beginPath(); g.arc(0, 0, 22, 0, 7); g.strokeStyle = col; g.lineWidth = 4.5; g.stroke(); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(13, -10); g.stroke();
    } else if (tipo === 'ok') {
      g.strokeStyle = col; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-17, 1); g.lineTo(-5, 14); g.lineTo(18, -14); g.stroke();
    }
    g.restore();
  }
  // ---------------------------------------------------------------- cápsula negra con borde de color (el «chip» del viral)
  const medida = (text, px, icon) => ({ w: ancho(text, px) + (icon ? 100 : 60) * px / 54, h: px * 1.45 });
  function capsula(x, y, text, col, a, s = 1, icon = null, px = 60, nombre = text) {
    if (a <= 0.005) return;
    const { w, h: alto } = medida(text, px, icon), e = px / 54; reg(nombre, x, y, w, alto);
    g.save(); g.globalAlpha = cl(a); g.translate(x, y); g.scale(s, s);
    rr(-w / 2, -alto / 2, w, alto, alto / 2); g.fillStyle = FONDO; g.fill(); g.strokeStyle = col; g.lineWidth = 4.5; g.stroke();
    if (icon) icono(icon, -w / 2 + 46 * e, col, e);
    txt(text, icon ? 24 * e : 0, px * 0.36, px, BLANCO, 400, 'center', 'Bebas');
    g.restore();
  }
  // etiqueta pegada a su ancla: punto en la cosa, raya y cápsula al lado (nunca encima de la cosa); si la cosa sale del cuadro, se va
  function etiqueta(t, t0, t1, ancla, text, col, o = {}) {
    const pt = punto(ancla), q = pt || o.def || { x: 540, y: 1100 };
    const cuadro = !pt || o.sola ? 1 : sm(-30, 50, Math.min(q.x, W2 - q.x)) * sm(400, 470, q.y) * sm(1930, 1850, q.y);
    const a = win(t, t0, t1) * cuadro; if (a <= 0.005) return;
    const px = o.px || 60, { w, h: alto } = medida(text, px, o.icon);
    const ymin = (o.ymin || Y0) + alto / 2, ymax = (o.ymax || Y1) - alto / 2, sep = alto / 2 + 44;
    let x = cl(o.x ?? q.x + (o.dx || 0), M + w / 2 + 8, W2 - M - w / 2 - 8), y = cl(q.y + (o.dy ?? -150), ymin, ymax);
    if (Math.abs(x - q.x) < w / 2 + 26 && Math.abs(y - q.y) < sep) {          // taparía la cosa: se aparta hacia arriba o hacia abajo
      const sg = (o.dy ?? -150) < 0 ? -1 : 1; y = q.y + sg * sep; if (y < ymin || y > ymax) y = q.y - sg * sep; y = cl(y, ymin, ymax);
    }
    const dentro = q.x > M && q.x < W2 - M && q.y > 440 && q.y < 1640, lx = cl(q.x, x - w / 2 + alto / 2, x + w / 2 - alto / 2), ly = q.y < y ? y - alto / 2 : y + alto / 2;
    if (dentro && Math.hypot(lx - q.x, ly - q.y) > 16) {
      const k = eO(pr(t, t0, 0.22));
      g.save(); g.globalAlpha = a; g.lineCap = 'round';
      g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(mx(q.x, lx, k), mx(q.y, ly, k)); g.strokeStyle = 'rgba(8,10,14,0.55)'; g.lineWidth = 11; g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
      g.beginPath(); g.arc(q.x, q.y, 12, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(8,10,14,0.9)'; g.stroke();
      g.restore();
    }
    capsula(x, y, text, col, a, golpe(t, t0 + 0.02), o.icon, px, text);
  }
  const pastilla = (s, y, px) => { const w = ancho(s, px, 'Inter', 800) + 52, alto = px * 1.5; rr(-w / 2, y - alto / 2, w, alto, alto / 2); g.fillStyle = FONDO; g.fill(); txt(s, 0, y + px * 0.36, px, '#FFFFFF', 800, 'center', 'Inter'); };
  // ---------------------------------------------------------------- placa grande de color con su subtítulo (el «banner» del viral)
  function placa(t, t0, t1, text, sub, col, y = 560) {
    const a = win(t, t0, t1); if (a <= 0.005) return;
    let px = 112; const w0 = ancho(text, px); if (w0 + 90 > W2 - 2 * M - 30) px = Math.floor(px * (W2 - 2 * M - 120) / w0);
    const w = ancho(text, px) + 90, alto = px * 1.15; reg(text, 540, y - 8 + (sub ? 38 : 0), w, alto + (sub ? 77 : 0));
    g.save(); g.globalAlpha = a; g.translate(540, y); const s = golpe(t, t0, 0.32, 0.78); g.scale(s, s);
    rr(-w / 2, -alto / 2 - 8, w, alto, 30); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 36; g.fill(); g.shadowBlur = 0;
    txt(text, 0, px * 0.36 - 8, px, NEGRO, 400, 'center', 'Bebas');
    if (sub) { g.globalAlpha = a * sm(t0 + 0.1, t0 + 0.26, t); pastilla(sub, alto / 2 + 36, 44); }
    g.restore();
  }
  // letras grandes sueltas (el «×2 ¿TODO?» del viral)
  function grande(t, t0, t1, text, y, px = 170, col = '#FFFFFF') {
    const a = win(t, t0, t1, 0.09); if (a <= 0.005) return;
    const w0 = ancho(text, px), wm = W2 - 2 * M - 44; if (w0 > wm) px = Math.floor(px * wm / w0);
    const w = ancho(text, px); reg(text, 540, y, w, px * 0.78);
    g.save(); g.globalAlpha = a; g.translate(540, y); const s = w > 760 ? golpe(t, t0, 0.3, 0.7) : mx(1.35, 1, eO(pr(t, t0, 0.2))); g.scale(s, s);   // las anchas entran creciendo, para no salirse de los márgenes
    g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 26; g.strokeStyle = 'rgba(8,10,14,0.9)'; g.lineWidth = 14; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.strokeText(text, 0, px * 0.36); g.shadowBlur = 0;
    txt(text, 0, px * 0.36, px, col, 400, 'center', 'Bebas'); g.restore();
  }
  // sello torcido (el «SIEMPRE CAE EN EL EXAMEN» del forestal)
  function sello(t, t0, t1, text, y, col = ORO, px = 104) {
    const a = win(t, t0, t1, 0.1); if (a <= 0.005) return;
    const w = ancho(text, px) + 80, s = mx(1.5, 1, eO(pr(t, t0, 0.18))); reg(text, 540, y, w * 1.01, px * 1.06 + w * 0.05);
    g.save(); g.globalAlpha = a; g.translate(540, y); g.rotate(-0.045); g.scale(s, s);
    rr(-w / 2, -px * 0.62, w, px * 1.12, 24); g.fillStyle = 'rgba(8,8,10,0.72)'; g.fill(); g.strokeStyle = col; g.lineWidth = 8; g.stroke();
    txt(text, 0, px * 0.31, px, col, 400, 'center', 'Bebas'); g.restore();
  }
  // ---------------------------------------------------------------- la trampa: placa roja y dos tarjetas, debajo de la bomba
  function trampa(t) {
    const T = h.T, t0 = T.trampa - 0.2, t1 = T.caudal - 0.28, tr = win(t, t0, t1, 0.16, 0.14); if (tr <= 0.005) return;
    const gr = g.createLinearGradient(0, 960, 0, 1920); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.2, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.save(); g.globalAlpha = tr; g.fillStyle = gr; g.fillRect(0, 960, W2, 960); g.restore();
    placa(t, t0, t1, '⚠ TRAMPA DEL EXAMEN', null, ROJO, Y.trampa);
    const alto = 268, w = 466;
    const tarjeta = (x, titulo, col, ts, filas) => {
      const a = eO(pr(t, ts, 0.28)); if (a <= 0) return;
      const y = Y.tarjetas + 34 * (1 - a), s = mx(0.9, 1, bk(pr(t, ts, 0.3))); reg(titulo, x, y, w, alto);
      g.save(); g.globalAlpha = a * tr; g.translate(x, y); g.scale(s, s);
      rr(-w / 2, -alto / 2, w, alto, 32); g.fillStyle = 'rgba(10,12,16,0.93)'; g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
      txt('CARCASA EN', -w / 2 + 38, -alto / 2 + 52, 38, 'rgba(226,232,240,0.85)', 400, 'left', 'Bebas');
      txt(titulo, -w / 2 + 38, -alto / 2 + 124, 84, col, 400, 'left', 'Bebas');
      filas.forEach(([s2, tf], i) => {
        const k = pr(t, tf, 0.16); if (k <= 0) return;
        g.save(); g.globalAlpha *= k; g.translate(-w / 2 + 38, -alto / 2 + (filas.length > 1 ? 176 : 192) + i * 60); const e = mx(1.45, 1, eO(pr(t, tf, 0.22))); g.scale(e, e);
        txt('✔ ' + s2, 0, 0, 48, '#3EF08A', 800, 'left', 'Inter'); g.restore();
      });
      g.restore();
    };
    const td = T.difusor - 0.16;
    tarjeta(M + w / 2 + 2, 'VOLUTA', AZUL, Math.min(t0 + 0.3, td - 0.25), [['tangencial', t0 + 0.42]]);
    tarjeta(W2 - M - w / 2 - 2, 'DIFUSOR', ORO, td, [['tangencial', td + 0.2], ['radial', T.radial - 0.08]]);
  }
  // ---------------------------------------------------------------- la pregunta: dos bocadillos grandes y 💬 COMENTA
  function pregunta(t) {
    const T = h.T, t1 = T.cuantas - 0.14, bub = sm(T.comenta - 0.1, T.comenta + 0.22, t), y = Y.bocadillos;
    for (const [x, lab, col, tb] of [[293, 'ACELERAR', NARANJA, T.aceleras - 0.14], [787, 'CEBAR', AZUL, T.cebas - 0.14]]) {
      const a = win(t, tb, t1); if (a <= 0.005) continue;
      const s = golpe(t, tb, 0.32, 0.6) * (1 + 0.1 * bub * (0.85 + 0.15 * Math.sin((t - T.comenta) * 9))); reg(lab, x, y + 12, 420 * 1.1, 160 * 1.1);
      g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
      rr(-210, -72, 420, 144, 72 - 38 * bub); g.fillStyle = col; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 24; g.fill(); g.shadowBlur = 0;
      const dir = x < 540 ? -1 : 1;                                             // el pico, hacia fuera
      g.beginPath(); g.moveTo(dir * 40, 68); g.lineTo(dir * 104, 68 + 52 * mx(0.55, 1, bub)); g.lineTo(dir * 100, 68); g.closePath(); g.fill();
      txt(lab, 0, 33, 92, NEGRO, 400, 'center', 'Bebas'); g.restore();
    }
    const a = win(t, T.comenta - 0.1, t1); if (a > 0.005) { const s = golpe(t, T.comenta - 0.1, 0.3, 0.7); g.save(); g.globalAlpha = a; g.translate(540, y + 164); g.scale(s, s); reg('💬 COMENTA', 540, y + 164, 330, 74); g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 16; for (let i = 0; i < 2; i++) txt('💬 COMENTA', 0, 24, 72, '#FFFFFF', 400, 'center', 'Bebas'); g.restore(); }
  }
  // ---------------------------------------------------------------- la venta (la placa dorada de los cierres) y el «mándaselo»
  function venta(t) {
    const T = h.T, end = T.end + 1;
    grande(t, T.cuantas - 0.06, T.ya - 0.2, '¿CUÁNTAS HORAS?', Y.cuantas, 178);
    const t0 = T.ya - 0.12, a = win(t, t0, end); if (a <= 0.005) return;
    g.save(); g.globalAlpha = a; g.translate(540, Y.venta); const s = mx(0.6, 1, bk(pr(t, t0, 0.42))); g.scale(s, s);
    const px = 122, w = ancho('ÉLITE BOMBEROS', px) + 100, alto = px * 1.36; reg('ÉLITE BOMBEROS', 540, Y.venta + 39, w, alto + 78);
    rr(-w / 2, -alto / 2, w, alto, 32); const pg = g.createLinearGradient(0, -alto / 2, 0, alto / 2); pg.addColorStop(0, '#FFD65C'); pg.addColorStop(1, '#E88C1E');
    g.fillStyle = pg; g.shadowColor = 'rgba(255,122,47,0.8)'; g.shadowBlur = 40; g.fill(); g.shadowBlur = 0;
    rr(-w / 2 + 8, -alto / 2 + 8, w - 16, 20, 10); g.fillStyle = 'rgba(255,240,190,0.35)'; g.fill();
    txt('ÉLITE BOMBEROS', 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas');
    const la = eO(pr(t, T.hecho - 0.3, 0.3)); g.globalAlpha = a * la; pastilla('El temario, ya organizado', alto / 2 + 42 + 14 * (1 - la), 48);
    g.restore();
    // 75 €: pastilla grande debajo del temario
    const tp = T.precio - 0.1, ap = win(t, tp, T.mandaselo - 0.1);
    if (ap > 0.005) {
      const q = punto('temario'), y = q ? cl(q.y + 460, 1340, Y.precio) : Y.precio, w2 = 430, h2 = 190; reg('75 €', 540, y, w2, h2);
      const on = pr(t, tp + 0.04, 0.45);
      if (on > 0 && on < 1) { g.save(); g.globalAlpha = 0.8 * (1 - on); g.translate(540, y); rr(-w2 / 2 - 60 * on, -h2 / 2 - 60 * on, w2 + 120 * on, h2 + 120 * on, h2 / 2 + 60 * on); g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.stroke(); g.restore(); }
      g.save(); g.globalAlpha = ap; g.translate(540, y); const s2 = mx(0.55, 1, bk(pr(t, tp, 0.34))); g.scale(s2, s2);
      rr(-w2 / 2, -h2 / 2, w2, h2, h2 / 2); g.fillStyle = '#FFFFFF'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 26; g.fill(); g.shadowBlur = 0; g.strokeStyle = '#E88C1E'; g.lineWidth = 9; g.stroke();
      txt('75 €', 0, 56, 156, '#160F05', 400, 'center', 'Bebas'); g.restore();
    }
    const tm = T.mandaselo - 0.06, am = win(t, tm, end); if (am > 0.005) capsula(540, Y.mandaselo, '📲 MÁNDASELO', ORO, am, golpe(t, tm, 0.34, 0.6) * (1 + 0.03 * Math.sin((t - tm) * 7)), null, 112, 'MÁNDASELO');
  }

  function dibujar(t) {
    const T = h.T; if (!T || T.end === undefined) return;
    g.save(); g.globalAlpha = 1;
    // 1 · un río al lado… ¡y ni una gota!
    const f1 = T.auto - 0.42;
    etiqueta(t, T.rio - 0.08, f1, 'rio', 'RÍO', AZUL, { px: 72, icon: 'gota', dx: 190, dy: -120, ymin: Y.gota + 110, sola: true, def: { x: 540, y: 1560 } });
    { const tg = wt(1, 'ni', 1, T.gota - 0.45) - 0.05; grande(t, tg, f1, '¡NI UNA GOTA!', Y.gota, 196);
      const q = punto('lanza'), a = win(t, tg, f1);
      if (q && a > 0.005 && q.x > 70 && q.x < W2 - 70 && q.y > 500 && q.y < Y.gota - 230) { const s = golpe(t, tg, 0.34, 0.4), x = cl(q.x, M + 52, W2 - M - 52), y = q.y + 96; reg('sin gota', x, y, 100, 100); g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.beginPath(); g.arc(0, 0, 47, 0, 7); g.fillStyle = FONDO; g.fill(); g.strokeStyle = ROJO; g.lineWidth = 6; g.stroke(); icono('nogota', 0, AZUL, 1.15); g.restore(); } }
    // 2 · no es autoaspirante; siempre en el examen
    placa(t, T.auto - 0.12, T.otra - 0.14, 'NO ES AUTOASPIRANTE', null, ROJO);
    sello(t, T.siempre - 0.1, T.otra - 0.14, 'SIEMPRE EN EL EXAMEN', Y.sello);
    // 3 · la bomba de cebado; volumétrica
    etiqueta(t, wt(3, 'bomba', 1, T.otra + 0.2) - 0.06, T.ahora - 0.14, 'cebado', 'BOMBA DE CEBADO', ORO, { px: 72, dx: -40, dy: 330, ymin: 760, def: { x: 760, y: 1080 } });
    placa(t, T.general - 0.1, T.ahora - 0.14, 'VOLUMÉTRICA', 'generalmente', ORO);
    // 4 · entrada axial
    placa(t, T.centro - 0.12, T.giro - 0.2, 'ENTRADA AXIAL', 'por el centro', AZUL);
    // 5 · centrífuga
    etiqueta(t, T.giro - 0.08, T.sale - 0.14, 'rodete', 'RODETE', NARANJA, { px: 64, dx: -210, dy: 430, ymin: 760, def: { x: 540, y: 1000 } });
    placa(t, T.fuera - 0.12, T.sale - 0.14, 'CENTRÍFUGA', 'del centro hacia fuera', NARANJA);
    // 6 · tangencial
    placa(t, T.tangencial - 0.12, T.trampa - 0.22, 'TANGENCIAL', 'la mayoría de temarios', CIAN);
    // 7 · la trampa
    trampa(t);
    // 8 · caudal y presión: la más adecuada
    { const f8 = wt(9, 'y', 1, T.tu - 0.12) - 0.04, t8 = T.adecuada - 0.1, l = punto('lanza'), enCuadro = l && l.x > 40 && l.x < W2 - 40 && l.y > 760 && l.y < 1800;
      etiqueta(t, T.caudal - 0.1, t8 - 0.02, 'chorro', 'CAUDAL', AZUL, { px: 80, icon: 'gota', x: 270, dy: 190, ymin: 760, ymax: 1300, def: { x: 540, y: 900 } });
      etiqueta(t, T.presion - 0.1, t8 - 0.02, enCuadro ? 'lanza' : 'chorro', 'PRESIÓN', NARANJA, { px: 80, icon: 'reloj', x: 800, dy: enCuadro ? -200 : 190, ymin: 760, ymax: 1300, def: { x: 540, y: 900 } });
      placa(t, t8, f8, 'LA MÁS ADECUADA ✔', 'contra el fuego', VERDE, Y.adecuada); }   // abajo: que se vea el agua romper en la casa
    // 9 · la pregunta
    etiqueta(t, wt(9, 'manguera', 1, T.seca - 0.35) - 0.08, T.cuantas - 0.14, 'lanza', 'MANGUERA SECA', ROJO, { px: 76, icon: 'nogota', dx: 0, dy: -190, ymax: 1300, sola: true, def: { x: 700, y: 900 } });
    pregunta(t);
    // 10–11 · la venta y «mándaselo»
    venta(t);
    g.restore();
  }
  return { dibujar, Y };
}
