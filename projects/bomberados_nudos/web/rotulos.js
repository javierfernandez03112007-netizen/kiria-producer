// RÓTULOS de «¡Sin atar!» (nudos), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 238–330: nada entre 250 y 420. Nada por debajo de 1660 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara ni de la forma de la cuerda.
// Colores con significado (cápsula NEGRA, borde de color): ROJO = suelto · NARANJA = las partes de la cuerda · AZUL = para qué más valen los nudos · ORO = la pregunta · BLANCO = comenta. La oferta (frase 8) es 3D (lona.js).
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, eO, bk, hz } from './estado.js';
export const ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF8A1E', VERDE = '#22E07A', AZUL = '#4FA8FF';
const FILO = 'rgba(8,10,14,0.94)', XD = 940, YB = 1652;                                              // topes de la derecha (los botones de Instagram) y de abajo

export function makeRotulos(h) {
  const { g, rr, proj, T, S, P } = h, TB = S.TB;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.06, b = 0.10) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.30, s0 = 0.45) => mx(s0, 1, bk(pr(t, t0, d), 2.1));                    // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.15) => (t < t0 || t > t0 + 4 * d ? 0 : k * Math.sin(Math.PI * (t - t0) / (2 * d)) * Math.exp(-(t - t0) * 5));       // un bote corto, y vuelve a su sitio
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  const reg = (n, x, y, w, alto) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px) => { g.font = `400 ${px}px Bebas`; return g.measureText(s).width; };
  const txt = (s, x, y, px, col) => { g.font = `400 ${px}px Bebas`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(s, x, y); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { const k = g.getTransform().a || 1; g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const pinta = (x, y, e, a, f, gira = 0) => { if (a <= 0.005 || e <= 0.01) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); if (gira) g.rotate(gira); g.scale(e, e); f(); g.restore(); };
  const menor = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); }, mayor = (a, b, k) => -menor(-a, -b, k);      // el menor (o el mayor) de los dos, sin esquina: el rótulo frena en vez de pararse en seco

  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const aspa = (r, k, col) => { g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.5; const a = cl(k * 2), b = cl(k * 2 - 1); if (a > 0) { g.beginPath(); g.moveTo(-r, -r); g.lineTo(-r + 2 * r * a, -r + 2 * r * a); g.stroke(); } if (b > 0) { g.beginPath(); g.moveTo(r, -r); g.lineTo(r - 2 * r * b, -r + 2 * r * b); g.stroke(); } };
  const visto = (r, k, col) => { if (k <= 0) return; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.52; const a = cl(k * 2.6), b = cl(k * 1.625 - 0.625); g.beginPath(); g.moveTo(-r, r * 0.05); g.lineTo(-r + 0.68 * r * a, r * 0.05 + 0.72 * r * a); if (b > 0) g.lineTo(-0.32 * r + 1.34 * r * b, 0.77 * r - 1.52 * r * b); g.stroke(); };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -43, -46, 43])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -43, -46, -11, 16, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, 16, 0, -46, 11, -46, 43])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([16, 0, -46, -11, -46, 11])); g.fillStyle = NARANJA; g.fill(); };

  // ---------------------------------------------------------------- la pieza: cápsula negra con borde de color.   o: { px, col, e, a, ic(px), icw (en px de letra), n, pico: { x, y, lado, base } }   (\n: dos líneas)
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 100, col = o.col || BLANCO, ic = o.ic ? (o.icw ?? 1.05) * px : 0; if (a <= 0.005) return;
    const L = s.split('\n'), wt = Math.max(...L.map(q => ancho(q, px))), w = wt + ic + 0.8 * px, H = px * (1.36 + 0.92 * (L.length - 1)), r = Math.min(H * 0.36, 44), e = o.e ?? 1; reg(o.n || s.replace(/\n/g, ' '), x, y, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y, e, a, () => {
      const caja = () => rr(-w / 2, -H / 2, w, H, r), pico = () => { const q = o.pico; g.beginPath(); { const lado = q.lado || 'y', dx = q.x - x, dy = q.y - y, b = q.base ?? px * 0.24; if (lado === 'y') { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - s1 * b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + s1 * b, s1 * (H / 2 - 4)); } else { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r + b * 0.4, H / 2 - r - b * 0.4); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } g.closePath(); } };
      const bw = Math.max(6, px * 0.085); g.lineJoin = 'round'; g.lineCap = 'round'; sombra(); g.strokeStyle = col; g.lineWidth = bw * 2; caja(); g.stroke(); nada(); if (o.pico) { pico(); g.stroke(); } g.fillStyle = '#0b0d12'; caja(); g.fill(); if (o.pico) { pico(); g.fill(); }
      if (o.ic) { g.save(); g.translate(-w / 2 + 0.336 * px + ic * 0.45, 0); o.ic(px); g.restore(); }
      L.forEach((q, i) => txt(q, ic / 2, px * (0.352 + 0.92 * (i - (L.length - 1) / 2)), px, BLANCO));
    });
  }
  const anchoC = (s, px, icw = 0) => Math.max(...s.split('\n').map(q => ancho(q, px))) + (0.8 + icw) * px;                 // lo que mide esa cápsula

  // ---------------------------------------------------------------- 1 · SIN ATAR, con el pico en la punta suelta: entera en t = 0 y en el último fotograma
  const FIN = T.end - 0.30;
  function sinAtar(t) {
    const otra = t > FIN, a = otra ? sm(FIN, FIN + 0.06, t) : 1 - sm(T.le2 - 0.36, T.le2 - 0.24, t), q = a > 0.005 && ancla('punta', t); if (!q) return;
    const px = 116, s = 'SIN ATAR', w = anchoC(s, px), H = px * 1.36; capsula(mayor(q.x - 84 - w / 2, 48 + w / 2, 8), menor(q.y + 84, YB - H / 2, 8), s, { a, px, col: ROJO, e: (otra ? golpe(t, FIN, 0.22) : 1) * (1 + toque(t, T.sin, 0.12)), pico: { x: q.x - 16, y: q.y + 6, lado: 'x', base: 21 } });
  }
  // ---------------------------------------------------------------- 2 · ✓ en el nudo de su pecho (ese sí está) y ✗ en el mosquetón abierto: solo el dibujo, sin letras
  function marca(n, t, t0, t1, si, dx, dy) {
    const a = win(t, t0, t1, 0.05, 0.12), q = a > 0.005 && ancla(n, t); if (!q) return; const x = q.x + dx, y = q.y + dy, r = 50, k = eO(pr(t, t0 + 0.06, 0.22)); if (y < 480 || y > 1600 || x < 90 || x > 990) return; reg((si ? '✓ ' : '✗ ') + n, x, y, 2 * r + 16, 2 * r + 16);
    pinta(x, y, golpe(t, t0), a, () => { sombra(18, 6); g.beginPath(); g.arc(0, 0, r + 8, 0, 7); g.fillStyle = FILO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = si ? grad(-r, r, '#4DEB97', '#16C869') : grad(-r, r, '#FF6A5C', '#EA3529'); g.fill(); si ? visto(r * 0.44, k, '#fff') : aspa(r * 0.36, k, '#fff'); });
  }
  // ---------------------------------------------------------------- 3 y 4 · CHICOTE, encima de la punta; SENO, GAZA y COCA, colgando de la forma que hace la cuerda en sus manos
  function chicote(t) {
    const t0 = T.chicote, a = win(t, t0, TB.u0 - 0.02), q = a > 0.005 && ancla('punta', t); if (!q) return; const px = 108, w = anchoC('CHICOTE', px), H = px * 1.36, y = mayor(q.y - 128, 436 + H / 2, 8);
    capsula(Math.max(q.x + 60, 52 + w / 2), y, 'CHICOTE', { a, px, col: NARANJA, e: golpe(t, t0), pico: { x: q.x, y: q.y - 14, base: 20 } });
  }
  function forma(t, n, s, t0, t1) {
    const a = win(t, t0, t1), q = a > 0.005 && ancla(n, t); if (!q) return; const px = 92, H = px * 1.36, y = menor(q.y + 46 + H / 2, YB - H / 2, 6), w = anchoC(s, px);
    capsula(Math.max(q.x, 52 + w / 2), y, s, { a, px, col: NARANJA, e: golpe(t, t0) });
  }
  // ---------------------------------------------------------------- 5 · FIRME, pegada a la cuerda mientras el dron baja por ella
  function firme(t) {
    const t0 = T.firme, a = win(t, t0, TB.llega + 0.08, 0.06, 0.10), q = a > 0.005 && ancla('firme', t); if (!q) return; const px = 124, w = anchoC('FIRME', px);
    capsula(mayor(q.x - 70 - w / 2, 48 + w / 2, 8), q.y - 6, 'FIRME', { a, px, col: NARANJA, e: golpe(t, t0), pico: { x: q.x - 10, y: q.y, lado: 'x', base: 21 } });
  }
  // ---------------------------------------------------------------- 6 · UNE, en el nudo de las dos cuerdas · SUJETA, en el rollo atado
  function une(t) {
    const t0 = T.unes, a = win(t, t0, TB.rollo + 0.02), q = a > 0.005 && ancla('union', t); if (!q) return; const px = 124, w = anchoC('UNE', px), H = px * 1.36;
    capsula(mayor(q.x - 104 - w / 2, 48 + w / 2, 8), mayor(q.y, 436 + H / 2, 8), 'UNE', { a, px, col: AZUL, e: golpe(t, t0), pico: { x: q.x - 40, y: q.y, lado: 'x', base: 21 } });
  }
  function sujeta(t) {
    const t0 = T.sujetas, a = win(t, t0, TB.botas - 0.34), q = a > 0.005 && ancla('atado', t); if (!q) return; const px = 116, w = anchoC('SUJETA', px), H = px * 1.36;
    capsula(mayor(q.x - 90 - w / 2, 48 + w / 2, 8), mayor(q.y - 60, 436 + H / 2, 8), 'SUJETA', { a, px, col: AZUL, e: golpe(t, t0), pico: { x: q.x - 12, y: q.y, lado: 'x', base: 21 } });
  }
  // ---------------------------------------------------------------- 7 · aro dorado en la PUNTITA del cordón, ¿CÓMO SE LLAMA? y, debajo, COMENTA: las dos hasta que cae la lona
  function pregunta(t) {
    const sale = TB.preg + 0.46, r0 = TB.vela, q = t > r0 && t < sale && ancla('puntita', t); if (q) { const a = win(t, r0, sale, 0.05, 0.16), r = 58 * golpe(t, r0, 0.34, 2.2) * (1 + 0.05 * Math.sin((t - r0) * 9)); reg('aro', q.x, q.y, 2 * r, 2 * r); pinta(q.x, q.y, 1, a, () => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 19; g.strokeStyle = FILO; g.stroke(); g.lineWidth = 10; g.strokeStyle = grad(-r, r, '#FFE07A', '#FFC83D', '#F3A528'); g.stroke(); }); }
    const X = 694, px = 118, s = '¿CÓMO SE\nLLAMA?', t0 = T.como7, t1 = T.comenta, FUE = TB.marca8 - 0.04; capsula(X, 1318, s, { a: win(t, t0, FUE, 0.05, 0.10), px, col: ORO, e: golpe(t, t0), n: '¿CÓMO SE LLAMA?' });
    capsula(X, 1562, 'COMENTA', { a: win(t, t1, FUE, 0.05, 0.10), px: 112, col: BLANCO, icw: 1.1, ic: p => { g.translate(0, p * 0.02); globo(p / 78, '#fff', NEGRO); }, e: golpe(t, t1, 0.28, 0.6) });
  }
  // ---------------------------------------------------------------- 9 · ¡mándaselo!: un avión de papel sale de ÉL cuando el dron ya ha dejado la oferta (la lona se queda abajo y a la izquierda: no pisa ni una letra), sube con el dron y llega hasta ÉL, arriba: a la bota que le cuelga, que es lo primero suyo que entra en el cuadro, y ahí desaparece. Nunca encima de una cara ni en la franja de los subtítulos
  const V0 = mx(TB.vuelve, T.end, 0.198), VF = mx(TB.vuelve, T.end, 0.756), vu = f => mx(V0, VF, f), CAMINO = [[vu(0), [985, 480]], [vu(0.0925), [880, 590]], [vu(0.20), [715, 745]], [vu(0.36), [540, 850]], [vu(0.60), [425, 885]], [vu(0.80), [455, 800]], [vu(0.93), [590, 620]], [vu(1), [694, 520]]];
  function manda(t) {
    if (t < V0 || t > VF + 0.08) return; const [x, y] = hz(t, CAMINO), [xa, ya] = hz(Math.min(VF, t + 0.05), CAMINO), [xb, yb] = hz(Math.max(V0, t - 0.05), CAMINO), u = t - V0, e = mx(0.55, 1.35, sm(vu(0), vu(0.22), t)) * mx(1, 0.66, sm(vu(0.74), vu(1), t));
    const yy = y + 10 * Math.sin(u * 5), xx = x + 12 * Math.sin(u * 3.1); reg('avión', xx, yy, 96 * e, 96 * e); pinta(xx, yy, e, sm(V0, V0 + 0.05, t) * (1 - sm(VF - 0.06, VF + 0.04, t)), () => avion(1), Math.atan2(ya - yb, xa - xb) * 0.55 - 0.45 + 0.05 * Math.sin(u * 4));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    sinAtar(t); marca('nudopecho', t, T.une, T.cuerda2 + 0.34, true, 118, 6); marca('mosqueton', t, T.cuerda2b, TB.empuja + 0.10, false, -128, 10); chicote(t);
    forma(t, 'seno', 'SENO', T.seno, TB.g0 + 0.30); forma(t, 'gaza', 'GAZA', T.gaza, TB.c0 + 0.30); forma(t, 'coca', 'COCA', T.coca - 0.02, TB.suelta + 0.20);
    firme(t); une(t); sujeta(t); pregunta(t); manda(t); g.restore();
  }
  return { dibujar };
}
