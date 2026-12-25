"""Piezas sueltas del traje, recortadas de los propios clips (vuelan sobre negro), para que pasen por delante de la cámara cuando le da la vuelta."""
import os
import subprocess
from functools import lru_cache

import cv2
import numpy as np

from hf import OUT

LUT = (np.arange(256, dtype=np.float32) / 255) ** 2.2
# fotograma 6 de n5 (los pies): caja, umbral y contorno aproximado (en píxeles de la caja con su margen de 60)
SITIOS = {'espinilla': ((52, 540, 290, 1040), 30, [(75, 185), (130, 130), (180, 70), (235, 70), (275, 190), (265, 260), (235, 320), (230, 420), (262, 480), (250, 520), (185, 560), (140, 520), (150, 420), (85, 260)]),
          'costado': ((0, 960, 310, 1360), 30, [(66, 88), (90, 82), (160, 78), (250, 150), (320, 260), (362, 325), (340, 362), (292, 400), (180, 312), (100, 190), (64, 112)]),
          'pua': ((826, 160, 1072, 660), 26, [(215, 98), (285, 66), (318, 72), (292, 220), (222, 380), (160, 545), (128, 552), (98, 420), (95, 362), (74, 350), (78, 312), (118, 238), (178, 176)]),
          'puno': ((706, 936, 990, 1330), 22, [(178, 128), (230, 72), (292, 78), (328, 130), (338, 210), (292, 312), (222, 352), (170, 420), (122, 420), (108, 330), (100, 270), (130, 220)])}


def _cuadro(clip, n):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.4f' % (n / 24), '-i', os.path.join(OUT, clip), '-frames:v', '1', '-vf', 'scale=1080:1920:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(1920, 1080, 3)


@lru_cache(None)
def pieza(n):
    """(alto, ancho, 4): color en luz lineal ya multiplicado por su recorte, y recorte. Con margen negro alrededor."""
    (x0, y0, x1, y1), u, pol = SITIOS[n]
    im = cv2.copyMakeBorder(_cuadro('n5_p.mp4', 6)[y0:y1, x0:x1], 60, 60, 60, 60, cv2.BORDER_CONSTANT)
    b = (cv2.GaussianBlur(im, (0, 0), 1.5).max(2) > u).astype(np.uint8)
    b = b * cv2.fillPoly(np.zeros_like(b), [np.int32(pol)], 1)
    b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    k, l, st, _ = cv2.connectedComponentsWithStats(b)
    b = (l == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8)          # solo la pieza grande
    c, _ = cv2.findContours(b, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = cv2.drawContours(np.zeros_like(b), c, -1, 255, -1)
    m = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3), np.uint8)).astype(np.float32) / 255, (0, 0), 1.6)
    return np.dstack([cv2.LUT(im, LUT) * m[..., None], m])


@lru_cache(None)
def borrosa(n, s):
    """La misma, desenfocada s px (de los suyos): pasa cerca del objetivo."""
    return cv2.GaussianBlur(pieza(n), (0, 0), s)


def pon(r, q, m, luz=1.0):
    """Pega la pieza q con la matriz m (de sus píxeles a los de r), solo donde cae."""
    h, w = r.shape[:2]
    e = np.float64([[0, 0, 1], [q.shape[1], 0, 1], [0, q.shape[0], 1], [q.shape[1], q.shape[0], 1]]).T
    p = m @ e
    x0, y0, x1, y1 = max(0, int(p[0].min())), max(0, int(p[1].min())), min(w, int(np.ceil(p[0].max()))), min(h, int(np.ceil(p[1].max())))
    if x1 <= x0 or y1 <= y0:
        return r
    t = m.copy()
    t[:, 2] -= (x0, y0)
    z = cv2.warpAffine(q, t, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    d = r[y0:y1, x0:x1]
    d[:] = d * (1 - z[..., 3:]) + z[..., :3] * luz
    return r
