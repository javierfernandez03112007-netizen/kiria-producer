// RÓTULOS de «¡Pone TIRAR!», con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, cam, SIT, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 244–330: nada entre 250 y 420. Nada por debajo de 1660 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado (cápsula NEGRA, borde de color): ROJO = lo de siempre, empujar · VERDE = tirar, la otra forma · ORO = la plaza, mira aquí · NARANJA = jugar (la marca) · BLANCO = comenta. La oferta (frases 8 y 9) es 3D (lona.js): aquí, nada.
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF8A1E', VERDE = '#22E07A';
const XD = 940, YB = 1652;                                                                          // topes de la derecha (los botones de Instagram) y de abajo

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
  // un aro de rotulador alrededor de una placa (media anchura y media altura, en metros): se dibuja de un trazo
  function aro(n, t, t0, t1, mw, mh) {
    const a = win(t, t0, t1, 0.03, 0.14), c = a > 0.005 && P(n, t); if (!c) return; const q = [[-mw, -mh], [mw, -mh], [mw, mh], [-mw, mh]].map(([x, y]) => en(c.clone().add(h.V3(x, y, 0)))); if (q.some(p => !p)) return;
    const m = (i, j, k) => ({ x: mx(q[i].x, q[j].x, k), y: mx(q[i].y, q[j].y, k) }), o = { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 }, d = m(1, 2, 0.5), u = m(2, 3, 0.5), ax = d.x - o.x, ay = d.y - o.y, bx = u.x - o.x, by = u.y - o.y, fin = mx(0, 1.12, e3(pr(t, t0, 0.34))) * Math.PI * 2, N = 64;
    reg('aro ' + n, o.x, o.y, 2 * Math.abs(ax), 2 * Math.abs(by)); g.save(); g.globalAlpha *= a; g.lineCap = g.lineJoin = 'round'; for (const [col, w] of [['rgba(8,10,14,0.85)', 24], [ORO, 13]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= N; i++) { const k = i / N * fin, f = 1 + 0.07 * (k / 7) + toque(t, t0 + 0.34, 0.05), A = k - 2.4, X = o.x + f * (ax * Math.cos(A) + bx * Math.sin(A)), Y = o.y + f * (ay * Math.cos(A) + by * Math.sin(A)); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } g.restore();
  }

  // ---------------------------------------------------------------- 1 · EMPUJAN, abajo; y el aro, en lo que pone la placa
  function portada(t) {
    { const t0 = TB.empujan, a = win(t, t0, TB.sube2 - 0.04), px = 124, s = 'EMPUJAN', w = anchoC(s, px); capsula(mayor(470, 44 + w / 2, 8), YB - px * 0.68 - 6, s, { a, px, col: ROJO, e: golpe(t, t0) * (1 + toque(t, T.puerta1, 0.05)) }); }
    aro('placaD', t, T.tirar - 0.06, TB.sube2 + 0.02, 0.62, 0.32);
  }
  // ---------------------------------------------------------------- 2 · SU PLAZA, colgada del letrero · TODOS, LO MISMO
  function cola(t) {
    { const t0 = TB.plaza, a = win(t, t0, TB.todos + 0.02), q = a > 0.005 && ancla('letrero', t, 0.30); if (q) { const px = 86, s = 'SU PLAZA', w = anchoC(s, px); capsula(cl(q.x - 60, 44 + w / 2, XD - w / 2), Math.max(q.y - 84, 430 + px * 0.68), s, { a, px, col: ORO, e: golpe(t, t0), pico: { x: q.x, y: q.y + 4, base: 20 } }); } }
    { const t0 = TB.mismo - 0.42, a = win(t, t0, TB.para - 0.66), px = 112, s = 'TODOS EMPUJANDO', w = anchoC(s, px); capsula(mayor(490, 44 + w / 2, 8), YB - px * 0.68 - 10, s, { a, px, col: ROJO, e: golpe(t, t0) * (1 + toque(t, T.siempre, 0.06)) }); }
  }
  // ---------------------------------------------------------------- 3 · ella lee la placa (el aro) y… ¡TIRA!
  function tira(t) {
    aro('placaD', t, TB.lee + 0.10, TB.tira - 0.30, 0.60, 0.30);
    const t0 = T.tira - 0.02, px = 250, w = ancho('¡TIRA!', px); letras('¡TIRA!', Math.max(500, 50 + w / 2), 1516, px, VERDE, win(t, t0, TB.mira4 + 0.16, 0.04, 0.12), golpe(t, t0, 0.24, 1.5));
  }
  // ---------------------------------------------------------------- 4 · FUERZA, tachada, encima de él · OTRA FORMA, a los pies de ella
  function forma(t) {
    { const t0 = TB.fuerza, a = win(t, t0, TB.otra + 0.16), q = a > 0.005 && ancla('el', t, 0.34); if (q) { const px = 92, s = 'FUERZA', w = anchoC(s, px); capsula(mayor(q.x - 10, 44 + w / 2, 8), Math.max(q.y - 74, 430 + px * 0.68), s, { a, px, col: ROJO, e: golpe(t, t0), tacha: e3(pr(t, t0 + 0.20, 0.22)) }); } }
    const t0 = TB.otra, a = win(t, t0, TB.corre + 0.44), px = 124, s = 'OTRA FORMA', w = anchoC(s, px, 0.95); capsula(Math.max(480, 44 + w / 2), YB - px * 0.68 - 26, s, { a, px, col: VERDE, e: golpe(t, t0) * (1 + toque(t, T.entrenar, 0.05)), icw: 0.95, ic: p => { g.translate(0, -p * 0.02); visto(p * 0.33, eO(pr(t, t0 + 0.10, 0.26)), VERDE); } });
  }
  // ---------------------------------------------------------------- 5 · encima de sus tótems: SOLO · 1 VS 1 · BATTLE ROYALE, EN DIRECTO
  function modos(t) {
    const pon = (s, n, t0, t1, px, col, dx = 0) => { const a = win(t, t0, t1), q = a > 0.005 && ancla(n, t); if (!q) return; const w = anchoC(s, px), H = px * 1.36, y = mayor(q.y - 34 - H / 2, 428 + H / 2, 10); capsula(menor(mayor(q.x + dx, 44 + w / 2, 8), 1036 - w / 2, 8), y, s, { a, px, col, e: golpe(t, t0), pico: q.y - y > H * 0.62 ? { x: q.x, y: q.y - 4, base: 22 } : null }); };
    pon('SOLO', 'totem_solo', T.solo - 0.04, TB.duelo + 0.10, 112, ORO); pon('1 VS 1', 'totem_duelo', T.otro - 0.16, TB.batalla + 0.16, 118, NARANJA); pon('BATTLE ROYALE', 'totem_batalla', T.contra - 0.02, TB.prueba + 0.02, 112, ROJO);
    { const t0 = TB.directo, a = win(t, t0, TB.prueba + 0.02), px = 104, s = 'EN DIRECTO', w = anchoC(s, px, 0.85); capsula(Math.max(470, 44 + w / 2), YB - px * 0.68 - 22, s, { a, px, col: ROJO, e: golpe(t, t0), icw: 0.85, ic: p => punto(p * 0.25, t - t0) }); }
  }
  // ---------------------------------------------------------------- 7 · el aro, en la otra placa · ¿Y TÚ? · COMENTA
  function ytu(t) {
    aro('placaF', t, T.tirar7 - 0.02, TB.mira7 + 0.30, 0.42, 0.20);
    { const t0 = TB.mira7 + 0.06, px = 218, w = ancho('¿Y TÚ?', px); letras('¿Y TÚ?', 52 + w / 2, 1372, px, ORO, win(t, t0, TB.marca + 0.16, 0.04, 0.12), golpe(t, t0, 0.24, 1.5)); }
    { const t0 = TB.comenta, a = win(t, t0, TB.marca + 0.16), px = 104, s = 'COMENTA', w = anchoC(s, px, 1.2); capsula(48 + w / 2, 1562, s, { a, px, col: BLANCO, e: golpe(t, t0) * (1 + toque(t, t0 + 0.42, 0.07)), icw: 1.2, ic: p => { g.translate(0, p * 0.02); globo(p / 74, BLANCO, NEGRO); } }); }
  }
  // ---------------------------------------------------------------- 10 · ¡mándaselo!: un avión de papel cruza por debajo de la oferta y se va, con el dron, a la cola de los que siempre empujan
  function manda(t) {
    const t0 = T.mandaselo - 0.02, t2 = Math.max(TB.casa + 1.10, T.siempre10 + 0.30); if (t < t0) return;
    { const t3 = T.siempre10 - 0.04, a = win(t, t3, Math.min(t3 + 1.35, T.end - 1.15), 0.05, 0.12), px = 104, s = 'SIEMPRE EMPUJA', w = anchoC(s, px); capsula(mayor(500, 44 + w / 2, 8), YB - px * 0.68 - 14, s, { a, px, col: ROJO, e: golpe(t, t3) * (1 + toque(t, T.empuja, 0.06)) }); }
    if (t > t2 + 0.10) return; const v = eO(pr(t, t0, 0.42)), z = e3(pr(t, TB.casa, t2 - TB.casa)), q = z > 0.3 ? ancla('cola_2', t) : null, b = q ? sm(0.35, 1, z) : 0;
    const w = 1 - Math.pow(1 - pr(t, t0, TB.casa - t0), 1.35), x0 = mx(80, 640, w), y0 = 1672 - 6 * Math.sin(Math.PI * 2.5 * w), x1 = x0 + 120 * Math.sin(Math.PI * z), y1 = y0 - 260 * z, x = q ? mx(x1, cl(q.x, 120, 900), b) : x1, y = Math.min(1674, q ? mx(y1, cl(q.y, 480, 1500), b) : y1), e = mx(1.0, 1.35, sm(0.05, 0.35, z)) * sm(0, 0.35, v) * (1 - 0.55 * z) * (1 - 0.7 * sm(t2 - 0.10, t2 + 0.06, t));
    reg('avión', x, y, 100 * e, 100 * e); pinta(x, y, e, 1 - sm(t2 - 0.04, t2 + 0.08, t), () => avion(1), -0.10 - 0.22 * Math.cos(Math.PI * 2.5 * w) * (1 - z) - 0.55 * sm(0.15, 0.80, z));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    portada(t); cola(t); tira(t); forma(t); modos(t); ytu(t); manda(t); g.restore();
  }
  void SIT; return { dibujar };
}
