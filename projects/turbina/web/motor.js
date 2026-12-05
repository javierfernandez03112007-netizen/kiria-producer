// «La turbina»: EL MOTOR entero — un turbofán grande de avión de pasajeros (ventilador de 3 m), genérico y sin marcas, pieza a pieza:
// góndola (labio de entrada de aluminio pulido, capó pintado, inversor), ventilador de 22 palas anchas de titanio con su cono, compresor de
// baja (4 etapas) y de alta (10 etapas), cámara de combustión anular con 20 inyectores, turbina de alta (1 etapa, 68 álabes) y de baja
// (6 etapas), cono y tobera de escape; y por fuera, el pilón bajo el ala.
// Ejes del MOTOR = ejes del mundo: x = eje (el aire entra por −x y sale por +x), arriba +y, metros; el centro del ventilador en x = 0.
// Planos (historia.js): 'ventanilla' y 'final' (desde la ventanilla de la cabina, en vuelo sobre las nubes; la cámara se mete por la boca
// del motor hasta lo oscuro) y 'corte' (el motor cortado por la mitad a lo largo, por z = 0, en un estudio negro).
// EL CORTE: las piezas de revolución se hacen solo de la mitad de atrás (z ≤ 0) + su «tapa» exacta en z = 0 (el perfil, arriba y abajo);
// lo que no es de revolución (álabes, inyectores, puntales) lleva un plano de recorte y se pinta por dentro como la cara cortada (tapa falsa).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';
import { alabeGeo, ALABE, materialesAlabe } from './alabe.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI, TAU = 2 * PI, D = PI / 180;
const PLANO = new THREE.Plane(V(0, 0, -1), 100);   // recorte: se queda n·p + c ≥ 0. Lejos (100) = sin corte; en el corte c = 0 → z ≤ 0

// ------------------------------------------------------------------ medidas (m)
const RF = 1.50;          // radio del ventilador
const XH = -1.55;         // borde del labio de entrada
const XTE = 2.60;         // borde de salida de la góndola (tobera del flujo secundario)
const XN = 4.10;          // salida de la tobera primaria
const XP = 4.78;          // punta del cono de escape

// curva suave por puntos [[x, y], …] (x creciente): Hermite monótona; fuera, el valor del extremo
function curva(K) {
  const n = K.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2); m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return x => {
    if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1];
    let i = 0; while (x > K[i + 1][0]) i++;
    const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * K[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
// línea de fuera de la góndola: labio elíptico (semiejes 1,20 × 0,26 m) hasta el diámetro máximo, y popa que se cierra hasta la tobera
function rExt(x) {
  if (x <= -0.35) { const u = (x + 0.35) / (XH + 0.35); return 1.60 + 0.26 * Math.sqrt(Math.max(0, 1 - u * u)); }
  if (x <= 0.6) return 1.86 - 0.006 * ((x + 0.35) / 0.95) ** 2;
  return 1.854 - 0.454 * (cl((x - 0.6) / (XTE - 0.6))) ** 1.6;
}
// línea de dentro: labio por dentro hasta la garganta, conducto de entrada, caja del ventilador y conducto del secundario que se cierra
function rInt(x) {
  if (x <= -1.27) { const u = (x + 1.27) / (XH + 1.27); return 1.60 - 0.085 * Math.sqrt(Math.max(0, 1 - u * u)); }
  if (x <= -0.40) return 1.515 - 0.010 * (x + 1.27) / 0.87;
  if (x <= 0.90) return 1.505;
  return 1.505 - 0.125 * sm(x, 0.9, XTE);
}
// carenado del núcleo (pared de dentro del conducto secundario), del separador a la tobera primaria
const rCowl = curva([[0.45, 0.705], [0.70, 0.80], [1.0, 0.90], [1.55, 0.985], [2.1, 0.965], [2.6, 0.90], [3.2, 0.80], [3.95, 0.695], [4.10, 0.668]]);
// conducto del núcleo (flujo primario): radio de dentro (cubo) y de fuera (punta), por tramos
const hubA = curva([[-0.32, 0.40], [0.28, 0.465], [0.50, 0.50], [1.10, 0.50], [1.42, 0.30], [2.40, 0.355], [2.56, 0.36]]);
const tipA = curva([[0.45, 0.700], [0.55, 0.680], [1.10, 0.600], [1.42, 0.462], [2.40, 0.395], [2.56, 0.405]]);
const hubT = curva([[2.98, 0.343], [3.16, 0.345], [3.28, 0.370], [3.95, 0.440], [4.10, 0.430]]);
const tipT = curva([[2.98, 0.410], [3.16, 0.405], [3.28, 0.470], [3.95, 0.660], [4.10, 0.628]]);
const hub = x => x < 2.8 ? hubA(x) : hubT(x), tip = x => x < 2.8 ? tipA(x) : tipT(x);

// ------------------------------------------------------------------ geometría: sólidos de revolución alrededor de x
const muestras = (f, x0, x1, n) => { const o = []; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); o.push([x, f(x)]); } return o; };
function limpiar(p) { const o = []; for (const q of p) if (!o.length || Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) > 1e-7) o.push(q); if (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-7) o.pop(); return o; }
function orientar(p) { let A = 0; for (let i = 0; i < p.length; i++) { const [x1, r1] = p[i], [x2, r2] = p[(i + 1) % p.length]; A += x1 * r2 - x2 * r1; } return A < 0 ? p.slice().reverse() : p.slice(); }
// perfil CERRADO [[x, r], …] girado alrededor de x. Las columnas empiezan en a = π (abajo) y la primera mitad es la de atrás (z ≤ 0).
// o.medio → solo la mitad de atrás (para el corte). Normales lisas entre tramos que giran menos que o.pliegue (rad), vivas si giran más.
function revX(perfil, n = 96, o = {}) {
  const p = orientar(limpiar(perfil)), m = p.length;
  const medio = !!o.medio, cols = medio ? Math.max(2, Math.round(n / 2)) : n, span = medio ? PI : TAU;
  const sn = [];
  for (let i = 0; i < m; i++) { const [x1, r1] = p[i], [x2, r2] = p[(i + 1) % m], dx = x2 - x1, dr = r2 - r1, l = Math.hypot(dx, dr) || 1; sn.push([dr / l, -dx / l]); }
  const cp = Math.cos(o.pliegue ?? 0.6);
  const nv = (i, fin) => { const j = fin ? (i + 1) % m : (i - 1 + m) % m, a = sn[i], b = sn[j]; if (a[0] * b[0] + a[1] * b[1] > cp) { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; } return a; };
  const pos = [], nor = [], uv = [], idx = [], segs = [];
  let L = 0;
  for (let i = 0; i < m; i++) {
    const A = p[i], B = p[(i + 1) % m], len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (A[1] < 1e-6 && B[1] < 1e-6) { L += len; continue; }
    const base = pos.length / 3;
    for (let e = 0; e < 2; e++) {
      const [x, r] = e ? B : A, [nx, nr] = nv(i, e), v = L + (e ? len : 0);
      for (let j = 0; j <= cols; j++) {
        const a = PI + span * j / cols, c = Math.cos(a), s = Math.sin(a);
        pos.push(x, r * c, r * s); nor.push(nx, nr * c, nr * s); uv.push((j / cols) * (span / TAU), v);
      }
    }
    segs.push(base); L += len;
  }
  for (let j = 0; j < cols; j++) for (const b of segs) { const a0 = b + j, b0 = b + cols + 1 + j; idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// TAPA del corte: el perfil en el plano z = 0, arriba (y = r) y abajo (y = −r), mirando a +z. Color por vértice (tinte de la pieza)
function tapa(perfil, tinte = [1, 1, 1]) {
  const p = orientar(limpiar(perfil)), pts = p.map(q => new THREE.Vector2(q[0], q[1]));
  let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts, []); } catch (e) { return null; }
  const pos = [], nor = [], uv = [], col = [];
  for (const sg of [1, -1]) for (const [a, b, c] of tris) {
    let T = [pts[a], pts[b], pts[c]].map(q => [q.x, sg * q.y]);
    if ((T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (T[1][1] - T[0][1]) < 0) T = [T[0], T[2], T[1]];
    for (const [x, y] of T) { pos.push(x, y, 0); nor.push(0, 0, 1); uv.push(x / 0.12, y / 0.12); col.push(...tinte); }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
// piel: camino [[x, r], …] con espesor e hacia su izquierda (lado = 1) o derecha (−1) → perfil cerrado
function piel(cam, e, lado = 1) {
  const off = cam.map((p, i) => {
    const a = cam[Math.max(0, i - 1)], b = cam[Math.min(cam.length - 1, i + 1)], dx = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dx, dr) || 1;
    return [p[0] - dr / l * e * lado, Math.max(0, p[1] + dx / l * e * lado)];
  });
  return [...cam, ...off.reverse()];
}
// anillo de sección rectangular con chaflán ch
const anillo = (x0, x1, r0, r1, ch = 0.002) => [[x0 + ch, r0], [x1 - ch, r0], [x1, r0 + ch], [x1, r1 - ch], [x1 - ch, r1], [x0 + ch, r1], [x0, r1 - ch], [x0, r0 + ch]];
// banda entre dos curvas de radio (de x0 a x1): de rA(x) a rB(x)
const banda = (fA, fB, x0, x1, n = 24) => [...muestras(fA, x0, x1, n), ...muestras(fB, x0, x1, n).reverse()];
// disco de rotor (llanta, alma y cubo) centrado en xc: llanta de rA a rB (ancho wr), alma de espesor wa, cubo de r0 a r1 (ancho wc)
function disco(xc, rB, rA, wr, wa, r1, r0, wc) {
  const h = wr / 2, a = wa / 2, c = wc / 2, f = Math.min(0.012, (rA - r1) * 0.2);
  return [[xc - h, rB], [xc - h, rA], [xc - a - f, rA - f * 0.3], [xc - a, rA - f], [xc - a, r1 + f], [xc - a - f, r1 + f * 0.3], [xc - c, r1], [xc - c, r0 + 0.003], [xc - c + 0.003, r0],
    [xc + c - 0.003, r0], [xc + c, r0 + 0.003], [xc + c, r1], [xc + a + f, r1 + f * 0.3], [xc + a, r1 + f], [xc + a, rA - f], [xc + a + f, rA - f * 0.3], [xc + h, rA], [xc + h, rB]];
}

// ------------------------------------------------------------------ geometría: álabes
// sección: línea media en arco (su ángulo pasa de b1 en el borde de ataque a b2 en el de salida, medidos desde +x hacia +z), espesor NACA
// (t/c), cuerda L, centrada en la mitad de la cuerda → contorno [x, z] (extradós del borde de ataque al de salida y vuelta por el intradós)
function seccion(L, b1, b2, tc, nc) {
  const K = 48, cam = [[0, 0]]; let x = 0, z = 0;
  for (let k = 1; k <= K; k++) { const b = lerp(b1, b2, (k - 0.5) / K); x += Math.cos(b) / K; z += Math.sin(b) / K; cam.push([x, z]); }
  const k0 = L / Math.hypot(x, z), up = [], lo = [];
  for (let i = 0; i <= nc; i++) {
    const c = 0.5 - 0.5 * Math.cos(PI * i / nc), f = c * K, i0 = Math.min(K - 1, Math.floor(f)), t = f - i0;
    const px = lerp(cam[i0][0], cam[i0 + 1][0], t) * k0, pz = lerp(cam[i0][1], cam[i0 + 1][1], t) * k0, b = lerp(b1, b2, c);
    const th = 5 * tc * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4) * L;
    const nx = -Math.sin(b), nz = Math.cos(b);
    up.push([px + nx * th, pz + nz * th]); lo.push([px - nx * th, pz - nz * th]);
  }
  const cx = x * k0 / 2, cz = z * k0 / 2;
  return [...up, ...lo.slice(1, -1).reverse()].map(([a, b]) => [a - cx, b - cz]);
}
// álabe entero en coordenadas del álabe (radial +y, eje x, tangencial z), envuelto en el cilindro de cada radio:
// o = { rh, rt, ns, nc, L(s), b1(s), b2(s), tc(s), xs(s) (desplazamiento axial), zs(s) (inclinación tangencial) }, s = 0 raíz … 1 punta
function alabe(o) {
  const ns = o.ns || 4, nc = o.nc || 8, loops = [], secs = [];
  for (let i = 0; i <= ns; i++) {
    const s = i / ns, r = lerp(o.rh, o.rt, s), sec = seccion(o.L(s), o.b1(s), o.b2(s), o.tc(s), nc);
    const xs = o.xs ? o.xs(s) : 0, zs = o.zs ? o.zs(s) : 0;
    secs.push(sec);
    loops.push(sec.map(([x, z]) => { const X = x + xs, Z = z + zs, a = Z / r; return [X, r * Math.cos(a), r * Math.sin(a)]; }));
  }
  const M = loops[0].length, pos = [], idx = [];
  for (const L of loops) for (const p of L) pos.push(...p);
  for (let i = 0; i < ns; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M, c = (i + 1) * M + k, d = (i + 1) * M + (k + 1) % M; idx.push(a, c, b, b, c, d); }
  const lado = new THREE.BufferGeometry(); lado.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lado.setIndex(idx); lado.computeVertexNormals();
  // que las normales miren hacia fuera (si no, se da la vuelta a los triángulos)
  { const P = lado.attributes.position, N = lado.attributes.normal, i0 = Math.floor(ns / 2) * M + Math.floor(nc / 2); let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < M; k++) { const j = Math.floor(ns / 2) * M + k; cx += P.getX(j); cy += P.getY(j); cz += P.getZ(j); } cx /= M; cy /= M; cz /= M;
    if ((P.getX(i0) - cx) * N.getX(i0) + (P.getY(i0) - cy) * N.getY(i0) + (P.getZ(i0) - cz) * N.getZ(i0) < 0) { for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } lado.setIndex(idx); lado.computeVertexNormals(); } }
  // tapas de la punta y de la raíz
  const caps = [];
  for (const [i, sg] of [[ns, 1], [0, -1]]) {
    const sec = secs[i], tris = THREE.ShapeUtils.triangulateShape(sec.map(([x, z]) => new THREE.Vector2(x, z)), []), L = loops[i];
    const cp = [], cn = [];
    const r = lerp(o.rh, o.rt, i / ns);
    for (const t of tris) { let T = t.map(k => L[k]); const e1 = V(...T[1]).sub(V(...T[0])), e2 = V(...T[2]).sub(V(...T[0])), n = e1.cross(e2); if (n.y * sg < 0) T = [T[0], T[2], T[1]]; for (const p of T) { cp.push(...p); cn.push(0, sg, 0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
    g.setIndex([...Array(cp.length / 3).keys()]); caps.push(g);
  }
  const g = mergeGeometries([lado, ...caps]);
  const uv = new Float32Array(g.attributes.position.count * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// ------------------------------------------------------------------ texturas (procedurales, una vez)
let TX = null;
// marcas de mecanizado a la escala en que se ven (como en el módulo del ABS): bandas suaves de un plato y un velo de grano; 1 UV = 0,1 m
function mecanizado(w, R, f, P, sem, o) {
  const N = w * w, B = new Float32Array(N), A = new Float32Array(N), n = ruido(128, 128, 10, 4, sem);
  for (let y = 0; y < w; y++) {
    const v = y / w * 0.1, pas = Math.floor(v / P), dv = v - (pas + 0.5) * P, q = R - Math.sqrt(Math.max(0, R * R - dv * dv));
    const b = 0.5 + 0.5 * Math.cos(2 * (Math.asin(cl(dv / R, -1, 1)) - (o.f0 ?? 0.4)));
    for (let x = 0; x < w; x++) { const k = (x / w * 0.1 + q) / f + pas * 0.37, i = y * w + x; B[i] = b; A[i] = 0.5 + 0.5 * Math.cos((k - Math.floor(k)) * 2 * PI); }
  }
  const gr = i => n[(((i / w) | 0) >> 3 & 127) * 128 + ((i % w) >> 3 & 127)];
  return { r: texDe(B, w, w, (b, i) => o.r0 + o.rb * b + o.rg * gr(i)), c: texDe(B, w, w, (b, i) => 1 - o.cb * (1 - b) - o.cg * gr(i), true), n: normalMap(blur(A, w, w, 1), w, w, o.k) };
}
function texturas() {
  if (TX) return TX; TX = {};
  { const t = mecanizado(512, 0.05, 0.0012, 0.05, 41, { r0: 0.24, rb: 0.10, rg: 0.05, cb: 0.05, cg: 0.03, k: 0.3, f0: 0.4 }); TX.corR = t.r; TX.corC = t.c; TX.corN = t.n; }
  // la espiral blanca del cono (marca de giro, como en los motores de verdad; sin logotipos): u = alrededor, v = a lo largo del perfil (m)
  { const w = 1024, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = (1 - y / h) * 0.9, k = ((u * 1 - v * 0.55 + 10) % 1 + 1) % 1, banda = sm(k, 0.0, 0.01) * (1 - sm(k, 0.075, 0.085)) * sm(v, 0.05, 0.12);
      const base = 0.075, i = (y * w + x) * 4, val = lerp(base, 0.86, banda);
      im.data[i] = im.data[i + 1] = im.data[i + 2] = val * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); TX.espiral = new THREE.CanvasTexture(c); TX.espiral.colorSpace = THREE.SRGBColorSpace; TX.espiral.wrapS = THREE.RepeatWrapping; TX.espiral.anisotropy = 8; }
  // grano fino de la pintura (piel de naranja muy suave) y del titanio pulido
  { const n = ruido(256, 256, 2.0, 3, 7); TX.piel = normalMap(n, 256, 256, 0.8); }
  return TX;
}

// ------------------------------------------------------------------ materiales
let M = null;
// piezas sueltas que corta el plano: se recortan y por dentro (caras de atrás) se pintan como una cara cortada (tapa falsa)
function tapaFalsa(m, tc) {
  m.userData.libre = m.clone();          // el gemelo sin recorte (para los que no tocan el corte)
  m.clippingPlanes = [PLANO]; m.side = THREE.DoubleSide;
  const c = new THREE.Color(tc);
    m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)});`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (!gl_FrontFacing) roughnessFactor = 0.3;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (!gl_FrontFacing) metalnessFactor = 1.0;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (!gl_FrontFacing) normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);');
  };
  m.customProgramCacheKey = () => 'corta' + tc;
  return m;
}
function materiales() {
  const T = texturas(), k = v => new THREE.Vector2(v, v);
  const std = o => new THREE.MeshStandardMaterial(o);
  M = {};
  M.pintura = new THREE.MeshPhysicalMaterial({ color: 0xe6e7e5, roughness: 0.34, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, normalMap: T.piel, normalScale: k(0.04) });
  M.labio = std({ color: 0xd9dcdf, metalness: 1, roughness: 0.12 });
  M.conducto = std({ color: 0x55585c, metalness: 0.1, roughness: 0.6 });           // paneles acústicos de dentro de la góndola
  M.cajaFan = std({ color: 0x73777c, metalness: 0.5, roughness: 0.48 });
  M.cavidad = std({ color: 0x34363a, metalness: 0.3, roughness: 0.7 });            // por dentro de los capós
  M.cono = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: T.espiral, roughness: 0.3, metalness: 0.0, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  M.cubo = std({ color: 0xb4b6b8, metalness: 1, roughness: 0.32 });
  M.carenado = std({ color: 0x8e9194, metalness: 0.6, roughness: 0.42 });          // carenado del núcleo (por fuera)
  M.caja = std({ color: 0xb9bbbd, metalness: 1, roughness: 0.36 });                // cajas del compresor (acero y titanio)
  M.cajaCal = std({ color: 0xab9d8e, metalness: 1, roughness: 0.42 });             // las calientes (níquel con tono de calor)
  M.disco = std({ color: 0xcdcbc7, metalness: 1, roughness: 0.27 });               // discos de níquel mecanizados
  M.liner = std({ color: 0x9a8a78, metalness: 0.6, roughness: 0.5 });              // camisa de la cámara (níquel con el color del calor)
  M.manta = std({ color: 0x3c3c3b, metalness: 0.2, roughness: 0.8 });              // manta térmica por dentro del carenado
  M.tobera = std({ color: 0xa39d95, metalness: 1, roughness: 0.44 });
  M.eje = std({ color: 0xc4c6c8, metalness: 1, roughness: 0.2 });
  M.tubo = std({ color: 0xbcb2a2, metalness: 1, roughness: 0.28 });
  M.oscuro = new THREE.MeshBasicMaterial({ color: 0x020202 });
  // la cara cortada: metal mecanizado (cada pieza con su tinte por vértice)
  M.corte = std({ color: 0xffffff, vertexColors: true, map: T.corC, metalness: 1, roughness: 1, roughnessMap: T.corR, normalMap: T.corN, normalScale: k(0.09) });
  // álabes y piezas sueltas que se cortan con el plano: por dentro se pintan como la cara cortada (tapa falsa)
  const corta = (o, tc) => tapaFalsa(std(o), tc);
  M.titanio = corta({ color: 0xb3b0ab, metalness: 1, roughness: 0.24 }, 0xb8b9ba);
  M.alComp = corta({ color: 0xbfc1c3, metalness: 1, roughness: 0.27 }, 0xb8b9ba);
  M.alComp2 = corta({ color: 0xb9b3aa, metalness: 1, roughness: 0.3 }, 0xb8b9ba);   // las últimas etapas (acero/níquel, algo más cálido)
  M.alTurb = corta({ color: 0xb0a698, metalness: 1, roughness: 0.36 }, 0xb6b3ad);
  M.alHPT = corta({ color: 0xc2b8a8, metalness: 1, roughness: 0.4 }, 0xb6b3ad);      // álabes guía de la turbina de alta
  // los 68 álabes de la turbina de alta: los materiales del álabe compartido (alabe.js: cerámica en el perfil y la plataforma, metal en el resto)
  { const MA = materialesAlabe(); M.hptCer = tapaFalsa(MA.ceramica.clone(), 0xb6b3ad); M.hptMet = tapaFalsa(MA.metal.clone(), 0xb6b3ad); }    // con su capa de cerámica
  M.pieza = corta({ color: 0xaeb1b5, metalness: 1, roughness: 0.34 }, 0xb8b9ba);      // inyectores, puntales
  return M;
}

// ------------------------------------------------------------------ registro de sólidos de revolución
// cada sólido: perfil, material, n (columnas), tinte de la tapa, ext (se ve por fuera en vuelo → también entero)
const SOL = [];
const sol = (perfil, mat, o = {}) => { SOL.push({ perfil, mat, n: o.n ?? 96, nCorte: o.nCorte, tinte: o.tinte ?? [1, 1, 1], ext: !!o.ext, pliegue: o.pliegue, corte: o.corte ?? true, soloTapa: !!o.soloTapa }); };
const T_PANAL = [0.20, 0.20, 0.21], T_MANTA = [0.25, 0.25, 0.25], T_NAC = [0.30, 0.31, 0.32], T_AL = [0.82, 0.83, 0.84], T_TI = [0.56, 0.55, 0.53], T_NI = [0.64, 0.61, 0.57], T_AC = [0.60, 0.61, 0.62];

// ------------------------------------------------------------------ LA GÓNDOLA
function gondola() {
  const e = 0.010;
  // labio en D (aluminio pulido): de x = −1,22 por fuera, alrededor de la nariz y por dentro hasta −1,22; hueco por dentro
  const lab = [];
  const th0 = Math.acos((-0.35 + 1.22) / 1.20);
  for (let i = 0; i <= 14; i++) { const th = lerp(th0, 0, (i / 14) ** 0.8); lab.push([-0.35 - 1.20 * Math.cos(th), 1.60 + 0.26 * Math.sin(th)]); }
  for (let i = 1; i <= 9; i++) { const th = lerp(0, PI / 2, i / 9); lab.push([-1.27 - 0.28 * Math.cos(th), 1.60 - 0.085 * Math.sin(th)]); }
  lab.push([-1.22, rInt(-1.22)]);
  sol(piel(lab, 0.006, 1), M.labio, { ext: true, n: 192, nCorte: 128, tinte: T_AL, pliegue: 1.2 });
  sol(anillo(-1.245, -1.225, rInt(-1.235) + 0.006, rExt(-1.235) - 0.006, 0.001), M.cavidad, { tinte: T_AL });   // mamparo de delante
  // capó de la entrada, del ventilador y del inversor (pintados), con juntas de 8 mm entre paneles
  const capo = (x0, x1) => sol(piel(muestras(rExt, x0, x1, 14), e, -1), M.pintura, { ext: true, n: 192, nCorte: 128, tinte: T_NAC, pliegue: 1.2 });
  capo(-1.22, -0.45); capo(-0.442, 0.95); capo(0.958, XTE - 0.30);
  // borde de salida (cuña) de la tobera del secundario
  sol([...muestras(rExt, XTE - 0.30, XTE, 5), ...muestras(x => rInt(x) + 0.0005, XTE - 0.30, XTE, 5).reverse()], M.pintura, { ext: true, n: 192, nCorte: 128, tinte: T_NAC });
  // conducto de entrada: panel acústico grueso
  sol(piel(muestras(rInt, -1.22, -0.42, 8), 0.035, 1), M.conducto, { ext: true, n: 192, nCorte: 128, tinte: T_NAC });
  // caja del ventilador (gruesa, con bridas y nervios de contención)
  sol([[-0.42, 1.505], [0.45, 1.505], [0.45, 1.63], [0.43, 1.63], [0.43, 1.585], [0.18, 1.585], [0.18, 1.607], [0.12, 1.607], [0.12, 1.585], [-0.12, 1.585], [-0.12, 1.607], [-0.18, 1.607], [-0.18, 1.585], [-0.40, 1.585], [-0.40, 1.63], [-0.42, 1.63]], M.cajaFan, { ext: true, n: 192, nCorte: 128, tinte: T_AL });
  // pared de fuera del conducto secundario, detrás del ventilador
  sol(piel(muestras(rInt, 0.45, XTE - 0.30, 12), 0.022, 1), M.conducto, { ext: true, n: 192, nCorte: 128, tinte: T_NAC });
  // mamparos entre la pared del conducto y el capó
  sol(anillo(-0.45, -0.43, rInt(-0.44) + 0.035, rExt(-0.44) - e, 0.001), M.cavidad, { tinte: T_NAC });
  sol(anillo(0.94, 0.96, rInt(0.95) + 0.022, rExt(0.95) - e, 0.001), M.cavidad, { tinte: T_NAC });
  // relleno de la góndola entre la piel pintada y la pared del conducto (estructura de panal): solo se ve su cara cortada
  const rDentro = x => x < -0.42 ? rInt(x) + 0.036 : x < 0.45 ? 1.632 : rInt(x) + 0.023;
  sol([...muestras(x => rExt(x) - e - 0.001, -1.22, XTE - 0.31, 24), ...muestras(rDentro, -1.22, XTE - 0.31, 24).reverse()], M.cavidad, { tinte: T_PANAL, soloTapa: true });
  // el separador (nariz afilada entre el flujo primario y el secundario) y el carenado del núcleo
  sol([...muestras(rCowl, 0.45, 0.62, 5), ...muestras(x => tipA(x) - 0.001, 0.45, 0.62, 5).reverse()], M.carenado, { ext: true, n: 160, nCorte: 112, tinte: T_AL });
  sol(piel(muestras(rCowl, 0.62, 3.95, 22), 0.012, -1), M.carenado, { ext: true, n: 160, nCorte: 112, tinte: T_AL });
  sol(piel(muestras(x => rCowl(x) - 0.014, 0.70, 3.88, 18), 0.006, -1), M.manta, { nCorte: 96, tinte: T_MANTA });   // manta térmica por dentro
  // tobera primaria y cono de escape (piel de 8 mm con mamparo)
  sol(piel([[3.95, 0.695], [4.02, 0.684], [XN, 0.668]], 0.03, -1), M.tobera, { ext: true, n: 160, tinte: T_NI });
  const cono = []; for (let i = 0; i <= 14; i++) { const u = i / 14, x = lerp(3.95, XP, u); cono.push([x, 0.44 * Math.pow(Math.max(0, 1 - Math.pow(u, 1.6)), 0.62)]); }
  sol(piel(cono.slice(0, -1).concat([[XP, 0.0005]]), 0.008, -1), M.tobera, { ext: true, n: 160, tinte: T_NI });
  sol(anillo(4.20, 4.215, 0.05, 0.41, 0.001), M.tobera, { tinte: T_NI });
}

// ------------------------------------------------------------------ EL VENTILADOR (cubo y cono; las palas van en filas)
function ventiladorFijo() {
  // cono (ojiva) delante del cubo
  const c = []; for (let i = 0; i <= 28; i++) { const s = i / 28; c.push([lerp(-0.98, -0.32, s), 0.40 * Math.pow(1 - (1 - s) ** 2, 0.62)]); }
  c[0][1] = 0;
  CONO.perfil = [...c, [-0.32, 0.40], [-0.32, 0.0]];
  // cubo: plataforma bajo las palas, disco con sus ranuras y cono al eje
  sol([[-0.32, 0.37], [-0.32, 0.40], [0.28, 0.465], [0.30, 0.465], [0.30, 0.42], [0.20, 0.38], [0.10, 0.37], [0.10, 0.20], [0.14, 0.16], [0.14, 0.11], [-0.04, 0.11], [-0.04, 0.16], [0.0, 0.20], [0.0, 0.37], [-0.15, 0.37]], M.cubo, { ext: true, n: 128, tinte: T_TI });
  // cono que une el disco del ventilador con el eje de baja
  sol(piel([[0.12, 0.13], [0.30, 0.10], [0.45, 0.068]], 0.012, -1), M.disco, { tinte: T_TI });
  // tambor del compresor de baja colgado del disco del ventilador
  sol(piel([[0.28, 0.462], [0.50, 0.485], [1.10, 0.485]], 0.012, -1), M.disco, { tinte: T_TI });
}
const CONO = {};

// ------------------------------------------------------------------ FILAS DE ÁLABES (InstancedMesh; las de los rotores giran)
const FILAS = [];
// fila de álabes: dos InstancedMesh con la misma geometría: «im» (recortada por el plano, con tapa falsa) solo para los que tocan el corte y
// «imL» (sin recorte: sin discard, así el test de profundidad temprano funciona y cuesta mucho menos) para el resto
function fila(G, geo, mat, N, o = {}) {
  const libre = Array.isArray(mat) ? mat.map(m => m.userData.libre || m) : (mat.userData.libre || mat);
  const im = new THREE.InstancedMesh(geo, mat, N), imL = new THREE.InstancedMesh(geo, libre, N);
  geo.computeBoundingBox(); const bb = geo.boundingBox, rb = Math.max(Math.abs(bb.min.y), Math.abs(bb.max.y), Math.abs(bb.min.z), Math.abs(bb.max.z)) + 0.01;
  for (const m of [im, imL]) { m.castShadow = m.receiveShadow = !!o.sombra; G.add(m); m.boundingSphere = new THREE.Sphere(V((bb.min.x + bb.max.x) / 2, 0, 0), Math.hypot(rb, (bb.max.x - bb.min.x) / 2)); }
  const F = { im, imL, N, a0: o.a0 ?? rnd(N * 3.7 + (o.x ?? 0) * 11) * TAU, rotor: o.rotor || '', delta: o.delta ?? 0.12, x: o.x ?? 0, tipo: o.tipo || '', rh: o.rh ?? 0, rt: o.rt ?? rb };
  FILAS.push(F); return F;
}
const _m4 = new THREE.Matrix4();
// ¿tapa el tambor (radio rh) la línea de vista entre la punta del álabe (ángulo a, radio rt) y la cámara (cy, cz)?
function tapado(a, rt, rh, cy, cz) {
  const py = rt * Math.cos(a), pz = rt * Math.sin(a), dy = cy - py, dz = cz - pz, L2 = dy * dy + dz * dz, s = -(py * dy + pz * dz) / L2;
  if (s <= 0 || s >= 1) return false;
  const qy = py + s * dy, qz = pz + s * dz; return qy * qy + qz * qz < rh * rh;
}
function ponerFila(F, ang, corte, cy = 0, cz = 10) {
  let k = 0, kL = 0; const rh = F.rh * 0.95 - 0.01, d = F.delta;
  for (let i = 0; i < F.N; i++) {
    let a = F.a0 + TAU * i / F.N + ang; a = ((a % TAU) + TAU) % TAU;
    if (corte) {
      if (a > d && a < PI - d) continue;                         // entero en la mitad de delante (z > 0): recortado
      if (rh > 0 && tapado(a - d, F.rt, rh, cy, cz) && tapado(a + d, F.rt, rh, cy, cz)) continue;   // detrás del tambor: no se ve
      _m4.makeRotationX(a);
      if (a <= d || a >= TAU - d || Math.abs(a - PI) <= d) F.im.setMatrixAt(k++, _m4); else F.imL.setMatrixAt(kL++, _m4);
    } else { _m4.makeRotationX(a); F.imL.setMatrixAt(kL++, _m4); }
  }
  F.im.count = k; F.imL.count = kL; F.im.visible = k > 0; F.imL.visible = kL > 0;
  F.im.instanceMatrix.needsUpdate = F.imL.instanceMatrix.needsUpdate = true;
}

// pala del ventilador: cuerda ancha, flecha hacia atrás en la punta, mucho calado arriba
function palaFan() {
  return alabe({ rh: 0.40, rt: RF - 0.004, ns: 14, nc: 18,
    L: s => 0.30 + 0.29 * Math.pow(s, 0.75), b1: s => -(30 + 33 * s) * D, b2: s => (8 - 58 * Math.pow(s, 1.1)) * D, tc: s => lerp(0.10, 0.022, Math.pow(s, 0.7)),
    xs: s => -0.03 + 0.11 * s * s, zs: s => -0.04 * s * s });
}
// álabe de compresor (rotor o estátor) entre rh y rt, cuerda L
function alComp(rh, rt, L, rotor, ns = 3, nc = 7) {
  return rotor ? alabe({ rh: rh - 0.004, rt: rt - 0.002, ns, nc, L: s => L * (1.0 - 0.08 * s), b1: s => -(46 + 12 * s) * D, b2: s => -(12 + 14 * s) * D, tc: s => lerp(0.09, 0.045, s) })
    : alabe({ rh: rh + 0.002, rt: rt + 0.004, ns, nc, L: s => L, b1: s => (40 - 6 * s) * D, b2: s => (-2 + 2 * s) * D, tc: s => 0.07 });
}
function alTurb(rh, rt, L, rotor, ns = 3, nc = 8) {
  return rotor ? alabe({ rh: rh - 0.004, rt: rt - 0.002, ns, nc, L: s => L * (1.0 - 0.1 * s), b1: s => (38 - 20 * s) * D, b2: s => -(58 + 8 * s) * D, tc: s => lerp(0.20, 0.10, s) })
    : alabe({ rh: rh + 0.002, rt: rt + 0.004, ns, nc, L: s => L, b1: s => (2) * D, b2: s => (66 - 4 * s) * D, tc: s => 0.18 });
}

// ------------------------------------------------------------------ EL NÚCLEO
const ETAPAS = [];   // { grupo: 'lpc'|'hpc'|'hpt'|'lpt', x0, x1, rotor }
function nucleo(GC) {
  // --- compresor de baja (4 etapas) + álabes guía de entrada
  const filasA = [];
  let x = 0.515;
  filasA.push(['igv', x, 0.035]); x += 0.05;
  for (let i = 0; i < 4; i++) { filasA.push(['r', x, 0.050 - i * 0.003]); x += 0.062 - i * 0.003; filasA.push(['s', x, 0.044 - i * 0.003]); x += 0.056 - i * 0.003; }
  let ia = 0, ib = 0;
  for (const [t, x0, w] of filasA) {
    const xc = x0 + w / 2, rh = hub(xc), rt = tip(xc), rot = t === 'r';
    const n = t === 'igv' ? 56 : rot ? [62, 58, 56, 54][ia++] : [76, 74, 72, 70][ib++];
    const g = alComp(rh, rt, w * 1.12, rot); g.translate(xc, 0, 0);
    fila(GC, g, M.alComp, n, { rotor: rot ? 'lp' : '', x: xc, rh, rt });
    ETAPAS.push({ grupo: 'lpc', x0, x1: x0 + w, rotor: rot });
    // plataformas: el estátor lleva un anillo abajo (fijo) y el rotor va sobre el tambor
    if (!rot) sol(anillo(x0 - 0.002, x0 + w + 0.002, rh - 0.012, rh, 0.002), M.caja, { tinte: T_TI });
  }
  // caja del compresor de baja
  sol(banda(x => tipA(x) + 0.002, x => tipA(x) + 0.018, 0.50, 1.10, 6), M.caja, { tinte: T_TI });
  sol(anillo(0.80, 0.815, tipA(0.81) + 0.018, tipA(0.81) + 0.04, 0.001), M.caja, { tinte: T_TI });
  // --- conducto de transición (cuello de cisne) con sus puntales
  sol(banda(x => tipA(x) + 0.002, x => tipA(x) + 0.020, 1.10, 1.44, 10), M.caja, { tinte: T_AL });
  sol(banda(x => hubA(x) - 0.020, x => hubA(x) - 0.002, 1.10, 1.44, 10), M.caja, { tinte: T_AL });
  { const xc = 1.26, g = alabe({ rh: hub(1.26) - 0.02, rt: tip(1.26) + 0.02, ns: 6, nc: 10, L: s => 0.17, b1: s => 0, b2: s => 0, tc: s => 0.16, xs: s => 0 });
    // el puntal sigue al conducto: se inclina hacia dentro con él
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x0 = P.getX(i), y0 = P.getY(i), z0 = P.getZ(i), r = Math.hypot(y0, z0), f = (r - (hub(1.26) - 0.02)) / (tip(1.26) - hub(1.26) + 0.04), xx = xc + x0; const rn = lerp(hub(xx) - 0.02, tip(xx) + 0.02, f), k = rn / r; P.setXYZ(i, xx, y0 * k, z0 * k); }
    g.computeVertexNormals(); fila(GC, g, M.pieza, 8, { x: xc, a0: PI / 8, delta: 0.2 }); }
  // cojinetes y caja del cojinete de delante, bajo el separador
  sol(anillo(0.42, 0.56, 0.068, 0.10, 0.004), M.caja, { tinte: T_AC });
  sol(piel([[0.42, 0.10], [0.50, 0.22], [0.60, 0.40], [0.70, 0.468]], 0.012, 1), M.caja, { tinte: T_AC });
  // --- compresor de alta: guía de entrada + 10 etapas
  x = 1.45;
  const filasB = [['igv', x, 0.032]]; x += 0.040;
  for (let i = 0; i < 10; i++) { const w = lerp(0.050, 0.028, i / 9); filasB.push(['r', x, w]); x += w + 0.010; filasB.push(['s', x, w * 0.85]); x += w * 0.85 + 0.010; }
  const XHPC1 = x;   // ≈ 2,40
  const nR = [38, 44, 50, 56, 62, 68, 72, 76, 78, 80], nS = [56, 62, 68, 74, 80, 84, 88, 92, 94, 96];
  let ir = 0, is = 0;
  for (const [t, x0, w] of filasB) {
    const xc = x0 + w / 2, rh = hub(xc), rt = tip(xc), rot = t === 'r';
    const n = t === 'igv' ? 50 : rot ? nR[ir++] : nS[is++];
    const g = alComp(rh, rt, w * 1.15, rot); g.translate(xc, 0, 0);
    fila(GC, g, xc > 2.05 ? M.alComp2 : M.alComp, n, { rotor: rot ? 'hp' : '', x: xc, rh, rt });
    ETAPAS.push({ grupo: 'hpc', x0, x1: x0 + w, rotor: rot });
    if (rot) sol(disco(xc, rh, rh - 0.030, w + 0.006, 0.010, lerp(0.15, 0.17, (xc - 1.45) / 0.95), lerp(0.115, 0.135, (xc - 1.45) / 0.95), w * 0.9 + 0.01), M.disco, { tinte: T_NI, n: 96 });
    else sol(anillo(x0 - 0.002, x0 + w + 0.002, rh - 0.014, rh, 0.002), M.caja, { tinte: T_NI });
  }
  // tambor del compresor de alta (une las llantas de los discos por debajo de los estátores)
  sol(banda(x => hubA(x) - 0.034, x => hubA(x) - 0.026, 1.47, XHPC1 - 0.01, 8), M.disco, { tinte: T_NI });
  // caja del compresor de alta, con bridas y los anillos de mando de los estátores variables por fuera
  sol(banda(x => tipA(x) + 0.002, x => tipA(x) + 0.016, 1.44, XHPC1 + 0.02, 8), M.caja, { tinte: T_NI });
  for (const xf of [1.44, 1.72, 2.02]) sol(anillo(xf, xf + 0.016, tipA(xf) + 0.016, tipA(xf) + 0.045, 0.002), M.caja, { tinte: T_NI });
  for (let i = 0; i < 4; i++) { const xs = filasB[2 + 2 * i][1] + 0.01; sol(anillo(xs, xs + 0.012, tipA(xs) + 0.05, tipA(xs) + 0.062, 0.003), M.cajaOscura ?? M.caja, { tinte: T_AC, n: 128 }); }
  // --- difusor y cámara de combustión
  sol(banda(x => tipA(x) + 0.002, x => tipA(x) + 0.012, XHPC1, 2.53, 8), M.caja, { tinte: T_NI });
  sol(banda(x => hubA(x) - 0.012, x => hubA(x) - 0.002, XHPC1, 2.53, 8), M.caja, { tinte: T_NI });
  // carcasa de fuera de la cámara y la de dentro
  sol(piel([[2.40, 0.41], [2.47, 0.47], [2.53, 0.56], [2.60, 0.598], [2.75, 0.605], [2.95, 0.60], [3.02, 0.56], [3.06, 0.45], [3.10, 0.432]], 0.012, 1), M.cajaCal, { tinte: T_NI, n: 128 });
  sol(piel([[2.53, 0.352], [2.58, 0.30], [2.64, 0.278], [2.92, 0.278], [2.97, 0.30], [3.0, 0.335]], 0.010, -1), M.cajaCal, { tinte: T_NI, n: 128 });
  // camisa (pared de fuera y de dentro) y la cúpula con su capota
  const LO = [[2.585, 0.506], [2.68, 0.510], [2.80, 0.494], [2.90, 0.455], [2.985, 0.412]], LI = [[2.585, 0.334], [2.70, 0.330], [2.85, 0.334], [2.985, 0.343]];
  LINER.o = curva(LO); LINER.i = curva(LI);
  sol(piel(muestras(LINER.o, 2.585, 2.985, 10), 0.005, 1), M.liner, { tinte: T_NI, n: 128 });
  sol(piel(muestras(LINER.i, 2.585, 2.985, 8), 0.005, -1), M.liner, { tinte: T_NI, n: 128 });
  sol(anillo(2.575, 2.587, 0.334, 0.511, 0.002), M.liner, { tinte: T_NI, n: 128 });
  sol(piel([[2.585, 0.511], [2.56, 0.505], [2.535, 0.485]], 0.004, 1), M.liner, { tinte: T_NI, n: 128 });
  sol(piel([[2.585, 0.334], [2.56, 0.342], [2.535, 0.362]], 0.004, -1), M.liner, { tinte: T_NI, n: 128 });
  // anillo del colector de combustible por fuera de la carcasa
  { const c = []; for (let i = 0; i < 16; i++) { const a = TAU * i / 16; c.push([2.53 + 0.009 * Math.cos(a), 0.652 + 0.009 * Math.sin(a)]); } sol(c, M.tubo, { tinte: T_AC, n: 128 }); }
  inyectores(GC);
  // --- turbina de alta: álabes guía (fijos) y rotor (68 álabes) en su disco
  { const g = alTurb(hubT(3.02), tipT(3.02), 0.060, false, 4, 9); g.translate(3.022, 0, 0); fila(GC, g, M.alHPT, 40, { x: 3.022, rh: hubT(3.02), rt: tipT(3.02) }); ETAPAS.push({ grupo: 'hpt', x0: 2.995, x1: 3.05, rotor: false }); }
  HPT.x = 3.105;
  sol(disco(HPT.x, 0.322, 0.288, 0.052, 0.024, 0.15, 0.10, 0.075), M.disco, { tinte: T_NI, n: 128 });
  // los 68 álabes: la geometría compartida (alabe.js), la misma de los primeros planos, en su versión ligera
  { const g = alabeGeo('bajo'); g.translate(HPT.x, ALABE.rPie, 0);
    HPT.fila = fila(GC, g, [M.hptCer, M.hptMet, M.hptCer, M.hptMet], ALABE.n, { rotor: 'hp', x: HPT.x, rh: ALABE.rPlataforma, rt: ALABE.rPunta, a0: 0, delta: 0.07 });
    ETAPAS.push({ grupo: 'hpt', x0: HPT.x - 0.02, x1: HPT.x + 0.02, rotor: true }); }
  sol(anillo(3.07, 3.15, 0.402, 0.426, 0.003), M.cajaCal, { tinte: T_NI });
  // cono del eje de alta: del último disco del compresor al disco de la turbina
  sol(piel([[XHPC1 - 0.03, 0.17], [2.62, 0.205], [2.95, 0.205], [3.08, 0.17]], 0.010, -1), M.disco, { tinte: T_NI });
  // --- turbina de baja: 6 etapas
  x = 3.28;
  const nV = [72, 76, 80, 84, 88, 90], nB = [90, 96, 100, 104, 108, 110];
  for (let i = 0; i < 6; i++) {
    const wv = 0.044, wb = 0.042;
    { const xc = x + wv / 2, g = alTurb(hubT(xc), tipT(xc), wv * 1.2, false); g.translate(xc, 0, 0); fila(GC, g, M.alTurb, nV[i], { x: xc, rh: hubT(xc), rt: tipT(xc) }); ETAPAS.push({ grupo: 'lpt', x0: x, x1: x + wv, rotor: false });
      sol(anillo(x - 0.002, x + wv + 0.002, hubT(xc) - 0.014, hubT(xc), 0.002), M.cajaCal, { tinte: T_NI }); }
    x += wv + 0.010;
    { const xc = x + wb / 2, g = alTurb(hubT(xc), tipT(xc), wb * 1.15, true); g.translate(xc, 0, 0); fila(GC, g, M.alTurb, nB[i], { rotor: 'lp', x: xc, rh: hubT(xc), rt: tipT(xc) }); ETAPAS.push({ grupo: 'lpt', x0: x, x1: x + wb, rotor: true });
      sol(disco(xc, hubT(xc), hubT(xc) - 0.028, wb + 0.006, 0.012, 0.215, 0.17, 0.05), M.disco, { tinte: T_NI, n: 96 });
      sol(anillo(x - 0.003, x + wb + 0.003, tipT(xc) + 0.002, tipT(xc) + 0.010, 0.002), M.cajaCal, { tinte: T_NI }); }
    x += wb + 0.012;
  }
  // tambor de la turbina de baja y su cono al eje
  sol(banda(x => hubT(x) - 0.036, x => hubT(x) - 0.028, 3.30, 3.90, 6), M.disco, { tinte: T_NI });
  sol(piel([[3.62, 0.215], [3.70, 0.13], [3.80, 0.068]], 0.012, 1), M.disco, { tinte: T_NI });
  // caja de la turbina de baja (cónica) y el bastidor de detrás con sus puntales
  sol(banda(x => tipT(x) + 0.010, x => tipT(x) + 0.024, 3.15, 3.97, 10), M.cajaCal, { tinte: T_NI });
  for (const xf of [3.15, 3.50, 3.96]) sol(anillo(xf, xf + 0.016, tipT(xf) + 0.024, tipT(xf) + 0.05, 0.002), M.cajaCal, { tinte: T_NI });
  sol(banda(x => hubT(x) - 0.012, x => hubT(x) - 0.002, 3.92, 4.10, 8), M.tobera, { tinte: T_NI });
  { const g = alabe({ rh: hubT(4.0) - 0.01, rt: tipT(4.0) + 0.01, ns: 4, nc: 9, L: s => 0.11, b1: s => 0, b2: s => 0, tc: s => 0.14 }); g.translate(4.0, 0, 0); fila(GC, g, M.pieza, 12, { x: 4.0, a0: PI / 12 }); }
  // eje de baja (hueco) y cojinete de detrás
  sol(anillo(-0.05, 4.02, 0.046, 0.064, 0.003), M.eje, { tinte: T_AC, n: 64 });
  sol(anillo(3.86, 3.98, 0.068, 0.10, 0.004), M.caja, { tinte: T_AC });
  sol(piel([[3.86, 0.10], [3.92, 0.25], [3.95, 0.42]], 0.010, 1), M.caja, { tinte: T_AC });
  // conducto de entre turbinas
  sol(banda(x => hubT(x) - 0.012, x => hubT(x) - 0.002, 3.15, 3.28, 8), M.cajaCal, { tinte: T_NI });
}
const LINER = {}, HPT = {};

// inyectores: 20 alrededor; el de arriba y el de abajo quedan justo en el corte (se ven partidos por la mitad, con su conducto de combustible)
function inyectores(GC) {
  const N = 20, partes = [];
  const brazo = new THREE.CylinderGeometry(0.011, 0.011, 0.13, 16); brazo.translate(0, 0.585, 0); brazo.translate(2.548, 0, 0);
  const brida = new THREE.CylinderGeometry(0.03, 0.03, 0.012, 24); brida.translate(0, 0.621, 0); brida.translate(2.548, 0, 0);
  const cuerpo = new THREE.CylinderGeometry(0.016, 0.016, 0.035, 20); cuerpo.translate(0, 0.528, 0); cuerpo.translate(2.548, 0, 0);
  const codo = new THREE.CylinderGeometry(0.012, 0.014, 0.045, 18); codo.rotateZ(-PI / 2); codo.translate(2.565, 0.42, 0);
  const punta = new THREE.CylinderGeometry(0.019, 0.016, 0.016, 20); punta.rotateZ(-PI / 2); punta.translate(2.584, 0.42, 0);
  const baja = new THREE.CylinderGeometry(0.010, 0.010, 0.10, 14); baja.translate(2.548, 0.465, 0);
  const g = mergeGeometries([brazo, brida, cuerpo, codo, punta, baja].map(x => x.index ? x.toNonIndexed() : x));
  g.deleteAttribute('uv'); const g2 = mergeGeometries([g]);
  fila(GC, g2, M.pieza, N, { x: 2.55, a0: 0, delta: 0.06 });
  INY.N = N;
}
const INY = {};

// ------------------------------------------------------------------ ESTELAS del flujo: cintas finas que siguen el conducto con trazos que corren
// (aire: azul pálido; gas caliente: naranja). Aditivas, sin brillo alrededor. τ = tiempo de viaje (s) a lo largo de la cinta: el dibujo corre a la
// velocidad local del flujo y el frente del flujo avanza con uFrente.
const ESTELA_VS = `
attribute vec3 aTan; attribute float aSide; attribute float aTau; attribute float aSeed; attribute float aFin;
uniform float uAncho;
varying float vTau; varying float vSeed; varying float vSide; varying float vFin; varying float vX;
#include <clipping_planes_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 t = normalize(mat3(modelMatrix) * aTan);
  vec3 vd = normalize(cameraPosition - wp.xyz);
  vec3 sd = normalize(cross(t, vd));
  wp.xyz += sd * aSide * uAncho;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  vTau = aTau; vSeed = aSeed; vSide = aSide; vFin = aFin; vX = position.x;
  #include <clipping_planes_vertex>
}`;
const ESTELA_FS = `
uniform float uT; uniform float uFrente; uniform vec3 uColor; uniform float uOp; uniform float uLargo;
varying float vTau; varying float vSeed; varying float vSide; varying float vFin; varying float vX;
#include <clipping_planes_pars_fragment>
float h1(float n) { return fract(sin(n) * 43758.5453123); }
void main() {
  #include <clipping_planes_fragment>
  float s = (vTau - uT) / uLargo + vSeed * 13.7;
  float i = floor(s), f = fract(s);
  float len = 0.45 + 0.45 * h1(i * 1.31 + vSeed * 7.1);
  float on = step(0.22, h1(i * 2.17 + vSeed * 3.3));
  float b = 0.55 + 0.45 * h1(i * 0.73 + vSeed);
  float dash = smoothstep(0.0, len * 0.85, f) * (1.0 - smoothstep(len - 0.04, len, f)) * on * b;   // cola larga aguas arriba, cabeza aguas abajo
  float edge = 1.0 - vSide * vSide;
  float front = 1.0 - smoothstep(uFrente - 0.10, uFrente, vX);
  float a = dash * edge * front * vFin * uOp;
  gl_FragColor = vec4(uColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function estelas(rutas, color, ancho, largo) {
  const pos = [], tan = [], side = [], tau = [], seed = [], fin = [], idx = [];
  let base = 0;
  for (const r of rutas) {
    const n = r.pts.length;
    for (let i = 0; i < n; i++) {
      const p = r.pts[i], a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(n - 1, i + 1)], t = b.clone().sub(a).normalize();
      const f = Math.min(sm(i, 0, 8), 1 - sm(i, n - 12, n - 1)) * (r.k ?? 1);
      for (const sd of [-1, 1]) { pos.push(p.x, p.y, p.z); tan.push(t.x, t.y, t.z); side.push(sd); tau.push(r.tau[i]); seed.push(r.seed); fin.push(f); }
    }
    for (let i = 0; i < n - 1; i++) { const a = base + 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    base += 2 * n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 3));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('aTau', new THREE.Float32BufferAttribute(tau, 1));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ vertexShader: ESTELA_VS, fragmentShader: ESTELA_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uFrente: { value: -1 }, uColor: { value: new THREE.Color(...color) }, uOp: { value: 1 }, uLargo: { value: largo }, uAncho: { value: ancho } } });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5;
  return m;
}
// ruta por el conducto: x de x0 a x1 cada dx, radio rr(x), ángulo a (desde +y hacia +z; negativo = mitad de atrás), velocidad v(x); dz: se
// adelanta un poco por delante del corte (las del plano del corte se ven enteras, por encima de las caras cortadas, como en un corte de CFD)
function ruta(rr, x0, x1, a, v, seed, k = 1, dx = 0.008, dz = 0) {
  const pts = [], tau = []; let T = 0, prev = null;
  for (let x = x0; x <= x1 + 1e-9; x += dx) {
    const r = rr(x), p = V(x, r * Math.cos(a), r * Math.sin(a) + dz);
    if (prev) T += p.distanceTo(prev) / v(x);
    pts.push(p); tau.push(T); prev = p;
  }
  return { pts, tau, seed, k };
}
// en el corte: cinco por lado en el plano del corte y cuatro más adentro, en la mitad de atrás (se ven entre los álabes)
function haces(rr, x0, x1, v, s0, fs = [0.12, 0.3, 0.5, 0.7, 0.88], fd = [0.25, 0.62], das = [0.09, 0.22], dx = 0.008) {
  const R = []; let sd = s0;
  for (const sg of [1, -1]) {
    for (const f of fs) R.push(ruta(rr(f), x0, x1, sg > 0 ? 0 : PI, v, sd++ * 0.731, 1, dx, 0.004));
    for (const f of fd) for (const da of das) R.push(ruta(rr(f), x0, x1, sg > 0 ? -da : PI + da, v, sd++ * 0.731, 0.6, dx));
  }
  return R;
}
const FLUJO = {};
function flujos(GC) {
  // aire del núcleo: entra por delante del ventilador, pasa el compresor de baja, el cuello de cisne y el de alta, hasta el difusor
  const vA = x => x < 0.5 ? 0.85 : x < 1.42 ? 1.0 : lerp(1.15, 1.9, cl((x - 1.42) / 1.0));
  const rr = f => x => x < 0.45 ? lerp(hubA(x), lerp(0.62, 0.70, sm(x, -0.3, 0.45)), f) : lerp(hubA(x) + 0.006, tipA(x) - 0.006, f);
  FLUJO.aire = estelas(haces(rr, -0.45, 2.53, vA, 1), [0.50, 0.72, 1.0], 0.0075, 0.30); GC.add(FLUJO.aire);
  // aire del secundario (más tenue): por fuera del núcleo hasta la tobera
  const r2 = f => x => x < 0.45 ? lerp(lerp(0.55, 0.705, sm(x, -0.6, 0.45)), rInt(x), f) : lerp(rCowl(x) + 0.01, rInt(x) - 0.01, f);
  FLUJO.sec = estelas(haces(r2, -0.7, 3.4, x => 1.0, 50, [0.25, 0.5, 0.75], [0.5], [0.15], 0.012), [0.50, 0.72, 1.0], 0.009, 0.5); GC.add(FLUJO.sec);
  // gas caliente: sale de la llama, pasa por la turbina de alta y la de baja y sale por la tobera (chorro)
  const vC = x => x < 2.98 ? 1.3 : x < 3.2 ? 2.4 : 2.0;
  const rC = f => x => x < 2.985 ? lerp(LINER.i(x) + 0.012, LINER.o(x) - 0.012, f) : x < XN ? lerp(hubT(x) + 0.006, tipT(x) - 0.006, f)
    : lerp(rPlug(x) + 0.01, 0.66 - 0.05 * (x - XN), f);
  FLUJO.cal = estelas(haces(rC, 2.66, 4.9, vC, 90, [0.2, 0.5, 0.8], [0.4], [0.1, 0.24]), [1.0, 0.42, 0.10], 0.0055, 0.30); GC.add(FLUJO.cal);
}
const rPlug = x => { const u = cl((x - 3.95) / (XP - 3.95)); return 0.44 * Math.pow(Math.max(0, 1 - Math.pow(u, 1.6)), 0.62); };

// ------------------------------------------------------------------ LA LLAMA: rodajas paralelas al corte (volumen) con ruido que corre hacia
// atrás, dentro de la camisa; un lóbulo por inyector cerca de la cúpula que se juntan en un anillo. Naranja, sin halos.
const LLAMA_VS = `
varying vec3 vP;
#include <clipping_planes_pars_vertex>
void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vP = position; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const LLAMA_FS = `
uniform sampler2D tLin; uniform float uT; uniform float uOn; uniform float uOp; uniform float uIgn;
varying vec3 vP;
#include <clipping_planes_pars_fragment>
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  #include <clipping_planes_fragment>
  float x = vP.x, r = length(vP.yz), a = atan(vP.z, vP.y);
  float u = clamp((x - 2.585) / 0.40, 0.0, 1.0);
  vec4 L = texture2D(tLin, vec2(u, 0.5));
  float ri = 0.30 + L.r * 0.25 + 0.007, ro = 0.30 + L.g * 0.25 - 0.007;
  float w = smoothstep(ri, ri + 0.02, r) * (1.0 - smoothstep(ro - 0.02, ro, r));
  float ax = smoothstep(0.01, 0.08, u) * (1.0 - 0.8 * smoothstep(0.3, 1.0, u));
  float lob = 0.5 + 0.5 * cos(20.0 * a);
  float lobes = mix(lob * lob * lob, 1.0, smoothstep(0.12, 0.6, u));
  float rc = mix(0.421, 0.5 * (ri + ro), smoothstep(0.0, 0.6, u)), sp = mix(0.022, 0.075, smoothstep(0.0, 0.7, u));
  float rad = exp(-(r - rc) * (r - rc) / (sp * sp));
  float env = w * ax * lobes * rad;
  if (env < 0.01) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  // turbulencia: ruido deformado que corre aguas abajo; lenguas de fuego (umbral) en vez de una nube
  vec3 q = vec3((x - uT * 0.9) * 26.0, r * 34.0, a * 11.0);
  float wv = n3(q * 0.45 + 7.0);
  vec3 wq = q + vec3(wv, 1.0 - wv, wv * 0.7) * 2.2;
  float n = n3(wq) * 0.66 + n3(wq * 2.3 + 4.1) * 0.34;
  float fil = smoothstep(0.38, 0.82, n);
  // el encendido corre alrededor del anillo desde las bujías (abajo, a ±60°)
  float ign = smoothstep(0.0, 0.25, uIgn - min(abs(a - 2.1), abs(a + 2.1)) / 3.2);
  float d = env * fil * uOn * ign;
  vec3 col = mix(vec3(0.42, 0.06, 0.008), vec3(1.0, 0.33, 0.035), smoothstep(0.08, 0.5, d));
  col = mix(col, vec3(1.0, 0.58, 0.20), smoothstep(0.6, 1.0, d));
  gl_FragColor = vec4(col * d * uOp, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const LLAMA = {};
function llama(GC) {
  const N = 64, data = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const x = 2.585 + 0.40 * i / (N - 1); data[i * 4] = cl((LINER.i(x) + 0.005 - 0.30) / 0.25) * 255; data[i * 4 + 1] = cl((LINER.o(x) - 0.005 - 0.30) / 0.25) * 255; data[i * 4 + 3] = 255; }
  const tLin = new THREE.DataTexture(data, N, 1); tLin.magFilter = tLin.minFilter = THREE.LinearFilter; tLin.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ vertexShader: LLAMA_VS, fragmentShader: LLAMA_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    clipping: true, clippingPlanes: [PLANO], uniforms: { tLin: { value: tLin }, uT: { value: 0 }, uOn: { value: 0 }, uOp: { value: 1 }, uIgn: { value: 0 } } });
  const gs = [];
  for (const z of [-0.004, -0.03, -0.07, -0.12, -0.19]) for (const sg of [1, -1]) {
    const y0 = Math.sqrt(Math.max(0, 0.322 * 0.322 - z * z)), y1 = Math.sqrt(0.515 * 0.515 - z * z);
    const g = new THREE.PlaneGeometry(0.41, y1 - y0); g.translate(2.585 + 0.205, sg * (y0 + y1) / 2, z); gs.push(g);
  }
  LLAMA.m = new THREE.Mesh(mergeGeometries(gs), mat); LLAMA.m.renderOrder = 6; LLAMA.m.frustumCulled = false; GC.add(LLAMA.m); LLAMA.mat = mat;
}
// NIEBLA de queroseno: un cono fino desde la punta de cada inyector (trazos radiales y gotitas que salen)
const NIEBLA_FS = `
uniform float uT; uniform float uOp;
varying vec3 vL;
#include <clipping_planes_pars_fragment>
float h1(float n) { return fract(sin(n) * 43758.5453123); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
void main() {
  #include <clipping_planes_fragment>
  float d = clamp(vL.x / 0.07, 0.0, 1.0), ang = atan(vL.z, vL.y);
  float rayos = 0.55 + 0.45 * h1(floor(ang * 9.0) + 3.0);
  vec2 c = vec2(ang * 30.0, (vL.x - uT * 0.35) * 260.0), ci = floor(c);
  float gota = step(0.80, h2(ci)) * smoothstep(0.5, 0.15, length(fract(c) - 0.5));
  float a = (0.35 * rayos + 0.9 * gota) * (1.0 - d) * smoothstep(0.0, 0.12, d) * uOp;
  gl_FragColor = vec4(vec3(0.80, 0.84, 0.88) * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const NIEBLA_VS = `
varying vec3 vL;
#include <clipping_planes_pars_vertex>
void main() { vL = position; vec4 wp = modelMatrix * instanceMatrix * vec4(position + vec3(2.592, 0.42, 0.0), 1.0); vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const NIEBLA = {};
function niebla(GC) {
  const g = new THREE.ConeGeometry(0.042, 0.07, 28, 1, true); g.rotateZ(PI / 2); g.translate(0.035, 0, 0);   // vértice en x = 0, se abre hacia +x
  const mat = new THREE.ShaderMaterial({ vertexShader: NIEBLA_VS, fragmentShader: NIEBLA_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    clipping: true, clippingPlanes: [PLANO], uniforms: { uT: { value: 0 }, uOp: { value: 0 } } });
  const im = new THREE.InstancedMesh(g, mat, INY.N); im.frustumCulled = false; im.renderOrder = 6;
  for (let i = 0; i < INY.N; i++) im.setMatrixAt(i, new THREE.Matrix4().makeRotationX(TAU * i / INY.N));
  GC.add(im); NIEBLA.im = im; NIEBLA.mat = mat;
}

// ------------------------------------------------------------------ construir
let G = null, GM = null, GC = null, GV = null, GE = null;
const MALLAS = { corte: [], vuelo: [] };
const ZONAS = [-0.45, 0.5, 1.44, 2.42, 3.07, 4.2];   // entrada | ventilador | baja | alta | cámara | turbinas | escape
const zonaDe = p => { let a = 1e9, b = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); } const c = (a + b) / 2; let z = 0; while (z < ZONAS.length && c > ZONAS[z]) z++; return z; };
export async function build(S) {
  S.renderer.localClippingEnabled = true;
  G = new THREE.Group(); G.name = 'motor'; S.scene.add(G);
  materiales();
  GM = new THREE.Group(); G.add(GM);       // el motor (lo común)
  GC = new THREE.Group(); GM.add(GC);      // lo que solo se ve en el corte
  gondola(); ventiladorFijo(); nucleo(GC);
  // los sólidos: mitad de atrás + tapas (corte) y enteros los de fuera (vuelo), fusionados por material y por zona (así un plano de cerca no
  // dibuja lo que queda fuera del cuadro)
  const porMat = new Map(), porMatV = new Map(), tapas = new Map();
  for (const s of SOL) {
    const z = zonaDe(s.perfil), k = s.mat.uuid + '|' + z;
    if (!s.soloTapa) { if (!porMat.has(k)) porMat.set(k, { mat: s.mat, gs: [] }); porMat.get(k).gs.push(revX(s.perfil, s.nCorte ?? s.n, { medio: true, pliegue: s.pliegue })); }
    const t = tapa(s.perfil, s.tinte); if (t) { if (!tapas.has(z)) tapas.set(z, []); tapas.get(z).push(t); }
    if (s.ext) { if (!porMatV.has(s.mat)) porMatV.set(s.mat, []); porMatV.get(s.mat).push(revX(s.perfil, s.n, { pliegue: s.pliegue })); }
  }
  for (const { mat, gs } of porMat.values()) { const m = new THREE.Mesh(mergeGeometries(gs), mat); GM.add(m); MALLAS.corte.push(m); }
  for (const [mat, gs] of porMatV) { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = m.receiveShadow = true; GM.add(m); MALLAS.vuelo.push(m); }
  for (const gs of tapas.values()) { const m = new THREE.Mesh(mergeGeometries(gs), M.corte); GM.add(m); MALLAS.corte.push(m); }
  // el cono: entero (vuelo) y medio con su tapa (corte); gira moviendo la textura
  { const a = new THREE.Mesh(revX(CONO.perfil, 128, { pliegue: 1.0 }), M.cono); GM.add(a); MALLAS.vuelo.push(a); a.castShadow = true;
    const b = new THREE.Mesh(revX(CONO.perfil, 96, { medio: true, pliegue: 1.0 }), M.cono); GM.add(b); MALLAS.corte.push(b);
    const t = new THREE.Mesh(tapa(CONO.perfil, T_AL), M.corte); GM.add(t); MALLAS.corte.push(t); }
  // palas del ventilador (también en vuelo)
  FAN.f = fila(GM, palaFan(), M.titanio, 22, { rotor: 'fan', x: 0.05, delta: 0.3, sombra: true, rh: 0.42, rt: RF, rb: RF + 0.2 });
  // en vuelo, detrás del ventilador: oscuro (el conducto y el núcleo en sombra)
  { const d = new THREE.Mesh(new THREE.CircleGeometry(1.5, 96).rotateY(-PI / 2).translate(0.55, 0, 0), M.oscuro); GM.add(d); MALLAS.vuelo.push(d); }
  flujos(GC); llama(GC); niebla(GC);
  // estudio: luces (dentro del grupo; se colocan según la cámara)
  GE = new THREE.Group(); G.add(GE);
  const key = new THREE.SpotLight(0xfff2e6, 300, 0, 0.55, 0.85, 2), rim = new THREE.SpotLight(0xdde6ff, 260, 0, 0.6, 0.85, 2), fill = new THREE.SpotLight(0xffffff, 70, 0, 0.7, 0.9, 2);
  GE.add(key, key.target, rim, rim.target, fill, fill.target); Object.assign(LUZ, { key, rim, fill });
  GV = new THREE.Group(); G.add(GV);       // el vuelo: ala, pilón, ventanilla, cielo
  estudio(S.renderer);
  return { G };
}
const FAN = {}, LUZ = {};

// ------------------------------------------------------------------ estado por modo
// corte: el motor de pie (eje vertical, la entrada arriba y el chorro hacia abajo: el cuadro 9:16 entero para el motor), en un estudio negro
// propio (ENV: tiras de luz, como las fotos de producto de metal). vuelo: el motor en su sitio debajo del ala, con la luz del cielo.
let MODO = '';
const XC = 1.6;    // en el corte, el punto del eje que queda a la altura y = 0 del mundo
function modo(m) {
  if (MODO === m) return; MODO = m;
  const c = m === 'corte';
  for (const x of MALLAS.corte) x.visible = c;
  for (const x of MALLAS.vuelo) x.visible = !c;
  GC.visible = c; GE.visible = c; GV.visible = !c;
  PLANO.constant = c ? 0 : 100;
  if (c) { G.rotation.set(0, 0, -PI / 2); G.position.set(0, XC, 0); } else { G.rotation.set(0, 0, 0); G.position.set(0, 0, 0); }
  G.updateMatrixWorld(true);
  for (const k in M) for (const x of [M[k], M[k].userData && M[k].userData.libre]) { if (!x || !x.isMeshStandardMaterial) continue; x.envMap = c ? ENV : null; x.envMapIntensity = c ? (x.userData.env ?? 1) : 1; x.needsUpdate = true; }
}
const _pl = new THREE.Vector3();
function girar(S, o) {
  const aFan = o.fan ?? 0, aLP = o.lp ?? 0, aHP = o.hp ?? 0, c = MODO === 'corte';
  G.updateMatrixWorld(true); const p = G.worldToLocal(_pl.copy(S.cam.position));
  for (const F of FILAS) ponerFila(F, F.rotor === 'fan' ? aFan : F.rotor === 'lp' ? aLP : F.rotor === 'hp' ? aHP : 0, c, p.y, p.z);
  TX.espiral.offset.x = -aFan / TAU;
}

// estudio negro con tiras de luz (en coordenadas del mundo: el eje del motor de pie va en y, la cámara mira desde +z)
let ENV = null;
function estudio(renderer) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x000000);
  const panel = (w, h, pos, I, grad = 0, mira = null) => {
    const g = new THREE.PlaneGeometry(w, h, 1, 16);
    const col = [], q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const v = q.getY(i) / h + 0.5, k = lerp(1 - grad, 1, v * v); col.push(k, k, k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(I, I * 0.985, I * 0.96), side: THREE.DoubleSide, vertexColors: true }));
    m.position.copy(pos); m.lookAt(mira || V(0, pos.y, 0)); sc.add(m); return m;
  };
  panel(1.1, 18, V(-7.5, 0, -4.5), 7.0);             // tira de detrás a la izquierda (perfila el borde izquierdo)
  panel(0.9, 18, V(7.0, 0, -5.0), 5.5);              // tira de detrás a la derecha
  panel(2.6, 15, V(-6.5, 1.5, 5.5), 2.6, 0.5);       // caja alta de delante a la izquierda (la luz principal en los cilindros)
  panel(1.4, 15, V(7.5, 0.5, 6.5), 1.1, 0.4);        // tira de relleno a la derecha
  panel(22, 10, V(0, 3, 12), 0.30, 0.9);             // gran difusor detrás de la cámara (lo que reflejan las caras cortadas), más claro arriba
  panel(9, 9, V(0, 13, 0.5), 1.8, 0, V(0, 0, 0.5));  // cenital
  const pm = new THREE.PMREMGenerator(renderer);
  ENV = pm.fromScene(sc, 0, 0.1, 100).texture; pm.dispose();
  return ENV;
}

// ------------------------------------------------------------------ cámara, luces y rótulos
function camara(S, p, m, fov, roll = 0) {
  S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (roll) S.cam.rotateZ(roll);
  if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } S.cam.updateMatrixWorld(true);
}
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;
// corte, en coordenadas del motor: az = giro alrededor del eje desde +z (la cara cortada) hacia +y; el = hacia la entrada (arriba en pantalla)
const dirCorte = (az, el) => V(-Math.sin(el), Math.cos(el) * Math.sin(az), Math.cos(el) * Math.cos(az));
const pose = (x, y, r, az, el, fov) => ({ x, y, r, az, el, fov });
function mezcla(A, B, k) { const o = {}; for (const n in A) o[n] = lerp(A[n], B[n], k); return o; }
const aMundo = v => G.localToWorld(v.clone());
function camCorte(S, P) {
  G.updateMatrixWorld(true);
  const c = V(P.x, P.y, 0), p = c.clone().addScaledVector(dirCorte(P.az, P.el), P.r);
  camara(S, aMundo(p), aMundo(c), P.fov);
  const pon = (L, a, e, r) => { L.position.copy(c).addScaledVector(dirCorte(a, e), r); L.target.position.copy(c); };
  pon(LUZ.key, P.az - 0.9, 0.55, 9); pon(LUZ.rim, P.az + 2.3, 0.30, 9); pon(LUZ.fill, P.az + 0.9, -0.35, 9);
}

// ------------------------------------------------------------------ PLANOS
export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 3;
  if (nombre === 'corte') return planoCorte(S, tl, m, dur);
  return planoVuelo(S, nombre, tl, m, dur);
}

// «El compresor (0,3) aprieta (0,9) el aire, se quema (2,1) con queroseno (2,7)… y ese chorro (4,1) de fuego hace girar (5,2) la turbina (5,6).»
// El motor de pie, cortado por la mitad, entero en tres cuartos → en «compresor», al compresor (el aire entra) → en «aprieta», baja con el aire
// hasta el final del de alta → en «quema», a la cámara de combustión (un lado, de cerca) → en «chorro», baja con el gas a las turbinas → en
// «turbina», empujón a los álabes de la turbina de alta.
function planoCorte(S, tl, m, dur) {
  modo('corte');
  const mc = m.compresor ?? 0.3, ma = m.aprieta ?? 0.9, mq = m.quema ?? 2.1, mk = m.queroseno ?? 2.7, mch = m.chorro ?? 4.1, mg = m.girar ?? 5.2, mt = m.turbina ?? 5.6;
  // rotores: el ventilador despacio, el núcleo más deprisa; en «girar» la turbina (y con ella el eje) acelera
  const vHP = t => 0.22 + 0.10 * sm(t, mg - 0.2, mg + 0.6), vLP = t => 0.14 + 0.07 * sm(t, mg - 0.2, mg + 0.6);
  let aHP = 0, aLP = 0; for (let t = 0; t < tl; t += 1 / 240) { aHP += TAU * vHP(t) / 240; aLP += TAU * vLP(t) / 240; }
  // poses (x: punto del eje al que mira; y: desplazamiento radial del centro; r: distancia; az, el; fov)
  const P0 = pose(1.62, 0.0, 15.5, -0.55, 0.10, 30);      // el motor entero
  const P1 = pose(1.40, 0.0, 5.6, -0.34, 0.06, 28);       // compresores de baja y de alta
  const P2 = pose(1.95, 0.0, 4.3, -0.26, 0.02, 28);       // el de alta (el aire apretado)
  const P3 = pose(2.80, 0.40, 2.05, 0.30, 0.06, 28);      // la cámara de combustión (el lado derecho)
  const P4 = pose(3.32, 0.34, 2.5, 0.22, -0.04, 28);      // las turbinas
  const P5 = pose(3.11, 0.37, 1.15, 0.40, 0.05, 26);      // los álabes de la turbina de alta
  let P = { ...P0 }; P.r -= 0.35 * tl; P.az += 0.04 * tl;
  P = mezcla(P, P1, eo(sm(tl, mc - 0.05, mc + 0.95)));
  P = mezcla(P, P2, eio(sm(tl, ma + 0.1, mq - 0.05)) * 0.85);
  P = mezcla(P, P3, eo(sm(tl, mq - 0.05, mq + 0.9)));
  P = mezcla(P, P4, eio(sm(tl, mch - 0.05, mg + 0.1)));
  P = mezcla(P, P5, eo(sm(tl, mt - 0.35, Math.min(dur, mt + 0.8))));
  if (DBG.pose) Object.assign(P, DBG.pose);
  camCorte(S, P);
  girar(S, { fan: TAU * 0.09 * tl, lp: aLP, hp: aHP });
  // aire: ya entra por delante; en «compresor» el frente pasa por el compresor de baja y llega al final del de alta antes de «quema»; en «aprieta»
  // corre más deprisa (el dibujo se aprieta y acelera)
  const ka = t => 1 + 0.7 * sm(t, ma - 0.05, ma + 0.4);
  let fA = 0; for (let t = 0; t < tl; t += 1 / 240) fA += ka(t) / 240;
  for (const e of [FLUJO.aire, FLUJO.sec]) { const u = e.material.uniforms; u.uT.value = fA; u.uFrente.value = lerp(0.35, 4.0, eio(sm(tl, mc - 0.15, mq - 0.2))); }
  const opA = sm(tl, -0.2, mc + 0.1);
  FLUJO.aire.material.uniforms.uOp.value = opA * 0.85; FLUJO.sec.material.uniforms.uOp.value = opA * 0.4 * (1 - 0.6 * sm(tl, mq, mq + 0.6));
  // queroseno y llama: los inyectores echan la niebla en «quema» y la llama prende enseguida alrededor del anillo
  const kN = sm(tl, mq - 0.08, mq + 0.12);
  NIEBLA.mat.uniforms.uOp.value = kN * (1 - 0.45 * sm(tl, mq + 0.4, mq + 1.0)) + 0.35 * sm(tl, mk - 0.1, mk + 0.2) * (1 - sm(tl, mch, mch + 0.5));
  NIEBLA.mat.uniforms.uT.value = tl;
  const ign = sm(tl, mq + 0.05, mq + 0.55);
  LLAMA.mat.uniforms.uOn.value = sm(tl, mq + 0.02, mq + 0.3) * (1 + 0.25 * sm(tl, mch - 0.1, mch + 0.3));
  LLAMA.mat.uniforms.uIgn.value = ign * 1.4; LLAMA.mat.uniforms.uT.value = tl; LLAMA.mat.uniforms.uOp.value = 0.6; LLAMA.m.visible = tl > mq;
  // gas caliente: en «chorro» el frente sale de la cámara y cruza las turbinas hasta la tobera
  const kc = t => 1 + 0.25 * sm(t, mg - 0.2, mg + 0.6);
  let fC = 0; for (let t = 0; t < tl; t += 1 / 240) fC += kc(t) / 240;
  { const u = FLUJO.cal.material.uniforms; u.uT.value = fC; u.uFrente.value = lerp(2.9, 5.0, eio(sm(tl, mch - 0.1, mg + 0.2))); u.uOp.value = 0.7 * sm(tl, mch - 0.15, mch + 0.15); }
  // el metal caliente: la camisa y los álabes de la turbina de alta brillan un poco (cuerpo negro, naranja apagado)
  const calor = sm(tl, mq + 0.1, mq + 0.8) * 0.5 + sm(tl, mch, mch + 0.8) * 0.5;
  M.liner.emissive.setRGB(0.55, 0.16, 0.03); M.liner.emissiveIntensity = 0.35 * calor;
  const kH = sm(tl, mch, mch + 0.8) * (0.35 + 0.2 * sm(tl, mg, mt + 0.4));
  M.alHPT.emissive.setRGB(0.6, 0.18, 0.03); M.alHPT.emissiveIntensity = 0.5 * kH;
  M.hptMet.emissiveIntensity = 1.6 * kH; M.hptCer.emissiveIntensity = 1.25 * kH;
  for (const x of [M.alHPT, M.hptMet, M.hptCer]) { const l = x.userData.libre; l.emissive.copy(x.emissive); l.emissiveIntensity = x.emissiveIntensity; }
  // rótulos: uno por idea, arriba, con su línea a la pieza
  const cam = S.cam, d = 0.25, rot = [];
  const opC = sm(tl, mc - 0.03, mc + 0.15) * (1 - sm(tl, mq - 0.25, mq - 0.05));
  if (opC > 0) rot.push({ txt: 'COMPRESOR', punto: true, pos: enPantalla(cam, -0.30, 0.60, d), w: anchoPant(cam, 0.50, d), op: opC, linea: aMundo(V(1.85, -(tip(1.85) - 0.03), 0)), lineaDesde: enPantalla(cam, -0.30, 0.56, d) });
  const opQ = sm(tl, mq - 0.03, mq + 0.15) * (1 - sm(tl, mch - 0.25, mch - 0.05));
  if (opQ > 0) rot.push({ txt: 'CÁMARA DE COMBUSTIÓN', punto: true, pos: enPantalla(cam, 0.0, 0.62, d), w: anchoPant(cam, 0.86, d), op: opQ, linea: aMundo(V(2.70, 0.47, 0)), lineaDesde: enPantalla(cam, 0.0, 0.58, d) });
  const opT = sm(tl, mt - 0.03, mt + 0.15);
  if (opT > 0) rot.push({ txt: 'TURBINA', punto: true, pos: enPantalla(cam, 0.0, 0.62, d), w: anchoPant(cam, 0.46, d), op: opT, linea: aMundo(V(3.10, ALABE.rPunta - 0.01, 0)), lineaDesde: enPantalla(cam, 0.0, 0.58, d) });
  if (DBG.post) DBG.post(S);
  return { entorno: 'softbox', entornoOpc: { int: 0.55, rot: PI }, rotulos: rot, exposicion: 1.0 };
}

function planoVuelo(S, nombre, tl, m, dur) {
  modo('vuelo');
  girar(S, { fan: TAU * 0.6 * tl });
  const C = V(0, 0, 0);
  camara(S, V(-7.5, 2.6, 7.0), C, 40);
  return { entorno: 'cielo2', rotulos: [], exposicion: 1.0 };
}

export const DBG = { get M() { return M; }, FILAS, SOL, MALLAS, FLUJO, LLAMA, NIEBLA, HPT, pose: null, post: null };
