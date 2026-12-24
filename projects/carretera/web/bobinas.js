// «La carretera que carga»: LO DE DENTRO. Las bobinas de cobre bajo el carril (una cada 1,75 m, a 8 cm del firme, sobre su base), la
// corriente que corre por el cobre (destellos que avanzan por el hilo), el campo magnético (lazos azules que suben por el asfalto), el
// cable de la caja de control, el receptor y la batería del coche (con sus módulos), el móvil sobre su cargador y los números en 3D.
// Colores fijos: corriente = ámbar, campo = azul, batería = verde.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { W } from './mundo.js';
import { gemelas } from './vehiculos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RB = (w, h, d, r = 0.05, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
export const COL = { corriente: new THREE.Color(1.0, 0.56, 0.16), campo: new THREE.Color(0.28, 0.66, 1.0), bateria: new THREE.Color(0.22, 1.0, 0.42) };
export const BO = { paso: 1.75, largo: 1.6, ancho: 0.72, y: -0.08, NV: 170 };
export const UB = { uT: { value: 0 } };          // reloj común de los destellos (planos.js lo pone; frecuencias enteras en el vídeo: bucle)

// ------------------------------------------------------------------ espiral plana rectangular (o redonda) como tubo
function espiral({ a, b, rc, vueltas, paso, porVuelta = 52, redonda = false }) {
  const pts = [];
  const enRect = (A, B, r, f) => {         // punto de un rectángulo redondeado (medios lados A, B; radio r) en la fracción f del perímetro
    r = Math.max(0.004, Math.min(r, A - 1e-4, B - 1e-4));
    const lx = 2 * (A - r), lz = 2 * (B - r), arco = Math.PI * r / 2, P = 2 * lx + 2 * lz + 4 * arco;
    let s = ((f % 1) + 1) % 1 * P;
    const segs = [['l', lz, [A, -B + r], [0, 1]], ['a', arco, [A - r, B - r], 0], ['l', lx, [A - r, B], [-1, 0]], ['a', arco, [-A + r, B - r], 1],
      ['l', lz, [-A, B - r], [0, -1]], ['a', arco, [-A + r, -B + r], 2], ['l', lx, [-A + r, -B], [1, 0]], ['a', arco, [A - r, -B + r], 3]];
    for (const sg of segs) {
      if (s <= sg[1] || sg === segs[segs.length - 1]) {
        if (sg[0] === 'l') return [sg[2][0] + sg[3][0] * s, sg[2][1] + sg[3][1] * s];
        const ang = sg[3] * Math.PI / 2 + (s / arco) * Math.PI / 2;
        return [sg[2][0] + Math.cos(ang) * r, sg[2][1] + Math.sin(ang) * r];
      }
      s -= sg[1];
    }
  };
  const n = Math.round(vueltas * porVuelta);
  for (let i = 0; i <= n; i++) {
    const u = i / porVuelta, d = u * paso;
    if (redonda) { const r = a - d, ang = u * Math.PI * 2; pts.push(V(Math.cos(ang) * r, 0, Math.sin(ang) * r)); }
    else { const [x, z] = enRect(a - d, b - d, rc - d, u); pts.push(V(x, 0, z)); }
  }
  return pts;
}
function tubo(pts, radio, segPorPunto = 1.6, radial = 7, cerrado = false) {
  const c = new THREE.CatmullRomCurve3(pts, cerrado, 'centripetal');
  return new THREE.TubeGeometry(c, Math.max(8, Math.round(pts.length * segPorPunto)), radio, radial, cerrado);
}
// la bobina de la carretera: espiral de 7 vueltas de cable de cobre (Litz) con sus dos salidas hacia el arcén (+z)
function geoBobina() {
  const a = BO.largo / 2, b = BO.ancho / 2, vueltas = 7, paso = 0.034, r = 0.0105;
  const pts = espiral({ a, b, rc: 0.13, vueltas, paso });
  // salida exterior: del arranque de la espiral (lado +x) hacia +z
  const p0 = pts[0], sal = [V(p0.x + 0.02, 0, p0.z - 0.06), V(p0.x + 0.06, 0, b + 0.02), V(p0.x + 0.06, 0, b + 0.16)];
  const todo = [...sal.reverse(), ...pts];
  // salida interior: sube por encima de las vueltas y sale también hacia +z
  const pf = pts[pts.length - 1];
  todo.push(V(pf.x - 0.03, 0.022, pf.z + 0.04), V(pf.x - 0.05, 0.026, b - 0.05), V(pf.x - 0.06, 0.012, b + 0.05), V(pf.x - 0.06, 0, b + 0.16));
  const g = tubo(todo, r, 1.5, 7);
  return g;
}
// el cobre: metal con un emisivo que corre por el hilo (uv.x va de una punta del tubo a la otra)
function cobreMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.96, 0.6, 0.42), metalness: 1.0, roughness: o.rough ?? 0.3 });
  const U = { uOn: { value: o.on ?? 0 }, uK: { value: o.k ?? 60 }, uVel: { value: o.vel ?? 3 }, uCol: { value: COL.corriente }, uT: UB.uT };
  m.userData.U = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying float vU; varying float vOn; ${o.inst ? 'attribute float aOn;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vU = uv.x; vOn = ${o.inst ? 'aOn' : '1.0'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uOn, uK, uVel, uT; uniform vec3 uCol; varying float vU; varying float vOn;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float on = vOn * uOn;
        float f = fract(vU * uK - uT * uVel);
        float d = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.2, 0.55, f));
        totalEmissiveRadiance += uCol * on * (0.55 + 3.2 * d); }`);
  };
  m.customProgramCacheKey = () => 'cobre' + (o.inst ? 'I' : '');
  return m;
}

// ------------------------------------------------------------------ las bobinas de la carretera (instanciadas alrededor de la cámara)
function filaBobinas() {
  const geo = geoBobina();
  const on = new THREE.InstancedBufferAttribute(new Float32Array(BO.NV), 1); geo.setAttribute('aOn', on);
  const mat = cobreMat({ inst: true, on: 1, k: 70, vel: 4 });
  const im = new THREE.InstancedMesh(geo, mat, BO.NV); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.name = 'bobinas';
  // base de cada bobina (la carcasa sobre la que va el cobre)
  const bg = RB(BO.largo + 0.06, 0.012, BO.ancho + 0.06, 0.006, 2);
  const bm = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.62, metalness: 0.15 });
  const base = new THREE.InstancedMesh(bg, bm, BO.NV); base.frustumCulled = false; base.receiveShadow = true;
  return { im, base, on, mat };
}
// x del centro de la bobina k
export const bobinaX = k => k * BO.paso + BO.paso / 2;
// pone las NV bobinas alrededor de cx; enc(x) = cuánto está encendida la bobina con centro en x (0–1)
export function ponBobinas(B, cx, enc) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), k0 = Math.floor(cx / BO.paso) - Math.floor(BO.NV * 0.3);
  for (let i = 0; i < BO.NV; i++) {
    const x = bobinaX(k0 + i);
    m4.compose(V(x, BO.y, W.zc), q, s); B.F.im.setMatrixAt(i, m4);
    m4.compose(V(x, BO.y - 0.017, W.zc), q, s); B.F.base.setMatrixAt(i, m4);
    B.F.on.array[i] = enc ? enc(x) : 0;
  }
  B.F.im.instanceMatrix.needsUpdate = true; B.F.base.instanceMatrix.needsUpdate = true; B.F.on.needsUpdate = true;
  B.k0 = k0;
}

// ------------------------------------------------------------------ LÍNEAS DE CAMPO: lazos cerrados alrededor del cobre
const campoMat = () => new THREE.ShaderMaterial({
  uniforms: { uT: UB.uT, uOp: { value: 0 }, uGrow: { value: 1 }, uCol: { value: COL.campo }, uVel: { value: 1.0 } },
  vertexShader: `varying vec2 vUv; varying vec3 vN, vV;
    void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform float uT, uOp, uGrow, uVel; uniform vec3 uCol; varying vec2 vUv; varying vec3 vN, vV;
    void main(){
      if (vUv.x > uGrow) discard;
      float f = fract(vUv.x * 5.0 - uT * uVel);
      float d = smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.35, 0.8, f));
      float c = pow(abs(dot(normalize(vN), normalize(vV))), 1.3);
      float punta = 1.0 - smoothstep(uGrow - 0.05, uGrow, vUv.x) * step(uGrow, 0.999);
      gl_FragColor = vec4(uCol * uOp * (0.45 + 1.9 * d) * (0.35 + 0.65 * c) * (0.4 + 0.6 * punta), 1.0);
    }`,
  blending: THREE.AdditiveBlending, transparent: true, depthWrite: true, depthTest: true, toneMapped: false,
});
// un lazo en 2D (h = distancia horizontal en el plano del lazo, y = altura), alrededor del haz de cobre en (h0, y0)
// sube por dentro de la bobina (h < h0) y baja por fuera; por debajo, va casi plano (la base guía el campo). Por dentro no pasa del
// centro (ri): los lazos grandes se juntan en el medio, donde el campo sube más apretado.
function lazo2D(h0, y0, r, alto, fondo, sentido = 1, n = 72) {
  const P = [], ri = Math.min(r, Math.max(0.02, h0 - 0.03));
  for (let i = 0; i < n; i++) {
    const t = i / n, a = Math.PI - sentido * t * Math.PI * 2, c = Math.cos(a);
    const h = h0 + c * (c < 0 ? ri : r); let y = Math.sin(a);
    y = y > 0 ? y0 + y * alto : y0 + y * fondo;
    P.push([h, y]);
  }
  return P;
}
// rectángulo redondeado [h0, h1] × [y0, y1] (radio rc), recorrido: sube por h0, sigue arriba hasta h1, baja por h1 y vuelve por abajo
function rrect(h0, h1, y0, y1, rc, paso = 0.012) {
  const P = [], seg = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso)); for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  const arco = (cx, cy, a0) => { const n = 7; for (let i = 0; i < n; i++) { const a = a0 - (i / n) * Math.PI / 2; P.push([cx + Math.cos(a) * rc, cy + Math.sin(a) * rc]); } };
  seg([h0, y0 + rc], [h0, y1 - rc]); arco(h0 + rc, y1 - rc, Math.PI);
  seg([h0 + rc, y1], [h1 - rc, y1]); arco(h1 - rc, y1 - rc, Math.PI / 2);
  seg([h1, y1 - rc], [h1, y0 + rc]); arco(h1 - rc, y0 + rc, 0);
  seg([h1 - rc, y0], [h0 + rc, y0]); arco(h0 + rc, y0 + rc, -Math.PI / 2);
  return P;
}
// conjunto de lazos para la bobina rectangular de la carretera (plano local: x a lo largo, z a lo ancho, y arriba). Sobre todo en planos
// x–y (se ven de cara desde el arcén): suben por el medio de la bobina y bajan por fuera de cada punta, como en los libros.
function lazosRect(o = {}) {
  const G = new THREE.Group(), mat = campoMat(), r0 = o.radio ?? 0.0055;
  const hz = BO.ancho / 2 - 0.12, hx = BO.largo / 2 - 0.12;       // centro del haz de cobre (lados largos y cortos)
  const add = (pts3) => { const m = new THREE.Mesh(tubo(pts3, r0, 1.4, 6, true), mat); m.renderOrder = -1; m.frustumCulled = false; G.add(m); };
  const y0 = o.y0 ?? BO.y, fondo = o.fondo ?? 0.03, es = o.estira ?? 1.15;
  for (const z of o.zs ?? [-0.2, 0, 0.2]) for (const s of [-1, 1]) for (const r of o.radios ?? [0.14, 0.27, 0.41, 0.55]) {
    const L = lazo2D(hx, y0, r, r * es, fondo, 1); add(L.map(([h, y]) => V(s * h, y, z)));
  }
  for (const x of o.xs ?? [-0.42, 0, 0.42]) for (const s of [-1, 1]) for (const r of o.radiosZ ?? [0.1, 0.17]) {
    const L = lazo2D(hz, y0, r, r * es, fondo, 1); add(L.map(([h, y]) => V(x, y, s * h)));
  }
  G.userData.mat = mat;
  return G;
}
// el campo ACOPLADO (con un coche encima): del cobre de la carretera sube por el medio hasta el receptor, sigue por dentro de su
// carcasa y vuelve a bajar por fuera; por abajo cierra por la base de la bobina
function lazosAcoplados(o = {}) {
  const G = new THREE.Group(), mat = campoMat(), r0 = o.radio ?? 0.005;
  const yB = o.yB ?? -0.1, yT = o.yT ?? 0.127;
  for (const z of o.zs ?? [-0.2, -0.07, 0.07, 0.2]) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
    const P = rrect(0.1 + 0.075 * j, 0.5 + 0.13 * j, yB - 0.004 * j, yT + 0.004 * j, 0.04 + 0.012 * j);
    const m = new THREE.Mesh(tubo(P.map(([h, y]) => V(s * h, y, z)), r0, 1.0, 6, true), mat); m.renderOrder = -1; m.frustumCulled = false; G.add(m);
  }
  G.userData.mat = mat;
  return G;
}
// lazos para una bobina redonda (el cargador del móvil): en planos que pasan por el eje
function lazosRedondos(o) {
  const G = new THREE.Group(), mat = campoMat();
  const n = o.n ?? 8;
  for (let i = 0; i < n; i++) {
    const ang = i / n * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
    for (const r of o.radios) {
      const L = lazo2D(o.h0, o.y0, r, r * (o.estira ?? 1.4) + (o.sube ?? 0), o.fondo ?? r * 0.25, 1);
      const m = new THREE.Mesh(tubo(L.map(([h, y]) => V(ca * h, y, sa * h)), o.radio, 1.4, 6, true), mat);
      m.renderOrder = -1; m.frustumCulled = false; m.userData.sinRayos = true; G.add(m);
    }
  }
  G.userData.mat = mat; G.userData.uVel = mat.uniforms.uVel;
  return G;
}

// ------------------------------------------------------------------ el receptor y la batería del coche (en el grupo «cuerpo» del coche)
function receptorYBateria(C) {
  const G = new THREE.Group(); G.name = 'interno';
  // receptor: bobina plana de 9 vueltas en su carcasa, bajo el suelo
  const pts = espiral({ a: 0.4, b: 0.27, rc: 0.08, vueltas: 9, paso: 0.021, porVuelta: 48 });
  const p0 = pts[0]; pts.unshift(V(p0.x + 0.03, 0, 0.32), V(p0.x + 0.04, 0, 0.45));
  const pf = pts[pts.length - 1]; pts.push(V(pf.x - 0.02, 0.016, pf.z + 0.05), V(pf.x - 0.04, 0.02, 0.3), V(pf.x - 0.04, 0.01, 0.45));
  const rcm = cobreMat({ on: 0, k: 60, vel: 4 });
  const rc = new THREE.Mesh(tubo(pts, 0.0075, 1.4, 6), rcm); rc.position.y = 0.112; rc.rotation.y = Math.PI / 2; G.add(rc);
  const caja = new THREE.Mesh(RB(0.62, 0.016, 0.9, 0.008, 2), new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.55, metalness: 0.3 }));
  caja.position.y = 0.128; G.add(caja);
  // cable del receptor a la batería (sube por delante del receptor hasta el módulo 6, que se queda)
  const cp = [V(0.0, 0.118, 0.46), V(0.0, 0.135, 0.53), V(0.0, 0.175, 0.52), V(0.0, 0.205, 0.43)];
  const cm = cobreMat({ on: 0, k: 6, vel: 2 });
  const cab = new THREE.Mesh(tubo(cp, 0.011, 6, 8), cm); G.add(cab);
  // batería: 10 módulos en fila a lo largo del suelo (de eje a eje), en su bandeja
  const B = new THREE.Group(); B.position.y = 0.155; G.add(B);
  const bandeja = new THREE.Mesh(RB(1.42, 0.022, 2.12, 0.01, 2), new THREE.MeshStandardMaterial({ color: 0x3a3e43, roughness: 0.5, metalness: 0.6 }));
  bandeja.position.set(0, 0, 0.0); B.add(bandeja);
  const mods = [];
  const caM = new THREE.MeshStandardMaterial({ color: 0x9aa1a7, roughness: 0.36, metalness: 0.85 });
  const tapa = new THREE.MeshStandardMaterial({ color: 0x5c6369, roughness: 0.4, metalness: 0.8 });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group(); g.position.set(0, 0.068, -0.9225 + i * 0.205); B.add(g);
    g.add(new THREE.Mesh(RB(1.32, 0.11, 0.185, 0.012, 2), caM));
    const lm = new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.4, metalness: 0.1, emissive: COL.bateria.clone(), emissiveIntensity: 0 });
    const luz = new THREE.Mesh(RB(1.1, 0.008, 0.05, 0.003, 1), lm); luz.position.set(0, 0.058, 0.0); g.add(luz);
    for (const x of [-0.6, 0.6]) { const t = new THREE.Mesh(RB(0.06, 0.012, 0.12, 0.003, 1), tapa); t.position.set(x, 0.06, 0); g.add(t); }
    mods.push({ g, lm, p0: g.position.clone(), s: i % 2 ? 1 : -1, i });
  }
  G.traverse(o => { if (o.isMesh) { o.userData.sinRayos = true; o.castShadow = false; o.receiveShadow = true; } });
  // campo entre la bobina de la carretera y el receptor (acoplado): lazos estirados hacia arriba hasta el receptor
  const LZ = lazosAcoplados();
  // lo que tapa el receptor visto desde arriba (la batería y la carcasa): se vuelve casi transparente mientras se explica el receptor
  const matsBat = [caM, tapa, bandeja.material, caja.material, ...mods.map(m => m.lm)];
  return { G, rc, rcm, cab, cm, B, bandeja, mods, LZ, matsBat };
}

// ------------------------------------------------------------------ el cable de la caja de control a la fila de bobinas
function cableCaja() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: UB.uT, uOn: { value: 0 }, uK: { value: 9 }, uVel: { value: 2 }, uCol: { value: COL.corriente } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uOn, uK, uVel; uniform vec3 uCol; varying vec2 vUv;
      void main(){ float f = fract(vUv.x * uK - uT * uVel); float d = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.3, 0.62, f));
        gl_FragColor = vec4(uCol * (0.16 + uOn * (0.3 + 3.0 * d)), 1.0); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
  });
  m.userData.U = m.uniforms;
  return { m, mesh: null };
}
export function ponCableCaja(B, xCaja, xBob) {      // recorrido: de la caja (detrás de la bionda) bajo el arcén hasta la salida de la bobina
  const zb = BO.ancho / 2 + 0.16;
  const pts = [V(xCaja, 0.12, W.zCaja - 0.25), V(xCaja, -0.3, W.zCaja - 0.4), V(xCaja - 0.3, -0.32, 5.0), V(xBob + 0.6, -0.3, 2.6),
    V(xBob + 0.86, -0.14, 1.0), V(xBob + 0.86, -0.08, zb + 0.06)];
  if (B.CC.mesh) { B.CC.mesh.geometry.dispose(); B.CC.mesh.parent.remove(B.CC.mesh); }
  const me = new THREE.Mesh(tubo(pts, 0.016, 20, 8), B.CC.m); me.frustumCulled = false; me.renderOrder = 6;
  B.G.add(me); B.CC.mesh = me;
  return me;
}

// ------------------------------------------------------------------ EL MÓVIL SOBRE SU CARGADOR (en una mesa de madera)
function movil() {
  const G = new THREE.Group(); G.name = 'movil';
  const mesa = new THREE.Mesh(RB(1.4, 0.04, 0.9, 0.01, 2), R.pbr('worn_planks', { rep: [1.4, 1.4], normal: 0.6 }));
  mesa.material.color = new THREE.Color(0.36, 0.27, 0.2); mesa.position.y = -0.02; mesa.receiveShadow = true; mesa.userData.sinRayos = true; G.add(mesa);
  // el cargador: un disco blanco con la cara de tela gris
  const pad = new THREE.Group(); G.add(pad);
  const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.052, 0.0085, 64), new THREE.MeshPhysicalMaterial({ color: 0xf1f1ee, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 }));
  pc.position.y = 0.0043; pc.castShadow = pc.receiveShadow = true; pad.add(pc);
  const tela = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.0012, 64), R.pbr('tela_traje', { rep: [0.3, 0.3], normal: 0.8 }));
  tela.material.color = new THREE.Color(0.42, 0.43, 0.45); tela.position.y = 0.0089; pad.add(tela);
  const led = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.001, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(0.3, 0.7, 1.0), emissiveIntensity: 3 }));
  led.position.set(0, 0.0045, 0.0515); led.rotation.x = Math.PI / 2; pad.add(led);
  const cable = new THREE.Mesh(tubo([V(0, 0.003, -0.05), V(0, 0.002, -0.09), V(0.03, 0.002, -0.2), V(0.12, 0.002, -0.33)], 0.0016, 6, 8), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.5 }));
  cable.castShadow = true; pad.add(cable);
  // el móvil, con la pantalla de carga
  const ph = new THREE.Group(); ph.position.y = 0.0095; G.add(ph);
  const cuerpo = new THREE.Mesh(RB(0.0716, 0.0078, 0.1467, 0.0085, 4), new THREE.MeshStandardMaterial({ color: 0x5f5d5a, roughness: 0.32, metalness: 0.9 }));
  cuerpo.position.y = 0.0039; cuerpo.castShadow = cuerpo.receiveShadow = true; ph.add(cuerpo);
  const c = document.createElement('canvas'); c.width = 512; c.height = 1050; const g = c.getContext('2d');
  g.fillStyle = '#05070a'; g.fillRect(0, 0, 512, 1050);
  const gr = g.createRadialGradient(256, 470, 10, 256, 470, 260); gr.addColorStop(0, 'rgba(60,220,110,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 1050);
  g.strokeStyle = '#3ee07a'; g.lineWidth = 14; g.beginPath(); g.arc(256, 470, 150, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.62); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(256, 470, 150, -Math.PI / 2 + Math.PI * 2 * 0.62, Math.PI * 1.5); g.stroke();
  g.fillStyle = '#ffffff'; g.font = '700 96px InterK, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('62 %', 256, 470);
  g.fillStyle = '#3ee07a'; g.beginPath(); g.moveTo(268, 610); g.lineTo(232, 676); g.lineTo(256, 676); g.lineTo(244, 730); g.lineTo(282, 660); g.lineTo(258, 660); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = '600 40px InterK, Arial'; g.fillText('12:41', 256, 150);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const pant = new THREE.Mesh(RB(0.0686, 0.0006, 0.1437, 0.0075, 3), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, emissive: new THREE.Color(1, 1, 1), emissiveMap: tx, emissiveIntensity: 0.9 }));
  pant.position.y = 0.0079; ph.add(pant);
  // las dos bobinas (redondas): la del cargador y la del móvil
  const b1 = new THREE.Mesh(tubo(espiral({ a: 0.022, vueltas: 9, paso: 0.0013, redonda: true, porVuelta: 48 }), 0.00055, 1.3, 5), cobreMat({ on: 0, k: 30, vel: 3, rough: 0.35 }));
  b1.position.y = 0.0058; pad.add(b1);
  const b2 = new THREE.Mesh(tubo(espiral({ a: 0.02, vueltas: 9, paso: 0.0012, redonda: true, porVuelta: 48 }), 0.0005, 1.3, 5), cobreMat({ on: 0, k: 30, vel: 3, rough: 0.35 }));
  b2.position.y = 0.0021; ph.add(b2);
  for (const b of [b1, b2]) b.userData.sinRayos = true;
  const LZ = lazosRedondos({ h0: 0.0155, y0: 0.0058, radios: [0.004, 0.0072, 0.0105], radio: 0.00028, estira: 0.6, sube: 0.008, fondo: 0.0012, n: 10 });
  G.add(LZ);
  return { G, pad, ph, b1, b2, LZ, pant };
}

// ------------------------------------------------------------------ NÚMEROS EN 3D (Inter Black, de engine/fonts)
let FUENTE3D = null;
export async function cargarFuente3D() {
  if (FUENTE3D) return FUENTE3D;
  // Inter es una fuente OTF (CFF): sus contornos van al revés que los de TrueType y, sin «reversed», los huecos del 0, la A, la D
  // o el % salen rellenos o vacíos al revés
  const L = new TTFLoader(); L.reversed = true;
  const json = await L.loadAsync(new URL('../../../engine/fonts/Inter-Black.otf', import.meta.url).href);
  FUENTE3D = new Font(json); return FUENTE3D;
}
export function texto3D(txt, o = {}) {
  const g = new TextGeometry(txt, { font: FUENTE3D, size: o.size ?? 1, depth: o.depth ?? 0.25, curveSegments: 6, bevelEnabled: true, bevelThickness: (o.size ?? 1) * 0.02, bevelSize: (o.size ?? 1) * 0.015, bevelSegments: 2 });
  g.computeBoundingBox(); const bb = g.boundingBox;
  const tx = o.alin === 'der' ? -bb.max.x : o.alin === 'izq' ? -bb.min.x : -(bb.min.x + bb.max.x) / 2;
  g.translate(tx, o.base ? -bb.min.y : -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
  const m = new THREE.Mesh(g, o.mat || new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xffffff, roughness: 0.3, metalness: 0.0, clearcoat: 0.6, emissive: new THREE.Color(o.color ?? 0xffffff), emissiveIntensity: o.emi ?? 0.25 }));
  m.castShadow = true; m.receiveShadow = true; m.userData.ancho = bb.max.x - bb.min.x; m.userData.alto = bb.max.y - bb.min.y;
  return m;
}

// ------------------------------------------------------------------ las ondas del campo que suben de la bobina del suelo a la del coche
// N contornos redondeados, horizontales, que suben de la bobina (y0, tamaño de la bobina) al receptor (y1, su tamaño) y se apagan al llegar
export function ondas(o = {}) {
  const G = new THREE.Group(), N = o.n ?? 4, L = [];
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (let i = 0; i < N; i++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uOp: { value: 0 }, uCol: { value: COL.campo.clone() }, uTam: { value: new THREE.Vector2(1, 1) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uOp; uniform vec3 uCol; uniform vec2 uTam; varying vec2 vUv;
        float sdRR(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
        void main(){ vec2 p = (vUv - 0.5) * uTam; float d = sdRR(p, uTam * 0.5 - 0.06, 0.1);
          float l = exp(-pow(d / 0.014, 2.0)) * 2.6 + 0.6 * exp(-pow(d / 0.05, 2.0)) + (d < 0.0 ? 0.07 : 0.0);
          gl_FragColor = vec4(uCol * l * uOp, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 4; m.frustumCulled = false; m.userData.sinRayos = true; G.add(m); L.push(m);
  }
  const A = o.desde ?? [BO.largo, BO.ancho, -0.07], Z = o.hasta ?? [0.8, 0.54, 0.105];
  // t: tiempo; k: intensidad (0–1)
  G.userData.pon = (t, k) => {
    G.visible = k > 0.003;
    L.forEach((m, i) => { const u = (t * (o.vel ?? 0.9) + i / N) % 1, e = u * u * (3 - 2 * u);
      const sx = A[0] + (Z[0] - A[0]) * e, sz = A[1] + (Z[1] - A[1]) * e;
      m.position.set(0, A[2] + (Z[2] - A[2]) * e, 0); m.scale.set(sx, 1, sz); m.material.uniforms.uTam.value.set(sx, sz);
      m.material.uniforms.uOp.value = k * Math.sin(Math.PI * u) ** 1.5; });
  };
  G.visible = false;
  return G;
}

// ------------------------------------------------------------------ montaje
export async function buildBobinas(S, MU, VE) {
  const G = new THREE.Group(); G.name = 'bobinas'; MU.G.add(G);
  const F = filaBobinas(); G.add(F.im); G.add(F.base);
  const B = { G, F, k0: 0 };
  // el campo de UNA bobina (frases 6 y 9) y el campo acoplado bajo el coche
  B.LZ = lazosRect({ alto: 1, estira: 1.45 }); G.add(B.LZ);
  const RX = receptorYBateria(VE.coche); VE.coche.cuerpo.add(RX.G); B.RX = RX; G.add(RX.LZ);
  B.CC = cableCaja();
  B.ON = ondas(); G.add(B.ON);
  // el móvil, lejos de la carretera (se ve solo en su plano)
  const MV = movil(); MV.G.position.set(-300, 0, 300); S.scene.add(MV.G); B.MV = MV; MV.piezas = []; gemelas(MV.G, MV.piezas);
  // números en 3D
  await cargarFuente3D();
  B.N300 = [];
  B.T = { menos70: texto3D('−70 %', { size: 0.62, depth: 0.14, color: 0x6dff9a, emi: 0.7 }), a2027: texto3D('2027', { size: 3.2, depth: 0.8, base: true, color: 0xffa13a, emi: 0.55 }) };
  for (const t of Object.values(B.T)) { t.visible = false; G.add(t); }
  // el contador de kW: un juego de cifras por número (0–300 de 10 en 10, se construyen al pedirlas)
  B.cifras = {};
  B.cifra = n => { if (!B.cifras[n]) { const m = texto3D(`${n} kW`, { size: 0.3, depth: 0.08, base: true, color: 0xffffff, emi: 0.35 }); m.visible = false; G.add(m); B.cifras[n] = m; } return B.cifras[n]; };
  return B;
}
