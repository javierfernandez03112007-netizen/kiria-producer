// ---------------------------------------------------------------- «Así funciona: el chip»: DENTRO DE LA MÁQUINA (la fuente de luz)
// La cámara de vacío (esfera oscura detrás de la ventanilla): arriba la boquilla que suelta las gotas de estaño, abajo el recogedor, detrás el colector
// (un espejo cóncavo con un agujero en el centro por donde entra el láser). En el centro, el punto donde el láser alcanza cada gota.
// Modo rápido (frase 1): estelas de gotas cayendo (50.000 por segundo) y el resplandor violeta continuo.
// Modo lento (frase 4): una sola gota a cámara lenta: primer disparo de láser → se aplasta como una tortita → segundo disparo → plasma.
const EUV = {};
function glowTex() { return canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
function buildChamber(parent) { const C = MCH.chamber, G = new THREE.Group(); G.position.copy(C); parent.add(G); EUV.G = G; EUV.C = C;
  const wallM = new THREE.MeshStandardMaterial({ color: 0x121118, metalness: 0.6, roughness: 0.45, side: THREE.BackSide, envMapIntensity: 0.5 });
  G.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 64, 32), wallM));
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a8f98, metalness: 1, roughness: 0.25, envMapIntensity: 0.7 });
  for (let i = -2; i <= 2; i++) { const r = Math.sqrt(0.25 - (i * 0.15) ** 2) - 0.004; const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 8, 96), steel); rib.rotation.x = Math.PI / 2; rib.position.y = i * 0.15; G.add(rib); }
  // colector: espejo cóncavo dorado-violeta (multicapa) con agujero central, detrás del punto de impacto (−z)
  const colM = new THREE.MeshPhysicalMaterial({ color: 0xc9a46a, metalness: 1, roughness: 0.06, iridescence: 0.9, iridescenceIOR: 1.7, iridescenceThicknessRange: [200, 700], envMapIntensity: 1.3, side: THREE.DoubleSide });
  { const R = 0.55, a0 = Math.asin(0.045 / R), a1 = Math.asin(0.3 / R); const dish = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 24, 0, Math.PI * 2, a0, a1 - a0), colM);
    dish.rotation.x = -Math.PI / 2; dish.position.z = -0.3 + R; G.add(dish); EUV.collector = dish; EUV.colM = colM;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 10, 96), steel); rim.position.z = -0.3 + R - R * Math.cos(a1); G.add(rim); }
  // boquilla de las gotas (arriba) y recogedor (abajo)
  { const n = cyl(0.025, 0.025, 0.16, steel, 24); n.position.y = 0.38; G.add(n); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 24), steel); tip.rotation.x = Math.PI; tip.position.y = 0.275; G.add(tip);
    const cup = cyl(0.04, 0.03, 0.08, steel, 24); cup.position.y = -0.36; G.add(cup); const inner = cyl(0.032, 0.025, 0.081, new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.8 }), 24); inner.position.y = -0.355; G.add(inner); }
  // las gotas rápidas: estelas plateadas (instancias)
  const dropM = new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 1, roughness: 0.15, emissive: 0x6a5cff, emissiveIntensity: 0.08, envMapIntensity: 1.2 });
  EUV.N = 11; EUV.streaks = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.004, 0.016, 4, 10), dropM, EUV.N); EUV.streaks.frustumCulled = false; G.add(EUV.streaks);
  // la gota grande (cámara lenta), la tortita y el plasma
  EUV.dropM = new THREE.MeshPhysicalMaterial({ color: 0xe6e9ef, metalness: 1, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.4, emissive: 0x000000 }); EUV.dropM.userData.envK = 2.2;
  EUV.drop = new THREE.Mesh(new THREE.SphereGeometry(0.016, 48, 32), EUV.dropM); G.add(EUV.drop);
  const gt = glowTex(); EUV.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xb58cff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); EUV.glow.scale.setScalar(0.12); G.add(EUV.glow);
  EUV.core = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); EUV.core.scale.setScalar(0.04); G.add(EUV.core);
  EUV.light = new THREE.PointLight(0xa47cff, 0, 1.6, 2); G.add(EUV.light);
  EUV.keyL = new THREE.PointLight(0xfff2e6, 0.9, 1.2, 2); EUV.keyL.position.set(0.12, 0.12, 0.3); G.add(EUV.keyL);      // luz de trabajo suave: la gota de estaño brilla plateada
  // los disparos de láser: del agujero del colector al punto de impacto (+z), rojo
  const lzM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  EUV.laser = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.3, 16, 1, true), lzM); EUV.laser.rotation.x = Math.PI / 2; EUV.laser.position.z = -0.15; G.add(EUV.laser); EUV.lzM = lzM;
  EUV.lzGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.3, 16, 1, true), lzM.clone()); EUV.lzGlow.rotation.x = Math.PI / 2; EUV.lzGlow.position.z = -0.15; G.add(EUV.lzGlow);
  G.traverse(o => { if (o.isMesh && o !== EUV.streaks) o.receiveShadow = true; });
  EUV.env = darkEnv(['#8a63ff', '#3a8cff', '#ffd2a0', '#ffffff'], 1.2); useEnv(G, EUV.env, 1);
  return G; }
const _m4e = new THREE.Matrix4(), _qe = new THREE.Quaternion(), _s3e = new THREE.Vector3(), _p3e = new THREE.Vector3();
// modo rápido: k = intensidad del resplandor (0–1); las estelas caen de la boquilla al recogedor
function euvFast(t, k = 1) { const E = EUV; E.streaks.visible = true; E.drop.visible = false;
  for (let i = 0; i < E.N; i++) { const u = ((t * 1.6 + i / E.N) % 1), y = 0.27 - u * 0.6; _p3e.set(0, y, 0); _s3e.set(1, 1, 1); _m4e.compose(_p3e, _qe.identity(), _s3e); E.streaks.setMatrixAt(i, _m4e); } E.streaks.instanceMatrix.needsUpdate = true;
  const fl = 0.85 + 0.15 * Math.sin(t * 61) * Math.sin(t * 23); E.glow.material.opacity = 0.55 * k * fl; E.glow.scale.setScalar(0.09 * (0.9 + 0.1 * fl)); E.core.material.opacity = 0.8 * k * fl; E.core.scale.setScalar(0.022);
  E.light.intensity = 0.55 * k * fl; E.lzM.opacity = 0; E.lzGlow.material.opacity = 0; }
// modo lento: s = { fall: 0–1 (la gota baja hasta el centro), l1: 0–1 (primer disparo), flat: 0–1 (se aplasta), l2: 0–1 (segundo disparo), plasma: 0–1 }
function euvSlow(s) { const E = EUV; E.streaks.visible = false; E.drop.visible = (s.plasma ?? 0) < 0.6;
  const y = lerp(0.24, 0, eio(clamp(s.fall ?? 1))); E.drop.position.set(0, y, 0);
  const f = eio(clamp(s.flat ?? 0)), pl = clamp(s.plasma ?? 0); E.drop.scale.set(1 + 1.6 * f, 1 - 0.72 * f, 1 + 1.6 * f); E.drop.rotation.x = Math.PI / 2 * 0;
  E.dropM.emissive.setRGB(0.55 * pl, 0.4 * pl, 1.0 * pl); E.dropM.emissiveIntensity = 3 * pl;
  const l1 = clamp(s.l1 ?? 0), l2 = clamp(s.l2 ?? 0), lz = Math.max(Math.sin(Math.PI * l1), 1.6 * Math.sin(Math.PI * l2));
  E.lzM.opacity = Math.min(1, lz); E.lzGlow.material.opacity = 0.35 * Math.min(1, lz); E.laser.scale.set(l2 > 0 ? 1.8 : 1, 1, l2 > 0 ? 1.8 : 1); E.lzGlow.scale.copy(E.laser.scale);
  const g = eo(pl); E.glow.material.opacity = 0.85 * g; E.glow.scale.setScalar(0.03 + 0.13 * g); E.core.material.opacity = g; E.core.scale.setScalar(0.01 + 0.045 * g); E.light.intensity = 5 * g; }
