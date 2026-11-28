// ---------------------------------------------------------------- «Intento 200»: LA LLUVIA (gotas que caen alrededor de la cámara, salpicaduras en el suelo, suelo mojado
// que brilla y refleja las farolas como estelas, y la ropa empapada)
const RAIN = { n: 5200, box: [16, 12, 16] };
function buildRain(G) {
  const pos = new Float32Array(RAIN.n * 6), R = rng(31), seeds = []; for (let i = 0; i < RAIN.n; i++) seeds.push([R(), R(), R(), 0.75 + R() * 0.5]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: 0xc8d4e8, transparent: true, opacity: 0.0, depthWrite: false, fog: true });
  RAIN.lines = new THREE.LineSegments(g, m); RAIN.lines.frustumCulled = false; G.add(RAIN.lines); RAIN.seeds = seeds; RAIN.m = m;
  // salpicaduras: anillos que se abren y se apagan (puntos con textura de anillo)
  const ns = 900, sp = new Float32Array(ns * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const c = cnv(64, 64), x = c.getContext('2d'); x.strokeStyle = 'rgba(230,236,248,0.95)'; x.lineWidth = 4; x.beginPath(); x.ellipse(32, 40, 26, 12, 0, 0, 7); x.stroke(); x.fillStyle = 'rgba(240,244,255,0.9)'; x.beginPath(); x.arc(32, 22, 4, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); RAIN.splM = new THREE.PointsMaterial({ map: t, size: 0.09, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, color: 0xdfe6f2 });
  RAIN.spl = new THREE.Points(sg, RAIN.splM); RAIN.spl.frustumCulled = false; G.add(RAIN.spl); RAIN.ns = ns; RAIN.splSeeds = Array.from({ length: ns }, () => [R(), R(), R()]);
  // estelas de las farolas en el suelo mojado (planos tumbados, alargados hacia la cámara)
  const sc = cnv(64, 256), sx = sc.getContext('2d'), gr = sx.createRadialGradient(32, 128, 0, 32, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 256);
  const st = new THREE.CanvasTexture(sc); RAIN.streaks = S.lampHeads.map(h => { const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st, color: 0xffc58a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    me.rotation.x = -Math.PI / 2; me.renderOrder = 2; G.add(me); return { me, h }; });
}
// cada fotograma: k = cuánto llueve (0–1), wet = cuánto brilla el suelo (0–1), dt para alargar las gotas como una cámara (obturador)
function rainAt(t, k, wet) { const L = RAIN.lines, a = L.geometry.attributes.position, B = RAIN.box, C = cam.position, v = 9.5, len = clamp(v / 60 * 1.1, 0.08, 0.4);
  RAIN.m.opacity = 0.34 * k; L.visible = k > 0.01;
  if (L.visible) { const nOn = Math.floor(RAIN.n * k); for (let i = 0; i < RAIN.n; i++) { const s = RAIN.seeds[i];
    if (i >= nOn) { a.setXYZ(i * 2, 0, -99, 0); a.setXYZ(i * 2 + 1, 0, -99, 0); continue; }
    const x = C.x + (((s[0] * B[0] + 37.1 * i) % B[0]) - B[0] / 2), z = C.z + (((s[2] * B[2] + 53.7 * i) % B[2]) - B[2] / 2), y = ((s[1] * B[1] - t * v * s[3]) % B[1] + B[1]) % B[1] + Math.max(-1, C.y - B[1] * 0.45);
    a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x + 0.03 * len, y - len * s[3], z + 0.01 * len); } a.needsUpdate = true; }
  // salpicaduras: cada una vive 0,14 s en un sitio al azar cerca de la cámara
  const sp = RAIN.spl.geometry.attributes.position; RAIN.splM.opacity = 0.75 * k; RAIN.spl.visible = k > 0.01;
  if (RAIN.spl.visible) { for (let i = 0; i < RAIN.ns; i++) { const s = RAIN.splSeeds[i], ph = (t / 0.14 + s[2] * 40) | 0, R = rng(i * 7919 + ph * 104729), x = C.x + (R() - 0.5) * 12, z = C.z + (R() - 0.5) * 12;
    if (R() > k) { sp.setXYZ(i, 0, -99, 0); continue; } sp.setXYZ(i, x, groundY(x, z) + 0.02, z); } sp.needsUpdate = true; }
  // suelo mojado: más oscuro y liso (brilla), y las estelas de las farolas
  for (const m of [PM.slab, PM.slabT, PM.granite, PM.graniteD, S.roadM]) { if (!m) continue; if (m.userData.r0 === undefined) { m.userData.r0 = m.roughness; m.userData.c0 = m.color.clone(); }
    m.roughness = lerp(m.userData.r0, 0.22, wet); m.color.copy(m.userData.c0).multiplyScalar(lerp(1, 0.62, wet)); }
  for (const { me, h } of RAIN.streaks) { const lit = S.lampK ?? 0; if (wet * lit < 0.02) { me.visible = false; continue; } me.visible = true;
    const M = _v(h.x, -h.y, h.z), d = M.clone().sub(C), s = C.y / Math.max(1e-3, C.y - M.y), P = C.clone().addScaledVector(d, s); P.y = groundY(P.x, P.z) + 0.012;
    const dist = C.distanceTo(P), fw = _v(d.x, 0, d.z).normalize(); me.position.copy(P); me.rotation.set(-Math.PI / 2, 0, Math.atan2(fw.x, fw.z) + Math.PI);
    me.scale.set(0.35 + dist * 0.025, 1.2 + dist * 0.28, 1); me.material.opacity = 0.55 * wet * lit; }
}
// ropa y piel mojadas (más oscuras y con brillo)
function wetPerson(p, k) { p.traverse(o => { if (!o.isMesh || !o.material || o.material.userData.U) return; const m = o.material; if (m.userData.wc0 === undefined) { m.userData.wc0 = m.color.clone(); m.userData.wr0 = m.roughness; }
  m.color.copy(m.userData.wc0).multiplyScalar(lerp(1, 0.68, k)); m.roughness = lerp(m.userData.wr0, 0.35, k); }); }
