// «El Bugatti Tourbillon por dentro»: EL COCHE (carrocería, ruedas y bajos), en coordenadas del coche (layout.js: +Z delante, +X izquierda,
// +Y arriba, origen en el suelo en el centro de la batalla).
//
// Javi (8-12) quiere «el Bugatti exacto al milímetro de detalle, que se diferencia en tonalidades grises». El coche exacto sale del modelo
// 3D del Tourbillon (assets/coche.glb, cuando llegue; ver cargarGLB): aquí se pasa a grises y se le quitan el escudo y las letras. Mientras
// no esté, se usa un COCHE PROVISIONAL con las medidas de Bugatti (largo 4,671, ancho 2,051, alto 1,189, batalla 2,740; neumáticos
// 285/35 R20 y 345/30 R21): carrocería hecha por secciones, cabina de cristal, ruedas, parrilla en herradura SIN escudo, luces finas,
// difusor y alerón. No pretende ser el coche de verdad: sirve para montar la historia y la cámara.
//
// build(S) → { G, anc, set }
// set(e): { thDel, thTras (giro de las ruedas, rad), fantasma (0–1: carrocería de cristal gris para ver lo de dentro),
//           tapa (0–1: solo la tapa del motor y la luneta de cristal), interior (0–1: se ve la cabina) }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LAYOUT as L } from './layout.js';
import { torno, ext, aShape, contorno, barrido, normalMap, ruido, texDe, cl, sm, lerp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ perfiles a lo largo del coche (z), suaves (Catmull-Rom por los puntos)
function perfil(P) {   // P = [[z, v], …] con z creciente
  return z => {
    if (z <= P[0][0]) return P[0][1];
    if (z >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0; while (z > P[i + 1][0]) i++;
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const u = (z - p1[0]) / (p2[0] - p1[0]);
    // tangentes de Catmull-Rom (por unidad de z) con límite para que no haga barrigas
    const m1 = (p2[1] - p0[1]) / ((p2[0] - p0[0]) || 1), m2 = (p3[1] - p1[1]) / ((p3[0] - p1[0]) || 1), d = p2[0] - p1[0];
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    return h00 * p1[1] + h10 * d * m1 + h01 * p2[1] + h11 * d * m2;
  };
}
const ZR = L.cola, ZF = L.morro;
// altura de la carrocería en el eje (capó, base de la cabina, tapa del motor)
const yT = perfil([[ZR, 0.86], [-2.18, 0.93], [-1.95, 0.965], [-1.40, 0.955], [-0.85, 0.905], [-0.40, 0.86], [0.30, 0.835], [0.95, 0.795], [1.30, 0.75], [1.70, 0.69], [2.05, 0.62], [2.28, 0.55], [ZF, 0.47]]);
// hombro (las aletas: delante y detrás quedan por encima del capó y de la tapa)
const yS = perfil([[ZR, 0.86], [-2.10, 0.92], [-1.70, 0.94], [-1.37, 0.945], [-0.90, 0.88], [-0.30, 0.79], [0.40, 0.76], [0.95, 0.80], [1.37, 0.835], [1.80, 0.79], [2.15, 0.66], [2.32, 0.56], [ZF, 0.47]]);
const wS = perfil([[ZR, 0.93], [-2.10, 0.995], [-1.70, 1.018], [-1.37, 1.0255], [-0.90, 0.99], [-0.30, 0.93], [0.40, 0.925], [0.95, 0.975], [1.37, 1.012], [1.80, 0.995], [2.15, 0.93], [2.32, 0.84], [ZF, 0.70]]);
// lado bajo (talonera) y fondo plano (sube en el difusor de atrás)
const wB = perfil([[ZR, 0.90], [-2.10, 0.975], [-1.70, 1.0], [-1.37, 1.005], [-0.90, 0.955], [-0.30, 0.895], [0.40, 0.895], [0.95, 0.95], [1.37, 0.99], [1.80, 0.985], [2.15, 0.93], [2.32, 0.84], [ZF, 0.70]]);
const yB = perfil([[ZR, 0.40], [-2.05, 0.24], [-1.80, 0.13], [-1.55, 0.10], [1.90, 0.095], [2.20, 0.10], [ZF, 0.17]]);
// la cabina (cristal) y el techo: de la base del parabrisas (z = 0,98) a donde el techo cae sobre la tapa del motor (z = −0,86)
const ZC0 = -0.86, ZC1 = 0.98;
const yR = perfil([[ZC0, 0.905], [-0.70, 1.03], [-0.45, 1.135], [-0.15, 1.182], [0.05, 1.189], [0.25, 1.165], [0.50, 1.07], [0.75, 0.94], [ZC1, 0.80]]);
const wRb = perfil([[ZC0, 0.60], [-0.60, 0.70], [-0.20, 0.745], [0.30, 0.75], [0.70, 0.73], [ZC1, 0.68]]);      // ancho de la cabina abajo
const wRt = perfil([[ZC0, 0.40], [-0.60, 0.47], [-0.20, 0.52], [0.30, 0.53], [0.70, 0.50], [ZC1, 0.44]]);      // ancho del techo

// sección de la carrocería en z: media sección (x ≥ 0) del fondo al eje de arriba, con NS puntos (la misma cuenta en todas)
const NS = 30;
function seccion(z) {
  const yb = yB(z), yt = yT(z), ys = Math.max(yS(z), yb + 0.12), ws = wS(z), wb = wB(z);
  const yMid = lerp(yb, ys, 0.45);
  const C = [[0, yb], [wb * 0.55, yb], [wb - 0.05, yb + 0.006], [wb - 0.008, yb + 0.05], [wb, yb + 0.12], [lerp(wb, ws, 0.5) + 0.012, yMid],
    [ws, ys - 0.035], [ws - 0.03, ys + 0.005], [ws - 0.13, lerp(ys, yt, 0.55) + 0.012], [ws * 0.42, yt + 0.004], [0, yt]];
  // reparto por longitud con Catmull-Rom centrípeto sencillo
  const P = [];
  const seg = []; let tot = 0; for (let i = 0; i < C.length - 1; i++) { const l = Math.hypot(C[i + 1][0] - C[i][0], C[i + 1][1] - C[i][1]); seg.push(l); tot += l; }
  for (let k = 0; k < NS; k++) {
    let s = tot * k / (NS - 1), i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
    const u = cl(s / (seg[i] || 1)), p0 = C[Math.max(0, i - 1)], p1 = C[i], p2 = C[i + 1], p3 = C[Math.min(C.length - 1, i + 2)];
    const cr = j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u ** 3);
    P.push([Math.max(0, cr(0)), cr(1)]);
  }
  P[0][0] = 0; P[NS - 1][0] = 0;
  return P;
}
// superficie por secciones (anillo completo: media sección y su espejo); zs = lista de z; secF(z) → media sección
function loft(zs, secF, n) {
  const P = [], UV = [], I = [], m = 2 * n - 2;   // puntos por anillo (sin repetir los del eje)
  for (const z of zs) {
    const h = secF(z), ring = [...h.map(([x, y]) => [x, y]), ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    for (const [x, y] of ring) { P.push(x, y, z); UV.push(x, z); }
  }
  for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = (i + 1) * m + k, d = (i + 1) * m + (k + 1) % m; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
// tapas de los extremos (abanico desde el centro de la sección)
function tapa(z, h, mirando) {
  const ring = [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])], cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const P = [0, cy, z], I = [];
  for (const [x, y] of ring) P.push(x, y, z);
  for (let k = 0; k < ring.length; k++) { const a = 1 + k, b = 1 + (k + 1) % ring.length; if (mirando > 0) I.push(0, a, b); else I.push(0, b, a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// reparto de z más denso en los extremos y junto a las ruedas
function zsCarroceria() {
  const z = []; const N = 150;
  for (let i = 0; i <= N; i++) { const u = i / N, w = 0.5 - 0.5 * Math.cos(u * Math.PI); z.push(lerp(ZR, ZF, lerp(u, w, 0.45))); }
  return z;
}

// ------------------------------------------------------------------ materiales (todo en grises)
let MAT = null;
function materiales() {
  if (MAT) return MAT;
  const grano = normalMap(ruido(256, 256, 3, 4, 7), 256, 256, 1.2);
  const fibra = (() => {   // trama de fibra de carbono (2×2 sarga) como mapa de normales y de color
    const w = 128, h = new Float32Array(w * w), c = new Float32Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = Math.floor(x / 16), b = Math.floor(y / 16), dia = (a + b) % 4 < 2; const u = (x % 16) / 16, v = (y % 16) / 16;
      h[y * w + x] = dia ? Math.sin(u * Math.PI) : Math.sin(v * Math.PI); c[y * w + x] = dia ? 0.55 + 0.45 * Math.sin(u * Math.PI) : 0.35 + 0.4 * Math.sin(v * Math.PI); }
    const n = normalMap(h, w, w, 1.6), col = texDe(c, w, w, v => 0.05 + 0.10 * v, true); n.repeat.set(60, 60); col.repeat.set(60, 60); return { n, col };
  })();
  MAT = {
    pintura: new THREE.MeshPhysicalMaterial({ color: 0x8e9196, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: grano, normalScale: new THREE.Vector2(0.02, 0.02) }),
    oscura: new THREE.MeshPhysicalMaterial({ color: 0x3a3c40, metalness: 0.5, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05 }),
    carbono: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: fibra.col, normalMap: fibra.n, normalScale: new THREE.Vector2(0.25, 0.25), metalness: 0.1, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06 }),
    cristal: new THREE.MeshPhysicalMaterial({ color: 0x1c1e21, metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: true }),
    goma: new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.88, metalness: 0 }),
    flanco: new THREE.MeshStandardMaterial({ color: 0x202022, roughness: 0.8, metalness: 0, normalMap: grano, normalScale: new THREE.Vector2(0.3, 0.3) }),
    llanta: new THREE.MeshPhysicalMaterial({ color: 0x6a6d72, metalness: 0.85, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    llantaOsc: new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.7, roughness: 0.45 }),
    disco: new THREE.MeshStandardMaterial({ color: 0x55575b, metalness: 0.3, roughness: 0.55 }),
    pinza: new THREE.MeshPhysicalMaterial({ color: 0xb4b7bb, metalness: 0.6, roughness: 0.35, clearcoat: 0.6 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    rejilla: new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }),
    cromo: new THREE.MeshStandardMaterial({ color: 0xc8cacd, metalness: 1, roughness: 0.12 }),
    luz: new THREE.MeshPhysicalMaterial({ color: 0xe9ecef, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0 }),
    luzRoja: new THREE.MeshPhysicalMaterial({ color: 0x5a5c60, emissive: 0x9a9da2, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0 }),
  };
  // la carrocería «fantasma»: cristal gris claro con el borde más visible (Fresnel); deja ver el motor y los eléctricos de dentro
  MAT.fantasma = fantasmaMat(0xa7aaaf);
  MAT.fantasmaOsc = fantasmaMat(0x6f7277);
  return MAT;
}
export function fantasmaMat(color) {
  // uOp: opacidad del borde (1 = macizo); uCara: cuánto se ve la cara de frente respecto al borde (1 = igual; 0,1 = casi transparente).
  // Sobre el estudio blanco el cristal se lee por el BORDE OSCURO (como un dibujo técnico), no por el brillo.
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0.1, roughness: 0.2, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.userData.op = { value: 0.5 }; m.userData.cara = { value: 0.22 };
  m.onBeforeCompile = s => {
    s.uniforms.uOp = m.userData.op; s.uniforms.uCara = m.userData.cara;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOp; uniform float uCara;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.8);
          float trans = 1.0 - uCara;
          gl_FragColor.a = uOp * mix(uCara, 1.0, fr);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.13, 0.135, 0.145), 0.55 * fr * trans); }`);
  };
  m.customProgramCacheKey = () => 'fantasmaCoche2';
  return m;
}

// recorta los pasos de rueda en la carrocería (descarta los fragmentos dentro del círculo del paso, por fuera de los bajos)
function conPasos(mat) {
  const m = mat.clone();
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoche; varying float vNy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoche = position; vNy = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCoche; varying float vNy;
      bool enPaso(vec3 p, float zc, float yc, float r) { return abs(p.x) > 0.56 && vNy < 0.5 && length(p.yz - vec2(yc, zc)) < r; }`)
      .replace('void main() {', `void main() {
        if (enPaso(vCoche, ${L.ruedas.del.z.toFixed(3)}, ${L.ruedas.del.r.toFixed(3)}, ${(L.ruedas.del.r + 0.04).toFixed(3)}) ||
            enPaso(vCoche, ${L.ruedas.tras.z.toFixed(3)}, ${L.ruedas.tras.r.toFixed(3)}, ${(L.ruedas.tras.r + 0.04).toFixed(3)})) discard;`);
  };
  m.customProgramCacheKey = () => 'pasos_' + mat.type + (mat.userData.op ? 'f' : '');
  if (mat.userData.op) { m.userData.op = mat.userData.op; m.userData.cara = mat.userData.cara; const f = m.onBeforeCompile, g = mat.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); g(s, r); }; }
  return m;
}

// ------------------------------------------------------------------ ruedas (eje local = x; la cara de fuera mira a +x local)
function rueda(M, o) {
  const { r, ancho, rLl } = o, G = new THREE.Group(), gira = new THREE.Group(); G.add(gira);
  const a = ancho / 2, h = r - rLl;
  // neumático: banda con hombros redondeados y flancos abombados (revolución alrededor de z local, luego se gira a x)
  const banda = [], fl = [];
  for (let i = 0; i <= 16; i++) { const z = lerp(-a + 0.03, a - 0.03, i / 16); banda.push([r - 0.002 * (2 * z / ancho) ** 2, z]); }
  const hom = []; for (let i = 0; i <= 8; i++) { const f = i / 8 * Math.PI / 2; hom.push([r - 0.03 + 0.03 * Math.cos(f), a - 0.03 + 0.03 * Math.sin(f)]); }
  for (let i = 0; i <= 10; i++) { const u = i / 10; fl.push([lerp(r - 0.03, rLl + 0.012, u), a + 0.004 * Math.sin(u * Math.PI) - 0.012 * u]); }
  const perfilN = [...fl.map(([x, z]) => [x, -z]).reverse(), ...hom.map(([x, z]) => [x, -z]).reverse(), ...banda, ...hom, ...fl];
  const neu = new THREE.Mesh(torno(perfilN, 96), M.goma); gira.add(neu);
  // llanta: aro, 10 radios dobles curvos (turbina), tuerca central
  const aro = [[rLl + 0.012, -a + 0.012], [rLl, -a + 0.02], [rLl - 0.01, -a + 0.04], [rLl - 0.012, a - 0.05], [rLl - 0.004, a - 0.02], [rLl + 0.01, a - 0.006], [rLl + 0.014, a - 0.016]];
  gira.add(new THREE.Mesh(torno(aro, 96), M.llanta));
  const rad = [];
  const zR = rr => a - 0.03 - 0.045 * (1 - rr / rLl);
  for (let k = 0; k < 10; k++) for (const sg of [-1, 1]) {
    const a0 = k / 10 * Math.PI * 2;
    rad.push(barrido(s => { const rr = lerp(0.06, rLl - 0.008, s), ang = a0 + sg * 0.045 + 0.35 * s * s; return { x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, z: zR(rr), w: lerp(0.011, 0.008, s), h: 0.012, rc: 0.004, copa: 0.002 }; }, 16, 4));
  }
  gira.add(new THREE.Mesh(mergeGeometries(rad), M.llanta));
  gira.add(new THREE.Mesh(torno([[0.0, a - 0.012], [0.035, a - 0.014], [0.06, a - 0.03], [0.07, a - 0.06], [0.07, a - 0.09]], 48), M.llanta));
  { const g = torno([[0.032, a - 0.008], [0.032, a + 0.004], [0.0, a + 0.006]], 6); gira.add(new THREE.Mesh(g, M.cromo)); }
  // interior oscuro de la llanta (para que no se vea a través)
  gira.add(new THREE.Mesh(new THREE.CircleGeometry(rLl - 0.01, 48).translate(0, 0, -0.03), M.llantaOsc));
  // disco (gira) y pinza (fija)
  const rd = rLl - 0.045;
  gira.add(new THREE.Mesh(torno([[rd, a - 0.11], [rd, a - 0.075], [0.09, a - 0.075], [0.09, a - 0.11]], 96), M.disco));
  const pz = new THREE.Mesh(ext(aShape(contorno([[[rd - 0.06, -0.12], [rd + 0.03, -0.12]], [[rd + 0.03, -0.12], [rd + 0.03, 0.12]], [[rd + 0.03, 0.12], [rd - 0.06, 0.12]], [[rd - 0.06, 0.12], [rd - 0.06, -0.12]]], 0.03)), 0.07, 0.006, 2, 12), M.pinza);
  pz.position.z = a - 0.13; pz.rotation.z = Math.PI * 0.62; G.add(pz);
  // a coordenadas del coche: eje a lo largo de x
  G.rotation.y = Math.PI / 2;
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { G, gira };
}

// ------------------------------------------------------------------ EL COCHE PROVISIONAL
function provisional(S) {
  const M = materiales(), G = new THREE.Group(); G.name = 'cocheProvisional';
  const cuerpo = new THREE.Group(); G.add(cuerpo);
  const zs = zsCarroceria();
  const gCarr = loft(zs, seccion, NS);
  const pint = new THREE.Mesh(gCarr, conPasos(M.pintura)); pint.castShadow = true; pint.receiveShadow = true; cuerpo.add(pint);
  cuerpo.add(new THREE.Mesh(tapa(ZF, seccion(ZF), 1), M.oscura), new THREE.Mesh(tapa(ZR, seccion(ZR), -1), M.rejilla));   // detrás: malla oscura (el Tourbillon deja ver el motor y el difusor)
  // franja baja oscura (talonera y bajos) y la parte de delante y de detrás en carbono: el bitono gris de Bugatti
  const bajo = loft(zs.filter(z => z > ZR + 0.05 && z < ZF - 0.05), z => { const h = seccion(z), yb = yB(z) + 0.135; return h.map(([x, y]) => [x * 1.003, Math.min(y, yb)]); }, NS);
  const mb = new THREE.Mesh(bajo, conPasos(M.carbono)); mb.receiveShadow = true; cuerpo.add(mb);
  // cabina: cristal (parabrisas, laterales y luneta) y techo con la espina central
  const zc = []; for (let i = 0; i <= 60; i++) zc.push(lerp(ZC0, ZC1, i / 60));
  const secCab = z => { const yb = yT(z) - 0.01, yr = yR(z), wb = wRb(z), wt = wRt(z), P = [];
    const C = [[wb, yb], [lerp(wb, wt, 0.55) + 0.02, lerp(yb, yr, 0.55)], [wt, yr - 0.045], [wt * 0.55, yr - 0.004], [0, yr]];
    for (let k = 0; k < 12; k++) { const u = k / 11 * (C.length - 1), i = Math.min(C.length - 2, Math.floor(u)), f = u - i; P.push([lerp(C[i][0], C[i + 1][0], f), lerp(C[i][1], C[i + 1][1], f)]); }
    return [[0, yb], ...P]; };
  const gCab = loft(zc, secCab, 13);
  const cab = new THREE.Mesh(gCab, M.cristal); cab.renderOrder = 2; cuerpo.add(cab);
  // techo pintado (encima del cristal) y espina central
  const zt = zc.filter(z => z > -0.55 && z < 0.42);
  const techo = loft(zt, z => secCab(z).map(([x, y]) => [x * 0.86, y + 0.004]).filter((p, i) => i >= 6), 7);
  cuerpo.add(new THREE.Mesh(techo, M.pintura));
  // espina central (de la base del parabrisas a la cola, por encima del techo y de la tapa del motor)
  const ptsEsp = []; for (let i = 0; i <= 70; i++) { const z = lerp(-2.05, 0.40, i / 70); const y = (z > ZC0 && z < ZC1) ? Math.max(yR(z) + 0.004, yT(z)) : yT(z); ptsEsp.push(V(0, y + 0.004, z)); }
  const esp = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsEsp), 140, 0.017, 10); esp.scale(1.6, 1, 1);
  cuerpo.add(new THREE.Mesh(esp, M.oscura));
  // pasos de rueda por dentro (negros) para que no se vea el interior de la carrocería
  for (const [rr, sz] of [[L.ruedas.del, 1], [L.ruedas.tras, -1]]) for (const sx of [1, -1]) {
    const R = rr.r + 0.046, x0 = 0.60, x1 = wS(rr.z) - 0.035, g = new THREE.CylinderGeometry(R, R, x1 - x0, 40, 1, true, -Math.PI / 2 - 0.72, Math.PI + 1.44);   // arco de delante-abajo, por arriba, a detrás-abajo
    g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, M.negro); m.position.set(sx * (x0 + x1) / 2, rr.r, rr.z); cuerpo.add(m);
    const d = new THREE.Mesh(new THREE.CircleGeometry(R, 40), M.negro); d.rotation.y = Math.PI / 2; d.position.set(sx * 0.60, rr.r, rr.z); cuerpo.add(d);
  }
  // morro: parrilla en herradura SIN escudo, entradas de aire, faros finos
  const hz = ZF - 0.01;
  { const hs = new THREE.Shape(); hs.moveTo(-0.16, 0.20); hs.bezierCurveTo(-0.17, 0.33, -0.12, 0.42, 0, 0.43); hs.bezierCurveTo(0.12, 0.42, 0.17, 0.33, 0.16, 0.20); hs.lineTo(-0.16, 0.20);
    const g = new THREE.ShapeGeometry(hs, 24); const m = new THREE.Mesh(g, M.rejilla); m.position.z = hz + 0.002; cuerpo.add(m);
    const borde = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hs.getPoints(40).map(p => V(p.x, p.y, hz + 0.008))), 80, 0.008, 8, true), M.cromo); cuerpo.add(borde); }
  for (const sx of [1, -1]) {
    const tom = new THREE.Shape(); tom.moveTo(0.26, 0.14); tom.lineTo(0.62, 0.14); tom.lineTo(0.60, 0.30); tom.lineTo(0.30, 0.27); tom.lineTo(0.26, 0.14);
    const g = new THREE.ShapeGeometry(tom); if (sx < 0) g.scale(-1, 1, 1); const m = new THREE.Mesh(g, M.rejilla); m.position.z = hz - 0.03; cuerpo.add(m);
    // faros: cuatro barras finas verticales a cada lado
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.075, 0.02), M.luz); b.position.set(sx * (0.48 + k * 0.035), 0.425 - k * 0.006, ZF - 0.09 - k * 0.035); b.rotation.y = sx * 0.5; cuerpo.add(b); }
  }
  // detrás: tira de luz de lado a lado, difusor con aletas, alerón
  { const g = new THREE.BoxGeometry(1.78, 0.012, 0.03); const m = new THREE.Mesh(g, M.luzRoja); m.position.set(0, 0.835, ZR + 0.02); cuerpo.add(m); }
  { const al = []; for (let k = -4; k <= 4; k++) { const g = ext(aShape([[0, 0], [0.55, 0], [0.55, 0.012], [0, 0.29]]), 0.008, 0.002, 1, 4); g.rotateY(-Math.PI / 2); g.translate(k * 0.17 + 0.004, 0.10, ZR + 0.56); al.push(g); }
    cuerpo.add(new THREE.Mesh(mergeGeometries(al.map(g => { g.deleteAttribute('uv'); return g; })), M.carbono)); }
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.08, 0.035, 0.22, 0.03, 0.30, 0.0); s.bezierCurveTo(0.2, 0.006, 0.08, 0.004, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.62, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -0.81); g.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(g, M.carbono); m.position.set(0, 1.005, ZR + 0.36); m.castShadow = true; cuerpo.add(m); }
  // retrovisores
  for (const sx of [1, -1]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12).scale(0.07, 0.045, 0.11), M.pintura); c.position.set(sx * 1.03, 0.86, 0.78); c.castShadow = true; cuerpo.add(c);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.03), M.oscura); p.position.set(sx * 0.95, 0.84, 0.80); cuerpo.add(p);
  }
  // bajos (plano oscuro) para que desde abajo-lejos no se vea a través
  { const g = new THREE.PlaneGeometry(1.30, 3.9).rotateX(Math.PI / 2); const m = new THREE.Mesh(g, M.negro); m.position.set(0, 0.098, 0.1); cuerpo.add(m); }
  // ruedas
  const ruedas = [];
  for (const [rr, rl, del] of [[L.ruedas.del, 0.254, true], [L.ruedas.tras, 0.2667, false]]) for (const sx of [1, -1]) {
    const w = rueda(M, { r: rr.r, ancho: rr.ancho, rLl: rl });
    const piv = new THREE.Group(); piv.position.set(sx * rr.x, rr.r, rr.z); piv.add(w.G); if (sx < 0) w.G.rotation.y = -Math.PI / 2;
    G.add(piv); ruedas.push({ gira: w.gira, del, sx });
  }
  cuerpo.traverse(m => { if (m.isMesh && m.material !== M.cristal) { m.castShadow = true; m.receiveShadow = true; } });
  return { G, cuerpo, ruedas, mallas: [pint, mb] };
}

// ------------------------------------------------------------------ EL COCHE DE VERDAD (assets/coche.glb, cuando llegue)
// Vale para cualquier GLB de coche (p. ej. el de Sketchfab): lo gira para que mire a +Z (si GLB.rotY es null, lo adivina: el eje largo va a
// z y el morro es el extremo más bajo), lo escala a 4,671 m de largo, lo apoya en el suelo y lo deja entre los ejes de layout.js. Los
// materiales se quedan (relieve, rugosidad, metal) pero su color pasa a GRIS en el shader: la luminancia, apretada entre un gris oscuro y uno
// claro (lo oscuro queda gris oscuro, no negro; lo claro, gris claro). El cristal pasa a nuestro cristal y las luces a nuestro blanco. Se
// esconden escudo, letras y matrícula (por nombre de malla, de sus padres o de su material). Las ruedas (por nombre) se agrupan por
// esquinas y giran sobre su centro; las pinzas de freno no giran.
const GLB = { archivo: window.COCHE_GLB || '../assets/coche.glb', rotY: window.COCHE_ROTY ?? null,
  ocultar: /logo|badge|emblem|macaron|bugatti|letter|lettering|text|script|plate|matricul|licen/i,
  ruedas: /wheel|tire|tyre|rim|rueda|llanta|neum|disc|rotor/i, fijo: /caliper|pinza|brake_?cal|steer|volante/i,
  cristal: /glass|window|windshield|windscreen|cristal|vidrio|lens/i, luz: /light|lamp|led|faro|emiss|drl/i };
async function cargarGLB() {
  try { const r = await fetch(GLB.archivo, { method: 'HEAD' }); if (!r.ok) return null; } catch (e) { return null; }
  const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
  const ld = new GLTFLoader(); const dr = new DRACOLoader(); dr.setDecoderPath('./node_modules/three/examples/jsm/libs/draco/gltf/');
  ld.setDRACOLoader(dr); ld.setMeshoptDecoder(MeshoptDecoder);
  const gl = await ld.loadAsync(GLB.archivo);
  return gl.scene;
}
const nombres = o => { let s = ''; for (let p = o; p; p = p.parent) s += ' ' + (p.name || ''); return s; };
// pasa el color de un material a gris (en el shader, después de la textura de color)
function aGris(mat) {
  if (mat.userData.gris) return mat;
  mat.userData.gris = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float lu = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = vec3(0.035 + 0.62 * pow(lu, 0.62)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance = vec3(dot(totalEmissiveRadiance, vec3(0.2126, 0.7152, 0.0722)));`);
  };
  const k = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.customProgramCacheKey = () => k() + '|gris';
  mat.needsUpdate = true;
  return mat;
}
function normalizarGLB(raiz, M) {
  const G = new THREE.Group(); G.name = 'cocheGLB';
  const caja = new THREE.Box3(), tam = new THREE.Vector3(), cen = new THREE.Vector3();
  // 0) fuera el suelo o el plano de sombra que traen muchos modelos (plano y tan grande como todo): si no, falsearía la caja
  { raiz.updateMatrixWorld(true); const todo = new THREE.Box3().setFromObject(raiz, true).getSize(new THREE.Vector3()), mx = Math.max(todo.x, todo.z), fuera = [];
    raiz.traverse(o => { if (!o.isMesh) return; const z = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
      if (z.y < 0.004 * mx && Math.max(z.x, z.z) > 0.9 * mx) fuera.push(o); });
    for (const o of fuera) { o.parent.remove(o); console.error(`INFO coche GLB: quito el plano «${o.name}» (suelo o sombra)`); } }
  // 1) giro: el eje largo a z; el morro (extremo más bajo) a +z
  let rot = GLB.rotY;
  if (rot == null) {
    raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam);
    rot = tam.x > tam.z ? Math.PI / 2 : 0;
    raiz.rotation.y += rot; raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam); caja.getCenter(cen);
    // altura máxima en el 15 % de cada extremo (muestreando vértices)
    const v = new THREE.Vector3(); let hD = 0, hT = 0;
    raiz.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position, paso = Math.max(1, Math.floor(P.count / 4000));
      for (let i = 0; i < P.count; i += paso) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const u = (v.z - caja.min.z) / tam.z;
        if (u > 0.85) hD = Math.max(hD, v.y); else if (u < 0.15) hT = Math.max(hT, v.y); } });
    if (hD > hT) { raiz.rotation.y += Math.PI; rot += Math.PI; }
    console.error(`INFO coche GLB: giro ${(rot * 180 / Math.PI).toFixed(0)}° (altura delante ${hD.toFixed(2)}, detrás ${hT.toFixed(2)})`);
  } else raiz.rotation.y += rot;
  raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam);
  // 2) escala al largo de Bugatti y 3) al suelo, centrado de lado y con los voladizos de layout.js
  const e = L.largo / tam.z; raiz.scale.multiplyScalar(e); raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true);
  raiz.position.x -= (caja.min.x + caja.max.x) / 2; raiz.position.y -= caja.min.y; raiz.position.z += ZR - caja.min.z;
  raiz.updateMatrixWorld(true); caja.setFromObject(raiz, true); caja.getSize(tam);
  console.error(`INFO coche GLB: ${tam.x.toFixed(3)} × ${tam.y.toFixed(3)} × ${tam.z.toFixed(3)} m (Bugatti: ${L.ancho} × ${L.alto} × ${L.largo})`);
  G.add(raiz);
  // 4) materiales: gris, cristal, luces; esconder marcas
  const mallas = [];
  raiz.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material], nm = nombres(o) + ' ' + mats.map(m => m.name || '').join(' ');
    if (GLB.ocultar.test(nm)) { o.visible = false; return; }
    const m0 = mats[0], vidrio = GLB.cristal.test(nm) || (m0.transparent && m0.opacity < 0.9) || (m0.transmission || 0) > 0.05;
    const luz = !vidrio && (GLB.luz.test(nm) || (m0.emissive && m0.emissive.getHex() !== 0 && (m0.emissiveIntensity ?? 1) > 0.05));
    const nuevo = mats.map(m => vidrio ? M.cristal : luz ? M.luz : aGris(m));
    o.material = Array.isArray(o.material) ? nuevo : nuevo[0];
    o.castShadow = !vidrio; o.receiveShadow = true; mallas.push(o);
  });
  // 5) ruedas: las mallas con nombre de rueda, por esquinas (signo de x y de z); cada esquina gira sobre el centro de su caja
  const esquinas = new Map();
  raiz.updateMatrixWorld(true);
  raiz.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const nm = nombres(o) + ' ' + ((Array.isArray(o.material) ? o.material[0] : o.material).name || '');
    if (!GLB.ruedas.test(nm) || GLB.fijo.test(nm)) return;
    const b = new THREE.Box3().setFromObject(o, true), c = b.getCenter(new THREE.Vector3());
    if (c.y > 0.9) return;                                   // (un «wheel» que no está abajo: el volante u otra cosa)
    const k = (c.x > 0 ? 'I' : 'D') + (c.z > 0 ? 'del' : 'tras');
    if (!esquinas.has(k)) esquinas.set(k, { mallas: [], caja: new THREE.Box3(), mayor: null, d: 0 });
    const q = esquinas.get(k), d = b.getSize(new THREE.Vector3()).length(); q.mallas.push(o); q.caja.union(b);
    if (d > q.d) { q.d = d; q.mayor = b; }                  // la malla más grande de la esquina (el neumático) marca el centro del giro
  });
  // las ruedas tocan el suelo (y = 0) aunque el modelo traiga algo más bajo que ellas
  if (esquinas.size) {
    let y0 = 0; for (const q of esquinas.values()) y0 += q.mayor.min.y; y0 /= esquinas.size;
    raiz.position.y -= y0; raiz.updateMatrixWorld(true); for (const q of esquinas.values()) q.mayor.translate(V(0, -y0, 0));
    if (Math.abs(y0) > 0.005) console.error(`INFO coche GLB: bajo el coche ${(y0 * 100).toFixed(1)} cm para que las ruedas toquen el suelo`);
  }
  const ruedas = [];
  for (const [k, q] of esquinas) {
    const c = q.mayor.getCenter(new THREE.Vector3()), piv = new THREE.Group(); piv.name = 'rueda_' + k; piv.position.copy(c); G.add(piv);
    G.updateMatrixWorld(true);
    for (const o of q.mallas) piv.attach(o);
    ruedas.push({ gira: piv, del: k.endsWith('del'), sx: k[0] === 'I' ? 1 : -1, eje: 'x' });
    console.error(`INFO coche GLB: rueda ${k} en (${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)}) con ${q.mallas.length} mallas`);
  }
  return { G, cuerpo: raiz, ruedas, mallas: [] };
}

// ------------------------------------------------------------------ build / set
export async function build(S) {
  const G = new THREE.Group(); G.name = 'coche';
  const glb = await cargarGLB();
  let C;
  if (glb) { C = normalizarGLB(glb, materiales()); G.add(C.G); }
  else { C = provisional(S); G.add(C.G); }
  // materiales originales de cada malla de la carrocería (para volver de «fantasma»)
  const M = materiales(), orig = new Map(), fant = new Map();
  const oscuro = m => m.material === M.oscura || m.material === M.carbono || (m.material.color && m.material.color.getHSL({}).l < 0.12);
  C.cuerpo.traverse(m => { if (m.isMesh && m.visible) { orig.set(m, m.material); fant.set(m, conPasosSi(oscuro(m) ? M.fantasmaOsc : M.fantasma, m)); } });
  function conPasosSi(f, m) { return C.mallas.includes(m) ? conPasos(f) : f; }
  const anc = { morro: V(0, 0.5, ZF), cola: V(0, 0.8, ZR), techo: V(0, L.alto, 0), tapaMotor: V(0, 0.98, -1.2), parabrisas: V(0, 1.0, 0.7) };
  let ult = -1;
  function set(e = {}) {
    for (const w of C.ruedas) { const th = w.del ? (e.thDel || 0) : (e.thTras || 0); if (w.eje === 'x') w.gira.rotation.x = th; else w.gira.rotation.z = th * w.sx; }
    const f = cl(e.fantasma || 0);
    if (f !== ult) {
      ult = f;
      C.cuerpo.traverse(m => {
        if (!m.isMesh || !orig.has(m)) return;
        if (f > 0.02) { const fm = fant.get(m), u = sm(f, 0, 1); m.material = fm; fm.userData.op.value = lerp(1.0, 0.62, u); fm.userData.cara.value = lerp(1.0, 0.08, u); m.castShadow = false; m.renderOrder = 5; }
        else { m.material = orig.get(m); m.castShadow = m.material !== M.cristal; m.renderOrder = m.material === M.cristal ? 2 : 0; }
      });
    }
  }
  set({});
  return { G, anc, set };
}

// laboratorio: el coche quieto y una vuelta de cámara
export function demo(S, nombre, t) {
  const P = S.P.coche;
  if (nombre === 'fantasma') P.set({ fantasma: 0.5 + 0.5 * Math.sin(t * 2) });
  else P.set({ thDel: t * 4, thTras: t * 4 });
  const az = nombre === 'detras' ? Math.PI + 0.6 : nombre === 'lado' ? Math.PI / 2 : 0.7 + t * 0.4;
  const r = nombre === 'cerca' ? 3.2 : 6.5;
  S.U.camara(S, V(Math.sin(az) * r, nombre === 'arriba' ? 4.5 : 1.6, Math.cos(az) * r), V(0, 0.55, 0), 32);
  return { mancha: true, foco: V(0, 0.5, 0) };
}
