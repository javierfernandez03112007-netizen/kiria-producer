// EL POSTE DE PRECIOS (donde se vende): tótem de aluminio con dos lamas que giran sobre su eje, marcador de LED y pie con pictogramas. De cara a +Z.
//   const P = makePoste(R, { S, T, FB });  P.G (ya colocado en POSTE)  ·  P.set(t)
// ANTES: surtidor y «24 H» · «GASOLINA» · «1,49 €».  DESPUÉS: «ÉLITE BOMBEROS» (placa dorada) · «TEMARIO» · «75 €».
// Tiempos: cada lama acelera, da en el tope y rebota (la de arriba llega en TB.gira + 0,42; la de abajo en + 0,55, cuando S.poste = 1). El marcador se APAGA
// («1,49 €» no puede quedarse encendido debajo de ÉLITE BOMBEROS) en cuanto se nombra el temario, antes de que vuelen las placas; con las lamas ya girando se
// enciende con los rodillos corriendo, tan borrosos que no se lee ningún número, y se clavan de uno en uno: el 7 al 70 % y el 5 en S.cifra = 1, con golpe y
// destello: el único precio que se lee es 75 €. El remate de arriba va oscuro y sin letras (franja de los subtítulos).
import * as THREE from 'three';
import { POSTE as PO } from './sitios.js';
import { V, TAU, cl, mx, sm, rnd, lienzo, texC, fbm, caja, cil, pieza, fundir, matLiso, letras, trazo } from './gasolinera_kit.js';

const W = PO.a, A = W - 0.24, AN = 2048;                            // ancho total, ancho de lo que va entre los perfiles, píxeles de los lienzos
const LAMAS = [{ y0: 4.4, y1: 5.2, d: 0, dur: 0.42 }, { y0: 3.45, y1: 4.35, d: 0.1, dur: 0.45 }], LED = { y0: 2.1, y1: 3.4 }, LW = 2.0, LH = 1.2;
const sombraXY = [0.415 / 0.522, 0.743 / 0.522];                   // cuánto se corre una sombra en x y en −y por metro de relieve (sol de luz.js)

// ------------------------------------------------------------------ las cuatro caras de las lamas
function chapaPintada(x, w, h, c0, c1, s) {                          // esmalte: degradado suave, aguas y algo de mugre en los bordes
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const X = rnd(i + s) * w, l = 40 + 260 * rnd(i + s + 0.3); const q = x.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(40,34,26,${0.1 * rnd(i + s + 0.6)})`); q.addColorStop(1, 'rgba(40,34,26,0)'); x.fillStyle = q; x.fillRect(X, 0, 2 + 9 * rnd(i + s + 0.8), l); }
  const b = x.createLinearGradient(0, h, 0, h - 70); b.addColorStop(0, 'rgba(50,42,32,0.22)'); b.addColorStop(1, 'rgba(50,42,32,0)'); x.fillStyle = b; x.fillRect(0, h - 70, w, 70);
}
function oro(x, w, h) {                                              // latón cepillado: veta fina horizontal, reflejo ancho en diagonal
  const g = x.createLinearGradient(0, 0, 0, h); [[0, '#ffda72'], [0.32, '#ffcb45'], [0.62, '#f4ab2a'], [1, '#d9851a']].forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const y = rnd(i) * h, l = 200 + 1500 * rnd(i + 0.3), X = rnd(i + 0.6) * (w + 800) - 800; x.fillStyle = rnd(i + 0.8) < 0.5 ? `rgba(255,246,205,${0.05 + 0.1 * rnd(i + 0.9)})` : `rgba(120,70,12,${0.03 + 0.07 * rnd(i + 0.9)})`; x.fillRect(X, y, l, 1 + rnd(i + 0.7)); }
  const d = x.createLinearGradient(w * 0.15, 0, w * 0.62, h); d.addColorStop(0.2, 'rgba(255,255,235,0)'); d.addColorStop(0.5, 'rgba(255,253,232,0.36)'); d.addColorStop(0.8, 'rgba(255,255,235,0)'); x.fillStyle = d; x.fillRect(0, 0, w, h);
}
function caras(FB) {
  const px = AN / A, L = [];
  const texto = (x, s, X, Y, alto, ancho, col, al = 'center') => { x.font = '400 400px Bebas'; const m = x.measureText(s), a = m.actualBoundingBoxAscent, w = m.width; x.save(); x.translate(X, Y); x.scale(ancho ? ancho / w : alto / a, alto / a); x.fillStyle = col; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(s, 0, a / 2); x.restore(); };
  const hace = (h, f, rel) => { const H = Math.round(h * px), c = lienzo(AN, H); f(c.getContext('2d'), AN, H); return texC(c, { aniso: 8 }); };
  const marco = (x, w, h, col, g = 7) => { x.strokeStyle = col; x.lineWidth = g; x.beginPath(); x.roundRect(26, 26, w - 52, h - 52, 22); x.stroke(); };
  const tornillos = (x, w, h) => { for (const X of [58, w - 58]) for (const Y of [58, h - 58]) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.arc(X + 3, Y + 5, 15, 0, TAU); x.fill(); const g = x.createRadialGradient(X - 4, Y - 5, 1, X, Y, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8b8d90'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, 13, 0, TAU); x.fill(); x.strokeStyle = '#4c4e52'; x.lineWidth = 4; x.beginPath(); x.moveTo(X - 8, Y - 5); x.lineTo(X + 8, Y + 5); x.stroke(); } };
  const [h1, h2] = LAMAS.map(l => l.y1 - l.y0 - 0.02);
  const f1 = hace(h1, (x, w, h) => { chapaPintada(x, w, h, '#c4141c', '#a90d14', 3); marco(x, w, h, 'rgba(255,255,255,0.85)');
    x.save(); x.translate(w * 0.23, h * 0.5); x.scale(h / 100, h / 100); x.fillStyle = '#f7f6f2'; x.strokeStyle = '#f7f6f2'; x.beginPath(); x.roundRect(-24, -32, 32, 64, 5); x.fill(); x.fillRect(-29, 28, 42, 7); x.fillStyle = '#b5101a'; x.beginPath(); x.roundRect(-18, -25, 20, 18, 2); x.fill(); x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(8, 2); x.lineTo(14, 2); x.lineTo(14, 20); x.quadraticCurveTo(14, 26, 19.5, 26); x.quadraticCurveTo(25, 26, 25, 20); x.lineTo(25, -10); x.lineTo(15, -21); x.stroke(); x.restore();     // icono de surtidor
    texto(x, '24 H', w * 0.655, h * 0.5, h * 0.56, w * 0.5, '#f7f6f2'); });
  const f2 = hace(h2, (x, w, h) => { chapaPintada(x, w, h, '#f4f3ef', '#e4e2db', 9); marco(x, w, h, 'rgba(176,10,18,0.9)', 9); texto(x, 'GASOLINA', w / 2, h * 0.5, h * 0.60, w * 0.87, '#b00a12'); });
  // las letras de DESPUÉS tienen volumen; aquí, la chapa con la sombra que les echa el sol
  const g1 = letras(FB, 'ÉLITE BOMBEROS', { alto: 0.41, ancho: A - 0.2, fondo: 0.028, bisel: 0.004, sep: 0.03, curva: 10 }), g2 = letras(FB, 'TEMARIO', { alto: 0.62, ancho: A - 0.2, fondo: 0.036, bisel: 0.005, sep: 0.03, curva: 10 });
  const sombras = (x, w, h, g, rel, dy, k) => { for (const [d, b, a] of [[1, 5, k], [0.35, 2, k * 0.6]]) { x.save(); x.filter = `blur(${b}px)`; x.fillStyle = `rgba(30,12,4,${a})`; trazo(x, g, px, w / 2 + sombraXY[0] * rel * d * px, h / 2 - dy * px + sombraXY[1] * rel * d * px); x.restore(); } };
  const b1 = hace(h1, (x, w, h) => { oro(x, w, h); marco(x, w, h, 'rgba(92,52,8,0.75)', 6); tornillos(x, w, h); sombras(x, w, h, g1, 0.028, -0.035, 0.62); });
  const b2 = hace(h2, (x, w, h) => { chapaPintada(x, w, h, '#c9141c', '#a10b12', 5); const d = x.createLinearGradient(w * 0.2, 0, w * 0.7, h); d.addColorStop(0.25, 'rgba(255,190,170,0)'); d.addColorStop(0.5, 'rgba(255,190,170,0.13)'); d.addColorStop(0.75, 'rgba(255,190,170,0)'); x.fillStyle = d; x.fillRect(0, 0, w, h); marco(x, w, h, 'rgba(255,214,110,0.9)', 7); tornillos(x, w, h); sombras(x, w, h, g2, 0.036, 0, 0.6); });
  return [{ f: f1, b: b1, g: g1, dy: -0.035 }, { f: f2, b: b2, g: g2, dy: 0 }];
}

// ------------------------------------------------------------------ el marcador: matriz de LED ámbar (2 cm de paso). Los números son tiras que corren hacia arriba
const CW = 112, CH = 204, LLENO = 0.963;                              // píxeles de cada cifra · qué parte del paso ocupa la cifra cuando el marcador pone «75 €» (1,165 / 1,21)
function cifras() {                                                  // columna 0: 0–9 de arriba abajo · 1: «€» y «,» · 2 y 3: la misma tira de cifras corrida 0,24 y 0,95 cifras hacia arriba
  const cw = CW, ch = CH, H = ch * 10, c = lienzo(cw * 2, H), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, cw * 2, H); x.font = '400 262px Bebas'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineJoin = 'round';
  const pon = (s, col, fila, w = 100, e = 1.15) => { const m = x.measureText(s), l = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; x.save(); x.beginPath(); x.rect(col * cw, fila * ch, cw, ch); x.clip(); x.translate((col + 0.5) * cw, fila * ch + 102 + (e > 1.2 ? 72 : 92)); x.scale(Math.min(e, w / l), e > 1.2 ? 1.25 : 1); const dx = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2; x.fillText(s, dx, 0); x.strokeText(s, dx, 0); x.restore(); };
  for (let i = 0; i < 10; i++) pon(String(i), 0, i); pon('€', 1, 0); pon(',', 1, 1, 60, 1.5);
  const I = x.getImageData(0, 0, cw * 2, H).data, W = cw * 4, D = new Uint8Array(W * H * 4), pon1 = (i, j, v) => { const q = ((H - 1 - j) * W + i) * 4; D[q] = D[q + 1] = D[q + 2] = v; D[q + 3] = 255; };          // la fila 0 del lienzo, arriba (v = 1)
  for (let j = 0; j < H; j++) for (let i = 0; i < cw * 2; i++) pon1(i, j, I[(j * cw * 2 + i) * 4]);
  for (let i = 0; i < cw; i++) {                                    // la tira en pasos (con el hueco entre cifras), que da la vuelta del 9 al 0; media corrida por sumas acumuladas
    const T = new Float32Array(H); for (let j = 0; j < H; j++) { const f = (j % ch + 0.5) / ch, l = (f - 0.5) / LLENO + 0.5; T[j] = l < 0 || l >= 1 ? 0 : I[((Math.floor(j / ch) * ch + Math.floor(l * ch)) * cw * 2 + i) * 4]; }
    const corre = (A, w) => { const n = Math.round(w), B = new Float32Array(H); let q = 0; for (let k = 0; k < n; k++) q += A[((k - (n >> 1)) % H + H) % H]; for (let j = 0; j < H; j++) { B[j] = q / n; q += A[(j - (n >> 1) + n) % H] - A[((j - (n >> 1)) % H + H) % H]; } return B; };
    const p = corre(corre(T, 0.2 * ch), 0.1 * ch), g = corre(corre(T, 0.9 * ch), 0.3 * ch); for (let j = 0; j < H; j++) { pon1(cw * 2 + i, j, p[j]); pon1(cw * 3 + i, j, g[j]); }
  }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function matLed(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6, metalness: 0, envMapIntensity: 0.35 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vL; uniform sampler2D uDig; uniform vec4 uTira[5]; uniform float uCor[5]; uniform vec4 uCel; uniform vec3 uLuz;      // uTira: x del centro, valor (o fila), columna, subida · uCor: cuántas cifras corre mientras la cámara mira · uCel: ancho y alto de celda, separación entre números · uLuz: brillo, destello, fondo
      float tira(vec2 c, vec4 q, float cor, float nv, float luz){ float u = (c.x - q.x) / uCel.x + 0.5, y = (c.y - q.w) / uCel.z, s = q.y - y + 0.5, k = floor(s), l = (s - k - 0.5) * uCel.z / uCel.y + 0.5, n = 0.0; if (q.z > 0.5) k = q.y;
        if (l >= 0.0 && l <= 1.0 && (q.z < 0.5 || abs(y) <= 0.5)) n = textureLod(uDig, vec2((u + q.z) * 0.25, 1.0 - (mod(k, 10.0) + l) * 0.1), nv).r; if (luz > 0.5) n = smoothstep(0.30, 0.62, n); if (cor < 0.03) return n;
        float v = 1.0 - fract(s * 0.1), a = textureLod(uDig, vec2((u + 2.0) * 0.25, v), min(nv, 1.0)).r, b = textureLod(uDig, vec2((u + 3.0) * 0.25, v), min(nv, 1.0)).r; return mix(n, mix(a, b, smoothstep(0.24, 0.8, cor)), smoothstep(0.03, 0.2, cor)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { const float PASO = 0.0156; vec2 ce = (floor(vL / PASO) + 0.5) * PASO, f = fract(vL / PASO) - 0.5; float ap = max(fwidth(vL.x), fwidth(vL.y)) / PASO, lejos = smoothstep(0.19, 0.36, ap); vec2 c = mix(ce, vL, lejos); float on = 0.0, ha = 0.0;
        if (uLuz.x > 0.001) for (int i = 0; i < 5; i++) { if (abs(vL.x - uTira[i].x) > 0.5 * uCel.x) continue; on = max(on, tira(c, uTira[i], uCor[i], 0.0, 1.0)); ha = max(ha, tira(vL, uTira[i], uCor[i], 4.5, 0.0)); }
        float d = length(f), pt = mix(0.16 + 0.55 * smoothstep(0.56, 0.36, d) + 1.5 * smoothstep(0.34, 0.02, d), 0.80, lejos), en = max(on, uLuz.z);
        vec3 am = mix(vec3(1.0, 0.185, 0.0), vec3(1.0, 0.36, 0.05), clamp(uLuz.y * 0.8, 0.0, 1.0)); totalEmissiveRadiance += am * uLuz.x * (1.0 + uLuz.y) * (en * pt + 0.045 * ha * (1.0 - 0.5 * en)) + vec3(0.030, 0.024, 0.020) * smoothstep(0.42, 0.30, d) * (1.0 - en * step(0.001, uLuz.x)) * (1.0 - lejos); }`);
  }; m.customProgramCacheKey = () => 'gasLed'; return m;
}

// ------------------------------------------------------------------ montaje
export function makePoste(R, { S, T, FB }) {
  const G = new THREE.Group(), L = []; G.name = 'poste'; G.position.set(PO.x, 0, PO.z); const gz = PO.g / 2, ALU = { c: 0xd3d6d8, r: 0.32, m: 0.86, s: 0.03 }, OSC = { c: 0x15171a, r: 0.42, s: 0.06 }, NEG = { c: 0x08090a, r: 0.7, s: 0.1 };
  // perfiles de los lados, travesaños, fondo, remate oscuro con costillas y sombrerete
  for (const s of [-1, 1]) { pieza(L, caja(0.105, PO.y1 - PO.y0 + 0.03, PO.g + 0.02, 0.03), ALU, s * (W / 2 - 0.0525), (PO.y0 + PO.y1) / 2, 0); }
  pieza(L, caja(A + 0.04, PO.y1 - PO.y0 - 0.06, 0.02), NEG, 0, (PO.y0 + PO.y1) / 2, -gz + 0.02); pieza(L, caja(A + 0.03, 0.93, PO.g - 0.05, 0.02), OSC, 0, 5.725, -0.005); for (let i = 0; i < 15; i++) pieza(L, caja(0.045, 0.86, 0.03, 0.012), { c: 0x1b1e22, r: 0.36, s: 0.05 }, -A / 2 + 0.09 + i * (A - 0.18) / 14, 5.72, gz - 0.02); pieza(L, caja(W + 0.03, 0.05, PO.g + 0.05, 0.016), { ...ALU, c: 0x9a9da0, s: 0.12, h: 1 }, 0, PO.y1 + 0.012, 0);
  for (const y of [5.225, 4.375, 3.425, 2.07]) pieza(L, caja(A + 0.02, 0.022, 0.13, 0.006), { ...ALU, c: 0x9fa2a5, h: 1 }, 0, y, gz - 0.10);
  // caja del marcador: marco negro y visera
  pieza(L, caja(A, 0.05, 0.24, 0.01), NEG, 0, LED.y1 - 0.025, gz - 0.09); pieza(L, caja(A, 0.05, 0.2, 0.01), NEG, 0, LED.y0 + 0.025, gz - 0.11); for (const s of [-1, 1]) pieza(L, caja(0.035, LED.y1 - LED.y0, 0.2, 0.008), NEG, s * (A / 2 - 0.018), (LED.y0 + LED.y1) / 2, gz - 0.11);
  // pie: lamas fijas de aluminio y tres pictogramas; patas de acero atornilladas a la zapata
  for (let i = 0; i < 14; i++) pieza(L, caja(A, 0.068, 0.05, 0.012), { c: 0x74787c, r: 0.42, m: 0.6, s: 0.16, h: 1 }, 0, 0.87 + i * 0.087, gz - 0.07, -0.42); for (const s of [-1, 1]) { pieza(L, caja(0.17, 0.95, 0.24, 0.012), { c: 0x3a3e42, r: 0.5, m: 0.5, s: 0.7 }, s * 0.74, 0.5, 0); pieza(L, caja(0.4, 0.03, 0.44, 0.006), { c: 0x3a3e42, r: 0.5, m: 0.5, s: 0.7 }, s * 0.74, 0.2, 0); for (const a of [-0.15, 0.15]) for (const b of [-0.17, 0.17]) pieza(L, cil(0.018, 0.018, 0.05, 6), { c: 0x9a9c9e, r: 0.4, m: 0.8, s: 0.5 }, s * 0.74 + a, 0.235, b); } pieza(L, caja(2.3, 0.2, 0.75, 0.02), { c: 0x9a948a, r: 0.92, s: 0.7 }, 0, 0.09, 0);
  const cu = fundir(L, matLiso({ esc: 5 })); G.add(cu);
  { const c = lienzo(1200, 400), x = c.getContext('2d'); for (let i = 0; i < 3; i++) { x.save(); x.translate(i * 400, 0); x.fillStyle = '#23272c'; x.beginPath(); x.roundRect(14, 14, 372, 372, 44); x.fill(); x.lineWidth = 8; x.strokeStyle = 'rgba(214,218,222,0.65)'; x.stroke(); x.fillStyle = x.strokeStyle = '#dfe2e4'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 17;
      if (i === 0) { x.beginPath(); x.arc(168, 212, 82, 0, TAU); x.stroke(); x.lineWidth = 10; x.beginPath(); x.arc(168, 212, 36, 0, TAU); x.stroke(); x.lineWidth = 14; x.beginPath(); x.moveTo(250, 212); x.lineTo(306, 212); x.lineTo(306, 116); x.stroke(); x.beginPath(); x.arc(306, 96, 26, 0, TAU); x.stroke(); }                         // aire: rueda y manómetro
      if (i === 1) { x.beginPath(); x.moveTo(98, 134); x.lineTo(226, 134); x.quadraticCurveTo(276, 134, 276, 190); x.lineTo(276, 206); x.stroke(); x.beginPath(); x.moveTo(164, 134); x.lineTo(164, 86); x.moveTo(126, 86); x.lineTo(202, 86); x.stroke(); x.beginPath(); x.moveTo(276, 236); x.quadraticCurveTo(316, 292, 276, 316); x.quadraticCurveTo(236, 292, 276, 236); x.fill(); }      // agua: grifo y gota
      if (i === 2) { x.beginPath(); x.moveTo(98, 178); x.lineTo(262, 178); x.quadraticCurveTo(258, 306, 180, 306); x.quadraticCurveTo(102, 306, 98, 178); x.fill(); x.beginPath(); x.arc(268, 220, 34, -1.3, 1.6); x.stroke(); x.lineWidth = 11; for (const k of [140, 180, 220]) { x.beginPath(); x.moveTo(k, 146); x.quadraticCurveTo(k - 16, 122, k, 102); x.quadraticCurveTo(k + 14, 84, k, 66); x.stroke(); } } x.restore(); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.48), new THREE.MeshStandardMaterial({ map: texC(c), roughness: 0.45, alphaTest: 0.5 })); m.position.set(0, 1.46, gz - 0.028); G.add(m); }

  // las lamas: alma de aluminio, cara de antes delante y cara de después (con letras de bulto) detrás, cabeza abajo
  const U = { uGl: { value: -9 }, uGk: { value: 0 }, uFl: { value: 0 } }, C = caras(FB), lam = LAMAS.map((l, i) => {
    const g = new THREE.Group(), h = l.y1 - l.y0 - 0.02, Q = []; g.position.set(0, (l.y0 + l.y1) / 2, gz - 0.085); pieza(Q, caja(A, h, 0.1, 0.014), { c: 0xd2d4d5, r: 0.34, m: 0.85, s: 0.1 }); const alma = fundir(Q, cu.material); g.add(alma);
    const cara = (t, o, rx) => { const m = new THREE.MeshStandardMaterial({ map: t, ...o }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position.xy;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; uniform float uGl, uGk, uFl;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat gb = vL.x + 0.45 * vL.y - uGl; totalEmissiveRadiance += diffuseColor.rgb * (uGk * exp(-gb * gb / 0.018) + uFl * 0.55 * smoothstep(0.6, -0.5, vL.y));'); }; m.customProgramCacheKey = () => 'gasCara';
      const p = new THREE.Mesh(new THREE.PlaneGeometry(A - 0.024, h - 0.024), m), e = new THREE.Group(); p.position.z = 0.0512; p.receiveShadow = true; e.rotation.x = rx; e.add(p); g.add(e); return e; };
    cara(C[i].f, { roughness: 0.34, metalness: 0 }, 0); const b = cara(C[i].b, i ? { roughness: 0.3, metalness: 0.05 } : { roughness: 0.34, metalness: 0.7, envMapIntensity: 1.45 }, Math.PI);
    const le = new THREE.Mesh(C[i].g, i ? new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.38 }) : new THREE.MeshStandardMaterial({ color: 0x140d06, roughness: 0.3, metalness: 0.2 })); le.position.set(0, C[i].dy, 0.0505); b.add(le); G.add(g); return g; });

  // el marcador y los dos hilos de luz de los perfiles
  const uTira = [0, 1, 2, 3, 4].map(() => new THREE.Vector4()), uCor = [0, 0, 0, 0, 0], UL = { uDig: { value: cifras() }, uTira: { value: uTira }, uCor: { value: uCor }, uCel: { value: new THREE.Vector4(0.45, 0.82, 1.25, 0) }, uLuz: { value: new THREE.Vector3(2, 0, 0) } }, led = new THREE.Mesh(new THREE.PlaneGeometry(LW + 0.03, LH + 0.02), matLed(UL)); led.position.set(0, (LED.y0 + LED.y1) / 2, gz - 0.09); led.receiveShadow = true; G.add(led);
  const UH = { uS: { value: 0 }, uB: { value: 0 } }, hilo = new THREE.ShaderMaterial({ uniforms: UH, vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float y; uniform float uS, uB; void main(){ float f = smoothstep(uS + 0.01, uS - 0.05, y); gl_FragColor = vec4(mix(vec3(0.05, 0.035, 0.02), vec3(1.0, 0.46, 0.07) * (1.35 + 3.0 * uB) + vec3(0.9, 0.7, 0.4) * exp(-abs(y - uS) * 9.0) * step(0.02, uS) * step(uS, 0.99), f), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.013, 1).translate(0, 0.5, 0), m = new THREE.Mesh(g, hilo); m.scale.y = 5.22 - PO.y0 - 0.06; m.position.set(s * (W / 2 - 0.0525), PO.y0 + 0.06, gz + 0.0145); G.add(m); }

  // tC: cuando S.cifra llega a 1 · tOff: se apaga «1,49 €» (al decir «Élite»: ese precio nunca se ve junto a la marca, y siempre antes de que vuelen las placas de rotulos.js) · tOn: se encienden los rodillos · tA: se clava el 7
  const TB = S.TB, t0 = TB.gira, tOn = t0 + 0.15, tC = tOn + Math.max(0.4, TB.clava - tOn), tA = tOn + 0.7 * (tC - tOn), tOff = Math.min((T.elite ?? t0) - 0.05, t0 - 0.54), VR = 26, FR = 0.2;
  const antes = [[-0.76, 1, 0], [-0.445, 1, 1], [-0.14, 4, 0], [0.31, 9, 0], [0.76, 0, 1]], despues = [[-0.635, 7, 0], [0, 5, 0], [0.655, 0, 1]];
  // un rodillo que se clava en «n» en el instante tn: corre a VR cifras/s y frena en los últimos FR segundos → [cifra, cuántas corre en un fotograma]
  const rodillo = (t, n, tn) => { const τ = tn - t; if (τ <= 0) return [n + 0.085 * Math.sin(-τ * 34) * Math.exp(τ * 13), 0]; const v = VR * Math.min(1, τ / FR); return [n - (τ >= FR ? VR * (τ - FR / 2) : VR * τ * τ / (2 * FR)), 0.6 * (1 - Math.exp(-v / 7))]; };
  function set(t) {
    // lamas: aceleran, dan en el tope y rebotan
    LAMAS.forEach((l, i) => { const u = (t - t0 - l.d) / l.dur; let a = u <= 0 ? 0 : u < 1 ? Math.PI * Math.pow(u, 1.8) : Math.PI; if (u > 1) { const τ = (u - 1) * l.dur; a -= 0.20 * Math.abs(Math.sin(τ * 15)) * Math.exp(-τ * 9); } const g = τgolpe(t - tC); lam[i].rotation.x = a + 0.012 * g * (i ? 1 : -0.7); lam[i].position.z = gz - 0.085; });
    // el marcador: «1,49 €» → apagado → rodillos → 7 → 75 €
    const u = S.cifra(t), g = t < tOff + 0.12 ? 0 : 1, τ = t - tC, gol = τgolpe(τ) + 0.45 * τgolpe(t - tA);
    if (!g) antes.forEach((q, i) => { uTira[i].set(q[0], q[1], q[2], 0); uCor[i] = 0; });
    else { const R = [rodillo(t, 7, tA), rodillo(t, 5, tC), [0, 0]]; for (let i = 0; i < 5; i++) { const q = despues[i]; if (!q) { uTira[i].set(99, 0, 0, 0); uCor[i] = 0; continue; } uTira[i].set(q[0], q[2] ? q[1] : R[i][0], q[2], 0); uCor[i] = R[i][1]; } }
    UL.uCel.value.set(mx(0.45, 0.645, g), mx(0.82, 1.165, g), mx(1.25, 1.21, g), 0); const fl = τ > 0 ? Math.exp(-τ * 5.5) : 0; UL.uLuz.value.set(g ? 1.55 * sm(tOn, tOn + 0.09, t) : 1.25 * (1 - sm(tOff, tOff + 0.12, t)), 1.25 * fl, τ > 0 ? 0.30 * Math.exp(-τ * 24) : 0);
    led.position.z = gz - 0.09 - 0.022 * gol; G.position.y = 0; G.rotation.x = 0.0022 * gol; G.rotation.z = -0.0012 * gol;
    // reflejos: el sol corre por la placa al acabar de girar y otra vez al clavarse el precio
    const a = (t - t0 - 0.5) / 0.55, b = (τ - 0.02) / 0.6, k = b > 0 && b < 1 ? b : a > 0 && a < 1 ? a : -1; U.uGl.value = mx(-1.7, 1.7, k); U.uGk.value = k < 0 ? 0 : 0.9 * Math.sin(Math.PI * cl(k)); U.uFl.value = fl; UH.uS.value = u; UH.uB.value = fl;
  }
  const τgolpe = x => x > 0 ? Math.sin(x * 46) * Math.exp(-x * 11) : 0;
  set(0); return { G, set, uniformes: [U, UL, UH], golpes: { lamas: LAMAS.map(l => t0 + l.d + l.dur), precio: tC } };
}
