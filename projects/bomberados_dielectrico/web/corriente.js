// LA CORRIENTE: una luz AMARILLO BLANCO (0xFFE680, centro blanco) que CORRE. Es lo que hace entender el vídeo. Sin luces de three, sin bloom y sin estado: todo sale de lo que recibe pon().
//   const I = makeCorriente(THREE, R, ctx); scene.add(I.G);          (I.G en el origen del mundo, sin girar: todo va en coordenadas del mundo)
//   I.pon({ t,
//     solidas:      [{ id, pts, hasta: 1, desde: 0, k: 1, dentro: 0.24 }],            la corriente DE VERDAD. pts: 2–64 puntos (≤ 16: se suavizan con una curva; más: tal cual). dentro: metros que se adelanta hacia la cámara (se ve a través de la ropa, pero la tapa lo que tenga delante)
//     discontinuas: [{ id, pts, desde: 0, hasta: 1, k: 1, muere: 0, dentro: 0.02, guion: 0.095, punta: true }],  lo que PODRÍA pasar: guiones. hasta = por dónde va la punta · muere 0→1 (en 0,25 s): se apaga en seco de la punta hacia atrás, con dos parpadeos
//     suelo:        [{ x, z, k, y: 0.004, sem }],                                     raíces de luz en el pavimento, ≈ 0,45 m; k = cuánto se han abierto
//     chispas:      [{ p, k, sem }] o [{ p, k, sem, edad, hacia }] })                 sin edad: chisporroteo del contacto · con edad (s desde que se suelta): el chispazo, con su arco de p a hacia
//   Opcionales: luz (sólidas: radio en metros de la luz que echa sobre la ropa, 0,12) · guion (metros de guion + hueco) · punta: false (sin el punto de la cabeza) · recta: true (sin suavizar) · sem (azar).
//   Entre todas, 10 líneas. s0 (metros, opcional): desfase de los pulsos; si no se da, una línea que empieza donde acaba otra (a menos de 9 cm) sigue sus pulsos, y las raíces siguen los de la pierna que llega allí.
//   I.victima(Q, X, { k, hasta, cable }) → { solidas, suelo, chispas } del electricista agarrado: cable del fusible 0 a la mano, brazo + tronco, y las dos piernas. hasta 0–1 recorre TODO el camino, del fusible al suelo
//   I.banqueta(K, i, x, z) → puntos para una discontinua que va de la suela (x, z del mundo) a la pata i de banqueta.js y la baja tanteando
//   I.cable(Q, u0, u1) → puntos del cable (se calculan una vez)
import { makeChispas, contacto, chispazo, mezcla } from './corriente_chispas.js';
import { cl, h1, h2 } from './sitios.js';
const N = 64, NL = 10, NS = 6, VEL = 2.5, PASO = 0.46;                                          // VEL: m/s · PASO: metros entre pulsos (a 60 fps, 11 fotogramas por pulso: no engaña al ojo)
export function makeCorriente(THREE, R, ctx = {}) {
  const G = new THREE.Group(), uT = { value: 0 }, v = new THREE.Vector2(1080, 1920), uV = { value: v }, medida = r => r.getDrawingBufferSize(v); G.name = 'corriente';
  // ================================================================ las líneas: una textura de 64 × 10 puntos (xyz, s) y una tira por línea, de cara a la cámara
  const dat = new Float32Array(N * NL * 4), tP = new THREE.DataTexture(dat, N, NL, THREE.RGBAFormat, THREE.FloatType); tP.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (let i = -1; i <= N; i++) p.push(i, -1, 0, i, 0, 0, i, 1, 0); for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const at = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aD = at('aD'), aE = at('aE'), aF = at('aF');      // aD: fila, puntos, desde (m), hasta (m) · aE: k, dentro, s0, discontinua · aF: semilla, punta, radio de la luz, metros de guion + hueco
  const VERT = R0 => `attribute vec4 aD, aE, aF; uniform sampler2D tP; uniform vec2 v; varying vec3 q; varying vec4 vD, vE; varying vec4 vF;
    vec4 pu(int i){ return texelFetch(tP, ivec2(clamp(i, 0, int(aD.y) - 1), int(aD.x)), 0); }
    void main(){ int i = int(position.x), n = int(aD.y); vec4 P = pu(i); vec4 a = modelViewMatrix * vec4(pu(max(min(i, n - 1), 0) - 1).xyz, 1.0), b = modelViewMatrix * vec4(P.xyz, 1.0), c = modelViewMatrix * vec4(pu(max(min(i, n - 1), 0) + 1).xyz, 1.0); a.z = min(a.z, -0.12); b.z = min(b.z, -0.12); c.z = min(c.z, -0.12);
      vec4 A = projectionMatrix * a, B = projectionMatrix * b, C = projectionMatrix * c; vec2 h = v * 0.5, sb = B.xy / B.w * h, d1 = sb - A.xy / A.w * h, d2 = C.xy / C.w * h - sb; float l1 = length(d1), l2 = length(d2);
      d1 = l1 > 0.02 ? d1 / l1 : (l2 > 0.02 ? d2 / l2 : vec2(1.0, 0.0)); d2 = l2 > 0.02 ? d2 / l2 : d1; vec2 m = d1 + d2; m = dot(m, m) > 0.02 ? normalize(m) : d1; vec2 no = vec2(-m.y, m.x); float mi = 1.0 / max(dot(no, vec2(-d1.y, d1.x)), 0.6);
      float pm = projectionMatrix[1][1] * h.y / B.w, W = max(${R0} * pm, 9.0 * v.x / 1080.0), pt = i < 0 ? -1.0 : (i >= n ? 1.0 : 0.0);      // pm: píxeles por metro
      float cr = d1.x * d2.y - d1.y * d2.x, RR = 0.5 * (l1 + l2) / max(abs(cr), 1e-4), Wi = cr * position.y > 0.0 ? clamp(0.9 * RR, 0.3 * W, W) : W;      // por dentro de una curva cerrada la tira se estrecha en vez de plegarse
      vec2 s = sb + no * position.y * Wi * mi + m * pt * W; float L = length(b.xyz); vec3 f = b.xyz * (1.0 - min(aE.y, 0.7 * L) / L); vec4 F = projectionMatrix * vec4(f, 1.0);
      gl_Position = vec4(s / h * B.w, F.z / F.w * B.w, B.w); q = vec3(P.w + pt * W / pm, position.y * W / pm, pm); vD = aD; vE = aE; vF = aF; }`;
  const RUIDO = `uniform float T; uniform vec2 v; varying vec3 q; varying vec4 vD, vE, vF;
    float H(float x){ return fract(sin(x * 127.1 + 311.7) * 43758.5453); } float N1(float x){ float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(H(i), H(i + 1.0), f); }
    float L1(float x){ float i = floor(x); return mix(H(i), H(i + 1.0), x - i); }
    float pulsoB(float s, float b){ float x = (s - ${VEL.toFixed(2)} * T) / ${PASO.toFixed(2)}, i = floor(x), f = x - i; return (0.72 + 0.28 * H(i)) * f * f * f * (1.0 - smoothstep(b, 1.0, f)) * 1.25; } float pulso(float s){ return pulsoB(s, 0.86); }      // cabeza afilada y cola larga: se ve hacia dónde va
    `;
  const mL = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...mezcla(THREE), side: THREE.DoubleSide, uniforms: { tP: { value: tP }, v: uV, T: uT }, vertexShader: VERT('0.034'),
    fragmentShader: RUIDO + `void main(){ float e = 1.0 / q.z, u1 = v.x / 1080.0 * e, s = q.x, x = q.y, dx = max(max(vD.z - s, s - vD.w), 0.0), S = s + vE.z, k = vE.x;
      if (vE.w > 0.5) {                                                                        // ---- lo que PODRÍA pasar: guiones finos, sin luz alrededor, con un filo oscuro para que se lean sobre lo claro
        float P = vF.w, a = mod(S - 6.5 * P * T, P) - P * 0.5, rc = max(0.0052, 2.5 * u1), h = max(P * 0.31 - rc, 0.0), d = length(vec2(max(abs(a) - h, 0.0), x)) - rc; d = max(d, dx > 0.0 ? dx : -1.0); 
        if (vF.y > 0.0) d = min(d, length(vec2(s - vD.w, x)) - max(0.0105, 4.2 * u1));          // la punta que tantea
        float on = 1.0 - smoothstep(-0.7 * e, 0.7 * e, d), os = (1.0 - smoothstep(0.0, max(0.0055, 2.2 * u1), d)) * 0.36; vec3 c = mix(vec3(1.0, 0.86, 0.34), vec3(1.0, 0.985, 0.88), smoothstep(0.0, -0.7 * rc, d)); float al = max(on, os) * k; if (al < 0.004) discard; gl_FragColor = vec4(c * on * k, al); return; }
      float p = pulso(S), vb = 0.93 + 0.07 * N1(T * 31.0 + vF.x * 9.0); x += 0.0045 * (N1(S * 16.0 - T * 9.0 + vF.x) - 0.5);
      float r = length(vec2(x, dx)), rc = max(0.0037 + 0.0060 * p, (1.6 + 1.9 * p) * u1) * (0.35 + 0.65 * k), rh = max(0.0100 + 0.0090 * p, (3.4 + 3.0 * p) * u1);
      float nu = 1.0 - smoothstep(rc - 0.8 * e, rc + max(0.0016, 0.9 * e), r), y = r / rh, ha = exp(-y * y) * (0.58 + 0.42 * p) * vb;
      // un hilo que se separa y vuelve: lo que la hace eléctrica y no un tubo de neón
      float z = floor(T * 20.0) * 17.3 + vF.x * 5.0, w = (L1(S * 34.0 + z) - 0.5) * 0.040 + (L1(S * 95.0 - z) - 0.5) * 0.016, vv = smoothstep(0.55, 0.80, L1(S * 4.3 + z * 0.7)), hi = (1.0 - smoothstep(0.0007, max(0.0021, 1.4 * u1), abs(x - w * vv))) * vv * step(dx, 0.0) * 0.9;
      vec3 c = mix(vec3(1.0, 0.76, 0.20), vec3(1.0, 0.902, 0.50), smoothstep(0.10, 0.75, ha)); c = mix(c, mix(vec3(1.0, 0.94, 0.66), vec3(1.0, 0.995, 0.94), smoothstep(0.05, 0.45, p)), max(nu, hi * 0.6)); float a = max(max(ha * 0.92, nu), hi) * k; if (a < 0.004) discard; gl_FragColor = vec4(c * a, a * 0.94); }` });
  // la luz que echa sobre la ropa y el cable: multiplica lo que hay (sale el tejido, no una neblina)
  const mZ = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { tP: { value: tP }, v: uV, T: uT }, vertexShader: VERT('aF.z'),
    fragmentShader: RUIDO + `void main(){ if (vE.w > 0.5) discard; float dx = max(max(vD.z - q.x, q.x - vD.w), 0.0), r = length(vec2(q.y, dx)) / vF.z; if (r > 1.0) discard; float a = (1.0 - r * r); a *= a * a * vE.x * (0.34 + 0.85 * pulsoB(q.x + vE.z, 0.66)); gl_FragColor = vec4(vec3(1.0, 0.84, 0.46) * a, 0.0); }` });
  const LZ = new THREE.Mesh(g, mZ), LI = new THREE.Mesh(g, mL); LZ.renderOrder = 40; LI.renderOrder = 42; LZ.name = 'corriente_luz'; LI.name = 'corriente_lineas'; for (const m of [LZ, LI]) { m.frustumCulled = false; m.onBeforeRender = medida; G.add(m); }
  // ---------------------------------------------------------------- de unos puntos de control a la fila f: devuelve los metros. Sin crear objetos
  const NQ = 256, dx = new Float32Array(NQ), dy = new Float32Array(NQ), dz = new Float32Array(NQ), ds = new Float32Array(NQ), nP = new Int32Array(NL), LO = new Float32Array(NL), S0 = new Float32Array(NL), ini = new Float32Array(NL * 3), fin = new Float32Array(NL * 3), DS = new Float32Array(NL), HS = new Float32Array(NL), tipo = new Uint8Array(NL);
  const fila = (f, pts, recta) => {
    const n = pts.length; let m = 0; if (n < 2) return 0;
    if (n > 16 || recta || n === 2) { m = Math.min(n, NQ); for (let i = 0; i < m; i++) { const q = pts[n <= NQ ? i : Math.round(i * (n - 1) / (NQ - 1))]; dx[i] = q[0]; dy[i] = q[1]; dz[i] = q[2]; } }
    else { const M = Math.floor((NQ - 1) / (n - 1)); for (let i = 0; i < n - 1; i++) { const b = pts[i], c = pts[i + 1], a = i ? pts[i - 1] : null, d = i < n - 2 ? pts[i + 2] : null, D = (u, w) => Math.sqrt(Math.max(1e-4, Math.hypot(u[0] - w[0], u[1] - w[1], u[2] - w[2]))), t1 = D(b, c), t0 = a ? D(a, b) : t1, t2 = d ? D(c, d) : t1;      // Catmull-Rom centrípeta: sin lazos aunque los puntos estén a distancias muy distintas
        for (let j = i ? 1 : 0; j <= M; j++) { const u = j / M, u2 = u * u, u3 = u2 * u; for (let e = 0; e < 3; e++) { const B = b[e], C = c[e], A = a ? a[e] : 2 * B - C, E = d ? d[e] : 2 * C - B, m1 = ((B - A) / t0 - (C - A) / (t0 + t1) + (C - B) / t1) * t1, m2 = ((C - B) / t1 - (E - B) / (t1 + t2) + (E - C) / t2) * t1, r = (2 * B - 2 * C + m1 + m2) * u3 + (-3 * B + 3 * C - 2 * m1 - m2) * u2 + m1 * u + B; (e === 0 ? dx : e === 1 ? dy : dz)[m] = r; } m++; } } }
    ds[0] = 0; for (let i = 1; i < m; i++) ds[i] = ds[i - 1] + Math.hypot(dx[i] - dx[i - 1], dy[i] - dy[i - 1], dz[i] - dz[i - 1]); const L = ds[m - 1], K = m <= N ? m : N; nP[f] = K;
    for (let i = 0, j = 0; i < K; i++) { const o = (f * N + i) * 4; if (m <= N) { dat[o] = dx[i]; dat[o + 1] = dy[i]; dat[o + 2] = dz[i]; dat[o + 3] = ds[i]; continue; } const s = L * i / (K - 1); while (j < m - 2 && ds[j + 1] < s) j++; const u = (s - ds[j]) / Math.max(1e-6, ds[j + 1] - ds[j]); dat[o] = dx[j] + (dx[j + 1] - dx[j]) * u; dat[o + 1] = dy[j] + (dy[j + 1] - dy[j]) * u; dat[o + 2] = dz[j] + (dz[j + 1] - dz[j]) * u; dat[o + 3] = s; }
    ini[f * 3] = dx[0]; ini[f * 3 + 1] = dy[0]; ini[f * 3 + 2] = dz[0]; fin[f * 3] = dx[m - 1]; fin[f * 3 + 1] = dy[m - 1]; fin[f * 3 + 2] = dz[m - 1]; return LO[f] = L;
  };
  // ================================================================ las raíces en el pavimento: dos dibujos de 1 × 1 m horneados (núcleo, halo, distancia al pie, ramal)
  const TS = 512, raices = () => {
    const W = TS * 2, cs = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = TS; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, W, TS); x.lineCap = 'round'; x.globalCompositeOperation = 'lighten'; return x; }), gris = u => { const b = Math.round(255 * cl(u)); return `rgb(${b},${b},${b})`; };
    for (let w = 0; w < 2; w++) { let id = 0; const X = u => (w + 0.5 + u) * TS, Y = u => (0.5 + u) * TS;
      const rama = (x, y, an, d, D, gr, niv, sem) => { const cu = (h1(sem) - 0.5) * 1.6, me = h1(sem + 0.7); id++; for (let i = 0; d < D && i < 80; i++) { const pa = 0.010 + 0.010 * h1(sem + i * 1.31), q = an + (h1(sem + i * 2.17 + 0.4) - 0.5) * 1.35, x2 = x + Math.cos(q) * pa, y2 = y + Math.sin(q) * pa, f = 1 - d / D, a = gr * (0.22 + 0.78 * Math.pow(f, 0.8)), L = (c, an2, e) => { c.strokeStyle = e; c.lineWidth = an2 * TS; c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x2), Y(y2)); c.stroke(); };
          L(cs[0], a, gris(0.45 + 0.55 * f)); for (let j = 0; j < 5; j++) L(cs[1], a + 0.006 + 0.0075 * j, gris((0.35 + 0.65 * f) * [0.90, 0.46, 0.22, 0.09, 0.03][j])); L(cs[2], a + 0.045, gris(d * 2)); L(cs[3], a + 0.03, gris(0.15 + 0.85 * me)); x = x2; y = y2; d += pa; an += cu * pa * 2 + (h1(sem + i * 3.3) - 0.5) * 0.20;
          if (niv < 3 && h1(sem + i * 5.9 + 0.2) < (niv ? 0.07 : 0.15) && f > 0.15) rama(x, y, an + (h1(sem + i) < 0.5 ? -1 : 1) * (0.45 + 0.55 * h1(sem + i * 1.9)), d, d + (D - d) * (0.40 + 0.5 * h1(sem + i * 4.1)), gr * 0.68, niv + 1, sem + 17.3 + i * 3.1); } };
      for (let i = 0; i < 8; i++) { const s = 100 * w + i * 9.77, an = (i + 0.75 * (h1(s) - 0.5)) / 8 * Math.PI * 2 + w; rama(Math.cos(an) * 0.035, Math.sin(an) * 0.05, an, 0.03, 0.27 + 0.21 * h1(s + 0.5), 0.0125, 0, s + 3); } }
    const I = cs.map(c => c.getImageData(0, 0, W, TS).data), o = new Uint8Array(W * TS * 4); for (let i = 0; i < W * TS; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = I[j][i * 4];
    const t = new THREE.DataTexture(o, W, TS, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const gs = new THREE.InstancedBufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); gs.setIndex([0, 1, 2, 0, 2, 3]);
  const as = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); gs.setAttribute(n, a); return a; }, sP = as('sP'), sK = as('sK'), tR = { value: raices() };      // sP: x, y, z, giro · sK: k, s0, dibujo, semilla
  const VS = (r, off) => `attribute vec4 sP, sK; varying vec2 u; varying vec4 vK; varying float ras; void main(){ vec3 cw = cameraPosition - sP.xyz; ras = 1.0 - smoothstep(0.06, 0.36, cw.y / length(cw)); u = position.xz * ${r}; vK = sK; float a = cos(sP.w), b = sin(sP.w); gl_Position = projectionMatrix * modelViewMatrix * vec4(sP.x + a * u.x - b * u.y, sP.y + ${off}, sP.z + b * u.x + a * u.y, 1.0); }`;
  const mS = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...mezcla(THREE), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { tR, T: uT }, vertexShader: VS('0.5', '0.0'),
    fragmentShader: `uniform sampler2D tR; uniform float T; varying vec2 u; varying vec4 vK; varying float ras; float H(float x){ return fract(sin(x * 127.1 + 311.7) * 43758.5453); }
      void main(){ vec2 w = vec2((clamp(u.x, -0.497, 0.497) + 0.5 + vK.z) * 0.5, u.y + 0.5); vec4 m = texture2D(tR, w); m.rg = min(vec2(1.0), pow(m.rg, vec2(1.0 - 0.45 * ras)) * (1.0 + 0.9 * ras));      // a ras de suelo el dibujo se aplasta y se perdería: ahí se refuerza
        float d = m.b * 0.5, f = 1.0 - smoothstep(0.52 * vK.x - 0.07, 0.52 * vK.x, d), x = (d + vK.y - ${VEL.toFixed(2)} * T) / ${PASO.toFixed(2)}, i = floor(x), p = (x - i) * (x - i);
        float z = floor(T * 14.0) + floor(m.a * 40.0) * 3.7 + vK.w, vi = mix(0.62, 1.0, H(z)); f *= vi * (0.70 + 0.55 * p) * min(1.0, vK.x * 3.0); float nu = min(1.0, m.r * 1.5) * f, ha = m.g * f;
        vec3 c = mix(vec3(1.0, 0.77, 0.20), vec3(1.0, 0.902, 0.50), smoothstep(0.12, 0.55, ha)); c = mix(c, vec3(1.0, 0.985, 0.88), smoothstep(0.35, 0.95, nu)); float a = clamp(max(ha * 0.80, nu), 0.0, 1.0); if (a < 0.006) discard; gl_FragColor = vec4(c * a, a * 0.95); }` });
  const mQ = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { T: uT }, vertexShader: VS('0.60', '-0.001'),
    fragmentShader: `varying vec2 u; varying vec4 vK; varying float ras; void main(){ float r = length(u) / (0.22 + 0.38 * vK.x), a = max(0.0, 1.0 - r * r); gl_FragColor = vec4(vec3(1.0, 0.86, 0.50) * a * a * a * (0.27 + 0.25 * ras) * min(1.0, vK.x * 2.0), 0.0); }` });
  const SZ = new THREE.Mesh(gs, mQ), SU = new THREE.Mesh(gs, mS); SZ.renderOrder = 36; SU.renderOrder = 38; SZ.name = 'corriente_suelo_luz'; SU.name = 'corriente_suelo'; for (const m of [SZ, SU]) { m.frustumCulled = false; G.add(m); }
  const CH = makeChispas(THREE, 160, 44); G.add(CH.M);
  // ================================================================ pon
  const VACIO = [];
  const pon = (e = {}) => {
    const t = e.t || 0; uT.value = t; let n = 0;
    for (let c = 0; c < 2; c++) for (const l of (c ? e.discontinuas : e.solidas) || VACIO) {
      if (n >= NL || !l || !l.pts || l.pts.length < 2) continue; let k = cl(l.k ?? 1), a = cl(l.desde ?? 0), b = cl(l.hasta ?? 1); const mu = cl(l.muere ?? 0); if (mu >= 1) continue;
      if (mu > 0) { b = Math.max(a, b + (a - b) * mu * mu * (2.2 - 1.2 * mu)); k *= (mu > 0.10 && mu < 0.24) || (mu > 0.44 && mu < 0.58) ? 0.10 : 1; }      // dos parpadeos y hacia atrás
      if (k < 0.01 || b - a < 1e-4) continue; const L = fila(n, l.pts, l.recta); if (L < 1e-3) continue; tipo[n] = c; DS[n] = a * L; HS[n] = b * L; S0[n] = l.s0 ?? NaN;
      aD.setXYZW(n, n, nP[n], a * L, b * L); aE.setXYZW(n, k, l.dentro ?? (c ? 0.03 : 0.24), 0, c); aF.setXYZW(n, l.sem ?? n * 1.7, c && l.punta !== false && (b < 0.999 || mu > 0) ? 1 : 0, l.luz ?? 0.12, l.guion ?? 0.095); n++; }
    // los pulsos pasan de una línea a la siguiente: la que empieza donde acaba otra hereda sus metros
    for (let v2 = 0; v2 < 4; v2++) for (let i = 0; i < n; i++) if (S0[i] !== S0[i]) { let j = -1, m = 0.0081; for (let q = 0; q < n; q++) if (q !== i && tipo[q] === tipo[i]) { const d = (ini[i * 3] - fin[q * 3]) ** 2 + (ini[i * 3 + 1] - fin[q * 3 + 1]) ** 2 + (ini[i * 3 + 2] - fin[q * 3 + 2]) ** 2; if (d < m) { m = d; j = q; } } if (j < 0) S0[i] = 0; else if (S0[j] === S0[j]) S0[i] = S0[j] + LO[j]; }
    for (let i = 0; i < n; i++) aE.setZ(i, S0[i] === S0[i] ? S0[i] : 0);
    g.instanceCount = n; LI.visible = n > 0; LZ.visible = n > 0 && !tipo[0]; if (n) { tP.needsUpdate = true; aD.needsUpdate = aE.needsUpdate = aF.needsUpdate = true; }
    let m = 0; for (const s of e.suelo || VACIO) { const k = cl(s.k ?? 1); if (m >= NS || k < 0.01) continue; let s0 = s.s0 ?? 0; if (s.s0 === undefined) for (let i = 0; i < n; i++) if (!tipo[i] && Math.hypot(fin[i * 3] - s.x, fin[i * 3 + 2] - s.z) < 0.15 && fin[i * 3 + 1] < 0.3) s0 = aE.getZ(i) + LO[i]; const q = s.sem ?? m; sP.setXYZW(m, s.x, s.y ?? 0.004, s.z, s.giro ?? q * 2.3); sK.setXYZW(m, k, s0, Math.abs(q) % 2 < 1 ? 0 : 1, q * 5.1); m++; }
    gs.instanceCount = m; SU.visible = SZ.visible = m > 0; if (m) sP.needsUpdate = sK.needsUpdate = true;
    CH.vacia(); for (const c of e.chispas || VACIO) { if (!c || !c.p) continue; if (c.edad === undefined || c.edad === null) contacto(CH, t, c.p, cl(c.k ?? 1), c.sem || 0); else chispazo(CH, c.p, cl(c.k ?? 1), c.edad, c.sem || 0, c.hacia); } CH.cierra();
  };
  // ================================================================ los caminos ya hechos
  const guarda = new Map(), cable = (Q, u0 = 0, u1 = Q.uPelado, n = 48) => { const k = `${u0.toFixed(4)}_${u1.toFixed(4)}_${n}`; if (!guarda.has(k)) guarda.set(k, Array.from({ length: n }, (_, i) => Q.curva.getPointAt(cl(u0 + (u1 - u0) * i / (n - 1))).toArray())); return guarda.get(k); };
  const mide = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); return s; };
  const victima = (Q, X, o = {}) => {
    const k = o.k ?? 1, C = X.camino(), a = cable(Q), T = C.tronco, m = (p, q, u) => [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * u), r = m(T[1], T[2], 0.6), hb = C.brazo[3], b = [a[a.length - 1], ...C.brazo.slice(1, 3), m(hb, C.brazo[2], 0.10), m(hb, T[0], 0.50), T[0], T[1], r],
      pi = L => { const f = L[2], p = L[3], dx = p[0] - f[0], dz = p[2] - f[2], h = 0.075 / Math.max(1e-3, Math.hypot(dx, dz)); return [r, m(L[0], L[1], 0.10), m(L[0], L[1], 0.50), L[1], m(L[1], f, 0.92), [p[0] + dx * h, 0.005, p[2] + dz * h]]; }, c = pi(C.L), d = pi(C.R), la = mide(a), lb = mide(b), lc = Math.max(mide(c), mide(d)), LS = 0.35, x = (o.hasta ?? 1) * (la + lb + lc + LS), tr = (s, l) => cl((x - s) / l), ks = tr(la + lb + lc, LS), D = o.dentro ?? 0.24;
    return { solidas: [{ id: 'cable', pts: a, hasta: tr(0, la), k: o.cable ?? k, dentro: 0.095, luz: 0.07 }, { id: 'cuerpo', pts: b, hasta: tr(la, lb), k, dentro: D, luz: 0.13 }, { id: 'piernaL', pts: c, hasta: tr(la + lb, lc), k: 0.92 * k, dentro: D }, { id: 'piernaR', pts: d, hasta: tr(la + lb, lc), k: 0.92 * k, dentro: D }],
      suelo: [C.L, C.R].map((p, i) => ({ x: p[p.length - 1][0], z: p[p.length - 1][2], k: ks * k, sem: i })), chispas: [{ p: a[a.length - 1], k: 0.8 * k * tr(la, 0.05), sem: 1 }] };
  };
  // la discontinua que tantea la pata i de la banqueta: de la suela al canto, dobla y baja por delante de los faldones con un leve vaivén. x, z: dónde pisa la bota (mundo)
  const w = new THREE.Vector3(), banqueta = (K, i, x, z) => { K.G.updateMatrixWorld(true); const [px, , pz] = K.patas[i], T = K.tablero, y = T.y + 0.005, e = T.medio + 0.006, de = pz > 0, sg = Math.sign(px), R0 = K.pata.faldon + 0.006, o = [], q = w.set(x, 0, z), l = K.G.worldToLocal(q); const fx = l.x, fz = l.z, met = (a, b, c) => o.push(w.set(a, b, c).applyMatrix4(K.G.matrixWorld).toArray());
    met(fx, y, fz); if (de) { met(fx + (px - fx) * 0.6, y, fz + (e - 0.03 - fz) * 0.6); met(px, y, e - 0.022); met(px, T.y - 0.012, e); met(px, T.bajo, e); } else { met(fx + (sg * (e - 0.03) - fx) * 0.6, y, fz + (pz - fz) * 0.6); met(sg * (e - 0.022), y, pz); met(sg * e, T.y - 0.012, pz); met(sg * e, T.bajo, pz); }
    for (let j = 1; j <= 8; j++) { const u = j / 8, a = (de ? 90 : sg > 0 ? 18 : 162) * Math.PI / 180 + Math.sin(u * 9.4 + i * 1.7) * 0.24 * cl(u * 5); met(px + R0 * Math.cos(a), T.bajo + (0.008 - T.bajo) * u, pz + R0 * Math.sin(a)); } return o; };
  pon({}); return { G, pon, victima, cable, banqueta, VEL, PASO };
}
