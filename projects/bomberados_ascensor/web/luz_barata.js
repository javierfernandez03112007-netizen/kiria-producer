// LUZ BARATA para la caseta y el cuadro (la comparten caseta.js y cuadro.js; vale para cualquier material de three de la escena). El fotograma lo pinta la CPU: lo caro son las lecturas de textura por píxel.
//   sombraRapida(THREE, s)        en onBeforeCompile: mira primero las cuatro esquinas del filtro de sombra (4 lecturas); solo si no están de acuerdo (el borde) hace las 16 de siempre. La imagen es la misma
//   sombraRapidaGlobal(THREE)     lo mismo para TODOS los materiales de la página (cambia el trozo de shader de three; llamar antes de pintar el primer fotograma)
//   cieloBarato(THREE, B)         → { glsl, irr(n) }: la luz del cielo sobre una cara según a dónde mira (armónicos esféricos sacados del HDRI): `vec3 cieloSH(vec3 n)`, en vez de leer el mapa del entorno en cada píxel
//   pideSombra(THREE, s, expr)    no lee el mapa de sombras donde expr (GLSL, float) vale 0
const CORTE = 'uv -= f * texelSize;';
const rapida = ch => { const i = ch.indexOf(CORTE), j = i < 0 ? -1 : ch.indexOf('shadow = (', i); if (j < 0 || ch.includes('esq4')) return ch; return ch.slice(0, j) + `float esq4 = texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ) + texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ) + texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ) + texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z );
			if ( esq4 < 0.5 ) shadow = 0.0; else if ( esq4 < 3.5 ) ` + ch.slice(j); };
export const sombraRapida = (THREE, s) => { s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', rapida(THREE.ShaderChunk.shadowmap_pars_fragment)); };
export const sombraRapidaGlobal = THREE => { THREE.ShaderChunk.shadowmap_pars_fragment = rapida(THREE.ShaderChunk.shadowmap_pars_fragment); };
export const pideSombra = (THREE, s, expr) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('directLight.visible && receiveShadow', `directLight.visible && receiveShadow && ( ${expr} ) > 0.004`)); };

const HECHO = new WeakMap();
export function cieloBarato(THREE, B) {
  const hdr = B?.E?.hdr, im = hdr?.image; if (im && HECHO.has(hdr)) return HECHO.get(hdr);
  const C = Array.from({ length: 9 }, () => [0, 0, 0]), Y = (x, y, z) => [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)], A = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25];
  if (im?.data) { const { width: W, height: H, data: D } = im, rot = B.scene?.environmentRotation?.y ?? 0, cr = Math.cos(rot), sr = Math.sin(rot), P = 4, dO = (2 * Math.PI / W) * (Math.PI / H) * P * P;
    for (let y = P >> 1; y < H; y += P) { const th = (0.5 - (y + 0.5) / H) * Math.PI, ct = Math.cos(th), st = Math.sin(th); for (let x = P >> 1; x < W; x += P) { const f = ((x + 0.5) / W - 0.5) * 2 * Math.PI, X = ct * Math.cos(f), Z = ct * Math.sin(f), b = Y(X * cr + Z * sr, st, -X * sr + Z * cr), i = (y * W + x) * 4, w = dO * ct; for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) C[k][c] += D[i + c] * b[k] * w * A[k]; } }
  } else C[0] = [1.6, 1.7, 1.9];
  const I = B.scene?.environmentIntensity ?? 1, v = k => `vec3(${C[k].map(q => q.toFixed(5)).join(',')})`, irr = n => { const b = Y(...n); return [0, 1, 2].map(c => Math.max(0, C.reduce((s, q, k) => s + q[c] * b[k], 0) * I)); };
  const R = { irr, glsl: `vec3 cieloSH(vec3 n){ return max(vec3(0.), ${v(0)} * .282095 + .488603 * (${v(1)} * n.y + ${v(2)} * n.z + ${v(3)} * n.x) + 1.092548 * (${v(4)} * n.x * n.y + ${v(5)} * n.y * n.z + ${v(7)} * n.x * n.z) + ${v(6)} * .315392 * (3. * n.z * n.z - 1.) + ${v(8)} * .546274 * (n.x * n.x - n.y * n.y)) * ${I.toFixed(4)}; }\n` };
  if (hdr) HECHO.set(hdr, R); return R;
}
// en un material Standard: la luz difusa del cielo, de los armónicos; los reflejos siguen saliendo del entorno
export const cieloEnStandard = (THREE, s, cielo) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + cielo.glsl).replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal )', 'iblIrradiance += PI * cieloSH( inverseTransformDirection( geometryNormal, viewMatrix ) )')); };
// pinta un ShaderMaterial en una textura, sin tocar el estado del renderer
export function hornea(THREE, renderer, w, h, L, o = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: o.tipo ?? THREE.UnsignedByteType, format: o.formato ?? THREE.RGBAFormat, generateMipmaps: !!o.mips, minFilter: o.mips ? THREE.LinearMipmapLinearFilter : o.filtro ?? THREE.LinearFilter, magFilter: o.filtro ?? THREE.LinearFilter, depthBuffer: !!o.prof, wrapS: o.repite ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: o.repite ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: o.an ?? 1 });
  const sc = new THREE.Scene(), cam = new THREE.Camera(); for (const m of L) { m.frustumCulled = false; sc.add(m); }
  const a0 = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), so = renderer.shadowMap.autoUpdate, rt0 = renderer.getRenderTarget(); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rt); renderer.setClearColor(new THREE.Color(...(o.fondo ?? [0, 0, 0])), 1); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(rt0); renderer.setClearColor(cc, ca); renderer.autoClear = a0; renderer.shadowMap.autoUpdate = so; for (const m of L) sc.remove(m); return rt;
}
export const cuad = (THREE, uniforms, frag) => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u;\n' + frag }));
