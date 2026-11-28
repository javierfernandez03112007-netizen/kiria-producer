// ---------------------------------------------------------------- «¿Y si tu dinero caducara?»: EL BILLETE (el protagonista)
// Inspirado en los «Arbeitswertscheine» de Wörgl (1932): papel claro con orla, un «1» grande, el lema que llevaban («Lindert die Not, gibt Arbeit und
// Brot»: alivia la necesidad, da trabajo y pan) y una fila de 12 casillas, una por mes, donde había que pegar el sello del 1 % para que siguiera valiendo.
// Se deshace desde los bordes (sombreador: ruido + distancia al borde) soltando polvo de luz que se une al flujo óptico.
const BILL = { w: 0.22, h: 0.11 };
function billCanvas() { const c = cnv(1024, 512), g = c.getContext('2d'); g.fillStyle = '#ecebe6'; g.fillRect(0, 0, 1024, 512);
  const R = rng(5); for (let i = 0; i < 9000; i++) { const v = 200 + R() * 50; g.fillStyle = `rgba(${v | 0},${v | 0},${(v - 4) | 0},0.25)`; g.fillRect(R() * 1024, R() * 512, 2, 2); }
  g.strokeStyle = '#3c3c3c'; g.lineWidth = 6; g.strokeRect(22, 22, 980, 468); g.lineWidth = 2; g.strokeRect(38, 38, 948, 436);
  for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(512, 230, 40 + i * 2.6, 0, 7); g.strokeStyle = `rgba(60,60,60,${0.05 + 0.03 * (i % 2)})`; g.stroke(); }
  g.fillStyle = '#2a2a2a'; g.font = '900 150px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 120, 140); g.fillText('1', 904, 140);
  g.font = '700 40px Inter'; g.fillText('ARBEITSWERTSCHEIN', 512, 110); g.font = '900 64px Inter'; g.fillText('1 SCHILLING', 512, 200);
  g.font = 'italic 500 26px Inter'; g.fillText('Lindert die Not · gibt Arbeit und Brot', 512, 268); g.font = '600 22px Inter'; g.fillText('MARKTGEMEINDE WÖRGL · 1932', 512, 305);
  // las 12 casillas de los sellos (una por mes)
  for (let i = 0; i < 12; i++) { const x = 92 + i * 72; g.strokeStyle = '#3c3c3c'; g.lineWidth = 3; g.strokeRect(x, 352, 58, 70); g.font = '600 16px Inter'; g.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i], x + 29, 440); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function noiseTex() { const c = cnv(256, 128), g = c.getContext('2d'), N = noise2(rng(17), 256, 128, 5), im = g.createImageData(256, 128);
  for (let i = 0; i < 256 * 128; i++) { const v = N[i] * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// material del billete que se deshace: dis = 0 entero … 1 polvo; el borde que se come brilla un poco
function billMat(tex, tN) { const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide }); const U = { dis: { value: 0 }, tN: { value: tN }, glow: { value: 0 } }; m.userData.U = U;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float dis, glow; uniform sampler2D tN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float ed = min(min(vMapUv.x, 1.0 - vMapUv.x), min(vMapUv.y, 1.0 - vMapUv.y) * 2.0);
      float nn = texture2D(tN, vMapUv * vec2(2.0, 1.0)).r * 0.55 + clamp(ed * 3.2, 0.0, 1.0) * 0.45;
      if (nn < dis) discard; float edgeK = 1.0 - smoothstep(dis, dis + 0.045, nn);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0) * (edgeK * step(0.001, dis) * 2.2 + glow);'); };
  m.customProgramCacheKey = () => 'billdis'; return m; }
// un billete: plano algo curvado (papel), con sus 12 sellos (cuadraditos oscuros que se van poniendo)
function makeBill() { const tex = S.billTex || (S.billTex = billCanvas()), tN = S.noiseT || (S.noiseT = noiseTex()); const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(BILL.w, BILL.h, 24, 12), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, 0.006 * Math.cos(x / BILL.w * Math.PI)); } geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, billMat(tex, tN)); me.castShadow = true; me.receiveShadow = true; g.add(me); g.userData.mesh = me;
  const stM = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.6 }); g.userData.stamps = [];
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(BILL.w * 52 / 1024, BILL.h * 62 / 512), stM); s.position.set(-BILL.w / 2 + BILL.w * (121 + i * 72) / 1024, BILL.h / 2 - BILL.h * 387 / 512, 0.0075); s.visible = false; g.add(s); g.userData.stamps.push(s); }
  return g; }
function billState(B, dis = 0, stamps = 0, glow = 0) { const U = B.userData.mesh.material.userData.U; U.dis.value = dis; U.glow.value = glow; B.userData.stamps.forEach((s, i) => { s.visible = i < stamps && dis < 0.5; }); }
// el sello de goma (mango de madera, pomo y la base con la goma)
function inkStamp() { const g = new THREE.Group(), wd = new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 0.7 }), rb = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 });
  ad(g, cyl(0.016, 0.02, 0.09, wd, 18)).position.y = 0.075; ad(g, sph(0.026, wd, 18, 12)).position.y = 0.13; ad(g, box(0.05, 0.022, 0.05, wd, 0, 0.022, 0)); ad(g, box(0.044, 0.008, 0.044, rb, 0, 0.006, 0)); shadowAll(g); return g; }
// el sello gigante del banco central (cae del cielo sobre la plaza): un disco de metal con «VERBOTEN» y un mango
function giantSeal() { const g = new THREE.Group(), mt = new THREE.MeshStandardMaterial({ color: 0x8c8c8c, roughness: 0.35, metalness: 0.8 });
  ad(g, cyl(3.2, 3.2, 0.9, mt, 64)).position.y = 0.45; ad(g, cyl(0.6, 0.8, 5.5, mt, 24)).position.y = 3.6; ad(g, sph(1.1, mt, 24, 16)).position.y = 6.6;
  const c = cnv(1024, 1024), x = c.getContext('2d'); x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, 1024, 1024); x.strokeStyle = '#dcdcdc'; x.lineWidth = 40; x.beginPath(); x.arc(512, 512, 440, 0, 7); x.stroke();
  x.fillStyle = '#dcdcdc'; x.font = '900 150px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(512, 512); x.rotate(Math.PI); x.fillText('VERBOTEN', 0, -40);   // girado: la cámara lo mira desde abajo y desde el sur (si no, sale boca abajo) x.font = '700 70px Inter'; x.fillText('1933', 0, 110); x.restore();
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.15, 64), new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.6 })); face.rotation.x = Math.PI / 2; face.position.y = -0.005; g.add(face);
  shadowAll(g); return g; }
// polvo que suelta el billete al deshacerse (sale del borde y se lo lleva el aire)
const BD2 = { n: 700 };
function buildBillDust(G) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BD2.n * 3), 3));
  const c = cnv(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  BD2.m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: 0xffffff, size: 0.012, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  BD2.p = new THREE.Points(g, BD2.m); BD2.p.frustumCulled = false; G.add(BD2.p); BD2.s = Array.from({ length: BD2.n }, (_, i) => { const R = rng(i + 11); return [R(), R(), R(), R(), R()]; }); }
// rate: cuánto se deshace (0–1); B: el billete; wind: hacia dónde se lo lleva el aire
function billDustAt(t, B, rate, wind = _v(0.25, 0.12, 0.05)) { const a = BD2.p.geometry.attributes.position; BD2.p.visible = rate > 0.001; if (!BD2.p.visible) return; B.updateMatrixWorld(true);
  BD2.s.forEach(([u, v, ph, sp, z], i) => { const life = 1.6, age = ((t * (0.6 + sp) + ph * life) % life), on = (i / BD2.n) < rate;
    if (!on) { a.setXYZ(i, 0, -99, 0); return; } const e = Math.floor(u * 4), q = v, lx = e === 0 ? -0.5 : e === 1 ? 0.5 : q - 0.5, ly = e === 2 ? -0.5 : e === 3 ? 0.5 : q - 0.5;
    const P = B.localToWorld(_v(lx * BILL.w, ly * BILL.h, 0)); P.addScaledVector(wind, age * (0.6 + z)); P.y += 0.05 * age * age; a.setXYZ(i, P.x, P.y, P.z); });
  a.needsUpdate = true; BD2.m.opacity = 0.85; BD2.m.size = 0.012; }
