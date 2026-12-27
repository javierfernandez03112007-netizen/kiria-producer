# COPAS: un pino entero ardiendo (torres de 25 m): las llamas nacen a corros por toda la copa y del pie, sin escalones; más fino que en el pavo real (es más grande).
import sys, numpy as np, time, cv2
from h2 import *
def torre(seed, nx, ny, wb=0.24, rx=0.30, ry=0.21, yc=0.30, um=0.5, arr=4.0, pie=0.75, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed + 50); esc = ny / 512; ph = r.uniform(0, 7, 8); X = np.arange(nx) / nx - 0.5; n1, n2 = ruido1(nx, 9, r), ruido1(nx, 23, r)
    x = s.X / nx - 0.5; y = s.Yc / ny; d = np.sqrt((x / rx) ** 2 + ((y - yc) / ry) ** 2) + 0.22 * s.ps[2] + 0.12 * s.ps[0]
    q = [np.roll(s.ps[2], a, 1) for a in (nx // 3, 2 * nx // 3)]; borde = (1 + 1.5 * np.clip(np.abs(x) / 0.34, 0, 1.4) ** 2).astype(np.float32); dentro = sm(1.05, 0.75, d)
    def f(s, dt):
        t = s.t; K = 1 - np.exp(-dt * 34)
        a = 1 - (np.abs(X - 0.03 * np.sin(1.9 * t + ph[0])) / wb) ** 2 + 0.8 * n1 * np.sin(4.0 * t + ph[4] + X * 9) + 0.6 * n2 * np.cos(7 * t + X * 21)
        obj = np.clip(pie * (0.35 + 0.75 * a), -1, 1.0) * sm(esc * 34, esc * 6, s.Yc + esc * 7 * s.ps[1]); w = K * sm(0.02, 0.3, obj); s.Y += np.maximum(obj - s.Y, 0) * w
        s.v += np.maximum(120 * esc - s.v, 0) * w
        p = s.ps[0] * np.sin(1.7 * t) + s.ps[1] * np.cos(2.3 * t) + 0.55 * (q[0] * np.sin(4.1 * t) + q[1] * np.cos(4.1 * t)); m = dentro * sm(um, um + 0.7, p - 0.5 * np.clip((y - yc) / ry, 0, 1)); s.Y += np.maximum(0.55 + 0.5 * m - s.Y, 0) * K * m
        s.u *= 1 - np.minimum(0.5, arr * dt * borde)
    return s, f
def muro(seed, nx, ny, piso=0.72, amp=0.8, arr=2.5, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed + 90); n = [ruido1(nx, c, r) for c in (5, 8, 19, 37, 6, 13)]; ph = r.uniform(0, 7, 8); X = np.arange(nx) / nx; esc = ny / 256
    def f(s, dt):
        t = s.t; K = 1 - np.exp(-dt * 34); g = 0.6 * n[0] * np.cos(1.1 * t + ph[4]) + 0.5 * n[1] * np.sin(1.7 * t + ph[5]) + 0.4 * np.sin(2.3 * t + ph[0]) * n[4] + 0.35 * np.sin(3.6 * t + ph[1]) * n[5]
        a = g + 0.40 * n[2] * np.sin(4.2 * t + ph[2] + 12 * X) + 0.30 * n[3] * np.sin(6.3 * t + ph[3] + 25 * X); obj = np.clip(piso + amp * a, -1, 1.0) * sm(esc * 26, esc * 5, s.Yc + esc * 6 * s.ps[1]); w = K * sm(0.02, 0.3, obj)
        s.Y += np.maximum(obj - s.Y, 0) * w; s.v += np.maximum(110 * esc - s.v, 0) * w; s.u *= 1 - arr * dt
    return s, f
def graba2(s, f, N, C, pasos, dt, warm, w, h):
    F = []; g = lambda q, a, b: cv2.resize(q, (a, b), interpolation=cv2.INTER_AREA); e = w / s.nx
    for i in range(int(warm / dt)): s.paso(dt, f)
    for i in range(N + C):
        F.append((g(s.Y, w, h), g(1 - np.exp(-1.6 * cv2.GaussianBlur(s.S, (0, 0), 5 * s.ny / 1024)), w // 4, h // 4), g(s.u * e, w // 4, h // 4), g(s.v * e, w // 4, h // 4)))
        for _ in range(pasos): s.paso(dt, f)
    A = [np.stack([x[k] for x in F]) for k in range(4)]
    for a in A:
        for i in range(C): k = i / C; k = k * k * (3 - 2 * k); a[i] = a[N + i] * (1 - k) + a[i] * k
    return [a[:N] for a in A]
def vista(A, out, cada, esc):
    Y = A[0]; S = [cv2.resize(x, (Y.shape[2], Y.shape[1])) for x in A[1]]; fs = []
    for i in range(0, len(Y), cada): fs.append(np.flipud(color(Y[i], S[i])))
    H = np.hstack(fs); H = cv2.resize(H, None, fx=esc, fy=esc, interpolation=cv2.INTER_AREA); cv2.imwrite(out, (np.clip(H, 0, 1) * 255).astype(np.uint8)[..., ::-1])
V = { # B, co, turb, sub: velocidades en celdas (se escalan con ny)
 'A': dict(seed=11, tau=0.58, hue=1.0, um=0.35, wb=0.25, rx=0.30, ry=0.22, yc=0.30, arr=3.0, B=1900, turb=34, conf=0.9, co=170, expa=1.1),
 'B': dict(seed=5, tau=0.56, hue=1.3, um=0.55, wb=0.30, rx=0.33, ry=0.25, yc=0.32, arr=3.5, B=2100, turb=42, conf=0.9, co=180, expa=0.9),
 'C': dict(seed=23, tau=0.57, hue=1.1, um=0.30, wb=0.20, rx=0.25, ry=0.27, yc=0.36, arr=3.0, B=1900, turb=38, conf=0.9, co=180, expa=1.0)}
if __name__ == '__main__':
    ny = int(sys.argv[1]); nx = ny // 2; e = ny / 512; lo = ny <= 512
    for q in sys.argv[2:]:
        if q == 'M':
            t0 = time.time(); z = 1 if lo else 2; s, f = muro(3, 768 * z, 256 * z, B=2100 * z, tau=0.74, conf=0.8, turb=30 * z, visc=0.05, co=150 * z, expa=0.9, hue=1.0, sub=280 * z, baja=5.0, lb=200 * z, ond=1.0 + 0.6 * (z > 1), dtS=1.4)
            A = graba2(s, f, 24 if lo else 64, 4 if lo else 12, 5, 1 / 120, 1.4, 960, 320); np.savez(f'M_{ny}.npz', Y=A[0], S=A[1], u=A[2], v=A[3]); vista(A, f'M_{ny}.jpg', 8 if lo else 21, 0.6); print('M', round(time.time() - t0, 1), flush=True); continue
        t0 = time.time(); p = dict(V[q]); 
        for k in ('B', 'turb', 'co'): p[k] *= e
        s, f = torre(p.pop('seed'), nx, ny, visc=0.05, sub=300 * e, baja=3.0, lb=260 * e, ond=1.0 + 0.6 * (e > 1), dtS=1.4, **p)
        N, C = (24, 4) if lo else (64, 12); A = graba2(s, f, N, C, 5 if lo else 7, 1 / 120 if lo else 1 / 168, 1.6, nx if lo else 320, ny if lo else 640)
        np.savez(f'{q}_{ny}.npz', Y=A[0], S=A[1], u=A[2], v=A[3]); vista(A, f'{q}_{ny}.jpg', 4 if lo else 11, 0.8 if lo else 0.55); print(q, ny, round(time.time() - t0, 1), 's vmax', A[3].max(), flush=True)
