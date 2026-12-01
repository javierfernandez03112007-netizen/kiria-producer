// ---------------------------------------------------------------- «Así funciona: el chip»: LA HISTORIA (tiempos de la voz de Javi; ver PLAN.md)
let TT = {};
function buildTimes() { const k = (key, d = 0) => K[key] + d; TT = { end: END }; }
async function buildScene() { buildTimes();
  const G = new THREE.Group(); scene.add(G); S.G = G;
  S.phone = buildPhone(); G.add(S.phone); S.studio = new THREE.Group(); G.add(S.studio); buildSilicon(S.studio);
  S.lab = new THREE.Group(); G.add(S.lab); buildChip(S.lab);
  S.optics = new THREE.Group(); G.add(S.optics); if (typeof buildMirrors === 'function') buildMirrors(S.optics);
  S.fab = new THREE.Group(); G.add(S.fab); S.mach = buildMachine(); S.fab.add(S.mach); S.room = buildCleanroom(); S.fab.add(S.room);
  buildChamber(S.mach);
  S.price = neonSign(3.2, 0.62); S.price.position.set(1.2, 3.95, 0.9); S.fab.add(S.price);
  S.fab.position.set(0, -50, 0);                     // la fábrica, lejos del estudio del móvil (cada sitio en su zona)
}
// tramos de fondo y luces (se completan pieza a pieza)
const BG = { phone: { top: '#0a0e1a', bot: '#020305', halo: '#1a2846', haloK: 0.65, haloW: 5, env: 0.7 } };
BG.mirrors = { top: '#06050f', bot: '#010103', halo: '#3a2470', haloK: 0.5, haloW: 4, env: 0.6 };
BG.chip = { top: '#07091a', bot: '#020208', halo: '#2a1f5a', haloK: 0.6, haloW: 4, env: 0.8 };
BG.fab = { top: '#140e07', bot: '#040302', halo: '#6a4514', haloK: 0.45, haloW: 3, env: 0.55, fog: ['#2a1d0c', 0.025] };
const RIG = { chip: { ref: 0.12, key: ['#fff4ea', 4, [-0.5, 0.9, 0.5]], rim: ['#9a7cff', 6, [0.6, 0.4, -0.9]], fill: ['#9fb4d8', 0.2, [0.3, -0.3, 1]], hemi: ['#4a4a78', '#050505', 0.12] },
  mirrors: { ref: 0.12, key: ['#e8e4ff', 4, [-0.5, 0.9, 0.5]], rim: ['#8a63ff', 7, [0.6, 0.4, -0.9]], fill: ['#9fb4d8', 0.15, [0.3, -0.3, 1]], hemi: ['#3a3260', '#050505', 0.1] },
  sand: { ref: 0.1, key: ['#fff1dc', 2.2, [-0.5, 0.8, 0.6]], rim: ['#ffd9a8', 3, [0.6, 0.3, -0.9]], fill: ['#8fa6c8', 0.15, [0.3, -0.2, 1]], hemi: ['#3a4660', '#050505', 0.1] },
  fab: { key: ['#ffd9a0', 30, [-0.5, 1.0, 0.6]], rim: ['#9ec0ff', 14, [0.8, 0.5, -0.8]], fill: ['#ffcc80', 0.5, [0.2, 0.6, 1]], hemi: ['#ffc880', '#1a1206', 0.35] }, phone: { ref: 0.12, key: ['#fff4e8', 6, [-0.6, 0.7, 0.9]], rim: ['#bcd4ff', 9, [0.7, 0.4, -0.9]], fill: ['#9fb4d8', 0.25, [0.3, -0.4, 1]], hemi: ['#4a5a78', '#050505', 0.15] } };
const labOf = t => { const L0 = window.LAB || {}; return L0.seq ? (L0.seq[Math.round(t)] || {}) : L0; };
function stageAt(t, st) { NOW = t; const L = labOf(t);
  const where = L.show || 'phone'; S.phone.visible = where === 'phone' && L.phoneOn !== false; S.fab.visible = where === 'fab'; S.studio.visible = where === 'phone'; S.lab.visible = where === 'chip';
  if (where === 'chip') chipAt(t, L.chip || {}); S.optics.visible = where === 'mirrors'; if (where === 'mirrors' && typeof mirrorsAt === 'function') mirrorsAt(t, L.mir || {});
  siliconAt(t, L.sil || {});
  bgSet(BG[where]); S.bgU.fwd.value.copy(st.l).sub(st.p).normalize();
  if (where === 'phone' || where === 'chip' || where === 'mirrors') lightRig(L.rigC ? _v(...L.rigC) : _v(0, 0, 0), L.rigR ?? 0.12, RIG[L.rig || 'phone']); else lightRig(_v(1.5, 1.5, 0).add(S.fab.position), 3.5, RIG.fab);
  if (where === 'fab') { if (L.slow) euvSlow(L.slow); else euvFast(t, L.glow ?? 1); const k = L.price ?? 1; neonDraw(S.price, euro(350000000 * k) + ' €', '#ffcf7a'); S.mach.userData.lamps.forEach((m, i) => { m.emissiveIntensity = (L.lamps ?? 1) * 2.2; }); }
  const ph = L.phone || {}; S.phone.rotation.set(ph.rx || 0, ph.ry || 0, ph.rz || 0); phoneState(S.phone, { screen: ph.screen ?? 1, xray: ph.xray ?? 0, glow: ph.glow ?? 0 });
}
function fillAt(t) { return { k: 0, c: [0, 0, 0] }; }
