// KIT de la ciudad (ciudad.js): azar por enteros, lotes de geometría fundida por material y trozo de calle, lienzos y LA SOMBRA DE TODA LA CIUDAD.
// La sombra de E.sol solo llega a 28 m de la acción; aquí se pinta UNA vez, al cargar, un mapa de profundidad de toda la avenida visto desde el sol (4 cm por punto) y todos los
// materiales de la ciudad lo miran, además del de E.sol (el que echan la torre, los camiones, la escala y la gente).
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const az = (...k) => { let h = 2166136261; for (const x of k) { h = Math.imul(h ^ Math.round(x * 1000), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const ar = (a, b, ...k) => a + (b - a) * az(...k), el = (L, ...k) => L[Math.min(L.length - 1, Math.floor(az(...k) * L.length))];
const li = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const rgb = (h, f = 1) => [li((h >> 16 & 255) / 255) * f, li((h >> 8 & 255) / 255) * f, li((h & 255) / 255) * f];
export const por = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

export class Lote {                                                // una malla que crece: posición, normal, uv y color
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(P, N, U, C) { this.p.push(P[0], P[1], P[2]); this.n.push(N[0], N[1], N[2]); this.u.push(U[0], U[1]); this.c.push(C[0], C[1], C[2]); return this.p.length / 3 - 1; }
  // cuadrilátero antihorario; uv: [[u, v] × 4] o nada (metros de mundo según la normal); C: un color o cuatro
  q(a, b, c, d, C, uv, N) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = N || n.map(x => x / l);
    const A = n.map(Math.abs), w = p => (A[1] >= A[0] && A[1] >= A[2] ? [p[0], -p[2]] : A[0] > A[2] ? [p[2], p[1]] : [p[0], p[1]]), four = Array.isArray(C[0]), L = [a, b, c, d].map((p, i) => this.v(p, n, uv ? uv[i] : w(p), four ? C[i] : C));
    this.i.push(L[0], L[1], L[2], L[0], L[2], L[3]); return this;
  }
  // caja en un marco (o, u, v, n) de ejes unitarios: a = [u0, v0, d0], b = [u1, v1, d1]; caras «uUvVnN» (minúscula, la de menos)
  caja(M, a, b, C, caras = 'uUvVnN') {
    const P = (i, j, k) => M([a[0], b[0]][i], [a[1], b[1]][j], [a[2], b[2]][k]);
    if (caras.includes('N')) this.q(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), C); if (caras.includes('n')) this.q(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), C);
    if (caras.includes('U')) this.q(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), C); if (caras.includes('u')) this.q(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), C);
    if (caras.includes('V')) this.q(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), C); if (caras.includes('v')) this.q(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), C); return this;
  }
  // tubo de a a b (radios r0, r1), n lados; tapa arriba si se pide
  tubo(a, b, r0, r1, C, n = 8, tapa = false, uvE = 1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map(x => x / l), s = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], x = cz(s, w), y = cz(w, x), A = [], B = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 2 * Math.PI, c = Math.cos(t), e = Math.sin(t), N = [0, 1, 2].map(k => x[k] * c + y[k] * e); A.push(this.v([0, 1, 2].map(k => a[k] + N[k] * r0), N, [i / n * uvE, 0], C)); B.push(this.v([0, 1, 2].map(k => b[k] + N[k] * r1), N, [i / n * uvE, l * uvE], C)); }
    for (let i = 0; i < n; i++) this.i.push(A[i], A[i + 1], B[i + 1], A[i], B[i + 1], B[i]);
    if (tapa) { const o = this.v(b, w, [0.5, 0.5], C), T = []; for (let i = 0; i <= n; i++) { const j = B[i] * 3; T.push(this.v([this.p[j], this.p[j + 1], this.p[j + 2]], w, [0.5, 0.5], C)); } for (let i = 0; i < n; i++) this.i.push(o, T[i], T[i + 1]); } return this;
  }
  geo(THREE) { const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g; }
}
const cz = (a, b) => { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; return c.map(x => x / l); };
// marco de una pared: origen o, u unitario horizontal; v = arriba; la normal n = u × v
export const marco = (o, u) => { const n = [-u[1], 0, u[0]]; return Object.assign((a, b, d) => [o[0] + u[0] * a + n[0] * d, o[1] + b, o[2] + u[1] * a + n[2] * d], { o, u, nor: n }); };

// lienzo → textura. fn(ctx, w, h)
export function lienzo(THREE, w, h, fn, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: !!o.lee }); fn(x, w, h); const t = new THREE.CanvasTexture(c); if (o.color !== false) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.fijo ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = o.an ?? 4; if (o.rep) t.repeat.set(...o.rep); return t;
}
export const G = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
// grano fino sobre todo un lienzo
export function grano(x, w, h, k, s = 1) { const d = x.getImageData(0, 0, w, h), D = d.data; let e = 12345 + s * 7919; for (let i = 0; i < D.length; i += 4) { e = Math.imul(e ^ (e >>> 15), 2246822519) + 374761393 | 0; const r = ((e >>> 8 & 1023) / 1023 - 0.5) * k; D[i] += r; D[i + 1] += r; D[i + 2] += r; } x.putImageData(d, 0, 0); }

// ------------------------------------------------------------------ la sombra de toda la ciudad
export function sombraCiudad(THREE, renderer, E) {
  const dir = E.dir;
  const N = 4096, rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: true, generateMipmaps: false }); rt.depthTexture = new THREE.DepthTexture(N, N, THREE.UnsignedIntType); rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter;
  const c = new THREE.OrthographicCamera(-66, 66, 56, -56, 1, 420), centro = new THREE.Vector3(0, 6, -2); c.position.copy(centro).addScaledVector(dir, 200); c.up.set(0, 1, 0); c.lookAt(centro); c.updateMatrixWorld(true); c.updateProjectionMatrix();
  // el cielo, resumido en seis direcciones (irradiancia): lo mate no mira el mapa de entorno, que en esta máquina es lo más caro de cada punto
  const amb6 = Array.from({ length: 6 }, () => new THREE.Vector3()); { const { data, width: W, height: H } = E.hdr.image, c1 = Math.cos(E.rot.y), s1 = Math.sin(E.rot.y), p = 16, T = 2 * Math.PI; for (let y = p / 2; y < H; y += p) { const th = (0.5 - y / H) * Math.PI, dO = (T / W * p) * (Math.PI / H * p) * Math.cos(th) * E.cielo; for (let x = p / 2; x < W; x += p) { const ph = (x / W - 0.5) * T, a = Math.cos(th) * Math.cos(ph), b = Math.cos(th) * Math.sin(ph), i = (y * W + x) * 4, d = [a * c1 + b * s1, Math.sin(th), -a * s1 + b * c1]; for (let k = 0; k < 6; k++) { const w = Math.max(0, d[k >> 1] * (k & 1 ? -1 : 1)) * dO; if (w) { amb6[k].x += data[i] * w; amb6[k].y += data[i + 1] * w; amb6[k].z += data[i + 2] * w; } } } } }
  const U = { aCiu: { value: amb6 }, sCiu: { value: rt.depthTexture }, mCiu: { value: new THREE.Matrix4().makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse) }, tCiu: { value: 0 }, bCiu: { value: E.sol.color.clone().multiplyScalar(E.sol.intensity * 0.15).multiply(new THREE.Color(1.05, 0.96, 0.84)) } };
  const chunk = THREE.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius,', 'solCiu( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias,') + '\n irradiance += bCiu * (0.30 + 0.70 * clamp(0.62 * vNor.x + 0.42 * vNor.z - 0.55 * vNor.y + 0.25 * abs(vNor.x), 0.0, 1.0));\n';
  // viste(m, { mueve }): el material mira la sombra de la ciudad; mueve = metros que se mece con el aire (hojas, ropa, toldos)
  const viste = (m, o = {}) => {
    if (o.brillo) { m.envMap = E.env; m.envMapIntensity = o.brillo; m.envMapRotation.copy(o.rot || E.rot); }                       // reflejo del cielo más fuerte que el del resto de la escena
    const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
      if (o.antes) o.antes(s, U); void antes, r; Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mCiu; uniform float tCiu; varying vec3 vCiu; varying vec3 vMun; varying vec3 vNor;').replace('#include <project_vertex>', `
        vec4 wCiu = vec4(transformed, 1.0); vec3 nCiu = objectNormal;
        #ifdef USE_INSTANCING
          wCiu = instanceMatrix * wCiu; nCiu = mat3(instanceMatrix) * nCiu;
        #endif
        wCiu = modelMatrix * wCiu; ${o.mueve ? `float kCiu = ${o.mueve.toFixed(3)} * ${o.peso || '1.0'}; wCiu.xyz += kCiu * vec3(sin(tCiu * 1.7 + wCiu.x * 1.3 + wCiu.y * 0.9), 0.5 * sin(tCiu * 2.3 + wCiu.z * 1.7 + wCiu.x), sin(tCiu * 1.3 + wCiu.z * 1.1 + wCiu.y * 1.3));` : ''}
        vMun = wCiu.xyz; vNor = normalize(mat3(modelMatrix) * nCiu); vCiu = (mCiu * vec4(wCiu.xyz + normalize(mat3(modelMatrix) * nCiu) * 0.07, 1.0)).xyz; vec4 mvPosition = viewMatrix * wCiu; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform highp sampler2DShadow sCiu; uniform vec3 bCiu; uniform vec3 aCiu[6]; varying vec3 vCiu; varying vec3 vMun; varying vec3 vNor;
        float sombraCiu() { if (vCiu.x < 0.0 || vCiu.x > 1.0 || vCiu.y < 0.0 || vCiu.y > 1.0) return 1.0; const float e = 0.9 / ${N}.0; float z = vCiu.z - 0.00035; return 0.25 * (texture(sCiu, vec3(vCiu.xy + vec2(-e, -e * 0.4), z)) + texture(sCiu, vec3(vCiu.xy + vec2(e * 0.4, -e), z)) + texture(sCiu, vec3(vCiu.xy + vec2(e, e * 0.4), z)) + texture(sCiu, vec3(vCiu.xy + vec2(-e * 0.4, e), z))); }`).replace('#include <lights_pars_begin>', `#include <lights_pars_begin>
        // la sombra de E.sol (torre, camiones, gente) con cuatro muestras en vez de diecisiete
        #ifdef USE_SHADOWMAP
        float solCiu(sampler2D m, vec2 tam, float bias, vec4 q) { q.xyz /= q.w; float s = sombraCiu(); if (s < 0.01 || q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return s; float z = q.z + bias; vec2 p = q.xy * tam - 0.5, f = fract(p), o = (floor(p) + 0.5) / tam, e = 1.0 / tam;
          float a = step(z, unpackRGBAToDepth(texture2D(m, o))), b = step(z, unpackRGBAToDepth(texture2D(m, o + vec2(e.x, 0.0)))), c = step(z, unpackRGBAToDepth(texture2D(m, o + vec2(0.0, e.y)))), d = step(z, unpackRGBAToDepth(texture2D(m, o + e))); return s * mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
        #endif`).replace('#include <lights_fragment_begin>', chunk); if (!o.brillo) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', 'vec3 n2 = vNor * vNor; irradiance += n2.x * (vNor.x > 0.0 ? aCiu[0] : aCiu[1]) + n2.y * (vNor.y > 0.0 ? aCiu[2] : aCiu[3]) + n2.z * (vNor.z > 0.0 ? aCiu[4] : aCiu[5]);');
      if (o.luego) o.luego(s, U);
    }; m.customProgramCacheKey = () => 'ciu' + (o.brillo ? 'B' : '') + (o.clave || '') + (o.mueve || 0); return m;
  };
  // pinta el mapa: raiz = lo de la ciudad; extra = bultos que solo echan sombra (la torre)
  const hornea = (raiz, extra) => {
    const esc = new THREE.Scene(), Q = [], M = new Map(), pon = raiz.parent; esc.add(raiz, extra); raiz.updateMatrixWorld(true); extra.updateMatrixWorld(true);
    esc.traverse(o => { if (!o.isMesh) return; if (o.userData.sinSombra) { Q.push([o, o.material, o.visible]); o.visible = false; return; } Q.push([o, o.material, o.visible]); const a = o.material; if (!M.has(a)) M.set(a, new THREE.MeshBasicMaterial({ map: a.alphaTest ? a.map : null, alphaTest: a.alphaTest ? 0.5 : 0, side: THREE.DoubleSide })); o.material = M.get(a); });
    const v = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(esc, c); renderer.setRenderTarget(v); renderer.shadowMap.autoUpdate = sh;
    for (const [o, m, k] of Q) { o.material = m; o.visible = k; } esc.remove(raiz, extra); if (pon) pon.add(raiz); for (const m of M.values()) m.dispose();
  };
  return { viste, hornea, U };
}
