// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: EL MUNDO (negro, grises y muñecos blancos)
// Una calle de un pueblo del Tirol a lo largo de x (centro z = 0): casas de paredes blancas con tejado a dos aguas, balcón y ventanas; el río que la cruza
// en x ≈ 18–24 (donde se hace el puente), la plaza con la iglesia al final y montañas grises a lo lejos. Todo empieza a oscuras y se va encendiendo.
// El muñeco del principio está en VOID (fuera del pueblo, en el negro).
const VOID = _v(-10, 0, 0), RIVER = { x0: 18.4, x1: 23.6 }, SQUARE = _v(38.5, 0, -1.2);
const WM = {};       // materiales
function worldMats() {
  WM.floor = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0c, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  WM.street = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.85 });
  WM.wall = new THREE.MeshStandardMaterial({ color: 0x5c5c5c, roughness: 0.9 }); WM.wall2 = new THREE.MeshStandardMaterial({ color: 0x4c4c4c, roughness: 0.9 });
  WM.roof = new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.8 }); WM.wood = new THREE.MeshStandardMaterial({ color: 0x343434, roughness: 0.85 });
  WM.win = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.3 });
  WM.winLit = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.4 });
  WM.lamp = new THREE.MeshStandardMaterial({ color: 0xeeeeee, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3 });
  WM.iron = new THREE.MeshStandardMaterial({ color: 0x2c2c2c, roughness: 0.5, metalness: 0.5 });
  WM.concrete = new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.92 });
  WM.water = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  WM.mount = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 1 }); WM.snow = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 1 });
}
// casa tirolesa: muros blancos, zócalo, balcón de madera corrido en el primer piso, tejado a dos aguas con alero, ventanas oscuras (que se encienden)
function tyrolHouse(w, d, h, seed) { const g = new THREE.Group(), R = rng(seed), A = GAcc(), wall = R() < 0.5 ? WM.wall : WM.wall2;
  A.box(wall, w, h, d, 0, h / 2, 0); A.box(WM.wood, w + 0.06, 0.5, d + 0.06, 0, 0.25, 0);
  // tejado: dos faldones inclinados con alero
  const rh = d * 0.32, sl = Math.hypot(d / 2 + 0.6, rh), ang = Math.atan2(rh, d / 2 + 0.6);
  for (const s of [-1, 1]) A.add(WM.roof, new THREE.BoxGeometry(w + 1.0, 0.16, sl + 0.1), 0, h + rh / 2, s * (d / 4 + 0.15), s * ang, 0, 0);
  const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rh); tri.closePath(); const gab = new THREE.ShapeGeometry(tri); for (const s of [-1, 1]) A.add(wall, gab, s * w / 2 * 0.999, h, 0, 0, s * Math.PI / 2, 0);
  // balcón corrido delante (fachada en +z)
  A.box(WM.wood, w - 0.4, 0.12, 0.9, 0, 3.4, d / 2 + 0.45); A.box(WM.wood, w - 0.4, 0.75, 0.06, 0, 3.85, d / 2 + 0.88);
  for (let x = -w / 2 + 0.5; x <= w / 2 - 0.5; x += 0.16) A.box(WM.wood, 0.05, 0.7, 0.05, x, 3.82, d / 2 + 0.86);
  // ventanas: dos filas
  const lit = []; const nx = Math.max(2, Math.floor(w / 1.8));
  for (let r = 0; r < 2; r++) for (let i = 0; i < nx; i++) { const x = -w / 2 + (i + 0.5) * w / nx, y = r ? 4.4 : 1.7, me = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), R() < 0.65 ? WM.winLit : WM.win); me.position.set(x, y, d / 2 + 0.01); g.add(me);
    A.box(WM.wood, 0.98, 0.08, 0.08, x, y - 0.6, d / 2 + 0.04); A.box(WM.wood, 0.98, 0.08, 0.08, x, y + 0.6, d / 2 + 0.04); A.box(WM.wood, 0.08, 1.2, 0.08, x - 0.45, y, d / 2 + 0.04); A.box(WM.wood, 0.08, 1.2, 0.08, x + 0.45, y, d / 2 + 0.04); }
  // puerta
  A.box(WM.wood, 1.0, 2.1, 0.08, -w / 2 + 1.0, 1.05, d / 2 + 0.04);
  A.build(g); return g; }
// la iglesia: nave y torre con chapitel
function church() { const g = new THREE.Group(), A = GAcc();
  A.box(WM.wall, 9, 9, 18, 0, 4.5, 0); A.add(WM.roof, new THREE.BoxGeometry(9.8, 0.2, 7.2), 0, 11.0, 2.7, -0.62, 0, 0); A.add(WM.roof, new THREE.BoxGeometry(9.8, 0.2, 7.2), 0, 11.0, -2.7, 0.62, 0, 0);
  A.add(WM.roof, new THREE.BoxGeometry(18.4, 0.2, 7.2), 0, 11.0, 2.7, -0.62, 0, 0);
  A.box(WM.wall, 4.2, 22, 4.2, 0, 11, 10.8); A.box(WM.wood, 4.6, 0.4, 4.6, 0, 22.2, 10.8);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, me = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), WM.win); me.position.set(Math.sin(a) * 2.11, 19, 10.8 + Math.cos(a) * 2.11); me.rotation.y = a; g.add(me); }
  A.build(g); const sp = new THREE.Mesh(new THREE.ConeGeometry(3.0, 8, 8), WM.roof); sp.position.set(0, 26.4, 10.8); sp.castShadow = true; g.add(sp);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), WM.iron); ball.position.set(0, 30.6, 10.8); g.add(ball); return g; }
// farola de pueblo (se enciende)
function villageLamp() { const g = new THREE.Group(); ad(g, cyl(0.07, 0.09, 3.8, WM.iron, 10)).position.y = 1.9; ad(g, cyl(0.24, 0.12, 0.3, WM.iron, 6)).position.y = 3.95;
  const gl = cyl(0.16, 0.1, 0.32, WM.lamp, 6); gl.position.y = 3.72; g.add(gl); shadowAll(g, true, false); return g; }
function buildWorld(G) { worldMats();
  // suelo negro brillante (todo el mundo) y la calle algo más clara
  for (const [x0, x1] of [[-300, RIVER.x0], [RIVER.x1, 300]]) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 600), WM.floor); fl.rotation.x = -Math.PI / 2; fl.position.x = (x0 + x1) / 2; fl.receiveShadow = true; G.add(fl); }
  for (const [x0, x1] of [[-18, RIVER.x0], [RIVER.x1, 46]]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 7), WM.street); st.rotation.x = -Math.PI / 2; st.position.set((x0 + x1) / 2, 0.005, 0); st.receiveShadow = true; G.add(st); }
  // el río: un corte en el suelo con agua oscura
  const wa = new THREE.Mesh(new THREE.PlaneGeometry(RIVER.x1 - RIVER.x0, 120), WM.water); wa.rotation.x = -Math.PI / 2; wa.position.set((RIVER.x0 + RIVER.x1) / 2, -1.15, 0); G.add(wa);
  const cut = new THREE.Mesh(new THREE.BoxGeometry(RIVER.x1 - RIVER.x0, 1.2, 120), new THREE.MeshStandardMaterial({ color: 0x050505, side: THREE.BackSide, roughness: 1 })); cut.position.set((RIVER.x0 + RIVER.x1) / 2, -0.6, 0); G.add(cut);
  // casas a los dos lados de la calle (fachada mirando a la calle)
  S.houses = []; let sd = 3;
  for (const side of [-1, 1]) { let x = -4; while (x < 46) { if (x + 6 > RIVER.x0 - 1 && x < RIVER.x1 + 1) { x = RIVER.x1 + 1.5; continue; } if (side < 0 && x > 30 && x < 42) { x += 2; continue; }
    const w = 6 + rng(sd)() * 3, d = 7, h = 5.6 + rng(sd + 1)() * 1.4, hs = tyrolHouse(w, d, h, sd++); hs.position.set(x + w / 2, 0, side * (4.8 + d / 2)); hs.rotation.y = side > 0 ? Math.PI : 0; G.add(hs); S.houses.push(hs); x += w + 1.6 + rng(sd)() * 1.5; } }
  // la plaza con la iglesia al fondo
  const ch = church(); ch.position.set(50, 0, -21); ch.rotation.y = -0.5; G.add(ch); S.church = ch;
  // farolas a lo largo de la calle (se encienden al pasar el dinero)
  S.lamps = []; for (let x = -4; x < 44; x += 6.5) { if (x > RIVER.x0 - 1 && x < RIVER.x1 + 1) continue; for (const s of [-1, 1]) { const l = villageLamp(); l.position.set(x + (s > 0 ? 3.2 : 0), 0, s * 3.9); G.add(l); S.lamps.push({ l, x: l.position.x }); } }
  // montañas grises a lo lejos (el Tirol), con nieve arriba
  const RM = rng(91); for (let i = 0; i < 16; i++) { const a = -0.9 + i / 15 * 1.8, r = 90 + RM() * 60, hgt = 30 + RM() * 45, base = 30 + RM() * 30;
    const m = new THREE.Mesh(new THREE.ConeGeometry(base, hgt, 5 + Math.floor(RM() * 3)), WM.mount); m.position.set(20 + Math.cos(a) * r, hgt / 2 - 2, Math.sin(a) * r * 1.4); m.rotation.y = RM() * 3; G.add(m);
    const sn = new THREE.Mesh(new THREE.ConeGeometry(base * 0.32, hgt * 0.32, 5), WM.snow); sn.position.set(m.position.x, hgt - 2 - hgt * 0.16, m.position.z); sn.rotation.y = m.rotation.y; G.add(sn); }
}
