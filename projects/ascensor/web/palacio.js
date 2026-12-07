// «El ascensor de Otis»: EL PALACIO DE CRISTAL DE NUEVA YORK, 1854 (pieza palacio.js) — el PRIMER FOTOGRAMA del vídeo.
// Planos: 'gancho' (0–5,48: el clímax ya en marcha y a cámara lenta: A el encuadre que lo cuenta todo desde la multitud, B efecto vértigo
// junto a las botas de Otis, C por encima del hombro del ayudante: el filo toca la cuerda en «todos» y todo se congela), 'rebobina' (todo
// hacia atrás deprisa, contador 1854 → 1852, a negro), 'desenlace' («NUEVA YORK · 1854»: esta vez cortan la cuerda, el trozo de arriba sale
// disparado, la plataforma cae un diente y las garras se clavan), 'salvo' («Todo a salvo, caballeros»: el sombrero, la frase en el aire con
// letra de la época, aplausos y sombreros al aire; la cámara baja pegada a la guía hacia lo oscuro) y 'final' (desde negro, sube entre la
// multitud hasta el encuadre del primer fotograma: en tl = dur es idéntico a 'gancho' en tl = 0, bucle).
//
// Ejes (metros): y arriba, la tarima en y = 0. Planta de cruz griega centrada en el origen: dos naves de 12,5 m (a lo largo de z y de x)
// con columnas cada 7,6 m (25 pies), galerías a 7,3 m sobre las naves laterales, bóveda de cañón de cristal sobre cada nave (arranque a
// 14 m) y la CÚPULA (30,4 m de diámetro, de 21,5 a 36,7 m) sobre el crucero, apoyada en 8 pilares. LA TORRE DE OTIS en el centro: dos guías
// dentadas de roble a los lados (x), la plataforma a ≈ 9 m, dos poleas arriba entre dos cabezales y el torno abajo a la derecha (x > 0).
// El ayudante, en una pasarela detrás de la cuerda (z < 0), mirando a la multitud, con el hacha sobre el hombro derecho; la multitud
// delante (z > 0), mirando hacia arriba. El primer fotograma mira hacia −z desde dentro de la multitud.
//
// Usa freno.js (plataformaOtis, guiaDentada, PASO, tuboCuerda, materialCuerda, fibras) y gente.js (cargarGente, otis, ayudante, multitud)
// con import() dinámico: si aún no están (o les falta algo), provisionales con la misma forma.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cl, sm, eo, eio, lerp, rnd } from './util.js';
import { PLANOS } from './historia.js';   // (solo se leen las marcas: las secuencias de planos seguidos con una sola cámara)

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI, RAD = PI / 180;

// ------------------------------------------------------------------ medidas (metros)
const NAVE = 6.25, VANO = 7.6, ALA = NAVE + 2 * VANO, NV = 9, LARGO = NAVE + NV * VANO;   // naves de 12,5 m; brazos de 74,65 m
const YG = 7.3, YR = 14.0, YD = 21.5, RO = Math.hypot(NAVE, NAVE + VANO);                  // galería, bóveda, cúpula (RO = 15,2)
const YCAP = YG - 1.9, YCAP2 = YR - 1.7;                                                     // capiteles (arranque de los arcos calados)
const REJ = []; for (let i = 0; i <= NV; i++) REJ.push(NAVE + i * VANO);                    // líneas de columnas: 6,25 · 13,85 · 21,45 …
// la torre
const HT = 14.0;                  // alto de las guías
const HP0 = 9.0;                  // suelo de la plataforma, arriba (se ajusta unos mm para que la garra caiga un diente justo: E.HP)
const Y_CORTE = 13.4;             // el filo toca la cuerda a esta altura (la pasarela se pone donde haga falta)
const ROT_AYUD = 0.3;             // el ayudante mira hacia la multitud, girado un poco a su izquierda
const XP1 = 0.30, XP2 = 2.05, RPOL = 0.30, YPOL = HT + 0.70;   // las dos poleas (la cuerda sube por x = 0 y baja al torno por XP2 + RPOL)
const XTOR = XP2 + RPOL;
const RCU = 0.018;                // radio de la cuerda
const SOL = V(-0.55, 0.78, -0.30).normalize();   // hacia el sol (entra por los techos de cristal, de la izquierda y algo de detrás)
const CORDON = { rx: 5.0, rz: 3.4 };              // el cordón de terciopelo (elipse) alrededor de la torre

const E = { obst: [] };   // lo que se anima (y los obstáculos del suelo: [x, z, radio])
// ------------------------------------------------------------------ utilidades de geometría
function std(g) {   // sin índice, con normal y uv, sin más atributos (para fundir)
  let r = g.index ? g.toNonIndexed() : g.clone();
  if (!r.attributes.normal) r.computeVertexNormals();
  if (!r.attributes.uv) r.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(r.attributes.position.count * 2), 2));
  for (const k of Object.keys(r.attributes)) if (!['position', 'normal', 'uv'].includes(k)) r.deleteAttribute(k);
  r.clearGroups(); r.morphAttributes = {};
  return r;
}
const T4 = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));
const ACC = {};
let ALTO = false;   // mientras es true, lo que se mete no da sombra (el techo: menos coste y sin la rejilla de sombras en el suelo)
function meter(k, g, m) { const r = std(g); if (m) r.applyMatrix4(m); (ACC[ALTO ? k + '|ns' : k] ||= []).push(r); return r; }
function fundir(padre, sombra = true) {
  for (const kk in ACC) {
    const k = kk.split('|')[0], ns = kk.endsWith('|ns');
    if (M[k].vertexColors) for (const g of ACC[kk]) if (!g.attributes.color) colorear(k, g);
    const g = mergeGeometries(ACC[kk], false); delete ACC[kk];
    const me = new THREE.Mesh(g, M[k]); me.castShadow = sombra && !ns && !M[k].userData.sinSombra; me.receiveShadow = !M[k].userData.sinRecibir;
    me.name = 'fijo_' + kk; padre.add(me);
  }
}
// UV en metros según la cara (como R.uvMundo, para geometría ya colocada)
function uvm(g, m = 1) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, a / m, b / m);
  }
  uv.needsUpdate = true; return g;
}
const torneado = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), n);
const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// pieza de sección rectangular a lo largo de una curva (pts) contenida en un plano de normal b: ancho a lo largo de b, canto en el plano
function costilla(pts, ancho, canto, b) {
  const n = pts.length, P = [], N = [], U = [], idx = [];
  const fr = pts.map((p, i) => {
    const t = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    return { p, t, q: new THREE.Vector3().crossVectors(b, t).normalize() };
  });
  const c = (i, sb, sq) => fr[i].p.clone().addScaledVector(b, sb * ancho / 2).addScaledVector(fr[i].q, sq * canto / 2);
  const caras = [[[1, 1], [1, -1], 'b', 1], [[-1, -1], [-1, 1], 'b', -1], [[-1, 1], [1, 1], 'q', 1], [[1, -1], [-1, -1], 'q', -1]];
  let L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  for (const [A, B, eje, sg] of caras) {
    const base = P.length / 3;
    for (let i = 0; i < n; i++) {
      const a = c(i, ...A), bb = c(i, ...B), nn = (eje === 'b' ? b.clone() : fr[i].q.clone()).multiplyScalar(sg);
      P.push(a.x, a.y, a.z, bb.x, bb.y, bb.z); N.push(nn.x, nn.y, nn.z, nn.x, nn.y, nn.z); U.push(L[i], 0, L[i], 1);
    }
    const a0 = c(0, ...A), b0 = c(0, ...B), a1 = c(1, ...A), nn0 = (eje === 'b' ? b.clone() : fr[0].q.clone()).multiplyScalar(sg);
    const giro = new THREE.Vector3().crossVectors(a1.clone().sub(a0), b0.clone().sub(a0)).dot(nn0) > 0;
    for (let i = 0; i < n - 1; i++) {
      const a = base + i * 2, bq = a + 1, a2 = a + 2, b2 = a + 3;
      if (giro) idx.push(a, a2, bq, bq, a2, b2); else idx.push(a, bq, a2, bq, b2, a2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx); return g;
}
const arco = (cx, cy, r, a0, a1, n, z = 0) => { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push(V(cx + r * Math.cos(a), cy + r * Math.sin(a), z)); } return o; };
function instancias(geo, mat, mats, sombra = true) {
  const im = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true;
  im.castShadow = sombra; im.receiveShadow = true; im.computeBoundingSphere(); return im;
}
// madero de sección w × d entre dos puntos (va a fundirse con el material mat)
function madero(a, b, w = 0.16, d = 0.16, mat = 'roble', giro = 0) {
  const L = a.distanceTo(b), g = caja(w, L, d), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  if (giro) q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), giro));
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1));
  const r = std(g); r.applyMatrix4(m); uvm(r, 0.8); (ACC[mat] ||= []).push(r); return r;
}

// ruido de valor 3D (el cielo detrás del cristal, variaciones)
function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function ruido3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), h = (i, j, k) => hash3(ix + i, iy + j, iz + k);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm3 = (x, y, z) => 0.55 * ruido3(x, y, z) + 0.3 * ruido3(x * 2.1 + 5, y * 2.1, z * 2.1) + 0.15 * ruido3(x * 4.3, y * 4.3 + 7, z * 4.3);
// colores por vértice: en el cristal, el cielo que se ve a través (más claro arriba y hacia el sol, nubes suaves); en el hierro pintado,
// una oclusión aproximada (las caras de abajo, que solo ven el suelo y la gente, más oscuras; un poco más oscuro cerca del suelo)
const VIDRIOS = ['cristal', 'cupula', 'ventana', 'abanico'];
function colorear(k, g, local = false) {
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), d = V(0, 0, 0);
  const vid = VIDRIOS.includes(k);
  for (let i = 0; i < p.count; i++) {
    let r, gg, b;
    if (vid) {
      d.set(p.getX(i), p.getY(i) - 2, p.getZ(i)).normalize();
      const alto = sm(d.y, 0.1, 0.95), nube = fbm3(d.x * 2.6 + 3.1, d.y * 2.6, d.z * 2.6 - 1.7), sol = Math.pow(Math.max(0, d.dot(SOL)), 14);
      const v = (0.66 + 0.3 * alto) * (0.78 + 0.42 * nube) + 0.45 * sol;
      r = v * (1.01 + 0.04 * sol); gg = v; b = v * (0.965 - 0.05 * sol);
    } else {
      const ny = n.getY(i), y = local ? 8 : p.getY(i);
      r = gg = b = (0.58 + 0.42 * sm(ny, -1, 0.5)) * (0.8 + 0.2 * sm(y, 0.5, 11));
    }
    c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// ------------------------------------------------------------------ materiales
const M = {};
const rgb = (r, g, b) => `rgb(${Math.round(cl(r) * 255)},${Math.round(cl(g) * 255)},${Math.round(cl(b) * 255)})`;
// vidrio de la época visto desde dentro: hojas claras (cada una de un brillo y un tono, algo de ondulación) entre barras finas de hierro
function texVidrio(cols, filas, o = {}) {
  const w = o.w || 512, h = o.h || 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = o.barra || '#5a5650'; g.fillRect(0, 0, w, h);
  const cw = w / cols, ch = h / filas, bx = Math.max(2, cw * (o.bw ?? 0.03)), by = Math.max(2, ch * (o.bh ?? o.bw ?? 0.03));
  for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) {
    const s = i * 7.13 + j * 13.37 + (o.sem || 0) * 3.1, v = (o.v0 ?? 0.88) + (o.dv ?? 0.05) * (rnd(s) - 0.5), tz = 0.02 * (rnd(s * 1.7) - 0.35);
    const x0 = i * cw + bx / 2, y0 = j * ch + by / 2, ww = cw - bx, hh = ch - by;
    g.fillStyle = rgb(v * (1 - tz), v * (1 + tz * 0.4), v * (1 + tz)); g.fillRect(x0, y0, ww, hh);
    // ondulación del vidrio soplado: una veta clara y otra oscura en diagonal, muy suaves
    const gr = g.createLinearGradient(x0, y0, x0 + ww, y0 + hh), a = rnd(s * 2.3);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(cl(a * 0.8 + 0.1), `rgba(255,255,255,${0.06 + 0.06 * rnd(s * 3.1)})`);
    gr.addColorStop(cl(a * 0.8 + 0.2), 'rgba(0,0,0,0.04)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x0, y0, ww, hh);
    // la masilla de los bordes, algo más oscura
    g.strokeStyle = 'rgba(60,56,50,0.12)'; g.lineWidth = 1.5; g.strokeRect(x0 + 0.75, y0 + 0.75, ww - 1.5, hh - 1.5);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
// barandilla de hierro fundido (cara de una galería): barrotes, círculos y volutas, con transparencia recortada
function texBaranda() {
  const w = 1024, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
  g.fillRect(0, 0, w, 14); g.fillRect(0, h - 22, w, 22); g.fillRect(0, h * 0.62, w, 7);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w / n; g.lineWidth = 7; g.beginPath(); g.moveTo(x, 10); g.lineTo(x, h * 0.62); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(x + w / n / 2, h * 0.78, 17, 0, PI * 2); g.stroke();
    g.beginPath(); g.moveTo(x, h * 0.62); g.lineTo(x, h - 20); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(x, h * 0.3, 12, 0, PI * 2); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// hierro calado: agujeros redondos con un borde más oscuro (la cara interior del agujero), en coordenadas de la forma (m)
function texCalado(x0, y0, W, H, huecos) {
  const ppm = Math.min(150, 2048 / W), w = Math.round(W * ppm), h = Math.max(8, Math.round(H * ppm));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (const [x, y, r] of huecos) {
    const px = (x - x0) * ppm, py = (1 - (y - y0) / H) * h;
    g.fillStyle = '#a3a3a3'; g.beginPath(); g.arc(px, py, (r + 0.035) * ppm, 0, PI * 2); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(px, py, r * ppm, 0, PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  t.repeat.set(1 / W, 1 / H); t.offset.set(-x0 / W, -y0 / H);
  return t;
}
function matCalado(tex) {
  const m = new THREE.MeshStandardMaterial({ color: M.crema.color, roughness: 0.6, map: tex, alphaMap: tex, alphaTest: 0.5, vertexColors: true });
  return m;
}
function materiales(S) {
  const R = S.R, mk = o => new THREE.MeshStandardMaterial(o);
  M.crema = mk({ color: 0xc6b898, roughness: 0.6, vertexColors: true });                    // hierro fundido pintado de color ante
  M.cremaB = mk({ color: 0xbaab8e, roughness: 0.72, vertexColors: true });                  // tablazón pintada de los techos de las galerías
  M.rojo = mk({ color: 0x7a4538, roughness: 0.62, vertexColors: true });                    // filetes rojos desvaídos
  M.azul = mk({ color: 0x56647a, roughness: 0.62, vertexColors: true });                    // azul desvaído
  M.oro = mk({ color: 0xa88c56, roughness: 0.42, metalness: 0.55, vertexColors: true });    // dorados apagados de los capiteles
  M.tarima = R.pbr('tarima', { color: new THREE.Color(1.22, 1.08, 0.94), normal: 0.8 });
  M.tarimaG = R.pbr('tarima', { color: new THREE.Color(1.1, 0.98, 0.86), normal: 0.8 });
  M.roble = R.pbr('roble', { color: 0xb09c88, rough: 0.75, normal: 0.8 });                // como el roble de freno.js
  M.tablas = R.pbr('tablas', { color: new THREE.Color(0.92, 0.86, 0.78), normal: 0.9 });
  M.caoba = R.pbr('caoba', { color: new THREE.Color(0.85, 0.8, 0.78), rough: 0.7 });
  M.paneles = R.pbr('paneles', { color: new THREE.Color(1.0, 0.92, 0.85), rough: 0.75 });
  M.hierro = mk({ color: 0x2e2d2b, roughness: 0.5, metalness: 0.75 });
  M.hierroP = mk({ color: 0x3a3c3f, roughness: 0.55, metalness: 0.2 });   // hierro pintado oscuro (torno, polea)
  M.hierroOsc = mk({ color: 0x1a1d1e, roughness: 0.45, metalness: 0.3 });  // hierro fundido pintado de negro (la columna del expositor)
  M.laton = mk({ color: 0x9a7a46, roughness: 0.34, metalness: 1 });
  M.terciopelo = mk({ color: 0x5a1f1e, roughness: 0.95 });
  M.marmol = mk({ color: 0xe2ddd2, roughness: 0.35 });
  M.bronce = mk({ color: 0x5b4a32, roughness: 0.38, metalness: 0.9 });
  M.telaR = mk({ color: 0x6e2a27, roughness: 0.92, side: THREE.DoubleSide });
  M.telaA = mk({ color: 0x2f3b55, roughness: 0.92, side: THREE.DoubleSide });
  M.telaC = mk({ color: 0xb3a688, roughness: 0.92, side: THREE.DoubleSide });
  M.telaV = mk({ color: 0x33452f, roughness: 0.92, side: THREE.DoubleSide });
  const vid = (tex, k = 1) => { const m = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(k, k, k), side: THREE.DoubleSide, vertexColors: true }); m.userData.sinSombra = true; m.userData.sinRecibir = true; return m; };
  M.cristal = vid(texVidrio(8, 4, { sem: 1 }), 1.0);                                      // techos (hojas de ≈ 0,65 × 2,5 m)
  M.cupula = vid(texVidrio(4, 6, { sem: 2, bw: 0.035 }), 1.0);
  M.ventana = vid(texVidrio(6, 8, { sem: 3, bw: 0.05, v0: 0.84, dv: 0.08 }), 0.92);
  M.abanico = vid(texVidrio(16, 6, { sem: 4, bw: 0.04 }), 1.0);
  const tb = texBaranda();
  M.baranda = mk({ color: 0x3f4654, roughness: 0.55, metalness: 0.3, alphaMap: tb, alphaTest: 0.5, side: THREE.DoubleSide });
}

// ------------------------------------------------------------------ EL PALACIO
const dentro = (x, z) => (Math.abs(x) <= ALA + 1e-6 && Math.abs(z) <= LARGO + 1e-6) || (Math.abs(z) <= ALA + 1e-6 && Math.abs(x) <= LARGO + 1e-6);
const esOct = (x, z) => (Math.abs(Math.abs(x) - NAVE) < 1e-6 && Math.abs(Math.abs(z) - REJ[1]) < 1e-6) || (Math.abs(Math.abs(z) - NAVE) < 1e-6 && Math.abs(Math.abs(x) - REJ[1]) < 1e-6);
const OCT = [[NAVE, REJ[1]], [REJ[1], NAVE], [REJ[1], -NAVE], [NAVE, -REJ[1]], [-NAVE, -REJ[1]], [-REJ[1], -NAVE], [-REJ[1], NAVE], [-NAVE, REJ[1]]];   // los 8 pilares de la cúpula

function perfilColumna(h, r) {     // de y = 0 al ábaco (y = h); el plinto cuadrado va aparte
  const a = h * 0.36;
  return [[0, 0.26], [r * 1.62, 0.26], [r * 1.62, 0.3], [r * 1.46, 0.33], [r * 1.46, 0.38], [r * 1.22, 0.41], [r * 1.16, 0.45], [r * 1.3, 0.49], [r * 1.12, 0.53], [r, 0.6],
    [r, a], [r * 1.17, a + 0.02], [r * 1.17, a + 0.1], [r, a + 0.12],
    [r * 0.96, h - 0.66], [r * 1.22, h - 0.64], [r * 1.22, h - 0.58], [r * 0.98, h - 0.56],
    [r * 1.05, h - 0.48], [r * 1.3, h - 0.32], [r * 1.65, h - 0.2], [r * 1.9, h - 0.13], [r * 1.98, h - 0.13], [0, h - 0.13]];
}
function geoColumna(h, r, seg = 10) {     // dos grupos: cuerpo (crema) y detalles (oro: anillo, collarino, campana)
  const cuerpo = [], det = [], p = perfilColumna(h, r);
  cuerpo.push(std(torneado(p.slice(0, 11), seg)));
  cuerpo.push(std(torneado([[r, p[10][1]], [r, p[13][1]], [r * 0.96, h - 0.66]], seg)));
  det.push(std(torneado(p.slice(10, 14), seg)));
  det.push(std(torneado(p.slice(14, 24), seg)));
  const pl = caja(r * 3.6, 0.26, r * 3.6); pl.translate(0, 0.13, 0); cuerpo.push(std(pl));               // plinto
  const ab = caja(r * 4.2, 0.13, r * 4.2); ab.translate(0, h - 0.065, 0); cuerpo.push(std(ab));           // ábaco
  const g = mergeGeometries([mergeGeometries(cuerpo, false), mergeGeometries(det, false)], true);
  return colorear('crema', g, true);
}
// arco calado entre dos columnas: luz L (entre ejes), canto D; arco rebajado de flecha f abajo y faja de canto «banda» arriba. La pieza es
// una losa (pocas caras) y los agujeros van en la textura (alphaMap con recorte; también en la sombra). Grupos: 0 caras (calado), 1 cantos.
function geoArcada(L, D, f, banda = 0.32, prof = 0.06) {
  const R = (L * L / 4 + f * f) / (2 * f), cy = f - R, a0 = Math.atan2(-cy, -L / 2), a1 = Math.atan2(-cy, L / 2);
  const s = new THREE.Shape(); s.moveTo(-L / 2, 0);
  for (let i = 1; i <= 28; i++) { const a = lerp(a0, a1, i / 28); s.lineTo(R * Math.cos(a), cy + R * Math.sin(a)); }
  s.lineTo(L / 2, D); s.lineTo(-L / 2, D); s.lineTo(-L / 2, 0);
  const yArco = x => cy + Math.sqrt(Math.max(0, R * R - x * x));
  const H = [];
  for (const sg of [-1, 1]) {
    let x = L / 2 - 0.42;
    for (let k = 0; k < 7; k++) {
      const hh = (D - banda) - yArco(x); if (hh < 0.16) break;
      const r = Math.min(0.36 * hh, 0.3), yc = yArco(x) + hh * 0.5;
      H.push([sg * x, yc, r]); x -= 2 * r + 0.14;
    }
  }
  const nb = Math.floor((L - 0.5) / (banda * 1.1));
  for (let i = 0; i < nb; i++) H.push([-((nb - 1) / 2) * banda * 1.1 + i * banda * 1.1, D - banda / 2, banda * 0.28]);
  const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false });
  g.translate(0, 0, -prof / 2);
  colorear('crema', g, true);
  return { g, mat: matCalado(texCalado(-L / 2, 0, L, D, H)) };
}
// costilla calada semicircular de la bóveda: corona de r0 a r1 sobre 180° (los agujeros, en la textura)
function geoCostillaBoveda(r1, canto, prof = 0.09) {
  const r0 = r1 - canto, s = new THREE.Shape(), n = 48;
  for (let i = 0; i <= n; i++) { const a = PI * i / n; const p = [r1 * Math.cos(a), r1 * Math.sin(a)]; i ? s.lineTo(...p) : s.moveTo(...p); }
  for (let i = n; i >= 0; i--) { const a = PI * i / n; s.lineTo(r0 * Math.cos(a), r0 * Math.sin(a)); }
  const rm = (r0 + r1) / 2, nh = 26, H = [];
  for (let i = 0; i < nh; i++) { const a = PI * (i + 0.5) / nh; H.push([rm * Math.cos(a), rm * Math.sin(a), canto * 0.3]); }
  const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -prof / 2);
  colorear('crema', g, true);
  return { g, mat: matCalado(texCalado(-r1, 0, 2 * r1, r1, H)) };
}

function construirPalacio(S, P) {
  const colA = [], colB = [], colO = [], sgn = [-1, 1];
  // columnas en la retícula (abajo hasta la galería, arriba hasta la bóveda); los 8 pilares de la cúpula, enteros hasta YD
  const puntos = new Map();
  for (const a of REJ) for (const b of [NAVE, REJ[1], ALA]) for (const sa of sgn) for (const sb of sgn) {
    for (const [x, z] of [[sb * b, sa * a], [sa * a, sb * b]]) {
      if (!dentro(x, z)) continue;
      if (Math.abs(x) < NAVE + 1e-6 && Math.abs(z) < NAVE + 1e-6) continue;    // el cuadrado del crucero: libre
      puntos.set(x.toFixed(2) + ',' + z.toFixed(2), [x, z]);
    }
  }
  for (const [x, z] of puntos.values()) {
    E.obst.push([x, z, esOct(x, z) ? 0.65 : 0.5]);
    if (esOct(x, z)) { colO.push(T4(x, 0, z)); continue; }
    colA.push(T4(x, 0, z)); colB.push(T4(x, YG, z));
  }
  const gA = geoColumna(YCAP, 0.115, 10), gB = geoColumna(YCAP2 - YG, 0.1, 10), gO = geoColumna(YD - 0.6, 0.2, 14);
  P.add(instancias(gA, [M.crema, M.oro], colA), instancias(gB, [M.crema, M.oro], colB, false), instancias(gO, [M.crema, M.oro], colO));
  // ARCOS CALADOS a lo largo de los bordes de las naves (bajo la galería y bajo la bóveda) y vigas lisas en el resto
  const arcA = [], arcB = [];
  const aA = geoArcada(VANO, YG - 0.3 - YCAP, 1.25), aB = geoArcada(VANO, YR - YCAP2, 1.3);
  for (const s of sgn) for (const e of sgn) for (let i = 1; i < NV; i++) {
    const z = e * (REJ[i] + VANO / 2);
    for (const [x, zz, ry] of [[s * NAVE, z, PI / 2], [z, s * NAVE, 0]]) { arcA.push(T4(x, YCAP, zz, ry)); arcB.push(T4(x, YCAP2, zz, ry)); }
  }
  P.add(instancias(aA.g, [aA.mat, M.crema], arcA), instancias(aB.g, [aB.mat, M.crema], arcB, false));
  // vigas de la galería y del techo de las naves laterales entre columnas vecinas
  const vg = caja(1, 0.62, 0.16), vr = caja(1, 0.5, 0.14);
  for (const [x, z] of puntos.values()) for (const [dx, dz] of [[VANO, 0], [0, VANO]]) {
    const x2 = x + dx, z2 = z + dz; if (!puntos.has(x2.toFixed(2) + ',' + z2.toFixed(2))) continue;
    const borde = (Math.abs(Math.abs(x) - NAVE) < 1e-6 && dz && Math.abs(z) >= REJ[1] - 1e-6) || (Math.abs(Math.abs(z) - NAVE) < 1e-6 && dx && Math.abs(x) >= REJ[1] - 1e-6);
    if (borde) continue;    // ahí van los arcos calados
    const ry = dx ? 0 : PI / 2;
    meter('crema', vg, T4((x + x2) / 2, YG - 0.61, (z + z2) / 2, ry, 0, 0, VANO, 1, 1));
    ALTO = true; meter('crema', vr, T4((x + x2) / 2, YR - 0.25, (z + z2) / 2, ry, 0, 0, VANO, 1, 1)); ALTO = false;
  }
  // diagonales del octógono: arco calado a la altura de la galería y arriba, al arranque del tambor
  const Ld = Math.hypot(VANO, VANO);
  const aD = geoArcada(Ld, YG - 0.3 - YCAP, 1.5), aD2 = geoArcada(Ld, YR - YCAP2, 1.5);
  const arcD = [], arcD2 = [];
  for (const sx of sgn) for (const sz of sgn) {
    const cx = sx * (NAVE + REJ[1]) / 2, cz = sz * (NAVE + REJ[1]) / 2, ang = Math.atan2(sz * NAVE - sz * REJ[1], sx * REJ[1] - sx * NAVE);
    arcD.push(T4(cx, YCAP, cz, -ang)); arcD2.push(T4(cx, YCAP2, cz, -ang));
  }
  P.add(instancias(aD.g, [aD.mat, M.crema], arcD), instancias(aD2.g, [aD2.mat, M.crema], arcD2, false));

  // GALERÍAS: suelo (tarima arriba, tablazón pintada abajo), faja con filete rojo y barandilla de hierro con pasamanos de caoba
  const zonas = [];
  for (const s of sgn) for (const e of sgn) {
    zonas.push([[s * NAVE, e * ALA], [s * ALA, e * ALA], [s * ALA, e * LARGO], [s * NAVE, e * LARGO]]);
    zonas.push([[e * ALA, s * NAVE], [e * LARGO, s * NAVE], [e * LARGO, s * ALA], [e * ALA, s * ALA]]);
    zonas.push([[s * NAVE, e * REJ[1]], [s * NAVE, e * ALA], [s * ALA, e * ALA], [s * ALA, e * NAVE], [s * REJ[1], e * NAVE]]);
  }
  for (const z of zonas) {
    const sh = new THREE.Shape(z.map(([x, zz]) => new THREE.Vector2(x, -zz)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(0, YG - 0.3, 0);
    const gs = std(g); uvm(gs, 2.4);
    const pos = gs.attributes.position, nor = gs.attributes.normal, arriba = [], resto = [];
    for (let t = 0; t < pos.count; t += 3) (nor.getY(t) > 0.9 ? arriba : resto).push(t);
    const sub = (L) => { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const A = gs.attributes[k], o = new Float32Array(L.length * 3 * A.itemSize); L.forEach((t, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < A.itemSize; c++) o[(j * 3 + v) * A.itemSize + c] = A.array[(t + v) * A.itemSize + c]; }); q.setAttribute(k, new THREE.BufferAttribute(o, A.itemSize)); } return q; };
    meter('tarimaG', sub(arriba)); meter('cremaB', sub(resto));
    // techos de las naves laterales: cristal plano a YR
    const gt = new THREE.ShapeGeometry(sh); gt.rotateX(-PI / 2); gt.translate(0, YR + 0.02, 0);
    const gts = std(gt); { const p = gts.attributes.position, uv = gts.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.2, p.getZ(i) / 10.2); }
    meter('cristal', gts);
  }
  // barandillas: bordes de las naves y diagonales del octógono
  const lineas = [];
  for (const s of sgn) for (const e of sgn) {
    lineas.push([[s * NAVE, e * REJ[1]], [s * NAVE, e * LARGO]], [[e * REJ[1], s * NAVE], [e * LARGO, s * NAVE]]);
    lineas.push([[s * NAVE, e * REJ[1]], [s * REJ[1], e * NAVE]]);
  }
  const gb = new THREE.Group(); P.add(gb);
  for (const [[x1, z1], [x2, z2]] of lineas) {
    const L = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const pl = new THREE.PlaneGeometry(L, 1.0); { const uv = pl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 2.0); }
    const m = new THREE.Mesh(pl, M.baranda); m.position.set(cx, YG + 0.5, cz); m.rotation.y = -ang; m.castShadow = true; m.receiveShadow = true; gb.add(m);
    meter('caoba', caja(L, 0.07, 0.11), T4(cx, YG + 1.03, cz, -ang));
    meter('crema', caja(L, 0.36, 0.08), T4(cx, YG - 0.12, cz, -ang));
    meter('rojo', caja(L, 0.05, 0.085), T4(cx, YG - 0.2, cz, -ang));
    ALTO = true; meter('crema', caja(L, 0.3, 0.3), T4(cx, YR - 0.15, cz, -ang));
    meter('azul', caja(L, 0.06, 0.32), T4(cx, YR - 0.33, cz, -ang)); ALTO = false;
  }
  // BÓVEDAS de cañón de cristal sobre las cuatro naves, con costillas caladas en cada línea de columnas y correas a lo largo
  ALTO = true;
  const rB = NAVE, costB = geoCostillaBoveda(rB + 0.02, 0.5), cB = [];
  for (const e of sgn) for (const eje of ['z', 'x']) {
    const L = LARGO - REJ[1];
    const cyl = new THREE.CylinderGeometry(rB + 0.06, rB + 0.06, L, 48, 10, true, -PI / 2, PI);
    const g = std(cyl); { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 30 / 8, uv.getY(i) * L / 5.0); }
    const m = eje === 'z' ? T4(0, YR, e * (REJ[1] + L / 2), 0, -PI / 2, 0) : T4(e * (REJ[1] + L / 2), YR, 0, PI / 2, -PI / 2, 0);
    meter('cristal', g, m);
    for (let i = 1; i <= NV; i++) cB.push(eje === 'z' ? T4(0, YR, e * REJ[i], 0) : T4(e * REJ[i], YR, 0, PI / 2));
    for (let k = 1; k < 12; k++) {
      const a = PI * k / 12, y = YR + rB * Math.sin(a), w = rB * Math.cos(a);
      meter('crema', caja(L, 0.07, 0.1), eje === 'z' ? T4(w, y, e * (REJ[1] + L / 2), PI / 2, 0, 0) : T4(e * (REJ[1] + L / 2), y, w, 0, 0, 0));
    }
    for (let i = 0; i < NV * 4; i++) {
      if (i % 4 === 0) continue;
      const d = REJ[1] + i * VANO / 4, g3 = costilla(arco(0, 0, rB - 0.03, 0, PI, 24), 0.05, 0.1, V(0, 0, 1));
      meter('crema', g3, eje === 'z' ? T4(0, YR, e * d, 0) : T4(e * d, YR, 0, PI / 2));
    }
  }
  P.add(instancias(costB.g, [costB.mat, M.crema], cB, false));
  // ventanal en abanico al fondo de cada nave
  for (const e of sgn) for (const eje of ['z', 'x']) {
    const g = new THREE.CircleGeometry(rB + 0.06, 48, 0, PI);
    const gs = std(g); { const p = gs.attributes.position, uv = gs.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, a / PI * 2, r / 1.4); } }
    meter('abanico', gs, eje === 'z' ? T4(0, YR, e * (LARGO - 0.05), e > 0 ? PI : 0) : T4(e * (LARGO - 0.05), YR, 0, e > 0 ? -PI / 2 : PI / 2));
    for (let k = 0; k <= 8; k++) { const a = PI * k / 8; const pts = [V(0.3 * Math.cos(a), 0.3 * Math.sin(a), 0), V(rB * Math.cos(a), rB * Math.sin(a), 0)]; meter('crema', costilla(pts, 0.08, 0.12, V(0, 0, 1)), eje === 'z' ? T4(0, YR, e * (LARGO - 0.1), 0) : T4(e * (LARGO - 0.1), YR, 0, PI / 2)); }
  }
  // MUROS de fuera: zócalo de paneles de madera (0–2,8 m) y ventanales hasta el techo
  const muros = [];
  for (const s of sgn) for (const e of sgn) muros.push([[s * ALA, e * ALA], [s * ALA, e * LARGO]], [[e * ALA, s * ALA], [e * LARGO, s * ALA]]);
  for (const e of sgn) muros.push([[-ALA, e * LARGO], [ALA, e * LARGO]], [[e * LARGO, -ALA], [e * LARGO, ALA]]);
  for (const [[x1, z1], [x2, z2]] of muros) {
    const L = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    meter('paneles', uvm(std(caja(L, 2.8, 0.12)), 1.6), T4(cx, 1.4, cz, -ang));
    const v = new THREE.PlaneGeometry(L, YR - 2.8, 4, 2); const vs = std(v); { const uv = vs.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 3.8, uv.getY(i) * (YR - 2.8) / 3.8); }
    meter('ventana', vs, T4(cx, 2.8 + (YR - 2.8) / 2, cz, -ang));
    meter('crema', caja(L, 0.25, 0.2), T4(cx, 2.85, cz, -ang));
  }
  // TAMBOR y CÚPULA
  const yT = YR, hT = YD - YR;
  for (let k = 0; k < 8; k++) {
    const [x1, z1] = OCT[k], [x2, z2] = OCT[(k + 1) % 8];
    const L = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const recto = Math.abs(x1 - x2) < 1e-6 || Math.abs(z1 - z2) < 1e-6;
    if (recto) {
      const s = new THREE.Shape(); s.moveTo(-L / 2, 0); for (let i = 0; i <= 32; i++) { const a = PI - PI * i / 32; s.lineTo(rB * Math.cos(a), rB * Math.sin(a)); }
      s.lineTo(L / 2, 0); s.lineTo(L / 2, hT); s.lineTo(-L / 2, hT); s.lineTo(-L / 2, 0);
      for (const sg of [-1, 1]) for (const [x, y, r] of [[5.1, 3.4, 0.7], [3.4, 5.6, 0.55], [5.6, 5.9, 0.6]]) {
        const h = new THREE.Path(); h.absarc(sg * x, y, r, 0, PI * 2, true); s.holes.push(h);
        const dc = new THREE.CircleGeometry(r + 0.01, 24); dc.translate(sg * x, y, 0.02); const ds = std(dc); { const uv = ds.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6); }
        meter('ventana', ds, T4(cx, yT, cz, -ang));
      }
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -0.06);
      meter('crema', g, T4(cx, yT, cz, -ang));
    } else {
      const v = new THREE.PlaneGeometry(L, hT - 0.6, 2, 2); const vs = std(v); { const uv = vs.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 2.6, uv.getY(i) * (hT - 0.6) / 3.2); }
      meter('ventana', vs, T4(cx, yT + 0.3 + (hT - 0.6) / 2, cz, -ang));
      for (let j = 0; j <= 4; j++) meter('crema', caja(0.12, hT, 0.16), T4(cx + (j / 4 - 0.5) * L * Math.cos(ang), yT + hT / 2, cz + (j / 4 - 0.5) * L * Math.sin(ang), -ang));
    }
    meter('crema', caja(L, 0.55, 0.3), T4(cx, YD - 0.25, cz, -ang));
    meter('rojo', caja(L, 0.07, 0.32), T4(cx, YD - 0.45, cz, -ang));
    meter('crema', caja(L, 0.4, 0.3), T4(cx, YR + 0.2, cz, -ang));
  }
  const th0 = 0.135;   // abertura de la linterna
  const cups = std(new THREE.SphereGeometry(RO - 0.3, 64, 24, 0, PI * 2, th0, PI / 2 - th0));
  { const uv = cups.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 32, uv.getY(i) * 8.5); }
  meter('cupula', cups, T4(0, YD, 0));
  for (let k = 0; k < 32; k++) {     // nervios de la cúpula
    const a = k / 32 * PI * 2, d = V(Math.cos(a), 0, Math.sin(a)), b = V(-Math.sin(a), 0, Math.cos(a));
    const pts = []; for (let i = 0; i <= 20; i++) { const t = lerp(th0, PI / 2, i / 20), r = RO - 0.5; pts.push(V(d.x * r * Math.sin(t), YD + r * Math.cos(t), d.z * r * Math.sin(t))); }
    meter('crema', costilla(pts, k % 4 === 0 ? 0.16 : 0.09, k % 4 === 0 ? 0.42 : 0.24, b));
  }
  for (const t of [th0, 0.42, 0.72, 1.02, 1.3]) {
    const r = (RO - 0.5) * Math.sin(t), y = YD + (RO - 0.5) * Math.cos(t), pts = [];
    for (let i = 0; i <= 96; i++) { const a = i / 96 * PI * 2; pts.push(V(r * Math.cos(a), y, r * Math.sin(a))); }
    meter('crema', costilla(pts, 0.2, 0.14, V(0, 1, 0)));
  }
  { // linterna
    const rl = (RO - 0.3) * Math.sin(th0), yl = YD + (RO - 0.3) * Math.cos(th0);
    const cs = std(new THREE.CylinderGeometry(rl, rl, 2.4, 24, 1, true)); { const uv = cs.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 1.5); }
    meter('ventana', cs, T4(0, yl + 1.2, 0));
    meter('crema', new THREE.SphereGeometry(rl * 1.05, 24, 8, 0, PI * 2, 0, PI / 2), T4(0, yl + 2.4, 0));
  }
  ALTO = false;
  // TARIMA (el suelo de toda la exposición)
  const suelo = new THREE.PlaneGeometry(2 * LARGO, 2 * LARGO); suelo.rotateX(-PI / 2);
  const ss = std(suelo); uvm(ss, 2.4); meter('tarima', ss);
}

// ------------------------------------------------------------------ LA EXPOSICIÓN: estandartes colgados de las galerías, jarrones en pedestales
function construirExpo(S, P) {
  // estandartes de tela (colores apagados), colgados del borde de las galerías alrededor del crucero y a lo largo de las naves
  const telas = ['telaR', 'telaA', 'telaC', 'telaV'];
  const estandarte = (w, h, sem) => {
    const g = new THREE.PlaneGeometry(w, h, 6, 18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = (h / 2 - y) / h;
      p.setZ(i, 0.035 * Math.sin(x / w * PI * 2 + sem) * u + 0.045 * Math.sin(u * 5 + sem * 2) * u);
      if (u > 0.92) p.setY(i, y + (Math.abs(x) / (w / 2)) * 0.25 * h * (u - 0.92) / 0.08 * 0.5);   // punta abajo
    }
    g.translate(0, -h / 2, 0); g.computeVertexNormals(); return g;
  };
  let n = 0;
  const colgar = (x, z, ang, w, h) => { meter(telas[n % 4], estandarte(w, h, n * 1.7), T4(x, YG - 0.34, z, ang)); E.obst.push([x, z, 0.7]); n++; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // en las diagonales del octógono (hacia dentro del crucero, separados del arco calado)
    for (const f of [0.3, 0.7]) colgar(sx * lerp(NAVE, REJ[1], f) - sx * 0.16, sz * lerp(REJ[1], NAVE, f) - sz * 0.16, Math.atan2(sz, sx), 1.0, 4.2);
    // a lo largo de las naves, en el primer vano
    for (const zz of [REJ[1] + VANO * 0.3, REJ[1] + VANO * 0.7, REJ[2] + VANO * 0.5]) { colgar(sx * (NAVE - 0.2), sz * zz, PI / 2, 1.1, 4.0); colgar(sz * zz, sx * (NAVE - 0.2), 0, 1.1, 4.0); }
  }
  // jarrones de bronce y mármol en pedestales, junto a los pilares de la cúpula
  const jarron = torneado([[0, 0], [0.22, 0], [0.24, 0.05], [0.12, 0.12], [0.1, 0.22], [0.3, 0.45], [0.36, 0.7], [0.3, 0.92], [0.18, 1.02], [0.16, 1.1], [0.26, 1.16], [0.25, 1.2], [0, 1.2]], 20);
  for (const [x, z] of OCT) {
    if (x < 0 && z > NAVE + 1) continue;   // (este quedaba justo detrás del filo en el plano C)
    const d = Math.hypot(x, z), ux = x / d, uz = z / d, px = x - ux * 1.2, pz = z - uz * 1.2;
    meter('marmol', uvm(std(caja(0.9, 1.3, 0.9)), 1), T4(px, 0.65, pz));
    meter('marmol', uvm(std(caja(1.05, 0.12, 1.05)), 1), T4(px, 1.36, pz));
    meter('bronce', jarron, T4(px, 1.42, pz, 0, 0, 0, 1.3));
    E.obst.push([px, pz, 0.85]);
  }
  construirColumna();
}

// LA COLUMNA DE HIERRO FUNDIDO (pintada de negro) de un expositor de fundiciones, a la derecha y detrás de la torre: el rebobinado acaba
// pasando por detrás de ella, por su lado en sombra, y la columna tapa todo el cuadro justo al cambiar a la fábrica (corte escondido)
const COLCAM = { p: V(6.0, 4.6, -0.45), yaw: 96 * RAD, pitch: 0, d: 0.58 };   // la cámara al acabar 'rebobina' y la distancia al eje
function construirColumna() {
  const f = V(-Math.sin(COLCAM.yaw), 0, -Math.cos(COLCAM.yaw)), der = V(-f.z, 0, f.x).normalize();
  const c = COLCAM.p.clone().addScaledVector(f, COLCAM.d).setY(0);
  E.columna = { x: c.x, z: c.z, r: 0.21, cam: { ...COLCAM, der } };
  const T = y => T4(c.x, y, c.z);
  meter('hierroOsc', uvm(std(caja(0.78, 0.62, 0.78)), 1), T(0.31));
  meter('hierroOsc', uvm(std(caja(0.9, 0.08, 0.9)), 1), T(0.66));
  meter('hierroOsc', torneado([[0, 0], [0.34, 0], [0.34, 0.04], [0.31, 0.07], [0.33, 0.12], [0.27, 0.18], [0.25, 0.22], [0.27, 0.25], [0.22, 0.3], [0.215, 0.34], [0, 0.34]], 32), T(0.7));
  // fuste estriado (16 estrías), de 1,04 a 5,2 m, algo más fino arriba
  const h = 4.16, sh = new THREE.CylinderGeometry(0.185, 0.21, h, 96, 12, true), p = sh.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), e = Math.pow(0.5 + 0.5 * Math.cos(16 * a), 3), k = (r - 0.012 * e) / r; p.setX(i, x * k); p.setZ(i, z * k); }
  sh.computeVertexNormals(); sh.translate(0, h / 2, 0);
  meter('hierroOsc', sh, T(1.04));
  meter('hierroOsc', torneado([[0, 0], [0.2, 0], [0.21, 0.03], [0.19, 0.06], [0.2, 0.09], [0.24, 0.2], [0.3, 0.36], [0.33, 0.42], [0, 0.42]], 32), T(5.18));
  meter('hierroOsc', uvm(std(caja(0.72, 0.09, 0.72)), 1), T(5.64));
  meter('hierroOsc', torneado([[0, 0], [0.16, 0], [0.18, 0.05], [0.1, 0.12], [0.09, 0.2], [0.24, 0.38], [0.27, 0.55], [0.22, 0.7], [0.14, 0.76], [0.17, 0.8], [0, 0.8]], 24), T(5.69));
  E.obst.push([c.x, c.z, 1.0]);
}

// ------------------------------------------------------------------ ASSETS DE OTRAS PIEZAS (con provisionales)
let FR = {}, GE = {};
const PROV = { freno: [], gente: [] };   // lo que aún es provisional (para el informe y la consola)
async function cargarModulos() {
  try { FR = await import('./freno.js'); } catch (e) { FR = {}; console.log('palacio: freno.js aún no está: provisional'); }
  try { GE = await import('./gente.js'); } catch (e) { GE = {}; console.log('palacio: gente.js aún no está (' + (e.message || e).split('\n')[0] + '): provisional'); }
}
function usa(mod, nombre, prov, ...args) {
  const f = mod === 'freno' ? FR[nombre] : GE[nombre];
  if (typeof f === 'function') { try { const r = f(...args); if (r) return r; } catch (e) { console.error(`ERROR palacio: ${mod}.js ${nombre}(): ${e.message}`); } }
  if (!PROV[mod].includes(nombre)) PROV[mod].push(nombre);
  return prov(...args);
}
async function usaAsync(nombre, S) {
  const f = GE[nombre];
  if (typeof f === 'function') { try { await f(S); return; } catch (e) { console.error('ERROR palacio: gente.js ' + nombre + ': ' + e.message); } }
  if (!PROV.gente.includes(nombre)) PROV.gente.push(nombre);
  await S.R.cargarCuerpos(['hombre', 'hombre_ancho', 'hombre_alto', 'mujer']);
}

// --- provisionales de freno.js (misma forma) ---
const PASO_PROV = 0.075;
function provGuia(S, alto, o = {}) {
  const lado = o.lado ?? 1, g = new THREE.Group(), w = 0.16, d = 0.16, td = 0.035, paso = PASO_PROV;
  const cuerpo = new THREE.Mesh(uvm(std(caja(w, alto, d)), 0.7), M.roble); cuerpo.position.set(-lado * w / 2, alto / 2, 0); g.add(cuerpo);
  const s = new THREE.Shape(); s.moveTo(0, 0);
  const n = Math.floor(alto / paso);
  for (let k = 0; k < n; k++) { const y = k * paso; s.lineTo(td, y + paso * 0.92); s.lineTo(0, y + paso * 0.92); s.lineTo(0, y + paso); }
  s.lineTo(0, 0);
  const gd = new THREE.ExtrudeGeometry(s, { depth: d * 0.7, bevelEnabled: false }); gd.translate(0, 0, -d * 0.35);
  if (lado < 0) gd.scale(-1, 1, 1);
  const dientes = new THREE.Mesh(uvm(std(gd), 0.3), M.roble); g.add(dientes);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  g.userData.cara = 0; g.userData.diente = td;
  return g;
}
function provMaterialCuerda() { return new THREE.MeshStandardMaterial({ color: 0x9a8762, roughness: 0.95 }); }
function provTuboCuerda(S, puntos, radio = RCU) {
  const c = new THREE.CatmullRomCurve3(puntos), g = new THREE.TubeGeometry(c, Math.max(8, puntos.length * 6), radio, 8);
  const m = new THREE.Mesh(g, M.cuerda || (M.cuerda = provMaterialCuerda())); m.castShadow = true; return m;
}
function provFibras(S, n = 60) {
  const g = new THREE.CylinderGeometry(0.0012, 0.0008, 0.05, 3); g.translate(0, 0.025, 0);
  const im = new THREE.InstancedMesh(g, M.cuerda || (M.cuerda = provMaterialCuerda()), n); im.frustumCulled = false; return im;
}
function provPlataforma(S, o = {}) {
  const G = new THREE.Group(), sep = 2.04;
  const suelo = new THREE.Mesh(uvm(std(caja(1.8, 0.09, 1.8)), 1.2), M.tablas); suelo.position.y = -0.045; G.add(suelo);
  for (const s of [-1, 1]) {
    const poste = new THREE.Mesh(uvm(std(caja(0.12, 2.6, 0.14)), 0.7), M.roble); poste.position.set(s * 0.93, 1.15, 0); G.add(poste);
    const tir = new THREE.Mesh(uvm(std(caja(0.08, 0.08, 1.8)), 0.7), M.roble); tir.position.set(s * 0.85, -0.13, 0); G.add(tir);
    const dg = new THREE.Mesh(uvm(std(caja(0.07, 1.5, 0.07)), 0.7), M.roble); dg.position.set(s * 0.7, 0.62, -0.62); dg.rotation.z = s * 0.42; G.add(dg);
  }
  const trav = new THREE.Mesh(uvm(std(caja(2.0, 0.2, 0.18)), 0.7), M.roble); trav.position.set(0, 2.38, 0); G.add(trav);
  const hojas = [], mH = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.42, metalness: 0.8 });
  for (let k = 0; k < 5; k++) {
    const L = 1.5 - k * 0.2, y0 = 2.5 + k * 0.016;
    const mk = (c) => { const pts = []; for (let i = 0; i <= 20; i++) { const x = (i / 20 - 0.5) * L; pts.push(V(x, y0 + c * (1 - (2 * x / 1.5) ** 2), 0)); } return costilla(pts, 0.07, 0.014, V(0, 0, 1)); };
    const g0 = mk(0.0), g1 = mk(0.13); g0.morphAttributes.position = [g1.attributes.position]; g0.morphAttributes.normal = [g1.attributes.normal];
    const h = new THREE.Mesh(g0, mH); h.morphTargetInfluences = [1]; G.add(h); hojas.push(h);
  }
  const garras = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0.03); sh.lineTo(0.16, -0.05); sh.lineTo(0.19, -0.11); sh.lineTo(0.12, -0.08); sh.lineTo(0, -0.03); sh.lineTo(-0.05, 0);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1 }); gg.translate(0, 0, -0.025); if (s < 0) gg.scale(-1, 1, 1);
    const ga = new THREE.Mesh(gg, M.hierro); ga.position.set(s * 0.8, 2.25, 0.1); G.add(ga); garras.push(ga);
  }
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  if (o.carga) {
    const cj = (w, h, d, x, y, z, r) => { const m = new THREE.Mesh(uvm(std(caja(w, h, d)), 0.6), M.tablas); m.position.set(x, y + h / 2, z); m.rotation.y = r; m.castShadow = m.receiveShadow = true; G.add(m); };
    cj(0.6, 0.5, 0.5, 0.45, 0, -0.45, 0.1); cj(0.5, 0.4, 0.45, 0.5, 0.5, -0.43, -0.05); cj(0.55, 0.45, 0.5, -0.5, 0, -0.5, -0.12);
    const barril = torneado([[0, 0], [0.2, 0], [0.24, 0.3], [0.2, 0.62], [0, 0.62]], 18);
    for (const [x, z] of [[0.55, 0.3], [0.1, -0.55]]) { const b = new THREE.Mesh(barril, M.caoba); b.position.set(x, 0, z); b.castShadow = b.receiveShadow = true; G.add(b); }
  }
  G.userData.enganche = V(0, 2.5 + 0.13 + 0.03, 0);
  G.userData.separacion = sep; G.userData.garras = garras;
  G.userData.set = (c) => { for (const h of hojas) h.morphTargetInfluences[0] = c; garras.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * lerp(-0.25, 0.35, c); }); G.userData.enganche.y = 2.5 + 0.13 * c + 0.03; };
  G.userData.set(1);
  return G;
}
// --- provisionales de gente.js (solo si gente.js falla): una persona del kit con sombrero, y la multitud con las mismas personas ---
function provPersona(S, o = {}) {
  const p = S.R.curioso({ seed: o.seed ?? 1, cuerpo: o.cuerpo, arriba: o.arriba ?? 0x1b1b1d, abajo: 0x232220, zapatos: 0x121110, abrigo: true, manga: 'larga', movil: false, pelo: 0x2a1d14 });
  const base = p.posar.bind(p);
  p.posar = (n, op = {}) => base(['depie', 'andando', 'manos_boca'].includes(n) ? n : 'depie', op);
  p.hacha = () => p; p.userData = p.userData || {};
  return p;
}
const PGEN = {
  otis(S) { return provPersona(S, { cuerpo: 'hombre_ancho', seed: 11, arriba: 0x151517 }); },
  ayudante(S) {
    const p = provPersona(S, { cuerpo: 'hombre_alto', seed: 23, arriba: 0xc9bfa8 });
    const h = new THREE.Group(); h.userData.filo = V(0, 0.85, 0.15); p.G.add(h); p.hachaG = h;
    p.userData.filo = () => { h.updateMatrixWorld(true); return h.localToWorld(h.userData.filo.clone()); };
    p.hacha = k => { h.position.set(-0.4, 1.9 - 0.6 * k, 0.4 * k); h.rotation.set(-1.5 * k, 0, 0); return p; };
    return p;
  },
  multitud(S, o = {}) {
    const G = new THREE.Group(), L = (o.puntos || []).slice(0, 12).map((q, i) => { const p = provPersona(S, { seed: i + 3 }); p.G.position.copy(q); p.G.rotation.y = Math.atan2(-q.x, -q.z); G.add(p.G); return p; });
    G.userData.personas = L; G.userData.animar = () => {}; return G;
  },
};

// ------------------------------------------------------------------ GENTE: Otis, el ayudante (colocado según su golpe de verdad) y la multitud
// la garra de la derecha (x > 0 en el mundo): la de los planos de cerca
function garraDerecha() {
  const L = (E.plat && E.plat.userData.garras) || []; let best = null, bx = -1e9;
  E.plat.updateMatrixWorld(true);
  for (const g of L) { const x = g.getWorldPosition(V(0, 0, 0)).x; if (x > bx) { bx = x; best = g; } }
  return best;
}
function hachaDe(p) { return p.hachaG || (p.hacha && p.hacha.isObject3D ? p.hacha : null); }
function posarHacha(p, k) { if (typeof p.hacha === 'function') p.hacha(k); else p.posar('hacha', { k }); }
function filo(p) { const f = (p.userData && p.userData.filo) || p.filo; return typeof f === 'function' ? f.call(p) : null; }
// el ayudante: se busca en su golpe (cuerpo en el origen mirando a +z) el instante en que el filo va de frente y en horizontal (corta una
// cuerda vertical de verdad) y se le coloca para que en ese instante el filo esté en la cuerda a Y_CORTE, girado ROT_AYUD
function colocarAyudante(S) {
  const a = E.ayud, h = hachaDe(a);
  a.G.position.set(0, 0, 0); a.G.rotation.set(0, 0, 0); a.G.updateMatrixWorld(true);
  const q = new THREE.Quaternion(), tray = [];
  for (let i = 0; i <= 120; i++) {
    const k = i / 120; posarHacha(a, k); a.G.updateMatrixWorld(true);
    const f = filo(a); if (!f) continue;
    const d = h ? V(0, 0, 1).applyQuaternion(h.getWorldQuaternion(q)) : V(0, 0, 1);
    tray.push({ k, f: f.clone(), d });
  }
  E.tray = tray;
  let best = null;
  for (const t of tray) { if (t.k < 0.3 || t.k > 0.62) continue; const s = t.d.z - Math.abs(t.d.y) * 1.2 - Math.abs(t.d.x) * 0.3; if (!best || s > best.s) best = { ...t, s }; }
  if (!best) best = { k: 0.45, f: V(-0.41, 2.23, 0.63), d: V(0.19, -0.06, 0.98) };
  E.kc = best.k;
  // la cuerda (su eje) justo pasado el filo: el filo la toca
  const dh = V(best.d.x, 0, best.d.z).normalize();
  const cu = best.f.clone().addScaledVector(dh, RCU + 0.002);
  E.YC = Y_CORTE - cu.y;                                        // suelo de la pasarela
  const c = Math.cos(ROT_AYUD), s = Math.sin(ROT_AYUD);
  const wx = cu.x * c + cu.z * s, wz = -cu.x * s + cu.z * c;    // la cuerda, girada con el cuerpo
  E.posAyud = V(-wx, E.YC, -wz); E.rotAyud = ROT_AYUD;
  // el filo entra en la cuerda (1 cm de 3,6) hasta el congelado: k un poco mayor que kc
  const avance = t => V(t.f.x - best.f.x, 0, t.f.z - best.f.z).dot(dh);
  let kd = E.kc, kp = E.kc; for (const t of tray) { if (t.k > E.kc && avance(t) < 0.011) kd = t.k; if (t.k > E.kc && avance(t) < 2 * RCU + 0.006) kp = t.k; }
  E.kd = Math.max(kd, E.kc + 0.004); E.kp = Math.max(kp, E.kd + 0.01);
  // final del golpe (en el desenlace): sigue de largo hasta aquí y se queda
  E.kf = Math.max(E.kp + 0.03, Math.min(0.64, E.kc + 0.2));
  a.G.position.copy(E.posAyud); a.G.rotation.y = E.rotAyud; posarHacha(a, 0);
}
async function construirGente(S, P) {
  await usaAsync('cargarGente', S);
  E.otis = usa('gente', 'otis', PGEN.otis, S, { levita: true });
  E.ayud = usa('gente', 'ayudante', PGEN.ayudante, S, {});
  P.add(E.otis.G, E.ayud.G);
  colocarAyudante(S);
}
// la multitud: delante de la torre (densa) y alrededor (menos), fuera del cordón, sin pisar el sitio de la cámara de los planos bajos
function construirMultitud(S, P) {
  const dentroCordon = (x, z, m = 0) => (x / (CORDON.rx + m)) ** 2 + (z / (CORDON.rz + m)) ** 2 < 1;
  const libres = E.camBaja || [];
  const pts = [], rng = i => rnd(i * 1.618 + 0.37);
  for (let i = 0; pts.length < 270 && i < 40000; i++) {
    const a = (rng(i) - 0.5) * 2 * PI, delante = Math.cos(a) > 0.2;
    if (!delante && rng(i + 777) < 0.62) continue;                    // detrás y a los lados, menos gente
    const r = lerp(0, 1, Math.pow(rng(i + 9999), 0.85)) * (delante ? 13.5 : 11) + 3.2;
    const x = Math.sin(a) * r * 1.3, z = Math.cos(a) * r;
    if (dentroCordon(x, z, 0.55)) continue;
    if (!((Math.abs(x) <= ALA - 0.6 && Math.abs(z) <= LARGO - 0.6) || (Math.abs(z) <= ALA - 0.6 && Math.abs(x) <= LARGO - 0.6))) continue;
    if (E.obst.some(([ox, oz, r]) => Math.hypot(ox - x, oz - z) < r)) continue;
    if (libres.some(c => Math.hypot(c.x - x, c.z - z) < 0.9)) continue;
    if ((E.cunas || []).some(([c, f]) => { const dx = x - c.x, dz = z - c.z, al = dx * f.x + dz * f.z, lat = Math.abs(dx * f.z - dz * f.x); return al > -0.3 && al < 2.4 && lat < 0.5 + 0.35 * Math.max(0, al); })) continue;
    if (pts.some(p => Math.hypot(p.x - x, p.z - z) < 0.62)) continue;
    pts.push(V(x, 0, z));
  }
  E.puntosMultitud = pts;
  const frente = pts.filter(p => p.z > 1.0 && Math.abs(p.x) < 8 && p.z < 17), resto = pts.filter(p => !frente.includes(p));
  const mira = V(0, HP0 + 1.2, 0);
  E.mulF = usa('gente', 'multitud', PGEN.multitud, S, { puntos: frente, n: frente.length, mira, cerca: 8, cercaDe: E.cercaDe || V(-0.7, 0, 8.8), seed: 7 });
  E.mulR = usa('gente', 'multitud', PGEN.multitud, S, { puntos: resto, n: resto.length, mira, cerca: 0, seed: 19, sombras: false });
  P.add(E.mulF, E.mulR);
  for (const P2 of E.mulF.userData.personas || []) P2._p0 = { p: P2.G.position.clone(), r: P2.G.rotation.y };
  // gente asomada a las galerías alrededor del crucero (de lejos)
  const pg = [];
  for (let i = 0; pg.length < 46 && i < 2000; i++) {
    const u = rnd(i * 2.71 + 5), lado = Math.floor(rnd(i * 1.3) * 3), sx = rnd(i * 3.1) < 0.5 ? -1 : 1, sz = rnd(i * 4.7) < 0.6 ? -1 : 1;
    let x, z;
    if (lado === 0) { x = sx * (NAVE + 0.6); z = sz * lerp(REJ[1], REJ[3], u); }
    else if (lado === 1) { x = sx * lerp(NAVE, REJ[1], u); z = sz * lerp(REJ[1], NAVE, u); const nn = V(sx, 0, sz).normalize(); x += nn.x * 0.6; z += nn.z * 0.6; }
    else { z = sz * (NAVE + 0.6); x = sx * lerp(REJ[1], REJ[3], u); }
    if (pg.some(p => Math.hypot(p.x - x, p.z - z) < 0.62)) continue;
    pg.push(V(x, YG, z));
  }
  E.mulG = usa('gente', 'multitud', PGEN.multitud, S, { puntos: pg, n: pg.length, mira: V(0, HP0, 0), cerca: 0, seed: 31, sombras: false });
  P.add(E.mulG);
}

// ------------------------------------------------------------------ LA TORRE DE OTIS, la plataforma, la pasarela, la cuerda
function construirTorre(S, P) {
  const T = new THREE.Group(); P.add(T); E.torre = T;
  E.plat = usa('freno', 'plataformaOtis', provPlataforma, S, { carga: true });
  const sep = E.plat.userData.separacion ?? 2.04; E.sep = sep;
  E.guias = [];
  for (const s of [-1, 1]) {
    const g = usa('freno', 'guiaDentada', provGuia, S, HT, { lado: -s });
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g);
    const cara = g.userData.cara ?? (s > 0 ? bb.min.x : bb.max.x);
    g.position.set(s * sep / 2 - cara, 0, 0); T.add(g); E.guias.push(g);
  }
  const gx = sep / 2 + 0.16;     // por fuera de las guías
  // durmientes en el suelo, tornapuntas, jabalcones y los dos cabezales (delante y detrás de la cuerda) con las dos poleas entre ellos
  for (const s of [-1, 1]) {
    madero(V(s * (gx - 0.08), 0.12, -2.0), V(s * (gx - 0.08), 0.12, 2.0), 0.24, 0.24);
    for (const e of [-1, 1]) {
      madero(V(s * (gx - 0.02), 8.6, e * 0.02), V(s * (gx + 2.6), 0.2, e * 1.9), 0.15, 0.15);
      madero(V(s * (gx + 2.6), 0.1, e * 1.9), V(s * (gx - 0.08), 0.1, e * 1.9), 0.18, 0.18);
      madero(V(s * (gx - 0.02), 4.2, e * 0.05), V(s * (gx - 0.02), 0.3, e * 1.85), 0.13, 0.13);
      madero(V(s * (gx - 0.04), HT - 1.3, e * 0.2), V(s * 0.45, HT + 0.02, e * 0.2), 0.12, 0.12);   // jabalcones de los cabezales
    }
  }
  for (const e of [-1, 1]) madero(V(-gx - 0.2, 0.12, e * 2.0), V(gx + 0.2, 0.12, e * 2.0), 0.22, 0.22);
  for (const e of [-1, 1]) madero(V(-gx - 0.35, HT + 0.17, e * 0.2), V(XTOR + 0.5, HT + 0.17, e * 0.2), 0.3, 0.14, 'roble', PI / 2);   // cabezales
  // poleas (hierro fundido con radios) con su eje entre los dos cabezales
  const polea = () => {
    const g = new THREE.Group();
    const llanta = torneado([[RPOL - 0.05, -0.045], [RPOL + 0.02, -0.05], [RPOL - 0.005, -0.02], [RPOL - 0.025, 0], [RPOL - 0.005, 0.02], [RPOL + 0.02, 0.05], [RPOL - 0.05, 0.045], [RPOL - 0.05, -0.045]], 40);
    llanta.rotateX(PI / 2); g.add(new THREE.Mesh(llanta, M.hierroP));
    for (let k = 0; k < 6; k++) { const r = caja(0.035, RPOL - 0.08, 0.025); r.translate(0, (RPOL - 0.08) / 2 + 0.05, 0); r.rotateZ(k * PI / 3); g.add(new THREE.Mesh(r, M.hierroP)); }
    const cubo = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 16); cubo.rotateX(PI / 2); g.add(new THREE.Mesh(cubo, M.hierroP));
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return g;
  };
  E.polea1 = polea(); E.polea1.position.set(XP1, YPOL, 0); T.add(E.polea1);
  E.polea2 = polea(); E.polea2.position.set(XP2, YPOL, 0); T.add(E.polea2);
  for (const x of [XP1, XP2]) {
    meter('hierro', new THREE.CylinderGeometry(0.03, 0.03, 0.4, 10), T4(x, YPOL, 0, 0, PI / 2));
    for (const e of [-1, 1]) {   // cojinetes sobre los cabezales: una pieza de hierro que sube del cabezal al eje
      meter('hierro', caja(0.16, YPOL - (HT + 0.32) + 0.08, 0.05), T4(x, (YPOL + HT + 0.32) / 2, e * 0.12));
    }
  }
  // EL TORNO (abajo, a la derecha): bastidor de hierro fundido, tambor con la cuerda, rueda dentada y manivelas
  { const tg = new THREE.Group(); tg.position.set(XTOR + 0.2, 0, 0); T.add(tg); E.torno = tg;
    const rt = 0.2, yt = 0.78;
    for (const e of [-1, 1]) {
      const s = new THREE.Shape(); s.moveTo(-0.45, 0); s.lineTo(0.45, 0); s.lineTo(0.1, yt + 0.12); s.lineTo(-0.1, yt + 0.12); s.lineTo(-0.45, 0);
      const h = new THREE.Path(); h.moveTo(-0.22, 0.12); h.lineTo(0.22, 0.12); h.lineTo(0.05, yt - 0.12); h.lineTo(-0.05, yt - 0.12); h.lineTo(-0.22, 0.12); s.holes.push(h);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 }); g.translate(0, 0, -0.025);
      const m = new THREE.Mesh(g, M.hierroP); m.position.z = e * 0.45; tg.add(m);
    }
    const tam = new THREE.CylinderGeometry(rt, rt, 0.8, 24); tam.rotateX(PI / 2); const tm = new THREE.Mesh(tam, M.hierroP); tm.position.y = yt; tg.add(tm);
    const rollo = new THREE.CylinderGeometry(rt + 0.045, rt + 0.045, 0.62, 24); rollo.rotateX(PI / 2); const rl = new THREE.Mesh(rollo, E.mCuerda); rl.position.y = yt; tg.add(rl);
    const rueda = new THREE.TorusGeometry(0.42, 0.03, 8, 40); const ru = new THREE.Mesh(rueda, M.hierroP); ru.position.set(0, yt, 0.53); tg.add(ru);
    for (let k = 0; k < 6; k++) { const r = caja(0.03, 0.42, 0.02); r.translate(0, 0.21, 0); r.rotateZ(k * PI / 3); const m = new THREE.Mesh(r, M.hierroP); m.position.set(0, yt, 0.53); tg.add(m); }
    for (const e of [-1, 1]) { const mv = caja(0.04, 0.36, 0.04); mv.translate(0, -0.18, 0); const m = new THREE.Mesh(mv, M.hierroP); m.position.set(0.25, yt + 0.25, e * 0.55); m.rotation.z = 0.6; tg.add(m); const pu = new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10); pu.rotateX(PI / 2); const pm = new THREE.Mesh(pu, M.caoba); pm.position.set(0.25 + 0.36 * Math.sin(0.6), yt + 0.25 - 0.36 * Math.cos(0.6), e * 0.68); tg.add(pm); }
    tg.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  }
  // LA PASARELA del ayudante: tablero detrás de la cuerda, bajo sus pies, colgado de la guía derecha y de dos pies derechos hasta el suelo,
  // con barandilla detrás y escalera de mano para subir
  { const pa = E.posAyud, y = E.YC, x0 = Math.min(pa.x - 0.5, -0.2), x1 = gx + 0.1, z0 = pa.z - 0.45, z1 = Math.min(pa.z + 0.36, -0.3);
    E.pasarela = { x0, x1, z0, z1, y };
    madero(V(x0, y - 0.03, (z0 + z1) / 2), V(x1, y - 0.03, (z0 + z1) / 2), z1 - z0, 0.06, 'tablas', PI / 2);
    for (const z of [z0 + 0.06, z1 - 0.06]) madero(V(x0, y - 0.13, z), V(x1, y - 0.13, z), 0.1, 0.14);                  // largueros
    madero(V(sep / 2 + 0.08, y - 0.13, -0.08), V(sep / 2 + 0.08, y - 0.13, z1 - 0.06), 0.12, 0.14);                     // brazo desde la guía
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      madero(V(x, 0, z0 - 0.07), V(x, y + 1.05, z0 - 0.07), 0.12, 0.12);                                               // pies derechos
      madero(V(x, y - 0.13, z0 - 0.07), V(x, y - 0.13, z1 - 0.06), 0.1, 0.12);
    }
    for (const yy of [y + 0.5, y + 1.0]) madero(V(x0, yy, z0 - 0.07), V(x1, yy, z0 - 0.07), 0.06, 0.08);               // barandilla detrás
    madero(V(x0 + 0.06, y + 1.0, z0 - 0.07), V(x0 + 0.06, y + 1.0, z1 - 0.1), 0.06, 0.08);                               // y al lado
    for (let k = 0; k < 3; k++) { const ya = lerp(0.3, y - 0.4, k / 3), yb = lerp(0.3, y - 0.4, (k + 1) / 3); madero(V(x0 + 0.06, ya, z0 - 0.07), V(x1 - 0.06, yb, z0 - 0.07), 0.07, 0.07); }   // tornapuntas
    // escalera de mano detrás, apoyada en la pasarela
    const zA = z0 - 0.95, zB = z0 - 0.2, xe = (x0 + x1) / 2;
    for (const s of [-1, 1]) madero(V(xe + s * 0.22, 0, zA), V(xe + s * 0.22, y + 0.9, zB), 0.06, 0.09);
    for (let k = 1; k < Math.floor((y + 0.6) / 0.3); k++) { const t = k * 0.3 / (y + 0.9), zz = lerp(zA, zB, t); madero(V(xe - 0.22, t * (y + 0.9), zz), V(xe + 0.22, t * (y + 0.9), zz), 0.035, 0.035); }
  }
  // CORDÓN de terciopelo alrededor de la torre, con postes de latón (la gente no pasa de ahí)
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * PI * 2, x = Math.sin(a) * CORDON.rx, z = Math.cos(a) * CORDON.rz;
    meter('laton', torneado([[0, 0], [0.13, 0], [0.12, 0.04], [0.03, 0.08], [0.022, 0.85], [0.035, 0.88], [0.04, 0.95], [0, 0.98]], 14), T4(x, 0, z));
    const a2 = (k + 1) / 16 * PI * 2, x2 = Math.sin(a2) * CORDON.rx, z2 = Math.cos(a2) * CORDON.rz, pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(V(lerp(x, x2, u), 0.9 - 0.14 * Math.sin(u * PI), lerp(z, z2, u))); }
    (ACC.terciopelo ||= []).push(std(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.018, 6)));
  }
  T.add(E.plat);
  // la cuerda fija de arriba: sobre las dos poleas y bajada al torno
  const pts = [];
  for (let i = 0; i <= 10; i++) { const a = PI - PI / 2 * i / 10; pts.push(V(XP1 + RPOL * Math.cos(a), YPOL + RPOL * Math.sin(a), 0)); }
  for (let i = 1; i <= 10; i++) { const a = PI / 2 - PI / 2 * i / 10; pts.push(V(XP2 + RPOL * Math.cos(a), YPOL + RPOL * Math.sin(a), 0)); }
  pts.push(V(XTOR, 4, 0), V(XTOR, 0.78 + 0.25, 0));
  E.cuerdaFija = usa('freno', 'tuboCuerda', provTuboCuerda, S, pts, RCU); T.add(E.cuerdaFija);
  E.fibras = usa('freno', 'fibras', provFibras, S, 70); T.add(E.fibras); E.fibras.visible = false; E.fibras.frustumCulled = false;
  E.nFibras = E.fibras.count;
}
// la altura de arriba de la plataforma: que, con el muelle recto, la punta de la garra quede en el hueco de un diente y caiga ≈ 0,9 dientes
const DY0 = 0.045;   // lo que cae la plataforma hasta que la garra apoya en el suelo de un diente (≤ un paso)
function ajustarAltura(S) {
  E.HP = HP0; E.caida = 0.065;
  const ud = E.plat.userData;
  if (typeof ud.alturaApoyo === 'function') {   // freno.js: la altura a la que queda apoyada si cae desde y
    E.apoyo = ud.alturaApoyo(HP0); E.HP = E.apoyo + DY0; E.caida = DY0;
    if (Math.abs(ud.alturaApoyo(E.HP) - E.apoyo) > 1e-6) console.error('ERROR palacio: alturaApoyo no cuadra');
    E.plat.position.set(0, E.HP, 0);
    console.log(`palacio: plataforma a ${E.HP.toFixed(3)} m; cae ${(E.caida * 100).toFixed(1)} cm hasta el diente (freno.js)`);
    return;
  }
  const g = garraDerecha(), guia = E.guias[1];
  if (!g || !guia) return;
  const ray = new THREE.Raycaster(), paso = FR.PASO || PASO_PROV, objetivo = 0.86 * paso;
  const punta = () => {   // el vértice de la garra derecha más hacia fuera (mundo)
    E.plat.updateMatrixWorld(true); g.updateMatrixWorld(true);
    let best = null; const v = V(0, 0, 0);
    g.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (!best || v.x > best.x) best = v.clone(); } });
    return best;
  };
  let mejor = null;
  E.plat.userData.set(0);
  for (let i = 0; i < 60; i++) {
    const hp = HP0 + paso * i / 60;
    E.plat.position.set(0, hp, 0); const p = punta(); if (!p) break;
    const o = V(p.x - 0.004, p.y, p.z);
    ray.set(o, V(0, -1, 0)); ray.far = paso * 1.5; const ab = ray.intersectObject(guia, true)[0];
    ray.set(o, V(0, 1, 0)); const ar = ray.intersectObject(guia, true)[0];
    if (!ab || !ar || ar.distance < 0.006) continue;
    const n = ab.face ? ab.face.normal.clone().transformDirection(ab.object.matrixWorld) : V(0, 1, 0);
    if (n.y < 0.7) continue;
    const d = ab.distance;
    if (!mejor || Math.abs(d - objetivo) < Math.abs(mejor.d - objetivo)) mejor = { hp, d };
  }
  E.plat.userData.set(1);
  if (mejor) { E.HP = mejor.hp; E.caida = mejor.d; }
  E.apoyo = E.HP - E.caida;
  E.plat.position.set(0, E.HP, 0);
  console.log(`palacio: plataforma a ${E.HP.toFixed(3)} m; la garra cae ${(E.caida * 100).toFixed(1)} cm hasta el diente (paso ${(paso * 100).toFixed(1)} cm)`);
}
// cuerda principal (del ojo del muelle a la polea), entera, cortándose o cortada: se rehace en cada fotograma
function tramo(S, nombre, pts, r = RCU, s0 = 0) {   // un tramo de cuerda que se conserva entre fotogramas (se rehace su geometría)
  let m = E[nombre];
  if (!m) { m = usa('freno', 'tuboCuerda', provTuboCuerda, S, pts, r, { s0 }); m.frustumCulled = false; E.torre.add(m); E[nombre] = m; }
  else if (m.userData.actualizar) m.userData.actualizar(pts, r, { s0 });
  else { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 6), r, 8); }
  m.visible = true; return m;
}
function ponerCuerda(S, st) {
  const pl = E.plat; pl.updateMatrixWorld(true);
  const ojo = pl.localToWorld(pl.userData.enganche.clone());
  const top = V(0, YPOL, 0), yc = Y_CORTE;
  for (const n of ['cuerda', 'cuerdaArriba', 'cuerdaHilo']) if (E[n]) E[n].visible = false;
  const sway = (st.sway ?? 0);
  const corte = st.corte ?? 0, partida = st.partida ?? 0;
  if (partida <= 0) {
    if (corte <= 0) {
      const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(V(sway * Math.sin(u * PI), lerp(ojo.y, top.y, u), 0)); }
      tramo(S, 'cuerda', pts);
    } else {
      // el filo dentro de la cuerda: dos tramos y, entre ellos, lo que queda sin cortar (más fino, al otro lado del filo)
      const gap = 0.006 + 0.01 * corte, lado = E.dirCorte.clone().multiplyScalar(RCU * corte * 0.9);
      const a = [], b = [];
      for (let i = 0; i <= 6; i++) { const u = i / 6; a.push(V(sway * Math.sin(u * PI * 0.5), lerp(ojo.y, yc - gap, u), 0)); b.push(V(0, lerp(yc + gap, top.y, u), 0)); }
      tramo(S, 'cuerda', a); tramo(S, 'cuerdaArriba', b, RCU, yc + gap - ojo.y);
      const c = [V(lado.x, yc - gap - 0.012, lado.z), V(lado.x, yc, lado.z), V(lado.x, yc + gap + 0.012, lado.z)];
      tramo(S, 'cuerdaHilo', c, RCU * Math.max(0.15, 1 - corte), yc - gap - ojo.y);
    }
    return;
  }
  // partida: el trozo de arriba sube como un látigo (se recoge hacia la polea y se curva); el de abajo cae flojo sobre el muelle
  const k = partida, sube = eo(cl(k * 1.25)), pts = [];
  const fin = V(0.22 * Math.sin(k * 6) * (1 - sube) * sm(k, 0, 0.15), lerp(yc + 0.02, YPOL - RPOL * 0.2, sube), -0.14 * sube * (1 - sube) * 4);
  for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(fin.clone().lerp(top, u).add(V(0.3 * Math.sin(u * PI) * Math.sin(k * 9 + u * 4) * (1 - sube) * (1 - u), 0, 0.12 * Math.sin(u * PI) * (1 - sube)))); }
  tramo(S, 'cuerdaArriba', pts, RCU, yc - ojo.y);
  // el de abajo (atado al ojo del muelle) se vence hacia delante como un palo que cae: sube 6 cm recto, dobla por un codo de 9 cm y queda
  // colgando por delante del travesaño (a 18 cm de la cuerda, sin tocarlo), con un vaivén pequeño que se apaga
  const L = yc - ojo.y, b0 = 0.06, rr = 0.09, tq = st.tCorte ?? 0, yb = ojo.y + b0, p2 = [], N = 24;
  const phi = PI * sm(k, 0, 1) + (k >= 1 ? 0.05 * Math.exp(-(tq - 0.7) * 1.6) * Math.sin((tq - 0.7) * 4.2) : 0);
  for (let i = 0; i <= N; i++) {
    const sL = i / N * L;
    if (sL <= b0) { p2.push(V(0, ojo.y + sL, 0)); continue; }
    const sa = sL - b0, arc = rr * Math.min(phi, PI);
    if (sa <= arc) { const al = sa / rr; p2.push(V(0, yb + rr * Math.sin(al), rr - rr * Math.cos(al))); continue; }
    const d = sa - arc, Ls = Math.max(L - b0 - arc, 0.01), comba = 0.22 * Math.sin(Math.min(phi, PI)) * (d / Ls) ** 2;
    p2.push(V(0, yb + rr * Math.sin(Math.min(phi, PI)) + Math.cos(phi) * d - comba, rr - rr * Math.cos(Math.min(phi, PI)) + Math.sin(phi) * d));
  }
  tramo(S, 'cuerda', p2);
}
// fibras que saltan del corte: tau = segundos (de verdad) desde que el filo toca la cuerda; < 0, ninguna
function ponerFibras(tau) {
  const F = E.fibras; if (!F) return;
  const fib = F.userData && F.userData.fibra;
  if (tau < 0) { if (fib && F.visible) F.userData.ocultar(); F.visible = false; return; }
  F.visible = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const c = V(0, Y_CORTE, 0), d = E.dirCorte, lat = V(-d.z, 0, d.x);
  for (let i = 0; i < E.nFibras; i++) {
    const a = rnd(i * 3.1), b = rnd(i * 5.7), s = rnd(i * 7.9), t0 = rnd(i * 9.3) * 0.03;   // salen poco a poco
    const tt = Math.max(0, tau - t0);
    // salen hacia los lados del filo y hacia delante (empujadas), algo hacia arriba; frenan en el aire
    const v = d.clone().multiplyScalar(1.0 + 3.0 * a).addScaledVector(lat, (b - 0.5) * 7).add(V(0, 0.8 + 3.2 * s, 0));
    const fr = (1 - Math.exp(-tt * 9)) / 9;
    const p = c.clone().addScaledVector(lat, (b - 0.5) * 0.03).add(V(0, (s - 0.5) * 0.02, 0)).addScaledVector(v, fr).add(V(0, -2.5 * tt * tt, 0));
    e.set(a * 6 + tt * 20 * (b - 0.5), b * 6, s * 6 + tt * 14); q.setFromEuler(e);
    if (fib) {
      const L = 0.012 + 0.03 * rnd(i * 1.3);
      if (tau > t0) fib(i, p, p.clone().addScaledVector(V(0, 1, 0).applyQuaternion(q), L), 0.8 + 0.8 * rnd(i * 2.9)); else fib(i, p, p);
      continue;
    }
    const sc = tau > t0 ? 0.5 + 0.7 * rnd(i * 1.3) : 0.0001;
    m4.compose(p, q, V(1, sc, 1)); F.setMatrixAt(i, m4);
  }
  F.instanceMatrix.needsUpdate = true;
}

// ------------------------------------------------------------------ POLVO EN EL AIRE y RAYOS DE LUZ
function crearPolvo(P) {
  const n = 5000, pos = new Float32Array(n * 3), sem = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const r = Math.pow(rnd(i * 1.13 + 2), 0.6) * 15, a = rnd(i * 2.71 + 1) * PI * 2;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = 0.3 + Math.pow(rnd(i * 3.37 + 5), 0.8) * 18; pos[i * 3 + 2] = Math.sin(a) * r * 0.9 + 2.5;
    sem[i * 4] = rnd(i * 5.1); sem[i * 4 + 1] = rnd(i * 6.7); sem[i * 4 + 2] = rnd(i * 7.9); sem[i * 4 + 3] = rnd(i * 8.3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSem', new THREE.BufferAttribute(sem, 4));
  const U = { uT: { value: 0 }, uPx: { value: 1 }, uOp: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT, uPx; attribute vec4 aSem; varying float vA;
      void main() {
        vec3 p = position; float t = uT;
        p += vec3(sin(t * (0.21 + aSem.x * 0.2) + aSem.y * 6.28), sin(t * (0.13 + aSem.z * 0.1) + aSem.w * 6.28) * 0.6, cos(t * (0.17 + aSem.y * 0.2) + aSem.x * 6.28)) * (0.25 + 0.35 * aSem.z);
        p.y += -0.035 * t * (0.3 + aSem.w);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        gl_PointSize = clamp(uPx * (1.0 + 1.6 * aSem.x) * 3.2 / max(d, 0.3), 0.0, 7.0 * uPx);
        vA = smoothstep(0.35, 2.0, d) * (1.0 - smoothstep(14.0, 24.0, d)) * (0.3 + 0.7 * aSem.y);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float uOp; varying float vA;
      void main() { vec2 c = gl_PointCoord - 0.5; float r = dot(c, c) * 4.0; float a = (1.0 - r) * vA * uOp; if (a <= 0.0) discard; gl_FragColor = vec4(vec3(1.0, 0.94, 0.84) * a * 0.6, 1.0); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; P.add(pts);
  E.polvo = { pts, U };
}
function crearRayos(P) {
  const mat = new THREE.ShaderMaterial({ uniforms: { uOp: { value: 0.1 }, uSem: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uOp, uSem; varying vec2 vUv;
      float h(float x){ return fract(sin(x * 91.7 + uSem * 13.1) * 43758.5); }
      float n1(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      void main(){
        float x = vUv.x * 2.0 - 1.0, borde = pow(max(0.0, 1.0 - x * x), 1.4);
        float largo = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
        float vetas = 0.45 + 0.55 * n1(vUv.x * 9.0 + 3.0) * (0.7 + 0.3 * n1(vUv.y * 3.0 + vUv.x * 2.0));
        float a = borde * largo * vetas * uOp;
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.8) * a, 1.0);
      }` });
  E.rayos = [];
  const sitios = [[-3.5, 2.0, 1.3], [2.5, -3.0, 0.9], [-6.5, -4.5, 1.6], [5.0, 4.5, 1.0], [-1.0, 7.0, 1.4], [8.0, -1.0, 1.1], [-9.0, 3.5, 0.9], [1.5, 10.5, 1.2], [-4.5, 9.5, 0.8]];
  sitios.forEach(([x, z, w], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat.clone()); m.material.uniforms.uSem.value = i * 1.7;
    m.frustumCulled = false; m.renderOrder = 4;
    const pie = V(x, 0, z), cab = pie.clone().addScaledVector(SOL, (YR + 4) / SOL.y);
    m.userData = { pie, cab, w }; P.add(m); E.rayos.push(m);
  });
}
function ponerRayos(S, k = 1) {
  const cam = S.cam.position;
  for (const m of E.rayos) {
    const { pie, cab, w } = m.userData, eje = cab.clone().sub(pie), L = eje.length(); eje.normalize();
    const c = pie.clone().add(cab).multiplyScalar(0.5), aCam = cam.clone().sub(c);
    const x = new THREE.Vector3().crossVectors(eje, aCam).normalize(), z = new THREE.Vector3().crossVectors(x, eje).normalize();
    m.matrixAutoUpdate = false; m.matrix.makeBasis(x.multiplyScalar(w), eje.clone().multiplyScalar(L), z).setPosition(c); m.matrixWorldNeedsUpdate = true;
    const vd = c.clone().sub(cam).normalize(), fw = Math.max(0, vd.dot(SOL));
    m.material.uniforms.uOp.value = k * (0.03 + 0.09 * fw * fw);
  }
}

// ------------------------------------------------------------------ LA FRASE EN EL AIRE («Todo a salvo, caballeros. Todo a salvo»), palabra a palabra
const CITA_L = [['«Todo', 'a', 'salvo,'], ['caballeros.'], ['Todo', 'a', 'salvo»']];
let CITA = null;
function crearCita(P) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
  m.renderOrder = 40; m.visible = false; m.frustumCulled = false; P.add(m);
  CITA = { m, c, tex, key: '' };
}
function citaPintar(al) {
  const key = al.map(a => Math.round(a * 24)).join(','); if (key === CITA.key) return; CITA.key = key;
  const g = CITA.c.getContext('2d'), W = CITA.c.width, H = CITA.c.height; g.clearRect(0, 0, W, H);
  const fs = 196; g.font = `italic 300 ${fs}px EpocaK, Georgia, serif`; g.textBaseline = 'middle';
  const esp = g.measureText(' ').width; let k = 0;
  CITA_L.forEach((linea, li) => {
    const ws = linea.map(w => g.measureText(w).width), tot = ws.reduce((s, w) => s + w, 0) + esp * (linea.length - 1);
    let x = (W - tot) / 2; const y = H * 0.5 + (li - 1) * fs * 1.0;
    linea.forEach((w, wi) => {
      const a = al[k++] || 0;
      if (a > 0.01) { g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 26; g.shadowOffsetY = 5; g.fillStyle = '#fbf7ee'; g.fillText(w, x, y + (1 - a) * 22); }
      x += ws[wi] + esp;
    });
  });
  g.globalAlpha = 1; CITA.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ NIEBLA (bruma de la nave: solo en los planos de esta pieza)
const NIEBLA = new THREE.FogExp2(0xa4977f, 0.012);
function conNiebla(S) {
  S.scene.fog = NIEBLA;
  if (!S.scene.userData.palacioNiebla) {   // se quita al acabar cada render (para que no la hereden los planos de otras piezas)
    S.scene.userData.palacioNiebla = true;
    const prev = S.scene.onAfterRender;
    S.scene.onAfterRender = function (...a) { if (S.scene.fog === NIEBLA) S.scene.fog = null; if (prev) prev.apply(this, a); };
  }
}

// ------------------------------------------------------------------ BUILD
let G = null, SOLL = null;
export async function build(S) {
  await cargarModulos();
  materiales(S);
  G = new THREE.Group(); G.name = 'palacio'; S.scene.add(G);
  E.mCuerda = (typeof FR.materialCuerda === 'function' && (() => { try { return FR.materialCuerda(S); } catch (e) { return null; } })()) || (M.cuerda = M.cuerda || provMaterialCuerda());
  construirPalacio(S, G);
  construirExpo(S, G);
  await construirGente(S, G);
  construirTorre(S, G);
  ajustarAltura(S);
  // Otis de pie cerca del borde de delante de la plataforma (las punteras a ≈ 8 cm del borde)
  { E.plat.position.set(0, E.HP, 0); E.plat.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(E.plat);
    E.bordeZ = bb.max.z; E.xOtis = -0.36; E.zOtis = E.bordeZ - 0.30;
    const o = E.otis; o.G.position.set(E.xOtis, E.HP, E.zOtis); o.G.rotation.y = 0.12; posarOtis(o); o.G.updateMatrixWorld(true);
    const pie = o.bone && o.bone['foot.L'] ? o.bone['foot.L'].getWorldPosition(V()) : V(E.xOtis + 0.15, E.HP + 0.09, E.zOtis);
    E.puntera = pie.clone().add(V(Math.sin(0.12) * 0.17, 0, Math.cos(0.12) * 0.17)).setY(E.HP + 0.05); }
  // la dirección del golpe (horizontal) en el mundo, para el corte y las fibras
  { const a = E.ayud; a.G.position.copy(E.posAyud); a.G.rotation.y = E.rotAyud; posarHacha(a, E.kc); a.G.updateMatrixWorld(true);
    const h = hachaDe(a), q = new THREE.Quaternion(); const d = h ? V(0, 0, 1).applyQuaternion(h.getWorldQuaternion(q)) : V(0, 0, -1);
    E.dirCorte = V(d.x, 0, d.z).normalize(); posarHacha(a, 0); }
  // los sitios por donde pasan las cámaras bajas (nadie de la multitud ahí)
  E.camBaja = []; E.cunas = [];
  for (let t = -2.2; t <= 3; t += 0.1) { const A = poseA(t); E.camBaja.push(A.p); E.cunas.push([A.p, V(A.m.x - A.p.x, 0, A.m.z - A.p.z).normalize()]); }
  { const A = poseA(0), f = V(A.m.x - A.p.x, 0, A.m.z - A.p.z).normalize(); E.cercaDe = A.p.clone().setY(0).addScaledVector(f, 3.2); }
  // el caballero de levita negra justo detrás del encuadre A ('final' sube pegada a su espalda); de espaldas a la cámara, mirando a la torre
  { const h = E.hombre = usa('gente', 'caballero', (S2, o) => provPersona(S2, { seed: o.seed, arriba: 0x201f22 }), S, { seed: 41, sombrero: 'copa', barba: false, color: 0x201f22, pantalon: 0x1a1a1c, chaleco: 0x1c1b1a, levita: true });
    h.G.position.set(HOMBRE.x, 0, HOMBRE.z); h.G.rotation.y = PI; h.posar('mirar_arriba', { k: 0.7, brazos: 'espalda' }); G.add(h.G); h.G.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(V(HOMBRE.x, 1.12, HOMBRE.z + 1.5), V(0, 0, -1), 0, 3), hit = ray.intersectObject(h.G, true)[0];
    E.espalda = { x: HOMBRE.x, z: hit ? hit.point.z : HOMBRE.z + 0.16 };
    E.obst.push([HOMBRE.x, HOMBRE.z, 0.6]);
    for (const q of [[0, 1.12, 0.17], [-0.14, 1.52, 0.15]]) E.camBaja.push(V(E.espalda.x + q[0], q[1], E.espalda.z + q[2])); }
  // el suelo del diente en que se clavará la garra derecha (el hueco en que acaba freno.js y empieza 'desenlace')
  E.yDiente = E.apoyo + ((FR.DBG && FR.DBG.PV && FR.DBG.PUNTA) ? FR.DBG.PV[1] + FR.DBG.PUNTA[1] : 2.235);
  construirMultitud(S, G);
  fundir(G);
  crearPolvo(G); crearRayos(G); crearCita(G);
  // el sol: entra por los techos de cristal (una sola luz con sombra) y el cielo blanco del techo (luz de arriba, poca de abajo)
  SOLL = new THREE.DirectionalLight(0xfff0d8, 2.8); SOLL.castShadow = true;
  SOLL.shadow.mapSize.set(2048, 2048); const sc = SOLL.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 160;
  SOLL.shadow.bias = -0.0004; SOLL.shadow.normalBias = 0.03; SOLL.shadow.radius = 2;
  SOLL.target.position.set(0, 0, 4); SOLL.position.copy(SOLL.target.position).addScaledVector(SOL, 80);
  G.add(SOLL, SOLL.target);
  if (PROV.freno.length || PROV.gente.length) console.log('palacio: provisional → freno: [' + PROV.freno.join(', ') + '] gente: [' + PROV.gente.join(', ') + ']');
  return { G };
}

// Otis, tranquilo: las manos a la espalda, mirando un poco abajo a la gente (con gente.js; si no, de pie)
function posarOtis(o) {
  if (GE.otis) o.posar('mirar_arriba', { k: 0, brazos: 'espalda', cabeza: [0.04, 0.3], peso: 0.02 });
  else o.posar('depie', { cabeza: [0.05, 0.1], peso: 0.02 });
}
// ------------------------------------------------------------------ ESTADO DE LA ESCENA (lo que se mueve)
// st = { T (tiempo de lo que flota y de la gente), k (golpe del hacha), corte (0–1, el filo dentro de la cuerda), partida (0–1, la cuerda
//        partida: el trozo de arriba sube), baja (m que ha bajado la plataforma), curva (muelle), yPlat, sombrero (Otis, 0–1), modo
//        (multitud), mop (opciones de la multitud), fibras (s desde el contacto), andar (m de espaldas), sway, vis {F, R, G} }
function escena(S, st) {
  const yP = (st.yPlat ?? E.HP) - (st.baja || 0);
  E.plat.position.set(0, yP, 0);
  const cv = st.curva ?? 1;
  if (cv < 1 && typeof FR.giroContacto === 'function') E.plat.userData.set(cv, { giroMin: FR.giroContacto(Math.max(0, yP - E.apoyo)) });
  else E.plat.userData.set(cv);
  // Otis, de pie en la plataforma, delante a la izquierda, mirando a la multitud
  const o = E.otis;
  o.G.position.set(E.xOtis, yP, E.zOtis); o.G.rotation.y = 0.12;
  if ((st.sombrero || 0) > 0) o.posar('quitarse_sombrero', { k: st.sombrero, final: 'alto' });
  else posarOtis(o);
  // el ayudante en la pasarela, con el hacha
  const a = E.ayud;
  a.G.position.copy(E.posAyud); a.G.rotation.y = E.rotAyud;
  posarHacha(a, st.k ?? 0);
  ponerCuerda(S, st);
  ponerFibras(st.fibras ?? -1);
  // la multitud
  const modo = st.modo || 'mirar', mop = st.mop || {};
  const vis = st.vis || {};
  E.mulF.visible = vis.F !== false; E.mulR.visible = vis.R !== false; E.mulG.visible = vis.G !== false;
  if (E.mulF.visible) E.mulF.userData.animar(st.T, modo, mop);
  if (E.mulR.visible) E.mulR.userData.animar(st.T + 3, modo, mop);
  if (E.mulG.visible) E.mulG.userData.animar(st.T + 7, modo === 'andar' || modo === 'susto' ? 'mirar' : modo, mop);
  // los de cerca, andando de espaldas (rebobinado): se mueven aquí (la multitud de lejos lo hace en su sombreador)
  for (const P of E.mulF.userData.personas || []) {
    if (!P._p0) continue;
    if (modo === 'andar') {
      const d = mop.d || 0, f = V(Math.sin(P._p0.r), 0, Math.cos(P._p0.r));
      P.G.position.copy(P._p0.p).addScaledVector(f, -d); P.posar('andando', { fase: -d / 1.45 + (P._var ? P._var.fase : 0) });
    } else P.G.position.copy(P._p0.p);
  }
  E.polvo.U.uT.value = st.T;
}

// ------------------------------------------------------------------ CÁMARA
function cam(S, p, m, fov, near = 0.04, far = 400, roll = 0, conUp = false) {
  const c = S.cam; c.position.copy(p); if (!conUp) c.up.set(0, 1, 0); c.lookAt(m);
  if (roll) c.rotateZ(roll);
  if (c.fov !== fov || c.near !== near || c.far !== far) { c.fov = fov; c.near = near; c.far = far; c.updateProjectionMatrix(); }
  c.updateMatrixWorld(true);
}
// el encuadre del PRIMER FOTOGRAMA (plano A): desde dentro de la multitud, a la altura de los ojos, mirando hacia arriba: la polea arriba, la
// cuerda, el hacha levantada, Otis en la plataforma, la torre vacía (ahí van los subtítulos) y abajo los sombreros. Sube despacio.
// T = segundos desde el inicio del vídeo (negativo: 'final')
function poseA(T) {
  return { p: V(-0.7 + 0.02 * T, 1.74 + 0.12 * T, 17.5 - 0.25 * T), m: V(0.15, 8.6 + 0.12 * T, 0), fov: 46 - 0.4 * T };
}
// un punto delante de la cámara, a d m, desplazado en la pantalla (fx, fy: −1…1 del ancho y alto)
function enPantalla(S, d, fx, fy) {
  const c = S.cam, fw = V(0, 0, -1).applyQuaternion(c.quaternion), up = V(0, 1, 0).applyQuaternion(c.quaternion), rt = V(1, 0, 0).applyQuaternion(c.quaternion);
  const th = Math.tan(c.fov * RAD / 2) * d;
  return c.position.clone().addScaledVector(fw, d).addScaledVector(up, fy * th).addScaledVector(rt, fx * th * c.aspect);
}

// ------------------------------------------------------------------ RECORRIDOS CONTINUOS DE LA CÁMARA (sin cortes: PIEZAS.md, Javi 7-12)
// Una sola cámara por secuencia de planos seguidos de esta pieza: 'gancho' + 'rebobina' (0–7,01 s), 'desenlace' + 'salvo' (26,37–36,79 s)
// y 'final'. Claves { t (s desde el inicio de la secuencia), p, yaw, pitch, roll, fov, v } unidas por curvas de Hermite, cada canal por
// separado, con tangentes de Bessel (lim: limitadas para no pasarse de la clave); v = 0: parada; v = { x, y, z, yaw, pitch, roll, fov }:
// velocidades dadas; sig / ant: la velocidad media del tramo siguiente / anterior (para llegar a un tramo lento o salir de él sin pasarse). Ángulos en orden YXZ: yaw 0 = mirando a −z (positivo, a la izquierda),
// pitch positivo hacia arriba (puede pasar de ±90° sin dar la vuelta), roll. En los cambios de plano la cámara sigue igual (posición,
// mirada, FOV y velocidad): es la misma curva.
const EUL = new THREE.Euler(0, 0, 0, 'YXZ');
function orient(p, m) { const f = m.clone().sub(p).normalize(); return { yaw: Math.atan2(-f.x, -f.z), pitch: Math.asin(cl(f.y, -1, 1)) }; }
const CH = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'fov'];
const valC = (k, c) => c === 'x' ? k.p.x : c === 'y' ? k.p.y : c === 'z' ? k.p.z : (k[c] ?? 0);
const kM = (t, p, m, fov, o = {}) => ({ t, p: p.clone(), ...orient(p, m), roll: 0, fov, ...o });                 // clave mirando a m
const kA = (t, p, yawG, pitchG, fov, o = {}) => ({ t, p: p.clone(), yaw: yawG * RAD, pitch: pitchG * RAD, roll: 0, fov, ...o });   // en grados
const pose = q => q.yaw !== undefined ? { p: q.p.clone(), yaw: q.yaw, pitch: q.pitch, roll: q.roll || 0, fov: q.fov } : { p: q.p.clone(), ...orient(q.p, q.m), roll: 0, fov: q.fov };
// clave sacada de una función f(T) → { p, m, fov } (o con yaw y pitch) con su velocidad exacta (dT/dt = k); conV = false: tangente automática
function kF(t, f, T, k = 1, conV = true) {
  const h = 1e-3, a = pose(f(T)), b = pose(f(T + h));
  const key = { t, p: a.p, yaw: a.yaw, pitch: a.pitch, roll: a.roll, fov: a.fov };
  if (conV) { let dy = b.yaw - a.yaw; dy -= 2 * PI * Math.round(dy / (2 * PI));
    key.v = { x: (b.p.x - a.p.x) / h * k, y: (b.p.y - a.p.y) / h * k, z: (b.p.z - a.p.z) / h * k, yaw: dy / h * k, pitch: (b.pitch - a.pitch) / h * k, roll: (b.roll - a.roll) / h * k, fov: (b.fov - a.fov) / h * k }; }
  return key;
}
function rail(K) {
  for (let i = 1; i < K.length; i++) { K[i].yaw -= 2 * PI * Math.round((K[i].yaw - K[i - 1].yaw) / (2 * PI)); }
  for (let i = 0; i < K.length; i++) {
    const k = K[i]; k.d = {};
    for (const c of CH) {
      if (k.v === 0) { k.d[c] = 0; continue; }
      if (k.v && k.v[c] !== undefined) { k.d[c] = k.v[c]; continue; }
      const s1 = i > 0 ? (valC(k, c) - valC(K[i - 1], c)) / (k.t - K[i - 1].t) : null;
      const s2 = i < K.length - 1 ? (valC(K[i + 1], c) - valC(k, c)) / (K[i + 1].t - k.t) : null;
      if (k.sig && s2 !== null) { k.d[c] = s2; continue; }   // llega ya a la velocidad del tramo siguiente (lento): sin pasarse
      if (k.ant && s1 !== null) { k.d[c] = s1; continue; }   // sale con la del tramo anterior
      let d;
      if (s1 === null) d = s2 ?? 0; else if (s2 === null) d = s1;
      else {
        const T1 = k.t - K[i - 1].t, T2 = K[i + 1].t - k.t;
        d = (s1 * T2 + s2 * T1) / (T1 + T2);
        if (k.lim) { if (s1 * s2 <= 0) d = 0; else { const lim = 3 * Math.min(Math.abs(s1), Math.abs(s2)); if (Math.abs(d) > lim) d = Math.sign(d) * lim; } }
      }
      k.d[c] = d;
    }
  }
  return K;
}
function enRail(K, t) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], o = {};
  if (t <= a.t || t >= b.t) { const k = t <= a.t ? a : b, dt = t - k.t; for (const c of CH) o[c] = valC(k, c) + k.d[c] * dt; }
  else {
    const T = b.t - a.t, s = (t - a.t) / T, s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = 3 * s2 - 2 * s3, h11 = s3 - s2;
    for (const c of CH) o[c] = h00 * valC(a, c) + h10 * T * a.d[c] + h01 * valC(b, c) + h11 * T * b.d[c];
  }
  return { p: V(o.x, o.y, o.z), yaw: o.yaw, pitch: o.pitch, roll: o.roll, fov: o.fov };
}
// la curva suavizada en el tiempo (media gaussiana, σ en s): la aceleración no salta en las claves (sin tirones de un fotograma a otro);
// sig(t) puede ser 0 donde la cámara tiene que pasar exacta (el primer fotograma, el bucle)
const GZ = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2], GW = GZ.map(z => Math.exp(-z * z / 2)), GWS = GW.reduce((a, b) => a + b, 0);
function enRailS(K, t, sig) {
  if (!(sig > 1e-4)) return enRail(K, t);
  const o = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 0 };
  for (let i = 0; i < GZ.length; i++) { const c = enRail(K, t + GZ[i] * sig), w = GW[i] / GWS; o.x += c.p.x * w; o.y += c.p.y * w; o.z += c.p.z * w; o.yaw += c.yaw * w; o.pitch += c.pitch * w; o.roll += c.roll * w; o.fov += c.fov * w; }
  return { p: V(o.x, o.y, o.z), yaw: o.yaw, pitch: o.pitch, roll: o.roll, fov: o.fov };
}
function camRail(S, c, near = 0.03) {
  const k = S.cam; k.position.copy(c.p); k.up.set(0, 1, 0); EUL.set(c.pitch, c.yaw, c.roll || 0, 'YXZ'); k.quaternion.setFromEuler(EUL);
  if (k.fov !== c.fov || k.near !== near || k.far !== 400) { k.fov = c.fov; k.near = near; k.far = 400; k.updateProjectionMatrix(); }
  k.updateMatrixWorld(true);
}
// efecto vértigo con el ancla (la puntera de la bota izquierda de Otis) quieta en (sx, sy) de la pantalla: la mirada no cambia; a
// distancia d del ancla el campo se abre (d · tan(fov/2) constante: el ancla, del mismo tamaño) y el suelo se hunde
const VERT = { mira: V(-0.45, -0.8, 0.4).normalize(), sx: 0.5, sy: -0.76, d0: 1.6, d1: 0.8, fov0: 32 };
const anclaV = () => V(0.06, E.HP, E.bordeZ);   // el borde de la plataforma, a un palmo de la bota (que queda a un lado, sin protagonismo)
function vertPose(d, aspect) {
  const t = Math.tan(VERT.fov0 * RAD / 2) * VERT.d0 / d, fov = 2 * Math.atan(t) / RAD;
  const f = VERT.mira.clone(), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const dir = f.clone().addScaledVector(r, VERT.sx * t * aspect).addScaledVector(u, VERT.sy * t).normalize();
  const p = anclaV().addScaledVector(dir, -d);
  return { p, m: p.clone().add(f), fov };
}

// ------------------------------------------------------------------ PLANOS
// Las marcas de las secuencias salen de historia.js (las mismas que reciben los planos, pero en segundos desde el inicio de la secuencia)
const SECU = { gancho: ['gancho', 'rebobina'], rebobina: ['gancho', 'rebobina'], desenlace: ['desenlace', 'salvo'], salvo: ['desenlace', 'salvo'], final: ['final'] };
function secuencia(nombre, tl, o) {
  const L = SECU[nombre] || [nombre], pl = n => PLANOS.find(p => p.pieza === 'palacio' && p.nombre === n);
  const P0 = pl(L[0]), Pn = pl(nombre), m = {};
  if (!P0 || !Pn) { Object.assign(m, o.m || {}); m['_' + nombre] = 0; m['_' + nombre + '_fin'] = o.dur || 3; return { s: tl, m }; }
  for (const n of L) { const p = pl(n); for (const k in p.m) m[k] = p.m[k] - P0.a; m['_' + n] = p.a - P0.a; m['_' + n + '_fin'] = p.b - P0.a; }
  return { s: tl + Pn.a - P0.a, m };
}
const negroIn = (s, t0) => 1 - sm(s, t0 + 0.008, t0 + 0.05);    // 2–3 fotogramas de negro al empezar (la imagen ya está tapada)
const negroOut = (s, t1) => sm(s, t1 - 0.055, t1 - 0.008);      // y al acabar
export function plano(S, nombre, tl, o = {}) {
  CITA.m.visible = false;
  conNiebla(S);
  const { s, m } = secuencia(nombre, tl, o);
  let r;
  if (nombre === 'gancho' || nombre === 'rebobina') r = secGancho(S, s, m);
  else if (nombre === 'desenlace' || nombre === 'salvo') r = secDesenlace(S, s, m);
  else if (nombre === 'final') r = secFinal(S, s, m);
  else { escena(S, { T: 1, k: 0 }); r = {}; const P = poseA(0); cam(S, P.p, P.m, P.fov); }
  if ((r.fundido || 0) > 0 && S.cam.near > 0.012) { S.cam.near = 0.012; S.cam.updateProjectionMatrix(); }   // el negro de main.js está a 0,02
  ponerRayos(S, r.rayos ?? 1);
  return { entorno: 'palacio', entornoOpc: { int: 0.85, rot: 0 }, exposicion: r.exposicion ?? 1.0, ...r };
}

// 1–3a · EL GANCHO (0–5,48) y EL REBOBINADO (5,48–7,01): UN SOLO MOVIMIENTO DE CÁMARA. A: desde dentro de la multitud mirando arriba (el
// primer fotograma); vuela por encima de los sombreros hacia la torre y sube pegada a ella mientras gira hacia la gente hasta el borde de la
// plataforma, junto a las botas de Otis, y frena; mira abajo: EFECTO VÉRTIGO (se acerca al borde y abre el campo: el suelo se hunde; arranca
// y acaba quieta); sube en campana a la cuerda por detrás del ayudante y en «todos» el filo toca la cuerda con la gente 13 m más abajo: TODO
// SE CONGELA (la cámara sigue moviéndose despacio, sin pasarse). En «Dos» todo vuelve atrás deprisa (contador 1854 → 1852) y la cámara se va hacia atrás y a la derecha
// hasta pasar por detrás de una columna de hierro oscuro que tapa el cuadro justo al acabar (corte escondido a la fábrica).
const LENTO = 1 / 8, PRE = 0.12;   // cámara lenta; el filo toca la cuerda PRE s antes de «todos» (y en «todos» ya ha entrado 1 cm)
function golpeGancho(tl, m) {   // de 0 en «corten» al contacto (E.kc) un poco antes de «todos»; en «todos», 1 cm dentro de la cuerda
  const t0 = m.corten ?? 1.36, tTo = m.todos ?? 4.58, tc = tTo - PRE;
  if (tl <= t0) return 0;
  if (tl <= tc) return E.kc * Math.pow((tl - t0) / (tc - t0), 1.7);
  return lerp(E.kc, E.kd, cl((tl - tc) / (tTo - tc)));
}
let RAIL1 = null;
function rail1(S, m) {
  if (RAIL1) return RAIL1;
  const tV0 = 3.05, tV1 = 3.66, asp = S.cam.aspect;
  const vt = T => { const g = sm(T, tV0, tV1); return vertPose(VERT.d0 * Math.pow(VERT.d1 / VERT.d0, g), asp); };   // arranca y acaba quieta
  const c = V(0, Y_CORTE - 0.02, 0), col = E.columna;
  const fin = m._rebobina_fin, fCol = col.cam;   // la cámara al acabar (tapada por la columna) y hacia dónde va
  const fr = (y, p) => V(-Math.sin(y * RAD) * Math.cos(p * RAD), Math.sin(p * RAD), -Math.cos(y * RAD) * Math.cos(p * RAD));
  const orb = (t, y, p, d, fov, o) => kA(t, c.clone().addScaledVector(fr(y, p), -d), y, p, fov, o);   // mirando al corte desde d
  RAIL1 = rail([
    kF(0, poseA, 0),                                                     // = el primer fotograma (y el último de 'final')
    kF(0.45, poseA, 0.45),                                               // (sigue el empuje lento de A)
    kM(0.95, V(-0.64, 2.12, 15.4), V(-0.05, 8.0, 0), 45),               // arranca hacia la torre por encima de los sombreros
    kM(1.4, V(-0.38, 2.75, 10.6), V(-0.02, 7.7, 0), 44),
    kA(1.85, V(0.08, 4.0, 5.0), 8, 22, 42),                              // pegada a la torre, sube y empieza a girar hacia la gente
    kA(2.2, V(0.36, 6.4, 2.7), 52, 6, 39),
    kA(2.52, V(0.53, 8.95, 1.62), 100, -22, 35),
    kF(tV0, vt, tV0), kF(3.25, vt, 3.25), kF(3.45, vt, 3.45), kF(tV1, vt, tV1),   // EL VÉRTIGO
    kA(3.95, V(0.352, 10.82, 0.648), 131.5, -44.5, 50),                  // sube por delante del travesaño (velocidad en campana)
    kA(4.2, V(0.46, 12.42, 0.143), 133.5, -37, 44),                      // entre la cuerda y la guía, por encima del muelle
    kA(4.4, V(0.574, 13.46, -0.42), 135, -26.5, 42),
    orb(m.todos, 136, -27, 1.0, 41, { sig: true, pitch: -23.5 * RAD }),   // «todos»: el filo en la cuerda, la gente 13 m más abajo: congelado
    orb(m.dos, 128, -28, 1.1, 42, { ant: true, pitch: -22.5 * RAD }),       // (la cámara sigue, despacio y sin pasarse; mira un poco por encima
                                                                         //  del corte: la mano del ayudante queda fuera, por debajo)
    kA(6.15, V(2.6, 11.6, -0.35), 116, -24, 44),                         // rebobina: atrás, gira a la derecha y baja
    kA(6.6, V(5.3, 6.6, 0.35), 100, -6, 48),
    { ...kA(fin, fCol.p, fCol.yaw / RAD, fCol.pitch / RAD, 50), v: { x: fCol.der.x * 1.6, y: -0.6, z: fCol.der.z * 1.6, yaw: 0, pitch: 0, roll: 0, fov: 0 } },
  ]);
  return RAIL1;
}
const sig1 = s => 0.07 * sm(s, 0.3, 0.6);   // sin suavizar en el primer fotograma (el bucle: idéntico a 'final')
function secGancho(S, s, m) {
  const tTo = m.todos, tc = tTo - PRE, R0 = m._rebobina, fin = m._rebobina_fin;
  const r = {};
  camRail(S, enRailS(rail1(S, m), s, sig1(s)), 0.03);
  if (s < R0) {
    const T = Math.min(s, tTo);
    escena(S, { T: T * 0.35, k: golpeGancho(T, m), fibras: T > tc ? (T - tc) * LENTO : -1, corte: T > tc ? 0.3 * (T - tc) / PRE : 0, sway: 0.004 * Math.sin(T * 0.4), modo: 'mirar' });
    r.sat = 1 - 0.75 * sm(s, tTo, tTo + 0.15);
  } else {
    // rebobina: sigue congelado; en «Dos» todo vuelve atrás deprisa: el hacha sube, las fibras vuelven a la cuerda, la plataforma baja
    // al suelo y la gente se va andando de espaldas
    const tD = m.dos, u = cl((s - tD) / (fin - 0.2 - tD));
    const kk = u <= 0 ? E.kd : E.kd * (1 - eo(cl(u * 2.0)));
    const fib = PRE * LENTO * (1 - cl(u * 6));
    const yP = E.HP * (1 - sm(u, 0.2, 1));
    const Tg = tTo * 0.35 - 7 * u;
    escena(S, { T: u > 0 ? Tg : tTo * 0.35, k: kk, fibras: u > 0.17 ? -1 : fib, corte: 0.3 * (1 - cl(u * 6)), yPlat: yP, modo: u > 0 ? 'andar' : 'mirar', mop: { d: 2.2 * eio(u) } });
    r.sat = 0.25;
    const anio = s < m.anos ? '1854' : s < m.antes ? '1853' : '1852';
    r.rotulos = [{ txt: anio, grande: true, pos: enPantalla(S, 3, 0, 0.42), w: 1.5, op: sm(s, tD - 0.07, tD + 0.01) * (1 - sm(s, fin - 0.3, fin - 0.12)) }];   // con la voz: «Dos»
    r.fundido = negroOut(s, fin);
  }
  return r;
}

// 7–8 · EL DESENLACE (26,37–33,94) y «TODO A SALVO» (33,94–36,79): UN SOLO MOVIMIENTO DE CÁMARA. Empieza dentro del hueco entre la garra
// derecha y su diente (el mismo en que se mete freno.js al acabar, aquí en la plataforma de verdad), ya saliendo hacia atrás; se aleja
// cada vez más deprisa (distancia exponencial) hasta el encuadre A (= el primer fotograma del vídeo) con «NUEVA YORK · 1854»; desde ahí
// vuela subiendo hacia la torre (velocidad en campana): ve cortar la cuerda de medio lejos y sigue sin parar hasta muy cerca de la garra
// izquierda en «cae» (el muelle se aplana, la garra salta al diente y en «para» se clava: golpe seco). Se aparta rodeando la guía izquierda
// por fuera hasta detrás de Otis (de espaldas, la multitud delante): se quita el sombrero y la frase aparece en el aire; al final baja
// pegada a la cara de atrás de la guía izquierda hasta que la madera tapa el cuadro (→ el hueco del ascensor de hoy, también hacia abajo).
const HUECO = { dx: 0.958, dy: 0.042, z: 0.03, mira: V(0.027, -0.03, -0.06).normalize(), R0: 0.07, fov: 30 };   // la cámara final de freno.js
const S_A = 1.62;   // llega al encuadre A (parada: aquí la cámara cambia de sentido)
function salida() {   // f(s) → { p, m, fov } para s en [0, S_A]
  const A = poseA(0), d0 = HUECO.mira, p0 = V(HUECO.dx, E.yDiente + HUECO.dy, HUECO.z);
  const Q = p0.clone().addScaledVector(d0, HUECO.R0), RA = A.p.distanceTo(Q), L = Math.log(RA / HUECO.R0);
  const b0 = d0.clone().negate(), bA = A.p.clone().sub(Q).normalize(), om = Math.acos(cl(b0.dot(bA), -1, 1));
  const dir = t => b0.clone().multiplyScalar(Math.sin((1 - t) * om) / Math.sin(om)).addScaledVector(bA, Math.sin(t * om) / Math.sin(om));
  const l0 = Math.log(HUECO.R0), lA = Math.log(RA), l15 = Math.log(0.15), l8 = Math.log(8), l05 = Math.log(0.5), l03 = Math.log(0.3);
  return s => {
    const u = cl(s / S_A), rho = l0 + L * (1 - (1 - u) ** 3), R = Math.exp(rho);
    return { p: Q.clone().addScaledVector(dir(sm(rho, l15, l8)), R), m: Q.clone().lerp(A.m, sm(rho, l05, lA)), fov: lerp(HUECO.fov, A.fov, sm(rho, l03, lA)) };
  };
}
let RAIL2 = null;
function rail2(S, m) {
  if (RAIL2) return RAIL2;
  const F = salida(), K = [];
  for (let i = 0; i <= 18; i++) { const t = S_A * i / 18; K.push(kF(t, F, t)); }   // la salida del hueco hasta A
  const D = m._salvo, fin = m._salvo_fin, para = m.para, yG = E.yDiente;   // (la garra izquierda: la de la luz buena y la de Otis)
  K.push(
    kM(2.12, V(-0.881, 3.861, 14.677), V(0.124, 9.61, 0), 43),                  // empuja subiendo hacia la torre (en línea recta, velocidad
    kM(2.62, V(-1.219, 7.789, 9.423), V(0.076, 11.49, 0), 37),                  //  en campana: el 26 % y el 74 % del camino)
    kM(m.cortan + 0.02, V(-1.4, 9.9, 6.6), V(0.05, 12.5, 0), 34, { sig: true }), // «cortan»: el hacha, la cuerda y Otis, de medio lejos
    kM(3.75, V(-1.5, 10.5, 5.4), V(-0.1, 12.2, 0), 35, { ant: true }),           // el trozo de arriba sale disparado
    kM(4.35, V(-1.55, 11.7, 2.6), V(-0.8, 11.4, 0), 38),                         // hacia la garra izquierda, por encima de Otis
    kM(m.cae, V(-0.55, yG + 0.545, 1.0), V(-0.9, yG + 0.105, 0), 40, { sig: true }), // «cae»: la garra, el muelle y los dientes
    kM(para, V(-0.62, yG + 0.425, 0.78), V(-0.92, yG + 0.075, 0), 38),          // «para»
    kM(para + 0.18, V(-0.625, yG + 0.423, 0.775), V(-0.92, yG + 0.075, 0), 38, { ant: true }),
    kM(D - 0.1, V(-1.45, 11.55, 0.85), V(-0.95, 11.3, 0), 40),                   // rodea la guía izquierda por fuera
    kM(D + 0.28, V(-2.05, 11.4, 0.05), V(-0.6, 10.8, 0.6), 44),                  // Otis de espaldas, quieto
    kM(D + 0.6, V(-2.2, 11.2, -0.4), V(-0.3, 10.4, 1.0), 44, { sig: true }),     // «Todo a salvo»: de tres cuartos por detrás, la multitud delante
    kM(fin - 0.58, V(-2.14, 11.14, -0.56), V(-0.3, 10.35, 1.0), 44, { ant: true }),
    kA(fin - 0.24, V(-1.5, 10.35, -0.3), -165, -26, 45),                         // baja pegada a la guía (por detrás, en sombra)
    { ...kA(fin, V(-1.02, 9.62, -0.12), -180, -25, 46), v: { x: 0.4, y: -3.0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 0 } },
  );
  RAIL2 = rail(K);
  return RAIL2;
}
const sig2 = (s, fin) => 0.06 * sm(s, 0.1, 0.4) * (1 - sm(s, fin - 0.45, fin - 0.2));   // exacta al salir del hueco y al taparse
function secDesenlace(S, s, m) {
  const D = m._salvo, fin = m._salvo_fin, r = {};
  const tAh = m.ahora, tCo = m.cortan, tCu = m.cuerda, tPl = m.plataforma, tCa = m.cae, tPa = m.para;
  // la cámara
  const near = s < D ? lerp(0.004, 0.03, sm(s, 0.12, 0.45)) : lerp(0.03, 0.01, sm(s, fin - 0.3, fin - 0.1));
  const c = enRailS(rail2(S, m), s, sig2(s, fin));
  if (s > tPa) { const u = s - tPa, k = Math.exp(-u * 14); c.p.y += 0.008 * k * Math.sin(u * 95); c.p.x += 0.004 * k * Math.sin(u * 77); }   // el golpe
  camRail(S, c, near);
  if (s < D) {
    // el golpe: «Ahora sí» coge impulso (el hacha atrás del todo y los brazos tensos) y en «cortan» el filo entra en la cuerda; sigue de largo
    let k = 0, corte = 0, partida = 0;
    const tSw = tCo - 0.34;
    if (s < tSw) k = 0;
    else if (s < tCo) k = E.kc * Math.pow((s - tSw) / (tCo - tSw), 1.8);
    else { const v = cl((s - tCo) / (tCu - 0.05 - tCo)); k = lerp(E.kc, E.kp, v); corte = v; if (s > tCu - 0.05) k = lerp(E.kp, E.kf, eo(cl((s - (tCu - 0.05)) / 0.45))); }
    if (s >= tCu) { partida = cl((s - tCu) / 0.7); corte = 0; }
    // la caída: libre (a cámara lenta) desde «la plataforma» hasta que la garra apoya en el diente en «para»; un golpe seco y quieta
    const g = 9.81, len = (tPa - tPl) / Math.sqrt(2 * E.caida / g);
    let baja = 0;
    if (s > tPl) baja = Math.min(E.caida, 0.5 * g * ((s - tPl) / len) ** 2);
    if (s > tPa) baja = E.caida - 0.004 * Math.exp(-(s - tPa) * 9) * Math.abs(Math.sin((s - tPa) * 40));
    const curva = 1 - sm(s, tCa + 0.05, tCa + 0.5);
    const fib = s > tCo ? (s - tCo) * 0.35 : -1;
    const susto = s > tPl;
    escena(S, { T: susto ? s - tPl : 30 + s * 0.5, k, corte, partida, tCorte: s - tCu, baja, curva, fibras: s < tCo + 1.6 ? fib : -1, modo: susto ? 'susto' : 'mirar', mop: { k: 1 } });
    // «NUEVA YORK · 1854», letra a letra mientras sale del hueco, arriba
    const a0 = (m.anio ?? 0.15) + 0.15, letras = 'NUEVA YORK · 1854', nL = Math.round(cl((s - a0) / 0.75) * letras.length);
    if (s < 2.3 && nL > 0) { const w = 0.74 * 2 * 4 * Math.tan(S.cam.fov * RAD / 2) * S.cam.aspect;   // ≈ 3/4 del ancho del cuadro
      r.rotulos = [{ txt: letras.slice(0, nL), pos: enPantalla(S, 4, 0, 0.8), w, op: 1 - sm(s, 2.0, 2.3), alin: 'centro' }]; }
    r.exposicion = lerp(0.5, 1, sm(s, 0.02, 0.22));   // sale de lo oscuro del hueco
    r.fundido = negroIn(s, 0);
  } else {
    // «Todo a salvo, caballeros»: Otis se quita el sombrero; aplausos y, en el segundo «todo», sombreros al aire (el tiempo de la gente sigue)
    const tl = s - D, t1 = m.todo - D, t2 = m.salvo - D, t3 = m.caballeros - D, t4 = m.todo2 - D, t5 = m.salvo2 - D;
    const sombreros = tl > t4 - 0.35;
    escena(S, { T: 20 + tl, k: E.kf, partida: 1, tCorte: s - m.cuerda, baja: E.caida, curva: 0, sombrero: sm(tl, 0.0, 1.35), modo: sombreros ? 'sombreros' : 'aplaudir', mop: { t0: 20 + t4, k: 1 } });
    // la frase en el aire, palabra a palabra con la voz, sobre la multitud; se va al bajar la cámara
    const tw = [t1, t1 + 0.14, t2, t3, t4, t4 + 0.18, t5], va = 1 - sm(s, fin - 0.5, fin - 0.3);
    citaPintar(tw.map(t => sm(tl, t - 0.04, t + 0.16) * va));
    CITA.m.visible = va > 0.003;
    CITA.m.position.copy(enPantalla(S, 6, 0, 0.36)); CITA.m.quaternion.copy(S.cam.quaternion); CITA.m.scale.setScalar(4.6);
    r.fundido = negroOut(s, fin);
  }
  return r;
}

// 11b · FINAL (2,12 s): SIGUE SUBIENDO DESDE LO OSCURO (el ascensor de hoy acaba subiendo a oscuras): la cámara empieza tapada por la
// espalda (levita oscura, en sombra) de un caballero de la multitud, subiendo deprisa; el hombro izquierdo baja por el cuadro y lo destapa
// en ≈ 0,1 s (la multitud y la torre), frena subiendo y llega al encuadre A: en tl = dur es idéntico a 'gancho' en tl = 0 (la misma clave,
// sin suavizar al final, con la misma velocidad: bucle). El caballero queda detrás de la cámara en A (no sale en 'gancho').
const HOMBRE = { x: -0.34, z: 17.84 };
let RAIL3 = null;
function rail3(S, m) {
  if (RAIL3) return RAIL3;
  const dur = m._final_fin, e = E.espalda;
  RAIL3 = rail([
    { ...kA(0, V(e.x - 0.08, 1.22, e.z + 0.33), 0, 4, 50), v: { x: -0.3, y: 3.0, z: -0.15, yaw: 0, pitch: 0.1, roll: 0, fov: 0 } },   // la levita, subiendo
    kA(0.2, V(e.x - 0.17, 1.6, e.z + 0.28), -1, 8, 49),                       // el hombro izquierdo ya ha bajado por el cuadro
    kM(0.65, V(-0.62, 1.72, 18.04), V(-0.1, 5.5, 4), 48),                     // la multitud y la torre; el caballero, a la derecha fuera
    kM(1.3, V(-0.70, 1.735, 17.74), V(0.05, 7.4, 0), 47),
    kF(dur, poseA, 0),                                                          // A
  ]);
  return RAIL3;
}
function secFinal(S, s, m) {
  const dur = m._final_fin, T = s - dur;
  escena(S, { T: T * 0.35, k: 0, fibras: -1, corte: 0, sway: 0.004 * Math.sin(T * 0.4), modo: 'mirar' });
  camRail(S, enRailS(rail3(S, m), s, 0.05 * sm(s, 0.05, 0.3) * (1 - sm(s, dur - 0.4, dur - 0.15))), 0.03);   // near = el de 'gancho' (bucle exacto)
  return { fundido: negroIn(s, 0) };
}
