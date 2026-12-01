// ---------------------------------------------------------------- «Lotería de Navidad»: LETREROS, CONTADORES, ETIQUETAS Y TEXTO 3D
// Lo que dice la voz va DENTRO de la imagen (engine/REFERENCIAS.md): contadores grandes de neón que suben o bajan en directo, etiquetas
// «• NOMBRE» con una línea fina hasta la pieza (como el «• CIGÜEÑAL» del Porsche) que aparecen escribiéndose, y texto 3D con luz.

// ---- neón (lienzo con resplandor): contadores y rótulos. neonDraw solo redibuja si cambia el texto
function neonSign(w, h, px = 1024) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.userData = { c, t, key: '' }; m.renderOrder = 8; m.add(depthOnly(m.geometry, t)); return m; }
// copia que solo escribe profundidad donde la letra es opaca: el desenfoque (dof) lee la profundidad y así no emborrona los rótulos
function depthOnly(geo, map) { const d = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, colorWrite: false })); d.frustumCulled = false; return d; }
function neonDraw(m, txt, col = '#ffd28a', sub = '') { const U = m.userData, key = txt + '|' + col + '|' + sub; if (U.key === key) return; U.key = key; const c = U.c, g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, txt, 900, h * (sub ? 0.5 : 0.62), w * 0.94);
  const y = h * (sub ? 0.34 : 0.5);
  g.shadowColor = col; g.shadowBlur = h * 0.18; g.fillStyle = col; g.fillText(txt, w / 2, y); g.shadowBlur = h * 0.06; g.fillStyle = '#fffaf0'; g.fillText(txt, w / 2, y);
  if (sub) { fitFont(g, sub, 800, h * 0.27, w * 0.9); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = h * 0.06; g.fillStyle = '#fffaf0'; g.fillText(sub, w / 2, h * 0.8); g.shadowColor = col; g.shadowBlur = h * 0.1; g.globalAlpha = 0.55; g.fillStyle = col; g.fillText(sub, w / 2, h * 0.8); g.globalAlpha = 1; } U.t.needsUpdate = true; }
function fitFont(c, s, weight, px, maxW) { c.font = `${weight} ${px}px Inter`; const w = c.measureText(s).width; if (w > maxW) c.font = `${weight} ${Math.floor(px * maxW / w)}px Inter`; }
const euro = n => (n < 0 && Math.round(Math.abs(n)) > 0 ? '−' : '') + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 2.050 (con punto también en 4 cifras)
// cifra que sube o baja en directo: de a a b mientras u va de 0 a 1 (frena al llegar)
const countTo = (a, b, u) => a + (b - a) * eo(clamp(u));

// ---- etiqueta «• NOMBRE» (+ valor debajo) con una línea fina desde la pieza (ancla) hasta la etiqueta; siempre de cara a la cámara.
// Aparece así: la línea crece (k 0–0,3), el nombre se escribe letra a letra (0,3–0,8) y el valor sale al final (0,8–1). op: para apagarla.
const _tR = new THREE.Vector3(), _tU = new THREE.Vector3(), _tA = new THREE.Vector3(), _tB = new THREE.Vector3();
function tagMake(w = 1.8, h = 0.3) { const px = 2048, c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
  pl.renderOrder = 21; pl.frustumCulled = false; pl.add(depthOnly(pl.geometry, tex));
  const ln = segSet(1, 0xffffff, 2.2, 0.9); ln.renderOrder = 20;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false, depthWrite: false })); dot.renderOrder = 21;
  const G = new THREE.Group(); G.add(pl, ln, dot); G.userData = { c, tex, pl, ln, dot, w, h, key: '' }; return G; }
function tagDraw(tg, txt, sub, n, ns, col) { const U = tg.userData, key = txt + '|' + sub + '|' + n + '|' + ns + '|' + col; if (U.key === key) return; U.key = key;
  const c = U.c, g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h); g.textBaseline = 'middle'; g.textAlign = 'left';
  const t1 = '• ' + txt.slice(0, n), y1 = sub ? h * 0.32 : h * 0.5;
  g.font = `700 ${Math.round(h * (sub ? 0.3 : 0.42))}px Inter`; if ('letterSpacing' in g) g.letterSpacing = `${Math.round(h * 0.02)}px`;
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.fillStyle = 'rgba(0,0,0,0.55)'; for (const b of [0.3, 0.18]) { g.shadowBlur = h * b; g.fillText(t1, h * 0.04, y1); }   // halo oscuro: se lee sobre fondo claro
  g.shadowBlur = h * 0.06; g.fillStyle = '#ffffff'; g.fillText(t1, h * 0.04, y1);
  if (sub && ns > 0) { g.font = `900 ${Math.round(h * 0.4)}px Inter`; g.shadowColor = 'rgba(0,0,0,0.9)'; g.fillStyle = 'rgba(0,0,0,0.55)'; for (const b of [0.3, 0.18]) { g.shadowBlur = h * b; g.fillText(sub.slice(0, ns), h * 0.04, h * 0.74); } g.shadowColor = col; g.shadowBlur = h * 0.1; g.fillStyle = col; g.fillText(sub.slice(0, ns), h * 0.04 + g.measureText('• ').width * 0.0, h * 0.74); }
  U.tex.needsUpdate = true; }
// o = { text, sub, anchor (Vector3, mundo), at (Vector3, mundo: donde empieza la etiqueta), size (alto de la etiqueta en metros), k, op, col }
function tagAt(tg, o) { const U = tg.userData, k = clamp(o.k ?? 1), op = clamp(o.op ?? 1) * clamp(k * 6);
  tg.visible = op > 0.004; if (!tg.visible) return;
  const s = (o.size ?? 0.12) / U.h, txt = o.text || '', sub = o.sub || '';
  tagDraw(tg, txt, sub, Math.round(txt.length * clamp((k - 0.3) / 0.5)), Math.round(sub.length * clamp((k - 0.8) / 0.2)), o.col || '#ffd28a');
  _tR.setFromMatrixColumn(cam.matrixWorld, 0); _tU.setFromMatrixColumn(cam.matrixWorld, 1);
  const A = o.anchor, B = o.at, lk = clamp(k / 0.3);
  _tB.copy(A).lerp(B, lk); U.ln.userData.set(0, A, _tB); U.ln.userData.flush(); U.ln.material.opacity = 0.9 * op;
  U.dot.position.copy(A); U.dot.quaternion.copy(cam.quaternion); U.dot.scale.setScalar((o.size ?? 0.12) * 0.07); U.dot.material.opacity = op;
  U.pl.scale.setScalar(s); U.pl.quaternion.copy(cam.quaternion); U.pl.position.copy(B).addScaledVector(_tR, U.w * s / 2).addScaledVector(_tU, -U.h * s * (sub ? 0.18 : 0));
  U.pl.material.opacity = op * clamp((k - 0.25) / 0.1); }

// ---- texto 3D (Inter Black), centrado en x y z; en y, centrado o sobre la línea base (base = true)
function text3(str, size, depth, mats, { bevel = 0.008, base = false } = {}) {
  const g = new TextGeometry(str, { font: FONT3, size, depth, curveSegments: 8, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.55, bevelSegments: 2 });
  g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.max.x + b.min.x) / 2, base ? 0 : -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2);
  const m = new THREE.Mesh(g, mats); m.castShadow = true; m.receiveShadow = true; m.userData.w = b.max.x - b.min.x; m.userData.h = b.max.y - b.min.y; return m; }
// materiales del texto 3D: cara con luz propia (color) y canto metálico oscuro
const text3Mats = (col, k = 1.6) => [new THREE.MeshStandardMaterial({ color: 0x101010, emissive: col, emissiveIntensity: k, roughness: 0.35, metalness: 0.2 }),
  new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.3, metalness: 0.9 })];
