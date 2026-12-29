// TUBOS QUE CAMBIAN DE FORMA (la cuerda y los cordones) y su trenza.
//   const T = new Tubo(THREE, { n, nr, r, mat }) → T.o (la malla)      T.pon(P, { v0, r }) : P, lista densa de Vector3 (el eje, ya con la forma buena) · v0: metros de cuerda en el primer punto (la trenza va cosida a la cuerda: no resbala) · r(i, u): radio (número o función)
//   denso(L, n): n + 1 puntos a pasos IGUALES por una curva suave que pasa por los puntos L · largo(P) · matCuerda(THREE, {…}): camisa trenzada con sus testigos
const TAU = Math.PI * 2;
export class Tubo {
  constructor(THREE, { n = 120, nr = 10, r = 0.008, mat, tapa = true, sombra = true } = {}) {
    this.THREE = THREE; this.n = n; this.nr = nr; this.r = r; const N = n + 1 + (tapa ? 6 : 0), W = nr + 1; this.tapa = tapa; this.N = N; this.pos = new Float32Array(N * W * 3); this.nor = new Float32Array(N * W * 3); this.uv = new Float32Array(N * W * 2); const ix = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < nr; j++) { const a = i * W + j, c = a + W; ix.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
    this.cs = Array.from({ length: W }, (_, j) => [Math.cos(j / nr * TAU), Math.sin(j / nr * TAU), j / nr]); this.o = new THREE.Mesh(g, mat); this.o.frustumCulled = false; this.o.castShadow = sombra; this.o.receiveShadow = true;
  }
  pon(P, { v0 = 0, r = this.r, giro = 0 } = {}) {
    const { n, nr, pos, nor, uv, cs } = this, W = nr + 1, m = P.length, R = typeof r === 'function' ? r : () => r, q = (i, k) => P[Math.min(m - 1, Math.max(0, i))].getComponent(k); let ux = 0, uy = 0, uz = 0, px = 0, py = 0, pz = 0, L = v0, k = 0; const c = this.tapa ? 3 : 0;
    const anillo = (x, y, z, tx, ty, tz, rr, nt, l) => { const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux, f = 1 / Math.hypot(1, nt); for (let j = 0; j <= nr; j++) { const a = cs[j][0], b = cs[j][1], nx = ux * a + vx * b, ny = uy * a + vy * b, nz = uz * a + vz * b, o = (k * W + j) * 3; pos[o] = x + nx * rr; pos[o + 1] = y + ny * rr; pos[o + 2] = z + nz * rr; nor[o] = (nx + tx * nt) * f; nor[o + 1] = (ny + ty * nt) * f; nor[o + 2] = (nz + tz * nt) * f; const e = (k * W + j) * 2; uv[e] = cs[j][2] + giro; uv[e + 1] = l; } k++; };
    for (let i = 0; i <= n; i++) { const f = i / n * (m - 1), a = Math.min(m - 2, Math.floor(f)), w = f - a, x = q(a, 0) + (q(a + 1, 0) - q(a, 0)) * w, y = q(a, 1) + (q(a + 1, 1) - q(a, 1)) * w, z = q(a, 2) + (q(a + 1, 2) - q(a, 2)) * w; const i0 = w < 0.5 ? a - 1 : a, i1 = w < 0.5 ? a + 1 : a + 2; let tx = q(i1, 0) - q(i0, 0), ty = q(i1, 1) - q(i0, 1), tz = q(i1, 2) - q(i0, 2), l = Math.hypot(tx, ty, tz) || 1e-9; tx /= l; ty /= l; tz /= l;
      if (i === 0) { const h = Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0]; ux = h[0]; uy = h[1]; uz = h[2]; } else L += Math.hypot(x - px, y - py, z - pz);
      const d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; l = Math.hypot(ux, uy, uz) || 1e-9; ux /= l; uy /= l; uz /= l; px = x; py = y; pz = z; const rr = R(i, i / n);
      if (i === 0 && c) for (const e of [1.50, 1.0, 0.5]) anillo(x - tx * rr * 0.75 * Math.sin(e), y - ty * rr * 0.75 * Math.sin(e), z - tz * rr * 0.75 * Math.sin(e), tx, ty, tz, rr * Math.cos(e), -Math.tan(e) * 0.8, L - rr * e);
      anillo(x, y, z, tx, ty, tz, rr, 0, L);
      if (i === n && c) for (const e of [0.5, 1.0, 1.50]) anillo(x + tx * rr * 0.75 * Math.sin(e), y + ty * rr * 0.75 * Math.sin(e), z + tz * rr * 0.75 * Math.sin(e), tx, ty, tz, rr * Math.cos(e), Math.tan(e) * 0.8, L + rr * e); }
    const G = this.g.attributes; G.position.needsUpdate = G.normal.needsUpdate = G.uv.needsUpdate = true; this.fin = L; return this;
  }
}
export const largo = P => { let L = 0; for (let i = 1; i < P.length; i++) L += P[i].distanceTo(P[i - 1]); return L; };
// a pasos iguales por una poligonal densa
export function iguala(P, n) { const A = [0]; for (let i = 1; i < P.length; i++) A.push(A[i - 1] + P[i].distanceTo(P[i - 1])); const L = A[A.length - 1], o = []; let j = 0; for (let i = 0; i <= n; i++) { const s = L * i / n; while (j < P.length - 2 && A[j + 1] < s) j++; const d = A[j + 1] - A[j] || 1; o.push(P[j].clone().lerp(P[j + 1], Math.min(1, Math.max(0, (s - A[j]) / d)))); } return o; }
export function denso(THREE, L, n, cierra = false) { const c = new THREE.CatmullRomCurve3(L, cierra, 'centripetal'), P = []; const m = Math.max(n, (L.length - 1) * 10); for (let i = 0; i <= m; i++) P.push(c.getPoint(i / m)); return iguala(P, n); }

// ------------------------------------------------------------------ LA CAMISA: 32 cabos trenzados dos a dos, con dos testigos. Color y relieve en un lienzo que se repite: 1 vuelta × «paso» metros
const HE = {};
export function trenza(THREE, { base = [232, 84, 14], osc = [150, 44, 6], test = [22, 20, 20], cabos = 16, testigos = [3, 11] } = {}) {
  const k = [base, osc, test, cabos, testigos].join('|'); if (HE[k]) return HE[k]; const N = 256, h = new Float32Array(N * N), d = new Uint8ClampedArray(N * N * 4), n = new Uint8ClampedArray(N * N * 4), rn = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  // coordenadas de la trenza: a, los cabos que suben a derechas; b, los que suben a izquierdas. Quién va encima: (ia + ib) / 2 par o impar (dos por encima, dos por debajo)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (x + y) / N * cabos, b = (x - y) / N * cabos + cabos * 4, ia = Math.floor(a), ib = Math.floor(b), sube = (((ia + ib) >> 1) & 1) === 0, f = sube ? a - ia : b - ib, g = sube ? b - ib : a - ia, id = sube ? ia % cabos : (ib % cabos) + 100, lo = Math.sin(Math.PI * f), lar = Math.sin(Math.PI * (0.12 + 0.76 * (((sube ? ib - ia : ia + ib) & 1) ? 0.5 * g : 0.5 + 0.5 * g))); const H = Math.pow(lo, 0.55) * (0.55 + 0.45 * lar), i = y * N + x; h[i] = H;
    const ts = testigos.includes(id % 100) , fib = 0.86 + 0.20 * rn(Math.floor((sube ? b : a) * 9) + id * 17) + 0.10 * (rn(x * 3 + y * 911) - 0.5), c = ts ? test : base; for (let q = 0; q < 3; q++) d[i * 4 + q] = (osc[q] * (ts ? 0.12 : 1) + (c[q] - osc[q] * (ts ? 0.12 : 1)) * Math.min(1, 0.10 + 1.0 * H)) * fib; d[i * 4 + 3] = 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (a, b) => h[((b + N) % N) * N + (a + N) % N], dx = (q(x + 1, y) - q(x - 1, y)) * 2.6, dy = (q(x, y + 1) - q(x, y - 1)) * 2.6, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; n[i] = (-dx / l * 0.5 + 0.5) * 255; n[i + 1] = (-dy / l * 0.5 + 0.5) * 255; n[i + 2] = (1 / l * 0.5 + 0.5) * 255; n[i + 3] = 255; }
  const te = (D, srgb) => { const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').putImageData(new ImageData(D, N, N), 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }; return HE[k] = [te(d, true), te(n)];
}
// la cuerda: color y relieve de la trenza (uv en metros a lo largo) y la RETENIDA blanca de la punta: los últimos «ret» metros desde v = 0
export function matCuerda(THREE, { r = 0.008, colores, retenida = 0, fin = 0, sucio = 0.25 } = {}) {
  const [c, n] = trenza(THREE, colores), m = new THREE.MeshStandardMaterial({ map: c, normalMap: n, roughness: 0.86, normalScale: new THREE.Vector2(0.9, 0.9) }), paso = TAU * r; m.userData.uR = { value: retenida }; m.userData.uF = { value: fin };
  m.onBeforeCompile = s => { s.uniforms.uR = m.userData.uR; s.uniforms.uF = m.userData.uF;
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMt = uv.y; vMapUv = vec2(uv.x, uv.y / ${paso.toFixed(5)}); vNormalMapUv = vMapUv;`).replace('#include <common>', '#include <common>\nvarying float vMt;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMt; uniform float uR, uF; float gRet = 0.0;').replace('#include <map_fragment>', `#include <map_fragment>
      { float a = smoothstep(uR + 0.0008, uR - 0.0008, vMt) * step(1e-5, uR), b = smoothstep(uF - uR - 0.0008, uF - uR + 0.0008, vMt) * step(1e-5, uF); gRet = max(a, b); float an = 0.5 + 0.5 * sin(vMt * 6283.0 / 1.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.79, 0.75) * (0.72 + 0.28 * an), gRet); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, gRet);'); };
  m.customProgramCacheKey = () => 'cuerda' + paso.toFixed(5); return m;
}
