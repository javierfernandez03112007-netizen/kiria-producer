// LAS PIEZAS de voces.js: letras de chapa esmaltada, anillos de la voz (enteros, medios y trozos), tubo vivo (la onda dorada), candado, llave, cadena, cráter y polvo.
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLIFOS, TROZOS, LLAVE } from './voces_glifos.js';
import { h1, cl, sm, mx } from './sitios.js';
export { GLIFOS, TROZOS, LLAVE };
const URLB = new URL('./voces/', import.meta.url).href;

export function formas(THREE, S) { return S.map(([e, ...hs]) => { const f = new THREE.Shape(e.map(p => new THREE.Vector2(p[0], p[1]))); f.holes = hs.map(h => new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); return f; }); }
// extrusión con bisel redondeado, centrada en z; grupo 0 = caras, 1 = canto. El bisel va hacia dentro (la silueta no engorda)
export function extruye(THREE, S, fondo, bisel, crease = 0.6) {
  const g = new THREE.ExtrudeGeometry(formas(THREE, S), { depth: fondo - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -(fondo / 2 - bisel));
  const gr = g.groups.map(q => ({ ...q })), n = toCreasedNormals(g, crease); n.clearGroups(); for (const q of gr) n.addGroup(q.start, q.count, q.materialIndex); return n;
}

// desgaste: manchas de sol, polvo, rayas y desconchones (multiplica el color; el verde del canal va a la rugosidad)
export function texturaDesgaste(THREE, renderer) {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, n, n); let k = 0; const r = () => h1(k++ * 1.37 + 5.1);
  for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, q = 20 + 70 * r(), a = 0.05 * r(), G = g.createRadialGradient(x, y, 0, x, y, q); G.addColorStop(0, r() < 0.5 ? `rgba(120,112,100,${a})` : `rgba(255,255,255,${a})`); G.addColorStop(1, 'rgba(160,150,140,0)'); g.fillStyle = G; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
  for (let i = 0; i < 130; i++) { const x = r() * n, y = r() * n, a = r() * 6.3, l = 8 + 50 * r() * r(); g.strokeStyle = r() < 0.6 ? `rgba(90,85,80,${0.10 + 0.22 * r()})` : `rgba(255,255,255,${0.3 * r()})`; g.lineWidth = 0.5 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.stroke(); }
  for (let i = 0; i < 46; i++) { const x = r() * n, y = r() * n, q = 1 + 3.2 * r() * r(); g.fillStyle = `rgba(52,46,42,${0.35 + 0.5 * r()})`; g.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.28, w = q * (0.6 + 0.7 * r()); g.lineTo(x + w * Math.cos(a), y + w * Math.sin(a)); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// esmalte al sol: difuso + barniz. propia: un punto de luz propia para que el color aguante en sombra (no es neón: 6–14 % del color)
export function esmalte(THREE, color, tex, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, map: tex, roughness: o.rug ?? 0.42, metalness: 0, clearcoat: o.barniz ?? 0.7, clearcoatRoughness: 0.16, envMapIntensity: 1 }); m.emissive.set(color); m.emissiveIntensity = o.propia ?? 0.08; return m;
}

// ANILLOS: toros finos esmaltados con el canto exterior blanco. pon(mat4, color [r,g,b] lineal, grueso 0–1.5) en cada fotograma. arco = trozos de 45° (los de los anillos rotos)
export function makeAnillos(THREE, G, max, arco, o = {}) {
  const tubo = 0.115, g0 = new THREE.TorusGeometry(1, tubo, arco ? 8 : 12, arco ? 7 : 56, arco || Math.PI * 2); let g = g0;
  if (arco) { const tapas = [0, arco].map((a, i) => { const d = new THREE.CircleGeometry(tubo, 8); d.rotateX(i ? -Math.PI / 2 : Math.PI / 2); d.translate(1, 0, 0); d.rotateZ(a); return d; }); g = mergeGeometries([g0, ...tapas]); g.rotateZ(-arco / 2); }
  const gr = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('aGr', gr); gr.setUsage(THREE.DynamicDrawUsage);
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.2, side: arco ? THREE.DoubleSide : THREE.FrontSide }); const mete = (s, col) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGr; varying float vCanto;').replace('#include <begin_vertex>', `vec3 eje = vec3(normalize(position.xy + 1e-6), 0.0); vec3 transformed = eje + (position - eje) * aGr; vCanto = dot(position - eje, eje) / ${tubo.toFixed(3)};`);
    if (col) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCanto;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat kb = smoothstep(0.80, 0.86, vCanto); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80), kb);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16;');
  };
  m.onBeforeCompile = s => mete(s, true); m.customProgramCacheKey = () => 'anillo' + (arco ? 1 : 0);
  const M = new THREE.InstancedMesh(g, m, max); M.frustumCulled = false; M.castShadow = o.sombra !== false; M.receiveShadow = false; M.renderOrder = 28; M.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); G.add(M);
  let n = 0; return { M, abre() { n = 0; }, pon(mat, c, gu = 1) { if (n >= max || gu < 0.02) return; M.setMatrixAt(n, mat); M.instanceColor.setXYZ(n, c[0], c[1], c[2]); gr.setX(n, gu); n++; }, cierra() { M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; gr.needsUpdate = true; } } };
}

// TUBO VIVO: pon(puntos [Vector3…], radios […], ref Vector3 (normal aproximada del plano por el que va))
export function makeTubo(THREE, n, lados, mat) {
  const g = new THREE.BufferGeometry(), p = new Float32Array((n + 1) * (lados + 1) * 3), q = new Float32Array(p.length), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); const M = new THREE.Mesh(g, mat); M.frustumCulled = false; M.renderOrder = 29;
  const T = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  M.pon = (P, R, ref) => { let k = 0; for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; T.subVectors(b, a); if (T.lengthSq() < 1e-10) T.set(1, 0, 0); T.normalize(); B.crossVectors(ref, T).normalize(); N.crossVectors(T, B); for (let j = 0; j <= lados; j++, k += 3) { const w = j / lados * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w), x = B.x * c + N.x * s, y = B.y * c + N.y * s, z = B.z * c + N.z * s; q[k] = x; q[k + 1] = y; q[k + 2] = z; p[k] = P[i].x + x * R[i]; p[k + 1] = P[i].y + y * R[i]; p[k + 2] = P[i].z + z * R[i]; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  return M;
}
export const oro = (THREE, o = {}) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(1.0, 0.60, 0.13), metalness: 0.82, roughness: 0.27, clearcoat: 0.5, clearcoatRoughness: 0.1, emissive: new THREE.Color(1, 0.52, 0.06), emissiveIntensity: 0.16, ...o });

// LA LLAVE: eje en X, punta en x = 0, ojo en x = −L; plano de la llave, XY (dientes hacia −Y)
export function makeLlave(THREE, tex) {
  const G = new THREE.Group(), m = oro(THREE), L = LLAVE.L, P = [], cil = (r, x0, x1, n = 28) => { const c = new THREE.CylinderGeometry(r, r, x1 - x0, n); c.rotateZ(Math.PI / 2); c.translate((x0 + x1) / 2, 0, 0); return c; }, li = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.clearGroups(); return g; };
  P.push(li(extruye(THREE, LLAVE.ojo, 0.95, 0.24, 0.9)), li(extruye(THREE, LLAVE.pal, 0.72, 0.10, 0.7)), li(cil(0.48, -L + 4.8, -0.12)), li(cil(0.40, -0.13, 0)));
  for (const [x, r, w] of [[-L + 5.35, 0.78, 0.5], [-L + 5.95, 0.64, 0.3], [-3.75, 0.64, 0.32]]) { const t = new THREE.LatheGeometry([[0.3, -w / 2], [r - 0.1, -w / 2], [r, -w / 2 + 0.1], [r, w / 2 - 0.1], [r - 0.1, w / 2], [0.3, w / 2]].map(q => new THREE.Vector2(...q)), 28); t.rotateZ(Math.PI / 2); t.translate(x, 0, 0); P.push(li(toCreasedNormals(t, 0.5))); }
  const M = new THREE.Mesh(mergeGeometries(P), m); M.castShadow = M.receiveShadow = true; G.add(M); G.mat = m; return G;
}

// EL CANDADO: cuerpo de 8,2 × 7,2 × 3,4 m, cara en +Z; origen en el centro del cuerpo. set({ bombin (rad), abre 0–1, verde 0–1 })
export function makeCandado(THREE, tex) {
  const G = new THREE.Group(), W = 8.2, H = 7.2, D = 3.4, r = 1.25, pt = []; for (const [cx, cy, a0] of [[W / 2 - r, H / 2 - r, 0], [-W / 2 + r, H / 2 - r, 1], [-W / 2 + r, -H / 2 + r, 2], [W / 2 - r, -H / 2 + r, 3]]) for (let i = 0; i <= 10; i++) { const a = (a0 + i / 10) * Math.PI / 2; pt.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  const U = { uV: { value: 0 }, uRojo: { value: new THREE.Color(0.72, 0.012, 0.008) }, uVerde: { value: new THREE.Color(0.012, 0.40, 0.075) } }, tx = tex.clone(); tx.repeat.set(0.16, 0.16); tx.needsUpdate = true;
  const pinta = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tx, roughness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.13 });
  pinta.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uV; uniform vec3 uRojo, uVerde;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat kv = smoothstep(0.0, 0.5, uV * 9.0 - length(vQ - vec3(0.0, 0.0, 1.7))); vec3 esm = mix(uRojo, uVerde, kv); diffuseColor.rgb *= esm;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += esm * 0.13;'); };
  const acero = new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 0.85, roughness: 0.26, clearcoat: 0.3, emissive: 0x8a95a0, emissiveIntensity: 0.10 }), laton = new THREE.MeshStandardMaterial({ color: 0xaeb4ba, metalness: 0.75, roughness: 0.38, emissive: 0x8a95a0, emissiveIntensity: 0.08 }), negro = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 });
  const pon = (g, m, p = G) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  pon(extruye(THREE, [[pt]], D, 0.42, 0.9), [pinta, pinta]);
  for (const [x, y] of [[-3.3, 2.9], [3.3, 2.9], [-3.3, -2.9], [3.3, -2.9]]) { const q = new THREE.SphereGeometry(0.30, 16, 8, 0, 6.3, 0, 1.3); q.rotateX(Math.PI / 2); q.scale(1, 1, 0.55); q.translate(x, y, D / 2 - 0.05); pon(q, acero); }
  const aro = new THREE.TorusGeometry(2.12, 0.20, 12, 48); aro.translate(0, 0, D / 2); pon(aro, acero); const disco = new THREE.Group(); disco.position.z = D / 2; G.add(disco); const dg = new THREE.CylinderGeometry(2.05, 2.05, 0.10, 48); dg.rotateX(Math.PI / 2); pon(dg, laton, disco);
  const oj = new THREE.CircleGeometry(0.66, 32); oj.translate(0, 0, 0.058); pon(oj, negro, disco); const ra = new THREE.PlaneGeometry(0.86, 1.95); ra.translate(0, -0.98, 0.058); pon(ra, negro, disco);
  for (const [r0, r1] of [[1.5, 1.56], [1.8, 1.86]]) { const a = new THREE.RingGeometry(r0, r1, 48); a.translate(0, 0, 0.054); pon(a, new THREE.MeshStandardMaterial({ color: 0x5b6066, metalness: 0.7, roughness: 0.5 }), disco); }
  // el arco: dos patas y media vuelta; la pata derecha es la larga (no sale del cuerpo al abrirse)
  const ar = new THREE.Group(); G.add(ar); const rA = 2.55, tA = 0.66, yB = H / 2 + 1.5, C = []; C.push(new THREE.Vector3(-rA, H / 2 - 0.7, 0), new THREE.Vector3(-rA, H / 2 + 0.4, 0)); for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); C.push(new THREE.Vector3(rA * Math.cos(a), yB + rA * Math.sin(a), 0)); } C.push(new THREE.Vector3(rA, H / 2 + 0.4, 0), new THREE.Vector3(rA, H / 2 - 3, 0));
  pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C, false, 'catmullrom', 0.2), 72, tA, 18), acero, ar); const tp = new THREE.SphereGeometry(tA, 18, 10); tp.scale(1, 0.4, 1); tp.translate(-rA, H / 2 - 0.7, 0); pon(tp, acero, ar);
  for (const x of [-rA, rA]) { const c = new THREE.TorusGeometry(tA + 0.14, 0.14, 8, 28); c.rotateX(Math.PI / 2); c.translate(x, H / 2 + 0.02, 0); pon(c, negro); }
  G.set = ({ bombin = 0, abre = 0, verde = 0 }) => { disco.rotation.z = bombin; ar.position.set(0, 2.0 * abre, 0); const a = 0.80 * abre; ar.rotation.y = a; ar.position.x = rA - rA * Math.cos(a); ar.position.z = rA * Math.sin(a); U.uV.value = verde * 1.1; };
  G.D = D; G.alto = yB + rA; return G;
}
// LA CADENA que lo cuelga: eslabones por una curva cerrada
export function makeCadena(THREE, pts, largo = 1.15, g0 = 0.17) {
  const c = new THREE.CatmullRomCurve3(pts, true), L = c.getLength(), n = Math.round(L / (largo * 0.74) / 2) * 2, e = new THREE.TorusGeometry(0.34, g0, 8, 20); { const p = e.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sign(p.getX(i)) * (largo / 2 - 0.34)); e.computeVertexNormals(); }
  const M = new THREE.InstancedMesh(e, new THREE.MeshStandardMaterial({ color: 0xaab0b6, metalness: 0.8, roughness: 0.36, emissive: 0x8a95a0, emissiveIntensity: 0.07 }), n), m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const p = c.getPointAt(i / n); X.copy(c.getTangentAt(i / n)); Z.crossVectors(X, up).normalize(); Y.crossVectors(Z, X); if (i % 2) { const y = Y.clone(); Y.copy(Z); Z.copy(y).negate(); } m.makeBasis(X, Y, Z).setPosition(p); M.setMatrixAt(i, m); } M.castShadow = true; M.frustumCulled = false; return M;
}

// EL CRÁTER: calco con relieve (color + normales) y losas de asfalto levantadas en el borde. Radio 1,5 m
export async function makeCrater(THREE, renderer) {
  const G = new THREE.Group(), L = new THREE.TextureLoader(), [tc, tn] = await Promise.all([L.loadAsync(URLB + 'crater_c.png'), L.loadAsync(URLB + 'crater_n.png')]); tc.colorSpace = THREE.SRGBColorSpace; tc.anisotropy = tn.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: tc, color: new THREE.Color(1.4, 1.38, 1.34), normalMap: tn, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), q = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), m); q.rotation.x = -Math.PI / 2; q.position.y = 0.012; q.receiveShadow = true; q.renderOrder = 2; G.add(q);
  const P = [], N = 15; for (let i = 0; i < N; i++) {
    const a = (i + 0.35 * h1(i + 3)) / N * 2 * Math.PI, w = 0.15 + 0.13 * h1(i + 9), l = 0.15 + 0.13 * h1(i + 19), pol = [[-w, -l * 0.8], [-w * 0.3, -l], [w * (0.6 + 0.4 * h1(i)), -l * 0.7], [w, l * 0.3 * h1(i + 5)], [w * 0.5, l], [-w * 0.7, l * (0.6 + 0.3 * h1(i + 7))]];
    const g = extruye(THREE, [[pol]], 0.075, 0.012, 0.3); g.clearGroups(); g.deleteAttribute('uv'); g.rotateX(-Math.PI / 2); g.rotateX(0.30 + 0.38 * h1(i + 31)); g.translate(0, 0.055 + 0.03 * h1(i + 2), 0.66 + 0.12 * h1(i + 12)); g.rotateY(a); P.push(g);
  }
  const l = new THREE.Mesh(mergeGeometries(P), new THREE.MeshStandardMaterial({ color: 0x6b6a67, roughness: 0.94 })); l.castShadow = l.receiveShadow = true; G.add(l); G.losas = l; G.calco = q; return G;
}
// POLVO: tarjetas de cara a la cámara con una nube suave. pon(p, tamaño, giro, alfa, tono)
export function makePolvo(THREE, G, max) {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); for (let i = 0; i < 70; i++) { const a = h1(i) * 6.28, d = 34 * Math.sqrt(h1(i + 50)), q = 9 + 17 * h1(i + 90), x = 64 + d * Math.cos(a), y = 64 + d * Math.sin(a), R = g.createRadialGradient(x, y, 0, x, y, q), v = Math.round(205 + 50 * h1(i + 130) - 45 * (y / n)); R.addColorStop(0, `rgba(${v},${v},${v},0.16)`); R.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = R; g.fillRect(0, 0, n, n); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(1, 1), al = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); geo.setAttribute('aA', al);
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new THREE.Color(0.52, 0.47, 0.41) }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aA; varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vA;'); };
  const M = new THREE.InstancedMesh(geo, m, max); M.frustumCulled = false; M.renderOrder = 27; G.add(M); let k = 0; const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), gz = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  return { M, abre() { k = 0; }, pon(p, s, gi, a, cam) { if (k >= max || a < 0.01) return; q.copy(cam.quaternion).multiply(gz.setFromAxisAngle(Z, gi)); M.setMatrixAt(k, mt.compose(p, q, e.setScalar(s))); al.setX(k++, a); }, cierra() { M.count = k; M.visible = k > 0; if (k) { M.instanceMatrix.needsUpdate = true; al.needsUpdate = true; } } };
}
