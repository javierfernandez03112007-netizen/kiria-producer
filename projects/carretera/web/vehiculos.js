// «La carretera que carga»: LOS VEHÍCULOS. El coche es el modelo «Car Concept» de Khronos (CC BY 4.0, a partir del modelo de dominio
// público de Unity Fan), sin sus logos (llantas, pinzas, retrovisores, matrícula, neumáticos y salpicadero), con el vidrio sin
// transmisión (mucho más rápido en SwiftShader) y con un modo de RAYOS X: cada pieza tiene una gemela de «vidrio» que solo brilla en
// los bordes, y un plano que barre el coche cambia una por otra. Debajo lleva el receptor (bobina plana) y la batería en el suelo.
// El camión, el autobús y la furgoneta están hechos aquí (sin marcas): los cuatro vehículos de las pruebas de la A10.
// Ejes de cada vehículo (su grupo G): +Z adelante, +Y arriba, +X a su izquierda; el origen, en el suelo, bajo el receptor.
// En el mundo van hacia +X: G.rotation.y = π/2.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RB = (w, h, d, r = 0.05, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));

// ------------------------------------------------------------------ RAYOS X (compartido por todos los materiales)
export const XR = {
  uScan: { value: new THREE.Vector4(0, 0, 0, -1e9) },  // plano del barrido: n·p < w → se ve la gemela de vidrio
  uCol: { value: new THREE.Color(0.55, 0.8, 1.0) },
  uOp: { value: 1.0 },
};
const fantasmaMat = (k = 1) => new THREE.ShaderMaterial({
  uniforms: { uScan: XR.uScan, uCol: XR.uCol, uOp: XR.uOp, uK: { value: k } },
  vertexShader: `varying vec3 vN, vV, vWp;
    void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWp = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform vec4 uScan; uniform vec3 uCol; uniform float uOp, uK; varying vec3 vN, vV, vWp;
    void main(){ if (dot(vWp, uScan.xyz) > uScan.w) discard;
      float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
      float a = uOp * uK * (0.035 + 0.75 * pow(f, 2.6));
      gl_FragColor = vec4(uCol * a, 1.0); }`,
  blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true, side: THREE.DoubleSide, toneMapped: false,
});
// los materiales normales se recortan donde ya ha pasado el barrido
function conBarrido(m) {
  if (m.userData.barrido) return m;
  m.userData.barrido = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    s.uniforms.uScan = XR.uScan;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWpS;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWpS = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uScan; varying vec3 vWpS;')
      .replace('void main() {', 'void main() {\n  if (dot(vWpS, uScan.xyz) < uScan.w) discard;');
  };
  const k0 = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
  m.customProgramCacheKey = () => k0() + '|barrido';
  return m;
}
// añade a cada malla de G su gemela de vidrio (oculta hasta que se usan los rayos X)
export function gemelas(G, lista, k = 1) {
  const fm = fantasmaMat(k), todas = [];
  G.traverse(o => { if (o.isMesh && !o.userData.esGemela && !o.userData.sinRayos) todas.push(o); });
  for (const o of todas) {
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(conBarrido);
    const g = new THREE.Mesh(o.geometry, fm); g.userData.esGemela = true; g.visible = false; g.renderOrder = 3; g.castShadow = false; g.frustumCulled = o.frustumCulled;
    o.add(g); lista.push({ normal: o, gemela: g });
  }
}
export function modoRayos(VH, modo) {      // 'normal' | 'barrido' | 'rayos' (sin caché: hay materiales compartidos entre vehículos)
  VH._modo = modo;
  for (const p of VH.piezas) p.gemela.visible = modo !== 'normal';
  for (const p of VH.piezas) {
    const mats = Array.isArray(p.normal.material) ? p.normal.material : [p.normal.material];
    for (const m of mats) m.visible = modo !== 'rayos';
  }
}

// ------------------------------------------------------------------ RUEDAS (perfil girado: neumático con dibujo y llanta)
function perfilNeumatico(R, Ri, w, surcos = 4) {
  const pts = [], rr = Math.min(0.06, w * 0.28);
  const lado = (s) => {      // flanco: de la llanta (Ri) al hombro (R − rr), algo abombado
    const L = []; for (let k = 0; k <= 6; k++) { const u = k / 6, r = Ri + (R - rr - Ri) * u; L.push([r, s * (w / 2 - rr * 0.4 + Math.sin(u * Math.PI) * w * 0.035)]); } return L; };
  pts.push(...lado(-1));
  for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 + (k / 5) * Math.PI / 2; pts.push([R - rr + Math.cos(a) * rr, -w / 2 + rr + Math.sin(a) * rr]); }
  // la banda de rodadura con sus surcos
  const n = surcos * 2 + 1, yA = -w / 2 + rr, yB = w / 2 - rr;
  for (let k = 1; k < n; k++) {
    const y = yA + (yB - yA) * k / n, g = 0.012;
    if (k % 2 === 1) { pts.push([R, y - g]); pts.push([R - 0.011, y - g * 0.6]); pts.push([R - 0.011, y + g * 0.6]); pts.push([R, y + g]); }
  }
  for (let k = 0; k <= 5; k++) { const a = (k / 5) * Math.PI / 2; pts.push([R - rr + Math.cos(a) * rr, w / 2 - rr + Math.sin(a) * rr]); }
  pts.push(...lado(1).reverse());
  return pts.map(([r, y]) => new THREE.Vector2(r, y));
}
const MAT = {};
function mats() {
  if (MAT.goma) return MAT;
  MAT.goma = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.86, metalness: 0 });
  MAT.acero = new THREE.MeshStandardMaterial({ color: 0xb9bcbf, roughness: 0.32, metalness: 0.95 });
  MAT.aceroOsc = new THREE.MeshStandardMaterial({ color: 0x55585b, roughness: 0.45, metalness: 0.9 });
  MAT.negro = new THREE.MeshStandardMaterial({ color: 0x0d0e0f, roughness: 0.55, metalness: 0.1 });
  MAT.plastico = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.7, metalness: 0 });
  MAT.blanco = new THREE.MeshPhysicalMaterial({ color: 0xeceeee, roughness: 0.34, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
  MAT.gris = new THREE.MeshPhysicalMaterial({ color: 0xc4c8cb, roughness: 0.4, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  MAT.azul = new THREE.MeshPhysicalMaterial({ color: 0x1f3f73, roughness: 0.34, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  MAT.vidrio = new THREE.MeshPhysicalMaterial({ color: 0x0b0e11, roughness: 0.03, metalness: 0.0, transparent: true, opacity: 0.82, envMapIntensity: 1.3 });
  MAT.faro = new THREE.MeshPhysicalMaterial({ color: 0xd8dde0, roughness: 0.05, metalness: 0.6, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0.0 });
  MAT.luzLed = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(1.0, 0.97, 0.92), emissiveIntensity: 2.5, roughness: 0.2 });
  MAT.piloto = new THREE.MeshPhysicalMaterial({ color: 0x7a0a0a, roughness: 0.1, metalness: 0.1, emissive: new THREE.Color(0.6, 0.02, 0.02), emissiveIntensity: 0.4 });
  MAT.ambar = new THREE.MeshPhysicalMaterial({ color: 0xc77a10, roughness: 0.1, metalness: 0.1 });
  MAT.matricula = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 112; const g = c.getContext('2d');
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#1b3d9a'; g.fillRect(0, 0, 54, 112); g.fillStyle = '#ffffff'; g.font = '700 34px InterK, Arial';
    g.textAlign = 'center'; g.fillText('F', 27, 92); g.fillStyle = '#111'; g.font = '700 70px InterK, Arial'; g.fillText('GE-482-VT', 290, 82);
    g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(2, 2, 508, 108);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.1 }); })();
  return MAT;
}
// rueda: eje de giro = X local; R radio exterior, w ancho, lado = +1 (cara de la llanta hacia +X) o −1
function rueda(R, w, lado = 1, o = {}) {
  const M = mats(), G = new THREE.Group();
  const Ri = R * (o.llanta ?? 0.62);
  const tg = new THREE.LatheGeometry(perfilNeumatico(R, Ri, w, o.surcos ?? 4), 56); tg.rotateZ(-Math.PI / 2);
  const t = new THREE.Mesh(tg, M.goma); t.castShadow = t.receiveShadow = true; G.add(t);
  // llanta de acero (camión) o de aleación: disco hondo con buje y tuercas
  const s = lado, hw = w / 2;
  const pr = [[Ri * 0.98, -hw * 0.85], [Ri, -hw * 0.6], [Ri, hw * 0.55], [Ri * 0.97, hw * 0.78], [Ri * 0.8, hw * 0.5], [Ri * 0.55, hw * 0.35], [Ri * 0.33, hw * 0.5], [Ri * 0.2, hw * 0.62], [0.001, hw * 0.62]];
  const lg = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y * s)), 48); lg.rotateZ(-Math.PI / 2);
  const ll = new THREE.Mesh(lg, o.oscura ? M.aceroOsc : M.acero); ll.castShadow = ll.receiveShadow = true; G.add(ll);
  // agujeros de ventilación (anillo oscuro) y tuercas
  const nh = o.agujeros ?? 8;
  for (let k = 0; k < nh; k++) {
    const a = k / nh * Math.PI * 2, r = Ri * 0.68;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(Ri * 0.085, Ri * 0.085, 0.01, 12), M.negro); h.rotation.z = Math.PI / 2;
    h.position.set(s * hw * 0.43, Math.cos(a) * r, Math.sin(a) * r); G.add(h);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(Ri * 0.03, Ri * 0.03, 0.03, 6), M.aceroOsc); n.rotation.z = Math.PI / 2;
    const rn = Ri * 0.27; n.position.set(s * hw * 0.62, Math.cos(a + 0.4) * rn, Math.sin(a + 0.4) * rn); G.add(n);
  }
  return G;
}

// ------------------------------------------------------------------ EL COCHE (Car Concept de Khronos)
async function coche(S, url) {
  const gl = await new GLTFLoader().loadAsync(url);
  const parser = gl.parser, ext = gl.userData.gltfExtensions?.KHR_materials_variants, nombres = ext ? ext.variants.map(v => v.name) : [];
  const root = gl.scene.getObjectByName('BodyUnderside');
  // el color: la variante (Carmine Candy / Pearly Swirly / Torched Graphite)
  const variante = S.varianteCoche || 'Carmine Candy', iv = nombres.indexOf(variante);
  const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
  if (iv >= 0) for (const o of meshes) {
    const d = o.userData.gltfExtensions?.KHR_materials_variants; if (!d) continue;
    const mp = d.mappings.find(m => m.variants.includes(iv));
    if (mp) { o.material = await parser.getDependency('material', mp.material); }
  }
  // sin logos: el emisivo con el logo (512 × 128) y el del salpicadero fuera; la matrícula, nueva; el flanco del neumático, repintado
  const vistos = new Set(), placas = [];
  for (const o of meshes) {
    o.castShadow = true; o.receiveShadow = true;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      if (vistos.has(m)) continue; vistos.add(m);
      if (m.emissiveMap) { m.emissiveMap = null; m.emissive?.setRGB(0, 0, 0); m.needsUpdate = true; }
      if (m.name === 'License') { o.material = mats().matricula.clone(); placas.push(o); }
      if (m.name === 'Tireside' && m.map && m.map.image) {
        const im = m.map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.fillStyle = 'rgb(29,29,29)';
        const sx = im.width / 1024, sy = im.height / 1024;
        g.fillRect(0, 352 * sy, 136 * sx, 290 * sy); g.fillRect(946 * sx, 428 * sy, 78 * sx, 176 * sy);
        const t = new THREE.CanvasTexture(c); t.flipY = m.map.flipY; t.colorSpace = m.map.colorSpace; t.wrapS = m.map.wrapS; t.wrapT = m.map.wrapT;
        t.anisotropy = 8; m.map = t; m.needsUpdate = true;
      }
      if (m.transmission > 0) {      // vidrio: sin transmisión (un pase menos por fotograma), oscuro y con reflejos
        m.transmission = 0; m.transparent = true; m.opacity = 0.42; m.roughness = 0.02; m.metalness = 0; m.color?.setRGB(0.05, 0.06, 0.07);
        m.depthWrite = false; m.envMapIntensity = 1.4; m.needsUpdate = true; o.renderOrder = 2;
      }
    }
  }
  // las ruedas: a un grupo propio (con la misma matriz que la carrocería) y derechas (las de delante venían giradas 30°)
  root.updateMatrix();
  const RU = new THREE.Group(); RU.matrixAutoUpdate = false; RU.matrix.copy(root.matrix); RU.matrixWorldNeedsUpdate = true;
  const ruedas = [];
  for (const n of ['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR']) {
    const w = root.getObjectByName(n); if (!w) continue;
    w.parent.remove(w); RU.add(w); w.quaternion.identity(); w.updateMatrix();
    // la pinza de freno no gira: se saca a la carrocería en su sitio
    const pinza = w.children.find(c => /BrakePad/.test(c.name));
    ruedas.push({ w, pinza, del: /Front/.test(n) });
  }
  // la pinza: a un grupo que no gira, en la misma posición que la rueda
  for (const r of ruedas) if (r.pinza) { const g = new THREE.Group(); g.position.copy(r.w.position); RU.add(g); r.w.remove(r.pinza); g.add(r.pinza); }
  const G = new THREE.Group(), base = new THREE.Group(), cuerpo = new THREE.Group();
  G.add(base); base.add(cuerpo); cuerpo.add(root); base.add(RU);
  // origen: en el suelo, a medio camino entre los ejes (los ejes están en y_local = −1,486 y 1,314 → z = +1,486 y −1,314)
  base.position.z = -0.086;
  const Rr = 0.384;
  return { G, base, cuerpo, root, RU, ruedas, R: Rr, largo: 4.55, ancho: 2.0, alto: 1.3, frente: 2.39 - 0.086, cola: -(2.16 + 0.086), rx: 0, placas };
}

// ------------------------------------------------------------------ CAMIÓN (tractora de cabina avanzada + semirremolque de caja)
function camion() {
  const M = mats(), G = new THREE.Group(), base = new THREE.Group(), cuerpo = new THREE.Group(); G.add(base); base.add(cuerpo);
  const add = (geo, mat, x, y, z, p = cuerpo) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const Rw = 0.53, ejes = [];
  // cabina: z ∈ [0,8, 3,05], y ∈ [1,05, 3,9]
  add(RB(2.48, 2.65, 2.25, 0.12, 4), M.blanco, 0, 2.5, 1.93);
  add(RB(2.44, 0.42, 2.0, 0.08), M.blanco, 0, 3.9, 1.83);                       // techo alto
  add(RB(2.36, 1.08, 0.04, 0.02), M.vidrio, 0, 3.08, 3.06);                    // parabrisas
  add(RB(2.0, 0.62, 0.05, 0.02), M.negro, 0, 1.78, 3.065);                     // rejilla
  for (let k = 0; k < 6; k++) add(RB(1.9, 0.025, 0.02, 0.008), M.aceroOsc, 0, 1.55 + k * 0.095, 3.09);
  add(RB(2.5, 0.42, 0.32, 0.06), M.plastico, 0, 1.22, 2.95);                    // parachoques
  for (const s of [-1, 1]) {
    add(RB(0.42, 0.13, 0.05, 0.03), M.faro, s * 0.92, 1.3, 3.11);                 // faros
    add(RB(0.36, 0.03, 0.02, 0.01), M.luzLed, s * 0.92, 1.38, 3.13);             // luz de día
    add(RB(0.04, 0.95, 1.0, 0.02), M.vidrio, s * 1.245, 3.0, 2.35);              // ventanilla
    add(RB(0.05, 1.5, 0.04, 0.015), M.negro, s * 1.25, 2.3, 1.3);                // juntas de la puerta
    add(RB(0.07, 0.07, 0.38, 0.02), M.plastico, s * 1.27, 2.55, 2.4);            // manilla
    // retrovisores (brazo + carcasa)
    add(RB(0.32, 0.05, 0.05, 0.02), M.plastico, s * 1.42, 3.35, 2.95);
    add(RB(0.08, 0.52, 0.22, 0.04), M.plastico, s * 1.58, 3.15, 2.95);
    add(RB(0.03, 0.46, 0.17, 0.015), M.vidrio, s * 1.62, 3.15, 2.95);
    // escalones y guardabarros delanteros
    add(RB(0.18, 0.05, 0.55, 0.02), M.aceroOsc, s * 1.16, 0.62, 2.1);
    add(RB(0.18, 0.05, 0.55, 0.02), M.aceroOsc, s * 1.16, 0.95, 2.1);
    add(RB(0.32, 0.5, 1.25, 0.12), M.plastico, s * 1.12, 1.0, 2.1);
    // baterías del camión eléctrico, a los lados del bastidor
    add(RB(0.55, 0.62, 1.55, 0.06), M.gris, s * 0.98, 0.98, -0.25);
    add(RB(0.58, 0.05, 1.5, 0.02), M.aceroOsc, s * 0.99, 1.31, -0.25);
  }
  add(RB(2.2, 0.06, 0.2, 0.02), M.piloto, 0, 3.96, 3.0);                        // pilotos de gálibo (ámbar arriba)
  // bastidor y quinta rueda
  for (const s of [-1, 1]) add(RB(0.1, 0.3, 5.4, 0.02), M.negro, s * 0.43, 0.98, 0.15);
  add(RB(1.0, 0.1, 0.9, 0.03), M.aceroOsc, 0, 1.18, -1.4);
  add(RB(2.3, 0.3, 0.15, 0.03), M.negro, 0, 0.95, -2.55);
  ejes.push([2.15, Rw, 0.36], [-1.5, Rw, 0.4]);
  // semirremolque: caja z ∈ [−13,4, 0,2], y ∈ [1,28, 4,0]
  const sr = new THREE.Group(); cuerpo.add(sr);
  add(RB(2.55, 2.72, 13.6, 0.05, 2), M.blanco, 0, 2.64, -6.6, sr);
  for (let k = 0; k <= 26; k++) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.015, 2.6, 0.05), M.gris, s * 1.282, 2.64, 0.1 - k * 0.52, sr);   // costillas
  add(RB(2.5, 0.16, 13.5, 0.02), M.aceroOsc, 0, 1.22, -6.6, sr);               // bastidor bajo la caja
  add(RB(2.56, 0.08, 0.06, 0.02), M.aceroOsc, 0, 1.3, 0.21, sr);
  for (const s of [-1, 1]) {
    add(RB(0.05, 0.36, 6.8, 0.02), M.aceroOsc, s * 1.2, 0.78, -5.0, sr);       // protección lateral
    add(RB(0.12, 0.8, 0.12, 0.02), M.aceroOsc, s * 0.85, 0.7, -2.2, sr);        // patas de apoyo
    add(RB(0.7, 0.18, 0.06, 0.02), M.piloto, s * 0.88, 1.12, -13.43, sr);       // pilotos traseros
    add(RB(0.04, 2.55, 0.06, 0.02), M.aceroOsc, s * 0.02, 2.64, -13.42, sr);    // juntas de las puertas
    for (const y of [1.7, 2.6, 3.5]) add(RB(0.22, 0.06, 0.05, 0.02), M.aceroOsc, s * 1.15, y, -13.43, sr);   // bisagras
  }
  add(RB(2.4, 0.12, 0.1, 0.03), M.aceroOsc, 0, 0.98, -13.4, sr);                // paragolpes trasero
  add(RB(0.52, 0.12, 0.02, 0.01), M.matricula, 0, 0.8, -13.46, sr);
  ejes.push([-9.75, Rw, 0.4], [-11.05, Rw, 0.4], [-12.35, Rw, 0.4]);
  for (const s of [-1, 1]) add(RB(0.05, 0.6, 4.0, 0.03), M.plastico, s * 1.27, 0.95, -11.05, sr);   // guardabarros del remolque
  const ruedas = [];
  const RU = new THREE.Group(); base.add(RU);
  for (const [z, R, w] of ejes) for (const s of [-1, 1]) {
    const r = rueda(R, w, s, { llanta: 0.6, surcos: 4, agujeros: 10 }); r.position.set(s * (z > 0 ? 1.03 : 0.98), R, z); RU.add(r); ruedas.push({ w: r });
  }
  add(RB(0.5, 0.12, 0.02, 0.01), M.matricula, 0, 1.2, 3.12);
  return { G, base, cuerpo, RU, ruedas, R: Rw, largo: 16.6, ancho: 2.55, alto: 4.0, frente: 3.1, cola: -13.45, rx: 0.3 };
}

// ------------------------------------------------------------------ AUTOBÚS (autocar de 12 m)
function autobus() {
  const M = mats(), G = new THREE.Group(), base = new THREE.Group(), cuerpo = new THREE.Group(); G.add(base); base.add(cuerpo);
  const add = (geo, mat, x, y, z, p = cuerpo) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const Rw = 0.5;
  add(RB(2.55, 3.1, 12.0, 0.22, 4), M.blanco, 0, 1.95, 0);
  add(RB(2.5, 0.25, 11.4, 0.1), M.blanco, 0, 3.55, -0.1);                       // techo (aire acondicionado)
  add(RB(2.0, 0.2, 2.2, 0.08), M.gris, 0, 3.72, -1.0);
  for (const s of [-1, 1]) {
    add(RB(0.03, 1.25, 10.2, 0.03), M.vidrio, s * 1.276, 2.55, -0.65);           // ventanas
    for (let k = 0; k < 7; k++) add(RB(0.035, 1.25, 0.08, 0.01), M.negro, s * 1.28, 2.55, 4.0 - k * 1.55);
    add(RB(0.02, 0.32, 11.0, 0.02), M.azul, s * 1.277, 1.62, 0);                 // franja
    add(RB(0.02, 0.9, 11.6, 0.02), M.gris, s * 1.277, 0.85, 0);                  // maleteros
    for (let k = 0; k < 4; k++) add(RB(0.03, 0.03, 2.3, 0.01), M.negro, s * 1.285, 1.28, 2.2 - k * 2.6);
    add(RB(0.36, 0.14, 0.05, 0.03), M.faro, s * 0.85, 0.95, 6.0);
    add(RB(0.3, 0.03, 0.02, 0.01), M.luzLed, s * 0.85, 1.05, 6.03);
    add(RB(0.3, 0.25, 0.05, 0.03), M.piloto, s * 0.95, 1.05, -6.01);
    // retrovisores de autocar (en «orejas»)
    add(RB(0.06, 0.05, 0.6, 0.02), M.negro, s * 1.38, 3.15, 5.9);
    add(RB(0.08, 0.5, 0.2, 0.04), M.negro, s * 1.42, 2.85, 6.25);
  }
  add(RB(2.4, 1.55, 0.05, 0.05), M.vidrio, 0, 2.55, 6.0);                        // parabrisas
  add(RB(2.3, 0.9, 0.05, 0.05), M.vidrio, 0, 2.6, -6.0);                         // luna trasera
  add(RB(2.5, 0.35, 0.18, 0.06), M.plastico, 0, 0.6, 6.02);
  add(RB(2.5, 0.35, 0.18, 0.06), M.plastico, 0, 0.6, -6.02);
  add(RB(0.52, 0.12, 0.02, 0.01), M.matricula, 0, 0.55, 6.12);
  add(RB(0.52, 0.12, 0.02, 0.01), M.matricula, 0, 0.6, -6.12);
  const ruedas = [], RU = new THREE.Group(); base.add(RU);
  for (const z of [3.55, -2.9]) for (const s of [-1, 1]) { const r = rueda(Rw, 0.33, s, { llanta: 0.6, agujeros: 10 }); r.position.set(s * 1.0, Rw, z); RU.add(r); ruedas.push({ w: r }); }
  for (const z of [3.55, -2.9]) for (const s of [-1, 1]) add(RB(0.1, 0.7, 1.35, 0.25), M.negro, s * 1.24, 0.6, z);
  return { G, base, cuerpo, RU, ruedas, R: Rw, largo: 12, ancho: 2.55, alto: 3.75, frente: 6.0, cola: -6.0, rx: 0.3 };
}

// ------------------------------------------------------------------ FURGONETA
function furgoneta() {
  const M = mats(), G = new THREE.Group(), base = new THREE.Group(), cuerpo = new THREE.Group(); G.add(base); base.add(cuerpo);
  const add = (geo, mat, x, y, z, p = cuerpo) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const Rw = 0.36;
  add(RB(2.02, 2.1, 4.4, 0.16, 4), M.gris, 0, 1.45, -0.75);                      // caja de carga
  add(RB(1.98, 1.25, 1.4, 0.22, 4), M.gris, 0, 1.0, 2.05);                       // morro
  const capo = add(RB(1.96, 0.9, 1.2, 0.2, 4), M.gris, 0, 1.75, 1.75); capo.rotation.x = -0.55;
  add(RB(1.86, 0.92, 0.04, 0.05), M.vidrio, 0, 2.02, 1.86).rotation.x = -0.58;   // parabrisas
  for (const s of [-1, 1]) {
    add(RB(0.03, 0.62, 0.95, 0.04), M.vidrio, s * 1.012, 2.0, 1.15);             // ventanilla
    add(RB(0.03, 1.6, 0.03, 0.01), M.negro, s * 1.013, 1.4, 0.62);
    add(RB(0.03, 1.75, 0.03, 0.01), M.negro, s * 1.013, 1.45, -0.6);             // puerta corredera
    add(RB(0.05, 0.05, 0.2, 0.02), M.plastico, s * 1.03, 1.55, 0.4);
    add(RB(0.14, 0.24, 0.22, 0.05), M.plastico, s * 1.12, 2.0, 1.55);            // retrovisor
    add(RB(0.36, 0.12, 0.06, 0.04), M.faro, s * 0.72, 1.12, 2.73);
    add(RB(0.3, 0.025, 0.02, 0.01), M.luzLed, s * 0.72, 1.2, 2.76);
    add(RB(0.12, 0.55, 0.04, 0.03), M.piloto, s * 0.93, 1.35, -2.97);
    add(RB(0.22, 0.1, 1.0, 0.05), M.plastico, s * 0.92, 0.42, 1.95);             // pasos de rueda
    add(RB(0.22, 0.1, 1.0, 0.05), M.plastico, s * 0.92, 0.42, -1.9);
  }
  add(RB(1.4, 0.32, 0.05, 0.03), M.negro, 0, 0.88, 2.76);                         // rejilla
  add(RB(2.0, 0.26, 0.16, 0.06), M.plastico, 0, 0.55, 2.72);
  add(RB(2.0, 0.24, 0.14, 0.06), M.plastico, 0, 0.5, -2.98);
  add(RB(0.02, 1.7, 0.03, 0.01), M.negro, 0, 1.45, -2.965);
  add(RB(0.52, 0.11, 0.02, 0.01), M.matricula, 0, 0.6, 2.82);
  add(RB(0.52, 0.11, 0.02, 0.01), M.matricula, 0, 0.75, -3.07);
  const ruedas = [], RU = new THREE.Group(); base.add(RU);
  for (const z of [1.95, -1.9]) for (const s of [-1, 1]) { const r = rueda(Rw, 0.23, s, { llanta: 0.6, agujeros: 6, oscura: true }); r.position.set(s * 0.87, Rw, z); RU.add(r); ruedas.push({ w: r }); }
  return { G, base, cuerpo, RU, ruedas, R: Rw, largo: 5.9, ancho: 2.05, alto: 2.5, frente: 2.85, cola: -3.05, rx: 0 };
}

// ------------------------------------------------------------------ montaje: los cuatro, en el mundo
export async function buildVehiculos(S, raiz) {
  const url = new URL('./assets/coche/CarConcept.glb', import.meta.url).href;
  const C = await coche(S, url), T = camion(), B = autobus(), F = furgoneta();
  const todos = { coche: C, camion: T, bus: B, furgo: F };
  for (const [n, v] of Object.entries(todos)) { v.nombre = n; v.G.name = n; v.G.rotation.y = Math.PI / 2; raiz.add(v.G); v.piezas = []; v._modo = null; gemelas(v.G, v.piezas); }
  return todos;
}
// pone un vehículo: x = posición del origen (en el mundo), z del carril, s = lo recorrido (giro de las ruedas), sube = suspensión
export function pon(VH, x, z, s, o = {}) {
  VH.G.position.set(x, 0, z); VH.G.visible = o.visible ?? true;
  const ang = o.ang ?? s / VH.R;
  for (const r of VH.ruedas) r.w.rotation.x = ang;
  const b = VH.cuerpo;
  // la carrocería: un poco de vida (baches pequeños, según lo recorrido; periodo 91 m para que el bucle cuadre) y lo que sube al aligerarse
  const k = o.vida ?? 1, q = s * 2 * Math.PI / 91;
  const h = k * (0.0035 * Math.sin(q * 37) + 0.0022 * Math.sin(q * 61 + 1.3) + 0.0015 * Math.sin(q * 113 + 0.4));
  b.position.y = h + (o.sube ?? 0);
  b.rotation.x = k * (0.0012 * Math.sin(q * 43 + 0.7) + 0.0008 * Math.sin(q * 89 + 2.1));
  b.rotation.z = k * 0.001 * Math.sin(q * 53 + 1.1);
}
