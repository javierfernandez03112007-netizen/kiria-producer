// LAS CHISPAS (las usan bombillas.js y letrero.js): trazos cortos y nítidos (una cinta entre dos puntos del mundo), fogonazos en estrella irregular, luz sobre la pared, humo y cristalitos. Nada guarda estado: cada fotograma se
// rellenan de cero a partir de t. Los colores son los de la pantalla (0–1), sin mapeo de tonos: se pintan encima de la imagen ya revelada.
import { cl, h1, h2 } from './sitios.js';
export const GR = 9.81;
const EST = { transparent: true, depthWrite: false, toneMapped: false };
const mezcla = THREE => ({ blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });        // color ya multiplicado por su alfa: alfa menor que la luz = medio suma, medio tapa (contra el cielo claro solo sumar no se ve)

// ---------------------------------------------------------------- trazos: de A (cola) a B (cabeza), con su ancho en metros y un mínimo en píxeles
export function makeTrazos(THREE, max, orden) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aA = at('aA', 3), aB = at('aB', 3), aC = at('aC', 4), aW = at('aW', 1);
  const m = new THREE.ShaderMaterial({ ...EST, ...mezcla(THREE), side: THREE.DoubleSide, uniforms: { v: { value: new THREE.Vector2(1080, 1920) } },
    vertexShader: `attribute vec3 aA, aB; attribute vec4 aC; attribute float aW; uniform vec2 v; varying vec4 c; varying vec3 u; 
      void main(){ vec4 a = modelViewMatrix * vec4(aA, 1.0), b = modelViewMatrix * vec4(aB, 1.0); a.z = min(a.z, -0.32); b.z = min(b.z, -0.32); vec4 pa = projectionMatrix * a, pb = projectionMatrix * b; vec2 sa = pa.xy / pa.w * v * 0.5, sb = pb.xy / pb.w * v * 0.5, d = sb - sa; float L = length(d); d = L > 0.01 ? d / L : vec2(1.0, 0.0);
        float px = projectionMatrix[1][1] * v.y * 0.5, wb = clamp(aW * px / pb.w, 1.8 * v.x / 1080.0, 3.3 * v.x / 1080.0), wa = mix(wb, 0.8 * v.x / 1080.0, 0.75), w = mix(wa, wb, position.x) + 0.7, e = w; vec2 s = mix(sa, sb, position.x) + d * (position.x * 2.0 - 1.0) * e + vec2(-d.y, d.x) * position.y * w; vec4 p = mix(pa, pb, position.x);
        gl_Position = vec4(s / (v * 0.5) * p.w, p.z, p.w); c = aC; u = vec3((position.x * 2.0 - 1.0) * (0.5 * L + e), position.y * w, 0.5 * L); }`,
    fragmentShader: `varying vec4 c; varying vec3 u; uniform vec2 v; void main(){ float k = clamp((u.x + u.z) / max(2.0 * u.z, 0.001), 0.0, 1.0), q = max(abs(u.x) - u.z, 0.0), r = length(vec2(q, u.y)), w = fwidth(r) + 0.2; 
        float W = mix(0.6, 1.0, k); float a = 1.0 - smoothstep(0.35, 1.0, r / (W * max(1.0, length(vec2(dFdx(u.y), dFdy(u.y)))) * GR)); a *= mix(0.25, 1.0, k * k); vec3 col = mix(c.rgb, vec3(1.0, 0.98, 0.9), 0.55 * k * (1.0 - smoothstep(0.0, 0.5, r)) * c.a); gl_FragColor = vec4(col * a * c.a, a * c.a * 0.8); }`.replace('GR', '1.0') });
  // el ancho de verdad llega en píxeles al sombreador de fragmentos
  m.vertexShader = m.vertexShader.replace('varying vec3 u;', 'varying vec3 u; varying float vw;').replace('c = aC;', 'c = aC; vw = w;');
  m.fragmentShader = `varying vec4 c; varying vec3 u; varying float vw; void main(){ float k = clamp((u.x + u.z) / max(2.0 * u.z, 0.001), 0.0, 1.0), r = length(vec2(max(abs(u.x) - u.z, 0.0), u.y)); if (r > vw) discard;
      float a = 1.0 - smoothstep(max(vw - 1.3, 0.0), vw, r); if (u.z > 1.0) a *= mix(0.12, 1.0, k * k); vec3 col = mix(c.rgb, vec3(1.0, 0.97, 0.88), 0.6 * k * c.a * (1.0 - smoothstep(0.0, vw * 0.7, r))); gl_FragColor = vec4(col * a * c.a, a * c.a * 0.82); }`;
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = orden; let n = 0;
  return { M, vacia: () => { n = 0; }, pon: (a, b, w, c, al) => { if (n >= max || al <= 0.01) return; aA.setXYZ(n, a[0], a[1], a[2]); aB.setXYZ(n, b[0], b[1], b[2]); aC.setXYZW(n, c[0], c[1], c[2], al); aW.setX(n, w); n++; },
    cierra: r => { const q = r.getDrawingBufferSize(new THREE.Vector2()); m.uniforms.v.value.copy(q); g.instanceCount = n; M.visible = n > 0; for (const a of [aA, aB, aC, aW]) a.needsUpdate = true; }, get n() { return n; } };
}

// ---------------------------------------------------------------- láminas: 0 estrella · 1 humo (bola) · 2 hilo de humo (vertical) · 3 luz en la pared (plano z = cte; con luz = true multiplica lo que hay detrás: sale el ladrillo, no una neblina) · 4 cristalito
export function makeLaminas(THREE, max, orden, borde = [-1e3, 1e3], luz = false) {                          // borde: hasta dónde llega la pared que recibe la luz (x del mundo)
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aP = at('aP', 3), aS = at('aS', 4), aC = at('aC', 4), aQ = at('aQ', 1);      // aS: medio ancho, medio alto, giro, tipo · aQ: semilla (con la edad sumada en el humo)
  const m = new THREE.ShaderMaterial({ ...EST, ...mezcla(THREE), ...(luz ? { blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor } : {}), side: THREE.DoubleSide, uniforms: { bo: { value: new THREE.Vector2(...borde) } },
    vertexShader: `attribute vec3 aP; attribute vec4 aS, aC; attribute float aQ; varying vec2 u; varying vec4 c; varying float t, q, wx;
      void main(){ wx = aP.x + position.x * aS.x; u = position.xy; c = aC; t = aS.w; q = aQ; float a = cos(aS.z), b = sin(aS.z); vec2 o = position.xy * aS.xy; o = vec2(a * o.x - b * o.y, b * o.x + a * o.y);
        gl_Position = t > 2.5 && t < 3.5 ? projectionMatrix * modelViewMatrix * vec4(aP + vec3(o, 0.0), 1.0) : projectionMatrix * (modelViewMatrix * vec4(aP, 1.0) + vec4(o, 0.0, 0.0)); }`,
    fragmentShader: `varying vec2 u; varying vec4 c; varying float t, q, wx; uniform vec2 bo;
      float H(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float N(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(H(i), H(i + vec2(1, 0)), f.x), mix(H(i + vec2(0, 1)), H(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float r = length(u);
        if (t < 0.5) { float a = 0.0, k = floor(q); for (int i = 0; i < 17; i++) { float z = float(i), an = 6.2832 * H(vec2(k, z * 1.7)), L = 0.22 + 0.78 * pow(H(vec2(z, k + 7.0)), 2.2); vec2 d = vec2(cos(an), sin(an)); float s = dot(u, d), w = 0.040 * (1.0 - s / L) * (0.4 + H(vec2(k + 3.0, z))) + 0.004; if (s > 0.0 && s < L) a = max(a, (1.0 - smoothstep(w * 0.3, w, abs(u.x * d.y - u.y * d.x))) * (1.0 - 0.55 * s / L) * smoothstep(L, L * 0.8, s)); }
          float an = atan(u.y, abs(u.x)), rb = 0.10 + 0.13 * N(vec2(an * 1.7 + k, k)) + 0.05 * N(vec2(an * 6.0, k)); a = max(a, 1.0 - smoothstep(rb * 0.45, rb, r)); vec3 col = mix(c.rgb, vec3(1.0), 1.0 - smoothstep(0.10, 0.45, r)); a *= c.a; gl_FragColor = vec4(col * a, a * 0.9); }
        else if (t < 1.5) { float n = N(u * 1.9 + q * 3.1) * 0.6 + N(u * 4.3 + q * 7.7) * 0.4, a = (1.0 - smoothstep(0.15, 0.95, r + 0.55 * (n - 0.5))) * (0.45 + 0.75 * n) * c.a; gl_FragColor = vec4(c.rgb * (0.86 + 0.28 * n + 0.10 * u.y) * a, a); }
        else if (t < 2.5) { float y = 0.5 + 0.5 * u.y, x = u.x - (N(vec2(y * 2.6 - q * 0.9, floor(q))) - 0.5) * 1.5 * y - (N(vec2(y * 7.0 - q * 1.7, 3.0 + floor(q))) - 0.5) * 0.5 * y, w = mix(0.10, 0.42, y); float a = exp(-x * x / (w * w)) * smoothstep(0.0, 0.05, y) * pow(1.0 - y, 1.2) * (0.55 + 0.7 * N(vec2(u.x * 3.0, y * 6.0 - q * 1.5))) * (1.0 - smoothstep(0.8, 1.0, abs(u.x))) * c.a; gl_FragColor = vec4(c.rgb * a, a); }
        else if (t < 3.5) { if (wx < bo.x || wx > bo.y) discard; float a = pow(max(0.0, 1.0 - r), 1.35) * c.a; gl_FragColor = vec4(c.rgb * a, 0.0); }
        else { if (u.x + u.y * 0.7 > 0.45 || u.y < -0.8 + 0.5 * u.x) discard; gl_FragColor = vec4(c.rgb * c.a, c.a * 0.8); } }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = orden; let n = 0;
  return { M, vacia: () => { n = 0; }, pon: (tipo, p, w, h, giro, c, al, sem = 0) => { if (n >= max || al <= 0.004) return; aP.setXYZ(n, p[0], p[1], p[2]); aS.setXYZW(n, w, h, giro, tipo); aC.setXYZW(n, c[0], c[1], c[2], al); aQ.setX(n, sem); n++; }, cierra: () => { g.instanceCount = n; M.visible = n > 0; for (const a of [aP, aS, aC, aQ]) a.needsUpdate = true; }, get n() { return n; } };
}

// ---------------------------------------------------------------- el vuelo de una chispa: tramos exactos con rozamiento (p + (v − vL)(1 − e^−kτ)/k + vL·τ) y sus rebotes, calculados una sola vez al montar
export const enTramo = (s, a) => { const x = a - s.t, e = (1 - Math.exp(-s.k * x)) / s.k, L = -GR / s.k; return [s.p[0] + s.v[0] * e, s.p[1] + (s.v[1] - L) * e + L * x, s.p[2] + s.v[2] * e]; };
export const velEn = (s, a) => { const e = Math.exp(-s.k * (a - s.t)), L = -GR / s.k; return [s.v[0] * e, (s.v[1] - L) * e + L, s.v[2] * e]; };
// choque(p0, p1, v, n) → null, 'fin', o { p, v } (nuevo punto y velocidad tras el rebote número n)
export function vuelo(p, v, k, vida, choque) {
  const tr = [{ t: 0, p, v, k }]; let s = tr[0], q0 = p, reb = 0; const dt = 0.006;
  for (let a = dt; a < vida; a += dt) { const q = enTramo(s, a), w = velEn(s, a), c = choque(q0, q, w, reb); if (c === 'fin') { vida = a; break; } if (c) { reb++; s = { t: a, p: c.p, v: c.v, k }; tr.push(s); q0 = c.p; if (tr.length > 6) { vida = Math.min(vida, a + 0.1); break; } } else q0 = q; }
  return { tr, vida };
}
export const donde = (f, a) => { let s = f.tr[0]; for (const x of f.tr) if (x.t <= a) s = x; else break; return enTramo(s, a); };
const RAMPA = [[0, [0.62, 0.10, 0.02]], [0.16, [0.93, 0.30, 0.05]], [0.38, [1.0, 0.56, 0.14]], [0.66, [1.0, 0.79, 0.34]], [1, [1.0, 0.95, 0.74]]];                      // del rojo que se apaga al blanco dorado recién nacido
export const calor = h => { h = cl(h); for (let i = 1; i < RAMPA.length; i++) if (h <= RAMPA[i][0]) { const [a, c] = RAMPA[i - 1], [b, d] = RAMPA[i], k = (h - a) / (b - a); return c.map((x, j) => x + (d[j] - x) * k); } return RAMPA[RAMPA.length - 1][1]; };
export function pintaChispa(TZ, f, a, obt = 0.036) {                                               // f: { tr, vida, w (m), s (semilla) }; obt: lo que está abierto el obturador (el largo del trazo)
  if (a < 0 || a >= f.vida) return; let s = f.tr[0]; for (const x of f.tr) if (x.t <= a) s = x; else break;
  const h = 1 - a / f.vida, A = enTramo(s, Math.max(s.t, a - obt)), B = enTramo(s, a), par = 0.80 + 0.20 * Math.sin(a * 190 + f.s * 6.28); TZ.pon(A, B, f.w * (0.6 + 0.4 * h), calor(h * 1.08), Math.min(1, h * 5) * par);
}
export { h1, h2 };
