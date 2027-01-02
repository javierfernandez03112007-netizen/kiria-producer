// RUIDO horneado que se repite (256 × 256, con mipmaps): una lectura de textura en vez de muchas cuentas por píxel (en la CPU, mucho más barato).
//   R: manchas anchas (8 celdas, 4 octavas) · G: grano medio (32 celdas, 3 octavas) · B: chorretones (24 a lo ancho × 3 a lo alto) · A: motas sueltas
export function ruidoRGBA(THREE) {
  const N = 256, d = new Uint8Array(N * N * 4), h = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, su = f => f * f * (3 - 2 * f);
  const val = (u, v, cx, cy, k) => { const x = u * cx, y = v * cy, i = Math.floor(x), j = Math.floor(y), f = su(x - i), g = su(y - j), q = (a, b) => h(((a % cx) + cx) % cx, ((b % cy) + cy) % cy, k); return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  const fbm = (u, v, cx, cy, n, k) => { let s = 0, a = 0.5, t = 0; for (let o = 0; o < n; o++) { s += a * val(u, v, cx << o, cy << o, k + o * 7); t += a; a *= 0.5; } return s / t; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = (y * N + x) * 4; d[i] = 255 * fbm(u, v, 8, 8, 4, 1); d[i + 1] = 255 * fbm(u, v, 32, 32, 3, 30); d[i + 2] = 255 * (0.62 * fbm(u, v, 24, 3, 3, 60) + 0.38 * fbm(u, v, 64, 4, 2, 80)); const m = val(u, v, 48, 48, 90); d[i + 3] = 255 * Math.max(0, Math.min(1, (m - 0.72) / 0.12)); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let _T = null; export const ruidoTex = THREE => (_T ||= ruidoRGBA(THREE));
