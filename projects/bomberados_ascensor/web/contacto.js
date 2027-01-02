// LA SOMBRA DE CONTACTO: la mancha oscura y suave que deja cada bota (o zapatilla) en el suelo de la planta en la que pisa: es lo que los pega al suelo.
//   const C = makeContacto(THREE, { M, S, SIT, scene }) → { set(t) }   (va detrás de los personajes: lee sus botas ya colocadas en ese fotograma). TODO es función pura de t.
import { sm } from './estado.js';
export function makeContacto(THREE, { M, S, SIT, scene }) {
  const NIV = [...SIT.N, SIT.PISO], L = [], v = new THREE.Vector3(), w = new THREE.Vector3(), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pon = q => { q.renderOrder = -5; q.frustumCulled = false; q.name = 'contacto'; q.visible = false; scene.add(q); return q; };
  const mat = redonda => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { uA: { value: 0 }, uB: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uA, uB; void main() { float bota = 1.0 - smoothstep(${redonda ? '0.20, 1.0, length(vU)' : '0.16, 0.62, length(vU * vec2(2.35, 1.55))'}), pierna = pow(max(0.0, 1.0 - length(vU)), 1.5); gl_FragColor = vec4(0.024, 0.022, 0.028, clamp(uA * bota + uB * pierna, 0.0, 0.8)); }` });   // a lo ancho (x) y a lo largo (z) de la bota
  for (const n of ['bombera', 'companero', 'vecino']) {
    const m = M[n]; if (!m || !m.G) continue; let malla = null; const Z = { L: [], R: [] };
    m.G.traverse(o => { if (malla || !o.isSkinnedMesh) return; const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, B = o.skeleton.bones, q = { L: [], R: [] };
      for (const s of ['L', 'R']) { const ok = B.map(b => new RegExp('^(foot|toe).*\\.?' + s + '$', 'i').test(b.name)); for (let i = 0; i < si.count; i++) { let p = 0; for (let k = 0; k < 4; k++) if (ok[si.getComponent(i, k)]) p += sw.getComponent(i, k); if (p > 0.6) q[s].push(i); } }
      if (q.L.length > 60 && q.R.length > 60) { malla = o; Z.L = q.L; Z.R = q.R; } });
    if (!malla) { console.log('> contacto: sin botas en ' + n); continue; }
    for (const s of ['L', 'R']) {                                                                    // de cada bota, dos puntos de la suela: talón y punta (se buscan en la postura de reposo, a lo largo de su eje)
      const pos = malla.geometry.attributes.position, I = Z[s]; let y0 = 1e9; for (const i of I) y0 = Math.min(y0, pos.getY(i)); const su = I.filter(i => pos.getY(i) < y0 + 0.02); let a = su[0], b = su[0]; for (const i of su) { if (pos.getZ(i) < pos.getZ(a)) a = i; if (pos.getZ(i) > pos.getZ(b)) b = i; }
      L.push({ q: pon(new THREE.Mesh(geo, mat())), malla, talon: a, punta: b, n });
    }
  }
  const deVerdad = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function set(t) {
    for (const o of L) {
      o.q.visible = false; if (!deVerdad(o.malla)) continue;
      o.malla.getVertexPosition(o.talon, v).applyMatrix4(o.malla.matrixWorld); o.malla.getVertexPosition(o.punta, w).applyMatrix4(o.malla.matrixWorld);
      const cx = (v.x + w.x) / 2, cz = (v.z + w.z) / 2, mn = Math.min(v.y, w.y), su = NIV.reduce((a, b) => (Math.abs(b - mn) < Math.abs(a - mn) ? b : a)), al = mn - su, de = Math.max(0, Math.max(v.y, w.y) - su), k = 1 - sm(0.02, 0.16, al), u = o.q.material.uniforms;      // su: el suelo de la planta en la que pisa
      if (k <= 0.01 || al < -0.08) continue;
      o.q.visible = true; o.q.position.set(cx, su + 0.006, cz); o.q.rotation.y = Math.atan2(w.x - v.x, w.z - v.z); const g = 1 + 1.6 * Math.max(0, al); o.q.scale.set(0.62 * g, 1, 0.86 * g); u.uA.value = 0.60 * k * (1 - 0.45 * sm(0.02, 0.12, de)); u.uB.value = 0.32 * k;
    }
  }
  return { set, L };
}
