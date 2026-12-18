"""Clasificador tela/malla (regresión logística en numpy) con zonas marcadas a mano en la foto limpia."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
im = np.asarray(Image.open('foto_limpia.png').convert('RGB')).astype(float)
H, W, _ = im.shape
lum = im @ np.array([0.299, 0.587, 0.114])
mx, mn = im.max(2), im.min(2)
sat = (mx - mn) / np.maximum(mx, 1)
m6 = np.maximum(ndi.gaussian_filter(lum, 6), 15)
F = [lum / 255, sat, (im[..., 2] - im[..., 0]) / 255, ndi.gaussian_filter(lum, 4) / 255]
for s1, s2 in [(0.6, 1.2), (1.0, 2.0), (1.6, 3.2), (2.5, 5.0), (4.0, 8.0)]:
    bp = ndi.gaussian_filter(lum, s1) - ndi.gaussian_filter(lum, s2)
    F.append(np.log(ndi.gaussian_filter(bp * bp, 5) / m6 ** 2 + 1e-7))
# mínimos locales oscuros (agujeros de la malla): proporción de píxeles más oscuros que su entorno
loc = lum - ndi.gaussian_filter(lum, 2.0)
F.append(ndi.gaussian_filter((loc < -6).astype(float), 5))
F = np.stack(F, -1)
mu = F.reshape(-1, F.shape[-1]).mean(0); sd = F.reshape(-1, F.shape[-1]).std(0) + 1e-6
F = (F - mu) / sd
malla = [(210, 650, 360, 850), (610, 720, 760, 800), (940, 530, 1020, 720), (780, 300, 860, 380), (170, 860, 330, 930), (470, 840, 560, 900)]
tela = [(360, 350, 660, 500), (440, 620, 660, 760), (150, 500, 310, 560), (860, 420, 1010, 480), (580, 500, 760, 580), (700, 600, 880, 700)]
Xs, ys = [], []
for cajas, yv in [(malla, 1), (tela, 0)]:
    for x0, y0, x1, y1 in cajas:
        f = F[y0:y1:2, x0:x1:2].reshape(-1, F.shape[-1]); Xs.append(f); ys.append(np.full(len(f), yv))
X = np.concatenate(Xs); y = np.concatenate(ys).astype(float)
X1 = np.concatenate([X, np.ones((len(X), 1))], 1)
w = np.zeros(X1.shape[1])
peso = np.where(y == 1, 0.5 / y.mean(), 0.5 / (1 - y.mean()))
for it in range(3000):
    p = 1 / (1 + np.exp(-X1 @ w))
    g = X1.T @ ((p - y) * peso) / len(y) + 1e-3 * w
    w -= 0.5 * g
p = 1 / (1 + np.exp(-X1 @ w))
print('acierto entrenamiento', ((p > 0.5) == (y > 0.5)).mean().round(4))
P = 1 / (1 + np.exp(-(np.concatenate([F, np.ones(F.shape[:2] + (1,))], -1) @ w)))
P = ndi.gaussian_filter(P, 3)
lab2 = np.load('seg2.npy'); obj = lab2 > 0
lab = np.zeros((H, W), np.uint8); lab[obj] = 1; lab[obj & (P > 0.5)] = 2
for cls in (1, 2):
    m = lab == cls
    l, n = ndi.label(m)
    if n:
        tam = ndi.sum(m, l, range(1, n + 1))
        for k in np.where(tam < 2500)[0]:
            lab[l == k + 1] = 3 - cls
np.save('seg4.npy', lab); np.save('prob_malla.npy', P.astype(np.float32))
o = im.copy(); ed = np.zeros(obj.shape, bool)
for k in (0, 1, 2):
    m = lab == k; ed |= m ^ ndi.binary_erosion(m, iterations=2)
o[ed] = [255, 40, 40]
Image.fromarray(o.astype(np.uint8)).crop((60, 200, 1180, 1000)).save('seg4_bordes.png')
print((lab == 1).sum(), (lab == 2).sum())
