"""El plató del aterrizaje (n13) sin él, sin chorros y sin polvo, para verlo subir mientras cae.

    /opt/vis/bin/python plato.py        deja out/ia/vuelo/plato.npy   (BGR en luz lineal, float16)
"""
import os

import cv2
import numpy as np

import mate
from enlaces import rellena
from fondo_vuelo import SAL, H, W, video


if __name__ == '__main__':
    v = video('n13_p.mp4')
    fs = [0, 2, 4, 6, 8, 10]
    lin = np.stack([(v[f].astype(np.float32) / 255) ** 2.2 for f in fs])
    im = np.sort(lin, 0)[:2].mean(0)                        # lo más oscuro: quita reflejos y chorros que se mueven
    t = np.max([cv2.dilate((mate.lee('n13_p', f) > .02).astype(np.uint8), np.ones((25, 25), np.uint8)) for f in fs], 0)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    for a, b, g in (((330, 1330), (300, 1920), 105), ((520, 1360), (430, 1920), 105), ((880, 1180), (800, 1600), 90), ((860, 1200), (900, 1920), 110), ((585, 1560), (585, 1920), 120)):          # chorros y sus reflejos en el suelo
        d = np.float32(b) - a
        u = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1)
        t = np.maximum(t, (np.hypot(x - a[0] - u * d[0], y - a[1] - u * d[1]) < g).astype(np.uint8))
    t[:520] = 0
    m = cv2.GaussianBlur(t.astype(np.float32), (0, 0), 9)
    r = im.copy()                                           # pared y suelo se rellenan por separado para no mezclar el horizonte
    for z in (y < 1540, y >= 1540):
        q = rellena(im * z[..., None], np.maximum(m, 1 - z.astype(np.float32)).astype(np.float32)) * (.22 if z[0, 0] else .55)          # detrás de él no hay nada: casi negro
        r = np.where(z[..., None], im * (1 - m[..., None]) + q * m[..., None], r)
    gr = np.random.default_rng(3).normal(0, 1, (H // 2, W // 2, 1)).astype(np.float32)          # el suelo tiene grano
    gr = cv2.resize(cv2.GaussianBlur(gr, (0, 0), sigmaX=5, sigmaY=1.2), (W, H), interpolation=cv2.INTER_CUBIC)[..., None]
    r = r * (1 + .9 * gr * m[..., None] * (y >= 1540)[..., None])
    np.save(os.path.join(SAL, 'plato.npy'), np.maximum(r, 0).astype(np.float16))
