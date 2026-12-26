"""/opt/vis/bin/python web/recorte.py <negro.png> <blanco.png> <salida.png>: saca la pieza con fondo transparente a partir de la misma imagen sobre negro y sobre blanco"""
import cv2, numpy as np, sys
n, b = [cv2.imread(p).astype(np.float32) / 255 for p in sys.argv[1:3]]; a = np.clip(1 - (b - n).mean(2), 0, 1); a = np.where(a > .985, 1, np.where(a < .012, 0, a)); c = np.where(a[..., None] > 0, n / np.maximum(a, .02)[..., None], 0)
cv2.imwrite(sys.argv[3], np.dstack([np.clip(c, 0, 1), a]) * 255); ys, xs = np.where(a > .1); print(sys.argv[3], 'ocupa', xs.min(), ys.min(), xs.max(), ys.max())
