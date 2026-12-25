"""La estratosfera de la versión 4: sobre el clip del vuelo (n12: él, sus chorros y un mar de nubes de verdad) se pinta, POR DETRÁS de él, el borde curvo de la Tierra con su aire, el Sol a punto de salir y las estrellas.

    from planeta import sobre_la_tierra
    im = sobre_la_tierra(im, m, n)          im = fotograma del clip (uint8), m = su recorte (mate.lee), n = número de fotograma
Los colores del aire (naranja pegado al suelo, blanco, celeste, azul y negro) son los que da la atmósfera calculada rayo a rayo de projects/nvidia_espacio/web/tierra.js; aquí van dibujados para poder ponerlos donde hacen falta.
"""
from functools import lru_cache

import cv2
import numpy as np

W, H = 1080, 1920
LUT = (np.arange(256, dtype=np.float32) / 255) ** 2.2
BORDE = dict(x=470, y=868, R=2500, sol=865)                 # cima del arco, radio (px) y dónde está el Sol


@lru_cache(4)
def cielo(dx=0, dy=0):
    """Luz del borde de la Tierra, el Sol y las estrellas, en lineal (BGR). dx, dy = desplazamiento del fondo."""
    x, y = np.meshgrid(np.arange(W, dtype=np.float32) + .5 - dx, np.arange(H, dtype=np.float32) + .5 - dy)
    d = BORDE['R'] - np.hypot(x - BORDE['x'], y - BORDE['y'] - BORDE['R'])
    d = -d                                                  # px por encima del borde (negativo: suelo)
    a = np.abs(x - BORDE['sol'])
    lado = .30 + .70 * np.exp(-(a / 430) ** 2) + .35 * np.exp(-(a / 150) ** 2)          # más luz cerca de por donde sale el Sol
    r = np.zeros((H, W, 3), np.float32)

    def capa(col, k, arriba, abajo, extra=1.0):
        g = np.where(d >= 0, np.exp(-np.maximum(d, 0) / arriba), np.exp(np.minimum(d, 0) / abajo)) * lado * extra * k
        for c in range(3):
            r[..., c] += g * col[2 - c]
    capa((.80, .93, 1.0), 1.05, 5.5, 2.6)                   # la línea fina, casi blanca
    capa((.10, .46, 1.0), .62, 19, 7)                       # celeste
    capa((.03, .15, .62), .22, 58, 26)                      # azul
    capa((.02, .07, .26), .10, 150, 120)                    # el aire que se pierde en lo negro, y la bruma sobre las nubes del fondo
    capa((1.0, .42, .10), .95, 5.0, 9.0, np.exp(-(a / 235) ** 2))                       # naranja: el Sol a ras del suelo
    # el Sol, asomando
    ys = BORDE['y'] + BORDE['R'] - np.sqrt(BORDE['R'] ** 2 - (BORDE['sol'] - BORDE['x']) ** 2)
    q = np.hypot(x - BORDE['sol'], y - ys + 2)
    sol = 5.0 * np.exp(-(q / 7.5) ** 2) + .85 * np.exp(-q / 16) + .16 * np.exp(-q / 70) + .035 * np.exp(-q / 230)
    sol += .55 * np.exp(-np.abs(y - ys + 2) / 2.2) * np.exp(-a / 210)                   # destello del objetivo, a lo ancho
    for c, v in enumerate((.62, .86, 1.0)):
        r[..., c] += sol * v
    return r + estrellas(dx, dy) * np.clip((d - 60) / 260, 0, 1)[..., None]


@lru_cache(2)
def estrellas(dx=0, dy=0):
    rng, r = np.random.default_rng(11), np.zeros((H, W, 3), np.float32)
    for _ in range(760):
        x, y, b, t = rng.uniform(0, W) + dx, rng.uniform(0, 900) + dy, .05 + 1.1 * rng.random() ** 7, rng.random()
        s = .62 + .45 * b
        x0, y0 = int(x) - 3, int(y) - 3
        if not (0 <= x0 < W - 7 and 0 <= y0 < H - 7):
            continue
        gy, gx = np.mgrid[y0:y0 + 7, x0:x0 + 7] + .5
        g = np.exp(-((gx - x) ** 2 + (gy - y) ** 2) / (2 * s * s)) * b
        r[y0:y0 + 7, x0:x0 + 7] += g[..., None] * np.float32([1.0, .92 - .1 * t, .78 + .3 * (1 - t)])
    return r


def sobre_la_tierra(im, m, n=0, lineal=False, dx=0, dy=0):
    a = cv2.LUT(im, LUT)
    fig = cv2.GaussianBlur(m, (0, 0), .8)
    # donde el clip ya brilla (chorros, halo) el fondo se nota menos: se suma como luz, sin quemar
    c = cielo(dx, dy) * (1 - fig)[..., None]
    r = a + c * (1 - np.clip(a, 0, 1)) ** 1.0
    return r if lineal else (np.clip(r, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)
