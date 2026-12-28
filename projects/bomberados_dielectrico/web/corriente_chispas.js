// LAS CHISPAS DE LA CORRIENTE (adaptado de chispas_base.js): trazos cortos y nítidos, el destello en estrella del contacto y el chispazo de soltarse. Las llama corriente.js.
// Nada guarda estado: cada fotograma se rellena de cero a partir de t (o de la edad del chispazo). Colores de pantalla (0–1), sin mapeo de tonos.
import { cl, h1, h2 } from './sitios.js';
const GR = 9.81, EST = { transparent: true, depthWrite: false, toneMapped: false };
export const mezcla = THREE => ({ blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });      // color ya multiplicado por su alfa: medio suma, medio tapa (contra lo claro, solo sumar no se ve)
// ---------------------------------------------------------------- una sola malla para todo: tipo 0 = trazo de A (cola) a B (cabeza) · tipo 1 = estrella en A, de radio w
export function makeChispas(THREE, max, orden) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aA = at('aA', 3), aB = at('aB', 3), aC = at('aC', 4), aW = at('aW', 3);      // aW: ancho (m), tipo, semilla
  const v = new THREE.Vector2(1080, 1920), m = new THREE.ShaderMaterial({ ...EST, ...mezcla(THREE), side: THREE.DoubleSide, uniforms: { v: { value: v } },
    vertexShader: `attribute vec3 aA, aB, aW; attribute vec4 aC; uniform vec2 v; varying vec4 c; varying vec3 u; varying float vw; varying vec2 vT;
      void main(){ c = aC; vT = aW.yz; vec4 a = modelViewMatrix * vec4(aA, 1.0), b = modelViewMatrix * vec4(aB, 1.0); a.z = min(a.z, -0.2); b.z = min(b.z, -0.2);
        if (aW.y > 0.5) { a.z = min(a.z + 0.13, -0.15); vec2 o = vec2(position.x * 2.0 - 1.0, position.y); gl_Position = projectionMatrix * (a + vec4(o * aW.x, 0.0, 0.0)); u = vec3(o, 0.0); vw = 1.0; return; }
        vec4 pa = projectionMatrix * a, pb = projectionMatrix * b; vec2 sa = pa.xy / pa.w * v * 0.5, sb = pb.xy / pb.w * v * 0.5, d = sb - sa; float L = length(d), e1 = v.x / 1080.0; d = L > 0.01 ? d / L : vec2(1.0, 0.0);
        float px = projectionMatrix[1][1] * v.y * 0.5, wb = clamp(aW.x * px / pb.w, 1.5 * e1, 4.0 * e1), w = mix(mix(wb, 0.8 * e1, 0.75), wb, position.x) + 0.7; vec2 s = mix(sa, sb, position.x) + d * (position.x * 2.0 - 1.0) * w + vec2(-d.y, d.x) * position.y * w; vec4 p = mix(pa, pb, position.x);
        gl_Position = vec4(s / (v * 0.5) * p.w, p.z, p.w); u = vec3((position.x * 2.0 - 1.0) * (0.5 * L + w), position.y * w, 0.5 * L); vw = w; }`,
    fragmentShader: `varying vec4 c; varying vec3 u; varying float vw; varying vec2 vT;
      float H(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      void main(){
        if (vT.x > 0.5) { float r = length(u.xy), a = 1.0 - smoothstep(0.05, 0.20, r); if (r > 1.0) discard;
          for (int i = 0; i < 9; i++) { float z = float(i), an = 6.2832 * H(vec2(vT.y, z * 1.7)), L = 0.25 + 0.75 * pow(H(vec2(z, vT.y + 7.0)), 2.0); vec2 d = vec2(cos(an), sin(an)); float s = dot(u.xy, d), w = 0.055 * (1.0 - s / L) + 0.006; if (s > 0.0 && s < L) a = max(a, (1.0 - smoothstep(w * 0.3, w, abs(u.x * d.y - u.y * d.x))) * (1.0 - 0.6 * s / L)); }
          vec3 col = mix(c.rgb, vec3(1.0), 1.0 - smoothstep(0.08, 0.40, r)); a *= c.a; gl_FragColor = vec4(col * a, a * 0.9); return; }
        float k = clamp((u.x + u.z) / max(2.0 * u.z, 0.001), 0.0, 1.0), r = length(vec2(max(abs(u.x) - u.z, 0.0), u.y)); if (r > vw) discard;
        float a = 1.0 - smoothstep(max(vw - 1.3, 0.0), vw, r); if (u.z > 1.0) a *= mix(0.12, 1.0, k * k); vec3 col = mix(c.rgb, vec3(1.0, 0.99, 0.92), 0.6 * k * c.a * (1.0 - smoothstep(0.0, vw * 0.7, r))); gl_FragColor = vec4(col * a * c.a, a * c.a * 0.85); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = orden; M.name = 'corriente_chispas'; M.onBeforeRender = r => r.getDrawingBufferSize(v); let n = 0;
  const trazo = (a, b, w, c, al, tipo = 0, sem = 0) => { if (n >= max || al <= 0.01) return; aA.setXYZ(n, a[0], a[1], a[2]); aB.setXYZ(n, b[0], b[1], b[2]); aC.setXYZW(n, c[0], c[1], c[2], al); aW.setXYZ(n, w, tipo, sem); n++; };
  return { M, vacia: () => { n = 0; }, trazo, estrella: (p, r, c, al, sem) => trazo(p, p, r, c, al, 1, sem), cierra: () => { g.instanceCount = n; M.visible = n > 0; if (n) for (const a of [aA, aB, aC, aW]) a.needsUpdate = true; } };
}
// ---------------------------------------------------------------- el vuelo: rozamiento y gravedad, exacto en función de la edad; al llegar al suelo se queda ahí (un bote corto)
const A = [0, 0, 0], B = [0, 0, 0], vuela = (o, p, vx, vy, vz, a) => { const K = 2.6, e = (1 - Math.exp(-K * a)) / K, L = -GR / K; o[0] = p[0] + vx * e; o[1] = p[1] + (vy - L) * e + L * a; o[2] = p[2] + vz * e; if (o[1] < 0.004) o[1] = 0.004 + 0.12 * Math.min(0.12, 0.004 - o[1]); };
const RAMPA = [[0, [0.80, 0.42, 0.10]], [0.3, [1.0, 0.70, 0.22]], [0.65, [1.0, 0.88, 0.48]], [1, [1.0, 0.97, 0.80]]], CO = [0, 0, 0];      // se enfrían a dorado, nunca a rojo (el rojo está reservado)
const calor = h => { h = cl(h); let i = 1; while (i < RAMPA.length - 1 && h > RAMPA[i][0]) i++; const [a, c] = RAMPA[i - 1], [b, d] = RAMPA[i], k = (h - a) / (b - a); for (let j = 0; j < 3; j++) CO[j] = c[j] + (d[j] - c[j]) * k; return CO; };
const chispa = (Z, p, s, a, vida, fuerza, w) => {                                               // s: semilla · sale en abanico hacia delante y hacia abajo
  if (a < 0 || a >= vida) return; const an = 6.2832 * h1(s), el = -0.5 + 1.35 * h1(s + 0.31), v = fuerza * (0.45 + 0.9 * h1(s + 0.57) ** 1.5), vx = Math.cos(an) * Math.cos(el) * v, vy = Math.sin(el) * v, vz = (0.35 + 0.65 * Math.abs(Math.sin(an))) * Math.cos(el) * v, h = 1 - a / vida;
  vuela(A, p, vx, vy, vz, Math.max(0, a - 0.016)); vuela(B, p, vx, vy, vz, a); Z.trazo(A, B, w * (0.55 + 0.45 * h), calor(h * 1.05), Math.min(1, h * 4));
};
// EL CONTACTO: chisporroteo a rachas irregulares (k = cuánto). p: donde la mano aprieta el cobre
export function contacto(Z, t, p, k, sem = 0) {
  if (k <= 0.01) return; const D = 0.11, n0 = Math.floor(t / D);
  for (let n = n0 - 4; n <= n0; n++) { const s = sem * 13.7 + n * 1.913; if (h1(s) > 0.50 * k + 0.12) continue; const t0 = (n + 0.8 * h1(s + 0.2)) * D, a = t - t0, m = 1 + Math.floor(4 * k * h1(s + 0.4)); if (a < 0) continue;
    if (a < 0.050) Z.estrella(p, (0.022 + 0.026 * h1(s + 0.6)) * (1 - a / 0.10), [1, 0.93, 0.62], cl(1.15 - a / 0.055), Math.floor(97 * h1(s + 0.8)));
    for (let i = 0; i < m; i++) chispa(Z, p, s + 3.7 + i * 5.31, a, 0.15 + 0.24 * h1(s + i * 2.3), 1.7, 0.0026); }
}
// EL CHISPAZO al soltarse: edad en segundos desde que se abre la mano; hacia = dónde está ahora la mano (el arco se estira entre el cobre y ella y se rompe a los 0,09 s)
export function chispazo(Z, p, k, edad, sem = 0, hacia = null) {
  if (edad < 0 || edad > 0.8 || k <= 0.01) return; const s = 40 + sem * 7.1, f = Math.floor(edad * 60);
  if (edad < 0.085) Z.estrella(p, 0.21 * k * (1 - edad / 0.13), [1, 0.92, 0.58], cl(1.2 - edad / 0.08), 11 + sem * 5 + Math.floor(f / 2));
  if (hacia && edad < 0.09) { const q = i => { const u = i / 8, e = Math.sin(Math.PI * u) * 0.022; return [0, 1, 2].map(j => p[j] + (hacia[j] - p[j]) * u + (h2(i * 3 + j, s + f) - 0.5) * 2 * e); }; for (let i = 0; i < 8; i++) Z.trazo(q(i), q(i + 1), 0.006, [1, 0.94, 0.66], cl(1.25 - edad / 0.09)); }
  for (let i = 0, n = Math.round(26 * k); i < n; i++) chispa(Z, p, s + i * 3.77, edad - 0.018 * h1(s + i), 0.22 + 0.50 * h1(s + i * 1.7) ** 1.6, 3.1, 0.0032);
}
