# FUEGO_HORNEAR.PY — hornea fuego_boca.webp y fuego_boca_v.webp (dos ventanas y una boca de contenedor). NO hace falta para renderizar.
# python3 fuego_hornear.py CARPETA_DE_TRABAJO   (≈ 50 s por simulación; numpy, scipy y opencv; usa la simulación de bomberados_pavoreal/hornear_fuego/h2.py)
import sys, os; AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, '../../bomberados_pavoreal/hornear_fuego'))
import numpy as np, time
from h2 import *
# BOCA: fuego que sale por un hueco (la ventana) o por una boca (el contenedor): arde a corros un rectangulo de ancho 2·wb y alto hb pegado al suelo de la tarjeta
def boca(seed=1, nx=512, ny=768, wb=0.30, hb=0.15, um=0.35, arr=2.5, lat=0.0, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed + 50); n1, n2, n3 = ruido1(nx, 7, r), ruido1(nx, 17, r), ruido1(nx, 5, r); ph = r.uniform(0, 7, 6); X = np.arange(nx) / nx - 0.5
    x = s.X / nx - 0.5; y = s.Yc / ny; q = [np.roll(s.ps[2], a, 1) for a in (nx // 3, 2 * nx // 3)]; borde = np.clip(1 - (np.abs(x) / wb) ** 6, 0, 1) * np.clip(1 - (y / hb) ** 3, 0, 1)
    fre = (1 + 1.2 * np.clip(np.abs(x) / 0.35, 0, 1)).astype(np.float32)
    def f(s, dt):
        t = s.t; e = np.abs(X - 0.015 * np.sin(2.1 * t + ph[0])) / wb
        a = 1 - e ** 4 + 0.50 * n1 * np.sin(4.3 * t + ph[4] + X * 9) + 0.40 * n2 * np.cos(7 * t + X * 21) + 0.35 * n3 * np.sin(2.2 * t + ph[2])
        val = np.where(e < 1, np.clip(0.35 + 0.62 * a, 0.2, 1.0), -1.) * (0.86 + 0.14 * np.sin(5.3 * t + ph[1])); alto = (14 + 22 * np.clip(a, 0, 1)).astype(np.float32); m = (s.Yc < alto) & (val > 0.05)
        s.Y = np.where(m, np.maximum(s.Y, val.astype(np.float32)), s.Y); s.v = np.where(m, np.clip(s.v, 80, 520), s.v)
        p = s.ps[0] * np.sin(2.3 * t) + s.ps[1] * np.cos(3.1 * t) + 0.6 * (q[0] * np.sin(5.7 * t) + q[1] * np.cos(5.7 * t)); v = np.clip(0.70 + 0.35 * (p - um), 0.3, 1.05)
        s.Y = np.maximum(s.Y, (-1 + (v + 1) * sm(um - 0.35, um + 0.45, cv2.GaussianBlur(p.astype(np.float32), (0, 0), 3.0)) * sm(0.05, 0.6, borde)).astype(np.float32)); s.u *= 1 - arr * dt * fre
    return s, f
def hace(q, s, f, N=64, C=12, warm=1.4):
    t0 = time.time(); A = graba(s, f, N, C, 5, 1 / 120, warm, 2); np.savez(q + '.npz', Y=A[0], S=A[1], u=A[2], v=A[3]); hoja(A, q + '.jpg', 8, 4, 0.7); print(q, 't', round(time.time() - t0), 'v', A[3].max() * 2, flush=True)
K = dict(visc=0.05, conf=1.0, baja=3.0, lb=400, ond=1.5)
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True); os.chdir(sys.argv[1])
    hace('V1', *boca(21, wb=0.29, hb=0.17, um=0.35, B=3500, tau=0.50, turb=60, co=300, expa=1.0, hue=1.1, **K))
    hace('V2', *boca(34, wb=0.29, hb=0.17, um=0.55, B=3900, tau=0.46, turb=74, co=310, expa=0.8, hue=1.3, **K))
    hace('C', *boca(47, wb=0.23, hb=0.10, um=0.40, B=4000, tau=0.50, turb=62, co=320, expa=0.9, hue=1.2, **K))
    import h2; h2.W = AQUI + '/'
    A=[lee(q) for q in ('V1','V2','C')]; J=lambda k,g: np.concatenate([g(a[k]) for a in A],2)
    guarda('fuego_boca.webp', rej(J(0,lambda Y: cal(np.stack([cv2.GaussianBlur(a,(0,0),sigmaX=0.8,sigmaY=2.2) for a in np.maximum(Y,-0.4)]))),8), rej(J(1,lambda S:hol(S,5.0)),8), 78)
    guarda('fuego_boca_v.webp', rej(J(2,lambda u:vel(u,24)),8), rej(J(3,lambda u:vel(u,24)),8), 88)
