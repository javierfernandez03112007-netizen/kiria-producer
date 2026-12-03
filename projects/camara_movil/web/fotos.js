// «Cámara del móvil»: LAS FOTOS DE VERDAD. Cada foto es lo que veía la cámara del móvil en un instante (la escena se vuelve a posar en ese
// instante y se renderiza desde la lente a una textura, una sola vez por página: queda en caché). Clases:
//   'corta'  → exposición corta: nítida pero oscura y con grano (el ruido de un sensor pequeño con poca luz)
//   'larga'  → exposición larga (≈ 1/4 s): clara pero movida (la media de 10 instantes seguidos: lo que se mueve sale corrido)
//   'final'  → la mezcla: clara, nítida y limpia (la que guarda el móvil)
// Las fotos se enseñan como tarjetas en el aire (fotos de verdad, con esquinas redondeadas y canto fino). fotosAt(S, t, cards) las coloca:
//   cards = [{ k (índice de foto), pos: Vector3, quat: Quaternion, h (alto en m), op, gain, grano, borde }]
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FOTOS = { W: 360, H: 480, N: 40 };   // resolución de cada foto (3:4 vertical) y cuántas tarjetas como mucho
// las fotos que se hacen: instante de la escena y clase. 0–23: la ráfaga que va haciendo «mientras apuntas»; 24: la larga de después; 25: la final
export function fotoT(k) { return k < 24 ? 2.0 + k * 0.16 : k === 24 ? 5.85 : 5.95; }   // (instantes de la escena: la persona que cruza va pasando por la foto)
export const fotoClase = k => (k < 24 ? 'corta' : k === 24 ? 'larga' : 'final');

let RTS = {}, QUAD = null, ACC = null, TMP = null, CARDS = [], GEO = null;
function quadPass(renderer, mat, target) { const old = renderer.getRenderTarget(); QUAD.material = mat; renderer.setRenderTarget(target); renderer.render(QUAD.scene, QUAD.cam); renderer.setRenderTarget(old); }

export function buildFotos(S) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); sc.add(m);
  QUAD = { cam, scene: sc, mesh: m, set material(x) { m.material = x; } };
  const opt = { type: THREE.HalfFloatType };
  ACC = new THREE.WebGLRenderTarget(FOTOS.W, FOTOS.H, opt); TMP = new THREE.WebGLRenderTarget(FOTOS.W, FOTOS.H, opt);
  S.fotoAdd = new THREE.ShaderMaterial({ uniforms: { src: { value: null }, w: { value: 1 } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D src; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(src, vUv).rgb * w, 1.0); }' });
  S.fotoCopy = new THREE.ShaderMaterial({ uniforms: { src: { value: null } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D src; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(src, vUv).rgb, 1.0); }' });
  // tarjeta: foto con esquinas redondeadas (alfa) y un canto oscuro detrás
  GEO = new THREE.PlaneGeometry(0.75, 1);
  const G = new THREE.Group(); S.scene.add(G); S.fotosG = G;
  for (let i = 0; i < FOTOS.N; i++) {
    const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, toneMapped: true,
      uniforms: { img: { value: null }, gain: { value: 1 }, grano: { value: 0 }, seed: { value: i * 7.13 }, op: { value: 1 }, borde: { value: 0 }, res: { value: new THREE.Vector2(FOTOS.W, FOTOS.H) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D img; uniform float gain, grano, seed, op, borde; uniform vec2 res; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
        void main(){ vec2 q = abs(vUv - 0.5) * vec2(0.75, 1.0); vec2 c = vec2(0.375, 0.5) - 0.03, e = q - c; float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.03;   // (distancia con signo de verdad: negativa hacia dentro)
          float a = 1.0 - smoothstep(-0.002, 0.002, d); if (a < 0.01) discard;
          vec3 col = texture2D(img, vUv).rgb * gain;
          float edge = smoothstep(-0.016, -0.011, d); col = mix(col, vec3(0.92, 0.91, 0.88) * 1.3, edge);   // borde blanco fino
          vec2 px = floor(vUv * res); float n = h(px) - 0.5, n2 = h(px + 17.3) - 0.5, n3 = h(px + 41.9) - 0.5;
          col += grano * (vec3(n) * 0.75 + vec3(n2, n3, -n2) * 0.25) * (0.35 + sqrt(max(col, 0.0)) * 0.65);   // grano de luminancia y color, más en las sombras
          float b = smoothstep(-0.034, -0.03, d) * borde; col = mix(col, vec3(1.0, 0.84, 0.29) * 1.15, b);   // marco amarillo grueso (la que se elige; el amarillo de la app)
          gl_FragColor = vec4(max(col, 0.0), a * op);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const card = new THREE.Mesh(GEO, mat); card.visible = false; card.renderOrder = 5; G.add(card); CARDS.push(card);
  }
}

// renderiza (una vez) la foto k: la escena posada en su instante, desde la lente del móvil
export function fotoTex(S, k, poseAt, tNow) {
  if (RTS[k]) return RTS[k].texture;
  const R = S.renderer, M = S.movil, rt = new THREE.WebGLRenderTarget(FOTOS.W, FOTOS.H, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter }); RTS[k] = rt;   // (de muy cerca se ven los píxeles)
  const old = R.getRenderTarget(); M.G.visible = false; if (S.fotosG) S.fotosG.visible = false; const fv = S.foto.G.visible; S.foto.G.visible = false;
  const cls = fotoClase(k), t0 = fotoT(k);
  if (cls === 'larga') {   // media de 10 instantes en 1/4 de segundo
    R.setRenderTarget(ACC); R.setClearColor(0x000000, 1); R.clear(); const ac = R.autoClear;
    const n = 10; for (let j = 0; j < n; j++) { R.autoClear = true; poseAt(t0 + 0.25 * j / (n - 1)); R.setRenderTarget(TMP); R.render(S.scene, M.cam); S.fotoAdd.uniforms.src.value = TMP.texture; S.fotoAdd.uniforms.w.value = 1 / n; R.autoClear = false; quadPass(R, S.fotoAdd, ACC); }
    R.autoClear = ac;   // (sin esto cada pasada borraba la anterior y la larga salía oscura)
    S.fotoCopy.uniforms.src.value = ACC.texture; quadPass(R, S.fotoCopy, rt);
  } else { poseAt(t0); R.setRenderTarget(rt); R.render(S.scene, M.cam); }
  R.setRenderTarget(old); M.G.visible = true; if (S.fotosG) S.fotosG.visible = true; S.foto.G.visible = fv; poseAt(tNow);
  return rt.texture;
}

// coloca las tarjetas
export function fotosAt(S, t, cards, poseAt) {
  for (let i = 0; i < CARDS.length; i++) {
    const c = cards && cards[i], m = CARDS[i];
    if (!c || (c.op ?? 1) <= 0.003) { m.visible = false; continue; }
    const u = m.material.uniforms; u.img.value = fotoTex(S, c.k, poseAt, t); u.gain.value = c.gain ?? 1; u.grano.value = c.grano ?? 0; u.op.value = c.op ?? 1; u.borde.value = c.borde ?? 0;
    m.visible = true; m.position.copy(c.pos); if (c.quat) m.quaternion.copy(c.quat); else m.quaternion.copy(S.cam.quaternion); m.scale.setScalar(c.h ?? 0.12);
  }
}
