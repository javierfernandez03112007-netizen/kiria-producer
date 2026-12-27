// LETRAS GIGANTES plantadas en la ladera, como el letrero de Hollywood: chapa pintada con bisel, remaches y chorretones, canto oscuro y celosía detrás.
//   const LT = await makeLetras(THREE, R, { renderer, E, scene, suelo }) → { G, ancho(texto, alto, sx), pon(lista, cam), rota(e), tri(), golpeK, U }
//   pon([{ ch, p:[x,y,z] (centro de la base), q:[x,y,z,w] | rot:[rx,ry,rz], alto, tinta, luz, alza, sucio, sx, sombra, suelo }])  con TODAS las letras del fotograma
//   rota({ ch, p, q, alto, tinta, k, viento, dur, luz, sucio } | null): la letra que se hace trizas
// Un InstancedMesh por glifo. La luz se calcula aquí (sol de la escena + cielo + rebote + algo de luz propia en la cara) con el sol y la oclusión cocidos por
// vértice (letras/hornear.py). La sombra en el suelo la echa cada letra con su silueta de verdad aplastada en el plano, sin mapa de sombras.
import { ancho, indice, CH } from './letras/metricas.js';
export { ancho };
const URLB = new URL('./letras/', import.meta.url).href, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const TINTAS = [[1.02, 1.0, 0.955], [1.36, 0.56, 0.0], [1.02, 0.075, 0.022], [1.22, 0.24, 0.0]];       // luz que da la cara (lineal, antes de ACES): blanco · amarillo #ffc400 · rojo #ff3b1f · naranja
const tintaDe = (t, o) => { if (Array.isArray(t)) return t; t = cl(t || 0, 0, 3); const i = Math.min(2, Math.floor(t)), f = t - i, a = TINTAS[i], b = TINTAS[i + 1]; for (let j = 0; j < 3; j++) o[j] = a[j] + (b[j] - a[j]) * f; return o; };

// de tumbada (ladera arriba) a de pie: la levantan, coge carrera, pega contra el tope (golpeK) y rebota dos veces. Devuelve lo que le falta para estar de pie (1 = tumbada)
export const golpeK = 0.56;
export function curvaAlza(k) {
  if (k >= 1) return 0; if (k <= 0) return 1; if (k < golpeK) { const u = k / golpeK; return 1 - (0.25 * u * u + 0.75 * u * u * u) ; }
  const u = (k - golpeK) / (1 - golpeK); return u < 0.58 ? 0.13 * Math.sin(Math.PI * u / 0.58) : 0.028 * Math.sin(Math.PI * (u - 0.58) / 0.42);
}

export async function makeLetras(THREE, R, o = {}) {
  const { E, scene } = o, G = new THREE.Group(); G.name = 'letras'; if (scene) scene.add(G);
  const buf = await (await fetch(URLB + 'glifos.bin')).arrayBuffer(), h = new Uint32Array(buf, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, h))), D = 4 + h, T = H.T, AT = H.atlas;
  const carga = (n, mm) => new THREE.TextureLoader().loadAsync(URLB + n).then(t => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = mm; t.minFilter = mm ? THREE.LinearMipmapNearestFilter : THREE.LinearFilter; if (mm) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 1; } return t; });
  const [tS, tC] = await Promise.all([carga('sdf.png', false), carga('chapa.png', true)]);
  const dirSol = (E && E.dir ? E.dir.clone() : new THREE.Vector3(-0.649, 0.742, -0.168)).normalize(), cSol = new THREE.Color(0.991, 1, 0.912), iSol = E && E.sol ? E.sol.intensity : 4.434;
  const U = { uSol: { value: dirSol }, uCSol: { value: new THREE.Vector3(cSol.r, cSol.g, cSol.b).multiplyScalar(iSol / Math.PI) }, uCielo: { value: new THREE.Vector3(0.34, 0.41, 0.52) }, uRebote: { value: new THREE.Vector3(0.115, 0.10, 0.085) }, uPropia: { value: 0.52 }, tC: { value: tC }, tS: { value: tS },
    uAt: { value: new THREE.Vector4(AT.px / (AT.cel * AT.col), AT.px / (AT.cel * AT.fil), 0, 0) }, uSombra: { value: 0.62 } };

  // ------------------------------------------------------------------ la chapa
  const FS_LUZ = `uniform vec3 uSol, uCSol, uCielo, uRebote; uniform float uPropia; uniform sampler2D tC;
    varying vec3 vN, vW, vP, vA; flat varying vec4 vCol, vE;
    vec3 chapa(vec3 n, float cara, float fondo, float sol, float ao) {
      vec3 t = texture2D(tC, vE.y * vP.xy * 0.3125 + vE.w * vec2(7.31, 3.17)).rgb; float rel = (t.g - 0.5) * 2.0, y = vP.y, luz = vCol.a, sucio = vE.x;
      float gota = t.r - 0.5, viejo = smoothstep(0.86, 0.93, t.b) * (1.0 - 0.8 * luz);                                   // desconchones
      vec3 col = vCol.rgb; col *= 1.0 + gota * 0.6 * (1.0 - 0.5 * luz); col = mix(col, vec3(0.30, 0.24, 0.20), viejo * 0.45); col *= 1.0 + rel * 0.55;
      float ceniza = 1.0 - smoothstep(0.0, 0.20 + 0.45 * gota, y); ceniza *= ceniza * (1.0 - 0.6 * luz); col = mix(col, vec3(0.27, 0.235, 0.20), ceniza * 0.72);
      float tizne = sucio * smoothstep(0.05, 1.0, sucio * 0.55 + (t.b - 0.5) * 0.75 + gota * 1.5 + 0.55 * (0.62 - y)); col = mix(col, vec3(0.045, 0.04, 0.036) + vCol.rgb * 0.05, tizne * 0.86);
      vec3 hierro = vec3(0.115, 0.112, 0.11), canto = vCol.rgb * vec3(0.30, 0.27, 0.25) * (1.0 + gota * 0.5) * (1.0 - 0.6 * sucio);
      vec3 alb = mix(hierro, mix(vec3(0.17, 0.155, 0.145) * (1.0 + 0.5 * gota), mix(canto, col, cara), smoothstep(0.30, 0.45, vA.x)), fondo); alb = mix(alb, vec3(0.03), sucio * 0.5 * (1.0 - cara));
      float veo = max(dot(n, uSol), 0.0) * sol; vec3 amb = mix(uRebote, uCielo, n.y * 0.5 + 0.5) * ao;
      vec3 v = normalize(cameraPosition - vW), hh = normalize(v + uSol); float br = pow(max(dot(n, hh), 0.0), 38.0) * sol * smoothstep(0.0, 0.2, dot(n, uSol)) * (0.25 + 0.5 * cara) * (1.0 - sucio) * fondo;
      float fr = 1.0 - max(dot(n, v), 0.0); fr *= fr * fr;
      vec3 c = alb * (amb + uCSol * veo * mix(1.0, 0.62, cara)) + uCSol * br * 0.55 + uCielo * fr * 0.22 * ao * fondo;
      c += alb * cara * (uPropia * (1.0 - 0.8 * veo) + luz * (0.42 + 0.43 * min(vCol.r, min(vCol.g, vCol.b)))) * (0.90 + 0.14 * y) + vCol.rgb * luz * (1.0 - cara) * fondo * 0.6;                       // la cara nunca se queda apagada
      return c; }`;
  const VSI = `attribute vec4 aDat, aCol, aE; varying vec3 vN, vW, vP, vA; flat varying vec4 vCol, vE;
    void main() { mat3 m = mat3(instanceMatrix); vec3 s = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])); vN = m * (normal / s); vP = position; vP.x *= sqrt(s.x / s.y); vA = aDat.xyz; vCol = aCol; vE = aE;
      vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VSI, fragmentShader: FS_LUZ + `
    void main() { vec3 n = normalize(vN); float cara = smoothstep(0.66, 0.94, vA.x), fondo = step(0.12, vA.x), sol = vA.y; sol *= smoothstep(-0.05, 0.05, vP.y - vE.z + 0.5 * (1.0 - vA.x));   // la vecina de la izquierda tapa el sol
      gl_FragColor = vec4(chapa(n, cara, fondo, sol, vA.z), 1.0); ${FIN} }` });
  const at = (geo, n, i, of, k, Tn, norm) => geo.setAttribute(n, new THREE.BufferAttribute(new Tn(buf, D + of, i * k), k, norm));
  const geometria = d => { const g = new THREE.BufferGeometry(); const p = new Int16Array(buf, D + d.p, d.n * 4), f = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) for (let j = 0; j < 3; j++) f[i * 3 + j] = p[i * 4 + j] / 16384; g.setAttribute('position', new THREE.BufferAttribute(f, 3)); at(g, 'normal', d.n, d.no, 4, Int8Array, true); at(g, 'aDat', d.n, d.a, 4, Uint8Array, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, D + d.ix, d.i), 1)); return g; };
  const inst = (g, n, k, c) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(c * k), k).setUsage(THREE.DynamicDrawUsage)), MA = {}, CAP0 = o.cupo || 16;
  // tres mallas por letra: 'n' de cerca, 'l' de lejos (la cuarta parte de triángulos) y 's' la silueta para la sombra. Se crean al usarlas y crecen si hace falta
  const malla = (ch, cupo) => { const v = MA[ch], M = v || { ch }, d = H.glifos[ch]; M.cupo = cupo;
    for (const k of ['n', 'l', 's']) { const w = M[k], g = w ? w.geometry : geometria(k === 'n' ? d : k === 'l' ? d.lejos : d.sombra); if (k === 's') { inst(g, 'aSu', 4, cupo); inst(g, 'aK', 1, cupo); } else { inst(g, 'aCol', 4, cupo); inst(g, 'aE', 4, cupo); } if (w) { G.remove(w); w.dispose(); }
      const m = M[k] = new THREE.InstancedMesh(g, k === 's' ? mS1 : mat, cupo); m.frustumCulled = false; m.renderOrder = k === 's' ? 1 : 2; m.count = 0; m.visible = false; m.castShadow = !!o.mapaSombras && k !== 's'; m.name = `letra ${ch} ${k}`; G.add(m); }
    if (M.s2) G.remove(M.s2); M.s2 = new THREE.InstancedMesh(M.s.geometry, mS2, cupo); M.s2.instanceMatrix = M.s.instanceMatrix; M.s2.frustumCulled = false; M.s2.renderOrder = 1.01; M.s2.visible = false; G.add(M.s2); return MA[ch] = M; };

  // ------------------------------------------------------------------ sombras en el suelo: la silueta de cada letra aplastada en su plano según el sol, y un cerco oscuro al pie. Dos pasadas (el mínimo en el alfa y luego
  // multiplicar por él) para que las sombras de letras vecinas no se sumen. Van con los opacos (renderOrder 1): después del suelo y antes que las letras. Se acercan 0,9 m a la cámara para no morderse con el terreno.
  const ACERCA = 'v.xyz *= 1.0 - min(0.02, 0.9 / max(1.0, -v.z)); gl_Position = projectionMatrix * v;';
  const VSS = `uniform vec3 uSol; attribute vec4 aSu; attribute float aK; varying float vK; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); float d = dot(w.xyz, aSu.xyz) - aSu.w; vK = aK * smoothstep(-0.8, -0.25, d); w.xyz -= d > 0.0 ? uSol * d / dot(uSol, aSu.xyz) : aSu.xyz * d; vec4 v = viewMatrix * w; ${ACERCA} }`;
  const sB = { uniforms: U, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, transparent: false }, MINI = { blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, MULT = { blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.DstAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor }, FS2 = 'void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }';
  const mS1 = new THREE.ShaderMaterial({ ...sB, ...MINI, vertexShader: VSS, fragmentShader: 'uniform float uSombra; varying float vK; void main() { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0 - uSombra * vK); }' }), mS2 = new THREE.ShaderMaterial({ ...sB, ...MULT, vertexShader: VSS, fragmentShader: FS2 });
  const NS = o.maxLetras || 300, gS = new THREE.InstancedBufferGeometry(); gS.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); gS.setIndex([0, 1, 2, 0, 2, 3]); inst(gS, 'sO', 3, NS); inst(gS, 'sU', 4, NS); inst(gS, 'sV', 4, NS); inst(gS, 'sK', 1, NS); const aS = gS.attributes;
  const VSC = `attribute vec3 sO; attribute vec4 sU, sV; attribute float sK; varying vec4 vL; varying float vK; void main() { vK = sK; vL = vec4(position.x * sU.w, position.y * sV.w, sU.w, sV.w); vec4 v = viewMatrix * vec4(sO + sU.xyz * position.x + sV.xyz * position.y, 1.0); ${ACERCA} }`;   // coordenadas en alturas de letra
  const mC1 = new THREE.ShaderMaterial({ ...sB, ...MINI, vertexShader: VSC, fragmentShader: 'varying vec4 vL; varying float vK; void main() { vec2 c = max(abs(vL.xy) - vL.zw + 0.22, 0.0) / 0.22; float r = max(0.0, 1.0 - length(c)); gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0 - vK * r * r); }' }), mC2 = new THREE.ShaderMaterial({ ...sB, ...MULT, vertexShader: VSC, fragmentShader: FS2 });
  const S1 = new THREE.Mesh(gS, mC1), S2 = new THREE.Mesh(gS, mC2); S1.renderOrder = 1; S2.renderOrder = 1.01; for (const s of [S1, S2]) { s.frustumCulled = false; s.visible = false; G.add(s); }

  // ------------------------------------------------------------------ poner las letras
  const m4 = new THREE.Matrix4(), V = () => new THREE.Vector3(), P = V(), K = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), EU = new THREE.Euler(), X = V(), N = V(), u = V(), v = V(), w = V(), a = V(), EX = new THREE.Vector3(1, 0, 0), tin = [0, 0, 0];
  const suelo0 = (o.suelo && o.suelo.n) || [0, 1, 0.36], sube0 = (o.suelo && o.suelo.sube) ?? 0.1;
  const giro = e => { if (e.q) Q.set(e.q[0], e.q[1], e.q[2], e.q[3]); else if (e.rot) Q.setFromEuler(EU.set(e.rot[0], e.rot[1], e.rot[2])); else Q.set(0, 0, 0, 1); return Q; };
  let nTri = 0;
  // cam (opcional pero recomendable): con ella, las letras de menos de 130 px de alto van con la malla ligera
  function pon(lista, cam) {
    const cu = {}; for (const e of lista) if (H.glifos[e.ch]) cu[e.ch] = (cu[e.ch] || 0) + 1; for (const c in cu) if (!MA[c] || cu[c] > MA[c].cupo) malla(c, Math.max(CAP0, Math.ceil(cu[c] * 1.5)));
    for (const ch in MA) for (const k of ['n', 'l', 's']) MA[ch][k].count = 0; let ns = 0, ant = null; nTri = 0; const foc = cam ? 960 / Math.tan(cam.fov * Math.PI / 360) : 0;
    for (const e of lista) {
      const g = H.glifos[e.ch], al = e.alza ?? 1, H0 = e.alto || 1, sx = e.sx || 1; if (!g || al <= 0) { ant = null; continue; } const M = MA[e.ch], lej = e.lejos ?? (cam ? H0 * foc / Math.max(1, Math.hypot(e.p[0] - cam.position.x, e.p[1] - cam.position.y, e.p[2] - cam.position.z)) < 130 : false), m = lej ? M.l : M.n, i = m.count++, f = curvaAlza(al), n = e.suelo || suelo0;
      giro(e); P.fromArray(e.p); N.fromArray(n).normalize();
      if (f !== 0 || al < 1) { // bisagra en la base: tumbada sobre la ladera (cara al cielo), enterrada al empezar
        a.set(0, 1, 0).applyQuaternion(Q); w.set(0, 0, 1).applyQuaternion(Q); const tum = Math.acos(cl(-(a.dot(N) * 0) + w.dot(N), -1, 1)); const q = cl(1 - al / 0.32), hu = q * q; Q2.setFromAxisAngle(EX, -f * tum - 0.46 * q); Q.multiply(Q2); P.addScaledVector(N, -hu * (T * 1.4 + 0.12) * H0 + f * (1 - hu) * T * 0.4 * H0); }   // al final sigue girando y se mete en la ceniza como una trampilla: primero lo alto y luego la base (si solo bajara, al ser plana, desaparecería de golpe)
      K.set(H0 * sx, H0, H0); m4.compose(P, Q, K); m4.toArray(m.instanceMatrix.array, i * 16);
      const c = tintaDe(e.tinta, tin), A = m.geometry.attributes, s = e.sucio ?? 0.18, sem = e.semilla ?? ((Math.round(e.p[0] * 13) * 0.137 + Math.round(e.p[2] * 11) * 0.219) % 1); A.aCol.array.set([c[0], c[1], c[2], cl(e.luz || 0)], i * 4);
      // la vecina de la izquierda: hasta qué altura le tapa el sol al canto (en alturas de letra)
      const med = (g.b[2] - g.b[0]) / 2 * H0 * sx; let tapa = -1; if (ant && ant.f === 0 && f === 0) { X.set(1, 0, 0).applyQuaternion(Q); a.copy(P).sub(ant.P); const dx = a.dot(X), l = Math.sqrt(Math.max(0, a.lengthSq() - dx * dx)), hu = dx - med - ant.med; if (l < 0.12 * H0 && hu > -0.3 * H0 && hu < H0) tapa = ant.h / H0 - Math.max(0, hu) / H0 * 1.14; }
      A.aE.array.set([s, H0, tapa, sem], i * 4); nTri += ((lej ? g.lejos.i : g.i) + g.sombra.i * 2) / 3; ant = { P: P.clone(), med, h: g.b[3] * H0, f };
      // sombra sobre el plano del suelo que pasa por el pie, subido «sube» metros
      const so = e.sombra ?? 1; if (so > 0 && o.sombras !== false) {
        const pi = e.pie || e.p, base = N.x * pi[0] + N.y * pi[1] + N.z * pi[2] + (e.sube ?? sube0); let alt = -1e9, bajo = 1e9; for (let q = 0; q < 4; q++) { a.set(0, q & 1 ? g.b[3] : 0, q & 2 ? T / 2 : -T / 2).applyMatrix4(m4); const d = a.dot(N) - base; alt = Math.max(alt, d); bajo = Math.min(bajo, d); }
        if (alt > 0) { const s = M.s, j = s.count++, vuelo = 1 - 0.45 * sm(0.5 * H0, 8 * H0, bajo); m4.toArray(s.instanceMatrix.array, j * 16); s.geometry.attributes.aSu.array.set([N.x, N.y, N.z, base], j * 4); s.geometry.attributes.aK.array[j] = so * vuelo;
          if (ns < NS && bajo < 0.35 * H0 && f < 0.6) { // cerco al pie (oclusión del cielo)
            u.set(1, 0, 0).applyQuaternion(Q); u.addScaledVector(N, -u.dot(N)).normalize(); v.crossVectors(N, u); const hx = med / H0 + 0.2, hz = T / 2 + 0.24, tr = m4.elements; a.set(tr[12], tr[13], tr[14]); a.addScaledVector(N, base - a.dot(N)).toArray(aS.sO.array, ns * 3); aS.sU.array.set([u.x * hx * H0, u.y * hx * H0, u.z * hx * H0, hx], ns * 4); aS.sV.array.set([v.x * hz * H0, v.y * hz * H0, v.z * hz * H0, hz], ns * 4); aS.sK.array[ns++] = 0.5 * so * (1 - sm(0, 0.35 * H0, bajo)) * (1 - f / 0.6); } } }
    }
    const sube = m => { for (const k in m.geometry.attributes) { const q = m.geometry.attributes[k]; if (q.isInstancedBufferAttribute) q.needsUpdate = true; } if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true; };
    for (const ch in MA) { const M = MA[ch]; for (const k of ['n', 'l', 's']) { const m = M[k]; m.visible = m.count > 0; if (m.count) sube(m); } M.s2.count = M.s.count; M.s2.visible = M.s.visible; }
    gS.instanceCount = ns; S1.visible = S2.visible = ns > 0; if (ns) sube(S1);
  }

  // ------------------------------------------------------------------ la letra que se rompe: 34 trozos de chapa (Voronoi) con su filo y su tira de canto, y 9 de la espalda. k < 0,3 tiembla y se agrieta; después se sueltan (antes los de la izquierda y arriba) y se los lleva el viento
  const RO = {}, UR = { ...U, uK: { value: 0 }, uSeg: { value: 0 }, uVi: { value: new THREE.Vector3() }, uAlto: { value: 1 }, uM: { value: new THREE.Matrix4() }, uCol4: { value: new THREE.Vector4() }, uSuc: { value: 0 }, uCe: { value: new THREE.Vector2() }, uSu: { value: new THREE.Vector4(0, 1, 0, 0) } };
  const VSR = `attribute vec4 aDat; attribute vec3 cen, azar; uniform float uK, uSeg, uAlto, uSuc; uniform vec3 uVi; uniform mat4 uM; uniform vec4 uCol4; varying vec3 vN, vW, vP, vA; flat varying vec4 vCol, vE; varying float vRo;
      mat3 rot(vec3 a, float t) { float c = cos(t), s = sin(t), i = 1.0 - c; return mat3(a.x * a.x * i + c, a.x * a.y * i + a.z * s, a.x * a.z * i - a.y * s, a.x * a.y * i - a.z * s, a.y * a.y * i + c, a.y * a.z * i + a.x * s, a.x * a.z * i + a.y * s, a.y * a.z * i - a.x * s, a.z * a.z * i + c); }
      void main() { vec3 c0 = cen; float ten = smoothstep(0.0, 0.3, uK), sue = 0.5 * clamp((c0.x + 0.5) * 0.55 + (1.0 - c0.y) * 0.45 + (azar.x - 0.5) * 0.45, 0.0, 1.0) * uSeg * 0.62, s = max(0.0, smoothstep(0.3, 0.301, uK) * ((uK - 0.3) / 0.7 * uSeg) - sue);
        vec3 l = position - c0; l.xy *= 1.0 - 0.055 * ten - 0.03 * smoothstep(0.0, 0.1, s); l *= 1.0 - smoothstep(0.90, 1.0, uK);
        vec3 eje = normalize(azar - 0.5 + vec3(0.001)); float gi = s * (3.5 + 7.0 * azar.y) * (1.0 - exp(-s * 5.0)) + 0.05 * ten * sin(uK * 260.0 + azar.x * 40.0) * (0.35 + azar.z); mat3 Rt = rot(eje, gi); l = Rt * l; vec3 n = Rt * normal;
        vec3 c = c0 + vec3((c0.x) * 0.05, (c0.y - 0.5) * 0.045, 0.05 * (azar.z - 0.5)) * ten + ten * 0.012 * vec3(sin(uK * 310.0 + azar.y * 30.0), sin(uK * 270.0 + azar.x * 50.0), sin(uK * 230.0 + azar.z * 20.0));
        vec4 w = uM * vec4(c + l, 1.0); float a2 = s - (1.0 - exp(-2.6 * s)) / 2.6; vec3 vi = uVi * (0.7 + 0.6 * azar.z); vec3 em = mat3(uM) * vec3(c0.x * 1.1, (c0.y - 0.35) * 1.4, 1.6 * (azar.y - 0.25)) * (1.0 - exp(-2.2 * s)) / 2.2;
        w.xyz += vi * a2 + em + vec3(0.0, -1.6 * s * s * (0.3 + azar.x), 0.0) + 0.05 * uAlto * s * vec3(sin(s * 7.0 + azar.x * 20.0), cos(s * 6.0 + azar.y * 20.0), sin(s * 5.0 + azar.z * 20.0));
        vN = mat3(uM) * n / uAlto; vW = w.xyz; vP = position; vA = aDat.xyz; vRo = aDat.w; vCol = uCol4; vE = vec4(uSuc, uAlto, -1.0, 0.37); 
        #ifdef SOMBRA
        float dd = dot(w.xyz, uSu.xyz) - uSu.w; w.xyz -= dd > 0.0 ? uSol * dd / dot(uSol, uSu.xyz) : uSu.xyz * dd; vec4 v = viewMatrix * w; ${ACERCA}
        #else
        gl_Position = projectionMatrix * viewMatrix * w;
        #endif
      }`;
  const mR1 = new THREE.ShaderMaterial({ ...sB, ...MINI, uniforms: UR, defines: { SOMBRA: 1 }, vertexShader: 'uniform vec3 uSol; uniform vec4 uSu; ' + VSR, fragmentShader: 'uniform float uSombra; void main() { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0 - uSombra); }' }), mR2 = new THREE.ShaderMaterial({ ...sB, ...MULT, uniforms: UR, defines: { SOMBRA: 1 }, vertexShader: 'uniform vec3 uSol; uniform vec4 uSu; ' + VSR, fragmentShader: FS2 });
  const matR = new THREE.ShaderMaterial({ uniforms: UR, side: THREE.DoubleSide, vertexShader: VSR,
    fragmentShader: FS_LUZ + `uniform sampler2D tS; uniform vec4 uAt; uniform vec2 uCe; varying float vRo; float sdf(vec2 p) { return (texture2D(tS, uCe + (p + vec2(${AT.x0}, ${AT.y0})) * uAt.xy).r - 0.5) * ${(AT.rango * 2).toFixed(3)}; }
      void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float cara = smoothstep(0.8, 0.95, vA.x); if (cara > 0.5) { float d = sdf(vP.xy); cara *= mix(0.25, 1.0, smoothstep(0.0, ${H.B}, d)); }
        vec3 c = chapa(n, cara, 1.0, vA.y, vA.z); vec3 r = vec3(0.34, 0.31, 0.29) * vA.z * (mix(uRebote, uCielo, n.y * 0.5 + 0.5) + uCSol * max(dot(n, uSol), 0.0)); gl_FragColor = vec4(mix(c, r, step(0.5, vRo)), 1.0); ${FIN} }` });
  function rota(e) {
    for (const c in RO) RO[c].forEach(m => { m.visible = false; }); if (!e || !H.trozos[e.ch] || !(e.k < 1)) return;
    if (!RO[e.ch]) { const d = H.trozos[e.ch], g = geometria(d), f = new Float32Array(buf.slice(D + d.cen, D + d.cen + d.n * 20)), ce = new Float32Array(d.n * 3), az = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) { ce[i * 3] = f[i * 5]; ce[i * 3 + 1] = f[i * 5 + 1]; for (let j = 0; j < 3; j++) az[i * 3 + j] = f[i * 5 + 2 + j]; }
      g.setAttribute('cen', new THREE.BufferAttribute(ce, 3)); g.setAttribute('azar', new THREE.BufferAttribute(az, 3)); RO[e.ch] = [[matR, 2], [mR1, 1], [mR2, 1.01]].map(([mt, r]) => { const m = new THREE.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = r; G.add(m); return m; }); }
    RO[e.ch].forEach((m, i) => { m.visible = !i || (o.sombras !== false && e.sombra !== 0); }); const h0 = e.alto || 1, c = tintaDe(e.tinta, tin), g = H.glifos[e.ch]; UR.uK.value = cl(e.k); UR.uSeg.value = e.dur ?? 1.2; UR.uVi.value.fromArray(e.viento || [15, 2.5, -4]); UR.uAlto.value = h0; UR.uCol4.value.set(c[0], c[1], c[2], e.luz || 0); UR.uSuc.value = e.sucio ?? 0.18; UR.uCe.value.set((g.c % AT.col) / AT.col, Math.floor(g.c / AT.col) / AT.fil);
    N.fromArray(e.suelo || suelo0).normalize(); const pi = e.pie || e.p; UR.uSu.value.set(N.x, N.y, N.z, N.x * pi[0] + N.y * pi[1] + N.z * pi[2] + (e.sube ?? sube0));
    UR.uM.value.compose(P.fromArray(e.p), giro(e), K.setScalar(h0));
  }
  return { G, ancho, pon, rota, golpeK, U, TINTAS, tri: () => nTri, rompibles: Object.keys(H.trozos) };
}
