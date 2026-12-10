// «El motor de 13 kilos»: EL MOTOR NORMAL («la lata», de flujo radial) de la frase 5, sin marca.
// Un motor eléctrico de anuncio: carcasa de aluminio plateado con 32 aletas a lo largo, dos tapas torneadas con sus tornillos y el eje de
// acero pulido (con su chavetero) saliendo por arriba. De pie (eje +Y). Por dentro (se ve con los RAYOS X): el estátor de chapa de hierro
// (12 dientes) con una bobina de cobre en cada diente —POR FUERA— y, en el centro, el rotor con 8 imanes niquelados pegados a su cara:
// CERCA DEL EJE (radio de los imanes 0,047 m; la carcasa, 0,1135). Rodamientos en las tapas.
// Rayos X «con fundido de verdad»: un escáner (un anillo de luz y una lámina tenue) baja por la lata; por encima de él la carcasa, las
// tapas y los tornillos ya son de cristal (rayosx.js: bordes brillantes, reflejos del estudio) y por debajo siguen de metal; en la banda
// del escáner se trama por subfotograma (con el desenfoque acumulado del director queda un degradado). El hierro del estátor, ya dentro,
// es de cristal ahumado: deja ver los imanes girando detrás.
// Cota de ingeniería «r»: del centro del eje a los imanes (marca de centro, línea, flecha y el círculo de los imanes en trazos), dibujada
// en la cara de arriba del rotor y siempre encima (sin profundidad, como una anotación).
//
// COORDENADAS: metros; origen en el centro de la lata, eje +Y (el eje sale por arriba hasta y = 0,214); el director cuelga L.G donde
// quiera (con giro y escala). Ángulos con el convenio de disco.js: dirección (cos θ, 0, −sin θ).
//
// API (como disco.js y puerta.js):
//   const L = build(S, o)            o.calidad (1) → menos polígonos con < 1
//   L.set(e)       e = { ang     ángulo del rotor (rad, integrado: ∫ω dt)
//                        xray    0 maciza → 1 de cristal (posición del escáner: de arriba abajo)
//                        escaner 0–1 brillo del anillo y la lámina del escáner (con su parpadeo de negatoscopio)
//                        ping    0–1 destello de los imanes («esos imanes»)
//                        cota    { prog 0–1 (se dibuja), op 0–1 }
//                        llega   { x, y, z, rx, ry, rz }  desplazamiento y giro de la lata respecto a G (la llegada)
//                        t       segundos (trama del escáner por subfotograma)
//                        giroLuz rad: gira la luz de producto propia de la lata (rayosx.js, entornoProducto) alrededor del eje vertical
//                        pos     (opcional) dónde va L.G en el mundo }
//   await cargarMarcas()  lee las palabras de la frase 5 de ../tiempos.json (ML); M (opcional) manda sobre ML: un5, motor5, normal, tiene,
//                         imanes5, cerca, eje, puerta5
//   L.estadoFrase5(t, M) → e: TODO lo de ese instante (L.set(e) y listo; e.pos = dónde va la lata) y además:
//     e.disco   { pos (mundo), exp, sep, angRel, w, base, luz }   el disco del director: se cierra («clac» en «Un» − 0,02), se aparta y
//               frena. angRel = ∫ω desde 20,40 s (el director suma su ángulo de ese instante); luz = multiplicador (1 → 0 antes del clac)
//               de la ola de luz de las bobinas de la frase 4: D.set({ ang, exp, sep, base, onda, luz: luz, halo: luz, luzPunto: luz })
//     e.campo   lo que pide al polvo (C.set): casi nada, el disco se queda quieto
//     e.camara  { p, m, fov, ap, foco }  (mundo; la de mi laboratorio: el director puede usar la suya)
//     e.rotulos [{ txt, ancla, op, fr, dx, dy, punto, linea }]   «• IMANES» (con línea al imán) y «r» (sin punto ni línea), como los de
//               main.js: se pintan en junto(ancla, dx, dy) con ancho anchoEn(…, fr)
//     e.estudio (para E.set), e.negro, e.mb, e.dof, e.umbral, e.bloom
//     e.traspaso  0 → 1 entre «puerta» − 0,25 y «puerta» (24,21 s): la cota «r» ya está quieta, vista desde arriba, y se puede convertir
//               en la puerta de puerta.js (su «r» va del eje de las bisagras al punto de empuje, hacia +X de la puerta)
//   L.ancla.eje(y)      punto del eje (mundo) a la altura y (local; por defecto la cara de arriba del rotor, donde va la cota)
//   L.ancla.iman(k)     centro de la cara de fuera del imán k (gira con el rotor)
//   L.ancla.cota()      { a, b, dir }: los extremos de la cota «r» en el mundo (a = eje, b = imanes) y su dirección
//   L.ancla.centro()    centro de la lata (mundo)
//   L.partes = { lata, carcasa, carcasaX, aletas, aletasX, tapas, tapasX, tornillos, tornillosX, estator, bobinas, rotor, imanes, eje, rodamientos,
//                escaner, cota, mats }
// Sonido (compose_motor.py, sin cambios): piezas que se cierran en «Un» − 0,02 (marca de historia.js; compose resta otros 0,03),
// llegada en «normal» − 0,05, negatoscopio en «tiene» + 0,02, regla en «eje» + 0,02. El zumbido del motor normal sube desde «tiene» − 0,05
// hasta + 0,4 y baja de «puerta» − 0,2 a + 0,3: el rotor gira igual.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as U from './util.js';
import { lineasLuz, cristalMat, corteMat, corteUniformes, entornoProducto, conEntorno } from './rayosx.js';

const { cl, sm, lerp, eo, eio, rnd } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ medidas (m)
export const DL = {
  Rc: 0.100, ri: 0.0955, Ra: 0.1135, Rb: 0.1035,      // carcasa: cuerpo, pared de dentro, punta de las aletas, bandas de los extremos
  yC: 0.118, yA: 0.103, nA: 32, eA: 0.0042,          // medio largo del cuerpo, de las aletas; número y grueso de las aletas
  yT: 0.150,                                          // tapa: hasta aquí llega el buje del rodamiento
  rE: 0.0155, yE: 0.214, yE0: -0.160,                 // eje: radio, punta de arriba, punta de abajo
  // estátor (chapa) y bobinas
  rD0: 0.0545, rD1: 0.0805, rY1: 0.0952, hS: 0.064, nD: 12, aD: 0.0068,
  // rotor e imanes
  rR: 0.0438, rI0: 0.0440, rI1: 0.0503, nI: 8, hR: 0.066,
};
DL.rCota = (DL.rI0 + DL.rI1) / 2;                     // radio de la cota «r»: el centro de los imanes (0,047)
DL.yCota = DL.hR + 0.0035;                            // la cota va sobre la cara de arriba del rotor

// ------------------------------------------------------------------ texturas (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  // aluminio cepillado a lo largo (carcasa) y torneado (tapas): rayas finas con ruido
  {
    const w = 512, H = 4, h = new Float32Array(w * H);
    for (let x = 0; x < w; x++) { const s = 0.5 * rnd(x * 1.3) + 0.3 * rnd(Math.floor(x / 3) + 7) + 0.2 * Math.sin(x * 0.9); for (let y = 0; y < H; y++) h[y * w + x] = s; }
    TX.cepillo = U.normalMap(U.blur(h, w, H, 1, true), w, H, 0.9, true);
  }
  {
    const w = 4, H = 1024, h = new Float32Array(w * H);
    for (let y = 0; y < H; y++) { const v = y / H, s = 0.2 * Math.sin(v * TAU * 140) + 0.5 * rnd(Math.floor(v * 61) + 3) + 0.3 * rnd(Math.floor(v * 211) + 9); for (let x = 0; x < w; x++) h[y * w + x] = s; }
    TX.torno = U.normalMap(U.blur(h, w, H, 1, true), w, H, 1.0, true);
  }
  // chapas del estátor y del rotor: rayas a lo largo del eje (una cada 2 mm)
  {
    const w = 4, H = 64, h = new Float32Array(w * H);
    for (let y = 0; y < H; y++) { const u = (y % 8) / 8, z = u < 0.86 ? 1 : 0.2; for (let x = 0; x < w; x++) h[y * w + x] = z; }
    TX.chapa = U.normalMap(U.blur(h, w, H, 1, true), w, H, 1.6, true);
  }
  // hilo de cobre (como disco.js): 8 vueltas por textura, cada una media caña
  {
    const w = 4, H = 512, n = 8, h = new Float32Array(w * H);
    for (let y = 0; y < H; y++) {
      const f = y / H * n, k = Math.floor(f), u = f - k, g = 0.035 + 0.03 * rnd(k + 5);
      const x = (u - 0.5) / (0.5 - g), z = Math.abs(x) < 1 ? Math.sqrt(1 - x * x) * (0.92 + 0.08 * rnd(k + 11)) : 0;
      for (let i = 0; i < w; i++) h[y * w + i] = z;
    }
    TX.hilo = U.normalMap(h, w, H, 9, true);
  }
  // lámina del escáner: más luz en el borde
  {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.82, 'rgba(255,255,255,0.30)'); gr.addColorStop(0.97, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); TX.lamina = new THREE.CanvasTexture(c);
  }
  return TX;
}

// ------------------------------------------------------------------ geometría
// superficie de revolución alrededor de Y desde un perfil (r, y) recorrido en sentido antihorario (normales hacia fuera); un tercer
// valor 1 = arista viva (como disco.js)
function revol(pts, n, escV = 0.03) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const geos = []; let a = 0;
  for (let i = 1; i < pts.length; i++) {
    if (!(pts[i][2] || i === pts.length - 1)) continue;
    const seg = pts.slice(a, i + 1).map(p => [p[0], p[1]]);
    if (L[i] - L[a] > 1e-7) { const g = U.torno(seg, n, { v0: L[a] / escV, v1: L[i] / escV }); g.rotateX(-Math.PI / 2); geos.push(g); }
    a = i;
  }
  return mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g));
}
// el mismo perfil, al otro lado (y → −y) y en el orden que mantiene las normales hacia fuera
const espejo = P => P.map(p => [p[0], -p[1], p[2]]).reverse();
const plano = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };

// prisma vertical (eje Y) de un contorno 2D (x, z) entre y0 e y1, con bisel
function prisma(pts2, y0, y1, bisel = 0.0005) {
  const sh = U.aShape(pts2.map(p => [p[0], -p[1]]));
  const h = y1 - y0, b = Math.min(bisel, h * 0.3);
  const g = U.ext(sh, Math.max(1e-5, h - 2 * b), b, 2, 8, 0.6);
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0);
  return g;
}

// barrido de una sección rectangular redondeada (ancho b en el plano del camino, alto 2h fuera de él) a lo largo de un camino cerrado
// en el plano (u, v). Devuelve posiciones en (u, w, v) con w = la dirección de fuera del plano (como el anillo de disco.js); UV: u a lo
// largo del hilo, v a través de las vueltas.
function anillo(camino, b, h, rc, nc = 4) {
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
      UV.push(Lp[i] / 0.01, Ls[j] / (0.00115 * 8));
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b2 = (i + 1) * m + j; I.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  const v = k => V(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
  const fn = new THREE.Vector3().subVectors(v(I[1]), v(I[0])).cross(new THREE.Vector3().subVectors(v(I[2]), v(I[0])));
  if (fn.dot(V(N[I[0] * 3], N[I[0] * 3 + 1], N[I[0] * 3 + 2])) < 0) { for (let k = 0; k < I.length; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } g.setIndex(I); }
  return g;
}
// rectángulo de esquinas redondeadas (camino cerrado en el plano)
function rectRed(w, h, r, nb = 6) {
  const out = [], c = [[w - r, h - r, 0], [-(w - r), h - r, Math.PI / 2], [-(w - r), -(h - r), Math.PI], [w - r, -(h - r), Math.PI * 1.5]];
  for (const [x, y, a0] of c) for (let k = 0; k <= nb; k++) { const a = a0 + k / nb * Math.PI / 2; out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  return out;
}

// tornillo de cabeza cilíndrica con hexágono hundido mirando a +Y, en (r, θ, y)
function tornillos(n, r, y, rc, hc, fase = 0) {
  const cab = [], hex = [];
  for (let k = 0; k < n; k++) {
    const a = fase + k / n * TAU, x = r * Math.cos(a), z = -r * Math.sin(a);
    const c = revol([[0.0004, 0, 1], [rc, 0, 1], [rc, hc - 0.0005, 1], [rc - 0.0005, hc, 1], [0.0004, hc, 1]], 20, 0.01);
    c.translate(x, y, z); cab.push(c);
    const hx = new THREE.CylinderGeometry(rc * 0.5, rc * 0.5, 0.0006, 6); hx.translate(x, y + hc + 0.0001, z); hex.push(plano(hx));
  }
  return [mergeGeometries(cab), mergeGeometries(hex)];
}

// ------------------------------------------------------------------ materiales
function materiales() {
  const T = texturas();
  const alu = new THREE.MeshStandardMaterial({ color: 0xd3d6da, metalness: 1, roughness: 0.36, normalMap: T.cepillo, normalScale: new THREE.Vector2(0.18, 0.18), envMapIntensity: 1.0 });
  const tapa = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 1, roughness: 0.28, normalMap: T.torno, normalScale: new THREE.Vector2(0.2, 0.2), envMapIntensity: 1.0 });
  const pulido = new THREE.MeshStandardMaterial({ color: 0xdcdee0, metalness: 1, roughness: 0.09 });
  const pavon = new THREE.MeshStandardMaterial({ color: 0x2b2c2f, metalness: 1, roughness: 0.34 });
  const hueco = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.5, roughness: 0.6 });
  // hierro del estátor: cristal ahumado (solo se ve con los rayos X): oscurece un poco y refleja el estudio; deja ver el rotor detrás
  const chapa = new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 0.9, roughness: 0.32, normalMap: T.chapa, normalScale: new THREE.Vector2(0.35, 0.35),
    transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide });
  const rotor = new THREE.MeshStandardMaterial({ color: 0x5d6064, metalness: 0.9, roughness: 0.30, normalMap: T.chapa, normalScale: new THREE.Vector2(0.3, 0.3) });
  const iman = new THREE.MeshStandardMaterial({ color: 0xe9e9e9, vertexColors: true, metalness: 1, roughness: 0.11, emissive: 0x000000 });
  const cobre = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.955, 0.60, 0.46), metalness: 1, roughness: 0.30, normalMap: T.hilo, normalScale: new THREE.Vector2(1, 1),
    clearcoat: 0.7, clearcoatRoughness: 0.10, envMapIntensity: 1.0 });
  const rodam = new THREE.MeshStandardMaterial({ color: 0x9a9da2, metalness: 1, roughness: 0.18 });
  return { alu, tapa, pulido, pavon, hueco, chapa, rotor, iman, cobre, rodam };
}

// ------------------------------------------------------------------ construcción
export function build(S, o = {}) {
  const q = o.calidad ?? 1, nR = Math.max(48, Math.round(160 * q)), M = materiales(), T = texturas();
  const G = new THREE.Group(); G.name = 'LATA';
  const lata = new THREE.Group(); lata.name = 'lata'; G.add(lata);          // la que se mueve al llegar (G se queda donde la pone el director)
  const UC = corteUniformes();

  // ---- carcasa: cuerpo con bandas en los extremos + 32 aletas a lo largo
  const { Rc, ri, Ra, Rb, yC, yA } = DL;
  const perfilCuerpo = [
    [ri, -yC, 1], [Rb - 0.0007, -yC, 1], [Rb, -yC + 0.0007, 1], [Rb, -0.1045, 1], [Rc + 0.0003, -0.1040, 1], [Rc, -yA, 1],
    [Rc, yA, 1], [Rc + 0.0003, 0.1040, 1], [Rb, 0.1045, 1], [Rb, yC - 0.0007, 1], [Rb - 0.0007, yC, 1], [ri, yC, 1], [ri, -yC, 1],
  ];
  const geoCuerpo = revol(perfilCuerpo, nR, 0.03);
  const aletas = [];
  {
    const sh = U.aShape([[Rc - 0.0008, -yA], [Ra - 0.0010, -yA + 0.0085], [Ra, -yA + 0.0105], [Ra, yA - 0.0105], [Ra - 0.0010, yA - 0.0085], [Rc - 0.0008, yA]]);
    const b = 0.0006, g0 = U.ext(sh, DL.eA - 2 * b, b, 2, 4, 0.6); g0.translate(0, 0, -DL.eA / 2 + b);
    for (let k = 0; k < DL.nA; k++) { const g = g0.clone(); g.rotateY((k + 0.5) / DL.nA * TAU); aletas.push(plano(g)); }
  }
  const geoAletas = mergeGeometries(aletas);
  // tapas (arriba y abajo, con el buje del rodamiento) y 6 tornillos en cada una
  const perfilTapa = [
    [DL.rE + 0.0010, yC, 1], [Rb - 0.0010, yC, 1], [Rb, yC + 0.0010, 1], [Rb, 0.1262, 1], [Rb - 0.0012, 0.1276, 1],
    [0.0880, 0.1303, 0], [0.0700, 0.1330, 0], [0.0520, 0.1350, 1], [0.0420, 0.1358, 1], [0.0406, 0.1372, 1], [0.0406, 0.1455, 1],
    [0.0392, 0.1480, 0], [0.0370, 0.1495, 1], [DL.rE + 0.0010, 0.1495, 1], [DL.rE + 0.0010, yC, 1],
  ];
  const geoTapas = mergeGeometries([revol(perfilTapa, nR, 0.03), revol(espejo(perfilTapa), nR, 0.03)]);
  const [cabA, hexA] = tornillos(6, 0.0935, 0.1281, 0.0040, 0.0030, TAU / 12);
  const [cabB, hexB] = tornillos(6, 0.0935, 0.1281, 0.0040, 0.0030, TAU / 12);
  cabB.scale(1, -1, 1); hexB.scale(1, -1, 1);
  // (al reflejar en Y, el orden de los triángulos se invierte: se le da la vuelta para que las caras sigan mirando fuera)
  for (const g of [cabB, hexB]) { const p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const at of [p, nn, g.attributes.uv].filter(Boolean)) { const sz = at.itemSize; for (let c = 0; c < sz; c++) { const t = at.array[(i + 1) * sz + c]; at.array[(i + 1) * sz + c] = at.array[(i + 2) * sz + c]; at.array[(i + 2) * sz + c] = t; } } }
  const geoTorn = mergeGeometries([cabA, cabB]), geoHex = mergeGeometries([hexA, hexB]);

  // dos mallas por pieza de fuera: la maciza (se ve por debajo del escáner) y la de cristal (por encima). Cada cristal es su propio
  // material (corteMat encadena su shader al del material: no se puede aplicar dos veces al mismo)
  // (el cristal se lee por sus bordes: las caras de frente casi no tapan; las aletas, láminas finas, apenas un filo)
  const vidrio = o2 => cristalMat({ cara: 0.015, borde: 0.12, rim: 0.30, refl: 0.40, potRim: 3.0, ...o2 });
  const doble = (geo, mat, matX, nombre) => {
    const a = new THREE.Mesh(geo, corteMat(mat.clone(), UC, -1)); a.name = nombre; lata.add(a);
    if (!matX) return [a, null];
    const b = new THREE.Mesh(geo, corteMat(matX, UC, +1)); b.name = nombre + 'X'; b.renderOrder = 9; lata.add(b);
    return [a, b];
  };
  const [carcasa, carcasaX] = doble(plano(geoCuerpo), M.alu, vidrio(), 'carcasa');
  const [aletasM, aletasX] = doble(geoAletas, M.alu, vidrio({ cara: 0.0, borde: 0.035, rim: 0.10, refl: 0.14, potRim: 4.0, lado: THREE.FrontSide }), 'aletas');
  const [tapas, tapasX] = doble(geoTapas, M.tapa, vidrio({ cara: 0.02, borde: 0.20, rim: 0.35, refl: 0.45 }), 'tapas');
  const [tornillosM, tornillosX] = doble(geoTorn, M.pavon, vidrio({ cara: 0.05, borde: 0.35, rim: 0.50, refl: 0.80 }), 'tornillos');
  const [hexM] = doble(geoHex, M.hueco, null, 'hex');

  // ---- estátor: corona (yugo) + 12 dientes con su zapata; una bobina concentrada en cada diente
  const est = new THREE.Group(); est.name = 'estator'; lata.add(est);
  const pD = TAU / DL.nD;
  {
    const yugo = revol([[DL.rD1 - 0.0005, -DL.hS, 1], [DL.rY1, -DL.hS, 1], [DL.rY1, DL.hS, 1], [DL.rD1 - 0.0005, DL.hS, 1], [DL.rD1 - 0.0005, -DL.hS, 1]], nR, 0.01);
    const dientes = [];
    for (let k = 0; k < DL.nD; k++) {
      const a0 = (pD / 2) * 0.88, pts = [];
      for (let i = 0; i <= 6; i++) { const a = lerp(-a0, a0, i / 6); pts.push([DL.rD0 * Math.cos(a), DL.rD0 * Math.sin(a)]); }
      const zap = 0.0590;
      pts.push([zap * Math.cos(a0 * 0.93), zap * Math.sin(a0 * 0.93)], [0.0604, DL.aD], [DL.rD1 + 0.0002, DL.aD], [DL.rD1 + 0.0002, -DL.aD], [0.0604, -DL.aD], [zap * Math.cos(a0 * 0.93), -zap * Math.sin(a0 * 0.93)]);
      // (el contorno va de −a0 a +a0 por la boca y vuelve por fuera: se ordena en sentido antihorario)
      const P = [...pts.slice(0, 7), pts[7], pts[8], pts[9], pts[10], pts[11], pts[12]];
      const g = prisma(P, -DL.hS, DL.hS, 0.0004); g.rotateY(k * pD); dientes.push(plano(g));
    }
    const mEst = new THREE.Mesh(mergeGeometries([plano(yugo), ...dientes]), M.chapa); mEst.renderOrder = 6; est.add(mEst);
  }
  const bobinas = [];
  {
    // camino de la bobina alrededor del diente: en el plano (tangencial, axial); sección: ancho 0,0078 en el plano, alto radial 0,0170
    const cc = 0.0006 + 0.0039;
    const camino = rectRed(DL.aD + cc, DL.hS + cc, 0.0060, Math.round(5 * q) + 2);
    const g0 = anillo(camino, 0.0078, 0.0085, 0.0016, Math.round(3 * q) + 1);
    // (u, w, v) → (radial = w, axial = v, tangencial = u): se coloca a r = 0,0700 (de 0,0615 a 0,0785)
    // (es una permutación cíclica de los ejes, un giro: los triángulos no cambian de sentido)
    const p = g0.attributes.position, nn = g0.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), w = p.getY(i), v = p.getZ(i); p.setXYZ(i, 0.0700 + w, v, u);
      const nu = nn.getX(i), nw = nn.getY(i), nv = nn.getZ(i); nn.setXYZ(i, nw, nv, nu);
    }
    const geos = [];
    for (let k = 0; k < DL.nD; k++) { const g = g0.clone(); g.rotateY(k * pD); geos.push(g); }
    const mB = new THREE.Mesh(mergeGeometries(geos), M.cobre); est.add(mB); bobinas.push(mB);
  }

  // ---- rotor: núcleo de chapa, dos platillos pulidos y 8 imanes niquelados en su cara (CERCA DEL EJE); gira con el eje
  const rot = new THREE.Group(); rot.name = 'rotor'; lata.add(rot);
  // (desde arriba: el eje pulido, el núcleo oscuro con su tapa pavonada y los 8 imanes que asoman 1 mm: un anillo brillante a 47 mm)
  const yN = DL.hR - 0.0045;
  const nucleo = revol([[DL.rE, -yN, 1], [DL.rR, -yN, 1], [DL.rR, yN, 1], [DL.rE, yN, 1]], nR, 0.01);
  const platillos = mergeGeometries([0, 1].map(s => { const P = [[DL.rE, yN, 1], [0.0418, yN, 1], [0.0425, yN + 0.0007, 1], [0.0425, DL.hR - 0.0022, 1], [0.0418, DL.hR - 0.0015, 1], [DL.rE, DL.hR - 0.0015, 1]]; return revol(s ? espejo(P) : P, nR, 0.01); }));
  const mNuc = new THREE.Mesh(nucleo, M.rotor), mPla = new THREE.Mesh(platillos, M.pavon);
  rot.add(mNuc, mPla);
  const pI = TAU / DL.nI, geoIm = [];
  for (let k = 0; k < DL.nI; k++) {
    const a = k * pI, ha = pI / 2 - 0.045, b = 0.0005;
    const sh = U.sector(DL.rI0 + b, DL.rI1 - b, a - ha + b / DL.rI0, a + ha - b / DL.rI0, Math.round(14 * q) + 6);
    const hI = 2 * (DL.hR - 0.0005);
    const g = U.ext(sh, hI - 2 * b, b, 2, 8, 0.6); g.rotateX(-Math.PI / 2); g.translate(0, -hI / 2 + b, 0);
    const c = k % 2 ? [0.80, 0.80, 0.81] : [0.88, 0.875, 0.86];
    const n = g.attributes.position.count, cc = new Float32Array(n * 3); for (let i = 0; i < n; i++) cc.set(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    geoIm.push(g.index ? g.toNonIndexed() : g);
  }
  const mIm = new THREE.Mesh(mergeGeometries(geoIm), M.iman); rot.add(mIm);
  // eje (gira con el rotor) con su collar y el chavetero de arriba (se ve girar aunque la lata esté cerrada)
  const ejeG = new THREE.Group(); ejeG.name = 'eje'; rot.add(ejeG);
  {
    const P = [[0, DL.yE0, 1], [DL.rE - 0.0012, DL.yE0, 1], [DL.rE, DL.yE0 + 0.0012, 1], [DL.rE, 0.1500, 1], [0.0188, 0.1505, 1], [0.0192, 0.1512, 1], [0.0192, 0.1560, 1],
      [0.0185, 0.1567, 1], [DL.rE, 0.1570, 1], [DL.rE, DL.yE - 0.0014, 1], [DL.rE - 0.0014, DL.yE, 1], [0, DL.yE, 1]];
    const mE = new THREE.Mesh(revol(P, Math.round(64 * q) + 16, 0.01), M.pulido); ejeG.add(mE);
    const ch = new THREE.BoxGeometry(0.0050, 0.036, 0.0036); ch.translate(DL.rE - 0.0012, 0.188, 0);
    const mCh = new THREE.Mesh(ch, M.hueco); ejeG.add(mCh);
  }
  // rodamientos (en las tapas)
  const rodG = new THREE.Group(); rodG.name = 'rodamientos'; lata.add(rodG);
  {
    const P = [[DL.rE + 0.0004, 0.1330, 1], [0.0345, 0.1330, 1], [0.0352, 0.1337, 1], [0.0352, 0.1433, 1], [0.0345, 0.1440, 1], [DL.rE + 0.0004, 0.1440, 1], [DL.rE + 0.0004, 0.1330, 1]];
    rodG.add(new THREE.Mesh(mergeGeometries([revol(P, 64, 0.01), revol(espejo(P), 64, 0.01)]), M.rodam));
  }

  // ---- escáner: anillo de luz por fuera de las aletas y una lámina tenue (aditivos, HDR)
  const escG = new THREE.Group(); escG.name = 'escaner'; lata.add(escG);
  const matAn = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const anilloE = new THREE.Mesh(new THREE.TorusGeometry(Ra + 0.0022, 0.0010, 8, 160), matAn); anilloE.rotation.x = Math.PI / 2; escG.add(anilloE);
  const matLam = new THREE.MeshBasicMaterial({ map: T.lamina, color: new THREE.Color(1, 1, 1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const lamina = new THREE.Mesh(new THREE.CircleGeometry(Ra + 0.0035, 96), matLam); lamina.rotation.x = -Math.PI / 2; escG.add(lamina);
  anilloE.renderOrder = lamina.renderOrder = 12;

  // ---- cota «r»: marca de centro, línea del eje a los imanes, flecha y el círculo de los imanes (en trazos); siempre encima
  const cota = lineasLuz({ px: 2.0, profundidad: false, orden: 24, nombre: 'cotaR', anchoPunta: 0.035, decae: 0.25 });
  {
    const y = DL.yCota, r = DL.rCota, C = [1.0, 0.97, 0.92];
    const mc = 0.0075;
    cota.trazo([V(-mc, y, 0), V(mc, y, 0)], { t0: 0.00, t1: 0.08, k: 0.9, col: C });                 // marca de centro
    cota.trazo([V(0, y, mc), V(0, y, -mc)], { t0: 0.00, t1: 0.08, k: 0.9, col: C });
    cota.trazo([V(0, y, 0), V(r, y, 0)], { t0: 0.06, t1: 0.42, k: 1.25, col: C, ancho: 1.1 });        // la línea (la regla que sale)
    const fl = 0.0068, fa = 0.0030;                                                                   // flecha abierta, tocando los imanes
    cota.trazo([V(r - fl, y, -fa), V(r, y, 0), V(r - fl, y, fa)], { t0: 0.40, t1: 0.47, k: 1.15, col: C, ancho: 1.05 });
    // el círculo de los imanes, en trazos (dice: todos los imanes van a esta distancia del eje)
    const nT = 36;
    for (let i = 0; i < nT; i++) {
      const a0 = i / nT * TAU, a1 = (i + 0.55) / nT * TAU, P = [];
      for (let j = 0; j <= 3; j++) { const a = lerp(a0, a1, j / 3); P.push(V(r * Math.cos(a), y, -r * Math.sin(a))); }
      cota.trazo(P, { t0: 0.46 + 0.40 * i / nT, t1: 0.46 + 0.40 * (i + 0.55) / nT, k: 0.55, col: C, ancho: 0.8 });
    }
  }
  cota.fin(); lata.add(cota.m);

  // luz de producto (rayosx.js): a todo lo de la lata (las líneas y el escáner no la usan)
  const giraLuz = conEntorno(lata, entornoProducto(S.renderer));

  const L = {
    G, DL, estado: {},
    partes: { lata, carcasa, carcasaX, aletas: aletasM, aletasX, tapas, tapasX, tornillos: tornillosM, tornillosX, estator: est, bobinas, rotor: rot, imanes: mIm, eje: ejeG,
      rodamientos: rodG, escaner: escG, cota: cota.m, mats: M },
  };

  // ---- set
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _n = new THREE.Vector3(), _p = new THREE.Vector3();
  L.set = (e = {}) => {
    const st = L.estado = { ang: 0, xray: 0, escaner: 0, ping: 0, cota: null, llega: null, t: 0, visible: true, ...e };
    if (st.pos) G.position.copy(st.pos);
    lata.visible = st.visible !== false;
    // llegada
    const lg = st.llega || {};
    lata.position.set(lg.x || 0, lg.y || 0, lg.z || 0); lata.rotation.set(lg.rx || 0, lg.ry || 0, lg.rz || 0);
    rot.rotation.y = st.ang;
    giraLuz(st.giroLuz || 0);
    // escáner: el plano baja de arriba (y = 0,17) a abajo (−0,17); por encima, cristal
    const yS = lerp(0.172, -0.172, cl(st.xray)), banda = 0.020;
    lata.updateWorldMatrix(true, false);
    _n.set(0, 1, 0).applyQuaternion(lata.getWorldQuaternion(_q)).normalize();
    _p.set(0, yS, 0).applyMatrix4(lata.matrixWorld);
    const esc = G.matrixWorld.getMaxScaleOnAxis();
    UC.uPlano.value.set(_n.x, _n.y, _n.z, -_n.dot(_p));
    UC.uBanda.value = banda * esc; UC.uSemilla.value = (st.t * 60.0) % 97.0;
    const lleno = st.xray >= 1, vacio = st.xray <= 0;
    carcasa.visible = aletasM.visible = tapas.visible = tornillosM.visible = hexM.visible = !lleno;
    carcasaX.visible = aletasX.visible = tapasX.visible = tornillosX.visible = !vacio;
    // lo de dentro solo hace falta cuando hay cristal (con la lata maciza no se ve); el eje, siempre
    est.visible = rodG.visible = !vacio;
    mNuc.visible = mIm.visible = mPla.visible = !vacio;
    // escáner
    escG.visible = st.escaner > 0.003 && !vacio && !lleno;
    escG.position.y = yS;
    matAn.color.setScalar(9.0 * st.escaner); matLam.color.setScalar(0.55 * st.escaner);
    // destello de los imanes
    M.iman.emissive.setRGB(0.30 * st.ping, 0.31 * st.ping, 0.33 * st.ping);
    // cota
    const ct = st.cota;
    cota.set({ reloj: ct ? ct.prog : -1, int: 2.6, punta: 5, reposo: 0.62, apaga: ct ? (ct.op ?? 1) : 0 });
  };

  // ---- anclas (mundo)
  const mundo = p => { lata.updateWorldMatrix(true, false); return p.clone().applyMatrix4(lata.matrixWorld); };
  L.ancla = {
    centro: () => mundo(V(0, 0, 0)),
    eje: (y = DL.yCota) => mundo(V(0, y, 0)),
    iman: (k = 0) => { const a = k * pI + (L.estado.ang || 0); return mundo(V(DL.rI1 * Math.cos(a), 0, -DL.rI1 * Math.sin(a))); },
    // un punto del anillo de imanes del lado de la cámara (no gira: para la línea del rótulo «• IMANES»)
    imanHacia: (camPos, y = DL.hR - 0.001) => {
      lata.updateWorldMatrix(true, false);
      const c = camPos.clone().applyMatrix4(new THREE.Matrix4().copy(lata.matrixWorld).invert());
      const a = Math.atan2(-c.z, c.x) + 0.35;
      return mundo(V(DL.rI1 * Math.cos(a), y, -DL.rI1 * Math.sin(a)));
    },
    cota: () => { const a = mundo(V(0, DL.yCota, 0)), b = mundo(V(DL.rCota, DL.yCota, 0)); return { a, b, dir: b.clone().sub(a).normalize() }; },
  };
  L.estadoFrase5 = (t, Mk, o2) => estadoFrase5(t, Mk, L, o2);
  L.set({});
  return L;
}

// ================================================================== COREOGRAFÍA · FRASE 5 (primera mitad)
// «Un motor normal tiene esos imanes cerca del eje:» (20,74–23,42) y hasta «puerta» (24,21)
//   «Un» − 0,02       el disco se cierra (clac): venía despiezado de la frase 4
//   «motor normal»    el disco se aparta hacia atrás (arriba en el cuadro vertical) y la lata entra por la derecha y se posa delante
//                     (whoosh en «normal» − 0,05): en vertical, uno encima del otro; así caben los dos grandes
//   «tiene» + 0,02    rayos X: el escáner baja por la lata con su parpadeo de negatoscopio; dentro, el rotor arranca
//   «esos imanes»     destello de los imanes («• IMANES» con su línea)
//   «cerca del eje»   UN acento de cámara: sube hasta verla desde arriba; en «eje» + 0,02 la cota «r» sale como una regla
//   → «puerta»        quieta desde arriba, deriva lenta; traspaso a la puerta (puerta.js)
// Posiciones (mundo): el disco del director estaba en DISCO_C (0, 0,24, 0) y acaba en DISCO_F; la lata (L.G) va en LATA_C. Si el disco
// del director no está ahí, o.base (Vector3) se suma a todo (lata, disco, cámara y estudio).
export const LATA_C = V(0.05, 0.275, 0.13);
export const DISCO_C = V(0, 0.24, 0), DISCO_F = V(-0.10, 0.47, -0.62);
// marcas de la voz (tiempos.json, frase 5); los valores de aquí solo se usan si no se puede leer el JSON
export const ML = { un5: 20.74, motor5: 20.84, normal: 21.09, tiene: 21.41, esos: 21.73, imanes5: 21.97, cerca: 22.45, eje: 22.85, como: 23.42, puerta5: 24.21 };
const CLAVES_L = [['un5', 'un'], ['motor5', 'motor'], ['normal', 'normal'], ['tiene', 'tiene'], ['esos', 'esos'], ['imanes5', 'imanes'], ['cerca', 'cerca'],
  ['eje', 'eje'], ['como', 'como'], ['puerta5', 'puerta']];
const limpia = s => s.toLowerCase().replace(/[…,.:;¿?¡!«»"]/g, '').trim();
export async function cargarMarcas(url = new URL('../tiempos.json', import.meta.url)) {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json(), f = d[4];
    for (const [k, w] of CLAVES_L) {
      const h = f && f.words.find(x => limpia(x.w) === w);
      if (h) { ML[k] = h.start; ML[k + 'Fin'] = h.end; } else console.error(`ERROR lata: no encuentro «${w}» en la frase 5`);
    }
  } catch (e) { console.error('ERROR tiempos.json (lata: uso los de ML)', e); }
  return ML;
}
const mk = (M, k, def) => (M && M[k] !== undefined ? M[k] : ML[k] !== undefined ? ML[k] : def);
function crNU(K, t, j) {
  const n = K.length;
  if (t <= K[0][0]) return K[0][j];
  if (t >= K[n - 1][0]) return K[n - 1][j];
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const k1 = K[i], k2 = K[i + 1];
  const k0 = i > 0 ? K[i - 1] : [k1[0] - (k2[0] - k1[0]), ...k1.slice(1)];
  const k3 = i + 2 < n ? K[i + 2] : [k2[0] + (k2[0] - k1[0]), ...k2.slice(1)];
  const [t0, t1, t2, t3] = [k0[0], k1[0], k2[0], k3[0]], [p0, p1, p2, p3] = [k0[j], k1[j], k2[j], k3[j]];
  const A1 = ((t1 - t) * p0 + (t - t0) * p1) / (t1 - t0), A2 = ((t2 - t) * p1 + (t - t1) * p2) / (t2 - t1), A3 = ((t3 - t) * p2 + (t - t2) * p3) / (t3 - t2);
  const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
  return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
}
const claveEn = (K, t) => K[0].slice(1).map((_, j) => crNU(K, t, j + 1));
// ∫ w(s) ds de a a t (paso fijo, determinista)
function integra(w, a, t, h = 1 / 240) { if (t <= a) return 0; let s = a, ang = 0; while (s < t) { const d = Math.min(h, t - s); ang += w(s + d / 2) * d; s += d; } return ang; }

export function marcas5(M) {
  const un = mk(M, 'un5', 20.74), normal = mk(M, 'normal', 21.09), tiene = mk(M, 'tiene', 21.41), imanes = mk(M, 'imanes5', 21.97),
    cerca = mk(M, 'cerca', 22.45), eje = mk(M, 'eje', 22.85), puerta = mk(M, 'puerta5', 24.21), motor = mk(M, 'motor5', 20.84);
  return { un, motor, normal, tiene, imanes, cerca, eje, puerta };
}

export function estadoFrase5(t, M, L, o = {}) {
  const T = marcas5(M), base = o.base || V(0, 0, 0);
  const e = { t, pos: LATA_C.clone().add(base) };
  // ---- la lata llega: desde la derecha, detrás y algo arriba; frena y se endereza (se ve en «normal»)
  const tL0 = T.motor - 0.06, tL1 = T.normal + 0.36;
  const s = eo(sm(t, tL0, tL1)), s2 = eio(sm(t, tL0, tL1 + 0.15));
  const lejos = V(0.88, 0.12, 0.22);
  e.llega = { x: lejos.x * (1 - s), y: lejos.y * (1 - s) * (1 - s), z: lejos.z * (1 - s), rx: 0.10 * (1 - s2) * (1 - s2), ry: -0.9 * (1 - s2), rz: 0.30 * (1 - s2) * (1 - s2) };
  e.visible = t > tL0 - 0.01;
  // ---- rotor: arranca con el zumbido («tiene» − 0,05 → + 0,4) y para después de «puerta»
  const rps = s_ => 1.55 * sm(s_, T.tiene - 0.05, T.tiene + 0.45) * (1 - sm(s_, T.puerta - 0.2, T.puerta + 0.35));
  e.ang = integra(x => TAU * rps(x), T.tiene - 0.1, t);
  e.w = TAU * rps(t);
  // ---- rayos X: el escáner baja en 0,42 s; parpadeo de negatoscopio (dos golpes de luz y luego fijo)
  const t0X = T.tiene + 0.02, dX = 0.42;
  e.xray = eio(cl((t - t0X) / dX));
  const parpadeo = x => x < 0 ? 0 : x < 0.04 ? 1 : x < 0.07 ? 0.25 : x < 0.10 ? 1 : x < 0.12 ? 0.5 : 1;
  e.escaner = parpadeo(t - t0X) * (1 - sm(t, t0X + dX - 0.06, t0X + dX + 0.02));
  e.ping = Math.exp(-Math.max(0, t - (T.imanes + 0.02)) / 0.55) * sm(t, T.imanes - 0.06, T.imanes + 0.02);
  // ---- cota «r»: sale en «eje» + 0,02 (la regla), 0,5 s; se queda
  const tC = T.eje + 0.02;
  e.cota = { prog: (t - tC) * 1.15, op: sm(t, tC - 0.02, tC + 0.02) };
  // ---- el disco del director: se cierra (llega al clac en «Un» − 0,02), se aparta y frena
  const tClac = T.un - 0.02;
  const exp = 1 - Math.pow(sm(t, tClac - 0.30, tClac), 1.6);
  const ap = eio(sm(t, T.un + 0.02, T.normal + 0.30));
  const wD = s_ => 1.2 * (1 - sm(s_, T.un, T.normal + 0.25));
  // (luz: multiplicador de la ola de luz de las bobinas que trae la frase 4; se apaga antes del clac)
  const apaga = 1 - sm(t, 20.42, T.un - 0.04);
  e.disco = {
    pos: DISCO_C.clone().lerp(DISCO_F, ap).add(V(0, 0.012 * Math.sin(Math.PI * ap), 0)).add(base),
    exp: t >= tClac ? 0 : exp, sep: 0.052, angRel: integra(wD, 20.40, t), w: wD(t), base: 0.04 * (1 - ap), luz: apaga,
  };
  // el polvo de la frase 4 (arcos y chorros) se apaga con la luz; con el disco cerrado ya no hay arcos
  e.campo = { arcos: 0.8 * apaga, ejes: 1.0 * apaga, remolino: 0, motas: 0.45 };
  // ---- cámara: claves [t, px, py, pz, mx, my, mz, fov, apertura] (mundo, sin base)
  const K = [
    [20.40, 0.080, 0.262, 0.430, 0.000, 0.240, 0.000, 34, 0.0008],     // de lado, a la altura de los platos: se cierran delante
    [T.un + 0.10, 0.140, 0.400, 0.860, 0.000, 0.250, -0.050, 34, 0.0012],
    [T.normal + 0.25, 0.300, 0.740, 1.280, 0.000, 0.280, -0.140, 34, 0.0018], // los dos: el disco detrás (arriba), la lata delante
    [T.tiene + 0.45, 0.260, 0.860, 1.050, 0.030, 0.270, -0.020, 34, 0.0016],  // rayos X: sube despacio (se ve dentro, desde arriba)
    [T.cerca - 0.02, 0.220, 0.950, 0.850, 0.045, 0.270, 0.080, 33, 0.0014],
    [T.eje + 0.10, 0.090, 1.150, 0.560, 0.050, 0.320, 0.130, 31, 0.0010],   // UN acento: sube hasta verla desde arriba
    [T.eje + 0.60, 0.052, 1.166, 0.350, 0.050, 0.3445, 0.130, 30, 0.0008],  // a 75° desde delante, como la de puerta.js
    [T.puerta + 0.30, 0.050, 1.150, 0.345, 0.050, 0.3445, 0.130, 30, 0.0008], // quieta desde arriba (deriva lenta)
  ];
  const k = claveEn(K, t);
  const p = V(k[0], k[1], k[2]).add(base), m = V(k[3], k[4], k[5]).add(base);
  e.camara = { p, m, fov: k[6], ap: k[7], foco: p.distanceTo(m) * 0.95 };
  e.giroLuz = Math.atan2(p.x - m.x, p.z - m.z) * 0.6;
  e.estudio = { centro: LATA_C.clone().lerp(DISCO_C, 0.45).add(base), altura: 0.20, sombra: 0.45, charco: 1.1, giroLuz: lerp(-0.35, 0.25, sm(t, T.normal, T.puerta)), luz: 1.0 };
  e.negro = 1; e.mb = 10; e.dof = e.camara.ap > 0 ? { ap: e.camara.ap, foco: e.camara.foco } : null;
  e.umbral = 1.1; e.bloom = 1.15;
  // ---- rótulos: «• IMANES» con su línea (se ven por el cristal) y «r» junto a la cota
  e.rotulos = [];
  if (L) {
    L.set(e);
    const opI = sm(t, T.imanes - 0.04, T.imanes + 0.10) * (1 - sm(t, T.cerca + 0.05, T.cerca + 0.30));
    if (opI > 0.003) e.rotulos.push({ txt: 'IMANES', ancla: L.ancla.imanHacia(e.camara.p), op: opI, fr: 0.38, dx: 0.34, dy: 0.50, punto: true, linea: true });
    const c = L.ancla.cota();
    if (e.cota.op > 0.003) e.rotulos.push({ txt: 'r', ancla: c.a.clone().lerp(c.b, 0.5), op: e.cota.op * sm(t, tC + 0.15, tC + 0.32), fr: 0.50, dx: 0.0, dy: -0.045, grande: true });
  }
  e.traspaso = sm(t, T.puerta - 0.25, T.puerta);
  return e;
}
