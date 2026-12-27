// LAS DOS CGP en su hornacina, las OCHO piezas y el ARCÓN (contrato en PLAN_ESCENA.md). Es el ÚLTIMO módulo: pregunta a cada persona dónde tiene la pieza.
//   makeCaja(THREE, R, ctx) → { G, set(t, cam), ancla('pieza_N' …, t) → [x, y, z] del mundo | null, mPieza(casa, n, t) → { M, donde } }
// La hornacina se dibuja en sus ejes: x respecto al centro de la caja, y y z del mundo. VISTA DE FRENTE, de izquierda a derecha: N · R · S · T.
// Los rincones oscuros salen de un mapa de alturas de lo ya montado (hornea): la luz del cielo que llega a cada punto visto de frente, con las piezas puestas y sin ellas. Encima, polvo y roña donde llega poca luz.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';


export async function makeCaja(THREE, R, { scene, E, renderer, S, T, M, SIT, P }) {
  const { CAJA, HORNACINA: HO, HUECO, ORDEN, PIEZA, ARCON, EN_ARCON, ASA, h1 } = SIT, G = new THREE.Group(), H = Math.PI / 2; G.name = 'caja';
  const V = (x, y, z) => new THREE.Vector3(x, y, z), AZUL = new THREE.Color(0x2E8BE6).multiplyScalar(1.55), AZUL2 = new THREE.Color(0x2E8BE6).multiplyScalar(1.05), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ================================================================ herramientas de geometría
  const RB = (w, h, d, r = 0.003, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.02, h / 2.02, d / 2.02)), CY = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n), CZ = (r, h, n = 20, r2 = r) => CY(r, h, n, r2).rotateX(H);
  const tubo = (pts, r, seg = 40, rad = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), seg, r, rad);
  const contorno = (s, x0, x1, y0, y1, r) => { if (!r) { s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); } else { s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -H, 0); s.absarc(x1 - r, y1 - r, r, 0, H); s.absarc(x0 + r, y1 - r, r, H, 2 * H); s.absarc(x0 + r, y0 + r, r, 2 * H, 3 * H); } s.closePath(); return s; };
  // chapa del plano XY con huecos, de z0 a z1, con el canto matado b
  const chapa = (c, huecos, z0, z1, b = 0.003, seg = 2) => { const s = contorno(new THREE.Shape(), ...c); for (const h of huecos) s.holes.push(contorno(new THREE.Path(), ...h)); return lisa(new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 8 }).translate(0, 0, z0 + b), z0, z1); };
  const lisa = (g, z0, z1) => { const q = toCreasedNormals(g, 0.7), p = q.attributes.position.array, n = q.attributes.normal.array; for (let i = 0; i < p.length; i += 9) { const z = p[i + 2]; if (Math.abs(p[i + 5] - z) < 1e-6 && Math.abs(p[i + 8] - z) < 1e-6 && (z < z0 + 1e-6 || z > z1 - 1e-6)) for (let k = 0; k < 9; k += 3) { n[i + k] = n[i + k + 1] = 0; n[i + k + 2] = z > (z0 + z1) / 2 ? 1 : -1; } } return q; };
  // perfil cerrado [[x, z] …] extruido a lo largo de Y (h, centrado)
  const perfil = (pts, h, b = 0.0008) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, -h / 2 + b).rotateX(-H); return toCreasedNormals(g, 0.6); };
  // los triángulos, de delante (+Z) a atrás: lo tapado no se pinta (todo esto se ve siempre de frente)
  const delante = g => { const p = g.attributes.position.array, n = p.length / 9, z = new Float32Array(n), id = new Uint32Array(n); for (let i = 0; i < n; i++) { z[i] = Math.max(p[i * 9 + 2], p[i * 9 + 5], p[i * 9 + 8]); id[i] = i; } id.sort((a, b) => z[b] - z[a]); for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], w = a.itemSize * 3, o = new a.array.constructor(a.array.length); for (let i = 0; i < n; i++) o.set(a.array.subarray(id[i] * w, id[i] * w + w), i * w); a.array = o; } return g; };
  // un montón de geometrías fundidas por material, con su color en los vértices
  class Monton {
    constructor() { this.L = new Map(); this.f = 0; }
    pon(m, g, col = 0xffffff, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); if (g.index) g = g.toNonIndexed(); if (m.userData.metros) R.uvMundo(g, m.userData.metros);
      const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(n).fill(this.f), 1));
      if (this.f) { this.fl = this.fl || new Map(); if (!this.fl.has(m)) this.fl.set(m, { m }); m = this.fl.get(m); } if (!this.L.has(m)) this.L.set(m, []); this.L.get(m).push(g); return this;
    }
    // etiqueta del atlas: w × h, en el centro (x, y, z), mirando a +Z (ry la gira)
    letra(n, x, y, z, ry = 0, rz = 0, k = 1) { const a = AT[n], g = new THREE.PlaneGeometry(a.w * k, a.h * k), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, a.u0 + (a.u1 - a.u0) * u.getX(i), a.v0 + (a.v1 - a.v0) * u.getY(i)); return this.pon(mat.pega, g, 0xffffff, x, y, z, 0, ry, rz); }
    monta(g, sombra = true) { for (const [k, l] of this.L) { const m = k.m || k, o = new THREE.Mesh(delante(mergeGeometries(l)), m); o.userData.flota = !!k.m; o.castShadow = sombra && !m.transparent; o.receiveShadow = true; o.renderOrder = m.transparent ? 1 : m.userData.orden || 0; g.add(o); } return g; }
  }

  // ================================================================ texturas: ruido, grano, galvanizado, rótulos
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, tx = (c, srgb = true, rep = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const val = (x, y, n, s) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (i, j) => { const z = Math.sin((((i % n) + n) % n) * 127.1 + (((j % n) + n) % n) * 311.7 + s * 74.7) * 43758.5453; return z - Math.floor(z); }; return (q(X, Y) * (1 - u) + q(X + 1, Y) * u) * (1 - v) + (q(X, Y + 1) * (1 - u) + q(X + 1, Y + 1) * u) * v; };
  const NR = 256, ruido = new Uint8Array(NR * NR * 4); for (let y = 0; y < NR; y++) for (let x = 0; x < NR; x++) { const u = x / NR, v = y / NR, i = (y * NR + x) * 4, f = (n, s) => val(u * n, v * n, n, s); ruido[i] = 255 * (0.5 * f(64, 1) + 0.5 * f(128, 2)); ruido[i + 1] = 255 * cl(0.52 * f(4, 3) + 0.28 * f(9, 4) + 0.2 * f(21, 5)); ruido[i + 2] = 255 * cl(0.6 * val(u * 40, v * 3, 1e9, 6) + 0.4 * f(32, 7)); ruido[i + 3] = 255 * Math.pow(f(90, 8), 7); }
  const tRu = new THREE.DataTexture(ruido, NR, NR); tRu.wrapS = tRu.wrapT = THREE.RepeatWrapping; tRu.magFilter = THREE.LinearFilter; tRu.minFilter = THREE.LinearMipmapLinearFilter; tRu.generateMipmaps = true; tRu.needsUpdate = true;
  const normalDe = (N, alto, k) => { const d = new Uint8Array(N * N * 4), hh = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hh[y * N + x] = alto(x / N, y / N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (hh[y * N + (x + 1) % N] - hh[y * N + (x + N - 1) % N]) * k, b = (hh[((y + 1) % N) * N + x] - hh[((y + N - 1) % N) * N + x]) * k, l = Math.hypot(a, b, 1), i = (y * N + x) * 4; d[i] = 127.5 - 127.5 * a / l; d[i + 1] = 127.5 - 127.5 * b / l; d[i + 2] = 127.5 + 127.5 / l; d[i + 3] = 255; } const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const tGrano = normalDe(256, (u, v) => 0.7 * val(u * 40, v * 40, 40, 11) + 0.5 * val(u * 90, v * 90, 90, 12) + 1.2 * val(u * 9, v * 9, 9, 13), 0.9);
  // galvanizado: flor de cinc (celdas de distinto gris)
  const tGalv = (() => { const N = 256, [c, x] = lienzo(N, N), im = x.createImageData(N, N), p = []; for (let i = 0; i < 90; i++) p.push([h1(i) * N, h1(i + 500) * N, h1(i + 900)]); for (let y = 0; y < N; y++) for (let X = 0; X < N; X++) { let b = 1e9, g = 0; for (const [a, d, e] of p) { let dx = Math.abs(a - X), dy = Math.abs(d - y); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const q = dx * dx + dy * dy * 1.6; if (q < b) { b = q; g = e; } } const v = 196 + 15 * g + 10 * (h1(X * 3 + y * 577) - 0.5), i = (y * N + X) * 4; im.data[i] = v; im.data[i + 1] = v + 2; im.data[i + 2] = v + 3; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); return tx(c); })();

  const FU = (p, s) => `${p} ${s}px Inter, sans-serif`;
  const cen = (x, s, X, Y, px, col, p = 900) => { x.font = FU(p, px); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = col; const m = x.measureText(s); x.fillText(s, X, Y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
  const roza = (x, w, h, n, s, op) => { x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { x.globalAlpha = op * h1(i + s); x.beginPath(); x.ellipse(h1(i * 3 + s) * w, h1(i * 7 + s + 1) * h, 0.4 + 2.2 * h1(i * 5 + s), 0.4 + 1.2 * h1(i * 11 + s), h1(i + s) * 6, 0, 7); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
  const rayo = (x, cx, cy, s) => { x.beginPath(); [[0.16, -1], [-0.34, 0.12], [-0.03, 0.12], [-0.20, 0.72], [-0.36, 0.66], [-0.22, 1.05], [0.10, 0.76], [-0.05, 0.74], [0.32, -0.12], [0.02, -0.12], [0.40, -1]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](cx + a * s, cy + b * s)); x.closePath(); x.fill(); };
  const triangulo = (x, cx, cy, l) => { const hh = l * 0.866, tr = (k, c) => { x.fillStyle = c; x.lineJoin = 'round'; x.strokeStyle = c; x.lineWidth = l * 0.07 * k; const s = k; x.beginPath(); x.moveTo(cx, cy - hh * 0.62 * s); x.lineTo(cx + l * 0.5 * s, cy + hh * 0.36 * s); x.lineTo(cx - l * 0.5 * s, cy + hh * 0.36 * s); x.closePath(); x.fill(); x.stroke(); }; tr(0.94, '#15130f'); tr(0.74, '#f2bd10'); x.fillStyle = '#15130f'; rayo(x, cx, cy - hh * 0.02, l * 0.235); };
  const colL = n => (n === 'N' ? '#ffffff' : '#17191c'), IT = [];                                     // [nombre, w, h (m), píxeles por metro, dibujo(x, w, h)]
  for (const n of ORDEN) {
    IT.push(['base' + n, 0.066, 0.062, 2600, (x, w, h) => { cen(x, n, w / 2 + 3, h / 2 + 3, h * 1.05, 'rgba(0,0,0,0.55)'); cen(x, n, w / 2, h / 2, h * 1.05, n === 'N' ? '#ffffff' : '#e9e4d4'); roza(x, w, h, 70, 9, 0.5); }]);
    IT.push(['placa' + n, 0.060, 0.036, 2600, (x, w, h) => { x.fillStyle = n === 'N' ? '#2E8BE6' : '#e6e2d6'; x.beginPath(); x.roundRect(1, 1, w - 2, h - 2, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 2; x.stroke(); cen(x, n, w / 2 + 1.5, h / 2 + 2, h * 0.92, n === 'N' ? 'rgba(0,30,70,0.6)' : 'rgba(255,255,255,0.9)'); cen(x, n, w / 2, h / 2, h * 0.92, colL(n)); for (const X of [13, w - 13]) { x.fillStyle = '#8d9092'; x.beginPath(); x.arc(X, h / 2, 6.5, 0, 7); x.fill(); x.strokeStyle = '#3a3c3e'; x.lineWidth = 2; x.beginPath(); x.moveTo(X - 4, h / 2 + 3); x.lineTo(X + 4, h / 2 - 3); x.stroke(); } }]);
    IT.push(['cara' + n, 0.076, 0.050, 2600, (x, w, h) => { cen(x, n, w / 2, h / 2, h * 1.26, colL(n)); roza(x, w, h, 40, 3, 0.35); }]);
  }
  IT.push(['pieF', 0.074, 0.044, 2600, (x, w, h) => { x.fillStyle = '#2b2e32'; x.fillRect(0, 2, w, 3); cen(x, '160 A', w * 0.30, h * 0.36, h * 0.34, '#1b1d20'); cen(x, 'gG', w * 0.80, h * 0.36, h * 0.34, '#1b1d20'); cen(x, '500 V ~  120 kA  NH 1', w / 2, h * 0.76, h * 0.15, '#33363a', 700); roza(x, w, h, 60, 21, 0.4); }]);
  IT.push(['pieN', 0.074, 0.044, 2600, (x, w, h) => { cen(x, 'NEUTRO', w / 2, h * 0.42, h * 0.36, '#ffffff'); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(w * 0.1, h * 0.72, w * 0.8, 4); roza(x, w, h, 60, 23, 0.4); }]);
  for (const [n, c] of [['datoF', '#b9bcbc'], ['datoN', '#dcebf8']]) IT.push([n, 0.080, 0.012, 2600, (x, w, h) => cen(x, n === 'datoN' ? 'NEUTRO  AMOVIBLE' : 'NH 1  250 A  500 V ~', w / 2, h / 2, h * 0.62, c, 700)]);
  IT.push(['senal', 0.24, 0.24, 1200, (x, w, h) => { x.fillStyle = '#e9e6dc'; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 14); x.fill(); triangulo(x, w / 2, h * 0.56, w * 0.80); roza(x, w, h, 130, 31, 0.6); }]);
  IT.push(['aviso', 0.20, 0.27, 1300, (x, w, h) => { x.fillStyle = '#efece2'; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 10); x.fill(); x.strokeStyle = '#15130f'; x.lineWidth = 3; x.stroke(); triangulo(x, w / 2, h * 0.37, w * 0.70); cen(x, 'RIESGO', w / 2, h * 0.72, h * 0.105, '#15130f'); cen(x, 'ELÉCTRICO', w / 2, h * 0.86, h * 0.105, '#15130f'); roza(x, w, h, 160, 41, 0.6); }]);
  IT.push(['pegatina', 0.105, 0.052, 2400, (x, w, h) => { x.fillStyle = '#f0bb12'; x.beginPath(); x.roundRect(1, 1, w - 2, h - 2, 8); x.fill(); triangulo(x, h * 0.52, h * 0.56, h * 0.82); cen(x, '¡PELIGRO!', w * 0.70, h * 0.30, h * 0.19, '#15130f'); cen(x, 'TENSIÓN', w * 0.70, h * 0.54, h * 0.17, '#15130f', 700); cen(x, '230 / 400 V', w * 0.70, h * 0.76, h * 0.17, '#15130f', 700); roza(x, w, h, 200, 51, 0.7); }]);
  IT.push(['luz', 0.17, 0.075, 2200, (x, w, h) => { x.fillStyle = '#dcd8cb'; x.beginPath(); x.roundRect(1, 1, w - 2, h - 2, 10); x.fill(); x.strokeStyle = '#23262a'; x.lineWidth = 5; x.beginPath(); x.roundRect(9, 9, w - 18, h - 18, 7); x.stroke(); cen(x, 'LUZ', w / 2, h / 2, h * 0.70, '#1d2024'); for (const X of [24, w - 24]) { x.fillStyle = '#6d5a42'; x.beginPath(); x.arc(X, h / 2, 8, 0, 7); x.fill(); } roza(x, w, h, 120, 61, 0.6); }]);
  IT.push(['bomberos', 0.62, 0.115, 1100, (x, w, h) => { cen(x, 'BOMBEROS', w / 2, h / 2, h * 0.86, '#ece9e0'); roza(x, w, h, 420, 71, 0.75); }]);
  IT.push(['banda', 0.62, 0.045, 1100, (x, w, h) => { x.fillStyle = '#c9cf1c'; x.fillRect(0, 0, w, h); x.fillStyle = '#cfd3d6'; x.fillRect(0, h * 0.30, w, h * 0.40); x.strokeStyle = 'rgba(90,96,100,0.35)'; x.lineWidth = 1; for (let i = -h; i < w; i += 7) { x.beginPath(); x.moveTo(i, h * 0.30); x.lineTo(i + h * 0.4, h * 0.70); x.moveTo(i + h * 0.4, h * 0.30); x.lineTo(i, h * 0.70); x.stroke(); } roza(x, w, h, 260, 91, 0.7); }]);
  IT.push(['material', 0.40, 0.034, 1300, (x, w, h) => { cen(x, 'MATERIAL ELÉCTRICO · 112', w / 2, h / 2, h * 0.86, '#ece9e0', 700); roza(x, w, h, 200, 81, 0.6); }]);
  const AT = {}, WA = 1024; let atlas; { let X = 4, Y = 4, F = 0; const sitio = IT.map(([n, w, h, p]) => { const a = Math.ceil(w * p), b = Math.ceil(h * p); if (X + a + 4 > WA) { X = 4; Y += F + 6; F = 0; } const s = [X, Y, a, b]; X += a + 6; F = Math.max(F, b); return s; }), HA = Math.pow(2, Math.ceil(Math.log2(Y + F + 4))), [c, x] = lienzo(WA, HA);
    IT.forEach(([n, w, h, , dib], i) => { const [a, b, q, r] = sitio[i], [cc, xx] = lienzo(q, r); dib(xx, q, r); x.drawImage(cc, a, b); AT[n] = { w, h, u0: a / WA, u1: (a + q) / WA, v1: 1 - b / HA, v0: 1 - (b + r) / HA }; }); atlas = tx(c, true, false); }

  // ================================================================ materiales, con sus rincones oscuros y su polvo
  // cada grupo (hornacina, piezas, puerta, arcón) tiene su mapa de luz: B lleva la posición local a (u, v, altura)
  const grupo = B => ({ tOc: { value: null }, uB: { value: B }, uPu: { value: new THREE.Vector4(0, 0, 0, 0) }, tRu: { value: tRu }, uK: { value: 1 }, uLin: { value: new THREE.Vector4(0, 0, 0, 0) }, uCla: { value: new THREE.Vector3() }, uLc: { value: new THREE.Vector3() } });
  const viste = (m, U, { polvo = 0.35, encima = 0.5, var: va = 0.12, dir = 0.75, metros = 0, espejo = false, orden = 0 } = {}) => { const uSu = { value: new THREE.Vector4(polvo, encima, va, dir) }; m.vertexColors = true; m.userData.metros = metros; m.userData.orden = orden;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uSu, uCi });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aF; varying vec3 vP, vN0; varying float vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN0 = normal; vF = aF;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vN0; varying float vF; uniform sampler2D tOc, tRu; uniform mat4 uB; uniform vec4 uPu, uSu, uLin; uniform vec3 uLc, uCla; uniform float uK; uniform vec3 uCi[6]; vec3 cieloDe(vec3 n){ vec3 q = n * n; return q.x * (n.x > 0.0 ? uCi[0] : uCi[1]) + q.y * (n.y > 0.0 ? uCi[2] : uCi[3]) + q.z * (n.z > 0.0 ? uCi[4] : uCi[5]); }')
        .replace('#include <lights_fragment_maps>', `iblIrradiance += cieloDe(inverseTransformDirection(geometryNormal, viewMatrix)); ${espejo ? 'radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);' : 'radiance += 0.3183 * cieloDe(inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix));'}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float pa = 2.6 * smoothstep(0.75, 0.15, abs((uB * vec4(vN0, 0.0)).z)); vec3 p1 = vP + vN0 * vec3(0.006, 0.006, 0.0); if (uCla.x > 0.0 && vP.z < 2.02 && abs(vP.x) < 0.405) p1.xy = clamp(p1.xy, vec2(-uCla.x, uCla.y), uCla.xz); vec4 oc = texture2D(tOc, (uB * vec4(p1, 1.0)).xy, 0.6 + pa); vec4 en = 1.0 - smoothstep(0.066, 0.082, abs(vP.x - vec4(${ORDEN.map(n => HUECO[n].toFixed(4)).join(',')}))); vec2 os = texture2D(tOc, (uB * vec4(p1, 1.0)).xy, 2.1 + pa).ba; float so = mix(os.y, os.x, vF), ao = mix(mix(oc.r, oc.g, dot(en, uPu)), 0.45 + 0.55 * oc.r, vF) * uK; ao = 0.16 + 0.84 * pow(ao, 0.80);
          vec4 r1 = texture2D(tRu, vP.xy * 1.9 + vP.z * vec2(1.3, 0.7)), r2 = texture2D(tRu, vP.xy * 7.3 + vP.z * vec2(3.1, 5.7));
          float suc = clamp(uSu.x * smoothstep(0.95, 0.25, ao + 0.7 * (r1.g - 0.5)) * (0.55 + 0.9 * r2.g) + uSu.y * smoothstep(0.25, 0.9, vN0.y) * (0.35 + r1.g), 0.0, 0.88);
          diffuseColor.rgb *= 1.0 + uSu.z * (1.4 * (r1.g - 0.5) + 0.9 * (r2.r - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.235, 0.195, 0.150) * (0.75 + 0.6 * r2.r), suc);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(roughnessFactor + 0.22 * (r1.g - 0.5) + 0.12 * (r2.r - 0.5), 0.95, suc), 0.08, 1.0);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - suc;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= mix(ao, 1.0, 0.1); { float d = mix(1.0, ao, uSu.w); reflectedLight.directDiffuse *= d; reflectedLight.directSpecular *= d; }\n          // el foco del casco de quien trabaja en la caja: pintado aquí (no es una luz de three)\n          if (uLin.w > 0.0) { vec3 q = uLin.xyz - vP, l = normalize(q); float e = uLc.z > 0.0 ? 1.0 - smoothstep(0.10, 0.92, length(vP.xy - uLc.xy)) : 1.0, c = uLin.w * e * mix(ao, 1.0, 0.45) * (0.20 + 0.80 * so); vec3 L2 = normalize((viewMatrix * vec4(l, 0.0)).xyz), Vv = normalize(vViewPosition); float nl = max(dot(normal, L2), 0.0), nh = max(dot(normal, normalize(L2 + Vv)), 0.0), a2 = pow(max(roughnessFactor, 0.12), 4.0), dd = nh * nh * (a2 - 1.0) + 1.0;\n            vec3 co = vec3(1.0, 0.95, 0.86) * c * nl; reflectedLight.directDiffuse += co * diffuseColor.rgb * (1.0 - metalnessFactor * 0.85); reflectedLight.directSpecular += co * mix(vec3(0.04), diffuseColor.rgb, metalnessFactor) * min(a2 / (dd * dd) * 0.25, 5.0); }'); };
    m.customProgramCacheKey = () => 'caja' + espejo; return m; };
  const std = o => new THREE.MeshStandardMaterial(o), mats = (U, k = {}) => ({
    plast: viste(std({ roughness: 0.52, normalMap: tGrano, normalScale: new THREE.Vector2(0.22, 0.22) }), U, { polvo: 0.34, encima: 0.5, metros: 0.06, orden: -0.3, ...k }),
    liso: viste(std({ roughness: 0.44 }), U, { polvo: 0.30, encima: 0.45, orden: -0.35, ...k }),
    metal: viste(std({ roughness: 0.30, metalness: 1 }), U, { polvo: 0.16, encima: 0.25, var: 0.22, espejo: true, orden: -0.4, ...k }),
    galv: viste(std({ roughness: 0.50, metalness: 0.42, map: tGalv }), U, { polvo: 0.30, encima: 0.4, var: 0.2, metros: 0.16, espejo: true, orden: -0.2, ...k }),
    pega: viste(std({ roughness: 0.55, map: atlas, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), U, { polvo: 0.22, encima: 0, var: 0.10, ...k }),
  });
  // el mapa de luz de un grupo: alturas de lo montado (vistas a lo largo de w) y, de ellas, cuánto cielo llega. con2: segundo montaje (las piezas puestas), al canal G
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); pant.frustumCulled = false;
  function hornea(U, w, h, met, piso, grupos1, grupos2 = null, grupos3 = null, { zm = 99, foco = null } = {}) {                                        // met: [ancho, alto] en metros que abarca el mapa
    const B = U.uB.value, cam = new THREE.Camera(), alturas = grupos => { const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), sc = new THREE.Scene();
      for (const g of grupos) { g.updateMatrixWorld(true); const inv = g.userData.enPieza ? new THREE.Matrix4() : g.matrixWorld.clone().invert(); g.traverse(o => { if (!o.isMesh || o.material.transparent || (g.userData.sinFlota && o.userData.flota)) return; const q = new THREE.Mesh(o.geometry, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { m: { value: B.clone().multiply(inv).multiply(o.matrixWorld) } }, vertexShader: `uniform mat4 m; varying float z; void main(){ vec3 q = (m * vec4(position, 1.0)).xyz; z = q.z; gl_Position = vec4(q.xy * 2.0 - 1.0, -(q.z - ${(piso).toFixed(3)}) / 1.2, 1.0); }`, fragmentShader: 'varying float z; void main(){ gl_FragColor = vec4(z, 0.0, 0.0, 1.0); }' })); q.frustumCulled = false; sc.add(q); }); }
      renderer.setRenderTarget(rt); renderer.setClearColor(new THREE.Color(piso, 0, 0), 1); renderer.clear(); renderer.render(sc, cam); return rt; };
    const a0 = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), so = renderer.shadowMap.autoUpdate; renderer.autoClear = false; const A = alturas(grupos1), C = grupos2 ? alturas(grupos2) : A, D = grupos3 ? alturas(grupos3) : A;
    const out = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    pant.material = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: A.texture }, c: { value: C.texture }, d: { value: D.texture }, e: { value: new THREE.Vector2(1 / met[0], 1 / met[1]) }, f: { value: foco ? foco.clone().applyMatrix4(B) : new THREE.Vector3() } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 u; uniform sampler2D a, c, d; uniform vec2 e; uniform vec3 f; float az(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); } float luz(sampler2D s){ const int ND = 12; float z = min(texture2D(s, u).r, ${zm.toFixed(4)}) + 0.0015, q = 0.0, a0 = az(gl_FragCoord.xy); for (int i = 0; i < ND; i++) { float g = (float(i) + a0) * 0.5235988, h = 0.0, r = 0.0035; vec2 w = vec2(cos(g), sin(g)) * e; for (int j = 0; j < 11; j++) { h = max(h, (texture2D(s, clamp(u + w * r, 0.001, 0.999)).r - z) / r); r *= 1.62; } q += 1.0 / (1.0 + h * h); } return q / float(ND); } float som(float z0){ if (z0 > 2.045) return 1.0; float z = z0 + 0.003, q = 0.0; vec2 cel = mod(floor(gl_FragCoord.xy), 4.0); float a0 = (cel.x + 4.0 * cel.y + 0.5) / 16.0; a0 = fract(a0 * 7.0);
        for (int i = 0; i < 6; i++) { float g = (float(i) + a0) * 1.0472; vec3 l = f + vec3(cos(g) * 0.05 * e.x, sin(g) * 0.05 * e.y, 0.0) - vec3(u, z); float tm = min(1.0, (2.13 - z) / l.z), b = 1.0;
          for (int j = 0; j < 26; j++) { float k = (float(j) + a0 * 0.8 + 0.15) / 26.0 * tm, zr = z + l.z * k; vec2 p = clamp(u + l.xy * k, 0.001, 0.999); float hd = texture2D(d, p).r; if (texture2D(a, p).r > zr || (hd > zr && hd - 0.030 < zr)) { b = 0.0; break; } } q += b; } return q / 6.0; } void main(){ gl_FragColor = vec4(luz(a), ${grupos2 ? 'luz(c)' : '0.0'}, ${foco ? 'som(texture2D(d, u).r), som(texture2D(a, u).r)' : '1.0, 1.0'}); }` });
    const sc = new THREE.Scene(); sc.add(pant); renderer.setRenderTarget(out); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); renderer.autoClear = a0; renderer.shadowMap.autoUpdate = so; A.dispose(); if (C !== A) C.dispose(); if (D !== A) D.dispose(); U.tOc.value = out.texture; }

  const uCi = { value: Array.from({ length: 6 }, () => V()) }; { const { data, width: w, height: h } = E.hdr.image, p = 8, c1 = Math.cos(E.rot), s1 = Math.sin(E.rot), ej = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)], d = V(); for (let y = p / 2; y < h; y += p) { const th = (0.5 - y / h) * Math.PI, dO = (2 * Math.PI / w * p) * (Math.PI / h * p) * Math.cos(th); for (let x = p / 2; x < w; x += p) { const ph = (x / w - 0.5) * 2 * Math.PI, i = (y * w + x) * 4, a = Math.cos(th) * Math.cos(ph), e = Math.cos(th) * Math.sin(ph); d.set(a * c1 + e * s1, Math.sin(th), -a * s1 + e * c1); ej.forEach((n, k) => { const q = Math.max(0, d.dot(n)) * dO; uCi.value[k].x += data[i] * q; uCi.value[k].y += data[i + 1] * q; uCi.value[k].z += data[i + 2] * q; }); } } uCi.value.forEach(v => v.multiplyScalar(scene.environmentIntensity)); }
  let mat; const FOCO = V(0.60, 1.80, 3.30);                                                           // el foco del casco, respecto a la caja (x) y en metros del mundo (y, z)
  // ================================================================ LAS PIEZAS (ejes: origen en su centro, +Z la cara con la letra, +Y arriba)
  const uPi = {}; const PG = {};
  { const [AW, AH] = [0.14, 0.30]; for (const n of ORDEN) uPi[n] = grupo(new THREE.Matrix4().set(1 / AW, 0, 0, 0.5, 0, 1 / AH, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1));
    for (const n of ORDEN) { const q = new Monton(), az = n === 'N', m = mat = mats(uPi[n], { polvo: 0.10, encima: 0.10, var: az ? 0.08 : 0.06 }), fr = 0.0425, G1 = 0x2c2f33; m.plast.roughness = az ? 0.42 : 0.30; m.plast.normalScale.setScalar(az ? 0.16 : 0.08);
      if (!az) {                                                                                        // fusible de cuchilla: cuerpo cerámico blanco, tapas y cuchillas
        q.pon(m.plast, RB(0.086, 0.222, 0.060, 0.009, 3), 0xf3f0e8, 0, 0, fr - 0.030); for (const s of [-1, 1]) { q.pon(m.metal, RB(0.078, 0.004, 0.052, 0.0015, 1), 0xc9c9c4, 0, s * 0.1125, fr - 0.030); q.pon(m.metal, RB(0.007, 0.056, 0.055, 0.002, 1), 0xd8d6cf, 0, s * 0.097, -0.015); for (const X of [-0.030, 0.030]) q.pon(m.metal, CY(0.004, 0.003, 10), 0x9b9b97, X, s * 0.1155, fr - 0.030); }
        q.letra('pieF', 0, -0.0835, fr + 0.0004);
      } else {                                                                                          // el neutro: pletina maciza estañada, con el cuerpo y el asa azules
        q.pon(m.plast, RB(0.086, 0.220, 0.056, 0.010, 3), AZUL, 0, 0, fr - 0.028); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) q.pon(m.plast, RB(0.003, 0.150, 0.004, 0.0012, 1), AZUL, s * 0.0435, 0, -0.006 + i * 0.010);
        q.pon(m.metal, RB(0.036, 0.250, 0.009, 0.0025, 2), 0xdad8d0, 0, 0, 0.004); for (const s of [-1, 1]) q.pon(m.metal, RB(0.007, 0.052, 0.045, 0.002, 1), 0xd8d6cf, 0, s * 0.099, -0.020);
        q.letra('pieN', 0, -0.082, fr + 0.0004);
      }
      q.letra('cara' + n, 0, 0.0835, fr + 0.0004, 0, 0, az ? 0.92 : 1);
      // el asa: barra vertical de 0,11 en SIT.ASA, con sus dos patas y sus pies atornillados
      const ca = az ? AZUL : G1, za = ASA[2]; q.pon(m.plast, RB(0.026, 0.110, 0.024, 0.0095, 4), ca, 0, 0, za); for (const s of [-1, 1]) { q.pon(m.plast, RB(0.021, 0.017, za - fr + 0.002, 0.004, 2), ca, 0, s * 0.0455, (za + fr) / 2 - 0.001); q.pon(m.plast, RB(0.036, 0.021, 0.006, 0.0022, 2), ca, 0, s * 0.0455, fr + 0.002); for (const X of [-0.0135, 0.0135]) q.pon(m.metal, CZ(0.0025, 0.002, 8), 0x77797b, X, s * 0.0455, fr + 0.0055); }
      for (let i = -3; i <= 3; i++) q.pon(m.plast, RB(0.0268, 0.0035, 0.0245, 0.0095, 3), az ? AZUL2 : 0x232629, 0, i * 0.0085, za + 0.0004);
      PG[n] = q.monta(new THREE.Group());
    }
    for (const n of ORDEN) hornea(uPi[n], 128, 256, [AW, AH], -0.06, [PG[n]]); }

  // ================================================================ LA HORNACINA con su CGP
  const uHo = grupo(new THREE.Matrix4().set(1 / 1.16, 0, 0, 0.5, 0, 1 / 2.2, 0, 0.0227, 0, 0, 1, 0, 0, 0, 0, 1)), mh = mat = mats(uHo), HU = { x: 0.40, y0: 0.50, y1: 1.80 }, Zb = 1.80, Zf = 2.00, W = CAJA.ancho / 2, A = CAJA.alto / 2, Y = CAJA.y;       // Zb y Zf: fondo y boca de la caja
  mh.obra = R.pbr('fachada', { rough: 1, normal: 0.9, ao: false }); viste(mh.obra, uHo, { polvo: 0.32, encima: 0.45, var: 0.2, metros: 1.1, orden: -0.1 }); mh.piedra = R.pbr('hormigon', { rough: 1, normal: 1, ao: false }); viste(mh.piedra, uHo, { polvo: 0.25, encima: 0.4, var: 0.2, metros: 0.9 });
  const ho = new Monton(), Q = (...a) => ho.pon(...a), REV = 0xf3e6cb;
  { const w = HO.ancho / 2, Z = HO.z;
    Q(mh.obra, chapa([-w, w, 0.02, 2.0], [[-HU.x, HU.x, HU.y0, HU.y1]], 1.70, Z, 0.010, 3), REV); Q(mh.obra, new THREE.BoxGeometry(2 * w - 0.04, 1.9, 0.05), 0xb9ab93, 0, 1.0, 1.735);
    Q(mh.piedra, RB(2 * w, 0.30, 0.42, 0.012, 3), new THREE.Color(0xd6cbb8).multiplyScalar(3.2), 0, 0.15, Z - 0.195); Q(mh.piedra, RB(2 * w + 0.07, 0.065, 0.47, 0.014, 3), new THREE.Color(0xe0d6c4).multiplyScalar(3.4), 0, 2.0175, Z - 0.195);
    // el cerco metálico de la puerta, con sus pernos
    Q(mh.galv, chapa([-HU.x - 0.012, HU.x + 0.012, HU.y0 - 0.012, HU.y1 + 0.012], [[-HU.x + 0.016, HU.x - 0.016, HU.y0 + 0.016, HU.y1 - 0.016]], Z - 0.002, Z + 0.005, 0.0015, 1), 0xd6d8d8); Q(mh.galv, chapa([-HU.x, HU.x, HU.y0, HU.y1], [[-HU.x + 0.003, HU.x - 0.003, HU.y0 + 0.003, HU.y1 - 0.003]], Z - 0.045, Z + 0.001, 0.0005, 1), 0xb4b6b6);
    ho.letra('luz', 0, 1.888, Z + 0.004); Q(mh.galv, RB(0.168, 0.073, 0.004, 0.0015, 1), 0x8f9190, 0, 1.888, Z + 0.0015);
  }
  { // la caja de poliéster, sin su tapa: vaso, labio con la junta y las cuatro torretas de los tornillos
    const PO = 0xcdd0cc, PI = 0xc3c6c1; Q(mh.plast, RB(2 * W - 0.004, 2 * A - 0.004, 0.012, 0.004), PI, 0, Y, Zb + 0.006); Q(mh.plast, chapa([-W, W, Y - A, Y + A, 0.022], [[-W + 0.011, W - 0.011, Y - A + 0.011, Y + A - 0.011, 0.014]], Zb, Zf - 0.004, 0.002, 2), PO);
    Q(mh.plast, chapa([-W - 0.009, W + 0.009, Y - A - 0.009, Y + A + 0.009, 0.028], [[-W + 0.004, W - 0.004, Y - A + 0.004, Y + A - 0.004, 0.018]], Zf - 0.016, Zf, 0.003, 2), PO); Q(mh.plast, chapa([-W + 0.0045, W - 0.0045, Y - A + 0.0045, Y + A - 0.0045, 0.018], [[-W + 0.0105, W - 0.0105, Y - A + 0.0105, Y + A - 0.0105, 0.014]], Zf - 0.012, Zf - 0.005, 0.001, 1), 0x17181a);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (W - 0.026), y = Y + b * (A - 0.026); Q(mh.liso, CZ(0.0135, Zf - Zb - 0.02, 18), PO, x, y, (Zb + Zf) / 2 - 0.004); Q(mh.metal, CZ(0.0065, 0.004, 14), 0xb08a3c, x, y, Zf - 0.0125); Q(mh.liso, CZ(0.0036, 0.0045, 12), 0x0c0c0c, x, y, Zf - 0.012); }
    // dos carriles galvanizados atornillados al fondo: de ellos cuelgan las bases
    for (const s of [-1, 1]) { Q(mh.galv, RB(0.60, 0.028, 0.022, 0.002, 1), 0xd0d2d2, 0, Y + s * 0.150, Zb + 0.022); for (const a of [-1, 1]) { Q(mh.metal, CZ(0.0075, 0.005, 6), 0xaeb0b0, a * 0.313, Y + s * 0.150, Zb + 0.016); } }
  }
  // una pinza de cuchilla (sección en x, z): dos labios de cobre estañado que se juntan y se abren hacia fuera; EST: estañado
  const EST = 0xe0dacd, labio = s => { const P = []; const L = [[0.0185, 0], [0.0185, 0.003], [0.0140, 0.006], [0.0128, 0.012], [0.0130, 0.020], [0.0110, 0.028], [0.0072, 0.035], [0.0060, 0.041], [0.0072, 0.047], [0.0110, 0.052], [0.0165, 0.0550], [0.0195, 0.0555]], g = 0.0028;
    L.forEach(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); P.push([x, z, x - g * dz / l, Math.max(0.0002, z + g * dx / l)]); }); return P.map(q => [s * q[0], q[1]]).concat(P.map(q => [s * q[2], q[3]]).reverse()); };
  const HEX = (r, h, g = 0) => { const q = new THREE.CylinderGeometry(r, r, h, 6).rotateX(H).rotateZ(g).toNonIndexed(); q.computeVertexNormals(); return q; };
  const FO = (n, x) => { // la base de la pieza n, centrada en x
    const az = n === 'N', c0 = az ? AZUL2 : 0x4d5358, c1 = az ? AZUL : 0x5e656b, z0 = 1.932; Q(mh.plast, RB(0.128, 0.366, 0.090, 0.006, 3), c0, x, Y, z0 - 0.045); for (const s of [-1, 1]) Q(mh.plast, RB(0.0055, 0.330, 0.068, 0.002, 2), c1, x + s * 0.0612, Y, z0 + 0.028);
    Q(mh.plast, RB(0.076, 0.096, 0.016, 0.005, 3), c1, x, Y, z0 + 0.006); ho.letra('base' + n, x, Y, z0 + 0.0146); ho.letra(az ? 'datoN' : 'datoF', x, Y - 0.0625, z0 + 0.0004); for (const s of [-1, 1]) for (const l of [-1, 1]) for (let i = 0; i < 3; i++) Q(mh.plast, RB(0.013, 0.004, 0.005, 0.0015, 1), c1, x + l * 0.046, Y + s * (0.030 + 0.012 * i), z0);
    for (const s of [-1, 1]) { const yp = Y + s * 0.0985;
      for (const l of [-1, 1]) Q(mh.metal, perfil(labio(l), 0.044), EST, x, yp, z0); Q(mh.metal, RB(0.037, 0.046, 0.003, 0.001, 1), EST, x, yp, z0 + 0.0014); Q(mh.liso, RB(0.0165, 0.0445, 0.002, 0.0005, 1), 0x17130f, x, yp, z0 + 0.0034);
      for (const d of [-0.0095, 0.0095]) for (const l of [-1, 1]) Q(mh.metal, RB(0.0030, 0.0070, 0.036, 0.0012, 1), 0x6f7376, x + l * 0.0150, yp + d, z0 + 0.0235);      // los muelles de acero que aprietan
      for (const l of [-1, 1]) { Q(mh.liso, CZ(0.0078, 0.0012, 20), 0x101113, x + l * 0.036, yp, z0 + 0.0004); Q(mh.metal, HEX(0.0052, 0.004, l), 0xb4b6b6, x + l * 0.036, yp, z0 + 0.002); }
      // la pletina de conexión, su tornillo y el terminal del cable
      Q(mh.metal, RB(0.036, 0.066, 0.005, 0.0012, 1), EST, x, Y + s * 0.150, z0 + 0.003); Q(mh.metal, RB(0.030, 0.036, 0.0045, 0.002, 2), 0xcfc7b8, x, Y + s * 0.153, z0 + 0.008); const g = 0.4 + 0.5 * h1(x * 91 + s); Q(mh.metal, CZ(0.0142, 0.0022, 26), 0x9ea1a2, x, Y + s * 0.150, z0 + 0.0112); Q(mh.metal, HEX(0.0112, 0.0095, g), 0xc9b27a, x, Y + s * 0.150, z0 + 0.016); Q(mh.metal, CZ(0.0056, 0.019, 14), 0xa58a4e, x, Y + s * 0.150, z0 + 0.020);
      ho.f = 1; Q(mh.metal, CY(0.0098, 0.044, 18), 0xcfc7b8, x, Y + s * 0.191, z0 + 0.0145); for (const d of [-0.008, 0.006]) Q(mh.metal, CY(0.0102, 0.0045, 18), 0xa89f8f, x, Y + s * (0.193 + d), z0 + 0.0145); ho.f = 0; }
    // tornillos de la base
    for (const s of [-1, 1]) for (const l of [-1, 1]) Q(mh.metal, CZ(0.0046, 0.003, 14), 0x9fa2a2, x + l * 0.046, Y + s * 0.172, z0 + 0.001);
  };
  for (const n of ORDEN) FO(n, HUECO[n]);
  ho.f = 1; { // los cables: abajo, los cuatro que vienen de la calle (tres negros con su cinta y el azul); arriba, la línea del edificio
    const NE = 0x15161a, cinta = { R: 0x6b3a1c, S: 0x060607, T: 0x8c9094, N: AZUL }, arr = { R: 0x5a3018, S: 0x17181b, T: 0x83878b, N: AZUL }, r = 0.0118, za = 1.9465;
    for (const n of ORDEN) { const x = HUECO[n], az = n === 'N', c = az ? AZUL : NE, d = az ? 0 : 0.010 * (h1(x * 57) - 0.5), xg = x + (az ? 0 : -Math.sign(x) * 0.006);
      const ca = [[x, Y - 0.206, za], [x, Y - 0.236, za + 0.001], [x + d + (az ? 0 : Math.sign(x) * 0.007), Y - 0.300, 1.956], [xg, Y - 0.365, 1.947], [xg, Y - 0.430, 1.944], [xg, 0.40, 1.946]], cu = new THREE.CatmullRomCurve3(ca.map(p => V(...p)), false, 'centripetal'), en = y => { let a = 0, b = 1; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; cu.getPoint(m).y > y ? a = m : b = m; } return a; }, trozo = (y0, y1, e, c) => { const a = en(y0), b = en(y1); Q(mh.liso, tubo([0, 0.33, 0.67, 1].map(k => cu.getPoint(a + (b - a) * k).toArray()), r + e, 10, 18), c); };
      Q(mh.liso, tubo(ca, r), c); Q(mh.liso, CY(r + 0.0009, 0.026, 18), az ? AZUL2 : 0x1b1c1f, x, Y - 0.219, za); if (!az) { trozo(Y - 0.234, Y - 0.256, 0.0013, cinta[n]); trozo(Y - 0.249, Y - 0.2575, 0.0019, cinta[n]); trozo(0.820, 0.790, 0.0012, cinta[n]); }
      const b = 0.012 * (h1(x * 33 + 4) - 0.5); Q(mh.liso, tubo([[x, Y + 0.206, za], [x, Y + 0.236, za + 0.001], [x + b + Math.sign(x) * 0.004, Y + 0.298, 1.960], [x * 0.94, Y + 0.366, 1.944], [x * 0.90, Y + 0.44, 1.93], [x * 0.88, 1.795, 1.925]], r), arr[n]); Q(mh.liso, CY(0.021, 0.022, 24), 0x7d8184, x * 0.88, 1.789, 1.925); Q(mh.liso, CY(r + 0.0009, 0.026, 18), az ? AZUL2 : 0x1b1c1f, x, Y + 0.219, za);
      // conos pasacables, tubos de la acometida y bridas
      for (const [X, s, zc] of [[xg, -1, 1.946], [x * 0.94, 1, 1.943]]) { Q(mh.liso, CY(0.0235, 0.016, 24), 0x8a8e90, X, Y + s * (A + 0.007), zc); Q(mh.liso, s < 0 ? CY(0.0215, 0.030, 24, 0.0145) : CY(0.0145, 0.030, 24, 0.0215), 0x7d8184, X, Y + s * (A + 0.028), zc); Q(mh.liso, CY(0.0225, 0.012, 24), 0x8a8e90, X, Y + s * (A - 0.017), zc); }
      Q(mh.liso, CY(0.0255, 0.20, 26), 0x6a3a2c, xg, 0.545, 1.946); Q(mh.liso, CY(0.0290, 0.018, 26), 0x74422f, xg, 0.644, 1.946); Q(mh.liso, CY(0.0225, 0.003, 26), 0x0a0a0a, xg, 0.6525, 1.946);
      const br = (X, y0, z) => { Q(mh.liso, new THREE.TorusGeometry(r + 0.0010, 0.0014, 6, 22).rotateX(H), 0xd8d6cc, X, y0, z); Q(mh.plast, RB(0.0075, 0.006, 0.006, 0.001, 1), 0xd8d6cc, X + 0.004, y0, z + r + 0.002); }; br(x + d * 0.8, Y - 0.268, 1.952); br(x + b * 0.8, Y + 0.262, 1.954);
    }
    // la regleta con las cuatro etiquetas grabadas, debajo de cada hueco
    Q(mh.plast, RB(0.610, 0.044, 0.010, 0.003, 2), 0xb9bcb8, 0, Y - 0.302, 1.982); for (const s of [-1, 1]) { Q(mh.plast, RB(0.018, 0.030, 0.170, 0.003, 1), 0xb9bcb8, s * 0.296, Y - 0.302, 1.895); Q(mh.metal, CZ(0.005, 0.004, 14), 0xa9abab, s * 0.296, Y - 0.302, 1.988); } for (const n of ORDEN) ho.letra('placa' + n, HUECO[n], Y - 0.302, 1.9875);
    ho.letra('pegatina', 0.176, 0.770, 1.7615, 0, 0.05); ho.letra('pegatina', 0, 1.72, 1.7615, 0, -0.03);
    // en el suelo del nicho: arena, un trozo de cable y dos bridas cortadas
    Q(mh.piedra, RB(0.80, 0.012, 0.28, 0.004, 1), 0x9d9484, 0, 0.504, 1.90);
  }
  uHo.uCla.value.set(HU.x - 0.022, HU.y0 + 0.022, HU.y1 - 0.022); ho.f = 0; const HOG = ho.monta(new THREE.Group());

  // ---------------------------------------------------------------- la puerta (en sus ejes: centro de la chapa, la cara de fuera a +Z)
  const PW = 0.784, PH = 1.284, uPu = grupo(new THREE.Matrix4().set(-1 / 0.9, 0, 0, 0.5, 0, 1 / 1.4, 0, 0.5, 0, 0, -1, 0, 0, 0, 0, 1)), mp = mat = mats(uPu, { polvo: 0.45, var: 0.3 });
  const puerta = sx => { const q = new Monton(); mat = mp; q.pon(mp.galv, chapa([-PW / 2, PW / 2, -PH / 2, PH / 2], [], -0.0015, 0.0005, 0.0005, 1), 0xdfe1e1);
    q.pon(mp.galv, chapa([-PW / 2, PW / 2, -PH / 2, PH / 2], [[-PW / 2 + 0.002, PW / 2 - 0.002, -PH / 2 + 0.002, PH / 2 - 0.002]], -0.026, 0, 0.0005, 1), 0xd2d4d4); q.pon(mp.galv, chapa([-PW / 2, PW / 2, -PH / 2, PH / 2], [[-PW / 2 + 0.018, PW / 2 - 0.018, -PH / 2 + 0.018, PH / 2 - 0.018]], -0.027, -0.025, 0.0005, 1), 0xd2d4d4);
    for (const y of [-0.30, 0.30]) { q.pon(mp.galv, RB(PW - 0.04, 0.060, 0.018, 0.004, 2), 0xcfd1d1, 0, y, -0.010); for (const x of [-0.30, 0, 0.30]) q.pon(mp.metal, CZ(0.004, 0.003, 10), 0xa8aaaa, x, y, -0.020); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = s * (0.46 + i * 0.026); q.pon(mp.galv, RB(0.30, 0.013, 0.016, 0.005, 2), 0xc6c8c8, 0, y, 0.004); q.pon(mp.plast, RB(0.29, 0.006, 0.001, 0.0002, 1), 0x0b0b0c, 0, y - 0.004, -0.0022); }
    q.letra('senal', 0, 0.02, 0.0012); q.letra('aviso', 0, 0.0, -0.0022, Math.PI);
    const xl = sx * (PW / 2 - 0.055); q.pon(mp.metal, CZ(0.015, 0.022, 20), 0xa9abab, xl, 0, 0.002); q.pon(mp.plast, CZ(0.007, 0.004, 3), 0x101010, xl, 0, 0.0125); q.pon(mp.metal, RB(0.020, 0.075, 0.004, 0.001, 1), 0x9b9d9d, xl, 0, -0.030); for (const s of [-1, 1]) q.pon(mp.metal, CY(0.004, PH / 2 - 0.05, 10), 0x9b9d9d, xl, s * PH / 4, -0.028);
    for (const y of [-0.48, 0, 0.48]) q.pon(mp.metal, CY(0.007, 0.075, 14), 0x9a9c9c, -sx * (PW / 2 + 0.004), y, 0.002);
    const g = q.monta(new THREE.Group()), eje = new THREE.Group(); g.position.set(sx * (PW / 2 + 0.004), (HU.y0 + HU.y1) / 2, 0); eje.add(g); eje.position.set(-sx * (HU.x + 0.002), 0, HO.z + 0.012); eje.rotation.y = -sx * HO.giro * Math.PI / 180; return [eje, g]; };

  // ================================================================ EL ARCÓN (ejes: el centro de su base en el suelo)
  const uAr = grupo(new THREE.Matrix4().set(1 / 1.6, 0, 0, 0.5, 0, 1 / 1.0, 0, 0.05, 0, 0, 1, 0, 0, 0, 0, 1)), uAl = grupo(new THREE.Matrix4().set(1 / 1.6, 0, 0, 0.5, 0, 0, -1 / 0.7, 0.5, 0, 1, 0, 0, 0, 0, 0, 1)), ma = mat = mats(uAr, { polvo: 0.30, encima: 0.12, var: 0.16 });
  const yT = ARCON.alto - 0.008, yS = 0.655;
  const tRoja = (() => { const w = 1024, h = 1024, e = w / 1.4, X = v => (v / 1.4 + 0.5) * w, Yy = v => h - v * e, [c, x] = lienzo(w, h); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);      // 1,4 m de lado: (x, y) del frente del arcón
    for (let i = 0; i < 60; i++) { const a = h1(i + 13) * w, b = Yy(0.85 * h1(i + 23)), l = 40 + 120 * h1(i + 33), g = x.createRadialGradient(a, b, 0, a, b, l), k = h1(i + 43) > 0.5; g.addColorStop(0, k ? 'rgba(120,96,84,0.16)' : 'rgba(255,190,170,0.16)'); g.addColorStop(1, 'rgba(160,130,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    { const q = x.createLinearGradient(0, Yy(0.07), 0, Yy(0.34)); q.addColorStop(0, 'rgba(120,100,84,0.34)'); q.addColorStop(0.4, 'rgba(130,110,94,0.14)'); q.addColorStop(1, 'rgba(130,110,94,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }      // el polvo de la calle, abajo
    const raya = (a, b, l, g, o) => { x.strokeStyle = h1(l * 7 + a) > 0.5 ? `rgba(62,42,38,${o})` : `rgba(255,216,204,${o})`; x.lineWidth = 0.6 + 1.3 * h1(a + b); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l * 0.5, b + l * g * 0.4, a + l, b + l * g); x.stroke(); }; for (let i = 0; i < 240; i++) raya(h1(i) * w, Yy(0.08 + 0.76 * h1(i + 300)), 8 + 130 * h1(i + 600) ** 3, (h1(i + 800) - 0.5) * 0.8, 0.12 + 0.4 * h1(i + 70));
    const salta = (a, b, r, i) => { x.fillStyle = `rgba(${h1(i + 3) > 0.35 ? '88,84,82' : '52,38,34'},${0.45 + 0.5 * h1(i + 5)})`; x.beginPath(); for (let k = 0; k < 7; k++) { const g = k / 7 * 6.283, q = r * (0.55 + 0.7 * h1(i * 7 + k)); x[k ? 'lineTo' : 'moveTo'](a + q * 1.5 * Math.cos(g), b + q * Math.sin(g)); } x.closePath(); x.fill(); };
    for (let i = 0; i < 90; i++) salta(h1(i + 11) * w, Yy(0.08 + 0.76 * h1(i + 44)), 0.8 + 2.4 * h1(i + 77) ** 2, i); for (const s of [-1, 1]) for (let i = 0; i < 70; i++) { const p = h1(i + 211 + s) * 4, k = p % 1, xx = p < 1 ? -0.118 : p < 2 ? 0.118 : (k - 0.5) * 0.22, yy = p < 2 ? 0.17 + 0.38 * k : p < 3 ? 0.168 : 0.552; if (h1(i + 97) > 0.45) salta(X(s * 0.475 + xx), Yy(yy), 1 + 3.6 * h1(i + 311) ** 2, i + 500); }
    for (let i = 0; i < 120; i++) { const y = [0.110, yS - 0.030, yS + 0.034, yT - 0.026][Math.floor(4 * h1(i + 401))]; salta(X((h1(i + 421) - 0.5) * 1.3), Yy(y), 0.9 + 3.2 * h1(i + 441) ** 2, i + 900); } const q = tx(c); q.offset.x = 0.5; return q; })();
  ma.metal.metalness = 0.62; ma.metal.roughness = 0.42; ma.roja = viste(std({ roughness: 0.34, map: tRoja, normalMap: tGrano, normalScale: new THREE.Vector2(0.05, 0.05) }), uAr, { polvo: 0.30, encima: 0.10, var: 0.14, metros: 1.4, espejo: true });
  const tGoma = normalDe(128, (u, v) => Math.pow(0.5 + 0.5 * Math.cos(v * 2 * Math.PI * 8), 0.6) * 1.6, 1.4); ma.goma = viste(std({ roughness: 0.78, normalMap: tGoma, normalScale: new THREE.Vector2(0.8, 0.8) }), uAl, { polvo: 0.10, encima: 0.10, var: 0.12, metros: 0.10 });
  const ar = new Monton(), aw = ARCON.ancho / 2, ad = ARCON.fondo / 2, ROJO = new THREE.Color(0xc01d15).multiplyScalar(1.15);
  { const AL = 0xe4e6e6; ar.pon(ma.roja, RB(2 * aw - 0.020, yS - 0.085, 2 * ad - 0.020, 0.010, 3), ROJO, 0, (yS + 0.075) / 2, 0); ar.pon(ma.roja, RB(2 * aw - 0.014, yT - yS - 0.008, 2 * ad - 0.014, 0.012, 3), ROJO, 0, (yT + yS + 0.004) / 2, 0); ar.pon(ma.plast, RB(2 * aw - 0.040, 0.03, 2 * ad - 0.04, 0.002, 1), 0x101011, 0, yS, 0);
    // relieves embutidos de la chapa
    for (const x of [-0.475, 0.475]) ar.pon(ma.roja, chapa([x - 0.125, x + 0.125, 0.16, 0.56, 0.03], [[x - 0.110, x + 0.110, 0.175, 0.545, 0.022]], ad - 0.0125, ad - 0.006, 0.003, 2), ROJO);
    // cantos de aluminio con remaches y cantoneras de acero
    const L = (g, ...p) => ar.pon(ma.galv, g, AL, ...p); for (const s of [-1, 1]) { for (const y of [0.095, yS - 0.014, yS + 0.018, yT - 0.012]) L(RB(2 * aw - 0.02, 0.026, 0.004, 0.0015, 1), 0, y, s * (ad - 0.007)); L(RB(2 * aw - 0.02, 0.004, 0.026, 0.0015, 1), 0, yT - 0.0005, s * (ad - 0.019)); for (const k of [-1, 1]) { L(RB(0.028, yS - 0.09, 0.004, 0.0015, 1), k * (aw - 0.021), (yS + 0.08) / 2, s * (ad - 0.007)); L(RB(0.004, yS - 0.09, 0.028, 0.0015, 1), k * (aw - 0.007), (yS + 0.08) / 2, s * (ad - 0.021)); L(RB(0.028, yT - yS, 0.004, 0.0015, 1), k * (aw - 0.018), (yT + yS) / 2, s * (ad - 0.005));
      for (const y of [0.118, yS - 0.030, yS + 0.034, yT - 0.030]) ar.pon(ma.metal, RB(0.064, 0.060, 0.064, 0.010, 3), 0xbabdbf, k * (aw - 0.029), y, s * (ad - 0.029)); } }
    for (let i = 0; i < 13; i++) for (const y of [0.095, yS - 0.014, yS + 0.018, yT - 0.012]) ar.pon(ma.metal, CZ(0.0036, 0.003, 10), 0x9fa2a4, (i / 12 - 0.5) * (2 * aw - 0.20), y, ad - 0.0045);
    // dos cierres de palanca, la aldabilla del centro y las asas
    for (const x of [-0.40, 0.40]) { ar.pon(ma.metal, RB(0.062, 0.070, 0.008, 0.003, 2), 0xb4b7b9, x, yS - 0.045, ad); ar.pon(ma.metal, RB(0.062, 0.040, 0.008, 0.003, 2), 0xb4b7b9, x, yS + 0.036, ad + 0.001); ar.pon(ma.metal, RB(0.030, 0.085, 0.009, 0.0035, 2), 0xd0d3d4, x, yS - 0.012, ad + 0.010); ar.pon(ma.metal, CY(0.006, 0.046, 12).rotateZ(H), 0x9a9d9f, x, yS - 0.052, ad + 0.010); for (const a of [-0.023, 0.023]) for (const y of [yS - 0.072, yS + 0.047]) ar.pon(ma.metal, CZ(0.0036, 0.003, 10), 0x85888a, x + a, y, ad + 0.005); }
    ar.pon(ma.metal, RB(0.034, 0.075, 0.005, 0.002, 2), 0xaeb1b3, 0, yS - 0.004, ad + 0.002); ar.pon(ma.metal, new THREE.TorusGeometry(0.009, 0.0028, 8, 20).rotateY(H), 0x9a9d9f, 0, yS - 0.022, ad + 0.009);
    for (const s of [-1, 1]) { ar.pon(ma.metal, RB(0.006, 0.09, 0.19, 0.002, 1), 0xb4b7b9, s * (aw - 0.006), 0.44, 0); ar.pon(ma.liso, tubo([[s * aw, 0.45, -0.07], [s * (aw + 0.034), 0.415, -0.062], [s * (aw + 0.036), 0.41, 0.062], [s * aw, 0.45, 0.07]], 0.0085, 24, 10), 0x17181a); for (const z of [-1, 1]) ar.pon(ma.plast, RB(0.11, 0.085, 0.10, 0.012, 2), 0x141517, s * (aw - 0.09), 0.0425, z * (ad - 0.08)); }
    ar.letra('banda', 0, 0.215, ad - 0.0088); ar.letra('bomberos', 0, 0.400, ad - 0.0092); ar.letra('material', 0, 0.300, ad - 0.0092);
    ar.pon(ma.goma, RB(2 * aw - 0.035, 0.008, 2 * ad - 0.014, 0.003, 2), 0x9a9da0, 0, ARCON.alto - 0.004, 0.004);
  }
  const ARG = ar.monta(new THREE.Group()); ARG.position.set(ARCON.x, 0, ARCON.z); G.add(ARG);

  // ================================================================ montaje: cada casa, su hornacina (comparten geometría), su puerta y sus cuatro piezas
  const K = {}, yAr = ARCON.alto + 0.110;                                                           // en el arcón, las cuchillas se hunden en la goma
  for (const [id, c] of [['A', SIT.CAJA_A], ['B', SIT.CAJA_B]]) {
    const g = new THREE.Group(), sx = -HO.abre[id]; g.position.x = c.x; for (const o of HOG.children) { const q = new THREE.Mesh(o.geometry, o.material); q.castShadow = o.castShadow; q.receiveShadow = true; q.renderOrder = o.renderOrder; g.add(q); }
    const [eje, hoja] = puerta(sx); g.add(eje); G.add(g); const pz = {}; for (const n of ORDEN) { const q = PG[n].clone(true); q.matrixAutoUpdate = false; pz[n] = q; G.add(q); } K[id] = { c, g, pz, hoja };
  }
  const uno = V(1, 1, 1);
  // al volver la luz, las cuatro piezas ya están puestas en la caja B (S.TB.puestas); en el arcón se quedan sus copias hasta que sale de cuadro, para que no se las vea desaparecer
  const COPIA = new THREE.Group(); COPIA.name = 'piezas_arcon'; for (const n of ORDEN) { const q = PG[n].clone(true); q.position.set(ARCON.x + EN_ARCON[n], yAr, ARCON.z); q.rotation.y = 0.05 * Math.sin(ORDEN.indexOf(n) * 2.3 + 1); COPIA.add(q); } COPIA.visible = false; G.add(COPIA);
  // dónde está la pieza n de esa casa en el instante t
  function mPieza(casa, n, t) {
    const c = casa === 'A' ? SIT.CAJA_A : SIT.CAJA_B, f = S.fuera(casa, n, t), p = SIT.hueco(c, n);
    if (f <= 0) return { M: new THREE.Matrix4().makeTranslation(...p), donde: 'caja' };
    const quien = casa === 'A' ? M.novato : M.veterana, a = quien && quien.agarre ? quien.agarre(casa === 'A' ? 'N' : n, t) : null; if (a) return { M: a, donde: 'mano' };
    if (f < 1) return { M: new THREE.Matrix4().makeTranslation(p[0], p[1] + 0.0015 * Math.sin(f * 9), p[2] + 0.04 * (f < 0.35 ? 0.18 * f / 0.35 : 0.18 + 0.82 * sm(0.35, 1, f))), donde: 'sale' };
    if (casa === 'A') { const q = P('novatoPieza', t); return q ? { M: new THREE.Matrix4().compose(q, new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.10, 0.10, 0.12)), uno), donde: 'mano' } : null; }
    if (t >= T.y8 - 0.6) return { M: new THREE.Matrix4().compose(V(ARCON.x + EN_ARCON[n], yAr, ARCON.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.05 * Math.sin(ORDEN.indexOf(n) * 2.3 + 1), 0)), uno), donde: 'arcon' };
    return null;
  }
  // los mapas de luz: la hornacina, sin piezas y con ellas; la puerta (por dentro); el arcón, de frente y desde arriba (con las piezas encima)
  { const g = new THREE.Group(); HOG.children.forEach(o => g.add(o.clone())); const pz = []; for (const n of ORDEN) { const q = PG[n].clone(true); q.position.set(HUECO[n], CAJA.y, CAJA.z); q.userData.enPieza = true; pz.push(q); } const todo = g.clone(); g.userData.sinFlota = true; hornea(uHo, 672, 1280, [1.16, 2.2], 1.72, [g], [g, ...pz], [todo], { foco: FOCO });
    const h = K.B.hoja.clone(); h.position.set(0, 0, 0); hornea(uPu, 256, 384, [0.9, 1.4], 0, [h]);
    const a = new THREE.Group(); ARG.children.forEach(o => a.add(o.clone())); hornea(uAr, 768, 512, [1.6, 1.0], 0, [a]); const sobre = ORDEN.map(n => { const q = PG[n].clone(true); q.position.set(EN_ARCON[n], yAr, 0); q.userData.enPieza = true; return q; }); hornea(uAl, 512, 256, [1.6, 0.7], ARCON.alto - 0.05, [a, ...sobre], null, null, { zm: ARCON.alto }); }

  const vf = V(), mi = new THREE.Matrix4();
  function set(t, cam) {
    const x = cam ? cam.position.x : 0, U = uHo.uPu.value, cual = x < -2 ? 'A' : 'B'; ORDEN.forEach((n, i) => U.setComponent(i, 1 - S.fuera(cual, n, t)));
    for (const id of ['A', 'B']) { const k = K[id], ve = id === 'A' ? x < 3 : x > -7; k.g.visible = ve; for (const n of ORDEN) { const q = ve && mPieza(id, n, t); k.pz[n].visible = !!q; if (q) { k.pz[n].matrix.copy(q.M); k.pz[n].matrixWorldNeedsUpdate = true; } } }
    for (const n of ORDEN) uPi[n].uK.value = S.fuera(cual, n, t) > 0.5 ? 1 : 0.9;
    ARG.visible = x > 1; COPIA.visible = ARG.visible && t > S.TB.puestas && t < S.TB.casa - 0.5;
    // el foco del casco: en B, mientras se trabaja y mientras se enseña la caja; en A, más flojo (ese equipo va con prisa)
    { const k = (cual === 'B' ? 1.55 : 0.55) * (cual === 'B' ? sm(S.TB.examen, T.primero4, t) * (1 - sm(T.y7, T.y7 + 0.5, t)) : 1); uHo.uLin.value.set(FOCO.x, FOCO.y, FOCO.z, k); uHo.uLc.value.set(0, 1.22, 1);
      { const h = K[cual].hoja; h.updateWorldMatrix(true, false); vf.set(FOCO.x + K[cual].c.x, FOCO.y, FOCO.z).applyMatrix4(mi.copy(h.matrixWorld).invert()); uPu.uLin.value.set(vf.x, vf.y, vf.z, 0.35 * k); }
      for (const n of ORDEN) { const u = uPi[n], q = mPieza(cual, n, t); if (!q) continue; const d = q.donde === 'caja' ? 0 : Math.hypot(q.M.elements[12] - K[cual].c.x, q.M.elements[13] - CAJA.y, q.M.elements[14] - CAJA.z); vf.set(FOCO.x + K[cual].c.x, FOCO.y, FOCO.z).applyMatrix4(mi.copy(q.M).invert()); u.uLin.value.set(vf.x, vf.y, vf.z, k * (1 - sm(0.3, 1.0, d))); } }
  }
  return { G, set, mPieza, ancla(k, t) { const m = /^pieza_([NRST])$/.exec(k); if (!m) return null; const q = mPieza('B', m[1], t); return q ? new THREE.Vector3().setFromMatrixPosition(q.M).toArray() : null; } };
}
