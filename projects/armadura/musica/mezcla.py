"""Toca la partitura (partitura.py) y la mezcla como una banda sonora: cada familia con su nivel, varios músicos por parte, sala de grabación, graves de cine en los cuatro golpes grandes y un arco de menos a más.

    /opt/vis/bin/python mezcla.py                      compone, toca (fluidsynth) y mezcla  →  ../assets/musica/vertebra_4.mp3 (--v3, --v2 y --v1: las de las versiones anteriores del vídeo)
    /opt/vis/bin/python mezcla.py --solo-mezcla        aprovecha lo ya tocado (solo cambian niveles)
Necesita: apt-get install fluidsynth musescore-general-soundfont.
"""
import os
import subprocess
import sys
import warnings
from multiprocessing import Pool

import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfilt

import partitura

SR, AQUI = 48000, os.path.dirname(os.path.abspath(__file__))
CARPETA, SALIDA = os.path.join(AQUI, '..', 'out', 'musica'), os.path.join(AQUI, '..', 'assets', 'musica', 'vertebra.mp3')
# familia: nivel en el clímax (dB), corte de graves (Hz), brillo (dB por encima de 3 kHz), cuánta sala, varios músicos
M = {
    'contrabajos': (-23, 30, 0, .22, 1), 'contrabajos_c': (-25, 35, 3, .22, 1), 'chelos': (-24, 60, 1, .32, 1), 'chelos_c': (-20, 60, 4, .28, 1), 'violas': (-26, 110, 1, .36, 1), 'violas_c': (-22, 120, 4, .30, 1),
    'violines': (-20, 170, 1, .40, 1), 'violines_c': (-21, 180, 3, .32, 1), 'violines2': (-23, 170, 1, .40, 1), 'violines2_c': (-23, 170, 3, .32, 1), 'tremolo': (-26, 200, 0, .5, 1),
    'trompas': (-17.5, 90, 1, .46, 1), 'trompas2': (-20, 80, 0, .46, 1), 'metal': (-21, 80, 0, .34, 1), 'trombones': (-20, 50, 1, .32, 1), 'tuba': (-22, 32, 0, .26, 0), 'trompetas': (-20, 160, -1, .40, 1),
    'trompetas2': (-23, 160, -1, .40, 1), 'coro': (-19, 140, 1, .60, 1), 'coro2': (-23, 180, 0, .60, 1), 'timbales': (-23, 40, 2, .34, 0), 'taiko': (-17.5, 32, 3, .30, 0), 'bombo': (-19, 24, 1, .26, 0),
    'campanas': (-30, 200, 0, .5, 0), 'caja': (-31, 150, 1, .34, 0), 'platos': (-29, 260, 1, .34, 0), 'arpa': (-32, 100, 0, .4, 0),
}


def db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


def filtro(x, tipo, f, orden=2):
    return sosfilt(butter(orden, f, tipo, fs=SR, output='sos'), x, axis=0).astype(np.float32)


def sala(dur=3.4, semilla=5):
    """Respuesta de una sala grande de grabación: primeras reflexiones y una cola que se apaga antes en los agudos."""
    rng, n = np.random.default_rng(semilla), int(dur * SR)
    t, h = np.arange(n) / SR, np.zeros((n, 2), np.float32)
    for (a, b), rt in (((25, 200), 2.7), ((200, 800), 2.4), ((800, 2500), 2.0), ((2500, 6000), 1.4), ((6000, 14000), .8)):
        r = rng.normal(0, 1, (n, 2)).astype(np.float32)
        h += sosfilt(butter(2, (a, b), 'band', fs=SR, output='sos'), r, axis=0).astype(np.float32) * (10 ** (-3 * t / rt))[:, None] * np.sqrt(1000 / (b - a) * .4 + .6)
    h *= np.clip((t - .018) / .05, 0, 1)[:, None] ** .7
    for ms, g in ((17, .9), (23, .75), (31, .7), (41, .55), (53, .5), (67, .4)):
        for c in (0, 1):
            h[int((ms + c * 2.7 + rng.uniform(-1, 1)) * SR / 1000), c] += g * 4 * rng.choice((-1, 1))
    return h / np.sqrt((h ** 2).sum(0)).mean()


def conjunto(x, semilla):
    """Varios músicos: copias con pequeños retrasos que se mueven (desafinan unas centésimas) y abiertas en el estéreo."""
    rng, n = np.random.default_rng(semilla), len(x)
    t, y = np.arange(n) / SR, x * .72
    for i in range(3):
        d = (.011 + .008 * i + .0016 * np.sin(2 * np.pi * rng.uniform(.18, .55) * t + rng.uniform(0, 6))) * SR
        p = np.clip(np.arange(n) - d, 0, n - 1.001)
        k = p.astype(np.int64)
        v = x[k] * (1 - (p - k))[:, None] + x[k + 1] * (p - k)[:, None]
        g = (.62, .30) if i % 2 else (.30, .62)
        y = y + v * np.array(g, np.float32) * (1.0 if i < 2 else .7)
    return y.astype(np.float32)


def bum(t, n, f0=62, f1=31, dur=1.5, g=1.0):
    """Grave de cine bajo un golpe: una nota que cae de f0 a f1."""
    y, i, k = np.zeros(n, np.float32), int(t * SR), min(int(dur * SR), n - int(t * SR))
    u = np.arange(k) / SR
    y[i:i + k] = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-u / .09)) / SR) * np.exp(-u / (dur * .33)) * np.clip(u / .004, 0, 1) * g
    return y


def limita(x, techo=.89, ataque=.004, suelta=.12):
    e = maximum_filter1d(np.abs(x).max(1), int(ataque * 2 * SR) | 1)
    g = np.minimum(1, techo / np.maximum(e, 1e-9))
    s, c, a = np.empty_like(g[::48]), 1.0, np.exp(-48 / (suelta * SR))
    for i, v in enumerate(g[::48]):
        c = v if v < c else v + (c - v) * a
        s[i] = c
    g = np.minimum(np.interp(np.arange(len(g)), np.arange(len(s)) * 48, s), g)
    return x * uniform_filter1d(g, int(ataque * SR) | 1)[:, None].astype(np.float32)


def familia(a):
    """Una familia a su nivel, sin sala y la parte que va a la sala."""
    k, fam, n, desp, fin, esp = a
    f = os.path.join(CARPETA, fam + '.wav')
    if not os.path.exists(f):
        return None
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')                     # fluidsynth añade un bloque de datos que scipy no conoce
        x = wavfile.read(f)[1].astype(np.float32)[:n]
    x = np.pad(x, ((0, n - len(x)), (0, 0)))
    niv, hp, br, s, varios = M[fam]
    ref = db(np.concatenate([x[int(a * SR):int(b * SR)] for a, b in (((desp, esp[0]), (esp[1], fin)) if esp else ((desp, fin),))]))          # sin contar el compás de aire
    v = np.array([db(x[i:i + SR]) for i in range(0, n - SR, SR // 2)])
    if ref < max(-55, v.max() - 20):                        # no toca en el clímax (o solo queda la cola de una nota): se mide donde más suena
        ref, niv = np.percentile(v[v > v.max() - 12], 60), niv - 5
    x = filtro(x, 'high', hp)
    if br:
        x = x + filtro(x, 'high', 3000, 1) * (10 ** (br / 20) - 1)
    if varios:
        x = conjunto(x, k)
    x = (x * 10 ** ((niv - ref) / 20)).astype(np.float32)
    return x * (1 - s * .35), x * s


def mezcla(m, cola=2.8):
    corte, luz, fogo, desp, fin, ace, letras = (m.get(k) for k in ('corte', 'luz', 'fogonazo', 'despegue', 'final', 'acento', 'letras'))
    ult, esp = letras or fin, m.get('espacio')
    n = int((ult + 3.2) * SR)
    with Pool(4) as p:
        r = [v for v in p.map(familia, [(k, f, n, desp, fin, esp) for k, f in enumerate(M)], chunksize=1) if v is not None]
    seco, moj, h = sum(v[0] for v in r), sum(v[1] for v in r), sala()
    x = seco + .95 * filtro(np.stack([fftconvolve(moj[:, c], h[:, c])[:n] for c in (0, 1)], 1), 'high', 70)
    x += sum(bum(t, n, g=g, dur=d) for t, g, d in ((corte, .30, 1.1), (fogo, .22, 1.2), (desp, .46, 2.0), (fin, .50, 2.2), *([(ace, .44, 1.8)] if ace else []), *([(letras, .20, 1.4)] if letras else []), *([(esp[0], .34, 2.2), (esp[1], .26, 1.4)] if esp else [])))[:, None]
    x = x + filtro(x, 'high', 5000, 1) * (10 ** (-3 / 20) - 1)
    # el arco de menos a más: el principio no queda enterrado, la subida se contiene y el despegue es lo más fuerte
    t = np.arange(n) / SR
    e = np.sqrt(np.convolve((x ** 2).mean(1)[::64], np.ones(150) / 150, 'same'))
    x = x * np.interp(np.arange(n), np.arange(len(e)) * 64, np.minimum(1, (.20 / np.maximum(e, 1e-6)) ** .30))[:, None]
    x = x * 10 ** (np.interp(t, [0, 6, 13, 20, corte - .3, corte, luz, fogo, desp - .15, desp, ult + 3], [4.0, 2.5, .5, -2.2, -2.2, 0, -1.5, -1.0, -.8, 1.4, 1.4]) / 20)[:, None]
    # aire antes de los dos golpes grandes y silencio de verdad dentro del casco (solo se oye el latido de los efectos)
    q = [(0, 0), (corte - .11, 0), (corte - .08, -12), (corte - .006, -12), (corte, 1.5), (corte + .12, 0), (corte + .42, -26), (luz - .02, -26), (luz + .02, 0), (desp - .20, 0), (desp - .16, -20), (desp - .006, -20), (desp, 2.5),
         (desp + .35, 0), (n / SR, 0)]
    q += [p for g, h in ((ace, 1.5), (fin if letras else None, 2.0), (esp and esp[0], 1.0), (esp and esp[1], 1.0)) if g for p in ((g - .13, 0), (g - .10, -14), (g - .006, -14), (g, h), (g + .3, 0))]
    if esp:                                                 # sobre el planeta: baja, y crece hasta que se lanza
        q += [(esp[0] + .9, -3.5), (esp[0] + 1.4, -3.0), (esp[1] - .4, 0)]
    if m.get('latidos'):                                    # máscara cerrada: casi nada, un latido y una nota que crece; un respiro y la luz
        q = [p for p in q if not corte + .3 < p[0] < luz + .01] + [(corte + .42, -14), (m['latidos'][0] - .1, -5), (luz - .14, 9), (luz - .09, -26), (luz - .02, -26)]
    q.sort()
    x = x * 10 ** (np.interp(t, *zip(*q)) / 20)[:, None]
    x = limita((np.tanh(x * .8) / .8).astype(np.float32))[:int((ult + cola) * SR)]
    k = int(1.2 * SR)
    x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
    return x


if __name__ == '__main__':
    v = next((k for k in (1, 2, 3) if '--v%d' % k in sys.argv), 4)
    o = partitura.compone(**partitura.VERSIONES[v])
    print({k: np.round(x, 3).tolist() for k, x in o.marcas.items() if x})
    CARPETA, SALIDA = CARPETA + '_%d' % v, SALIDA if v == 1 else SALIDA.replace('.mp3', '_%d.mp3' % v)
    if '--solo-mezcla' not in sys.argv:
        partitura.toca(o, CARPETA)
    x = mezcla(o.marcas)
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '320k', SALIDA], input=x.astype(np.float32).tobytes(), check=True)
    print('%s · %.1f s · pico %.2f · %.1f MB' % (os.path.relpath(SALIDA), len(x) / SR, np.abs(x).max(), os.path.getsize(SALIDA) / 1e6))
