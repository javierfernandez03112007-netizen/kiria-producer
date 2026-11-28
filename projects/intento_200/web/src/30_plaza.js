// ---------------------------------------------------------------- «Intento 200»: LA PLAZA (una plaza de una ciudad española donde se patina; metros, y arriba)
// Arriba, una terraza de losas a 1,2 m; la escalera de 8 escalones (7 huellas de 0,38 m) baja hacia +x hasta la plaza de abajo, con una barandilla en el
// centro y bordillos de granito inclinados a los lados («hubbas»); a los lados, el muro de la terraza con su albardilla y un banco corrido de granito abajo.
// Farolas de hierro, plátanos con alcorque, bancos, papeleras y bolardos; alrededor, bloques de pisos con revoco de colores, persianas a medio bajar,
// balcones con barandilla de hierro, aparatos de aire, y en los bajos, persianas metálicas, un bar con toldo y una farmacia con su cruz verde.
// El chaval va por la terraza hacia +x por la línea z = PZ.LINE, salta la escalera entera y cae en la plaza de abajo.
const PZ = { H: 1.2, N: 8, TR: 0.38, W: 4.0, HW: 0.55, LINE: -1.8 };
PZ.R = PZ.H / PZ.N; PZ.X1 = PZ.TR * (PZ.N - 1);                           // contrahuella 0,15 m; la escalera acaba en x = 2,66
const HUBBA = x => PZ.H + 0.35 - 0.46 * x;                                // altura de arriba de los bordillos inclinados
// altura del suelo en (x, z): terraza, escalones, bordillos inclinados o plaza de abajo
function groundY(x, z) { const az = Math.abs(z);
  if (az < PZ.W) { if (x < 0) return PZ.H; if (x < PZ.X1) return PZ.H - PZ.R * (Math.floor(x / PZ.TR) + 1); return 0; }
  if (az < PZ.W + PZ.HW && x > -0.25 && x < PZ.X1 + 0.65) return Math.max(x < 0 ? PZ.H : 0, HUBBA(x));
  if (x < 0 && az < 11) return PZ.H; return 0; }
const PM = {};      // materiales de la plaza
// granito claro con grano (negro, blanco, rosado) y su relieve; s = metros que ocupa el lienzo
function graniteCanvases(base, seed, W2 = 512, dens = 1) { const R = rng(seed), c = cnv(W2, W2), h = cnv(W2, W2), g = c.getContext('2d'), gh = h.getContext('2d'), N = noise2(R, 128, 128, 5), id = g.createImageData(W2, W2), ih = gh.createImageData(W2, W2);
  for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) { const n = N[((y >> 2) % 128) * 128 + ((x >> 2) % 128)], i = (y * W2 + x) * 4, k = 0.9 + n * 0.2 + (R() - 0.5) * 0.05;
    id.data[i] = base[0] * k; id.data[i + 1] = base[1] * k; id.data[i + 2] = base[2] * k; id.data[i + 3] = 255; ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = 120 + n * 50; ih.data[i + 3] = 255; }
  const cols = [[38, 37, 38], [62, 60, 58], [236, 233, 228], [196, 168, 158], [112, 108, 104], [24, 24, 26]];
  for (let j = 0; j < 14000 * dens; j++) { const x0 = Math.floor(R() * W2), y0 = Math.floor(R() * W2), r = R() < 0.8 ? 1 : 2, cc = cols[Math.floor(R() * cols.length)], a = 0.55 + R() * 0.45, up = R() < 0.5 ? 40 : -30;
    for (let dy = 0; dy < r; dy++) for (let dx = 0; dx < r + (R() < 0.4 ? 1 : 0); dx++) { const x = (x0 + dx) % W2, y = (y0 + dy) % W2, i = (y * W2 + x) * 4;
      for (let q = 0; q < 3; q++) id.data[i + q] = id.data[i + q] * (1 - a) + cc[q] * a; ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = clamp(ih.data[i] + up, 0, 255); } }
  g.putImageData(id, 0, 0); gh.putImageData(ih, 0, 0); return [c, h]; }
// losas grandes (plaza): piezas de 0,6 × 0,4 m en hiladas con junta, cada una de un tono, con grano y alguna mancha
function slabCanvases(base, seed, W2 = 1024, nx = 4, ny = 6) { const [c0, h0] = tileCanvases(base, seed, W2, nx, ny, 5), R = rng(seed + 3), g = c0.getContext('2d');
  for (let j = 0; j < 22000; j++) { const v = R() < 0.5 ? 60 + R() * 30 : 200 + R() * 40; g.fillStyle = `rgba(${v | 0},${v | 0},${(v * 0.98) | 0},${0.25 + R() * 0.35})`; g.fillRect(R() * W2, R() * W2, 1 + R() * 1.6, 1 + R() * 1.6); }
  for (let j = 0; j < 9; j++) { const x = R() * W2, y = R() * W2, r = 20 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,64,58,0.16)'); gr.addColorStop(1, 'rgba(70,64,58,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return [c0, h0]; }
// caja con las coordenadas de textura en metros (s = metros por repetición) para que el granito no se estire en las piezas largas
function gbox(w, h, d, m, x = 0, y = 0, z = 0, s = 1) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], o = hash(x * 3.1 + z * 7.7 + y) * 3;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / s + o, uv.getY(i) * dims[f][1] / s + o * 0.7); }
  const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; }
function plazaMats() {
  { const [c, h] = graniteCanvases([178, 174, 168], 41); PM.granite = texMat(c, h, [1, 1], { r: 0.78, ns: 0.45 }); }
  { const [c, h] = graniteCanvases([150, 146, 142], 43, 512, 1.3); PM.graniteD = texMat(c, h, [1, 1], { r: 0.82, ns: 0.5 }); }
  { const [c, h] = slabCanvases([196, 188, 176], 45); PM.slab = texMat(c, h, [1, 1], { r: 0.86, ns: 0.6 }); }
  { const [c, h] = slabCanvases([186, 180, 170], 47, 1024, 5, 5); PM.slabT = texMat(c, h, [1, 1], { r: 0.86, ns: 0.6 }); }
  PM.wax = stdM(0x4a4642, 0.32);                                                                       // la cera de los patinadores oscurece y abrillanta los cantos
  PM.steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.28, metalness: 0.92 }); PM.steelD = new THREE.MeshStandardMaterial({ color: 0x8d9196, roughness: 0.4, metalness: 0.85 });
  PM.iron = stdM(0x1f2421, 0.5, { metalness: 0.55 }); PM.ironG = stdM(0x24382c, 0.5, { metalness: 0.45 });
  PM.strip = stdM(0x3a3836, 0.6);
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#26241f'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#121110'; g.lineWidth = 7; for (let r = 20; r < 128; r += 18) g.strokeRect(128 - r, 128 - r, 2 * r, 2 * r);
    g.fillStyle = '#3b2f24'; g.fillRect(104, 104, 48, 48); PM.grate = new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.6, metalness: 0.4 }); }
  { const c = cnv(512, 512), g = c.getContext('2d'), R = rng(51); g.fillStyle = '#8a8270'; g.fillRect(0, 0, 512, 512);           // corteza del plátano: placas grises, verdes y crema
    for (let i = 0; i < 260; i++) { const v = R(); g.fillStyle = v < 0.33 ? '#b9b39a' : v < 0.66 ? '#6f7558' : '#d8d1b8'; g.beginPath(); g.ellipse(R() * 512, R() * 512, 12 + R() * 40, 8 + R() * 24, R() * 3, 0, 7); g.fill(); }
    PM.bark = new THREE.MeshStandardMaterial({ map: texOf(c, [1, 2]), roughness: 0.9 }); }
  PM.leafM = [71, 72, 73].map(sd => leafMat(sd));
  { const c = cnv(64, 64), g = c.getContext('2d'); g.fillStyle = '#c98a3a'; g.beginPath(); for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + (i / 10 - 0.5) * Math.PI * 1.55, rr = i % 2 ? 13 : 28; const px = 32 + Math.cos(t) * rr, py = 38 + Math.sin(t) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; PM.leafG = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }); }
  PM.bin = stdM(0x2c4a34, 0.5, { metalness: 0.3 });
  // ventanas: cristal oscuro que refleja; persianas de lamas; marcos
  PM.glass = new THREE.MeshPhysicalMaterial({ color: 0x1d2630, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.6 });
  PM.frameW = stdM(0xf1eee6, 0.5); PM.frameA = stdM(0x9a9c9e, 0.35, { metalness: 0.6 }); PM.frameB = stdM(0x5a3a26, 0.6);
  PM.shutter = [0xe9e4d6, 0x6b4a32, 0x3c5a3c, 0xd9d2c0].map(col => { const c = cnv(64, 256), g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(col).getHexString(); g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 8) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y + 6, 64, 2); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, 64, 1); } return new THREE.MeshStandardMaterial({ map: texOf(c, [1, 1]), roughness: 0.6 }); });
  { const c = cnv(128, 256), g = c.getContext('2d'); g.fillStyle = '#9a9ea2'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 6) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y + 4, 128, 2); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y, 128, 1); }
    PM.metalShutter = new THREE.MeshStandardMaterial({ map: texOf(c, [1, 1]), roughness: 0.45, metalness: 0.55 }); }
  PM.awning = [0x2f6b4a, 0xa8322e, 0xd9a032].map(c => stdM(c, 0.85, { side: THREE.DoubleSide }));
  PM.ac = stdM(0xd9d8d2, 0.6); PM.acG = stdM(0x5a5a58, 0.6); PM.pot = stdM(0xa0583a, 0.8); PM.plant = stdM(0x3f6a30, 0.85);
  PM.door = stdM(0x5c3a22, 0.55); PM.plinth = stdM(0x8a847a, 0.75); PM.roof = stdM(0x9a9086, 0.85);
  PM.shopIn = nightMat(new THREE.MeshStandardMaterial({ color: 0x2a2218, emissive: 0xffd9a0, emissiveIntensity: 1.6, roughness: 0.5 }), 'shop');
  PM.green = nightMat(new THREE.MeshStandardMaterial({ color: 0x1e8a3a, emissive: 0x22ff66, emissiveIntensity: 2.2, roughness: 0.4 }), 'shop');
  PM.lit = [0xffc982, 0xffb46a, 0xffe0b0, 0x9fc4ff].map((col, i) => nightMat(new THREE.MeshStandardMaterial({ color: 0x302418, emissive: col, emissiveIntensity: [2.0, 1.6, 2.4, 1.2][i], roughness: 0.4 }), 'win'));
}
// ---- acumulador de piezas: se juntan por material en una sola malla (miles de cajas → pocas llamadas de dibujo)
function GAcc() { const A = new Map(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1);
  return { add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { E.set(rx, ry, rz); Q.setFromEuler(E); M4.compose(_v(x, y, z), Q, S1); const gg = (g.index ? g : g).clone(); gg.applyMatrix4(M4); if (!A.has(m)) A.set(m, []); A.get(m).push(gg); },
    box(m, w, h, d, x, y, z, s = 1, ry = 0) { const b = gbox(w, h, d, m, 0, 0, 0, s); this.add(m, b.geometry, x, y, z, 0, ry, 0); },
    build(G, cast = true) { const out = []; for (const [m, gs] of A) { const ok = gs.map(g => g.index ? g.toNonIndexed() : g); for (const g of ok) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
      const mg = mergeGeometries(ok.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })); const me = new THREE.Mesh(mg, m); me.castShadow = cast; me.receiveShadow = true; G.add(me); out.push(me); } A.clear(); return out; } }; }

// ---- la escalera, los bordillos inclinados, la terraza con su muro y la barandilla
function buildStairs(G) { const A = GAcc();
  for (let i = 1; i < PZ.N; i++) { const x0 = (i - 1) * PZ.TR, y = PZ.H - PZ.R * i; A.box(PM.granite, PZ.TR + 0.02, y, 2 * PZ.W, x0 + PZ.TR / 2 + 0.01, y / 2, 0, 0.9);
    A.box(PM.strip, 0.035, 0.004, 2 * PZ.W - 0.3, x0 + 0.06, y + 0.002, 0); }                     // tira antideslizante junto al canto
  // canto del borde de la terraza (donde salta): granito algo más oscuro y gastado
  A.box(PM.graniteD, 0.4, 0.06, 2 * PZ.W, -0.2, PZ.H - 0.03 + 0.001, 0, 0.9);
  // bordillos inclinados (perfil en x–y extruido 0,55 m en z) con su canto de cera
  const sh = new THREE.Shape(); sh.moveTo(-0.25, 0); sh.lineTo(-0.25, HUBBA(-0.25)); sh.lineTo(PZ.X1 + 0.65, HUBBA(PZ.X1 + 0.65)); sh.lineTo(PZ.X1 + 0.65, 0); sh.closePath();
  const hg = new THREE.ExtrudeGeometry(sh, { depth: PZ.HW, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); { const uv = hg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9); }
  for (const s of [-1, 1]) { A.add(PM.granite, hg, 0, 0, s > 0 ? PZ.W : -PZ.W - PZ.HW);
    const L = Math.hypot(PZ.X1 + 0.9, 0.46 * (PZ.X1 + 0.9)), wx = (PZ.X1 + 0.4) / 2, wy = HUBBA(wx) + 0.008; A.add(PM.wax, new THREE.BoxGeometry(L, 0.012, 0.05), wx, wy, s * (PZ.W + 0.03), 0, 0, -Math.atan(0.46)); }
  // terraza: suelo de losas, muro delantero a los lados de la escalera con albardilla, y el banco corrido de abajo
  G.add(plane(18, 22, PM.slabT, -9, PZ.H, 0, [18 / 2.4, 22 / 2.4]));
  for (const s of [-1, 1]) { const z0 = PZ.W + PZ.HW, z1 = 11, zc = s * (z0 + z1) / 2, L = z1 - z0;
    A.box(PM.graniteD, 0.5, PZ.H, L, -0.25, PZ.H / 2, zc, 1.1); A.box(PM.granite, 0.62, 0.09, L, -0.22, PZ.H + 0.045, zc, 0.9);
    A.box(PM.wax, 0.03, 0.012, L, 0.08, PZ.H + 0.092, zc);
    A.box(PM.granite, 0.6, 0.46, L - 1.4, 0.3, 0.23, s * (z0 + 0.7 + (L - 1.4) / 2), 0.9); A.box(PM.wax, 0.03, 0.012, L - 1.4, 0.59, 0.466, s * (z0 + 0.7 + (L - 1.4) / 2)); }
  A.box(PM.graniteD, 0.5, PZ.H, 22, -18.25, PZ.H / 2, 0, 1.1);                                       // fondo de la terraza (detrás, los edificios)
  for (const s of [-1, 1]) A.box(PM.graniteD, 18, PZ.H, 0.5, -9, PZ.H / 2, s * 11.25, 1.1);
  const ms = A.build(G); S.stairMeshes = ms;
  // barandilla de acero en el centro: tramo arriba, tramo inclinado y tramo abajo, con curvas; tres postes con su placa
  const P = [[-0.85, 2.1], [-0.15, 2.1], [0.1, 2.0], [PZ.X1 - 0.05, 0.93], [PZ.X1 + 0.3, 0.9], [PZ.X1 + 0.95, 0.9]].map(([x, y]) => _v(x, y, 0));
  const cp = new THREE.CurvePath(); cp.add(new THREE.LineCurve3(P[0], P[1])); cp.add(new THREE.QuadraticBezierCurve3(P[1], _v(0.02, 2.1, 0), P[2])); cp.add(new THREE.LineCurve3(P[2], P[3]));
  cp.add(new THREE.QuadraticBezierCurve3(P[3], _v(PZ.X1 + 0.12, 0.9, 0), P[4])); cp.add(new THREE.LineCurve3(P[4], P[5]));
  const rail = new THREE.Mesh(new THREE.TubeGeometry(cp, 120, 0.024, 14, false), PM.steel); rail.castShadow = rail.receiveShadow = true; G.add(rail); S.rail = rail;
  for (const [x, yr] of [[-0.6, 2.1], [1.33, 2.0 - (1.33 - 0.1) * (2.0 - 0.93) / (PZ.X1 - 0.15)], [PZ.X1 + 0.75, 0.9]]) { const y0 = groundY(x, 0); const po = cyl(0.021, 0.021, yr - y0, PM.steel, 14); po.position.set(x, y0 + (yr - y0) / 2, 0); G.add(po);
    const pl = cyl(0.06, 0.06, 0.012, PM.steelD, 18); pl.position.set(x, y0 + 0.006, 0); G.add(pl); for (const e of [_v(x, yr, 0)]) { const cap = sph(0.026, PM.steel, 12, 8); cap.position.copy(e); G.add(cap); } }
}
// ---- el suelo de abajo (losas), alcorques con plátanos, farolas, bancos, papeleras, bolardos
// ---- plátanos de otoño (finales de noviembre): tronco con placas, ramas y una copa de «tarjetas» de hojas (cada una un racimo dibujado con transparencia)
// en grupos irregulares, verdes, amarillas, ocres y marrones; la luz de la copa se calcula con normales que salen del centro (se ve redonda y suave)
function leafCanvas(seed, cols) { const c = cnv(256, 256), g = c.getContext('2d'), R = rng(seed);
  const leaf = (x, y, r, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath();
    for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + (i / 10 - 0.5) * Math.PI * 1.55, rr = i % 2 ? r * 0.48 : r * (i === 4 || i === 6 ? 1 : i === 5 ? 1 : 0.82); const px = Math.cos(t) * rr, py = Math.sin(t) * rr + r * 0.25; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,40,20,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, r * 0.3); g.lineTo(0, -r * 0.7); g.moveTo(0, r * 0.1); g.lineTo(-r * 0.5, -r * 0.35); g.moveTo(0, r * 0.1); g.lineTo(r * 0.5, -r * 0.35); g.stroke(); g.restore(); };
  for (let i = 0; i < 34; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 96, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, col = cols[Math.floor(R() * cols.length)], v = 0.8 + R() * 0.35;
    const cc = new THREE.Color(col).multiplyScalar(v); leaf(x, y, 15 + R() * 13, R() * 6.28, '#' + cc.getHexString()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function leafMat(seed) { const tx2 = leafCanvas(seed, ['#7a8a3a', '#9a9a3a', '#c9a23a', '#d98a2a', '#b8662a', '#8a5a2a', '#6a7a32']);
  const m = new THREE.MeshStandardMaterial({ map: tx2, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78 });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalMatrix * normalize(normalize((instanceMatrix * vec4(position, 1.0)).xyz) + 0.35 * mat3(instanceMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'leafcard'; return m; }
function pzTree(seed, hgt = 9) { const R = rng(seed), g = new THREE.Group(), k = hgt / 9;
  const tr = new THREE.Mesh(new THREE.LatheGeometry([[0.27, 0], [0.21, 0.5], [0.18, 2.2], [0.15, 3.4], [0.1, 4.6]].map(q => new THREE.Vector2(q[0] * k, q[1] * k)), 14), PM.bark); tr.castShadow = tr.receiveShadow = true; g.add(tr);
  const cy = 6.0 * k, br = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + R(), e = _v(Math.cos(a) * (1.8 + R()) * k, (5.2 + R() * 1.6) * k, Math.sin(a) * (1.8 + R()) * k); br.push(e);
    g.add(bar(_v(0, (3.0 + R() * 1.0) * k, 0), e, 0.075 * k, PM.bark, 7)); g.add(bar(e, e.clone().add(_v((R() - 0.5) * 1.6 * k, 1.1 * k, (R() - 0.5) * 1.6 * k)), 0.035 * k, PM.bark, 6)); }
  const n = 520, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), PM.leafM[seed % PM.leafM.length], n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const cl = Array.from({ length: 7 }, (_, i) => { const a = R() * Math.PI * 2, d = R() * 1.6 * k; return [_v(Math.cos(a) * d, (R() - 0.35) * 1.9 * k, Math.sin(a) * d), (1.2 + R() * 0.9) * k]; });
  for (let i = 0; i < n; i++) { const [cc, rr] = cl[i % cl.length], u = _v(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); if (u.length() > 1) u.normalize(); u.multiplyScalar(rr * (0.55 + 0.45 * Math.sqrt(R()))); const P = cc.clone().add(u); P.y *= 0.85;
    q.setFromEuler(new THREE.Euler(R() * 6.28, R() * 6.28, R() * 6.28)); const s = (0.75 + R() * 0.5) * k; M4.compose(P, q, _v(s, s, s)); im.setMatrixAt(i, M4); c.setHSL(0.1 + R() * 0.03, 0.15, 0.85 + R() * 0.25); im.setColorAt(i, c); }
  im.position.y = cy; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); g.userData.leaves = im; return g; }
// hojas caídas por el suelo (y en los escalones): tarjetas pequeñas tumbadas
function fallenLeaves(G, n, area, seed) { const R = rng(seed), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.11), PM.leafG, n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let i = 0;
  while (i < n) { const x = area[0] + R() * (area[1] - area[0]), z = area[2] + R() * (area[3] - area[2]); const y = groundY(x, z);
    q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (R() - 0.5) * 0.3, 0, R() * 6.28, 'YXZ')); q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (R() - 0.5) * 0.25, R() * 6.28, 0, 'YXZ')); const s = 0.7 + R() * 0.7;
    M4.compose(_v(x, y + 0.004, z), q, _v(s, s, s)); im.setMatrixAt(i, M4); c.setHSL(0.08 + R() * 0.05, 0.2, 0.7 + R() * 0.4); im.setColorAt(i, c); i++; }
  im.receiveShadow = true; im.castShadow = false; G.add(im); return im; }
function pzLamp(G, x, y, z, ry = 0) { const l = lampPost(); l.position.set(x, y, z); l.rotation.y = ry; G.add(l);
  l.traverse(o => { if (o.isMesh && o.material === T.lampGlow) o.material = lampMat('lamps'); });
  l.updateMatrixWorld(true); const head = l.localToWorld(_v(0.56, 3.6, 0)); nightSrc(head, 0xffc58a, 8, 4.6, 'lamps'); nightGlow(G, head, 0xffcf8a, 1.4, 0.8, 'lamps'); S.lampHeads.push(head); return l; }
function buildLowerPlaza(G) {
  G.add(plane(40, 44, PM.slab, PZ.X1 + 20, 0, 0, [40 / 2.4, 44 / 2.4])); S.floorM = PM.slab;
  G.add(plane(400, 400, stdM(0x6a6258, 0.95), 0, -0.03, 0, null));
  S.lampHeads = [];
  for (const [x, z, ry] of [[3.7, -5.1, -Math.PI / 2], [3.7, 5.1, Math.PI / 2], [7.5, -8.5, Math.PI / 2], [7.5, 8.5, -Math.PI / 2], [19, -8.5, Math.PI / 2], [19, 8.5, -Math.PI / 2], [30, -8.5, Math.PI / 2], [30, 8.5, -Math.PI / 2]]) pzLamp(G, x, 0, z, ry);
  for (const [x, z, ry] of [[-3.2, -6.5, Math.PI / 2], [-3.2, 6.5, -Math.PI / 2], [-12, -6.5, Math.PI / 2], [-12, 6.5, -Math.PI / 2]]) pzLamp(G, x, PZ.H, z, ry);
  let sd = 3; for (const z of [-13.5, 13.5]) for (const x of [6, 12.5, 19, 25.5, 32]) { const t = pzTree(sd++, 8.5 + hash(sd) * 2); t.position.set(x, 0, z); t.rotation.y = sd; G.add(t);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), PM.grate); gr.rotation.x = -Math.PI / 2; gr.position.set(x, 0.004, z); gr.receiveShadow = true; G.add(gr); }
  fallenLeaves(G, 1400, [3, 34, -16, 16], 5); fallenLeaves(G, 260, [-0.3, 2.66, -3.9, 3.9], 6); fallenLeaves(G, 500, [-17, -0.5, -10.5, 10.5], 7);
  for (const z of [-9.6, 9.6]) for (const x of [-6, -14]) { const t = pzTree(sd++, 8 + hash(sd) * 2); t.position.set(x, PZ.H, z); t.rotation.y = sd; G.add(t); }
  for (const [x, z, ry] of [[12.5, -10.6, 0], [25.5, -10.6, 0], [12.5, 10.6, Math.PI], [25.5, 10.6, Math.PI], [-9, -7.6, 0], [-9, 7.6, Math.PI]]) { const b = bench(); b.position.set(x, x < 0 ? PZ.H : 0, z); b.rotation.y = ry; shadowAll(b); G.add(b); }
  for (const [x, z] of [[9.5, -10.4], [22, 10.4], [-5, 7.8]]) { const b = new THREE.Group(); ad(b, cyl(0.21, 0.19, 0.75, PM.bin, 18)).position.y = 0.42; ad(b, cyl(0.03, 0.03, 0.9, PM.iron, 8)).position.set(0, 0.45, -0.24); b.position.set(x, x < 0 ? PZ.H : 0, z); shadowAll(b); G.add(b); }
  const A = GAcc(); for (let z = -16; z <= 16; z += 1.6) A.add(PM.iron, new THREE.CylinderGeometry(0.06, 0.07, 0.9, 12), 38.6, 0.45, z);
  A.box(PM.granite, 1.6, 0.42, 6, 15, 0.21, -6.5, 0.9); A.box(PM.wax, 0.03, 0.01, 6, 14.2, 0.42, -6.5);                                // un banco de granito en la plaza (para un «manual»)
  A.build(G);
}
// revoco envejecido: color con manchas suaves, chorretones de lluvia bajo las ventanas, zócalo más sucio y alguna mancha de humedad (el lienzo = 4 × 4 m)
function facadeCanvases(rgb, seed, W2 = 512) { const [c, h] = stuccoCanvases(rgb, seed, W2), g = c.getContext('2d'), R = rng(seed + 9);
  for (let i = 0; i < 26; i++) { const x = R() * W2, y = R() * W2 * 0.6, w = 3 + R() * 10, L = 60 + R() * 260, gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(60,50,40,0.16)'); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(x, y, w, L); }
  for (let i = 0; i < 7; i++) { const x = R() * W2, y = R() * W2, r = 30 + R() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r); const lt = R() < 0.5; gr.addColorStop(0, lt ? 'rgba(255,250,240,0.12)' : 'rgba(70,60,50,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return [c, h]; }
// ---- un bloque de pisos (fachada en z = 0 mirando a +z; el edificio va hacia −z). o: { w, n (pisos), col, seed, bal (balcones), shop, ac }
function bloque(o) { const g = new THREE.Group(), R = rng(o.seed), A = GAcc(), w = o.w, n = o.n, G0 = 4.1, FH = 2.95, Ht = G0 + n * FH, d = 9;
  const [sc, shh] = facadeCanvases(o.col.map(v => v * 0.93 + 9), o.seed, 512); const wall = texMat(sc, shh, [w / 4, Ht / 4], { r: 0.9, ns: 0.5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, Ht, d), wall); body.position.set(w / 2, Ht / 2, -d / 2); body.castShadow = body.receiveShadow = true; g.add(body);
  const shut = PM.shutter[o.seed % 4], bays = Math.max(2, Math.round(w / 3.2)), bw = w / bays, band = stdM(new THREE.Color(...o.col.map(c => c / 255)).multiplyScalar(0.86).getHex(), 0.85);
  for (let f = 1; f <= n; f++) A.box(band, w + 0.1, 0.16, 0.06, w / 2, G0 + (f - 1) * FH - 0.02, 0.03);                         // impostas entre pisos
  for (let f = 0; f < n; f++) for (let b = 0; b < bays; b++) { const cx = (b + 0.5) * bw, yf = G0 + f * FH, bal = o.bal && (o.bal === 2 || (b + f + o.seed) % 2 === 0), ww = bal ? 1.0 : 1.15, wh = bal ? 2.2 : 1.45, y0 = bal ? yf + 0.06 : yf + 0.95;
    const lit = R() < 0.36, glass = new THREE.PlaneGeometry(ww, wh); A.add(lit ? PM.lit[Math.floor(R() * 4)] : PM.glass, glass, cx, y0 + wh / 2, 0.005);
    // jambas, dintel y alféizar (sobresalen: la ventana parece hundida y da sombra)
    for (const s of [-1, 1]) A.box(band, 0.12, wh + 0.14, 0.14, cx + s * (ww / 2 + 0.06), y0 + wh / 2, 0.07);
    A.box(band, ww + 0.24, 0.13, 0.14, cx, y0 + wh + 0.065, 0.07); if (!bal) A.box(band, ww + 0.34, 0.06, 0.24, cx, y0 - 0.03, 0.12);
    // marco y persiana bajada a medias (cada una a una altura)
    const fm = o.seed % 3 === 0 ? PM.frameA : PM.frameW; A.box(fm, 0.05, wh, 0.04, cx, y0 + wh / 2, 0.03); A.box(fm, ww, 0.05, 0.04, cx, y0 + 0.025, 0.03);
    const p = R() < 0.15 ? 1 : R() * 0.75; if (p > 0.02) A.box(shut, ww, wh * p, 0.03, cx, y0 + wh - wh * p / 2, 0.045);
    if (bal) { const yb = yf; A.box(PM.plinth, ww + 0.7, 0.12, 0.8, cx, yb - 0.06, 0.4);
      for (const yy of [yb + 0.1, yb + 1.0]) A.box(PM.iron, ww + 0.68, 0.035, 0.035, cx, yy, 0.78); for (const s of [-1, 1]) A.box(PM.iron, 0.035, 0.035, 0.76, cx + s * (ww / 2 + 0.33), yb + 1.0, 0.4);
      for (let k = 0, nb = Math.round((ww + 0.66) / 0.11); k <= nb; k++) A.box(PM.iron, 0.014, 0.9, 0.014, cx - (ww + 0.66) / 2 + k * (ww + 0.66) / nb, yb + 0.55, 0.78);
      for (const s of [-1, 1]) for (let k = 1; k < 6; k++) A.box(PM.iron, 0.014, 0.9, 0.014, cx + s * (ww / 2 + 0.33), yb + 0.55, 0.78 - k * 0.13);
      const r = R(); if (r < 0.22) { A.box(PM.ac, 0.78, 0.52, 0.28, cx - 0.2, yb + 0.26, 0.55); A.add(PM.acG, new THREE.CircleGeometry(0.18, 18), cx - 0.2, yb + 0.26, 0.692); }
      else if (r < 0.45) { A.box(PM.pot, 0.5, 0.25, 0.25, cx + 0.25, yb + 0.12, 0.6); A.add(PM.plant, new THREE.IcosahedronGeometry(0.24, 1), cx + 0.25, yb + 0.42, 0.6); } }
    else if (o.ac && R() < 0.14) { A.box(PM.ac, 0.78, 0.52, 0.3, cx, y0 - 0.42, 0.17); A.add(PM.acG, new THREE.CircleGeometry(0.18, 18), cx, y0 - 0.42, 0.322); } }
  // cornisa, pretil y cosas del tejado
  A.box(band, w + 0.3, 0.26, 0.42, w / 2, Ht + 0.13, 0.12); A.box(wall, w, 0.75, 0.26, w / 2, Ht + 0.5, 0.0); A.box(PM.roof, w - 0.4, 0.05, d - 0.6, w / 2, Ht + 0.02, -d / 2);
  for (let k = 0; k < 2; k++) if (R() < 0.7) A.add(PM.steelD, new THREE.CylinderGeometry(0.5, 0.5, 1.2, 16), 1.5 + R() * (w - 3), Ht + 0.6, -2 - R() * 5);
  if (R() < 0.6) A.add(PM.steelD, new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), 1 + R() * (w - 2), Ht + 1.2, -1.5);
  // planta baja: zócalo, locales con persiana metálica (bajada o subida con el local encendido) y el portal
  A.box(PM.plinth, w, 0.7, 0.08, w / 2, 0.35, 0.04, 1);
  for (let b = 0; b < bays; b++) { const cx = (b + 0.5) * bw, wo = bw - 0.7, kind = o.shop && o.shop[b] !== undefined ? o.shop[b] : (R() < 0.5 ? 'cerrado' : 'abierto');
    for (const s of [-1, 1]) A.box(band, 0.3, G0 - 0.1, 0.16, cx + s * (wo / 2 + 0.15), (G0 - 0.1) / 2, 0.08);
    A.box(band, wo + 0.6, 0.35, 0.16, cx, G0 - 0.28, 0.08);
    if (kind === 'portal') { A.box(PM.door, 1.3, 2.6, 0.06, cx, 1.3, 0.02); A.add(PM.glass, new THREE.PlaneGeometry(0.9, 0.9), cx, 2.0, 0.055); A.box(PM.frameA, 0.03, 0.4, 0.04, cx + 0.45, 1.25, 0.07); A.add(PM.glass, new THREE.PlaneGeometry(wo, 0.8), cx, 3.2, 0.005); }
    else if (kind === 'cerrado') A.box(PM.metalShutter, wo, 3.0, 0.05, cx, 1.5 + 0.2, 0.02);
    else { A.add(PM.shopIn, new THREE.PlaneGeometry(wo, 2.9), cx, 1.65, -0.02); A.box(PM.frameA, wo, 0.06, 0.06, cx, 2.0, 0.03); A.box(PM.frameA, 0.06, 2.9, 0.06, cx, 1.65, 0.03); A.box(PM.metalShutter, wo, 0.55, 0.08, cx, 3.05, 0.03);
      if (kind === 'bar' || kind === 'toldo') { const aw = new THREE.Mesh(new THREE.PlaneGeometry(wo + 0.4, 1.6), PM.awning[(o.seed + b) % 3]); aw.position.set(cx, 3.1, 0.65); aw.rotation.x = -1.05; aw.castShadow = true; g.add(aw); }
    } }
  if (o.farmacia) { const fx = (o.farmacia + 0.5) * bw, cr = new THREE.Group(); cr.position.set(fx, G0 + 0.6, 0.6); g.add(cr); ad(cr, box(0.18, 0.62, 0.12, PM.green)); ad(cr, box(0.62, 0.18, 0.12, PM.green)); ad(cr, box(0.05, 0.05, 0.5, PM.iron, 0, 0, -0.3)); g.userData.cross = cr; }
  A.build(g); g.userData.w = w; g.userData.H = Ht; return g; }
// los edificios que rodean la plaza (cuatro hileras con calle o acera delante)
function buildBlocks(G) { const cols = [[214, 172, 116], [194, 130, 98], [230, 218, 192], [224, 204, 152], [212, 162, 142], [236, 232, 222], [200, 166, 126], [222, 194, 156]];
  let sd = 11; const put = (x, z, ry, w, n, extra = {}) => { const b = bloque({ w, n, col: cols[sd % cols.length], seed: sd, bal: sd % 3 === 0 ? 2 : 1, ac: true, ...extra }); sd++; b.position.set(x, 0, z); b.rotation.y = ry; G.add(b); return b; };
  // al oeste (al fondo cuando se mira escalera abajo): fachadas en x = 40 mirando a −x
  let z = -22; for (const [w, n, ex] of [[11, 6, {}], [9.5, 5, { shop: ['toldo', 'portal', 'cerrado'] }], [12.5, 7, { farmacia: 1, shop: ['abierto', 'abierto', 'portal', 'cerrado'] }], [10, 6, {}], [9, 5, { shop: ['bar', 'bar', 'portal'] }]]) { put(40, z + w, -Math.PI / 2, w, n, ex); z += w + 0.2; }
  // al norte y al sur (a los lados): fachadas en z = ∓22 mirando al centro
  let x = -20; for (const [w, n] of [[12, 6], [10, 5], [11.5, 7], [9.5, 5], [12, 6], [10.5, 6]]) { put(x, -22, 0, w, n); put(x + w, 22, Math.PI, w, n); x += w + 0.2; }
  // al este (detrás de la terraza, al fondo cuando se mira escalera arriba): fachadas en x = −20 mirando a +x
  z = 22; for (const [w, n] of [[10, 6], [12, 7], [9, 5], [11, 6], [10, 6]]) { put(-20, z - w, Math.PI / 2, w, n); z -= w + 0.2; }
  // calle de asfalto delante de la hilera del oeste, con bordillo
  const [ac, ah] = asphaltCanvases(13); const road = texMat(ac, ah, [1, 1], { r: 0.9, ns: 0.5 }); G.add(plane(7, 48, road, 36, 0.005, 0, [3.5, 24])); G.add(gbox(0.22, 0.14, 48, PM.granite, 32.5, 0.07, 0));
  S.roadM = road;
  // una iglesia con campanario al fondo (encima de los tejados, por el este)
  const tw = new THREE.Group(); tw.position.set(-34, 0, -6); G.add(tw); const [tc, th] = stuccoCanvases([214, 196, 160], 99, 256); const tm = texMat(tc, th, [2, 6], { r: 0.9, ns: 0.5 });
  ad(tw, box(5, 30, 5, tm, 0, 15, 0)); ad(tw, box(5.6, 0.5, 5.6, tm, 0, 30.2, 0)); ad(tw, box(4.2, 4, 4.2, tm, 0, 32.4, 0)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, ar = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), PM.glass); ar.position.set(Math.sin(a) * 2.11, 32.3, Math.cos(a) * 2.11); ar.rotation.y = a; tw.add(ar); }
  const sp = new THREE.Mesh(new THREE.ConeGeometry(3.0, 5, 4), stdM(0x7a4a36, 0.8)); sp.position.y = 36.9; sp.rotation.y = Math.PI / 4; tw.add(sp); shadowAll(tw);
}
function buildPlaza(G) { townMats(); plazaMats(); buildStairs(G); buildLowerPlaza(G); buildBlocks(G); }
