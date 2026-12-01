// ---------------------------------------------------------------- «Lotería de Navidad»: EL DÉCIMO (y todo lo que está hecho de décimos)
// Diseño PROPIO (ni el logotipo ni el décimo de Loterías): papel crema con guilloches marrón-oro, el número muy grande, «SORTEO EXTRAORDINARIO DE
// NAVIDAD», la fecha, «20 EUROS», una ilustración navideña en línea de oro (estrella, ramas de pino, bolas, lazo) y el borde izquierdo dentado
// (arrancado por la perforación). Medida real 15 × 7,5 cm; papel fino algo curvado, con su reverso. Todo se pone en ticketsAt(t, s):
//   · s.hero: el protagonista (se mueve, se curva y se deshace desde los bordes en polvo de oro, que puede ir hacia las monedas: dustTo)
//   · s.mountain: la duna de décimos (3 m, instancias) delante del telón · s.snow: décimos que caen como nieve · s.dim: se apaga · s.gold: destellos
//   · s.copies: el mismo número una y otra vez (2.050 copias) en una fila que se pierde en lo oscuro
//   · s.grid: la cuadrícula de 100 · s.dead: 85 se apagan y se arrugan · s.win: 10 de plata (reintegro) y 5 de oro
const TK = { W: 0.15, H: 0.075, NUM: '07421', NA: 16, NM: 9500, NS: 520, NC: 2050, ND: 1600, NG: 150 };
// la montaña: picos [x, z, radio x, radio z, alto] unidos con un máximo suave: la duna grande (3 m, cima en x 0, z −2,3), dos dunas a los lados
// (1,7 y 2 m) y dos lomas delante. Ocupa x ≈ −4 … 4,2 y z ≈ −4,5 … 0,1 (el telón está en z = −5,2)
const TK_PK = [[0, -2.3, 2.4, 2.15, 3.0], [-2.3, -2.6, 1.75, 1.55, 1.7], [2.35, -2.9, 1.8, 1.6, 2.0], [-1.0, -0.75, 1.25, 0.85, 0.65], [1.45, -0.95, 1.05, 0.75, 0.48]];
let TK_SERIF = 'Inter', TK_NUMF = 'Inter';           // letras del décimo (cambian a Cormorant y Anton si cargan)

// ---------------------------------------------------------------- la impresión (lienzos de 2048 × 1024; más pequeños con g.scale)
// lienzo en memoria (CPU): con SwiftShader se dibuja y se lee mucho más rápido que un lienzo «de GPU»
function tkCv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
function tkFonts() { const F = '../../../engine/fonts/', L = [['TkSerif', 'CormorantGaramond-500-normal.ttf', '500', 'normal'], ['TkSerif', 'CormorantGaramond-300-italic.ttf', '300', 'italic'], ['TkNum', 'Anton-Regular.woff', '400', 'normal']];
  return Promise.all(L.map(([n, f, w, st]) => new FontFace(n, `url(${F}${f})`, { weight: w, style: st }).load().then(x => (document.fonts.add(x), true)).catch(() => false)))
    .then(ok => { if (ok[0]) TK_SERIF = 'TkSerif'; if (ok[2]) TK_NUMF = 'TkNum'; }); }
// texto que cabe en maxW (si no, se encoge)
function tkTxt(g, s, x, y, px, { font = TK_SERIF, weight = 500, style = '', ls = 0, maxW = 0, align = 'center', col } = {}) {
  if (col) g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic';
  const set = p => { g.font = `${style} ${weight} ${p}px ${font}`; if ('letterSpacing' in g) g.letterSpacing = `${ls * p / px}px`; };
  set(px); if (maxW) { const w = g.measureText(s).width; if (w > maxW) set(px * maxW / w); } g.fillText(s, x, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
// papel: crema con manchas suaves y fibras (tone 1: el reverso, algo más claro)
function tkPaper(g, R, tone = 0) { const w = 2048, h = 1024, gr = g.createLinearGradient(0, 0, w * 0.35, h);
  gr.addColorStop(0, tone ? '#f6efdf' : '#f4e9d0'); gr.addColorStop(1, tone ? '#eee4cc' : '#eadcbc'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = 80 + R() * 280, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, R() < 0.5 ? 'rgba(165,125,60,0.06)' : 'rgba(255,252,240,0.08)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const x = R() * w, y = R() * h, a = R() * Math.PI, l = 5 + R() * 18; g.strokeStyle = R() < 0.55 ? 'rgba(130,95,50,0.07)' : 'rgba(255,255,250,0.16)'; g.lineWidth = 0.8 + R() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.5, y + Math.sin(a + 0.5) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
// cantos algo más oscuros (el papel amarillea y se ensucia por el borde)
function tkEdges(g) { const w = 2048, h = 1024, e = 26;
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, e, 0, 0, 0, e, h], [w, 0, w - e, 0, w - e, 0, e, h], [0, 0, 0, e, 0, 0, w, e], [0, h, 0, h - e, 0, h - e, w, e]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(120,82,38,0.32)'); gr.addColorStop(1, 'rgba(120,82,38,0)'); g.fillStyle = gr; g.fillRect(rx, ry, rw, rh); } }
// líneas de seguridad: ondas finas que se cruzan (moaré) y una roseta (guilloche) detrás del número
function tkWaves(g, x0, y0, x1, y1, n, col, lw, f = 1) { g.strokeStyle = col; g.lineWidth = lw;
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 0.5 * k) / n; g.beginPath();
    for (let x = x0; x <= x1; x += 8) { const yy = y + 9 * f * Math.sin(x * 0.011 + i * 0.42 + k * 2.1) * Math.sin(x * 0.0023 + 0.8 + k) + 4 * f * Math.sin(x * 0.037 + i * 1.1 + k); x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); } }
function tkRosette(g, cx, cy, rx, ry, col, lw, n = 28) { g.strokeStyle = col; g.lineWidth = lw;
  for (let j = 0; j < n; j++) { g.beginPath(); const s = 1 - j * 0.011;
    for (let i = 0; i <= 900; i++) { const a = i / 900 * Math.PI * 2, m = 1 + 0.055 * Math.sin(18 * a + j * 0.35) + 0.03 * Math.sin(7 * a - j * 0.5);
      const x = cx + Math.cos(a) * rx * s * m, y = cy + Math.sin(a) * ry * s * m; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
function tkStarP(g, x, y, r1, r2, n, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
// rama de pino: curva con agujas a los dos lados, inclinadas hacia la punta
function tkBranch(g, a, b, c, L, lw) { const P = u => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1]];
  g.lineWidth = lw * 1.9; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); g.lineWidth = lw;
  const N = 42; for (let i = 3; i <= N; i++) { const u = i / N, p = P(u), q = P(Math.min(1, u + 0.01)), an = Math.atan2(q[1] - p[1], q[0] - p[0]), l = L * (0.5 + 0.5 * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.8));
    for (const sd of [-1, 1]) { const a2 = an + sd * 0.92, e = [p[0] + Math.cos(a2) * l, p[1] + Math.sin(a2) * l], m = [p[0] + Math.cos(an + sd * 0.62) * l * 0.55, p[1] + Math.sin(an + sd * 0.62) * l * 0.55];
      g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(...m, ...e); g.stroke(); } }
  return P; }
// bola de Navidad colgada (hilo, argolla, capuchón, franjas y brillo)
function tkBauble(g, x, y, r, top, lw, fill) { g.lineWidth = lw; g.beginPath(); g.moveTo(x, top); g.lineTo(x, y - r - 28); g.stroke();
  g.beginPath(); g.arc(x, y - r - 21, 7, 0, 7); g.stroke(); g.beginPath(); g.rect(x - r * 0.24, y - r - 14, r * 0.48, 17); g.fillStyle = fill; g.fill(); g.stroke();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
  for (const k of [-0.3, 0.24]) { g.beginPath(); g.ellipse(x, y + k * r, r * Math.sqrt(1 - k * k), r * 0.15, 0, 0, Math.PI); g.stroke(); }
  g.beginPath(); for (let i = 0; i <= 10; i++) { const th = Math.PI - i / 10 * Math.PI, yy = y - 0.03 * r + Math.sin(th) * r * 0.15 + (i % 2 ? 0.1 : -0.1) * r; g.lineTo(x + Math.cos(th) * r * 0.97, yy); } g.stroke();
  g.lineWidth = lw * 1.7; g.beginPath(); g.arc(x - r * 0.08, y - r * 0.06, r * 0.66, Math.PI * 1.08, Math.PI * 1.42); g.stroke(); }
function tkBow(g, x, y, s, lw) { g.lineWidth = lw;
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + sd * 74 * s, y - 64 * s, x + sd * 100 * s, y + 30 * s, x, y); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sd * 30 * s, y + 52 * s, x + sd * 58 * s, y + 98 * s); g.lineTo(x + sd * 40 * s, y + 92 * s); g.quadraticCurveTo(x + sd * 20 * s, y + 50 * s, x, y); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(x, y, 14 * s, 12 * s, 0, 0, 7); g.fill(); g.stroke(); }
// la ilustración (tercio izquierdo): estrella con rayos, dos ramas de pino cruzadas, tres bolas, un lazo y destellos. col: trazo; fill: relleno suave
function tkXmas(g, col, fill) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.fillStyle = fill;
  const sx = 370, sy = 318;
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r1 = i % 4 === 0 ? 212 : i % 2 ? 158 : 182; g.lineWidth = i % 4 === 0 ? 3.4 : 1.9; g.beginPath(); g.moveTo(sx + Math.cos(a) * 126, sy + Math.sin(a) * 126); g.lineTo(sx + Math.cos(a) * r1, sy + Math.sin(a) * r1); g.stroke(); }
  tkStarP(g, sx, sy, 112, 40, 8); g.fill(); g.lineWidth = 5.5; g.stroke(); tkStarP(g, sx, sy, 64, 25, 8); g.lineWidth = 3; g.stroke();
  g.beginPath(); g.arc(sx, sy, 15, 0, 7); g.fill(); g.stroke();
  const A = tkBranch(g, [112, 935], [250, 705], [612, 566], 44, 3.2), B = tkBranch(g, [628, 935], [482, 700], [122, 596], 44, 3.2);
  tkBranch(g, [370, 770], [330, 660], [255, 600], 30, 2.6);
  const a = A(0.84), b = B(0.84); g.fillStyle = fill;
  tkBauble(g, a[0], a[1] + 112, 50, a[1], 3.4, fill); tkBauble(g, b[0], b[1] + 124, 58, b[1], 3.4, fill); tkBauble(g, 370, 866, 40, 760, 3, fill);
  g.fillStyle = fill; tkBow(g, 370, 748, 1, 3.2);
  for (const [x, y, r] of [[148, 150, 22], [598, 168, 26], [150, 470, 16], [596, 430, 18], [510, 116, 12], [232, 112, 10], [600, 300, 10]]) { tkStarP(g, x, y, r, r * 0.28, 4, 0); g.fill(); g.lineWidth = 2; g.stroke(); }
  g.restore(); }
// código de barras (anchos al azar, deterministas)
function tkBars(g, x, y, w, h, R, col) { g.fillStyle = col; let xx = x; while (xx < x + w - 6) { const bw = 2 + Math.floor(R() * 4) * 2.2; if (R() < 0.62) g.fillRect(xx, y, bw, h); xx += bw + 2 + Math.floor(R() * 3) * 2; } }
// la cara (sin el número): papel, ondas, marco con microtexto, la ilustración, los textos, la cartela del número y «20 EUROS»
function tkFrontBase(g, R, goldMask = false) { const w = 2048, h = 1024, ink = '#4a2c14', gold = goldMask ? '#ffffff' : '#a67a2c', goldF = goldMask ? 'rgba(255,255,255,0.55)' : 'rgba(205,160,72,0.24)';
  if (goldMask) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
  else { tkPaper(g, R); tkWaves(g, 40, 40, w - 40, h - 40, 34, 'rgba(160,118,52,0.15)', 1.5); }
  g.strokeStyle = gold; g.lineWidth = 7; g.strokeRect(58, 52, w - 110, h - 104); g.lineWidth = 2.2; g.strokeRect(78, 72, w - 150, h - 144);
  for (const [x, y] of [[58, 52], [w - 52, 52], [58, h - 52], [w - 52, h - 52]]) { tkStarP(g, x, y, 22, 8, 4, 0); g.fillStyle = gold; g.fill(); }
  g.lineWidth = 3; g.beginPath(); g.moveTo(684, 92); g.lineTo(684, h - 92); g.moveTo(694, 92); g.lineTo(694, h - 92); g.stroke();
  for (const y of [170, h / 2, h - 170]) { g.beginPath(); g.moveTo(689, y - 16); g.lineTo(701, y); g.lineTo(689, y + 16); g.lineTo(677, y); g.closePath(); g.fillStyle = gold; g.fill(); }
  tkXmas(g, gold, goldF);
  // regla con un rombo (bajo la fecha) y el marco de la cartela del número
  g.strokeStyle = gold; g.lineWidth = 2.5; g.beginPath(); g.moveTo(985, 268); g.lineTo(1315, 268); g.moveTo(1375, 268); g.lineTo(1705, 268); g.stroke();
  g.beginPath(); g.moveTo(1345, 254); g.lineTo(1361, 268); g.lineTo(1345, 282); g.lineTo(1329, 268); g.closePath(); g.fillStyle = gold; g.fill();
  if (!goldMask) { g.fillStyle = 'rgba(255,251,238,0.5)'; rr(g, 770, 296, 1150, 404, 34); g.fill(); tkRosette(g, 1345, 498, 545, 192, 'rgba(168,122,48,0.26)', 1.5); }
  g.strokeStyle = gold; g.lineWidth = 3.5; rr(g, 770, 296, 1150, 404, 34); g.stroke(); g.lineWidth = 1.5; rr(g, 784, 310, 1122, 376, 26); g.stroke();
  if (goldMask) return;
  // microtexto por dentro del marco (seguridad)
  g.fillStyle = 'rgba(120,86,40,0.75)'; g.font = `500 15px ${TK_SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const mt = 'SORTEO DE NAVIDAD · 2026 · '.repeat(40);
  g.save(); g.beginPath(); g.rect(96, 80, w - 190, h - 160); g.clip(); g.fillText(mt, 96, 87); g.fillText(mt, 96, h - 87); g.restore();
  tkTxt(g, 'SORTEO EXTRAORDINARIO DE NAVIDAD', 1345, 168, 66, { ls: 7, maxW: 1210, col: ink });
  tkTxt(g, '22 DE DICIEMBRE DE 2026', 1345, 234, 46, { ls: 6, maxW: 900, col: '#6a4826' });
  tkTxt(g, '1.ª SERIE · 1.ª FRACCIÓN', 776, 790, 46, { align: 'left', ls: 3, maxW: 640, col: ink });
  tkBars(g, 778, 820, 420, 70, rng(77), 'rgba(52,32,16,0.9)');
  // «20 EUROS»: el precio, grande, en una caja roja con filete de oro
  g.fillStyle = '#9b1b20'; rr(g, 1480, 738, 466, 186, 20); g.fill(); g.strokeStyle = '#e9c77a'; g.lineWidth = 4; rr(g, 1494, 752, 438, 158, 13); g.stroke();
  tkTxt(g, '20 EUROS', 1713, 870, 128, { font: TK_NUMF, weight: TK_NUMF === 'TkNum' ? 400 : 900, ls: 5, maxW: 390, col: '#fbf0d6' });
  tkTxt(g, 'PRECIO DEL DÉCIMO', 1713, 725, 26, { ls: 4, col: '#6a4826' }); tkEdges(g); }
// el número: muy grande, tinta casi negra con una sombra de oro desplazada (doble impresión) y rayitas claras dentro (como grabado)
function tkFrontNum(g, num) { const tw = 1180, th = 400, big = TK_NUMF === 'TkNum';
  const mk = (fill, lines) => { const c = tkCv(tw, th), x = c.getContext('2d');
    x.font = big ? `400 340px TkNum` : `900 290px Inter`; if ('letterSpacing' in x) x.letterSpacing = big ? '18px' : '8px';
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const sc = Math.min(1, 1000 / x.measureText(num).width);
    x.save(); x.translate(tw / 2, th * 0.86); x.scale(sc, sc); x.fillStyle = fill; x.fillText(num, 0, 0); x.restore();
    if (lines) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = lines; for (let y = 0; y < th; y += 7) x.fillRect(0, y, tw, 1.6); } return c; };
  g.save(); g.globalAlpha = 0.6; g.drawImage(mk('#c99a45', null), 1345 - tw / 2 + 8, 296 + 7, tw, th); g.restore();
  g.drawImage(mk('#25160b', 'rgba(150,112,60,0.38)'), 1345 - tw / 2, 296, tw, th);
  g.fillStyle = 'rgba(52,32,16,0.9)'; g.font = '700 25px SpaceMono, monospace'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(`Nº ${num} · S 001 · F 01`, 778, 922); }
// el reverso: más claro, ondas tenues, texto pequeño (condiciones reales del sorteo), el recuadro del sello del punto de venta y el código de barras
function tkBackDraw(g, R, num) { const w = 2048, h = 1024, ink = '#4d3218';
  tkPaper(g, R, 1); tkWaves(g, 30, 30, w - 30, h - 30, 26, 'rgba(150,110,50,0.09)', 1.3, 1.4);
  g.strokeStyle = 'rgba(150,110,50,0.6)'; g.lineWidth = 3; g.strokeRect(60, 54, w - 120, h - 108); g.lineWidth = 1.2; g.strokeRect(74, 68, w - 148, h - 136);
  tkTxt(g, 'SORTEO EXTRAORDINARIO DE NAVIDAD · 22 DE DICIEMBRE DE 2026', 1024, 156, 50, { ls: 4, maxW: 1760, col: '#5a3a1c' });
  g.strokeStyle = 'rgba(150,110,50,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(140, 196); g.lineTo(w - 140, 196); g.stroke();
  ['Este décimo es al portador: consérvelo hasta cobrar el premio.', 'Compruebe su número en la lista oficial del sorteo.', 'Los premios caducan a los tres meses del sorteo.',
    'Los premios de más de 40.000 € pagan un gravamen especial', 'del 20 % sobre lo que pase de esa cantidad.', 'Precio de este décimo: 20 euros.']
    .forEach((s, i) => tkTxt(g, s, 130, 290 + i * 76, 44, { align: 'left', maxW: 1090, col: ink }));
  g.strokeStyle = 'rgba(110,80,40,0.55)'; g.lineWidth = 2.5; g.setLineDash([16, 11]); g.strokeRect(1330, 250, 580, 540); g.setLineDash([]);
  tkTxt(g, 'SELLO DEL PUNTO DE VENTA', 1620, 300, 30, { ls: 3, maxW: 520, col: '#6b4a26' });
  // sello de tinta violeta, desvaído y algo girado
  g.save(); g.translate(1612, 548); g.rotate(-0.22); g.globalAlpha = 0.6; g.strokeStyle = '#5a4790'; g.fillStyle = '#5a4790';
  g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 176, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke();
  const ring = '· PUNTO DE VENTA · NAVIDAD 2026 · DÉCIMO '; g.font = `500 36px ${TK_SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < ring.length; i++) { g.save(); g.rotate(i / ring.length * Math.PI * 2); g.fillText(ring[i], 0, -122); g.restore(); }
  tkStarP(g, 0, 0, 60, 24, 5); g.fill(); g.restore();
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(246,239,223,${0.5 + R() * 0.5})`; g.fillRect(1420 + R() * 390, 360 + R() * 380, 2 + R() * 7, 2 + R() * 5); }   // la tinta no cubre del todo
  tkBars(g, 130, 820, 560, 74, rng(91), 'rgba(52,32,16,0.85)');
  if (num) { g.fillStyle = 'rgba(52,32,16,0.9)'; g.font = '700 26px SpaceMono, monospace'; g.textAlign = 'left'; g.fillText(`${num} · 001 · 01`, 130, 930); }
  tkEdges(g); }

// ---------------------------------------------------------------- texturas
function tkCanvasTex(w, h, srgb = true) { const c = tkCv(w, h), t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }
// relieve (la tinta un poco levantada y las fibras) y rugosidad/metal (la tinta brilla algo más; el oro de la ilustración, metálico)
function tkMaps(goldC) { const w = 2048, h = 1024, col = TK.frontT.image.getContext('2d').getImageData(0, 0, w, h).data, gm = goldC.getContext('2d').getImageData(0, 0, w, h).data;
  const nc = tkCv(256, 128); { const N = noise2(rng(9), 256, 128, 4), x = nc.getContext('2d'), im = x.createImageData(256, 128); for (let i = 0; i < N.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = N[i] * 255; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }
  const big = tkCv(w, h), bx = big.getContext('2d'); bx.imageSmoothingEnabled = true; bx.drawImage(nc, 0, 0, w, h); const cock = bx.getImageData(0, 0, w, h).data;
  const bc = TK.bumpT.image.getContext('2d'), oc = TK.ormT.image.getContext('2d'), bi = bc.createImageData(w, h), oi = oc.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const j = i * 4, lum = (0.3 * col[j] + 0.59 * col[j + 1] + 0.11 * col[j + 2]) / 255, ink = clamp((0.86 - lum) * 2.4), gd = gm[j] / 255, ck = cock[j] / 255;
    const hh = 0.42 + ink * 0.3 + (ck - 0.5) * 0.35; bi.data[j] = bi.data[j + 1] = bi.data[j + 2] = clamp(hh) * 255; bi.data[j + 3] = 255;
    oi.data[j] = 255; oi.data[j + 1] = clamp(0.88 - ink * 0.16 - gd * 0.42 + (ck - 0.5) * 0.06) * 255; oi.data[j + 2] = clamp(gd * 0.7) * 255; oi.data[j + 3] = 255; }
  bc.putImageData(bi, 0, 0); oc.putImageData(oi, 0, 0); }
// el montón visto de cerca (lo que se ve entre los décimos sueltos): muchos décimos encima unos de otros, con sombra; se repite sin costuras
function tkPileDraw() { const g = TK.pileT.image.getContext('2d'), S2 = 1024, tw = 136, th = 68, R = rng(21), A = TK.atlasT.image, B = TK.abackT.image;
  const sh = tkCv(tw + 60, th + 60); { const x = sh.getContext('2d'); x.shadowColor = 'rgba(30,18,6,0.6)'; x.shadowBlur = 12; x.fillStyle = 'rgba(30,18,6,0.6)'; x.fillRect(30, 30, tw, th); }
  g.fillStyle = '#8f8068'; g.fillRect(0, 0, S2, S2);
  for (let i = 0; i < 430; i++) { const x = R() * S2, y = R() * S2, a = R() * Math.PI * 2, k = R() < 0.3 ? -1 : Math.floor(R() * TK.NA), dk = 0.72 + R() * 0.3, s = 0.9 + R() * 0.2;
    for (const ox of [-S2, 0, S2]) for (const oy of [-S2, 0, S2]) { const X = x + ox, Y = y + oy; if (X < -tw || X > S2 + tw || Y < -tw || Y > S2 + tw) continue;
      g.save(); g.translate(X, Y); g.rotate(a); g.scale(s, s); g.drawImage(sh, -tw / 2 - 30, -th / 2 - 27);
      if (k < 0) g.drawImage(B, -tw / 2, -th / 2, tw, th); else g.drawImage(A, (k % 4) * 512, ((k / 4) | 0) * 256, 512, 256, -tw / 2, -th / 2, tw, th);
      g.fillStyle = `rgba(40,26,10,${(1 - dk).toFixed(3)})`; g.fillRect(-tw / 2, -th / 2, tw, th); g.restore(); } }
  TK.pileT.needsUpdate = true; }
function tkDrawAll() { const t0 = performance.now(), T = {}, mark = k => { T[k] = Math.round(performance.now() - t0); };
  // el protagonista: cara (con su máscara de oro), reverso, relieve y rugosidad
  { const g = TK.frontT.image.getContext('2d'); tkFrontBase(g, rng(3)); tkFrontNum(g, TK.NUM); }
  mark('cara'); const goldC = tkCv(2048, 1024); tkFrontBase(goldC.getContext('2d'), rng(3), true);
  mark('oro'); tkBackDraw(TK.backT.image.getContext('2d'), rng(5), TK.NUM); mark('reverso'); tkMaps(goldC); mark('mapas');
  // las 16 caras del atlas (el mismo diseño con otros números) y el reverso pequeño
  const base = tkCv(512, 256); { const b = base.getContext('2d'); b.scale(0.25, 0.25); tkFrontBase(b, rng(3)); }
  const ga = TK.atlasT.image.getContext('2d'); TK.nums.forEach((n, i) => { ga.save(); ga.translate((i % 4) * 512, ((i / 4) | 0) * 256); ga.drawImage(base, 0, 0); ga.scale(0.25, 0.25); tkFrontNum(ga, n); ga.restore(); });
  { const b = TK.abackT.image.getContext('2d'); b.scale(0.25, 0.25); tkBackDraw(b, rng(5), ''); }
  mark('atlas'); tkPileDraw(); mark('montón');
  for (const t of [TK.frontT, TK.backT, TK.bumpT, TK.ormT, TK.atlasT, TK.abackT]) t.needsUpdate = true;
  TK.drawMs = performance.now() - t0; TK.drawT = T; }

// ---------------------------------------------------------------- el papel en el sombreador (protagonista e instancias)
// forma: ondulación leve del papel, curvatura a lo largo (b, en radianes: el ángulo total que gira el papel) y arrugado (c, 0–1).
// Instancias: aTk = (casilla del atlas, curvatura, semilla, brillo) y aSt = (arrugado, gris, brillo de premio, 1 plata / 2 oro).
const TK_VP = `
#define TKW ${TK.W.toFixed(4)}
#define TKH ${TK.H.toFixed(4)}
uniform float uBend, uRise, uTime, uHGlow;
uniform vec2 uTiles;
varying vec2 vTkUv;
varying vec4 vTkSt;
varying float vTkFade, vTkG;
#ifdef TK_INST
attribute vec4 aTk;
attribute vec4 aSt;
#endif
vec3 tkShape(vec3 p, out vec3 n) {
#ifdef TK_INST
  float b = aTk.y, c = aSt.x, sd = aTk.z;
#else
  float b = uBend, c = 0.0, sd = 0.37;
#endif
  float ax = p.x / TKW * 3.6 + sd * 6.0, ay = p.y / TKH * 2.8 + sd * 4.0;
  p.z += 0.0011 * sin(ax) + 0.0005 * cos(ay);
  vec3 n0 = normalize(vec3(-0.0011 * 3.6 / TKW * cos(ax), 0.0005 * 2.8 / TKH * sin(ay), 1.0));
  if (c > 0.001) { vec2 q = p.xy; float h = 0.0;
    for (int k = 0; k < 5; k++) { float fk = float(k), an = 6.2832 * fract(sd * 3.71 + fk * 0.377), fr = 13.0 + 20.0 * fract(sd * 7.13 + fk * 0.61);
      h += (abs(fract(dot(q, vec2(cos(an), sin(an))) * fr + fract(sd * 11.3 + fk * 0.29)) - 0.5) - 0.25) * 0.011 / (1.0 + fk * 0.45); }
    float tw = (fract(sd * 5.3) - 0.5) * 0.5;
    p.xy *= 1.0 - 0.16 * c; p.z += c * (h + 0.006 + 3.2 * (q.x * q.x * 0.55 + q.y * q.y * 1.5) + tw * q.x * q.y * 40.0); }
  if (abs(b) > 0.0005) { float R = TKW / b, a = p.x / R, ca = cos(a), sa = sin(a);
    p = vec3(R * sa - p.z * sa, p.y, R * (1.0 - ca) + p.z * ca); n0 = vec3(n0.x * ca - n0.z * sa, n0.y, n0.x * sa + n0.z * ca); }
  n = n0; return p; }
`;
const TK_VBEGIN = `
vec3 tkN; vec3 transformed = tkShape(position, tkN);
vTkUv = uv;
#ifdef TK_INST
  vTkSt = aSt; vTkFade = aTk.w;
  vTkG = pow(max(0.0, sin(uTime * (1.2 + 2.6 * fract(aTk.z * 17.0)) + aTk.z * 61.0)), 24.0) * step(0.62, fract(aTk.z * 7.31));
  if (uRise < 0.999) { mat3 tkR = mat3(instanceMatrix); transformed += transpose(tkR) * vec3(0.0, -instanceMatrix[3].y * (1.0 - uRise), 0.0) / dot(tkR[0], tkR[0]); }
#else
  vTkSt = vec4(0.0, 0.0, uHGlow, 2.0); vTkFade = 1.0; vTkG = 0.0;   // el protagonista puede brillar en oro (glow)
#endif
`;
const TK_FP = `
#define TKW ${TK.W.toFixed(4)}
#define TKH ${TK.H.toFixed(4)}
uniform sampler2D tBack, tNoise;
uniform float uDis, uDim, uGold;
uniform vec3 uAmbS, uAmbG;
varying vec2 vTkUv;
varying vec4 vTkSt;
varying float vTkFade, vTkG;
`;
// recortes (en el sombreador del color y en el de la sombra): los dientes del borde arrancado y el deshacerse en polvo
const TK_FCUT = `
#ifdef TK_TEETH
{ vec2 q = vec2(vTkUv.x * TKW, (fract(vTkUv.y * 25.0) - 0.5) * TKH / 25.0); if (dot(q, q) < ${((TK.H / 25 * 0.42) ** 2).toExponential(4)}) discard; }
#endif
float tkEdge = 0.0;
#ifdef TK_HERO
if (uDis > 0.0) { float ed = min(min(vTkUv.x, 1.0 - vTkUv.x), min(vTkUv.y, 1.0 - vTkUv.y) * 2.0);
  float nn = texture2D(tNoise, vTkUv * vec2(2.0, 1.0)).r * 0.55 + clamp(ed * 3.2, 0.0, 1.0) * 0.45, d = uDis * 1.25 - 0.02;
  if (nn < d) discard; tkEdge = 1.0 - smoothstep(d, d + 0.05, nn); }
#endif
`;
const TK_FMAP = `
vec4 tkTex = gl_FrontFacing ? texture2D(map, vMapUv) : texture2D(tBack, vec2(1.0 - vTkUv.x, vTkUv.y));
diffuseColor *= tkTex;
`;
// el color final: apagado (gris y oscuro), tinte y destellos de oro, brillo de los premiados (más en el canto) y fundido a negro (copias lejanas)
const TK_FEND = `
{ vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, vec3(l) * vec3(0.9, 0.95, 1.05), uDim * 0.9) * (1.0 - 0.62 * uDim);
  c = mix(c, vec3(l) * vec3(0.93, 0.96, 1.02), vTkSt.y * 0.96) * (1.0 - 0.88 * vTkSt.y);
  c *= mix(vec3(1.0), vec3(1.32, 1.02, 0.55), uGold * 0.5);
  c += vec3(1.0, 0.66, 0.24) * vTkG * uGold * 4.0;
  if (vTkSt.z > 0.0) { float e = min(min(vTkUv.x, 1.0 - vTkUv.x) * 2.0, min(vTkUv.y, 1.0 - vTkUv.y)); vec3 wc = vTkSt.w > 1.5 ? vec3(1.0, 0.66, 0.2) : vec3(0.8, 0.88, 1.0);
    c = mix(c, c * wc * 1.25, vTkSt.z * 0.35) + wc * vTkSt.z * (0.1 + 1.5 * (1.0 - smoothstep(0.0, 0.05, e))); }
  gl_FragColor.rgb = c * vTkFade; }
`;
function tkPatchV(sh, main) { let v = TK_VP + sh.vertexShader;
  if (main) v = v.replace('#include <beginnormal_vertex>', 'vec3 tkN0; tkShape(position, tkN0); vec3 objectNormal = tkN0;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined( TK_INST ) && defined( USE_MAP )\nvMapUv = (uv + vec2(mod(aTk.x, uTiles.x), uTiles.y - 1.0 - floor(aTk.x / uTiles.x))) / uTiles;\n#endif');
  sh.vertexShader = v.replace('#include <begin_vertex>', TK_VBEGIN); }
function tkPatchF(sh) { sh.fragmentShader = TK_FP + sh.fragmentShader.replace('#include <map_fragment>', TK_FCUT + TK_FMAP)
  .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;\n#ifdef USE_ROUGHNESSMAP\nvec4 texelRoughness = gl_FrontFacing ? texture2D( roughnessMap, vRoughnessMapUv ) : vec4(1.0, 0.88, 0.0, 1.0);\nroughnessFactor *= texelRoughness.g;\n#endif')
  .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\nvec4 texelMetalness = gl_FrontFacing ? texture2D( metalnessMap, vMetalnessMapUv ) : vec4(0.0);\nmetalnessFactor *= texelMetalness.b;\n#endif')
  .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.6, 0.2) * tkEdge * 6.0;')
  .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#ifdef TK_LITE\n{ vec3 wn = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += mix(uAmbG, uAmbS, wn.y * 0.5 + 0.5) * BRDF_Lambert(material.diffuseColor); }\n#endif')
  .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + TK_FEND); }
// material del papel. o: { inst, hero, teeth, flat, tiles: [col, filas], map, back, U (uniformes compartidos), phys (parámetros del protagonista) }
// lite: Lambert + una luz de entorno a mano (cielo/suelo; Lambert no recibe scene.environment): los ~9.500 papelitos de la montaña cuestan un 25 % menos
// y se ven igual (sin ella, el montón salía pardo)
function tkMat(o) {
  const m = o.hero ? new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o.phys }) : o.lite ? new THREE.MeshLambertMaterial({ map: o.map, color: 0xe0e0e0, side: THREE.DoubleSide, flatShading: !!o.flat })
    : new THREE.MeshStandardMaterial({ map: o.map, color: 0xe0e0e0, roughness: 0.84, metalness: 0, side: THREE.DoubleSide, flatShading: !!o.flat, envMapIntensity: 0.75 });
  const D = {}; if (o.lite) D.TK_LITE = ''; if (o.inst) D.TK_INST = ''; if (o.hero) D.TK_HERO = ''; if (o.teeth) D.TK_TEETH = ''; m.defines = D;
  const U = { tBack: { value: o.back }, tNoise: TK.noiseU, uTiles: { value: new THREE.Vector2(...(o.tiles || [1, 1])) }, uBend: { value: 0 }, uRise: { value: 1 }, uHGlow: { value: 0 }, uTime: TK.timeU, uDis: { value: 0 }, uDim: { value: 0 }, uGold: { value: 0 }, uAmbS: TK.ambS, uAmbG: TK.ambG, ...(o.U || {}) };
  m.userData.U = U; const key = Object.keys(D).join('') + (o.flat ? 'f' : '');
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); tkPatchV(sh, true); tkPatchF(sh); }; m.customProgramCacheKey = () => 'tk' + key;
  // la sombra con la misma forma y los mismos recortes
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.defines = { ...D };
  d.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); tkPatchV(sh, false); sh.fragmentShader = TK_FP + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + TK_FCUT); };
  d.customProgramCacheKey = () => 'tkd' + key; m.userData.depth = d; return m; }
// el fondo de la montaña (y lo que se vea de él): solo el apagado y el oro
function tkTintMat(m, U) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uDim, uGold;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
    { vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, vec3(l) * vec3(0.9, 0.95, 1.05), uDim * 0.9) * (1.0 - 0.62 * uDim);
      gl_FragColor.rgb = c * mix(vec3(1.0), vec3(1.32, 1.02, 0.55), uGold * 0.5); }`); };
  m.customProgramCacheKey = () => 'tktint'; return m; }
function tkInst(geo, mat, n) { const im = new THREE.InstancedMesh(geo, mat, n); im.customDepthMaterial = mat.userData.depth; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true;
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aTk', a); geo.setAttribute('aSt', b);
  for (let i = 0; i < n; i++) a.setW(i, 1); im.userData.aTk = a; im.userData.aSt = b; return im; }

// ---------------------------------------------------------------- la montaña
// altura de la montaña en (x, z) (metros, 0 fuera). Para poner cosas encima (el muñeco en la cima, las bolas, las monedas): tkMoundH(0, −2,3) ≈ 3
function tkMoundH(x, z) { let h = 0;
  for (const [px, pz, rx, rz, hh] of TK_PK) { const u = (x - px) / rx, v = (z - pz) / rz, q = u * u + v * v; if (q >= 1) continue;
    const f = hh * Math.pow(1 - q, 1.6); if (h <= 0) { h = f; continue; } const k = 0.4; h = Math.max(h, f) + Math.max(0, k - Math.abs(h - f)) ** 2 / (4 * k); }
  if (h > 0) h += 0.05 * (Math.sin(2.3 * x + 1.1) * Math.sin(1.9 * z - 0.4) + 0.6 * Math.sin(4.1 * x + 3.3 * z + 0.7)) * Math.min(1, h * 1.5);
  return Math.max(0, h); }
function tkMoundN(x, z, out = new THREE.Vector3()) { const e = 0.03; return out.set(-(tkMoundH(x + e, z) - tkMoundH(x - e, z)) / (2 * e), 1, -(tkMoundH(x, z + e) - tkMoundH(x, z - e)) / (2 * e)).normalize(); }
// un sitio en la montaña para el protagonista: tumbado sobre la ladera en (x, z), girado yaw. Devuelve { pos, rot } para s.hero (de ahí sale volando)
function tkMoundSpot(x, z, yaw = 0) { const n = tkMoundN(x, z), q = new THREE.Quaternion().setFromUnitVectors(TK_Z, n).multiply(new THREE.Quaternion().setFromAxisAngle(TK_Z, yaw)), e = new THREE.Euler().setFromQuaternion(q);
  const p = _v(x, tkMoundH(x, z), z).addScaledVector(n, 0.02); return { pos: [p.x, p.y, p.z], rot: [e.x, e.y, e.z] }; }
// lo lejos que está (x, z) del borde de la montaña (0 en el borde; en radios de cada pico)
function tkMoundOut(x, z) { let d = 9; for (const [px, pz, rx, rz] of TK_PK) { const u = (x - px) / rx, v = (z - pz) / rz; d = Math.min(d, Math.sqrt(u * u + v * v) - 1); } return d; }
const TK_q = new THREE.Quaternion(), TK_q2 = new THREE.Quaternion(), TK_q3 = new THREE.Quaternion(), TK_e = new THREE.Euler(), TK_p = new THREE.Vector3(), TK_s = new THREE.Vector3(), TK_m = new THREE.Matrix4(), TK_n = new THREE.Vector3(), TK_a = new THREE.Vector3();
const TK_Z = new THREE.Vector3(0, 0, 1), TK_Y = new THREE.Vector3(0, 1, 0), TK_X = new THREE.Vector3(1, 0, 0);
// orientación de un décimo tumbado sobre una superficie de normal n: girado al azar, algo inclinado y, a veces, del revés
function tkLieQ(n, R, tilt = 0.3, out = new THREE.Quaternion()) { const ax = TK_a.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(n).normalize(), ta = (R() < 0.12 ? 0.5 + R() * 0.7 : R() * tilt);
  TK_n.copy(n).applyAxisAngle(ax, ta); out.setFromUnitVectors(TK_Z, TK_n); out.multiply(TK_q2.setFromAxisAngle(TK_Z, R() * Math.PI * 2)); if (R() < 0.42) out.multiply(TK_q2.setFromAxisAngle(TK_Y, Math.PI)); return out; }
function tkBuildMound(G) { const MG = new THREE.Group(); G.add(MG); TK.moundG = MG; TK.moundU = { uDim: { value: 0 }, uGold: { value: 0 } };
  // el fondo: la superficie de la montaña con la textura del montón (y por debajo del suelo fuera de ella)
  const pg = new THREE.PlaneGeometry(9.6, 7.2, 160, 120); pg.rotateX(-Math.PI / 2); pg.translate(0, 0, -2.3); const pp = pg.attributes.position, uv = pg.attributes.uv;
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), h = tkMoundH(x, z); pp.setY(i, h > 0.001 ? h - 0.012 : -0.06); uv.setXY(i, x / 1.25, -z / 1.25); }
  pg.computeVertexNormals(); TK.pileT.wrapS = TK.pileT.wrapT = THREE.RepeatWrapping;
  const bm = tkTintMat(new THREE.MeshStandardMaterial({ map: TK.pileT, color: 0xb5ac9c, roughness: 0.9, envMapIntensity: 0.5 }), TK.moundU);
  const base = new THREE.Mesh(pg, bm); base.receiveShadow = true; base.castShadow = true; MG.add(base); TK.moundBase = base;
  // los décimos sueltos encima (casi todos en las laderas de delante, que es lo que ve la cámara: con la profundidad logarítmica no hay «early-z» y
  // cada papelito tapado se pinta igual) y algunos por el suelo alrededor
  const mat = tkMat({ inst: true, lite: true, map: TK.atlasT, back: TK.abackT, tiles: [4, 4], U: TK.moundU }), N = TK.NM, im = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 6, 1), mat, N); MG.add(im); TK.mound = im; TK.moundMat = mat;
  const R = rng(31), aT = im.userData.aTk; let n = 0;
  for (let tries = 0; n < N && tries < N * 40; tries++) { const x = lerp(-4.6, 4.6, R()), z = lerp(-5.0, 1.6, R()), h = tkMoundH(x, z); let off;
    if (h > 0.02) { tkMoundN(x, z, TK_n); if (R() > Math.min(1, (1 / TK_n.y) / 2.4) * (z > -2.4 ? 1 : 0.15)) continue; off = 0.002 + 0.014 * R(); }
    else { if (R() > 0.65 * Math.exp(-Math.max(0, tkMoundOut(x, z)) / 0.11)) continue; TK_n.set(0, 1, 0); off = 0.0015 + 0.004 * R(); }
    tkLieQ(TK_n.clone(), R, h > 0.02 ? 0.35 : 0.12, TK_q); TK_p.set(x, h, z).addScaledVector(TK_n, off); TK_m.compose(TK_p, TK_q, TK_s.set(1, 1, 1)); im.setMatrixAt(n, TK_m);
    aT.setXYZW(n, Math.floor(R() * TK.NA), (R() - 0.5) * 0.9, R(), 0.7 + 0.26 * R() * (0.55 + off * 32)); n++; }   // (los de más abajo, algo más oscuros)
  im.count = n; TK.moundN = n; im.instanceMatrix.needsUpdate = true; aT.needsUpdate = true; im.castShadow = false;   // (sombra: la de la superficie; miles de papelitos en el mapa de sombras costaban 2–3 s)
  // destellos de oro (estrellitas que titilan sobre la montaña)
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(TK.NG * 3), sc = new Float32Array(TK.NG * 3); TK.glints = [];
  for (let i = 0; i < TK.NG; i++) { let x, z, h; do { x = lerp(-3.6, 3.6, R()); z = lerp(-4.6, 0.4, R()); h = tkMoundH(x, z); } while (h < 0.05 || (z < -2.4 && R() < 0.6));
    sp.set([x, h + 0.03, z], i * 3); TK.glints.push([R() * 6.28, 1.5 + R() * 3]); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const st = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,0.7)'); r.addColorStop(0.4, 'rgba(255,255,255,0.08)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter'; for (const [a, b] of [[64, 2.2], [2.2, 64]]) { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,0.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(32 - a / 2, 32 - b / 2, a, b); } });
  TK.glintP = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.16, map: st, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); TK.glintP.frustumCulled = false; MG.add(TK.glintP);
  // la nieve: décimos que caen desde lo oscuro (y = 9) dando vueltas, se posan en la montaña (o en el suelo) y al rato desaparecen
  const smat = tkMat({ inst: true, teeth: true, map: TK.atlasT, back: TK.abackT, tiles: [4, 4], U: TK.moundU }), S = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 8, 2), smat, TK.NS);
  G.add(S); TK.snow = S; const sA = S.userData.aTk;
  TK.fl = Array.from({ length: TK.NS }, (_, i) => { const r = rng(1000 + i); let xl, zl; do { xl = lerp(-5.2, 5.2, r()); zl = lerp(-4.9, 2.8, r()); } while (tkMoundH(xl, zl) < 0.02 && r() < 0.45);
    const hl = tkMoundH(xl, zl), v = 0.8 + 0.6 * r(), Tf = (9.2 - hl) / v, T = Tf + 0.7 + 1.8 * r(), nl = hl > 0.02 ? tkMoundN(xl, zl) : TK_Y.clone();
    sA.setXYZW(i, Math.floor(r() * TK.NA), (r() - 0.5) * 0.7, r(), 0.85 + 0.15 * r());
    return { xl, zl, hl, v, Tf, T, ph: r() * T, A: 0.12 + 0.3 * r(), B: 0.08 + 0.22 * r(), w1: 1.1 + 1.5 * r(), w2: 0.8 + 1.3 * r(), p1: r() * 6.28, p2: r() * 6.28,
      spin: (r() < 0.5 ? 1 : -1) * (2.5 + 5 * r()), tumble: r() < 0.55, h: r() * 0.98, r0: r() * 6.28, y0: r() * 6.28, qL: tkLieQ(nl, r, 0.25), qF: tkLieQ(TK_Y, r, 0.08), nl }; });   // qL: tumbado en la ladera; qF: en el suelo (sin montaña)
  sA.needsUpdate = true; }

// ---------------------------------------------------------------- montaje
function buildTickets(parent) { const G = new THREE.Group(); parent.add(G); TK.G = G;
  // números del atlas (el nuestro, de ejemplo, y 15 al azar)
  const R = rng(2026); TK.nums = [TK.NUM]; while (TK.nums.length < TK.NA) { const n = String(Math.floor(R() * 100000)).padStart(5, '0'); if (!TK.nums.includes(n)) TK.nums.push(n); }
  TK.frontT = tkCanvasTex(2048, 1024); TK.backT = tkCanvasTex(2048, 1024); TK.bumpT = tkCanvasTex(2048, 1024, false); TK.ormT = tkCanvasTex(2048, 1024, false);
  TK.atlasT = tkCanvasTex(2048, 1024); TK.abackT = tkCanvasTex(512, 256); TK.pileT = tkCanvasTex(1024, 1024);
  // ruido para deshacerse (el mismo en la GPU y aquí, para soltar el polvo justo donde se come el papel)
  { const w = 256, h = 128, N = noise2(rng(17), w, h, 5), c = tkCv(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = Math.round(N[i] * 255); im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; TK.noise = N; TK.noiseU = { value: t }; }
  TK.timeU = { value: 0 }; TK.ambS = { value: new THREE.Color(1.42, 1.23, 1.02) }; TK.ambG = { value: new THREE.Color(0.45, 0.36, 0.3) }; STG.amb.push([TK.ambS, TK.ambS.value.clone()], [TK.ambG, TK.ambG.value.clone()]);   // luz del entorno «a mano» para los Lambert (cielo / suelo)
  PENDING.push(tkFonts().then(tkDrawAll).catch(e => console.error('ERROR décimo ' + (e.stack || e))));
  // el protagonista
  TK.heroMat = tkMat({ hero: true, teeth: true, back: TK.backT, phys: { map: TK.frontT, color: 0xe0e0e0, bumpMap: TK.bumpT, bumpScale: 1.6, roughnessMap: TK.ormT, metalnessMap: TK.ormT, roughness: 1, metalness: 1,
    sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xfff0d8), envMapIntensity: 0.85 } });
  const hero = new THREE.Mesh(new THREE.PlaneGeometry(TK.W, TK.H, 64, 32), TK.heroMat); hero.customDepthMaterial = TK.heroMat.userData.depth; hero.castShadow = hero.receiveShadow = true; hero.frustumCulled = false;
  G.add(hero); TK.hero = hero;
  // su polvo de oro (sale del borde que se come y se va con el aire, o hacia las monedas)
  { const R2 = rng(55); TK.dust = []; for (let i = 0; i < TK.ND; i++) { let u, v; if (R2() < 0.5) { u = R2(); v = R2(); } else { const e = R2(); u = R2() < 0.5 ? e * 0.08 : 1 - e * 0.08; v = R2(); if (R2() < 0.5) [u, v] = [R2(), R2() < 0.5 ? e * 0.12 : 1 - e * 0.12]; }
      const ed = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v) * 2), nn = tkNoiseAt(u * 2, v) * 0.55 + clamp(ed * 3.2) * 0.45;
      TK.dust.push({ u, v, thr: (nn + 0.02) / 1.25, d: [R2() - 0.5, R2() - 0.5, R2() - 0.5], sp: 0.6 + R2() * 0.8, ph: R2() * 6.28, b: 0.5 + R2() }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TK.ND * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TK.ND * 3), 3));
    TK.dustP = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.0032, map: starTex0(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    TK.dustP.frustumCulled = false; G.add(TK.dustP); }
  tkBuildMound(G);
  // la fila de copias (el mismo número)
  const cmat = tkMat({ inst: true, teeth: true, map: TK.frontT, back: TK.backT }); TK.copies = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 8, 1), cmat, TK.NC); G.add(TK.copies);
  { const R3 = rng(77), a = TK.copies.userData.aTk; TK.cj = []; for (let i = 0; i < TK.NC; i++) { a.setXYZW(i, 0, (R3() - 0.5) * 0.25, R3(), 1); TK.cj.push([R3() - 0.5, R3() - 0.5, R3() - 0.5]); } a.needsUpdate = true; }
  // la cuadrícula de 100 (85 perdedores, 10 de reintegro y 5 premiados más; fijos)
  const gmat = tkMat({ inst: true, flat: true, map: TK.atlasT, back: TK.abackT, tiles: [4, 4] }); TK.grid = tkInst(new THREE.PlaneGeometry(TK.W, TK.H, 14, 7), gmat, 100); G.add(TK.grid);
  { const R4 = rng(85), idx = Array.from({ length: 100 }, (_, i) => i); for (let i = 99; i > 0; i--) { const j = Math.floor(R4() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    TK.gk = Array.from({ length: 100 }, (_, i) => ({ type: 0, o: R4(), dl: R4(), jr: (R4() - 0.5) * 0.08, jx: (R4() - 0.5) * 0.008, jz: (R4() - 0.5) * 0.006, x0: (R4() - 0.5) * 0.3, z0: (R4() - 0.5) * 0.3, y0: 0.7 + 0.5 * R4(), q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(R4() * 6.28, R4() * 6.28, R4() * 6.28)), sw: R4() * 6.28 }));
    idx.forEach((k, j) => { TK.gk[k].type = j < 85 ? 0 : j < 95 ? 1 : 2; });
    const a = TK.grid.userData.aTk; for (let i = 0; i < 100; i++) a.setXYZW(i, Math.floor(R4() * TK.NA), 0.02 + R4() * 0.1, R4(), 0.94 + 0.06 * R4()); a.needsUpdate = true; }
  // halo bajo los premiados (luz en el suelo)
  { const t = canvasTex(256, 128, (g, w, h) => { g.shadowColor = '#fff'; g.shadowBlur = 26; g.fillStyle = '#fff'; rr(g, 46, 40, w - 92, h - 80, 10); g.fill(); g.fill(); });
    TK.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 15);
    TK.halo.frustumCulled = false; TK.halo.renderOrder = 2; for (let i = 0; i < 15; i++) TK.halo.setColorAt(i, new THREE.Color(0, 0, 0)); G.add(TK.halo); }
  return G; }
// el ruido en la CPU (lineal y repetido, como lo lee la GPU; la fila 0 del lienzo es la parte de arriba de la textura)
function tkNoiseAt(s, t) { const w = 256, h = 128, N = TK.noise, x = (((s % 1) + 1) % 1) * w - 0.5, y = (1 - t) * h - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const P = (i, j) => N[(((j % h) + h) % h) * w + (((i % w) + w) % w)]; return lerp(lerp(P(x0, y0), P(x0 + 1, y0), fx), lerp(P(x0, y0 + 1), P(x0 + 1, y0 + 1), fx), fy); }
// curvatura del protagonista en la CPU (para soltar el polvo desde el papel curvado)
function tkBendXZ(x, b) { if (Math.abs(b) < 0.0005) return [x, 0]; const R = TK.W / b, a = x / R; return [R * Math.sin(a), R * (1 - Math.cos(a))]; }

// ---------------------------------------------------------------- el estado en cada fotograma
// s = { hero: { k, pos, rot, scale, bend, dissolve, dustTo, glow }, mountain, moundN, snow, dim, gold, copies, copiesAt, copiesDir, copiesRot, copiesGap, copiesN, copiesFade,
//       grid, dead, win, gridAt, gridRot }  (todo opcional; ticketsAt(t, {}) enseña solo el protagonista en (0, 1,1, 0) mirando a +z)
function ticketsAt(t, s = {}) { TK.timeU.value = t;
  // ---- el protagonista
  const h = s.hero === undefined ? {} : s.hero, hk = h ? clamp(h.k ?? 1) : 0, dis = h ? clamp(h.dissolve ?? 0) : 0, H = TK.hero, HM = TK.heroMat;
  H.visible = hk > 0.002 && dis < 0.8; const hp = h && h.pos ? h.pos : [0, 1.1, 0], hr = h && h.rot ? h.rot : [0, 0, 0], hs = h ? (h.scale ?? 1) : 1, hb = h ? (h.bend ?? 0) * 2.2 : 0;
  H.position.set(...hp); H.rotation.set(hr[0], hr[1], hr[2]); H.scale.setScalar(Math.max(0.0001, hs * (0.9 + 0.1 * hk))); H.updateMatrixWorld();
  HM.userData.U.uBend.value = hb; HM.userData.U.uDis.value = dis; HM.userData.U.uHGlow.value = h ? clamp(h.glow ?? 0) : 0; const tr = hk < 0.999; if (HM.transparent !== tr) { HM.transparent = tr; HM.needsUpdate = true; } HM.opacity = hk; HM.depthWrite = hk > 0.5;
  // ---- su polvo de oro
  const dP = TK.dustP; dP.visible = !!h && hk > 0.002 && dis > 0.001 && dis < 0.999;
  if (dP.visible) { const pa = dP.geometry.attributes.position, ca = dP.geometry.attributes.color, to = h.dustTo ? _v(...h.dustTo) : null, W2 = TK.W, H2 = TK.H, wm = H.matrixWorld, up = _v(0, 1, 0);
    const nW = _v(0, 0, 1).transformDirection(wm), xW = _v(1, 0, 0).transformDirection(wm);
    TK.dust.forEach((d, i) => { const L = to ? Math.max(0.12, 1 - d.thr) : 0.22, a = (dis - d.thr) / L; if (a < 0 || a > 1) { pa.setXYZ(i, 0, -50, 0); ca.setXYZ(i, 0, 0, 0); return; }
      const [bx, bz] = tkBendXZ((d.u - 0.5) * W2, hb), P = _v(bx, (d.v - 0.5) * H2, bz).applyMatrix4(wm), ox = d.u - 0.5;
      if (to) { const e = eio(a), C = P.clone().addScaledVector(xW, ox * 0.25 + d.d[0] * 0.1).addScaledVector(nW, d.d[2] * 0.12).addScaledVector(up, 0.06 + d.d[1] * 0.08);
        P.set((1 - e) ** 2 * P.x + 2 * (1 - e) * e * C.x + e * e * to.x, (1 - e) ** 2 * P.y + 2 * (1 - e) * e * C.y + e * e * to.y, (1 - e) ** 2 * P.z + 2 * (1 - e) * e * C.z + e * e * to.z); }
      else { const k = a * 0.05 * d.sp + a * a * 0.05 * d.sp; P.addScaledVector(xW, (ox * 0.6 + d.d[0]) * k).addScaledVector(nW, d.d[2] * k * 0.8).addScaledVector(up, (0.35 + d.d[1] * 0.5) * k); }
      P.x += Math.sin(t * 3.1 + d.ph) * 0.004 * a; P.y += Math.cos(t * 2.7 + d.ph) * 0.003 * a; pa.setXYZ(i, P.x, P.y, P.z);
      const br = d.b * 3.2 * Math.min(1, a * 10) * (to ? 1 - 0.4 * a : (1 - a) ** 1.4); ca.setXYZ(i, br, br * 0.68, br * 0.3); });
    pa.needsUpdate = true; ca.needsUpdate = true; dP.material.size = 0.0032 * hs; }
  // ---- la montaña (sube del suelo con mountain: sus décimos van encima), apagado y oro
  const mo = clamp(s.mountain ?? 0), dim = clamp(s.dim ?? 0), gold = clamp(s.gold ?? 0); TK.moundG.visible = mo > 0.002;
  TK.moundU.uDim.value = dim; TK.moundU.uGold.value = gold * (1 - 0.7 * dim);
  if (TK.moundG.visible) { const r = eio(mo); TK.moundBase.scale.y = Math.max(0.001, r); TK.moundMat.userData.U.uRise.value = r; TK.mound.count = Math.min(TK.moundN, Math.round(s.moundN ?? TK.moundN));   // (moundN: menos papelitos sueltos = más rápido)
    TK.glintP.visible = gold > 0.01; if (TK.glintP.visible) { const c = TK.glintP.geometry.attributes.color, g2 = gold * (1 - 0.8 * dim);
      TK.glints.forEach(([ph, w], i) => { const k = Math.pow(Math.max(0, Math.sin(t * w + ph)), 10) * g2 * 2.6; c.setXYZ(i, k, k * 0.7, k * 0.32); }); c.needsUpdate = true; TK.glintP.scale.y = r; } }
  // ---- la nieve de décimos
  const sn = clamp(s.snow ?? 0), S = TK.snow; S.visible = sn > 0.002;
  if (S.visible) { const rise = TK.moundG.visible ? eio(mo) : 0, onM = ss(clamp(rise * 2 - 0.5));
    TK.fl.forEach((F, i) => { const on = clamp((sn - F.h) / 0.04); if (on <= 0) { TK_m.makeScale(0, 0, 0); S.setMatrixAt(i, TK_m); return; }
      const tau = (((t + F.ph) % F.T) + F.T) % F.T, hl = F.hl * rise;
      if (tau < F.Tf) { const y = hl + F.v * (F.Tf - tau) + 0.004, x = F.xl + F.A * (Math.sin(F.w1 * tau + F.p1) - Math.sin(F.w1 * F.Tf + F.p1)), z = F.zl + F.B * (Math.sin(F.w2 * tau + F.p2) - Math.sin(F.w2 * F.Tf + F.p2));
        const rx = F.tumble ? F.r0 + F.spin * tau : 0.9 * Math.sin(F.w1 * tau + F.p1 + 1.57) + F.r0 * 0.1, rz = F.tumble ? 0.3 * Math.sin(F.w2 * tau) : 0.55 * Math.cos(F.w1 * tau + F.p1);
        TK_q.setFromEuler(TK_e.set(rx, F.y0 + 0.4 * tau, rz, 'YXZ')); const land = ss(clamp(1 - (F.Tf - tau) / 0.45)); if (land > 0) TK_q.slerp(TK_q3.copy(F.qF).slerp(F.qL, onM), land);
        TK_p.set(x, y, z); }
      else { TK_q.copy(F.qF).slerp(F.qL, onM); TK_p.set(F.xl, hl + 0.004, F.zl); }
      TK_m.compose(TK_p, TK_q, TK_s.setScalar(on)); S.setMatrixAt(i, TK_m); });
    S.instanceMatrix.needsUpdate = true; }
  // ---- la fila de copias: aparecen en cascada de delante hacia atrás (cada una sale de la anterior) y se funden en lo oscuro
  const cp = clamp(s.copies ?? 0), C = TK.copies; C.visible = cp > 0.002;
  if (C.visible) { const at = _v(...(s.copiesAt || hp)), dir = _v(...(s.copiesDir || [0, 0, -1])).normalize(), gap = s.copiesGap ?? 0.08, N = Math.min(TK.NC, s.copiesN ?? TK.NC), fl = s.copiesFade ?? 6;
    const cr = s.copiesRot || hr; TK_q.setFromEuler(TK_e.set(cr[0], cr[1], cr[2])); const side = _v(1, 0, 0).applyQuaternion(TK_q), upv = _v(0, 1, 0).applyQuaternion(TK_q);
    const aT = C.userData.aTk, aS = C.userData.aSt, Dn = 1 - Math.exp(-N * gap / fl), w = 0.08; let n = 0;
    for (let j = 0; j < N; j++) { const d = (j + 1) * gap, f = (1 - Math.exp(-d / fl)) / Dn, p = clamp((cp * (1 + w) - f) / w); if (p <= 0 || Math.exp(-d / fl) < 0.003) break;   // (las ya negras no se pintan)
      const e = eo(p), J = TK.cj[j]; TK_p.copy(at).addScaledVector(dir, d - gap * (1 - e)).addScaledVector(side, J[0] * 0.006).addScaledVector(upv, J[1] * 0.006);
      TK_q2.copy(TK_q).multiply(TK_q3.setFromAxisAngle(TK_Z, J[2] * 0.03)); TK_m.compose(TK_p, TK_q2, TK_s.setScalar(hs * (0.5 + 0.5 * e))); C.setMatrixAt(j, TK_m);
      aT.setW(j, Math.exp(-d / fl) * (0.4 + 0.6 * e)); aS.setXYZW(j, 0, 0, 0.9 * p * (1 - p) * 4 * Math.exp(-d / fl), 2); n = j + 1; }
    C.count = n; C.instanceMatrix.needsUpdate = true; aT.needsUpdate = true; aS.needsUpdate = true; C.visible = n > 0; }
  // ---- la cuadrícula de 100: caen a su sitio, 85 se apagan y arrugan, 10 brillan en plata y 5 en oro
  const gr = clamp(s.grid ?? 0), dd = clamp(s.dead ?? 0), wn = clamp(s.win ?? 0), Gm = TK.grid; Gm.visible = gr > 0.002; TK.halo.visible = Gm.visible && wn > 0.002;
  if (Gm.visible) { const c0 = _v(...(s.gridAt || [0, 0.002, 0])), gy = s.gridRot || 0, cy = Math.cos(gy), sy = Math.sin(gy), aS = Gm.userData.aSt, w = 0.3; let hi = 0;
    TK.gk.forEach((g, i) => { const col = i % 10, row = Math.floor(i / 10), p = clamp((gr * (1 + w) - g.o) / w), e = eio(p);
      const cr = g.type === 0 ? eio(clamp(dd * 1.3 - g.dl * 0.3)) : 0, wk = g.type ? wn * eo(clamp(wn * 1.4 - g.dl * 0.4)) : 0;
      const lx = (col - 4.5) * 0.17 + g.jx, lz = (row - 4.5) * 0.09 + g.jz, fx = c0.x + lx * cy + lz * sy, fz = c0.z - lx * sy + lz * cy, fy = c0.y + 0.0025;   // (el papel ondulado no se mete en el suelo)
      TK_p.set(lerp(fx + g.x0, fx, e) + Math.sin(p * 9 + g.sw) * 0.03 * (1 - p), lerp(fy + g.y0, fy, 1 - (1 - p) ** 1.6), lerp(fz + g.z0, fz, e));
      TK_q2.setFromAxisAngle(TK_Y, gy + g.jr).multiply(TK_q3.setFromAxisAngle(TK_X, -Math.PI / 2)); TK_q.copy(g.q0).slerp(TK_q2, eo(p)); TK_m.compose(TK_p, TK_q, TK_s.setScalar(clamp(p / 0.1))); Gm.setMatrixAt(i, TK_m);
      aS.setXYZW(i, cr, cr * 0.95, wk * (p >= 1 ? 1 : 0), g.type);
      if (g.type) { const k = wk * (p >= 1 ? 1 : 0), cc = g.type === 2 ? [1.0, 0.62, 0.18] : [0.75, 0.85, 1.0]; TK_m.compose(TK_p.set(fx, c0.y - 0.0015, fz), TK_q.setFromAxisAngle(TK_Y, gy + g.jr), TK_s.set(0.27, 1, 0.16));
        TK.halo.setMatrixAt(hi, TK_m); TK.halo.setColorAt(hi, _c.setRGB(cc[0] * k, cc[1] * k, cc[2] * k)); hi++; } });
    Gm.instanceMatrix.needsUpdate = true; aS.needsUpdate = true; TK.halo.instanceMatrix.needsUpdate = true; if (TK.halo.instanceColor) TK.halo.instanceColor.needsUpdate = true; }
}
