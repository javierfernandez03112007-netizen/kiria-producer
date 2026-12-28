# EL CIELO de «¡No te bajes!» (de projects/bomberados_sonido/web/campo/hornear/cielo.py, con más campo: az −22…64°, hasta 80° de altura, porque el dron mira en contrapicado; el patio lo pone en espejo): la foto de verdad (Poly Haven, kloofendal_48d_partly_cloudy, CC0; la versión de 8192 px), el trozo hacia donde mira el dron, ampliada con detalle fino en los bordes de las nubes para que a fov 20 no salga blanda.
import numpy as np, cv2, os, sys
D = os.path.dirname(os.path.abspath(__file__)); im = cv2.imread(D + '/../../../../../bomberados/plantillas/realismo/cache/ph/hdri/kloofendal_48d_partly_cloudy_tonemapped.jpg'); H, W = im.shape[:2]
C, AZ, E0, E1 = 842 / 2000 - 21 / 360, 43.0, 0.0, 80.0; q = W / 360; u0 = C * W - AZ * q; v0 = H / 2 - E1 * q; NW, NH = 3584, int(3584 * (E1 - E0) / (2 * AZ)); s = NW / (2 * AZ * q)
def ru(n, m, sd): g = np.random.default_rng(sd).normal(0, 1, (m, n)).astype(np.float32); return cv2.resize(g, (NW, NH), interpolation=cv2.INTER_CUBIC)
X, Y = np.meshgrid(np.arange(NW, dtype=np.float32), np.arange(NH, dtype=np.float32)); base = cv2.remap(im, u0 + X / s, v0 + Y / s, cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP).astype(np.float32); base = cv2.GaussianBlur(base, (0, 0), .9)
g = base[..., 2] - .55 * base[..., 0]; nube = np.clip((base[..., 2] / np.maximum(base[..., 0], 1) - .62) / .3, 0, 1); borde = cv2.GaussianBlur(np.abs(nube - cv2.GaussianBlur(nube, (0, 0), 7)), (0, 0), 5); borde = np.clip(borde * 5, 0, 1)
dx = 2.3 * ru(NW // 9, NH // 9, 1) + 1.3 * ru(NW // 4, NH // 4, 2); dy = 2.3 * ru(NW // 9, NH // 9, 3) + 1.3 * ru(NW // 4, NH // 4, 4); k = borde + .12 * nube
o = cv2.remap(base, X + dx * k, Y + dy * k, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); o = o + 1.1 * (o - cv2.GaussianBlur(o, (0, 0), 2.6)) * nube[..., None] + .35 * (o - cv2.GaussianBlur(o, (0, 0), 14)) * nube[..., None]
# el atardecer: el azul se vuelve a pintar (de crema y melocotón en el horizonte a azul hondo arriba) y las nubes de la foto se encienden por la derecha, con la panza malva
o = np.clip(o, 0, 255) / 255; el = (E1 - (Y + .5) / NH * (E1 - E0)); az = (X + .5) / NW * 2 * AZ - AZ
def sm(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
sv = cv2.GaussianBlur(o, (0, 0), 4.5); ka = sm(13, 5, el)[..., None]; oc = o * (1 - ka) + sv * ka; r_ = oc[..., 2] / np.maximum(oc[..., 0], .01); base_r = np.median(r_[:, ::8], 1); base_r = cv2.GaussianBlur(np.minimum(base_r, np.percentile(r_[:, ::8], 25, axis=1))[:, None].astype(np.float32), (1, 201), 40)
nb = sm(.05, .27 + .10 * sm(12, 4, el), r_ - base_r); l = oc @ np.array([.11, .59, .30], np.float32); nb = nb * sm(1.0, 4.2, el) * sm(72, 63, el)
P = np.float32([[0, 238, 212, 178], [1.8, 236, 210, 182], [3.8, 226, 200, 190], [6.5, 200, 190, 204], [11, 158, 174, 207], [20, 110, 146, 190], [28, 88, 126, 178], [39, 76, 113, 168], [58, 66, 101, 157], [80, 60, 92, 148]]); cie = np.dstack([np.interp(el, P[:, 0], P[:, c]) for c in (3, 2, 1)]).astype(np.float32) / 255
ca = (sm(-10, 34, az) * np.exp(-el / 13))[..., None]; cie = cie * (1 - .26 * ca) + np.float32([.62, .82, .99]) * .26 * ca                                             # más cálido hacia el sol (a la derecha)
luz = np.zeros_like(nb)
for d, w in ((14, .30), (40, .38), (100, .32)): b = cv2.GaussianBlur(nb, (0, 0), d * .55); M_ = np.float32([[1, 0, -d * .92], [0, 1, d * .38]]); luz += w * (b - cv2.warpAffine(b, M_, (NW, NH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))
fino = l - cv2.GaussianBlur(l, (0, 0), 16); med = cv2.GaussianBlur(l, (0, 0), 5) - cv2.GaussianBlur(l, (0, 0), 60); lu = np.clip(.40 + 1.35 * luz + 1.7 * fino + 1.1 * med + .5 * (l - .72), 0, 1)
P2 = np.float32([[0, 128, 122, 152], [.30, 164, 150, 172], [.52, 216, 184, 172], [.75, 250, 220, 180], [1, 255, 243, 218]]); nu = np.dstack([np.interp(lu, P2[:, 0], P2[:, c]) for c in (3, 2, 1)]).astype(np.float32) / 255
lej = np.exp(-el / 4.5)[..., None] * .60; nu = nu * (1 - lej) + cie * lej; k = (nb * .97)[..., None]; o = (cie * (1 - k) + nu * k) * 255
o = np.clip(o + np.random.default_rng(5).normal(0, 1.3, o.shape[:2])[..., None], 0, 255).astype(np.uint8); cv2.imwrite(D + '/../cielo.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 86])
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], cv2.resize(o, (NW // 3, NH // 3), interpolation=cv2.INTER_AREA))
