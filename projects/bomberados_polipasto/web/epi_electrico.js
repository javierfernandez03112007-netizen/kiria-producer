// EL EPI ELÉCTRICO de los bomberos del kit: guantes AISLANTES largos de goma (naranjas), pantalla facial transparente y MANOS QUE AGARRAN de verdad. Genérico: vale para cualquier P (R.bombero + vestir).
//   const GO = guantesGoma(THREE, P, { color })            cambia el guante de cuero del kit por goma y le pone la caña larga por encima de la manga (≈ 16 cm más allá de la muñeca)
//   const PF = pantallaFacial(THREE, P, { angulo })        va en el casco (grupo «casco2»); PF.baja(k): 1 bajada · 0 subida
//   const A = agarre(THREE, P, 'R', { medio, d, n, l })    cierra los dedos UNA vez alrededor de una caja (en reposo) y apunta los ángulos. No depende de t
//   A.lleva(p, q, codo, { suelta })                        capa de brazo para C.pon: pone la mano para que la PIEZA quede en p, q (mundo): IK + muñeca + dedos, y reparte el giro entre muñeca y antebrazo
//   A.pieza(obj)                                           pone obj donde lo lleva la mano (después de C.pon)
// Marco de la pieza: +X hacia donde mira la palma (de los dedos al pulgar), +Y hacia el pulgar (arriba, con la mano «de canto»), +Z hacia la muñeca.
import { cl, mx, sm } from './base.js';
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ la mano en reposo: ejes de verdad (d: dedos, n: hacia donde mira la palma, l: hacia el pulgar)
export function manoReposo(THREE, P, s) {
  const r = P.rest, V = (x, y, z) => new THREE.Vector3(x, y, z), h = r[`wrist.${s}`].h, k2 = r[`finger2-1.${s}`].h, k5 = r[`finger5-1.${s}`].h, k3 = r[`finger3-1.${s}`].h.clone().lerp(r[`finger4-1.${s}`].h, 0.5);
  const d = k3.clone().sub(h).normalize(), l = k2.clone().sub(k5); l.addScaledVector(d, -l.dot(d)).normalize(); const n = V(0, 0, 0).crossVectors(d, l).normalize();
  const yema = r[`finger3-3.${s}`].t.clone().sub(k3), th = r[`finger1-3.${s}`].t.clone().sub(k2); if (yema.dot(n) + th.dot(n) < 0) n.negate();          // la palma: el lado hacia el que ya se doblan los dedos y el pulgar
  const fa = r[`wrist.${s}`].h.clone().sub(r[`lowerarm02.${s}`].h).normalize(); return { h, d, l, n, fa, k: P.info.H / 1.79 };
}

// ------------------------------------------------------------------ guantes
function goma(THREE, color, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.60, clearcoat: 0.08, clearcoatRoughness: 0.50, envMapIntensity: 0.80, ...o });
  return m;
}
// el ruido, en una textura 3D que se repite (un solo acceso por muestra)
let _n3 = null; const N3 = THREE => { if (_n3) return _n3; const n = 32, d = new Uint8Array(n * n * n); let s = 7654321; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = (s >>> 16) & 255; } _n3 = new THREE.Data3DTexture(d, n, n, n); _n3.format = THREE.RedFormat; _n3.type = THREE.UnsignedByteType; _n3.minFilter = _n3.magFilter = THREE.LinearFilter; _n3.wrapS = _n3.wrapT = _n3.wrapR = THREE.RepeatWrapping; _n3.unpackAlignment = 1; _n3.needsUpdate = true; return _n3; };
const RUI = `uniform highp sampler3D uN3; float nG(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uN3, (i + f + 0.5) / 32.0).r; }
  // goma USADA: manchas anchas, polvo en lo hondo y mugre gris (mu: dónde se ensucia de verdad) con los roces por encima
  vec3 usada(vec3 c, vec3 p, float mu, float ta) { float a = nG(p * 34.0 + 5.0), b = nG(p * 95.0 + 2.0), f = nG(p * 330.0); c *= 0.84 + 0.22 * a; float g = clamp(1.3 * mu * (0.50 + 1.1 * b) * (0.75 + 0.5 * f) + 0.26 * smoothstep(0.58, 0.86, a * 0.6 + b * 0.4), 0.0, 1.0); c = mix(c, vec3(0.050, 0.036, 0.028), 0.86 * g); return mix(c, vec3(0.50, 0.44, 0.38), ta * (0.35 + 0.65 * smoothstep(0.30, 0.75, 0.6 * b + 0.4 * f))); }`;
const BULTO = `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hG0) * r1 + dFdy(hG0) * r2)); }`;
export function guantesGoma(THREE, P, { color = 0xb5400c, grueso = 0.0024, etiqueta = true } = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), k = P.info.H / 1.79, L = manoReposo(THREE, P, 'L'), R = manoReposo(THREE, P, 'R'), v = q => `vec3(${q.x.toFixed(5)}, ${q.y.toFixed(5)}, ${q.z.toFixed(5)})`;
  const viejo = P.prendas.guantes, kG = P.mesh.material.indexOf(viejo), m = goma(THREE, color);
  // la mano: un poco más gorda (la goma tiene ≈ 1,5 mm), lisa, con las arrugas anchas de la goma en los nudillos; lo que sobra por encima de la muñeca se recorta (ahí va la caña)
  m.onBeforeCompile = s => { s.uniforms.uN3 = { value: N3(THREE) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mugre; varying vec3 vGp; varying float vGc, vMu;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvMu = mugre; { bool iz = position.x > 0.0; vGc = dot(position - (iz ? ${v(L.h)} : ${v(R.h)}), iz ? ${v(L.fa)} : ${v(R.fa)}); vGp = position; transformed += normal * ${grueso.toFixed(4)}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGp; varying float vGc, vMu; ${RUI}`).replace('#include <color_fragment>', `#include <color_fragment>\nif (vGc < 0.0125) discard;\nfloat hG0 = 0.0011 * nG(vGp * 62.0) + 0.00035 * nG(vGp * 190.0); diffuseColor.rgb = usada(diffuseColor.rgb, vGp, vMu, 0.0);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BULTO); };
  m.customProgramCacheKey = () => 'goma_mano2' + P.info.H; P.mesh.material[kG] = m; P.prendas.guantes = m;
  // la caña: anillos alrededor del antebrazo, en reposo, con el esqueleto del cuerpo; de la muñeca (forma de la mano medida en la malla) a la boca, abierta y con su reborde
  const g0 = P.mesh.geometry, X = g0.attributes.position, idx = g0.index, J = new Set(); for (const a of g0.groups) if (a.materialIndex === kG) for (let i = a.start; i < a.start + a.count; i++) J.add(idx.getX(i));
  // dónde se ensucia: yemas, nudillos (por el dorso), canto y palma
  { const mu = new Float32Array(X.count), cerca = (q, a, r) => Math.exp(-q.distanceToSquared(a) / (r * r)); for (const i of J) { const q = V(X.getX(i), X.getY(i), X.getZ(i)), s = q.x > 0 ? 'L' : 'R', M = s === 'L' ? L : R, dor = q.clone().sub(M.h).dot(M.n) < 0.004 ? 1 : 0; let w = dor ? 0.05 : 0.38;
      for (let f = 1; f <= 5; f++) { w = Math.max(w, 0.95 * cerca(q, P.rest[`finger${f}-3.${s}`].t, 0.017 * k), (dor ? 0.75 : 0.45) * cerca(q, P.rest[`finger${f}-2.${s}`].h, 0.013 * k)); if (f > 1) w = Math.max(w, (dor ? 0.85 : 0.4) * cerca(q, P.rest[`finger${f}-1.${s}`].h, 0.019 * k)); } const c5 = P.rest[`finger5-1.${s}`].h, r = q.clone().sub(M.h), u = cl(r.dot(M.d) / c5.clone().sub(M.h).dot(M.d)); w = Math.max(w, 0.7 * cerca(q, M.h.clone().lerp(c5, u).addScaledVector(M.l, -0.014 * k), 0.016 * k) * sm(0.1, 0.4, u)); mu[i] = w; } g0.setAttribute('mugre', new THREE.BufferAttribute(mu, 1)); }
  const p = [], uv = [], si = [], sw = [], ix = [], hu = n => P.C.huesos.findIndex(b => b.n === n), NU = 44, LAR = 0.158 * k, medidas = {};
  for (const [s, M] of [['L', L], ['R', R]]) {
    const { h, fa } = M, ex = M.l.clone().addScaledVector(fa, -M.l.dot(fa)).normalize(), en = V(0, 0, 0).crossVectors(fa, ex).normalize().multiplyScalar(s === 'L' ? 1 : -1); if (en.dot(M.n) > 0) en.negate();                      // en: hacia el dorso
    // cuánto ocupa la mano en la muñeca
    const mide = c0 => { let a0 = 9, a1 = -9, b0 = 9, b1 = -9; for (const i of J) { const q = V(X.getX(i), X.getY(i), X.getZ(i)); if (q.x * (s === 'L' ? 1 : -1) < 0) continue; q.sub(h); if (Math.abs(q.dot(fa) - c0) > 0.006) continue; const a = q.dot(ex), b = q.dot(en); if (Math.hypot(a, b) > 0.075) continue; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } return [(a0 + a1) / 2, (a1 - a0) / 2, (b0 + b1) / 2, (b1 - b0) / 2]; };
    const Q0 = mide(0.022 * k), G = 0.0036; medidas[s] = Q0;
    const cerca = []; for (const i of J) { const q = V(X.getX(i), X.getY(i), X.getZ(i)); if (q.x * (s === 'L' ? 1 : -1) < 0) continue; q.sub(h); const c = q.dot(fa); if (c < -0.06 * k || c > 0.052 * k) continue; const a = q.dot(ex) - Q0[0], b = q.dot(en) - Q0[2]; cerca.push({ i, c, a, b, an: Math.atan2(b, a), r: Math.hypot(a, b) }); }
    const difA = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), PSI = g0.attributes.skinIndex, PSW = g0.attributes.skinWeight;
    // en la dirección (c, an): el radio de la mano (lo más saliente de los vecinos) y sus pesos de huesos (media de los vecinos)
    const medido = (c, an) => { let r = 0, W = {}, tot = 0; for (const q of cerca) { const dc = (q.c + c) / (0.007 * k), da = difA(q.an, an) / 0.20, e = dc * dc + da * da; if (e > 6) continue; const w = Math.exp(-e); r += w * q.r; tot += w; for (let j = 0; j < 4; j++) { const b = PSI.getComponent(q.i, j), v = PSW.getComponent(q.i, j); if (v > 0) W[b] = (W[b] || 0) + v * w; } } return tot > 1e-3 ? { r: r / tot, W: Object.entries(W).map(([b, v]) => [+b, v / tot]) } : null; };
    // [distancia desde la muñeca hacia el codo, medio ancho, medio grueso]
    const FI = [[-0.034, Q0[1] + G - 0.0030, Q0[3] + G - 0.0030], [-0.018, Q0[1] + G, Q0[3] + G], [-0.004, 0.0400, 0.0365], [0.012, 0.0435, 0.0415], [0.035, 0.0510, 0.0495], [0.065, 0.0590, 0.0580], [0.10, 0.0660, 0.0655], [0.135, 0.0715, 0.0710], [0.158, 0.0745, 0.0740]].map(f => [f[0] * k, f[1] * (f[0] < -0.01 ? 1 : k), f[2] * (f[0] < -0.01 ? 1 : k)]);
    const en2 = c => { let i = 0; while (i < FI.length - 2 && c > FI[i + 1][0]) i++; const u = cl((c - FI[i][0]) / (FI[i + 1][0] - FI[i][0])), e = u * u * (3 - 2 * u) * 0.35 + u * 0.65; return [mx(FI[i][1], FI[i + 1][1], e), mx(FI[i][2], FI[i + 1][2], e)]; };
    const fila = (c, sale = 0, vv = 0) => { const [a, b] = en2(Math.min(c, FI[8][0])), t = 1 - sm(-0.034 * k, 0.03 * k, c), b0 = p.length / 3, wW = 1 - sm(-0.004 * k, 0.050 * k, c), arr = 0.0016 * sm(0.0, 0.03, c) * (1 - sm(0.08, 0.13, c)) * Math.sin(c * 300) + 0.0010 * Math.sin(c * 130 + 1);
      for (let i = 0; i <= NU; i++) { const an = i / NU * TAU, ca = Math.cos(an), sa = Math.sin(an), on0 = 0, mm = c < 0.030 * k ? medido(Math.min(c, -0.014 * k), Math.atan2(sa, ca)) : null, kk = mm ? 1 - sm(-0.012 * k, 0.030 * k, c) : 0, on = arr * (0.6 + 0.4 * Math.sin(an * 2 + c * 60)) + 0.0022 * sm(0.09, 0.15, c) * Math.sin(an * 3 + 1.3 * (s === 'L' ? 1 : 2)), q = h.clone().addScaledVector(fa, -c).addScaledVector(ex, Q0[0] * t + (a + sale + on) * ca).addScaledVector(en, Q0[2] * t + (b + sale + on) * sa); void on0; if (kk > 0) { const rr = mm.r + (c < -0.014 * k ? mx(0.0010, 0.0034, cl((c / k + 0.034) / 0.020)) : mx(0.0034, G + 0.0012, sm(-0.014 * k, 0.022 * k, c))), q2 = h.clone().addScaledVector(fa, -c).addScaledVector(ex, Q0[0] + rr * ca).addScaledVector(en, Q0[2] + rr * sa); q.lerp(q2, kk); }
        p.push(q.x, q.y, q.z); uv.push(s === 'L' ? 0.5 - i / NU : i / NU, vv); { const w = {}; w[hu(`wrist.${s}`)] = wW * (1 - kk); w[hu(`lowerarm02.${s}`)] = (1 - wW) * (1 - kk); if (kk > 0) for (const [b, v] of mm.W) w[b] = (w[b] || 0) + v * kk; const e = Object.entries(w).sort((x, y) => y[1] - x[1]).slice(0, 4); while (e.length < 4) e.push([0, 0]); const T = e.reduce((x, y) => x + y[1], 0); for (const [b, v] of e) { si.push(+b); sw.push(v / T); } } } return b0; };
    const cose = (a, b) => { for (let i = 0; i < NU; i++) { const q = [a + i, a + i + 1, b + i, b + i + 1]; if (s === 'L') ix.push(q[0], q[1], q[2], q[1], q[3], q[2]); else ix.push(q[0], q[2], q[1], q[1], q[2], q[3]); } };
    let ant = null; const NC = 40; for (let j = 0; j <= NC; j++) { const c = mx(FI[0][0], LAR, j / NC), f = fila(c, 0, c / LAR); if (ant !== null) cose(ant, f); ant = f; }
    for (const [dc, sa, vv] of [[0.0010, 0.0022, 1.01], [0.0036, 0.0030, 1.02], [0.0060, 0.0014, 1.03], [0.0062, -0.0016, 1.04], [0.0030, -0.0030, 1.05], [-0.012, -0.0032, 1.06], [-0.035, -0.0034, 1.07]]) { const f = fila(LAR + dc, sa, vv); cose(ant, f); ant = f; }                          // el reborde enrollado y un poco del interior
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.computeVertexNormals();
  { const N = g.attributes.normal, F = NU + 1; for (let r = 0; r < N.count / F; r++) { const a = r * F, b = a + NU, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), q = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / q, y / q, z / q); N.setXYZ(b, x / q, y / q, z / q); } }
  // hacia fuera: si las normales miran al eje, se le da la vuelta al orden
  { const q = V(p[0], p[1], p[2]).sub(L.h), n = V(g.attributes.normal.getX(0), g.attributes.normal.getY(0), g.attributes.normal.getZ(0)); void q; const f = (NU + 1) * 12 * 3, c = V(p[f], p[f + 1], p[f + 2]); const o = L.h.clone().addScaledVector(L.fa, c.clone().sub(L.h).dot(L.fa)); n.set(g.attributes.normal.array[f], g.attributes.normal.array[f + 1], g.attributes.normal.array[f + 2]); if (c.sub(o).dot(n) < 0) { for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } g.setIndex(ix); const N = g.attributes.normal; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; } }
  let tx = null; if (etiqueta) { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512);
    // el sello del guante aislante (doble triángulo y clase; UNE-EN 60903), en el dorso de la caña
    x.translate(256, 300); x.scale(1, -1); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 7; const tri = (a, e) => { x.beginPath(); x.moveTo(a, -e); x.lineTo(a + e * 1.05, e * 0.8); x.lineTo(a - e * 1.05, e * 0.8); x.closePath(); x.stroke(); }; tri(-62, 34); tri(-62, 17); x.font = '700 38px Inter, sans-serif'; x.fillText('CLASE 0', -14, -2); x.font = '600 25px Inter, sans-serif'; x.fillText('1000 V', -14, 30); x.setTransform(1, 0, 0, 1, 0, 0);
    tx = new THREE.CanvasTexture(c); tx.anisotropy = 8; tx.wrapS = THREE.RepeatWrapping; }
  const mc = goma(THREE, color, { side: THREE.DoubleSide }); mc.onBeforeCompile = s => { s.uniforms.uN3 = { value: N3(THREE) }; if (tx) s.uniforms.uTx = { value: tx };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp; varying vec2 vCu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vCu = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGp; varying vec2 vCu; ${tx ? 'uniform sampler2D uTx;' : ''} ${RUI}`).replace('#include <color_fragment>', `#include <color_fragment>\nfloat hG0 = 0.0011 * nG(vGp * 48.0) + 0.00035 * nG(vGp * 190.0); { diffuseColor.rgb = usada(diffuseColor.rgb, vGp, 0.10 + 0.30 * smoothstep(0.25, 0.0, vCu.y) * 0.5, 0.06 * smoothstep(0.60, 0.95, vCu.y) + 0.17 * smoothstep(0.90, 1.02, vCu.y)); diffuseColor.rgb *= vCu.y > 1.04 ? 0.35 : 1.0; ${tx ? 'if (gl_FrontFacing && vCu.y < 1.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.03, 0.03), 0.86 * texture2D(uTx, vCu).r);' : ''} }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BULTO); }; mc.customProgramCacheKey = () => 'goma_cana2' + (tx ? 1 : 0);
  const q = new THREE.SkinnedMesh(g, mc); q.name = 'cana'; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; P.G.add(q); q.position.copy(P.mesh.position); q.quaternion.copy(P.mesh.quaternion); q.scale.copy(P.mesh.scale); q.updateMatrixWorld(true); q.bind(P.mesh.skeleton, P.mesh.bindMatrix);
  // la manga, sus bandas y el puño se cortan dentro de la caña (si no, las bandas, que van adelantadas en profundidad, se ven a través de la goma)
  const HE = new Map(); (P.traje || []).forEach((o, io) => { const m0 = o.material; if (!HE.has(m0)) { const c = m0.clone(), f0 = m0.onBeforeCompile, k0 = m0.customProgramCacheKey(); c.onBeforeCompile = (s, r) => { f0.call(m0, s, r);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMg;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ bool iz = position.x > 0.0; vec3 a = iz ? ${v(L.fa)} : ${v(R.fa)}, q = position - (iz ? ${v(L.h)} : ${v(R.h)}); float c = dot(q, a); vMg = vec3(c, length(q - a * c), 0.0); }`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMg;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vMg.x > ${((io ? -0.172 : -0.128) * k).toFixed(4)} && vMg.x < 0.08 && vMg.y < 0.085) discard;`); }; c.customProgramCacheKey = () => k0 + '|sinpuno' + (io ? 1 : 0) + P.info.H; HE.set(m0, c); } o.material = HE.get(m0); });
  return { mano: m, cana: mc, mesh: q, medidas };
}

// ------------------------------------------------------------------ pantalla facial: policarbonato curvo sujeto a los botones del casco. Se ve la cara: solo un velo muy leve, el reflejo del cielo (sin tapar) y el canto
export function pantallaFacial(THREE, P, { alto = 0.190, velo = 0.045, reflejo = 0.50 } = {}) {
  let K = null; P.G.traverse(o => { if (o.name === 'casco2') K = o; }); const V = (x, y, z) => new THREE.Vector3(x, y, z), hh = P.rest.head.h, C0 = V(0, P.info.top - 0.092 - hh.y, P.info.cz - 0.014 - hh.z), eje = C0.clone().add(V(0, -0.012, 0.012));
  const G = new THREE.Group(); G.name = 'pantalla'; G.position.copy(eje); K.add(G); const FM = 1.42, Y0 = 0.036;
  // f: ángulo (0 delante) · v: 0 arriba … 1 abajo; abajo se redondea hacia los lados y se abre un poco
  const pun = (f, v, o = 0) => { const a = Math.abs(f) / FM, la = alto * (1 - 0.50 * Math.pow(a, 2.6)), y = Y0 - 0.012 * a - la * v, r = 0.0135 + o, x = (0.133 + r) * Math.sin(f), z = (0.160 + r + 0.012 * Math.sin(Math.min(1, v) * 2.2)) * Math.cos(f); return V(x, y + 0.012, z - 0.012); };
  const NU = 48, NV = 16, malla = (o, gira) => { const p = [], ix = [], uv = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const q = pun((i / NU * 2 - 1) * FM, j / NV, o); p.push(q.x, q.y, q.z); uv.push(i / NU, j / NV); } for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; gira ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  // el cristal NO se alumbra: es un velo mínimo y lo que refleja. Se compone ya en el espacio de la pantalla (después de tonos y sRGB), que es donde se suma: ahí un valor lineal pequeño se veía blanco y tapaba la cara.
  // El reflejo sale del cielo de verdad (indirectSpecular) y del sol (directSpecular): se mueve con la cabeza y con el dron. Fuerte solo donde un plástico curvo refleja: el canto, los lados de perfil y la franja de arriba
  const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.10, metalness: 0, side: THREE.FrontSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPu = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPu;').replace('#include <opaque_fragment>', '#include <opaque_fragment>').replace('#include <premultiplied_alpha_fragment>', `
      { float cf = abs(dot(normalize(vViewPosition), normal)), fr = pow(1.0 - cf, 2.6), lx = min(vPu.x, 1.0 - vPu.x), can = max(smoothstep(0.978, 0.992, vPu.y), 1.0 - smoothstep(0.004, 0.012, lx));
        vec3 ci = pow(clamp(reflectedLight.indirectSpecular * 9.0, 0.0, 1.0), vec3(0.4545)), so = pow(clamp(reflectedLight.directSpecular * 0.8, 0.0, 1.0), vec3(0.4545));
        float fra = smoothstep(0.30, 0.02, vPu.y) * (0.35 + 0.65 * smoothstep(0.30, 0.62, vPu.x + 0.10 * vPu.y)), k = ${reflejo.toFixed(3)} * (0.10 + 0.30 * fra + 1.10 * fr);
        float al = ${velo.toFixed(3)} + 0.16 * fr + 0.34 * can; vec3 c = vec3(0.60, 0.68, 0.70) * ${velo.toFixed(3)} + ci * k + so * vec3(0.55, 0.52, 0.46) + can * vec3(0.30, 0.32, 0.31) * (0.45 + 0.55 * ci.g); gl_FragColor = vec4(c, al); }`); };
  m.customProgramCacheKey = () => 'pantalla3' + velo + reflejo; const q = new THREE.Mesh(malla(0, false), m); q.renderOrder = 6; q.name = 'pantalla_cristal'; q.castShadow = false; G.add(q);
  // el marco de arriba (negro) y los botones
  const neg = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.55 }), C = new THREE.CatmullRomCurve3(Array.from({ length: 31 }, (_, i) => pun((i / 30 * 2 - 1) * FM, 0.0))), t = new THREE.Mesh(new THREE.TubeGeometry(C, 80, 0.0042, 8), neg); t.castShadow = true; G.add(t);
  for (const s of [1, -1]) { const a = pun(s * FM, 0.05), b = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.010, 24), neg); b.rotation.z = Math.PI / 2; b.position.set(s * 0.150, 0, 0); G.add(b); const l = V(s * 0.147, 0, 0), dir = a.clone().sub(l), br = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.026, dir.length() + 0.012), neg); br.position.copy(l).addScaledVector(dir, 0.5); br.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()); G.add(br); }
  return { G, mat: m, baja: k => { G.rotation.x = -1.45 * (1 - k); } };
}

// ------------------------------------------------------------------ agarrar
export const DEDOS = s => [1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}.${s}`));
export function agarre(THREE, P, s, { medio = [0.023, 0.034, 0.026], d = 0.150, n = 0.042, l = 0.0, gordo = 0.0108, tope = [1.15, 0.95, 0.6], pulgar = 0.6 } = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q4 = THREE.Quaternion, M = manoReposo(THREE, P, s), k = M.k, r = P.rest;
  // marco de la pieza en reposo
  const X = M.n.clone(), Y = M.l.clone(), Z = M.d.clone().negate(); const mano = V(0, 0, 0).crossVectors(X, Y).dot(Z) > 0 ? 1 : -1; if (mano < 0) X.negate();                                                                   // siempre a derechas (la pieza es simétrica)
  const Qr = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), Qi = Qr.clone().invert(), c = V(0, 0, 0).addScaledVector(M.d, d * k).addScaledVector(M.n, n * k).addScaledVector(M.l, l * k), cen = M.h.clone().add(c);
  const sdf = p => { const q = p.clone().sub(cen).applyQuaternion(Qi), a = Math.abs(q.x) - medio[0], b = Math.abs(q.y) - medio[1], e = Math.abs(q.z) - medio[2]; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) + Math.min(Math.max(a, b, e), 0); };
  const ang = {}, HU = DEDOS(s); for (const h of HU) ang[h] = new Q4();
  // cadena de un dedo con los ángulos de ahora: puntos de cada articulación y la yema
  const cadena = f => { const o = [], q = new Q4(); let p = r[`finger${f}-1.${s}`].h.clone(); for (let j = 1; j <= 3; j++) { const b = r[`finger${f}-${j}.${s}`]; q.multiply(ang[`finger${f}-${j}.${s}`]); o.push(p.clone()); const sig = j < 3 ? r[`finger${f}-${j + 1}.${s}`].h : b.t; p = p.clone().add(sig.clone().sub(b.h).applyQuaternion(q)); } o.push(p); return o; };
  const toca = (f, j0) => { const C = cadena(f); let m = 9; for (let j = j0; j < 3; j++) for (let i = 0; i <= 6; i++) m = Math.min(m, sdf(C[j].clone().lerp(C[j + 1], i / 6)) - (gordo - 0.0012 * j) * k); return m; };
  for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) {
    const b = r[`finger${f}-${j}.${s}`], dd = b.t.clone().sub(b.h).normalize(), eje = V(0, 0, 0).crossVectors(dd, M.n).normalize(), nm = `finger${f}-${j}.${s}`; let a = 0; if (toca(f, 0) < 0) a = -0.25; ang[nm].setFromAxisAngle(eje, a);
    while (a < tope[j - 1]) { a += 0.02; ang[nm].setFromAxisAngle(eje, a); if (toca(f, j - 1) < 0) { a -= 0.02; ang[nm].setFromAxisAngle(eje, a); break; } }
  }
  // el pulgar: a la cara de enfrente (CCD), con topes; luego, si se mete, se aparta
  { const meta = cen.clone().addScaledVector(M.n, medio[0] + (gordo + 0.0005) * k).addScaledVector(M.d, -medio[2] * 0.2).addScaledVector(M.l, medio[1] * pulgar), TP = [1.25, 0.7, 0.55];
    for (let v = 0; v < 30; v++) for (let j = 3; j >= 1; j--) { const nm = `finger1-${j}.${s}`, C = cadena(1), o = C[j - 1], a = C[3].clone().sub(o).normalize(), b = meta.clone().sub(o).normalize(), an = Math.min(0.25, a.angleTo(b)); if (an < 1e-3) continue; const ej = V(0, 0, 0).crossVectors(a, b).normalize(), qp = new Q4(); for (let i = 1; i < j; i++) qp.multiply(ang[`finger1-${i}.${s}`]); const gi = new Q4().setFromAxisAngle(ej.applyQuaternion(qp.clone().multiply(ang[nm]).invert()), an); ang[nm].multiply(gi); const w = 2 * Math.acos(cl(Math.abs(ang[nm].w), 0, 1)); if (w > TP[j - 1]) ang[nm].slerp(new Q4(), 1 - TP[j - 1] / w); }
    ang.err = cadena(1)[3].distanceTo(meta); }
  const abierta = {}; for (const h of HU) { const f = +h[6]; abierta[h] = new Q4().slerp(ang[h], f === 1 ? 0.55 : 0.35); }
  const Qp = new Q4(), W = V(0, 0, 0), M1 = new THREE.Matrix4(), T = V(0, 0, 0);
  // reparte el giro sobre el eje del antebrazo: la muñeca sola se estrujaría
  const reparte = () => { const nW = `wrist.${s}`, q = P.bone[nW].quaternion, u = M.fa, w = 2 * Math.atan2(q.x * u.x + q.y * u.y + q.z * u.z, q.w), tw = Math.atan2(Math.sin(w), Math.cos(w)), Q = P._qCuerpo(nW); P.bone[`lowerarm02.${s}`].quaternion.multiply(new Q4().setFromAxisAngle(u, tw * 0.62)); P._fijarQ(nW, Q); };
  const cierra = (P, suelta) => { for (const h of HU) P.bone[h].quaternion.copy(ang[h]).slerp(abierta[h], suelta); };
  const A = {
    s, ang, cierra, reparte, qRel: Qr, pRel: c, err: () => A._err || 0,
    // el giro de la PIEZA para que la palma mire hacia n y el pulgar hacia l (los dedos salen solos): A.qMano(n, l) se le da a lleva (mundo) o a lleva2 (cuerpo)
    qMano: (n, l) => { const N = n.clone().normalize(), L = l.clone().addScaledVector(N, -l.dot(N)).normalize(), si = Math.sign(V(0, 0, 0).crossVectors(M.n, M.l).dot(M.d)), D = V(0, 0, 0).crossVectors(N, L).multiplyScalar(si); const a = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(D, N, L)), b0 = V(0, 0, 0).crossVectors(M.n, M.l).multiplyScalar(si); if (si < 0) { a.setFromRotationMatrix(new THREE.Matrix4().makeBasis(D.clone().negate(), N, L)); b0.negate(); } const b = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(b0, M.n, M.l)); return a.multiply(b.invert()).multiply(Qr); },
    // la mano lleva la pieza a p, q (MUNDO). suelta: 0 agarrando … 1 dedos abiertos alrededor
    lleva: (p, q, codo = null, { suelta = 0, hombro = [0, 0, 0] } = {}) => (P) => {
      const g = s === 'L' ? 1 : -1; P.girar(`clavicle.${s}`, hombro[0], hombro[1] * g, hombro[2] * g); P.mesh.updateMatrixWorld(true); const pb = P.mesh.worldToLocal(p.clone()), qb = P.mesh.getWorldQuaternion(new Q4()).invert().multiply(q); Qp.copy(qb).multiply(Qi); W.copy(pb).sub(T.copy(c).applyQuaternion(Qp));
      P.ik(s, W, codo || V(0.7 * g, -1, -0.25)); P._fijarQ(`wrist.${s}`, Qp); reparte(); cierra(P, suelta); A._err = P._local(`wrist.${s}`).distanceTo(W); },
    // lo mismo con sitio y giro en el CUERPO (para sujetarla contra el pecho aunque el cuerpo se mueva); hueso: de quién cuelga (null, del cuerpo)
    lleva2: (p, q, codo = null, { suelta = 0, hombro = [0, 0, 0], hueso = 'spine02' } = {}) => (P) => {
      const g = s === 'L' ? 1 : -1; P.girar(`clavicle.${s}`, hombro[0], hombro[1] * g, hombro[2] * g); const Qb = hueso ? P._qCuerpo(hueso) : new Q4(), pb = hueso ? P._local(hueso).add(p.clone().sub(P.rest[hueso].h).applyQuaternion(Qb)) : p.clone(); Qp.copy(Qb).multiply(q).multiply(Qi); W.copy(pb).sub(T.copy(c).applyQuaternion(Qp));
      P.ik(s, W, (codo || V(0.7 * g, -1, -0.25)).clone().applyQuaternion(Qb)); P._fijarQ(`wrist.${s}`, Qp); reparte(); cierra(P, suelta); A._err = P._local(`wrist.${s}`).distanceTo(W); },
    pieza: obj => { P.G.updateMatrixWorld(true); M1.makeRotationFromQuaternion(Qr).setPosition(c); const w = new THREE.Matrix4().multiplyMatrices(P.bone[`wrist.${s}`].matrixWorld, M1); if (obj.parent) w.premultiply(new THREE.Matrix4().copy(obj.parent.matrixWorld).invert()); w.decompose(obj.position, obj.quaternion, obj.scale); },
  };
  return A;
}
export const Qm = (THREE, X, Y, Z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
