// RÓTULOS de «¡Ya ha explotado!» (la velocidad del sonido): pocas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, txt, rr, proj, T, S, P, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 330: nada entre 250 y 420. Nada por debajo de 1660 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de su cara ni de la bola.
// Tres familias: cápsula negra con borde de color (lo que es) · placa de color (el dato que cae en el examen: AIRE azul, ACERO naranja, VIDRIO verde) · trazo (aro, línea, flecha).
// La oferta (frase 9) es 3D (letras.js): aquí, nada. Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const AZUL = '#3FB6FF', NARANJA = '#FF8A1E', VERDE = '#22E07A', ROJO = '#FF4B3E', VIOLETA = '#A97BFF', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10';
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
  const UK = 0.60, casilla = px => ancho('0', px), anchoN = (n, u, px) => [...n].reduce((s, c) => s + (/\d/.test(c) ? casilla(px) : ancho(c, px)), 0) + (u ? px * 0.17 + ancho(u, px * UK, 'Inter', 800) : 0);
  const numero = (n, u, x, y, px, col) => { let q = x - anchoN(n, u, px) / 2; for (const c of n) { const d = /\d/.test(c), w = d ? casilla(px) : ancho(c, px); txt(c, q + w / 2, y, px, col); q += w; } if (u) txt(u, q + px * 0.17, y, px * UK, col, 'left', 'Inter', 800); };
  const es1 = v => (Math.floor(v * 10 + 1e-6) / 10).toFixed(1).replace('.', ',');

  const blando = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); };                  // el menor de los dos, sin esquina: el rótulo frena en vez de pararse en seco

  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const reloj = (r, v, col, fondo = NEGRO) => {                                                     // un cronómetro de mano: pulsador, corona, marcas y aguja que da la vuelta en 6 s
    g.lineCap = 'round'; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = r * 0.24; g.beginPath(); g.moveTo(0, -r); g.lineTo(0, -r * 1.3); g.stroke(); g.lineWidth = r * 0.26; g.beginPath(); g.moveTo(-r * 0.27, -r * 1.36); g.lineTo(r * 0.27, -r * 1.36); g.stroke(); g.lineWidth = r * 0.2; g.beginPath(); g.moveTo(r * 0.76, -r * 0.84); g.lineTo(r * 0.92, -r * 1.0); g.stroke();
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = fondo; g.fill(); g.lineWidth = r * 0.2; g.stroke(); const a = v / 6 * 2 * Math.PI; if (a > 0.02) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 0.74, -Math.PI / 2, -Math.PI / 2 + a); g.closePath(); g.globalAlpha *= 0.42; g.fillStyle = col; g.fill(); g.globalAlpha /= 0.42; }
    g.strokeStyle = '#fff'; g.lineWidth = r * 0.17; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * r * 0.62, -Math.cos(a) * r * 0.62); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.12, 0, 7); g.fillStyle = '#fff'; g.fill();
  };
  const ondas = (s, t, col) => { g.lineCap = 'round'; g.strokeStyle = g.fillStyle = col; g.lineWidth = 7 * s; g.beginPath(); g.arc(-20 * s, 0, 7.5 * s, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { const u = (t * 2.2 - i * 0.24 + 9) % 1; g.save(); g.globalAlpha *= 0.75 + 0.25 * Math.max(0, Math.cos(u * 2 * Math.PI)); g.beginPath(); g.arc(-20 * s, 0, (19 + 14 * i) * s, -0.82, 0.82); g.stroke(); g.restore(); } };
  const altavoz = (s, k, col = '#fff') => {                                                         // un altavoz, y la raya que lo tacha (k: 0–1)
    g.lineJoin = g.lineCap = 'round'; g.fillStyle = g.strokeStyle = col; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(-34 * s, -12 * s); g.lineTo(-19 * s, -12 * s); g.lineTo(-1 * s, -28 * s); g.lineTo(-1 * s, 28 * s); g.lineTo(-19 * s, 12 * s); g.lineTo(-34 * s, 12 * s); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 6 * s; g.beginPath(); g.arc(-2 * s, 0, 18 * s, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(-2 * s, 0, 32 * s, -0.8, 0.8); g.stroke();
    if (k > 0) for (const [c, w] of [[NEGRO, 20], [ROJO, 10]]) { g.strokeStyle = c; g.lineWidth = w * s; g.beginPath(); g.moveTo(-36 * s, -33 * s); g.lineTo(mx(-36, 34, k) * s, mx(-33, 33, k) * s); g.stroke(); }
  };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -46, -28, 0, -46, 46])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -46, -28, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, -28, 0, -46, 46])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([54, 0, -28, 0, -33, 19])); g.fillStyle = AZUL; g.fill(); };
  // ♪ y ♫ de verdad: cabeza ovalada e inclinada, plica y corchete (o barra). alto ≈ 100 · s
  function nota(s, doble) {
    const cab = x => { g.beginPath(); g.ellipse(x * s, 33 * s, 18.5 * s, 13.5 * s, -0.42, 0, 7); }, plica = (x, y0) => { g.beginPath(); g.rect((x + 10.5) * s, y0 * s, 7 * s, (31 - y0) * s); };
    const F = doble ? [() => cab(-30), () => cab(27), () => plica(-30, -40), () => plica(27, -49), () => pol([-19.5, -40, 44.5, -50, 44.5, -31, -19.5, -21].map(v => v * s))]
      : [() => cab(-8), () => plica(-8, -50), () => { g.beginPath(); g.moveTo(2.5 * s, -50 * s); g.bezierCurveTo(7 * s, -29 * s, 39 * s, -24 * s, 27 * s, 9 * s); g.bezierCurveTo(28 * s, -11 * s, 14 * s, -14 * s, 2.5 * s, -17 * s); g.closePath(); }];
    g.lineJoin = 'round'; g.strokeStyle = FILO; g.lineWidth = 13 * s; for (const f of F) { f(); g.stroke(); } g.fillStyle = '#fff'; for (const f of F) { f(); g.fill(); }
  }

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
  // LA PLACA del dato: el material arriba y, cuando la voz lo dice, el número debajo (la placa crece hacia abajo). x: centro · y: borde de arriba
  function placa(x, y, mat, n, col, kn, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 150, pm = px * 0.60; if (a <= 0.005) return null; const k = eO(kn), w1 = ancho(mat, pm * 1.35) + px * 0.75, w2 = Math.max(w1, anchoN(n, 'm/s', px) + px * 0.62), H1 = pm * 1.75, H2 = pm * 0.98 + px * 1.06, w = mx(w1, w2, k), H = mx(H1, H2, k), pk = mx(pm * 1.35, pm, k), e = o.e ?? 1; reg(o.n || mat, x, y + H / 2, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y + H / 2, e, a, () => { rr(-w / 2 - 6, -H / 2 - 6, w + 12, H + 12, 34); sombra(28, 9); g.fillStyle = FILO; g.fill(); nada(); rr(-w / 2, -H / 2, w, H, 28); g.fillStyle = relleno(col, -H / 2, H / 2); g.fill(); canto(w, H, 28);
      txt(mat, 0, -H / 2 + mx(H1 / 2 + pk * 0.352, pm * 0.95, k), pk, NEGRO); const kq = cl((kn - 0.15) / 0.7); if (kq > 0) pinta(0, H / 2 - px * 0.52, mx(0.6, 1, bk(kq, 1.6)), sm(0, 0.3, kq), () => numero(n, 'm/s', 0, px * 0.352, px, NEGRO)); });
    return { w, H };
  }
  // EL SELLO «cae en el examen»: cae sobre la esquina de la placa como un tampón
  function sello(x, y, t, t0, a, gira = -0.07, de = [0, -120]) {                                       // de: por dónde cae (que no pase por encima de otro dato)
    const s = 'CAE EN EL EXAMEN', px = 50, w = ancho(s, px) + 44, H = 68, k = pr(t, t0, 0.18), c = 1 - k * k; if (k <= 0 || a <= 0.005) return; reg('sello', x, y, w, H);
    pinta(x + de[0] * c, y + de[1] * c, mx(1, 1.42, c) * (1 + toque(t, t0 + 0.18, 0.06)), a * sm(0, 0.45, k), () => { rr(-w / 2, -H / 2, w, H, 12); sombra(14, 5); g.fillStyle = '#FFF7EA'; g.fill(); nada(); rr(-w / 2 + 5, -H / 2 + 5, w - 10, H - 10, 8); g.strokeStyle = '#D8231B'; g.lineWidth = 4; g.stroke(); txt(s, 0, px * 0.352, px, '#D8231B'); }, gira);
  }
  const flecha = (x, y, ang, l, col) => pinta(x, y, 1, 1, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(-l, -l * 0.62); g.lineTo(-l, l * 0.62); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = CASCO; g.lineWidth = 9; g.stroke(); g.fillStyle = col; g.fill(); }, ang);

  // ---------------------------------------------------------------- 1 · no lo sabe: silba tan tranquilo
  function noLoSabe(t) {
    const fin = T.end - 0.30, otra = t > fin, a = otra ? sm(fin, fin + 0.06, t) : 1 - sm(T.explotado + 0.16, T.explotado + 0.32, t), b = a > 0.005 && ancla('boca', t); if (!b) return;
    const m = ppm('boca', t), px = cl(0.135 * m, 92, 118), w = ancho('NO LO SABE', px) + px * 0.8, x = cl(b.x - 8, 48 + w / 2, 700), y = b.y + 0.72 * m;
    capsula(x, y, 'NO LO SABE', { a, px, col: ROJO, e: (otra ? golpe(t, fin, 0.24) : 1) * (1 + toque(t, T.bombero, 0.06) + toque(t, T.ya, 0.09)), pico: { x: b.x, y: b.y + 0.52 * m, base: px * 0.3 } });                                      // por debajo del cinturón: se le ven el equipo, la máscara y el pulgar metido en la correa
  }
  // las notas del silbido: salen de la boca hacia un lado (sin pasarle por la cara) y suben. El vídeo enlaza: las del final siguen volando al empezar
  function notas(t) {
    const VIDA = 1.02, q = ancla('boca', t); if (!q) return; const m = ppm('boca', t), s = cl(m / 866, 0.64, 1.6);
    S.notas.forEach(([t0, d, n], i) => {
      let e = t - t0; if (e < 0) e += T.end; if (e < 0 || e > VIDA) return;
      const u = e / VIDA, corta = t0 < TB.bum ? 1 - sm(TB.bum, TB.bum + 0.14, t) : t0 < TB.fin2 ? 1 - sm(TB.noto2 + 0.02, TB.noto2 + 0.20, t) : 1, tono = (n - 92) / 6;
      const x = q.x - s * (92 + 126 * eO(u * 2.1) + (i % 2 ? 24 : -20) * sm(0.15, 0.5, u)), y = q.y + s * (14 - 352 * Math.pow(u, 1.25) - 12 * tono * u), k = Math.min(s, 1.15) * (d > 0.3 ? 1.0 : 0.80) * mx(0.3, 1, bk(cl(u / 0.22))) * (1 - 0.8 * sm(0.74, 1, u)) * sm(424, 484, y - 40) * mx(0.4, 1, corta), a = sm(0, 0.04, u) * (1 - sm(0.93, 1, u)) * corta;   // se van encogiéndose, no transparentándose
     
      if (h.notas) reg('nota ' + i, x, y, 70 * k, 100 * k);
      pinta(Math.max(x, 44 + 46 * k), y, 1, a, () => { sombra(10, 4, 'rgba(0,0,0,0.35)'); nota(k, i % 3 === 1); nada(); }, 0.16 * Math.sin(u * 5 + i * 1.7));
    });
  }
  // el cronómetro pequeño, pegado a la explosión: al pie mientras él ocupa la izquierda y, cuando el dron se aparta, a su lado
  function cronoChico(t) {
    const otra = t > T.end - 0.2, c = S.crono(t), v = otra ? 0 : c.v, a = otra ? sm(T.end - 0.2, T.end - 0.12, t) : t < TB.fin1 ? c.a : 0, q = a > 0.005 && ancla('deposito', t); if (!q) return;
    const k = otra ? 0 : sm(T.explotado - 0.22, T.explotado + 0.42, t), px = mx(74, 86, k), x = Math.max(178, q.x + mx(mx(-116, -76, sm(0.4, T.explotado - 0.4, t)), -434, k)), y = q.y + mx(118, -38, k) - 46 * Math.sin(Math.PI * k);   // cabe justo entre las dos cabezas; en cuanto el dron se aparta, sube al costado de la bola
    capsula(x, y, '', { n: 'crono', a, px, col: BLANCO, num: [es1(v), 's'], ic: p => { g.translate(0, p * 0.08); reloj(p * 0.40, v, v >= 6 ? ROJO : ORO); }, icw: 1.05, e: (otra ? golpe(t, T.end - 0.2, 0.18) : 1) * (1 + toque(t, TB.bum, 0.2)) });
  }
  // ---------------------------------------------------------------- 2 · EL SONIDO, montado en el frente que se acerca
  function elSonido(t) {
    const t0 = T.sonido - 0.02, t1 = TB.bum - 0.15, a = win(t, t0, t1, 0.06, 0.07), q = a > 0.005 && ancla('frenteD', t); if (!q) return;
    const k = Math.pow(pr(t, t0, t1 - t0), 1.6), px = mx(74, 118, k), s = 'EL SONIDO', w = ancho(s, px) + px * 1.95, H = px * 1.36, x1 = mx(1036, 936, sm(0.45, 0.8, k)), x = Math.min(q.x, x1 - w / 2), y = blando(q.y - 0.36 * px - H / 2, 936, 34);
    capsula(x, y, s, { a, px, col: AZUL, lleno: true, icw: 1.15, ic: p => ondas(p / 74, t, NEGRO), e: golpe(t, t0) * (1 + toque(t, T.viene, 0.06)), pico: { x: Math.min(q.x, x1 - 40), y: y + H / 2 + 0.36 * px, base: px * 0.26 } });
  }
  // ---------------------------------------------------------------- ¡BUM!
  function bum(t) {
    const t0 = TB.bum, u = t - t0; if (u < 0 || u > 0.58) return; const a = 1 - sm(0.44, 0.57, u), A = Math.exp(-u * 7), px = 408, s = '¡BUM!', x = 500 + 26 * A * Math.sin(u * 95), y = 850 + 20 * A * Math.sin(u * 121 + 1), e = u < 0.07 ? mx(1.55, 0.94, u / 0.07) : mx(0.94, 1, eO((u - 0.07) / 0.12)) + 0.05 * sm(0.3, 0.58, u); reg('¡BUM!', x, y, ancho(s, px), px * 0.7);
    pinta(x, y, e, a, () => { const b = px * 0.35; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; for (let i = 7; i > 0; i--) { g.strokeStyle = '#7d1408'; g.lineWidth = 22; g.strokeText(s, 0, b + i * 4); } sombra(30, 12, 'rgba(0,0,0,0.6)'); g.strokeStyle = NEGRO; g.lineWidth = 46; g.strokeText(s, 0, b + 8); nada(); for (let i = 7; i > 0; i--) { g.fillStyle = g.strokeStyle = i > 5 ? '#8f1a0a' : '#c42a10'; g.lineWidth = 12; g.strokeText(s, 0, b + i * 3); g.fillText(s, 0, b + i * 3); }
      g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeText(s, 0, b); g.fillStyle = grad(-b, b, '#FFE45C', '#FFB21E', '#FF5A1C'); g.fillText(s, 0, b); }, -0.045 + 0.05 * A * Math.sin(u * 80));
  }
  // ---------------------------------------------------------------- 3 · las seis marcas (una pastilla por segundo), la flecha de 340 m y la placa del aire
  function marcas(t) {
    const M = S.marcas(t); if (M > 0.9) for (let i = 1; i <= 6; i++) { const k = cl((M - i + 0.6) / 0.6), q = k > 0 && ancla('marca' + i, t); if (!q) continue; const L = i % 2 ? 1 : -1, px = [0, 54, 60, 68, 76, 84, 84][i], w = anchoN(i + '', 's', px) + px * 0.8, y = Math.min(q.y, 1606), d = [0, 26, 34, 44, 58, 70, 70][i];
      if (y > 1700 || y < 440) continue; const e = bk(k, 2.4); pinta(q.x, q.y, e, k, () => { g.beginPath(); g.ellipse(0, 0, 10 + i, (10 + i) * 0.7, 0, 0, 7); g.fillStyle = AZUL; g.strokeStyle = FILO; g.lineWidth = 6; g.stroke(); g.fill(); });
      capsula(q.x + L * (d + w / 2), y, '', { n: i + ' s', a: k, px, col: AZUL, num: [i + '', 's'], e, pico: { x: q.x + L * (d - 18), y: q.y > y + 30 ? y + 20 : q.y, lado: 'x', base: px * 0.2 } }); }
  }
  function aire(t) {
    const t0 = T.aire - 0.03, t1 = TB.reb1 + 0.10, a = win(t, t0, t1), kn = pr(t, T.n340 - 0.02, 0.26); if (a <= 0.005) return; const px = 130, w = anchoN('340', 'm/s', px) + px * 0.62, x = 44 + w / 2, y = 1284;
    const A = ancla('marca5', t), B = ancla('marca6', t), f = win(t, T.n340, t1 - 0.04); if (A && B && f > 0.005) { const k = eO(pr(t, T.n340, 0.35)), y1 = Math.min(B.y - 44, 1640), xb = mx(A.x, B.x, (y1 - A.y) / (B.y - A.y)), a0 = { x: A.x - 1, y: A.y + 34 }, m = { x: (a0.x + xb) / 2, y: (a0.y + y1) / 2 }, p = { x: mx(m.x, a0.x, k), y: mx(m.y, a0.y, k) }, q = { x: mx(m.x, xb, k), y: mx(m.y, y1, k) }, an = Math.atan2(q.y - p.y, q.x - p.x);
      g.save(); g.globalAlpha *= f; trazo('#fff', 9, () => { g.moveTo(p.x + 26 * Math.cos(an), p.y + 26 * Math.sin(an)); g.lineTo(q.x - 26 * Math.cos(an), q.y - 26 * Math.sin(an)); }); flecha(p.x, p.y, an + Math.PI, 40, '#fff'); flecha(q.x, q.y, an, 40, '#fff'); g.restore(); const pw = anchoN('340', 'm', 124) + 124 * 0.8; capsula(m.x + 40 + pw / 2, m.y, '', { n: '340 m', a: f, px: 124, num: ['340', 'm'], col: BLANCO, e: golpe(t, T.n340 + 0.05) * (1 + toque(t, T.metros, 0.07)), pico: { x: m.x + 12, y: m.y, lado: 'x', base: 22 } }); }
    placa(x, y, 'AIRE', '340', AZUL, kn, { a, px, e: golpe(t, t0) * (1 + toque(t, T.segundo, 0.05)) }); sello(x + 14, y - 34, t, T.n340 + 0.42, a);
  }
  // ---------------------------------------------------------------- el tiempo va hacia atrás
  function rebobina(t) {
    const v = S.rebobina(t), fin = t > TB.casa - 0.01; let a = sm(0, 0.40, v); if (fin) a *= sm(TB.casa + 0.48, TB.casa + 0.60, t); if (a <= 0.005) return; const y = 560, x0 = 184, e = 0.72, d = (t * 3.2) % 1; reg('◀◀', x0, y, 420 * e, 250 * e);                                 // arriba a la izquierda, como en un reproductor: ahí no hay nadie ni otro rótulo
    g.save(); g.globalAlpha *= a; g.translate(x0 + (13 - 26 * d) * e, y); g.scale(e, e); g.lineJoin = 'round'; g.beginPath(); for (const x of [-196, 8]) { const X = x + 184; g.moveTo(X, 0); g.arcTo(X, 124, x, 0, 20); g.arcTo(x - 8, 0, X, -124, 20); g.arcTo(X, -124, X, 0, 20); g.closePath(); } sombra(22, 6, 'rgba(0,0,0,0.5)'); g.strokeStyle = NEGRO; g.lineWidth = 30; g.stroke(); nada(); g.fillStyle = '#fff'; g.fill(); g.restore();
    const R = [[TB.reb1, TB.fin1, 6], [TB.reb2, TB.fin2, 0.4], [TB.reb3, TB.fin3, 0.4]].find(([p, q]) => t >= p && t < q); if (R && !fin) { const n = R[2] * (1 - e3(cl((t - R[0]) / (R[1] - R[0] - 0.03)))), px = 95; capsula(48 + (anchoN('0,0', 's', px) + px * 1.95) / 2, y + 166, '', { n: 'crono atrás', a, px, col: BLANCO, num: [es1(n), 's'], fijo: '0,0', ic: p => { g.translate(0, p * 0.08); reloj(p * 0.40, n, ORO); }, icw: 1.1 }); }      // el tiempo, a la vista: de 6,0 a 0,0
  }
  // ---------------------------------------------------------------- 4 · su mano lo notó: 0,4 s
  function mano(t) {
    const t0 = TB.flash2, t1 = TB.reb2 - 0.02, q = t > t0 && t < t1 && ancla('mano', t); if (!q) return; const m = ppm('mano', t), r = cl(0.125 * m, 90, 150), k = eO(pr(t, T.mano - 0.04, 0.30)), a = win(t, T.mano - 0.04, t1, 0.08, 0.16), v = Math.min(t - t0, TB.noto2 - TB.flash2), ya = t >= TB.noto2;
    if (a > 0.005) { const R = r * mx(3.6, 1, k) * (1 + toque(t, TB.noto2, 0.22)); g.save(); g.globalAlpha *= a; trazo(NARANJA, 13, () => g.arc(q.x, q.y, R, 0, 7), 9); for (let i = 0; i < 2; i++) { const u = (t - TB.noto2 - 0.13 * i) / 0.5; if (u > 0 && u < 1) { g.save(); g.globalAlpha *= 1 - u; trazo(NARANJA, 9, () => g.arc(q.x, q.y, r * mx(1, 1.9, eO(u)), 0, 7)); g.restore(); } } g.restore(); }
    const px = 120, w = anchoN('0,0', 's', px) + px * 1.95, x = Math.max(50 + w / 2, q.x - r - 44 - w / 2), y = Math.min(q.y + 74, 1572);
    capsula(x, y, '', { n: '0,4 s', a: win(t, t0, t1, 0.06, 0.12), px, col: ya ? NARANJA : BLANCO, num: [es1(ya ? 0.4 : v), 's'], ic: p => { g.translate(0, p * 0.08); reloj(p * 0.40, v * 1.0, ya ? NARANJA : ORO); }, icw: 1.1, e: golpe(t, t0, 0.24) * (1 + toque(t, TB.noto2, 0.2) + toque(t, T.noto, 0.07)), pico: k > 0.6 ? { x: Math.max(q.x - r * 0.98 - 8, x + w / 2 + 6), y: Math.min(y + 40, q.y + r * 0.2), lado: 'x', base: 24 } : null });
  }
  // ---------------------------------------------------------------- 5 · ACERO, y el aire, que apenas ha salido
  const X5 = 684, XC = 822, YC = 1296;                                                                // la placa grande del acero, y su sitio pequeño encima del vidrio
  function acero(t) {
    const t0 = T.acero - 0.03, t1 = T.vidrio, m = sm(t1 - 0.30, t1 - 0.02, t), a = sm(t0, t0 + 0.07, t) * (1 - sm(0.72, 1, m)), kn = pr(t, T.n5000 - 0.02, 0.24), y = 1424;                                       // aguanta todo el rebobinado; al nombrar el vidrio se encoge y pasa a ser la placa pequeña de arriba
    placa(mx(X5, XC, m), mx(y, YC - 114, m), 'ACERO', '5.000', NARANJA, kn, { a, px: 138, e: mx(1, 0.47, m) * golpe(t, t0) * (1 + toque(t, TB.llega3, 0.07)) }); sello(X5 - 40, y - 34, t, T.n5000 + 0.30, 1 - sm(t1 - 0.44, t1 - 0.32, t));
    // el aire, mientras tanto: su frente, en azul sobre el suelo, y el rótulo al otro lado de la tubería (para que no parezca el nombre de la explosión)
    const u0 = TB.flash3 + 0.24, b = win(t, u0, TB.reb3 + 0.03); if (b > 0.005) { const c = P('deposito', t).clone(), R = S.frente(t), y0 = h.SIT ? h.SIT.LLANO : -38, en2 = u => { const v = c.clone(); v.x -= R * Math.cos(u); v.y = y0; v.z += R * Math.sin(u); return en(v); }, L = Array.from({ length: 31 }, (_, i) => en2(mx(-1.62, 1.62, i / 30))).filter(Boolean);
      if (L.length > 20) { g.save(); g.globalAlpha *= b * sm(12, 40, R); trazo(AZUL, 9, () => L.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))), 8); g.restore();
        const q = L[0], px = 84, w = ancho('POR EL AIRE', px) + px * 1.85; capsula(Math.max(48 + w / 2, q.x - 46 - w / 2), q.y + 58, 'POR EL AIRE', { n: 'AIRE chico', a: b, px, col: AZUL, icw: 1.1, ic: p => ondas(p / 78, t, AZUL), e: golpe(t, u0) * (1 + toque(t, TB.llega3, 0.05)), pico: { x: q.x - 6, y: q.y + 4, lado: 'x', base: px * 0.22 } }); } }
  }
  // ---------------------------------------------------------------- 6 · VIDRIO, con el acero encima para comparar
  function vidrio(t) {
    const t0 = T.vidrio - 0.03, t1 = TB.cae + 0.02, a = win(t, t0, t1), kn = pr(t, T.n4800 - 0.02, 0.26); if (a <= 0.005) return; const y = 1456, e = golpe(t, t0);
    placa(704, y, 'VIDRIO', '4.800', VERDE, kn, { a, px: 122, e: e * (1 + toque(t, TB.llega4, 0.07)) }); chica(t, XC, YC, sm(t0 - 0.06, t0 + 0.02, t) * (1 - sm(t1 - 0.12, t1, t))); sello(664, 1418, t, T.n4800 + 0.44, a, -0.035, [-250, -30]);
  }
  function chica(t, x, y, a) { const px = 66, n = '5.000', wm = ancho('ACERO', 50), w = Math.max(wm, anchoN(n, 'm/s', px)) + 46, H = 126; if (a <= 0.005) return; reg('ACERO chico', x, y, w, H); pinta(x, y, 1 + toque(t, T.n4800 + 0.22, 0.12), a, () => { rr(-w / 2 - 5, -H / 2 - 5, w + 10, H + 10, 25); sombra(18, 6); g.fillStyle = FILO; g.fill(); nada(); rr(-w / 2, -H / 2, w, H, 20); g.fillStyle = relleno(NARANJA, -H / 2, H / 2); g.fill(); canto(w, H, 20, 4); txt('ACERO', 0, -H / 2 + 48, 50, NEGRO); numero(n, 'm/s', 0, H / 2 - 18, px, NEGRO); }); }
  // ---------------------------------------------------------------- 7 · el vacío
  function vacio(t) {
    const t1 = TB.vuelve + 0.06, t0 = T.vacio - 0.02, a = win(t, t0, t1), f = a > 0.005 && ancla('cuerpo', t); if (!f) return;
    capsula(500, 1424, 'VACÍO', { a, px: 158, col: VIOLETA, alto: 1.16, r: 34, e: golpe(t, t0) }); const u0 = T.no7 - 0.03;
    capsula(500, 1597, 'NO SE TRANSMITE', { a: win(t, u0, t1), px: 100, alto: 1.2, r: 30, col: VIOLETA, icw: 1.0, ic: p => altavoz(p / 78, eO(pr(t, u0 + 0.14, 0.2))), e: golpe(t, u0) * (1 + toque(t, T.transmite, 0.05)) });
  }
  // ---------------------------------------------------------------- 8 · del fogonazo al ¡bum!: seis segundos. Y la pregunta
  function pregunta(t) {
    const c = S.crono(t); if (t < T.del8 || t > T.marca) return; const t1 = TB.opciones - 0.10, fin = TB.marca + 0.02, d = ancla('deposito', t), q = ancla('cabeza', t); if (!d || !q) return;
    const s0 = sm(TB.opciones - 0.26, TB.opciones + 0.08, t), xl = 520, ya = 688, yb = cl(q.y - 96, 1040, 1180), a1 = win(t, T.fogonazo - 0.03, t1), a2 = win(t, T.bum8 - 0.03, t1), kv = c.v / 6;
    if (a1 > 0.005) { g.save(); g.globalAlpha *= a1; trazo('#fff', 6, () => { g.moveTo(xl, ya); g.lineTo(xl, mx(ya, yb, sm(0, 0.06, kv))); }); trazo(ROJO, 10, () => { g.moveTo(xl, ya); g.lineTo(xl, mx(ya, yb, kv)); }, 6); g.restore(); }
    capsula(xl, ya, 'FOGONAZO', { a: a1, px: 88, col: ORO, lleno: true, e: golpe(t, T.fogonazo - 0.03) }); capsula(xl, yb, '¡BUM!', { a: a2, px: 104, col: ROJO, lleno: true, e: golpe(t, T.bum8 - 0.03) });
    // el cronómetro: grande en medio; al salir las respuestas, a la izquierda de la explosión
    const listo = c.v >= 6, px = mx(166, 124, s0), a = c.a * (1 - sm(fin - 0.14, fin, t)), n = listo ? '6' : es1(c.v), w = anchoN('0,0', 's', px), x = mx(xl, 238, s0), y = mx(mx(ya, yb, 0.5), 540, s0), kl = listo ? eO(pr(t, TB.bum5, 0.18)) : 0;
    capsula(x, y, '', { n: 'crono grande', a, px, col: listo ? ROJO : BLANCO, alto: 1.22, num: [n, 's'], fijo: listo && kl >= 1 ? '6' : kl > 0 ? '6' : '0,0', icw: 1.08, ic: p => { g.translate(0, p * 0.07); reloj(p * 0.38, c.v, listo ? ROJO : ORO); }, e: golpe(t, TB.flash5 - 0.2, 0.26) * (1 + toque(t, TB.bum5, 0.12) + toque(t, T.seis, 0.08)) });
    // la incógnita, dibujada: de la explosión a ellos, ¿cuánto hay?
    const tm = TB.opciones + 0.22, am = win(t, tm, fin, 0.08, 0.14); if (am > 0.005) { const X = 888, y1 = Math.max(d.y + 24, 628), y2 = Math.min(q.y + 96, 1436), k = eO(pr(t, tm, 0.60)), yk = mx(y1, y2, k), o2 = ancla('amiga', t) || q;
      g.save(); g.globalAlpha *= am; g.setLineDash([16, 15]); trazo('#fff', 6, () => { g.moveTo(Math.min(X - 60, d.x + 74), y1); g.lineTo(X + 26, y1); }, 6); if (k > 0.96) { g.globalAlpha *= sm(0.96, 1, k); trazo('#fff', 6, () => { g.moveTo(Math.min(X - 60, o2.x + 84), y2); g.lineTo(X + 26, y2); }, 6); g.globalAlpha = am; } g.setLineDash([]);
      trazo('#fff', 10, () => { g.moveTo(X, y1 + 30); g.lineTo(X, Math.max(y1 + 31, yk - 30)); }); flecha(X, y1 + 4, -Math.PI / 2, 42, '#fff'); flecha(X, yk - 4, Math.PI / 2, 42, '#fff'); g.restore();
      const tb = T.distancia - 0.16; capsula(X, mx(y1, y2, 0.5), '?', { n: 'incógnita', a: win(t, tb, fin, 0.06, 0.14), px: 112, col: ORO, lleno: true, alto: 1.12, aire: 0.52, e: golpe(t, tb, 0.36, 0.3) * (1 + 0.05 * Math.sin((t - tb) * 5.2)) }); }
    // A, B o C: salen de una en una mientras se pregunta y, al nombrarlas, se enciende la fila entera
    const w3 = 620, H = 138, cx = 474; [['A', '600 M', T.a8], ['B', '2 KM', T.b8], ['C', '6 KM', T.c8]].forEach(([L, s, tv], i, F) => { const u0 = T.distancia + 0.12 + 0.26 * i, b = win(t, u0, fin, 0.07, 0.14); if (b <= 0.005) return; const cy = 818 + H / 2 + i * (H + 22), sig = i < 2 ? F[i + 1][2] : T.comenta + 0.10, k = sm(tv - 0.04, tv + 0.04, t) * (1 - sm(sig - 0.08, sig + 0.02, t)); reg('opción ' + L, cx, cy, w3, H);
      pinta(cx, cy, golpe(t, u0, 0.32, 0.5) * (1 + 0.035 * k + toque(t, tv - 0.02, 0.06, 0.12)), b, () => { rr(-w3 / 2 - 6, -H / 2 - 6, w3 + 12, H + 12, 34); sombra(22, 8, 'rgba(0,0,0,0.55)'); g.fillStyle = FILO; g.fill(); nada(); rr(-w3 / 2, -H / 2, w3, H, 28); g.fillStyle = relleno(BLANCO, -H / 2, H / 2); g.fill(); const a0 = g.globalAlpha; g.save(); g.clip(); if (k > 0) { g.globalAlpha = a0 * k; g.fillStyle = relleno(ORO, -H / 2, H / 2); g.fillRect(-w3 / 2, -H / 2, w3, H); g.globalAlpha = a0; }
        g.fillStyle = relleno(ORO, -H / 2, H / 2); g.fillRect(-w3 / 2, -H / 2, 166, H); if (k > 0) { g.globalAlpha = a0 * k; g.fillStyle = NEGRO; g.fillRect(-w3 / 2, -H / 2, 166, H); g.globalAlpha = a0; } g.fillStyle = FILO; g.fillRect(-w3 / 2 + 166, -H / 2, 6, H); g.restore(); txt(L, -w3 / 2 + 84, 49, 140, k > 0.5 ? ORO : NEGRO); txt(s, 86, 49, 140, NEGRO); }); });
    const tq = T.distancia - 0.16, tc = T.comenta - 0.03, gi = pr(t, tc - 0.08, 0.08); capsula(cx, 724, '¿A QUÉ DISTANCIA?', { a: win(t, tq, tc + 0.02, 0.07, 0.08), px: 94, col: BLANCO, alto: 1.26, e: golpe(t, tq) * (1 - 0.3 * gi) });
    capsula(cx, 718, 'COMENTA', { a: win(t, tc, fin, 0.05, 0.14), px: 130, col: AZUL, lleno: true, alto: 1.2, icw: 1.2, ic: p => { g.translate(0, p * 0.02); globo(p / 74, NEGRO, AZUL); }, e: golpe(t, tc, 0.3, 0.4) * (1 + toque(t, T.comenta + 0.42, 0.07)) });
  }
  // ---------------------------------------------------------------- 10 · ¡mándaselo!: el avión SALE del móvil de él (le da con el pulgar) y trae el rótulo, debajo de los teléfonos; ahí se queda (nunca cruza por las caras) y, con «contigo», el avión se va volando
  function manda(t) {
    const t0 = T.mandaselo - 0.02, t1 = TB.fin5 + 0.6, a = win(t, t0, t1, 0.06, 0.16); if (a <= 0.005) return; const px = 142, s = '¡MÁNDASELO!', y = 1548, x = 430, tel = ancla('movil', t) || { x: 500, y: 1290 };
    const v = e3(pr(t, t0 + 0.05, 0.5)), des = pr(t, T.contigo + 0.02, t1 - T.contigo - 0.02), ax = mx(tel.x, 868, eO(v)) + 10 * v * Math.sin((t - t0) * 7) + 60 * des - 40 * Math.sin(Math.PI * des), ay = mx(tel.y, y - 8, v * v) - 60 * Math.sin(Math.PI * v) + 9 * v * Math.sin((t - t0) * 5) - 1150 * des ** 2.2, gi = mx(-0.25, -0.32, v) + 0.9 * Math.sin(Math.PI * v) * (v - 0.35) - 1.05 * sm(0, 0.45, des) + 0.05 * Math.sin((t - t0) * 6);
    capsula(x, y, s, { n: 'mándaselo', a, px, col: ORO, lleno: true, alto: 1.22, aire: 0.7, e: golpe(t, t0) * (1 + toque(t, T.contigo, 0.07)) }); if (v > 0.02) { reg('avión', ax, ay, 140, 130); pinta(ax, ay, 1.45 * sm(0, 0.3, v) * (1 - 0.55 * des), a, () => avion(1), gi); }
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    noLoSabe(t); notas(t); cronoChico(t); elSonido(t); marcas(t); aire(t); bum(t); mano(t); acero(t); vidrio(t); vacio(t); pregunta(t); rebobina(t); manda(t); g.restore();
  }
  return { dibujar };
}
