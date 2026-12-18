import numpy as np
from PIL import Image
from scipy import ndimage as ndi
im = np.asarray(Image.open('foto_limpia.png').convert('RGB')).astype(float)
lum = im @ np.array([0.299, 0.587, 0.114])
e = {}
for s1, s2 in [(1.0, 2.5), (2.5, 6.0)]:
    bp = ndi.gaussian_filter(lum, s1) - ndi.gaussian_filter(lum, s2)
    e[(s1, s2)] = ndi.gaussian_filter(bp * bp, 6) / np.maximum(ndi.gaussian_filter(lum, 6), 20) ** 2
r = np.log(e[(1.0, 2.5)] + 1e-6) - np.log(e[(2.5, 6.0)] + 1e-6)
np.save('textura.npy', np.stack([e[(1.0, 2.5)], e[(2.5, 6.0)]]))
def norm(a, lo, hi):
    return (np.clip((a - np.percentile(a, lo)) / (np.percentile(a, hi) - np.percentile(a, lo)), 0, 1) * 255).astype(np.uint8)
a = norm(np.log(e[(1.0, 2.5)] + 1e-6), 2, 99.5)
b = norm(r, 2, 99.5)
c = norm(lum, 1, 99.5)
box = (60, 200, 1180, 1000)
out = Image.new('L', (1120 * 3 // 2, 400))
for i, x in enumerate([c, a, b]):
    out.paste(Image.fromarray(x).crop(box).resize((560, 400)), (560 * i, 0))
out.save('textura.png')
