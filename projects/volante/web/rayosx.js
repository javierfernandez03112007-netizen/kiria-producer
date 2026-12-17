// «El motor de 13 kilos»: RAYOS X Y LÍNEAS DE LUZ (lo comparten lata.js —el motor normal— y coche.js —el AMG de cristal—).
//
//   const L = lineasLuz({ px, profundidad, orden })   trazos de luz en 3D, de grosor fijo en píxeles, que SE DIBUJAN SOLOS: cada punto
//     del trazo tiene su instante de aparición; al llegar el reloj a ese instante se enciende con una punta caliente y luego queda a su
//     nivel de reposo. Aditivos y en HDR (florecen con el bloom del director). Se cuelgan donde se quiera (L.m es la malla).
//       L.trazo(puntos, { t0, t1, ts, k, col, ancho })    puntos = [Vector3] en coordenadas del padre; se dibuja de t0 a t1 (en el reloj
//                                                       de las líneas: el que se quiera, p. ej. segundos) o con ts = un instante por
//                                                       punto; k = brillo; col = [r,g,b]; ancho = multiplicador del grosor
//       L.fin()                                          crea la geometría (una vez, después de todos los trazos)
//       L.set({ reloj, int, punta, reposo, apaga })      reloj = instante; int = brillo general; punta = brillo de la punta (≈ 6);
//                                                       reposo = nivel tras pasar la punta (0–1); apaga = multiplicador final
//   cristalMat({ color, cara, borde, rim, refl })      cristal de rayos X para el estudio negro: deja ver lo de dentro (casi no oscurece),
//     refleja las tiras de luz del estudio (scene.environment) y se lee por sus BORDES BRILLANTES (Fresnel): como una radiografía de
//     cristal. Mezcla premultiplicada (lo de detrás pierde «alfa», los reflejos se suman). m.userData.u = { op, cara, borde, rim }.
//   entornoProducto(renderer) → textura PMREM: luz de foto de producto para cilindros y carrocerías (ver abajo); conEntorno(obj, tex)
//     se la pone a todos los materiales de obj y devuelve gira(giro, incl).
//   corteMat(mat, U, lado)   añade a un material el corte del ESCÁNER: un plano que barre la pieza; a un lado del plano el material se ve,
//     al otro no, y en la banda de transición se trama por subfotograma (con el desenfoque de movimiento acumulado queda un degradado
//     limpio, como el «fundido tramado» de puerta.js). U = uniformes compartidos { uPlano: Vector4 (normal xyz, d) en el MUNDO,
//     uBanda: m, uSemilla }; lado = +1 (se ve donde n·p + d > 0) o −1 (al revés; la trama es la complementaria: en cada píxel de la banda
//     se ve uno de los dos, nunca los dos ni ninguno).
import * as THREE from 'three';

// ------------------------------------------------------------------ LÍNEAS DE LUZ
const VS_L = /* glsl */`
  attribute vec3 aA; attribute vec3 aB; attribute vec2 aT; attribute vec4 aK; attribute vec3 aCol;
  uniform vec2 res; uniform float px;
  varying vec3 vCol; varying vec2 vQ; varying float vL; varying float vW; varying float vT; varying float vK;
  vec4 recorta(vec4 p, vec4 q) { if (p.w >= 0.003) return p; return mix(p, q, (0.003 - p.w) / (q.w - p.w)); }
  void main() {
    vec4 pa = projectionMatrix * modelViewMatrix * vec4(aA, 1.0);
    vec4 pb = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
    vCol = aCol; vQ = vec2(0.0); vL = 1.0; vW = 1.0; vK = aK.x;
    if (pa.w < 0.003 && pb.w < 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec4 qa = recorta(pa, pb), qb = recorta(pb, pa);
    vec2 h = res * 0.5, sa = qa.xy / qa.w * h, sb = qb.xy / qb.w * h;
    float w = px * aK.y;
    float x = position.x;
    vec2 d = sb - sa; float L = length(d);
    vec2 dir = L > 1e-4 ? d / L : vec2(1.0, 0.0), nr = vec2(-dir.y, dir.x);
    vec2 s = mix(sa - dir * w, sb + dir * w, x) + nr * w * position.y;
    vec4 p = mix(qa, qb, x);
    gl_Position = vec4(s / h * p.w, p.z, p.w);
    vQ = vec2(mix(-w, L + w, x), position.y); vL = L; vW = w;
    vT = mix(aT.x, aT.y, clamp(vQ.x / max(L, 1e-3), 0.0, 1.0));
  }`;
const FS_L = /* glsl */`
  uniform float reloj, intens, punta, reposo, apaga, anchoPunta, decae;
  varying vec3 vCol; varying vec2 vQ; varying float vL; varying float vW; varying float vT; varying float vK;
  void main() {
    float dt = reloj - vT;
    if (dt < 0.0) discard;
    // perfil a lo ancho: un núcleo nítido y un halo corto (el florecido del director hace el resto)
    float q = vQ.y;
    float a = (1.0 - smoothstep(0.30, 0.75, abs(q))) * 0.85 + exp(-3.0 * q * q) * 0.35;
    if (vQ.x < 0.0) { float k = vQ.x / vW; a *= exp(-3.0 * k * k); }
    if (vQ.x > vL) { float k = (vQ.x - vL) / vW; a *= exp(-3.0 * k * k); }
    // recién dibujado: brilla más y se calma; la punta (lo que se está dibujando ahora) muy caliente
    float pt = exp(-(dt * dt) / (anchoPunta * anchoPunta));
    float c = reposo + (1.0 - reposo) * exp(-dt / decae) + punta * pt;
    vec3 col = mix(vCol, vec3(1.0, 0.97, 0.93), clamp(pt, 0.0, 1.0));
    gl_FragColor = vec4(col * a * c * intens * apaga * vK, 1.0);
  }`;

export function lineasLuz(o = {}) {
  const PR = window.PR || 1;
  const seg = [];                                     // [ax, ay, az, bx, by, bz, ta, tb, k, ancho, r, g, b]
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      res: { value: new THREE.Vector2(1080 * PR, 1920 * PR) }, px: { value: (o.px ?? 1.1) * PR },
      reloj: { value: 0 }, intens: { value: 1 }, punta: { value: 6 }, reposo: { value: 0.45 }, apaga: { value: 1 },
      anchoPunta: { value: o.anchoPunta ?? 0.05 }, decae: { value: o.decae ?? 0.35 },
    },
    vertexShader: VS_L, fragmentShader: FS_L, transparent: true, depthWrite: false, depthTest: o.profundidad ?? true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, toneMapped: false,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = o.orden ?? 14; m.name = o.nombre || 'lineasLuz';
  const L = {
    m, mat, seg,
    // un trazo: polilínea que se dibuja de t0 a t1 (proporcional a su largo)
    trazo(P, e = {}) {
      if (P.length < 2) return;
      const t0 = e.t0 ?? 0, t1 = e.t1 ?? t0 + 0.5, k = e.k ?? 1, an = e.ancho ?? 1, col = e.col || o.col || [1.0, 0.96, 0.90];
      const Ls = [0]; for (let i = 1; i < P.length; i++) Ls.push(Ls[i - 1] + P[i].distanceTo(P[i - 1]));
      const tot = Ls[Ls.length - 1] || 1;
      // e.ts: un instante por punto (p. ej. una ola que sale de un sitio: cada tramo se enciende de su punta más temprana a la otra)
      const T = e.ts || Ls.map(l => t0 + (t1 - t0) * l / tot);
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i];
        seg.push([a.x, a.y, a.z, b.x, b.y, b.z, T[i - 1], T[i], k, an, ...col]);
      }
    },
    fin() {
      const n = seg.length;
      const A = new Float32Array(n * 3), B = new Float32Array(n * 3), T = new Float32Array(n * 2), K = new Float32Array(n * 4), C = new Float32Array(n * 3);
      seg.forEach((s, i) => { A.set(s.slice(0, 3), i * 3); B.set(s.slice(3, 6), i * 3); T.set(s.slice(6, 8), i * 2); K.set([s[8], s[9], 0, 0], i * 4); C.set(s.slice(10, 13), i * 3); });
      g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 3));
      g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 2)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(K, 4));
      g.setAttribute('aCol', new THREE.InstancedBufferAttribute(C, 3));
      g.instanceCount = n;
      return L;
    },
    set(e = {}) {
      const u = mat.uniforms;
      if (e.reloj !== undefined) u.reloj.value = e.reloj;
      u.intens.value = e.int ?? u.intens.value; u.punta.value = e.punta ?? u.punta.value; u.reposo.value = e.reposo ?? u.reposo.value;
      u.apaga.value = e.apaga ?? 1;
      m.visible = (e.apaga ?? 1) * u.intens.value > 1e-4;
    },
  };
  return L;
}

// ------------------------------------------------------------------ CRISTAL DE RAYOS X (estudio negro)
// La cara de frente casi no oscurece (se ve lo de dentro); el borde (Fresnel) sí, y brilla. Los reflejos del entorno se SUMAN (no se
// apagan con el alfa, como en un cristal de verdad).
export function cristalMat(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: o.color ?? 0x0c0d0f, metalness: 0, roughness: o.rugosidad ?? 0.05, envMapIntensity: o.refl ?? 1.6,
    clearcoat: 0, transparent: true, depthWrite: false, side: o.lado ?? THREE.DoubleSide,
  });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation;
  m.premultipliedAlpha = false;
  const u = m.userData.u = {
    op: { value: 1 }, cara: { value: o.cara ?? 0.05 }, borde: { value: o.borde ?? 0.55 }, rim: { value: o.rim ?? 0.9 },
    rimCol: { value: new THREE.Color(...(o.rimCol || [0.85, 0.9, 1.0])) }, potRim: { value: o.potRim ?? 3.2 },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uOp: u.op, uCara: u.cara, uBorde: u.borde, uRim: u.rim, uRimCol: u.rimCol, uPotRim: u.potRim });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uOp, uCara, uBorde, uRim, uPotRim; uniform vec3 uRimCol;')
      .replace('#include <opaque_fragment>', `
        float frC = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        float aC = mix(uCara, uBorde, pow(frC, 2.2)) * uOp;
        vec3 rimC = uRimCol * uRim * pow(frC, uPotRim);
        gl_FragColor = vec4((outgoingLight + rimC) * uOp, aC);`);
  };
  m.customProgramCacheKey = () => 'cristalRX1';
  return m;
}

// ------------------------------------------------------------------ LUZ DE PRODUCTO (entorno propio de la lata y del coche)
// El estudio de estudio.js está pensado para el disco (caras planas): sus tiras no bajan del horizonte, y un cilindro de pie visto desde
// arriba refleja lo que tiene DEBAJO del horizonte → la lata salía negra. Este entorno es el mismo estudio negro con la luz de una foto
// de producto de cilindros y carrocerías: dos tiras altas a los lados (de −40° a +40° de altura: los cilindros de metal y el cristal se
// leen por dos rayas verticales), dos contras detrás (siluetas), una caja cenital algo detrás (las caras de arriba vistas desde arriba,
// a unos 75°) y una caja baja detrás (las caras de arriba vistas de lado). Se asigna como envMap a los materiales de cada pieza; se gira
// con material.envMapRotation (giroLuz).
const ENV = new WeakMap();
function texSuave(w = 64, h = 256, puntas = 0.80) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1);
    const a = (1 - sm(0.55, 1.0, u)) * (1 - sm(puntas, 1.0, v));
    const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * a); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}
export function entornoProducto(renderer) {
  if (ENV.has(renderer)) return ENV.get(renderer);
  const env = new THREE.Scene(); env.background = new THREE.Color(0.0025, 0.0025, 0.003);
  const tira = texSuave(64, 256, 0.80), caja = texSuave(128, 128, 0.55);
  const L = [   // [posición, ancho, alto, intensidad, textura]
    [[-4.2, 0.2, 2.0], 0.70, 8.0, 4.0, tira],     // tira alta a la izquierda, algo delante (la luz principal de los cilindros)
    [[4.3, 0.4, 0.9], 0.50, 8.0, 2.2, tira],      // tira alta a la derecha (relleno)
    [[-3.0, 0.6, -4.0], 0.45, 6.0, 2.6, tira],    // contras detrás, a los dos lados (siluetas)
    [[3.4, 0.6, -3.6], 0.45, 6.0, 2.6, tira],
    [[0.0, 4.8, -1.5], 4.0, 2.4, 2.2, caja],      // caja cenital algo detrás (caras de arriba vistas desde arriba)
    [[0.0, 1.6, -5.2], 5.0, 3.6, 1.2, caja],      // caja baja detrás (caras de arriba vistas de lado)
    [[0.0, -1.6, 5.0], 6.0, 1.6, 0.12, caja],     // rebote muy tenue delante y abajo
    [[-3.2, 0.6, 3.0], 3.0, 6.5, 0.55, caja],     // panel grande delante a la izquierda: el degradado ancho del aluminio (plata, no cromo negro)
    [[3.4, 0.4, 2.6], 2.2, 6.0, 0.22, caja],      // y su relleno a la derecha
  ];
  for (const [p, w, h, I, tx] of L) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(I, I, I), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, 0, 0); env.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0, 0.1, 100); pm.dispose();
  ENV.set(renderer, rt.texture);
  return rt.texture;
}
// pone el entorno a todos los materiales estándar de un objeto y devuelve una función que los gira (rad alrededor del eje vertical)
export function conEntorno(obj, tex) {
  const mats = new Set();
  obj.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) mats.add(m); });
  for (const m of mats) { m.envMap = tex; m.needsUpdate = true; }
  return (giro = 0, incl = 0) => { for (const m of mats) m.envMapRotation.set(incl, giro, 0); };
}

// ------------------------------------------------------------------ CORTE DEL ESCÁNER
// Encadena el onBeforeCompile que ya tenga el material. Necesita la posición en el mundo (se calcula en el vértice).
//   (U.uEsf = 1: en vez de un plano, una ESFERA que crece: uPlano = (centro xyz, radio) y se ve lo de dentro con lado = +1; U.uKeep: además
//   solo queda esa fracción de los píxeles, al azar (disolver); U.uBrillo: brilla una franja justo detrás de la banda (color U.uBrilloCol),
//   como el frente de una ola; detrás y no en la banda tramada, para que el brillo no salga punteado)
export function corteMat(mat, U, lado = 1) {
  const prev = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  const k0 = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey() : mat.type;
  for (const [k, v] of Object.entries(corteUniformes())) if (!U[k]) U[k] = v;
  mat.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    for (const k of ['uPlano', 'uBanda', 'uSemilla', 'uEsf', 'uKeep', 'uBrillo', 'uBrilloCol']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundoC;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vMundoC = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMundoC; uniform vec4 uPlano; uniform float uBanda, uSemilla, uEsf, uKeep, uBrillo; uniform vec3 uBrilloCol;
      float dCorte;
      float hashC(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSemilla * 7.13) * 43758.5453); }`)
      .replace('void main() {', `void main() {
        { float dP = dot(uPlano.xyz, vMundoC) + uPlano.w, dE = uPlano.w - length(vMundoC - uPlano.xyz);
          dCorte = mix(dP, dE, uEsf) * ${lado > 0 ? '1.0' : '-1.0'};
          float uC = clamp(0.5 + dCorte / max(uBanda, 1e-5), 0.0, 1.0);
          float hC = hashC(floor(gl_FragCoord.xy));
          if (${lado > 0 ? 'hC >= uC * uKeep' : '1.0 - hC > uC'}) discard; }`)   // (lado −1: con «>=» se tiraba ≈ 1 de cada 256 píxeles del volante entero —hC = 0 justo— y por esos agujeros se veía el anillo sensor de detrás: puntitos de luz)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (uBrillo > 0.0) { float bC = (dCorte - uBanda) / (2.0 * max(uBanda, 1e-5)); gl_FragColor.rgb += uBrilloCol * uBrillo * exp(-bC * bC * 2.0); }`);
  };
  mat.customProgramCacheKey = () => `corte2${lado}|${k0}`;
  return mat;
}
export function corteUniformes() {
  return { uPlano: { value: new THREE.Vector4(0, -1, 0, -1e3) }, uBanda: { value: 0.03 }, uSemilla: { value: 0 },
    uEsf: { value: 0 }, uKeep: { value: 1 }, uBrillo: { value: 0 }, uBrilloCol: { value: new THREE.Color(0.8, 0.9, 1.0) } };
}
