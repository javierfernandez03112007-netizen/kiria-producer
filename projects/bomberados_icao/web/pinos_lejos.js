// EL BOSQUE LEJANO: los mismos nueve pinos de pinos.js, cada uno en 238 triángulos en vez de 12.000. Sus vistas (5 acimutes × 5 alturas, 34 px/m) están cocidas
// de los propios pinos de cerca —misma forma, color y luz—: por eso no se nota dónde acaban unos y empiezan los otros.
//   const PL = await cargaPinosLejos(THREE)
//   const B = PL.bosque({ a000: [{ x, y, z, s, tono:[r,g,b], q }, …], b120: […] }, U, { glsl })   →  Group. Las mismas listas, uniforms y mas(w, c, alb, alto) que pinos.js
// Cada árbol es una malla de 8 × 18 nudos con el relieve de su copa (así se tapan bien entre ellos y con el terreno sin gl_FragDepth, y lo escondido no se pinta);
// ese mismo relieve corrige el paralaje de cada vista, y se pasa de una a la vecina por zonas de la copa, sin imagen doble ni salto.
// Para rehacer el atlas (si cambia pinos.js): pinos_lejos_cocer.mjs (90 s) y luego pinos_lejos_empaquetar.py.
// OJO: SwiftShader ejecuta las dos ramas de un `if`; los `for` de una vuelta sí se saltan. Por eso están escritos así.
const URLB = new URL('./pinos_lejos/', import.meta.url).href;
export async function cargaPinosLejos(THREE) {
  const tx = async f => { const t = await new THREE.TextureLoader().loadAsync(URLB + f); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.premultiplyAlpha = false; t.anisotropy = 1; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const [J, ...X] = await Promise.all([fetch(URLB + 'lejos.json').then(r => r.json()), ...[0, 1, 2].map(i => tx(`color${i}.webp`))]), tC = X, { NU, NV } = J, NT = J.tipos.length, PV = J.cel[0][10], PQ = J.cel.find(c => c[0] >= NT)[10];
  // tabla de datos, una fila por vista (árbol·25 + altura·5 + acimut; los quemados, detrás). Texel 0: u0, v0, caja (dos números en uno) · 1…: nudos del relieve (profundidad, x, y)
  const AN = 1 + NU * NV, FI = 25 * NT * 2, D = new Float32Array(AN * FI * 4); for (const c of J.cel) D.set([c[4], c[5], c[6] + 2 + (c[6] + c[8] - 2) * 4096, c[7] + 2 + (c[7] + c[9] - 2) * 4096], (c[0] * 25 + c[2] * 5 + c[1]) * AN * 4);
  J.mal.forEach((m, k) => { for (let i = 0; i < NU * NV; i++) D.set([m[i * 3], m[i * 3 + 1], m[i * 3 + 2]], (k * AN + 1 + i) * 4); });
  const tD = new THREE.DataTexture(D, AN, FI, THREE.RGBAFormat, THREE.FloatType); tD.needsUpdate = true;
  const VS = `precision highp sampler2D; attribute float aN; attribute vec4 aP, aK; attribute vec2 aT; uniform sampler2D tD; uniform float uPxM; varying vec4 vW; varying vec3 vU0, vU1, vU2, vU3; varying vec2 vh; flat varying vec4 vK, vMez; flat varying vec2 vFil;
    const float G = 0.01745329252; vec4 dat(float f, float c) { return texelFetch(tD, ivec2(int(c), int(f)), 0); }
    void ejes(float a, float e, out vec3 X, out vec3 Y, out vec3 V) { a *= G; e *= G; V = vec3(sin(a) * cos(e), sin(e), cos(a) * cos(e)); X = vec3(cos(a), 0.0, -sin(a)); Y = cross(V, X); }
    void vista(float a, float e, vec3 q, out vec3 U) { vec3 X, Y, V; ejes(a, e, X, Y, V); U = vec3(dot(q, X), dot(q, Y), dot(q, V)); }
    void main() { float s = aP.w, H = aT.y; vec3 C = aP.xyz + vec3(0.0, H * 0.5 * s, 0.0), d = cameraPosition - C; float dist = length(d); d /= dist;
      // hacia dónde está la cámara; si se sale de los ±40° cocidos, el árbol gira lo que falte
      float az = atan(d.x, d.z) / G, azc = clamp(az, -40.0, 40.0), giro = (az - azc) * G, el = asin(clamp(d.y, -1.0, 1.0)) / G, cg = cos(giro), sg = sin(giro);
      float fa = (azc + 40.0) / 20.0, fe = clamp((el - 10.0) / 18.0, 0.0, 4.0), ia = min(floor(fa), 3.0), ie = min(floor(fe), 3.0); fa -= ia; fe -= ie;
      float n = 1.0 + aN, b = aT.x * 25.0 + ie * 5.0 + ia; vFil = vec2(b, (${NT}.0 + aT.x) * 25.0 + ie * 5.0 + ia); vMez = vec4(fa, fe, log2(max(1e-3, dist * ${PV.toFixed(2)} / (s * uPxM))), H);
      vec4 r = mix(mix(dat(b, n), dat(b + 1.0, n), fa), mix(dat(b + 5.0, n), dat(b + 6.0, n), fa), fe); float a0 = (ia - 2.0) * 20.0, e0 = 10.0 + 18.0 * ie;
      vec3 X, Y, V; ejes(azc, e0 + 18.0 * fe, X, Y, V); vec3 q = X * r.y + Y * r.z + V * r.x;                                     // el nudo del relieve, en metros del árbol
      vec3 P = C + vec3(cg * q.x + sg * q.z, q.y, cg * q.z - sg * q.x) * s;
      vista(a0, e0, q, vU0); vista(a0 + 20.0, e0, q, vU1); vista(a0, e0 + 18.0, q, vU2); vista(a0 + 20.0, e0 + 18.0, q, vU3);
      vK = aK; vec3 g = q * 1.3 + aP.x; vh = vMez.xy - 0.5 - 0.40 * smoothstep(0.22, 0.45, q.y / H + 0.5) * vec2(sin(g.x + 1.7 * sin(g.y * 0.8)) * sin(g.y * 1.13 + g.z), sin(g.y * 0.93 + 2.1 + 1.5 * sin(g.x)) * sin(g.x * 1.21 - g.z + 0.7));   // qué vista toca: cada zona de la copa cambia a la vecina en su momento; el tronco, entero
      vW = vec4(P, q.y + H * 0.5); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`;
  const toma = (n, tC, ppm, [w, h]) => `vec4 ${n}(float f, vec3 U, float lod) { vec4 c = texelFetch(tD, ivec2(0, int(f)), 0); vec2 p = U.xy, o = c.xy, b1 = floor(c.zw / 4096.0), b0 = c.zw - b1 * 4096.0; const vec2 K = vec2(${ppm.toFixed(3)}, -${ppm.toFixed(3)}), I = 1.0 / vec2(${w}.0, ${h}.0);
      p = o + p * K; vec2 d = step(b0, p) * step(p, b1); c = textureLod(${tC}, p * I, lod); return vec4(c.rgb, c.a * d.x * d.y); }`;
  const FS = com => `precision highp sampler2D; uniform sampler2D tD, tC, tCq; uniform float uGan, uLod, uCor, uAgu, uBase, uDet; uniform vec2 uTon; varying vec4 vW; varying vec3 vU0, vU1, vU2, vU3; varying vec2 vh; flat varying vec4 vK, vMez; flat varying vec2 vFil; ${com}
    #define VU(e) (e.y < 0.5 ? (e.x < 0.5 ? vU0 : vU1) : (e.x < 0.5 ? vU2 : vU3))
    ${toma('plViva', 'tC', PV, J.tam[0])}
    ${toma('plSeca', 'tCq', PQ, J.tam[2])}
    float plHs(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float plRn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(plHs(i), plHs(i + vec2(1.0, 0.0)), f.x), mix(plHs(i + vec2(0.0, 1.0)), plHs(i + 1.0), f.x), f.y); }
    void main() { float lod = max(0.0, vMez.z - uAgu), k = 1.0 + max(0.0, vMez.z + uBase) * uLod, qq = vK.w;
      // una sola vista por píxel; dos, solo donde se está cambiando a la vecina
      vec2 m = clamp(vh * 7.5 + 0.5, 0.0, 1.0), j = step(0.5, m), r = min(m, 1.0 - m); float t = max(r.x, r.y); vec4 c = plViva(vFil.x + j.x + 5.0 * j.y, VU(j), lod), u; int n = t > 0.04 ? 1 : 0;
      for (int i = 0; i < n; i++) { vec2 e = r.x > r.y ? vec2(1.0 - j.x, j.y) : vec2(j.x, 1.0 - j.y); u = plViva(vFil.x + e.x + 5.0 * e.y, VU(e), lod); float a = mix(c.a, u.a, t); c = vec4(mix(c.rgb * c.a, u.rgb * u.a, t) / max(a, 1e-4), a); }
      float sq = smoothstep(0.35, 1.0, qq), uq = mix(0.43, 0.24, smoothstep(0.72, 0.95, vW.w / vMez.w)), de = clamp(-vMez.z, 0.0, 1.4) * uDet, gr = 0.0; int nd = de > 0.05 ? 1 : 0;
      for (int i = 0; i < nd; i++) { vec2 p = VU(j).xy * 34.0; gr = de * smoothstep(0.22, 0.40, vW.w / vMez.w) * 1.5 * (plRn(p * 0.62) + 0.7 * plRn(vec2(p.x * 1.5 + p.y * 0.7, p.y * 1.1 - p.x * 0.5) + 31.7) - 0.85); }   // más cerca de lo cocido (< 60 m): grano de aguja, que no se vea borroso
      bool hoja = c.a * k + 0.30 * gr * step(0.04, c.a) >= uCor + 0.5 * sq + sq * sq * sq * sq * sq; int nq = !hoja && qq > 0.42 ? 1 : 0; for (int i = 0; i < nq; i++) c = plSeca(vFil.y + j.x + 5.0 * j.y, VU(j), max(0.0, lod - 0.7));
      if (!hoja && (nq == 0 || c.a * k < uq)) discard; int vivo = hoja || c.a * k >= uq ? 1 : 0; for (int i = 0; i < vivo; i++) { vec3 col = c.rgb * c.rgb * ${J.CM}, alb = vec3(0.016, 0.014, 0.013);
      if (hoja) { float L = dot(col, vec3(0.3, 0.6, 0.1)); col *= (1.0 + 0.55 * gr) * uTon.x + uTon.y * smoothstep(0.0, 0.03, L); float s =   /* la media de muchas agujas sale más clara que una aguja suelta: se iguala a los de cerca */ smoothstep(0.0, 0.5, qq); alb = mix(mix(vec3(0.060, 0.058, 0.025), col * 0.055 / max(L, 0.002), 0.5) * vK.rgb, vec3(0.10, 0.055, 0.025), s); vec3 y = col / max(col.g, 1e-5); float ma = max(smoothstep(0.55, 0.70, y.b), smoothstep(1.35, 1.65, y.r)); col = mix(col * vK.rgb, mix(vec3(0.10, 0.055, 0.025) * L * 14.0, col * 0.14, ma), mix(s, smoothstep(0.0, 0.6, qq), ma)); }
      gl_FragColor = vec4(mas(vW.xyz, col * uGan, alb, vW.w), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      } }`;
  function bosque(lista, U, o = {}) {
    const G = new THREE.Group(), aN = new Float32Array(NU * NV).map((_, i) => i), I = [], uPxM = { value: 1000 }, v2 = new THREE.Vector2(); for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = j * NU + i; I.push(a, a + NU, a + 1, a + 1, a + NU, a + NU + 1); }
    const E = []; for (const [n, L] of Object.entries(lista)) { const t = J.tipos.indexOf(n); if (t < 0) throw new Error('pinos_lejos: no hay ' + n); for (const e of L) E.push([e, t, J.alto[n], J.atlas[t]]); }
    const vs = VS, fs = FS(o.glsl || 'vec3 mas(vec3 w, vec3 c, vec3 alb, float alt) { return c; }'), mt = [0, 1].map(a => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uAgu: { value: 0.5 }, uBase: { value: 1.0 }, uDet: { value: 1.0 }, uTon: { value: new THREE.Vector2(0.75, 0.22) }, ...U, uPxM, tD: { value: tD }, tC: { value: tC[a] }, tCq: { value: tC[2] } }, vertexShader: vs, fragmentShader: fs }));
    // de cerca a lejos, en tandas de los dos atlas: así lo tapado no se pinta (coste). Vale para cualquier cámara en +Z; ordena(cam) lo afina si se va a otro lado (llamarlo antes de pintar)
    const TA = 5, piezas = []; for (let k = 0; k < TA; k++) for (const a of [0, 1]) { const g = new THREE.InstancedBufferGeometry(), N = E.length; g.setAttribute('aN', new THREE.BufferAttribute(aN, 1)); g.setIndex(I); for (const [n, d] of [['aP', 4], ['aK', 4], ['aT', 2]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(Math.ceil(N / TA + 1) * d), d));
      const M = new THREE.Mesh(g, mt[a]); M.frustumCulled = false; M.name = `pinos_lejos${k}${a}`; M.renderOrder = 1 + (k * 2 + a) * 0.01; M.onBeforeRender = (r, s, cam) => { const t = r.getRenderTarget(), h = t ? t.height : r.getDrawingBufferSize(v2).y; uPxM.value = cam.projectionMatrix.elements[5] * h / 2; mt[a].uniformsNeedUpdate = true; }; G.add(M); piezas.push(M); }
    const pon = () => { const nt = Math.ceil(E.length / TA); for (const [k, M] of piezas.entries()) { const L = E.slice(Math.floor(k / 2) * nt, (Math.floor(k / 2) + 1) * nt).filter(e => e[3] === k % 2), { aP, aK, aT } = M.geometry.attributes; L.forEach(([e, t, H], i) => { aP.setXYZW(i, e.x, e.y, e.z, e.s || 1); const c = e.tono || [1, 1, 1]; aK.setXYZW(i, c[0], c[1], c[2], e.q || 0); aT.setXY(i, t, H); }); aP.needsUpdate = aK.needsUpdate = aT.needsUpdate = true; M.geometry.instanceCount = L.length; M.visible = L.length > 0; } };
    const ord = f => { for (const e of E) e[4] = f(e[0]); E.sort((a, b) => a[4] - b[4] || a[0].x - b[0].x); pon(); }; ord(e => -e.z);
    G.userData = { tri: I.length / 3 * E.length, n: E.length, mt, ordena: cam => { const p = cam.position; ord(e => (e.x - p.x) ** 2 + (e.y - p.y) ** 2 + (e.z - p.z) ** 2); }, refresca: pon }; return G;
  }
  return { tipos: J.tipos, bosque };
}
