// ---------------------------------------------------------------- «Así funciona: el chip»: LA MÁQUINA SE MONTA (30 AÑOS) Y VIAJA EN 250 CAJAS
// Montaje: cada pieza de la máquina llega a su sitio desde fuera, una tras otra (vista despiezada que se cierra). Cajas: la máquina se encoge pieza a pieza
// y en su lugar aparecen 250 cajas de madera apiladas (se cuentan). Final: las cajas vuelan hacia un punto y de ahí crece el móvil (grande, en la sala).
const CRT = { N: 250, size: [0.8, 0.62, 0.62] };
function crateTex() { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#b98a55'; g.fillRect(0, 0, w, h); const R = rng(12);
  for (let i = 0; i < 6; i++) { const y = i * h / 6; g.fillStyle = `rgb(${170 + R() * 30 | 0},${120 + R() * 25 | 0},${70 + R() * 20 | 0})`; g.fillRect(0, y + 3, w, h / 6 - 6); g.strokeStyle = 'rgba(70,45,20,0.35)'; g.lineWidth = 2;
    for (let k = 0; k < 9; k++) { g.beginPath(); const yy = y + 8 + R() * (h / 6 - 16); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + R() * 6 - 3, w * 0.7, yy + R() * 6 - 3, w, yy); g.stroke(); } }
  g.fillStyle = '#7a5530'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26); g.fillRect(0, 0, 26, h); g.fillRect(w - 26, 0, 26, h);
  g.strokeStyle = 'rgba(30,22,14,0.8)'; g.lineWidth = 10; g.beginPath(); g.moveTo(w * 0.42, h * 0.62); g.lineTo(w * 0.42, h * 0.38); g.moveTo(w * 0.36, h * 0.45); g.lineTo(w * 0.42, h * 0.36); g.lineTo(w * 0.48, h * 0.45);
  g.moveTo(w * 0.6, h * 0.62); g.lineTo(w * 0.6, h * 0.38); g.moveTo(w * 0.54, h * 0.45); g.lineTo(w * 0.6, h * 0.36); g.lineTo(w * 0.66, h * 0.45); g.stroke(); }); }
function buildCrates(parent) { const G = new THREE.Group(); parent.add(G); CRT.G = G;
  const m = new THREE.MeshStandardMaterial({ map: crateTex(), roughness: 0.82, metalness: 0, envMapIntensity: 0.4 });
  CRT.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(...CRT.size), m, CRT.N); CRT.mesh.castShadow = true; CRT.mesh.receiveShadow = true; CRT.mesh.frustumCulled = false; G.add(CRT.mesh);
  // sitio de cada caja: pila de 10 × 5 × 5 donde estaba la máquina (centro x ≈ 1,5)
  const [sx, sy, sz] = CRT.size, R = rng(4); CRT.slot = []; let i = 0;
  for (let y = 0; y < 5; y++) for (let z = 0; z < 5; z++) for (let x = 0; x < 10; x++) { if (i >= CRT.N) break; CRT.slot.push({ p: [1.5 + (x - 4.5) * (sx + 0.04), sy / 2 + y * (sy + 0.02), (z - 2) * (sz + 0.04)], r: (R() - 0.5) * 0.06, d: i / CRT.N, rnd: [R(), R(), R()] }); i++; }
  // orden de aparición: de abajo arriba
  return G; }
// las piezas de la máquina: se guarda su sitio y una dirección «de despiece» para montarla y desmontarla
function machineParts(M) { if (M.userData.parts) return M.userData.parts; const R = rng(21), parts = [];
  M.children.forEach((o, i) => { const p0 = o.position.clone(), dir = _v(R() - 0.5, R() * 0.8 + 0.2, R() - 0.5).normalize(); parts.push({ o, p0, s0: o.scale.clone(), dir, d: R() * 0.75 + (p0.y > 2.4 ? 0.2 : 0) }); });
  M.userData.parts = parts; return parts; }
// build: 0–1 (montaje; 1 = entera) · pack: 0–1 (se encoge pieza a pieza al convertirse en cajas)
function machineAssembly(M, build, pack) { const parts = machineParts(M);
  for (const P of parts) { const a = eio(clamp((build - P.d * 0.7) / 0.3)), k = eio(clamp((pack - P.d * 0.6) / 0.4));
    P.o.position.copy(P.p0).addScaledVector(P.dir, 6 * (1 - a)); P.o.scale.copy(P.s0).multiplyScalar(Math.max(0.001, (0.15 + 0.85 * a) * (1 - k))); P.o.visible = a > 0.001 && k < 0.999; } }
const _mc = new THREE.Matrix4(), _qc = new THREE.Quaternion(), _ec = new THREE.Euler(), _pc = new THREE.Vector3(), _sc = new THREE.Vector3();
// count: 0–250 (cajas que han llegado) · gather: 0–1 (vuelan hacia «to», el centro del móvil grande, y se encogen)
function cratesAt(t, s, to) { const n = s.count ?? 0, ga = clamp(s.gather ?? 0); CRT.mesh.visible = n > 0.01 && ga < 0.999; if (!CRT.mesh.visible) return;
  for (let i = 0; i < CRT.N; i++) { const S2 = CRT.slot[i], k = clamp(n - i), e = eo(k), g = eio(clamp((ga - S2.d * 0.5) / 0.5));
    _pc.set(S2.p[0], S2.p[1] + 1.2 * (1 - e), S2.p[2]); if (to) _pc.lerp(to, g);
    _ec.set(S2.rnd[0] * 0.6 * g, S2.r + S2.rnd[1] * 3 * g, S2.rnd[2] * 0.6 * g); _qc.setFromEuler(_ec); _sc.setScalar(Math.max(0.001, (k > 0 ? 0.6 + 0.4 * e : 0.001) * (1 - 0.9 * g)));
    _mc.compose(_pc, _qc, _sc); CRT.mesh.setMatrixAt(i, _mc); } CRT.mesh.instanceMatrix.needsUpdate = true; }
