// RÓTULOS de «¡Con su cabeza dentro!» (ascensores), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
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
  const cand = (s, col) => { g.lineWidth = 0.17 * s; g.strokeStyle = col; g.beginPath(); g.moveTo(-0.24 * s, -0.02 * s); g.lineTo(-0.24 * s, -0.22 * s); g.arc(0, -0.22 * s, 0.24 * s, Math.PI, 0); g.lineTo(0.24 * s, -0.02 * s); g.stroke(); g.fillStyle = col; g.beginPath(); g.roundRect(-0.40 * s, -0.04 * s, 0.80 * s, 0.62 * s, 0.10 * s); g.fill(); g.fillStyle = NEGRO; g.beginPath(); g.arc(0, 0.20 * s, 0.085 * s, 0, 7); g.fill(); g.fillRect(-0.035 * s, 0.22 * s, 0.07 * s, 0.20 * s); };
  const flecha = (w, al, col) => { pol([-w, -al / 2, 0, al * 0.16, w, -al / 2, w, -al * 0.06, 0, al / 2, -w, -al * 0.06]); g.lineJoin = 'round'; g.strokeStyle = FILO; g.lineWidth = 16; g.stroke(); g.fillStyle = col; g.fill(); };
  const FIN = T.end - 0.30, dentro = t => t > FIN, pV = (x, y, z) => en(h.V3(x, y, z)), N = SIT.N, CAB = SIT.CAB;                      // el último fotograma enlaza con el primero: los rótulos del gancho, enteros

  // ---------------------------------------------------------------- 1 · ¡BAJA! (la cabina) y SU CABEZA (él); entre las dos, las flechas rojas. Enteros en t = 0 y en el último fotograma
  function gancho(t) {
    const foto = typeof window !== 'undefined' && window.FOTO, otra = dentro(t), c = S.cuento(t), a = otra ? sm(FIN, FIN + 0.06, t) : 1 - sm(TB.tira - 0.02, TB.tira + 0.10, t); if (a <= 0.005) return; const ent = otra ? golpe(t, FIN, 0.22) : 1;
    const p = ancla('panza_izq', t), q = ancla('coronilla', t), m = pV(CAB.x0, S.cab(t) - CAB.bajo - 0.02, 0.80); if (!p || !q || !m) return;
    if (!foto) { const px = 150, s = '¡BAJA!', w = anchoC(s, px); capsula(mayor(p.x - 64 - w / 2, 44 + w / 2, 8), p.y + mx(150, 0, sm(0.62, 1.05, c)), s, { a, px, col: ROJO, e: ent * (1 + toque(t, T.bajar - 0.02, 0.15)), pico: { x: p.x + 6, y: p.y + 6, lado: 'x', base: 26 } }); }
    if (!foto) { const px = 124, s = 'SU CABEZA', w = anchoC(s, px), x = menor(q.x + 110, XD - w / 2, 8); capsula(x, q.y + 330, s, { a, px, col: ORO, e: ent * (1 + toque(t, T.cabeza - 0.02, 0.15)), pico: { x: q.x + 22, y: q.y + 118, base: 26 } }); }
    { const y0 = m.y + 46, y1 = q.y - 34, al = y1 - y0; if (al > 60) for (let i = 0; i < 2; i++) { const u = foto ? 0.22 + 0.5 * i : ((c * 1.5 + i / 2) % 1 + 1) % 1; pinta(mx(m.x, q.x, 0.55) + 26, y0 + al * (0.18 + 0.64 * u), Math.min(1, al / 260) * ent * (foto ? 1.35 : 1), foto ? 1 : a * sm(0, 0.18, u) * (1 - sm(0.80, 1, u)), () => flecha(64, 92, ROJO)); } }
  }
  // ---------------------------------------------------------------- 2 · PARADO ✓ (la cabina) · APAGADO ✗ (el motor, que sigue con su piloto rojo)
  function parado(t) {
    { const t0 = TB.par2 - 0.04, a = win(t, t0, TB.sube2 + 0.52), q = a > 0.005 && ancla('panza', t); if (q) { const px = 116, s = 'PARADO', w = anchoC(s, px, 0.95); capsula(menor(q.x - 60, XD - w / 2, 8), menor(q.y + 150, YB - px * 0.68, 8), s, { a, px, col: VERDE, e: golpe(t, t0), icw: 0.95, der: true, ic: p => visto(p * 0.30, eO(pr(t, t0 + 0.08, 0.24)), VERDE), pico: { x: q.x - 20, y: q.y + 6, base: 24 } }); } }
    { const t0 = TB.apa, a = win(t, t0, T.lo3 + 0.10), q = a > 0.005 && ancla('piloto', t); if (q) { const px = 124, s = 'APAGADO', w = anchoC(s, px, 0.95), y = mayor(q.y - 300, 436 + px * 0.68, 10); capsula(menor(mayor(q.x, 44 + w / 2, 8), 1036 - w / 2, 8), y, s, { a, px, col: ROJO, e: golpe(t, t0) * (1 + toque(t, TB.no2, 0.16)), icw: 0.95, der: true, ic: p => aspa(p * 0.26, pr(t, TB.no2 - 0.04, 0.24), ROJO), pico: { x: q.x, y: q.y - 46, base: 24 } }); } }
  }
  // ---------------------------------------------------------------- 3 · MOTOR ✗ · LUZ ✓
  function corta(t) {
    const t1 = TB.candado - 0.62; { const t0 = TB.corta + 0.12, a = win(t, t0, t1), q = a > 0.005 && ancla('motor', t); if (q) { const px = 112, s = 'MOTOR', w = anchoC(s, px, 0.95); capsula(menor(q.x + 10, XD - w / 2, 8), q.y + 190, s, { a, px, col: ROJO, e: golpe(t, t0) * (1 + toque(t, T.motor2, 0.14)), icw: 0.95, der: true, ic: p => aspa(p * 0.26, pr(t, t0 + 0.06, 0.22), ROJO), pico: { x: q.x, y: q.y + 60, base: 22 } }); } }
    { const t0 = TB.luz, a = win(t, t0, t1), q = a > 0.005 && pV(CAB.x0, S.cab(t) + CAB.alto - 0.05, CAB.z0 + 0.10); if (q) { const px = 124, s = 'LUZ', w = anchoC(s, px, 0.95); capsula(q.x - 90 - w / 2, menor(q.y + 30, YB - px * 0.68, 8), s, { a, px, col: ORO, e: golpe(t, t0), icw: 0.95, der: true, ic: p => visto(p * 0.30, eO(pr(t, t0 + 0.08, 0.24)), VERDE), pico: { x: q.x, y: q.y + 6, lado: 'x', base: 24 } }); } }
  }
  // ---------------------------------------------------------------- 4 · el candado: aguanta el tirón del listo
  function bloquea(t) { const t0 = TB.candado - 0.02, a = win(t, t0, TB.cae - 0.02), q = a > 0.005 && ancla('candado', t); if (!q) return; const px = 116, s = 'CANDADO', w = anchoC(s, px, 0.95), ti = t > TB.tiron ? 9 * Math.sin((t - TB.tiron) * 46) * Math.exp(-(t - TB.tiron) * 4) : 0; capsula(menor(q.x + 20, XD - w / 2, 8) + ti, q.y + 250, s, { a, px, col: ORO, e: golpe(t, t0) * (1 + toque(t, TB.tiron, 0.16)), icw: 0.95, ic: p => cand(p * 0.82, ORO), pico: { x: q.x, y: q.y + 44, base: 22 } }); }
  // ---------------------------------------------------------------- 5 · ESTÁ AQUÍ: lo que se busca desde abajo · y la puerta, cerrada
  function busca(t) {
    { const t0 = TB.haz + 0.10, a = win(t, t0, TB.sube6 + 0.10), q = a > 0.005 && ancla('panza_izq', t); if (q) { const px = 112, s = 'ESTÁ AQUÍ', w = anchoC(s, px); capsula(mayor(q.x - 84 - w / 2, 44 + w / 2, 8), mayor(q.y + 40, 436 + px * 0.68, 8), s, { a, px, col: ORO, e: golpe(t, t0) * (1 + toque(t, T.esta5, 0.12)), pico: { x: q.x + 4, y: q.y - 4, lado: 'x', base: 22 } }); } }
    disco(t, 0, TB.cierra + 0.26, TB.sube6 + 0.34, 46, 92);
  }
  const disco = (t, f, t0, t1, r, lado = 0) => { const a = win(t, t0, t1, 0.04, 0.12), q = a > 0.005 && ancla('puerta' + f, t); if (!q || q.y < 424 + r || q.y > YB - r + lado * 1.6) return; q.x += lado; q.y = menor(q.y, YB - r, 8); reg('✓' + f, q.x, q.y, 2 * r, 2 * r); pinta(q.x, q.y, golpe(t, t0, 0.28, 0.3), a, () => { sombra(16, 5); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#0b0d12'; g.fill(); nada(); g.lineWidth = r * 0.17; g.strokeStyle = VERDE; g.beginPath(); g.arc(0, 0, r * 0.90, 0, 7); g.stroke(); g.translate(0, r * 0.03); visto(r * 0.46, eO(pr(t, t0 + 0.06, 0.22)), VERDE); }); };
  // ---------------------------------------------------------------- 6 · POR ENCIMA (de la cabina) · las cinco puertas, una a una
  function todas(t) {
    { const t0 = TB.arriba - 0.12, a = win(t, t0, Math.max(t0 + 0.75, TB.todas - 0.62)), q = a > 0.005 && ancla('techo', t); if (q) { const px = 108, s = 'POR ENCIMA', w = anchoC(s, px); capsula(menor(q.x - 40, XD - w / 2, 8), q.y + 190, s, { a, px, col: ORO, e: golpe(t, t0), pico: { x: q.x - 20, y: q.y + 16, base: 22 } }); } }
    for (let f = 0; f < 5; f++) disco(t, f, TB.verde[f], TB.baja8 + 0.10, 50);
  }
  // ---------------------------------------------------------------- 7 · la emisora: ella pregunta, él contesta… y la cabina baja
  const bocadillo = (x, y, s, px, col, a, e, pico) => capsula(x, y, s, { a, px, col, e, pico });
  function emisora(t) {
    const t1 = TB.baja8 + 0.14, p = ancla('ella', t), q = ancla('companero', t), r = pV(CAB.x0 - 0.3, 0, -0.9); if (t < TB.habla - 0.05 || t > t1 || !p || !q) return; void r;
    const ta = TB.habla + 0.02, tb = mx(TB.habla, TB.baja8, 0.48), ar = win(t, ta, t1, 0.10, 0.12);
    g.save(); g.globalAlpha *= ar; for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9, x = mx(p.x, q.x, k) - 92, y = mx(p.y - 70, q.y + 150, k), dir = t < tb ? 1 : -1, u = ((t * 2.0 * dir - k * 1.0) % 1 + 1) % 1, b = Math.exp(-(((u - 0.5) / 0.17) ** 2)); g.fillStyle = FILO; g.beginPath(); g.arc(x, y, 12 + 7 * b, 0, 7); g.fill(); g.fillStyle = b > 0.35 ? ORO : 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x, y, 7 + 7 * b, 0, 7); g.fill(); } g.restore();
    { const px = 96, s = '¿BAJAMOS?', w = anchoC(s, px); bocadillo(mayor(p.x - 150 - w / 2, 44 + w / 2, 8), menor(p.y - 34, YB - px * 0.68, 8), s, px, ORO, win(t, ta, t1), golpe(t, ta), { x: p.x - 46, y: p.y + 12, lado: 'x', base: 20 }); }
    { const px = 96, s = '¡BAJA!', w = anchoC(s, px); bocadillo(mayor(q.x - 150 - w / 2, 44 + w / 2, 8), Math.max(q.y + 10, 436 + px * 0.68), s, px, VERDE, win(t, tb, t1), golpe(t, tb), { x: q.x - 44, y: q.y + 14, lado: 'x', base: 20 }); }
  }
  // ---------------------------------------------------------------- 8 · 1 PALMO: del suelo de la cabina al de la 3.ª · ¿4.º? ¿3.º? · COMENTA
  function palmo(t) {
    const FUE = TB.comenta + 0.27, t0 = TB.palmo, a = win(t, t0, FUE), x = CAB.x0 - 0.03, z = CAB.z0 - 0.06, A = a > 0.005 && pV(x, N[3], z), B = A && pV(x, S.cab(t), z), C = A && pV(x, N[3], z + 0.62), D = A && pV(x, S.cab(t), z + 0.62);
    if (A && B && C && D) {
      const k = eO(pr(t, t0, 0.26)); g.save(); g.globalAlpha *= a; g.lineCap = 'round'; for (const [col, w] of [[FILO, 20], [ROJO, 10]]) { g.strokeStyle = col; g.lineWidth = w; for (const [u, v] of [[A, C], [B, D]]) { g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(mx(u.x, v.x, k), mx(u.y, v.y, k)); g.stroke(); } } g.restore();
      const px = 104, s = '1 PALMO', w = anchoC(s, px), b = win(t, t0, TB.preg + 0.05), m = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }; capsula(menor(m.x + 40, XD - w / 2, 8), m.y - 190, s, { a: b, px, col: ROJO, e: golpe(t, t0) * (1 + toque(t, T.tercero, 0.12)), pico: { x: m.x + 30, y: B.y - 8, base: 22 } });
    }
    const p0 = TB.preg; for (const [f, s, d] of [[4, '¿4.º?', 0], [3, '¿3.º?', 0.16]]) { const t2 = p0 + d, b = win(t, t2, FUE), q = b > 0.005 && pV(29.05, N[f] + 1.12, -0.05); if (q) letras(s, q.x - 6, q.y, 196, ORO, b, golpe(t, t2, 0.26, 1.4) * (1 + toque(t, T.tu8 + d, 0.10)), s); }
    capsula(486, 1572, 'COMENTA', { a: win(t, TB.comenta, TB.cae9 + 0.12), px: 112, col: BLANCO, icw: 1.1, ic: p => { g.translate(0, p * 0.02); globo(p / 78, '#fff', NEGRO); }, e: golpe(t, TB.comenta, 0.28, 0.6) });
  }
  // ---------------------------------------------------------------- 10 · ¡mándaselo!: un avión de papel vuela de la oferta al ascensor · ¿1 PISO?
  function manda(t) {
    const t0 = Math.max(T.mandaselo - 0.02, TB.vuelve + 0.72), t1 = T.un10 - 0.06; if (t < t0) return;
    { const a = win(t, t1, FIN - 0.02, 0.05, 0.12), px = 128, s = '¿1 PISO?', w = anchoC(s, px); capsula(mayor(470, 44 + w / 2, 8), YB - px * 0.68 - 10, s, { a, px, col: ROJO, e: golpe(t, t1) * (1 + toque(t, T.piso, 0.10)) }); }
    if (t > t1 + 0.10) return; const k = pr(t, t0, t1 - t0), e = mx(1.0, 1.35, k) * bk(cl((t - t0) / 0.30)) * (1 - 0.7 * sm(t1 - 0.12, t1 + 0.08, t)), x = mx(250, 560, k) + 70 * Math.sin(Math.PI * k), y = 1560 - 190 * Math.sin(Math.PI * k) - 10 * Math.sin(Math.PI * 4 * k);
    reg('avión', x, y, 100 * e, 100 * e); pinta(x, y, e, 1 - sm(t1 - 0.10, t1 + 0.02, t), () => avion(1), -0.42 * Math.cos(Math.PI * k));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    gancho(t); parado(t); corta(t); bloquea(t); busca(t); todas(t); emisora(t); palmo(t); manda(t); g.restore();
  }
  void e3; return { dibujar };
}
