// LOS MATERIALES de las dos casas. No usan las luces de three: toda la luz va calculada por vértice y se suma en el sombreador, que por eso cuesta casi nada:
//   · luz: el cielo del anochecer, con sus rebotes y su lado más claro (edificio_hornear.mjs, con el mismo giro que luz.js)
//   · vid, vpe: los tres huecos que más alumbran a ese vértice y cuánto (con sus sombras y un rebote); lo que da cada hueco en ese instante sale de V.tLuz (edificio_ventanas.js)
//   · uFl: hasta cuatro fogonazos a la vez (las bombillas de las guirnaldas que revientan: S.estallidos)
import { capas, imagen } from './edificio_capas.js';
const VP = `
attribute vec2 capa; attribute vec3 color, mug, luz, vid, vpe; uniform sampler2D tLuz; uniform vec4 uFl[4]; uniform vec3 uGan; varying vec3 vC, vL, vW, vM; varying vec2 vU; flat varying vec2 vK;
#ifdef MUEVE
attribute vec4 mov; uniform float uFa;
// el aire, en vaivenes ENTEROS por vídeo (uFa = 2π t / T.end): el último fotograma enlaza con el primero.  1 lona · 2 faldón · 3 ropa · 4 hojas
vec3 aire(vec3 p) {
  float t = uFa, r = 0.62 + 0.38 * sin(t * 5.0 + p.x * 0.21) * sin(t * 2.0 + 1.3), f = mov.z, a = mov.w * mov.y;
  if (mov.x < 1.5) return vec3(0.0, a * r * sin(t * 12.0 + f), 0.0);
  if (mov.x < 2.5) return vec3(0.0, 0.0, a * (0.35 * r + r * sin(t * 24.0 + f) * 0.65));
  if (mov.x < 3.5) return vec3(a * 0.5 * r * sin(t * 11.0 + f + 0.6), 0.0, a * mov.y * r * (0.7 + sin(t * 15.0 + f) + 0.35 * sin(t * 33.0 + f * 2.0 + p.y * 3.0)));
  return mov.w * r * vec3(sin(t * 9.0 + f + p.y) + 0.4 * sin(t * 26.0 + f * 3.0), 0.5 * sin(t * 13.0 + f * 2.0), 0.8 * sin(t * 11.0 + f * 1.7 + p.x));
}
#endif
void main() {
  vec3 p = position; vC = color; vU = uv; vK = capa; vM = mug; vL = luz * luz * 1.2 * uGan.x; vec3 w = vpe * vpe * uGan.y;
  vW = w.x * texelFetch(tLuz, ivec2(int(vid.x + 0.5), 0), 0).rgb + w.y * texelFetch(tLuz, ivec2(int(vid.y + 0.5), 0), 0).rgb + w.z * texelFetch(tLuz, ivec2(int(vid.z + 0.5), 0), 0).rgb;
  if (uFl[0].w > 0.0) for (int i = 0; i < 4; i++) { vec3 d = uFl[i].xyz - p; float r2 = dot(d, d) + 0.06; vW += vec3(1.0, 0.94, 0.86) * uFl[i].w * uGan.z * (0.12 + 0.88 * max(0.0, dot(d, normal) / sqrt(r2))) / (r2 * (1.0 + 0.10 * r2)); }
#ifdef MUEVE
  p += aire(position);
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
export async function hazMateriales(THREE, base) {
  const u = n => new URL(n, base).href, C = await capas(), tCap = new THREE.DataArrayTexture(C.data, C.N, C.N, C.NC); tCap.format = THREE.RGBAFormat; tCap.type = THREE.UnsignedByteType; tCap.colorSpace = THREE.SRGBColorSpace; tCap.wrapS = tCap.wrapT = THREE.RepeatWrapping; tCap.minFilter = THREE.LinearMipmapLinearFilter; tCap.magFilter = THREE.LinearFilter; tCap.generateMipmaps = true; tCap.anisotropy = 4; tCap.needsUpdate = true;
  // la mugre: cuatro hojas (fachadas y medianeras de la placita). R chorretones · G revoco caído (se ve el ladrillo) · B tono
  let tMug; { let im = null; try { im = await imagen(u('edificio_sucio.webp')); } catch (e) { console.log('edificio: falta edificio_sucio.webp'); } const N = im ? im.width / 2 : 4, D = new Uint8Array(N * N * 16); for (let c = 0; c < 4; c++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (c * N * N + (N - 1 - y) * N + x) * 4; if (!im) { D[o + 2] = 128; continue; } const q = (((c >> 1) * N + y) * im.width + (c & 1) * N + x) * 4; D[o] = im.data[q]; D[o + 1] = im.data[q + 1]; D[o + 2] = im.data[q + 2]; D[o + 3] = 255; }
    tMug = new THREE.DataArrayTexture(D, N, N, 4); tMug.format = THREE.RGBAFormat; tMug.type = THREE.UnsignedByteType; tMug.minFilter = THREE.LinearMipmapLinearFilter; tMug.magFilter = THREE.LinearFilter; tMug.generateMipmaps = true; tMug.anisotropy = 2; tMug.needsUpdate = true; }
  // las hojas de las macetas: color | alfa en la misma imagen
  let tHoj; { const A = await imagen(u('edificio_hojas.webp')), N = A.height, D = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = ((N - 1 - y) * N + x) * 4, p = (y * A.width + x) * 4; D[o] = A.data[p]; D[o + 1] = A.data[p + 1]; D[o + 2] = A.data[p + 2]; D[o + 3] = A.data[p + N * 4]; } tHoj = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); tHoj.colorSpace = THREE.SRGBColorSpace; tHoj.generateMipmaps = true; tHoj.minFilter = THREE.LinearMipmapLinearFilter; tHoj.magFilter = THREE.LinearFilter; tHoj.anisotropy = 2; tHoj.needsUpdate = true; }
  const uFa = { value: 0 }, uFl = { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uGan = { value: new THREE.Vector3(1, 0.62, 1) };      // cielo · ventanas · fogonazos
  const mat = (tLuz, { mueve = false, hoja = false } = {}) => new THREE.ShaderMaterial({ side: hoja ? THREE.DoubleSide : THREE.FrontSide, defines: { ...(mueve || hoja ? { MUEVE: 1 } : {}), ...(hoja ? { HOJA: 1 } : {}) }, uniforms: { tCap: { value: tCap }, tMug: { value: tMug }, tHoj: { value: tHoj }, tLuz: { value: tLuz }, uFa, uFl, uGan }, vertexShader: VP,
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray tCap, tMug; uniform sampler2D tHoj; varying vec3 vC, vL, vW, vM; varying vec2 vU; flat varying vec2 vK;
void main() {
#ifdef HOJA
  vec4 q = texture2D(tHoj, vU); if (q.a < 0.42) discard; vec3 a = mix(vec3(dot(q.rgb, vec3(0.3, 0.6, 0.1))), q.rgb, 0.74) * vec3(0.98, 0.93, 0.95) * vC; vec3 c = a * (vL * 1.1 + vW * 1.3);
#else
  vec4 q = texture(tCap, vec3(vU, vK.x)); vec3 a = q.rgb; float su = vK.y, re = q.a * 2.0;
  if (su > 0.01) { vec4 g = texture(tMug, vM);
    if (g.g > 0.02) { float d = smoothstep(0.35, 0.55, g.g + (q.a - 0.5) * 0.4), bo = smoothstep(0.12, 0.40, g.g) * (1.0 - d); vec4 l = texture(tCap, vec3(vM.x * 2.6, vM.y * 4.43, 0.0)); a = mix(a, l.rgb * vec3(0.85, 0.9, 0.95), d); re = mix(re, l.a * 1.5, d) * (1.0 - 0.5 * smoothstep(0.25, 0.0, abs(g.g + (q.a - 0.5) * 0.4 - 0.36) * 4.0)); a = mix(mix(vC * a, vec3(0.30, 0.28, 0.25) * q.rgb, bo * 0.8), mix(a, vec3(0.33, 0.27, 0.21), 0.35), d); } else a *= vC;
    a *= mix(vec3(1.0), (0.55 + 0.9 * g.b) * mix(vec3(1.0), vec3(0.40, 0.365, 0.33), g.r), su); } else a *= vC;
  vec3 c = a * (vL * mix(1.0, re, 0.62) + vW * mix(1.0, re, 0.35));
#endif
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  return { mat, uFa, uFl, uGan, tCap, tMug, tHoj };
}
