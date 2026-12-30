// LA CAÍDA DE LA CUERDA, calculada UNA vez y guardada en web/cuerda_cae.json. La escena solo lee la tabla: sigue siendo función pura de t.
// El montón y lo que cuelga: física (trozos de 25 mm con su longitud fija, suelo, canto, pared, roce y la bota que lo empuja). Las eses: la cuerda corre por su propio camino, como una culebra (así corre de verdad por un suelo áspero), y el camino se va estirando.
//   node hornea_cuerda.mjs [x y z de la anilla de su pecho]      Hay que repetirla si cambian ESES, MONTON o la bota (sitios.js, estado.js): la escena avisa.  Los tiempos van contados desde TB.empuja, con los hitos de HITOS (la escena los estira a los de la voz)
import * as THREE from './web/node_modules/three/build/three.module.js';
import { writeFileSync, readFileSync } from 'fs';
import { iguala, largo, denso } from './web/tubo.js';
import { RC, PALMO, MONTON, ESES } from './web/sitios.js';
import { makeEstado, tiemposDe } from './web/estado.js';
if (process.env.VUELTAS) globalThis.VUELTAS_PRUEBA = Number(process.env.VUELTAS); const { reposo } = await import('./web/cuerda_forma.js');
const aqui = new URL('.', import.meta.url).pathname, lee = f => JSON.parse(readFileSync(aqui + f)), a = process.argv.slice(2).map(Number), AN = new THREE.Vector3(...(a.length >= 3 ? a : [0.255, 0.545, -0.045]));
const S = makeEstado(tiemposDe(lee('tiempos.json'), lee('video.json'))), E0 = S.TB.empuja, PASO = 0.025, FPS = 60, SUB = 16, dt = 1 / (FPS * SUB), CA = 0.035, ANTES = 0.10, DURA = 3.2, MU = 0.45, HITOS = { cae: 0.34, punta: 0.64, clava: 1.34 };
const cl = (x, p = 0, q = 1) => Math.min(q, Math.max(p, x)), sm = (p, q, x) => { const k = cl((x - p) / (q - p)); return k * k * (3 - 2 * k); };
const ESE2 = [[1.262, -0.268], [1.230, -0.308], [1.224, -0.350], [1.240, -0.392], [1.262, -0.424], [1.256, -0.452], [1.222, -0.464], [1.180, -0.456], [1.142, -0.430], [1.110, -0.390], [1.086, -0.346], [1.068, -0.304], [1.058, -0.264]];      // las eses, medio estiradas
const P0 = reposo(THREE, AN), LT = largo(P0), NP = Math.round(LT / PASO), H = LT / NP, Q0 = iguala(P0, NP), n = NP + 1, x = new Float64Array(n * 3), v = new Float64Array(n * 3), o = new Float64Array(n * 3), piso = new Float64Array(n), X0 = new Float64Array(n * 3), tabla = [];
Q0.forEach((q, i) => { x.set([q.x, q.y, q.z], i * 3); X0.set([q.x, q.y, q.z], i * 3); piso[i] = Math.max(RC, q.y); });
// el camino de las eses en el instante te: { L (hasta dónde manda), q(s) }
const NC = 240, camino = te => { const m = sm(HITOS.cae - 0.14, HITOS.punta + 0.16, te), P = denso(THREE, ESES.map(([X, Z], i) => new THREE.Vector3(X + (ESE2[i][0] - X) * m, RC, Z + (ESE2[i][1] - Z) * m)), NC), L = largo(P), k = L * (1 - 0.07); return { L: k, T: L, q: s => { const f = cl(s / L) * NC, i = Math.min(NC - 1, Math.floor(f)); return [P[i].x + (P[i + 1].x - P[i].x) * (f - i), P[i].z + (P[i + 1].z - P[i].z) * (f - i)]; } }; };
const s0 = (te, T) => (T + 0.02) * Math.pow(cl((te - HITOS.punta) / (HITOS.clava - 0.05 - HITOS.punta)), 1.75);
let clavada = -1, pt = null, cam = 0, vp = 0, ant = [x[0], x[2]], nK = 0; const vel = [];
for (let f = 0; f < DURA * FPS; f++) {
  tabla.push(Float32Array.from(x)); const te = f / FPS - ANTES; { const d = Math.hypot(x[0] - ant[0], x[2] - ant[1]); cam += d; if (clavada < 0) { vp = Math.max(vp, d * FPS); if (te > HITOS.punta) vel.push((d * FPS).toFixed(1)); } ant = [x[0], x[2]]; }
  if (clavada < 0 && te > 0.8 && x[2] > PALMO[1]) { clavada = f; pt = [x[0], RC, x[2]]; }
  for (let s = 0; s < SUB; s++) {
    const tt = te + (s + 1) * dt, b = S.bota(E0 + tt), ya = b.yaw * Math.PI / 180, tb = [0.02, 0.10].map(k => [b.A[0] + k * Math.sin(ya), b.A[1] - 0.05, b.A[2] + k * Math.cos(ya)]), C = camino(tt), sP = s0(tt, C.T);
    nK = 0; while (nK < n && sP + nK * H < C.L && clavada < 0) nK++;                                 // los que van por el camino
    for (let i = 0; i < n; i++) { const q = i * 3; o[q] = x[q]; o[q + 1] = x[q + 1]; o[q + 2] = x[q + 2]; v[q + 1] -= 9.81 * dt; const am = 1 - 0.5 * dt; for (let c = 0; c < 3; c++) { v[q + c] *= am; x[q + c] += v[q + c] * dt; } }
    const fija = () => { const e = (n - 1) * 3; x[e] = AN.x; x[e + 1] = AN.y; x[e + 2] = AN.z; if (clavada >= 0) { x[0] = pt[0]; x[1] = pt[1]; x[2] = pt[2]; } for (let i = 0; i < nK; i++) { const [X, Z] = C.q(sP + i * H); x[i * 3] = X; x[i * 3 + 1] = piso[i] + (RC - piso[i]) * sm(0, 0.1, sP); x[i * 3 + 2] = Z; } };
    const par = (i, j, d, k) => { const p = i * 3, q = j * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], l = Math.hypot(dx, dy, dz) || 1e-9, wi = i < nK || (i === 0 && clavada >= 0) ? 0 : 1, wj = j === n - 1 ? 0 : 1, e = (l - d) / l * k / Math.max(1, wi + wj); x[p] += dx * e * wi; x[p + 1] += dy * e * wi; x[p + 2] += dz * e * wi; x[q] -= dx * e * wj; x[q + 1] -= dy * e * wj; x[q + 2] -= dz * e * wj; };
    const i0 = Math.max(0, nK - 1); fija();
    for (let it = 0; it < 24; it++) { if (it % 2) for (let i = i0; i < n - 1; i++) par(i, i + 1, H, 1); else for (let i = n - 2; i >= i0; i--) par(i, i + 1, H, 1);
      if (it % 4 === 0) for (let i = i0; i < n - 3; i++) { const p = i * 3, q = p + 9; if (Math.hypot(x[q] - x[p], x[q + 1] - x[p + 1], x[q + 2] - x[p + 2]) < H * 2.4) par(i, i + 3, H * 2.4, 0.22); }      // no se dobla en pico
      for (let i = nK; i < n; i++) { const q = i * 3, mv = Math.hypot(x[q] - X0[q], x[q + 2] - X0[q + 2]), k = Math.min(1, mv / 0.12), pi = piso[i] + (RC - piso[i]) * k;
        if (x[q + 2] < -CA) { if (x[q + 1] < pi) x[q + 1] = pi; } else if (x[q + 1] > -CA) { const dy = x[q + 1] + CA, dz = x[q + 2] + CA, l = Math.hypot(dy, dz), rr = CA + RC; if (l < rr && l > 1e-6) { x[q + 1] = -CA + dy / l * rr; x[q + 2] = -CA + dz / l * rr; } } else if (x[q + 2] < RC) x[q + 2] = RC;
        if (te > -0.1 && te < 0.8) for (const B of tb) { const dx = x[q] - B[0], dy = x[q + 1] - B[1], dz = x[q + 2] - B[2], l = Math.hypot(dx, dy * 0.75, dz), rr = 0.066; if (l < rr && l > 1e-6) { const g = rr / l; x[q] = B[0] + dx * g; x[q + 2] = B[2] + dz * g; } } }
      if (clavada >= 0) { x[0] = pt[0]; x[1] = pt[1]; x[2] = pt[2]; } }
    for (let i = 0; i < n; i++) { const q = i * 3; for (let c = 0; c < 3; c++) v[q + c] = (x[q + c] - o[q + c]) / dt; const suelo = x[q + 2] < -CA && x[q + 1] < RC + 0.03, canto = x[q + 2] >= -CA - 0.01 && x[q + 1] > -CA && Math.hypot(x[q + 1] + CA, x[q + 2] + CA) < CA + RC + 0.003; if (i >= nK && (suelo || canto)) { const w = Math.hypot(v[q], v[q + 2]) || 1e-9, g = Math.max(0, w - MU * 9.81 * dt) / w; v[q] *= g; v[q + 2] *= g; } if (x[q + 1] < -CA) for (let c = 0; c < 3; c++) v[q + c] *= 1 - (x[q + 2] < RC + 0.003 ? 1.4 : 0.35) * dt; const w3 = Math.hypot(v[q], v[q + 1], v[q + 2]); if (w3 > 14) for (let c = 0; c < 3; c++) v[q + c] *= 14 / w3; }
  }
}
const llega = clavada / FPS - ANTES, D = new Int16Array(tabla.length * n * 3); tabla.forEach((t, f) => t.forEach((q, i) => { D[f * n * 3 + i] = Math.max(-32000, Math.min(32000, Math.round(q * 4000))); }));      // cuartos de milímetro (hasta 8 m)
let es = 0, tf = 0; tabla.forEach((t, f) => { let l = 0; for (let i = 0; i < NP; i++) l += Math.hypot(t[i * 3] - t[i * 3 + 3], t[i * 3 + 1] - t[i * 3 + 4], t[i * 3 + 2] - t[i * 3 + 5]); const e = Math.abs(l / LT - 1); if (e > es) { es = e; tf = f / FPS - ANTES; } });
let fondo = 0; tabla.forEach(t => { for (let i = 0; i < n; i++) fondo = Math.min(fondo, t[i * 3 + 1]); });
console.log(`cuerda ${LT.toFixed(2)} m, ${NP} trozos · la punta llega al palmo a +${llega.toFixed(2)} s (${cam.toFixed(2)} m, hasta ${vp.toFixed(1)} m/s) en ${pt?.map(q => q.toFixed(3))} · se estira como mucho ${(es * 100).toFixed(2)} % (en +${tf.toFixed(2)}) · cuelga hasta ${fondo.toFixed(2)} m · en la escena: cae +${(S.TB.cae - E0).toFixed(2)}, punta +${(S.TB.punta - E0).toFixed(2)}, clava +${(S.TB.clava - E0).toFixed(2)}\n  velocidad de la punta (m/s) por fotograma: ${vel.join(' ')}`);
if (!process.env.PRUEBA) { writeFileSync(aqui + 'web/cuerda_cae.json', JSON.stringify({ an: AN.toArray(), n, L: LT, fps: FPS, antes: ANTES, hitos: { ...HITOS, clava: llega }, punta: pt, firma: JSON.stringify([ESES, MONTON, +LT.toFixed(3)]), datos: Buffer.from(D.buffer).toString('base64') })); console.log('guardado', (D.byteLength / 1e6).toFixed(2), 'MB'); }
