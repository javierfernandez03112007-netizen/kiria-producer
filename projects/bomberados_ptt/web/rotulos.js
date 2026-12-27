// RÓTULOS de «Le cortan el agua» (el PTT), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, txt, rr, proj, T, S, P, M, … });   ROT.dibujar(t);
// Lo que se ve de la radio es 3D (voces.js: «¡AHORA NO!», los anillos, el candado, la llave) y la oferta también (lona.js): aquí ni se tapan ni se repiten. Los subtítulos los pone compose.py en
// y = 330 (nada entre 250 y 420). Tres familias y ninguna más: BOCADILLO blanco = alguien habla · cápsula o placa = el dato · trazo (aro, raya, barra) = «mira aquí».
// Todo se coloca con proj() en cada fotograma: si cambia la cámara, se recoloca solo. Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada
// rótulo. Nada por debajo de 1655 ni en x > 940 entre 900 y 1600; márgenes de 60 px.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ORO = '#FFC83D', ROJO = '#FF5A4E', AZUL = '#3FB6FF', VERDE = '#3EF08A', BLANCO = '#F4F6F8', NEGRO = '#0b0d10';
const FONDO = 'rgba(8,10,14,0.88)', CASCO = 'rgba(8,10,14,0.62)', FILO = 'rgba(8,10,14,0.92)', X0 = 60, X1 = 940, Y0 = 428, Y1 = 1655;

export function makeRotulos(h) {
  const { g, txt, rr, proj, T, S, P } = h, TB = S.TB;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.08, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.32, s0 = 0.55) => mx(s0, 1, bk(pr(t, t0, d)));                    // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.16) => (t < t0 ? 0 : k * Math.sin(Math.PI * cl((t - t0) / (2 * d))) * Math.exp(-(t - t0) * 2));
  const latido = (t, t0, per = 0.62, k = 0.05) => { if (t < t0) return 0; const u = ((t - t0) % per) / per; return k * (Math.exp(-Math.pow((u - 0.12) / 0.07, 2)) + 0.6 * Math.exp(-Math.pow((u - 0.34) / 0.08, 2))); };
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ppmDe = (n, t) => { try { const v = P(n, t); return 960 / (Math.tan(h.cam.fov * Math.PI / 360) * Math.max(0.5, h.cam.position.distanceTo(v))); } catch (e) { return 1000; } };     // px por metro donde está esa cosa
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  const reg = (n, x, y, w, alto) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const cabe = (s, px, max) => { const w = ancho(s, px); return w > max ? px * max / w : px; };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [ORO]: ['#FFE07A', '#FFC23A', '#EE9420'], [ROJO]: ['#FF7463', '#FF5547', '#E8382F'], [AZUL]: ['#8AD6FF', '#3FB6FF', '#1F92EA'], [VERDE]: ['#8CFFBE', '#3EF08A', '#1FD16D'] };
  const relleno = (col, y0, y1) => (TINTA[col] ? grad(y0, y1, ...TINTA[col]) : col);
  const canto = (w, alto, r, m = 4.5) => { rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = grad(-alto / 2, alto * 0.1, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'); g.lineWidth = 3; g.stroke(); };
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { g.shadowColor = c; g.shadowBlur = b * (g.getTransform().a || 1); g.shadowOffsetY = y * (g.getTransform().a || 1); }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const camino = L => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); };
  const raya = (a, b, k, col, w = 7) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mx(a.x, b.x, k), mx(a.y, b.y, k)); g.strokeStyle = CASCO; g.lineWidth = w + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const aro = (x, y, r, col, w, a = 1) => { if (a <= 0.005 || r <= 0) return; g.save(); g.globalAlpha *= cl(a); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = CASCO; g.lineWidth = w + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.restore(); };
  const punto = (q, col, r = 11) => { g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fillStyle = col; g.strokeStyle = FILO; g.lineWidth = 5; g.stroke(); g.fill(); };
  const cable = (s, q, k, col, a, r = 11) => { if (!q || a <= 0.005 || k <= 0) return; g.save(); g.globalAlpha *= a; raya(s, q, k, col); if (k > 0.86) punto(q, col, r * sm(0.86, 1, k)); g.restore(); };
  const marca = (r, col, w = 0.26, k = 1) => { const A = [-0.44 * r, 0.03 * r], B = [-0.13 * r, 0.35 * r], C = [0.47 * r, -0.34 * r], u = cl(k / 0.35), v = cl((k - 0.35) / 0.65); if (k <= 0) return; g.beginPath(); g.moveTo(...A); g.lineTo(mx(A[0], B[0], u), mx(A[1], B[1], u)); if (v > 0) g.lineTo(mx(B[0], C[0], v), mx(B[1], C[1], v)); g.strokeStyle = col; g.lineWidth = w * r; g.lineCap = g.lineJoin = 'round'; g.stroke(); };   // ✔

  // ---------------------------------------------------------------- dibujos (centrados en 0, 0; ≈ 60 px de alto con s = 1)
  function emisora(cx, cy, s, t, col = NEGRO, onda = ROJO) {                       // un walkie con sus ondas, que salen de una en una
    g.save(); g.translate(cx, cy); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.fillStyle = col; rr(-15, -16, 30, 48, 6); g.fill(); rr(-13, -40, 8, 28, 4); g.fill();
    g.fillStyle = '#fff'; rr(-9, -9, 18, 11, 2.5); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (const y of [10, 17, 24]) { g.moveTo(-8, y); g.lineTo(8, y); } g.stroke();
    g.strokeStyle = onda; g.lineWidth = 6; for (let i = 0; i < 3; i++) { const u = (t * 1.9 - i * 0.2 + 9) % 1; g.globalAlpha = i === 0 ? 1 : 0.45 + 0.55 * (u < 0.5 ? 1 : 0); g.beginPath(); g.arc(-9, -36, 13 + 11 * i, -0.85, 0.85); g.stroke(); } g.restore();
  }
  const globo = (cx, cy, s, c1, c2) => { g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = c1; g.beginPath(); g.moveTo(-17, 8); g.lineTo(-20, 28); g.lineTo(2, 14); g.fill(); g.beginPath(); g.ellipse(0, -3, 29, 21, 0, 0, 7); g.fill(); g.fillStyle = c2; for (const x of [-12, 0, 12]) { g.beginPath(); g.arc(x, -3, 3.8, 0, 7); g.fill(); } g.restore(); };
  // EL BOCADILLO: caja blanca y rabo hacia la boca (o la emisora) que habla. a la boca se le deja aire: el rabo no la toca
  function bocadillo(x, y, w, H, q, o = {}) {                                      // deja el origen en el centro de la caja y llama a o.dentro()
    const a = cl(o.a ?? 1), e = o.e ?? 1, col = o.borde || NEGRO, r = o.r ?? 34, L = o.rabo ?? 70; if (a <= 0.005) return; reg(o.n, x, y, w, H);
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(e, e);
    const forma = () => { g.beginPath(); g.roundRect(-w / 2, -H / 2, w, H, r); if (q) { const dx = q.x - x, dy = q.y - y, lado = Math.abs(dx) / w > Math.abs(dy) / H, l = Math.hypot(dx, dy) || 1, b = o.base ?? 26;
      const p = lado ? { x: Math.sign(dx) * (w / 2 - 6), y: cl(dy * 0.4, -H / 2 + r + b, H / 2 - r - b) } : { x: cl(dx * 0.55, -w / 2 + r + b, w / 2 - r - b), y: Math.sign(dy) * (H / 2 - 6) }, vx = dx - p.x, vy = dy - p.y, d = Math.hypot(vx, vy) || 1, k = Math.min(L, Math.max(20, d - (o.aire ?? 30))) / d, z = { x: p.x + vx * k, y: p.y + vy * k };
      if (o.esquina) { const A = [w / 2 - 96, -H / 2 + 6], C = [w / 2 - 6, -H / 2 + 78], m = [w / 2 - 34, -H / 2 + 34], ux = dx - m[0], uy = dy - m[1], D = Math.hypot(ux, uy) || 1, f = Math.min(L, Math.max(56, D - (o.aire ?? 30))) / D; g.moveTo(...A); g.lineTo(m[0] + ux * f, m[1] + uy * f); g.lineTo(...C); } else if (lado) { const s = Math.sign(dx); g.moveTo(p.x, p.y - s * b); g.lineTo(z.x, z.y); g.lineTo(p.x, p.y + s * b); } else { const s = Math.sign(dy); g.moveTo(p.x + s * b, p.y); g.lineTo(z.x, z.y); g.lineTo(p.x - s * b, p.y); } g.closePath(); } };
    g.lineJoin = 'round'; forma(); sombra(26, 8, 'rgba(0,0,0,0.55)'); g.strokeStyle = g.fillStyle = col; g.lineWidth = 15; g.stroke(); nada(); forma(); g.fillStyle = o.fondo || grad(-H / 2, H / 2, '#FFFFFF', '#E9EEF3'); g.fill('nonzero');
    if (o.dentro) o.dentro(); g.restore();
  }
  // una cápsula: negra con borde de color, o llena de color
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 80, col = o.col || BLANCO, ic = o.ic ? 1.0 : 0; if (a <= 0.005) return; const w = ancho(s, px) + (1.0 + ic) * px, H = px * 1.4, r = o.r ?? H / 2; reg(o.n || s, x, y, w, H);
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(o.e ?? 1, o.e ?? 1); rr(-w / 2, -H / 2, w, H, r); sombra(); g.fillStyle = o.lleno ? relleno(col, -H / 2, H / 2) : FONDO; g.fill(); nada();
    if (o.lleno) { rr(-w / 2 - 3, -H / 2 - 3, w + 6, H + 6, r + 3); g.strokeStyle = FILO; g.lineWidth = 6; g.stroke(); canto(w, H, r); } else { rr(-w / 2, -H / 2, w, H, r); g.strokeStyle = col; g.lineWidth = Math.max(4, px * 0.075); g.stroke(); }
    if (o.ic) o.ic(-w / 2 + 0.95 * px); txt(s, ic * px * 0.5, px * 0.355, px, o.lleno ? NEGRO : BLANCO, 400, 'center', 'Bebas'); g.restore();
  }
  // la placa: el dato y, debajo, de qué
  function placa(x, y, s, sub, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 118, ps = o.ps || 46, col = o.col || ORO; if (a <= 0.005) return; const w = Math.max(ancho(s, px), ancho(sub, ps, 'Inter', 800)) + 84, H = px * 0.86 + ps * 1.05 + 50; reg(o.n || s, x, y, w, H);
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(o.e ?? 1, o.e ?? 1); rr(-w / 2, -H / 2, w, H, 28); sombra(30, 9); g.fillStyle = relleno(col, -H / 2, H / 2); g.fill(); nada(); rr(-w / 2 - 3, -H / 2 - 3, w + 6, H + 6, 31); g.strokeStyle = FILO; g.lineWidth = 6; g.stroke(); canto(w, H, 28, 5);
    txt(s, 0, -H / 2 + 22 + px * 0.72, px, NEGRO, 400, 'center', 'Bebas'); txt(sub, 0, H / 2 - 25, ps, NEGRO, 800, 'center', 'Inter'); g.restore();
  }
  // letras grandes sueltas, con contorno
  function suelta(x, y, s, px, o = {}) {
    const a = cl(o.a ?? 1); if (a <= 0.005) return; reg(o.n || s, x, y, ancho(s, px), px * 0.8);
    g.save(); g.globalAlpha *= a; g.translate(x, y); if (o.gira) g.rotate(o.gira); g.scale(o.e ?? 1, o.e ?? 1); g.lineJoin = 'round'; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; const b = px * 0.355;
    sombra(28, 8, 'rgba(0,0,0,0.7)'); g.strokeStyle = 'rgba(8,10,14,0.95)'; g.lineWidth = px * 0.17; g.strokeText(s, 0, b); nada(); if (o.filo) { g.strokeStyle = o.filo; g.lineWidth = px * 0.075; g.strokeText(s, 0, b); }
    g.fillStyle = '#FFFFFF'; g.fillText(s, 0, b); g.restore();
  }
  const disco = (x, y, r, col, e, a, dentro, n) => { if (a <= 0.005) return; reg(n, x, y, 2 * r, 2 * r); g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(e, e); g.beginPath(); g.arc(0, 0, r + 4, 0, 7); sombra(20, 6, 'rgba(0,0,0,0.55)'); g.fillStyle = NEGRO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, r - 3, 0, 7); g.fillStyle = relleno(col, -r, r); g.fill(); dentro(r); g.restore(); };

  const cruz = (r, col, w = 0.26) => { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(-0.34 * r, -0.34 * r * s); g.lineTo(0.34 * r, 0.34 * r * s); } g.strokeStyle = col; g.lineWidth = w * r; g.lineCap = 'round'; g.stroke(); };   // ✘
  const sigue = (n, t, dx, dy, x0, x1, y0, y1) => { const q = ancla(n, t); return q && { q, x: cl(q.x + dx, x0, x1), y: cl(q.y + dy, y0, y1) }; };

  // ---------------------------------------------------------------- 1 · el gancho: los dos bocadillos ya están en el primer fotograma, y vuelven en el último para que el final enlace
  function gancho(t) {
    const fin = T.end - 0.30, otra = t > fin, a = otra ? sm(fin, fin + 0.07, t) : 1 - sm(T.preguntan - 0.22, T.preguntan - 0.08, t); if (a <= 0.005) return; const e = otra ? golpe(t, fin, 0.24, 0.6) : 1;
    const o = ancla('operador', t), b = ancla('boca', t);
    if (o) { const w = 640, H = 136, x = cl(o.x - 330, X0 + w / 2, 545), y = cl(o.y + 262, 1440, Y1 - H / 2 - 6); bocadillo(x, y, w, H, { x: o.x - 8, y: o.y + 34 }, { a, n: '¿CORTO EL AGUA?', esquina: true, rabo: 170, aire: 16, base: 24, e, dentro() { emisora(-268, 16, 1.12, S.reloj(t), NEGRO, AZUL); txt('¿CORTO EL AGUA?', 48, 34, 94, NEGRO, 400, 'center', 'Bebas'); } }); }
    if (b) { const w = 344, H = 262, x = cl(b.x + 292, X0 + w / 2, X1 - w / 2 + 46), y = cl(b.y - 262, Y0 + H / 2 + 12, 760), k = 1 + 0.03 * Math.sin(S.reloj(t) * 21) + toque(t, T.grita, 0.08) + toque(t, T.no, 0.2);
      bocadillo(x, y, w, H, { x: b.x + 26, y: b.y - 6 }, { a: otra ? a : a * sm(400, 500, b.y), n: '¡AHORA NO!', rabo: 150, aire: 30, base: 30, r: 44, e: e * (1 + toque(t, T.no, 0.06)), dentro() { txt('¡AHORA', 0, -28, 112, NEGRO, 400, 'center', 'Bebas'); g.save(); g.translate(0, 44); g.scale(k, k); g.rotate(-0.03); txt('NO!', 0, 62, 182, '#E8281F', 400, 'center', 'Bebas'); g.restore(); } }); }
  }
  // ---------------------------------------------------------------- 2 · cinco segundos antes: lo que pasó de verdad. La pregunta y lo que se oyó
  function antes(t) {
    const t0 = TB.atras - 0.06, t1 = T.ahora - 0.16, a = win(t, t0, t1), k = pr(t, t0, 0.5);
    capsula(500, 512, '5 SEGUNDOS ANTES', { a, px: 84, col: AZUL, e: golpe(t, t0), ic: x => { g.save(); g.translate(x + 2 - 10 * Math.sin(k * Math.PI * 3) * (1 - k), 0); g.fillStyle = AZUL; for (const d of [-15, 13]) { g.beginPath(); g.moveTo(d - 14, 0); g.lineTo(d + 14, -21); g.lineTo(d + 14, 21); g.fill(); } g.restore(); } });
  }
  function abajo(t) {
    const t0 = TB.pregunta, t1 = T.ahora - 0.06, a = win(t, t0, t1), q = a > 0.005 && sigue('operador', t, -330, -70, 262, 380, 640, 900);
    if (q) bocadillo(q.x, q.y, 384, 214, { x: q.q.x - 24, y: q.q.y + 26 }, { a, n: '¿CORTO EL AGUA? 2', rabo: 120, aire: 30, base: 26, e: golpe(t, t0, 0.3, 0.4) * (1 + toque(t, T.agua2, 0.07)), dentro() { txt('¿CORTO', 0, -8, 104, NEGRO, 400, 'center', 'Bebas'); txt('EL AGUA?', 0, 82, 104, NEGRO, 400, 'center', 'Bebas'); } });
    // lo que oye él: solo el principio. Y con eso, corta
    const u0 = TB.llega + 0.05, u1 = T.no3 + 0.02, b = win(t, u0, u1, 0.06, 0.12), r = b > 0.005 && sigue('operador', t, -345, -60, 280, 520, 560, 900);
    if (r) bocadillo(r.x, r.y, 430, 148, { x: r.q.x - 24, y: r.q.y + 40 }, { a: b, n: '¡AHORA!', rabo: 110, aire: 30, base: 24, borde: NEGRO, fondo: relleno(VERDE, -74, 74), e: golpe(t, u0, 0.28, 0.4), dentro() { emisora(-160, 16, 1.15, S.reloj(t), NEGRO, '#0b6b34'); txt('¡AHORA!', 44, 41, 112, NEGRO, 400, 'center', 'Bebas'); } });
    const v0 = TB.baja + 0.12, c = win(t, v0, T.no3 - 0.02, 0.05, 0.12), p = c > 0.005 && ancla('palanca', t); if (p) { const x = cl(p.x + 10, 700, 742), y = cl(p.y + 255, 900, 1380); cable({ x: x + 40, y: y - 52 }, { x: p.x, y: p.y + 6 }, eO(pr(t, v0, 0.16)), ROJO, c); capsula(x, y, 'AGUA CORTADA', { a: c, px: 82, col: ROJO, lleno: true, e: golpe(t, v0) }); }
  }
  // ---------------------------------------------------------------- 3 y 4 · el botón: un aro que lo señala, y su nombre. Con «pulsador», lo que quiere decir
  function boton(t) {
    const t0 = TB.boton, tp = TB.ptt, tq = T.push - 0.04, te = T.pulsador - 0.05, t1 = T.sirve - 0.04, a = win(t, t0, t1), q = a > 0.005 && ancla('ptt', t); if (!q) return;
    const m = ppmDe('ptt', t), r = cl(0.032 * m, 74, 132), ha = 1 - sm(TB.pulsa1 - 0.1, TB.pulsa1 + 0.05, t); for (let i = 0; i < 2; i++) { const v = (t - t0 - i * 0.32) / 0.62; if (v > 0) { const w = v % 1; aro(q.x, q.y, r * mx(1.5, 0.9, eO(w)), ORO, 13, a * ha * Math.sin(Math.PI * w)); } }
    aro(q.x, q.y, r * golpe(t, t0, 0.3, 1.8), ORO, 11, a * ha);
    if (t < tp) return; const giro = pr(t, te, 0.24), dos = giro >= 0.5, gx = giro > 0 && giro < 1 ? Math.max(0.05, Math.abs(1 - 2 * giro)) : 1, x = 470, y = 1500, b = win(t, tp, t1);
    cable({ x: x - 30, y: y - 118 }, { x: q.x, y: q.y + mx(0.021 * m, r + 10, ha) }, eO(pr(t, tp, 0.2)), ORO, b, mx(9, 0.01, ha));
    g.save(); g.translate(x, y); g.scale(gx, 1); g.translate(-x, -y);
    if (!dos) placa(x, y, 'PTT', 'push to talk', { n: 'PTT', a: b, px: 226, ps: 66, col: ORO, e: golpe(t, tp) * (1 + toque(t, tq, 0.07)) }); else placa(x, y, 'PULSADOR', 'de inicio de transmisión', { n: 'PULSADOR', a: b, px: 176, ps: 54, col: ORO, e: 1 + toque(t, T.inicio, 0.05) + toque(t, T.transmision, 0.05) });
    g.restore();
  }
  // ---------------------------------------------------------------- 5 · pulsado / suelto: un solo interruptor, que da la vuelta
  function pulsado(t) {
    const t0 = T.sirve + 0.02, t1 = T.mantenlo - 0.02, a = win(t, t0, t1), q = a > 0.005 && ancla('ptt', t); if (!q) return; const v = pr(t, TB.suelta + 0.02, 0.22), no = v >= 0.5, gx = v > 0 && v < 1 ? Math.max(0.05, Math.abs(1 - 2 * v)) : 1, x = 420, y = 1510, col = no ? ROJO : VERDE;
    cable({ x: x - 60, y: y - 70 }, { x: q.x, y: q.y + 0.021 * ppmDe('ptt', t) }, eO(pr(t, t0, 0.2)), col, a, 9); g.save(); g.translate(x, y); g.scale(gx, 1); g.translate(-x, -y);
    capsula(x, y, no ? 'SUELTO' : 'PULSADO', { n: 'interruptor', a, px: 128, col, lleno: true, e: golpe(t, t0) * (1 + toque(t, T.comunicar, 0.06) + toque(t, T.sale, 0.08)), ic: X => { g.save(); g.translate(X, 0); if (no) cruz(66, NEGRO, 0.24); else marca(58, NEGRO, 0.26, pr(t, t0 + 0.08, 0.2)); g.restore(); } }); g.restore();
  }
  // ---------------------------------------------------------------- 6 · mantener pulsado mientras dure: la barra de la transmisión se llena con el dedo encima, hasta el final
  function mantener(t) {
    const t0 = T.mantenlo - 0.02, t1 = T.ahora3 - 0.10, a = win(t, t0, t1, 0.08, 0.16), q = a > 0.005 && ancla('ptt', t); if (!q) return; const f0 = TB.pulsa2, f1 = T.transmision2 + 0.25, k = pr(t, f0, f1 - f0), x0 = 96, x1 = 884, y = 1530, H = 84, xm = mx(x0, x1, k), lleno = k >= 1;
    reg('barra', (x0 + x1) / 2, y - 40, x1 - x0, H + 110); g.save(); g.globalAlpha *= a; const e = golpe(t, t0, 0.3, 0.7); g.translate((x0 + x1) / 2, y); g.scale(e, e); g.translate(-(x0 + x1) / 2, -y);
    rr(x0 - 6, y - H / 2 - 6, x1 - x0 + 12, H + 12, 26); sombra(); g.fillStyle = FONDO; g.fill(); nada(); g.strokeStyle = BLANCO; g.lineWidth = 5; g.stroke();
    if (xm > x0 + 8) { g.save(); rr(x0, y - H / 2, x1 - x0, H, 20); g.clip(); g.fillStyle = relleno(VERDE, y - H / 2, y + H / 2); g.fillRect(x0, y - H / 2, xm - x0, H); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0, y - H / 2 + 6, xm - x0, 7); g.restore(); }
    for (const [xa, xb, co] of [[x0, xm, NEGRO], [xm, x1, BLANCO]]) if (xb > xa) { g.save(); g.beginPath(); g.rect(xa, y - H / 2, xb - xa, H); g.clip(); txt('TRANSMISIÓN', (x0 + x1) / 2, y + 27, 78, co, 400, 'center', 'Bebas'); g.restore(); }
    // el dedo que empuja la barra
    g.save(); g.translate(xm, y - H / 2 - 44); const s = 1 + (lleno ? 0.18 * Math.exp(-(t - f1) * 6) : 0); g.scale(s, s); g.beginPath(); g.arc(0, 0, 47, 0, 7); g.fillStyle = NEGRO; g.fill(); g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fillStyle = relleno(ORO, -40, 40); g.fill(); if (lleno) marca(46, NEGRO, 0.27, pr(t, f1, 0.16)); else txt('PTT', 0, 17, 50, NEGRO, 400, 'center', 'Bebas'); g.beginPath(); g.moveTo(-11, 45); g.lineTo(11, 45); g.lineTo(0, 60); g.fillStyle = NEGRO; g.fill(); g.restore(); g.restore();
    const r = cl(0.032 * ppmDe('ptt', t), 60, 132); if (false && k > 0 && r > 0) { g.save(); g.globalAlpha *= a * (1 - sm(T.transmision2, T.transmision2 + 0.4, t)); g.beginPath(); g.arc(q.x, q.y, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * k); g.lineCap = 'round'; g.strokeStyle = CASCO; g.lineWidth = 21; g.stroke(); g.strokeStyle = VERDE; g.lineWidth = 13; g.stroke(); g.restore(); }
  }
  // ahora sí la oye entera
  function oida(t) { const t0 = TB.llega2, a = win(t, t0, T.semiduplex - 0.35, 0.05, 0.2), q = a > 0.005 && ancla('operador', t); if (q && q.x < 1040) disco(cl(q.x - 82, 100, 884), cl(q.y - 74, 900, 1580), 50, VERDE, golpe(t, t0, 0.3, 0.2), a, r => marca(r, NEGRO, 0.27, pr(t, t0 + 0.06, 0.18)), '✔ oída'); }
  // ---------------------------------------------------------------- 7 · semidúplex: por repetidor
  function semi(t) {
    const t0 = T.semiduplex - 0.03, t1 = T.mientras2 - 0.04, a = win(t, t0, t1); placa(500, 1510, 'SEMIDÚPLEX', 'por un repetidor', { a, px: 150, ps: 56, col: AZUL, e: golpe(t, t0) * (1 + toque(t, T.pasa, 0.05)) });
    const u0 = T.repetidor - 0.04, u1 = T.mientras2 + 0.1, b = win(t, u0, u1), q = b > 0.005 && ancla('repe', t); if (!q) return; const px = 78, w = ancho('REPETIDOR', px) + px, x = X1 - w / 2 + 24, y = cl(q.y - 60, Y0 + 90, 860); const qa = ancla('repeAlto', t) || q; cable({ x: x - w / 2, y }, { x: qa.x + 10, y: qa.y + 0.2 * (q.y - qa.y) }, eO(pr(t, u0, 0.2)), AZUL, b); capsula(x, y, 'REPETIDOR', { a: b, px, col: AZUL, e: golpe(t, u0) });
  }
  // ---------------------------------------------------------------- 8 · los subtonos: la llave
  function subtonos(t) { const t0 = T.subtonos - 0.04, t1 = T.abre + 0.42, a = win(t, t0, t1); placa(500, 1546, 'SUBTONOS', 'la llave del repetidor', { a, px: 124, ps: 48, col: ORO, e: golpe(t, t0) * (1 + toque(t, TB.abierto, 0.08)) }); }
  // ---------------------------------------------------------------- 9 · la pregunta: dos cartas, A y B, que se contestan con una letra
  function duda(t) {
    const t1 = T.elite - 0.04; [[TB.duda1, 'A', '¿PULSÓ', 'TARDE?', 574, AZUL], [TB.duda2, 'B', '¿SOLTÓ', 'PRONTO?', 806, ORO]].forEach(([t0, L, u, v, y, col], i) => { const a = win(t, t0, t1, 0.07, 0.16); if (a <= 0.005) return; const w = 416, H = 212, x = 730, e = golpe(t, t0, 0.32, 0.4) * (1 + toque(t, i ? T.pronto : T.tarde, 0.07) + (t > T.comenta ? latido(t, T.comenta + 0.1 + 0.28 * i, 0.9, 0.035) : 0));
      reg('duda ' + L, x, y, w, H); g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(e, e); rr(-w / 2, -H / 2, w, H, 34); sombra(28, 9, 'rgba(0,0,0,0.6)'); g.fillStyle = NEGRO; g.fill(); nada(); rr(-w / 2 + 7, -H / 2 + 7, w - 14, H - 14, 28); g.fillStyle = grad(-H / 2, H / 2, '#FFFFFF', '#E9EEF3'); g.fill();
      g.save(); rr(-w / 2 + 7, -H / 2 + 7, w - 14, H - 14, 28); g.clip(); g.fillStyle = relleno(col, -H / 2, H / 2); g.fillRect(-w / 2, -H / 2, 128, H); g.restore(); txt(L, -w / 2 + 69, 52, 150, NEGRO, 400, 'center', 'Bebas'); txt(u, 64, -8, 100, NEGRO, 400, 'center', 'Bebas'); txt(v, 64, 82, cabe('PRONTO?', 104, 250), NEGRO, 400, 'center', 'Bebas'); g.restore(); });
    const tc = T.comenta - 0.05, a = win(t, tc, t1, 0.06, 0.16); capsula(500, 1573, 'COMENTA: ¿A O B?', { n: 'comenta', a, px: 92, col: ORO, lleno: true, e: golpe(t, tc) * (1 + latido(t, tc + 0.3, 0.55, 0.05)), ic: X => globo(X, 2, 1.05, NEGRO, ORO) });
  }
  // ---------------------------------------------------------------- 11 · «¡Mándaselo…!»: el avión de papel sale del rótulo, hace un rizo y acaba señalando el botón de compartir. Se va antes del último medio segundo
  function manda(t) {
    const t0 = TB.casa + 0.04, t1 = Math.min(T.end - 0.55, T.contigo + 0.8), a = win(t, t0, t1, 0.06, 0.14); if (a <= 0.005) return; const px = 104, x = 330, y = 1500;
    const k = e3(pr(t, t0 + 0.12, 0.55)), pt = u => { const v = 2 * Math.PI * cl((u - 0.2) / 0.56), r = 60; return { x: mx(560, 838, u) + r * Math.sin(v), y: y - 34 * Math.sin(Math.PI * u) - r * (1 - Math.cos(v)) }; }, L = []; for (let i = 0; i <= 80 * k; i++) L.push(pt(i / 80)); const p = pt(k), q = pt(Math.max(0, k - 0.02)), llega = sm(0.86, 1, k), gi = Math.atan2(p.y - q.y, p.x - q.x) * (1 - llega), va = t > t0 + 0.67 ? 14 * Math.max(0, Math.sin((t - t0 - 0.67) * 9)) : 0;
    g.save(); g.globalAlpha = a; if (L.length > 12) { g.setLineDash([3, 24]); g.lineCap = 'round'; camino(L.slice(0, -9)); g.strokeStyle = FILO; g.lineWidth = 17; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(); g.setLineDash([]); } g.restore();
    if (k > 0.01) { const s = 1.25 * sm(0, 0.18, k); if (k > 0.2) reg('avión', p.x + va, p.y, 126, 112); g.save(); g.globalAlpha = a; g.translate(p.x + va - 6, p.y); g.rotate(gi); g.scale(s, s); g.lineJoin = 'round'; const pol = (...c) => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
      pol(52, 0, -48, -44, -30, 0, -48, 44); sombra(18, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15; g.stroke(); nada(); pol(52, 0, -48, -44, -30, 0); g.fillStyle = '#FFFFFF'; g.fill(); pol(52, 0, -30, 0, -48, 44); g.fillStyle = '#C9DDEB'; g.fill(); pol(52, 0, -30, 0, -34, 17); g.fillStyle = AZUL; g.fill(); g.restore(); }
    capsula(x, y, 'MÁNDASELO', { a, px, lleno: true, col: ORO, e: golpe(t, t0) * (1 + toque(t, T.contigo, 0.08)) });
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic';
    gancho(t); antes(t); abajo(t); boton(t); pulsado(t); mantener(t); oida(t); semi(t); subtonos(t); duda(t); manda(t); g.restore();
  }
  return { dibujar };
}
