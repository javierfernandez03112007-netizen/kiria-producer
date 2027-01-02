// lo mínimo que piden cuerpo, traje y cara (en los vídeos anteriores estaba en estado.js)
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, u] = K[i - 1], [b, v] = K[i], k = sm(a, b, t); return Array.isArray(u) ? u.map((x, j) => mx(x, v[j], k)) : mx(u, v, k); } return K[K.length - 1][1]; };
export const tramo = (t, a, b, da = 0.2, db = 0.3) => sm(a, a + da, t) * (1 - sm(b, b + db, t));
export const pega = (t, t0, d, sube = 0.06) => (t < t0 ? 0 : Math.exp(-(t - t0) / d) * Math.sin(Math.min(1, (t - t0) / sube) * Math.PI / 2));
