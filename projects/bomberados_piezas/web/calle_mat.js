// LOS MATERIALES de la calle. Todo es Lambert (le llegan el sol con sus sombras y los fuegos) + luz del cielo HORNEADA en los vértices (atributo luz: calle_hornear.js) + sombra fija del
// sol en un mapa propio, porque el de la escena se estrecha en los planos cortos. La sombra de la gente y de las mangueras sigue saliendo del mapa de la escena.
import { capas, imagen } from './calle_capas.js';
import { DIB } from './calle_plano.js';

export const SUCIO = { x0: -15.6, y0: 0, w: 31.2, h: 18.6 }, PLAZA = { x0: -13, z0: 0, w: 28, h: 26 };        // lo que cubren los mapas de mugre de la fachada y del suelo
// un webp en paneles de gris: P = [[x, y, w, h], …] (hasta 4) → textura RGBA con un panel por canal, a la medida del primero
async function paneles(THREE, url, P, gris = [0, 128, 128, 128]) {
  let im = null; try { im = await imagen(url); } catch (e) { console.log('calle: falta ' + url); } const W = P[0][2], H = P[0][3], D = new Uint8Array(W * H * 4);
  for (let c = 0; c < 4; c++) { const p = P[c]; if (!im || !p) { for (let i = c; i < D.length; i += 4) D[i] = gris[c]; continue; } const [x0, y0, w, h] = p, d = im.data, S = im.width; for (let y = 0; y < H; y++) { const v = Math.min(h - 1.001, (y + 0.5) * h / H - 0.5), j = Math.max(0, Math.floor(v)), g = Math.max(0, v - j); for (let x = 0; x < W; x++) { const o = ((H - 1 - y) * W + x) * 4 + c; if (w === W) { D[o] = d[((y0 + y) * S + x0 + x) * 4]; continue; } const u = Math.min(w - 1.001, Math.max(0, (x + 0.5) * w / W - 0.5)), i = Math.floor(u), f = u - i, a = ((y0 + j) * S + x0 + i) * 4, b = a + S * 4; D[o] = (d[a] * (1 - f) + d[a + 4] * f) * (1 - g) + (d[b] * (1 - f) + d[b + 4] * f) * g; } } }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// dos webps (color y sol, o color | alfa en la misma imagen) → una textura RGBA
async function junta(THREE, a, b, mitad = false) {
  const A = await imagen(a), B = b ? await imagen(b) : A, W = mitad ? A.width / 2 : A.width, H = A.height, D = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = ((H - 1 - y) * W + x) * 4, p = (y * A.width + x) * 4, q = (y * B.width + x + (mitad ? W : 0)) * 4; D[o] = A.data[p]; D[o + 1] = A.data[p + 1]; D[o + 2] = A.data[p + 2]; D[o + 3] = B.data[q]; }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// el asfalto: la losa de 1 × 1,5 m se recorta en parches (la junta la decide la piedra más alta) sobre un lienzo de 2 × 2 m que casa en los bordes. Capas 1 y 2: lo mismo ya promediado 4 y 16
// veces a lo largo de z: a ras de suelo el píxel es una raya larga hacia el fondo, y así basta UNA muestra (la anisotropía de la tarjeta costaba 3 s por fotograma)
async function asfaltos(THREE, a, b) {
  const [A, B] = await Promise.all([imagen(a), imagen(b)]), W = A.width, H = A.height, N = 2048, D = new Uint8Array(N * N * 4 * 3), h = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, P = Array.from({ length: 13 }, (_, i) => [h(i, 1) * N, h(i, 2) * N, Math.floor(h(i, 3) * W), Math.floor(h(i, 4) * H)]), tor = d => (d > N / 2 ? d - N : d < -N / 2 ? d + N : d), C = 32, G = N / C, cer = [];
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const L = P.map((p, i) => [Math.hypot(tor((x + 0.5) * G - p[0]), tor((y + 0.5) * G - p[1])), i]).sort((q, r) => q[0] - r[0]); cer.push(L.slice(0, 4).map(q => q[1])); }
  const on = (x, y) => 60 * Math.sin(x * 0.0245 + 2 * Math.sin(y * 0.0184)) + 34 * Math.sin(y * 0.0521 + 1.6 * Math.sin(x * 0.0307 + 1)), da = A.data, db = B.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const L = cer[(y / G | 0) * C + (x / G | 0)], w = on(x * 1.0, y * 1.0); let m = -1e9, q = 0, m2 = -1e9; for (let j = 0; j < 4; j++) { const p = P[L[j]], dx = tor(x - p[0]), dy = tor(y - p[1]), o = ((((y + p[3]) % H)) * W + ((x + p[2]) % W)) * 4, e = -Math.sqrt(dx * dx + dy * dy) + (L[j] & 1 ? w : -w) * 0.5 + db[o] * 0.35; if (e > m) { m2 = m; m = e; q = o; } } void m2; const o = (y * N + x) * 4; D[o] = da[q]; D[o + 1] = da[q + 1]; D[o + 2] = da[q + 2]; D[o + 3] = db[q]; }
  const lin = new Float32Array(256).map((_, i) => Math.pow(i / 255, 2.2)), inv = new Uint8Array(4096).map((_, i) => Math.round(255 * Math.pow(i / 4095, 1 / 2.2)));
  for (const [c, f] of [[1, 4], [2, 4]]) { const s = (c - 1) * N * N * 4, d = c * N * N * 4, n = N / f; for (let y = 0; y < N; y++) { const k = Math.floor(y / n), ro = Math.floor(h(k, c + 7) * N), y0 = (y % n) * f; for (let x = 0; x < N; x++) { const X = (x + ro) % N; let r = 0, g = 0, z = 0, w = 0; for (let j = 0; j < f; j++) { const o = s + ((y0 + j) * N + X) * 4; r += lin[D[o]]; g += lin[D[o + 1]]; z += lin[D[o + 2]]; w += D[o + 3]; } const o = d + (y * N + x) * 4; D[o] = inv[r / f * 4095 | 0]; D[o + 1] = inv[g / f * 4095 | 0]; D[o + 2] = inv[z / f * 4095 | 0]; D[o + 3] = w / f; } } }
  const t = new THREE.DataArrayTexture(D, N, N, 3); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true; return t;
}

const VP = `
attribute vec2 capa; attribute vec3 luz; uniform mat4 mS; uniform float uDes; varying vec3 vP, vS, vLu; varying vec2 vU, vK; varying float vNL; uniform vec3 uSol;
#ifdef MUEVE
attribute vec4 mov; uniform float uT;
// aire: 1 lona de toldo · 2 faldón · 3 ropa · 4 hojas · 5 cortina que sale
vec3 aire(vec3 p) {
  float t = uT, r = 0.62 + 0.38 * sin(t * 0.83 + p.x * 0.21) * sin(t * 0.37 + 1.3), f = mov.z, a = mov.w * mov.y;
  if (mov.x < 1.5) return vec3(0.0, a * r * sin(t * 2.1 + f), 0.0);
  if (mov.x < 2.5) return vec3(0.0, 0.0, a * (0.35 * r + r * sin(t * 4.3 + f) * 0.65));
  if (mov.x < 3.5) return vec3(a * 0.5 * r * sin(t * 1.9 + f + 0.6), 0.0, a * mov.y * r * (0.7 + sin(t * 2.7 + f) + 0.35 * sin(t * 5.9 + f * 2.0 + p.y * 3.0)));
  if (mov.x < 4.5) return mov.w * r * vec3(sin(t * 1.7 + f + p.y) + 0.4 * sin(t * 4.7 + f * 3.0), 0.5 * sin(t * 2.3 + f * 2.0), 0.8 * sin(t * 2.0 + f * 1.7 + p.x));
  return vec3(a * 0.3 * sin(t * 1.3 + f), 0.0, a * (0.55 + 0.45 * sin(t * 1.55 + f * 0.4) + 0.12 * sin(t * 4.1 + f * 3.0 + p.y * 2.0)));
}
#endif
`;
const V1 = `#include <begin_vertex>
vP = position; vU = uv; vK = capa; vLu = luz; vNL = dot(normal, uSol); vS = (mS * vec4(position + normal * uDes, 1.0)).xyz;
#ifdef MUEVE
transformed += aire(position);
#endif
`;
const FP = `
varying vec3 vP, vS, vLu; varying vec2 vU, vK; varying float vNL; uniform highp sampler2DShadow tS; uniform vec2 uPx; uniform vec3 uSol; uniform highp sampler2DArray tCap;
float gSol = 1.0; bool gDin = true; vec3 gLuz = vec3(0.0);
float solFijo() { if (vNL <= 0.0) return 0.0; vec3 q = vS; if (q.x < 0.002 || q.x > 0.998 || q.y < 0.002 || q.y > 0.998) return 1.0; vec2 e = uPx;
  return 0.5 * (texture(tS, vec3(q.xy + vec2(-0.55, 0.35) * e, q.z)) + texture(tS, vec3(q.xy + vec2(0.55, -0.35) * e, q.z))); }
`;
// lo que se ve reflejado: el cielo de la foto; a 60 m, otros bloques en sombra con sus ventanas; la fachada (al sol) para lo que está en la calle; y el suelo
const REF = `uniform sampler2D tHdr; uniform float uRot;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 cielo(vec3 d) { float c = cos(uRot), s = sin(uRot); vec3 e = vec3(d.x * c - d.z * s, d.y, d.x * s + d.z * c); vec2 u = vec2(atan(e.z, e.x) * RECIPROCAL_PI2 + 0.5, asin(clamp(e.y, -1.0, 1.0)) * RECIPROCAL_PI + 0.5); return min(textureLod(tHdr, u, 0.0).rgb, vec3(3.0)) * 0.62; }
vec3 enfrente(vec3 p, vec3 d) {
  if (d.y < -0.004) { float s = -p.y / d.y; vec3 h = p + d * s; if (h.z > 0.0 && h.z < 60.0) return vec3(0.150, 0.148, 0.140) * (0.86 + 0.28 * h1(floor(h.x * 0.5) + 31.0 * floor(h.z * 0.4))) * smoothstep(0.0, 1.4, s + 0.45); }
  if (d.z < 0.0) { if (p.z < 0.02) return cielo(d); float s = -p.z / d.z; vec3 h = p + d * s; if (h.y > 25.0 || abs(h.x) > 27.0) return cielo(d); if (h.y < 3.3) { float b = (h.x + 2.7) / 3.4, k = h1(floor(b)), v = smoothstep(0.12, 0.2, fract(b)) * smoothstep(1.0, 0.94, fract(b)) * smoothstep(2.75, 2.6, h.y); return mix(vec3(0.27, 0.245, 0.205), k > 0.6 ? vec3(0.33) : vec3(0.045, 0.05, 0.048), v); }
    vec2 w = vec2(fract((h.x + 1.0) / 3.7), fract((h.y - 3.3) / 2.95)); float v = smoothstep(0.17, 0.22, w.x) * smoothstep(0.73, 0.68, w.x) * smoothstep(0.35, 0.4, w.y) * smoothstep(0.95, 0.9, w.y); return mix(mix(vec3(0.21, 0.125, 0.085), vec3(0.33, 0.30, 0.25), smoothstep(0.13, 0.05, w.y)), vec3(0.10, 0.11, 0.13), v); }
  float s = (62.0 - p.z) / max(d.z, 1e-3); vec3 h = p + d * s; float b = floor((h.x + 7.0) / 17.0), al = 9.0 + 9.0 * h1(b + 3.0); if (h.y > al) return cielo(d);
  vec2 w = vec2(fract(h.x / 3.1), fract(h.y / 3.0)); float v = step(0.28, w.x) * step(w.x, 0.72) * step(0.3, w.y) * step(w.y, 0.8); return mix(mix(vec3(0.105, 0.09, 0.078), vec3(0.12, 0.115, 0.11), h1(b)), vec3(0.035, 0.04, 0.05), v) * (0.85 + 0.3 * h1(b * 7.0 + 1.0)); }
`;
// las luces de three, con dos llaves: gSol (sombra fija × relieve) multiplica al sol y gDin deja mirar o no el mapa de sombras de la escena. Y ese mapa se mira primero en cuatro puntos: si
// los cuatro dicen lo mismo (casi siempre, en un suelo tan grande) no hacen falta los dieciséis de three
const luces = THREE => [THREE.ShaderChunk.lights_pars_begin.replace('light.color = directionalLight.color;', 'light.color = directionalLight.color * gSol;'), THREE.ShaderChunk.lights_fragment_begin.replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '( directLight.visible && receiveShadow && gDin && gSol > 0.0 ) ? sombraRapida( directionalShadowMap'),
  `#include <shadowmap_pars_fragment>
#ifdef USE_SHADOWMAP
float sombraRapida(sampler2D m, vec2 sz, float k, float bias, float radio, vec4 c) { vec3 q = c.xyz / c.w; q.z += bias; if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0; vec2 d = 1.7 / sz;
  float s = texture2DCompare(m, q.xy - d, q.z) + texture2DCompare(m, q.xy + d, q.z) + texture2DCompare(m, q.xy + vec2(d.x, -d.y), q.z) + texture2DCompare(m, q.xy + vec2(-d.x, d.y), q.z); return s > 3.9 ? 1.0 : getShadow(m, sz, k, bias, radio, c); }
#endif`];

export async function hazMateriales(THREE, { base, E, maxAniso = 8 }) {
  const u = n => new URL(n, base).href, t0 = performance.now(), C = await capas(base), t1 = performance.now();
  const tCap = new THREE.DataArrayTexture(C.data, C.N, C.N, C.NC); tCap.format = THREE.RGBAFormat; tCap.type = THREE.UnsignedByteType; tCap.colorSpace = THREE.SRGBColorSpace; tCap.wrapS = tCap.wrapT = THREE.RepeatWrapping; tCap.minFilter = THREE.LinearMipmapLinearFilter; tCap.magFilter = THREE.LinearFilter; tCap.generateMipmaps = true; tCap.anisotropy = 4; tCap.needsUpdate = true;
  const [tSuc, tSue, tAsf, tHoj] = await Promise.all([paneles(THREE, u('calle_sucio.webp'), [[0, 0, 2048, 1221], [2048, 0, 1024, 610], [2048, 610, 1024, 610]], [0, 0, 128, 128]), paneles(THREE, u('calle_suelo.webp'), [[0, 0, 2048, 1902], [2048, 0, 1024, 951], [2048, 951, 1024, 951]], [0, 0, 128, 128]), asfaltos(THREE, u('calle_asfalto.webp'), u('calle_asfalto_s.webp')), junta(THREE, u('calle_hojas.webp'), null, true)]);
  tHoj.wrapS = tHoj.wrapT = THREE.ClampToEdgeWrapping; tHoj.anisotropy = 2; console.log('calle: capas ' + Math.round(t1 - t0) + ' ms, texturas ' + Math.round(performance.now() - t1) + ' ms');
  const uT = { value: 0 }, uSol = { value: E.dir.clone() }, somF = { tS: { value: null }, mS: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2(1 / 4096, 1 / 4096) }, uDes: { value: 0.012 } }, somC = { tS: { value: null }, mS: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2(1 / 4096, 1 / 4096) }, uDes: { value: 0.02 } };
  const [LP, LF, LS] = luces(THREE), hdr = { value: E.hdr }, rot = { value: E.rot };
  // la obra (paredes, metal, tela, acera): color de la capa × color del vértice, mugre por su sitio en la fachada o en el suelo
  const obra = ({ calle = false, mueve = false, dos = false, trans = 0 } = {}) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: dos ? THREE.DoubleSide : THREE.FrontSide }); m.defines = { ...(mueve ? { MUEVE: 1 } : {}), ...(calle ? { CALLE: 1 } : {}), ...(trans ? { TRANS: trans.toFixed(3) } : {}) };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, calle ? somC : somF, { uSol, uT, tCap: { value: tCap }, tMug: { value: calle ? tSue : tSuc } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', V1);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMug;\n' + FP).replace('#include <lights_pars_begin>', LP).replace('#include <lights_fragment_begin>', LF).replace('#include <shadowmap_pars_fragment>', LS)
        .replace('#include <map_fragment>', `
  vec4 q = texture(tCap, vec3(vU, floor(vK.x + 0.5))); diffuseColor.rgb *= q.rgb; float su = vK.y;
  #ifdef CALLE
  if (su > 0.01) { vec4 g = texture2D(tMug, vec2(vP.x - (${PLAZA.x0.toFixed(1)}), vP.z - ${PLAZA.z0.toFixed(1)}) / vec2(${PLAZA.w.toFixed(1)}, ${PLAZA.h.toFixed(1)})); diffuseColor.rgb *= mix(vec3(1.0), (0.35 + 1.3 * g.b) * mix(vec3(1.0), vec3(1.05, 1.0, 0.9), 1.0 - g.b), su); }
  #else
  if (su > 0.01) { vec4 g = texture2D(tMug, vec2(vP.x - (${SUCIO.x0.toFixed(1)}), vP.y) / vec2(${SUCIO.w.toFixed(1)}, ${SUCIO.h.toFixed(1)})); diffuseColor.rgb *= mix(vec3(1.0), (0.55 + 0.9 * g.b) * mix(vec3(1.0), vec3(0.40, 0.365, 0.33), g.r), su); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.49, 0.43), 0.7 * g.g * su); }
  gDin = vP.y < 10.0 && ((vP.x > -5.0 && vP.x < 1.0) || (vP.x > -11.6 && vP.x < -7.6));
  #endif
  gSol = q.a * 2.0 * solFijo(); gLuz = vLu;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  #ifdef TRANS
  gLuz += TRANS * max(0.0, -vNL) * directionalLights[0].color * RECIPROCAL_PI;
  #endif
  reflectedLight.indirectDiffuse += diffuseColor.rgb * gLuz;`); };
    m.customProgramCacheKey = () => 'calle' + JSON.stringify(m.defines); return m;
  };
  // las hojas: tarjetas con alfa; la luz pasa por ellas
  const hojas = () => { const m = obra({ calle: true, mueve: true, dos: true }); m.defines.HOJA = 1; m.alphaTest = 0.42; const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.uniforms.tHoj = { value: tHoj }; s.fragmentShader = s.fragmentShader.replace('uniform sampler2D tMug;', 'uniform sampler2D tMug, tHoj;').replace('vec4 q = texture(tCap, vec3(vU, floor(vK.x + 0.5)));', 'vec4 q = texture2D(tHoj, vU); if (q.a < 0.42) discard; q.rgb = mix(vec3(dot(q.rgb, vec3(0.3, 0.6, 0.1))), q.rgb, 0.74) * vec3(0.98, 0.93, 0.95); if (vK.x > 2.5 && vK.x < 3.5) q.rgb *= vec3(1.25, 0.84, 0.72);').replace('gSol = q.a * 2.0 * solFijo();', 'gDin = false; gSol = 0.0;')
    // sol por delante y a través de la hoja, con la sombra de las de encima
    .replace('reflectedLight.indirectDiffuse += diffuseColor.rgb * gLuz;', 'float sh = vS.x < 0.0 ? 1.0 : 0.5 * (texture(tS, vec3(vS.xy + vec2(-1.2, 0.8) * uPx, vS.z)) + texture(tS, vec3(vS.xy + vec2(1.2, -0.8) * uPx, vS.z))); vec3 sl = directionalLights[0].color * RECIPROCAL_PI * sh; reflectedLight.indirectDiffuse += diffuseColor.rgb * (gLuz + sl * (0.30 + 0.70 * max(0.0, vNL)) ) + vec3(0.55, 0.75, 0.10) * diffuseColor.g * sl * 0.28;'); }; return m; };
  // el asfalto: losa fotografiada (color y sol) en dos muestras desplazadas para que no se repita, y el mapa de la plaza: brea de las grietas selladas, pintura gastada, manchas y parches
  const asfalto = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.defines = { CALLE: 1 };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, somC, { uSol, uT, tCap: { value: tCap }, tMug: { value: tSue }, tAsf: { value: tAsf } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', V1);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMug; uniform highp sampler2DArray tAsf;\n' + FP).replace('#include <lights_pars_begin>', LP).replace('#include <lights_fragment_begin>', LF).replace('#include <shadowmap_pars_fragment>', LS)
        .replace('#include <map_fragment>', `
  vec2 P = vU, fx = abs(dFdx(P)), fy = abs(dFdy(P)); vec2 pm = (P - vec2(${PLAZA.x0.toFixed(1)}, ${PLAZA.z0.toFixed(1)})) / vec2(${PLAZA.w.toFixed(1)}, ${PLAZA.h.toFixed(1)}); vec4 g = texture2D(tMug, pm);
  float ra = clamp(0.5 * log2(max(fx.y, fy.y) / max(1e-6, max(fx.x, fy.x))) - 0.1, 0.0, 2.0), r0 = min(1.0, floor(ra)), rk = smoothstep(0.35, 0.75, ra - r0);
  vec4 q = rk < 0.999 ? texture(tAsf, vec3(P * vec2(0.5, r0 < 0.5 ? 0.5 : 0.125), r0)) : vec4(0.0); if (rk > 0.001) q = mix(q, texture(tAsf, vec3(P * vec2(0.5, r0 < 0.5 ? 0.125 : 0.03125), r0 + 1.0)), rk);
  float h = q.a; vec3 c = q.rgb * vec3(1.03, 1.0, 0.95) * 1.12; c *= 0.30 + 1.4 * g.b; float br = smoothstep(0.42, 0.58, g.r + (0.5 - h) * 0.35), pi = smoothstep(0.42, 0.60, g.g + (h - 0.45) * 0.6);
  c = mix(c, vec3(0.62, 0.61, 0.57) * (0.55 + 0.9 * g.b), pi * 0.9); c = mix(c, vec3(0.018, 0.018, 0.019), br * 0.92); diffuseColor.rgb = c;
  vec3 vv = normalize(cameraPosition - vP); gSol = mix(q.a * 2.2, 1.0, br * 0.8) * (P.x < -8.0 || P.x > 7.6 || P.y < 7.0 ? solFijo() : 1.0) * (1.0 + 0.22 * pow(1.0 - vv.y, 3.0)); gLuz = vLu;`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.indirectDiffuse += diffuseColor.rgb * gLuz;'); };
    m.customProgramCacheKey = () => 'calleAsf'; return m; };
  // los cristales: reflejo de verdad (el cielo de la foto y los bloques de enfrente, con cada hoja un pelo torcida) sobre lo que hay detrás: visillo, cortina, estor o el cuarto en penumbra
  const R4 = n => { const [k, a, b, c, d] = DIB[n]; return [k, a, b, c, d]; }, ins = ['iBar', 'iFarma', 'iPortal', 'iFruta'].map(R4);
  const vidrio = () => new THREE.ShaderMaterial({ uniforms: { ...somF, uSol, tCap: { value: tCap }, tHdr: hdr, uRot: rot, uSC: { value: new THREE.Color().copy(E.sol.color).multiplyScalar(E.sol.intensity / Math.PI) }, uIn: { value: ins.map(q => new THREE.Vector4(q[1], q[2], q[3], q[4])) }, uIk: { value: ins.map(q => q[0]) } },
    vertexShader: `attribute vec3 luz, color; attribute vec2 capa; attribute vec4 mov, dat; uniform mat4 mS; uniform float uDes; varying vec3 vP, vS, vLu; flat varying vec3 vC; flat varying vec4 vW, vD; flat varying float vG;
void main() { vP = position; vLu = luz; vC = color; vW = mov; vD = dat; vG = capa.y; vS = (mS * vec4(position + vec3(0.0, 0.0, uDes), 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp sampler2DShadow; precision highp sampler2DArray; varying vec3 vP, vS, vLu; flat varying vec3 vC; flat varying vec4 vW, vD; flat varying float vG; uniform highp sampler2DShadow tS; uniform vec2 uPx; uniform vec3 uSol, uSC; uniform sampler2DArray tCap; uniform vec4 uIn[4]; uniform float uIk[4];
#include <common>
${REF}
void main() {
  float s = vD.x, cor = floor(vD.y), cu = fract(vD.y), fo = vD.z, abierto = step(99.0, fo); fo -= abierto * 100.0; vec3 V = normalize(vP - cameraPosition); vec2 p = vP.xy - vW.xy; float W = vW.z, H = vW.w; vec3 c;
  bool deLado = abs(dFdx(vP.x)) + abs(dFdy(vP.x)) < 0.1 * (abs(dFdx(vP.z)) + abs(dFdy(vP.z))); if (deLado) p.x = vP.z;
  float so = 1.0; if (vS.x > 0.0 && vS.x < 1.0 && vS.y > 0.0 && vS.y < 1.0) so = 0.5 * (texture(tS, vec3(vS.xy + vec2(-0.8, 0.5) * uPx, vS.z)) + texture(tS, vec3(vS.xy + vec2(0.8, -0.5) * uPx, vS.z)));
  vec3 sol = uSC * 0.526 * so; if (deLado) sol *= cameraPosition.x < vP.x ? 0.8 : 0.0;
  if (fo > 9.5) {                                                   // un local: su interior, a 0,9 m del cristal, con paralaje
    int k = int(fo - 9.5); vec3 d = V / max(0.2, -V.z); vec2 u = clamp((p + d.xy * 0.9) / vec2(W, H), 0.0, 1.0); vec4 r = uIn[k]; vec3 a = texture(tCap, vec3(mix(r.x, r.z, u.x), mix(r.y, r.w, u.y), uIk[k])).rgb; c = a * (k == 1 ? 0.13 : k == 2 ? 0.15 : 0.10);
    float ys = p.y - 0.0; if (k != 2) c += a * sol * 0.30 * smoothstep(0.9, 0.1, u.y * H);
  } else {                                                          // un cuarto: caja con sus paredes; el sol entra y dibuja la ventana en el suelo
    vec3 d = deLado ? vec3(V.z, V.y, -abs(V.x)) : V; d.xy = mix(vec2(-1.0), vec2(1.0), greaterThan(d.xy, vec2(0.0))) * max(abs(d.xy), 1e-4); float x0 = -0.7, x1 = W + 0.7, y0 = H > 1.9 ? 0.0 : -0.85, y1 = y0 + 2.55, D = 3.4 + 1.2 * h1(s + 0.3); float tx = ((d.x > 0.0 ? x1 : x0) - p.x) / d.x, ty = ((d.y > 0.0 ? y1 : y0) - p.y) / d.y, tz = D / max(1e-3, -d.z), t = min(min(tx, ty), tz); vec3 q = vec3(p, 0.0) + d * t; float pr = -q.z;
    vec3 al = mix(vec3(0.62, 0.55, 0.44), vec3(0.55, 0.60, 0.60), step(0.6, h1(s + 1.7))) * (0.7 + 0.4 * h1(s + 5.1)); if (t == ty) al = d.y > 0.0 ? vec3(0.7) : vec3(0.26, 0.17, 0.10); float L = 0.115 * exp(-0.42 * pr) + 0.012; if (t == tz) { float e = step(0.55, h1(floor(q.x / 0.9 + s) + s)) * step(q.y - y0, 1.0 + h1(s + floor(q.x / 0.9)) * 0.9); al = mix(al, vec3(0.13, 0.08, 0.05), e); }
    c = al * L; if (t == ty && d.y < 0.0) { vec2 w = q.xy + uSol.xy * (pr / uSol.z); if (w.x > 0.05 && w.x < W - 0.05 && w.y > 0.0 && w.y < H) c = al * uSC * 0.742 * 0.7; }
  }
  float tapa = 0.0; vec3 tc = vC;                                   // cortinas: 1 visillo · 2 visillo a los lados · 3 cortina gruesa a los lados · 4 estor · 5 cristal esmerilado
  float pl = sin(p.x * 46.0 + 3.0 * sin(p.x * 7.0 + s * 9.0) + s * 40.0), pn = 46.0 * cos(p.x * 46.0 + 3.0 * sin(p.x * 7.0 + s * 9.0) + s * 40.0); vec3 lc = vLu * 0.75 + sol * 0.72 * clamp(1.0 + pn * 0.0075, 0.3, 1.6);
  if (cor == 1.0) tapa = 0.80 + 0.12 * pl; else if (cor == 2.0) { float a = cu * W * 0.5 * (0.85 + 0.3 * h1(s)), e = min(p.x, W - p.x) + 0.03 * sin(p.y * 2.0 + s); tapa = smoothstep(0.03, -0.03, e - a) * (0.84 + 0.12 * pl); } else if (cor == 3.0) { float a = cu * W * 0.5, e = min(p.x + 0.1 * h1(s) * W, W - p.x); tapa = smoothstep(0.02, -0.02, e - a); } else if (cor == 4.0) { tapa = smoothstep(-0.01, 0.01, p.y - H * (1.0 - cu)); lc = vLu * 0.8 + sol * 0.7; } else if (cor == 5.0) { tapa = 0.92; lc = vLu * 0.55 + sol * 0.4; }
  c = mix(c, tc * lc * (0.93 + 0.07 * pl), tapa);
  if (abierto < 0.5) {
    vec3 n = normalize(vec3(vW.w > 0.0 ? vD.w * 0.022 + 0.0035 * sin(p.y * 3.1 + s * 7.0) + 0.002 * sin(p.x * 9.0) : 0.0, vG * 0.020 + 0.0035 * sin(p.x * 2.7 + s * 5.0) + 0.002 * sin(p.y * 8.0 + s), 1.0)); if (deLado) n = vec3(cameraPosition.x < vP.x ? -1.0 : 1.0, 0.0, 0.03);
    vec3 r = reflect(V, n); float co = abs(dot(V, n)), F = 0.10 + 0.90 * pow(1.0 - co, 5.0); c = c * (0.80 - 0.3 * F) * vec3(0.95, 1.0, 0.97) + enfrente(vP, r) * F * (deLado ? vec3(0.4) : vec3(0.97, 1.0, 1.0)) + vec3(0.012) * (vLu.b + sol.r); }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  // el coche: chapa con su barniz (reflejo nítido + brillo del sol), cristal, plásticos, llantas. k.x = acabado (calle_modelos.js); la luz horneada hace de oclusión del reflejo
  const coche = color => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.defines = { COCHE: 1 };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, somC, { uSol, uT, tCap: { value: tCap }, tHdr: hdr, uRot: rot, uChapa: { value: new THREE.Color(...color) } }); const VC = VP.replace('varying vec3 vP,', 'varying vec3 vNw; varying vec3 vP,'), FC = FP.replace('varying vec3 vP,', 'varying vec3 vNw; uniform vec3 uChapa; varying vec3 vP,');
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VC).replace('#include <begin_vertex>', `#include <begin_vertex>
vP = (modelMatrix * vec4(position, 1.0)).xyz; vNw = normalize(mat3(modelMatrix) * normal); vU = uv; vK = capa; vLu = luz; vNL = dot(vNw, uSol); vS = (mS * vec4(vP + vNw * uDes, 1.0)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FC + REF).replace('#include <lights_pars_begin>', LP).replace('#include <lights_fragment_begin>', LF).replace('#include <shadowmap_pars_fragment>', LS).replace('#include <map_fragment>', `
  float ac = floor(vK.x + 0.5); if (ac < 0.5) diffuseColor.rgb = uChapa * (0.62 + 0.10 * smoothstep(0.75, 0.3, vP.y)); else if (ac > 11.5) diffuseColor.rgb = texture(tCap, vec3(vU, ${DIB.matricula[0].toFixed(1)})).rgb; gDin = false; float so = solFijo(); gSol = so; gLuz = vLu;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.indirectDiffuse += diffuseColor.rgb * gLuz; vec3 n = normalize(vNw), vv = normalize(vP - cameraPosition), r = reflect(vv, n); float co = max(0.0, -dot(vv, n)), pf = pow(1.0 - co, 5.0), oc = clamp(gLuz.g * 3.6, 0.0, 1.0), rs = max(0.0, dot(r, uSol)); vec3 F0 = vec3(0.045); float ni = 1.0, b = 0.0;
  if (ac < 0.5) { b = 0.5 * pow(rs, 28.0); F0 = vec3(0.05); } else if (ac < 1.5) { ni = 0.0; b = 0.02 * pow(rs, 12.0); } else if (ac < 2.5) F0 = vec3(0.075); else if (ac < 3.5) F0 = vec3(0.05); else if (ac < 4.5) F0 = vec3(0.16); else if (ac > 6.5 && ac < 7.5) F0 = vec3(0.75); else if (ac > 8.5 && ac < 9.5) { F0 = vec3(0.34); b = 0.3 * pow(rs, 18.0); } else if (ac > 7.5) ni = 0.12;
  vec3 F = F0 + (1.0 - F0) * pf; if (ni > 0.0) reflectedLight.indirectDiffuse += ni * F * oc * enfrente(vP, r); reflectedLight.indirectDiffuse += so * directionalLights[0].color * RECIPROCAL_PI * (b * (ac < 0.5 ? uChapa + 0.15 : vec3(1.0)) + (ni > 0.5 && ac > -1.0 ? 26.0 * F * smoothstep(0.9990, 0.9998, rs) : vec3(0.0)));`); };
    m.customProgramCacheKey = () => 'calleCoche'; return m; };
  // manchas y firmas: multiplican lo que tienen debajo
  const mancha = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, uniforms: { tCap: { value: tCap } }, vertexShader: 'attribute vec2 capa; varying vec3 vQ; void main() { vQ = vec3(uv, capa.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray tCap; varying vec3 vQ; void main() { gl_FragColor = vec4(texture(tCap, vQ).rgb, 1.0); gl_FragColor = linearToOutputTexel(gl_FragColor); }` });
  return { obra, hojas, asfalto, vidrio, coche, mancha, uT, somF, somC, tCap, tHoj, tSue, tSuc, tAsf, uSol };
}
