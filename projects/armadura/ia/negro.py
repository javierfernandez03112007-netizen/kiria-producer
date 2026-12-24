"""Lleva a negro puro la parte de abajo (o de arriba) de una imagen generada. uso: negro.py ENTRADA SALIDA y0 y1 [arriba0 arriba1]"""
import os
import sys

import numpy as np
from PIL import Image

from hf import OUT

e, s, y0, y1 = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
im = np.asarray(Image.open(os.path.join(OUT, e + '.png')).convert('RGB')).astype(np.float32)
y = np.linspace(0, 1, im.shape[0])[:, None, None]
t = np.clip((y1 - y) / (y1 - y0), 0, 1)
m = t * t * (3 - 2 * t)
if len(sys.argv) > 6:
    a0, a1 = float(sys.argv[5]), float(sys.argv[6])
    u = np.clip((y - a0) / (a1 - a0), 0, 1)
    m = m * (u * u * (3 - 2 * u))
Image.fromarray((im * m).astype(np.uint8)).save(os.path.join(OUT, s + '.png'))
