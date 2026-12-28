// RÓTULOS de «¡Abajo cortan la luz…!» (el neutro en la CGP), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, txt, rr, proj, T, S, P, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 330: nada entre 250 y 420. Nada por debajo de 1660 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado: AZUL = el neutro · ORO = las fases y lo del examen · ROJO ✗ = el fallo (el novato y los 400 V) · VERDE ✓ = bien hecho (la veterana). La oferta (frase 9) es 3D (letrero.js): aquí, nada.
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const AZUL = '#3FB6FF', ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF8A1E', VERDE = '#22E07A';
const FONDO = 'rgba(8,10,14,0.90)', CASCO = 'rgba(8,10,14,0.66)', FILO = 'rgba(8,10,14,0.94)';

export function makeRotulos(h) {
  const { g, rr, proj, T, S, P } = h, TB = S.TB;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.07, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.34, s0 = 0.45) => mx(s0, 1, bk(pr(t, t0, d), 2.1));                 // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.15) => (t < t0 || t > t0 + 4 * d ? 0 : k * Math.sin(Math.PI * (t - t0) / (2 * d)) * Math.exp(-(t - t0) * 5));       // un bote corto, y vuelve a su sitio
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  const ppm = (n, t) => { const v = P(n, t); return v ? 960 / (Math.tan(h.cam.fov * Math.PI / 360) * Math.max(0.5, h.cam.position.distanceTo(v))) : 100; };                 // px por metro donde está esa cosa
  const reg = (n, x, y, w, alto) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const txt = (s, x, y, px, col, al = 'center', fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [AZUL]: ['#7FD0FF', '#3FB6FF', '#2399EE'], [NARANJA]: ['#FFB057', '#FF8A1E', '#F2700A'], [VERDE]: ['#74F5AE', '#22E07A', '#12C465'], [ROJO]: ['#FF7467', '#FF4B3E', '#E93227'], [ORO]: ['#FFE07A', '#FFC83D', '#F3A528'], [BLANCO]: ['#FFFFFF', '#F6F8FA', '#DFE6EC'] };
  const relleno = (col, y0, y1) => (TINTA[col] ? grad(y0, y1, ...TINTA[col]) : col);
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { const k = g.getTransform().a || 1; g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const canto = (w, alto, r, m = 5) => { rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = grad(-alto / 2, alto * 0.1, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'); g.lineWidth = 3; g.stroke(); };
  const pinta = (x, y, e, a, f, gira = 0) => { if (a <= 0.005 || e <= 0.01) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); if (gira) g.rotate(gira); g.scale(e, e); f(); g.restore(); };
  const trazo = (col, w, f, borde = 7) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); f(); g.strokeStyle = CASCO; g.lineWidth = w + borde; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  // número en Bebas y su unidad, en minúsculas de verdad (Bebas no tiene): «340 m/s», «6 s». Las cifras van en casillas iguales: el cronómetro corre sin temblar
  const UK = 0.60, casilla = px => ancho('0', px), anchoN = (n, u, px) => [...n].reduce((s, c) => s + (/\d/.test(c) ? casilla(px) : ancho(c, px)), 0) + (u === 'V' ? px * 0.10 + ancho(u, px) : u ? px * 0.17 + ancho(u, px * UK, 'Inter', 800) : 0);
  const numero = (n, u, x, y, px, col) => { let q = x - anchoN(n, u, px) / 2; for (const c of n) { const d = /\d/.test(c), w = d ? casilla(px) : ancho(c, px); txt(c, q + w / 2, y, px, col); q += w; } if (u === 'V') txt(u, q + px * 0.10, y, px, col, 'left'); else if (u) txt(u, q + px * 0.17, y, px * UK, col, 'left', 'Inter', 800); };
  const es1 = v => (Math.floor(v * 10 + 1e-6) / 10).toFixed(1).replace('.', ',');

  const blando = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); };                  // el menor de los dos, sin esquina: el rótulo frena en vez de pararse en seco

  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const rayo = (s, col) => { g.beginPath(); [[8, -46], [-24, 6], [-3, 6], [-9, 46], [25, -10], [4, -10]].forEach(([x, y], i) => i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = col; g.lineWidth = 6 * s; g.stroke(); g.fill(); };
  const aspa = (r, k) => { g.lineCap = 'round'; g.strokeStyle = ROJO; g.lineWidth = r * 0.5; const a = cl(k * 2), b = cl(k * 2 - 1); if (a > 0) { g.beginPath(); g.moveTo(-r, -r); g.lineTo(-r + 2 * r * a, -r + 2 * r * a); g.stroke(); } if (b > 0) { g.beginPath(); g.moveTo(r, -r); g.lineTo(r - 2 * r * b, -r + 2 * r * b); g.stroke(); } };
  const visto = (r, k, col = VERDE) => { if (k <= 0) return; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.52; const a = cl(k * 2.6), b = cl(k * 1.625 - 0.625); g.beginPath(); g.moveTo(-r, r * 0.05); g.lineTo(-r + 0.68 * r * a, r * 0.05 + 0.72 * r * a); if (b > 0) g.lineTo(-0.32 * r + 1.34 * r * b, 0.77 * r - 1.52 * r * b); g.stroke(); };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -46, -28, 0, -46, 46])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -46, -28, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, -28, 0, -46, 46])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([54, 0, -28, 0, -33, 19])); g.fillStyle = AZUL; g.fill(); };

  // ---------------------------------------------------------------- las tres piezas
  // una cápsula: negra con borde de color, o llena. o: { px, col, lleno, e, a, ic(px), icw (en px de letra), n, pico: {x, y} (un pico hacia ese punto), num: [n, u], fijo }
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 80, col = o.col || BLANCO, ic = o.ic ? (o.icw ?? 1.05) * px : 0; if (a <= 0.005) return;
    const wt = o.num ? anchoN(o.fijo || o.num[0], o.num[1], px) : ancho(s, px), w = wt + ic + (o.aire ?? 0.8) * px, H = px * (o.alto ?? 1.36), r = o.r ?? H * 0.36, e = o.e ?? 1; reg(o.n || s, x, y, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y, e, a, () => {
      const caja = () => rr(-w / 2, -H / 2, w, H, r), pico = () => { const q = o.pico; g.beginPath(); { const lado = q.lado || 'y', dx = q.x - x, dy = q.y - y, b = q.base ?? px * 0.24; if (lado === 'y') { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - s1 * b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + s1 * b, s1 * (H / 2 - 4)); } else { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r, H / 2 - r); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } g.closePath(); } };
      const bw = Math.max(5, px * 0.075); g.lineJoin = 'round'; g.strokeStyle = o.lleno ? FILO : col; g.lineWidth = bw * 2; sombra(); caja(); g.stroke(); nada(); if (o.pico) { pico(); g.stroke(); } caja(); g.fillStyle = o.lleno ? relleno(col, -H / 2, H / 2) : '#0b0d12'; g.fill(); if (o.lleno) canto(w, H, r); if (o.pico) { pico(); g.fill(); }
      const cx = ic / 2; if (o.ic) { g.save(); g.translate(-w / 2 + (o.aire ?? 0.8) * px * 0.42 + ic * 0.45, 0); o.ic(px); g.restore(); }
      if (o.num) numero(o.num[0], o.num[1], cx, px * 0.352, px, o.lleno ? NEGRO : BLANCO); else txt(s, cx, px * 0.352, px, o.lleno ? NEGRO : BLANCO);
    });
  }
  const flecha = (x, y, ang, l, col) => pinta(x, y, 1, 1, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(-l, -l * 0.62); g.lineTo(-l, l * 0.62); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = CASCO; g.lineWidth = 9; g.stroke(); g.fillStyle = col; g.fill(); }, ang);

  // ---------------------------------------------------------------- 1 · abajo cortan la luz (pegado a la caja abierta) … y arriba, ¡revientan! (pegado a las guirnaldas)
  function gancho(t) {
    const fin = T.end - 0.30, otra = t > fin, a = otra ? sm(fin, fin + 0.06, t) : 1 - sm(T.quitado - 0.10, T.quitado + 0.06, t), q = a > 0.005 && ancla('cajaA', t); if (!q) return; const m = ppm('cajaA', t), px = 80, w = ancho('CORTAN LA LUZ', px) + px * 0.8;
    capsula(Math.min(940 - w / 2, q.x), q.y - 0.62 * m - 40, 'CORTAN LA LUZ', { a, px, col: BLANCO, e: (otra ? golpe(t, fin, 0.24) : 1) * (1 + toque(t, T.cortan, 0.07)), pico: { x: Math.min(q.x, 880), y: q.y - 0.36 * m, base: px * 0.3 } });
    const t0 = T.revientan - 0.03, b = win(t, t0, T.quitado + 0.02, 0.05, 0.10); if (b <= 0.005) return; const u = t - t0, A = Math.exp(-u * 6), s = '¡REVIENTAN!', p2 = 178, x = 540 + 16 * A * Math.sin(u * 90), y = 640 + 12 * A * Math.sin(u * 117 + 1); reg(s, x, y, ancho(s, p2) + 60, p2 * 0.86);
    pinta(x, y, golpe(t, t0, 0.24, 1.5) * (1 + toque(t, T.bombillas, 0.06)), b, () => { const z = p2 * 0.35; g.font = `400 ${p2}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; sombra(26, 10, 'rgba(0,0,0,0.6)'); g.strokeStyle = NEGRO; g.lineWidth = 34; g.strokeText(s, 0, z); nada(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeText(s, 0, z); g.fillStyle = grad(-z, z, '#FF8A6B', '#FF4B3E', '#E0231B'); g.fillText(s, 0, z); }, -0.035);
  }
  // ---------------------------------------------------------------- 2 · lo que tiene en la mano: el NEUTRO. Y lo ha quitado el primero
  function neutro(t) {
    const t1 = T.sin3 - 0.03, q = t > T.primero2 - 0.1 && t < t1 && ancla('novatoPieza', t); if (!q) return; const px = 138, w = ancho('EL NEUTRO', px) + px * 0.8, x = cl(q.x + 60 + w / 2, 44 + w / 2, 940 - w / 2), y = cl(q.y + 210, 1180, 1462);
    capsula(x, y, 'EL NEUTRO', { a: win(t, T.neutro - 0.12, t1), px, col: AZUL, lleno: true, alto: 1.2, e: golpe(t, T.neutro - 0.12) * (1 + toque(t, T.neutro + 0.5, 0.05)), pico: { x: q.x + 6, y: q.y + 58, base: 30 } });
    capsula(x, y + 141, 'EL PRIMERO', { n: 'el primero', a: win(t, T.primero2 - 0.03, t1), px: 84, col: ROJO, icw: 1.0, ic: p => aspa(p * 0.30, eO(pr(t, T.primero2 + 0.05, 0.2))), e: golpe(t, T.primero2 - 0.03) });
  }
  // ---------------------------------------------------------------- 3 · el contador de voltios, colgado de la lámpara: 230 … 400
  function voltios(t) {
    const t0 = TB.v230, t1 = T.pregunta4 + 0.14, a = win(t, t0, t1, 0.06, 0.12), q = a > 0.005 && ancla('piso', t); if (!q) return; const v = t < TB.pum ? S.volt('A', 2, 2, t) : 400, k = cl((v - 230) / 170), px = mx(150, 176, eO(k)), W = anchoN('400', 'V', px) + px * 1.75, tem = 7 * k * (1 - sm(TB.pum + 0.1, TB.pum + 0.5, t));
    const x = cl(q.x + tem * Math.sin(t * 97), 44 + W / 2, 1036 - W / 2), y0 = Math.max(q.y - 0.42 * ppm('piso', t), 452 + px * 0.62), y = mx(y0, Math.min(y0, 452 + px * 0.62), sm(0.02, 0.45, k)) + tem * Math.sin(t * 131 + 1);
    capsula(x, y, '', { n: 'voltios', a, px, col: k > 0.55 ? ROJO : k > 0.02 ? NARANJA : BLANCO, lleno: k > 0.97, alto: 1.2, num: [String(Math.round(v)), 'V'], fijo: '400', icw: 0.80, ic: p => rayo(p * 0.0098, k > 0.97 ? NEGRO : ORO), e: golpe(t, t0) * (1 + toque(t, TB.v400, 0.12) + toque(t, TB.pum, 0.14)), pico: { x: q.x, y: Math.min(q.y - 84, y + px * 0.95), base: px * 0.2 } });
  }
  // ---------------------------------------------------------------- 4 · PREGUNTA DE EXAMEN, y las tres fases: cada letra, en su columna de pisos, cuando se apaga
  function examen(t) {
    const t0 = T.pregunta4 + 0.12; capsula(540, 640, 'PREGUNTA DE EXAMEN', { a: win(t, t0, T.primero4 + 0.02), px: 116, col: ORO, lleno: true, alto: 1.24, e: golpe(t, t0) * (1 + toque(t, T.examen, 0.06)) });
    { const u0 = T.primero4 - 0.03, u1 = T.r4 - 0.04, uf = T.fases4 - 0.30, a = win(t, u0, u1, 0.06, 0.10), q = a > 0.005 && ancla('cajaB', t); if (q) { const m = ppm('cajaB', t), px = 92, w = ancho('PRIMERO', px) + px * 1.85, x = cl(q.x, 60 + w / 2, 940 - w / 2), y = cl(q.y - 0.62 * m - 118, 700, 1160);
      capsula(x, y, 'PRIMERO', { n: 'primero ✓', a, px, col: VERDE, icw: 1.0, ic: p => visto(p * 0.34, eO(pr(t, u0 + 0.08, 0.24))), e: golpe(t, u0), pico: { x: cl(q.x, 60, 1000), y: Math.max(y + 90, q.y - 0.36 * m), base: 26 } });
      const p2 = 138, w2 = ancho('LAS FASES', p2) + p2 * 0.8; capsula(cl(q.x, 50 + w2 / 2, 950 - w2 / 2), y - 157, 'LAS FASES', { n: 'las fases', a: win(t, uf, u1, 0.06, 0.10), px: p2, col: ORO, lleno: true, alto: 1.2, e: golpe(t, uf) }); } }
    const t1 = T.ultimo - 0.10; [['R', T.r4], ['S', T.s4], ['T', T.t4]].forEach(([L, tv], i) => { const u0 = tv - 0.03, a = win(t, u0, t1, 0.05, 0.12), q = a > 0.005 && ancla('col' + i + 'B', t); if (!q) return; ficha(cl(q.x, 130, 950), cl(q.y - 60, 520, 720), 176, L, ORO, { a, on: t < u0 + 0.40 ? 1 : 0, e: golpe(t, u0, 0.3, 1.5) * (1 + toque(t, u0 + 0.28, 0.08)), n: 'fase ' + L }); });
  }
  // una ficha redonda con su letra: la misma en la fachada, en la caja y en la pregunta
  function ficha(x, y, d, L, col, o = {}) { const a = cl(o.a ?? 1), e = o.e ?? 1, on = o.on ?? 1; if (a <= 0.005) return; reg(o.n || L, x, y, d * Math.min(1, e), d * Math.min(1, e)); pinta(x, y, e, a, () => { sombra(18, 6); g.beginPath(); g.arc(0, 0, d / 2 + 5, 0, 7); g.fillStyle = FILO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, d / 2, 0, 7); g.fillStyle = on > 0.5 ? relleno(col, -d / 2, d / 2) : '#0b0d12'; g.fill(); g.lineWidth = d * 0.05; g.strokeStyle = on > 0.5 ? 'rgba(255,255,255,0.55)' : col; g.beginPath(); g.arc(0, 0, d / 2 - d * 0.045, 0, 7); g.stroke(); const px = d * 0.80; txt(L, 0, px * 0.352, px, on > 0.5 ? NEGRO : BLANCO); }); }
  // ---------------------------------------------------------------- 5 · y el neutro, el ÚLTIMO
  function ultimo(t) {
    const t0 = T.neutro5 - 0.03, t1 = T.en6 + 0.17, a = win(t, t0, t1, 0.06, 0.12); if (a <= 0.005) return; const enMano = sm(TB.qN - 0.05, TB.qN + 0.10, t), c = ancla('huecoB_N', t), p = ancla('vetPieza', t) || c; if (!c || !p) return; const q = { x: mx(c.x, p.x, enMano), y: mx(c.y, p.y, enMano) };
    const px = 128, s = 'EL ÚLTIMO', w = ancho(s, px) + px * 1.86, k = win(t, T.ultimo - 0.03, t1, 0.06, 0.12), y = cl(q.y + 230, 1300, 1530), x = cl(q.x, 48 + w / 2, 940 - w / 2);
    capsula(x, y, s, { a: k, px, col: AZUL, lleno: true, alto: 1.2, icw: 1.06, ic: p => { g.beginPath(); g.arc(0, 0, p * 0.47, 0, 7); g.fillStyle = NEGRO; g.fill(); visto(p * 0.25, eO(pr(t, T.ultimo + 0.10, 0.26))); }, e: golpe(t, T.ultimo - 0.03), pico: { x: q.x, y: q.y + 74, base: 30 } }); if (k < 0.6 && t < T.ultimo + 0.3) ficha(cl(q.x, 100, 880), q.y + 150, 128, 'N', AZUL, { a: a * (1 - k), e: golpe(t, t0), n: 'N caja' });
  }
  // ---------------------------------------------------------------- 6 · la CGP, de frente: el neutro, a la izquierda de las fases
  function caja(t) {
    const t0 = T.cgp - 0.04, t1 = T.y7 + 0.02; if (t < t0 - 0.1 || t > t1 + 0.1) return; const N = ancla('huecoB_N', t), R = ancla('huecoB_R', t), Z = ancla('huecoB_T', t); if (!N || !R || !Z) return; const m = ppm('cajaB', t), alto = 0.125 * m, b = win(t, T.izquierda - 0.06, TB.pulso0 - 0.02), tf = T.fases6 - 0.27, f = win(t, tf, t1 + 0.06), a = win(t, t0, tf + 0.01, 0.07, 0.14);
    const s1 = 'CGP', s2 = 'CAJA GENERAL DE PROTECCIÓN', p1 = 170, p2 = 62, w = ancho(s2, p2) + 70, H = 250, y = N.y - alto - 60 - H / 2; if (a > 0.005) reg('CGP', 540, y, w, H);
    pinta(540, y, golpe(t, t0) * (1 + toque(t, T.cgp + 0.4, 0.05)), a, () => { rr(-w / 2 - 6, -H / 2 - 6, w + 12, H + 12, 36); sombra(26, 9); g.fillStyle = FILO; g.fill(); nada(); rr(-w / 2, -H / 2, w, H, 30); g.fillStyle = relleno(ORO, -H / 2, H / 2); g.fill(); canto(w, H, 30); txt(s1, 0, 30, p1, NEGRO); txt(s2, 0, H / 2 - 27, p2, NEGRO); });
    // la flecha azul: sale de las fases y acaba en el hueco del neutro
    if (b > 0.005) { const k = eO(pr(t, T.izquierda - 0.06, 0.34)), ya = N.y + alto + 66, x1 = N.x + 8, x0 = mx(N.x + 40, Z.x, 0.72), xp = mx(x0, x1, k), px = 104, s = 'A LA IZQUIERDA', wl = ancho(s, px) + px * 0.8; g.save(); g.globalAlpha *= b; trazo(AZUL, 18, () => { g.moveTo(x0, ya); g.lineTo(Math.max(x1, xp + 30), ya); }, 10); flecha(Math.max(x1 - 26, xp - 10), ya, Math.PI, 58, AZUL); g.restore();
      const d = 1 + toque(t, T.izquierda + 0.3, 0.1); g.save(); g.globalAlpha *= b; const l = 0.056 * m * d, h2 = alto * 1.10 * d; g.lineJoin = 'round'; for (const [c, q] of [[CASCO, 20], [AZUL, 11]]) { rr(N.x - l, N.y - h2, 2 * l, 2 * h2, 16); g.strokeStyle = c; g.lineWidth = q; g.stroke(); } g.restore();
      capsula(cl(N.x + 40 + wl / 2 - 60, 48 + wl / 2, 940 - wl / 2), ya + 118, s, { a: b, px, col: AZUL, lleno: true, alto: 1.22, e: golpe(t, T.izquierda - 0.06) }); }
    const yF = N.y - alto - 206, f2 = f * sm(424, 452, yF); if (f2 > 0.005) { const yb = N.y - alto - 44, k = eO(pr(t, tf, 0.3)), xc = (R.x + Z.x) / 2, l = ((Z.x - R.x) / 2 + 0.05 * m) * k; g.save(); g.globalAlpha *= f2; trazo(ORO, 13, () => { g.moveTo(xc - l, yb + 30); g.lineTo(xc - l, yb); g.lineTo(xc + l, yb); g.lineTo(xc + l, yb + 30); }, 9); g.restore(); capsula(xc, yb - 92, 'FASES', { a: f2, px: 116, col: ORO, lleno: true, alto: 1.2, e: golpe(t, tf) * (1 + toque(t, T.fases6, 0.06)), pico: { x: xc, y: yb - 10, base: 26 } }); }
  }
  // ---------------------------------------------------------------- 7 · el pulso lleva su letra; llega al centro de transformación: AQUÍ NACE
  function nace(t) {
    const q = ancla('pulso', t), p = S.pulso(t); if (q && p && t < TB.pulso1) { const a = p.a * (1 - sm(TB.pulso1 - 0.16, TB.pulso1 - 0.02, t)); ficha(q.x, Math.max(q.y - 118, 500), 104, 'N', AZUL, { a, n: 'N pulso', e: golpe(t, TB.pulso0) }); }
    const t0 = T.centro - 0.04, t1 = T.y8 - 0.16, a = win(t, t0, t1, 0.07, 0.14), c = a > 0.005 && ancla('ct', t); if (!c) return; const s = 'CENTRO DE TRANSFORMACIÓN', px = 88, w = ancho(s, px) + px * 0.8; capsula(cl(c.x, 48 + w / 2, 1032 - w / 2), Math.max(500, c.y), s, { a, px, col: ORO, e: golpe(t, t0) * (1 + toque(t, T.transformacion, 0.05)) });
    const u0 = TB.estrella, b = win(t, u0, t1), e = b > 0.005 && ancla('estrella', t); if (!e) return; const o = ancla('puntoEstrella', t) || e, p2 = 142, w2 = ancho('AQUÍ NACE', p2) + p2 * 1.86; capsula(cl(o.x - 60, 48 + w2 / 2, 940 - w2 / 2), Math.min(e.y + 470, 1500), 'AQUÍ NACE', { a: b, px: p2, col: AZUL, lleno: true, alto: 1.2, icw: 1.06, ic: p => { g.beginPath(); g.arc(0, 0, p * 0.47, 0, 7); g.fillStyle = NEGRO; g.fill(); txt('N', 0, p * 0.72 * 0.352, p * 0.72, '#7FD0FF'); }, e: golpe(t, u0), pico: { x: o.x, y: o.y + 34, base: 34 } });
  }
  // ---------------------------------------------------------------- 8 · la pregunta: las cuatro letras sobre sus piezas laten SIEMPRE las cuatro a la vez. Ni una pista: si la luz salta de una en una, alguna cae en «¿cuál pones PRIMERO?» (y era la N); y COMENTA, en blanco, que el azul es el neutro
  function pregunta(t) {
    const t1 = T.marca - 0.06; if (t < TB.letras8 - 0.1 || t > t1) return; const O = h.SIT.ORDEN, paso = 0.44, ph = (t - TB.pregunta) / paso, on = t > TB.pregunta + 0.30 ? (ph - Math.floor(ph) < 0.55 ? 1 : 0) : 0;
    O.forEach((L, i) => { const u0 = TB.letras8 + 0.07 * i, a = win(t, u0, TB.vuelve - 0.06, 0.06, 0.12), q = a > 0.005 && ancla('pieza_' + L, t); if (!q) return; const col = L === 'N' ? AZUL : ORO, m = ppm('pieza_' + L, t); ficha(q.x, q.y + 0.345 * m, Math.min(112, 0.165 * m), L, col, { a: a * (1 - sm(1590, 1660, q.y + 0.345 * m)), on, e: golpe(t, u0) * (1 + 0.08 * on * (1 - cl((ph - Math.floor(ph)) / 0.55))), n: 'pieza ' + L }); });
    const tq = TB.pregunta, a = win(t, tq, t1), px = 114, s1 = '¿CUÁL PONES', s2 = 'PRIMERO?', w = Math.max(ancho(s1, px), ancho(s2, px * 1.5)) + 90, H = px * 2.75, y = 594; if (a > 0.005) { reg('pregunta', 540, y, w, H); pinta(540, y, golpe(t, tq) * (1 + toque(t, T.primero8, 0.07)), a, () => { rr(-w / 2 - 6, -H / 2 - 6, w + 12, H + 12, 40); sombra(28, 10); g.fillStyle = FILO; g.fill(); nada(); rr(-w / 2, -H / 2, w, H, 34); g.fillStyle = relleno(BLANCO, -H / 2, H / 2); g.fill(); canto(w, H, 34); txt(s1, 0, -H / 2 + px * 1.05, px, NEGRO); txt(s2, 0, H / 2 - px * 0.34, px * 1.5, '#D8231B'); }); }
    const tc = TB.comenta; capsula(540, 826, 'COMENTA', { a: win(t, tc, t1, 0.05, 0.12), px: 100, col: BLANCO, lleno: true, alto: 1.2, icw: 1.2, ic: p => { g.translate(0, p * 0.02); globo(p / 74, NEGRO, BLANCO); }, e: golpe(t, tc, 0.3, 0.4) * (1 + toque(t, T.comenta + 0.38, 0.07)) });
  }
  // ---------------------------------------------------------------- 10 · ¡mándaselo!: el avión de papel acompaña a la chispa que vuelve a la primera casa
  function manda(t) {
    const t0 = T.mandaselo - 0.02, t1 = TB.tirada - 0.02, a = win(t, t0, t1, 0.06, 0.16); if (a <= 0.005) return; const px = 150, s = '¡MÁNDASELO!', y = 1455, x = 480, v = e3(pr(t, t0 + 0.05, 0.5)), des = pr(t, T.contigo + 0.02, t1 - T.contigo - 0.02), ax = mx(806, 868, eO(v)) + 10 * v * Math.sin((t - t0) * 7) - 900 * des ** 2, ay = y - mx(70, 118, eO(v)) + 9 * v * Math.sin((t - t0) * 5) - 560 * des ** 1.6, gi = mx(-0.25, -0.32, v) - 2.3 * sm(0, 0.35, des) + 0.05 * Math.sin((t - t0) * 6);
    capsula(x, y, s, { n: 'mándaselo', a, px, col: ORO, lleno: true, alto: 1.22, aire: 0.7, e: golpe(t, t0) * (1 + toque(t, T.contigo, 0.07)) }); if (v > 0.02) { reg('avión', ax, ay, 140, 130); pinta(ax, ay, 1.45 * sm(0, 0.3, v) * (1 - 0.55 * des), a, () => avion(1), gi); }
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    gancho(t); neutro(t); voltios(t); examen(t); ultimo(t); caja(t); nace(t); pregunta(t); manda(t); g.restore();
  }
  return { dibujar };
}
