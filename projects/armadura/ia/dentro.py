"""Plano dentro del casco hecho con dos fotos (c11_ini: a oscuras, c11_fin: visera a tope): la luz parpadea y se enciende, los ojos se entornan (flujo óptico entre las dos fotos),
y la cámara avanza con profundidad: el casco, más cerca, crece más deprisa que la cara. No cuesta créditos de vídeo."""
import os

import cv2
import numpy as np

from hf import OUT

W, H, FPS = 1080, 1920, 24


def lee(f):
    im = cv2.imread(os.path.join(OUT, f))
    e = max(W / im.shape[1], H / im.shape[0]) * 1.03
    im = cv2.resize(im, None, fx=e, fy=e, interpolation=cv2.INTER_AREA if e < 1 else cv2.INTER_LANCZOS4)
    y, x = (im.shape[0] - H) // 2, (im.shape[1] - W) // 2
    return im[y:y + H, x:x + W]


def flujo(a, b):
    """De a a b, sin que moleste el cambio de luz: se compara el detalle local, no el brillo. Suave y pequeño: solo párpados y boca."""
    def norma(x):
        g = cv2.cvtColor(cv2.resize(x, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32)
        d = g - cv2.GaussianBlur(g, (0, 0), 12)
        s = np.sqrt(cv2.GaussianBlur(d * d, (0, 0), 16)) + 2.5
        return np.clip(d / s * 42 + 128, 0, 255).astype(np.uint8)
    f = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(norma(a), norma(b), None)
    f = np.dstack([cv2.GaussianBlur(cv2.medianBlur(np.clip(f[..., i], -14, 14), 5), (0, 0), 7) for i in (0, 1)])
    return cv2.resize(f, (W, H)) * 2


def suave(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


LUZ = [(0.00, 0.08), (0.12, 0.08), (0.13, 0.45), (0.20, 0.38), (0.21, 0.09), (0.32, 0.09), (0.33, 0.72), (0.41, 0.58), (0.42, 0.14), (0.49, 0.14), (0.50, 0.62), (0.70, 1.0), (9, 1.0)]


def cuadros_dentro(dur):
    a, b = lee('c11_ini.png'), lee('c11_fin.png')
    f = flujo(a, b)
    a, b = a.astype(np.float32), b.astype(np.float32)
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    cx, cy = W * .5, H * .455
    r = np.sqrt(((gx - cx) / (W * .40)) ** 2 + ((gy - cy) / (H * .37)) ** 2)
    cerca = cv2.GaussianBlur(suave((r - .80) / .75).astype(np.float32), (0, 0), 25)
    sombra = (.90 - .30 * suave((r - .55) / .9))[..., None].astype(np.float32)      # al asentarse la luz cae hacia los bordes: que no quede plana
    rng, n = np.random.default_rng(3), int(round(dur * FPS))
    ruido = [cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), .8) * 3.0 for _ in range(5)]
    for i in range(n):
        t, u = i / FPS, i / max(1, n - 1)
        luz = float(np.interp(t, *zip(*LUZ)))
        m = float(suave((t - .66) / .40))
        z = 1 + u * (.045 + .075 * cerca)
        tx, ty = 2.2 * np.sin(t * 3.1) + 1.2 * np.sin(t * 7.3 + 1), 2.6 * np.sin(t * 2.6 + .7) + 1.1 * np.sin(t * 6.1)
        mx, my = (cx + (gx - cx) / z + tx).astype(np.float32), (cy + (gy - cy) / z + ty).astype(np.float32)
        fx, fy = cv2.remap(f[..., 0], mx, my, cv2.INTER_LINEAR), cv2.remap(f[..., 1], mx, my, cv2.INTER_LINEAR)
        pa = cv2.remap(a, mx - fx * m, my - fy * m, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        x = pa * luz
        if m > 0:
            pb = cv2.remap(b, mx + fx * (1 - m), my + fy * (1 - m), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            x = x * (1 - m) + pb * m * (sombra + (1.06 - sombra) * float(np.exp(-max(0, t - 1.00) / .16)))
        yield np.clip(x + ruido[i % 5][..., None] * (.35 + .65 * luz), 0, 255).astype(np.uint8)


if __name__ == '__main__':
    import subprocess
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p',
                          os.path.join(OUT, 'dentro.mp4')], stdin=subprocess.PIPE)
    for im in cuadros_dentro(1.9):
        p.stdin.write(im.tobytes())
    p.stdin.close()
    p.wait()
