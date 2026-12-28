// LA SOMBRA DE CONTACTO: la mancha oscura y suave que deja cada bota donde pisa (y la del arcón). Con la luz del anochecer, sin sol, es lo que los pega a la acera.
//   const C = makeContacto(THREE, { M, S, SIT, scene }) → { set(t) }   (va detrás de los personajes: lee sus botas ya colocadas en ese fotograma). TODO es función pura de t.
import { sm } from './estado.js';
export function makeContacto(THREE, { M, S, SIT, scene }) {
  const L = [], v = new THREE.Vector3(), w = new THREE.Vector3(), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { uA: { value: 0 }, uB: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vU; uniform float uA, uB; void main() { float bota = 1.0 - smoothstep(0.16, 0.62, length(vU * vec2(2.35, 1.55))), pierna = pow(max(0.0, 1.0 - length(vU)), 1.5); gl_FragColor = vec4(0.022, 0.021, 0.028, clamp(uA * bota + uB * pierna, 0.0, 0.8)); }' });   // a lo ancho (x) y a lo largo (z) de la bota
  for (const n of ['novato', 'veterana', 'compa0', 'compa1', 'compa2', 'compa3']) {
    const m = n.startsWith('compa') ? M.companeros && M.companeros.uno && M.companeros.uno(+n[5]) : M[n]; if (!m || !m.G) continue; let malla = null; const Z = { L: [], R: [] };
    m.G.traverse(o => { if (malla || !o.isSkinnedMesh) return; const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, B = o.skeleton.bones, de = s => B.map(b => new RegExp('^(foot|toe).*\\.' + s + '$', 'i').test(b.name));
      const q = { L: [], R: [] }; for (const s of ['L', 'R']) { const ok = de(s); for (let i = 0; i < si.count; i++) { let p = 0; for (let k = 0; k < 4; k++) if (ok[si.getComponent(i, k)]) p += sw.getComponent(i, k); if (p > 0.6) q[s].push(i); } } if (q.L.length > 60 && q.R.length > 60) { malla = o; Z.L = q.L; Z.R = q.R; } });
    if (!malla) { console.log('> contacto: sin botas en ' + n); continue; }
    for (const s of ['L', 'R']) {                                                                    // de cada bota, tres puntos de la suela: talón, punta y centro (se buscan en la postura de reposo, a lo largo de su eje)
      const pos = malla.geometry.attributes.position, I = Z[s]; let y0 = 1e9; for (const i of I) y0 = Math.min(y0, pos.getY(i)); const su = I.filter(i => pos.getY(i) < y0 + 0.02); let a = su[0], b = su[0]; for (const i of su) { if (pos.getZ(i) < pos.getZ(a)) a = i; if (pos.getZ(i) > pos.getZ(b)) b = i; }
      const q = new THREE.Mesh(geo, mat()); q.renderOrder = -5; q.frustumCulled = false; q.name = 'contacto'; scene.add(q); L.push({ q, malla, talon: a, punta: b, dueno: m });
    }
  }
  // el arcón: una mancha rectangular debajo, que se sale unos centímetros por los cuatro lados
  if (M.movil) { const A = SIT.ARCON, q = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { t: { value: new THREE.Vector2(A.ancho / 2, A.fondo / 2) } }, vertexShader: 'varying vec2 vP; uniform vec2 t; void main() { vP = position.xz * (2.0 * t + 0.6); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP.x, position.y, vP.y, 1.0); }',
    fragmentShader: 'varying vec2 vP; uniform vec2 t; void main() { vec2 d = max(abs(vP) - t, 0.0); gl_FragColor = vec4(0.022, 0.021, 0.028, 0.62 * pow(max(0.0, 1.0 - length(d) / 0.28), 2.0)); }' })); q.position.set(A.x, 0.011, A.z); q.renderOrder = -5; q.frustumCulled = false; q.name = 'contacto'; scene.add(q); }
  function set(t) {
    for (const o of L) {
      if (!o.malla.visible || !o.dueno.G.visible) { o.q.visible = false; continue; }
      o.malla.getVertexPosition(o.talon, v).applyMatrix4(o.malla.matrixWorld); o.malla.getVertexPosition(o.punta, w).applyMatrix4(o.malla.matrixWorld);
      const cx = (v.x + w.x) / 2, cz = (v.z + w.z) / 2, su = 0, al = Math.max(0, Math.min(v.y, w.y) - su), de = Math.max(0, Math.max(v.y, w.y) - su), k = 1 - sm(0.02, 0.16, al), u = o.q.material.uniforms;
      o.q.visible = k > 0.01; if (!o.q.visible) continue;
      o.q.position.set(cx, su + 0.012, cz); o.q.rotation.y = Math.atan2(w.x - v.x, w.z - v.z); const g = 1 + 1.6 * al; o.q.scale.set(0.62 * g, 1, 0.86 * g); u.uA.value = 0.62 * k * (1 - 0.45 * sm(0.02, 0.12, de)); u.uB.value = 0.34 * k;
    }
  }
  return { set, L };
}
