// «Si quieres ser bombero, fíjate: este lo saca ÉL SOLO… y de la mandíbula» — la MANIOBRA DE RAUTEK (ficha de Adrián,
// Notion «DOMINGO 6», vídeo 2), versión REALISTA como las camillas: la misma carretera del barranco (barranco_obj.js), el
// coche empotrado contra la bionda al borde de la pared (carretera_obj.js) con el MOTOR ARDIENDO (fuego_obj.js) y UN solo
// bombero que saca al conductor inconsciente: libera las piernas, brazos bajo las axilas, coge el antebrazo, la otra mano
// en la mandíbula… y fuera (rautek_pose.js). Curiosos grabando; la autobomba, lejos, todavía llegando.
// Sin desenfoque, sin estelas, sin brillos; la cámara siempre en lo que pasa.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

let makeBarranco = null, CA = {}, FU = {}, RP = {};
try { ({ makeBarranco } = await import('./barranco_obj.js')); } catch (e) { console.log('aviso: sin barranco_obj.js', e); }
try { CA = await import('./carretera_obj.js'); } catch (e) { console.log('aviso: sin carretera_obj.js', e); }
try { FU = await import('./fuego_obj.js'); } catch (e) { console.log('aviso: sin fuego_obj.js (provisional)'); }
try { RP = await import('./rautek_pose.js'); } catch (e) { console.log('aviso: sin rautek_pose.js (provisional)'); }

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
// Ejes (barranco_obj.js): X a lo largo de la carretera, Y arriba, +Z hacia el barranco (la pared cae hacia +Z).
// El coche (marco de carretera_obj.js: morro +X, puerta del conductor en −Z) está en B.cocheSitio: el morro mira al barranco
// y la puerta del conductor, a la carretera (+X del mundo).
let B, AB, CO, F, RA;
const CUR = [];
const W = (o, p) => { o.updateMatrixWorld(true); return o.localToWorld(p.clone()); };
const Wd = (o, d) => { o.updateMatrixWorld(true); return d.clone().transformDirection(o.matrixWorld); };
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };

// --- provisionales (mientras los ayudantes acaban sus módulos): misma API
function stubBarranco() {
  const G = new THREE.Group(), tierra = R.pbr('tierra'), asf = R.pbr('asfalto');
  const pl = (w, d, m, x, y, z) => { const p = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), 3), m); p.position.set(x, y, z); p.receiveShadow = true; G.add(p); };
  pl(240, 9, asf, 0, 0, 0); pl(240, 30, tierra, 0, -0.01, -20); pl(240, 20, tierra, 0, -14.2, 17);
  return { G, carreteraY: 0, cocheSitio: { pos: V(0.48, 0, 2.99), rotY: -1.331 }, autobombaSitio: { pos: V(-11.6, 0, 1.62), rotY: 0 }, set() {}, pozoCorte() {} };
}
function stubFuego() {
  const G = new THREE.Group(); CO.G.add(G);
  const L = new THREE.PointLight(0xff7a2a, 6, 9, 2); L.position.set(1.7, 1.3, 0.2); G.add(L);
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 12), new THREE.MeshBasicMaterial({ color: 0xff8c2a })); m.position.set(1.8, 1.4, 0.3); G.add(m);
  return { G, luces: [L], capoLocal: V(1.7, 1.15, 0.2), humoLocal: V(3, 9, 2), esquinaLocal: V(2.2, 0.8, 0.8),
    set(t) { L.intensity = 6 * (0.8 + 0.2 * Math.sin(t * 23) * Math.sin(t * 7.1)); } };
}
function stubRautek() {
  const b = R.bombero({ traje: 'marino', cuerpo: 'hombre' }); CO.G.add(b.G);
  b.G.position.copy(CO.puertaLocal || V(0.5, 0.75, -0.95)).add(V(0, 0, -0.6)).setY(0); b.G.rotation.y = 0;
  b.posar('agachado', { manos: V(0, 0.6, 0.55) });
  const hd = () => W(CO.G, CO.cabezaLocal || V(-0.1, 1.25, -0.37)), ch = () => W(CO.G, CO.conductorLocal || V(0, 0.9, -0.37));
  return { bombero: b, herido: CO.conductor, set() {},
    puntos: () => ({ mandibula: hd(), antebrazo: ch(), axilas: ch(), piernas: W(CO.G, V(0.55, 0.62, -0.37)), pecho: ch(), cabezaHerido: hd(),
      cabezaBombero: b.mundo('head'), caderaHerido: W(CO.G, V(0.04, 0.53, -0.37)) }) };
}

async function build() {
  // el barranco pone la foto HDRI, el sol y el cielo
  try { B = makeBarranco ? await makeBarranco(R, { renderer, scene }) : null; } catch (e) { console.log('aviso: barranco_obj.js falla, provisional', e); B = null; }
  if (!B) { const E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: 0.6, sombraTam: 40 }); B = stubBarranco(); B.E = E; }
  scene.add(B.G); B.G.updateMatrixWorld(true);
  await R.cargarCuerpos();

  // la autobomba, lejos, todavía llegando (luces encendidas): el bombero no puede esperar
  AB = R.autobomba({ luces: true }); AB.position.copy(B.autobombaSitio.pos).add(V(-24, 0, 0)); AB.rotation.y = B.autobombaSitio.rotY || 0; scene.add(AB);

  // el coche, empotrado contra la bionda al borde de la pared, con la puerta del conductor abierta
  CO = CA.makeCoche(R, { puerta: 1, seed: 11, collarin: false, cinturon: false, cubitos: false });
  CO.G.position.copy(B.cocheSitio.pos); CO.G.rotation.y = B.cocheSitio.rotY || 0; scene.add(CO.G);

  // el motor ardiendo
  try { F = FU.makeFuego ? FU.makeFuego(R, { coche: CO, scene, renderer, viento: V(-1, 0, 0.35) }) : null; } catch (e) { console.log('aviso: fuego_obj.js falla', e); F = null; }
  if (!F) F = stubFuego();
  // el bombero y el herido
  try { RA = RP.makeRautek ? RP.makeRautek(R, CO, { cuerpo: 'hombre' }) : null; } catch (e) { console.log('aviso: rautek_pose.js falla', e); RA = null; }
  if (!RA) RA = stubRautek();

  // curiosos grabando con el móvil en el arcén de la montaña
  for (const [x, z, s] of [[5.4, -3.55, 21], [6.5, -3.8, 22], [4.5, -3.95, 23]]) {
    const c = R.curioso({ seed: s }); c.G.position.set(x, 0, z); scene.add(c.G); mirar(c, CO.G.position.x + 1.5, CO.G.position.z); c.posar('movil'); CUR.push(c);
  }
}

// ------------------------------------------------------------------ tiempos, cámara y animación
let T = {}, SH = [];
const HELP = {};
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag, corte = false) { SH.push({ t0, fn, tag, corte }); }   // corte: sin transición (corte seco)
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];

// la maniobra: m de 0 (sentado) a 6 (lejos del coche). El gancho enseña el arrastre (m ≈ 5,15–6); en «arde, va a caer… o se
// le ha parado el corazón» vuelve a empezar (sentado, m = 0) y los cuatro pasos van con la voz; «¡y fuera!» es el tirón (4 → 5)
// y en «no es la más suave: es la más rápida», el arrastre lejos del coche (5 → 6, ≥ 3 s para que los pasos no corran).
function maniobra(t) {
  if (t < T.coche3 - 0.3) return t < T.es2 - 0.3 ? mx(5.15, 5.6, pr(t, 0, T.es2 - 0.3)) : mx(5.6, 6, e2(pr(t, T.es2 - 0.3, T.coche3 - T.es2)));
  if (t < T.uno) return 0;
  if (t < T.dos - 0.3) return e3(pr(t, T.uno, T.dos - T.uno - 0.4));
  if (t < T.tres - 0.3) return 1 + e3(pr(t, T.dos - 0.2, T.tres - T.dos - 0.3));
  if (t < T.cuatro - 0.3) return 2 + e3(pr(t, T.tres - 0.1, T.cuatro - T.tres - 0.3));
  if (t < T.fuera - 0.35) return 3 + e3(pr(t, T.cuatro + 0.1, T.mandibula2 + 0.25 - T.cuatro));
  if (t < T.no8 + 0.2) return 4 + e2(pr(t, T.fuera - 0.35, T.no8 - T.fuera + 0.55));
  return 5 + e2(pr(t, T.no8 + 0.2, T.cuando - T.no8 + 0.1));
}
let PU = null;                                   // puntos de la maniobra en este fotograma (mundo)
function animar(t) {
  RA.set(maniobra(t), t);
  PU = RA.puntos ? RA.puntos() : null;
  F.set && F.set(t, cam, { k: 1 });
}
function setupTimes() {
  T = { ...CUE, end: END };
  const fuera = Wd(CO.G, V(0, 0, -1)).setY(0).normalize(), del = Wd(CO.G, V(1, 0, 0)).setY(0).normalize(), up = V(0, 1, 0);
  const off = (a, b, c) => fuera.clone().multiplyScalar(a).addScaledVector(del, b).addScaledVector(up, c);
  const P = k => (PU && PU[k] ? PU[k].clone() : W(CO.G, V(0, 0.9, -0.6)));
  const IN = (x, y, z) => W(CO.G, V(x, y, z));     // un punto en el marco del coche (morro +X, puerta del conductor −Z)
  const fuego = () => W(CO.G, F.capoLocal || V(1.7, 1.1, 0.2)), morro = () => W(CO.G, V(2.3, 0.6, 0.2)), cen = () => W(CO.G, V(0, 0.6, 0));
  // el par (bombero + herido): c entre las dos cabezas, f hacia donde miran (hacia el coche), l a un lado (el del morro)
  const par = () => { const c = P('cabezaHerido').lerp(P('cabezaBombero'), 0.5), f = P('piernas').sub(P('caderaHerido')).setY(0).normalize(); return { c, f, l: V(f.z, 0, -f.x) }; };
  const delPar = (a, b, u) => { const { c, f, l } = par(); return c.clone().addScaledVector(f, a).addScaledVector(l, b).addScaledVector(up, u); };
  Object.assign(HELP, { fuera, del, up, off, P, IN, par, delPar, fuego, morro, cen, look, lookAt, lerpA, W, V });   // para probar cámaras (window.CAM_OVR)
  SH = [];
  // 0 · «Si quieres ser bombero, fíjate:» — el arrastre de tres cuartos de frente (lado del morro): las dos caras, la mano en
  // la mandíbula y el brazo cruzado; detrás, los curiosos grabando
  shot(-1, t => { const { c } = par(), k = e2(pr(t, 0, T.este)); return lookAt(delPar(mx(2.15, 1.9, k), mx(1.4, 1.25, k), 0), c.clone().add(V(0, -0.12, 0)), 38); }, 'gancho', true);
  //   «este lo saca ÉL SOLO…» — el otro tres cuartos: la cara del bombero; detrás, la carretera y la bionda
  shot(T.este - 0.1, t => { const { c } = par(), k = e2(pr(t, T.este, T.mandibula - T.este)); return lookAt(delPar(mx(2.2, 2.0, k), mx(-1.2, -1.05, k), 0.05), c.clone().add(V(0, -0.15, 0)), 38); }, 'gancho2', true);
  //   «…y de la mandíbula» — la mano en la mandíbula, de cerca
  shot(T.mandibula - 0.3, t => { const tg = P('manoMandibula'), { f, l } = par(), k = e2(pr(t, T.mandibula - 0.3, T.es2 - T.mandibula)); return lookAt(tg.clone().addScaledVector(f, mx(1.15, 0.95, k)).addScaledVector(l, 0.6).addScaledVector(up, 0.1), tg, 30); }, 'gancho3', true);
  // 1 · «La maniobra de Rautek, y solo se hace si no hay tiempo»: el dron sube: el coche al borde, el humo, los curiosos
  // (desde encima del vacío, del lado de la puerta: el humo se va hacia −X, lejos de la acción)
  shot(T.es2 - 0.3, t => { const tg = cen().lerp(P('caderaHerido'), 0.4).add(V(0, 0.4, 0)); return lerpA(look(tg, V(8, 6, 10), 46), look(tg, V(10, 9.5, 12.5), 48), e2(pr(t, T.es2, T.coche3 - T.es2))); }, 'dron', true);
  // 2 · «el coche ARDE»: el capó de cerca
  shot(T.coche3 - 0.3, t => { const tg = fuego().add(V(0, 0.2, 0)); return lerpA(look(tg, off(2.3, 1.1, 0.55), 44), look(tg, off(2.0, 0.9, 0.45), 44), pr(t, T.coche3, 1.5)); }, 'arde', true);
  // 3 · «va a caer…»: desde el vacío, el morro empujando la bionda al borde de la pared
  shot(T.va3 - 0.3, t => { const tg = morro().add(V(0, -0.3, 0)); return lerpA(look(tg, off(1.2, 3.4, -0.9), 50), look(tg, off(1.0, 3.0, -1.1), 50), pr(t, T.va3, 1.5)); }, 'caer', true);
  // 4 · «o se le ha parado el corazón»: el conductor, por la puerta abierta (el electro, abajo a la izquierda)
  shot(T.o3 - 0.3, t => { const tg = P('pecho').lerp(P('cabezaHerido'), 0.5); return lerpA(look(tg, off(1.25, 0.35, 0.18), 40), look(tg, off(1.05, 0.3, 0.14), 40), pr(t, T.o3, 1.6)); }, 'corazon', true);
  // 5–8 · los cuatro pasos, desde DENTRO del coche (asiento del copiloto): se ven las piernas, los brazos bajo las axilas, la
  // mano en el antebrazo y la otra en la mandíbula (desde fuera, la espalda del bombero lo tapa todo)
  shot(T.uno - 0.3, t => lookAt(IN(0.0, 1.2, 0.6), P('piernas'), 60), 'uno', true);
  shot(T.dos - 0.3, t => lookAt(IN(0.25, 1.35, 0.55), P('axilas'), 58), 'dos', true);
  shot(T.tres - 0.3, t => lookAt(IN(0.1, 1.3, 0.62), P('antebrazo'), 56), 'tres', true);
  shot(T.cuatro - 0.3, t => { const k = e2(pr(t, T.cuatro, T.mandibula2 + 0.3 - T.cuatro)); return lookAt(IN(mx(0.0, 0.12, k), mx(1.2, 1.27, k), mx(0.6, 0.48, k)), P('mandibula'), mx(48, 44, k)); }, 'cuatro', true);
  // 9 · «¡y fuera!»: desde fuera, por detrás de la puerta: el tirón (las nalgas por el umbral)
  shot(T.fuera + 0.1, t => lookAt(IN(-2.2, 1.3, -1.6), P('caderaHerido').add(V(0, 0.3, 0)), 46), 'fuera', true);
  // 10 · «No es la más suave: es la más rápida»: cámara quieta junto al morro (lado de la bionda) que sigue al par mientras
  // se aleja del coche; detrás, los curiosos grabando
  shot(T.no8 - 0.3, t => { const { c } = par(); return lookAt(IN(1.9, 1.25, -1.6), c.clone().add(V(0, -0.3, 0)), mx(44, 40, e2(pr(t, T.no8, T.cuando - T.no8)))); }, 'rapida', true);
  // 11 · «¿Cuándo la usas? A… B…»: el herido a salvo, tres cuartos desde el otro lado, acercándose despacio
  shot(T.cuando - 0.3, t => { const { c } = par(), k = e2(pr(t, T.cuando, T.c - T.cuando)); return lookAt(delPar(mx(2.9, 2.5, k), mx(-1.7, -1.4, k), mx(1.25, 1.1, k)), c.clone().add(V(0, -0.3, 0)), 42); }, 'pregunta', true);
  //    «…C: el motor arde»: el capó en llamas
  shot(T.c - 0.3, t => { const tg = fuego().add(V(0, 0.2, 0)); return lerpA(look(tg, off(2.6, 1.3, 0.7), 46), look(tg, off(2.3, 1.1, 0.6), 46), pr(t, T.c, 1.6)); }, 'motor', true);
  // 12 · ¡mándaselo! y la marca: el dron se va, el humo sobre el barranco
  shot(T.compartir - 0.3, t => { const tg = cen().add(V(0, 1.5, 0)); return lerpA(look(tg, V(13, 10, 17), 50), look(tg, V(19, 15, 25), 52), e3(pr(t, T.compartir, T.end - T.compartir))); }, 'cierre', true);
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
  animar(t);
  const v = (window.CAM_OVR && window.CAM_OVR(t, HELP, T)) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  B.set && B.set(t, cam, renderer);
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', GREEN2 = '#2FD27A', RED2 = '#FF4B3E', ORANGE2 = '#FF7A1A';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a);
  g.font = `400 ${px}px Bebas`; let sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  if (Wd2 > 960) { px = Math.floor(px * 960 / Wd2); g.font = `400 ${px}px Bebas`; sp = g.measureText(' ').width; ws = words.map(w => g.measureText(w).width); Wd2 = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); }
  const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  rr(-Wd2 / 2 - 40, -px * 0.9, Wd2 + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd2 / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));
function captions(t) {
  const C = [
    [['SI', 'QUIERES', 'SER', 'BOMBERO'], ['BOMBERO'], -1, T.este - 0.1, GOLD2],
    [['LO', 'SACA', 'ÉL', 'SOLO'], ['SOLO'], T.este - 0.1, T.mandibula - 0.2, GOLD2],
    [['¿DE', 'LA', 'MANDÍBULA?'], ['MANDÍBULA?'], T.mandibula - 0.2, T.es2 - 0.3, RED2],
    [['MANIOBRA', 'DE', 'RAUTEK'], ['RAUTEK'], T.es2 - 0.05, T.solo2 - 0.1, GOLD2],
    [['SOLO', 'SI', 'NO', 'HAY', 'TIEMPO'], ['TIEMPO'], T.solo2 - 0.1, T.coche3 - 0.3, RED2],
    [['EL', 'COCHE', 'ARDE'], ['ARDE'], T.coche3 - 0.05, T.va3 - 0.3, ORANGE2],
    [['VA', 'A', 'CAER'], ['CAER'], T.va3 - 0.05, T.o3 - 0.3, ORANGE2],
    [['CORAZÓN', 'PARADO'], ['CORAZÓN'], T.o3 - 0.05, T.uno - 0.3, RED2],
    [['1', 'LIBERA', 'SUS', 'PIERNAS'], ['PIERNAS'], T.uno - 0.05, T.dos - 0.3, GOLD2],
    [['2', 'BRAZOS', 'BAJO', 'SUS', 'AXILAS'], ['AXILAS'], T.dos - 0.05, T.tres - 0.3, GOLD2],
    [['3', 'COGE', 'SU', 'ANTEBRAZO'], ['ANTEBRAZO'], T.tres - 0.05, T.cuatro - 0.3, GOLD2],
    [['4', 'LA', 'OTRA,', 'EN', 'LA', 'MANDÍBULA'], ['MANDÍBULA'], T.cuatro - 0.05, T.fuera - 0.2, GOLD2],
    [['¡Y', 'FUERA!'], ['FUERA!'], T.fuera - 0.2, T.no8 - 0.3, RED2],
    [['NO', 'ES', 'LA', 'MÁS', 'SUAVE'], ['SUAVE'], T.no8 - 0.05, T.es8 - 0.1, CYAN2],
    [['ES', 'LA', 'MÁS', 'RÁPIDA'], ['RÁPIDA'], T.es8 - 0.1, T.cuando - 0.3, GOLD2],
    [['¿CUÁNDO', 'LA', 'USAS?'], ['USAS?'], T.cuando - 0.05, T.comenta + 0.35, GOLD2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.comenta + 0.35, T.compartir - 0.3, GOLD2],
  ];
  for (const [w, kk, t0, t1, col] of C) punchText(w, kk, win(t, t0, t1), TY, col);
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
// los cuatro pasos: cuatro círculos encima del rótulo (el de ahora, lleno)
function pasos(t) {
  const a = win(t, T.uno - 0.05, T.no8 - 0.3); if (a <= 0.01) return;
  const cur = t < T.dos - 0.3 ? 0 : t < T.tres - 0.3 ? 1 : t < T.cuatro - 0.3 ? 2 : 3;
  g.save(); g.globalAlpha = a;
  for (let i = 0; i < 4; i++) {
    const x = 540 + (i - 1.5) * 112, y = 1318, on = i === cur, done = i < cur;
    g.beginPath(); g.arc(x, y, on ? 40 : 32, 0, 7); g.fillStyle = on ? GOLD2 : done ? 'rgba(255,200,61,0.45)' : 'rgba(8,10,14,0.8)'; g.fill();
    g.lineWidth = 4; g.strokeStyle = on || done ? GOLD2 : 'rgba(255,255,255,0.55)'; g.stroke();
    txt(String(i + 1), x, y + (on ? 20 : 16), on ? 58 : 46, on ? '#0A0C10' : '#FFFFFF', 400, 'center', 'Bebas');
  }
  g.restore();
}
// el corazón parado: un monitor pequeño con el electro que late… y se queda plano
function electro(t) {
  const t0 = T.o3 - 0.05, t1 = T.uno - 0.3, a = win(t, t0, t1); if (a <= 0.01) return;
  const x0 = 120, y0 = 1100, w = 520, h = 210, tp = T.parado ?? (t0 + 0.6);   // abajo a la izquierda: sin tapar la cara
  g.save(); g.globalAlpha = a;
  rr(x0, y0, w, h, 26); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,75,62,0.9)'; g.stroke();
  // corazón (late hasta «parado»)
  const beat = t < tp ? 1 + 0.18 * Math.exp(-Math.pow(((t - t0) % 0.8) / 0.09, 2)) : 1, hx = x0 + 70, hy = y0 + 80, s = 26 * beat;
  g.beginPath(); g.moveTo(hx, hy + s * 0.9); g.bezierCurveTo(hx - s * 1.6, hy - s * 0.2, hx - s * 0.8, hy - s * 1.3, hx, hy - s * 0.45); g.bezierCurveTo(hx + s * 0.8, hy - s * 1.3, hx + s * 1.6, hy - s * 0.2, hx, hy + s * 0.9);
  g.fillStyle = t < tp ? RED2 : '#6b6f78'; g.fill();
  txt(t < tp ? 'PULSO' : 'PARADA', x0 + 120, y0 + 98, 64, t < tp ? '#FFFFFF' : RED2, 400, 'left', 'Bebas');
  // la línea: picos cada 0,8 s hasta «parado», luego plana
  g.beginPath(); g.lineWidth = 6; g.strokeStyle = GREEN2; g.lineJoin = 'round';
  const L = 460, xs = x0 + 30, yb = y0 + 165, span = 2.4, tn = t;
  for (let i = 0; i <= 230; i++) {
    const u = i / 230, tt = tn - span * (1 - u); let y = 0;
    if (tt < tp) { const ph = ((tt - t0) % 0.8 + 0.8) % 0.8; y = ph < 0.04 ? -ph / 0.04 * 0.25 : ph < 0.08 ? -0.25 + (ph - 0.04) / 0.04 * 1.25 : ph < 0.12 ? 1 - (ph - 0.08) / 0.04 * 1.35 : ph < 0.16 ? -0.35 + (ph - 0.12) / 0.04 * 0.35 : ph > 0.4 && ph < 0.55 ? 0.12 * Math.sin((ph - 0.4) / 0.15 * Math.PI) : 0; }
    const X = xs + u * L, Y = yb - y * 55; i ? g.lineTo(X, Y) : g.moveTo(X, Y);
  }
  g.stroke(); g.restore();
}
// «no es la más suave: es la más rápida»: tabla (varios, minutos) frente a Rautek (uno, segundos)
function fila(y, et, colEt, texto, a, dim) {
  if (a <= 0.01) return;
  const s = 0.85 + 0.15 * bk(cl(a)), w = 900, h = 118;
  g.save(); g.globalAlpha = cl(a) * (dim ? 0.8 : 1); g.translate(540, y); g.scale(s, s);
  rr(-w / 2, -h / 2, w, h, 30); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.lineWidth = 4; g.strokeStyle = dim ? 'rgba(255,255,255,0.3)' : GOLD2; g.stroke();
  g.font = '400 58px Bebas'; const we = g.measureText(et).width + 44;
  rr(-w / 2 + 18, -36, we, 72, 22); g.fillStyle = colEt; g.fill();
  txt(et, -w / 2 + 18 + we / 2, 21, 58, '#0A0C10', 400, 'center', 'Bebas');
  txt(texto, -w / 2 + 40 + we, 21, 56, dim ? '#B9BEC6' : '#FFFFFF', 400, 'left', 'Bebas');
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
  if (!window.SIN_TEXTOS) captions(t);
  const p = PU || {};
  // el gancho: un solo bombero… ¿y de la mandíbula?
  callout(t, T.solo - 0.1, T.mandibula - 0.25, p.cabezaBombero, '1 SOLO BOMBERO', GOLD2, -200, -300);
  callout(t, T.mandibula - 0.15, T.es2 - 0.35, p.mandibula, 'MANDÍBULA', RED2, 170, 330);
  // por qué: arde, va a caer, parada
  callout(t, T.coche3 + 0.15, T.va3 - 0.35, W(CO.G, F.capoLocal || V(1.7, 1.1, 0.2)), 'ARDE', ORANGE2, -220, -260);
  callout(t, T.va3 + 0.15, T.o3 - 0.35, W(CO.G, V(2.35, 0.55, 0.3)), 'VA A CAER', ORANGE2, -230, -300);
  electro(t);
  // los pasos
  pasos(t);
  callout(t, T.piernas - 0.2, T.dos - 0.35, p.piernas, 'PIERNAS', GOLD2, 230, -260);
  callout(t, T.axilas - 0.2, T.tres - 0.35, p.axilas, 'AXILAS', GOLD2, 230, -280);
  callout(t, T.antebrazo - 0.2, T.cuatro - 0.35, p.antebrazo, 'ANTEBRAZO', GOLD2, 230, 300);
  callout(t, T.mandibula2 - 0.25, T.fuera - 0.25, p.mandibula, 'MANDÍBULA', RED2, -230, -300);
  // tabla frente a Rautek
  const q0 = T.cuando - 0.3;
  fila(560, 'TABLA', '#9AA0A8', 'VARIOS BOMBEROS · 15–20 MIN', win(t, T.no8 - 0.05, q0), true);
  fila(700, 'RAUTEK', GOLD2, '1 BOMBERO · 1–3 MIN', win(t, T.es8 - 0.1, q0), false);
  // la pregunta
  const q1 = T.compartir - 0.2;
  card(560, 'A', 'LE DUELE LA ESPALDA', win(t, T.a - 0.05, q1));
  card(700, 'B', 'ESTÁ NERVIOSO', win(t, T.b - 0.05, q1));
  card(840, 'C', 'EL MOTOR ARDE', win(t, T.c - 0.05, q1));
  share(t);
  closing(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

window.renderAt = async t => { update(t); renderer.render(scene, cam); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 1.0); };
window.DBG = { scene, cam, THREE, update, H: HELP, get T() { return T; }, get PU() { return PU; }, get B() { return B; }, get CO() { return CO; }, get RA() { return RA; }, get F() { return F; } };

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
  } catch (e) { window.failed = 'rautek: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
