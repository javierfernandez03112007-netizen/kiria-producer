// ---------------------------------------------------------------- «Lotería de Navidad»: LOS TRAMOS (qué pasa en cada segundo; tiempos de la voz de Javi)
// B1 la montaña de décimos (0 – 7,7) · B2 tu décimo vuela hacia ti (7,7 – 10) · B3 el bombo (10 – 12,7) · B4 sale la bola y sus 2.050 copias
// (12,7 – c2) · B5 las monedas: 14 premios / 6 Estado (c2 – 21,7) · B6 el Gordo y Hacienda (21,7 – 27,5) · B7 el mar de bolas y los años
// (27,5 – 33) · B8 la cuadrícula: 85 de cada 100 (33 – 38,9) · B9 la respuesta: 13 de cada 20, y se los lleva otro (38,9 – c3) · B10 vuelta a la
// montaña (c3 – fin; el último fotograma es el primero, para que el vídeo se pueda ver en bucle).
// Transiciones (engine/REFERENCIAS.md): por oscuridad (bajan los focos del teatro; en los cortes c1, c2 y c3, fundido a negro corto) o montando
// piezas (la montaña se hunde y aparece el bombo; la mesa se va y sube el Gordo; el Gordo baja y sale el mar; el mar se recoge y caen los décimos).

const rampInt = (t, a, b) => t < a ? 0 : t < b ? (t - a) * (t - a) / (2 * (b - a)) : (b - a) / 2 + (t - b);   // ∫ de una rampa lineal 0→1
const bump4 = (t, a, b, c, d) => eio(seg(t, a, b)) * (1 - eio(seg(t, c, d)));                                    // 0 → 1 (a–b) … 1 → 0 (c–d)
const dip = (t, c, w = 0.17, h = 0.04) => ss(clamp((w - Math.abs(t - c)) / (w - h)));                         // fundido a negro centrado en c
const neonOn = (t, t0, d = 0.28) => { const u = (t - t0) / d; return u <= 0 ? 0 : u >= 1 ? 1 : u < 0.3 ? u / 0.3 : u < 0.45 ? 0.3 : u < 0.6 ? 1 : 0.75 + 0.25 * (u - 0.6) / 0.4; };   // se enciende con parpadeo
// la luz de los focos del teatro (1 = todo encendido): se baja para aislar lo que se mira (transiciones por oscuridad)
let LK = [];
function buildBeats() { const T = TT;
  LK = [[0, 1], [7.62, 1], [8.25, 0.15], [10.1, 0.15], [10.9, 1], [T.c1, 1], [T.c1 + 0.001, 0], [T.c2, 0], [T.c2 + 0.001, 0.38], [T.c5, 0.38], [T.c5 + 0.001, 0.9], [22.6, 1], [27.55, 1],
    [28.4, 0.25], [32.95, 0.25], [33.8, 0.8], [T.c4, 0.8], [T.c4 + 0.001, 0.3], [T.c3, 0.3], [T.c3 + 0.001, 1], [END, 1]];
  for (let i = 1; i < LK.length; i++) if (LK[i][0] <= LK[i - 1][0]) console.error('ERROR claves de luz desordenadas: ' + LK[i - 1][0].toFixed(2) + ' → ' + LK[i][0].toFixed(2));
  // tu décimo, tumbado en la ladera de delante de la montaña (de ahí sale volando en B2), y dónde se para delante de la cámara
  TT.heroA = tkMoundSpot(0.3, -1.05, 0.25); TT.heroB = { pos: [0, 2.0, 6.4], rot: [0.05, -0.12, 0.02], bend: 0.12 };
  // B9: sale de la cuadrícula (una casilla de delante, tumbado boca arriba) y se para encima de la mesita
  TT.heroC = { pos: [0.1, 0.25, 0.35], rot: [-1.2, Math.PI, 0.1] }; TT.heroD = { pos: [0, 1.12, 1.0], rot: [0.04, Math.PI + 0.1, -0.03], bend: 0.12 };
}
// el vuelo del décimo: curva (sube y viene), girando hasta quedar de cara, con aleteo del papel en el aire
const _hq0 = new THREE.Quaternion(), _hq1 = new THREE.Quaternion(), _he = new THREE.Euler(), _hp = new THREE.Vector3(), _hc = new THREE.Vector3(), _hb = new THREE.Vector3();
function heroPath(t, t0, t1, A, B, arc = 0.9) { const u = clamp((t - t0) / (t1 - t0)), e = eio(u);
  const P0 = _hp.set(...A.pos), P1 = _hb.set(...B.pos), C = _hc.copy(P0).lerp(P1, 0.4); C.y += arc;
  const x = (1 - e) ** 2 * P0.x + 2 * (1 - e) * e * C.x + e * e * P1.x, y = (1 - e) ** 2 * P0.y + 2 * (1 - e) * e * C.y + e * e * P1.y, z = (1 - e) ** 2 * P0.z + 2 * (1 - e) * e * C.z + e * e * P1.z;
  _hq0.setFromEuler(_he.set(...A.rot)).slerp(_hq1.setFromEuler(_he.set(...B.rot)), eio(clamp(u * 1.2)));
  const fl = Math.sin(Math.PI * u); _hq0.multiply(_hq1.setFromEuler(_he.set(0.55 * fl * Math.sin(t * 6.3), 0.35 * fl * Math.sin(t * 4.1 + 1), 0.45 * fl * Math.sin(t * 5.2 + 2))));
  _he.setFromQuaternion(_hq0); return { pos: [x, y, z], rot: [_he.x, _he.y, _he.z], bend: (B.bend ?? 0.12) + 0.35 * fl * Math.sin(t * 8.5) }; }

// ---- el estado de todo en el segundo t
function stateAt(t) { const T = TT, s = { tk: { hero: null }, bm: null, cal: null, co: null, cr: null, n1: null, n2: null, tags: [null, null, null, null], t3: null };
  const copiesOn = t >= T.c1 && t < T.c2, b10 = t >= T.c3, tk = s.tk;
  s.L = keyed(t, LK); s.bg = copiesOn ? 'dark' : 'stage'; s.stage = !copiesOn;

  // ---- B1 · la montaña de décimos (y B10, la vuelta al principio)
  if (t < 9.96 || b10) { tk.mountain = b10 ? 1 : 1 - ramp(t, 9.2, 9.95); tk.snow = b10 ? 1 : 1 - ramp(t, 9.05, 9.3);
    tk.gold = b10 ? 0 : bump4(t, T.ganarias - 0.15, T.premios + 0.35, T.perderias - 0.1, T.perderias + 0.5); tk.dim = b10 ? 0 : 0.5 * ramp(t, T.perderias, T.millones + 0.3); }
  if (t < 8.0) { const red = t >= T.perderias - 0.05;
    s.n1 = red ? { txt: euro(countTo(0, -1416550000, seg(t, T.perderias, T.millones + 0.25))) + ' €', col: '#ff3b30', sub: 'GANANDO TODOS LOS PREMIOS' }
      : { txt: euro(countTo(0, 205000000, seg(t, -0.15, T.decimos + 0.3))), col: '#ffd28a', sub: 'DÉCIMOS' };
    s.n1.op = (1 - ramp(t, 7.5, 7.9)) * (1 - 0.9 * dip(t, T.perderias - 0.06, 0.1, 0.03)); s.n1.pos = [0, 3.62, 3.0]; s.n1.sc = 0.282; }   // delante de la nieve de décimos (así ningún papel tapa una cifra)

  // ---- B2 · tu décimo sale de la montaña y vuela hacia ti; «• TU DÉCIMO · 20 €»; B3: se deshace en polvo de oro que entra en el bombo
  if (t >= 7.7 && t < 10.7) { const f = heroPath(t, 8.05, 9.3, T.heroA, T.heroB);
    tk.hero = { pos: f.pos, rot: f.rot, bend: f.bend, glow: 0.6 * ramp(t, 7.7, 8.1), dissolve: seg(t, 9.85, 10.65), dustTo: [0, 1.5, -1.6] };
    const H = _v(...f.pos), A = H.clone().add(_v(0.02, 0.0375, 0.002)), B = H.clone().add(_v(-0.02, 0.115, 0.01));
    s.tags[0] = { text: 'TU DÉCIMO', sub: '20 €', anchor: A, at: B, size: 0.032, k: seg(t, T.tu - 0.05, T.tu + 0.6), op: 1 - ramp(t, 9.8, 10.0) }; }

  // ---- B3–B4 · el bombo gira («100.000 NÚMEROS»), para, y sale la bola 07421 a la copa; B6 el Gordo sube; B7 el mar de 100.000 bolas
  const drumOn = t >= 9.96 && t < T.c1, gordo = bump4(t, T.c5, T.c5 + 0.8, 27.4, 27.9), sea = bump4(t, 27.72, 28.95, 32.85, 33.55);   // (el Gordo ya ha bajado cuando la ola llega a su sitio)
  if (drumOn || gordo > 0.001 || sea > 0.001) { const W = 2.4, sp = clamp((t - 10.2) / 0.7) - clamp((t - 12.45) / 0.7);
    s.bm = { drum: drumOn ? 1 : 0, spin: W * (rampInt(t, 10.2, 10.9) - rampInt(t, 12.45, 13.15)), flow: eio(clamp(sp)), glow: 0.35 * clamp(sp), out: clamp((t - 12.85) / 0.85), num: '07421',
      gordo, sea, gold: ramp(t, 28.5, 29.1), dim: 0.85 }; }
  if (t >= T.n100k - 0.15 && t < 12.9) s.n2 = { txt: euro(countTo(0, 100000, seg(t, T.n100k - 0.05, T.n100k + 0.55))), sub: 'NÚMEROS', op: neonOn(t, T.n100k - 0.12) * (1 - ramp(t, 12.55, 12.85)), pos: [0, 2.95, -1.6], sc: 1 };

  // ---- B4 · (corte c1) tu décimo en lo oscuro y detrás sus 2.050 copias
  if (copiesOn) { const ck = seg(t, T.n2050 - 0.05, T.n2050 + 1.4);
    tk.hero = { pos: [0, 1.0, -0.6], rot: [0.05, -0.12, 0.02], bend: 0.12, glow: 0.35 }; tk.copies = ck; tk.copiesAt = [0, 1.0, -0.6]; tk.copiesRot = [0.05, -0.12, 0.02];
    s.n2 = { txt: '×' + euro(1 + Math.round(2049 * eo(ck))), sub: 'DÉCIMOS CON TU NÚMERO', op: neonOn(t, T.n2050 - 0.08) * (1 - ramp(t, T.c2 - 0.2, T.c2 - 0.06)), pos: [0.035, 1.32, -1.1], sc: 0.21 }; }

  // ---- B5 · (corte c2) la mesita: tu décimo se convierte en 20 monedas; 14 a un lado («PREMIOS»), 6 al otro («LOTERÍAS (ESTADO)»)
  if (t >= T.c2 && t < T.c5) { const tb = 1, dis = seg(t, T.de4 + 0.05, T.n20 + 0.55);
    if (dis < 1) tk.hero = { pos: [0, 1.12, 1.0], rot: [0.04, 0.1, -0.03], bend: 0.1, glow: 0.3, dissolve: dis, dustTo: [0, 0.97, 1.0] };
    s.co = { table: tb, stack: seg(t, T.de4 + 0.15, T.n20 + 0.75), splitL: seg(t, T.n14 - 0.05, T.n14 + 0.5), splitR: seg(t, T.n6 - 0.05, T.n6 + 0.5), dim: 1 - tb };
    s.n2 = { txt: '20 €', sub: 'TU DÉCIMO', op: neonOn(t, T.n20 - 0.1) * (1 - ramp(t, 21.45, 21.75)), cam: [15, 0.6] };
    const op = 1 - ramp(t, 21.5, 21.8);
    s.tags[0] = { text: 'PREMIOS', sub: '14 €', anchor: _v(-0.08, 0.988, 1.0), at: _v(-0.1, 1.035, 1.0), size: 0.02, k: seg(t, T.n14 + 0.1, T.n14 + 0.8), op };
    s.tags[1] = { text: 'LOTERÍAS', sub: '6 € (ESTADO)', anchor: _v(0.08, 0.968, 1.0), at: _v(0.045, 1.0, 1.0), size: 0.02, k: seg(t, T.n6 + 0.15, T.loterias + 0.6), op, col: '#ff8a5c' }; }

  // ---- B6 · el Gordo: «400.000 €» por décimo… y «• HACIENDA (20 %) −72.000 €» (quedan 328.000)
  if (gordo > 0.001 && t >= T.c5 && t < 27.85) { const dn = seg(t, T.n72k - 0.05, T.n72k + 0.6);
    s.n2 = { txt: euro(dn > 0 ? countTo(400000, 328000, dn) : countTo(0, 400000, seg(t, T.n400k - 0.05, T.n400k + 0.7))) + ' €', sub: 'EL GORDO, POR DÉCIMO',
      op: neonOn(t, T.n400k - 0.12) * (1 - ramp(t, 27.4, 27.7)), cam: [14, 0.78] };
    s.tags[0] = { text: 'HACIENDA (20 %)', sub: '−72.000 €', anchor: _v(-0.045, 1.105, -0.37), at: _v(-0.2, 0.985, -0.3), size: 0.05,
      k: seg(t, T.hacienda - 0.05, T.hacienda + 0.5) * 0.8 + 0.2 * seg(t, T.n72k - 0.05, T.n72k + 0.3), op: 1 - ramp(t, 27.4, 27.7), col: '#ff5a4a' }; }

  // ---- B7 · «1 DE CADA 100.000» (la bola de oro) y «100.000 AÑOS» (hojas del calendario que se arrancan)
  if (sea > 0.001 && t >= 27.75 && t < 33.5) {
    if (t < T.con6 + 0.05) s.n2 = { txt: '1 DE CADA 100.000', sub: 'TOCA EL GORDO', op: neonOn(t, T.n100k6 - 0.12), cam: [14, 0.82] };
    else { const u = seg(t, T.con6 + 0.1, T.n100k6 + 3.0); s.n2 = { txt: euro(Math.max(1, Math.round(100000 * Math.pow(u, 2.2)))) + ' AÑOS', sub: 'CON UN DÉCIMO AL AÑO', op: 1 - ramp(t, 32.9, 33.25), cam: [16, 0.74] }; }
    s.cal = { k: seg(t, T.con6 + 0.05, T.anos + 0.35), from: [0.3, 0.05, 0.6], up: 0.32, op: 1 - ramp(t, 32.95, 33.4) }; }

  // ---- B8 · la cuadrícula de 100 décimos: «85 DE CADA 100» no ganan nada; los 15 que ganan algo se encienden
  if (t >= 33.0 && t < T.c4) { tk.grid = seg(t, 33.4, 34.6); tk.dead = seg(t, T.no7 - 0.05, T.nada + 0.4); tk.win = seg(t, T.ni - 0.05, T.recuperan + 0.6); tk.gridAt = [0, 0.002, 0];
    s.t3 = { y85: lerp(-0.75, 0.32, eo(seg(t, T.n85 - 0.12, T.n85 + 0.45))), y100: lerp(-0.45, 0.0, eo(seg(t, T.n85 + 0.1, T.n85 + 0.6))) }; }

  // ---- B9 · «¿Cuánto te devuelve tu décimo?»: sale de la cuadrícula, se vuelve 20 monedas, se deshacen 7 (quedan 13) y vuelan a otro del público
  if (t >= T.c4 && t < T.c3) { const f = heroPath(t, T.cuanto8 + 0.05, T.cuanto8 + 1.25, T.heroC, T.heroD, 0.35), dis = seg(t, T.media - 0.05, T.media + 0.7);
    if (dis < 1) tk.hero = { pos: f.pos, rot: f.rot, bend: f.bend, glow: 0.6, dissolve: dis, dustTo: [0, 0.97, 1.0] };
    const fly = seg(t, T.pero8 + 0.05, T.otro + 0.1);
    s.cr = { k: 0.22 + 0.78 * ramp(t, T.pero8 - 0.3, T.pero8 + 0.3), spot: seg(t, T.pero8, T.lleva + 0.1), cheer: seg(t, T.otro - 0.1, T.c3), who: [6, 9] };
    s.co = { table: 1, stack: seg(t, T.media + 0.05, T.n13 + 0.35), vanish: seg(t, T.n13 + 0.3, T.cada8 + 0.6), fly, target: s.cr };
    s.n2 = { txt: euro(countTo(20, 13, seg(t, T.n13 + 0.3, T.cada8 + 0.6))) + ' €', sub: 'DE MEDIA, POR DÉCIMO', op: neonOn(t, T.n13 - 0.15) * (1 - ramp(t, T.pero8 + 0.1, T.pero8 + 0.45)), cam: [15, 0.6] }; }

  // ---- B10 · (corte c3) vuelta a la montaña: el mismo plano del principio
  return s; }

// ---- las luces que siguen a lo que se mira (centro, tamaño, juego de luces) y el paso de un tramo a otro (rigMix)
function lightsAt(t, s) { const T = TT, mtn = [_v(0, 1.5, -2.2), 3, RIG.stage];
  if (t < 7.7 || t >= T.c3) return [mtn, mtn, 0];
  const hc = s.tk.hero ? _v(...s.tk.hero.pos) : _v(...T.heroB.pos), hero = [hc, 0.45, RIG.hero];
  if (t < 10.0) return [mtn, hero, ramp(t, 7.7, 8.6)];
  const drum = [_v(0, 1.5, -1.6), 1.2, RIG.stage];
  if (t < 12.7) return [[_v(...T.heroB.pos), 0.45, RIG.hero], drum, ramp(t, 10.0, 10.8)];
  const cup = [_v(0, 1.0, -0.62), 0.6, RIG.hero];
  if (t < T.c1) return [drum, cup, ramp(t, 12.8, 13.6)];
  const cop = [_v(0, 1.0, -0.6), 1.5, RIG.stage];
  if (t < T.c2) return [cop, cop, 0];
  const tab = [_v(0, 1.02, 1.0), 0.35, RIG.hero], gor = [_v(0, 1.1, -0.4), 0.7, RIG.stage];
  if (t < 24) return [tab, gor, t >= T.c5 ? 1 : 0];
  const seaHi = [_v(0.3, 0, 0.79), 1.5, RIG.stage];
  if (t < 30) return [gor, seaHi, ramp(t, 27.6, 28.6)];
  const grid = [_v(0, 0.2, -0.3), 1.6, RIG.stage];
  if (t < T.c4) return [seaHi, grid, ramp(t, 32.9, 33.8)];
  const tab2 = [_v(0, 1.02, 1.0), 0.35, RIG.hero], hall = [_v(-0.6, 0.2, 8.5), 2.5, RIG.stage];
  return [tab2, hall, ramp(t, T.pero8 + 0.3, T.lleva)]; }

// ---- fundido a negro en los cortes
function fillAt(t) { const T = TT; return { k: Math.max(dip(t, T.c1), dip(t, T.c2), dip(t, T.c5), dip(t, T.c4), dip(t, T.c3)), c: [0, 0, 0] }; }

// ---- poner un letrero de neón: en el mundo (pos, sc) o delante de la cámara (cam: [grados sobre el centro, ancho del encuadre, distancia])
function signSet(m, o, w, st) { if (!o || (o.op ?? 1) <= 0.004) { m.visible = false; return; } m.visible = true; neonDraw(m, o.txt, o.col || '#ffd28a', o.sub || ''); m.material.opacity = o.op ?? 1;
  if (o.cam) camSign(m, o.cam[0], o.cam[2] ?? st.p.distanceTo(st.l), o.cam[1], w); else { m.position.set(...o.pos); m.scale.setScalar(o.sc ?? 1); }
  m.quaternion.copy(cam.quaternion); }

function stageAt(t, st) { NOW = t; const L = window.LAB ? labOf(t) : null; if (L && L.show) return stageLab(t, st, L);
  const s = stateAt(t);
  S.bgU.fwd.value.copy(st.l).sub(st.p).normalize(); bgSet(BG[s.bg]);
  const [A, B, k] = lightsAt(t, s); rigMix(A, B, k); stageLook(1, s.L); S.stage.visible = s.stage;
  S.tickets.visible = true; ticketsAt(t, s.tk);
  if (S.bombo) { S.bombo.visible = !!s.bm; if (s.bm) bomboAt(t, s.bm); }
  if (S.coins) { S.coins.visible = !!s.co; if (s.co) coinsAt(t, s.co); }
  if (S.crowd) { S.crowd.visible = !!s.cr && s.cr.k > 0.001; if (S.crowd.visible) crowdAt(t, s.cr); }
  S.cal.visible = !!s.cal; if (s.cal) calAt(t, s.cal);
  signSet(S.count, s.n1, 6.4, st); signSet(S.count2, s.n2, 1.6, st);
  S.tags.forEach((tg, i) => { const o = s.tags[i]; if (!o) tg.visible = false; else tagAt(tg, o); });
  const t3 = s.t3; S.t85.visible = S.t100.visible = !!t3;
  if (t3) { S.t85.position.set(0, t3.y85, -1.0); S.t85.rotation.set(0, 0, 0); S.t100.position.set(0, t3.y100, -0.85); S.t100.rotation.set(-1.2, 0, 0); }
}
