// TEXTURAS de las salas de búsqueda, pintadas al cargar (lienzo; azar con h1, siempre iguales): tablero OSB (color y relieve), pino de los listones, la SUCIEDAD de cada panel (golpes, rozaduras de bota, manos, cinta, tornillos, polvo) y las plantillas de pintura.
import { h1 } from './sitios.js';
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
export function makeTex(THREE) {
  const pon = (c, srgb, rep = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 1; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  function normal(c, k) {                                              // del gris de la altura al mapa de normales (se repite)
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, [n, x] = lienzo(w, h), im = x.createImageData(w, h), a = (i, j) => d[(((j + h) % h) * w + (i + w) % w) * 4];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const nx = (a(i - 1, j) - a(i + 1, j)) * k, ny = (a(i, j + 1) - a(i, j - 1)) * k, l = Math.hypot(nx, ny, 1), q = (j * w + i) * 4; im.data[q] = 127.5 + 127.5 * nx / l; im.data[q + 1] = 127.5 + 127.5 * ny / l; im.data[q + 2] = 127.5 + 127.5 / l; im.data[q + 3] = 255; }
    x.putImageData(im, 0, 0); return pon(n, false);
  }
  // ---- OSB: 1024 px = 1,0 m. Miles de virutas de 7–14 cm, cada una con su tono, su veta y su altura
  function osb() {
    const N = 1024, [c, x] = lienzo(N, N), [ch, y] = lienzo(N, N); x.fillStyle = '#7f6442'; x.fillRect(0, 0, N, N); y.fillStyle = '#555'; y.fillRect(0, 0, N, N);
    for (let i = 0; i < 5200; i++) {
      const r = k => h1(i * 7.13 + k * 31.7), px = r(1) * N, py = r(2) * N, l = 58 + 85 * r(3), w = 7 + 20 * r(4) * r(5), a = (r(6) - 0.5) * 2.5 * (r(7) < 0.72 ? 0.62 : 1.25), L = 45 + 21 * r(8) - (r(9) < 0.10 ? 15 : 0), H = 28 + 8 * r(10), Sa = 26 + 13 * r(11), g = 70 + 130 * r(12);
      for (const ox of [0, px < 150 ? N : px > N - 150 ? -N : 0]) for (const oy of [0, py < 150 ? N : py > N - 150 ? -N : 0]) {
        if ((ox === 0 && oy === 0) || ox || oy) for (const [q, m] of [[x, 0], [y, 1]]) {
          q.save(); q.translate(px + ox, py + oy); q.rotate(a); q.beginPath(); q.moveTo(-l / 2, -w / 2 * r(13)); q.lineTo(-l / 2 + 9 * r(14), -w / 2); q.lineTo(l / 2 - 12 * r(15), -w / 2); q.lineTo(l / 2, w / 2 * (r(16) - 0.4)); q.lineTo(l / 2 - 9 * r(17), w / 2); q.lineTo(-l / 2 + 5, w / 2); q.closePath();
          if (m) { const G = q.createLinearGradient(0, -w / 2, 0, w / 2); G.addColorStop(0, `rgb(${g},${g},${g})`); G.addColorStop(1, `rgb(${g * 0.72 | 0},${g * 0.72 | 0},${g * 0.72 | 0})`); q.fillStyle = G; q.fill(); }
          else { q.shadowColor = 'rgba(45,25,8,.75)'; q.shadowBlur = 3; q.shadowOffsetY = 1; q.fillStyle = `hsl(${H},${Sa}%,${L}%)`; q.fill(); q.shadowColor = 'transparent'; q.clip(); q.lineWidth = 1; for (let k = 0; k < 4; k++) { const v = (h1(i * 3.3 + k) - 0.5) * w; q.strokeStyle = k & 1 ? 'rgba(255,232,190,.16)' : 'rgba(70,40,14,.20)'; q.beginPath(); q.moveTo(-l / 2, v); q.lineTo(l / 2, v + 2 * (h1(i + k) - 0.5)); q.stroke(); } }
          q.restore();
        }
        if (!ox && !oy && px >= 150 && px <= N - 150 && py >= 150 && py <= N - 150) break;
      }
    }
    return { map: Object.assign(pon(c, true), { anisotropy: 2 }), nor: normal(ch, 0.011) };
  }
  // ---- pino de los listones: 512 × 512 = 0,5 m; la veta, a lo largo de V
  function pino() {
    const N = 512, [c, x] = lienzo(N, N); x.fillStyle = '#b08c5c'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 260; i++) { const u = h1(i) * N, am = 3 + 7 * h1(i + 9), f = 1 + Math.floor(2 * h1(i + 5)), p = 6.28 * h1(i + 3); x.strokeStyle = h1(i + 1) < 0.6 ? `rgba(110,70,30,${0.10 + 0.22 * h1(i + 2)})` : `rgba(235,205,155,${0.10 + 0.2 * h1(i + 2)})`; x.lineWidth = 0.7 + 3 * h1(i + 4); for (const o of [-N, 0, N]) { x.beginPath(); for (let k = 0; k <= 32; k++) x.lineTo(u + o + am * Math.sin(k / 32 * 6.2832 * f + p), k / 32 * N); x.stroke(); } }
    for (let i = 0; i < 5; i++) { const a = 30 + h1(i + 60) * (N - 60), b = 40 + h1(i + 70) * (N - 80); for (let k = 5; k > 0; k--) { x.fillStyle = `rgba(${78 + k * 9},${46 + k * 8},${20 + k * 5},.55)`; x.beginPath(); x.ellipse(a, b, 2 + k * 1.6, 3 + k * 2.6, 0, 0, 7); x.fill(); } }
    return pon(c, true);
  }
  // ---- LA SUCIEDAD: multiplica el tablero (128 = igual; más claro, polvo y cinta; más oscuro, mugre y golpes). w × h metros a e px/m; tipo: 'frente' (da al patio), 'fondo', 'lado'
  function suciedad(w, h, e, semilla, tipo) {
    const W = Math.round(w * e), H = Math.round(h * e), [c, x] = lienzo(W, H), r = k => h1(semilla * 97.3 + k * 1.618), Y = m => H - m * e; x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const a = r(i) * W, b = r(i + 50) * H, R = (0.12 + 0.5 * r(i + 100)) * e, G = x.createRadialGradient(a, b, 0, a, b, R), o = r(i + 150) < 0.62; G.addColorStop(0, o ? 'rgba(76,68,60,.42)' : 'rgba(170,166,158,.20)'); G.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = G; x.fillRect(a - R, b - R, 2 * R, 2 * R); }      // manchones
    x.filter = `blur(${e / 130}px)`; for (let i = 0; i < 40; i++) { const a = r(i + 200) * W, l = (0.1 + 0.8 * r(i + 240)) * e, G = x.createLinearGradient(0, 0, 0, l); G.addColorStop(0, 'rgba(60,52,44,.42)'); G.addColorStop(1, 'rgba(90,80,70,0)'); x.fillStyle = G; x.fillRect(a, 0, (0.004 + 0.03 * r(i + 280)) * e, l); }      // chorreos de lluvia
    x.filter = 'none';
    { const G = x.createLinearGradient(0, H, 0, Y(0.42)); G.addColorStop(0, 'rgba(46,39,32,.88)'); G.addColorStop(0.28, 'rgba(68,59,50,.55)'); G.addColorStop(1, 'rgba(110,104,96,0)'); x.fillStyle = G; x.fillRect(0, Y(0.42), W, 0.42 * e); }                    // zócalo mugriento
    x.lineCap = 'round'; for (let i = 0; i < 26 * w; i++) { const a = r(i + 400) * W, b = Y(0.05 + 0.42 * r(i + 500) * r(i + 550)), R = (0.05 + 0.22 * r(i + 600)) * e, q = -0.6 + 1.2 * r(i + 650) + (r(i + 1) < 0.5 ? 0 : 3.14); x.strokeStyle = `rgba(18,16,15,${0.16 + 0.42 * r(i + 700)})`; x.lineWidth = (0.003 + 0.017 * r(i + 750)) * e; x.beginPath(); x.arc(a - R * Math.cos(q), b - R * Math.sin(q) * 0.6, R, q, q + 0.35 + 0.7 * r(i + 800)); x.stroke(); }      // rozaduras de suela
    x.filter = `blur(${e / 70}px)`; for (let i = 0; i < 15 * w; i++) { const a = r(i + 900) * W, b = Y(0.85 + 0.62 * r(i + 950)), s = (0.09 + 0.24 * r(i + 1000)) * e, q = -0.5 + 0.7 * r(i + 1050); for (let k = 0; k < 4; k++) { x.strokeStyle = `rgba(44,36,28,${0.05 + 0.15 * r(i * 5 + k)})`; x.lineWidth = 0.018 * e; x.beginPath(); x.moveTo(a, b + k * 0.023 * e); x.quadraticCurveTo(a + s * 0.5, b + (k * 0.023 + 0.03 * r(i + k)) * e, a + s * Math.cos(q), b + k * 0.022 * e + s * Math.sin(q)); x.stroke(); } }      // manos que van a tientas
    x.filter = 'none';
    for (let i = 0; i < 12 * w; i++) { const a = r(i + 1200) * W, b = Y(0.15 + 1.6 * r(i + 1250)), s = (0.004 + 0.013 * r(i + 1300) ** 2) * e; x.fillStyle = 'rgba(44,32,22,.62)'; x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(a + s * (0.6 + 0.7 * r(i * 9 + k)) * Math.cos(k * 0.7), b + s * (0.4 + 0.5 * r(i * 7 + k)) * Math.sin(k * 0.7)); x.fill(); x.strokeStyle = 'rgba(205,190,165,.55)'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(a + 1, b + 1.5, s * 1.15, s * 0.75, r(i) * 3, 0, 3); x.stroke(); if (i % 2) { x.strokeStyle = 'rgba(196,180,150,.55)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (r(i + 1350) - 0.5) * 0.5 * e, b + (r(i + 1400) - 0.3) * 0.14 * e); x.stroke(); } }      // golpes y arañazos
    for (let i = 0; i < 2.2 * w; i++) { const a = r(i + 1500) * W, b = Y(0.7 + 1.0 * r(i + 1520)), l = (0.05 + 0.10 * r(i + 1540)) * e; x.save(); x.translate(a, b); x.rotate((r(i + 1560) - 0.5) * 0.7 + (i % 3 ? 0 : 1.5)); x.fillStyle = i % 2 ? 'rgba(176,170,152,.75)' : 'rgba(146,147,152,.8)'; x.beginPath(); x.moveTo(0, 0); for (let k = 0; k <= 5; k++) x.lineTo(l + 4 * r(i * 9 + k), k * 0.0095 * e); for (let k = 5; k >= 0; k--) x.lineTo(5 * r(i * 11 + k), k * 0.0095 * e); x.fill(); x.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 0; k < 4; k++) x.fillRect(l * r(i + k * 3), 0, 1.5, 0.048 * e); x.restore(); }      // restos de cinta
    const J = []; for (let u = 0; u < w + 0.01; u += 0.61) J.push(u); for (const u of J) for (let v = 0.06; v < 2.03; v += 0.245) for (const o of Math.abs(u / 1.22 - Math.round(u / 1.22)) < 0.01 ? [-0.014, 0.014] : [0]) { const a = (u + o) * e + 2 * (r(u * 9 + v) - 0.5), b = Y(v + 0.02 * (r(u * 3 + v * 7) - 0.5)); x.fillStyle = 'rgba(40,30,20,.5)'; x.beginPath(); x.arc(a, b + 0.8, 0.0072 * e, 0, 7); x.fill(); x.fillStyle = 'rgba(158,156,150,.95)'; x.beginPath(); x.arc(a, b, 0.0046 * e, 0, 7); x.fill(); x.fillStyle = 'rgba(20,18,16,.9)'; x.fillRect(a - 1, b - 1, 2, 2); }      // tornillos
    const t = pon(c, false, false); t.wrapS = THREE.RepeatWrapping; return t;
  }
  // ---- chapa pintada y trabajada: desconchones, óxido y polvo (multiplica el color de la pieza). 256 px = 0,5 m
  function patina() { const N = 512, [c, x] = lienzo(N, N); x.fillStyle = '#d8d6d0'; x.fillRect(0, 0, N, N); x.filter = 'blur(14px)'; for (let i = 0; i < 40; i++) { x.fillStyle = i & 1 ? 'rgba(150,128,104,.35)' : 'rgba(240,236,226,.30)'; x.beginPath(); x.ellipse(h1(i + 31) * N, h1(i + 32) * N, 20 + 50 * h1(i + 33), 14 + 30 * h1(i + 34), 0, 0, 7); x.fill(); } x.filter = 'none'; for (let i = 0; i < 1300; i++) { const a = h1(i) * N, b = h1(i + 0.5) * N, s = 0.7 + 7 * h1(i + 7) ** 7, k = h1(i + 3); x.fillStyle = k < 0.42 ? `rgba(125,84,56,${0.15 + 0.55 * h1(i + 5)})` : k < 0.7 ? `rgba(255,250,238,${0.35 * h1(i + 5)})` : `rgba(110,106,98,${0.45 * h1(i + 5)})`; x.beginPath(); x.ellipse(a, b, s, s * (0.3 + 0.7 * h1(i + 8)), h1(i + 9) * 3, 0, 7); x.fill(); } for (let i = 0; i < 90; i++) { x.strokeStyle = i & 1 ? 'rgba(90,60,40,.4)' : 'rgba(255,250,240,.4)'; x.lineWidth = 0.6 + h1(i); const a = h1(i + 21) * N, b = h1(i + 22) * N; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 60 * (h1(i + 23) - 0.5), b + 60 * (h1(i + 24) - 0.5)); x.stroke(); } return pon(c, true); }
  // ---- LA PLANTILLA: BÚSQUEDA / A CIEGAS (arriba) y las cinco cifras (abajo), en negro gastado sobre transparente. 1024 × 1024. uv(nombre) → [u0, v0, u1, v1] y su proporción
  function plantilla() {
    const [c, x] = lienzo(2048, 1024), F = {}; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    const letra = (s, x0, base, em, an, corte) => { x.save(); x.font = `${em}px Impact, Bebas`; const w = x.measureText(s).width; x.translate(x0, base); x.scale(an, 1); let u = 0; for (const l of s) { const q = x.measureText(l).width; x.fillText(l, u, 0); if (corte.includes(l)) { x.clearRect(u + q * 0.5 - em * 0.016 / an, -em * 1.2, em * 0.032 / an, em * 1.4); } u += q + em * 0.035; } x.restore(); return u * an; };
    const em = 255; x.font = `${em}px Impact, Bebas`; const an = 1930 / [...'BÚSQUEDA A CIEGAS'].reduce((s, l) => s + x.measureText(l).width + em * 0.035, 0); const w1 = letra('BÚSQUEDA', 14, 300, em, an, 'BÚQUDAGCS'); F.linea1 = [0, 330, w1 + 20]; F.linea2 = [w1 + 40, 330, letra('A CIEGAS', w1 + 54, 300, em, an, 'BÚQUDAGCS') + 20]; for (let i = 1; i <= 5; i++) F[i] = [(i - 1) * 400, 1010, letra(String(i), (i - 1) * 400 + 20, 960, 640, 1, i === 1 ? '' : '3245') + 40];
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5200; i++) { const s = 1 + 5 * h1(i + 4) * h1(i + 5); x.fillStyle = `rgba(0,0,0,${0.15 + 0.5 * h1(i)})`; x.fillRect(h1(i + 0.3) * 2048, h1(i + 0.7) * 1024, s, s * (0.5 + h1(i + 8))); } for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(0,0,0,${0.3 + 0.4 * h1(i)})`; x.lineWidth = 1 + 3 * h1(i + 2); const a = h1(i + 11) * 2048, b = h1(i + 12) * 1024; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 200 * (h1(i + 13) - 0.5), b + 120 * (h1(i + 14) - 0.5)); x.stroke(); }
    const d = x.getImageData(0, 0, 2048, 1024), o = d.data; for (let i = 0; i < o.length; i += 4) { const a = o[i + 3]; o[i] = o[i + 1] = o[i + 2] = a; o[i + 3] = 255; } x.putImageData(d, 0, 0);
    const alfa = pon(c, false, false), uv = n => { const [a, b, w] = F[n], h = typeof n === 'string' ? 330 : 660; return { u0: a / 2048, u1: (a + w) / 2048, v0: 1 - b / 1024, v1: 1 - (b - h) / 1024, prop: w / h, cap: (typeof n === 'string' ? em : 640) * 0.79 / h }; };
    return { alfa, uv };
  }
  return { patina, osb, pino, suciedad, plantilla, normal, pon, lienzo };
}
