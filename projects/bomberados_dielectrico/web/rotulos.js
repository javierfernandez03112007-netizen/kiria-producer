// RÓTULOS de «Se sube a una banqueta» (material dieléctrico), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920. (Las piezas vienen de bomberados_2027.)
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, SIT, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 330: nada entre 250 y 420 (salvo la pregunta, que hace de subtítulo). Nada por debajo de 1650 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado: NARANJA = lo aislante (el mismo de la banqueta, los guantes, la pértiga…) · AMARILLO = la corriente · ROJO ✗ = lo que no se hace · VERDE ✓ = bien hecho · ORO = la trampa del examen. La oferta (frase 10) es 3D (las puertas de la caseta): aquí, nada.
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF7A1E', VERDE = '#22E07A', LUZ = '#FFE680';
const FONDO = 'rgba(8,10,14,0.90)', CASCO = 'rgba(8,10,14,0.66)', FILO = 'rgba(8,10,14,0.94)';

export function makeRotulos(h) {
  const { g, rr, proj, T, S, P } = h, TB = S.TB;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.07, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.34, s0 = 0.45) => mx(s0, 1, bk(pr(t, t0, d), 2.1));                 // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.15) => (t < t0 || t > t0 + 4 * d ? 0 : k * Math.sin(Math.PI * (t - t0) / (2 * d)) * Math.exp(-(t - t0) * 5));       // un bote corto, y vuelve a su sitio
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  const ppm = (n, t) => { const v = P(n, t); return v ? 960 / (Math.tan(h.cam.fov * Math.PI / 360) * Math.max(0.1, h.cam.position.distanceTo(v))) : 100; };                 // px por metro donde está esa cosa
  const reg = (n, x, y, w, alto, libre) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2, libre }); };      // libre: hace de subtítulo (esa frase no lleva), así que puede estar en su sitio
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const txt = (s, x, y, px, col, al = 'center', fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [NARANJA]: ['#FFA257', '#FF7A1E', '#EE5F0A'], [LUZ]: ['#FFFFFF', '#FFF0AC', '#FFDD55'], [VERDE]: ['#74F5AE', '#22E07A', '#12C465'], [ROJO]: ['#FF7467', '#FF4B3E', '#E93227'], [ORO]: ['#FFE07A', '#FFC83D', '#F3A528'], [BLANCO]: ['#FFFFFF', '#F6F8FA', '#DFE6EC'] };
  const relleno = (col, y0, y1) => (TINTA[col] ? grad(y0, y1, ...TINTA[col]) : col);
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { const k = g.getTransform().a || 1; g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const canto = (w, alto, r, m = 5) => { rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = grad(-alto / 2, alto * 0.1, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'); g.lineWidth = 3; g.stroke(); };
  const pinta = (x, y, e, a, f, gira = 0) => { if (a <= 0.005 || e <= 0.01) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); if (gira) g.rotate(gira); g.scale(e, e); f(); g.restore(); };
  const menor = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); };                  // el menor de los dos, sin esquina: el rótulo frena en vez de pararse en seco


  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const aspa = (r, k) => { g.lineCap = 'round'; g.strokeStyle = ROJO; g.lineWidth = r * 0.5; const a = cl(k * 2), b = cl(k * 2 - 1); if (a > 0) { g.beginPath(); g.moveTo(-r, -r); g.lineTo(-r + 2 * r * a, -r + 2 * r * a); g.stroke(); } if (b > 0) { g.beginPath(); g.moveTo(r, -r); g.lineTo(r - 2 * r * b, -r + 2 * r * b); g.stroke(); } };
  const visto = (r, k, col = VERDE) => { if (k <= 0) return; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.52; const a = cl(k * 2.6), b = cl(k * 1.625 - 0.625); g.beginPath(); g.moveTo(-r, r * 0.05); g.lineTo(-r + 0.68 * r * a, r * 0.05 + 0.72 * r * a); if (b > 0) g.lineTo(-0.32 * r + 1.34 * r * b, 0.77 * r - 1.52 * r * b); g.stroke(); };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -43, -46, 43])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -43, -46, -11, 16, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, 16, 0, -46, 11, -46, 43])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([16, 0, -46, -11, -46, 11])); g.fillStyle = NARANJA; g.fill(); };

  // ---------------------------------------------------------------- las piezas
  // una cápsula: negra con borde de color, o llena. o: { px, col, lleno, e, a, ic(px), icw (en px de letra), n, pico: {x, y} (un pico hacia ese punto), gira, tinta }   (\n: dos líneas)
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 80, col = o.col || BLANCO, ic = o.ic ? (o.icw ?? 1.05) * px : 0; if (a <= 0.005) return;
    const L = s.split('\n'), wt = Math.max(...L.map(q => ancho(q, px))), w = wt + ic + (o.aire ?? 0.8) * px, lin = o.lin ?? 0.92, H = px * ((o.alto ?? 1.36) + lin * (L.length - 1)), r = o.r ?? H * 0.36, e = o.e ?? 1; reg(o.n || s.replace(/\n/g, ' '), x, y, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y, e, a, () => {
      const caja = () => rr(-w / 2, -H / 2, w, H, r), pico = () => { const q = o.pico; g.beginPath(); { const lado = q.lado || 'y', dx = q.x - x, dy = q.y - y, b = q.base ?? px * 0.24; if (lado === 'y') { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - s1 * b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + s1 * b, s1 * (H / 2 - 4)); } else { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r, H / 2 - r); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } g.closePath(); } };
      const bw = Math.max(5, px * 0.075); g.lineJoin = 'round'; g.strokeStyle = o.lleno ? FILO : col; g.lineWidth = bw * 2; sombra(); caja(); g.stroke(); nada(); if (o.pico) { pico(); g.stroke(); } caja(); g.fillStyle = o.lleno ? relleno(col, -H / 2, H / 2) : '#0b0d12'; g.fill(); if (o.lleno) canto(w, H, r); if (o.pico) { pico(); g.fill(); }
      const cx = o.izq ? -ic / 2 : ic / 2; if (o.ic) { g.save(); g.translate(-w / 2 + (o.aire ?? 0.8) * px * 0.42 + ic * 0.45, 0); o.ic(px); g.restore(); }
      L.forEach((q, i) => txt(q, cx, px * (0.352 + lin * (i - (L.length - 1) / 2)), px, o.tinta || (o.lleno ? NEGRO : BLANCO)));
    }, o.gira || 0);
  }
  const anchoC = (s, px, icw = 0) => Math.max(...s.split('\n').map(q => ancho(q, px))) + (0.8 + icw) * px;                 // lo que mide esa cápsula
  // letras grandes, con contorno negro y filo blanco
  const letras = (s, x, y, px, c, a, e, n, libre) => { if (a <= 0.005) return; reg(n || s, x, y, ancho(s, px) + (libre ? 0 : 40), px * 0.80, libre); pinta(x, y, e, a, () => { const z = px * 0.35; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; sombra(26, 10, 'rgba(0,0,0,0.6)'); g.strokeStyle = NEGRO; g.lineWidth = px * 0.17; g.strokeText(s, 0, z); nada(); g.strokeStyle = '#fff'; g.lineWidth = px * 0.045; g.strokeText(s, 0, z); g.fillStyle = grad(-z, z, ...TINTA[c]); g.fillText(s, 0, z); }); };
  const XD = 940;                                                                                  // tope de la derecha (los botones de Instagram)
  const mayor = (a, b, k) => -menor(-a, -b, k);
  const enP = p => en(h.cam.position.clone().set(...p));                                             // un punto cualquiera del mundo, en px

  const rayo = (s, col) => { g.beginPath(); [[8, -46], [-24, 6], [-3, 6], [-9, 46], [25, -10], [4, -10]].forEach(([x, y], i) => i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = col; g.lineWidth = 6 * s; g.stroke(); g.fill(); };
  const aspaB = (r, k) => { g.beginPath(); g.arc(0, 0, r * 1.75, 0, 7); g.fillStyle = '#fff'; g.fill(); aspa(r * 0.78, k); };          // la ✗ roja en su disco blanco (para placas rojas)
  // la placa de un material: naranja, llena, con su dato debajo en una tira negra. (x, y): el centro de la placa
  function placa(x, y, s, dato, o = {}) {
    const px = o.px || 104, a = cl(o.a ?? 1), e = o.e ?? 1, H = px * 1.24; if (a <= 0.005) return;
    if (dato && o.d > 0.01) { const q = px * 0.50, w = ancho(dato, q) + q * 1.1, h2 = q * 1.44, y2 = y + H / 2 + h2 * (0.5 * o.d) - 3; reg(dato, x, y2 + h2 * 0.2, w, h2); pinta(x, y2, e, a * cl(o.d * 1.6), () => { sombra(14, 5); rr(-w / 2, -h2 / 2, w, h2, 12); g.fillStyle = '#0b0d12'; g.fill(); nada(); txt(dato, 0, q * 0.40, q, BLANCO); }); }
    capsula(x, y, s, { px, col: NARANJA, lleno: true, alto: 1.24, ...o, a, e });
  }
  const miles = n => (n >= 1000 ? Math.floor(n / 1000) + '.000' : String(Math.round(n)));

  // ---------------------------------------------------------------- 1 · PEGADO (a la corriente) y ¿UNA BANQUETA?: las dos, enteras, en t = 0 y en el último fotograma
  function gancho(t) {
    const fin = T.end - 0.28, otra = t > fin, a = otra ? sm(fin, fin + 0.05, t) : 1 - sm(T.no2 - 0.12, T.no2 - 0.02, t); if (a <= 0.005) return; const e = otra ? golpe(t, fin, 0.20) : 1;
    const m = ancla('mano', t), c = ancla('hombreCara', t); if (m && c) { const px = 92, w = anchoC('PEGADO', px, 0.80), H = px * 1.24, cima = enP([-0.12, 1.90, 0.14]), x = Math.max(40 + w / 2, m.x + 60), y = Math.min(m.y - 0.44 * ppm('mano', t), cima.y - 8) - H / 2;      // por encima de su pelo, a una altura fija del mundo: él forcejea y el cartel no baila
      capsula(x, Math.max(y, 434 + H / 2), 'PEGADO', { a, px, col: ROJO, lleno: true, tinta: '#fff', alto: 1.24, icw: 0.80, ic: p => rayo(p * 0.0088, '#fff'), e: e * (1 + toque(t, T.pegado, 0.12)), pico: { x: Math.max(m.x, 62), y: m.y - 0.13 * ppm('mano', t), base: 24 } }); }
    const b = ancla('banqueta', t); if (b) { const px = 96, w = anchoC('¿UNA BANQUETA?', px), H = px * 1.24, mm = ppm('banqueta', t), y1 = b.y + 0.40 * mm, y = Math.min(y1 + 34 + H / 2, 1640 - H / 2);
      capsula(cl(b.x, 44 + w / 2, 940 - w / 2), y, '¿UNA BANQUETA?', { a, px, col: NARANJA, lleno: true, alto: 1.24, e: e * (1 + toque(t, T.banqueta1, 0.16)), pico: { x: Math.min(b.x, 930), y: y1 - 6, base: 28 } }); }
  }
  // ---------------------------------------------------------------- 2 · CORTAR LA LUZ ✗ (ella no llega), y los tres fusibles dibujados a través de él
  function fusibles(t) {
    const t0 = T.cortar - 0.04, t1 = T.si3 - 0.04; capsula(540, 1552, 'CORTAR LA LUZ', { a: win(t, t0, TB.tapa + 0.10, 0.05, 0.10), px: 104, col: ROJO, alto: 1.24, icw: 1.0, ic: p => aspa(p * 0.30, eO(pr(t, T.cortar + 0.08, 0.22))), e: golpe(t, t0) });
    if (t < TB.tapa || t > t1) return; const u = TB.tapa, F = h.SIT.FUSIBLE; let abajo = -9e3, xs = 0, n = 0;
    for (let i = 2; i >= 0; i--) { const q = ancla('fusible_' + i, t); if (!q) continue; const m = ppm('fusible_' + i, t), w = 0.125 * m, H = 0.215 * m, a = win(t, u + 0.09 * (2 - i), t1, 0.05, 0.12), k = eO(pr(t, u + 0.09 * (2 - i), 0.26)); xs += q.x; n++; abajo = Math.max(abajo, q.y + H / 2); reg('fusible ' + i, q.x, q.y, w, H, true);
      pinta(q.x, q.y, mx(1.45, 1, k) * (1 + toque(t, T.tapa + 0.06 * (2 - i), 0.10)), a, () => { const caja = () => rr(-w / 2, -H / 2, w, H, 9); g.fillStyle = 'rgba(255,200,61,0.42)'; caja(); g.fill(); for (const [c, l] of [[FILO, 15], [ORO, 8]]) { const z = (l - 8) / 2; g.strokeStyle = g.fillStyle = c; g.lineWidth = l; caja(); g.stroke(); for (const s of [-1, 1]) g.fillRect(-0.17 * w - z, s * (H / 2 + 0.024 * m) - 0.024 * m - z, 0.34 * w + 2 * z, 0.048 * m + 2 * z); } }); }      // el cuerpo y las dos cuchillas
    if (n) { const px = 100, w = anchoC('LOS FUSIBLES', px), H = px * 1.24, x = cl(xs / n + 40, 44 + w / 2, 940 - w / 2), y = 1534; capsula(x, y, 'LOS FUSIBLES', { a: win(t, T.fusibles2 - 0.30, t1, 0.05, 0.12), px, col: ORO, lleno: true, alto: 1.24, e: golpe(t, T.fusibles2 - 0.30), pico: { x: xs / n, y: y - H / 2 - 62, base: 30 } }); }      // un pico corto hacia arriba: los tres recuadros dorados ya dicen dónde
  }
  // ---------------------------------------------------------------- 3 · ✗ NO LO TOQUES, encima de la mano que se queda a medias; y 1 y 2: por los dos
  function toques(t) {
    const t0 = TB.toca - 0.02, t1 = T.puede - 0.05, a = win(t, t0, t1, 0.04, 0.10), q = a > 0.005 && ancla('compaMano', t); if (q) { const px = 100, w = anchoC('NO LO TOQUES', px, 1.05), H = px * 1.24, c = ancla('hombreCara', t), y = Math.max(434 + H / 2, Math.min(q.y, c ? c.y : q.y) - 0.22 * ppm('compaMano', t) - H / 2 - 30);
      capsula(cl(q.x - 130, 44 + w / 2, 1036 - w / 2), y, 'NO LO TOQUES', { a, px, col: ROJO, lleno: true, tinta: '#fff', alto: 1.24, icw: 1.05, ic: p => aspaB(p * 0.27, eO(pr(t, t0 + 0.06, 0.22))), e: golpe(t, t0, 0.24, 0.6) }); }
    const f = T.la4 + 0.06; [['1', 'hombreCara', T.puede - 0.04, 1], ['2', 'compaCara', Math.max(T.dos - 0.30, T.puede + 0.30), 0]].forEach(([L, n, u, firme]) => { const b = win(t, u, f, 0.05, 0.14), c = b > 0.005 && ancla(n, t); if (!c) return; const d = 132, y0 = c.y - 0.25 * ppm(n, t) - d / 2, y = Math.max(434 + d / 2, y0), x = c.x - Math.min(150, 1.5 * (y - y0)); reg(L, x, y, d, d);      // cuando el dron baja y el número topa con el subtítulo, se aparta a la izquierda: nunca encima de la cara
      pinta(x, y, golpe(t, u, 0.28, 1.5) * (1 + toque(t, T.dos + 0.04, 0.13)), b, () => { sombra(18, 6); g.beginPath(); g.arc(0, 0, d / 2 + 5, 0, 7); g.fillStyle = FILO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, d / 2, 0, 7); g.fillStyle = firme ? grad(-d / 2, d / 2, ...TINTA[LUZ]) : '#0b0d12'; g.fill(); if (!firme) { g.setLineDash([22, 13]); g.lineDashOffset = -t * 40; g.beginPath(); g.arc(0, 0, d / 2 - 7, 0, 7); g.strokeStyle = LUZ; g.lineWidth = 9; g.stroke(); g.setLineDash([]); } txt(L, 0, 104 * 0.352, 104, firme ? NEGRO : LUZ); }); });
  }
  // ---------------------------------------------------------------- 4 · BANQUETA AISLANTE, debajo de ella; y ✓ NO PASA donde muere la línea
  function banqueta(t) {
    const t0 = T.banqueta4 - 0.04, t1 = Math.min(T.guantes + 0.02, T.paso + 0.36), a = win(t, t0, t1, 0.05, 0.12), q = t > t0 && t < T.guantes + 0.40 && ancla('banqueta', t); if (!q) return; const m = ppm('banqueta', t), px = 116, w = anchoC('BANQUETA AISLANTE', px), y = Math.min(Math.max(q.y + 0.46 * m + 50, 1300), 1490);
    placa(cl(q.x, 44 + w / 2, 940 - w / 2), y, 'BANQUETA AISLANTE', 'UNE 204001:1999', { px, a, e: golpe(t, t0) * (1 + toque(t, T.aislante4, 0.05)), d: eO(pr(t, t0 + 0.30, 0.25)), pico: { x: cl(q.x, 80, 900), y: y - px * 0.62 - 34, base: 30 } });
    const u = TB.muere - 0.04, b = win(t, u, T.guantes + 0.06, 0.05, 0.12); if (b > 0.005) capsula(cl(q.x - 0.62 * m, 260, 760), cl(q.y + 0.11 * m, 470, 1340), 'NO PASA', { a: b, px: 100, pico: { x: q.x - 0.25 * m, y: Math.min(q.y + 0.14 * m, 1340), lado: 'x', base: 24 }, col: VERDE, lleno: true, alto: 1.24, icw: 1.0, ic: p => visto(p * 0.34, eO(pr(t, u + 0.05, 0.24)), NEGRO), e: golpe(t, u) });
  }
  // ---------------------------------------------------------------- 5 · GUANTES DIELÉCTRICOS (6 clases · UNE-EN 60903), PÉRTIGA AISLANTE… ¡FUERA!
  function rescate(t) {
    const g0 = T.guantes - 0.02, g1 = T.pertiga - 0.03, p1 = T.y5 + 0.04; { const a = win(t, g0, g1, 0.05, 0.10); placa(492, 1520, 'GUANTES DIELÉCTRICOS', '6 CLASES · UNE-EN 60903', { px: 104, a, e: golpe(t, g0) * (1 + toque(t, T.dielectricos, 0.05)), d: eO(pr(t, g0 + 0.22, 0.22)) }); }
    placa(492, 1590, 'PÉRTIGA AISLANTE', null, { px: 104, a: win(t, g1 + 0.02, p1, 0.05, 0.10), e: golpe(t, g1 + 0.02) * (1 + toque(t, T.aislante5, 0.05)) });
    const f = TB.suelta - 0.02, a = win(t, f, Math.min(TB.cambioE, TB.suelta + 0.70), 0.04, 0.12), u = t - f, A = Math.exp(-Math.max(0, u) * 6); if (a > 0.005) letras('¡FUERA!', 440 + 14 * A * Math.sin(u * 90), 502 + 10 * A * Math.sin(u * 117 + 1), 200, NARANJA, a, golpe(t, f, 0.24, 1.25), '¡FUERA!', true);      // entre el sitio de los subtítulos (esas dos palabras no lo llevan) y las tres caras; se va antes de que ella cruce por ahí
  }
  // ---------------------------------------------------------------- 6 · PINZA AMPERIMÉTRICA, y lo que marca: el cable sigue vivo
  function pinza(t) {
    const t0 = T.pinza - 0.02, t1 = T.su7 - 0.02; { const a = win(t, t0, t1, 0.05, 0.12); capsula(492, 1592, 'PINZA AMPERIMÉTRICA', { a, px: 106, col: BLANCO, lleno: true, alto: 1.24, e: golpe(t, t0) * (1 + toque(t, T.amperimetrica, 0.04)) }); }
    const u = TB.amp + 0.02, b = win(t, u, t1, 0.05, 0.12), q = b > 0.005 && ancla('pinza', t); if (!q) return; const v = S.amp(Math.min(t, TB.abre)), s = v.toFixed(1).replace('.', ',') + ' A', px = 120, w = anchoC('18,6 A', px, 0.72), H = px * 1.2, m = ppm('pinza', t), x = cl(q.x - 0.02 * m, 44 + w / 2, 700), y = cl(q.y + 0.24 * m + H / 2, 1000, 1450);      // por debajo de la pinza: su pantalla dice lo mismo y se tiene que ver
    capsula(x, y, s, { n: 'amperios', a: b, px, col: LUZ, alto: 1.2, icw: 0.72, ic: p => rayo(p * 0.0092, LUZ), tinta: LUZ, e: golpe(t, u) * (1 + toque(t, T.aun, 0.12) + toque(t, T.pasa, 0.06)), pico: { x: q.x, y: q.y + 0.10 * m, base: 26 } });
  }
  // ---------------------------------------------------------------- 7 · ALFOMBRA AISLANTE, a sus pies; EXTRACTOR DE FUSIBLES, en su mano; y los tres, uno a uno
  function saca(t) {
    const AL = h.SIT.ALFOMBRA, t0 = Math.min(T.alfombra - 0.05, TB.vaFusible[0] + 0.65), t1 = T.saca - 0.03, a = win(t, t0, t1, 0.05, 0.10), q = t > t0 && t < T.trampa && enP([AL.x, 0, AL.z + AL.fondo / 2]), borde = q ? q.y : 1450;                  // el borde de delante de la alfombra
    if (q && a > 0.005) { const px = 104, w = anchoC('ALFOMBRA AISLANTE', px), y = Math.min(borde + 44 + px * 0.62, 1655 - px * 0.62); placa(cl(q.x, 44 + w / 2, 940 - w / 2), y, 'ALFOMBRA AISLANTE', null, { px, a, e: golpe(t, t0) * (1 + toque(t, T.aislante7, 0.05)), pico: { x: cl(q.x, 90, 890), y: borde - 8, base: 28 } }); }
    const u1 = T.trampa - 0.02; placa(492, Math.min(borde + 20 + 62, 1520), 'EXTRACTOR DE FUSIBLES', 'CON GUANTES · TAMBIÉN EN LA CGP', { px: 100, a: win(t, t1 + 0.02, u1, 0.05, 0.10), e: golpe(t, t1 + 0.02) * (1 + toque(t, T.fusibles7, 0.05)), d: eO(pr(t, t1 + 0.24, 0.22)) });
    [2, 1, 0].forEach((i, j) => { const u = TB.sale[i], b = win(t, u, u1, 0.03, 0.10), c = b > 0.005 && ancla('farola_' + i, t); if (!c) return; const d = 78; pinta(c.x, Math.max(c.y + 74, 452), golpe(t, u, 0.24, 1.6), b * sm(30, 70, c.x) * (1 - sm(1010, 1050, c.x)), () => { sombra(14, 5); g.beginPath(); g.arc(0, 0, d / 2 + 4, 0, 7); g.fillStyle = FILO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, d / 2, 0, 7); g.fillStyle = grad(-d / 2, d / 2, ...TINTA[VERDE]); g.fill(); txt(String(j + 1), 0, 62 * 0.352, 62, NEGRO); }); });      // 1, 2, 3: cada fusible, su farola
  }
  // ---------------------------------------------------------------- 8 · TRAMPA DE EXAMEN: la cizalla, 25.000; el extractor, 1.000. Cada tarjeta lleva el nombre de la herramienta y sus voltios
  function voltios(x, y, nombre, s, o) {                                                           // (x, y): el centro de la tarjeta · o.wt: el ancho en el que caben las cifras (que no baile al contar)
    const { px, col, a, e, lleno = true, tinta } = o; if (a <= 0.005) return; const p2 = px * 0.50, w = Math.max(ancho(o.wt || s, px), ancho(nombre, p2)) + px * 0.72, H = px * 1.62, r = px * 0.26, T1 = tinta || (lleno ? NEGRO : BLANCO); reg('voltios ' + nombre, x, y, w, H);
    pinta(x, y, e, a, () => { const caja = () => rr(-w / 2, -H / 2, w, H, r), q = o.pico; g.lineJoin = 'round'; g.strokeStyle = lleno ? FILO : col; g.lineWidth = px * 0.14; sombra(); caja(); g.stroke(); nada();
      const pico = () => { const dx = (q.x - x) / e, dy = (q.y - y) / e, b = q.base; g.beginPath(); if (q.lado === 'x') { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r + b, H / 2 - r - b); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } else { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + b, s1 * (H / 2 - 4)); } g.closePath(); };
      if (q) { pico(); g.stroke(); } caja(); g.fillStyle = lleno ? relleno(col, -H / 2, H / 2) : '#0b0d12'; g.fill(); if (lleno) canto(w, H, r); if (q) { pico(); g.fill(); }
      txt(nombre, 0, -H / 2 + p2 * 1.10, p2, T1); txt(s, 0, H / 2 - px * 0.20, px, T1); });
  }
  function trampa(t) {
    const fin = TB.ventana - 0.14; capsula(540, 506, 'TRAMPA DE EXAMEN', { a: win(t, T.trampa - 0.02, T.cizalla - 0.04, 0.05, 0.10), px: 118, col: ORO, lleno: true, alto: 1.22, e: golpe(t, T.trampa - 0.02, 0.28, 1.4) });
    const c0 = TB.columna[0], g1 = TB.gira + 0.10; capsula(724, 1450, 'CIZALLA\nAISLANTE', { a: win(t, T.la8 - 0.02, c0 + 0.12, 0.05, 0.12), px: 112, col: NARANJA, lleno: true, alto: 1.24, r: 34, e: golpe(t, T.la8 - 0.02) * (1 + toque(t, T.aislante8, 0.05)) });
    const n = S.bloques(t).n; if (t > c0 && t < fin) { const q = ancla('columna', t), llena = n >= 24.99, v = Math.max(1, Math.floor(n + 1e-6)), px = mx(108, 128, eO(pr(t, TB.columna[1] - 0.05, 0.20))), tapa = win(t, g1 + 0.12, TB.uno - 0.16, 0.14, 0.14); if (q) { const m = ppm('columna', t), H = px * 1.62, w = ancho('≈ 25.000 V', px) + px * 0.72, x = Math.max(q.x + 0.14 * m + 30 + w / 2, 44 + w / 2);
      voltios(Math.min(x, 1036 - w / 2), Math.max(q.y + 0.10 * m, 434 + H / 2), 'CIZALLA AISLANTE', (llena ? '≈ ' : '') + v + '.000 V', { wt: '≈ 25.000 V', a: win(t, c0, fin, 0.05, 0.10) * (1 - tapa), px, col: NARANJA, lleno: llena, e: golpe(t, c0) * (1 + toque(t, TB.columna[1], 0.13) + toque(t, T.voltios, 0.04)), pico: { x: q.x + 0.10 * m, y: Math.max(q.y + 0.10 * m, 434 + H / 2), lado: 'x', base: 22 } }); } }
    const c = TB.caeUno - 0.04, u = TB.extractor - 0.10; placa(492, 1500, 'EXTRACTOR DE FUSIBLES', null, { px: 108, a: win(t, u, Math.min(c, TB.uno + 0.10), 0.05, 0.12), e: golpe(t, u) * (1 + toque(t, T.fusibles8, 0.05)) });      // se quita antes de que caiga el bloque: hay que verlo en el suelo
    const b = win(t, c, fin, 0.04, 0.10), q = b > 0.005 && ancla('bloque', t); if (q) { const m = ppm('bloque', t), px = 128, H = px * 1.62, w = ancho('1.000 V', px) + px * 0.72; voltios(cl(q.x + 0.10 * m + w / 2, 44 + w / 2, 940 - w / 2), q.y - 0.30 * m - H / 2, 'EXTRACTOR', '1.000 V', { a: b, px, col: ROJO, tinta: '#fff', e: golpe(t, c, 0.26, 1.5) * (1 + toque(t, T.mil2, 0.12)), pico: { x: q.x, y: q.y - 0.03 * m, lado: 'y', base: 28 } }); }      // por encima del bloque: lo que tiene que verse es lo pequeño que es
  }
  // ---------------------------------------------------------------- 9 · ¿QUÉ HARÍAS PRIMERO?, en letras grandes, palabra a palabra, en el sitio de los subtítulos (esas palabras no los llevan); y COMENTA
  function pregunta(t) {
    const t1 = TB.vuelve + 0.02, p0 = TB.helada - 0.06, m = t > p0 && t < t1 && ancla('casaMano', t);
    if (m) { const px = 80, w = anchoC('PEGADO', px, 0.80); capsula(Math.max(44 + w / 2, m.x + 10), m.y - 190, 'PEGADO', { n: 'pegado casa', a: win(t, p0, t1), px, col: ROJO, lleno: true, tinta: '#fff', alto: 1.24, icw: 0.80, ic: p => rayo(p * 0.0088, '#fff'), e: golpe(t, p0) * (1 + toque(t, T.que9, 0.10)), pico: { x: Math.max(m.x, 62), y: m.y - 26, base: 22 } }); }      // el mismo del segundo 0
    if (t < T.que9 - 0.05 || t > TB.golpe) return;
    for (const [y, tope, ps] of [[300, 176, [['¿QUÉ', T.que9, BLANCO], ['HARÍAS', T.harias, BLANCO]]], [462, 196, [['PRIMERO?', T.primero, NARANJA]]]]) {
      const todo = ps.map(q => q[0]).join(' '), px = Math.min(tope, 96000 / ancho(todo, 100)), hueco = ancho(' ', px) * 1.15, W = ps.reduce((q, [w]) => q + ancho(w, px), 0) + hueco * (ps.length - 1); let x = 540 - W / 2;
      for (const [w, u, c] of ps) { const l = ancho(w, px); letras(w, x + l / 2, y, px, c, win(t, u - 0.02, t1, 0.04, 0.10), golpe(t, u - 0.02, 0.22, 1.25), w, true); x += l + hueco; }
    }
    capsula(490, 1560, 'COMENTA', { a: win(t, T.primero + 0.12, Math.max(TB.vuelve + 0.06, Math.min(T.primero + 0.80, TB.vuelve + 0.26)), 0.05, 0.08), px: 112, col: BLANCO, lleno: true, alto: 1.2, icw: 1.2, ic: p => { g.translate(0, p * 0.02); globo(p / 74, NEGRO, BLANCO); }, e: golpe(t, T.primero + 0.12, 0.3, 0.4) * (1 + toque(t, T.comenta, 0.14)) });
  }
  // ---------------------------------------------------------------- 11 · ¡mándaselo!: un avión de papel sale de donde está quien mira, sin tocar la oferta, y se va con el dron hacia las puertas que se abren
  function manda(t) {
    const t0 = TB.seVa - 0.06, t1 = TB.abiertas + 0.10; if (t < t0 || t > t1) return; const z = sm(t0 + 0.06, t1, t), v = eO(pr(t, t0, 0.30)), P0 = [150, mx(2030, 1680, v)], P1 = [20, 600], P2 = [270, 520];      // por la izquierda y por encima de la cabeza del hombre, hacia el cielo
    const en1 = k => [0, 1].map(i => (1 - k) ** 2 * P0[i] + 2 * k * (1 - k) * P1[i] + k * k * P2[i]), [x, y] = en1(z), [xa, ya] = en1(Math.min(1, z + 0.02)), [xb, yb] = en1(Math.max(0, z - 0.02)), e = mx(2.0, 0.55, sm(0, 0.9, z));
    reg('avión', x, y, 100 * e, 100 * e); pinta(x, y, e, 1 - sm(t1 - 0.12, t1, t), () => avion(1), mx(-0.80, Math.max(-0.80, Math.atan2(ya - yb, xa - xb)), sm(0.02, 0.2, z)));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    gancho(t); fusibles(t); toques(t); banqueta(t); rescate(t); pinza(t); saca(t); trampa(t); pregunta(t); manda(t); g.restore();
  }
  return { dibujar };
}
