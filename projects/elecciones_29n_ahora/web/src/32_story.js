// ---------------------------------------------------------------- 29N · ¿Y AHORA QUÉ? (30-11-2026): LA HISTORIA (los tiempos salen de la voz de Javi, tiempos.json).
// Sánchez dimite como líder del PSOE (su atril se apaga) → PP y Vox suman 184 (el hemiciclo de la pantalla grande) → «si Vox le apoya» (un haz de luz de
// Vox al PP) → lo que prometió el PP, sobre su atril → lo que prometió Vox, sobre el suyo → «dependerá del pacto» → Sánchez: gestora, acta, en funciones.
// Nadie habla ni se mueve: las caras son fotos reales (las mismas de toda la serie).
let TL = {};
async function buildScene() {
  const LS = i => (WORDS.find(w => w.li === i) || { start: 0 }).start, LE = i => { const ws = WORDS.filter(w => w.li === i); return ws.length ? ws[ws.length - 1].end : 0; };
  const find = (w, li, exact, k = 1) => WORDS.filter(x => x.li === li && (exact ? x.n === norm(w) : x.n.startsWith(norm(w))))[k - 1];
  const W_ = (w, li, d = 0, exact = false, k = 1) => { const v = find(w, li, exact, k); if (!v) console.error('ERROR sin palabra ' + w + '_' + li); return v ? v.start - 0.03 + d : LS(li) + d; };
  const IDX = Array.from({ length: 9 }, (_, i) => i);
  TL = { end: END, L: IDX.map(LS), E: IDX.map(LE),
    dimite: W_('dimite', 1), lider: W_('lider', 1), psoe1: W_('psoe', 1), pp1: W_('pp', 1, 0, true), vox1: W_('vox', 1), suman: W_('suman', 1), n184: W_('184', 1), diputados: W_('diputados', 1), cambia: W_('cambia', 1),
    vox2: W_('vox', 2), apoya: W_('apoya', 2), feijoo: W_('feijoo', 2), presidente2: W_('presidente', 2), enero: W_('enero', 2),
    pp3: W_('pp', 3, 0, true), primer: W_('primer', 3), trabajo: W_('trabajo', 3), irpf3: W_('irpf', 3), n35: W_('35', 3), iva: W_('iva', 3), cero: W_('cero', 3), comida: W_('comida', 3), mientras: W_('mientras', 3), crisis: W_('crisis', 3),
    vox4: W_('vox', 4), menos: W_('menos', 4), irpf4: W_('irpf', 4), hijos: W_('hijos', 4), repatriar: W_('repatriar', 4), situacion: W_('situacion', 4), espanoles: W_('espanoles', 4), primero: W_('primero', 4), ayudas: W_('ayudas', 4),
    cumple: W_('cumple', 5), pacto: W_('pacto', 5), abascal: W_('abascal', 5), ministros: W_('ministros', 5),
    sanchez6: W_('sanchez', 6), deja: W_('deja', 6), gestora: W_('gestora', 6), recogera: W_('recogera', 6), acta: W_('acta', 6),
    sigue: W_('sigue', 7), funciones: W_('funciones', 7), hasta: W_('hasta', 7), gobierno: W_('gobierno', 7), nuevo: W_('nuevo', 7),
    manda: W_('mandaselo', 8) };
  const G = new THREE.Group(); scene.add(G); S.G = G; T.lampGlow = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd89a, emissiveIntensity: 1.6 }); T.glassDark = M.glass;
  S.depth = {}; for (const id of ORDER) S.depth[id] = await depthData('cand_' + id + '_d.jpg');
  buildSet(G); S.env.visible = false;
  buildHook(G);
  S.P = buildProps(G);
  const r1 = rng(11); S.flow = [flowCloud(2600, () => [-7 + r1() * 14, 0.4 + r1() * 6.5, -4 + r1() * 13], { size: 0.8, bright: 0.2, seed: 1, nearF: 0.5, farF: 0.03, col: 0xcfe0ff })];
  envAll(scene); nightify(scene); NIGHT.on = true;
  for (const o of ORDER) { const u = t => (totK(o, t) - 0.3) / 0.7; NIGHT.zones['col_' + o] = t => 0.25 + 0.65 * u(t); NIGHT.zones['spot_' + o] = t => 0.2 + 0.8 * u(t); NIGHT.zones['tot_' + o] = t => totK(o, t); } NIGHT.zones.urn = t => 1; NIGHT.zones.pad = t => 1;
}
function stageAt(t, st) { NOW = t; lightsAt(st.l, st.p.distanceTo(st.l)); moodMix({ plato: 1 });
  chapterAt(t, st);
  for (const c of S.cams) c.userData.head.rotation.y = 0.15 * Math.sin(t * 0.4 + c.position.x);
}
const SCREEN_I = 0.9;                                  // luz de las pantallas con las fotos
function fillAt(t) { return { k: 0, c: [0, 0, 0] }; }
