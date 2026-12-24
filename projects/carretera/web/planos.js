// «La carretera que carga»: LO QUE PASA EN EL TIEMPO. Cada plano = [inicio, fin, función]; los tiempos salen de la voz (historia.js: M, F).
// Reglas (FORMATO_HISTORIA_REAL + REGLAS 4): lo poco importante ≈ 1 s por plano; lo importante (las bobinas bajo el asfalto, la caja,
// el campo, el receptor, la batería, solo se enciende la de debajo) claro, despacio y con su tiempo; cámara tranquila con un acento por
// idea; los cortes, con un parpadeo de negro o escondidos en el movimiento; el último fotograma = el primero (bucle).
// Coordenadas: los vehículos van hacia +X por el carril derecho (z = 0); +Z es el arcén. Las cámaras «rel» van con el coche
// (claves [t, dx, dy, dz, mx, my, mz, fov] respecto a su posición en cada instante); las «abs», en el mundo.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { W, cajaX, alrededor } from './mundo.js';
import { pon, modoRayos, XR } from './vehiculos.js';
import { BO, UB, COL, bobinaX, ponBobinas, ponCableCaja, texto3D } from './bobinas.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let X = null, PL = null;

// ------------------------------------------------------------------ velocidades y posiciones
const VEL = 25;                                   // m/s (90 km/h)
const XA0 = 100;                                  // el coche en el fotograma 0
const CONVOY = { furgo: 24, bus: 50, camion: 82 };  // delante del coche (m): los cuatro de las pruebas
const VUELTAS = 20;                               // en FIN el coche ha hecho 20 × 91 m = 1820 m: todo lo que se repite cuadra
// perfil de velocidad suave: claves [[t, v], ...] → posición integrada (x0 en t0)
function tablaPos(claves, t0, x0, tA, tB, hz = 240) {
  const v = t => { if (t <= claves[0][0]) return claves[0][1]; for (let i = 0; i < claves.length - 1; i++) { const [a, va] = claves[i], [b, vb] = claves[i + 1];
    if (t <= b) { const u = (t - a) / (b - a), s = u * u * (3 - 2 * u); return va + (vb - va) * s; } } return claves[claves.length - 1][1]; };
  const n = Math.ceil((tB - tA) * hz), A = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) { const t = tA + (i - 0.5) / hz; A[i] = A[i - 1] + v(t) / hz; }
  const en = t => { const x = Math.max(0, Math.min(n - 1e-6, (t - tA) * hz)), i = Math.floor(x); return A[i] + (A[i + 1] - A[i]) * (x - i); };
  const off = x0 - en(t0);
  return t => off + en(t);
}

// ------------------------------------------------------------------ preparación (una vez)
export async function preparar(K) {
  const { MU, VE, BO: B, H, scene } = K, M = H.M, F = H.F, FIN = H.FIN;
  X = { FIN };
  // el cielo: una esfera propia con la foto (como en el molino: el fondo de three fallaba a veces)
  const cieloMat = new THREE.ShaderMaterial({
    uniforms: { tEnv: { value: MU.ENV.hdr }, uRot: { value: MU.ROT }, uK: { value: 1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform sampler2D tEnv; uniform float uRot, uK; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float c = cos(uRot), s = sin(uRot); d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
        vec2 u = vec2(atan(d.z, d.x) * 0.1591549431 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.3183098862 + 0.5);
        gl_FragColor = vec4(texture2D(tEnv, u).rgb * uK, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), cieloMat); cielo.frustumCulled = false; cielo.renderOrder = -1000;
  scene.add(cielo); scene.background = null; X.cielo = cielo;
  // Japón: otro cielo (anochecer); el estudio del móvil
  const rgbe = new RGBELoader().setDataType(THREE.FloatType), pm = new THREE.PMREMGenerator(K.renderer);
  const base = new URL('../../../bomberados/plantillas/realismo/cache/ph/hdri/', import.meta.url).href;
  const jp = await rgbe.loadAsync(base + 'qwantani_dusk_2_2k.hdr'); jp.mapping = THREE.EquirectangularReflectionMapping;
  const st = await rgbe.loadAsync(base + 'studio_small_09_2k.hdr'); st.mapping = THREE.EquirectangularReflectionMapping;
  X.jp = { hdr: jp, env: pm.fromEquirectangular(jp).texture }; X.st = { hdr: st, env: pm.fromEquirectangular(st).texture }; pm.dispose();
  X.fr = { hdr: MU.ENV.hdr, env: MU.ENV.env };
  X.sol0 = { I: MU.ENV.sol.intensity, col: MU.ENV.sol.color.clone(), dir: MU.ENV.dir.clone(), tam: 17 };
  // la luz que sale de debajo del coche (la bobina encendida alumbra los bajos y el asfalto de alrededor)
  X.luz = new THREE.PointLight(COL.corriente.clone(), 0, 4.5, 2); scene.add(X.luz);
  // la bobina «estudiada» (frases 4–7) y su caja de control
  X.xCaja = cajaX(8); X.kB = Math.round((X.xCaja - 4.2 - BO.paso / 2) / BO.paso); X.xB = bobinaX(X.kB);
  ponCableCaja(B, X.xCaja, X.xB);
  // las barras de la frase 10 (la carretera y un cargador rápido) y el «MÁS DE» del contador
  const barra = (col, emi) => { const g = new RoundedBoxGeometry(0.5, 1, 0.5, 2, 0.03); g.translate(0, 0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.32, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.15,
      emissive: emi || new THREE.Color(0, 0, 0), emissiveIntensity: emi ? 0.9 : 0 }));
    m.castShadow = m.receiveShadow = true; m.visible = false; MU.G.add(m); return m; };
  X.barA = barra(0xffa13a, COL.corriente); X.barB = barra(0xa3a9ae);
  X.masde = texto3D('MÁS DE', { size: 0.15, depth: 0.04, base: true, emi: 0.35 }); X.masde.visible = false; MU.G.add(X.masde);
  // el «2027» de Japón va fuera del mundo reflejado (si no, saldría al revés)
  scene.add(B.T.a2027);
  // posiciones del coche (y de los demás) en cada parte
  X.xA = t => XA0 + VEL * t;                                                  // frases 1–4 (y el convoy)
  X.x7 = tablaPos([[25.8, VEL], [26.15, VEL], [26.95, 0.16], [33, 0.16]], M.atrapa, X.xB - 0.33, 25.0, 33.0);   // frase 7: a cámara lenta sobre la bobina
  X.x8 = t => 700 + VEL * (t - 34.6);
  X.x9 = t => 900 + 10 * (t - 36.485);
  X.xC = 1100; X.x10 = t => X.xC + 20 * (t - 43.3);                          // el camión pasa junto a la cámara a los 43,3 s
  X.x11 = t => 1300 + VEL * (t - 48.035);
  X.x13 = t => 420 + VEL * (t - 60.545);
  X.x14 = t => XA0 + W.BUCLE * VUELTAS + VEL * (t - FIN);                     // en FIN, el coche vuelve a «x = 100» (mod 91 m): bucle
  // giro de las ruedas en el bucle: en FIN deben estar como en el 0 (se corrige poco a poco en la frase 14)
  const corrDe = R => { const a = (W.BUCLE * VUELTAS / R) % (2 * Math.PI); return -(a > Math.PI ? a - 2 * Math.PI : a); };
  X.corr = {}; for (const [n, v] of Object.entries(VE)) X.corr[n] = corrDe(v.R);
  // planos
  PL = [
    [0, F[1][1], p1], [F[1][1], M.sin2, p2a], [M.sin2, M.sin3, p2b], [M.sin3, F[3][0], p2c],
    [F[3][0], F[4][0], p3], [F[4][0], F[5][0], p4], [F[5][0], F[6][0], p5], [F[6][0], F[7][0], p6], [F[7][0], F[8][0], p7],
    [F[8][0], M.pero8 - 0.05, p8a], [M.pero8 - 0.05, F[9][0], p8b],
    [F[9][0], F[10][0], p9], [F[10][0], F[11][0], p10],
    [F[11][0], F[12][0], p11], [F[12][0], F[13][0], p12], [F[13][0], F[14][0], p13], [F[14][0], FIN + 1, p14],
  ];
  P4 = claves4(M, F);
}

// ------------------------------------------------------------------ ayudas
const sm = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const fade = (K, t, a, b, e = 0.18) => K.fade(t, a, b, e);
const oscuro = (r, t, tc, d = 0.03) => { r.negro = Math.min(r.negro ?? 1, Math.min(1, Math.abs(t - tc) / d)); };
function camAbs(K, keys, t) { const c = K.claveEn(keys, t); K.camara(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return c; }
function camRel(K, keys, t, xr, espejo = false) { const c = K.claveEn(keys, t), s = espejo ? -1 : 1;
  K.camara(V(xr + c[0], c[1], s * c[2]), V(xr + c[3], c[4], s * c[5]), c[6]); return c; }
// encendido de una bobina con centro x según los receptores: 1 justo encima, 0 fuera
function encPor(rec) { return x => { let e = 0; for (const xr of rec) { const d = Math.abs(x - xr) / (BO.largo / 2 + 0.42); e = Math.max(e, 1 - sm(d, 0.55, 0.98)); } return e; }; }
// estado base de cada fotograma
function base(K, r, o = {}) {
  const { MU, VE, BO: B, scene } = K;
  MU.G.visible = o.mundo ?? true; MU.G.scale.z = o.japon ? -1 : 1;
  X.cielo.visible = (o.mundo ?? true); scene.background = o.fondo ? new THREE.Color(o.fondo) : null;
  const E = o.japon ? X.jp : o.estudio ? X.st : X.fr;
  scene.environment = E.env; scene.environmentRotation.set(0, MU.ROT, 0); scene.environmentIntensity = o.env ?? 1;
  X.cielo.material.uniforms.tEnv.value = E.hdr; X.cielo.material.uniforms.uK.value = o.cieloK ?? 1;
  MU.CA.U2.tEnv.value = E.hdr;
  // el sol (la luz del HDRI) sigue a lo que se mira
  const s = MU.ENV.sol, foco = o.foco || V(0, 0, 0);
  const dir = o.japon ? V(0.62, 0.16, -0.77).normalize() : X.sol0.dir;
  s.intensity = o.estudio ? 0 : X.sol0.I * (o.japon ? 0.45 : 1) * (o.sol ?? 1);
  s.color.copy(o.japon ? new THREE.Color(1.0, 0.6, 0.4) : X.sol0.col);
  s.target.position.copy(foco); s.position.copy(foco).addScaledVector(dir, 60); s.target.updateMatrixWorld();
  const tam = o.sombra ?? X.sol0.tam, c = s.shadow.camera, nf = o.estudio ? [0.5, 6] : [1, 110];
  if (c.right !== tam || c.near !== nf[0] || c.far !== nf[1]) { c.left = c.bottom = -tam; c.right = c.top = tam; c.near = nf[0]; c.far = nf[1]; c.updateProjectionMatrix(); }
  s.shadow.bias = o.estudio ? -0.0004 : -0.00022;
  r.exposicion = o.expo ?? 1.0; r.bloom = o.bloom ?? 1.0; r.umbral = o.umbral ?? 2.2; r.mb = o.mb ?? 4; r.racha = !!o.racha;
  // vehículos: ninguno salvo que el plano los ponga; todos normales (sin rayos X)
  for (const v of Object.values(VE)) { v.G.visible = false; modoRayos(v, 'normal'); }
  modoRayos(B.MV, 'normal'); XR.uScan.value.set(0, 0, 0, -1e9); XR.uOp.value = o.fantasma ?? 1;
  B.ON.visible = false; opBateria(B, 1);
  // rayos X del asfalto, bobinas y campo
  K.UA.uX1k.value = 0; K.UA.uX2k.value = 0; K.UA.uXa.value = 0.1; K.UA.uX1.value.set(0, -1, 0, 0);
  B.F.im.visible = B.F.base.visible = MU.bed.visible = false;
  B.LZ.visible = false; B.LZ.userData.mat.uniforms.uOp.value = 0; B.LZ.userData.mat.uniforms.uGrow.value = 1;
  B.RX.LZ.visible = false; B.RX.LZ.userData.mat.uniforms.uOp.value = 0; B.RX.LZ.userData.mat.uniforms.uGrow.value = 1;
  B.RX.rcm.userData.U.uOn.value = 0; B.RX.cm.userData.U.uOn.value = 0; B.RX.G.visible = !!o.rx;
  B.RX.mods.forEach(m => { m.g.visible = true; m.g.position.copy(m.p0); m.g.scale.setScalar(1); m.lm.emissiveIntensity = 0; });
  B.RX.bandeja.scale.set(1, 1, 1); B.RX.bandeja.position.z = 0;
  B.CC.mesh.visible = false; B.CC.m.userData.U.uOn.value = 0;
  B.MV.G.visible = false;
  for (const t of Object.values(B.T)) t.visible = false;
  for (const m of Object.values(B.cifras)) m.visible = false;
  X.barA.visible = X.barB.visible = X.masde.visible = false;
  X.luz.intensity = 0;
  MU.A10.visible = !o.japon;
  for (const pl of VE.coche.placas || []) { const mp = pl.material.map; if (mp) { mp.repeat.x = o.japon ? -1 : 1; mp.offset.x = o.japon ? 1 : 0; } }
  UB.uT.value = r.tv * (Math.round(X.FIN) / X.FIN);       // los destellos dan vueltas enteras entre el 0 y FIN (bucle)
}
// pone el coche (y, si se pide, el convoy) con ruedas y vida; kc = cuánto se aplica la corrección del bucle a las ruedas
function coche(K, x, o = {}) {
  const { VE } = K, C = VE.coche, kc = o.kc ?? 0;
  pon(C, x, 0, x, { ang: x / C.R + kc * X.corr.coche, sube: o.sube ?? 0, vida: o.vida ?? 1 });
  const rec = [x + C.rx];
  if (o.convoy) for (const [n, dx] of Object.entries(CONVOY)) { const v = VE[n], xv = x + dx; pon(v, xv, 0, xv, { ang: xv / v.R + kc * X.corr[n] }); rec.push(xv + v.rx); }
  return rec;
}
// bobinas visibles por las ventanas, encendidas según los receptores; luz bajo el coche
function bobinas(K, cx, rec, o = {}) {
  const { MU, BO: B } = K;
  B.F.im.visible = B.F.base.visible = MU.bed.visible = true;
  ponBobinas(B, cx, o.enc || encPor(rec));
  if (o.luzEn !== undefined) { X.luz.position.set(o.luzEn, 0.03, 0); X.luz.intensity = (o.luz ?? 1) * 9; }
}
// el campo de una bobina (lazos azules) en x, con opacidad op y crecimiento g; acoplado = con un coche encima (sube al receptor)
function campo(K, x, op, g = 1, acoplado = false) {
  const L = acoplado ? K.BO.RX.LZ : K.BO.LZ;
  L.visible = op > 0.003; L.position.set(x, 0, 0); L.userData.mat.uniforms.uOp.value = op; L.userData.mat.uniforms.uGrow.value = g;
}
// ventana elíptica de rayos X alrededor del coche
function ventanaCoche(K, x, k, largo = 4.2, ancho = 1.25, dx = 0) { K.UA.uX2.value.set(x + dx, 0, largo, ancho); K.UA.uX2k.value = k; }
// rayos X de un vehículo con un plano que lo barre de delante atrás: k = 0 normal, 1 todo de vidrio
function barrido(K, VH, k, x, del = 2.45, tras = 2.55) {
  if (k <= 0.001) { modoRayos(VH, 'normal'); XR.uScan.value.set(0, 0, 0, -1e9); return; }
  if (k >= 0.999) { modoRayos(VH, 'rayos'); XR.uScan.value.set(0, 0, 0, 1e9); return; }
  modoRayos(VH, 'barrido');
  // n = −X: n·p < w ⇔ p.x > −w → lo que queda por delante del plano es vidrio
  const xf = x + del - k * (del + tras);
  XR.uScan.value.set(-1, 0, 0, -xf);
}
const et = (K, r, txt, p, op, o = {}) => K.et(r, txt, p, op, o);
// la batería y la carcasa del receptor, casi transparentes (op < 1) para ver el receptor desde arriba
function opBateria(B, op) {
  for (const m of B.RX.matsBat) { const tr = op < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = op; m.depthWrite = !tr; }
}

// ================================================================== LOS PLANOS
// 1 · «Francia tiene un trozo de autopista que carga los coches eléctricos… mientras circulan.»
//     El gancho: el coche a 90 km/h visto de frente desde arriba; el asfalto, de vidrio a su alrededor: la fila de bobinas de cobre y la
//     de debajo del coche encendida (ámbar, alumbra los bajos) con su campo azul. La cámara gira a su lado y sube; al final mira la fila
//     de bobinas que sigue hasta el horizonte (el tramo de 1,5 km).
const R1 = [[0, 7.0, 1.25, 1.9, 0.3, 0.32, 0.0, 40], [1.6, 5.8, 1.45, 3.2, 0.0, 0.35, 0.0, 40], [3.2, 1.6, 2.6, 6.0, 0.0, 0.25, 0.0, 42],
  [4.93, -6.5, 2.6, 1.2, 10.0, 0.3, 0.0, 40]];
function p1(K, t, r) {
  const { M } = K;
  const x = X.xA(t);
  base(K, r, { foco: V(x + 2, 0, 1), racha: true, mb: 4 });
  const rec = coche(K, x, { convoy: true });
  bobinas(K, x, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 5.5, 1.25, 1.2);
  const kL = 1;
  K.UA.uX1.value.set(x - 2, x + 260, 0.62, 0.25); K.UA.uX1k.value = kL;
  campo(K, x, 1.0, 1, true);
  camRel(K, R1, t, x);
  K.cartel(r, { txt: 'FRANCIA · A10', y: 0.70, fr: 0.5, op: fade(K, t, 0.15, 4.6, 0.2) });
  et(K, r, 'CARGANDO', V(x - 0.3, 1.25, 0), fade(K, t, M.carga, 4.1), { fr: 0.32, dy: 0.12 });
}
// 2a · «Sin parar…»: a ras de la rueda delantera; el asfalto corre debajo y la bobina de debajo brilla
const R2a = [[4.93, 3.2, 0.45, 2.9, 1.35, 0.34, 0.9, 42], [6.19, 1.2, 0.42, 2.8, 1.35, 0.34, 0.9, 40]];
function p2a(K, t, r) {
  const x = X.xA(t);
  base(K, r, { foco: V(x, 0, 1), racha: true, mb: 5, sombra: 10 });
  const rec = coche(K, x, { convoy: true });
  bobinas(K, x, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 4.0, 1.15);
  campo(K, x, 1.0, 1, true);
  camRel(K, R2a, t, x);
  oscuro(r, t, R1[R1.length - 1][0], 0.025);
}
// 2b · «…sin enchufes…»: de lado, el costado del coche: nada enchufado
const R2b = [[6.19, -0.6, 1.0, 5.0, -0.4, 0.62, 0, 34], [7.35, -1.5, 1.05, 5.2, -0.7, 0.62, 0, 34]];
function p2b(K, t, r) {
  const { M } = K;
  const x = X.xA(t);
  base(K, r, { foco: V(x, 0, 1), racha: true, mb: 4, sombra: 10 });
  const rec = coche(K, x, { convoy: true });
  bobinas(K, x, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 4.0, 1.15);
  campo(K, x, 1.0, 1, true);
  camRel(K, R2b, t, x);
  et(K, r, 'SIN ENCHUFE', V(x - 1.4, 0.75, 1.0), fade(K, t, M.enchufes - 0.05, M.sin3 - 0.03, 0.14), { fr: 0.36, dy: 0.12 });
  oscuro(r, t, M.sin2, 0.025);
}
// 2c · «…y sin un solo cable.»: desde el arcén, el coche pasa de largo; la cámara lo sigue (nada lo toca)
function p2c(K, t, r) {
  const { M } = K;
  const x = X.xA(t), xc = X.xA(8.0) - 1;
  base(K, r, { foco: V(xc, 0, 1), mb: 5, sombra: 18 });
  const rec = coche(K, x, { convoy: true });
  bobinas(K, xc, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 4.0, 1.15);
  campo(K, x, 1.0, 1, true);
  K.camara(V(xc, 1.3, 4.45), V(x + 0.4, 0.6, 0), 46);
  et(K, r, 'SIN CABLE', V(x, 1.35, 0), fade(K, t, M.cable2 - 0.12, 8.8), { fr: 0.32, dy: 0.12 });
  oscuro(r, t, M.sin3, 0.025);
}
// 3 · «Pero lo mejor no es eso. Al final te digo qué es.»: la cámara sube sobre los cuatro (coche, furgoneta, autobús y camión: los de
//     las pruebas), cada uno con su bobina encendida debajo; luego se queda atrás y baja en picado hasta el asfalto (sigue en el 4).
function p3(K, t, r) {
  const { M, F } = K;
  const x = X.xA(t), t0 = F[3][0], t1 = F[4][0], xs = X.xB;
  base(K, r, { foco: V(x + 30, 0, 0), racha: t < 11.2, mb: 4, sombra: 46 });
  const rec = coche(K, x, { convoy: true });
  bobinas(K, x + 40, rec, { luzEn: x });
  K.UA.uX1.value.set(x - 60, x + 200, 0.62, 0.25); K.UA.uX1k.value = 1;
  ventanaCoche(K, x, 1, 5.0, 1.2);
  campo(K, x, 1.0, 1, true);
  const keys = [[t0, X.xA(t0) - 10, 3.0, 6.0, X.xA(t0) + 10, 0.5, -0.5, 44], [9.9, X.xA(9.9) - 14, 15, 9, X.xA(9.9) + 40, 0, -1.5, 46],
    [10.75, X.xA(10.75) - 24, 22, 7, X.xA(10.75) + 50, 0, -1.0, 46], [11.4, xs - 8, 6.0, 2.4, xs + 4, 0, 0, 44], P4[0]];
  camAbs(K, keys, t);
  K.cartel(r, { txt: 'LO MEJOR, AL FINAL', y: 0.70, fr: 0.62, op: fade(K, t, M.final3 - 0.1, t1 - 0.1) });
  oscuro(r, t, t0, 0.025);
}
// 4 · «Justo debajo del asfalto hay una fila de bobinas de cobre, una detrás de otra.»: a ras del suelo, el asfalto se vuelve vidrio y
//     se ven las bobinas sobre su base; la cámara avanza junto a ellas y sube a mirar la fila hasta el horizonte (el convoy se aleja).
let P4 = null;
function claves4(M, F) {
  const xs = X.xB;
  return [[F[4][0], xs - 1.6, 0.85, 0.9, xs + 1.2, -0.06, 0.0, 44], [M.fila, xs - 0.6, 0.62, 1.15, xs + 1.6, -0.09, 0.0, 42],
    [M.cobre + 0.2, xs + 1.6, 0.52, 1.0, xs + 3.6, -0.09, -0.05, 40], [M.una4 + 0.3, xs + 2.2, 1.05, 1.5, xs + 9, -0.08, 0.0, 38],
    [F[4][1], xs + 1.4, 1.5, 1.7, xs + 16, -0.1, -0.1, 36], [F[5][0], xs + 1.2, 1.6, 1.75, xs + 18, -0.1, -0.1, 36]];
}
function p4(K, t, r) {
  const { M } = K;
  const xs = X.xB;
  base(K, r, { foco: V(xs + 6, 0, 0), mb: 3, sombra: 14 });
  const rec = coche(K, X.xA(t), { convoy: true });
  bobinas(K, xs, rec);
  const k = sm(t, M.debajo4 - 0.05, M.asfalto4 + 0.25);
  K.UA.uX1.value.set(xs - 0.9, xs + 280, 0.62, 0.12); K.UA.uX1k.value = k; K.UA.uXa.value = 0.06;
  camAbs(K, P4, t);
  et(K, r, 'ASFALTO', V(xs - 0.4, 0.0, 0.66), fade(K, t, M.asfalto4 - 0.1, M.fila), { fr: 0.3, dy: 0.12 });
  et(K, r, 'BOBINAS DE COBRE', V(bobinaX(X.kB + 2), -0.07, 0.3), fade(K, t, M.bobinas4 - 0.05, M.una4 + 0.25), { fr: 0.5, dy: 0.13 });
  et(K, r, '1,5 KM', V(xs + 34, -0.07, 0), fade(K, t, M.detras4 - 0.1, K.F[5][0] - 0.05), { fr: 0.28, dy: 0.1 });
}
// 5 · «Una caja junto a la carretera les manda la corriente.»: desde el carril, la caja de control detrás de la bionda; su cable va
//     bajo el arcén hasta la fila (se ve a través de todo, como en rayos X) y por él corre la corriente hasta UNA bobina, que se enciende.
const P6 = () => { const xs = X.xB; return [[20.235, xs + 0.4, 1.8, 3.6, xs + 0.1, 0.0, 0.0, 46], [22.4, xs + 0.2, 1.3, 3.9, xs, 0.12, 0, 48],
  [23.9, xs - 0.1, 0.8, 4.1, xs, 0.18, 0, 50], [25.845, xs - 0.4, 0.5, 4.2, xs, 0.2, 0, 50]]; };
function p5(K, t, r) {
  const { M, F, BO: B } = K;
  const xs = X.xB, xb = X.xCaja, t0 = F[5][0], t1 = F[6][0];
  base(K, r, { foco: V(xs + 2, 0, 3), mb: 3, sombra: 14 });
  const kOn = sm(t, M.corriente5, M.corriente5 + 0.3);
  bobinas(K, xs, [], { enc: x => (Math.abs(x - xs) < 0.1 ? 1 : 0) * kOn });
  K.UA.uX1.value.set(xs - 30, xs + 260, 0.62, 0.12); K.UA.uX1k.value = 1; K.UA.uXa.value = 0.12;
  B.CC.mesh.visible = true; B.CC.m.userData.U.uOn.value = sm(t, M.manda - 0.1, M.manda + 0.25);
  X.luz.position.set(xs, 0.0, 0); X.luz.intensity = 3 * kOn;
  const keys = [[t0, xb + 3.0, 2.4, 9.8, xb, 0.85, W.zCaja, 42], [17.9, xb + 3.4, 2.9, 9.7, xb - 0.6, 0.6, 6.2, 42],
    [M.manda - 0.1, xb + 4.4, 4.2, 9.3, xs + 1.6, 0.0, 2.7, 44], [19.5, xb + 3.0, 3.4, 7.6, xs + 0.6, 0.0, 1.0, 46], P6()[0]];
  camAbs(K, keys, t);
  et(K, r, 'CAJA DE CONTROL', V(xb, 1.62, W.zCaja), fade(K, t, M.caja - 0.05, M.manda + 0.3), { fr: 0.48, dy: 0.12 });
  et(K, r, 'CORRIENTE', V(xs + 0.86, -0.08, 0.6), fade(K, t, M.corriente5 - 0.1, t1 - 0.05), { fr: 0.34, dy: 0.14 });
  oscuro(r, t, t0, 0.03);
}
// 6 · «Al pasar por una bobina, esa corriente crea un campo magnético que atraviesa el asfalto.»: la corriente da vueltas por el
//     cobre de UNA bobina; nacen los lazos azules del campo (suben por el medio y bajan por fuera) y atraviesan el asfalto.
function p6(K, t, r) {
  const { M } = K;
  const xs = X.xB;
  base(K, r, { foco: V(xs, 0, 1), mb: 3, sombra: 10 });
  bobinas(K, xs, [], { enc: x => (Math.abs(x - xs) < 0.1 ? 1 : 0) });
  K.UA.uX1.value.set(xs - 40, xs + 260, 0.62, 0.12); K.UA.uX1k.value = 1;
  K.UA.uXa.value = 0.1 + 0.45 * sm(t, M.atraviesa - 0.2, M.asfalto6 + 0.2);
  campo(K, xs, sm(t, M.crea - 0.1, M.crea + 0.25), sm(t, M.crea - 0.05, M.magnetico + 0.35));
  X.luz.position.set(xs, 0.0, 0); X.luz.intensity = 3;
  camAbs(K, P6(), t);
  et(K, r, 'CORRIENTE', V(xs + 0.6, -0.07, 0.3), fade(K, t, M.corriente6 - 0.05, M.campo6), { fr: 0.34, dy: 0.12 });
  et(K, r, 'CAMPO MAGNÉTICO', V(xs - 0.35, 0.42, 0.0), fade(K, t, M.campo6, 25.6), { fr: 0.5, dy: 0.1 });
}
// 7 · «Debajo del coche, otra bobina atrapa ese campo… y lo convierte otra vez en corriente para la batería.»: llega el coche y el
//     tiempo se frena encima de la bobina; un barrido lo vuelve de vidrio: el receptor bajo el suelo; el campo se engancha a él, la
//     corriente sube por el cable y la batería se llena (verde).
function p7(K, t, r) {
  const { M, F, BO: B, VE } = K;
  const xs = X.xB, x = X.x7(t);
  base(K, r, { foco: V(xs, 0, 1), mb: t < 27.0 ? 4 : 3, racha: t < 27.0, sombra: 10, rx: true, fantasma: 1 - 0.68 * sm(t, M.bobina7, M.atrapa) });
  coche(K, x, { vida: 1 - sm(t, 26.6, 27.2) });
  bobinas(K, xs, [], { enc: x0 => (Math.abs(x0 - xs) < 0.1 ? 1 : 0) });
  K.UA.uX1.value.set(xs - 40, xs + 260, 0.62, 0.12); K.UA.uX1k.value = 1; K.UA.uXa.value = 0.12;
  ventanaCoche(K, x, 1, 4, 1.25);
  barrido(K, VE.coche, sm(t, M.coche7 - 0.1, M.bobina7 + 0.2), x);
  const ac = sm(t, M.atrapa - 0.1, M.campo7 + 0.3);
  campo(K, xs, 1 - ac, 1);
  campo(K, xs, ac * 0.8, sm(t, M.atrapa - 0.1, M.campo7 + 0.2), true);
  B.ON.position.set(x + VE.coche.rx, 0, 0); B.ON.userData.pon(t, sm(t, M.atrapa - 0.15, M.atrapa + 0.35));
  X.luz.position.set(xs, 0.0, 0); X.luz.intensity = 3;
  B.RX.rcm.userData.U.uOn.value = sm(t, M.convierte - 0.1, M.corriente7 + 0.2);
  B.RX.cm.userData.U.uOn.value = sm(t, M.corriente7 - 0.2, M.corriente7 + 0.3);
  B.RX.mods.forEach(m => { m.lm.emissiveIntensity = 3.0 * sm(t, M.bateria7 - 0.45 + (9 - m.i) * 0.035, M.bateria7 + 0.05 + (9 - m.i) * 0.035); });
  // de lado mientras llega y frena; luego sube por encima: desde arriba, a través del coche de cristal, el receptor sobre la bobina
  const keys = [P6()[3], [26.9, xs - 0.6, 0.6, 3.7, xs - 0.3, 0.25, 0, 44], [28.2, xs - 2.6, 3.4, 1.7, xs + 0.1, 0.0, 0, 40],
    [30.3, xs - 2.2, 3.0, 1.5, xs + 0.1, 0.02, 0, 40], [31.6, xs - 2.8, 3.6, 1.8, xs, 0.1, 0, 42], [F[8][0], xs - 3.0, 3.8, 1.9, xs, 0.12, 0, 42]];
  opBateria(B, 0.1 + 0.9 * sm(t, M.bateria7 - 0.8, M.bateria7 - 0.15));
  camAbs(K, keys, t);
  et(K, r, 'RECEPTOR', V(x + VE.coche.rx, 0.12, 0.42), fade(K, t, M.bobina7 + 0.6, M.convierte + 0.4), { fr: 0.32, dy: 0.16 });
  et(K, r, 'BATERÍA', V(x - 0.3, 0.27, 0.5), fade(K, t, M.bateria7 - 0.2, F[8][0] - 0.05), { fr: 0.32, dy: 0.16 });
}
// 8a · «Es el cargador sin cable de tu móvil…»: el móvil sobre su cargador; se vuelven de vidrio: dos bobinas y el mismo campo
function p8a(K, t, r) {
  const { M, F, BO: B } = K;
  const t0 = F[8][0], p = B.MV.G.position;
  base(K, r, { mundo: false, estudio: true, fondo: 0x0b0a09, env: 0.9, mb: 6, sombra: 0.4, foco: p.clone() });
  const s = K.MU.ENV.sol; s.intensity = 2.2; s.color.setRGB(1, 0.96, 0.9);
  s.position.copy(p).add(V(-0.6, 1.6, 0.9).normalize().multiplyScalar(3)); s.target.position.copy(p); s.target.updateMatrixWorld();
  B.MV.G.visible = true;
  const kx = sm(t, M.cargador - 0.05, M.cargador + 0.6);
  if (kx <= 0.001) modoRayos(B.MV, 'normal'); else if (kx >= 0.999) { modoRayos(B.MV, 'rayos'); XR.uScan.value.set(0, 0, 0, 1e9); }
  else { modoRayos(B.MV, 'barrido'); XR.uScan.value.set(0, 0, 1, p.z - 0.09 + kx * 0.18); }
  B.MV.LZ.visible = true;
  B.MV.LZ.userData.mat.uniforms.uOp.value = sm(t, M.cargador + 0.3, M.cargador + 0.8) * 0.9;
  B.MV.LZ.userData.mat.uniforms.uGrow.value = sm(t, M.cargador + 0.3, M.movil);
  B.MV.b1.material.userData.U.uOn.value = sm(t, M.cargador + 0.2, M.cargador + 0.5);
  B.MV.b2.material.userData.U.uOn.value = sm(t, M.movil - 0.3, M.movil + 0.1);
  const keys = [[t0, p.x, p.y + 0.26, p.z + 0.19, p.x, p.y + 0.004, p.z - 0.004, 34], [M.pero8, p.x + 0.02, p.y + 0.22, p.z + 0.16, p.x, p.y + 0.006, p.z - 0.004, 34]];
  camAbs(K, keys, t);
  r.dof = { ap: 0.0018, foco: K.cam.position.distanceTo(p) };
  et(K, r, 'CARGADOR SIN CABLE', V(p.x, p.y + 0.004, p.z + 0.05), fade(K, t, M.cargador - 0.05, M.pero8 - 0.1), { fr: 0.56, dy: -0.18 });
  oscuro(r, t, t0, 0.03);
}
// 8b · «…pero en plena autopista.»: de golpe, la autopista: el coche a 90 km/h con su bobina encendida debajo
const R8 = [[34.5, 5.5, 1.1, 4.2, 0.0, 0.4, 0.0, 40], [36.5, 3.0, 1.6, 5.0, -0.5, 0.4, 0.0, 42]];
function p8b(K, t, r) {
  const { M } = K;
  const x = X.x8(t);
  base(K, r, { foco: V(x, 0, 1), racha: true, mb: 4 });
  const rec = coche(K, x, {});
  bobinas(K, x, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 5.5, 1.25, 1.0);
  campo(K, x, 1.0, 1, true);
  camRel(K, R8, t, x);
  oscuro(r, t, M.pero8 - 0.05, 0.03);
}
// 9 · «Y solo se enciende la bobina que tiene un coche encima: detrás, se apaga.»: desde arriba, el coche y la furgoneta de vidrio;
//     bajo cada uno, solo su bobina; detrás, todas apagadas. La cámara los acompaña y luego se queda y los deja ir.
function p9(K, t, r) {
  const { M, F, VE } = K;
  const t0 = F[9][0], t1 = F[10][0];
  const x = X.x9(t), C = VE.coche, Fu = VE.furgo, xv = x + 9.5;
  base(K, r, { foco: V(x + 5, 0, 0), mb: 3, sombra: 22 });
  pon(C, x, 0, x); pon(Fu, xv, 0, xv);
  modoRayos(C, 'rayos'); modoRayos(Fu, 'rayos'); XR.uScan.value.set(0, 0, 0, 1e9);
  const rec = [x + C.rx, xv + Fu.rx];
  bobinas(K, x + 20, rec, { luzEn: x, luz: 0.6 });
  K.UA.uX1.value.set(x - 140, x + 120, 0.62, 0.2); K.UA.uX1k.value = 1; K.UA.uXa.value = 0.14;
  const c = tt => X.x9(tt) + 4.9;
  const cq = c(M.detras9) - 1.0;
  const xc = [[t0, c(t0)], [M.encima, c(M.encima)], [M.detras9, cq + 0.6], [t1, cq + 2.2]];
  camAbs(K, xc.map(([tt, v]) => [tt, v - 2.2, 19, 0, v + 1.0, 0, 0, 44]), t);
  et(K, r, 'ENCENDIDA', V(x, -0.08, 0.0), fade(K, t, M.enciende, M.detras9 - 0.05), { fr: 0.34, dy: -0.13 });
  et(K, r, 'APAGADAS', V(x - 4.6, -0.08, 0.0), fade(K, t, M.detras9, t1 - 0.1), { fr: 0.34, dy: -0.13 });
  oscuro(r, t, t0, 0.03);
}
// 10 · «En las pruebas ha llegado a dar más de trescientos kilovatios: más que la mayoría de cargadores rápidos.»: el camión eléctrico
//      viene hacia la cámara con su bobina encendida, pasa rozando y se aleja; en el arcén sube una barra con el contador hasta 300 kW
//      y, al lado, la de un cargador rápido, más baja (sin número: depende del cargador).
function p10(K, t, r) {
  const { M, F, VE, BO: B } = K;
  const t0 = F[10][0], t1 = F[11][0];
  const x = X.x10(t), T = VE.camion, xc = X.xC;
  base(K, r, { foco: V(xc + 6, 0, 1), mb: 4, sombra: 26 });
  pon(T, x, 0, x);
  bobinas(K, xc, [x + T.rx], { luzEn: x + T.rx, luz: 1.2 });
  K.UA.uX1.value.set(xc - 200, xc + 200, 0.62, 0.2); K.UA.uX1k.value = 0.85;
  campo(K, x + T.rx, 1.0);
  // las barras: la de la carretera (con el contador encima) y la de un cargador rápido
  const xb = xc + 10, zA = 2.3, zB = 3.6, HA = 2.2;
  const kA = sm(t, M.dar - 0.15, M.kilovatios + 0.05), n = Math.round(kA * 30) * 10;
  if (kA > 0.002) {
    const hA = Math.max(0.02, HA * n / 300);
    X.barA.visible = true; X.barA.position.set(xb, 0, zA); X.barA.scale.set(1, hA, 1);
    const cf = B.cifra(n); cf.visible = true; cf.rotation.set(0, -Math.PI / 2, 0); cf.position.set(xb, hA + 0.07, zA);
    X.masde.visible = true; X.masde.rotation.set(0, -Math.PI / 2, 0); X.masde.position.set(xb, hA + 0.07 + 0.36, zA);
    X.masde.scale.setScalar(Math.max(0.001, sm(t, M.trescientos - 0.1, M.trescientos + 0.2)));
  }
  const kB = sm(t, M.mas10 - 0.1, M.cargadores + 0.1);
  if (kB > 0.002) { X.barB.visible = true; X.barB.position.set(xb, 0, zB); X.barB.scale.set(1, Math.max(0.02, HA * 0.5 * kB), 1); }
  const P = [xc, 1.55, 4.1];
  const keys = [[t0, ...P, xc - 22, 1.9, 0.2, 30], [42.8, ...P, xc - 9, 1.8, 0.3, 36], [43.3, xc + 0.1, 1.55, 4.1, xc + 0.5, 1.6, -2.0, 52],
    [43.9, xc + 0.2, 1.55, 4.1, xc + 12, 1.4, 1.2, 40], [45.2, xc + 0.4, 1.6, 4.12, xb, 1.35, 2.85, 40], [t1, xc + 0.9, 1.65, 4.15, xb, 1.3, 2.95, 39]];
  camAbs(K, keys, t);
  et(K, r, 'CAMIÓN ELÉCTRICO', V(x + 1.5, 3.9, 0), fade(K, t, M.pruebas - 0.05, 43.0), { fr: 0.48, dy: 0.1 });
  et(K, r, 'CARGADOR RÁPIDO', V(xb, HA * 0.5 + 0.05, zB), fade(K, t, M.cargadores - 0.1, t1 - 0.1), { fr: 0.46, dy: 0.1 });
  oscuro(r, t, t0, 0.03);
}
// 11 · «¿Y lo mejor? Que con carreteras así, tu coche no necesitaría una batería tan grande.»: el coche otra vez; la cámara sube por
//      detrás, el barrido lo vuelve de vidrio y se ve la batería: todo el suelo, de eje a eje.
const R11 = [[48.035, 6.5, 1.2, 3.6, 0, 0.5, 0, 38], [49.9, 4.6, 4.0, 7.4, 0, 0.3, 0, 40], [51.6, -4.4, 6.0, 1.7, 0.4, 0.2, 0, 40],
  [53.395, -4.7, 6.4, 0.9, 0.4, 0.2, 0, 40]];
function p11(K, t, r) {
  const { M, F, VE, BO: B } = K;
  const x = X.x11(t);
  const kx = sm(t, M.necesitaria - 0.15, M.bateria11 + 0.05);
  base(K, r, { foco: V(x, 0, 1), racha: true, mb: 4, rx: kx > 0.001 });
  const rec = coche(K, x, {});
  bobinas(K, x, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 5.0, 1.2);
  campo(K, x, 1.0, 1, true);
  barrido(K, VE.coche, kx, x);
  B.RX.mods.forEach(m => { m.lm.emissiveIntensity = 2.6 * sm(t, M.bateria11 - 0.2, M.bateria11 + 0.3); });
  camRel(K, R11, t, x);
  K.cartel(r, { txt: '¿LO MEJOR?', y: 0.70, fr: 0.42, op: fade(K, t, M.mejor11 - 0.15, M.carreteras + 0.3) });
  et(K, r, 'BATERÍA', V(x - 0.2, 0.3, 0), fade(K, t, M.bateria11 - 0.1, F[12][0] - 0.05), { fr: 0.34, dy: 0.18 });
  oscuro(r, t, F[11][0], 0.03);
}
// 12 · «Según un estudio sueco, hasta un setenta por ciento más pequeña: un coche más ligero… y más barato.»: salen 7 de los 10
//      módulos (queda el 30 %), el «−70 %» en 3D; el coche vuelve a su pintura y sube un poco: pesa menos.
const R12 = [[53.395, -4.7, 6.4, 0.9, 0.4, 0.2, 0, 40], [57.25, -4.0, 6.0, 1.1, 0.4, 0.2, 0, 39], [58.45, 1.2, 2.4, 5.0, 0, 0.45, 0, 38],
  [60.545, 3.8, 1.2, 4.3, 0.2, 0.5, 0, 38]];
function p12(K, t, r) {
  const { M, F, VE, BO: B } = K;
  const x = X.x11(t), t1 = F[13][0];
  const kv = 1 - sm(t, M.ligero - 0.5, M.ligero + 0.2);
  base(K, r, { foco: V(x, 0, 1), racha: true, mb: 4, rx: kv > 0.001 });
  const sube = 0.035 * sm(t, M.ligero - 0.1, M.ligero + 0.5);
  const rec = coche(K, x, { sube });
  bobinas(K, x, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 5.0, 1.2);
  campo(K, x, 1.0, 1, true);
  barrido(K, VE.coche, kv, x);
  // salen 7 de los 10 módulos (quedan los 3 del centro: 4, 5 y 6), hacia los lados y hacia arriba, uno detrás de otro
  const quedan = new Set([4, 5, 6]);
  const ks = sm(t, M.setenta - 0.1, M.pequena + 0.1);
  let j = 0;
  B.RX.mods.forEach((m, i) => {
    m.lm.emissiveIntensity = 2.6;
    if (quedan.has(i)) return;
    const kk = sm(t, M.setenta - 0.1 + j * 0.07, M.setenta + 0.5 + j * 0.07); j++;
    m.g.position.set(m.p0.x + m.s * 1.7 * kk, m.p0.y + 0.8 * kk, m.p0.z + (m.p0.z > 0 ? 1 : -1) * 0.25 * kk);
    m.g.scale.setScalar(Math.max(0.001, 1 - kk)); m.g.visible = kk < 0.999;
  });
  B.RX.bandeja.scale.z = 1 - 0.7 * ks; B.RX.bandeja.position.z = 0.1025 * ks;
  camRel(K, R12, t, x);
  K.cartel(r, { txt: 'ESTUDIO SUECO', sub: 'Chalmers, 2022', y: 0.68, fr: 0.56, op: fade(K, t, M.segun - 0.05, M.setenta - 0.02) });
  const T7 = B.T.menos70, k7 = sm(t, M.setenta, M.setenta + 0.3) * (1 - sm(t, 57.0, 57.35));
  if (k7 > 0.01) { T7.visible = true; T7.position.set(x + 1.5, 1.5, 0); T7.quaternion.copy(K.cam.quaternion); T7.scale.setScalar(k7 * 0.55); }
  et(K, r, 'MÁS LIGERO', V(x, 1.35, 0), fade(K, t, M.ligero - 0.1, M.barato - 0.05), { fr: 0.4, dy: 0.12 });
  et(K, r, 'MÁS BARATO', V(x, 1.35, 0), fade(K, t, M.barato - 0.1, t1 - 0.05), { fr: 0.42, dy: 0.12 });
}
// 13 · «Honda ya prepara la suya en Japón para dos mil veintisiete.»: Japón al anochecer (se circula por la izquierda: el mundo,
//      reflejado); delante, «2027» en 3D al borde de la carretera.
const R13 = [[60.545, -9, 1.9, -0.7, 6, 0.9, 0.2, 40], [62.0, -10, 2.3, -0.6, 14, 2.0, 0.0, 40], [64.113, -12, 2.6, -0.5, 22, 3.0, 0.0, 40]];
function p13(K, t, r) {
  const { M, F, BO: B } = K;
  const t0 = F[13][0], t1 = F[14][0];
  const x = X.x13(t);
  base(K, r, { foco: V(x + 10, 0, 0), racha: true, mb: 4, japon: true, expo: 1.0, sombra: 24 });
  const rec = coche(K, x, {});
  bobinas(K, x, rec, { luzEn: x, luz: 1.2 });
  ventanaCoche(K, x, 1, 5.0, 1.2);
  campo(K, x, 1.0, 1, true);
  const T = B.T.a2027, x27 = X.x13(M.dos) + 58, k27 = sm(t, M.japon - 0.1, M.dos + 0.15);
  T.visible = true; T.position.set(x27, 5.4 + 1.6 * (1 - k27), 0); T.rotation.set(0, -Math.PI / 2, 0);
  T.scale.setScalar(Math.max(0.001, k27));
  camRel(K, R13, t, x, true);
  K.cartel(r, { txt: 'HONDA · JAPÓN', y: 0.70, fr: 0.5, caja: true, op: fade(K, t, M.honda + 0.05, t1 - 0.1) });
  oscuro(r, t, t0, 0.03);
}
// 14 · «Mándaselo a quien dice que los eléctricos no sirven para viajar.»: la A10 otra vez, desde lo alto, con los cuatro; la cámara
//      baja hasta el fotograma 0 (bucle).
function p14(K, t, r) {
  const { F } = K;
  const t0 = F[14][0], FIN = X.FIN;
  const x = X.x14(t);
  base(K, r, { foco: V(x + 2, 0, 1), racha: true, mb: 4, sombra: t < 66.4 ? 30 : X.sol0.tam });
  const rec = coche(K, x, { convoy: true, kc: sm(t, t0, FIN) });
  bobinas(K, x, rec, { luzEn: x });
  ventanaCoche(K, x, 1, 5.5, 1.25, 1.2);
  K.UA.uX1.value.set(x - 2, x + 260, 0.62, 0.25); K.UA.uX1k.value = 1;
  campo(K, x, 1.0, 1, true);
  const k0 = R1[0];
  const keys = [[t0, -8, 9, 9, 20, 0, -0.6, 44], [65.6, -2, 4.5, 7, 8, 0.2, -0.3, 42], [67.2, 5.4, 2.15, 3.7, 0.5, 0.3, 0.0, 40],
    [FIN, k0[1], k0[2], k0[3], k0[4], k0[5], k0[6], k0[7]]];
  camRel(K, keys, t, x);
  oscuro(r, t, t0, 0.03);
}

// ------------------------------------------------------------------ el director: qué plano toca y lo pone
export function dirige(t, r, K) {
  const tc = window.T_CENTRO ?? t;
  let P = PL[PL.length - 1];
  for (const p of PL) if (tc >= p[0] && tc < p[1]) { P = p; break; }
  P[2](K, t, r);
  if (window.CAMREL) { const c = window.CAMREL, xs = X.xB; K.camara(V(xs + c[0], c[1], c[2]), V(xs + c[3], c[4], c[5]), c[6]); }   // solo para probar encuadres
  alrededor(K.MU, K.cam.position.x);
}
