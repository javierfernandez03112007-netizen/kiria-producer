// ---------------------------------------------------------------- «¿Y si tu dinero caducara?» (sin voz, 29,2 s, blanco, negro y grises). LA HISTORIA.
// A 0–3,6: un muñeco blanco en el negro mira su billete, que se deshace por los bordes. B 3,6–7,2: un sello de goma marca la casilla de cada mes
// (1 %, 2 %, 3 %) y el billete se va comiendo. C 7,2–10,6: lo suelta (lo gasta): el billete vuela hacia la oscuridad y aparece un pueblo del Tirol
// que se va encendiendo. D 10,6–15,6: pasa de mano en mano por la calle (cada uno se ilumina al tenerlo). E 15,6–19,6: vuela sobre el río mientras se
// levanta el puente de hormigón y se encienden las farolas. F 19,6–22,6: los parados del banco se levantan y se van a trabajar. G 22,6–25,6: del
// cielo cae el sello del banco central («VERBOTEN 1933») sobre la plaza: se apaga todo y el billete cae y se deshace. H 25,6–29,2: otra vez el
// muñeco con su billete, y la pregunta.
let TL = {};
const TT = { B: 3.6, stamps: [4.35, 5.45, 6.35], C: 7.25, catch1: 10.4, D: 10.6, E: 15.6, F: 19.6, G: 22.6, impact: 23.55, H: 25.6, end: 29.2 };
Object.assign(MOODS, {
  vacio: { zen: 0x000000, hor: 0x020202, gnd: 0x000000, sunD: [0.2, 0.3, -0.9], sunC: 0x000000, sunS: 0, stars: 0, clouds: 0, fogC: 0x000000, fogD: 0.05,
    key: [0xffffff, 2.4], keyD: [0.25, 0.9, 0.35], fill: [0xffffff, 0.16], hemi: [0xffffff, 0x000000, 0.06], env: 0.25, exp: 1.0 },
  pueblo: { zen: 0x000000, hor: 0x060606, gnd: 0x000000, sunD: [-0.3, 0.5, -0.8], sunC: 0x000000, sunS: 0, stars: 0.3, clouds: 0, fogC: 0x000000, fogD: 0.045,
    key: [0xffffff, 1.5], keyD: [-0.45, 0.75, 0.5], fill: [0xffffff, 0.1], hemi: [0xffffff, 0x000000, 0.08], env: 0.15, exp: 1.0 },
});
async function buildScene() {
  TL = { end: END, ...TT };
  const G = new THREE.Group(); scene.add(G); S.G = G;
  buildWorld(G); buildPeople(G); buildBridge(G);
  S.bill = makeBill(); G.add(S.bill); S.bill2 = makeBill(); G.add(S.bill2); S.stamp = inkStamp(); G.add(S.stamp); S.seal = giantSeal(); G.add(S.seal); buildBillDust(G);
  buildLights2(G);
  // flujo óptico: polvo de luz por todo el camino del billete (y alrededor del muñeco), estelas al moverse la cámara
  S.flow = [
    flowCloud(14000, i => [-14 + hash(i * 3.1) * 56, 0.05 + Math.pow(hash(i * 5.7), 1.3) * 5.5, (hash(i * 8.3) - 0.5) * 9], { size: 1.5, bright: 0.55, nearF: 0.2, farF: 0.05, col: 0xffffff, drift: 0.05 }),
    flowCloud(6000, i => [VOID.x + gauss(i) * 1.8, 0.2 + Math.abs(gauss(i + 9e3)) * 1.4, gauss(i + 2e4) * 1.8], { size: 1.2, bright: 0.5, seed: 1, nearF: 0.05, farF: 0.1, col: 0xffffff, drift: 0.04 }),
    flowCloud(4000, i => { const th = hash(i * 1.9) * 6.283, r = 14 + hash(i * 6.1) * 30; return [14 + r * Math.cos(th), 1 + hash(i * 4.4) * 14, r * Math.sin(th) * 0.7]; }, { size: 1.3, bright: 0.45, farF: 0.01, nearF: 1, drift: 0.1, col: 0xffffff }),
  ];
  envAll(scene); nightify(scene); NIGHT.on = true;
}
// las farolas y las ventanas: cada una se enciende cuando el billete pasa por su x (y todo se apaga con el sello)
function buildLights2(G) { S.lampLit = []; S.lamps.forEach((L, i) => { const m = WM.lamp.clone(); L.l.traverse(o => { if (o.isMesh && o.material === WM.lamp) o.material = m; }); L.m = m;
    L.l.updateMatrixWorld(true); const head = L.l.localToWorld(_v(0, 3.75, 0)); const z = 'L' + i; nightSrc(head, 0xffffff, 7, 4.2, z); NIGHT.zones[z] = t => litAt(L.x, t); L.glow = nightGlow(G, head, 0xffffff, 0.9, 0.7, z); });
  S.houses.forEach((h, i) => { const m = WM.winLit.clone(); h.traverse(o => { if (o.isMesh && o.material === WM.winLit) o.material = m; }); h.userData.winM = m; h.userData.x = h.position.x; }); }
// cuánto está encendido lo que está en x en el instante t (se enciende al pasar el billete y se apaga con el sello)
function litAt(x, t) { const tp = billTimeAtX(x); if (tp === null) return 0; return ss(clamp((t - tp) / 0.5)) * (1 - ss(clamp((t - TT.impact) / 0.25))); }
function stageAt(t, st) { NOW = t; const town = t >= TT.C - 0.3 && t < TT.H; moodMix(town ? { pueblo: 1 } : { vacio: 1 });
  lightsAt(st.l, st.p.distanceTo(st.l)); post.uniforms.ca.value = 0; post.uniforms.bw.value = 1; post.uniforms.bloom.value = 0.22; post.uniforms.vig.value = 0.42; post.uniforms.mbk.value = 0.55;
  for (const h of S.houses) h.userData.winM.emissiveIntensity = 1.1 * litAt(h.userData.x, t);
  for (const L of S.lamps) L.m.emissiveIntensity = 3.0 * litAt(L.x, t);
  for (const m of S.flow) m.visible = true;
  animAt(t, st); }
function fillAt(t) { return { k: 0, c: [0, 0, 0] }; }
