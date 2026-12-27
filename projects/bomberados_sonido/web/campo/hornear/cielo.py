# EL CIELO: la foto de verdad (Poly Haven, kloofendal_48d_partly_cloudy, CC0; la versión de 8192 px), el trozo hacia donde mira el dron, ampliada con detalle fino en los bordes de las nubes para que a fov 20 no salga blanda.
import numpy as np, cv2, os, sys
D = os.path.dirname(os.path.abspath(__file__)); im = cv2.imread(D + '/../../../../../bomberados/plantillas/realismo/cache/ph/hdri/kloofendal_48d_partly_cloudy_tonemapped.jpg'); H, W = im.shape[:2]
C, AZ, E0, E1 = float(os.environ.get('CENTRO', 620)) / 2000, 34.0, 0.0, 39.0; q = W / 360; u0 = C * W - AZ * q; v0 = H / 2 - E1 * q; NW, NH = 4096, int(4096 * (E1 - E0) / (2 * AZ)); s = NW / (2 * AZ * q)
def ru(n, m, sd): g = np.random.default_rng(sd).normal(0, 1, (m, n)).astype(np.float32); return cv2.resize(g, (NW, NH), interpolation=cv2.INTER_CUBIC)
X, Y = np.meshgrid(np.arange(NW, dtype=np.float32), np.arange(NH, dtype=np.float32)); base = cv2.remap(im, u0 + X / s, v0 + Y / s, cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP).astype(np.float32); base = cv2.GaussianBlur(base, (0, 0), .9)
g = base[..., 2] - .55 * base[..., 0]; nube = np.clip((base[..., 2] / np.maximum(base[..., 0], 1) - .62) / .3, 0, 1); borde = cv2.GaussianBlur(np.abs(nube - cv2.GaussianBlur(nube, (0, 0), 7)), (0, 0), 5); borde = np.clip(borde * 5, 0, 1)
dx = 2.3 * ru(NW // 9, NH // 9, 1) + 1.3 * ru(NW // 4, NH // 4, 2); dy = 2.3 * ru(NW // 9, NH // 9, 3) + 1.3 * ru(NW // 4, NH // 4, 4); k = borde + .12 * nube
o = cv2.remap(base, X + dx * k, Y + dy * k, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); o = o + 1.1 * (o - cv2.GaussianBlur(o, (0, 0), 2.6)) * nube[..., None] + .35 * (o - cv2.GaussianBlur(o, (0, 0), 14)) * nube[..., None]
o = np.clip(o, 0, 255) / 255; o = o ** np.array([.80, .84, .86], np.float32); l = o @ np.array([.11, .59, .30], np.float32); nb = np.clip((o[..., 2] / np.maximum(o[..., 0], .01) - .70) / .22, 0, 1); nb = cv2.GaussianBlur(nb, (0, 0), 2)[..., None]      # las nubes, blancas y con la panza azulada; el azul, limpio
lc = np.clip((l - .52) / .40, 0, 1); lc = lc ** .85; bl = np.array([.80, .725, .67], np.float32) * (1 - lc[..., None]) + np.array([1.0, .995, .985], np.float32) * lc[..., None]; o = (o * (1 - .8 * nb) + bl * .8 * nb) * 255
el = E1 - (Y + .5) / NH * (E1 - E0); fila = np.median(o[int(NH * (1 - 3.2 / (E1 - E0)))], 0); print('horizonte (BGR)', fila.round()); BR = np.array([232, 218, 203], np.float32)              # por debajo de 2,6° en la foto hay montes: ahí, bruma
k = np.clip((el - 1.2) / 3.2, 0, 1); k = (k * k * (3 - 2 * k))[..., None]; o = o * k + (BR * .75 + fila * .25) * (1 - k); k = np.exp(-el / 5.0)[..., None] * .60; o = o * (1 - k) + BR * k
o = np.clip(o + np.random.default_rng(5).normal(0, .8, o.shape), 0, 255).astype(np.uint8); cv2.imwrite(D + '/../cielo.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 84])
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], cv2.resize(o, (2048, NH // 2), interpolation=cv2.INTER_AREA))
