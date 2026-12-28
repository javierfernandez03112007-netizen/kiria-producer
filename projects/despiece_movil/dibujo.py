"""El dibujo que forman los cubos llenos y vacíos: la cara del panda en blanco y negro puro (1 bit), 104 × 232 cubos. python (vis) dibujo.py → out/tex/bits.npy y out/tex/bits.png"""
import cv2, os, sys, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(R, '../..')); from engine.revelado import agx
W, H = 104, 232
x = cv2.imread(os.path.join(R, '../peluche/out/portada_cruda.png'), -1)[..., ::-1].astype(np.float32) / 65535; x = np.exp2(x * 16 - 8) - 1 / 256; y = np.clip(agx(np.maximum(x, 0) * float(os.environ.get('EXPO', 1.)), .9), 0, 1); g = cv2.cvtColor(y.astype(np.float32), cv2.COLOR_RGB2GRAY); h, w = g.shape
cx, cy, a = [float(q) for q in os.environ.get('CORTE', '.51,.575,1.17').split(',')]; aw = a * w; ah = aw * H / W
def corta(q, k):                                                         # recorte vertical de móvil; por abajo se apaga donde se acaba la foto
    X, Y = np.meshgrid(cx * w + aw * ((np.arange(W * k) + .5) / (W * k) - .5), cy * h + ah * ((np.arange(H * k) + .5) / (H * k) - .5)); z = cv2.remap(q, X.astype(np.float32), Y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101); f = np.clip((h * 1.02 - Y) / (.16 * h), 0, 1) ** 1.3; return (z * (f if z.ndim == 2 else f[..., None])).astype(np.float32)
G = corta(g, 4); np.save(os.path.join(R, 'out/tex/foto_lineal.npy'), corta(np.maximum(x, 0).astype(np.float32), 6).astype(np.float16))
G = cv2.createCLAHE(2.2, (3, 6)).apply((G * 255).astype(np.uint8)).astype(np.float32) / 255; G = np.clip(G + 1.1 * (G - cv2.GaussianBlur(G, (0, 0), 9)), 0, 1); G = cv2.resize(G, (W, H), interpolation=cv2.INTER_AREA); lo, hi = np.percentile(G, [6, 95]); G = np.clip((G - lo) / (hi - lo), 0, 1) ** float(os.environ.get('GAMA', 1.25)); B = np.zeros_like(G); E = G.copy()
for j in range(H):                                                       # reparto de error (Atkinson): blancos limpios y negros limpios
    for i in (range(W) if j % 2 == 0 else range(W - 1, -1, -1)):
        d = 1 if j % 2 == 0 else -1; v = E[j, i]; B[j, i] = v > .5; e = (v - B[j, i]) / 8
        for di, dj in ((d, 0), (2 * d, 0), (-d, 1), (0, 1), (d, 1), (0, 2)):
            if 0 <= i + di < W and j + dj < H: E[j + dj, i + di] += e
np.save(os.path.join(R, 'out/tex/bits.npy'), B.astype(np.uint8)); cv2.imwrite(os.path.join(R, 'out/tex/bits.png'), cv2.resize((B * 255).astype(np.uint8), (W * 6, H * 6), interpolation=cv2.INTER_NEAREST)); cv2.imwrite(os.environ.get('VER', os.path.join(R, 'out/tex/bits_ver.jpg')), np.hstack([cv2.resize((np.clip(y, 0, 1)[..., ::-1] * 255).astype(np.uint8), (w * 900 // h, 900)), cv2.cvtColor(cv2.resize((B * 255).astype(np.uint8), (403, 900), interpolation=cv2.INTER_AREA), cv2.COLOR_GRAY2BGR)])); print('llenos', B.mean())
