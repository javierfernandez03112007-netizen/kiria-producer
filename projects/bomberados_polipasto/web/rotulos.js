// RÓTULOS de «¡Con una mano!» (polipasto), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 238–330: nada entre 250 y 420. Nada por debajo de 1660 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado (cápsula NEGRA, borde de color): ROJO = lo que pesa · ORO = las T y la pregunta · VERDE = lo que tiras tú · BLANCO = el aviso y comenta. La oferta (frase 9) es 3D (lona.js).
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, eO, bk, hz } from './estado.js';
export const ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF8A1E', VERDE = '#22E07A', AZUL = '#4FA8FF';
const FILO = 'rgba(8,10,14,0.94)', XD = 940, YB = 1652;                                              // topes de la derecha (los botones de Instagram) y de abajo

export function makeRotulos(h) {
  const { g, rr, proj, T, S, P, SIT } = h, TB = S.TB;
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

  const FIN = T.end - 0.30, dentro = t => t > FIN;                                                     // el último fotograma enlaza con el primero: los dos rótulos del gancho, enteros
  // ---------------------------------------------------------------- 1 · 100 KG (él) y 1 MANO (ella): la contradicción, leída de un vistazo. Enteros en t = 0 y en el último fotograma
  function cien(t) {
    const otra = dentro(t), a = otra ? sm(FIN, FIN + 0.06, t) : 1 - sm(T.con1 + 0.30, T.con1 + 0.44, t), q = a > 0.005 && ancla('pecho', t); if (!q) return; const px = 150, s = '100 KG', w = anchoC(s, px), H = px * 1.36;
    capsula(mayor(q.x - 128 - w / 2, 44 + w / 2, 8), menor(q.y + 34, YB - H / 2, 8), s, { a, px, col: ROJO, e: (otra ? golpe(t, FIN, 0.22) : 1) * (1 + toque(t, T.cien1, 0.14)), pico: { x: q.x - 62, y: q.y + 20, lado: 'x', base: 26 } });
  }
  const alto = (M, k, dz = 0) => en(h.V3(mx(M.baja[0], M.alta[0], k), mx(M.baja[1], M.alta[1], k), mx(M.baja[2], M.alta[2], k) + dz));      // un punto fijo del recorrido del puño
  function unaMano(t) {
    if (typeof window !== 'undefined' && window.FOTO) return; const otra = dentro(t), a = otra ? sm(FIN, FIN + 0.06, t) : 1 - sm(T.el2 - 0.30, T.el2 - 0.16, t), q = a > 0.005 && ancla('puno', t); if (!q) return; const px = 118, s = '1 MANO', w = anchoC(s, px), H = px * 1.36;
    const f = alto(SIT.MANO, 0.5) || q; capsula(f.x + 100 + w / 2, mayor(f.y, 432 + H / 2, 8), s, { a, px, col: ORO, e: (otra ? golpe(t, FIN, 0.22) : 1) * (1 + toque(t, T.una1, 0.16)), pico: { x: q.x + 40, y: q.y, lado: 'x', base: 22 } });
  }
  // ---------------------------------------------------------------- las FICHAS de los ramales: primero cuentan (1 … 5), luego se dan la vuelta y son una T cada una. y3: a qué altura del mundo va la fila
  const cara3 = (r, s, lleno, px) => { sombra(14, 5); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = FILO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, r - 4, 0, 7); g.fillStyle = lleno ? grad(-r, r, '#FFE58A', '#FFC83D', '#F2A11E') : '#12151c'; g.fill(); g.lineWidth = 7; g.strokeStyle = lleno ? '#FFF3C4' : ORO; g.beginPath(); g.arc(0, 0, r - 8, 0, 7); g.stroke(); txt(s, 0, px * 0.355, px, lleno ? NEGRO : BLANCO); };
  const enRamal = (base, i, y3, t) => { let A, B; try { A = P(`${base}${i}:0`, t); B = P(`${base}${i}:1`, t); } catch (e) { return null; } if (!A || !B) return null; const k = cl((y3 - A.y) / ((B.y - A.y) || 1), 0.02, 0.98); return en(A.clone().lerp(B, k)); };
  function ficha(base, i, y3, t, s, o) { if ((o.a ?? 1) <= 0.005) return; const q = enRamal(base, i, y3, t); if (!q || q.y < 300 || q.y > 1650) return; q.y = mayor(q.y, 432 + o.r, 10); reg(`${s}${i + 1}`, q.x, q.y, 2 * o.r, 2 * o.r); pinta(q.x, q.y, o.e ?? 1, o.a ?? 1, () => { g.scale(Math.max(0.04, Math.abs(o.giro ?? 1)), 1); cara3(o.r, s, o.lleno, o.r * 1.42); }); }
  const LZ = i => mx(TB.luz0, TB.luz1, (i + 0.35) / 5), ALTO = 25.86;                                   // cuándo llega la luz al ramal i
  const LL = [TB.t1, TB.t2, TB.s3, TB.s4];                                                             // cuándo se enciende la ficha i al sumar en la placa
  function fichas(t) {
    const baja = sm(T.una4 - 0.10, TB.dos + 0.10, t), y3 = mx(ALTO, S.placa(t) + 0.225, baja), fuera = 1 - sm(TB.mano - 0.06, TB.mano + 0.10, t); if (t > TB.mano + 0.12) return;
    for (let i = 0; i < 5; i++) { const t0 = LZ(i), tl = TB.letra[i]; if (t < t0) continue; const g1 = pr(t, tl, 0.26), giro = Math.cos(Math.PI * g1), letra = g1 > 0.5, lleno = (!letra) || (i < 4 && t >= LL[i]);
      ficha('ramal', i, y3, t, letra ? 'T' : String(i + 1), { r: mx(50, 47, baja), a: sm(t0, t0 + 0.05, t) * fuera, e: golpe(t, t0) * (1 + toque(t, tl + 0.13, 0.16) + toque(t, T.una3 + 0.02 * i, 0.20) + (i < 4 ? toque(t, LL[i], 0.26) : 0)), giro, lleno }); }
  }
  // ---------------------------------------------------------------- 2 · POLIPASTO: el nombre, encima de la placa de abajo
  function nombre(t) { const t0 = T.polipasto, a = win(t, t0, TB.placa - 0.06), q = a > 0.005 && ancla('placa', t); if (!q) return; const px = 122, H = px * 1.36, y = menor(q.y - 190, 1540, 10); capsula(cl(q.x - 30, 300, 700), y, 'POLIPASTO', { a, px, col: NARANJA, e: golpe(t, t0), pico: { x: q.x, y: Math.max(y + H / 2 + 26, q.y - 84), base: 22 } }); }
  // ---------------------------------------------------------------- 3 · el nombre de la regla
  function regla(t) { const t0 = TB.placa, a = win(t, t0, T.una3 + 0.08); if (a <= 0.005) return; capsula(400, 1478, 'LA REGLA\nDE LAS T', { a, px: 124, col: ORO, e: golpe(t, t0), n: 'LA REGLA DE LAS T' }); }
  // ---------------------------------------------------------------- 4 · las sumas, debajo de la placa: T + T = 2T → 3T → 4T
  function sumas(t) {
    const fin = TB.mano - 0.22, q = t > TB.t1 - 0.02 && t < fin && ancla('placa', t); if (!q) return; const y = q.y + 300, pico = { x: q.x, y: q.y + 96, base: 24 };
    if (t < TB.s3) { const s = t < TB.t2 ? 'T' : t < TB.s2 ? 'T + T' : 'T + T = 2T'; capsula(q.x, y, s, { px: 158, col: ORO, e: golpe(t, TB.t1, 0.26) * (1 + toque(t, TB.t2, 0.10) + toque(t, TB.s2, 0.18)), pico, n: s }); }
    else { const c = t >= TB.s4, t0 = c ? TB.s4 : TB.s3; capsula(q.x, y, c ? '4T' : '3T', { px: 196, col: ORO, a: 1 - sm(fin - 0.12, fin, t), e: golpe(t, t0, 0.26, 0.62) * (1 + toque(t, c ? TB.s4b : TB.s3b, 0.14)), pico }); }
  }
  // ---------------------------------------------------------------- 5 · el aro en su mano; y la luz va dejando una T en cada ramal hasta llegar a él
  const aro = (q, r, a) => { reg('aro', q.x, q.y, 2 * r, 2 * r); pinta(q.x, q.y, 1, a, () => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 21; g.strokeStyle = FILO; g.stroke(); g.lineWidth = 11; g.strokeStyle = grad(-r, r, '#FFE07A', '#FFC83D', '#F3A528'); g.stroke(); }); };
  function mano(t) { const t0 = TB.mano, t1 = TB.baja0 + 0.30, q = t > t0 && t < t1 && ancla('puno', t); if (q) aro(q, 104 * golpe(t, t0, 0.34, 1.9) * (1 + 0.05 * Math.sin((t - t0) * 9)), win(t, t0, t1, 0.05, 0.16)); }
  const LLEGA = i => { for (let u = TB.baja0; u < TB.baja1 + 0.3; u += 0.01) if (S.luz(u)[1] >= i + 0.55) return u; return TB.baja1; }, LG = [0, 1, 2, 3, 4].map(LLEGA);
  function llegan(t) { const t1 = TB.cien + 0.02; if (t < LG[0] || t > t1) return; for (let i = 0; i < 5; i++) if (t >= LG[i]) ficha('ramal', i, S.placa(t) + 0.30, t, 'T', { r: 45, a: sm(LG[i], LG[i] + 0.05, t) * (1 - sm(t1 - 0.12, t1, t)), e: golpe(t, LG[i]) * (1 + toque(t, TB.cinco + 0.03 * i, 0.26)), lleno: true }); }
  // ---------------------------------------------------------------- 6 · 5T = 5:1 · 100 KG ÷ 5 en él · 20 KG en la mano de ella
  function cinco(t) { const t0 = TB.cinco, t1 = TB.cien + 0.02, q = t > t0 && t < t1 && ancla('pecho', t); if (!q) return; const s = t < TB.auno ? '5T' : '5T = 5:1', px = 168, H = px * 1.36; capsula(Math.max(q.x - 30, 44 + anchoC(s, px) / 2), menor(q.y + 250, YB - H / 2, 10), s, { px, col: ORO, a: win(t, t0, t1), e: golpe(t, t0) * (1 + toque(t, TB.auno, 0.18)) }); }
  function veinte(t) {
    const t0 = TB.cien, t1 = T.sin7 + 0.02, q = t > t0 && t < t1 && ancla('pecho', t); if (q) { const s = t < TB.entre ? '100 KG' : '100 KG ÷ 5', px = 138, H = px * 1.36; capsula(Math.max(q.x, 44 + anchoC(s, px) / 2), menor(q.y + 190, YB - H / 2, 10), s, { px, col: ROJO, a: win(t, t0, t1), e: golpe(t, t0) * (1 + toque(t, TB.entre + 0.1, 0.16)) }); }
    const v0 = TB.veinte, v1 = TB.choca - 0.06, m = t > v0 && t < v1 && ancla('puno', t); if (m) { const px = 142, s = '20 KG', w = anchoC(s, px), H = px * 1.36; const f = alto(SIT.MANO, 0.9) || m; capsula(f.x + 100 + w / 2, mayor(f.y - 6, 432 + H / 2, 8), s, { px, col: VERDE, a: win(t, v0, v1), e: golpe(t, v0) * (1 + toque(t, T.kilos6, 0.12)), pico: { x: m.x + 42, y: m.y, lado: 'x', base: 24 } }); }
  }
  // ---------------------------------------------------------------- 7 · el aviso, donde roza: en las poleas
  function roza(t) { const t0 = T.sin7, t1 = TB.choca + 0.36, q = t > t0 && t < t1 && ancla('placa', t); if (!q) return; const px = 84, s = 'SIN ROZAMIENTO', w = anchoC(s, px); capsula(cl(q.x, 44 + w / 2, 1036 - w / 2), q.y + 150, s, { px, col: BLANCO, a: win(t, t0, t1), e: golpe(t, t0), pico: { x: q.x - 40, y: q.y + 40, base: 18 } }); }
  // ---------------------------------------------------------------- 8 · el piano: 200 KG, cinco T, ¿? KG en la mano del compañero, y comenta. Los cuatro, hasta que el dron se va
  function piano(t) {
    const FUE = TB.cae9 - 0.06, YA = Math.min(FUE, TB.comenta + 0.24), VA = sm(TB.comenta + 0.10, TB.comenta + 0.30, t), q = t > TB.dosc && t < YA && ancla('tapa', t);
    if (q) { const px = 138, s = '200 KG', w = anchoC(s, px), H = px * 1.36; capsula(mx(cl(q.x, 44 + w / 2, 930 - w / 2), q.x, VA), menor(q.y + 150, 1470 - H / 2, 10), s, { px, col: ROJO, a: win(t, TB.dosc, YA), e: golpe(t, TB.dosc) }); }
    for (let i = 0; i < 5; i++) { const t0 = TB.ct8 + 0.07 * i; if (t > t0 && t < YA) ficha('rp', i, S.A2.placa(t) + 0.38 + 0.21 * (i % 2), t, 'T', { r: 39, a: win(t, t0, YA, 0.05), e: golpe(t, t0) * (1 + toque(t, T.t8 + 0.03 * i, 0.20)), lleno: true }); }
    const p0 = TB.preg, m = t > p0 && t < YA && ancla('puno2', t); if (m) { const px = 142, s = '¿? KG', w = anchoC(s, px), H = px * 1.36; capsula(m.x + 84 + w / 2, mayor(m.y - 6, 432 + H / 2, 8), s, { px, col: VERDE, a: win(t, p0, YA), e: golpe(t, p0) * (1 + toque(t, T.tu8, 0.16)), pico: { x: m.x + 36, y: m.y, lado: 'x', base: 24 } }); }
    capsula(486, 1566, 'COMENTA', { a: win(t, TB.comenta, FUE + 0.12), px: 116, col: BLANCO, icw: 1.1, ic: p => { g.translate(0, p * 0.02); globo(p / 78, '#fff', NEGRO); }, e: golpe(t, TB.comenta, 0.28, 0.6) });
  }
  // ---------------------------------------------------------------- 10 · ¡mándaselo!: un avión de papel baja hasta el camión de la mudanza
  const V0 = T.esta10 - 0.10, VF = T.mudanza + 0.42, CA = SIT.CAMION;
  function manda(t) {
    if (t < V0 || t > VF + 0.10) return; const c = en(h.V3(CA.x - 1, CA.alto + 0.3, CA.z)); if (!c) return; const u = pr(t, V0, VF - V0), k = u * u * (3 - 2 * u), x0 = 300, y0 = 560, b = [mx(x0, c.x, k) + 150 * Math.sin(Math.PI * k), mx(y0, c.y, k) - 170 * Math.sin(Math.PI * k)], e = mx(1.35, 0.55, k);
    if (b[1] < 470 || b[0] > 1010) return; reg('avión', b[0], b[1], 96 * e, 96 * e); pinta(b[0], b[1], e, sm(V0, V0 + 0.06, t) * (1 - sm(VF - 0.02, VF + 0.08, t)), () => avion(1), mx(-0.5, 1.1, k));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    cien(t); unaMano(t); nombre(t); regla(t); fichas(t); sumas(t); mano(t); llegan(t); cinco(t); veinte(t); roza(t); piano(t); manda(t); g.restore();
  }
  return { dibujar };
}
