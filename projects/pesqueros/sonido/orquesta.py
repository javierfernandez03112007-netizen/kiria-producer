"""Orquesta de bolsillo: notas escritas en segundos → fluidsynth (banco MuseScore General, licencia MIT) → matriz estéreo. Y los efectos de mar hechos con números. Todo original, sin derechos de nadie."""
import hashlib, os, struct, subprocess, tempfile, time, warnings
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt
SR = 48000; SF = '/usr/share/sounds/sf3/MuseScore_General.sf3'
INST = dict(piano=0, glock=9, vibrafono=11, marimba=12, xilo=13, acordeon=21, guitarra=24, contrabajo=43, tremolo=44, pizz=45, arpa=46, timbal=47, cuerda=48, coro=52, trompeta=56, trombon=57, tuba=58, trompa=60, metal=61, flautin=72, flauta=73, silbido=78, ukelele=105)
NOM = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)


def nota(n):
    return n if isinstance(n, int) else 12 * (int(n[-1]) + 1) + NOM[n[0]] + (1 if '#' in n else -1 if 'b' in n[1:] else 0)


def toca(voces, dur):
    """voces: {nombre: (instrumento o 'bateria', [(t, nota, dura, fuerza 0-1), …])} → {nombre: audio}. Cada voz por separado, para mezclarlas."""
    sal = {}; memo = os.environ.get('VOCES')        # carpeta donde guardar las voces ya tocadas: al retocar la partitura solo se repite lo que cambia
    ruta = {k: memo and f'{memo}/{k}_{hashlib.md5(repr((INST.get(q[0]), q[1], dur)).encode()).hexdigest()[:12]}.npy' for k, q in voces.items()}
    for k in list(voces):
        if ruta[k] and os.path.exists(ruta[k]): sal[k] = np.load(ruta[k]).astype(np.float32)
    voces = {k: q for k, q in voces.items() if k not in sal}
    with tempfile.TemporaryDirectory() as d:
        P = []
        for k, (ins, N) in voces.items():
            ev = [(0, bytes([0xC0, INST[ins]]))] if ins != 'bateria' else []
            c = 9 if ins == 'bateria' else 0
            for t, n, l, v in N:
                for q in (n if isinstance(n, (list, tuple)) else [n]):
                    ev += [(t, bytes([0x90 | c, nota(q), max(1, min(127, int(v * 127)))])), (t + l, bytes([0x80 | c, nota(q), 0]))]
            ev.sort(key=lambda e: (e[0], e[1][0] & 0xF0 != 0x80)); tr, ant = b'', 0
            for t, b in ev:
                q = int(round(t * 1000)); x = q - ant; ant = q; v = bytes([x & 127]); x >>= 7
                while x:
                    v = bytes([(x & 127) | 128]) + v; x >>= 7
                tr += v + b
            tr = b'\x00\xff\x51\x03' + struct.pack('>I', 500000)[1:] + tr + b'\x00\xff\x2f\x00'
            open(f'{d}/{k}.mid', 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 500) + b'MTrk' + struct.pack('>I', len(tr)) + tr)
            while sum(q.poll() is None for _, q in P) >= 4: time.sleep(.02)        # de cuatro en cuatro: cada una carga el banco entero en memoria
            P.append((k, subprocess.Popen(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '0.6', '-R', '0', '-C', '0', '-F', f'{d}/{k}.wav', SF, f'{d}/{k}.mid'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)))
        for k, p in P:
            p.wait()
            with warnings.catch_warnings():
                warnings.simplefilter('ignore'); x = wavfile.read(f'{d}/{k}.wav')[1].astype(np.float32) / 32768
            n = int(dur * SR); x = x[:n]; sal[k] = np.pad(x, ((0, n - len(x)), (0, 0)))
            if ruta[k]: np.save(ruta[k], sal[k].astype(np.float16))
    return sal


def filtra(x, tipo, f, o=2):
    return sosfilt(butter(o, f, tipo, fs=SR, output='sos'), x, axis=0)


def sala(x, dur=1.6, g=.22, sem=3):
    r = np.random.default_rng(sem); n = int(dur * SR); t = np.arange(n) / SR; h = r.normal(0, 1, (n, 2)) * (np.exp(-t * 6.9 / dur) * np.clip(t / .012, 0, 1))[:, None]; h = filtra(filtra(h, 'low', 6500), 'high', 250); h /= np.sqrt((h ** 2).sum(0))
    return x + g * np.stack([fftconvolve(x[:, c], h[:, c])[:len(x)] for c in (0, 1)], 1)


def est(x, p=0.):
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2


def pon(out, x, t, g=1.):
    i = int(t * SR)
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), len(out) - i)
    if n > 0:
        out[i:i + n] += x[:n] * g


# ───────── el mar, con números
def ola(dur=1.2, sem=1, brillo=1.):
    """Ola que llega, rompe y se va (barrido de ruido con burbujas)."""
    r = np.random.default_rng(sem); n = int(dur * SR); t = np.arange(n) / SR; u = t / dur; x = r.normal(0, 1, (n, 2)); a = filtra(x, 'band', (180, 1400)); b = filtra(x, 'band', (1400, 9000)); e = np.clip(u / .55, 0, 1) ** 2.2 * np.clip((1 - u) / .45, 0, 1) ** 1.3
    return (a * e[:, None] * .8 + b * (e ** 1.6)[:, None] * .55 * brillo) * .5


def chof(dur=1.3, sem=2, g=1.):
    """Golpe de agua: panzada grave, cortina de agua y gotas."""
    r = np.random.default_rng(sem); n = int(dur * SR); t = np.arange(n) / SR; x = r.normal(0, 1, (n, 2)); y = filtra(x, 'band', (300, 7500)) * (np.exp(-t * 6.5) * np.clip(t / .006, 0, 1))[:, None] * .75 + filtra(x, 'low', 420) * (np.exp(-t * 11) * np.clip(t / .004, 0, 1))[:, None] * 1.5
    y += est(np.sin(2 * np.pi * np.cumsum(95 * np.exp(-t * 9) + 42) / SR) * np.exp(-t * 9) * .8)
    for _ in range(26):
        pon(y, burbuja(r.uniform(500, 1700), r.uniform(.03, .08)), r.uniform(.08, dur * .75), r.uniform(.05, .2))
    return y * g


def burbuja(f=700, d=.06, p=0.):
    n = int(d * SR); t = np.arange(n) / SR; return est(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * t / d)) / SR) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.4, p)


def gaviota(sem=1, n=3, f=1.0, p=0.):
    """Graznido: varias voces cortas que suben y caen, con aspereza."""
    r = np.random.default_rng(sem); out = np.zeros((int((n * .24 + .4) * SR), 2))
    for i in range(n):
        d = r.uniform(.16, .26); m = int(d * SR); u = np.arange(m) / m; fr = f * (1350 + 750 * np.sin(np.pi * u ** .6) - 380 * u) * (1 - .04 * i); fa = 2 * np.pi * np.cumsum(fr * (1 + .02 * np.sin(2 * np.pi * 38 * u * d))) / SR
        x = (np.sin(fa) + .55 * np.sin(2 * fa) + .30 * np.sin(3 * fa) + .16 * np.sin(4 * fa)) * np.clip(u / .08, 0, 1) * np.clip((1 - u) / .5, 0, 1) ** .8; pon(out, est(filtra(x, 'band', (900, 6500)), p), i * .23, .28 * (1 - .12 * i))
    return out


def sirena(d=.9, f=130.8, g=1.):
    """Bocina de barco: dos notas graves con quinta."""
    n = int((d + .35) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for q, a in ((f, 1.), (f * 1.4983, .75), (f * 2.003, .35)):
        for k in range(1, 9):
            x += a * np.sin(2 * np.pi * q * k * t * (1 + .0006 * np.sin(2 * np.pi * 5 * t)) + k) / k ** 1.1
    e = np.clip(t / .07, 0, 1) * np.clip((d + .3 - t) / .30, 0, 1) ** 1.5; return est(filtra(x, 'low', 1300) * e * .16 * g)


def brillo(d=.8, sem=4):
    r = np.random.default_rng(sem); out = np.zeros((int((d + .6) * SR), 2))
    for i in range(22):
        f = 2600 * 2 ** (i / 22 * 1.5) * r.uniform(.99, 1.01); m = int(.5 * SR); t = np.arange(m) / SR; pon(out, est(np.sin(2 * np.pi * f * t) * np.exp(-t * 13), i / 11 - 1), i * d / 22, .055)
    return out


def limita(x, techo=.89):
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    p = np.abs(x).max(1); g = np.minimum(1, techo / np.maximum(maximum_filter1d(p, 481), 1e-9)); return x * uniform_filter1d(g, 481)[:, None]


def guarda(ruta, x):
    wavfile.write(ruta, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
