// LA SOMBRA DE CONTACTO: la mancha oscura y suave que deja cada bota donde pisa, y la de las dos cajas y el arcón: es lo que los pega al asfalto.
//   const C = makeContacto(THREE, { M, S, SIT, scene }) → { set(t) }   (va detrás de los personajes: lee sus botas ya colocadas en ese fotograma). TODO es función pura de t.
//   Las botas: él (solo cuando pisa: en la escala y saltando está lejos del suelo y no hay mancha) y los cinco. La bota que va encima de una caja deja la suya sobre la tapa, recortada a la tapa.
import { sm } from './estado.js';
export function makeContacto(THREE, { M, S, SIT, scene }) {
  const L = [], RE = [], v = new THREE.Vector3(), w = new THREE.Vector3(), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), { ARCON: A, CAJAS: C } = SIT, TB = S.TB, TAPAS = [C.novato, C.rival], NADA = [-1e3, 1e3, -1e3, 1e3];
  const base = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }, pon = (q, orden = -5) => { q.renderOrder = orden; q.frustumCulled = false; q.name = 'contacto'; scene.add(q); return q; };
  const mat = () => new THREE.ShaderMaterial({ ...base, uniforms: { uA: { value: 0 }, uB: { value: 0 }, uR: { value: new THREE.Vector4(...NADA) } }, vertexShader: 'varying vec2 vU, vW; void main() { vU = uv * 2.0 - 1.0; vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec2 vU, vW; uniform float uA, uB; uniform vec4 uR; void main() { if (vW.x < uR.x || vW.x > uR.y || vW.y < uR.z || vW.y > uR.w) discard; float bota = 1.0 - smoothstep(0.16, 0.62, length(vU * vec2(2.35, 1.55))), pierna = pow(max(0.0, 1.0 - length(vU)), 1.5); gl_FragColor = vec4(0.022, 0.021, 0.028, clamp(uA * bota + uB * pierna, 0.0, 0.8)); }' });   // a lo ancho (x) y a lo largo (z) de la bota
  const duenos = [['novato', M.novato], ...[0, 1, 2, 3, 4].map(i => ['compa' + i, M.companeros && M.companeros.uno && M.companeros.uno(i)])];
  for (const [n, m] of duenos) {
    if (!m || !m.G) continue; let malla = null; const Z = { L: [], R: [] };
    m.G.traverse(o => { if (malla || !o.isSkinnedMesh || /fantasma/i.test(o.name)) return; for (let p = o.parent; p; p = p.parent) if (/fantasma/i.test(p.name)) return; const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, B = o.skeleton.bones, de = s => B.map(b => new RegExp('^(foot|toe).*\\.?' + s + '$', 'i').test(b.name));
      const q = { L: [], R: [] }; for (const s of ['L', 'R']) { const ok = de(s); for (let i = 0; i < si.count; i++) { let p = 0; for (let k = 0; k < 4; k++) if (ok[si.getComponent(i, k)]) p += sw.getComponent(i, k); if (p > 0.6) q[s].push(i); } } if (q.L.length > 60 && q.R.length > 60) { malla = o; Z.L = q.L; Z.R = q.R; } });
    if (!malla) { console.log('> contacto: sin botas en ' + n); continue; }
    for (const s of ['L', 'R']) {                                                                    // de cada bota, tres puntos de la suela: talón, punta y centro (se buscan en la postura de reposo, a lo largo de su eje)
      const pos = malla.geometry.attributes.position, I = Z[s]; let y0 = 1e9; for (const i of I) y0 = Math.min(y0, pos.getY(i)); const su = I.filter(i => pos.getY(i) < y0 + 0.02); let a = su[0], b = su[0]; for (const i of su) { if (pos.getZ(i) < pos.getZ(a)) a = i; if (pos.getZ(i) > pos.getZ(b)) b = i; }
      L.push({ q: pon(new THREE.Mesh(geo, mat())), malla, talon: a, punta: b, dueno: m });
    }
  }
  // el arcón y las cajas: una mancha rectangular debajo, que se sale unos centímetros por los cuatro lados. sale: hasta dónde llega · a: lo oscura que es
  const rect = (x, z, an, fo, sale, a) => { const q = pon(new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...base, uniforms: { t: { value: new THREE.Vector2(an / 2, fo / 2) }, s: { value: sale }, a: { value: a } }, vertexShader: 'varying vec2 vP; uniform vec2 t; uniform float s; void main() { vP = position.xz * 2.0 * (t + s); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP.x, position.y, vP.y, 1.0); }',
    fragmentShader: 'varying vec2 vP; uniform vec2 t; uniform float s, a; void main() { vec2 d = max(abs(vP) - t, 0.0); gl_FragColor = vec4(0.022, 0.021, 0.028, a * pow(max(0.0, 1.0 - length(d) / s), 2.0)); }' }))); q.position.set(x, 0.011, z); RE.push(q); return q; };
  rect(A.x, A.z, A.ancho, A.fondo, 0.28, 0.62); for (const c of TAPAS) rect(c.x, c.z, C.ancho - 0.02, C.fondo - 0.02, 0.19, 0.80);
  const deVerdad = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function set(t) {
    const abajo = t > TB.cruza && t < TB.sube + 0.6; for (const q of RE) q.visible = abajo;
    for (const o of L) {
      if (!deVerdad(o.malla)) { o.q.visible = false; continue; }
      o.malla.getVertexPosition(o.talon, v).applyMatrix4(o.malla.matrixWorld); o.malla.getVertexPosition(o.punta, w).applyMatrix4(o.malla.matrixWorld);
      const cx = (v.x + w.x) / 2, cz = (v.z + w.z) / 2, y = Math.min(v.y, w.y), T = y > C.alto - 0.06 && y < C.alto + 0.3 ? TAPAS.find(c => Math.abs(cx - c.x) < C.ancho / 2 + 0.05 && Math.abs(cz - c.z) < C.fondo / 2 + 0.05) : null;      // T: la caja que tiene debajo
      const su = T ? C.alto : 0, al = Math.max(0, y - su), de = Math.max(0, Math.max(v.y, w.y) - su), k = 1 - sm(0.02, 0.16, al), u = o.q.material.uniforms;
      o.q.visible = k > 0.01; if (!o.q.visible) continue; if (T) u.uR.value.set(T.x - C.ancho / 2 + 0.012, T.x + C.ancho / 2 - 0.012, T.z - C.fondo / 2 + 0.012, T.z + C.fondo / 2 - 0.012); else u.uR.value.set(...NADA);
      o.q.position.set(cx, su + (T ? 0.006 : 0.012), cz); o.q.rotation.y = Math.atan2(w.x - v.x, w.z - v.z); const g = 1 + 1.6 * al; o.q.scale.set(0.62 * g, 1, 0.86 * g); u.uA.value = 0.62 * k * (1 - 0.45 * sm(0.02, 0.12, de)); u.uB.value = 0.34 * k;
    }
  }
  return { set, L };
}
