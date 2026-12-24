"""Segunda versión del vídeo (Javi, 24-12): levita, el dron persigue al guante, las piezas llegan volando, chocan con chispas y se montan; cara abierta, se cierra el casco, impulso en las manos, vuela, aterriza y se
enciende kiria.ai.

    /opt/vis/bin/python montaje2.py [SALIDA] [d1 d2 …] [--sin-musica]        sin planos = todos

Todo va en FOTOGRAMAS sobre la rejilla de la música (../musica/partitura.py, versión 2): 96 pulsos por minuto = 15 fotogramas por pulso y 60 por compás. Los golpes grandes caen en el uno del compás; el plano entra un
poco antes para que se vea llegar a las piezas. En cada plano, `son`, `golpes` y `capas` cuentan fotogramas desde el principio del plano, y las posiciones van en píxeles del clip (1080×1920).
Un tramo puede ir al revés (a > b): la IA a veces manda las piezas hacia fuera; dado la vuelta, vienen y chocan.
"""
import hashlib
import json
import os
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np

import capas
import dentro
import montaje as M
from hf import OUT
from monta import SR, mezcla_final, sonido

W, H, FPS = 1080, 1920, 24
AV, CE, RO, GA = 'avion/', 'cerradura/', 'robot_neuronas/', 'gafas/'
CH, GO, LU, FO = 'magisterio/chispa', 'medicina/golpe', 'quimica/encendido', 'promo_web/focos'


def T(a, b, n, zona=None, flujo=False):
    """n fotogramas del clip entre los segundos a y b (b < a: al revés). zona = (x, y, zoom inicial, zoom final). flujo = crea fotogramas intermedios si la velocidad no es exacta."""
    return dict(a=a, b=b, n=n, zona=zona, flujo=flujo)


def choque(f, x, y, n=120, fuerza=1.5, hacia=(0, -.4), abanico=.9, radio=420, luz=.9):
    """Chispas + destello en el mismo punto."""
    return [('chispas', f / FPS, x, y, n, fuerza, hacia, abanico), ('destello', f / FPS, x, y, radio, luz)]


def metal(f, db=-3, tono=.70, cola=True):
    """Un choque de metal: golpe seco, cuerpo grave y chispas."""
    s = [(f, CE + 'clunk', db, tono), (f, AV + 'impacto', db - 2, tono * .82), (f, CH, db - 5, 1.0)]
    return s + ([(f + 1, CE + 'metal', db - 8, tono)] if cola else [])


PLANOS = {}
ORDEN = []
HUECOS = []                                                 # (desde, hasta, dB) en segundos del vídeo
SUBE = [0, 6.5, 6.85, 8.5, 10, 14, 20, 26, 30], [8.5, 7.5, 2.5, 3.5, 5, 4.5, 3, 1, .5]           # (segundos, dB) que se le suman a la música: al principio es solo un hilo
ARCO = [0, 6.8, 8.5, 18, 26], [.5, .5, -1, -1, 0]           # (segundos, dB) del conjunto: de menos a más
SUYO = os.path.join(OUT, '..', '..', 'assets', 'musica', 'vertebra_2.mp3')


def plan(n, clip, tramos, son=(), golpes=(), capas=(), cola=0, extra=None, vibra=None):
    """vibra = (px al empezar, px al acabar): temblor continuo y suave, de cámara montada en un dron."""
    PLANOS[n] = dict(clip=clip, tramos=tramos, son=list(son), golpes=list(golpes), capas=list(capas), cola=cola, extra=extra, vibra=vibra)
    ORDEN.append(n)


exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'planos2.py')).read())


def largo(n):
    p = PLANOS[n]
    return sum(t['n'] for t in p['tramos']) + p['cola']


def lee_clip(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, f), '-vf', 'fps=%d,scale=%d:%d:flags=lanczos:force_original_aspect_ratio=increase,crop=%d:%d' % (FPS, W, H, W, H),
                        '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, H, W, 3)


def medio(a, b, u):
    """Fotograma a mitad de camino (u entre 0 y 1) entre dos seguidos."""
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    ga, gb = (cv2.cvtColor(cv2.resize(x, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for x in (a, b))
    f, r = (cv2.resize(d.calc(p, q, None), (W, H)) * 2 for p, q in ((ga, gb), (gb, ga)))
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    pa = cv2.remap(a, gx - f[..., 0] * u, gy - f[..., 1] * u, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    pb = cv2.remap(b, gx - r[..., 0] * (1 - u), gy - r[..., 1] * (1 - u), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    return np.clip(pa * (1 - u) + pb * u, 0, 255).astype(np.uint8)


def fuente(p):
    """Los fotogramas del plano, en orden, con su zona de encuadre."""
    if p['clip'] == 'dentro':
        for im in dentro.cuadros_dentro(p['tramos'][0]['n'] / FPS):
            yield im, (W / 2, H / 2, 1.0)
        return
    v, im = lee_clip(p['clip']), None
    tr = p['tramos'] + ([dict(p['tramos'][-1], n=p['cola'], cola=True)] if p['cola'] else [])
    for t in tr:
        z = t['zona'] or (W / 2, H / 2, 1.0, 1.0)
        ult, paso = None, (t['b'] - t['a']) * FPS / t['n']
        for i in range(t['n']):
            u = (i + .5) / t['n']
            zz = z[2] + (z[3] - z[2]) * u
            if t.get('cola'):                               # el último fotograma aguanta: sigue el avance de la cámara al mismo paso
                e = p['tramos'][-1]
                zz = z[3] + (z[3] - z[2]) / e['n'] * (i + .5)
                yield im, (z[0], z[1], zz)
                continue
            x = t['a'] * FPS + i * paso
            k = int(np.floor(x + 1e-6))
            u2 = x - k
            if t['flujo'] and .12 < u2 < .88 and k + 1 < len(v):
                im = medio(v[k], v[k + 1], u2)
            else:
                k = int(round(x))
                if k == ult and abs(paso) >= .999:
                    k += 1 if paso > 0 else -1
                ult = k = min(len(v) - 1, max(0, k))
                im = v[k]
            yield im, (z[0], z[1], zz)


def encuadra(im, zona, dx=0.0, dy=0.0, temblor=0.0):
    x, y, z = zona
    if temblor > .25:
        z *= 1.004 + temblor * .0016
    if z <= 1.0001 and temblor <= .25:
        return im
    x, y = np.clip(x, W / 2 / z, W - W / 2 / z), np.clip(y, H / 2 / z, H - H / 2 / z)
    r = cv2.warpAffine(im, np.float32([[z, 0, W / 2 - x * z + dx], [0, z, H / 2 - y * z + dy]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    if z > 1.18:                                            # recorte cercano: devuelve algo de nitidez
        r = np.clip(r.astype(np.float32) * 1.35 - cv2.GaussianBlur(r, (0, 0), 1.6).astype(np.float32) * .35, 0, 255).astype(np.uint8)
    return r


def plano(n):
    """Monta un plano en su propio archivo; si nada ha cambiado, usa el que ya está."""
    p = PLANOS[n]
    f = os.path.join(OUT, p['clip'] if p['clip'] != 'dentro' else 'c11_fin.png')
    codigo = [open(x.__file__).read() for x in ([capas] if p['capas'] or p['extra'] else []) + ([dentro] if p['clip'] == 'dentro' else [])]
    firma = hashlib.sha1(json.dumps([p['clip'], os.path.getmtime(f), p['tramos'], p['golpes'], p['capas'], p['cola'], p['extra'], p['vibra'], codigo, 3]).encode()).hexdigest()[:12]
    sal = os.path.join(OUT, 'plano2_%s_%s.mp4' % (n, firma))
    if os.path.exists(sal):
        return sal
    cv2.setNumThreads(1)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14',
                            '-g', str(FPS), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', sal + '.tmp.mp4'], stdin=subprocess.PIPE)
    rng, pinta = np.random.default_rng(7), capas.Capas(p['capas'])
    extra = [getattr(capas, e[0])(*e[1:]) for e in (p['extra'] if isinstance(p['extra'], list) else [p['extra']] if p['extra'] else [])]
    for k, (im, zona) in enumerate(fuente(p)):
        for e in extra:
            im = e(im, k)
        im = pinta(im, k / FPS)
        a = sum(px * np.exp(-(k - g) / FPS / .07) for g, px in p['golpes'] if 0 <= k - g < 10)
        dx, dy, t = rng.uniform(-1, 1) * a, rng.uniform(-.4, 1) * a, k / FPS
        if p['vibra']:
            b = np.interp(k / max(1, largo(n) - 1), [0, 1], p['vibra'])
            dx, dy, a = dx + b * (.62 * np.sin(39 * t) + .38 * np.sin(61 * t + 1)), dy + b * (.62 * np.sin(33 * t + 2) + .38 * np.sin(55 * t)), a + b
        enc.stdin.write(encuadra(im, zona, dx, dy, a).tobytes())
    enc.stdin.close()
    enc.wait()
    for v in os.listdir(OUT):
        if v.startswith('plano2_%s_' % n) and not v.endswith('.tmp.mp4') and len(v) == len(os.path.basename(sal)):
            os.remove(os.path.join(OUT, v))
    os.rename(sal + '.tmp.mp4', sal)
    return sal


def con_musica(fx, dur, desde=0.0):
    """Suma la música: cede un momento en cada golpe fuerte (se oye el metal) y acaba con el último fotograma."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.4f' % desde, '-i', SUYO, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True)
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
    t, fx = np.arange(n) / SR + desde, fx[:n]
    g *= 10 ** (np.interp(t, *SUBE) / 20)
    for a, b, q in HUECOS:                                  # un instante de aire antes del golpe grande: suena el doble
        u = np.interp(t, [a - .05, a, b - .004, b], [0, 1, 1, 0], left=0, right=0)
        u = 10 ** (-q * u / 20)
        g, fx = g * u, fx * u[:, None]
    todo = 10 ** (np.interp(t, *ARCO) / 20)[:, None]
    fx, m = fx * todo, m * g[:, None] * todo
    if os.environ.get('MIDE'):
        np.savez(os.path.join(OUT, 'mide_mezcla.npz'), fx=fx, m=m)
    x, z = fx + m, int(.25 * SR)
    x[-z:] *= (np.linspace(1, 0, z) ** 1.5)[:, None]
    return np.tanh(x * .55) / .55


def haz(sal, cuales, musica=True):
    with Pool(4) as pool:
        trozos = pool.map(plano, sorted(cuales, key=lambda n: -largo(n)), chunksize=1)
    trozos = dict(zip(sorted(cuales, key=lambda n: -largo(n)), trozos))
    f0, son, segs, k0 = 0, [], [], None
    for n in ORDEN:
        if n in cuales:
            if k0 is None:
                k0 = sum(largo(x) for x in ORDEN[:ORDEN.index(n)])
            son += [((f0 + e[0]) / FPS, *e[1:]) for e in PLANOS[n]['son']]
            print('%-4s %-10s fotograma %4d → %4d · %.3f s' % (n, PLANOS[n]['clip'], k0 + f0, k0 + f0 + largo(n), (k0 + f0) / FPS))
            segs.append(('', 0, largo(n) / FPS, 1.0, None))
            f0 += largo(n)
    dur, tmp = f0 / FPS, os.path.join(OUT, 'montaje2_tmp')
    open(tmp + '.txt', 'w').write(''.join("file '%s'\n" % os.path.abspath(trozos[n]) for n in ORDEN if n in trozos))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', tmp + '.txt', '-c', 'copy', tmp + '.mp4'], check=True)
    if musica:
        son = [(e[0], e[1], e[2] + M.CEDE.get(e[1].split('/')[1], M.CEDE_TODO), *e[3:]) for e in son]
    x = sonido(son, dur, segs, sala=('v1_b.mp4', 0.0, 0.42, -12 if musica else -6))
    if musica:
        x = con_musica(x, dur, k0 / FPS)
    x.astype(np.float32).tofile(tmp + '.f32')
    return mezcla_final(tmp, sal, dur)


if __name__ == '__main__':
    pide = [a for a in sys.argv[1:] if a in PLANOS]
    sal = next((a for a in sys.argv[1:] if a not in PLANOS and not a.startswith('--')), 'armadura2')
    haz(sal, [n for n in ORDEN if not pide or n in pide], os.path.exists(SUYO) and '--sin-musica' not in sys.argv)
