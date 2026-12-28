// RÓTULOS de «¡No te bajes, bombero!» (fin de año), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920. (Las piezas vienen de bomberados_colchon.)
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, SIT, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 238–330: nada entre 250 y 420 (salvo la pregunta, que hace de subtítulo). Nada por debajo de 1650 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado: ROJO = lo que falta y el fallo · VERDE = lo conseguido · ORO = lo ya subido (y la placa del ascensor) · NARANJA = la marca. La oferta (frase 10) es 3D (lona.js): aquí, solo los ✔ que salen del móvil del compañero de la cuerda.
// Función pura de t; ni un segundo a mano. h.registro = [] (lo pone revisar_rotulos.mjs) recoge la caja de cada rótulo.
import { cl, mx, sm, pr, e3, eO, bk } from './estado.js';
export const ROJO = '#FF4B3E', ORO = '#FFC83D', BLANCO = '#F6F8FA', NEGRO = '#0a0c10', NARANJA = '#FF8A1E', VERDE = '#22E07A';
const FONDO = 'rgba(8,10,14,0.90)', CASCO = 'rgba(8,10,14,0.66)', FILO = 'rgba(8,10,14,0.94)';

export function makeRotulos(h) {
  const { g, rr, proj, T, S, P } = h, TB = S.TB;
  // ---------------------------------------------------------------- ayudas
  const win = (t, t0, t1, a = 0.07, b = 0.12) => sm(t0, t0 + a, t) * (1 - sm(t1 - b, t1, t));
  const golpe = (t, t0, d = 0.34, s0 = 0.45) => mx(s0, 1, bk(pr(t, t0, d), 2.1));                 // entra creciendo y se pasa un poco
  const toque = (t, t0, k = 0.14, d = 0.15) => (t < t0 || t > t0 + 4 * d ? 0 : k * Math.sin(Math.PI * (t - t0) / (2 * d)) * Math.exp(-(t - t0) * 5));       // un bote corto, y vuelve a su sitio
  const en = v => { if (!v) return null; const p = proj(v); return p && p.ok && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 9000 && Math.abs(p.y) < 9000 ? p : null; };
  const ancla = (n, t) => { try { return en(P(n, t)); } catch (e) { return null; } };
  const ppm = (n, t) => { const v = P(n, t); return v ? 960 / (Math.tan(h.cam.fov * Math.PI / 360) * Math.max(0.1, h.cam.position.distanceTo(v))) : 100; };                 // px por metro donde está esa cosa
  const reg = (n, x, y, w, alto, libre) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2, libre }); };      // libre: hace de subtítulo (esa frase no lleva), así que puede estar en su sitio
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const txt = (s, x, y, px, col, al = 'center', fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [NARANJA]: ['#FFB057', '#FF8A1E', '#F2700A'], [VERDE]: ['#74F5AE', '#22E07A', '#12C465'], [ROJO]: ['#FF7467', '#FF4B3E', '#E93227'], [ORO]: ['#FFE07A', '#FFC83D', '#F3A528'], [BLANCO]: ['#FFFFFF', '#F6F8FA', '#DFE6EC'] };
  const relleno = (col, y0, y1) => (TINTA[col] ? grad(y0, y1, ...TINTA[col]) : col);
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { const k = g.getTransform().a || 1; g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const canto = (w, alto, r, m = 5) => { rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = grad(-alto / 2, alto * 0.1, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'); g.lineWidth = 3; g.stroke(); };
  const pinta = (x, y, e, a, f, gira = 0) => { if (a <= 0.005 || e <= 0.01) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); if (gira) g.rotate(gira); g.scale(e, e); f(); g.restore(); };
  const menor = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); };                  // el menor de los dos, sin esquina: el rótulo frena en vez de pararse en seco


  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const aspa = (r, k) => { g.lineCap = 'round'; g.strokeStyle = ROJO; g.lineWidth = r * 0.5; const a = cl(k * 2), b = cl(k * 2 - 1); if (a > 0) { g.beginPath(); g.moveTo(-r, -r); g.lineTo(-r + 2 * r * a, -r + 2 * r * a); g.stroke(); } if (b > 0) { g.beginPath(); g.moveTo(r, -r); g.lineTo(r - 2 * r * b, -r + 2 * r * b); g.stroke(); } };
  const visto = (r, k, col = VERDE) => { if (k <= 0) return; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.52; const a = cl(k * 2.6), b = cl(k * 1.625 - 0.625); g.beginPath(); g.moveTo(-r, r * 0.05); g.lineTo(-r + 0.68 * r * a, r * 0.05 + 0.72 * r * a); if (b > 0) g.lineTo(-0.32 * r + 1.34 * r * b, 0.77 * r - 1.52 * r * b); g.stroke(); };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -43, -46, 43])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -43, -46, -11, 16, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, 16, 0, -46, 11, -46, 43])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([16, 0, -46, -11, -46, 11])); g.fillStyle = NARANJA; g.fill(); };

  // ---------------------------------------------------------------- las piezas
  // una cápsula: negra con borde de color, o llena. o: { px, col, lleno, e, a, ic(px), icw (en px de letra), n, pico: {x, y} (un pico hacia ese punto), gira, tinta }   (\n: dos líneas)
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 80, col = o.col || BLANCO, ic = o.ic ? (o.icw ?? 1.05) * px : 0; if (a <= 0.005) return;
    const L = s.split('\n'), wt = Math.max(...L.map(q => ancho(q, px))), w = wt + ic + (o.aire ?? 0.8) * px, lin = o.lin ?? 0.92, H = px * ((o.alto ?? 1.36) + lin * (L.length - 1)), r = o.r ?? H * 0.36, e = o.e ?? 1; reg(o.n || s.replace(/\n/g, ' '), x, y, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y, e, a, () => {
      const caja = () => rr(-w / 2, -H / 2, w, H, r), pico = () => { const q = o.pico; g.beginPath(); { const lado = q.lado || 'y', dx = q.x - x, dy = q.y - y, b = q.base ?? px * 0.24; if (lado === 'y') { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - s1 * b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + s1 * b, s1 * (H / 2 - 4)); } else { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r, H / 2 - r); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } g.closePath(); } };
      const bw = Math.max(5, px * 0.075); g.lineJoin = 'round'; g.strokeStyle = o.lleno ? FILO : col; g.lineWidth = bw * 2; sombra(); caja(); g.stroke(); nada(); if (o.pico) { pico(); g.stroke(); } caja(); g.fillStyle = o.lleno ? relleno(col, -H / 2, H / 2) : '#0b0d12'; g.fill(); if (o.lleno) canto(w, H, r); if (o.pico) { pico(); g.fill(); }
      const cx = o.izq ? -ic / 2 : ic / 2; if (o.ic) { g.save(); g.translate(-w / 2 + (o.aire ?? 0.8) * px * 0.42 + ic * 0.45, 0); o.ic(px); g.restore(); }
      L.forEach((q, i) => txt(q, cx, px * (0.352 + lin * (i - (L.length - 1) / 2)), px, o.tinta || (o.lleno ? NEGRO : BLANCO)));
    }, o.gira || 0);
  }
  const anchoC = (s, px, icw = 0) => Math.max(...s.split('\n').map(q => ancho(q, px))) + (0.8 + icw) * px;                 // lo que mide esa cápsula
  // letras grandes, con contorno negro y filo blanco
  const letras = (s, x, y, px, c, a, e, n, libre) => { if (a <= 0.005) return; reg(n || s, x, y, ancho(s, px) + (libre ? 0 : 40), px * 0.80, libre); pinta(x, y, e, a, () => { const z = px * 0.35; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; sombra(26, 10, 'rgba(0,0,0,0.6)'); g.strokeStyle = NEGRO; g.lineWidth = px * 0.17; g.strokeText(s, 0, z); nada(); g.strokeStyle = '#fff'; g.lineWidth = px * 0.045; g.strokeText(s, 0, z); g.fillStyle = grad(-z, z, ...TINTA[c]); g.fillText(s, 0, z); }); };
  const XD = 940;                                                                                  // tope de la derecha (los botones de Instagram)
  const mayor = (a, b, k) => -menor(-a, -b, k);
  const enP = p => en(P('num_1', 0).clone().set(...p));                                             // un punto cualquiera del mundo, en px

  // ---------------------------------------------------------------- 1 · LE FALTA 1 PISO: entera en t = 0 y en el último fotograma. La doble flecha, blanca, es una cota: del casco de él a la altura de la mano de ella. Y la gorda, roja, junto a la bota: BAJA
  function falta(t) {
    const fin = T.end - 0.30, otra = t > fin, a = otra ? sm(fin, fin + 0.06, t) : 1 - sm(T.caso - 0.10, T.caso, t); if (a <= 0.005) return;
    const e = (otra ? golpe(t, fin, 0.22) : 1), m = ancla('vetMano', 0), c = ancla('novatoCabeza', t), bt = 1 + toque(t, TB.hueco, 0.14);
    if (m && c) {
      const px = 100, s = 'LE FALTA\n1 PISO', w = anchoC(s, px), H = px * 2.22, y0 = m.y, y1 = c.y - 8, x = c.x + 6, yc = mayor(y0 - 38 - H / 2, 434 + H / 2, 10);
      if (y1 - y0 > 60) pinta(0, 0, 1, a * (otra ? sm(fin + 0.08, fin + 0.20, t) : 1), () => {
        const raya = () => { g.beginPath(); g.moveTo(m.x + 34, y0); g.lineTo(x + 44, y0); }, dob = z => { const f = 25 + z, l = 30 + z; g.beginPath(); g.moveTo(x, y0 + 12); g.lineTo(x, y1 - 10); g.lineWidth = 15 + 2 * z; g.stroke(); for (const [y, d] of [[y0 + 4 - z * 0.7, 1], [y1 + z * 0.7, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - f, y + d * l); g.lineTo(x + f, y + d * l); g.closePath(); g.fill(); } };
        g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = FILO; g.lineWidth = 15; raya(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 7; raya(); g.stroke(); g.lineCap = 'butt';
        g.strokeStyle = g.fillStyle = FILO; dob(7); g.strokeStyle = g.fillStyle = '#fff'; dob(0); });
      capsula(cl(x + 14, 620 + w / 2, 1012 - w / 2), yc, s, { a, px, alto: 1.30, r: 36, n: 'LE FALTA 1 PISO', col: ROJO, lleno: true, tinta: '#fff', e: e * bt });
    }
    const q = S.cuento(t), b = q === null ? null : enP(S.dondeNovato(t).p); if (!b) return; let o = 0; S.pasos.forEach((p, i) => { const sig = S.pasos[i + 1]; if (q >= p.t0 && (!sig || q < sig.t0)) o = eO(pr(q, p.t0, p.d * 0.8)) * (1 - sm(p.t0 + p.d, sig ? sig.t0 : p.t0 + 1, q)); });      // cada paso, un golpe hacia abajo; entre paso y paso vuelve despacio
    const x = Math.min(b.x + 176, XD - 56), y = Math.min(b.y - 34 + 74 * o, 1520), z = 1; reg('flecha abajo', x, y, 112, 172);
    pinta(x, y, z * e, a, () => { const f = () => pol([-26, -80, 26, -80, 26, 4, 50, 4, 0, 78, -50, 4, -26, 4]); g.lineJoin = 'round'; sombra(16, 6); f(); g.strokeStyle = FILO; g.lineWidth = 26; g.stroke(); nada(); f(); g.strokeStyle = '#fff'; g.lineWidth = 13; g.stroke(); f(); g.fillStyle = grad(-80, 78, ...TINTA[ROJO]); g.fill(); });
  }
  // ---------------------------------------------------------------- 2 · 2027, en el hueco de la ventana de la 2 (se mueve con la fachada y no tapa ningún letrero), mientras el dron se deja caer
  function ano(t) {
    const a = win(t, TB.ano, TB.apaga[2] - 0.10, 0.05, 0.10); if (a <= 0.005) return; const q = ancla('ventana_2', t); if (!q) return; const px = Math.min(400, 1.30 * ppm('ventana_2', t));
    letras('2027', q.x, q.y, px, NARANJA, a * (1 - sm(1690, 1760, q.y + 0.4 * px)) * sm(425, 460, q.y - 0.4 * px), golpe(t, TB.ano, 0.26, 1.5) * (1 + toque(t, T.y2 - 0.45, 0.04)));
  }
  // ---------------------------------------------------------------- 3 · PLANTA 0: el indicador de un ascensor, abajo a la derecha (el 0 del suelo y las caras quedan libres)
  function planta0(t) {
    const a = win(t, TB.planta0, T.sus, 0.05, 0.08); if (a <= 0.005) return; const w = 224, H = 282, x = XD - w / 2, y = 1420; reg('PLANTA 0', x, y, w, H);
    pinta(x, y, golpe(t, TB.planta0, 0.26, 1.35), a, () => {
      sombra(26, 10, 'rgba(0,0,0,0.6)'); rr(-w / 2, -H / 2, w, H, 26); g.fillStyle = '#0b0d12'; g.fill(); nada(); g.lineWidth = 7; g.strokeStyle = ORO; rr(-w / 2 + 3.5, -H / 2 + 3.5, w - 7, H - 7, 23); g.stroke();
      const c = grad(-H / 2, H / 2, ...TINTA[ORO]); txt('PLANTA', 0, -62, 79, c); txt('0', 22, 115, 224, c); g.beginPath(); const k = 6 * Math.sin(Math.PI * pr(t, TB.planta0 + 0.12, 0.3)); g.moveTo(-81, 22 + k); g.lineTo(-43, 22 + k); g.lineTo(-62, 55 + k); g.closePath(); g.fillStyle = c; g.fill(); });
  }
  // ---------------------------------------------------------------- 4 · + HORAS · + TEST · + SIMULACROS, a la izquierda del letrero de su piso. Al salir el ✔ (en la pared, entre las dos cosas) se apartan, pierden el «+» (ya no es lo que quiere: es lo que ya tenía) y se quedan en verde, las tres del mismo tamaño
  function objetivos(t) {
    [['HORAS', 96], ['TEST', 96], ['SIMULACROS', 82]].forEach(([s0, px0], j) => {
      const i = j + 1, q = t > TB.enciende[i] - 0.01 && t < TB.tu && ancla('num_' + i, t); if (!q) return; const v = t >= TB.check[i], s = v ? s0 : '+ ' + s0, k = eO(pr(t, TB.check[i] - 0.06, 0.22)), px = mx(px0, 78, k), m = ppm('num_' + i, t), der = q.x - m * mx(0.76, 1.36, k), z = Math.min(1, (der - 36) / anchoC(s, px)), p = px * z, y = q.y - 0.12 * m; if (z < 0.45) return;
      const a = win(t, TB.enciende[i], TB.tu, 0.05, 0.12) * sm(300, 330, y - p * 0.62) * (1 - sm(1660, 1720, y)); capsula(der - anchoC(s, p) / 2, y, s, { a, px: p, alto: 1.24, col: v ? VERDE : ORO, lleno: v, n: '+ ' + s0, e: golpe(t, TB.enciende[i]) * (1 + toque(t, TB.check[i], 0.14)) }); });
  }
  // ---------------------------------------------------------------- 5 · YA SUBIDOS: al lado de su fantasma de la 3, quieta, con el pico hacia él. Se va antes de la palmada en el casco
  function subidos(t) {
    const t0 = TB.check[3] + 0.04, f = t > t0 && t < TB.casco + 0.05 && en(P('fantasma', t)), a = f ? win(t, t0, TB.casco + 0.05, 0.05, 0.10) * sm(60, 170, f.y) : 0; if (a <= 0.005) return;      // cuando el dron baja y el fantasma se sale por arriba, se apaga con él
    const px = 96, w = anchoC('YA SUBIDOS', px), H = px * 1.24, m = ppm('fantasma', t), x = Math.min(f.x + 0.62 * m + w / 2, 1030 - w / 2), y = mayor(f.y + 0.95 * m + H / 2, 380 + H / 2, 10);
    capsula(x, y, 'YA SUBIDOS', { a, px, col: VERDE, lleno: true, alto: 1.24, e: golpe(t, t0) * (1 + toque(t, T.subidos, 0.07)), pico: { x: cl(f.x + 0.18 * m, x - w / 2 + 30, x + w / 2 - 30), y: y - H / 2 - 30, base: 24 } });
  }
  // ---------------------------------------------------------------- 6 · NO SOLO MÁS: / MEJOR
  function mejor(t) { const t1 = T.en7 - 0.06; if (t < TB.mejor || t > t1) return; const d = toque(t, T.mejor, 0.08), x = 672, q = ancla('movil', t), y = q ? mayor(menor(q.y - 0.083 * ppm('movil', t) - 130, 1112, 20), 760, 10) : 1112; letras('NO SOLO MÁS:', x, y - 146, 116, BLANCO, win(t, TB.mejor, t1, 0.05, 0.10), golpe(t, TB.mejor, 0.24, 1.3)); const u = T.prepararte; letras('MEJOR', x, y, 226, NARANJA, win(t, u, t1, 0.05, 0.10), golpe(t, u, 0.24, 1.4) * (1 + d)); }
  // ---------------------------------------------------------------- 7 · la placa del borde de abajo del móvil: SOLO · 1 CONTRA 1 · 1 CONTRA 5, girando como una tarjeta (el nombre de la función ya está en la pantalla)
  const bajoMovil = t => { const v = P('movil', t).clone(); v.y -= h.SIT.MOVIL.alto * 0.5 + 0.004; const q = en(v); return q ? { x: q.x, y: Math.min(q.y + 40, 1600) } : null; };
  const giraA = (t, t0) => Math.max(0.02, Math.sin(Math.PI / 2 * eO(pr(t, t0, 0.20)))), giraB = (t, t1) => Math.max(0.02, Math.cos(Math.PI / 2 * pr(t, t1 - 0.09, 0.09)));
  function placa(t, s, t0, t1, px, o) { if (t < t0 || t >= t1) return; const q = bajoMovil(t); if (!q) return; const sy = giraA(t, t0) * giraB(t, t1); g.save(); g.translate(0, q.y); g.scale(1, sy); capsula(q.x, 0, s, { px, alto: 92 / px, lleno: true, ...o }); g.restore(); if (h.registro && h.registro.length) { const r = h.registro[h.registro.length - 1]; r.y0 += q.y; r.y1 += q.y; } }
  function modos(t) {
    const o = { col: NARANJA, aire: 1.1 }, seis = 1 + toque(t, TB.cinco, 0.16, 0.13); placa(t, 'SOLO', TB.rotSolo, TB.rotDuelo, 86, o); placa(t, '1 CONTRA 1', TB.rotDuelo, TB.rotBatalla, 86, o); placa(t, '1 CONTRA 5', TB.rotBatalla, TB.preg, 86 * seis, o);
  }
  // ---------------------------------------------------------------- 8 · FALLAS AQUÍ ✗, pegada a la C que ha tocado · TUS FALLOS, debajo del letrero 4, en rojo mientras se dice «el piso que te falta» (completa la serie HORAS · TEST · SIMULACROS); al agarrarse, ¡SUBIDO!, en verde
  function fallas(t) {
    { const u = TB.mal - 0.04, t1 = Math.max(TB.sube + 0.12, TB.mal + 0.60), k = win(t, u, t1, 0.04, 0.06), q = k > 0.005 && ancla('opcion_C', t); if (q) { const px = 66, s = 'FALLAS\nAQUÍ', w = anchoC(s, px, 0.95), c = ancla('movil', t), x = Math.min((c ? c.x : q.x) + 0.24 * h.SIT.MOVIL.ancho * ppm('movil', t) + w / 2, XD - w / 2);      // sigue a la C hasta que se sale por abajo: nunca señala otra opción
      capsula(x, q.y, s, { a: k * (1 - sm(1520, 1570, q.y)), px, col: ROJO, lleno: true, tinta: '#fff', alto: 1.30, r: 30, icw: 0.95, ic: p => { g.beginPath(); g.arc(0, 0, p * 0.46, 0, 7); g.fillStyle = '#fff'; g.fill(); aspa(p * 0.20, eO(pr(t, TB.mal + 0.02, 0.2))); }, e: golpe(t, u, 0.24), pico: { x: x - w / 2 - 28, y: q.y, lado: 'x', base: 17 } }); } }
    const t0 = TB.sube + 0.6, t1 = TB.pancarta + 0.22, a = win(t, t0, t1, 0.05, 0.10), q = a > 0.005 && ancla('num_4', t); if (!q) return; const v = t > TB.verde4, s = v ? '¡SUBIDO!' : 'TUS FALLOS', px = 104, H = px * 1.24, w = anchoC(s, px), m = ppm('num_4', t), y0 = q.y + 0.63 * m, y = Math.min(y0 + 30 + H / 2, 1650 - H / 2);
    capsula(Math.max(q.x, 44 + w / 2), y, s, { a: a * sm(428, 470, y - H / 2), px, alto: 1.24, col: v ? VERDE : ROJO, lleno: true, tinta: v ? NEGRO : '#fff', e: 1 + toque(t, TB.verde4, 0.12), pico: { x: q.x, y: y - H / 2 - 34, base: 26 } });
  }
  // ---------------------------------------------------------------- 9 · ¿QUÉ PROPÓSITO REPITES CADA ENERO?, en letras grandes, palabra a palabra, en el sitio de los subtítulos (esta frase no los lleva) y hasta que se acaba el plano. Debajo, lo que contestan ellos dos; y COMENTA, debajo de la pancarta
  function pregunta(t) {
    const t1 = TB.fin9; if (t < T.que9 - 0.05 || t > t1) return;
    for (const [y, tope, ps] of [[292, 116, [['¿QUÉ', T.que9, BLANCO], ['PROPÓSITO', T.proposito, BLANCO], ['REPITES', T.proposito, NARANJA]]], [408, 138, [['CADA', T.repites, BLANCO], ['ENERO?', T.repites, BLANCO]]]]) {
      const todo = ps.map(q => q[0]).join(' '), px = Math.min(tope, 98000 / ancho(todo, 100)), hueco = ancho(' ', px) * 1.15, W = ps.reduce((q, [w]) => q + ancho(w, px), 0) + hueco * (ps.length - 1); let x = 540 - W / 2;
      for (const [w, u, c] of ps) { const l = ancho(w, px); letras(w, x + l / 2, y, px, c, win(t, u - 0.02, t1, 0.04, 0.10), golpe(t, u - 0.02, 0.22, 1.25), w, true); x += l + hueco; }
    }
    [['¿EL GIMNASIO?', 'novatoCabeza', TB.bocas[0], 1], ['¿EL INGLÉS?', 'vetCabeza', TB.bocas[1], -1]].forEach(([s, n, t0, d]) => { const c = win(t, t0, t1, 0.05, 0.10), q = c > 0.005 && ancla(n, t); if (!q) return; const px = 78, w = anchoC(s, px), H = px * 1.24;
      const y = mayor(q.y - 96 - H / 2, 490 + H / 2, 6); capsula(cl(q.x + (d > 0 ? 40 : -140), (d > 0 ? 566 : 44) + w / 2, (d > 0 ? 1036 : 536) - w / 2), y, s, { a: c, px, col: BLANCO, lleno: true, alto: 1.24, r: H * 0.48, e: golpe(t, t0), pico: { x: q.x + d * 10, y: Math.max(q.y - 62, y + H / 2 + 36), base: 22 } }); });
    capsula(490, 1580, 'COMENTA', { a: win(t, TB.comenta, t1, 0.05, 0.10), px: 104, col: BLANCO, lleno: true, alto: 1.2, icw: 1.2, ic: p => { g.translate(0, p * 0.02); globo(p / 74, NEGRO, BLANCO); }, e: golpe(t, TB.comenta, 0.3, 0.4) * (1 + toque(t, T.comenta + 0.22, 0.07)) });
  }
  // ---------------------------------------------------------------- 10 · la lona es 3D (lona.js). Aquí, solo los aciertos del compañero de la cuerda: de su móvil salen ✔ verdes sin parar, mientras se dice «que estudiar sea tu mayor adicción»
  const ACI = []; for (let u = T.marca + 0.62, i = 0; u < TB.suelta - 0.12; u += 0.31, i++) ACI.push([u, i]);
  function aciertos(t) {
    if (t < T.marca || t > TB.suelta + 0.5) return; const q = ancla('colgadoMovil', t); if (!q) return;
    for (const [u, i] of ACI) { const k = (t - u) / 0.75; if (k <= 0 || k >= 1) continue; const d = i % 2 ? -1 : 1, x = q.x + d * (62 + 38 * eO(k)) + 5 * Math.sin(k * 7 + i), y = q.y - 14 - 104 * eO(k);      // por los lados del casco: ni le tapan la cara ni llegan a las letras de la lona
      pinta(x, y, golpe(t, u, 0.22, 0.3), 1 - sm(0.62, 1, k), () => { sombra(14, 5); g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fillStyle = FILO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, 29, 0, 7); g.fillStyle = grad(-29, 29, ...TINTA[VERDE]); g.fill(); visto(13, 1, '#fff'); }); }
  }
  // ---------------------------------------------------------------- 11 · ¡mándaselo!: un avión de papel sale de abajo, de donde está quien mira (sin tocar la oferta), y se va con el dron hacia él; al llegarle, por encima del casco, se convierte en su etiqueta: EL QUE CADA AÑO SE BAJA. En su sitio exacto cae después LE FALTA 1 PISO
  const t2 = T.end - 0.35, LLEGA = Math.min(TB.casa + 0.41 * (T.end - TB.casa), t2 - 0.95);
  function manda(t) {
    const t0 = T.mandaselo - 0.02, t1 = LLEGA + 0.05; if (t >= t0 && t <= t1) {
      const v = eO(pr(t, t0, 0.45)), z = sm(TB.casa - 0.10, t1, t), u = t - t0, q = z > 0.15 ? ancla('novatoCabeza', t) : null, X0 = mx(440, 500, v) + 7 * Math.sin(u * 5), Y0 = mx(2060, 1808, v) + 9 * Math.sin(u * 6), X2 = q ? Math.min(q.x + 40, 985) : 985, Y2 = q ? q.y - 200 : 900, X1 = 330, Y1 = 1240;
      const en1 = k => [(1 - k) * (1 - k) * X0 + 2 * k * (1 - k) * X1 + k * k * X2, (1 - k) * (1 - k) * Y0 + 2 * k * (1 - k) * Y1 + k * k * Y2], [x, y] = en1(z), [xa, ya] = en1(Math.min(1, z + 0.02)), [xb, yb] = en1(Math.max(0, z - 0.02)), e = mx(2.1, 0.9, sm(0, 0.8, z)) * mx(0.75, 1, v);
      reg('avión', x, y, 100 * e, 100 * e); pinta(x, y, e, 1 - sm(t1 - 0.08, t1, t), () => avion(1), mx(-1.15, Math.atan2(ya - yb, xa - xb), sm(0.02, 0.2, z))); }
    const a = win(t, LLEGA, t2, 0.05, 0.10), q = a > 0.005 && ancla('novatoCabeza', t), c = q && ancla('vetCabeza', t); if (!q) return; const s = 'EL QUE\nCADA AÑO\nSE BAJA', px = 84, w = anchoC(s, px), H = px * 3.10, m = ancla('vetMano', t), izq = c ? c.x + 0.26 * ppm('vetCabeza', t) : 40;
    capsula(Math.min(1016 - w / 2, Math.max(q.x + 10, izq + w / 2)), mayor(Math.min(q.y - 150, m ? m.y - 34 : 9e3) - H / 2, 434 + H / 2, 10), s, { a, px, col: BLANCO, lleno: true, alto: 1.26, r: 34, e: golpe(t, LLEGA), pico: { x: q.x, y: q.y - 10, base: 28 } });
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    falta(t); ano(t); planta0(t); objetivos(t); subidos(t); mejor(t); modos(t); fallas(t); pregunta(t); aciertos(t); manda(t); g.restore();
  }
  return { dibujar };
}
