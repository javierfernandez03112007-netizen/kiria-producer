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
import { torno, ext, ruido, texDe, normalMap, cl, sm, eo, eio, lerp, rnd, camara } from './util.js';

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
const NUC = { RE: 0.0022, RI: 0.00125, H: 0.0016, INC: 0.75 };
// NF filas de NC núcleos (paso PX), separadas PY; NW hilos por fila; bastidor: ancho de barra BAR, grosor ESP; márgenes MX, MY
const MOD = { NF: 8, NC: 28, PX: 0.0052, PY: 0.0098, NW: 32, BAR: 0.009, ESP: 0.008, MX: 0.012, MY: 0.0075 };
const LX = MOD.NC * MOD.PX;
const IW = LX + 2 * MOD.MX, IH = MOD.NF * MOD.PY + 2 * MOD.MY;      // hueco del bastidor
const MW = IW + 2 * MOD.BAR, MH = IH + 2 * MOD.BAR;                 // bastidor entero (≈ 188 × 111 mm)
const xN = i => (i - (MOD.NC - 1) / 2) * MOD.PX;
const yF = r => (r - (MOD.NF - 1) / 2) * MOD.PY;
const HR = 0.00006;                                                // radio del hilo de cobre (0,12 mm)
const PLAT = 0.00125;                                              // medio tramo recto del hilo en cada núcleo
// posición de cada hilo dentro del haz que cruza un núcleo (8 × 4 huecos) y la capa por la que rodea los núcleos
const slotY = j => (-0.0008 + (j % 8) * (0.0016 / 7));
const slotZ = j => (-0.00026 + Math.floor(j / 8) * (0.00052 / 3));
const rodeaY = (j, s) => s * (NUC.RE + 0.00035 + (j % 8) * 0.00009 + Math.floor(j / 8) * 0.00002);
const bit = (r, j, i) => (rnd(r * 977.1 + j * 131.7 + i * 7.31) < 0.5 ? 1 : 0);
const lado = (r, j, i) => (rnd(r * 313.3 + j * 17.3 + i * 3.71) < 0.5 ? 1 : -1);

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

// ================================================================== MATERIALES DEL MÓDULO (nuevos en cada llamada; las texturas, compartidas)
function matsModulo() {
  const T = texturas();
  const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
  return {
    alu: new THREE.MeshStandardMaterial({ color: 0xbcbfc2, metalness: 1, roughness: 1, roughnessMap: rep(T.cepR, 1, 1), normalMap: rep(T.cepN, 1, 1), normalScale: new THREE.Vector2(0.1, 0.1) }),
    aluTapa: new THREE.MeshStandardMaterial({ color: 0xaeb2b6, metalness: 1, roughness: 1, roughnessMap: rep(T.cepR, 1, 1), normalMap: rep(T.cepN, 1, 1), normalScale: new THREE.Vector2(0.1, 0.1) }),
    ferrita: new THREE.MeshStandardMaterial({ color: 0x2c2c2e, roughness: 1, roughnessMap: rep(T.ferR, 6, 2), normalMap: rep(T.ferN, 6, 2), normalScale: new THREE.Vector2(0.45, 0.45), metalness: 0.2 }),
    cobre: new THREE.MeshPhysicalMaterial({ color: 0xe0956a, metalness: 1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }),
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
function geoNucleo(n = 36, RE = NUC.RE, RI = NUC.RI, H = NUC.H, rc = 0.0003, nc = 4) {
  const P = [], arc = (cx, cz, a0) => { for (let k = 0; k <= nc; k++) { const a = a0 + (k / nc) * PI / 2; P.push([cx + Math.cos(a) * rc, cz + Math.sin(a) * rc]); } };
  P.push([(RI + RE) / 2, -H / 2]);
  arc(RE - rc, -H / 2 + rc, -PI / 2); arc(RE - rc, H / 2 - rc, 0); arc(RI + rc, H / 2 - rc, PI / 2); arc(RI + rc, -H / 2 + rc, PI);
  P.push([(RI + RE) / 2, -H / 2]);
  return torno(P, n, { ru: 1 });
}
// recorrido de un hilo (fila r, hilo j) a lo largo de x: tramos rectos en cada núcleo (por dentro o por fuera) y transiciones suaves;
// en los extremos, el abanico hacia las regletas de terminales de las barras laterales. bits(i) → 1/0, ladoDe(i) → ±1
function recorrido(j, bits, ladoDe, nc = MOD.NC, x0 = xN(0), px = MOD.PX, term = true) {
  const T = [];
  const yt = (j - (MOD.NW - 1) / 2) * 0.00022, xl = x0 - px / 2 - (term ? MOD.MX - px / 2 : px * 0.6), xr = x0 + (nc - 0.5) * px + (term ? MOD.MX - px / 2 : px * 0.6);
  T.push([xl - 0.004, xl, term ? yt : slotY(j), term ? 0 : slotZ(j)]);
  for (let i = 0; i < nc; i++) { const x = x0 + i * px, b = bits(i); T.push([x - PLAT, x + PLAT, b ? slotY(j) : rodeaY(j, ladoDe(i)), slotZ(j)]); }
  T.push([xr, xr + 0.004, term ? yt : slotY(j), term ? 0 : slotZ(j)]);
  return T;
}
function muestrear(T, paso) {
  const out = [], x0 = T[0][0], x1 = T[T.length - 1][1]; let s = 0;
  for (let x = x0; x <= x1 + 1e-9; x += paso) {
    while (s < T.length - 1 && x > T[s][1]) { if (x < T[s + 1][0]) break; s++; }
    let y, z; const a = T[s];
    if (x <= a[1] || s === T.length - 1) { y = a[2]; z = a[3]; }
    else { const b = T[s + 1], k = sm(x, a[1], b[0]); y = lerp(a[2], b[2], k); z = lerp(a[3], b[3], k); }
    out.push(V(x, y, z));
  }
  return out;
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
  // núcleos de ferrita (uno por instancia), inclinados a un lado y a otro
  const nN = MOD.NF * MOD.NC, nuc = new THREE.InstancedMesh(geoNucleo(alto ? 36 : 20), M.ferrita, nN), o3 = new THREE.Object3D();
  for (let r = 0, k = 0; r < MOD.NF; r++) for (let i = 0; i < MOD.NC; i++, k++) {
    o3.position.set(xN(i), yF(r), 0); o3.rotation.set(0, (i % 2 ? -1 : 1) * NUC.INC, 0); o3.updateMatrix(); nuc.setMatrixAt(k, o3.matrix);
  }
  nuc.castShadow = nuc.receiveShadow = true; G.add(nuc);
  // los hilos de cobre: en cada fila, NW hilos que pasan por dentro (1) o por fuera (0) de cada núcleo
  const A = { pos: [], nor: [], idx: [] }, paso = MOD.PX / (alto ? 6 : 3), rs = alto ? 5 : 4;
  for (let r = 0; r < MOD.NF; r++) {
    const nh = o.hilos ? o.hilos[r] : MOD.NW;
    for (let j = 0; j < MOD.NW; j++) {
      if (j >= nh || (!alto && j % 2)) continue;
      tuboEn(muestrear(recorrido(j, i => bit(r, j, i), i => lado(r, j, i)), paso).map(p => p.add(V(0, yF(r), 0))), HR, rs, A);
    }
  }
  const hil = new THREE.Mesh(geoDeArrays(A), M.cobre); hil.castShadow = true; hil.receiveShadow = true; G.add(hil);
  // tapa con bisagra arriba (oculta salvo que se pida): chapa cepillada con reborde y cuatro tornillos
  const piv = new THREE.Group(), RIM = 0.0075; piv.position.set(0, MH / 2, MOD.ESP / 2 + RIM + 0.0004); G.add(piv);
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
  // 1) mares (elipses con borde irregular): [lat, lon, semieje E-O, semieje N-S (grados), giro (grados), oscuridad]
  const MARES = [
    [33, -16, 19, 17, 0, 1], [28, 17.5, 11, 10, 0, 0.95], [9, 27, 12, 8, 30, 1], [2, 36, 8, 6, 0, 1], [17, 59, 9.5, 8, 0, 1.05],
    [-6, 51, 8, 13, 15, 0.95], [-15, 35, 6, 6, 0, 0.9], [-20, -17, 12, 9, 0, 0.9], [-24, -39, 7, 7, 0, 0.95], [-10, -23, 6, 6, 0, 0.8],
    [13, 4, 5, 4, 0, 0.85], [8, -31, 9, 6, 0, 0.8], [20, -55, 20, 26, 10, 0.95], [0, -48, 14, 12, 0, 0.9], [38, -45, 14, 12, 0, 0.9],
    [-5, -60, 10, 9, 0, 0.85], [56, -28, 16, 4, 0, 0.85], [57, 8, 20, 4.5, 0, 0.85], [55, 36, 12, 3.5, -10, 0.8],
    [-46, 91, 8, 6, 0, 0.6], [-1, 87, 6, 6, 0, 0.7], [13, 86, 5, 5, 0, 0.6], [2, 2, 3, 2.5, 0, 0.7], [-5, -68.6, 2.8, 2.8, 0, 1.05],
    [51.6, -9.4, 1.6, 1.6, 0, 1.05], [27, -50, 4, 3, 0, 0.6],
  ];
  for (const [la, lo, ae, an, gi, k] of MARES) {
    const c = Math.cos(gi * D2), s = Math.sin(gi * D2), A = ae * D2, B = an * D2;
    zona(la * D2, lo * D2, Math.max(A, B) * 1.45, (i, d, dE, dN) => {
      const u = dE * c + dN * s, v = -dE * s + dN * c, rho = Math.hypot(u / A, v / B) + (n1[i] - 0.5) * 0.55 + (n2[i] - 0.5) * 0.12;
      mar[i] = Math.max(mar[i], k * (1 - sm(rho, 0.82, 1.08)));
    });
  }
  // 2) tierras altas y mares: albedo de base
  for (let i = 0; i < N; i++) {
    const m = Math.min(1, mar[i]);
    alb[i] = lerp(0.74 + 0.16 * (n1[i] - 0.5) + 0.1 * (n2[i] - 0.5), 0.40 + 0.08 * (n3[i] - 0.5) + 0.05 * (n2[i] - 0.5), m);
    alt[i] = -0.35 * m + 0.25 * (n1[i] - 0.5) * (1 - m);
  }
  // 3) cráteres: cuenco, borde levantado y eyecta; los jóvenes, con borde claro
  const crater = (la, lo, r, jov = 0, suelo = 0) => {
    const R = r * D2, D = 0.9 * Math.min(1, 0.35 + r * 0.25);
    zona(la * D2, lo * D2, R * 2.6, (i, d) => {
      const p = d / R;
      if (p < 1) alt[i] += -D * (1 - p * p) * (suelo ? 0.5 : 1) + D * 0.25 * Math.exp(-(((p - 1) / 0.16) ** 2));
      else alt[i] += D * 0.25 * Math.exp(-(((p - 1) / 0.16) ** 2)) + D * 0.08 * Math.exp(-(p - 1) * 2.2);
      if (jov) alb[i] += jov * 0.22 * Math.exp(-(((p - 1) / 0.35) ** 2)) + (p < 1 ? jov * 0.1 : 0) + (p > 1 ? jov * 0.07 * Math.exp(-(p - 1) * 1.4) : 0);
      if (suelo && p < 0.92) alb[i] = lerp(alb[i], suelo, 0.6);
    });
  };
  for (let n = 0; n < 2600; n++) {
    const la = Math.asin(rnd(n * 3.17 + 0.5) * 2 - 1) / D2, lo = rnd(n * 7.91 + 0.2) * 360 - 180;
    const r = Math.min(4.5, 0.32 / Math.sqrt(Math.max(0.004, rnd(n * 1.37 + 0.9))));
    const i0 = Math.floor(yOf(la * D2)) * W + Math.floor(((xOf(lo * D2) % W) + W) % W);
    if (mar[i0] > 0.5 && rnd(n * 5.3) < 0.8) continue;
    crater(la, lo, r, rnd(n * 9.7) < 0.06 ? 0.5 + rnd(n * 2.2) * 0.5 : 0);
  }
  const NOMBRADOS = [[9.6, -20.1, 1.55, 0.9], [-43.3, -11.2, 1.45, 1.2], [8.1, -38, 0.55, 1.0], [23.7, -47.4, 0.6, 1.6], [-58.4, -14.4, 3.8, 0],
    [-8.9, 61, 2.2, 0.3], [-25.1, 60.4, 2.9, 0.1], [-11.4, 26.4, 1.7, 0.3], [-9.3, -1.9, 2.5, 0], [16.1, 46.8, 0.47, 1.2], [-31, -6, 1.3, 0.2], [44, 9, 1.2, 0.2]];
  for (const [la, lo, r, j] of NOMBRADOS) crater(la, lo, r, j);
  crater(51.6, -9.4, 1.6, 0, 0.3); crater(-5.2, -68.6, 2.8, 0, 0.32);
  // 4) rayos: Tycho, Copérnico, Kepler, Aristarco, Proclo
  const rayos = (la0, lo0, n, lmin, lmax, br, sem) => {
    for (let k = 0; k < n; k++) {
      const az = rnd(sem + k * 3.3) * 2 * PI, L = lerp(lmin, lmax, rnd(sem + k * 5.1)), w = (0.35 + rnd(sem + k * 7.7) * 0.6) * D2, b = br * (0.5 + rnd(sem + k * 2.9) * 0.5);
      const p0 = V(Math.cos(la0) * Math.sin(lo0), Math.sin(la0), Math.cos(la0) * Math.cos(lo0)), north = V(0, 1, 0).sub(p0.clone().multiplyScalar(p0.y)).normalize(), east = new THREE.Vector3().crossVectors(north, p0);
      const dir = north.clone().multiplyScalar(Math.cos(az)).add(east.clone().multiplyScalar(Math.sin(az)));
      for (let s = 1.5 * D2; s < L * D2; s += 0.35 * D2) {
        const p = p0.clone().multiplyScalar(Math.cos(s)).add(dir.clone().multiplyScalar(Math.sin(s))), la = Math.asin(p.y), lo = Math.atan2(p.x, p.z), f = b * (1 - s / (L * D2)) ** 1.3;
        zona(la, lo, w * 1.8, (i, d) => { alb[i] += f * Math.exp(-((d / w) ** 2)) * 0.5; });
      }
    }
  };
  rayos(-43.3 * D2, -11.2 * D2, 46, 12, 55, 0.35, 11); rayos(9.6 * D2, -20.1 * D2, 26, 6, 22, 0.28, 23); rayos(8.1 * D2, -38 * D2, 16, 4, 14, 0.26, 37);
  rayos(23.7 * D2, -47.4 * D2, 12, 3, 10, 0.25, 41); rayos(16.1 * D2, 46.8 * D2, 9, 4, 16, 0.25, 53);
  // 5) texturas: albedo (sRGB) y normales (este = +u, norte = +v)
  const cA = document.createElement('canvas'); cA.width = W; cA.height = H; const gA = cA.getContext('2d'), iA = gA.createImageData(W, H);
  for (let i = 0; i < N; i++) { const v = Math.pow(cl(alb[i] * 0.92), 1 / 2.2) * 255; iA.data[i * 4] = iA.data[i * 4 + 1] = iA.data[i * 4 + 2] = v; iA.data[i * 4 + 3] = 255; }
  gA.putImageData(iA, 0, 0);
  const cN = document.createElement('canvas'); cN.width = W; cN.height = H; const gN = cN.getContext('2d'), iN = gN.createImageData(W, H), dx = 2 * PI / W, dy = PI / H;
  for (let y = 0; y < H; y++) {
    const cla = Math.max(0.08, Math.cos(latY(y))), yu = Math.max(0, y - 1), yd = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const i = y * W + x, gx = (alt[y * W + (x + 1) % W] - alt[y * W + (x + W - 1) % W]) / (2 * dx * cla), gy = (alt[yu * W + x] - alt[yd * W + x]) / (2 * dy);
      const k = 0.012, nx = -gx * k, ny = -gy * k, l = Math.hypot(nx, ny, 1);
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
export function lunaCielo(S, o = {}) {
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
        float f = mix(mu0, ls, 0.75) * smoothstep(0.0, 0.08, mu0g + 0.02);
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

// ================================================================== MANOS (la piel de «los dedos», projects/dedos/web/src/13_skin.js)
// Una sola superficie suave: campo de distancias (falanges, metacarpos, almohadillas de la palma, pulgar y antebrazo) → malla con «marching
// cubes», con su esqueleto y los pesos (cada dedo se dobla por sus tres articulaciones). Aquí, más fina (mano de mujer) y con la manga.
const hash = x => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const HD = {
  F: [{ x: -0.30, y: 0.86, a: 5, L: [0.43, 0.26, 0.22], r: 0.083 }, { x: -0.1, y: 0.9, a: 0, L: [0.47, 0.30, 0.23], r: 0.086 },
      { x: 0.10, y: 0.87, a: -4, L: [0.44, 0.28, 0.22], r: 0.082 }, { x: 0.28, y: 0.79, a: -9, L: [0.35, 0.22, 0.20], r: 0.071 }],
  T: [[-0.24, 0.12, -0.04], [-0.44, 0.39, 0.01], [-0.565, 0.585, 0.045], [-0.65, 0.75, 0.065]], TR: [0.11, 0.097, 0.09, 0.079],
};
for (const d of HD.F) { const a = d.a * D2; d.u = [-Math.sin(a), Math.cos(a)]; const P = [[d.x, d.y]]; let s = 0; for (let j = 0; j < 3; j++) { s += j < 2 ? d.L[j] : d.L[2] - d.r * 0.8; P.push([d.x + d.u[0] * s, d.y + d.u[1] * s]); } d.P = P; }
function capP(a, b, ra, rb, zs) { const izs = 1 / zs, dx = b[0] - a[0], dy = b[1] - a[1], dz = ((b[2] || 0) - (a[2] || 0)) * izs; return { ax: a[0], ay: a[1], az: a[2] || 0, dx, dy, dz, ra, rb, izs, il2: 1 / (dx * dx + dy * dy + dz * dz) }; }
function capD(x, y, z, P) { const px = x - P.ax, py = y - P.ay, pz = (z - P.az) * P.izs; let h = (px * P.dx + py * P.dy + pz * P.dz) * P.il2; h = h < 0 ? 0 : h > 1 ? 1 : h;
  const qx = px - P.dx * h, qy = py - P.dy * h, qz = pz - P.dz * h; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (P.ra + (P.rb - P.ra) * h); }
function ellD(x, y, z, E) { const a = (x - E[0]) / E[3], b = (y - E[1]) / E[4], c = (z - E[2]) / E[5]; return (Math.sqrt(a * a + b * b + c * c) - 1) * E[6]; }
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function sphD(x, y, z, K) { const a = x - K[0], b = y - K[1], c = (z - K[2]) / K[4]; return Math.sqrt(a * a + b * b + c * c) - K[3]; }
const HP = (() => {
  const meta = HD.F.map(d => capP([d.x * 0.62 - 0.01, 0.16, 0.03], [d.x - d.u[0] * 0.03, d.y - d.u[1] * 0.03, 0.03], 0.078, d.r * 1.05, 1.0));
  const fing = HD.F.map(d => [capP([...d.P[0], 0], [...d.P[1], 0], d.r, d.r * 0.92, 0.86), capP([...d.P[1], 0], [...d.P[2], 0], d.r * 0.92, d.r * 0.84, 0.86), capP([...d.P[2], 0], [...d.P[3], -d.r * 0.06], d.r * 0.84, d.r * 0.76, 0.86)]);
  const knk = HD.F.map(d => [[...d.P[1], 0.005, d.r * 0.95, 0.86], [...d.P[2], 0.004, d.r * 0.86, 0.86]]);
  const thumb = [0, 1, 2].map(j => capP(HD.T[j], HD.T[j + 1], HD.TR[j], HD.TR[j + 1], 0.86));
  const ell = [[-0.03, 0.47, -0.03, 0.35, 0.4, 0.11], [-0.24, 0.27, -0.07, 0.14, 0.2, 0.11], [0.25, 0.32, -0.05, 0.09, 0.3, 0.095]].map(e => [...e, Math.min(e[3], e[4], e[5])]);
  const arm = capP([0, 0.16, 0], [0.02, -2.2, 0], 0.235, 0.27, 0.66);
  return { meta, fing, knk, thumb, ell, arm };
})();
function sdPalm(x, y, z) { let p = capD(x, y, z, HP.meta[0]); for (let i = 1; i < 4; i++) p = smin(p, capD(x, y, z, HP.meta[i]), 0.1); for (const e of HP.ell) p = smin(p, ellD(x, y, z, e), 0.1); return smin(p, capD(x, y, z, HP.arm), 0.16); }
function sdFinger(x, y, z, i) { const F = HP.fing[i]; let f = Math.min(capD(x, y, z, F[0]), capD(x, y, z, F[1]), capD(x, y, z, F[2])); for (const K of HP.knk[i]) f = smin(f, sphD(x, y, z, K), 0.03); return f; }
function sdThumb(x, y, z) { return Math.min(capD(x, y, z, HP.thumb[0]), capD(x, y, z, HP.thumb[1]), capD(x, y, z, HP.thumb[2])); }
const WEB = capP([-0.42, 0.36, -0.01], [-0.28, 0.66, 0.0], 0.045, 0.04, 0.7);
function sdHand(x, y, z) { let d = smin(sdPalm(x, y, z), capD(x, y, z, WEB), 0.09); for (let i = 0; i < 4; i++) d = smin(d, sdFinger(x, y, z, i), 0.05); return smin(d, sdThumb(x, y, z), 0.07); }
const MC_E = [[0, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 0], [0, 0, 1, 1], [0, 0, 0, 2], [1, 0, 0, 2], [1, 1, 0, 2], [0, 1, 0, 2]];
let HAND_GEO = null;
const HAND_Y0 = -0.75;
function handGeo() {
  if (HAND_GEO) return HAND_GEO;
  const h = 0.0085, x0 = -0.84, y0 = HAND_Y0, z0 = -0.25, nx = Math.ceil((0.52 - x0) / h) + 1, ny = Math.ceil((1.9 - y0) / h) + 1, nz = Math.ceil((0.25 - z0) / h) + 1;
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
  const base = new THREE.Color(0xd3a491), red = new THREE.Color(0xcc8678), pale = new THREE.Color(0xdcb5a4), cc = new THREE.Color();
  const ssm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let v = 0; v < n; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const gx = sdHand(x + e, y, z) - sdHand(x - e, y, z), gy = sdHand(x, y + e, z) - sdHand(x, y - e, z), gz = sdHand(x, y, z + e) - sdHand(x, y, z - e), gl = Math.hypot(gx, gy, gz) || 1;
    N[v * 3] = gx / gl; N[v * 3 + 1] = gy / gl; N[v * 3 + 2] = gz / gl;
    UV[v * 2] = x * 1.6 + z * 0.7; UV[v * 2 + 1] = y * 1.6;
    let best = sdPalm(x, y, z), part = -1; for (let i = 0; i < 4; i++) { const d = sdFinger(x, y, z, i); if (d < best) { best = d; part = i; } } { const d = sdThumb(x, y, z); if (d < best) { best = d; part = 4; } }
    let w = [1, 0, 0, 0], b = [0, 0, 0, 0]; cc.copy(base);
    if (part >= 0 && part < 4) { const d = HD.F[part], s = (x - d.x) * d.u[0] + (y - d.y) * d.u[1];
      const w0 = ssm(-0.05, 0.06, s), w1 = ssm(d.L[0] - 0.035, d.L[0] + 0.035, s), w2 = ssm(d.L[0] + d.L[1] - 0.03, d.L[0] + d.L[1] + 0.03, s);
      const bi = 1 + part * 3; b = [0, bi, bi + 1, bi + 2]; w = [1 - w0, w0 * (1 - w1), w0 * w1 * (1 - w2), w0 * w1 * w2];
      const kn = Math.max(Math.exp(-(((s - d.L[0]) / 0.035) ** 2)), Math.exp(-(((s - d.L[0] - d.L[1]) / 0.03) ** 2)) * 0.8, Math.exp(-((s / 0.045) ** 2)) * 0.6) * ssm(0.035, 0.075, z);
      const tip = ssm(d.L[0] + d.L[1] + d.L[2] * 0.45, d.L[0] + d.L[1] + d.L[2], s);
      cc.lerp(red, cl(kn * 0.35 + tip * 0.35));
    } else if (part === 4) { const A = HD.T[1], B = HD.T[2], ux = B[0] - A[0], uy = B[1] - A[1], ul = Math.hypot(ux, uy), s = ((x - A[0]) * ux + (y - A[1]) * uy) / ul;
      const w1 = ssm(-0.04, 0.05, s), w2 = ssm(ul - 0.03, ul + 0.03, s); b = [0, 13, 14, 0]; w = [1 - w1, w1 * (1 - w2), w1 * w2, 0];
      cc.lerp(red, ssm(ul + 0.05, ul + 0.2, s) * 0.35);
    } else { cc.lerp(pale, ssm(-0.1, 0.12, z) * 0.2 * ssm(0.1, 0.6, y)); }
    COL[v * 3] = cc.r; COL[v * 3 + 1] = cc.g; COL[v * 3 + 2] = cc.b;
    for (let m = 0; m < 4; m++) { SI[v * 4 + m] = b[m]; SW[v * 4 + m] = w[m]; }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(COL, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  HAND_GEO = g; return g;
}
let SKM = null;
function matsMano() {
  if (SKM) return SKM;
  const map = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) { const x = hash(i * 1.3) * w, y = hash(i * 2.7) * h, r = 1 + hash(i * 4.1) * 5; g.fillStyle = hash(i * 7.7) > 0.5 ? 'rgba(150,78,58,0.045)' : 'rgba(255,222,200,0.09)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    for (let i = 0; i < 2100; i++) { g.fillStyle = 'rgba(110,50,38,0.06)'; g.fillRect(hash(i * 9.1) * w, hash(i * 3.9) * h, 1.1, 1.1); } });
  const nail = canvasTex(64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#e6bfb2'); gr.addColorStop(0.16, '#e0aa9c'); gr.addColorStop(0.8, '#e3ae9f'); gr.addColorStop(0.9, '#efd6cc'); gr.addColorStop(1, '#f4e4dc'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  SKM = {
    piel: new THREE.MeshPhysicalMaterial({ map, vertexColors: true, roughness: 0.55, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xf2b9a2), emissive: 0x3a1208, emissiveIntensity: 0.08 }),
    una: new THREE.MeshPhysicalMaterial({ map: nail, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
  };
  return SKM;
}
// manga de blusa de los sesenta (algodón blanco roto) con el puño abotonado y pliegues
let MANGA = null;
function geoManga() {
  if (MANGA) return MANGA;
  const L = 4.2, n = 48, m = 60, P = [], UV = [], I = [];
  for (let j = 0; j <= m; j++) {
    const t = j / m, y = -0.08 - t * L, puno = t < 0.07, rr = puno ? 0.33 : 0.37 + 0.05 * sm(t, 0.07, 0.4);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI, fold = puno ? 0.004 * Math.sin(a * 9) : 0.035 * Math.sin(a * 3 + y * 7.0 + Math.sin(y * 3.1) * 2) * sm(t, 0.08, 0.2) + 0.02 * Math.sin(a * 5 - y * 11) + 0.012 * Math.sin(a * 11 + y * 5);
      const r = rr + fold;
      P.push(Math.cos(a) * r, y, Math.sin(a) * r * 0.78); UV.push(i / n, t);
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
  const tq = (A, B) => { const y = V(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), z = V(-0.7, 0, 0.72).normalize(); const x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const t1 = new THREE.Bone(), t2 = new THREE.Bone(), q1 = tq(HD.T[1], HD.T[2]), q2 = tq(HD.T[2], HD.T[3]);
  t1.position.set(...HD.T[1]); t1.quaternion.copy(q1); root.add(t1); t2.position.copy(V(...HD.T[2]).sub(V(...HD.T[1])).applyQuaternion(q1.clone().invert())); t2.quaternion.copy(q1.clone().invert().multiply(q2)); t1.add(t2); bones.push(t1, t2);
  const mesh = new THREE.SkinnedMesh(geo, M.piel); mesh.add(root); g.add(mesh);
  g.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  // antebrazo (sigue al corte del campo) y manga
  { const ya = HAND_Y0, x0 = 0.02 * (0.16 - ya) / 2.36, r0 = 0.235 + 0.035 * (0.16 - ya) / 2.36;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0 + 0.03, 2.4, 48, 1, true), M.piel); arm.scale.z = 0.66; arm.position.set(x0, ya - 1.2, 0); arm.receiveShadow = true; g.add(arm);
    const c = arm.geometry.attributes.position.count, col = new Float32Array(c * 3), cc = new THREE.Color(0xd3a491); for (let i = 0; i < c; i++) { col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; } arm.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mg = new THREE.Mesh(geoManga(), matManga); mg.position.x = 0.01; mg.castShadow = true; mg.receiveShadow = true; g.add(mg); }
  // uñas
  const nailMesh = (r, L2) => { const geo2 = new THREE.CylinderGeometry(r * 0.74, r * 0.78, L2 * 0.66, 20, 1, true, -0.9, 1.8); geo2.scale(1, 1, 0.92); const nm = new THREE.Mesh(geo2, M.una); nm.position.y = L2 * 0.6; return nm; };
  fingers.forEach(F => { const nm = nailMesh(F.r, F.L[2]); F.bones[2].add(nm); F.nail = nm; });
  { const nm = nailMesh(HD.TR[2] * 0.98, 0.2); nm.position.y = 0.1; t2.add(nm); }
  g.userData = { fingers, thumb: { bones: [t1, t2] }, mesh, izq };
  return g;
}
// pose: flexión de cada dedo por el nudillo ([pulgar, índice, corazón, anular, meñique], rad) y separación (rad)
function posaMano(h, ang, sep = []) {
  h.userData.fingers.forEach((f, i) => { const a = ang[i + 1] || 0; f.bones[0].rotation.x = -a; f.bones[1].rotation.x = -a * 0.8; f.bones[2].rotation.x = -a * 0.55; f.bones[0].rotation.z = f.d.a * D2 + (sep[i + 1] || 0); });
  const [t1, t2] = h.userData.thumb.bones, a = ang[0] || 0; t1.rotation.order = 'XYZ';
  t1.quaternion.copy(t1.userData.q0 || (t1.userData.q0 = t1.quaternion.clone())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-a * 0.7, 0, sep[0] || 0)));
  t2.rotation.x = 0; t2.quaternion.copy(t2.userData.q0 || (t2.userData.q0 = t2.quaternion.clone())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-a * 0.6, 0, 0)));
}
// coloca la mano (en el espacio de su padre): dedos hacia F, dorso hacia B, y el punto de referencia ref(h) (mundo) en el sitio p
function colocaMano(h, p, F, B, ref) {
  const Y = F.clone().normalize(), Z = B.clone().sub(Y.clone().multiplyScalar(B.dot(Y))).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
  h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); h.position.set(0, 0, 0); h.updateWorldMatrix(true, true);
  const r = ref(h), par = h.parent; if (par) par.worldToLocal(r);
  h.position.copy(p).sub(r); h.updateMatrixWorld(true);
}
// yemas (mundo) del índice y del pulgar
const yemaIndice = h => h.userData.fingers[0].bones[2].localToWorld(V(0, h.userData.fingers[0].L[2] * 0.62, -h.userData.fingers[0].r * 0.75));
const yemaPulgar = h => h.userData.thumb.bones[1].localToWorld(V(0, 0.13, -0.06));
const pinza = h => yemaIndice(h).add(yemaPulgar(h)).multiplyScalar(0.5);

// ================================================================== EL TALLER
// mesa: tablero a YB; pared con la ventana en z = ZP; el módulo de pie en su soporte con el frente hacia +z (hacia la tejedora)
const YB = 0.74, ZP = -0.62, VEN = { x0: -0.66, x1: 0.66, y0: 0.93, y1: 2.21, nx: 4, ny: 4 };
const POS_MOD = V(0, YB + 0.032 + MH / 2, -0.17);
const FILA_H = 7;                                    // fila de arriba: la que se está tejiendo
let G, GT, GA, GL, MODT, AGUJA, HILO_A, MANO_D, MANO_I, ESPEJO, LUNA_V, LUCES = {}, CIELO_U, MODL, ANI = {};
function salaTaller(S) {
  const T = texturas(), R = S.R, g = new THREE.Group();
  // pared pintada (yeso) con el hueco de la ventana; alféizar
  const pared = R.pbr('hormigon', { sinColor: true, color: 0xaeb5a6, rough: 0.92, normal: 0.25, rep: [3, 3] });
  const caja = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; R.uvMundo(b.geometry, 0.8); g.add(b); return b; };
  const ZW = ZP - 0.1;
  caja(VEN.x0 + 2.6, 3.2, 0.2, pared, (VEN.x0 - 2.6) / 2, 1.6, ZW); caja(2.6 - VEN.x1, 3.2, 0.2, pared, (VEN.x1 + 2.6) / 2, 1.6, ZW);
  caja(VEN.x1 - VEN.x0, VEN.y0, 0.2, pared, 0, VEN.y0 / 2, ZW); caja(VEN.x1 - VEN.x0, 3.2 - VEN.y1, 0.2, pared, 0, (VEN.y1 + 3.2) / 2, ZW);
  const alf = new THREE.MeshStandardMaterial({ color: 0x9aa093, roughness: 0.7 });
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
  // suelo de terrazo oscuro (por si se ve)
  const suelo = R.pbr('hormigon', { sinColor: true, color: 0x4a4d4a, rough: 0.6, rep: [4, 4] });
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), suelo); sl.rotation.x = -PI / 2; sl.position.set(0, 0, 0.6); sl.receiveShadow = true; g.add(sl);
  // soporte del módulo: base de fundición pintada (martelé) y dos columnas de aluminio con sus pomos
  const mart = new THREE.MeshStandardMaterial({ color: 0x5d6862, roughness: 0.45, metalness: 0.5, normalMap: T.marN, normalScale: new THREE.Vector2(0.4, 0.4) });
  const base = new THREE.Mesh(ext((() => { const s = new THREE.Shape(), a = MW / 2 + 0.035, b = 0.055; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b); return s; })(), 0.016, 0.003, 3, 4, 0.6), mart);
  base.rotation.x = -PI / 2; base.position.set(POS_MOD.x, YB + 0.003, POS_MOD.z); base.castShadow = base.receiveShadow = true; g.add(base);
  const aluS = new THREE.MeshStandardMaterial({ color: 0xc2c5c8, metalness: 1, roughness: 0.35 });
  for (const sx of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.018, MH * 0.75, 0.026), aluS); c.position.set(POS_MOD.x + sx * (MW / 2 + 0.009), YB + 0.022 + MH * 0.375, POS_MOD.z); c.castShadow = c.receiveShadow = true; g.add(c);
    const po = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 24), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5 })); po.rotation.z = PI / 2; po.position.set(POS_MOD.x + sx * (MW / 2 + 0.024), YB + 0.022 + MH * 0.55, POS_MOD.z); po.castShadow = true; g.add(po);
  }
  const ran = new THREE.Mesh(new THREE.BoxGeometry(MW + 0.01, 0.012, 0.03), aluS); ran.position.set(POS_MOD.x, YB + 0.025, POS_MOD.z); ran.castShadow = ran.receiveShadow = true; g.add(ran);
  // bobina de hilo de cobre
  const bob = new THREE.Group(); bob.position.set(0.21, YB, -0.02); g.add(bob);
  const pl = new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.4 });
  for (const y of [0.002, 0.05]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 40), pl); f.position.y = y; f.castShadow = f.receiveShadow = true; bob.add(f); }
  const cob = new THREE.MeshPhysicalMaterial({ color: 0xd98a5c, metalness: 1, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, normalMap: T.bobN, normalScale: new THREE.Vector2(0.6, 0.6) });
  const wnd = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.044, 48, 1, true), cob); wnd.position.y = 0.026; wnd.castShadow = true; bob.add(wnd);
  // flexo de los sesenta: base, brazo y pantalla cónica esmaltada
  const fx = new THREE.Group(); fx.position.set(-0.34, YB, -0.02); g.add(fx);
  const esm = new THREE.MeshStandardMaterial({ color: 0x33453b, roughness: 0.35, metalness: 0.2 });
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 40), esm); fb.position.y = 0.0125; fb.castShadow = true; fx.add(fb);
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 12), aluS); arm1.position.set(0.02, 0.18, 0); arm1.rotation.z = -0.25; fx.add(arm1);
  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.26, 12), aluS); arm2.position.set(0.13, 0.36, -0.03); arm2.rotation.z = -1.2; fx.add(arm2);
  const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.075, 0.12, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x33453b, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide }));
  pant.position.set(0.24, 0.40, -0.06); pant.lookAt(fx.worldToLocal(POS_MOD.clone().add(V(0, 0.15, 0.1)))); pant.rotateX(-PI / 2); fx.add(pant);
  return g;
}
// cielo de noche (degradado) + silueta de tejados lejos + la Luna
function cieloTaller(S) {
  const g = new THREE.Group();
  CIELO_U = { arriba: { value: new THREE.Color(0.0016, 0.0022, 0.0042) }, horiz: { value: new THREE.Color(0.012, 0.016, 0.026) }, k: { value: 1 } };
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
// la aguja hueca (acero, punta biselada, agujero) con el hilo que asoma por la punta: punta en el origen, hacia −x
const AG = { L: 0.095, R: 0.00036, Ri: 0.0002 };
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
  MODT = moduloCuerdas(S, 'alto', { abierto: true, hilos: [32, 32, 32, 32, 32, 32, 26, 12] }); MODT.position.copy(POS_MOD); GT.add(MODT);
  // aguja + hilo que se está tejiendo
  AGUJA = aguja(); GT.add(AGUJA);
  HILO_A = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.3, HR * 1.3, 1, 8, 1), MODT.userData.mats.cobre); HILO_A.castShadow = true; GT.add(HILO_A);
  // manos (izquierda = derecha en un espejo) con manga de algodón
  const tela = S.R.pbr('tela_traje', { sinColor: true, color: 0xe6e1d6, rough: 0.95, normal: 0.6, rep: [5, 9] });
  MANO_D = manoReal(S, false, tela); MANO_D.scale.setScalar(0.093); GT.add(MANO_D);
  ESPEJO = new THREE.Group(); ESPEJO.scale.x = -1; GT.add(ESPEJO);
  MANO_I = manoReal(S, true, tela); MANO_I.scale.setScalar(0.093); ESPEJO.add(MANO_I);
  // luces del taller (de noche): el flexo cálido con sombra, el contraluz frío de la Luna por la ventana y un relleno suave
  const fl = new THREE.SpotLight(0xffd9ae, 3.2, 0, 0.55, 0.8, 2); fl.position.set(-0.16, YB + 0.40, 0.04); fl.target.position.copy(POS_MOD).add(V(0.0, 0.03, 0.0));
  fl.castShadow = true; fl.shadow.mapSize.set(2048, 2048); fl.shadow.bias = -0.00006; fl.shadow.normalBias = 0.0012; fl.shadow.camera.near = 0.08; fl.shadow.camera.far = 1.6; fl.shadow.radius = 3;
  GT.add(fl, fl.target);
  const lu = new THREE.DirectionalLight(0xb3c3e2, 1.1); lu.position.copy(POS_MOD).add(V(0.25, 1.1, -2.2)); lu.target.position.copy(POS_MOD); GT.add(lu, lu.target);
  const rel = new THREE.SpotLight(0xe9edf3, 0.9, 0, 0.7, 0.95, 2); rel.position.set(0.45, YB + 0.18, 0.55); rel.target.position.copy(POS_MOD); GT.add(rel, rel.target);
  LUCES = { fl, lu, rel };
  GA = new THREE.Group(); GA.visible = false; G.add(GA);
  GL = new THREE.Group(); GL.visible = false; G.add(GL);
  ANI.metales = [MODT.userData.mats.cobre, MODT.userData.mats.alu, MODT.userData.mats.acero, MODT.userData.mats.estano, AGUJA.children[0].material];
  return { G };
}
// reflejos más fuertes solo en los metales (el resto de la sala, con el entorno muy bajo: es de noche)
function brilloMetales(S, ent, opc, k) {
  const e = S.entorno(ent, opc); if (!e) return;
  for (const m of ANI.metales) { if (m.envMap !== e.env) { m.envMap = e.env; m.needsUpdate = true; } m.envMapIntensity = k; m.envMapRotation.set(0, opc.rot || 0, 0); }
}

// ================================================================== TEJIDO (la aguja y el hilo en la fila de arriba; w = reloj del tejido, s)
// La aguja entra por la derecha y avanza hacia la izquierda por dentro de los núcleos de la fila de arriba, con el hilo asomando por la
// punta; la mano derecha la empuja (pinza de pulgar e índice) y la izquierda espera al otro lado para coger el hilo.
const HJ = 20;                                        // hueco del haz que ocupa el hilo nuevo
const VAG = 0.0022;                                   // la aguja avanza 2,2 mm/s
function tejido(w) {
  const yr = POS_MOD.y + yF(FILA_H) + slotY(HJ), zr = POS_MOD.z + slotZ(HJ);
  const xp = POS_MOD.x + xN(15) - VAG * w;            // punta de la aguja
  AGUJA.position.set(xp, yr, zr); AGUJA.rotation.set(0, 0, 0);
  HILO_A.position.set(xp - 0.00125, yr, zr); HILO_A.rotation.set(0, 0, PI / 2); HILO_A.scale.set(1, 0.0025, 1);
  return { xp, yr, zr };
}
// poses de las manos (ajustables desde el laboratorio con LAB.manos)
const POSE = {
  D: { ang: [0.5, 0.55, 1.0, 1.25, 1.4], sep: [0.1, 0.05, -0.02, -0.05, -0.08], F: [-0.55, 0.2, -0.8], B: [0.3, 0.92, -0.05], dx: 0.022, dz: 0.0 },
  I: { ang: [0.35, 0.35, 0.9, 1.1, 1.25], sep: [0.2, 0.05, 0, -0.04, -0.08], F: [0.55, 0.2, -0.8], B: [-0.3, 0.92, -0.05], dx: -0.02, dz: 0.004 },
};
function posaManos(w, tj) {
  const L = (typeof window !== 'undefined' && window.LAB && window.LAB.manos) || {};
  const PD = { ...POSE.D, ...(L.D || {}) }, PI_ = { ...POSE.I, ...(L.I || {}) };
  posaMano(MANO_D, PD.ang, PD.sep);
  colocaMano(MANO_D, V(tj.xp + PD.dx, tj.yr, tj.zr + PD.dz), V(...PD.F), V(...PD.B), pinza);
  posaMano(MANO_I, PI_.ang, PI_.sep);
  const pI = V(tj.xp + PI_.dx, tj.yr + 0.001, tj.zr + PI_.dz);
  colocaMano(MANO_I, V(-pI.x, pI.y, pI.z), V(-PI_.F[0], PI_.F[1], PI_.F[2]), V(-PI_.B[0], PI_.B[1], PI_.B[2]), pinza);   // en el espejo: x cambiada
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
function verTaller() { GT.visible = true; GA.visible = false; GL.visible = false; ANI.sala.visible = true; ANI.cielo.visible = true; }
const ENT_T = { int: 0.3, rot: 0.6 };
function retTaller(S, o = {}) { brilloMetales(S, 'nave', ENT_T, 1.1); return { entorno: 'nave', entornoOpc: ENT_T, rotulos: [], exposicion: 1.0, ...o }; }
// cámara del primer fotograma: a la altura de la fila de arriba, 14 cm delante, mirando un poco hacia arriba (la ventana y la Luna), con su
// deriva lenta (w en s)
function camCerca(w) {
  const f = POS_MOD.clone().add(V(xN(15), yF(FILA_H), 0)), c = f.clone().add(V(0.004, -0.003, 0.14)), d = V(-0.03, 0.085, -1).normalize();
  c.add(V(-0.0012 * w, 0.0002 * w, -0.0024 * w));
  return { p: c, m: c.clone().addScaledVector(d, 0.5), fov: 44 };
}
// cámara apartada (por encima del hombro derecho de la tejedora): el módulo entero y las dos manos
function camLejos() { return { p: POS_MOD.clone().add(V(0.11, 0.16, 0.44)), m: POS_MOD.clone().add(V(-0.008, 0.004, -0.03)), fov: 44 }; }
function mezclaCam(S, A, B, k) { ponCamara(S, lerpV(A.p, B.p, k), lerpV(A.m, B.m, k), lerp(A.fov, B.fov, k)); }
// la Luna grande detrás de la ventana: 16° sobre el horizonte vista desde la mesa, 12° de diámetro aparente
function ponLuna(elev = 16, diam = 12, az = -3) {
  const c = POS_MOD.clone().add(V(0.0, 0.03, 0.14)), d = V(Math.sin(az * D2) * Math.cos(elev * D2), Math.sin(elev * D2), -Math.cos(az * D2) * Math.cos(elev * D2)), D = 45;
  LUNA_V.position.copy(c).addScaledVector(d, D); LUNA_V.scale.setScalar(D * Math.tan(diam / 2 * D2));
  LUNA_V.rotation.set(0, 0, 0); LUNA_V.lookAt(c);   // la cara visible (+z local) hacia el taller
  LUNA_V.userData.sol(V(-0.5, 0.12, 1).applyQuaternion(LUNA_V.quaternion)); LUNA_V.userData.brillo(1.2);
}

function planoGancho(S, tl, m, dur) {
  verTaller(); ponLuna();
  const tT = m.tejio ?? 2.24;
  const tj = tejido(tl); posaManos(tl, tj);
  const k = eo(cl((tl - tT) / Math.min(1.1, Math.max(0.5, dur - tT))));
  mezclaCam(S, camCerca(tl), camLejos(), k);
  return retTaller(S);
}
function planoFinal(S, tl, m, dur) {
  verTaller(); ponLuna();
  const w = tl - dur, tL = m.luna ?? 1.95;
  const tj = tejido(w); posaManos(w, tj);
  const k = eio(cl((tl - tL + 0.5) / Math.max(0.6, dur - tL + 0.5)));
  mezclaCam(S, camLejos(), camCerca(w), k);
  return retTaller(S);
}
function planoTejer(S, tl, m, dur) {
  verTaller(); ponLuna();
  const tj = tejido(tl + 3); posaManos(tl + 3, tj);
  mezclaCam(S, camLejos(), camLejos(), 0);
  return retTaller(S);
}
function planoAnillo(S, tl, m, dur) {
  verTaller(); ponLuna();
  const tj = tejido(tl); posaManos(tl, tj);
  mezclaCam(S, camCerca(tl), camCerca(tl), 0);
  return retTaller(S);
}
// laboratorio: las manos desde varios sitios (t = 0: cámara del primer fotograma; 1: de lado; 2: desde arriba; 3: desde atrás)
function planoPruebaManos(S, tl, m, dur, o) {
  verTaller(); ponLuna();
  const tj = tejido(0); posaManos(0, tj);
  const f = V(tj.xp + 0.01, tj.yr, tj.zr), v = Math.round(tl);
  const P = [camCerca(0).p, f.clone().add(V(0.0, 0.02, 0.2)), f.clone().add(V(0.02, 0.2, 0.06)), f.clone().add(V(0.16, 0.05, 0.12))][v] || camCerca(0).p;
  ponCamara(S, P, v === 0 ? camCerca(0).m : f, v === 0 ? 44 : 36);
  return retTaller(S);
}
