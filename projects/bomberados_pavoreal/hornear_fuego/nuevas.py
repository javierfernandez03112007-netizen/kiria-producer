import sys, numpy as np, time
from h2 import *
# TORRE: un árbol entero ardiendo: arde el suelo a su alrededor (línea ancha) y la copa a corros; las dos llamas se juntan en una sola masa
def torre(seed=1, nx=256, ny=512, wb=0.25, rx=0.30, ry=0.17, yc=0.40, um=0.2, arr=2.0, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed + 50); n1, n2 = ruido1(nx, 8, r), ruido1(nx, 21, r); ph = r.uniform(0, 7, 6); X = np.arange(nx) / nx - 0.5; esc = ny / 512
    x = s.X / nx - 0.5; y = s.Yc / ny - yc; d = np.sqrt((x / rx) ** 2 + (y / ry) ** 2) + 0.18 * s.ps[2]; q = [np.roll(s.ps[2], a, 1) for a in (nx // 3, 2 * nx // 3)]; fre = (1 + 0.6 * np.clip(np.abs(x) / 0.3, 0, 1)).astype(np.float32)
    def f(s, dt):
        t = s.t; e = np.abs(X - 0.02 * np.sin(2.1 * t + ph[0])) / wb
        a = 1 - e ** 2 + 0.45 * n1 * np.sin(6.0 * t + ph[4] + X * 9) + 0.35 * n2 * np.cos(9 * t + X * 21)
        val = np.clip(0.40 + 0.85 * a, -1, 1.0) * (0.85 + 0.15 * np.sin(5.3 * t + ph[1])); alto = (esc * (9 + 9 * np.clip(a, 0, 1))).astype(np.float32); m = (s.Yc < alto) & (val > 0.05)
        s.Y = np.where(m, np.maximum(s.Y, val.astype(np.float32)), s.Y); s.v = np.where(m, np.clip(s.v, 60 * esc, 520 * esc), s.v)
        p = s.ps[0] * np.sin(2.3 * t) + s.ps[1] * np.cos(3.1 * t) + 0.6 * (q[0] * np.sin(5.7 * t) + q[1] * np.cos(5.7 * t)); v = np.clip(0.62 + 0.35 * (p - um), 0.3, 1.0) * (0.87 + 0.13 * np.sin(4.7 * t))
        m = (d < 1) & (p > um + 0.7 * np.clip(y / ry, 0, 1)); s.Y = np.where(m, np.maximum(s.Y, v.astype(np.float32)), s.Y); s.u *= 1 - arr * dt * fre          # que no se tumbe: una llama grande de verdad sube derecha
    return s, f
# MURO: línea de fuego continua, sin huecos, con lenguas de alturas distintas que corren a lo largo; se repite de lado a lado
def muro(seed=1, nx=512, ny=256, piso=0.42, amp=0.55, arr=1.5, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed + 90); n = [ruido1(nx, c, r) for c in (4, 7, 19, 37, 5, 11)]; ph = r.uniform(0, 7, 8); X = np.arange(nx) / nx; esc = ny / 256
    def f(s, dt):
        t = s.t; g = 0.6 * n[0] * np.cos(1.1 * t + ph[4]) + 0.5 * n[1] * np.sin(1.7 * t + ph[5]) + 0.4 * np.sin(2.3 * t + ph[0]) * n[4] + 0.35 * np.sin(3.6 * t + ph[1]) * n[5]
        a = g + 0.40 * n[2] * np.sin(5.2 * t + ph[2] + 12 * X) + 0.30 * n[3] * np.sin(8.3 * t + ph[3] + 25 * X)
        val = np.clip(piso + amp * a, 0.40, 1.0); alto = (esc * (8 + 8 * np.clip(a + 0.3, 0, 1))).astype(np.float32); m = (s.Yc < alto)
        s.Y = np.where(m, np.maximum(s.Y, val.astype(np.float32)), s.Y); s.v = np.where(m, np.clip(s.v, 60 * esc, 460 * esc), s.v); s.u *= 1 - arr * dt
    return s, f
def prueba(q, s, f, N=48, C=10, warm=1.6, cols=8, cada=3, esc=0.8, fx=2, pasos=5, dt=1/120):
    t0 = time.time(); A = graba(s, f, N, C, pasos, dt, warm, fx); np.savez(q + '.npz', Y=A[0], S=A[1], u=A[2], v=A[3]); hoja(A, q + '.jpg', cols, cada, esc); print(q, 't', round(time.time() - t0, 1), 'v', A[3].max() * fx, A[3].mean() * fx, flush=True)
if __name__ == '__main__':
    for q in sys.argv[1:]:
        if q == 'm0': prueba(q, *muro(3, B=1500, tau=0.62, conf=0.6, turb=26, visc=0.05, co=110, expa=1.2, hue=0.7, sub=220), cada=6, cols=4, esc=2.0)
        if q == 't0': prueba(q, *torre(4, B=2200, tau=0.62, conf=0.8, turb=24, visc=0.05, co=190, expa=1.8, hue=0.7), cada=4, cols=8, esc=1.2)
        if q == 't0b': prueba(q, *torre(7, B=2400, tau=0.70, conf=0.8, turb=30, visc=0.05, co=210, expa=1.6, hue=0.8, wb=0.30, rx=0.33, ry=0.2, um=0.35), cada=4, cols=8, esc=1.2)
    for q in sys.argv[1:]:
        if q == 'm1': prueba(q, *muro(3, B=2400, tau=0.66, conf=0.5, turb=30, visc=0.05, co=215, expa=1.0, hue=0.85, sub=330, piso=0.36, amp=0.80, arr=2.5), cada=6, cols=4, esc=2.0)
        if q == 'm2': prueba(q, *muro(12, B=3200, tau=0.60, conf=0.4, turb=36, visc=0.05, co=260, expa=0.6, hue=1.0, sub=380, piso=0.30, amp=0.95, arr=3.5), cada=6, cols=4, esc=2.0)
        if q == 't1': prueba(q, *torre(4, B=2200, tau=0.52, conf=0.6, turb=26, visc=0.05, co=200, expa=1.2, hue=1.0, um=0.45, wb=0.27, rx=0.27, ry=0.19, yc=0.36, arr=3.5), cada=4, cols=8, esc=1.2)
        if q == 't2': prueba(q, *torre(11, B=2000, tau=0.50, conf=0.6, turb=34, visc=0.05, co=210, expa=1.0, hue=1.2, um=0.6, wb=0.33, rx=0.31, ry=0.23, yc=0.36, arr=4.5), cada=4, cols=8, esc=1.2)
    for q in sys.argv[1:]:
        if q == 'm3': prueba(q, *muro(3, B=2300, tau=0.66, conf=0.5, turb=30, visc=0.05, co=190, expa=0.8, hue=0.9, sub=330, piso=0.62, amp=0.55, arr=2.5, baja=5.0, lb=200), cada=6, cols=4, esc=2.0)
        if q == 't3': prueba(q, *torre(11, B=1800, tau=0.47, conf=0.6, turb=34, visc=0.05, co=185, expa=1.0, hue=1.2, um=0.6, wb=0.33, rx=0.31, ry=0.22, yc=0.33, arr=4.0, baja=3.0, lb=260), cada=4, cols=8, esc=1.2)
        if q == 't4': prueba(q, *torre(5, B=2000, tau=0.46, conf=0.6, turb=40, visc=0.05, co=190, expa=0.8, hue=1.4, um=0.8, wb=0.36, rx=0.33, ry=0.25, yc=0.33, arr=4.0, baja=3.0, lb=260), cada=4, cols=8, esc=1.2)
    for q in sys.argv[1:]:
        if q == 'M': prueba(q, *muro(3, 1024, 512, B=4700, tau=0.66, conf=0.9, turb=62, visc=0.05, co=390, expa=0.8, hue=0.95, sub=660, piso=0.60, amp=0.60, arr=2.5, baja=5.0, lb=400, ond=1.6), N=64, C=12, cada=6, cols=4, esc=1.0)
        if q == 'T1': prueba(q, *torre(11, 512, 1024, B=3700, tau=0.47, conf=1.0, turb=66, visc=0.05, co=370, expa=1.0, hue=1.2, um=0.6, wb=0.33, rx=0.31, ry=0.22, yc=0.33, arr=4.0, baja=3.0, lb=520, ond=1.6), N=64, C=12, cada=6, cols=6, esc=0.6)
        if q == 'T2': prueba(q, *torre(5, 512, 1024, B=4000, tau=0.46, conf=1.0, turb=76, visc=0.05, co=380, expa=0.8, hue=1.4, um=0.8, wb=0.36, rx=0.33, ry=0.25, yc=0.33, arr=4.0, baja=3.0, lb=520, ond=1.6), N=64, C=12, cada=6, cols=6, esc=0.6)
