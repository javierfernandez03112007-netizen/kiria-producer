// ---------------------------------------------------------------- «Así funciona: el chip»: LA HISTORIA (tiempos de la voz de Javi; ver PLAN.md)
// Zonas: FÁBRICA (y = −50: la máquina, la sala, la cámara de vacío; el móvil y la arena aparecen DENTRO de la cámara de vacío, en su centro F, para que
// las gotas se conviertan en el móvil sin corte), ESPEJOS (y = −200, 26_mirrors.js), CHIP (y = −150, 25_chip.js). Cambios de zona: un destello de luz
// (plasma → espejos), el propio haz (espejos → oblea) y un fundido a oscuro (uña → la máquina que se monta).
let TT = {};
const FW = new THREE.Vector3(-1.5, 1.45 - 50, 0.55);   // F: centro de la cámara de vacío (mundo) = sitio del móvil y de la arena
function buildTimes() { const k = (key, d = 0) => K[key] + d;
  TT = { end: END, euros: k('euros_1'), maquina: k('maquina_1'), dispara: k('dispara_1'), n50: k('50000_1'), gotas: k('gotas_1'), segundo: k('segundo_1'),
    sin: k('sin_2'), chip: k('chip_2'), movil: k('movil_2'), final: k('final_2'), empresa2: k('empresa_2'),
    todo: k('todo_3'), arena: k('arena_3'), silicio: k('silicio_3'), crece: k('crece_3'), cristal: k('cristal_3'), corta: k('corta_3'), obleas: k('obleas_3'),
    dentro: k('dentro_4'), disparo: k('disparo_4'), aplasta: k('aplasta_4'), otro: k('otro_4'), convierte: k('convierte_4'), plasma: k('plasma_4'),
    luz: k('luz_5'), rebota: k('rebota_5'), espejos: k('espejos_5'), lisos: k('lisos_5'), tamano: k('tamano_5'), alemania: k('alemania_5'), bulto: k('bulto_5'), decima: k('decima_5'),
    dibuja: k('dibuja_6'), circuito: k('circuito_6'), capa: k('capa_6'), miles: k('miles_6'), transistores: k('transistores_6'), una: k('una_6', 0), una2: k('una_6'),
    porque: k('por_7'), empresa7: k('empresa_7'), n30: k('30_7'), anos: k('anos_7'), trabajo: k('trabajo_7'), maquina7: k('maquina_7'), viaja: k('viaja_7'), n250: k('250_7'), cajas: k('cajas_7'),
    manda: k('mandaselo_8') };
  // las tres zonas y sus cortes
  TT.Z2 = TT.luz + 0.15; TT.Z3 = TT.dibuja - 0.25; TT.Z4 = TT.porque - 0.2;
  TT.una2 = WORDS.filter(w => w.li === 6).slice(-1)[0].start - 0.03;        // «uña» (la última palabra de la frase 6; «una» y «uña» se normalizan igual)
  TT.d0 = TT.miles - 0.07; TT.d1 = TT.d0 + 1.1; TT.r0 = TT.una2 - 0.98; TT.r1 = TT.una2 + 0.07; }   // bajada a los transistores y subida a la uña (25_chip.js)
async function buildScene() { buildTimes();
  const G = new THREE.Group(); scene.add(G); S.G = G;
  S.fab = new THREE.Group(); G.add(S.fab); S.fab.position.set(0, -50, 0); S.mach = buildMachine(); S.fab.add(S.mach); S.room = buildCleanroom(); S.fab.add(S.room);
  buildChamber(S.fab); EUV.fadeMats = []; EUV.G.traverse(o => { if (o.isMesh && o.material && !o.material.blending) {} });
  S.price = neonSign(2.6, 0.5); S.price.position.set(-0.85, 3.3, 1.05); S.price.scale.setScalar(0.82); S.fab.add(S.price);
  S.dropSign = neonSign(0.2, 0.06); S.dropSign.position.set(0.06, 0.13, 0.16); EUV.G.add(S.dropSign);
  buildCrates(S.fab); S.phoneBig = buildPhone(); S.phoneBig.position.set(1.5, 1.4, 0.4); S.phoneBig.visible = false; S.fab.add(S.phoneBig);
  S.phone = buildPhone(); S.phone.position.copy(FW); G.add(S.phone);
  S.studio = new THREE.Group(); S.studio.position.copy(FW); G.add(S.studio); buildSilicon(S.studio);
  S.lab = new THREE.Group(); G.add(S.lab); buildChip(S.lab);
  S.optics = new THREE.Group(); G.add(S.optics); if (typeof buildMirrors === 'function') buildMirrors(S.optics);
  // las gotas que forman el móvil (puntos brillantes que van del chorro a la superficie del móvil)
  { const n = 900, geo = new THREE.BufferGeometry(), R = rng(8); S.morph = { n, a: [], b: [] }; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < n; i++) { S.morph.a.push([(R() - 0.5) * 0.004, 0.27 - R() * 0.6, (R() - 0.5) * 0.004]); const f = R() < 0.5 ? 1 : -1; S.morph.b.push([(R() - 0.5) * PH_W, (R() - 0.5) * PH_L, f * PH_T / 2]); }
    S.morphPts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex(), color: 0xd8c8ff, size: 0.006, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    S.morphPts.frustumCulled = false; S.morphPts.position.copy(FW); G.add(S.morphPts); }
  // materiales de la cámara de vacío que se desvanecen al aparecer el móvil
  EUV.fade = []; EUV.G.traverse(o => { if (o.isMesh && o !== S.dropSign) for (const m of [].concat(o.material)) if (m.blending !== THREE.AdditiveBlending && !EUV.fade.includes(m)) { m.transparent = true; EUV.fade.push(m); } });
}
// ---- fondos y luces de cada tramo
const BG = { phone: { top: '#0a0e1a', bot: '#020305', halo: '#1a2846', haloK: 0.65, haloW: 5, env: 0.7 } };
BG.sand = { top: '#120d08', bot: '#030202', halo: '#4a3216', haloK: 0.55, haloW: 4, env: 0.6 };
BG.melt = { top: '#180a04', bot: '#030101', halo: '#7a3410', haloK: 0.6, haloW: 3, env: 0.6 };
BG.wafer = { top: '#0a0c14', bot: '#020204', halo: '#2a3048', haloK: 0.6, haloW: 4, env: 0.8 };
BG.vac = { top: '#08061a', bot: '#020106', halo: '#3a2370', haloK: 0.5, haloW: 4, env: 0.6 };
BG.mirrors = { top: '#06050f', bot: '#010103', halo: '#3a2470', haloK: 0.5, haloW: 4, env: 0.6 };
BG.chip = { top: '#07091a', bot: '#020208', halo: '#2a1f5a', haloK: 0.6, haloW: 4, env: 0.8 };
BG.fab = { top: '#140e07', bot: '#040302', halo: '#6a4514', haloK: 0.45, haloW: 3, env: 0.4, fog: ['#1a1209', 0.05] };
BG.dark = { top: '#000000', bot: '#000000', halo: '#000000', haloK: 0, haloW: 4, env: 0.2 };
const RIG = { chip: { ref: 0.12, key: ['#fff4ea', 4, [-0.5, 0.9, 0.5]], rim: ['#9a7cff', 6, [0.6, 0.4, -0.9]], fill: ['#9fb4d8', 0.2, [0.3, -0.3, 1]], hemi: ['#4a4a78', '#050505', 0.12] },
  mirrors: { ref: 0.12, key: ['#e8e4ff', 4, [-0.5, 0.9, 0.5]], rim: ['#8a63ff', 7, [0.6, 0.4, -0.9]], fill: ['#9fb4d8', 0.15, [0.3, -0.3, 1]], hemi: ['#3a3260', '#050505', 0.1] },
  sand: { ref: 0.1, key: ['#fff1dc', 2.2, [-0.5, 0.8, 0.6]], rim: ['#ffd9a8', 3, [0.6, 0.3, -0.9]], fill: ['#8fa6c8', 0.15, [0.3, -0.2, 1]], hemi: ['#3a4660', '#050505', 0.1] },
  melt: { ref: 0.6, key: ['#fff1dc', 5, [-0.5, 0.8, 0.6]], rim: ['#ffb070', 8, [0.6, 0.3, -0.9]], fill: ['#8fa6c8', 0.15, [0.3, -0.2, 1]], hemi: ['#3a3040', '#050505', 0.1] },
  wafer: { ref: 0.6, key: ['#f2f6ff', 7, [-0.5, 0.8, 0.7]], rim: ['#9ab8ff', 10, [0.6, 0.4, -0.9]], fill: ['#8fa6c8', 0.2, [0.3, -0.2, 1]], hemi: ['#3a4660', '#050505', 0.12] },
  vac: { ref: 0.12, key: ['#efe8ff', 2.5, [-0.4, 0.8, 0.6]], rim: ['#8a63ff', 5, [0.6, 0.3, -0.9]], fill: ['#8fa6c8', 0.1, [0.3, -0.2, 1]], hemi: ['#2a2450', '#050505', 0.08] },
  fab: { key: ['#ffd9a0', 26, [-0.5, 1.0, 0.6]], rim: ['#9ec0ff', 14, [0.8, 0.5, -0.8]], fill: ['#ffcc80', 0.1, [0.2, 0.6, 1]], hemi: ['#ffc880', '#1a1206', 0.04] },
  phone: { ref: 0.12, key: ['#fff4e8', 6, [-0.6, 0.7, 0.9]], rim: ['#bcd4ff', 5, [0.7, 0.4, -0.9]], fill: ['#9fb4d8', 0.25, [0.3, -0.4, 1]], hemi: ['#4a5a78', '#050505', 0.15] } };
const labOf = t => { const L0 = window.LAB || {}; return L0.seq ? (L0.seq[Math.round(t)] || {}) : L0; };
// ---- el estado de la escena en el segundo t (lo mismo que se puede forzar con window.LAB en el laboratorio)
const ramp = (t, a, b) => eio(seg(t, a, b));
// mezcla de dos juegos de luces (A → B, k = 0–1): cada luz pasa poco a poco de su sitio, color e intensidad en A a los de B. A y B: [centro, tamaño, RIG]
const _RGS = [0, 1, 2, 3].map(() => ({ c: new THREE.Color(), g: new THREE.Color(), i: 0, p: new THREE.Vector3(), q: new THREE.Vector3(), d: 0 })), _RGN = ['key', 'rim', 'fill', 'hemi'];
function rigMix(A, B, k) { if (k <= 0.001) return lightRig(...A); if (k >= 0.999) return lightRig(...B);
  lightRig(...A); _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; o.c.copy(l.color); o.i = l.intensity; o.p.copy(l.position); if (l.target) o.q.copy(l.target.position); o.d = l.distance || 0; if (l.groundColor) o.g.copy(l.groundColor); });
  const sc = S.L.key.shadow.camera, n0 = sc.near, f0 = sc.far; lightRig(...B);
  _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; l.color.lerpColors(o.c, l.color.clone(), k); l.intensity = lerp(o.i, l.intensity, k); l.position.lerpVectors(o.p, l.position.clone(), k);
    if (l.target) l.target.position.lerpVectors(o.q, l.target.position.clone(), k); if (o.d && l.distance) l.distance = lerp(o.d, l.distance, k); if (l.groundColor) l.groundColor.lerpColors(o.g, l.groundColor.clone(), k); });
  sc.near = lerp(n0, sc.near, k); sc.far = lerp(f0, sc.far, k); }
function stateAt(t) { const T = TT, s = {};
  if (t < T.Z2) {   // zona 1: fábrica, cámara de vacío, móvil, arena, lingote, oblea, cámara lenta
    s.price = eo(seg(t, 0.0, T.euros + 0.1)); s.lamps = 0.15 + 0.85 * ramp(t, T.maquina - 0.1, T.maquina + 0.4);
    s.drop50 = bump(t, T.n50 - 0.1, T.sin + 0.1, 0.35, 0.35);
    s.morph = seg(t, T.segundo + 0.15, T.sin + 0.75);                              // las gotas forman el móvil
    // de la cámara de vacío al estudio del móvil: la luz del plasma se apaga, las gotas brillan en la oscuridad y forman el móvil, y se enciende el estudio.
    // El cambio de sitio va en el momento oscuro (la pausa entre las frases 1 y 2): no se ve ningún corte
    s.dk = bump(t, T.segundo + 0.05, T.sin - 0.05, 0.35, 0.45); const sw = 0.5 * (T.segundo + 0.4 + T.sin - 0.05);
    s.vacFade = t < sw ? 1 : ramp(t, T.dentro - 0.45, T.dentro + 0.25);           // la cámara de vacío se va (a oscuras) y vuelve
    s.phoneOn = t > T.segundo + 0.35 && t < T.silicio; s.phoneK = eio(seg(t, T.segundo + 0.35, T.sin + 0.75));
    s.phone = { ry: Math.PI * ramp(t, T.chip - 0.1, T.movil + 0.6), screen: 1 - ramp(t, T.final, T.final + 0.6), xray: ramp(t, T.movil + 0.1, T.final + 0.4), glow: ramp(t, T.final - 0.1, T.final + 0.4) * (1 - ramp(t, T.arena - 0.2, T.arena + 0.4)) };
    // el crisol aparece a la vez que la mesa se desvanece; la semilla baja colgada de su varilla antes de que crezca el lingote; unos hilos cortan el lingote
    s.sil = { fall: seg(t, T.todo - 0.05, T.arena + 0.55), melt: seg(t, T.silicio - 0.05, T.silicio + 0.85), scale: lerp(0.18, 1, ramp(t, T.silicio + 0.1, T.crece - 0.05)) * (t > T.silicio - 0.2 ? 1 : 0),
      cr: ramp(t, T.silicio - 0.2, T.silicio + 0.3), seed: seg(t, T.silicio - 0.05, T.crece - 0.2),
      grow: seg(t, T.crece - 0.2, T.cristal + 0.45), cool: seg(t, T.cristal + 0.1, T.corta + 0.3), tilt: seg(t, T.cristal + 0.4, T.corta + 0.15), cut: seg(t, T.corta + 0.15, T.obleas + 0.45), pick: seg(t, T.obleas + 0.2, T.dentro + 0.55), on: t < T.dentro + 0.6 };
    s.slow = t > T.dentro - 0.45 ? { fall: seg(t, T.dentro - 0.2, T.disparo + 0.35), l1: seg(t, T.disparo + 0.1, T.disparo + 0.55), flat: seg(t, T.disparo + 0.45, T.aplasta + 0.75), l2: seg(t, T.otro, T.otro + 0.45), plasma: seg(t, T.otro + 0.35, T.plasma + 0.2) } : null;
    s.where = t < sw || t > T.dentro - 0.45 ? 'fab' : 'studio'; }
  else if (t < T.Z3) { s.where = 'mirrors'; s.mir = { beam: seg(t, T.luz - 0.23, T.lisos + 0.36), germany: win(t, T.tamano - 0.37, 1.6), bump: win(t, T.bulto - 0.19, 1.7) }; }   // tiempos del módulo de los espejos (26_mirrors.js)
  else if (t < T.Z4) { s.where = 'chip'; let city = 0, finger = 0;
    if (t >= T.d0 && t < T.d1 && typeof chpDive === 'function') city = chpDive((t - T.d0) / (T.d1 - T.d0)).city; else if (t >= T.d1 && t < T.r0) city = 1;
    else if (t >= T.r0 && t < T.r1 && typeof chpRise === 'function') { const R = chpRise((t - T.r0) / (T.r1 - T.r0)); city = R.city; finger = R.finger; } else if (t >= T.r1) finger = 1;
    s.chip = { beam: bump(t, T.Z3, T.capa + 1.0, 0.3, 0.4), layers: 6 * seg(t, T.Z3 + 0.15, T.d0 - 0.05), city, finger }; }
  else { s.where = 'fab2'; s.build = seg(t, T.Z4 + 0.2, T.trabajo + 0.45); s.years = Math.round(30 * eo(seg(t, T.n30 - 0.5, T.anos + 0.3)));
    s.pack = seg(t, T.maquina7 - 0.1, T.n250 + 0.3); s.count = 250 * eo(seg(t, T.viaja - 0.2, T.cajas + 0.1)); s.gather = seg(t, T.manda - 0.15, T.manda + 1.3); s.big = seg(t, T.manda + 0.2, T.manda + 1.4);
    s.dark = 1 - ramp(t, T.Z4, T.Z4 + 0.6); }
  return s; }
function stageAt(t, st) { NOW = t; const L = window.LAB ? labOf(t) : null; if (L && L.show) return stageLab(t, st, L); const s = stateAt(t), T = TT, w = s.where;
  const zone1 = w === 'fab' || w === 'studio', fab = w === 'fab' || w === 'fab2';
  S.fab.visible = zone1 || w === 'fab2'; S.mach.visible = (w === 'fab' && !s.slow) || w === 'fab2'; S.room.visible = S.mach.visible;   // en la cámara lenta solo se ve la cámara de vacío S.price.visible = w === 'fab' && t < T.n50 + 0.6;
  S.optics.visible = w === 'mirrors'; S.lab.visible = w === 'chip';
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize();
  if (zone1) {
    S.price.position.set(-0.85, 3.3, 1.05); S.price.scale.setScalar(0.82); neonDraw(S.price, euro(350000000 * (s.price ?? 1)) + ' €', '#ffcf7a'); S.mach.userData.lamps.forEach(m => { m.emissiveIntensity = 2.2 * s.lamps; });
    machineAssembly(S.mach, 1, 0); cratesAt(t, { count: 0 }); S.phoneBig.visible = false;
    // cámara de vacío: rápido (frase 1), se desvanece (móvil, arena), vuelve con la cámara lenta (frase 4)
    EUV.G.visible = s.vacFade > 0.01; EUV.fade.forEach(m => { m.opacity = s.vacFade; m.depthWrite = s.vacFade > 0.98; });
    const dk = s.dk || 0; EUV.keyL.intensity = 0.9 * (1 - dk); EUV.fade.forEach(m => { if (m.userData.e0 === undefined) m.userData.e0 = m.envMapIntensity; m.envMapIntensity = m.userData.e0 * (1 - dk); });
    if (s.slow) euvSlow(s.slow); else euvFast(t, (1 - s.morph) * (1 - dk)); if (s.morph > 0) EUV.streaks.visible = false;
    S.dropSign.visible = s.drop50 > 0.01; if (S.dropSign.visible) { neonDraw(S.dropSign, '50.000 gotas / s', '#c9b2ff'); S.dropSign.material.opacity = s.drop50 * (1 - dk); }
    // las gotas forman el móvil
    S.morphPts.visible = s.morph > 0.001 && s.morph < 0.999; if (S.morphPts.visible) { const a = S.morphPts.geometry.attributes.position, u = eio(s.morph);
      for (let i = 0; i < S.morph.n; i++) { const A = S.morph.a[i], B = S.morph.b[i], ph = ((i * 0.37) % 1) * 0.6, k = eio(clamp((s.morph - ph * 0.4) / 0.6)); a.setXYZ(i, lerp(A[0], B[0], k), lerp(A[1] - t * 0.0, B[1], k), lerp(A[2], B[2], k)); }
      a.needsUpdate = true; S.morphPts.material.opacity = Math.sin(Math.PI * clamp(s.morph)); }
    S.phone.visible = s.phoneOn; if (s.phoneOn) { S.phone.scale.setScalar(Math.max(0.001, 0.2 + 0.8 * s.phoneK)); S.phone.rotation.set(0, s.phone.ry, 0); phoneState(S.phone, s.phone);
      S.phone.position.copy(FW); S.phone.position.y += 0.16 * ramp(t, T.todo + 0.35, T.arena + 0.35); }      // al caer la arena, el móvil se aparta hacia arriba y sale del cuadro
    S.studio.visible = w === 'studio' || (s.sil.on && t > T.todo); siliconAt(t, s.sil);
    // fondo y luces del tramo
    // (entre tramos, fondo y luces se mezclan poco a poco: nunca cambian de un fotograma al siguiente)
    const RF = [_v(-0.5, -48.6, 0.4), 3.5, RIG.fab], RP = [FW, 0.12, RIG.phone], RS = [_v(FW.x, FW.y - 0.12, FW.z), 0.1, RIG.sand], RM = [_v(FW.x, FW.y + 0.2, FW.z), 0.6, RIG.melt],
      RW = [_v(FW.x, FW.y + 0.45, FW.z + 0.4), 0.6, RIG.wafer], RV = [FW, 0.12, RIG.vac];
    if (w === 'fab' && !s.slow) { bgSet(BG.fab); lightRig(...RF); }
    else if (s.slow) { const kv = ramp(t, T.dentro - 0.45, T.dentro + 0.25); bgMix(BG.wafer, BG.vac, kv); rigMix(RW, RV, kv); }
    else if (t < T.todo - 0.15) { bgSet(BG.phone); lightRig(...RP); }
    else if (t < T.silicio - 0.2) { bgMix(BG.phone, BG.sand, ramp(t, T.todo, T.arena)); rigMix(RP, RS, ramp(t, T.todo - 0.15, T.todo + 0.5)); }
    else if (t < T.corta - 0.2) { bgMix(BG.sand, BG.melt, ramp(t, T.silicio - 0.2, T.crece)); rigMix(RS, RM, ramp(t, T.silicio - 0.2, T.silicio + 0.6)); }
    else { bgMix(BG.melt, BG.wafer, ramp(t, T.corta - 0.2, T.obleas + 0.4)); rigMix(RM, RW, ramp(t, T.corta - 0.2, T.corta + 0.4)); }
    // el momento oscuro entre la cámara de vacío y el estudio del móvil
    if (dk > 0.001) { const f = 1 - dk, U = S.bgU; U.top.value.multiplyScalar(f); U.bot.value.multiplyScalar(f); U.halo.value.multiplyScalar(f); S.fog.color.multiplyScalar(f); scene.environmentIntensity *= f;
      for (const n of ['key', 'rim', 'fill', 'hemi']) S.L[n].intensity *= f; }
  } else if (w === 'mirrors') { bgSet(BG.mirrors); lightRig(st.l, 0.8, RIG.mirrors); if (typeof mirrorsAt === 'function') mirrorsAt(t, s.mir); }
  else if (w === 'chip') { bgSet(BG.chip); lightRig(st.l, 0.06, RIG.chip); chipAt(t, s.chip); }
  else { // la máquina se monta (30 años) y viaja en 250 cajas; las cajas forman el móvil
    bgMix(BG.fab, BG.dark, s.dark); lightRig(_v(1.2, -48.6, 0), 3.5, RIG.fab); S.L.key.intensity *= 1 - s.dark; S.L.rim.intensity *= 1 - s.dark;
    EUV.G.visible = false; S.phone.visible = false; S.studio.visible = false; S.morphPts.visible = false; S.dropSign.visible = false;
    machineAssembly(S.mach, s.build, s.pack); cratesAt(t, { count: s.count, gather: s.gather }, _v(1.5, 1.4, 0.4));
    S.phoneBig.visible = s.big > 0.001; S.phoneBig.scale.setScalar(18 * Math.max(0.001, eio(s.big))); if (S.phoneBig.visible) phoneState(S.phoneBig, { screen: 1 });
    S.price.visible = t > T.n30 - 0.6 && t < T.manda; S.price.position.set(1.4, 3.75, 1.2); S.price.scale.setScalar(1.25); if (S.price.visible) neonDraw(S.price, t < T.maquina7 ? (s.years < 30 ? s.years + ' AÑOS' : 'CASI 30 AÑOS') : Math.round(s.count) + ' CAJAS', '#ffcf7a');
    S.mach.userData.lamps.forEach(m => { m.emissiveIntensity = 2.2 * s.build; }); }
}
// el laboratorio (fotogramas sueltos con window.LAB): como antes
function stageLab(t, st, L) { const where = L.show || 'phone';
  S.fab.visible = where === 'fab'; S.mach.visible = where === 'fab'; S.room.visible = where === 'fab'; S.optics.visible = where === 'mirrors'; S.lab.visible = where === 'chip';
  S.phone.visible = where === 'phone' && L.phoneOn !== false; S.studio.visible = where === 'phone'; S.morphPts.visible = false; S.dropSign.visible = false; S.phoneBig.visible = false;
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize(); bgSet(BG[L.bg || (where === 'phone' ? 'phone' : where)] || BG.phone);
  if (where === 'phone') { siliconAt(t, L.sil || {}); const ph = L.phone || {}; S.phone.rotation.set(ph.rx || 0, ph.ry || 0, ph.rz || 0); phoneState(S.phone, { screen: ph.screen ?? 1, xray: ph.xray ?? 0, glow: ph.glow ?? 0 }); }
  if (where === 'chip') chipAt(t, L.chip || {}); if (where === 'mirrors' && typeof mirrorsAt === 'function') mirrorsAt(t, L.mir || {});
  if (where === 'fab') { EUV.G.visible = true; EUV.fade.forEach(m => { m.opacity = 1; }); if (L.slow) euvSlow(L.slow); else euvFast(t, L.glow ?? 1); neonDraw(S.price, euro(350000000 * (L.price ?? 1)) + ' €', '#ffcf7a');
    S.mach.userData.lamps.forEach(m => { m.emissiveIntensity = (L.lamps ?? 1) * 2.2; }); machineAssembly(S.mach, L.build ?? 1, L.pack ?? 0); cratesAt(t, { count: L.count ?? 0, gather: L.gather ?? 0 }, _v(1.5, 1.4, 0.4));
    const b = L.big ?? 0; S.phoneBig.visible = b > 0.001; S.phoneBig.scale.setScalar(18 * Math.max(0.001, eio(b))); if (S.phoneBig.visible) phoneState(S.phoneBig, { screen: 1 });
    lightRig(_v(1.5, 1.5, 0).add(S.fab.position), 3.5, RIG.fab); }
  else lightRig(L.rigC ? _v(...L.rigC) : _v(0, 0, 0), L.rigR ?? 0.12, RIG[L.rig || 'phone']); }
function fillAt(t) { return { k: 0, c: [0, 0, 0] }; }
