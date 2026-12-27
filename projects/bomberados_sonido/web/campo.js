// EL CAMPO de «¡Ya ha explotado!»: el suelo entero (páramo, borde, ladera, llanura de cultivos), los árboles, las casas, las sierras y el cielo.
//   const C = await makeCampo(THREE, R, ctx)  → { G (se cae con el mundo), cielo (no se cae), set(t, cam), BRUMA (GLSL: vec3 bruma(vec3 c, vec3 p)), UB (sus uniformes) }
// La altura es SIT.hT. El color de la llanura (parcelas, sombras de los árboles) está cocido en campo/color.webp; caminos y lindes salen de un mapa de distancias (cantos nítidos); el grano (espigas, surcos, rodadas…),
// de dos libros de texturas con mipmaps (no parpadea). Los árboles son fotos cocidas de árboles hechos hoja a hoja, con el sol de la escena, desde cuatro alturas. Todo se rehace con campo/hornear/. Función pura de t.
import { OU, ONDA_GLSL } from './onda_suelo.js';
const URLB = new URL('./campo/', import.meta.url).href, TEXR = new URL('../../../bomberados/plantillas/realismo/cache/ph/tex/', import.meta.url).href;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const O = [60, -1720], LM = 3440, PAR = [-430, -340, 680];                                                    // esquina y lado del mapa de la llanura · del mapa del páramo
const CAJA = t => (t < 5 ? 1.42 : t < 8 ? 1.12 : t < 11 ? 1.30 : t < 14 ? 1.95 : t < 16 ? 1.12 : 1.2);        // alto de la celda ÷ alto de la planta (igual que hornear/arboles.c)
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const FUEGO = `vec3 luzFuego(vec2 p) { return vec3(5.2, 2.1, 0.5) * oLuz / (1.0 + pow(length(p - vec2(2040.0, 0.0)) / 260.0, 2.0)); }`;

// el color de pantalla que se quiere → el lineal que hay que darle a ACES (el de three.js, exposición 1)
function antiACES(rgb) {
  const l = rgb.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), A = [[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]], B = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]];
  const m = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), f = c => m(B, m(A, c.map(v => v / 0.6)).map(v => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081))); let x = l.slice(); for (let i = 0; i < 200; i++) { const y = f(x); x = x.map((v, k) => Math.max(1e-4, v * (cl(l[k] / Math.max(y[k], 1e-4), 0.5, 2)) ** 0.7)); } return x;
}

export async function makeCampo(THREE, R, ctx) {
  const { SIT, S, E, renderer } = ctx, { hT, BORDE, FALDA, PLANTA, D, LLANO, h1, fb, n2 } = SIT, G = new THREE.Group(); G.name = 'campo';
  const TL = new THREE.TextureLoader(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tx = async (f, o = {}) => { const t = await TL.loadAsync((o.base || URLB) + f); t.flipY = false; t.colorSpace = o.lin ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.wrap ?? THREE.RepeatWrapping; t.anisotropy = o.an ?? aniso; if (o.near) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } t.premultiplyAlpha = false; return t; };
  const libro = async (f, n, an) => { const im = await createImageBitmap(await (await fetch(URLB + f)).blob(), { colorSpaceConversion: 'none' }), N = im.width, c = document.createElement('canvas'); c.width = N; c.height = N * n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, N, N * n).data.buffer), N, N, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; };
  const MR = THREE.MirroredRepeatWrapping, CE = THREE.ClampToEdgeWrapping;
  const [tCol, tLin, tTip, tPar, tFino, tMed, tArb, tCie, tSie, tTie, tTieN, tMat, tNub, J, JP] = await Promise.all([tx('color.webp', { wrap: MR, an: 6 }), tx('lindes.png', { lin: 1, wrap: MR, an: 2 }), tx('tipo.png', { lin: 1, wrap: MR, near: 1 }), tx('paramo.webp', { wrap: CE, an: 4 }), libro('fino.webp', 8, 2), libro('medio.webp', 6, 4), tx('arboles.webp', { wrap: CE, an: 1 }), tx('cielo.webp', { wrap: CE, an: 1, lin: 1 }), tx('sierras.webp', { wrap: CE, an: 1 }),
    tx('tierra_seca/diff.jpg', { base: TEXR, an: 2 }), tx('tierra_seca/nor.jpg', { base: TEXR, lin: 1, an: 1 }), tx('suelo_matas/diff.jpg', { base: TEXR, an: 2 }), tx('nubes.png', { lin: 1, an: 1 }), fetch(URLB + 'plantas.json').then(r => r.json()), fetch(URLB + 'paramo.json').then(r => r.json())]);

  // ------------------------------------------------------------------ el aire y la luz (compartidos)
  const HZ = antiACES([198, 214, 231]), HZ2 = antiACES([166, 192, 224]);
  const UB = { uHz: { value: new THREE.Vector3(...HZ) }, uHz2: { value: new THREE.Vector3(...HZ2) }, tNub: { value: tNub }, uNubD: { value: new THREE.Vector2() }, uAmb: { value: 0.62 } }, U = { ...OU, ...UB };
  const BRUMA = `uniform vec3 uHz, uHz2; vec3 bruma(vec3 c, vec3 p) { float d = length(p - cameraPosition), k = 1.0 - exp(-pow(d / 15500.0, 1.12)); return mix(c, mix(uHz2, uHz, smoothstep(0.15, 0.75, k)), k); }`;
  // sombras de las nubes: manchas grandes de borde blando que van con la brisa (muy despacio)
  const NUBE = `uniform vec2 uNubD; uniform sampler2D tNub; float nubes(vec2 p) { return texture2D(tNub, (p - uNubD) / 5200.0).r; }`;
  const SOMN = 'vec3(0.36, 0.40, 0.50)';

  // ------------------------------------------------------------------ el terreno: una rejilla que se amolda al borde y al pie de la ladera; las dos mallas comparten los vértices del pie (sin grietas)
  const zs = []; { let z = 0; while (z < 5600) { zs.push(z); z += z < 24 ? 1 : z < 200 ? 2.5 : z < 420 ? 6 : z < 900 ? 16 : z * 0.05; } } const ZZ = [...zs.slice(1).reverse().map(z => -z), ...zs], nz = ZZ.length;
  const malla = (cols, mat, zmax) => { const Z = ZZ.filter(z => Math.abs(z) <= zmax), n = Z.length, m = cols.length, P = new Float32Array(n * m * 3), I = []; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const x = cols[i](Z[j]); P.set([x, hT(x, Z[j]), Z[j]], (i * n + j) * 3); } for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    const N = new Float32Array(n * m * 3); for (let k = 0; k < n * m; k++) { const x = P[k * 3], z = P[k * 3 + 2], e = cl(Math.abs(x) * 0.01, 0.6, 12), a = (hT(x - e, z) - hT(x + e, z)) / (2 * e), b = (hT(x, z - e) - hT(x, z + e)) / (2 * e), l = Math.hypot(a, 1, b); N.set([a / l, 1 / l, b / l], k * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.onBeforeRender = () => { if (E.sol.shadow.map) UL.tSh.value = E.sol.shadow.map.texture; UL.uShM.value.copy(E.sol.shadow.matrix); }; G.add(o); return o; };
  // un material propio (sol + cielo + sombra de cuatro muestras): lo de three.js costaba cuatro veces más
  const ruido = (() => { const N = 256, d = new Uint8Array(N * N * 4), v = (x, y, k, s) => { const X = x * k / N, Y = y * k / N, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), h = (a, b) => SIT.h2(((a % k) + k) % k + s * 17.3, ((b % k) + k) % k + s * 5.1); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - w) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * w; }; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.set([255 * (0.55 * v(x, y, 16, 1) + 0.30 * v(x, y, 32, 2) + 0.15 * v(x, y, 64, 3)), 255 * (0.6 * v(x, y, 5, 4) + 0.4 * v(x, y, 11, 5)), 255 * v(x, y, 128, 6), 255], (y * N + x) * 4); const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
  const UL = { ...U, tRui: { value: ruido }, tSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uSol: { value: new THREE.Vector3(4.4, 4.43, 4.05) }, uSolD: { value: E.dir.clone() } };
  const base = (nombre, decl, color, sombra) => { const m = new THREE.ShaderMaterial({ uniforms: UL, defines: sombra ? { SOMBRA: 1 } : {}, vertexShader: 'varying vec3 vMun, vNm; varying vec3 vSh; uniform mat4 uShM; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vMun = w.xyz; vNm = normal; vSh = (uShM * vec4(w.xyz + normal * 0.03, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp sampler2DArray; varying vec3 vMun, vNm, vSh; uniform float uAmb; uniform vec3 uSol, uSolD; uniform sampler2D tRui; \n${ONDA_GLSL}\n${BRUMA}\n${NUBE}\nvec3 dec(vec3 s) { s *= 1.7; return s * s * (0.2 * s + 0.8); }\n#ifdef SOMBRA\n#include <packing>\nuniform sampler2D tSh; float som(vec3 q) { q.z -= 0.0006; vec2 t = q.xy * 4096.0 - 0.5, f = fract(t), b = (floor(t) + 0.5) / 4096.0; const float e = 1.0 / 4096.0; vec4 z = vec4(unpackRGBAToDepth(texture2D(tSh, b)), unpackRGBAToDepth(texture2D(tSh, b + vec2(e, 0.0))), unpackRGBAToDepth(texture2D(tSh, b + vec2(0.0, e))), unpackRGBAToDepth(texture2D(tSh, b + vec2(e, e)))); z = step(vec4(q.z), z); vec2 c = abs(q.xy - 0.5); return max(mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y), step(0.499, max(c.x, c.y))); }\n#endif\n${decl}
      void main() { vec3 albedo, nMun = normalize(vNm); { ${color} } float s = max(dot(nMun, uSolD), 0.0);\n#ifdef SOMBRA\n s *= som(vSh);\n#endif\n s *= 1.0 - 0.80 * nubes(vMun.xz);
        vec3 c = albedo * 0.3183 * (uSol * s + uAmb * mix(vec3(0.60, 0.46, 0.36), vec3(1.32, 1.52, 2.05), nMun.y * 0.5 + 0.5)); c = ondaSuelo(c, vMun.xz); gl_FragColor = vec4(bruma(c, vMun) * (1.0 - oNoc), 1.0); ${FIN} }` }); m.name = 'campo_' + nombre; return m; };
  const CAMINO = `float camS = abs(p.y - 2.95 - 0.22 * sin(p.x * 0.11) - 0.12 * sin(p.x * 0.37 + 1.0));`;                                                                       // el camino de servicio, junto a la tubería

  // ---- la llanura
  const LLA = [`uniform sampler2D tCol, tLin, tTip; uniform sampler2DArray tFino, tMed;`, `
    vec2 p = vMun.xz, uv = (p - vec2(${O[0].toFixed(1)}, ${O[1].toFixed(1)})) / ${LM.toFixed(1)}, dpx = dFdx(p), dpy = dFdy(p); vec3 c = texture2D(tCol, uv).rgb, di = texture2D(tLin, uv).rgb * 31.875; vec3 ti = texture2D(tTip, uv).rgb;
    float tip = floor(ti.r * 8.5 + 0.5), an = ti.g * 3.14159265; vec2 ru = texture2D(tRui, p / 47.0).rg * 3.2 - 1.6; float ruA = ru.r, ruB = ru.g; ${CAMINO}
    float dc = p.y > 0.5 ? min(di.r, camS) : di.r, pie = max(length(dpx), length(dpy)), w = clamp(pie * 0.35, 0.12, 1.2);
    float kCam = 1.0 - smoothstep(1.75 - w, 1.75 + w, dc + 0.16 * ruA), kLin = 1.0 - smoothstep(1.0 - w, 1.9 + w, min(di.g, dc - 1.6) + 0.45 * ruA + 0.5 * ruB), kAsf = 1.0 - smoothstep(3.3 - w, 3.3 + w, di.b + 0.05 * ruA);
    float capa = tip < 3.5 ? tip : tip < 5.5 ? 4.0 : 5.0; capa = kLin > 0.5 ? 5.0 : capa; float capM = capa; if (kLin > 0.5) an = 0.6; capa = kCam > 0.5 ? 6.0 : capa; capa = kAsf > 0.5 ? 7.0 : capa;
    float ca = cos(an), sa = sin(an); mat2 G2 = mat2(ca, -sa, sa, ca); vec2 q = G2 * p, qx = G2 * dpx, qy = G2 * dpy;
    vec3 fi = dec(textureGrad(tFino, vec3(q / 9.0, capa), qx / 9.0, qy / 9.0).rgb), me = dec(textureGrad(tMed, vec3(q / 132.0, capM), qx / 132.0, qy / 132.0).rgb);
    vec3 hb = mix(vec3(0.42, 0.33, 0.16), vec3(0.20, 0.20, 0.075), smoothstep(-0.5, 0.7, ruB + 0.4 * ruA)); c = mix(c, hb * (0.72 + 0.28 * c.g * 3.0), kLin * 0.85);
    float rod = smoothstep(0.42, 0.18, abs(dc - 0.82)); c = mix(c, mix(vec3(0.50, 0.40, 0.275), vec3(0.62, 0.52, 0.385), rod) * (1.0 - 0.10 * ruB), kCam); c = mix(c, vec3(0.42, 0.36, 0.20), kCam * smoothstep(0.30, 0.05, dc + 0.12 * ruA) * 0.45);
    vec3 as = vec3(0.105, 0.105, 0.108) * (1.0 + 0.12 * ruB); as = mix(as, vec3(0.62), smoothstep(0.10 + w, 0.10, abs(di.b - 2.95)) * 0.7); c = mix(c, as, kAsf);
    albedo = c * mix(fi, vec3(1.0), 0.12) * mix(me, vec3(1.0), max(kCam, kAsf));`], mL = base('llano', ...LLA), mLs = base('llanoS', ...LLA, 1);
  Object.assign(UL, { tCol: { value: tCol }, tLin: { value: tLin }, tTip: { value: tTip }, tFino: { value: tFino }, tMed: { value: tMed } });
  const PIE = z => BORDE(z) + FALDA(z), xl = [0]; { let x = 0, d = 3; while (x < 8600) { x += d; d = Math.min(d * 1.045, 400); xl.push(x); } }
  const llano = malla(xl.map(d => z => PIE(z) + d), mL, 5600); llano.name = 'llanura';

  // ---- el páramo y la ladera
  const mP = base('paramo', `uniform sampler2D tPar, tTie, tTieN, tMat;`, `
    vec2 p = vMun.xz, uv = (p - vec2(${PAR[0].toFixed(1)}, ${PAR[1].toFixed(1)})) / ${PAR[2].toFixed(1)}; vec4 pa = texture2D(tPar, uv); vec3 c = pa.rgb;
    vec3 t1 = texture2D(tTie, p / 2.6).rgb, t2 = texture2D(tMat, vec2(p.y, -p.x) / 3.1 + 0.37).rgb;
    vec3 ru = texture2D(tRui, p / 23.0).rgb * 3.2 - 1.6; float ruA = ru.r, k = smoothstep(-0.1, 0.9, ruA + 0.4 * ru.b); ${CAMINO}
    vec3 g1 = t1 / vec3(0.30, 0.17, 0.077), g2 = t2 / vec3(0.27, 0.22, 0.125); g1 = mix(vec3(dot(g1, vec3(0.333))), g1, 0.5); g2 = mix(vec3(dot(g2, vec3(0.333))), g2, 0.45); vec3 gr = mix(g1, g2, k) * (1.0 + 0.10 * ru.g + 0.08 * ru.b);
    float w = clamp(fwidth(p.y) * 0.5, 0.1, 1.0), cam = p.y > 0.0 && p.x > -4.0 ? (1.0 - smoothstep(1.7 - w, 1.9 + w, camS + 0.2 * ruA)) * smoothstep(-3.0, 3.0, p.x) : 0.0; c = mix(c, vec3(0.53, 0.43, 0.30) * mix(1.0, 1.16, smoothstep(0.42, 0.18, abs(camS - 0.82))), cam * 0.8); gr = mix(gr, mix(vec3(1.0), g1, 0.6), cam * 0.6);
    albedo = c * gr; vec3 nm = texture2D(tTieN, p / 2.6).xyz * 2.0 - 1.0; nMun = normalize(nMun + vec3(nm.x, 0.0, -nm.y) * 0.8);`, 1);
  Object.assign(UL, { tPar: { value: tPar }, tTie: { value: tTie }, tTieN: { value: tTieN }, tMat: { value: tMat } });
  const cp = []; for (let x = -900; x < -60;) { const v = x; cp.push(() => v); x += Math.max(6, (-60 - x) * 0.12); } for (let i = 0; i <= 44; i++) { const k = i / 44; cp.push(z => -60 + (BORDE(z) + 60) * k); } for (let i = 1; i <= 54; i++) { const k = i / 54; cp.push(z => BORDE(z) + FALDA(z) * (k < 1 ? k : 1)); }
  malla(cp, mP, 900).name = 'paramo';

  // ------------------------------------------------------------------ los árboles
  const LP = J.plantas.concat(JP.plantas); for (let i = 0, n = J.plantas.length; i < n; i++) { const q = J.plantas[i]; if (q[1] > 1500 && q[0] < 16) LP.push([q[0], 7000 - q[1], q[2], q[3] * 1.1]); }                      // más allá del mapa, su reflejo (como el color)
  for (let i = 0; i < 2600; i++) { const x = 3300 + 5200 * h1(i * 1.7 + 3), z = (h1(i * 2.3 + 9) - 0.5) * 1.25 * x; if (fb(x / 700 + 3, z / 420 + 8) < 0.52) continue; LP.push([Math.floor(5 * h1(i + 77)), x, z, 7 + 5 * h1(i + 41)]); }        // manchas de monte, lejos
  const nA = LP.length, aP = new Float32Array(nA * 4), aT = new Float32Array(nA * 4); LP.sort((a, b) => a[1] - b[1]);                                                                                          // de cerca a lejos: lo tapado no se pinta
  LP.forEach(([t, x, z, h], i) => { aP.set([x, hT(x, z) - 0.05 * h, z, h], i * 4); aT.set([t, CAJA(t), h1(i * 1.37 + 5), h1(i * 2.11 + 1)], i * 4); });
  const gA = new THREE.InstancedBufferGeometry(); gA.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); gA.setIndex([0, 1, 2, 0, 2, 3]); gA.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); gA.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 4)); gA.instanceCount = nA;
  const UA = { ...U, tA: { value: tArb }, uBri: { value: new THREE.Vector3() }, uRelT: { value: 0 } };
  const mA = new THREE.ShaderMaterial({ uniforms: UA, alphaToCoverage: true, side: THREE.DoubleSide, vertexShader: `attribute vec4 aP, aT; uniform float oFre, oFreA; uniform vec3 uBri; varying vec2 vUv; flat varying vec2 vC; varying vec3 vW; flat varying vec4 vT;
    void main() { float h = aP.w, S = h * aT.y; vec3 b = (modelMatrix * vec4(aP.xyz, 1.0)).xyz, d = cameraPosition - b - vec3(0.0, 0.4 * h, 0.0); float L = length(d); d /= L; float el = degrees(asin(clamp(d.y, 0.0, 1.0))) + (aT.z - 0.5) * 7.0, e = el < 8.0 ? 0.0 : el < 24.0 ? 1.0 : el < 45.0 ? 2.0 : 3.0, ec = e < 0.5 ? 2.0 : e < 1.5 ? 15.0 : e < 2.5 ? 33.0 : 56.0;
      float off = 6.0 / 224.0 + (e > 1.5 ? 0.32 * sin(radians(ec)) / aT.y * (aT.x > 4.5 && aT.x < 7.5 ? 0.2 : 1.0) : 0.0); vec3 r = normalize(vec3(-d.z, 0.0, d.x)) * -1.0, u = cross(d, r); r *= sign(dot(cross(vec3(0.0, 1.0, 0.0), d), r)); u = cross(d, r);
      float cel = aT.x * 4.0 + e; vC = vec2(mod(cel, 9.0), floor(cel / 9.0)); vUv = vec2(position.x * (aT.w > 0.5 && aT.x > 4.5 ? 1.0 : 1.0) + 0.5, 1.0 - position.y); vT = aT;
      float y = position.y - off, k = max(y, 0.0) * aT.y; vec2 rd = aP.xz - vec2(2040.0, 0.0); float R = length(rd), pa = oFre - R, g = oFreA * smoothstep(-2.0, 6.0, pa) * (exp(-max(pa, 0.0) / 70.0) + 0.35 * exp(-max(pa, 0.0) / 230.0) * sin(pa * 0.16)); vec2 fl = rd / R * g * 0.42;                       // el sonido lo tumba, alejándolo del depósito
      fl += vec2(uBri.x, uBri.z) * 0.018 * (0.6 + 0.4 * sin(aT.z * 40.0)) + 0.010 * vec2(sin(uBri.y * 5.0 + aT.z * 60.0), cos(uBri.y * 4.0 + aT.w * 60.0));
      vec3 w = b + r * position.x * S + u * y * S; w.xz += fl * k * k * h; w.y -= dot(fl, fl) * k * h * 0.4; vW = w; vec4 c = projectionMatrix * viewMatrix * vec4(w, 1.0), c2 = projectionMatrix * viewMatrix * vec4(w + d * min(0.42 * h, L * 0.5), 1.0); gl_Position = vec4(c.xy, c2.z / c2.w * c.w, c.w); }`,
    fragmentShader: `${ONDA_GLSL} ${BRUMA} ${NUBE} ${FUEGO} uniform sampler2D tA; varying vec2 vUv; flat varying vec2 vC; varying vec3 vW; flat varying vec4 vT;
    void main() { vec2 q = vUv * 224.0, dx = dFdx(q), dy = dFdy(q); float lod = clamp(0.5 * log2(max(dot(dx, dx), dot(dy, dy))), 0.0, 5.0), m = 0.5 * exp2(lod); vec2 uv = (vC * 224.0 + clamp(q, m, 224.0 - m)) / 2048.0; vec4 a = textureLod(tA, uv, lod); float k = a.a * (1.0 + lod * 0.22); k = (k - 0.42) / max(fwidth(k), 0.05) + 0.5; if (k < 0.10) discard;
      vec3 c = a.rgb * 0.3667 * (0.84 + 0.32 * vT.z) * mix(vec3(1.0), vec3(1.10, 1.02, 0.86), vT.w); c *= mix(vec3(1.0), ${SOMN}, nubes(vW.xz)); c += c * luzFuego(vW.xz); c = bruma(c, vW) * (1.0 - oNoc); gl_FragColor = vec4(c, clamp(k, 0.0, 1.0)); ${FIN} }` });
  const arboles = new THREE.Mesh(gA, mA); arboles.frustumCulled = false; arboles.name = 'arboles'; G.add(arboles);

  // ------------------------------------------------------------------ las sierras: tres filas, cada una a su distancia (cocidas con su sol y su relieve)
  JP.sierras.forEach(([r, y0, y1, v0, v1], i) => { const n = 48, P = [], Q = [], I = []; for (let k = 0; k <= n; k++) { const a = (k / n * 2 - 1) * 34 * Math.PI / 180, x = r * Math.cos(a), z = r * Math.sin(a); P.push(x, y0, z, x, y1, z); Q.push(k / n, v1, k / n, v0); if (k < n) I.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I);
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, tS: { value: tSie } }, side: THREE.DoubleSide, transparent: true, depthWrite: true, alphaTest: 0.5, vertexShader: 'varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float oNoc; ${BRUMA} uniform sampler2D tS; varying vec2 vU; varying vec3 vW; void main() { vec4 a = texture2D(tS, vU); if (a.a < 0.02) discard; gl_FragColor = vec4(bruma(a.rgb * 1.35, vW) * (1.0 - oNoc), a.a); ${FIN} }` })); o.renderOrder = -4 - i; o.frustumCulled = false; o.name = 'sierra' + i; G.add(o); });

  // ------------------------------------------------------------------ el cielo: una foto de verdad, sin pasar por ACES
  const UC = { tC: { value: tCie }, uNo: { value: 0 }, uDe: { value: 0 } }, cielo = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), new THREE.ShaderMaterial({ uniforms: UC, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tC; uniform float uNo, uDe; varying vec3 vD; void main() { vec3 d = normalize(vD); float az = degrees(atan(d.z, d.x)) + uDe, el = degrees(asin(d.y)); vec3 c = texture2D(tC, vec2(clamp((az + 34.0) / 68.0, 0.001, 0.999), clamp((39.0 - el) / 39.0, 0.001, 0.999))).rgb; c = mix(c, vec3(0.31, 0.43, 0.68), smoothstep(33.0, 39.0, el)); gl_FragColor = vec4(c * (1.0 - uNo), 1.0); }` }));
  cielo.renderOrder = -10; cielo.frustumCulled = false; cielo.name = 'cielo';

  const nube0 = window.NUBE0 || [420, 310];
  return { G, cielo, BRUMA, UB, U, arboles, set(t, cam) {
    const r = S.reloj(t); cielo.position.copy(cam.position); UC.uNo.value = S.vacio(t); UC.uDe.value = -0.035 * r; UB.uNubD.value.set(nube0[0] + 2.0 * r, nube0[1] + 5.0 * r); UA.uBri.value.set(S.brisa(t), r, S.brisa(t, 1.3)); llano.material = t > S.TB.marca - 0.02 && t < S.TB.casa + 0.56 ? mLs : mL; arboles.visible = S.hayMundo(t);
  } };
}
