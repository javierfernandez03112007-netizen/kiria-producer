// EL AGUA del embalse: calma, con olas largas que mueven a los cuerpos (S.ola: la misma cuenta aquí y en estado.js), rizos finos, reflejo de verdad de lo que hay cerca (un segundo dibujo desde debajo, a media resolución) y del cielo y la orilla (fondo.js),
// y ESPUMA: un mapa que se pinta en cada fotograma con las marcas que piden los demás módulos (anillos donde los cuerpos cortan el agua, estelas, salpicones, ondas). Lo que está sumergido se va apagando hacia el color del agua.
//   const A = await makeAgua(THREE, R, { scene, E, renderer, S, T, F })  → { G, set(t, cam, marcas), refleja(scene, cam) }
//   marca: { x, z, rx, rz, rot, tipo: 0 mancha · 1 anillo · 2 ondas (pendiente), k: fuerza, f: fase, n: crestas }      Función pura de t.
import { cl } from './sitios.js';
const HONDO = [0.0105, 0.0350, 0.0400];
// lo sumergido, hacia el color del agua (en todos los materiales con luz). Tiene que ir ANTES de compilar nada
export function sumerge(THREE) {
  const C = THREE.ShaderChunk; if (C.opaque_fragment.includes('yAgua')) return;
  C.opaque_fragment = `#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
  { float yAgua = cameraPosition.y - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).y; if ( yAgua < 0.0 ) outgoingLight = mix( outgoingLight * vec3( 0.42, 0.66, 0.66 ), vec3( ${HONDO.join(', ')} ), 1.0 - exp( yAgua * 3.0 ) ); else outgoingLight *= mix( 0.80, 1.0, smoothstep( 0.0, 0.05, yAgua ) ); }
  #endif\n` + C.opaque_fragment;
}
export const AREA = { x0: -8.4, z0: -15.4, w: 12.0, h: 19.2 };                             // lo que abarca el mapa de espuma (m)
export async function makeAgua(THREE, R, { scene, E, renderer, S, T, F }) {
  const TAU = 2 * Math.PI, rnd = (() => { let s = 20261229; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296; })();
  // ---------------------------------------------------------------- los rizos: pendientes de una suma de ondas enteras (se repite sin costura)
  const N = 512, riz = (() => {
    const d = new Uint8Array(N * N * 4), sx = new Float32Array(N * N), sz = new Float32Array(N * N), cs = new Float32Array(N), sn = new Float32Array(N); let e = 0;
    for (let i = 0; i < 84; i++) { const m = 2.2 + 38 * Math.pow(rnd(), 1.9), a = rnd() * TAU * 0.62 + 0.4, kx = Math.round(m * Math.cos(a)), kz = Math.round(m * Math.sin(a)), k = Math.hypot(kx, kz); if (!k) continue; const am = Math.pow(k, -0.62), f = rnd() * TAU; for (let x = 0; x < N; x++) { cs[x] = Math.cos(TAU * kx * x / N + f); sn[x] = Math.sin(TAU * kx * x / N + f); }
      for (let y = 0; y < N; y++) { const c = Math.cos(TAU * kz * y / N), s = Math.sin(TAU * kz * y / N); for (let x = 0; x < N; x++) { const g = am * (cs[x] * c - sn[x] * s), j = y * N + x; sx[j] += g * kx / k; sz[j] += g * kz / k; } } }
    for (let j = 0; j < N * N; j++) e += sx[j] ** 2 + sz[j] ** 2; const q = 34 / Math.sqrt(e / (2 * N * N)); for (let j = 0; j < N * N; j++) { d[j * 4] = cl(128 + sx[j] * q, 0, 255); d[j * 4 + 1] = cl(128 + sz[j] * q, 0, 255); d[j * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; })();
  // ---------------------------------------------------------------- la espuma fina: burbujas (celdas) y jirones, sin costura
  const esp = (() => {
    const d = new Uint8Array(N * N * 4), capa = n => { const P = Array.from({ length: n * n }, () => [rnd(), rnd()]); return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const c = P[((j + q + n) % n) * n + (i + p + n) % n], r = Math.hypot(i + p + c[0] - x, j + q + c[1] - y); if (r < a) { b = a; a = r; } else if (r < b) b = r; } return [a, b - a]; }; };
    const c1 = capa(11), c2 = capa(27), c3 = capa(58); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, a = c1(u, v), b = c2(u + 0.013 * Math.sin(v * TAU * 3), v + 0.013 * Math.sin(u * TAU * 2), 0), c = c3(u, v), red = Math.pow(1 - Math.min(1, a[1] * 2.1), 1.6), enc = Math.pow(1 - Math.min(1, b[1] * 1.8), 1.4), bur = 1 - Math.min(1, Math.abs(c[0] - 0.34) * 4.5); d.set([255 * cl(red), 255 * cl(enc), 255 * cl(bur), 255], (y * N + x) * 4); }
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; })();
  // ---------------------------------------------------------------- el mapa de marcas
  const RT = new THREE.WebGLRenderTarget(1024, 1640, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), MAX = 420, mA = new Float32Array(MAX * 4), mB = new Float32Array(MAX * 4), mC = new Float32Array(MAX * 2);
  const sM = new THREE.Scene(), cM = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), gM = new THREE.InstancedBufferGeometry(), qM = new THREE.PlaneGeometry(2, 2); gM.index = qM.index; gM.setAttribute('position', qM.attributes.position); const at = (a, n) => { const b = new THREE.InstancedBufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b; }; gM.setAttribute('aA', at(mA, 4)); gM.setAttribute('aB', at(mB, 4)); gM.setAttribute('aC', at(mC, 2)); gM.instanceCount = 0;
  const mm = new THREE.Mesh(gM, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { tE: { value: esp } },
    vertexShader: `attribute vec4 aA, aB; attribute vec2 aC; varying vec2 vQ; varying vec4 vB; varying vec2 vC, vW; void main() { vec2 q = position.xy; vQ = q; vB = aB; vC = aC; float c = cos(aB.x), s = sin(aB.x); vec2 l = q * aA.zw, w = aA.xy + vec2(c * l.x + s * l.y, -s * l.x + c * l.y); vW = w; gl_Position = vec4((w - vec2(${AREA.x0.toFixed(2)}, ${AREA.z0.toFixed(2)})) / vec2(${AREA.w.toFixed(2)}, ${AREA.h.toFixed(2)}) * 2.0 - 1.0, 0.0, 1.0); }`,
    fragmentShader: `varying vec2 vQ, vC, vW; varying vec4 vB; uniform sampler2D tE; void main() { float r = length(vQ); if (r > 1.0) discard; vec3 nq = texture2D(tE, vW * 0.37).rgb; float n = 0.7 * nq.r + 0.5 * nq.g - 0.42; vec4 o = vec4(0.0);
      if (vB.y < 0.5) o.r = vB.z * (1.0 - smoothstep(0.15, 1.0, r + 0.45 * n)); else if (vB.y < 1.5) { float a = (r + 0.30 * n - 0.72) / 0.22; o.r = vB.z * exp(-a * a) * (1.0 - smoothstep(0.90, 1.0, r)); }
      else { float w = vC.x * 6.28318, f = sin(r * w - vB.w * 6.28318), en = smoothstep(0.0, 0.10, r) * pow(1.0 - r, 1.3); o.gb = vB.z * f * en * vQ / max(r, 1e-3); } gl_FragColor = o; }` })); mm.frustumCulled = false; sM.add(mm);
  // ---------------------------------------------------------------- el reflejo de cerca
  const v2 = renderer.getDrawingBufferSize(new THREE.Vector2()), RR = new THREE.WebGLRenderTarget(Math.round(v2.x * 0.5), Math.round(v2.y * 0.5), { samples: 0 }); RR.texture.colorSpace = THREE.SRGBColorSpace; RR.isXRRenderTarget = true;            // (así usa los mismos programas que la pantalla: no se compila todo dos veces)
  const cR = new THREE.PerspectiveCamera(), mR = new THREE.Matrix4();
  // ---------------------------------------------------------------- la malla: fina donde actúan, cada vez más ancha hacia la orilla
  const linea = (a, b, p, fuera0, fuera1) => { const L = []; for (let x = a; x <= b + 1e-6; x += p) L.push(x); let d = p, x = b; while (x < fuera1) { d *= 1.28; x += d; L.push(Math.min(x, fuera1)); } d = p; x = a; while (x > fuera0) { d *= 1.28; x -= d; L.unshift(Math.max(x, fuera0)); } return L; };
  const X = linea(-6.2, 3.0, 0.115, -F.RL, F.RL), Z = linea(-14.6, 3.4, 0.125, -F.RL, 14), pos = new Float32Array(X.length * Z.length * 3), ix = []; Z.forEach((z, j) => X.forEach((x, i) => pos.set([x, 0, z], (j * X.length + i) * 3))); for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const a = j * X.length + i, b = a + X.length; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ix);
  const f = x => x.toFixed(6), OL = S.olas, OLA = `vec3 ola(vec2 p, float t) { vec3 r = vec3(0.0); float a;\n${OL.map(o => `a = ${f(o.kx)} * p.x + ${f(o.kz)} * p.y - mod(${f(o.w)} * t, 6.2831853) + ${f(o.f)}; r += ${f(o.a)} * vec3(sin(a), cos(a) * ${f(o.kx)}, cos(a) * ${f(o.kz)});`).join('\n')}\n return r; }`;
  // cuántas losetas corre cada capa de rizos en todo el vídeo (enteras: el final enlaza)
  const cap = [[0.62, 0.30, 0.021, 0.013], [1.55, -0.48, -0.030, 0.022], [0.115, 0.9, 0.0052, -0.0034]].map(([e, r, u, v]) => ({ e, c: Math.cos(r), s: Math.sin(r), u: Math.round(u * T.end * e * 6) / T.end, v: Math.round(v * T.end * e * 6) / T.end }));
  const U = { ...F.U, uT: { value: 0 }, uN: { value: riz }, uE: { value: esp }, uM: { value: RT.texture }, uR: { value: RR.texture }, uRM: { value: mR }, uSol: { value: E.dir.clone() }, uSolC: { value: new THREE.Color(1, 1, 1) }, uCie: { value: new THREE.Vector3(0.40, 0.52, 0.70) }, uHondo: { value: new THREE.Vector3(...HONDO) }, uF: { value: 1 } };
  if (E.sol) { U.uSolC.value.copy(E.sol.color).multiplyScalar(E.sol.intensity / Math.PI); }
  const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: `uniform float uT; varying vec3 vP; ${OLA} void main() { vec3 p = position; float d = distance(p.xz, cameraPosition.xz); p.y = ola(p.xz, uT).x * (1.0 - smoothstep(26.0, 60.0, d)); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uT; uniform sampler2D uN, uE, uM, uR; uniform mat4 uRM; uniform vec3 uSol, uSolC, uCie, uHondo; uniform float uF; varying vec3 vP; ${F.GLSL} ${OLA}
    vec2 rizo(vec2 p, vec2 e, vec2 cs, vec2 o) { vec2 q = vec2(cs.x * p.x + cs.y * p.y, -cs.y * p.x + cs.x * p.y) * e.x + o; vec2 s = texture2D(uN, q).rg - 0.50196; return vec2(cs.x * s.x - cs.y * s.y, cs.y * s.x + cs.x * s.y); }
    void main() { vec3 V = cameraPosition - vP; float d = length(V); V /= d; vec2 p = vP.xz; float lej = smoothstep(18.0, 75.0, d);
      vec2 s = ola(p, uT).yz * (1.0 - 0.75 * lej);
      ${cap.map((c, i) => `s += rizo(p, vec2(${f(c.e)}), vec2(${f(c.c)}, ${f(c.s)}), fract(uT * vec2(${f(c.u)}, ${f(c.v)}))) * ${['(0.40 * (1.0 - 0.5 * lej))', '(0.30 * (1.0 - 0.8 * lej))', '0.20'][i]};`).join('\n')}
      vec2 mq = (p - vec2(${AREA.x0.toFixed(2)}, ${AREA.z0.toFixed(2)})) / vec2(${AREA.w.toFixed(2)}, ${AREA.h.toFixed(2)}); vec4 m = (mq.x > 0.0 && mq.x < 1.0 && mq.y > 0.0 && mq.y < 1.0) ? texture2D(uM, mq) : vec4(0.0); s += m.gb;
      // la espuma: en lo recién batido, densa; luego, un encaje de burbujas cada vez más roto, con el agua por los huecos
      float espu = 0.0, tx = 0.0; if (m.r > 0.004) { vec2 pe = p + s * 0.13; vec3 a = texture2D(uE, pe * 0.62).rgb, b = texture2D(uE, vec2(0.80 * pe.x + 0.60 * pe.y, -0.60 * pe.x + 0.80 * pe.y) * 1.70 + 0.37).rgb, c3 = texture2D(uE, pe.yx * 3.9 + 0.11).rgb; float mm = clamp(m.r, 0.0, 1.25);
        float red = 0.46 * a.r + 0.30 * a.g + 0.34 * b.r, fin = 0.55 * b.g + 0.45 * c3.r; tx = 0.5 * red + 0.35 * fin + 0.25 * c3.b;
        float enc = smoothstep(1.02 - 0.98 * mm, 1.30 - 0.92 * mm, red + 0.30 * fin + 0.14), den = smoothstep(0.62, 1.15, mm + 0.45 * (tx - 0.45)); espu = enc * mix(0.26, 0.62, mm) * (0.55 + 0.45 * fin) + den * 0.62 * (0.55 + 0.6 * tx) + 0.16 * smoothstep(0.10, 0.9, mm) * c3.b; espu = clamp(espu, 0.0, 0.90) * smoothstep(0.0, 0.10, m.r); }
      vec3 N = normalize(vec3(-s.x, 1.0, -s.y)); N = normalize(N + vec3(V.x, 0.0, V.z) * 0.030 * (1.0 - V.y)); float c = clamp(dot(N, V), 0.02, 1.0), F = 0.02 + 0.98 * pow(1.0 - c, 5.0); F *= 1.0 - 0.22 * lej;
      vec3 r = reflect(-V, N); r.y = abs(r.y) + 0.004; float ab = 0.016 + 0.030 * lej; vec3 L = 0.5 * (fondoL(vP, normalize(r + vec3(0.0, ab, 0.0))) + fondoL(vP, normalize(r + vec3(0.0, -ab * min(1.0, r.y / ab), 0.0))));
      vec4 q = uRM * vec4(vP.x, 0.0, vP.z, 1.0); vec2 uvR = q.xy / q.w; vec3 vd = normalize(vec3(-V.x, 0.0, -V.z)); float sv = dot(s, vd.xz), sl = dot(s, vec2(-vd.z, vd.x)); vec2 dU = vec2(sl * (0.30 + 1.6 * V.y), -sv * 0.62) * uF; vec4 cer = 0.40 * texture2D(uR, clamp(uvR + dU, 0.001, 0.999)) + 0.30 * texture2D(uR, clamp(uvR + dU * vec2(1.15, 1.45), 0.001, 0.999)) + 0.30 * texture2D(uR, clamp(uvR + dU * vec2(0.85, 0.55), 0.001, 0.999)); L = mix(L, sinACES(pow(cer.rgb / max(cer.a, 0.05), vec3(2.2))), cer.a);
      float luz = max(dot(N, uSol), 0.0); vec3 B = uHondo * (0.75 + 1.3 * luz) + vec3(0.004, 0.016, 0.017) * smoothstep(-0.05, 0.10, dot(s, uSol.xz)); float A = 0.30 + 0.35 * lej; float al = 1.0 - (1.0 - F) * (1.0 - A); vec3 col = (L * F + B * (1.0 - F) * A) / al;
      vec3 ce = vec3(0.80, 0.84, 0.85) * (uSolC * (0.25 + 0.75 * clamp(dot(normalize(vec3(-s.x * 3.0 + (tx - 0.4) * 0.8, 1.0, -s.y * 3.0)), uSol) * 1.9, 0.0, 1.3)) * 0.60 + uCie * 0.62) * (0.74 + 0.42 * tx); col = mix(col, ce, espu); al = mix(al, 1.0, espu * 0.96);
      gl_FragColor = vec4(col, al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const G = new THREE.Mesh(g, mat); G.frustumCulled = false; G.renderOrder = 5; G.name = 'agua'; scene.add(G);
  const col = new THREE.Color();
  function set(t, cam, marcas = []) {
    U.uT.value = t; U.uF.value = 0.5 / Math.tan(cam.fov * Math.PI / 360); let n = 0; for (const m of marcas) { if (n >= MAX) break; if (!(m.k > 0.003 || m.k < -0.003)) continue; mA.set([m.x, m.z, m.rx, m.rz ?? m.rx], n * 4); mB.set([m.rot || 0, m.tipo || 0, m.k, m.f || 0], n * 4); mC.set([m.n || 3, 0], n * 2); n++; }
    gM.instanceCount = n; for (const k of ['aA', 'aB', 'aC']) gM.attributes[k].needsUpdate = true;
    renderer.getClearColor(col); const a = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(RT); renderer.clear(true, false, false); if (n) renderer.render(sM, cM); renderer.setRenderTarget(null); renderer.setClearColor(col, a);
  }
  // el dibujo desde debajo (como Reflector.js de three): todo lo que esté por encima del agua, sin la bóveda ni el agua
  const pl = new THREE.Plane(), cp = new THREE.Vector4(), qq = new THREE.Vector4(), oc = []; let hay = false;
  function refleja(sc, cam, esconde = []) {
    const e = cam.matrixWorld.elements, pc = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), up = new THREE.Vector3(e[4], e[5], e[6]), z = new THREE.Vector3(e[8], e[9], e[10]);
    cR.position.set(pc.x, -pc.y, pc.z); cR.up.set(up.x, -up.y, up.z).multiplyScalar(-1); const m = new THREE.Vector3(pc.x - z.x, -(pc.y - z.y), pc.z - z.z); cR.up.set(-up.x, up.y, -up.z); cR.up.set(up.x, -up.y, up.z).negate(); cR.lookAt(m); cR.near = cam.near; cR.far = 60; cR.updateMatrixWorld(true); cR.projectionMatrix.copy(cam.projectionMatrix);
    mR.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cR.projectionMatrix).multiply(cR.matrixWorldInverse);
    pl.set(new THREE.Vector3(0, 1, 0), 0.0); const pv = pl.clone().applyMatrix4(cR.matrixWorldInverse); cp.set(pv.normal.x, pv.normal.y, pv.normal.z, pv.constant); const P = cR.projectionMatrix.elements; qq.x = (Math.sign(cp.x) + P[8]) / P[0]; qq.y = (Math.sign(cp.y) + P[9]) / P[5]; qq.z = -1; qq.w = (1 + P[10]) / P[14]; cp.multiplyScalar(2 / cp.dot(qq)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; cR.projectionMatrixInverse.copy(cR.projectionMatrix).invert();
    oc.length = 0; for (const o of [G, F.G, ...esconde]) if (o && o.visible) { o.visible = false; oc.push(o); }
    renderer.getClearColor(col); const a = renderer.getClearAlpha(), sh = renderer.shadowMap.autoUpdate; if (hay) renderer.shadowMap.autoUpdate = false; hay = true; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(RR); renderer.clear(); renderer.render(sc, cR); renderer.setRenderTarget(null); renderer.setClearColor(col, a); renderer.shadowMap.autoUpdate = sh;
    for (const o of oc) o.visible = true;
  }
  return { G, set, refleja, U, mat, RT, RR };
}
