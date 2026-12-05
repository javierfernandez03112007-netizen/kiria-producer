// «Si opositas a bombero: hay seis camillas… y una NUNCA puede subir en vertical» — las 6 camillas de la ficha de Adrián
// (Notion «SÁBADO 5», vídeo 2), versión REALISTA como la turbobomba y los puntales. UN solo sitio de verdad, de día: una
// carretera de montaña junto a un barranco de caliza (barranco_obj.js: foto HDRI de monte, PBR escaneado, bionda doblada,
// pared de ≈ 13,5 m, río, repisa y pozo de registro) donde un coche se ha salido. Cada camilla en su rescate:
//   palas en el asfalto (se cierran por debajo del herido) · nido subiendo en vertical por la pared (con flotadores, abajo
//   hay un río) · nest saliendo del pozo, equilibrada · Neil envolviendo a un herido en la repisa · jota entrando por la
//   puerta del coche · tablero espinal con el herido inmovilizado. Camillas: camillas_cuerda.js y camillas_carretera.js.
// Sin desenfoque, sin estelas, sin brillos; la cámara siempre en lo que pasa.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

let makeBarranco = null, CU = {}, CA = {};
try { ({ makeBarranco } = await import('./barranco_obj.js')); } catch (e) { console.log('aviso: sin barranco_obj.js (provisional)', e); }
try { CU = await import('./camillas_cuerda.js'); } catch (e) { console.log('aviso: sin camillas_cuerda.js (provisional)', e); }
try { CA = await import('./camillas_carretera.js'); } catch (e) { console.log('aviso: sin camillas_carretera.js (provisional)', e); }

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 1.0 });
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.03, 4000);

// ------------------------------------------------------------------ el mundo
// Ejes (barranco_obj.js): X a lo largo de la carretera, Y arriba, +Z hacia el barranco (la pared cae hacia +Z).
let B, AB, CO, JO, PA, TA, NI, NE, NL, HR;            // barranco, autobomba, coche, jota, palas, tablero, nido, nest, Neil, herido del río
const FF = [], ROPES = [];
let AFR = null, TRI = null;                           // bípode del borde de la pared y trípode del pozo
const W = (o, p) => { o.updateMatrixWorld(true); return o.localToWorld(p.clone()); };
const Wd = (o, d) => { o.updateMatrixWorld(true); return d.clone().transformDirection(o.matrixWorld); };
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };

// --- provisionales (mientras los ayudantes acaban sus módulos): misma API, cajas
function stubBarranco() {
  const G = new THREE.Group(), tierra = R.pbr('tierra'), asf = R.pbr('asfalto');
  const pl = (w, d, m, x, y, z) => { const p = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), 3), m); p.position.set(x, y, z); p.receiveShadow = true; G.add(p); };
  pl(240, 9, asf, 0, 0, 0); pl(240, 30, tierra, 0, -0.01, -20); pl(240, 20, tierra, 0, -14.2, 17);
  const pared = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(240, 14.2), 3), R.pbr('hormigon')); pared.position.set(0, -7.1, 5.8); G.add(pared);
  return { G, carreteraY: 0, cocheSitio: { pos: V(1, 0, 3.0), rotY: 0.25 }, autobombaSitio: { pos: V(-9, 0, 1.6), rotY: 0 }, asfaltoHerido: V(-2.5, 0, -1.7),
    tableroSitio: V(4.5, 0, -1.9), paredArriba: V(9.5, 0, 5.6), cuerdaArriba: V(9.5, 0, 6.75), paredAbajo: V(9.5, -14.2, 7.6), normalPared: V(0, 0, 1),
    repisa: V(-10.5, -7.2, 6.5), pozoBoca: V(20.5, 0, -5.45), pozoFondo: V(20.5, -4.6, -5.45), pozoRadio: 0.4, set() {}, pozoCorte() {} };
}
function stubCamilla(l = 2.1, w = 0.6, col = 0xd2461e) {
  const G = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(l, 0.18, w), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }));
  m.position.y = 0.09; m.castShadow = true; G.add(m);
  return { G, set() {}, argollaLocal: V(0, 1.2, 0), pacienteLocal: V(0, 0.2, 0), cabezaLocal: V(-l / 2, 0.2, 0), columnaLocal: [V(-0.6, 0.2, 0), V(0.3, 0.2, 0)] };
}

// cuerda estática de 11 mm entre dos puntos (cilindro que se estira cada fotograma)
const ROPE_MAT = new THREE.MeshStandardMaterial({ color: 0xd8471f, roughness: 0.85 });
function cuerda(r = 0.0055, mat = ROPE_MAT) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8, 1).translate(0, 0.5, 0), mat); m.castShadow = true; scene.add(m);
  m.userData.set = (a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(1, Math.max(1e-3, L), 1); };
  ROPES.push(m); return m;
}
// patas de aluminio (trípode del pozo y bípode del borde): de la cabeza a cada pie, con zapata negra y polea en la cabeza
const ALU = new THREE.MeshStandardMaterial({ color: 0xc3c7cc, metalness: 0.85, roughness: 0.32 });
const ALU2 = new THREE.MeshStandardMaterial({ color: 0x8e9399, metalness: 0.8, roughness: 0.45 });
const NEGRO = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 });
function patas(head, feet) {
  const G = new THREE.Group();
  for (const f of feet) {
    const d = f.clone().sub(head), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d.clone().normalize());
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, L * 0.55, 14).translate(0, -L * 0.275, 0), ALU);
    const inf = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, L * 0.5, 14).translate(0, -L * 0.75, 0), ALU2);
    const zap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 14).translate(0, -L + 0.025, 0), NEGRO);
    const pas = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 14).translate(0, -L * 0.55, 0), NEGRO);   // casquillo con pasador
    for (const m of [sup, inf, zap, pas]) { m.quaternion.copy(q); m.position.copy(head); m.castShadow = m.receiveShadow = true; G.add(m); }
  }
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 18), ALU); cab.position.copy(head).add(V(0, 0.03, 0)); cab.castShadow = true; G.add(cab);
  const pol = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 10, 24), ALU2); pol.position.copy(head).add(V(0, -0.1, 0)); G.add(pol);
  scene.add(G); return G;
}
// herido tumbado boca arriba (persona del kit): cabeza hacia «dir» (ángulo en Y), en «p»
function tumbado(seed, p, dir = 0) {
  const c = R.curioso({ seed }); c.posar('depie');
  const Gw = new THREE.Group(); Gw.add(c.G); c.G.position.set(0, 0, 0);
  const H = new THREE.Group(); H.add(Gw); Gw.rotation.x = -Math.PI / 2; Gw.position.y = 0.13; H.position.copy(p); H.rotation.y = dir; scene.add(H);
  return { G: H, P: c };
}

async function build() {
  // el barranco pone la foto HDRI, el sol y el cielo
  try { B = makeBarranco ? await makeBarranco(R, { renderer, scene }) : null; } catch (e) { console.log('aviso: barranco_obj.js falla, provisional', e); B = null; }
  if (!B) { const E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: 0.6, sombraTam: 40 }); B = stubBarranco(); B.E = E; }
  scene.add(B.G); B.G.updateMatrixWorld(true);
  await R.cargarCuerpos();

  // la autobomba, en el carril del barranco
  AB = R.autobomba({ luces: true }); AB.position.copy(B.autobombaSitio.pos); AB.rotation.y = B.autobombaSitio.rotY || 0; scene.add(AB);

  // el coche contra la bionda y la jota entrando por la puerta del conductor
  if (CA.makeCoche) {
    CO = CA.makeCoche(R, { puerta: 1, seed: 11 });
    CO.G.position.copy(B.cocheSitio.pos); CO.G.rotation.y = B.cocheSitio.rotY || 0; scene.add(CO.G);
    JO = CA.makeJota(R, { dentro: CO.jotaPose.dentro, radio: CO.jotaPose.radio });
    CO.G.add(JO.G); JO.G.position.copy(CO.jotaPose.pos); JO.G.quaternion.copy(CO.jotaPose.quat);
  } else { CO = stubCamilla(4.5, 1.8, 0x9aa0a6); CO.G.position.copy(B.cocheSitio.pos); scene.add(CO.G); CO.puertaLocal = V(0.3, 0.8, -0.9); JO = stubCamilla(1.8, 0.43, 0xa82c0e); CO.G.add(JO.G); JO.G.position.set(0.3, 0.5, -1.2); }

  // las palas, en el asfalto; el tablero espinal, al lado
  PA = CA.makePalas ? CA.makePalas(R, { paciente: true, seed: 4, abrir: 1 }) : stubCamilla(1.9, 0.43, 0xb0b4b8);
  PA.G.position.copy(B.asfaltoHerido); PA.G.rotation.y = 0.0; scene.add(PA.G);
  TA = CA.makeTablero ? CA.makeTablero(R, { paciente: true, seed: 6, inmovilizador: true }) : stubCamilla(1.84, 0.45, 0xe7ac0c);
  TA.G.position.copy(B.tableroSitio); TA.G.rotation.y = 0.35; scene.add(TA.G);

  // la nido, colgada de su eslinga, sube por la pared (con flotadores: abajo hay un río)
  NI = CU.makeNido ? CU.makeNido(R, { paciente: true, flotadores: true, seed: 8 }) : stubCamilla(2.2, 0.62, 0xd2461e);
  scene.add(NI.G);
  // bípode en el borde: la cabeza encima de la vertical de la cuerda; las patas en el suelo, junto al borde
  { const a = B.paredArriba, c = B.cuerdaArriba, hd = V(c.x, a.y + 2.25, c.z - 0.15);
    AFR = { head: hd, G: patas(hd, [V(a.x - 0.95, a.y + 0.02, a.z - 0.55), V(a.x + 0.95, a.y + 0.02, a.z - 0.55)]) };
    AFR.cuerda = cuerda(); AFR.viento = cuerda(0.005); AFR.viento.userData.set(hd, V(a.x, a.y + 0.8, a.z - 1.1));
    AFR.freno = cuerda(); }

  // la nest, saliendo del pozo de registro con el trípode encima
  NE = CU.makeNest ? CU.makeNest(R, { paciente: true, seed: 3 }) : stubCamilla(1.95, 0.5, 0xb3261e);
  scene.add(NE.G);
  { const b = B.pozoBoca, r = (B.pozoRadio || 0.4) + 0.55, hd = V(b.x, b.y + 2.45, b.z);
    TRI = { head: hd, G: patas(hd, [0, 1, 2].map(i => V(b.x + r * Math.cos(i * 2.094 + 0.5), b.y + 0.02, b.z + r * Math.sin(i * 2.094 + 0.5)))) };
    TRI.cuerda = cuerda(); }

  // la Neil, en la repisa
  NL = CU.makeNeil ? CU.makeNeil(R, { paciente: true, seed: 5 }) : stubCamilla(2.0, 0.55, 0x8a7d55);
  NL.G.position.copy(B.repisa); NL.G.rotation.y = 0; scene.add(NL.G);

  // el herido de la pregunta: en la orilla, al pie de la pared (otro herido; la nido ya está arriba)
  HR = tumbado(9, B.paredAbajo.clone().add(V(-1.4, 0, 0.6)), Math.PI / 2);

  // bomberos (visera bajada): en las palas, en la puerta del coche, en el tablero, en el borde, en el pozo y en la orilla
  const bom = (cuerpo, traje = 'marino') => { const f = R.bombero({ traje, cuerpo }); scene.add(f.G); FF.push(f); return f; };
  const p0 = B.asfaltoHerido;
  { const f = bom('hombre'); f.G.position.set(p0.x + 0.1, 0, p0.z - 0.75); mirar(f, p0.x + 0.1, p0.z); f.posar('agachado', { manos: V(0, 0.18, 0.55) }); }
  { const f = bom('hombre_alto'); f.G.position.set(p0.x - 0.3, 0, p0.z + 0.75); mirar(f, p0.x - 0.3, p0.z); f.posar('agachado', { manos: V(0, 0.18, 0.55) }); }
  { const f = bom('hombre_ancho'); const hp = W(TA.G, TA.cabezaLocal || V(0.9, 0.2, 0)), lado = Wd(TA.G, V(0, 0, 1)).setY(0).normalize(); f.G.position.copy(hp).addScaledVector(lado, 0.8).add(Wd(TA.G, V(-0.35, 0, 0))).setY(0); mirar(f, hp.x, hp.z); f.posar('rodilla', { manos: V(0, 0.3, 0.45) }); }
  { const dp = W(CO.G, CO.puertaLocal || V(0, 0.8, -1)); const f = bom('hombre'); const out = Wd(CO.G, V(0, 0, -1)).setY(0).normalize();
    f.G.position.copy(dp).addScaledVector(out, 1.35).addScaledVector(Wd(CO.G, V(1, 0, 0)).setY(0).normalize(), 1.25).setY(0); mirar(f, dp.x, dp.z); f.posar('agachado', { manos: V(0, 0.55, 0.55) }); }
  { const a = B.paredArriba; const f = bom('hombre_alto'); f.G.position.set(a.x - 0.4, a.y, a.z - 2.2); mirar(f, a.x, a.z + 1); f.posar('sujetar', { manos: V(0, 1.0, 0.45) }); AFR.bombero = f; }
  { const b = B.pozoBoca; const f = bom('hombre'); f.G.position.set(b.x - 1.25, b.y, b.z - 0.5); mirar(f, b.x, b.z); f.posar('sujetar', { manos: V(0, 1.05, 0.4) }); TRI.bombero = f; }
  { const h = HR.G.position; const f = bom('mujer'); f.G.position.set(h.x + 0.2, h.y, h.z + 0.8); mirar(f, h.x, h.z); f.posar('agachado', { manos: V(0, 0.2, 0.5), suelo: h.y }); }
  { const r = B.repisa; const f = bom('hombre'); f.G.position.set(r.x + 1.35, r.y, r.z - 0.15); mirar(f, r.x, r.z); f.posar('agachado', { manos: V(0, 0.25, 0.5), suelo: r.y }); }
}

// ------------------------------------------------------------------ tiempos, cámara y animación
let T = {}, SH = [];
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag) { SH.push({ t0, fn, tag }); }
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };

// la nido: altura de la argolla (sube con velocidad constante, siempre colgada de la cuerda)
function nidoY(t) {
  const y0 = B.paredAbajo.y + 3.2, y1 = B.paredArriba.y - 0.4;
  return mx(y0, y1, cl((t + 3.0) / (T.nest + 0.5 + 3.0)));       // de abajo (antes de empezar) al borde (cuando acaba su frase)
}
// la nest: el punto de la cuerda baja del trípode; sale del pozo y se equilibra
function nestEstado(t) {
  const b = B.pozoBoca, f = B.pozoFondo;
  const up = e3(pr(t, T.nest - 0.3, T.inclinada - T.nest + 0.1));
  const yA = mx(f.y + 2.15, b.y + 2.05, up);
  const inc = mx(Math.PI / 2, 0.42, e3(pr(t, T.inclinada - 0.15, 0.9)));
  return { yA, inc };
}
function animar(t) {
  // palas: se cierran por debajo del herido al decir «recoge al herido…»
  PA.set && PA.set({ abrir: 1 - e3(pr(t, T.palas + 0.15, 1.6)), cintas: 0 });
  // jota: entra por la puerta
  JO.set && JO.set({ entrar: e3(pr(t, T.jota - 0.2, 1.8)) });
  // Neil: envuelve al herido
  NL.set && NL.set({ cierre: e3(pr(t, T.neil - 0.3, 1.7)) });
  // nido: colgada de la cuerda; se oculta en la pregunta (ya está arriba)
  { NI.set && NI.set({ flotadores: 1, eslinga: 1 }); NI.G.updateMatrixWorld(true);
    const ar = NI.argollaLocal || V(0, 1.2, 0), top = V(B.cuerdaArriba.x, nidoY(t), B.cuerdaArriba.z);
    NI.G.position.copy(top).sub(ar); NI.G.rotation.y = 0;
    NI.G.visible = !(t > T.subir - 0.35 && t < T.compartir - 0.35);
    AFR.cuerda.userData.set(W(NI.G, ar), AFR.head.clone().add(V(0, -0.12, 0)));
    const fb = AFR.bombero; AFR.freno.userData.set(AFR.head.clone().add(V(0, -0.12, 0)), fb ? fb.G.position.clone().add(V(0, 1.0, 0.1)) : B.paredArriba); }
  // nest: cuelga del trípode del pozo
  { const s = nestEstado(t); NE.set && NE.set({ inclinacion: s.inc }); NE.G.updateMatrixWorld(true);
    const ar = NE.argollaLocal || V(0, 1.2, 0), p = V(B.pozoBoca.x, s.yA, B.pozoBoca.z);
    NE.G.position.copy(p).sub(ar); NE.G.rotation.y = -Math.PI / 2;
    NE.G.updateMatrixWorld(true); const aw = W(NE.G, ar); NE.G.position.add(p.clone().sub(aw));
    TRI.cuerda.userData.set(W(NE.G, ar), TRI.head.clone().add(V(0, -0.12, 0))); }
}
function setupTimes() {
  T = { ...CUE, end: END };
  const NIc = () => W(NI.G, NI.pacienteLocal || V()), NEc = () => W(NE.G, NE.pacienteLocal || V()), NLc = () => W(NL.G, NL.pacienteLocal || V(0, 0.2, 0));
  const PAc = () => W(PA.G, PA.pacienteLocal || V(0, 0.2, 0)), TAc = () => W(TA.G, TA.pacienteLocal || V(0, 0.2, 0));
  const door = () => W(CO.G, CO.puertaLocal || V(0, 0.8, -1)), fuera = () => Wd(CO.G, V(0, 0, -1)).setY(0).normalize(), haciaX = () => Wd(CO.G, V(1, 0, 0)).setY(0).normalize();
  SH = [];
  // 0 · «Si opositas a bombero»: la nido colgada en la pared, sobre el río (el primer segundo)
  shot(-1, t => look(NIc(), V(1.7, 1.0, 2.7), 42), 'nido0');
  // 1 · «hay seis camillas…»: el dron se abre: carretera, coche, autobomba, barranco
  shot(T.seis - 0.3, t => { const tg = V(5, -4.0, 1.5); return lerpA(look(tg, V(-27, 15, 17), 52), look(tg, V(-30, 17, 19), 52), pr(t, T.seis, 3)); }, 'dron');
  // 2 · «…y una NUNCA puede subir en vertical»: la de palas, en el asfalto
  shot(T.nunca - 0.3, t => lerpA(look(PAc(), V(2.3, 1.9, 0.7), 42), look(PAc(), V(2.1, 1.75, 0.6), 42), pr(t, T.nunca, 2)), 'nunca');
  // 3 · «Es la de palas: recoge al herido del suelo casi sin moverlo»: las mitades se cierran por debajo
  shot(T.es - 0.3, t => lerpA(look(PAc(), V(1.6, 1.4, 0.45), 42), look(PAc(), V(1.35, 1.25, -0.25), 42), pr(t, T.es, T.nido - T.es)), 'palas');
  // 4 · «La nido sí: hasta 200 kilos… y con flotadores»: sube por la pared
  shot(T.nido - 0.3, t => lerpA(look(NIc(), V(-2.0, 0.5, 2.6), 42), look(NIc(), V(-1.6, 0.9, 2.3), 42), pr(t, T.nido, T.nest - T.nido)), 'nido');
  // 5 · «La nest se equilibra fácil, hasta inclinada: para espacios confinados»: el pozo en corte
  shot(T.nest - 0.3, t => look(NEc(), V(0.4, 0.4, 3.4), 46), 'nest');
  // 6 · «La Neil… la reina de los sitios de difícil acceso»: la repisa
  shot(T.neil - 0.3, t => lerpA(look(NLc(), V(1.3, 1.5, 2.3), 42), look(NLc().add(V(0, -1.5, 0)), V(4.0, 2.4, 11.0), 46), e3(pr(t, T.reina + 0.2, T.jota - T.reina - 0.5))), 'neil');
  // 7 · «La jota, para el que está atrapado en un coche»: la puerta del conductor
  shot(T.jota - 0.3, t => { const d = door(); return look(d.clone().add(V(0, -0.2, 0)), fuera().multiplyScalar(1.9).addScaledVector(haciaX(), -1.1).add(V(0, 0.75, 0)), 46); }, 'jota');
  // 8 · «Y el tablero espinal, rígido, le inmoviliza la columna»
  shot(T.tablero - 0.3, t => lerpA(look(TAc(), V(0.5, 1.6, -1.7), 42), look(TAc(), V(0.3, 1.45, -1.45), 42), pr(t, T.tablero, T.subir - T.tablero)), 'tablero');
  // 9 · «Subir a un herido por un barranco: ¿A, palas; B, jota; o C, nido?»: desde la orilla, la pared hacia arriba
  shot(T.subir - 0.3, t => { const h = HR.G.position.clone(), c = h.clone().add(V(1.8, 2.4, 9.5)), k = e3(pr(t, T.subir + 0.2, T.barranco - T.subir + 0.6));
    const tg = h.clone().add(V(-0.3, 0.6, -0.5)).lerp(h.clone().add(V(-0.6, 9.0, -2.6)), k); return [c.x, c.y, c.z, tg.x, tg.y, tg.z, 55]; }, 'pregunta');
  // 10 · ¡mándaselo! y la marca: el barranco entero
  shot(T.compartir - 0.3, t => { const tg = V(3, -5, 4); return lerpA(look(tg, V(-14, 9, 22), 50), look(tg, V(-20, 14, 30), 52), e3(pr(t, T.compartir, T.end - T.compartir))); }, 'cierre');
}
const MOVE = 0.75;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0) { const a = SH[i - 1].fn(s.t0), d = Math.hypot(a[0] - v[0], a[1] - v[1], a[2] - v[2]); if (d < 5) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(a, v, u); } }
  return v;
}
const _m = new THREE.Matrix4();
function update(t) {
  animar(t);
  const v = camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  B.pozoCorte && B.pozoCorte(curShot(t).tag === 'nest');
  B.set && B.set(t, cam, renderer);
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', GREEN2 = '#2FD27A', RED2 = '#FF4B3E', ORANGE2 = '#FF7A1A';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  g.font = `400 ${px}px Bebas`; const sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function captions(t) {
  const C = [
    [['SI', 'OPOSITAS', 'A', 'BOMBERO'], ['OPOSITAS'], -1, T.seis - 0.3, GOLD2],
    [['6', 'CAMILLAS'], ['6'], T.seis - 0.05, T.nunca - 0.3, CYAN2],
    [['UNA', 'NUNCA', 'SUBE', 'EN', 'VERTICAL'], ['NUNCA'], T.nunca - 0.05, T.es - 0.1, RED2],
    [['LA', 'DE', 'PALAS'], ['PALAS'], T.es - 0.05, T.suelo - 0.25, ORANGE2],
    [['DEL', 'SUELO,', 'CASI', 'SIN', 'MOVERLO'], ['SUELO,'], T.suelo - 0.25, T.nido - 0.3, ORANGE2],
    [['LA', 'NIDO', 'SÍ'], ['NIDO'], T.nido - 0.05, T.kilos - 0.35, GREEN2],
    [['HASTA', '200', 'KG'], ['200'], T.kilos - 0.35, T.flotadores - 0.15, GREEN2],
    [['Y', 'CON', 'FLOTADORES'], ['FLOTADORES'], T.flotadores - 0.15, T.nest - 0.3, GREEN2],
    [['LA', 'NEST'], ['NEST'], T.nest - 0.05, T.equilibra - 0.1, CYAN2],
    [['SE', 'EQUILIBRA', 'FÁCIL'], ['EQUILIBRA'], T.equilibra - 0.05, T.confinados - 0.35, CYAN2],
    [['ESPACIOS', 'CONFINADOS'], ['CONFINADOS'], T.confinados - 0.35, T.neil - 0.3, CYAN2],
    [['LA', 'NEIL'], ['NEIL'], T.neil - 0.05, T.dificil - 0.35, GOLD2],
    [['DIFÍCIL', 'ACCESO'], ['DIFÍCIL'], T.dificil - 0.35, T.jota - 0.3, GOLD2],
    [['LA', 'JOTA'], ['JOTA'], T.jota - 0.05, T.atrapado - 0.1, ORANGE2],
    [['ATRAPADO', 'EN', 'UN', 'COCHE'], ['COCHE'], T.atrapado - 0.1, T.tablero - 0.3, ORANGE2],
    [['TABLERO', 'ESPINAL'], ['TABLERO', 'ESPINAL'], T.tablero - 0.05, T.columna - 0.45, CYAN2],
    [['INMOVILIZA', 'LA', 'COLUMNA'], ['COLUMNA'], T.columna - 0.45, T.subir - 0.3, CYAN2],
    [['¿CON', 'CUÁL', 'LO', 'SUBES?'], ['SUBES?'], T.subir - 0.05, T.comenta - 0.05, GOLD2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.comenta - 0.05, T.compartir - 0.3, GOLD2],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col);
}
function callout(t, t0, t1, world, text, col, dx = 230, dy = -230) {
  const a = win(t, t0, t1); if (a <= 0.01 || !world) return;
  const p = proj(world); if (!p.ok) return;
  const k = e3(pr(t, t0 - 0.05, 0.35)), bx = cl(p.x + dx, 170, 910), by = cl(p.y + dy, 480, 1320);
  g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 24 + 6 * (1 - k), 0, 7); g.stroke();
  const ex = mx(p.x, bx, k), ey = mx(p.y, by, k), ang = Math.atan2(by - p.y, bx - p.x);
  g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 28, p.y + Math.sin(ang) * 28); g.lineTo(ex, ey); g.stroke();
  if (k > 0.6) { g.font = '400 72px Bebas'; const w = g.measureText(text).width + 52; rr(bx - w / 2, by - 52, w, 90, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.stroke(); txt(text, bx, by + 20, 72, '#FFFFFF', 400, 'center', 'Bebas'); }
  g.restore();
}
function arrow2(x0, y0, x1, y1, col, a, w = 16) {
  const an = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); if (L < 40) return;
  g.save(); g.globalAlpha = a; g.translate(x0, y0); g.rotate(an); g.fillStyle = col; g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(L - 40, -w / 2); g.lineTo(L - 40, -w * 1.7); g.lineTo(L, 0); g.lineTo(L - 40, w * 1.7); g.lineTo(L - 40, w / 2); g.lineTo(0, w / 2); g.closePath(); g.stroke(); g.fill(); g.restore();
}
// «?» sobre cada camilla en el plano del dron
function interrogantes(t) {
  const a = win(t, T.seis - 0.05, T.nunca - 0.2); if (a <= 0.01) return;
  const P = [W(PA.G, PA.pacienteLocal || V()), W(NI.G, NI.pacienteLocal || V()), W(NE.G, NE.pacienteLocal || V()), W(NL.G, NL.pacienteLocal || V()), W(CO.G, CO.puertaLocal || V()), W(TA.G, TA.pacienteLocal || V())];
  P.forEach((w, i) => {
    const p = proj(w); if (!p.ok) return; const k = bk(pr(t, T.seis + 0.12 * i, 0.35)); if (k <= 0) return;
    g.save(); g.globalAlpha = a; g.translate(p.x, p.y - 70); g.scale(k, k);
    g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.strokeStyle = CYAN2; g.stroke();
    txt('?', 0, 24, 70, '#FFFFFF', 400, 'center', 'Bebas'); g.restore();
  });
}
// la columna del herido en el tablero, resaltada
function columna(t) {
  const a = win(t, T.columna - 0.3, T.subir - 0.15); if (a <= 0.01 || !TA.columnaLocal) return;
  const pts = TA.columnaLocal.map(p => proj(W(TA.G, p))); if (pts.some(p => !p.ok)) return;
  const k = e3(pr(t, T.columna - 0.3, 0.6)), n = Math.max(2, Math.round(pts.length * k));
  g.save(); g.globalAlpha = a; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [lw, col] of [[26, 'rgba(72,214,255,0.35)'], [11, CYAN2]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.slice(0, n).forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); }
  g.restore();
}
const LETC = { A: '#2DD4BF', B: '#FF8A3D', C: '#F0457A' };
function card(y, L, text, a) {
  if (a <= 0.01) return;
  const s = 0.8 + 0.2 * bk(cl(a)), w = 860, h = 120;
  g.save(); g.globalAlpha = cl(a); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 66, 0, 42, 0, 7); g.fillStyle = LETC[L]; g.fill();
  txt(L, -w / 2 + 66, 21, 62, '#0A0C10', 400, 'center', 'Bebas');
  txt(text, -w / 2 + 132, 22, 60, '#F4F6F8', 400, 'left', 'Bebas');
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  // la pregunta: una flecha que sube por la pared desde el herido
  { const a = win(t, T.subir + 0.1, T.compartir - 0.2); if (a > 0.01) { const h = proj(HR.G.position.clone().add(V(0, 0.4, 0))), top = proj(V(B.cuerdaArriba.x - 0.8, B.paredArriba.y - 0.6, B.cuerdaArriba.z)); if (h.ok && top.ok) { const k = e3(pr(t, T.subir + 0.1, 1.2)), y0 = Math.min(h.y - 60, 1880), ty = Math.max(top.y, 990), tx = top.x; arrow2(h.x, y0, mx(h.x, tx, k), mx(y0, ty, k), GOLD2, a, 26); } } }
  if (!window.SIN_TEXTOS) captions(t);   // la portada lleva su propio titular
  interrogantes(t);
  callout(t, T.nunca - 0.05, T.es - 0.15, W(PA.G, PA.pacienteLocal || V()), '✕ VERTICAL', RED2, 200, -330);
  callout(t, T.kilos - 0.3, T.flotadores - 0.2, W(NI.G, NI.pacienteLocal || V()), '200 KG', GREEN2, 230, -300);
  callout(t, T.flotadores - 0.15, T.nest - 0.2, NI.flotadorLocal ? W(NI.G, NI.flotadorLocal) : W(NI.G, (NI.pacienteLocal || V()).clone().add(V(0, 0, 0.36))), 'FLOTADORES', GREEN2, 230, -260);
  columna(t);
  const q1 = T.compartir - 0.2;
  card(560, 'A', 'PALAS', win(t, T.A - 0.05, q1));
  card(700, 'B', 'JOTA', win(t, T.B - 0.05, q1));
  card(840, 'C', 'NIDO', win(t, T.C - 0.05, q1));
  share(t);
  closing(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { update(t); renderer.render(scene, cam); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, get B() { return B; }, get NI() { return NI; }, get NE() { return NE; }, get CO() { return CO; } };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    await build();
    await R.listo();
    setupTimes();
    update(0);
    renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'camillas: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
