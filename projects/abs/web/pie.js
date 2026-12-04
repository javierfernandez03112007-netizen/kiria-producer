// «El ABS»: EL PIE. El hueco de los pedales del conductor, de noche, y su pie derecho con una zapatilla de correr pisando el freno.
// Pedal de freno colgante (brazo de chapa de acero de 8 mm, goma con estrías gastada en el centro), acelerador de suelo, moqueta con
// alfombrilla, ribete y talonera de goma, guarnecidos de plástico; zapatilla de la talla 43 hecha por secciones (suela de goma con dibujo,
// entresuela de espuma gris claro con arrugas, empeine de punto oscuro con refuerzos cosidos, puntera, ojales, cordones, lengüeta, cuello
// acolchado), calcetín y el bajo del pantalón. Todo a su medida real, en metros.
// Ejes del coche: x hacia delante, y arriba, z hacia la derecha del conductor (el túnel). La moqueta del suelo, en y = 0.
// Ejes de la zapatilla: X del talón (0) a la punta (LZ), Y arriba (0 = suelo bajo el talón), Z hacia fuera (lado del dedo pequeño).
// Planos (historia.js): 'vibra', 'duda', 'patada', 'afondo'. Luz de noche: el HDRI 'noche' muy bajo solo para la escena; los reflejos salen
// de un entorno propio (entornoCoche: hueco oscuro con el parabrisas, la ventanilla y el salpicadero) para que no tiñan de amarillo; una luz
// fría de arriba (farola por el parabrisas, con sombra), un contraluz frío y un relleno muy flojo, y una viñeta. Sin colores cálidos.
// Desenfoque de movimiento: solo en la patada (mb 3, ≈ 11 fotogramas); o.mb = n lo activa en los golpes de vibra/duda/afondo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { barrido, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './rueda.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DS = THREE.DoubleSide;
const bez = (a, b, c, d, s) => { const u = 1 - s, k0 = u * u * u, k1 = 3 * u * u * s, k2 = 3 * u * s * s, k3 = s * s * s;
  return V(k0 * a.x + k1 * b.x + k2 * c.x + k3 * d.x, k0 * a.y + k1 * b.y + k2 * c.y + k3 * d.y, k0 * a.z + k1 * b.z + k2 * c.z + k3 * d.z); };
// función suave por una tabla [[x, y], …] (Catmull-Rom)
function interp(T) {
  return x => {
    if (x <= T[0][0]) return T[0][1]; if (x >= T[T.length - 1][0]) return T[T.length - 1][1];
    let k = 0; while (x > T[k + 1][0]) k++;
    const t = (x - T[k][0]) / (T[k + 1][0] - T[k][0]), p0 = T[Math.max(0, k - 1)][1], p1 = T[k][1], p2 = T[k + 1][1], p3 = T[Math.min(T.length - 1, k + 2)][1];
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  };
}

// ------------------------------------------------------------------ mallas
// rejilla P[i][j] → malla; la normal sale hacia (P[i+1]−P[i]) × (P[i][j+1]−P[i][j]). ci / cj: la primera y la última fila / columna coinciden.
function rejilla(P, UV, o = {}) {
  const ni = P.length, nj = P[0].length, pos = new Float32Array(ni * nj * 3), uv = new Float32Array(ni * nj * 2), I = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const k = i * nj + j, p = P[i][j], t = UV[i][j];
    pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; uv[k * 2] = t[0]; uv[k * 2 + 1] = t[1];
  }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = a + nj; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
  g.computeVertexNormals();
  const N = g.attributes.normal, une = (a, b) => { const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); };
  if (o.ci) for (let j = 0; j < nj; j++) une(j, (ni - 1) * nj + j);
  if (o.cj) for (let i = 0; i < ni; i++) une(i * nj, i * nj + nj - 1);
  return g;
}
// marcos (T, n, b) a lo largo de una curva; n lo más parecido a «up» (vector o función del índice)
function marcos(pts, up) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], T = c.clone().sub(a).normalize();
    const u = (typeof up === 'function' ? up(i) : up).clone(), n = u.sub(T.clone().multiplyScalar(u.dot(T))).normalize();
    return { T, n, b: new THREE.Vector3().crossVectors(T, n) };
  });
}
// tubo de sección superelíptica: semi[i] = [semieje según n, semieje según b, exponente (2 = elipse)]
function cinta(pts, mar, semi, m = 14, esc = [1, 1]) {
  const P = [], UV = []; let s = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) s += pts[i].distanceTo(pts[i - 1]);
    const { n, b } = mar[i], [a, c, e = 2] = semi[i], fila = [], fuv = [], pe = 2 / e;
    for (let k = 0; k <= m; k++) {
      const f = -k / m * Math.PI * 2, cf = Math.cos(f), sf = Math.sin(f);
      fila.push(pts[i].clone().addScaledVector(n, Math.sign(cf) * Math.pow(Math.abs(cf), pe) * a).addScaledVector(b, Math.sign(sf) * Math.pow(Math.abs(sf), pe) * c));
      fuv.push([k / m * esc[0], s * esc[1]]);
    }
    P.push(fila); UV.push(fuv);
  }
  return rejilla(P, UV, { cj: true });
}
const sombras = (G, cast = true) => G.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = true; } });

// ------------------------------------------------------------------ medidas
const LZ = 0.292;                                   // largo de la suela (zapatilla de correr, talla 43)
const TK = 0.024;                                   // el dibujo del punto se repite cada 24 mm (16 puntadas)
// planta de la suela (X, Z), del talón por fuera a la punta y de vuelta por dentro (pie derecho: el dedo gordo en −Z)
const PLANTA = [[0.000, 0.0015], [0.004, 0.019], [0.016, 0.033], [0.036, 0.0405], [0.065, 0.0425], [0.100, 0.041], [0.135, 0.042], [0.168, 0.046],
  [0.198, 0.0505], [0.226, 0.0515], [0.250, 0.0475], [0.268, 0.039], [0.281, 0.026], [0.289, 0.011], [0.292, -0.004], [0.289, -0.020], [0.281, -0.035],
  [0.266, -0.048], [0.244, -0.0565], [0.218, -0.0585], [0.192, -0.055], [0.165, -0.046], [0.138, -0.0375], [0.110, -0.0345], [0.082, -0.0355],
  [0.052, -0.0375], [0.026, -0.0345], [0.009, -0.024], [0.0015, -0.011]];
const Yb = X => 0.0075 * Math.pow(cl(1 - X / 0.034), 2) + 0.020 * Math.pow(cl((X - 0.185) / (LZ - 0.185)), 2.1);   // la suela por debajo: bisel del talón y puntera levantada
const Th = X => lerp(0.031, 0.021, sm(X, 0.05, 0.20)) - 0.004 * sm(X, 0.25, LZ);                                     // grueso (goma + espuma): 31 mm atrás, 21 delante
const Yt = X => Yb(X) + Th(X);
const Ho = X => 0.0045 + 0.007 * sm(X, 0.25, LZ - 0.004) + 0.0015 * sm(0.03, 0, X);                                 // la goma sube por el canto (más en la puntera)
const XC = 0.064, AC = 0.050, BC = 0.0335, XTE = 0.270;   // la boca (de 14 a 114 mm, 67 mm de ancho) y el final de la línea del empeine
const yCuello = interp([[0, 0.104], [0.45, 0.0995], [0.95, 0.0885], [1.40, 0.0835], [1.90, 0.0865], [2.45, 0.0955], [2.85, 0.1010], [Math.PI, 0.1040]]);
const yTop = interp([[0.114, 0.1040], [0.135, 0.0985], [0.160, 0.0905], [0.185, 0.0815], [0.210, 0.0730], [0.232, 0.0665], [0.250, 0.0615], [0.262, 0.0575], [0.270, 0.0545]]);
const BOLA = V(0.200, Yb(0.200), -0.006);           // donde la planta toca el pedal (bajo la bola del pie)
const PEND_BOLA = Math.atan((Yb(0.201) - Yb(0.199)) / 0.002);
const TALON = [V(0.0, 0.0075, 0), V(0.004, 0.0048, 0.017), V(0.004, 0.0048, -0.017), V(0.02, 0.0012, 0.02), V(0.02, 0.0012, -0.02), V(0.04, 0, 0)];   // puntos de abajo del talón

// pedal de freno: eje bajo el salpicadero; la cara de la goma, inclinada 52° con el pedal suelto
const PV = V(0.425, 0.580, 0), PAD0 = V(0.240, 0.156, 0), ALFA0 = THREE.MathUtils.degToRad(52);
const N0 = V(-Math.sin(ALFA0), Math.cos(ALFA0), 0), T0 = V(Math.cos(ALFA0), Math.sin(ALFA0), 0);
const ZPIE = 0.004;                                  // la bola del pie, un pelín a la derecha del centro del pedal
const TH_PISADO = 0.060, TH_FONDO = 0.105, AMP = 0.0085;   // giro del pedal (rad): frenando fuerte (≈ 28 mm) / a fondo (≈ 49 mm); un golpe del ABS ≈ 4 mm
// suelo: piso plano, curva, tabla de los pies a 45°, curva y mampara (x, y)
const PERFIL = [[-0.80, 0], [0.16, 0], [0.225, 0.004], [0.275, 0.022], [0.31, 0.05], [0.50, 0.24], [0.545, 0.295], [0.57, 0.36], [0.585, 0.46], [0.595, 0.64]];
const HM = 0.0065;                                   // grueso de la alfombrilla

// ------------------------------------------------------------------ texturas procedurales (una vez)
let TX = null;
function texturas() {
  if (TX) return TX; TX = {};
  // PUNTO del empeine (jersey): 16 × 16 puntadas en V de 1,5 mm; hilos de dos grises (jaspeado)
  { const w = 512, H = 512, cw = 32, h = new Float32Array(w * H), c = new Float32Array(w * H), f = ruido(w, H, 3, 2, 51);
    const seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = cl(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const cx = Math.floor(x / cw), cy = Math.floor(y / cw), a = (x % cw) / cw, b = (y % cw) / cw, i = y * w + x;
      const hl = Math.cos(Math.min(1, seg(a, b, 0.08, 0.0, 0.5, 1.0) / 0.22) * Math.PI / 2), hr = Math.cos(Math.min(1, seg(a, b, 0.92, 0.0, 0.5, 1.0) / 0.22) * Math.PI / 2);
      const v = Math.max(hl, hr), claro = rnd(cx * 7.3 + cy * 13.1 + (hl > hr ? 0.5 : 0)) > 0.82 ? 1.28 : 1.0;
      h[i] = v * (0.85 + 0.15 * rnd(cx * 31 + cy * 17)) + 0.12 * f[i];
      c[i] = (0.6 + 0.4 * v) * claro * (0.94 + 0.12 * f[i]);
    }
    TX.puntoN = normalMap(h, w, H, 2.0); TX.puntoC = texDe(c, w, H, v => [0.25 * v, 0.247 * v, 0.243 * v], true);
  }
  // REFUERZOS (piel sintética): grano y costura a 2,3 mm del borde. u: 37,5 mm a lo largo; v: 64 mm desde el borde (arriba del lienzo = borde)
  { const w = 512, H = 1024, g = ruido(w, H, 5, 3, 61), g2 = ruido(w, H, 48, 3, 67), h = new Float32Array(w * H), c = new Uint8Array(w * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, um = x / w * 37.5, vm = y / H * 64, fu = (um % 3.75) / 3.75, hilo = fu > 0.06 && fu < 0.80, dv = Math.abs(vm - 2.3);
      let v = 0.28 * g[i] + 0.3 * g2[i];
      if (dv < 0.42 && hilo) { v += 0.9 * Math.cos(dv / 0.42 * Math.PI / 2); c[i] = 1; }
      else if (dv < 0.28 && !hilo) v -= 0.35;
      if (vm < 0.5) v -= 0.3 * (1 - vm / 0.5);
      h[i] = v;
    }
    TX.refN = normalMap(blur(h, w, H, 1), w, H, 2.2);
    TX.refC = texDe(g2, w, H, (v, i) => c[i] ? [0.34, 0.34, 0.35] : [0.11 + 0.035 * v, 0.11 + 0.035 * v, 0.117 + 0.035 * v], true);
    TX.refR = texDe(g2, w, H, (v, i) => c[i] ? 0.85 : 0.46 + 0.14 * v);
  }
  // grano fino (plásticos, goma, acero pintado)
  { const w = 256, n = ruido(w, w, 2, 3, 71); TX.granoN = normalMap(n, w, w, 1.2); }
  // CALCETÍN: canalé de 2 mm
  { const w = 128, h = new Float32Array(w * w), f = ruido(w, w, 2, 2, 81);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) h[y * w + x] = 0.5 + 0.5 * Math.cos(x / w * Math.PI * 16) + 0.12 * Math.cos(y / w * Math.PI * 64) + 0.2 * f[y * w + x];
    TX.canaleN = normalMap(h, w, w, 1.5); }
  // CORDÓN plano y ribete de la alfombrilla: tejido en diagonal
  { const w = 64, h = new Float32Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) h[y * w + x] = 0.5 + 0.5 * Math.sin((x + y) / 8 * Math.PI * 2) + 0.25 * rnd(x * 3 + y * 7);
    TX.tejidoN = normalMap(h, w, w, 1.6); }
  // GOMA DEL PEDAL: las estrías pulidas y algo más grises en el centro (donde pisa todo el mundo)
  { const w = 256, n = ruido(w, w, 12, 3, 91), c = new Float32Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const u = x / w - 0.5, v = (1 - y / w) - 0.46, e = Math.hypot(u / 0.33, v / 0.30); c[y * w + x] = (1 - sm(e, 0.5, 1.05)) * (0.7 + 0.3 * n[y * w + x]); }
    TX.pedalC = texDe(c, w, w, k => { const b = lerp(0.085, 0.15, k); return [b, b, b]; }, true);
    TX.pedalR = texDe(c, w, w, k => lerp(0.82, 0.56, k)); }
  return TX;
}

// ------------------------------------------------------------------ reflejos
// Lo que se refleja en el hueco de los pedales de noche (en vez de la plaza del HDRI, que por debajo es un suelo mojado lleno de farolas):
// casi negro, la ventanilla del conductor fría arriba a la izquierda, el parabrisas delante y un resplandor cálido muy flojo del salpicadero.
function entornoCoche(renderer) {
  const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.003, 0.0035, 0.0045), side: THREE.BackSide })));
  const panel = (w, h, col, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: DS })); m.position.copy(pos); m.lookAt(0, 0, 0); sc.add(m); };
  panel(5, 3, new THREE.Color(1.0, 1.08, 1.25), V(0.5, 4.5, -6));      // ventanilla del conductor
  panel(6, 2.5, new THREE.Color(0.25, 0.27, 0.32), V(6, 4, 0));        // parabrisas
  panel(4, 0.6, new THREE.Color(0.08, 0.047, 0.024), V(5, 1.2, 1.5));  // resplandor del salpicadero
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sc, 0.02); pm.dispose();
  return rt.texture;
}

// ------------------------------------------------------------------ materiales
function materiales(S) {
  const T = texturas(), R = S.R, M = {};
  const rep = (t, a, b = a) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };
  const gris = (m, k, sat = 0) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, ' + sat.toFixed(3) + ');'); }; m.customProgramCacheKey = () => 'gris' + k; return m; };
  M.punto = new THREE.MeshStandardMaterial({ map: T.puntoC, normalMap: T.puntoN, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.84, metalness: 0, side: DS });   // punto (sin «sheen»: en SwiftShader cuesta mucho)
  M.refuerzo = new THREE.MeshStandardMaterial({ map: T.refC, normalMap: T.refN, roughnessMap: T.refR, roughness: 0.92, metalness: 0, side: DS });
  M.espuma = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, side: DS });          // mapas: en zapatilla()
  M.goma = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: DS });
  M.gomaCanto = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.78, metalness: 0, side: DS });
  M.cordon = new THREE.MeshStandardMaterial({ color: 0x2c2d30, normalMap: T.tejidoN, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.92, side: DS });
  M.ojal = new THREE.MeshStandardMaterial({ color: 0x3a3b3e, metalness: 0.7, roughness: 0.42 });
  M.agujero = new THREE.MeshBasicMaterial({ color: 0x050505 });
  M.forro = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.95, side: DS });
  M.calcetin = new THREE.MeshStandardMaterial({ color: 0x45464a, normalMap: T.canaleN, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.95, side: DS });
  M.vaquero = gris(R.pbr('vaquero', { rep: [1.3, 4], color: 0x8a8f9a, normal: 1.0 }), 'v', 0.45); M.vaquero.side = DS;
  // pedales
  M.acero = new THREE.MeshStandardMaterial({ color: 0x1e1f21, metalness: 0.4, roughness: 0.4, normalMap: rep(T.granoN, 4), normalScale: new THREE.Vector2(0.2, 0.2), side: DS });   // chapa de acero pintada de negro
  M.aceroClaro = new THREE.MeshStandardMaterial({ color: 0x9a9ea3, metalness: 1, roughness: 0.3 });
  M.gomaPedal = new THREE.MeshStandardMaterial({ map: T.pedalC, roughnessMap: T.pedalR, roughness: 1, metalness: 0 });
  M.gomaPedalBase = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: 0.92, metalness: 0 });
  M.plasticoNegro = new THREE.MeshStandardMaterial({ color: 0x161617, roughness: 0.55, metalness: 0, normalMap: rep(T.granoN, 5), normalScale: new THREE.Vector2(0.35, 0.35) });
  // interior
  M.moqueta = gris(R.pbr('moqueta', { rep: [1 / 0.32, 1 / 0.32], color: 0x8c8c8c, ao: false }), 'm'); M.moqueta.vertexColors = true;
  M.alfombrilla = gris(R.pbr('moqueta', { rep: [1 / 0.26, 1 / 0.26], color: 0x6e6e6e, ao: false }), 'a');
  M.ribete = new THREE.MeshStandardMaterial({ color: 0x1c1c1d, normalMap: T.tejidoN, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.85 });
  M.talonera = new THREE.MeshStandardMaterial({ color: 0x141415, roughness: 0.62, metalness: 0, normalMap: rep(T.granoN, 6), normalScale: new THREE.Vector2(0.3, 0.3) });
  M.guarnecido = new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.62, metalness: 0, normalMap: rep(T.granoN, 12), normalScale: new THREE.Vector2(0.45, 0.45), side: DS });
  M.sombra = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(0,0,0,0.8)'); rg.addColorStop(0.45, 'rgba(0,0,0,0.38)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false }); })();
  const env = entornoCoche(S.renderer);
  for (const k in M) if (M[k].isMeshStandardMaterial) M[k].envMap = env;
  return M;
}

// ------------------------------------------------------------------ ZAPATILLA (pie derecho), calcetín y bajo del pantalón
function bordes(C) {
  const n = 400, zl = new Float32Array(n + 1), zm = new Float32Array(n + 1);
  for (let k = 0; k <= n; k++) {
    const X = lerp(0.002, LZ - 0.002, k / n); let mx = -1, mn = 1;
    for (let i = 0; i < C.length; i++) { const p = C[i], q = C[(i + 1) % C.length]; if ((p.x - X) * (q.x - X) <= 0 && p.x !== q.x) { const z = lerp(p.z, q.z, (X - p.x) / (q.x - p.x)); mx = Math.max(mx, z); mn = Math.min(mn, z); } }
    zl[k] = mx; zm[k] = mn;
  }
  const f = (A, X) => { const u = cl((X - 0.002) / (LZ - 0.004)) * n, k = Math.min(n - 1, Math.floor(u)); return lerp(A[k], A[k + 1], u - k); };
  return { c: X => (f(zl, X) + f(zm, X)) / 2, w: X => Math.max(0.001, (f(zl, X) - f(zm, X)) / 2) };
}

function zapatilla(M) {
  const G = new THREE.Group();
  // contorno de la suela, a paso constante; normales hacia fuera
  const NP = 220, curva = new THREE.CatmullRomCurve3(PLANTA.map(([x, z]) => V(x, 0, z)), true, 'centripetal');
  const PER = curva.getLength(), raw = curva.getSpacedPoints(NP); raw.pop();
  const C = raw.map((p, i) => { const a = raw[(i - 1 + NP) % NP], b = raw[(i + 1) % NP], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz); return { x: p.x, z: p.z, nx: -tz / l, nz: tx / l }; });
  let iP = 0; for (let i = 0; i < NP; i++) if (C[i].x > C[iP].x) iP = i;
  const { c: cz, w: hw } = bordes(C);

  // ---- texturas que dependen del contorno
  // ENTRESUELA: u = vuelta al contorno (0–1), v = altura sobre la suela (0–48 mm). Arrugas donde dobla el pie y en el talón, suciedad abajo.
  { const w = 2048, H = 192, h = new Float32Array(w * H), su = new Float32Array(w * H), g = ruido(w, H, 2, 2, 101), gg = ruido(w, H, 28, 3, 103), ond = ruido(w, 8, 40, 2, 107);
    // arrugas de la espuma: trazos cortos y algo torcidos donde dobla el pie (antepié, por los dos lados) y unos pocos en el talón
    const uDeX = (X, lado) => { const n = lado > 0 ? iP : NP - iP; for (let k = 0; k < n; k++) { const i = lado > 0 ? k : iP + k, a = C[i % NP], b = C[(i + 1) % NP]; if ((a.x - X) * (b.x - X) <= 0 && a.x !== b.x) return (i + (X - a.x) / (b.x - a.x)) / NP; } return 0; };
    const ARR = []; let sem = 3;
    const al = () => rnd(sem += 1.37);
    for (const lado of [1, -1]) for (let k = 0; k < 7; k++) { const X = lerp(0.168, 0.246, (k + 0.5 * al()) / 7.2); ARR.push({ u: uDeX(X, lado), L: lerp(0.010, 0.026, al()), f: lerp(0.22, 0.86, al()), pend: (al() - 0.5) * 0.16, d: lerp(0.45, 1.0, al()) * (1 - 0.5 * sm(Math.abs(X - 0.205), 0.02, 0.045)) }); }
    for (let k = 0; k < 5; k++) ARR.push({ u: ((al() - 0.5) * 0.16 + 1) % 1, L: lerp(0.016, 0.034, al()), f: lerp(0.3, 0.8, al()), pend: (al() - 0.5) * 0.1, d: lerp(0.25, 0.55, al()) });
    for (let x = 0; x < w; x++) {
      const u = x / w, o = C[Math.floor(u * NP)], X = o.x, top = Th(X), base = Ho(X), act = [];
      for (const r of ARR) { const du = (((u - r.u) % 1 + 1.5) % 1 - 0.5) * PER; if (Math.abs(du) < r.L / 2) act.push([lerp(base + 0.0022, top - 0.0025, r.f) + r.pend * du + 0.00025 * Math.sin(du * 900 + r.f * 9), r.d * Math.pow(Math.sin(Math.PI * (du / r.L + 0.5)), 0.7)]); }
      for (let y = 0; y < H; y++) {
        const i = y * w + x, alt = (1 - (y + 0.5) / H) * 0.048;
        let v = 0.10 * g[i], val = 0;
        for (const [yc, d] of act) { const e = (alt - yc) / 0.0005; v -= 0.6 * d * Math.exp(-e * e); v += 0.12 * d * Math.exp(-Math.pow((alt - yc - 0.0009) / 0.0008, 2)); val += d * Math.exp(-e * e * 0.35); }
        h[i] = v; su[i] = 0.55 * (1 - sm(alt, base + 0.0006, base + 0.006)) + 0.22 * sm(gg[i], 0.55, 0.85) + 0.06 * cl(val);
      }
    }
    M.espuma.normalMap = normalMap(h, w, H, 2.6); M.espuma.normalScale = new THREE.Vector2(1, 1);
    M.espuma.map = texDe(su, w, H, (s, i) => { const b = 0.66 * (0.97 + 0.05 * g[i]) * (1 - 0.32 * s); return [b, b * 0.992, b * 0.965 - 0.02 * s]; }, true);
  }
  // SUELA por debajo: tacos hexagonales al tresbolillo, surcos de flexión, surco del talón y la espuma a la vista en el puente
  { const w = 1024, H = 512, h = new Float32Array(w * H), m = new Uint8Array(w * H), g = ruido(w, H, 3, 2, 111);
    for (let y = 0; y < H; y++) { const Z = (1 - (y + 0.5) / H) * 0.14 - 0.07;
      for (let x = 0; x < w; x++) { const X = (x + 0.5) / w * 0.30 - 0.004, i = y * w + x;
        if (X > 0.098 && X < 0.148 && Math.abs(Z - cz(X)) < hw(X) - 0.006) { h[i] = 0.45; m[i] = 2; continue; }
        const sx = 0.0074, sz = 0.0085, r = Math.round(X / sx), zz = Z - (r % 2 ? sz / 2 : 0), q = Math.round(zz / sz), dx = Math.abs(X - r * sx), dz = Math.abs(zz - q * sz);
        let v = Math.max(dx, dx * 0.5 + dz * 0.866) < 0.0030 ? 1 : 0;
        for (const xf of [0.176, 0.203, 0.230, 0.256]) if (Math.abs(X - xf - 0.004 * Math.sin(Z * 40)) < 0.0012) v = 0;
        if (X < 0.095 && Math.abs(Z - cz(X)) < 0.0013) v = 0;
        h[i] = v; m[i] = v;
      } }
    const hb = blur(h, w, H, 1, false);
    M.goma.normalMap = normalMap(hb, w, H, 3.0, false);
    M.goma.map = texDe(hb, w, H, (v, i) => { if (m[i] === 2) return [0.6, 0.595, 0.58]; const b = lerp(0.045, 0.10, v) * (0.9 + 0.2 * g[i]); return [b, b, b]; }, true);
    M.goma.roughnessMap = texDe(hb, w, H, (v, i) => m[i] === 2 ? 0.7 : lerp(0.92, 0.74, v));
  }
  // canto de la goma: estrías verticales finas
  { const w = 2048, H = 48, h = new Float32Array(w * H), g = ruido(w, H, 2, 2, 121);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const um = x / w * PER * 1000; h[y * w + x] = 0.35 * Math.pow(0.5 + 0.5 * Math.cos(um / 1.1 * Math.PI * 2), 3) + 0.25 * g[y * w + x]; }
    M.gomaCanto.normalMap = normalMap(h, w, H, 1.3); }

  // ---- SUELA: canto de goma, canto de la espuma y la planta
  const rb = 0.0022, r2 = 0.0032;
  const filasGoma = [0, 1, 2, 3, 4].map(k => X => { const a = k / 4 * Math.PI / 2; return [Yb(X) + rb - rb * Math.cos(a), rb - rb * Math.sin(a)]; })
    .concat([X => [Yb(X) + Ho(X) * 0.55, -0.0001], X => [Yb(X) + Ho(X) - 0.0005, -0.0002], X => [Yb(X) + Ho(X), 0.0005]]);
  const filasEsp = [X => [Yb(X) + Ho(X), 0.0001]]
    .concat([0.18, 0.4, 0.62, 0.82].map(f => X => [lerp(Yb(X) + Ho(X), Yt(X) - r2, f), -0.0009 * Math.sin(f * Math.PI)]))
    .concat([0, 1, 2, 3, 4].map(k => X => { const a = k / 4 * Math.PI / 2; return [Yt(X) - r2 + r2 * Math.sin(a), r2 - r2 * Math.cos(a)]; }))
    .concat([X => [Yt(X) - 0.0003, r2 + 0.0022], X => [Yt(X) - 0.0012, r2 + 0.0047]]);
  const pared = (filas, vmax) => {
    const P = [], UV = [];
    for (let i = 0; i <= NP; i++) { const o = C[i % NP], fila = [], fuv = [];
      for (const f of filas) { const m = f(o.x)[1], X = o.x - o.nx * m, y = f(X)[0]; fila.push(V(X, y, o.z - o.nz * m)); fuv.push([i / NP, (y - Yb(X)) / vmax]); }
      P.push(fila); UV.push(fuv); }
    return rejilla(P, UV, { ci: true });
  };
  G.add(new THREE.Mesh(pared(filasGoma, 0.014), M.gomaCanto), new THREE.Mesh(pared(filasEsp, 0.048), M.espuma));
  { const XS0 = 0.05, XS1 = 0.24, K = 10, P = [], UV = [];
    for (let i = 0; i <= NP; i++) { const o = C[i % NP], ex = o.x - o.nx * rb, ez = o.z - o.nz * rb, sx = cl(ex, XS0, XS1), szz = cz(sx), fila = [], fuv = [];
      for (let j = 0; j <= K; j++) { const t = Math.pow(j / K, 0.75), X = lerp(sx, ex, t), Z = lerp(szz, ez, t); fila.push(V(X, Yb(X), Z)); fuv.push([(X + 0.004) / 0.30, (Z + 0.07) / 0.14]); }
      P.push(fila); UV.push(fuv); }
    G.add(new THREE.Mesh(rejilla(P, UV, { ci: true }), M.goma)); }

  // ---- EMPEINE: cada punto del contorno sube por un «meridiano» (Bézier) hasta la línea de arriba (el borde del cuello atrás; la línea
  // central del empeine delante, donde se juntan los dos lados)
  const IN = 0.0075, CZ = cz(XC + AC);
  const cuello = (f, lado) => V(XC - AC * Math.cos(f), yCuello(f), CZ + lado * BC * Math.pow(Math.sin(f), 0.8) * (1 - 0.2 * sm(f, 1.7, Math.PI)));
  const lineaAlta = lado => {
    const L = [];
    for (let k = 0; k <= 90; k++) L.push({ p: cuello(k / 90 * Math.PI, lado) });
    for (let k = 1; k <= 90; k++) { const X = lerp(XC + AC, XTE, k / 90); L.push({ p: V(X, yTop(X), cz(X)) }); }
    let s = 0; L[0].s = 0; for (let k = 1; k < L.length; k++) { s += L[k].p.distanceTo(L[k - 1].p); L[k].s = s; } for (const q of L) q.s /= s;
    return L;
  };
  const LL = lineaAlta(1), LM = lineaAlta(-1), bOF = LL[90].s;
  const enLinea = (L, b) => { let k = 0; while (k < L.length - 2 && L[k + 1].s < b) k++; const t = cl((b - L[k].s) / ((L[k + 1].s - L[k].s) || 1)); return L[k].p.clone().lerp(L[k + 1].p, t); };
  const U = { B: [], C1: [], C2: [], T: [], zeta: [], X: [] }, bp = new Float32Array(NP);
  for (let i = 0; i < NP; i++) { const o = C[i], X = o.x - o.nx * IN, Zz = o.z - o.nz * IN; U.B.push(V(X, Yt(X) - 0.0015, Zz)); U.X.push(X);
    const L = i <= iP ? LL : LM; let best = 1e9; for (const q of L) { const d = (q.p.x - X) ** 2 + (q.p.z - Zz) ** 2; if (d < best) { best = d; bp[i] = q.s; } } }
  bp[0] = 0; bp[iP] = 1;
  for (let it = 0; it < 14; it++) { const c2 = bp.slice(); for (let i = 1; i < NP; i++) if (i !== iP) c2[i] = 0.25 * bp[i - 1] + 0.5 * bp[i] + 0.25 * bp[(i + 1) % NP]; bp.set(c2); }
  for (let i = 1; i <= iP; i++) bp[i] = Math.max(bp[i], bp[i - 1]);
  for (let i = iP + 1; i < NP; i++) bp[i] = Math.min(bp[i], bp[i - 1]);
  for (let i = 0; i < NP; i++) {
    const o = C[i], Bi = U.B[i], T = enLinea(i <= iP ? LL : LM, bp[i]), wd = sm(bp[i], bOF - 0.06, bOF + 0.11);
    const h = Math.max(0.005, T.y - Bi.y), hd = Math.hypot(T.x - Bi.x, T.z - Bi.z);
    const hdir = hd > 1e-5 ? V((Bi.x - T.x) / hd, 0, (Bi.z - T.z) / hd) : V(o.nx, 0, o.nz);
    U.C1.push(Bi.clone().add(V(o.nx * 0.0032, 0.52 * h, o.nz * 0.0032)));
    U.C2.push(T.clone().add(V(0, -0.36 * h, 0)).addScaledVector(hdir, 0.15 * hd).lerp(T.clone().addScaledVector(hdir, 0.58 * hd), wd));
    U.T.push(T); U.zeta.push(cl((Bi.z - cz(Bi.x)) / Math.max(0.004, hw(Bi.x) - IN), -1, 1));
  }
  for (let it = 0; it < 8; it++) { const Q = U.C2.map(q => q.clone()); for (let i = 0; i < NP; i++) U.C2[i].copy(Q[(i - 1 + NP) % NP]).add(Q[(i + 1) % NP]).multiplyScalar(0.25).addScaledVector(Q[i], 0.5); }
  const sup = (a, s) => { const i0 = ((Math.floor(a) % NP) + NP) % NP, i1 = (i0 + 1) % NP, f = a - Math.floor(a), L = A => A[i0].clone().lerp(A[i1], f);
    return bez(L(U.B), L(U.C1), L(U.C2), L(U.T), s); };
  const supN = (a, s) => { const da = sup(a + 0.25, s).sub(sup(a - 0.25, s)), ds = sup(a, Math.min(1, s + 0.01)).sub(sup(a, Math.max(0, s - 0.01))); return da.cross(ds).normalize(); };
  // arrugas del empeine donde dobla el pie (2 pliegues suaves)
  const pliegue = (X, z, s) => { let d = 0; for (const [xc, k] of [[0.199, 1], [0.213, 0.8], [0.226, 0.5]]) { const e = (X - xc - 0.005 * z * z) / 0.0024; d += k * Math.exp(-e * e); } return 0.0008 * d * sm(s, 0.2, 0.45); };
  { const MS = 30, P = [], UV = [];
    for (let i = 0; i <= NP; i++) {
      const ii = i % NP, fila = []; for (let j = 0; j < MS; j++) { const s = j / (MS - 1), p = sup(ii, s), d = pliegue(p.x, U.zeta[ii], s); if (d > 1e-5) p.addScaledVector(supN(ii, s), -d); fila.push(p); }
      const dA = new Float32Array(MS); for (let j = MS - 2; j >= 0; j--) dA[j] = dA[j + 1] + fila[j].distanceTo(fila[j + 1]);
      P.push(fila); UV.push(fila.map((p, j) => [p.x / TK, U.zeta[ii] * dA[j] / TK]));
    }
    G.add(new THREE.Mesh(rejilla(P, UV, { ci: true }), M.punto)); }

  // arco por el meridiano (para colocar refuerzos, ojales y cordones a una distancia en mm)
  const NS = 48, ARC = [];
  for (let i = 0; i < NP; i++) { const d = new Float32Array(NS + 1); let prev = sup(i, 0); for (let k = 1; k <= NS; k++) { const p = sup(i, k / NS); d[k] = d[k - 1] + p.distanceTo(prev); prev = p; } ARC.push(d); }
  const arcoEn = (a, s) => { const i0 = ((Math.floor(a) % NP) + NP) % NP, i1 = (i0 + 1) % NP, f = a - Math.floor(a), k = cl(s * NS, 0, NS - 1e-6), k0 = Math.floor(k), t = k - k0;
    return lerp(lerp(ARC[i0][k0], ARC[i0][k0 + 1], t), lerp(ARC[i1][k0], ARC[i1][k0 + 1], t), f); };
  const sDeArco = (a, d) => { let lo = 0, hi = 1; for (let it = 0; it < 22; it++) { const m = (lo + hi) / 2; if (arcoEn(a, m) < d) lo = m; else hi = m; } return (lo + hi) / 2; };
  const largo = a => arcoEn(a, 1);
  const Xde = a => { const i0 = ((Math.floor(a) % NP) + NP) % NP; return lerp(U.X[i0], U.X[(i0 + 1) % NP], a - Math.floor(a)); };
  const aDeX = (X, lado) => {
    const n = lado > 0 ? iP : NP - iP;
    for (let k = 0; k < n; k++) { const i = lado > 0 ? k : iP + k, x0 = U.X[i % NP], x1 = U.X[(i + 1) % NP]; if ((x0 - X) * (x1 - X) <= 0 && x0 !== x1) return i + (X - x0) / (x1 - x0); }
    return lado > 0 ? iP : NP;
  };

  // ---- REFUERZOS cosidos (piel sintética negra): parche sobre el empeine entre sA(a) y sB(a), con los bordes redondeados
  function parche(a0, a1, sA, sB, o) {
    const na = o.na || 60, ns = o.ns || 22, g = o.grueso, wb = o.bisel || 0.0011, filas = [];
    let uAcc = 0, prev = null;
    for (let i = 0; i <= na; i++) {
      const a = lerp(a0, a1, i / na), s0 = sA(a), s1 = sB(a), col = [];
      for (let j = 0; j <= ns; j++) { const t = j / ns; col.push(lerp(s0, s1, o.ambos ? 0.5 - 0.5 * Math.cos(t * Math.PI) : 1 - Math.pow(1 - t, 1.8))); }
      const pts = col.map(s => sup(a, s)), nrm = col.map(s => supN(a, s));
      const dT = new Float32Array(ns + 1), dB = new Float32Array(ns + 1);
      for (let j = ns - 1; j >= 0; j--) dT[j] = dT[j + 1] + pts[j].distanceTo(pts[j + 1]);
      for (let j = 1; j <= ns; j++) dB[j] = dB[j - 1] + pts[j].distanceTo(pts[j - 1]);
      const mid = pts[ns >> 1]; if (prev) uAcc += mid.distanceTo(prev); prev = mid;
      filas.push({ pts, nrm, dT, dB, u: uAcc });
    }
    const P = [], UV = [];
    for (const f of filas) {
      const ext = o.extremos ? sm(Math.min(f.u, uAcc - f.u), 0, wb * 1.5) : 1, fila = [], fuv = [];
      for (let j = 0; j <= ns; j++) { const d = o.ambos ? Math.min(f.dT[j], f.dB[j]) : f.dT[j];
        fila.push(f.pts[j].clone().addScaledVector(f.nrm[j], 0.00025 + g * sm(d, 0, wb) * ext)); fuv.push([f.u / 0.0375, 1 - d / 0.064]); }
      P.push(fila); UV.push(fuv);
    }
    return rejilla(P, UV);
  }
  // puntera (envuelve la punta: 25 mm de alto en el centro, se pierde hacia los lados)
  { const a0 = aDeX(0.206, 1), a1 = aDeX(0.206, -1), alto = a => { const X = Xde(a); return 0.0035 + 0.0215 * Math.pow(sm(X, 0.206, 0.286), 1.25); };
    G.add(new THREE.Mesh(parche(a0, a1, () => 0, a => sDeArco(a, alto(a)), { grueso: 0.0012, na: 90, ns: 18 }), M.refuerzo)); }
  // contrafuerte del talón (sube 61 mm atrás y baja hacia los lados)
  { const a0 = aDeX(0.092, -1), a1 = aDeX(0.092, 1) + NP, alto = a => { const X = Xde(a); return 0.003 + 0.058 * Math.pow(1 - sm(X, 0.008, 0.092), 0.9); };
    G.add(new THREE.Mesh(parche(a0, a1, () => 0, a => sDeArco(a, alto(a)), { grueso: 0.0015, na: 90, ns: 24 }), M.refuerzo)); }
  // tiras de los ojales a los dos lados de la lengüeta
  const DIN = 0.0085, DE = 0.0150, ancho = X => 0.0185 * Math.pow(1 - sm(X, 0.192, 0.214), 0.7) + 0.0006;
  for (const lado of [1, -1]) {
    const xa = 0.117, xb = 0.214, a0 = Math.min(aDeX(xa, lado), aDeX(xb, lado)), a1 = Math.max(aDeX(xa, lado), aDeX(xb, lado));
    G.add(new THREE.Mesh(parche(a0, a1, a => sDeArco(a, largo(a) - DIN - ancho(Xde(a))), a => sDeArco(a, largo(a) - DIN), { grueso: 0.0013, na: 70, ns: 14, ambos: true, extremos: true }), M.refuerzo));
  }
  // ojales (6 por lado) y cordones cruzados
  const XO = [0, 1, 2, 3, 4, 5].map(k => 0.123 + k * 0.0155);
  const pLado = (X, lado, d) => { const a = aDeX(X, lado), s = sDeArco(a, Math.max(0, largo(a) - d)); return { p: sup(a, s), n: supN(a, s) }; };
  { const og = [], ag = [];
    for (const lado of [1, -1]) for (const X of XO) { const { p, n } = pLado(X, lado, DE), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n);
      og.push(new THREE.TorusGeometry(0.0021, 0.00075, 8, 20).applyQuaternion(q).translate(p.x + n.x * 0.0016, p.y + n.y * 0.0016, p.z + n.z * 0.0016));
      ag.push(new THREE.CircleGeometry(0.0016, 16).applyQuaternion(q).translate(p.x + n.x * 0.0014, p.y + n.y * 0.0014, p.z + n.z * 0.0014)); }
    G.add(new THREE.Mesh(mergeGeometries(og), M.ojal), new THREE.Mesh(mergeGeometries(ag), M.agujero)); }
  { const pCruz = (X, tau) => { const d = Math.abs(tau) * DE, A = pLado(X, 1, d), B = pLado(X, -1, d), w = sm(tau, -0.3, 0.3); return { p: B.p.lerp(A.p, w), n: B.n.lerp(A.n, w).normalize() }; };
    const cs = [];
    for (let k = 0; k < XO.length - 1; k++) for (const [t0, t1, capa] of [[1, -1, 1], [-1, 1, 0]]) {
      const pts = [], nn = [];
      for (let q = 0; q <= 26; q++) { const t = q / 26, tau = lerp(t0, t1, t), { p, n } = pCruz(lerp(XO[k], XO[k + 1], t), tau), off = (0.0016 + capa * 0.0013) * sm(1 - Math.abs(tau), 0, 0.16) + 0.0005;
        pts.push(p.addScaledVector(n, off)); nn.push(n); }
      cs.push(cinta(pts, marcos(pts, i => nn[i]), pts.map(() => [0.0007, 0.0034, 2]), 10, [0.015 / 0.004, 1 / 0.004]));
    }
    G.add(new THREE.Mesh(mergeGeometries(cs), M.cordon)); }

  // ---- LENGÜETA acolchada: sale de debajo de los cordones, curvada alrededor del tobillo, apoyada en el calcetín
  { const cur = new THREE.CatmullRomCurve3([[0.155, yTop(0.155) - 0.0050], [0.137, yTop(0.137) - 0.0042], [0.121, 0.1002], [0.1102, 0.1076], [0.1074, 0.1165], [0.1066, 0.1250]].map(([x, y]) => V(x, y, cz(x))));
    const pts = cur.getSpacedPoints(26), mar = marcos(pts, V(1, 0.6, 0)), P = [], UV = [], m = 28; let sA = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) sA += pts[i].distanceTo(pts[i - 1]);
      const u = i / (pts.length - 1), fin = Math.sqrt(Math.max(0, 1 - Math.pow(sm(u, 0.80, 1.0), 2)));
      const a = 0.0040 * Math.pow(fin, 0.5) + 0.0003, c = lerp(0.0205, 0.0162, sm(u, 0.35, 0.95)) * Math.pow(fin, 0.35) + 0.0003, k = 10 * sm(u, 0.2, 0.6), { n, b } = mar[i], fila = [], fuv = [];
      for (let j = 0; j <= m; j++) { const f = -j / m * Math.PI * 2, cf = Math.cos(f), sf = Math.sin(f);
        const nn = Math.sign(cf) * Math.pow(Math.abs(cf), 2 / 3) * a, bb = Math.sign(sf) * Math.pow(Math.abs(sf), 2 / 3) * c;
        fila.push(pts[i].clone().addScaledVector(n, nn - k * bb * bb).addScaledVector(b, bb)); fuv.push([(bb + 0.03) / TK, sA / TK]); }
      P.push(fila); UV.push(fuv);
    }
    G.add(new THREE.Mesh(rejilla(P, UV, { cj: true }), M.punto)); }
  // ---- LAZADA: nudo sobre el último cruce, dos lazos que caen a los lados y dos cabos con su herrete
  { const XK = XO[0] - 0.0035, cs = [];
    const sobre = (X, d, off) => { const lado = d >= 0 ? 1 : -1, q = pLado(X, lado, Math.max(0.0006, Math.abs(d))); return { p: q.p.addScaledVector(q.n, off), n: q.n }; };
    const tira = (f, N, semi) => { const pts = [], nn = []; for (let q = 0; q <= N; q++) { const r = f(q / N); pts.push(r.p); nn.push(r.n); } cs.push(cinta(pts, marcos(pts, i => nn[i]), pts.map((_, i) => semi(i / N)), 10, [0.015 / 0.004, 1 / 0.004])); };
    for (const [lado, tx, td, w] of [[1, 0.010, 0.030, 0.0095], [-1, 0.004, 0.027, 0.0085]]) {
      const L = Math.hypot(tx, td), px = -td / L * w, pd = tx / L * w;
      tira(t => { const s1 = Math.sin(Math.PI * t), e = Math.sin(2 * Math.PI * t) * 0.5; return sobre(XK + tx * Math.pow(s1, 0.85) + px * e, lado * (0.0015 + td * Math.pow(s1, 0.85) + pd * e), 0.0052 + 0.0035 * s1); }, 40, () => [0.0007, 0.0031, 2]);
    }
    for (const [lado, tx, td] of [[1, 0.030, 0.026], [-1, 0.022, 0.036]])
      tira(t => sobre(XK + 0.002 + tx * t, lado * (0.002 + td * Math.pow(t, 1.3)), 0.0056 - 0.0012 * t), 30, t => t > 0.78 ? [0.0011, 0.0012, 2] : [0.0007, 0.0031, 2]);
    G.add(new THREE.Mesh(mergeGeometries(cs), M.cordon));
    const k = sobre(XK, 0.0008, 0.0058), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), k.n);
    const nudo = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(0.0052, 0.0030, 0.0040), M.cordon); nudo.quaternion.copy(q); nudo.position.copy(k.p); G.add(nudo); }
  // ---- CUELLO acolchado: un rulo a lo largo del borde de la boca
  { const fmax = Math.PI - 0.16, pts = [], rr = [];
    for (let k = 0; k <= 130; k++) { const lado = k < 65 ? -1 : 1, f = k < 65 ? fmax * (1 - k / 65) : fmax * ((k - 65) / 65), p = cuello(Math.max(0.0001, f), lado), d = V(XC - p.x, 0, CZ - p.z).normalize();
      pts.push(p.addScaledVector(d, 0.0022).add(V(0, -0.0028, 0))); rr.push(0.0058 * (0.35 + 0.65 * sm(Math.min(k, 130 - k), 0, 10))); }
    G.add(new THREE.Mesh(cinta(pts, marcos(pts, V(0, 1, 0)), rr.map(r => [r, r * 0.9, 2]), 14, [0.035 / TK, 1 / TK]), M.punto)); }
  // forro por dentro de la boca (oscuro)
  { const P = [], UV = []; const fmax = Math.PI - 0.1;
    for (let k = 0; k <= 80; k++) { const lado = k < 40 ? -1 : 1, f = k < 40 ? fmax * (1 - k / 40) : fmax * ((k - 40) / 40), p = cuello(Math.max(0.0001, f), lado), d = V(XC - p.x, 0, CZ - p.z).normalize(), fila = [], fuv = [];
      for (let j = 0; j <= 4; j++) { fila.push(p.clone().addScaledVector(d, 0.0065).add(V(0, -0.003 - j * 0.008, 0))); fuv.push([k / 80, j / 4]); }
      P.push(fila); UV.push(fuv); }
    G.add(new THREE.Mesh(rejilla(P, UV), M.forro)); }

  // ---- CALCETÍN y bajo del PANTALÓN (suben por la espinilla, inclinada hacia atrás)
  const A0 = V(0.069, 0.050, CZ), dS = V(-0.12, 1, 0).normalize(), n1 = V(1, 0.12, 0).normalize(), b1 = new THREE.Vector3().crossVectors(dS, n1);
  { const pts = [], mar = [], semi = [];
    for (let k = 0; k <= 16; k++) { const d = k / 16 * 0.17; pts.push(A0.clone().addScaledVector(dS, d)); mar.push({ n: n1, b: b1 }); semi.push([0.041 - 0.004 * d / 0.17, 0.0325 - 0.002 * d / 0.17, 2]); }
    G.add(new THREE.Mesh(cinta(pts, mar, semi, 28, [0.23 / 0.016, 1 / 0.016]), M.calcetin)); }
  { const P = [], UV = [], m = 40, d0 = 0.116, filas = 36;
    for (let k = 0; k <= filas; k++) { const d = d0 + Math.pow(k / filas, 1.4) * 0.52, c = A0.clone().addScaledVector(dS, d), fila = [], fuv = [];
      for (let j = 0; j <= m; j++) { const f = -j / m * Math.PI * 2, pl = Math.exp(-(d - d0) / 0.09);
        const r = 1 + 0.045 * pl * Math.sin(3 * f + 7 * d + 0.6) + 0.02 * Math.sin(5 * f - 11 * d) * pl + 0.012 * Math.sin(2 * f + 1.3);
        fila.push(c.clone().addScaledVector(n1, Math.cos(f) * (0.0545 + 0.006 * (d - d0)) * r).addScaledVector(b1, Math.sin(f) * (0.050 + 0.006 * (d - d0)) * r)); fuv.push([j / m, d]); }
      P.push(fila); UV.push(fuv); }
    G.add(new THREE.Mesh(rejilla(P, UV, { cj: true }), M.vaquero));
    const dob = P[0].slice(0, m).map(p => p.clone()); dob.push(dob[0].clone());
    G.add(new THREE.Mesh(cinta(dob, marcos(dob, dS), dob.map(() => [0.0024, 0.0024, 2]), 8, [1, 1 / 0.05]), M.vaquero)); }

  sombras(G);
  return { G, sup, supN };
}

// ------------------------------------------------------------------ PEDAL DE FRENO (gira alrededor de PV, eje z)
function pedal(M) {
  const G = new THREE.Group(); G.position.copy(PV);
  const pad = PAD0.clone().sub(PV), en = (t, n) => pad.clone().addScaledVector(T0, t).addScaledVector(N0, n);
  const Pg = new THREE.Group(); Pg.matrixAutoUpdate = false; Pg.matrix.makeBasis(V(0, 0, 1), T0, N0).setPosition(pad); G.add(Pg);
  const W = 0.094, H = 0.080;
  // UV por la cara que mira cada vértice (la cara de la goma lleva el desgaste; los cantos, el borde sin gastar)
  const plano = g => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (az >= ax && az >= ay) uv.setXY(i, x / W + 0.5, y / H + 0.5); else if (ax >= ay) uv.setXY(i, 0.015, y / H + 0.5); else uv.setXY(i, x / W + 0.5, 0.015); }
    return g; };
  // goma de 10 mm con el canto redondeado y 8 estrías de 2,4 mm (tapa la chapa por delante y por los lados)
  Pg.add(new THREE.Mesh(plano(new RoundedBoxGeometry(W, H, 0.010, 3, 0.003).translate(0, 0, -0.0074)), M.gomaPedalBase));
  const est = []; for (let k = 0; k < 8; k++) est.push(new RoundedBoxGeometry(W - 0.012, 0.0058, 0.0034, 2, 0.0014).translate(0, (k - 3.5) * 0.0092, -0.0017));
  Pg.add(new THREE.Mesh(plano(mergeGeometries(est)), M.gomaPedal));
  Pg.add(new THREE.Mesh(new RoundedBoxGeometry(W - 0.010, H - 0.010, 0.004, 2, 0.0015).translate(0, 0, -0.0145), M.acero));
  // brazo de chapa de 8 mm: sale por detrás de la goma, se aparta del pie y sube hasta el eje
  const q0 = en(0, -0.011), q1 = en(0.09, -0.048), q2 = en(0.30, 0.025), q3 = V(0, 0, 0);
  G.add(new THREE.Mesh(barrido(s => { const p = bez(q0, q1, q2, q3, s); return { x: p.x, y: p.y, z: 0, w: lerp(0.0125, 0.0170, s), h: 0.0042, rc: 0.0017 }; }, 72, 5), M.acero));
  // casquillo del eje
  G.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0150, 0.0150, 0.030, 32).rotateX(Math.PI / 2), M.acero));
  G.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.070, 20).rotateX(Math.PI / 2), M.aceroClaro));
  sombras(G);
  return { G, en, brazo: s => bez(q0, q1, q2, q3, s) };
}

// ------------------------------------------------------------------ ACELERADOR de suelo (plástico negro, bisagra abajo)
function acelerador(M) {
  const G = new THREE.Group(), ang = THREE.MathUtils.degToRad(61), dir = V(Math.cos(ang), Math.sin(ang), 0), n = V(-Math.sin(ang), Math.cos(ang), 0);
  const H0 = V(0.300, 0.058, 0.168);
  const P = new THREE.Group(); P.matrixAutoUpdate = false; P.matrix.makeBasis(V(0, 0, 1), dir, n).setPosition(H0); G.add(P);
  const parts = [new RoundedBoxGeometry(0.074, 0.215, 0.012, 3, 0.0042).translate(0, 0.1075, 0.006)];
  for (let k = 0; k < 6; k++) parts.push(new RoundedBoxGeometry(0.0046, 0.182, 0.0032, 2, 0.0014).translate(-0.026 + k * 0.0104, 0.112, 0.0124));
  P.add(new THREE.Mesh(mergeGeometries(parts), M.plasticoNegro));
  // bisagra: taco de plástico sobre la moqueta de la tabla
  const b = new THREE.Mesh(new RoundedBoxGeometry(0.068, 0.034, 0.030, 2, 0.005), M.plasticoNegro);
  b.position.set(H0.x + 0.003, H0.y - 0.011, H0.z); b.rotation.z = Math.PI / 4; G.add(b);
  sombras(G);
  return G;
}

// ------------------------------------------------------------------ INTERIOR: moqueta, alfombrilla con ribete y talonera, túnel, guarnecidos
function interior(M) {
  const G = new THREE.Group();
  const perfil = new THREE.SplineCurve(PERFIL.map(([x, y]) => new THREE.Vector2(x, y)));
  const NPf = 160, pp = perfil.getSpacedPoints(NPf), LP = perfil.getLength();
  const nor = pp.map((p, i) => { const a = pp[Math.max(0, i - 1)], b = pp[Math.min(NPf, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty); return new THREE.Vector2(-ty / l, tx / l); });
  const perf = s => { const u = cl(s / LP) * NPf, k = Math.min(NPf - 1, Math.floor(u)), t = u - k; const n = nor[k].clone().lerp(nor[k + 1], t).normalize(); return { x: lerp(pp[k].x, pp[k + 1].x, t), y: lerp(pp[k].y, pp[k + 1].y, t), nx: n.x, ny: n.y }; };
  const sDeX = x => { for (let k = 0; k < NPf; k++) if (pp[k + 1].x >= x) return (k + (x - pp[k].x) / ((pp[k + 1].x - pp[k].x) || 1)) / NPf * LP; return LP; };
  const en = (s, z, h) => { const q = perf(s); return V(q.x + q.nx * h, q.y + q.ny * h, z); };
  // moqueta: perfil del suelo × sección (del túnel a la puerta): pared del túnel, curva, suelo, y sube un poco en la puerta
  { const SEC = []; const add = (z, h) => SEC.push([z, h]);
    for (let k = 0; k <= 8; k++) add(lerp(0.338, 0.300, k / 8), lerp(0.30, 0.05, k / 8));
    for (let k = 1; k <= 8; k++) { const a = k / 8 * Math.PI / 2; add(0.25 + 0.05 * Math.cos(a), 0.05 - 0.05 * Math.sin(a)); }
    for (let k = 1; k <= 24; k++) add(lerp(0.25, -0.32, k / 24), 0);
    for (let k = 1; k <= 6; k++) { const a = k / 6 * Math.PI / 2; add(-0.32 - 0.035 * Math.sin(a), 0.035 - 0.035 * Math.cos(a)); }
    let acc = 0; const sv = SEC.map((q, k) => { if (k) acc += Math.hypot(q[0] - SEC[k - 1][0], q[1] - SEC[k - 1][1]); return acc; });
    const P = [], UV = [], col = [];
    for (let i = 0; i <= NPf; i++) { const s = i / NPf * LP, q = perf(s), fila = [], fuv = [];
      for (let j = 0; j < SEC.length; j++) { const [z, h] = SEC[j]; fila.push(V(q.x + q.nx * h, q.y + q.ny * h, z)); fuv.push([s, sv[j]]);
        const pared = Math.max(Math.exp(-Math.max(0, 0.25 - z) / 0.05) * (1 - sm(h, 0.05, 0.2) * 0.6), Math.exp(-Math.max(0, z + 0.30) / 0.03));
        const k = (1 - 0.55 * pared) * (1 - 0.6 * sm(q.y + q.ny * h, 0.22, 0.55)) * (1 - 0.35 * sm(q.x, 0.45, 0.6)); col.push(k, k, k); }
      P.push(fila); UV.push(fuv); }
    const g = rejilla(P, UV); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, M.moqueta); m.receiveShadow = true; G.add(m); }
  // alfombrilla: rectángulo redondeado en (s, z), 6,5 mm de grueso, con ribete
  const sA = sDeX(-0.44), sB = sDeX(0.232), zA = -0.272, zB = 0.236, rr = 0.04;
  const redondo = (s, z, r) => { const cs = cl(s, sA + r, sB - r), czz = cl(z, zA + r, zB - r), ds = s - cs, dz = z - czz, l = Math.hypot(ds, dz); return l > r ? [cs + ds / l * r, czz + dz / l * r] : [s, z]; };
  { const P = [], UV = [], ns = 90, nz = 50;
    for (let i = 0; i <= ns; i++) { const fila = [], fuv = [];
      for (let j = 0; j <= nz; j++) { const [s, z] = redondo(lerp(sA, sB, i / ns), lerp(zB, zA, j / nz), rr); fila.push(en(s, z, HM)); fuv.push([s, z]); }
      P.push(fila); UV.push(fuv); }
    const m = new THREE.Mesh(rejilla(P, UV), M.alfombrilla); m.receiveShadow = true; m.renderOrder = -1; G.add(m);
    const pts = [], nb = 260;
    for (let k = 0; k < nb; k++) { const a = k / nb * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
      const s = (sA + sB) / 2 + Math.sign(cs) * Math.min(Math.abs(cs) * 2.2, 1) * (sB - sA) / 2, z = (zA + zB) / 2 + Math.sign(sn) * Math.min(Math.abs(sn) * 2.2, 1) * (zB - zA) / 2;
      const [s2, z2] = redondo(s, z, rr); pts.push(en(s2, z2, HM - 0.0012)); }
    pts.push(pts[0].clone());
    const r = new THREE.Mesh(cinta(pts, marcos(pts, V(0, 1, 0)), pts.map(() => [0.0046, 0.0046, 2]), 12, [0.03 / 0.004, 1 / 0.004]), M.ribete); r.renderOrder = -1; r.receiveShadow = true; G.add(r); }
  // talonera de goma con nervios en diagonal (bajo el talón del conductor)
  { const t0 = sDeX(0.015), t1 = sDeX(0.215), z0 = -0.075, z1 = 0.168, P = [], UV = [], ns = 150, nz = 170, rad = 0.016;
    for (let i = 0; i <= ns; i++) { const fila = [], fuv = [];
      for (let j = 0; j <= nz; j++) { let s = lerp(t0, t1, i / ns), z = lerp(z1, z0, j / nz);
        const cs = cl(s, t0 + rad, t1 - rad), czz = cl(z, z0 + rad, z1 - rad), l = Math.hypot(s - cs, z - czz); if (l > rad) { s = cs + (s - cs) / l * rad; z = czz + (z - czz) / l * rad; }
        const borde = Math.min(s - t0, t1 - s, z - z0, z1 - z, rad - Math.max(0, l - rad) + 0.004), e = sm(borde, 0, 0.004), nerv = Math.pow(0.5 + 0.5 * Math.cos(((s * 0.8 + z * 0.6) / 0.0068) * Math.PI * 2), 2);
        fila.push(en(s, z, HM + 0.0004 + e * (0.0011 + 0.0012 * nerv))); fuv.push([s * 8, z * 8]); }
      P.push(fila); UV.push(fuv); }
    const m = new THREE.Mesh(rejilla(P, UV), M.talonera); m.receiveShadow = true; m.renderOrder = -2; G.add(m); }
  // guarnecido de la puerta (sólo se ve desde el lado del túnel)
  const puerta = new THREE.Group(); G.add(puerta);
  { const P = [], UV = [];
    for (let i = 0; i <= 40; i++) { const x = lerp(-0.06, 0.57, i / 40), s = sDeX(x), q = perf(s), y0 = q.y + 0.03, fila = [], fuv = [];
      for (let j = 0; j <= 20; j++) { const y = lerp(y0, 0.62, j / 20); fila.push(V(x, y, -0.355 + 0.012 * Math.sin(j / 20 * Math.PI) - 0.02 * sm(x, 0.35, 0.57))); fuv.push([x, y]); }
      P.push(fila); UV.push(fuv); }
    puerta.add(new THREE.Mesh(rejilla(P, UV), M.guarnecido)); }
  // consola (lateral del túnel, plástico) encima de la moqueta del túnel
  { const P = [], UV = [];
    for (let i = 0; i <= 24; i++) { const y = lerp(0.285, 0.64, i / 24), fila = [], fuv = [];
      for (let j = 0; j <= 30; j++) { const x = lerp(-0.45, 0.56, j / 30); fila.push(V(x, y, 0.345 + 0.025 * sm(y, 0.29, 0.40) - 0.01 * Math.sin(i / 24 * Math.PI))); fuv.push([x, y]); }
      P.push(fila); UV.push(fuv); }
    G.add(new THREE.Mesh(rejilla(P, UV), M.guarnecido)); }
  // bajo del salpicadero (con el borde redondeado del lado de las rodillas)
  { const prof = [[-0.02, 0.665], [-0.012, 0.628], [0.004, 0.604], [0.03, 0.592], [0.12, 0.598], [0.35, 0.622], [0.62, 0.66]], P = [], UV = [];
    for (let i = 0; i < prof.length; i++) { const fila = [], fuv = []; for (let j = 0; j <= 20; j++) { const z = lerp(-0.37, 0.36, j / 20); fila.push(V(prof[i][0], prof[i][1], z)); fuv.push([prof[i][0], z]); } P.push(fila); UV.push(fuv); }
    G.add(new THREE.Mesh(rejilla(P, UV), M.guarnecido)); }
  // soporte del pedal: caja de chapa en U atornillada bajo el salpicadero
  { const sp = [new RoundedBoxGeometry(0.085, 0.13, 0.003, 2, 0.001).translate(0.015, 0.045, -0.026), new RoundedBoxGeometry(0.085, 0.13, 0.003, 2, 0.001).translate(0.015, 0.045, 0.026),
      new RoundedBoxGeometry(0.003, 0.13, 0.055, 2, 0.001).translate(0.058, 0.045, 0), new RoundedBoxGeometry(0.085, 0.003, 0.075, 2, 0.001).translate(0.015, 0.108, 0)];
    const m = new THREE.Mesh(mergeGeometries(sp), M.acero); m.position.copy(PV); G.add(m); }
  sombras(G, false);
  return { G, puerta, perf, sDeX, suelo: x => { const q = perf(sDeX(x)); return q.y + q.ny * HM; } };
}

// ------------------------------------------------------------------ LUCES (dentro del grupo de la pieza)
function luces() {
  const G = new THREE.Group();
  // luz de arriba: la farola que entra por el parabrisas y la ventanilla, fría, con sombra (modela la zapatilla de arriba abajo)
  const ventana = new THREE.SpotLight(0xdfe5f2, 9.0, 0, 0.30, 0.8, 2); ventana.position.set(0.20, 1.20, -0.25); ventana.target.position.set(0.25, 0.12, 0.0);
  ventana.castShadow = true; ventana.shadow.mapSize.set(1024, 1024); ventana.shadow.camera.near = 0.6; ventana.shadow.camera.far = 2.6; ventana.shadow.bias = -0.0004; ventana.shadow.normalBias = 0.0015;
  // contraluz frío desde delante (recorta el brazo del pedal, la goma y la puntera), relleno muy flojo desde el lado de la puerta y un
  // rebote cálido casi nada desde la consola
  const contra = new THREE.SpotLight(0xc8d2ee, 3.0, 0, 0.55, 1, 2); contra.position.set(0.75, 0.70, -0.30); contra.target.position.set(0.27, 0.15, 0.0);
  const relleno = new THREE.SpotLight(0xb8c4e0, 1.2, 0, 0.6, 1, 2); relleno.position.set(0.20, 0.35, -1.10); relleno.target.position.set(0.25, 0.15, 0.0);
  G.add(ventana, ventana.target, contra, contra.target, relleno, relleno.target);
  return { G, ventana, contra, relleno };
}

// viñeta suave de objetivo (oscurece las esquinas; sin brillos): un plano pegado delante de la cámara, solo en los planos de esta pieza
function vineta() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), rg = g.createRadialGradient(128, 128, 40, 128, 128, 182);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.18)'); rg.addColorStop(1, 'rgba(0,0,0,0.75)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  m.renderOrder = 20; m.frustumCulled = false; return m;
}
function ponerVineta(S, k = 1) {
  const v = Z.vin, d = 0.02, h = 2 * d * Math.tan(THREE.MathUtils.degToRad(S.cam.fov / 2)), w = h * S.cam.aspect;
  S.cam.updateMatrixWorld(); const F = new THREE.Vector3(0, 0, -1).applyQuaternion(S.cam.quaternion);
  v.position.copy(S.cam.position).addScaledVector(F, d); v.quaternion.copy(S.cam.quaternion); v.scale.set(w * 1.04, h * 1.04, 1); v.material.opacity = k; v.visible = k > 0;
}

// ------------------------------------------------------------------ build
let Z = null;
export async function build(S) {
  const G = new THREE.Group(); S.scene.add(G);
  const M = materiales(S);
  const zap = zapatilla(M); zap.G.matrixAutoUpdate = false; G.add(zap.G);
  // orden de pintado de delante hacia atrás (la prueba de profundidad se salta lo tapado: en SwiftShader es lo que más ahorra)
  const orden = (o, k) => o.traverse(c => { if (c.isMesh) c.renderOrder = k; });
  const ped = pedal(M); G.add(ped.G);
  const acel = acelerador(M); G.add(acel);
  orden(zap.G, -4); orden(ped.G, -3); orden(acel, -2);
  const int = interior(M); G.add(int.G);
  const luz = luces(); G.add(luz.G);
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M.sombra); mancha.renderOrder = 2; G.add(mancha);
  const vin = vineta(); G.add(vin);
  Z = { G, M, zap, ped, acel, int, luz, mancha, vin };
  return { G };
}

// ------------------------------------------------------------------ poses
// pulso del ABS: patadas rápidas (≈ 15 por segundo) del pedal hacia el pie, cada una con su fuerza; 0–1
function pulso(t, f = 15) {
  const x = t * f + 0.37, k = Math.floor(x), ph = x - k;
  return (0.62 + 0.38 * rnd(k * 1.7 + 3.1)) * sm(ph, 0.0, 0.16) * (1 - sm(ph, 0.22, 0.85));
}
// marco de la cara de la goma para un giro th del pedal
function marcoPad(th) {
  const d = PAD0.clone().sub(PV), c = Math.cos(th), s = Math.sin(th), a = ALFA0 + th;
  return { Pc: V(PV.x + d.x * c - d.y * s, PV.y + d.x * s + d.y * c, 0), n: V(-Math.sin(a), Math.cos(a), 0), tg: V(Math.cos(a), Math.sin(a), 0) };
}
// coloca el pedal (th) y la zapatilla: apoyada en la goma según thPie, separada «gap», girada alrededor del talón «levanta» (rad, + = la punta sube)
function poner({ th, thPie = th, gap = 0, levanta = 0, cab = 0, gui = 0, ala = 0 }) {
  Z.ped.G.rotation.z = th; Z.ped.G.updateMatrixWorld(true);
  const { Pc, n, tg } = marcoPad(thPie);
  const Mx = new THREE.Matrix4().makeTranslation(Pc.x + n.x * gap, Pc.y + n.y * gap, ZPIE)
    .multiply(new THREE.Matrix4().makeBasis(tg, n, V(0, 0, 1)))
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ala, gui, cab - PEND_BOLA, 'YXZ')))
    .multiply(new THREE.Matrix4().makeTranslation(-BOLA.x, -BOLA.y, -BOLA.z));
  if (levanta) { const H = V(0.03, 0.002, 0).applyMatrix4(Mx);
    Mx.premultiply(new THREE.Matrix4().makeTranslation(-H.x, -H.y, -H.z)).premultiply(new THREE.Matrix4().makeRotationZ(levanta)).premultiply(new THREE.Matrix4().makeTranslation(H.x, H.y, H.z)); }
  // el talón no atraviesa la alfombrilla: si bajaría de ella, el pie rueda sobre la goma del pedal (gira alrededor de la bola) y se apoya
  const B = BOLA.clone().applyMatrix4(Mx);
  for (let it = 0; it < 3; it++) {
    let pen = 0, lo = null;
    for (const p of TALON) { const q = p.clone().applyMatrix4(Mx), d = Z.int.suelo(q.x) + 0.0008 - q.y; if (d > pen) { pen = d; lo = q; } }
    if (!lo) break;
    const ang = -pen / Math.hypot(lo.x - B.x, lo.y - B.y);
    Mx.premultiply(new THREE.Matrix4().makeTranslation(-B.x, -B.y, -B.z)).premultiply(new THREE.Matrix4().makeRotationZ(ang)).premultiply(new THREE.Matrix4().makeTranslation(B.x, B.y, B.z));
  }
  Z.zap.G.matrix.copy(Mx); Z.zap.G.matrixWorldNeedsUpdate = true;
  // mancha de sombra bajo el talón (más ancha y más clara cuanto más alto está)
  let lo = V(0, 9, 0); for (const p of TALON) { const q = p.clone().applyMatrix4(Mx); if (q.y - Z.int.suelo(q.x) < lo.y - Z.int.suelo(lo.x)) lo = q; }
  const ys = Z.int.suelo(lo.x), hgt = Math.max(0, lo.y - ys);
  Z.mancha.position.set(lo.x + 0.02, ys + 0.0016, lo.z); Z.mancha.scale.set(0.11 + hgt * 1.2, 1, 0.085 + hgt * 1.0);
  Z.mancha.material.opacity = 0.55 * (1 - sm(hgt, 0.0, 0.09));
  return Mx;
}

// ------------------------------------------------------------------ cámara
function camara(S, p, m, fov) { S.cam.position.copy(p); S.cam.up.set(0, 1, 0); S.cam.lookAt(m); if (S.cam.fov !== fov) { S.cam.fov = fov; S.cam.updateProjectionMatrix(); } }
const orbita = (c, r, az, el) => V(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az));
// exposición 2,2: con 1,0 la media del cuadro era 14–19 de 255 (la calle va por 40): en el móvil se veía casi negro
const ENT = { entorno: 'noche', entornoOpc: { int: 0.10, rot: 2.2, fondo: 0x000000 }, exposicion: 2.2 };
// laboratorio: o.luz = { env, ki, kp, kt, ka, ci, cp, ct, wi } cambia las luces para probar
function ent(o) {
  const L = o.luz; if (!L) return ENT;
  const l = Z.luz, set = (v, a) => a && v.set(a[0], a[1], a[2]);
  set(l.ventana.position, L.kp); set(l.ventana.target.position, L.kt); if (L.ki !== undefined) l.ventana.intensity = L.ki; if (L.ka) l.ventana.angle = L.ka;
  set(l.contra.position, L.cp); set(l.contra.target.position, L.ct); if (L.ci !== undefined) l.contra.intensity = L.ci; if (L.ri !== undefined) l.relleno.intensity = L.ri;
  l.G.updateMatrixWorld(true);
  return { ...ENT, entornoOpc: { ...ENT.entornoOpc, ...(L.env !== undefined ? { int: L.env } : {}), ...(L.rot !== undefined ? { rot: L.rot } : {}) } };
}
function visibles({ puerta = false } = {}) {
  Z.vin.visible = true;
  Z.int.G.visible = true; Z.int.puerta.visible = puerta; Z.ped.G.visible = true; Z.acel.visible = true; Z.luz.G.visible = true; Z.mancha.visible = true;
}

// punto del mundo que se ve en (nx, ny) de la pantalla (−1…1) a la misma profundidad que «ref», y el ancho de la pantalla (m) a esa profundidad
function enPantalla(S, nx, ny, ref) {
  S.cam.updateMatrixWorld();
  const e = S.cam.matrixWorld.elements, Rr = V(e[0], e[1], e[2]), Uu = V(e[4], e[5], e[6]), F = V(-e[8], -e[9], -e[10]);
  const dz = ref.clone().sub(S.cam.position).dot(F), ty = Math.tan(THREE.MathUtils.degToRad(S.cam.fov / 2)) * dz, tx = ty * S.cam.aspect;
  return { p: S.cam.position.clone().addScaledVector(F, dz).addScaledVector(Rr, nx * tx).addScaledVector(Uu, ny * ty), ancho: 2 * tx };
}

export function plano(S, nombre, tl, o = {}) {
  const r = plano0(S, nombre, tl, o);
  if (o.oculta) for (const k of o.oculta) { if (k === 'sombra') Z.luz.ventana.castShadow = false; else if (Z[k]) (Z[k].isObject3D ? Z[k] : Z[k].G).visible = false; }   // laboratorio: medir lo que cuesta cada parte
  return r;
}
function plano0(S, nombre, tl, o) {
  // desenfoque de movimiento (main.js: mb = subfotogramas): solo en la patada (≈ 11 fotogramas). Para los golpes del ABS se puede
  // encender con o.mb (p. ej. 3), pero multiplica el tiempo de render y apenas se nota con golpes de 4 mm
  const m = o.m || {}, dur = o.dur || 3, MB = o.mb ?? 0;
  if (nombre === 'vibra') {
    // «el pedal (0,09) vibra… (0,57)»: la zapatilla pisando el freno; en «vibra» el pedal empieza a dar golpes contra la suela
    visibles();
    const mp = m.pedal ?? 0.09, mv = m.vibra ?? 0.57;
    const env = sm(tl, mv - 0.03, mv + 0.04), p = pulso(tl) * env;
    poner({ th: TH_PISADO + 0.006 * (1 - eo(cl(tl / 0.4))) - AMP * p, cab: -0.004 * p });
    const c = V(0.235, 0.150, 0.0), u = tl / dur;
    camara(S, orbita(c, lerp(0.82, 0.78, eio(u)), Math.PI - 0.18 - 0.03 * u, 0.05), c, 36);
    // «• PEDAL DE FRENO» arriba, con su línea fina hasta el brazo del pedal
    ponerVineta(S);
    const ancla = Z.ped.brazo(0.35).applyMatrix4(Z.ped.G.matrixWorld), nx = -0.40;   // el texto, quieto en la pantalla; la línea sigue al brazo
    const L = enPantalla(S, nx, 0.62, ancla), D = enPantalla(S, nx, 0.575, ancla);
    return { ...ent(o), mb: env > 0.01 ? MB : 0, rotulos: [{ txt: 'PEDAL DE FRENO', punto: true, pos: L.p, w: 0.50 * L.ancho, op: sm(tl, mp - 0.02, mp + 0.2), linea: ancla, lineaDesde: D.p }] };
  }
  if (nombre === 'duda') {
    // «¿Y qué tienes que hacer tú (0,97) cuando vibra (1,45)? Al final te lo digo (2,05)»: el pedal sigue golpeando; el pie se levanta
    // un poco (lo que hace casi todo el mundo) y se queda dudando encima
    visibles();
    const mt = m.tu ?? 0.97, mvb = m.vibra ?? 1.45, mf = m.final ?? 2.05;
    const lev = eio(sm(tl, mt - 0.22, mvb + 0.02)), duda = Math.sin((tl - mf + 0.1) * Math.PI * 2 * 0.7) * sm(tl, mf - 0.2, mf + 0.4);
    const p = pulso(tl), thBase = TH_PISADO - 0.03 * lev;
    poner({ th: thBase - AMP * p, thPie: thBase - AMP * p * (1 - sm(lev, 0, 0.25)), levanta: 0.115 * lev + 0.018 * duda * lev, gui: 0.025 * duda * lev });
    const c = V(0.225, 0.155, 0.0), u = tl / dur;
    camara(S, orbita(c, lerp(0.94, 0.90, eio(u)), Math.PI + 0.22, 0.08), c, 34); ponerVineta(S);
    return { ...ent(o), mb: MB };
  }
  if (nombre === 'patada') {
    // «hacia tu pie (0,57)»: primer plano de la goma contra la suela; en «pie» el pedal da una patada hacia arriba y sigue temblando
    visibles();
    const mpie = m.pie ?? 0.57, k = tl - mpie;
    const golpe = k < 0 ? 0 : k < 0.035 ? Math.sin(k / 0.035 * Math.PI / 2) : Math.exp(-(k - 0.035) / 0.10);
    const vib = pulso(tl) * (0.5 + 0.5 * sm(tl, mpie, mpie + 0.05));
    poner({ th: TH_PISADO - 0.030 * golpe - AMP * vib, levanta: k < 0 ? 0 : 0.010 * Math.sin(cl(k / 0.25) * Math.PI) * Math.exp(-k / 0.35), cab: -0.004 * vib });
    const c = V(0.266, 0.150, 0.0), u = tl / dur;
    camara(S, orbita(c, lerp(0.44, 0.42, eio(u)), Math.PI - 0.30, 0.10), c, 30); ponerVineta(S);
    return { ...ent(o), mb: o.mb ?? (k > -0.01 && k < 0.17 ? 3 : 0) };
  }
  if (nombre === 'afondo') {
    // «Así que, cuando vibre (1,11): pisa (1,80) a fondo (2,29), no sueltes… (3,05)»: el pie empuja el pedal hasta el fondo y se queda
    // ahí, firme, aunque el pedal siga temblando; la cámara se acerca una vez
    visibles();
    const mvi = m.vibre ?? 1.11, mpi = m.pisa ?? 1.80, mfo = m.fondo ?? 2.29;
    const baja = eo(sm(tl, mpi - 0.05, mfo - 0.10)), thBase = lerp(TH_PISADO - 0.010, TH_FONDO, baja);
    const env = sm(tl, mvi - 0.03, mvi + 0.04), p = pulso(tl) * env * (1 - 0.25 * baja);
    poner({ th: thBase - AMP * p, cab: -0.004 * p });
    const c = V(0.255, 0.150, 0.0), emp = eo(sm(tl, mpi - 0.05, mpi + 1.1));
    camara(S, orbita(c, lerp(0.95, 0.64, emp), Math.PI - lerp(0.32, 0.26, emp), lerp(-0.04, -0.01, emp)), c, 33); ponerVineta(S);
    return { ...ent(o), mb: env > 0.01 ? MB : 0 };
  }
  if (nombre === 'zapatilla') {
    // laboratorio: la zapatilla sola, plana, con luz de estudio (o.az, o.el, o.dist)
    Z.int.G.visible = false; Z.ped.G.visible = false; Z.acel.visible = false; Z.luz.G.visible = false; Z.mancha.visible = false; Z.vin.visible = false;
    Z.zap.G.matrix.identity(); Z.zap.G.matrixWorldNeedsUpdate = true;
    const c = V(0.15, 0.05, 0), vs = o.vistas || [[o.az ?? 0.9, o.el ?? 0.3, o.dist ?? 0.9]], v = vs[Math.min(vs.length - 1, Math.floor(tl + 1e-6))];
    camara(S, orbita(v[3] ? V(v[3], v[4], v[5]) : c, v[2], v[0], v[1]), v[3] ? V(v[3], v[4], v[5]) : c, v[6] || 30);
    return { entorno: 'softbox', entornoOpc: { int: 0.9, rot: o.rot ?? Math.PI } };
  }
  // vista general (laboratorio)
  visibles({ puerta: o.puerta });
  const Mx = poner({ th: o.th ?? TH_PISADO, levanta: o.lev || 0 });
  if (o.debug) { const f = v => v.toArray().map(x => +x.toFixed(3)).join(','); console.error('ERROR dbg talon ' + f(V(0, 0.0075, 0).applyMatrix4(Mx)) + ' bola ' + f(BOLA.clone().applyMatrix4(Mx)) + ' punta ' + f(V(LZ, 0.01, 0).applyMatrix4(Mx)) + ' tobillo ' + f(V(0.07, 0.09, 0).applyMatrix4(Mx)) + ' pad ' + f(marcoPad(o.th ?? TH_PISADO).Pc)); }
  const vs = o.vistas || [[o.az ?? -2.0, o.el ?? 0.1, o.dist ?? 0.9]], v = vs[Math.min(vs.length - 1, Math.floor(tl + 1e-6))], c = v[3] !== undefined ? V(v[3], v[4], v[5]) : V(0.23, 0.18, 0.0);
  camara(S, orbita(c, v[2], v[0], v[1]), c, v[6] || 34); ponerVineta(S);
  return { ...ent(o), entornoOpc: { ...ENT.entornoOpc, ...(o.ent || {}) } };
}
