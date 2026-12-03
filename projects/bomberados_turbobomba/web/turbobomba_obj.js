// TURBOBOMBA (bomba hidráulica sumergible de bomberos), para planos realistas y en corte. three.js r170.
// No tiene motor: el agua limpia de la autobomba (boca 1, entrada tangencial) gira la TURBINA del cuerpo de arriba y vuelve
// al camión por la boca 2 (salida axial, codo); un EJE une la turbina con el RODETE de la bomba de abajo, que aspira el agua
// sucia por la rejilla del fondo (boca 3, entrada axial, sin racor) y la saca por la boca 4 (salida tangencial).
// Racores Barcelona de 70 mm (UNE 23400-3) en 1, 2 y 4; dos orejetas de izado (enganches) con asa abatible de inoxidable,
// detrás del codo (z = −0,05: el corte no la toca); tapón con anilla para drenar el cuerpo de arriba; placa de características.
//
//   import { makeTurbobomba } from '.../turbobomba_obj.js';
//   const T = makeTurbobomba(R, { color: 0xc8352a });  scene.add(T.G);
//   renderer.localClippingEnabled = true;                    // imprescindible para el corte
//   T.set(t, { turbina: 1.5, corte: 0, resaltar: null });    // cada fotograma, DESPUÉS de colocar/girar T.G
// Unidades: METROS. Marco local: de pie, base en y = 0, alto 0,412 m (asa), cuerpo Ø 0,28 m; 0,46 m de racor a racor (X).
// Boca 1 hacia −X (arriba, detrás: z = −0,106), boca 2 hacia +X (arriba, codo), boca 4 hacia +Z (abajo), rejilla abajo.
// set(t, o): o.turbina = vueltas/s (el rodete gira con la turbina; 1–2,5 se lee bien a 60 fps); o.vueltas = giro absoluto
//   en vueltas (mejor en renders por trozos: ∫turbina·dt); o.corte 0–1 (el plano barre desde delante hasta el eje y quita la
//   mitad +Z de la carcasa, con caras de corte de aluminio; turbina, eje y rodete quedan enteros); o.resaltar = null |
//   'turbina' | 'eje' | 'bomba' | 1 | 2 | 3 | 4 (tinte suave del material, sin brillo: turbina azul, rodete naranja, el resto
//   ámbar); o.resaltarK 0–1 (para fundidos); o.tinte (otro color). opts: { color, desgaste 0–1 (suciedad y desconchones),
//   corteNormal (Vector3 local; por defecto +Z: se quita la mitad delantera) }.
// Anclas (Vector3 locales): port1Local/port2Local/port4Local (cara de cada racor: ahí se acopla la manguera),
//   port1Dir/port2Dir/port4Dir, intakeLocal, turbineLocal, shaftLocal, impellerLocal, handleLocal.
// caminos.limpia / caminos.sucia: curvas (CatmullRomCurve3, locales) del agua, de fuera a fuera, para animar flechas o gotas.
// makeRacorBarcelona(mAlu, mGoma): racor suelto (cara en z = 0, cuerpo hacia −Z) para el extremo de las mangueras.
//   El de la manguera se pone en la misma cara (portNLocal), mirando a −portNDir y girado 90° sobre su eje (garras cruzadas).
// T.rotor (turbina + eje + rodete) gira en +θ (de +X hacia +Z, visto desde arriba: horario). T.materiales: todos los materiales.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ cotas (m)
const TW = 0.006;                                              // pared de fundición
const YP = 0.105, HP = 0.026, R0P = 0.076, AP0 = 0.016, AP1 = 0.030;   // BOMBA: plano medio, ranura, radio de ranura, canal inicio→fin
const YT = 0.215, HT = 0.022, R0T = 0.082, AT0 = 0.028, AT1 = 0.012;   // TURBINA: canal grande (entrada) → pequeño
const XC = 0.229;                                              // del eje a la cara de los racores
const Y2 = 0.289;                                              // altura de la boca 2 (codo)
const Z1 = -(R0T + 0.85 * AT0);                                // boca 1: tangente al caracol, detrás
const X4 = R0P + 0.85 * AP1;                                   // boca 4: tangente a la voluta, a la derecha
const ZA = -0.05;                                              // plano del asa (detrás del codo)

// ------------------------------------------------------------------ perfiles 2D: [x, y, radio de esquina, material de la arista que sale]
function area(L) { let a = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
function orientar(L, ccw = true) {
  if ((area(L) > 0) === ccw) return L;
  const n = L.length; return L.map((_, i) => { const p = L[n - 1 - i]; return [p[0], p[1], p[2], L[(2 * n - 2 - i) % n][3]]; });
}
// esquinas redondeadas con un arco tangente (así las aristas tienen brillo, como en una pieza real); borde = 1 en las convexas
// (ahí se desconcha la pintura) y −1 en las cóncavas (oclusión: el rincón se oscurece un poco)
function redondear(L, ccw = true, nA = 3) {
  const n = L.length, out = [];
  for (let i = 0; i < n; i++) {
    const [x, y, r, m] = L[i], A = L[(i + n - 1) % n], C = L[(i + 1) % n];
    if (!r) { out.push([x, y, m, 0]); continue; }
    let ax = x - A[0], ay = y - A[1]; const l1 = Math.hypot(ax, ay); ax /= l1; ay /= l1;
    let bx = C[0] - x, by = C[1] - y; const l2 = Math.hypot(bx, by); bx /= l2; by /= l2;
    const cr = ax * by - ay * bx, ang = Math.acos(cl(ax * bx + ay * by, -1, 1));
    if (ang < 0.01) { out.push([x, y, m, 0]); continue; }
    const tg = Math.tan(ang / 2), td = Math.min(r * tg, l1 * 0.49, l2 * 0.49), rr = td / tg, s = cr > 0 ? 1 : -1;
    const px = x - ax * td, py = y - ay * td, cx = px - ay * rr * s, cy = py + ax * rr * s, a0 = Math.atan2(py - cy, px - cx);
    const conv = (cr > 0) === ccw ? 1 : -1;
    for (let k = 0; k <= nA; k++) { const a = a0 + s * ang * k / nA; out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, k < nA / 2 ? A[3] : m, conv]); }
  }
  return out;
}
const lazo = (L, ccw = true) => redondear(orientar(L, ccw), ccw);
const circulo = (r, n, m, ccw = true) => Array.from({ length: n }, (_, i) => { const a = (ccw ? 1 : -1) * TAU * i / n; return [Math.cos(a) * r, Math.sin(a) * r, m, 0]; });

// ------------------------------------------------------------------ BARRIDO: lazos 2D a lo largo de estaciones (o, u, v)
// w = u × v apunta hacia delante. Lazo 0 exterior (CCW), los demás agujeros (CW): caras hacia fuera del sólido.
// Todo sólido sale CERRADO (tapas): así el corte (caras traseras) se ve macizo. Grupos por material.
function barrido(est, lazos, o = {}) {
  const cerrado = !!o.cerrado, P = [], UV = [], BO = [], gr = new Map(), gem = [];
  const tri = (m, a, b, c) => { if (!gr.has(m)) gr.set(m, []); gr.get(m).push(a, b, c); };
  const K = est.length, KK = cerrado ? K + 1 : K, Ls = est.map((_, k) => lazos(k)), nl = Ls[0].length;
  for (let l = 0; l < nl; l++) {
    const n = Ls[0][l].length, base = P.length / 3, id = (k, j) => base + k * (n + 1) + j;
    let sAc = 0;
    for (let k = 0; k < KK; k++) {
      const e = est[k % K], L = Ls[k % K][l];
      if (k > 0 && e.ang === undefined) sAc += e.o.distanceTo(est[k - 1].o);
      let vAc = 0;
      for (let j = 0; j <= n; j++) {
        const p = L[j % n];
        if (j) vAc += Math.hypot(p[0] - L[j - 1][0], p[1] - L[j - 1][1]);
        P.push(e.o.x + e.u.x * p[0] + e.v.x * p[1], e.o.y + e.u.y * p[0] + e.v.y * p[1], e.o.z + e.u.z * p[0] + e.v.z * p[1]);
        UV.push(e.ang !== undefined ? (e.ang + (k === K ? TAU : 0)) * p[0] : sAc, vAc); BO.push(p[3] || 0);
        if (j === n) gem.push([id(k, n), id(k, 0)]);
        if (k === K) gem.push([id(K, j), id(0, j)]);
      }
    }
    for (let k = 0; k < KK - 1; k++) for (let j = 0; j < n; j++) {
      const a = id(k, j), b = id(k + 1, j), c = id(k + 1, j + 1), d = id(k, j + 1), m = Ls[k % K][l][j][2];
      tri(m, a, d, b); tri(m, d, c, b);
    }
  }
  const tapa = (k, m, sg) => {
    const e = est[k], L = Ls[k], cont = L[0].map(p => new THREE.Vector2(p[0], p[1])), hol = L.slice(1).map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    const f = THREE.ShapeUtils.triangulateShape(cont, hol), all = [...cont, ...hol.flat()], b0 = P.length / 3;
    for (const q of all) { P.push(e.o.x + e.u.x * q.x + e.v.x * q.y, e.o.y + e.u.y * q.x + e.v.y * q.y, e.o.z + e.u.z * q.x + e.v.z * q.y); UV.push(q.x, q.y); BO.push(0); }
    for (const [a, b, c] of f) {
      const ar = (all[b].x - all[a].x) * (all[c].y - all[a].y) - (all[b].y - all[a].y) * (all[c].x - all[a].x);
      if ((ar > 0) === (sg > 0)) tri(m, b0 + a, b0 + b, b0 + c); else tri(m, b0 + a, b0 + c, b0 + b);
    }
  };
  if (!cerrado && o.tapaIni !== undefined) tapa(0, o.tapaIni, -1);
  if (!cerrado && o.tapaFin !== undefined) tapa(K - 1, o.tapaFin, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aBorde', new THREE.Float32BufferAttribute(BO, 1));
  const I = []; for (const [m, arr] of [...gr.entries()].sort((a, b) => a[0] - b[0])) { g.addGroup(I.length, arr.length, m); for (const x of arr) I.push(x); }
  g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let it = 0; it < 2; it++) for (const [a, b] of gem) {
    const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1;
    N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}
// torno alrededor de Y (perfil en (r, y)); a0–a1 para trozos (con tapas); f(k) para perfiles que cambian
function torno(L, seg = 64, o = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, cerr = a1 - a0 > TAU - 1e-6, K = cerr ? seg : seg + 1, est = [];
  for (let k = 0; k < K; k++) { const a = a0 + (a1 - a0) * k / seg; est.push({ o: V(0, 0, 0), u: V(Math.cos(a), 0, Math.sin(a)), v: V(0, 1, 0), ang: a }); }
  const Ls = L && (Array.isArray(L[0][0]) ? L : [L]);
  return barrido(est, o.f ? k => o.f(k / seg) : () => Ls, { cerrado: cerr, tapaIni: o.tapa ?? 0, tapaFin: o.tapa ?? 0 });
}
// tubo por una polilínea densa (perfil: lazos en (x, y) del plano normal; «arriba» fija el giro del perfil)
function tubo(pts, perfil, arriba = V(0, 1, 0), o = {}) {
  const est = pts.map((p, k) => {
    const T = pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)]).normalize();
    const v = arriba.clone().addScaledVector(T, -arriba.dot(T)).normalize();
    return { o: p, u: new THREE.Vector3().crossVectors(v, T), v };
  });
  return barrido(est, () => perfil, { tapaIni: o.tapa ?? 0, tapaFin: o.tapa ?? 0 });
}
const recta = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n));

// ------------------------------------------------------------------ caracol / voluta: sección en C
// Pared del canal (radio a) abierto hacia el eje por la ranura (alto h) donde gira el rodete. (ρ, v) absolutos.
// Material 0 = pintura (fuera), 1 = fundición en bruto (dentro).
// Sección de fundición: cuadrada redondeada (superelipse, más ancha que alta); circular (s = 1) donde empalma con la boca.
function seccion(a, h, s) { return { p: 3.2 - 1.2 * s, ar: a * (1.08 - 0.08 * s), av: Math.max(a * (0.8 + 0.2 * s), h / 2 + 0.002) }; }
function perfilC(a, r0, h, s = 0, nA = 20) {
  const h2 = h / 2, t = TW, { p, ar, av } = seccion(a, h, s), rc = r0 + 0.85 * ar, rl = r0 - 0.006;
  const se = (g, A, B) => { const c = Math.cos(g), n = Math.sin(g); return [rc + A * Math.sign(c) * Math.abs(c) ** (2 / p), B * Math.sign(n) * Math.abs(n) ** (2 / p)]; };
  const go = Math.asin(Math.min(0.995, ((h2 + t) / (av + t)) ** (p / 2))), gi = Math.asin(Math.min(0.995, (h2 / av) ** (p / 2)));
  const L = [[rl, h2 + t, 0, 0]];
  for (let i = 0; i <= nA; i++) { const q = se(Math.PI - go - (TAU - 2 * go) * i / nA, ar + t, av + t); L.push([q[0], q[1], i === 0 || i === nA ? 0.004 : 0, 0]); }
  L.push([rl, -h2 - t, 0, 1], [rl, -h2, 0, 1]);
  for (let i = 0; i <= nA; i++) { const q = se(-Math.PI + gi + (TAU - 2 * gi) * i / nA, ar, av); L.push([q[0], q[1], i === 0 || i === nA ? 0.0025 : 0, 1]); }
  L.push([rl, h2, 0, 0]);
  return lazo(L);
}
// espiral de θ0 a θ0 + 2π (sentido +θ: de +X hacia +Z), canal de aIni a aFin
// redondo(f): 1 donde la sección es circular (empalme con la boca)
function voluta(y0, r0, h, aIni, aFin, th0, n, redondo) {
  const est = [];
  for (let k = 0; k <= n; k++) { const th = th0 + TAU * k / n; est.push({ o: V(0, y0, 0), u: V(Math.cos(th), 0, Math.sin(th)), v: V(0, 1, 0), ang: th, f: k / n }); }
  return barrido(est, k => [perfilC(aIni + (aFin - aIni) * est[k].f, r0, h, redondo(est[k].f))], { tapaIni: 0, tapaFin: 0 });
}
const RED_B = f => sst(0.86, 1, f), RED_T = f => sst(0.14, 0, f);
const canal = (aIni, aFin, r0, h, th0, th, red) => { const f = cl((th - th0) / TAU), a = aIni + (aFin - aIni) * f, S = seccion(a, h, red(f)); return { a, rc: r0 + 0.85 * S.ar, av: S.av }; };

// álabe (vista en planta, x–z): línea media de r1 a r2 con ángulo f(t); grosor e (más fino en los extremos)
function alabe(r1, r2, f, e, yBot, yTop, n = 12) {
  const pt = t => { const r = r1 + (r2 - r1) * t, a = f(t); return [Math.cos(a) * r, Math.sin(a) * r]; };
  const A = [], B = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = pt(t), p1 = pt(Math.max(0, t - 0.02)), p2 = pt(Math.min(1, t + 0.02));
    let dx = p2[0] - p1[0], dy = p2[1] - p1[1]; const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    const w = e * (0.35 + 0.65 * Math.sin(Math.PI * t)) / 2;
    A.push(new THREE.Vector2(p[0] - dy * w, p[1] + dx * w)); B.push(new THREE.Vector2(p[0] + dy * w, p[1] - dx * w));
  }
  const bt = 0.0005, g = new THREE.ExtrudeGeometry(new THREE.Shape([...A, ...B.reverse()]), { depth: yTop - yBot - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: 0.0004, bevelSegments: 1 });
  g.rotateX(Math.PI / 2); g.translate(0, yTop - bt, 0);
  return g;
}

// ------------------------------------------------------------------ texturas (lienzo, se repiten): grano, rugosidad, manchas
let _tex = null;
function texRuido() {
  if (_tex) return _tex;
  const N = 512;
  const capa = (g0, oct, sem) => {
    const out = new Float32Array(N * N); let amp = 1;
    for (let o = 0; o < oct; o++, amp *= 0.5) {
      const g = g0 << o, L = new Float32Array(g * g); for (let i = 0; i < g * g; i++) L[i] = hash(i * 1.37 + sem * 91.7 + o * 13.1);
      for (let y = 0; y < N; y++) {
        const fy = y / N * g, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y0 = iy % g, y1 = (iy + 1) % g;
        for (let x = 0; x < N; x++) {
          const fx = x / N * g, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x0 = ix % g, x1 = (ix + 1) % g;
          const a = L[y0 * g + x0], b = L[y0 * g + x1], c = L[y1 * g + x0], d = L[y1 * g + x1];
          out[y * N + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
        }
      }
    }
    let mn = 1e9, mx = -1e9; for (const v of out) { if (v < mn) mn = v; if (v > mx) mx = v; }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) / (mx - mn);
    return out;
  };
  const fino = capa(128, 2, 1), medio = capa(6, 4, 2), manchas = capa(10, 5, 3);
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), im = x.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    im.data[i * 4] = fino[i] * 255; im.data[i * 4 + 1] = (0.66 + 0.34 * medio[i]) * 255; im.data[i * 4 + 2] = manchas[i] * 255; im.data[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  _tex = new THREE.CanvasTexture(c); _tex.wrapS = _tex.wrapT = THREE.RepeatWrapping; _tex.anisotropy = 4;
  return _tex;
}
function texPlaca() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d');
  x.fillStyle = '#c3c6c8'; x.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 320; i += 2) { x.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + hash(i * 3) * 0.05})`; x.fillRect(0, i, 512, 2); }
  x.strokeStyle = '#222'; x.lineWidth = 7; x.strokeRect(22, 22, 468, 276);
  x.fillStyle = '#1b1c1e'; x.textAlign = 'center'; x.font = 'bold 52px sans-serif'; x.fillText('TURBOBOMBA', 256, 88);
  x.font = 'bold 30px sans-serif'; x.fillText('SUMERGIBLE  ·  TBS-70', 256, 132);
  x.fillRect(44, 150, 424, 4); x.textAlign = 'left'; x.font = '29px sans-serif';
  x.fillText('Q máx.  1500 l/min', 50, 196); x.fillText('P trabajo  2–10 bar', 50, 236); x.fillText('Racores  70 mm', 50, 276);
  x.textAlign = 'right'; x.fillText('Nº 2318', 462, 276);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ------------------------------------------------------------------ RACOR BARCELONA 70 (UNE 23400-3)
// Cuerpo de aluminio torneado, junta de goma en la cara, DOS GARRAS (ganchos) y dos rampas entre ellas (acople de 1/4 de
// vuelta: las garras del otro racor montan en las rampas) y dos tetones para la llave. Cara en z = 0, cuerpo hacia −Z.
export function makeRacorBarcelona(mAlu, mGoma) {
  const G = new THREE.Group(), I = new THREE.Group(); I.rotation.x = Math.PI / 2; G.add(I);   // dentro: eje Y → fuera: eje Z
  const add = (geo, m) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; I.add(k); return k; };
  add(torno(lazo([[0.0315, -0.064, 0, 0], [0.0392, -0.064, 0.0008, 0], [0.0392, -0.047, 0.0008, 0], [0.0466, -0.0455, 0.0015, 0],
    [0.0466, -0.036, 0.0005, 0], [0.0451, -0.0352, 0.0004, 0], [0.0451, -0.0318, 0.0004, 0], [0.0466, -0.031, 0.0005, 0],
    [0.0466, -0.004, 0.0025, 0], [0.0448, 0, 0.0012, 0], [0.0419, 0, 0.0004, 0], [0.0419, -0.0045, 0.0004, 0],
    [0.0327, -0.0045, 0.0004, 0], [0.0327, 0, 0.0004, 0], [0.0315, 0, 0.0004, 0]]), 48), mAlu);
  add(torno(lazo([[0.0329, -0.0043, 0.0005, 0], [0.0417, -0.0043, 0.0005, 0], [0.0417, 0.0014, 0.0012, 0], [0.0329, 0.0014, 0.0012, 0]]), 40), mGoma);
  const garra = H => lazo([[0.0394, -0.003, 0, 0], [0.0466, -0.003, 0, 0], [0.0466, H - 0.0012, 0.0018, 0], [0.0452, H, 0.0012, 0],
    [0.0352, H, 0.0008, 0], [0.0352, H - 0.0045, 0.0008, 0], [0.0394, H - 0.0058, 0.0008, 0]]);
  for (const c of [0, Math.PI]) {
    add(torno(null, 16, { a0: c - 0.56, a1: c + 0.56, f: t => [garra(0.0178 - 0.0045 * sst(0.72, 1, t) - 0.002 * sst(0.2, 0, t))] }), mAlu);
    const r = c + Math.PI / 2;
    add(torno(null, 10, { a0: r - 0.44, a1: r + 0.44, f: t => [lazo([[0.0402, -0.003, 0, 0], [0.0466, -0.003, 0, 0], [0.0466, 0.0018 + 0.0045 * t, 0.001, 0], [0.0402, 0.0018 + 0.0045 * t, 0.001, 0]])] }), mAlu);
    const tt = new THREE.CylinderGeometry(0.0042, 0.0049, 0.009, 16); tt.rotateZ(-Math.PI / 2); tt.rotateY(-r); tt.translate(Math.cos(r) * 0.0505, -0.021, Math.sin(r) * 0.0505);
    add(tt, mAlu);
  }
  return G;
}

// ------------------------------------------------------------------ TURBOBOMBA
export function makeTurbobomba(R, opts = {}) {
  const G = new THREE.Group(); G.name = 'turbobomba';
  const rotor = new THREE.Group(); rotor.name = 'rotor'; G.add(rotor);
  const nC = (opts.corteNormal || V(0, 0, 1)).clone().normalize();
  const planoW = new THREE.Plane(V(0, 0, -1), 10), capN = { value: V(0, 0, 1) }, uDesg = { value: opts.desgaste ?? 0.5 };
  const ruido = texRuido(), rep = r => { const t = ruido.clone(); t.repeat.set(r, r); t.needsUpdate = true; return t; };

  // ---------------- materiales. «corta»: el plano de corte y, en las caras traseras (lo que se ve del corte), una cara
  // plana de metal con la normal del plano (sin sombras propias, que serían de la cara de atrás).
  const CAP_AL = { color: 0xdcdedf, rough: 0.55, metal: 0.15 };
  const corta = (m, cap = CAP_AL, pint = false) => {
    m.side = THREE.DoubleSide; m.clippingPlanes = [planoW]; m.clipShadows = true;
    const u = { uCapCol: { value: new THREE.Color(cap.color) }, uCapR: { value: cap.rough }, uCapM: { value: cap.metal }, uCapN: capN, uDesg };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCapCol, uCapN; uniform float uCapR, uCapM, uDesg; varying float vBorde;');
      if (pint) {   // pintura: suciedad en manchas y desconchones en las aristas (aluminio debajo)
        f = f.replace('#include <color_fragment>', `#include <color_fragment>
          vec4 tz = texture2D( roughnessMap, vRoughnessMapUv * 0.29 + 0.17 );
          float sucio = smoothstep( 0.45, 0.85, tz.b ) * uDesg;
          diffuseColor.rgb *= 1.0 - 0.36 * sucio;
          vec4 tf = texture2D( roughnessMap, vRoughnessMapUv * 2.3 + 0.41 );
          float desg = smoothstep( 0.78, 0.84, tf.b * 0.62 + max( vBorde, 0.0 ) * 0.5 * uDesg + 0.1 * uDesg );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.56, 0.57, 0.58 ), desg );`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor + 0.25 * sucio, 0.45, desg );')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix( metalnessFactor, 0.8, desg );')
          .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= ( 1.0 - desg ) * ( 1.0 - 0.6 * sucio );\n#endif');
      }
      s.fragmentShader = f
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.34 * clamp( -vBorde, 0.0, 1.0 );')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if ( !gl_FrontFacing ) { normal = normalize( ( viewMatrix * vec4( uCapN, 0.0 ) ).xyz ); diffuseColor.rgb = uCapCol; roughnessFactor = uCapR; metalnessFactor = uCapM; }`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nif ( !gl_FrontFacing ) material.clearcoat = 0.0;\n#endif')
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('directLight.visible && receiveShadow', 'directLight.visible && receiveShadow && gl_FrontFacing'));
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBorde; varying float vBorde;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBorde = aBorde;');
    };
    m.customProgramCacheKey = () => 'tbCorte' + (pint ? 'P' : '');
    return m;
  };
  const color = new THREE.Color(opts.color ?? 0xc8352a);
  const pintura = () => corta(new THREE.MeshPhysicalMaterial({ color, roughness: 0.56, metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.38, roughnessMap: rep(5), bumpMap: rep(7), bumpScale: 0.12 }), CAP_AL, true);
  const mPint = pintura(), mP1 = pintura(), mP2 = pintura(), mP4 = pintura();
  const mInt = corta(new THREE.MeshStandardMaterial({ color: 0xa9aaa6, roughness: 0.86, metalness: 0.3, roughnessMap: rep(6), bumpMap: rep(8), bumpScale: 0.35 }));
  const alu = () => corta(new THREE.MeshStandardMaterial({ color: 0xd3d6d9, roughness: 0.38, metalness: 1, roughnessMap: rep(9), bumpMap: rep(16), bumpScale: 0.06 }), { color: 0xd0d2d4, rough: 0.45, metal: 0.4 });
  const mA1 = alu(), mA2 = alu(), mA4 = alu();
  const CAP_GOMA = { color: 0x161616, rough: 0.8, metal: 0 }, CAP_ACERO = { color: 0x9a9fa5, rough: 0.35, metal: 0.55 };
  const mGoma = corta(new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8, metalness: 0, roughnessMap: rep(8) }), CAP_GOMA);
  const mInox = corta(new THREE.MeshStandardMaterial({ color: 0xc6cacd, roughness: 0.3, metalness: 1, roughnessMap: rep(10) }), CAP_ACERO);
  const mRej = corta(new THREE.MeshStandardMaterial({ color: 0xbfc3c6, roughness: 0.36, metalness: 1, roughnessMap: rep(10) }), CAP_ACERO);
  const mTorn = corta(new THREE.MeshStandardMaterial({ color: 0xaaaeb3, roughness: 0.4, metalness: 1 }), CAP_ACERO);
  const mRod = corta(new THREE.MeshStandardMaterial({ color: 0xb9bdc1, roughness: 0.22, metalness: 1 }), CAP_ACERO);
  const mPlaca = corta(new THREE.MeshStandardMaterial({ map: texPlaca(), roughness: 0.42, metalness: 0.65 }), CAP_AL);
  // rotor (no se corta: se ve entero girando dentro de la media carcasa)
  const mRodT = new THREE.MeshStandardMaterial({ color: 0xc9cdd1, roughness: 0.25, metalness: 1, roughnessMap: rep(12) });     // turbina: inoxidable
  const mRodB = new THREE.MeshStandardMaterial({ color: 0xb98a56, roughness: 0.32, metalness: 1, roughnessMap: rep(12) });     // rodete: bronce
  const mEje = new THREE.MeshStandardMaterial({ color: 0xd2d5d8, roughness: 0.16, metalness: 1 });
  const MPI = [mPint, mInt];

  const malla = (geo, m, padre = G) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; padre.add(k); return k; };
  const orientado = (geo, m, pos, dir, padre = G) => { const k = malla(geo, m, padre); k.position.copy(pos); k.quaternion.setFromUnitVectors(V(0, 1, 0), dir); return k; };

  // ---------------- 3 · REJILLA de aspiración: base, barrotes de inoxidable y aro; la brida de la bomba encima
  malla(torno(lazo([[0, 0, 0, 0], [0.104, 0, 0.003, 0], [0.107, 0.004, 0.0015, 0], [0.107, 0.012, 0.0015, 0], [0.03, 0.012, 0, 0], [0, 0.012, 0, 0]]), 64), mPint);
  const barras = [];
  for (let i = 0; i < 48; i++) {
    const a = TAU * (i + 0.5) / 48, b = new THREE.BoxGeometry(0.0065, 0.061, 0.0032);
    b.rotateY(-a); b.translate(Math.cos(a) * 0.1015, 0.0425, Math.sin(a) * 0.1015); barras.push(b);
  }
  malla(mergeGeometries(barras), mRej);
  malla(torno(lazo([[0.0972, 0.039, 0.0008, 0], [0.1058, 0.039, 0.0008, 0], [0.1058, 0.0445, 0.0008, 0], [0.0972, 0.0445, 0.0008, 0]]), 64), mRej);
  // brida/tapa inferior de la bomba (boca de aspiración, el «ojo», r = 33 mm)
  malla(torno(lazo([[0.033, 0.064, 0.001, 1], [0.039, 0.064, 0.001, 1], [0.039, 0.072, 0.002, 1], [0.106, 0.072, 0.0015, 0],
    [0.106, 0.086, 0.0015, 0], [R0P + 0.003, 0.086, 0, 0], [R0P + 0.003, YP - HP / 2, 0, 1], [0.033, YP - HP / 2, 0.0015, 1]]), 64), MPI);

  // ---------------- BOMBA (abajo): voluta en espiral; sale tangente por la boca 4 (+Z) en θ = 0
  malla(voluta(YP, R0P, HP, AP0, AP1, 0.12, 96, RED_B), MPI);
  // ---------------- pieza central: tapa de la bomba + columna de cojinetes + fondo de la turbina (una fundición)
  const yPt = YP + HP / 2 + TW, yTb = YT - HT / 2 - TW, yTf = YT - HT / 2;
  malla(torno(lazo([[0.0105, 0.1265, 0, 1], [0.019, 0.1265, 0.001, 1], [0.019, YP + HP / 2, 0.001, 1], [R0P + 0.003, YP + HP / 2, 0, 0],
    [R0P + 0.003, yPt, 0, 0], [0.058, yPt, 0.002, 0], [0.058, yPt + 0.007, 0.0015, 0], [0.036, yPt + 0.009, 0.006, 0],
    [0.034, yTb - 0.011, 0.006, 0], [0.058, yTb - 0.007, 0.0015, 0], [0.058, yTb, 0.002, 0], [R0T + 0.003, yTb, 0, 0],
    [R0T + 0.003, yTf, 0, 1], [0.03, yTf, 0.001, 1], [0.03, yTf - 0.003, 0.001, 1], [0.0105, yTf - 0.003, 0, 1],
    [0.0105, 0.181, 0, 1], [0.0195, 0.181, 0, 1], [0.0195, 0.172, 0, 1], [0.0105, 0.172, 0, 1],
    [0.0105, 0.145, 0, 1], [0.0195, 0.145, 0, 1], [0.0195, 0.136, 0, 1], [0.0105, 0.136, 0, 1]]), 64), MPI);
  // cojinetes (pista exterior, interior y bolas)
  for (const y0 of [0.136, 0.172]) {
    const y1 = y0 + 0.009;
    malla(mergeGeometries([torno(lazo([[0.0155, y0, 0.0006, 0], [0.0195, y0, 0.0006, 0], [0.0195, y1, 0.0006, 0], [0.0155, y1, 0.0006, 0]]), 28),
      torno(lazo([[0.009, y0, 0.0005, 0], [0.0125, y0, 0.0006, 0], [0.0125, y1, 0.0006, 0], [0.009, y1, 0.0005, 0]]), 28)]), mRod);
    const bolas = []; for (let i = 0; i < 10; i++) { const a = TAU * i / 10, s = new THREE.SphereGeometry(0.0021, 9, 6); s.translate(Math.cos(a) * 0.014, (y0 + y1) / 2, Math.sin(a) * 0.014); bolas.push(s); }
    malla(mergeGeometries(bolas), mRod);
  }
  // ---------------- TURBINA (arriba): caracol (entra tangente por la boca 1 en θ = 3π/2), distribuidor y tapa
  const thT = 1.5 * Math.PI - 0.12;
  malla(voluta(YT, R0T, HT, AT0, AT1, thT, 96, RED_T), MPI);
  const yTc = YT + HT / 2;
  malla(torno(lazo([[0.034, yTc, 0.001, 1], [R0T + 0.003, yTc, 0, 0], [R0T + 0.003, yTc + TW, 0, 0], [0.047, yTc + TW, 0.002, 0],
    [0.047, yTc + TW + 0.005, 0.0015, 0], [0.034, yTc + TW + 0.005, 0.001, 1]]), 64), MPI);
  const dist = []; for (let i = 0; i < 11; i++) { const p0 = TAU * i / 11; dist.push(alabe(0.065, 0.081, t => p0 + 0.45 * (1 - t), 0.0036, yTf, yTc, 8)); }
  malla(mergeGeometries(dist), mInt);
  // ---------------- tubos de las bocas (pared de 6 mm), refuerzos roscados y racores Barcelona
  const anillo = rIn => torno(lazo([[rIn, 0, 0, 1], [0.042, 0, 0.0015, 0], [0.042, 0.016, 0.0015, 1], [rIn, 0.016, 0, 1]]), 48);
  const tuboP = (ro, ri) => [circulo(ro, 44, 0), circulo(ri, 44, 1, false)];
  const boca = (face, dir, mP, mA, ri, giro) => {
    orientado(anillo(ri - 0.0002), [mP, mInt], face.clone().addScaledVector(dir, -0.062), dir);   // paso algo menor que tubo y racor: tapa sus bordes
    const rc = makeRacorBarcelona(mA, mGoma); rc.position.copy(face); rc.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
    rc.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), giro));
    rc.traverse(k => { if (k.isMesh) k.castShadow = k.receiveShadow = true; }); G.add(rc); return rc;
  };
  const port1Local = V(-XC, YT, Z1), port2Local = V(XC, Y2, 0), port4Local = V(X4, YP, XC);
  const port1Dir = V(-1, 0, 0), port2Dir = V(1, 0, 0), port4Dir = V(0, 0, 1);
  // 1: entrada de agua limpia, recta y tangente al caracol
  malla(tubo(recta(V(-0.0118, YT, Z1), V(-XC + 0.0605, YT, Z1), 8), tuboP(AT0 + TW, AT0), V(0, 1, 0), { tapa: 1 }), [mP1, mInt]);
  boca(port1Local, port1Dir, mP1, mA1, AT0, 0.6);
  // 2: retorno: sale axial por el ojo de la turbina y un codo la lleva a +X
  const codo = [V(0, 0.2345, 0), V(0, 0.2375, 0), V(0, 0.241, 0)];
  for (let i = 1; i <= 18; i++) { const a = Math.PI - (Math.PI / 2) * i / 18; codo.push(V(0.048 + Math.cos(a) * 0.048, 0.241 + Math.sin(a) * 0.048, 0)); }
  for (let i = 1; i <= 6; i++) codo.push(V(0.048 + (XC - 0.0605 - 0.048) * i / 6, Y2, 0));
  malla(tubo(codo, tuboP(0.037, 0.031), V(0, 0, 1), { tapa: 1 }), [mP2, mInt]);
  boca(port2Local, port2Dir, mP2, mA2, 0.031, 0.6);
  // 4: salida del agua achicada, tangente a la voluta
  malla(tubo(recta(V(X4, YP, 0.001), V(X4, YP, XC - 0.0605), 8), tuboP(AP1 + TW, AP1), V(0, 1, 0), { tapa: 1 }), [mP4, mInt]);
  boca(port4Local, port4Dir, mP4, mA4, AP1, 0.6);

  // ---------------- orejetas de izado (los dos enganches) y asa abatible de inoxidable con puño de goma. Van detrás del
  // codo, en el plano z = ZA: el corte (mitad +Z) no las toca y, de frente, el asa no tapa el codo.
  const sh = new THREE.Shape(); sh.moveTo(-0.015, 0); sh.lineTo(0.015, 0); sh.lineTo(0.015, 0.024); sh.absarc(0, 0.024, 0.015, 0, Math.PI, false); sh.lineTo(-0.015, 0);
  const hole = new THREE.Path(); hole.absarc(0, 0.024, 0.0087, 0, TAU, true); sh.holes.push(hole);
  for (const sg of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.009, bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0016, bevelSegments: 2, curveSegments: 24 });
    g.translate(0, 0, -0.0045); g.rotateY(Math.PI / 2); const k = malla(g, mPint); k.position.set(sg * 0.062, yTc + TW - 0.0005, ZA);
  }
  const YH = yTc + TW + 0.024, asa = [];
  for (const sg of [-1, 1]) {
    const L = [V(sg * 0.051, YH, ZA), V(sg * 0.084, YH, ZA)];
    for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 - (Math.PI / 2) * i / 8; L.push(V(sg * (0.084 - Math.cos(a) * 0.014), YH + 0.014 + Math.sin(a) * 0.014, ZA)); }
    L.push(V(sg * 0.098, 0.352, ZA));
    for (let i = 1; i <= 12; i++) { const a = Math.PI - (Math.PI / 2) * i / 12; L.push(V(sg * (0.05 - Math.cos(a) * 0.048), 0.352 + Math.sin(a) * 0.048, ZA)); }
    if (sg < 0) asa.push(...L); else asa.push(...L.reverse());
  }
  malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(asa, false, 'centripetal'), 170, 0.0078, 12, false), mInox);
  for (const sg of [-1, 1]) { const g = new THREE.CylinderGeometry(0.0098, 0.0098, 0.004, 20); g.rotateZ(Math.PI / 2); g.translate(sg * 0.0525, YH, ZA); malla(g, mInox); }
  const pu = []; for (let i = 0; i <= 40; i++) { const y = -0.04 + 0.08 * i / 40; pu.push([0.0112 + 0.0006 * Math.cos(y / 0.008 * TAU) * sst(0.04, 0.03, Math.abs(y)), y, 0, 0]); }
  pu.push([0.0076, 0.04, 0, 0], [0.0076, -0.04, 0, 0]);
  const gp = torno(lazo(pu), 24); gp.rotateZ(-Math.PI / 2); gp.translate(0, 0.40, ZA); malla(gp, mGoma);

  // ---------------- tornillería: tapa de la bomba, fondo y tapa de la turbina
  const tornillos = [];
  const perno = (r, ang, y, abajo) => {
    const c = new THREE.CylinderGeometry(0.0052, 0.0052, 0.0046, 6).toNonIndexed(); c.computeVertexNormals();
    const w = new THREE.CylinderGeometry(0.0074, 0.0074, 0.0012, 20).toNonIndexed();
    c.translate(0, 0.0012 + 0.0023, 0); w.translate(0, 0.0006, 0);
    for (const g of [c, w]) { g.deleteAttribute('uv'); if (abajo) g.rotateX(Math.PI); g.rotateY(-ang + 0.3); g.translate(Math.cos(ang) * r, y, Math.sin(ang) * r); tornillos.push(g); }
  };
  for (let i = 0; i < 6; i++) { perno(0.067, TAU * (i + 0.5) / 6, yPt, false); perno(0.068, TAU * (i + 0.5) / 6, yTb, true); perno(0.061, TAU * i / 6, yTc + TW, false); }
  malla(mergeGeometries(tornillos), mTorn);
  // tapón de drenaje del cuerpo de arriba, con su anilla
  const thD = 0.9 + TAU, cD = canal(AT0, AT1, R0T, HT, thT, thD, RED_T), yD = YT - cD.av - TW + 0.002, xD = Math.cos(0.9) * cD.rc, zD = Math.sin(0.9) * cD.rc;
  const tap = new THREE.CylinderGeometry(0.0078, 0.0078, 0.0075, 6).toNonIndexed(); tap.computeVertexNormals(); tap.translate(xD, yD - 0.0045, zD);
  const ojo = new THREE.TorusGeometry(0.0036, 0.0013, 8, 16).toNonIndexed(); ojo.rotateY(-0.9); ojo.translate(xD, yD - 0.011, zD);
  const ani = new THREE.TorusGeometry(0.0115, 0.0019, 10, 36).toNonIndexed(); ani.rotateY(-0.9 + Math.PI / 2); ani.translate(xD, yD - 0.0115 - 0.0115 + 0.001, zD);
  for (const g of [tap, ojo, ani]) g.deleteAttribute('uv');
  malla(mergeGeometries([tap, ojo, ani]), mTorn);
  // placa de características en la columna (de frente, +Z), con 4 remaches
  const pl = new THREE.CylinderGeometry(0.0352, 0.0352, 0.026, 24, 1, true, -0.62, 1.24); pl.translate(0, 0.162, 0); malla(pl, mPlaca);
  const rem = []; for (const a of [-0.52, 0.52]) for (const y of [0.152, 0.172]) { const s = new THREE.SphereGeometry(0.0016, 10, 6); s.translate(Math.sin(a) * 0.0353, y, Math.cos(a) * 0.0353); rem.push(s); }
  malla(mergeGeometries(rem), mTorn);

  // ---------------- ROTOR: eje, turbina (rodete de entrada radial y salida axial) y rodete de la bomba
  const eje = new THREE.CylinderGeometry(0.009, 0.009, 0.128, 28); eje.translate(0, 0.156, 0); malla(eje, mEje, rotor);
  const tuerca = new THREE.CylinderGeometry(0.0105, 0.0105, 0.007, 6).toNonIndexed(); tuerca.computeVertexNormals(); tuerca.translate(0, 0.0925, 0); malla(tuerca, mEje, rotor);
  const punta = new THREE.SphereGeometry(0.0055, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2); punta.translate(0, 0.089, 0); malla(punta, mEje, rotor);
  // turbina: disco (cubo), banda de arriba con el ojo de salida, 13 álabes y cono
  malla(torno(lazo([[0.012, yTf + 0.0015, 0, 0], [0.058, yTf + 0.0015, 0.0008, 0], [0.058, yTf + 0.0045, 0.0008, 0], [0.012, yTf + 0.0055, 0, 0]]), 64), mRodT, rotor);
  malla(torno(lazo([[0.036, yTc - 0.0045, 0.0008, 0], [0.058, yTc - 0.0045, 0.0008, 0], [0.058, yTc - 0.0015, 0.0008, 0], [0.039, yTc - 0.0015, 0.0012, 0]]), 64), mRodT, rotor);
  const alT = []; for (let i = 0; i < 13; i++) { const p0 = TAU * i / 13; alT.push(alabe(0.03, 0.0575, t => p0 - 0.8 * Math.pow(1 - t, 1.7), 0.0028, yTf + 0.0042, yTc - 0.0042, 12)); }
  malla(mergeGeometries(alT), mRodT, rotor);
  const cono = [[0, yTf + 0.0045, 0, 0]]; for (let i = 0; i <= 10; i++) { const t = i / 10; cono.push([0.024 * (1 - t) ** 1.4 + 0.0035 * t, yTf + 0.0045 + 0.027 * Math.sin(t * Math.PI / 2), 0, 0]); }
  cono.push([0, yTf + 0.0045 + 0.028, 0, 0]);
  malla(torno(lazo(cono), 40), mRodT, rotor);
  // rodete de la bomba (bronce), semiabierto por arriba para que se vean girar los álabes: disco de abajo con el ojo de
  // entrada, 6 álabes curvados hacia atrás, cubo con disco pequeño arriba y tuerca abajo
  const yPf = YP - HP / 2;
  malla(torno(lazo([[0.03, yPf + 0.0015, 0.0008, 0], [0.070, yPf + 0.0015, 0.0009, 0], [0.070, yPf + 0.0042, 0.0009, 0], [0.032, yPf + 0.0048, 0.0012, 0]]), 64), mRodB, rotor);
  malla(torno(lazo([[0, 0.0955, 0, 0], [0.017, 0.0955, 0.002, 0], [0.017, 0.1165, 0.001, 0], [0.0145, 0.1225, 0.002, 0], [0, 0.1225, 0, 0]]), 40), mRodB, rotor);
  malla(torno(lazo([[0.016, 0.1122, 0, 0], [0.034, 0.1122, 0.001, 0], [0.034, 0.1152, 0.001, 0], [0.016, 0.1162, 0, 0]]), 40), mRodB, rotor);
  const alB = []; for (let i = 0; i < 6; i++) { const p0 = TAU * i / 6; alB.push(alabe(0.021, 0.0695, t => p0 - 1.75 * Math.pow(t, 0.85), 0.0034, yPf + 0.004, YP + HP / 2 - 0.0035, 14)); }
  malla(mergeGeometries(alB), mRodB, rotor);

  // atributo aBorde en todo (el shader de la pintura lo lee)
  G.traverse(k => { if (k.isMesh && !k.geometry.attributes.aBorde) k.geometry.setAttribute('aBorde', new THREE.Float32BufferAttribute(new Float32Array(k.geometry.attributes.position.count), 1)); });

  // ---------------- caminos del agua (locales), de fuera a fuera
  const limpia = [V(-XC - 0.12, YT, Z1), V(-XC, YT, Z1), V(-0.12, YT, Z1), V(-0.03, YT, Z1 + 0.002)];
  for (let i = 0; i <= 14; i++) { const s = i / 14, th = 1.5 * Math.PI + 0.25 + s * 1.9 * Math.PI, r = -Z1 - (-Z1 - 0.034) * s ** 1.2; limpia.push(V(Math.cos(th) * r, YT + 0.006 * s, Math.sin(th) * r)); }
  limpia.push(V(0.004, YT + 0.018, 0), V(0.002, 0.245, 0), V(0.016, 0.276, 0), V(0.05, Y2, 0), V(XC, Y2, 0), V(XC + 0.12, Y2, 0));
  const sucia = [V(0.2, 0.034, -0.14), V(0.1, 0.036, -0.068), V(0.035, 0.045, -0.02), V(0.004, 0.07, 0), V(0.006, 0.096, 0.004)];
  for (let i = 0; i <= 8; i++) { const s = i / 8, th = 0.6 + s * 1.3, r = 0.02 + 0.07 * s; sucia.push(V(Math.cos(th) * r, YP, Math.sin(th) * r)); }
  for (let i = 1; i <= 14; i++) { const th = 1.9 + (TAU - 1.9) * i / 14, c = canal(AP0, AP1, R0P, HP, 0.12, th + (th < 0.12 ? TAU : 0), RED_B); sucia.push(V(Math.cos(th) * c.rc, YP, Math.sin(th) * c.rc)); }
  sucia.push(V(X4, YP, 0.05), V(X4, YP, XC), V(X4, YP, XC + 0.12));
  const caminos = { limpia: new THREE.CatmullRomCurve3(limpia, false, 'centripetal'), sucia: new THREE.CatmullRomCurve3(sucia, false, 'centripetal') };

  // ---------------- resaltar (tinte suave) y estado
  const partes = { turbina: [mRodT], eje: [mEje], bomba: [mRodB], 1: [mP1, mA1], 2: [mP2, mA2], 3: [mRej], 4: [mP4, mA4] };
  const base = new Map(); Object.values(partes).flat().forEach(m => base.set(m, m.color.clone()));
  const tinte = new THREE.Color(), dMax = 0.27, TINTES = { turbina: 0x4f9dff, bomba: 0xff8a2a };
  let vueltas = 0, tPrev = null;
  // si el renderer no tiene el recorte local activado, se activa solo (vale desde el fotograma siguiente)
  G.children.find(k => k.isMesh).onBeforeRender = r => { if (!r.localClippingEnabled) r.localClippingEnabled = true; };
  function set(t, o = {}) {
    const rps = o.turbina ?? 0;
    if (o.vueltas !== undefined) vueltas = o.vueltas;
    else if (tPrev !== null && t > tPrev && t - tPrev <= 0.25) vueltas += rps * (t - tPrev);
    else vueltas = rps * t;
    tPrev = t;
    rotor.rotation.y = -vueltas * TAU;          // sentido +θ (de +X hacia +Z): el del agua en el caracol y en la voluta
    const k = cl(o.corte ?? 0), e = sst(0, 1, k), d = k <= 0 ? 10 : dMax * (1 - e);
    G.updateWorldMatrix(true, false);
    planoW.set(nC.clone().negate(), d).applyMatrix4(G.matrixWorld);
    capN.value.copy(nC).transformDirection(G.matrixWorld);
    for (const [m, c] of base) m.color.copy(c);
    if (o.resaltar !== null && o.resaltar !== undefined && partes[o.resaltar]) {
      tinte.set(o.tinte ?? TINTES[o.resaltar] ?? 0xffc23d);
      for (const m of partes[o.resaltar]) m.color.copy(base.get(m)).lerp(tinte, 0.45 * cl(o.resaltarK ?? 1));
    }
  }
  set(0, {});
  return {
    G, rotor, set, caminos, materiales: { mPint, mInt, mP1, mP2, mP4, mA1, mA2, mA4, mGoma, mInox, mRej, mTorn, mRod, mPlaca, mRodT, mRodB, mEje },
    port1Local, port2Local, port4Local, port1Dir, port2Dir, port4Dir,
    intakeLocal: V(0, 0.042, 0), turbineLocal: V(0, YT, 0), shaftLocal: V(0, 0.16, 0), impellerLocal: V(0, YP, 0), handleLocal: V(0, 0.4118, ZA),
  };
}
