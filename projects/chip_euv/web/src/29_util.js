// ---------------------------------------------------------------- utilidades de geometría (de «Intento 200»)
// caja con las coordenadas de textura en metros (s = metros por repetición) para que el granito no se estire en las piezas largas
function gbox(w, h, d, m, x = 0, y = 0, z = 0, s = 1) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], o = hash(x * 3.1 + z * 7.7 + y) * 3;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / s + o, uv.getY(i) * dims[f][1] / s + o * 0.7); }
  const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; }
// ---- acumulador de piezas: se juntan por material en una sola malla (miles de cajas → pocas llamadas de dibujo)
function GAcc() { const A = new Map(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1);
  return { add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { E.set(rx, ry, rz); Q.setFromEuler(E); M4.compose(_v(x, y, z), Q, S1); const gg = (g.index ? g : g).clone(); gg.applyMatrix4(M4); if (!A.has(m)) A.set(m, []); A.get(m).push(gg); },
    box(m, w, h, d, x, y, z, s = 1, ry = 0) { const b = gbox(w, h, d, m, 0, 0, 0, s); this.add(m, b.geometry, x, y, z, 0, ry, 0); },
    build(G, cast = true) { const out = []; for (const [m, gs] of A) { const ok = gs.map(g => g.index ? g.toNonIndexed() : g); for (const g of ok) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
      const mg = mergeGeometries(ok.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })); const me = new THREE.Mesh(mg, m); me.castShadow = cast; me.receiveShadow = true; G.add(me); out.push(me); } A.clear(); return out; } }; }

