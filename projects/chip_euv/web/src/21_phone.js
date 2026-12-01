// ---------------------------------------------------------------- «Así funciona: el chip»: EL MÓVIL (de verdad, sin marca)
// Medidas de un móvil actual: 71,5 × 147 × 8,0 mm (unidades: metros). Pantalla en +z. Marco de titanio oscuro cepillado con bandas de antena,
// cristal delantero con la pantalla encendida (fondo oscuro, hora, fecha y un orificio para la cámara), trasera de cristal esmerilado con la isla de
// tres cámaras (anillos de metal, lentes con tratamiento iridiscente), flash, botones, USB-C y altavoz. Dentro: placa base con el procesador (el chip),
// memoria, componentes pequeños, batería, bobina de carga, cámaras y altavoz, para enseñarlo al volver transparente la trasera.
const PH_W = 0.0715, PH_L = 0.147, PH_T = 0.008, PH_R = 0.0095, PH_B = 0.0011;   // ancho, largo, grosor, radio de esquina, redondeo del canto
function phoneScreenTex() { const w = 1080, h = 2220; return canvasTex(w, h, (g) => {
  // fondo: degradado nocturno con ondas suaves (genérico)
  const gr = g.createLinearGradient(0, 0, w * 0.3, h); gr.addColorStop(0, '#0b1230'); gr.addColorStop(0.45, '#1b1446'); gr.addColorStop(1, '#05060f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { g.beginPath(); const y0 = h * (0.5 + i * 0.07); g.moveTo(-50, y0); for (let x = -50; x <= w + 50; x += 20) g.lineTo(x, y0 + 120 * Math.sin(x / 260 + i * 0.7) + 60 * Math.sin(x / 120 + i));
    g.lineTo(w + 50, h + 50); g.lineTo(-50, h + 50); g.closePath(); const c = g.createLinearGradient(0, y0 - 150, 0, h); c.addColorStop(0, `rgba(${90 + i * 18},${70 + i * 10},${200 - i * 10},0.22)`); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fill(); }
  const glow = g.createRadialGradient(w * 0.7, h * 0.62, 10, w * 0.7, h * 0.62, w * 0.8); glow.addColorStop(0, 'rgba(120,90,255,0.28)'); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
  // barra de estado: hora pequeña, cobertura, wifi, batería
  g.fillStyle = '#f2f4f8'; g.font = '600 46px Inter'; g.textBaseline = 'middle'; g.fillText('10:24', 90, 92);
  for (let i = 0; i < 4; i++) g.fillRect(w - 330 + i * 22, 108 - 14 - i * 9, 14, 14 + i * 9);
  g.lineWidth = 7; g.strokeStyle = '#f2f4f8'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w - 200, 116, 14 + i * 13, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
  g.lineWidth = 4; rr(g, w - 150, 76, 70, 36, 9); g.stroke(); g.fillRect(w - 145, 81, 48, 26); g.fillRect(w - 76, 88, 6, 12);
  // la hora grande y la fecha
  g.textAlign = 'center'; g.font = '500 300px Inter'; g.fillStyle = 'rgba(245,247,255,0.96)'; g.fillText('10:24', w / 2, 560);
  g.font = '600 56px Inter'; g.fillStyle = 'rgba(230,234,250,0.85)'; g.fillText('martes, 1 de diciembre', w / 2, 330);
  // barra para desbloquear y dos accesos (linterna, cámara) genéricos
  g.fillStyle = 'rgba(255,255,255,0.85)'; rr(g, w / 2 - 190, h - 70, 380, 14, 7); g.fill();
  for (const x of [170, w - 170]) { g.fillStyle = 'rgba(30,32,48,0.55)'; g.beginPath(); g.arc(x, h - 250, 75, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 7; rr(g, 145, h - 290, 50, 80, 12); g.stroke(); rr(g, w - 205, h - 275, 70, 50, 12); g.stroke(); g.beginPath(); g.arc(w - 170, h - 250, 14, 0, 7); g.stroke();
}); }
// textura de la placa base: verde muy oscuro con pistas doradas y serigrafía mínima (sin marcas)
function boardTex() { const w = 1024, h = 1024; return canvasTex(w, h, (g) => { g.fillStyle = '#0b1f1a'; g.fillRect(0, 0, w, h); const R = rng(41);
  g.lineCap = 'round'; for (let i = 0; i < 260; i++) { let x = R() * w, y = R() * h; g.strokeStyle = `rgba(${150 + R() * 60 | 0},${120 + R() * 40 | 0},50,${0.25 + R() * 0.35})`; g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { if (R() < 0.5) x += (R() - 0.5) * 260; else y += (R() - 0.5) * 260; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(210,170,80,${0.5 + R() * 0.4})`; const x = R() * w, y = R() * h; g.beginPath(); g.arc(x, y, 2 + R() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(220,230,220,0.35)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) g.strokeRect(R() * w, R() * h, 20 + R() * 60, 14 + R() * 40); }); }
// placa de forma redondeada: ancho w, alto h (en el plano xy), grosor d (en z), radio r; bisel b
function rplate(w, h, d, r, m, b = 0) { const s = rrShape(w - 2 * b, h - 2 * b, Math.max(0.0002, r - b)), geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.00005, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 24 });
  geo.translate(0, 0, -(d - 2 * b) / 2); geo.computeVertexNormals(); return new THREE.Mesh(geo, m); }
function phoneMats() {
  return {
    frame: new THREE.MeshPhysicalMaterial({ color: 0x3b3d42, metalness: 1, roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.25, envMapIntensity: 0.8 }),
    band: new THREE.MeshStandardMaterial({ color: 0x17181b, metalness: 0.1, roughness: 0.6 }),
    back: new THREE.MeshPhysicalMaterial({ color: 0x17181c, metalness: 0.1, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.5, transparent: true, opacity: 1, envMapIntensity: 0.45 }),
    plateau: new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, metalness: 0.2, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 1, envMapIntensity: 0.6 }),
    ring: new THREE.MeshPhysicalMaterial({ color: 0x5b5e64, metalness: 1, roughness: 0.18 }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x07080c, metalness: 0.3, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [300, 800], envMapIntensity: 1.6 }),
    lensIn: new THREE.MeshStandardMaterial({ color: 0x0a0c12, metalness: 0.6, roughness: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.6 }),
    flash: new THREE.MeshStandardMaterial({ color: 0xf1e6c8, roughness: 0.35, emissive: 0xffe9b0, emissiveIntensity: 0.05 }),
    board: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.2, envMapIntensity: 0.5 }),
    soc: new THREE.MeshPhysicalMaterial({ color: 0x111215, metalness: 0.5, roughness: 0.32, clearcoat: 0.6, emissive: 0x2ad8ff, emissiveIntensity: 0 }),
    socLid: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.28 }),
    ic: new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.3, roughness: 0.45, envMapIntensity: 0.5 }),
    smd: new THREE.MeshStandardMaterial({ color: 0x7d6a4e, metalness: 0.4, roughness: 0.5 }),
    batt: new THREE.MeshStandardMaterial({ color: 0x3a3e45, metalness: 0.65, roughness: 0.5, envMapIntensity: 0.5 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb8733e, metalness: 1, roughness: 0.32 }),
    shield: new THREE.MeshStandardMaterial({ color: 0x6d7279, metalness: 1, roughness: 0.35, envMapIntensity: 0.55 }),
  };
}
function buildPhone() {
  const M = phoneMats(), P = new THREE.Group(), U = P.userData; U.M = M; M.glass.emissiveMap = phoneScreenTex(); M.board.map = boardTex();
  // marco: anillo redondeado (por fuera, el canto redondeado; por dentro, hueco para las piezas)
  { const outer = rrShape(PH_W - 2 * PH_B, PH_L - 2 * PH_B, PH_R - PH_B), inner = rrShape(PH_W - 0.0028, PH_L - 0.0028, PH_R - 0.0014); outer.holes.push(new THREE.Path(inner.getPoints(64).reverse()));
    const geo = new THREE.ExtrudeGeometry(outer, { depth: PH_T - 2 * PH_B, bevelEnabled: true, bevelSize: PH_B, bevelThickness: PH_B, bevelSegments: 6, curveSegments: 40 }); geo.translate(0, 0, -(PH_T - 2 * PH_B) / 2);
    P.add(new THREE.Mesh(geo, M.frame)); }
  // bandas de antena (finas, en el marco)
  for (const [x, y, w, h] of [[PH_W / 2, 0.055, 0.0012, 0.0016], [-PH_W / 2, -0.06, 0.0012, 0.0016], [0.018, PH_L / 2, 0.0016, 0.0012], [-0.02, -PH_L / 2, 0.0016, 0.0012]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.0004, h, PH_T * 0.86), M.band); b.position.set(x, y, 0); P.add(b); }
  // botones: encendido (derecha), volumen (izquierda, dos)
  const btn = (x, y, len) => { const g = new THREE.CapsuleGeometry(0.0011, len, 6, 16); const m = new THREE.Mesh(g, M.frame); m.scale.set(1, 1, 1.4); m.position.set(x, y, 0.0002); P.add(m); };
  btn(PH_W / 2 + 0.0004, 0.022, 0.017); btn(-PH_W / 2 - 0.0004, 0.032, 0.011); btn(-PH_W / 2 - 0.0004, 0.016, 0.011);
  // abajo: USB-C y rejillas del altavoz
  { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.0013, 0.0058, 6, 16), M.dark); s.rotation.z = Math.PI / 2; s.position.set(0, -PH_L / 2 - 0.0002, 0); s.scale.set(1, 1, 0.9); P.add(s);
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { const h = cyl(0.00045, 0.00045, 0.002, M.dark, 10); h.position.set(sd * (0.0095 + i * 0.0021), -PH_L / 2 + 0.0004, 0); P.add(h); } }
  // cristal delantero con la pantalla (y el orificio de la cámara delantera)
  { const fg = rplate(PH_W - 0.0016, PH_L - 0.0016, 0.0007, PH_R - 0.0008, M.glass, 0.0003); fg.position.z = PH_T / 2 - 0.0003; P.add(fg); U.front = fg;
    // borde negro fino por debajo del cristal (marco de la pantalla)
    const bez = rplate(PH_W - 0.0017, PH_L - 0.0017, 0.0002, PH_R - 0.0009, M.dark); bez.position.z = PH_T / 2 - 0.0009; P.add(bez);
    const hole = cyl(0.0016, 0.0016, 0.0001, new THREE.MeshBasicMaterial({ color: 0x000000 }), 24); hole.rotation.x = Math.PI / 2; hole.position.set(0, PH_L / 2 - 0.0082, PH_T / 2 + 0.00006); P.add(hole);
    // UV de la pantalla: el cristal es una extrusión: se le ponen UV planas (x, y) → (u, v)
    const pos = fg.geometry.attributes.position, uv = new Float32Array(pos.count * 2), sw = PH_W - 0.0034, sl = PH_L - 0.0034;
    for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / sw + 0.5; uv[i * 2 + 1] = pos.getY(i) / sl + 0.5; } fg.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  // trasera de cristal esmerilado
  { const bg = rplate(PH_W - 0.0016, PH_L - 0.0016, 0.0007, PH_R - 0.0008, M.back, 0.0003); bg.position.z = -PH_T / 2 + 0.0003; P.add(bg); U.back = bg; }
  // isla de cámaras (arriba a la izquierda vista por detrás: x > 0 en coordenadas del móvil)
  { const isl = new THREE.Group(); isl.position.set(0.0155, PH_L / 2 - 0.0215, -PH_T / 2 - 0.0002); P.add(isl); U.isl = isl;
    const pl = rplate(0.034, 0.036, 0.0016, 0.0075, M.plateau, 0.0005); pl.position.z = -0.0006; isl.add(pl); U.plateau = pl;
    const lens = (x, y, r) => { const g = new THREE.Group(); g.position.set(x, y, -0.0016); isl.add(g);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 0.0016, 48, 1, false), M.ring); ring.rotation.x = Math.PI / 2; ring.position.z = -0.0004; g.add(ring);
      const tr = new THREE.Mesh(new THREE.TorusGeometry(r * 0.93, r * 0.07, 10, 48), M.ring); tr.position.z = -0.0012; g.add(tr);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 0.88, 48), M.lens); gl.rotation.y = Math.PI; gl.position.z = -0.00125; g.add(gl);
      const ap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.42, 40), M.lensIn); ap.rotation.y = Math.PI; ap.position.z = -0.0012; g.add(ap);
      const ap2 = new THREE.Mesh(new THREE.RingGeometry(r * 0.46, r * 0.6, 40), new THREE.MeshStandardMaterial({ color: 0x1a2236, metalness: 0.8, roughness: 0.2 })); ap2.rotation.y = Math.PI; ap2.position.z = -0.00121; g.add(ap2);
      const ap3 = new THREE.Mesh(new THREE.RingGeometry(r * 0.66, r * 0.72, 40), new THREE.MeshStandardMaterial({ color: 0x2c3140, metalness: 0.9, roughness: 0.25 })); ap3.rotation.y = Math.PI; ap3.position.z = -0.00122; g.add(ap3);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 40, 12, 0, Math.PI * 2, 0, 0.32), M.lens); dome.rotation.x = -Math.PI / 2; dome.scale.y = 0.35; dome.position.z = -0.0009; g.add(dome); };
    lens(-0.0082, 0.0085, 0.0068); lens(-0.0082, -0.0085, 0.0068); lens(0.0085, 0.0, 0.0068);
    const fl = cyl(0.0021, 0.0021, 0.0006, M.flash, 28); fl.rotation.x = Math.PI / 2; fl.position.set(0.0095, 0.0115, -0.0016); isl.add(fl);
    const mic = cyl(0.0005, 0.0005, 0.0006, M.dark, 12); mic.rotation.x = Math.PI / 2; mic.position.set(0.0095, -0.012, -0.0016); isl.add(mic); }
  // ---- por dentro (se ve al volver transparente la trasera): placa en L arriba, batería abajo, bobina, cámaras, altavoz
  { const In = new THREE.Group(); In.position.z = -0.0012; P.add(In); U.inner = In; const z0 = -PH_T / 2 + 0.0035;
    const bd = rplate(0.052, 0.058, 0.0009, 0.004, M.board); bd.position.set(-0.004, 0.039, z0); In.add(bd); U.board = bd;
    // el procesador (el chip): encapsulado negro con la tapa metálica; brilla al nombrarlo
    const soc = new THREE.Group(); soc.position.set(-0.010, 0.036, z0 - 0.0009); In.add(soc); U.soc = soc;
    const pk = rplate(0.0145, 0.0145, 0.0011, 0.0008, M.soc, 0.0002); soc.add(pk); const lid = rplate(0.011, 0.011, 0.0003, 0.0006, M.socLid, 0.0001); lid.position.z = -0.0007; soc.add(lid);
    // memoria y otros chips
    for (const [x, y, w, h] of [[0.006, 0.042, 0.011, 0.009], [0.006, 0.028, 0.009, 0.007], [-0.024, 0.052, 0.007, 0.007], [-0.022, 0.024, 0.006, 0.008], [0.012, 0.058, 0.008, 0.005]]) {
      const c = rplate(w, h, 0.0008, 0.0004, M.ic, 0.0001); c.position.set(x, y, z0 - 0.0008); In.add(c); }
    // blindajes metálicos y componentes pequeños
    { const sh = rplate(0.016, 0.011, 0.0012, 0.0006, M.shield, 0.0002); sh.position.set(0.012, 0.012 + 0.03, z0 - 0.0011); sh.position.y = 0.05; In.add(sh); }
    { const R = rng(9); for (let i = 0; i < 90; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.0008 + R() * 0.0008, 0.0005 + R() * 0.0004, 0.0005), R() < 0.5 ? M.smd : M.ic); s.position.set(-0.028 + R() * 0.048, 0.013 + R() * 0.05, z0 - 0.0007); In.add(s); } }
    // batería (bolsa plateada), bobina de cobre encima, motor de vibración, altavoz
    const bt = rplate(0.058, 0.074, 0.0042, 0.003, M.batt, 0.0008); bt.position.set(0, -0.036, z0 + 0.0012); In.add(bt);
    { const coil = new THREE.Group(); coil.position.set(0, -0.03, z0 - 0.0012); In.add(coil); for (let i = 0; i < 14; i++) { const r = 0.008 + i * 0.0011; const tor = new THREE.Mesh(new THREE.TorusGeometry(r, 0.00035, 6, 72), M.copper); coil.add(tor); } }
    { const tap = rplate(0.016, 0.006, 0.003, 0.001, M.shield, 0.0004); tap.position.set(-0.018, -0.066, z0); In.add(tap); const spk = rplate(0.018, 0.009, 0.003, 0.002, M.ic, 0.0004); spk.position.set(0.016, -0.066, z0); In.add(spk); }
    // módulos de cámara bajo la isla
    for (const [x, y] of [[0.0073, 0.0645], [0.0073, 0.0475], [0.024, 0.056]]) { const cm = cyl(0.0052, 0.0052, 0.004, M.ic, 32); cm.rotation.x = Math.PI / 2; cm.position.set(x, y, z0); In.add(cm); }
    In.visible = false; }
  P.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return P; }
// estado: screen = brillo de la pantalla (0–1), xray = trasera transparente (0–1), glow = brillo del chip (0–1)
function phoneState(P, { screen = 1, xray = 0, glow = 0 } = {}) { const U = P.userData, M = U.M;
  M.glass.emissiveIntensity = 1.15 * screen;
  const op = 1 - 0.93 * clamp(xray); M.back.opacity = op; M.plateau.opacity = Math.min(1, op + 0.15); M.back.depthWrite = op > 0.98; M.plateau.depthWrite = op > 0.98;
  U.inner.visible = xray > 0.01; U.isl.children.forEach(c => { if (c !== U.plateau) c.visible = xray < 0.6; });
  M.soc.emissiveIntensity = 1.6 * glow; }
