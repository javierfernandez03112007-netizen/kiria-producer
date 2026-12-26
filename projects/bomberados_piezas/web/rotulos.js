// RÓTULOS de «Faltan tres piezas» (reducción, adaptador y bifurcación), con el molde de los dos virales: poquísimas palabras, grandes y pegadas a su cosa
// (cápsula negra con borde de color, placa de color, raya y punto). La voz no se repite en paneles: los subtítulos los pone compose.py en y = 330.
//   const ROT = makeRotulos({ g, txt, rr, proj, W2, H2, T, S, G, P, vertical, LUPA, LIN, SIT, M });   ROT.dibujar(t);   // capa 2D ya limpia, en px de 1080 × 1920
// P(nombre, t) → Vector3 del mundo · vertical(u) → la manguera que cuelga (0 abajo, 1 en la barandilla) · G.obj(n, t) → racores y piezas · LUPA[n] → lienzo con la pieza n de cerca.
// h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo. Nada entre y = 250 y 420 ni por debajo de 1655; márgenes de 60 px.
// Cada color dice UNA cosa: rojo = falta o no se puede · azul = agua · naranja, turquesa y violeta = las tres piezas · verde = apagado · oro = la pregunta y la marca.
// La bifurcación es la respuesta: nada señala su cuerpo ni sus llaves (las cuñas y el candado van al RACOR de la manguera) y en la pregunta las tres se tratan igual.
// Todo se coloca con proj() en cada fotograma: si cambia la cámara, se recoloca solo. Es función pura de t y cuelga de las cues (T) y los sucesos (S.TB): ni un segundo a mano.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ORO = '#FFC83D', ROJO = '#FF5A4E', AZUL = '#3FB6FF', VERDE = '#3EF08A', BLANCO = '#F4F6F8', NEGRO = '#0b0d10';
export const PIEZA = {                                                           // color (con su luz y su sombra), nombre, qué une y su letra en la pregunta
  1: { col: '#FF8A1F', luz: '#FFB25C', som: '#F07712', nom: 'REDUCCIÓN', sub: 'une 70 con 45', letra: 'C' },
  2: { col: '#22DCC4', luz: '#7BF3E3', som: '#10C2AB', nom: 'ADAPTADOR', sub: 'Barcelona con Storz', letra: 'B' },
  3: { col: '#B79BFF', luz: '#D9CBFF', som: '#A182F8', nom: 'BIFURCACIÓN', sub: 'de 45 a 25 + 25', letra: 'A' },
};
const FONDO = 'rgba(8,10,14,0.86)', CASCO = 'rgba(8,10,14,0.62)', FILO = 'rgba(8,10,14,0.9)', M = 60, Y0 = 428, Y1 = 1655, TAU = Math.PI * 2;

export function makeRotulos(h) {
  const { g, txt, rr, proj, T, S, G, P, SIT, vertical } = h, TB = S.TB, W2 = h.W2 || 1080, VEC = vertical(0), Q = SIT.TENDIDO;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.09, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.32, s0 = 0.62) => mx(s0, 1, bk(pr(t, t0, d)));                    // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.16, d = 0.16) => (t < t0 ? 0 : k * Math.sin(Math.PI * cl((t - t0) / (2 * d))) * Math.exp(-(t - t0) * 2));   // un golpe suelto sobre lo que ya está
  const latido = (t, t0, per = 0.62, k = 0.05) => { if (t < t0) return 0; const u = ((t - t0) % per) / per; return k * (Math.exp(-Math.pow((u - 0.12) / 0.07, 2)) + 0.6 * Math.exp(-Math.pow((u - 0.34) / 0.08, 2))); };
  const V = (x, y, z) => VEC.clone().set(x, y, z), vec = p => V(p[0], p[1], p[2]);
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  const pxm = v => { const a = v && en(v), b = v && en(v.clone().setY(v.y + 0.1)); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) * 10 : 0; };   // píxeles por metro en ese punto
  const reg = (n, x, y, w, alto) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [ORO]: ['#FFE07A', '#FFC23A', '#EE9420'], [ROJO]: ['#FF7463', '#FF5547', '#E8382F'], [AZUL]: ['#8AD6FF', '#3FB6FF', '#1F92EA'], [VERDE]: ['#8CFFBE', '#3EF08A', '#1FD16D'] };
  for (const p of Object.values(PIEZA)) TINTA[p.col] = [p.luz, p.col, p.som];
  const relleno = (col, y0, y1) => (TINTA[col] ? grad(y0, y1, ...TINTA[col]) : col);
  const canto = (w, alto, r, m = 4.5) => { rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = grad(-alto / 2, alto * 0.1, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'); g.lineWidth = 3; g.stroke(); };   // un canto de luz fino
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { g.shadowColor = c; g.shadowBlur = b; g.shadowOffsetY = y; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const camino = L => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); };
  const enMargen = (x, w) => cl(x, M + w / 2 + 4, W2 - M - w / 2 - 4), enAlto = (y, alto) => cl(y, Y0 + alto / 2, Y1 - alto / 2);
  // la raya (con su funda oscura, para que se vea sobre fuego, humo y agua), el aro y el punto
  const raya = (a, b, k, col, w = 7) => { if (h.rayas) h.rayas.push([a.x, a.y, mx(a.x, b.x, k), mx(a.y, b.y, k)]); g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mx(a.x, b.x, k), mx(a.y, b.y, k)); g.strokeStyle = CASCO; g.lineWidth = w + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const aro = (x, y, r, col, w, a = 1) => { if (a <= 0.005 || r <= 0) return; g.save(); g.globalAlpha *= cl(a); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = CASCO; g.lineWidth = w + 7; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.restore(); };
  const punto = (q, col, r = 11) => { g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fillStyle = col; g.strokeStyle = FILO; g.lineWidth = 5; g.stroke(); g.fill(); };
  // de qué canto de la caja (x, y, w, alto) sale la raya que va a q
  const sale = (x, y, w, alto, q, m = 44) => Math.abs(q.y - y) > alto / 2 + 6 ? { x: cl(q.x, x - w / 2 + m, x + w / 2 - m), y: y + Math.sign(q.y - y) * (alto / 2 - 1) } : { x: x + Math.sign(q.x - x) * (w / 2 - 1), y: cl(q.y, y - alto / 5, y + alto / 5) };
  const cable = (s, q, k, col, a, r = 11) => { if (!q || a <= 0.005 || k <= 0) return; g.save(); g.globalAlpha *= a; raya(s, q, k, col); if (k > 0.86) punto(q, col, r * sm(0.86, 1, k)); g.restore(); };

  // ---------------------------------------------------------------- dibujos (centrados en 0, 0; ≈ 46–58 px de alto con s = 1)
  const marca = (r, col, w = 0.26) => { camino([{ x: -0.44 * r, y: 0.03 * r }, { x: -0.13 * r, y: 0.35 * r }, { x: 0.47 * r, y: -0.34 * r }]); g.strokeStyle = col; g.lineWidth = w * r; g.lineCap = g.lineJoin = 'round'; g.stroke(); };   // ✔
  function icono(tipo, cx, col, s = 1, u = 1) {
    g.save(); g.translate(cx, 0); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    if (tipo === 'gota' || tipo === 'nogota') {
      g.beginPath(); g.moveTo(0, -27); g.bezierCurveTo(21, 0, 19, 22, 0, 22); g.bezierCurveTo(-19, 22, -21, 0, 0, -27); g.fillStyle = relleno(AZUL, -27, 22); g.fill(); g.beginPath(); g.arc(0, 4, 10, 0.5, 1.7); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3.6; g.stroke();
      if (tipo === 'nogota') { g.beginPath(); g.moveTo(-27, 23); g.lineTo(mx(-27, 27, u), mx(23, -25, u)); g.strokeStyle = NEGRO; g.lineWidth = 12.5; g.stroke(); g.strokeStyle = ROJO; g.lineWidth = 7; g.stroke(); }
    } else if (tipo === 'movil') { rr(-6, -29, 33, 58, 7); g.fillStyle = col; g.fill(); rr(-1, -21, 23, 40, 2.5); g.fillStyle = '#FFF6DC'; g.fill(); g.beginPath(); g.arc(10.5, 24, 2, 0, 7); g.fill(); for (const [c, w] of [['#FFC43C', 17], [col, 8.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-31, -1); g.lineTo(11, -1); g.moveTo(0, -12); g.lineTo(11.5, -1); g.lineTo(0, 10); g.stroke(); } }
    else if (tipo === 'bocadillo') { g.fillStyle = BLANCO; g.beginPath(); g.moveTo(-17, 8); g.lineTo(-20, 28); g.lineTo(2, 14); g.fill(); g.beginPath(); g.ellipse(0, -3, 29, 21, 0, 0, 7); g.fill(); g.fillStyle = NEGRO; for (const x of [-12, 0, 12]) { g.beginPath(); g.arc(x, -3, 3.6, 0, 7); g.fill(); } }
    else if (tipo === 'llama') {
      g.beginPath(); g.moveTo(3, -33); g.bezierCurveTo(6, -17, 25, -8, 24, 12); g.bezierCurveTo(23, 26, 12, 32, 0, 32); g.bezierCurveTo(-14, 32, -24, 24, -24, 9); g.bezierCurveTo(-24, -2, -16, -8, -13, -18); g.bezierCurveTo(-9, -12, -6, -9, -3, -8); g.bezierCurveTo(1, -16, 3, -24, 3, -33); g.fillStyle = grad(-33, 32, '#FF5A2A', '#FF8A1F', '#FFB52E'); g.fill();
      g.beginPath(); g.moveTo(2, -4); g.bezierCurveTo(5, 5, 13, 9, 12, 19); g.bezierCurveTo(11, 27, 5, 29, 0, 29); g.bezierCurveTo(-7, 29, -13, 25, -12, 17); g.bezierCurveTo(-11, 9, -1, 6, 2, -4); g.fillStyle = '#FFE98A'; g.fill();
    } else if (tipo === 'candado') { const c = 1 - u; g.save(); g.translate(13 * c, -11 * c); g.beginPath(); g.moveTo(-14, 2); g.lineTo(-14, -10); g.arc(0, -10, 14, Math.PI, 0); g.lineTo(14, mx(2, -8, c)); g.strokeStyle = col; g.lineWidth = 8.5; g.stroke(); g.restore(); rr(-23, -2, 46, 34, 7); g.fillStyle = col; g.fill(); g.beginPath(); g.arc(0, 12, 5, 0, 7); g.moveTo(0, 14); g.lineTo(0, 23); g.fillStyle = g.strokeStyle = '#FF7463'; g.lineWidth = 5; g.fill(); g.stroke(); }
    else if (tipo === 'bcn' || tipo === 'storz') {                               // la boca de cada racor, de frente: tres garras (Barcelona) o dos (Storz)
      g.strokeStyle = BLANCO; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 8;
      const n = tipo === 'bcn' ? 3 : 2; for (let i = 0; i < n; i++) { const b = i / n * TAU + (n === 3 ? -Math.PI / 2 : 0), d = n === 3 ? 0.42 : 0.72; g.beginPath(); g.arc(0, 0, 26, b - d, b + d); g.stroke(); if (n === 3) { g.beginPath(); g.moveTo(19 * Math.cos(b - d + 0.12), 19 * Math.sin(b - d + 0.12)); g.lineTo(26 * Math.cos(b - d + 0.06), 26 * Math.sin(b - d + 0.06)); g.stroke(); } }
    }
    g.restore();
  }
  // ---------------------------------------------------------------- la cápsula. modo: 'negra' (borde de color) · 'color' (rellena, letra negra)
  const HUECO = { gota: 0.84, nogota: 0.98, movil: 1.16, bocadillo: 1.14, candado: 0.98, bcn: 1.12, storz: 1.12 };      // lo que ocupa cada icono, en alturas de letra
  const UNI = / mm$/, parte = s => (UNI.test(s) ? [s.slice(0, -3), 'mm'] : [s, '']);                                        // Bebas no tiene minúsculas: «mm» va en Inter, más pequeño
  const largo = (s, px) => { const [q, u] = parte(s); return ancho(q, px) + (u ? 0.14 * px + ancho(u, px * 0.5, 'Inter', 800) : 0); };
  const talla = (s, px, ic) => ({ w: largo(s, px) + (1.1 + (ic ? HUECO[ic] : 0)) * px, h: px * 1.4 });
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 80, col = o.col || BLANCO, lleno = o.modo === 'color'; if (a <= 0.005) return;
    const { w, h: alto } = talla(s, px, o.ic), e = o.e ?? 1, r = o.r ?? Math.min(alto / 2, px * 0.7); if (o.n !== null) reg(o.n || s, x, y, w, alto);
    g.save(); g.globalAlpha *= a; g.translate(x, y); if (o.gira) g.rotate(o.gira); g.scale(e, e);
    rr(-w / 2, -alto / 2, w, alto, r); sombra(); g.fillStyle = lleno ? relleno(col, -alto / 2, alto / 2) : FONDO; g.fill(); nada();
    if (lleno) { rr(-w / 2 - 3, -alto / 2 - 3, w + 6, alto + 6, r + 3); g.strokeStyle = FILO; g.lineWidth = 6; g.stroke(); canto(w, alto, r); }
    else { rr(-w / 2, -alto / 2, w, alto, r); g.strokeStyle = col; g.lineWidth = Math.max(4, px * 0.075); g.stroke(); }
    if (o.ic) icono(o.ic, -w / 2 + (0.42 + HUECO[o.ic] / 2) * px, lleno ? NEGRO : col, px / 54, o.u ?? 1);
    const [q, u] = parte(s), tinta = lleno ? NEGRO : BLANCO, x0 = (o.ic ? HUECO[o.ic] / 2 * px : 0) - largo(s, px) / 2; txt(q, x0, px * 0.355, px, tinta, 400, 'left', 'Bebas'); if (u) txt(u, x0 + ancho(q, px) + 0.14 * px, px * 0.355, px * 0.5, tinta, 800, 'left', 'Inter'); g.restore();
  }
  // la burbuja: un número (roja), ✔ (del color de su pieza) o una letra (oro). gx: su ancho mientras da la vuelta
  function bola(x, y, r, s, o = {}) {
    const a = cl(o.a ?? 1), e = o.e ?? 1, col = o.col || ROJO; if (a <= 0.005) return; if (o.n !== null) reg(o.n || s, x, y, 2 * r + 7, 2 * r + 7);
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(e * Math.max(0.04, o.gx ?? 1), e); g.beginPath(); g.arc(0, 0, r + 3.5, 0, 7); sombra(20, 6, 'rgba(0,0,0,0.55)'); g.fillStyle = NEGRO; g.fill(); nada();
    g.beginPath(); g.arc(0, 0, r - 3.5, 0, 7); g.fillStyle = relleno(col, -r, r); g.fill(); g.beginPath(); g.arc(0, 0, r - 8.5, Math.PI * 1.14, Math.PI * 1.86); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
    if (s === '✔') marca(r, NEGRO); else { const px = r * 1.7; if (o.tinta !== NEGRO) { g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(70,6,4,0.55)'; g.lineWidth = r * 0.12; g.strokeText(s, 0, px * 0.355); } txt(s, 0, px * 0.355, px, o.tinta || '#FFFFFF', 400, 'center', 'Bebas'); }
    g.restore();
  }
  // letras grandes sueltas, con contorno (el «×2 ¿TODO?» del viral)
  function suelta(x, y, s, px, o = {}) {
    const a = cl(o.a ?? 1); if (a <= 0.005) return; reg(o.n || s, x, y, ancho(s, px), px * 0.8);
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(o.e ?? 1, o.e ?? 1); g.lineJoin = 'round'; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; const b = px * 0.355;
    sombra(28, 8, 'rgba(0,0,0,0.75)'); g.strokeStyle = 'rgba(8,10,14,0.94)'; g.lineWidth = px * (o.filo ? 0.16 : 0.11); g.strokeText(s, 0, b); nada(); if (o.filo) { g.strokeStyle = o.filo; g.lineWidth = px * 0.07; g.strokeText(s, 0, b); }
    g.fillStyle = o.col ? relleno(o.col, -px * 0.36, px * 0.36) : '#FFFFFF'; g.fillText(s, 0, b); g.restore();
  }
  // la placa de cada pieza: su nombre y, dentro, qué une. Cae con el CLAC, siempre en el mismo sitio (debajo de la pieza)
  const PLACA = { x: { 1: 660, 2: 540, 3: 540 }, y: 1564, h: 182 };                 // la 1, a la derecha: al girar el dron, la pieza y las manos se van por la izquierda
  function placa(t, t0, t1, n) {
    const p = PIEZA[n], a = win(t, t0, t1, 0.06); if (a <= 0.005) return; const px = 112, H = PLACA.h, w = Math.max(ancho(p.nom, px), ancho(p.sub, 48, 'Inter', 800)) + 92, e = golpe(t, t0, 0.32, 0.72), y = PLACA.y - 26 * (1 - eO(pr(t, t0, 0.14)));
    reg(p.nom, PLACA.x[n], PLACA.y, w, H); g.save(); g.globalAlpha *= a; g.translate(PLACA.x[n], y); g.scale(e, e); rr(-w / 2, -H / 2, w, H, 30); sombra(34, 6, p.col); g.fillStyle = relleno(p.col, -H / 2, H / 2); g.fill(); nada();
    rr(-w / 2 - 3, -H / 2 - 3, w + 6, H + 6, 33); g.strokeStyle = FILO; g.lineWidth = 6; g.stroke(); canto(w, H, 30, 5); txt(p.nom, 0, -H / 2 + 24 + px * 0.7, px, NEGRO, 400, 'center', 'Bebas');
    g.globalAlpha *= sm(t0 + 0.05, t0 + 0.13, t); txt(p.sub, 0, H / 2 - 28, 48, NEGRO, 800, 'center', 'Inter'); g.restore();
  }
  // el CLAC en una unión: seis rayos cortos que salen y se apagan. La onda: un aro del color de la pieza que se abre
  const estrella = (q, t, t0, col, r, n = 7, l = 30) => { const u = pr(t, t0, 0.26); if (!q || u <= 0 || u >= 1) return; g.save(); g.globalAlpha *= 1 - u * u * u; for (let i = 0; i < n; i++) { const b = i / n * TAU + 0.35, d = r * (1 + 0.75 * eO(u)), L = l * (1 - u) + 5; raya({ x: q.x + d * Math.cos(b), y: q.y + d * Math.sin(b) }, { x: q.x + (d + L) * Math.cos(b), y: q.y + (d + L) * Math.sin(b) }, 1, col, 9 * (1 - u) + 3); } g.restore(); };
  const onda = (q, t, t0, col, r, d = 0.4, k = 1.1) => { const u = pr(t, t0, d); if (q && u > 0 && u < 1) aro(q.x, q.y, r * (1 + k * eO(u)), col, 14 * (1 - u) + 2, 1 - u * u); };
  function clac(t, n) {
    const p = PIEZA[n], U = n === 3 ? [[TB.a3, 'A3'], [TB.b3, 'I'], [TB.b3d, 'D']] : [[TB['a' + n], 'A' + n], [TB['b' + n], 'B' + n]];
    for (const [tc, k] of U) if (t > tc && t < tc + 0.3) { const v = P(k, t); estrella(en(v), t, tc, '#FFF3D6', cl(pxm(v) * 0.062, 34, 82)); }
    const tb = TB['b' + n]; if (t > tb && t < tb + 0.5) { const v = P('pieza' + n, t); onda(en(v), t, tb, p.col, cl(pxm(v) * 0.1, 60, 125)); }
  }

  // ---------------------------------------------------------------- LAS BURBUJAS 1, 2 y 3: el gancho. Están puestas y latiendo ya en t = 0, metidas en las eses de la manguera (no tapan ni manguera ni gente) y con su raya al hueco.
  // De cerca se apartan a un lado de las manos; con el CLAC final dan la vuelta y quedan del color de la pieza con ✔; en «las tres puestas» se ponen en fila y vuelan a su sitio; el agua las hace saltar.
  const LAZO = { 1: [0.95, 0, 19.1], 2: [-0.95, 0, 15.3], 3: [0.3, 1.05, 9.9] }, CERCA = { 1: [836, 1240], 2: [124, 1096], 3: [540, 1561] }, FILA = { 2: 400, 3: 540, 1: 680 }, YF = 1484, XP = 892;       // LAZO: del mundo (la 3, levantada: no tapa a quien se arrodilla delante); lo demás, de la pantalla
  const pop = { 2: T.las - 0.02, 3: mx(T.las, T.puestas, 0.5), 1: T.puestas - 0.03 };           // «Las · tres · puestas». La fila va en el orden en que luego caen a sus lazos: así no se cruzan al volar
  // cuándo se ve cada una: [desde, hasta]. La primera entrada es la de t = 0 (ya puestas); se apagan mientras alguien pasa o se agacha por su sitio
  const VISTA = { 1: [[-9, T.gorda - 0.22], [TB.b1 - 0.24, T.segundo - 0.04], [pop[1], TB.chorro + 0.24]], 2: [[-9, T.nollega + 0.05], [T.segundo - 0.05, T.igual - 0.28], [T.gordas - 0.06, T.tercero - 0.02], [pop[2], TB.chorro + 0.24]], 3: [[-9, T.nollega + 0.05], [T.tercero - 0.05, T.dos - 0.06], [T.una - 0.04, TB.chorro + 0.24]] };
  function burbuja(t, n) {
    const E = VISTA[n].find(([a, b]) => t > a && t < b); if (!E) return; const p = PIEZA[n], tb = TB['b' + n], m = n - 1, ini = E[0] < 0, fila = t > T.las - 0.05, a = (ini ? 1 : sm(E[0], E[0] + 0.06, t)) * (1 - sm(E[1] - (fila ? 0.2 : 0.12), E[1], t));
    const v = P('hueco' + n, t), q = en(v), L3 = LAZO[n], z = en(V(L3[0], L3[1] + (n === 3 && !ini && !fila ? 0.32 : 0), L3[2])), F = { x: FILA[n], y: YF }, C = { x: CERCA[n][0], y: CERCA[n][1] }; let x, y, hilo = 0, kh = 1, r = 50;
    if (n === 3) { const u = pr(t, TB.nombre3 - 0.15, 0.3); C.x = mx(C.x, XP, sm(0, 1, u)); C.y -= 205 * Math.sin(Math.PI * u); }                 // la 3 está entre los dos «25 mm»; al caer la placa, salta a su derecha
    if (fila) {                                                                   // en fila y, al subir el dron, cada una a su lazo
      const k = e3(pr(t, T.puestas + 0.2, T.agua - 0.02 - T.puestas - 0.2)), s = n === 3 ? e3(pr(t, T.las - 0.02, 0.34)) : 1, d = z || F; x = mx(mx(C.x, F.x, s), d.x, k); y = mx(mx(C.y, F.y, s), Math.min(d.y, Y1 - 60), k); r = mx(56, 50, k); hilo = q ? k * sm(1990, 1900, q.y) : 0;
    } else if (n === 1) { const k = ini ? sm(0.36, 1, cl(pxm(v) / 620)) : 1, d = z || C; x = mx(d.x, C.x, k); y = mx(Math.min(d.y, Y1 - 60), C.y, k); r = mx(50, 58, k); hilo = ini ? 1 : 0; }
    else if (ini) { if (!z) return; x = z.x; y = z.y; hilo = 1; }
    else if (n === 2) { x = C.x; y = C.y; r = 58; hilo = t < T.igual ? 1 : 0; kh = eO(pr(t, T.segundo - 0.02, 0.24)); }
    else if (t < T.dos) { if (!z) return; x = z.x; y = z.y; r = 56; kh = eO(pr(t, T.manguera3 - 0.2, 0.22)); hilo = +(kh > 0); }                       // la raya espera a que se aparte el que pasa por delante
    else { x = C.x; y = C.y; r = 58; }
    const th = TB['h' + n], uh = pr(t, th - 0.03, 0.4); if (uh > 0 && uh < 1) y -= 58 * Math.sin(Math.PI * Math.pow(uh, 0.8));       // el salto al pasar el agua
    const late = ini ? latido(t, 0.1 + 0.17 * m, 0.92, 0.12) : fila ? 0 : latido(t, E[0] + 0.5, 0.8, 0.045), e = (ini || (fila && n === 3) ? 1 : golpe(t, E[0], 0.34, 0.4)) * (1 + late + toque(t, T.tres + 0.02 + m * cl(0.6 * (T.piezas - T.tres), 0.12, 0.2), 0.34) + toque(t, T.primer, n === 1 ? 0.32 : 0) + toque(t, tb + 0.06, 0.3) + (n === 3 ? toque(t, pop[3], 0.3) : 0) + toque(t, th, 0.3));
    const u = pr(t, tb, 0.17), hecho = u >= 0.5, gx = u > 0 && u < 1 ? Math.abs(1 - 2 * u) : 1, col = hecho ? p.col : ROJO;
    g.save(); g.globalAlpha *= cl(a);
    if (hilo > 0.01 && q) { const L = Math.hypot(q.x - x, q.y - y) || 1; if (L > r + 20) cable({ x: x + (q.x - x) / L * r, y: y + (q.y - y) / L * r }, q, kh, col, hilo); }
    if (t > th - 0.02) onda({ x, y }, t, th, p.col, 52, 0.45, 1.3);
    bola(x, y, r, hecho ? '✔' : String(n), { col, e, gx, n: 'burbuja ' + n }); g.restore();
  }

  // ---------------------------------------------------------------- 1 y 2 · «FALTAN 3 PIEZAS», desde el primer instante: sin sonido, el gancho se entiende igual · «Sin ellas, el agua no llega»: gota tachada en cada lanza y «SECA» en la manguera
  function falta(t) {
    const t0 = 0.1, t1 = T.sin - 0.18, a = win(t, t0, t1), q = a > 0.005 && en(V(-0.87, 2.96, 0.1)); if (!q) return;
    suelta(enMargen(q.x, 760), cl(q.y, 740, 790), 'FALTAN 3 PIEZAS', 150, { a, e: mx(1.35, 1, eO(pr(t, t0, 0.2))) * (1 + toque(t, T.tres, 0.07) + latido(t, T.piezas, 0.6, 0.03)) });
  }
  function seca(t) {
    // las dos lanzas, sin una gota: el disco cae al lado de la punta (la del balcón, abajo a la derecha; la de la calle, arriba a la izquierda) y la tacha se cruza después
    for (const [n, dx, dy, d] of [['lanzaB', 66, 66, 0], ['lanzaC', -84, -72, 0.1]]) {
      const t0 = T.sin - 0.14 + d, a0 = win(t, t0, T.agua1 - 0.02), q = a0 > 0.005 && ancla(n, t); if (!q) continue; const a = a0 * sm(422, 452, q.y + dy - 50) * sm(1120, 1060, q.x), x = Math.min(q.x + dx, 930), y = q.y + dy, L = Math.hypot(q.x - x, q.y - y) || 1, e = golpe(t, t0, 0.32, 0.4) * (1 + toque(t, t0 + 0.34, 0.14)); if (a <= 0.005) continue;
      cable({ x: x + (q.x - x) / L * 47, y: y + (q.y - y) / L * 47 }, q, eO(pr(t, t0, 0.18)), ROJO, a, 9); reg('gota ' + n, x, y, 100, 100);
      g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(e, e); g.beginPath(); g.arc(0, 0, 47, 0, 7); sombra(18, 5); g.fillStyle = FONDO; g.fill(); nada(); g.strokeStyle = ROJO; g.lineWidth = 6; g.stroke(); icono('nogota', 0, AZUL, 1.12, e3(pr(t, t0 + 0.16, 0.16))); g.restore();
    }
    const t0 = T.agua1 + 0.02, t1 = T.primer - 0.08, a = win(t, t0, t1), q = a > 0.005 && en(V(1.02, 0.03, 20.68)); if (!q) return; const px = 92, { w, h: H } = talla('SECA', px, 'nogota'), x = enMargen(cl(q.x + 40, 0, 936 - w / 2), w), y = enAlto(q.y + 172, H);
    cable(sale(x, y, w, H, q), q, eO(pr(t, t0 + 0.05, 0.2)), ROJO, a); capsula(x, y, 'SECA', { a, px, col: ROJO, ic: 'nogota', u: e3(pr(t, t0 + 0.1, 0.18)), e: golpe(t, t0) * (1 + toque(t, T.nollega + 0.02, 0.16) + toque(t, T.llega, 0.12)) });
  }

  // ---------------------------------------------------------------- 3 y 4 · HUECO 1: la boca de cada manguera, medida de verdad (el aro y su diámetro están en el plano de la cara del racor), «≠» y CLAC
  function boca(o, D, t, t0, col, a) {                                           // o: racor { p, d } · D: diámetro en metros
    if (a <= 0.005) return null; const [dx, , dz] = o.d, c = [0, 1, 2].map(i => o.p[i] + o.d[i] * 0.012), k = eO(pr(t, t0, 0.3)), at = b => en(V(c[0] - dz * D / 2 * Math.cos(b), c[1] + D / 2 * Math.sin(b), c[2] + dx * D / 2 * Math.cos(b))), L = []; for (let i = 0; i <= 30 * k; i++) { const p = at(Math.PI / 2 + i / 30 * TAU); if (!p) return null; L.push(p); }
    const A = at(Math.PI / 2), B = at(-Math.PI / 2); g.save(); g.globalAlpha *= a; g.lineJoin = g.lineCap = 'round'; if (L.length > 1) { camino(L); g.fillStyle = `rgba(255,255,255,${(0.34 * k).toFixed(3)})`; g.fill(); g.strokeStyle = CASCO; g.lineWidth = 12; g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.stroke(); }
    if (A && B) { const m = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, f = p => ({ x: mx(m.x, p.x, k), y: mx(m.y, p.y, k) }), I = f(A), J = f(B); const l = Math.hypot(J.x - I.x, J.y - I.y) || 1, N = { x: (J.y - I.y) / l * 17, y: -(J.x - I.x) / l * 17 }; raya(I, J, 1, col, 5); for (const p of [I, J]) raya({ x: p.x - N.x, y: p.y - N.y }, { x: p.x + N.x, y: p.y + N.y }, 1, col, 7); }
    g.restore(); return B;
  }
  const distinto = (x, y, s, a) => { if (a <= 0.005) return; reg('≠', x, y, 0.8 * s, 0.9 * s); g.save(); g.globalAlpha *= a; g.translate(x, y); g.lineCap = 'round'; for (const [c, w] of [[FILO, 0.3], ['#FFFFFF', 0.155]]) { g.strokeStyle = c; g.lineWidth = w * s; g.beginPath(); for (const j of [-1, 1]) { g.moveTo(-0.32 * s, j * 0.15 * s); g.lineTo(0.32 * s, j * 0.15 * s); } g.moveTo(-0.17 * s, 0.4 * s); g.lineTo(0.17 * s, -0.4 * s); g.stroke(); } g.restore(); };
  function hueco1(t) {
    const t7 = T.gorda - 0.06, t4 = T.fina - 0.06, f = TB.b1 - 0.1; if (t > t7 && t < f + 0.02) {
      const o = G.obj(1, t), ve = 1 - sm(TB.coge1 + 0.12, TB.coge1 + 0.26, t), tn = T.distinto + 0.02, junta = 26 * e3(pr(t, tn - 0.08, 0.2)), y = 1584;
      for (const [s, r, D, px, x0, ti] of [['70 mm', o.A, 0.070, 98, 226 + junta, t7], ['45 mm', o.B, 0.045, 72, 766 - junta, t4]]) {
        const a = win(t, ti, f); if (a <= 0.005) continue; const q = boca(r, D, t, ti, '#FFFFFF', a * ve), { w, h: H } = talla(s, px); if (q) cable(sale(x0, y, w, H, q, 40), { x: q.x, y: q.y + 14 }, eO(pr(t, ti + 0.04, 0.2)), BLANCO, a * ve, 8);
        capsula(x0, y, s, { a, px, e: golpe(t, ti) * (1 + toque(t, tn, 0.12)) });
      }
      distinto(536, y, 150 * golpe(t, tn, 0.28, 0.3), win(t, tn, f, 0.05));
    }
    clac(t, 1); placa(t, TB.b1 + 0.05, T.segundo + 0.03, 1);
  }

  // ---------------------------------------------------------------- 5 y 6 · HUECO 2: «45 = 45», chocan (✕) y no entran: cada racor es de una marca, BARCELONA y STORZ. CLAC
  const aspa = (x, y, s, a, gi = 0) => { if (a <= 0.005) return; reg('✕', x, y, s, s); g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(gi); g.lineCap = 'round'; for (const [c, w] of [[FILO, 0.3], [ROJO, 0.19]]) { g.strokeStyle = c; g.lineWidth = w * s; g.beginPath(); for (const j of [-1, 1]) { g.moveTo(-0.38 * s, -0.38 * j * s); g.lineTo(0.38 * s, 0.38 * j * s); } g.stroke(); } g.restore(); };
  function hueco2(t) {
    const t0 = T.gordas - 0.1, f = TB.choca2 - 0.02;
    if (t > t0 && t < f + 0.02) {
      const o = G.obj(2, t), a = win(t, t0, f), px = 96, s = '45 = 45', { w, h: H } = talla(s, px), x = 262, y = 1583, qa = boca(o.A, 0.045, t, t0, '#FFFFFF', a * (1 - sm(TB.choca1 - 0.2, TB.choca1 - 0.08, t))), qb = boca(o.B, 0.045, t, t0 + 0.05, '#FFFFFF', a * (1 - sm(TB.choca1 - 0.2, TB.choca1 - 0.08, t))), A = ancla('A2', t), B = ancla('B2', t);
      if (A && B) { const q = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 + cl(pxm(P('A2', t)) * 0.07, 50, 90) }; cable(sale(x, y, w, H, q, 40), q, eO(pr(t, t0 + 0.04, 0.22)), BLANCO, a, 8); }
      capsula(x, y, s, { a, px, e: golpe(t, t0) * (1 + toque(t, TB.choca1, 0.1)) });
    }
    // los dos choques: un aro rojo quebrado y chispas en el contacto; con el segundo, la ✕
    const A = ancla('A2', t), B = ancla('B2', t), C = A && B ? { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 } : null;
    if (C) for (const [tc, k] of [[TB.choca1, 0.8], [TB.choca2, 1]]) { const u = pr(t, tc, 0.3); if (u <= 0 || u >= 1) continue; const r = (56 + 62 * eO(u)) * k; g.save(); g.globalAlpha *= 1 - u * u; g.lineCap = 'round'; for (const [c, w] of [[CASCO, 20 * (1 - u) + 6], [ROJO, 13 * (1 - u) + 3]]) { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 5; i++) { const b = i / 5 * TAU + 0.5 + 0.12 * Math.sin(i * 7.3); g.beginPath(); g.arc(C.x, C.y, r * (1 + 0.08 * Math.sin(i * 4.1)), b, b + 0.72); g.stroke(); } } g.restore(); estrella(C, t, tc, '#FFE3A0', 46 * k, 6, 40); }
    { const tx = TB.choca2, a = win(t, tx, T.distinto2 - 0.1, 0.04), d = t - tx; if (a > 0.005 && C) { const k = Math.exp(-d * 9); aspa(cl(mx(C.x, 540, sm(0.1, 0.4, d)), 420, 640) + 11 * k * Math.sin(d * 75), 1508, 150 * mx(1.5, 1, eO(pr(t, tx, 0.13))), a, 0.12 * k * Math.sin(d * 62)); } }
    // las dos marcas, cada una pegada a su racor
    const tm = T.distinto2 - 0.05, fm = TB.b2 + 0.03;
    if (t > tm && t < fm) for (const [s, n, x, y, ic, col, d] of [['BARCELONA', 'A2', 748, 1562, null, '#FF4A3C', 0], ['STORZ', 'B2', 186, 1254, null, '#FFD23A', 0.14]]) {
      const ti = tm + d, a = win(t, ti, fm), px = 82, { w, h: H } = talla(s, px, ic), v = P(n, t), q = en(v); if (a <= 0.005) continue; const e = golpe(t, ti) * (1 + toque(t, T.racor, 0.12)), rr2 = cl(pxm(v) * 0.05, 30, 66), dy = q ? Math.sign(y - q.y) : 1;
      if (q) { const p = { x: q.x, y: q.y + dy * rr2 }; cable(sale(x, y, w, H, p, 40), p, eO(pr(t, ti + 0.04, 0.2)), col, a, 9); } capsula(x, y, s, { a, px, col, ic, e });
    }
    clac(t, 2); placa(t, TB.b2 + 0.05, T.tercero - 0.02, 2);
  }

  // ---------------------------------------------------------------- 7 y 8 · HUECO 3: del hueco salen DOS caminos punteados (uno por su manguera, a la ventana; otro, al contenedor). Luego, «25 mm» y «25 mm». CLAC
  const curva = L => { const R = [], n = 14, p = i => L[Math.min(L.length - 1, Math.max(0, i))]; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n + (i === L.length - 2); j++) { const u = j / n, u2 = u * u, u3 = u2 * u; R.push(V(...[0, 1, 2].map(c => 0.5 * (2 * p(i)[c] + (p(i + 1)[c] - p(i - 1)[c]) * u + (2 * p(i - 1)[c] - 5 * p(i)[c] + 4 * p(i + 1)[c] - p(i + 2)[c]) * u2 + (3 * p(i)[c] - p(i - 1)[c] - 3 * p(i + 1)[c] + p(i + 2)[c]) * u3)))); } let l = 0; R[0].l = 0; for (let i = 1; i < R.length; i++) { l += R[i].distanceTo(R[i - 1]); R[i].l = l; } R.largo = l; return R; };
  const enCurva = (R, l) => { let a = 0, b = R.length - 1; l = cl(l, 0, R.largo); while (b - a > 1) { const m = (a + b) >> 1; if (R[m].l <= l) a = m; else b = m; } return R[a].clone().lerp(R[b], (l - R[a].l) / (R[b].l - R[a].l || 1)); };
  const VE = SIT.VERTICAL, VN = SIT.VENTANA, CT = SIT.CONTENEDOR, sube = [[Q.izq[4][0] - 0.2, 0.15, Q.izq[4][1] - 1.3], [VE.x, 0.35, VE.z + 0.05]];
  const RUTA = { V: curva([[-0.02, 0.03, 12.75], [-0.16, 0.03, 11.2], [-0.42, 0.03, 8.8], [-0.62, 0.03, 6.2], [-0.62, 0.16, 3.6], [-0.5, 0.2, 0.25], [-0.36, 2.2, 0.12], [0.02, 4.5, 0.12], [VN.x - VN.w / 2 + 0.5, VN.y - VN.h / 2 - 0.15, 0.12]]), C: curva([[0.06, 0.03, 12.75], [0.24, 0.03, 11.2], [0.47, 0.03, 9.2], [0.68, 0.03, 7.4], [CT.x - 1.25, 0.03, CT.z + 0.3], [CT.x - 1.24, 0.8, CT.z]]) };
  function trazos(R, t, t0, lm, a) {                                             // trazos blancos en perspectiva, corriendo hacia el fuego. lm: hasta qué metro del camino
    if (a <= 0.005 || lm <= 0) return; const per = 0.62, lleno = 0.34, off = ((t - t0) * 1.7) % per, D = []; for (let l = off - per; l < lm; l += per) { const l0 = Math.max(0.12, l), l1 = Math.min(l + lleno, lm); if (l1 - l0 < 0.05) continue; const A = [0, 0.5, 1].map(u => en(enCurva(R, mx(l0, l1, u)))); if (A.some(p => !p)) continue; D.push([A, cl(pxm(enCurva(R, (l0 + l1) / 2)) * 0.075, 8, 17)]); }
    g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [A, w] of D) { camino(A); g.strokeStyle = FILO; g.lineWidth = w + 8; g.stroke(); } for (const [A, w] of D) { camino(A); g.strokeStyle = '#FFFFFF'; g.lineWidth = w; g.stroke(); } g.restore();
  }
  const llama = (n, x, y, r, a, e) => { if (a <= 0.005) return; reg(n, x, y, 2 * r + 8, 2 * r + 8); g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(e, e); g.beginPath(); g.arc(0, 0, r, 0, 7); sombra(20, 6); g.fillStyle = FONDO; g.fill(); nada(); g.strokeStyle = ROJO; g.lineWidth = 7; g.stroke(); g.translate(0, -2); icono('llama', 0, ROJO, r / 47); g.restore(); };
  // hasta dónde llega el camino para morir en el borde de su llama (centro c, radio r)
  const hastaLlama = (R, c, r) => { let l = 0; for (const p of R) { const z = en(p); if (z && (Math.hypot(z.x - c.x, z.y - c.y) < r || z.y < c.y)) break; l = p.l; } return l; };
  function hueco3(t) {
    const t0 = T.dos - 0.06, f = T.una - 0.28, a = win(t, t0, f);
    if (a > 0.005) {
      const ym = Y0 + 62; let fv = null; for (const p of RUTA.V) { const z = en(p); if (!z) continue; if (z.y > ym) fv = z; else { if (fv) fv = { x: mx(fv.x, z.x, (fv.y - ym) / (fv.y - z.y)), y: ym }; break; } } const cv = P('contenedor', t), fc = en(cv), k = e3(pr(t, t0, 0.42)), ti = T.fuegos - 0.02, late = 1 + latido(t, ti + 0.35, 0.5, 0.06), r = 54;       // la de la ventana se queda en el borde del margen, debajo de ella; la del contenedor, a su izquierda: no los tapan
      const cV = fv && { x: cl(fv.x, 120, 930), y: fv.y }, cC = fc && { x: cl(fc.x - 0.78 * pxm(cv) - r - 10, 120, 930), y: cl(fc.y - 0.12 * pxm(cv), Y0 + 60, 1500) };
      if (cV) trazos(RUTA.V, t, t0, hastaLlama(RUTA.V, cV, r + 12) * k, a); if (cC) trazos(RUTA.C, t, t0, hastaLlama(RUTA.C, cC, r + 12) * k, a);
      if (cV) llama('fuego ventana', cV.x, cV.y, r, a * sm(ti, ti + 0.06, t), golpe(t, ti, 0.34, 0.3) * late); if (cC) llama('fuego contenedor', cC.x, cC.y, r, a * sm(ti + 0.06, ti + 0.12, t), golpe(t, ti + 0.06, 0.34, 0.3) * late);
    }
    // las dos salidas, iguales: por debajo de las manos y a los dos lados del número del hueco
    const t2 = T.salen - 0.04, f2 = TB.nombre3 - 0.1, b = win(t, t2, f2);
    if (b > 0.005) for (const [i, k, x0] of [[0, 'I', 288], [1, 'D', 792]]) { const v = P(k, t), q = en(v), y = 1561, px = 82, { w, h: H } = talla('25 mm', px), x = x0; if (q) { const p = { x: q.x, y: q.y }; cable(sale(x, y, w, H, p, 40), p, eO(pr(t, t2 + 0.04, 0.2)), '#FFD23A', b, 10); } capsula(x, y, '25 mm', { a: b, px, col: '#FFD23A', n: '25 mm ' + i, e: golpe(t, t2) * (1 + toque(t, i ? TB.b3d : TB.b3, 0.14)) }); }
    clac(t, 3); placa(t, TB.nombre3, T.las - 0.06, 3);
  }

  // ---------------------------------------------------------------- 9 y 10 · «¡AGUA!» (y después, ni un rótulo: mandan el agua y el fuego) · los dos ✔ verdes · la vertical y sus dos tirones
  function agua(t) {
    const t0 = T.agua - 0.05, t1 = t0 + 0.75, a = win(t, t0, t1, 0.05, 0.15); if (a <= 0.005) return; const u = sm(t1 - 0.16, t1, t);
    suelta(540, 798 - 120 * u, '¡AGUA!', 306, { a, col: AZUL, filo: '#FFFFFF', e: mx(1.35, 1, eO(pr(t, t0, 0.17))) * (1 + latido(t, t0 + 0.24, 0.5, 0.03)) });
  }
  function apagados(t) {
    const t0 = T.apagados, t1 = T.pero2 + 0.02; for (const n of ['ventana', 'contenedor']) { const a = win(t, t0, t1, 0.05), q = a > 0.005 && ancla(n, t); if (!q) continue; const x = cl(q.x, 130, 930), y = Math.max(q.y, Y0 + 66); onda({ x, y }, t, t0 + 0.02, VERDE, 62, 0.5, 1.2); bola(x, y, 60, '✔', { a, col: VERDE, n: '✔ ' + n, e: golpe(t, t0, 0.34, 0.3) * (1 + toque(t, t0 + 0.42, 0.1)) }); }
  }
  const velo = (y0, y1, c) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c + '00'); q.addColorStop(1, c); return q; };   // se desvanece hacia la franja de los subtítulos
  function trazoVertical(t) {
    const t0 = T.manguera - 0.03, t1 = T.nosuelta + 0.02, a = win(t, t0, t1, 0.05); if (a <= 0.005) return; const k = e3(pr(t, t0, Math.max(0.35, T.vertical - T.manguera))), L = []; for (let i = 0; i <= 20; i++) { const p = en(vertical(i / 20 * k)); if (p) L.push(p); } if (L.length < 2) return; const pu = L[L.length - 1];
    g.save(); g.globalAlpha *= a; g.lineCap = g.lineJoin = 'round'; camino(L); g.strokeStyle = velo(Y0 - 8, Y0 + 50, '#080a0e'); g.lineWidth = 21; g.stroke(); g.strokeStyle = velo(Y0 - 8, Y0 + 50, ORO); g.lineWidth = 12; g.stroke(); g.strokeStyle = velo(Y0 - 8, Y0 + 50, '#FFF6D8'); g.lineWidth = 4.5; g.stroke(); if (k < 1 && pu.y > Y0) punto(pu, '#FFFFFF', 12); g.restore();
    const tv = T.manguera + 0.14, b = win(t, tv, t1), q = en(vertical(0.42)), px = 84, { w, h: H } = talla('VERTICAL', px); if (b > 0.005 && q) { const x = enMargen(q.x - 236, w), y = cl(q.y, 640, 900); cable(sale(x, y, w, H, { x: q.x, y }), { x: q.x, y }, eO(pr(t, tv + 0.04, 0.2)), ORO, b); capsula(x, y, 'VERTICAL', { a: b, px, col: ORO, e: golpe(t, tv) * (1 + toque(t, T.vertical, 0.14)) }); }
  }
  function nocede(t) {
    const t0 = TB.tiron1 + 0.06, t1 = T.llena - 0.04, a = win(t, t0, t1); if (a <= 0.005) return; const A = agarre(t, 0.13), q = A && A.q, px = 94, { w, h: H } = talla('¡NO CEDE!', px), k = S.tiron(t), ti = 7 * k * Math.sin(t * 78), x = 286, y = 1588; if (!q) return;
    const r = cl(A.m * 0.13, 44, 62); g.save(); g.globalAlpha *= a; g.translate(q.x - 9 * k, q.y); g.scale(1 + 0.26 * k, 1 - 0.1 * k); aro(0, 0, r, ROJO, 8 + 4 * k); g.restore();   // el aro se estira con cada tirón y vuelve
    const L = Math.hypot(q.x - x, q.y - y) || 1, p = { x: q.x - (q.x - x) / L * r, y: q.y - (q.y - y) / L * r }; g.save(); g.globalAlpha *= a; raya(sale(x, y, w, H, q, 60), p, eO(pr(t, t0, 0.16)), ROJO, 7); g.restore();
    capsula(x + ti, y, '¡NO CEDE!', { a, px, modo: 'color', col: ROJO, r: 28, e: golpe(t, t0, 0.3, 0.5) * (1 + 0.05 * k + toque(t, TB.tiron2 + 0.05, 0.12)) });
  }

  // ---------------------------------------------------------------- 11 · LLENA hasta arriba: la columna azul la hace linea.js; aquí, LLENA, PRESIÓN y, en el racor de la manguera, las cuñas y BLOQUEADO
  const tubo = curva([[-0.14, 0.05, 12.55], ...Q.izq.map(([x, z]) => [x, 0.035, z]), ...sube, [VE.x, 2.2, VE.z + 0.03], [VE.x, 5, VE.z + 0.03], [VE.x, VE.y1, VE.z + 0.03]]);
  const izq = () => { const L = h.M && h.M.linea, o = L && L.punto && L.largo ? { largo: L.largo('izq'), en: s => L.punto('izq', cl(s, 0.02, L.largo('izq') - 0.02)).clone() } : { largo: tubo.largo, en: s => enCurva(tubo, s) }; o.pie = o.largo; for (let i = 0; i <= 60; i++) if (o.en(i / 60 * o.largo).y > SIT.ACERA.y + 0.5) { o.pie = i / 60 * o.largo; break; } return o; };   // la de verdad (linea.js), del racor a la barandilla; pie: dónde empieza a subir
  const rayosX = () => { const L = h.M && h.M.linea; return !!(L && L.G && L.G.getObjectByName && L.G.getObjectByName('rayos_x')); };
  function columna(t) {                                                          // solo de repuesto: la de linea.js ya tiene ancho fijo en pantalla y sus flechas, y dos columnas se estorban
    if (rayosX()) return;
    const a = S.rayos(t) * (1 - sm(T.con - 0.16, T.con - 0.02, t)); if (a <= 0.005) return; const I = izq(), k = S.columna(t), fin = k < 0.3 ? I.pie * k / 0.3 : mx(I.pie, I.largo, (k - 0.3) / 0.7), L = []; for (let i = 0; i <= 70; i++) { const p = en(I.en(i / 70 * fin)); if (p) L.push(p); if (p && p.y < -60) break; } if (L.length < 3) return;
    const m = cl(pxm(P('racorV', t)) * 0.03, 10, 19), empuja = S.empuje(t); g.save(); g.globalAlpha *= a; g.lineCap = g.lineJoin = 'round'; camino(L);
    g.strokeStyle = velo(Y0 - 10, Y0 + 60, '#062a4d'); g.lineWidth = m + 7; g.stroke(); g.strokeStyle = velo(Y0 - 10, Y0 + 60, '#2EA3F2'); g.lineWidth = m; g.stroke(); g.strokeStyle = velo(Y0 - 10, Y0 + 60, '#BDE6FF'); g.lineWidth = m * 0.3; g.stroke();
    const pu = L[L.length - 1]; if (k > 0.01 && k < 0.99 && pu.y > Y0) punto(pu, '#E4F5FF', m * 0.8);
    // la presión baja: puntas cada vez más grandes y más juntas, que se amontonan en el racor
    if (empuja > 0.01) { let y0 = 0; const N = 80, W = []; for (let i = 0; i <= N; i++) { const p = en(I.en(I.largo * (1 - i / N))); if (!p || p.y < Y0 + 14) continue; W.push({ ...p, l: W.length ? (y0 += Math.hypot(p.x - W[W.length - 1].x, p.y - W[W.length - 1].y)) : 0 }); }
      if (W.length > 3) { const n = 9, l = W[W.length - 1].l, r = (t - T.presion) * 1.15; for (let i = 0; i < n; i++) { const v = ((i + r) / n) % 1, s = 1 - Math.pow(1 - v, 1.75), d = s * (l - 34); let j = 1; while (j < W.length - 1 && W[j].l < d) j++; const A = W[j - 1], B = W[j], u = (d - A.l) / (B.l - A.l || 1), z = mx(17, 31, s); g.save(); g.globalAlpha *= empuja * sm(0, 0.1, v) * (1 - sm(0.93, 1, v)); g.translate(mx(A.x, B.x, u), mx(A.y, B.y, u)); g.rotate(Math.atan2(B.y - A.y, B.x - A.x)); camino([{ x: -z * 0.55, y: -z }, { x: z * 0.45, y: 0 }, { x: -z * 0.55, y: z }]); g.strokeStyle = FILO; g.lineWidth = z * 0.95; g.stroke(); g.strokeStyle = '#59C4FF'; g.lineWidth = z * 0.52; g.stroke(); g.restore(); } } }
    g.restore();
  }
  const enAltura = y => { let a = null; for (let i = 0; i <= 40; i++) { const p = en(vertical(1 - i / 40)); if (p && a && a.y < y && p.y >= y) return { x: mx(a.x, p.x, (y - a.y) / (p.y - a.y)), y }; if (p) a = p; } return null; };       // dónde corta la vertical esa altura de la pantalla
  function llena(t) {
    const t0 = T.llena - 0.02, t1 = T.presion - 0.06, a = win(t, t0, t1); if (a > 0.005) { const q = enAltura(512), px = 86, { w, h: H } = talla('LLENA', px, 'gota'), y = 512; if (q) { const x = enMargen(q.x + 232, w); cable(sale(x, y, w, H, { x: q.x, y }), { x: q.x, y }, eO(pr(t, t0 + 0.04, 0.2)), AZUL, a); capsula(x, y, 'LLENA', { a, px, col: AZUL, ic: 'gota', e: golpe(t, t0) * (1 + toque(t, T.arriba, 0.16)) }); } }
    const tp = T.presion - 0.04, f = T.racor2 + 0.16, b = win(t, tp, f); if (b > 0.005) { const q = enAltura(520); if (q) { const px = 92, { w, h: H } = talla('PRESIÓN', px), y = 520, x = enMargen(cl(q.x + 262, 0, 936 - w / 2), w); cable(sale(x, y, w, H, q), q, eO(pr(t, tp + 0.04, 0.2)), AZUL, b); capsula(x, y, 'PRESIÓN', { a: b, px, col: AZUL, e: golpe(t, tp) * (1 + toque(t, T.bloquea, 0.1)) }); } }
  }
  // el punto donde aprieta: el racor de la manguera por el lado de la MANGUERA, que por el otro lado empieza la pieza y ahí está su llave (la respuesta). D: hacia la manguera, en pantalla
  function agarre(t, m = 0.22) { const o = G.obj(3, t).I, a = V(o.p[0] - o.d[0] * m, o.p[1] - o.d[1] * m, o.p[2] - o.d[2] * m), b = V(o.p[0] - o.d[0] * (m + 0.15), o.p[1] - o.d[1] * (m + 0.15), o.p[2] - o.d[2] * (m + 0.15)), q = en(a), z = en(b); if (!q || !z) return null; const l = Math.hypot(z.x - q.x, z.y - q.y) || 1; let N = { x: (z.y - q.y) / l, y: -(z.x - q.x) / l }; if (N.x > 0) N = { x: -N.x, y: -N.y }; return { q, m: pxm(a), N }; }   // N: de lado, hacia la izquierda
  function bloquea(t) {
    const t0 = T.bloquea - 0.03, t1 = T.con - 0.1, a = win(t, t0, t1, 0.05), A = a > 0.005 && agarre(t, 0.06); if (!A) return; const { q, m, N } = A, k = eO(pr(t, t0, 0.17)), re = toque(t, t0 + 0.15, 6, 0.08) + toque(t, T.racor2, 12, 0.12), z = cl(m * 0.07, 34, 48), d0 = mx(150, cl(m * 0.056, 26, 40), k) - re, fin = d0 + 2 * z + 8;
    // dos cuñas en línea que se cierran sobre el RACOR (el metal), no sobre la manguera; solo por la izquierda: por la derecha apuntarían a la llave de la pieza (la respuesta)
    g.save(); g.globalAlpha *= a; for (const l of [1]) for (const i of [1, 0]) { g.save(); g.translate(q.x + N.x * l * (d0 + i * (z + 7)), q.y + N.y * l * (d0 + i * (z + 7))); g.rotate(Math.atan2(N.y * l, N.x * l)); g.beginPath(); g.moveTo(0, 0); g.lineTo(z, -z * 0.56); g.lineTo(z, z * 0.56); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = FILO; g.lineWidth = 14; g.stroke(); g.strokeStyle = g.fillStyle = ROJO; g.lineWidth = 5; g.stroke(); g.fill(); g.restore(); } g.restore();
    onda(q, t, t0 + 0.15, ROJO, m * 0.05, 0.36, 1.1); const s = 'BLOQUEADO', px = 106, tb = t0 + 0.1, { w, h: H } = talla(s, px, 'candado'), x = M + 6 + w / 2, y = 1578, b = win(t, tb, t1); if (b <= 0.005) return;
    const p = { x: q.x + N.x * (fin + 12), y: q.y + N.y * (fin + 12) }; g.save(); g.globalAlpha *= b; raya(sale(x, y, w, H, p, 60), p, eO(pr(t, tb, 0.16)), ROJO, 7); g.restore(); capsula(x, y, s, { a: b, px, modo: 'color', col: ROJO, r: 30, ic: 'candado', u: e3(pr(t, tb + 0.16, 0.14)), e: golpe(t, tb, 0.32, 0.6) * (1 + toque(t, T.racor2, 0.09)) });
  }

  // ---------------------------------------------------------------- 12 · LA PREGUNTA: A, B y C sobre las tres piezas y, a la derecha, tres lupas IGUALES con la pieza de verdad. Mismo tamaño, borde, tinta y golpe para las tres
  const ORDEN = [[3, 'a', 620, 140, 34], [2, 'b', 950, 104, -34], [1, 'c', 1280, 104, -96]], LX = 780, LR = 138;            // pieza, letra, y de su lupa y dónde va su burbuja respecto a ella
  function pregunta(t) {
    const t1 = TB.cartel - 0.05, tc = T.comenta - 0.06, a = win(t, T.cual - 0.06, TB.cartel - 0.22, 0.05, 0.14);               // las lupas se van con las piezas, antes de que entre el mupi; «COMENTA TU LETRA» aguanta hasta el cartel
    if (a > 0.005) {
      g.save(); g.globalAlpha *= a; const com = latido(t, T.comenta, 0.5, 0.07), pos = ORDEN.map(([n, l, y, dx, dy]) => { const q = ancla('pieza' + n, t), t0 = T.cual - 0.05 + { a: 0, b: 0.08, c: 0.16 }[l]; return { n, l, y, q, t0, b: q && { x: q.x + dx, y: q.y + dy }, ve: q ? sm(20, 90, q.x) * sm(1712, 1640, q.y) : 0 }; });
      for (const { y, q, t0, b, ve } of pos) if (q && ve > 0.01) { const k = eO(pr(t, t0 + 0.1, 0.26)); g.save(); g.globalAlpha *= ve; raya(b, { x: LX - LR * 0.98, y: y + (b.y - y) * 0.16 }, k, ORO, 6); raya(b, q, 1, ORO, 6); punto(q, ORO, 10); g.restore(); }
      for (const { n, y, t0, l } of pos) { const e = golpe(t, t0, 0.34, 0.4), ve = sm(t0, t0 + 0.07, t), nom = PIEZA[n].nom, img = h.LUPA && h.LUPA[n], px = 56, w = ancho(nom, px) + 1.0 * px, H = px * 1.36; if (ve <= 0) continue; if (a > 0.3) reg('lupa ' + l, LX, y + 13, Math.max(2 * LR, w), 2 * LR + 34);
        g.save(); g.globalAlpha *= ve; g.translate(LX, y); g.scale(e, e); g.beginPath(); g.arc(0, 0, LR + 7, 0, 7); sombra(30, 9, 'rgba(0,0,0,0.6)'); g.fillStyle = NEGRO; g.fill(); nada(); g.save(); g.beginPath(); g.arc(0, 0, LR - 3, 0, 7); g.clip(); g.fillStyle = grad(-LR, LR, '#5b5f63', '#33363a'); g.fillRect(-LR, -LR, 2 * LR, 2 * LR); if (img) g.drawImage(img, -LR, -LR, 2 * LR, 2 * LR); g.restore();
        g.beginPath(); g.arc(0, 0, LR, 0, 7); g.strokeStyle = grad(-LR, LR, '#FFE07A', '#FFC23A', '#EE9420'); g.lineWidth = 9; g.stroke(); rr(-w / 2, LR - H * 0.62, w, H, H / 2); g.fillStyle = 'rgba(8,10,14,0.95)'; g.fill(); g.strokeStyle = ORO; g.lineWidth = 4.5; g.stroke(); txt(nom, 0, LR - H * 0.12 + px * 0.355, px, BLANCO, 400, 'center', 'Bebas'); g.restore(); }
      for (const { l, b, t0, ve } of pos) if (b && ve > 0.01) bola(b.x, b.y, 48, l.toUpperCase(), { a: ve * sm(t0, t0 + 0.06, t), col: ORO, tinta: NEGRO, n: ve > 0.6 && a > 0.3 ? 'letra ' + l : null, e: golpe(t, t0, 0.34, 0.3) * (1 + com) });
      g.restore();
    }
    capsula(560, 1584, 'COMENTA TU LETRA', { a: win(t, tc, t1), px: 84, col: ORO, ic: 'bocadillo', e: golpe(t, tc) * (1 + latido(t, tc + 0.3, 0.5, 0.05)) });
  }

  // ---------------------------------------------------------------- 14 · «¡Mándaselo…!»: nada sobre el cartel mientras se lee (la venta está impresa en el mupi); la placa dorada sale cuando el mupi se va del cuadro
  function placaOro(x, y, s, px, a, e) {
    if (a <= 0.005) return; const w = ancho(s, px) + 0.84 * px, H = px * 1.36, r = px * 0.27; reg(s, x, y, w, H); g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(e, e); rr(-w / 2, -H / 2, w, H, r); sombra(38, 0, 'rgba(255,122,47,0.75)'); g.fillStyle = grad(-H / 2, H / 2, ...TINTA[ORO]); g.fill(); nada(); canto(w, H, r, 5); txt(s, 0, px * 0.36, px, '#160F05', 400, 'center', 'Bebas'); g.restore();
  }
  function venta(t) {
    const t0 = T.mandaselo + 0.07, f = T.end + 1, a = win(t, t0, f); if (a <= 0.005) return; const t2 = T.contigo + 0.02, baja = e3(pr(t, T.mandaselo + 0.58, 0.32));      // entra por encima del mupi, que se está yendo (nunca tapa el precio ni «ENLACE EN LA BIO»), y baja a la calzada cuando ya ha salido
    capsula(540, mx(556, 1428, baja), 'MÁNDASELO', { a, px: 117, modo: 'color', col: ORO, ic: 'movil', e: golpe(t, t0, 0.36, 0.5) * (1 + latido(t, t0 + 0.5, 0.7, 0.035)) });
    capsula(540, 1592, '¿CON CUÁL LA VACÍAS? A, B O C', { a: win(t, t2, f), px: 70, col: ORO, e: golpe(t, t2) });            // la pregunta otra vez, sola: es lo último que entra
    const t3 = T.mandaselo + 0.86; placaOro(540, 768, 'ÉLITE BOMBEROS · 75 €', 100, win(t, t3, f), golpe(t, t3, 0.34));
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic';
    columna(t); trazoVertical(t); falta(t); seca(t); hueco1(t); hueco2(t); hueco3(t); for (const n of [3, 2, 1]) burbuja(t, n);
    agua(t); apagados(t); nocede(t); llena(t); bloquea(t); pregunta(t); venta(t); g.restore();
  }
  return { dibujar };
}
