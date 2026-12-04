// «El ABS» · FÓRMULA 1 (plano «bloqueo»): la rueda delantera izquierda de un fórmula 1 de 1994 en un circuito, a cámara lenta.
// «Tan bien, que en la Fórmula 1 (1,02) está prohibido (1,98) desde 1994 (2,86)»: la rueda gira, el piloto frena, la rueda se BLOQUEA
// (deja de girar mientras la pista sigue pasando) y echa humo por la huella; rótulo «ABS PROHIBIDO» en «prohibido» y «1994» en 3D en «1994».
//
// Medidas de un fórmula de 1994: llanta de 13" de magnesio con tuerca central, neumático liso (los surcos llegaron en 1998) de ≈ 645 mm,
// disco de carbono y pinza dentro de la llanta, trapecios, bieleta de dirección y tirante (push-rod) de fibra de carbono, morro alto y alerón.
// Ejes (del coche): avanza hacia +x, arriba +y, su derecha +z; la rueda delantera izquierda está en z = −ZW. Metros.
// El coche está QUIETO en estas coordenadas: la pista se desliza (texturas desplazadas en el shader, con desenfoque de movimiento).
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Font, FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { torno, ext, contorno, aShape, barrido, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './rueda.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ medidas y tiempos
const K = 1 / 12;                  // cámara lenta: 1 s de pantalla = 1/12 s real
const V0 = 60, DEC = 30;           // velocidad real al empezar el plano (m/s ≈ 216 km/h) y deceleración real al frenar (m/s²)
const RN = 0.3225, RC = 0.3125, RR = 0.318;   // radio libre del neumático (25,4"), altura del eje con carga, radio de rodadura
const ZW = 0.845;                  // media vía delantera (1,69 m)
const C0 = V(0, RC, -ZW);          // centro de la rueda delantera izquierda
const ZD = -0.012, RDE = 0.132, RDI = 0.090, EDI = 0.030;   // disco de carbono (local): plano medio, radio exterior e interior, grueso
const AC = Math.PI * 0.30;         // pinza (local; +x local = hacia atrás del coche): atrás y arriba
const T_FRENO = 0.28, T_BLOQ = 0.60;
const SHUTTER = 1 / 60;            // obturador (s de pantalla): un fotograma a 60 fps (cámara lenta = 360°)
// En «1994» el tiempo se frena todavía más (rampa de velocidad, de 1/12 a ≈ 1/55): el humo se queda colgado en el aire y el «1994», que está
// quieto en el mundo (de pie en la pista, por delante), apenas se mueve en el cuadro y se lee bien.
const RAMPA = { a: -0.30, b: 0.25, min: 0.22 };   // inicio y fin de la rampa respecto a la marca «ano», y ritmo final
const ALTO_TXT = 1.20;             // alto de las cifras de «1994» (m)
function tiempo(t, mA) {           // segundo de pantalla → τ (tiempo de la acción, en segundos de la cámara lenta 1/12) y su ritmo dτ/dt
  const a0 = mA + RAMPA.a, a1 = mA + RAMPA.b, w = a1 - a0, k = 1 - RAMPA.min;
  let I = 0;
  if (t >= a1) I = w / 2 + (t - a1); else if (t > a0) { const x = (t - a0) / w; I = w * (x ** 3 - x ** 4 / 2); }
  return { tau: t - k * I, r: 1 - k * sm(t, a0, a1) };
}

export const vel = t => K * V0 - DEC * K * K * Math.max(0, t - T_FRENO);          // m/s de pantalla
export const rec = t => K * V0 * t - 0.5 * DEC * K * K * Math.max(0, t - T_FRENO) ** 2;
const deslizar = t => sm(t, T_FRENO + 0.04, T_BLOQ);                               // 0 rueda libre … 1 bloqueada
function giroRueda(t) {             // ángulo de la rueda (rad, +z local): rueda sin deslizar; al frenar, el deslizamiento sube hasta bloquearse
  const n = 160, dt = Math.max(0, t) / n; let a = 0;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) * dt; a += vel(u) / RR * (1 - deslizar(u)) * dt; }
  return a;
}
const humoA = t => sm(t, T_FRENO + 0.10, T_BLOQ + 0.08);   // cuánto humo sale (0–1)

// ------------------------------------------------------------------ texturas procedurales (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  const F = (document.fonts && document.fonts.check('700 40px InterK')) ? 'InterK' : 'Arial';
  // CARBONO: sarga 2×2 con mechas de 3 mm (la textura = 4 × 4 mechas = 12 mm); fibras a lo largo de cada mecha
  { const N = 256, m = N / 4, h = new Float32Array(N * N), c = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = Math.floor(x / m), j = Math.floor(y / m), fx = (x % m + 0.5) / m, fy = (y % m + 0.5) / m;
      const urd = ((i + j) % 4) < 2, tr = urd ? fx : fy, lg = urd ? fy : fx;
      h[y * N + x] = Math.pow(Math.sin(Math.PI * tr), 0.5) * (0.8 + 0.2 * Math.sin(Math.PI * lg)) * 0.7 + 0.05 * Math.sin((urd ? x : y) * 2.4 + (urd ? i : j) * 1.7);
      c[y * N + x] = urd ? 1 : 0;
    }
    TX.carbN = normalMap(h, N, N, 2.2);
    TX.carbC = texDe(c, N, N, v => v ? 0.25 : 0.19, true);
    TX.carbR = texDe(c, N, N, v => v ? 0.30 : 0.44);
  }
  // BANDA del neumático liso: «graining» fino y goma recogida en los hombros (u = alrededor, v = de hombro a hombro)
  { const w = 2048, H = 256, n1 = ruido(w, H, 3, 3, 31), n2 = ruido(w, H, 24, 3, 37), h = new Float32Array(w * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, e = sm(Math.abs(y / (H - 1) - 0.5), 0.30, 0.46);
      h[i] = 0.22 * n1[i] + 0.10 * Math.sin(x * 0.9 + 3 * n2[i]) * (1 - e) + e * 0.6 * sm(n1[i], 0.55, 0.8);
    }
    TX.bandaN = normalMap(blur(h, w, H, 1), w, H, 1.6);
    TX.bandaR = texDe(n2, w, H, (v, i) => { const e = sm(Math.abs(Math.floor(i / w) / (H - 1) - 0.5), 0.28, 0.46); return 0.50 + 0.10 * v + 0.24 * e; });
    TX.bandaC = texDe(n2, w, H, (v, i) => { const e = sm(Math.abs(Math.floor(i / w) / (H - 1) - 0.5), 0.30, 0.47); return 0.90 + 0.10 * v - 0.25 * e; }, true);
  }
  // FLANCO: letras genéricas en relieve (sin marca); u = alrededor (se lee en el sentido del reloj), v = del talón (0) al hombro (1)
  { const w = 4096, H = 512, c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, w, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const txt = (s, x, v, px, peso, sx = 0.62) => { g.save(); g.translate(x * w, (1 - v) * H); g.scale(sx, 1); g.font = `${peso} ${px}px ${F}`; g.fillText(s, 0, 0); g.restore(); };
    for (const x of [0.13, 0.63]) txt('RACING SLICK', x, 0.53, 200, 800);
    for (const x of [0.385, 0.885]) { txt('FRONT', x, 0.62, 92, 700); txt('25.0 / 10.0 - 13', x, 0.40, 64, 600); }
    g.fillRect(0, (1 - 0.10) * H - 6, w, 12);      // nervio junto a la llanta
    g.fillRect(0, (1 - 0.90) * H - 2, w, 4);       // línea fina bajo el hombro
    const im = g.getImageData(0, 0, w, H).data, h = new Float32Array(w * H);
    for (let i = 0; i < w * H; i++) h[i] = im[i * 4] / 255 * 0.5;
    for (let y = 0; y < H; y++) { const e = 0.012 * Math.sin(y * 1.7); for (let x = 0; x < w; x++) h[y * w + x] += e; }
    TX.flancoN = normalMap(blur(h, w, H, 1), w, H, 2.2);
    TX.flancoR = texDe(h, w, H, v => 0.74 - 0.22 * cl(v * 2), false);   // las letras, algo más lisas: se leen con el brillo
  }
  // GRANO de fundición / pintura y polvo de freno
  { const w = 512, n = ruido(w, w, 4, 3, 41), m = ruido(w, w, 48, 3, 43);
    TX.granoN = normalMap(n, w, w, 0.9);
    TX.llantaR = texDe(m, w, w, v => 0.34 + 0.18 * v);
    TX.polvo = texDe(m, w, w, (v, i) => { const k = 0.8 + 0.2 * n[i]; return [0.34 * k + 0.08 * v, 0.31 * k + 0.06 * v, 0.28 * k + 0.04 * v]; }, true);
  }
  // DISCO de carbono: anillos del rozamiento (v = radio) y canto con los agujeros de ventilación
  { const w = 64, H = 512, h = new Float32Array(w * H); let ph = 0;
    for (let y = 0; y < H; y++) { ph += 0.5 + rnd(y) * 0.8; const v = 0.5 + 0.5 * Math.sin(ph); for (let x = 0; x < w; x++) h[y * w + x] = v * 0.22; }
    TX.discoN = normalMap(h, w, H, 1.0);
    const n = ruido(512, 128, 6, 4, 51);
    TX.discoC = texDe(n, 512, 128, (v, i) => { const y = Math.floor(i / 512) / 127, k = 0.82 + 0.18 * v + 0.16 * sm(y, 0.12, 0.25) * (1 - sm(y, 0.86, 0.95)); return [0.23 * k, 0.23 * k, 0.235 * k]; }, true);
    const cw = 2048, ch = 64, e = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const fx = (x / cw * 90) % 1, fy = y / (ch - 1), dx = (fx - 0.5) / 0.30, dy = (fy - 0.5) / 0.28; e[y * cw + x] = dx * dx + dy * dy < 1 ? 0 : 1; }
    TX.cantoC = texDe(e, cw, ch, v => v ? 0.22 : 0.015, true);
  }
  // HUMO: ruido suave que se repite (3 canales con semillas y tamaños distintos)
  { const w = 256, a = ruido(w, w, 9, 4, 81), b = ruido(w, w, 4, 4, 83), c = ruido(w, w, 18, 3, 87);
    TX.humo = texDe(a, w, w, (v, i) => [v, b[i], c[i]]); }
  // PISTA: marcas de goma alargadas (u = x / 90 m, v = z / 7 m) y variación grande del asfalto
  { const w = 1024, H = 256, a = ruido(w, H, 2, 4, 91), b = ruido(w, H, 12, 3, 93);
    TX.goma = texDe(a, w, H, (v, i) => [sm(v * 0.7 + b[i] * 0.5, 0.42, 0.86), sm(v, 0.25, 0.85), b[i]]);
    TX.macro = texDe(ruido(256, 256, 6, 5, 97), 256, 256, v => v); }
  // filtro anisótropo: 2 basta (la rueda y las barras se ven a menos de 60° de frente); las manchas grandes de la pista, sin él (en SwiftShader
  // cada búsqueda anisótropa en el suelo rasante cuesta hasta 8 lecturas)
  for (const k in TX) TX[k].anisotropy = 2;
  TX.goma.anisotropy = TX.macro.anisotropy = TX.humo.anisotropy = 1;
  return TX;
}

// ------------------------------------------------------------------ materiales
function materiales() {
  const T = texturas(), rep = (t, a, b = a) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };
  const M = {};
  M.banda = new THREE.MeshStandardMaterial({ color: 0x2f2f2f, map: T.bandaC, roughness: 1, roughnessMap: T.bandaR, metalness: 0, normalMap: T.bandaN, normalScale: new THREE.Vector2(0.45, 0.45) });
  M.flanco = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 1, roughnessMap: T.flancoR, metalness: 0, normalMap: T.flancoN, normalScale: new THREE.Vector2(1.0, 1.0) });
  M.llanta = new THREE.MeshPhysicalMaterial({ color: 0x5d6064, metalness: 0.6, roughness: 1.1, roughnessMap: rep(T.llantaR, 3), normalMap: rep(T.granoN, 6), normalScale: new THREE.Vector2(0.15, 0.15), clearcoat: 0.15, clearcoatRoughness: 0.35 });
  M.aro = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rep(T.polvo, 4), metalness: 0.45, roughness: 0.6, normalMap: rep(T.granoN, 6), normalScale: new THREE.Vector2(0.3, 0.3) });
  M.titanio = new THREE.MeshStandardMaterial({ color: 0xa3a6aa, metalness: 1, roughness: 0.3 });
  M.aluminio = new THREE.MeshStandardMaterial({ color: 0x7c7f83, metalness: 0.9, roughness: 0.45, normalMap: rep(T.granoN, 4), normalScale: new THREE.Vector2(0.25, 0.25) });
  M.pinza = new THREE.MeshPhysicalMaterial({ color: 0x8b8f94, metalness: 0.75, roughness: 0.36, normalMap: rep(T.granoN, 4), normalScale: new THREE.Vector2(0.12, 0.12), clearcoat: 0.3, clearcoatRoughness: 0.3 });
  M.disco = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.discoC, metalness: 0.15, roughness: 0.52, normalMap: T.discoN, normalScale: new THREE.Vector2(0.5, 0.5), side: THREE.DoubleSide });
  M.canto = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.cantoC, metalness: 0.05, roughness: 0.7 });
  M.carbono = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: T.carbC, roughness: 1, roughnessMap: T.carbR, metalness: 0, normalMap: T.carbN, normalScale: new THREE.Vector2(0.12, 0.12), clearcoat: 1, clearcoatRoughness: 0.08 });
  M.pintura = new THREE.MeshPhysicalMaterial({ color: 0x2a2c2f, metalness: 0.3, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.05 });
  M.oscuro = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.85 });
  return M;
}
const sombras = G => G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// el neumático se aplasta contra el suelo (huella plana) y el flanco se abomba un poco junto a la huella (en el shader, en coordenadas de mundo)
function aplastar(mat, U, clave) {
  mat.onBeforeCompile = s => {
    s.uniforms.uC = U.uC; s.uniforms.uA = U.uA; s.uniforms.uSq = U.uSq;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uC, uA; uniform float uSq;')
      .replace('#include <project_vertex>', `
        vec4 wq = modelMatrix * vec4(transformed, 1.0);
        { vec3 q = wq.xyz - uC; float al = dot(q, uA); vec3 rv = q - uA * al; float rho = length(rv);
          float cd = -rv.y / max(rho, 1e-4);
          float bul = uSq * smoothstep(0.80, 0.985, cd) * sin(3.14159 * clamp((rho - 0.18) / 0.11, 0.0, 1.0)) * smoothstep(0.10, 0.14, abs(al));
          wq.xyz += uA * sign(al) * bul;
          wq.y = max(wq.y, 0.0); }
        vec4 mvPosition = viewMatrix * wq;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'aplastar_' + clave;
}

// ------------------------------------------------------------------ RUEDA (coordenadas locales: eje z, la cara de fuera mira a +z local)
function neumatico(M) {
  const a = 0.112, rs = 0.034, R1 = RN - 0.0012;
  const media = [];   // media banda: del centro (z = 0) al final del hombro
  for (let i = 0; i <= 12; i++) { const z = a * i / 12; media.push([RN - 0.0012 * (z / a) ** 2, z]); }
  for (let i = 1; i <= 12; i++) { const f = i / 12 * Math.PI / 2; media.push([R1 - rs + rs * Math.cos(f), a + rs * Math.sin(f)]); }
  const banda = [...media.slice(1).reverse().map(([r, z]) => [r, -z]), ...media];
  // flanco de fuera: del hombro al talón, abombado (lo más ancho a media altura), y se mete bajo la pestaña de la llanta
  const fl = [[0.2873, 0.1460], [0.2780, 0.1468], [0.2640, 0.1470], [0.2500, 0.1462], [0.2360, 0.1444], [0.2230, 0.1416], [0.2110, 0.1386], [0.2010, 0.1362], [0.1925, 0.1345], [0.1860, 0.1335], [0.1822, 0.1318]];
  const N = 240, G = new THREE.Group();
  G.add(new THREE.Mesh(torno(banda, N), M.banda));
  G.add(new THREE.Mesh(torno(fl, N, { v0: 1, v1: 0, uRev: true }), M.flanco));
  G.add(new THREE.Mesh(torno(fl.map(([r, z]) => [r, -z]).reverse(), N, { v0: 0, v1: 1 }), M.flanco));
  return G;
}

function llanta(M) {
  const G = new THREE.Group();
  // aro de 13" (asiento del talón r = 165 mm) con sus dos pestañas; la cara de los radios, 5 cm metida (llanta honda)
  const aro = [[0.1838, -0.1300], [0.1838, -0.1240], [0.1655, -0.1200], [0.1655, -0.1000], [0.1600, -0.0900], [0.1555, -0.0700], [0.1555, 0.0700], [0.1600, 0.0900], [0.1655, 0.1000], [0.1655, 0.1200], [0.1838, 0.1240], [0.1838, 0.1300],
    [0.1825, 0.1345], [0.1795, 0.1368], [0.1745, 0.1372], [0.1690, 0.1355], [0.1640, 0.1320],
    [0.1600, 0.1250], [0.1560, 0.1100], [0.1515, 0.0900], [0.1500, 0.0600], [0.1500, -0.0600], [0.1515, -0.0900], [0.1560, -0.1100], [0.1600, -0.1250], [0.1640, -0.1320],
    [0.1690, -0.1355], [0.1745, -0.1372], [0.1795, -0.1368], [0.1825, -0.1345], [0.1838, -0.1300]];
  G.add(new THREE.Mesh(torno(aro, 160), M.llanta));
  // 6 radios en Y (12 brazos al aro), cara algo cóncava
  const zS = r => 0.0745 + 0.010 * cl((r - 0.06) / 0.09);
  const rad = [];
  for (let k = 0; k < 6; k++) {
    const ak = Math.PI / 2 + k * Math.PI / 3;
    rad.push(barrido(s => { const r = lerp(0.056, 0.118, s); return { x: Math.cos(ak) * r, y: Math.sin(ak) * r, z: zS(r), w: lerp(0.0165, 0.0140, s), h: 0.0100, rc: 0.0055, copa: 0.0015 }; }, 14, 5));
    for (const sg of [-1, 1]) rad.push(barrido(s => { const r = lerp(0.098, 0.1530, s), a = ak + sg * lerp(0.020, 0.225, Math.pow(s, 0.8)); return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: zS(r), w: lerp(0.0115, 0.0100, s) + 0.004 * sm(s, 0.8, 1), h: 0.0088, rc: 0.0045, copa: 0.0012 }; }, 22, 5));
  }
  G.add(new THREE.Mesh(mergeGeometries(rad), M.llanta));
  // centro de la llanta (por donde entra el eje) y la tuerca central hexagonal con su arandela, la punta del eje y el pasador
  G.add(new THREE.Mesh(torno([[0.045, 0.045], [0.060, 0.050], [0.064, 0.060], [0.064, 0.076], [0.0615, 0.083], [0.056, 0.088], [0.048, 0.0905], [0.0215, 0.0905], [0.0200, 0.088]], 96), M.llanta));
  G.add(new THREE.Mesh(torno([[0.0450, 0.0900], [0.0450, 0.0948], [0.0420, 0.0955], [0.0380, 0.0955]], 64), M.titanio));
  { const g = toCreasedNormals(torno([[0.0388, 0.0950], [0.0388, 0.1185], [0.0352, 0.1222], [0.0190, 0.1222]], 6), 0.6); g.rotateZ(Math.PI / 6); G.add(new THREE.Mesh(g, M.titanio)); }
  G.add(new THREE.Mesh(torno([[0.0172, 0.1215], [0.0172, 0.1290], [0.0150, 0.1318], [0.0, 0.1322]], 32), M.titanio));
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.050, 12).rotateZ(Math.PI / 2), M.titanio); p.position.z = 0.1268; p.rotation.z = 0.4; G.add(p); }
  return G;
}

function frenoGira(M) {   // lo que gira con la rueda: disco de carbono y su campana
  const G = new THREE.Group(), e = EDI / 2;
  const cara = (z, fuera) => { const g = new THREE.RingGeometry(RDI, RDE, 128, 2); if (!fuera) g.rotateY(Math.PI); g.translate(0, 0, z);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, Math.atan2(p.getY(i), p.getX(i)) / (Math.PI * 2) + 0.5, (r - RDI) / (RDE - RDI)); }
    return g; };
  G.add(new THREE.Mesh(cara(ZD + e, true), M.disco), new THREE.Mesh(cara(ZD - e, false), M.disco));
  G.add(new THREE.Mesh(torno([[RDE, ZD - e], [RDE, ZD + e]], 160), M.canto));
  G.add(new THREE.Mesh(torno([[RDI, ZD + e], [RDI, ZD - e]], 96), M.oscuro));
  // campana (titanio) del disco al buje, con las orejetas de arrastre
  G.add(new THREE.Mesh(torno([[0.0605, 0.046], [0.0640, 0.040], [0.0700, 0.024], [0.0860, ZD + 0.006], [0.0930, ZD + 0.004], [0.0930, ZD - 0.004]], 96), M.aluminio));
  const or = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; or.push(new THREE.BoxGeometry(0.012, 0.010, EDI + 0.004).translate(RDI + 0.002, 0, ZD).rotateZ(a)); }
  G.add(new THREE.Mesh(mergeGeometries(or), M.aluminio));
  return G;
}

function frenoFijo(M) {   // pinza (6 pistones, monobloque de aluminio anodizado gris), mangueta y conducto de refrigeración de carbono
  const G = new THREE.Group(), e = EDI / 2, a0 = AC - 0.62, a1 = AC + 0.62;
  const sec = (r0, r1, b0, b1, n = 24) => { const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = lerp(b0, b1, i / n), p = [Math.cos(a) * r1, Math.sin(a) * r1]; i ? s.lineTo(...p) : s.moveTo(...p); } for (let i = n; i >= 0; i--) { const a = lerp(b0, b1, i / n); s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); } return s; };
  for (const sg of [1, -1]) {   // mitad de fuera y de dentro
    const m = new THREE.Mesh(ext(sec(0.097, 0.1455, a0, a1, 32), 0.024, 0.004, 3, 32), M.pinza);
    m.position.z = sg > 0 ? ZD + e + 0.005 : ZD - e - 0.005 - 0.024; G.add(m);
    for (const da of [-0.40, 0, 0.40]) {   // tapas de los pistones
      const t = torno([[0.0, 0.006], [0.010, 0.0058], [0.0145, 0.004], [0.0158, 0.0]], 32), mp = new THREE.Mesh(t, M.pinza);
      if (sg < 0) mp.rotation.y = Math.PI;
      mp.position.set(Math.cos(AC + da) * 0.121, Math.sin(AC + da) * 0.121, sg > 0 ? ZD + e + 0.005 + 0.024 + 0.003 : ZD - e - 0.005 - 0.024 - 0.003); G.add(mp);
    }
  }
  { const m = new THREE.Mesh(ext(sec(RDE + 0.003, 0.1455, a0 + 0.06, a1 - 0.06, 32), 2 * e + 0.010, 0.004, 3, 32), M.pinza); m.position.z = ZD - e - 0.005; G.add(m); }
  // tornillos del puente y racor del latiguillo
  for (const da of [-0.48, 0.48]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 2 * e + 0.066, 6).rotateX(Math.PI / 2), M.titanio); b.position.set(Math.cos(AC + da) * 0.139, Math.sin(AC + da) * 0.139, ZD); G.add(b); }
  // pastillas (borde visible entre pinza y disco)
  for (const sg of [1, -1]) { const p = new THREE.Mesh(ext(sec(0.100, RDE - 0.002, a0 + 0.10, a1 - 0.10, 24), 0.004, 0.0008, 1, 24), M.oscuro); p.position.z = sg > 0 ? ZD + e + 0.0006 : ZD - e - 0.0046; G.add(p); }
  // conducto de refrigeración: tambor de carbono por dentro del disco
  G.add(new THREE.Mesh(torno([[0.146, ZD - e - 0.034], [0.146, -0.105], [0.140, -0.110], [0.060, -0.110]], 96, { a0: AC + 0.75, a1: AC + Math.PI * 2 - 0.75 }), M.carbono));
  // mangueta (aluminio): cuerpo y brazos a las rótulas de arriba y abajo (por dentro)
  const mg = [];
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.060, 0, Math.PI * 2, false); mg.push(ext(s, 0.030, 0.004, 2, 32).translate(0, 0, -0.125)); }
  mg.push(ext(aShape(contorno([[[0.022, 0.03], [0.020, 0.135]], [[0.020, 0.135], [-0.020, 0.135]], [[-0.020, 0.135], [-0.024, 0.03]], [[-0.024, 0.03], [0.022, 0.03]]], 0.008)), 0.026, 0.004, 2, 8).translate(0, 0, -0.122));
  mg.push(ext(aShape(contorno([[[0.022, -0.03], [0.020, -0.137]], [[0.020, -0.137], [-0.020, -0.137]], [[-0.020, -0.137], [-0.024, -0.03]], [[-0.024, -0.03], [0.022, -0.03]]], 0.008)), 0.026, 0.004, 2, 8).translate(0, 0, -0.122));
  mg.push(ext(aShape(contorno([[[-0.03, 0.06], [-0.112, 0.105]], [[-0.112, 0.105], [-0.118, 0.085]], [[-0.118, 0.085], [-0.04, 0.03]], [[-0.04, 0.03], [-0.03, 0.06]]], 0.006)), 0.018, 0.003, 2, 8).translate(0, 0, -0.118));
  G.add(new THREE.Mesh(mergeGeometries(mg.map(g => { g.deleteAttribute('uv'); return g; })), M.aluminio));
  return G;
}

// ------------------------------------------------------------------ barras de carbono (sección de ala, la cuerda hacia delante +x) y casco
function barra(A, B, cuerda, grueso, na = 26, nl = 10) {
  const d = B.clone().sub(A), L = d.length(); d.normalize();
  let c = V(1, 0, 0).sub(d.clone().multiplyScalar(d.x)); if (c.length() < 0.25) c = V(0, 1, 0).sub(d.clone().multiplyScalar(d.y)); c.normalize();
  const t = d.clone().cross(c).normalize();
  const sec = [];
  for (let k = 0; k <= na; k++) { const f = k / na * Math.PI * 2, cs = Math.cos(f), sn = Math.sin(f); sec.push([cs * cuerda / 2, sn * grueso / 2 * (1 - 0.38 * Math.max(0, -cs))]); }
  const per = [0]; for (let k = 1; k <= na; k++) per.push(per[k - 1] + Math.hypot(sec[k][0] - sec[k - 1][0], sec[k][1] - sec[k - 1][1]));
  const P = [], UV = [], I = [], m = na + 1;
  for (let i = 0; i <= nl; i++) {
    const s = i / nl, o = A.clone().addScaledVector(d, s * L);
    for (let k = 0; k <= na; k++) { const [x, y] = sec[k]; P.push(o.x + c.x * x + t.x * y, o.y + c.y * x + t.y * y, o.z + c.z * x + t.z * y); UV.push(s * L / 0.012, per[k] / 0.012); }
  }
  for (let i = 0; i < nl; i++) for (let k = 0; k < na; k++) { const a = i * m + k, b = (i + 1) * m + k; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  g.computeVertexNormals();
  // ¿normales hacia fuera? (si no, se da la vuelta a los triángulos)
  const n0 = V().fromBufferAttribute(g.attributes.normal, m * Math.floor(nl / 2)), p0 = V().fromBufferAttribute(g.attributes.position, m * Math.floor(nl / 2)), ce = A.clone().addScaledVector(d, L / 2);
  if (n0.dot(p0.sub(ce)) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const tmp = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = tmp; } g.computeVertexNormals(); }
  const N = g.attributes.normal; for (let i = 0; i <= nl; i++) { const a = i * m, b = i * m + na; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
// casco (morro y chasis): secciones superelípticas a lo largo de x; secs = [{ x, yc, w (medio ancho), h (medio alto), e }]
function casco(secs, n = 56) {
  const P = [], I = [], m = n + 1;
  for (const s of secs) for (let k = 0; k <= n; k++) {
    const f = k / n * Math.PI * 2, c = Math.cos(f), sn = Math.sin(f);
    P.push(s.x, s.yc + s.h * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / s.e), s.w * Math.sign(c) * Math.pow(Math.abs(c), 2 / s.e));
  }
  for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * m + k, b = (i + 1) * m + k; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const s = secs[secs.length - 1], tip = P.length / 3; P.push(s.x + 0.022, s.yc, 0);
  const l0 = (secs.length - 1) * m; for (let k = 0; k < n; k++) I.push(l0 + k, tip, l0 + k + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < secs.length; i++) { const a = i * m, b = i * m + n; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
// perfil de ala invertida (Shape en el plano xy): borde de ataque en (xa, ya), cuerda hacia −x, incidencia (rad, el borde de salida sube)
function perfilAla(xa, ya, cuerda, esp, inc, comba = 0.02, n = 18) {
  const up = [], lo = [];
  for (let i = 0; i <= n; i++) {
    const u = (1 - Math.cos(i / n * Math.PI)) / 2;
    const yt = 5 * esp * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4) + 0.004 * u;
    const yc = -comba * 4 * u * (1 - u);
    up.push([u, yc + yt]); lo.push([u, yc - yt]);
  }
  const ci = Math.cos(inc), si = Math.sin(inc), P = p => { const x = -p[0] * cuerda, y = p[1] * cuerda; return [xa + x * ci + y * si, ya - x * si + y * ci]; };
  const pts = [...up.map(P), ...lo.slice(1, -1).reverse().map(P)];
  return aShape(pts);
}

// ------------------------------------------------------------------ EL COCHE (lo que se ve: la esquina delantera izquierda)
function coche(M, U) {
  const G = new THREE.Group();
  // rueda: grupo en el centro de la rueda, girado media vuelta (la cara de fuera mira a −z, a la izquierda del coche)
  const rueda = new THREE.Group(); rueda.position.copy(C0); rueda.rotation.y = Math.PI; G.add(rueda);
  const spin = new THREE.Group(); rueda.add(spin);
  const neu = neumatico(M); spin.add(neu, llanta(M), frenoGira(M));
  rueda.add(frenoFijo(M));
  // la carrocería (con la suspensión) va aparte: al frenar se hunde de morro unos milímetros
  const carro = new THREE.Group(); G.add(carro);
  // suspensión: trapecios, bieleta de dirección y tirante; rótulas y horquillas de titanio
  const W = p => p.clone();   // ya en coordenadas del coche
  const Uo = V(0.000, 0.445, -0.735), Lo = V(0.000, 0.180, -0.735);
  const susp = [
    [V(0.215, 0.495, -0.168), Uo, 0.052, 0.017], [V(-0.255, 0.470, -0.168), Uo, 0.052, 0.017],
    [V(0.235, 0.165, -0.152), Lo, 0.056, 0.019], [V(-0.290, 0.150, -0.152), Lo, 0.056, 0.019],
    [V(0.135, 0.430, -0.168), V(0.105, 0.420, -0.725), 0.032, 0.013],
    [V(-0.050, 0.585, -0.130), V(-0.012, 0.200, -0.700), 0.036, 0.024],
  ];
  const bg = susp.map(([a, b, c, g]) => barra(W(a), W(b), c, g));
  carro.add(new THREE.Mesh(mergeGeometries(bg), M.carbono));
  const fit = [];
  for (const [a, b] of susp) {
    const d = b.clone().sub(a).normalize();
    for (const [p, s] of [[a, 1], [b, -1]]) { const cyl = new THREE.CylinderGeometry(0.0085, 0.0085, 0.034, 16); cyl.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); cyl.translate(p.x + d.x * 0.012 * s, p.y + d.y * 0.012 * s, p.z + d.z * 0.012 * s); fit.push(cyl); }
  }
  for (const p of [Uo, Lo]) fit.push(new THREE.SphereGeometry(0.016, 20, 12).translate(p.x, p.y, p.z));
  carro.add(new THREE.Mesh(mergeGeometries(fit.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })), M.titanio));
  // chasis y morro alto (pintura gris grafito, sin colores de equipo ni logotipos)
  const secs = [
    { x: -1.40, yc: 0.40, w: 0.245, h: 0.300, e: 4.0 }, { x: -0.70, yc: 0.385, w: 0.205, h: 0.285, e: 4.0 }, { x: -0.10, yc: 0.372, w: 0.170, h: 0.268, e: 3.8 },
    { x: 0.30, yc: 0.385, w: 0.152, h: 0.230, e: 3.5 }, { x: 0.65, yc: 0.400, w: 0.132, h: 0.180, e: 3.1 }, { x: 0.95, yc: 0.390, w: 0.112, h: 0.135, e: 2.8 },
    { x: 1.20, yc: 0.365, w: 0.092, h: 0.098, e: 2.5 }, { x: 1.40, yc: 0.335, w: 0.068, h: 0.064, e: 2.3 }, { x: 1.52, yc: 0.315, w: 0.044, h: 0.040, e: 2.1 }, { x: 1.565, yc: 0.307, w: 0.022, h: 0.020, e: 2.0 }];
  carro.add(new THREE.Mesh(casco(secs), M.pintura));
  // alerón delantero: plano principal y flap de carbono pintado, derivas a los lados y dos pilonos bajo el morro
  const ala = [];
  { const g = ext(perfilAla(1.30, 0.082, 0.40, 0.085, 0.05, 0.03), 1.44, 0.002, 2, 18); g.translate(0, 0, -0.72); ala.push(g); }
  { const g = ext(perfilAla(0.93, 0.112, 0.25, 0.08, 0.42, 0.04), 1.44, 0.002, 2, 18); g.translate(0, 0, -0.72); ala.push(g); }
  for (const z of [-0.06, 0.05]) { const g = ext(aShape(contorno([[[1.24, 0.08], [1.24, 0.30]], [[1.24, 0.30], [1.00, 0.33]], [[1.00, 0.33], [0.98, 0.10]], [[0.98, 0.10], [1.24, 0.08]]], 0.02)), 0.010, 0.002, 2, 8); g.translate(0, 0, z); ala.push(g); }
  for (const sg of [-1, 1]) { const g = ext(aShape(contorno([[[0.62, 0.042], [1.33, 0.042]], [[1.33, 0.042], [1.37, 0.20], [1.33, 0.29]], [[1.33, 0.29], [0.70, 0.315]], [[0.70, 0.315], [0.62, 0.042]]], 0.025)), 0.010, 0.0025, 2, 10);
    g.translate(0, 0, sg < 0 ? -0.735 : 0.725); ala.push(g); }
  carro.add(new THREE.Mesh(mergeGeometries(ala.map(g => { g.deleteAttribute('uv'); return g; })), M.pintura));
  sombras(G);
  return { G, carro, rueda, spin, neu };
}

// ------------------------------------------------------------------ PISTA: asfalto, línea blanca, piano rojo y blanco, hierba (el coche está quieto: la pista se desliza)
// Material del suelo con desplazamiento (uScroll) y desenfoque de movimiento (uBlur m) a lo largo de x: varias muestras con textureGrad.
function sueloMat(base, o, U) {
  // la rugosidad de estas texturas es casi constante (asfalto 0,83 ± 0,015; hormigón 0,78 ± 0,03; hierba 0,94 ± 0,015): va como número, una
  // búsqueda menos por píxel
  base.aoMap = null; base.roughnessMap = null; base.roughness = 1; base.transparent = true; base.depthWrite = true;
  // filtro anisótropo más corto que el del kit (8): el suelo es lo más caro del plano en SwiftShader y el desenfoque de movimiento ya
  // promedia a lo largo de x; de 8 a 4/2 casi no se nota de lejos y el fotograma tarda bastante menos (son texturas clonadas: no toca a otras piezas)
  for (const [k, a] of [['map', 4], ['normalMap', 2]]) if (base[k]) base[k].anisotropy = a;
  base.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uScroll: U.uScroll, uBlur: U.uBlur, uLock: U.uLock, uTile: { value: o.tile }, tMacro: { value: TX.macro }, tGoma: { value: TX.goma } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform float uScroll, uBlur, uTile; uniform vec2 uLock; uniform sampler2D tMacro, tGoma;
      vec3 gNor; float gRou;
      vec2 nrm2(vec2 v) { float l = length(v); return l > 1e-12 ? v / l : vec2(1.0, 0.0); }
      ${GLSL_RAYAS}`)
      .replace('#include <map_fragment>', `{
        vec2 suv = vec2(vWP.x + uScroll, vWP.z) / uTile;
        vec2 bU = vec2(-uBlur / uTile, 0.0);
        vec2 dX = dFdx(suv), dY = dFdy(suv);
        float det = dX.x * dY.y - dX.y * dY.x;
        vec2 pp = vec2(dY.y * bU.x - dY.x * bU.y, -dX.y * bU.x + dX.x * bU.y) / (abs(det) > 1e-14 ? det : 1e-14);
        // color: n muestras a lo largo de lo que recorre la pista en un fotograma, cada una filtrando su tramo (gradiente alargado en la dirección
        // del movimiento); relieve: una sola muestra con el gradiente de todo el recorrido (su detalle se promedia igual)
        float n = clamp(ceil(length(pp) / 8.0), 1.0, 4.0);
        vec2 seg = bU / n, gx = dX, gy = dY, gx1 = dX, gy1 = dY;
        bool ejeX = abs(dot(nrm2(seg), nrm2(dX))) > abs(dot(nrm2(seg), nrm2(dY)));
        if (ejeX) { gx += seg; gx1 += bU; } else { gy += seg; gy1 += bU; }
        float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec4 cS = vec4(0.0);
        for (int i = 0; i < 4; i++) {
          if (float(i) >= n) break;
          cS += textureGrad(map, suv + seg * (float(i) + jit), gx, gy);
        }
        cS /= n;
        vec2 uvm = suv + bU * 0.5;
        gNor = textureGrad(normalMap, uvm, gx1, gy1).xyz; gRou = ${(o.rough ?? 0.9).toFixed(3)};
        vec4 sampledDiffuseColor = cS;
        float X1 = vWP.x + uScroll, X0 = X1 - uBlur, Z = vWP.z;
        ${o.color || ''}
        diffuseColor *= sampledDiffuseColor;
        diffuseColor.a *= 1.0 - smoothstep(${(o.fade0 || 45).toFixed(1)}, ${(o.fade1 || 130).toFixed(1)}, length(vWP.xz - cameraPosition.xz));
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * gRou;')
      .replace('#include <normal_fragment_maps>', `{
        vec3 mapN = gNor * 2.0 - 1.0; mapN.xy *= normalScale;
        vec3 Nw = normalize(vWN), Tw = normalize(vec3(1.0, 0.0, 0.0) - Nw * Nw.x), Bw = cross(Tw, Nw);
        normal = normalize((viewMatrix * vec4(normalize(Tw * mapN.x + Bw * mapN.y + Nw * mapN.z), 0.0)).xyz); }`);
  };
  base.customProgramCacheKey = () => 'suelo_' + o.nombre;
  return base;
}
// caja (filtro) de una onda cuadrada de periodo P sobre [X0, X1]: fracción del tramo en la primera mitad del periodo
const GLSL_RAYAS = `
  float rayaF(float X, float P) { return P * (floor(X / P) * 0.5 + min(fract(X / P), 0.5)); }
  float rayas(float X0, float X1, float P) { return (X1 - X0 > 1e-4) ? (rayaF(X1, P) - rayaF(X0, P)) / (X1 - X0) : step(fract(X1 / P), 0.5); }`;

// el coche entra en la frenada pegado al borde izquierdo: rueda (cara de fuera en z = −0,99), línea blanca, piano de 1 m y hierba
const Z_LINEA0 = -1.380, Z_LINEA1 = -1.270, Z_PIANO1 = -2.380, Z_DER = 12.0;
function pista(R, U) {
  const G = new THREE.Group();
  // ASFALTO de circuito (asphalt_track, Poly Haven), a tamaño real (2 m por baldosa de textura); con goma de la trazada, frenadas viejas y la línea blanca
  const asf = sueloMat(R.pbr('asfalto_fino', { color: 0xffffff, normal: 1.0 }), { nombre: 'asfalto', tile: 2.0, rough: 0.831, color: `
    sampledDiffuseColor.rgb *= vec3(6.0, 6.5, 6.6) * (0.90 + 0.20 * texture2D(tMacro, vec2(X1, Z) / 31.0).r);
    float banda = smoothstep(2.6, 1.0, abs(Z - 0.2));
    vec3 gm = texture2D(tGoma, vec2(X1 / 90.0, Z / 7.0)).rgb;
    float gom = banda * gm.r * 0.40;
    sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(0.022), gom); gRou = mix(gRou, 0.62, gom);
    // frenadas de otros coches: rayas negras largas por donde pasan las ruedas en la zona de frenada
    float fr = 0.0;
    // (las búsquedas dentro de los if van con textureGrad y las derivadas de aquí: así solo se pagan donde hay raya o marca)
    vec2 dW = dFdx(vec2(X1, Z)), dH = dFdy(vec2(X1, Z));
    if (abs(Z - 0.03) < 1.45) for (int k = 0; k < 4; k++) {
      float fk = float(k);
      float zc = (k < 2 ? -0.80 : 0.86) + (fract(fk * 0.618) - 0.5) * 0.45 + 0.05 * sin(X1 * 0.031 + fk * 2.1);
      float w = 0.10 + 0.05 * fract(fk * 0.37);
      float lat = 1.0 - smoothstep(w * 0.55, w, abs(Z - zc));
      if (lat <= 0.0) continue;
      vec2 kl = vec2(1.0 / (19.0 + 6.0 * fk), 0.0), ks = vec2(1.0 / 300.0, 2.0);
      float lar = smoothstep(0.52, 0.70, textureGrad(tGoma, vec2(X1 * kl.x + fk * 0.13, 0.31 + fk * 0.11), dW * kl, dH * kl).b);
      fr = max(fr, lat * lar * (0.30 + 0.35 * fract(fk * 0.71)) * (0.70 + 0.30 * textureGrad(tGoma, vec2(0.13 * fk + X1 / 300.0, Z / 0.5), dW * ks, dH * ks).b));
    }
    sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(0.010), fr); gRou = mix(gRou, 0.55, fr);
    // línea blanca (pintura gastada)
    float ln = smoothstep(${Z_LINEA0.toFixed(3)}, ${(Z_LINEA0 + 0.006).toFixed(3)}, Z) * (1.0 - smoothstep(${(Z_LINEA1 - 0.006).toFixed(3)}, ${Z_LINEA1.toFixed(3)}, Z));
    ln *= 0.75 + 0.25 * smoothstep(0.2, 0.7, gm.g);
    sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(0.62, 0.62, 0.60) * (0.85 + 0.3 * cS.r / 0.015), ln); gRou = mix(gRou, 0.62, ln);
    // marca negra de la rueda bloqueada: de donde se bloqueó a la huella (coordenada X de la pista); goma en rayas finas a lo largo de la
    // marcha (varían con z y casi nada con x: así no hace falta desenfocarlas) y algo más oscura en los bordes (los hombros del neumático)
    float zz = abs(Z + ${ZW.toFixed(3)});
    if (zz < 0.125 && X1 > uLock.x) {
      float cov = (X1 - X0 > 1e-4) ? clamp((min(X1, uLock.y) - max(X0, uLock.x)) / (X1 - X0), 0.0, 1.0) : step(uLock.x, X1) * step(X1, uLock.y);
      vec2 km = vec2(1.0 / 400.0, 1.0 / 0.45);
      float str = textureGrad(tGoma, vec2(0.71 + X1 / 400.0, (Z + ${ZW.toFixed(3)}) / 0.45), dW * km, dH * km).b;
      float lat = (1.0 - smoothstep(0.090, 0.125, zz)) * (0.60 + 0.40 * smoothstep(0.25, 0.70, str)) * (0.85 + 0.15 * smoothstep(0.05, 0.10, zz));
      float mk = cov * lat * smoothstep(uLock.x, uLock.x + 0.9, X1) * 0.90;
      sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(0.006), mk); gRou = mix(gRou, 0.48, mk);
    }` }, U);
  const ga = new THREE.PlaneGeometry(300, Z_DER - Z_LINEA0, 1, 1).rotateX(-Math.PI / 2); ga.translate(0, 0, (Z_DER + Z_LINEA0) / 2);
  const ma = new THREE.Mesh(ga, asf); ma.receiveShadow = true; ma.renderOrder = -3; G.add(ma);
  // PIANO rojo y blanco (bordillo de 1 m de ancho y 3 cm de alto, con la cara redondeada), rayas de 1 m
  const pia = sueloMat(R.pbr('hormigon', { color: 0xffffff, normal: 0.8 }), { nombre: 'piano', tile: 1.5, rough: 0.784, color: `
    float wb = rayas(X0, X1, 2.0);
    vec3 pc = mix(vec3(0.27, 0.035, 0.032), vec3(0.50, 0.50, 0.48), wb);
    float lum = dot(cS.rgb, vec3(0.333)) / 0.13;
    // pintura algo gastada (variación suave) y goma de los coches que lo pisan: rayas finas y largas en el sentido de la marcha, más hacia la pista
    float gm = texture2D(tGoma, vec2(X1 / 40.0, Z / 0.6)).b * texture2D(tGoma, vec2(X1 / 25.0 + 0.4, Z / 1.5)).b;
    float pis = smoothstep(${(Z_PIANO1).toFixed(3)}, ${(Z_LINEA0).toFixed(3)}, Z);
    pc *= (0.93 + 0.10 * texture2D(tMacro, vec2(X1, Z) / 7.0).r) * mix(1.0, lum, 0.10) * (1.0 - 0.30 * smoothstep(0.30, 0.55, gm) * (0.2 + 0.8 * pis));
    sampledDiffuseColor.rgb = pc; gRou = mix(0.55, gRou, 0.35);` }, U);
  { const nz = 28, P = [], I = [], W0 = Z_LINEA0, W1 = Z_PIANO1;
    for (let k = 0; k <= nz; k++) { const u = k / nz, z = lerp(W0, W1, u), y = 0.030 * Math.pow(Math.sin(Math.PI * u), 0.45) + 0.0004; for (const x of [-150, 150]) P.push(x, y, z); }
    for (let k = 0; k < nz; k++) { const a = k * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, pia); m.receiveShadow = true; m.renderOrder = -2; G.add(m); }
  // HIERBA a los dos lados
  const hie = sueloMat(R.pbr('hierba', { color: 0xffffff, normal: 1.0 }), { nombre: 'hierba', tile: 1.6, rough: 0.943, color: `
    sampledDiffuseColor.rgb *= vec3(1.10, 1.85, 2.6) * (0.85 + 0.3 * texture2D(tMacro, vec2(X1, Z) / 23.0).r);` }, U);
  for (const [z0, z1] of [[-150, Z_PIANO1], [Z_DER, 150]]) { const g = new THREE.PlaneGeometry(300, z1 - z0).rotateX(-Math.PI / 2); g.translate(0, -0.002, (z0 + z1) / 2); const m = new THREE.Mesh(g, hie); m.receiveShadow = true; m.renderOrder = -3; G.add(m); }
  return G;
}

// ------------------------------------------------------------------ HUMO de goma: partículas (cuadrados mirando a cámara) con ruido, luz del sol y del cielo
const NH = 340, RATE = 78, T_EMI = T_FRENO + 0.06;
const HUMO_VS = `
  attribute vec3 aP; attribute vec4 aD; attribute vec2 aL;
  varying vec2 vQ; varying vec2 vT; varying vec4 vD; varying vec2 vL; varying vec3 vW;
  void main() {
    vec3 Rr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec2 q = position.xy;
    vW = aP + (Rr * q.x + Up * q.y) * aD.x;
    float c = cos(aD.y), s = sin(aD.y);
    vT = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
    vQ = q; vD = aD; vL = aL;
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }`;
const HUMO_FS = `
  uniform sampler2D tN; uniform vec3 uSol, uSolC, uCielo, uSuelo; uniform vec4 uRueda;
  varying vec2 vQ; varying vec2 vT; varying vec4 vD; varying vec2 vL; varying vec3 vW;
  void main() {
    float r2 = dot(vQ, vQ); if (r2 > 1.0) discard;
    float seed = vD.w, op = vD.z, ev = vL.y;
    vec2 off = vec2(fract(seed * 7.13), fract(seed * 3.71));
    vec2 uv = vT * 0.34 + off + ev * vec2(0.020, -0.013);
    vec3 n = texture2D(tN, uv).rgb;
    vec3 n2 = texture2D(tN, uv * 2.1 + 0.37 - ev * vec2(0.03, 0.02)).rgb;
    float edge = sqrt(r2) + (n.r - 0.5) * 0.80 + (n2.g - 0.5) * 0.34;
    float dens = (1.0 - smoothstep(0.10, 0.95, edge)) * (0.25 + 1.05 * n.g * n2.b + 0.25 * n2.g);
    dens *= 1.0 - smoothstep(0.55, 1.0, sqrt(r2));     // siempre llega a cero antes del borde del disco (si no, se ven arcos duros)
    float a = clamp(dens * op, 0.0, 1.0);
    // se funde con el suelo y con el neumático en vez de cortarse en seco
    vec3 ro = cameraPosition, rd = normalize(vW - ro); float tf = length(vW - ro), soft = 0.30 * vD.x + 0.02;
    if (rd.y < -1e-3) a *= clamp((-ro.y / rd.y - tf) / soft, 0.0, 1.0);
    // la rueda como un cilindro algo más grande que la real (cubre los hombros redondeados y la huella aplastada): el humo se apaga al
    // acercarse a ella y no se pinta dentro del margen (así nunca se ve el corte duro del humo contra la goma)
    { const float RRm = 0.3225 + 0.016, HW = 0.146 + 0.014;
      vec2 o2 = ro.xy - uRueda.xy, d2 = rd.xy; float A = dot(d2, d2), B = dot(o2, d2), C = dot(o2, o2) - RRm * RRm, D = B * B - A * C;
      if (D > 0.0 && A > 1e-8) {
        float sq = sqrt(D), t0 = (-B - sq) / A, t1 = (-B + sq) / A, s0, s1;
        if (abs(rd.z) > 1e-6) { float za = (uRueda.z - HW - ro.z) / rd.z, zb = (uRueda.z + HW - ro.z) / rd.z; s0 = min(za, zb); s1 = max(za, zb); }
        else if (abs(ro.z - uRueda.z) < HW) { s0 = -1e9; s1 = 1e9; } else { s0 = 1e9; s1 = -1e9; }
        float en = max(t0, s0), ex = min(t1, s1);
        if (en < ex && ex > 0.0) a *= (tf > en) ? 0.0 : clamp((en - tf) / soft, 0.0, 1.0);
      } }
    if (a < 0.002) discard;
    // luz: normal de bola con el relieve del ruido; sombra propia mirando hacia el sol
    vec3 N = normalize(vec3(vQ * 0.85 + (vec2(n.b, n2.r) - 0.5) * 1.1, sqrt(max(0.0, 1.0 - r2)) + 0.3));
    vec3 L = normalize((viewMatrix * vec4(uSol, 0.0)).xyz);
    float wr = clamp(dot(N, L) * 0.55 + 0.45, 0.0, 1.0);
    float c = cos(vD.y), s = sin(vD.y); vec2 lt = vec2(L.x * c - L.y * s, L.x * s + L.y * c) * 0.075;
    float dl = texture2D(tN, uv + lt).g * texture2D(tN, (uv + lt) * 2.1 + 0.37).b;
    float sh = mix(1.0, exp(-2.2 * dl * op), 0.75);
    vec3 Nw = normalize((vec4(N, 0.0) * viewMatrix).xyz);
    vec3 amb = mix(uSuelo, uCielo, Nw.y * 0.5 + 0.5);
    vec3 col = 0.84 * (uSolC * wr * sh * vL.x + amb * (0.85 + 0.15 * n.g));
    gl_FragColor = vec4(col, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
function crearHumo() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(NH * 3), 3), aD = new THREE.InstancedBufferAttribute(new Float32Array(NH * 4), 4), aL = new THREE.InstancedBufferAttribute(new Float32Array(NH * 2), 2);
  for (const a of [aP, aD, aL]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP', aP); g.setAttribute('aD', aD); g.setAttribute('aL', aL); g.instanceCount = 0;
  const U = { tN: { value: TX.humo }, uSol: { value: V(0, 1, 0) }, uSolC: { value: new THREE.Color() }, uCielo: { value: new THREE.Color() }, uSuelo: { value: new THREE.Color() }, uRueda: { value: new THREE.Vector4(C0.x, C0.y, C0.z, RN) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: HUMO_VS, fragmentShader: HUMO_FS, transparent: true, depthWrite: false });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5;
  return { m, g, aP, aD, aL, U, orden: [] };
}
// partícula i en el segundo t: posición (coche), tamaño (medio lado), opacidad, giro y edad. Todo depende solo de t (se puede pintar en cualquier orden).
function particula(i, t, out) {
  const r1 = rnd(i * 1.37 + 0.11), r2 = rnd(i * 2.71 + 0.53), r3 = rnd(i * 3.17 + 0.29), r4 = rnd(i * 5.03 + 0.77), r5 = rnd(i * 7.41 + 0.91);
  const tb = T_EMI + (i + 0.8 * (r1 - 0.5)) / RATE, a = t - tb;
  if (a <= 0) return false;
  const A = humoA(tb), vida = 2.3 + 0.9 * r2;
  if (a > vida || A < 0.02) return false;
  const v = vel(tb), kap = 0.10 + 0.25 * r3, tau = 0.22 + 0.25 * r4;
  const x0 = -0.05 + 0.10 * (r5 - 0.5), z0 = -ZW + 0.24 * (r2 - 0.5), y0 = 0.02 + 0.03 * r1;
  out.x = x0 - v * a + (1 - kap) * v * tau * (1 - Math.exp(-a / tau));
  const subida = (0.16 + 0.30 * r4) * (1 - Math.exp(-a / 0.45)) + 0.06 * a;
  const lado = (r3 - 0.42) * 2;   // un poco más hacia fuera del coche
  out.z = z0 - lado * (0.10 + 0.22 * r5) * (1 - Math.exp(-a / 0.55));
  const s = (0.045 + 0.035 * r1) + (0.30 + 0.30 * r5) * (1 - Math.exp(-a / 0.75)) + 0.06 * a;
  out.y = Math.max(y0 + subida, s * 0.35);
  out.s = s * (0.7 + 0.3 * A);
  out.op = A * (0.40 + 0.30 * r3) * sm(a, 0, 0.05) * (1 - sm(a, vida * 0.5, vida)) * (0.25 + 0.75 * Math.exp(-a / 0.9));
  out.rot = r4 * 6.283 + a * (r1 - 0.5) * 0.9;
  out.age = a;
  return true;
}
// ¿le da el sol a un punto? (la rueda tapa el sol a lo que queda detrás de ella)
function solVisible(p, dir) {
  const ox = p.x - C0.x, oy = p.y - C0.y, A = dir.x * dir.x + dir.y * dir.y;
  if (A < 1e-6) return 1;
  const B = 2 * (ox * dir.x + oy * dir.y), C = ox * ox + oy * oy - RN * RN, D = B * B - 4 * A * C;
  if (D <= 0) return 1;
  const t1 = (-B - Math.sqrt(D)) / (2 * A), t2 = (-B + Math.sqrt(D)) / (2 * A);
  for (const t of [t1, t2]) if (t > 0) { const z = p.z + dir.z * t; if (Math.abs(z - C0.z) < 0.146) return 0.4; }
  return 1;
}

// ------------------------------------------------------------------ «1994» en 3D (Inter Black extruida, con bisel), cada cifra por separado
async function fuente() {
  try { const L = new TTFLoader(); L.reversed = true; const json = await L.loadAsync('../../../engine/fonts/Inter-Black.otf'); return new Font(json); }
  catch (e) { console.error('ERROR fuente 3D Inter, uso helvetiker', e); return await new FontLoader().loadAsync('./node_modules/three/examples/fonts/helvetiker_bold.typeface.json'); }
}
function texto1994(font, M, size, depth) {
  const G = new THREE.Group(), cifras = [], sombrasT = [];
  const opt = { font, size, depth, curveSegments: 12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelOffset: 0, bevelSegments: 5 };
  const res = font.data.resolution, gl = font.data.glyphs, hueco = 0.03 * size;
  let x = 0; const xs = [];
  for (const ch of '1994') { xs.push(x); x += gl[ch].ha * size / res + hueco; }
  const ancho = x - hueco;
  // sombra plana sobre el asfalto (el «1994» está lejos de la sombra del sol, que solo cubre el coche): la geometría aplastada contra el
  // suelo en la dirección del sol; con depthFunc Less cada píxel se oscurece una sola vez aunque se solapen los triángulos
  const ms = new THREE.ShaderMaterial({
    uniforms: { uSol: { value: V(0, 1, 0) }, uA: { value: 0.6 } },
    vertexShader: `uniform vec3 uSol; void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y = max(w.y, 0.0);
      w.xz -= uSol.xz * (w.y / uSol.y); w.y = 0.005; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uA; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uA); }`,
    transparent: true, depthWrite: true, depthFunc: THREE.LessDepth });
  let alto = 0;
  for (let i = 0; i < 4; i++) {
    const g = new TextGeometry('1994'[i], opt); g.computeBoundingBox();
    const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2;
    g.translate(-cx, -bb.min.y, -depth / 2);
    alto = Math.max(alto, bb.max.y - bb.min.y);
    const piv = new THREE.Group(); piv.position.set(xs[i] + cx - ancho / 2, 0, 0);
    const m = new THREE.Mesh(g, M.texto); m.castShadow = false; m.receiveShadow = true; piv.add(m);
    const sh = new THREE.Mesh(g, ms); sh.frustumCulled = false; sh.renderOrder = -1; piv.add(sh);
    G.add(piv); cifras.push(piv);
  }
  return { G, cifras, ancho, alto, ms };
}

// ------------------------------------------------------------------ build
let P = null;
export async function build(S) {
  const R = S.R, G = new THREE.Group(); S.scene.add(G);
  texturas();
  const M = materiales();
  const UA = { uC: { value: C0.clone() }, uA: { value: V(0, 0, -1) }, uSq: { value: 0.007 } };
  aplastar(M.banda, UA, 'banda'); aplastar(M.flanco, UA, 'flanco');
  { const gn = TX.granoN.clone(); gn.repeat.set(1.5, 1.5); gn.needsUpdate = true;
    M.texto = new THREE.MeshPhysicalMaterial({ color: 0xe3e4e6, metalness: 0.6, roughness: 0.3, normalMap: gn, normalScale: new THREE.Vector2(0.12, 0.12), clearcoat: 0.5, clearcoatRoughness: 0.15 }); }
  const car = coche(M, UA); G.add(car.G);
  // relleno suave desde el lado de la cámara que entra en la llanta (el reflector de una sesión de coches): se ven el disco y la pinza
  const rel = new THREE.SpotLight(0xfff3e6, 2.6, 0, 0.17, 0.75, 2);
  rel.position.set(-1.25, 0.55, -2.05); rel.target.position.set(0.02, 0.30, -0.86); G.add(rel, rel.target);
  const US = { uScroll: { value: 0 }, uBlur: { value: 0 }, uLock: { value: new THREE.Vector2(1e9, 1e9) } };
  const suelo = pista(R, US); G.add(suelo);
  const humo = crearHumo(); G.add(humo.m);
  const font = await fuente();
  const txt = texto1994(font, M, ALTO_TXT / 0.727, 0.55); G.add(txt.G);
  P = { G, car, US, humo, txt, M, sol: null };
  return { G };
}

// ------------------------------------------------------------------ plano «bloqueo»
const D2R = Math.PI / 180;
const ROT0 = 1.76;              // giro del HDRI: delante, el horizonte abierto del circuito; el sol, a la izquierda y algo por delante del coche
const DERIVA = 3.5 * D2R;       // lo que «pasa» el fondo lejano (a cientos de metros) mientras el coche avanza ≈ 21 m
const DIST_TXT = 18, GIRO_TXT = 30 * D2R, LADO_TXT = -2.3 * D2R;   // «1994»: a 18 m de la cámara, girado 30° hacia el sol, un poco a la izquierda
const tmp = {};
// cámara de seguimiento baja, por detrás y por fuera de la rueda: deriva lenta alrededor de la rueda y un solo empujón en «Fórmula 1»
function camara(t, mF) {
  const k = eio(Math.pow(cl((t - mF) / 1.3), 0.6));      // arranca suave, va deprisa al principio y frena despacio
  const dist = lerp(2.75, 2.02, k) - 0.02 * t;
  const az = lerp(-147, -141, cl(t / 4.6)) * D2R;
  const T = V(0.0, lerp(0.40, 0.42, k), -0.80);
  return { pos: V(T.x + Math.cos(az) * dist, lerp(0.86, 0.78, k), T.z + Math.sin(az) * dist), T };
}
function ponerSol(S, centro, rot) {
  const E = S.entorno('circuito', { rot });
  if (!E) return null;
  const L = E.sol, d = E.dir.clone().applyAxisAngle(V(0, 1, 0), ROT0).normalize();
  L.target.position.copy(centro); L.position.copy(centro).addScaledVector(d, 60);
  const c = L.shadow.camera; c.left = c.bottom = -3.0; c.right = c.top = 3.0; c.near = 50; c.far = 70; c.updateProjectionMatrix();
  L.shadow.bias = -0.00025; L.shadow.normalBias = 0.006; L.shadow.radius = 3;
  return { E, L, d };
}
// (laboratorio) capture.mjs esconde los errores de compilación de shaders: aquí se avisa de los de esta pieza con «ERROR …»
const avisados = new Set();
function revisarShaders(S) {
  for (const p of (S.renderer.info.programs || [])) {
    const dg = p.diagnostics; if (!dg || dg.runnable || avisados.has(p)) continue;
    avisados.add(p); console.error('ERROR shader f1 (' + p.name + '): ' + (dg.vertexShader.log + ' ' + dg.fragmentShader.log).slice(0, 600));
  }
}

export function plano(S, nombre, tl, o = {}) {
  revisarShaders(S);
  const m = o.m || {}, dur = o.dur || 4.6;
  const mF = m.formula ?? 1.02, mP = m.prohibido ?? 1.98, mA = m.ano ?? 2.86;
  const t = tl, { tau, r } = tiempo(t, mA), tauFin = tiempo(dur, mA).tau;
  // pista que pasa, rueda que gira y se bloquea (todo con el tiempo de la acción τ)
  const s = rec(tau), v = vel(tau) * r;
  P.US.uScroll.value = s;
  P.US.uBlur.value = v * SHUTTER;
  const tL = T_BLOQ - 0.08;   // la goma empieza a marcar el suelo un poco antes del bloqueo total
  P.US.uLock.value.set(tau > tL ? rec(tL) + 0.08 : 1e9, tau > tL ? s + 0.08 : 1e9);
  P.car.spin.rotation.z = giroRueda(tau);
  const hund = sm(tau, T_FRENO, T_FRENO + 0.16);          // el morro se hunde al frenar
  P.car.carro.position.y = -0.011 * hund; P.car.carro.rotation.z = -0.0045 * hund;
  // sol (dirección según el giro del HDRI) y su sombra centrada en la rueda; el fondo lejano pasa despacio
  const sol = ponerSol(S, V(0.15, 0.3, -0.75), ROT0 - DERIVA * s / rec(tauFin));
  const H = P.humo, lista = [];
  const cam = S.cam, cp = camara(t, mF);
  cam.position.copy(cp.pos); cam.up.set(0, 1, 0); cam.lookAt(cp.T); if (cam.fov !== 44) { cam.fov = 44; cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld(true);
  if (sol) {
    const I = sol.L.intensity, c = sol.L.color;
    H.U.uSol.value.copy(sol.d);
    H.U.uSolC.value.setRGB(c.r * I / Math.PI, c.g * I / Math.PI, c.b * I / Math.PI);
  }
  H.U.uCielo.value.setRGB(0.24, 0.26, 0.29); H.U.uSuelo.value.setRGB(0.20, 0.19, 0.18);
  for (let i = 0; i < NH; i++) {
    if (!particula(i, tau, tmp)) continue;
    const p = V(tmp.x, tmp.y, tmp.z);
    lista.push({ p, s: tmp.s, op: tmp.op, rot: tmp.rot, age: tmp.age, seed: rnd(i * 9.7 + 0.3), vis: sol ? solVisible(p, sol.d) : 1, d: p.distanceToSquared(cam.position) });
  }
  lista.sort((a, b) => b.d - a.d);
  for (let k = 0; k < lista.length; k++) { const q = lista[k];
    H.aP.setXYZ(k, q.p.x, q.p.y, q.p.z); H.aD.setXYZW(k, q.s, q.rot, q.op, q.seed); H.aL.setXY(k, q.vis, q.age); }
  H.g.instanceCount = lista.length;
  H.aP.needsUpdate = H.aD.needsUpdate = H.aL.needsUpdate = true;
  // «1994»: cifras grandes de pie en la pista, por delante; están quietas en el mundo (pasan con el asfalto) y suben del suelo una tras otra
  // en «1994». Su sitio se calcula con la cámara en ese momento: centradas en el cuadro, encima de la rueda.
  const T = P.txt, c0 = camara(mA, mF), f = c0.T.clone().sub(c0.pos); f.y = 0; f.normalize().applyAxisAngle(V(0, 1, 0), -LADO_TXT);
  const base = c0.pos.clone().addScaledVector(f, DIST_TXT);
  T.G.position.set(base.x + rec(tiempo(mA, mA).tau) - s, 0, base.z);
  { const azCam = Math.atan2(-f.z, -f.x), azSol = sol ? Math.atan2(sol.d.z, sol.d.x) : azCam;
    let dif = azSol - azCam; dif = Math.atan2(Math.sin(dif), Math.cos(dif));
    T.G.rotation.y = Math.PI / 2 - (azCam + Math.sign(dif) * Math.min(Math.abs(dif), GIRO_TXT)); }
  for (let i = 0; i < 4; i++) { const k = eo(cl((t - mA - i * 0.08) / 0.40)); T.cifras[i].position.y = lerp(-(T.alto + 0.15), 0.0, k); T.cifras[i].visible = k > 0.001; }
  if (sol) T.ms.uniforms.uSol.value.copy(sol.d);
  // rótulo «ABS PROHIBIDO» arriba, fijo en el cuadro
  const rot = [];
  const opR = sm(t, mP - 0.04, mP + 0.22);
  if (opR > 0) { const f = V(0, 0, -1).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion), d = 3;
    const hv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * d, wv = hv * cam.aspect;
    rot.push({ txt: 'ABS PROHIBIDO', pos: cam.position.clone().addScaledVector(f, d).addScaledVector(up, hv * 0.80), w: wv * 1.45, op: opR }); }
  const fundido = sm(t, dur - 0.20, dur);
  return { entorno: 'circuito', entornoOpc: { rot: ROT0 - DERIVA * s / rec(tauFin) }, rotulos: rot, fundido, exposicion: 1.0 };
}
