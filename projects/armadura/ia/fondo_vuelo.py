"""El mar de nubes del vuelo (n12) sin él, y los muros de nubes para subir a través. Todo sale de las nubes del propio clip.

    /opt/vis/bin/python fondo_vuelo.py            deja out/ia/vuelo/{plano.npy (para restar), vista.npy (para verlo), telon_lejos.npy, telon_cerca.npy}   (BGR en luz lineal, float16; los muros, a la mitad y con su transparencia)
Antes hace falta out/ia/vuelo/T.npy (movimiento del fondo entre fotogramas: alinea.py)

Los fotogramas se alinean por las nubes y en cada píxel se queda de lo más oscuro (él, los chorros y su resplandor solo suman luz). Donde él tapa siempre, el cielo es un degradado liso y las nubes se siembran con trozos de las limpias,
más pequeñas y aplastadas cuanto más cerca del horizonte.
"""
import os
import subprocess

import cv2
import numpy as np

import mate

SAL = os.path.join(mate.OUT, 'vuelo')
W, H = 1080, 1920
YH = 900                                                    # el horizonte de nubes
SUCIO = [(-50, 860), (935, 860), (935, 1190), (660, 1420), (60, 1560), (-50, 1590)]          # nubes que él tapa o ilumina
LIMPIO = [(925, 930, 1080, 1250), (0, 1570, 420, 1920), (300, 1580, 760, 1920), (620, 1400, 1080, 1800), (560, 1500, 1080, 1920), (820, 1180, 1080, 1560)]


def video(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(mate.OUT, f), '-vf', 'fps=24,scale=1080:1920:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, H, W, 3)


def suave(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def siembra(z, sitios, b, r, k=1.0):
    """Pone trozos de nube en z (premultiplicado, con transparencia) en cada sitio (x, y, escala x, escala y, ganancia); k = tamaño de z respecto al vídeo."""
    alto, ancho = z.shape[:2]
    for xc, yc, ex, ey, g in sitios:
        x0, y0, x1, y1 = LIMPIO[r.integers(len(LIMPIO))]
        q = b[y0:y1, x0:x1]
        if r.random() < .5:
            q = q[:, ::-1]
        w, h = max(4, int((x1 - x0) * ex * k)), max(4, int((y1 - y0) * ey * k))
        q = cv2.resize(q, (w, h), interpolation=cv2.INTER_AREA if ex * k < 1 else cv2.INTER_LINEAR)
        gy, gx = np.mgrid[0:h, 0:w].astype(np.float32)
        d = np.sqrt(((gx - w / 2) / (w / 2)) ** 2 + ((gy - h / 2) / (h / 2)) ** 2)
        a = suave((1 - d) / .55) * suave((cv2.GaussianBlur(q.max(2), (0, 0), max(1, 9 * ex * k)) - .004) / .03)
        X0, Y0 = int(xc * k - w / 2), int(yc * k - h / 2)
        a0, b0, a1, b1 = max(0, X0), max(0, Y0), min(ancho, X0 + w), min(alto, Y0 + h)
        if a1 <= a0 or b1 <= b0:
            continue
        s = slice(b0 - Y0, b1 - Y0), slice(a0 - X0, a1 - X0)
        al, t = a[s][..., None], z[b0:b1, a0:a1]
        t[..., :3] = t[..., :3] * (1 - al) + q[s] * al * g
        t[..., 3:] = 1 - (1 - t[..., 3:]) * (1 - al)
    return z


def telon(b, alto, semilla, n, emin, emax, oscuro, k=.5):
    """Un muro de nubes: por abajo, la panza oscura; por arriba, cimas con luz."""
    r = np.random.default_rng(semilla)
    ys = r.uniform(.03 * alto, 1.03 * alto, n)
    sitios = []
    for y in ys:
        e = r.uniform(emin, emax)
        sitios.append((r.uniform(-60, W + 60), y, e, e * r.uniform(.7, 1), oscuro + (2.2 - oscuro) * max(0, 1 - y / alto) ** 1.5))
    return siembra(np.zeros((int(alto * k), int(W * k), 4), np.float32), sitios, b, r, k)


def repasa(p, semilla=5):
    """El mismo mar de nubes, para verlo sin él: los huecos oscuros y la costura de la derecha (x ≈ 890) se tapan con más nubes."""
    r = np.random.default_rng(semilla)
    o = p
    for x0, x1, d in ((195, 312, 355), (380, 430, 175), (715, 915, -195)):                                   # la raya del horizonte, con escalones: se copia de donde está limpia
        c = np.zeros((H, W), np.float32)
        c[868:938, x0:x1] = 1
        c = cv2.GaussianBlur(c, (0, 0), 9)[..., None]
        p = p * (1 - c) + np.roll(o, -d, 1) * c
    m = np.zeros((H, W), np.uint8)
    for q in ([(850, 880), (925, 880), (930, 1075), (915, 1210), (770, 1215), (680, 1165), (680, 1075), (840, 1060)], [(-40, 1375), (105, 1385), (112, 1475), (-40, 1485)],
              [(90, 985), (215, 985), (205, 1045), (100, 1045)]):
        cv2.fillPoly(m, [np.int32(q)], 255)
    a = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 13)[..., None]
    base = np.zeros((H, W, 4), np.float32)
    sitios = []

    def pon(x, y, k=1.0):                                   # más pequeñas y aplastadas cuanto más cerca del horizonte
        u = (y - YH) / 600
        e = (.16 + 1.15 * u) * k
        sitios.append((x, y, e * r.uniform(1.0, 1.5) * (1 + 1.3 * max(0, 1 - u / .3)), e * (.24 + .60 * min(1, u * 1.2)), 1.0))

    for y in np.sort(np.concatenate([np.geomspace(4, 175, 95) + YH, r.uniform(1075, 1210, 26)])):          # costura y hueco grande
        c = 890 if y < 1070 else 800
        pon(r.uniform(c - 90, c + 75) if y < 1070 else r.uniform(690, 915), y, r.uniform(.9, 1.35))
    for x, y in ((10, 1420), (70, 1440), (30, 1465), (95, 1415), (150, 1010), (120, 1025), (185, 1020)):
        pon(x, y, 1.1)
    for y in np.concatenate([r.uniform(915, 1045, 46), r.uniform(903, 935, 20)]):                             # huecos sueltos de la izquierda y la raya
        pon(r.uniform(-20, 700), y, r.uniform(.8, 1.15))
    siembra(base, sorted(sitios, key=lambda s: s[1]), p, r)
    y = np.arange(H, dtype=np.float32)[:, None, None]
    lejos = suave((y - YH) / 130)
    niebla = np.float32([.050, .022, .010]) * (1 - lejos) * .8
    hondo = np.float32([.0125, .0040, .0016]) * (.35 + .65 * lejos) + niebla
    z = p * (1 - a) + hondo * a
    nub = base[..., :3] * (.35 + .65 * lejos) + niebla * base[..., 3:]
    z = z * (1 - base[..., 3:]) + nub
    s = suave((y - (YH - 22)) / 44)
    return p * (1 - s) + z * s


if __name__ == '__main__':
    v, T = video('n12_p.mp4'), np.load(os.path.join(SAL, 'T.npy'))
    p, t = [], []
    for i in (0, 6, 12, 20, 30, 44, 58):
        m = cv2.dilate((cv2.resize(mate.lee('n12_p', i), (270, 480), interpolation=cv2.INTER_AREA) > .02).astype(np.uint8), np.ones((11, 11), np.uint8))
        p.append(cv2.warpAffine(v[i], T[i][:2], (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))
        t.append(cv2.warpAffine(cv2.resize(m, (W, H), interpolation=cv2.INTER_NEAREST), T[i][:2], (W, H), flags=cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE))
    p, l = np.stack(p), np.stack(p).astype(np.uint16).sum(3)
    l[np.stack(t) > 0] += 1000                              # donde está él no vale
    b = (np.take_along_axis(p, np.argsort(l, 0)[1][None, ..., None], 0)[0].astype(np.float32) / 255) ** 2.2      # el segundo más oscuro
    b = np.maximum(0, b)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    # cielo liso: el azul del horizonte que se va a negro (los colores, de la derecha del clip, donde no llegan los chorros)
    d = np.maximum(0, YH - y)
    cielo = np.float32([.052, .020, .0085]) * np.exp(-d / 120)[..., None] + np.float32([.020, .0070, .0036]) * np.exp(-d / 420)[..., None]
    r = np.random.default_rng(8)
    base = np.zeros((H, W, 4), np.float32)
    sitios = []
    for yc in np.concatenate([np.geomspace(5, 700, 330)]) + YH + 4:
        u = (yc - YH) / 600
        e = .16 + 1.15 * u
        sitios.append((r.uniform(-40, W + 40), yc, e * r.uniform(1.0, 1.5) * (1 + 1.3 * max(0, 1 - u / .3)), e * (.24 + .60 * min(1, u * 1.2)), 1.0))
    siembra(base, sitios, b, r)
    suelo = np.float32([.012, .0055, .0030])
    nubes = base[..., :3] + suelo * (1 - base[..., 3:])
    lejos = suave((y - YH) / 130)[..., None]                # las del fondo, comidas por la bruma azul
    nubes = nubes * (.35 + .65 * lejos) + np.float32([.050, .022, .010]) * (1 - lejos) * .8
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.int32(SUCIO)], 255)
    a = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 45)[..., None]
    r_ = b * (1 - a) + nubes * a
    s = suave((y - (YH - 22)) / 44)[..., None]
    r_ = cielo * (1 - s) + r_ * s
    np.save(os.path.join(SAL, 'plano.npy'), r_.astype(np.float16))
    np.save(os.path.join(SAL, 'vista.npy'), repasa(r_.astype(np.float16).astype(np.float32)).astype(np.float16))
    np.save(os.path.join(SAL, 'telon_lejos.npy'), telon(b, 5600, 3, 190, 1.2, 2.4, .35).astype(np.float16))
    np.save(os.path.join(SAL, 'telon_cerca.npy'), telon(b, 4400, 9, 60, 3.0, 5.0, .28).astype(np.float16))
