// «IA en el espacio»: LOS MATERIALES DE TODAS LAS PIEZAS (el armario, el satélite y el termo usan estos, así parecen del mismo mundo).
// Realismo de producto (engine/REFERENCIAS.md) con UNA luz dura (el Sol) y el reflejo de la Tierra como entorno: por eso casi todo
// refleja algo (barniz, metal) y nada es negro puro. Texturas hechas aquí (canvas), sin descargar nada y sin marcas.
//   import { crearMateriales } from './materiales.js';   const MT = crearMateriales(THREE);
//   MT.aluNegro, MT.aluGris, MT.oro (manta térmica arrugada), MT.mliPlata, MT.blanco (pintura de radiador), MT.celulas (paneles solares),
//   MT.dorsoPanel, MT.cobre, MT.acero (termo, cepillado), MT.aceroOscuro, MT.goma, MT.silicio (chip apagado), MT.hbm, MT.pcb,
//   MT.vidrio (cristal), MT.cable (negro, de goma), MT.cableCobre
//   MT.normalArrugas(semilla, rep)  otro mapa de arrugas (para que dos mantas no se repitan igual)
//   MT.texCelulas(nx, ny)           { map, rough } de una rejilla de nx × ny células
import * as THREE from 'three';

function ruido2(seed) {
  // ruido de valor suave y periódico (256), determinista
  let a = seed | 0 || 1;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const N = 256, g = new Float32Array(N * N); for (let i = 0; i < N * N; i++) g[i] = rnd();
  const f = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf);
    const at = (i, j) => g[((j & 255) * N) + (i & 255)];
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
  };
  return { f, rnd };
}

// mapa de normales de una manta térmica arrugada: pliegues largos y quebrados (crestas de ruido) en varias direcciones + arrugas finas
function normalArrugas(seed = 7, rep = 1, S = 512) {
  const { f } = ruido2(seed);
  const H = new Float32Array(S * S);
  const P = 8;                                   // periodo del ruido en celdas (para que la textura se repita sin costura)
  const per = (x, y, p) => { // ruido periódico con periodo p
    const w = (x % p + p) % p, z = (y % p + p) % p; return f(w, z);
  };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i / S, y = j / S;
    let h = 0;
    // pliegues: valor absoluto de ruido (crestas finas), deformado para que quiebren
    for (const [esc, amp, ang] of [[4, 1.0, 0.3], [6, 0.7, 1.4], [9, 0.45, 2.3], [14, 0.25, 0.9]]) {
      const c = Math.cos(ang), s = Math.sin(ang);
      const u = (x * c - y * s) * esc, v = (x * s + y * c) * esc;
      const dx = per(u * 1.7 + 11, v * 1.7, P * esc) * 0.6, dy = per(u * 1.7, v * 1.7 + 5, P * esc) * 0.6;
      const n = per(u + dx, v * 0.35 + dy, P * esc);
      h += amp * (1 - Math.abs(n * 2 - 1)) ** 3;
    }
    h += 0.12 * per(x * 40, y * 40, 40);
    H[j * S + i] = h;
  }
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S);
  const k = 2.2;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const hx = H[j * S + ((i + 1) % S)] - H[j * S + ((i - 1 + S) % S)];
    const hy = H[((j + 1) % S) * S + i] - H[((j - 1 + S) % S) * S + i];
    let nx = -hx * k, ny = -hy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const o = (j * S + i) * 4;
    im.data[o] = (nx * 0.5 + 0.5) * 255; im.data[o + 1] = (ny * 0.5 + 0.5) * 255; im.data[o + 2] = (nz * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8;
  return t;
}

// paneles solares de satélite: células rectangulares azul muy oscuro con las esquinas cortadas, dedos de plata finos y dos barras
// colectoras; entre célula y célula, el soporte claro. Mapa de color + rugosidad (el cristal de las células brilla; el soporte, no).
function texCelulas(nx = 8, ny = 4, S = 1024) {
  const c = document.createElement('canvas'); c.width = S; c.height = S / nx * ny * 1.5 | 0;
  const W = c.width, Hh = c.height, g = c.getContext('2d');
  const r = document.createElement('canvas'); r.width = W; r.height = Hh; const gr = r.getContext('2d');
  g.fillStyle = '#8d9198'; g.fillRect(0, 0, W, Hh);               // soporte (kapton / malla, gris)
  gr.fillStyle = '#d0d0d0'; gr.fillRect(0, 0, W, Hh);
  const cw = W / nx, ch = Hh / ny, m = Math.max(1.5, cw * 0.016), cut = cw * 0.09;
  const { rnd } = ruido2(31);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x0 = i * cw + m, y0 = j * ch + m, x1 = (i + 1) * cw - m, y1 = (j + 1) * ch - m;
    const tono = 0.85 + 0.3 * rnd();
    const poly = () => { g.beginPath(); g.moveTo(x0 + cut, y0); g.lineTo(x1, y0); g.lineTo(x1, y1 - cut); g.lineTo(x1 - cut, y1); g.lineTo(x0, y1); g.lineTo(x0, y0 + cut); g.closePath(); };
    const grd = g.createLinearGradient(x0, y0, x1, y1);
    grd.addColorStop(0, `rgb(${22 * tono | 0},${26 * tono | 0},${62 * tono | 0})`); grd.addColorStop(1, `rgb(${16 * tono | 0},${18 * tono | 0},${46 * tono | 0})`);
    poly(); g.fillStyle = grd; g.fill();
    // dedos de plata (finos) y dos barras colectoras
    g.save(); poly(); g.clip();
    g.strokeStyle = 'rgba(190,196,210,0.55)'; g.lineWidth = Math.max(1, cw * 0.006);
    const nd = 18; for (let k = 1; k < nd; k++) { const y = y0 + (y1 - y0) * k / nd; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    g.fillStyle = 'rgba(205,210,220,0.9)';
    for (const fx of [0.33, 0.67]) g.fillRect(x0 + (x1 - x0) * fx - cw * 0.008, y0, cw * 0.016, y1 - y0);
    g.restore();
    gr.beginPath(); gr.moveTo(x0 + cut, y0); gr.lineTo(x1, y0); gr.lineTo(x1, y1 - cut); gr.lineTo(x1 - cut, y1); gr.lineTo(x0, y1); gr.lineTo(x0, y0 + cut); gr.closePath();
    gr.fillStyle = '#262626'; gr.fill();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const rough = new THREE.CanvasTexture(r); rough.anisotropy = 8; rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  return { map, rough, aspecto: Hh / W };
}

// cepillado (para el acero del termo y el aluminio claro): rayas finas en una dirección (mapa de rugosidad)
function texCepillado(seed = 3, S = 512) {
  const { rnd } = ruido2(seed);
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = 'rgb(120,120,120)'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 2600; k++) {
    const y = rnd() * S, v = 90 + rnd() * 70 | 0, a = 0.15 + rnd() * 0.35;
    g.strokeStyle = `rgba(${v},${v},${v},${a})`; g.lineWidth = 0.5 + rnd() * 1.2;
    g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (rnd() - 0.5) * 2); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function crearMateriales() {
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const arr = normalArrugas(7, 1);
  const cel = texCelulas(8, 4);
  const cep = texCepillado(3);
  const MT = {
    // aluminio anodizado negro (el armario, la caja): satinado, con barniz que coge el Sol y la Tierra
    aluNegro: P({ color: 0x111317, metalness: 0.35, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.22 }),
    aluGris: P({ color: 0x8d9096, metalness: 1.0, roughness: 0.34, roughnessMap: cep }),
    // manta térmica (MLI): kapton dorado aluminizado, muy arrugado (el oro de los satélites)
    oro: P({ color: new THREE.Color(1.0, 0.66, 0.26), metalness: 1.0, roughness: 0.24, normalMap: arr, normalScale: new THREE.Vector2(0.9, 0.9) }),
    mliPlata: P({ color: 0xd6d9de, metalness: 1.0, roughness: 0.2, normalMap: arr, normalScale: new THREE.Vector2(0.9, 0.9) }),
    // pintura blanca de radiador (muy mate, casi no se calienta con el Sol y suelta mucho infrarrojo)
    blanco: P({ color: 0xeeeeea, metalness: 0.0, roughness: 0.62 }),
    celulas: P({ map: cel.map, roughnessMap: cel.rough, roughness: 1.0, metalness: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.06, iridescence: 0.35, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420] }),
    dorsoPanel: P({ color: 0x2a2c30, metalness: 0.2, roughness: 0.7 }),
    cobre: P({ color: new THREE.Color(0.96, 0.62, 0.50), metalness: 1.0, roughness: 0.28 }),
    // acero inoxidable cepillado (el termo)
    acero: P({ color: new THREE.Color(0.80, 0.81, 0.83), metalness: 1.0, roughness: 0.3, roughnessMap: cep, anisotropy: 0.7 }),
    aceroOscuro: P({ color: 0x3a3d42, metalness: 1.0, roughness: 0.35 }),
    goma: P({ color: 0x141414, metalness: 0.0, roughness: 0.85 }),
    // el chip: silicio (espejo oscuro azulado), las memorias HBM a su alrededor y la placa negra
    silicio: P({ color: 0x1b1f29, metalness: 0.6, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.1 }),
    hbm: P({ color: 0x2a2d33, metalness: 0.4, roughness: 0.3 }),
    pcb: P({ color: 0x0c0e0d, metalness: 0.1, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    // cristal (sin transmisión: la escena de la Tierra se pinta aparte): casi transparente, con sus reflejos
    vidrio: P({ color: 0xa9b8c8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }),
    cable: P({ color: 0x0d0d0f, metalness: 0.0, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    cableCobre: P({ color: new THREE.Color(0.9, 0.55, 0.4), metalness: 1, roughness: 0.35 }),
  };
  MT.normalArrugas = (s, rep) => normalArrugas(s, rep);
  MT.texCelulas = (nx, ny) => texCelulas(nx, ny);
  MT.texCepillado = s => texCepillado(s);
  return MT;
}
