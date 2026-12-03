// «Este tubo sujeta un edificio que se cae… y tiene trampa» — los PUNTALES (ficha de Adrián, Notion «JUEVES 3», vídeo 2),
// versión REALISTA como la del guante (Javi, 3 dic: «hazlo con los gráficos buenos, adaptado a su vídeo»).
// Calle de día (HDRI y PBR de Poly Haven, CC0), fachada de ladrillo agrietada que se sale, apuntalamiento inclinado simple
// (sopandas, durmientes y tres puntales telescópicos A30), puntales de madera (poste, rollizo y virotillo en una ventana),
// bomberos y curiosos del kit de realismo (bomberados/plantillas/realismo/), autobomba. Sin desenfoque, sin estelas, sin brillos;
// la cámara siempre en lo que pasa y sin cortes. Capa 2D: rótulos de 3–5 palabras abajo y datos señalados sobre lo real.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';

let makePuntal = null, makeApuntalamiento = null;
try { ({ makePuntal } = await import('./puntal_obj.js')); } catch (e) { console.log('aviso: sin puntal_obj.js (provisional)'); }
try { ({ makeApuntalamiento } = await import('./apuntalamiento_obj.js')); } catch (e) { console.log('aviso: sin apuntalamiento_obj.js (provisional)'); }

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const pr = (t, t0, d) => cl((t - t0) / d);
const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const bk = x => { x = cl(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920;

// ------------------------------------------------------------------ renderer (el del kit)
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement);
cv.style.zIndex = 2;
R.prepararRenderer(renderer, { exposicion: 0.92 });
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W2 / H2, 0.02, 400);

// ------------------------------------------------------------------ el mundo
// La fachada dañada está en el plano z = 0 (mira a +Z); la acera va de z = 0 a 3,5 (a 0,14 m); la calzada de 3,5 a 10,5.
const SW = 0.14;
let AP, PUN = [], LY = [], FF, FF2, PEOPLE = [];
function plano(w, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); const p = new THREE.Mesh(g2, mat); p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; }
function caja(w, h, d, mat, x, y, z, m = 1) { const g2 = R.uvMundo(new THREE.BoxGeometry(w, h, d), m); const b = new THREE.Mesh(g2, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; }
const mirar = (P, x, z) => { P.G.rotation.y = Math.atan2(x - P.G.position.x, z - P.G.position.z); };

function stubPuntal(o = {}) {
  const G = new THREE.Group(), mo = new THREE.MeshStandardMaterial({ color: o.color || 0xd9381e, roughness: 0.5, metalness: 0.3 }), mi = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.35, metalness: 0.8 });
  const out = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 16), mo); G.add(out);
  const inn = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 16), mi); G.add(inn);
  const P = { G, length: 2.6, pinLocal: V(0, 1.55, 0.03), nutLocal: V(0, 1.5, 0), outerLocal: V(0, 0.7, 0.03), innerLocal: V(0, 2.0, 0.025), plateBottomLocal: V(0, 0, 0), plateTopLocal: V(0, 2.6, 0),
    setLength(L) { this.length = L; out.scale.y = 1.55; out.position.y = 0.775; inn.scale.y = L - 1.5; inn.position.y = 1.5 + (L - 1.5) / 2; this.plateTopLocal.set(0, L, 0); this.innerLocal.set(0, 1.5 + (L - 1.5) * 0.5, 0.025); },
    setNut() {}, setPin() {} };
  P.setLength(o.length || 2.6); return P;
}
function stubAp() {
  const G = new THREE.Group(), lad = R.pbr('ladrillo', {});
  const w = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(8, 7, 0.4), 2), lad); w.position.set(0, 3.5, -0.2); w.castShadow = w.receiveShadow = true; G.add(w);
  const wood = new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.8 });
  const xs = [-1.2, 0, 1.2], strutTop = [], strutBottom = [], sopandaLocal = [], durmienteLocal = [];
  for (const x of xs) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 0.075), wood); s.position.set(x, 1.9, 0.04); s.castShadow = true; G.add(s);
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 2.4), wood); d.position.set(x, 0.04, 1.3); d.castShadow = true; G.add(d);
    strutTop.push(V(x, 2.55, 0.08)); strutBottom.push(V(x, 0.08, 1.9)); sopandaLocal.push(V(x, 2.0, 0.08)); durmienteLocal.push(V(x, 0.08, 1.3));
  }
  return { G, strutTop, strutBottom, sopandaLocal, durmienteLocal, posteLocal: V(3.8, 0.12, 1.6), rollizoLocal: V(3.8, 0.1, 2.3), virotilloLocal: V(2.8, 1.2, 0.05) };
}
// pone un puntal (eje +Y) de a a b
function colocar(P, a, b) {
  const d = b.clone().sub(a), L = d.length();
  P.setLength(L);
  P.G.position.copy(a); P.G.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
}

async function build() {
  const E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: -0.25, sombraTam: 26 });
  E.seguir(V(0, 0, 2));
  await R.cargarCuerpos();
  // suelo: acera delante de la fachada, bordillo, calzada y la acera de enfrente
  const asf = R.pbr('asfalto', { rep: [1, 1] }), acera = R.pbr('baldosa', { rep: [1, 1] }), acera2 = R.pbr('acera', { rep: [1, 1] });
  plano(140, 7, asf, 0, 0, 7.0, 3.5);
  plano(140, 3.5, acera, 0, SW, 1.75, 2.2); plano(140, 3, acera2, 0, SW, 12.0, 2.0);
  const bord = R.pbr('hormigon', { rep: [1, 1], color: 0xcfcac2 });
  caja(140, 0.15, 0.25, bord, 0, 0.075, 3.55, 0.8); caja(140, 0.15, 0.25, bord, 0, 0.075, 10.45, 0.8);
  const pint = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 });
  for (let x = -68; x < 70; x += 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), pint); m.position.set(x, 0.004, 7.0); m.receiveShadow = true; scene.add(m); }
  // edificios vecinos a los lados de la fachada dañada y enfrente (como en la prueba del kit)
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: 0.03, metalness: 0.95 });
  const marco = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.5, metalness: 0.6 });
  const pers = R.pbr('chapa', { sinColor: true, rep: [1, 1], color: 0xb4b6b8, metal: 0.7, rough: 0.6 });
  const fach = [R.pbr('fachada', { color: 0xf0e2c8 }), R.pbr('fachada2', { color: 0xe8d9cf }), R.pbr('fachada', { color: 0xd9c3a3 }), R.pbr('ladrillo', {})];
  const losa = R.pbr('hormigon', { color: 0xd8d4cc });
  const edificio = (x0, w, h, z, dir, k) => {
    const m = fach[k % fach.length];
    caja(w, h, 10, m, x0 + w / 2, h / 2, z - dir * 5, 3);
    for (let px = x0 + 1.6; px < x0 + w - 1; px += 3.2) {
      if ((Math.floor(px) + k) % 3) caja(2.4, 2.6, 0.06, pers, px, 1.5, z + dir * 0.03, 2.6);
      else caja(2.4, 2.6, 0.06, cristal, px, 1.5, z + dir * 0.03, 1);
      for (let py = 4.6; py < h - 1.5; py += 3.1) {
        caja(1.3, 1.9, 0.08, marco, px, py, z + dir * 0.02, 1);
        caja(1.1, 1.7, 0.1, cristal, px, py, z + dir * 0.025, 1);
        if ((Math.floor(px * 0.7 + py) + k) % 2 === 0) { caja(1.9, 0.12, 0.8, losa, px, py - 1.0, z + dir * 0.4, 1); caja(1.9, 0.9, 0.03, hierro, px, py - 0.5, z + dir * 0.79, 1); }
      }
    }
  };
  let x = -60, k = 0; while (x < -4.2) { const w = Math.min(9 + (k * 37 % 7), -4.2 - x); edificio(x, w, 12 + (k * 53 % 4) * 3, 0, 1, k); x += w; k++; }
  x = 4.2; k = 5; while (x < 60) { const w = 9 + (k * 37 % 7); edificio(x, w, 12 + (k * 53 % 4) * 3, 0, 1, k); x += w; k++; }
  x = -60; k = 2; while (x < 60) { const w = 10 + (k * 29 % 6); edificio(x, w, 15 + (k * 41 % 3) * 3, 13.5, -1, k); x += w; k++; }
  // la fachada dañada con el apuntalamiento (sopandas, durmientes, calzos) y los tipos de madera
  AP = makeApuntalamiento ? makeApuntalamiento(R, {}) : stubAp();
  AP.G.position.set(0, SW, 0); scene.add(AP.G); AP.G.updateMatrixWorld(true);
  const Wap = p => AP.G.localToWorld(p.clone());
  // los tres puntales telescópicos del apuntalamiento
  for (let i = 0; i < 3; i++) {
    const P = makePuntal ? makePuntal(R, { length: 2.7 }) : stubPuntal({ length: 2.7 });
    colocar(P, Wap(AP.strutBottom[i]), Wap(AP.strutTop[i])); scene.add(P.G); PUN.push(P);
  }
  // dos puntales iguales tumbados en la acera (2 m y 3 m), para comparar
  for (let i = 0; i < 2; i++) {
    const P = makePuntal ? makePuntal(R, { length: 2.0 }) : stubPuntal({ length: 2.0 });
    scene.add(P.G); LY.push(P);
  }
  const add = async (n, px, pz, ry = 0, s = 1, py = SW) => { const o = await R.objeto(n); o.position.set(px, py, pz); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  for (const lx of [-9, 9, 25]) await add('street_lamp_01', lx, 3.15, Math.PI);
  for (const lx of [-17, 1, 17]) await add('street_lamp_01', lx, 10.85, 0);
  await add('metal_trash_can', -6.2, 3.0, 0.3); await add('fire_hydrant', 6.4, 3.1, 0.4); await add('utility_box_01', -12, 0.5, 0);
  // la autobomba en la calzada
  const ab = R.autobomba({ luces: true }); ab.position.set(-10.2, 0, 6.4); scene.add(ab);
  // cordón de balizamiento: aísla la zona del muro (de x = −4,6 a 5,4) y los curiosos detrás
  const poste = new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
  const cintaTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x2 = c.getContext('2d'); for (let i = 0; i < 8; i++) { x2.fillStyle = i % 2 ? '#f2f2f2' : '#d61f1f'; x2.beginPath(); x2.moveTo(i * 32, 0); x2.lineTo(i * 32 + 32, 0); x2.lineTo(i * 32 + 16, 16); x2.lineTo(i * 32 - 16, 16); x2.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
  const cpts = [V(5.4, 0, 0.3), V(5.4, 0, 3.3), V(5.4, 0, 5.2)];
  cpts.forEach(p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), poste); m.position.set(p.x, p.z > 3.5 ? 0.5 : 0.5 + SW, p.z); m.castShadow = true; scene.add(m); });
  for (let i = 0; i < cpts.length - 1; i++) {
    const a = cpts[i], b = cpts[i + 1], L = a.distanceTo(b); const t = cintaTex.clone(); t.repeat.set(L * 3, 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.07), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }));
    m.position.set((a.x + b.x) / 2, 1.0, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.castShadow = true; scene.add(m);
  }
  const C = [[1, 'movil', 6.0, 1.0], [2, 'brazos_cruzados', 6.6, 1.9], [3, 'señalando', 6.1, 2.8], [4, 'manos_boca', 7.2, 1.3], [5, 'movil', 6.9, 3.0],
    [6, 'manos_bolsillos', 7.8, 2.2], [7, 'movil', 6.2, 4.6], [9, 'brazos_cruzados', 7.4, 4.0]];
  for (const [s, pose, px, pz] of C) {
    const c = R.curioso({ seed: s }); c.G.position.set(px, pz > 3.5 ? 0 : SW, pz); mirar(c, 0, 1.2);
    c.posar(pose, { hacia: V(-0.5, 0.2, 1), cabeza: [0.1 * ((s % 3) - 1), 0] }, ); scene.add(c.G); PEOPLE.push(c);
  }
  // bomberos: uno de rodillas ajustando la tuerca del puntal del medio; otro de pie mirando el muro
  FF = R.bombero({ traje: 'marino', cuerpo: 'hombre' }); scene.add(FF.G);
  FF2 = R.bombero({ era: false, traje: 'marino', cuerpo: 'hombre_alto' }); FF2.G.position.set(2.5, SW, 2.9); mirar(FF2, 1.0, 0.5); FF2.posar('señalando', { hacia: V(0.2, 0.45, 1) }); scene.add(FF2.G);
  colocarBombero(0);
}
// el bombero 1, de rodillas junto al puntal del medio, con la mano derecha en la tuerca
function nutW() { return W(PUN[1].G, PUN[1].nutLocal); }
function colocarBombero(t) {
  const n = nutW(), side = V(-0.5, 0, 0.42);
  FF.G.position.set(n.x + side.x, SW, n.z + side.z); mirar(FF, n.x, n.z);
  FF.posar('rodilla', { manos: V(0, 0.75, 0.45), ancho: 0.25, cabeza: [0, 0.25] });
  const local = FF.G.worldToLocal(n.clone().add(V(0, 0.01, 0.02)));
  FF.ik('R', local.add(V(0, 0.0, 0)));
  FF.puño('R', 0.6 + 0.2 * Math.sin(t * 6));
}

// ------------------------------------------------------------------ tiempos, cámara y animación
let T = {}, SH = [];
const W = (o, p) => { o.updateMatrixWorld(true); return o.localToWorld(p.clone()); };
const lerpA = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
function shot(t0, fn, tag) { SH.push({ t0, fn, tag }); }
function curShot(t) { let s = SH[0]; for (const x of SH) if (t >= x.t0) s = x; return s; }
const look = (tg, off, fov = 40) => { const p = tg.clone().add(off); return [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]; };
// los dos puntales tumbados en la acera: uno a 2 m y el otro, que se estira de 2 a 3 m
const LY0 = V(-3.9, SW + 0.075, 2.55), LY1 = V(-3.9, SW + 0.075, 3.05);
function animar(t) {
  const kx = e3(pr(t, T.largo - 0.1, 0.9)), L1 = mx(2.0, 3.0, kx);
  colocar(LY[0], LY0, LY0.clone().add(V(2.0, 0, 0)));
  colocar(LY[1], LY1, LY1.clone().add(V(L1, 0, 0)));
  LY[1].setPin && LY[1].setPin(kx > 0.001 && kx < 0.999 ? 1 : 0);       // al estirarlo, el prisionero fuera
  // el prisionero entra y la tuerca gira (puntal del medio)
  PUN[1].setPin && PUN[1].setPin(1 - e3(pr(t, T.prisionero - 0.15, 0.7)));
  PUN[1].setNut && PUN[1].setNut(2.2 * e3(pr(t, T.tuerca - 0.1, 1.2)));
  colocarBombero(t);
  for (const P of [...PUN, ...LY]) P.setDownWorld && P.setDownWorld();   // la cadena del prisionero cuelga hacia abajo
}
function setupTimes() {
  T = { ...CUE, end: END };
  const P1 = () => W(PUN[1].G, PUN[1].outerLocal), TOP = i => W(AP.G, AP.sopandaLocal[i]), BOT = i => W(AP.G, AP.durmienteLocal[i]);
  const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);
  SH = [];
  // 0 · «este tubo sujeta un edificio que se cae…»: de cerca en el tubo y se abre a la fachada apuntalada
  shot(-1, t => { const k = e3(pr(t, 0.3, T.trampa - 0.5)); const a = look(P1().add(V(0, 0.25, 0)), V(0.62, 0.18, 0.95), 40); const b = [0.6, 2.4, 9.2, 0.0, 2.4, 0.0, 44]; return lerpA(a, b, k); }, 'fachada');
  // 1 · «cuanto más largo… menos aguanta»: los dos puntales tumbados en la acera
  shot(T.cuanto - 0.3, t => { const c = mid(LY0, LY1).add(V(1.2, 0, 0)); return lerpA(look(c, V(0.4, 1.9, 2.4), 40), look(c, V(0.3, 1.7, 2.1), 40), pr(t, T.cuanto, 3)); }, 'tumbados');
  // 2 · «trabaja a compresión»: el puntal del medio, entero
  shot(T.puntal - 0.3, t => { const c = mid(W(PUN[1].G, PUN[1].plateBottomLocal), W(PUN[1].G, PUN[1].plateTopLocal)); return lerpA(look(c, V(2.4, 0.4, 2.6), 42), look(c, V(2.1, 0.35, 2.3), 42), pr(t, T.puntal, 4)); }, 'compresion');
  // 3 · «entre la sopanda, arriba, y el durmiente, abajo»: de la sopanda baja al durmiente
  shot(T.sopanda - 0.3, t => { const k = e3(pr(t, T.arriba, T.durmiente - T.arriba + 0.3)); const a = look(TOP(0).add(V(0, 0.4, 0)), V(1.2, 0.2, 2.2), 40), b = look(BOT(0), V(1.3, 1.1, 1.9), 40); return lerpA(a, b, k); }, 'sopanda');
  // 4 · «los hay de madera: postes, rollizos… y virotillos para las ventanas. Y telescópicos, como este»
  shot(T.madera - 0.3, t => {
    const po = W(AP.G, AP.posteLocal), ro = W(AP.G, AP.rollizoLocal), vi = W(AP.G, AP.virotilloLocal);
    const a = look(mid(po, ro), V(-0.6, 1.5, 2.4), 40), b = look(vi, V(-0.3, 0.2, 1.8), 40), c = look(P1(), V(0.5, 0.25, 1.1), 40);
    if (t < T.virotillos - 0.2) return lerpA(a, a.map((v, i) => i < 3 ? v + (i === 0 ? 0.25 : 0) : v), pr(t, T.madera, 2));
    if (t < T.telescopicos - 0.2) return lerpA(a, b, e3(pr(t, T.virotillos - 0.2, 0.7)));
    return lerpA(b, c, e3(pr(t, T.telescopicos - 0.2, 0.8)));
  }, 'madera');
  // 5 · «un tubo dentro de otro: el prisionero marca la altura y la tuerca la ajusta»: primeros planos
  shot(T.tubo - 0.3, t => {
    const pin = W(PUN[1].G, PUN[1].pinLocal), nut = nutW(), inn = W(PUN[1].G, PUN[1].innerLocal);
    const a = look(mid(inn, nut), V(0.55, 0.12, 0.75), 38), b = look(pin, V(0.32, 0.08, 0.42), 36), c = look(nut, V(0.36, 0.14, 0.44), 36);
    if (t < T.prisionero - 0.25) return a;
    if (t < T.tuerca - 0.25) return lerpA(a, b, e3(pr(t, T.prisionero - 0.25, 0.6)));
    return lerpA(b, c, e3(pr(t, T.tuerca - 0.25, 0.6)));
  }, 'partes');
  // 6 · «inclinado, entre 30 y 60 grados»: de lado (desde +X), el puntal de la derecha
  shot(T.inclinado - 0.3, t => { const c = mid(W(PUN[2].G, PUN[2].plateBottomLocal), W(PUN[2].G, PUN[2].plateTopLocal)); return lerpA(look(c.clone().add(V(0, 0.15, 0.25)), V(4.0, 0.3, 0.05), 46), look(c.clone().add(V(0, 0.15, 0.25)), V(3.8, 0.3, 0.05), 46), pr(t, T.inclinado, 3)); }, 'angulo');
  // 7 · «un A30 llega a 3 m y aguanta 17 kN»: el puntal tumbado de 3 m
  shot(T.a30 - 0.3, t => { const c = LY1.clone().add(V(1.5, 0, 0)); return lerpA(look(c, V(0.2, 1.6, 1.7), 40), look(c, V(0.15, 1.45, 1.5), 40), pr(t, T.a30, 3.5)); }, 'a30');
  // 8 · la pregunta: los dos tumbados, 2 m y 3 m (abajo en el plano; las letras arriba)
  shot(T.dos - 0.3, t => { const c = mid(LY0, LY1).add(V(1.3, 0.25, 0)); return lerpA(look(c, V(0.3, 2.3, 2.3), 42), look(c, V(0.25, 2.15, 2.1), 42), pr(t, T.dos, 5)); }, 'pregunta');
  // 9 · ¡mándaselo! y la marca: se aleja y se ve la fachada apuntalada con los bomberos y los curiosos
  shot(T.compartir - 0.3, t => lerpA([1.0, 2.0, 7.5, 0.3, 2.0, 0.0, 44], [2.2, 4.2, 12.5, 0.5, 2.6, 0.0, 46], e3(pr(t, T.compartir, T.end - T.compartir))), 'cierre');
}
const MOVE = 0.75;
function camVec(t) {
  const i = SH.indexOf(curShot(t)), s = SH[i];
  let v = s.fn(t);
  if (i > 0) { const u = e3(pr(t, s.t0, MOVE)); if (u < 1) v = lerpA(SH[i - 1].fn(s.t0), v, u); }
  return v;
}
const _m = new THREE.Matrix4();
function update(t) {
  animar(t);
  const v = camVec(t);
  cam.position.set(v[0], v[1], v[2]); _m.lookAt(cam.position, V(v[3], v[4], v[5]), V(0, 1, 0)); cam.quaternion.setFromRotationMatrix(_m);
  cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

// ------------------------------------------------------------------ capa 2D
const CYAN2 = '#48D6FF', GOLD2 = '#FFC83D', GREEN2 = '#2FD27A', RED2 = '#FF4B3E', ORANGE2 = '#FF7A1A';
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 }; }
const TY = 1470;
function punchText(words, keys, a, y, col, px = 100) {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = cl(a); const s = 0.85 + 0.15 * bk(cl(a * 1.2)); g.translate(540, y); g.scale(s, s);
  g.font = `400 ${px}px Bebas`; const sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), Wd = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1);
  rr(-Wd / 2 - 40, -px * 0.9, Wd + 80, px * 1.45, 30); g.fillStyle = 'rgba(8,10,14,0.84)'; g.fill();
  let x = -Wd / 2;
  words.forEach((w, i) => { const kk = keys.includes(w); txt(w, x, px * 0.18, px, kk ? col : '#FFFFFF', 400, 'left', 'Bebas'); if (kk) { g.fillStyle = col; g.fillRect(x, px * 0.33, ws[i], 9); } x += ws[i] + sp; });
  g.restore();
}
const win = (t, t0, t1) => sm(t0, t0 + 0.12, t) * (1 - sm(t1 - 0.12, t1, t));     // sin solaparse con el rótulo siguiente
function captions(t) {
  const C = [
    [['¿SUJETA', 'UN', 'EDIFICIO?'], ['EDIFICIO?'], -1, T.trampa - 0.1, GOLD2],
    [['TIENE', 'TRAMPA'], ['TRAMPA'], T.trampa - 0.1, T.cuanto - 0.1, RED2],
    [['+', 'LARGO', '=', '–', 'AGUANTA'], ['LARGO', 'AGUANTA'], T.cuanto - 0.05, T.puntal - 0.2, RED2],
    [['A', 'COMPRESIÓN'], ['COMPRESIÓN'], T.compresion - 0.05, T.sopanda - 0.2, ORANGE2],
    [['SOPANDA', 'Y', 'DURMIENTE'], ['SOPANDA', 'DURMIENTE'], T.sopanda - 0.05, T.madera - 0.2, GOLD2],
    [['DE', 'MADERA…'], ['MADERA…'], T.madera - 0.05, T.telescopicos - 0.1, GOLD2],
    [['O', 'TELESCÓPICOS'], ['TELESCÓPICOS'], T.telescopicos - 0.05, T.tubo - 0.2, ORANGE2],
    [['UN', 'TUBO', 'DENTRO', 'DE', 'OTRO'], ['TUBO', 'OTRO'], T.tubo - 0.05, T.prisionero - 0.1, CYAN2],
    [['EL', 'PRISIONERO', 'MARCA'], ['PRISIONERO'], T.prisionero - 0.05, T.tuerca - 0.1, CYAN2],
    [['LA', 'TUERCA', 'AJUSTA'], ['TUERCA'], T.tuerca - 0.05, T.inclinado - 0.2, CYAN2],
    [['ENTRE', '30°', 'Y', '60°'], ['30°', '60°'], T.inclinado - 0.05, T.a30 - 0.2, GREEN2],
    [['A30', '·', '3', 'M', '·', '17', 'KN'], ['A30', '17', 'KN'], T.a30 - 0.05, T.dos - 0.2, ORANGE2],
    [['¿CUÁL', 'AGUANTA', 'MÁS?'], ['MÁS?'], T.cual - 0.05, T.comenta - 0.05, GOLD2],
    [['COMENTA', 'TU', 'LETRA'], ['LETRA'], T.comenta - 0.05, T.compartir - 0.2, GOLD2],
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
  if (k > 0.6) { g.font = '400 76px Bebas'; const w = g.measureText(text).width + 52; rr(bx - w / 2, by - 54, w, 94, 24); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); g.lineWidth = 5; g.stroke(); txt(text, bx, by + 20, 76, '#FFFFFF', 400, 'center', 'Bebas'); }
  g.restore();
}
function arrow(x0, y0, x1, y1, col, w = 12) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a); g.fillStyle = col; g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(L - 34, -w / 2); g.lineTo(L - 34, -w * 1.6); g.lineTo(L, 0); g.lineTo(L - 34, w * 1.6); g.lineTo(L - 34, w / 2); g.lineTo(0, w / 2); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function compresion(t) {                                             // dos flechas que aprietan el puntal de punta a punta
  const a = win(t, T.compresion - 0.05, T.sopanda - 0.25); if (a <= 0.01) return;
  const p0 = proj(W(PUN[1].G, PUN[1].plateBottomLocal)), p1 = proj(W(PUN[1].G, PUN[1].plateTopLocal)); if (!p0.ok || !p1.ok) return;
  const d = Math.hypot(p1.x - p0.x, p1.y - p0.y), ux = (p1.x - p0.x) / d, uy = (p1.y - p0.y) / d, L = 170, k = 1 + 0.06 * Math.sin(t * 9);
  g.save(); g.globalAlpha = a;
  arrow(p1.x + ux * (L + 30) * k, p1.y + uy * (L + 30) * k, p1.x + ux * 30, p1.y + uy * 30, ORANGE2);
  arrow(p0.x - ux * (L + 30) * k, p0.y - uy * (L + 30) * k, p0.x - ux * 30, p0.y - uy * 30, ORANGE2);
  g.restore();
}
function bars(t) {                                                    // AGUANTA: el de 2 m entero; el que se alarga, baja (∝ 1/L)
  const a = win(t, T.largo - 0.2, T.puntal - 0.25) + win(t, T.dosm - 0.1, T.compartir - 0.2); if (a <= 0.01) return;
  const L1 = mx(2.0, 3.0, e3(pr(t, T.largo - 0.1, 0.9)));
  [[LY[0], 2.0, LY0], [LY[1], L1, LY1]].forEach(([P, L, b], i) => {
    const p = proj(b.clone().add(V(L / 2, 0.25, 0))); if (!p.ok) return;
    const k = 2.0 / L, col = k > 0.9 ? GREEN2 : k > 0.75 ? GOLD2 : RED2, x = cl(p.x, 260, 820), y = p.y - 70 - 40 * i;
    g.save(); g.globalAlpha = cl(a);
    rr(x - 230, y - 44, 460, 88, 22); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill();
    txt(`${L.toFixed(1).replace('.', ',')} M`, x - 205, y + 18, 54, '#FFFFFF', 400, 'left', 'Bebas');
    rr(x - 60, y - 14, 270, 28, 14); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fill(); rr(x - 60, y - 14, 270 * k, 28, 14); g.fillStyle = col; g.fill();
    g.restore();
  });
}
function transportador(t) {                                           // el ángulo con el suelo: verde de 30° a 60° (el puntal, a 55°)
  const a = win(t, T.inclinado - 0.05, T.a30 - 0.25); if (a <= 0.01) return;
  const P = PUN[2], b = W(P.G, P.plateBottomLocal), top = W(P.G, P.plateTopLocal);
  const pb = proj(b), pt = proj(top), ph = proj(b.clone().add(V(0, 0, -1.0))); if (!pb.ok || !pt.ok || !ph.ok) return;
  const base = Math.atan2(ph.y - pb.y, ph.x - pb.x), st = Math.atan2(pt.y - pb.y, pt.x - pb.x);
  let dd = st - base; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI;
  const sg = Math.sign(dd) || -1, R0 = 300, k = e3(pr(t, T.inclinado, 0.6)), A = d => base + sg * d * Math.PI / 180;
  g.save(); g.globalAlpha = a; g.lineCap = 'round';
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.beginPath(); g.moveTo(pb.x, pb.y); g.lineTo(pb.x + Math.cos(base) * (R0 + 40), pb.y + Math.sin(base) * (R0 + 40)); g.stroke();
  g.beginPath(); g.moveTo(pb.x, pb.y); g.arc(pb.x, pb.y, R0, A(30), A(30 + 30 * k), sg < 0); g.closePath(); g.fillStyle = 'rgba(47,210,122,0.45)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; g.beginPath(); g.arc(pb.x, pb.y, R0, A(0), A(90), sg < 0); g.stroke();
  [[30, GREEN2, '30°'], [60, GREEN2, '60°'], [15, RED2, '✕'], [75, RED2, '✕']].forEach(([d, col, s2]) => {
    const an = A(d); g.strokeStyle = col; g.lineWidth = 7;
    g.beginPath(); g.moveTo(pb.x + Math.cos(an) * (R0 - 26), pb.y + Math.sin(an) * (R0 - 26)); g.lineTo(pb.x + Math.cos(an) * (R0 + 26), pb.y + Math.sin(an) * (R0 + 26)); g.stroke();
    const x = pb.x + Math.cos(an) * (R0 + 70), y = pb.y + Math.sin(an) * (R0 + 70);
    rr(x - 58, y - 38, 116, 72, 18); g.fillStyle = 'rgba(8,10,14,0.85)'; g.fill(); txt(s2, x, y + 20, 58, col, 400, 'center', 'Bebas');
  });
  g.restore();
}
function cota(t) {                                                    // el A30 tumbado: la cota de 3 M y 17 kN
  const a = win(t, T.a30 - 0.05, T.dos - 0.25); if (a <= 0.01) return;
  const p0 = proj(LY1.clone().add(V(0, 0.12, 0.25))), p1 = proj(LY1.clone().add(V(3.0, 0.12, 0.25))); if (!p0.ok || !p1.ok) return;
  const k = e3(pr(t, T.tres - 0.1, 0.5));
  g.save(); g.globalAlpha = a; g.strokeStyle = '#FFFFFF'; g.lineWidth = 6;
  const x1 = mx(p0.x, p1.x, k), y1 = mx(p0.y, p1.y, k);
  g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(x1, y1); g.stroke();
  g.beginPath(); g.moveTo(p0.x, p0.y - 22); g.lineTo(p0.x, p0.y + 22); g.stroke();
  if (k > 0.98) { g.beginPath(); g.moveTo(p1.x, p1.y - 22); g.lineTo(p1.x, p1.y + 22); g.stroke(); }
  if (k > 0.3) { const mxp = (p0.x + x1) / 2, myp = (p0.y + y1) / 2 + 70; rr(mxp - 90, myp - 50, 180, 90, 22); g.fillStyle = 'rgba(8,10,14,0.88)'; g.fill(); txt('3 M', mxp, myp + 20, 70, '#FFFFFF', 400, 'center', 'Bebas'); }
  const kk = e3(pr(t, T.kn - 0.1, 0.4));
  if (kk > 0) { const x = (p0.x + p1.x) / 2, y = Math.min(p0.y, p1.y) - 170; g.globalAlpha = a * kk; rr(x - 190, y - 60, 380, 110, 26); g.fillStyle = 'rgba(8,10,14,0.9)'; g.fill(); g.strokeStyle = ORANGE2; g.lineWidth = 5; g.stroke(); txt('17 KN', x, y + 24, 86, '#FFFFFF', 400, 'center', 'Bebas'); }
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
  captions(t);
  compresion(t);
  bars(t);
  const Wap = p => W(AP.G, p);
  callout(t, T.sopanda - 0.05, T.durmiente - 0.1, Wap(AP.sopandaLocal[0]), 'SOPANDA', GOLD2, -260, -260);
  callout(t, T.durmiente - 0.05, T.madera - 0.2, Wap(AP.durmienteLocal[0]), 'DURMIENTE', GOLD2, 200, -330);
  callout(t, T.postes - 0.05, T.rollizos - 0.05, Wap(AP.posteLocal), 'POSTE', GOLD2, -150, -300);
  callout(t, T.rollizos - 0.05, T.virotillos - 0.2, Wap(AP.rollizoLocal), 'ROLLIZO', GOLD2, 160, -300);
  callout(t, T.virotillos + 0.4, T.telescopicos - 0.1, Wap(AP.virotilloLocal), 'VIROTILLO', GOLD2, -250, -280);
  const P = PUN[1];
  callout(t, T.tubo - 0.05, T.prisionero - 0.2, W(P.G, P.outerLocal), 'TUBO EXTERIOR', CYAN2, -220, 220);
  callout(t, T.otro - 0.05, T.prisionero - 0.2, W(P.G, P.innerLocal), 'TUBO INTERIOR', CYAN2, -200, -240);
  callout(t, T.prisionero - 0.05, T.tuerca - 0.15, W(P.G, P.pinLocal), 'PRISIONERO', CYAN2, -230, -260);
  callout(t, T.tuerca - 0.05, T.inclinado - 0.2, nutW(), 'TUERCA', CYAN2, -230, -260);
  transportador(t);
  cota(t);
  const q1 = T.compartir - 0.2;
  card(560, 'A', 'EL CORTO (2 M)', win(t, T.cual - 0.05, q1));
  card(700, 'B', 'EL LARGO (3 M)', win(t, T.cual + 0.15, q1));
  card(840, 'C', 'IGUAL', win(t, T.cual + 0.35, q1));
  share(t);
  closing(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ fotograma (un solo pase: sin estelas ni desenfoque)
window.renderAt = async t => { update(t); renderer.render(scene, cam); await overlay(t); };
window.__T = () => T;
window.renderCover = () => window.renderAt(window.COVER_T ?? 6.6);
window.DBG = { scene, cam, THREE, update, get PUN() { return PUN; }, get AP() { return AP; }, get FF() { return FF; } };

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
  } catch (e) { window.failed = 'puntales: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
