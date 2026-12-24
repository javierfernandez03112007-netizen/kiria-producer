// Las 4 VÁLVULAS de «4 tipos de válvulas» (ficha de Adrián, VIERNES 25) y la BIFURCACIÓN COLECTORA (genéricas, sin marcas).
// Marco de cada una: origen en su centro, el tubo por la X local (el agua va hacia +X), arriba +Y (palanca, maneral, volante,
// husillo). Metros reales: tubo de Ø 0,11 m; bridas de empalme en x = ±0,25 (ahí empalma la escena su tubería).
//
//   crearValvulas(opts) → { mariposa, bola, asiento, clapeta, colectora, update(t) }
//   cada una → { grupo, set(k), rayos(x), agua(f), P }          (colectora: set(kA, kB) y agua(fA, fB))
//     set(k)    0 cerrada → 1 abierta (continuo):
//               · mariposa: el disco y la palanca giran 90° (k = 0: palanca cruzada al tubo, por +Z; k = 1: a lo largo, por +X)
//               · bola: k = 1 maneral por +X (en la dirección del tubo) y agujero alineado; k = 0 maneral por −Z, cruzado
//               · asiento: el volante da k·4 vueltas y sube con el husillo k·0,04 m; el obturador se separa del asiento
//               · clapeta: la chapeta gira en su bisagra de 0° a 70°, hacia +X
//               · colectora: las clapetas de sus dos entradas, A (por +Z) y B (por −Z)
//     rayos(x)  0 opaca → 1 el cuerpo y los tramos de tubo se vuelven transparentes (≈ 0,22) con borde cian; el mecanismo de
//               dentro es siempre opaco. Cuerpo con renderOrder 10; flechas 30; anillos de choque 31.
//     agua(f)   flechas azules por el eje, dentro del tubo, en el sentido de f (f ∈ [−1, 1]; 0 = no se ven). Si el paso está
//               cerrado para ese sentido, las flechas llegan al cierre, CHOCAN (un anillo cian) y REBOTAN hacia atrás.
//               Clapeta: con f < 0 el agua viene desde +X y choca contra la chapeta (un solo sentido).
//               Colectora: agua(fA, fB); positivo = entra por esa entrada hacia la salida (+X); negativo = el agua de
//               dentro intenta salir por esa entrada y choca contra su clapeta. La salida lleva lo que entra.
//     P         puntos para rótulos, en coordenadas del grupo (los que se mueven se actualizan en set).
//   update(t)   mueve las flechas (t = segundos de vídeo; determinista).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const fr = x => x - Math.floor(x);

export const VT = { RT: 0.055, RI: 0.047, XB: 0.25, RBR: 0.092 };   // tubo (radio exterior, interior), bridas (x, radio)
const { RT, RI, XB, RBR } = VT;

// ---------------------------------------------------------------------------------------------------------- geometría
const ejeX = g => g.rotateZ(-Math.PI / 2);                                   // cilindro de three (eje Y) → eje X
const cilX = (r, x0, x1, seg = 36, abierto = true) =>
  ejeX(new THREE.CylinderGeometry(r, r, Math.abs(x1 - x0), seg, 1, abierto)).translate((x0 + x1) / 2, 0, 0);
function aroX(ri, re, x, e, seg = 40) {          // anillo grueso con el eje por X (bridas, cuerpo «wafer», racores)
  return mergeGeometries([
    cilX(re, x - e / 2, x + e / 2, seg), cilX(ri, x - e / 2, x + e / 2, seg),
    new THREE.RingGeometry(ri, re, seg).rotateY(Math.PI / 2).translate(x + e / 2, 0, 0),
    new THREE.RingGeometry(ri, re, seg).rotateY(-Math.PI / 2).translate(x - e / 2, 0, 0),
  ]);
}
function pernosX(x, rc, n, largo, rh = 0.0075) {   // tornillos (hexágonos) alrededor del eje X
  const gs = [];
  for (let i = 0; i < n; i++) { const a = (i + 0.5) * TAU / n; gs.push(ejeX(new THREE.CylinderGeometry(rh, rh, largo, 6)).translate(x, rc * Math.cos(a), rc * Math.sin(a))); }
  return mergeGeometries(gs);
}
function pernosY(y, rc, n, largo, rh = 0.0065) {   // tornillos verticales (tapas)
  const gs = [];
  for (let i = 0; i < n; i++) { const a = (i + 0.5) * TAU / n; gs.push(new THREE.CylinderGeometry(rh, rh, largo, 6).translate(rc * Math.cos(a), y, rc * Math.sin(a))); }
  return mergeGeometries(gs);
}
const brida = (x, e = 0.018) => mergeGeometries([aroX(RT, RBR, x, e), pernosX(x, 0.074, 6, e + 0.012)]);
const bridaDoble = x => mergeGeometries([aroX(RT, RBR, x, 0.032), pernosX(x, 0.074, 6, 0.046)]);
class Helice extends THREE.Curve {                 // la rosca del husillo
  constructor(r, y0, y1, vueltas) { super(); this.r = r; this.y0 = y0; this.y1 = y1; this.v = vueltas; }
  getPoint(t, o = new THREE.Vector3()) { const a = t * this.v * TAU; return o.set(this.r * Math.cos(a), mx(this.y0, this.y1, t), this.r * Math.sin(a)); }
}

// ---------------------------------------------------------------------------------------------------------- materiales
function casco(color, metalness, roughness) {      // el cuerpo: se vuelve transparente con borde cian («rayos X»)
  const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: true, opacity: 1, side: THREE.DoubleSide });
  const rim = { value: 0 };
  m.userData.rim = rim;
  m.onBeforeCompile = sh => {
    sh.uniforms.uRim = rim;
    sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float rimF = pow( 1.0 - abs( dot( normal, normalize( vViewPosition ) ) ), 2.2 );
      totalEmissiveRadiance += vec3( 0.32, 0.86, 1.0 ) * rimF * uRim * 1.3;
      diffuseColor.a = clamp( diffuseColor.a + rimF * uRim * 0.55, 0.0, 1.0 );`);
  };
  m.customProgramCacheKey = () => 'valvula-casco-rayos';
  return m;
}
function internos() {
  return {
    laton: new THREE.MeshStandardMaterial({ color: 0xd8a55c, metalness: 1, roughness: 0.27 }),
    latonO: new THREE.MeshStandardMaterial({ color: 0x9e703c, metalness: 1, roughness: 0.38, side: THREE.DoubleSide }),
    cromo: new THREE.MeshStandardMaterial({ color: 0xe6e9ed, metalness: 1, roughness: 0.12 }),
    agujero: new THREE.MeshStandardMaterial({ color: 0x2e3338, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }),
    goma: new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.85 }),
    ptfe: new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: 0.55 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xcdd1d6, metalness: 1, roughness: 0.3 }),
    amarillo: new THREE.MeshPhysicalMaterial({ color: 0xf4bd10, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    rojoV: new THREE.MeshPhysicalMaterial({ color: 0xc81f19, roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.25 }),
  };
}

// ---------------------------------------------------------------------------------------------------------- el agua
const GEO_FLECHA = mergeGeometries([
  new THREE.ConeGeometry(0.0165, 0.032, 16).translate(0, 0.028, 0),
  new THREE.CylinderGeometry(0.006, 0.006, 0.036, 10).translate(0, -0.006, 0),
]);
const GEO_CHOQUE = new THREE.TorusGeometry(0.022, 0.0032, 6, 32);   // en el plano XY (eje Z)
const MAT_FLECHA = new THREE.MeshBasicMaterial({ color: 0x3fd0ff, transparent: true, opacity: 0.96, depthWrite: false, toneMapped: false, fog: false });
const MAT_CHOQUE = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending });
function paramCercano(curva, p) {
  let best = 0, dmin = Infinity; const q = new THREE.Vector3();
  for (let i = 0; i <= 600; i++) { curva.getPointAt(i / 600, q); const d = q.distanceToSquared(p); if (d < dmin) { dmin = d; best = i / 600; } }
  return best;
}
// flechas por una curva (en coordenadas de la válvula). cierre = { pos, neg }: dónde choca el agua si va hacia +X (pos) o
// hacia −X (neg) y el paso está cerrado. apertura(dir) → 0 (cerrado para ese sentido) … 1 (abierto).
function flechas(curva, cierre, apertura, vis = () => 1) {
  const L = curva.getLength(), n = Math.max(4, Math.round(L / 0.068));
  const sbP = paramCercano(curva, cierre.pos), sbN = paramCercano(curva, cierre.neg ?? cierre.pos);
  const mesh = new THREE.InstancedMesh(GEO_FLECHA, MAT_FLECHA, n), choque = new THREE.InstancedMesh(GEO_CHOQUE, MAT_CHOQUE, n);
  for (const k of [mesh, choque]) { k.frustumCulled = false; k.castShadow = false; k.receiveShadow = false; }
  mesh.renderOrder = 30; choque.renderOrder = 31;
  const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(0, 0, 0), tg = V(0, 0, 0), sc = V(1, 1, 1);
  const Y = V(0, 1, 0), Z = V(0, 0, 1), VEL = 0.26, REB = 0.05, PUNTA = 0.03;
  for (let i = 0; i < n; i++) { choque.setColorAt(i, col.setRGB(0, 0, 0)); choque.setMatrixAt(i, m4.makeScale(1e-4, 1e-4, 1e-4)); }
  let f = 0;
  function poner(i, s, dir, e) {
    curva.getPointAt(cl(s), p); curva.getTangentAt(cl(s), tg).multiplyScalar(dir).normalize();
    q.setFromUnitVectors(Y, tg); const k = Math.max(e, 1e-4); sc.set(k, k, k);
    mesh.setMatrixAt(i, m4.compose(p, q, sc));
  }
  function update(t) {
    const A = ss(0.02, 0.25, Math.abs(f)) * vis(), dir = f < 0 ? -1 : 1, g = cl(apertura(dir));   // solo se ven con rayos
    mesh.visible = choque.visible = A > 0.001;
    if (!mesh.visible) return;
    const vel = VEL * (0.6 + 0.4 * Math.abs(f));
    for (let i = 0; i < n; i++) {
      let anillo = 0;
      if (fr(i * 0.618034 + 0.137) < g) {                       // pasa: recorre todo el tubo
        const u = fr(t * vel / L + i / n), s = dir > 0 ? u : 1 - u;
        poner(i, s, dir, A * ss(0, PUNTA / L, s) * ss(1, 1 - PUNTA / L, s));
      } else {                                                   // cerrado: llega al cierre, choca y rebota
        const sb = dir > 0 ? sbP : sbN, s0 = dir > 0 ? 0 : 1, Lb = Math.max(0.03, Math.abs(sb - s0) * L), ciclo = Lb + REB * 1.4;
        const u = fr(t * vel / ciclo + i / n), a = Lb / ciclo;
        if (u < a) {
          const d = (u / a) * Lb;
          poner(i, s0 + dir * d / L, dir, A * ss(0, PUNTA, d) * (1 + 0.25 * ss(Lb - 0.012, Lb, d)));
        } else {
          const b = (u - a) / (1 - a), atras = REB * Math.sin(b * Math.PI / 2);
          poner(i, sb - dir * atras / L, -dir, A * (1 - b) * 1.15);
          anillo = A * (1 - b);
          curva.getPointAt(sb, p); curva.getTangentAt(sb, tg).normalize();
          q.setFromUnitVectors(Z, tg); const k = 0.55 + 1.25 * b; sc.set(k, k, k);
          choque.setMatrixAt(i, m4.compose(p, q, sc));
        }
      }
      choque.setColorAt(i, col.setRGB(0.35 * anillo, 0.9 * anillo, 1.0 * anillo));
      if (anillo === 0) choque.setMatrixAt(i, m4.makeScale(1e-4, 1e-4, 1e-4));
    }
    mesh.instanceMatrix.needsUpdate = true; choque.instanceMatrix.needsUpdate = true; choque.instanceColor.needsUpdate = true;
  }
  const sis = { mesh, choque, update, agua: x => { f = cl(x, -1, 1); }, get f() { return f; } };
  update(0);
  return sis;
}

// ---------------------------------------------------------------------------------------------------------- base común
function base(nombre) {
  const grupo = new THREE.Group(); grupo.name = 'valvula_' + nombre;
  const rojo = casco(0xab1e18, 0.25, 0.5), inox = casco(0xc2c7cd, 0.88, 0.3);
  const cascos = [], sistemas = [];
  let xr = 0;
  const add = (par, geo, m, esCasco) => {
    const k = new THREE.Mesh(geo, m); k.castShadow = true; k.receiveShadow = true;
    if (esCasco) { k.renderOrder = 10; cascos.push(k); }
    par.add(k); return k;
  };
  const C = (geo, m = rojo, par = grupo) => add(par, geo, m, true);
  const I = (geo, m, par = grupo) => add(par, geo, m, false);
  const rayos = x => {
    x = cl(x); xr = x;
    for (const m of [rojo, inox]) { m.opacity = mx(1, 0.22, x); m.depthWrite = x < 0.02; m.userData.rim.value = x; }
    for (const k of cascos) k.castShadow = x < 0.5;
  };
  const conAgua = s => { grupo.add(s.mesh, s.choque); sistemas.push(s); return s; };
  const vis = () => ss(0.02, 0.5, xr);
  return { grupo, rojo, inox, C, I, rayos, conAgua, vis, update: t => { for (const s of sistemas) s.update(t); } };
}
// los dos tramos de tubo (inox) con sus bridas: del cuerpo (± xc, brida doble) a la brida de empalme (± XB)
function tramos(b, xc, xCuello = null) {
  for (const s of [-1, 1]) {
    if (xCuello !== null) b.C(cilX(RT + 0.004, s * xCuello, s * xc, 36, true));
    b.C(bridaDoble(s * xc));
    b.C(cilX(RT, s * (xc + 0.016), s * XB), b.inox);
    b.C(brida(s * (XB - 0.009)));
  }
}
const recta = () => new THREE.LineCurve3(V(-XB + 0.012, 0, 0), V(XB - 0.012, 0, 0));

// ---------------------------------------------------------------------------------------------------------- MARIPOSA
function hacerMariposa(M) {
  const b = base('mariposa');
  b.C(aroX(RI, 0.079, 0, 0.056, 48));                                                   // el cuerpo «wafer»
  b.C(new THREE.CylinderGeometry(0.021, 0.025, 0.05, 24).translate(0, 0.1, 0));        // cuello (y 0,075 → 0,125)
  b.C(new THREE.BoxGeometry(0.074, 0.012, 0.074).translate(0, 0.131, 0));              // plato de arriba
  b.C(new THREE.CylinderGeometry(0.017, 0.02, 0.026, 20).translate(0, -0.09, 0));      // tetón de abajo
  b.C(new THREE.RingGeometry(0.046, 0.064, 24, 1, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0.1375, 0)); // sector de 90°
  b.C(mergeGeometries([aroX(RT, RBR, -0.037, 0.018), aroX(RT, RBR, 0.037, 0.018), pernosX(0, 0.085, 6, 0.112, 0.0052)])); // bridas y espárragos
  for (const s of [-1, 1]) { b.C(cilX(RT, s * 0.046, s * XB), b.inox); b.C(brida(s * (XB - 0.009))); }
  // el DISCO con su eje y la PALANCA amarilla: giran juntos
  const GIRO = new THREE.Group(); b.grupo.add(GIRO);
  b.I(ejeX(new THREE.CylinderGeometry(0.0455, 0.0455, 0.0085, 48)), M.laton, GIRO);
  b.I(new THREE.CylinderGeometry(0.011, 0.011, 0.091, 16), M.laton, GIRO);             // el cubo del disco
  b.I(new THREE.CylinderGeometry(0.0062, 0.0062, 0.25, 12).translate(0, 0.03, 0), M.cromo, GIRO);   // el eje (y −0,095 → 0,155)
  b.I(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 20).translate(0, 0.15, 0), M.amarillo, GIRO);
  b.I(new THREE.BoxGeometry(0.024, 0.011, 0.16).translate(0, 0.15, 0.085), M.amarillo, GIRO);
  b.I(new THREE.CapsuleGeometry(0.0125, 0.055, 4, 12).rotateX(Math.PI / 2).translate(0, 0.15, 0.185), M.amarillo, GIRO);
  let k = 0;
  const ag = b.conAgua(flechas(recta(), { pos: V(-0.008, 0, 0), neg: V(0.008, 0, 0) }, () => ss(0.08, 0.5, k), b.vis));
  const P = { disco: V(0, 0, 0), eje: V(0, 0.15, 0), palanca: V(0, 0.15, 0.21), entrada: V(-XB, 0, 0), salida: V(XB, 0, 0) };
  const set = x => { k = cl(x); const a = k * Math.PI / 2; GIRO.rotation.y = a; P.palanca.set(0.21 * Math.sin(a), 0.15, 0.21 * Math.cos(a)); };
  set(0);
  return { grupo: b.grupo, set, rayos: b.rayos, agua: ag.agua, P, _update: b.update };
}

// ---------------------------------------------------------------------------------------------------------- BOLA / ESFERA
function hacerBola(M) {
  const b = base('bola');
  b.C(new THREE.SphereGeometry(0.08, 44, 26).scale(1.28, 1, 1));                       // el cuerpo (x ±0,102)
  b.C(new THREE.CylinderGeometry(0.024, 0.028, 0.05, 24).translate(0, 0.088, 0));      // cuello (y 0,063 → 0,113)
  tramos(b, 0.11, 0.07);
  b.I(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 6).translate(0, 0.12, 0), M.cromo);   // tuerca del prensaestopas
  for (const s of [-1, 1]) b.I(new THREE.TorusGeometry(0.044, 0.006, 10, 40).rotateY(Math.PI / 2).translate(s * 0.047, 0, 0), M.ptfe); // asientos
  // la BOLA con su agujero, el eje y el MANERAL: giran juntos
  const GIRO = new THREE.Group(); b.grupo.add(GIRO);
  const RB = 0.06, rb = 0.04, f0 = Math.asin(rb / RB), h0 = Math.sqrt(RB * RB - rb * rb);
  b.I(new THREE.SphereGeometry(RB, 48, 26, 0, TAU, f0, Math.PI - 2 * f0).rotateZ(-Math.PI / 2), M.cromo, GIRO);
  b.I(new THREE.CylinderGeometry(rb, rb, 2 * h0, 40, 1, true).rotateZ(-Math.PI / 2), M.agujero, GIRO);
  b.I(new THREE.CylinderGeometry(0.0085, 0.0085, 0.085, 12).translate(0, 0.0975, 0), M.cromo, GIRO);  // eje (y 0,055 → 0,14)
  b.I(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 6).translate(0, 0.134, 0), M.cromo, GIRO);     // tuerca del maneral
  b.I(new THREE.BoxGeometry(0.17, 0.008, 0.028).translate(0.09, 0.134, 0), M.amarillo, GIRO);        // el MANERAL, por +X
  b.I(new THREE.CapsuleGeometry(0.0135, 0.06, 4, 12).rotateZ(Math.PI / 2).translate(0.175, 0.134, 0), M.amarillo, GIRO);
  let k = 0;
  const ag = b.conAgua(flechas(recta(), { pos: V(-0.064, 0, 0), neg: V(0.064, 0, 0) }, () => ss(0.15, 0.6, k), b.vis));
  const P = { bola: V(0, 0, 0), eje: V(0, 0.134, 0), maneral: V(0.2, 0.134, 0), entrada: V(-XB, 0, 0), salida: V(XB, 0, 0) };
  const set = x => { k = cl(x); const a = (1 - k) * Math.PI / 2; GIRO.rotation.y = a; P.maneral.set(0.2 * Math.cos(a), 0.134, -0.2 * Math.sin(a)); };
  set(0);
  return { grupo: b.grupo, set, rayos: b.rayos, agua: ag.agua, P, _update: b.update };
}

// ---------------------------------------------------------------------------------------------------------- ASIENTO / GLOBO
function hacerAsiento(M) {
  const b = base('asiento');
  b.C(new THREE.SphereGeometry(0.086, 44, 26).scale(1.22, 1, 1));                      // el cuerpo (globo, x ±0,105)
  b.C(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 40).translate(0, 0.08, 0));        // brida de la tapa (y 0,073 → 0,087)
  b.C(pernosY(0.084, 0.051, 4, 0.022));
  b.C(new THREE.CylinderGeometry(0.036, 0.045, 0.05, 32).translate(0, 0.112, 0));      // la tapa (y 0,087 → 0,137)
  b.C(new THREE.CylinderGeometry(0.022, 0.026, 0.028, 24).translate(0, 0.151, 0));     // cuello (y 0,137 → 0,165)
  b.I(new THREE.CylinderGeometry(0.019, 0.019, 0.014, 6).translate(0, 0.172, 0), M.cromo);   // prensaestopas (0,165 → 0,179)
  tramos(b, 0.112, 0.072);
  // por dentro: el tabique en S con el ASIENTO; el OBTURADOR baja hasta él
  b.I(new THREE.RingGeometry(0.034, 0.083, 48).rotateX(-Math.PI / 2).scale(1.2, 1, 1), M.latonO);
  b.I(new THREE.CircleGeometry(0.076, 24, 0, Math.PI).rotateY(Math.PI / 2).translate(-0.045, 0, 0), M.latonO);
  b.I(new THREE.CircleGeometry(0.076, 24, Math.PI, Math.PI).rotateY(Math.PI / 2).translate(0.045, 0, 0), M.latonO);
  b.I(new THREE.TorusGeometry(0.034, 0.0055, 10, 44).rotateX(Math.PI / 2), M.laton);  // el asiento
  const SUBE = new THREE.Group(); b.grupo.add(SUBE);
  b.I(new THREE.CylinderGeometry(0.037, 0.033, 0.02, 36).translate(0, 0.0155, 0), M.laton, SUBE);    // obturador (y 0,0055 → 0,0255)
  const GIRA = new THREE.Group(); SUBE.add(GIRA);
  b.I(new THREE.CylinderGeometry(0.0085, 0.0085, 0.205, 16).translate(0, 0.1275, 0), M.cromo, GIRA); // husillo (y 0,025 → 0,23)
  b.I(new THREE.TubeGeometry(new Helice(0.0094, 0.105, 0.215, 11), 330, 0.0017, 5), M.cromo, GIRA);  // su rosca
  const YV = 0.23;                                                                     // el VOLANTE rojo
  b.I(mergeGeometries([
    new THREE.TorusGeometry(0.068, 0.0085, 12, 64).rotateX(Math.PI / 2).translate(0, YV, 0),
    new THREE.CylinderGeometry(0.016, 0.016, 0.02, 20).translate(0, YV, 0),
    ejeX(new THREE.CylinderGeometry(0.0045, 0.0045, 0.128, 8)).translate(0, YV, 0),
    new THREE.CylinderGeometry(0.0045, 0.0045, 0.128, 8).rotateX(Math.PI / 2).translate(0, YV, 0),
  ]), M.rojoV, GIRA);
  let k = 0;
  const curva = new THREE.CatmullRomCurve3([V(-XB + 0.012, 0, 0), V(-0.12, 0, 0), V(-0.07, -0.036, 0), V(-0.025, -0.036, 0), V(0, -0.012, 0),
    V(0.004, 0.02, 0), V(0.035, 0.03, 0), V(0.075, 0.022, 0), V(0.12, 0, 0), V(XB - 0.012, 0, 0)], false, 'centripetal');
  const ag = b.conAgua(flechas(curva, { pos: V(0, -0.012, 0), neg: V(0.004, 0.02, 0) }, () => ss(0.02, 0.45, k), b.vis));
  const P = { asiento: V(0, 0, 0), obturador: V(0, 0.0155, 0), husillo: V(0, 0.2, 0), volante: V(0.068, YV, 0), entrada: V(-XB, 0, 0), salida: V(XB, 0, 0) };
  const set = x => {
    k = cl(x); SUBE.position.y = 0.04 * k; GIRA.rotation.y = k * 4 * TAU;
    P.obturador.y = 0.0155 + 0.04 * k; P.husillo.y = 0.2 + 0.04 * k; P.volante.y = YV + 0.04 * k;
  };
  set(0);
  return { grupo: b.grupo, set, rayos: b.rayos, agua: ag.agua, P, _update: b.update };
}

// ---------------------------------------------------------------------------------------------------------- CLAPETA
function flechaRelieve() {                          // la flecha de fundición que llevan en el costado (sentido del agua)
  const s = new THREE.Shape();
  s.moveTo(-0.045, -0.006); s.lineTo(0.012, -0.006); s.lineTo(0.012, -0.016); s.lineTo(0.045, 0);
  s.lineTo(0.012, 0.016); s.lineTo(0.012, 0.006); s.lineTo(-0.045, 0.006); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false });
}
function hacerClapeta(M) {
  const b = base('clapeta');
  b.C(cilX(0.074, -0.09, 0.09, 48));                                                  // el cuerpo (hueco)
  for (const s of [-1, 1]) b.C(new THREE.RingGeometry(RT, 0.074, 48).rotateY(s * Math.PI / 2).translate(s * 0.09, 0, 0));
  b.C(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 36, 1, true).translate(0, 0.075, 0));   // la torreta (y 0,05 → 0,1)
  b.C(new THREE.CylinderGeometry(0.066, 0.066, 0.014, 40).translate(0, 0.107, 0));          // la tapa (0,1 → 0,114)
  b.C(pernosY(0.117, 0.058, 6, 0.014));
  const fl = flechaRelieve();
  b.C(fl.clone().translate(0, 0, 0.0722));
  b.C(fl.clone().rotateX(Math.PI).translate(0, 0, -0.0722));
  for (const s of [-1, 1]) { b.C(bridaDoble(s * 0.106)); b.C(cilX(RT, s * 0.122, s * XB), b.inox); b.C(brida(s * (XB - 0.009))); }
  // por dentro: el tabique con el ASIENTO y la CHAPETA con su bisagra
  const XS = -0.035;
  b.I(new THREE.RingGeometry(0.04, 0.0735, 48).rotateY(Math.PI / 2).translate(XS, 0, 0), M.latonO);
  b.I(new THREE.TorusGeometry(0.0435, 0.005, 10, 44).rotateY(Math.PI / 2).translate(XS + 0.004, 0, 0), M.laton);
  b.I(new THREE.CylinderGeometry(0.0045, 0.0045, 0.09, 12).rotateX(Math.PI / 2).translate(XS + 0.006, 0.058, 0), M.cromo);  // eje de la bisagra
  const BIS = new THREE.Group(); BIS.position.set(XS + 0.006, 0.058, 0); b.grupo.add(BIS);
  b.I(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 16).rotateX(Math.PI / 2), M.laton, BIS);
  b.I(new THREE.BoxGeometry(0.008, 0.052, 0.016).translate(0.007, -0.028, 0), M.laton, BIS);
  b.I(ejeX(new THREE.CylinderGeometry(0.047, 0.047, 0.009, 48)).translate(0.0085, -0.058, 0), M.laton, BIS);  // la chapeta
  b.I(ejeX(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16)).translate(0.016, -0.058, 0), M.laton, BIS);
  let k = 0;
  const ag = b.conAgua(flechas(recta(), { pos: V(XS - 0.008, 0, 0), neg: V(XS + 0.022, 0, 0) }, dir => (dir > 0 ? ss(0.05, 0.4, k) : 0), b.vis));
  const P = { asiento: V(XS, 0, 0), bisagra: V(XS + 0.006, 0.058, 0), chapeta: V(XS + 0.0145, 0, 0), entrada: V(-XB, 0, 0), salida: V(XB, 0, 0) };
  const rel = V(0.0085, -0.058, 0);
  const set = x => {
    k = cl(x); const a = k * 1.22; BIS.rotation.z = a;
    P.chapeta.set(XS + 0.006 + rel.x * Math.cos(a) - rel.y * Math.sin(a), 0.058 + rel.x * Math.sin(a) + rel.y * Math.cos(a), 0);
  };
  set(0);
  return { grupo: b.grupo, set, rayos: b.rayos, agua: ag.agua, P, _update: b.update };
}

// ---------------------------------------------------------------------------------------------------------- BIFURCACIÓN COLECTORA
// Dos entradas con racor (A por +Z, B por −Z) que llegan desde −X a ±30° y se juntan en el cuerpo; la salida va hacia +X,
// con brida de empalme en x = 0,25. Dentro de cada entrada, junto al racor, su CLAPETA (antirretorno).
function hacerColectora(M) {
  const b = base('colectora');
  const J = V(-0.03, 0, 0), L = 0.24, A30 = Math.PI / 6;
  b.C(new THREE.SphereGeometry(0.066, 40, 24).scale(1.25, 0.92, 1.35).translate(J.x, 0, 0));   // el cuerpo donde se juntan
  b.C(cilX(RT, J.x + 0.06, XB - 0.016, 40));
  b.C(brida(XB - 0.009));
  const ent = {}, P = { cuerpo: J.clone(), salida: V(XB, 0, 0) };
  for (const [lado, s] of [['A', 1], ['B', -1]]) {
    const u = V(Math.cos(A30), 0, -s * Math.sin(A30));               // hacia el cuerpo
    const p0 = J.clone().addScaledVector(u, -L);                       // la boca del racor
    const w = V(0, 0, 0).crossVectors(u, V(0, 1, 0));
    const E = new THREE.Group(); E.position.copy(p0);
    E.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, V(0, 1, 0), w));
    b.grupo.add(E);
    b.C(cilX(0.04, 0.03, L - 0.025, 36), b.rojo, E);                 // el tubo de la entrada (Ø 0,08)
    b.I(mergeGeometries([aroX(0.033, 0.05, 0.016, 0.034, 40),         // el RACOR de aluminio con sus dos dientes
      new THREE.BoxGeometry(0.022, 0.014, 0.018).translate(0.006, 0.054, 0), new THREE.BoxGeometry(0.022, 0.014, 0.018).translate(0.006, -0.054, 0),
      aroX(0.0405, 0.047, 0.044, 0.02, 36)]), M.alu, E);
    b.I(new THREE.TorusGeometry(0.037, 0.004, 8, 36).rotateY(Math.PI / 2).translate(0.001, 0, 0), M.goma, E);   // la junta
    b.I(new THREE.RingGeometry(0.024, 0.0395, 40).rotateY(Math.PI / 2).translate(0.07, 0, 0), M.latonO, E);     // tabique del asiento
    b.I(new THREE.TorusGeometry(0.0275, 0.0035, 8, 36).rotateY(Math.PI / 2).translate(0.073, 0, 0), M.laton, E);  // el asiento
    b.I(new THREE.CylinderGeometry(0.003, 0.003, 0.036, 8).rotateX(Math.PI / 2).translate(0.075, 0.033, 0), M.cromo, E); // bisagra
    const BIS = new THREE.Group(); BIS.position.set(0.075, 0.033, 0); E.add(BIS);
    b.I(new THREE.BoxGeometry(0.006, 0.03, 0.012).translate(0.005, -0.016, 0), M.laton, BIS);
    b.I(ejeX(new THREE.CylinderGeometry(0.028, 0.028, 0.007, 40)).translate(0.0065, -0.033, 0), M.laton, BIS);  // la clapeta
    b.I(ejeX(new THREE.CylinderGeometry(0.008, 0.008, 0.009, 14)).translate(0.011, -0.033, 0), M.laton, BIS);
    const at = d => p0.clone().addScaledVector(u, d);
    const curva = new THREE.CatmullRomCurve3([at(0.004), at(0.07), at(L * 0.55), at(L)], false, 'centripetal');
    ent[lado] = { BIS, k: 0, curva, u };
    ent[lado].ag = b.conAgua(flechas(curva, { pos: at(0.066), neg: at(0.088) }, dir => (dir > 0 ? ss(0.05, 0.4, ent[lado].k) : 0), b.vis));
    P['racor' + lado] = p0.clone(); P['dir' + lado] = u.clone().negate(); P['clapeta' + lado] = at(0.08);
  }
  const sal = b.conAgua(flechas(new THREE.LineCurve3(J.clone(), V(XB - 0.012, 0, 0)), { pos: V(XB, 0, 0) }, () => 1, b.vis));
  let fA = 0, fB = 0;
  const set = (kA, kB = kA) => {
    ent.A.k = cl(kA); ent.B.k = cl(kB);
    ent.A.BIS.rotation.z = ent.A.k * 1.05; ent.B.BIS.rotation.z = ent.B.k * 1.05;   // hasta 60° (no toca el tubo)
  };
  const agua = (a, bb = 0) => { fA = cl(a, -1, 1); fB = cl(bb, -1, 1); ent.A.ag.agua(fA); ent.B.ag.agua(fB); };
  const update = t => {
    sal.agua(Math.max(0, fA * ss(0.05, 0.4, ent.A.k), fB * ss(0.05, 0.4, ent.B.k)));
    b.update(t);
  };
  set(0, 0);
  return { grupo: b.grupo, set, rayos: b.rayos, agua, P, _update: update };
}

// ---------------------------------------------------------------------------------------------------------- la interfaz
export function crearValvulas(opts = {}) {
  void opts;
  const M = internos();
  const mariposa = hacerMariposa(M), bola = hacerBola(M), asiento = hacerAsiento(M), clapeta = hacerClapeta(M), colectora = hacerColectora(M);
  const todas = [mariposa, bola, asiento, clapeta, colectora];
  return { mariposa, bola, asiento, clapeta, colectora, update(t) { for (const v of todas) v._update(t); } };
}
