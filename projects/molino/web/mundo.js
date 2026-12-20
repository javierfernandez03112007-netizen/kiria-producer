// «El niño del molino»: EL MUNDO DE FUERA (Malawi, al anochecer). Cielo y luz de una foto HDRI real (Poly Haven qwantani_dusk_2,
// CC0: el resplandor violeta y rosa justo después de ponerse el sol), tierra roja de laterita, matas de hierba, la torre de cuatro
// troncos de eucalipto atados con su bici arriba (molino.js), la casa de adobe con el tejado de paja y la bombilla, el cable que
// baja del molino a la casa, el montón de chatarra y, aparte, lo que le falta (el pupitre, la lata vacía y el maíz seco).
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { buildMolino, oxido, D as DM } from './molino.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { rnd, lerp } = U;

// dónde está cada cosa (m; la torre en el origen, el molino mira a +Z)
export const W = {
  HT: 4.85,                               // altura de la plataforma de arriba de la torre
  base: 0.95, cima: 0.30,                 // medio ancho de la torre abajo y arriba
  bici: V(0, 5.2, 0.42),                  // eje de los pedales (la bici, en el plano z = 0,42; alta: los pedales no tocan el travesaño)
  casa: V(-4.4, 0, 1.6), casaRot: 0.83,  // la casa (su frente mira a +Z girado; lejos de las patas de la torre)
  chatarra: V(3.4, 0, 2.6),
  campo: V(16, 0, 14),                    // lo que le falta (frase 2)
};

// ------------------------------------------------------------------ suelo con niebla del color del horizonte del propio HDRI
function suelo(S, ENV, rot) {
  const g = new THREE.PlaneGeometry(900, 900, 1, 1).rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.6, p.getZ(i) / 2.6);
  const m = R.pbr('red_laterite_soil_stones', { rep: [1, 1], normal: 1.2 });
  m.onBeforeCompile = s => {
    s.uniforms.tEnv = { value: ENV.hdr }; s.uniforms.uRot = { value: rot }; s.uniforms.uEnvK = { value: S.scene.backgroundIntensity ?? 1 };
    m.userData.sh = s;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tEnv; uniform float uRot, uEnvK; varying vec3 vWp;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = n2(vWp.xz * 0.11) * 0.6 + n2(vWp.xz * 0.5) * 0.4;
          diffuseColor.rgb *= mix(0.72, 1.12, n);
          float lejos = smoothstep(14.0, 70.0, length(vWp.xz));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.12, 0.07) * (0.8 + 0.4 * n), lejos * 0.75); }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { vec3 d = normalize(vWp - cameraPosition); d.y = 0.015; d = normalize(d);
          float c = cos(uRot), s = sin(uRot); d = vec3(c * d.x + s * d.z, d.y, -s * d.x + c * d.z);
          vec2 u = vec2(atan(d.z, d.x) * RECIPROCAL_PI2 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * RECIPROCAL_PI + 0.5);
          vec3 hz = texture2D(tEnv, u).rgb * uEnvK;
          float f = 1.0 - exp(-max(0.0, length(vWp - cameraPosition) - 18.0) * 0.016);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, hz, clamp(f, 0.0, 1.0)); }`);
  };
  m.customProgramCacheKey = () => 'sueloMolino';
  const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.name = 'suelo';
  return me;
}

// copia instanciada de un modelo glTF de Poly Haven (cada malla del modelo → un InstancedMesh)
async function instancias(nombre, mats) {
  const o = await R.objeto(nombre); o.updateMatrixWorld(true);
  const G = new THREE.Group(), L = [];
  o.traverse(x => { if (x.isMesh) { const im = new THREE.InstancedMesh(x.geometry, x.material, mats.length); im.castShadow = true; im.receiveShadow = true; L.push([im, x.matrixWorld.clone()]); G.add(im); } });
  const m4 = new THREE.Matrix4();
  mats.forEach((M, i) => { for (const [im, local] of L) { m4.multiplyMatrices(M, local); im.setMatrixAt(i, m4); } });
  for (const [im] of L) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
  return G;
}
const matTRS = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));

// ------------------------------------------------------------------ la torre: cuatro troncos de eucalipto, travesaños y ataduras
function torre(S) {
  const G = new THREE.Group(); G.name = 'torre';
  const corteza = R.pbr('bark_bluegum', { rep: [1, 2.5], normal: 1.3 });
  const cortezaF = R.pbr('bark_bluegum', { rep: [0.6, 1.2], normal: 1.1 });
  const cuerda = new THREE.MeshStandardMaterial({ color: 0x4f4536, roughness: 0.97 });
  const piezas = [];   // { mesh, a, b } para montarla en la frase 5 (los troncos se levantan)
  const esq = (sx, sz, y) => { const k = y / W.HT; return V(sx * lerp(W.base, W.cima, k), y, sz * lerp(W.base, W.cima, k)); };
  const tronco = (a, b, r0, r1, mat, sem) => {
    // un poco torcido: puntos intermedios con desvíos pequeños
    const pts = []; for (let i = 0; i <= 4; i++) { const k = i / 4, p = a.clone().lerp(b, k); if (i > 0 && i < 4) p.add(V((rnd(sem + i) - 0.5) * 0.05, 0, (rnd(sem + i + 7) - 0.5) * 0.05)); pts.push(p); }
    const curva = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curva, 24, 1, 10, false);
    // radio que se estrecha (de r0 a r1): se escala cada anillo respecto a su centro
    const P = geo.attributes.position, nAn = 11;
    for (let j = 0; j <= 24; j++) { const c = curva.getPointAt(j / 24), r = lerp(r0, r1, j / 24) * (1 + (rnd(sem * 3 + j) - 0.5) * 0.08);
      for (let i = 0; i < nAn; i++) { const k = j * nAn + i, v = V(P.getX(k), P.getY(k), P.getZ(k)).sub(c).multiplyScalar(r); P.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z); } }
    geo.computeVertexNormals();
    // tapas
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; G.add(m);
    return m;
  };
  let sem = 1;
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const a = esq(sx, sz, -0.3), b = esq(sx, sz, W.HT + 0.06);
    piezas.push({ m: tronco(a, b, 0.075, 0.055, corteza, sem += 10), tipo: 'poste', a, b });
  }
  // travesaños horizontales (delante y detrás a lo largo de X; a los lados a lo largo de Z, menos el de arriba de atrás: ahí cuelga la rueda)
  const alturas = [1.25, 2.55, 3.75, W.HT];
  for (const y of alturas) {
    for (const sz of [1, -1]) piezas.push({ m: tronco(esq(-1.08, sz, y), esq(1.08, sz, y), 0.04, 0.036, cortezaF, sem += 10), tipo: 'trav', y });
    for (const sx of [1, -1]) if (!(y === W.HT && sx === -1)) piezas.push({ m: tronco(esq(sx, -1.08, y - 0.07), esq(sx, 1.08, y - 0.07), 0.038, 0.034, cortezaF, sem += 10), tipo: 'trav', y });
  }
  // diagonales en los cuatro lados entre el primer y el tercer travesaño
  for (const [y0, y1] of [[1.25, 2.55], [2.55, 3.75]]) {
    for (const sz of [1, -1]) piezas.push({ m: tronco(esq(-1, sz, y0), esq(1, sz, y1), 0.032, 0.03, cortezaF, sem += 10), tipo: 'diag', y: y0 });
    for (const sx of [1, -1]) piezas.push({ m: tronco(esq(sx, 1, y0 + 0.05), esq(sx, -1, y1 - 0.05), 0.032, 0.03, cortezaF, sem += 10), tipo: 'diag', y: y0 });
  }
  // ataduras de cuerda en los cruces (anillos)
  const nudo = new THREE.TorusGeometry(0.085, 0.012, 6, 16);
  for (const y of alturas) for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    for (let k = 0; k < 2; k++) { const n = new THREE.Mesh(nudo, cuerda), p = esq(sx, sz, y - 0.03 + k * 0.05); n.position.copy(p); n.rotation.set(Math.PI / 2 + (k ? 0.5 : -0.5), 0, 0.3 * sx); n.castShadow = true; G.add(n); }
  }
  // tablón de apoyo de la bici, delante de la plataforma
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.07, 0.24), R.pbr('worn_planks', { rep: [0.6, 0.3] }));
  tabla.position.set(0.27, W.HT + 0.06, 0.36); tabla.castShadow = tabla.receiveShadow = true; G.add(tabla);
  piezas.push({ m: tabla, tipo: 'tabla', y: W.HT });
  // dos tacos de madera sujetan la bici: bajo el pedalier y bajo las puntas de la horquilla (fuera del giro de las bielas y de la rueda)
  const taco = R.pbr('worn_planks', { rep: [0.3, 0.3] }), yT = W.HT + 0.095;
  for (const [x, top, w] of [[0, W.bici.y - 0.02, 0.06], [0.545, W.bici.y + 0.015, 0.07]]) {
    const h = top - yT, m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), taco); m.position.set(x, yT + h / 2, W.bici.z); m.castShadow = m.receiveShadow = true; G.add(m);
    piezas.push({ m, tipo: 'tabla', y: W.HT });
  }
  G.userData.piezas = piezas;
  return G;
}

// ------------------------------------------------------------------ la casa de adobe con tejado de paja
function casa(S) {
  const G = new THREE.Group(); G.name = 'casa';
  const AX = 4.4, AZ = 3.4, AH = 2.3, E = 0.24, CUM = 3.75;
  const adobe = R.pbr('clay_block_wall', { rep: [1, 1], normal: 1.3 });
  const revoque = R.pbr('clay_plaster', { rep: [1, 1] });
  const paja = R.pbr('thatch_roof_angled', { rep: [1, 1], normal: 1.4 });
  const uvm = (geo, m = 1.6) => R.uvMundo(geo, m);
  const caja = (w, h, d, mat, x, y, z) => { const g = uvm(new THREE.BoxGeometry(w, h, d)); const me = new THREE.Mesh(g, mat); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; G.add(me); return me; };
  // pared de delante con la ventana y la puerta (forma con agujeros extruida)
  const fr = new THREE.Shape(); fr.moveTo(-AX / 2, 0); fr.lineTo(AX / 2, 0); fr.lineTo(AX / 2, AH); fr.lineTo(-AX / 2, AH); fr.closePath();
  const ven = new THREE.Path(); ven.moveTo(0.55, 1.05); ven.lineTo(1.2, 1.05); ven.lineTo(1.2, 1.68); ven.lineTo(0.55, 1.68); ven.closePath(); fr.holes.push(ven);
  const pu = new THREE.Path(); pu.moveTo(-1.35, 0); pu.lineTo(-0.55, 0); pu.lineTo(-0.55, 1.86); pu.lineTo(-1.35, 1.86); pu.closePath(); fr.holes.push(pu);
  const gF = new THREE.ExtrudeGeometry(fr, { depth: E, bevelEnabled: false }); gF.computeVertexNormals(); uvm(gF);
  const fren = new THREE.Mesh(gF, adobe); fren.position.z = AZ / 2 - E; fren.castShadow = fren.receiveShadow = true; G.add(fren);
  caja(AX, AH, E, adobe, 0, AH / 2, -AZ / 2 + E / 2);
  caja(E, AH, AZ - 2 * E, adobe, AX / 2 - E / 2, AH / 2, 0); caja(E, AH, AZ - 2 * E, adobe, -AX / 2 + E / 2, AH / 2, 0);
  // hastiales (triángulos de adobe a los lados)
  for (const sx of [1, -1]) {
    const t = new THREE.Shape(); t.moveTo(-AZ / 2, 0); t.lineTo(AZ / 2, 0); t.lineTo(0, CUM - AH); t.closePath();
    const g = new THREE.ExtrudeGeometry(t, { depth: E, bevelEnabled: false }); g.computeVertexNormals(); uvm(g);
    const me = new THREE.Mesh(g, adobe); me.rotation.y = Math.PI / 2; me.position.set(sx * (AX / 2) - (sx > 0 ? E : 0), AH, 0); me.castShadow = me.receiveShadow = true; G.add(me);
  }
  // dentro: revoque claro en las paredes, suelo de tierra, una mesita y una olla (se ven por la ventana y la puerta con la luz)
  caja(AX - 2 * E - 0.02, AH, 0.02, revoque, 0, AH / 2, -AZ / 2 + E + 0.011);
  caja(0.02, AH, AZ - 2 * E, revoque, -AX / 2 + E + 0.011, AH / 2, 0); caja(0.02, AH, AZ - 2 * E, revoque, AX / 2 - E - 0.011, AH / 2, 0);
  const sueloIn = caja(AX - 2 * E, 0.02, AZ - 2 * E, R.pbr('red_laterite_soil_stones', { rep: [1, 1] }), 0, 0.01, 0);
  // marco de la ventana y contraventana de madera abierta; cortina en la puerta
  const madera = R.pbr('worn_planks', { rep: [0.5, 0.5] });
  for (const [w, h, x, y] of [[0.7, 0.06, 0.875, 1.05], [0.7, 0.06, 0.875, 1.68], [0.06, 0.66, 0.55, 1.365], [0.06, 0.66, 1.2, 1.365]]) caja(w, h, 0.07, madera, x, y, AZ / 2 + 0.01);
  const contra = caja(0.62, 0.6, 0.035, madera, 1.55, 1.365, AZ / 2 + 0.3); contra.rotation.y = -1.1;
  const cortina = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.6, 12, 1), new THREE.MeshStandardMaterial({ color: 0x6b3b2a, roughness: 0.95, side: THREE.DoubleSide }));
  { const p = cortina.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * 0.025); cortina.geometry.computeVertexNormals(); }
  cortina.position.set(-0.95, 1.06, AZ / 2 - E - 0.05); cortina.castShadow = true; G.add(cortina);
  // tejado de paja a dos aguas con alero (dos losas gruesas) y la cumbrera
  const ang = Math.atan2(CUM - AH, AZ / 2), larg = Math.hypot(CUM - AH, AZ / 2) + 0.55;
  for (const sz of [1, -1]) {
    const g = R.uvMundo(new THREE.BoxGeometry(AX + 0.9, 0.2, larg), 1.4);   // la paja corre a lo largo de la caída (z)
    const me = new THREE.Mesh(g, paja); me.rotation.x = sz * ang; me.position.set(0, (CUM + AH) / 2 + 0.06, sz * (AZ / 4 + 0.22)); me.castShadow = me.receiveShadow = true; G.add(me);
  }
  const cumbre = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, AX + 0.9, 10).rotateZ(Math.PI / 2), paja); cumbre.position.y = CUM + 0.12; cumbre.castShadow = true; G.add(cumbre);
  // la bombilla colgando de una viga, con su cable; la luz (con sombras: sale por la ventana y por la puerta)
  const viga = caja(AX - 2 * E, 0.09, 0.09, madera, 0, AH + 0.05, 0.2);
  const luz = new THREE.PointLight(0xffa860, 0, 0, 2); luz.position.set(0.55, 1.78, 0.45); luz.castShadow = true;
  luz.shadow.mapSize.set(512, 512); luz.shadow.bias = -0.002; luz.shadow.radius = 4; luz.shadow.camera.near = 0.05; G.add(luz);
  const bomb = new THREE.Group(); bomb.position.copy(luz.position).add(V(0, 0.06, 0)); G.add(bomb);
  const cableB = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, AH + 0.05 - bomb.position.y, 6), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 }));
  cableB.position.set(bomb.position.x, (AH + 0.05 + bomb.position.y) / 2, bomb.position.z); G.add(cableB);
  const vidrio = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.15, emissive: 0xffa04a, emissiveIntensity: 0 });
  const globo = new THREE.Mesh(U.torno([[0.0, 0.0], [0.018, 0.004], [0.03, 0.022], [0.032, 0.045], [0.022, 0.07], [0.014, 0.085], [0.014, 0.1], [0.0, 0.1]], 24).rotateX(Math.PI / 2), vidrio);
  globo.position.y = -0.1; bomb.add(globo);
  const casq = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xc8b48a, metalness: 1, roughness: 0.35 })); casq.position.y = 0.005; bomb.add(casq);
  G.userData = { luz, vidrio, globo, AX, AZ, AH, CUM, ventana: V(0.875, 1.365, AZ / 2), puerta: V(-0.95, 0.93, AZ / 2) };
  return G;
}

// ------------------------------------------------------------------ hilos de viento (líneas blancas finas que corren hacia las aspas)
function viento(S, c) {
  const G = new THREE.Group(); G.name = 'viento';
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uOp: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uOp; uniform float uFase; varying vec2 vUv;
      void main(){ float x = fract(vUv.x * 2.2 - uT * 0.55 + uFase);
        float a = smoothstep(0.0, 0.25, x) * (1.0 - smoothstep(0.32, 0.6, x)) * smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
        gl_FragColor = vec4(vec3(0.85, 0.92, 1.0) * a * uOp, 1.0); }`,
  });
  const L = [];
  for (let i = 0; i < 22; i++) {
    const a = rnd(i * 3.1) * Math.PI * 2, r = 0.25 + rnd(i * 5.3) * 1.05, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
    const pts = [V(x + 0.3, y + 0.1, c.z + 6.5), V(x + 0.1, y, c.z + 2.5), V(x, y, c.z + 0.5)];
    for (let k = 1; k <= 3; k++) { const b = a - k * 0.55, rr = r * (1 + k * 0.08); pts.push(V(c.x + Math.cos(b) * rr, c.y + Math.sin(b) * rr, c.z - k * 1.1)); }
    const m = mat.clone(); m.uniforms = { uT: mat.uniforms.uT, uOp: mat.uniforms.uOp, uFase: { value: rnd(i * 9.7) } };
    const me = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0045 + rnd(i) * 0.003, 4, false), m);
    me.frustumCulled = false; G.add(me); L.push(me);
  }
  G.userData = { mat, L };
  return G;
}

// ------------------------------------------------------------------ montaje del mundo
export async function buildMundo(S) {
  const G = new THREE.Group(); G.name = 'mundo'; S.scene.add(G);
  const ROT = S.rotHDRI ?? 2.2;
  const ENV = await R.entorno(S.renderer, S.scene, { hdri: 'qwantani_dusk_2', rotacion: ROT, intensidad: 1.0, sol: 1.0, recorte: 6, sombraTam: 40, sombraRes: 2048 });
  ENV.sol.shadow.bias = -0.0006;
  G.add(suelo(S, ENV, ROT));
  // la torre y la máquina
  const T = torre(S); G.add(T);
  const Mq = buildMolino(S); Mq.G.position.copy(W.bici); G.add(Mq.G);
  // la casa
  const C = casa(S); C.position.copy(W.casa); C.rotation.y = W.casaRot; G.add(C);
  // el cable: del borne de la dinamo, por el cuadro y el poste de delante a la izquierda, hasta el alero de la casa y la ventana
  Mq.G.updateMatrixWorld(true); C.updateMatrixWorld(true);
  const borne = Mq.borne(), bajo = Mq.G.localToWorld(V(-0.05, 0.02, -0.03));
  const poste = (y) => { const k = y / W.HT; return V(-lerp(W.base, W.cima, k) - 0.07, y, lerp(W.base, W.cima, k) + 0.02); };
  const alero = C.localToWorld(V(C.userData.AX / 2 - 0.1, C.userData.AH + 0.02, C.userData.AZ / 2 + 0.05));
  const ventanaIn = C.localToWorld(V(0.75, 1.62, C.userData.AZ / 2 - 0.3));
  const pc = [borne, bajo, poste(W.HT - 0.15), poste(3.2), poste(2.35), poste(2.2).add(V(-0.2, -0.05, -0.05))];
  for (let k = 1; k <= 5; k++) { const p = poste(2.2).lerp(alero, k / 6); p.y -= Math.sin(k / 6 * Math.PI) * 0.32; pc.push(p); }
  pc.push(alero, ventanaIn);
  const curvaCable = new THREE.CatmullRomCurve3(pc, false, 'centripetal');
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curvaCable, 240, 0.0042, 6, false), new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.55 }));
  cable.castShadow = true; G.add(cable);
  // electrones (puntos mates) que corren por el cable
  const NE = 140, elec = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0062, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }), NE);
  elec.frustumCulled = false; elec.visible = false; G.add(elec);
  // la chatarra (modelos escaneados de Poly Haven) junto a la torre
  const Ch = new THREE.Group(); Ch.position.copy(W.chatarra); G.add(Ch);
  const pon = async (n, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { const o = await R.objeto(n); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); Ch.add(o); return o; };
  await Promise.all([
    pon('rusted_wheel_rim_01', 0.1, 0.18, 0.2, 0.3, 1, 1.25, 0.1), pon('rusted_wheel_rim_02', -0.6, 0.12, -0.3, 1.2, 1, 1.45, 0.0),
    pon('old_tyre', 0.7, 0.05, -0.5, 0.4, 1, 0.1, 0), pon('barrel_03', -1.2, 0, 0.6, 0.6, 0.9, 0, 0), pon('can_rusted', 0.9, 0, 0.6, 2.0, 1, 1.5708, 0),
    pon('metal_jerrycan', -0.3, 0, 0.9, 0.9, 1, 0, 0), pon('oil_tin', 1.2, 0, 0.1, 0.2, 1, 0, 0),
  ]);
  // hierba seca y matorrales alrededor (instanciados), sin tapar la torre ni la casa
  const libre = (x, z) => Math.hypot(x, z) > 2.2 && Math.hypot(x - W.casa.x, z - W.casa.z) > 3.4 && Math.hypot(x - W.chatarra.x, z - W.chatarra.z) > 1.8;
  // (la hierba de Poly Haven pesa mucho: 7.800 triángulos por mata) → pocas matas, sin sombras, en 6 sectores para que la cámara solo
  // pinte las que ve
  const sect = [[], [], [], [], [], []];
  for (let i = 0, n = 0; n < 84 && i < 3000; i++) {
    const a = rnd(i * 1.7) * Math.PI * 2, r = 2 + Math.pow(rnd(i * 2.9), 0.8) * 20, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!libre(x, z)) continue; n++;
    sect[Math.floor(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 3)) % 6].push(matTRS(x, 0, z, rnd(i * 4.1) * 6.28, 0.8 + rnd(i * 5.3) * 0.8));
  }
  const mB = []; for (let i = 0; mB.length < 8 && i < 400; i++) { const a = rnd(i * 7.7) * Math.PI * 2, r = 6 + rnd(i * 8.9) * 18, x = Math.cos(a) * r, z = Math.sin(a) * r; if (libre(x, z)) mB.push(matTRS(x, 0, z, rnd(i) * 6.28, 0.7 + rnd(i * 3) * 0.5)); }
  const grupos = await Promise.all([...sect.map(L => instancias('grass_medium_02', L)), instancias('wild_rooibos_bush', mB)]);
  const mato = grupos.pop(), hierba = new THREE.Group(), hierba2 = new THREE.Group();
  grupos.forEach(g => hierba.add(g));
  for (const g of [hierba, mato]) g.traverse(x => { if (x.isMesh) { x.castShadow = false; } });
  // la hierba, seca (amarillenta) como en la estación seca
  hierba.traverse(x => { if (x.isMesh) { x.material = x.material.clone(); x.material.color = new THREE.Color(1.0, 0.8, 0.52); } });
  G.add(hierba, hierba2, mato);
  // el chico (de espaldas, al pie de la torre, mirando arriba)
  let chico = null;
  try {
    await R.cargarCuerpos(['hombre']);
    chico = R.curioso({ cuerpo: 'hombre', seed: 4, piel: 0x4a3326, pelo: 0x0c0b0a, arriba: 0x7a6a52, abajo: 0x3c4148, zapatos: 0x2a2622, manga: 'corta', abrigo: false, movil: false });
    chico.posar('depie'); chico.G.scale.setScalar(0.86); chico.G.position.set(1.4, 0, 3.6); chico.G.rotation.y = Math.atan2(-1.4, -3.6);
    try { chico.girar('head', window.CABEZA ?? -0.7, 0, 0); chico.girar('neck01', (window.CABEZA ?? -0.7) * 0.5, 0, 0); } catch (e) { console.error('ERROR cabeza', e); }
    G.add(chico.G);
  } catch (e) { console.error('ERROR chico', e); }
  // viento
  const VI = viento(S, W.bici.clone().add(V(0, 0, DM.zBuje + 0.05))); G.add(VI);
  return { G, ENV, T, Mq, C, cable, curvaCable, elec, NE, Ch, chico, VI, hierba, hierba2, mato };
}
