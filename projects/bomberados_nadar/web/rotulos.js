// RÓTULOS de «¡Que se ahoga!», con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, SIT, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 330: nada entre 250 y 420. Nada por debajo de 1660 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado: ORO = leer, la orilla · NARANJA = el agua, jugar (y la marca) · ROJO = el fallo · VERDE ✓ = bien. La oferta (frase 9) es 3D (vela.js): aquí, nada.
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF8A1E', VERDE = '#22E07A';
const FILO = 'rgba(8,10,14,0.94)', GOR = ['#25CBD6', '#FF8A3A', '#F4549A', '#9A70FA', '#B4E33A'];          // GOR: el color del gorro de cada rival

export function makeRotulos(h) {
  const { g, rr, proj, T, S, P } = h, TB = S.TB;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.07, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.34, s0 = 0.45) => mx(s0, 1, bk(pr(t, t0, d), 2.1));                 // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.15) => (t < t0 || t > t0 + 4 * d ? 0 : k * Math.sin(Math.PI * (t - t0) / (2 * d)) * Math.exp(-(t - t0) * 5));       // un bote corto, y vuelve a su sitio
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  const ppm = (n, t) => { const v = P(n, t); return v ? 960 / (Math.tan(h.cam.fov * Math.PI / 360) * Math.max(0.1, h.cam.position.distanceTo(v))) : 100; };                 // px por metro donde está esa cosa
  const reg = (n, x, y, w, alto) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const txt = (s, x, y, px, col, al = 'center', fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [NARANJA]: ['#FFB057', '#FF8A1E', '#F2700A'], [VERDE]: ['#74F5AE', '#22E07A', '#12C465'], [ROJO]: ['#FF7467', '#FF4B3E', '#E93227'], [ORO]: ['#FFE07A', '#FFC83D', '#F3A528'], [BLANCO]: ['#FFFFFF', '#F6F8FA', '#DFE6EC'] };
  const relleno = (col, y0, y1) => (TINTA[col] ? grad(y0, y1, ...TINTA[col]) : col);
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { const k = g.getTransform().a || 1; g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const canto = (w, alto, r, m = 5) => { rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = grad(-alto / 2, alto * 0.1, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'); g.lineWidth = 3; g.stroke(); };
  const pinta = (x, y, e, a, f, gira = 0) => { if (a <= 0.005 || e <= 0.01) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); if (gira) g.rotate(gira); g.scale(e, e); f(); g.restore(); };
  const blando = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); };                  // el menor de los dos, sin esquina: el rótulo frena en vez de pararse en seco


  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const aspa = (r, k) => { g.lineCap = 'round'; g.strokeStyle = ROJO; g.lineWidth = r * 0.5; const a = cl(k * 2), b = cl(k * 2 - 1); if (a > 0) { g.beginPath(); g.moveTo(-r, -r); g.lineTo(-r + 2 * r * a, -r + 2 * r * a); g.stroke(); } if (b > 0) { g.beginPath(); g.moveTo(r, -r); g.lineTo(r - 2 * r * b, -r + 2 * r * b); g.stroke(); } };
  const visto = (r, k, col = VERDE) => { if (k <= 0) return; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.52; const a = cl(k * 2.6), b = cl(k * 1.625 - 0.625); g.beginPath(); g.moveTo(-r, r * 0.05); g.lineTo(-r + 0.68 * r * a, r * 0.05 + 0.72 * r * a); if (b > 0) g.lineTo(-0.32 * r + 1.34 * r * b, 0.77 * r - 1.52 * r * b); g.stroke(); };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -46, -28, 0, -46, 46])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -46, -28, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, -28, 0, -46, 46])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([54, 0, -28, 0, -33, 19])); g.fillStyle = NARANJA; g.fill(); };

  // ---------------------------------------------------------------- las piezas
  // una cápsula: negra con borde de color, o llena. o: { px, col, lleno, e, a, ic(px), icw (en px de letra), n, pico: {x, y} (un pico hacia ese punto), gira, tinta }   (\n: dos líneas)
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 80, col = o.col || BLANCO, ic = o.ic ? (o.icw ?? 1.05) * px : 0; if (a <= 0.005) return;
    const L = s.split('\n'), wt = Math.max(...L.map(q => ancho(q, px))), w = wt + ic + (o.aire ?? 0.8) * px, H = px * ((o.alto ?? 1.36) + 0.92 * (L.length - 1)), r = o.r ?? H * 0.36, e = o.e ?? 1; reg(o.n || s.replace('\n', ' '), x, y, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y, e, a, () => {
      const caja = () => rr(-w / 2, -H / 2, w, H, r), pico = () => { const q = o.pico; g.beginPath(); { const lado = q.lado || 'y', dx = q.x - x, dy = q.y - y, b = q.base ?? px * 0.24; if (lado === 'y') { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - s1 * b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + s1 * b, s1 * (H / 2 - 4)); } else { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r, H / 2 - r); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } g.closePath(); } };
      const bw = Math.max(5, px * 0.075); g.lineJoin = 'round'; g.strokeStyle = o.lleno ? FILO : col; g.lineWidth = bw * 2; sombra(); caja(); g.stroke(); nada(); if (o.pico) { pico(); g.stroke(); } caja(); g.fillStyle = o.lleno ? relleno(col, -H / 2, H / 2) : '#0b0d12'; g.fill(); if (o.lleno) canto(w, H, r); if (o.pico) { pico(); g.fill(); }
      const cx = o.izq ? -ic / 2 : ic / 2; if (o.ic) { g.save(); g.translate(-w / 2 + (o.aire ?? 0.8) * px * 0.42 + ic * 0.45, 0); o.ic(px); g.restore(); }
      L.forEach((q, i) => txt(q, cx, px * (0.352 + 0.92 * (i - (L.length - 1) / 2)), px, o.tinta || (o.lleno ? NEGRO : BLANCO)));
    }, o.gira || 0);
  }
  const anchoC = (s, px, icw = 0) => Math.max(...s.split('\n').map(q => ancho(q, px))) + (0.8 + icw) * px;                 // lo que mide esa cápsula
  // letras grandes, con contorno negro y filo blanco
  const letras = (s, x, y, px, c, a, e, n) => { if (a <= 0.005) return; reg(n || s, x, y, ancho(s, px) + 40, px * 0.80); pinta(x, y, e, a, () => { const z = px * 0.35; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; sombra(26, 10, 'rgba(0,0,0,0.6)'); g.strokeStyle = NEGRO; g.lineWidth = px * 0.17; g.strokeText(s, 0, z); nada(); g.strokeStyle = '#fff'; g.lineWidth = px * 0.045; g.strokeText(s, 0, z); g.fillStyle = grad(-z, z, ...TINTA[c]); g.fillText(s, 0, z); }); };
  const XD = 940;                                                                                  // tope de la derecha (los botones de Instagram)

  // ---------------------------------------------------------------- 2 · LEÍDO 12 VECES, colgado del libro · EN EL AGUA · 0, junto a la punta del pie
  function cuentas(t) {
    { const t1 = T.pero + 0.36, a = win(t, TB.veces, t1, 0.05, 0.12), q = a > 0.005 && ancla('elLibro', t); if (q) { const px = 92, s = 'LEÍDO 12 VECES', w = anchoC(s, px), m = ppm('elLibro', t); capsula(cl(q.x - 0.10 * m, 44 + w / 2, XD - w / 2), q.y + 0.235 * m, s, { a, px, col: ORO, lleno: true, alto: 1.26, e: golpe(t, TB.veces) * (1 + toque(t, T.memoria + 0.25, 0.06)), pico: { x: Math.min(q.x, 905), y: q.y + 0.005 * m, base: 24 } }); } }
    // el contador espera en el agua, justo debajo de donde va a tocar el dedo
    const t1 = TB.agacha + 0.10, a = win(t, TB.cero, t1, 0.05, 0.12), v = a > 0.005 && P('elPie', t); if (!v) return; v.x = h.SIT.EL.borde.x - 0.15; v.y = 0; v.z = 0.30; const q = en(v); if (!q) return; const px = 100, s = 'EN EL AGUA · 0', w = anchoC(s, px), y = cl(q.y + 300, 1290, 1560);
    capsula(Math.min(q.x + 20, XD - w / 2), y, s, { a, px, col: ROJO, lleno: true, tinta: '#fff', alto: 1.26, e: golpe(t, TB.cero) * (1 + toque(t, TB.toca + 0.05, 0.10)), pico: y - q.y > 200 ? { x: q.x, y: y - px * 0.63 - 44, base: 26 } : null });
  }
  // ---------------------------------------------------------------- 3 · LEER ≠ NADAR: la placa grande, abajo, en el agua
  function placa(t) {
    const a = win(t, TB.placa, TB.mira + 0.02, 0.05, 0.10); if (a <= 0.005) return; const px = 168, W = ['LEER', '≠', 'NADAR'], C = [ORO, ROJO, NARANJA], gap = px * 0.26, w = W.map((q, i) => (i === 1 ? px * 0.52 : ancho(q, px))), tot = w[0] + w[1] + w[2] + 2 * gap, bw = tot + px * 0.62, bh = px * 1.16, x = 500, y = 1552;
    reg('LEER ≠ NADAR', x, y, bw, bh); pinta(x, y, golpe(t, TB.placa) * (1 + toque(t, T.nadar + 0.12, 0.05)), a, () => {
      sombra(); rr(-bw / 2, -bh / 2, bw, bh, 40); g.lineJoin = 'round'; g.strokeStyle = BLANCO; g.lineWidth = 14; g.stroke(); nada(); g.fillStyle = '#0b0d12'; g.fill(); let X = -tot / 2;
      W.forEach((q, i) => { if (i === 1) { const k = eO(pr(t, T.nadar - 0.06, 0.20)), r = px * 0.26, cx = X + r; g.lineCap = 'round'; g.strokeStyle = ROJO; g.lineWidth = px * 0.115; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx - r, d * r * 0.42); g.lineTo(cx + r, d * r * 0.42); g.stroke(); } if (k > 0) { g.beginPath(); g.moveTo(cx - r * 0.62, r * 1.10); g.lineTo(cx - r * 0.62 + 1.24 * r * k, r * 1.10 - 2.2 * r * k); g.stroke(); } } else txt(q, X, px * 0.352, px, relleno(C[i], -px * 0.36, px * 0.36), 'left'); X += w[i] + gap; }); });
  }
  // ---------------------------------------------------------------- 4 · ¿Y TÚ? · DESDE LA ORILLA
  function ytu(t) {
    { const a = win(t, TB.letras, TB.vuela4 + 0.13, 0.04, 0.10), q = a > 0.005 && ancla('hombre', t), px = 256, w = ancho('¿Y TÚ?', px); if (q) letras('¿Y TÚ?', cl(q.x + 100 + w / 2, 60 + w / 2, XD - w / 2), 1490, px, NARANJA, a, golpe(t, TB.letras, 0.24, 1.5)); }      // al lado de su cara, nunca encima
    const a = win(t, TB.orilla, TB.lanza - 0.10, 0.05, 0.14); if (a <= 0.005) return; const px = 104, s = 'DESDE LA ORILLA', w = anchoC(s, px); capsula(Math.max(44 + w / 2, 372), 1556, s, { a, px, col: ORO, lleno: true, alto: 1.24, e: golpe(t, TB.orilla) * (1 + toque(t, T.orilla, 0.06)) });
  }
  // ---------------------------------------------------------------- 6 y 7 · las chapitas de los que nadan: TÚ y RIVAL 1…5, cada una por delante de su cabeza · y las tres boyas ✓, según las pasa
  function chapas(t) {
    const t1 = TB.llega + 0.16, alto = sm(TB.sube7 + 0.3, TB.sube7 + 0.9, t);
    const pon = (n, s, t0, o) => { const a = win(t, t0, t1, 0.05, 0.12), q = a > 0.005 && ancla(n, t); if (!q || q.y < 440 || q.y > 1690) return; const px = o.px, w = anchoC(s, px); if (q.x < 30 || q.x > 1050) return; capsula(cl(q.x + (o.dx || 0), 42 + w / 2, mx(1038, XD - 4, sm(860, 960, q.y)) - w / 2), Math.max(q.y - mx(78, 60, alto) + (o.dy || 0), 462), s, { a, px, alto: 1.26, r: 18, e: golpe(t, t0, 0.26, 0.3), ...o }); };
    for (let i = 4; i >= 0; i--) pon('rival_' + i, 'RIVAL ' + (i + 1), S.cae(i) + 0.42, { px: 46, col: GOR[i], dx: [34, 0, 0, -138, 16][i], dy: i === 3 ? 108 : 0 });      // RIVAL 4 la lleva a un lado: por delante de él pasan los ✓ de las boyas
    pon('elCabeza', 'TÚ', TB.solo + 0.06, { px: 62, col: ORO, lleno: true, dx: -8 });
    S.TB.boya.forEach((b, i) => { const a = win(t, b - 0.02, Math.min(b + 0.78, TB.llega + 0.30), 0.05, 0.14), q = a > 0.005 && ancla('boya_' + i, t); if (!q || q.y > 1640) return; const s = h.SIT.BOYAS[i].n, px = 58, w = anchoC(s, px, 0.95); capsula(Math.max(42 + w / 2, q.x - 46 - w / 2), q.y, s, { a, px, col: VERDE, lleno: true, alto: 1.26, r: 20, icw: 0.95, ic: p => { g.beginPath(); g.arc(0, 0, p * 0.42, 0, 7); g.fillStyle = NEGRO; g.fill(); visto(p * 0.21, eO(pr(t, b + 0.03, 0.22))); }, e: golpe(t, b - 0.02, 0.28) }); });
  }
  // ---------------------------------------------------------------- 8 · las tres formas de jugar, por encima de las cabezas · COMENTA
  function elige(t) {
    const t1 = TB.marca - 0.52, px = 100, L = [['1', 'SOLO', ORO], ['2', '1 VS 1', NARANJA], ['3', 'BATTLE ROYALE', ROJO]], W = Math.max(...L.map(q => anchoC(q[1], px, 1.16)));
    L.forEach(([n, s, c], i) => { const t0 = TB.op[i], a = win(t, t0, t1, 0.05, 0.12), w = anchoC(s, px, 1.16); capsula(540 - W / 2 + w / 2, 488 + 142 * i, s, { a, px, col: c, alto: 1.18, r: 34, n: n + ' ' + s, icw: 1.16, ic: p => { g.beginPath(); g.arc(0, 0, p * 0.45, 0, 7); g.fillStyle = relleno(c, -p * 0.45, p * 0.45); g.fill(); txt(n, 0, p * 0.29, p * 0.82, c === ROJO ? '#fff' : NEGRO); }, e: golpe(t, t0, 0.30, 0.4) * (1 + toque(t, TB.comenta + 0.20 + 0.10 * i, 0.05)) }); });
    const u = Math.max(0, t - TB.saludan), dejaVer = 98 * u * sm(0, 0.5, u);      // el dron rodea al grupo y el de naranja se viene hacia la izquierda: COMENTA se aparta al mismo paso, para no taparle la cara
    capsula(462 - dejaVer, 1596, 'COMENTA', { a: win(t, TB.comenta, t1, 0.05, 0.12), px: 102, col: BLANCO, lleno: true, alto: 1.2, icw: 1.2, ic: p => { g.translate(0, p * 0.02); globo(p / 74, NEGRO, BLANCO); }, e: golpe(t, TB.comenta, 0.3, 0.4) * (1 + toque(t, T.proxima, 0.07)) });
  }
  // ---------------------------------------------------------------- 10 · ¡mándaselo!: un avión de papel sale por debajo de la vela y se va, con el dron, hacia los cinco que siguen secos; al llegar: AÚN SIN MOJARSE
  function manda(t) {
    const t0 = T.mandaselo - 0.02, t2 = Math.max(TB.casa + 1.30, T.aun + 0.72); if (t < t0) return;
    { const a = win(t, t2, Math.min(t2 + 1.05, T.end - 1.05), 0.05, 0.12); if (a > 0.005) { const px = 100, s = 'AÚN SIN MOJARSE', w = anchoC(s, px); capsula(44 + w / 2, 1540, s, { a, px, col: ORO, lleno: true, alto: 1.24, e: golpe(t, t2) * (1 + toque(t, t2 + 0.5, 0.06)) }); } }
    if (t > t2 + 0.10) return; const v = eO(pr(t, t0, 0.42)), z = e3(pr(t, TB.casa, t2 - TB.casa)), q = z > 0.3 ? ancla('rival_1', t) : null, b = q ? sm(0.35, 1, z) : 0, u = t - t0;
    const w = 1 - Math.pow(1 - pr(t, t0, TB.casa - t0), 1.35), x0 = mx(70, 620, w), y0 = 1608 - 14 * Math.sin(Math.PI * 2.5 * w), x1 = x0 + 250 * Math.sin(Math.PI * z), y1 = y0 - 460 * z,      // no espera parado: cruza por debajo de la oferta (sin pisar ni una letra) y, con el dron, tuerce hacia el pantalán
      x = q ? mx(x1, cl(q.x - 40, 120, 900), b) : x1, y = Math.min(1636, q ? mx(y1, cl(q.y + 60, 480, 1500), b) : y1), e = 1.5 * sm(0, 0.35, v) * (1 - 0.62 * z) * (1 - 0.7 * sm(t2 - 0.10, t2 + 0.06, t));
    reg('avión', x, y, 100 * e, 100 * e); pinta(x, y, e, 1 - sm(t2 - 0.04, t2 + 0.08, t), () => avion(1), -0.16 - 0.30 * Math.cos(Math.PI * 2.5 * w) * (1 - z) - 0.62 * sm(0.15, 0.80, z));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    cuentas(t); placa(t); ytu(t); chapas(t); elige(t); manda(t); g.restore();
  }
  void aspa; void blando; return { dibujar };
}
