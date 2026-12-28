// LAS PANTALLAS del móvil: la app BOMBERADOS recreada en un lienzo (566 × 1200, la proporción de la pantalla de SIT.MOVIL), con su estilo de verdad: fondo casi negro de puntos, títulos en Bebas con la palabra clave en naranja, tarjetas de borde fino
// y, de las grabaciones reales, tres recortes: el logotipo (movil_logo), la ruleta del temario (movil_ruleta) y su centro (movil_centro). Sin barra de estado, sin nombres. Todo es función pura de t; los tiempos, de S (estado.js).
//   const A = await cargaApp(S)   →   A.dibuja(x, t) pinta el lienzo (k: escala) · A.clave(t): si no cambia, el dibujo es el mismo y no hace falta volver a pintarlo · A.opcion('A'…'D') → [x, y] del centro de esa opción
import { cl, mx, sm, pr, eO, bk } from './estado.js';
export const SW = 566, SH = 1200;
const NAR = '#FF7A1A', ORO = '#FFC83D', VER = '#2BE08A', ROJ = '#FF4058', TUR = '#2DD4BF', ROS = '#F0457A', VIO = '#8B7CF6', AZU = '#4E9BFF', BL = '#fff', GR = 'rgba(255,255,255,0.62)', FON = '#111210', TAR = '#1c1d1a', BOR = 'rgba(255,255,255,0.17)', LET = [TUR, NAR, ROS, VIO];
const X0 = 26, XA = SW - 52, OPC = { y: 476, h: 136, g: 20 };                                      // las cuatro opciones: x, ancho, primera fila, alto y hueco
const PREG = {
  solo: { tit: ['Arde butano.', '¿De qué clase es?'], op: ['Clase A', 'Clase B', 'Clase C', 'Clase D'], buena: 2 },
  preg2: { tema: 'MATERIAL', tit: ['El pavo real,', '¿cuántos grados', 'abre?'], op: ['90º', '180º', '360º', '45º'], buena: 1, px: 84 },
};
export const enciendeEn = TB => TB.enciendeMovil + 0.26;                                          // TB.enciendeMovil es cuando el aparato entra en el cuadro; se enciende un instante después, ya a la vista
export async function cargaApp(S) {
  const TB = S.TB, img = async n => { const i = new Image(); i.src = new URL('./movil_' + n + '.webp', import.meta.url).href; await i.decode(); return i; }, [LOGO, RUL, CEN, EB0] = await Promise.all(['logo', 'ruleta', 'centro', 'letra'].map(img));
  const EB = document.createElement('canvas'); { EB.width = EB0.width; EB.height = EB0.height; const y = EB.getContext('2d'), q = y.createLinearGradient(0, 0, EB.width, 0); y.drawImage(EB0, 0, 0); q.addColorStop(0, '#E8780E'); q.addColorStop(1, '#C01420'); y.globalCompositeOperation = 'source-in'; y.fillStyle = q; y.fillRect(0, 0, EB.width, EB.height); }
  // ---------------------------------------------------------------- las piezas del estilo
  const f = (x, px, w = 800, fam = 'Inter') => { x.font = `${w} ${px}px ${fam}`; }, T = (x, s, X, Y, px, col = BL, al = 'left', w = 800, fam = 'Inter') => { f(x, px, w, fam); x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); }, B = (x, s, X, Y, px, col = BL, al = 'left') => T(x, s, X, Y, px, col, al, 400, 'Bebas');
  const caja = (x, X, Y, w, h, r, fill, borde, lw = 2.5) => { x.beginPath(); x.roundRect(X, Y, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (borde) { x.lineWidth = lw; x.strokeStyle = borde; x.stroke(); } };
  const disco = (x, X, Y, r, fill, borde, lw = 4) => { x.beginPath(); x.arc(X, Y, r, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (borde) { x.lineWidth = lw; x.strokeStyle = borde; x.stroke(); } };
  const rico = (x, s, X, Y, px, al = 'left') => { const p = s.split('*'); f(x, px, 400, 'Bebas'); let w = p.reduce((a, q) => a + x.measureText(q).width, 0), c = al === 'center' ? X - w / 2 : X; p.forEach((q, i) => { B(x, q, c, Y, px, i % 2 ? NAR : BL); c += x.measureText(q).width; }); };
  const marca = (x, X, Y, r, bien) => { disco(x, X, Y, r, bien ? VER : ROJ); x.lineWidth = r * 0.26; x.strokeStyle = '#0c1410'; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (bien) { x.moveTo(X - r * 0.42, Y + r * 0.04); x.lineTo(X - r * 0.10, Y + r * 0.36); x.lineTo(X + r * 0.46, Y - r * 0.32); } else { const d = r * 0.34; x.moveTo(X - d, Y - d); x.lineTo(X + d, Y + d); x.moveTo(X + d, Y - d); x.lineTo(X - d, Y + d); } x.stroke(); };
  const avatar = (x, X, Y, r, col) => { x.save(); disco(x, X, Y, r, '#26272a'); x.beginPath(); x.arc(X, Y, r - 2, 0, 7); x.clip(); x.fillStyle = col; x.beginPath(); x.arc(X, Y - r * 0.18, r * 0.36, 0, 7); x.fill(); x.beginPath(); x.ellipse(X, Y + r * 0.86, r * 0.66, r * 0.58, 0, 0, 7); x.fill(); x.restore(); disco(x, X, Y, r - 2, null, col, 5); };
  const fondo = (() => { const c = document.createElement('canvas'); c.width = c.height = 24; const y = c.getContext('2d'); y.fillStyle = FON; y.fillRect(0, 0, 24, 24); y.fillStyle = 'rgba(255,255,255,0.10)'; y.beginPath(); y.arc(12, 12, 1.5, 0, 7); y.fill(); return c; })(); let PAT = null;
  const base = (x, cab = true) => { x.fillStyle = PAT || (PAT = x.createPattern(fondo, 'repeat')); x.fillRect(0, 0, SW, SH); if (!cab) return; x.fillStyle = '#191a17'; x.fillRect(0, 0, SW, 112); x.fillStyle = BOR; x.fillRect(0, 111, SW, 2); x.drawImage(LOGO, 30, 62, 330, 330 * LOGO.height / LOGO.width); x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 3; i++) x.fillRect(SW - 74, 60 + 11 * i, 40, 4); };
  // el dedo: un aro blanco que llega, aprieta en t0 y se va, con su onda naranja
  const dedo = (x, X, Y, t, t0) => {
    const l = eO(pr(t, t0 - 0.30, 0.26)), v = 1 - sm(t0 + 0.16, t0 + 0.36, t), a = sm(t0 - 0.30, t0 - 0.20, t) * v; if (a <= 0) return; const ap = sm(t0 - 0.05, t0, t) * (1 - sm(t0 + 0.04, t0 + 0.16, t)), o = pr(t, t0, 0.34), px = X + 110 * (1 - l), py = Y + 230 * (1 - l);
    if (o > 0 && o < 1) disco(x, X, Y, 34 + 74 * eO(o), null, `rgba(255,150,60,${0.95 * (1 - o)})`, 9);
    x.save(); x.globalAlpha = a; x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 16; x.shadowOffsetY = 6; disco(x, px, py, 40 - 8 * ap, `rgba(255,255,255,${0.30 + 0.35 * ap})`); x.restore(); x.save(); x.globalAlpha = a; disco(x, px, py, 40 - 8 * ap, null, BL, 6); x.restore();
  };
  // las cuatro opciones de una pregunta. o: { toca: [t0, i], bien: t (se enciende la buena), mal: t }. Con Q.px (respuestas cortas), el texto y la marca van más grandes: el fallo se ve medio segundo
  const filaY = i => OPC.y + i * (OPC.h + OPC.g);
  const opciones = (x, t, Q, o) => Q.op.forEach((s, i) => {
    const y = filaY(i), toc = o.toca && i === o.toca[1], bi = i === Q.buena ? sm(o.bien - 0.02, o.bien + (Q.px ? 0.05 : 0.12), t) : 0, ma = toc && o.mal !== undefined ? sm(o.mal - 0.02, o.mal + 0.10, t) : 0, el = toc ? sm(o.toca[0] - 0.02, o.toca[0] + 0.08, t) * (1 - Math.max(bi, ma)) : 0, hecho = Math.max(bi, ma), otra = !hecho ? sm(o.bien, o.bien + 0.2, t) : 0;
    const tb = ma ? Math.exp(-(t - o.mal) / 0.13) * Math.sin((t - o.mal) * 52) * 17 * (t < o.mal + 0.6 ? 1 : 0) : 0, pop = i === Q.buena && t > o.bien ? 1 + (Q.px ? 0.075 : 0.045) * Math.sin(Math.PI * pr(t, o.bien, 0.26)) : 1, cy = y + OPC.h / 2;
    x.save(); x.translate(SW / 2 + tb, cy); x.scale(pop, pop); x.translate(-SW / 2, -cy); x.globalAlpha = 1 - 0.5 * otra;
    caja(x, X0, y, XA, OPC.h, 26, TAR, BOR); if (el > 0) { x.globalAlpha = el; caja(x, X0, y, XA, OPC.h, 26, '#3a2714', NAR, 5); x.globalAlpha = 1 - 0.5 * otra; }
    if (hecho > 0) { x.globalAlpha = hecho; caja(x, X0, y, XA, OPC.h, 26, Q.px ? (bi ? '#0f8a52' : '#b3142f') : bi ? '#0d5a39' : '#7a1426', bi ? VER : ROJ, Q.px ? 9 : 6); x.globalAlpha = 1; }
    const col = LET[i]; if (hecho < 0.5) { disco(x, X0 + 62, cy, 33, 'rgba(0,0,0,0.35)', col, 5); B(x, 'ABCD'[i], X0 + 62, cy + 17, 50, col, 'center'); } T(x, s, X0 + (Q.px ? 146 : 122), cy + (Q.px || 50) * 0.36, Q.px || 50);
    if (hecho > 0) marca(x, X0 + (Q.px ? 72 : 62), cy, (Q.px ? 58 : 42) * bk(mx(0.5, 1, hecho), 2.6), bi > 0); x.restore();      // como en la app: el ✓ o la ✗, en el círculo de la letra (así la derecha de la fila queda libre)
  });
  const enunciado = (x, Q, y, h, y0, px, al) => { caja(x, X0, y, XA, h, 26, TAR, BOR); Q.tit.forEach((s, i) => T(x, s, X0 + 30, y0 + i * al, px)); };
  // ---------------------------------------------------------------- las pantallas: [pintar(x, t), tramos en los que algo se mueve]
  const dSolo = TB.duelo - TB.solo, tSolo = TB.solo + 0.55 * dSolo, bSolo = tSolo + 0.08, tEmp = TB.solo - 0.13, dDue = TB.batalla - TB.duelo, gira = 0.48 * dDue, para = TB.duelo + gira, dBat = TB.preg - TB.batalla, ENC = enciendeEn(TB), tRiv = Math.min(TB.llegaRival + 0.10, TB.batalla - 0.30);
  const P = {
    negro: [x => { x.fillStyle = '#050506'; x.fillRect(0, 0, SW, SH); }, []],
    inicio: [(x, t) => {
      base(x, false); const k = pr(t, ENC, 0.36), e = 0.55 + 0.45 * bk(k, 1.4), r = x.createRadialGradient(SW / 2, 350, 20, SW / 2, 350, 470); r.addColorStop(0, 'rgba(255,110,20,0.50)'); r.addColorStop(1, 'rgba(255,110,20,0)'); x.fillStyle = r; x.fillRect(0, 0, SW, 860);
      x.save(); x.translate(SW / 2, 350); x.scale(e, e); { const q = x.createLinearGradient(0, -150, 0, 150); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#dfe2e6'); x.save(); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 34; x.shadowOffsetY = 12; disco(x, 0, 0, 150, q); x.restore(); x.drawImage(EB, -100, -100 * EB.height / EB.width, 200, 200 * EB.height / EB.width); } x.restore(); x.drawImage(LOGO, 24, 580, SW - 48, (SW - 48) * LOGO.height / LOGO.width); rico(x, 'TU *OPOSICIÓN* A BOMBERO', SW / 2, 706, 60, 'center');
      const la = 1 + 0.025 * Math.sin((t - ENC) * 2 * Math.PI * 1.6) * (1 - sm(tEmp - 0.1, tEmp, t)) - 0.05 * sm(tEmp - 0.05, tEmp, t); x.save(); x.translate(SW / 2, 890); x.scale(la, la); const q = x.createLinearGradient(-230, 0, 230, 0); q.addColorStop(0, '#FF8A1E'); q.addColorStop(1, '#F2401C'); caja(x, -236, -78, 472, 156, 34, q, 'rgba(255,255,255,0.35)', 3); B(x, 'EMPEZAR', 0, 40, 116, BL, 'center'); x.restore();
      dedo(x, SW / 2 + 150, 925, t, tEmp); const n = 1 - sm(ENC, ENC + 0.14, t), z = sm(ENC, ENC + 0.10, t) * (1 - sm(ENC + 0.12, ENC + 0.44, t)); if (z > 0) { const q = x.createRadialGradient(SW / 2, 350, 30, SW / 2, 350, 900); q.addColorStop(0, `rgba(255,238,214,${0.9 * z})`); q.addColorStop(1, `rgba(255,140,50,${0.42 * z})`); x.fillStyle = q; x.fillRect(0, 0, SW, SH); } if (n > 0) { x.fillStyle = `rgba(5,5,6,${n})`; x.fillRect(0, 0, SW, SH); }      // al encenderse, un fogonazo de luz cálida que se apaga y deja la portada
    }, [[ENC, TB.solo + 0.4]]],
    solo: [(x, t) => {
      base(x); rico(x, 'MODO *ESTUDIO*', X0 + 4, 214, 104); avatar(x, X0 + 38, 274, 34, NAR); T(x, 'Tú solo, a tu ritmo', X0 + 88, 288, 39, 'rgba(255,255,255,0.88)', 'left', 700); enunciado(x, PREG.solo, 326, 134, 384, 45, 54);
      opciones(x, t, PREG.solo, { toca: [tSolo, 2], bien: bSolo }); dedo(x, 446, filaY(2) + OPC.h / 2 + 8, t, tSolo); const c = bk(pr(t, bSolo + 0.02, 0.2)); if (c > 0.02) { x.save(); x.translate(SW / 2, 1137); x.scale(c, c); B(x, '¡CORRECTO!', 0, 24, 66, VER, 'center'); x.restore(); }
    }, [[TB.solo, TB.duelo + 0.4]]],
    duelo: [(x, t) => {
      base(x); rico(x, '1 *VS* 1', SW / 2, 232, 132, 'center'); const j = (X, col, n, k, p, g = 1) => { if (k <= 0) return; x.save(); x.translate(X + 125, 326); x.scale(k, k); caja(x, -125, -72, 250, 144, 26, TAR, col, 4); avatar(x, -76, 0, 37, col); B(x, n, -26, -14, 46, col); B(x, String(p), -12, 52 + 37 * (g - 1) * 0.6, 74 * g, g > 1.01 ? col : BL, 'center'); T(x, 'puntos', 14, 48, 26, GR, 'left', 600); x.restore(); };
      j(X0, NAR, 'TÚ', 1, 2); j(SW - X0 - 250, AZU, 'RIVAL', bk(pr(t, TB.duelo + 0.13, 0.24)), t < tRiv ? 2 : 3, 1 + 0.15 * Math.sin(Math.PI * pr(t, tRiv, 0.20)));      // planta la bota y se te adelanta: de 2 a 3
      const u = pr(t, TB.duelo - 0.05, gira + 0.05), a = 22.5 - 1000 * Math.pow(1 - u, 2.4), R = 244, cy = 678, ya = sm(para - 0.02, para + 0.12, t), g = 1 + 0.03 * Math.sin(Math.PI * pr(t, para, 0.24));
      x.save(); x.translate(SW / 2, cy); x.scale(g, g); x.save(); x.rotate(a * Math.PI / 180); x.drawImage(RUL, -R, -R, 2 * R, 2 * R); x.restore(); if (ya > 0) { x.fillStyle = `rgba(8,8,8,${0.40 * ya})`; x.beginPath(); x.arc(0, 0, R - 9, -Math.PI * 0.375, Math.PI * 1.375); x.arc(0, 0, 0, 0, 0); x.closePath(); x.fill(); x.lineWidth = 7; x.strokeStyle = `rgba(255,255,255,${ya})`; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R - 9, -Math.PI * 0.625, -Math.PI * 0.375); x.closePath(); x.stroke(); } x.drawImage(CEN, -84, -119, 168, 202.3); x.restore();
      const s = Math.max(0, t - para), n = Math.max(0, Math.round(60 - s)), cY = 1046; caja(x, X0, 952, XA, 188, 30, ya > 0.5 ? '#2a1c10' : TAR, ya > 0.5 ? NAR : BOR, ya > 0.5 ? 4 : 2.5); x.lineCap = 'round'; disco(x, 124, cY, 66, null, 'rgba(255,255,255,0.14)', 12); x.beginPath(); x.arc(124, cY, 66, -Math.PI / 2 + 2 * Math.PI * Math.min(0.999, s / 60), Math.PI * 1.5); x.lineWidth = 12; x.strokeStyle = ya > 0.5 ? NAR : GR; x.stroke(); B(x, String(n), 124, cY + 26, 76, BL, 'center');
      if (ya > 0.5) { B(x, 'TEMA: IPCI', 216, cY - 6, 70); T(x, '60 s por pregunta', 218, cY + 42, 33, 'rgba(255,255,255,0.85)', 'left', 700); } else { B(x, 'GIRANDO…', 216, cY + 6, 74, GR); T(x, '60 segundos', 218, cY + 48, 34, GR, 'left', 700); }
    }, [[TB.duelo, TB.batalla + 0.4]]],
    batalla: [(x, t) => {
      base(x); rico(x, 'BATTLE *ROYALE*', SW / 2, 216, 105, 'center'); const nj = S.jugadores(t), tj = nj > 2 ? TB.batalla + 0.20 + (nj - 3) * 0.13 : -1e3, gj = 1 + 0.18 * Math.sin(Math.PI * pr(t, tj, 0.13)); caja(x, X0, 240, 268, 58, 29, 'rgba(255,122,26,0.18)', NAR, 3); B(x, String(nj), X0 + 38, 286 + 9 * (gj - 1), 54 * gj, NAR, 'center'); B(x, 'JUGADORES', X0 + 64, 286, 49); B(x, 'ACIERTOS', SW - X0 - 6, 286, 42, GR, 'right');
      const COL = [NAR, AZU, TUR, ROS, VIO, ORO], FIN = [8.6, 7.4, 6.4, 5.5, 4.6, 3.7], INI = [1.2, 2.6, 0.2, 0.2, 0.1, 0.1], h = 130, g = 12, pasa = sm(0.54, 0.70, pr(t, TB.batalla + 0.12, TB.preg + 0.08 - TB.batalla));      // TÚ empieza segundo y, con «cinco», adelanta al RIVAL 1
      for (const i of [1, 2, 3, 4, 5, 0]) { const y = 316 + (i === 0 ? 1 - pasa : i === 1 ? pasa : i) * (h + g), cy = y + h / 2, en = i < 2 ? TB.batalla - 1 : TB.batalla + 0.20 + (i - 2) * 0.13, k = i < nj ? bk(pr(t, en - 0.001, 0.22), 1.2) : 0; if (k < 1) caja(x, X0, y, XA, h, 26, null, 'rgba(255,255,255,0.10)', 2); if (k <= 0) continue;
        const v = mx(INI[i], FIN[i], pr(t, Math.max(en, TB.batalla + 0.12), TB.preg + 0.2 - Math.max(en, TB.batalla + 0.12))), yo = !i, c = COL[i]; x.save(); x.translate(SW / 2, cy); x.globalAlpha = cl(1.6 * k); x.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); x.translate(-SW / 2, -cy); caja(x, X0, y, XA, h, 26, yo ? '#3b2410' : TAR, yo ? NAR : BOR, yo ? 5 : 2.5); avatar(x, X0 + 60, cy, 42, c); B(x, yo ? 'TÚ' : 'RIVAL ' + i, X0 + 120, cy + (yo ? 0 : -4), yo ? 60 : 54, yo ? NAR : BL);
        caja(x, X0 + 120, cy + 18, 280, 24, 12, 'rgba(255,255,255,0.14)'); caja(x, X0 + 120, cy + 18, Math.max(24, 28 * v), 24, 12, c); const s = v - Math.floor(v); B(x, String(Math.floor(v)), SW - X0 - 50, cy + 32, 92 * (1 + 0.16 * (1 - sm(0, 0.25, s)) * (v > INI[i] + 0.05 ? 1 : 0)), yo ? NAR : BL, 'center'); x.restore(); }
    }, [[TB.batalla, TB.preg + 0.4]]],
    preg2: [(x, t) => pregunta(x, t, PREG.preg2, { toca: [TB.toque, 2], mal: TB.mal, bien: TB.buena }), [[TB.preg, TB.buena + 0.7]]],
  };
  function pregunta(x, t, Q, o) {
    base(x); caja(x, X0, 134, XA, 312, 26, TAR, BOR); f(x, 40, 400, 'Bebas'); const w = x.measureText(Q.tema).width; caja(x, X0 + 28, 156, w + 40, 54, 27, 'rgba(255,122,26,0.18)', NAR, 3); B(x, Q.tema, X0 + 48, 197, 40, '#FFA25C'); Q.tit.forEach((s, i) => T(x, s, X0 + 28, 272 + i * 64, 52));
    opciones(x, t, Q, o); const [tt, i] = o.toca; dedo(x, Q.px ? 470 : 446, filaY(i) + OPC.h / 2 + 8, t, tt); const m = o.mal, c = bk(pr(t, (m ?? o.bien) + 0.03, 0.22)); if (c > 0.02) { x.save(); x.translate(SW / 2, 1141); x.scale(c, c); B(x, m ? 'INCORRECTO' : '¡CORRECTO!', 0, 24, 72, m ? ROJ : VER, 'center'); x.restore(); }
  }
  const ap = t => (t >= TB.cambio || t < TB.enciendeMovil ? { a: 'negro', b: 'negro', k: 1 } : S.app(t));      // de «cambio» en adelante el aparato vuelve a estar apagado, como al principio
  function dibuja(x, t, k = 1) {
    const q = ap(t), pon = (n, dx) => { x.setTransform(k, 0, 0, k, dx * k, 0); x.globalAlpha = 1; x.save(); x.beginPath(); x.rect(0, 0, SW, SH); x.clip(); P[n][0](x, t); x.restore(); };
    if (q.k >= 1 || q.b === 'inicio' || q.b === 'negro') pon(q.b, 0); else { pon(q.a, -SW * q.k); pon(q.b, SW * (1 - q.k)); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = 'rgba(0,0,0,0.8)'; x.fillRect(SW * (1 - q.k) - 2, 0, 4, SH); }      // la nueva empuja a la anterior
  }
  const clave = t => { const q = ap(t), M = P[q.b][1]; for (let i = 0; i < M.length; i++) { if (t < M[i][0]) return q.b + i; if (t <= M[i][1]) return q.b + ':' + t.toFixed(4); } return q.b + M.length; };
  return { dibuja, clave, opcion: l => [SW / 2, filaY('ABCD'.indexOf(l)) + OPC.h / 2] };
}
