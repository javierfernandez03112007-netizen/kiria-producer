// RÓTULOS de «Piden un kilo» (el código ICAO), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, txt, rr, proj, T, S, P, M, … });   ROT.dibujar(t);
// Las letras protagonistas son 3D (KILO, ICAO, la tabla, IKER, la oferta): aquí ni se tapan ni se repiten. Los subtítulos los pone compose.py en y = 330 (nada entre 250 y 420).
// Tres familias y ninguna más: BOCADILLO blanco = alguien habla por la radio · letras sueltas o placa = el dato · trazo (flecha, aro, raya) = «mira aquí».
// Todo se coloca con proj() en cada fotograma y las letras 3D se buscan en su sitio de pagina.js: si cambia la cámara, se recoloca solo. Función pura de t; ni un segundo a mano.
// h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo. Nada por debajo de 1655 ni en x > 940 entre 900 y 1600; márgenes de 60 px.
import { cl, mx, sm, pr, e3, eO, bk, PALABRAS } from './estado.js';
import { paginas } from './pagina.js';
import { ancho as anchoL } from './letras/metricas.js';
export const ORO = '#FFC83D', ROJO = '#FF5A4E', AZUL = '#3FB6FF', VERDE = '#3EF08A', BLANCO = '#F4F6F8', NEGRO = '#0b0d10';
const FONDO = 'rgba(8,10,14,0.88)', CASCO = 'rgba(8,10,14,0.62)', FILO = 'rgba(8,10,14,0.92)', X0 = 60, X1 = 940, Y0 = 428, Y1 = 1655;

export function makeRotulos(h) {
  const { g, txt, rr, proj, T, S, P, M } = h, TB = S.TB, VEC = P('heli', 0), PG = paginas(anchoL, PALABRAS);
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.08, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.32, s0 = 0.55) => mx(s0, 1, bk(pr(t, t0, d)));                    // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.16) => (t < t0 ? 0 : k * Math.sin(Math.PI * cl((t - t0) / (2 * d))) * Math.exp(-(t - t0) * 2));
  const latido = (t, t0, per = 0.62, k = 0.05) => { if (t < t0) return 0; const u = ((t - t0) % per) / per; return k * (Math.exp(-Math.pow((u - 0.12) / 0.07, 2)) + 0.6 * Math.exp(-Math.pow((u - 0.34) / 0.08, 2))); };
  const V = p => VEC.clone().set(p[0], p[1], p[2]);
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  // la caja en pantalla de unas letras 3D colocadas por pagina.js (0,72: alto de mayúscula respecto al cuerpo no hace falta: «alto» ya es el de la letra)
  const caja = L => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const e of L) { const [x, y, z, w] = e.q, U = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], R = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], m = anchoL(e.ch, 1).total / 2; for (const s of [-m, m]) for (const v of [0, 1]) { const p = en(V([0, 1, 2].map(i => e.p[i] + e.alto * (s * R[i] + v * U[i])))); if (!p) return null; a = Math.min(a, p.x); c = Math.max(c, p.x); b = Math.min(b, p.y); d = Math.max(d, p.y); } } return { x0: a, y0: b, x1: c, y1: d, x: (a + c) / 2, y: (b + d) / 2, w: c - a, h: d - b }; };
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
      if (lado) { const s = Math.sign(dx); g.moveTo(p.x, p.y - s * b); g.lineTo(z.x, z.y); g.lineTo(p.x, p.y + s * b); } else { const s = Math.sign(dy); g.moveTo(p.x + s * b, p.y); g.lineTo(z.x, z.y); g.lineTo(p.x - s * b, p.y); } g.closePath(); } };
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

  // ---------------------------------------------------------------- 1 · «Piden un kilo»: quién lo pide. Ya está en el primer fotograma, y vuelve en el último para que el final enlace
  function pide(t) {
    const fin = T.end - 0.34, otra = t > fin, a = otra ? sm(fin, fin + 0.07, t) : 1 - sm(T.caen - 0.2, T.caen - 0.06, t), q = a > 0.005 && ancla('iker', t); if (!q) return;
    const w = 420, H = 152, x = cl(q.x - 175, X0 + w / 2 + 8, X1 - w / 2 - 8), y = cl(q.y - 232, 1130, Y1 - H / 2 - 8);
    bocadillo(x, y, w, H, { x: q.x, y: q.y - 14 }, { a, n: 'UN KILO', rabo: 130, aire: 26, e: (otra ? golpe(t, fin, 0.26, 0.5) : 1) * (1 + toque(t, T.kilo, 0.13)), dentro() { emisora(-148, 15, 1.28, t); txt('UN KILO', 43, 45, 126, NEGRO, 400, 'center', 'Bebas'); } });
  }
  // ---------------------------------------------------------------- 2 y 3 · el peso corre de 1 kg a 3.000 kg mientras cae y se estampa: 3 TONELADAS. Debajo del golpe del agua, nunca encima. Con «no es un error», su ✔
  const miles = n => (n >= 1000 ? Math.floor(n / 1000) + '.' + String(n % 1000).padStart(3, '0') : String(n));
  function toneladas(t) {
    const t0 = T.caen - 0.02, ts = T.tres - 0.04, f = T.kilo2 - 0.22, x = 474, y = 1345; if (t < t0 || t > f) return;
    if (t < ts) { const k = pr(t, t0 + 0.03, ts - t0 - 0.05), n = Math.max(1, Math.round(Math.pow(3000, k))); return suelta(x, y, miles(n) + ' KG', 168, { n: 'peso', a: sm(t0, t0 + 0.05, t), filo: AZUL, e: mx(0.8, 1, k) }); }
    const u = pr(t, ts, 0.15), px = cabe('3 TONELADAS', 210, 790), a = 1 - sm(f - 0.14, f, t), d = t - ts, k = Math.exp(-d * 11), bota = u < 1 ? mx(1.3, 1, u * u) : 1 - 0.05 * Math.sin((d - 0.15) * 34) * Math.exp(-(d - 0.15) * 13);
    if (d > 0.13 && d < 0.5) { const v = pr(d, 0.13, 0.37), W = ancho('3 TONELADAS', px); g.save(); g.globalAlpha = (1 - v) * 0.9; g.strokeStyle = '#fff'; g.lineWidth = 9 * (1 - v) + 1; g.translate(x, y); g.rotate(-0.045); rr(-W / 2 - 26 - 46 * eO(v), -px * 0.44 - 40 * eO(v), W + 52 + 92 * eO(v), px * 0.88 + 80 * eO(v), 30); g.stroke(); g.restore(); }
    suelta(mx(540, x, u) + (d > 0.15 ? 7 * k * Math.sin(d * 90) : 0), y, '3 TONELADAS', px, { a: a * sm(0, 0.35, u), filo: AZUL, gira: -0.045, e: bota * (1 + toque(t, T.toneladas, 0.06)) });
    const te = T.error - 0.05; if (t > te) disco(x + 404, y - 134, 54, VERDE, golpe(t, te, 0.3, 0.2), a * sm(te, te + 0.05, t), r => marca(r, NEGRO, 0.27, pr(t, te + 0.06, 0.18)), '✔ error');
  }
  // ---------------------------------------------------------------- 4 · «este helicóptero»: qué es una K, debajo del KILO de 3D y del cubo
  function esta(t) {
    const t0 = T.este - 0.04, t1 = T.con - 0.06, a = win(t, t0, t1), x = 500, y = 1550;
    placa(x, y, '+3.000 LITROS', 'helicóptero K', { a, px: 124, ps: 50, e: golpe(t, t0) * (1 + toque(t, T.heli, 0.07)) });
  }
  // ---------------------------------------------------------------- 5 · el ruido de las palas baja en ondas quebradas; el piloto no ha entendido: «¿?». Con KILO, ✔
  function ruido(t) {
    const t0 = T.con + 0.04, t1 = T.una2 + 0.1, a = win(t, t0, t1, 0.25, 0.3), c = a > 0.005 && en(P('heli', t).setY(P('heli', t).y + 2.2)), i = ancla('radio', t); if (!c || !i) return;
    const R = mx(Math.min(1150, Math.hypot(i.x - c.x, i.y - c.y) * 0.9), Math.max(260, 800 - c.y), sm(T.una - 0.1, T.una + 0.4, t)), ang = Math.atan2(i.y - c.y, i.x - c.x), fuerte = 1 + 0.8 * win(t, T.pierde - 0.2, T.una2, 0.1, 0.3), velo = al => { const q = g.createLinearGradient(0, 424, 0, 500); q.addColorStop(0, `rgba(255,255,255,0)`); q.addColorStop(1, `rgba(255,255,255,${al.toFixed(3)})`); return q; };
    g.save(); g.lineJoin = g.lineCap = 'round'; const n = 6; for (let j = 0; j < n; j++) { const v = ((t - t0) * 0.75 + j / n) % 1, r = mx(0.3, 1, v) * R, al = a * sm(0, 0.12, v) * (1 - sm(0.72, 1, v)) * 0.66, L = []; if (al < 0.01) continue; const N = 84, am = 10 * fuerte; for (let k = 0; k <= N; k++) { const u = k / N - 0.5, b = ang + u * 1.05, z = (k % 2 ? 1 : -1) * am * (0.35 + 0.65 * Math.abs(Math.sin(k * 1.9 + j * 2.7 + Math.floor(t * 20) * 1.3))) * (1 - Math.pow(2 * Math.abs(u), 3)); L.push({ x: c.x + (r + z) * Math.cos(b), y: c.y + (r + z) * Math.sin(b) }); } camino(L); g.strokeStyle = velo(al); g.lineWidth = 3.2; g.stroke(); } g.restore();
  }
  function piloto(t) {
    const t0 = T.pierde - 0.06, tl = TB.llegaKilo, t1 = T.es - 0.03, a = win(t, t0, t1, 0.06), q = a > 0.005 && ancla('heli', t); if (!q) return; const ok = pr(t, tl, 0.2), gx = ok > 0 && ok < 1 ? Math.max(0.05, Math.abs(1 - 2 * ok)) : 1, si = ok >= 0.5, x = cl(q.x + 285, 230, 790), y = cl(q.y + 290, 540, 850);
    bocadillo(x, y, 218, 170, { x: x - 40, y: y - 160 }, { a, n: '¿?', rabo: 40, base: 30, aire: 0, r: 46, borde: NEGRO, fondo: relleno(si ? VERDE : ROJO, -85, 85), e: golpe(t, t0, 0.32, 0.3) * (1 + toque(t, tl + 0.08, 0.22)), dentro() { g.scale(gx, 1); if (si) marca(88, NEGRO, 0.24, pr(t, tl + 0.1, 0.18)); else txt('¿?', 0, 58, 164, '#FFFFFF', 400, 'center', 'Bebas'); } });
  }
  // ---------------------------------------------------------------- 6 · «Es el código ICAO»: qué es, debajo de las cuatro letras
  function icao(t) {
    const t0 = T.icao + 0.12, t1 = T.leelo - 0.02, a = win(t, t0, t1), c = a > 0.005 && caja(PG.icaoFila); if (!c) return; const px = 112; capsula(cl(c.x, 470, 540) - 20, c.y1 + 150, 'ALFABETO DE RADIO', { a, px, col: ORO, e: golpe(t, t0) });
  }
  // ---------------------------------------------------------------- 7 · «Léelo al revés»: la flecha sube por el hueco de la derecha, y cada palabra la empuja un piso
  function reves(t) {
    const t0 = T.reves - 0.04, t1 = T.cada - 0.06, a = win(t, t0, t1, 0.12, 0.2); if (a <= 0.005) return; const F = PG.icaoCol.map(caja); if (F.some(f => !f)) return; const [I, C, A, O] = F;
    const x = (x => cl(x, A.x1 + 100, X1 - 70))(812), ya = O.y0 - 34, yb = I.y1 + 38, k = [[T.organizacion, 0.24], [T.aviacion, 0.24], [T.civil, 0.26], [T.internacional, 0.26]].reduce((s, [ti, d]) => s + d * e3(pr(t, ti - 0.03, 0.34)), 0), W = 54, cab = 92;
    const flecha = (y0, y1, m) => { const n = Math.min(cab, Math.max(1, y0 - y1)); g.beginPath(); g.moveTo(x - W / 2 - m, y0 + m); g.lineTo(x - W / 2 - m, y1 + n + m * 0.6); g.lineTo(x - cab * 0.72 - m * 1.5, y1 + n + m * 0.6); g.lineTo(x, y1 - m * 1.35); g.lineTo(x + cab * 0.72 + m * 1.5, y1 + n + m * 0.6); g.lineTo(x + W / 2 + m, y1 + n + m * 0.6); g.lineTo(x + W / 2 + m, y0 + m); g.closePath(); };
    reg('flecha', x, (ya + yb) / 2, cab * 1.5, ya - yb); g.save(); g.globalAlpha = a; g.lineJoin = 'round';
    const s = eO(pr(t, t0, 0.35)), alto = mx(ya - 120, yb, s); flecha(ya, alto, 0); g.fillStyle = 'rgba(8,10,14,0.5)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.stroke();     // el carril: ya dice hacia dónde
    if (k > 0.01) { const y1 = Math.min(mx(ya - 30, yb, k), ya - 30); flecha(ya, y1, 0); g.fillStyle = grad(yb, ya, '#FFE07A', '#FFC23A', '#EE9420'); g.fill(); g.strokeStyle = FILO; g.lineWidth = 7; g.stroke(); }
    else { const u = ((t - t0) * 1.6) % 1, y = mx(ya - 40, yb + 90, u); g.globalAlpha = a * s * Math.sin(Math.PI * u); camino([{ x: x - 11, y: y + 11 }, { x, y: y - 8 }, { x: x + 11, y: y + 11 }]); g.strokeStyle = ORO; g.lineWidth = 9; g.lineCap = 'round'; g.stroke(); }
    g.restore();
  }
  // ---------------------------------------------------------------- 8 · la tabla se explica sola: solo una marca pequeña, en el hueco de abajo entre las dos columnas
  function az(t) {
    const t0 = T.alfabeto - 0.03, t1 = T.y8 - 0.05, a = win(t, t0, t1), i = a > 0.005 && caja(PG.tabla[12]), d = i && caja(PG.tabla[25]); if (!d) return; const x = (i.x1 + d.x0) / 2, y = Math.min(d.y - 2, Y1 - 44), px = 60, k = eO(pr(t, t0 + 0.05, T.una3 - t0));
    const w = 190, H = 80, e = golpe(t, t0); reg('A-Z', x, y, w, H); g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(e, e); rr(-w / 2, -H / 2, w, H, H / 2); sombra(); g.fillStyle = FONDO; g.fill(); nada(); g.strokeStyle = ORO; g.lineWidth = 5; g.stroke(); txt('A', -58, 21, px, BLANCO, 400, 'center', 'Bebas'); g.globalAlpha = a * sm(0.8, 1, k); txt('Z', 58, 21, px, BLANCO, 400, 'center', 'Bebas'); g.globalAlpha = a;
    g.strokeStyle = ORO; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; const z = mx(-32, 30, k); g.beginPath(); g.moveTo(-32, 0); g.lineTo(z, 0); g.moveTo(z - 11, -11); g.lineTo(z, 0); g.lineTo(z - 11, 11); g.stroke(); g.restore();
  }
  // ---------------------------------------------------------------- 9 · «el más extendido a nivel internacional», entre los montes de las banderas y la tabla: ni unas ni otra se tapan
  function mundo(t) {
    const t0 = T.mas - 0.02, t1 = T.iker - 0.40, a = win(t, t0, t1); const f = a > 0.005 && caja(PG.tabla[0]); if (!f) return; placa(540, Math.max(f.y0 - 165, 540), 'EL MÁS EXTENDIDO', 'a nivel internacional', { a, px: 116, ps: 44, col: ORO, e: golpe(t, t0) * (1 + toque(t, T.extendido, 0.06)) });
  }
  // ---------------------------------------------------------------- 10 · «Iker es…»: quién es Iker, y un aro en cada inicial al decir su palabra
  function iker(t) {
    const t0 = T.iker + 0.3, t1 = T.y10 - 0.06, a = win(t, t0, t1), q = a > 0.005 && ancla('iker', t); if (q && q.y < 1900) { const v = a * sm(1900, 1830, q.y), px = 96, x = q.x + 300, y = cl(q.y - 70, 1200, Y1 - 75), w = ancho('IKER', px) + px, k = eO(pr(t, t0 + 0.05, 0.22)); cable({ x: x - w / 2, y }, { x: q.x + 34, y: q.y - 8 }, k, ORO, v); capsula(x, y, 'IKER', { a: v, px, col: ORO, e: golpe(t, t0) * (1 + toque(t, T.romeo + 0.3, 0.16)) }); }
    [T.india, T.kilo3, T.echo, T.romeo].forEach((ti, i) => { const u = pr(t, ti - 0.02, 0.5); if (u <= 0 || u >= 1) return; const c = caja([PG.iker[i][0]]); if (c) aro(c.x, c.y, Math.max(c.w, c.h) * mx(0.42, 0.74, eO(u)), ORO, 13 * (1 - u) + 2, 1 - u * u); });
  }
  // ---------------------------------------------------------------- 11 · «Y tú, por radio… ¿cómo te llamas?»: te lo pregunta la emisora. Una casilla con el cursor parpadeando, esperándote; con «Comenta», la casilla es el botón
  function tuNombre(t) {
    const t0 = T.tu - 0.06, t1 = T.elite, a = win(t, t0, t1, 0.07, 0.16), q = a > 0.005 && ancla('radio', t); if (!q) return; const tc = T.comenta - 0.2, w = 366, H = 186, x = X1 - w / 2 - 4, y = Y1 - H / 2 - 24, qc = ancla('iker', t) || q, b = pr(t, tc, 0.22), boton = b >= 0.5;
    bocadillo(x, y, w, H, { x: qc.x + 32, y: qc.y + 14 }, { a, n: '¿TU NOMBRE?', rabo: 90, aire: 4, base: 22, r: 36, borde: NEGRO, e: golpe(t, t0, 0.34, 0.4) * (1 + toque(t, T.como, 0.09) + toque(t, T.comenta, 0.1)), dentro() {
      g.scale(0.89, 0.89); txt('¿TU NOMBRE?', 0, -18, cabe('¿TU NOMBRE?', 110, 366), NEGRO, 400, 'center', 'Bebas'); g.translate(0, 49); const W = 366, h2 = 86; g.scale(1, b > 0 && b < 1 ? Math.max(0.05, Math.abs(1 - 2 * b)) : 1);
      if (!boton) { rr(-W / 2, -h2 / 2, W, h2, 16); g.fillStyle = '#FFFFFF'; g.fill(); g.strokeStyle = AZUL; g.lineWidth = 6; g.stroke(); if (((t - t0) % 0.56) < 0.34) { rr(-W / 2 + 24, -27, 8, 54, 4); g.fillStyle = NEGRO; g.fill(); } g.strokeStyle = 'rgba(11,13,16,0.3)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(-W / 2 + 54 + i * 54, 24); g.lineTo(-W / 2 + 90 + i * 54, 24); } g.stroke(); }
      else { const e = 1 + latido(t, tc + 0.25, 0.5, 0.05); g.scale(e, e); rr(-W / 2, -h2 / 2, W, h2, 42); g.fillStyle = grad(-42, 42, ...TINTA[ORO]); g.fill(); g.strokeStyle = NEGRO; g.lineWidth = 6; g.stroke(); globo(-118, 2, 1.0, NEGRO, ORO); txt('COMENTA', 34, 28, 80, NEGRO, 400, 'center', 'Bebas'); }
    } });
  }
  // ---------------------------------------------------------------- 12 · la oferta son las letras 3D: solo se subraya el precio
  function precio(t) {
    const t0 = TB.precio + 0.05, t1 = T.mandaselo - 0.05, a = win(t, t0, t1, 0.04, 0.16), c = a > 0.005 && caja(PG.oferta[2]); if (!c) return; const k = e3(pr(t, t0, 0.34)), y = c.y1 + 62, x0 = c.x0 + 40, x1 = Math.min(c.x1 - 20, X1 - 20), N = 40, L = []; for (let i = 0; i <= N * k; i++) { const u = i / N; L.push({ x: mx(x0, x1, u), y: y - 16 * Math.sin(Math.PI * u) - 12 * u }); } if (L.length < 2) return; reg('raya 75', (x0 + x1) / 2, y - 14, x1 - x0, 40);
    g.save(); g.globalAlpha = a; g.lineCap = g.lineJoin = 'round'; for (const [col, w] of [[FILO, 30], [ORO, 19]]) { camino(L); g.strokeStyle = col; g.lineWidth = w; g.stroke(); } camino(L.map(p => ({ x: p.x, y: p.y - 5 }))); g.strokeStyle = '#FFF0B8'; g.lineWidth = 4; g.stroke(); g.restore();
  }
  // ---------------------------------------------------------------- 13 · «¡Mándaselo…!»: el avión de papel sale del rótulo, hace un rizo y acaba señalando el botón de compartir. Se va antes del último medio segundo
  function manda(t) {
    const t0 = T.mandaselo - 0.02, t1 = Math.min(T.end - 0.55, T.contigo + 0.8), a = win(t, t0, t1, 0.06, 0.14); if (a <= 0.005) return; const px = 104, x = 330, y = 1500;
    const k = e3(pr(t, t0 + 0.12, T.quien - t0 + 0.05)), pt = u => { const v = 2 * Math.PI * cl((u - 0.2) / 0.56), r = 60; return { x: mx(560, 838, u) + r * Math.sin(v), y: y - 34 * Math.sin(Math.PI * u) - r * (1 - Math.cos(v)) }; }, L = []; for (let i = 0; i <= 80 * k; i++) L.push(pt(i / 80)); const p = pt(k), q = pt(Math.max(0, k - 0.02)), llega = sm(0.86, 1, k), gi = Math.atan2(p.y - q.y, p.x - q.x) * (1 - llega), va = t > t0 + 0.12 + (T.quien - t0 + 0.05) ? 14 * Math.max(0, Math.sin((t - T.quien) * 9)) : 0;
    g.save(); g.globalAlpha = a; if (L.length > 12) { g.setLineDash([3, 24]); g.lineCap = 'round'; camino(L.slice(0, -9)); g.strokeStyle = FILO; g.lineWidth = 17; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(); g.setLineDash([]); } g.restore();
    if (k > 0.01) { const s = 1.25 * sm(0, 0.18, k); if (k > 0.2) reg('avión', p.x + va, p.y, 126, 112); g.save(); g.globalAlpha = a; g.translate(p.x + va - 6, p.y); g.rotate(gi); g.scale(s, s); g.lineJoin = 'round'; const pol = (...c) => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
      pol(52, 0, -48, -44, -30, 0, -48, 44); sombra(18, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15; g.stroke(); nada(); pol(52, 0, -48, -44, -30, 0); g.fillStyle = '#FFFFFF'; g.fill(); pol(52, 0, -30, 0, -48, 44); g.fillStyle = '#C9DDEB'; g.fill(); pol(52, 0, -30, 0, -34, 17); g.fillStyle = AZUL; g.fill(); g.restore(); }
    capsula(x, y, 'MÁNDASELO', { a, px, lleno: true, col: ORO, e: golpe(t, t0) * (1 + toque(t, T.contigo, 0.08)) });
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic';
    ruido(t); pide(t); toneladas(t); esta(t); piloto(t); icao(t); reves(t); az(t); mundo(t); iker(t); tuNombre(t); precio(t); manda(t); g.restore();
  }
  return { dibujar };
}
