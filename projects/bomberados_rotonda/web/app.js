// LA PANTALLA del móvil: el MODO ESTUDIO de BOMBERADOS recreado en un lienzo (566 × 1200), con su estilo: fondo casi negro de puntos, títulos en Bebas con la palabra clave en naranja y tarjetas de borde fino. Sin barra de estado ni nombres.
// Una sola pantalla, en la que pasa todo: se enciende con la pregunta → salen las cuatro opciones → toca la B, ✗ → se corrige: la C, en verde, con su porqué («corrección al instante y justificación»). Todo es función pura de t.
//   const A = await cargaApp(S)   →   A.dibuja(x, t, k) · A.clave(t): si no cambia, el dibujo es el mismo
import { cl, mx, sm, pr, eO, bk } from './estado.js';
export const SW = 566, SH = 1200;
const NAR = '#FF7A1A', VER = '#2BE08A', ROJ = '#FF4058', TUR = '#2DD4BF', ROS = '#F0457A', VIO = '#8B7CF6', BL = '#fff', FON = '#111210', TAR = '#1c1d1a', BOR = 'rgba(255,255,255,0.17)', LET = [TUR, NAR, ROS, VIO];
const X0 = 26, XA = SW - 52, OPC = { y: 450, h: 138, g: 18 }, Q = { tit: ['ARDE BUTANO:', '¿QUÉ CLASE ES?'], op: ['Clase A', 'Clase B', 'Clase C', 'Clase D'], mala: 1, buena: 2 };
export const filaY = i => OPC.y + i * (OPC.h + OPC.g) + OPC.h / 2;                                       // el centro de cada opción, en el lienzo
export async function cargaApp(S) {
  const TB = S.TB, T = S.T, img = async n => { const i = new Image(); i.src = new URL('./movil_' + n + '.webp', import.meta.url).href; await i.decode(); return i; }, LOGO = await img('logo'), CORR = Math.max(T.corriges + 0.10, TB.mal + 0.45);
  const f = (x, px, w = 800, fam = 'Inter') => { x.font = `${w} ${px}px ${fam}`; }, W = (x, s, X, Y, px, col = BL, al = 'left', w = 800, fam = 'Inter') => { f(x, px, w, fam); x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); }, B = (x, s, X, Y, px, col = BL, al = 'left') => W(x, s, X, Y, px, col, al, 400, 'Bebas');
  const caja = (x, X, Y, w, h, r, fill, borde, lw = 2.5) => { x.beginPath(); x.roundRect(X, Y, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (borde) { x.lineWidth = lw; x.strokeStyle = borde; x.stroke(); } };
  const disco = (x, X, Y, r, fill, borde, lw = 4) => { x.beginPath(); x.arc(X, Y, r, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (borde) { x.lineWidth = lw; x.strokeStyle = borde; x.stroke(); } };
  const rico = (x, s, X, Y, px) => { f(x, px, 400, 'Bebas'); let c = X; s.split('*').forEach((q, i) => { B(x, q, c, Y, px, i % 2 ? NAR : BL); c += x.measureText(q).width; }); };
  const marca = (x, X, Y, r, bien) => { disco(x, X, Y, r, bien ? VER : ROJ); x.lineWidth = r * 0.26; x.strokeStyle = '#0c1410'; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (bien) { x.moveTo(X - r * 0.42, Y + r * 0.04); x.lineTo(X - r * 0.10, Y + r * 0.36); x.lineTo(X + r * 0.46, Y - r * 0.32); } else { const d = r * 0.34; x.moveTo(X - d, Y - d); x.lineTo(X + d, Y + d); x.moveTo(X + d, Y - d); x.lineTo(X - d, Y + d); } x.stroke(); };
  const fondo = (() => { const c = document.createElement('canvas'); c.width = c.height = 24; const y = c.getContext('2d'); y.fillStyle = FON; y.fillRect(0, 0, 24, 24); y.fillStyle = 'rgba(255,255,255,0.10)'; y.beginPath(); y.arc(12, 12, 1.5, 0, 7); y.fill(); return c; })(); let PAT = null;
  function dibuja(x, t, k = 1) {
    x.setTransform(k, 0, 0, k, 0, 0); x.globalAlpha = 1; if (t < TB.enciende || t >= TB.cambio) { x.fillStyle = '#050506'; x.fillRect(0, 0, SW, SH); return; }
    x.fillStyle = PAT || (PAT = x.createPattern(fondo, 'repeat')); x.fillRect(0, 0, SW, SH); x.fillStyle = '#191a17'; x.fillRect(0, 0, SW, 112); x.fillStyle = BOR; x.fillRect(0, 111, SW, 2); x.drawImage(LOGO, 30, 62, 330, 330 * LOGO.height / LOGO.width); x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 3; i++) x.fillRect(SW - 74, 60 + 11 * i, 40, 4);
    rico(x, 'MODO *ESTUDIO*', X0 + 4, 212, 104); caja(x, X0, 240, XA, 186, 26, TAR, NAR, 4); Q.tit.forEach((s, i) => B(x, s, X0 + 30, 322 + i * 80, 82));
    const ma = sm(TB.mal - 0.02, TB.mal + 0.10, t), bi = sm(CORR - 0.02, CORR + 0.12, t);
    Q.op.forEach((s, i) => {
      const en = bk(pr(t, TB.preg - 0.20 + 0.09 * i, 0.26), 1.3); if (en <= 0) return; const mal = i === Q.mala ? ma : 0, ok = i === Q.buena ? bi : 0, hecho = Math.max(mal, ok), cy = filaY(i), y = cy - OPC.h / 2, el = i === Q.mala ? sm(TB.mal - 0.12, TB.mal - 0.05, t) * (1 - ma) : 0, otra = hecho > 0 ? 0 : Math.max(0.35 * ma, 0.55 * bi);
      const tb = mal ? Math.exp(-(t - TB.mal) / 0.13) * Math.sin((t - TB.mal) * 52) * 17 * (t < TB.mal + 0.6 ? 1 : 0) : 0, pop = ok ? 1 + 0.05 * Math.sin(Math.PI * pr(t, CORR, 0.28)) : 1;
      x.save(); x.translate(SW / 2 + tb + 60 * (1 - en), cy); x.scale(pop, pop); x.translate(-SW / 2, -cy); x.globalAlpha = cl(1.5 * en) * (1 - otra); const a0 = x.globalAlpha; caja(x, X0, y, XA, OPC.h, 26, TAR, BOR);
      if (el > 0) { x.globalAlpha = el; caja(x, X0, y, XA, OPC.h, 26, '#3a2714', NAR, 5); x.globalAlpha = a0; } if (hecho > 0) { x.globalAlpha = hecho; caja(x, X0, y, XA, OPC.h, 26, ok ? '#0d5a39' : '#7a1426', ok ? VER : ROJ, 6); x.globalAlpha = 1; }
      const col = LET[i]; if (hecho < 0.5) { disco(x, X0 + 62, cy, 35, 'rgba(0,0,0,0.35)', col, 5); B(x, 'ABCD'[i], X0 + 62, cy + 18, 54, col, 'center'); } B(x, s.toUpperCase(), X0 + 126, cy + 30, 88); if (ok > 0) { x.globalAlpha = ok; B(x, 'GAS', SW - X0 - 26, cy + 30, 88, VER, 'right'); } x.globalAlpha = 1; if (hecho > 0) marca(x, X0 + 62, cy, 44 * bk(mx(0.5, 1, hecho), 2.6), ok > 0); x.restore();
    });
    const j = bk(pr(t, CORR + 0.10, 0.24), 1.4); if (j > 0.02) { x.save(); x.translate(SW / 2, 1122); x.scale(j, j); B(x, '¡CORREGIDA!', 0, 24, 84, VER, 'center'); x.restore(); }
    const o = pr(t, TB.mal - 0.10, 0.36); if (o > 0 && o < 1) disco(x, SW / 2 + 110, filaY(Q.mala) + 6, 34 + 90 * eO(o), null, `rgba(255,150,60,${0.95 * (1 - o)})`, 10);      // la onda del toque
    const n = 1 - sm(TB.enciende, TB.enciende + 0.24, t); if (n > 0) { x.fillStyle = `rgba(5,5,6,${n})`; x.fillRect(0, 0, SW, SH); }
  }
  const clave = t => (t < TB.enciende || t >= TB.cambio ? 'negro' : t > CORR + 0.5 ? 'fin' : t.toFixed(4));
  return { dibuja, clave, CORR };
}
