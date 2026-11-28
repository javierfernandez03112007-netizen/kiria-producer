// ---------------------------------------------------------------- «Intento 200»: EL MONOPATÍN (tabla de arce de 7 capas con lija gastada, ejes de aluminio y ruedas de 53 mm)
// Ejes de la tabla: x a lo largo (morro en +x, cola en −x), y arriba (normal del tablero), z a lo ancho (ruedas en ±z). El origen es el centro de la
// tabla, a media altura del tablero en la parte plana: apoyada en el suelo queda a BD.GY de él. Medidas reales: 81 × 20,5 cm, distancia entre ejes
// 36 cm, colas que suben 5,8 cm en 16,5 cm, cóncavo de 5,5 mm, ruedas de 53 mm de diámetro y 33 mm de ancho, ejes de 21 cm.
const BD = { L: 0.81, W: 0.205, TH: 0.012, KICK: 0.165, KH: 0.058, CONC: 0.0055, WB: 0.36, WR: 0.0265, WW: 0.033, AXL: 0.105, TRH: 0.052 };
BD.GY = BD.TH / 2 + BD.TRH + BD.WR;
const deckHW = u => { const e = BD.L / 2 - BD.W / 2, a = Math.abs(u); return a <= e ? BD.W / 2 : Math.sqrt(Math.max(0, (BD.W / 2) ** 2 - (a - e) ** 2)); };
const deckKick = u => { const a = Math.abs(u) - (BD.L / 2 - BD.KICK); return a > 0 ? BD.KH * Math.pow(a / BD.KICK, 1.6) : 0; };
// altura de la cara de arriba de la tabla en (u, v) (v de −1 a 1 a lo ancho), en el marco de la tabla
const deckTopY = (u, v) => BD.TH / 2 + deckKick(u) + BD.CONC * v * v * (1 - ss(clamp((Math.abs(u) - 0.17) / 0.12)));
// lija (casi negra, con grano que brilla un poco) y desgaste donde van los pies; dibujo de abajo (original: un sol con rayas) con arañazos de deslizar
function boardTextures() {
  const c = cnv(1024, 256), g = c.getContext('2d'), R = rng(61); g.fillStyle = '#151515'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 26000; i++) { const v = 20 + R() * 40; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(R() * 1024, R() * 256, 1 + R(), 1 + R()); }
  for (const [x, r] of [[205, 110], [640, 120], [890, 70]]) { const gr = g.createRadialGradient(x, 128, 0, x, 128, r); gr.addColorStop(0, 'rgba(120,118,112,0.32)'); gr.addColorStop(1, 'rgba(120,118,112,0)'); g.fillStyle = gr; g.fillRect(x - r, 0, 2 * r, 256); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(150,150,145,${0.1 + R() * 0.15})`; g.lineWidth = 1 + R() * 2; const x = 120 + R() * 800, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 60, y + (R() - 0.5) * 30); g.stroke(); }
  const grip = texOf(c, [1, 1]); const hc = cnv(512, 128), hg2 = hc.getContext('2d'), R2 = rng(62); hg2.fillStyle = '#808080'; hg2.fillRect(0, 0, 512, 128); for (let i = 0; i < 22000; i++) { const v = (60 + R2() * 160) | 0; hg2.fillStyle = `rgb(${v},${v},${v})`; hg2.fillRect(R2() * 512, R2() * 128, 1, 1); }
  const gripN = normalFrom(hc, 5);
  const b = cnv(1024, 256), bg = b.getContext('2d'), R3 = rng(63); const gr = bg.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#f2a23a'); gr.addColorStop(0.5, '#e0523a'); gr.addColorStop(1, '#8e2a5a'); bg.fillStyle = gr; bg.fillRect(0, 0, 1024, 256);
  bg.fillStyle = '#f6e7c6'; bg.beginPath(); bg.arc(512, 150, 92, Math.PI, 0); bg.fill(); for (let k = 0; k < 6; k++) { bg.fillStyle = k % 2 ? '#f6e7c6' : '#2a1630'; bg.fillRect(380, 156 + k * 14, 264, 7); }
  bg.fillStyle = '#2a1630'; bg.fillRect(0, 236, 1024, 20); bg.fillRect(0, 0, 1024, 12);
  for (let i = 0; i < 160; i++) { const x = R3() < 0.5 ? R3() * 260 : 760 + R3() * 264, y = R3() * 256; bg.strokeStyle = `rgba(235,222,200,${0.25 + R3() * 0.5})`; bg.lineWidth = 0.6 + R3() * 1.8; bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + 30 + R3() * 120, y + (R3() - 0.5) * 6); bg.stroke(); }
  for (let i = 0; i < 70; i++) { const x = 300 + R3() * 420, y = 100 + R3() * 60; bg.strokeStyle = `rgba(235,222,200,${0.2 + R3() * 0.4})`; bg.lineWidth = 0.8 + R3() * 2.2; bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + (R3() - 0.5) * 16, y + 20 + R3() * 50); bg.stroke(); }
  const art = texOf(b, [1, 1]);
  const p = cnv(256, 32), pg = p.getContext('2d'); for (let k = 0; k < 7; k++) { pg.fillStyle = k % 2 ? '#d8b98a' : '#ecd5a8'; pg.fillRect(0, k * 32 / 7, 256, 32 / 7 + 0.5); pg.fillStyle = 'rgba(90,60,30,0.5)'; pg.fillRect(0, k * 32 / 7, 256, 0.6); }
  const plies = texOf(p, [6, 1]);
  return { grip, gripN, art, plies }; }
function deckGeo(NU = 64, NV = 10) { const top = [], bot = [], uvT = [], uvB = [], idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = -BD.L / 2 + BD.L * i / NU, v = j / NV * 2 - 1, z = v * deckHW(u), y = deckTopY(u, v);
    top.push(u, y, z); bot.push(u, y - BD.TH, z); uvT.push(i / NU, j / NV); uvB.push(i / NU, j / NV); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const mk = (pos, uv, flip) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(flip ? idx.map((_, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]]) : idx.slice()); g.computeVertexNormals(); return g; };
  const gT = mk(top, uvT, false), gB = mk(bot, uvB, true);
  // canto: la vuelta al contorno, de la cara de arriba a la de abajo
  const ring = []; for (let i = 0; i <= NU; i++) ring.push([i, NV]); for (let i = NU - 1; i >= 1; i--) ring.push([i, 0]);
  const rp = [], ru = [], ri = []; let s = 0;
  for (let k = 0; k <= ring.length; k++) { const [i, j] = ring[k % ring.length], q = (i * (NV + 1) + j) * 3; if (k > 0) { const [pi, pj] = ring[(k - 1) % ring.length], pq = (pi * (NV + 1) + pj) * 3; s += Math.hypot(top[q] - top[pq], top[q + 2] - top[pq + 2]); }
    rp.push(top[q], top[q + 1], top[q + 2], bot[q], bot[q + 1], bot[q + 2]); ru.push(s * 4, 1, s * 4, 0); }
  for (let k = 0; k < ring.length; k++) { const a = k * 2; ri.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const gR = new THREE.BufferGeometry(); gR.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); gR.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); gR.setIndex(ri); gR.computeVertexNormals();
  return { gT, gB, gR }; }
// rueda: perfil torneado (canto redondeado, banda de rodadura) alrededor del eje z; con el rodamiento y su tapa en el centro
function wheelGeo() { const r = BD.WR, w = BD.WW / 2, c = 0.0065, P = [new THREE.Vector2(0.011, -w)];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * i / 6; P.push(new THREE.Vector2(r - c + Math.cos(a) * c, -w + c + Math.sin(a) * c)); }
  for (let i = 0; i <= 6; i++) { const a = (Math.PI / 2) * i / 6; P.push(new THREE.Vector2(r - c + Math.cos(a) * c, w - c + Math.sin(a) * c)); }
  P.push(new THREE.Vector2(0.011, w)); const g = new THREE.LatheGeometry(P, 36); g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g; }
function skateboard(o = {}) { const B = new THREE.Group(), tx2 = S.boardTex || (S.boardTex = boardTextures());
  const grip = new THREE.MeshStandardMaterial({ map: tx2.grip, normalMap: tx2.gripN, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.92 });
  const art = new THREE.MeshStandardMaterial({ map: tx2.art, roughness: 0.42, clearcoat: 0 }), wood = new THREE.MeshStandardMaterial({ map: tx2.plies, roughness: 0.7 });
  const D = deckGeo(); for (const [g, m] of [[D.gT, grip], [D.gB, art], [D.gR, wood]]) { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; B.add(me); }
  const alu = new THREE.MeshStandardMaterial({ color: 0xc4c7cb, roughness: 0.32, metalness: 0.9 }), aluD = new THREE.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.38, metalness: 0.85 }), steelB = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.35, metalness: 0.9 });
  const bush = stdM(o.bush ?? 0xe8a22a, 0.55), ureth = new THREE.MeshPhysicalMaterial({ color: o.wheel ?? 0xf1e7d2, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 }), core = stdM(0x2a2a2e, 0.35, { metalness: 0.6 }), shield = stdM(o.shield ?? 0xc8332e, 0.4);
  const wg = wheelGeo(); B.userData.wheels = []; B.userData.trucks = [];
  for (const s of [-1, 1]) { const T2 = new THREE.Group(); T2.position.set(s * BD.WB / 2, -BD.TH / 2, 0); B.add(T2); B.userData.trucks.push(T2);
    ad(T2, box(0.056, 0.007, 0.078, alu, 0, -0.0035, 0));
    for (const [dx, dz] of [[-0.027, -0.02], [-0.027, 0.02], [0.027, -0.02], [0.027, 0.02]]) { const bt = cyl(0.0045, 0.0045, 0.0012, steelB, 10); bt.position.set(s * BD.WB / 2 + dx, deckTopY(s * BD.WB / 2 + dx, dz / (BD.W / 2)) + 0.0004, dz); B.add(bt); }
    const kp = cyl(0.0052, 0.0052, 0.036, steelB, 10); kp.position.set(-s * 0.006, -0.022, 0); kp.rotation.z = -s * 0.6; T2.add(kp);
    for (const y of [-0.016, -0.034]) { const bu = cyl(0.0125, 0.0125, 0.011, bush, 16); bu.position.set(-s * 0.004 * (y < -0.02 ? 2 : 1), y, 0); bu.rotation.z = -s * 0.6; T2.add(bu); }
    const hb = rboxM(0.034, 0.028, 0.062, 0.008, alu, 2); hb.position.set(s * 0.004, -0.037, 0); T2.add(hb);
    const hg = cyl(0.0112, 0.0112, 0.158, alu, 18); hg.rotation.x = Math.PI / 2; hg.position.set(0, -BD.TRH, 0); T2.add(hg);
    const ax = cyl(0.004, 0.004, 2 * BD.AXL + 0.012, steelB, 8); ax.rotation.x = Math.PI / 2; ax.position.set(0, -BD.TRH, 0); T2.add(ax);
    for (const z of [-1, 1]) { const W = new THREE.Group(); W.position.set(0, -BD.TRH, z * (BD.AXL - BD.WW / 2 - 0.001)); T2.add(W); B.userData.wheels.push(W);
      const wm = new THREE.Mesh(wg, ureth); wm.castShadow = true; wm.receiveShadow = true; W.add(wm);
      const c1 = cyl(0.0112, 0.0112, BD.WW * 0.86, core, 18); c1.rotation.x = Math.PI / 2; W.add(c1); const c2 = cyl(0.0085, 0.0085, BD.WW * 0.9, shield, 16); c2.rotation.x = Math.PI / 2; W.add(c2);
      const nut = cyl(0.0055, 0.0055, 0.006, steelB, 6); nut.rotation.x = Math.PI / 2; nut.position.z = z * BD.WW * 0.5; W.add(nut); } }
  B.userData.spin = 0; return B; }
// giro de las ruedas (d = metros recorridos)
function boardRoll(B, d) { for (const W of B.userData.wheels) W.rotation.z = -d / BD.WR; }
