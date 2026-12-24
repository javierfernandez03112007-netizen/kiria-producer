// «La carretera que carga»: EL MUNDO. La A10 al sur de París en una llanura de campos (cielo y luz de la foto HDRI hochsal_field de
// Poly Haven, CC0: campos verdes, árboles en el horizonte y el sol bajo). Calzada de dos carriles por sentido con su arcén, la mediana de
// hormigón, la bionda y sus postes, y la caja de control junto a la carretera. Los vehículos van hacia +X; el carril derecho (el que
// tiene las bobinas) está centrado en z = 0, el arcén a +Z y el otro sentido a −Z.
// El asfalto es un solo plano con un shader propio: marcas viales calculadas (con su desenfoque de movimiento exacto), rodadas, y
// «ventanas de rayos X» por las que se ve lo que hay debajo (bobinas a 8 cm). El desenfoque de movimiento del asfalto se hace en el
// shader (uRacha = lo que se mueve la cámara en cada subfotograma): sin él, a 90 km/h la textura salía en copias a saltos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// dónde está cada cosa (m)
export const W = {
  X0: -400, X1: 2700,                     // la autopista, de punta a punta
  carril: 3.5, zc: 0,                     // el carril derecho (con bobinas), centrado en z = 0
  zIzq: -3.5,                             // el carril izquierdo
  zArcen: [1.75, 4.25], zBionda: 5.15,    // el arcén (de borde a borde) y la bionda
  zMediana: -6.4,                         // la barrera de hormigón entre los dos sentidos
  zOtro: [-15.0, -7.4],                   // la calzada del otro sentido
  zCaja: 6.9,                             // las cajas de control, detrás de la bionda
  TILE: 3.5,                              // m por baldosa de la textura del asfalto (91 m = 26 baldosas: el bucle cuadra)
  BUCLE: 91,                              // m: periodo común de las marcas (13 m), las bobinas (1,75 m), los postes (3,5 m) y las cajas
  pasoPoste: 3.5, pasoCaja: 45.5,
  hondo: 0.12,                            // la base de grava (bajo las bobinas)
};

// ------------------------------------------------------------------ el asfalto (con marcas, rodadas, rayos X y desenfoque de movimiento)
export const UA = {                       // uniformes del asfalto (los toca planos.js en cada fotograma)
  uRacha: { value: new THREE.Vector2(0, 0) },          // desplazamiento de la cámara en el subfotograma (m, en x y z)
  uX1: { value: new THREE.Vector4(0, -1, 0, 0) },      // ventana 1 (rectángulo): x0, x1, medio ancho, borde suave
  uX1k: { value: 0 },                                   // cuánto se abre la ventana 1 (0 = asfalto normal, 1 = abierta)
  uX2: { value: new THREE.Vector4(0, 0, 3, 1.2) },     // ventana 2 (elipse que sigue al coche): cx, cz, medio largo, medio ancho
  uX2k: { value: 0 },
  uXa: { value: 0.1 },                                  // lo que queda del asfalto en la ventana (0 = nada, vidrio)
};
function asfalto(S) {
  const z0 = W.zOtro[0] - 0.6, z1 = W.zArcen[1] + 0.35, L = W.X1 - W.X0;
  const g = new THREE.PlaneGeometry(L, z1 - z0, 1, 1).rotateX(-Math.PI / 2);
  g.translate((W.X0 + W.X1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W.TILE, p.getZ(i) / W.TILE);
  const m = R.pbr('asphalt_02', { rep: [1, 1], normal: 1.0 });
  m.transparent = true; m.depthWrite = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, UA);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = transformed;');      // local = mundo (salvo en Japón, reflejado)
    const N = 9;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec2 uRacha; uniform vec4 uX1, uX2; uniform float uX1k, uX2k, uXa; varying vec3 vWp;
      // la textura promediada a lo largo del movimiento de la cámara en el subfotograma
      vec4 tx(sampler2D t, vec2 uv) {
        vec2 d = uRacha / ${W.TILE.toFixed(2)};
        if (dot(d, d) < 1e-9) return texture2D(t, uv);
        vec4 a = vec4(0.0);
        for (int i = 0; i < ${N}; i++) a += texture2D(t, uv + d * (float(i) / ${(N - 1).toFixed(1)} - 0.5));
        return a / ${N.toFixed(1)};
      }
      // tramos discontinuos (periodo P, trazo D) promediados en [a, b]: desenfoque de movimiento exacto
      float Fd(float x, float P, float D) { return floor(x / P) * D + min(mod(x, P), D); }
      float trazo(float x, float L, float P, float D) { L = max(L, 1e-3); return (Fd(x + L * 0.5, P, D) - Fd(x - L * 0.5, P, D)) / L; }
      float banda(float z, float c, float w) { float aa = max(fwidth(z), 1e-4); return clamp((w * 0.5 - abs(z - c)) / aa + 0.5, 0.0, 1.0); }
      float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        diffuseColor *= tx(map, vMapUv);
      #endif
      float pin = 0.0;
      { float x = vWp.x, z = vWp.z, L = abs(uRacha.x) + fwidth(x);
        // carril derecho | arcén (continua), entre carriles (discontinua 3 m / 10 m), junto a la mediana (continua), y el otro sentido
        pin = max(pin, banda(z, 1.75, 0.22));
        pin = max(pin, banda(z, -1.75, 0.15) * trazo(x, L, 13.0, 3.0));
        pin = max(pin, banda(z, -5.25, 0.22));
        pin = max(pin, banda(z, -7.55, 0.22));
        pin = max(pin, banda(z, -11.3, 0.15) * trazo(x + 5.0, L, 13.0, 3.0));
        pin = max(pin, banda(z, -14.9, 0.22));
        // el arcén va con una línea de borde a 0,2 m del final
        pin = max(pin, banda(z, 4.1, 0.15));
        float gr = n1(vec2(x * 0.7, z * 9.0)) * 0.5 + n1(vec2(x * 3.1, z * 31.0)) * 0.5;
        pin *= smoothstep(0.08, 0.32, gr + 0.25);                         // la pintura, gastada a trozos
        // rodadas: las bandas por donde pisan las ruedas, algo más oscuras y pulidas
        float ro = 0.0;
        for (int k = 0; k < 2; k++) { float zc = k == 0 ? 0.0 : -3.5; ro = max(ro, exp(-pow((abs(z - zc) - 0.86) / 0.32, 2.0))); }
        float nn = n1(vec2(x * 0.05, z * 0.4)) * 0.6 + n1(vec2(x * 0.3, z * 1.3)) * 0.4;
        diffuseColor.rgb *= (1.0 - 0.13 * ro) * mix(0.9, 1.08, nn);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.74, 0.72), pin);
        vRo = ro; }`)
      .replace('void main() {', 'float vRo = 0.0;\nvoid main() {')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
      #ifdef USE_ROUGHNESSMAP
        roughnessFactor *= tx(roughnessMap, vRoughnessMapUv).g;
      #endif
      roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.78, vRo);
      roughnessFactor = mix(roughnessFactor, 0.62, pin);`)
      .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP_TANGENTSPACE
        vec3 mapN = tx(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
        mapN.xy *= normalScale * (1.0 - 0.7 * pin);
        normal = normalize(tbn * mapN);
      #endif`)
      .replace('#include <opaque_fragment>', `{ // ventanas de rayos X: el asfalto se vuelve vidrio y se ve lo que hay debajo
          float x = vWp.x, z = vWp.z, k = 0.0;
          if (uX1k > 0.0) { float e = max(uX1.w, 1e-3);
            float a = smoothstep(uX1.x - e, uX1.x + e, x) * (1.0 - smoothstep(uX1.y - e, uX1.y + e, x)) * (1.0 - smoothstep(uX1.z - e, uX1.z + e, abs(z - ${W.zc.toFixed(2)})));
            k = max(k, a * uX1k); }
          if (uX2k > 0.0) { vec2 q = vec2((x - uX2.x) / uX2.z, (z - uX2.y) / uX2.w); float r = length(q);
            k = max(k, (1.0 - smoothstep(0.55, 1.0, r)) * uX2k); }
          diffuseColor.a = mix(1.0, uXa, k);
          // el borde de la ventana: un filo fino y claro, como un corte en el asfalto
          float bo = smoothstep(0.3, 0.45, k) * (1.0 - smoothstep(0.45, 0.6, k)) * (1.0 - uXa);
          outgoingLight += vec3(0.55, 0.8, 1.0) * bo * 0.16; diffuseColor.a = max(diffuseColor.a, bo * 0.5);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'asfaltoA10';
  const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.castShadow = false; me.name = 'asfalto'; me.renderOrder = 0;
  return me;
}

// ------------------------------------------------------------------ el campo (con niebla del color del horizonte del propio HDRI)
function campo(S, ENV, rot) {
  // dos franjas, una a cada lado de la calzada: bajo el asfalto no hay hierba (se ve por los rayos X) y así no se pinta lo que no se ve
  const franja = (za, zb) => { const f = new THREE.PlaneGeometry(6000, zb - za, 1, 1).rotateX(-Math.PI / 2); f.translate(1100, -0.05, (za + zb) / 2); return f; };
  const g = mergeGeometries([franja(4.5, 3000), franja(-3000, -15.5)]);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 7, p.getZ(i) / 7);
  const m = R.pbr('aerial_grass_rock', { rep: [1, 1], normal: 1.0 });
  const det = R.pbr('hierba', { rep: [1, 1] }).map;
  const U2 = { tEnv: { value: ENV.hdr }, uRot: { value: rot }, uEnvK: { value: 1 }, tDet: { value: det } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U2); s.uniforms.uRacha = UA.uRacha;
    m.userData.sh = s;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vLp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vLp = transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLp;
      uniform sampler2D tEnv, tDet; uniform float uRot, uEnvK; uniform vec2 uRacha; varying vec3 vWp;
      vec4 tx(sampler2D t, vec2 uv) { vec2 d = uRacha / 7.0; if (dot(d, d) < 1e-9) return texture2D(t, uv);
        vec4 a = vec4(0.0); for (int i = 0; i < 5; i++) a += texture2D(t, uv + d * (float(i) / 4.0 - 0.5)); return a / 5.0; }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        diffuseColor *= tx(map, vMapUv);
      #endif
      { vec2 pl = vLp.xz;
        float n = n2(pl * ${(24 / 1820).toFixed(6)}) * 0.55 + n2(pl * ${(110 / 1820).toFixed(6)}) * 0.3 + n2(pl * 0.4) * 0.15;
        // parcelas: unas más verdes y otras de hierba seca, como en la foto del cielo
        float par = n2(floor(pl / vec2(140.0, 95.0)) * 1.7);
        vec3 seco = vec3(0.56, 0.5, 0.33), verde = vec3(0.42, 0.52, 0.26);
        diffuseColor.rgb *= mix(verde, seco, smoothstep(0.35, 0.75, par)) * 1.75 * mix(0.82, 1.12, n);
        // de cerca, briznas: la textura de hierba (1,4 m) encima, que se va con la distancia
        { float dc = length(vWp - cameraPosition), kd = 1.0 - smoothstep(5.0, 28.0, dc);
          vec3 hb = texture2D(tDet, pl / 1.4).rgb; float lh = dot(hb, vec3(0.333));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.45 + 1.1 * hb / max(lh, 0.05) * lh), kd * 0.7); }
        // junto a la carretera, la hierba corta y algo de grava en la cuneta
        float zz = vLp.z;
        float cuneta = (1.0 - smoothstep(4.4, 6.3, zz)) * step(4.0, zz) + (smoothstep(-16.6, -15.1, zz)) * (1.0 - step(-15.0, zz));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.34, 0.3) * mix(0.8, 1.1, n), cuneta * 0.6); }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { vec3 d = normalize(vWp - cameraPosition); d.y = 0.012; d = normalize(d);
          float c = cos(uRot), s = sin(uRot); d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
          vec2 u = vec2(atan(d.z, d.x) * RECIPROCAL_PI2 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * RECIPROCAL_PI + 0.5);
          vec3 hz = texture2D(tEnv, u).rgb * uEnvK;
          float f = 1.0 - exp(-max(0.0, length(vWp - cameraPosition) - 60.0) * 0.0045);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, hz, clamp(f, 0.0, 1.0)); }`);
  };
  m.customProgramCacheKey = () => 'campoA10';
  const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.name = 'campo';
  return { me, U2 };
}

// ------------------------------------------------------------------ la barrera de hormigón de la mediana y la bionda
function extruye(perfil, x0, x1) {         // perfil [[z, y], ...] cerrado, extruido a lo largo de x
  // la forma va en (−z, y) y se extruye en +z; rotateY(π/2) lleva (a, b, d) → (d, b, −a) = (x, y, z)
  const sh = new THREE.Shape(perfil.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, steps: 1, curveSegments: 4 });
  g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
  return g;
}
function mediana(S) {
  // perfil New Jersey: 0,6 m de base, 0,81 m de alto, 0,15 m arriba
  const z = W.zMediana, P = [[-0.3, 0], [-0.3, 0.075], [-0.2, 0.33], [-0.075, 0.81], [0.075, 0.81], [0.2, 0.33], [0.3, 0.075], [0.3, 0]].map(([a, b]) => [z + a, b]);
  const g = extruye(P, W.X0, W.X1); R.uvMundo(g, 1.75);
  const m = R.pbr('hormigon', { rep: [1, 1], normal: 0.8 }); m.color = new THREE.Color(0.86, 0.85, 0.82);
  const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; me.name = 'mediana';
  return me;
}
function bionda(S) {
  // perfil en W (onda doble) de 0,31 m, a 0,55–0,86 m del suelo, con 4 mm de chapa
  const z = W.zBionda, y0 = 0.55, P = [];
  const N = 24, t = 0.004;
  const sec = k => { const u = k / N, y = y0 + u * 0.31; const zz = -0.04 * Math.cos(u * Math.PI * 4) - 0.035; return [zz, y]; };
  for (let k = 0; k <= N; k++) { const [a, b] = sec(k); P.push([z + a, b]); }
  for (let k = N; k >= 0; k--) { const [a, b] = sec(k); P.push([z + a + t, b]); }
  const g = extruye(P, W.X0, W.X1);
  const m = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.9, roughness: 0.42 });
  const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; me.name = 'bionda';
  // postes en C (instanciados alrededor de la cámara: planos.js los recoloca)
  const NP = 120, pg = new THREE.BoxGeometry(0.1, 0.92, 0.06); pg.translate(0, 0.46 - 0.04, 0);
  const pm = new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: 0.85, roughness: 0.5 });
  const postes = new THREE.InstancedMesh(pg, pm, NP); postes.castShadow = true; postes.receiveShadow = true; postes.frustumCulled = false;
  postes.userData.z = z + 0.06;
  return { me, postes };
}

// ------------------------------------------------------------------ el cartel de la A10 (azul, con el número en rojo)
function cartelA10() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#1d3f8f'; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = '#ffffff'; g.lineWidth = 18; g.strokeRect(26, 26, 972, 460);
  g.fillStyle = '#d0202a'; g.fillRect(300, 150, 424, 212); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(300, 150, 424, 212);
  g.fillStyle = '#ffffff'; g.font = '700 170px InterK, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A10', 512, 262);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const G = new THREE.Group();
  const panel = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.2, 0.06, 2, 0.03), [
    new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.8, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.8, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.8, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.8, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.0 }), new THREE.MeshStandardMaterial({ color: 0x8a9094, metalness: 0.8, roughness: 0.5 })]);
  panel.position.y = 2.1; panel.castShadow = true; G.add(panel);
  for (const x of [-0.8, 0.8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.7, 12), new THREE.MeshStandardMaterial({ color: 0x8a9094, metalness: 0.85, roughness: 0.45 }));
    p.position.set(x, 1.35, -0.06); p.castShadow = true; G.add(p); }
  return G;
}

// ------------------------------------------------------------------ montaje del mundo
export async function buildMundo(S) {
  const G = new THREE.Group(); G.name = 'mundo'; S.scene.add(G);
  const ROT = S.rotHDRI ?? -0.42;
  const ENV = await R.entorno(S.renderer, S.scene, { hdri: 'hochsal_field', rotacion: ROT, intensidad: 1.0, sol: 1.0, recorte: 18, sombraTam: 34, sombraRes: 2048 });
  ENV.sol.shadow.bias = -0.00022; ENV.sol.shadow.camera.far = 110; ENV.sol.shadow.camera.updateProjectionMatrix();
  const AS = asfalto(S); G.add(AS);
  const CA = campo(S, ENV, ROT); G.add(CA.me);
  const ME = mediana(S); G.add(ME);
  const BI = bionda(S); G.add(BI.me); G.add(BI.postes);
  // las cajas de control (una cada 45,5 m, detrás de la bionda, sobre una losa), instanciadas alrededor de la cámara
  const ESC = 1.4;
  const caja = await R.objeto('utility_box_01'); caja.scale.setScalar(ESC); caja.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(caja), cs = bb.getSize(V());
  const NC = 9, cajas = new THREE.Group(); cajas.name = 'cajas';
  const partes = []; caja.traverse(o => { if (o.isMesh) partes.push([o.geometry, o.material, o.matrixWorld.clone()]); });
  const CJ = { ims: [], NC, alto: cs.y, ancho: cs.x, fondo: cs.z, centro: bb.getCenter(V()), min: bb.min.clone() };
  for (const [geo, mat, mw] of partes) { const im = new THREE.InstancedMesh(geo, mat, NC); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.mw = mw; cajas.add(im); CJ.ims.push(im); }
  const losa = new THREE.InstancedMesh(new THREE.BoxGeometry(cs.x + 0.5, 0.12, cs.z + 0.5), R.pbr('hormigon', { rep: [0.5, 0.5] }), NC); losa.castShadow = losa.receiveShadow = true; losa.frustumCulled = false;
  cajas.add(losa); CJ.losa = losa;
  G.add(cajas);
  // la grava de debajo de las bobinas (solo se ve por las ventanas de rayos X)
  const bedG = new THREE.PlaneGeometry(W.X1 - W.X0, W.carril - 0.02).rotateX(-Math.PI / 2); bedG.translate((W.X0 + W.X1) / 2, -W.hondo, W.zc);
  { const p = bedG.attributes.position, uv = bedG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.75, p.getZ(i) / 1.75); }
  const bedM = R.pbr('coast_sand_rocks_02', { rep: [1, 1] }); bedM.color = new THREE.Color(0.5, 0.48, 0.45);
  const bed = new THREE.Mesh(bedG, bedM); bed.receiveShadow = true; bed.name = 'grava'; bed.visible = false; G.add(bed);
  // el cartel de la A10
  const A10 = cartelA10(); A10.position.set(0, 0, 7.6); A10.rotation.y = -Math.PI / 2 + 0.35; G.add(A10);
  return { G, ENV, ROT, AS, CA, ME, BI, CJ, cajas, bed, A10, UA };
}

// recoloca lo que se repite (postes y cajas) alrededor de x = cx (la cámara)
export function alrededor(MU, cx) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1);
  const P = MU.BI.postes, NP = P.count, k0 = Math.floor((cx - (NP / 2) * W.pasoPoste) / W.pasoPoste);
  for (let i = 0; i < NP; i++) { m4.compose(V((k0 + i) * W.pasoPoste, 0, P.userData.z), q, s); P.setMatrixAt(i, m4); }
  P.instanceMatrix.needsUpdate = true;
  const CJ = MU.CJ, c0 = Math.floor((cx - (CJ.NC / 2) * W.pasoCaja) / W.pasoCaja);
  const qy = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2), m5 = new THREE.Matrix4();
  for (let i = 0; i < CJ.NC; i++) {
    const x = (c0 + i) * W.pasoCaja + 22.75;
    m4.compose(V(x, 0.07 - CJ.min.y, W.zCaja), qy, s);
    for (const im of CJ.ims) { m5.multiplyMatrices(m4, im.userData.mw); im.setMatrixAt(i, m5); }
    m4.compose(V(x, 0.01, W.zCaja), qy, s); CJ.losa.setMatrixAt(i, m4);
  }
  for (const im of CJ.ims) im.instanceMatrix.needsUpdate = true; CJ.losa.instanceMatrix.needsUpdate = true;
}
// la caja de control número k (su x) y la que queda más cerca de x
export const cajaX = k => k * W.pasoCaja + 22.75;
