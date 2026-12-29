// EL VALLE: el terreno (roca con rellanos, monte bajo, el río al fondo y la pista de la ladera), los pinos (los de icao, vistos de lejos), el lago de aguas arriba y el camión de bomberos, diminuto, en la pista.
//   const V = await makeValle(THREE, R, { E, renderer, scene, SIT, S }) → { G, set(t, cam), ancla('camion') }      La forma del terreno es hT(x, z), de sitios.js. La luz del terreno va cocida por vértice (sol con su sombra y cielo tapado); el agua se mueve con S.W (cierra el bucle)
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cargaPinosLejos } from '../../bomberados_icao/web/pinos_lejos.js';
import { ruidoTex } from './ruido.js';
import { cieloBarato } from './luz_barata.js';
import { ARCO, borde, hT, LAGO, VALLE, rio, CAMION, h1, h2, fb, cl, mx, sm } from './sitios.js';

export async function makeValle(THREE, R, { E, renderer, scene, SIT, S }) {
  const G = new THREE.Group(); G.name = 'valle'; const V = (x, y, z) => new THREE.Vector3(x, y, z), cielo = cieloBarato(THREE, { E, scene }), D = E.dir.clone().normalize(), SOL = E.sol.color.clone().multiplyScalar(E.sol.intensity);
  const BR = { uBr: { value: 0.00062 }, uBrC: { value: V(0.50, 0.60, 0.72) } }, GB = `uniform float uBr; uniform vec3 uBrC; vec3 bruma(vec3 c, vec3 w) { float d = length(w - cameraPosition); return mix(c, uBrC * (1.0 + 0.55 * pow(max(0.0, dot(normalize(w - cameraPosition), vec3(${D.toArray().map(q => q.toFixed(4)).join(',')}))), 4.0)), 1.0 - exp(-max(0.0, d - 45.0) * uBr)); }`;
  // ------------------------------------------------ la rejilla: fina donde se ve de cerca, abierta lejos
  const lin = (a, b, f0, f1, paso, cre) => { const L = []; for (let x = f0; x <= f1; x += paso) L.push(x); let p = paso, x = f0; while (x > a) { p *= cre; x -= p; L.unshift(x); } p = paso; x = L[L.length - 1]; while (x < b) { p *= cre; x += p; L.push(x); } return L; };
  const X = lin(-520, 480, -92, 66, 1.7, 1.13), Z = lin(-560, 560, -6.5, 100, 1.7, 1.12), nx = X.length, nz = Z.length, Y = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) Y[j * nx + i] = hT(X[i], Z[j]);
  const busca = (L, v) => { let a = 0, b = L.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (L[m] <= v) a = m; else b = m - 1; } return a; }, hG = (x, z) => { const i = busca(X, x), j = busca(Z, z), f = cl((x - X[i]) / (X[i + 1] - X[i])), g = cl((z - Z[j]) / (Z[j + 1] - Z[j])), a = j * nx + i; return mx(mx(Y[a], Y[a + 1], f), mx(Y[a + nx], Y[a + nx + 1], f), g); };
  const enPresa = (x, z) => x > ARCO.x0 && x < ARCO.x1 && z < borde(x) && z > borde(x) - ARCO.ancho;
  const alSol = (x, y, z) => { let k = 1; for (let d = 2.5; d < 260; d *= 1.32) { const px = x + D.x * d, py = y + D.y * d + 0.4, pz = z + D.z * d; if (py < 0 && enPresa(px, pz)) return 0; k = Math.min(k, cl(0.5 + (py - hG(px, pz)) / (0.035 * d + 0.5))); if (k <= 0) return 0; } return k; };
  const pos = new Float32Array(nx * nz * 3), luz = new Float32Array(nx * nz * 4), ix = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i, x = X[i], z = Z[j], y = Y[a]; pos.set([x, y, z], a * 3); let oc = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) { let m = 0; for (const r of [4, 11, 28, 60]) { const px = x + dx * r, pz = z + dz * r; m = Math.max(m, ((enPresa(px, pz) ? 0 : hG(px, pz)) - y) / r); } oc += Math.atan(Math.max(0, m)) / 1.5708; }
    const so = alSol(x, y, z), ao = 1 - 0.78 * oc / 8; luz.set([so, ao, fb(x * 0.021 + 7, z * 0.021), fb(x * 0.11, z * 0.11 + 20)], a * 4); if (i < nx - 1 && j < nz - 1) ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.BufferAttribute(luz, 4)); g.setIndex(ix); g.computeVertexNormals(); { const n = g.attributes.normal; if (n.getY(5) < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  // texturas del kit, como números (no como material)
  const tx = async (n, m, srgb) => { const t = await new THREE.TextureLoader().loadAsync(new URL(`../../../bomberados/plantillas/realismo/cache/ph/tex/${n}/${m}.jpg`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [roca, matas, nroca] = await Promise.all([tx('roca_grieta', 'diff', true), tx('suelo_matas', 'diff', true), tx('roca_grieta', 'nor')]);
  const mT = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...BR, tR: { value: roca }, tM: { value: matas }, tN: { value: nroca }, tRu: { value: ruidoTex(THREE) }, uS: { value: V(SOL.r, SOL.g, SOL.b) } },
    vertexShader: 'attribute vec4 aL; varying vec4 vL; varying vec3 vW, vN; void main() { vL = aL; vW = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tR, tM, tN, tRu; uniform vec3 uS; varying vec4 vL; varying vec3 vW, vN; ${cielo.glsl} ${GB}
    void main() { vec3 n = normalize(vN), w = vW, an = abs(n); float pl = n.y; vec2 uL = an.x > an.z ? vec2(w.z, w.y) : vec2(w.x, w.y);
      vec4 m = texture2D(tRu, w.xz / 47.0), e = texture2D(tRu, uL / 23.0 + 0.3), f = texture2D(tRu, w.xz / 7.3), hh = texture2D(tRu, w.zx / 2.7 + 0.2);
      vec3 r = texture2D(tR, uL / vec2(9.0, 7.5)).rgb, r2 = texture2D(tR, uL / vec2(31.0, 27.0) + 0.4).rgb; { float lr = dot(r, vec3(0.33)), l2 = dot(r2, vec3(0.33)); r = mix(vec3(lr), r, 0.30) * vec3(1.06, 1.0, 0.90) * (0.40 + 2.1 * l2) * (0.62 + 0.80 * e.g); }
      vec3 bump = texture2D(tN, uL / vec2(9.0, 7.5)).xyz * 2.0 - 1.0; vec3 nr = normalize(n + 0.85 * (an.x > an.z ? vec3(0.0, bump.y, bump.x) : vec3(bump.x, bump.y, 0.0)));
      vec3 s = texture2D(tM, w.xz / 6.5).rgb; s = mix(vec3(dot(s, vec3(0.33))), s, 0.72) * mix(vec3(0.42, 0.45, 0.29), vec3(0.66, 0.60, 0.43), smoothstep(0.30, 0.72, m.r * 0.6 + f.r * 0.4)) * (0.55 + 0.45 * f.g + 0.35 * hh.g); s = mix(s, vec3(0.034, 0.045, 0.021) * (0.5 + 1.0 * hh.g), 0.90 * smoothstep(0.50, 0.58, hh.r * 0.45 + f.r * 0.30 + m.g * 0.25 + 0.035));
      float k = smoothstep(0.62, 0.76, pl + 0.50 * (e.r - 0.5) + 0.42 * (f.r - 0.5)); 
      // el fondo del valle: grava del cauce y el agua del río
      float xr = -2.0 + 7.0 * sin((w.z - 6.0) * 0.028) * smoothstep(4.0, 40.0, w.z), dr = abs(w.x - xr) + 3.0 * (m.r - 0.5), fon = smoothstep(-55.0, -59.5, w.y) * step(0.0, w.z); s = mix(s, vec3(0.36, 0.33, 0.28) * (0.55 + 0.8 * f.g), fon * smoothstep(16.0, 9.0, dr));
      vec3 alb = mix(r, s, k); vec3 N = normalize(mix(nr, n, k));
      // la pista: tierra clara en el rellano
      float yp = ${(VALLE.suelo * (1 - SIT.PISTA.s)).toFixed(3)} - 0.055 * (w.z - 10.0), pis = step(w.x, 0.0) * step(0.0, w.z) * smoothstep(0.55, 0.15, abs(w.y - yp)); alb = mix(alb, vec3(0.46, 0.38, 0.28) * (0.72 + 0.5 * f.g), pis);
      vec3 c = alb * (uS * max(0.0, dot(N, vec3(${D.toArray().map(q => q.toFixed(5)).join(',')}))) * vL.x + 3.14159 * cieloSH(N) * vL.y) / 3.14159;
      gl_FragColor = vec4(bruma(c, w), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const ter = new THREE.Mesh(g, mT); ter.name = 'terreno'; ter.frustumCulled = false; G.add(ter);

  // ------------------------------------------------ el agua: el lago (aguas arriba) y el río
  const mA = new THREE.ShaderMaterial({ uniforms: { ...BR, tRu: { value: ruidoTex(THREE) }, uT: { value: 0 }, uS: { value: V(SOL.r, SOL.g, SOL.b) }, uH: { value: new THREE.Vector3(0.055, 0.095, 0.095) } }, vertexShader: 'varying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `uniform sampler2D tRu; uniform float uT; uniform vec3 uS, uH; varying vec3 vW; ${cielo.glsl} ${GB}
    void main() { vec3 w = vW, v = normalize(cameraPosition - w); float d = length(cameraPosition - w); vec2 a = w.xz / 9.0 + vec2(sin(uT), cos(uT)) * 0.06, b = w.zx / 4.1 - vec2(cos(uT * 2.0), sin(uT * 2.0)) * 0.05; vec2 q = (texture2D(tRu, a).rg + texture2D(tRu, b).gr - 1.0) * 0.55 / (1.0 + d * 0.012);
      vec3 n = normalize(vec3(q.x, 1.0, q.y)), r = reflect(-v, n); float fr = 0.03 + 0.97 * pow(1.0 - max(0.0, dot(n, v)), 5.0); r.y = abs(r.y); vec3 ci = 0.9 * cieloSH(normalize(vec3(r.x, r.y * 0.6 + 0.12, r.z))); vec3 l = vec3(${D.toArray().map(x => x.toFixed(5)).join(',')}); float es = pow(max(0.0, dot(r, l)), 420.0) * 9.0;
      vec3 c = uH * (0.35 + 0.9 * cieloSH(vec3(0.0, 1.0, 0.0))) * (1.0 - fr) + ci * fr + uS * es * fr; gl_FragColor = vec4(bruma(c, w), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  { const la = new THREE.Mesh(new THREE.PlaneGeometry(1100, 700).rotateX(-Math.PI / 2), mA), s = 354; la.position.set(-20, LAGO, -s - 2.6); la.name = 'lago'; G.add(la); // el lago acaba dentro de la presa: el borde de delante va por la cuerda del arco
    const L = [], I = []; let k = 0; for (let z = 1; z < 420; z += 4) { const x = rio(z), an = 4.6 + 1.6 * Math.sin(z * 0.05); L.push(x - an, VALLE.suelo + 0.05 - 0.4, z, x + an, VALLE.suelo + 0.05 - 0.4, z); if (k) I.push(k - 2, k, k - 1, k - 1, k, k + 1); k += 2; } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); r.setIndex(I); const m2 = mA.clone(); m2.uniforms = { ...mA.uniforms, uH: { value: new THREE.Vector3(0.06, 0.13, 0.12) } }; m2.side = THREE.DoubleSide; const o = new THREE.Mesh(r, m2); o.name = 'rio'; G.add(o); }

  // ------------------------------------------------ los pinos: en las laderas y en los rellanos, nunca a menos de 42 m del dron ni en la pista, el cauce o la presa
  const PL = await cargaPinosLejos(THREE), TI = ['a000', 'b000', 'c000', 'a120', 'b120', 'c120', 'a240', 'b240', 'c240'], LI = Object.fromEntries(TI.map(k => [k, []])); let n = 0;
  const yPista = z => VALLE.suelo * (1 - SIT.PISTA.s) - 0.055 * (z - 10);
  for (let i = 0; i < 9000 && n < (window.PINOS ?? 1150); i++) {
    const lejos = i % 4 === 2, monte = i % 4 === 3, x = lejos ? mx(-330, 300, h1(i + 0.5)) : monte ? mx(-270, -92, h1(i + 0.5)) : mx(-150, 120, h1(i + 0.5)), z = lejos ? mx(-330, 330, h1(i + 7000.5)) : monte ? mx(-90, 75, h1(i + 7000.5)) : mx(-60, 190, h1(i + 7000.5)), zb = borde(cl(x, -150, 150)), ab = z - zb;
    if (Math.hypot(x, z) < 44 || (ab < 5 && ab > -9 && x > -110 && x < 104)) continue; const y = hG(x, z), e = 1.6, ny = 1 / Math.hypot(1, (hG(x + e, z) - hG(x - e, z)) / (2 * e), (hG(x, z + e) - hG(x, z - e)) / (2 * e)); if (y < LAGO + 1 && ab < 0) continue; if (ab > 0 && (Math.abs(x - rio(z)) < 13 || (x < 0 && Math.abs(y - yPista(z)) < 2.4))) continue;
    if (ny < 0.50 || (ny < 0.72 && h1(i + 300) > (ny - 0.46) * 3)) continue; if (fb(x * 0.03 + 40, z * 0.03) < 0.36 + 0.16 * h1(i + 90)) continue; const s = mx(0.42, 0.86, h1(i + 50)), so = alSol(x, y + 6, z), v = 0.72 + 0.5 * h1(i + 33); LI[TI[Math.floor(h1(i + 11) * 9)]].push({ x, y: y - 0.3, z, s, tono: [v * mx(0.55, 1.08, so), v * mx(0.62, 1.04, so), v * mx(0.75, 0.92, so)], q: 0 }); n++; }
  const pinos = PL.bosque(LI, { ...BR, uGan: { value: 8.5 }, uLod: { value: 0.12 }, uCor: { value: 0.5 } }, { glsl: GB + ' vec3 mas(vec3 w, vec3 c, vec3 alb, float alt) { return bruma(c, w); }' }); G.add(pinos);

  // ------------------------------------------------ el camión, fundido por material
  const CA = new THREE.Group(); { const a = R.autobomba(), o = a.G || a; o.updateMatrixWorld(true); const pm = new Map(); o.traverse(q => { if (!q.isMesh || !q.visible) return; const m = Array.isArray(q.material) ? q.material[0] : q.material, k = m.uuid; let ge = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); for (const at of Object.keys(ge.attributes)) if (!['position', 'normal', 'uv'].includes(at)) ge.deleteAttribute(at); if (!ge.attributes.uv) ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 2), 2)); ge.applyMatrix4(q.matrixWorld); if (!pm.has(k)) pm.set(k, [m, []]); pm.get(k)[1].push(ge); }); for (const [m, L] of pm.values()) { const q = new THREE.Mesh(mergeGeometries(L), m); q.castShadow = false; q.receiveShadow = false; CA.add(q); } }
  CA.position.set(CAMION.x, hG(CAMION.x, CAMION.z) + 0.02, CAMION.z); CA.rotation.y = CAMION.yaw; G.add(CA);
  { const so = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 4.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { gl_FragColor = vec4(0.02, 0.022, 0.03, 0.62 * smoothstep(1.0, 0.55, max(abs(vU.x), abs(vU.y)))); }' })); so.position.y = 0.05; so.rotation.y = Math.PI / 2; CA.add(so); }
  let ord = '';
  const set = (t, cam) => { mA.uniforms.uT.value = t * S.W(4); G.children.forEach(o => { if (o.name === 'rio') o.material.uniforms.uT.value = t * S.W(4); }); const k = cam ? `${Math.round(cam.position.x / 12)},${Math.round(cam.position.y / 12)},${Math.round(cam.position.z / 12)}` : ''; if (cam && k !== ord) { ord = k; pinos.userData.ordena({ position: { x: Math.round(cam.position.x / 12) * 12, y: Math.round(cam.position.y / 12) * 12, z: Math.round(cam.position.z / 12) * 12 } }); } };
  console.log(`> valle: ${(ix.length / 3) | 0} triángulos de terreno, ${n} pinos`);
  return { G, set, hG, ancla: k => (k === 'camion' ? [CAMION.x, CA.position.y + 3.0, CAMION.z] : null), camion: CA };
}
