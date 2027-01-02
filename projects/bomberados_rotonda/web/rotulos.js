// RÓTULOS de «La rotonda» (anuncio), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, cam, SIT, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 244–330: nada entre 250 y 420. Nada por debajo de 1660 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado (cápsula NEGRA, borde de color): ROJO = peligro, lo que no · VERDE = hecho · ORO = mira aquí y la pregunta · BLANCO = comenta. La oferta (frase 9) es 3D (lona.js): aquí, nada.
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF8A1E', VERDE = '#22E07A';
const FILO = 'rgba(8,10,14,0.94)', XD = 940, YB = 1652;                                                                          // topes de la derecha (los botones de Instagram) y de abajo

export function makeRotulos(h) {
  const { g, rr, proj, T, S, P, SIT } = h, TB = S.TB;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.06, b = 0.11) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.30, s0 = 0.45) => mx(s0, 1, bk(pr(t, t0, d), 2.1));                    // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.15) => (t < t0 || t > t0 + 4 * d ? 0 : k * Math.sin(Math.PI * (t - t0) / (2 * d)) * Math.exp(-(t - t0) * 5));       // un bote corto, y vuelve a su sitio
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t, dy = 0) => { try { const v = P(n, t); if (v) v.y += dy; return en(v); } catch (e) { return null; } };
  const reg = (n, x, y, w, alto) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px) => { g.font = `400 ${px}px Bebas`; return g.measureText(s).width; };
  const txt = (s, x, y, px, col) => { g.font = `400 ${px}px Bebas`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(s, x, y); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [NARANJA]: ['#FFB057', '#FF8A1E', '#F2700A'], [VERDE]: ['#74F5AE', '#22E07A', '#12C465'], [ROJO]: ['#FF7467', '#FF4B3E', '#E93227'], [ORO]: ['#FFE07A', '#FFC83D', '#F3A528'], [BLANCO]: ['#FFFFFF', '#F6F8FA', '#DFE6EC'] };
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { const k = g.getTransform().a || 1; g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const pinta = (x, y, e, a, f, gira = 0) => { if (a <= 0.005 || e <= 0.01) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); if (gira) g.rotate(gira); g.scale(e, e); f(); g.restore(); };
  const menor = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); }, mayor = (a, b, k) => -menor(-a, -b, k);      // el menor (o el mayor) de los dos, sin esquina: el rótulo frena en vez de pararse en seco

  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const visto = (r, k, col) => { if (k <= 0) return; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.52; const a = cl(k * 2.6), b = cl(k * 1.625 - 0.625); g.beginPath(); g.moveTo(-r, r * 0.05); g.lineTo(-r + 0.68 * r * a, r * 0.05 + 0.72 * r * a); if (b > 0) g.lineTo(-0.32 * r + 1.34 * r * b, 0.77 * r - 1.52 * r * b); g.stroke(); };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -46, -28, 0, -46, 46])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -46, -28, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, -28, 0, -46, 46])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([54, 0, -28, 0, -33, 19])); g.fillStyle = NARANJA; g.fill(); };
  const punto = (r, t) => { const k = 0.5 + 0.5 * Math.cos(t * Math.PI * 2 * 1.5); g.fillStyle = ROJO; g.globalAlpha *= 0.45 + 0.55 * k; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };

  // ---------------------------------------------------------------- la pieza: cápsula negra con borde de color.   o: { px, col, e, a, ic(px), icw (en px de letra), der (icono a la derecha), n, tacha (0–1), pico: { x, y, lado, base } }   (\n: dos líneas)
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 100, col = o.col || BLANCO, ic = o.ic ? (o.icw ?? 1.05) * px : 0; if (a <= 0.005) return;
    const L = s.split('\n'), wt = Math.max(...L.map(q => ancho(q, px))), w = wt + ic + 0.8 * px, H = px * (1.36 + 0.92 * (L.length - 1)), r = Math.min(H * 0.36, 44), e = o.e ?? 1, sg = o.der ? -1 : 1; reg(o.n || s.replace(/\n/g, ' '), x, y, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y, e, a, () => {
      const caja = () => rr(-w / 2, -H / 2, w, H, r), pico = () => { const q = o.pico; g.beginPath(); { const lado = q.lado || 'y', dx = q.x - x, dy = q.y - y, b = q.base ?? px * 0.24; if (lado === 'y') { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - s1 * b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + s1 * b, s1 * (H / 2 - 4)); } else { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r + b * 0.4, H / 2 - r - b * 0.4); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } g.closePath(); } };
      const bw = Math.max(6, px * 0.085); g.lineJoin = 'round'; g.lineCap = 'round'; sombra(); g.strokeStyle = col; g.lineWidth = bw * 2; caja(); g.stroke(); nada(); if (o.pico) { pico(); g.stroke(); } g.fillStyle = '#0b0d12'; caja(); g.fill(); if (o.pico) { pico(); g.fill(); }
      if (o.ic) { g.save(); g.translate(sg * (-w / 2 + 0.336 * px + ic * 0.45), 0); o.ic(px); g.restore(); }
      L.forEach((q, i) => txt(q, sg * ic / 2, px * (0.352 + 0.92 * (i - (L.length - 1) / 2)), px, BLANCO));
      if (o.tacha > 0) { const l = (wt / 2 + px * 0.10), z = -l + 2 * l * o.tacha; g.lineCap = 'round'; for (const [c, k] of [['#0b0d12', 0.24], [ROJO, 0.13]]) { g.strokeStyle = c; g.lineWidth = px * k; g.beginPath(); g.moveTo(sg * ic / 2 - l, px * 0.13); g.lineTo(sg * ic / 2 + z, px * 0.13 - px * 0.26 * o.tacha); g.stroke(); } }
    });
  }
  const anchoC = (s, px, icw = 0) => Math.max(...s.split('\n').map(q => ancho(q, px))) + (0.8 + icw) * px;                 // lo que mide esa cápsula
  // letras grandes, con contorno negro y filo blanco
  const letras = (s, x, y, px, c, a, e, n) => { if (a <= 0.005) return; reg(n || s, x, y, ancho(s, px) + 40, px * 0.80); pinta(x, y, e, a, () => { const z = px * 0.35; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; sombra(26, 10, 'rgba(0,0,0,0.6)'); g.strokeStyle = NEGRO; g.lineWidth = px * 0.17; g.strokeText(s, 0, z); nada(); g.strokeStyle = '#fff'; g.lineWidth = px * 0.045; g.strokeText(s, 0, z); g.fillStyle = grad(-z, z, ...TINTA[c]); g.fillText(s, 0, z); }); };
  const aspa = (r, k, col) => { g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.5; const a = cl(k * 2), b = cl(k * 2 - 1); if (a > 0) { g.beginPath(); g.moveTo(-r, -r); g.lineTo(-r + 2 * r * a, -r + 2 * r * a); g.stroke(); } if (b > 0) { g.beginPath(); g.moveTo(r, -r); g.lineTo(r - 2 * r * b, -r + 2 * r * b); g.stroke(); } };
  const FIN = T.end - 0.30, dentro = t => t > FIN, pV = (x, y, z) => en(h.V3(x, y, z)), M = h.M;                      // el último fotograma enlaza con el primero: los rótulos del gancho, enteros

  const tope = (x, w) => menor(mayor(x, 44 + w / 2, 8), XD - w / 2, 8);                                                        // que no se salga por los lados
  // ---------------------------------------------------------------- 1 · ¡AQUÍÍÍ! (la persona de la azotea) y VUELTA 7 → 8 (el camión). Enteros en t = 0 y en el último fotograma
  function gancho(t) {
    const foto = typeof window !== 'undefined' && window.FOTO, otra = dentro(t), c = S.cuento(t), a = otra ? sm(FIN, FIN + 0.06, t) : 1 - sm(TB.baja + 0.06, TB.baja + 0.20, t); if (a <= 0.005) return; const ent = otra ? golpe(t, FIN, 0.22) : 1;
    const p = ancla('cabeza', t), q = ancla('camion', t, 0.3); if (foto) return;
    if (p) { const px = 132, s = '¡AQUÍÍÍ!', w = anchoC(s, px), te = 5 * Math.sin(c * 26) * sm(0, 0.1, c); capsula(tope(p.x - 250, w) + te, menor(p.y + 330, YB - px * 0.68, 8), s, { a, px, col: ROJO, e: ent * (1 + toque(t, T.casa - 0.02, 0.15)), pico: { x: p.x - 66, y: p.y + 150, base: 26 } }); }
    if (q) { const n = !otra && c >= T.vueltas - 0.02 ? 8 : 7, px = 112, s = 'VUELTA ' + n, w = anchoC(s, px); capsula(tope(q.x, w), mayor(q.y - 150, 436 + px * 0.68, 8), s, { a, px, col: ORO, e: ent * (1 + toque(t, T.vueltas - 0.02, 0.22)), pico: { x: q.x, y: q.y - 8, base: 24 }, n: 'VUELTA' }); }
  }
  // ---------------------------------------------------------------- 2 · GPS ✗ (la pantalla negra)
  function gps(t) { const t0 = TB.toca - 0.02, a = win(t, t0, Math.min(TB.cien - 0.12, T.han + 0.55)), q = a > 0.005 && ancla('nav', t); if (!q) return; const px = 120, s = 'GPS', w = anchoC(s, px, 0.95); capsula(tope(q.x + 30, w), menor(q.y + 250, YB - px * 0.68, 8), s, { a, px, col: ROJO, e: golpe(t, t0), icw: 0.95, der: true, ic: p => aspa(p * 0.26, pr(t, t0 + 0.08, 0.24), ROJO), pico: { x: q.x, y: q.y + 34, base: 24 } }); }
  // ---------------------------------------------------------------- 3 · 100 VECES (el camión) · ¡ERA AQUÍ! (la casa, que pasa por detrás)
  function veces(t) {
    { const t0 = TB.cien, a = win(t, t0, TB.suelta - 0.05), q = a > 0.005 && en(h.V3(...S.enCamion(t, [3.0, 1.25, -1.25]))); if (q) { const px = 128, s = '100 VECES', w = anchoC(s, px); capsula(tope(q.x, w), menor(q.y + 130, YB - px * 0.68, 8), s, { a, px, col: ORO, e: golpe(t, t0) * (1 + toque(t, TB.veces, 0.14)) }); } }
    { const t0 = TB.pasa - 0.05, a = win(t, t0, TB.suelta + 0.10), q = a > 0.005 && pV(0, SIT.CASA.alto + 1.2, SIT.CASA.z1); if (q && q.x > -300 && q.x < 1380) { const px = 116, s = '¡ERA AQUÍ!', w = anchoC(s, px); capsula(tope(q.x, w), 436 + px * 0.68 + 6, s, { a, px, col: ROJO, e: golpe(t, t0), pico: Math.abs(q.x - tope(q.x, w)) > w * 0.42 ? { x: cl(q.x, 60, 1020), y: 436 + px * 0.68 + 30, lado: 'x', base: 24 } : null }); } }
  }
  // ---------------------------------------------------------------- 4 · LEES ✓ SUBRAYAS ✓ REPASAS ✓ … RECONOCES TODO
  function lee(t) {
    const t1 = TB.reco - 0.02; for (const [i, s, t0] of [[0, 'LEES', TB.lee], [1, 'SUBRAYAS', TB.subr], [2, 'REPASAS', TB.repa]]) { const px = 96, a = win(t, t0, t1), w = anchoC(s, px, 0.95); capsula(64 + w / 2, 1318 + i * 138, s, { a, px, col: ORO, e: golpe(t, t0), icw: 0.95, der: true, ic: p => visto(p * 0.30, eO(pr(t, t0 + 0.08, 0.22)), VERDE) }); }
    { const t0 = TB.reco, a = win(t, t0, TB.cierra + 0.05), px = 120, s = 'TE SUENA TODO', w = anchoC(s, px); if (a > 0.005) capsula(tope(500, w), 1490, s, { a, px, col: ORO, e: golpe(t, t0) * (1 + toque(t, TB.todo, 0.12)) }); }
  }
  // ---------------------------------------------------------------- 5 · EN BLANCO (la cabeza)
  function blanco(t) { const t0 = TB.blanco + 0.10, a = win(t, t0, TB.aparta - 0.05), q = a > 0.005 && ancla('cabeza_ella', t); if (!q) return; const px = 130, s = 'EN BLANCO', w = anchoC(s, px); capsula(tope(q.x + 10, w), menor(q.y + 560, YB - px * 0.68, 8), s, { a, px, col: ROJO, e: golpe(t, t0) * (1 + toque(t, T.recuerdas, 0.12)) }); }
  // ---------------------------------------------------------------- 6 · LEER ✗ (el libro, a un lado) · RECORDAR ✓ (el móvil)
  function recuerda(t) {
    { const t0 = Math.min(TB.aparta, T.leer - 0.24), a = win(t, t0, TB.enciende + 0.12), q = a > 0.005 && ancla('libro', t); if (q) { const px = 124, s = 'LEER', w = anchoC(s, px, 0.95); capsula(tope(q.x, w), menor(mayor(q.y - 210, 436 + px * 0.68, 8), YB - px * 0.68, 8), s, { a, px, col: ROJO, e: golpe(t, t0), icw: 0.95, der: true, ic: p => aspa(p * 0.26, pr(t, T.leer - 0.02, 0.22), ROJO), pico: { x: cl(q.x, 60, 1000), y: q.y - 20, base: 24 } }); } }
    { const t0 = T.recordar - 0.04, a = win(t, t0, TB.mal - 0.10), px = 128, s = 'RECORDAR', w = anchoC(s, px, 0.95); if (a > 0.005) capsula(tope(540, w), YB - px * 0.68 - 6, s, { a, px, col: VERDE, e: golpe(t, t0), icw: 0.95, der: true, ic: p => visto(p * 0.30, eO(pr(t, t0 + 0.08, 0.22)), VERDE) }); }
  }
  // ---------------------------------------------------------------- 7 · el aspa en la calle cortada · ¡SALIDA! (el camión, por la buena)
  const disco = (t, q, t0, t1, r, bien) => { const a = win(t, t0, t1, 0.04, 0.12); if (a <= 0.005 || !q) return; reg(bien ? '✓' : '✗', q.x, q.y, 2 * r, 2 * r); pinta(q.x, q.y, golpe(t, t0, 0.28, 0.3), a, () => { const c = bien ? VERDE : ROJO; sombra(16, 5); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#0b0d12'; g.fill(); nada(); g.lineWidth = r * 0.17; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r * 0.90, 0, 7); g.stroke(); if (bien) { g.translate(0, r * 0.03); visto(r * 0.46, eO(pr(t, t0 + 0.06, 0.22)), c); } else aspa(r * 0.38, pr(t, t0 + 0.06, 0.22), c); }); };
  function sale(t) {
    { const q = ancla('camion', t, 0.9); if (q && t > TB.mal - 0.1 && t < TB.alza + 0.9) { q.x = cl(q.x + 40, 770, 990); q.y = Math.max(436 + 62, q.y); disco(t, q, TB.mal + 0.04, TB.corr - 0.02, 58, false); } }
    { const t0 = TB.bien - 0.02, a = win(t, t0, TB.calles - 0.10), q = a > 0.005 && ancla('camion', t, 0.3); if (q) { const px = 128, s = '¡SALIDA!', w = anchoC(s, px, 0.95); capsula(tope(q.x, w), menor(mayor(q.y - 170, 436 + px * 0.68, 8), YB - 200, 8), s, { a, px, col: VERDE, e: golpe(t, t0), icw: 0.95, der: true, ic: p => visto(p * 0.30, eO(pr(t, t0 + 0.08, 0.22)), VERDE), pico: { x: cl(q.x, 60, 1000), y: q.y - 10, base: 24 } }); } }
  }
  // ---------------------------------------------------------------- 8 · la placa de la calle, sin nombre · ¿SIN GPS? · COMENTA
  function pregunta(t) {
    const FUE = TB.cae9 + 0.02;
    { const t0 = TB.calles, a = win(t, t0, FUE), q = a > 0.005 && pV(-3.6, 3.2, SIT.CASA.z1); if (q) { const e = golpe(t, t0), x = tope(q.x - 40, 430), y = menor(mayor(q.y - 20, 560, 8), 1180, 8); reg('CALLE', x, y, 410 * e, 190 * e); pinta(x, y, e, a, () => { sombra(20, 8); g.fillStyle = '#f2f4f7'; g.beginPath(); g.roundRect(-205, -95, 410, 190, 18); g.fill(); nada(); g.fillStyle = '#123a86'; g.beginPath(); g.roundRect(-191, -81, 382, 162, 12); g.fill(); g.strokeStyle = '#f2f4f7'; g.lineWidth = 5; g.beginPath(); g.roundRect(-179, -69, 358, 138, 8); g.stroke(); txt('CALLE', 0, -8, 62, '#f2f4f7'); txt('¿…?', 0, 56, 74, ORO); }); } }
    { const t0 = T.sin - 0.02; letras('¿SIN GPS?', 500, 1400, 210, ORO, win(t, t0, FUE), golpe(t, t0, 0.26, 1.4) * (1 + toque(t, T.gps8, 0.10)), '¿SIN GPS?'); }
    capsula(486, 1572, 'COMENTA', { a: win(t, TB.comenta, FUE + 0.10), px: 112, col: BLANCO, icw: 1.1, ic: p => { g.translate(0, p * 0.02); globo(p / 78, '#fff', NEGRO); }, e: golpe(t, TB.comenta, 0.28, 0.6) });
  }
  // ---------------------------------------------------------------- 10 · ¡mándaselo!: un avión de papel vuela de la oferta a la rotonda
  function manda(t) {
    const t0 = Math.max(T.mandaselo - 0.02, TB.vuelve + 0.10), t1 = T.rotondas + 0.05; if (t < t0 || t > t1 + 0.10) return;
    const k = pr(t, t0, t1 - t0), e = mx(1.0, 1.35, k) * bk(cl((t - t0) / 0.30)) * (1 - 0.7 * sm(t1 - 0.12, t1 + 0.08, t)), x = mx(250, 560, k) + 70 * Math.sin(Math.PI * k), y = 1560 - 190 * Math.sin(Math.PI * k) - 10 * Math.sin(Math.PI * 4 * k);
    reg('avión', x, y, 100 * e, 100 * e); pinta(x, y, e, 1 - sm(t1 - 0.10, t1 + 0.02, t), () => avion(1), -0.42 * Math.cos(Math.PI * k));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    gancho(t); gps(t); veces(t); lee(t); blanco(t); recuerda(t); sale(t); pregunta(t); manda(t); g.restore();
  }
  void e3; void M; return { dibujar };
}
