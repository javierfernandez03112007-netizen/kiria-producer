"""Nitidez de verdad para los borradores a 480p, sin pagar el final: el detalle fino sale de las fotos clave en 2K (la primera y la última del plano) y se lleva a cada fotograma
siguiendo el movimiento (flujo óptico). Donde la foto y el fotograma no coinciden (algo que pasa por delante, desenfoque de movimiento) no se toca nada.

    /opt/vis/bin/python detalle.py v1 [v5 v6]            → out/ia/vN_d.mp4 (1080×1920, con el sonido propio del borrador)
    /opt/vis/bin/python detalle.py prueba v6 2.0         → comparación antes/después de un instante
"""
import os
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np

from hf import OUT

W, H, FPS = 1080, 1920, 24
# plano: foto inicial, foto final (o None), tramo que se usa en el montaje
CLIPS = {'v1': ('g0_m', None, 0.0, 3.45), 'v5': ('c5_a', 'c5_z', 1.45, 4.80), 'v6': ('c6_k', 'c6_fin4', 0.25, 5.90)}


def lee_clip(n):
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', os.path.join(OUT, n + '_b.mp4')], capture_output=True, text=True)
    w, h = map(int, p.stdout.strip().strip(',').split(',')[:2])
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, n + '_b.mp4'), '-vf', 'fps=%d' % FPS, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, h, w, 3)


def grande(im):
    """Llena 1080×1920 como lo hace el montaje."""
    e = max(W / im.shape[1], H / im.shape[0])
    im = cv2.resize(im, (max(W, round(im.shape[1] * e)), max(H, round(im.shape[0] * e))), interpolation=cv2.INTER_LANCZOS4 if e > 1 else cv2.INTER_AREA)
    y, x = (im.shape[0] - H) // 2, (im.shape[1] - W) // 2
    return im[y:y + H, x:x + W]


def gris(x):
    g = cv2.cvtColor(cv2.resize(x, (W // 2, H // 2), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    return cv2.createCLAHE(3.0, (8, 8)).apply(g)                        # sube las sombras: el fondo es negro y el acero, oscuro


class Foto:
    def __init__(s, nombre, wh):
        im = cv2.imread(os.path.join(OUT, nombre + '.png'))
        im = cv2.resize(im, (wh[0] * 4, wh[1] * 4), interpolation=cv2.INTER_AREA if im.shape[1] > wh[0] * 4 else cv2.INTER_CUBIC)      # mismo encuadre que el clip
        bajo = cv2.resize(cv2.resize(im, wh, interpolation=cv2.INTER_AREA), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_LANCZOS4)   # la foto tal como la vería el borrador
        s.alto, s.bajo = grande(im).astype(np.float32), grande(bajo).astype(np.float32)
        s.det = s.alto - s.bajo
        s.g, s.fl = gris(s.bajo.astype(np.uint8)), None

    def lleva(s, u, g):
        """Detalle de la foto colocado sobre el fotograma u, y cuánto fiarse en cada punto."""
        d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        d.setFinestScale(1)
        ida = d.calc(g, s.g, None if s.fl is None else s.fl.copy())
        vue = d.calc(s.g, g, None)
        s.fl = ida
        hh, ww = g.shape
        gx, gy = np.meshgrid(np.arange(ww, dtype=np.float32), np.arange(hh, dtype=np.float32))
        v = cv2.remap(vue, gx + ida[..., 0], gy + ida[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        ciclo = np.hypot(*(np.moveaxis(ida + v, 2, 0)))                 # ir y volver tiene que acabar en el mismo sitio
        F = cv2.resize(cv2.GaussianBlur(ida, (0, 0), 1.2), (W, H)) * 2
        GX, GY = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
        mx, my = GX + F[..., 0], GY + F[..., 1]
        det = cv2.remap(s.det, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
        baj = cv2.remap(s.bajo, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        # las medidas locales van a mitad de tamaño: son suaves y así tarda la cuarta parte
        a, b = (cv2.resize(q, (W // 2, H // 2), interpolation=cv2.INTER_AREA).mean(2) for q in (u, baj))
        ma, mb = cv2.GaussianBlur(a, (0, 0), 7), cv2.GaussianBlur(b, (0, 0), 7)
        sa, sb = np.sqrt(cv2.GaussianBlur((a - ma) ** 2, (0, 0), 7)) + 2, np.sqrt(cv2.GaussianBlur((b - mb) ** 2, (0, 0), 7)) + 2
        k = np.clip(sa / sb, .3, 1.5)                                    # misma fuerza que la luz de este instante
        dif = cv2.GaussianBlur(np.abs((a - ma) - (b - mb) * k), (0, 0), 2.5) / (sa * .55 + 1.5)
        c = cv2.GaussianBlur((np.exp(-(dif / .55) ** 2) * np.exp(-(ciclo / 1.6) ** 2)).astype(np.float32), (0, 0), 2.5)
        k, c = (cv2.resize(q.astype(np.float32), (W, H)) for q in (k, c))
        return det * k[..., None], c


def mejora(u, fotos, pesos):
    g = gris(u.astype(np.uint8))
    num, den = np.zeros_like(u), np.zeros(u.shape[:2], np.float32) + 1e-4
    mejor = np.zeros(u.shape[:2], np.float32)
    for f, p in zip(fotos, pesos):
        if p <= 0.01:
            continue
        d, c = f.lleva(u, g)
        q = c * c * p
        num += d * q[..., None]
        den += q
        mejor = np.maximum(mejor, c * min(1, p * 3))
    return u + num / den[..., None] * np.clip(mejor * 1.15, 0, 1)[..., None], mejor


def hazlo(n):
    cv2.setNumThreads(2)
    ini, fin, a, b = CLIPS[n]
    x = lee_clip(n)
    wh = (x.shape[2], x.shape[1])
    fotos = [Foto(f, wh) for f in (ini, fin) if f]
    sal = os.path.join(OUT, n + '_d.mp4')
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-', '-i', os.path.join(OUT, n + '_b.mp4'), '-map', '0:v', '-map', '1:a?', '-c:a', 'copy',
                          '-c:v', 'libx264', '-preset', 'medium', '-crf', '11', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', sal + '.tmp.mp4'], stdin=subprocess.PIPE)
    cub = []
    for i, im in enumerate(x):
        u = grande(im).astype(np.float32)
        t = i / FPS
        if a <= t <= b:
            w = t / (len(x) / FPS)
            u, c = mejora(u, fotos, [1 - w, w] if fin else [1])
            cub.append(float(c[u.mean(2) > 25].mean()))
        p.stdin.write(np.clip(u, 0, 255).astype(np.uint8).tobytes())
    p.stdin.close()
    p.wait()
    os.rename(sal + '.tmp.mp4', sal)
    return '%s_d.mp4 · detalle colocado en el %.0f %% de la figura (mín. %.0f %%)' % (n, 100 * np.mean(cub), 100 * min(cub))


if __name__ == '__main__':
    if sys.argv[1] == 'prueba':
        n, ts = sys.argv[2], [float(v) for v in sys.argv[3:]]
        ini, fin, *_ = CLIPS[n]
        x = lee_clip(n)
        fotos = [Foto(f, (x.shape[2], x.shape[1])) for f in (ini, fin) if f]
        for t in ts:
            for f in fotos:
                f.fl = None
            u = grande(x[int(t * FPS)]).astype(np.float32)
            w = t / (len(x) / FPS)
            m, c = mejora(u, fotos, [1 - w, w] if fin else [1])
            cv2.imwrite(os.path.join(OUT, 'pr_%s_%.2f.png' % (n, t)), np.hstack([np.clip(q, 0, 255).astype(np.uint8) for q in (u, m, np.dstack([c * 255] * 3))]))
            print(n, t, 'confianza %.2f' % c[u.mean(2) > 25].mean())
    else:
        with Pool(2) as pool:
            for r in pool.imap_unordered(hazlo, sys.argv[1:]):
                print(r, flush=True)
