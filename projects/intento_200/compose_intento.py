"""Compone «Intento 200» (vídeo SIN VOZ de 26,3 s, color cálido de cine): fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30)
+ efectos de sonido, uno por suceso y en su instante. Sin música (Javi pone una canción al subirlo si quiere).

Sonidos: los del monopatín no están en la biblioteca del canal y la clave de ElevenLabs del entorno no entra (va en el encabezado «Elevenlabs» y la
API la espera en «xi-api-key»), así que se SINTETIZAN aquí con física sencilla: ruedas sobre losas (rumor + un «clac» en cada junta, delante y
detrás), «pop» de la cola (chasquido + resonancia de madera + la lija del pie que sube), el giro de la tabla, la caída limpia, la tabla que rebota,
golpes del cuerpo, manos, derrape, lluvia, ciudad por la tarde, de noche y al amanecer con pájaros, y el pitido de oídos tras el golpe.
De la biblioteca (projects/*/assets/sfx): golpes de hormigón y de cine, el reloj y el contador de las cámaras rápidas, el latido, los whoosh de los
fogonazos y el brillo dorado del 200. Los instantes salen de la misma cuenta que la escena (web/src/37_skate.js y 38_shots.js).

    python3 projects/intento_200/compose_intento.py [--sfx]          (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
"""
import os
import subprocess
import sys

import numpy as np
from scipy import signal

ROOT = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.abspath(os.path.join(ROOT, ".."))
FPS = int(os.environ.get("FPS_IN", 60))
W, H, DUR = 1080, 1920, 26.3
N = int(round(DUR * FPS))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
SR = 48000
RNG = np.random.default_rng(200)

# ---- la misma física que la escena: cuándo toca el suelo la tabla tras saltar la escalera (s desde el «pop»)
TL = (3 + np.sqrt(9 + 4 * 4.905 * 1.18)) / (2 * 4.905)       # 0,884 s


def ramp_tau():                       # el plano a cámara lenta del 200 (como RAMP en 38_shots.js)
    def sp(t):
        if t < -0.25: return 1.0
        if t < -0.05: u = (t + 0.25) / 0.2; return 1 + (0.33 - 1) * u * u * (3 - 2 * u)
        if t < 0.55: return 0.33
        u = min(1, (t - 0.55) / 0.2); return 0.33 + (0.8 - 0.33) * u * u * (3 - 2 * u)
    tb, t = [-0.45], -0.45
    for _ in range(int(2.6 * 600)):
        t += sp(t) / 600; tb.append(t)
    return np.array(tb)


RAMP = ramp_tau()
def ramp_u(tau): return float(np.argmax(RAMP >= tau)) / 600       # segundos del plano en que se llega a ese τ


# ---- utilidades
def T(n): return np.arange(n) / SR
def env(n, a=0.002, d=0.1): t = T(n); return np.minimum(1, t / max(a, 1e-5)) * np.exp(-t / d)
def bp(x, f1, f2, o=2): sos = signal.butter(o, [f1, f2], "bandpass", fs=SR, output="sos"); return signal.sosfilt(sos, x)
def lp(x, f, o=2): sos = signal.butter(o, f, "lowpass", fs=SR, output="sos"); return signal.sosfilt(sos, x)
def hp(x, f, o=2): sos = signal.butter(o, f, "highpass", fs=SR, output="sos"); return signal.sosfilt(sos, x)
def nz(n): return RNG.standard_normal(n)
def dsin(f, tau, n, ph=0.0): t = T(n); return np.sin(2 * np.pi * f * t + ph) * np.exp(-t / tau)
def slow(x, k=2):                     # cámara lenta: más largo y más grave
    return signal.resample_poly(x, k, 1)
def fade(x, fi=0.004, fo=0.05):
    x = x.copy(); a = min(len(x), int(fi * SR)); b = min(len(x), int(fo * SR))
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[len(x) - b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


# ---- sonidos del monopatín y del cuerpo (sintetizados)
def rolling(dur, speed=4.6, joint=0.6, seed=0):
    n = int(dur * SR); r = np.random.default_rng(seed); t = T(n)
    rum = bp(r.standard_normal(n), 70, 650) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.7 * t + seed))
    grit = bp(r.standard_normal(n), 1800, 6500) * 0.18
    y = rum * 0.55 + grit
    clk = np.zeros(n); per = joint / max(speed, 0.3); c = dsin(140, 0.02, int(0.06 * SR)) * 0.5 + bp(r.standard_normal(int(0.06 * SR)), 900, 5000) * env(int(0.06 * SR), 0.0004, 0.006)
    k = r.uniform(0, per)
    while k < dur:
        for off, g in ((0, 1.0), (0.36 / max(speed, 0.3), 0.8)):
            s = int((k + off) * SR)
            if s < n: e = min(n, s + len(c)); clk[s:e] += c[:e - s] * g * r.uniform(0.7, 1.1)
        k += per * r.uniform(0.85, 1.15)
    return fade(y + clk * 0.9, 0.05, 0.12) * 0.55


def pop():
    n = int(0.35 * SR); y = nz(n) * env(n, 0.0004, 0.012) * 0.9
    y += (dsin(165, 0.045, n) * 0.8 + dsin(395, 0.03, n) * 0.5 + dsin(1120, 0.012, n) * 0.35) * env(n, 0.0005, 1)
    s = int(0.018 * SR); y[s:] += (dsin(240, 0.02, n - s) * 0.35 + nz(n - s) * env(n - s, 0.0003, 0.005) * 0.4)
    g0 = int(0.03 * SR); gl = int(0.09 * SR); y[g0:g0 + gl] += bp(nz(gl), 2200, 7000) * np.sin(np.linspace(0, np.pi, gl)) * 0.35     # la lija del pie de delante
    return fade(y, 0.0005, 0.05) * 0.9


def whir(dur=0.3, rate=7.0):
    n = int(dur * SR); t = T(n); am = 0.55 + 0.45 * np.sin(2 * np.pi * rate * t) ** 2
    return fade(bp(nz(n), 350, 2600) * am * np.sin(np.pi * t / dur) ** 1.5, 0.01, 0.05) * 0.32


def land(roll_after=1.2, seed=1):
    n = int(0.5 * SR); t = T(n); f = 85 * np.exp(-t / 0.08) + 45
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.09) * 1.0 + nz(n) * env(n, 0.0004, 0.02) * 0.8
    r = np.random.default_rng(seed)
    for fr in (1650, 2380, 3170, 4300): y += dsin(fr * r.uniform(0.95, 1.05), r.uniform(0.05, 0.11), n) * 0.06
    if roll_after > 0:
        rl = rolling(roll_after, 4.3, seed=seed + 5); y = np.concatenate([y, np.zeros(max(0, len(rl) - n))]); y[int(0.02 * SR):int(0.02 * SR) + len(rl)] += rl[:len(y) - int(0.02 * SR)] * 0.9
    return fade(y, 0.0005, 0.15)


def knock(g=1.0, seed=0, wood=1.0, metal=0.4):
    n = int(0.25 * SR); r = np.random.default_rng(seed)
    y = (dsin(r.uniform(190, 260), 0.04, n) * 0.6 + dsin(r.uniform(480, 600), 0.025, n) * 0.4 + dsin(r.uniform(1200, 1500), 0.01, n) * 0.3) * wood
    y += nz(n) * env(n, 0.0003, 0.006) * 0.6
    for fr in (1800, 2700, 3900): y += dsin(fr * r.uniform(0.9, 1.1), r.uniform(0.04, 0.09), n) * 0.08 * metal
    return fade(y * g, 0.0003, 0.04)


def clatter(times, gains, slide=0.0, seed=3):
    dur = max(times) + 0.3 + slide; n = int(dur * SR); y = np.zeros(n)
    for i, (tt, g) in enumerate(zip(times, gains)):
        k = knock(g, seed + i); s = int(tt * SR); y[s:s + len(k)] += k[:n - s]
    if slide > 0:
        s = int(times[-1] * SR); m = int(slide * SR); sl = bp(nz(m), 500, 3200) * np.linspace(1, 0, m) ** 1.5 * (0.6 + 0.4 * np.abs(np.sin(np.linspace(0, 60, m))))
        y[s:s + m] += sl[:n - s] * 0.35
    return y


def thud(g=1.0):
    n = int(0.45 * SR); t = T(n); f = 62 * np.exp(-t / 0.1) + 38
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.12) + bp(nz(n), 200, 1500) * env(n, 0.001, 0.07) * 0.5
    return fade(y * g, 0.001, 0.1)


def slap(g=1.0):
    n = int(0.15 * SR); y = bp(nz(n), 800, 5000) * env(n, 0.0004, 0.014) * 1.2 + dsin(150, 0.03, n) * 0.4
    return fade(y * g, 0.0003, 0.03)


def scrape(dur, g=1.0):
    n = int(dur * SR); t = T(n); am = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 27 * t + np.sin(2 * np.pi * 3 * t) * 4))
    return fade(bp(nz(n), 300, 2600) * am * np.linspace(1, 0.1, n) * 0.5 * g, 0.01, 0.15)


def step(g=1.0):
    n = int(0.2 * SR); y = dsin(105, 0.03, n) * 0.8 + bp(nz(n), 1000, 4500) * env(n, 0.002, 0.04) * 0.35
    return fade(y * g, 0.001, 0.05)


def tinnitus(dur):
    n = int(dur * SR); t = T(n); return fade(np.sin(2 * np.pi * 3650 * t) * 0.05 * (1 - t / dur) ** 1.5, 0.15, 0.2)


def slowmo(dur):
    n = int(dur * SR); t = T(n); f = 120 * np.exp(-t / (dur * 0.5)) + 42
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + lp(nz(n), 380) * 0.9
    return fade(y * np.sin(np.pi * np.minimum(1, t / dur)) ** 0.7, 0.05, 0.3) * 0.6


def rain(dur, seed=11, drops=1.0):
    n = int(dur * SR); r = np.random.default_rng(seed); y = bp(r.standard_normal(n), 900, 9000) * 0.12 + bp(r.standard_normal(n), 90, 420) * 0.05
    k = int(dur * 260 * drops); pos = r.integers(0, n - int(0.02 * SR), k); m = int(0.012 * SR)
    for p in pos:
        f = r.uniform(1800, 6500); y[p:p + m] += np.sin(2 * np.pi * f * np.arange(m) / SR) * np.exp(-np.arange(m) / (SR * r.uniform(0.002, 0.005))) * r.uniform(0.02, 0.12)
    return fade(y, 0.4, 0.4)


def city(dur, kind="tarde", seed=21):
    n = int(dur * SR); r = np.random.default_rng(seed); t = T(n)
    y = lp(r.standard_normal(n), 220) * (0.5 + 0.2 * np.sin(2 * np.pi * 0.11 * t)) * (0.55 if kind != "noche" else 0.32)
    if kind in ("tarde", "amanecer"):                       # pájaros: trinos cortos (barridos de 2,5–5,5 kHz) en grupos
        k = int(dur * (2.2 if kind == "amanecer" else 1.2)); m = int(0.09 * SR)
        for p in r.integers(0, n - 6 * m, k):
            f0, f1 = r.uniform(2600, 4200), r.uniform(3500, 5800)
            for j in range(r.integers(2, 5)):
                q = p + j * int(r.uniform(0.07, 0.13) * SR); f = np.linspace(f0, f1, m) * r.uniform(0.95, 1.05)
                y[q:q + m] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.linspace(0, np.pi, m)) ** 2 * r.uniform(0.008, 0.03)
    return fade(y, 0.5, 0.5)


# ---- la biblioteca del canal
_CACHE = {}
def sample(name):
    if name not in _CACHE:
        proj, nm = name.split("/")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", os.path.join(PROJ, proj, "assets", "sfx", nm + ".mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64); x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02); _CACHE[name] = x[max(0, on[0] - int(0.004 * SR)):] if len(on) else x
    return _CACHE[name]


def sfx_track(path):
    out = np.zeros(int((DUR + 1.0) * SR))

    def put(x, t0, g=1.0):
        if isinstance(x, str): x = sample(x)
        s = int(t0 * SR)
        if s < 0: x = x[-s:]; s = 0
        e = min(len(out), s + len(x))
        if e > s: out[s:e] += x[:e - s] * g

    def lib(name, t0, dur, g=1.0, fo=0.08):
        x = sample(name)[:int(dur * SR)]; put(fade(x, 0.004, fo), t0, g)

    # ambiente: tarde (0–7,75), se hace de noche (cámara rápida), noche, lluvia, amanece (cámara rápida), mañana
    put(city(8.6, "tarde", 1), 0.0, 0.9); put(city(2.6, "noche", 2), 8.4, 0.9); put(city(4.4, "noche", 3), 9.1, 0.8)
    put(rain(3.0, 4, 0.6), 11.1, 0.42); put(rain(3.2, 5, 1.0), 12.0, 0.6); put(rain(1.6, 6, 0.8) * np.linspace(1, 0, int(1.6 * SR)), 13.85, 0.55)
    put(city(2.0, "amanecer", 7) * np.linspace(0, 1, int(2.0 * SR)), 13.9, 0.9); put(city(11.0, "amanecer", 8), 15.3, 1.0)

    # 1–2 · INTENTO 1 a cámara lenta y el golpe: zumbido grave, el giro lento, la tabla que choca y él contra el suelo
    put(slowmo(1.6), 0.0, 1.0); put(slow(whir(0.4, 6), 2), 0.0, 0.8)
    t_land = 1.25 + (TL - 0.84) / 0.95
    put(land(0, 2), t_land, 1.0); lib("magisterio/impacto", t_land - 0.01, 0.8, 0.55)
    put(clatter([0.02, 0.17, 0.36, 0.5], [0.9, 0.6, 0.45, 0.25], slide=0.5, seed=4), t_land, 0.8)
    put(slap(1.0), 1.25 + (TL + 0.3 - 0.84) / 0.95, 0.9); put(thud(1.0), 1.25 + (TL + 0.48 - 0.84) / 0.95, 1.0); lib("robo_banco/hormigon", 1.25 + (TL + 0.48 - 0.84) / 0.95, 0.7, 0.5)
    put(scrape(0.55, 1.0), 1.25 + (TL + 0.5 - 0.84) / 0.95, 0.9)
    # 3 · en el suelo: pitido en los oídos;  4 · el amigo se ríe (sin voz: solo el ambiente)
    put(tinnitus(1.4), 2.05, 1.0)
    # 5 · vuelve andando
    for k in range(4): put(step(0.6), 3.48 + k * 0.19, 0.6)
    # 6 · INTENTO 2: rueda, pop, giro, cae en la tabla boca abajo y se cae de culo
    put(rolling(0.3, seed=7), 4.15, 0.7); put(pop(), 4.2, 1.0); put(whir(0.28), 4.28, 0.9)
    t2 = 4.15 + (TL + 0.05); put(knock(1.0, 9, metal=1.0), t2, 0.9); put(clatter([0.05, 0.25], [0.5, 0.3], slide=0.8, seed=10), t2, 0.7)
    put(thud(0.9), t2 + 0.28, 0.9); put(thud(0.6), t2 + 0.5, 0.7)
    # 7 · INTENTO 7: cae de pie y corre; la tabla rebota
    t7 = 5.25 + (TL - 0.62); put(step(1.0), t7, 0.9); put(step(0.8), t7 + 0.03, 0.6)
    for k in range(1, 4): put(step(0.8), t7 + 0.12 + k * 0.17, 0.7)
    put(clatter([0.36, 0.5, 0.62], [0.8, 0.45, 0.3], slide=0.5, seed=12), t7, 0.75)
    # 8 · INTENTO 12: pop, giro y la tabla contra la espinilla
    put(rolling(0.12, seed=13), 5.85, 0.6); put(pop(), 5.95, 1.0); put(whir(0.15), 6.03, 0.8)
    put(knock(1.1, 14, wood=1.2, metal=0.2), 5.85 + 0.35, 1.0); put(thud(0.5), 5.85 + 0.36, 0.6)
    # 9 · INTENTO 23: cae sobre la tabla, sale disparada, él de espaldas
    t9 = 6.5 + (TL + 0.02 - 0.5); put(land(1.0, 15), t9, 0.8); put(thud(1.0), t9 + 0.25, 0.9); put(thud(0.6), t9 + 0.45, 0.7)
    # 10 · se mira las palmas (nada; respira)
    # 11 · cámara rápida al anochecer: reloj y contador
    lib("medicina/reloj", 7.75, 0.9, 0.45, 0.15); lib("medicina/reloj", 8.6, 0.6, 0.4, 0.2); lib("lanzamiento/contador", 7.8, 1.0, 0.35, 0.2)
    for k in range(4): put(knock(0.35, 30 + k), 7.95 + k * 0.33, 0.6)
    # 12 · INTENTO 41: de noche, cae y se apoya en las manos
    t12 = 9.15 + (TL - 0.85); put(land(0.6, 16), t12, 0.85); put(slap(1.0), 9.15 + (TL + 0.32 - 0.85), 0.9); put(thud(0.7), 9.15 + (TL + 0.55 - 0.85), 0.8)
    # 13 · INTENTO 58: la tabla vuela hacia la cámara y choca
    lib("economia/whoosh", 9.8 + 0.1, 0.5, 0.6); t13 = 9.8 + (TL + 0.13 - 0.45); put(knock(1.2, 17, metal=1.0), t13, 1.0); lib("robo_banco/hormigon", t13, 0.6, 0.5)
    # 14 · solo: casi silencio (la ciudad de noche); 15 · empieza a llover (gotas cerca y la rueda que gira)
    for k in range(10): put(dsin(RNG.uniform(2500, 5200), 0.004, int(0.02 * SR)) * 0.12, 11.25 + k * 0.055 + RNG.uniform(0, 0.03), 1.0)
    # 16 · INTENTO 77 bajo la lluvia, a cámara lenta: el golpe y el agua
    put(slowmo(0.9), 11.8, 0.7); t16 = 11.8 + (TL - 0.78) / 0.5; put(slow(land(0, 18), 2), t16, 0.8); put(slow(thud(1.0), 2), 11.8 + (TL + 0.3 - 0.78) / 0.5, 1.0)
    lib("medicina/zambullida", 11.8 + (TL + 0.3 - 0.78) / 0.5, 0.35, 0.8, 0.15)
    # 17–18 · la cara empapada; sube la escalera (pasos mojados)
    for k in range(3): put(step(0.7), 13.28 + k * 0.3, 0.7)
    # 19 · cámara rápida hasta el amanecer
    lib("medicina/reloj", 13.9, 0.9, 0.4, 0.15); lib("medicina/reloj", 14.6, 0.6, 0.35, 0.2); lib("lanzamiento/contador", 13.95, 1.0, 0.35, 0.2)
    for k in range(4): put(knock(0.3, 40 + k), 14.05 + k * 0.3, 0.55)
    # 20 · seis fogonazos: un whoosh y un golpe en cada uno
    for i in range(6):
        lib(["gafas/whoosh", "economia/whoosh", "medicina/whoosh"][i % 3], 15.2 + i * 0.2 - 0.03, 0.22, 0.45, 0.05); put(thud(0.8) if i % 2 == 0 else knock(0.9, 50 + i), 15.2 + i * 0.2 + 0.06, 0.8)
    # 21 · vuelven los amigos (pasos)
    for k in range(4): put(step(0.45), 16.45 + k * 0.16, 0.55)
    # 22 · INTENTO 199: cae bien, rueda… y se clava una rueda
    t22 = 17.1 + (TL - 0.5) / 1.05; put(land(0.55, 19), t22, 0.85); t22b = 17.1 + (TL + 0.55 - 0.5) / 1.05
    put(knock(1.2, 20, metal=1.0), t22b, 1.0); put(scrape(0.25, 0.8), t22b, 0.7)
    for k in range(4): put(step(0.8), t22b + 0.15 + k * 0.17, 0.7)
    # 23 · su cara: latidos
    lib("medicina/latido", 18.15, 0.9, 0.9); lib("medicina/latido", 18.6, 0.6, 0.7)
    # 24 · INTENTO 200: empuja (pie que roza y ruedas), el pop y el giro a cámara lenta, la caída limpia, el brillo dorado
    put(rolling(0.62, seed=21), 18.8, 0.8); put(scrape(0.16, 0.6), 18.8 + 0.16, 0.6)
    put(rolling(0.4, seed=22), 19.4, 0.8); u0 = ramp_u(0.0); put(slow(pop(), 2), 19.4 + u0, 1.0); put(slowmo(2.2), 19.4 + u0 - 0.1, 0.9)
    put(slow(whir(0.32, 7), 3), 19.4 + ramp_u(0.08), 0.9); lib("economia/subida", 19.4 + ramp_u(0.4), 1.2, 0.5, 0.3)
    t24 = 22.0 + (TL - 0.78); put(land(1.4, 23), t24, 1.1); lib("magisterio/impacto", t24 - 0.01, 0.8, 0.45); lib("medicina/dorado", t24 + 0.05, 0.85, 0.6, 0.2)
    # 25 · rueda con los brazos arriba; los amigos corren (pasos rápidos)
    put(rolling(1.3, 3.6, seed=24), 22.5, 0.7)
    for k in range(7): put(step(0.6), 22.65 + k * 0.15, 0.6)
    # 26 · el abrazo y la frase
    lib("economia/brillo", 24.25, 1.0, 0.5, 0.3)
    return out


def write(path, out):
    out = np.tanh(out * 1.0) * 0.9
    pcm = (np.repeat(out[:, None], 2, axis=1) * 32767).astype(np.int16)
    import wave
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def main(dst=os.path.join(ROOT, "out", "intento_200.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]})")
    sfxp = os.path.join(ROOT, "out", "sfx.wav"); write(sfxp, sfx_track(sfxp))
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(FRAMES, "f%05d.jpg"), "-i", sfxp, "-filter_complex",
           "[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.89:level=false,aresample=48000,aformat=channel_layouts=stereo,apad[a]",
           "-map", "0:v", "-map", "[a]", "-frames:v", str(N), "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p",
           "-vf", f"scale={W}:{H}:flags=lanczos", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart", dst]
    subprocess.run(cmd, check=True)
    print("vídeo →", dst)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--sfx":
        write(os.path.join(ROOT, "out", "sfx.wav"), sfx_track(None)); print("τ de caída", round(TL, 3), "pop del 200 en", round(19.4 + ramp_u(0.0), 2))
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
