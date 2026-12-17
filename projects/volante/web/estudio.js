// «El motor de 13 kilos»: EL ESTUDIO NEGRO de anuncio de producto.
// Fondo negro; suelo de espejo oscuro (Reflector a un tercio de resolución, reflejo suave que se emborrona y se apaga al alejarse de la
// pieza, más fuerte de canto como un suelo pulido de verdad); un charco de luz muy tenue y una sombra blanda bajo lo que flota.
// La luz de los reflejos (scene.environment) es un PMREM de una sala negra con tiras de luz largas: una cenital larga detrás, una
// vertical a la izquierda, una de contra a la derecha y una caja suave arriba; debajo, la foto HDRI de un estudio pequeño muy oscurecida
// para que los negros del metal tengan algo de estructura (no negro plano de ordenador). Una caja grande detrás da el degradado de las
// caras planas (sin ella el plato de acero se ve negro como un disco de vinilo).
//
//   const E = await buildEstudio(S)
//   E.set({ centro: Vector3 (lo que flota), altura (m sobre el suelo), charco 0–1, sombra 0–1, reflejo 0–1, giroLuz (rad: gira las tiras
//           alrededor del eje vertical, como mover las luces en cada plano), luz (intensidad del entorno) })
//   E.ocultarEnReflejo(obj)   → ese objeto no sale en el espejo (rótulos, letras del suelo)
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const HDRI = new URL('../../../bomberados/plantillas/realismo/cache/ph/hdri/', import.meta.url).href;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// tira de luz difusa: borde suave a lo ancho, se apaga en las puntas
// caja grande: degradado vertical (luminosa arriba, se apaga hacia abajo) con bordes suaves: da el degradado de las caras de metal
function texCaja(w = 128, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs(x / (w - 1) * 2 - 1), v = 1 - y / (h - 1);
    const a = (1 - sm(0.55, 1.0, u)) * sm(0.0, 0.35, v) * (1 - sm(0.92, 1.0, v)) * (0.04 + 0.96 * Math.pow(v, 3.0));
    const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * a); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}
function texTira(w = 64, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1);
    const a = (1 - sm(0.62, 1.0, u)) * (1 - sm(0.82, 1.0, v)) * (0.93 + 0.07 * Math.cos(v * 3.0));
    const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * a); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}

const SUELO = {
  name: 'SueloEspejo',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    px: { value: new THREE.Vector2(1 / 360, 1 / 640) }, borroso: { value: 2.2 }, fuerza: { value: 0.55 },
    centro: { value: new THREE.Vector3() }, charco: { value: 0.012 }, charcoR: { value: 0.75 },
    sombra: { value: 0.0 }, sombraR: { value: 0.22 }, lejos: { value: new THREE.Vector2(1.2, 4.5) },
    base: { value: new THREE.Color(0.0016, 0.0016, 0.0018) },
    bA: { value: new THREE.Color(0, 0, 0) }, bB: { value: new THREE.Color(0, 0, 0) }, bK: { value: 0 }, bGiro: { value: 0 },
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vW;
    uniform vec2 px; uniform float borroso, fuerza, charco, charcoR, sombra, sombraR; uniform vec3 centro; uniform vec2 lejos; uniform vec3 base;
    uniform vec3 bA, bB; uniform float bK, bGiro;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 uv = vUv.xy / vUv.w;
      float d = length(vW.xz - centro.xz);
      // reflejo suave: 12 muestras en espiral; más borroso cuanto más lejos de la pieza (suelo pulido, no espejo perfecto)
      float b = borroso * (1.0 + d * 2.0);
      vec3 r = vec3(0.0);
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.39996 + 0.5, rr = sqrt((float(i) + 0.5) / 12.0);
        r += texture2D(tDiffuse, uv + vec2(cos(a), sin(a)) * rr * b * px).rgb;
      }
      r /= 12.0;
      vec3 Vd = normalize(cameraPosition - vW);
      float fr = 0.22 + 0.78 * pow(1.0 - clamp(Vd.y, 0.0, 1.0), 4.0);
      float lej = 1.0 - smoothstep(lejos.x, lejos.y, d);
      vec3 c = base + vec3(0.62, 0.82, 1.0) * charco * exp(-d * d / (charcoR * charcoR));     // (2b) el charco, azulado
      c *= 1.0 - sombra * exp(-d * d / (sombraR * sombraR));
      c += r * fuerza * fr * lej * (1.0 - 0.6 * sombra * exp(-d * d / (sombraR * sombraR * 0.5)));
      // (2b) bruma del color del fondo a lo lejos: el suelo se funde con el halo del horizonte
      vec3 dl = vW - cameraPosition; float dc = length(dl.xz);
      float az = atan(dl.x, dl.z) + bGiro;
      c += mix(bA, bB, 0.5 + 0.5 * sin(az)) * bK * 0.92 * smoothstep(1.5, 30.0, dc);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export async function buildEstudio(S, o = {}) {
  const { scene, renderer } = S;
  const PR = window.PR || 1;
  scene.background = new THREE.Color(0x000000);

  // ---- luz de los reflejos: sala negra con tiras (PMREM)
  const env = new THREE.Scene();
  try {
    const hdr = await new RGBELoader().setDataType(THREE.HalfFloatType).loadAsync(HDRI + 'studio_small_09_2k.hdr');
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    env.background = hdr; env.backgroundIntensity = o.fondoHdri ?? 0.022;
  } catch (e) { console.error('ERROR hdri', e); env.background = new THREE.Color(0x000000); }
  const tt = texTira();
  const TIRAS = [   // [posición, ancho, alto, intensidad, giro]  (direcciones vistas desde la pieza; el entorno se gira por plano)
    [[0.0, 1.7, -5.6], 6.4, 4.6, 2.5, 0, 'caja'],         // caja grande detrás y algo alta: el degradado de las caras planas de metal
    [[0.0, 4.6, -1.6], 7.0, 0.42, 6.0, 0],                // tira cenital larga (a lo ancho), algo detrás: la raya de luz de arriba
    [[-4.2, 1.1, 1.7], 0.42, 4.6, 4.4, 0],                // tira vertical a la izquierda, delante: cantos y cilindros
    [[3.9, 0.7, -2.6], 0.36, 4.0, 5.2, 0],                // tira de contra a la derecha, detrás: silueta
    [[0.0, -1.2, 5.5], 5.0, 1.2, 0.10, 0],                // rebote muy tenue delante y abajo (que las caras de abajo no sean negro puro)
    [[0.0, 0.55, -6.0], 7.0, 0.5, 2.6, 0],                // tira baja y ancha, casi en el horizonte: las caras planas vistas a ras
                                                          // (imanes en el macro, el suelo del túnel) brillan a lo lejos y se apagan cerca
  ];
  // (versión 2b, «más vistoso») las tiras con color, con la misma luminancia: la vertical de la izquierda azul eléctrico, la de contra de la
  // derecha ámbar, el rebote de abajo violeta y la baja del horizonte azulada; la caja y la cenital, blancas (un poco frías)
  const COL = o.colores ?? [[0.92, 0.96, 1.0], [1, 1, 1], [0.40, 0.72, 1.0, 1.45], [1.0, 0.58, 0.30, 1.5], [0.62, 0.45, 1.0, 1.8], [0.55, 0.80, 1.0, 1.25]];
  const tirasEnv = [];
  const tc = texCaja();
  TIRAS.forEach(([p, w, h, I, gz, tipo], i) => {
    const c = COL[i] || [1, 1, 1], k = I * (c[3] ?? 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tipo === 'caja' ? tc : tt, color: new THREE.Color(c[0] * k, c[1] * k, c[2] * k), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, 0, 0); if (gz) m.rotateZ(gz); env.add(m); tirasEnv.push(m);
  });
  const pm = new THREE.PMREMGenerator(renderer);
  const envRT = pm.fromScene(env, 0, 0.1, 100); pm.dispose();
  scene.environment = envRT.texture; scene.environmentIntensity = o.entorno ?? 1.0;

  // (las tiras NO están en la escena: el suelo de espejo solo refleja la pieza, el polvo y las letras; fondo negro limpio)
  const tirasEsc = new THREE.Group();

  // ---- (versión 2b, «más vistoso») el fondo ya no es negro plano: una cúpula lejana con un halo de color justo encima del horizonte
  // (azul eléctrico que vira a violeta según hacia dónde mire la cámara: al girar alrededor del coche el fondo cambia de color despacio).
  // Lo más claro está en el horizonte y se apaga hacia arriba; el suelo (muy grande: su borde cae en el horizonte) se va tiñendo del mismo
  // color a lo lejos, así no queda una franja negra entre el suelo y el fondo. Va en el mundo (no pegada a la pantalla).
  const UD = { cA: { value: new THREE.Color(0.010, 0.040, 0.080) }, cB: { value: new THREE.Color(0.040, 0.014, 0.070) }, k: { value: o.fondo ?? 1 }, giro: { value: 0 } };
  const domo = new THREE.Mesh(new THREE.SphereGeometry(26, 64, 32), new THREE.ShaderMaterial({
    uniforms: UD, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',   // dirección vista desde la cámara: el halo siempre en SU horizonte
    fragmentShader: `uniform vec3 cA, cB; uniform float k, giro; varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        float e = d.y, a = atan(d.x, d.z) + giro;
        // lo más claro, en el horizonte; por debajo, igual de claro: en los planos altos el suelo acaba (plano lejano, 60 m) un poco antes
        // del horizonte y con la franja apagada quedaba una raya oscura entre el suelo teñido y el halo
        float banda = exp(-pow(max(e, 0.0) / 0.26, 2.0));
        gl_FragColor = vec4(mix(cA, cB, 0.5 + 0.5 * sin(a)) * banda * k, 1.0);
      }`,
  }));
  domo.renderOrder = -10; domo.frustumCulled = false; domo.name = 'domo'; scene.add(domo);

  // ---- suelo de espejo oscuro
  const W = 1080, H = 1920, f = 3;
  const tw = Math.round(W * PR / f), th = Math.round(H * PR / f);
  const suelo = new Reflector(new THREE.PlaneGeometry(240, 240), { textureWidth: tw, textureHeight: th, clipBias: 0.002, multisample: 0, shader: SUELO });
  suelo.rotateX(-Math.PI / 2); suelo.position.y = 0; suelo.renderOrder = -5; scene.add(suelo);
  const Uf = suelo.material.uniforms; Uf.px.value.set(1 / tw, 1 / th);
  Uf.bA.value = UD.cA.value; Uf.bB.value = UD.cB.value;
  // el reflejo se pinta una vez por fotograma (no en cada subfotograma del desenfoque) y sin los objetos marcados
  const ocultos = new Set();
  const antes = suelo.onBeforeRender;
  suelo.onBeforeRender = function (...a) {
    if (S.mbSub) return;
    const vis = []; for (const ob of ocultos) { vis.push(ob.visible); ob.visible = false; }
    antes.apply(this, a);
    let i = 0; for (const ob of ocultos) ob.visible = vis[i++];
  };

  const E = {
    suelo, tirasEsc, envRT,
    ocultarEnReflejo(ob) { ocultos.add(ob); },
    set(e = {}) {
      if (e.centro) Uf.centro.value.copy(e.centro);
      const alt = e.altura ?? 0.3;
      Uf.charco.value = 0.012 * (e.charco ?? 1);
      Uf.charcoR.value = 0.55 + alt * 0.8;
      Uf.sombra.value = (e.sombra ?? 0.55) * Math.exp(-alt * 1.2);
      Uf.sombraR.value = 0.13 + alt * 0.28;
      Uf.fuerza.value = 0.72 * (e.reflejo ?? 1);                    // (2b) el reflejo del suelo, un poco más fuerte
      scene.environmentRotation.set(0, e.giroLuz ?? 0, 0);
      UD.k.value = e.fondo ?? 1; UD.giro.value = e.giroLuz ?? 0; Uf.bK.value = UD.k.value; Uf.bGiro.value = UD.giro.value;
      scene.environmentIntensity = e.luz ?? 1.0;
    },
  };
  E.set({});
  return E;
}
