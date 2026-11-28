// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: EL PUENTE DE HORMIGÓN (en Wörgl se hizo con ese dinero el del Müllnertal)
// Se monta en el aire pieza a pieza mientras el billete pasa por encima: arco, tablero, pretiles y farolas de las dos orillas.
const BRG = { pieces: [] };
function buildBridge(G) { const x0 = RIVER.x0 - 0.4, x1 = RIVER.x1 + 0.4, L = x1 - x0, xc = (x0 + x1) / 2, W = 6.4, R = rng(19);
  const add = (geo, P, delay) => { const m = new THREE.Mesh(geo, WM.concrete); m.castShadow = m.receiveShadow = true; G.add(m);
    const from = P.clone().add(_v((R() - 0.5) * 3, -3.5 - R() * 3, (R() - 0.5) * 6)); BRG.pieces.push({ m, P, from, rot: _v(R() * 3, R() * 3, R() * 3), delay }); };
  // dos arcos (uno a cada lado), en dovelas
  const N = 12; for (const z of [-W / 2 + 0.35, W / 2 - 0.35]) for (let i = 0; i < N; i++) { const a0 = Math.PI * i / N, a1 = Math.PI * (i + 1) / N, am = (a0 + a1) / 2, rx = L / 2, ry = 1.05;
    const P = _v(xc - Math.cos(am) * rx, -1.15 + Math.sin(am) * ry * 1.05, z); const seg = Math.hypot(Math.cos(a0) - Math.cos(a1), Math.sin(a0) - Math.sin(a1)) * rx * 1.05;
    const g = new THREE.BoxGeometry(seg, 0.32, 0.6); g.rotateZ(Math.atan2(Math.sin(a1) * ry - Math.sin(a0) * ry, -(Math.cos(a1) - Math.cos(a0)) * rx)); add(g, P, i / N * 0.35 + (z > 0 ? 0.05 : 0)); }
  // tablero en losas
  for (let i = 0; i < 8; i++) { const sx = L / 8, P = _v(x0 + sx * (i + 0.5), -0.12, 0); add(new THREE.BoxGeometry(sx * 1.01, 0.24, W), P, 0.35 + i * 0.05); }
  // pretiles
  for (const z of [-W / 2 + 0.12, W / 2 - 0.12]) for (let i = 0; i < 4; i++) { const sx = L / 4, P = _v(x0 + sx * (i + 0.5), 0.45, z); add(new THREE.BoxGeometry(sx, 0.7, 0.18), P, 0.75 + i * 0.05 + (z > 0 ? 0.02 : 0)); }
}
// k de 0 a 1 por pieza según el tiempo (cada una vuela desde abajo y encaja con un pequeño rebote)
function bridgeAt(t) { BRG.t0 = TT.bridge; BRG.t1 = TT.bridge + 0.95; const T = BRG.t1 - BRG.t0;
  for (const p of BRG.pieces) { const s = (t - BRG.t0 - p.delay * T) / (0.25 * T), k = clamp(s); p.m.visible = s > 0 || t > BRG.t1;
    if (t < BRG.t0) { p.m.visible = false; continue; } const e = k < 1 ? 1 - Math.pow(1 - k, 3) : 1, over = k >= 1 ? 0 : Math.sin(k * Math.PI) * 0.06;
    p.m.position.copy(p.from).lerp(p.P, e); p.m.position.y += over; p.m.rotation.set(p.rot.x * (1 - e), p.rot.y * (1 - e), p.rot.z * (1 - e)); } }
