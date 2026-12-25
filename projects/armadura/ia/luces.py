"""Electricidad y resplandores, en luz lineal, para los enlaces de la versión 4: rayos que se ramifican, chispazo con destello de objetivo y luz que baña lo que hay cerca."""
import cv2
import numpy as np


def quebrado(rng, a, b, rug=.17, n=6):
    """Un rayo de a a b: parte el tramo por la mitad y lo desvía, una y otra vez."""
    p = np.float64([a, b])
    for i in range(n):
        d = p[1:] - p[:-1]
        nor = np.stack([-d[:, 1], d[:, 0]], 1)
        m = (p[1:] + p[:-1]) / 2 + nor * rng.normal(0, rug * (.93 ** i), len(d))[:, None]
        q = np.empty((2 * len(p) - 1, 2))
        q[::2], q[1::2] = p, m
        p = q
    return p


class Rayos:
    """Lienzo de rayos de un fotograma. linea(a, b, luz, grosor) en píxeles de la pantalla a tamaño completo; luz() devuelve la imagen sumable (h, w, 3), BGR lineal."""
    def __init__(s, w, h, E, semilla):
        s.w, s.h, s.E, s.rng = w, h, E, np.random.default_rng(semilla)
        s.q = 2 if E > .7 else 1                            # se dibuja al doble y se reduce: bordes limpios
        s.z = np.zeros((h * s.q, w * s.q), np.float32)
        s.hay = False

    def trazo(s, p, luz, gr):
        k, sh = s.E * s.q, 5
        c = np.zeros_like(s.z, np.uint8) if False else None
        x0, y0 = np.floor(p.min(0) * k - 8).astype(int)
        x1, y1 = np.ceil(p.max(0) * k + 8).astype(int)
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(s.z.shape[1], x1), min(s.z.shape[0], y1)
        if x1 - x0 < 2 or y1 - y0 < 2:
            return
        c = np.zeros((y1 - y0, x1 - x0), np.uint8)
        q = np.int32((p * k - (x0, y0)) * 2 ** sh)
        g = gr * k
        cv2.polylines(c, [q], False, 255 if g >= 1 else int(255 * max(.15, g)), max(1, int(round(g))), cv2.LINE_AA, sh)
        z = s.z[y0:y1, x0:x1]
        np.maximum(z, c.astype(np.float32) * (luz / 255), out=z)
        s.hay = True

    def rayo(s, a, b, luz=1.0, gr=3.0, ramas=3, rug=.17, prof=0):
        a, b = np.float64(a), np.float64(b)
        largo = np.hypot(*(b - a))
        if largo < 3:
            return
        p = quebrado(s.rng, a, b, rug, 4 if largo < 60 else 6 if largo < 400 else 7)
        # más vivo donde nace
        m = len(p) // 2
        s.trazo(p[:m + 1], luz, gr)
        s.trazo(p[m:], luz * .8, gr * .8)
        if prof < 2:
            for _ in range(s.rng.poisson(ramas)):
                i = s.rng.integers(len(p) // 8, len(p) - 2)
                d = p[min(len(p) - 1, i + 4)] - p[i]
                an = np.arctan2(d[1], d[0]) + s.rng.choice((-1, 1)) * s.rng.uniform(.35, 1.1)
                l = largo * s.rng.uniform(.14, .42)
                s.rayo(p[i], p[i] + l * np.float64([np.cos(an), np.sin(an)]), luz * .55, max(.7, gr * .5), ramas * .5, rug * 1.15, prof + 1)

    def luz(s, halo=1.0):
        if not s.hay:
            return None
        z = cv2.resize(s.z, (s.w, s.h), interpolation=cv2.INTER_AREA) if s.q > 1 else s.z
        e = s.E
        r = z[..., None] * np.float32([1.9, 1.75, 1.6])
        q = cv2.resize(z, (max(1, s.w // 4), max(1, s.h // 4)), interpolation=cv2.INTER_AREA)
        for sig, k, col in ((3.0, 1.5, (1.0, .72, .50)), (9, 2.0, (1.0, .52, .26)), (30, 2.4, (1.0, .42, .20)), (90, 2.2, (1.0, .45, .28))):
            if sig * e / 4 < 1:
                g = cv2.GaussianBlur(z, (0, 0), max(.4, sig * e))
            else:
                g = cv2.resize(cv2.GaussianBlur(q, (0, 0), sig * e / 4), (s.w, s.h), interpolation=cv2.INTER_LINEAR)
            r = r + (g * k * halo)[..., None] * np.float32(col)
        return r


def rejilla(w, h, E):
    return np.meshgrid((np.arange(w, dtype=np.float32) + .5) / E, (np.arange(h, dtype=np.float32) + .5) / E)


def chispazo(X, Y, x, y, fuerza, tam=1.0, color=(1.0, .90, .78), raya=1.0, velo=1.0, giro=0.0):
    """El núcleo de una chispa grande vista por un objetivo: centro quemado, corona de puntas, bruma y un destello a lo ancho. tam = 1: el centro blanco mide unos 30 px de radio."""
    dx, dy = X - x, Y - y
    d = np.sqrt(dx * dx + dy * dy) / tam
    an = np.arctan2(dy, dx) + giro
    pico = np.clip(1 + .50 * np.cos(an * 7 + 1.3) * np.cos(an * 3 - .7) + .35 * np.cos(an * 13 + 4) * np.cos(an * 5), .3, 2.4)         # corona irregular
    g = 5.0 * np.exp(-(d / 20) ** 2) + 1.15 * np.exp(-d / (30 * pico)) + velo * (.13 * np.exp(-d / 150) + .022 * np.exp(-d / 420))
    r = np.stack([g * c for c in color], 2)
    if raya:
        l = raya * (.9 * np.exp(-np.abs(dy) / (2.6 * tam)) * np.exp(-np.abs(dx) / (110 * tam)) + .10 * np.exp(-np.abs(dy) / (10 * tam)) * np.exp(-np.abs(dx) / (190 * tam)))
        r += l[..., None] * np.float32([1.0, .62, .36])
    return (r * fuerza).astype(np.float32)


def bano(X, Y, x, y, cerca, r1, lejos, r2):
    """Cuánto ilumina un punto de luz a lo que tiene al lado (r1) y a lo que está más al fondo (r2)."""
    d2 = (X - x) ** 2 + (Y - y) ** 2
    return cerca * np.exp(-d2 / (r1 * r1)) + lejos / (1 + d2 / (r2 * r2))
