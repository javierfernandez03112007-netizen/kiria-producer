// PINOS DE VERDAD, LIGEROS: el pino escaneado de Poly Haven (pine_tree_01, CC0) con cada ramilla en dos fichas cruzadas y la luz —sol, cielo y rebotes— trazada
// por Cycles en cada vértice (pinos_hornear.py). Aquí solo se multiplica color × luz y se suman el fuego, lo quemado y la bruma. Sin mapa de sombras.
//   const PN = await cargaPinos(THREE, ['c000', …])   →  { tipos: { c000: { fichas, madera, alto } }, atlas }
//   const B = PN.bosque({ tipo: [{ x, y, z, s, tono, q }, …] }, U)   →  Group con dos InstancedMesh por tipo (fichas y madera). q 0–1: quemado
const URLB = new URL('./pinos/', import.meta.url).href;
const lee = async n => { const b = await (await fetch(URLB + `pino_${n}.bin`)).arrayBuffer(), h = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))); let o = 4 + h;
  const f = (T, k) => { const a = new T(b.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; o += (4 - o % 4) % 4; return a; };
  return { H, p: f(Float32Array, H.fichas * 3), uv: f(Float32Array, H.fichas * 2), l: f(Uint8Array, H.fichas * 4), i: f(Uint32Array, H.idx), wp: f(Float32Array, H.mad * 3), wuv: f(Float32Array, H.mad * 2), wl: f(Uint8Array, H.mad * 4), wi: f(Uint32Array, H.midx) }; };
export const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export async function cargaPinos(THREE, tipos) {
  const atlas = await new THREE.TextureLoader().loadAsync(URLB + 'pino_ramillas.webp'); atlas.colorSpace = THREE.SRGBColorSpace; atlas.flipY = false; atlas.anisotropy = 1; atlas.premultiplyAlpha = false;
  const T = {}; await Promise.all(tipos.map(async n => { const d = await lee(n), g = (p, uv, l, i) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('luz', new THREE.BufferAttribute(l, 4, true)); G.setIndex(new THREE.BufferAttribute(i, 1)); return G; };
    let alto = 0; for (let i = 1; i < d.p.length; i += 3) alto = Math.max(alto, d.p[i]); T[n] = { fichas: g(d.p, d.uv, d.l, d.i), madera: g(d.wp, d.wuv, d.wl, d.wi), alto }; }));
  const VS = cuerpo => `attribute vec4 luz; attribute vec3 aTono; attribute float aQ; varying vec2 vUv; varying vec3 vL, vW, vTono; varying float vQ, vAlt, vTipo;
    void main() { vUv = uv; vL = luz.rgb * luz.rgb * 4.0; vTipo = luz.a * 255.0; vTono = aTono; vQ = aQ; vAlt = position.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); ${cuerpo} vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  function bosque(lista, U, o = {}) {
    const G = new THREE.Group(), com = o.glsl || 'vec3 mas(vec3 w, vec3 c, vec3 alb, float alt) { return c; }';
    const mF = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, tA: { value: atlas } }, vertexShader: VS(''), fragmentShader: `uniform sampler2D tA; uniform float uGan, uLod, uCor; varying vec2 vUv; varying vec3 vL, vW, vTono; varying float vQ, vAlt, vTipo; ${com}
      void main() { float sq = smoothstep(0.35, 1.0, vQ); vec4 a = texture2D(tA, vUv); vec2 dx = dFdx(vUv) * 1024.0, dy = dFdy(vUv) * 1024.0; float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); if (a.a * (1.0 + lod * uLod) < uCor + 0.5 * sq + sq * sq * sq * sq * sq) discard;
        vec3 alb = a.rgb * vTono; alb = mix(alb, vec3(0.10, 0.055, 0.025), smoothstep(0.0, 0.5, vQ)); gl_FragColor = vec4(mas(vW, alb * vL * uGan, alb, vAlt), 1.0); ${FIN} }` });
    const mM = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: VS(''), fragmentShader: `uniform float uGan; varying vec2 vUv; varying vec3 vL, vW, vTono; varying float vQ, vAlt, vTipo; ${com}
      float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      void main() { float n = ns(vUv * vec2(26.0, 9.0)) * 0.6 + ns(vUv * vec2(70.0, 22.0)) * 0.4; vec3 bajo = vec3(0.115, 0.083, 0.062), alto = vec3(0.30, 0.150, 0.075), alb = mix(bajo, alto, smoothstep(4.0, 9.0, vAlt) * step(0.5, vTipo) * 0.8) * (0.55 + 0.9 * n);
        alb = mix(alb, vec3(0.016, 0.014, 0.013) * (0.6 + 0.9 * n), smoothstep(0.0, 0.6, vQ)); gl_FragColor = vec4(mas(vW, alb * vL * uGan * 0.55, alb, vAlt), 1.0); ${FIN} }` });
    const m4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), K = new THREE.Vector3(); let tri = 0;
    for (const [n, L] of Object.entries(lista)) if (L.length) {
      const tono = new Float32Array(L.length * 3), q = new Float32Array(L.length); L.forEach((e, i) => { tono.set(e.tono || [1, 1, 1], i * 3); q[i] = e.q || 0; });
      for (const [geo, mat, k] of [[T[n].fichas, mF, 'fichas'], [T[n].madera, mM, 'madera']]) { const g = geo.clone(); g.setAttribute('aTono', new THREE.InstancedBufferAttribute(tono, 3)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(q, 1));
        const I = new THREE.InstancedMesh(g, mat, L.length); L.forEach((e, i) => I.setMatrixAt(i, m4.compose(V.set(e.x, e.y, e.z), Q, K.setScalar(e.s || 1)))); I.frustumCulled = false; I.name = k + n; I.renderOrder = k === 'fichas' ? 0 : 1; G.add(I); tri += geo.index.count / 3 * L.length; } }
    G.userData.tri = tri; return G;
  }
  return { tipos: T, atlas, bosque };
}
