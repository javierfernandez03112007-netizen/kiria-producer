"""Segmenta la foto LIMPIA (sin etiquetas): 0 fondo, 1 tela blanca, 2 malla gris. Guarda también el peso (0.5 en lo rellenado)."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
im = np.asarray(Image.open('foto_limpia.png').convert('RGB')).astype(float)
H, W, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
lum = 0.299 * r + 0.587 * g + 0.114 * b
mx, mn = im.max(2), im.min(2)
sat = (mx - mn) / np.maximum(mx, 1)
azul = (b - r > 18) & (lum < 140)
blanco = (lum > 175) & (sat < 0.15)
gris = (~azul) & (~blanco) & (sat < 0.22) & (lum > 35)
lab = np.zeros((H, W), np.uint8)
lab[blanco] = 1; lab[gris] = 2
lab2 = lab.copy()
for k in (1, 2):
    m = lab == k
    m = ndi.binary_opening(m, iterations=1)
    m = ndi.binary_closing(m, iterations=3)
    lab2[m] = k
# objeto = mayor componente conexa de (1|2), con huecos rellenos
obj = (lab2 == 1) | (lab2 == 2)
l, n = ndi.label(obj)
tam = ndi.sum(obj, l, range(1, n + 1))
obj = l == (np.argmax(tam) + 1)
obj = ndi.binary_fill_holes(obj)
lab2[~obj] = 0
lab2[obj & (lab2 == 0)] = 2
np.save('seg2.npy', lab2)
masc = np.asarray(Image.open('foto_limpia_mascara.png')) > 0
peso = np.where(ndi.binary_dilation(masc, iterations=6), 0.5, 1.0)
np.save('peso2.npy', peso)
col = np.array([[20, 30, 70], [235, 235, 235], [120, 120, 120]], np.uint8)
Image.fromarray(col[lab2]).save('seg2.png')
print('ok', (lab2 == 1).sum(), (lab2 == 2).sum())
