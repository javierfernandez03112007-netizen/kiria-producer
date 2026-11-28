// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: LOS MUÑECOS (blancos; grises los que esperan; se iluminan al tener el billete)
const PPL = {};
const CLAY_W = 0xeeeeee, CLAY_G = 0x8e8e8e;
function shovel() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x7a7a7a, roughness: 0.6 }); ad(g, cyl(0.016, 0.016, 1.1, m, 8)).position.y = -0.1;
  const bl = box(0.2, 0.26, 0.02, new THREE.MeshStandardMaterial({ color: 0x5a5a5a, roughness: 0.4, metalness: 0.6 }), 0, -0.75, 0); g.add(bl); shadowAll(g); return g; }
function breadTray() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.7 }); g.add(box(0.46, 0.03, 0.3, m, 0, 0, 0));
  const lm = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 0.85 }); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 6, 10), lm); l.rotation.z = Math.PI / 2; l.position.set(-0.12 + (i % 2) * 0.22, 0.05, -0.07 + Math.floor(i / 2) * 0.14); l.castShadow = true; g.add(l); } return g; }
function plank() { return box(1.6, 0.04, 0.18, new THREE.MeshStandardMaterial({ color: 0xa8a8a8, roughness: 0.85 }), 0, 0, 0); }
function milkCan() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xb0b0b0, roughness: 0.3, metalness: 0.7 }); ad(g, cyl(0.12, 0.13, 0.36, m, 20)).position.y = 0.18; ad(g, cyl(0.06, 0.1, 0.1, m, 20)).position.y = 0.41; ad(g, cyl(0.07, 0.07, 0.03, m, 20)).position.y = 0.47; shadowAll(g); return g; }
// la cadena del billete: cada uno en la calle, mirando al siguiente (x, lado de la calle, objeto)
const CHAIN = [[-4.0, 0.9, 'shovel'], [-0.5, -0.9, 'tray'], [3.0, 0.9, null], [6.5, -0.9, 'plank'], [10.0, 0.9, 'can'], [13.5, -0.9, null], [16.8, 0.6, 'shovel']];
function buildPeople(G) {
  PPL.P = mannequin({ col: CLAY_W, h: 1.72, phase: 0.2 }); G.add(PPL.P);
  PPL.chain = CHAIN.map(([x, z, prop], i) => { const m = mannequin({ col: CLAY_G, h: 1.66 + (i % 3) * 0.05, phase: i * 0.7 }); G.add(m); m.userData.x = x; m.userData.z = z;
    if (prop) { const o = prop === 'shovel' ? shovel() : prop === 'tray' ? breadTray() : prop === 'plank' ? plank() : milkCan(); G.add(o); m.userData.prop = o; m.userData.propKind = prop; } return m; });
  // los que construyen el puente (en las dos orillas) y los parados en el banco de la plaza
  PPL.builders = [[RIVER.x0 - 1.2, -2.2], [RIVER.x1 + 1.2, 2.3], [RIVER.x1 + 1.0, -2.0]].map(([x, z], i) => { const m = mannequin({ col: CLAY_G, h: 1.7, phase: 2 + i }); m.position.set(x, 0, z); G.add(m); return m; });
  PPL.bench = []; for (let i = 0; i < 4; i++) { const m = mannequin({ col: CLAY_G, h: 1.66 + (i % 2) * 0.06, phase: 5 + i }); G.add(m); PPL.bench.push(m); }
  const bm = new THREE.MeshStandardMaterial({ color: 0x6a6a6a, roughness: 0.8 }); PPL.benchMesh = new THREE.Group(); PPL.benchMesh.add(box(6.4, 0.08, 0.5, bm, 30.1, 0.46, 3.35)); for (const x of [27.2, 30.1, 33.0]) PPL.benchMesh.add(box(0.1, 0.46, 0.4, bm, x, 0.23, 3.35)); G.add(PPL.benchMesh);
  // «en Austria»: fuera del pueblo, en el negro, parados sentados en el suelo (5, y aparece uno más: +20 %)
  PPL.austria = []; for (let i = 0; i < 6; i++) { const m = mannequin({ col: CLAY_G, h: 1.62 + (i % 3) * 0.05, phase: 20 + i }); G.add(m); PPL.austria.push(m); }
  // gente en la plaza (al final se quedan quietos y grises)
  PPL.square = []; const R = rng(8); for (let i = 0; i < 9; i++) { const m = mannequin({ col: CLAY_G, h: 1.6 + R() * 0.2, phase: 9 + i }); const a = R() * Math.PI * 2, r = 4.5 + R() * 4; m.position.set(SQUARE.x + Math.cos(a) * r, 0, Math.sin(a) * r * 0.55); m.rotation.y = Math.atan2(SQUARE.x - m.position.x, -m.position.z) + (R() - 0.5) * 0.6; G.add(m); PPL.square.push(m); }
  for (const m of [PPL.P, ...PPL.chain, ...PPL.builders, ...PPL.bench, ...PPL.square, ...PPL.austria]) { m.userData.mat.emissive = new THREE.Color(0xffffff); m.userData.mat.emissiveIntensity = 0; }
}
// tono del muñeco: k = 0 gris apagado … 1 blanco y con un poco de luz propia (lo importante destaca)
function tone(m, k) { const M = m.userData.mat; M.color.setHex(CLAY_G).lerp(new THREE.Color(CLAY_W), clamp(k)); M.emissiveIntensity = 0.12 * clamp(k - 0.6) / 0.4; }
// mano derecha (punto donde va el billete)
const handR = m => { m.updateMatrixWorld(true); return m.userData.J.wrR.localToWorld(_v(0, -0.06 * m.userData.k, 0.02)); };
