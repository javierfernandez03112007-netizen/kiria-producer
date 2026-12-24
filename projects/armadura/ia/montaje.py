"""El vídeo entero: planos con sus cortes, sacudidas de cámara en cada encaje, y cada sonido en su instante. Sin texto: la frase arriba tapaba el casco.

    /opt/vis/bin/python montaje.py [SALIDA] [v1 v2 …]        sin planos = todos los que ya existan
Los tiempos de sonidos y golpes van en el reloj de cada clip: si cambia un corte, se recolocan solos.
Con música (../assets/musica/vertebra.mp3, hecha en ../musica/): los efectos ceden y el sonido propio de los planos con acordes se calla, para que no choque con ella. --sin-musica la quita.
De cada plano se usa la mejor versión que haya: _f (final 4.5), _p (3.0 Pro), _d (borrador con el detalle de las fotos en 2K, detalle.py) o _b (borrador a 480p).
"""
import hashlib
import json
import os
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np

import dentro
from hf import OUT
from monta import SR, mezcla_final, sonido

W, H, FPS = 1080, 1920, 24
AV, CE, RO, GA = 'avion/', 'cerradura/', 'robot_neuronas/', 'gafas/'

# plano: tramos (desde, hasta, velocidad) · sonidos (t, efecto, dB, tono[, máx s]) · golpes de cámara (t, px)
PLANOS = {
    'v1': dict(tramos=[(0.0, 3.38, 1.0)], propio=-6,
               son=[(0.02, AV + 'impacto', -9, 0.55), (0.12, RO + 'servo', -9, 0.90), (0.62, AV + 'servo', -10, 0.95), (1.02, AV + 'clic', -10, 0.90), (1.30, RO + 'despiece', -12, 0.90),
                    (1.62, AV + 'whoosh_largo', -7, 0.80), (2.02, 'medicina/golpe', -7, 0.70), (0.98, AV + 'subida', -13, 1.0), (2.75, AV + 'whoosh', -12, 0.85)],
               golpes=[]),
    'v2': dict(tramos=[(0.0, 5.0, 1.0)], propio=-6,
               son=[(0.02, CE + 'clunk', -6, 0.75), (0.10, RO + 'servo', -13, 0.85), (0.45, RO + 'despiece', -11, 0.95), (0.80, CE + 'clunk', -8, 0.80), (1.10, AV + 'servo', -14, 0.80),
                    (1.62, CE + 'clunk', -4, 0.90), (1.64, RO + 'monta', -9, 1.0), (2.06, GA + 'cierre', -6, 0.90), (2.08, AV + 'impacto', -7, 0.80), (2.38, AV + 'whoosh', -13, 1.10),
                    (2.86, AV + 'clic', -10, 1.10), (2.98, GA + 'clic', -9, 1.00), (3.10, AV + 'clic', -9, 1.22), (3.20, GA + 'clic', -9, 1.15), (3.29, AV + 'clic', -8, 0.95),
                    (2.92, 'quimica/encendido', -17, 1.10), (3.36, RO + 'monta', -7, 0.92), (3.75, RO + 'servo', -11, 0.72), (4.52, CE + 'clunk', -4, 0.72), (4.54, AV + 'impacto', -5, 0.62)],
               golpes=[(1.62, 5), (2.08, 7), (3.36, 4), (4.54, 9)]),
    'v3': dict(tramos=[(0.0, 0.50, 1.0), (0.50, 1.25, 2.0), (1.25, 3.95, 1.0)], propio=None,
               son=[(0.06, RO + 'despiece', -9, 1.05), (0.36, CE + 'clunk', -5, 0.88), (1.28, AV + 'whoosh', -7, 0.95), (1.55, AV + 'whoosh', -8, 0.80), (1.95, AV + 'whoosh', -8, 1.05),
                    (2.02, CE + 'clunk', -6, 0.95), (2.18, RO + 'monta', -6, 0.90), (2.42, GA + 'cierre', -5, 0.85), (2.44, AV + 'impacto', -8, 0.80), (2.86, RO + 'despiece', -9, 1.15),
                    (3.08, AV + 'clic', -8, 1.05), (3.18, GA + 'clic', -8, 1.10), (3.42, CE + 'clunk', -4, 0.75), (3.44, AV + 'impacto', -6, 0.66)],
               golpes=[(0.36, 4), (2.18, 5), (2.44, 7), (3.44, 8)]),
    # bota: el primer segundo va parado
    'v4': dict(tramos=[(0.85, 4.88, 1.0)], empuje=(1.0, 1.05, .5, .70), propio=None,
               son=[(0.90, AV + 'aire', -9, 0.70), (1.45, RO + 'servo', -11, 0.75), (2.30, 'medicina/golpe', -7, 0.80), (2.45, RO + 'despiece', -7, 0.95), (2.98, CE + 'clunk', -2, 0.66),
                    (3.00, AV + 'impacto', -4, 0.60), (3.10, AV + 'servo', -8, 0.80), (3.36, GA + 'cierre', -4, 0.78), (3.38, RO + 'monta', -7, 0.90), (3.72, RO + 'servo', -9, 0.90),
                    (4.02, AV + 'clic', -8, 0.95), (4.14, GA + 'clic', -8, 0.90), (4.28, 'quimica/encendido', -9, 0.90), (4.55, CE + 'clunk', -6, 0.85)],
               golpes=[(2.99, 9), (3.37, 6), (4.55, 3)]),
    # espalda: las vértebras se cierran en cascada (1,0–1,95), encajan las placas (2,62 y 2,95) y se enciende la línea (3,77)
    'v9': dict(tramos=[(0.50, 3.05, 1.0), (3.05, 3.66, 2.6), (3.66, 3.98, 1.0)], cola=0.5, empuje=(1.0, 1.08, .5, .42), propio=None,
               son=[(0.52, RO + 'servo', -11, 0.72), (0.95, AV + 'servo', -11, 0.80)]
               + [(1.02 + .098 * i, (AV if i % 2 else GA) + 'clic', -9 + .25 * i, .78 + .055 * i) for i in range(10)]
               + [(1.55, RO + 'despiece', -8, 0.80), (2.02, CE + 'clunk', -7, 0.95), (2.30, AV + 'whoosh', -13, 0.75), (2.62, CE + 'clunk', -2, 0.64), (2.63, AV + 'impacto', -4, 0.58), (2.66, RO + 'monta', -8, 0.85),
                  (2.95, GA + 'cierre', -4, 0.80), (3.77, 'quimica/encendido', -5, 0.80), (3.78, 'promo_web/focos', -8, 0.72)],
               golpes=[(2.02, 4), (2.62, 9), (2.95, 5)]),
    # pecho: los 1,5 s del principio van parados y el último 0,3 s se emborrona
    'v5': dict(tramos=[(1.50, 4.75, 1.0)], propio=-6,
               son=[(1.62, 'robo_banco/puerta', -9, 0.80, 1.0), (1.78, RO + 'servo', -8, 0.70), (2.36, CE + 'clunk', -5, 0.78), (2.40, AV + 'servo', -11, 0.85), (2.86, CE + 'clunk', -2, 0.62),
                    (2.87, AV + 'impacto', -3, 0.55), (2.90, RO + 'monta', -8, 0.85), (3.30, GA + 'cierre', -8, 0.95), (3.46, AV + 'clic', -9, 0.90), (3.66, 'quimica/encendido', -9, 0.85),
                    (3.90, 'promo_web/focos', -11, 0.80), (4.15, AV + 'aire', -12, 0.75)],
               golpes=[(2.36, 4), (2.87, 10), (3.30, 4)]),
    # casco: al cerrarse (3,87) se corta a dentro (v11) y se vuelve fuera con el fogonazo de la visera (v6b)
    'v6': dict(tramos=[(0.30, 4.03, 1.0)], propio=-6,
               son=[(0.34, RO + 'despiece', -12, 0.80), (0.70, RO + 'servo', -8, 0.80), (1.10, AV + 'servo', -11, 0.75), (1.92, CE + 'clunk', -4, 0.85), (1.95, RO + 'monta', -7, 0.95),
                    (2.35, AV + 'servo', -10, 0.90), (2.72, GA + 'cierre', -5, 0.80), (2.74, AV + 'impacto', -9, 0.80), (3.00, RO + 'despiece', -8, 0.75), (3.05, AV + 'sube', -13, 0.80),
                    (3.86, CE + 'clunk', -1, 0.60), (3.87, AV + 'impacto', -2, 0.50), (3.90, CE + 'metal', -8, 0.70), (4.08, 'quimica/encendido', -6, 0.75), (4.12, 'promo_web/focos', -8, 0.70),
                    (5.02, RO + 'servo', -13, 0.65), (5.50, AV + 'clic', -12, 0.70)],
               golpes=[(1.93, 4), (2.73, 5), (3.87, 11)]),
    'v7': dict(tramos=[(0.10, 2.94, 1.0)], empuje=(1.0, 1.06, .5, .25), propio=None,
               son=[(0.12, 'promo_web/focos', -11, 0.75), (0.70, RO + 'servo', -9, 0.80), (0.98, RO + 'despiece', -5, 0.80), (1.14, 'quimica/vapor', -5, 0.80), (1.52, AV + 'servo', -9, 0.80),
                    (1.72, CE + 'clunk', -3, 0.66), (1.73, AV + 'impacto', -5, 0.60), (1.75, RO + 'monta', -8, 0.85), (2.02, RO + 'servo', -10, 0.65), (2.42, 'quimica/encendido', -7, 0.72)],
               golpes=[(1.02, 4), (1.73, 8)]),
    'v8': dict(tramos=[(0.40, 3.40, 1.0)], propio=None,
               son=[(0.42, AV + 'jet', -10, 0.85, 1.5), (1.02, RO + 'servo', -8, 0.65), (1.10, AV + 'subida', -8, 1.55, 0.95), (1.60, RO + 'despiece', -10, 0.70), (1.97, AV + 'impacto', 0, 0.42),
                    (1.98, AV + 'jet', -1, 0.72, 2.2), (2.02, AV + 'whoosh_largo', -4, 0.70), (2.55, 'quimica/vapor', -9, 0.60)],
               golpes=[(1.98, 16), (2.14, 12), (2.32, 7)]),
    # vuelo: al final se entra en la luz de la visera (foto c10_fin ampliada) y el vídeo vuelve a empezar en el foco de luz
    'v10': dict(tramos=[(0.0, 3.92, 1.0)], propio=None, blanco=('c10_fin.png', 0.55, 0.470),
                son=[(0.0, AV + 'jet', -5, 1.10), (0.6, AV + 'subida', -9, 1.05), (1.62, AV + 'whoosh_largo', -4, 0.75), (2.10, AV + 'whoosh', -3, 0.62), (2.62, AV + 'jet', -6, 0.80, 1.7),
                     (2.85, AV + 'whoosh_largo', -3, 0.62), (3.38, AV + 'impacto', -3, 0.42)],
                golpes=[(2.16, 9), (3.05, 6), (3.38, 7)]),
}
PLANOS['v6b'] = dict(PLANOS['v6'], clip='v6', tramos=[(4.03, 5.70, 1.0)])
PLANOS['v11'] = dict(fotos=1.9, tramos=[], propio=None, golpes=[],
                     son=[(0.02, 'medicina/golpe', -5, 0.55), (0.13, AV + 'clic', -9, 0.80), (0.20, 'medicina/golpe', -9, 0.50), (0.33, GA + 'clic', -8, 0.75), (0.34, 'quimica/encendido', -9, 0.75), (0.50, RO + 'zumbido', -7, 0.80),
                          (0.55, AV + 'subida', -10, 1.50, 1.3), (0.72, 'promo_web/focos', -6, 0.68), (1.10, AV + 'brillo', -14, 0.70)])
MUSICA = os.path.join(OUT, '..', '..', 'assets', 'musica', 'vertebra.mp3')
CEDE = {'jet': -7, 'whoosh_largo': -5, 'subida': -4, 'zumbido': -6, 'aire': -4, 'sube': -4}         # con música: cuánto bajan los sonidos largos (el resto, CEDE_TODO)
CEDE_TODO, PROPIO_M = -2.5, {'v1': -8, 'v2': -11, 'v5': None, 'v6': None, 'v6b': None}
ORDEN = ['v1', 'v2', 'v3', 'v4', 'v9', 'v5', 'v6', 'v11', 'v6b', 'v7', 'v8', 'v10']


def archivo(n):
    if 'fotos' in PLANOS[n]:
        return 'c11_fin.png'
    n = PLANOS[n].get('clip', n)
    for s in ('_f', '_p', '_d', '_b'):
        if os.path.exists(os.path.join(OUT, n + s + '.mp4')):
            return n + s + '.mp4'


def cuadros(f, a, b, v):
    """Fotogramas del tramo a 24 fps, llenando 1080×1920."""
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, f), '-vf',
                          'trim=%.4f:%.4f,setpts=(PTS-STARTPTS)/%.4f,fps=%d,scale=%d:%d:flags=lanczos:force_original_aspect_ratio=increase,crop=%d:%d' % (a, b, v, FPS, W, H, W, H),
                          '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        r = p.stdout.read(n)
        if len(r) < n:
            break
        yield np.frombuffer(r, np.uint8).reshape(H, W, 3)
    p.wait()


def plano(n):
    """Monta un plano (cortes y sacudidas) en su propio archivo; si nada ha cambiado, usa el que ya está."""
    p, f = PLANOS[n], archivo(n)
    firma = hashlib.sha1(json.dumps([f, os.path.getmtime(os.path.join(OUT, f)), p['tramos'], p['golpes'], p.get('blanco'), p.get('cola'), p.get('empuje'), 'fotos' in p and [p['fotos'], open(dentro.__file__).read()], 5]).encode()).hexdigest()[:12]
    sal = os.path.join(OUT, 'plano_%s_%s.mp4' % (n, firma))
    if os.path.exists(sal):
        return sal
    cv2.setNumThreads(1)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14',
                            '-g', str(FPS), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', sal + '.tmp.mp4'], stdin=subprocess.PIPE)
    rng, k = np.random.default_rng(7), 0
    total = max(1, sum(largo(*x) for x in p['tramos']) + int(round(p.get('cola', 0) * FPS)) - 1)
    emp = p.get('empuje', (1.0, 1.0, .5, .5))
    if 'fotos' in p:
        for im in dentro.cuadros_dentro(p['fotos']):
            enc.stdin.write(im.tobytes())
    for a, b, v in p['tramos']:
        gol = [((g - a) / v, px) for g, px in p['golpes'] if a - 1e-6 <= g < b]
        i, ult = 0, None
        for im in cuadros(f, a, b, v):
            if i >= largo(a, b, v):
                break
            ult = im
            enc.stdin.write(trata(im, i / FPS, gol, rng, emp, k / total).tobytes())
            i, k = i + 1, k + 1
        while i < largo(a, b, v):                           # por si el tramo se queda un fotograma corto
            enc.stdin.write(trata(ult, i / FPS, gol, rng, emp, k / total).tobytes())
            i, k = i + 1, k + 1
    for i in range(int(round(p.get('cola', 0) * FPS))):     # el último fotograma aguanta mientras la cámara sigue avanzando
        enc.stdin.write(trata(ult, 9, [], rng, emp, k / total).tobytes())
        k += 1
    if 'blanco' in p:
        for im in entra_en_la_luz(*p['blanco']):
            enc.stdin.write(im.tobytes())
    enc.stdin.close()
    enc.wait()
    for v in os.listdir(OUT):
        if v.startswith('plano_%s_' % n) and not v.endswith('.tmp.mp4') and len(v) == len(os.path.basename(sal)):
            os.remove(os.path.join(OUT, v))
    os.rename(sal + '.tmp.mp4', sal)
    return sal


def entra_en_la_luz(foto, dur, cy):
    im = cv2.imread(os.path.join(OUT, foto))
    e0 = max(W / im.shape[1], H / im.shape[0])
    n = int(round(dur * FPS))
    for i in range(n):
        u = (i + 1) / n
        z = e0 * 14 ** (u ** 1.6)                           # acelera hacia la luz
        x, y = im.shape[1] / 2, im.shape[0] * (0.5 + (cy - 0.5) * min(1, u * 1.6))
        q = cv2.warpAffine(im, np.float32([[z, 0, W / 2 - x * z], [0, z, H / 2 - y * z]]), (W, H), flags=cv2.INTER_AREA if z < 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        b = max(0.0, (u - 0.55) / 0.45) ** 1.5
        yield np.clip(q.astype(np.float32) * (1 - b) + 250 * b, 0, 255).astype(np.uint8)


def largo(a, b, v):
    return int(round((b - a) / v * FPS))


def con_musica(fx, dur):
    """Suma la música: cede un momento en cada golpe fuerte (se oye el metal) y se apaga con el último fotograma."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', MUSICA, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True)
    m, n = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy(), int(dur * SR)
    m = np.pad(m[:n], ((0, max(0, n - len(m))), (0, 0)))
    k = 480                                                 # 10 ms
    e = np.sqrt(np.add.reduceat((fx[:n] ** 2).mean(1), np.arange(0, n, k)) / k)
    g, c = np.ones(len(e)), 1.0
    for i, v in enumerate(e):
        obj = 1 - .42 * min(1, max(0, v - .10) / .22)
        c = obj if obj < c else c + (obj - c) * .055        # baja al instante y vuelve en unos 0,2 s
        g[i] = c
    g = np.interp(np.arange(n), np.arange(len(g)) * k, g)
    if os.environ.get('MIDE'):                              # comprobación: cuánto sobresale cada golpe de la música
        np.savez(os.path.join(OUT, 'mide_mezcla.npz'), fx=fx[:n], m=m * g[:, None])
    x = fx[:n] + m * (g * 10 ** (np.interp(np.arange(n) / SR, [0, 10, 19], [4.0, 3.5, 0]) / 20))[:, None]            # al principio la orquesta es solo un hilo: un poco más arriba
    x = x * 10 ** (np.interp(np.arange(n) / SR, [0, 3, 9, 18, 26], [5.0, 4.5, 3.0, 1.2, 0]) / 20)[:, None]     # el principio, más bajo pero que se oiga en un móvil
    z = int(.12 * SR)
    x[-z:] *= np.linspace(1, 0, z)[:, None]
    return np.tanh(x * .9) / .9


def haz(sal, cuales, musica=True):
    with Pool(4) as pool:
        trozos = pool.map(plano, cuales, chunksize=1)
    t0, son, segs = 0.0, [], []
    for n in cuales:
        p, f = PLANOS[n], archivo(n)
        if musica and n in PROPIO_M:
            p = dict(p, propio=PROPIO_M[n])
        for a, b, v in p['tramos']:
            son += [(t0 + (e[0] - a) / v, *e[1:]) for e in p['son'] if a - 1e-6 <= e[0] < b]
            segs.append((f, a, a + largo(a, b, v) * v / FPS, v, p['propio'] if v == 1.0 else None))
            t0 += largo(a, b, v) / FPS
        for d in (p.get('cola'), p.get('fotos')):
            if d:
                if 'fotos' in p:
                    son += [(t0 + e[0], *e[1:]) for e in p['son']]
                segs.append((f, 0, int(round(d * FPS)) / FPS, 1.0, None))
                t0 += int(round(d * FPS)) / FPS
        if 'blanco' in p:
            t0 += int(round(p['blanco'][1] * FPS)) / FPS
        print('%-4s %-10s hasta %.2f s' % (n, f, t0))
    tmp = os.path.join(OUT, 'montaje_tmp')
    open(tmp + '.txt', 'w').write(''.join("file '%s'\n" % os.path.abspath(x) for x in trozos))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', tmp + '.txt', '-c', 'copy', tmp + '.mp4'], check=True)
    if musica:
        son = [(e[0], e[1], e[2] + CEDE.get(e[1].split('/')[1], CEDE_TODO), *e[3:]) for e in son]
    x = sonido(son, t0, segs, sala=('v1_b.mp4', 0.0, 0.42, -12 if musica else -6))
    if musica:
        x = con_musica(x, t0)
    x.astype(np.float32).tofile(tmp + '.f32')
    return mezcla_final(tmp, sal, t0)


def trata(im, t, gol, rng, emp=(1, 1, .5, .5), u=0.0):
    """Avance lento de cámara (emp: zoom inicial, final y punto al que va) y sacudida en cada golpe (amplía un poco para no enseñar el borde)."""
    z, dx, dy = emp[0] + (emp[1] - emp[0]) * u, 0.0, 0.0
    a = sum(px * np.exp(-(t - g) / 0.07) for g, px in gol if 0 <= t - g < 0.4)
    if a > 0.25:
        z *= 1.004 + a * 0.0016
        dx, dy = rng.uniform(-1, 1) * a, rng.uniform(-0.4, 1) * a
    if z == 1.0:
        return im
    return cv2.warpAffine(im, np.float32([[z, 0, W * emp[2] * (1 - z) + dx], [0, z, H * emp[3] * (1 - z) + dy]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


if __name__ == '__main__':
    pide = [a for a in sys.argv[1:] if a in PLANOS]
    sal = next((a for a in sys.argv[1:] if a not in PLANOS and not a.startswith('--')), 'armadura')
    haz(sal, [n for n in ORDEN if (not pide or n in pide) and archivo(n)], os.path.exists(MUSICA) and '--sin-musica' not in sys.argv)
