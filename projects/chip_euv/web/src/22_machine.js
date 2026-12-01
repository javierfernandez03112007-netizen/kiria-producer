// ---------------------------------------------------------------- «Así funciona: el chip»: LA MÁQUINA EUV Y LA SALA LIMPIA (recreación, sin marcas)
// Unidades: metros. La máquina va a lo largo de x: el módulo de la fuente de luz (donde caen las gotas) a la izquierda (x ≈ −2,6…−0,4) con su ventanilla
// redonda mirando a la cámara (+z); el escáner (la parte grande, x ≈ 0…6), conductos y bandejas de cables arriba, torres de luces de estado y el suelo
// técnico de baldosas perforadas. La sala: paredes blancas y techo de filtros con luz ámbar (las salas de litografía usan luz amarilla).
const MCH = { win: new THREE.Vector3(-1.5, 1.45, 1.215), winR: 0.19, chamber: new THREE.Vector3(-1.5, 1.45, 0.55) };
function panelTex(seed = 1, tone = '#e9ebee') { return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); const R = rng(seed);
  // juntas de los paneles, rejillas de ventilación y algún tornillo
  g.strokeStyle = 'rgba(60,64,72,0.55)'; g.lineWidth = 3; for (const x of [0, 340, 690, 1024]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (const y of [0, 520, 1024]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let k = 0; k < 3; k++) { const x0 = 40 + R() * 700, y0 = 600 + R() * 300; g.fillStyle = 'rgba(70,74,82,0.6)'; for (let i = 0; i < 8; i++) g.fillRect(x0, y0 + i * 12, 200, 5); }
  g.fillStyle = 'rgba(90,94,100,0.7)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(R() * w, R() * h, 3, 0, 7); g.fill(); }
  const n = g.createLinearGradient(0, 0, 0, h); n.addColorStop(0, 'rgba(255,255,255,0.06)'); n.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = n; g.fillRect(0, 0, w, h); }); }
function floorTex() { return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#b9bcc2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,44,50,0.7)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  g.fillStyle = 'rgba(50,54,60,0.55)'; for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { g.beginPath(); g.arc(60 + i * 38, 60 + j * 38, 9, 0, 7); g.fill(); } }); }
function stripeTex() { return canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#e8b600'; g.fillRect(0, 0, w, h); g.fillStyle = '#16161a'; for (let x = -64; x < w + 64; x += 40) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 20, h); g.lineTo(x + 20 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); } }); }
function buildMachine() { const G = new THREE.Group(), U = G.userData;
  const white = new THREE.MeshStandardMaterial({ map: panelTex(3), color: 0xffffff, roughness: 0.48, metalness: 0.05, envMapIntensity: 0.6 });
  const white2 = new THREE.MeshStandardMaterial({ map: panelTex(8, '#dfe2e6'), color: 0xffffff, roughness: 0.5, metalness: 0.05, envMapIntensity: 0.6 });
  const grey = new THREE.MeshStandardMaterial({ color: 0x3a3e45, roughness: 0.55, metalness: 0.4, envMapIntensity: 0.6 }), steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.32, metalness: 1, envMapIntensity: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.6, metalness: 0.2 });
  const box = (w, h, d, m, x, y, z, r = 0.04) => { const b = rbox(w, h, d, m, r); b.position.set(x, y, z); G.add(b); return b; };
  // el escáner: tres cuerpos escalonados sobre su zócalo
  box(6.2, 0.22, 2.7, grey, 3.0, 0.11, 0);
  box(6.0, 2.1, 2.5, white, 3.0, 1.27, 0, 0.06); box(4.2, 0.75, 2.2, white2, 2.4, 2.7, -0.05, 0.06); box(1.5, 0.5, 1.6, white2, 5.1, 2.57, -0.2, 0.05);
  // la fuente de luz (izquierda) con su ventanilla redonda, unida al escáner por un conducto
  box(2.3, 0.22, 2.5, grey, -1.5, 0.11, 0);
  // módulo de la fuente: caja hueca (para ver por la ventanilla la cámara de vacío de dentro): frente con agujero, trasera, laterales, techo y suelo
  { const W2 = 2.2, H2 = 2.6, D2 = 2.4, cx = -1.5, cy = 1.52, th = 0.06, sh = rrShape(W2, H2, 0.07), hole = new THREE.Path(); hole.absarc(MCH.win.x - cx, MCH.win.y - cy, MCH.winR, 0, Math.PI * 2, true); sh.holes.push(hole);
    const fg = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 48 }); fg.translate(0, 0, -th / 2);
    const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, fg.attributes.position.getX(i) / W2 + 0.5, fg.attributes.position.getY(i) / H2 + 0.5);
    const fr = new THREE.Mesh(fg, white2); fr.position.set(cx, cy, D2 / 2 - th / 2); G.add(fr);
    box(W2, H2, th, white2, cx, cy, -D2 / 2 + th / 2, 0.03); box(th, H2, D2, white2, cx - W2 / 2 + th / 2, cy, 0, 0.03); box(th, H2, D2, white2, cx + W2 / 2 - th / 2, cy, 0, 0.03);
    box(W2, th, D2, white2, cx, cy + H2 / 2 - th / 2, 0, 0.03); box(W2, th, D2, white2, cx, cy - H2 / 2 + th / 2, 0, 0.03); }
  { const d = cyl(0.32, 0.32, 1.0, steel, 40); d.rotation.z = Math.PI / 2; d.position.set(-0.1, 1.9, 0); G.add(d); for (const x of [-0.45, 0.25]) { const f = cyl(0.4, 0.4, 0.06, steel, 40); f.rotation.z = Math.PI / 2; f.position.set(x, 1.9, 0); G.add(f); } }
  { const fr = new THREE.Mesh(new THREE.TorusGeometry(MCH.winR + 0.03, 0.035, 16, 64), steel); fr.position.copy(MCH.win); G.add(fr);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = cyl(0.012, 0.012, 0.03, steel, 10); b.rotation.x = Math.PI / 2; b.position.set(MCH.win.x + Math.cos(a) * (MCH.winR + 0.075), MCH.win.y + Math.sin(a) * (MCH.winR + 0.075), MCH.win.z + 0.01); G.add(b); }
    const gl = new THREE.Mesh(new THREE.CircleGeometry(MCH.winR, 64), new THREE.MeshPhysicalMaterial({ color: 0x0a0814, roughness: 0.02, metalness: 0, transmission: 0, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false }));
    gl.position.copy(MCH.win); gl.position.z -= 0.005; G.add(gl); U.glass = gl;
    // túnel de la ventanilla hasta la cámara de vacío (por dentro, oscuro)
    const tun = new THREE.Mesh(new THREE.CylinderGeometry(MCH.winR, MCH.winR, 0.5, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x15141c, roughness: 0.35, metalness: 0.85, side: THREE.BackSide }));
    tun.rotation.x = Math.PI / 2; tun.position.set(MCH.win.x, MCH.win.y, MCH.win.z - 0.25); G.add(tun); }
  // franjas de aviso amarillas y negras en el zócalo, asas, rejillas
  { const st = new THREE.MeshStandardMaterial({ map: stripeTex(), roughness: 0.6 }); st.map.wrapS = THREE.RepeatWrapping; st.map.repeat.set(12, 1);
    for (const [x, w] of [[3.0, 6.2], [-1.5, 2.3]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.08), st); s.position.set(x, 0.12, 1.36); G.add(s); } }
  for (const x of [1.2, 3.0, 4.8]) { const h = cyl(0.014, 0.014, 0.45, steel, 12); h.position.set(x, 1.3, 1.27); G.add(h); for (const y of [1.075, 1.525]) { const k = cyl(0.016, 0.016, 0.05, steel, 10); k.rotation.x = Math.PI / 2; k.position.set(x, y, 1.25); G.add(k); } }
  { const led = new THREE.MeshBasicMaterial({ color: 0x5fc8ff }); U.led = led; for (const [x, y, z, w, h] of [[3.0, 2.33, 1.255, 5.9, 0.018], [3.0, 0.245, 1.255, 6.0, 0.012], [-1.5, 2.83, 1.205, 2.1, 0.018]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), led); l.position.set(x, y, z + 0.006); G.add(l); } }
  // bandejas de cables, tubos y conductos por arriba
  { for (let i = 0; i < 6; i++) { const p = cyl(0.045 + (i % 3) * 0.015, 0.045 + (i % 3) * 0.015, 7.8, i % 2 ? steel : grey, 20); p.rotation.z = Math.PI / 2; p.position.set(2.0, 3.25 + (i % 2) * 0.12, -0.9 + i * 0.3); G.add(p); }
    const tray = box(8.0, 0.06, 0.5, steel, 2.0, 3.55, 0.6, 0.01); for (let i = 0; i < 10; i++) { const c = cyl(0.02, 0.02, 7.8, [dark, grey, new THREE.MeshStandardMaterial({ color: 0x2a4a8a, roughness: 0.5 })][i % 3], 10); c.rotation.z = Math.PI / 2; c.position.set(2.0, 3.6, 0.42 + i * 0.04); G.add(c); } }
  // torres de luces de estado (verde, ámbar, rojo): se encienden con «máquina»
  U.lamps = []; for (const [x, z] of [[6.05, 1.1], [-0.45, 1.1]]) { const p = cyl(0.015, 0.015, 0.35, steel, 10); p.position.set(x, 3.25, z); G.add(p);
    ['#1fd65f', '#ffb21a', '#ff3b30'].forEach((c, i) => { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 0.1, roughness: 0.4 }); const l = cyl(0.045, 0.045, 0.09, m, 24); l.position.set(x, 3.47 + i * 0.095, z); G.add(l); U.lamps.push(m); }); }
  // pantalla de mando en un brazo (con datos genéricos)
  { const arm = cyl(0.02, 0.02, 0.6, steel, 10); arm.rotation.z = Math.PI / 2; arm.position.set(5.6, 1.6, 1.5); G.add(arm);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 0.0, emissiveMap: canvasTex(512, 340, (g, w, h) => { g.fillStyle = '#06121c'; g.fillRect(0, 0, w, h); g.fillStyle = '#39d3ff';
      g.font = '700 26px Inter'; g.fillText('EXPOSICIÓN', 24, 44); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(57,211,255,${0.35 + i * 0.1})`; g.fillRect(24, 80 + i * 38, 120 + (i * 97) % 300, 18); } g.strokeStyle = '#39d3ff'; g.lineWidth = 3; g.strokeRect(330, 70, 150, 150); }) }));
    scr.position.set(5.9, 1.6, 1.52); scr.rotation.y = -0.3; G.add(scr); U.screen = scr.material; }
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G; }
// la sala limpia: suelo técnico, paredes blancas, techo de filtros con luz ámbar
function buildCleanroom() { const G = new THREE.Group();
  const ft = floorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(40, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: ft, color: 0x9a9da3, roughness: 0.32, metalness: 0.35, envMapIntensity: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ map: panelTex(21, '#6b675f'), color: 0xffffff, roughness: 0.75, envMapIntensity: 0.25 }); wallM.map.wrapS = THREE.RepeatWrapping; wallM.map.repeat.set(6, 1);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.6), wallM); back.position.set(2, 2.3, -4.2); back.receiveShadow = true; G.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.6), wallM); side.rotation.y = Math.PI / 2; side.position.set(-5.5, 2.3, 2.8); G.add(side);
  // techo de filtros: retícula oscura con paneles de luz ámbar
  const lampM = new THREE.MeshBasicMaterial({ color: 0xc8924a }); S.ceilLamp = lampM;
  for (let i = -4; i <= 8; i++) for (let j = -3; j <= 4; j++) { if ((i + j) % 2) continue; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.5), lampM); p.rotation.x = Math.PI / 2; p.position.set(i * 1.2, 4.58, j * 1.2); G.add(p); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(2, 4.6, 0); G.add(ceil);
  return G; }
// el contador de precio de neón (encima de la máquina): v = cifra que se escribe
function neonSign(w, h, px = 1024) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.userData = { c, t, key: '' }; m.renderOrder = 8; return m; }
function neonDraw(m, txt, col = '#ffd28a', sub = '') { const U = m.userData, key = txt + '|' + col + '|' + sub; if (U.key === key) return; U.key = key; const c = U.c, g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, txt, 900, h * 0.62, w * 0.94);
  g.shadowColor = col; g.shadowBlur = h * 0.18; g.fillStyle = col; g.fillText(txt, w / 2, h * (sub ? 0.4 : 0.5)); g.shadowBlur = h * 0.06; g.fillStyle = '#fffaf0'; g.fillText(txt, w / 2, h * (sub ? 0.4 : 0.5));
  if (sub) { fitFont(g, sub, 800, h * 0.2, w * 0.8); g.shadowBlur = h * 0.08; g.fillStyle = col; g.fillText(sub, w / 2, h * 0.84); } U.t.needsUpdate = true; }
function fitFont(c, s, weight, px, maxW) { c.font = `${weight} ${px}px Inter`; const w = c.measureText(s).width; if (w > maxW) c.font = `${weight} ${Math.floor(px * maxW / w)}px Inter`; }
const euro = n => Math.round(n).toLocaleString('es-ES').replace(/,/g, '.');
