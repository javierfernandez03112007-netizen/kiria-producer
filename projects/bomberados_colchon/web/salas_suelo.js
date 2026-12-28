// EL SUELO DE SERRÍN de su sala: mullido, rastrillado e INTACTO… menos LA SENDA: el camino apelmazado y oscuro de cientos de pisadas de bota, siempre por el mismo sitio, de la puerta a la esquina; en la esquina, el hueco limpio del maniquí sentado.
// Se calcula al cargar: un campo de alturas de 330 px/m (rastrillo, pisadas con su dibujo de suela, bordes amontonados) → malla con relieve + color + normales + oclusión. Devuelve { G, alto(x, z), gris } (alto: altura del serrín en ese punto)
import { h1, h2, sm, mx, cl, SALA, PUERTA, SENDA_ANCHO, LARGO_SENDA, senda, ESQUINA, MANIQUI, VETERANA } from './sitios.js';
const PX = 330, X0 = -1.95, X1 = 1.95, Z0 = -3.80, Z1 = 1.25;
export function makeSuelo(THREE) {
  const W = Math.round((X1 - X0) * PX), H = Math.round((Z1 - Z0) * PX), N = W * H, A = new Float32Array(N), G = new Float32Array(N), TN = new Float32Array(N).fill(1);      // altura (m) · gastado 0–1 · tono
  // ruido suave precocido (se repite cada 256 celdas)
  const RU = new Float32Array(65536); for (let i = 0; i < 65536; i++) RU[i] = h2(i & 255, i >> 8); const ru = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = (i + 1) & 255, c = (j & 255) << 8, d = ((j + 1) & 255) << 8; return (RU[c + a] * (1 - u) + RU[c + b] * u) * (1 - v) + (RU[d + a] * (1 - u) + RU[d + b] * u) * v; };
  // distancia a la senda, en una rejilla gruesa
  const Q = Array.from({ length: 90 }, (_, i) => senda(i / 89)), C = 6, cw = Math.ceil(W / C) + 2, ch = Math.ceil(H / C) + 2, D = new Float32Array(cw * ch); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const x = X0 + i * C / PX, z = Z0 + j * C / PX; let m = 1e9; for (const q of Q) { const d = (x - q.x) ** 2 + (z - q.z) ** 2; if (d < m) m = d; } D[j * cw + i] = Math.sqrt(m); }
  const dist = (i, j) => { const a = i / C, b = j / C, m = a | 0, n = b | 0, u = a - m, v = b - n, k = n * cw + m; return (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + cw] * (1 - u) + D[k + cw + 1] * u) * v; };
  // el maniquí sentado, visto desde arriba (en sus ejes: z hacia los pies): distancia con signo a su silueta
  const cap = (x, z, ax, az, bx, bz, r) => { const dx = bx - ax, dz = bz - az, k = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - k * dx, z - az - k * dz) - r; }, sil = (x, z) => Math.min(cap(x, z, -0.10, -0.08, 0.10, -0.08, 0.17), cap(x, z, -0.10, 0, -0.14, 0.74, 0.092), cap(x, z, 0.10, 0, 0.14, 0.74, 0.092), cap(x, z, -0.15, 0.80, -0.19, 0.86, 0.075), cap(x, z, 0.15, 0.80, 0.19, 0.86, 0.075));
  const loc = (s, x, z) => { const a = s.yaw * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), dx = x - s.x, dz = z - s.z; return [dx * c - dz * n, dx * n + dz * c]; };
  const V = VETERANA.dentro, bz = (z, k) => sm(k, k - 0.12, z);
  // 1 · el serrín, rastrillado a pasadas (surcos cada 2,9 cm)
  const base = new Float32Array(N);
  for (let j = 0; j < H; j++) { const z = Z0 + j / PX; for (let i = 0; i < W; i++) {
    const x = X0 + i / PX, k = j * W + i, d = dist(i, j), n1 = ru(x * 2.1 + 9, z * 2.1), n2 = ru(x * 7 + 3, z * 7), n3 = ru(x * 26, z * 26), n4 = ru(x * 88, z * 88);
    const b = x * 0.985 + z * 0.17 + 0.10 * (ru(x * 0.9, z * 0.9 + 40) - 0.5) * 2, p = Math.floor(b / 0.58), l = (b / 0.58 - p) - 0.5, inc = (h1(p + 20) - 0.5) * 0.16, s = Math.sin((b + inc * z + 0.012 * (n2 - 0.5)) * 6.2832 / 0.029);
    let a = 0.013 + 0.008 * (n1 - 0.5) + 0.004 * (n2 - 0.5) + 0.0030 * (n3 - 0.5) + 0.0022 * (n4 - 0.5) + 0.0030 * s * (0.55 + 0.45 * n1) + 0.006 * Math.exp(-(((Math.abs(l) - 0.5) / 0.035) ** 2));
    const pa = Math.min(x - X0, X1 - x, z - Z0 + 0.02); a += 0.016 * Math.exp(-pa / 0.05) * (0.6 + 0.8 * n2);                      // contra los paneles, amontonado
    const [mx1, mz1] = loc(MANIQUI, x, z), dm = sil(mx1, mz1); a = mx(a, 0.004, sm(0.03, -0.05, dm)); a += 0.007 * Math.exp(-(((dm - 0.03) / 0.03) ** 2));                  // debajo del de hoy, hundido por su peso
    a = mx(a, 0.007, 0.75 * sm(0.34, 0.16, Math.hypot(x - V.x, z - V.z)));
    // la senda: apelmazada, con los bordes amontonados
    const an = SENDA_ANCHO / 2, e = 0.13 * (n2 - 0.5) + 0.06 * (n3 - 0.5), g = sm(an + 0.040, an - 0.075, d + e), bor = Math.exp(-(((d + e * 0.6 - an - 0.075) / 0.050) ** 2)); a += 0.024 * bor * (0.45 + 1.1 * n3 * (0.5 + n2)); a = mx(a, 0.0045 + 0.004 * (n2 - 0.5) + 0.0025 * (n3 - 0.5), g);
    A[k] = a; base[k] = a; G[k] = 0.90 * g + 0.10 * g * n1; TN[k] = 0.92 + 0.25 * (n2 - 0.5) + 0.25 * (n1 - 0.5);
  } }
  // 2 · las pisadas. Suela de 30 × 10,6 cm con tacos: el dibujo se queda marcado
  const an = u => (u > 0.02 ? 0.053 * Math.sqrt(Math.max(0, 1 - ((u - 0.045) / 0.108) ** 4)) : u > -0.05 ? mx(0.026, 0.051, Math.pow((u + 0.05) / 0.07, 0.7)) : 0.041 * Math.sqrt(Math.max(0, 1 - ((u + 0.095) / 0.058) ** 4)));
  function pisa(x, z, yaw, lado, o = {}) {
    const { hondo = 0.0015, gasto = 1, fuerza = 0.8, tono = 1, borde = 0.0 } = o, a = yaw * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), i0 = Math.max(0, Math.floor((x - 0.18 - X0) * PX)), i1 = Math.min(W - 1, Math.ceil((x + 0.18 - X0) * PX)), j0 = Math.max(0, Math.floor((z - 0.18 - Z0) * PX)), j1 = Math.min(H - 1, Math.ceil((z + 0.18 - Z0) * PX));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = X0 + i / PX - x, dz = Z0 + j / PX - z, u = dx * n + dz * c, v = (dx * c - dz * n) * lado + 0.10 * Math.max(0, u) * 0.6; if (u < -0.175 || u > 0.175) continue; const w = u < -0.153 || u > 0.153 ? 0 : an(u), sd = Math.max(Math.abs(v) - w, Math.abs(u) - 0.152), k = j * W + i, m = sm(0.003, -0.004, sd);
      if (borde && sd > 0) A[k] += borde * Math.exp(-(((sd - 0.010) / 0.009) ** 2)); if (m <= 0) continue;
      const taco = (u > 0.0 || u < -0.055) && Math.abs(v) > 0.006 ? sm(-0.25, 0.25, Math.sin((u + 0.35 * Math.abs(v)) * 6.2832 / 0.027)) : 0.55; A[k] = mx(A[k], hondo + 0.0034 * (1 - taco), m * fuerza); G[k] = Math.max(G[k], gasto * m); TN[k] = mx(TN[k], tono * (1.10 - 0.20 * taco), m * 0.85); }
  }
  for (let i = 0; i < 470; i++) {                                       // en la senda: ida y (menos) vuelta, unas encima de otras; algunas, un poco por fuera
    const r = k => h1(i * 5.77 + k * 13.1), q = senda(-0.02 + 1.04 * r(1)), ida = r(2) < 0.66, lado = r(10) < 0.5 ? 1 : -1, y = q.yaw + (ida ? 0 : 180) + (r(3) + r(11) - 1) * 44 + lado * (ida ? 7 : -7), f = (r(4) + r(5) + r(6) - 1.5) * 0.23 + lado * 0.085, a = q.yaw * Math.PI / 180, fuera = Math.abs(f) > 0.25;
    pisa(q.x + Math.cos(a) * f, q.z - Math.sin(a) * f, y, lado * (ida ? 1 : -1), { hondo: 0.0005 + 0.0045 * r(7), gasto: fuera ? 0.35 + 0.35 * r(12) : 0.80 + 0.2 * r(12), fuerza: 0.6 + 0.4 * r(8), tono: 0.62 + 0.95 * r(9) * r(9) + 0.25 * r(13), borde: 0.0024 });
  }
  for (let i = 0; i < 120; i++) { const r = k => h1(i * 3.91 + k * 17.7 + 5), a = r(1) * 6.2832, d = 0.36 * Math.sqrt(r(2)), x = -1.02 + d * Math.sin(a), z = -2.60 + d * Math.cos(a); if (x < X0 + 0.16 || z < Z0 + 0.16) continue; pisa(x, z, 212 + (r(3) - 0.5) * 150, i & 1 ? 1 : -1, { hondo: 0.001 + 0.003 * r(4), gasto: 0.80, fuerza: 0.7, tono: 0.72 + 0.5 * r(5), borde: 0.0016 }); }      // donde se paran, se agachan y lo cogen
  { const P = [[0.33, -1.17, 128], [0.76, -1.33, 126], [0.80, -1.66, 110], [1.04, -1.71, 10], [1.25, -1.70, -20]]; P.forEach(([x, z, y], i) => pisa(x, z, y, i & 1 ? 1 : -1, { hondo: 0.003, gasto: 0.42, fuerza: 0.9, tono: 1.05, borde: 0.004 })); }      // las de la veterana, y ni una más
  // 3 · el hueco limpio del maniquí de siempre: el suelo de debajo, a la vista, con el serrín empujado alrededor
  const HU = new Float32Array(N); { const R = 1.15; for (let j = 0; j < Math.min(H, (ESQUINA.z + R - Z0) * PX); j++) for (let i = 0; i < Math.min(W, (ESQUINA.x + R - X0) * PX); i++) { const x = X0 + i / PX, z = Z0 + j / PX, [a, b] = loc(ESQUINA, x, z), n3 = ru(x * 26, z * 26), d = sil(a, b) + 0.022 * (n3 - 0.5), k = j * W + i, m = sm(0.008, -0.012, d); A[k] += 0.017 * Math.exp(-(((d - 0.045) / 0.032) ** 2)) * (0.5 + n3) * (1 - 0.6 * G[k]); A[k] = mx(A[k], 0.0002, m); HU[k] = m; } }
  // 4 · alturas suavizadas (para la oclusión y para la malla)
  const caja = (src, r) => { const a = new Float32Array(N), b = new Float32Array(N), f = 1 / (2 * r + 1); for (let j = 0; j < H; j++) { let s = 0; const o = j * W; for (let i = -r; i <= r; i++) s += src[o + cl(i, 0, W - 1)]; for (let i = 0; i < W; i++) { a[o + i] = s * f; s += src[o + Math.min(W - 1, i + r + 1)] - src[o + Math.max(0, i - r)]; } } for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j <= r; j++) s += a[cl(j, 0, H - 1) * W + i]; for (let j = 0; j < H; j++) { b[j * W + i] = s * f; s += a[Math.min(H - 1, j + r + 1) * W + i] - a[Math.max(0, j - r) * W + i]; } } return b; };
  const S1 = caja(A, 4), S2 = caja(A, 12);
  // 5 · color (sRGB) con su alfa (fuera de la sala el serrín arrastrado se deshace sobre el patio) y normales
  const col = new Uint8Array(N * 4), nor = new Uint8Array(N * 4), CL = [0.480, 0.366, 0.222], OS = [0.098, 0.064, 0.038], HO = [0.215, 0.212, 0.205], lin = v => 255 * Math.pow(cl(v), 1 / 2.2);
  const FI = new Float32Array(65536); for (let i = 0; i < 65536; i++) FI[i] = h1(i * 1.37 + 0.11);
  for (let j = 0; j < H; j++) { const z = Z0 + j / PX; for (let i = 0; i < W; i++) {
    const k = j * W + i, q = k * 4, x = X0 + i / PX, f = FI[(i * 7 + j * 131 + (i >> 8) * 977) & 65535], v = f < 0.05 ? 0.66 : f > 0.93 ? 1.22 : 0.92 + 0.16 * f, g = G[k], hu = HU[k], ao = cl(1 + 34 * (A[k] - S1[k]) + 26 * (A[k] - S2[k]), 0.42, 1.30), n1 = ru(x * 1.3 + 70, z * 1.3 + 7), t = v * ao * (1 - hu) + hu * (0.86 + 0.28 * n1 + 0.10 * f);
    for (let c = 0; c < 3; c++) { const s = mx(CL[c] * (0.90 + 0.20 * n1), OS[c] * TN[k], Math.pow(g, 0.8)), m = mx(s, HO[c], hu * (f < 0.10 ? 0.35 : 1)); col[q + c] = lin(m * t); }
    const d = z > -0.12 ? dist(i, j) : 0, fu = z > 0 ? sm(1.12, 0.35, z + 0.25 * (ru(x * 9, z * 9) - 0.5)) : 1; const um = z < -0.02 + 0.10 * (ru(x * 5, 3) - 0.3) + 0.05 * (ru(x * 22, z * 22) - 0.5) ? 1 : 0; col[q + 3] = um && x > PUERTA.x0 && x < PUERTA.x1 ? 255 : 255 * cl(Math.max(sm(0.35, 0.75, g) * (0.35 + 0.65 * fu) * sm(0.95 + 0.14, 0.78, z), (f > 0.45 + 1.1 * sm(0.0, 0.5, z) + 0.9 * sm(0.30, 0.62, d) ? 0.55 : 0) * fu));
    const a = i ? k - 1 : k, b = i < W - 1 ? k + 1 : k, u = j ? k - W : k, w = j < H - 1 ? k + W : k, nx = -(A[b] - A[a]) * PX / 2, ny = -(A[w] - A[u]) * PX / 2, l = Math.hypot(nx, ny, 1); nor[q] = 127.5 + 127.5 * nx / l; nor[q + 1] = 127.5 + 127.5 * ny / l; nor[q + 2] = 127.5 + 127.5 / l; nor[q + 3] = 255;
  } }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t; }, map = tex(col, true), normalMap = tex(nor, false);
  const alto = (x, z) => S1[cl(Math.round((z - Z0) * PX), 0, H - 1) * W + cl(Math.round((x - X0) * PX), 0, W - 1)];
  // 6 · la malla: v crece hacia +z, así que la bitangente es +z y el verde del mapa va con el signo cambiado (T × B = −y)
  const malla = (x0, x1, z0, z1, paso, sube) => { const nx = Math.round((x1 - x0) / paso), nz = Math.round((z1 - z0) / paso), p = [], u = [], n = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = mx(x0, x1, i / nx), z = mx(z0, z1, j / nz); p.push(x, sube + alto(x, z), z); n.push(0, 1, 0); u.push((x - X0) / (X1 - X0), (z - Z0) / (Z1 - Z0)); if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; };
  const mat = o => new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.96, envMapIntensity: 1, ...o }), GR = new THREE.Group();
  const den = new THREE.Mesh(malla(X0, X1, SALA.zf, SALA.zi, 0.034, 0), mat({})), fue = new THREE.Mesh(malla(PUERTA.x0 - 0.35, PUERTA.x1 + 0.04, SALA.zi, Z1 - 0.01, 0.045, 0.002), mat({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); fue.renderOrder = -7; den.receiveShadow = fue.receiveShadow = true; den.name = 'serrin'; fue.name = 'serrin_fuera'; GR.add(den, fue);
  return { G: GR, alto, map, normalMap, uv: (x, z) => [(x - X0) / (X1 - X0), (z - Z0) / (Z1 - Z0)] };
}
// LA LÍNEA DORADA, pintada encima de la senda: galones que avanzan y la punta de flecha delante, con canto oscuro. set(k, a, avance en metros)
export function makeLinea(THREE) {
  const n = 90, MEDIO = 0.24, FIN = LARGO_SENDA - 0.20, p = [], q = [], ix = [], no = []; for (let i = 0; i <= n; i++) { const c = senda(i / n), a = c.yaw * Math.PI / 180, dx = Math.cos(a) * MEDIO, dz = -Math.sin(a) * MEDIO; p.push(c.x - dx, 0.013, c.z - dz, c.x + dx, 0.013, c.z + dz); no.push(0, 1, 0, 0, 1, 0); q.push(-MEDIO, i / n * LARGO_SENDA, MEDIO, i / n * LARGO_SENDA); if (i < n) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix);
  const U = { uL: { value: 0 }, uA: { value: 0 }, uF: { value: 0 } }, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL; varying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; uniform float uL, uA, uF;').replace('#include <map_fragment>', `
      float la = abs(vL.x), d = uL - vL.y, cab = min((d * 0.74 - la) * 0.80, 0.29 - d);
      float f = fract((vL.y + la * 0.85 - uF) / 0.27) * 0.27, ga = min(min(f, 0.205 - f) * 0.76, 0.088 - la), cu = min(ga, min(d - 0.315, vL.y - 0.02)), sd = max(cab, cu), w = max(fwidth(vL.x), fwidth(vL.y)) * 0.75 + 1e-4;
      float dentro = smoothstep(-w, w, sd), oro = smoothstep(-w, w, sd - 0.016); if (dentro * uA < 0.01) discard;
      diffuseColor = vec4(mix(vec3(0.055, 0.026, 0.006), vec3(0.95, 0.53, 0.055), oro), dentro * uA);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += oro * vec3(0.50, 0.255, 0.018);'); };
  const M = new THREE.Mesh(g, m); M.renderOrder = 6; M.receiveShadow = true; M.name = 'linea'; M.visible = false;
  return { M, set(k, a, av) { M.visible = a > 0.01; U.uL.value = k * FIN; U.uA.value = a; U.uF.value = av; } };
}
