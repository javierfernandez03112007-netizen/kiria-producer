// «El ABS»: LA CARRETERA MOJADA DE NOCHE. La rueda delantera derecha de un turismo bajo la lluvia, con una cámara pegada a la carrocería
// a ras de suelo y casi siempre a cámara superlenta (las gotas de lluvia casi quietas, el agua que levanta el neumático, el asfalto mojado
// que refleja la rueda, el coche y las farolas).
// Ejes (los de rueda.js): el suelo en y = 0, el centro de la rueda en (0, R, 0), el coche avanza hacia +x, la cara de fuera de la rueda
// mira a +z (es la rueda delantera DERECHA: a la derecha, la acera con las farolas). Metros.
// El coche no se mueve: se mueve el MUNDO (carretera, acera, farolas, la valla de hormigón) con la pose del coche (s = metros recorridos,
// rumbo). La lluvia y el agua que salta se calculan en cada fotograma a partir del tiempo REAL (T), que a cámara lenta avanza más despacio
// que el vídeo (k = segundos reales por segundo de vídeo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { crearRueda, MED, cl, sm, eo, eio, lerp, rnd, ruido, texDe, normalMap, torno } from './rueda.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R = MED.R;
const PER = 10;              // periodo del dibujo de la carretera (m): baldosa de asfalto de 2,5 m, raya de 3 + 7 m, charcos
const G0 = 9.81;
let G, CAR, MUNDO, VIA, RU, FONDO, ESP, LLUVIA, SPRAY, BRUMA, FAROLAS = [], LUCES = [], SOMBRA, FARO, VALLA, ENV = null, ROT_ENV = -1.17;
const U = {   // uniformes del asfalto mojado (compartidos con el shader)
  tRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, tCharco: { value: null }, uMojado: { value: 1 }, uMov: { value: 0 },
  uLod: { value: 2.2 }, uRaya: { value: 0.010 }, uDist: { value: 0.07 }, uT: { value: 0 },
};

// ------------------------------------------------------------------ texturas propias
function texturas() {
  const T = {};
  { const w = 512, n = ruido(w, w, 80, 5, 31), f = ruido(w, w, 10, 3, 37);
    T.charcos = texDe(n, w, w, (v, i) => [sm(v, 0.60, 0.72), f[i], sm(v, 0.45, 0.62)]);   // R: charco, G: grano del agua, B: zona húmeda
    T.charcos.minFilter = THREE.LinearMipmapLinearFilter; }
  { const w = 256, n = ruido(w, w, 2, 3, 41); T.fibra = normalMap(n, w, w, 1.2); }          // plástico prensado del paso de rueda
  return T;
}

// ------------------------------------------------------------------ ASFALTO MOJADO con reflejo plano (render de la escena reflejada)
function asfaltoMojado(S) {
  const m = S.R.pbr('asfalto', { rep: [1, 1], color: 0xffffff, rough: 1.0, normal: 1.3 });
  m.onBeforeCompile = sh => {
    for (const k in U) sh.uniforms[k] = U[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uReflMat; varying vec4 vRefl; varying vec2 vSuelo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRefl = uReflMat * vec4(transformed, 1.0); vSuelo = transformed.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tRefl, tCharco; uniform float uMojado, uMov, uLod, uRaya, uDist, uT; varying vec4 vRefl; varying vec2 vSuelo;
      // cobertura de un intervalo [a, b] (a lo largo de x) por las rayas discontinuas (3 m de raya cada 10 m): para el desenfoque de movimiento
      float tramo(float a, float b) { float s = 0.0; for (int i = -1; i <= 1; i++) { float c0 = floor(a / 10.0) * 10.0 + float(i) * 10.0;
        s += max(0.0, min(b, c0 + 3.0) - max(a, c0)) + max(0.0, min(b, c0 + 13.0) - max(a, c0 + 10.0)); } return s; }
      float pintura(vec2 p, float mov) {
        float h = max(mov, fwidth(p.x) * 1.5), d = clamp(tramo(p.x - h * 0.5, p.x + h * 0.5) / h, 0.0, 1.0);
        float aw = fwidth(p.y) * 0.8 + 0.004;
        float centro = d * smoothstep(0.075 + aw, 0.075 - aw, abs(p.y + 2.45));          // raya discontinua entre carriles
        float borde = smoothstep(0.075 + aw, 0.075 - aw, abs(p.y - 0.95));                 // raya continua del borde (a la derecha)
        return max(centro, borde); }`)
      .replace('#include <map_fragment>', `
      vec4 ch = texture2D(tCharco, vSuelo / 10.0);
      if (uMov > 0.003) { ch = vec4(0.0); for (int i = 0; i < 5; i++) ch += texture2D(tCharco, (vSuelo + vec2((float(i) / 4.0 - 0.5) * uMov, 0.0)) / 10.0); ch /= 5.0; }
      float cuneta = smoothstep(0.90, 1.55, vSuelo.y);                                       // junto al bordillo se junta el agua
      float charco = clamp(max(ch.r, cuneta * 0.85), 0.0, 1.0);
      float linea = pintura(vSuelo, uMov) * (0.75 + 0.25 * ch.g);
      #ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D(map, vMapUv);
        if (uMov > 0.003) { sampledDiffuseColor = vec4(0.0); for (int i = 0; i < 5; i++) sampledDiffuseColor += texture2D(map, vMapUv + vec2((float(i) / 4.0 - 0.5) * uMov / 1.25, 0.0)); sampledDiffuseColor /= 5.0; }
        diffuseColor *= sampledDiffuseColor;
      #endif
      diffuseColor.rgb *= mix(0.62, 0.40, charco) * mix(1.0, 0.78, ch.b);                    // mojado: mucho más oscuro
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55), linea);`)
      .replace('#include <roughnessmap_fragment>', `
      float roughnessFactor = roughness;
      #ifdef USE_ROUGHNESSMAP
        vec4 texelRoughness = texture2D(roughnessMap, vRoughnessMapUv);
        roughnessFactor *= texelRoughness.g;
      #endif
      roughnessFactor = mix(roughnessFactor * 0.55, 0.05, charco);
      roughnessFactor = mix(roughnessFactor, 0.35, linea * (1.0 - charco));`)
      .replace('#include <normal_fragment_maps>', `
      #ifdef USE_NORMALMAP_TANGENTSPACE
        vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
        if (uMov > 0.003) { mapN = vec3(0.0); for (int i = 0; i < 5; i++) mapN += texture2D(normalMap, vNormalMapUv + vec2((float(i) / 4.0 - 0.5) * uMov / 1.25, 0.0)).xyz * 2.0 - 1.0; mapN /= 5.0; }
        mapN.xy *= normalScale * (1.0 - 0.9 * charco) * (1.0 - 0.6 * linea);
        normal = normalize(tbn * mapN);
      #endif`)
      .replace('#include <opaque_fragment>', `
      {
        vec3 nG = normalize(nonPerturbedNormal), vd = normalize(vViewPosition);
        float cosT = clamp(dot(nG, vd), 0.0, 1.0), F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
        vec2 ruv = vRefl.xy / vRefl.w + (normal.xy - nG.xy) * uDist * (1.0 - 0.75 * charco) + (ch.g - 0.5) * vec2(0.0, 0.004) * (1.0 - charco);
        float lod = mix(uLod, 0.0, charco), st = uRaya * (1.0 - charco);
        vec3 refl = textureLod(tRefl, ruv, lod).rgb * 0.36
          + (textureLod(tRefl, ruv + vec2(0.0, st), lod).rgb + textureLod(tRefl, ruv - vec2(0.0, st), lod).rgb) * 0.2
          + (textureLod(tRefl, ruv + vec2(0.0, st * 2.3), lod + 0.5).rgb + textureLod(tRefl, ruv - vec2(0.0, st * 2.3), lod + 0.5).rgb) * 0.12;
        float w = uMojado * mix(0.55, 1.0, charco) * (1.0 - 0.45 * linea * (1.0 - charco));
        outgoingLight = mix(outgoingLight, refl, clamp(F * w, 0.0, 1.0));
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'asfaltoMojadoABS';
  return m;
}

// espejo del suelo: antes de pintar la carretera, pinta la escena vista desde la cámara reflejada en el plano y = 0 (a media resolución,
// con mipmaps para el desenfoque del agua); copiado del Reflector de three.js, sin las sombras (ya están hechas) ni los rótulos
function espejo(S, malla) {
  const tam = new THREE.Vector2(); S.renderer.getDrawingBufferSize(tam);
  const rt = new THREE.WebGLRenderTarget(Math.round(tam.x * 0.5), Math.round(tam.y * 0.5), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 0 });
  U.tRefl.value = rt.texture;
  const vc = new THREE.PerspectiveCamera(), rot = new THREE.Matrix4(), cp = new THREE.Vector3(), mira = new THREE.Vector3(), up = new THREE.Vector3();
  const plano = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  let encima = null;
  malla.onBeforeRender = (renderer, scene, camera) => {
    if (S.mbSub && rt.texture.image) return;   // desenfoque de movimiento: el reflejo del primer instante vale para los demás
    cp.setFromMatrixPosition(camera.matrixWorld);
    if (cp.y <= 0.001) return;
    rot.extractRotation(camera.matrixWorld);
    mira.set(0, 0, -1).applyMatrix4(rot).add(cp); mira.y = -mira.y;
    up.set(0, 1, 0).applyMatrix4(rot); up.y = -up.y;
    vc.position.set(cp.x, -cp.y, cp.z); vc.up.copy(up); vc.lookAt(mira);
    vc.near = camera.near; vc.far = camera.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
    U.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse).multiply(malla.matrixWorld);
    plano.setFromNormalAndCoplanarPoint(V(0, 1, 0), V(0, 0, 0)).applyMatrix4(vc.matrixWorldInverse);
    clip.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
    const pm = vc.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + pm[8]) / pm[0], (Math.sign(clip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1; pm[14] = clip.w;
    if (!encima) { encima = []; scene.traverse(o => { if (o !== malla && o.renderOrder >= 29) encima.push(o); }); }
    const vis = encima.map(o => o.visible); encima.forEach(o => { o.visible = false; });
    malla.visible = false;
    const prt = renderer.getRenderTarget(), ps = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt); renderer.state.buffers.depth.setMask(true); renderer.clear();
    renderer.render(scene, vc);
    renderer.shadowMap.autoUpdate = ps; renderer.setRenderTarget(prt);
    if (camera.viewport !== undefined) renderer.state.viewport(camera.viewport);
    malla.visible = true; encima.forEach((o, i) => { o.visible = vis[i]; });
  };
  return rt;
}

// ------------------------------------------------------------------ CARROCERÍA: el cuarto delantero derecho (aleta con el paso de rueda,
// la esquina del paragolpes y el principio de la puerta), pintura gris grafito con barniz; el paso de rueda con su guardabarros de plástico
const AR = { x: 0.0, y: 0.336, r: 0.372 };   // centro y radio del paso de rueda
function zPerfil(y) {   // sección de la cara lateral: z (hacia fuera) según la altura, con la línea de carácter a 0,63 m
  const P = [[0.15, 0.030], [0.17, 0.052], [0.20, 0.078], [0.25, 0.098], [0.32, 0.108], [0.45, 0.1145], [0.58, 0.1165], [0.625, 0.1178], [0.640, 0.1142], [0.72, 0.1090], [0.80, 0.1035], [0.86, 0.0975], [0.895, 0.0900], [0.915, 0.0770], [0.928, 0.0560], [0.935, 0.030]];
  if (y <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (y <= P[i][0]) {
    const [y0, z0] = P[i - 1], [y1, z1] = P[i], t = (y - y0) / (y1 - y0);
    const m0 = i > 1 ? (z1 - P[i - 2][1]) / (y1 - P[i - 2][0]) : (z1 - z0) / (y1 - y0), m1 = i < P.length - 1 ? (P[i + 1][1] - z0) / (P[i + 1][0] - y0) : (z1 - z0) / (y1 - y0);
    const h = y1 - y0, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * z1 + (t3 - t2) * h * m1;
  }
  return P[P.length - 1][1];
}
const X0 = -1.25, X1 = 1.06, Y0 = 0.17, Y1 = 0.93;
function zAleta(x, y) {
  const r = Math.hypot(x - AR.x, y - AR.y);
  let z = zPerfil(y) + 0.0105 * Math.exp(-(((r - AR.r) / 0.10) ** 2));                    // la aleta, algo abombada alrededor del paso
  if (x > 0.42) z -= 0.55 * (x - 0.42) ** 2 + 1.2 * Math.max(0, x - 0.82) ** 2;             // el morro se curva hacia dentro
  z -= 0.0030 * sm(x, X0 + 0.007, X0);                                                       // canto de la junta con la puerta
  return z;
}
function carroceria(S, M) {
  const C = new THREE.Group();
  // ALETA: malla polar alrededor del paso de rueda (cada radio va del borde del paso al borde de la pieza)
  const NT = 220, ta = Math.asin((Y0 - AR.y) / AR.r) + 0.002, tb = Math.PI - ta;
  const labio = [[-0.0010, -0.020], [-0.0004, -0.0145], [0.0, -0.0100], [0.0010, -0.0062], [0.0030, -0.0026], [0.0062, -0.0007], [0.0105, 0.0]];
  const NR = 34, filas = labio.length + NR, P = [], I = [];
  for (let i = 0; i <= NT; i++) {
    const t = lerp(ta, tb, i / NT), c = Math.cos(t), s = Math.sin(t);
    const tx = c > 1e-6 ? (X1 - AR.x) / c : c < -1e-6 ? (X0 - AR.x) / c : 1e9, ty = s > 1e-6 ? (Y1 - AR.y) / s : s < -1e-6 ? (Y0 - AR.y) / s : 1e9;
    const rOut = Math.max(AR.r + 0.0125, Math.min(tx, ty));
    for (const [dr, dz] of labio) { const r = AR.r + dr, x = AR.x + c * r, y = AR.y + s * r; P.push(x, y, zAleta(x, y) + dz); }
    for (let j = 1; j <= NR; j++) { const r = lerp(AR.r + 0.012, rOut, Math.pow(j / NR, 1.6)), x = AR.x + c * r, y = AR.y + s * r; P.push(x, y, zAleta(x, y)); }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < filas - 1; j++) { const a = i * filas + j, b = (i + 1) * filas + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  { const n = g.attributes.normal; let sz = 0; for (let i = 0; i < n.count; i++) sz += n.getZ(i); if (sz < 0) { g.index.array.reverse(); g.computeVertexNormals(); } }
  const aleta = new THREE.Mesh(g, M.pintura); C.add(aleta);
  // PUERTA (desde la junta hacia atrás), con el canto delantero redondeado
  { const nx = 40, ny = 70, P2 = [], I2 = [], xa = -1.75, xb = X0 - 0.0045;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = lerp(xa, xb, i / nx), y = lerp(Y0, Y1, j / ny); P2.push(x, y, zPerfil(y) - 0.0030 * sm(x, xb - 0.007, xb)); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = (i + 1) * (ny + 1) + j; I2.push(a, b, a + 1, b, b + 1, a + 1); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setIndex(I2); g2.computeVertexNormals();
    { const n = g2.attributes.normal; let sz = 0; for (let i = 0; i < n.count; i++) sz += n.getZ(i); if (sz < 0) { g2.index.array.reverse(); g2.computeVertexNormals(); } }
    C.add(new THREE.Mesh(g2, M.pintura));
    const junta = new THREE.Mesh(new THREE.PlaneGeometry(0.012, Y1 - Y0), M.negro); junta.position.set(X0 - 0.002, (Y0 + Y1) / 2, 0.085); C.add(junta); }
  // MOLDURA de plástico negro granulado alrededor del paso de rueda (5 cm de ancho, 6 mm sobre la chapa) y FALDÓN negro abajo
  { const NTm = 200, fil = [[0.0, -0.016], [0.0, -0.004], [0.002, 0.004], [0.006, 0.0065], [0.040, 0.0068], [0.046, 0.0045], [0.050, 0.0]], Pm = [], Im = [], nf = fil.length;
    for (let i = 0; i <= NTm; i++) { const t = lerp(ta - 0.01, tb + 0.01, i / NTm), c = Math.cos(t), s = Math.sin(t);
      for (const [dr, dz] of fil) { const r = AR.r - 0.002 + dr, x = AR.x + c * r, y = Math.max(Y0 - 0.006, AR.y + s * r); Pm.push(x, y, zAleta(x, y) + dz + 0.0005); } }
    for (let i = 0; i < NTm; i++) for (let j = 0; j < nf - 1; j++) { const a = i * nf + j, b = (i + 1) * nf + j; Im.push(a, a + 1, b, b, a + 1, b + 1); }
    const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(Pm, 3)); gm.setIndex(Im); gm.computeVertexNormals();
    { const n = gm.attributes.normal; let sz = 0; for (let i = 0; i < n.count; i++) sz += n.getZ(i); if (sz < 0) { gm.index.array.reverse(); gm.computeVertexNormals(); } }
    const uvm = new Float32Array(Pm.length / 3 * 2); for (let i = 0; i < uvm.length / 2; i++) { uvm[i * 2] = Pm[i * 3] * 6; uvm[i * 2 + 1] = Pm[i * 3 + 1] * 6; } gm.setAttribute('uv', new THREE.BufferAttribute(uvm, 2));
    C.add(new THREE.Mesh(gm, M.moldura));
    // faldón: banda de plástico negro de 9 cm a lo largo de la parte de abajo (delante y detrás del paso de rueda)
    for (const [xa, xb] of [[-1.75, AR.x - Math.sqrt(AR.r ** 2 - (Y0 + 0.09 - AR.y) ** 2) - 0.03], [AR.x + Math.sqrt(AR.r ** 2 - (Y0 + 0.09 - AR.y) ** 2) + 0.03, X1]]) {
      const nx = 30, ny = 8, Pf = [], If = [];
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = lerp(xa, xb, i / nx), y = lerp(Y0 - 0.004, Y0 + 0.09, j / ny); Pf.push(x, y, (x > X0 ? zAleta(x, y) : zPerfil(y)) + 0.005 * sm(j / ny, 0, 0.15) * sm(1 - j / ny, 0, 0.15) + 0.001); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = (i + 1) * (ny + 1) + j; If.push(a, b, a + 1, b, b + 1, a + 1); }
      const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.Float32BufferAttribute(Pf, 3)); gf.setIndex(If); gf.computeVertexNormals();
      { const n = gf.attributes.normal; let sz = 0; for (let i = 0; i < n.count; i++) sz += n.getZ(i); if (sz < 0) { gf.index.array.reverse(); gf.computeVertexNormals(); } }
      const uvf = new Float32Array(Pf.length / 3 * 2); for (let i = 0; i < uvf.length / 2; i++) { uvf[i * 2] = Pf[i * 3] * 6; uvf[i * 2 + 1] = Pf[i * 3 + 1] * 6; } gf.setAttribute('uv', new THREE.BufferAttribute(uvf, 2));
      C.add(new THREE.Mesh(gf, M.moldura)); } }
  // junta entre la aleta y el paragolpes (línea fina oscura), por delante del paso de rueda
  { const pts = []; for (let i = 0; i <= 40; i++) { const y = lerp(Y0 + 0.09, 0.80, i / 40), x = 0.70 + 0.10 * (i / 40) ** 2; pts.push(V(x, y, zAleta(x, y) + 0.0008)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0018, 6); C.add(new THREE.Mesh(g, M.negro)); }
  // GUARDABARROS de plástico (dentro del paso) y el fondo oscuro detrás
  { const gl = torno([[AR.r - 0.016, 0.086], [AR.r - 0.020, 0.06], [AR.r - 0.022, -0.22]], 120, { a0: ta - 0.05, a1: tb + 0.05 });
    const m = new THREE.Mesh(gl, M.paso); m.position.set(AR.x, AR.y, 0); C.add(m);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(AR.r, 64), M.negro); fondo.position.set(AR.x, AR.y, -0.215); C.add(fondo); }
  // bajos: chapa negra mate bajo la carrocería
  { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.75).rotateX(Math.PI / 2), M.bajos); b.position.set(-0.45, Y0 + 0.005, 0.035 - 0.875); C.add(b); }
  C.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return C;
}

// ------------------------------------------------------------------ AGUA: lluvia y lo que levanta el neumático (gotas instanciadas)
const NLL = 3000, NA = 1500, NB = 650, NC = 650, NBR = 150;
function gotas(n, mat) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; return m;
}
const _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _y = V(0, 1, 0), _vt = new THREE.Vector3();
// coloca la gota i: posición p (mundo), radio r, velocidad aparente vel (m por s de vídeo) → estela de medio fotograma
function ponGota(im, i, p, r, vel, camP, obt = 0.5) {
  if (r <= 0 || (camP && p.distanceToSquared(camP) < 0.12)) { _m.makeScale(0, 0, 0); im.setMatrixAt(i, _m); return; }
  im.setColorAt(i, brilloGota(_col, p, camP));
  const L = vel.length() * (obt / 60);
  if (L > r * 0.2) { _d.copy(vel).normalize(); _q.setFromUnitVectors(_y, _d); _s.set(r, r + L * 0.5, r); } else { _q.identity(); _s.set(r, r, r); }
  _m.compose(p, _q, _s); im.setMatrixAt(i, _m);
}

// gota de agua: dieléctrica y casi negra (refleja el entorno en el borde) + el brillo de la luz que la atraviesa (color por gota)
function aguaMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: 0.06, envMapIntensity: 1.6 });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef USE_COLOR
        { float nv = abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vColor * (0.10 + 1.6 * pow(nv, 9.0)); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'aguaABS';
  return m;
}
// brillo de cada gota según las luces (farolas, faro): de frente a la luz (la luz detrás de la gota) brilla mucho más
const LUZ = [];
function brilloGota(out, p, camP) {
  out.setRGB(0.010, 0.011, 0.013);
  _d.copy(camP).sub(p); const dc = _d.length() || 1; _d.multiplyScalar(1 / dc);
  for (const L of LUZ) {
    _vt.copy(p).sub(L.p); const d2 = Math.max(0.05, _vt.lengthSq()), d = Math.sqrt(d2); _vt.multiplyScalar(1 / d);
    let I = L.I / d2;
    if (L.eje) { const c = _vt.dot(L.eje); I *= sm(c, L.cos0, L.cos1); if (I <= 0) continue; }
    const c = _vt.dot(_d), fase = 5 * (0.2 + 3.0 * Math.pow(Math.max(0, c), 2) + 0.3 * Math.pow(Math.max(0, -c), 3));
    out.r += L.c.r * I * fase; out.g += L.c.g * I * fase; out.b += L.c.b * I * fase;
  }
  return out;
}
const _col = new THREE.Color();

// ------------------------------------------------------------------ BUILD
export async function build(S) {
  const { THREE: T3, R: KIT } = S;
  G = new THREE.Group(); S.scene.add(G);
  const TX = texturas(); U.tCharco.value = TX.charcos;
  // materiales de la carrocería
  const M = {
    pintura: new THREE.MeshPhysicalMaterial({ color: 0x24282e, metalness: 0.6, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.025, envMapIntensity: 1.6, side: THREE.DoubleSide }),
    paso: new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.88, metalness: 0, normalMap: TX.fibra, normalScale: new THREE.Vector2(0.8, 0.8), side: THREE.DoubleSide }),
    negro: new THREE.MeshBasicMaterial({ color: 0x020202, side: THREE.DoubleSide }),
    bajos: new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9, side: THREE.DoubleSide }),
    moldura: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.72, metalness: 0, normalMap: TX.fibra, normalScale: new THREE.Vector2(0.6, 0.6), side: THREE.DoubleSide }),
    agua: aguaMat(),
  };
  // FONDO: la foto de la plaza de noche a 8k (más nítida que el HDRI de 2k que da la luz), en una esfera lejana que sigue a la cámara
  { const tex = await new THREE.TextureLoader().loadAsync('../../../bomberados/plantillas/realismo/cache/ph/hdri/hansaplatz_fondo.jpg');
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const g = new THREE.SphereGeometry(400, 160, 80), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { _d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); uv.setXY(i, Math.atan2(_d.z, _d.x) / (Math.PI * 2) + 0.5, Math.asin(cl(_d.y, -1, 1)) / Math.PI + 0.5); }
    const mf = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, toneMapped: false, color: new THREE.Color(0.5, 0.5, 0.5) });
    mf.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLat = normalize(position).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLat;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{ float k = smoothstep(-0.174, -0.05, vLat); float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(mix(vec3(l), diffuseColor.rgb, 0.5) * 0.32, diffuseColor.rgb, k); }');
    };
    mf.customProgramCacheKey = () => 'fondoABS';
    FONDO = new THREE.Mesh(g, mf);
    FONDO.renderOrder = -10; FONDO.frustumCulled = false; G.add(FONDO); }
  // LUZ DEL ENTORNO: la misma foto de la plaza, pero con el suelo (lo que queda por debajo del horizonte) oscuro, frío y mojado como
  // nuestra carretera: el adoquinado claro y amarillo de la foto teñía de dorado todo lo que lo «ve» (la goma, la llanta, la pintura desde abajo)
  { const tex = await new RGBELoader().setDataType(THREE.FloatType).loadAsync('../../../bomberados/plantillas/realismo/cache/ph/hdri/hansaplatz_2k.hdr');
    const { width: W, height: H, data } = tex.image;
    for (let y = 0; y < H; y++) {
      const lat = 90 - (y + 0.5) / H * 180, k = lerp(1, 0.09, sm(-lat, -0.5, 7));
      if (k > 0.999) continue;
      for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, l = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722, q = lerp(1, 0.45, sm(-lat, -0.5, 7));
        data[i] = lerp(l, data[i], q) * k * 0.92; data[i + 1] = lerp(l, data[i + 1], q) * k; data[i + 2] = lerp(l, data[i + 2], q) * k * 1.1; }
    }
    tex.mapping = THREE.EquirectangularReflectionMapping; tex.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(S.renderer); ENV = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose(); }
  // EL COCHE: rueda (con su disco y pinza, sin la suspensión) y carrocería
  CAR = new THREE.Group(); G.add(CAR);
  RU = crearRueda(S, { trasera: false }); RU.G.position.set(0, R, 0); G.add(RU.G);
  RU.M.pista.color.setHex(0x8c8c8c); RU.M.pista.roughness = 0.42;   // en la calle, el disco del estudio brillaba como un plato blanco
  CAR.add(carroceria(S, M));
  // EL MUNDO: carretera, bordillo, acera, farolas y una valla de hormigón (para el plano de la esquiva)
  MUNDO = new THREE.Group(); G.add(MUNDO);
  VIA = new THREE.Group(); MUNDO.add(VIA);
  { const g = new THREE.PlaneGeometry(240, 10.4).rotateX(-Math.PI / 2); g.translate(0, 0, -3.6); KIT.uvMundo(g, 1.25);
    const asf = new THREE.Mesh(g, asfaltoMojado(S)); asf.receiveShadow = true; VIA.add(asf); ESP = espejo(S, asf); }
  { const g = new THREE.BoxGeometry(240, 0.13, 0.16); KIT.uvMundo(g, 1.0); const m = new THREE.Mesh(g, KIT.pbr('hormigon', { rep: [1, 1], color: 0x8c8c8c, rough: 0.7 }));
    m.position.set(0, 0.065, 1.68); m.receiveShadow = true; m.castShadow = true; VIA.add(m); }
  { const g = new THREE.PlaneGeometry(240, 60).rotateX(-Math.PI / 2); g.translate(0, 0, 31.76); KIT.uvMundo(g, 1.2);
    const m = new THREE.Mesh(g, KIT.pbr('acera', { rep: [1, 1], color: 0x7a7a7a, rough: 0.55, normal: 1.0 })); m.position.y = 0.13; m.receiveShadow = true; VIA.add(m); }
  { const g = new THREE.PlaneGeometry(240, 60).rotateX(-Math.PI / 2); g.translate(0, 0, -38.8); KIT.uvMundo(g, 1.2);
    const m = new THREE.Mesh(g, KIT.pbr('acera', { rep: [1, 1], color: 0x6a6a6a, rough: 0.55 })); m.position.y = 0.0; m.receiveShadow = true; VIA.add(m); }
  // farolas cada 25 m en la acera (la más cercana con sombra), con su bombilla encendida
  const fm = await KIT.objeto('street_lamp_01');
  for (let k = 0; k < 7; k++) {
    const f = fm.clone(true);
    f.traverse(o => { if (o.isMesh && o.material) { if (/bulb/.test(o.material.name)) { o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.93, 0.84).multiplyScalar(30), toneMapped: true }); }
      else if (/glass/.test(o.material.name)) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(1, 0.93, 0.84); o.material.emissiveIntensity = 2.5; } } });
    MUNDO.add(f); FAROLAS.push(f);
  }
  for (let k = 0; k < 2; k++) { const L = new THREE.PointLight(0xfff0e2, 9, 35, 2); MUNDO.add(L); LUCES.push(L); }
  SOMBRA = new THREE.SpotLight(0xfff0e2, 16, 40, 1.05, 0.7, 2); SOMBRA.castShadow = true; SOMBRA.shadow.mapSize.set(2048, 2048); SOMBRA.shadow.bias = -0.0002; SOMBRA.shadow.normalBias = 0.01;
  SOMBRA.shadow.camera.near = 0.5; SOMBRA.shadow.camera.far = 30; MUNDO.add(SOMBRA, SOMBRA.target);
  // faro del coche: ilumina el asfalto y la lluvia por delante
  FARO = new THREE.SpotLight(0xf2f5ff, 110, 45, 0.42, 0.55, 2); FARO.position.set(0.75, 0.62, -0.10); FARO.target.position.set(14, -0.2, 0.4); CAR.add(FARO, FARO.target);
  // la valla de hormigón (plano de la esquiva)
  VALLA = await KIT.objeto('concrete_road_barrier'); VALLA.visible = false; MUNDO.add(VALLA);
  VALLA.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.62); o.castShadow = true; o.receiveShadow = true; } });
  // agua
  LLUVIA = gotas(NLL, M.agua); G.add(LLUVIA);
  SPRAY = gotas(NA + NB + NC, M.agua); G.add(SPRAY);
  { const w = 128, n = ruido(w, w, 14, 3, 51), c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), im = g.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = (x + 0.5) / w * 2 - 1, dy = (y + 0.5) / w * 2 - 1, a = sm(1 - Math.hypot(dx, dy), 0, 0.9) * (0.7 + 0.3 * n[y * w + x]), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c);
    BRUMA = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), NBR);
    BRUMA.instanceMatrix.setUsage(THREE.DynamicDrawUsage); BRUMA.frustumCulled = false; BRUMA.renderOrder = 5; G.add(BRUMA); }
  return { G };
}

// ------------------------------------------------------------------ CINEMÁTICA de un plano
// f(t) → { k (s reales por s de vídeo), v (m/s reales del coche), w (m/s reales de la banda de rodadura: = v rodando, 0 bloqueada) }.
// Integra desde el inicio del plano (o, con alFinal, de forma que en t = dur todo valga 0: el último plano acaba como empieza el primero).
function cine(f, dur, tl, alFinal = false) {
  const N = Math.max(40, Math.ceil(dur * 150)), dt = dur / N, F = () => new Float32Array(N + 1);
  const H = { t: F(), T: F(), s: F(), r: F(), v: F(), w: F(), k: F(), psi: F(), x: F(), z: F() };
  let T = 0, s = 0, r = 0, psi = 0, x = 0, z = 0;
  for (let i = 0; i <= N; i++) {
    const t = i * dt, e = f(t);
    H.t[i] = t; H.T[i] = T; H.s[i] = s; H.r[i] = r; H.v[i] = e.v; H.w[i] = e.w; H.k[i] = e.k; H.psi[i] = psi; H.x[i] = x; H.z[i] = z;
    if (i < N) { const e2 = f(t + dt), ds = (e.v * e.k + e2.v * e2.k) / 2 * dt; T += (e.k + e2.k) / 2 * dt; s += ds; r += (e.w * e.k + e2.w * e2.k) / 2 * dt;
      // rumbo: ψ' = v/L·tan(volante)·agarre (L = 2,6 m entre ejes; agarre 0 con la rueda bloqueada: no gira)
      psi += ((e.v * e.k * Math.tan(e.dir || 0) * (e.agarre ?? 0)) + (e2.v * e2.k * Math.tan(e2.dir || 0) * (e2.agarre ?? 0))) / 2 / 2.6 * dt;
      x += Math.cos(psi) * ds; z -= Math.sin(psi) * ds; }
  }
  if (alFinal) { const T1 = H.T[N], s1 = H.s[N], r1 = H.r[N]; for (let i = 0; i <= N; i++) { H.T[i] -= T1; H.s[i] -= s1; H.r[i] -= r1; H.x[i] -= s1; } }
  const u = cl(tl / dur) * N, i0 = Math.min(N - 1, Math.floor(u)), a = u - i0, li = (A) => lerp(A[i0], A[i0 + 1], a);
  const e = f(tl);
  return { H, T: li(H.T), s: li(H.s), roll: li(H.r), k: e.k, v: e.v, w: e.w, dir: e.dir || 0, rumbo: li(H.psi), P: V(li(H.x), 0, li(H.z)) };
}
// velocidad de la banda en el momento real Tb (para que las gotas que ya volaban no cambien al frenar)
function enT(H, Tb, A) {
  const n = H.T.length; if (Tb <= H.T[0]) return A[0]; if (Tb >= H.T[n - 1]) return A[n - 1];
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (H.T[m] <= Tb) lo = m; else hi = m; }
  const a = (Tb - H.T[lo]) / ((H.T[hi] - H.T[lo]) || 1); return lerp(A[lo], A[hi], a);
}

// ------------------------------------------------------------------ cada fotograma: pone el mundo, el agua y la cámara
const _cam = { p: V(0, 0, 0), m: V(0, 0, 0) };
function aplicar(S, E) {
  // la rueda
  RU.set({ giro: -E.roll / R, pinza: E.pinza ?? 0, hueco: E.hueco ?? 0.0022, dir: E.dir || 0, mojado: 1 });
  RU.G.position.set(0, R + (E.bote || 0), 0);
  // la carrocería: se hunde de morro al frenar
  CAR.position.set(0, -(E.hunde || 0) + (E.bote || 0) * 0.3, 0); CAR.rotation.set(0, 0, -(E.hunde || 0) * 0.55);
  // el mundo: el coche en (s, 0) con rumbo ψ → MUNDO = Rot(−ψ)·(x − P)
  const ps = E.P || V(E.s, 0, 0), psi = E.rumbo || 0;
  MUNDO.rotation.set(0, -psi, 0); _p.copy(ps).negate().applyAxisAngle(_y, -psi); MUNDO.position.copy(_p);
  VIA.position.set(Math.floor(ps.x / PER) * PER, 0, 0);
  // farolas cada 25 m en la acera (z = 2,05); las tres más cercanas por delante dan luz, la primera con sombra
  const k0 = Math.floor((ps.x - 25) / 25);
  FAROLAS.forEach((f, i) => { f.position.set((k0 + i) * 25 + 3.5, 0.13, 2.05); f.rotation.y = Math.PI / 2; });
  const lx = ps.x + (E.luzX ?? 4), ord = FAROLAS.map(f => f.position).filter(p => p.x > ps.x - 30).sort((a, b) => Math.abs(a.x - lx) - Math.abs(b.x - lx));
  LUCES.forEach((L, i) => { const p = ord[i + 1] || ord[0]; L.position.set(p.x, 3.27, p.z); });
  { const p = ord[0]; SOMBRA.position.set(p.x, 3.25, p.z); SOMBRA.target.position.set(ps.x, 0, ps.z); }
  // la valla
  if (E.valla) { VALLA.visible = true; VALLA.position.copy(E.valla.p); VALLA.rotation.y = E.valla.ry || 0; } else VALLA.visible = false;
  // asfalto: desenfoque de movimiento (metros recorridos en medio fotograma)
  U.uMov.value = E.mb ? 0 : E.v * E.k * (0.5 / 60); U.uT.value = E.T;
  // cámara (pose en la carrocería → mundo)
  CAR.updateMatrixWorld(true);
  _cam.p.copy(E.cam.p); _cam.m.copy(E.cam.m);
  if (E.cam.enCoche !== false) { CAR.localToWorld(_cam.p); CAR.localToWorld(_cam.m); }
  if (E.cam.tiembla) { const a = E.cam.tiembla; _cam.p.add(V(Math.sin(E.T * 371) * a, Math.sin(E.T * 433 + 1) * a, Math.sin(E.T * 297 + 2) * a * 0.5)); }
  const cam = S.cam; cam.position.copy(_cam.p); cam.up.set(0, 1, 0); cam.lookAt(_cam.m);
  if (E.cam.giro) cam.rotateZ(E.cam.giro);
  if (cam.fov !== E.cam.fov) { cam.fov = E.cam.fov; cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld(true);
  FONDO.position.copy(cam.position).add(V(0, 21, 0)); FONDO.rotation.y = E.rotEnt;
  LUZ.length = 0; MUNDO.updateMatrixWorld(true);
  for (const L of [SOMBRA, ...LUCES]) LUZ.push({ p: L.getWorldPosition(new THREE.Vector3()), I: L.intensity * 0.55, c: L.color });
  { const p = FARO.getWorldPosition(new THREE.Vector3()), t = FARO.target.getWorldPosition(new THREE.Vector3()); LUZ.push({ p, I: FARO.intensity * 0.55, c: FARO.color, eje: t.sub(p).normalize(), cos0: Math.cos(FARO.angle), cos1: Math.cos(FARO.angle * (1 - FARO.penumbra)) }); }
  lluvia(E, cam.position);
  spray(E, cam.position);
  bruma(E, cam);
}
// NEBLINA: nubecillas que salen de la huella y de la banda, frenan enseguida en el aire y se quedan atrás (luz sumada, muy tenue)
function bruma(E, cam) {
  const H = E.H, LB = 0.35, dir = E.dir || 0, cd = Math.cos(dir), sdr = Math.sin(dir), p0 = new THREE.Vector3(), pp = new THREE.Vector3(), v0 = new THREE.Vector3();
  for (let i = 0; i < NBR; i++) {
    const ph = rnd(i * 4.13 + 61), age = (((E.T + ph * LB) % LB) + LB) % LB, gen = Math.floor((E.T + ph * LB) / LB), sd2 = i * 23.9 + gen * 41.7;
    const Tb = E.T - age, v = enT(H, Tb, H.v), w = enT(H, Tb, H.w), patina = cl((v - w) / Math.max(v, 1));
    const dens = (E.spray ?? 1) * cl(v / 10) * sm(w, 2, 6);
    if (dens <= 0.02 || v < 1) { _m.makeScale(0, 0, 0); BRUMA.setMatrixAt(i, _m); continue; }
    const tipo = rnd(sd2 + 1);
    if (tipo < 0.55) { const al = 0.1 + 0.9 * rnd(sd2 + 2), z = lerp(-0.09, 0.10, rnd(sd2 + 3)), a = -Math.PI / 2 - al; p0.set(Math.cos(a) * (R + 0.01), R + Math.sin(a) * (R + 0.01), z); v0.set(-w * Math.cos(al), w * Math.sin(al) * 0.8, (z / 0.1) * 0.15 * w); }
    else { const lado = rnd(sd2 + 2) < 0.8 ? 1 : -1; p0.set(lerp(-0.08, 0.10, rnd(sd2 + 3)), 0.01, lado * 0.11); v0.set(-v * 0.9, v * (0.05 + 0.15 * rnd(sd2 + 4)), lado * v * (0.1 + 0.25 * rnd(sd2 + 5))); }
    const kd = 9 + 10 * rnd(sd2 + 6), vt = new THREE.Vector3(-v, -0.4, 0);
    vuelo(pp, p0, v0, vt, kd, age);
    const x = pp.x * cd + pp.z * sdr, z = -pp.x * sdr + pp.z * cd; pp.set(x, Math.max(0.06, pp.y) + (E.bote || 0), z);
    const tam = 0.03 + 0.10 * sm(age, 0, LB) + 0.03 * rnd(sd2 + 7);
    _m.compose(pp, cam.quaternion, _s.set(tam, tam, tam)); BRUMA.setMatrixAt(i, _m);
    brilloGota(_col, pp, cam.position).multiplyScalar(0.014 * dens * (1 - sm(age, LB * 0.5, LB)) * sm(age, 0, 0.04));
    BRUMA.setColorAt(i, _col);
  }
  BRUMA.instanceMatrix.needsUpdate = true; if (BRUMA.instanceColor) BRUMA.instanceColor.needsUpdate = true;
}

// LLUVIA: gotas fijas en el mundo que caen a 9 m/s (reales); viven en una caja alrededor de la cámara
function lluvia(E, camP) {
  const Lx = 7, Ly = 3.4, Lz = 6, vf = 8.5, c = E.cajaLluvia || V(camP.x + 1.2, 1.6, camP.z - 0.8);
  const velA = V(-E.v * E.k, -vf * E.k, 0);
  for (let i = 0; i < NLL; i++) {
    const bx = rnd(i * 3.1 + 1) * Lx, by = rnd(i * 5.7 + 2) * Ly, bz = rnd(i * 7.3 + 3) * Lz;
    const x = c.x - Lx / 2 + (((bx - E.s - (c.x)) % Lx) + Lx) % Lx, y = c.y - Ly / 2 + (((by - vf * E.T - c.y) % Ly) + Ly) % Ly, z = c.z - Lz / 2 + (((bz - c.z) % Lz) + Lz) % Lz;
    _p.set(x, y, z);
    const r = 0.0006 + 0.0014 * Math.pow(rnd(i * 9.1 + 4), 2.0);
    const dentro = z < 0.13 && x > -1.8 && x < 1.08 && y < 0.97;
    ponGota(LLUVIA, i, _p, (y > 0.004 && !dentro) ? r : 0, velA, camP, E.mb ? 0.5 / E.mb : 1.0);
  }
  LLUVIA.instanceMatrix.needsUpdate = true; if (LLUVIA.instanceColor) LLUVIA.instanceColor.needsUpdate = true;
}

// AGUA QUE SALTA: A = la que despide la banda de rodadura por detrás (sube pegada al neumático y se va hacia atrás),
// B = la que sale por los lados de la huella, C = la ola que empuja la rueda cuando va bloqueada (patina)
const _v0 = new THREE.Vector3(), _vt2 = new THREE.Vector3();
function vuelo(out, p0, v0, vt, kd, a) { const e = (1 - Math.exp(-kd * a)) / kd; out.set(p0.x + vt.x * a + (v0.x - vt.x) * e, p0.y + vt.y * a + (v0.y - vt.y) * e, p0.z + vt.z * a + (v0.z - vt.z) * e); }
function velVuelo(out, v0, vt, kd, a) { const e = Math.exp(-kd * a); out.set(vt.x + (v0.x - vt.x) * e, vt.y + (v0.y - vt.y) * e, vt.z + (v0.z - vt.z) * e); }
function spray(E, camP) {
  const H = E.H, sp = E.spray ?? 1, dir = E.dir || 0, cd = Math.cos(dir), sd = Math.sin(dir);
  let n = 0;
  const pon = (p, r, velReal) => { // la rueda puede ir girada (volante): se gira la posición alrededor del eje vertical de la rueda
    const x = p.x * cd + p.z * sd, z = -p.x * sd + p.z * cd; _p.set(x, p.y + (E.bote || 0), z);
    _vt2.set(velReal.x * cd + velReal.z * sd, velReal.y, -velReal.x * sd + velReal.z * cd).multiplyScalar(E.k);
    ponGota(SPRAY, n++, _p, r, _vt2, camP, E.mb ? 0.5 / E.mb : 0.5);
  };
  const p0 = new THREE.Vector3(), pp = new THREE.Vector3(), vv = new THREE.Vector3();
  // A: banda de rodadura
  const LA = 0.42;
  for (let i = 0; i < NA; i++) {
    const ph = rnd(i * 1.91 + 11), age = (((E.T + ph * LA) % LA) + LA) % LA, gen = Math.floor((E.T + ph * LA) / LA), sd2 = i * 13.7 + gen * 71.3;
    const Tb = E.T - age, w = enT(H, Tb, H.w), v = enT(H, Tb, H.v);
    const on = rnd(sd2 + 1) < sp * cl(w / 12) * 0.95;
    if (!on || w < 0.5) { pon(pp.set(0, -10, 0), 0, vv.set(0, 0, 0)); continue; }
    const al = (0.04 + 1.25 * Math.pow(rnd(sd2 + 2), 1.7)), z = lerp(-0.098, 0.098, rnd(sd2 + 3)), ph2 = -Math.PI / 2 - al, r0 = R + 0.003;
    p0.set(Math.cos(ph2) * r0, R + Math.sin(ph2) * r0, z);
    const f = 0.82 + 0.25 * rnd(sd2 + 4), lat = (z / 0.1) * (0.10 + 0.25 * rnd(sd2 + 5)) * w;
    _v0.set(-w * Math.cos(al) * f, w * Math.sin(al) * f, lat);
    const kd = 2.5 + 6 * rnd(sd2 + 6); const vt = new THREE.Vector3(-v, -G0 / kd, 0);
    vuelo(pp, p0, _v0, vt, kd, age); velVuelo(vv, _v0, vt, kd, age);
    // choca con el guardabarros (dentro del paso de rueda) o con el suelo
    const dr = Math.hypot(pp.x - AR.x, pp.y - AR.y);
    if (pp.y < 0.002 || (dr > AR.r - 0.02 && pp.y > AR.y - 0.05 && Math.abs(pp.z) < 0.12)) { pon(pp, 0, vv); continue; }
    pon(pp, (0.0004 + 0.0016 * Math.pow(rnd(sd2 + 7), 2.5)) * (1 - sm(age, LA * 0.8, LA)), vv);
  }
  // B: por los lados de la huella (sobre todo hacia fuera)
  const LB = 0.36;
  for (let i = 0; i < NB; i++) {
    const ph = rnd(i * 2.33 + 21), age = (((E.T + ph * LB) % LB) + LB) % LB, gen = Math.floor((E.T + ph * LB) / LB), sd2 = i * 17.1 + gen * 53.9;
    const Tb = E.T - age, v = enT(H, Tb, H.v), w = enT(H, Tb, H.w);
    if (rnd(sd2 + 1) > sp * cl(v / 12) * 0.9) { pon(pp.set(0, -10, 0), 0, vv.set(0, 0, 0)); continue; }
    const lado = rnd(sd2 + 2) < 0.75 ? 1 : -1;
    p0.set(lerp(-0.07, 0.08, rnd(sd2 + 3)), 0.004, lado * 0.103);
    _v0.set(-v * (0.92 + 0.1 * rnd(sd2 + 4)), v * (0.06 + 0.22 * rnd(sd2 + 5)), lado * v * (0.12 + 0.32 * rnd(sd2 + 6)));
    const kd = 3 + 6 * rnd(sd2 + 7); const vt = new THREE.Vector3(-v, -G0 / kd, 0);
    vuelo(pp, p0, _v0, vt, kd, age); velVuelo(vv, _v0, vt, kd, age);
    if (pp.y < 0.002) { pon(pp, 0, vv); continue; }
    pon(pp, (0.0004 + 0.0014 * Math.pow(rnd(sd2 + 8), 2.5)) * (1 - sm(age, LB * 0.8, LB)) * (0.35 + 0.65 * sm(pp.y, 0.004, 0.05)), vv);
  }
  // C: la ola de delante cuando la rueda patina (v > w)
  const LC = 0.34;
  for (let i = 0; i < NC; i++) {
    const ph = rnd(i * 3.71 + 31), age = (((E.T + ph * LC) % LC) + LC) % LC, gen = Math.floor((E.T + ph * LC) / LC), sd2 = i * 19.3 + gen * 47.1;
    const Tb = E.T - age, v = enT(H, Tb, H.v), w = enT(H, Tb, H.w), patina = cl((v - w) / Math.max(v, 1));
    if (rnd(sd2 + 1) > sp * patina * cl(v / 8)) { pon(pp.set(0, -10, 0), 0, vv.set(0, 0, 0)); continue; }
    const z = lerp(-0.105, 0.105, rnd(sd2 + 2)), lado = Math.sign(z) || 1;
    p0.set(0.085 + 0.02 * rnd(sd2 + 3), 0.004, z);
    _v0.set(-v * (0.55 + 0.35 * rnd(sd2 + 4)), v * (0.05 + 0.20 * rnd(sd2 + 5)), lado * v * (0.05 + 0.35 * rnd(sd2 + 6)) * Math.abs(z / 0.105));
    const kd = 3 + 6 * rnd(sd2 + 7); const vt = new THREE.Vector3(-v, -G0 / kd, 0);
    vuelo(pp, p0, _v0, vt, kd, age); velVuelo(vv, _v0, vt, kd, age);
    if (pp.y < 0.002) { pon(pp, 0, vv); continue; }
    pon(pp, (0.0004 + 0.0015 * Math.pow(rnd(sd2 + 8), 2.5)) * (1 - sm(age, LC * 0.8, LC)), vv);
  }
  SPRAY.instanceMatrix.needsUpdate = true; if (SPRAY.instanceColor) SPRAY.instanceColor.needsUpdate = true;
}

// ------------------------------------------------------------------ LOS PLANOS
const V50 = 13.9;    // 50 km/h
// cámaras (en la carrocería: se mueven con ella): A = detrás de la rueda, a ras de suelo, mirando hacia delante (el primer y el último plano);
// A1 = como A pero más cerca, a la altura de la pinza; A2 = más atrás, más alta y más hacia dentro: la rueda y la calle por delante (la valla);
// B = de tres cuartos por delante, la rueda entera; C = detrás y a ras de suelo, la huella del neumático (empuja hacia ella)
const camA = () => ({ p: V(-1.45, 0.30, 1.25), m: V(0.10, 0.40, -0.10), fov: 46 });
const camA1 = () => ({ p: V(-0.92, 0.44, 0.86), m: V(-0.06, 0.40, -0.02), fov: 40 });
const camA2 = () => ({ p: V(-2.15, 0.60, 0.80), m: V(2.6, 0.30, -0.12), fov: 50 });
const camB = () => ({ p: V(1.05, 0.52, 1.00), m: V(-0.03, 0.36, -0.02), fov: 42 });
const camC = () => ({ p: V(-0.90, 0.25, 0.90), m: V(0.10, 0.20, -0.10), fov: 38 });
const mezclaCam = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), m: a.m.clone().lerp(b.m, k), fov: lerp(a.fov, b.fov, k) });
// un punto del cuadro: a d metros delante de la cámara, en (nx, ny) ∈ [−1, 1]; y el ancho del cuadro a esa distancia
const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3();
function enCuadro(cam, nx, ny, d) {
  const t = Math.tan(cam.fov * Math.PI / 360); cam.getWorldDirection(_f); _u.set(0, 1, 0).applyQuaternion(cam.quaternion); _r.crossVectors(_f, _u);
  return cam.position.clone().addScaledVector(_f, d).addScaledVector(_u, ny * d * t).addScaledVector(_r, nx * d * t * cam.aspect);
}
const anchoCuadro = (cam, d) => 2 * d * Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
// ABS: 15 ciclos por segundo (reales): aprieta (0–0,5 del ciclo) y suelta; la rueda se frena y vuelve a rodar a golpecitos
const fase = T => ((T * 15) % 1 + 1) % 1;
const absPinza = T => { const f = fase(T); return sm(f, 0.0, 0.08) * (1 - sm(f, 0.48, 0.58)); };
const absRueda = T => { const f = fase(T); return 0.97 - 0.36 * sm(f, 0.04, 0.5) * (1 - sm(f, 0.55, 0.95)); };
const rot = (txt, pos, w, op, o = {}) => ({ txt, pos, w, op, ...o });
// reloj real de un plano con k variable: t (s de vídeo) → T (s reales), para que los golpecitos de la pinza y de la rueda vayan a la vez
function relojReal(kf, dur) {
  const N = 300, dt = dur / N, A = new Float32Array(N + 1); let T = 0;
  for (let i = 0; i <= N; i++) { A[i] = T; T += (kf(i * dt) + kf((i + 1) * dt)) / 2 * dt; }
  return t => { const u = cl(t / dur) * N, i = Math.min(N - 1, Math.floor(u)); return lerp(A[i], A[i + 1], u - i) + (t > dur ? (t - dur) * kf(dur) : 0) + (t < 0 ? t * kf(0) : 0); };
}

const PLANOS = {
  // «Frenas de golpe (0,62),» — cámara superlenta: las gotas casi quietas; en «golpe» la pinza muerde, la rueda se frena y el morro se hunde
  frenazo(tl, m, dur) {
    const mg = m.golpe ?? 0.62;
    const f = t => { const b = sm(t, mg - 0.03, mg + 0.30); return { k: 1 / 24, v: V50 * (1 - 0.06 * b), w: V50 * (1 - 0.06 * b) * (1 - 0.62 * b) }; };
    const c = cine(f, dur, tl);
    const b = sm(tl, mg - 0.04, mg + 0.06), hd = eo(sm(tl, mg, mg + 0.35));
    return { ...c, P: null, rumbo: 0, pinza: b, hunde: 0.024 * hd, cam: camA() };
  },
  // «y es tu coche (0,44) soltando (0,84) el freno (1,40).» — más cerca, a la altura de la pinza: suelta y la rueda vuelve a rodar; «• PINZA DE FRENO»
  suelta(tl, m, dur) {
    const ms = m.soltando ?? 0.84, mf = m.freno ?? 1.40;
    const f = t => { const su = sm(t, ms - 0.02, ms + 0.30), ap = sm(t, mf + 0.02, mf + 0.30); return { k: 1 / 16, v: 12.5, w: 12.5 * lerp(0.08, 0.96, su) * (1 - 0.5 * ap) }; };
    const c = cine(f, dur, tl);
    const pz = 1 - sm(tl, ms - 0.06, ms + 0.04) + sm(tl, mf - 0.04, mf + 0.06);
    const k = eio(sm(tl, 0, dur)), cam = mezclaCam(camA1(), { p: V(-0.80, 0.43, 0.74), m: V(-0.07, 0.40, -0.02), fov: 40 }, k);
    return { ...c, P: null, rumbo: 0, pinza: cl(pz), hueco: 0.0045, hunde: 0.018, cam,
      rot: () => { const pp = RU.anclas.pinzaFuera(), pl = pp.clone().add(V(-0.05, 0.16, 0.10)); return [rot('PINZA DE FRENO', pl.clone().add(V(0, 0.012, 0)), 0.19, sm(tl, mf - 0.05, mf + 0.2), { punto: true, linea: pp, lineaDesde: pl })]; } };
  },
  // «Hasta 15 veces (0,29) por segundo (1,33).» — A TIEMPO REAL (con desenfoque de movimiento): la pinza aprieta y suelta 15 veces en un segundo;
  // la carrocería tiembla y un contador sube de 1 a 15
  pulsos(tl, m, dur) {
    const mq = m.quince ?? 0.29;
    const f = t => ({ k: 1, v: 8.5, w: 8.5 * (t > mq - 0.05 ? absRueda(t - mq) : 0.97) });
    const c = cine(f, dur, tl);
    const on = tl > mq - 0.05, pz = on ? absPinza(tl - mq) : 0.3;
    const n = Math.min(15, Math.floor((tl - mq) * 15) + 1);
    return { ...c, P: null, rumbo: 0, mb: 6, pinza: pz, hueco: 0.0045, hunde: 0.012 + 0.004 * pz, bote: on ? 0.0012 * pz : 0, cam: { ...camB(), tiembla: on ? 0.0016 * (0.4 + pz) : 0 },
      rot: cam => tl >= mq ? [rot(String(n), enCuadro(cam, 0, 0.60, 1.2), anchoCuadro(cam, 1.2) * 0.50, sm(tl, mq, mq + 0.06), { grande: true, sub: n === 1 ? 'VEZ' : 'VECES' })] : [] };
  },
  // «Una rueda bloqueada (0,63) se arrastra… (1,43)» — por delante y a ras de suelo: la rueda se para y el asfalto sigue pasando por debajo;
  // delante de la huella se levanta una ola de agua
  bloqueo(tl, m, dur) {
    const mb = m.bloqueada ?? 0.63, ma = m.arrastra ?? 1.43;
    const f = t => ({ k: 1 / 10, v: 11, w: 11 * (1 - sm(t, mb - 0.14, mb + 0.02)) });
    const c = cine(f, dur, tl);
    const k = eio(sm(tl, ma - 0.1, ma + 0.75)), cam = mezclaCam(camC(), { p: V(-0.62, 0.13, 0.66), m: V(0.22, 0.12, -0.05), fov: 40 }, k);
    return { ...c, P: null, rumbo: 0, pinza: sm(tl, mb - 0.2, mb - 0.1), hunde: 0.03, cam,
      rot: cm => { const pr = RU.anclas.centro().add(V(0, 0, 0.09)), pt = enCuadro(cm, 0.12, 0.84, 1.3);
        return [rot('BLOQUEADA', pt.clone().add(V(0, 0.014, 0)), anchoCuadro(cm, 1.3) * 0.42, sm(tl, mb, mb + 0.15) * (1 - sm(tl, ma + 0.2, ma + 0.4)), { punto: true, linea: pr, lineaDesde: pt })]; } };
  },
  // «y una rueda que se arrastra (0,97) no (1,53) obedece al volante (2,41).» — por delante, una valla; la rueda gira en «no» y el coche sigue recto
  recto(tl, m, dur) {
    const mn = m.no ?? 1.53, mv = m.volante ?? 2.41;
    const dirF = t => 0.36 * eio(sm(t, mn - 0.1, mn + 0.45));
    const f = t => ({ k: 1 / 10, v: 10, w: 0, dir: dirF(t), agarre: 0 });
    const c = cine(f, dur, tl), sF = c.H.x[c.H.x.length - 1];
    return { ...c, pinza: 1, hunde: 0.03, valla: { p: V(sF + 6.0, 0, 0.25), ry: Math.PI / 2 }, cam: camA2(),
      rot: () => { const ce = RU.anclas.centro(), fr = ce.clone().add(V(0.30 * Math.cos(c.dir), -0.02, -0.30 * Math.sin(c.dir) + 0.08)), pl = fr.clone().add(V(0.25, 0.50, 0.25));
        return [rot('RUEDA GIRADA', pl.clone().add(V(0, 0.016, 0)), 0.46, sm(tl, mv - 0.05, mv + 0.2), { punto: true, linea: fr, lineaDesde: pl })]; } };
  },
  // «El ABS (0,28) lo evita (1,32).» — la rueda vuelve a rodar a golpecitos, agarra y el coche gira: la valla se aparta del camino; rótulo «ABS»
  abs(tl, m, dur) {
    const ma = m.abs ?? 0.28;
    const kf = t => lerp(1 / 10, 1 / 4, eio(sm(t, ma + 0.1, dur))), Tr = relojReal(kf, dur);
    const f = t => { const on = sm(t, ma - 0.02, ma + 0.08), v = 10 - 1.2 * sm(t, ma, dur);
      return { k: kf(t), v, w: v * on * absRueda(Tr(t)), dir: 0.36, agarre: 0.85 * on }; };
    const c = cine(f, dur, tl);
    return { ...c, pinza: tl > ma ? absPinza(Tr(tl)) : 1, hunde: 0.028, valla: { p: V(6.0, 0, 0.25), ry: Math.PI / 2 }, cam: camA2(),
      rot: cam => [rot('ABS', enCuadro(cam, 0, 0.56, 3), anchoCuadro(cam, 3) * 0.52, sm(tl, ma, ma + 0.12), { grande: true })] };
  },
  // «y esquiva (0,22) con el volante (0,91).» — gira, frena a golpecitos y la valla pasa por la derecha
  esquiva(tl, m, dur) {
    const me = m.esquiva ?? 0.22;
    const dirF = t => 0.34 * eio(sm(t, me - 0.12, me + 0.35)) * (1 - 0.5 * sm(t, 1.0, dur + 0.3));
    const f = t => ({ k: 1 / 4, v: 9 - 1.0 * sm(t, 0, dur), w: (9 - 1.0 * sm(t, 0, dur)) * absRueda(t / 4), dir: dirF(t), agarre: 0.85 });
    const c = cine(f, dur, tl);
    return { ...c, pinza: absPinza(c.T), hunde: 0.026, valla: { p: V(5.4, 0, 0.30), ry: Math.PI / 2 }, cam: camA2() };
  },
  // «Mándaselo a quien levanta el pie (1,47) cuando el pedal vibra (2,25).» — la rueda de noche, a golpecitos; acaba igual que empieza el vídeo
  final(tl, m, dur) {
    const fin = dur - 0.9;
    const f = t => { const a = 1 - sm(t, fin - 0.6, fin); return { k: 1 / 24, v: V50 * (1 - 0.04 * a), w: V50 * (1 - 0.04 * a) * (a > 0 ? lerp(1, absRueda(t / 24), a) : 1) }; };
    const c = cine(f, dur, tl, true);
    const a = 1 - sm(tl, fin - 0.6, fin);
    return { ...c, P: null, rumbo: 0, pinza: absPinza(tl / 24) * a, hunde: 0.02 * a, cam: camA() };
  },
  // vista general (laboratorio)
  general(tl, m, dur) {
    const f = () => ({ k: 1 / 24, v: V50, w: V50 });
    return { ...cine(f, dur, tl), P: null, rumbo: 0, pinza: 0, cam: camA() };
  },
};

export function plano(S, nombre, tl, o = {}) {
  const m = o.m || {}, dur = o.dur || 2;
  const E = (PLANOS[nombre] || PLANOS.general)(tl, m, dur);
  E.rotEnt = o.rotEnt ?? E.rotEnt ?? ROT_ENV;
  aplicar(S, E);
  const rotulos = typeof E.rot === 'function' ? E.rot(S.cam) : (E.rot || []);
  // el entorno «calle» (apaga los soles de otros entornos, fondo negro: lo pinta la esfera FONDO) y encima la luz propia con el suelo oscuro
  S.entorno('calle', { int: o.intEnt ?? E.envInt ?? 0.35, rot: E.rotEnt, fondo: 0x000000 });
  if (ENV) S.scene.environment = ENV;
  return { entorno: '', rotulos, fundido: E.fundido || 0, exposicion: E.exp ?? 1.0, mb: E.mb || 0 };
}
