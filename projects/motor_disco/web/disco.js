// «El motor de 13 kilos»: EL MOTOR DE FLUJO AXIAL (sin marca), para verlo de muy cerca.
// Dos platos de acero torneado (rotores) con un anillo de 24 imanes N/S alternos cerca del borde y un labio que los sujeta; entre ellos
// el estátor sin yugo: 18 bobinas de cobre sueltas, cada una enrollada sobre su núcleo de hierro en polvo con una zapata arriba y otra
// abajo, sujetas a un anillo interior de aluminio negro con su rodamiento. Eje estriado abajo (sale del plato de abajo) y tapa arriba.
// Medidas en metros (radio de los platos 0,16 m), eje del motor en +Y y centro en el origen: el director cuelga D.G donde quiera.
//
// API (main.js y las piezas que vienen: báscula con el V16, puerta → disco, motor en lata, coche de cristal con tres):
//   const D = build(S, { calidad: 1 })      calidad < 1 → menos polígonos (para varios discos pequeños en pantalla)
//   D.set({ ang, exp, sep, onda, luz, base, cola, halo, luzPunto })
//     ang   ángulo de los platos (rad). SIEMPRE integrado por el director (∫ω dt), nunca t·vel: así puede acelerar sin saltos
//     exp   0 cerrado → 1 despiezado (plato de abajo a −sep, de arriba a +sep; el estátor no se mueve)        sep  m (0,11)
//     onda  ángulo (rad, marco del estátor) de la ola de corriente: la bobina que está ahí brilla blanca y deja una estela naranja
//     luz   0–1 fuerza de la ola · base 0–1 brillo de todas las bobinas a la vez · cola  largo de la estela (rad, 0,7)
//     halo  0–1 halos aditivos de las bobinas encendidas · luzPunto  0–1 luz naranja que echan sobre los imanes (2 PointLight)
//   D.energia[i]  0–1, brillo de la bobina i en este fotograma (campo.js lo usa para el polvo que atraviesa cada bobina)
//   D.estado      lo último que recibió set (ang, exp, sep…)
//   D.ancla.bobina(i, lado)  centro de la cara de arriba (lado 1) o de abajo (−1) de la bobina i      → Vector3 en el MUNDO
//   D.ancla.iman(k, plato)   centro de la cara del imán k del plato 'inf' | 'sup' (gira con el plato) → Vector3 en el MUNDO
//   D.ancla.punto(r, th, y, marco)  cualquier punto: marco 'estator' | 'inf' | 'sup' (y relativa al centro del motor cerrado)
//   D.anguloBobina(i), D.anguloIman(k)   ángulos (rad) en su marco
//   D.partes = { rotInf, rotSup, estator, bobinas[], eje, mats }   grupos y materiales (para despiezar, fundir o cambiar a cristal)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as U from './util.js';

const { cl, lerp, rnd } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

export const DIM = {
  R: 0.160,                                   // radio de los platos
  rIm0: 0.096, rIm1: 0.150, nIm: 24, hIm: 0.006, hueco: 0.8 * Math.PI / 180,   // imanes: anillo, número, grosor y hueco entre ellos
  cara: 0.0215,                               // y de la cara de los imanes con el motor cerrado (entrehierro de 1,5 mm con las zapatas)
  placa: 0.010,                               // grosor de la placa de acero de cada plato
  nBob: 18, rN0: 0.103, rN1: 0.140, aN: 3.6 * Math.PI / 180,   // núcleos: radios y medio ángulo
  hB: 0.0165, hZ: 0.020,                      // el cobre llega a ±hB; las zapatas a ±hZ
  cobre: 0.0047, holgura: 0.0005, paso: 0.00115,                 // grosor del bobinado, holgura con el núcleo, paso del hilo
  sep: 0.11, rEje: 0.018, rAgujero: 0.0185,
};
DIM.yAsiento = -(DIM.cara + DIM.hIm);         // −0.0275: donde se apoyan los imanes
DIM.yFuera = DIM.yAsiento - DIM.placa;        // −0.0375: cara de fuera del plato

// ------------------------------------------------------------------ texturas (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  // torneado: marcas concéntricas del torno (solo varían a lo largo del perfil, v); 1024 px = 30 mm
  {
    const w = 4, H = 1024, h = new Float32Array(w * H);
    const banda = (v, n, s) => { const f = v * n, k = Math.floor(f), u = f - k, a = rnd(k + s), b = rnd(((k + 1) % n) + s); return lerp(a, b, u * u * (3 - 2 * u)); };
    for (let y = 0; y < H; y++) {
      const v = y / H;
      const s = 0.18 * Math.sin(v * TAU * 160) + 0.55 * banda(v, 23, 3) + 0.35 * banda(v, 71, 17) + 0.12 * banda(v, 263, 41);
      for (let x = 0; x < w; x++) h[y * w + x] = s;
    }
    TX = { torno: U.normalMap(U.blur(h, w, H, 1, true), w, H, 1.2, true) };
  }
  // hilo de cobre: 8 vueltas por textura, cada una media caña con su pequeño hueco y su pequeña diferencia de altura
  {
    const w = 4, H = 512, n = 8, h = new Float32Array(w * H);
    for (let y = 0; y < H; y++) {
      const f = y / H * n, k = Math.floor(f), u = f - k, g = 0.035 + 0.03 * rnd(k + 5);
      const x = (u - 0.5) / (0.5 - g), z = Math.abs(x) < 1 ? Math.sqrt(1 - x * x) * (0.92 + 0.08 * rnd(k + 11)) : 0;
      for (let i = 0; i < w; i++) h[y * w + i] = z;
    }
    TX.hilo = U.normalMap(h, w, H, 9, true);
    // brillo de la bobina encendida: las vueltas (las crestas del hilo) brillan y los huecos entre ellas no (se ve el bobinado)
    TX.hiloE = U.texDe(h, w, H, v => 0.05 + 0.95 * Math.pow(v, 1.5), true); TX.hiloE.wrapS = TX.hiloE.wrapT = THREE.RepeatWrapping;
  }
  // hierro en polvo sinterizado (zapatas): grano fino
  {
    const w = 256, H = 256, h = U.ruido(w, H, 3, 3, 7);
    TX.grano = U.normalMap(h, w, H, 2.2, true);
  }
  // halo: mancha redonda muy suave
  {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); TX.halo = new THREE.CanvasTexture(c);
  }
  return TX;
}

// ------------------------------------------------------------------ geometría
// superficie de revolución alrededor de Y a partir de un perfil (r, y) recorrido en sentido antihorario (cara de abajo hacia fuera,
// pared de fuera hacia arriba, cara de arriba hacia dentro…: así las normales miran afuera). Un tercer valor 1 = arista viva: el perfil
// se corta ahí y cada tramo es su propia superficie (aristas de pieza mecanizada, sin sombreado blando). v = longitud del perfil / escV.
function revol(pts, n, escV = 0.03) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const geos = []; let a = 0;
  for (let i = 1; i < pts.length; i++) {
    if (!(pts[i][2] || i === pts.length - 1)) continue;
    const seg = pts.slice(a, i + 1).map(p => [p[0], p[1]]);
    if (L[i] - L[a] > 1e-7) { const g = U.torno(seg, n, { v0: L[a] / escV, v1: L[i] / escV }); g.rotateX(-Math.PI / 2); geos.push(g); }
    a = i;
  }
  return mergeGeometries(geos);
}

// perfil del plato de ABAJO (imanes mirando arriba), en coordenadas del motor cerrado
function perfilPlato() {
  const { rAgujero: rb, yAsiento: ys, yFuera: yf, R } = DIM, yt = -DIM.cara;
  return [
    [rb, -0.049, 1], [0.0425, -0.049, 1], [0.046, -0.0455, 1],                  // cara de fuera del cubo y chaflán
    [0.046, -0.0396, 0], [0.0464, -0.0383, 0], [0.0476, -0.0376, 0], [0.049, yf, 1],   // pared del cubo y acuerdo con la placa
    [0.0738, yf, 1], [0.0745, yf + 0.0009, 1], [0.0752, yf, 1],                  // ranura en V
    [0.1528, yf, 1], [0.1535, yf + 0.0008, 1], [0.1542, yf, 1],                  // ranura junto al borde
    [R - 0.0012, yf, 1], [R, yf + 0.0012, 1],                                    // chaflán del borde (cara de fuera)
    [R, yt - 0.0009, 1], [R - 0.0009, yt, 1],                                    // canto y chaflán de arriba
    [0.1536, yt, 1], [0.1531, yt - 0.0005, 1],                                   // labio que sujeta los imanes
    [0.1531, ys, 1],
    [0.0880, ys, 1],                                                             // asiento de los imanes
    [0.0880, -0.0251, 1], [0.0873, -0.0244, 1], [0.0802, -0.0244, 1], [0.0795, -0.0251, 1], // anillo que centra los imanes
    [0.0795, -0.0292, 1], [0.0505, -0.0292, 1],                                  // alma rebajada
    [0.0482, -0.0269, 1], [0.0482, -0.0248, 1], [0.0474, -0.0240, 1],          // subida al cubo
    [rb + 0.0009, -0.0240, 1], [rb, -0.0249, 1], [rb, -0.049, 1],               // cara de dentro del cubo y agujero
  ];
}

// polígono convexo desplazado hacia fuera d (cada lado se mueve d por su normal; los vértices nuevos son los cruces)
function desplaza(P, d) {
  const n = P.length; let area = 0;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1, L = [];
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = s * dy / l, ny = -s * dx / l;
    L.push([a[0] + nx * d, a[1] + ny * d, dx / l, dy / l]);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = L[(i + n - 1) % n], q = L[i], den = p[2] * q[3] - p[3] * q[2];
    const t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / den;
    out.push([p[0] + p[2] * t, p[1] + p[3] * t]);
  }
  return out;
}
const redondea = (P, rc, nb = 8) => U.contorno(P.map((p, i) => [p, P[(i + 1) % P.length]]), rc, nb);
// núcleo trapecial de la bobina (en 2D: x radial, z tangencial, centrado en el ángulo 0)
function trapecio(r0, r1, a) { const w0 = r0 * Math.tan(a), w1 = r1 * Math.tan(a); return [[r0, -w0], [r1, -w1], [r1, w1], [r0, w0]]; }

// prisma vertical de un contorno 2D (x, z) entre y0 e y1, con bisel (zapatas, núcleos)
function prisma(pts2, y0, y1, bisel = 0.0006) {
  const sh = U.aShape(pts2.map(p => [p[0], -p[1]]));          // (x, z) → forma (x, y = −z): al girar −90° en X, y → −z otra vez
  const h = y1 - y0, b = Math.min(bisel, h * 0.3);
  const g = U.ext(sh, Math.max(1e-5, h - 2 * b), b, 2, 12, 0.6);
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0);
  return g;
}

// anillo de cobre: barrido de una sección rectangular redondeada (ancho b, alto 2h) a lo largo de un camino cerrado (x, z) alrededor del
// núcleo. Normales exactas (sin costuras) y UV en metros: u a lo largo del hilo, v a través de las vueltas (para la textura del hilo).
function anillo(camino, b, h, rc, nc = 5) {
  const sec = [], nsec = [];
  const ra = b / 2 - rc, ry = h - rc;
  for (const [ca, cy, a0] of [[ra, -ry, -Math.PI / 2], [ra, ry, 0], [-ra, ry, Math.PI / 2], [-ra, -ry, Math.PI]])
    for (let k = 0; k <= nc; k++) { const a = a0 + k / nc * Math.PI / 2; sec.push([ca + Math.cos(a) * rc, cy + Math.sin(a) * rc]); nsec.push([Math.cos(a), Math.sin(a)]); }
  sec.push(sec[0]); nsec.push(nsec[0]);
  const Ls = [0]; for (let j = 1; j < sec.length; j++) Ls.push(Ls[j - 1] + Math.hypot(sec[j][0] - sec[j - 1][0], sec[j][1] - sec[j - 1][1]));
  const n = camino.length, m = sec.length;
  let cx = 0, cz = 0; for (const p of camino) { cx += p[0]; cz += p[1]; } cx /= n; cz /= n;
  const Lp = [0]; for (let i = 1; i <= n; i++) Lp.push(Lp[i - 1] + Math.hypot(camino[i % n][0] - camino[i - 1][0], camino[i % n][1] - camino[i - 1][1]));
  const P = [], N = [], UV = [], I = [];
  for (let i = 0; i <= n; i++) {
    const p = camino[i % n], a = camino[(i + n - 1) % n], c = camino[(i + 1) % n];
    let tx = c[0] - a[0], tz = c[1] - a[1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    let nx = tz, nz = -tx; if ((p[0] - cx) * nx + (p[1] - cz) * nz < 0) { nx = -nx; nz = -nz; }
    for (let j = 0; j < m; j++) {
      const [sa, sy] = sec[j], [na, ny] = nsec[j];
      P.push(p[0] + nx * sa, sy, p[1] + nz * sa); N.push(nx * na, ny, nz * na);
      UV.push(Lp[i] / 0.01, Ls[j] / (DIM.paso * 8));
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b2 = (i + 1) * m + j; I.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  // el orden de los triángulos debe dar la cara de fuera hacia la normal: se comprueba con el primero y si no, se da la vuelta
  const v = k => V(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
  const fn = new THREE.Vector3().subVectors(v(I[1]), v(I[0])).cross(new THREE.Vector3().subVectors(v(I[2]), v(I[0])));
  if (fn.dot(V(N[I[0] * 3], N[I[0] * 3 + 1], N[I[0] * 3 + 2])) < 0) { for (let k = 0; k < I.length; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } g.setIndex(I); }
  return g;
}

// tornillo de cabeza cilíndrica con hexágono hundido, mirando a −Y (cara de fuera del plato de abajo), en (r, th) a la altura y
function tornillos(n, r, y, rc, hc, fase = 0) {
  const cab = [], hex = [];
  for (let k = 0; k < n; k++) {
    const a = fase + k / n * TAU, x = r * Math.cos(a), z = -r * Math.sin(a);
    const c = revol([[0.0004, -hc, 1], [rc - 0.0005, -hc, 1], [rc, -hc + 0.0005, 1], [rc, 0, 1]], 20, 0.01);
    c.translate(x, y, z); cab.push(c);
    const hx = new THREE.CylinderGeometry(rc * 0.52, rc * 0.52, 0.0006, 6); hx.translate(x, y - hc - 0.0002, z); hex.push(hx);
  }
  return [mergeGeometries(cab), mergeGeometries(hex)];
}

// ------------------------------------------------------------------ materiales
function materiales() {
  const T = texturas();
  // (sin anisotropía: con el marco tangente por derivadas el plato salía negro como un vinilo)
  const acero = new THREE.MeshStandardMaterial({ color: 0xbfc2c7, metalness: 1, roughness: 0.25, normalMap: T.torno, normalScale: new THREE.Vector2(0.22, 0.22), envMapIntensity: 1.0 });
  const iman = new THREE.MeshStandardMaterial({ color: 0xe9e9e9, vertexColors: true, metalness: 1, roughness: 0.11, envMapIntensity: 1.0 });
  const cobre = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.955, 0.60, 0.46), metalness: 1, roughness: 0.30, normalMap: T.hilo, normalScale: new THREE.Vector2(1, 1),
    clearcoat: 0.7, clearcoatRoughness: 0.10, envMapIntensity: 1.0, emissiveMap: T.hiloE });
  const polvo = new THREE.MeshStandardMaterial({ color: 0x75777b, metalness: 0.8, roughness: 0.44, normalMap: T.grano, normalScale: new THREE.Vector2(0.5, 0.5) });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1d1e21, metalness: 0.85, roughness: 0.42 });      // aluminio anodizado negro
  const pavon = new THREE.MeshStandardMaterial({ color: 0x2b2c2f, metalness: 1, roughness: 0.34 });         // tornillos pavonados
  const hueco = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.5, roughness: 0.6 });
  const pulido = new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 1, roughness: 0.12 });        // eje y tapa
  return { acero, iman, cobre, polvo, negro, pavon, hueco, pulido };
}

// ------------------------------------------------------------------ construcción
export function build(S, o = {}) {
  const q = o.calidad ?? 1, nR = Math.round(200 * q), M = materiales(), T = texturas();
  const G = new THREE.Group(); G.name = 'DISCO';

  // ---- plato (rotor) de abajo; el de arriba es el mismo girado 180° en X (gira igual con su pivote)
  const geoPlato = revol(perfilPlato(), nR);
  const geoIman = [], col = [];
  const pIm = TAU / DIM.nIm;
  for (let k = 0; k < DIM.nIm; k++) {
    const a = k * pIm, ha = (pIm - DIM.hueco) / 2, b = 0.0006;
    const sh = U.sector(DIM.rIm0 + b, DIM.rIm1 - b, a - ha + b / DIM.rIm0, a + ha - b / DIM.rIm0, Math.round(18 * q) + 6);
    const g = U.ext(sh, DIM.hIm - 2 * b, b, 2, 12, 0.6); g.rotateX(-Math.PI / 2); g.translate(0, DIM.yAsiento + b, 0);
    const c = k % 2 ? [0.80, 0.80, 0.81] : [0.88, 0.875, 0.86];     // N y S casi iguales (los dos niquelados), lo justo para ver el ritmo
    const n = g.attributes.position.count, cc = new Float32Array(n * 3); for (let i = 0; i < n; i++) cc.set(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    if (!g.index) { /* ext() ya da geometría no indexada: vale para merge */ }
    geoIman.push(g);
  }
  const imanes = mergeGeometries(geoIman.map(g => g.index ? g.toNonIndexed() : g));
  const [cabA, hexA] = tornillos(8, 0.0335, -0.049, 0.0036, 0.0034, Math.PI / 8);
  const [cabB, hexB] = tornillos(16, 0.0615, DIM.yFuera, 0.0028, 0.0026, 0);
  const cab = mergeGeometries([cabA, cabB]), hex = mergeGeometries([hexA, hexB]);
  const plato = (nombre) => {
    const piv = new THREE.Group(); piv.name = nombre;
    const g = new THREE.Group(); piv.add(g);
    const mP = new THREE.Mesh(geoPlato, M.acero), mI = new THREE.Mesh(imanes, M.iman), mC = new THREE.Mesh(cab, M.pavon), mH = new THREE.Mesh(hex, M.hueco);
    for (const m of [mP, mI, mC, mH]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
    return { piv, g, mP, mI };
  };
  const inf = plato('rotInf'), sup = plato('rotSup');
  sup.g.rotation.x = Math.PI;                       // el de arriba: imanes mirando abajo
  // tapa del plato de arriba (tapa el agujero del cubo; en el de abajo sale el eje)
  const tapa = new THREE.Mesh(revol([[0, -0.0505, 1], [0.0188, -0.0505, 1], [0.0225, -0.0483, 1], [0.0225, -0.0475, 1]], 64, 0.01), M.negro);
  sup.g.add(tapa);
  // eje estriado (con el plato de abajo): sale 31 mm por debajo
  const estr = new THREE.Shape(); const nd = 20;
  for (let k = 0; k < nd * 4; k++) { const a = k / (nd * 4) * TAU, r = (k % 4 < 2) ? DIM.rEje : DIM.rEje - 0.0012; const p = [Math.cos(a) * r, Math.sin(a) * r]; k ? estr.lineTo(...p) : estr.moveTo(...p); }
  const geoEstr = U.ext(estr, 0.026, 0.0004, 1, 4, 0.5); geoEstr.rotateX(Math.PI / 2); geoEstr.translate(0, -0.0525, 0);
  const geoEje = mergeGeometries([revol([[0, -0.0805, 1], [DIM.rEje - 0.0016, -0.0805, 1], [DIM.rEje - 0.0012, -0.0795, 1], [DIM.rEje - 0.0012, -0.078, 1]], 48, 0.01),
    revol([[DIM.rEje, -0.0525, 1], [DIM.rEje, -0.0252, 1], [DIM.rEje - 0.0008, -0.0244, 1], [0, -0.0244, 1]], 64, 0.01)]);
  const eje = new THREE.Group(); eje.name = 'eje';
  eje.add(new THREE.Mesh(geoEje, M.pulido), new THREE.Mesh(geoEstr, M.pulido));
  inf.g.add(eje);
  G.add(inf.piv, sup.piv);

  // ---- estátor: 18 bobinas sueltas (cada una con su material: brilla sola), zapatas y núcleos de hierro en polvo, anillo y rodamiento
  const est = new THREE.Group(); est.name = 'estator'; G.add(est);
  const nuc = trapecio(DIM.rN0, DIM.rN1, DIM.aN);
  const caminoCobre = redondea(desplaza(nuc, DIM.holgura + DIM.cobre / 2), 0.0022 + DIM.holgura + DIM.cobre / 2, Math.round(10 * q) + 4);
  const geoCobre = anillo(caminoCobre, DIM.cobre, DIM.hB, 0.0013, Math.round(4 * q) + 2);
  const zap = redondea(desplaza(nuc, 0.0021), 0.0026, 6), nucR = redondea(nuc, 0.0018, 5);
  const piezas = [prisma(nucR, -DIM.hB, DIM.hB, 0.0003), prisma(zap, DIM.hB - 0.0004, DIM.hZ, 0.0007), prisma(zap, -DIM.hZ, -DIM.hB + 0.0004, 0.0007)];
  const geoSeg = mergeGeometries(piezas.map(g => g.index ? g.toNonIndexed() : g));
  // pestaña que une cada bobina al anillo interior
  const geoTab = new THREE.BoxGeometry(0.0085, 0.010, 0.0062); geoTab.translate(0.0935, 0, 0);
  const pB = TAU / DIM.nBob, segs = [], tabs = [], bobinas = [], halos = [];
  for (let i = 0; i < DIM.nBob; i++) {
    const a = i * pB + pB / 2;                      // bobinas a medio paso de los imanes (en el ángulo 0 queda un hueco)
    const s = geoSeg.clone(); s.rotateY(a); segs.push(s);
    const tb = geoTab.clone(); tb.rotateY(a); tabs.push(tb);
    const mat = M.cobre.clone(); mat.emissive = new THREE.Color(0, 0, 0); mat.emissiveIntensity = 1;
    const mc = new THREE.Mesh(geoCobre, mat); mc.rotation.y = a; mc.castShadow = mc.receiveShadow = true; est.add(mc);
    bobinas.push({ m: mc, mat, a });
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo, color: 0xff8a3a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
    h.position.set(0.1215 * Math.cos(a), 0, -0.1215 * Math.sin(a)); h.scale.setScalar(0.085); h.visible = false; h.renderOrder = 8; est.add(h); halos.push(h);
  }
  const mSeg = new THREE.Mesh(mergeGeometries(segs), M.polvo); mSeg.castShadow = mSeg.receiveShadow = true; est.add(mSeg);
  const anilloInt = revol([[0.0802, -0.011, 1], [0.0915, -0.011, 1], [0.0925, -0.010, 1], [0.0925, 0.010, 1], [0.0915, 0.011, 1], [0.0802, 0.011, 1], [0.0802, -0.011, 1]], nR, 0.01);
  const alma = revol([[0.031, -0.003, 1], [0.0805, -0.003, 1], [0.0805, 0.003, 1], [0.031, 0.003, 1], [0.031, -0.003, 1]], Math.round(96 * q), 0.01);
  const rodam = revol([[0.0195, -0.0105, 1], [0.0315, -0.0105, 1], [0.0325, -0.0095, 1], [0.0325, 0.0095, 1], [0.0315, 0.0105, 1], [0.0195, 0.0105, 1], [0.0195, -0.0105, 1]], Math.round(96 * q), 0.01);
  const mAn = new THREE.Mesh(mergeGeometries([anilloInt, alma, ...tabs.map(g => g.index ? g : g)].map(g => g.index ? g.toNonIndexed() : g)), M.negro);
  const mRod = new THREE.Mesh(rodam, M.pavon);
  est.add(mAn, mRod);

  // ---- luz que echan las bobinas encendidas (dos puntos que siguen a la ola)
  const luces = [0, 1].map(() => { const l = new THREE.PointLight(0xff7a2a, 0, 0.35, 2); est.add(l); return l; });

  const energia = new Float32Array(DIM.nBob);
  const C_NAR = new THREE.Color(1.0, 0.30, 0.055), C_BLA = new THREE.Color(1.0, 0.72, 0.42), _c = new THREE.Color();
  const D = { G, DIM, energia, estado: {}, partes: { rotInf: inf.piv, rotSup: sup.piv, estator: est, bobinas, eje, mats: M } };

  D.anguloBobina = i => i * pB + pB / 2;
  D.anguloIman = k => k * pIm;
  const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

  D.set = (e = {}) => {
    const st = D.estado = { ang: 0, exp: 0, sep: DIM.sep, onda: 0, luz: 0, base: 0, cola: 0.7, halo: 1, luzPunto: 1, ...e };
    const y = st.exp * st.sep;
    inf.piv.position.y = -y; sup.piv.position.y = y;
    inf.piv.rotation.y = st.ang; sup.piv.rotation.y = st.ang;
    let sx = 0, sz = 0, sw = 0;
    for (let i = 0; i < DIM.nBob; i++) {
      const d = wrap(bobinas[i].a - st.onda);
      const ola = d >= 0 ? Math.exp(-((d / 0.16) ** 2)) : Math.exp(d / Math.max(0.05, st.cola));
      const E = cl(st.base + st.luz * ola);
      energia[i] = E;
      const b = bobinas[i];
      _c.copy(C_NAR).lerp(C_BLA, Math.pow(E, 1.6));
      b.mat.emissive.copy(_c); b.mat.emissiveIntensity = 4.5 * Math.pow(E, 2.0);
      const h = halos[i], ho = st.halo * Math.pow(E, 1.5); h.visible = ho > 0.01; h.material.opacity = cl(ho * 0.45); h.material.color.copy(_c);
      h.scale.setScalar(0.045 + 0.035 * E);
      sx += Math.cos(b.a) * E * E; sz += -Math.sin(b.a) * E * E; sw += E * E;
    }
    // dos luces: una en la cabeza de la ola, otra en el centro de lo encendido
    // (solo con el motor abierto: cerrado quedarían dentro y, sin sombras, atravesarían los platos)
    const ac = st.onda, I = st.luzPunto * st.luz * cl((st.exp - 0.3) / 0.4);
    luces[0].position.set(0.122 * Math.cos(ac), 0, -0.122 * Math.sin(ac)); luces[0].intensity = 0.030 * I; luces[0].color.copy(C_BLA);
    const am = sw > 1e-4 ? Math.atan2(-sz, sx) : ac;
    luces[1].position.set(0.122 * Math.cos(am), 0, -0.122 * Math.sin(am)); luces[1].intensity = 0.022 * I * Math.min(1, sw); luces[1].color.copy(C_NAR);
  };

  // ---- anclas (en el mundo; usan las matrices de este momento)
  const _v = new THREE.Vector3();
  D.ancla = {
    punto(r, th, y, marco = 'estator') {
      const st = D.estado, dy = marco === 'inf' ? -(st.exp || 0) * (st.sep || DIM.sep) : marco === 'sup' ? (st.exp || 0) * (st.sep || DIM.sep) : 0;
      const a = th + (marco === 'estator' ? 0 : (st.ang || 0));
      G.updateMatrixWorld();
      return _v.set(r * Math.cos(a), y + dy, -r * Math.sin(a)).applyMatrix4(G.matrixWorld).clone();
    },
    bobina(i, lado = 1) { return D.ancla.punto(0.1215, D.anguloBobina(i), lado * (DIM.hB + 0.001), 'estator'); },
    iman(k, plato = 'inf') { return D.ancla.punto((DIM.rIm0 + DIM.rIm1) / 2, plato === 'inf' ? D.anguloIman(k) : -D.anguloIman(k), plato === 'inf' ? -DIM.cara : DIM.cara, plato); },
  };
  D.set({});
  return D;
}
