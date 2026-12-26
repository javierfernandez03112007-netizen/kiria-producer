// RÓTULOS de «¿Un pavo real?» (el formador de cortina), con el estilo de los dos virales y de la bomba centrífuga: pocas palabras, pegadas a su
// cosa (cápsula negra con borde de color, placa de color, raya y punto). La voz no se repite en paneles: los subtítulos los pone compose.py en y = 330.
//   const ROT = makeRotulos({ g, txt, rr, proj, W2, H2, T, S, P, borde, enCola, LIN, SIT });   ROT.dibujar(t);   // capa 2D ya limpia, en px de 1080 × 1920
// P(nombre) → Vector3 del mundo ('tubo', 'tu', 'poste', 'A', 'B', 'C') · borde(u) y enCola(ang, r) → puntos de la cola de agua · proj(v) → { x, y, ok }.
// h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo. Nada entre y = 250 y 420 ni por debajo de 1660; márgenes de 60 px.
// Todo se coloca con proj() en cada fotograma y se mide con la escena (px por metro, radio de la cola): si cambia la cámara, se recoloca solo.
// TODO es función pura de t y cuelga de las cues (T) y los sucesos (S.TB): ni un segundo escrito a mano.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ORO = '#FFC83D', ROJO = '#FF5A4E', AZUL = '#3FB6FF', TURQUESA = '#22DCC4', BLANCO = '#F4F6F8', NEGRO = '#0b0d10';
const FONDO = 'rgba(8,10,14,0.84)', CASCO = 'rgba(8,10,14,0.62)', M = 60, Y0 = 428, Y1 = 1655;

export function makeRotulos(h) {
  const { g, txt, rr, proj, S, T } = h, TB = S.TB, W2 = h.W2 || 1080;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.09, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.32, s0 = 0.62) => mx(s0, 1, bk(pr(t, t0, d)));                    // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.16, d = 0.16) => (t < t0 ? 0 : k * Math.sin(Math.PI * cl((t - t0) / (2 * d))) * Math.exp(-(t - t0) * 2));   // un golpe suelto sobre lo que ya está
  const latido = (t, t0, per = 0.62, k = 0.05) => { if (t < t0) return 0; const u = ((t - t0) % per) / per; return k * (Math.exp(-Math.pow((u - 0.12) / 0.07, 2)) + 0.6 * Math.exp(-Math.pow((u - 0.34) / 0.08, 2))); };
  const V = (x, y, z) => h.P('A').clone().set(x, y, z);
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) ? p : null; };
  const ancla = n => { try { return en(h.P(n)); } catch (e) { return null; } };
  const pxm = v => { const a = v && en(v), b = v && en(v.clone().setY(v.y + 1)); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 80; };   // píxeles por metro en ese punto
  const reg = (n, x, y, w, alto) => { if (h.registro) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const oro = (y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, '#FFE07A'); q.addColorStop(0.55, '#FFC23A'); q.addColorStop(1, '#EE9420'); return q; };
  const rojo = (y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, '#FF7463'); q.addColorStop(0.5, '#FF5547'); q.addColorStop(1, '#E8382F'); return q; };
  const canto = (w, alto, r, m = 4.5) => { const q = g.createLinearGradient(0, -alto / 2, 0, alto * 0.1); q.addColorStop(0, 'rgba(255,255,255,0.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = q; g.lineWidth = 3; g.stroke(); };   // un canto de luz fino
  // la marquesina tapa parte de la cola: su silueta en pantalla (envolvente convexa de la caja). tras(H, f): f(1) por fuera y f(k), tenue, por dentro
  const techo = () => {
    const O = h.SIT && h.SIT.MARQUESINA, Q = []; if (!O) return null; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const y of [O.y0, O.y1]) { const p = en(V(O.x + i * O.a / 2, y, O.z + j * O.f / 2)); if (!p) return null; Q.push(p); }
    Q.sort((a, b) => a.x - b.x || a.y - b.y); const mitad = L => { const R = []; for (const p of L) { while (R.length > 1 && (R[R.length - 1].x - R[R.length - 2].x) * (p.y - R[R.length - 2].y) <= (R[R.length - 1].y - R[R.length - 2].y) * (p.x - R[R.length - 2].x)) R.pop(); R.push(p); } return R.slice(0, -1); };
    return [...mitad(Q), ...mitad([...Q].reverse())];
  };
  const tras = (H, f, k = 0.4) => { if (!H) return f(1); for (const v of [1, k]) { g.save(); camino(H); g.closePath(); if (v === 1) g.rect(-60, -60, W2 + 120, 2040); g.clip('evenodd'); f(v); g.restore(); } };
  const camino = L => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); };

  // ---------------------------------------------------------------- iconos (centrados en cx, 0; ≈ 46 px de alto con s = 1)
  function icono(tipo, cx, col, s = 1) {
    g.save(); g.translate(cx, 0); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    if (tipo === 'gota') { g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(21, 0, 18, 21, 0, 21); g.bezierCurveTo(-18, 21, -21, 0, 0, -26); g.fillStyle = col; g.fill(); g.beginPath(); g.arc(0, 4, 10, 0.5, 1.7); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3.6; g.stroke(); }
    else if (tipo === 'aviso') { g.beginPath(); g.moveTo(0, -22); g.lineTo(25, 21); g.lineTo(-25, 21); g.closePath(); g.fillStyle = g.strokeStyle = col; g.lineWidth = 7; g.stroke(); g.fill(); g.strokeStyle = g.fillStyle = ROJO; g.lineWidth = 6.5; g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 5); g.stroke(); g.beginPath(); g.arc(0, 15.5, 3.9, 0, 7); g.fill(); }
    else if (tipo === 'movil') { rr(-6, -29, 33, 58, 7); g.fillStyle = col; g.fill(); rr(-1, -21, 23, 40, 2.5); g.fillStyle = '#FFF6DC'; g.fill(); g.beginPath(); g.arc(10.5, 24, 2, 0, 7); g.fill(); for (const [c, w] of [['#FFC43C', 17], [col, 8.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-31, -1); g.lineTo(11, -1); g.moveTo(0, -12); g.lineTo(11.5, -1); g.lineTo(0, 10); g.stroke(); } }
    else if (tipo === 'bocadillo') { g.fillStyle = BLANCO; g.beginPath(); g.moveTo(-17, 8); g.lineTo(-20, 28); g.lineTo(2, 14); g.fill(); g.beginPath(); g.ellipse(0, -3, 29, 21, 0, 0, 7); g.fill(); g.fillStyle = NEGRO; for (const x of [-12, 0, 12]) { g.beginPath(); g.arc(x, -3, 3.6, 0, 7); g.fill(); } }
    g.restore();
  }
  // ---------------------------------------------------------------- la cápsula. modo: 'negra' (borde de color) · 'color' (rellena) · 'oro' (rellena, en degradado)
  const HUECO = { gota: 0.84, aviso: 1.12, movil: 1.16, bocadillo: 1.14 };                                        // lo que ocupa cada icono, en alturas de letra
  const talla = (s, px, ic) => { const L = s.split('\n'); return { w: Math.max(...L.map(l => ancho(l, px))) + (1.1 + (ic ? HUECO[ic] : 0)) * px, h: px * (1.4 + 0.94 * (L.length - 1)) }; };   // «\n»: dos renglones
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 60, col = o.col || ORO, modo = o.modo || 'negra'; if (a <= 0.005) return;
    const { w, h: alto } = talla(s, px, o.ic), e = o.e ?? 1, r = o.r ?? Math.min(alto / 2, px * 0.7), lleno = modo !== 'negra', L = s.split('\n'); if (o.n !== null) reg(o.n || s, x, y, w, alto);
    g.save(); g.globalAlpha = a; g.translate(x, y); if (o.gira) g.rotate(o.gira); g.scale(e, e);
    rr(-w / 2, -alto / 2, w, alto, r); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 22; g.shadowOffsetY = 7;
    g.fillStyle = !lleno ? FONDO : modo === 'oro' ? oro(-alto / 2, alto / 2) : col === ROJO ? rojo(-alto / 2, alto / 2) : col; g.fill(); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
    if (lleno) { rr(-w / 2 - 3, -alto / 2 - 3, w + 6, alto + 6, r + 3); g.strokeStyle = 'rgba(8,10,14,0.88)'; g.lineWidth = 6; g.stroke(); canto(w, alto, r); }
    else { g.strokeStyle = col; g.lineWidth = Math.max(4, px * 0.075); g.stroke(); }
    if (o.ic) icono(o.ic, -w / 2 + (0.42 + HUECO[o.ic] / 2) * px, lleno ? NEGRO : col, px / 54);
    L.forEach((l, i) => txt(l, o.ic ? HUECO[o.ic] / 2 * px : 0, px * (0.36 + 0.94 * (i - (L.length - 1) / 2)), px, lleno ? NEGRO : BLANCO, 400, 'center', 'Bebas'));
    if (o.num) { const R = px * 0.44, X = -w / 2 + R * 0.45, Y = -alto / 2 + R * 0.2; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = NEGRO; g.lineWidth = px * 0.085; g.stroke(); txt(String(o.num), X, Y + px * 0.245, px * 0.68, NEGRO, 400, 'center', 'Bebas'); }   // qué nombre va: 1, 2, 3 y 4
    g.restore();
  }
  const pastilla = (x, y, s, px, a, e = 1) => { if (a <= 0.005) return; const w = ancho(s, px, 'Inter', 800) + 1.2 * px, alto = px * 1.52; reg(s, x, y, w, alto); g.save(); g.globalAlpha = cl(a); g.translate(x, y); g.scale(e, e); rr(-w / 2, -alto / 2, w, alto, alto / 2); g.fillStyle = FONDO; g.fill(); txt(s, 0, px * 0.36, px, '#FFFFFF', 800, 'center', 'Inter'); g.restore(); };
  // la raya (con su funda oscura, para que se vea sobre fuego y sobre agua), el punto y la flecha
  const raya = (a, b, k, col, w = 6) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mx(a.x, b.x, k), mx(a.y, b.y, k)); g.strokeStyle = CASCO; g.lineWidth = w + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const aro = (x, y, r, col, w, a = 1) => { if (a <= 0.005 || r <= 0) return; g.save(); g.globalAlpha *= cl(a); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = CASCO; g.lineWidth = w + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.restore(); };
  function flecha(a, b, col, w = 13) {                                         // de a hasta la punta en b
    const L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 8) return; const c = w * 2.5, cuello = Math.max(0, L - c);
    g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x)); g.lineJoin = 'round'; g.beginPath();
    g.moveTo(0, -w * 0.36); g.lineTo(cuello, -w * 0.5); g.lineTo(cuello, -w * 1.25); g.lineTo(L, 0); g.lineTo(cuello, w * 1.25); g.lineTo(cuello, w * 0.5); g.lineTo(0, w * 0.36); g.closePath();
    g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 9; g.stroke(); g.fillStyle = col; g.fill(); g.restore();
  }
  const enMargen = (x, w) => cl(x, M + w / 2 + 4, W2 - M - w / 2 - 4), enAlto = (y, alto) => cl(y, Y0 + alto / 2, Y1 - alto / 2 - 3);

  // ---------------------------------------------------------------- 2 y 6 · PAVO REAL: rodea el tubo rojo con un aro (la PIEZA, no el agua) y lleva su raya hasta la etiqueta
  function pavo(t, t0, t1, tg, o = {}) {
    const a = o.releva ? (t < t0 ? 0 : 1 - sm(t1 - 0.12, t1, t)) : o.deja ? (t < t1 ? sm(t0, t0 + 0.09, t) : 0) : win(t, t0, t1), v = h.P('tubo'), q = en(v); if (a <= 0.005 || !q) return;   // deja / releva: una cápsula se convierte en la otra en un fotograma
    const px = o.px || 88, { w, h: alto } = talla('PAVO REAL', px), k = o.releva ? 1 : eO(pr(t, t0, 0.24)), r = cl(pxm(v) * 0.36, 34, 80), x = enMargen(q.x - (o.dx ?? 250), w), y = enAlto(q.y + r + 112, alto);
    const d = { x: cl(q.x - 40, x - w / 2 + 70, x + w / 2 - 70), y: y - alto / 2 }, n = Math.hypot(d.x - q.x, d.y - q.y) || 1, s = { x: q.x + (d.x - q.x) / n * r, y: q.y + (d.y - q.y) / n * r };
    g.save(); g.globalAlpha = a; raya(s, d, k, ORO, 7); aro(q.x, q.y, r * (o.releva ? 1 + toque(t, t0, 0.3) : mx(2.6, 1, eO(pr(t, t0, 0.3)))), ORO, 7);
    for (const o of [t0, tg]) { const u = pr(t, o + 0.02, 0.55); if (u > 0 && u < 1) aro(q.x, q.y, r * (1 + 1.7 * eO(u)), ORO, 6 * (1 - u) + 1, (1 - u) * 0.8); }
    g.restore();
    capsula(x, y, 'PAVO REAL', { a, px, modo: o.modo || 'oro', num: o.num, e: (o.releva ? golpe(t, t0, 0.34, o.releva) : golpe(t, t0 + 0.02)) * (1 + toque(t, tg, 0.2)) });
  }
  // ---------------------------------------------------------------- 3 y 7 · TÚ: placa blanca con una flecha a su casco, encima de él o (lado) a su izquierda; si se sale del cuadro, se queda en el borde señalándolo
  function tu(t, t0, t1, o = {}) {
    const q = ancla('tu'), a = q ? win(t, t0, t1) * sm(1850, 1760, q.y) : 0; if (a <= 0.005) return;
    const px = o.px || 84, { w, h: alto } = talla('TÚ', px), sep = o.sep || 78, fuera = sm(W2 - 110, W2 + 60, q.x) + sm(110, -60, q.x) * -1;
    const x = cl(q.x - (o.lado || 0), M + w / 2 + 4 + 74 * Math.max(0, -fuera), Math.min(936, W2 - M - 4 - 74 * Math.max(0, fuera)) - w / 2), y = cl(o.lado ? q.y + 16 : q.y - sep - alto / 2 - 12, (o.ymin || Y0) + alto / 2, Y1 - alto / 2 - 3);
    const lat = o.lat !== undefined ? toque(t, o.lat - 0.02, 0.26) + latido(t, o.lat + 0.3, 0.6, 0.05) : latido(t, t0 + 0.6, 0.75, 0.035);
    const dx = q.x - x, dy = q.y + 16 - y, n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, sale = Math.min(Math.abs(ux) > 0.01 ? (w / 2) / Math.abs(ux) : 1e9, Math.abs(uy) > 0.01 ? (alto / 2) / Math.abs(uy) : 1e9);
    let L = n - 8; if (x + ux * L > W2 - 34) L = (W2 - 34 - x) / ux; if (x + ux * L < 34) L = (34 - x) / ux;
    const k = eO(pr(t, t0 + 0.05, 0.22)), b = 5 * Math.sin(t * 7.5);
    g.save(); g.globalAlpha = a; if (L > sale + 12) flecha({ x: x + ux * (sale - 6), y: y + uy * (sale - 6) }, { x: x + ux * mx(sale + 10, L - 4 + b, k), y: y + uy * mx(sale + 10, L - 4 + b, k) }, '#FFFFFF', px * 0.17); g.restore();
    capsula(x, y, 'TÚ', { a, px, modo: 'color', col: '#FFFFFF', e: golpe(t, t0) * (1 + lat) });
  }
  // ---------------------------------------------------------------- 4 · EN EL SUELO: la raya del suelo a los dos lados del aparato, con su rayado, y la palabra debajo
  function suelo(t) {
    const t0 = T.suelo - 0.08, t1 = T.agua - 0.1, a = win(t, t0, t1); if (a <= 0.005) return;
    const k = eO(pr(t, t0 + 0.02, 0.3)), G = (u, v = 0) => en(V(u * 0.731 - v * 0.682, 0.004, 0.3 + u * 0.682 + v * 0.731));   // u: a lo largo de la raya (de lado a lado para la cámara); v: hacia ella
    g.save(); g.globalAlpha = a;
    for (const [sg, L] of [[-1, 0.6], [1, 0.5]]) {                              // a la derecha acaba antes de la rodilla del bombero
      const A = G(0.2 * sg), B = G(mx(0.2, L, k) * sg); if (!A || !B) continue;
      for (let u = 0.27; u < mx(0.2, L, k); u += 0.085) { const p = G(u * sg), q = G(u * sg - 0.055, 0.085); if (p && q) raya(p, q, 1, ORO, 4.5); }
      raya(A, B, 1, ORO, 9);
    }
    g.restore();
    const q = G(0), px = 96, { w, h: alto } = talla('EN EL SUELO', px); if (q) capsula(enMargen(q.x - 60, w), enAlto(q.y + 158, alto), 'EN EL SUELO', { a, px, e: golpe(t, t0 + 0.02) * (1 + toque(t, TB.pon, 0.1)) });
  }
  // el agua que llega: puntas de flecha tumbadas sobre la manguera (en perspectiva, como pintadas en el suelo) que corren hacia el aparato
  function agua(t) {
    const t0 = T.agua - 0.08, t1 = TB.abre + 0.05, a = win(t, t0, t1); if (a <= 0.005) return;
    const C = (z, x = 0) => en(V(0.012 + x, 0.065, z)), k = pr(t, t0, t1 - t0), z0 = 1.3, z1 = 0.36, n = 6;
    for (let i = 0; i < n; i++) {
      const u = (i / n + k * 1.9) % 1, z = mx(z0, z1, u), L = [[0, 0], [0.066, 0.064], [0.066, 0.12], [0, 0.056], [-0.066, 0.12], [-0.066, 0.064]].map(([x, dz]) => C(z + dz, x)); if (L.some(p => !p)) continue;
      g.save(); g.globalAlpha = a * sm(0, 0.16, u) * (1 - sm(0.88, 1, u)); g.lineJoin = 'round'; camino(L); g.closePath(); g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 9; g.stroke(); g.fillStyle = AZUL; g.fill(); g.restore();
    }
    const p = C(0.7), px = 88, { w, h: alto } = talla('AGUA', px, 'gota'); if (p) capsula(enMargen(p.x - 190, w), enAlto(p.y + 156, alto), 'AGUA', { a, px, col: AZUL, ic: 'gota', e: golpe(t, t0) });
  }

  // ---------------------------------------------------------------- 5 · 180º: el ángulo se abre como la cola, desde lo alto hacia los dos lados, y se clava de suelo a suelo con la palabra «180»
  const N = 96;
  function grados(t) {
    const t0 = T.abanico - 0.05, t1 = T.ojo + 0.14, a = win(t, t0, t1, 0.3, 0.26); if (a <= 0.005) return;
    const c = ancla('tubo'); if (!c) return; const L = []; for (let i = 0; i <= N; i++) { const p = en(h.borde(i / N)); if (p) { const d = Math.hypot(p.x - c.x, p.y - c.y) || 1; L.push({ x: p.x + (p.x - c.x) / d * 12, y: p.y + (p.y - c.y) / d * 12, nx: (p.x - c.x) / d, ny: (p.y - c.y) / d }); } } if (L.length < N + 1) return;
    const g0 = T.proteccion - 0.02, g1 = T.g180 + 0.07, x = pr(t, g0, g1 - g0), k = mx(x, sm(0, 1, x), 0.7), fin = t - g1;
    const punto = f => { const i = Math.min(N - 1, Math.floor(f)), u = f - i, A = L[i], B = L[i + 1]; return { x: mx(A.x, B.x, u), y: mx(A.y, B.y, u), nx: mx(A.nx, B.nx, u), ny: mx(A.ny, B.ny, u) }; };
    const f0 = N / 2 * (1 - k), f1 = N / 2 * (1 + k), I = punto(f0), D = punto(f1), hecho = [I, ...L.slice(Math.floor(f0) + 1, Math.ceil(f1)), D], an = win(t, g0 - 0.05, t1, 0.09, 0.26), flash = fin > 0 ? Math.exp(-fin * 5) : 0;
    const R = Math.max(...L.map(p => Math.hypot(p.x - c.x, p.y - c.y))), H = techo(); g.save(); g.lineCap = g.lineJoin = 'round';
    tras(H, v => {
      // el contorno entero, tenue: por aquí va a pasar. Los trazos están fijos en su ángulo (no resbalan cuando se aleja la cámara)
      g.globalAlpha = a * 0.55 * v; camino(L); g.strokeStyle = 'rgba(8,10,14,0.4)'; g.lineWidth = 9; g.stroke();
      g.beginPath(); for (let i = 0; i < 84; i++) { const A = punto((i + 0.37) / 84 * N), B = punto((i + 0.63) / 84 * N); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); } g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; g.stroke(); if (an <= 0.005) return;
      // el sector abierto, muy suave, y los dos brazos del ángulo; al llegar, una sola recta de suelo a suelo
      const gr = g.createRadialGradient(c.x, c.y, R * 0.12, c.x, c.y, R); gr.addColorStop(0, 'rgba(255,200,61,0)'); gr.addColorStop(0.75, 'rgba(255,200,61,0.10)'); gr.addColorStop(1, 'rgba(255,200,61,0.34)');
      if (v === 1) { g.globalAlpha = an * (0.8 + 0.6 * flash) * (1 - 0.45 * sm(0.3, 0.7, fin)); camino([c, ...hecho]); g.closePath(); g.fillStyle = gr; g.fill(); }
      g.globalAlpha = an * v; const kr = eO(pr(t, g0 - 0.05, 0.16)); raya(c, I, kr, '#FFE9A8', 5 + 4 * flash); raya(c, D, kr, '#FFE9A8', 5 + 4 * flash);
      // las marcas, cada 30º: saltan al pasar
      for (let i = 0; i <= 6; i++) { const u = Math.abs(i / 3 - 1); if (k < u - 0.004) continue; const p = L[Math.round(i / 6 * N)], tm = 1 + 1.1 * Math.exp(-Math.max(0, (k - u) * 6)) * (fin > 0 ? 0 : 1) + 0.8 * flash, l = (i % 3 ? 26 : 44) * tm; raya({ x: p.x + p.nx * 9, y: p.y + p.ny * 9 }, { x: p.x + p.nx * (9 + l), y: p.y + p.ny * (9 + l) }, 1, ORO, i % 3 ? 7 : 10); }
      // la línea luminosa
      camino(hecho); g.strokeStyle = 'rgba(8,10,14,0.5)'; g.lineWidth = 19 + 6 * flash; g.stroke(); g.shadowColor = 'rgba(255,176,32,0.95)'; g.shadowBlur = 20 + 22 * flash; g.strokeStyle = ORO; g.lineWidth = 11 + 7 * flash; g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#FFF6D8'; g.lineWidth = 4.5 + 4 * flash; g.stroke();
    });
    if (an > 0.005) {
      for (const p of [I, D]) { g.globalAlpha = an * (1 - sm(0, 0.25, fin)); g.beginPath(); g.arc(p.x, p.y, 17, 0, 7); g.fillStyle = '#FFFFFF'; g.strokeStyle = ORO; g.lineWidth = 8; g.fill(); g.stroke(); }
      { const u = pr(t, g1 - 0.02, 0.5); if (u > 0 && u < 1) { g.globalAlpha = an * (1 - u) * 0.85; camino(L.map(p => ({ x: p.x + p.nx * 92 * eO(u), y: p.y + p.ny * 92 * eO(u) }))); g.strokeStyle = ORO; g.lineWidth = 13 * (1 - u) + 2; g.stroke(); } }
      // el número, enorme, sobre el tubo: unidades siempre en su sitio (no tiembla al contar)
      const v = Math.round(180 * k), s = v + '°', px = cl(R * 0.445, 176, 240), W = ancho('180°', px), w = ancho(s, px), cd = ancho('0', px), hueco = (W - w) / 2, e = golpe(t, g0 - 0.05, 0.3, 0.4) * (1 + toque(t, g1 - 0.02, 0.2, 0.17)), y = c.y - R * 0.33;
      const fijo = cd * (sm(4, 16, v) + sm(88, 112, v)) / 2 - cd, xr = c.x + W / 2 - (W - ancho('0°', px)) / 2 + fijo + cd;
      reg('180°', c.x, y, W, px * 0.78); g.globalAlpha = an; g.translate(c.x, y); g.scale(e, e); g.translate(-c.x, 0); g.lineJoin = 'round'; g.font = `400 ${px}px Bebas`; g.textAlign = 'right';
      const X = v >= 180 ? c.x + W / 2 : xr; g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 30; g.shadowOffsetY = 8; g.strokeStyle = 'rgba(8,10,14,0.94)'; g.lineWidth = 22; g.strokeText(s, X, px * 0.36); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
      g.fillStyle = oro(-px * 0.36, px * 0.36); g.fillText(s, X, px * 0.36);
    }
    g.restore();
    // PROTECCIÓN: la palabra va por dentro del agua, siguiendo la curva del abanico
    const tp = T.proteccion - 0.1, ap = win(t, tp, t1); if (ap > 0.005) curva('PROTECCIÓN', t, tp, ap, u => en(h.enCola(Math.PI * (1 - u), 0.87)), cl(R * 0.22, 84, 128));
  }
  // palabra que sigue una curva u → {x, y} (u 0–1 de izquierda a derecha), centrada: cada letra girada y entrando una detrás de otra
  function curva(s, t, t0, a, C, px) {
    const L = [], n = 60; let l = 0; for (let i = 0; i <= n; i++) { const p = C(0.16 + 0.68 * i / n); if (!p) return; if (i) l += Math.hypot(p.x - L[i - 1].x, p.y - L[i - 1].y); L.push({ x: p.x, y: p.y, l }); }
    const e0 = px * 0.045, W = ancho(s, px) + e0 * (s.length - 1), pos = d => { let i = 1; while (i < n && L[i].l < d) i++; const A = L[i - 1], B = L[i], f = (d - A.l) / (B.l - A.l || 1); return { x: mx(A.x, B.x, f), y: mx(A.y, B.y, f), an: Math.atan2(B.y - A.y, B.x - A.x) }; };
    const Q = [...s].map((c, i) => { const cw = ancho(c, px); return { c, ...pos(l / 2 - W / 2 + ancho(s.slice(0, i), px) + e0 * i + cw / 2) }; });
    const x0 = Math.min(...Q.map(q => q.x)) - px * 0.3, x1 = Math.max(...Q.map(q => q.x)) + px * 0.3, y0 = Math.min(...Q.map(q => q.y)) - px * 0.42, y1 = Math.max(...Q.map(q => q.y)) + px * 0.42; reg(s, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0);
    g.save(); g.lineJoin = 'round'; g.textAlign = 'center';
    for (const capa of [0, 1]) Q.forEach((q, i) => { const ti = t0 + i * 0.018, k = pr(t, ti, 0.07); if (k <= 0) return; g.save(); g.globalAlpha = a * k; g.translate(q.x, q.y); g.rotate(q.an); const e = golpe(t, ti, 0.3, 0.3); g.scale(e, e); g.font = `400 ${px}px Bebas`;
      if (!capa) { g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 20; g.shadowOffsetY = 6; g.strokeStyle = 'rgba(8,10,14,0.92)'; g.lineWidth = 17; g.strokeText(q.c, 0, px * 0.36); } else { g.fillStyle = '#FFFFFF'; g.fillText(q.c, 0, px * 0.36); } g.restore(); });
    g.restore();
  }

  // ---------------------------------------------------------------- 6 · «ojo, que tiene alias»: 1 APARATO, 4 NOMBRES. PAVO REAL es el 1 (junto al tubo) y cada nombre nuevo sale, numerado, encima de su ojo de pluma; en «es el mismo pavo» caen todos al tubo
  function ojo(t) {
    const t0 = T.ojo - 0.06, t1 = T.formador - 0.04, a = win(t, t0, t1); if (a <= 0.005) return;
    capsula(540, 496, '1 APARATO, 4 NOMBRES', { a, px: 92, modo: 'color', col: ROJO, ic: 'aviso', r: 30, e: golpe(t, t0) * (1 + toque(t, T.alias - 0.04, 0.1)) });
  }
  const DOS = { 'FORMADOR DE CORTINA': 'FORMADOR\nDE CORTINA' };                                   // en dos renglones cabe encima de su ojo, sin tapar el arranque de las plumas
  function alias(t) {
    const c = ancla('tubo'); if (!c) return;
    S.ojos(t).forEach((o, i) => {
      if (o.k <= 0.005 || o.cae >= 0.97) return;
      const v = h.enCola(o.ang, o.r * (1 - o.cae)), q = en(v); if (!q) return;
      const s = DOS[o.nombre] || o.nombre, px = 66, { w, h: alto } = talla(s, px), r = cl(pxm(v) * 0.86, 52, 96), f = 1 - o.cae, a = sm(0.3, 0.8, o.k) * (1 - sm(0.3, 0.85, o.cae)), e = mx(0.62, 1, bk(cl((o.k - 0.2) / 0.8))) * mx(0.2, 1, f * f);   // el nombre se enciende a la vez que su ojo
      const x = mx(q.x, enMargen(q.x + [-60, 22, 10][i], w), f), sube = [8, 74, 8][i], y = q.y - (r + alto / 2 + sube) * f;       // el del centro, más alto: no pisa a los de los lados, y una raya lo une a su ojo
      if (sube > 40 && f > 0.9) { g.save(); g.globalAlpha = a; raya({ x: q.x, y: q.y - r + 6 }, { x: q.x, y: y + alto / 2 }, 1, TURQUESA, 6); g.restore(); }
      capsula(x, y, s, { a, px, col: TURQUESA, e, num: i + 2, n: o.cae < 0.12 ? o.nombre : null });     // al caer ya no se lee: es una chispa que va al tubo
    });
  }

  // ---------------------------------------------------------------- 7 · ¡DETRÁS!: abajo, encima de las llamas nuevas, con puntas hacia ellas (el subtítulo ya dice «¡Fuego a tu espalda!»). Fuera de la columna de botones (x < 930)
  function detras(t) {
    const t0 = T.fuego2 - 0.06, t1 = T.donde - 0.06, a = win(t, t0, t1); if (a <= 0.005) return;
    const px = 100, { w } = talla('¡DETRÁS!', px), x = 925 - w / 2, y = 1440, tiembla = Math.exp(-Math.max(0, t - t0 - 0.1) * 5) * 7 * Math.sin((t - t0) * 60);
    capsula(x + tiembla, y, '¡DETRÁS!', { a, px, modo: 'color', col: ROJO, r: 28, e: golpe(t, t0, 0.3, 0.5) * (1 + latido(t, t0 + 0.42, 0.42, 0.04)) });
    for (let i = 0; i < 2; i++) for (const sg of [-1, 0, 1]) { const u = ((t - t0) * 2 + i / 2) % 1, yy = y + px * 0.7 + 22 + u * 44; g.save(); g.globalAlpha = a * Math.min(1, 2.2 * Math.sin(Math.PI * u)) * eO(pr(t, t0 + 0.15, 0.2)); g.translate(x + sg * 120, yy); g.lineCap = g.lineJoin = 'round'; camino([{ x: -34, y: -12 }, { x: 0, y: 15 }, { x: 34, y: -12 }]); g.strokeStyle = 'rgba(8,10,14,0.88)'; g.lineWidth = 25; g.stroke(); g.strokeStyle = ROJO; g.lineWidth = 14; g.stroke(); g.restore(); }
  }

  // ---------------------------------------------------------------- 8 · la pregunta: los tres sitios IGUALES. Se ven los tres, apagados, desde «¿Dónde…?» (hay tiempo de pensarlo) y cada uno se enciende con su letra
  const RF = 3.0, HF = 2.85;                                                   // radio y alto (m) de los tres abanicos: caben sin pisarse
  const SITIO = l => { const v = h.P(l.toUpperCase()); if (l === 'a') v.x = Math.min(v.x, -0.5); else if (l === 'b') v.x = Math.max(v.x, 1.1); else v.x = Math.min(v.x, -2); return v; };   // un poco corridos para verlos: A y B se separan y la C queda justo entre el fuego nuevo y TÚ
  const luzDe = (t, l) => sm(T[l] - 0.07, T[l] + 0.05, t);                       // 0 apagado · 1 encendido
  function sitio(t, l, i, a) {
    if (a <= 0.005) return; const v = SITIO(l), c = en(v); if (!c) return; const b = luzDe(t, l), t0 = T.donde + 0.1 + 0.09 * i;
    const ab = eO(pr(t, t0, 0.42)), n = 40, A = []; if (ab <= 0) return; for (let j = 0; j <= n; j++) { const an = (j / n - 0.5) * Math.PI * ab, p = en(v.clone().set(v.x + RF * Math.sin(an), v.y + HF * Math.cos(an), v.z)); if (!p) return; A.push(p); }
    const R = Math.max(...A.map(p => Math.hypot(p.x - c.x, p.y - c.y))), gr = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, R); gr.addColorStop(0, 'rgba(120,214,255,0.10)'); gr.addColorStop(0.7, 'rgba(140,222,255,0.24)'); gr.addColorStop(1, 'rgba(190,238,255,0.46)');
    g.save(); g.lineJoin = g.lineCap = 'round'; camino([c, ...A]); g.closePath(); if (l !== 'a') { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.85 * a; g.fill(); g.globalCompositeOperation = 'source-over'; }   // el de delante tapa al de detrás
    g.globalAlpha = a * mx(0.5, 1, b); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(225,247,255,0.5)'; g.lineWidth = 2.5; for (let j = 4; j < n; j += 4) { g.beginPath(); g.moveTo(mx(c.x, A[j].x, 0.5), mx(c.y, A[j].y, 0.5)); g.lineTo(mx(c.x, A[j].x, 0.96), mx(c.y, A[j].y, 0.96)); g.stroke(); }
    g.globalAlpha = a * mx(0.75, 1, b); camino([...A, A[0]]); g.strokeStyle = 'rgba(8,10,14,0.55)'; g.lineWidth = mx(9, 14, b); g.stroke(); g.shadowColor = `rgba(80,200,255,${0.9 * b})`; g.shadowBlur = 16 * b; g.strokeStyle = '#D9F5FF'; g.lineWidth = mx(4, 6, b); g.stroke(); g.shadowBlur = 0;
    // cinco ojos de pluma: el abanico es un pavo real, no un transportador (los tres iguales, para no dar pistas)
    if (ab > 0.35) for (const j of [4, 12, 20, 28, 36]) { const x = mx(c.x, A[j].x, 0.8), y = mx(c.y, A[j].y, 0.8), kk = sm(0.35, 1, ab); g.globalAlpha = a * mx(0.62, 1, b); for (const [r, q] of [[17, 'rgba(8,10,14,0.7)'], [14.5, '#E7A83C'], [10, '#2FD0C8'], [5.2, '#1B2A9C']]) { g.beginPath(); g.arc(x, y, r * kk, 0, 7); g.fillStyle = q; g.fill(); } }
    g.restore();
  }
  function letra(t, l, i, a) {
    const c = a > 0.005 && en(SITIO(l)); if (!c) return; const b = luzDe(t, l), t0 = T.donde + 0.16 + 0.09 * i, R = 56, x = c.x, y = c.y - 20; if (t < t0) return;
    const e = golpe(t, t0, 0.32, 0.3) * mx(0.9, 1, b) * (1 + toque(t, T[l] - 0.05, 0.42, 0.13)) * (1 + latido(t, T.comenta + 0.1, 0.62, 0.05));
    reg('letra ' + l, x, y, 2 * R, 2 * R); g.save(); g.globalAlpha = a * mx(0.86, 1, b); g.translate(x, y); g.scale(e, e);
    g.beginPath(); g.arc(0, 0, R, 0, 7); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 20; g.shadowOffsetY = 6; g.fillStyle = 'rgba(8,10,14,0.95)'; g.fill(); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
    if (b < 1) { g.beginPath(); g.arc(0, 0, R - 6, 0, 7); g.strokeStyle = 'rgba(217,245,255,0.75)'; g.lineWidth = 4; g.stroke(); txt(l.toUpperCase(), 0, 33, 92, '#D9F5FF', 400, 'center', 'Bebas'); }
    if (b > 0) { g.globalAlpha = a * b; g.beginPath(); g.arc(0, 0, R - 6, 0, 7); g.fillStyle = oro(-R, R); g.fill(); txt(l.toUpperCase(), 0, 33, 92, NEGRO, 400, 'center', 'Bebas'); } g.restore();
  }
  function pregunta(t) {
    const t1 = T.elite - 0.04, a = win(t, T.donde - 0.06, t1); if (a <= 0.005) return;
    ['a', 'b', 'c'].forEach((l, i) => sitio(t, l, i, a)); ['a', 'b', 'c'].forEach((l, i) => letra(t, l, i, a));
    const tq = T.a - 0.34; capsula(540, 482, '¿DÓNDE LO PONES?', { a: win(t, tq, t1), px: 74, e: golpe(t, tq, 0.3, 0.75) });   // cuando el subtítulo ya ha pasado a «A, B o C», la pregunta se queda escrita
    const tc = T.comenta - 0.08; capsula(540, 1500, 'COMENTA TU LETRA', { a: win(t, tc, t1), px: 84, ic: 'bocadillo', e: golpe(t, tc) * (1 + latido(t, tc + 0.3, 0.5, 0.05)) });
  }

  // ---------------------------------------------------------------- 9 y 10 · la venta: la placa dorada de los cierres, los rayos del precio y «mándaselo»
  function placaOro(q, s, px, a) {                                             // q: { x, y, e } y, si encaja en una lama, { w, alto, l (escala de la letra), gi, sy }
    if (a <= 0.005) return; const w = q.w || ancho(s, px) + 0.84 * px, alto = q.alto || px * 1.36, r = px * 0.27 * mx(1, 0.3, q.u || 0); reg(s, q.x, q.y, w, alto * (q.sy ?? 1));
    g.save(); g.globalAlpha = a; g.translate(q.x, q.y); g.rotate(q.gi || 0); g.scale(q.e ?? 1, (q.e ?? 1) * (q.sy ?? 1)); rr(-w / 2, -alto / 2, w, alto, r); g.fillStyle = oro(-alto / 2, alto / 2); g.shadowColor = 'rgba(255,122,47,0.75)'; g.shadowBlur = 38 * (1 - (q.u || 0)); g.fill(); g.shadowBlur = 0;
    canto(w, alto, r, 5); const l = q.l || 1; g.scale(l, l); txt(s, 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas'); g.restore();
  }
  // la cara de delante de la lama del poste que será ÉLITE BOMBEROS, en pantalla y con su vuelco: mismas medidas y tiempos que gasolinera_poste.js
  const LAMA = [4.4, 5.2, 0, 0.42];                                             // y0, y1, retraso sobre TB.gira y lo que tarda
  function lama(t) {
    const O = h.SIT && h.SIT.POSTE; if (!O) return null; const [y0, y1, d, dur] = LAMA, A = (O.a - 0.24) / 2, H = (y1 - y0) / 2 - 0.01, an = Math.PI * Math.pow(pr(t, TB.gira + d, dur), 1.8);
    const p = (x, y, a) => en(V(O.x + x * A, (y0 + y1) / 2 + y * H * Math.cos(a) - 0.051 * Math.sin(a), O.z + O.g / 2 - 0.085 + y * H * Math.sin(a) + 0.051 * Math.cos(a)));
    const I = p(-1, 0, 0), D = p(1, 0, 0), B = p(0, -1, 0), U = p(0, 1, 0), b = p(0, -1, an), u = p(0, 1, an); if (!I || !D || !B || !U || !b || !u) return null;
    return { x: (b.x + u.x) / 2, y: (b.y + u.y) / 2, w: Math.hypot(D.x - I.x, D.y - I.y), alto: B.y - U.y, gi: Math.atan2(D.y - I.y, D.x - I.x), sy: an > 1.75 ? 0 : (b.y - u.y) / (B.y - U.y) };
  }
  // vuela de su sitio en la pantalla a su lama, llega cuando el poste empieza a girar y se vuelca con ella (al ponerse de canto ya se ve la de verdad)
  function aLama(t, x, y, w, alto) {
    const L = lama(t), u = e3(pr(t, TB.gira - 0.42, 0.42)); if (!L || u <= 0) return { x, y, w, alto, u: 0 }; const W = mx(w, L.w, u);
    return { x: mx(x, L.x, u), y: mx(y, L.y, u), w: W, alto: mx(alto, L.alto, u), l: W / w * mx(1, 1.06, u), gi: L.gi * u, sy: L.sy, u };
  }
  function venta(t) {
    const t0 = T.elite - 0.04;
    if (t > t0 && t < T.precio) { const s = 'ÉLITE BOMBEROS', px = 126, q = aLama(t, 540, 556, ancho(s, px) + 0.84 * px, px * 1.36); q.e = golpe(t, t0, 0.4, 0.5); placaOro(q, s, px, q.sy === undefined || q.sy > 0.03 ? sm(t0, t0 + 0.09, t) : 0); }
    // el precio: el marco de los dígitos se enciende y, al clavarse el 75, sale una onda con rayos cortos a los dos lados del poste (nada por encima de sus letras)
    const tp = T.precio - 0.1, tc = TB.clava - 0.02, O = h.SIT && h.SIT.POSTE;
    if (O && t > tp && t < tc + 0.7) {
      const z = O.z + O.g / 2, X = (x, y) => en(V(O.x + x, 2.75 + y, z)), marco = (d, al, w) => { const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => X(i * (1.04 + d), j * (0.65 + (j > 0 ? Math.min(d, 0.04) : d)))); if (al <= 0.005 || Q.some(p => !p)) return; g.save(); g.globalAlpha = cl(al); g.lineJoin = 'round'; camino(Q); g.closePath(); g.shadowColor = 'rgba(255,170,40,0.95)'; g.shadowBlur = 26; g.strokeStyle = ORO; g.lineWidth = w; g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#FFF4CC'; g.lineWidth = w * 0.4; g.stroke(); g.restore(); };
      marco(0, sm(tp, tc, t) * (1 - sm(tc + 0.35, tc + 0.7, t)), 12);
      for (const r of [0, 0.13]) { const u = pr(t, tc + r, 0.42); if (u > 0 && u < 1) marco(0.3 * eO(u), (1 - u) * 0.8, 15 * (1 - u) + 3); }
      const u = pr(t, tc, 0.5); if (u > 0 && u < 1) for (const sg of [-1, 1]) for (let j = -2; j <= 2; j++) { const an = j * 0.3, d = 0.12 + 0.34 * eO(u), l = (j % 2 ? 0.2 : 0.3) * (1 - u) + 0.02, P = d => X(sg * (1.17 + d * Math.cos(an)), j * 0.26 + d * Math.sin(an)), A = P(d), B = P(d + l); if (A && B) { g.save(); g.globalAlpha = 1 - u * u; raya(A, B, 1, ORO, 13 * (1 - u) + 4); g.restore(); } }
    }
    const tm = T.mandaselo - 0.06, f = T.end + 1, am = win(t, tm, f); if (am <= 0.005) return;
    const tp2 = T.mandaselo + 1.1; placaOro({ x: 540, y: 500, e: golpe(t, tp2, 0.34) }, 'ÉLITE BOMBEROS · 75 €', 96, win(t, tp2, f)); capsula(540, 628, 'TEMARIO COMPLETO · ENLACE EN LA BIO', { a: win(t, tp2 + 0.12, f), px: 60, e: golpe(t, tp2 + 0.12, 0.26, 0.75) });   // sale cuando el poste, que ya lo dice en grande, se va del cuadro
    capsula(540, 1500, 'MÁNDASELO', { a: am, px: 126, modo: 'oro', ic: 'movil', e: golpe(t, tm, 0.36, 0.5) * (1 + latido(t, tm + 0.5, 0.7, 0.035)) });
  }

  // «…a quien oposite CONTIGO»: debajo de los dos bomberos de la gasolinera, TÚ y TU COMPAÑERO, y el móvil saltando de uno a otro
  function contigo(t) {
    const t0 = T.contigo - 0.3, f = T.end + 1, a = win(t, t0, f); if (a <= 0.005) return; const vq = h.P('tu'), vr = h.P('b2'), q = en(vq), r = en(vr); if (!q || !r) return;
    const px = 60, W = [talla('TÚ', px).w, talla('TU COMPAÑERO', px).w], alto = talla('TÚ', px).h, pies = v => en(v.clone().setY(0)) || { x: 540, y: 1200 }, pq = pies(vq), pr2 = pies(vr), y = Math.min(1364, Math.max(pq.y, pr2.y) + 44 + alto / 2), hueco = 22;
    const xr = cl(pr2.x + 0.18 * W[1], W[1] / 2 + W[0] + M + hueco, 936 - W[1] / 2), xq = Math.min(pq.x - 0.1 * W[0], xr - (W[0] + W[1]) / 2 - hueco), llega = t0 + 0.82;
    [['TÚ', xq, pq, t0, 0], ['TU COMPAÑERO', xr, pr2, t0 + 0.12, 1]].forEach(([s, x, p, ti, i]) => { g.save(); g.globalAlpha = a * sm(ti, ti + 0.1, t); flecha({ x: cl(p.x, x - W[i] / 2 + 34, x + W[i] / 2 - 34), y: y - alto / 2 + 4 }, { x: p.x, y: p.y + 10 }, '#FFFFFF', px * 0.17); g.restore(); capsula(x, y, s, { a: a * sm(ti, ti + 0.08, t), px, modo: 'color', col: '#FFFFFF', e: golpe(t, ti) * (i ? 1 + toque(t, llega, 0.14) : 1) }); });
    const A = { x: q.x + 8, y: q.y - 50 }, B = { x: r.x - 6, y: r.y - 50 }, alza = 34 + 0.2 * Math.abs(B.x - A.x), C = u => ({ x: mx(A.x, B.x, u), y: mx(A.y, B.y, u) - 4 * alza * u * (1 - u) }), u0 = t - (t0 + 0.2); if (u0 < 0) return;
    const i0 = Math.min(1, Math.floor(u0 / 0.85)), v = (u0 - 0.85 * i0) / 0.62, u = e3(cl(v)), ap = v > 1 ? 1 - sm(1.1, 1.35, v) : 1;       // sale dos veces, a los 0 y a los 0,85 s
    g.save(); for (let i = 1; i < 12; i++) { const k = i / 12; if (k > u) break; const p = C(k); g.globalAlpha = a * ap; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fillStyle = 'rgba(8,10,14,0.85)'; g.fill(); g.beginPath(); g.arc(p.x, p.y, 6, 0, 7); g.fillStyle = ORO; g.fill(); } g.restore();
    if (v < 1.35) { const p = C(u), e = 1.65 * sm(0, 0.12, v) * (1 - sm(1.05, 1.3, v)) * (1 + 0.35 * sm(0.95, 1.2, v)); g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(0.35 * Math.sin(Math.PI * u)); g.scale(e, e); rr(-22, -37, 44, 74, 10); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 16; g.fillStyle = NEGRO; g.fill(); g.shadowBlur = 0; g.strokeStyle = ORO; g.lineWidth = 5; g.stroke(); rr(-15, -28, 30, 50, 4); g.fillStyle = oro(-28, 22); g.fill(); g.beginPath(); g.moveTo(-7, -13); g.lineTo(10, -3); g.lineTo(-7, 7); g.closePath(); g.fillStyle = NEGRO; g.fill(); g.restore(); }
  }

  // el rebobinado, también para quien mira sin sonido: el «◀◀» de una cinta, que late hacia la izquierda
  function rebobina(t) {
    const t0 = TB.reb0 - 0.02, f = T.lo + 0.06, a = win(t, t0, f, 0.05, 0.1); if (a <= 0.005) return; const e = golpe(t, t0, 0.2, 0.7);
    g.save(); g.translate(540, 560); g.scale(e, e); g.lineJoin = 'round'; for (const i of [1, 0]) { const u = ((t - t0) / 0.3 + i * 0.5) % 1, x = (i - 0.5) * 92 - 10 * u; g.globalAlpha = a * (0.72 + 0.28 * Math.cos(2 * Math.PI * u)); g.beginPath(); g.moveTo(x - 46, 0); g.lineTo(x + 40, -56); g.lineTo(x + 40, 56); g.closePath(); g.strokeStyle = 'rgba(8,10,14,0.9)'; g.lineWidth = 18; g.stroke(); g.fillStyle = '#FFFFFF'; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.stroke(); }
    g.restore(); reg('◀◀', 540, 560, 210, 130);
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1;
    tu(t, -1, T.solo - 0.05, { px: 58, lado: 118, lat: T.fuego });                                              // TÚ, entre el fuego y la gasolina, desde el primer fotograma
    pavo(t, T.pavo - 0.08, TB.reb0, T.llama + 0.1, { px: 80, dx: 0 });                                          // debajo del tubo: a la izquierda está TÚ y a la derecha, la marquesina
    tu(t, T.esta - 0.06, TB.reb0, { lat: T.protegerte });
    rebobina(t); suelo(t); agua(t); grados(t); ojo(t); pavo(t, T.alias - 0.05, T.pavo2 - 0.04, -9, { px: 66, dx: 232, modo: 'negra', num: 1, deja: 1 }); alias(t);
    pavo(t, T.pavo2 - 0.04, T.fuego2 - 0.05, T.pavo2 + 0.16, { dx: 232, releva: 0.75 });
    detras(t); pregunta(t); tu(t, T.fuego2 + 0.1, T.elite - 0.04, { px: 60, lado: 132 });
    venta(t); contigo(t); g.restore();
  }
  return { dibujar };
}
