// «El ABS»: LA RUEDA DELANTERA, pieza a pieza y a su medida real (un coche normal: neumático 205/55 R16, llanta de 16" y disco de 280 mm).
// Ejes: centro de la rueda en el origen, eje de giro = z (la cara de fuera mira a +z), el coche avanza hacia +x. Unidades: metros.
//   neumático (perfil girado con 4 surcos, dibujo y letras en relieve en mapas de normales), llanta de aleación de 5 radios dobles,
//   disco ventilado (dos pistas con las rayas concéntricas del rectificado y 36 aletas), pinza flotante pintada con sus dos pastillas,
//   guardapolvo, mangueta, junta homocinética con la CORONA DENTADA (48 dientes) y el SENSOR de velocidad apuntando a los dientes.
// crearRueda(S, o) → { G, set(p), anclas } ; p = { giro, pinza (0 suelta – 1 aprieta), hueco (m), dir (giro del volante, rad),
//   despiece (0–1: neumático y llanta salen hacia fuera), sinRueda, mojado (0–1) }.
// build(S) / plano(S, nombre, tl, o): los planos de estudio «corona» y «gira» (ver historia.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = t => 1 - Math.pow(1 - cl(t), 3);
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const MED = { R: 0.316, RLL: 0.2032, ZD: -0.004, RD: 0.140, RDI: 0.088, TH: 0.024, DIENTES: 48, RCOR: 0.062, ZCOR: -0.098 };

// ------------------------------------------------------------------ utilidades
// superficie de revolución con UV a lo largo del perfil por longitud de arco: pts = [[r, z], …], n segmentos alrededor (eje z)
function torno(pts, n, v0 = 0, v1 = 1, cerrar = false) {
  const P = [], UV = [], I = [];
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1];
  for (let j = 0; j <= n; j++) {
    const a = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < pts.length; i++) { const [r, z] = pts[i]; P.push(r * c, r * s, z); UV.push(j / n, lerp(v0, v1, L[i] / tot)); }
  }
  const m = pts.length;
  for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, b = (j + 1) * m + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
// normal map a partir de una altura (Float32Array w×h, 0–1); repite en u (x) si wrap
function normalMap(h, w, H, k = 2, wrapX = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'), im = g.createImageData(w, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const xl = wrapX ? (x - 1 + w) % w : Math.max(0, x - 1), xr = wrapX ? (x + 1) % w : Math.min(w - 1, x + 1);
    const yu = Math.max(0, y - 1), yd = Math.min(H - 1, y + 1);
    const dx = (h[y * w + xr] - h[y * w + xl]) * k, dy = (h[yd * w + x] - h[yu * w + x]) * k;
    const nx = -dx, ny = dy, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = wrapX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t;
}
// desenfoque de caja simple (para redondear bordes de relieves)
function blur(h, w, H, r, wrapX = true) {
  const o = new Float32Array(h.length), t = new Float32Array(h.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { let xx = x + k; if (wrapX) xx = (xx + w) % w; else if (xx < 0 || xx >= w) continue; s += h[y * w + xx]; n++; } t[y * w + x] = s / n; }
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy < 0 || yy >= H) continue; s += t[yy * w + x]; n++; } o[y * w + x] = s / n; }
  return o;
}
// ruido de valor suave (para fundición, polvo de freno, óxido)
function ruido(w, H, esc, oct = 4, sem = 1) {
  const o = new Float32Array(w * H);
  for (let k = 0; k < oct; k++) {
    const f = esc * (1 << k), a = 1 / (1 << k), gw = Math.ceil(w / f) + 2, gh = Math.ceil(H / f) + 2, G = new Float32Array(gw * gh);
    for (let i = 0; i < G.length; i++) G[i] = rnd(i * 1.37 + k * 101 + sem * 977);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const fx = x / f, fy = y / f, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const g = (i, j) => G[(iy + j) * gw + ix + i];
      o[y * w + x] += a * lerp(lerp(g(0, 0), g(1, 0), sx), lerp(g(0, 1), g(1, 1), sx), sy);
    }
  }
  let mn = 1e9, mx = -1e9; for (const v of o) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - mn) / (mx - mn);
  return o;
}
function texGris(h, w, H, f = v => v, srgb = false, wrap = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'), im = g.createImageData(w, H);
  for (let i = 0; i < w * H; i++) { const v = f(h[i]); const [r, gg, b] = Array.isArray(v) ? v : [v, v, v]; im.data[i * 4] = r * 255; im.data[i * 4 + 1] = gg * 255; im.data[i * 4 + 2] = b * 255; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t;
}
// sector de corona (en el plano xy) como Shape: radios r0–r1, ángulos a0–a1 (rad)
function sector(r0, r1, a0, a1, n = 24) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); const p = [Math.cos(a) * r1, Math.sin(a) * r1]; i ? s.lineTo(...p) : s.moveTo(...p); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  return s;
}
const ext = (shape, prof, bisel = 0.002, seg = 3, cs = 24) => new THREE.ExtrudeGeometry(shape, { depth: prof, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: seg, curveSegments: cs });

// ------------------------------------------------------------------ texturas (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  // BANDA DE RODADURA: u = alrededor (64 pasos de dibujo), v = a lo ancho de la banda (de borde a borde)
  { const w = 2048, H = 512, h = new Float32Array(w * H).fill(1), P = 64;
    for (let y = 0; y < H; y++) {
      const z = (y / (H - 1)) * 2 - 1, az = Math.abs(z);   // −1…1 a lo ancho
      for (let x = 0; x < w; x++) {
        const u = (x / w) * P, f = u - Math.floor(u);
        // ranuras laterales en V (dibujo direccional): de los hombros hacia el surco exterior
        const inc = f - 0.55 * az;                          // inclinación
        const fm = inc - Math.floor(inc);
        if (az > 0.62 && fm < 0.10) h[y * w + x] = 0;       // hombros: ranura ancha
        if (az > 0.30 && az < 0.62 && fm > 0.48 && fm < 0.52) h[y * w + x] = 0.25;   // laminillas
        if (az < 0.24 && (fm > 0.22 && fm < 0.245)) h[y * w + x] = 0.3;              // laminillas del centro
        if (az > 0.96) h[y * w + x] = 1 - (az - 0.96) * 8;  // caída del hombro
      }
    }
    const hb = blur(h, w, H, 1);
    TX.banda = normalMap(hb, w, H, 3.0);
    const rr = ruido(512, 128, 6, 3, 3);
    TX.bandaRough = texGris(rr, 512, 128, v => 0.72 + 0.18 * v);
  }
  // FLANCO: u = alrededor, v = del talón (0) al hombro (1); letras en relieve (medida, «TUBELESS», «RADIAL»), protector de llanta y estrías finas
  { const w = 4096, H = 512, c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, w, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    // (el canvas tiene la fila 0 arriba = v alto = cerca del hombro; las letras van en la banda central del flanco)
    const fila = v => (1 - v) * H;
    g.font = '700 74px Arial'; for (const x of [0.12, 0.62]) g.fillText('205/55 R16 91V', x * w, fila(0.52));
    g.font = '700 40px Arial'; for (const x of [0.36, 0.86]) g.fillText('TUBELESS', x * w, fila(0.52));
    g.font = '700 36px Arial'; for (const x of [0.24, 0.74]) g.fillText('RADIAL', x * w, fila(0.36));
    g.fillRect(0, fila(0.135) - 7, w, 14);      // nervio protector de llanta
    g.fillRect(0, fila(0.83) - 2, w, 4);        // línea fina bajo el hombro
    const im = g.getImageData(0, 0, w, H).data, h = new Float32Array(w * H);
    for (let i = 0; i < w * H; i++) h[i] = im[i * 4] / 255 * 0.6;
    for (let y = 0; y < H; y++) { const e = 0.03 * Math.sin(y * 0.9); for (let x = 0; x < w; x++) h[y * w + x] += e; }   // estrías concéntricas finas
    TX.flanco = normalMap(blur(h, w, H, 1), w, H, 2.2);
  }
  // DISCO: rayas concéntricas del rectificado (cambian solo con el radio = v) y un poco de ruido
  { const w = 64, H = 1024, h = new Float32Array(w * H);
    let ph = 0; for (let y = 0; y < H; y++) { ph += 0.7 + rnd(y) * 0.6; const v = 0.5 + 0.5 * Math.sin(ph) * (0.6 + 0.4 * rnd(y * 3.1)); for (let x = 0; x < w; x++) h[y * w + x] = v * 0.35; }
    TX.disco = normalMap(h, w, H, 1.2);
    const r = new Float32Array(w * H); for (let y = 0; y < H; y++) { const v = rnd(y * 7.7); for (let x = 0; x < w; x++) r[y * w + x] = v; }
    TX.discoRough = texGris(blur(r, w, H, 2), w, H, v => 0.22 + 0.22 * v);
  }
  // FUNDICIÓN (pinza, mangueta, aletas del disco): grano fino
  { const w = 512, H = 512, n = ruido(w, H, 3, 3, 7);
    TX.fundicion = normalMap(n, w, H, 0.9);
    TX.oxido = texGris(ruido(w, H, 24, 4, 11), w, H, v => { const k = sm(v, 0.45, 0.8); return [lerp(0.28, 0.36, k), lerp(0.26, 0.18, k), lerp(0.24, 0.11, k)]; }, true);
    TX.oxidoRough = texGris(ruido(w, H, 18, 3, 13), w, H, v => 0.6 + 0.35 * v);
  }
  return TX;
}

// ------------------------------------------------------------------ materiales
function materiales() {
  const T = texturas();
  const goma = new THREE.MeshPhysicalMaterial({ color: 0x0e0e0f, roughness: 0.8, metalness: 0, normalMap: T.flanco, normalScale: new THREE.Vector2(1, 1), sheen: 0.25, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x1c1c1c) });
  const banda = new THREE.MeshPhysicalMaterial({ color: 0x0f0f10, roughness: 0.82, roughnessMap: T.bandaRough, metalness: 0, normalMap: T.banda, normalScale: new THREE.Vector2(1.4, 1.4), sheen: 0.2, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x1a1a1a) });
  const llanta = new THREE.MeshPhysicalMaterial({ color: 0xc4c7cb, metalness: 1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07 });
  const llantaDentro = new THREE.MeshStandardMaterial({ color: 0x5d5751, metalness: 0.7, roughness: 0.62, side: THREE.DoubleSide });   // polvo de freno
  const tornillo = new THREE.MeshStandardMaterial({ color: 0xb9bcbf, metalness: 1, roughness: 0.22 });
  const pista = new THREE.MeshStandardMaterial({ color: 0x9a9a97, metalness: 1, roughness: 0.34, roughnessMap: T.discoRough, normalMap: T.disco, normalScale: new THREE.Vector2(0.8, 0.8) });
  const hierro = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.oxido, metalness: 0.35, roughness: 0.85, roughnessMap: T.oxidoRough, normalMap: T.fundicion, normalScale: new THREE.Vector2(0.6, 0.6) });
  const pinza = new THREE.MeshPhysicalMaterial({ color: 0x7c1712, roughness: 0.45, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.28, normalMap: T.fundicion, normalScale: new THREE.Vector2(0.35, 0.35) });
  const acero = new THREE.MeshStandardMaterial({ color: 0x8d9094, metalness: 1, roughness: 0.42 });
  const forro = new THREE.MeshStandardMaterial({ color: 0x3a342f, metalness: 0.1, roughness: 0.92, normalMap: T.fundicion, normalScale: new THREE.Vector2(1.2, 1.2) });
  const negro = new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.2, roughness: 0.55, normalMap: T.fundicion, normalScale: new THREE.Vector2(0.3, 0.3) });
  const plastico = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.42, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.4 });
  const gomaFuelle = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.7, metalness: 0 });
  const corona = new THREE.MeshStandardMaterial({ color: 0xa5a6a6, metalness: 1, roughness: 0.3, normalMap: T.fundicion, normalScale: new THREE.Vector2(0.15, 0.15) });
  const pintNegra = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, metalness: 0.3, roughness: 0.6, normalMap: T.fundicion, normalScale: new THREE.Vector2(0.4, 0.4), side: THREE.DoubleSide });
  return { goma, banda, llanta, llantaDentro, tornillo, pista, hierro, pinza, acero, forro, negro, plastico, gomaFuelle, corona, pintNegra };
}

// ------------------------------------------------------------------ piezas
function neumatico(M) {
  // medio perfil (lado de fuera, z > 0) de la banda: [r, z]; los 4 surcos van en la geometría
  const crown = [[0.3160, 0.0], [0.3160, 0.0175], [0.3082, 0.0185], [0.3082, 0.0270], [0.3160, 0.0280], [0.3158, 0.0515], [0.3080, 0.0525], [0.3080, 0.0610], [0.3156, 0.0620], [0.3146, 0.0760], [0.3128, 0.0850]];
  const banda = [...crown.slice().reverse().map(([r, z]) => [r, -z]), ...crown.slice(1)];   // de −0,085 a +0,085
  const flanco = [[0.2128, 0.0868], [0.2172, 0.0928], [0.2236, 0.0990], [0.2322, 0.1040], [0.2452, 0.1068], [0.2622, 0.1080], [0.2802, 0.1066], [0.2932, 0.1036], [0.3022, 0.0996], [0.3086, 0.0936], [0.3128, 0.0850]];
  const N = 256;
  const gB = torno(banda, N);
  const gF = torno(flanco, N);   // fuera (z > 0); v: talón 0 → hombro 1
  const gI = torno(flanco.map(([r, z]) => [r, -z]).reverse(), N);   // dentro
  // (en el de dentro la v va al revés: se corrige para que las letras no salgan espejadas por dentro… da igual: casi no se ve)
  const G = new THREE.Group();
  const mB = new THREE.Mesh(gB, M.banda), mF = new THREE.Mesh(gF, M.goma), mI = new THREE.Mesh(gI, M.goma);
  M.banda.side = THREE.DoubleSide; M.goma.side = THREE.DoubleSide;
  for (const m of [mB, mF, mI]) { m.castShadow = true; m.receiveShadow = true; G.add(m); }
  return G;
}

function llanta(M) {
  const G = new THREE.Group();
  // aro (perfil de una llanta 16 × 6,5": pestañas, asientos del talón y el pozo)
  const out = [[0.2215, 0.0930], [0.2228, 0.0905], [0.2222, 0.0870], [0.2150, 0.0835], [0.2045, 0.0815], [0.2032, 0.0700], [0.2010, 0.0640], [0.1880, 0.0560], [0.1860, 0.0200], [0.1880, -0.0300], [0.2010, -0.0640], [0.2032, -0.0700], [0.2045, -0.0815], [0.2150, -0.0835], [0.2222, -0.0870], [0.2228, -0.0905], [0.2215, -0.0930]];
  const aro = new THREE.Mesh(torno(out, 160), M.llanta); aro.material = M.llanta;
  const aroIn = new THREE.Mesh(torno(out.map(([r, z]) => [r - 0.004, z]).reverse(), 160), M.llantaDentro);
  G.add(aro, aroIn);
  // labio exterior visto de frente (el borde mecanizado y brillante de la pestaña)
  // cara: 5 radios dobles con bisel, cóncavos (el centro hundido), unidos al aro por fuera
  const radios = [];
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const a0 = k * Math.PI * 2 / 5 + Math.PI / 2, da = s * 0.105;   // los dos brazos del radio se abren hacia fuera
    const sh = new THREE.Shape(), n = 14, pts = [], pts2 = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, r = lerp(0.064, 0.205, t), a = a0 + da * Math.pow(t, 0.8), wdt = lerp(0.0165, 0.0105, t) / r;   // medio ancho angular
      pts.push([Math.cos(a - wdt) * r, Math.sin(a - wdt) * r]); pts2.push([Math.cos(a + wdt) * r, Math.sin(a + wdt) * r]);
    }
    sh.moveTo(...pts[0]); for (const p of pts.slice(1)) sh.lineTo(...p); for (const p of pts2.reverse()) sh.lineTo(...p); sh.closePath();
    const g = ext(sh, 0.018, 0.0035, 3, 12);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); const t = cl((r - 0.064) / (0.205 - 0.064)); p.setZ(i, p.getZ(i) + 0.034 + 0.040 * Math.pow(t, 1.6)); }
    g.computeVertexNormals(); radios.push(g);
  }
  const mR = new THREE.Mesh(mergeGeometries(radios), M.llanta); G.add(mR);
  // centro: plato con 5 agujeros y tapa lisa (sin logotipo)
  const plato = torno([[0.030, 0.060], [0.050, 0.060], [0.068, 0.057], [0.076, 0.050], [0.078, 0.036], [0.074, 0.030]], 96);
  G.add(new THREE.Mesh(plato, M.llanta));
  const tapa = torno([[0.0, 0.066], [0.016, 0.0655], [0.026, 0.0635], [0.0305, 0.0605], [0.031, 0.056]], 64);
  G.add(new THREE.Mesh(tapa, new THREE.MeshPhysicalMaterial({ color: 0x2a2c2f, metalness: 0.6, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 })));
  // tornillos (cabeza hexagonal con arandela cónica), a 50 mm del centro (5 × 100)
  const tg = mergeGeometries([new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 6).rotateX(Math.PI / 2).translate(0, 0, 0.066), new THREE.CylinderGeometry(0.0085, 0.0115, 0.006, 24).rotateX(Math.PI / 2).translate(0, 0, 0.059)]);
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + Math.PI / 2 + Math.PI / 5; const m = new THREE.Mesh(tg, M.tornillo); m.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0); m.rotation.z = a; G.add(m); }
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}

function disco(M) {
  const G = new THREE.Group(), z0 = MED.ZD, R1 = MED.RD, R0 = MED.RDI;
  // pistas de frenado (caras brillantes) y canto de fundición
  const cara = (z, s) => { const g = new THREE.RingGeometry(R0, R1, 128, 1); if (s < 0) g.rotateY(Math.PI); g.translate(0, 0, z);
    // UV: v = radio (para las rayas concéntricas)
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, Math.atan2(p.getY(i), p.getX(i)) / 6.2832 + 0.5, (r - R0) / (R1 - R0)); }
    return g; };
  G.add(new THREE.Mesh(cara(z0 + 0.012, 1), M.pista), new THREE.Mesh(cara(z0 - 0.012, -1), M.pista));
  const canto = (zA, zB) => torno([[R1, zA], [R1 + 0.0004, (zA + zB) / 2], [R1, zB]], 128);
  G.add(new THREE.Mesh(canto(z0 + 0.012, z0 + 0.005), M.hierro), new THREE.Mesh(canto(z0 - 0.005, z0 - 0.012), M.hierro));
  // interior de las pistas (las caras de dentro, oscuras) y las 36 aletas de ventilación
  const dentro = (z, s) => { const g = new THREE.RingGeometry(R0 + 0.004, R1, 96, 1); if (s > 0) g.rotateY(Math.PI); g.translate(0, 0, z); return g; };
  G.add(new THREE.Mesh(dentro(z0 + 0.005, 1), M.hierro), new THREE.Mesh(dentro(z0 - 0.005, -1), M.hierro));
  const al = []; for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; al.push(new THREE.BoxGeometry(0.044, 0.0045, 0.0102).translate((R0 + R1) / 2 + 0.003, 0, 0).rotateZ(a).translate(0, 0, z0)); }
  G.add(new THREE.Mesh(mergeGeometries(al), M.hierro));
  // campana (el «sombrero» que se atornilla al buje) con su borde interior de fundición
  const camp = torno([[R0 + 0.001, z0 + 0.012], [0.086, z0 + 0.014], [0.081, z0 + 0.019], [0.079, 0.026], [0.077, 0.031], [0.070, 0.033], [0.036, 0.033], [0.034, 0.030]], 96);
  G.add(new THREE.Mesh(camp, M.hierro));
  const borde = torno([[R0 + 0.001, z0 - 0.012], [R0 - 0.002, z0 - 0.006], [R0 - 0.002, z0 + 0.006], [R0 + 0.001, z0 + 0.012]], 96);
  G.add(new THREE.Mesh(borde, M.hierro));
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}

// pinza flotante: centrada en el ángulo ac (atrás arriba), abarca ±span; pastillas a cada lado del disco
function pinza(M, ac = Math.PI * 0.83, span = 0.5) {
  const G = new THREE.Group(), z0 = MED.ZD, a0 = ac - span / 2, a1 = ac + span / 2;
  const P = new THREE.Group(); G.add(P);
  // dedos de fuera (lo que se ve entre los radios): sector con bisel, con una muesca en el centro
  const sh = sector(0.096, 0.153, a0 + 0.04, a1 - 0.04, 28);
  const dedos = new THREE.Mesh(ext(sh, 0.012, 0.0045, 3, 28), M.pinza); dedos.position.z = z0 + 0.0215; P.add(dedos);
  // puente por encima del canto del disco
  const puente = new THREE.Mesh(ext(sector(0.1445, 0.163, a0 + 0.05, a1 - 0.05, 28), 0.070, 0.005, 3, 28), M.pinza); puente.position.z = z0 - 0.042; P.add(puente);
  // cuerpo de dentro con el cilindro del pistón (54 mm)
  const cuerpo = new THREE.Mesh(ext(sector(0.092, 0.160, a0, a1, 28), 0.024, 0.005, 3, 28), M.pinza); cuerpo.position.z = z0 - 0.044; P.add(cuerpo);
  const ab = ac, rc = 0.124;
  const cil = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.030, 48, 1).rotateX(Math.PI / 2), M.pinza); cil.position.set(Math.cos(ab) * rc, Math.sin(ab) * rc, z0 - 0.058); P.add(cil);
  const tapa = new THREE.Mesh(new THREE.SphereGeometry(0.031, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.35), M.pinza); tapa.position.set(Math.cos(ab) * rc, Math.sin(ab) * rc, z0 - 0.073); P.add(tapa);
  // purgador y su capuchón, y los dos pasadores-guía con sus fuelles
  const pur = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.016, 16).rotateX(Math.PI / 2), M.acero); pur.position.set(Math.cos(ab + 0.12) * 0.152, Math.sin(ab + 0.12) * 0.152, z0 - 0.066); P.add(pur);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.007, 16).rotateX(Math.PI / 2), M.gomaFuelle); cap.position.copy(pur.position).add(V(0, 0, -0.010)); P.add(cap);
  for (const a of [a0 + 0.02, a1 - 0.02]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.010, 0.024, 20).rotateX(Math.PI / 2), M.gomaFuelle); f.position.set(Math.cos(a) * 0.105, Math.sin(a) * 0.105, z0 - 0.062); P.add(f);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6).rotateX(Math.PI / 2), M.acero); pin.position.copy(f.position).add(V(0, 0, -0.017)); P.add(pin);
  }
  // latiguillo: tubo de goma negra que sale del cuerpo hacia arriba, con su racor
  const pa = V(Math.cos(ab) * 0.150, Math.sin(ab) * 0.150, z0 - 0.070);
  const curva = new THREE.CatmullRomCurve3([pa, pa.clone().add(V(-0.01, 0.03, -0.03)), pa.clone().add(V(0.02, 0.10, -0.07)), pa.clone().add(V(0.06, 0.20, -0.08))]);
  P.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 48, 0.0062, 14), M.gomaFuelle));
  const racor = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.016, 6).rotateX(Math.PI / 2), M.acero); racor.position.copy(pa).add(V(0, 0, 0.004)); P.add(racor);
  // pastillas: chapa de acero + material de fricción, una a cada lado
  const pastilla = (lado) => {
    const g = new THREE.Group();
    const fr = new THREE.Mesh(ext(sector(0.097, 0.139, a0 + 0.06, a1 - 0.06, 24), 0.0085, 0.0012, 2, 24), M.forro);
    const ch = new THREE.Mesh(ext(sector(0.095, 0.142, a0 + 0.045, a1 - 0.045, 24), 0.0045, 0.0008, 2, 24), M.acero);
    if (lado > 0) { fr.position.z = 0; ch.position.z = 0.0085 + 0.0006; } else { fr.position.z = -0.0085; ch.position.z = -0.0085 - 0.0045 - 0.0006; }
    g.add(fr, ch); return g;
  };
  const pf = pastilla(1), pi = pastilla(-1); G.add(pf, pi);
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { G, cuerpo: P, pf, pi, ac };
}

// mangueta, guardapolvo, junta homocinética con la corona dentada, sensor y amortiguador (lo que se ve con la rueda quitada)
function trasera(M) {
  const G = new THREE.Group(), Rot = new THREE.Group(), z0 = MED.ZD;
  // guardapolvo: chapa fina abombada detrás del disco, con un hueco donde va la pinza
  const gp = torno([[0.060, z0 - 0.030], [0.120, z0 - 0.026], [0.146, z0 - 0.020], [0.150, z0 - 0.012]], 96);
  G.add(new THREE.Mesh(gp, M.pintNegra));
  // buje/rodamiento y mangueta (fundición oscura): cuerpo central + brazo hacia arriba (al amortiguador) y hacia abajo (rótula)
  const bujeC = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.050, 0.050, 48).rotateX(Math.PI / 2), M.hierro); bujeC.position.z = z0 - 0.050; G.add(bujeC);
  const brazo = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); return new THREE.Mesh(new THREE.TubeGeometry(c, 40, r, 16), M.hierro); };
  G.add(brazo([[0.0, 0.03, z0 - 0.06], [-0.01, 0.10, z0 - 0.075], [-0.015, 0.17, z0 - 0.085], [-0.02, 0.22, z0 - 0.09]], 0.020));
  G.add(brazo([[0.0, -0.03, z0 - 0.06], [0.0, -0.09, z0 - 0.07], [0.0, -0.135, z0 - 0.08]], 0.017));
  G.add(brazo([[0.02, 0.0, z0 - 0.06], [0.09, 0.0, z0 - 0.08], [0.15, -0.01, z0 - 0.09]], 0.013));   // brazo de la dirección
  // amortiguador (abrazadera y tubo) saliendo hacia arriba
  const amo = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 32), M.pintNegra); amo.position.set(-0.025, 0.39, z0 - 0.095); G.add(amo);
  const abr = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.07, 32), M.hierro); abr.position.set(-0.022, 0.235, z0 - 0.092); G.add(abr);
  // lo que gira: junta homocinética (campana) con la CORONA DENTADA y el palier con su fuelle de goma
  const jh = torno([[0.040, z0 - 0.072], [0.052, z0 - 0.080], [0.056, MED.ZCOR + 0.010], [0.055, MED.ZCOR - 0.012], [0.050, MED.ZCOR - 0.028], [0.036, MED.ZCOR - 0.040], [0.024, MED.ZCOR - 0.046]], 64);
  Rot.add(new THREE.Mesh(jh, M.acero));
  { const s = new THREE.Shape(), n = MED.DIENTES, r0 = 0.0565, r1 = MED.RCOR;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, d = Math.PI * 2 / n;
      const pts = [[a, r0], [a + d * 0.06, r1], [a + d * 0.46, r1], [a + d * 0.52, r0]];
      for (const [aa, rr] of pts) { const p = [Math.cos(aa) * rr, Math.sin(aa) * rr]; (k === 0 && aa === a) ? s.moveTo(...p) : s.lineTo(...p); } }
    s.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.050, 0, Math.PI * 2, true); s.holes.push(hole);
    const cor = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0005, bevelSegments: 1, curveSegments: 8 }), M.corona);
    cor.position.z = MED.ZCOR - 0.006; Rot.add(cor); Rot.userData.corona = cor; }
  const fu = []; for (let i = 0; i < 7; i++) fu.push([0.024 + (i % 2) * 0.008, MED.ZCOR - 0.048 - i * 0.012]);
  Rot.add(new THREE.Mesh(torno([[0.024, MED.ZCOR - 0.046], ...fu, [0.016, MED.ZCOR - 0.140]], 48), M.gomaFuelle));
  const pal = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.25, 24).rotateX(Math.PI / 2), M.acero); pal.position.z = MED.ZCOR - 0.26; Rot.add(pal);
  G.add(Rot);
  // SENSOR: cuerpo de plástico negro con su pletina atornillada a la mangueta; la punta a 1 mm de los dientes (radial, desde arriba y algo atrás)
  const as = Math.PI * 0.58, rs = MED.RCOR + 0.001;
  const sen = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.034, 32), M.plastico); cuerpo.position.y = 0.017; sen.add(cuerpo);
  const punta = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0078, 0.004, 32), M.acero); punta.position.y = 0.002; sen.add(punta);
  const plet = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.004, 0.016), M.plastico); plet.position.set(0.012, 0.026, 0); sen.add(plet);
  const torn = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 6), M.acero); torn.position.set(0.021, 0.030, 0); sen.add(torn);
  const cab = new THREE.CatmullRomCurve3([V(0, 0.034, 0), V(-0.004, 0.06, 0.004), V(0.02, 0.10, 0.02), V(0.06, 0.13, 0.03)]);
  sen.add(new THREE.Mesh(new THREE.TubeGeometry(cab, 32, 0.0032, 10), M.gomaFuelle));
  sen.position.set(Math.cos(as) * rs, Math.sin(as) * rs, MED.ZCOR); sen.rotation.z = as - Math.PI / 2;
  G.add(sen);
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { G, Rot, sensor: sen, as };
}

// ------------------------------------------------------------------ la rueda montada
export function crearRueda(S, o = {}) {
  const M = materiales();
  const G = new THREE.Group();          // gira con el volante (dir) alrededor de y
  const giro = new THREE.Group();       // lo que gira con la rueda (alrededor de z)
  const ruedaG = new THREE.Group();     // neumático + llanta (para el despiece)
  const neu = neumatico(M), ll = llanta(M); ruedaG.add(neu, ll);
  const dis = disco(M);
  giro.add(ruedaG, dis);
  const pz = pinza(M);
  const tr = trasera(M);
  G.add(giro, pz.G, tr.G);
  const anclas = {
    corona: () => tr.Rot.userData.corona.getWorldPosition(V(0, 0, 0)).add(V(0, 0, 0)),
    puntaSensor: () => tr.sensor.localToWorld(V(0, 0.0, 0)),
    sensor: () => tr.sensor.localToWorld(V(0, 0.03, 0)),
    pinza: () => pz.cuerpo.localToWorld(V(Math.cos(pz.ac) * 0.15, Math.sin(pz.ac) * 0.15, MED.ZD + 0.03)),
    disco: () => dis.localToWorld(V(MED.RD * 0.95, 0, MED.ZD + 0.012)),
    centro: () => G.localToWorld(V(0, 0, 0)),
  };
  function set(p = {}) {
    const a = p.giro || 0;
    giro.rotation.z = a; tr.Rot.rotation.z = a;
    const k = cl(p.pinza ?? 1), hueco = (p.hueco ?? 0.0012) * (1 - k);
    // pastilla de fuera: contra la cara de fuera del disco (z0 + 0,012) + hueco; la de dentro, simétrica
    pz.pf.position.z = MED.ZD + 0.012 + hueco; pz.pi.position.z = MED.ZD - 0.012 - hueco;
    pz.cuerpo.position.z = hueco * 0.5;
    G.rotation.y = p.dir || 0;
    const d = cl(p.despiece || 0);
    ruedaG.position.z = eo(d) * 0.9; ruedaG.visible = !p.sinRueda && d < 0.999;
    tr.G.visible = p.trasera !== false;
    const w = cl(p.mojado || 0);
    M.banda.roughness = lerp(0.82, 0.35, w); M.banda.clearcoat = w * 0.6; M.goma.roughness = lerp(0.8, 0.45, w); M.goma.clearcoat = w * 0.4;
  }
  set({});
  return { G, set, anclas, M, partes: { giro, ruedaG, dis, pz, tr, neu, ll } };
}

// ------------------------------------------------------------------ PLANOS DE ESTUDIO («corona» y «gira»)
let RU = null, LUCES = null, SUELO = null, ESTUDIO = null;
export async function build(S) {
  ESTUDIO = new THREE.Group(); S.scene.add(ESTUDIO);
  RU = crearRueda(S); ESTUDIO.add(RU.G); RU.G.position.set(0, MED.R, 0);
  // suelo negro brillante que recoge un reflejo suave (sin reflejos de espejo: rugoso), para las sombras de contacto
  SUELO = new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.42, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.35 }));
  SUELO.receiveShadow = true; ESTUDIO.add(SUELO);
  // luz principal (caja de luz grande arriba a la izquierda) y un contraluz frío desde atrás a la derecha
  const key = new THREE.SpotLight(0xfff4e8, 60, 0, 0.55, 0.9, 2); key.position.set(-1.6, 2.6, 2.2); key.target.position.set(0, 0.3, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.01; key.shadow.radius = 4; key.shadow.camera.near = 0.5; key.shadow.camera.far = 8;
  const rim = new THREE.SpotLight(0xdfe8ff, 40, 0, 0.6, 0.9, 2); rim.position.set(1.8, 1.6, -2.0); rim.target.position.set(0, 0.3, 0);
  ESTUDIO.add(key, key.target, rim, rim.target); LUCES = { key, rim };
  return { G: ESTUDIO };
}

// cámara: [x, y, z] mirando a [x, y, z] con fov
function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } }
const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));

export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, C = V(0, MED.R, 0);
  if (nombre === 'corona') {
    // «Cada rueda (0,31) lleva una corona dentada (1,19) y un sensor (2,47) que cuenta (2,95) sus dientes (3,59) al pasar (4,07)»
    const mr = m.rueda ?? 0.31, mc = m.corona ?? 1.19, ms = m.sensor ?? 2.47, mcu = m.cuenta ?? 2.95;
    const des = sm(tl, mr + 0.05, mr + 0.95);                     // neumático y llanta salen hacia fuera
    const vueltas = 0.25 * tl + sm(tl, mcu - 0.3, mcu + 0.3) * (tl - mcu + 0.3) * 0.9;   // gira despacio; al contar, algo más deprisa
    RU.set({ giro: -vueltas * Math.PI * 2 * 0.25, pinza: 0.2, despiece: des });
    // cámara: de 3/4 por fuera → rodea por detrás hasta ver la corona y el sensor (un solo giro con frenada suave) → se acerca al sensor
    const g1 = eo(sm(tl, mr + 0.1, mc + 0.2)), g2 = eo(sm(tl, ms - 0.2, ms + 0.7));
    const az = lerp(0.55, 2.55, g1), el = lerp(0.18, 0.32, g1);
    const objetivo = C.clone().lerp(V(0.0, MED.R + 0.035, MED.ZCOR), g1 * 0.85).lerp(V(Math.cos(Math.PI * 0.58) * 0.064, MED.R + Math.sin(Math.PI * 0.58) * 0.064, MED.ZCOR), g2 * 0.6);
    const dist = lerp(1.25, 0.62, g1) * lerp(1, 0.62, g2);
    camara(S, orbita(objetivo, dist, az, el), objetivo, 30);
    const rot = [];
    const opC = sm(tl, mc, mc + 0.25), opS = sm(tl, ms, ms + 0.25);
    if (opC > 0) { const pc = RU.anclas.corona(), pl = pc.clone().add(V(0.0, -0.16, -0.02)); rot.push({ txt: 'CORONA DENTADA', punto: true, pos: pl.clone().add(V(0, -0.012, 0)), w: 0.20 * dist / 0.62, op: opC, linea: V(pc.x, pc.y - 0.055, pc.z), lineaDesde: pl.clone().add(V(0, 0.008, 0)) }); }
    if (opS > 0) { const ps = RU.anclas.sensor(), pl = ps.clone().add(V(0.0, 0.11, 0)); rot.push({ txt: 'SENSOR', punto: true, pos: pl.clone().add(V(0, 0.012, 0)), w: 0.13 * dist / 0.62, op: opS, linea: ps.clone().add(V(0, 0.02, 0)), lineaDesde: pl }); }
    if (tl > mcu) { const n = Math.floor((tl - mcu) * 26) + 1, pc = RU.anclas.puntaSensor(); rot.push({ txt: String(n), grande: true, pos: pc.clone().add(V(0.13, 0.05, 0)), w: 0.16 * dist / 0.62, op: sm(tl, mcu, mcu + 0.15) }); }
    return { entorno: 'estudio', rotulos: rot, exposicion: 1.0 };
  }
  if (nombre === 'gira') {
    // «la deja girar (0,46)… y vuelve (1,35) a apretar (1,82)»: sin neumático ni llanta; el disco gira y la pinza muerde
    const mg = m.girar ?? 0.46, ma = m.apretar ?? 1.82;
    const suelta = sm(tl, mg - 0.15, mg + 0.05), aprieta = sm(tl, ma - 0.08, ma + 0.06);
    const w = 2.2 * suelta * (1 - aprieta * 0.95);   // vueltas por segundo
    const ang = -Math.PI * 2 * (2.2 * Math.max(0, Math.min(tl, ma) - mg) + 0.3 * Math.max(0, tl - ma));
    RU.set({ giro: ang, pinza: lerp(1, 0, suelta) + aprieta, hueco: 0.0025, sinRueda: true });
    const az = lerp(0.62, 0.5, tl / (o.dur || 2.5)), objetivo = C.clone().add(V(-0.05, 0.07, 0.0));
    camara(S, orbita(objetivo, lerp(0.78, 0.66, eo(tl / 2.5)), az, 0.2), objetivo, 30);
    const rot = [{ txt: 'PINZA', punto: true, pos: RU.anclas.pinza().add(V(-0.02, 0.12, 0.05)), w: 0.13, op: sm(tl, 0.1, 0.35), linea: RU.anclas.pinza(), lineaDesde: RU.anclas.pinza().add(V(-0.02, 0.105, 0.05)) }];
    void w;
    return { entorno: 'estudio', rotulos: rot };
  }
  // vista general (laboratorio)
  RU.set({ giro: tl * 0.5, pinza: 1 });
  camara(S, orbita(C, 1.3, 0.55, 0.2), C, 30);
  return { entorno: 'estudio' };
}
