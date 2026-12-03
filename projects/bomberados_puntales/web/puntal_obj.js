// Puntal telescópico regulable de acero (UNE-EN 1065, modelo A30: de 1,8 a 3,0 m), hecho para primeros planos (0,25–0,6 m).
// three.js r170; solo depende de 'three' (R, el kit de realismo, se acepta por API pero no hace falta).
// Unidades: METROS. Marco local: eje del puntal = +Y; cara de abajo de la placa inferior en y = 0; el tubo interior sale
// hacia arriba; cara de arriba de la placa superior en y = length. El prisionero atraviesa en X (su lazo queda en +X).
//   const P = makePuntal(R, { color: 0xd9381e, length: 2.6, seed: 1 });  scene.add(P.G);
//   P.setLength(L)  L ∈ [1,8, 3,0]: desliza el tubo interior; el prisionero entra en el agujero que cae en la ranura de la
//                   rosca y la tuerca queda justo debajo, sobre la rosca (el ajuste fino). Barato: solo mueve mallas.
//   P.setNut(a)     gira la tuerca (rad, solo visual). a = 0: brazos en ±Z (cruzados con el prisionero).
//   P.setPin(k)     0 = prisionero metido; 1 = sacado 0,12 m hacia +X (para enseñar cómo se pone).
//   P.setDown(v) / P.setDownWorld()  gravedad en el marco local (la cadena cuelga hacia ahí; por defecto −Y).
//   Anclajes (Vector3 locales, al día tras cada set*): pinLocal, nutLocal, outerLocal, innerLocal, plateBottomLocal,
//   plateTopLocal; length. P.tris = triángulos (≈ 32.700). P.hole, P.pinY, P.nutY: estado actual.
// Notas: los agujeros empiezan a 0,25 m de la placa de arriba, así que con L redondo (2,0 · 2,6 · 3,0…) el prisionero queda en
// el centro de la ranura (y = 1,55) y el agujero siguiente asoma entero sobre la boca. Si L varía de forma continua, al pasar
// de un agujero al siguiente la tuerca salta 0,10 m (en la realidad se saca el prisionero): animar L con setPin(1) o cortar.
// Llamar a P.setDownWorld() después de colocar o girar P.G (la cadena cuelga hacia el suelo). Para primeros planos, cámara de
// sombra del sol pequeña (≈ 1–2 m) centrada en la pieza: con la de 30 m del kit el contacto sale borroso.
// Piezas: placas de asiento 140×140×6 mm con 4 agujeros y cordón de soldadura; tubo exterior Ø60 pintado (rayas,
// desconchones, óxido, salpicaduras de hormigón); rosca de 0,18 m (paso 9,5 mm, crestas gastadas, raíces sucias) con ranura
// pasante de 17 mm; tubo interior Ø48 galvanizado con agujeros Ø16 cada 0,10 m (taladros de verdad: se ve a través);
// prisionero Ø14 en «G» atado con cadena a un ojal del tubo; tuerca de fundición con dos brazos de 0,10 m.
// Texturas procedurales (DataTexture, una vez por página) leídas en el shader con UV en metros: color, rugosidad, metal y
// relieve salen de las mismas máscaras (un desconchón es a la vez acero, mate y hundido).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ medidas (m)
const PT = 0.006, PW = 0.14;                             // placa de asiento: grosor y lado
const RO = 0.030, ROi = 0.0272;                          // tubo exterior Ø60 (pared 2,8)
const RI = 0.024, RIi = 0.0212;                          // tubo interior Ø48 (pared 2,8)
const LO = 1.60, TL = 0.18, YT0 = LO - TL;               // boca del tubo exterior, largo de la rosca, inicio de la rosca
const PITCH = 0.0095, RR = 0.0300, RC = 0.0328;          // rosca: paso, raíz, cresta
const LI = 1.75, D0 = 0.25, DH = 0.10, NH = 15, RH = 0.008;   // tubo interior: largo, 1.er agujero, paso, nº, radio
const RP = 0.007;                                        // prisionero Ø14
const HN = 0.045, RNB = 0.0337;                          // tuerca: alto, taladro
const SW = 0.0085;                                       // media anchura de la ranura
const YP0 = YT0 + HN + RP + 0.001, YP1 = LO - 0.021;     // recorrido del prisionero en la ranura (0,106 m > 0,10)
const YC = YT0 - 0.035;                                  // ojal de la cadena (soldado al tubo, debajo de la rosca)
const NL = 15, PC = 0.0156;                              // eslabones y paso de la cadena (0,23 m)
const PULL = 0.12, TILT = 0.12;                          // lo que sale el prisionero; brazos de la tuerca algo hacia arriba
const LMIN = 1.8, LMAX = 3.0;

// ------------------------------------------------------------------ texturas (una vez por página)
let TX = null;
function vnoise(W, H, px, py, seed, out, amp) {          // ruido de valor periódico (repite en los bordes) sumado a out
  const L = new Float32Array(px * py); for (let i = 0; i < L.length; i++) L[i] = rnd(seed * 31.7 + i * 1.37);
  for (let y = 0; y < H; y++) {
    const fy = y / H * py, j0 = Math.floor(fy), t = fy - j0, sy = t * t * (3 - 2 * t), r0 = j0 * px, r1 = ((j0 + 1) % py) * px;
    for (let x = 0; x < W; x++) {
      const fx = x / W * px, i0 = Math.floor(fx), u = fx - i0, sx = u * u * (3 - 2 * u), i1 = (i0 + 1) % px;
      const a = L[r0 + i0], b = L[r0 + i1], c = L[r1 + i0], d = L[r1 + i1];
      out[y * W + x] += amp * (a + (b - a) * sx + (c - a + (d - c - b + a) * sx) * sy);
    }
  }
}
function fbm(W, H, px, py, oct, seed) { const o = new Float32Array(W * H); let a = 1; for (let k = 0; k < oct; k++, a *= 0.5) vnoise(W, H, px << k, py << k, seed + k * 17, o, a); return o; }
function ecualizar(a) {                                  // reparte los valores en [0, 1] uniformes (umbral = fracción de área)
  let mn = 1e9, mx = -1e9; for (const v of a) { if (v < mn) mn = v; if (v > mx) mx = v; }
  const B = 4096, h = new Float32Array(B + 1), k = B / (mx - mn + 1e-9);
  for (const v of a) h[Math.floor((v - mn) * k)]++;
  for (let i = 1; i <= B; i++) h[i] += h[i - 1];
  for (let i = 0; i < a.length; i++) a[i] = h[Math.floor((a[i] - mn) * k)] / a.length;
  return a;
}
function dataTex(d, w, h) {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function texturas() {
  if (TX) return TX;
  // MACRO 256×2048 = una vuelta del tubo de Ø60 (0,1885 m) × 1,6 m (≈ 0,75 mm/px):
  // R óxido, G mugre, B hormigón (manchas con su valor: aparecen según la cantidad), A zonas de desgaste
  const W = 256, H = 2048, N = W * H;
  const ox = ecualizar(fbm(W, H, 2, 14, 6, 3)), mu = fbm(W, H, 2, 10, 5, 7), dz = ecualizar(fbm(W, H, 3, 18, 5, 11));
  vnoise(W, H, 40, 3, 21, mu, 0.6); ecualizar(mu);        // chorretones de mugre a lo largo del tubo
  const ho = new Float32Array(N);
  const mancha = (cx, cy, r0, val, sd, est) => {          // salpicadura irregular (borde suave de 1 px), repite en los bordes
    const R2 = r0 * 1.5 + 2, f1 = rnd(sd) * TAU, f2 = rnd(sd + 0.3) * TAU;
    for (let y = Math.floor(cy - R2 * est); y <= cy + R2 * est; y++) for (let x = Math.floor(cx - R2); x <= cx + R2; x++) {
      const dx = x - cx, dy = (y - cy) / est, a = Math.atan2(dy, dx), r = r0 * (1 + 0.28 * Math.sin(3 * a + f1) + 0.14 * Math.sin(5 * a + f2) + 0.08 * Math.sin(9 * a + f1 * 2));
      const e = cl(r - Math.hypot(dx, dy) + 0.5); if (e <= 0) continue;
      const i = ((y % H) + H) % H * W + ((x % W) + W) % W; ho[i] = Math.max(ho[i], val * e);
    }
  };
  for (let s = 0; s < 520; s++) {
    const cx = rnd(s * 3.1 + 5) * W, cy = rnd(s * 7.7 + 1) * H, r0 = 0.8 + 9 * rnd(s * 1.3 + 2) ** 2.6, val = 0.25 + 0.75 * rnd(s * 9.1 + 3);
    mancha(cx, cy, r0, val, s, 1 + 1.6 * rnd(s * 4.4));
    for (let j = 0; j < 7; j++) { const a = rnd(s * 5 + j) * TAU, d = r0 * (1.4 + 2.5 * rnd(s * 6 + j)); mancha(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 1.6, 0.4 + r0 * 0.22 * rnd(s * 8 + j), val, s + j * 0.1, 1); }
  }
  const mac = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { mac[i * 4] = ox[i] * 255; mac[i * 4 + 1] = mu[i] * 255; mac[i * 4 + 2] = ho[i] * 255; mac[i * 4 + 3] = dz[i] * 255; }
  // DETALLE 1024² (≈ 0,09 mm/px, repite): R rayas, G desconchones (cada uno con su valor), B ruido fino, A lentejuelas del zinc
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const capa = (n, dibuja) => {
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighten';
    for (let i = 0; i < n; i++) { const r = dibuja(i); for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); r(); g.restore(); } }
    return g.getImageData(0, 0, S, S).data;
  };
  g.lineCap = 'round';
  const rayas = capa(560, i => {
    const v = Math.round(255 * (0.06 + 0.94 * rnd(i * 4.1 + 11))), x0 = rnd(i * 2.3 + 1) * S, y0 = rnd(i * 5.9 + 2) * S;
    const ax = rnd(i * 3.3 + 4) < 0.7, ang = ax ? Math.PI / 2 + (rnd(i * 1.9 + 6) - 0.5) * 0.3 : rnd(i * 1.9 + 6) * Math.PI;
    const len = 12 + 420 * rnd(i * 7.3 + 9) ** 2, w = 0.6 + 2.2 * rnd(i * 8.1 + 3) ** 3, b = (rnd(i * 6.6) - 0.5) * 0.25 * len;
    const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
    return () => { g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + dx / 2 - Math.sin(ang) * b, y0 + dy / 2 + Math.cos(ang) * b, x0 + dx, y0 + dy); g.stroke(); };
  });
  const chips = capa(1100, i => {
    const v = Math.round(255 * (0.05 + 0.95 * rnd(i * 4.7 + 13))), cx = rnd(i * 2.9 + 7) * S, cy = rnd(i * 6.1 + 3) * S;
    const r = 0.8 + 34 * rnd(i * 3.7 + 2) ** 3.4, n = 7 + Math.floor(rnd(i * 1.7) * 7), rot = rnd(i * 1.1) * TAU, el = 0.6 + 0.8 * rnd(i * 9.9);
    return () => { g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); for (let k = 0; k < n; k++) { const a = rot + k / n * TAU, rr = r * (0.5 + 0.65 * rnd(i * 13 + k)); const X = cx + Math.cos(a) * rr * el, Y = cy + Math.sin(a) * rr / el; k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); g.fill(); };
  });
  const fino = fbm(S, S, 24, 24, 4, 29); let mn = 1e9, mx = -1e9; for (const v of fino) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  const NC = 14, sem = [];                                   // lentejuelas: celdas de Voronoi con un valor y un degradado propio
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { const k = j * NC + i; sem.push([(i + 0.15 + 0.7 * rnd(k * 3.3)) / NC * S, (j + 0.15 + 0.7 * rnd(k * 5.1)) / NC * S, rnd(k * 7.7), rnd(k * 2.2) * TAU]); }
  const det = new Uint8Array(S * S * 4), cs = S / NC;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const ci = Math.floor(x / cs), cj = Math.floor(y / cs); let best = 1e9, bv = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + NC) % NC, jj = (cj + dj + NC) % NC, s = sem[jj * NC + ii];
      const sx = s[0] + (ci + di - ii) * cs, sy = s[1] + (cj + dj - jj) * cs, d = (x - sx) ** 2 + (y - sy) ** 2;
      if (d < best) { best = d; bv = cl(s[2] + 0.18 * ((x - sx) * Math.cos(s[3]) + (y - sy) * Math.sin(s[3])) / cs); }
    }
    const i = y * S + x;
    det[i * 4] = rayas[i * 4]; det[i * 4 + 1] = chips[i * 4]; det[i * 4 + 2] = (fino[i] - mn) / (mx - mn) * 255; det[i * 4 + 3] = bv * 255;
  }
  TX = { mac: dataTex(mac, W, H), det: dataTex(det, S, S) };
  return TX;
}

// ------------------------------------------------------------------ material procedural (pintura, galvanizado, acero)
const F_PARS = /* glsl */`
uniform sampler2D tMac, tDet; uniform vec3 uCol; uniform vec4 uK, uMac, uCut, uX; uniform vec2 uDet, uO;
varying vec2 vUm; varying vec3 vPl; varying float vCr;
float sScr, sChip, sPrim, sDk, sRustIn, sStain, sConc, sGrime, sN, sSp, sG;
void masks(vec2 u) {                       // máscaras comunes a color, rugosidad, metal y relieve
  vec4 M = texture2D(tMac, u * uMac.xy + uMac.zw), D = texture2D(tDet, u * uDet);
  float e = vCr * uX.y;                                                   // canto o cresta: desgaste extra
  float wS = 0.30 + 0.45 * M.a + (uK.x - 0.35) + 0.5 * e;                 // rayas visibles
  float wC = 0.02 + 0.32 * smoothstep(0.6, 1.0, M.a) + 0.4 * (uK.x - 0.35) + 0.6 * e;   // desconchones visibles
  sN = D.b; sSp = D.a; sG = texture2D(tDet, u * uDet * 3.7 + 0.31).b;   // grano fino (arena del hormigón)
  sScr = smoothstep(0.0, 0.12, D.r - (1.0 - wS));
  sChip = smoothstep(0.0, 0.06, D.g - (1.0 - wC));
  sPrim = smoothstep(0.0, 0.06, D.g - (1.0 - wC - 0.1)) * (1.0 - sChip);  // desconchón poco hondo: se ve la imprimación
  sDk = smoothstep(0.0, 0.05, D.g - 0.955);
  sRustIn = smoothstep(0.15, 0.55, M.r + uK.y - 0.5);
  sStain = smoothstep(0.93, 0.995, M.r) * uK.y;
  float cb = uK.z;
#ifdef CONC_BAJO
  cb += 0.3 * (1.0 - smoothstep(0.02, 0.5, vPl.y));                       // salpicado del suelo
#endif
#ifdef CONC_ALTO
  cb += 0.3 * smoothstep(-0.5, 0.0, vPl.y);                                // goteo del hormigón de arriba
#endif
  sConc = smoothstep(0.0, 0.06, M.b - (1.0 - cb) + (D.b - 0.5) * 0.3);   // borde granulado
  sGrime = smoothstep(0.35, 1.0, M.g) * uK.w;
}
float hgt(vec2 u) {
  masks(u);
#if KIND == 1
  return uX.x * (sN - 0.5) + 0.06 * sSp - 0.25 * sScr + sConc * (0.6 + 0.5 * sN + 0.35 * sSp + 0.9 * sG);
#else
  return uX.x * (sN - 0.5) - 0.55 * sChip - 0.2 * sPrim - 0.3 * sScr + sConc * (0.6 + 0.5 * sN + 0.35 * sSp + 0.9 * sG);
#endif
}
vec3 pertN(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float fd) {
  vec3 vSigmaX = normalize(dFdx(surf_pos.xyz)), vSigmaY = normalize(dFdy(surf_pos.xyz)), vN = surf_norm;
  vec3 R1 = cross(vSigmaY, vN), R2 = cross(vN, vSigmaX); float fDet = dot(vSigmaX, R1) * fd;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2); return normalize(abs(fDet) * surf_norm - vGrad);
}`;
const F_CUT = /* glsl */`
#ifdef SLOT
  { float yy = clamp(vPl.y, uCut.x, uCut.y); if (length(vec2(vPl.y - yy, vPl.z)) < uCut.z) discard; }
#endif
#ifdef HOLES
  { float k = clamp(floor((uCut.x - vPl.y) / uCut.y + 0.5), 0.0, uCut.w - 1.0); if (length(vec2(vPl.y - (uCut.x - k * uCut.y), vPl.z)) < uCut.z) discard; }
#endif`;
const F_COL = /* glsl */`
  masks(vUm);
  vec3 cc; float rr, mm;
  vec3 rustC = mix(vec3(0.13, 0.055, 0.025), vec3(0.32, 0.135, 0.055), sN);
#if KIND == 0
  vec3 paint = uCol * (0.86 + 0.28 * sN);
  vec3 steel = vec3(0.20, 0.20, 0.205) * (0.8 + 0.4 * sN);
  vec3 prim = vec3(0.20, 0.075, 0.045) * (0.85 + 0.3 * sN);          // imprimación de minio
  cc = mix(paint, prim, sPrim); rr = mix(0.5 + 0.18 * sN, 0.78, sPrim); mm = 0.0;
  float bare = max(sChip, sScr * 0.85);
  cc = mix(cc, mix(steel, rustC, sRustIn), bare); rr = mix(rr, mix(0.5, 0.88, sRustIn), bare); mm = mix(mm, 0.75 * (1.0 - sRustIn), bare);
  float lu = dot(cc, vec3(0.3, 0.59, 0.11));                               // chorreón de óxido: pasa por gris, no por morado
  cc = mix(cc, mix(vec3(lu * 0.8), rustC * 1.1, sStain), sStain * 0.85); rr = mix(rr, 0.8, sStain * 0.6);
#ifdef THREAD
  float cw = smoothstep(0.72, 0.97, vCr) * (0.5 + 0.5 * sN);              // crestas gastadas por la tuerca: acero
  cc = mix(cc, steel * 1.2, cw); mm = mix(mm, 0.8, cw); rr = mix(rr, 0.48, cw);
#endif
#elif KIND == 1
  cc = vec3(0.36, 0.37, 0.375) * (0.9 + 0.12 * sSp + 0.14 * (sN - 0.5));   // zinc envejecido: gris mate
  rr = 0.5 + 0.12 * sSp + 0.12 * sN; mm = 0.8;
  cc = mix(cc, vec3(0.62, 0.63, 0.64), sScr * 0.6); rr = mix(rr, 0.25, sScr);
  cc = mix(cc, vec3(0.50, 0.50, 0.48), sStain * 0.85); rr = mix(rr, 0.85, sStain); mm = mix(mm, 0.1, sStain);
  cc = mix(cc, vec3(0.08, 0.075, 0.07), sDk * 0.6); rr = mix(rr, 0.75, sDk); mm = mix(mm, 0.3, sDk);
#else
  cc = uCol * (0.8 + 0.4 * sN); rr = 0.42 + 0.14 * sN; mm = 0.7;
  float ru = clamp(max(sStain * 2.0, sChip * sRustIn), 0.0, 1.0);
  cc = mix(cc, rustC, ru); rr = mix(rr, 0.85, ru); mm = mix(mm, 0.1, ru);
  cc = mix(cc, vec3(0.42), sScr * 0.3); rr = mix(rr, 0.3, sScr * 0.6);
#endif
#ifdef THREAD
  float rk = smoothstep(0.05, 0.6, vCr);                                   // raíces de la rosca: grasa y polvo
  cc = mix(mix(cc * 0.45, vec3(0.15, 0.14, 0.12), 0.5), cc, rk); rr = mix(0.9, rr, rk); mm *= rk;
#endif
#if KIND == 1
  cc *= 1.0 - 0.6 * sGrime;
#else
  cc *= 1.0 - 0.45 * sGrime;
#endif
  rr = mix(rr, 0.85, sGrime * 0.5); mm *= 1.0 - 0.5 * sGrime;
  cc = mix(cc, vec3(0.30, 0.28, 0.25) * (0.8 + 0.4 * sN), 0.07 + 0.1 * sGrime);   // polvo de obra
  vec3 concC = vec3(0.33, 0.32, 0.30) * (0.7 + 0.5 * sN) * (0.75 + 0.5 * sG) * (0.88 + 0.24 * sSp);   // costra de hormigón: gris, con arena
  cc = mix(cc, concC, sConc); rr = mix(rr, 0.95, sConc); mm *= 1.0 - sConc;
  diffuseColor.rgb = cc;`;
const F_BUMP = /* glsl */`
  { vec2 dx = dFdx(vUm), dy = dFdy(vUm); float h0 = hgt(vUm);
    normal = pertN(-vViewPosition, normal, uX.z * vec2(hgt(vUm + dx) - h0, hgt(vUm + dy) - h0), faceDirection); }`;
const F_OCC = /* glsl */`
#if defined(OCC) || defined(OCC_Y)
  { float oc = uO.y;                       // dentro de un tubo: le llega poca luz (el mapa de sombras no ve ranura ni agujeros)
#ifdef OCC_Y
    oc *= mix(0.1, 1.0, smoothstep(uO.x - 0.025, uO.x + 0.003, vPl.y));
#endif
    reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= oc; reflectedLight.directDiffuse *= oc; reflectedLight.directSpecular *= oc; }
#endif`;

// kind: 0 pintura, 1 galvanizado, 2 acero. o: color, wear, rust, conc, grime, off [u, v], tile y macU (m por baldosa), peel, edge,
// bump, cut, slot, holes, crest, thread, occ + OCC / OCC_Y (luz dentro de los tubos), CONC_BAJO / CONC_ALTO (más hormigón abajo / arriba)
function mat(kind, o = {}) {
  const T = texturas();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 });
  const U = {
    tMac: { value: T.mac }, tDet: { value: T.det }, uCol: { value: new THREE.Color(o.color ?? 0x666666) },
    uK: { value: new THREE.Vector4(o.wear ?? 0.35, o.rust ?? 0.5, o.conc ?? 0.2, o.grime ?? 0.4) },
    uMac: { value: new THREE.Vector4(1 / (o.macU ?? 0.1885), 1 / 1.6, o.off?.[0] ?? 0, o.off?.[1] ?? 0) },
    uDet: { value: new THREE.Vector2(1 / (o.tile ?? 0.0943), 1 / (o.tile ?? 0.0943)) },
    uX: { value: new THREE.Vector4(o.peel ?? 0.25, o.edge ?? 0.5, o.bump ?? 1.4, 0) },
    uCut: { value: o.cut ?? new THREE.Vector4() }, uO: { value: new THREE.Vector2(0, o.occ ?? 1) },
  };
  m.defines = { KIND: kind }; if (o.slot) m.defines.SLOT = ''; if (o.holes) m.defines.HOLES = ''; if (o.crest) m.defines.CREST = ''; if (o.thread) m.defines.THREAD = '';
  for (const k of ['OCC', 'OCC_Y', 'CONC_BAJO', 'CONC_ALTO']) if (o[k]) m.defines[k] = '';
  m.userData.U = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUm; varying vec3 vPl; varying float vCr;\n#ifdef CREST\nattribute float aCrest;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUm = uv; vPl = position;\n#ifdef CREST\nvCr = aCrest;\n#else\nvCr = 0.0;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + F_PARS)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + F_CUT)
      .replace('#include <map_fragment>', F_COL)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rr, 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(mm, 0.0, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + F_BUMP)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + F_OCC);
  };
  m.customProgramCacheKey = () => 'puntal_obj_v2';
  return m;
}

// ------------------------------------------------------------------ geometría
class Bld {                                              // acumula vértices (posición, normal, uv en metros, desgaste)
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  v(p, n, u, v, c = 0) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.U.push(u, v); this.C.push(c); return this.P.length / 3 - 1; }
  q(a, b, c, d) {                                         // cuadrilátero a-b-c-d orientado según la normal de a
    const P = this.P, e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], e2 = [P[d * 3] - P[a * 3], P[d * 3 + 1] - P[a * 3 + 1], P[d * 3 + 2] - P[a * 3 + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * this.N[a * 3] + n[1] * this.N[a * 3 + 1] + n[2] * this.N[a * 3 + 2] >= 0) this.I.push(a, b, d, b, c, d); else this.I.push(a, d, b, b, d, c);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('aCrest', new THREE.Float32BufferAttribute(this.C, 1));
    g.setIndex(this.I); return g;
  }
}
function cyl(B, r, y0, y1, seg, dentro = false, c = 0) {  // tubo abierto (uv: u = arco, v = y); dentro = cara hacia el eje
  const s = dentro ? -1 : 1, b0 = B.P.length / 3;
  for (const y of [y0, y1]) for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, co = Math.cos(t), si = Math.sin(t); B.v([r * co, y, -r * si], [s * co, 0, -s * si], t * r, y, c); }
  for (let i = 0; i < seg; i++) B.q(b0 + i, b0 + i + 1, b0 + seg + 2 + i, b0 + seg + 1 + i);
}
function anillo(B, r0, r1, y, seg, arriba, c = 0) {      // corona plana en y
  const b0 = B.P.length / 3, ny = arriba ? 1 : -1;
  for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, co = Math.cos(t), si = Math.sin(t); for (const r of [r0, r1]) B.v([r * co, y, -r * si], [0, ny, 0], r * co, -r * si, c); }
  for (let i = 0; i < seg; i++) B.q(b0 + 2 * i, b0 + 2 * i + 1, b0 + 2 * i + 3, b0 + 2 * i + 2);
}
function cinta(B, A, Bo, Nn, c = 0) {                    // pared entre dos contornos (A dentro, Bo fuera) con su normal
  const b0 = B.P.length / 3; let u = 0;
  A.forEach((a, i) => { if (i) u += Math.hypot(a[0] - A[i - 1][0], a[1] - A[i - 1][1], a[2] - A[i - 1][2]); const w = Math.hypot(Bo[i][0] - a[0], Bo[i][1] - a[1], Bo[i][2] - a[2]); B.v(a, Nn[i], u, 0, c); B.v(Bo[i], Nn[i], u, w, c); });
  for (let i = 0; i < A.length - 1; i++) B.q(b0 + 2 * i, b0 + 2 * i + 2, b0 + 2 * i + 3, b0 + 2 * i + 1);
}
// cordón de soldadura en la esquina tubo–placa (dir +1: placa debajo; −1: placa encima), con sus ondas
function cordon(B, r, y, dir, sd, c = 0.55) {
  const NT = 150, NR = 8, rb = 0.0031, b0 = B.P.length / 3;
  const ond = f => 0.5 * Math.sin(f * 83 + 1.7 * Math.sin(f * 7 + sd)) + 0.25 * Math.sin(f * 151 + sd * 2);   // ondas irregulares
  for (let i = 0; i <= NT; i++) {
    const f = (i % NT) / NT * TAU, k = 1 + 0.05 * ond(f) + 0.1 * Math.sin(f * 3 + sd) + 0.06 * Math.sin(f * 11 + sd * 3);
    for (let j = 0; j <= NR; j++) {
      const a = -0.45 + j / NR * (Math.PI / 2 + 0.9), ca = Math.cos(a), sa = Math.sin(a), rr = r + rb * 0.38 + rb * k * ca, yy = y + dir * (rb * 0.3 + rb * k * 0.7 * sa);
      B.v([rr * Math.cos(f), yy, -rr * Math.sin(f)], [ca * Math.cos(f), dir * sa, -ca * Math.sin(f)], i / NT * TAU * r, a * rb + y, c);
    }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NR; j++) { const a = b0 + i * (NR + 1) + j, b = a + NR + 1; B.q(a, b, b + 1, a + 1); }
}
// perfil de la rosca (t = fase en el paso, h = 0 raíz … 1 cresta): trapecio redondeado
const PROF = [[0, 0], [0.12, 0.03], [0.22, 0.28], [0.38, 0.93], [0.5, 1], [0.62, 0.93], [0.78, 0.28], [0.88, 0.03], [1, 0]];
function profH(t) { t -= Math.floor(t); for (let i = 1; i < PROF.length; i++) if (t <= PROF[i][0]) { const [a, ha] = PROF[i - 1], [b, hb] = PROF[i]; return ha + (hb - ha) * (t - a) / (b - a); } return 0; }
const rRosca = (th, y) => RR + (RC - RR) * profH((y - YT0) / PITCH - th / TAU + 1);
function rosca() {                                       // malla helicoidal: cada fila sigue la hélice (crestas limpias)
  const NS = 40, NV = PROF.length - 1, cols = (Math.ceil(TL / PITCH) + 2) * NS, B = new Bld();
  for (let c = 0; c <= cols; c++) {
    const th = c / NS * TAU, co = Math.cos(th), si = Math.sin(th);
    for (let v = 0; v <= NV; v++) {
      const [t, h] = PROF[v], yr = YT0 + PITCH * (c / NS - 1 + t), y = cl(yr, YT0, LO), r = RR + (RC - RR) * h;
      const v0 = Math.max(0, v - 1), v1 = Math.min(NV, v + 1), sl = (RC - RR) * (PROF[v1][1] - PROF[v0][1]) / (PITCH * (PROF[v1][0] - PROF[v0][0]));
      let nr = 1 / Math.hypot(1, sl), ny = -sl * nr; if (yr > LO) { nr = 0; ny = 1; } else if (yr < YT0) { nr = 0; ny = -1; }
      B.v([r * co, y, -r * si], [nr * co, ny, -nr * si], th * RR, y, yr > LO || yr < YT0 ? 0.5 : h);
    }
  }
  for (let c = 0; c < cols; c++) for (let v = 0; v < NV; v++) { const a = c * (NV + 1) + v, b = a + NV + 1; B.I.push(a, b, a + 1, b, b + 1, a + 1); }
  return B.geo();
}
function estadio(yA, yB, w, paso) {                      // contorno de un agujero alargado en el plano (y, z): [y, z, ny, nz] (normal hacia dentro)
  const o = [];
  for (let y = yA; y < yB; y += paso) o.push([y, w, 0, -1]);
  for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; o.push([yB + w * Math.sin(a), w * Math.cos(a), -Math.sin(a), -Math.cos(a)]); }
  for (let y = yB; y > yA; y -= paso) o.push([y, -w, 0, 1]);
  for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; o.push([yA - w * Math.sin(a), -w * Math.cos(a), Math.sin(a), Math.cos(a)]); }
  return o;
}
// paredes de un taladro pasante en X entre el radio ri y el exterior rx(θ, y) (para la rosca, su perfil)
function taladro(B, cont, ri, rx, c) {
  for (const sx of [1, -1]) {
    const A = [], Bo = [], Nn = [];
    for (const [y, z, ny, nz] of cont) {
      let r = rx(0, y); for (let k = 0; k < 3; k++) { const x = sx * Math.sqrt(r * r - z * z), th = (Math.atan2(-z, x) + TAU) % TAU; r = rx(th, y); }
      A.push([sx * Math.sqrt(ri * ri - z * z), y, z]); Bo.push([sx * Math.sqrt(r * r - z * z), y, z]); Nn.push([0, ny, nz]);
    }
    cinta(B, A, Bo, Nn, c);
  }
}
function placa(y0) {                                     // placa de asiento con 4 agujeros de clavo, cantos achaflanados
  const h = PW / 2, r = 0.007, s = new THREE.Shape();
  s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(h, h - r); s.absarc(h - r, h - r, r, 0, Math.PI / 2);
  s.lineTo(-h + r, h); s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-h, -h + r); s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5);
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = new THREE.Path(); p.absarc(x * 0.051, y * 0.051, 0.0056, 0, TAU, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: PT - 0.0012, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0.0006 + y0, 0);
  const n = g.attributes.normal, c = new Float32Array(n.count); for (let i = 0; i < n.count; i++) c[i] = 0.8 * (1 - Math.abs(n.getY(i)));
  g.setAttribute('aCrest', new THREE.BufferAttribute(c, 1)); return g;
}
function uvMetros(g, su, sv, crest) {                     // uv [0,1] de las geometrías de three → metros (+ desgaste)
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  if (!g.attributes.aCrest) g.setAttribute('aCrest', new THREE.BufferAttribute(new Float32Array(uv.count).map((_, i) => typeof crest === 'function' ? crest(i) : crest ?? 0), 1));
  return g;
}

// ------------------------------------------------------------------ el puntal
let SEQ = 0;
export function makePuntal(R, opts = {}) {
  const sd = opts.seed ?? ++SEQ, color = opts.color ?? 0xd9381e;
  const off = k => [rnd(sd * 3.7 + k), rnd(sd * 5.3 + k * 2.1)];
  const G = new THREE.Group(); G.name = 'PUNTAL';
  const meshes = [];
  const add = (geo, m, p = G) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; p.add(k); meshes.push(k); return k; };
  // materiales (cada puntal los suyos: color y desgaste propios; el programa del shader es el mismo para todos)
  const pint = (o = {}) => mat(0, { color, wear: 0.33 + 0.08 * rnd(sd), rust: 0.45 + 0.2 * rnd(sd + 1), conc: 0.22, grime: 0.45, off: off(o.k ?? 0), ...o });
  const mTubo = pint({ k: 0, CONC_BAJO: true });
  const mRosca = pint({ k: 0, crest: true, thread: true, slot: true, cut: new THREE.Vector4(YP0, YP1, SW, 0), conc: 0.1, edge: 0.25, bump: 1.6 });
  const mRanura = pint({ k: 0, crest: true, edge: 0.5 });
  const mDentro = mat(2, { color: 0x2a2421, rust: 0.8, conc: 0.05, grime: 0.8, slot: true, cut: new THREE.Vector4(YP0, YP1, SW, 0), off: off(5), OCC: true, occ: 0.3 });
  const mPlacaA = pint({ k: 1, crest: true, edge: 0.45, conc: 0.3, wear: 0.4, peel: 0.4, CONC_BAJO: true });
  const mSold = pint({ k: 2, crest: true, edge: 0.3, peel: 1.2, bump: 2.0, CONC_BAJO: true });
  const mTuerca = pint({ k: 3, crest: true, edge: 0.45, wear: 0.36, conc: 0.12, peel: 1.1, bump: 1.8, macU: 0.2829 });
  const gal = (o = {}) => mat(1, { tile: 0.0754, macU: 0.1508, wear: 0.4, rust: 0.55, conc: 0.16, grime: 0.55, off: off(6 + (o.k ?? 0)), peel: 0.15, ...o });
  const cutH = new THREE.Vector4(-D0, DH, RH, NH);
  const mInt = gal({ holes: true, cut: cutH, OCC_Y: true, CONC_ALTO: true });
  const mIntDentro = mat(2, { color: 0x34332f, rust: 0.6, grime: 0.9, holes: true, cut: cutH, off: off(9), OCC_Y: true, occ: 0.35 });
  const mIntPared = gal({ k: 1, crest: true, edge: 0.5, grime: 0.8, OCC_Y: true });
  const mPlacaB = gal({ k: 2, crest: true, edge: 0.6, conc: 0.3, peel: 0.4, CONC_ALTO: true });
  const mPin = mat(2, { color: 0x6b675f, rust: 0.5, wear: 0.4, conc: 0.04, grime: 0.3, tile: 0.05, off: off(11), bump: 1.2 });
  const mCad = gal({ k: 3, conc: 0.0, wear: 0.2, tile: 0.04, grime: 0.3 });

  // ---------------- parte fija: placa de abajo, tubo exterior, rosca con su ranura, ojal de la cadena
  add(placa(0), mPlacaA);
  { const B = new Bld(); cordon(B, RO, PT, 1, sd * 7); add(B.geo(), mSold); }
  { const B = new Bld(); cyl(B, RO, PT, YT0, 48); add(B.geo(), mTubo); }
  add(rosca(), mRosca);
  { const B = new Bld(); anillo(B, ROi, RR + 0.0002, LO, 48, true, 0.6); taladro(B, estadio(YP0, YP1, SW, 0.0012), ROi, rRosca, 0.7); add(B.geo(), mRanura); }
  { const B = new Bld(); cyl(B, ROi, YT0 - 0.06, LO, 40, true); add(B.geo(), mDentro); }
  // ojal soldado (la cadena cuelga de aquí) con un punto de soldadura
  const ojal = uvMetros(new THREE.TorusGeometry(0.0062, 0.0022, 8, 20), TAU * 0.0062, TAU * 0.0022, 0.6);
  add(ojal, mSold).position.set(RO + 0.0062, YC, 0);
  add(uvMetros(new THREE.SphereGeometry(0.0042, 10, 8), 0.026, 0.013, 0.5), mSold).position.set(RO + 0.0005, YC, 0);

  // ---------------- tubo interior galvanizado (origen del grupo = cara de arriba de la placa superior)
  const inner = new THREE.Group(); G.add(inner);
  { const B = new Bld(); cyl(B, RI, -LI, -PT, 40); add(B.geo(), mInt, inner); }
  { const B = new Bld(); cyl(B, RIi, -LI, -PT, 32, true); anillo(B, RIi, RI, -LI, 32, false); add(B.geo(), mIntDentro, inner); }
  { const B = new Bld(); for (let k = 0; k < NH; k++) { const yk = -D0 - k * DH, cont = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; cont.push([yk + RH * Math.cos(a), RH * Math.sin(a), -Math.cos(a), -Math.sin(a)]); } taladro(B, cont, RIi, () => RI, 0.5); } add(B.geo(), mIntPared, inner); }
  add(placa(-PT), mPlacaB, inner);
  { const B = new Bld(); cordon(B, RI, -PT, -1, sd * 7 + 3); add(B.geo(), mPlacaB, inner); }

  // ---------------- tuerca de ajuste: cuerpo de fundición con pestaña abajo y dos brazos con remate
  const nut = new THREE.Group(); G.add(nut);
  const h = HN / 2;
  const pr = [[0.0472, -h + 0.0012, 1], [0.0484, -h + 0.0045, 0.6], [0.0484, -h + 0.0085, 0.6], [0.0470, -h + 0.0105, 1], [0.0452, -h + 0.0118, 0.6], [0.0444, -h + 0.0138, 0.3],
    [0.0447, 0.0, 0.2], [0.0444, h - 0.0045, 0.3], [0.0424, h - 0.0008, 1], [0.0400, h, 0.8], [RNB + 0.0024, h, 0.8], [RNB, h - 0.0022, 1], [RNB, -h + 0.0022, 0.5], [RNB + 0.0024, -h, 0.6], [0.0455, -h, 0.6], [0.0472, -h + 0.0012, 1]];
  { const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 64); uvMetros(g, 0.2829, 0.14, i => pr[i % pr.length][2]); add(g, mTuerca, nut); }
  const prA = [[0.0150, 0.0], [0.0150, 0.008], [0.0127, 0.016], [0.0104, 0.026], [0.0094, 0.06], [0.0088, 0.094], [0.0097, 0.103], [0.0100, 0.110], [0.0085, 0.1155], [0.0050, 0.1178], [0.0001, 0.118]];
  const gA = uvMetros(new THREE.LatheGeometry(prA.map(([r, y]) => new THREE.Vector2(r, y)), 18), 0.0943, 0.125, i => 0.25 + 0.75 * prA[i % prA.length][1] / 0.118);
  for (const sx of [1, -1]) { const d = V(sx * Math.cos(TILT), Math.sin(TILT), 0); const a = add(gA, mTuerca, nut); a.quaternion.setFromUnitVectors(V(0, 1, 0), d); a.position.copy(d).multiplyScalar(0.032).add(V(0, -0.003, 0)); }

  // ---------------- prisionero en «G»: vástago en X (atraviesa ranura y agujero) y lazo hacia +Y fuera del tubo
  const pin = new THREE.Group(); G.add(pin);
  const pp = []; for (let i = 0; i <= 6; i++) pp.push(V(-0.078 + i * 0.146 / 6, 0, 0));
  const LC = [0.068, 0.024, 0.024], A1 = 280 / 180 * Math.PI;
  for (let i = 1; i <= 30; i++) { const a = -Math.PI / 2 + i / 30 * A1; pp.push(V(LC[0] + LC[2] * Math.cos(a), LC[1] + LC[2] * Math.sin(a), 0)); }
  const curva = new THREE.CatmullRomCurve3(pp, false, 'centripetal'), lp = curva.getLength();
  add(uvMetros(new THREE.TubeGeometry(curva, 120, RP, 14, false), lp, 0.05, 0.3), mPin, pin);
  const punta = uvMetros(new THREE.LatheGeometry([[RP, 0], [RP - 0.0013, 0.0017], [0.0001, 0.0021]].map(([r, y]) => new THREE.Vector2(r, y)), 14), 0.044, 0.004, 0.8);
  punta.rotateZ(Math.PI / 2); punta.translate(-0.078, 0, 0); add(punta, mPin, pin);
  const fin = uvMetros(new THREE.SphereGeometry(RP, 14, 6, 0, TAU, 0, Math.PI / 2), 0.044, 0.011, 0.8);
  fin.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), curva.getTangent(1))); fin.translate(...curva.getPoint(1).toArray()); add(fin, mPin, pin);
  const PINA = V(LC[0] + LC[2] * Math.cos(-0.5), LC[1] + LC[2] * Math.sin(-0.5), 0);   // donde engancha la cadena (en el lazo)

  // ---------------- cadena (eslabones que se recolocan en cada set*)
  const gE = uvMetros(new THREE.TorusGeometry(0.0062, 0.0017, 6, 16), TAU * 0.009, TAU * 0.0017, 0.5); gE.scale(1.45, 1, 1);
  const links = []; for (let i = 0; i < NL; i++) links.push(add(gE, mCad));
  const down = V(0, -1, 0);

  // ---------------- estado
  const P = {
    G, inner, nut, pin, links, materials: { mTubo, mRosca, mTuerca, mInt, mPin, mPlacaA, mPlacaB },
    pinLocal: V(), nutLocal: V(), outerLocal: V(0, 0.8, 0), innerLocal: V(), plateBottomLocal: V(0, PT / 2, 0), plateTopLocal: V(), length: 0,
    hole: 0, pinY: 0, nutY: 0, nutAngle: 0, pinK: 0,
  };
  const tmpA = V(), tmpB = V(), tmpC = V(), pts = Array.from({ length: 64 }, () => V());
  function bez(t, o) { const u = 1 - t; return o.set(0, 0, 0).addScaledVector(tmpA, u * u).addScaledVector(tmpC, 2 * u * t).addScaledVector(tmpB, t * t); }
  function cadena() {
    tmpA.set(RO + 0.0062 + 0.0045, YC, 0);                  // dentro del ojal
    tmpB.copy(PINA).add(pin.position);
    const Lc = NL * PC * 0.97, D = tmpA.distanceTo(tmpB), mid = tmpA.clone().add(tmpB).multiplyScalar(0.5);
    const largo = s => { tmpC.copy(mid).addScaledVector(down, s); let l = 0; const p = V(), q = bez(0, V()); for (let i = 1; i <= 24; i++) { bez(i / 24, p); l += p.distanceTo(q); q.copy(p); } return l; };
    let lo = 0, hi = Lc; if (D < Lc) for (let it = 0; it < 22; it++) { const m = (lo + hi) / 2; if (largo(m) < Lc) lo = m; else hi = m; }
    tmpC.copy(mid).addScaledVector(down, D < Lc ? lo : 0);
    const ang = P.nutAngle + Math.PI / 2, dx = Math.cos(ang), dz = -Math.sin(ang);
    for (let i = 0; i < pts.length; i++) {                  // la curva, apartada del tubo, de la tuerca y de sus brazos
      const p = bez(i / (pts.length - 1), pts[i]), rho = Math.hypot(p.x, p.z);
      const enT = p.y > P.nutY - h - 0.012 && p.y < P.nutY + h + 0.006;
      const rmin = enT ? 0.0485 + 0.0075 : p.y < LO + 0.01 && p.y > PT ? (p.y > YT0 ? RC : RO) + 0.0075 : 0;
      if (rho < rmin) { if (rho < 1e-6) p.x = rmin; else { p.x *= rmin / rho; p.z *= rmin / rho; } }
      for (const s of [1, -1]) {
        const al = s * (p.x * dx + p.z * dz), lat = s * (-p.x * dz + p.z * dx);
        if (al > 0.03 && al < 0.16 && Math.abs(p.y - (P.nutY - 0.003 + (al - 0.032) * Math.tan(TILT))) < 0.02 && Math.abs(lat) < 0.017) {
          const nl = (lat >= 0 ? 0.017 : -0.017); p.x += s * (-dz) * (nl - lat); p.z += s * dx * (nl - lat);
        }
      }
    }
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const nP = tmpB.clone().sub(tmpA).cross(down); if (nP.lengthSq() < 1e-8) nP.set(0, 0, 1); nP.normalize();
    const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4();
    let j = 1;
    links.forEach((k, i) => {
      const s = Math.min((i + 0.5) * PC, cum[cum.length - 1] - 1e-6); while (j < cum.length - 1 && cum[j] < s) j++;
      const f = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
      k.position.copy(pts[j - 1]).lerp(pts[j], f);
      X.copy(pts[j]).sub(pts[j - 1]).normalize();
      Z.copy(nP).addScaledVector(X, -nP.dot(X)).normalize(); if (i % 2) Z.crossVectors(X, Z).normalize();
      Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); k.quaternion.setFromRotationMatrix(M);
    });
  }
  function anclajes() {
    const L = P.length;
    P.pinLocal.set(0, P.pinY, 0); P.nutLocal.set(0, P.nutY, 0); P.plateTopLocal.set(0, L - PT / 2, 0);
    const y0 = LO + 0.02, y1 = L - PT - 0.02, ym = (y0 + y1) / 2;          // agujero libre más centrado en lo que asoma del tubo interior
    let best = ym, bd = 1e9; for (let k = 0; k < NH; k++) { const y = L - D0 - k * DH; if (y > y0 && y < y1 && Math.abs(y - ym) < bd) { bd = Math.abs(y - ym); best = y; } }
    P.innerLocal.set(0, best, 0);
  }
  P.setLength = L => {
    L = cl(L, LMIN, LMAX); P.length = L; inner.position.y = L;
    for (const m of [mInt, mIntDentro, mIntPared]) m.userData.U.uO.value.x = LO - L;    // boca del tubo exterior (marco del interior)
    const k = cl(Math.ceil((L - D0 - YP1) / DH - 1e-6), 0, NH - 1); P.hole = k;
    P.pinY = cl(L - D0 - k * DH, YP0, YP1); P.nutY = P.pinY - RP - h;
    pin.position.set(PULL * P.pinK, P.pinY, 0); nut.position.y = P.nutY;
    anclajes(); cadena(); return P;
  };
  P.setNut = a => { P.nutAngle = a; nut.rotation.y = a + Math.PI / 2; cadena(); return P; };
  P.setPin = k => { P.pinK = cl(k); pin.position.x = PULL * P.pinK; cadena(); return P; };
  P.setDown = v => { down.copy(v).normalize(); cadena(); return P; };
  P.setDownWorld = (w = V(0, -1, 0)) => { G.updateWorldMatrix(true, false); const q = new THREE.Quaternion(); G.getWorldQuaternion(q); return P.setDown(w.clone().applyQuaternion(q.invert())); };
  P.setNut(0); P.setLength(opts.length ?? 2.6);
  P.tris = meshes.reduce((s, m) => s + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
  return P;
}
