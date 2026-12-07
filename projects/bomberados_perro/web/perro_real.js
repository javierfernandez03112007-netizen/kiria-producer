// «¿Y si dentro está tu perro?» — el bombero que NO entra (polémica, 7 dic). Escena REALISTA de día: un chalet de dos
// plantas ardiendo en una urbanización (chalet_obj.js), llamas por dos ventanas de arriba y humo negro (fuego_casa.js), el
// dueño detrás de la cinta señalando la ventana de su perro (un vecino lo sujeta), curiosos grabando, la autobomba, un
// bombero con el ERA quieto en la puerta con la lanza y el mando con el brazo delante. La regla (mucho por una vida, poco
// por las cosas, nada por lo perdido) en una tabla; el artículo 333 bis del Código Civil en una ficha; A/B/C al final.
// Sin desenfoque, sin estelas, sin brillos; la cámara no para.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

let CHM = {}, FUM = {}, PEM = {};
try { CHM = await import('./chalet_obj.js'); } catch (e) { console.log('aviso: sin chalet_obj.js (provisional)', e); }
try { FUM = await import('./fuego_casa.js'); } catch (e) { console.log('aviso: sin fuego_casa.js (provisional)', e); }
try { PEM = await import('./perro_obj.js'); } catch (e) { console.log('aviso: sin perro_obj.js', e); }

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const e2 = x => { x = cl(x); return x * x * (3 - 2 * x); };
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
// Marco (chalet_obj.js): la calle a lo largo de X; la fachada del chalet en z = 0 mirando a +Z (la calle); jardín z ∈ [0,5],
// verja en z = 5, acera z ∈ [5,7], calzada z ∈ [7,14], acera de enfrente z ∈ [14,16].
let CH, F, AB, BOM, MANDO, DUENO, VECINO, B2, B3, LANZA, MASC, PERRO = null;
const CUR = [];
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };
const enCuerpo = (P, w) => { P.G.updateMatrixWorld(true); P.mesh.updateMatrixWorld(true); return P.mesh.worldToLocal(w.clone()); };

// --- provisional (mientras el ayudante acaba chalet_obj.js): misma API
async function stubChalet() {
  const E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: 2.2, sombraTam: 40 });
  const G = new THREE.Group();
  const pl = (w, d, m, x, y, z) => { const p = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), 3), m); p.position.set(x, y, z); p.receiveShadow = true; G.add(p); };
  pl(200, 7, R.pbr('asfalto'), 0, 0, 10.5); pl(200, 2, R.pbr('acera'), 0, 0.12, 6); pl(200, 2, R.pbr('acera'), 0, 0.12, 15); pl(200, 5, R.pbr('hierba'), 0, 0.02, 2.5);
  const casa = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(10, 6.2, 9), 2), R.pbr('fachada', { color: 0xefe6d6 })); casa.position.set(0, 3.1, -4.5); casa.castShadow = casa.receiveShadow = true; G.add(casa);
  const neg = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 1 });
  const huecos = [
    { nombre: 'v_alta_izq', centro: V(-3, 4.6, 0), normal: V(0, 0, 1), w: 1.2, h: 1.3, tipo: 'llamas' },
    { nombre: 'v_alta_cen', centro: V(0, 4.1, 0), normal: V(0, 0, 1), w: 1.0, h: 2.1, tipo: 'llamas' },
    { nombre: 'v_alta_der', centro: V(3, 4.6, 0), normal: V(0, 0, 1), w: 1.2, h: 1.3, tipo: 'tras_cristal' },
    { nombre: 'v_baja_der', centro: V(3, 1.55, 0), normal: V(0, 0, 1), w: 1.2, h: 1.3, tipo: 'humo' },
    { nombre: 'puerta', centro: V(-1.2, 1.05, 0), normal: V(0, 0, 1), w: 1.0, h: 2.1, tipo: 'puerta' },
  ];
  for (const h of [...huecos, { centro: V(-3, 1.55, 0), w: 1.2, h: 1.3 }]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(h.w, h.h), neg); m.position.copy(h.centro).add(V(0, 0, 0.01)); G.add(m); }
  const cur = []; for (let i = 0; i < 9; i++) cur.push(V(-8 + i * 2.1, 0.12, 15 + (i % 2) * 0.6));
  return { E, G, huecos, set() {}, puertaUmbral: V(-1.2, 0, 0.35), pasilloFondo: V(-1.2, 1.2, -4.5), pasilloTecho: 2.6, ventanaPerro: V(3, 4.6, 0),
    salon: V(-3, 1.0, -2.5), correa: V(-0.45, 1.3, 0.05), caseta: V(-3.2, 0, 3.0), cuenco: V(-2.5, 0, 3.6), verjaPuerta: V(-1.2, 0.9, 5),
    duenoSitio: V(-0.4, 0.12, 6.8), curiososSitios: cur, autobombaSitio: { pos: V(7, 0, 10.5), rotY: 0 }, mandoSitio: V(-1.2, 0, 1.8), bomberoPuerta: V(-1.2, 0, 0.45) };
}
function stubFuego() {
  const G = new THREE.Group(); scene.add(G); const luces = [];
  for (const h of CH.huecos) if (h.tipo === 'llamas') {
    const L = new THREE.PointLight(0xff7a2a, 8, 14, 2); L.position.copy(h.centro).add(V(0, 0.5, 1.2)); G.add(L); luces.push(L);
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 12), new THREE.MeshBasicMaterial({ color: 0xff8c2a })); m.position.copy(h.centro).add(V(0, 0.9, 0.25)); G.add(m);
  }
  return { G, luces, columnaLocal: V(2, 18, -6), set(t) { luces.forEach((L, i) => { L.intensity = 8 * (0.8 + 0.2 * Math.sin(t * 23 + i) * Math.sin(t * 7.1)); }); } };
}

// ------------------------------------------------------------------ objetos pequeños: la lanza, la manguera, la mascarilla de oxígeno
function makeLanza() {   // lanza de pistola: cuerpo, cabeza con parachoques de goma, empuñadura y palanca (eje +Z hacia delante)
  const G = new THREE.Group();
  const al = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.85, roughness: 0.35 });
  const goma = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xa01812, roughness: 0.45, metalness: 0.2 });
  const cyl = (r1, r2, l, m, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 24).rotateX(Math.PI / 2), m); c.position.z = z; c.castShadow = true; G.add(c); return c; };
  cyl(0.026, 0.028, 0.2, al, 0.0); cyl(0.032, 0.03, 0.06, rojo, 0.12); cyl(0.05, 0.046, 0.075, goma, 0.185); cyl(0.03, 0.03, 0.05, al, -0.12);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.13, 0.045), goma); grip.position.set(0, -0.075, -0.06); grip.rotation.x = 0.25; grip.castShadow = true; G.add(grip);
  const pal = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 24, Math.PI), rojo); pal.position.set(0, 0.0, 0.02); pal.rotation.set(0, Math.PI / 2, 0); G.add(pal);
  return G;
}
function makeManguera(pts) {
  const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
  const m = R.pbr('tela_traje', { color: 0xb2261c, rough: 0.85, rep: [60, 1], normal: 0.6 });
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 260, 0.034, 12, false), m);
  tubo.castShadow = tubo.receiveShadow = true; return tubo;
}
function makeMascarilla() {   // mascarilla de oxígeno para animales: cono transparente, aro de goma y membrana, tubo y botella
  const G = new THREE.Group();
  const prof = [V(0.012, 0, 0), V(0.016, 0.02, 0), V(0.03, 0.06, 0), V(0.05, 0.11, 0), V(0.064, 0.15, 0), V(0.066, 0.16, 0)].map(p => new THREE.Vector2(p.x, p.y));
  const cono = new THREE.Mesh(new THREE.LatheGeometry(prof, 40).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf2f8fb, roughness: 0.18, metalness: 0, transparent: true, opacity: 0.58, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  G.add(cono);
  const goma = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.75 });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.009, 10, 40), goma); aro.position.z = 0.16; G.add(aro);
  const mem = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.066, 40), new THREE.MeshStandardMaterial({ color: 0x202020, roughness: 0.8, side: THREE.DoubleSide })); mem.position.z = 0.161; G.add(mem);
  const boq = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.035, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3fa65a, roughness: 0.4, transparent: true, opacity: 0.8 })); boq.position.z = -0.015; G.add(boq);
  G.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return G;
}
function makeBotellaO2() {
  const G = new THREE.Group();
  const bl = new THREE.MeshPhysicalMaterial({ color: 0xeeeeea, roughness: 0.35, clearcoat: 0.6 });
  const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.28, 6, 24), bl); c.position.y = 0.2; c.castShadow = true; G.add(c);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 16), new THREE.MeshStandardMaterial({ color: 0x9a9ca0, metalness: 0.9, roughness: 0.3 })); v.position.y = 0.42; G.add(v);
  const man = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x202020, roughness: 0.5 })); man.position.set(0, 0.43, 0.03); G.add(man);
  return G;
}

async function build() {
  // el chalet pone la foto HDRI, el sol y el cielo
  try { CH = CHM.makeChalet ? await CHM.makeChalet(R, { renderer, scene }) : null; } catch (e) { console.log('aviso: chalet_obj.js falla, provisional', e); CH = null; }
  if (!CH) CH = await stubChalet();
  if (!CH.G.parent) scene.add(CH.G); CH.G.updateMatrixWorld(true);
  if (CH.E && CH.E.seguir) CH.E.seguir(V(0, 0, 4));
  await R.cargarCuerpos();

  // la autobomba en la calle, con las luces
  AB = R.autobomba({ luces: true }); AB.position.copy(CH.autobombaSitio.pos); AB.rotation.y = CH.autobombaSitio.rotY || 0; scene.add(AB);

  // el bombero del ERA, quieto en el umbral con la lanza (de espaldas a la calle)
  const bp = CH.bomberoPuerta.clone();
  BOM = R.bombero({ era: true, traje: 'marino', cuerpo: 'hombre_alto' }); BOM.G.position.copy(bp).add(V(0, 0, 0.2)); BOM.G.rotation.y = Math.PI; scene.add(BOM.G);
  BOM.posar('sujetar', { manos: V(0, 1.12, 0.42), cabeza: [0.08, 0.05] });
  LANZA = makeLanza(); scene.add(LANZA);
  { const a = BOM.mundo('wrist.L'), b = BOM.mundo('wrist.R'), c = a.clone().lerp(b, 0.5); LANZA.position.copy(c).add(V(0, -0.03, -0.06)); LANZA.lookAt(c.clone().add(V(0, -0.05, -1))); }
  // el mando, junto al marco izquierdo de la puerta y de cara a la calle, con el brazo izquierdo cruzado delante del pecho
  // del bombero: «no entres»
  MANDO = R.bombero({ traje: 'arena', cuerpo: 'hombre_ancho', casco: 0xc8261e }); MANDO.G.position.set(bp.x - 0.78, 0, Math.max(0.42, bp.z - 0.05)); scene.add(MANDO.G);
  mirar(MANDO, bp.x + 0.9, bp.z + 2.2);
  MANDO.posar('depie', { cabeza: [0.45, 0.05] });
  { const pecho = BOM.mundo('spine01').add(V(-0.02, 0.1, -0.26)); MANDO.ik('L', enCuerpo(MANDO, pecho), V(0.5, -0.3, 0.6)); MANDO.puño('L', 0.2); }

  // el dueño en la acera, fuera de la cinta, señalando la ventana del perro; un vecino lo sujeta del brazo
  DUENO = R.curioso({ seed: 31, cuerpo: 'hombre', arriba: 0x5b6470, abajo: 0x2c3340 }); DUENO.G.position.copy(CH.duenoSitio); scene.add(DUENO.G);
  mirar(DUENO, CH.ventanaPerro.x, CH.ventanaPerro.z);
  { DUENO.posar('depie'); const hom = DUENO.mundo('upperarm01.R'), d = CH.ventanaPerro.clone().sub(hom).normalize(), q = DUENO.G.quaternion.clone().invert(); d.applyQuaternion(q);
    DUENO.posar('señalando', { hacia: d, cabeza: [0, -0.4] }); }
  VECINO = R.curioso({ seed: 44, cuerpo: 'mujer' }); VECINO.G.position.copy(CH.duenoSitio).add(V(-0.55, 0, 0.42)); scene.add(VECINO.G);
  mirar(VECINO, CH.duenoSitio.x + 0.3, CH.duenoSitio.z - 0.6);
  VECINO.posar('depie', { cabeza: [0.2, 0.15] });
  { const hb = DUENO.mundo('upperarm02.L'), cd = DUENO.mundo('lowerarm01.L');
    VECINO.ik('R', enCuerpo(VECINO, hb.clone().add(V(-0.04, 0, 0.05))), V(-0.6, -0.5, -0.3)); VECINO.ik('L', enCuerpo(VECINO, cd.clone().add(V(-0.05, -0.05, 0.06))), V(0.6, -0.6, -0.2)); VECINO.puño('L', 0.55); VECINO.puño('R', 0.55); }

  // curiosos grabando, tapándose la boca, señalando
  const poses = ['movil', 'manos_boca', 'movil', 'brazos_cruzados', 'movil', 'señalando', 'movil', 'manos_bolsillos', 'movil'];
  (CH.curiososSitios || []).slice(0, 9).forEach((p, i) => {
    const c = R.curioso({ seed: 51 + i * 7 }); c.G.position.copy(p); scene.add(c.G); mirar(c, 0 + (i % 3 - 1) * 1.5, -1);
    const po = poses[i % poses.length]; c.posar(po, po === 'señalando' ? { hacia: V(0, 0.45, 1) } : {}); CUR.push(c);
  });

  // el segundo bombero, junto a la autobomba, con la mascarilla de oxígeno para animales (mirando a la calle)
  const ap = CH.autobombaSitio.pos;
  B2 = R.bombero({ traje: 'marino', cuerpo: 'hombre' }); B2.G.position.set(ap.x - 3.4, ap.y, ap.z - 2.35); scene.add(B2.G);
  B2.G.rotation.y = 0.35;
  B2.posar('sujetar', { manos: V(0, 1.22, 0.36), ancho: 0.15, cabeza: [0, 0.25] });
  MASC = makeMascarilla(); scene.add(MASC);
  MASC.scale.setScalar(1.15);
  { const a = B2.mundo('wrist.L'), b = B2.mundo('wrist.R'), c = a.clone().lerp(b, 0.5), y = B2.G.rotation.y, f = V(Math.sin(y), 0, Math.cos(y)), iz = V(Math.cos(y), 0, -Math.sin(y));
    MASC.position.copy(c).addScaledVector(f, 0.06).addScaledVector(iz, -0.09).add(V(0, 0.03, 0)); MASC.lookAt(MASC.position.clone().addScaledVector(iz, 0.8).addScaledVector(f, 0.45).add(V(0, 0.12, 0))); }
  const O2 = makeBotellaO2(); O2.position.copy(B2.G.position).add(V(0.35, 0, 0.25)); scene.add(O2);
  { const ini = MASC.localToWorld(V(0, 0, -0.03)), fin = O2.localToWorld(V(0, 0.43, 0.03));
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([ini, ini.clone().add(V(0.02, -0.25, -0.05)), ini.clone().lerp(fin, 0.6).add(V(0.05, -0.2, 0)), fin]), 60, 0.005, 8), new THREE.MeshStandardMaterial({ color: 0x7fc79a, roughness: 0.3, transparent: true, opacity: 0.85 }));
    scene.add(tubo); }
  // el tercero, en el cuadro de la bomba (lado de la casa)
  B3 = R.bombero({ traje: 'marino', cuerpo: 'hombre_ancho' }); B3.G.position.set(ap.x - 1.0, ap.y, ap.z - 1.85); B3.G.rotation.y = Math.PI; scene.add(B3.G);
  B3.posar('sujetar', { manos: V(0, 1.2, 0.4) });

  // la manguera: de la autobomba, por la acera y la puerta de la verja, al camino… y a la lanza
  const lz = LANZA.localToWorld(V(0, 0, -0.16)), vp = CH.verjaPuerta;
  const pts = [V(ap.x - 2.4, 0.75, ap.z - 1.28), V(ap.x - 2.5, 0.05, ap.z - 1.9), V(ap.x - 4.6, 0.04, ap.z - 3.1), V(vp.x + 1.4, 0.16, vp.z + 1.3),
    V(vp.x + 0.1, 0.05, vp.z + 0.15), V(vp.x - 0.05, 0.05, vp.z - 0.9), V(bp.x - 0.25, 0.05, 3.0), V(bp.x + 0.15, 0.05, 1.7), V(bp.x + 0.05, 0.08, 0.95), lz.clone().add(V(0.05, -0.55, 0.35)), lz];
  scene.add(makeManguera(pts));

  // el perro, de pie tras el cristal de su ventana, con las patas en el alféizar (el humo de dentro empieza detrás de él)
  { const hv = CH.huecos.slice().sort((a, b) => a.centro.distanceTo(CH.ventanaPerro) - b.centro.distanceTo(CH.ventanaPerro))[0];
    if (PEM.makePerro && hv) { try { PERRO = PEM.makePerro({ hueco: hv, cristal: CH.cristalFondo ?? 0.18, z0: -0.03, lado: -0.38 }); scene.add(PERRO.G); hv.humoDesde = 0.8; hv.humoFuera = 0;
      // la película de hollín del cristal, más clara (que se vea el perro); el humo de la ventana de abajo, menos (pasa por delante)
      const bb = new THREE.Box3(); CH.G.traverse(m => { if (!m.isMesh || !m.material || !m.material.map || !m.material.transparent || m.material.roughness !== 0.9) return; bb.setFromObject(m);
        if (bb.min.x > hv.centro.x - 1.2 && bb.max.x < hv.centro.x + 1.2 && bb.min.y > hv.centro.y - 1.2 && bb.max.y < hv.centro.y + 1.2) { m.material = m.material.clone(); m.material.opacity = 0.5; } });
      const hb = CH.huecos.find(h => h.nombre === 'v_baja_der'); if (hb) hb.humoFuera = 0; } catch (e) { console.log('aviso: perro_obj.js falla', e); PERRO = null; } } }
  // el fuego y el humo
  try { F = FUM.makeFuegoCasa ? FUM.makeFuegoCasa(R, { scene, renderer, huecos: CH.huecos, viento: V(1.2, 0, -0.8), seed: 3 }) : null; } catch (e) { console.log('aviso: fuego_casa.js falla', e); F = null; }
  if (!F) F = stubFuego();
  if (F.G && !F.G.parent) scene.add(F.G);
}

// ------------------------------------------------------------------ tiempos, cámara y animación
let T = {}, SH = [];
const HELP = {};
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag, corte = false) { SH.push({ t0, fn, tag, corte }); }   // corte: sin transición (corte seco)
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const hueco = n => (CH.huecos.find(h => h.nombre === n) || CH.huecos[0]);

function animar(t) {
  CH.set && CH.set(t, cam, renderer);
  F.set && F.set(t, cam, { k: 1 });
  PERRO && PERRO.set(t);
}
function setupTimes() {
  T = { ...CUE, end: END };
  const bp = CH.bomberoPuerta, pu = hueco('puerta').centro, vp = CH.ventanaPerro, sal = CH.salon, va = hueco('v_alta_izq').centro, vc = hueco('v_alta_cen').centro;
  const casco = () => BOM.mundo('head').add(V(0, 0.12, 0)), cascoM = () => MANDO.mundo('head').add(V(0, 0.12, 0));
  const pechoB = () => BOM.mundo('spine01').add(V(0.05, 0.1, -0.1)), manoM = () => MANDO.mundo('wrist.L');
  const mas = () => MASC.getWorldPosition(V()), du = () => DUENO.mundo('head');
  const cas = CH.caseta, fach = V(0, 3.6, 0);
  Object.assign(HELP, { bp, pu, vp, sal, va, vc, casco, cascoM, pechoB, manoM, mas, du, cas, fach, look, lookAt, lerpA, V });   // para probar cámaras (window.CAM_OVR)
  SH = [];
  // 0 · GANCHO: desde la acera, por encima del hombro del dueño que señala: la casa ardiendo y el bombero quieto en la puerta
  shot(-1, t => { const k = e2(pr(t, 0, T.perro1)), o = du(); return lookAt(V(o.x + mx(0.6, 0.5, k), mx(2.3, 2.25, k), o.z + mx(1.55, 1.2, k)), V(mx(1.2, 1.35, k), mx(2.9, 3.1, k), 0), mx(50, 46, k)); }, 'gancho', true);
  // 1 · «Tu perro sigue dentro…»: el perro tras el cristal de su ventana (contrapicado desde el jardín que se acerca)
  shot(T.perro1 - 0.25, t => { const k = e2(pr(t, T.perro1 - 0.25, T.y1 - T.perro1 + 0.1)), pc = PERRO ? PERRO.cabeza() : vp; return lookAt(V(vp.x + mx(1.25, 0.8, k), mx(3.35, 4.2, k), mx(4.9, 3.7, k)), pc.clone().add(V(0, 0.1, 0)), mx(30, 26, k)); }, 'perro', true);
  // 2 · «…y el bombero NO entra»: de tres cuartos desde el jardín: el bombero quieto, el brazo del mando, el humo saliendo por arriba
  shot(T.y1 - 0.2, t => { const k = e2(pr(t, T.y1 - 0.2, T.no2 - T.y1)); return lookAt(V(bp.x + mx(2.9, 2.5, k), mx(1.75, 1.7, k), bp.z + mx(3.6, 3.1, k)), V(bp.x - 0.4, mx(1.65, 1.7, k), bp.z - 0.4), 42); }, 'noentra', true);
  // 3 · «No es que no quiera: manda una regla»: la mano del mando en el pecho del bombero → el casco del mando
  shot(T.no2 - 0.3, t => { const k = e2(pr(t, T.no2 - 0.3, T.arriesgar - T.no2)), tg = manoM().lerp(cascoM(), 0.3 + k * 0.5); return lookAt(V(bp.x + mx(-1.25, -1.05, k), mx(1.55, 1.65, k), bp.z + mx(2.3, 1.95, k)), tg, mx(40, 36, k)); }, 'mando', true);
  // 4 · «Arriesgar MUCHO por una vida»: el dron sube desde la puerta y se ve la casa, la calle y la gente
  shot(T.arriesgar - 0.3, t => { const k = e3(pr(t, T.arriesgar - 0.3, T.poco - T.arriesgar)); return lookAt(V(mx(3, 6, k), mx(3, 13, k), mx(9, 20, k)), V(0, mx(2.5, 3.5, k), mx(1, 2, k)), mx(46, 50, k)); }, 'vida', true);
  // 5 · «Poco, por las cosas»: el salón a través de la ventana de abajo (sofá, tele)
  shot(T.poco - 0.3, t => { const k = e2(pr(t, T.poco - 0.3, T.y3 - T.poco)); return lookAt(V(sal.x + mx(0.9, 0.6, k), mx(1.55, 1.45, k), mx(3.4, 2.7, k)), V(sal.x, 1.1, sal.z), 42); }, 'cosas', true);
  // 6 · «Y NADA… por lo que ya está perdido»: contrapicado a la ventana quemada de arriba con las llamas
  shot(T.y3 - 0.3, t => { const k = e2(pr(t, T.y3 - 0.3, T.muchas - T.y3)); return lookAt(V(va.x + mx(1.6, 1.0, k), mx(1.4, 1.6, k), mx(4.2, 3.6, k)), va.clone().add(V(0, mx(0.3, 0.6, k), 0)), mx(44, 40, k)); }, 'perdido', true);
  // 7 · «Muchas veces lo sacan… y hasta lo reaniman con oxígeno»: la mascarilla para perros en las manos del otro bombero
  shot(T.muchas - 0.3, t => { const k = e2(pr(t, T.muchas - 0.3, T.pero - T.muchas)), m = mas(); return lookAt(m.clone().add(V(mx(0.62, 0.42, k), mx(0.22, 0.14, k), mx(1.3, 1.0, k))), m.clone().add(V(-0.04, mx(0.08, 0.12, k), 0)), mx(40, 37, k)); }, 'oxigeno', true);
  // 8 · «Pero aquí viene la polémica»: el dron por encima de la calle: la cinta, los curiosos, el dueño
  shot(T.pero - 0.3, t => { const k = e3(pr(t, T.pero - 0.3, T.desde - T.pero)); return lookAt(V(mx(-12, -8, k), mx(10, 12, k), mx(22, 24, k)), V(mx(-1, 0, k), 2.2, mx(5, 4, k)), 48); }, 'polemica', true);
  // 9 · «desde 2022, para la ley, tu perro ya NO es una cosa»: a ras de suelo junto a la caseta y el cuenco
  shot(T.desde - 0.3, t => { const k = e2(pr(t, T.desde - 0.3, T.es5 - T.desde)), a = mx(-0.5, 0.4, k); return lookAt(V(cas.x + 1.9 * Math.sin(a) + 0.4, mx(0.9, 1.1, k), cas.z + 1.9 * Math.cos(a) + 0.4), V(cas.x + 0.3, mx(0.6, 1.4, k), cas.z - 0.6), 44); }, 'ley', true);
  // 10 · «Es un ser vivo con sensibilidad»: la ventana del perro, con el humo detrás del cristal
  shot(T.es5 - 0.3, t => { const k = e2(pr(t, T.es5 - 0.3, T.entonces - T.es5)); const pc = PERRO ? PERRO.cabeza() : vp; return lookAt(V(vp.x - mx(0.75, 0.45, k), mx(4.25, 4.35, k), mx(4.3, 3.3, k)), pc.clone().add(V(0, 0.2, 0)), mx(28, 25, k)); }, 'ventana', true);
  // 11 · «Entonces… ¿cuenta como una vida, o como una cosa?»: por detrás del dueño que señala, sujeto por la vecina
  //      (la cámara en la línea hombro → ventana, un poco por debajo: así el dedo cae encima de la ventana)
  shot(T.entonces - 0.3, t => { const k = e2(pr(t, T.entonces - 0.3, T.si7 - T.entonces)), s = DUENO.mundo('upperarm01.R'), d = vp.clone().sub(s).normalize(), f = V(d.x, 0, d.z).normalize();
    return lookAt(s.clone().addScaledVector(d, -mx(1.45, 1.2, k)).add(V(-f.z * 0.25, 0.25, f.x * 0.25)), vp.clone().add(V(0, mx(0.1, 0.25, k), 0)), mx(42, 38, k)); }, 'dueno', true);
  // 12 · «Si el bombero fueras tú, ¿entrarías?»: por encima del hombro del bombero, la puerta y el pasillo lleno de humo
  shot(T.si7 - 0.3, t => { const k = e2(pr(t, T.si7 - 0.3, T.c - T.si7)), c = casco(); return lookAt(V(c.x + mx(0.42, 0.3, k), c.y + mx(0.16, 0.1, k), c.z + mx(0.75, 0.42, k)), V(pu.x, mx(1.35, 1.25, k), pu.z - 3.0), mx(52, 48, k)); }, 'entrarias', true);
  //     «C: no, mi vida vale más»: desde dentro del pasillo: la silueta del bombero en la puerta, con el humo encima
  shot(T.c - 0.3, t => { const k = e2(pr(t, T.c - 0.3, T.compartir - T.c)); return lookAt(V(pu.x + 0.15, mx(1.0, 0.95, k), pu.z - mx(2.6, 2.3, k)), V(pu.x, 1.35, pu.z + 1.0), 50); }, 'silueta', true);
  // 13 · ¡mándaselo! y la marca: el dron se va, la columna de humo sobre la casa
  shot(T.compartir - 0.3, t => { const k = e3(pr(t, T.compartir - 0.3, T.end - T.compartir)); return lookAt(V(mx(10, 16, k), mx(9, 15, k), mx(19, 28, k)), V(0, mx(4, 6, k), -1), mx(48, 52, k)); }, 'cierre', true);
}
const MOVE = 0.75;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0 && !s.corte) { const a = SH[i - 1].fn(s.t0), d = Math.hypot(a[0] - v[0], a[1] - v[1], a[2] - v[2]); if (d < 5) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(a, v, u); } }
  return v;
}
const _m = new THREE.Matrix4();
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  animar(t);
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', GREEN2 = '#2FD27A', RED2 = '#FF4B3E', ORANGE2 = '#FF7A1A', GRIS2 = '#B9BEC6';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100, tachar = null) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => {
    const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas');
    if (kk && !(tachar && tachar.w === w)) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); }
    if (tachar && tachar.w === w && tachar.k > 0) { g.strokeStyle = col; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 8, -px * 0.25); g.lineTo(x - 8 + (ws[i] + 16) * e3(tachar.k), -px * 0.25 - 10 * e3(tachar.k)); g.stroke(); }
    x += ws[i] + sp;
  });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function captions(t) {
  const C = [
    [['TU', 'CASA', 'ARDE'], ['ARDE'], -1, T.perro1 - 0.25, ORANGE2],
    [['TU', 'PERRO', 'SIGUE', 'DENTRO'], ['DENTRO'], T.perro1 - 0.25, T.y1 - 0.2, RED2],
    [['EL', 'BOMBERO', 'NO', 'ENTRA'], ['NO'], T.y1 - 0.2, T.no2 - 0.3, RED2],
    [['NO', 'ES', 'QUE', 'NO', 'QUIERA'], ['QUIERA'], T.no2 - 0.3, T.manda - 0.15, CYAN2],
    [['MANDA', 'UNA', 'REGLA'], ['REGLA'], T.manda - 0.15, T.arriesgar - 0.3, GOLD2],
    [['MUCHO', 'POR', 'UNA', 'VIDA'], ['MUCHO'], T.arriesgar - 0.3, T.poco - 0.3, RED2],
    [['POCO', 'POR', 'LAS', 'COSAS'], ['POCO'], T.poco - 0.3, T.y3 - 0.3, ORANGE2],
    [['NADA', 'POR', 'LO', 'PERDIDO'], ['NADA'], T.y3 - 0.3, T.muchas - 0.3, GRIS2],
    [['MUCHAS', 'VECES', 'LO', 'SACAN'], ['SACAN'], T.muchas - 0.3, T.y4 - 0.1, GREEN2],
    [['LO', 'REANIMAN', 'CON', 'OXÍGENO'], ['OXÍGENO'], T.y4 - 0.1, T.pero - 0.3, CYAN2],
    [['AQUÍ', 'VIENE', 'LA', 'POLÉMICA'], ['POLÉMICA'], T.pero - 0.3, T.desde - 0.3, RED2],
    [['DESDE', '2022,', 'PARA', 'LA', 'LEY'], ['2022,'], T.desde - 0.3, T.tu5 - 0.2, GOLD2],
    [['TU', 'PERRO', 'YA', 'NO', 'ES', 'UNA', 'COSA'], ['COSA'], T.tu5 - 0.2, T.es5 - 0.2, RED2, { w: 'COSA', k: pr(t, T.cosa5 + 0.1, 0.35) }],
    [['ES', 'UN', 'SER', 'VIVO'], ['VIVO'], T.es5 - 0.2, T.entonces - 0.3, GREEN2],
    [['¿VIDA', 'O', 'COSA?'], ['¿VIDA', 'COSA?'], T.entonces - 0.3, T.si7 - 0.3, GOLD2],
    [['¿ENTRARÍAS?'], ['¿ENTRARÍAS?'], T.si7 - 0.3, T.c - 0.05, GOLD2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.c - 0.05, T.compartir - 0.3, GOLD2],
  ];
  for (const [w, kk, t0, t1, col, ta] of C) punchText(w, kk, win(t, t0, t1), TY, col, 100, ta || null);
}
function callout(t, t0, t1, world, text, col, dx = 230, dy = -230) {
  const a = win(t, t0, t1); if (a <= 0.01 || !world) return;
  const p = proj(world); if (!p.ok) return;
  const k = e3(pr(t, t0 - 0.05, 0.35)), bx = cl(p.x + dx, 170, 910), by = cl(p.y + dy, 480, 1320);
  g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.arc(p.x, p.y, 30 + 8 * (1 - k), 0, 7); g.stroke();
  const ex = mx(p.x, bx, k), ey = mx(p.y, by, k), ang = Math.atan2(by - p.y, bx - p.x);
  g.beginPath(); g.moveTo(p.x + Math.cos(ang) * 34, p.y + Math.sin(ang) * 34); g.lineTo(ex, ey); g.stroke();
  if (k > 0.6) { g.font = '400 72px Bebas'; const w = g.measureText(text).width + 52; rr(bx - w / 2, by - 52, w, 90, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.stroke(); txt(text, bx, by + 20, 72, '#FFFFFF', 400, 'center', 'Bebas'); }
  g.restore();
}
// LA REGLA: tres filas (lo que hay en juego → cuánto se arriesga) con una barra que se llena
const FILAS = [['UNA VIDA', 'MUCHO', 1.0, RED2], ['LAS COSAS', 'POCO', 0.28, ORANGE2], ['LO PERDIDO', 'NADA', 0.0, GRIS2]];
function fila(y, i, a, lleno, dim = false, cx = 540, w = 940) {
  if (a <= 0.01) return;
  const [et, pal, , col] = FILAS[i], s = 0.85 + 0.15 * bk(cl(a)), h = 112;
  g.save(); g.globalAlpha = cl(a) * (dim ? 0.55 : 1); g.translate(cx, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = col; g.stroke();
  g.font = '400 56px Bebas'; const we = 250;
  rr(-w / 2 + 16, -36, we, 72, 22); g.fillStyle = col; g.fill();
  txt(et, -w / 2 + 16 + we / 2, 20, 56, '#0A0C10', 400, 'center', 'Bebas');
  // barra de 10 tramos
  const x0 = -w / 2 + 290, n = 10, bw = w < 900 ? 26 : 34, gap = w < 900 ? 5 : 6;
  for (let j = 0; j < n; j++) { rr(x0 + j * (bw + gap), -22, bw, 44, 8); g.fillStyle = j < Math.round(lleno * n) ? col : 'rgba(255,255,255,0.13)'; g.fill(); }
  txt(pal, w / 2 - 30, 22, 64, i === 2 ? '#FFFFFF' : col, 400, 'right', 'Bebas');
  g.restore();
}
function regla(t) {
  // 1.ª vez: la regla, fila a fila (MUCHO, POCO, NADA)
  const t1 = T.muchas - 0.3, ys = [560, 690, 820];
  const tit = win(t, T.regla - 0.05, t1);
  if (tit > 0.01) { g.save(); g.globalAlpha = tit; g.font = '400 58px Bebas'; const tw = g.measureText('LO QUE SE ARRIESGA').width + 56; rr(540 - tw / 2, 420, tw, 74, 22); g.fillStyle = 'rgba(8,10,14,0.86)'; g.fill(); txt('LO QUE SE ARRIESGA', 540, 478, 58, GOLD2, 400, 'center', 'Bebas'); g.restore(); }
  const ini = [T.mucho - 0.1, T.poco - 0.1, T.nada - 0.1];
  ini.forEach((t0, i) => fila(ys[i], i, win(t, t0, t1), FILAS[i][2] * e3(pr(t, t0, 0.55))));
  // 2.ª vez: «¿cuenta como una vida, o como una cosa?»: solo VIDA y COSAS, y TU PERRO salta de una a otra
  const a2 = win(t, T.entonces - 0.2, T.si7 - 0.3);
  if (a2 > 0.01) {
    fila(560, 0, a2, 1, false, 452, 764); fila(690, 1, a2, FILAS[1][2], false, 452, 764);
    // la ficha del perro: va a VIDA en «vida», a COSA en «cosa» y luego duda entre las dos
    let u = 0.5;
    if (t < T.vida6) u = 0.5 + 0.5 * Math.sin((t - T.entonces) * 5.5);
    else if (t < T.cosa6) u = mx(0.5, 0, e3(pr(t, T.vida6, 0.25)));
    else if (t < T.cosa6 + 0.3) u = mx(0, 1, e3(pr(t, T.cosa6, 0.25)));
    else u = 0.5 + 0.5 * Math.sin((t - T.cosa6 - 0.3) * 6 + Math.PI / 2);
    const y = mx(560, 690, u);
    g.save(); g.globalAlpha = a2; g.translate(938, y);
    rr(-70, -46, 140, 92, 26); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD2; g.stroke();
    txt('TU', 0, -6, 42, '#0A0C10', 400, 'center', 'Bebas'); txt('PERRO', 0, 34, 42, '#0A0C10', 400, 'center', 'Bebas');
    g.beginPath(); g.moveTo(-70, 0); g.lineTo(-92, -14); g.lineTo(-92, 14); g.closePath(); g.fillStyle = GOLD2; g.fill();
    g.restore();
  }
}
// LA LEY: ficha del Código Civil (art. 333 bis), con el sello de 2022 y la frase subrayada
function ley(t) {
  const a = win(t, T.desde - 0.1, T.entonces - 0.3); if (a <= 0.01) return;
  const s = 0.86 + 0.14 * bk(cl(a * 1.3)), w = 920, h = 360;
  g.save(); g.globalAlpha = cl(a); g.translate(540, 700); g.scale(s, s); g.rotate(-0.012);
  rr(-w / 2, -h / 2, w, h, 26); g.fillStyle = 'rgba(246,242,232,0.97)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.stroke();
  txt('CÓDIGO CIVIL', -w / 2 + 44, -h / 2 + 74, 54, '#1C1F24', 400, 'left', 'Bebas');
  txt('ARTÍCULO 333 BIS', -w / 2 + 44, -h / 2 + 128, 44, '#5A5F66', 400, 'left', 'Bebas');
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-w / 2 + 44, -h / 2 + 150, w - 88, 3);
  const L1 = '«LOS ANIMALES SON SERES VIVOS', L2 = 'DOTADOS DE SENSIBILIDAD»';
  // subrayado amarillo que se pinta en «ser vivo con sensibilidad»
  const hk = e3(pr(t, T.ser - 0.05, 0.9));
  if (hk > 0) {
    g.font = '400 66px Bebas'; const w1 = g.measureText(L1).width, w2 = g.measureText(L2).width;
    g.fillStyle = 'rgba(255,214,61,0.75)';
    g.fillRect(-w / 2 + 40, -h / 2 + 196, Math.min(w1 + 8, (w1 + w2 + 16) * hk), 58);
    if ((w1 + w2 + 16) * hk > w1 + 8) g.fillRect(-w / 2 + 40, -h / 2 + 272, Math.min(w2 + 8, (w1 + w2 + 16) * hk - w1 - 8), 58);
  }
  txt(L1, -w / 2 + 44, -h / 2 + 244, 66, '#111317', 400, 'left', 'Bebas');
  txt(L2, -w / 2 + 44, -h / 2 + 320, 66, '#111317', 400, 'left', 'Bebas');
  // el sello «DESDE 2022»
  const sk = pr(t, T.anio - 0.05, 0.3);
  if (sk > 0) {
    const ss = mx(1.6, 1, e3(sk)); g.save(); g.translate(w / 2 - 150, -h / 2 + 92); g.rotate(-0.16); g.scale(ss, ss); g.globalAlpha = cl(a) * cl(sk * 2);
    g.lineWidth = 7; g.strokeStyle = '#D0281F'; rr(-120, -50, 240, 100, 16); g.stroke();
    txt('DESDE 2022', 0, 18, 56, '#D0281F', 400, 'center', 'Bebas'); g.restore();
  }
  g.restore();
}
const LETC = { A: '#2DD4BF', B: '#FF8A3D', C: '#F0457A' };
function card(y, L, text, a) {
  if (a <= 0.01) return;
  const s = 0.8 + 0.2 * bk(cl(a)), w = 900, h = 120;
  g.save(); g.globalAlpha = cl(a); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke();
  g.beginPath(); g.arc(-w / 2 + 66, 0, 42, 0, 7); g.fillStyle = LETC[L]; g.fill();
  txt(L, -w / 2 + 66, 21, 62, '#0A0C10', 400, 'center', 'Bebas');
  let px = 60; g.font = `400 ${px}px Bebas`; const mw = w - 132 - 30, tw = g.measureText(text).width; if (tw > mw) px = Math.floor(px * mw / tw);
  txt(text, -w / 2 + 132, 22, px, '#F4F6F8', 400, 'left', 'Bebas');
  g.restore();
}
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.clearRect(0, 0, W2, H2); g.globalAlpha = 1;
  if (!window.SIN_TEXTOS) captions(t);
  const ventanaP = PERRO ? PERRO.cabeza() : CH.ventanaPerro;
  // el perro, dentro
  callout(t, T.perro1 + 0.1, T.y1 - 0.25, ventanaP, 'SU PERRO', RED2, -230, -250);
  // el mando
  callout(t, T.manda - 0.05, T.arriesgar - 0.35, MANDO.mundo('head').add(V(0, 0.15, 0)), 'EL MANDO', GOLD2, -240, -260);
  regla(t);
  callout(t, T.poco + 0.05, T.y3 - 0.35, CH.salon, 'LAS COSAS', ORANGE2, 220, 300);
  callout(t, T.nada + 0.05, T.muchas - 0.35, hueco('v_alta_izq').centro, 'YA PERDIDO', GRIS2, -200, 330);
  callout(t, T.reaniman - 0.2, T.pero - 0.35, MASC.getWorldPosition(V()), 'OXÍGENO PARA PERROS', CYAN2, 0, -330);
  ley(t);
  callout(t, T.es5 + 0.1, T.entonces - 0.35, ventanaP, 'SU PERRO', RED2, 240, -150);
  // la pregunta
  const q1 = T.compartir - 0.2;
  card(560, 'A', 'SÍ: ES UNA VIDA', win(t, T.a - 0.05, q1));
  card(700, 'B', 'SOLO SI EL RIESGO ES PEQUEÑO', win(t, T.b - 0.05, q1));
  card(840, 'C', 'NO: MI VIDA VALE MÁS', win(t, T.c - 0.05, q1));
  share(t);
  closing(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { update(t); renderer.render(scene, cam); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.5); };
window.DBG = { scene, cam, THREE, update, H: HELP, get T() { return T; }, get CH() { return CH; }, get F() { return F; }, get BOM() { return BOM; }, get MANDO() { return MANDO; }, get DUENO() { return DUENO; } };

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
  } catch (e) { window.failed = 'perro: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
