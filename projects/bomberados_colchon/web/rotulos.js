// RÓTULOS de «¡Sale el primero… y se deja a la víctima dentro!» (el colchón), con el molde de los virales: poquísimas palabras, grandes y pegadas a su cosa. Capa 2D ya limpia, en px de 1080 × 1920.
//   const ROT = makeRotulos({ g, rr, proj, T, S, P, SIT, cam, … });   ROT.dibujar(t);
// Los subtítulos los pone compose.py en y ≈ 330: nada entre 250 y 420. Nada por debajo de 1650 ni en x > 940 entre 900 y 1600; márgenes de 40 px. Nunca encima de una cara.
// Colores con significado: ORO = lo de SIEMPRE · NARANJA = lo de HOY (y la marca) · ROJO ✗ = el fallo · VERDE ✓ = bien. «SIEMPRE AQUÍ» y «HOY, AQUÍ» son IGUALES en la sala y en el móvil. La oferta (frase 10) es 3D (lona.js): aquí, nada.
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
  const reg = (n, x, y, w, alto) => { if (h.registro && n) h.registro.push({ n, x0: x - w / 2, y0: y - alto / 2, x1: x + w / 2, y1: y + alto / 2 }); };
  const ancho = (s, px, fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; return g.measureText(s).width; };
  const txt = (s, x, y, px, col, al = 'center', fam = 'Bebas', w = 400) => { g.font = `${w} ${px}px ${fam}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  const TINTA = { [NARANJA]: ['#FFB057', '#FF8A1E', '#F2700A'], [VERDE]: ['#74F5AE', '#22E07A', '#12C465'], [ROJO]: ['#FF7467', '#FF4B3E', '#E93227'], [ORO]: ['#FFE07A', '#FFC83D', '#F3A528'], [BLANCO]: ['#FFFFFF', '#F6F8FA', '#DFE6EC'] };
  const relleno = (col, y0, y1) => (TINTA[col] ? grad(y0, y1, ...TINTA[col]) : col);
  const sombra = (b = 22, y = 7, c = 'rgba(0,0,0,0.5)') => { const k = g.getTransform().a || 1; g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetY = y * k; }, nada = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const canto = (w, alto, r, m = 5) => { rr(-w / 2 + m, -alto / 2 + m, w - 2 * m, alto - 2 * m, Math.max(1, r - m)); g.strokeStyle = grad(-alto / 2, alto * 0.1, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'); g.lineWidth = 3; g.stroke(); };
  const pinta = (x, y, e, a, f, gira = 0) => { if (a <= 0.005 || e <= 0.01) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); if (gira) g.rotate(gira); g.scale(e, e); f(); g.restore(); };
  const blando = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); };                  // el menor de los dos, sin esquina: el rótulo frena en vez de pararse en seco


  // ---------------------------------------------------------------- dibujos (centrados en 0, 0)
  const aspa = (r, k) => { g.lineCap = 'round'; g.strokeStyle = ROJO; g.lineWidth = r * 0.5; const a = cl(k * 2), b = cl(k * 2 - 1); if (a > 0) { g.beginPath(); g.moveTo(-r, -r); g.lineTo(-r + 2 * r * a, -r + 2 * r * a); g.stroke(); } if (b > 0) { g.beginPath(); g.moveTo(r, -r); g.lineTo(r - 2 * r * b, -r + 2 * r * b); g.stroke(); } };
  const visto = (r, k, col = VERDE) => { if (k <= 0) return; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = r * 0.52; const a = cl(k * 2.6), b = cl(k * 1.625 - 0.625); g.beginPath(); g.moveTo(-r, r * 0.05); g.lineTo(-r + 0.68 * r * a, r * 0.05 + 0.72 * r * a); if (b > 0) g.lineTo(-0.32 * r + 1.34 * r * b, 0.77 * r - 1.52 * r * b); g.stroke(); };
  const globo = (s, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.moveTo(-19 * s, 8 * s); g.lineTo(-24 * s, 33 * s); g.lineTo(4 * s, 17 * s); g.fill(); g.beginPath(); g.roundRect(-34 * s, -27 * s, 68 * s, 47 * s, 21 * s); g.fill(); g.fillStyle = c2; for (const x of [-16, 0, 16]) { g.beginPath(); g.arc(x * s, -3.5 * s, 5 * s, 0, 7); g.fill(); } };
  const pol = c => { g.beginPath(); for (let i = 0; i < c.length; i += 2) i ? g.lineTo(c[i], c[i + 1]) : g.moveTo(c[i], c[i + 1]); g.closePath(); };
  const avion = s => { const k = c => c.map(v => v * s); g.lineJoin = 'round'; pol(k([54, 0, -46, -46, -28, 0, -46, 46])); sombra(16, 8); g.strokeStyle = g.fillStyle = NEGRO; g.lineWidth = 15 * s; g.stroke(); nada(); pol(k([54, 0, -46, -46, -28, 0])); g.fillStyle = '#fff'; g.fill(); pol(k([54, 0, -28, 0, -46, 46])); g.fillStyle = '#C4D9E8'; g.fill(); pol(k([54, 0, -28, 0, -33, 19])); g.fillStyle = NARANJA; g.fill(); };

  // ---------------------------------------------------------------- las piezas
  // una cápsula: negra con borde de color, o llena. o: { px, col, lleno, e, a, ic(px), icw (en px de letra), n, pico: {x, y} (un pico hacia ese punto), gira, tinta }   (\n: dos líneas)
  function capsula(x, y, s, o = {}) {
    const a = cl(o.a ?? 1), px = o.px || 80, col = o.col || BLANCO, ic = o.ic ? (o.icw ?? 1.05) * px : 0; if (a <= 0.005) return;
    const L = s.split('\n'), wt = Math.max(...L.map(q => ancho(q, px))), w = wt + ic + (o.aire ?? 0.8) * px, H = px * ((o.alto ?? 1.36) + 0.92 * (L.length - 1)), r = o.r ?? H * 0.36, e = o.e ?? 1; reg(o.n || s.replace('\n', ' '), x, y, w * Math.min(1, e), H * Math.min(1, e));
    pinta(x, y, e, a, () => {
      const caja = () => rr(-w / 2, -H / 2, w, H, r), pico = () => { const q = o.pico; g.beginPath(); { const lado = q.lado || 'y', dx = q.x - x, dy = q.y - y, b = q.base ?? px * 0.24; if (lado === 'y') { const s1 = Math.sign(dy), bx = cl(dx, -w / 2 + r + b, w / 2 - r - b); g.moveTo(bx - s1 * b, s1 * (H / 2 - 4)); g.lineTo(dx, dy); g.lineTo(bx + s1 * b, s1 * (H / 2 - 4)); } else { const s1 = Math.sign(dx), by = cl(dy, -H / 2 + r, H / 2 - r); g.moveTo(s1 * (w / 2 - 4), by - b); g.lineTo(dx, dy); g.lineTo(s1 * (w / 2 - 4), by + b); } g.closePath(); } };
      const bw = Math.max(5, px * 0.075); g.lineJoin = 'round'; g.strokeStyle = o.lleno ? FILO : col; g.lineWidth = bw * 2; sombra(); caja(); g.stroke(); nada(); if (o.pico) { pico(); g.stroke(); } caja(); g.fillStyle = o.lleno ? relleno(col, -H / 2, H / 2) : '#0b0d12'; g.fill(); if (o.lleno) canto(w, H, r); if (o.pico) { pico(); g.fill(); }
      const cx = o.izq ? -ic / 2 : ic / 2; if (o.ic) { g.save(); g.translate(-w / 2 + (o.aire ?? 0.8) * px * 0.42 + ic * 0.45, 0); o.ic(px); g.restore(); }
      L.forEach((q, i) => txt(q, cx, px * (0.352 + 0.92 * (i - (L.length - 1) / 2)), px, o.tinta || (o.lleno ? NEGRO : BLANCO)));
    }, o.gira || 0);
  }
  const anchoC = (s, px, icw = 0) => Math.max(...s.split('\n').map(q => ancho(q, px))) + (0.8 + icw) * px;                 // lo que mide esa cápsula
  // letras grandes, con contorno negro y filo blanco
  const letras = (s, x, y, px, c, a, e, n) => { if (a <= 0.005) return; reg(n || s, x, y, ancho(s, px) + 40, px * 0.80); pinta(x, y, e, a, () => { const z = px * 0.35; g.font = `400 ${px}px Bebas`; g.textAlign = 'center'; g.lineJoin = 'round'; sombra(26, 10, 'rgba(0,0,0,0.6)'); g.strokeStyle = NEGRO; g.lineWidth = px * 0.17; g.strokeText(s, 0, z); nada(); g.strokeStyle = '#fff'; g.lineWidth = px * 0.045; g.strokeText(s, 0, z); g.fillStyle = grad(-z, z, ...TINTA[c]); g.fillText(s, 0, z); }); };
  const XD = 940;                                                                                  // tope de la derecha (los botones de Instagram)
  // los dos rótulos que se repiten, iguales, en la sala y en el móvil
  const SIEMPRE = { col: ORO, lleno: true }, HOY = { col: NARANJA, lleno: true };

  // ---------------------------------------------------------------- 1 · SIGUE DENTRO: por debajo del maniquí, ya entera en t = 0; y la chapa «1.º», junto a su puño
  function dentro(t) {
    const fin = T.end - 0.30, otra = t > fin, a = otra ? sm(fin, fin + 0.06, t) : 1 - sm(TB.mira - 0.02, TB.mira + 0.12, t), q = a > 0.005 && ancla('maniqui', t);
    if (q) { const px = 84, s = 'LA VÍCTIMA\nSIGUE DENTRO', w = anchoC(s, px), m = ppm('maniqui', t); capsula(Math.min(XD - w / 2, q.x), q.y + 1.12 * m, s, { a, px, alto: 1.30, r: 34, n: 'SIGUE DENTRO', col: ROJO, lleno: true, tinta: '#fff', e: (otra ? golpe(t, fin, 0.24) : 1) * (1 + toque(t, TB.dentro, 0.13)), pico: { x: Math.min(q.x - 0.02 * m, 900), y: q.y + 0.52 * m, base: 26 } }); }
    const b = win(t, TB.primero, TB.dentro + 0.12, 0.05, 0.02), p = b > 0.005 && ancla('novatoPuno', 0); if (!p) return; const d = 100, x = Math.max(p.x + 4, 100), y = Math.max(p.y - 132, 477);      // (un punto fijo del patio: no tiembla con el puño)
    reg('1.º', x, y, d, d); pinta(x, y, golpe(t, TB.primero, 0.34, 0.2) * (1 - sm(TB.dentro, TB.dentro + 0.12, t)), b, () => { sombra(18, 6); g.beginPath(); g.arc(0, 0, d / 2 + 5, 0, 7); g.fillStyle = FILO; g.fill(); nada(); g.beginPath(); g.arc(0, 0, d / 2, 0, 7); g.fillStyle = relleno(ORO, -d / 2, d / 2); g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(0, 0, d / 2 - 9, 0, 7); g.stroke(); txt('1.º', 3, 26, 76, NEGRO); }, -0.10 + 0.35 * toque(t, TB.primero + 0.1, 1));
  }
  // ---------------------------------------------------------------- 2 · UN COLCHÓN, pegado al colchón colgado
  function colchon(t) {
    const t0 = T.colchon - 0.10, t1 = TB.tira + 0.14, a = win(t, t0, t1, 0.05, 0.10), q = a > 0.005 && ancla('colchon', t); if (!q) return; const px = 108, w = anchoC('UN COLCHÓN', px);
    capsula(cl(q.x, 44 + w / 2, XD - w / 2), Math.min(q.y, 1560), 'UN COLCHÓN', { a, px, col: BLANCO, lleno: true, alto: 1.24, e: golpe(t, t0) * (1 + toque(t, T.colchon + 0.3, 0.05)) });
  }
  // ---------------------------------------------------------------- 3 · SIEMPRE AQUÍ (el fantasma de la esquina) · HOY, AQUÍ (el maniquí)
  function sala(t) {
    { const uc = TB.hoyno + 0.34, a = win(t, TB.aqui, uc + 0.40, 0.06, 0.16), q = a > 0.005 && ancla('fantasma', Math.min(t, uc)); if (q) { const px = 82, w = anchoC('SIEMPRE AQUÍ', px), m = ppm('fantasma', t), c = Math.max(0, t - uc), x = Math.max(q.x, 44 + w / 2), y = Math.max(q.y - 0.95 * m, 486) - 120 * c + 1500 * c * c, k = eO(pr(t, TB.hoyno, 0.20));
      capsula(x, y, 'SIEMPRE AQUÍ', { ...SIEMPRE, a, px, gira: -0.7 * c, e: golpe(t, TB.aqui) * (1 + toque(t, TB.esquina, 0.08)), pico: c > 0 ? null : { x: q.x, y: Math.max(q.y - 0.34 * m, y + 78), base: 24 } });
      if (k > 0) pinta(x, y, 1 + toque(t, TB.hoyno, 0.2), a, () => { g.lineCap = 'round'; g.strokeStyle = FILO; g.lineWidth = 50; const r = 66; for (const s of [1, -1]) { const z = cl(k * 2 - (s < 0 ? 1 : 0)); if (z > 0) { g.beginPath(); g.moveTo(-r * s, -r); g.lineTo(-r * s + 2 * r * s * z, -r + 2 * r * z); g.stroke(); } } aspa(r, k); }, -0.7 * c); } }
    const a = win(t, TB.hoy, TB.plato - 0.04, 0.06, 0.12), q = a > 0.005 && ancla('maniqui', t); if (!q) return; const s = 'HOY,\nAQUÍ', px = 96, w = anchoC(s, px), m = ppm('maniqui', t);
    capsula(Math.min(XD - w / 2, q.x), q.y + 1.42 * m, s, { ...HOY, a, px, alto: 1.24, r: 34, e: golpe(t, TB.hoy) * (1 + toque(t, TB.hoyno + 0.1, 0.08)), pico: { x: Math.min(q.x, 900), y: q.y + 0.50 * m, base: 26 } });
  }
  // ---------------------------------------------------------------- 4 · SE SABÍA EL SITIO: abajo, sin tapar la sala ni a él
  function sitio(t) { const a = win(t, TB.plato, T.ytu + 0.04, 0.06, 0.12); if (a > 0.005) capsula(494, 1538, 'SE SABÍA EL SITIO', { a, px: 146, col: NARANJA, lleno: true, alto: 1.22, aire: 0.62, e: golpe(t, TB.plato) * (1 + toque(t, T.sitio4, 0.06)) }); }
  // ---------------------------------------------------------------- 5 · la rutina: tres cápsulas que caen en la senda, detrás de él, y bajan con ella hasta apilarse · FALSA SEGURIDAD
  function rutina(t) {
    const t1 = TB.falsa, px = 92;
    [['MISMOS TEST', 'senda_0.12', TB.test, 1590, 0], ['MISMOS TEMAS', 'senda_0.36', TB.temas, 1471, 52], ['MISMA RUTINA', 'senda_0.60', TB.rutina, 1352, 104]].forEach(([s, n, t0, tope, dx], i) => { const a = win(t, t0, t1, 0.05, 0.12), q = a > 0.005 && ancla(n, t); if (!q) return; const w = anchoC(s, px), k = pr(t, t0, 0.20), v = pr(t, t0 + 0.20, 0.16);
      capsula(Math.min(XD - w / 2 - dx, blando(q.x, XD - w / 2 - dx, 12)), blando(q.y, tope, 14) - 190 * (1 - k * k) - 16 * Math.sin(Math.PI * v), s, { a, px, col: ORO, alto: 1.20, e: 1 }); });
    const t2 = T.no6 + 0.10, a = win(t, TB.falsa, t2, 0.06, 0.12); if (a > 0.005) capsula(494, 1538, 'FALSA SEGURIDAD', { a, px: 130, col: ROJO, lleno: true, tinta: '#fff', alto: 1.26, aire: 0.62, icw: 0.92, ic: p => { g.beginPath(); g.arc(0, 0, p * 0.44, 0, 7); g.fillStyle = '#fff'; g.fill(); aspa(p * 0.19, eO(pr(t, TB.falsa + 0.10, 0.22))); }, e: golpe(t, TB.falsa) * (1 + toque(t, T.preparado + 0.1, 0.05)) });
  }
  // ---------------------------------------------------------------- 6 · PONTE A PRUEBA
  function ponte(t) { const t1 = T.en7 - 0.04, a = win(t, TB.ponte, t1, 0.05, 0.10), b = win(t, TB.ponte + 0.10, t1, 0.05, 0.10), d = toque(t, T.prueba, 0.07); const m = a > 0.005 && ancla('movil', t), y = m ? Math.max(640, blando(m.y - 0.079 * ppm('movil', t) - 262, 1330, 90)) : 1330; letras('PONTE A', 500, y, 192, NARANJA, a, golpe(t, TB.ponte, 0.24, 1.5) * (1 + d)); letras('PRUEBA', 500, y + 166, 212, NARANJA, b, golpe(t, TB.ponte + 0.10, 0.24, 1.5) * (1 + d)); }      // van encima del móvil y suben con él
  // ---------------------------------------------------------------- 7 y 8 · la placa del borde de abajo del móvil: los tres modos, girando como una tarjeta · LO DOMINAS ✓ · TE SABÍAS EL SITIO ✗. Y, pegadas a las opciones, las MISMAS palabras de la sala
  const bajoMovil = t => { const v = P('movil', t); v.y -= h.SIT.MOVIL.alto * 0.5 + 0.004; const q = en(v); return q ? { x: q.x, y: Math.min(q.y + 40, 1603) } : null; };
  const giraA = (t, t0) => Math.max(0.02, Math.sin(Math.PI / 2 * eO(pr(t, t0, 0.20)))), giraB = (t, t1) => Math.max(0.02, Math.cos(Math.PI / 2 * pr(t, t1 - 0.09, 0.09)));
  function placa(t, s, t0, t1, px, o, gA = true, gB = true) { if (t < t0 || t >= t1) return; const q = bajoMovil(t); if (!q) return; const sy = (gA ? giraA(t, t0) : 1) * (gB ? giraB(t, t1) : 1), a = (gA ? 1 : sm(t0, t0 + 0.06, t)) * (gB ? 1 : 1 - sm(t1 - 0.12, t1, t)); g.save(); g.translate(0, q.y); g.scale(1, sy); capsula(q.x, 0, s, { px, alto: 86 / px, lleno: true, a, ...o }); g.restore(); if (h.registro && h.registro.length) { const r = h.registro[h.registro.length - 1]; r.y0 += q.y; r.y1 += q.y; } }
  function movil(t) {
    const o = { col: NARANJA }, seis = 1 + toque(t, TB.cinco, 0.45, 0.13);
    placa(t, 'SOLO', TB.rotSolo, TB.rotDuelo, 76, { ...o, aire: 1.3 }); placa(t, '1 VS 1', TB.rotDuelo, TB.rotBatalla, 76, { ...o, aire: 1.3 });
    placa(t, 'BATTLE ROYALE ·', TB.rotBatalla, TB.preg1 + 0.10, 76, { ...o, icw: 0.78, ic: p => { g.translate(anchoC('BATTLE ROYALE ·', p, 0.78) - p * 1.40, 0); g.scale(seis, seis); txt('6', 0, p * 0.352, p, seis > 1.02 ? '#fff' : NEGRO); }, izq: true, n: 'BATTLE ROYALE · 6' });
    const sello = (c, f) => p => { g.beginPath(); g.arc(0, 0, p * 0.42, 0, 7); g.fillStyle = c; g.fill(); f(p); };
    placa(t, 'LO DOMINAS', TB.bien, TB.preg2 + 0.15, 76, { col: VERDE, icw: 0.95, ic: sello(NEGRO, p => visto(p * 0.21, eO(pr(t, TB.bien + 0.08, 0.24)))), e: golpe(t, TB.bien) }, false, true);
    const fin = TB.senalan + 0.05; placa(t, 'TE SABÍAS EL SITIO', TB.mal, fin, 76, { col: ROJO, tinta: '#fff', icw: 0.95, ic: sello('#fff', p => aspa(p * 0.18, eO(pr(t, TB.mal + 0.08, 0.22)))), e: golpe(t, TB.mal) * (1 + toque(t, TB.sitio, 0.06)) }, false, false);
    const B = t > TB.siempre2 && t < fin - 0.05 && ancla('opcion_B', t), C = B && ancla('opcion_C', t); if (!C) return; const px = 52, H = px * 1.46, k = cl((C.y - B.y) / (H + 16)), izq = Math.min(C.x + 0.305 * h.SIT.MOVIL.ancho * ppm('movil', t), XD - anchoC('SIEMPRE AQUÍ', px) * k);      // izq: donde acaba la letra de la opción
    for (const [q, s, t0, e] of [[C, 'SIEMPRE AQUÍ', TB.siempre2, SIEMPRE], [B, 'HOY, AQUÍ', TB.sitio, HOY]]) capsula(izq + anchoC(s, px) * k / 2, q.y, s, { ...e, n: s + ' (móvil)', a: win(t, t0, fin - 0.05, 0.05, 0.10), px: px * k, alto: 1.46, e: golpe(t, t0) * (1 + (s[0] === 'S' ? toque(t, TB.toque2, 0.05) : toque(t, TB.sitio + 0.2, 0.08))), pico: { x: izq - 16 * k, y: q.y, lado: 'x', base: 15 * k } });
  }
  // ---------------------------------------------------------------- 9 · ¿A QUIÉN RETARÍAS?, por encima de las cabezas (cada línea, cuando el dron ya se ha apartado) · COMENTA
  function pregunta(t) {
    const t1 = T.marca - 0.20, u1 = TB.senalan + 0.38, u2 = Math.max(u1 + 0.07, T.retarias + 0.02, TB.senalan + 0.47), d = toque(t, TB.comenta, 0.04); letras('¿A QUIÉN', 540, 506, 184, BLANCO, win(t, u1, t1, 0.05, 0.12), golpe(t, u1, 0.24, 1.25) * (1 + d)); letras('RETARÍAS?', 540, 672, 226, NARANJA, win(t, u2, t1, 0.05, 0.12), golpe(t, u2, 0.24, 1.15) * (1 + d));
    const tc = Math.max(TB.comenta, u2 + 0.12); capsula(540, 1520, 'COMENTA', { a: win(t, tc, t1, 0.05, 0.10), px: 104, col: BLANCO, lleno: true, alto: 1.2, icw: 1.2, ic: p => { g.translate(0, p * 0.02); globo(p / 74, NEGRO, BLANCO); }, e: golpe(t, tc, 0.3, 0.4) * (1 + toque(t, T.comenta + 0.22, 0.07)) });
  }
  // ---------------------------------------------------------------- 11 · ¡mándaselo!: un avión de papel sale por debajo de la lona y se va, con el dron, hacia él
  function manda(t) {
    const t0 = T.mandaselo - 0.02, t1 = TB.corre + 0.42 + Math.max(0, TB.casa + 0.38 - TB.corre); if (t < t0 || t > t1) return;      // (vuela al menos 0,8 s aunque la voz acabe deprisa)
    const v = eO(pr(t, t0, 0.42)), z = e3(pr(t, TB.casa, t1 - TB.casa)), q = z > 0.3 ? ancla('novatoCabeza', t) : null, b = q ? sm(0.3, 1, z) : 0, u = t - t0;
    const x0 = mx(90, 150, v) + 9 * Math.sin(u * 6), y0 = mx(1636, 1604, v) + 8 * Math.sin(u * 5), x1 = x0 + 640 * Math.sin(Math.PI * z), y1 = y0 - 330 * z, x = q ? mx(x1, q.x + 96, b) : x1, y = Math.min(1632, q ? mx(y1, q.y + 60, b) : y1), e = 1.4 * sm(0, 0.35, v) * (1 - 0.72 * z) * (1 - 0.7 * sm(t1 - 0.14, t1, t));
    reg('avión', x, y, 100 * e, 100 * e); pinta(x, y, e, 1 - sm(t1 - 0.10, t1, t), () => avion(1), mx(-0.42, -0.30, v) - 2.6 * sm(0.25, 0.85, z));
  }

  // ... y al llegarle el avión, su etiqueta: SE LO SABE TODO (el que sale tan contento con el colchón). El cartel se queda a la izquierda y es el pico el que lo sigue hasta la puerta: nunca encima de la veterana. Se va antes de «SIGUE DENTRO»
  function sabelotodo(t) {
    const t0 = Math.max(TB.corre + 0.40, TB.casa + 0.85), a = win(t, t0, T.end - 0.72, 0.05, 0.12), q = a > 0.005 && ancla('novatoCabeza', t); if (!q) return; const px = 100, w = anchoC('SE LO SABE TODO', px), m = ppm('novatoCabeza', t);
    capsula(Math.max(44 + w / 2, blando(q.x, 372, 25)), Math.max(q.y - 0.36 * m - 92, 490), 'SE LO SABE TODO', { a, px, col: ORO, lleno: true, alto: 1.24, e: golpe(t, t0) * (1 + toque(t, t0 + 0.62, 0.06)), pico: { x: Math.max(q.x - 0.06 * m, 70), y: q.y - 0.04 * m, base: 26 } });
  }

  function dibujar(t) {
    g.save(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    dentro(t); colchon(t); sala(t); sitio(t); rutina(t); ponte(t); movil(t); pregunta(t); manda(t); sabelotodo(t); g.restore();
  }
  return { dibujar };
}
