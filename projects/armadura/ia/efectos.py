"""Sonidos propios de VÉRTEBRA, hechos con números (los demás salen de la biblioteca del canal): electricidad del guante, nubes, estratosfera y caída.  →  ../assets/sfx/*.mp3

    /opt/vis/bin/python efectos.py
  arco      saltan arcos pequeños entre el guante y su dedo, cada vez más                       (0,67 s hasta el toque)
  chispazo  el toque: chasquido seco, zumbido que cae, grave y un crepitar que se apaga
  restos    los últimos arcos que corren por el brazo
  nubes     la cámara sube por las nubes: viento que crece y se abre de golpe                    (1,46 s hasta salir)
  altura    por encima de todo: aire finísimo y un grave muy lejano
  estela    él llega desde el horizonte (1,0 s hasta tenerlo delante)
  roza      pasa rozando la cámara: baja de tono justo al cruzar                                  (pico a los 0,42 s)
  caida     cae: el viento aprieta y se corta al tocar el suelo                                   (0,73 s)
"""
import os
import subprocess

import numpy as np
from scipy.signal import butter, fftconvolve, istft, sosfilt, stft

SR = 48000
SAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sfx')
rng = np.random.default_rng(20261225)


def filtro(x, tipo, f, orden=2):
    return sosfilt(butter(orden, f, tipo, fs=SR, output='sos'), x, axis=0)


def ruido(dur, banda):
    """Ruido estéreo que cambia de color: banda(t) = (grave Hz, agudo Hz, nivel) en vectores."""
    n = int(dur * SR)
    y = np.zeros((n, 2))
    for c in (0, 1):
        f, t, z = stft(rng.normal(0, 1, n), SR, nperseg=1024, noverlap=768)
        lo, hi, g = (np.broadcast_to(v, t.shape) for v in banda(np.clip(t, 0, dur)))
        F = f[:, None] + 1e-3
        z *= g / (1 + (lo / F) ** 4) / (1 + (F / hi) ** 3) * np.sqrt(300 / (F + 60))                 # algo más de grave que de agudo, como el viento
        y[:, c] = istft(z, SR, nperseg=1024, noverlap=768)[1][:n]
    return y / (np.sqrt((y ** 2).mean()) + 1e-9) * .2


def descargas(dur, ritmo, fuerza, junta=.55, tono=(1800, 7500)):
    """Arcos eléctricos: chasquidos cortísimos en ráfagas (ritmo(t) por segundo, fuerza(t)), cada uno con su resonancia y su sitio."""
    n = int(dur * SR)
    y, t = np.zeros((n + 2000, 2)), 0.0
    abierta, hasta = True, rng.uniform(.02, .06)
    while t < dur:
        if t > hasta:                                       # el arco salta, se corta, vuelve a saltar
            abierta = not abierta
            hasta = t + (rng.uniform(.02, .09) if abierta else rng.uniform(.008, .05) * (1 - junta) * 2)
        t += rng.uniform(.6, 1.5) / max(8.0, float(ritmo(t)))
        if not abierta or t >= dur:
            continue
        i, k = int(t * SR), 1400
        u = np.arange(k) / SR
        c = rng.normal(0, 1, k) * np.exp(-u / rng.uniform(.00012, .0007))
        for _ in range(3):
            c += .9 * np.sin(2 * np.pi * rng.uniform(*tono) * u + rng.uniform(0, 6)) * np.exp(-u / rng.uniform(.0004, .0022))
        p = rng.uniform(.3, .7)
        y[i:i + k] += (c * float(fuerza(t)) * np.exp(rng.normal(0, .55)))[:, None] * np.sqrt([1 - p, p]) * 1.4
    return y[:n]


def zumbido(dur, f0, env):
    """El zumbido de la corriente: 100 Hz y sus armónicos, áspero."""
    t = np.arange(int(dur * SR)) / SR
    x = sum(np.sin(2 * np.pi * f0 * h * t + rng.uniform(0, 6)) / h ** .7 for h in range(1, 28))
    x = np.tanh(x * 1.5) * env(t)
    return np.stack([x, np.roll(x, 37)], 1) * .5


def cola(x, rt=.5, g=.2):
    """Un poco de sala para que no suene pegado al oído."""
    n = int(rt * SR)
    h = filtro(rng.normal(0, 1, (n, 2)) * (10 ** (-3 * np.arange(n) / n))[:, None], 'band', (250, 6500))
    h /= np.sqrt((h ** 2).sum(0))
    x = np.pad(x, ((0, n), (0, 0)))
    return x + g * np.stack([fftconvolve(x[:, c], h[:, c])[:len(x)] for c in (0, 1)], 1)


def arco():
    d = .70
    y = descargas(d, lambda t: 60 + 260 * (t / d) ** 1.5, lambda t: .12 + .8 * (t / d) ** 2)
    y += .22 * filtro(zumbido(d, 100, lambda t: (t / d) ** 2.2), 'high', 180)
    y[-int(.012 * SR):] *= np.linspace(1, 0, int(.012 * SR))[:, None]                             # se corta para que el chispazo caiga en limpio
    return y


def chispazo():
    d = 1.5
    t = np.arange(int(d * SR)) / SR
    y = descargas(d, lambda t: 340 * np.exp(-t / .35) + 14, lambda t: 1.0 * np.exp(-t / .42), junta=.8)
    golpe = rng.normal(0, 1, (len(t), 2))
    y += 2.6 * filtro(golpe, 'high', 900) * np.exp(-t / .0035)[:, None] + 1.1 * filtro(golpe, 'band', (900, 8500)) * np.exp(-t / .045)[:, None] + .30 * filtro(golpe, 'band', (300, 3600)) * np.exp(-t / .26)[:, None]
    f = 340 + 5400 * np.exp(-t / .030)
    y += (.55 * np.sin(2 * np.pi * np.cumsum(f) / SR + 2.2 * np.sin(2 * np.pi * 104 * t)) * np.exp(-t / .10))[:, None]
    y += (1.5 * np.sin(2 * np.pi * np.cumsum(33 + 52 * np.exp(-t / .07)) / SR) * np.exp(-t / .24) * np.clip(t / .002, 0, 1))[:, None]
    y += .5 * filtro(zumbido(d, 100, lambda t: np.exp(-t / .22)), 'high', 150)
    return cola(y, .9, .30)


def restos():
    d = .8
    return cola(descargas(d, lambda t: 210 * np.exp(-t / .3) + 12, lambda t: .8 * np.exp(-t / .33), junta=.4), .4, .2)


def nubes():
    d = 1.60                                                # 1,46 s creciendo y, al salir, se abre y desaparece
    s = 1.458
    y = ruido(d, lambda t: (60 + 260 * np.minimum(t, s) / s, 500 + 5200 * (np.minimum(t, s) / s) ** 1.8, np.where(t < s, .05 + .95 * (np.minimum(t, s) / s) ** 1.7, np.exp(-(t - s) / .035))))
    a = 1 + .35 * np.interp(np.arange(len(y)) / SR, np.arange(0, 2, .07), rng.uniform(-1, 1, 29))[:, None]               # jirones que pasan
    return y * a


def altura():
    d = 3.0
    t = np.arange(int(d * SR)) / SR
    e = np.clip(t / .5, 0, 1) * np.clip((d - t) / .9, 0, 1)
    y = ruido(d, lambda t: (900 + 300 * np.sin(2 * np.pi * .31 * t), 5200 + 1500 * np.sin(2 * np.pi * .23 * t + 1), .8 + .2 * np.sin(2 * np.pi * .5 * t))) 
    y += (.10 * (np.sin(2 * np.pi * 58.3 * t) + .6 * np.sin(2 * np.pi * 87.4 * t + 1)))[:, None]
    return y * e[:, None]


def motor(t, f, aspero=.5):
    """Tono grave de un chorro: varias sierras un poco desafinadas."""
    x = sum(np.sin(2 * np.pi * np.cumsum(f * h * (1 + q)) / SR + rng.uniform(0, 6)) / h ** .9 for h in range(1, 9) for q in (-.006, 0, .007))
    return np.tanh(x * aspero)


def estela():
    d, s = 1.5, .92                                         # llega a los 0,92 s
    t = np.arange(int(d * SR)) / SR
    u = np.minimum(t, s) / s
    env = np.where(t < s, .015 + .985 * u ** 3.4, .55 + .45 * np.exp(-(t - s) / .12)) * np.clip((d - t) / .45, 0, 1)
    y = ruido(d, lambda q: (120 + 900 * (1 - np.minimum(q, s) / s), 1400 + 4200 * (np.minimum(q, s) / s) ** 2, 1.0)) * env[:, None]
    f = np.interp(t, [0, s * .8, s, s + .18, d], [150, 158, 150, 104, 98])
    pan = np.interp(t, [0, s], [.66, .5])[:, None]          # viene del horizonte, a la derecha
    y += .16 * filtro((motor(t, f) * env)[:, None] * np.sqrt(np.hstack([1 - pan, pan])) * 1.4, 'high', 70)
    return cola(y, .7, .25)


def roza():
    d, s = 1.0, .42
    t = np.arange(int(d * SR)) / SR
    env = np.exp(-np.abs(t - s) / np.where(t < s, .11, .16)) ** 1.0
    y = ruido(d, lambda q: (90.0, 700 + 6800 * np.exp(-np.abs(q - s) / .10), 1.0)) * env[:, None] * 1.6
    f = 120 * (1.0 + .28 * np.tanh((s - t) / .05))
    return y + .30 * filtro((motor(t, f, .8) * env)[:, None] * [1, 1], 'high', 60)


def caida():
    d = .7292                                               # 979 → 996,5
    t = np.arange(int(d * SR)) / SR
    env = (.10 + .90 * (t / d) ** 1.4) * np.clip(t / .03, 0, 1)
    y = ruido(d, lambda q: (200 + 500 * q / d, 1500 + 4300 * q / d, 1.0)) * env[:, None]
    f = np.interp(t, [0, d], [420, 760])                    # un silbido de aire que sube
    s = np.sin(2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 7 * t))) / SR) * env ** 1.5
    y += .05 * s[:, None]
    y[-int(.010 * SR):] *= np.linspace(1, 0, int(.010 * SR))[:, None]
    return y


if __name__ == '__main__':
    os.makedirs(SAL, exist_ok=True)
    for f in (arco, chispazo, restos, nubes, altura, estela, roza, caida):
        x = f()
        x = x / np.abs(x).max() * .9
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '256k', os.path.join(SAL, f.__name__ + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
