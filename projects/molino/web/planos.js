// «El niño del molino»: LO QUE PASA EN EL TIEMPO. Cada plano = [inicio, fin, función]; los tiempos salen de la voz (historia.js: M, F).
// Reglas (FORMATO_HISTORIA_REAL): lo poco importante ≈ 1 s por plano; lo importante (el libro, el montaje, la máquina por dentro, la
// bombilla) claro y con su tiempo; cortos de oscuridad de 3–4 fotogramas; el último fotograma = el primero (bucle).
import * as THREE from 'three';
import { W } from './mundo.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
let ANG = null, X = null, PL = null;

// ------------------------------------------------------------------ preparación (una vez)
export async function preparar(K) {
  const { MU, IT, H, sm, lerp } = K, M = H.M, FIN = H.FIN;
  const { BI, ES, CA, FA } = IT;
  for (const g of [MU.G, BI.G, ES.G]) g.updateMatrixWorld(true);
  // velocidad de las aspas (vueltas/s): llenas en el gancho y al final; quietas en el montaje; arrancan con «empuja»; a cámara lenta
  // dentro de la dinamo; y el último tramo se ajusta para que el ángulo final = el del fotograma 0 (módulo media vuelta)
  const R0 = 0.85, lenta = 0.012;
  const w0 = t => {
    if (t < 17.72) return R0;
    if (t < M.empuja) return 0;
    if (t < 33.2) return R0 * sm(t, M.empuja, M.empuja + 1.7);
    if (t < 35.85) return lerp(R0, lenta, sm(t, 33.2, 33.65));
    return lerp(lenta, R0, sm(t, 35.85, 36.35));
  };
  const hz = 240, N = Math.ceil((FIN + 0.5) * hz), T11 = M.mandaselo - 0.1;
  const tabla = k => { const A = new Float64Array(N + 1); for (let i = 1; i <= N; i++) { const t = (i - 0.5) / hz; A[i] = A[i - 1] + TAU * w0(t) * (t > T11 ? k : 1) / hz; } return A; };
  let A = tabla(1);
  const iF = Math.round(FIN * hz), i11 = Math.round(T11 * hz), resto = A[iF] - A[i11], obj = Math.round(A[iF] / Math.PI) * Math.PI;
  A = tabla((obj - A[i11]) / resto); ANG = A;
  // puntos del mundo
  const Mq = MU.Mq, C = MU.C;
  const ds = MU.ENV.dir.clone(); ds.y = 0; ds.normalize();
  X = {
    ds, lat: V(-ds.z, 0, ds.x),
    B: Mq.G.localToWorld(V(0, 0, 0)), hub: Mq.G.localToWorld(V(0, 0, 0.19)), eje: Mq.G.localToWorld(V(-0.42, 0.035, 0)),
    horq: Mq.G.localToWorld(V(0.542, 0.03, 0)), din: Mq.dinamo.getWorldPosition(V()), iman: Mq.iman.getWorldPosition(V()),
    pedalI: Mq.G.localToWorld(V(0, -0.17, -0.14)), cadena: Mq.G.localToWorld(V(-0.2, 0.06, 0.046)),
    ventana: C.localToWorld(C.userData.ventana.clone()), bombilla: C.userData.globo.getWorldPosition(V()),
    chico: MU.chico ? MU.chico.G.position.clone().add(V(0, 1.42, 0)) : V(1.4, 1.42, 3.6),
    BL: (x, y, z) => BI.G.localToWorld(V(x, y, z)), EL: (x, y, z) => ES.G.localToWorld(V(x, y, z)), CL: (x, y, z) => C.localToWorld(V(x, y, z)),
    bg: K.scene.background, sol0: MU.ENV.sol.intensity, solCol: MU.ENV.sol.color.clone(),
    niebla: new THREE.FogExp2(0x2a2019, 0.045), fondoNiebla: new THREE.Color(0x2a2019),
  };
  // el cielo: una esfera propia con la foto (HDRI), girada igual que el horizonte del suelo (mundo.js). El fondo de three
  // (scene.background) salía mal en el fotograma en que también se pinta la sombra de la bombilla: una «caja» marrón o de madera
  // en lugar del cielo (en el primer fotograma de cada proceso y al final, 53.06 s)
  {
    const mat = new THREE.ShaderMaterial({
      uniforms: { tEnv: { value: MU.ENV.hdr }, uRot: { value: K.scene.backgroundRotation.y }, uK: { value: K.scene.backgroundIntensity ?? 1 } },
      vertexShader: `varying vec3 vDir;
        void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `uniform sampler2D tEnv; uniform float uRot, uK; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir); float c = cos(uRot), s = sin(uRot); d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
          vec2 u = vec2(atan(d.z, d.x) * 0.1591549431 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.3183098862 + 0.5);
          gl_FragColor = vec4(texture2D(tEnv, u).rgb * uK, 1.0);
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    const cielo = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), mat);
    cielo.frustumCulled = false; cielo.renderOrder = -1000; cielo.name = 'cielo';
    K.scene.add(cielo); X.cielo = cielo; X.bg = null; K.scene.background = null;
  }
  // piezas de la torre: transformaciones de partida (para el montaje)
  X.piezas = MU.T.userData.piezas.map(p => {
    const bb = new THREE.Box3().setFromObject(p.m), c = bb.getCenter(V());
    return { ...p, c, p0: p.m.position.clone(), q0: p.m.quaternion.clone(), s0: p.m.scale.clone(), fuera: V(c.x, 0, c.z).normalize() };
  });
  X.nudos = []; MU.T.traverse(o => { if (o.isMesh && o.geometry.type === 'TorusGeometry') X.nudos.push({ m: o, p0: o.position.clone() }); });
  X.libroE0 = BI.libroE.position.clone();
  // planos: rutas de cámara (claves [t, cámara xyz, mira xyz, fov]) ya en coordenadas del mundo
  const tr = (keys, f) => keys.map(k => { const p = f(k[1], k[2], k[3]), m = f(k[4], k[5], k[6]); return [k[0], p.x, p.y, p.z, m.x, m.y, m.z, k[7]]; });
  const id = (x, y, z) => V(x, y, z);
  const c = W.campo, cp = (o, dd, h, l = 0) => { const p = o.clone().addScaledVector(X.ds, -dd).addScaledVector(X.lat, l); p.y = h; return p; };
  const pup = c.clone(), lata = V(c.x + 2.6, 0, c.z - 1.2), maiz = V(c.x + 7, 0, c.z + 6);
  const camP = (t, o, dd, h, l, mh, fov) => { const p = cp(o, dd, h, l); return [t, p.x, p.y, p.z, o.x, mh, o.z, fov]; };
  X.rutas = {
    p1: tr([[0, 3.5, 1.0, 7.5, -1.2, 3.0, 0.8, 50], [1.5, 3.2, 1.08, 7.0, -1.1, 3.1, 0.8, 50], [2.3, 2.0, 3.0, 4.6, -0.2, 4.4, 0.7, 45], [2.9, 1.25, 4.75, 3.0, 0.05, 5.2, 0.6, 40]], id),
    // la bici de perfil, por detrás (−Z): se ve entera, la horquilla vacía y la dinamo; las aspas giran detrás, sin taparla
    p1c: tr([[2.9, 0.0, 5.33, -2.6, -0.1, 5.2, 0.42, 46], [4.2, -0.12, 5.36, -2.4, -0.1, 5.2, 0.42, 46]], id),
    p2a: [camP(4.1, pup, 2.6, 0.62, -0.35, 0.5, 46), camP(5.35, pup, 2.25, 0.6, 0.0, 0.5, 46)],     // bajo y entero: el pupitre contra el cielo
    p2b: [camP(5.25, lata, 0.62, 1.28, -0.12, 0.47, 36), camP(6.5, lata, 0.5, 1.2, 0.1, 0.47, 36)],     // desde arriba: la lata, vacía
    p2c: [camP(6.4, maiz, 7.5, 0.55, -1.2, 1.0, 46), camP(8.1, maiz, 6.6, 0.7, 0.8, 1.05, 46)],
    p3: tr([[8.0, 1.6, 1.6, -0.35, 2.87, 1.52, -0.5, 40], [9.3, 1.15, 1.68, -0.25, 2.5, 1.42, 0.25, 42], [10.6, 1.15, 1.5, -1.25, 0.6, 1.15, 1.0, 44],
      [12.0, 0.25, 1.6, -0.55, -1.0, 1.25, -1.6, 44], [13.6, -0.35, 1.48, -0.95, -0.6, 1.38, -2.1, 40]], X.BL),
    p4a: tr([[13.5, -0.42, 1.52, -1.2, -0.58, 1.4, -1.95, 34], [14.55, -0.45, 1.47, -1.32, -0.58, 1.4, -1.9, 34]], X.BL),
    p4b: tr([[14.5, 0.95, 1.3, 1.5, 0.95, 0.79, 0.95, 36], [15.4, 0.95, 1.2, 1.4, 0.94, 0.8, 0.94, 36], [16.6, 0.94, 1.08, 1.3, 0.93, 0.83, 0.94, 36],
      [17.25, 0.93, 1.0, 1.2, 0.93, 0.85, 0.95, 36], [17.75, 0.92, 0.9, 1.02, 0.92, 0.88, 0.95, 36]], X.BL),
    // el montón de chatarra, de cara (ejes del montón: Ch.rotation.y = 2.46) y las piezas, cada una en su sitio
    p5a: tr([[17.7, 0.15, 0.95, 2.9, 0, 0.32, -0.05, 46], [19.45, 0.05, 0.8, 2.4, 0, 0.3, -0.05, 46]], (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), 2.46).add(W.chatarra)),
    // el tubo, desde una punta (en vertical en el encuadre): las dos mitades se separan a izquierda y derecha
    p5b: tr([[19.35, 1.22, 0.95, -0.445, -0.235, 0.05, 0.085, 40], [20.7, 1.03, 0.85, -0.376, -0.235, 0.05, 0.085, 40]], (x, y, z) => V(x, y, z).add(W.tubo)),
    p5c: tr([[20.6, 0.8, 1.3, 0.95, 0, 0.05, 0, 40], [22.15, 0.55, 1.05, 0.65, 0, 0.08, 0, 40]], (x, y, z) => V(x, y, z).add(W.taller)),
    // los troncos se levantan del suelo (se ven tumbados al empezar) y la cámara sube con la torre hasta la bici
    p5d: tr([[22.05, 4.6, 1.3, 6.2, 0.3, 1.0, 0.3, 56], [23.3, 3.6, 1.9, 5.4, 0.0, 3.2, 0.35, 52], [24.35, 1.6, 4.3, 3.4, 0.0, 5.05, 0.5, 44]], id),
    p6a: tr([[24.3, 0.95, 5.05, 2.65, 0.0, 5.2, 0.6, 42], [26.25, 0.72, 5.12, 2.25, 0.0, 5.2, 0.6, 42]], id),
    // «y las aspas giran los pedales: la bici pedalea sola»: UN solo movimiento por detrás (−Z) y desde arriba: primero cerca de la
    // biela (los dos pedales y las aspas detrás, girando juntos) y luego se aleja y sube hasta la bici entera pedaleando sola en la torre
    p6b: tr([[26.2, 0.62, 5.78, -1.05, 0.0, 5.12, 0.4, 40], [27.6, 0.8, 5.92, -1.45, 0.0, 5.13, 0.42, 40], [28.6, 1.35, 6.12, -2.2, -0.03, 5.12, 0.44, 42],
      [30.1, 1.2, 6.0, -2.65, -0.05, 5.12, 0.45, 44]], id),
    p7a: tr([[30.05, -0.25, 4.98, 0.53, -0.1, 5.12, 0.466, 38], [31.05, -0.31, 5.0, 0.53, -0.2, 5.14, 0.466, 38]], id),
    // la rueda de atrás desde el lado −Z (el de la dinamo): las aspas giran DETRÁS de la bici (desde +Z pasaban por delante de la cámara)
    p7b: tr([[31.0, -0.72, 5.32, -0.3, -0.42, 5.235, 0.42, 40], [32.55, -0.9, 5.42, -0.5, -0.45, 5.3, 0.42, 44]], id),
    p7c: tr([[32.5, -0.78, 5.62, 0.04, -0.58, 5.53, 0.386, 34], [33.35, -0.72, 5.59, 0.1, -0.585, 5.54, 0.386, 34]], id),
  };
  // la dinamo de cerca: cámara a −Z (la media carcasa de ese lado se aparta)
  { const m = X.iman, d = X.din;
    X.rutas.p7d = [[33.3, m.x - 0.07, m.y + 0.05, m.z - 0.22, m.x, m.y, m.z, 34], [34.7, m.x - 0.04, m.y + 0.035, m.z - 0.165, m.x, m.y, m.z, 34], [36.1, m.x - 0.02, m.y + 0.06, m.z - 0.2, m.x, m.y + 0.01, m.z, 36]];
    X.dinMira = d; }
  // dentro de la casa, desde el fondo (la pared de atrás está en z −1.44): la familia, de espaldas, alrededor de la bombilla
  X.rutas.p8b = tr([[37.2, 0.55, 1.32, -1.28, 0.55, 1.5, 0.45, 56], [38.35, 0.55, 1.3, -1.18, 0.55, 1.58, 0.45, 56]], X.CL);
  // la corriente baja por el cable, por la pata de la torre, hasta la casa (todo el recorrido en vertical en el encuadre)
  X.rutas.p7e = tr([[36.0, 1.2, 2.4, 5.5, -0.9, 3.6, 0.7, 50], [37.3, 1.0, 2.5, 5.0, -1.1, 2.9, 0.9, 50]], id);
  // fuera: la casa con la ventana encendida, el chico y el molino girando (todo en el encuadre)
  X.rutas.p8c = tr([[38.25, 2.9, 0.75, 7.9, -1.45, 2.75, 0.95, 54], [39.5, 2.7, 0.8, 7.6, -1.45, 2.8, 0.95, 54]], id);
  X.rutas.p9 = tr([[39.4, 0.15, 2.2, -6.6, 0, 2.3, 1.0, 40], [41.2, 0.08, 2.05, -5.0, 0, 2.2, 1.0, 40], [42.4, -3.4, 3.0, -4.2, 0, 1.8, 2.0, 48],
    [43.3, -0.7, 2.35, -3.0, 0.1, 2.9, 2.0, 46], [46.1, -0.45, 2.55, -2.4, 0.1, 3.15, 2.0, 46]], X.EL);
  X.rutas.p10a = tr([[46.0, 0.95, 1.22, 1.47, 0.95, 0.79, 0.98, 36], [47.5, 0.95, 1.06, 1.27, 0.95, 0.79, 0.98, 36]], X.BL);
  X.rutas.p10b = tr([[47.45, 0.95, 1.06, 1.27, 0.95, 0.79, 0.98, 36], [48.2, 1.2, 2.6, 2.6, 0.8, 0.7, 0.6, 44], [49.7, 2.4, 7.2, 7.6, 0.2, 0.0, -2.0, 52]], X.BL);
  // de la chatarra (con lo que empezó) al molino encendido = el fotograma 0
  X.rutas.p11 = tr([[49.6, 5.6, 1.1, 3.2, 4.2, 0.35, 0.2, 44], [50.9, 4.4, 1.15, 5.1, 1.5, 1.8, 1.4, 46], [52.3, 3.55, 1.0, 7.45, -1.15, 2.95, 0.8, 50], [FIN, 3.5, 1.0, 7.5, -1.2, 3.0, 0.8, 50]], id);
  // electrones por el cable
  X.uCable = [];
  // planos
  PL = [
    [0, 2.9, p1], [2.9, F(2)[0], p1c],
    [F(2)[0], 5.3, p2a], [5.3, 6.45, p2b], [6.45, F(3)[0], p2c],
    [F(3)[0], F(4)[0], p3], [F(4)[0], 14.5, p4a], [14.5, F(5)[0], p4b],
    [F(5)[0], 19.4, p5a], [19.4, 20.68, p5b], [20.68, 22.1, p5c], [22.1, F(6)[0], p5d],
    [F(6)[0], 26.2, p6a], [26.2, F(7)[0], p6b],
    [F(7)[0], 31.0, p7a], [31.0, 32.5, p7b], [32.5, 33.3, p7c], [33.3, 36.05, p7d], [36.05, 37.25, p7e],
    [37.25, 38.3, p8b], [38.3, F(9)[0], p8c],
    [F(9)[0], F(10)[0], p9], [F(10)[0], 47.45, p10a], [47.45, M.mandaselo, p10b], [M.mandaselo, FIN + 1, p11],
  ];
  function F(n) { return H.F[n]; }
}
const angEn = t => { const x = Math.max(0, t * 240), i = Math.min(ANG.length - 2, Math.floor(x)); return ANG[i] + (ANG[i + 1] - ANG[i]) * (x - i); };

// ------------------------------------------------------------------ ayudas
function camR(K, ruta, t) { const c = K.claveEn(ruta, t); K.camara(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); }
function sol(K, centro, elev, k) {          // el «sol» (luz direccional del HDRI) se recoloca: elevación en grados, intensidad k
  const s = K.MU.ENV.sol, d = X.ds.clone().multiplyScalar(Math.cos(elev * Math.PI / 180)); d.y = Math.sin(elev * Math.PI / 180);
  s.target.position.copy(centro); s.position.copy(centro).addScaledVector(d, 60); s.intensity = k; s.target.updateMatrixWorld();
}
// estado base de cada fotograma: qué mundo se ve y su luz
function base(K, r, o) {
  const { MU, IT, scene } = K, { BI, ES, CA, FA } = IT;
  MU.G.visible = !!o.fuera; BI.G.visible = !!o.bib; ES.G.visible = !!o.esc;
  scene.background = o.fondo === 'niebla' ? X.fondoNiebla : null; X.cielo.visible = !o.fondo;
  scene.fog = o.niebla ? X.niebla : null;
  scene.environmentIntensity = o.env ?? 1;
  r.exposicion = o.expo ?? 0.5; r.bloom = o.bloom ?? 0.6; r.umbral = o.umbral ?? 3.0; r.mb = o.mb ?? 4;
  if (o.fuera) sol(K, o.solEn || V(0, 0, 0), 3, X.sol0 * 2.2);
  else if (o.bib) sol(K, K.IT.BI.G.position, 11, 3.2);
  else sol(K, V(0, -500, 0), 10, 0);
  // fuera: lo que hay según la historia (la torre y la bici existen desde el montaje)
  const L = MU.C.userData;
  const luzOn = o.luz ?? 0; L.luz.intensity = 40 * luzOn; L.vidrio.emissiveIntensity = 6 * luzOn;
  if (L.luz.castShadow !== !!o.sombraCasa) L.luz.castShadow = !!o.sombraCasa;
  MU.T.visible = o.torre ?? true; MU.Mq.G.visible = o.bici ?? true; MU.cable.visible = o.cable ?? true;
  if (MU.chico) MU.chico.G.visible = o.chico ?? true;
  MU.elec.visible = false;
  MU.VI.userData.mat.uniforms.uOp.value = 0;
  CA.pup.visible = CA.lata.visible = CA.maiz.visible = CA.grieta.visible = !!o.campo;
  CA.tubo.visible = CA.taller.visible = !!o.taller;
  FA.forEach(p => { p.G.visible = !!o.familia; });
  BI.MAR.visible = !!o.mar; BI.env.position.y = 0; BI.techo.visible = true; BI.env.children.forEach(m => { if (m !== BI.techo) m.visible = true; });
  BI.LB.G.visible = !!o.libro; BI.MV.G.visible = false; BI.LB.G.scale.set(1, 1, 1);
  if (BI.chico) BI.chico.G.visible = o.chicoBib ?? !!o.bib;
  BI.abierto.visible = !!o.bib && !o.libro;
  // la torre y la bici montadas (el montaje de la frase 5 las desmonta)
  montaje(K, 99);
  MU.Mq.G.position.copy(W.bici); MU.Mq.G.rotation.set(0, 0, 0);
}
const fade = (K, t, a, b, e = 0.18) => K.fade(t, a, b, e);
const oscuro = (r, t, tc, d = 0.035) => { r.negro = Math.min(r.negro ?? 1, Math.min(1, Math.abs(t - tc) / d)); };
function maquina(K, t, apertura = 0) { K.MU.Mq.pon(-angEn(t), apertura, 1); }
function casaLuz(K, k) { const L = K.MU.C.userData; L.luz.intensity = 40 * k; L.vidrio.emissiveIntensity = 6 * k; }

// el montaje de la torre (frase 5): t = segundo del vídeo (99 = montada)
function montaje(K, t) {
  const { eo, sm } = { eo: x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3), sm: K.sm };
  const q = new THREE.Quaternion(), up = V(0, 1, 0);
  let ip = 0;
  for (const p of X.piezas) {
    const m = p.m;
    if (t >= 90) { m.position.copy(p.p0); m.quaternion.copy(p.q0); m.scale.copy(p.s0); m.visible = true; continue; }
    if (p.tipo === 'poste') {
      const k = eo(sm(t, 22.15 + ip * 0.07, 22.75 + ip * 0.07)); ip++;
      // antes de levantarse, cada tronco está TUMBADO en el suelo hacia fuera (90° + los 10,7° que se inclina hacia dentro), apoyado
      // en su radio (0,075): ni flota ni se mete en la tierra
      const ax = new THREE.Vector3().crossVectors(up, p.fuera).normalize();
      q.setFromAxisAngle(ax, (1 - k) * 1.758);
      const a = p.a; m.quaternion.copy(q); m.position.copy(a).sub(a.clone().applyQuaternion(q)); m.position.y += 0.075 * (1 - k); m.scale.set(1, 1, 1); m.visible = true;
    } else {
      const t0 = p.tipo === 'trav' ? 22.42 + (p.y / W.HT) * 0.5 : p.tipo === 'diag' ? 22.62 + (p.y / W.HT) * 0.4 : 23.0;
      const k = eo(sm(t, t0, t0 + 0.38)), s = Math.max(0.0001, k);
      const off = p.tipo === 'tabla' ? V(0, 0.9 * (1 - k) * (1 - k), 0) : p.fuera.clone().multiplyScalar(1.1 * (1 - k) * (1 - k)).add(V(0, 0.5 * (1 - k) * (1 - k), 0));
      m.quaternion.copy(p.q0); m.scale.copy(p.s0).multiplyScalar(s);
      m.position.copy(p.p0).add(p.c.clone().multiplyScalar(1 - s)).sub(p.p0.clone().multiplyScalar(1 - s)).add(off);
      m.visible = k > 0.001;
    }
  }
  for (const n of X.nudos) { const k = t >= 90 ? 1 : eo(sm(t, 22.95, 23.3)); n.m.scale.setScalar(Math.max(0.0001, k)); n.m.visible = k > 0.001; }
}

// ------------------------------------------------------------------ LOS PLANOS
// 1 · «Un niño de catorce años saca luz del viento con una bici rota.»
function p1(t, r, K) {
  base(K, r, { fuera: 1, luz: 1, sombraCasa: 1, mb: 5 });
  camR(K, X.rutas.p1, t); maquina(K, t);
  K.MU.VI.userData.mat.uniforms.uT.value = t; K.MU.VI.userData.mat.uniforms.uOp.value = 0.9 * K.sm(t, 2.0, 2.5);
  K.et(r, '14 AÑOS', X.chico, t < 0.05 ? 1 : 1 - K.sm(t, 1.45, 1.75), { dy: 0.1 });
}
function p1c(t, r, K) {
  base(K, r, { fuera: 1, luz: 1, mb: 6 });
  camR(K, X.rutas.p1c, t); maquina(K, t);
  K.MU.VI.userData.mat.uniforms.uT.value = t; K.MU.VI.userData.mat.uniforms.uOp.value = 0.9 * (1 - K.sm(t, 3.0, 3.6));
  K.et(r, 'BICI ROTA', X.horq, fade(K, t, 3.1, 4.1), { dy: -0.16, sub: 'sin rueda delantera' });
  oscuro(r, t, K.H.F[2][0]);
}
// 2 · «Sin colegio, sin dinero… y en plena hambruna.»
function p2a(t, r, K) {
  base(K, r, { fuera: 1, campo: 1, torre: false, bici: false, cable: false, chico: false, solEn: W.campo, mb: 3 });
  camR(K, X.rutas.p2a, t);
  K.et(r, 'SIN COLEGIO', W.campo.clone().add(V(0, 0.8, 0)), fade(K, t, 4.3, 5.3, 0.12));
}
function p2b(t, r, K) {
  base(K, r, { fuera: 1, campo: 1, torre: false, bici: false, cable: false, chico: false, solEn: W.campo, mb: 3 });
  camR(K, X.rutas.p2b, t);
  K.et(r, 'SIN DINERO', V(W.campo.x + 2.6, 0.56, W.campo.z - 1.2), fade(K, t, 5.42, 6.45, 0.12));
}
function p2c(t, r, K) {
  base(K, r, { fuera: 1, campo: 1, torre: false, bici: false, cable: false, chico: false, solEn: V(W.campo.x + 7, 0, W.campo.z + 6), mb: 3 });
  camR(K, X.rutas.p2c, t);
  K.et(r, 'HAMBRUNA', V(W.campo.x + 7, 1.7, W.campo.z + 6), fade(K, t, 6.75, 8.0, 0.15), { sub: 'Malawi, 2001–2002' });
  oscuro(r, t, K.H.F[3][0]);
}
// 3 · «Malawi, 2002. William sigue estudiando solo, en la biblioteca del pueblo.»
function p3(t, r, K) {
  base(K, r, { bib: 1, env: 0.5, expo: 0.85, mb: 3 });
  camR(K, X.rutas.p3, t);
  const BI = K.IT.BI; BI.matHaz.uniforms.uOp.value = 0.22;
  K.et(r, 'MALAWI · 2002', BI.G.localToWorld(BI.G.userData.malawi.clone()), fade(K, t, 8.15, 9.7, 0.15), { dy: 0.12, caja: 1 });
  if (BI.chico) K.et(r, 'WILLIAM', BI.chico.G.localToWorld(V(0, 1.72, 0)), fade(K, t, 10.0, 11.7, 0.15), { dy: 0.1 });
}
// 4 · «Y allí encuentra un libro: un molino puede hacer electricidad.»
function p4a(t, r, K) {
  base(K, r, { bib: 1, env: 0.5, expo: 0.85, mb: 3 });
  camR(K, X.rutas.p4a, t);
  const BI = K.IT.BI, k = K.eio(K.sm(t, 13.72, 14.38));
  BI.libroE.position.copy(X.libroE0).add(V(0, 0.01 * k, 0.17 * k)); BI.libroE.rotation.x = -0.1 * k;
  BI.matHaz.uniforms.uOp.value = 0.22;
  r.dof = { ap: 0.006, foco: K.cam.position.distanceTo(BI.G.localToWorld(X.libroE0.clone())) };
}
function p4b(t, r, K) {
  base(K, r, { bib: 1, env: 0.5, expo: 0.85, libro: 1, chicoBib: false, mb: 4 });
  camR(K, X.rutas.p4b, t);
  const BI = K.IT.BI, LB = BI.LB, { sm, eio } = K;
  BI.libroE.position.copy(X.libroE0); BI.libroE.rotation.x = 0; BI.matHaz.uniforms.uOp.value = 0.12;
  LB.tapa.rotation.z = Math.PI * eio(sm(t, 14.78, 15.32));
  const eo = x => 1 - Math.pow(1 - x, 3);
  LB.piv.rotation.x = Math.PI / 2 * (1 - eo(sm(t, 15.34, 15.82)));      // plegadas hacia el lector: no se salen del libro
  LB.pivB.rotation.x = Math.PI / 2 * (1 - eo(sm(t, 15.62, 16.05)));
  LB.aspasC.rotation.z = t > 15.55 ? -(t - 15.55) * (4 + 8 * sm(t, 15.55, 16.3)) : 0;
  LB.matCable.uniforms.uK.value = -0.1 + 1.2 * sm(t, 16.2, 16.6);
  const on = sm(t, 16.5, 16.66); LB.bombM.emissiveIntensity = 1.5 * on; LB.luzB.intensity = 0.08 * on;     // luz suave: no quema el papel
  K.et(r, 'MOLINO', LB.torreC.localToWorld(V(0, 0.08, 0)), fade(K, t, 15.5, 16.4, 0.12), { dy: 0.1 });
  K.et(r, 'ELECTRICIDAD', LB.bombC.localToWorld(V(0, 0.04, 0)), fade(K, t, 16.62, 17.5, 0.12), { dy: 0.1 });
  r.dof = { ap: 0.004, foco: K.cam.position.distanceTo(LB.G.localToWorld(V(0, 0.05, 0))) };
  oscuro(r, t, K.H.F[5][0], 0.05);
}
// 5 · «Lo construye con chatarra: tubos de plástico, un ventilador de tractor, troncos… y la bici.»
function baseMontaje(K, r, t, o = {}) {
  base(K, r, { fuera: 1, taller: 1, chico: false, cable: t > 23.95, bici: t > M5(K).bici5, solEn: W.chatarra, mb: 4, ...o });
  montaje(K, t);
  maquina(K, t);
  const CA = K.IT.CA;
  CA.taller.visible = t > 20.6 && t < 22.1;
}
const M5 = K => K.H.M;
function p5a(t, r, K) {
  baseMontaje(K, r, t); camR(K, X.rutas.p5a, t);
  K.et(r, 'CHATARRA', V(W.chatarra.x, 0.75, W.chatarra.z), fade(K, t, 18.0, 19.35, 0.15));
}
function p5b(t, r, K) {
  baseMontaje(K, r, t); camR(K, X.rutas.p5b, t);
  const CA = K.IT.CA, k = K.eio(K.sm(t, 19.8, 20.3));
  CA.mitades[0].position.set(0, 0.035 * Math.sin(Math.PI * k), 0.13 * k); CA.mitades[0].rotation.x = 1.5 * k;
  K.et(r, 'TUBOS DE PLÁSTICO', CA.tubo.position.clone().add(V(0, 0.12, 0)), fade(K, t, 19.5, 20.65, 0.12), { sub: 'cortados por la mitad' });
}
function p5c(t, r, K) {
  baseMontaje(K, r, t); camR(K, X.rutas.p5c, t);
  const CA = K.IT.CA, eo = x => 1 - Math.pow(1 - x, 3);
  CA.mitades[0].position.set(0, 0, 0.13); CA.mitades[0].rotation.x = 1.5;
  CA.aspas2.forEach((a, i) => { const k = eo(K.sm(t, 20.85 + i * 0.16, 21.35 + i * 0.16)); a.m.position.copy(a.p0).add(V(0, 0.65 * (1 - k), 0.5 * (1 - k))); a.m.rotation.set(a.r0.x, a.r0.y, a.r0.z + 1.4 * (1 - k)); a.m.visible = k > 0.001; });
  K.et(r, 'VENTILADOR DE TRACTOR', CA.taller.position.clone().add(V(0, 0.08, 0)), fade(K, t, 20.75, 22.05, 0.12));
}
function p5d(t, r, K) {
  baseMontaje(K, r, t, { mb: 5 }); camR(K, X.rutas.p5d, t);
  const M = K.H.M, k = Math.min(1, Math.max(0, (t - M.bici5) / 0.55)), e = 1 - Math.pow(1 - k, 3);
  K.MU.Mq.G.position.copy(W.bici).add(V(0, 2.3 * (1 - e) * (1 - e), 0)); K.MU.Mq.G.rotation.z = 0.12 * (1 - e);
  K.et(r, 'TRONCOS', V(0.75, 2.2, 0.75), fade(K, t, 22.25, 23.25, 0.12));
  K.et(r, 'LA BICI', X.B.clone().add(V(0, 0.15, 0)), fade(K, t, M.bici5 + 0.2, F6(K), 0.12));
}
const F6 = K => K.H.F[6][0];
// 6 · «El viento empuja las aspas, y las aspas giran los pedales: la bici pedalea sola.»
function p6a(t, r, K) {
  base(K, r, { fuera: 1, chico: false, mb: 6 }); camR(K, X.rutas.p6a, t); maquina(K, t);
  const u = K.MU.VI.userData.mat.uniforms; u.uT.value = t; u.uOp.value = 0.95 * K.sm(t, 24.32, 24.7);
  K.et(r, 'VIENTO', V(0.45, 5.75, 1.7), fade(K, t, 24.45, 25.6, 0.12));
}
function p6b(t, r, K) {
  base(K, r, { fuera: 1, chico: false, mb: 6 }); camR(K, X.rutas.p6b, t); maquina(K, t);
  K.et(r, 'PEDALES', X.B.clone().add(V(0, 0.0, -0.14)), fade(K, t, 27.1, 28.05, 0.1), { dy: 0.2, sub: 'unidos a las aspas' });
  r.dof = { ap: 0.006, foco: K.cam.position.distanceTo(X.B) };
}
// 7 · «La cadena mueve la rueda, y la rueda, una dinamo: dentro, un imán gira rodeado de cobre.»
function p7a(t, r, K) {
  base(K, r, { fuera: 1, chico: false, mb: 6 }); camR(K, X.rutas.p7a, t); maquina(K, t);
  K.et(r, 'CADENA', X.cadena, fade(K, t, 30.15, 30.95, 0.1), { dy: 0.16 });
  r.dof = { ap: 0.006, foco: K.cam.position.distanceTo(X.cadena) };
}
function p7b(t, r, K) {
  base(K, r, { fuera: 1, chico: false, mb: 6 }); camR(K, X.rutas.p7b, t); maquina(K, t);
  K.et(r, 'RUEDA', X.eje.clone().add(V(0, 0.33, 0)), fade(K, t, 31.08, 32.45, 0.12));
}
function p7c(t, r, K) {
  base(K, r, { fuera: 1, chico: false, mb: 6 }); camR(K, X.rutas.p7c, t); maquina(K, t);
  K.et(r, 'DINAMO', X.din.clone().add(V(-0.02, 0.06, 0)), fade(K, t, 32.6, 33.3, 0.1), { sub: 'la de la luz de la bici' });
  r.dof = { ap: 0.006, foco: K.cam.position.distanceTo(X.din) };
}
function p7d(t, r, K) {
  base(K, r, { fuera: 1, chico: false, mb: 6, expo: 0.55 }); camR(K, X.rutas.p7d, t);
  maquina(K, t, K.eio(K.sm(t, 33.45, 33.95)));
  K.et(r, 'IMÁN', X.iman.clone(), fade(K, t, 34.15, 35.3, 0.12), { dy: 0.16, dx: 0.12 });
  K.et(r, 'COBRE', K.MU.Mq.bobina.localToWorld(V(0.017, 0.012, 0)), fade(K, t, 35.45, 36.05, 0.1), { dy: -0.16, dx: -0.1 });
  electrones(K, t);
  r.dof = { ap: 0.003, foco: K.cam.position.distanceTo(X.iman) };
}
function electrones(K, t, esc = 1) {
  const MU = K.MU, f = K.sm(t, 35.95, 37.25), m4 = new THREE.Matrix4(), s = V(1, 1, 1), q = new THREE.Quaternion();
  if (f <= 0) return;
  MU.elec.visible = true;
  for (let i = 0; i < MU.NE; i++) {
    const u = ((i / MU.NE + t * 0.22) % 1 + 1) % 1;
    s.setScalar(u < f ? esc : 0.0001); m4.compose(MU.curvaCable.getPointAt(u), q, s); MU.elec.setMatrixAt(i, m4);
  }
  MU.elec.instanceMatrix.needsUpdate = true;
}
// 7→8 · la corriente baja por el cable, de la dinamo a la casa (puntos de luz: se ven desde lejos)
function p7e(t, r, K) {
  base(K, r, { fuera: 1, chico: false, mb: 5 }); maquina(K, t); electrones(K, t, 3.5);
  camR(K, X.rutas.p7e, t);
  casaLuz(K, 0);
}
// 8 · «Y en su casa se enciende una bombilla.»
function p8b(t, r, K) {
  base(K, r, { fuera: 1, familia: 1, sombraCasa: 1, chico: false, mb: 3, expo: 0.6 });
  camR(K, X.rutas.p8b, t); maquina(K, t);
  const M = K.H.M, a = t - M.enciende;
  const k = a < 0 ? 0 : a < 0.05 ? 0.5 : a < 0.09 ? 0.08 : a < 0.14 ? 0.8 : a < 0.18 ? 0.35 : Math.min(1, 0.35 + (a - 0.18) * 4);
  casaLuz(K, k);
}
function p8c(t, r, K) {
  base(K, r, { fuera: 1, familia: 1, luz: 1, sombraCasa: 1, mb: 5 });
  camR(K, X.rutas.p8c, t); maquina(K, t);
  oscuro(r, t, K.H.F[9][0], 0.06);
}
// 9 · «Cinco años después lo cuenta en un escenario, con su poco inglés: «Lo intenté… y lo conseguí».»
function p9(t, r, K) {
  base(K, r, { esc: 1, fondo: 'negro', env: 0.015, expo: 0.9, mb: 3, bloom: 1.0, umbral: 2.0 });
  camR(K, X.rutas.p9, t);
  const ES = K.IT.ES, M = K.H.M, { sm } = K;
  const foco = sm(t, 40.0, 40.25); ES.foco.intensity = 2600 * foco; ES.relleno.intensity = 60 * foco; ES.cono.material.uniforms.uOp.value = 0.11 * foco;
  const fa = K.fade(t, 39.47, 41.15, 0.25); ES.ano.material.opacity = fa; ES.ano.material.emissiveIntensity = 1.2 * fa; ES.ano.visible = fa > 0.003;
  const f1 = sm(t, M.intente - 0.12, M.intente + 0.2), f2 = sm(t, M.consegui - 0.12, M.consegui + 0.2);
  ES.f1.material.opacity = f1; ES.f1.material.emissiveIntensity = 0.9 * f1; ES.f1.visible = f1 > 0.003;
  ES.f2.material.opacity = f2; ES.f2.material.emissiveIntensity = 0.9 * f2; ES.f2.visible = f2 > 0.003;
  ES.f1.position.y = 3.55 + 0.06 * (1 - f1); ES.f2.position.y = 3.2 + 0.06 * (1 - f2);
  K.cartel(r, { txt: '5 AÑOS DESPUÉS', x: 0, y: 0.8, fr: 0.5, op: fade(K, t, 39.5, 41.1, 0.18) });
  if (ES.el) K.et(r, 'EN INGLÉS', X.EL(0, 2.65, 0), fade(K, t, 42.55, 43.3, 0.1), { dy: 0.1 });
  oscuro(r, t, K.H.F[10][0], 0.05);
}
// 10 · «Hoy llevas en el bolsillo más que toda esa biblioteca.»
function p10a(t, r, K) {
  base(K, r, { bib: 1, env: 0.5, expo: 0.85, libro: 1, chicoBib: false, mb: 4 });
  camR(K, X.rutas.p10a, t);
  const BI = K.IT.BI, LB = BI.LB, MV = BI.MV, { sm, eio } = K;
  BI.libroE.position.copy(X.libroE0); BI.libroE.rotation.x = 0; BI.matHaz.uniforms.uOp.value = 0.16;
  LB.tapa.rotation.z = 0; LB.piv.rotation.x = LB.pivB.rotation.x = Math.PI / 2; LB.bombM.emissiveIntensity = 0; LB.luzB.intensity = 0; LB.matCable.uniforms.uK.value = -0.1;
  const k = eio(sm(t, 46.32, 46.66));
  LB.G.scale.set(1 - 0.63 * k, 1 - 0.72 * k, 1 - 0.43 * k); LB.G.visible = k < 0.999;
  MV.G.visible = k >= 0.999; MV.pant.material.emissiveIntensity = 1.4 * sm(t, 46.8, 47.0);
  r.dof = { ap: 0.003, foco: K.cam.position.distanceTo(LB.G.getWorldPosition(V())) };
  oscuro(r, t, K.H.F[10][0], 0.05);
}
function p10b(t, r, K) {
  base(K, r, { bib: 1, env: 0.55, expo: 0.85, mar: 1, niebla: 1, fondo: 'niebla', chicoBib: false, mb: 4 });
  camR(K, X.rutas.p10b, t);
  const BI = K.IT.BI, MV = BI.MV, { sm, eio } = K;
  BI.LB.G.visible = false; MV.G.visible = true; MV.pant.material.emissiveIntensity = 1.4;
  BI.matHaz.uniforms.uOp.value = 0.16 * (1 - sm(t, 47.5, 47.9));
  BI.techo.visible = t < 47.55; BI.env.children.forEach(m => { if (m.geometry && m.geometry.parameters && m.geometry.parameters.depth === 0.12) m.visible = t < 47.55; });
  BI.env.position.y = -3.1 * eio(sm(t, 47.55, 48.2));
  BI.uSub.value = t - 47.6;
  oscuro(r, t, K.H.M.mandaselo, 0.05);
}
// 11 · «Mándaselo a quien dice que no tiene con qué empezar.» → de la chatarra al molino encendido (= fotograma 0)
function p11(t, r, K) {
  base(K, r, { fuera: 1, luz: 1, sombraCasa: 1, mb: 5 });
  camR(K, X.rutas.p11, t); maquina(K, t);
  K.et(r, '14 AÑOS', X.chico, K.sm(t, K.H.FIN - 0.75, K.H.FIN - 0.05), { dy: 0.1 });
}

// ------------------------------------------------------------------ director
export function dirige(t, r, K) {
  if (window.DBG_CAM) { const c = window.DBG_CAM; base(K, r, { fuera: 1, luz: 1, sombraCasa: 1 }); maquina(K, t); K.camara(V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6]); return; }
  // el plano sale del CENTRO del obturador (no del subfotograma): si no, el fotograma de cada corte mezclaba los dos planos y el 0
  // (con subfotogramas antes de 0 s) mezclaba el último plano
  const tc = window.T_CENTRO ?? t;
  let p = tc < 0 ? PL[0] : PL[PL.length - 1];
  for (const q of PL) if (tc >= q[0] && tc < q[1]) { p = q; break; }
  r.negro = 1;
  p[2](t, r, K);
  if (window.DBG_MB) r.mb = window.DBG_MB;
  if (window.DBG_EXP) r.exposicion = window.DBG_EXP;
}
