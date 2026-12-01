// ---------------------------------------------------------------- «Lotería de Navidad»: LA HISTORIA (tiempos de la voz de Javi; ver PLAN.md)
// Todo pasa en el mismo teatro (21_stage.js). Cada pieza tiene su módulo con una función «…At(t, s)» que pone su estado; aquí se decide el estado
// de cada una en cada instante a partir de las palabras de la voz (K['palabra_frase'] = inicio de la palabra − 0,03 s).
let TT = {};
function buildTimes() { const k = (key, d = 0) => K[key] + d;
  TT = { end: END, todos: k('todos_1'), decimos: k('decimos_1'), ganarias: k('ganarias_1'), premios: k('premios_1'), perderias: k('perderias_1'), n1400: k('1400_1'), millones: k('millones_1'),
    cuanto: k('cuanto_2'), tu: k('tu_2'), decimo2: k('decimo_2'),
    bombo: k('bombo_3'), n100k: k('100000_3'), cada3: k('cada_3'), vende: k('vende_3'), n2050: k('2050_3'),
    de4: k('de_4'), n20: k('20_4'), n14: k('14_4'), vuelven: k('vuelven_4'), n6: k('6_4'), loterias: k('loterias_4'), estado: k('estado_4'),
    gordo: k('gordo_5'), n400k: k('400000_5'), por5: k('por_5'), pero5: k('pero_5'), hacienda: k('hacienda_5'), n72k: k('72000_5'),
    toca: k('toca_6'), n100k6: k('100000_6'), con6: k('con_6'), ano: k('ano_6'), tardarias: k('tardarias_6'), anos: k('anos_6'),
    y7: k('y_7'), n85: k('85_7'), no7: k('no_7'), nada: k('nada_7'), ni: k('ni_7'), recuperan: k('recuperan_7'),
    cuanto8: k('cuanto_8'), media: k('media_8'), n13: k('13_8'), cada8: k('cada_8'), pero8: k('pero_8'), lleva: k('lleva_8'), otro: k('otro_8'),
    manda: k('mandaselo_9'), bar: k('bar_9') };
  // cortes de cámara (bajo un fundido a negro corto): a las copias, a la mesa de las monedas y de vuelta a la montaña
  TT.c1 = TT.n2050 - 0.14; TT.c2 = TT.de4 - 0.2; TT.c4 = TT.cuanto8 - 0.22; TT.c3 = TT.manda - 0.22; TT.c5 = TT.gordo - 0.2; }
async function buildScene() { buildTimes();
  const G = new THREE.Group(); scene.add(G); S.G = G;
  S.stage = buildStage(G);
  if (typeof buildBombo === 'function') S.bombo = buildBombo(G);
  if (typeof buildTickets === 'function') S.tickets = buildTickets(G);
  if (typeof buildCoins === 'function') S.coins = buildCoins(G);
  if (typeof buildCrowd === 'function') S.crowd = buildCrowd(G);
  S.cal = buildCalendar(G);
  S.count = neonSign(6.4, 1.3); S.count.position.set(0, STG.H - 1.25, STG.Z0 + 1.6); G.add(S.count);   // el contador grande, colgado sobre el escenario
  S.count2 = neonSign(1.6, 0.42); G.add(S.count2); S.count2.visible = false;                         // el contador pequeño, junto a lo que se mira de cerca
  S.tags = Array.from({ length: 4 }, () => { const t = tagMake(); G.add(t); t.visible = false; return t; });
  // «85 DE CADA 100» en 3D (sale del suelo detrás de la cuadrícula)
  S.t85 = text3('85', 0.5, 0.12, text3Mats('#ffd28a', 1.6)); S.t100 = text3('DE CADA 100', 0.12, 0.05, text3Mats('#ffd28a', 1.6)); G.add(S.t85, S.t100); S.t85.visible = S.t100.visible = false;
}
// ---- fondo y luces
const BG = { stage: { top: '#0c0605', bot: '#020101', halo: '#3c1209', haloK: 0.5, haloW: 3, env: 0.5 }, dark: { top: '#000000', bot: '#000000', halo: '#000000', haloK: 0, haloW: 4, env: 0.15 } };
const RIG = { stage: { key: ['#ffe2bd', 26, [-0.45, 0.95, 0.55]], rim: ['#ffb070', 14, [0.7, 0.5, -0.9]], fill: ['#8fa6c8', 0.12, [0.3, -0.2, 1]], hemi: ['#4a3028', '#050302', 0.12] },
  // «hero»: como «stage» pero con la luz concentrada en la pieza (tamaño pequeño = el fondo queda en penumbra)
  hero: { ref: 1, key: ['#ffe2bd', 26, [-0.45, 0.95, 0.55]], rim: ['#ffb070', 14, [0.7, 0.5, -0.9]], fill: ['#8fa6c8', 0.12, [0.3, -0.2, 1]], hemi: ['#4a3028', '#050302', 0.05] },
  close: { ref: 0.15, key: ['#ffe8cc', 5, [-0.5, 0.85, 0.7]], rim: ['#ffb070', 5, [0.7, 0.4, -0.9]], fill: ['#9fb4d8', 0.2, [0.3, -0.3, 1]], hemi: ['#4a3028', '#050302', 0.12] } };
const labOf = t => { const L0 = window.LAB || {}; return L0.seq ? (L0.seq[Math.round(t)] || {}) : L0; };
const ramp = (t, a, b) => eio(seg(t, a, b));
// mezcla de dos juegos de luces (A → B, k = 0–1); A y B: [centro, tamaño, RIG] (del vídeo del chip)
const _RGS = [0, 1, 2, 3].map(() => ({ c: new THREE.Color(), g: new THREE.Color(), i: 0, p: new THREE.Vector3(), q: new THREE.Vector3(), d: 0 })), _RGN = ['key', 'rim', 'fill', 'hemi'];
function rigMix(A, B, k) { if (k <= 0.001) return lightRig(...A); if (k >= 0.999) return lightRig(...B);
  lightRig(...A); _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; o.c.copy(l.color); o.i = l.intensity; o.p.copy(l.position); if (l.target) o.q.copy(l.target.position); o.d = l.distance || 0; if (l.groundColor) o.g.copy(l.groundColor); });
  const sc = S.L.key.shadow.camera, n0 = sc.near, f0 = sc.far; lightRig(...B);
  _RGN.forEach((n, j) => { const l = S.L[n], o = _RGS[j]; l.color.lerpColors(o.c, l.color.clone(), k); l.intensity = lerp(o.i, l.intensity, k); l.position.lerpVectors(o.p, l.position.clone(), k);
    if (l.target) l.target.position.lerpVectors(o.q, l.target.position.clone(), k); if (o.d && l.distance) l.distance = lerp(o.d, l.distance, k); if (l.groundColor) l.groundColor.lerpColors(o.g, l.groundColor.clone(), k); });
  sc.near = lerp(n0, sc.near, k); sc.far = lerp(f0, sc.far, k); }
// (el estado de cada pieza en cada segundo y stageAt están en 32_beats.js)
// ---- el laboratorio (fotogramas sueltos con window.LAB = { seq: { segundo: { show, cam, bg, rig: [cx, cy, cz, r, 'stage'|'close'], count: [texto, color, sub], tags: [...], bombo: {...}, ticket: {...}, coins: {...}, crowd: {...} } } })
function stageLab(t, st, L) {
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize(); bgSet(BG[L.bg || 'stage']);
  if (L.rig) lightRig(_v(L.rig[0], L.rig[1], L.rig[2]), L.rig[3], RIG[L.rig[4] || 'stage']); else lightRig(st.l, Math.max(0.3, st.p.distanceTo(st.l) * 0.6), RIG.stage);
  stageLook(L.cones ?? 1, L.lights ?? 1); S.stage.visible = L.stage !== false;
  const on = n => (L.show === n || (Array.isArray(L.show) && L.show.includes(n)) || L.show === 'all');
  if (S.bombo) { S.bombo.visible = on('bombo'); if (S.bombo.visible) bomboAt(t, L.bombo || {}); }
  if (S.tickets) { S.tickets.visible = on('ticket'); if (S.tickets.visible) ticketsAt(t, L.ticket || {}); }
  if (S.coins) { S.coins.visible = on('coins'); if (S.coins.visible) coinsAt(t, L.coins || {}); }
  if (S.crowd) { S.crowd.visible = on('crowd'); if (S.crowd.visible) crowdAt(t, L.crowd || {}); }
  S.cal.visible = on('cal'); if (S.cal.visible) calAt(t, L.cal || {});
  S.count2.visible = !!L.count2; if (L.count2) { neonDraw(S.count2, L.count2[0], L.count2[1] || '#ffd28a', L.count2[2] || ''); if (L.count2Cam) camSign(S.count2, ...L.count2Cam, 1.6); else { S.count2.position.set(...L.count2At); S.count2.scale.setScalar(L.count2S || 1); } S.count2.quaternion.copy(cam.quaternion); }
  S.count.visible = !!L.count; if (L.count) { neonDraw(S.count, L.count[0], L.count[1] || '#ffd28a', L.count[2] || ''); if (L.countAt) S.count.position.set(...L.countAt); S.count.scale.setScalar(L.countS || 1); }
  S.tags.forEach((tg, i) => { const o = (L.tags || [])[i]; if (!o) { tg.visible = false; return; } tagAt(tg, { ...o, anchor: _v(...o.anchor), at: _v(...o.at) }); });
  txt3Lab(L.txt3); S.t85.visible = S.t100.visible = false;
}
// texto 3D del laboratorio: L.txt3 = [{ s, at: [x, y, z], size, depth, col, k, rx, ry, face }] (face: de cara a la cámara)
const _T3 = {};
function txt3Lab(list) { for (const k in _T3) _T3[k].visible = false; if (!list) return;
  for (const o of list) { const key = o.s + '|' + (o.size || 0.3) + '|' + (o.depth || 0.06) + '|' + (o.col || '#ffd28a') + '|' + (o.k ?? 1.6);
    let m = _T3[key]; if (!m) { m = text3(o.s, o.size || 0.3, o.depth || 0.06, text3Mats(o.col || '#ffd28a', o.k ?? 1.6)); S.G.add(m); _T3[key] = m; }
    m.visible = true; m.position.set(...o.at); if (o.face) m.quaternion.copy(cam.quaternion); else m.rotation.set(o.rx || 0, o.ry || 0, 0); } }
// pone un letrero delante de la cámara: a «ang» grados por encima del centro, a «dist» metros, ocupando «wf» del ancho del encuadre (w: ancho del letrero)
const _csD = new THREE.Vector3(), _csU = new THREE.Vector3();
function camSign(m, ang, dist, wf, w) { _csD.set(0, 0, -1).applyQuaternion(cam.quaternion); _csU.set(0, 1, 0).applyQuaternion(cam.quaternion);
  m.position.copy(cam.position).addScaledVector(_csD, dist).addScaledVector(_csU, Math.tan(ang * D2) * dist);
  m.scale.setScalar(wf * 2 * dist * Math.tan(cam.fov * D2 / 2) * cam.aspect / w); }
