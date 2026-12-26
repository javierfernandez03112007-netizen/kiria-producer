# FUEGO_HORNEAR.PY — hornea los libros de fotogramas que lee fuego.js (fuego_llamas*, fuego_bola*, fuego_hilo .webp). NO hace falta para renderizar:
# solo si se quiere otro fuego.  python3 fuego_hornear.py CARPETA_DE_TRABAJO [calidad]   (unos 3 min; necesita numpy, scipy y opencv; escribe los .webp junto a este archivo)
# Simulación 2D de llamas: fluido incompresible con flotación, «coordenada de reacción» Y (1 al nacer, se gasta a ritmo constante; hay llama donde Y > 0) y hollín S.
import numpy as np, cv2, sys, time, os
import scipy.fft as sf
cv2.setNumThreads(2)
CUB, LIN, WR = cv2.INTER_CUBIC, cv2.INTER_LINEAR, cv2.BORDER_WRAP
sm = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
def ruido1(n, celdas, rng):                                  # ruido 1D suave que se repite, −1…1
    a = rng.uniform(-1, 1, celdas); x = np.arange(n) / n * celdas; i = np.floor(x).astype(int); f = x - i; f = f * f * (3 - 2 * f)
    return a[i % celdas] * (1 - f) + a[(i + 1) % celdas] * f
class Sim:
    def __init__(s, nx, ny, seed=1, B=1500., tau=1.0, conf=6., expa=1.2, dtS=1.6, turb=60., visc=0.0, techo=0.1, co=0., hue=0.5, sub=330., baja=0., lb=180., ond=1.):
        s.nx, s.ny = nx, ny; s.rng = np.random.default_rng(seed); s.co = co; s.hue, s.sub = hue, sub; s.B, s.tau, s.conf, s.expa, s.dtS, s.turb = B, tau, conf, expa, dtS, turb
        s.X, s.Yc = np.meshgrid(np.arange(nx, dtype=np.float32), np.arange(ny, dtype=np.float32)); z = lambda v=0.: np.full((ny, nx), v, np.float32)
        s.u, s.v, s.Y, s.S = z(), z(), z(-1.), z(); s.t = 0.
        kx = 2 * np.pi * np.fft.rfftfreq(nx); ky = 2 * np.pi * np.fft.fftfreq(ny); KX, KY = np.meshgrid(kx, ky); s.ikx, s.iky = 1j * np.sin(KX), 1j * np.sin(KY)
        s.L = -(np.sin(KX) ** 2 + np.sin(KY) ** 2); s.L[np.abs(s.L) < 1e-9] = 1e9; s.filt = np.exp(-visc * (KX ** 2 + KY ** 2)).astype(np.float32) * (1 - 0.5 * sm(2.2, 3.1, np.sqrt(KX ** 2 + KY ** 2)))
        s.filt = s.filt * (1 - min(1, baja / 120) * np.exp(-(KX ** 2 + KY ** 2) * (lb / 2 / np.pi) ** 2)).astype(np.float32)       # frena los remolinos enormes (en 2D tumban las llamas)
        s.esp = (1 - sm(ny * (1 - techo), ny * (1 - techo * 0.25), s.Yc)).astype(np.float32)          # arriba, todo se frena y se borra
        # ruido para agitar: dos campos de «función de corriente» que se repiten
        def psi(c):
            h = s.rng.normal(size=(ny, nx)).astype(np.float32); H = sf.rfft2(h); K = np.sqrt(KX ** 2 + KY ** 2); H *= np.exp(-((K - c) / (0.5 * c)) ** 2); h = sf.irfft2(H, s=(ny, nx)); return (h / h.std()).astype(np.float32)
        s.ps = [psi(2 * np.pi / 60 / ond), psi(2 * np.pi / 60 / ond), psi(2 * np.pi / 28 / ond)]
    def adv(s, q, mx, my, it): return cv2.remap(q, mx, my, it, borderMode=WR)
    def paso(s, dt, fuente):
        u, v = s.u, s.v
        # trayectoria hacia atrás (punto medio)
        mx = s.X - 0.5 * dt * u; my = s.Yc - 0.5 * dt * v; um = s.adv(u, mx, my, LIN); vm = s.adv(v, mx, my, LIN); mx = s.X - dt * um; my = s.Yc - dt * vm
        # velocidad con MacCormack (menos difusión)
        def mac(q):
            q1 = s.adv(q, mx, my, LIN); q0 = s.adv(q1, s.X + dt * um, s.Yc + dt * vm, LIN); r = q1 + 0.5 * (q - q0); a = cv2.erode(q, np.ones((3, 3), np.uint8)); b = cv2.dilate(q, np.ones((3, 3), np.uint8))
            return np.clip(r, s.adv(a, mx, my, cv2.INTER_NEAREST), s.adv(b, mx, my, cv2.INTER_NEAREST))
        s.u, s.v = mac(u), mac(v)
        def cub(q, lo, hi): return np.clip(s.adv(q, mx, my, CUB), lo, hi)
        def cubm(q):                                          # cúbica sin pasarse de sus vecinos (si no, salen motas)
            a = cv2.erode(q, np.ones((3, 3), np.uint8)); b = cv2.dilate(q, np.ones((3, 3), np.uint8)); return np.clip(s.adv(q, mx, my, CUB), s.adv(a, mx, my, LIN), s.adv(b, mx, my, LIN))
        s.Y = cubm(s.Y); s.S = cubm(s.S)
        # reacción: la llama se gasta a ritmo constante; al final suelta hollín
        nace = sm(0.25, 0.0, s.Y) * sm(-0.45, -0.1, s.Y); s.S += dt * 5.0 * nace; s.S *= np.exp(-dt / s.dtS)
        nd = np.roll(s.ps[1], int(s.t * s.sub), 0) * 0.6 + np.roll(s.ps[2], int(s.t * s.sub * 1.25), 0) * 0.55; s.Y = np.maximum(-1., s.Y - dt / s.tau * np.clip(1 + s.hue * nd, 0.25, 3.2)); fuente(s, dt)
        s.Y = -1 + (s.Y + 1) * s.esp; s.S *= s.esp
        # fuerzas: flotación, agitación y confinamiento de los remolinos
        cal = np.clip((s.Y + 1) * 0.5, 0, 1); cal = cal * (0.25 + 0.75 * sm(0.3, 0.75, cal)); s.v += dt * s.B * cal
        a = s.t; p = s.ps[0] * np.sin(a * 5.1) + s.ps[1] * np.cos(a * 6.7) ; p = np.roll(p, int(a * 230), 0) + 0.45 * np.roll(s.ps[2], int(a * 330), 0)
        m = 0.25 + cal; s.u += dt * s.turb * 60 * 0.5 * (np.roll(p, -1, 0) - np.roll(p, 1, 0)) * m; s.v -= dt * s.turb * 60 * 0.5 * (np.roll(p, -1, 1) - np.roll(p, 1, 1)) * m
        w = 0.5 * (np.roll(s.v, -1, 1) - np.roll(s.v, 1, 1) - np.roll(s.u, -1, 0) + np.roll(s.u, 1, 0)); aw = np.abs(w); gx = 0.5 * (np.roll(aw, -1, 1) - np.roll(aw, 1, 1)); gy = 0.5 * (np.roll(aw, -1, 0) - np.roll(aw, 1, 0)); g = np.sqrt(gx * gx + gy * gy) + 1e-3
        s.u += dt * s.conf * gy / g * w; s.v -= dt * s.conf * gx / g * w
        fr = (0.35 + 0.65 * s.esp); s.u *= 1 - (1 - fr) * min(1, dt * 30); s.v *= 1 - (1 - fr) * min(1, dt * 30); s.u *= 1 - 0.35 * dt; s.v *= 1 - 0.35 * dt
        # proyección con expansión del gas que arde
        U, V = sf.rfft2(s.u, workers=2) * s.filt, sf.rfft2(s.v, workers=2) * s.filt; D = s.ikx * U + s.iky * V
        if s.expa: q = s.expa * sm(0.0, 0.5, s.Y); D = D - sf.rfft2(q, workers=2)
        P = D / s.L; P[0, 0] = 0; U -= s.ikx * P; V -= s.iky * P
        s.u = sf.irfft2(U, s=s.u.shape, workers=2).astype(np.float32); s.v = sf.irfft2(V, s=s.v.shape, workers=2).astype(np.float32); s.v += s.co - s.v.mean(); s.t += dt
def graba(s, fuente, N, C, cada, dt, warm, fx=2):
    F = []; h = lambda q: cv2.resize(q, (s.nx // fx, s.ny // fx), interpolation=cv2.INTER_AREA)
    for i in range(int(warm / dt)): s.paso(dt, fuente)
    for i in range(N + C):
        F.append((h(s.Y), h(s.S), h(s.u) / fx, h(s.v) / fx))
        for _ in range(cada): s.paso(dt, fuente)
    A = [np.stack([f[k] for f in F]) for k in range(4)]                                                    # [cuadro, y, x]
    for a in A:
        for i in range(C): k = i / C; k = k * k * (3 - 2 * k); a[i] = a[N + i] * (1 - k) + a[i] * k
    return [a[:N] for a in A]
def color(Y, S):                                             # vista previa parecida al shader
    f = np.clip(Y, 0, 1.0); a = sm(0.0, 0.10, Y); c = np.zeros(Y.shape + (3,), np.float32)
    P = [(0, (0.55, 0.09, 0.01)), (0.12, (0.86, 0.23, 0.02)), (0.35, (1.0, 0.45, 0.05)), (0.65, (1.0, 0.68, 0.16)), (1.0, (1.0, 0.88, 0.45))]
    for i in range(3): c[..., i] = np.interp(f, [p[0] for p in P], [p[1][i] for p in P])
    bg = np.array([0.32, 0.38, 0.42], np.float32); sa = 1 - np.exp(-S * 1.6); im = bg * (1 - sa[..., None]) + np.array([0.09, 0.08, 0.075]) * sa[..., None]
    return im * (1 - a[..., None]) + c * a[..., None]
def hoja(A, out, cols=8, cada=4, esc=1.0):
    Y, S = A[0], A[1]; fs = [np.flipud(color(Y[i], S[i])) for i in range(0, len(Y), cada)]; h, w = fs[0].shape[:2]
    H = np.zeros((h * ((len(fs) + cols - 1) // cols), w * cols, 3), np.float32)
    for i, f in enumerate(fs): H[(i // cols) * h:(i // cols) * h + h, (i % cols) * w:(i % cols) * w + w] = f
    H = cv2.resize(H, None, fx=esc, fy=esc, interpolation=cv2.INTER_AREA); cv2.imwrite(out, (np.clip(H, 0, 1) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
# antorcha: una llama alta y estrecha
def antorcha(seed=1, nx=256, ny=512, w=0.17, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed + 50); n1, n2, n3 = ruido1(nx, 8, r), ruido1(nx, 21, r), ruido1(nx, 13, r); ph = r.uniform(0, 7, 6)
    X = np.arange(nx) / nx - 0.5
    def f(s, dt):
        t = s.t; e = np.abs(X - 0.03 * np.sin(2.1 * t + ph[0])) / w
        lat = 0.75 + 0.25 * np.sin(5.3 * t + ph[1]) * np.sin(3.1 * t + ph[2])
        a = 1 - e ** 2 + 0.45 * np.roll(n1, int(20 * np.sin(t + ph[3]))) * np.sin(6.0 * t + ph[4] + X * 9) + 0.35 * np.roll(n2, int(14 * np.cos(1.7 * t))) * np.cos(9 * t + X * 21)
        val = np.clip(0.25 + 1.0 * a, -1, 1.0) * lat; alto = (6 + 10 * np.clip(a, 0, 1)).astype(np.float32)
        m = (s.Yc < alto) & (val > 0.05); s.Y = np.where(m, np.maximum(s.Y, val.astype(np.float32)), s.Y); s.v = np.where(m, np.maximum(s.v, 60), s.v)
    return s, f
# frente: ancho, llamas de alturas distintas, con huecos; se repite de lado a lado
def frente(seed=1, nx=512, ny=256, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed + 90); n = [ruido1(nx, c, r) for c in (5, 9, 17, 31, 6, 11)]; ph = r.uniform(0, 7, 8); X = np.arange(nx) / nx
    def f(s, dt):
        t = s.t; g = 0.55 * n[0] + 0.45 * n[1] + 0.35 * np.sin(1.9 * t + ph[0]) * n[4] + 0.3 * np.sin(3.3 * t + ph[1]) * n[5]                       # dónde hay combustible: grupos y huecos
        a = g + 0.45 * n[2] * np.sin(5.2 * t + ph[2] + 12 * X) + 0.35 * n[3] * np.sin(8.3 * t + ph[3] + 25 * X)
        val = np.clip(0.30 + 0.75 * a, -1, 1.0); alto = (4 + 9 * np.clip(a, 0, 1)).astype(np.float32); m = (s.Yc < alto) & (val > 0.05)
        s.Y = np.where(m, np.maximum(s.Y, val.astype(np.float32)), s.Y); s.v = np.where(m, np.maximum(s.v, 40), s.v)
    return s, f
# bola: la copa de un pino prende de abajo arriba, a corros, revienta y sube enrollándose en hollín (no se repite)
def bola(seed=1, nx=512, ny=640, **k):
    s = Sim(nx, ny, seed, **k); x = (s.X - nx / 2) / 384; y = s.Yc / 384 - 0.30; nz = 0.6 * s.ps[0] + 0.5 * s.ps[2]                       # la copa: elipse ancha con corros de ramas
    d = np.sqrt((x / 0.235) ** 2 + (y / 0.145) ** 2) + 0.16 * nz; t0 = 0.02 + 0.24 * np.clip((y + 0.145) / 0.29, 0, 1) + 0.075 * np.roll(nz, 90, 1) + 0.10 * np.abs(x) / 0.235; hueco = np.roll(s.ps[0], 130, 1) * 0.6 + np.roll(s.ps[2], 77, 0) * 0.5
    def f(s, dt):
        t = s.t; e = t - t0; m = (d < 1) & (e > 0) & (e < 0.17 + 0.05 * hueco); s.Y = np.where(m, np.maximum(s.Y, np.clip(1.12 - 0.25 * d + 0.12 * hueco, 0.3, 1.25)), s.Y)
        if t > 0.2:                                          # la copa sigue ardiendo a corros
            m = (d < 0.85) & (hueco > 0.15 + 0.45 * np.sin(7 * t + s.X * 0.05)) & (y < 0.05); s.Y = np.where(m, np.maximum(s.Y, 0.95 * np.exp(-max(0, t - 0.7) * 0.9)), s.Y)
    return s, f
# copa: un pino que arde como una antorcha: las llamas nacen a corros por toda la copa (elipse), no de una línea
def copa(seed=1, nx=256, ny=512, rx=0.26, ry=0.20, yc=0.27, um=0.35, **k):
    s = Sim(nx, ny, seed, **k); x = s.X / nx - 0.5; y = s.Yc / nx - yc; d = np.sqrt((x / rx) ** 2 + (y / ry) ** 2) + 0.15 * s.ps[2]
    def f(s, dt):
        t = s.t; p = s.ps[0] * np.sin(2.3 * t) + s.ps[1] * np.cos(3.1 * t) + 0.5 * np.roll(s.ps[2], int(60 * t), 0); v = np.clip(0.55 + 0.35 * (p - um), 0.3, 1.0) * (0.85 + 0.15 * np.sin(4.7 * t))
        m = (d < 1) & (p > um + 0.5 * np.clip(y / ry, 0, 1)); s.Y = np.where(m, np.maximum(s.Y, v.astype(np.float32)), s.Y)
    return s, f
# hilo: humo claro que sale de un tronco quemado: sube derecho, se ondula y se deshace (solo hollín)
def hilo(seed=1, nx=160, ny=480, **k):
    s = Sim(nx, ny, seed, **k); r = np.random.default_rng(seed); ph = r.uniform(0, 7, 4); X = np.arange(nx) / nx - 0.5
    def f(s, dt):
        t = s.t; e = np.abs(X - 0.05 * np.sin(1.3 * t + ph[0]) - 0.02 * np.sin(4.1 * t + ph[1])) / (0.045 + 0.015 * np.sin(2.7 * t + ph[2])); m = (s.Yc < 8) & (e < 1); s.S = np.where(m, np.maximum(s.S, 1.3 * (1 - e * e)), s.S); s.v += dt * 420 * np.clip(s.S, 0, 1.2)
    return s, f
def hornea(q):
    t0 = time.time()
    if q == 'a1': s, f = antorcha(3, w=0.2, B=2200, tau=0.85, conf=1.0, turb=22, visc=0.05, co=170, expa=2.0, hue=0.6); A = graba(s, f, 96, 14, 5, 1 / 120, 2.0)
    if q == 'a2': s, f = antorcha(8, w=0.26, B=2000, tau=0.8, conf=1.5, turb=34, visc=0.05, co=170, expa=1.5, hue=0.8); A = graba(s, f, 96, 14, 5, 1 / 120, 2.0)
    if q == 'f': s, f = frente(4, B=1500, tau=0.62, conf=1.0, turb=22, visc=0.05, co=110, expa=1.2, hue=0.6, sub=220); A = graba(s, f, 96, 14, 5, 1 / 120, 1.6)
    if q == 'f2': s, f = frente(11, B=1400, tau=0.55, conf=1.5, turb=30, visc=0.05, co=110, expa=1.0, hue=0.8, sub=220); A = graba(s, f, 96, 14, 5, 1 / 120, 1.6)
    if q == 'c1': s, f = copa(5, B=1900, tau=0.80, conf=1.2, turb=24, visc=0.05, co=170, expa=1.6, hue=0.7); A = graba(s, f, 96, 14, 5, 1 / 120, 1.8)
    if q == 'c2': s, f = copa(9, B=2100, tau=0.74, conf=1.6, turb=32, visc=0.05, co=180, expa=1.4, hue=0.85, rx=0.30, ry=0.23, yc=0.29, um=0.5); A = graba(s, f, 96, 14, 5, 1 / 120, 1.8)
    if q == 'h': s, f = hilo(3, B=0, tau=0.5, conf=0.6, turb=7, visc=0.05, co=70, expa=0, hue=0, dtS=5.0); A = graba(s, f, 96, 14, 5, 1 / 120, 5.0, 2)
    if q == 'b': s, f = bola(2, B=3000, tau=0.64, conf=2.0, turb=26, visc=0.04, co=90, expa=3.2, hue=0.75, dtS=2.5, techo=0.07); A = graba(s, f, 48, 0, 4, 1 / 120, 0.0)
    np.savez(q + '.npz', Y=A[0], S=A[1], u=A[2], v=A[3]); hoja(A, q + '.jpg', 8, 6 if q != 'b' else 3, 1.0 if q[0] != 'f' else 0.8); print(q, 't', round(time.time() - t0, 1), 'v', A[3].max() * 2, A[3].mean() * 2)
# empaqueta en imágenes grises (webp): calor (Y de −0,4 a 1) y opacidad del hollín (suavizado); las velocidades (texels por cuadro, ±32), a 1/4
W = os.path.dirname(os.path.abspath(__file__)) + '/'
def c8(x): return (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)
def lee(q): d = np.load(q + '.npz'); return d['Y'], d['S'], d['u'], d['v']
def rej(vol, cols):                                          # [n, h, w] → rejilla; la fila 0 de cada cuadro es el suelo
    n, h, w = vol.shape; r = (n + cols - 1) // cols; M = np.zeros((r * h, cols * w), np.uint8)
    for i in range(n): M[(i // cols) * h:(i // cols) * h + h, (i % cols) * w:(i % cols) * w + w] = vol[i]
    return M
def cal(Y): return c8((Y + 0.4) / 1.4)
def hol(S, s, borde=cv2.BORDER_REPLICATE): return c8(np.stack([cv2.GaussianBlur(1 - np.exp(-1.6 * a), (0, 0), s, borderType=borde) for a in S]))
def vel(u, fps): return np.stack([c8(cv2.resize(x, (x.shape[1] // 4, x.shape[0] // 4), interpolation=cv2.INTER_AREA) / fps / 64 + 0.5) for x in u])
def guarda(n, A, B, q=88, exacta=False):                     # A a la izquierda y B a la derecha, en gris
    M = np.hstack([A, B]) if B is not None else A; cv2.imwrite(W + n, cv2.cvtColor(M, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 101 if exacta else int(q)]); r = cv2.imread(W + n)[..., 1]; print(n, M.shape, os.path.getsize(W + n) // 1024, 'kB', 'error medio', np.abs(r.astype(int) - M).mean().round(2), 'máx', np.abs(r.astype(int) - M).max())
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True); os.chdir(sys.argv[1])
    for q in ('a1', 'a2', 'f', 'f2', 'c1', 'c2', 'h', 'b'):
        if not os.path.exists(q + '.npz'): hornea(q)
    N = 96; f, f2, a1, a2, c1, c2 = lee('f'), lee('f2'), lee('a1'), lee('a2'), lee('c1'), lee('c2'); Q = float(sys.argv[2]) if len(sys.argv) > 2 else 80
    def junta(k, g):                                             # 256 × 768: dos frentes (256 × 128), dos antorchas y dos copas (128 × 256)
        h = [g(x[k]) for x in (f, f2, a1, a2, c1, c2)]; u = h[0].shape[1]; w = h[0].shape[2]
        V = np.zeros((N, u * 6, w), np.uint8); V[:, :u] = h[0]; V[:, u:2 * u] = h[1]; V[:, 2 * u:4 * u, :w // 2] = h[2]; V[:, 2 * u:4 * u, w // 2:] = h[3]; V[:, 4 * u:, :w // 2] = h[4]; V[:, 4 * u:, w // 2:] = h[5]; return V
    guarda('fuego_llamas.webp', rej(junta(0, cal), 12), rej(junta(1, lambda S: hol(S, 3.2)), 12), Q)
    guarda('fuego_llamas_v.webp', rej(junta(2, lambda u: vel(u, 24)), 12), rej(junta(3, lambda u: vel(u, 24)), 12), 92)
    b = lee('b'); guarda('fuego_bola.webp', rej(cal(b[0]), 8), rej(hol(b[1], 2.6), 8), Q); guarda('fuego_bola_v.webp', rej(vel(b[2], 30), 8), rej(vel(b[3], 30), 8), 92)
    h = lee('h'); n = np.arange(80); S = h[1]; anc = np.linspace(0, 1, S.shape[1])                                       # el hilo: cada vez más difuso al subir
    S2 = np.stack([cv2.GaussianBlur(1 - np.exp(-1.6 * a), (0, 0), 1.0) * (1 - anc[:, None]) ** 1.5 + cv2.GaussianBlur(1 - np.exp(-2.2 * a), (0, 0), 4.0) * (1 - (1 - anc[:, None]) ** 1.5) for a in S]); guarda('fuego_hilo.webp', rej(c8(S2), 12), None, Q)
