// LA CUERDA, una sola en todo el vídeo: suelta en eses → se cae el montón y la punta sale disparada → la clava un guante → en las manos de la veterana: U (seno), bucle (gaza), retorcida (coca) → atada y ¡clac! en los seguros → el firme, tenso, pared abajo.
//   const K = await makeCuerda(THREE, R, ctx) → { G, set(t), ancla('punta' | 'medio' | 'nudo' | 'mosqueton'…, t) }
// La CAÍDA es física de verdad (200 trozos, choque con el suelo, el canto, la pared y su bota), calculada UNA vez al cargar y con el azar quieto: luego solo se lee la tabla, así que sigue siendo función pura de t. La longitud no cambia nunca.
import { cl, mx, sm, kf } from './estado.js';
import { Tubo, denso, iguala, largo, matCuerda } from './tubo.js';
import { makeSaca, makeMosqueton, nudoOcho } from './cosas.js';
import { RC, MONTON, ESES, SEGURO, CAE, PALMO, SACA, NOVATO } from './sitios.js';
const TAU = Math.PI * 2, PASO = 0.025;
export async function makeCuerda(THREE, R, ctx) {
  const { S, T, M } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(); G.name = 'cuerda';
  const mat = matCuerda(THREE, { r: RC, retenida: 0.036, colores: { base: [236, 86, 14], osc: [140, 40, 6], test: [22, 20, 20] } }), T0 = new Tubo(THREE, { n: 760, nr: 9, r: RC, mat }); G.add(T0.o);
  // ------------------------------------------------ la saca, el mosquetón de los seguros y el nudo de su pecho
  const saca = makeSaca(THREE, R, SACA); G.add(saca.G); const MO = makeMosqueton(THREE, { esc: 1.15 }), dM = V(SEGURO.hacia[0], 0, SEGURO.hacia[1]).normalize(), lM = V(-dM.z, 0, dM.x); G.add(MO.G); MO.G.position.set(SEGURO.x, 0.0085, SEGURO.z); MO.G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(dM, V(0, 1, 0)), dM, V(0, 1, 0)));
  const matN = matCuerda(THREE, { r: RC, retenida: 0, colores: { base: [236, 86, 14], osc: [140, 40, 6], test: [22, 20, 20] } }), OC = nudoOcho(THREE, matN, RC, { esc: 0.86 }); G.add(OC); void lM;
  // ================================================================ EN REPOSO: de la punta a la anilla del pecho
  const anilla0 = () => (M.novato && M.novato.anilla ? M.novato.anilla() : V(0.24, 0.52, -0.02));
  function reposo(an) {
    const L = ESES.map(([x, z], i) => V(x, RC + (i === 11 ? 0.004 : 0) + (i === 12 ? 0.010 : 0), z)), N = 3.4, r = MONTON.r;      // …y el montón: vueltas cada vez más altas
    for (let i = 0; i <= N * 14; i++) { const u = i / (N * 14), a = -1.05 + u * N * TAU, k = r * (1.02 - 0.30 * u + 0.10 * Math.sin(a * 1.31 + 1)); L.push(V(MONTON.x + 0.012 * Math.sin(u * 9) + k * Math.cos(a), RC + 0.012 + u * 0.055 + 0.006 * Math.sin(a * 2.3), MONTON.z + 0.010 * Math.cos(u * 7) + k * Math.sin(a) * 0.88)); }
    L.push(V(0.80, 0.045, -0.075), V(0.66, RC + 0.002, -0.040), V(0.50, RC + 0.004, -0.055), V(0.40, 0.060, -0.075)); const p = V(0.40, 0.060, -0.075); L.push(p.clone().lerp(an, 0.35).add(V(0.035, -0.03, 0.01)), p.clone().lerp(an, 0.75).add(V(0.018, -0.01, 0.005)), an.clone());
    return denso(THREE, L, 1400);
  }
  // ================================================================ LA CAÍDA (física): desde que la bota toca el montón hasta un poco después de que la clave el guante
  const AN = anilla0(), P0 = reposo(AN), LT = largo(P0), NP = Math.round(LT / PASO), Q0 = iguala(P0, NP), H = LT / NP, FPS = 120, tabla = []; let tLlega = null;
  function simula(tEmp) {
    const n = NP + 1, x = new Float64Array(n * 3), v = new Float64Array(n * 3), o = new Float64Array(n * 3), piso = new Float64Array(n), X0 = new Float64Array(n * 3), sub = 10, dt = 1 / (FPS * sub), CA = 0.035; Q0.forEach((q, i) => { x.set([q.x, q.y, q.z], i * 3); X0.set([q.x, q.y, q.z], i * 3); piso[i] = q.y; }); const iA = Math.round(NP - 0.62 / H); void iA;
    let clavada = -1; const tT = CAE; void tT;
    for (let f = 0; f < 2.6 * FPS; f++) {
      tabla.push(Float32Array.from(x)); const te = f / FPS;
      if (tLlega === null && x[2] > PALMO[1]) { tLlega = te; clavada = f; }
      for (let s = 0; s < sub; s++) {
        const b = S.bota(tEmp + te + s * dt), bx = b.A[0] + 0.07 * Math.sin(b.yaw * Math.PI / 180), bz = b.A[2] + 0.07 * Math.cos(b.yaw * Math.PI / 180), by = b.A[1] - 0.05;
        for (let i = 0; i < n; i++) { const a = i * 3; o[a] = x[a]; o[a + 1] = x[a + 1]; o[a + 2] = x[a + 2]; v[a + 1] -= 9.81 * dt; const am = 1 - 0.55 * dt; for (let c = 0; c < 3; c++) { v[a + c] *= am; x[a + c] += v[a + c] * dt; } }
        const fija = () => { x[(n - 1) * 3] = AN.x; x[(n - 1) * 3 + 1] = AN.y; x[(n - 1) * 3 + 2] = AN.z; if (clavada >= 0) { x[0] = tabla[clavada][0]; x[1] = RC; x[2] = tabla[clavada][2]; } };
        for (let it = 0; it < 14; it++) { fija();
          const par = (i, j, d, k) => { const a = i * 3, b2 = j * 3, dx = x[b2] - x[a], dy = x[b2 + 1] - x[a + 1], dz = x[b2 + 2] - x[a + 2], l = Math.hypot(dx, dy, dz) || 1e-9, e = (l - d) / l * 0.5 * k; x[a] += dx * e; x[a + 1] += dy * e; x[a + 2] += dz * e; x[b2] -= dx * e; x[b2 + 1] -= dy * e; x[b2 + 2] -= dz * e; };
          if (it % 2) for (let i = 0; i < n - 1; i++) par(i, i + 1, H, 1); else for (let i = n - 2; i >= 0; i--) par(i, i + 1, H, 1);
          if (it % 3 === 0) for (let i = 0; i < n - 3; i++) { const a = i * 3, b2 = (i + 3) * 3, l = Math.hypot(x[b2] - x[a], x[b2 + 1] - x[a + 1], x[b2 + 2] - x[a + 2]); if (l < H * 2.35) par(i, i + 3, H * 2.35, 0.25); }      // no se dobla en pico
          for (let i = 0; i < n; i++) { const a = i * 3; // suelo (con el sitio que ocupa lo que tiene debajo mientras no se mueva), canto redondo y pared
            const mv = Math.hypot(x[a] - X0[a], x[a + 2] - X0[a + 2]), pi = mx(piso[i], RC, cl(mv / 0.10)); if (x[a + 2] < -CA) { if (x[a + 1] < pi) x[a + 1] = pi; } else if (x[a + 1] > -CA) { const dy = x[a + 1] + CA, dz = x[a + 2] + CA, l = Math.hypot(dy, dz), rr = CA + RC; if (l < rr && l > 1e-6) { x[a + 1] = -CA + dy / l * rr; x[a + 2] = -CA + dz / l * rr; } } else if (x[a + 2] < RC) x[a + 2] = RC;
            { const dx = x[a] - bx, dy = x[a + 1] - by, dz = x[a + 2] - bz, l = Math.hypot(dx, dy * 0.8, dz), rr = 0.105; if (l < rr && l > 1e-6 && tEmp + te > TB.empuja - 0.2) { const k = rr / l; x[a] = bx + dx * k; x[a + 2] = bz + dz * k; } } } }
        fija(); for (let i = 0; i < n; i++) { const a = i * 3; for (let c = 0; c < 3; c++) v[a + c] = (x[a + c] - o[a + c]) / dt; const apoya = (x[a + 2] < -CA && x[a + 1] < RC + 0.004) || (x[a + 2] >= -CA - 0.01 && x[a + 1] > -CA && Math.hypot(x[a + 1] + CA, x[a + 2] + CA) < CA + RC + 0.003); if (apoya) { const w = Math.hypot(v[a], v[a + 2]) || 1e-9, q = Math.max(0, w - 0.42 * 9.81 * dt * 1.0) / w; v[a] *= q; v[a + 2] *= q; } if (x[a + 1] < -CA && x[a + 2] < RC + 0.003) { v[a] *= 1 - 1.2 * dt; } }
      }
    }
  }
  const DUR = simula(TB.empuja - 0.05); void DUR;
  console.log(`> cuerda: ${LT.toFixed(2)} m, ${NP} trozos; la punta llega al palmo ${tLlega === null ? '¡NO LLEGA!' : (tLlega - 0.05).toFixed(2) + ' s después de empujar'} (hay ${(TB.clava - TB.empuja).toFixed(2)})`);
  const lee = te => { const f = cl(te * FPS, 0, tabla.length - 1.001), i = Math.floor(f), w = f - i, A = tabla[i], B = tabla[i + 1], L = []; for (let j = 0; j <= NP; j++) L.push(V(mx(A[j * 3], B[j * 3], w), mx(A[j * 3 + 1], B[j * 3 + 1], w), mx(A[j * 3 + 2], B[j * 3 + 2], w))); return L; };
  const suave = L => denso(THREE, L, 760);
  let act = P0;
  function set(t) {
    const c = S.cuento(t), an = anilla0(); let L; if (c === null) { T0.o.visible = false; return; } T0.o.visible = true;
    if (c < TB.empuja - 0.05) L = reposo(an); else { const Q = lee(c - (TB.empuja - 0.05)), d = an.clone().sub(AN), m = Math.round(0.8 / H); for (let i = 0; i < m; i++) Q[NP - i].addScaledVector(d, 1 - i / m); L = suave(Q); }
    act = L; T0.pon(L); MO.abre(1);
    // el ocho, colgado de la anilla: la cuerda sale por debajo
    { const y = an.clone().sub(L[L.length - 30]).normalize().negate(), N3 = M.novato ? M.novato.frente() : V(1, 0, 0), x = V(0, 0, 0).crossVectors(y, N3).normalize(), z = V(0, 0, 0).crossVectors(x, y); OC.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); OC.position.copy(an).addScaledVector(y, 0.085); }
  }
  const ancla = (n, t) => (n === 'punta' ? act[0].clone() : null);
  return { G, set, ancla, tabla, simula };
}
