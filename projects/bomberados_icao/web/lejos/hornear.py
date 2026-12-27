# pasa a webp lo que hornea hornear.mjs:  python3 -I hornear.py <carpeta de los png> <web/lejos>
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
A, B = sys.argv[1:3]
Image.open(f'{A}/cielo.png').convert('RGB').save(f'{B}/cielo.webp', quality=95, method=6)
Image.open(f'{A}/suelo.png').convert('RGB').save(f'{B}/suelo.webp', quality=90, method=6)
a = np.asarray(Image.open(f'{A}/arboles.png').convert('RGBA')).astype(float); m = a[..., 3] > 60; i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True)
c = np.concatenate([a[..., :3][tuple(i)], a[..., 3:]], 2).astype('uint8'); Image.fromarray(c, 'RGBA').save(f'{B}/arboles.webp', lossless=True, exact=True, method=6)
