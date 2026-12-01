// ---------------------------------------------------------------- «Así funciona: el chip»: EL CIRCUITO, LOS TRANSISTORES Y LA UÑA
// En su propio sitio (CHP.O, lejos de los demás): una oblea sobre su mesa; el haz violeta baja y en un cuadrado (un chip) aparecen las capas del
// circuito una encima de otra; la cámara baja hasta la «ciudad» de transistores (aletas de silicio, puertas que las cruzan, contactos y pistas de cobre);
// al alejarse, el chip terminado está sobre la uña de un dedo (menos de 1 cm²).
const CHP = { O: new THREE.Vector3(0, -150, 0), die: 0.012 };
function layerTex(i) { const R = rng(30 + i), w = 512, h = 512; return canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h);
  const cols = ['#ff9a4a', '#4ab0ff', '#b07aff', '#4affc8', '#ffd24a', '#ff5ab4'], col = cols[i % cols.length];
  g.strokeStyle = col; g.lineCap = 'square'; const horiz = i % 2 === 0, n = 18 + i * 6;
  for (let k = 0; k < n; k++) { g.lineWidth = 3 + R() * 6; const p = (k + 0.5) / n * w, a = R() * w * 0.6, b = a + w * (0.2 + R() * 0.4);
    g.beginPath(); if (horiz) { g.moveTo(a, p); g.lineTo(Math.min(w, b), p); } else { g.moveTo(p, a); g.lineTo(p, Math.min(h, b)); } g.stroke(); }
  g.fillStyle = col; for (let k = 0; k < 60; k++) g.fillRect(R() * w, R() * h, 6, 6); }); }
function buildChip(parent) { const G = new THREE.Group(); G.position.copy(CHP.O); parent.add(G); CHP.G = G;
  CHP.env = darkEnv(['#7a5cff', '#2ad8ff', '#ffffff', '#ff9a4a'], 1.1);
  // la oblea sobre su mesa (con la cuadrícula de chips grabada)
  const chuck = cyl(0.17, 0.17, 0.02, new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5, metalness: 0.6 }), 96); chuck.position.y = -0.011; G.add(chuck);
  const wTex = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#8a9099'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,34,44,0.6)'; g.lineWidth = 2; const n = 26; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } });
  CHP.wafM = new THREE.MeshPhysicalMaterial({ map: wTex, color: 0xffffff, metalness: 1, roughness: 0.05, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 900] });
  const waf = new THREE.Mesh(new THREE.CircleGeometry(0.15, 128), CHP.wafM); waf.rotation.x = -Math.PI / 2; G.add(waf); CHP.waf = waf;
  // el haz que dibuja (de arriba) y el campo que se expone
  CHP.beamM = new THREE.MeshBasicMaterial({ color: 0x9a6bff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  CHP.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.012, 0.5, 32, 1, true), CHP.beamM); CHP.beam.position.y = 0.25; G.add(CHP.beam);
  // el chip (die) que crece en capas: base de silicio + 6 capas de pistas
  const D = new THREE.Group(); G.add(D); CHP.D = D; const s = CHP.die;
  CHP.base = new THREE.Mesh(new THREE.BoxGeometry(s, 0.0006, s), new THREE.MeshPhysicalMaterial({ color: 0x2a2f3a, metalness: 0.9, roughness: 0.15, iridescence: 1, iridescenceThicknessRange: [300, 800] })); CHP.base.position.y = 0.0003; D.add(CHP.base);
  CHP.layers = []; for (let i = 0; i < 6; i++) { const m = new THREE.MeshBasicMaterial({ map: layerTex(i), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), m); p.rotation.x = -Math.PI / 2; p.position.y = 0.0007 + i * 0.00045; D.add(p); CHP.layers.push(p); }
  // la «ciudad» de transistores (escala propia: 1 unidad = una manzana; se ve de cerca bajo el chip)
  const City = new THREE.Group(); City.position.set(0, 0.0009, 0); City.scale.setScalar(0.0006); D.add(City); CHP.city = City;
  { const finM = new THREE.MeshStandardMaterial({ color: 0x8c93a0, metalness: 0.6, roughness: 0.3, emissive: 0x1a2440, emissiveIntensity: 0.4 }), gateM = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.25, emissive: 0x5a3a08, emissiveIntensity: 0.4 });
    const cuM = new THREE.MeshStandardMaterial({ color: 0xd07a3e, metalness: 1, roughness: 0.28, emissive: 0x3a1404, emissiveIntensity: 0.5 }), viaM = new THREE.MeshStandardMaterial({ color: 0xbfc6d0, metalness: 1, roughness: 0.2 });
    const NX = 16, NZ = 16, fin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.35, 3.2), finM, NX * NZ * 2), gate = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.5, 0.18), gateM, NX * NZ * 2);
    const cu = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.14, 4.0), cuM, NX * NZ), via = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 10), viaM, NX * NZ);
    const m = new THREE.Matrix4(); let a = 0, b = 0, c = 0, d = 0;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = (i - NX / 2) * 2.0, z = (j - NZ / 2) * 4.0;
      for (const dx of [-0.25, 0.25]) { m.makeTranslation(x + dx, 0.175, z); fin.setMatrixAt(a++, m); }
      for (const dz of [-0.8, 0.8]) { m.makeTranslation(x, 0.25, z + dz); gate.setMatrixAt(b++, m); }
      m.makeTranslation(x + 0.6, 1.2, z); cu.setMatrixAt(c++, m); m.makeTranslation(x + 0.6, 0.8, z + 0.8); via.setMatrixAt(d++, m); }
    for (const im of [fin, gate, cu, via]) { im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; City.add(im); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 70), new THREE.MeshStandardMaterial({ color: 0x1a1e28, metalness: 0.5, roughness: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; City.add(floor); }
  CHP.city.visible = false;
  // el dedo con la uña (para «menos que una uña»)
  const F = new THREE.Group(); G.add(F); CHP.finger = F; F.visible = false;
  { const skinTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c98f74'; g.fillRect(0, 0, w, h); const R = rng(77); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${150 + R() * 60 | 0},${95 + R() * 40 | 0},${80 + R() * 30 | 0},0.18)`; g.fillRect(R() * w, R() * h, 2, 2); }
      g.strokeStyle = 'rgba(120,70,55,0.18)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); const y = R() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 10, w * 0.6, y - 10, w, y + 5); g.stroke(); } });
    const skin = new THREE.MeshPhysicalMaterial({ map: skinTex, color: 0xffffff, roughness: 0.55, sheen: 0.7, sheenColor: new THREE.Color(0xffc7b0), sheenRoughness: 0.6, clearcoat: 0.08, envMapIntensity: 0.5 });
    const fing = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.06, 16, 32), skin); fing.rotation.x = Math.PI / 2; fing.scale.set(1.0, 1, 0.82); fing.position.set(0, -0.0035, -0.03); F.add(fing);
    // uña: casquete curvo brillante, con la media luna y el borde blanco
    const nailTex = canvasTex(256, 384, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#f1d6cf'); gr.addColorStop(0.18, '#e9b8ad'); gr.addColorStop(0.85, '#e7aea2'); gr.addColorStop(0.86, '#f6efe8'); gr.addColorStop(1, '#fbf7f2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,240,235,0.55)'; g.beginPath(); g.ellipse(w / 2, h * 0.02, w * 0.36, h * 0.12, 0, 0, Math.PI); g.fill(); });
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.014, 40, 1, true, -1.05, 2.1), new THREE.MeshPhysicalMaterial({ map: nailTex, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.8, side: THREE.DoubleSide }));
    nail.rotation.x = Math.PI / 2; nail.rotation.y = Math.PI; nail.position.set(0, 0.0006, 0.004); nail.scale.set(1, 1, 0.82); F.add(nail); CHP.nail = nail; }
  useEnv(G, CHP.env, 1);
  G.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G; }
// beam: 0–1 (el haz) · layers: 0–6 (capas dibujadas) · city: 0–1 (se ve la ciudad de transistores) · finger: 0–1 (el chip sobre la uña)
function chipAt(t, s) { const bm = clamp(s.beam ?? 0), ly = s.layers ?? 0, ct = clamp(s.city ?? 0), fg = clamp(s.finger ?? 0);
  CHP.G.visible = s.on !== false; CHP.beamM.opacity = 0.75 * bm * (0.85 + 0.15 * Math.sin(t * 40)); CHP.beam.visible = bm > 0.01;
  CHP.layers.forEach((p, i) => { const k = clamp(ly - i); p.material.opacity = 0.9 * k; p.position.y = 0.0007 + i * 0.00045 + 0.002 * (1 - eo(k)); p.visible = k > 0.001; });
  CHP.city.visible = ct > 0.01; CHP.layers.forEach(p => { p.material.opacity *= 1 - 0.85 * ct; });
  // el chip terminado sobre la uña: el die se separa de la oblea y se posa en la uña
  CHP.finger.visible = fg > 0.001; CHP.waf.visible = fg < 0.999; CHP.finger.position.set(0, -0.0075, 0.004 - 0.02 * (1 - eo(fg))); CHP.finger.scale.setScalar(Math.max(0.001, eo(fg)));
  CHP.D.position.set(0, 0.0024 * eo(fg), 0); }
