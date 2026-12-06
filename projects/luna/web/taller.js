// «El programa de la Luna»: EL TALLER (1965–69) donde se tejía a mano la memoria de cuerdas del ordenador del Apolo.
// Una mesa de trabajo de noche con el MÓDULO DE MEMORIA DE CUERDAS de pie en su soporte (bastidor de aluminio con filas de anillos de ferrita
// negros de 4,4 mm y cientos de hilos de cobre esmaltado de 0,12 mm que pasan POR DENTRO de unos anillos —un 1— o POR FUERA —un 0—), dos
// manos de mujer con la manga de la blusa que pasan una aguja hueca con el hilo, un flexo, una bobina de hilo y, detrás, la ventana del taller
// con la LUNA enorme en el cielo de noche (el primer fotograma del vídeo).
// Planos (historia.js): 'gancho' (primer fotograma raro → «tejió a mano»: la cámara se aparta), 'tejer' (el taller → la aguja entra en un
// anillo → todas las filas), 'anillo' (UN anillo grande: el hilo por dentro = 1, por fuera = 0; la fila «1 0 1 1 0 1…»; «nada podía
// borrarlas»: el módulo se cierra con su tapa) y 'final' (vuelve al encuadre del primer fotograma: bucle).
// Exporta moduloCuerdas(S, detalle) (lo usa rellenos.js) y lunaCielo(S) (la misma Luna para todos).
// Ejes del MÓDULO: centro en el origen, filas a lo largo de x, filas apiladas en y, frente de los anillos hacia +z. Metros.
import * as THREE from 'three';
import { triTable } from 'three/addons/objects/MarchingCubes.js';
import { torno, ext, ruido, texDe, normalMap, blur, cl, sm, eo, eio, lerp, rnd, camara } from './util.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const D2 = PI / 180;
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// punto del mundo que se ve en (sx, sy) de la pantalla (−1…1) a d metros delante de la cámara, y ancho de pantalla a esa distancia
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
function ponCamara(S, p, m, fov, near = 0.005) {
  camara(S, p, m, fov);
  if (S.cam.near !== near || S.cam.far !== 900) { S.cam.near = near; S.cam.far = 900; S.cam.updateProjectionMatrix(); }
  S.cam.updateMatrixWorld(true);
}

// ================================================================== MEDIDAS DEL MÓDULO
// núcleo de ferrita: radios exterior e interior, altura, inclinación del eje (gira sobre y: el agujero mira a +z y un poco a ±x, como en
// los planos de núcleos de verdad; así un hilo que va a lo largo de x atraviesa el agujero)
const NUC = { RE: 0.0022, RI: 0.0013, H: 0.0011, INC: 0.75, RC: 0.00012 };   // RC: radio de las aristas (proporciones de un núcleo de verdad, ≈ 10:6:2,5)
// NF filas de NC núcleos (paso PX), separadas PY; NW hilos por fila; bastidor: ancho de barra BAR, grosor ESP; márgenes MX, MY
const MOD = { NF: 8, NC: 28, PX: 0.0052, PY: 0.0098, NW: 40, BAR: 0.009, ESP: 0.008, MX: 0.012, MY: 0.0075 };
const LX = MOD.NC * MOD.PX;
const IW = LX + 2 * MOD.MX, IH = MOD.NF * MOD.PY + 2 * MOD.MY;      // hueco del bastidor
const MW = IW + 2 * MOD.BAR, MH = IH + 2 * MOD.BAR;                 // bastidor entero (≈ 188 × 111 mm)
const xN = i => (i - (MOD.NC - 1) / 2) * MOD.PX;
const yF = r => (r - (MOD.NF - 1) / 2) * MOD.PY;
const HR = 0.00006;                                                // radio del hilo de cobre (0,12 mm)
const bit = (r, j, i) => (rnd(r * 977.1 + j * 131.7 + i * 7.31) < 0.5 ? 1 : 0);

// ================================================================== TEXTURAS (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  // aluminio cepillado: rayas a lo largo de u
  {
    const W = 512, H = 512, b = ruido(W, H, 24, 3, 5), h = new Float32Array(W * H);
    const fila = new Float32Array(H); for (let y = 0; y < H; y++) fila[y] = rnd(y * 1.713 + 0.3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = fila[y] * 0.6 + fila[(y + 1) % H] * 0.25 + fila[(y + H - 1) % H] * 0.15; h[y * W + x] = s * 0.75 + b[y * W + x] * 0.25; }
    TX.cepN = normalMap(h, W, H, 1.2); TX.cepR = texDe(h, W, H, v => 0.30 + 0.08 * v);
  }
  // grano de la ferrita
  {
    const W = 256, H = 256, h = ruido(W, H, 3, 3, 9), h2 = ruido(W, H, 16, 2, 4);
    TX.ferN = normalMap(h, W, H, 2.5); TX.ferR = texDe(h2, W, H, v => 0.42 + 0.2 * v);
  }
  // laminado de la mesa (verde grisáceo de los sesenta, con un moteado muy suave)
  {
    const W = 512, H = 512, h = ruido(W, H, 6, 4, 13), h2 = ruido(W, H, 40, 3, 17);
    TX.mesaC = texDe(h, W, H, v => { const k = 0.93 + 0.07 * v; return [0.47 * k, 0.53 * k, 0.49 * k]; }, true);
    TX.mesaR = texDe(h2, W, H, v => 0.48 + 0.18 * v);
  }
  // pintura martelé del soporte
  {
    const W = 256, H = 256, h = ruido(W, H, 5, 3, 21);
    TX.marN = normalMap(h, W, H, 3.0);
  }
  // bobina: espiras finas de hilo (rayas a lo largo de u)
  {
    const W = 64, H = 512, h = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = (y % 4) / 4; h[y * W + x] = Math.sin(t * PI); }
    TX.bobN = normalMap(h, W, H, 2.0);
  }
  return TX;
}

// cobre esmaltado: rojizo y cálido. El hilo mide 1–3 píxeles en pantalla y casi todo lo que se ve de él es reflejo rasante, que en un metal
// puro sale blanco: por eso el color va muy saturado, sin capa transparente blanca encima, y con algo de color propio (el esmalte ámbar)
function matCobre() { return new THREE.MeshPhysicalMaterial({ color: 0xb4521f, metalness: 0.82, roughness: 0.34, clearcoat: 0.12, clearcoatRoughness: 0.3, specularColor: new THREE.Color(0xffb27a), specularIntensity: 0.6 }); }
// ================================================================== MATERIALES DEL MÓDULO (nuevos en cada llamada; las texturas, compartidas)
function matsModulo() {
  const T = texturas();
  const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
  return {
    alu: new THREE.MeshStandardMaterial({ color: 0xbcbfc2, metalness: 1, roughness: 1, roughnessMap: rep(T.cepR, 1, 1), normalMap: rep(T.cepN, 1, 1), normalScale: new THREE.Vector2(0.1, 0.1) }),
    aluTapa: new THREE.MeshStandardMaterial({ color: 0xaeb2b6, metalness: 1, roughness: 1, roughnessMap: rep(T.cepR, 1, 1), normalMap: rep(T.cepN, 1, 1), normalScale: new THREE.Vector2(0.1, 0.1) }),
    ferrita: new THREE.MeshStandardMaterial({ color: 0x353437, roughness: 1.25, roughnessMap: rep(T.ferR, 14, 4), normalMap: rep(T.ferN, 14, 4), normalScale: new THREE.Vector2(0.22, 0.22), metalness: 0.15 }),
    cobre: matCobre(),
    fenol: new THREE.MeshStandardMaterial({ color: 0x5b3b25, roughness: 0.45, metalness: 0 }),
    acero: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.28 }),
    estano: new THREE.MeshStandardMaterial({ color: 0xd6d8da, metalness: 1, roughness: 0.22 }),
  };
}

// ================================================================== GEOMETRÍA
// tubo a lo largo de una polilínea (radio r, rs lados) añadido a arrays (los hilos van todos en UNA malla)
function tuboEn(P, r, rs, A) {
  const n = P.length, base = A.pos.length / 3, T = new THREE.Vector3(), N1 = new THREE.Vector3(), N2 = new THREE.Vector3(), Z = V(0, 0, 1), Y = V(0, 1, 0);
  for (let i = 0; i < n; i++) {
    T.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
    N1.crossVectors(T, Math.abs(T.z) < 0.9 ? Z : Y).normalize(); N2.crossVectors(T, N1);
    for (let k = 0; k < rs; k++) {
      const a = (k / rs) * 2 * PI, c = Math.cos(a), s = Math.sin(a);
      const nx = N1.x * c + N2.x * s, ny = N1.y * c + N2.y * s, nz = N1.z * c + N2.z * s;
      A.pos.push(P[i].x + nx * r, P[i].y + ny * r, P[i].z + nz * r); A.nor.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < rs; k++) {
    const a = base + i * rs + k, b = base + i * rs + (k + 1) % rs, c = a + rs, d = b + rs;
    A.idx.push(a, c, b, b, c, d);
  }
}
function geoDeArrays(A) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3));
  g.setIndex(A.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(A.idx, 1) : new THREE.Uint16BufferAttribute(A.idx, 1));
  return g;
}
// núcleo de ferrita: perfil rectangular con las aristas redondeadas, girado alrededor de z
function geoNucleo(n = 36, RE = NUC.RE, RI = NUC.RI, H = NUC.H, rc = NUC.RC, nc = 4) {
  const P = [], arc = (cx, cz, a0) => { for (let k = 0; k <= nc; k++) { const a = a0 + (k / nc) * PI / 2; P.push([cx + Math.cos(a) * rc, cz + Math.sin(a) * rc]); } };
  P.push([(RI + RE) / 2, -H / 2]);
  arc(RE - rc, -H / 2 + rc, -PI / 2); arc(RE - rc, H / 2 - rc, 0); arc(RI + rc, H / 2 - rc, PI / 2); arc(RI + rc, -H / 2 + rc, PI);
  P.push([(RI + RE) / 2, -H / 2]);
  return torno(P, n, { ru: 1 });
}
// ================================================================== EL RECORRIDO DE LOS HILOS (curvas suaves; ningún hilo atraviesa la ferrita)
// Cada hilo va a lo largo de x. En cada núcleo pasa POR DENTRO (1: en un haz apretado dentro del agujero) o lo RODEA por arriba o por abajo
// (0: en una cinta pegada al canto del anillo). Entre núcleo y núcleo, curva cúbica con la tangente horizontal en cada núcleo (sin tramos
// rectos ni esquinas); los que cambian de arriba a abajo cruzan por el lado libre del hueco (los anillos van inclinados a un lado y a otro).
// Al final se aparta cada punto de la ferrita (distancia con signo al anillo de verdad) y del paso de la aguja, y se suaviza un poco: lo
// comprueba hilosHolgura() (el laboratorio lo imprime).
const HOLG = 0.00004;                                                // holgura mínima entre la superficie del hilo y la ferrita (0,04 mm)
const SPH = 0.000145;                                              // separación entre hilos vecinos de un haz (diámetro 0,12 mm)
const ladoH = (r, j, i) => (rnd(r * 313.3 + j * 17.3 + i * 3.71) < 0.5 ? 0 : 1);   // por dónde rodea: 0 arriba, 1 abajo
// distancia con signo de (px, py, pz) (coordenadas de la fila) a la ferrita de un núcleo en (cx, 0, 0) inclinado ang sobre y
function sdAnillo(px, py, pz, cx, ang, N = NUC) {
  const c = Math.cos(ang), s = Math.sin(ang), dx = px - cx, lx = dx * c - pz * s, lz = dx * s + pz * c;
  const qx = Math.abs(Math.hypot(lx, py) - (N.RI + N.RE) / 2) - ((N.RE - N.RI) / 2 - N.RC), qz = Math.abs(lz) - (N.H / 2 - N.RC);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - N.RC;
}
// distancia de p al segmento a–b menos el radio r (un cilindro: la aguja)
function sdCil(px, py, pz, a, b, r) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L2 = ux * ux + uy * uy + uz * uz;
  let t = ((px - a[0]) * ux + (py - a[1]) * uy + (pz - a[2]) * uz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - a[0] - ux * t, py - a[1] - uy * t, pz - a[2] - uz * t) - r;
}
// obstáculos de una fila: los núcleos (y la aguja, si pasa por esta fila): { x0, x1, sd, lib }
function obstaculosFila(nc, x0, px, inc, extra = []) {
  const O = [];
  for (let i = 0; i < nc; i++) { const cx = x0 + i * px, ang = (i % 2 ? -1 : 1) * inc; O.push({ x0: cx - NUC.RE - 0.0008, x1: cx + NUC.RE + 0.0008, sd: (x, y, z) => sdAnillo(x, y, z, cx, ang), lib: HR + HOLG }); }
  return cubos(O.concat(extra));
}
// los obstáculos repartidos en cubos de 1 mm a lo largo de x (O.en(x) → los que pueden tocar un punto en x)
function cubos(O) {
  const xa = Math.min(...O.map(o => o.x0)), xb = Math.max(...O.map(o => o.x1)), n = Math.ceil((xb - xa) / 0.001) + 1, B = Array.from({ length: n }, () => []);
  for (const o of O) for (let k = Math.floor((o.x0 - xa) / 0.001); k <= Math.floor((o.x1 - xa) / 0.001); k++) B[k].push(o);
  const vacio = [];
  O.en = x => { const k = Math.floor((x - xa) / 0.001); return k >= 0 && k < n ? B[k] : vacio; };
  return O;
}
// aparta del obstáculo (solo en y, z: x se queda) los puntos que estén demasiado cerca; devuelve la peor distancia que queda (≥ 0 = libre)
function aparta(P, O, pasadas = 4) {
  let peor = Infinity; const h = 1e-6;
  for (const p of P) for (const o of O.en(p[0])) {
    if (p[0] < o.x0 || p[0] > o.x1) continue;
    for (let k = 0; k < pasadas; k++) {
      const d = o.sd(p[0], p[1], p[2]);
      if (d >= o.lib) break;
      const gy = (o.sd(p[0], p[1] + h, p[2]) - o.sd(p[0], p[1] - h, p[2])) / (2 * h), gz = (o.sd(p[0], p[1], p[2] + h) - o.sd(p[0], p[1], p[2] - h)) / (2 * h), g = Math.hypot(gy, gz);
      if (g < 1e-6) { p[1] += (p[1] >= 0 ? 1 : -1) * (o.lib - d); continue; }
      const m = (o.lib - d) * 1.05 / Math.max(0.25, g); p[1] += gy / g * m; p[2] += gz / g * m;
    }
  }
  for (const p of P) for (const o of O.en(p[0])) { if (p[0] < o.x0 || p[0] > o.x1) continue; peor = Math.min(peor, o.sd(p[0], p[1], p[2]) - o.lib); }
  return peor;
}
// lo mismo con los puntos de en medio de cada tramo (que la cuerda entre dos puntos libres no corte una esquina del anillo)
function apartaCuerdas(P, O, veces = 4) {
  const h = 1e-6;
  for (let v = 0; v < veces; v++) {
    let n = 0;
    for (let k = 0; k < P.length - 1; k++) {
      const A = P[k], B = P[k + 1];
      for (const t of [0.25, 0.5, 0.75]) {
        const x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, z = A[2] + (B[2] - A[2]) * t;
        for (const o of O.en(x)) {
          if (x < o.x0 || x > o.x1) continue;
          const d = o.sd(x, y, z); if (d >= o.lib) continue;
          const gy = (o.sd(x, y + h, z) - o.sd(x, y - h, z)) / (2 * h), gz = (o.sd(x, y, z + h) - o.sd(x, y, z - h)) / (2 * h), g = Math.hypot(gy, gz) || 1, m = (o.lib - d) * 1.1 / Math.max(0.25, g);
          A[1] += gy / g * m; A[2] += gz / g * m; B[1] += gy / g * m; B[2] += gz / g * m; n++;
        }
      }
    }
    if (!n) break;
  }
}
function suaviza(P, lam, fijos = 3) {
  const Y = P.map(p => p[1]), Z = P.map(p => p[2]);
  for (let k = fijos; k < P.length - fijos; k++) { P[k][1] = Y[k] + lam * ((Y[k - 1] + Y[k + 1]) / 2 - Y[k]); P[k][2] = Z[k] + lam * ((Z[k - 1] + Z[k + 1]) / 2 - Z[k]); }
}
// Hermite cúbica por nudos { x, y, z, dy, dz } muestreada cada paso
function hermite(K, paso, uniforme = false) {
  const out = []; let s = 0;
  const ev = x => {
    while (s < K.length - 2 && x > K[s + 1].x) s++;
    while (s > 0 && x < K[s].x) s--;
    const a = K[s], b = K[s + 1], dx = b.x - a.x, t = Math.min(1, Math.max(0, (x - a.x) / dx)), t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    return [x, h00 * a.y + h10 * dx * a.dy + h01 * b.y + h11 * dx * b.dy, h00 * a.z + h10 * dx * a.dz + h01 * b.z + h11 * dx * b.dz];
  };
  const x1 = K[K.length - 1].x; let x = K[0].x, p = ev(x); out.push(p);
  while (x < x1 - 1e-9) {
    let st = paso, q;
    for (let k = 0; k < 4; k++) { q = ev(Math.min(x1, x + st)); if (uniforme || Math.hypot(q[1] - p[1], q[2] - p[2]) <= paso * 0.7 || st < paso * 0.2) break; st *= 0.5; }
    x = q[0]; p = q; out.push(p);
  }
  return out;
}
// los caminos de los hilos js de la fila r (coordenadas de la fila). o = { nc, x0, px, inc, bits(j, i), lado(j, i), term (abanico a las
// regletas), paso, aguja: { i, c: [x, y, z], d: [x, y, z], R } (el núcleo por el que pasa la aguja, un punto de su eje, su dirección y radio) }
function caminosFila(r, js, o) {
  const { nc, x0, px, inc } = o, paso = o.paso || 0.0002, nw = o.nw || js.length;
  // el sitio de cada hilo en cada núcleo
  const sitio = js.map(() => new Array(nc));
  const orden = js.map((j, k) => { const a = k * 2.39996, rr = Math.sqrt((k + 0.5) / js.length); return [rr * Math.sin(a), rr * Math.cos(a)]; });   // espiral de Vogel
  for (let i = 0; i < nc; i++) {
    const T = [], U = [], D = [];
    js.forEach((j, k) => (o.bits(j, i) ? T : o.lado(j, i) === 0 ? U : D).push(k));
    // por dentro: filas de 1–3 hilos apilados en y (en el núcleo de la aguja, abajo del todo: la aguja pasa por la parte de arriba)
    {
      const n = T.length, ncol = n <= 4 ? 1 : n <= 12 ? 2 : 3, nf = Math.ceil(n / ncol), ag = o.aguja && o.aguja.i === i;
      T.sort((a, b) => orden[a][0] - orden[b][0]);
      for (let q = 0; q < nf; q++) {
        const fila = T.slice(q * ncol, q * ncol + ncol).sort((a, b) => orden[a][1] - orden[b][1]);
        fila.forEach((k, c) => { sitio[k][i] = [ag ? -0.00088 + q * SPH * 0.9 : (q - (nf - 1) / 2) * SPH, (c - (fila.length - 1) / 2) * SPH * (ag ? 1.1 : 1)]; });
      }
    }
    // por fuera: una cinta de hasta 5 hilos en z, en capas, pegada al canto de arriba o de abajo
    for (const [L, sg] of [[U, 1], [D, -1]]) {
      L.sort((a, b) => orden[a][1] - orden[b][1]);
      const nl = Math.ceil(L.length / 5);
      for (let c = 0; c < nl; c++) {
        const capa = L.slice(c * 5, c * 5 + 5);
        capa.forEach((k, q) => { sitio[k][i] = [sg * (NUC.RE + HR + HOLG + 0.00003 + c * SPH * 0.87), ((q - (capa.length - 1) / 2) + (c % 2) * 0.5) * SPH]; });
      }
    }
  }
  const O = obstaculosFila(nc, x0, px, inc, o.aguja ? [(() => {
    const A = o.aguja, a = [A.c[0] - A.d[0] * 0.006, A.c[1] - A.d[1] * 0.006, A.c[2] - A.d[2] * 0.006], b = [A.c[0] + A.d[0] * 0.11, A.c[1] + A.d[1] * 0.11, A.c[2] + A.d[2] * 0.11];
    return { x0: Math.min(a[0], b[0]) - 0.001, x1: Math.max(a[0], b[0]) + 0.001, sd: (x, y, z) => sdCil(x, y, z, a, b, A.R), lib: HR + HOLG + 0.00002 };
  })()] : []);
  const res = [];
  js.forEach((j, k) => {
    const yt = (j - (nw - 1) / 2) * 0.00022, xl = x0 - px / 2 - (o.term ? o.mx - px / 2 : px * 0.6), xr = x0 + (nc - 0.5) * px + (o.term ? o.mx - px / 2 : px * 0.6);
    const e0 = o.term ? [yt, 0] : sitio[k][0], e1 = o.term ? [yt, 0] : sitio[k][nc - 1];
    const K = [{ x: xl - 0.004, y: e0[0], z: e0[1], dy: 0, dz: 0 }, { x: xl, y: e0[0], z: e0[1], dy: 0, dz: 0 }];
    for (let i = 0; i < nc; i++) {
      const cx = x0 + i * px, s = sitio[k][i];
      K.push({ x: cx, y: s[0], z: s[1], dy: 0, dz: 0 });
      if (i < nc - 1) {
        // de arriba a abajo (o al revés) o de un lado al agujero: cruza el hueco entre los dos anillos por el lado libre (delante si este anillo
        // está inclinado a la derecha, detrás si a la izquierda), con un nudo intermedio
        const s2 = sitio[k][i + 1], dy = Math.abs(s2[0] - s[0]);
        if (Math.abs(s[0]) > NUC.RE && Math.abs(s2[0]) > NUC.RE && s[0] * s2[0] > 0) K.push({ x: cx + px / 2, y: (s[0] + s2[0]) / 2 * 0.74, z: (s[1] + s2[1]) / 2, dy: 0, dz: 0 });
        else if (dy > 0.0012) {
          const lib = (i % 2 ? -1 : 1), zc = lib * Math.min(0.0011, 0.00045 + dy * 0.18);
          K.push({ x: cx + px / 2, y: (s[0] + s2[0]) / 2, z: (s[1] + s2[1]) / 2 + zc, dy: (s2[0] - s[0]) / px * 1.25, dz: 0 });
        }
      }
    }
    K.push({ x: xr, y: e1[0], z: e1[1], dy: 0, dz: 0 }, { x: xr + 0.004, y: e1[0], z: e1[1], dy: 0, dz: 0 });
    const P = hermite(K, paso);
    aparta(P, O, 6);
    for (let it = 0; it < (o.it ?? 5); it++) { suaviza(P, 0.4); aparta(P, O, 4); }
    aparta(P, O, 8); apartaCuerdas(P, O);
    const peor = aparta(P, O, 8);
    res.push({ j, P, peor });
  });
  res.O = O;
  return res;
}
// quita los puntos que sobran (tramos casi rectos): se queda con un punto cuando lo que se salta se aparta más de tol de la cuerda o el
// tramo pasa de maxL; si un tramo que queda se acerca a un obstáculo (O), se vuelve a partir
function aligera(P, tol, maxL, O = null) {
  const out = [P[0]]; let a = 0;
  const libre = (A, B) => { for (let s = 1; s < 6; s++) { const x = A[0] + (B[0] - A[0]) * s / 6, y = A[1] + (B[1] - A[1]) * s / 6, z = A[2] + (B[2] - A[2]) * s / 6; for (const o of O.en(x)) if (x >= o.x0 && x <= o.x1 && o.sd(x, y, z) < o.lib * 0.75) return false; } return true; };
  for (let b = 2; b < P.length; b++) {
    const A = P[a], B = P[b], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], L = Math.hypot(ux, uy, uz);
    let mal = L > maxL;
    for (let k = a + 1; k < b && !mal; k++) {
      const Q = P[k], t = ((Q[0] - A[0]) * ux + (Q[1] - A[1]) * uy + (Q[2] - A[2]) * uz) / (L * L);
      if (Math.hypot(Q[0] - A[0] - ux * t, Q[1] - A[1] - uy * t, Q[2] - A[2] - uz * t) > tol) mal = true;
    }
    if (!mal && O && !libre(A, B)) mal = true;
    if (mal) { out.push(P[b - 1]); a = b - 1; }
  }
  out.push(P[P.length - 1]);
  return out;
}
// la malla de los hilos de una fila (la misma geometría para todos los módulos iguales: rellenos.js pide seis)
const GEO_HILOS = new Map();
function geoHilosFila(r, alto, o) {
  const nh = Math.min(MOD.NW, o.hilos ? o.hilos[r] : MOD.NW), ag = o.aguja && o.aguja.fila === r ? o.aguja : null, key = [r, alto, nh, ag ? ag.i : -1].join(':');
  if (GEO_HILOS.has(key)) return GEO_HILOS.get(key);
  const js = []; for (let j = 0; j < nh; j++) if (alto || j % 2 === 0) js.push(j);
  let g = null;
  if (js.length) {
    const res = caminosFila(r, js, { nc: MOD.NC, x0: xN(0), px: MOD.PX, inc: NUC.INC, bits: (j, i) => bit(r, j, i), lado: (j, i) => ladoH(r, j, i), term: true, mx: MOD.MX, paso: alto ? 0.0002 : 0.0004, aguja: ag, nw: MOD.NW });
    const A = { pos: [], nor: [], idx: [] }, y0 = yF(r);
    let peor = Infinity;
    for (const w of res) { peor = Math.min(peor, w.peor); tuboEn(aligera(w.P, alto ? 0.000015 : 0.00003, alto ? 0.0015 : 0.0025, res.O).map(p => V(p[0], p[1] + y0, p[2])), HR, alto ? 5 : 4, A); }
    if (peor < -2e-7) console.error('ERROR hilos: un hilo de la fila ' + r + ' toca la ferrita o la aguja (' + (peor * 1000).toFixed(3) + ' mm)');
    g = geoDeArrays(A); g.computeBoundingSphere();
  }
  GEO_HILOS.set(key, g);
  return g;
}

// ================================================================== EL MÓDULO DE MEMORIA DE CUERDAS (exportado)
// moduloCuerdas(S, detalle = 'alto' | 'bajo', o = { hilos: [n por fila] (por defecto todos), sinTapa }) → THREE.Group
// userData: { W, H, D, tapa(k) (0 = sin tapa/abierta y oculta … 1 = cerrada), nucleo(r, i) → Vector3 (local), mats }
export function moduloCuerdas(S, detalle = 'alto', o = {}) {
  const alto = detalle !== 'bajo', M = matsModulo(), G = new THREE.Group(); G.name = 'moduloCuerdas';
  // bastidor de aluminio cepillado: cuatro barras con las aristas biseladas (o.abierto: sin la de arriba, como en el útil de tejer)
  {
    const barra = (w, h, x, y) => {
      const s = new THREE.Shape(), a = w / 2 - 0.0006, b = h / 2 - 0.0006, rr = 0.0012;
      s.moveTo(-a + rr, -b); s.lineTo(a - rr, -b); s.quadraticCurveTo(a, -b, a, -b + rr); s.lineTo(a, b - rr); s.quadraticCurveTo(a, b, a - rr, b); s.lineTo(-a + rr, b); s.quadraticCurveTo(-a, b, -a, b - rr); s.lineTo(-a, -b + rr); s.quadraticCurveTo(-a, -b, -a + rr, -b);
      const g = ext(s, MOD.ESP - 0.0012, 0.0006, 2, 4, 0.6); g.translate(x, y, -(MOD.ESP - 0.0012) / 2); S.R.uvMundo(g, 0.03);
      const m = new THREE.Mesh(g, M.alu); m.castShadow = m.receiveShadow = true; G.add(m); return m;
    };
    for (const sx of [-1, 1]) barra(MOD.BAR, MH, sx * (MW / 2 - MOD.BAR / 2), 0);
    barra(MW - 2 * MOD.BAR + 0.0004, MOD.BAR, 0, -(MH / 2 - MOD.BAR / 2));
    if (!o.abierto) barra(MW - 2 * MOD.BAR + 0.0004, MOD.BAR, 0, MH / 2 - MOD.BAR / 2);
    // regletas de terminales (pertinax) en las barras laterales, con las patillas estañadas donde acaban los hilos
    const rg = new THREE.BoxGeometry(0.0035, IH - 0.002, MOD.ESP * 0.7);
    for (const sx of [-1, 1]) { const r = new THREE.Mesh(rg, M.fenol); r.position.set(sx * (IW / 2 - 0.00175), 0, 0); r.castShadow = r.receiveShadow = true; G.add(r); }
    const np = MOD.NF * 8 * 2, pin = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.00028, 0.00028, 0.0016, 8), M.estano, np), o3 = new THREE.Object3D(); let k = 0;
    for (const sx of [-1, 1]) for (let r = 0; r < MOD.NF; r++) for (let q = 0; q < 8; q++) {
      o3.position.set(sx * (IW / 2 - 0.0035 - 0.0006), yF(r) + (q - 3.5) * 0.00085, MOD.ESP * 0.35 + 0.0008); o3.rotation.set(PI / 2, 0, 0); o3.updateMatrix(); pin.setMatrixAt(k++, o3.matrix);
    }
    pin.castShadow = true; G.add(pin);
    // tornillos de las esquinas (cabeza cilíndrica con ranura)
    const cab = torno([[0.0001, 0.0011], [0.0016, 0.0011], [0.0019, 0.0008], [0.0019, 0], [0.0001, 0]], 24);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      if (o.abierto && sy > 0) continue;
      const t = new THREE.Mesh(cab, M.acero); t.position.set(sx * (MW / 2 - MOD.BAR / 2), sy * (MH / 2 - MOD.BAR / 2), MOD.ESP / 2); t.castShadow = true; G.add(t);
      const ra = new THREE.Mesh(new THREE.BoxGeometry(0.0034, 0.00045, 0.0006), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 })); ra.position.copy(t.position).add(V(0, 0, 0.0011)); ra.rotation.z = (sx * sy) * 0.6; G.add(ra);
    }
  }
  // núcleos de ferrita (uno por instancia), inclinados a un lado y a otro; y los hilos de cobre: en cada fila, NW hilos que pasan por dentro
  // (1) o por fuera (0) de cada núcleo. Una malla por fila (así, en los primeros planos, las filas que no se ven no se pintan)
  const geoN = geoNucleo(alto ? 40 : 18, NUC.RE, NUC.RI, NUC.H, NUC.RC, alto ? 3 : 2), o3 = new THREE.Object3D();
  const nuc = new THREE.Group(), hil = new THREE.Group(); nuc.name = 'nucleos'; hil.name = 'hilos'; G.add(nuc, hil);
  for (let r = 0; r < MOD.NF; r++) {
    const nr = new THREE.InstancedMesh(geoN, M.ferrita, MOD.NC);
    for (let i = 0; i < MOD.NC; i++) { o3.position.set(xN(i), yF(r), 0); o3.rotation.set(0, (i % 2 ? -1 : 1) * NUC.INC, 0); o3.updateMatrix(); nr.setMatrixAt(i, o3.matrix); }
    nr.castShadow = nr.receiveShadow = true; nr.computeBoundingSphere(); nuc.add(nr);
    const gh = geoHilosFila(r, alto, o);
    if (gh) { const mh = new THREE.Mesh(gh, M.cobre); mh.castShadow = true; mh.receiveShadow = true; hil.add(mh); }
  }
  // tapa con bisagra arriba (oculta salvo que se pida): chapa cepillada con reborde y cuatro tornillos
  const piv = new THREE.Group(), RIM = 0.0075; piv.position.set(0, MH / 2 + 0.001, MOD.ESP / 2 + RIM + 0.0011); G.add(piv);   // (1 mm más arriba: cerrada no se mete en la mesa)
  {
    const s = new THREE.Shape(), w = MW / 2 + 0.0008, h = MH + 0.0016, rr = 0.004;
    s.moveTo(-w + rr, -h); s.lineTo(w - rr, -h); s.quadraticCurveTo(w, -h, w, -h + rr); s.lineTo(w, -rr); s.quadraticCurveTo(w, 0, w - rr, 0); s.lineTo(-w + rr, 0); s.quadraticCurveTo(-w, 0, -w, -rr); s.lineTo(-w, -h + rr); s.quadraticCurveTo(-w, -h, -w + rr, -h);
    const pl = ext(s, 0.0009, 0.0004, 2, 8, 0.6); pl.translate(0, 0.0008, -0.0009); S.R.uvMundo(pl, 0.07);
    const mp = new THREE.Mesh(pl, M.aluTapa); mp.castShadow = mp.receiveShadow = true; piv.add(mp);
    const wall = (sx, sy, w2, h2, cx, cy) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, RIM), M.aluTapa); b.position.set(cx, cy, -RIM / 2 - 0.0005); b.castShadow = b.receiveShadow = true; piv.add(b); };
    wall(MW + 0.0016, 0.0012, 0, 0, 0, -MH - 0.0002); wall(0.0012, MH + 0.0012, 0, 0, -(MW / 2 + 0.0002), -MH / 2); wall(0.0012, MH + 0.0012, 0, 0, MW / 2 + 0.0002, -MH / 2);
    const cab = torno([[0.0001, 0.0009], [0.0017, 0.0009], [0.002, 0.0006], [0.002, 0], [0.0001, 0]], 24);
    for (const sx of [-1, 1]) for (const sy of [0, 1]) { const t = new THREE.Mesh(cab, M.acero); t.position.set(sx * (MW / 2 - MOD.BAR / 2), -MOD.BAR / 2 - sy * (MH - MOD.BAR), 0.0004); piv.add(t); }
    for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.03, 20), M.acero); b.rotation.z = PI / 2; b.position.set(sx * MW * 0.3, 0.0012, -0.001); b.castShadow = true; piv.add(b); }
  }
  piv.visible = false;
  const tapa = (k, vis = true) => { piv.visible = vis && k > 0; piv.rotation.x = -1.95 * (1 - cl(k)); };
  G.userData = { W: MW, H: MH, D: MOD.ESP, tapa, nucleo: (r, i) => V(xN(i), yF(r), 0), mats: M, hilos: hil, nucleos: nuc };
  return G;
}

// ================================================================== LA LUNA DEL CIELO (exportada)
// Mapa propio de la cara visible (selenográfico: la longitud 0 mira a +z, el este a +x, el norte a +y): tierras altas claras con cráteres,
// los mares oscuros en su sitio (Lluvias, Serenidad, Tranquilidad, Crisis, Fecundidad, Néctar, Nubes, Humores, Frío, el Océano de las
// Tormentas), cráteres con nombre (Tycho con sus rayos, Copérnico, Kepler, Aristarco, Platón, Clavius…). Gris neutro, sin color.
let LUNA_T = null;
function texLuna() {
  if (LUNA_T) return LUNA_T;
  const W = 2048, H = 1024, N = W * H, alb = new Float32Array(N), alt = new Float32Array(N), mar = new Float32Array(N);
  const n1 = ruido(W, H, 90, 5, 31), n2 = ruido(W, H, 14, 3, 37), n3 = ruido(W, H, 220, 3, 41);
  const latY = y => (0.5 - (y + 0.5) / H) * PI, lonX = x => ((x + 0.5) / W - 0.25) * 2 * PI;
  const xOf = lon => (lon / (2 * PI) + 0.25) * W, yOf = lat => (0.5 - lat / PI) * H;
  // recorre los píxeles a menos de «rad» (rad) de (la0, lo0) y llama f(i, d (rad), dE, dN)
  const zona = (la0, lo0, rad, f) => {
    const y0 = Math.max(0, Math.floor(yOf(la0 + rad)) - 1), y1 = Math.min(H - 1, Math.ceil(yOf(la0 - rad)) + 1), sa = Math.sin(la0), ca = Math.cos(la0);
    for (let y = y0; y <= y1; y++) {
      const la = latY(y), cl0 = Math.cos(la), sl = Math.sin(la), dl = rad / Math.max(0.05, cl0);
      const xa = Math.floor(xOf(lo0 - dl)) - 1, xb = Math.ceil(xOf(lo0 + dl)) + 1;
      for (let xx = xa; xx <= xb; xx++) {
        const x = ((xx % W) + W) % W, lo = lonX(xx), dlo = lo - lo0;
        const cd = sa * sl + ca * cl0 * Math.cos(dlo), d = Math.acos(Math.min(1, Math.max(-1, cd)));
        if (d > rad) continue;
        f(y * W + x, d, dlo * cl0, la - la0);
      }
    }
  };
  // 1) mares: cada uno, varias elipses que se funden (así tienen la forma de verdad y no son «manchas redondas»), con el borde irregular a
  // varias escalas y suave. [lat, lon, semieje E-O, semieje N-S (grados de arco), giro (grados), oscuridad]
  const n4 = ruido(W, H, 5, 2, 43);
  const MARES = [
    [33, -17, 18, 15, 0, 1.0], [24, -24, 9, 6, 0, 0.95], [40, -8, 8, 6, 0, 0.95],                                    // Lluvias (Imbrium)
    [28, 17.5, 10.5, 10, 0, 0.9], [38, 30, 7, 5, 0, 0.62],                                                          // Serenidad, lago de los Sueños
    [8.5, 31, 13, 8.5, -25, 1.05], [14, 25, 6, 5, 0, 1.0], [2, 40, 6, 5, 0, 1.0],                                   // Tranquilidad
    [17, 59, 8.5, 7.5, 0, 1.08],                                                                                    // Crisis
    [-7.8, 51.3, 8, 13, 15, 0.95], [-2, 56, 5, 6, 0, 0.9], [-15.2, 35.5, 5.5, 6, 0, 0.95],                         // Fecundidad, Néctar
    [13.3, 3.6, 4.5, 3.5, 0, 0.88], [2.4, 1.7, 4, 3, 0, 0.7], [11, -8, 4, 3, 0, 0.78],                             // Vapores, golfo del Centro, golfo de las Mareas
    [7.5, -30.9, 8, 6, 0, 0.84], [-10, -23, 5.5, 5, 0, 0.84], [-21.3, -16.6, 11, 9, 0, 0.84], [-24.4, -38.6, 6.5, 6.5, 0, 0.95],   // Islas, Conocido, Nubes, Humores
    [18, -57, 15, 25, 5, 0.95], [-2, -52, 12, 10, 0, 0.9], [38, -48, 12, 9, 0, 0.92], [5, -40, 8, 8, 0, 0.86], [27, -45, 7, 6, 0, 0.9],  // océano de las Tormentas
    [57, -20, 20, 4, 0, 0.8], [56, 15, 22, 4.5, 0, 0.8],                                                            // Frío
    [12, -38, 9, 9, 0, 0.88], [-12, -36, 7, 6, 0, 0.86], [22, 8, 5, 4, 0, 0.85], [-4, 45, 5, 6, 0, 0.92],             // lo que une los mares
    [-1.3, 87.5, 5, 5, 0, 0.7], [13.3, 86.1, 5, 4, 0, 0.6], [-38.9, 93, 8, 6, 0, 0.6], [57, 80, 4, 3, 0, 0.6],     // los del borde
    [-5.2, -68.6, 2.8, 2.8, 0, 1.12], [51.6, -9.4, 1.6, 1.6, 0, 1.1],                                               // Grimaldi, Platón (fondo oscuro)
  ];
  const osc = new Float32Array(N);
  for (const [la, lo, ae, an, gi, k] of MARES) {
    const c = Math.cos(gi * D2), s = Math.sin(gi * D2), A = ae * D2, B = an * D2;
    zona(la * D2, lo * D2, Math.max(A, B) * 1.5, (i, d, dE, dN) => {
      const u = dE * c + dN * s, v = -dE * s + dN * c, rho = Math.hypot(u / A, v / B) + (n1[i] - 0.5) * 1.25 + (n2[i] - 0.5) * 0.6 + (n4[i] - 0.5) * 0.2;
      const m = (1 - sm(rho, 0.8, 1.06)) * Math.min(1, 0.45 + Math.max(ae, an) / 11);
      if (m > mar[i]) { mar[i] = m; osc[i] = k; }
    });
  }
  // 2) tierras altas (claras, con manchas a varias escalas) y mares (gris oscuro que varía: coladas más oscuras, bordes algo más claros)
  for (let i = 0; i < N; i++) {
    const m = Math.min(1, mar[i]), k = osc[i] || 0.9;
    const alta = 0.66 + 0.3 * (n1[i] - 0.5) + 0.24 * (n2[i] - 0.5) + 0.12 * (n4[i] - 0.5);
    const baja = 0.35 - 0.12 * (k - 0.9) + 0.2 * (n1[i] - 0.5) + 0.14 * (n2[i] - 0.5) + 0.12 * (n3[i] - 0.5);
    alb[i] = lerp(alta, baja, m);
    alt[i] = -0.3 * m + 0.22 * (n1[i] - 0.5) * (1 - m);
  }
  // 3) cráteres: cuenco y borde levantado (relieve suave; con la Luna casi llena apenas se ven, salvo en el borde de la sombra); unos pocos
  // jóvenes, con el borde algo más claro
  const crater = (la, lo, r, jov = 0, suelo = 0) => {
    const R = r * D2, D = 0.7 * Math.min(1, 0.35 + r * 0.25);
    zona(la * D2, lo * D2, R * 2.6, (i, d) => {
      const p = d / R;
      if (p < 1) alt[i] += -D * (1 - p * p) * (suelo ? 0.5 : 1) + D * 0.22 * Math.exp(-(((p - 1) / 0.18) ** 2));
      else alt[i] += D * 0.22 * Math.exp(-(((p - 1) / 0.18) ** 2)) + D * 0.06 * Math.exp(-(p - 1) * 2.2);
      if (jov) alb[i] += jov * 0.12 * Math.exp(-(((p - 1) / 0.45) ** 2)) + (p < 1 ? jov * 0.06 : 0) + (p > 1 ? jov * 0.05 * Math.exp(-(p - 1) * 1.2) : 0);
      if (suelo && p < 0.92) alb[i] = lerp(alb[i], suelo, 0.6);
    });
  };
  for (let n = 0; n < 2200; n++) {
    const la = Math.asin(rnd(n * 3.17 + 0.5) * 2 - 1) / D2, lo = rnd(n * 7.91 + 0.2) * 360 - 180;
    const r = Math.min(4.5, 0.32 / Math.sqrt(Math.max(0.004, rnd(n * 1.37 + 0.9))));
    const i0 = Math.floor(yOf(la * D2)) * W + Math.floor(((xOf(lo * D2) % W) + W) % W);
    if (mar[i0] > 0.5 && rnd(n * 5.3) < 0.85) continue;
    crater(la, lo, r, rnd(n * 9.7) < 0.09 ? 0.3 + rnd(n * 2.2) * 0.5 : 0);
  }
  // con nombre: Copérnico, Tycho, Kepler, Aristarco (el punto más claro), Clavius, Langreno, Petavio, Teófilo, Ptolomeo, Proclo…
  const NOMBRADOS = [[9.6, -20.1, 1.55, 0.7], [-43.3, -11.2, 1.45, 0.75], [8.1, -38, 0.55, 0.8], [23.7, -47.4, 0.6, 1.2], [-58.4, -14.4, 3.8, 0],
    [-8.9, 61, 2.2, 0.2], [-25.1, 60.4, 2.9, 0.1], [-11.4, 26.4, 1.7, 0.2], [-9.3, -1.9, 2.5, 0], [16.1, 46.8, 0.47, 0.8], [-31, -6, 1.3, 0.15], [44, 9, 1.2, 0.15]];
  for (const [la, lo, r, j] of NOMBRADOS) crater(la, lo, r, j);
  crater(51.6, -9.4, 1.6, 0, 0.3); crater(-5.2, -68.6, 2.8, 0, 0.32);
  // 4) rayos, finos y tenues (como en las fotos de la Luna llena: se adivinan, no son una estrella)
  const rayos = (la0, lo0, n, lmin, lmax, br, sem) => {
    for (let k = 0; k < n; k++) {
      const az = rnd(sem + k * 3.3) * 2 * PI, L = lerp(lmin, lmax, rnd(sem + k * 5.1)), w = (0.18 + rnd(sem + k * 7.7) * 0.3) * D2, b = br * (0.4 + rnd(sem + k * 2.9) * 0.6);
      const p0 = V(Math.cos(la0) * Math.sin(lo0), Math.sin(la0), Math.cos(la0) * Math.cos(lo0)), north = V(0, 1, 0).sub(p0.clone().multiplyScalar(p0.y)).normalize(), east = new THREE.Vector3().crossVectors(north, p0);
      const dir = north.clone().multiplyScalar(Math.cos(az)).add(east.clone().multiplyScalar(Math.sin(az)));
      for (let s = 1.6 * D2; s < L * D2; s += 0.3 * D2) {
        const p = p0.clone().multiplyScalar(Math.cos(s)).add(dir.clone().multiplyScalar(Math.sin(s))), la = Math.asin(p.y), lo = Math.atan2(p.x, p.z), f = b * (1 - s / (L * D2)) ** 1.5 * (0.6 + 0.4 * rnd(sem + k * 11.1 + s * 40));
        zona(la, lo, w * 1.8, (i, d) => { alb[i] += f * Math.exp(-((d / w) ** 2)) * 0.5; });
      }
    }
  };
  rayos(-43.3 * D2, -11.2 * D2, 60, 10, 50, 0.1, 11); rayos(9.6 * D2, -20.1 * D2, 34, 5, 18, 0.08, 23); rayos(8.1 * D2, -38 * D2, 18, 3, 11, 0.07, 37);
  rayos(23.7 * D2, -47.4 * D2, 14, 3, 9, 0.07, 41); rayos(16.1 * D2, 46.8 * D2, 10, 3, 12, 0.06, 53);
  // 5) texturas: albedo (sRGB) y normales (este = +u, norte = +v)
  const cA = document.createElement('canvas'); cA.width = W; cA.height = H; const gA = cA.getContext('2d'), iA = gA.createImageData(W, H);
  for (let i = 0; i < N; i++) { const v = Math.pow(cl(alb[i] * 0.92), 1 / 2.2) * 255; iA.data[i * 4] = iA.data[i * 4 + 1] = iA.data[i * 4 + 2] = v; iA.data[i * 4 + 3] = 255; }
  gA.putImageData(iA, 0, 0);
  const cN = document.createElement('canvas'); cN.width = W; cN.height = H; const gN = cN.getContext('2d'), iN = gN.createImageData(W, H), dx = 2 * PI / W, dy = PI / H;
  for (let y = 0; y < H; y++) {
    const cla = Math.max(0.08, Math.cos(latY(y))), yu = Math.max(0, y - 1), yd = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const i = y * W + x, gx = (alt[y * W + (x + 1) % W] - alt[y * W + (x + W - 1) % W]) / (2 * dx * cla), gy = (alt[yu * W + x] - alt[yd * W + x]) / (2 * dy);
      const k = 0.009, nx = -gx * k, ny = -gy * k, l = Math.hypot(nx, ny, 1);
      iN.data[i * 4] = (nx / l * 0.5 + 0.5) * 255; iN.data[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; iN.data[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; iN.data[i * 4 + 3] = 255;
    }
  }
  gN.putImageData(iN, 0, 0);
  const tA = new THREE.CanvasTexture(cA); tA.colorSpace = THREE.SRGBColorSpace; tA.anisotropy = 8; tA.wrapS = THREE.RepeatWrapping;
  const tN = new THREE.CanvasTexture(cN); tN.anisotropy = 8; tN.wrapS = THREE.RepeatWrapping;
  LUNA_T = { alb: tA, nor: tN };
  return LUNA_T;
}
// lunaCielo(S, o = { seg }) → THREE.Group con la Luna (esfera de radio 1; se escala y se coloca fuera). userData:
//   sol(dirMundo)  → dirección hacia el Sol (fase; por defecto, Luna llena: la luz viene de la cámara)
//   llena()        → vuelve a Luna llena
//   brillo(k)      → intensidad (1 por defecto)
// La FOTO de la Luna llena: mosaico de reflectancia del LRO (NASA/GSFC/Arizona State University, dominio público; Wikimedia Commons,
// «File:Moon nearside LRO 5000 (reflectance).jpg», miniatura estándar de 1920 px, en gris). La baja projects/luna/preparar.py a la caché
// del kit (cache/luna/luna_llena.jpg). Se carga al importar este módulo; si no está, queda la Luna dibujada de texLuna().
const CACHE_KIT = new URL('../../../bomberados/plantillas/realismo/cache/', import.meta.url).href;
let FOTO_LUNA = null;
try {
  FOTO_LUNA = await new THREE.TextureLoader().loadAsync(CACHE_KIT + 'luna/luna_llena.jpg');
  FOTO_LUNA.colorSpace = THREE.NoColorSpace; FOTO_LUNA.anisotropy = 8; FOTO_LUNA.minFilter = THREE.LinearMipmapLinearFilter; FOTO_LUNA.generateMipmaps = true;
} catch (e) { console.error('ERROR: falta la foto de la Luna (python3 projects/luna/preparar.py)', e && e.message); FOTO_LUNA = null; }
// la foto en una esfera: proyección ortográfica de la cara visible (+z local), sin luz propia (la foto ya es la Luna llena); el contraste del
// mosaico, algo suavizado para que se parezca a una foto desde la Tierra (mares gris oscuro, no negros); sin «tone mapping» (la foto tal cual)
function lunaFoto(S, o = {}) {
  const seg = o.seg || 96;
  const U = { mFoto: { value: FOTO_LUNA }, uSol: { value: V(0, 0, 1) }, uLlena: { value: 1 }, uBrillo: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 vNo; varying vec3 vN;
      void main(){ vNo = normalize(position); vN = normalize(mat3(modelMatrix) * position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D mFoto; uniform vec3 uSol; uniform float uLlena, uBrillo; varying vec3 vNo; varying vec3 vN;
      void main(){
        vec3 n = normalize(vNo);
        float s = texture2D(mFoto, 0.5 + 0.4985 * n.xy).r;
        s = 0.2 + 0.8 * s;
        float f = mix(smoothstep(-0.03, 0.12, dot(normalize(vN), normalize(uSol))), 1.0, uLlena);
        gl_FragColor = vec4(vec3(pow(s, 2.2) * f * uBrillo), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6)), mat); m.frustumCulled = false;
  const G = new THREE.Group(); G.add(m); G.name = 'lunaCielo';
  G.userData = { mesh: m, U, foto: true, sol: d => { U.uSol.value.copy(d).normalize(); U.uLlena.value = 0; }, llena: () => { U.uLlena.value = 1; }, brillo: k => { U.uBrillo.value = k; } };
  return G;
}
export function lunaCielo(S, o = {}) {
  if (FOTO_LUNA) return lunaFoto(S, o);
  const T = texLuna(), seg = o.seg || 96;
  const U = { mAlb: { value: T.alb }, mNor: { value: T.nor }, uSol: { value: V(0, 0, 1) }, uLlena: { value: 1 }, uBrillo: { value: 1 }, uNk: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vNo; varying vec3 vW;
      void main(){ vUv = uv; vec3 n = normalize(position); vec3 e = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
        vN = normalize(mat3(modelMatrix) * n); vE = normalize(mat3(modelMatrix) * e); vNo = normalize(mat3(modelMatrix) * cross(n, e));
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D mAlb, mNor; uniform vec3 uSol; uniform float uLlena, uBrillo, uNk;
      varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vNo; varying vec3 vW;
      void main(){
        vec3 n = normalize(vN), V = normalize(cameraPosition - vW);
        vec3 L = normalize(mix(uSol, V, uLlena));
        vec3 t = texture2D(mNor, vUv).xyz * 2.0 - 1.0; t.xy *= uNk;
        vec3 N = normalize(normalize(vE) * t.x + normalize(vNo) * t.y + n * t.z);
        float mu0 = max(dot(N, L), 0.0), mu0g = max(dot(n, L), 0.0), mu = max(dot(n, V), 0.0);
        float ls = 2.0 * mu0 / (mu0 + mu + 1e-3);
        float f = mix(mu0, ls, 0.85) * smoothstep(0.0, 0.08, mu0g + 0.02);
        vec3 a = texture2D(mAlb, vUv).rgb;
        gl_FragColor = vec4(a * f * uBrillo, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6)), mat); m.frustumCulled = false;
  const G = new THREE.Group(); G.add(m); G.name = 'lunaCielo';
  G.userData = { mesh: m, U, sol: d => { U.uSol.value.copy(d).normalize(); U.uLlena.value = 0; }, llena: () => { U.uLlena.value = 1; }, brillo: k => { U.uBrillo.value = k; } };
  return G;
}

// ================================================================== MANOS (la mano de «los dedos» y la piel de «el microondas»: projects/dedos y
// projects/microondas/web/src/13_skin.js; aquí con el tono que varía, poros y pecas, los pliegues de las articulaciones, uñas y la luz que
// entra un poco en la piel). Una sola superficie suave: campo de distancias (falanges, metacarpos, nudillos, almohadillas de la palma, pulgar
// y antebrazo) → malla con «marching cubes», con su esqueleto y los pesos (cada dedo se dobla por sus tres articulaciones). Mano de mujer
// adulta: ≈ 16,5 cm de la muñeca a la punta del corazón, dedos de 15 mm de grueso; con la manga de la blusa.
const hash = x => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const HD = {
  F: [{ x: -0.29, y: 0.86, a: 5, L: [0.405, 0.245, 0.205], r: 0.077 }, { x: -0.095, y: 0.9, a: 0, L: [0.44, 0.275, 0.215], r: 0.08 },
      { x: 0.10, y: 0.87, a: -4, L: [0.415, 0.26, 0.205], r: 0.076 }, { x: 0.275, y: 0.795, a: -9, L: [0.33, 0.205, 0.19], r: 0.066 }],
  // pulgar: CMC, MCP, IP, yema (metacarpiano de 4,3 cm y falanges de 3,0 y 2,8 cm: la yema llega a la mitad de la primera falange del índice)
  T: [[-0.22, 0.13, -0.05], [-0.50, 0.47, 0.0], [-0.615, 0.755, 0.04], [-0.66, 0.96, 0.06]], TR: [0.112, 0.097, 0.088, 0.076],
};
const ESC_MANO = 0.097;                              // metros por unidad de la mano
for (const d of HD.F) { const a = d.a * D2; d.u = [-Math.sin(a), Math.cos(a)]; const P = [[d.x, d.y]]; let s = 0; for (let j = 0; j < 3; j++) { s += j < 2 ? d.L[j] : d.L[2] - d.r * 0.8; P.push([d.x + d.u[0] * s, d.y + d.u[1] * s]); } d.P = P; }
function capP(a, b, ra, rb, zs) { const izs = 1 / zs, dx = b[0] - a[0], dy = b[1] - a[1], dz = ((b[2] || 0) - (a[2] || 0)) * izs; return { ax: a[0], ay: a[1], az: a[2] || 0, dx, dy, dz, ra, rb, izs, il2: 1 / (dx * dx + dy * dy + dz * dz) }; }
function capD(x, y, z, P) { const px = x - P.ax, py = y - P.ay, pz = (z - P.az) * P.izs; let h = (px * P.dx + py * P.dy + pz * P.dz) * P.il2; h = h < 0 ? 0 : h > 1 ? 1 : h;
  const qx = px - P.dx * h, qy = py - P.dy * h, qz = pz - P.dz * h; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (P.ra + (P.rb - P.ra) * h); }
function ellD(x, y, z, E) { const a = (x - E[0]) / E[3], b = (y - E[1]) / E[4], c = (z - E[2]) / E[5]; return (Math.sqrt(a * a + b * b + c * c) - 1) * E[6]; }
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function sphD(x, y, z, K) { const a = x - K[0], b = y - K[1], c = (z - K[2]) / K[4]; return Math.sqrt(a * a + b * b + c * c) - K[3]; }
const HP = (() => {
  const meta = HD.F.map(d => capP([d.x * 0.62 - 0.01, 0.16, 0.03], [d.x - d.u[0] * 0.03, d.y - d.u[1] * 0.03, 0.035], 0.074, d.r * 1.06, 1.0));
  // falanges que adelgazan hacia la punta (la última, algo aplanada y con la yema hacia la palma)
  const fing = HD.F.map(d => [capP([...d.P[0], 0], [...d.P[1], 0], d.r, d.r * 0.91, 0.86), capP([...d.P[1], 0], [...d.P[2], 0], d.r * 0.89, d.r * 0.81, 0.86), capP([...d.P[2], 0], [...d.P[3], -d.r * 0.1], d.r * 0.8, d.r * 0.7, 0.82)]);
  const knk = HD.F.map(d => [[...d.P[1], 0.008, d.r * 0.93, 0.86], [...d.P[2], 0.006, d.r * 0.83, 0.86]]);
  const thumb = [0, 1, 2].map(j => capP(HD.T[j], HD.T[j + 1], HD.TR[j], HD.TR[j + 1], 0.86));
  const ell = [[-0.03, 0.47, -0.035, 0.34, 0.4, 0.1], [-0.24, 0.27, -0.07, 0.14, 0.2, 0.11], [0.25, 0.32, -0.05, 0.09, 0.3, 0.092]].map(e => [...e, Math.min(e[3], e[4], e[5])]);
  const arm = capP([0, 0.16, 0], [0.02, -2.2, 0], 0.25, 0.285, 0.7);
  // tendones del dorso, apenas marcados
  const ten = HD.F.map(d => capP([d.x * 0.35, 0.2, 0.075], [d.x - d.u[0] * 0.05, d.y - d.u[1] * 0.06, 0.07], 0.018, 0.022, 1));
  return { meta, fing, knk, thumb, ell, arm, ten };
})();
function sdPalm(x, y, z) { let p = capD(x, y, z, HP.meta[0]); for (let i = 1; i < 4; i++) p = smin(p, capD(x, y, z, HP.meta[i]), 0.1); for (const e of HP.ell) p = smin(p, ellD(x, y, z, e), 0.1);
  for (const t of HP.ten) p = smin(p, capD(x, y, z, t), 0.05); return smin(p, capD(x, y, z, HP.arm), 0.16); }
function sdFinger(x, y, z, i) { const F = HP.fing[i]; let f = Math.min(capD(x, y, z, F[0]), capD(x, y, z, F[1]), capD(x, y, z, F[2])); for (const K of HP.knk[i]) f = smin(f, sphD(x, y, z, K), 0.03); return f; }
function sdThumb(x, y, z) { return Math.min(capD(x, y, z, HP.thumb[0]), capD(x, y, z, HP.thumb[1]), capD(x, y, z, HP.thumb[2])); }
const WEB = capP([-0.47, 0.45, -0.01], [-0.3, 0.7, 0.0], 0.045, 0.04, 0.7);
function sdHand(x, y, z) { let d = smin(sdPalm(x, y, z), capD(x, y, z, WEB), 0.09); for (let i = 0; i < 4; i++) d = smin(d, sdFinger(x, y, z, i), 0.05); return smin(d, sdThumb(x, y, z), 0.07); }
// UV de la mano: proyección plana de toda la mano (sin repetir), para los pliegues y las pecas
const UVM = (x, y) => [(x + 0.9) / 1.6, (y + 0.8) / 2.8];
// ruido de valor 3D suave (manchas de la piel, en unidades de la mano)
function ruido3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), hh = (a, b, c) => hash(a * 157.3 + b * 311.7 + c * 74.7);
  const L2 = (a, b, k) => a + (b - a) * k;
  return L2(L2(L2(hh(xi, yi, zi), hh(xi + 1, yi, zi), u), L2(hh(xi, yi + 1, zi), hh(xi + 1, yi + 1, zi), u), v),
    L2(L2(hh(xi, yi, zi + 1), hh(xi + 1, yi, zi + 1), u), L2(hh(xi, yi + 1, zi + 1), hh(xi + 1, yi + 1, zi + 1), u), v), w);
}
// proyección (unidades de la mano) de un punto sobre el tramo j del pulgar, desde su comienzo
function prT(j, x, y, z) { const A = HD.T[j], B = HD.T[j + 1], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], ul = Math.hypot(ux, uy, uz); return ((x - A[0]) * ux + (y - A[1]) * uy + (z - A[2]) * uz) / ul; }
const MC_E = [[0, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 0], [0, 0, 1, 1], [0, 0, 0, 2], [1, 0, 0, 2], [1, 1, 0, 2], [0, 1, 0, 2]];
let HAND_GEO = null;
const HAND_Y0 = -0.75;
function handGeo() {
  if (HAND_GEO) return HAND_GEO;
  const h = 0.0085, x0 = -0.84, y0 = HAND_Y0, z0 = -0.25, nx = Math.ceil((0.52 - x0) / h) + 1, ny = Math.ceil((1.85 - y0) / h) + 1, nz = Math.ceil((0.25 - z0) / h) + 1;
  const F = new Float32Array(nx * ny * nz); let q = 0;
  for (let k = 0; k < nz; k++) { const z = z0 + k * h; for (let j = 0; j < ny; j++) { const y = y0 + j * h; for (let i = 0; i < nx; i++, q++) { const x = x0 + i * h; F[q] = -sdHand(x, y, z); } } }
  const id = (i, j, k) => i + nx * (j + ny * k), vmap = new Map(), P = [], I = [];
  const vert = (i, j, k, ax) => { const key = id(i, j, k) * 3 + ax; let v = vmap.get(key); if (v !== undefined) return v;
    const a = F[id(i, j, k)], b = F[ax === 0 ? id(i + 1, j, k) : ax === 1 ? id(i, j + 1, k) : id(i, j, k + 1)], t = a === b ? 0.5 : a / (a - b);
    v = P.length / 3; P.push(x0 + (i + (ax === 0 ? t : 0)) * h, y0 + (j + (ax === 1 ? t : 0)) * h, z0 + (k + (ax === 2 ? t : 0)) * h); vmap.set(key, v); return v; };
  const C = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let ci = 0; for (let c = 0; c < 8; c++) if (F[id(i + C[c][0], j + C[c][1], k + C[c][2])] < 0) ci |= 1 << c;
    if (ci === 0 || ci === 255) continue; const o = ci << 4;
    for (let e = 0; triTable[o + e] !== -1; e += 3) for (let m = 0; m < 3; m++) { const E = MC_E[triTable[o + e + m]]; I.push(vert(i + E[0], j + E[1], k + E[2], E[3])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const n = P.length / 3, N = new Float32Array(n * 3), COL = new Float32Array(n * 3), UV = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), e = h * 0.5;
  // tono de piel clara (sin el rosa de maniquí): base, más rojiza en nudillos y yemas, más pálida en la cara interna
  const base = new THREE.Color(0xd5b3a0), red = new THREE.Color(0xc89a8a), pale = new THREE.Color(0xe0c6b6), cc = new THREE.Color();
  const ssm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let v = 0; v < n; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const gx = sdHand(x + e, y, z) - sdHand(x - e, y, z), gy = sdHand(x, y + e, z) - sdHand(x, y - e, z), gz = sdHand(x, y, z + e) - sdHand(x, y, z - e), gl = Math.hypot(gx, gy, gz) || 1;
    N[v * 3] = gx / gl; N[v * 3 + 1] = gy / gl; N[v * 3 + 2] = gz / gl;
    { const [u, w] = UVM(x + z * 0.15, y); UV[v * 2] = u; UV[v * 2 + 1] = w; }
    let best = sdPalm(x, y, z), part = -1; for (let i = 0; i < 4; i++) { const d = sdFinger(x, y, z, i); if (d < best) { best = d; part = i; } } { const d = sdThumb(x, y, z); if (d < best) { best = d; part = 4; } }
    let w = [1, 0, 0, 0], b = [0, 0, 0, 0]; cc.copy(base);
    if (part >= 0 && part < 4) { const d = HD.F[part], s = (x - d.x) * d.u[0] + (y - d.y) * d.u[1];
      const w0 = ssm(-0.05, 0.06, s), w1 = ssm(d.L[0] - 0.035, d.L[0] + 0.035, s), w2 = ssm(d.L[0] + d.L[1] - 0.03, d.L[0] + d.L[1] + 0.03, s);
      const bi = 1 + part * 3; b = [0, bi, bi + 1, bi + 2]; w = [1 - w0, w0 * (1 - w1), w0 * w1 * (1 - w2), w0 * w1 * w2];
      const kn = Math.max(Math.exp(-(((s - d.L[0]) / 0.035) ** 2)), Math.exp(-(((s - d.L[0] - d.L[1]) / 0.03) ** 2)) * 0.8, Math.exp(-((s / 0.045) ** 2)) * 0.6) * ssm(0.035, 0.075, z);
      const tip = ssm(d.L[0] + d.L[1] + d.L[2] * 0.45, d.L[0] + d.L[1] + d.L[2], s);
      cc.lerp(red, cl(kn * 0.45 + tip * 0.4));
    } else if (part === 4) { const s0 = prT(0, x, y, z), s1 = prT(1, x, y, z), s2 = prT(2, x, y, z);
      const w0 = ssm(-0.02, 0.14, s0), w1 = ssm(-0.04, 0.05, s1), w2 = ssm(-0.03, 0.03, s2); b = [0, 13, 14, 15]; w = [1 - w0, w0 * (1 - w1), w0 * w1 * (1 - w2), w0 * w1 * w2];
      cc.lerp(red, ssm(0.05, 0.2, s2) * 0.35);
    } else { cc.lerp(pale, ssm(-0.1, 0.12, -z) * 0.35 * ssm(0.1, 0.6, y));
      const wt = 0.6 * (1 - ssm(0.0, 0.13, capD(x, y, z, HP.thumb[0]))) * ssm(0.02, 0.16, prT(0, x, y, z)); if (wt > 0) { b = [0, 13, 0, 0]; w = [1 - wt, wt, 0, 0]; } }
    // manchas suaves (dos escalas) y alguna peca: la piel de verdad no es de un color liso
    const mn = (ruido3(x * 5 + 3, y * 5, z * 5) - 0.5) * 0.09 + (ruido3(x * 17, y * 17 + 5, z * 17) - 0.5) * 0.045;
    COL[v * 3] = cc.r * (1 + mn * 0.8); COL[v * 3 + 1] = cc.g * (1 + mn); COL[v * 3 + 2] = cc.b * (1 + mn * 1.15);
    for (let m = 0; m < 4; m++) { SI[v * 4 + m] = b[m]; SW[v * 4 + m] = w[m]; }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(COL, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  HAND_GEO = g; return g;
}
// la luz que entra un poco en la piel: el difuso «envuelve» la sombra (más el rojo que el azul), como la dispersión bajo la piel
function conPielSSS(m) {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
      `float wNL = dot( geometryNormal, directLight.direction );
	vec3 wrapD = vec3( saturate( ( wNL + 0.22 ) / 1.22 ), saturate( ( wNL + 0.14 ) / 1.14 ), saturate( ( wNL + 0.11 ) / 1.11 ) );
	reflectedLight.directDiffuse += wrapD * directLight.color * BRDF_Lambert( material.diffuseColor );`));
  };
  m.customProgramCacheKey = () => 'pielSSS';
  return m;
}
let SKM = null;
function matsMano() {
  if (SKM) return SKM;
  // pliegues (blanco sobre negro) en la proyección de la mano: los de cada articulación de los dedos (palma y dorso) y las arrugas del
  // nudillo del medio; del pulgar, igual
  const N = 1024, pl = document.createElement('canvas'); pl.width = pl.height = N; const g = pl.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.strokeStyle = '#fff'; g.lineCap = 'round';
  const px = (x, y) => { const [u, v] = UVM(x, y); return [u * N, (1 - v) * N]; };
  const linea = (pts, wpx, a) => { g.globalAlpha = a; g.lineWidth = wpx; g.beginPath(); pts.forEach((p, i) => { const [X, Y] = px(...p); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); };
  for (const d of HD.F) {
    const n = [d.u[1], -d.u[0]], at = (s, o, k) => [d.x + d.u[0] * s + n[0] * d.r * o, d.y + d.u[1] * s + n[1] * d.r * o + k];
    for (const [s, nl, a] of [[0.012, 2, 0.4], [d.L[0], 3, 0.55], [d.L[0] + d.L[1], 2, 0.45]]) for (let l = 0; l < nl; l++) {
      const o = (l - (nl - 1) / 2) * 0.016; linea([at(s + o, -0.85, 0), at(s + o, -0.3, 0.004), at(s + o, 0.3, 0.004), at(s + o, 0.85, 0)], 2.2, a);
    }
    for (let l = 0; l < 4; l++) { const s = d.L[0] - 0.035 + l * 0.022, k = 0.006 * (1 - Math.abs(l - 1.5) / 1.5); linea([at(s, -0.55, -k), at(s, 0, k), at(s, 0.55, -k)], 1.6, 0.35); }
  }
  { const A = HD.T[2], B = HD.T[3], ux = B[0] - A[0], uy = B[1] - A[1], ul = Math.hypot(ux, uy), nx = -uy / ul, ny = ux / ul, r = HD.TR[2];
    for (const o of [-0.012, 0.012]) linea([[A[0] - nx * r * 0.85 + ux / ul * o, A[1] - ny * r * 0.85 + uy / ul * o], [A[0] + nx * r * 0.85 + ux / ul * o, A[1] + ny * r * 0.85 + uy / ul * o]], 2.2, 0.5); }
  for (let i = 0; i < 30; i++) { const x0 = -0.3 + hash(i * 3.3) * 0.6, y0 = 0.2 + hash(i * 5.7) * 0.55, a = hash(i * 7.1) * PI; linea([[x0, y0], [x0 + Math.cos(a) * 0.05, y0 + Math.sin(a) * 0.05]], 1.4, 0.22); }
  const id = g.getImageData(0, 0, N, N).data, hp = new Float32Array(N * N); for (let i = 0; i < N * N; i++) hp[i] = id[i * 4] / 255;
  const hb = blur(hp, N, N, 2, false);
  // color: blanco con poros, pecas muy suaves y los pliegues algo más oscuros y rojizos
  const map = canvasTex(N, N, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = hash(i * 1.3) * w, y = hash(i * 2.7) * h, r = 0.8 + hash(i * 4.1) * 3.2; c.fillStyle = hash(i * 7.7) > 0.5 ? 'rgba(140,82,60,0.05)' : 'rgba(255,236,222,0.07)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (let i = 0; i < 260; i++) { const x = hash(i * 5.9) * w, y = hash(i * 8.3) * h, r = 1 + hash(i * 2.1) * 2.2; c.fillStyle = 'rgba(150,90,62,0.10)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (let i = 0; i < 16000; i++) { c.fillStyle = 'rgba(105,55,40,0.08)'; c.fillRect(hash(i * 9.1) * w, hash(i * 3.9) * h, 1, 1); }
    const im = c.getImageData(0, 0, w, h);
    for (let i = 0; i < w * h; i++) { const k = hb[i]; im.data[i * 4] *= 1 - 0.14 * k; im.data[i * 4 + 1] *= 1 - 0.22 * k; im.data[i * 4 + 2] *= 1 - 0.24 * k; }
    c.putImageData(im, 0, 0);
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  // relieve: poros finos y los pliegues hundidos
  const hgt = new Float32Array(N * N), poro = ruido(256, 256, 3, 3, 11);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hgt[y * N + x] = poro[((y * 5) % 256) * 256 + ((x * 5) % 256)] * 0.06 - hb[y * N + x] * 0.25;
  const nm = normalMap(hgt, N, N, 2.6, false); nm.wrapS = nm.wrapT = THREE.ClampToEdgeWrapping;
  const nail = canvasTex(64, 128, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#e4c1b4'); gr.addColorStop(0.12, '#f0dcd2'); gr.addColorStop(0.22, '#dfaa9b'); gr.addColorStop(0.82, '#e1ac9d'); gr.addColorStop(0.9, '#efdcd3'); gr.addColorStop(1, '#f6ebe5'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  SKM = {
    piel: conPielSSS(new THREE.MeshPhysicalMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(0.75, 0.75), vertexColors: true, roughness: 0.55, sheen: 0.3, sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xf1d2c2), clearcoat: 0.07, clearcoatRoughness: 0.45, emissive: 0x1a0c08, emissiveIntensity: 0.04 })),
    brazo: conPielSSS(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, sheen: 0.3, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xf1d2c2), emissive: 0x1a0c08, emissiveIntensity: 0.04 })),
    una: new THREE.MeshPhysicalMaterial({ map: nail, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
  };
  return SKM;
}
// uña: placa que sigue la piel del dorso de la última falange (la sección del dedo es una elipse: semiancho rad, semialto zs·rad) desde
// el 40 % de la falange hasta la punta, donde el borde libre sigue recto y asoma un poco por encima de la yema
// (ye: largo del tramo recto de la falange; rad0/rad1: radios al principio y al final; dz: bajada del eje al final; y0/y1: dónde empieza y acaba)
function geoUna(ye, rad0, rad1, dz, zs, y0, y1) {
  const ny = 7, na = 10, a0 = 0.85, P = [], UV = [], I = [];
  for (let j = 0; j <= ny; j++) {
    const t = j / ny, y = lerp(y0, y1, t), k = cl(y / ye), rad = lerp(rad0, rad1, k), az = dz * k;
    for (let i = 0; i <= na; i++) { const a = -a0 + (i / na) * 2 * a0; P.push(Math.sin(a) * rad * 1.02, y, az + Math.cos(a) * zs * rad + 0.0032 + (t > 0.8 ? (t - 0.8) * 0.006 : 0)); UV.push(i / na, t); }
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// manga de blusa de los sesenta (algodón blanco roto) con el puño abotonado y pliegues
let MANGA = null;
function geoManga() {
  if (MANGA) return MANGA;
  const L = 4.2, n = 48, m = 60, P = [], UV = [], I = [];
  for (let j = 0; j <= m; j++) {
    const t = j / m, y = -0.1 - t * L, puno = t < 0.07, rr = puno ? 0.335 : 0.375 + 0.05 * sm(t, 0.07, 0.4);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI, fold = puno ? 0.004 * Math.sin(a * 9) : 0.035 * Math.sin(a * 3 + y * 7.0 + Math.sin(y * 3.1) * 2) * sm(t, 0.08, 0.2) + 0.02 * Math.sin(a * 5 - y * 11) + 0.012 * Math.sin(a * 11 + y * 5);
      const r = rr + fold;
      P.push(Math.cos(a) * r, y, Math.sin(a) * r * 0.8); UV.push(i / n, t);
    }
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  MANGA = g; return g;
}
// mano derecha (o izquierda con izq) con su esqueleto, uñas, antebrazo y manga
function manoReal(S, izq = false, matManga) {
  const M = matsMano(), g = new THREE.Group(), geo = handGeo();
  const root = new THREE.Bone(), bones = [root], fingers = [];
  for (const d of HD.F) { const b0 = new THREE.Bone(), b1 = new THREE.Bone(), b2 = new THREE.Bone(); b0.position.set(d.x, d.y, 0); b0.rotation.z = d.a * D2; b1.position.y = d.L[0]; b2.position.y = d.L[1];
    root.add(b0); b0.add(b1); b1.add(b2); bones.push(b0, b1, b2); fingers.push({ bones: [b0, b1, b2], L: d.L, r: d.r, d }); }
  // pulgar: t0 en la articulación de la base (CMC: separa el pulgar de la palma y lo pone enfrente), t1 en el MCP y t2 en el IP; su «dorso»
  // mira hacia fuera y un poco atrás
  const tq = (A, B) => { const y = V(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), z = V(-0.7, 0, 0.72).normalize(); const x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const T = HD.T, qs = [tq(T[0], T[1]), tq(T[1], T[2]), tq(T[2], T[3])], tb = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()];
  tb[0].position.set(...T[0]); tb[0].quaternion.copy(qs[0]); root.add(tb[0]);
  for (let j = 1; j < 3; j++) { const qi = qs[j - 1].clone().invert(); tb[j].position.copy(V(...T[j]).sub(V(...T[j - 1])).applyQuaternion(qi)); tb[j].quaternion.copy(qi.multiply(qs[j])); tb[j - 1].add(tb[j]); }
  tb.forEach(b => { b.userData.q0 = b.quaternion.clone(); }); bones.push(...tb); const t2 = tb[2];
  const mesh = new THREE.SkinnedMesh(geo, M.piel); mesh.add(root); g.add(mesh);
  g.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  // antebrazo (sigue al corte del campo) y manga
  { const ya = HAND_Y0, x0 = 0.02 * (0.16 - ya) / 2.36, r0 = 0.25 + 0.035 * (0.16 - ya) / 2.36;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0 + 0.03, 2.4, 48, 1, true), M.brazo); arm.scale.z = 0.7; arm.position.set(x0, ya - 1.2, 0); arm.receiveShadow = true; g.add(arm);
    const c = arm.geometry.attributes.position.count, col = new Float32Array(c * 3), cc = new THREE.Color(0xd5b3a0); for (let i = 0; i < c; i++) { col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; } arm.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mg = new THREE.Mesh(geoManga(), matManga); mg.position.x = 0.01; mg.castShadow = true; mg.receiveShadow = true; g.add(mg); }
  // uñas
  fingers.forEach(F => { const r = F.r, ye = F.L[2] - 0.8 * r, nm = new THREE.Mesh(geoUna(ye, 0.8 * r, 0.7 * r, -0.1 * r, 0.82, F.L[2] * 0.4, ye + 0.62 * r), M.una); nm.castShadow = true; F.bones[2].add(nm); F.nail = nm; });
  { const A = HD.T[2], B = HD.T[3], ye = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), nm = new THREE.Mesh(geoUna(ye, HD.TR[2], HD.TR[3], 0, 0.9, ye * 0.38, ye + HD.TR[3] * 0.55), M.una); t2.add(nm); }
  g.userData = { fingers, thumb: { bones: tb }, mesh, izq };
  return g;
}
// pose: flexión de cada dedo por el nudillo ([pulgar, índice, corazón, anular, meñique], rad) y separación (rad)
// (cada dedo: un número —flexión del nudillo; las otras dos articulaciones lo siguen— o [MCP, PIP, DIP]; el pulgar: un número —solo se
// dobla— o { abd: lo separa de la palma hacia delante, add: hacia el índice / hacia fuera, rot: lo gira sobre su eje, f1, f2: flexión del MCP y del IP })
function posaMano(h, ang, sep = []) {
  h.userData.fingers.forEach((f, i) => { const a = ang[i + 1] || 0, A = Array.isArray(a) ? a : [a, a * 0.8, a * 0.55];
    f.bones[0].rotation.x = -A[0]; f.bones[1].rotation.x = -A[1]; f.bones[2].rotation.x = -A[2]; f.bones[0].rotation.z = f.d.a * D2 + (sep[i + 1] || 0); });
  const [t0, t1, t2] = h.userData.thumb.bones, a = ang[0] || 0, P = typeof a === 'object' ? a : { abd: 0, add: sep[0] || 0, rot: 0, f1: a * 0.7, f2: a * 0.6 };
  t0.quaternion.copy(t0.userData.q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(P.abd || 0), P.rot || 0, P.add || 0, 'YXZ')));
  t1.quaternion.copy(t1.userData.q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(P.f1 || 0), 0, 0)));
  t2.quaternion.copy(t2.userData.q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(P.f2 || 0), 0, 0)));
  h.updateMatrixWorld(true);
}
// coloca la mano (en el espacio de su padre): dedos hacia F, dorso hacia B, y el punto de referencia ref(h) (mundo) en el sitio p
function colocaMano(h, p, F, B, ref) {
  const Y = F.clone().normalize(), Z = B.clone().sub(Y.clone().multiplyScalar(B.dot(Y))).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
  h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); h.position.set(0, 0, 0); h.updateWorldMatrix(true, true);
  const r = ref(h), par = h.parent; if (par) par.worldToLocal(r);
  h.position.copy(p).sub(r); h.updateMatrixWorld(true);
}
// yemas (mundo) del índice y del pulgar
const TL2 = Math.hypot(HD.T[3][0] - HD.T[2][0], HD.T[3][1] - HD.T[2][1], HD.T[3][2] - HD.T[2][2]);
const yemaIndice = h => { const f = h.userData.fingers[0]; return f.bones[2].localToWorld(V(0, f.L[2] * 0.6, -f.r * 0.62)); };
const yemaPulgar = h => h.userData.thumb.bones[2].localToWorld(V(0, TL2 * 0.85, -HD.TR[3] * 0.85));
// la membrana entre el pulgar y el índice, por el lado del índice (donde descansa la aguja, como un lápiz)
const membrana = h => { const f = h.userData.fingers[0]; return f.bones[0].localToWorld(V(-f.r * 1.05, 0.06, f.r * 0.2)); };
const pinza = h => yemaIndice(h).add(yemaPulgar(h)).multiplyScalar(0.5);
// coloca la mano que sujeta la aguja: la pinza (entre las yemas del índice y del pulgar) en p, la aguja (hacia atrás: nh, en el espacio de
// la mano) a lo largo de dir y el dorso girado «roll» (rad) alrededor de la aguja desde «arriba». (El padre de la mano no está girado.)
function colocaAguja(h, p, dir, nh, roll = 0) {
  h.position.set(0, 0, 0); h.quaternion.identity(); h.updateWorldMatrix(true, true);
  const a = pinza(h), e1 = V(...nh).normalize(), e2 = V(0, 0, 1).sub(e1.clone().multiplyScalar(e1.z)).normalize(), e3 = new THREE.Vector3().crossVectors(e1, e2);
  const f1 = dir.clone().normalize(), up = V(0, 1, 0).sub(f1.clone().multiplyScalar(f1.y)).normalize().applyAxisAngle(f1, roll), f3 = new THREE.Vector3().crossVectors(f1, up);
  const R = new THREE.Matrix4().makeBasis(f1, up, f3).multiply(new THREE.Matrix4().makeBasis(e1, e2, e3).transpose());
  h.quaternion.setFromRotationMatrix(R); h.position.copy(p).sub(a.applyMatrix4(R)); h.updateMatrixWorld(true);
}

// ================================================================== EL TALLER
// mesa: tablero a YB; pared con la ventana en z = ZP; el módulo de pie en su soporte con el frente hacia +z (hacia la tejedora). La ventana,
// alta y de tres hojas (ningún larguero pasa por delante de la Luna en los encuadres)
const YB = 0.74, ZP = -0.62, VEN = { x0: -0.72, x1: 0.72, y0: 0.93, y1: 2.62, nx: 3, ny: 2 };
const POS_MOD = V(0, YB + 0.032 + MH / 2, -0.17);
const FILA_H = 7;                                    // fila de arriba: la que se está tejiendo
const X_PUESTOS = [-0.62, 0.62];                     // los otros dos puestos de la mesa (solo en los planos generales)
let G, GT, GA, GL, GW, MODT, AGUJA, HILO_P, HILO_B, MANO_D, MANO_I, ESPEJO, LUNA_V, LUCES = {}, CIELO_U, ANI = {};
// palo (cilindro) de a a b
function palo(a, b, r, m) { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); c.castShadow = true; return c; }
let MATS_SALA = null;
function matsSala() {
  if (MATS_SALA) return MATS_SALA;
  const T = texturas();
  MATS_SALA = {
    mart: new THREE.MeshStandardMaterial({ color: 0x5d6862, roughness: 0.45, metalness: 0.5, normalMap: T.marN, normalScale: new THREE.Vector2(0.4, 0.4) }),
    aluS: new THREE.MeshStandardMaterial({ color: 0xc2c5c8, metalness: 1, roughness: 0.35 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5 }),
    pl: new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.4 }),
    cob: new THREE.MeshPhysicalMaterial({ color: 0xd98a5c, metalness: 1, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, normalMap: T.bobN, normalScale: new THREE.Vector2(0.6, 0.6) }),
    esm: new THREE.MeshStandardMaterial({ color: 0x33453b, roughness: 0.35, metalness: 0.2 }),
    esmD: new THREE.MeshStandardMaterial({ color: 0x33453b, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide }),
    bombilla: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.93, 0.84).multiplyScalar(2.2) }),
    madera: new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.6 }),
  };
  return MATS_SALA;
}
// un puesto de trabajo en x: soporte del módulo (base de fundición martelé, dos columnas de aluminio con sus pomos), flexo de los sesenta
// y bobina de hilo de cobre. Devuelve dónde está la bombilla del flexo y a dónde apunta
function puesto(g, x) {
  const M = matsSala(), z = POS_MOD.z;
  const base = new THREE.Mesh(ext((() => { const s = new THREE.Shape(), a = MW / 2 + 0.035, b = 0.055; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b); return s; })(), 0.016, 0.003, 3, 4, 0.6), M.mart);
  base.rotation.x = -PI / 2; base.position.set(x, YB + 0.003, z); base.castShadow = base.receiveShadow = true; g.add(base);
  for (const sx of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.018, MH * 0.75, 0.026), M.aluS); c.position.set(x + sx * (MW / 2 + 0.009), YB + 0.022 + MH * 0.375, z); c.castShadow = c.receiveShadow = true; g.add(c);
    const po = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 24), M.negro); po.rotation.z = PI / 2; po.position.set(x + sx * (MW / 2 + 0.024), YB + 0.022 + MH * 0.55, z); po.castShadow = true; g.add(po);
  }
  const ran = new THREE.Mesh(new THREE.BoxGeometry(MW + 0.01, 0.012, 0.03), M.aluS); ran.position.set(x, YB + 0.025, z); ran.castShadow = ran.receiveShadow = true; g.add(ran);
  // bobina
  const bob = new THREE.Group(); bob.position.set(x + 0.17, YB, 0.0); g.add(bob);
  for (const y of [0.002, 0.05]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 40), M.pl); f.position.y = y; f.castShadow = f.receiveShadow = true; bob.add(f); }
  const wnd = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.044, 48, 1, true), M.cob); wnd.position.y = 0.026; wnd.castShadow = true; bob.add(wnd);
  // flexo: base, dos brazos y la pantalla cónica esmaltada con su bombilla, delante y a la izquierda del módulo, apuntando a la fila de arriba
  const b0 = V(x - 0.3, YB, 0.04), codo = V(x - 0.27, YB + 0.33, -0.02), cab = V(x - 0.13, YB + 0.43, 0.1), obj = V(x + 0.005, POS_MOD.y + 0.03, z);
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 40), M.esm); fb.position.copy(b0).add(V(0, 0.0125, 0)); fb.castShadow = true; g.add(fb);
  g.add(palo(b0.clone().add(V(0, 0.02, 0)), codo, 0.006, M.aluS), palo(codo, cab.clone().add(cab.clone().sub(obj).normalize().multiplyScalar(0.07)), 0.005, M.aluS));
  const pan = new THREE.Group(); pan.position.copy(cab); pan.lookAt(obj); g.add(pan);
  const cono = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.068, 0.11, 40, 1, true), M.esmD); cono.rotation.x = -PI / 2; cono.position.z = -0.02; cono.castShadow = true; pan.add(cono);
  const bom = new THREE.Mesh(new THREE.SphereGeometry(0.018, 20, 12), M.bombilla); bom.position.z = 0.0; pan.add(bom);
  return { luz: cab.clone().add(obj.clone().sub(cab).normalize().multiplyScalar(0.03)), obj };
}
function salaTaller(S) {
  const T = texturas(), R = S.R, g = new THREE.Group();
  // pared pintada (yeso) con el hueco de la ventana; alféizar
  const pared = R.pbr('hormigon', { sinColor: true, color: 0x6f766a, rough: 0.92, normal: 0.25, rep: [3, 3] });
  const caja = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; R.uvMundo(b.geometry, 0.8); g.add(b); return b; };
  const ZW = ZP - 0.1;
  caja(VEN.x0 + 2.6, 3.2, 0.2, pared, (VEN.x0 - 2.6) / 2, 1.6, ZW); caja(2.6 - VEN.x1, 3.2, 0.2, pared, (VEN.x1 + 2.6) / 2, 1.6, ZW);
  caja(VEN.x1 - VEN.x0, VEN.y0, 0.2, pared, 0, VEN.y0 / 2, ZW); caja(VEN.x1 - VEN.x0, 3.2 - VEN.y1, 0.2, pared, 0, (VEN.y1 + 3.2) / 2, ZW);
  const alf = new THREE.MeshStandardMaterial({ color: 0x8c9286, roughness: 0.7 });
  caja(VEN.x1 - VEN.x0 + 0.06, 0.03, 0.26, alf, 0, VEN.y0 - 0.015, ZW + 0.03);
  // ventana de acero (perfiles en T pintados) con vidrios que solo suman reflejos
  const acero = new THREE.MeshStandardMaterial({ color: 0x3d4541, roughness: 0.5, metalness: 0.35 });
  const zv = ZW - 0.02, w = VEN.x1 - VEN.x0, h = VEN.y1 - VEN.y0;
  for (let i = 0; i <= VEN.nx; i++) { const x = VEN.x0 + (i / VEN.nx) * w, ww = i === 0 || i === VEN.nx ? 0.05 : 0.026; caja(ww, h, 0.045, acero, x, (VEN.y0 + VEN.y1) / 2, zv); }
  for (let j = 0; j <= VEN.ny; j++) { const y = VEN.y0 + (j / VEN.ny) * h, hh = j === 0 || j === VEN.ny ? 0.05 : 0.026; caja(w, hh, 0.045, acero, 0, y, zv); }
  const vid = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.6 });
  const pv = new THREE.Mesh(new THREE.PlaneGeometry(w, h), vid); pv.position.set(0, (VEN.y0 + VEN.y1) / 2, zv - 0.005); pv.renderOrder = 2; g.add(pv);
  // mesa: tablero laminado con canto de aluminio y patas de tubo
  const lam = new THREE.MeshStandardMaterial({ map: T.mesaC, roughnessMap: T.mesaR, roughness: 1, metalness: 0 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 0.82), lam); top.position.set(0, YB - 0.015, -0.2); top.receiveShadow = true; top.castShadow = true; g.add(top);
  { const uv = top.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 0.82); }
  const canto = new THREE.MeshStandardMaterial({ color: 0xb9bcbe, metalness: 1, roughness: 0.32 });
  caja(2.2, 0.032, 0.006, canto, 0, YB - 0.015, 0.213);
  const pata = new THREE.MeshStandardMaterial({ color: 0x4a524d, roughness: 0.55, metalness: 0.4 });
  for (const x of [-1.05, 1.05]) for (const z of [-0.56, 0.16]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, YB - 0.03, 16), pata); p.position.set(x, (YB - 0.03) / 2, z); g.add(p); }
  // suelo de terrazo oscuro
  const suelo = R.pbr('hormigon', { sinColor: true, color: 0x3e413e, rough: 0.6, rep: [4, 4] });
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), suelo); sl.rotation.x = -PI / 2; sl.position.set(0, 0, 1.0); sl.receiveShadow = true; g.add(sl);
  // el puesto de la tejedora (el del módulo de los primeros planos)
  ANI.flexo = puesto(g, POS_MOD.x);
  return g;
}
// los otros dos puestos (con su módulo a medio tejer y la luz de su flexo) y las tres tejedoras sentadas, de espaldas: solo en los planos
// generales del taller
async function tejedoras(S) {
  const g = new THREE.Group(); g.visible = false; g.name = 'tejedoras';
  for (const x of X_PUESTOS) {
    const f = puesto(g, x);
    const m = moduloCuerdas(S, 'bajo', { abierto: true, hilos: [32, 32, 32, 32, 26, 10, 0, 0] }); m.position.set(x, POS_MOD.y, POS_MOD.z); g.add(m);
    const l = new THREE.SpotLight(0xffeedd, 3.0, 0, 0.55, 0.75, 2); l.position.copy(f.luz); l.target.position.copy(f.obj); g.add(l, l.target);
  }
  const M = matsSala();
  try { await S.R.cargarCuerpos(['mujer']); } catch (e) { console.error('ERROR cuerpos', e); return g; }
  const L = [{ x: 0, seed: 5, arriba: 0x2f4a66, abajo: 0x2a2f3a, pelo: 0x1c140e, largo: false }, { x: -0.62, seed: 8, arriba: 0x9fb3c4, abajo: 0x3a3a3c, pelo: 0x15110d, largo: true },
    { x: 0.62, seed: 11, arriba: 0x5a2c33, abajo: 0x1e2433, pelo: 0x231912, largo: false }];
  ANI.mujeres = [];
  for (const d of L) {
    try {
      const P = S.R.curioso({ cuerpo: 'mujer', seed: d.seed, manga: 'larga', abrigo: false, movil: false, arriba: d.arriba, abajo: d.abajo, pelo: d.pelo, pelo_largo: d.largo, piel: 0xd6ab8e, zapatos: 0x1c1c1c });
      sentada(P, d.x); P.G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.material = [].concat(o.material).map(m => { const c = m.clone(); if (c.color) c.color.multiplyScalar(0.55); if ('sheen' in c) c.sheen = 0; return c; }); if (o.material.length === 1) o.material = o.material[0]; } }); g.add(P.G); ANI.mujeres.push(P);
      // taburete
      const tb = new THREE.Group(); tb.position.set(d.x, 0, 0.4); g.add(tb);
      const as = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 32), M.madera); as.position.y = 0.455; as.castShadow = as.receiveShadow = true; tb.add(as);
      for (let k = 0; k < 3; k++) { const a = k * 2.094; tb.add(palo(V(Math.cos(a) * 0.12, 0.44, Math.sin(a) * 0.12), V(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17), 0.012, M.aluS)); }
    } catch (e) { console.error('ERROR tejedora', e); }
  }
  return g;
}
// sentada en el taburete delante del módulo de su puesto, de cara a la ventana (−z), con las manos en la fila de arriba
function sentada(P, xs) {
  const zS = 0.4, manos = V(0, POS_MOD.y + yF(FILA_H) - 0.015, zS - POS_MOD.z - 0.055);   // (espacio del cuerpo: z = hacia donde mira)
  P.posar('sujetar', { manos, ancho: 0.15 });
  P.apuntar(['upperleg01.L', 'upperleg02.L'], V(0.13, -0.1, 1).normalize()); P.apuntar(['upperleg01.R', 'upperleg02.R'], V(-0.13, -0.1, 1).normalize());
  P.apuntar(['lowerleg01.L', 'lowerleg02.L'], V(0.03, -1, -0.08).normalize()); P.apuntar(['lowerleg01.R', 'lowerleg02.R'], V(-0.03, -1, -0.08).normalize());
  P.apuntar(['foot.L'], V(0.08, -0.25, 1).normalize()); P.apuntar(['foot.R'], V(-0.08, -0.25, 1).normalize());
  P.girar('spine05', 0.2, 0, 0); P.girar('neck01', 0.22, 0, 0); P.girar('head', 0.18, 0, 0);
  P.apoyar(0); P.sujetar(manos, 0.15); P.puño('L', 0.45); P.puño('R', 0.5);
  P.G.position.set(xs, 0, zS); P.G.rotation.y = PI;
}
// cielo de noche (degradado) + silueta de tejados lejos + la Luna
function cieloTaller(S) {
  const g = new THREE.Group();
  CIELO_U = { arriba: { value: new THREE.Color(0.0016, 0.0022, 0.0042) }, horiz: { value: new THREE.Color(0.011, 0.015, 0.025) }, k: { value: 1 } };
  const sk = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: CIELO_U,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 arriba, horiz; uniform float k; varying vec3 vP; void main(){ float e = smoothstep(-0.05, 0.55, vP.y); gl_FragColor = vec4(mix(horiz, arriba, e) * k, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  sk.renderOrder = -2; sk.frustumCulled = false; g.add(sk);
  // tejados y chimeneas de la fábrica de enfrente (silueta casi negra, algunas ventanas encendidas)
  const sil = new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.95 }), lit = new THREE.MeshBasicMaterial({ color: 0x8a6a40 });
  const bx = (w, h, d, x, y, z, m = sil) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  // (el taller está en un tercer piso: los tejados de enfrente quedan a la altura del horizonte)
  const Y0 = -12;
  for (let i = 0; i < 11; i++) {
    const x = -34 + i * 6.4 + rnd(i) * 2, h = 9 + rnd(i * 3.3) * 5, w = 5 + rnd(i * 2) * 3, z = -52 - rnd(i * 5) * 8; bx(w, h, 5, x, Y0 + h / 2, z);
    for (let k = 0; k < 2; k++) if (rnd(i * 9.1 + k) < 0.6) bx(0.6, 0.45, 0.05, x + (rnd(i * 3.7 + k) - 0.5) * (w - 1), Y0 + h - 1.5 - rnd(i * 5.3 + k) * 4, z + 2.53, lit);
  }
  bx(1.1, 22, 1.1, 9, Y0 + 11, -60); bx(1.4, 19, 1.4, -15, Y0 + 9.5, -63);
  { const dep = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 24), sil); dep.position.set(-4, Y0 + 17, -58); g.add(dep); for (const sx of [-1, 1]) bx(0.25, 5, 0.25, -4 + sx * 1.6, Y0 + 13, -58); }
  LUNA_V = lunaCielo(S, { seg: 112 }); g.add(LUNA_V);
  return g;
}
// ================================================================== LAS YEMAS DEL MACRO (gancho y final)
// En los macro solo se ven las puntas de dos dedos (índice arriba, pulgar abajo) que pellizcan la aguja; el resto de la mano queda fuera del
// cuadro, a la derecha. Cada yema es una superficie a medida (no la mano entera): sección de superelipse que cambia a lo largo del dedo (la
// yema abombada abajo, el dorso plano donde va la uña, el nudillo), doblada en la articulación, con su uña (placa brillante con la lúnula y
// el borde libre blanco, metida un poco en la piel entre los pliegues) y una textura fina: arrugas del nudillo, pliegues de la articulación,
// la huella dactilar en la yema y los poros. Medidas de mano de mujer adulta (mm): índice 14 de ancho y 11 de grueso; pulgar 17 y 13.
// Ejes de cada yema: la punta en el origen, el dedo hacia +x, el dorso (la uña) hacia +y.
const YM = {
  indice: { L1: 22, L: 52, a: [6.4, 6.9, 7.3, 7.9, 7.7], bt: [4.0, 4.6, 5.0, 6.0, 5.6], bb: [5.6, 5.2, 4.5, 5.6, 5.3], s: [6, 14, 21, 26, 40], Rc: 6.2, beta: 0.32,
    una: { s0: -0.9, s1: 12.5, th: 0.9 }, padS: 8 },
  pulgar: { L1: 27, L: 58, a: [7.8, 8.4, 8.8, 9.4, 9.3], bt: [4.6, 5.2, 5.6, 6.6, 6.3], bb: [6.6, 6.2, 5.4, 6.6, 6.4], s: [7, 17, 26, 32, 46], Rc: 7.2, beta: 0.18,
    una: { s0: -1.0, s1: 14.5, th: 0.95 }, padS: 9 },
};
const MMm = 0.001;
function perfilYema(Y, s) {   // [a, bt, bb] (mm) en s (mm desde la punta)
  const q = Y.s, f = (arr) => { if (s <= q[0]) return arr[0]; for (let i = 1; i < q.length; i++) if (s <= q[i]) { const t = (s - q[i - 1]) / (q[i] - q[i - 1]), u = t * t * (3 - 2 * t); return lerp(arr[i - 1], arr[i], u); } return arr[arr.length - 1]; };
  let a = f(Y.a), bt = f(Y.bt), bb = f(Y.bb);
  if (s < Y.Rc) { const k = Math.sqrt(Math.max(0, 1 - (1 - s / Y.Rc) ** 2)); a *= lerp(0.42, 1, k); bt *= lerp(0.4, 1, k); bb *= lerp(0.3, 1, Math.pow(k, 0.8)); }
  return [a, bt, bb];
}
// el dedo doblado en la articulación: (s, y) del dedo recto → (x, y) (mm)
function dobla(Y, s, y) { const w = sm(s, Y.L1 + 3, Y.L1 - 3); if (w <= 0) return [s, y]; const ang = -Y.beta * w, dx = s - Y.L1, ca = Math.cos(ang), sa = Math.sin(ang); return [Y.L1 + dx * ca - y * sa, dx * sa + y * ca]; }
const SUPER = 2.5;
function geoYema(Y, conUna) {
  const NS = 150, NT = 72, P = [], UV = [], I = [];
  const U = Y.una;
  for (let j = 0; j <= NS; j++) {
    const s = Y.L * Math.pow(j / NS, 1.35), [a, bt, bb] = perfilYema(Y, s);
    for (let i = 0; i <= NT; i++) {
      const th = (i / NT) * 2 * PI, c = Math.cos(th), sn = Math.sin(th);
      const cy = Math.sign(c) * Math.pow(Math.abs(c), 2 / SUPER), cz = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / SUPER);
      let y = cy * (cy > 0 ? bt : bb), z = cz * a;
      // el lecho de la uña, un poco hundido (los pliegues de los lados y de la base quedan por encima de la uña)
      if (conUna) { const dth = Math.abs(Math.atan2(sn, c)), en = sm(dth, U.th + 0.12, U.th - 0.05) * sm(s, U.s1 + 1.2, U.s1 - 0.6); y -= 0.32 * en * Math.max(0, cy); }
      const [x, yy] = dobla(Y, s, y);
      P.push(x * MMm, yy * MMm, z * MMm); UV.push(i / NT, s / Y.L);
    }
  }
  for (let j = 0; j < NS; j++) for (let i = 0; i < NT; i++) { const a = j * (NT + 1) + i, b = a + NT + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  // la punta, cerrada con un abanico (un poco más allá de s = 0)
  { const [a0, bt0, bb0] = perfilYema(Y, 0), [x, y] = dobla(Y, -Y.Rc * 0.12, (bt0 - bb0) * 0.4), c = P.length / 3; P.push(x * MMm, y * MMm, 0); UV.push(0.5, 0);
    for (let i = 0; i < NT; i++) I.push(c, i + 1, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// la uña: placa curva sobre el dorso del tramo de la punta (de s0 a s1, ±th rad alrededor del dorso), con el borde libre que sale de la punta
function geoUnaYema(Y) {
  const U = Y.una, NS = 40, NT = 28, P = [], UV = [], I = [];
  for (let j = 0; j <= NS; j++) {
    const s = lerp(U.s0, U.s1, j / NS), ss = Math.max(s, 1.2), [a, bt] = perfilYema(Y, ss);
    for (let i = 0; i <= NT; i++) {
      const th = lerp(-U.th, U.th, i / NT), c = Math.cos(th), sn = Math.sin(th);
      const cy = Math.pow(Math.abs(c), 2 / SUPER), cz = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / SUPER);
      // grosor: el borde libre se curva un poco hacia abajo; la placa, a ras de la piel de alrededor
      const y = cy * bt * 1.0 + 0.06 - (s < 1.2 ? (1.2 - s) * 0.32 : 0), z = cz * a * 1.0, [x, yy] = dobla(Y, s, y);
      P.push(x * MMm, yy * MMm, z * MMm); UV.push(i / NT, j / NS);
    }
  }
  for (let j = 0; j < NS; j++) for (let i = 0; i < NT; i++) { const a = j * (NT + 1) + i, b = a + NT + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// texturas de la yema (u: alrededor del dedo, 0 = dorso; v: a lo largo, 0 = punta): color y relieve
function texYema(Y) {
  const W = 1024, H = 1536, hgt = new Float32Array(W * H), col = new Float32Array(W * H * 3);
  const base = [0.80, 0.62, 0.53], roj = [0.78, 0.52, 0.45], pal = [0.86, 0.71, 0.63];
  const n1 = ruido(256, 384, 24, 4, 71), n2 = ruido(256, 384, 6, 3, 73);
  for (let y = 0; y < H; y++) {
    const s = (1 - (y + 0.5) / H) * Y.L;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W, th = u * 2 * PI, dors = Math.cos(th), i = y * W + x, q = Math.floor(y / 4) * 256 + Math.floor(x / 4);
      let c = base.slice();
      const kR = Math.max(sm(s, 14, 2) * 0.55, Math.exp(-(((s - Y.L1 - 4) / 4) ** 2)) * 0.45 * Math.max(0, dors)), kP = Math.max(0, -dors) * 0.5 * sm(s, 3, 9);
      for (let k = 0; k < 3; k++) c[k] = lerp(lerp(c[k], roj[k], kR), pal[k], kP) * (1 + (n1[q] - 0.5) * 0.1 + (n2[q] - 0.5) * 0.05);
      col.set(c, i * 3);
      let h = (n2[q] - 0.5) * 0.15;
      // arrugas del dorso del nudillo (líneas que ondulan) y pliegues de la cara de la palma en la articulación
      if (dors > 0.15) { const z0 = Y.L1 + 1.5, f = (s - z0) / 1.15 + Math.sin(th * 7 + s * 0.7) * 0.35; h -= 0.55 * Math.exp(-(((f - Math.round(f)) / 0.16) ** 2)) * Math.exp(-(((s - z0 - 2.5) / 4.2) ** 2)) * sm(dors, 0.15, 0.6); }
      if (dors < -0.2) { for (const sc of [Y.L1 - 1.2, Y.L1 + 0.6]) h -= 0.9 * Math.exp(-(((s - sc) / 0.35) ** 2)) * sm(-dors, 0.2, 0.6); }
      // la huella: crestas en arcos alrededor del centro de la yema
      if (dors < 0.1 && s < Y.L1 - 2) { const du = (u - 0.5) * 2 * PI * 7, dv = s - Y.padS, r = Math.hypot(du * 0.9, dv * 1.2); h += 0.22 * Math.cos(r * 2 * PI / 0.48) * sm(-dors, -0.1, 0.4) * sm(s, Y.L1 - 2, Y.L1 - 5); }
      hgt[i] = h;
    }
  }
  const im = new Float32Array(W * H); for (let i = 0; i < W * H; i++) im[i] = hgt[i];
  const nor = normalMap(im, W, H, 3.0, true);
  const map = canvasTex(W, H, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const cc = col.subarray(i * 3, i * 3 + 3); d.data[i * 4] = Math.pow(cl(cc[0]), 1 / 2.2) * 255; d.data[i * 4 + 1] = Math.pow(cl(cc[1]), 1 / 2.2) * 255; d.data[i * 4 + 2] = Math.pow(cl(cc[2]), 1 / 2.2) * 255; d.data[i * 4 + 3] = 255; }
    // poros y pecas diminutas
    g.putImageData(d, 0, 0); for (let k = 0; k < 14000; k++) { g.fillStyle = hash(k * 1.7) > 0.5 ? 'rgba(120,70,55,0.07)' : 'rgba(255,240,230,0.06)'; g.fillRect(hash(k * 3.1) * w, hash(k * 5.3) * h, 1.5, 1.5); } });
  map.wrapS = THREE.RepeatWrapping; nor.wrapS = THREE.RepeatWrapping;
  return { map, nor };
}
function texUna() {
  return canvasTex(128, 256, (g, w, h) => {
    // v = 0 en el borde libre … 1 en la cutícula; u, de lado a lado
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#f6efe9'); gr.addColorStop(0.07, '#f1e4dc'); gr.addColorStop(0.1, '#e8bcb0'); gr.addColorStop(0.75, '#e2aea2'); gr.addColorStop(0.84, '#ecccc3'); gr.addColorStop(0.95, '#e7c3b8'); gr.addColorStop(1, '#d9a596');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sd = g.createLinearGradient(0, 0, w, 0); sd.addColorStop(0, 'rgba(150,80,70,0.35)'); sd.addColorStop(0.12, 'rgba(150,80,70,0)'); sd.addColorStop(0.88, 'rgba(150,80,70,0)'); sd.addColorStop(1, 'rgba(150,80,70,0.35)');
    g.fillStyle = sd; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) { g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; const x = hash(k * 2.3) * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (hash(k) - 0.5) * 4, h); g.stroke(); }
  });
}
let YEMAS = null;
function yemas() {
  const g = new THREE.Group(); g.name = 'yemas';
  const tu = texUna(), un = new THREE.MeshPhysicalMaterial({ map: tu, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12, sheen: 0.2, sheenColor: new THREE.Color(0xffffff) });
  const out = {};
  for (const k of ['indice', 'pulgar']) {
    const Y = YM[k], T = texYema(Y);
    const piel = conPielSSS(new THREE.MeshPhysicalMaterial({ map: T.map, normalMap: T.nor, normalScale: new THREE.Vector2(1, 1), roughness: 0.52, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xf3d9cc), clearcoat: 0.08, clearcoatRoughness: 0.5 }));
    const m = new THREE.Mesh(geoYema(Y, true), piel); m.castShadow = m.receiveShadow = true;
    const u = new THREE.Mesh(geoUnaYema(Y), un); u.castShadow = true; m.add(u);
    const G1 = new THREE.Group(); G1.add(m); g.add(G1); out[k] = G1;
  }
  g.userData = out; return g;
}
// coloca las yemas pellizcando la aguja (tj) a «off» de la punta: el índice encima y el pulgar debajo, los dos hacia la punta de la aguja,
// un poco inclinados hacia ella y girados (rI, rT) para enseñar la uña a la cámara
const YP = { off: 0.022, incI: 0.3, incT: 0.26, rI: 0.5, rT: -0.75 };
function ponYemas(tj) {
  const L = (typeof window !== 'undefined' && window.LAB && window.LAB.yemas) || {}, Q = { ...YP, ...L };
  const n = tj.dir, pin = tj.tip.clone().addScaledVector(n, Q.off), up = V(0, 1, 0).sub(n.clone().multiplyScalar(n.y)).normalize(), lat = new THREE.Vector3().crossVectors(n, up);
  const pon = (G1, Y, lado, inc, roll) => {
    // ejes del dedo: x (de la punta hacia la base) = la aguja hacia atrás girada «inc» hacia fuera; y (la uña) = hacia fuera (lado·up), girado roll
    const X = n.clone().applyAxisAngle(lat, lado * inc), Yd = up.clone().multiplyScalar(lado).applyAxisAngle(lat, lado * inc).applyAxisAngle(X, roll), Z = new THREE.Vector3().crossVectors(X, Yd);
    G1.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yd, Z));
    // la yema (cara de abajo, en s = padS) toca la aguja
    const [, , bb] = perfilYema(Y, Y.padS), [px, py] = dobla(Y, Y.padS, -bb), padL = V(px * MMm, py * MMm, 0).applyQuaternion(G1.quaternion);
    G1.position.copy(pin).addScaledVector(up, lado * (AG.R + 0.00005)).sub(padL);
  };
  pon(YEMAS.userData.indice, YM.indice, 1, Q.incI, Q.rI);
  pon(YEMAS.userData.pulgar, YM.pulgar, -1, Q.incT, Q.rT);
}

// la aguja hueca (acero, punta biselada, agujero): punta en el origen, el cuerpo hacia +x; 10 cm
const AG = { L: 0.10, R: 0.00036, Ri: 0.0002 };
function aguja() {
  const g = new THREE.Group(), ac = new THREE.MeshStandardMaterial({ color: 0xd0d3d6, metalness: 1, roughness: 0.16 });
  const geo = new THREE.CylinderGeometry(AG.R, AG.R, AG.L, 20, 24, true); geo.rotateZ(PI / 2); geo.translate(AG.L / 2, 0, 0);
  const geoI = new THREE.CylinderGeometry(AG.Ri, AG.Ri, AG.L, 16, 4, true); geoI.rotateZ(PI / 2); geoI.translate(AG.L / 2, 0, 0);
  // bisel: la punta se corta en diagonal (los vértices de la punta se recortan según y)
  for (const gg of [geo, geoI]) { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < 0.0005) p.setX(i, x + (p.getY(i) + AG.R) * 2.4); } gg.computeVertexNormals(); }
  const a = new THREE.Mesh(geo, ac); a.castShadow = true; g.add(a);
  const ai = new THREE.Mesh(geoI, new THREE.MeshStandardMaterial({ color: 0x6b6e70, metalness: 1, roughness: 0.4, side: THREE.BackSide })); g.add(ai);
  const an = new THREE.Mesh(new THREE.RingGeometry(AG.Ri, AG.R, 20), ac); an.rotation.y = PI / 2; an.position.x = AG.L; g.add(an);
  return g;
}

// ================================================================== BUILD
export async function build(S) {
  G = new THREE.Group(); G.name = 'taller'; S.scene.add(G);
  GT = new THREE.Group(); G.add(GT);
  ANI.sala = salaTaller(S); GT.add(ANI.sala); ANI.cielo = cieloTaller(S); GT.add(ANI.cielo);
  MODT = moduloCuerdas(S, 'alto', { abierto: true, hilos: [40, 40, 40, 40, 40, 40, 40, 20], aguja: { fila: FILA_H, i: IA, c: [xN(IA) + NOFF.x, NOFF.y, NOFF.z], d: [NDIR.x, NDIR.y, NDIR.z], R: AG.R } }); MODT.position.copy(POS_MOD); GT.add(MODT);
  const cobre = MODT.userData.mats.cobre;
  // la aguja y su hilo: el trozo que asoma por la punta y el que sale por detrás hacia la bobina
  AGUJA = aguja(); GT.add(AGUJA);
  HILO_P = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 1, 8, 1), cobre); HILO_P.castShadow = true; GT.add(HILO_P);
  HILO_B = new THREE.Mesh(new THREE.BufferGeometry(), cobre); HILO_B.castShadow = true; HILO_B.frustumCulled = false; GT.add(HILO_B);
  // manos (izquierda = derecha en un espejo) con la manga de algodón de la blusa
  const tela = S.R.pbr('tela_traje', { sinColor: true, color: 0xe4dfd4, rough: 0.95, normal: 0.6, rep: [5, 9] });
  MANO_D = manoReal(S, false, tela); MANO_D.scale.setScalar(ESC_MANO); GT.add(MANO_D);
  ESPEJO = new THREE.Group(); ESPEJO.scale.x = -1; GT.add(ESPEJO);
  MANO_I = manoReal(S, true, tela); MANO_I.scale.setScalar(ESC_MANO); ESPEJO.add(MANO_I);
  // luces del taller (de noche): el flexo cálido con sombra, el contraluz frío de la Luna que entra por la ventana y un relleno muy suave
  const F = ANI.flexo;
  const fl = new THREE.SpotLight(0xfff0e2, 2.2, 0, 0.5, 0.75, 2); fl.position.copy(F.luz); fl.target.position.copy(F.obj);
  fl.castShadow = true; fl.shadow.mapSize.set(2048, 2048); fl.shadow.bias = -0.00004; fl.shadow.normalBias = 0.0008; fl.shadow.camera.near = 0.08; fl.shadow.camera.far = 1.4; fl.shadow.radius = 2;
  GT.add(fl, fl.target);
  const lu = new THREE.SpotLight(0xb7c8ea, 5.0, 0, 0.32, 0.9, 2); lu.position.set(0.05, 1.55, -0.95); lu.target.position.copy(POS_MOD).add(V(0, 0.04, 0.05)); GT.add(lu, lu.target);
  const rel = new THREE.SpotLight(0xdfe6f0, 0.9, 0, 0.8, 1, 2); rel.position.set(0.5, YB + 0.25, 0.65); rel.target.position.copy(POS_MOD); GT.add(rel, rel.target);
  LUCES = { fl, lu, rel };
  // los otros puestos y las tejedoras de espaldas (planos generales)
  GW = await tejedoras(S); GT.add(GW);
  YEMAS = yemas(); YEMAS.visible = false; GT.add(YEMAS);
  // el estudio del anillo grande y el del módulo que se cierra
  GA = estudioAnillos(S); G.add(GA);
  GL = estudioModulo(S); G.add(GL);
  ANI.metales = [cobre, MODT.userData.mats.alu, MODT.userData.mats.acero, MODT.userData.mats.estano, AGUJA.children[0].material, matsSala().cob, matsSala().aluS];
  return { G };
}
// reflejos más fuertes solo en los metales (el resto de la sala, con el entorno muy bajo: es de noche)
function brilloMetales(S, ent, opc, k, lista = ANI.metales) {
  const e = S.entorno(ent, opc); if (!e) return;
  for (const m of lista) { if (m.envMap !== e.env) { m.envMap = e.env; m.needsUpdate = true; } m.envMapIntensity = k; m.envMapRotation.set(0, opc.rot || 0, 0); }
}

// ================================================================== TEJIDO
// La tejedora pasa la aguja hueca por el anillo IA de la fila de arriba: entra por delante y a la derecha, siguiendo el agujero del anillo
// inclinado, con la punta del hilo de cobre asomando 1,5 mm por delante; por detrás de la aguja sale el hilo hacia la bobina. La mano derecha
// la sujeta como un lápiz a 2,6 cm de la punta; la izquierda sujeta el bastidor por la esquina de arriba.
const IA = 6;
const NDIR = V(0.746, 0.249, 0.617).normalize();      // de la punta hacia atrás (siguiendo el agujero del anillo inclinado)
// en los MACRO (gancho y final) la aguja entra más de frente (25° del eje del agujero: cabe de sobra) y la mano la sujeta desde la derecha,
// de modo que se ven las yemas y las uñas del pulgar y del índice (el resto de la mano y el brazo quedan fuera del cuadro)
const NDIR_M = V(0.34, 0.2, 0.92).normalize();
const NOFF = V(0, 0.0002, 0.0004);                    // por la parte de delante del agujero (el haz de hilos va por detrás)
const VAG = 0.0022;                                   // la aguja avanza 2,2 mm/s
const cNucleo = (r, i) => POS_MOD.clone().add(V(xN(i), yF(r), 0));
let HB_KEY = '';
// d = avance de la punta desde el centro del anillo (m): −3,5 mm (delante) … +2 mm (ya ha salido por detrás)
function tejido(d, dir = NDIR) {
  const c = cNucleo(FILA_H, IA).add(NOFF), tip = c.clone().addScaledVector(dir, -d);
  AGUJA.position.copy(tip); AGUJA.quaternion.setFromUnitVectors(V(1, 0, 0), dir);
  HILO_P.position.copy(tip).addScaledVector(dir, -0.00075); HILO_P.quaternion.setFromUnitVectors(V(0, 1, 0), dir); HILO_P.scale.set(1, 0.0015, 1);
  const k = d.toFixed(5) + (dir === NDIR ? 'a' : 'm');
  if (k !== HB_KEY) {
    HB_KEY = k;
    const back = tip.clone().addScaledVector(dir, AG.L), bob = V(POS_MOD.x + 0.17 - 0.012, YB + 0.045, 0.012);
    const cur = new THREE.CatmullRomCurve3([back, back.clone().addScaledVector(dir, 0.015), lerpV(back, bob, 0.55).add(V(0, -0.035, 0.03)), bob]);
    HILO_B.geometry.dispose(); HILO_B.geometry = new THREE.TubeGeometry(cur, 60, HR, 6, false);
  }
  return { tip, c, d, dir };
}
// poses de las manos (ajustables desde el laboratorio con LAB.manos = { D: {...}, I: {...} }). La derecha sujeta la aguja desde arriba, como
// un dardo: pinza de las yemas del índice y del pulgar a 5 cm de la punta, los otros dedos recogidos; la izquierda descansa en la mesa
const POSE = {
  D: { ang: [{ abd: 0.5, add: -0.4, rot: 0.86, f1: 0, f2: 0 }, [0.9, 1.2, 0.4], [1.15, 1.45, 0.7], [1.25, 1.5, 0.75], [1.3, 1.55, 0.8]], sep: [0, 0.02, -0.03, -0.07, -0.12],
    off: 0.035, nh: [0.05, -1, 0.15], roll: 50 * D2 },
  // la misma pinza en los MACRO: la aguja cruza por delante de la palma y la mano gira para enseñar las dos uñas
  M: { ang: [{ abd: 0.5, add: -0.4, rot: 0.86, f1: 0, f2: 0 }, [0.9, 1.2, 0.4], [1.15, 1.45, 0.7], [1.25, 1.5, 0.75], [1.3, 1.55, 0.8]], sep: [0, 0.02, -0.03, -0.07, -0.12],
    off: 0.035, nh: [0.999, 0.045, -0.028], roll: -150 * D2 },
  I: { ang: [{ abd: 0.2, add: 0.05, rot: 0, f1: 0.15, f2: 0.1 }, [0.3, 0.35, 0.15], [0.35, 0.4, 0.18], [0.4, 0.45, 0.2], [0.45, 0.5, 0.22]], sep: [0, 0.05, 0, -0.05, -0.1],
    F: [0.25, -0.1, -0.96], B: [0.05, 1, 0.1], p: [-0.085, YB + 0.0012, -0.035] },
};
const refIzq = h => { const f = h.userData.fingers[1]; return f.bones[2].localToWorld(V(0, f.L[2] * 0.6, -f.r * 0.62)); };
function posaManos(tj) {
  const L = (typeof window !== 'undefined' && window.LAB && window.LAB.manos) || {}, k = tj.dir === NDIR ? 'D' : 'M';
  const PD = { ...POSE[k], ...(L[k] || {}) }, PL = { ...POSE.I, ...(L.I || {}) };
  posaMano(MANO_D, PD.ang, PD.sep);
  colocaAguja(MANO_D, tj.tip.clone().addScaledVector(tj.dir, PD.off), tj.dir, PD.nh, PD.roll);
  posaMano(MANO_I, PL.ang, PL.sep);
  colocaMano(MANO_I, V(-PL.p[0], PL.p[1], PL.p[2]), V(-PL.F[0], PL.F[1], PL.F[2]), V(-PL.B[0], PL.B[1], PL.B[2]), refIzq);   // (en el espejo: x cambiada)
}

// ================================================================== EL ESTUDIO DEL ANILLO (plano «anillo»)
// Seis anillos de ferrita de verdad (4,4 mm) en fila y UN hilo de cobre esmaltado que avanza: cruza el 1.º (un 1), rodea por arriba el 2.º
// (un 0) y sigue por los demás: 1 0 1 1 0 1. Fondo oscuro de estudio, luz de caja de luz arriba a la izquierda y un contraluz.
const AN = { N: 6, PASO: 0.0075, BITS: [1, 0, 1, 1, 0, 1], INC: 0.55, HR: 0.00008, RS: 12, P: 0.00006 };
const xA = k => (k - 2.5) * AN.PASO;
const AX0 = xA(0) - 0.012, AX1 = xA(5) + 0.012;
function caminoAnillos() {
  // por dentro del 1.º, por encima del 2.º (en arco, pegado al canto), …: curva cúbica con la tangente horizontal en cada anillo y, después,
  // apartada de la ferrita y suavizada (como los hilos del módulo); muestreada a paso fijo en x (hiloHasta)
  const O = [];
  for (let k = 0; k < AN.N; k++) { const cx = xA(k); O.push({ x0: cx - NUC.RE - 0.0008, x1: cx + NUC.RE + 0.0008, sd: (x, y, z) => sdAnillo(x, y, z, cx, AN.INC), lib: AN.HR + HOLG + 0.00002 }); }
  cubos(O);
  const sube = NUC.RE + AN.HR + HOLG + 0.00006, K = [{ x: AX0, y: 0, z: 0, dy: 0, dz: 0 }];
  for (let k = 0; k < AN.N; k++) K.push({ x: xA(k), y: AN.BITS[k] ? 0 : sube, z: 0, dy: 0, dz: 0 });
  K.push({ x: AX1 + AN.P, y: 0, z: 0, dy: 0, dz: 0 });
  const P = hermite(K, AN.P, true);
  aparta(P, O, 6); for (let it = 0; it < 8; it++) { suaviza(P, 0.4, 2); aparta(P, O, 4); }
  aparta(P, O, 8); apartaCuerdas(P, O);
  const peor = aparta(P, O, 8); if (peor < -2e-7) console.error('ERROR el hilo del estudio toca un anillo (' + (peor * 1000).toFixed(3) + ' mm)');
  return P.map(p => V(p[0], p[1], p[2]));
}
function estudioAnillos(S) {
  const g = new THREE.Group(); g.visible = false; g.name = 'anillos';
  const T = texturas(), rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
  const fer = new THREE.MeshPhysicalMaterial({ color: 0x161617, roughness: 1.2, roughnessMap: rep(T.ferR, 8, 2), metalness: 0.1, normalMap: rep(T.ferN, 8, 2), normalScale: new THREE.Vector2(0.2, 0.2), clearcoat: 0.12, clearcoatRoughness: 0.4 });
  const geo = geoNucleo(96, NUC.RE, NUC.RI, NUC.H, NUC.RC, 5);
  for (let k = 0; k < AN.N; k++) { const m = new THREE.Mesh(geo, fer); m.position.set(xA(k), 0, 0); m.rotation.y = AN.INC; m.castShadow = m.receiveShadow = true; g.add(m); }
  // el hilo (se pinta hasta la punta con drawRange) y su punta cortada (cobre limpio)
  const cob = matCobre(); cob.roughness = 0.3; cob.clearcoat = 0.35; cob.clearcoatRoughness = 0.15;
  const A = { pos: [], nor: [], idx: [] }, P = caminoAnillos(); tuboEn(P, AN.HR, AN.RS, A);
  const hilo = new THREE.Mesh(geoDeArrays(A), cob); hilo.castShadow = hilo.receiveShadow = true; hilo.frustumCulled = false; g.add(hilo);
  const punta = new THREE.Mesh(new THREE.SphereGeometry(AN.HR * 1.02, 16, 10), new THREE.MeshStandardMaterial({ color: 0xe0915c, metalness: 1, roughness: 0.2 })); g.add(punta);
  // fondo: un telón gris muy oscuro con la luz en el centro (como un fondo de estudio)
  const bg = canvasTex(512, 512, (c, w, h) => { const gr = c.createRadialGradient(w * 0.45, h * 0.4, 0, w * 0.5, h * 0.5, w * 0.62); gr.addColorStop(0, '#26272a'); gr.addColorStop(0.55, '#111214'); gr.addColorStop(1, '#040405'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const tel = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: bg })); tel.position.set(0, 0, -0.09); g.add(tel);
  // luces: principal (caja de luz arriba a la izquierda, con sombra), contraluz frío detrás a la derecha y un relleno suave
  const key = new THREE.SpotLight(0xfff2e4, 1.4, 0, 0.45, 0.9, 2); key.position.set(-0.13, 0.17, 0.17); key.target.position.set(0, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.00002; key.shadow.normalBias = 0.0001; key.shadow.camera.near = 0.1; key.shadow.camera.far = 0.5;
  const rim = new THREE.SpotLight(0xe2eaff, 2.2, 0, 0.45, 0.9, 2); rim.position.set(0.16, 0.12, -0.18); rim.target.position.set(0, 0, 0);
  const fill = new THREE.SpotLight(0xffffff, 0.35, 0, 0.8, 1, 2); fill.position.set(0.2, -0.06, 0.25); fill.target.position.set(0, 0, 0);
  g.add(key, key.target, rim, rim.target, fill, fill.target);
  ANI.an = { hilo, punta, P, cob, fer };
  return g;
}
// el hilo hasta x (la punta)
function hiloHasta(x) {
  const { hilo, punta, P } = ANI.an, i = Math.max(1, Math.min(P.length - 1, Math.round((x - AX0) / AN.P)));
  hilo.geometry.setDrawRange(0, (i - 1) * AN.RS * 6); punta.position.copy(P[i - 1]); punta.visible = x > AX0 + 0.0002;
  return P[i - 1];
}

// ================================================================== EL MÓDULO QUE SE CIERRA (plano «anillo», en «nada podía borrarlas»)
function estudioModulo(S) {
  const g = new THREE.Group(); g.visible = false; g.name = 'moduloTapa';
  const m = moduloCuerdas(S, 'alto'); g.add(m); ANI.modL = m;
  // apoyado en una mesa de estudio gris muy oscura, satinada
  const mesa = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshPhysicalMaterial({ color: 0x18191b, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 }));
  mesa.rotation.x = -PI / 2; mesa.position.y = -MH / 2; mesa.receiveShadow = true; g.add(mesa);
  const bg = canvasTex(512, 512, (c, w, h) => { const gr = c.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, w * 0.6); gr.addColorStop(0, '#202124'); gr.addColorStop(0.6, '#0c0d0e'); gr.addColorStop(1, '#030303'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const tel = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: bg })); tel.position.set(0, 0.2, -0.6); g.add(tel);
  const key = new THREE.SpotLight(0xfff2e4, 3.0, 0, 0.5, 0.85, 2); key.position.set(-0.45, 0.55, 0.5); key.target.position.set(0, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0001; key.shadow.normalBias = 0.001; key.shadow.camera.near = 0.3; key.shadow.camera.far = 1.6;
  const rim = new THREE.SpotLight(0xe2eaff, 3.5, 0, 0.5, 0.9, 2); rim.position.set(0.5, 0.4, -0.5); rim.target.position.set(0, 0, 0);
  const fill = new THREE.SpotLight(0xffffff, 0.6, 0, 0.8, 1, 2); fill.position.set(0.5, 0.05, 0.6); fill.target.position.set(0, 0, 0);
  g.add(key, key.target, rim, rim.target, fill, fill.target);
  return g;
}

// ================================================================== PLANOS
export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 5;
  if (nombre === 'gancho') return planoGancho(S, tl, m, dur);
  if (nombre === 'final') return planoFinal(S, tl, m, dur);
  if (nombre === 'tejer') return planoTejer(S, tl, m, dur);
  if (nombre === 'anillo') return planoAnillo(S, tl, m, dur);
  if (nombre === 'prueba_manos') return planoPruebaManos(S, tl, m, dur, o);
  return planoGancho(S, tl, m, dur);
}
// qué se ve: el taller (con o sin las tejedoras de los planos generales), las manos y la aguja
function verTaller({ general = false, manos = true, aguja = true, izq = false, yemas = false } = {}) {
  LUCES.fl.intensity = 2.2; LUCES.lu.intensity = 5.0; LUCES.rel.intensity = 0.9; if (ANI.mujeres && ANI.mujeres[0]) ANI.mujeres[0].G.visible = true;
  GT.visible = true; GA.visible = false; GL.visible = false; GW.visible = general; YEMAS.visible = yemas;
  MANO_D.visible = manos; MANO_I.visible = manos && izq; AGUJA.visible = HILO_P.visible = HILO_B.visible = aguja;
}
const ENT_T = { int: 0.12, rot: 0.6 };
function retTaller(S, o = {}) { brilloMetales(S, 'nave', ENT_T, 1.0); return { entorno: 'nave', entornoOpc: ENT_T, rotulos: [], exposicion: 1.0, ...o }; }
const camA = (p, m, fov = 44) => ({ p, m, fov });
const dirE = (az, el) => V(Math.sin(az * D2) * Math.cos(el * D2), Math.sin(el * D2), -Math.cos(az * D2) * Math.cos(el * D2));
// primer fotograma: entre las dos manos, a 36 cm, un poco por debajo de la fila de arriba, con el eje algo hacia arriba (la Luna); se acerca
// despacio (w = reloj del tejido, s)
function camPrimera(w) {
  const c = POS_MOD.clone().add(V(-0.034, yF(FILA_H) - 0.006, 0.36)).add(V(0.0008 * w, 0.0002 * w, -0.0035 * w));
  return camA(c, c.clone().add(dirE(-1, 4.5)));
}
// apartada: el módulo entero, las dos manos y los brazos, la mesa y la ventana con la Luna
function camAbierta(w = 0) {
  const c = POS_MOD.clone().add(V(0.035, 0.06, 0.62)).add(V(-0.001 * w, 0, 0));
  return camA(c, c.clone().add(dirE(-2.5, 3)));
}
function mezclaCam(S, A, B, k) { ponCamara(S, lerpV(A.p, B.p, k), lerpV(A.m, B.m, k), lerp(A.fov, B.fov, k), A.near ?? 0.005); }
// la Luna grande detrás de la ventana: vista desde «desde», a (az, elev) grados y con diam grados de diámetro aparente; casi llena (el Sol
// 10° a la izquierda de la cámara: una franja de sombra finísima en el borde derecho, con el relieve de los cráteres)
function ponLuna(desde, elev = 15.5, az = -2, diam = 12) {
  const D = 45;
  LUNA_V.position.copy(desde).addScaledVector(dirE(az, elev), D); LUNA_V.scale.setScalar(D * Math.tan(diam / 2 * D2));
  LUNA_V.rotation.set(0, 0, 0); LUNA_V.lookAt(desde);   // la cara visible (+z local) hacia el taller
  if (LUNA_V.userData.foto) { LUNA_V.userData.llena(); LUNA_V.userData.brillo(1.0); }
  else { LUNA_V.userData.sol(V(-0.17, 0.05, 1).applyQuaternion(LUNA_V.quaternion)); LUNA_V.userData.brillo(1.05); }
}
const lunaGancho = () => ponLuna(camPrimera(0).p);
// MACRO del primer fotograma (y del último): la punta de la aguja, con el hilo de cobre asomando, entra en un anillo de la fila de arriba; los
// anillos, grandes, con sus haces de hilos de cobre; detrás, enorme, la Luna por la hoja central de la ventana. Sin manos (se ven de lejos en
// «tejer»): la aguja avanza sola. La cámara, delante del anillo, algo a la izquierda y por debajo, mira a la derecha y un poco hacia arriba
// (así los anillos, inclinados a un lado y a otro, se ven todos de frente: el hilo entra en el agujero, no «atraviesa» la ferrita).
// Encuadre (y de 1920): la fila de arriba entre ≈ 680 y 1160 (el anillo, ≈ 400 px), la Luna encima y la fila de abajo por debajo de 1560: la
// franja del texto del final (≈ 1180–1560) queda en la pared oscura. k: 0 = primer fotograma; > 0, más cerca (gancho); < 0, a un lado y
// a la misma distancia (final: la fila de abajo no sube a la franja del texto)
const LABM = () => (typeof window !== 'undefined' && window.LAB && window.LAB.macro) || {};
const MACRO = { az: 18, el: 13, dist: 0.032, fov: 36, luna: [-4, 10], dx: 0.0015, dy: -0.0004 };
function camMacro(k = 0) {
  const M = { ...MACRO, ...LABM() }, tgt = cNucleo(FILA_H, IA).add(V(M.dx, M.dy, 0));
  const az = M.az + (k >= 0 ? 1.0 : 2.0) * k, el = M.el + (k >= 0 ? 0.3 : 0.5) * k, dist = M.dist * (1 - 0.12 * Math.max(0, k));
  return { ...camA(tgt.clone().addScaledVector(dirE(az, el), -dist), tgt, M.fov), near: 0.002, M, az, el };
}
// la Luna del macro: fija en el cielo (calculada desde la cámara del primer fotograma)
function lunaMacro() { const C = camMacro(0); ponLuna(C.p, C.el + C.M.luna[1], C.az + C.M.luna[0], 12); }
// la aguja del macro: en el primer fotograma, la punta a 4 mm del centro del anillo (el hilo asoma 1,5 mm); en «tejió», ya en el agujero
const D0_MACRO = -0.004, V_MACRO = (-0.001 - D0_MACRO) / 2.24;
function macroTejido(d) { const tj = tejido(d, NDIR); ponYemas(tj); return tj; }   // (con las yemas: solo en el laboratorio)
function luzMacro() {
  const L = (typeof window !== 'undefined' && window.LAB && window.LAB.luz) || {};
  LUCES.fl.intensity = L.fl ?? 2.2; LUCES.lu.intensity = L.lu ?? 5.0; LUCES.rel.intensity = L.rel ?? 0.9;
}
// «El programa (que llevó al hombre a la Luna)… se tejió a mano»: el macro; la aguja avanza y entra en el anillo, la cámara se acerca despacio
function planoGancho(S, tl, m, dur) {
  verTaller({ manos: false }); lunaMacro(); luzMacro();
  const tT = m.tejio ?? 2.24, v = (-0.001 - D0_MACRO) / Math.max(0.5, tT);
  tejido(D0_MACRO + v * Math.max(0, tl));
  const C = camMacro(0.8 * sm(tl / dur, 0, 1));
  ponCamara(S, C.p, C.m, C.fov, C.near);
  return retTaller(S);
}
// el cierre (sin voz; el texto escrito va en el tercio de abajo): el mismo macro, algo más abierto, que vuelve despacio al encuadre del primer
// fotograma; la aguja llega a donde empieza el vídeo (el último fotograma = el primero)
function planoFinal(S, tl, m, dur) {
  verTaller({ manos: false }); lunaMacro(); luzMacro();
  // el último fotograma (tl = dur − 1/30) es el primero del gancho: la aguja llega a D0 y la cámara a k = 0 justo ahí
  let w = Math.min(0, tl - (dur - 1 / 30)); if (w > -1e-4) w = 0;
  tejido(D0_MACRO + V_MACRO * w);
  const C = camMacro(-1 * (1 - eio(cl(tl / Math.max(0.5, dur - 0.05)))));
  ponCamara(S, C.p, C.m, C.fov, C.near);
  return retTaller(S);
}

// «Para guardarlas, las tejieron: unas mujeres pasaban hilo de cobre por miles de anillos diminutos.»
// guardarlas: los anillos vacíos de la fila de arriba (≈ 1 s) | tejieron: el taller de noche, tres tejedoras de espaldas | mujeres: detrás
// de una de ellas, sus manos en el módulo | hilo / cobre: la aguja entra en un anillo y el hilo de cobre la sigue | miles / anillos: la cámara
// se aparta y sube hasta ver todas las filas
function planoTejer(S, tl, m, dur) {
  const tA = m.tejieron ?? 1.3, tH = m.hilo ?? 3.36, tC = m.cobre ?? 3.76, tK = m.miles ?? 4.32, tN = m.anillos ?? 4.72;
  if (tl < tA) {                                   // los anillos que esperan su hilo
    verTaller({ manos: false, aguja: false }); lunaGancho();
    const u = tl / tA, c = POS_MOD.clone().add(V(-0.085 + 0.012 * u, yF(FILA_H) + 0.022, 0.13 - 0.01 * u));
    ponCamara(S, c, POS_MOD.clone().add(V(-0.01 + 0.006 * u, yF(FILA_H) - 0.012, 0)), 40);
    return retTaller(S);
  }
  if (tl < tH) {                                   // el taller: tres tejedoras de espaldas (de lejos), la Luna por la ventana; se acerca despacio
    verTaller({ general: true, manos: false, aguja: false }); LUCES.rel.intensity = 0.15;   // (de espaldas, a contraluz de la ventana)
    const CT = window.CAMT || { z: 3.4, y: 1.5, fov: 46, el: 11, d: 5 };   // (de lejos: las tres tejedoras de espaldas, la mesa y la ventana entera)
    const u = (tl - tA) / Math.max(0.5, tH - tA), c = V(0.3 - 0.06 * u, CT.y, CT.z - 0.08 * u);
    ponLuna(V(0.3, CT.y, CT.z), CT.el, -3.8, CT.d);   // (fija en el cielo y entera dentro de la hoja central de arriba: sin montante delante)
    ponCamara(S, c, c.clone().add(dirE(-6, -3.5)), CT.fov);
    return retTaller(S);
  }
  if (tl < tK) {                                   // la aguja entra en el anillo y el hilo de cobre la sigue (sin manos: la aguja entra por el borde)
    // desde arriba y por delante: el agujero del anillo se ve abierto (≈ 58° de su eje) y la aguja de lado (≈ 57°); detrás, las filas de abajo
    verTaller({ manos: false }); luzMacro();
    const u = (tl - tH) / Math.max(0.5, tK - tH), d = lerp(-0.0018, 0.0024, sm(u, 0, 1));   // (la punta ya ha dejado atrás el anillo de al lado)
    tejido(d);
    const tg = cNucleo(FILA_H, IA).add(V(0.0008, -0.0002, 0)), az = 21 - 2 * u, el = 16 - 1 * u, dist = 0.026 - 0.002 * u;
    ponLuna(tg.clone().addScaledVector(dirE(21, 16), -0.026), 27, 14, 12);   // (entera en la hoja central: el montante queda a la derecha)
    ponCamara(S, tg.clone().addScaledVector(dirE(az, el), -dist), tg, 36, 0.002);
    return retTaller(S);
  }
  // «miles de anillos»: corte a las filas de cerca y la cámara se aparta y sube hasta el módulo entero (sin la aguja ni manos; detrás, la
  // ventana con la Luna)
  verTaller({ manos: false, aguja: false }); lunaGancho();
  const u = eio(cl((tl - tK) / Math.max(0.8, dur - tK - 0.1)));
  const A = camA(POS_MOD.clone().add(V(-0.045, yF(5) + 0.02, 0.085)), POS_MOD.clone().add(V(-0.025, yF(5), 0)), 40);
  const B = camA(POS_MOD.clone().add(V(-0.015, 0.062, 0.245)), POS_MOD.clone().add(V(0.0, 0.019, 0)), 42);
  A.near = 0.003; mezclaCam(S, A, B, u);
  return retTaller(S);
}

// «Si el hilo cruzaba el anillo, era un uno; si lo rodeaba, un cero. Y así, nada podía borrarlas.»
function planoAnillo(S, tl, m, dur) {
  const tX = m.cruzaba ?? 0.61, t1 = m.uno ?? 2.05, tR = m.rodeaba ?? 2.7, t0 = m.cero ?? 3.71, tN = m.nada ?? 4.98, tB = m.borrarlas ?? 5.78;
  if (tl >= tN) return planoTapa(S, tl, tN, tB, dur);
  GT.visible = false; GL.visible = false; GA.visible = true;
  // la punta del hilo: se acerca, cruza el 1.º («cruzaba»), espera, rodea el 2.º («rodeaba»), y sigue por los demás
  const x0 = xA(0), x1 = xA(1), seg = (t, a, b, xa, xb, f = eio) => xa + (xb - xa) * f(cl((t - a) / Math.max(0.05, b - a)));
  let xt;
  if (tl < tX) xt = seg(tl, 0, tX, x0 - 0.0068, x0 - 0.0052, u => u);
  else if (tl < t1) xt = seg(tl, tX, t1 - 0.1, x0 - 0.0052, x0 + 0.0026);
  else if (tl < tR) xt = seg(tl, t1, tR, x0 + 0.0026, x0 + 0.0031, u => u);
  else if (tl < t0) xt = seg(tl, tR, t0 - 0.08, x0 + 0.0031, x1 + 0.003);
  else xt = seg(tl, t0, tN - 0.12, x1 + 0.003, xA(5) + 0.0048, u => u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));
  hiloHasta(xt);
  // cámara: el 1.º anillo grande → los dos primeros → la fila entera con sus cifras
  const vista = (xc, d) => camA(V(xc + 0.42 * d, 0.36 * d, 0.83 * d), V(xc, 0.0002, 0), 40);
  const Av = vista(x0 + 0.0006 - 0.0004 * cl(tl / t1), 0.0205 - 0.0012 * cl(tl / t1)), Bv = vista((x0 + x1) / 2 + 0.0004, 0.03), Cv = vista(0.0004, 0.082);
  let cam;
  if (tl < tR) cam = Av; else if (tl < t0) { const u = eio(cl((tl - tR) / (t0 - tR - 0.1))); cam = { p: lerpV(Av.p, Bv.p, u), m: lerpV(Av.m, Bv.m, u), fov: 40 }; }
  else { const u = eio(cl((tl - t0) / Math.max(0.5, tN - t0 - 0.25))); cam = { p: lerpV(Bv.p, Cv.p, u), m: lerpV(Bv.m, Cv.m, u), fov: 40 }; }
  ponCamara(S, cam.p, cam.m, cam.fov, 0.0008);
  // las cifras, encima de cada anillo, del mismo tamaño en pantalla; aparecen en la palabra (1 y 0) o cuando la punta pasa el anillo
  const rot = [], dC = S.cam.position.distanceTo(cam.m);
  for (let k = 0; k < AN.N; k++) {
    const tk = k === 0 ? t1 : k === 1 ? t0 : null, vis = tk !== null ? cl((tl - tk) / 0.12) : cl((xt - xA(k) - 0.0018) / 0.0012);
    if (vis <= 0) continue;
    rot.push({ txt: String(AN.BITS[k]), grande: true, pos: V(xA(k), NUC.RE + 0.0026 + dC * 0.035, 0), w: anchoPant(S.cam, 0.62, dC), op: vis });
  }
  brilloMetales(S, 'softbox', { int: 0.5, rot: 0.9 }, 1.1, [ANI.an.cob]);
  return { entorno: 'softbox', entornoOpc: { int: 0.5, rot: 0.9 }, rotulos: rot, exposicion: 1.0 };
}
// «nada podía borrarlas»: corte seco al módulo terminado, que se cierra con su tapa
function planoTapa(S, tl, tN, tB, dur) {
  GT.visible = false; GA.visible = false; GL.visible = true;
  const u = cl((tl - tN - 0.12) / Math.max(0.3, tB - tN - 0.12));
  let k = u * u;                                     // cae acelerando…
  if (tl > tB) k = 1 - 0.025 * Math.exp(-(tl - tB) * 9) * Math.abs(Math.sin((tl - tB) * 26));   // …y rebota un poco al cerrar
  ANI.modL.userData.tapa(Math.max(0.0001, k));
  const v = cl((tl - tN) / (dur - tN)), c = V(0.012 - 0.01 * v, 0.13 - 0.01 * v, 0.40 - 0.03 * v);
  ponCamara(S, c, V(0, -0.006, 0), 40);
  return { entorno: 'softbox', entornoOpc: { int: 0.6, rot: 0.9 }, rotulos: [], exposicion: 1.0 };
}

// laboratorio: las manos desde varios sitios (t = 0: cámara del primer fotograma; 1: de lado; 2: desde arriba; 3: desde atrás a la derecha)
function planoPruebaManos(S, tl, m, dur, o) {
  verTaller(); lunaGancho();
  const tj = tejido(-0.0035); posaManos(tj);
  const f = cNucleo(FILA_H, IA).add(V(0.0, 0.012, 0.03)), v = Math.round(tl);
  if (v === 0) { verTaller({ manos: false, yemas: true }); macroTejido(-0.0035); lunaMacro(); const A = camMacro(0); ponCamara(S, A.p, A.m, A.fov, A.near); }   // (yemas: prueba)
  else if (v === 4) { const A = camAbierta(0); ponCamara(S, A.p, A.m, A.fov); }
  else if (v === 5) { const q = tj.tip.clone().addScaledVector(NDIR, 0.05); ponCamara(S, q.clone().add(V(-0.02, 0.05, 0.16)), q, 40); }
  else ponCamara(S, [null, f.clone().add(V(0.32, 0.03, 0.05)), f.clone().add(V(0.01, 0.34, 0.06)), f.clone().add(V(0.18, 0.05, -0.26))][v] || f, f, 40);
  return retTaller(S);
}
