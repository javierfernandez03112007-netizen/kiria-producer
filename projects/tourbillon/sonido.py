"""Sonidos SINTETIZADOS del Bugatti Tourbillon (lo que no está en la biblioteca del canal y ElevenLabs no puede generar: su clave sigue sin
llegar, 9-12: 401 «Neither authorization header nor xi-api-key»).

El motor es un V16 atmosférico de cuatro tiempos: 16 explosiones cada 2 vueltas (una cada 45° de cigüeñal). Se sintetiza por ÓRDENES, como
se hace en los simuladores: la frecuencia de cada armónico es m × (vueltas por minuto ÷ 120) (m = orden del ciclo de 2 vueltas). Mandan los
órdenes de encendido (m = 16, 32, 48…: a 9.000 rpm el primero está en 1.200 Hz, las mismas «1.200 explosiones por segundo» del guion); los de
cada banco de 8 (m = 8, 24, 40…) suenan algo; el resto, poco y al azar, porque cada cilindro empuja un poco distinto (eso es lo que hace que
suene a motor y no a zumbido). Encima: ruido de escape que late con cada explosión, resonancias del escape, saturación según la carga
(acelerador) y petardeos al soltar el gas.

    from sonido import v16, curva, rodadura, turbo, electrico, explosion, petardeos
"""
import numpy as np
from scipy import signal
from scipy.interpolate import PchipInterpolator

SR = 48000


def T(n): return np.arange(n) / SR
def bp(x, f1, f2, o=2): return signal.sosfilt(signal.butter(o, [f1, f2], "bandpass", fs=SR, output="sos"), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, "lowpass", fs=SR, output="sos"), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, "highpass", fs=SR, output="sos"), x)
def norma(x, pico=0.5): return x / (np.abs(x).max() + 1e-9) * pico


def pico_eq(x, f, g_db, q=1.0):
    """Filtro de pico (resonancia del escape): + g_db en f."""
    A = 10 ** (g_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)


def curva(keys, n):
    """keys = [(t, v), …] (t crecientes) → un valor por muestra, suave y sin pasarse (PCHIP)."""
    ts, vs = zip(*keys)
    f = PchipInterpolator(ts, vs)
    return f(np.clip(T(n), ts[0], ts[-1]))


def v16(rpm, carga, seed=16, M=170, trozo=SR * 4):
    """rpm, carga (0–1): un valor por muestra. Devuelve el sonido del motor (sin normalizar el nivel: sube con las vueltas y la carga)."""
    n = len(rpm); r = np.random.default_rng(seed)
    fc = rpm / 120.0                                   # ciclos de 4 tiempos por segundo
    ph = 2 * np.pi * np.cumsum(fc) / SR                # fase del ciclo
    amp = np.zeros(M + 1)
    for m in range(1, M + 1):
        if m % 16 == 0: amp[m] = 1.0 / (m / 16) ** 0.85
        elif m % 8 == 0: amp[m] = 0.32 / (m / 8) ** 0.8
        elif m % 4 == 0: amp[m] = 0.12 / (m / 4) ** 0.7
        else: amp[m] = r.uniform(0.012, 0.05) * (1.0 if m < 40 else 40 / m)
    fase = r.uniform(0, 2 * np.pi, M + 1)
    # el «temblor» de cada armónico (cada explosión es un poco distinta): amplitud que varía despacio y al azar
    y = np.zeros(n)
    for s in range(0, n, trozo):
        e = min(n, s + trozo); P = ph[s:e]; F = fc[s:e]; C = carga[s:e]
        acc = np.zeros(e - s)
        for m in range(1, M + 1):
            f = m * F
            g = amp[m] * np.clip((11500 - f) / 3500, 0, 1)
            if not g.any(): continue
            g = g * (np.maximum(f, 60) / 900.0) ** (0.55 * (C - 0.45))     # más carga → más armónicos altos (más «rugido»)
            acc += g * np.sin(m * P + fase[m])
        y[s:e] = acc
    # ruido de escape que late con cada explosión (16 por ciclo) y crece con la carga
    pulso = (0.5 + 0.5 * np.cos(16 * ph)) ** 3
    ruido = bp(r.standard_normal(n), 180, 5200) * pulso * (0.10 + 0.45 * carga)
    y = y / (np.abs(y).max() + 1e-9) + ruido * 0.6
    # el escape: cuerpo grave, tubo, y un brillo metálico
    y = pico_eq(y, 130, 6, 0.9); y = pico_eq(y, 480, 4, 1.2); y = pico_eq(y, 1600, 3, 1.4); y = lp(y, 9000)
    # saturación (acelerador a fondo → más sucio) y nivel (más vueltas y más carga → más fuerte)
    drive = 1.0 + 2.6 * carga
    y = np.tanh(norma(y, 1.0) * drive) / np.tanh(drive)
    nivel = (0.30 + 0.70 * carga) * np.clip(rpm / 9000, 0.08, 1) ** 0.45
    return y * nivel


def petardeos(dur, tasa=7.0, seed=5):
    """Al soltar el gas (frenando): chasquidos secos del escape, al azar."""
    r = np.random.default_rng(seed); n = int(dur * SR); y = np.zeros(n); m = int(0.06 * SR)
    k = r.uniform(0, 0.2)
    while k < dur - 0.06:
        s = int(k * SR); t = T(m)
        p = bp(r.standard_normal(m), 300, 3500) * np.exp(-t / r.uniform(0.008, 0.02)) + np.sin(2 * np.pi * r.uniform(70, 110) * t) * np.exp(-t / 0.025) * 0.8
        y[s:s + m] += p * r.uniform(0.4, 1.0)
        k += r.exponential(1 / tasa)
    return norma(y)


def rodadura(v, seed=7):
    """Neumáticos sobre el hormigón y aire, según la velocidad v (m/s, un valor por muestra)."""
    r = np.random.default_rng(seed); n = len(v); k = np.clip(np.abs(v) / 27.8, 0, 1.3)
    rueda = lp(bp(r.standard_normal(n), 90, 1400), 900) * k ** 1.2
    aire = bp(r.standard_normal(n), 250, 3200) * k ** 2 * 0.5
    return rueda + aire


def turbo(giro, sopla, seed=9):
    """Un turbo: silbido que sube con el giro (0–1) y aire a presión (sopla, 0–1)."""
    r = np.random.default_rng(seed); n = len(giro)
    f = 1800 + 7400 * giro; ph = 2 * np.pi * np.cumsum(f) / SR
    silbido = (np.sin(ph) + 0.25 * np.sin(2 * ph + 1) + 0.08 * np.sin(3 * ph)) * giro ** 1.5
    aire = hp(r.standard_normal(n), 2500) * (0.15 * giro + 0.6 * sopla)
    return silbido * 0.5 + aire * 0.35


def electrico(giro, seed=11):
    """Motor eléctrico: zumbido limpio que sube con el giro (0–1): dos órdenes del rotor y un poco del inversor."""
    r = np.random.default_rng(seed); n = len(giro)
    f = 80 + 1500 * giro; ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * 0.6 + np.sin(3 * ph + 0.5) * 0.3 + np.sin(6.5 * ph) * 0.08
    inversor = bp(r.standard_normal(n), 7000, 11000) * 0.04
    return (y + inversor) * np.clip(giro * 3, 0, 1)


def explosion(dur=1.2, lento=2.0, seed=13):
    """Explosión de aire y gasolina dentro del cilindro, a cámara lenta: golpe grave que baja de tono + soplo."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = T(n)
    f = (95 * np.exp(-t / (0.25 * lento)) + 38); ph = 2 * np.pi * np.cumsum(f) / SR
    golpe = np.sin(ph) * np.exp(-t / (0.22 * lento))
    soplo = lp(r.standard_normal(n), 1400) * np.exp(-t / (0.12 * lento)) * 0.6
    ataque = np.minimum(1, t / 0.004)
    return norma((golpe + soplo) * ataque)


def chirrido_ruedas(dur=0.5, seed=17):
    """Las ruedas de atrás patinan un instante al arrancar (corto y suave)."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = T(n)
    y = bp(r.standard_normal(n), 1800, 4200) * (1 + 0.5 * np.sin(2 * np.pi * 37 * t))
    return norma(y * np.minimum(1, t / 0.02) * np.exp(-t / (dur * 0.4)))
