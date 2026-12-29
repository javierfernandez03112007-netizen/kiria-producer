// LA SOMBRA DE CONTACTO: la mancha oscura y suave que dejan los pies de ÉL donde pisa, los cinco donde se sientan y el arcón rojo. Con el sol tan bajo, es lo que los pega a las tablas.
//   const C = makeContacto(THREE, { M, S, SIT, scene }) → { set(t) }   (va detrás de los personajes: lee los pies ya colocados en ese fotograma). TODO es función pura de t.
import { sm } from './sitios.js';
export function makeContacto(THREE, { M, S, SIT, scene }) {
  const Y = SIT.PAN.y, geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), v = new THREE.Vector3(), w = new THREE.Vector3(), PIES = [], SENTADOS = [];
  const VS = 'varying vec2 vU; varying vec3 vW; void main() { vU = uv * 2.0 - 1.0; vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', FIN = `if (vW.x < ${SIT.PAN.x0.toFixed(3)} || vW.x > ${SIT.PAN.x1.toFixed(3)} || vW.z > 0.0) discard;`;                  // fuera de las tablas no hay suelo donde manchar
  const mancha = (forma, u = {}) => { const q = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { uA: { value: 0 }, ...u }, vertexShader: VS, fragmentShader: `varying vec2 vU; varying vec3 vW; uniform float uA; void main() { ${FIN} float k; ${forma} gl_FragColor = vec4(0.030, 0.022, 0.016, clamp(uA * k, 0.0, 0.8)); }` })); q.renderOrder = -5; q.frustumCulled = false; q.name = 'contacto'; scene.add(q); return q; };
  const E = M.el; if (E && E.P) for (const s of ['L', 'R']) PIES.push({ s, q: mancha('k = 1.0 - smoothstep(0.10, 1.0, length(vU));') });
  if (M.nadadores) SIT.BANCO.r.forEach((z, i) => { const q = mancha('k = (1.0 - smoothstep(0.30, 1.0, length(vU * vec2(1.0, 1.0))));'); q.position.set(SIT.BANCO.x + 0.05, Y + 0.006, z); q.scale.set(0.60, 1, 0.52); q.material.uniforms.uA.value = 0.62; SENTADOS.push({ q, i }); });
  if (M.movil) { const A = SIT.ARCON, a = A.ancho / 2, f = A.fondo / 2, m = 0.16, q = mancha(`vec2 d = max(abs(vU * vec2(${(a + m).toFixed(3)}, ${(f + m).toFixed(3)})) - vec2(${(a - 0.03).toFixed(3)}, ${(f - 0.03).toFixed(3)}), 0.0); k = pow(max(0.0, 1.0 - length(d) / ${(m + 0.03).toFixed(3)}), 2.0);`); q.position.set(A.x, Y + 0.005, A.z); q.scale.set(2 * (a + m), 1, 2 * (f + m)); q.material.uniforms.uA.value = 0.66; }
  function set(t) {
    const T0 = S.TB, fuera = t > T0.despega && t < T0.cambio;
    for (const { s, q } of PIES) {
      q.visible = !fuera && E.G.visible; if (!q.visible) continue;
      const P = E.P, a = P.mesh.localToWorld(v.copy(P._local('foot.' + s))), b = P.mesh.localToWorld(w.copy(P._local('foot.' + s)).add(new THREE.Vector3(0, -0.035, 0.20).applyQuaternion(P._qCuerpo('foot.' + s)))), al = Math.max(Math.abs(b.y - Y - 0.02), Math.max(0, a.y - Y - 0.10) * 0.45), k = 1 - sm(0.02, 0.15, al);
      q.visible = k > 0.01; if (!q.visible) continue; q.position.set(a.x * 0.42 + b.x * 0.58, Y + 0.006, a.z * 0.42 + b.z * 0.58); q.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); q.scale.set(0.20, 1, 0.42); q.material.uniforms.uA.value = 0.72 * k;
    }
    for (const { q, i } of SENTADOS) { const T1 = S.salta(i); q.visible = t < T1 || t >= T0.cambio; q.material.uniforms.uA.value = 0.62 * (t >= T0.cambio ? 1 : 1 - sm(T1 - 0.40, T1 - 0.18, t)); }
  }
  return { set };
}
