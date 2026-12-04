// CAMILLAS DE CARRETERA para «¿Sabrías diferenciar estos tipos de camillas?» (Bomberados). three.js r170. METROS.
// Tres dispositivos de rescate hechos para primeros planos (1,5–3 m) y planos medios (8–15 m), y el coche del accidente:
//   import * as R from '../../../bomberados/plantillas/realismo/realismo.js';   await R.cargarCuerpos();
//   import { makePalas, makeTablero, makeJota, makeCoche } from './camillas_carretera.js';
//   const P = makePalas(R, { paciente: true });  scene.add(P.G);  P.set({ abrir: 1 });   // 1 separadas … 0 cerradas
//   const T = makeTablero(R, { paciente: true, inmovilizador: true });  scene.add(T.G);   // T.columnaLocal: la columna
//   const J = makeJota(R, {});  J.set({ entrar: 0.6 });                                    // por la puerta del coche
//   const C = makeCoche(R, {});  scene.add(C.G);  C.set({ puerta: 1 });                  // conductor sentado, morro en la bionda
//   const J = makeJota(R, { dentro: C.jotaPose.dentro, radio: C.jotaPose.radio });        // la Jota por la puerta del coche:
//   C.G.add(J.G); J.G.position.copy(C.jotaPose.pos); J.G.quaternion.copy(C.jotaPose.quat); J.set({ entrar: 1 });
//   // la bionda de la escena: su cara (las crestas, a 0,6 m de alto) en el plano de C.biondaLocal con normal C.biondaNormal
//   await R.listo();
// Marcos locales (todos con Y hacia arriba y el suelo en y = 0):
//   PALAS y TABLERO: origen en el suelo, en el centro del aparato; la CABEZA hacia +X; el ancho en Z; el herido boca arriba
//   (la cara hacia +Y; su izquierda hacia +Z).
//   JOTA: origen en la «boca» (el punto del umbral de la puerta por donde pasa la tabla, en la cara de abajo); entra hacia +X.
//   COCHE: el de coche_ev.js (morro hacia +X, ancho en Z, la puerta del conductor en −Z: conducción a la izquierda, como en
//   España; el suelo en y = 0, el origen en el centro de la planta). 4,55 × 1,83 × 1,50 m, batalla 2,80 m.
// Fuentes de las medidas (solo texto, sin marcas): camilla de palas de aluminio tipo «Model 65» (165–201 cm, 43 cm de
// ancho, ≈ 6 cm de alto, se separa por la cabeza y por los pies, 3 cinchas de nailon con hebilla metálica); tablero espinal
// de polietileno de 184 × 44,5 × 5 cm con 16 asas; tabla de rescate «Jota» (tabla CURVA de tablero marino fenólico, 183 ×
// 43 × 1,8 cm, 5,5 kg, asas con hueco para las cinchas, pensada para sacar al herido del coche sin cortar techo ni puertas).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const V2 = (a, b = a) => new THREE.Vector2(a, b);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const n3 = (x, y, z) => V(x, y, z).normalize();
const TAU = Math.PI * 2;
const sombras = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const triangulos = o => { let n = 0; o.traverse(m => { if (m.isMesh && m.visible !== false && m.geometry) { const g = m.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; n += m.isInstancedMesh ? t * m.count : t; } }); return Math.round(n); };

// ================================================================== TEXTURAS (una vez por página)
function lienzo(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function normalDe(w, h, alt, k = 2) {     // alt(ctx, w, h) dibuja la altura en gris → mapa de normales (se repite)
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); alt(x, w, h);
  const src = x.getImageData(0, 0, w, h).data, im = x.createImageData(w, h), H = (X, Y) => src[(((Y + h) % h) * w + ((X + w) % w)) * 4] / 255;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const nx = -(H(X + 1, Y) - H(X - 1, Y)) * k, ny = (H(X, Y + 1) - H(X, Y - 1)) * k, l = Math.hypot(nx, ny, 1), i = (Y * w + X) * 4;
    im.data[i] = (nx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function alturaANormal(H, w, h, k) {       // Float32Array de alturas (se repite) → DataTexture de normales
  const d = new Uint8Array(w * h * 4), A = (X, Y) => H[((Y + h) % h) * w + ((X + w) % w)];
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const nx = -(A(X + 1, Y) - A(X - 1, Y)) * k, ny = -(A(X, Y + 1) - A(X, Y - 1)) * k, l = Math.hypot(nx, ny, 1), i = (Y * w + X) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  return dataTex(d, w, h);
}
function dataTex(d, w, h) {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function vnoise(W, H, px, py, seed, out, amp) {          // ruido de valor periódico sumado a out
  const L = new Float32Array(px * py); for (let i = 0; i < L.length; i++) L[i] = rnd(seed * 31.7 + i * 1.37);
  for (let y = 0; y < H; y++) {
    const fy = y / H * py, j0 = Math.floor(fy), t = fy - j0, sy = t * t * (3 - 2 * t), r0 = (j0 % py) * px, r1 = ((j0 + 1) % py) * px;
    for (let x = 0; x < W; x++) {
      const fx = x / W * px, i0 = Math.floor(fx) % px, u = fx - Math.floor(fx), sx = u * u * (3 - 2 * u), i1 = (i0 + 1) % px;
      const a = L[r0 + i0], b = L[r0 + i1], c = L[r1 + i0], e = L[r1 + i1];
      out[y * W + x] += amp * (a + (b - a) * sx + (c - a + (e - c - b + a) * sx) * sy);
    }
  }
}
function fbm(W, H, px, py, oct, seed) { const o = new Float32Array(W * H); let a = 1; for (let k = 0; k < oct; k++, a *= 0.5) vnoise(W, H, px << k, py << k, seed + k * 17, o, a); return norm01(o); }
function norm01(a) { let mn = 1e9, mx = -1e9; for (const v of a) { if (v < mn) mn = v; if (v > mx) mx = v; } for (let i = 0; i < a.length; i++) a[i] = (a[i] - mn) / (mx - mn + 1e-9); return a; }

// RUIDO 512² (se repite): R grano fino · G variación media (0,66–1: rugosidad) · B manchas grandes (suciedad) · A rayas
let _ruido = null;
function texRuido() {
  if (_ruido) return _ruido;
  const N = 512, fino = fbm(N, N, 64, 64, 3, 1), medio = fbm(N, N, 6, 6, 4, 2), man = fbm(N, N, 4, 4, 5, 3);
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  for (let i = 0; i < 700; i++) {        // rayas: trazos finos, casi rectos, de longitudes muy distintas (se repiten en los bordes)
    const v = Math.round(255 * (0.25 + 0.75 * rnd(i * 4.1 + 11))), x0 = rnd(i * 2.3 + 1) * N, y0 = rnd(i * 5.9 + 2) * N;
    const ang = (rnd(i * 3.3 + 4) < 0.6 ? 0 : rnd(i * 1.9 + 6) * Math.PI) + (rnd(i * 1.7) - 0.5) * 0.4, len = 4 + 140 * rnd(i * 7.3 + 9) ** 2.2;
    g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.5 + 1.6 * rnd(i * 8.1 + 3) ** 3;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x0 + dx + Math.cos(ang) * len, y0 + dy + Math.sin(ang) * len); g.stroke(); }
  }
  const ra = g.getImageData(0, 0, N, N).data, d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = fino[i] * 255; d[i * 4 + 1] = (0.66 + 0.34 * medio[i]) * 255; d[i * 4 + 2] = man[i] * 255; d[i * 4 + 3] = ra[i * 4]; }
  return (_ruido = dataTex(d, N, N));
}
const rep = (t, a, b = a) => { const c = t.clone(); c.repeat.set(a, b); c.needsUpdate = true; return c; };

// TRAMA de la cincha de nailon (u a lo largo, v a lo ancho; una baldosa = 2 cm × 2 cm): hilos de urdimbre en sarga
let _trama = null;
function texTrama() {
  if (_trama) return _trama;
  const W = 256, H = 256, A = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H * 26, u = x / W * 13, hilo = 0.5 - 0.5 * Math.cos(TAU * v), sarga = 0.5 + 0.5 * Math.sin(TAU * (u + Math.floor(v) * 0.25));
    A[y * W + x] = hilo * (0.55 + 0.45 * sarga) + 0.06 * rnd(x * 7 + y * 131);
  }
  return (_trama = alturaANormal(A, W, H, 5));
}
// GRANO de plástico inyectado / goma
let _grano = null;
function texGrano() {
  return _grano || (_grano = normalDe(256, 256, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = Math.floor(90 + rnd(i * 1.7) * 80); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(rnd(i * 3.1) * w, rnd(i * 5.3) * h, 0.8 + rnd(i * 7.7) * 1.6, 0, 6.3); x.fill(); }
  }, 1.4));
}
// CEPILLADO del aluminio: vetas a lo largo de u (para la rugosidad)
let _cep = null;
function texCepillado() {
  if (_cep) return _cep;
  const W = 512, H = 128, A = fbm(W, H, 2, 64, 3, 41), d = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { const v = 150 + 90 * A[i]; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  return (_cep = dataTex(d, W, H));
}

// ================================================================== MATERIALES con desgaste (UV en metros)
// Suciedad en manchas, rayas claras, polvo de la carretera y variación de rugosidad, todo de la misma textura de ruido.
// o: sucio, rayas, escala (baldosas por metro), polvo, colRaya, rRaya (rugosidad de la raya), mRaya (metal de la raya)
function desgaste(m, o = {}) {
  const U = {
    tRu: { value: texRuido() }, uD: { value: new THREE.Vector4(o.sucio ?? 0.35, o.rayas ?? 0.3, o.escala ?? 2.5, o.polvo ?? 0.12) },
    uCR: { value: new THREE.Color(o.colRaya ?? 0xffffff) }, uR: { value: V2(o.rRaya ?? 0.6, o.mRaya ?? -1) },
  };
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUd;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUd = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRu; uniform vec4 uD; uniform vec3 uCR; uniform vec2 uR; varying vec2 vUd;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 dR1 = texture2D( tRu, vUd * uD.z );
        vec4 dR2 = texture2D( tRu, vUd * uD.z * 0.173 + vec2( 0.31, 0.67 ) );
        float dSucio = smoothstep( 0.45, 0.95, dR2.b ) * uD.x;
        float dRaya = smoothstep( 0.35, 0.8, dR1.a ) * uD.y;
        float dPolvo = uD.w * smoothstep( 0.25, 0.85, dR2.g * 1.2 - 0.2 + 0.3 * dR1.r );
        diffuseColor.rgb *= ( 0.93 + 0.14 * dR1.r ) * ( 1.0 - 0.5 * dSucio );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.36, 0.34, 0.31 ), dPolvo * 0.55 );
        diffuseColor.rgb = mix( diffuseColor.rgb, uCR, dRaya * 0.6 );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp( roughnessFactor * ( 0.82 + 0.36 * dR1.g ) + 0.3 * dSucio + 0.25 * dPolvo, 0.04, 1.0 );
        roughnessFactor = mix( roughnessFactor, uR.x, dRaya );`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix( metalnessFactor, uR.y < 0.0 ? metalnessFactor : uR.y, dRaya );
        metalnessFactor *= 1.0 - 0.7 * dPolvo;`);
  };
  m.customProgramCacheKey = () => 'ccDesg';
  m.userData.desgaste = U;
  return m;
}
const M = {};      // materiales compartidos (se crean una vez)
function mats() {
  if (M.ok) return M;
  const ru = texRuido(), cep = texCepillado(), gr = texGrano();
  // aluminio de las palas: chapa satinada (granallada), rayada y algo sucia; el larguero, extruido y algo más pulido
  M.alu = desgaste(new THREE.MeshStandardMaterial({ color: 0x62676e, metalness: 1, roughness: 0.56, roughnessMap: rep(cep, 6, 1), bumpMap: rep(ru, 9), bumpScale: 0.25 }), { sucio: 0.65, rayas: 0.45, escala: 3, polvo: 0.03, colRaya: 0xb4b8bc, rRaya: 0.32 });
  M.aluTubo = desgaste(new THREE.MeshStandardMaterial({ color: 0x959aa1, metalness: 1, roughness: 0.4, roughnessMap: rep(cep, 8, 1), bumpMap: rep(ru, 12), bumpScale: 0.2 }), { sucio: 0.4, rayas: 0.5, escala: 3.5, polvo: 0.03, colRaya: 0xd5d8dc, rRaya: 0.26 });
  M.aluOsc = new THREE.MeshStandardMaterial({ color: 0x8e9399, metalness: 1, roughness: 0.42 });
  // fundición de aluminio (cierres): poro fino y más mate
  M.fundicion = desgaste(new THREE.MeshStandardMaterial({ color: 0x7c8187, metalness: 1, roughness: 0.6, normalMap: rep(gr, 40), normalScale: V2(0.5) }), { sucio: 0.5, rayas: 0.35, escala: 6, polvo: 0.04, colRaya: 0xc0c4c8, rRaya: 0.35 });
  M.acero = new THREE.MeshStandardMaterial({ color: 0xa4a8ad, metalness: 1, roughness: 0.32, bumpMap: rep(ru, 30), bumpScale: 0.05 });
  M.cromo = desgaste(new THREE.MeshStandardMaterial({ color: 0xb4b8bd, metalness: 1, roughness: 0.24 }), { sucio: 0.35, rayas: 0.45, escala: 25, polvo: 0.0, colRaya: 0xe0e3e6, rRaya: 0.35 });
  // zamak satinado de las hebillas (base) y acero estampado de las lengüetas
  M.zamak = desgaste(new THREE.MeshStandardMaterial({ color: 0x7e8389, metalness: 1, roughness: 0.46, bumpMap: rep(ru, 40), bumpScale: 0.06 }), { sucio: 0.45, rayas: 0.5, escala: 30, polvo: 0.0, colRaya: 0xc8cbcf, rRaya: 0.3 });
  M.goma = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.78, normalMap: rep(gr, 30), normalScale: V2(0.6) });
  M.plasNegro = desgaste(new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.55, normalMap: rep(gr, 25), normalScale: V2(0.35) }), { sucio: 0.3, rayas: 0.4, escala: 4, polvo: 0.15, colRaya: 0x5a5d62, rRaya: 0.7 });
  M.plasRojo = desgaste(new THREE.MeshStandardMaterial({ color: 0xb3150f, roughness: 0.42, normalMap: rep(gr, 25), normalScale: V2(0.25) }), { sucio: 0.25, rayas: 0.35, escala: 4, polvo: 0.08, colRaya: 0xe8b0a8, rRaya: 0.6 });
  M.agujero = new THREE.MeshBasicMaterial({ color: 0x060606 });
  M.ok = true;
  return M;
}
// cincha de nailon: trama, algo de brillo, color
const _cinchas = {};
function matCincha(color = 0x17181a) {
  if (_cinchas[color]) return _cinchas[color];
  const m = desgaste(new THREE.MeshStandardMaterial({ color, roughness: 0.62, normalMap: rep(texTrama(), 50, 50), normalScale: V2(0.85), side: THREE.DoubleSide }), { sucio: 0.35, rayas: 0.0, escala: 5, polvo: 0.25 });
  return (_cinchas[color] = m);
}

// ================================================================== GEOMETRÍA: barridos, cintas, espejos
// barrido de un perfil 2D cerrado [[a, b], …] (a a lo ancho, b hacia «arriba») por una polilínea; arriba fija el giro.
// tapas: cierra los extremos. uv: u = metros a lo largo, v = metros por el perfil.
function barrido(pts, perfil, o = {}) {
  const per = typeof perfil === 'function' ? perfil : () => perfil;
  const up = o.arriba || V(0, 1, 0), n = pts.length, m = per(0, 0).length, P = [], UV = [], I = [];
  let s = 0;
  for (let i = 0; i < n; i++) {
    const T = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const vv = up.clone().addScaledVector(T, -up.dot(T)).normalize(), uu = new THREE.Vector3().crossVectors(vv, T);
    if (i) s += pts[i].distanceTo(pts[i - 1]);
    const L = per(i / (n - 1), i); let acc = 0;
    for (let j = 0; j <= m; j++) {
      const q = L[j % m]; if (j) acc += Math.hypot(q[0] - L[j - 1][0], q[1] - L[(j - 1)][1]);
      P.push(pts[i].x + uu.x * q[0] + vv.x * q[1], pts[i].y + uu.y * q[0] + vv.y * q[1], pts[i].z + uu.z * q[0] + vv.z * q[1]);
      UV.push(s, acc);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  if (o.tapas !== false) for (const [i, sg] of [[0, -1], [n - 1, 1]]) {
    const L = per(i / (n - 1), i), c = L.reduce((a, q) => [a[0] + q[0] / m, a[1] + q[1] / m], [0, 0]), base = P.length / 3;
    const T = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const vv = up.clone().addScaledVector(T, -up.dot(T)).normalize(), uu = new THREE.Vector3().crossVectors(vv, T);
    P.push(pts[i].x + uu.x * c[0] + vv.x * c[1], pts[i].y + uu.y * c[0] + vv.y * c[1], pts[i].z + uu.z * c[0] + vv.z * c[1]); UV.push(0, 0);
    for (let j = 0; j < m; j++) { P.push(pts[i].x + uu.x * L[j][0] + vv.x * L[j][1], pts[i].y + uu.y * L[j][0] + vv.y * L[j][1], pts[i].z + uu.z * L[j][0] + vv.z * L[j][1]); UV.push(L[j][0], L[j][1]); }
    for (let j = 0; j < m; j++) { const a = base + 1 + j, b = base + 1 + (j + 1) % m; if (sg > 0) I.push(base, a, b); else I.push(base, b, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I); g.computeVertexNormals();
  if (o.costura !== false) suavizarCostura(g, n, m);
  return g;
}
function suavizarCostura(g, n, m) {     // la costura del perfil (j = 0 y j = m) comparte normal
  const N = g.attributes.normal;
  for (let i = 0; i < n; i++) { const a = i * (m + 1), b = a + m; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
}
// perfil de rectángulo redondeado (ancho a, alto b, radio r), en sentido antihorario
function rectRed(a, b, r, nA = 4) {
  const L = [], cx = a / 2 - r, cy = b / 2 - r;
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, Math.PI * 1.5]])
    for (let k = 0; k <= nA; k++) { const t = a0 + k / nA * Math.PI / 2; L.push([sx * cx + r * Math.cos(t), sy * cy + r * Math.sin(t)]); }
  return L;
}
// la misma geometría reflejada en Z (las caras siguen mirando hacia fuera)
function espejoZ(g) {
  g = g.clone(); g.scale(1, 1, -1);
  if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.index.needsUpdate = true; }
  else for (const k in g.attributes) { const A = g.attributes[k], s = A.itemSize, arr = A.array; for (let i = 0; i < A.count; i += 3) for (let c = 0; c < s; c++) { const t = arr[(i + 1) * s + c]; arr[(i + 1) * s + c] = arr[(i + 2) * s + c]; arr[(i + 2) * s + c] = t; } A.needsUpdate = true; }
  return g;
}
// CINTA (cincha) con grosor por una polilínea: normales «fuera» por punto; ancho a lo largo de b = t × n
function cinta(pts, nrm, ancho, grosor = 0.0018) {
  const n = pts.length, P = [], UV = [], I = [], hw = ancho / 2, ht = grosor / 2;
  let s = 0;
  const filas = [[-hw, ht], [hw, ht], [hw, -ht], [-hw, -ht]];       // arriba (2), abajo (2): cuatro caras
  for (let i = 0; i < n; i++) {
    const T = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const N = nrm[i].clone().addScaledVector(T, -nrm[i].dot(T)).normalize(), B = new THREE.Vector3().crossVectors(T, N);
    if (i) s += pts[i].distanceTo(pts[i - 1]);
    for (let f = 0; f < 4; f++) { const [a, b] = filas[f], [c, d] = filas[(f + 1) % 4]; for (const [x, y] of [[a, b], [c, d]]) { P.push(pts[i].x + B.x * x + N.x * y, pts[i].y + B.y * x + N.y * y, pts[i].z + B.z * x + N.z * y); UV.push(s, (x + hw)); } }
  }
  for (let i = 0; i < n - 1; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2, b = a + 8; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
// remuestrea una polilínea a paso fijo (y suaviza las esquinas con Catmull-Rom)
function remuestrear(pts, paso, tension = 0.5) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal', tension), L = c.getLength(), n = Math.max(2, Math.ceil(L / paso));
  return c.getSpacedPoints(n);
}
// envolvente convexa superior de [s, h] (s creciente): lo que hace una cincha tensa sobre un cuerpo
function cascoSuperior(S, H) {
  const k = [];
  for (let i = 0; i < S.length; i++) {
    while (k.length >= 2) { const a = k[k.length - 2], b = k[k.length - 1]; if ((S[b] - S[a]) * (H[i] - H[a]) - (H[b] - H[a]) * (S[i] - S[a]) >= 0) k.pop(); else break; }
    k.push(i);
  }
  const out = new Float32Array(S.length);
  for (let j = 0; j < k.length - 1; j++) { const a = k[j], b = k[j + 1]; for (let i = a; i <= b; i++) out[i] = H[a] + (H[b] - H[a]) * (S[i] - S[a]) / ((S[b] - S[a]) || 1); }
  return out;
}

// ================================================================== PERSONAS: pose, malla horneada, medidas
const RG = { head: 0, neck: 1, torso: 2, uarm: 3, farm: 4, hand: 5, thigh: 6, shin: 7, foot: 8, eye: 9 };
// posiciones (y normales) con la piel ya deformada por los huesos, en el marco del cuerpo (P.mesh = P.G)
function matricesPiel(P) {      // matriz de cada hueso: reposo → pose (en el marco del cuerpo)
  const m = P.mesh; P.G.updateMatrixWorld(true);
  const inv = m.matrixWorld.clone().invert(), sk = m.skeleton;
  return sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld).multiply(sk.boneInverses[i]).multiply(m.bindMatrix));
}
function piel(P, rest = null) {   // rest: posiciones de reposo distintas (p. ej. la cabeza sin el pelo del kit)
  const m = P.mesh, E = matricesPiel(P).map(e => e.elements);
  const g = m.geometry, n = g.attributes.position.count, P0 = rest || g.attributes.position.array, N0 = g.attributes.normal.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; const px = P0[i * 3], py = P0[i * 3 + 1], pz = P0[i * 3 + 2], qx = N0[i * 3], qy = N0[i * 3 + 1], qz = N0[i * 3 + 2];
    for (let k = 0; k < 4; k++) {
      const w = sw[i * 4 + k]; if (!w) continue; const e = E[si[i * 4 + k]];
      x += w * (e[0] * px + e[4] * py + e[8] * pz + e[12]); y += w * (e[1] * px + e[5] * py + e[9] * pz + e[13]); z += w * (e[2] * px + e[6] * py + e[10] * pz + e[14]);
      a += w * (e[0] * qx + e[4] * qy + e[8] * qz); b += w * (e[1] * qx + e[5] * qy + e[9] * qz); c += w * (e[2] * qx + e[6] * qy + e[10] * qz);
    }
    const l = Math.hypot(a, b, c) || 1; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor[i * 3] = a / l; nor[i * 3 + 1] = b / l; nor[i * 3 + 2] = c / l;
  }
  return { pos, nor };
}
// reg de cada vértice de la malla vestida (los vértices nuevos de los cortes heredan el del vértice más cercano en índice)
function regiones(P) {
  if (P._reg) return P._reg;
  const n = P.mesh.geometry.attributes.position.count, r = new Uint8Array(n), C = P.C;
  for (let i = 0; i < n; i++) r[i] = i < C.nv ? C.reg[i] : 255;
  // vértices de los cortes: región del vértice original más cercano en posición de reposo
  const pos = P.mesh.geometry.attributes.position.array;
  for (let i = C.nv; i < n; i++) {
    let best = 1e9, bi = 0; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (let j = 0; j < C.nv; j += 7) { const d = (C.pos[j * 3] - x) ** 2 + (C.pos[j * 3 + 1] - y) ** 2 + (C.pos[j * 3 + 2] - z) ** 2; if (d < best) { best = d; bi = j; } }
    r[i] = C.reg[bi];
  }
  return (P._reg = r);
}
// PELO CON EL BORDE LIMPIO. El kit reparte pelo / piel por triángulos y empuja el pelo hacia fuera: de cerca se ve un borde
// en sierra con islas de piel, y la oreja pintada de pelo. Aquí la cabeza se rehace: la superficie sin ropa + un grosor de pelo
// que crece desde la línea del nacimiento (frente, sienes, patillas, por encima de la oreja, nuca), y el color se decide por
// píxel: los triángulos de la cabeza se pintan dos veces con materiales complementarios que descartan según el peso del pelo.
const _tablaPelo = {
  corto: [[0, -0.066], [0.55, -0.07], [0.95, -0.08], [1.2, -0.092], [1.4, -0.105], [1.48, -0.138], [1.57, -0.14], [1.64, -0.092], [1.95, -0.088], [2.12, -0.112], [2.38, -0.165], [2.75, -0.186], [Math.PI, -0.194]],
  largo: [[0, -0.06], [0.55, -0.066], [0.95, -0.082], [1.12, -0.12], [1.22, -0.26], [Math.PI, -0.26]],
};
function lineaPelo(tab, th) { for (let i = 0; i < tab.length - 1; i++) if (th <= tab[i + 1][0]) return mix(tab[i][1], tab[i + 1][1], sm(tab[i][0], tab[i + 1][0], th)); return tab[tab.length - 1][1]; }
function distPelo(I, x, y, z, largo) {      // posición de reposo sin ropa → distancia (m) a la línea del pelo (+ pelo, − piel)
  const X = Math.abs(x), Y = y - I.top, th = Math.atan2(X, z - I.cz + 0.056);
  const ruido = 0.0025 * Math.sin(x * 110 + z * 60 + 1.3) + 0.0015 * Math.sin(z * 150 - x * 70);
  return Y - lineaPelo(_tablaPelo[largo ? 'largo' : 'corto'], th) + ruido;
}
function pesoPelo(I, x, y, z, largo) { return sm(-0.011, 0.011, distPelo(I, x, y, z, largo)); }      // 0 piel … 1 pelo
function conDescarte(m0, pelo) {
  const m1 = m0.clone(), prev = m0.onBeforeCompile, key0 = m0.customProgramCacheKey ? m0.customProgramCacheKey() : '';
  m1.onBeforeCompile = (s, r) => {
    if (prev) prev.call(m0, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPelo; varying float vPelo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPelo = aPelo;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPelo;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif ( vPelo ${pelo ? '<' : '>='} 0.5 ) discard;`);
  };
  m1.customProgramCacheKey = () => key0 + (pelo ? '|pelo1' : '|pelo0');
  return m1;
}
function prepararPelo(P) {
  const m = P.mesh, g = m.geometry, C = P.C, I = P.info, R = regiones(P), n = g.attributes.position.count;
  const D = g.attributes.position.array, mats = Array.isArray(m.material) ? m.material : [m.material], idx = g.index.array, nt = idx.length / 3;
  const triMat = new Int16Array(nt).fill(-1);
  for (const gr of g.groups) for (let t = gr.start / 3; t < (gr.start + gr.count) / 3; t++) triMat[t] = gr.materialIndex;
  // material del pelo (el de la coronilla) y de la piel (el de la punta de la nariz)
  let iTop = -1, yTop = -1e9, iNar = -1, zNar = -1e9;
  for (let i = 0; i < C.nv; i++) if (R[i] === RG.head) { if (C.pos[i * 3 + 1] > yTop) { yTop = C.pos[i * 3 + 1]; iTop = i; } if (C.pos[i * 3 + 2] > zNar) { zNar = C.pos[i * 3 + 2]; iNar = i; } }
  let mPelo = -1, mPiel = -1, largo = false;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; if (v === iTop && mPelo < 0) mPelo = triMat[t]; if (v === iNar && mPiel < 0) mPiel = triMat[t]; }
  if (mPelo < 0 || mPiel < 0 || mPelo === mPiel) return null;
  for (let t = 0; t < nt && !largo; t++) if (triMat[t] === mPelo) for (let k = 0; k < 3; k++) if (R[idx[t * 3 + k]] === RG.neck) largo = true;
  // posición de reposo SIN el grosor del kit: los vértices originales, del cuerpo desnudo; los de los cortes, proyectados
  const rest = new Float32Array(D), w = new Float32Array(n), wl = new Float32Array(n), grosor = new Float32Array(n), esCab = new Uint8Array(n), orig = [];
  for (let i = 0; i < C.nv; i++) if (R[i] === RG.head) orig.push(i);
  for (let i = 0; i < n; i++) {
    if (R[i] !== RG.head) continue;
    esCab[i] = 1;
    if (i < C.nv) { rest[i * 3] = C.pos[i * 3]; rest[i * 3 + 1] = C.pos[i * 3 + 1]; rest[i * 3 + 2] = C.pos[i * 3 + 2]; }
    else {
      let best = 1e9, bk = orig[0];
      for (const k of orig) { const d = (D[k * 3] - D[i * 3]) ** 2 + (D[k * 3 + 1] - D[i * 3 + 1]) ** 2 + (D[k * 3 + 2] - D[i * 3 + 2]) ** 2; if (d < best) { best = d; bk = k; } }
      const nx = C.nor[bk * 3], ny = C.nor[bk * 3 + 1], nz = C.nor[bk * 3 + 2], e = (D[i * 3] - C.pos[bk * 3]) * nx + (D[i * 3 + 1] - C.pos[bk * 3 + 1]) * ny + (D[i * 3 + 2] - C.pos[bk * 3 + 2]) * nz;
      rest[i * 3] = D[i * 3] - nx * e; rest[i * 3 + 1] = D[i * 3 + 1] - ny * e; rest[i * 3 + 2] = D[i * 3 + 2] - nz * e;
    }
    const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], Y = y - I.top;
    const d = distPelo(I, x, y, z, largo); w[i] = sm(-0.011, 0.011, d); wl[i] = 0.5 + d / 0.022;   // wl: para el corte por píxel
    grosor[i] = w[i] * (largo ? 0.005 + 0.011 * sm(-0.13, -0.02, Y) : 0.0022 + 0.0068 * sm(-0.13, -0.035, Y));
  }
  // índices: lo que no es cabeza sigue en su grupo; en la cabeza, el triángulo todo de pelo va al pelo, el todo de piel a la
  // piel y solo los que cruzan la línea del nacimiento se pintan dos veces (pelo y piel con descarte por píxel)
  const porMat = mats.map(() => []), cabP = [], cabS = [];
  for (let t = 0; t < nt; t++) {
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], mi = triMat[t];
    if ((mi === mPelo || mi === mPiel) && esCab[a] && esCab[b] && esCab[c]) {
      const np = (w[a] >= 0.5) + (w[b] >= 0.5) + (w[c] >= 0.5);
      if (np > 0) cabP.push(a, b, c);
      if (np < 3) cabS.push(a, b, c);
    } else porMat[mi].push(a, b, c);
  }
  const out = [], groups = []; let o = 0;
  porMat.forEach((L, mi) => { if (!L.length) return; for (const v of L) out.push(v); groups.push({ start: o, count: L.length, materialIndex: mi }); o += L.length; });
  for (const [mi, L] of [[mats.length, cabP], [mats.length + 1, cabS]]) { for (const v of L) out.push(v); groups.push({ start: o, count: L.length, materialIndex: mi }); o += L.length; }
  return { rest, w, wl, grosor, esCab, index: new THREE.BufferAttribute(new Uint32Array(out), 1), groups, mats: [...mats, conDescarte(mats[mPelo], true), conDescarte(mats[mPiel], false)], mPiel, largo };
}
// sustituye la malla con huesos por una malla fija con la pose horneada (más barata y se puede retocar: apoyos, contacto)
function hornear(P) {
  const pe = prepararPelo(P), m = P.mesh, g = m.geometry, geo = new THREE.BufferGeometry();
  const { pos, nor } = piel(P, pe ? pe.rest : null);
  if (pe) for (let i = 0; i < pe.esCab.length; i++) if (pe.esCab[i]) { const t = pe.grosor[i]; pos[i * 3] += nor[i * 3] * t; pos[i * 3 + 1] += nor[i * 3 + 1] * t; pos[i * 3 + 2] += nor[i * 3 + 2] * t; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', g.attributes.uv); if (g.attributes.aBand) geo.setAttribute('aBand', g.attributes.aBand);
  if (pe) { geo.setAttribute('aPelo', new THREE.BufferAttribute(pe.wl, 1)); geo.setIndex(pe.index); geo.groups = pe.groups; }
  else { geo.setIndex(g.index); geo.groups = g.groups.map(x => ({ ...x })); }
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  const mats = pe ? pe.mats : m.material;
  const h = new THREE.Mesh(geo, mats); h.castShadow = h.receiveShadow = true; h.name = 'persona_horneada';
  m.visible = false; P.G.add(h); P.horneada = h; P.base = pos.slice(); P.pelo = pe;
  return h;
}
// ojos cerrados (inconsciente): el globo del ojo pasa a ser párpado (color de piel, algo más oscuro) y se hincha hasta el
// borde de los párpados (si no, se ve un hueco). El centro de cada globo, por mínimos cuadrados con las normales (esfera).
function cerrarOjos(P) {
  const mesh = P.horneada || P.mesh, arr = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const mPiel = P.pelo ? arr[P.pelo.mPiel] : arr.find(m => m && m.color && !m.normalMap && m !== arr.find(q => q && q.roughness < 0.2));
  arr.forEach((m, i) => { if (m && m.roughness !== undefined && m.roughness <= 0.2 && !m.normalMap) { const p = (mPiel || m).clone(); p.color.multiplyScalar(0.86); p.roughness = 0.55; arr[i] = p; } });
  if (!P.horneada) return;
  const R = regiones(P), g = P.horneada.geometry, pos = g.attributes.position.array, nor = g.attributes.normal.array;
  for (const lado of [1, -1]) {
    const I = []; for (let i = 0; i < R.length; i++) if (R[i] === RG.eye && Math.sign(P.base[i * 3]) === lado) I.push(i);
    if (I.length < 8) continue;
    const pm = V(), nm = V();
    for (const i of I) { pm.x += pos[i * 3]; pm.y += pos[i * 3 + 1]; pm.z += pos[i * 3 + 2]; nm.x += nor[i * 3]; nm.y += nor[i * 3 + 1]; nm.z += nor[i * 3 + 2]; }
    pm.divideScalar(I.length); nm.divideScalar(I.length);
    let sn = 0, sd = 0;
    for (const i of I) { const dx = pos[i * 3] - pm.x, dy = pos[i * 3 + 1] - pm.y, dz = pos[i * 3 + 2] - pm.z, ex = nor[i * 3] - nm.x, ey = nor[i * 3 + 1] - nm.y, ez = nor[i * 3 + 2] - nm.z; sn += dx * ex + dy * ey + dz * ez; sd += ex * ex + ey * ey + ez * ez; }
    const r = sd > 1e-9 ? sn / sd : 0.012, c = pm.clone().addScaledVector(nm, -r), k = P.ojoHinchado ?? 1.17;
    for (const i of I) for (let a = 0; a < 3; a++) pos[i * 3 + a] = c.getComponent(a) + (pos[i * 3 + a] - c.getComponent(a)) * k;
  }
  g.attributes.position.needsUpdate = true;
}
// el escote de la camiseta (piel del pecho en el torso) se tapa con la tela: con el collarín puesto, si no, asoma en picos
function cubrirEscote(P) {
  const h = P.horneada; if (!h || !P.pelo) return;
  const g = h.geometry, idx = g.index.array, R = regiones(P), mP = P.pelo.mPiel, cuenta = {};
  for (const gr of g.groups) { if (gr.materialIndex === mP) continue; let c = 0; for (let t = gr.start; t < gr.start + gr.count; t += 3) if (R[idx[t]] === RG.torso) c++; cuenta[gr.materialIndex] = (cuenta[gr.materialIndex] || 0) + c; }
  const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]; if (!top || !top[1]) return;
  const mCam = +top[0], L = new Map(), D = P.mesh.geometry.attributes.position.array, yN = P.rest.neck01.h.y + 0.03;
  const tapa = i => (R[i] === RG.torso || R[i] === RG.neck) && D[i * 3 + 1] < yN;
  for (const gr of g.groups) for (let t = gr.start; t < gr.start + gr.count; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const mi = gr.materialIndex === mP && tapa(a) && tapa(b) && tapa(c) ? mCam : gr.materialIndex;
    if (!L.has(mi)) L.set(mi, []); L.get(mi).push(a, b, c);
  }
  const out = [], groups = []; let o = 0;
  for (const [mi, arr] of L) { for (const v of arr) out.push(v); groups.push({ start: o, count: arr.length, materialIndex: mi }); o += arr.length; }
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); g.groups = groups;
}
// mano estirada: los dedos hacia «dir» y la palma hacia «palma» (marco del cuerpo); cierre = dedos algo doblados
function manoA(P, s, dir, palma, cierre = 0.25) {
  const sg = s === 'L' ? 1 : -1, r = P.rest, w = r[`wrist.${s}`], d0 = w.t.clone().sub(w.h).normalize();
  const p0 = new THREE.Vector3().crossVectors(r[`finger5-1.${s}`].h.clone().sub(r[`finger2-1.${s}`].h), d0).multiplyScalar(sg).normalize();
  const b0 = new THREE.Matrix4().makeBasis(d0, p0, d0.clone().cross(p0));
  const d1 = dir.clone().normalize(), p1 = palma.clone().addScaledVector(d1, -palma.dot(d1)).normalize();
  const b1 = new THREE.Matrix4().makeBasis(d1, p1, d1.clone().cross(p1));
  const q = new THREE.Quaternion().setFromRotationMatrix(b1.multiply(b0.clone().transpose()));
  P.bone[`wrist.${s}`].quaternion.copy(P._q(`wrist.${s}`).invert().multiply(q));
  P.puño(s, cierre);
}
const LIMBS = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
// medidas de una región sobre posiciones horneadas (marco del cuerpo): mínimo de z (espalda), etc.
function minZ(P, pos, regs, filtro = () => true) {
  const R = regiones(P); let m = 1e9;
  for (let i = 0; i < R.length; i++) if (regs.includes(R[i]) && filtro(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) && pos[i * 3 + 2] < m) m = pos[i * 3 + 2];
  return m;
}
// HERIDO TUMBADO BOCA ARRIBA, con las manos sobre el vientre, la cabeza apoyada y los talones en el suelo.
// Se posa de pie (marco del cuerpo: x su izquierda, y arriba, z adelante) y luego P.G se gira: cabeza → +X, cara → +Y.
function tumbar(P, o = {}) {
  const k = P.info.H / 1.79, C = P.C;
  // vientre: z de delante a la altura del ombligo
  let zf = -1; for (let i = 0; i < C.nv; i++) if (C.reg[i] === RG.torso && Math.abs(C.pos[i * 3]) < 0.05 && Math.abs(C.pos[i * 3 + 1] - 1.03 * k) < 0.03) zf = Math.max(zf, C.pos[i * 3 + 2]);
  let cad = -0.05, cab = -0.12;
  const posar = () => {
    P.posar('depie');
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const L = LIMBS(s), sep = 0.045 + (o.abiertas ?? 0.02);
      P.apuntar(L.ul, n3(sg * sep, -Math.cos(cad), Math.sin(cad)));
      P.apuntar(L.ll, n3(sg * sep * 0.7, -Math.cos(cad - 0.05), Math.sin(cad - 0.05)));
      P.apuntar([`foot.${s}`], n3(sg * 0.42, -0.62, 0.66));
    }
    // manos sobre el vientre (la izquierda algo más arriba), planas, con los codos hacia fuera y apoyados atrás
    P.ik('L', V(0.07 * k, 1.085 * k, zf + 0.028), V(0.38, -0.15, -0.9));
    P.ik('R', V(-0.06 * k, 0.99 * k, zf + 0.03), V(-0.38, -0.15, -0.9));
    manoA(P, 'L', V(-1, -0.12, -0.2), V(0, 0.05, -1), 0.22);
    manoA(P, 'R', V(1, -0.2, -0.2), V(0, 0.05, -1), 0.3);
    P.girar('neck01', cab * 0.45, (o.giro ?? 0.12) * 0.4, 0); P.girar('head', cab * 0.55, (o.giro ?? 0.12) * 0.6, (o.ladeo ?? 0.05));
    P.G.updateMatrixWorld(true);
  };
  // dos pasadas: talones y nuca apoyados en el mismo plano que la espalda
  for (let it = 0; it < 3; it++) {
    posar();
    const { pos } = piel(P);
    const zb = minZ(P, pos, [RG.torso], (x, y) => y > 0.9 * k && y < 1.45 * k);
    const zt = minZ(P, pos, [RG.foot, RG.shin], (x, y) => y < 0.2 * k);
    const zh = minZ(P, pos, [RG.head]);
    cad -= (zt - (zb + 0.012)) / (0.88 * k);
    cab -= (zh - (zb + 0.004)) / 0.105;
    cad = cl(cad, -0.3, 0.1); cab = cl(cab, -0.6, 0.2);
  }
  posar();
  P.G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
  P.G.position.set(0, 0, 0);
  const h = hornear(P);
  // apoyo: lo más bajo en y = 0 (marco del cuerpo: z) y centrado en x (pelvis-cabeza) del aparato
  let zmin = 1e9; const pos = h.geometry.attributes.position.array;
  for (let i = 2; i < pos.length; i += 3) zmin = Math.min(zmin, pos[i]);
  P.G.position.y = -zmin;
  P.tumbado = true;
  return P;
}
// puntos de un hueso en el marco del aparato (padre de P.G)
function huesoEn(P, nombre, padre) {
  P.G.updateMatrixWorld(true); padre.updateMatrixWorld(true);
  return padre.worldToLocal(P.bone[nombre].getWorldPosition(V()));
}
// vértices horneados en el marco de «padre» (para cinchas, apoyos, sombras de contacto)
function verticesEn(P, padre, filtro) {
  P.G.updateMatrixWorld(true); padre.updateMatrixWorld(true);
  const M4 = new THREE.Matrix4().copy(padre.matrixWorld).invert().multiply(P.horneada.matrixWorld);
  const pos = P.horneada.geometry.attributes.position.array, out = [], v = V(), R = regiones(P);
  for (let i = 0; i < pos.length / 3; i++) { if (filtro && !filtro(R[i])) continue; v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(M4); out.push(v.x, v.y, v.z); }
  return new Float32Array(out);
}
// altura de una cincha tensa sobre el cuerpo: de A a B (en el marco), «arriba» n; devuelve la polilínea y sus normales
function cinchaSobre(Vb, A, B, n, ancho, o = {}) {
  const d = B.clone().sub(A), L = d.length(); d.normalize();
  const b = new THREE.Vector3().crossVectors(d, n).normalize(), paso = o.paso ?? 0.012, N = Math.max(4, Math.ceil(L / paso));
  const S = new Float32Array(N + 1), H = new Float32Array(N + 1).fill(o.base ?? 0), hb = ancho / 2 + 0.012;
  for (let i = 0; i <= N; i++) S[i] = L * i / N;
  for (let i = 0; i < Vb.length; i += 3) {
    const rx = Vb[i] - A.x, ry = Vb[i + 1] - A.y, rz = Vb[i + 2] - A.z, lat = rx * b.x + ry * b.y + rz * b.z;
    if (Math.abs(lat) > hb) continue;
    const s = rx * d.x + ry * d.y + rz * d.z; if (s < -paso || s > L + paso) continue;
    const h = rx * n.x + ry * n.y + rz * n.z + (o.holgura ?? 0.004), j = Math.round(s / L * N);
    for (const jj of [j - 1, j, j + 1]) if (jj >= 0 && jj <= N && h > H[jj]) H[jj] = h;
  }
  if (o.suelo) for (let i = 0; i <= N; i++) H[i] = Math.max(H[i], o.suelo(S[i] / L));
  const Hc = o.tensa === false ? H : cascoSuperior(S, H);
  const pts = [], nrm = [];
  for (let i = 0; i <= N; i++) pts.push(A.clone().addScaledVector(d, S[i]).addScaledVector(n, Hc[i]));
  for (let i = 0; i <= N; i++) {      // normal: perpendicular a la tangente, en el plano (d, n)
    const T = pts[Math.min(i + 1, N)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    nrm.push(new THREE.Vector3().crossVectors(b, T).normalize().multiplyScalar(Math.sign(new THREE.Vector3().crossVectors(b, T).dot(n)) || 1));
  }
  return { pts, nrm, b, d };
}
// SOMBRA DE CONTACTO (oclusión bajo lo que toca el suelo): dibuja con un difuminado las huellas de los puntos bajos
function sombraContacto(puntos, x0, x1, z0, z1, o = {}) {
  const res = o.res ?? 160, W = Math.round(res * (x1 - x0)), H = Math.round(res * (z1 - z0)), alto = o.alto ?? 0.06;
  const t = lienzo(Math.max(8, W), Math.max(8, H), (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d');
    for (let i = 0; i < puntos.length; i += 3) {
      const py = puntos[i + 1]; if (py > alto) continue;
      const a = (1 - py / alto) ** 2 * (o.fuerza ?? 0.05);
      y.fillStyle = `rgba(0,0,0,${a})`; y.beginPath(); y.arc((puntos[i] - x0) / (x1 - x0) * w, (puntos[i + 2] - z0) / (z1 - z0) * h, (o.radio ?? 0.018) * res * (1 + py / alto), 0, TAU); y.fill();
    }
    x.filter = `blur(${(o.blur ?? 0.012) * res}px)`; x.drawImage(c, 0, 0);
  }, false);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, o.y ?? 0.0012, (z0 + z1) / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: o.opacidad ?? 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.renderOrder = -1; m.name = 'sombra_contacto'; m.userData.noSombra = true;
  return m;
}
// agujeros que se descartan por píxel (en uv: u = ángulo × 0,07 m, v = altura): [[u, v, semieje u, semieje v], …]
function conAgujeros(m, A, clave) {
  const prev = m.onBeforeCompile, key0 = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  const U = { uHo: { value: A.map(a => new THREE.Vector4(...a)) } };
  m.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHo = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vHo; uniform vec4 uHo[${A.length}];`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for ( int i = 0; i < ${A.length}; i ++ ) { vec2 d = ( vHo - uHo[ i ].xy ) / uHo[ i ].zw; if ( dot( d, d ) < 1.0 ) discard; }`);
  };
  m.customProgramCacheKey = () => key0 + '|' + clave + A.length;
  return m;
}
// COLLARÍN CERVICAL rígido de una pieza: carcasa de polietileno con el apoyo de la barbilla, gran hueco traqueal, orificios de
// ventilación, forro de espuma que asoma por los bordes y botones de talla a los lados. Se diseña sobre el cuerpo en reposo
// (ajustado a su cuello, la barbilla, el esternón y los trapecios: la carcasa salva la curva del cuello como una tabla recta) y
// se lleva a la pose con los huesos del tronco, del cuello y de la cabeza.
function collarin(P, o = {}) {
  const G = new THREE.Group(); G.name = 'collarin';
  const C = P.C, D = P.mesh.geometry.attributes.position.array, R = regiones(P), hr = P.rest, n = R.length;
  const yN = hr.neck01.h.y;
  // eje del cuello (vertical): entre la nuez y la nuca a la altura de neck01; la barbilla
  let zf = -1, zb = 1, ych = 9;
  for (let i = 0; i < C.nv; i++) {
    const x = C.pos[i * 3], y = C.pos[i * 3 + 1], z = C.pos[i * 3 + 2], r = R[i];
    if (Math.abs(x) < 0.02 && Math.abs(y - yN) < 0.008 && (r === RG.neck || r === RG.torso || r === RG.head)) { zf = Math.max(zf, z); zb = Math.min(zb, z); }
  }
  const zc = (zf + zb) / 2;
  for (let i = 0; i < C.nv; i++) if (R[i] === RG.head && Math.abs(C.pos[i * 3]) < 0.02 && C.pos[i * 3 + 2] > zc + 0.06) ych = Math.min(ych, C.pos[i * 3 + 1]);
  // radio del cuerpo (vestido, reposo) por ángulo y altura
  const NA = 48, y0 = yN - 0.14, y1 = yN + 0.08, dy = 0.004, NY = Math.round((y1 - y0) / dy) + 1;
  const rb = new Float32Array(NA * NY).fill(0);
  for (let i = 0; i < n; i++) {
    const r = R[i]; if (r !== RG.neck && r !== RG.torso && r !== RG.head) continue;
    const x = D[i * 3], y = D[i * 3 + 1], z = D[i * 3 + 2] - zc; if (y < y0 - dy || y > y1 + dy) continue;
    const ja = ((Math.floor((Math.atan2(x, z) + Math.PI) / TAU * NA) % NA) + NA) % NA, jy = Math.round((y - y0) / dy), rr = Math.hypot(x, z);
    for (const j of [jy - 1, jy, jy + 1]) if (j >= 0 && j < NY && rr > rb[ja * NY + j]) rb[ja * NY + j] = rr;
  }
  for (let ja = 0; ja < NA; ja++) for (let j = 0; j < NY; j++) if (!rb[ja * NY + j]) { let s = 0, c = 0; for (const d of [-1, 1, -2, 2]) { const v = rb[((ja + d + NA) % NA) * NY + j]; if (v) { s += v; c++; } } rb[ja * NY + j] = c ? s / c : 0.06; }
  const fi = ja => -Math.PI + (ja + 0.5) / NA * TAU;
  // bordes de arriba y de abajo por ángulo (delante: de la barbilla al esternón; a los lados y detrás, del cráneo a los trapecios)
  const yTop = f => { const c = Math.cos(f); return c > 0 ? mix(yN + 0.042, ych - 0.006, c ** 1.6) : mix(yN + 0.042, yN + 0.06, (-c) ** 1.2); };
  const yBot0 = f => { const c = Math.cos(f); return c > 0 ? mix(yN - 0.045, yN - 0.078, c ** 2.2) : mix(yN - 0.045, yN - 0.052, -c); };
  const prof = [], yB = new Float32Array(NA), yT = new Float32Array(NA);
  for (let ja = 0; ja < NA; ja++) {
    const f = fi(ja), jN = Math.round((yN - y0) / dy), rN = rb[ja * NY + jN], lim = mix(0.02, 0.03, Math.max(0, Math.cos(f)) ** 2);
    let yb = yBot0(f); while (yb < yN - 0.03 && rb[ja * NY + Math.round((yb - y0) / dy)] > rN + lim) yb += dy;
    yB[ja] = yb; yT[ja] = yTop(f);
    // envolvente convexa del perfil (r frente a y) entre los dos bordes: la carcasa es rígida y no se mete en las curvas
    const S = [], H = [], j0 = cl(Math.floor((yb - y0) / dy) - 1, 0, NY - 1), j1 = cl(Math.ceil((yT[ja] - y0) / dy) + 1, 0, NY - 1);
    for (let j = j0; j <= j1; j++) { S.push(y0 + j * dy); H.push(rb[ja * NY + j]); }
    const hull = cascoSuperior(S, H), full = new Float32Array(NY);
    for (let j = 0; j < NY; j++) full[j] = hull[cl(j - j0, 0, j1 - j0)];
    prof.push(full);
  }
  // suavizado entre ángulos (sin bajar de la piel)
  for (let it = 0; it < 2; it++) { const c = prof.map(a => a.slice()); for (let ja = 0; ja < NA; ja++) for (let j = 0; j < NY; j++) prof[ja][j] = Math.max(c[ja][j], (c[(ja + 1) % NA][j] + c[(ja + NA - 1) % NA][j] + 2 * c[ja][j]) / 4); }
  for (let it = 0; it < 2; it++) { const a = yB.slice(), b = yT.slice(); for (let ja = 0; ja < NA; ja++) { yB[ja] = (a[(ja + 1) % NA] + a[(ja + NA - 1) % NA] + 2 * a[ja]) / 4; yT[ja] = (b[(ja + 1) % NA] + b[(ja + NA - 1) % NA] + 2 * b[ja]) / 4; } }
  const rAt = (ja, y) => { const t = cl((y - y0) / dy, 0, NY - 1.001), j = Math.floor(t); return mix(prof[ja][j], prof[ja][j + 1], t - j); };
  // superficies: carcasa (exterior) y espuma (interior, asoma 4 mm por los bordes); u = ángulo × 0,07, v = altura
  const NQ = 14, gap = 0.0045, esp = 0.0042;
  const capa = (dr, ext, labio) => {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NA; j++) {
      const ja = j % NA, f = fi(ja) + (j === NA ? TAU : 0), sf = Math.sin(f), cf = Math.cos(f);
      for (let q = 0; q <= NQ; q++) {
        const t = q / NQ, y = mix(yB[ja] - ext, yT[ja] + ext, t);
        let r = rAt(ja, cl(y, yB[ja], yT[ja])) + gap + dr - (ext ? 0.003 * (sm(0, 0.08, -t + 0.08) + sm(0.92, 1, t)) : 0);
        if (labio) r += 0.006 * sm(0.75, 1, t) * Math.max(0, cf) ** 3;          // el apoyo de la barbilla se abre hacia fuera
        pos.push(r * sf, y, zc + r * cf); uv.push(f * 0.07, y);
      }
    }
    for (let j = 0; j < NA; j++) for (let q = 0; q < NQ; q++) { const a = j * (NQ + 1) + q, b = a + NQ + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  };
  const gS = capa(esp, 0, true), gF = capa(0, 0.004, true);
  // canto: de la carcasa a la espuma, arriba y abajo
  const canto = () => {
    const pos = [], uv = [], idx = [], A = gS.attributes.position.array, B = gF.attributes.position.array, U = gS.attributes.uv.array;
    for (const q of [0, NQ]) for (let j = 0; j <= NA; j++) { const k = (j * (NQ + 1) + q) * 3; pos.push(A[k], A[k + 1], A[k + 2], B[k], B[k + 1], B[k + 2]); uv.push(U[k / 3 * 2], U[k / 3 * 2 + 1], U[k / 3 * 2], U[k / 3 * 2 + 1] + 0.004); }
    for (let e = 0; e < 2; e++) for (let j = 0; j < NA; j++) { const a = (e * (NA + 1) + j) * 2, b = a + 2; if (e) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  };
  const gC = canto();
  // de reposo a la pose: mezcla de las matrices del tronco (spine01), del cuello (neck02) y de la cabeza
  const E = matricesPiel(P), bi = nm => P.mesh.skeleton.bones.indexOf(P.bone[nm]), EB = [E[bi('spine01')], E[bi('neck02')], E[bi('head')]];
  const posar = g => {
    const p = g.attributes.position, v = V(), a = V(), out = V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const wH = sm(yN + 0.015, yN + 0.065, v.y), wS = 1 - sm(yN - 0.07, yN - 0.015, v.y), wN = Math.max(0, 1 - wH - wS), s = wH + wS + wN;
      out.set(0, 0, 0); [wS, wN, wH].forEach((w, k) => { if (w > 0) out.addScaledVector(a.copy(v).applyMatrix4(EB[k]), w / s); });
      p.setXYZ(i, out.x, out.y, out.z);
    }
    g.computeVertexNormals(); return g;
  };
  [gS, gF, gC].forEach(posar);
  // hueco traqueal delante
  const jF = NA / 2, yMid = Math.max((yB[jF] + yT[jF]) / 2, yT[jF] - 0.05), hol = [[0, yMid, 0.02, 0.019]];
  const mC = conAgujeros(desgaste(new THREE.MeshStandardMaterial({ color: o.color ?? 0x2a2c30, roughness: 0.46, normalMap: rep(texGrano(), 14), normalScale: V2(0.25), side: THREE.DoubleSide }), { sucio: 0.3, rayas: 0.35, escala: 9, polvo: 0.1, colRaya: 0x6a6e74, rRaya: 0.6 }), hol, 'colC');
  const mE = conAgujeros(new THREE.MeshStandardMaterial({ color: 0x3d4045, roughness: 0.97, normalMap: rep(texGrano(), 30), normalScale: V2(0.9), side: THREE.DoubleSide }), hol, 'colE');
  G.add(new THREE.Mesh(gS, mC), new THREE.Mesh(gF, mE), new THREE.Mesh(gC, mE));
  // botones de talla (a los lados) y remaches
  const pose3 = (ja, y, out) => { const f = fi(ja), r = rAt(ja, y) + gap + esp + 0.0005, p = V(r * Math.sin(f), y, zc + r * Math.cos(f)), nn = V(Math.sin(f), 0, Math.cos(f)); return { p, nn }; };
  const mB = new THREE.MeshStandardMaterial({ color: o.talla ?? 0x2459b8, roughness: 0.42 });
  for (const s of [-1, 1]) {
    const ja = Math.round((s * 0.66 + Math.PI) / TAU * NA - 0.5), y = (yB[ja] + yT[ja]) / 2 + 0.003;
    for (const [dyy, rad, mat, alto] of [[0, 0.0055, mB, 0.0024], [-0.014, 0.003, M.acero, 0.0012]]) {
      const { p, nn } = pose3(ja, y + dyy), cg = new THREE.CylinderGeometry(rad, rad * 1.05, alto, 18); cg.translate(0, alto / 2, 0);
      const pos = cg.attributes.position, q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), nn), v = V();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyQuaternion(q).add(p); pos.setXYZ(i, v.x, v.y, v.z); }
      cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2)); posar(cg); G.add(new THREE.Mesh(cg, mat));
    }
  }
  sombras(G);
  P.G.add(G);      // en el marco del cuerpo (P.G): sigue a la persona
  return G;
}

// quita puntos de una polilínea donde casi no gira (los tramos rectos no necesitan tantos)
function simplificar(pts, ang = 0.05, lmax = 0.07) {
  const out = [pts[0]]; let acc = 0, len = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i].clone().sub(pts[i - 1]), b = pts[i + 1].clone().sub(pts[i]);
    acc += a.angleTo(b); len += a.length();
    if (acc > ang || len > lmax) { out.push(pts[i]); acc = 0; len = 0; }
  }
  out.push(pts[pts.length - 1]); return out;
}
// lleva una geometría a un marco (origen p, ejes X, Y, Z)
function aMarco(g, p, X, Y, Z) { g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(p)); return g; }
function sinUV(g) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
function uvMetros(g, ej = 'xz') { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = ej[0] === 'x' ? p.getX(i) : ej[0] === 'y' ? p.getY(i) : p.getZ(i); uv[i * 2 + 1] = ej[1] === 'x' ? p.getX(i) : ej[1] === 'y' ? p.getY(i) : p.getZ(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
// une geometrías (con o sin índice) en una sola, con posición, normal y uv
function unir(L) {
  return mergeGeometries(L.map(g => { let q = g.index ? g : mergeVertices(g); q = sinUV(q); if (!q.attributes.normal) q.computeVertexNormals(); for (const a in q.attributes) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); return q; }), false);
}

// HEBILLAS DE AVIÓN para cinchas de 50 mm. Marco local: la cincha llega por −X y la hebilla sigue hacia +X; Y es la cara que se ve.
// Hembra: base de zamak con la barra donde da la vuelta la cincha y la tapa-palanca cromada (abombada, con el labio levantado).
// Macho: lengüeta de acero estampado con la ranura de la cincha.
function hebillaHembra() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.064, 0.0045, 0.058, 2, 0.0018), M.zamak); base.position.set(0.032, 0.0023, 0); g.add(base);
  const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.054, 10).rotateX(Math.PI / 2), M.zamak); barra.position.set(0.0015, 0.0028, 0); g.add(barra);
  const tg = new RoundedBoxGeometry(0.05, 0.0028, 0.054, 2, 0.0012), tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); tp.setY(i, tp.getY(i) + 0.0022 * (1 - (z / 0.027) ** 2) + 0.0032 * sm(0.012, 0.025, x)); }
  tg.computeVertexNormals();
  const tapa = new THREE.Mesh(tg, M.cromo); tapa.position.set(0.037, 0.0062, 0); g.add(tapa);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0021, 0.0021, 0.003, 10).rotateX(Math.PI / 2), M.acero); r.position.set(0.0135, 0.0058, s * 0.0285); g.add(r); }
  return sombras(g);
}
function hebillaMacho() {
  const sh = new THREE.Shape();
  sh.moveTo(0.004, -0.027); sh.lineTo(0.026, -0.027); sh.quadraticCurveTo(0.03, -0.027, 0.031, -0.018); sh.lineTo(0.054, -0.016);
  sh.quadraticCurveTo(0.06, -0.016, 0.06, -0.01); sh.lineTo(0.06, 0.01); sh.quadraticCurveTo(0.06, 0.016, 0.054, 0.016); sh.lineTo(0.031, 0.018);
  sh.quadraticCurveTo(0.03, 0.027, 0.026, 0.027); sh.lineTo(0.004, 0.027); sh.quadraticCurveTo(0, 0.027, 0, 0.023); sh.lineTo(0, -0.023); sh.quadraticCurveTo(0, -0.027, 0.004, -0.027);
  const h = new THREE.Path(); h.moveTo(0.007, -0.0215); h.lineTo(0.007, 0.0215); h.lineTo(0.0125, 0.0215); h.lineTo(0.0125, -0.0215); h.lineTo(0.007, -0.0215); sh.holes.push(h);
  const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.0022, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 1, curveSegments: 5 });
  eg.rotateX(Math.PI / 2); eg.translate(0, 0.0026, 0); uvMetros(eg);
  return sombras(new THREE.Group().add(new THREE.Mesh(eg, M.acero)));
}
// las dos encajadas (para una cincha abrochada): marco de la cincha, X de un extremo al otro
function hebillaCerrada() {
  const g = new THREE.Group(), h = hebillaHembra(), m = hebillaMacho();
  h.rotation.y = Math.PI; h.position.x = 0.03; m.position.set(-0.048, -0.0004, 0); g.add(h, m);
  return g;
}

// HERIDO tumbado en el marco de un aparato (cabeza hacia +X): la coronilla en x = xCor, apoyado en y = yApoyo
function herido(R, opts, padre, xCor, yApoyo = 0) {
  const P = R.curioso({ seed: opts.seed ?? 4, movil: false, ...(opts.persona || {}) });
  tumbar(P, { giro: opts.giro ?? 0.1 });
  if (opts.ojos !== 'abiertos') cerrarOjos(P);
  padre.add(P.G);
  const Vb = verticesEn(P, padre); let mx = -1e9; for (let i = 0; i < Vb.length; i += 3) mx = Math.max(mx, Vb[i]);
  P.G.position.x += xCor - mx; P.G.position.y += yApoyo;
  if (opts.collarin !== false) { cubrirEscote(P); collarin(P); }
  return P;
}

// ================================================================== CAMILLA DE PALAS (cuchara / tijera)
// Dos mitades de aluminio: larguero (tubo de 26 × 36 mm) por fuera, palas de chapa de 2 mm con ranuras que bajan hasta el suelo
// hacia el centro, remaches, empuñaduras de goma en las curvas de la cabeza y de los pies, cierres de fundición en los dos extremos
// (lengüeta en una mitad; ranura y palanca negra en la otra), tramo de pies telescópico con botón y agujeros de regulación (el
// largo se ajusta al herido, 1,65–2,01 m) y 3 cinchas de nailon con hebilla de avión.
// opts: largo (si no, altura del herido + 10 cm), paciente (true), seed / persona (el herido), modo ('separar' | 'tijera'),
//       collarin (true), sombra (true: sombras de contacto en el suelo), abrir (1), cintas (0).
// set({ abrir 0..1, cintas 0..1 }): abrir 1 = las mitades separadas a los lados del herido; 0 = cerradas bajo él.
//       cintas 1 (solo con abrir 0) = cinchas abrochadas sobre el herido; si no, sueltas en el asfalto.
export function makePalas(R, opts = {}) {
  mats();
  const G = new THREE.Group(); G.name = 'camilla_palas';
  let P = null;
  const conHerido = opts.paciente !== false && R && R.curioso;
  const H0 = conHerido ? null : 1.73;
  // el herido se crea primero: el largo de la camilla se ajusta a su altura (como se hace con la de verdad)
  if (conHerido) P = herido(R, opts, G, 0, 0);
  const L = cl(opts.largo ?? (P ? P.info.H + 0.1 : H0 + 0.1), 1.65, 2.01), W = 0.43;
  const xF = -L / 2, xH = L / 2, ZR = W / 2 - 0.013, YR = 0.034, RA = 0.026, RB = 0.036, xTel = xF + 0.45;
  if (P) { const Vb = verticesEn(P, G); let mx = -1e9; for (let i = 0; i < Vb.length; i += 3) mx = Math.max(mx, Vb[i]); P.G.position.x += (xH - 0.075) - mx; }
  // planta del larguero (z en función de x): recto, estrechándose hacia la cabeza y algo hacia los pies
  const zr = x => x > xH - 0.62 ? mix(ZR, 0.148, sm(xH - 0.62, xH - 0.17, x)) : x < xF + 0.58 ? mix(ZR, 0.18, sm(xF + 0.58, xF + 0.2, x)) : ZR;
  const P0 = [V(xF + 0.03, YR, 0.024), V(xF + 0.04, YR, 0.08), V(xF + 0.075, YR, 0.14), V(xF + 0.15, YR, zr(xF + 0.15))];
  for (let x = xF + 0.24; x < xH - 0.2; x += 0.04) P0.push(V(x, YR, zr(x)));
  P0.push(V(xH - 0.13, YR, zr(xH - 0.13)), V(xH - 0.07, YR, 0.11), V(xH - 0.042, YR, 0.06), V(xH - 0.035, YR, 0.024));
  const pts = simplificar(remuestrear(P0, 0.006, 0.5), 0.045, 0.06);
  const sAt = x => { let best = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.abs(p.x - x) + (p.z < 0.12 ? 1 : 0); if (d < bd) { bd = d; best = i; } }); return best; };
  const iTel = sAt(xTel), iGF = sAt(xF + 0.16), iGH = sAt(xH - 0.15);
  const recta = (x0, x1, n = 2) => { const L2 = []; for (let k = 0; k <= n; k++) { const x = mix(x0, x1, k / n); L2.push(V(x, YR, zr(x))); } return L2; };
  const mitad = (s) => {
    const H = new THREE.Group(); H.name = s > 0 ? 'mitad_izq' : 'mitad_der';
    const geos = { tubo: [], tel: [], goma: [], pala: [], negro: [], rojo: [], acero: [], fund: [], agujero: [] };
    // larguero: tramo principal y tramo de pies telescópico (más estrecho, entra 12 cm), con su casquillo negro
    geos.tubo.push(barrido([V(xTel - 0.002, YR, zr(xTel)), ...pts.slice(iTel + 1, pts.length - 1)], rectRed(RA, RB, 0.009)));
    geos.tel.push(barrido([...pts.slice(1, iTel), ...recta(pts[iTel].x, xTel + 0.12, 3)], rectRed(RA - 0.004, RB - 0.005, 0.008)));
    geos.negro.push(barrido(recta(xTel - 0.012, xTel + 0.016, 2), rectRed(RA + 0.005, RB + 0.005, 0.01)));
    // botón del telescópico (rojo) y agujeros de regulación en la cara de arriba del tramo de pies
    { const b = new THREE.CylinderGeometry(0.0048, 0.0048, 0.008, 16); b.translate(xTel + 0.035, YR + RB / 2 + 0.003, zr(xTel + 0.035)); geos.rojo.push(b);
      const an = new THREE.CylinderGeometry(0.0068, 0.0068, 0.0025, 18); an.translate(xTel + 0.035, YR + RB / 2 + 0.001, zr(xTel + 0.035)); geos.negro.push(an);
      for (let k = 1; k <= 5; k++) { const x = xTel - 0.03 - k * 0.032, c = new THREE.CircleGeometry(0.0034, 14).rotateX(-Math.PI / 2); c.translate(x, YR + (RB - 0.005) / 2 + 0.0004, zr(x)); geos.agujero.push(c); } }
    // empuñaduras de goma en las curvas
    geos.goma.push(barrido(pts.slice(3, iGF), rectRed(RA + 0.006, RB + 0.006, 0.012)));
    geos.goma.push(barrido(pts.slice(iGH, pts.length - 4), rectRed(RA + 0.006, RB + 0.006, 0.012)));
    // PALAS: chapas con ranuras (parte plana, a ras de suelo) + subida hasta debajo del larguero
    const placas = [[xF + 0.105, xF + 0.355, 1]], x0b = xF + 0.375, x1b = xH - 0.465, nb = 5, wb = (x1b - x0b - (nb - 1) * 0.02) / nb;
    for (let k = 0; k < nb; k++) placas.push([x0b + k * (wb + 0.02), x0b + k * (wb + 0.02) + wb, 2]);
    placas.push([xH - 0.445, xH - 0.13, 3]);
    placas.forEach(([a, b]) => {
      const dr = x => zr(x) - RA / 2 + 0.004, df = x => dr(x) - 0.05;
      const sh = new THREE.Shape(), r = 0.012, d0 = 0.005, nX = 10;
      sh.moveTo(a, df(a)); sh.lineTo(a, d0 + r); sh.quadraticCurveTo(a, d0, a + r, d0); sh.lineTo(b - r, d0); sh.quadraticCurveTo(b, d0, b, d0 + r); sh.lineTo(b, df(b));
      for (let k = 1; k < nX; k++) { const x = mix(b, a, k / nX); sh.lineTo(x, df(x)); }
      sh.lineTo(a, df(a));
      for (let k = 0; k < 2; k++) {        // ranuras (asas): óvalo largo hacia el centro
        const xc = mix(a, b, (k + 0.5) / 2), wR = 0.011, dA = 0.032, dB = Math.min(df(xc) - 0.024, 0.128);
        const hole = new THREE.Path(); hole.moveTo(xc - wR, dB - wR); hole.lineTo(xc - wR, dA + wR); hole.absarc(xc, dA + wR, wR, Math.PI, 2 * Math.PI, false);
        hole.lineTo(xc + wR, dB - wR); hole.absarc(xc, dB - wR, wR, 0, Math.PI, false); sh.holes.push(hole);
      }
      const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0002, bevelSize: 0.0004, bevelSegments: 1, curveSegments: 6 });
      eg.rotateX(Math.PI / 2); eg.translate(0, 0.0016, 0); uvMetros(eg);
      geos.pala.push(eg);
      // subida: perfil (d, y) de df a debajo del larguero, con pestaña
      const prof = (t) => {
        const x = mix(a, b, t), d1 = df(x), d2 = dr(x), Lp = [], yA = 0.0016, yB = YR - RB / 2 - 0.0015, N = 7;
        for (let q = 0; q <= N; q++) { const u = q / N; Lp.push([mix(d1, d2, u), mix(yA, yB, sm(0, 1, u))]); }
        Lp.push([d2 + 0.016, YR - RB / 2 - 0.0015]);
        return [...Lp, ...Lp.slice().reverse().map(([d, y]) => [d + 0.0006, y - 0.0016])];
      };
      const nxs = 8, Pp = [], UV = [], I = []; let m = 0;
      for (let i = 0; i <= nxs; i++) { const x = mix(a, b, i / nxs), Lq = prof(i / nxs); m = Lq.length; Lq.forEach(([d, y]) => { Pp.push(x, y, d); UV.push(x, d + y); }); }
      for (let i = 0; i < nxs; i++) for (let j = 0; j < m - 1; j++) { const p0 = i * m + j, p1 = p0 + m; I.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1); }
      for (const [i, sg] of [[0, 1], [nxs, -1]]) for (let j = 0; j < m / 2 - 1; j++) { const p0 = i * m + j, p1 = i * m + (m - 1 - j), p2 = i * m + j + 1, p3 = i * m + (m - 2 - j); if (sg > 0) I.push(p0, p1, p2, p2, p1, p3); else I.push(p0, p2, p1, p2, p3, p1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
      geos.pala.push(g);
      // remaches (cabeza abombada de 7 mm) en la subida, junto al larguero
      for (const xr of [a + 0.028, b - 0.028]) { const d = dr(xr) - 0.009, rv = new THREE.SphereGeometry(0.0036, 10, 4, 0, TAU, 0, Math.PI / 2); rv.scale(1, 0.5, 1); rv.translate(xr, YR - RB / 2 - 0.0026 + 0.0004, d); geos.acero.push(rv); }
    });
    // CIERRES (cabeza y pies): bloque de fundición en el extremo del larguero; la mitad izquierda (+z) lleva la lengüeta y la
    // derecha la ranura, la palanca negra y su eje de acero
    for (const [xc, sg] of [[xH - 0.03, 1], [xF + 0.03, -1]]) {
      const xb = xc - sg * 0.008;
      const blk = new RoundedBoxGeometry(0.06, 0.046, 0.036, 3, 0.009); blk.translate(xb, YR + 0.001, 0.025); geos.fund.push(blk);
      const nerv = new RoundedBoxGeometry(0.044, 0.006, 0.03, 2, 0.002); nerv.translate(xb - sg * 0.004, YR + 0.025, 0.026); geos.fund.push(nerv);
      if (s > 0) { const t = new RoundedBoxGeometry(0.032, 0.014, 0.03, 2, 0.004); t.translate(xb, YR, 0.006); geos.fund.push(t); }
      else {
        const ran = new THREE.PlaneGeometry(0.036, 0.017).rotateY(Math.PI); ran.translate(xb, YR, 0.0068); geos.agujero.push(ran);
        const pal = new RoundedBoxGeometry(0.05, 0.008, 0.022, 2, 0.0028); pal.rotateZ(sg * 0.1); pal.translate(xb + sg * 0.004, YR + 0.031, 0.025); geos.negro.push(pal);
        const eje = new THREE.CylinderGeometry(0.0036, 0.0036, 0.04, 12).rotateX(Math.PI / 2); eje.translate(xb - sg * 0.019, YR + 0.027, 0.025); geos.acero.push(eje);
      }
    }
    const MAT = { tubo: M.aluTubo, tel: M.alu, goma: M.goma, pala: M.alu, negro: M.plasNegro, rojo: M.plasRojo, acero: M.acero, fund: M.fundicion, agujero: M.agujero };
    for (const k in geos) {
      if (!geos[k].length) continue;
      const g0 = unir(geos[k]), g1 = s > 0 ? g0 : espejoZ(g0);
      const mesh = new THREE.Mesh(g1, MAT[k]); mesh.name = k; H.add(mesh);
    }
    sombras(H);
    return H;
  };
  const MI = mitad(1), MD = mitad(-1); G.add(MI, MD);
  // sombras de contacto de cada mitad (en el suelo, se mueven con ella)
  if (opts.sombra !== false) for (const [H, s] of [[MI, 1], [MD, -1]]) {
    const P2 = []; remuestrear(pts, 0.012).forEach(p => { for (let k = 0; k < 4; k++) P2.push(p.x, 0.012, s * (p.z - 0.01 - k * 0.012)); });
    for (let x = xF + 0.1; x < xH - 0.12; x += 0.01) for (let d = 0.01; d < zr(x) - 0.06; d += 0.03) P2.push(x, 0.035, s * d);
    const sc = sombraContacto(P2, xF - 0.05, xH + 0.05, s > 0 ? -0.05 : -0.3, s > 0 ? 0.3 : 0.05, { res: 140, radio: 0.012, blur: 0.01, fuerza: 0.09, alto: 0.06 });
    H.add(sc);
  }
  const out = { G, mitades: [MI, MD], largo: L, ancho: W, paciente: P };
  if (P && opts.sombra !== false) {
    const Vb = verticesEn(P, G);
    const sc = sombraContacto(Vb, xF - 0.2, xH + 0.2, -0.45, 0.45, { res: 120, radio: 0.02, blur: 0.016, fuerza: 0.035, alto: 0.05 }); sc.position.y = 0.0005; G.add(sc);
  }
  // CINCHAS: 3 (pecho, cadera, muslos). Sueltas: atadas al larguero y caídas en el asfalto; abrochadas: tensas sobre el herido
  const xsC = P ? [huesoEn(P, 'spine01', G).x - 0.02, huesoEn(P, 'upperleg01.L', G).x + 0.02, (huesoEn(P, 'upperleg02.L', G).x + huesoEn(P, 'lowerleg01.L', G).x) / 2 + 0.06] : [0.45, -0.05, -0.45];
  const mCi = matCincha(opts.colorCincha ?? 0x141517);
  const sueltas = [], abrochadas = [];
  xsC.forEach((xc, ci) => {
    for (const [H, s] of [[MI, 1], [MD, -1]]) {
      // lazo alrededor del larguero y la cincha que cae hacia fuera, al suelo, con un poco de desorden
      const z0 = zr(xc), ang = (rnd(ci * 7 + s) - 0.5) * 0.35, len = (s > 0 ? 0.34 : 0.46) + 0.1 * rnd(ci * 3 + s);
      const lazo = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * TAU; lazo.push(V(xc, YR + Math.sin(a) * (RB / 2 + 0.002), s * (z0 + Math.cos(a) * (RA / 2 + 0.002)))); }
      H.add(new THREE.Mesh(cinta(lazo, lazo.map(p => V(0, p.y - YR, p.z - s * z0)), 0.045, 0.0016), mCi));
      const cam = [V(xc, YR + RB / 2 + 0.002, s * z0), V(xc, YR + 0.004, s * (z0 + RA / 2 + 0.008)), V(xc, 0.006, s * (z0 + 0.04))];
      for (let k = 1; k <= 6; k++) { const d = k / 6 * len; cam.push(V(xc + Math.sin(ang) * d + 0.01 * Math.sin(k * 1.7 + ci), 0.0012 + 0.004 * Math.max(0, Math.sin(k * 2.1 + ci * 3)) * (k < 6 ? 1 : 0), s * (z0 + 0.04 + Math.cos(ang) * d))); }
      const pc = remuestrear(cam, 0.012, 0.3), nc = pc.map((p, i) => i < 4 ? V(0, 1, s * 0.3).normalize() : V(0, 1, 0));
      const mS = new THREE.Mesh(cinta(pc, nc, 0.045, 0.0016), mCi); H.add(mS);
      const hb = s > 0 ? hebillaHembra() : hebillaMacho(), fin = pc[pc.length - 1], ant = pc[pc.length - 3], tg = fin.clone().sub(ant).setY(0).normalize();
      hb.position.set(fin.x - tg.x * 0.004, 0.0004, fin.z - tg.z * 0.004); hb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tg, V(0, 1, 0), tg.clone().cross(V(0, 1, 0))));
      H.add(hb); sueltas.push(mS, hb);
    }
    // abrochada (solo con las mitades cerradas): de larguero a larguero por encima del herido
    if (P) {
      const Vb = verticesEn(P, G), z0 = zr(xc);
      const A = V(xc, YR + RB / 2 + 0.002, -z0), B = V(xc, YR + RB / 2 + 0.002, z0);
      const c = cinchaSobre(Vb, A, B, V(0, 1, 0), 0.045, { holgura: 0.006, suelo: () => 0 });
      const pts2 = [V(xc, YR, -z0 - RA / 2 - 0.003), ...c.pts, V(xc, YR, z0 + RA / 2 + 0.003)];
      const nr2 = [V(0, 0, -1), ...c.nrm, V(0, 0, 1)];
      const m = new THREE.Mesh(cinta(pts2, nr2, 0.045, 0.0018), mCi); m.visible = false; G.add(m); abrochadas.push(m);
      const ih = Math.round(c.pts.length * 0.64), hb = hebillaCerrada(), q = c.pts[ih], tg = c.pts[ih + 2].clone().sub(c.pts[ih - 2]).normalize(), ny = c.nrm[ih].clone();
      hb.position.copy(q).addScaledVector(ny, 0.0009); hb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tg, ny, new THREE.Vector3().crossVectors(tg, ny)));
      hb.visible = false; G.add(hb); abrochadas.push(hb);
    }
  });
  // estado
  const SEP = 0.34;
  out.set = (o = {}) => {
    const ab = cl(o.abrir ?? out.abrir ?? 1), ci = cl(o.cintas ?? out.cintas ?? 0);
    out.abrir = ab; out.cintas = ci;
    for (const [H, s] of [[MI, 1], [MD, -1]]) {
      H.position.set(0, 0, 0); H.rotation.set(0, 0, 0);
      if (opts.modo === 'tijera') {   // abiertas como una tijera: giran alrededor del cierre de la cabeza
        H.rotation.y = s * ab * 0.42; H.position.copy(V(xH - 0.03, 0, 0)).add(V(-(xH - 0.03), 0, 0).applyAxisAngle(V(0, 1, 0), s * ab * 0.42));
      } else {
        H.position.z = s * SEP * ab;
        // al meterla por debajo se levanta un poco el lado del larguero (la pala entra rozando el suelo)
        const lev = 0.16 * Math.sin(Math.PI * cl(ab / 0.45)) * (ab < 0.45 ? 1 : 0);
        H.rotation.x = -s * lev * 0.25;
        H.position.y = Math.sin(Math.abs(H.rotation.x)) * 0.01;
      }
    }
    if (P) P.G.position.y = P._y0 + 0.0022 * (1 - sm(0, 0.12, ab));
    const ab2 = ab < 0.004 && ci > 0.5;
    sueltas.forEach(m => { m.visible = !ab2; });
    abrochadas.forEach(m => { m.visible = ab2; });
    return out;
  };
  if (P) { P._y0 = P.G.position.y; out.pacienteLocal = huesoEn(P, 'spine02', G).add(V(0, 0.1, 0)); out.cabezaLocal = huesoEn(P, 'head', G); out.piesLocal = huesoEn(P, 'foot.L', G).add(huesoEn(P, 'foot.R', G)).multiplyScalar(0.5); }
  else out.pacienteLocal = V(0, 0.15, 0);
  out.set({ abrir: opts.abrir ?? 1, cintas: opts.cintas ?? 0 });
  out.tris = triangulos(G);
  return out;
}

// contorno cerrado con las esquinas redondeadas: pts [[x, y], …] y radio por esquina → lista de puntos
function contornoRedondeado(pts, radios, seg = 8) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = V2(...pts[i]), a = V2(...pts[(i + n - 1) % n]), b = V2(...pts[(i + 1) % n]), r = radios[i] ?? radios;
    const u = a.clone().sub(p).normalize(), v = b.clone().sub(p).normalize(), th = Math.acos(cl(u.dot(v), -1, 1));
    if (!r || th > Math.PI - 1e-3) { out.push(p); continue; }
    const t = r / Math.tan(th / 2), p1 = p.clone().addScaledVector(u, t), p2 = p.clone().addScaledVector(v, t);
    const bis = u.clone().add(v).normalize(), c = p.clone().addScaledVector(bis, r / Math.sin(th / 2));
    let a0 = Math.atan2(p1.y - c.y, p1.x - c.x), a1 = Math.atan2(p2.y - c.y, p2.x - c.x), da = a1 - a0;
    while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    for (let k = 0; k <= seg; k++) { const ang = a0 + da * k / seg; out.push(V2(c.x + r * Math.cos(ang), c.y + r * Math.sin(ang))); }
  }
  return out;
}
// ranura en forma de estadio (asa): centro, ángulo del eje, largo total, ancho
function estadio(cx, cy, ang, largo, ancho, seg = 6) {
  const r = ancho / 2, l = Math.max(0, largo / 2 - r), d = V2(Math.cos(ang), Math.sin(ang)), nn = V2(-d.y, d.x), P = [];
  for (const [s, a0] of [[1, -Math.PI / 2], [-1, Math.PI / 2]]) {
    const c = V2(cx + d.x * l * s, cy + d.y * l * s);
    for (let k = 0; k <= seg; k++) { const a = a0 + k / seg * Math.PI, w = V2(Math.cos(a), Math.sin(a)); P.push(V2(c.x + (d.x * w.x + nn.x * w.y) * r, c.y + (d.y * w.x + nn.y * w.y) * r)); }
  }
  const h = new THREE.Path(); h.moveTo(P[0].x, P[0].y); P.slice(1).forEach(q => h.lineTo(q.x, q.y)); h.lineTo(P[0].x, P[0].y);
  return h;
}
// placa extruida (forma en x–z) de grosor T, con la cara de abajo en y = 0; devuelve [caras, cantos] sin índice
function placa(sh, T, bevT, bevS, curva = 4) {
  const eg = new THREE.ExtrudeGeometry(sh, { depth: T - 2 * bevT, bevelEnabled: bevT > 0, bevelThickness: bevT, bevelSize: bevS, bevelSegments: bevT > 0 ? 3 : 0, curveSegments: curva });
  eg.rotateX(Math.PI / 2); eg.translate(0, T - bevT, 0);
  const parte = gi => {
    const gr = eg.groups.filter(x => x.materialIndex === gi), g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {
      const A = eg.attributes[k], s = A.itemSize, n = gr.reduce((a, x) => a + x.count, 0), arr = new Float32Array(n * s); let o = 0;
      for (const x of gr) { arr.set(A.array.subarray(x.start * s, (x.start + x.count) * s), o); o += x.count * s; }
      g.setAttribute(k, new THREE.BufferAttribute(arr, s));
    }
    return g;
  };
  return [parte(0), parte(1)];
}

// ================================================================== TABLERO ESPINAL
// Tablero de polietileno soplado (184 × 44,5 × 5 cm, amarillo; opts.color), cantos y asas redondeados (16 asas: 7 por lado, 2 en
// la cabeza), estrechado hacia los pies, pasadores de acero en 6 asas, INMOVILIZADOR DE CABEZA (base, dos bloques de espuma
// forrada con el hueco de la oreja, cinchas de frente y de barbilla) y CINCHAS ARAÑA (una central y 6 transversales de colores,
// pasadas por las asas, con hebilla de avión en el lado izquierdo del herido). El herido lleva collarín.
// opts: paciente (true), seed / persona, inmovilizador (true), cinchas (true), collarin (true), color (0xe7ac0c), sombra (true)
// Marco: origen en el suelo, en el centro del tablero; la cabeza hacia +X; ancho en Z; la cara de arriba en y = 0,05.
export function makeTablero(R, opts = {}) {
  mats();
  const G = new THREE.Group(); G.name = 'tablero_espinal';
  const L = 1.84, W = 0.445, T = 0.05, xF = -L / 2, xH = L / 2, hwF = 0.175;
  const hw = x => x > -0.42 ? W / 2 : mix(hwF, W / 2, (x - xF) / (-0.42 - xF));
  // contorno (encogido lo que crece el bisel) y asas
  const bevT = 0.014, bevS = 0.008, e = bevS;
  const cont = contornoRedondeado([[xF, -hwF + e], [-0.42, -W / 2 + e], [xH, -W / 2 + e], [xH, W / 2 - e], [-0.42, W / 2 - e], [xF, hwF - e]], [0.055, 0.6, 0.07, 0.07, 0.6, 0.055], 10);
  const sh = new THREE.Shape(cont);
  const asas = [], ancA = 0.03 + 2 * bevS, xsA = [-0.78, -0.52, -0.26, 0.0, 0.26, 0.52, 0.76];
  for (const s of [-1, 1]) for (const x of xsA) {
    const x0 = x - 0.065, x1 = x + 0.065, z0 = hw(x0) - 0.05, z1 = hw(x1) - 0.05, ang = Math.atan2((z1 - z0) * s, x1 - x0);
    sh.holes.push(estadio(x, s * (hw(x) - 0.05), ang, 0.13 + 2 * bevS, ancA)); asas.push([x, s * (hw(x) - 0.05), ang]);
  }
  for (const s of [-1, 1]) { sh.holes.push(estadio(xH - 0.065, s * 0.1, Math.PI / 2, 0.11 + 2 * bevS, ancA)); }
  const [gCaras, gCantos] = placa(sh, T, bevT, bevS, 5);
  const mT = desgaste(new THREE.MeshStandardMaterial({ color: opts.color ?? 0xe7ac0c, roughness: 0.5, normalMap: rep(texGrano(), 16), normalScale: V2(0.22) }), { sucio: 0.45, rayas: 0.45, escala: 3, polvo: 0.15, colRaya: 0xf3dc98, rRaya: 0.72, mRaya: 0 });
  const tabla = new THREE.Group(); tabla.name = 'tabla';
  tabla.add(new THREE.Mesh(gCaras, mT), new THREE.Mesh(gCantos, mT));
  // pasadores de acero (para los mosquetones de las cinchas) en 6 asas
  asas.forEach(([x, z, ang], i) => { if (![1, 3, 5].includes(i % 7)) return; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, ancA + 0.004, 12).rotateX(Math.PI / 2), M.acero); c.position.set(x, T / 2, z); c.rotation.y = -ang; tabla.add(c); });
  sombras(tabla); G.add(tabla);
  if (opts.sombra !== false) {
    const P2 = []; for (let x = xF + 0.03; x < xH - 0.02; x += 0.012) for (let z = -hw(x) + 0.02; z < hw(x) - 0.02; z += 0.02) P2.push(x, 0.01, z);
    G.add(sombraContacto(P2, xF - 0.1, xH + 0.1, -0.32, 0.32, { res: 120, radio: 0.02, blur: 0.012, fuerza: 0.1, alto: 0.05 }));
  }
  const out = { G, largo: L, ancho: W, alto: T };
  // HERIDO (boca arriba, con collarín) sobre el tablero
  let P = null; const yH0 = T + 0.004;
  if (opts.paciente !== false && R && R.curioso) P = herido(R, { ...opts, persona: { cuerpo: 'hombre', ...(opts.persona || {}) } }, G, xH - 0.055, yH0);
  // INMOVILIZADOR DE CABEZA
  const extra = [];       // vértices de bloques y base (para que las cinchas pasen por encima)
  if (opts.inmovilizador !== false) {
    const hd = P ? huesoEn(P, 'head', G) : V(xH - 0.19, T + 0.09, 0);
    const xc = hd.x + 0.035, yE = hd.y, zIn = 0.094, hB = 0.165, base = T + 0.0;
    const mB = desgaste(new THREE.MeshStandardMaterial({ color: 0x2c2e32, roughness: 0.6, normalMap: rep(texGrano(), 20), normalScale: V2(0.3) }), { sucio: 0.35, rayas: 0.3, escala: 5, polvo: 0.12, colRaya: 0x6b6f75 });
    const mBl = desgaste(new THREE.MeshStandardMaterial({ color: opts.colorBloques ?? 0xc9461b, roughness: 0.52, normalMap: rep(texGrano(), 22), normalScale: V2(0.3) }), { sucio: 0.35, rayas: 0.25, escala: 5, polvo: 0.1, colRaya: 0xe8a080, rRaya: 0.6 });
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.008, 0.42, 2, 0.003), mB); pad.position.set(xc - 0.02, T + 0.004, 0); G.add(pad);
    // bloque: perfil lateral (x, y) con el hueco de la oreja, extruido hacia fuera y con la cara de fuera inclinada
    const bl = new THREE.Shape(contornoRedondeado([[-0.075, 0], [0.075, 0], [0.055, hB], [-0.06, hB]], [0.012, 0.012, 0.025, 0.025], 5));
    bl.holes.push(estadio(0, yE - base - 0.008, 0, 0.044, 0.044, 8));
    const bg = new THREE.ExtrudeGeometry(bl, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6 });
    const bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) { const y = bp.getY(i), z = bp.getZ(i); bp.setZ(i, z * (1 - 0.6 * cl(y / hB)) + 0.006); }
    bg.computeVertexNormals(); uvMetros(bg, 'xy');
    for (const s of [-1, 1]) {
      const g = s > 0 ? bg.clone() : espejoZ(bg); g.translate(xc, base + 0.008, s * zIn);
      const m = new THREE.Mesh(g, mBl); sombras(m); G.add(m);
      const p = g.attributes.position; for (let i = 0; i < p.count; i += 2) extra.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    // cinchas de la cabeza: frente y barbilla (sobre el collarín), de la base a la base pasando por encima de los bloques
    if (P) {
      const Vh = verticesEn(P, G, r => r === RG.head), Vc = [];
      P.G.updateMatrixWorld(true); G.updateMatrixWorld(true);
      const M4 = new THREE.Matrix4().copy(G.matrixWorld).invert();
      P.G.traverse(o => { if (o.isMesh && o.parent && o.parent.name === 'collarin') { const p = o.geometry.attributes.position, v = V(); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(M4); Vc.push(v.x, v.y, v.z); } } });
      const todos = new Float32Array([...Vh, ...Vc, ...extra]);
      // referencia: el centro de los ojos. La cincha de la frente, justo por encima de las cejas; la de la barbilla, sobre el
      // apoyo de la barbilla del collarín (sin tapar la boca)
      const Ve = verticesEn(P, G, r => r === RG.eye); let xe = 0; for (let i = 0; i < Ve.length; i += 3) xe += Ve[i]; xe = Ve.length ? xe / (Ve.length / 3) : hd.x + 0.04;
      for (const [xs, col] of [[xe + 0.052, 0x1a1b1d], [xe - 0.118, 0x1a1b1d]]) {
        const A = V(xs, T + 0.009, -0.215), B = V(xs, T + 0.009, 0.215);
        const c = cinchaSobre(todos, A, B, V(0, 1, 0), 0.05, { holgura: 0.003, suelo: () => T + 0.009 - A.y });
        G.add(sombras(new THREE.Mesh(cinta(c.pts, c.nrm, 0.05, 0.0022), matCincha(col))));
      }
    }
  }
  // CINCHAS ARAÑA: central (negra) y 6 transversales de colores por las asas del tablero
  if (P && opts.cinchas !== false) {
    const Vb = verticesEn(P, G), cols = [0xb3201b, 0xd9a514, 0x2153a8, 0x1f7a3f, 0xb3201b, 0x161719];
    const niveles = [0.52, 0.26, 0.0, -0.26, -0.52, -0.78];
    niveles.forEach((x, k) => {
      const zE = hw(x) - 0.05;
      const A = V(x, T + 0.002, -zE), B = V(x, T + 0.002, zE);
      const c = cinchaSobre(Vb, A, B, V(0, 1, 0), 0.05, { holgura: 0.005, suelo: () => 0.002 });
      // los dos extremos entran por el asa (bajan por el hueco)
      const pts = [V(x, 0.012, -zE + 0.004), V(x, T - 0.012, -zE), ...c.pts, V(x, T - 0.012, zE), V(x, 0.012, zE - 0.004)];
      const nrm = [V(0, 0, -1), V(0, 0.3, -1).normalize(), ...c.nrm, V(0, 0.3, 1).normalize(), V(0, 0, 1)];
      G.add(sombras(new THREE.Mesh(cinta(pts, nrm, 0.045, 0.0018), matCincha(cols[k]))));
      // hebilla de avión en el lado izquierdo (+z) del herido, donde la cincha empieza a bajar
      const ih = Math.round(2 + c.pts.length * 0.8), q = pts[ih], tg = pts[ih + 2].clone().sub(pts[ih - 2]).normalize(), ny = nrm[ih].clone();
      const hb = hebillaCerrada(); hb.position.copy(q).addScaledVector(ny, 0.001); hb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tg, ny, new THREE.Vector3().crossVectors(tg, ny))); G.add(hb);
    });
    // la central: del pecho a los tobillos, por encima de las transversales
    const A = V(0.6, T + 0.002, 0), B = V(-0.86, T + 0.002, 0);
    const c = cinchaSobre(Vb, A, B, V(0, 1, 0), 0.05, { holgura: 0.0075, suelo: () => 0.002 });
    G.add(sombras(new THREE.Mesh(cinta(c.pts, c.nrm, 0.05, 0.0018), matCincha(0x141517))));
  }
  if (P) {
    out.paciente = P;
    out.pacienteLocal = huesoEn(P, 'spine02', G).add(V(0, 0.1, 0));
    out.cabezaLocal = huesoEn(P, 'head', G);
    out.columnaLocal = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head'].map(b => huesoEn(P, b, G));
  } else { out.pacienteLocal = V(0, 0.2, 0); out.columnaLocal = []; }
  out.set = () => out;
  out.tris = triangulos(G);
  return out;
}

// CANTO DE CONTRACHAPADO: chapas de abedul (13 × 1,4 mm), líneas de cola y la película fenólica arriba y abajo (v = grosor)
let _chapas = null;
function texChapas() {
  return _chapas || (_chapas = lienzo(128, 512, (x, w, h) => {
    const n = 13, film = 0.035;
    for (let i = 0; i < n; i++) {
      const y0 = h * (film + (1 - 2 * film) * i / n), y1 = h * (film + (1 - 2 * film) * (i + 1) / n), c = i % 2 ? [214, 188, 146] : [198, 168, 122];
      x.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; x.fillRect(0, y0, w, y1 - y0);
      for (let k = 0; k < 40; k++) { const v = rnd(i * 50 + k) * 0.25; x.fillStyle = `rgba(90,60,30,${v * 0.35})`; x.fillRect(rnd(i * 31 + k * 7) * w, y0 + rnd(k * 3.3 + i) * (y1 - y0), 1 + rnd(k) * 30, 1); }
      x.fillStyle = 'rgba(70,48,28,0.85)'; x.fillRect(0, y1 - 1.2, w, 1.2);
    }
    x.fillStyle = '#3b2618'; x.fillRect(0, 0, w, h * film); x.fillRect(0, h * (1 - film), w, h * film);
  }));
}

// ================================================================== TABLA «JOTA» (tabla curva de rescate en vehículos)
// Tabla de tablero marino fenólico (183 × 43 × 1,8 cm) CURVA a lo largo (radio opts.radio, 3,6 m; la curvatura exacta del
// modelo real no la hemos encontrado), pintada (opts.color) con los cantos de contrachapado a la vista, 12 asas a los lados,
// 2 en el extremo de fuera y 3 pares de huecos estrechos para las cinchas. Se mete por el hueco de la puerta.
// Marco: origen en la «boca» (el punto del umbral por donde pasa la tabla, en la cara de abajo); la tabla entra hacia +X, Y
// arriba, ancho en Z. set({ entrar 0..1 }): la punta pasa de la boca (0) a opts.dentro (0,9 m) más allá (1); al ser un arco,
// la tabla desliza sobre sí misma (gira alrededor del centro de la curva), siempre apoyada en la boca.
// opts: radio (3,6), curva ('arriba': los extremos suben | 'abajo'), dentro (0,9), color (0xa82c0e), entrar (0)
export function makeJota(R, opts = {}) {
  mats();
  const G = new THREE.Group(); G.name = 'tabla_jota';
  const L = 1.83, W = 0.43, T = 0.018, Rc = opts.radio ?? 3.6, up = opts.curva === 'abajo' ? -1 : 1, Lin = opts.dentro ?? 0.9;
  // tabla plana: x = longitud de arco desde la punta (0 … L), z = ancho
  const sh = new THREE.Shape(contornoRedondeado([[0, -W / 2], [L, -W / 2], [L, W / 2], [0, W / 2]], [0.1, 0.06, 0.06, 0.1], 8));
  const xsA = [0.2, 0.48, 0.76, 1.04, 1.32, 1.6];
  for (const s of [-1, 1]) {
    for (const x of xsA) sh.holes.push(estadio(x, s * (W / 2 - 0.045), 0, 0.12, 0.032));
    for (const x of [0.34, 0.9, 1.46]) sh.holes.push(estadio(x, s * (W / 2 - 0.05), 0, 0.06, 0.014, 4));
    sh.holes.push(estadio(L - 0.055, s * 0.095, Math.PI / 2, 0.11, 0.032));
  }
  const bev = 0.0012;
  let [gC, gK] = placa(sh, T, bev, bev, 6);
  const tes = new TessellateModifier(0.16, 8);
  gC = tes.modify(gC); gK = tes.modify(gK);
  // se dobla: x → arco (la punta en la boca y el resto hacia −X), y → hacia dentro de la curva (z se invierte: así es un giro y
  // no una reflexión); coordenadas del pivote (centro de la curva). Las normales giran con cada punto.
  const doblar = g => {
    const p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const s = p.getX(i), y = p.getY(i), th = -s / Rc, d = Rc - up * y, a = up * th, c = Math.cos(a), sn = Math.sin(a);
      p.setXYZ(i, d * Math.sin(th), -up * d * Math.cos(th), -p.getZ(i));
      const nx = -nn.getX(i), ny = nn.getY(i);
      nn.setXYZ(i, c * nx - sn * ny, sn * nx + c * ny, -nn.getZ(i));
    }
    return g;
  };
  doblar(gC); doblar(gK);
  const ch = texChapas(); ch.repeat.set(3, 1 / T); ch.offset.set(0, bev / T);
  const mP = desgaste(new THREE.MeshStandardMaterial({ color: opts.color ?? 0xa82c0e, roughness: 0.4, normalMap: rep(texGrano(), 10), normalScale: V2(0.12) }), { sucio: 0.45, rayas: 0.55, escala: 3, polvo: 0.06, colRaya: 0xc9a777, rRaya: 0.78, mRaya: 0 });
  const mK = new THREE.MeshStandardMaterial({ map: ch, roughness: 0.7 });
  const giro = new THREE.Group(); giro.name = 'giro'; giro.position.set(0, up * Rc, 0); G.add(giro);
  const caras = new THREE.Mesh(gC, mP), cantos = new THREE.Mesh(gK, mK);
  giro.add(caras, cantos); sombras(giro);
  const out = { G, largo: L, ancho: W, grueso: T, radio: Rc };
  const enTabla = (s, h) => { const th = -s / Rc, d = Rc - up * h; return giro.localToWorld ? V(d * Math.sin(th), -up * d * Math.cos(th), 0) : V(); };
  out.set = (o = {}) => {
    const e = cl(o.entrar ?? out.entrar ?? 0); out.entrar = e;
    giro.rotation.z = up * e * Lin / Rc;
    G.updateMatrixWorld(true);
    const M4 = new THREE.Matrix4().compose(giro.position, giro.quaternion, giro.scale);
    out.puntaLocal = enTabla(0, T).applyMatrix4(M4);
    out.pacienteLocal = enTabla(0.75, T).applyMatrix4(M4).add(V(0, 0.1, 0));
    out.colaLocal = enTabla(L, T).applyMatrix4(M4);
    return out;
  };
  out.set({ entrar: opts.entrar ?? 0 });
  out.tris = triangulos(G);
  return out;
}

// ================================================================== EL COCHE DEL ACCIDENTE
// Carrocería, cristales, faros, pilotos y ruedas COPIADOS de projects/bomberados_guante/web/coche_ev.js (makeEV; ese archivo
// no se toca) y cambiados para este accidente: el coche se salió de la carretera y se empotró de frente contra la BIONDA, algo
// de lado (la esquina delantera derecha, +z, entra más): paragolpes y aletas aplastados con pliegues, capó cerrado y doblado
// hacia arriba en una cresta, faro derecho roto, parabrisas rajado desde la esquina del golpe y el airbag del volante disparado.
// La PUERTA DEL CONDUCTOR (−z) gira en sus bisagras (x = 0,93) y tiene grosor: chapa, cantos, panel interior (reposabrazos,
// tirador, bolsillo, altavoz) y marco de la ventanilla, que está REVENTADA (quedan trozos abajo, en el marco, y cubitos de
// cristal templado en el umbral, en el conductor y en el asfalto). Por el hueco se ve un interior hecho para planos cortos
// (asientos con laterales, salpicadero, volante, pedales, alfombra, consola, cinturón) y el CONDUCTOR SENTADO, inconsciente,
// con el cinturón puesto, las manos en los muslos y (opcional) el collarín.
// Sin marcas ni logotipos; las matrículas, sin letras.

// ---------------- medidas (m), las de coche_ev.js
const XF = 2.33, XR = -2.22, AF = 0.40, AR = 0.26, PF = 2.4, PT = 3.0;
const FYL = 0.33, FYH = 0.70, TYL = 0.37, TYH = 0.86;
const X1F = XF - AF, X1R = XR + AR;
const AXF = 1.40, AXR = -1.40, RT = 0.33, RA = 0.372, CLAD = 0.055;
const COWL = 1.0, HOODF = 1.98;
const SILL = 0.235, SKIRT = 0.36, YM = 0.60, RS = 0.085, TUMB = 0.05, CROWN = 0.03, ZWELL = 0.60, YBAY = 0.40;
// puerta del conductor (de la junta del pilar B a la de la aleta), suelo del habitáculo, umbral, cara de dentro de los laterales
const XD0 = -0.17, XD1 = 0.93, YSUELO = 0.28, YUMBRAL = 0.385, ZIN = 0.735;
function spl(tab) {        // Catmull-Rom por una tabla [[x, v], …] (x creciente)
  return x => {
    const n = tab.length; if (x <= tab[0][0]) return tab[0][1]; if (x >= tab[n - 1][0]) return tab[n - 1][1];
    let i = 0; while (x > tab[i + 1][0]) i++;
    const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(n - 1, i + 2)], h = p2[0] - p1[0];
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * h, t = (x - p1[0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}
const TOPC = spl([[X1R, 1.03], [-1.4, 1.02], [-0.5, 1.0], [0.4, 0.99], [COWL, 0.975], [1.5, 0.925], [X1F, 0.875]]);
const WID = spl([[X1R, 0.89], [-1.45, 0.915], [1.2, 0.915], [X1F, 0.895]]);
const HT = spl([[X1R, 1.03], [-1.86, 1.2], [-1.66, 1.38], [-1.42, 1.462], [-0.80, 1.497], [-0.05, 1.488], [0.32, 1.39], [0.70, 1.19], [COWL, 0.975]]);
function ringY(x, r) { let y = -1; for (const a of [AXF, AXR]) { const d = x - a; if (Math.abs(d) < r) y = Math.max(y, RT + Math.sqrt(r * r - d * d)); } return y; }
const NB = 6, NR = 4, NC = 5, NS = 14, NH = 8, NT = 12, NHALF = NB + NR + NC + NS + NH + NT + 1, LOOP = 2 * NHALF - 2, JT0 = NHALF - NT - 1;
const I3A = NB + NR + NC;      // primera fila del costado (tramo 3): el borde de abajo de la puerta
function halfSec(x) {
  const xc = cl(x, X1R, X1F), T = TOPC(xc), W = WID(xc), ySh = T - RS - CROWN, zTop = W - TUMB - RS;
  const zS = y => W - TUMB * Math.pow(cl((y - YM) / (ySh - YM)), 1.5) - 0.022 * Math.pow(cl((YM - y) / (YM - SILL)), 2);
  const mid = x > X1R + 0.02 && x < X1F - 0.02;
  const b = mid ? Math.max(SILL, ringY(x, RA)) : SILL, clad = Math.max(SKIRT, mid ? ringY(x, RA + CLAD) : -1), rB = 0.035;
  const zb = zS(b + rB) - rB, P = [];
  [0, 0.25, 0.5, ZWELL - 0.012, ZWELL + 0.012, (ZWELL + zb) / 2].forEach(z => P.push([z, z < ZWELL ? SILL : b, 0]));
  for (let i = 0; i < NR; i++) { const a = -Math.PI / 2 + i / NR * Math.PI / 2; P.push([zb + rB * Math.cos(a), b + rB + rB * Math.sin(a), 1]); }
  for (let i = 0; i < NC; i++) { const y = mix(b + rB, clad, i / NC); P.push([zS(y), y, 2]); }
  for (let i = 0; i < NS; i++) { const y = mix(clad, ySh, i / NS); P.push([zS(y), y, 3]); }
  for (let i = 0; i < NH; i++) { const a = i / NH * Math.PI / 2; P.push([zTop + RS * Math.cos(a), ySh + RS * Math.sin(a), 4]); }
  for (let i = 0; i <= NT; i++) { const z = zTop * (1 - i / NT); P.push([z, ySh + RS + CROWN * (1 - (z / zTop) ** 2), 5]); }
  return { P, T, W, ySh, zTop, yb: ySh + RS, zS };
}
const PIECE = halfSec(0).P.map(p => p[2]);
const rowPt = (P, j) => { const q = P[j < NHALF ? j : LOOP - j]; return j < NHALF ? q : [-q[0], q[1], q[2]]; };
function capS(x) {
  if (x > X1F) { const d = cl((x - X1F) / AF); return [Math.pow(Math.max(0, 1 - Math.pow(d, PF)), 1 / PF), FYL, FYH, y => -0.075 * sm(0.45, 0.85, y) ** 1.5 - 0.035 * sm(0.42, 0.24, y)]; }
  if (x < X1R) { const d = cl((X1R - x) / AR); return [Math.pow(Math.max(0, 1 - Math.pow(d, PT)), 1 / PT), TYL, TYH, y => 0.09 * sm(0.55, 1.0, y) ** 1.4 + 0.03 * sm(0.45, 0.26, y)]; }
  return [1, 0, 9, () => 0];
}
function capP(x, q, s, yl, yh, lean, p) { const c = cl(q[1], yl, yh); p.z = q[0] * s; p.y = c + (q[1] - c) * s; p.x = x + lean(p.y) * (1 - s * s); return p; }
function sideZ(x, y) {
  const P = halfSec(x).P;
  for (let j = NB + NR; j < NHALF - NT - 1; j++) { const a = P[j], b = P[j + 1]; if (y >= a[1] && y <= b[1]) return mix(a[0], b[0], (y - a[1]) / Math.max(1e-6, b[1] - a[1])); }
  return P[NB + NR][0];
}
// columnas de la carrocería: finas en el morro, la cola, los pasos de rueda y la puerta; cada 7 cm en el resto
function columnas() {
  const S = new Set(), esp = [COWL, HOODF, X1F, X1R, XD0, XD1];
  for (let i = 0; i <= 14; i++) { const f = i / 14 * Math.PI / 2; S.add(X1R - AR * Math.pow(Math.sin(f), 2 / PT)); S.add(X1F + AF * Math.pow(Math.sin(f), 2 / PF)); }
  for (let k = 1; k < 26; k++) { const s = 1 - k / 26; S.add(X1F + AF * Math.pow(1 - s ** PF, 1 / PF)); }
  for (let k = 1; k < 10; k++) { const s = 1 - k / 10; S.add(X1R - AR * Math.pow(1 - s ** PT, 1 / PT)); }
  S.add(XF); S.add(XR);
  const fuera = x => [AXF, AXR].every(a => Math.abs(x - a) > RA + CLAD + 0.012) && (x < XD0 - 0.01 || x > XD1 + 0.01);
  for (let x = X1R; x < X1F; x += 0.07) if (fuera(x)) S.add(x);
  for (const a of [AXF, AXR]) { for (let d = -(RA + CLAD + 0.01); d <= RA + CLAD + 0.011; d += 0.03) S.add(a + d); for (const d of [RA, RA + CLAD]) for (const e of [-0.0015, 0.0015]) { S.add(a + d + e); S.add(a - d + e); } }
  for (let k = 1; k < 24; k++) S.add(mix(XD0, XD1, k / 24));
  const L = [...S].filter(x => esp.every(e => Math.abs(x - e) > 0.004)).concat(esp).sort((a, b) => a - b);
  return L.filter((x, i) => i === 0 || x - L[i - 1] > 1e-7);
}

// ---------------- el GOLPE contra la bionda: plano vertical (normal n, hacia fuera del coche) que pasa por q. Lo que del frente
// (a la altura del paragolpes) queda más allá del plano se lleva hacia atrás hasta tocarlo, y la parte delantera de la chapa
// (0,6 m) se acorta en proporción, con pliegues; las aletas se abren y lo de arriba se levanta.
let GOLPE = null;
function prepararGolpe(o) {
  if (o.golpe === false) { GOLPE = null; return; }
  const psi = o.angBionda ?? 0.24, pen = o.hundido ?? 0.15, n = V(Math.cos(psi), 0, Math.sin(psi)), q = V(XF - pen, 0.6, 0);
  const N = 211, z0 = -1.05, dz = 0.01, c = new Float32Array(N), xf = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const z = z0 + i * dz; let x = caraX(z, 0.55, true); if (x === null) x = X1F; xf[i] = x;
    const d = ((x - q.x) * n.x + (z - q.z) * n.z) / n.x;
    c[i] = d > 0.04 ? d : d > -0.04 ? (d + 0.04) ** 2 / 0.16 : 0;
  }
  for (let it = 0; it < 5; it++) { const a = c.slice(); for (let i = 1; i < N - 1; i++) c[i] = (a[i - 1] + 2 * a[i] + a[i + 1]) / 4; }
  GOLPE = { c, xf, z0, dz, N, n, q };
}
function golpeZ(z) { const G = GOLPE, f = cl((z - G.z0) / G.dz, 0, G.N - 1.001), i = Math.floor(f), t = f - i; return [mix(G.c[i], G.c[i + 1], t), mix(G.xf[i], G.xf[i + 1], t)]; }
function golpe(p) {
  if (!GOLPE || p.x < 1.3) return p;
  const [c, xf] = golpeZ(p.z); if (c < 1e-5) return p;
  const w = sm(xf - 0.6, xf - 0.03, p.x), banda = mix(0.72, 1, sm(0.12, 0.3, p.y)) * (1 - 0.18 * sm(0.86, 1.02, p.y)), k = c * banda;
  const pl = Math.sin(Math.PI * cl(w)) * k, f = Math.sin((p.x - xf) * 47 + p.y * 11 + p.z * 5) * Math.sin(p.z * 17 - p.y * 29);
  p.x -= k * w - 0.05 * pl * f;
  p.z += Math.sign(p.z) * sm(0.55, 0.85, Math.abs(p.z)) * pl * (0.1 + 0.07 * f);
  p.y += sm(0.76, 0.9, p.y) * pl * (0.08 + 0.06 * f);
  return p;
}

// ---------------- carrocería: secciones cerradas a lo largo de x. Grupos: 0 pintura, 1 plástico negro, 2 bajos. Sin el capó ni
// el hueco de los cristales; la chapa de la PUERTA DEL CONDUCTOR sale aparte (geometría propia, en el marco del coche).
function carroceria(mats, o) {
  const cols = columnas(), L = LOOP, nc = cols.length, p = { x: 0, y: 0, z: 0 };
  const pos = new Float32Array(nc * L * 3), raw = new Float32Array(nc * L * 3), uv = new Float32Array(nc * L * 2);
  for (let i = 0; i < nc; i++) {
    const x = cols[i], { P } = halfSec(x), [s, yl, yh, lean] = capS(x); let acc = 0, pz = 0, py = 0;
    for (let j = 0; j < L; j++) {
      capP(x, rowPt(P, j), s, yl, yh, lean, p); raw.set([p.x, p.y, p.z], (i * L + j) * 3);
      if (j) acc += Math.hypot(p.z - pz, p.y - py); pz = p.z; py = p.y; uv.set([x, acc], (i * L + j) * 2);
    }
  }
  CARA.F = rasterCara(raw, cols, L, true); CARA.T = rasterCara(raw, cols, L, false);
  prepararGolpe(o);
  for (let k = 0; k < nc * L; k++) { p.x = raw[k * 3]; p.y = raw[k * 3 + 1]; p.z = raw[k * 3 + 2]; golpe(p); pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; }
  const pr = j => PIECE[j < NHALF ? j : LOOP - j], Gr = [[], [], []], puerta = [];
  for (let i = 0; i < nc - 1; i++) {
    const xm = (cols[i] + cols[i + 1]) / 2, mid = xm > X1R + 0.02 && xm < X1F - 0.02, enP = xm > XD0 && xm < XD1;
    for (let j = 0; j < L; j++) {
      const jn = (j + 1) % L, pc = j < NHALF - 1 ? pr(j) : pr(jn);
      if (pc === 5 && xm > X1R && xm < HOODF) continue;
      const a = i * L + j, b = (i + 1) * L + j, c = (i + 1) * L + jn, d = i * L + jn;
      if (enP && j >= NHALF - 1 && (pc === 3 || pc === 4)) { puerta.push(a, b, d, b, c, d); continue; }
      Gr[!mid ? 0 : pc === 0 ? 2 : pc <= 2 ? 1 : 0].push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry(), idx = new Uint32Array(Gr[0].length + Gr[1].length + Gr[2].length);
  idx.set(Gr[0]); idx.set(Gr[1], Gr[0].length); idx.set(Gr[2], Gr[0].length + Gr[1].length);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.addGroup(0, Gr[0].length, 0); geo.addGroup(Gr[0].length, Gr[1].length, 1); geo.addGroup(Gr[0].length + Gr[1].length, Gr[2].length, 2);
  geo.computeVertexNormals();
  const nn = geo.attributes.normal, nv = V();   // la línea del centro del morro y de la cola: sin arista
  for (const i of [0, nc - 1]) for (let j = 1; j < NHALF - 1; j++) {
    const a = i * L + j, b = i * L + (LOOP - j); nv.set(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), 0).normalize(); nn.setXYZ(a, nv.x, nv.y, 0); nn.setXYZ(b, nv.x, nv.y, 0);
  }
  // chapa de la puerta: sus vértices (marco del coche) con las normales de la carrocería entera (sin arista en las juntas)
  const usados = new Map(), dp = [], dn = [], du = [], di = [];
  for (const v of puerta) { if (!usados.has(v)) { usados.set(v, dp.length / 3); dp.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); du.push(uv[v * 2], uv[v * 2 + 1]); } di.push(usados.get(v)); }
  const gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); gP.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2)); gP.setIndex(di); gP.computeVertexNormals();
  // daño por vértice (lo que el golpe ha movido la chapa): el shader del polvo la pone mate, sin barniz y rayada
  const dano = new Float32Array(nc * L);
  for (let k = 0; k < nc * L; k++) dano[k] = cl((Math.hypot(pos[k * 3] - raw[k * 3], pos[k * 3 + 1] - raw[k * 3 + 1], pos[k * 3 + 2] - raw[k * 3 + 2]) - 0.015) / 0.07);
  geo.setAttribute('aDano', new THREE.BufferAttribute(dano, 1));
  return { mesh: new THREE.Mesh(geo, [mats.paint, mats.trim, mats.under]), cols, pos, raw, L, puerta: gP };
}
const CARA = {}, CZ0 = -0.9975, CY0 = 0.1025, CN = 400, CMY = 240, CD = 0.005;
function rasterCara(raw, cols, L, frente) {
  const H = new Float32Array(CN * CMY).fill(NaN), P = k => [raw[k * 3 + 2], raw[k * 3 + 1], raw[k * 3]];
  const tri = (A, Bv, C) => {
    const z0 = Math.min(A[0], Bv[0], C[0]), z1 = Math.max(A[0], Bv[0], C[0]), y0 = Math.min(A[1], Bv[1], C[1]), y1 = Math.max(A[1], Bv[1], C[1]);
    const den = (Bv[1] - C[1]) * (A[0] - C[0]) + (C[0] - Bv[0]) * (A[1] - C[1]); if (Math.abs(den) < 1e-12) return;
    for (let iy = Math.max(0, Math.ceil((y0 - CY0) / CD)); iy <= Math.min(CMY - 1, Math.floor((y1 - CY0) / CD)); iy++)
      for (let iz = Math.max(0, Math.ceil((z0 - CZ0) / CD)); iz <= Math.min(CN - 1, Math.floor((z1 - CZ0) / CD)); iz++) {
        const z = CZ0 + iz * CD, y = CY0 + iy * CD;
        const w1 = ((Bv[1] - C[1]) * (z - C[0]) + (C[0] - Bv[0]) * (y - C[1])) / den, w2 = ((C[1] - A[1]) * (z - C[0]) + (A[0] - C[0]) * (y - C[1])) / den, w3 = 1 - w1 - w2;
        if (w1 < -1e-4 || w2 < -1e-4 || w3 < -1e-4) continue;
        const x = w1 * A[2] + w2 * Bv[2] + w3 * C[2], k = iy * CN + iz;
        if (isNaN(H[k]) || (frente ? x > H[k] : x < H[k])) H[k] = x;
      }
  };
  for (let i = 0; i < cols.length - 1; i++) {
    if (frente ? cols[i] < X1F - 0.12 : cols[i + 1] > X1R + 0.12) continue;
    for (let j = 0; j < L; j++) { const jn = (j + 1) % L, a = P(i * L + j), b = P((i + 1) * L + j), c = P((i + 1) * L + jn), d = P(i * L + jn); tri(a, b, d); tri(b, c, d); }
  }
  return H;
}
// ---------------- cristales (parabrisas, ventanillas, techo y luna). Grupos: 0 cristal, 1 negro brillante (pilares, marcos),
// 2 chapa (pilar C). Sin la ventanilla del conductor (va en la puerta). Por las dos caras: se ven desde dentro.
const NGS = 12, NGA = 8, NGT = 12, NGH = NGS + NGA + NGT + 1, GL = 2 * NGH - 1;
function ghHalf(x) {
  const S = halfSec(x), wb = S.zTop, yb = S.yb, h = Math.max(0, HT(x) - S.T), k = cl(h / 0.45);
  const wr = wb - 0.17 * k, cr = CROWN + 0.006 * cl(h / 0.15), rr = Math.min(0.10, 0.35 * h), ye = HT(x) - cr;
  const y1 = Math.max(yb, ye - rr), ze = Math.max(1e-5, wr - rr), P = [];
  const t1 = y1 - yb > 1e-4 ? Math.min(0.25, 0.02 / (y1 - yb)) : 0.1;
  for (let i = 0; i < NGS; i++) { const t = i === 0 ? 0 : mix(t1, 1, (i - 1) / (NGS - 1)); P.push([mix(wb, wr, t), mix(yb, y1, t), i === 0 ? 0 : 1]); }
  for (let i = 0; i < NGA; i++) { const a = i / NGA * Math.PI / 2; P.push([ze + rr * Math.cos(a), ye - rr + rr * Math.sin(a), 2]); }
  for (let i = 0; i <= NGT; i++) { const z = ze * (1 - i / NGT); P.push([z, ye + cr * (1 - (z / ze) ** 2), 3]); }
  return P;
}
function cristales(cols, mats) {
  const cs = cols.filter(x => x >= X1R - 1e-6 && x <= COWL + 1e-6), nc = cs.length, pos = new Float32Array(nc * GL * 3);
  cs.forEach((x, i) => { const P = ghHalf(x); for (let j = 0; j < GL; j++) { const q = P[j < NGH ? j : GL - 1 - j]; pos.set([x, q[1], j < NGH ? q[0] : -q[0]], (i * GL + j) * 3); } });
  const pg = j => (j < NGH ? j : GL - 1 - j), pc0 = ghHalf(0).map(q => q[2]), G = [[], [], []], para = [];
  for (let i = 0; i < nc - 1; i++) {
    const xm = (cs[i] + cs[i + 1]) / 2;
    for (let j = 0; j < GL - 1; j++) {
      const pc = pc0[pg(j < NGH - 1 ? j : j + 1)];
      if (pc <= 1 && j >= NGH - 1 && xm > XD0 && xm < XD1) continue;          // la ventanilla del conductor
      let m = 0;
      if (pc === 0) m = 1;
      else if (pc === 1) m = xm > -0.22 && xm < XD0 ? 1 : xm < -1.22 ? 2 : 0;
      else if (pc === 2) m = 1;
      else m = (xm > -0.07 && xm < 0.04) || (xm > -1.50 && xm < -1.40) ? 1 : 0;
      const a = i * GL + j, b = (i + 1) * GL + j, c = b + 1, d = a + 1;
      G[m].push(a, b, d, b, c, d);
      if (pc === 3 && xm > 0.3) para.push(a, b, d, b, c, d);              // el parabrisas (para las grietas)
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex([...G[0], ...G[1], ...G[2]]);
  geo.addGroup(0, G[0].length, 0); geo.addGroup(G[0].length, G[1].length, 1); geo.addGroup(G[0].length + G[1].length, G[2].length, 2);
  geo.computeVertexNormals();
  // capa de las grietas sobre el parabrisas (1,5 mm por fuera), uv: u a lo ancho, v de abajo arriba
  const gp = new THREE.BufferGeometry(), pp = new Float32Array(pos.length), uvp = new Float32Array(pos.length / 3 * 2), N = geo.attributes.normal.array;
  for (let i = 0; i < pos.length / 3; i++) { for (let a = 0; a < 3; a++) pp[i * 3 + a] = pos[i * 3 + a] + N[i * 3 + a] * 0.0015; uvp[i * 2] = 0.5 + pos[i * 3 + 2] / 1.5; uvp[i * 2 + 1] = (COWL - pos[i * 3]) / (COWL - 0.3); }
  gp.setAttribute('position', new THREE.BufferAttribute(pp, 3)); gp.setAttribute('uv', new THREE.BufferAttribute(uvp, 2)); gp.setIndex(para); gp.computeVertexNormals();
  return { mesh: new THREE.Mesh(geo, [mats.glass, mats.glossD, mats.paintD]), grietas: gp };
}
// ---------------- piezas pegadas a la cara del morro o de la cola (faros, pilotos, matrículas, rejilla)
function caraX(z, y, frente) {
  const H = frente ? CARA.F : CARA.T, fz = (z - CZ0) / CD, fy = (y - CY0) / CD, iz = Math.floor(fz), iy = Math.floor(fy);
  if (!H || iz < 0 || iy < 0 || iz >= CN - 1 || iy >= CMY - 1) return null;
  const tz = fz - iz, ty = fy - iy; let s = 0, w = 0;
  for (const [dz, dy, k] of [[0, 0, (1 - tz) * (1 - ty)], [1, 0, tz * (1 - ty)], [0, 1, (1 - tz) * ty], [1, 1, tz * ty]]) { const v = H[(iy + dy) * CN + iz + dz]; if (!isNaN(v)) { s += v * k; w += k; } }
  return w > 0.2 ? s / w : null;
}
function parche(G, fn, nu, nv, mat, frente, off = 0.003) {
  const pos = [], uv = [], idx = [], p = { x: 0, y: 0, z: 0 }, e = 0.01, sg = frente ? 1 : -1;
  const X = (z, y) => { const x = caraX(z, y, frente); return x === null ? (frente ? X1F : X1R) : x; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [z, y] = fn(i / nu, j / nv), x = X(z, y), gz = (X(z + e, y) - X(z - e, y)) / (2 * e), gy = (X(z, y + e) - X(z, y - e)) / (2 * e), l = Math.hypot(1, gz, gy);
    p.x = x + sg * off / l; p.y = y - sg * gy * off / l; p.z = z - sg * gz * off / l; if (frente) golpe(p);
    pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  let sx = 0; const n = g.attributes.normal; for (let i = 0; i < n.count; i++) sx += n.getX(i);
  if ((sx > 0) !== frente) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, mat); G.add(m); return m;
}
function texFaro(roto) {
  const draw = em => (x, w, h) => {
    x.fillStyle = em ? '#000' : '#0d0f12'; x.fillRect(0, 0, w, h);
    if (!em) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a2e33'); g.addColorStop(0.5, '#0c0d10'); g.addColorStop(1, '#1b1e22'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    x.fillStyle = em ? '#fff' : '#f2f4f6'; x.fillRect(8, 6, w - 16, 9);
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.18 + i * 0.17), cy = h * 0.62, r = h * 0.2;
      if (!em) { const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r); g.addColorStop(0, '#e9edf0'); g.addColorStop(0.5, '#7d858d'); g.addColorStop(1, '#22262b'); x.fillStyle = g; }
      else x.fillStyle = '#000';
      x.beginPath(); x.ellipse(cx, cy, r * 1.3, r, 0, 0, 6.3); x.fill();
      x.fillStyle = em ? '#333' : '#fbfcfd'; x.beginPath(); x.arc(cx, cy, r * 0.32, 0, 6.3); x.fill();
    }
    if (roto) { x.fillStyle = '#050505'; x.beginPath(); x.moveTo(w, h * 0.1); for (let i = 0; i <= 12; i++) x.lineTo(w - w * (0.06 + 0.3 * rnd(i * 3.3)) * (i % 2 ? 0.7 : 1.1), h * i / 12); x.lineTo(w, h); x.fill(); }
  };
  return [lienzo(512, 64, draw(false)), lienzo(512, 64, draw(true))];
}
function texGrietas(cx0 = 0.93) {   // el cristal del faro, roto: grietas desde el lado del golpe y un trozo que falta
  return lienzo(1024, 128, (x, w, h) => {
    x.fillStyle = 'rgba(255,255,255,0.13)'; x.fillRect(0, 0, w, h);
    const cx = w * cx0, cy = h * 0.55;
    x.globalCompositeOperation = 'destination-out'; x.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 2; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * (60 + 40 * rnd(i)), cy + Math.sin(a) * (34 + 25 * rnd(i + 4))); } x.fill();
    x.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 15; k++) {
      let px = cx + 40 * Math.cos(k), py = cy + 25 * Math.sin(k), a = (k / 15) * Math.PI * 2 + rnd(k) * 0.3;
      x.strokeStyle = `rgba(235,240,245,${0.55 + 0.4 * rnd(k + 9)})`; x.lineWidth = 1.2 + rnd(k) * 1.4; x.beginPath(); x.moveTo(px, py);
      const L = 60 + rnd(k * 7) * (Math.abs(Math.cos(a)) > 0.5 ? 520 : 90);
      for (let s = 0; s < L; s += 14) { a += (rnd(k * 31 + s) - 0.5) * 0.5; px += Math.cos(a) * 14; py += Math.sin(a) * 14 * 0.45; x.lineTo(px, py); }
      x.stroke();
    }
  });
}
function texParabrisas() {      // parabrisas laminado rajado: grietas largas desde la esquina del golpe (abajo a la derecha) y una estrella
  return lienzo(1024, 640, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const raja = (x0, y0, a0, L, gros, k) => {
      let px = x0, py = y0, a = a0; x.lineWidth = gros; x.strokeStyle = `rgba(242,246,248,${0.55 + 0.35 * rnd(k)})`; x.beginPath(); x.moveTo(px, py);
      for (let s = 0; s < L; s += 9) { a += (rnd(k * 13.7 + s * 0.31) - 0.5) * 0.35; px += Math.cos(a) * 9; py += Math.sin(a) * 9; x.lineTo(px, py); if (rnd(k * 3.1 + s) < 0.012 && gros > 0.9) raja(px, py, a + (rnd(s + k) - 0.5) * 1.6, L * 0.3, gros * 0.7, k * 7 + s); }
      x.stroke();
    };
    const ox = w * 0.97, oy = h * 0.08;     // u alto = +z (derecha), v bajo = abajo del parabrisas
    for (let k = 0; k < 11; k++) raja(ox, oy, Math.PI * (0.55 + 0.5 * k / 10) + (rnd(k) - 0.5) * 0.2, 260 + rnd(k * 5) * 620, 1.6 + rnd(k * 2) * 1.2, k + 1);
    const sx = w * 0.7, sy = h * 0.42;      // estrella (golpe de una piedra o de un trozo) con anillos
    for (let k = 0; k < 14; k++) raja(sx, sy, k / 14 * TAU + rnd(k + 40) * 0.3, 40 + rnd(k * 9) * 140, 1.2, k + 60);
    for (let r = 0; r < 3; r++) { x.strokeStyle = 'rgba(240,244,246,0.5)'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, rr = 14 + r * 13 + rnd(i + r * 30) * 6; x[i ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.stroke(); }
    const g = x.createRadialGradient(sx, sy, 0, sx, sy, 18); g.addColorStop(0, 'rgba(250,252,253,0.85)'); g.addColorStop(1, 'rgba(250,252,253,0)'); x.fillStyle = g; x.beginPath(); x.arc(sx, sy, 18, 0, TAU); x.fill();
  });
}
function texMatricula() {
  return lienzo(520, 112, (x, w, h) => {
    x.fillStyle = '#f1f1ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d3e98'; x.fillRect(0, 0, 44, h);
    x.fillStyle = '#e8c21a'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.arc(22 + Math.cos(a) * 12, 40 + Math.sin(a) * 12, 1.8, 0, 6.3); x.fill(); }
    x.strokeStyle = '#2a2a2a'; x.lineWidth = 5; x.strokeRect(2.5, 2.5, w - 5, h - 5);
  });
}
function texPanal() {
  return lienzo(256, 64, (x, w, h) => {
    x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#34373b'; x.lineWidth = 2.2;
    for (let r = -1; r < 6; r++) for (let c = -1; c < 18; c++) { const cx = c * 16 + (r % 2 ? 8 : 0), cy = r * 13; x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.283 + 0.52; x.lineTo(cx + Math.cos(a) * 8.5, cy + Math.sin(a) * 8.5); } x.stroke(); }
  });
}
function texPiloto() {
  return lienzo(1024, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a0608'); g.addColorStop(0.5, '#2c0204'); g.addColorStop(1, '#4a0507'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,60,60,0.25)'; for (let i = 0; i < w; i += 6) x.fillRect(i, 0, 2, h);
    x.fillStyle = '#8a0c10'; x.fillRect(20, h * 0.3, w * 0.2, h * 0.4); x.fillRect(w * 0.78, h * 0.3, w * 0.2, h * 0.4);
  });
}
// ---------------- rueda de 18": neumático con dibujo, llanta de 5 radios en V, disco y pinza (algo menos densa que la original)
let _dibujo = null;
function dibujo() {
  return _dibujo || (_dibujo = normalDe(2048, 256, (x, w, h) => {
    x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#909090'; x.fillRect(0, h * 0.10, w, 5); x.fillRect(0, h * 0.90 - 5, w, 5);
    x.fillStyle = '#b4b4b4'; x.fillRect(0, h * 0.22, w, h * 0.56);
    x.fillStyle = '#1e1e1e'; for (const v of [0.35, 0.45, 0.55, 0.65]) x.fillRect(0, h * v - 3, w, 6);
    for (let i = 0; i < 72; i++) { const u = i / 72 * w; x.save(); x.translate(u, 0); x.fillRect(0, h * 0.22, 4, h * 0.13); x.fillRect(8, h * 0.65, 4, h * 0.13); for (let k = 0; k < 3; k++) x.fillRect(14, h * (0.38 + k * 0.1), 2, h * 0.04); x.restore(); }
  }, 3));
}
function rueda(M, caliperAng, giro = 0) {
  const g = new THREE.Group(), add = (geo, mat, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.rotation.z = giro; g.add(m); return m; };
  const pr = [V2(0.228, -0.1), V2(0.24, -0.107)];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, c = Math.cos(a), s = Math.abs(Math.sin(a)); pr.push(V2(0.276 + 0.054 * Math.pow(s, 2 / 3), -0.1125 * Math.sign(c) * Math.pow(Math.abs(c), 2 / 3))); }
  pr.push(V2(0.24, 0.107), V2(0.228, 0.1));
  const tg = new THREE.LatheGeometry(pr, 46); tg.rotateX(Math.PI / 2);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); if (y < -0.3215) tp.setY(i, -0.3215); tp.setZ(i, tp.getZ(i) * (1 + 0.05 * sm(-0.24, -0.33, y))); }
  tg.computeVertexNormals(); add(tg, M.tyre);
  const Rr = 0.218, r1 = 0.074, r2 = 0.196, sh = new THREE.Shape(), w = r => mix(0.019, 0.04, (r - r1) / (r2 - r1));
  sh.absarc(0, 0, Rr, 0, Math.PI * 2, false);
  for (let k = 0; k < 5; k++) {
    const a0 = k * 2 * Math.PI / 5, a1 = (k + 1) * 2 * Math.PI / 5, pts = [];
    for (let i = 0; i <= 8; i++) { const a = mix(a0 + w(r2) / r2, a1 - w(r2) / r2, i / 8); pts.push([r2 * Math.cos(a), r2 * Math.sin(a)]); }
    for (let i = 1; i < 5; i++) { const r = mix(r2, r1, i / 5), a = a1 - w(r) / r; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
    for (let i = 0; i <= 3; i++) { const a = mix(a1 - w(r1) / r1, a0 + w(r1) / r1, i / 3); pts.push([r1 * Math.cos(a), r1 * Math.sin(a)]); }
    for (let i = 1; i < 5; i++) { const r = mix(r1, r2, i / 5), a = a0 + w(r) / r; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
    const hole = new THREE.Path(); hole.moveTo(...pts[0]); pts.slice(1).forEach(q => hole.lineTo(...q)); hole.closePath(); sh.holes.push(hole);
    const v = new THREE.Path(), r3 = 0.13, wv = r => (r - r3) * 0.3; v.moveTo(r3 * Math.cos(a0), r3 * Math.sin(a0));
    for (let i = 1; i <= 4; i++) { const r = mix(r3, r2 - 0.004, i / 4), da = wv(r) / r; v.lineTo(r * Math.cos(a0 - da), r * Math.sin(a0 - da)); }
    for (let i = 4; i >= 1; i--) { const r = mix(r3, r2 - 0.004, i / 4), da = wv(r) / r; v.lineTo(r * Math.cos(a0 + da), r * Math.sin(a0 + da)); }
    v.closePath(); sh.holes.push(v);
  }
  const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.0045, bevelSegments: 2, curveSegments: 22 });
  const fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const r = Math.hypot(fp.getX(i), fp.getY(i)); fp.setZ(i, fp.getZ(i) + 0.05 - 0.034 * Math.pow(cl(1 - r / Rr), 1.2)); }
  fg.computeVertexNormals(); add(fg, M.rim);
  const barrel = new THREE.CylinderGeometry(0.217, 0.217, 0.2, 36, 1, true); barrel.rotateX(Math.PI / 2); add(barrel, M.rimIn, -0.02);
  add(new THREE.TorusGeometry(0.221, 0.0085, 6, 48), M.rim, 0.083);
  const hub = new THREE.CylinderGeometry(0.046, 0.05, 0.02, 24); hub.rotateX(Math.PI / 2); add(hub, M.rimIn, 0.052);
  const cap = new THREE.CylinderGeometry(0.03, 0.03, 0.008, 24); cap.rotateX(Math.PI / 2); add(cap, M.gloss, 0.064);
  for (let k = 0; k < 5; k++) { const n = new THREE.CylinderGeometry(0.0105, 0.0105, 0.016, 6); n.rotateX(Math.PI / 2); const a = (k + 0.5) * 2 * Math.PI / 5; n.translate(Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.058); add(n, M.rim); }
  const disc = new THREE.CylinderGeometry(0.168, 0.168, 0.026, 36); disc.rotateX(Math.PI / 2); add(disc, M.disc, -0.035);
  const cs = new THREE.Shape(); cs.absarc(0, 0, 0.192, -0.45, 0.45, false); cs.absarc(0, 0, 0.128, 0.45, -0.45, true);
  const cg = new THREE.ExtrudeGeometry(cs, { depth: 0.058, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
  cg.rotateZ(caliperAng - giro); add(cg, M.caliper, -0.068);
  return sombras(g);
}

// POLVO Y BARRO de la carretera en la parte baja de la carrocería (por la altura en el marco del coche): más claro y mate, sin
// barniz. o: y0, y1 (de dónde a dónde se desvanece), fuerza, escala (de la mancha, por metro de uv)
function polvoCoche(m, o = {}) {
  const U = { tRu: { value: texRuido() }, uP: { value: new THREE.Vector4(o.y0 ?? 0.16, o.y1 ?? 0.72, o.fuerza ?? 0.8, o.escala ?? 1.6) } };
  const prev = m.onBeforeCompile, k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDano; varying vec3 vPc; varying vec2 vUc; varying float vDano;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPc = position; vUc = uv; vDano = aDano;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRu; uniform vec4 uP; varying vec3 vPc; varying vec2 vUc; varying float vDano; float cPolvo = 0.0, cDano = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 cR = texture2D( tRu, vUc * uP.w ), cR2 = texture2D( tRu, vUc * uP.w * 4.1 + vec2( 0.4, 0.2 ) );
        float cAlt = 1.0 - smoothstep( uP.x, uP.y, vPc.y + 0.14 * ( cR.r - 0.5 ) );
        cPolvo = clamp( uP.z * cAlt * ( 0.5 + 0.65 * cR.g ) * ( 0.75 + 0.5 * cR2.b ), 0.0, 1.0 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.40, 0.36, 0.30 ), cPolvo * 0.72 );
        cDano = smoothstep( 0.0, 0.9, vDano ) * ( 0.6 + 0.5 * cR2.r );
        float cRaya = smoothstep( 0.5, 0.85, texture2D( tRu, vUc * vec2( 2.5, 11.0 ) ).a ) * cDano;
        diffuseColor.rgb *= 1.0 - 0.22 * cDano * cR.b;
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.78, 0.79, 0.8 ), cRaya * 0.55 );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix( roughnessFactor, 0.92, cPolvo );
        roughnessFactor = mix( roughnessFactor, 0.55 + 0.25 * cR.g, clamp( cDano, 0.0, 1.0 ) );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat *= ( 1.0 - cPolvo ) * ( 1.0 - 0.85 * clamp( cDano, 0.0, 1.0 ) );
        #endif`);
  };
  m.customProgramCacheKey = () => k0 + '|polvoC';
  return m;
}

// ---------------- CONDUCTOR SENTADO (marco del cuerpo): la espalda echada atrás contra el respaldo y algo hundida (inconsciente),
// los muslos hacia delante, las espinillas al suelo y las manos sobre los muslos. La altura de la cadera sobre los talones
// (alto) se ajusta tumbando más o menos la espinilla. Se hornea como el herido.
function sentar(P, o = {}) {
  const k = P.info.H / 1.79, alto = o.alto ?? 0.25, C = P.C;
  let kn = 0.8;
  const d0 = s => n3((s === 'L' ? 1 : -1) * 0.1, 0.13, 1);
  const enCuerpo = b => { P.mesh.updateMatrixWorld(true); return P.mesh.worldToLocal(P.bone[b].getWorldPosition(V())); };
  const posar = () => {
    P.posar('depie');
    P.girar('spine05', -(o.recl ?? 0.34), 0, 0); P.girar('spine03', 0.1, 0, 0); P.girar('spine01', 0.05, 0, 0);
    if (o.collarin) { P.girar('neck01', 0.14, 0, 0); P.girar('head', 0.05, 0.03, 0.02); }
    else { P.girar('neck01', 0.3, 0.1, 0.05); P.girar('head', 0.26, 0.18, 0.12); }
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const L = LIMBS(s);
      P.apuntar(L.ul, d0(s));
      P.apuntar(L.ll, n3(sg * 0.035, -Math.cos(kn), Math.sin(kn)));
      P.apuntar([`foot.${s}`], n3(sg * 0.12, -0.5, 1));
    }
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const W = enCuerpo(`upperleg01.${s}`).addScaledVector(d0(s), 0.21 * k).add(V(-sg * 0.02, 0.1 * k, 0));
      P.ik(s, W, V(sg * 0.8, -0.3, -0.6));
      manoA(P, s, V(-sg * 0.18, -0.22, 1), V(sg * 0.1, -1, 0.05), 0.35);
    }
    P.G.updateMatrixWorld(true);
  };
  for (let it = 0; it < 3; it++) {
    posar();
    const { pos } = piel(P), hc = enCuerpo('upperleg01.L').add(enCuerpo('upperleg01.R')).multiplyScalar(0.5);
    let yt = 1e9; for (let i = 0; i < C.nv; i++) if (C.reg[i] === RG.foot) yt = Math.min(yt, pos[i * 3 + 1]);
    const err = (hc.y - yt) - alto;
    kn = cl(kn + err / (0.45 * k * Math.max(0.3, Math.sin(kn))), 0.25, 1.35);
  }
  posar();
  P.caderaCuerpo = enCuerpo('upperleg01.L').add(enCuerpo('upperleg01.R')).multiplyScalar(0.5);
  hornear(P);
  P.sentado = true;
  return P;
}

// ---------------- PUERTA: perfil del interior (de la cintura abajo) con el reposabrazos, el bolsillo y el inserto de tela.
// Devuelve [[zMag, y, grupo], …] de arriba (pegado a la chapa en la cintura) a abajo (pegado a la chapa en el faldón);
// zMag = distancia al plano central (la z con el signo del lado). Grupos: 0 plástico, 1 tela, 2 reposabrazos (tapizado).
const NIV_P = [0.885, 0.87, 0.855, 0.835, 0.81, 0.785, 0.76, 0.745, 0.733, 0.722, 0.712, 0.703, 0.692, 0.676, 0.66, 0.645, 0.634, 0.624, 0.61, 0.585, 0.56, 0.54, 0.53, 0.52, 0.505, 0.48, 0.45, 0.425, 0.412, 0.40, 0.39];
function perfilPuerta(x, x0, x1, o = {}) {
  const S = halfSec(x), yb = S.yb, zt = S.zTop, out = [], a0 = o.a0 ?? 0.12, a1 = o.a1 ?? 0.32;
  const ax = sm(x0 + a0, x0 + a0 + 0.07, x) * (1 - sm(x1 - a1 - 0.07, x1 - a1, x));
  const bx = sm(x0 + 0.1, x0 + 0.16, x) * (1 - sm(x1 - 0.16, x1 - 0.1, x));
  out.push([zt - 0.003, yb + 0.003, 0], [zt - 0.012, yb + 0.006, 3], [zt - 0.03, yb + 0.008, 0], [zt - 0.046, yb + 0.002, 0], [zt - 0.055, yb - 0.012, 0]);
  for (const y of NIV_P) {
    const t = mix(0.058, 0.118, sm(yb - 0.02, 0.42, y));
    const arm = 0.052 * sm(0.618, 0.642, y) * (1 - sm(0.702, 0.724, y)) * ax * (1 - 0.25 * sm(0.68, 0.71, y));
    const bol = 0.028 * sm(0.40, 0.425, y) * (1 - sm(0.525, 0.545, y)) * bx;
    const g = y > 0.728 && y < 0.862 ? 1 : (ax > 0.5 && y > 0.692 && y < 0.725) ? 2 : 0;
    out.push([S.zS(y) - t - arm - bol, y, g]);
  }
  const yB = SKIRT + 0.012; out.push([S.zS(yB) - 0.11, yB, 0], [S.zS(SKIRT) - 0.004, SKIRT + 0.002, 0]);
  return out;
}
// superficie del interior de una puerta entre x0 y x1 (lado sg), en el marco del coche menos «org»: geometría con grupos
// 0 plástico, 1 tela, 2 reposabrazos, 3 goma de la cintura
function panelPuerta(x0, x1, sg, org = V(), o = {}) {
  const nx = Math.max(4, Math.round((x1 - x0) / 0.042)), cols = [];
  for (let i = 0; i <= nx; i++) { const x = mix(x0, x1, i / nx); cols.push([x, perfilPuerta(x, x0, x1, o)]); }
  const m = cols[0][1].length, pos = [], uv = [], G = [[], [], [], []];
  cols.forEach(([x, pf]) => { let acc = 0; pf.forEach(([zm, y], j) => { if (j) acc += Math.hypot(zm - pf[j - 1][0], y - pf[j - 1][1]); pos.push(x - org.x, y - org.y, sg * zm - org.z); uv.push(x, acc); }); });
  for (let i = 0; i < nx; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + m, gr = cols[i][1][j][2];
    if (sg < 0) G[gr].push(a, b, a + 1, b, b + 1, a + 1); else G[gr].push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...G[0], ...G[1], ...G[2], ...G[3]]); let off = 0; G.forEach((L, k) => { g.addGroup(off, L.length, k); off += L.length; });
  g.computeVertexNormals();
  return g;
}
// canto de la puerta en x (cara de cierre): la sección cerrada (chapa de abajo arriba + interior de arriba abajo), triangulada
function cantoPuerta(x, x0, x1, sg, org) {
  const S = halfSec(x), sk = []; for (let r = I3A; r <= JT0; r++) sk.push(S.P[r]);
  const pf = perfilPuerta(x, x0, x1), loop = [...sk.map(q => V2(q[0], q[1])), ...pf.map(q => V2(q[0], q[1]))];
  const tris = THREE.ShapeUtils.triangulateShape(loop, []), pos = [];
  for (const t of tris) for (const k of t) pos.push(x - org.x, loop[k].y - org.y, sg * loop[k].x - org.z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return sinUV(g);
}
// la ventana de la puerta en la columna x: base (wb, yb) y arriba (wr, y1) del cristal lateral
function ventana(x) { const P = ghHalf(x); return { wb: P[0][0], yb: P[0][1], wr: P[NGS - 1][0], y1: P[NGS - 1][1] }; }

// ---------------- ASIENTO de tela (cojín con laterales, respaldo inclinado con laterales y lumbar, reposacabezas con varillas,
// base de plástico). o: xH (cadera), yC (cojín arriba, detrás), zc, recl (rad), xR (x del respaldo, cara de delante, a la
// altura yC), ancho
function asiento(Mc, o) {
  const g = new THREE.Group(), W = o.ancho ?? 0.52, Lc = 0.54, Hc = 0.12, recl = o.recl, x0 = o.xR - 0.02, x1 = x0 + Lc;
  const cg = new RoundedBoxGeometry(Lc, Hc, W, 4, 0.038), p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const xn = p.getX(i) / (Lc / 2), y = p.getY(i), zn = p.getZ(i) / (W / 2);
    if (y > 0) p.setY(i, y + 0.04 * sm(0.55, 0.95, Math.abs(zn)) + 0.028 * sm(-0.3, 1, xn) - 0.01 * (1 - zn * zn) * (1 - xn * xn));
  }
  cg.computeVertexNormals(); cg.translate((x0 + x1) / 2, o.yC - Hc / 2 + 0.004, o.zc);
  g.add(new THREE.Mesh(cg, Mc.asiento));
  // respaldo: marco local (origen abajo delante, Y a lo largo del respaldo, X hacia delante)
  const Hb = 0.64, Tb = 0.11, bg = new RoundedBoxGeometry(Tb, Hb, W, 4, 0.04), q = bg.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), yn = q.getY(i) / (Hb / 2), zn = q.getZ(i) / (W / 2);
    if (x > 0) q.setX(i, x + 0.05 * sm(0.55, 0.95, Math.abs(zn)) * (1 - 0.6 * sm(0.4, 1, yn)) + 0.014 * Math.exp(-(((yn + 0.45) / 0.3) ** 2)) * (1 - zn * zn));
    q.setZ(i, q.getZ(i) * (1 - 0.08 * sm(0.2, 1, yn)));
  }
  bg.computeVertexNormals(); bg.translate(-Tb / 2, Hb / 2, 0);
  const resp = new THREE.Mesh(bg, Mc.asiento); resp.position.set(o.xR, o.yC - 0.03, o.zc); resp.rotation.z = recl; g.add(resp);
  // reposacabezas sobre dos varillas
  const hg = new RoundedBoxGeometry(0.095, 0.17, 0.27, 3, 0.04);
  const rc = new THREE.Mesh(hg, Mc.asiento); rc.position.set(-0.03, Hb + 0.135, 0); resp.add(rc);
  for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.1, 10), M.cromo); v.position.set(-0.05, Hb + 0.03, s * 0.075); resp.add(v); }
  // base: carcasa de plástico, carriles y la palanca del respaldo
  const hB = Math.max(0.03, o.yC - Hc - YSUELO + 0.02), base = new THREE.Mesh(new RoundedBoxGeometry(Lc - 0.06, hB, W - 0.06, 2, Math.min(0.02, hB / 2 - 0.002)), Mc.trimI);
  base.position.set((x0 + x1) / 2, (o.yC - Hc + YSUELO) / 2, o.zc); g.add(base);
  const lat = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.1, 0.025, 2, 0.01), Mc.trimI); lat.position.set(x0 + 0.17, o.yC - 0.1, o.zc + (o.fuera ?? -1) * (W / 2 + 0.005)); g.add(lat);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new RoundedBoxGeometry(Lc + 0.1, 0.025, 0.035, 2, 0.006), M.acero); c.position.set((x0 + x1) / 2 + 0.03, YSUELO + 0.013, o.zc + s * 0.17); g.add(c); }
  return sombras(g);
}

// ================================================================== makeCoche
// opts: color (0x8d969e), puerta (1), angulo (1,15 rad: la puerta abierta del todo), golpe (true), angBionda (0,24 rad),
//       hundido (0,15 m: lo que entra la bionda en el morro), conductor (true), seed (11) / persona (opciones de
//       R.curioso), collarin (true), ojos ('cerrados' | 'abiertos'), cinturon (true), cubitos (true), hazards (true),
//       giroRuedas (0,18), polvo (true | { y0, y1, fuerza, escala }), luzDentro (0,55: la luz del cielo en el interior)
// set({ puerta 0..1, hazards true|false }): 0 cerrada … 1 abierta del todo; los intermitentes, encendidos o apagados (para
//       que parpadeen, alternar cada ≈ 0,35 s).
// Devuelve { G, set, puerta (el grupo que gira), conductor / paciente (la Persona), puntos en el marco del coche: puertaLocal
//       (centro del hueco de la puerta, por fuera, a 0,75 m), umbralLocal, bisagraLocal, conductorLocal (el pecho),
//       cabezaLocal, biondaLocal + biondaNormal (un punto del plano de la cara de la bionda, a 0,6 m, y su normal hacia
//       fuera del coche), jotaPose { pos, quat, dentro, radio } (para makeJota: la boca en el umbral, la punta en el cojín
//       junto al muslo de fuera del conductor), tris }
export function makeCoche(R, opts = {}) {
  mats();
  const G = new THREE.Group(); G.name = 'coche_accidente';
  const po = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  const pbr = (n, o) => { try { return R && R.pbr ? R.pbr(n, o) : null; } catch (e) { return null; } };
  const col = opts.color ?? 0x8d969e, Mc = {};
  Mc.paint = new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.55, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.03 });
  Mc.paintD = Mc.paint.clone(); Mc.paintD.side = THREE.DoubleSide;
  if (opts.polvo !== false) { polvoCoche(Mc.paint, opts.polvo || {}); polvoCoche(Mc.paintD, opts.polvo || {}); }
  Mc.paintIn = new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.4, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
  Mc.trim = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.74, normalMap: rep(texGrano(), 7), normalScale: V2(0.35) });
  if (opts.polvo !== false) polvoCoche(Mc.trim, { fuerza: 0.6, ...(opts.polvo || {}) });
  Mc.under = new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.95, side: THREE.DoubleSide });
  Mc.gloss = new THREE.MeshPhysicalMaterial({ color: 0x08090a, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });
  Mc.glossD = Mc.gloss.clone(); Mc.glossD.side = THREE.DoubleSide;
  Mc.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0e12, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.88, envMapIntensity: 1.5, side: THREE.DoubleSide });
  Mc.tyre = new THREE.MeshStandardMaterial({ color: 0x222326, roughness: 0.88, normalMap: dibujo(), normalScale: V2(0.9) });
  Mc.rim = new THREE.MeshStandardMaterial({ color: 0xc3c7cc, metalness: 1, roughness: 0.26 });
  Mc.rimIn = new THREE.MeshStandardMaterial({ color: 0x5e6267, metalness: 0.9, roughness: 0.45, side: THREE.DoubleSide });
  Mc.disc = new THREE.MeshStandardMaterial({ color: 0x77797c, metalness: 0.9, roughness: 0.5 });
  Mc.caliper = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.3, roughness: 0.45 });
  Mc.amber = new THREE.MeshStandardMaterial({ color: 0x6e430f, emissive: 0xff7a00, emissiveIntensity: 0, roughness: 0.3, ...po });
  Mc.lens = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, ...po });
  Mc.black = new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.76, normalMap: rep(texGrano(), 3), normalScale: V2(0.45) });
  Mc.blackD = Mc.black.clone(); Mc.blackD.side = THREE.DoubleSide;
  Mc.bay = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.9, side: THREE.DoubleSide });
  Mc.liner = new THREE.MeshStandardMaterial({ color: 0x1e1f21, roughness: 0.9, normalMap: rep(texGrano(), 4), normalScale: V2(0.5), side: THREE.DoubleSide });
  Mc.rubber = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.7 });
  Mc.seam = new THREE.MeshBasicMaterial({ color: 0x060606, side: THREE.DoubleSide, ...po });
  Mc.mirror = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.03 });
  Mc.pad = new THREE.MeshStandardMaterial({ color: 0x4a4b4f, roughness: 0.95, normalMap: rep(texGrano(), 6), normalScale: V2(0.8), side: THREE.DoubleSide });
  // interior
  Mc.trimI = desgaste(new THREE.MeshStandardMaterial({ color: 0x2c2d30, roughness: 0.7, normalMap: rep(texGrano(), 14), normalScale: V2(0.3), side: THREE.DoubleSide }), { sucio: 0.25, rayas: 0.25, escala: 4, polvo: 0.06, colRaya: 0x585b60, rRaya: 0.6 });
  Mc.tela = pbr('tela_traje', { color: 0x55585e, rep: [9, 9], rough: 1, ao: false, sinColor: true }) || new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.95 });
  Mc.asiento = pbr('tela_traje', { color: 0x2f3135, rep: [5, 5], rough: 1, ao: false, sinColor: true }) || new THREE.MeshStandardMaterial({ color: 0x2f3135, roughness: 0.95 });
  Mc.tapiz = new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.55, normalMap: rep(texGrano(), 30), normalScale: V2(0.5), side: THREE.DoubleSide });
  Mc.alfombra = new THREE.MeshStandardMaterial({ color: 0x1f2022, roughness: 1, normalMap: rep(texGrano(), 60), normalScale: V2(1.2), side: THREE.DoubleSide });
  Mc.pantalla = new THREE.MeshPhysicalMaterial({ color: 0x040506, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  Mc.airbag = desgaste(new THREE.MeshStandardMaterial({ color: 0xbab5ab, roughness: 0.74, normalMap: rep(texTrama(), 45, 45), normalScale: V2(0.3), side: THREE.DoubleSide }), { sucio: 0.3, rayas: 0, escala: 6, polvo: 0.35 });

  const add = (geo, mat, x = 0, y = 0, z = 0, P = G) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); P.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, r = 0.01, P = G) => add(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < 0.12 ? 1 : 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)), mat, x, y, z, P);
  const cyl = (r, l, mat, x, y, z, ax = 'z', seg = 24, P = G) => { const g = new THREE.CylinderGeometry(r, r, l, seg); if (ax === 'z') g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateZ(Math.PI / 2); return add(g, mat, x, y, z, P); };
  const entre = (a, b, r, mat, seg = 12, P = G) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), seg), mat, 0, 0, 0, P); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const tira = (xs, prof, mat, P = G) => {     // perfil prof(x) → [[z, y], …] extendido a lo largo de x
    const rows = prof(xs[0]).length, pos = [], idx = [];
    xs.forEach(x => prof(x).forEach(([z, y]) => pos.push(x, y, z)));
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < rows - 1; j++) { const a = i * rows + j, b = a + rows; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(sinUV(g), mat, 0, 0, 0, P);
  };
  const golpeGeo = m => { const p = m.geometry.attributes.position, q = { x: 0, y: 0, z: 0 }; for (let i = 0; i < p.count; i++) { q.x = p.getX(i) + m.position.x; q.y = p.getY(i) + m.position.y; q.z = p.getZ(i) + m.position.z; golpe(q); p.setXYZ(i, q.x - m.position.x, q.y - m.position.y, q.z - m.position.z); } m.geometry.computeVertexNormals(); return m; };

  // ---------------- carrocería y cristales (el parabrisas, rajado)
  const B = carroceria(Mc, opts); G.add(B.mesh);
  const CR = cristales(B.cols, Mc); G.add(CR.mesh);
  if (opts.golpe !== false) G.add(new THREE.Mesh(CR.grietas, new THREE.MeshStandardMaterial({ map: texParabrisas(), transparent: true, roughness: 0.25, depthWrite: false, side: THREE.DoubleSide, ...po })));

  // ---------------- MORRO: faros (el derecho, +z, roto), banda negra, rejilla, matrícula sin letras, rozaduras del golpe
  const [fT, fE] = texFaro(false), [fTr, fEr] = texFaro(true);
  const faroM = new THREE.MeshPhysicalMaterial({ map: fT, emissive: 0xffffff, emissiveMap: fE, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.4, clearcoat: 1, ...po });
  const faroRotoM = faroM.clone(); faroRotoM.map = fTr; faroRotoM.emissiveMap = fEr; faroRotoM.emissiveIntensity = 0;
  const grietaM = new THREE.MeshPhysicalMaterial({ map: texGrietas(), transparent: true, roughness: 0.05, clearcoat: 1, depthWrite: false, ...po });
  const DMG = opts.golpe !== false;
  const faroPt = (s, u, t) => [s * mix(0.40, 0.78, u), 0.765 + 0.012 * u + t * mix(0.019, 0.028, u)];
  for (const s of [-1, 1]) {
    const roto = s > 0 && DMG;
    parche(G, (u, v) => faroPt(s, u, mix(-1, 1, v)), 48, 4, roto ? faroRotoM : faroM, true, 0.002);
    parche(G, (u, v) => faroPt(s, mix(0.82, 0.98, u), mix(-0.85, -0.05, v)), 8, 2, Mc.amber, true, 0.004);
    parche(G, (u, v) => faroPt(s, u, mix(-1.1, 1.1, v)), 48, 4, roto ? grietaM : Mc.lens, true, 0.008);
  }
  const glossO = Mc.gloss.clone(); Object.assign(glossO, po);
  parche(G, (u, v) => [mix(-0.40, 0.40, u), 0.765 + mix(-0.019, 0.019, v)], 40, 2, glossO, true, 0.0018);
  const panal = texPanal(); panal.repeat.set(9, 1);
  parche(G, (u, v) => [mix(-0.60, 0.60, u), mix(0.255, 0.35, v)], 48, 3, new THREE.MeshStandardMaterial({ map: panal, roughness: 0.6, ...po }), true, 0.002);
  const matM = new THREE.MeshStandardMaterial({ map: texMatricula(), roughness: 0.35, metalness: 0.1, ...po });
  parche(G, (u, v) => [mix(0.26, -0.26, u), mix(0.37, 0.48, v)], 16, 3, matM, true, 0.005);
  if (DMG) {   // rozaduras de la bionda (trazos horizontales), el paragolpes rajado y trozos arrancados
    const t = lienzo(1024, 512, (x, w, h) => {
      for (let i = 0; i < 520; i++) {
        const yy = h * (0.3 + 0.45 * rnd(i * 2.7)), xx = w * (0.08 + 0.9 * rnd(i * 5.3)), L = 10 + rnd(i * 1.9) * 70;
        x.strokeStyle = rnd(i * 3.3) < 0.55 ? `rgba(232,234,236,${0.2 + 0.4 * rnd(i)})` : `rgba(60,62,66,${0.25 + 0.4 * rnd(i + 7)})`;
        x.lineWidth = 0.8 + rnd(i * 4.4) * 2.4; x.beginPath(); x.moveTo(xx - L / 2, yy); x.lineTo(xx + L / 2, yy + (rnd(i * 6.6) - 0.5) * 5); x.stroke();
      }
      const raja = (pts, wd) => {
        for (const [col, lw] of [['rgba(222,224,226,0.35)', wd * 3.2], ['rgba(20,20,21,0.9)', wd * 0.55]]) { x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a * w + (k ? (rnd(k * 7 + a * 50) - 0.5) * 6 : 0), b * h)); x.stroke(); }
      };
      raja([[0.62, 0.30], [0.58, 0.42], [0.63, 0.55], [0.6, 0.7], [0.66, 0.86]], 4);
      raja([[0.86, 0.35], [0.8, 0.47], [0.84, 0.6], [0.78, 0.74]], 3.5);
      raja([[0.63, 0.55], [0.72, 0.58], [0.8, 0.52]], 2.2);
    });
    parche(G, (u, v) => [mix(-0.55, 0.85, u), mix(0.26, 0.74, v)], 40, 16, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.75, depthWrite: false, ...po }), true, 0.0025);
  }
  // COLA: pilotos de lado a lado, matrícula, difusor
  const pilM = new THREE.MeshPhysicalMaterial({ map: texPiloto(), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, ...po });
  parche(G, (u, v) => { const z = mix(-0.80, 0.80, u); return [z, 0.945 + mix(-1, 1, v) * mix(0.011, 0.028, sm(0.45, 0.62, Math.abs(z)))]; }, 96, 3, pilM, false, 0.003);
  const revM = new THREE.MeshStandardMaterial({ color: 0xd9dcde, roughness: 0.15, metalness: 0.3, ...po }), refM = new THREE.MeshStandardMaterial({ color: 0x6a0306, roughness: 0.3, ...po });
  for (const s of [-1, 1]) {
    parche(G, (u, v) => [s * mix(0.66, 0.785, u), 0.945 + mix(-0.85, -0.1, v) * 0.028], 6, 2, Mc.amber, false, 0.005);
    parche(G, (u, v) => [s * mix(0.56, 0.63, u), 0.945 + mix(-0.8, -0.1, v) * 0.027], 4, 2, revM, false, 0.005);
    parche(G, (u, v) => [s * mix(0.60, 0.70, u), mix(0.300, 0.322, v)], 4, 1, refM, false, 0.004);
  }
  parche(G, (u, v) => [mix(-0.26, 0.26, u), mix(0.52, 0.63, v)], 16, 3, matM, false, 0.005);
  parche(G, (u, v) => [mix(-0.62, 0.62, u), mix(0.265, 0.36, v)], 48, 3, new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.7, normalMap: rep(texGrano(), 3), normalScale: V2(0.4), ...po }), false, 0.002);
  const costuraCara = (pts, frente, w = 0.004) => {
    const P = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 10; k++) P.push([mix(pts[i][0], pts[i + 1][0], k / 10), mix(pts[i][1], pts[i + 1][1], k / 10)]);
    P.push(pts[pts.length - 1]);
    const sg = frente ? 1 : -1, Q = [], q = { x: 0, y: 0, z: 0 };
    for (const [z, y] of P) { const x = caraX(z, y, frente); if (x === null) continue; q.x = x + sg * 0.0015; q.y = y; q.z = z; if (frente) golpe(q); Q.push(V(q.x, q.y, q.z)); }
    const pos = [], idx = [];
    Q.forEach((p, i) => { const t = Q[Math.min(i + 1, Q.length - 1)].clone().sub(Q[Math.max(i - 1, 0)]).normalize(), b = new THREE.Vector3().crossVectors(t, V(sg, 0, 0)).normalize().multiplyScalar(w / 2);
      pos.push(p.x + b.x, p.y + b.y, p.z + b.z, p.x - b.x, p.y - b.y, p.z - b.z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, Mc.seam));
  };
  costuraCara([[-0.83, 0.736], [-0.4, 0.738], [0.4, 0.738], [0.83, 0.736]], true);
  costuraCara([[-0.70, 0.905], [-0.70, 0.66], [0.70, 0.66], [0.70, 0.905]], false);
  const entrada = new THREE.MeshStandardMaterial({ map: (() => { const t = texPanal(); t.repeat.set(1, 2); return t; })(), roughness: 0.55, ...po });
  for (const s of [-1, 1]) parche(G, (u, v) => [s * mix(0.63, 0.71, u), mix(0.38, 0.52, v) - 0.01 * u], 4, 6, entrada, true, 0.002);
  // juntas, tapa del cargador, manillas y retrovisores (los de la puerta del conductor van en la puerta)
  const costura = (pts, s, w = 0.0045) => {
    const P = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) P.push([mix(pts[i][0], pts[i + 1][0], k / 6), mix(pts[i][1], pts[i + 1][1], k / 6)]);
    P.push(pts[pts.length - 1]);
    const Q = P.map(([x, y]) => V(x, y, s * (sideZ(x, y) + 0.0012))), pos = [], idx = [];
    Q.forEach((q, i) => { const t = Q[Math.min(i + 1, Q.length - 1)].clone().sub(Q[Math.max(i - 1, 0)]).normalize(), b = new THREE.Vector3().crossVectors(t, V(0, 0, 1)).multiplyScalar(w / 2);
      pos.push(q.x + b.x, q.y + b.y, q.z, q.x - b.x, q.y - b.y, q.z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, Mc.seam));
  };
  const arcoT = []; for (let a = 10; a <= 40; a += 5) arcoT.push([AXR + (RA + CLAD + 0.006) * Math.cos(a * Math.PI / 180), RT + (RA + CLAD + 0.006) * Math.sin(a * Math.PI / 180)]);
  const manilla = (hx, hy, s, P = G, org = V()) => {
    const z = sideZ(hx, hy), ang = Math.atan(-(sideZ(hx, hy + 0.01) - sideZ(hx, hy - 0.01)) / 0.02);
    const h = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.03, 0.014, 2, 0.006), Mc.gloss); h.position.set(hx - org.x, hy - org.y, s * (z - 0.004) - org.z); h.rotation.x = -s * ang; P.add(h); return h;
  };
  const retrovisor = (s, P = G, org = V()) => {
    const m = new THREE.Group(); m.position.set(0.86 - org.x, 1.0 - org.y, s * 0.955 - org.z); P.add(m);
    const hs = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.105, 0.21, 3, 0.04), Mc.gloss); hs.position.z = s * 0.03; hs.rotation.y = s * 0.12; m.add(hs);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.075), Mc.mirror); gl.position.set(-0.0605, 0, s * 0.03); gl.rotation.y = -Math.PI / 2 + s * 0.12; m.add(gl);
    const st = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.03, 0.1, 2, 0.01), Mc.gloss); st.position.set(0.01, -0.045, -s * 0.06); m.add(st);
    const rp = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.012, 0.09, 2, 0.005), Mc.amber); rp.position.set(0.052, -0.042, s * 0.07); rp.rotation.y = s * 0.12; m.add(rp);
    return m;
  };
  for (const s of [-1, 1]) {
    costura([[XD1, SKIRT + 0.004], [XD1, 0.95]], s);
    costura([[XD0, SKIRT + 0.004], [XD0, 0.96]], s);
    costura([...arcoT, [-1.08, 0.75], [-1.14, 0.85], [-1.19, 0.95]], s);
    manilla(-0.62, 0.872, s);
    if (s > 0) { manilla(0.30, 0.862, s); retrovisor(s); }
  }
  { const tc = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); tc.push([-1.70 + 0.085 * Math.sign(c) * Math.pow(Math.abs(c), 0.35), 0.85 + 0.052 * Math.sign(sn) * Math.pow(Math.abs(sn), 0.35)]); } costura(tc, 1); }

  // ---------------- ruedas (las delanteras, giradas) y pasos de rueda por dentro
  for (const ax of [AXF, AXR]) for (const s of [-1, 1]) {
    const w = rueda(Mc, s > 0 ? Math.PI * 0.85 : Math.PI * 0.15, rnd(ax * 3 + s) * 1.3);
    w.position.set(ax, 0.322, s * 0.77); if (s < 0) w.rotation.y = Math.PI; if (ax > 0) w.rotation.y += opts.giroRuedas ?? 0.18; G.add(w);
    const lg = new THREE.CylinderGeometry(RA - 0.008, RA - 0.008, 0.30, 32, 1, true, 1.35, 3.6); lg.rotateX(Math.PI / 2);
    add(lg, Mc.liner, ax, RT, s * (WID(ax) - 0.17));
  }

  // ---------------- VANO DELANTERO bajo el capó (oscuro: se ve por las rendijas que abre el golpe)
  const xsB = []; for (let i = 0; i <= 20; i++) xsB.push(mix(COWL + 0.004, HOODF - 0.006, i / 20));
  for (const s of [-1, 1]) golpeGeo(tira(xsB, x => { const S = halfSec(x), e = s * (S.zTop - 0.004); return [[e, S.yb - 0.003], [e, S.yb - 0.05], [s * ZWELL, S.yb - 0.05], [s * ZWELL, YBAY]]; }, Mc.bay));
  add(new THREE.PlaneGeometry(HOODF - COWL, 2 * ZWELL).rotateX(-Math.PI / 2), Mc.bay, (COWL + HOODF) / 2, YBAY, 0);
  for (const xw of [HOODF - 0.004, COWL + 0.004]) { const g = new THREE.PlaneGeometry(2 * ZWELL, 0.5).rotateY(Math.PI / 2); golpeGeo(add(g, Mc.bay, xw, YBAY + 0.25, 0)); }

  // ---------------- CAPÓ cerrado, con el frente retrasado por el golpe y una cresta en diagonal (la chapa que sobra)
  {
    const hc = B.cols.map((x, i) => [x, i]).filter(([x]) => x >= COWL - 1e-6 && x <= HOODF + 1e-6), ni = hc.length, nj = LOOP - 2 * JT0 + 1, TH = 0.03, hp = [], hd = [];
    for (const [, ci] of hc) for (let j = 0; j < nj; j++) {
      const k = (ci * LOOP + JT0 + j) * 3, p = { x: B.pos[k], y: B.pos[k + 1], z: B.pos[k + 2] };
      let dd = Math.hypot(p.x - B.raw[k], p.y - B.raw[k + 1], p.z - B.raw[k + 2]);
      if (GOLPE) { const [c] = golpeZ(p.z), xc = 1.62 - 0.12 * p.z, A = 0.33 * Math.sqrt(c * 0.255), u = (p.x - xc) / 0.28, dy = A * Math.max(0, 1 - Math.abs(u)) ** 1.35 * (1 - 0.8 * sm(0.4, 0.85, Math.abs(p.z))); p.y += dy; dd += dy * 0.8 * sm(0.3, 0, Math.abs(u)); }
      hp.push(p.x, p.y, p.z); hd.push(cl((dd - 0.015) / 0.07));
    }
    const NH0 = ni * nj; for (let i = 0; i < NH0; i++) { hp.push(hp[i * 3], hp[i * 3 + 1] - TH, hp[i * 3 + 2]); hd.push(hd[i]); }
    const gO = [], gI = [], gE = [], edge = (a, b) => gE.push(a, b, NH0 + a, b, NH0 + b, NH0 + a);
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = (i + 1) * nj + j, c = b + 1, d = a + 1; gO.push(a, b, d, b, c, d); gI.push(NH0 + a, NH0 + d, NH0 + b, NH0 + b, NH0 + d, NH0 + c); }
    for (let i = 0; i < ni - 1; i++) { edge(i * nj, (i + 1) * nj); edge((i + 1) * nj + nj - 1, i * nj + nj - 1); }
    for (let j = 0; j < nj - 1; j++) { edge((ni - 1) * nj + j, (ni - 1) * nj + j + 1); edge(j + 1, j); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
    hg.setIndex([...gO, ...gI, ...gE]); let o = 0; [gO, gI, gE].forEach((L, m) => { hg.addGroup(o, L.length, m); o += L.length; });
    const uvh = new Float32Array(hp.length / 3 * 2); for (let i = 0; i < hp.length / 3; i++) { uvh[i * 2] = hp[i * 3] * 3; uvh[i * 2 + 1] = hp[i * 3 + 2] * 3; } hg.setAttribute('uv', new THREE.BufferAttribute(uvh, 2));
    hg.setAttribute('aDano', new THREE.Float32BufferAttribute(hd, 1)); hg.computeVertexNormals();
    G.add(new THREE.Mesh(hg, [Mc.paint, Mc.pad, Mc.paintIn]));
  }
  // rejilla del parabrisas y escobillas
  {
    const glassY = (x, z) => { const S = halfSec(x), h = Math.max(0, HT(x) - S.T), cr = CROWN + 0.006 * cl(h / 0.15), rr = Math.min(0.10, 0.35 * h), ze = S.zTop - 0.17 * cl(h / 0.45) - rr; return HT(x) - cr + cr * (1 - Math.min(1, (z / ze) ** 2)); };
    for (const [z0, z1] of [[-0.66, -0.06], [0.02, 0.58]]) {
      const pts = []; for (let i = 0; i <= 8; i++) { const z = mix(z0, z1, i / 8), x = COWL - 0.07 + 0.03 * (i / 8); pts.push(V(x, glassY(x, z) + 0.012, z)); }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.006, 8), Mc.rubber);
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(p.x + 0.012, p.y + 0.01, p.z + (z1 - z0) * 0.05))), 24, 0.005, 8), Mc.gloss);
    }
  }

  // ---------------- PUERTA DEL CONDUCTOR (−z): grupo con el eje de las bisagras (vertical, junto a la chapa en x = XD1)
  const zB = sideZ(XD1, 0.62), BIS = V(XD1 + 0.004, 0, -(zB - 0.006));
  const puerta = new THREE.Group(); puerta.name = 'puerta_conductor'; puerta.position.copy(BIS); G.add(puerta);
  {
    const gS = B.puerta.clone(); gS.translate(-BIS.x, -BIS.y, -BIS.z);
    add(gS, Mc.paint, 0, 0, 0, puerta);
    const x0 = XD0 + 0.003, x1 = XD1 - 0.003;
    add(panelPuerta(x0, x1, -1, BIS), [Mc.trimI, Mc.tela, Mc.tapiz, Mc.rubber], 0, 0, 0, puerta);
    for (const x of [x0, x1]) add(cantoPuerta(x, x0, x1, -1, BIS), Mc.paintIn, 0, 0, 0, puerta);
    // marco de la ventanilla (negro brillante) por el borde del hueco: detrás, arriba (por el techo y el pilar A) y delante
    const pts = [];
    { const v = ventana(XD0 + 0.012); for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push(V(XD0 + 0.012, mix(v.yb + 0.012, v.y1 - 0.006, t), -mix(v.wb, v.wr, t) + 0.006)); } }
    for (let k = 1; k <= 26; k++) { const x = mix(XD0 + 0.012, XD1 - 0.03, k / 26), v = ventana(x); if (v.y1 - v.yb < 0.03) break; pts.push(V(x, v.y1 - 0.006, -v.wr + 0.006)); }
    { const xl = pts[pts.length - 1].x, v = ventana(xl); pts.push(V(xl + 0.012, v.yb + 0.012, -v.wb + 0.006)); }
    const marco = barrido(remuestrear(pts, 0.02, 0.2).map(p => p.sub(BIS)), rectRed(0.022, 0.026, 0.005, 2), { arriba: V(0, 0, -1) });
    add(marco, Mc.gloss, 0, 0, 0, puerta);
    // lo que queda de la ventanilla: una franja de cristal templado cuarteado con el borde de arriba roto
    const xs = [], gp = [], gu = [], gi = [];
    for (let k = 0; k <= 30; k++) xs.push(mix(XD0 + 0.03, XD1 - 0.12, k / 30));
    xs.forEach((x, k) => { const v = ventana(x), h = 0.03 + 0.03 * rnd(k * 3.7) * sm(0, 0.3, k / 30); for (const t of [0, 1]) { const y = v.yb - 0.008 + t * h; gp.push(x - BIS.x, y - BIS.y, -(mix(v.wb, v.wr, (y - v.yb) / (v.y1 - v.yb + 1e-6)) - 0.007) - BIS.z); gu.push(k / 30, t); } if (k) { const a = (k - 1) * 2; gi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const gv = new THREE.BufferGeometry(); gv.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gv.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2)); gv.setIndex(gi); gv.computeVertexNormals();
    const tCr = lienzo(1024, 64, (x, w, h) => {
      x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(150,172,166,0.32)'; x.beginPath(); x.moveTo(0, h);
      for (let i = 0; i <= 64; i++) x.lineTo(i / 64 * w, h * (0.15 + 0.75 * rnd(i * 2.3)));
      x.lineTo(w, h); x.fill();
      x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(235,242,240,0.6)'; x.lineWidth = 1;
      for (let i = 0; i < 260; i++) { const a = rnd(i) * w, b = rnd(i + 7) * h; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (rnd(i + 3) - 0.5) * 14, b + (rnd(i + 5) - 0.5) * 14); x.stroke(); }
    });
    add(gv, new THREE.MeshStandardMaterial({ map: tCr, transparent: true, alphaTest: 0.05, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide }), 0, 0, 0, puerta);
    // manilla de fuera, retrovisor, tirador de dentro, mandos del elevalunas, altavoz, bisagras
    manilla(0.30, 0.862, -1, puerta, BIS); retrovisor(-1, puerta, BIS);
    const pIn = (x, y) => { const pf = perfilPuerta(x, x0, x1); let best = pf[5]; for (const q of pf) if (Math.abs(q[1] - y) < Math.abs(best[1] - y)) best = q; return V(x - BIS.x, y - BIS.y, -best[0] - BIS.z); };
    const tir = pIn(0.72, 0.8); box(0.09, 0.02, 0.016, M.cromo, tir.x, tir.y, tir.z + 0.006, 0.006, puerta); box(0.13, 0.045, 0.01, Mc.gloss, tir.x, tir.y, tir.z + 0.001, 0.008, puerta);
    const man = pIn(0.43, 0.712); box(0.13, 0.012, 0.05, Mc.gloss, man.x, man.y + 0.004, man.z + 0.01, 0.005, puerta);
    for (let k = 0; k < 4; k++) box(0.018, 0.008, 0.024, Mc.black, man.x - 0.045 + k * 0.03, man.y + 0.012, man.z + 0.012, 0.003, puerta);
    const alt = pIn(0.66, 0.47), ag = new THREE.CylinderGeometry(0.068, 0.068, 0.006, 32); ag.rotateX(Math.PI / 2);
    add(ag, new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.6, normalMap: rep(texTrama(), 6, 6), normalScale: V2(0.8) }), alt.x, alt.y, alt.z + 0.004, puerta);
    for (const yh of [0.5, 0.8]) { box(0.05, 0.07, 0.05, Mc.disc, -0.012, yh, 0.035, 0.008, puerta); }
    box(0.09, 0.02, 0.014, Mc.disc, -0.04, 0.66, 0.06, 0.004, puerta);       // tirante de la puerta
  }

  // ---------------- HUECO DE LA PUERTA en la carrocería: caras del pilar B y de la bisagra, umbral, borde del techo, goma
  {
    const tiraP = (pts) => { const pos = [], idx = []; pts.forEach(([a, b], i) => { pos.push(a.x, a.y, a.z, b.x, b.y, b.z); if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return sinUV(g); };
    for (const [x, sx] of [[XD0 - 0.002, -1], [XD1 + 0.002, 1]]) {
      const L = [], yb = halfSec(x).yb;
      for (let k = 0; k <= 12; k++) { const y = mix(YUMBRAL, yb - 0.005, k / 12), z = sideZ(x, y); L.push([V(x, y, -z + 0.002), V(x + sx * 0.01, y, -ZIN)]); }
      const v = ventana(x - sx * 0.01);
      for (let k = 1; k <= 6; k++) { const t = k / 6, y = mix(v.yb, v.y1, t), z = mix(v.wb, v.wr, t); L.push([V(x, y, -z + 0.004), V(x + sx * 0.01, y, -z + 0.075)]); }
      add(tiraP(L), Mc.paintIn);
    }
    // borde de arriba del hueco (techo y pilar A) hacia dentro
    const Lr = [];
    for (let k = 0; k <= 30; k++) { const x = mix(XD0, XD1, k / 30), v = ventana(x); if (k && v.y1 - v.yb < 0.012) break; Lr.push([V(x, v.y1 + 0.002, -v.wr + 0.004), V(x, v.y1 + 0.03, -v.wr + 0.065)]); }
    add(tiraP(Lr), Mc.trimI);
    // umbral: labio de chapa, la pisada (plástico negro con estrías) y la cara de dentro hasta la alfombra
    const xs = []; for (let k = 0; k <= 24; k++) xs.push(mix(XD0 - 0.002, XD1 + 0.002, k / 24));
    tira(xs, x => { const z = sideZ(x, SKIRT) + 0.002; return [[-z, SKIRT - 0.004], [-z, YUMBRAL - 0.006], [-z + 0.012, YUMBRAL]]; }, Mc.paintIn);
    tira(xs, x => { const z = sideZ(x, SKIRT) + 0.002; return [[-z + 0.012, YUMBRAL + 0.0005], [-ZIN - 0.01, YUMBRAL + 0.0005], [-ZIN, YUMBRAL - 0.012], [-ZIN + 0.01, YSUELO]]; }, Mc.blackD);
    // goma de la puerta (burlete) por todo el borde del hueco
    const gB = [];
    for (let k = 0; k <= 10; k++) { const x = mix(XD1 - 0.01, XD0 + 0.01, k / 10); gB.push(V(x, YUMBRAL + 0.008, -(sideZ(x, SKIRT) - 0.025))); }
    for (let k = 1; k <= 8; k++) { const y = mix(YUMBRAL, halfSec(XD0).yb, k / 8); gB.push(V(XD0 + 0.008, y, -(sideZ(XD0, y) - 0.03))); }
    for (let k = 0; k <= 26; k++) { const x = mix(XD0 + 0.01, XD1 - 0.02, k / 26), v = ventana(x); if (k > 2 && v.y1 - v.yb < 0.02) break; gB.push(V(x, v.y1 - 0.004, -v.wr + 0.03)); }
    for (let k = 0; k <= 8; k++) { const y = mix(halfSec(XD1).yb, YUMBRAL + 0.02, k / 8); gB.push(V(XD1 - 0.008, y, -(sideZ(XD1, y) - 0.03))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gB, false, 'centripetal'), 140, 0.0075, 6), Mc.rubber);
  }

  // ---------------- INTERIOR
  const zD = -0.37, HC = V(0.04, 0.53, zD);           // cadera del conductor (punto H) en el marco del coche
  // suelo con alfombra, el reposapiés inclinado hasta el salpicadero y los laterales del hueco de los pies
  add(new THREE.PlaneGeometry(0.80 - (X1R + 0.3), 2 * ZIN).rotateX(-Math.PI / 2), Mc.alfombra, (0.80 + X1R + 0.3) / 2, YSUELO, 0);
  { const g = new THREE.PlaneGeometry(Math.hypot(0.22, 0.24), 2 * ZIN).rotateX(-Math.PI / 2); g.rotateZ(Math.atan2(0.24, 0.22)); add(g, Mc.alfombra, 0.91, YSUELO + 0.12, 0); }
  for (const s of [-1, 1]) add(new THREE.PlaneGeometry(0.42, 0.5).translate(0, 0, 0), Mc.trimI, 0.81, YSUELO + 0.25, s * (ZIN - 0.005));
  // salpicadero: perfil (x, y) extruido a lo ancho
  {
    const sh = new THREE.Shape(); sh.moveTo(0.985, 0.955); sh.lineTo(0.86, 0.975); sh.quadraticCurveTo(0.7, 0.99, 0.66, 0.975); sh.quadraticCurveTo(0.635, 0.96, 0.635, 0.92);
    sh.lineTo(0.64, 0.80); sh.quadraticCurveTo(0.645, 0.72, 0.63, 0.68); sh.quadraticCurveTo(0.64, 0.6, 0.72, 0.57); sh.lineTo(0.84, 0.54); sh.lineTo(1.0, 0.54); sh.lineTo(1.03, 0.8); sh.lineTo(0.985, 0.955);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2 * ZIN - 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -(ZIN - 0.006)); uvMetros(g, 'xz');
    add(g, Mc.tapiz);
    box(0.13, 0.055, 0.32, Mc.tapiz, 0.715, 1.0, zD, 0.022);                                                    // visera del cuadro
    const cu = box(0.008, 0.085, 0.27, Mc.pantalla, 0.65, 0.975, zD, 0.003); cu.rotation.z = -0.12;              // cuadro
    const pa = box(0.02, 0.19, 0.31, Mc.pantalla, 0.645, 1.075, 0.0, 0.008); pa.rotation.z = 0.28;              // pantalla central
    for (const z of [-0.6, -0.16, 0.16, 0.6]) box(0.012, 0.045, 0.14, Mc.gloss, 0.636, 0.9, z, 0.006);          // salidas de aire
  }
  // volante con el airbag disparado (la tela vacía cuelga del centro), columna y pedales
  const aW = n3(-Math.cos(0.42), Math.sin(0.42), 0), CW = V(HC.x + 0.47, HC.y + 0.4, zD);
  {
    const wy = V(0, 1, 0).addScaledVector(aW, -aW.y).normalize(), vol = new THREE.Group(); vol.position.copy(CW);
    vol.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(wy, aW), wy, aW)); G.add(vol);
    add(new THREE.TorusGeometry(0.183, 0.0165, 10, 44), Mc.tapiz, 0, 0, 0, vol);
    for (const a of [0, Math.PI, -Math.PI / 2]) { const p0 = V(Math.cos(a) * 0.055, Math.sin(a) * 0.055, -0.03), p1 = V(Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0); entre(p0, p1, 0.013, Mc.tapiz, 10, vol); }
    cyl(0.07, 0.05, Mc.tapiz, 0, 0, -0.035, 'z', 28, vol);
    for (const s of [-1, 1]) { const f = box(0.09, 0.06, 0.006, Mc.tapiz, 0, s * 0.08, 0.025, 0.004, vol); f.rotation.x = s * 1.1; }      // tapas del airbag abiertas
    entre(CW.clone().addScaledVector(aW, -0.05), CW.clone().addScaledVector(aW, -0.3), 0.032, Mc.tapiz, 16);
    const cs = box(0.16, 0.085, 0.11, Mc.tapiz, 0, 0, 0, 0.03); cs.position.copy(CW).addScaledVector(aW, -0.2).y -= 0.02; cs.rotation.z = -0.42;
    const pd = (w, h, x, y, z, a) => { const m = box(0.014, h, w, Mc.rubber, x, y, z, 0.004); m.rotation.z = a; return m; };
    pd(0.065, 0.2, 0.86, YSUELO + 0.08, zD + 0.1, -0.75);         // acelerador (pie derecho, +z)
    pd(0.1, 0.07, 0.78, YSUELO + 0.17, zD - 0.03, -0.35); entre(V(0.79, YSUELO + 0.2, zD - 0.03), V(0.84, 0.6, zD - 0.03), 0.009, Mc.disc);
    pd(0.08, 0.16, 0.84, YSUELO + 0.09, zD - 0.2, -0.78);         // reposapiés
  }
  // consola central con el reposabrazos y el selector
  box(0.5, 0.2, 0.19, Mc.trimI, 0.41, YSUELO + 0.1, 0, 0.03);
  box(0.46, 0.3, 0.2, Mc.trimI, -0.08, YSUELO + 0.15, 0, 0.03);
  box(0.38, 0.05, 0.19, Mc.tapiz, -0.1, YSUELO + 0.32, 0, 0.02);
  box(0.06, 0.03, 0.05, Mc.gloss, 0.32, YSUELO + 0.215, 0, 0.012);
  for (const z of [-0.045, 0.045]) cyl(0.035, 0.004, Mc.gloss, 0.5, YSUELO + 0.2, z, 'y', 20);
  // paneles de las otras puertas (por dentro), lateral de atrás, pilar B por dentro y bandeja
  add(panelPuerta(XD0 + 0.003, XD1 - 0.003, 1, V()), [Mc.trimI, Mc.tela, Mc.tapiz, Mc.rubber]);
  for (const s of [-1, 1]) add(panelPuerta(-0.99, XD0 - 0.003, s, V(), { a0: 0.1, a1: 0.2 }), [Mc.trimI, Mc.tela, Mc.tapiz, Mc.rubber]);
  { const xs = []; for (let k = 0; k <= 10; k++) xs.push(mix(X1R + 0.05, -0.98, k / 10)); for (const s of [-1, 1]) tira(xs, x => { const yb = halfSec(x).yb; return [[s * (sideZ(x, YSUELO + 0.1) - 0.07), YSUELO], [s * (sideZ(x, yb - 0.05) - 0.07), yb - 0.01]]; }, Mc.trimI); }
  box(0.09, halfSec(XD0).yb - YUMBRAL, 0.03, Mc.trimI, XD0 - 0.05, (halfSec(XD0).yb + YUMBRAL) / 2, -(ZIN - 0.02), 0.01);
  { const v = ventana(XD0 - 0.05), b = box(0.1, Math.hypot(v.y1 - v.yb, v.wb - v.wr), 0.03, Mc.trimI, XD0 - 0.05, (v.y1 + v.yb) / 2, -((v.wb + v.wr) / 2 - 0.035), 0.01); b.rotation.x = Math.atan2(v.wb - v.wr, v.y1 - v.yb); }
  add(new THREE.PlaneGeometry(0.5, 1.4).rotateX(-Math.PI / 2), Mc.trimI, X1R + 0.28, halfSec(X1R + 0.28).yb - 0.02, 0);

  // ---------------- CONDUCTOR (sentado, inconsciente), su asiento ajustado a él, el del copiloto, el banco de atrás
  let P = null, xR = HC.x - 0.13, yC = HC.y - 0.09, recl = 0.36;
  if (opts.conductor !== false && R && R.curioso) {
    P = R.curioso({ seed: opts.seed ?? 11, movil: false, cuerpo: 'hombre', ...(opts.persona || {}) });
    sentar(P, { collarin: opts.collarin !== false, alto: HC.y - YSUELO });
    if (opts.ojos !== 'abiertos') cerrarOjos(P);
    if (opts.collarin !== false) { cubrirEscote(P); collarin(P); }
    G.add(P.G); P.G.rotation.y = Math.PI / 2;
    const hb = P.caderaCuerpo, hr = V(hb.z, hb.y, -hb.x);      // giro de 90°: el frente del cuerpo (+z) hacia +X
    P.G.position.copy(HC).sub(hr);
    // ajuste del asiento al cuerpo: el cojín bajo las nalgas (2 cm hundido), el respaldo en la espalda (1,2 cm)
    const Vb = verticesEn(P, G), Rg = regiones(P);
    let yN = 9, xA = 9, xB = 9;
    for (let i = 0; i < Rg.length; i++) {
      const x = Vb[i * 3], y = Vb[i * 3 + 1];
      if ((Rg[i] === RG.thigh || Rg[i] === RG.torso) && x > HC.x - 0.2 && x < HC.x + 0.12) yN = Math.min(yN, y);
      if (Rg[i] === RG.torso && y > HC.y + 0.1 && y < HC.y + 0.18) xA = Math.min(xA, x);
      if (Rg[i] === RG.torso && y > HC.y + 0.42 && y < HC.y + 0.5) xB = Math.min(xB, x);
    }
    yC = yN + 0.02; recl = Math.atan2(xA - xB, 0.32);
    xR = xA + 0.012 + (HC.y + 0.14 - yC) * Math.tan(recl);
    P.puntos = { yN, xA, xB };
  }
  G.add(asiento(Mc, { xR, yC, zc: zD, recl, fuera: -1 }));
  G.add(asiento(Mc, { xR, yC, zc: -zD, recl: 0.36, fuera: 1 }));
  {   // banco de atrás
    const cg = new RoundedBoxGeometry(0.5, 0.13, 1.34, 4, 0.04); cg.translate(-0.88, 0.465, 0); add(cg, Mc.asiento);
    const rb = box(0.11, 0.6, 1.34, Mc.asiento, -1.2, 0.83, 0, 0.04); rb.rotation.z = 0.42;
    for (const z of [-0.45, 0, 0.45]) { const h = box(0.09, 0.15, 0.24, Mc.asiento, -1.36, 1.2, z, 0.04); h.rotation.z = 0.42; }
    box(0.46, 0.4 - YSUELO, 1.34, Mc.trimI, -0.88, (0.4 + YSUELO) / 2, 0, 0.02);
  }

  // AIRBAG del volante, disparado y ya vacío: la tela (dos capas de nailon, ≈ 65 cm) sale del centro, baja por la cara del
  // volante, pasa por encima del aro y cae sobre los muslos, con pliegues y el borde arrugado
  {
    const wy = V(0, 1, 0).addScaledVector(aW, -aW.y).normalize(), H = CW.clone().addScaledVector(aW, 0.045);
    const rimB = CW.clone().addScaledVector(wy, -0.2).addScaledVector(aW, 0.03);
    let yM = HC.y + 0.1;
    if (P) { const Vb = verticesEn(P, G), Rg = regiones(P); for (let i = 0; i < Rg.length; i++) if (Rg[i] === RG.thigh && Math.abs(Vb[i * 3] - rimB.x) < 0.06 && Math.abs(Vb[i * 3 + 2] - zD) < 0.16) yM = Math.max(yM, Vb[i * 3 + 1]); }
    const eje = [H, H.clone().lerp(rimB, 0.5).addScaledVector(aW, 0.025), rimB, rimB.clone().add(V(-0.012, -(rimB.y - yM) * 0.5, 0)), V(rimB.x - 0.03, yM + 0.014, zD), V(rimB.x - 0.11, yM + 0.012, zD)];
    const c = new THREE.CatmullRomCurve3(eje, false, 'centripetal'), Lc = c.getLength(), NU = 24, NV = 44, pos = [], uv = [], idx = [], Z = V(0, 0, 1);
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, p = c.getPointAt(v), nn = new THREE.Vector3().crossVectors(c.getTangentAt(v), Z).normalize();   // hacia el conductor
      const half = mix(0.075, 0.23, sm(0, 0.32, v)) * mix(1, 0.82, sm(0.72, 1, v));
      for (let i = 0; i <= NU; i++) {
        const u = i / NU * 2 - 1;
        const pl = 0.019 * sm(0.04, 0.4, v) * (Math.sin(u * 7 + 1.5 * Math.sin(v * 4 + u)) + 0.55 * Math.sin(u * 13 + 2.1 + v * 6)) * (0.65 + 0.35 * Math.sin(v * 9 + u * 5))
          + 0.014 * sm(0.62, 0.92, v) * Math.sin(v * 38 + u * 3 + Math.sin(u * 6)) + 0.0045 * Math.sin(u * 31 + v * 23) * Math.sin(v * 41 - u * 17);
        const borde = 0.02 * Math.abs(u) ** 6 * Math.sin(v * 25 + u * 3);
        const q = p.clone().addScaledVector(Z, u * half * (1 - 0.06 * Math.sin(v * 19 + u))).addScaledVector(nn, pl + borde + 0.012 * (1 - u * u) * sm(0.3, 0, v));
        pos.push(q.x, q.y, q.z); uv.push(u * half, v * Lc);
      }
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    add(g, Mc.airbag).name = 'airbag';
  }
  // CINTURÓN de tres puntos: del pilar B por encima del hombro izquierdo y del pecho a la hebilla (junto a la cadera derecha) y de
  // ahí, por la cadera, al anclaje de fuera
  const out = { G, puerta, paciente: P, conductor: P };
  if (P && opts.cinturon !== false) {
    const Vb = [...verticesEn(P, G, r => r !== RG.uarm && r !== RG.farm && r !== RG.hand)];
    P.G.traverse(o => { if (o.isMesh && o.parent && o.parent.name === 'collarin') { o.updateMatrixWorld(true); const p = o.geometry.attributes.position, v = V(), M4 = new THREE.Matrix4().copy(G.matrixWorld).invert(); for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(M4); Vb.push(v.x, v.y, v.z); } } });
    const VbA = new Float32Array(Vb);
    const A = V(XD0 - 0.04, HC.y + 0.66, -(ZIN - 0.045)), Bk = V(HC.x + 0.04, yC + 0.07, zD + 0.25), Cq = V(HC.x - 0.08, yC + 0.01, -(ZIN - 0.07));
    const tramo = (a, b, up) => { const d = b.clone().sub(a).normalize(), n = up.clone().addScaledVector(d, -up.dot(d)).normalize(); const c = cinchaSobre(VbA, a, b, n, 0.048, { holgura: 0.005, paso: 0.01 }); return add(cinta(c.pts, c.nrm, 0.048, 0.0016), matCincha(0x2a2b2e)); };
    tramo(A, Bk, V(1, 0.25, 0.1)); tramo(Cq, Bk, V(0.5, 1, 0));
    box(0.05, 0.075, 0.018, Mc.trimI, A.x + 0.005, A.y + 0.01, A.z - 0.006, 0.008);                      // guía del pilar B
    const hb = box(0.075, 0.03, 0.038, Mc.gloss, Bk.x - 0.01, Bk.y - 0.02, Bk.z + 0.01, 0.008); hb.rotation.z = -0.6;   // hebilla
    box(0.018, 0.012, 0.03, new THREE.MeshStandardMaterial({ color: 0xa81e1a, roughness: 0.5 }), Bk.x + 0.012, Bk.y - 0.008, Bk.z + 0.01, 0.004);
    entre(Bk.clone().add(V(-0.03, -0.04, 0.01)), V(HC.x - 0.05, yC - 0.1, zD + 0.25), 0.014, Mc.gloss);
  }

  // ---------------- CUBITOS de cristal templado: en el asfalto bajo la puerta, en el umbral, en el regazo y en la alfombra
  if (opts.cubitos !== false) {
    const L = [];
    for (let i = 0; i < 130; i++) { const x = mix(XD0 - 0.15, XD1 + 0.1, rnd(i * 1.3)), z = -(0.93 + 0.45 * rnd(i * 2.1) ** 1.8); L.push([x, 0.004, z]); }
    for (let i = 0; i < 45; i++) { const x = mix(XD0 + 0.03, XD1 - 0.03, rnd(i * 3.7 + 5)), z = -mix(ZIN + 0.01, sideZ(x, SKIRT) - 0.005, rnd(i * 4.9 + 2)); L.push([x, YUMBRAL + 0.0045, z]); }
    for (let i = 0; i < 35; i++) L.push([mix(0.2, 0.75, rnd(i * 6.1 + 9)), YSUELO + 0.004, mix(-0.7, -0.45, rnd(i * 7.3 + 1))]);
    if (P) {   // sobre los muslos: vértices de arriba de los muslos
      const Vb = verticesEn(P, G), Rg = regiones(P), cand = [];
      for (let i = 0; i < Rg.length; i += 3) if (Rg[i] === RG.thigh && Vb[i * 3 + 1] > yC + 0.115 && Vb[i * 3] > HC.x + 0.08) cand.push(i);
      for (let i = 0; i < 16 && cand.length; i++) { const k = cand[Math.floor(rnd(i * 8.1 + 3) * cand.length)]; L.push([Vb[k * 3], Vb[k * 3 + 1] + 0.004, Vb[k * 3 + 2]]); }
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: 0x9fc2b6, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.42, envMapIntensity: 1.6 }), L.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    L.forEach(([x, y, z], i) => { const s = 0.0035 + 0.0055 * rnd(i * 9.7); e.set((rnd(i * 2.9) - 0.5) * 0.6, rnd(i * 5.1) * 6.28, (rnd(i * 3.3) - 0.5) * 0.6); q.setFromEuler(e); m4.compose(V(x, y + s * 0.2, z), q, V(s, s * 0.45, s * (0.7 + 0.5 * rnd(i)))); im.setMatrixAt(i, m4); });
    im.castShadow = false; im.receiveShadow = true; G.add(im);
  }

  // ---------------- trozos de plástico y de cristal del faro en el suelo, delante del morro
  if (DMG) {
    const lensS = new THREE.MeshPhysicalMaterial({ color: 0xc9d2d8, transparent: true, opacity: 0.38, roughness: 0.06, clearcoat: 1, side: THREE.DoubleSide });
    const mt = [Mc.under, Mc.black, Mc.under, lensS, lensS, Mc.paint, Mc.trim];
    for (let i = 0; i < 40; i++) {
      const r0 = 0.006 + Math.pow(rnd(i * 3.1), 2.4) * 0.032, nv = 4 + Math.floor(rnd(i * 5.7) * 4), sh = new THREE.Shape();
      for (let k = 0; k < nv; k++) { const a = k / nv * Math.PI * 2 + rnd(i * 13 + k) * 0.7, rr = r0 * (0.45 + rnd(i * 17 + k)); k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7); }
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.002 + rnd(i * 2.3) * 0.003, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      const z = mix(-0.7, 1.3, rnd(i * 7.3)), zc = cl(z, -1.0, 1.0), xb = GOLPE ? golpeZ(zc)[1] - golpeZ(zc)[0] : XF;
      const x = Math.abs(z) > 0.95 ? mix(1.3, xb, rnd(i * 9.1)) : xb + mix(-0.12, 0.3, rnd(i * 9.1) ** 1.3);
      const m = add(g, mt[i % mt.length], x, 0.0012, z); m.rotation.set((rnd(i * 4.1) - 0.5) * 0.12, rnd(i * 6.6) * 6.28, (rnd(i * 8.8) - 0.5) * 0.12);
    }
  }

  // ---------------- sombras de contacto bajo el coche y bajo cada rueda (no proyectan sombra)
  const aoT = lienzo(256, 128, (x, w, h) => { x.filter = 'blur(13px)'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(30, 26, w - 60, h - 52, 26); x.fill(); }, false);
  const aoW = lienzo(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
  const aos = [add(new THREE.PlaneGeometry(4.9, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, opacity: 0.8 }), (XF + XR) / 2 - 0.05, 0.004, 0)];
  for (const ax of [AXF, AXR]) for (const s of [-1, 1]) aos.push(add(new THREE.PlaneGeometry(0.42, 0.34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: aoW, transparent: true, depthWrite: false, opacity: 0.9 }), ax, 0.005, s * 0.77));
  G.traverse(m => { if (m.isMesh && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } });
  aos.forEach(m => { m.castShadow = false; m.receiveShadow = false; m.renderOrder = -1; });
  CR.mesh.castShadow = false;
  for (const k of ['trimI', 'tela', 'asiento', 'tapiz', 'alfombra', 'pantalla', 'airbag', 'paintIn']) if (Mc[k]) Mc[k].envMapIntensity = opts.luzDentro ?? 0.55;

  // ---------------- puntos, la Jota, set()
  const ang = opts.angulo ?? 1.15;
  out.biondaNormal = GOLPE ? GOLPE.n.clone() : V(1, 0, 0);
  out.biondaLocal = GOLPE ? GOLPE.q.clone() : V(XF, 0.6, 0);
  out.umbralLocal = V((XD0 + XD1) / 2, YUMBRAL, -(sideZ((XD0 + XD1) / 2, SKIRT)));
  out.puertaLocal = V((XD0 + XD1) / 2, 0.75, -(sideZ((XD0 + XD1) / 2, 0.75)));
  out.bisagraLocal = BIS.clone();
  if (P) {
    out.conductorLocal = huesoEn(P, 'spine02', G).add(V(0.12, 0, 0));
    out.cabezaLocal = huesoEn(P, 'head', G);
  } else { out.conductorLocal = V(HC.x - 0.05, HC.y + 0.35, zD); out.cabezaLocal = V(HC.x - 0.15, HC.y + 0.72, zD); }
  {   // la Jota: la boca en el borde de fuera del umbral, delante del pilar B, entrando hacia +z y algo hacia arriba hasta el cojín
    const xJ = XD0 + 0.25, zM = -(sideZ(xJ, SKIRT) + 0.003), Rc = 3.6;
    let zT = zD - 0.2;
    if (P) { const Vb = verticesEn(P, G), Rg = regiones(P); let zm = 9; for (let i = 0; i < Rg.length; i++) if (Rg[i] === RG.thigh && Math.abs(Vb[i * 3] - xJ) < 0.2 && Vb[i * 3 + 1] < yC + 0.1) zm = Math.min(zm, Vb[i * 3 + 2]); if (zm < 1) zT = zm - 0.015; }
    const D = Math.abs(zT - zM), sube = (yC + 0.03) - YUMBRAL - D * D / (2 * Rc), pit = Math.atan2(sube, D);
    const d = V(0, Math.sin(pit), Math.cos(pit)), u = V(0, Math.cos(pit), -Math.sin(pit)), w = new THREE.Vector3().crossVectors(d, u);
    out.jotaPose = { pos: V(xJ, YUMBRAL + 0.001, zM), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, u, w)), dentro: D, radio: Rc };
  }
  out.set = (o = {}) => {
    if (o.puerta !== undefined) out.abierta = cl(o.puerta);
    puerta.rotation.y = -(out.abierta ?? 1) * ang;
    if (o.hazards !== undefined) { Mc.amber.emissiveIntensity = o.hazards ? 2.4 : 0; Mc.amber.color.setHex(o.hazards ? 0xffb347 : 0x6e430f); }
    G.updateMatrixWorld(true);
    return out;
  };
  out.set({ puerta: opts.puerta ?? 1, hazards: opts.hazards ?? true });
  out.tris = triangulos(G);
  return out;
}
