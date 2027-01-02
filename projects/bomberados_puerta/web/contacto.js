// LA SOMBRA DE CONTACTO: la mancha oscura y suave que deja cada bota donde pisa: es lo que pega a la gente al suelo. A los tres de cerca (él, ella y el vecino), bota a bota; a la cola y a los de la manguera, una mancha por persona.
//   const C = makeContacto(THREE, { M, S, SIT, scene }) → { set(t) }   (va detrás de los personajes: lee sus botas ya colocadas en ese fotograma). TODO es función pura de t.
import { sm } from './estado.js';
export function makeContacto(THREE, { M, S, SIT, scene }) {
  const L = [], v = new THREE.Vector3(), w = new THREE.Vector3(), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pon = q => { q.renderOrder = -5; q.frustumCulled = false; q.name = 'contacto'; q.visible = false; scene.add(q); return q; };
  const mat = redonda => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { uA: { value: 0 }, uB: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uA, uB; void main() { float bota = 1.0 - smoothstep(${redonda ? '0.20, 1.0, length(vU)' : '0.16, 0.62, length(vU * vec2(2.35, 1.55))'}), pierna = pow(max(0.0, 1.0 - length(vU)), 1.5); gl_FragColor = vec4(0.024, 0.022, 0.028, clamp(uA * bota + uB * pierna, 0.0, 0.8)); }` });   // a lo ancho (x) y a lo largo (z) de la bota
  for (const n of ['el', 'ella', 'vecino']) {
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
  // la gente de la cola: una mancha ovalada debajo de cada uno
  const X = M.cola, n = X ? SIT.COLA.n + 2 : 0, I = n ? new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { float d = length(vU); gl_FragColor = vec4(0.024, 0.022, 0.028, 0.50 * pow(max(0.0, 1.0 - d), 1.35)); }' }), n) : null, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), E = new THREE.Vector3(); if (I) { I.renderOrder = -5; I.frustumCulled = false; I.name = 'contacto_cola'; scene.add(I); }
  const manchas = t => { if (!I) return; for (let i = 0; i < n; i++) { const q = i < SIT.COLA.n ? X.uno(i, t) : S.mangueraEn(i - SIT.COLA.n, t), k = Math.abs(q.z - SIT.ACERA.z1) < 0.30 ? 0.001 : 1; I.setMatrixAt(i, m4.compose(P.set(q.x, SIT.hT(q.x, q.z) + 0.007, q.z), q4.setFromAxisAngle(Y, q.yaw), E.set(1.05 * k, 1, 1.15 * k))); } I.instanceMatrix.needsUpdate = true; };
  const deVerdad = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function set(t) {
    manchas(t);
    for (const o of L) {
      o.q.visible = false; if (!deVerdad(o.malla)) continue;
      o.malla.getVertexPosition(o.talon, v).applyMatrix4(o.malla.matrixWorld); o.malla.getVertexPosition(o.punta, w).applyMatrix4(o.malla.matrixWorld);
      const cx = (v.x + w.x) / 2, cz = (v.z + w.z) / 2, y0 = SIT.hT(cx, cz), al = Math.min(v.y, w.y) - y0, de = Math.max(0, Math.max(v.y, w.y) - y0), k = 1 - sm(0.02, 0.16, al), u = o.q.material.uniforms;
      if (k <= 0.01 || al < -0.06 || Math.abs(cz - SIT.ACERA.z1) < 0.14) continue;                                       // en el canto del bordillo, no
      o.q.visible = true; o.q.position.set(cx, y0 + 0.006, cz); o.q.rotation.y = Math.atan2(w.x - v.x, w.z - v.z); const g = 1 + 1.6 * Math.max(0, al); o.q.scale.set(0.62 * g, 1, 0.86 * g); u.uA.value = 0.60 * k * (1 - 0.45 * sm(0.02, 0.12, de)); u.uB.value = 0.32 * k;
    }
  }
  return { set, L };
}
