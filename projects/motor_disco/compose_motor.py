"""Compone «El motor de 13 kilos» (Mercedes-YASA, flujo axial): fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) +
subtítulos palabra a palabra en Impact + la voz de Javi (ElevenLabs, 10-12, ajustada con ajustar_voz.py) + efectos, uno por suceso. Sin música.
Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js. Las piezas que dura la imagen y no la voz (la lluvia
de 20 discos, la luz que corre por las bobinas, la arrancada del coche) están en las constantes de abajo: hay que dejarlas IGUAL que en
web/historia.js cuando esté hecho.

Efectos: de la biblioteca del canal (projects/*/assets/sfx) y, lo que no está en ella (el motor eléctrico, las bobinas que se encienden una
tras otra, la puerta que no para de girar), SINTETIZADO aquí y en sonido.py (el del Tourbillon): la clave de ElevenLabs sigue sin llegar
(401), así que no se pueden generar. El motor suena SOLO en tres momentos (Javi, 10-12: «reduce el sonido del motor, úsalo pocas veces en
momentos indicados y que suene a motor»): ver motores().

Sin parones (Javi, 11-12): los fotogramas, la voz y las marcas están en tiempo de ESCENA (41,9 s); el vídeo montado, en tiempo de SALIDA
(≈ 38,1 s): los tramos de DEPRISA (huecos sin voz con la imagen quieta o lenta) pasan más deprisa y todo lo demás va igual. Ver a_salida().

    python3 compose_motor.py [--test t1 t2 …] [--sfx] [--audio]   (--test: instantes del vídeo montado; FRAMES_DIR=out/prev FPS_IN=30
                                                                    para la vista previa)
"""
import json
import os
import re
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.signal import fftconvolve

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
sys.path.insert(0, ROOT)
from engine.fin_draw import prog, hex_bgr  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402
import sonido as so  # noqa: E402

FPS, W, H = int(os.environ.get("FPS_IN", 60)), 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
_HP = os.path.join(ROOT, "web", "historia.js")
_HJS = open(_HP, encoding="utf-8").read() if os.path.exists(_HP) else ""
_FIN = re.search(r"export const FIN = ([\d.]+);", _HJS)
END = float(_FIN.group(1)) if _FIN else 41.9      # = FIN de web/historia.js; mientras no esté, 41,9 s (la voz acaba en 41,02)
N = int(round(END * FPS))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]


def at(word, line, k=1):
    c = 0
    for w in WORDS:
        if w["line"] == line and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["start"] - 0.03
    raise KeyError(word)


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo)
GO, WH = "#FFD54A", "#F2F4F6"
_K = {1: {"trece": GO, "kilos": GO, "mil": GO, "caballos": GO},
      2: {"V16": GO, "Bugatti": GO, "veinte": GO},
      3: {"truco": GO, "tú": GO, "puerta": GO},
      4: {"bobinas": GO, "cobre": GO, "persiguen": GO},
      5: {"normal": GO, "eje": GO, "bisagras": GO},
      6: {"pomo": GO, "borde": GO, "plato": GO},
      7: {"coche": GO, "AMG": GO, "tres": GO},
      8: {"Mándaselo": GO, "grande": GO, "potente": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba y la pieza en el centro


def leer(f):
    img = cv2.imread(os.path.join(FRAMES, f"f{min(N - 1, max(0, f)):05d}.jpg"))
    if img is None and os.environ.get("TEST_FONDO"): img = np.full((H, W, 3), 40, np.uint8)     # (solo --test sin fotogramas)
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    return img


_A_LINEAL = np.array([(c / 255) / 12.92 if c <= 10 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in range(256)], np.float32)


def compose(fi):
    t = fi / FPS                                                   # tiempo del vídeo montado (sin parones, ver DEPRISA)
    s = float(a_escena(t)); p = s * FPS; k = float(np.interp(s, _G, _V))
    if k < 1 + 1e-6:
        img = leer(int(round(p))).astype(np.float32) / 255         # a su velocidad: el fotograma de la escena, tal cual
    else:
        # más deprisa: la media, en luz lineal, de los fotogramas de la escena que caen dentro del obturador alargado k veces (pesos por
        # solape). Es el desenfoque de movimiento que tendría la escena a esa velocidad, y no avanza a saltos de 2 y 3 fotogramas
        ancho = 1 + (k - 1) * OBTURADOR; a, b = p - ancho / 2, p + ancho / 2
        acc, tot = 0.0, 0.0
        for f in range(int(np.floor(a + 0.5)), int(np.ceil(b - 0.5)) + 1):
            w = min(f + 0.5, b) - max(f - 0.5, a)
            if w > 1e-6: acc = acc + w * _A_LINEAL[leer(f)]; tot += w
        x = np.clip(acc / tot, 0, 1)
        img = np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055).astype(np.float32)
    SUBS.draw(img, t, 1 - prog(t, END_S - 0.45, 0.3))            # el último subtítulo se va antes del último fotograma (bucle)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS
    SUBS = Subs(LINES_S, KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")


# ---------------------------------------------------------------- efectos
SR = so.SR
_CACHE = {}


def sample(name, sr=SR):                          # mono, sin el silencio del principio, pico a 0,5
    if name not in _CACHE:
        proj, nm = name.split("/")
        src = os.path.join(ROOT, "..", proj, "assets", "sfx", nm + ".mp3")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", src, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64); x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02); _CACHE[name] = x[max(0, on[0] - int(0.004 * sr)):] if len(on) else x
    return _CACHE[name]


def times():
    k = lambda w, li, n=1: at(w, li, n)
    return dict(motor=k("motor", 1), trece=k("trece", 1), con=k("con", 1), mil=k("mil", 1), caballos=k("caballos", 1),
                los2=k("Los", 2), v16=k("V16", 2), bugatti=k("Bugatti", 2), veinte=k("veinte", 2),
                truco=k("truco", 3), usas=k("usas", 3), abrir=k("abrir", 3), puerta3=k("puerta", 3),
                dentro=k("Dentro", 4), bobinas=k("bobinas", 4), encienden=k("encienden", 4), imanes4=k("imanes", 4), persiguen=k("persiguen", 4),
                un5=k("Un", 5), normal=k("normal", 5), tiene=k("tiene", 5), eje=k("eje", 5), empujar=k("empujar", 5), puerta5=k("puerta", 5),
                bisagras=k("bisagras", 5),
                este=k("Este", 6), empuja=k("empuja", 6), pomo=k("pomo", 6), imanes6=k("imanes", 6), borde=k("borde", 6), plato=k("plato", 6),
                coche=k("coche", 7), amg=k("AMG", 7), tres=k("tres", 7),
                mandaselo=k("Mándaselo", 8), potente=k("potente", 8))


# lo que dura la imagen (dejarlo igual que en web/historia.js)
def tramos(T_):
    return dict(
        golpe_v16=T_["v16"] + 0.15,                          # el V16 cae en el plato de la báscula
        discos=(T_["veinte"] + 0.08, 1.45, 20),               # llueven 20 discos: (empieza, dura, cuántos); el brazo queda recto en el último
        bobinas=(T_["encienden"] + 0.02, 1.5, 12),            # la luz corre por el anillo, bobina a bobina
        tres=(T_["tres"] + 0.05, 0.14, 3),                    # salen los tres discos del AMG (uno cada 0,14 s) y encajan 0,5 s después
        arranca=T_["tres"] + 1.25,                            # el coche arranca hacia la cámara
        dentro=T_["mandaselo"] + 0.25)                        # la cámara se mete en el motor de atrás y acaba a ras del disco (bucle)


def sm(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- sin parones
# Javi (11-12): «hay parones innecesarios, el ritmo es perfecto, solo evita los parones: que sea todo seguido y fluido». Entre frase y
# frase la voz callaba 0,8–2,4 s mientras la imagen enseñaba la idea, y en varios de esos huecos la imagen se quedaba casi quieta (medido:
# diferencia entre fotogramas < 0,5 de 255) o iba muy despacio. Esos tramos pasan más deprisa; lo que se dice y lo que se ve mientras
# se habla va a su velocidad. Los fotogramas son los mismos (out/frames, en tiempo de ESCENA, el de web/historia.js y tiempos.json); el
# vídeo montado va en tiempo de SALIDA, más corto. (desde, hasta, cuántas veces más deprisa), en tiempo de escena, siempre DENTRO de un
# silencio de la voz (≥ 0,04 s de margen); entre velocidades, rampas suaves de RAMPA s.
DEPRISA = [(10.00, 11.05, 8.0),    # tras «veinte de estos»: la báscula ya equilibrada, quieta
           (13.62, 14.10, 2.0),    # el negro al cruzar la puerta, hasta que aparece el motor despiezado
           (19.25, 20.62, 2.2),    # tras «persiguen»: los imanes siguen dando vueltas detrás de la luz
           (25.46, 26.12, 1.25),   # tras «bisagras»: la cámara rodea la puerta que no se mueve…
           (26.15, 26.76, 6.0),    #   … y se queda quieta
           (31.28, 32.95, 3.5),    # plano héroe tras el «clac»: el motor gira y la cámara se aleja despacio
           (36.90, 37.28, 2.0),    # los tres discos acaban de encajar en el coche
           (37.72, 38.02, 1.5)]    # «HASTA 1.169 CV» ya quieto y el coche empieza a moverse
RAMPA = 0.08
OBTURADOR = 0.5                                                       # main.js: 180° a 60 fps (cada fotograma, medio fotograma expuesto)
_DT = 0.0005
_G = np.arange(0.0, END + 2.0, _DT)                                  # tiempo de escena, cada medio milisegundo
_V = np.ones_like(_G)                                                 # velocidad: segundos de escena por segundo de vídeo


def _ahorro(p, k):                                                    # lo que se ahorra un tramo (sumado como en _SAL)
    return float(np.sum(_DT * (1 - 1 / (1 + (k - 1) * p[:-1]))))


for _a, _b, _k in DEPRISA:
    # cada tramo ahorra un número ENTERO de fotogramas (se ajusta su velocidad, muy poco): así, fuera de los tramos, cada fotograma del
    # vídeo es uno de la escena tal cual (no la mezcla de dos) y la voz va con un desfase entero de muestras
    _p = sm(_G, _a, _a + RAMPA) * (1 - sm(_G, _b - RAMPA, _b)); _obj = round(_ahorro(_p, _k) * FPS) / FPS
    _lo, _hi = 1.0, 4.0 * _k
    for _ in range(80):
        _m = 0.5 * (_lo + _hi); _lo, _hi = (_m, _hi) if _ahorro(_p, _m) < _obj else (_lo, _m)
    _V += (0.5 * (_lo + _hi) - 1) * _p
_SAL = np.concatenate([[0.0], np.cumsum(_DT / _V[:-1])])             # el instante del vídeo de cada instante de escena


def a_salida(t):
    """Tiempo de escena (fotogramas, voz grabada, marcas, efectos) → tiempo del vídeo montado."""
    return np.interp(t, _G, _SAL)


def a_escena(t):
    """Tiempo del vídeo montado → tiempo de escena."""
    return np.interp(t, _SAL, _G)


END_S = float(a_salida(END))                                          # lo que dura el vídeo montado
N_S = int(round(END_S * FPS))
LINES_S = [dict(l, start=float(a_salida(l["start"])), end=float(a_salida(l["end"])),
                words=[dict(w, start=float(a_salida(w["start"])), end=float(a_salida(w["end"]))) for w in l["words"]]) for l in LINES]


def rejilla(t0, t1):
    """Las muestras de audio del vídeo montado entre los instantes de ESCENA t0 y t1: (instante del vídeo de la primera, tiempo de escena
    de cada una). Lo sintetizado se calcula sobre el tiempo de escena (va con la imagen) pero muestra a muestra en el del vídeo: donde la
    imagen va más deprisa, el motor sube y baja más deprisa, sin cambiar de tono."""
    o0, o1 = float(a_salida(t0)), float(a_salida(t1)); n = int(round((o1 - o0) * SR))
    return o0, a_escena(o0 + np.arange(n) / SR)


def voz_seguida(dst=os.path.join(ROOT, "out", "voz_seguida.wav")):
    """La voz de Javi en el tiempo del vídeo: cada muestra toma la de su instante de escena. En las frases es la misma voz, muestra a
    muestra; en los tramos que van más deprisa solo hay silencio."""
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", AUDIO, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    s = a_escena(np.arange(int(round(END_S * SR))) / SR); src = np.round(s * SR).astype(np.int64)
    y = np.where(src < len(x), x[np.minimum(src, len(x) - 1)], 0) / np.interp(s, _G, _V) ** 4   # (lo que queda en los huecos, a −65 dB, fuera)
    y = y.astype(np.float32)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_f32le", dst],
                   input=y.tobytes(), check=True)
    return dst


def pchip(keys, t):
    """keys = [(segundo, valor), …] → el valor en cada t, suave y sin pasarse."""
    ts, vs = zip(*keys)
    return PchipInterpolator(ts, vs)(np.clip(t, ts[0], ts[-1]))


def lento(r, n, f=4.0):
    """Ruido lento (± 1, hasta ≈ f Hz): lo que varía cada armónico de un motor de verdad (ningún imán ni ninguna bobina es igual)."""
    k = int(n / SR * f * 2) + 4
    x = so.lp(np.interp(np.arange(n), np.linspace(0, n, k), r.standard_normal(k)), f)
    return x / (np.abs(x).max() + 1e-9)


# los órdenes del motor (frecuencia = orden × vueltas por segundo del eje) y su peso. 8 pares de polos: la fuerza magnética late 16 veces
# por vuelta → mandan el 16 y el 32 (el «iiiin» que sube con las vueltas), algo del 8, el 24 y el 48; las 18 ranuras del estátor dan el
# 18 y el 14, que baten con el 16 (eso es la aspereza, el «rrr» que hace que suene a motor y no a un tono); el 1 y el 2: el desequilibrio
# del rotor (el temblor grave). Los demás, poco y al azar.
ORDENES = {1: 0.30, 2: 0.20, 8: 0.22, 14: 0.15, 16: 1.0, 18: 0.26, 24: 0.16, 32: 0.42, 34: 0.10, 40: 0.07, 48: 0.16, 64: 0.06}


def motor_e(giro, carga, seed=41, fmax=70.0, engranaje=0.0):
    """Motor eléctrico que suena a motor (sintetizado como el V16 de sonido.py, por órdenes del giro del eje, no como un tono).
    giro (0–1: las vueltas del eje / las máximas, fmax vueltas/s) y carga (0–1: cuánto empuja), un valor por muestra.
      · los órdenes de ORDENES, cada uno con su variación lenta; con carga, más armónicos altos y más saturación (acelerando a fondo suena
        más áspero y más fuerte);
      · el inversor: dos bandas que se separan de su portadora al subir el giro (el «iiu» de los eléctricos al arrancar), muy flojo;
      · el aire que mueve el rotor, los rodamientos y la carcasa que tiembla con el par;
      · engranaje (0–1): la reductora de un coche (orden no entero, con bandas a ± 1): el silbido de los eléctricos de carreras.
    Sin normalizar: suena más fuerte con más giro y más carga (a tope, pico ≈ 1)."""
    r = np.random.default_rng(seed); n = len(giro); t = np.arange(n) / SR
    fs = fmax * giro                                                   # vueltas por segundo
    ph = 2 * np.pi * np.cumsum(fs) / SR
    amp = r.uniform(0.006, 0.03, 65) * np.where(np.arange(65) < 40, 1.0, 0.5)
    for m, a in ORDENES.items(): amp[m] = a
    fase = r.uniform(0, 2 * np.pi, 65); tilt = 0.5 * (carga - 0.4)
    y = np.zeros(n)
    for m in range(1, 65):
        f = m * fs
        g = amp[m] * np.clip((10000 - f) / 3000, 0, 1) * (np.maximum(f, 40) / 900.0) ** tilt
        y += g * (1 + 0.3 * lento(r, n)) * np.sin(m * ph + fase[m])
    y *= 1 + 0.22 * np.sin(ph + fase[0]) + 0.08 * np.sin(2 * ph + fase[1])     # el rotor no está perfectamente centrado: late una vez por vuelta
    if engranaje:
        for o, a in ((23.4, 0.5), (22.4, 0.15), (24.4, 0.15), (46.8, 0.18)):
            g = engranaje * a * (0.4 + 0.6 * carga) * np.clip((10000 - o * fs) / 3000, 0, 1)
            y += g * (1 + 0.25 * lento(r, n)) * np.sin(o * ph + r.uniform(0, 2 * np.pi))
    y /= np.abs(y).max() + 1e-9
    pc = 2 * np.pi * 5200.0 * t
    inv = (np.sin(pc + 16 * ph) + np.sin(pc - 16 * ph)) * 0.018 * np.clip(giro * 8, 0, 1) * (1 - sm(giro, 0.35, 0.8))
    ru = r.standard_normal(n)
    aire = (so.bp(ru, 250, 900) * (1 - giro) + so.bp(ru, 700, 2600) * giro + so.bp(ru, 2200, 6500) * giro ** 2 * 0.5) * giro ** 1.5
    aire = aire / (np.abs(aire).max() + 1e-9) * 0.22 * (1 + 0.3 * np.sin(2 * ph))
    rodamientos = so.hp(r.standard_normal(n), 4500) * 0.015 * giro
    carcasa = so.lp(r.standard_normal(n), 110, 4); carcasa *= 0.25 * carga * np.sqrt(giro) / (np.abs(carcasa).max() + 1e-9)
    x = y + inv + aire + rodamientos + carcasa
    drive = 1.2 + 1.6 * carga
    x = np.tanh(x * drive) / np.tanh(drive)
    x = so.pico_eq(x, 1100, 3, 1.0); x = so.pico_eq(x, 2900, -4, 1.3); x = so.hp(so.lp(x, 8500), 30)
    return x * (0.12 + 0.88 * giro ** 0.8) * (0.55 + 0.45 * carga)


def sala(x, rt=0.5, wet=0.3, seed=3):
    """El estudio: primeras reflexiones (el suelo, que brilla, y las paredes) y una cola corta; el motor suena en un sitio, no dentro de la
    cabeza. Devuelve x con la cola (más largo)."""
    r = np.random.default_rng(seed); n = int(rt * SR); t = np.arange(n) / SR
    cola = so.lp(r.standard_normal(n), 4500) * np.exp(-6.9 * t / rt) * (t > 0.015)
    ir = cola / np.sqrt(np.sum(cola ** 2)) * np.sqrt(0.5)
    for d, g in ((0.006, 0.5), (0.013, 0.35), (0.019, 0.3), (0.027, 0.22)): ir[int(d * SR)] += g
    out = np.concatenate([x, np.zeros(n)]); w = fftconvolve(x, ir); out[:len(w)] += w * wet
    return out


def bobina(f=180.0, seed=0):
    """Una bobina que se enciende: «zup» eléctrico corto (zumbido que se corta) con un chasquido suave al principio."""
    r = np.random.default_rng(seed); n = int(0.11 * SR); t = np.arange(n) / SR
    y = np.tanh(3 * np.sin(2 * np.pi * f * t)) * 0.35 + np.sin(2 * np.pi * 2 * f * t) * 0.25
    y = so.lp(y, 2800) * np.exp(-t / 0.035) * np.minimum(1, t / 0.002)
    chasquido = so.hp(r.standard_normal(n), 3000) * np.exp(-t / 0.004) * 0.35
    return y + chasquido


def puerta_gira(dur, r0=0.9, r1=7.5, seed=23):
    """La puerta que se abre de golpe y no para de girar: un «vuuum» de aire por vuelta, cada vez más seguido y más agudo."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    rate = r0 + (r1 - r0) * u ** 1.5                                  # vueltas por segundo
    env = (0.5 + 0.5 * np.cos(2 * np.pi * np.cumsum(rate) / SR)) ** 4   # un soplo por vuelta
    ruido = r.standard_normal(n)
    y = (so.bp(ruido, 180, 800) * (1 - u) + so.bp(ruido, 500, 2400) * u) * env * (0.5 + 0.5 * u)
    return so.norma(y)


def motor_frase1(T_):
    """1 · «…con más de mil caballos»: el disco se embala con el contador (main.js, F1.w: de 0,3 a 2,7 vueltas/s entre «con» − 0,05 y
    «mil» + 0,35), sigue a tope y, al despegar hacia la báscula (dir2.js: ARRANCA 4,55), frena hasta pararse al posarse (POSA 5,45: el clunk).
    Todos los motores devuelven (instante del VÍDEO en que empiezan, muestras); t es el tiempo de ESCENA de cada muestra (rejilla())."""
    o0, t = rejilla(2.70, 5.55)
    con, mil, mot = T_["con"] + 0.03, T_["mil"] + 0.03, T_["motor"] + 0.03          # las marcas de historia.js (el comienzo de la palabra)
    w = lambda s: 0.25 + 0.05 * sm(s, 0.5, mot + 0.7) + 2.4 * sm(s, con - 0.05, mil + 0.35)
    x = np.clip((t - 4.55) / 0.90, 0, 1)
    giro = np.where(t < 4.55, w(t), w(4.55) * (1 - 3 * x * x + 2 * x ** 3)) / 2.7      # dir2.js, angVuelo: frena hasta 0 en POSA
    carga = pchip([(2.70, 0.9), (3.70, 0.9), (3.95, 0.35), (4.50, 0.35), (4.62, 0.7), (5.30, 0.55), (5.50, 0.2)], t)
    return o0, motor_e(giro, carga, seed=41) * sm(t, 2.74, 2.92) * (1 - sm(t, 5.38, 5.50))


def motor_heroe(T_):
    """2 · Plano héroe: el estátor y el plato de arriba se cierran sobre el rotor («clac», dir6.js: T.clac = «plato» + 0,95 ≈ 31,20) y el
    motor arranca de verdad (el remolino de polvo de hierro crece); la cámara gira alrededor y se aleja: se va antes de la frase 7 (33,03)."""
    c = T_["plato"] + 0.95
    t1 = c + 2.0; o0, t = rejilla(c - 0.02, t1)
    giro = pchip([(c, 0.25), (c + 0.08, 0.30), (c + 0.62, 0.93), (c + 1.0, 1.0), (t1, 1.0)], t)
    carga = pchip([(c, 1.0), (c + 0.55, 0.95), (c + 0.9, 0.4), (t1, 0.35)], t)
    return o0, motor_e(giro, carga, seed=43) * sm(t, c - 0.01, c + 0.05) * (1 - sm(t, c + 1.15, c + 1.95))


def motor_coche(T_, Z):
    """3 · El coche arranca hacia la cámara (coche.js: 26 m/s² durante 1 s desde «tres» + 1,25) y le pasa al lado; la cámara se engancha
    detrás del motor de atrás (arranque + 0,66 → + 1,08) y se mete en él; el motor se suelta (dentro + 0,06) y se va parando (dentro + 0,2 →
    + 1,2). Distancia y Doppler de verdad: la cámara quieta en (2,05; 1,30; −9) de la escena y el coche (su centro) en (0; 0,5; −s)."""
    arr, den, c = Z["arranca"], Z["dentro"], 343.0
    t0, t1 = arr - 0.08, den + 1.0
    q0, tau = rejilla(t0 - 0.05, t1)                                  # lo que suena en el coche (tau: su tiempo de escena)
    d = np.clip(tau - arr, 0, None); v = 26 * np.minimum(d, 1.0)
    giro = (0.10 + 0.90 * np.minimum(d, 1.0) ** 0.85) * (1 - 0.85 * sm(tau, den + 0.2, den + 1.2))
    carga = pchip([(arr - 0.1, 1.0), (arr + 0.95, 1.0), (arr + 1.15, 0.5), (den + 0.15, 0.5), (den + 0.35, 0.15), (t1, 0.1)], tau)
    xs = motor_e(giro, carga, seed=47, engranaje=0.8)
    xs += so.norma(so.rodadura(v) + 1e-9, 0.35) * sm(tau, arr, arr + 0.3) * (1 - sm(tau, den - 0.1, den + 0.3))   # ruedas y aire
    xs *= sm(tau, arr - 0.07, arr + 0.02)
    o0, t = rejilla(t0, t1); m = len(t)                               # lo que oye la cámara
    dd = np.clip(t - arr, 0, None); s = 13 * np.minimum(dd, 1.0) ** 2 + 26 * np.maximum(dd - 1.0, 0)
    centro = np.stack([np.zeros(m), np.full(m, 0.5), -s], 1)
    motor = np.stack([np.full(m, 0.058), np.full(m, 0.40), 1.34 - s], 1)              # el de atrás a la derecha (DC.huecos[2] en la escena)
    KD = [(arr + 0.89, 1.99, 0.90, 0.00), (arr + 1.03, 1.15, 0.95, 0.72), (den, 0.66, 0.58, 0.90), (den + 0.30, 0.50, 0.34, 0.72),
          (den + 0.70, 0.46, 0.25, 0.62)]                                               # coche.js, cámara D (detrás del motor de atrás)
    off = np.stack([np.interp(t, [k[0] for k in KD], [k[i] for k in KD]) for i in (1, 2, 3)], 1)
    bD = sm(t, arr + 0.66, arr + 1.08)[:, None]
    cam = np.array([2.05, 1.30, -9.0]) * (1 - bD) + (motor + off) * bD
    r = np.linalg.norm(cam - (centro * (1 - bD) + motor * bD), axis=1)
    oye, suena = o0 + np.arange(m) / SR, q0 + np.arange(len(tau)) / SR             # (en tiempo del vídeo)
    y = np.interp(oye - r / c, suena, xs) * np.minimum(1.0, 2.2 / r)                 # retardo (Doppler) y distancia (1 a 2,2 m: al pasar)
    return o0, y * (1 - sm(t, den + 0.5, den + 1.0))


def motores(T_, Z, n, habla, g_hueco=0.088, g_voz=0.025):
    """El motor, solo en sus tres momentos, en la sala; más bajo mientras habla Javi (habla: 0–1, un valor por muestra). Niveles medidos
    en la mezcla final (sonoridad momentánea; la voz ≈ −13 LUFS al hablar): ≈ −24 en los huecos (el coche al pasar, −22) y ≈ −32 bajo la
    voz; la cama de antes iba a −18 y −27."""
    out = np.zeros(n + SR)
    for (o0, y), g in ((motor_frase1(T_), 1.0), (motor_heroe(T_), 0.72), (motor_coche(T_, Z), 1.16)):
        y = sala(y) * g; s = int(round(o0 * SR)); e = min(len(out), s + len(y)); out[s:e] += y[:e - s]
    return out[:n] * (g_hueco - (g_hueco - g_voz) * habla)


def sfx_track(path):
    """La pista de efectos, en el tiempo del VÍDEO (sin parones): cada efecto se pone en el instante de escena de su suceso, pasado a
    a_salida(); los efectos de la biblioteca duran lo que duran (no se aceleran)."""
    from engine import sfx
    out = np.zeros(int((END_S + 1) * SR))
    T_ = times(); Z = tramos(T_)

    def mezcla(x, t0, g=1.0, salida=False):
        sfx.mix(out, x, max(0.0, t0 if salida else float(a_salida(t0))), g)

    def put(name, t0, dur, g=1.0, fade_=0.08, start=0.0, rate=1.0):
        # sin los parones, un efecto largo se metería más en la frase siguiente: acaba, respecto a ella, donde acababa antes
        sig = min((l["start"] for l in LINES if l["start"] > t0 + 0.05), default=None)
        if sig is not None:
            dur = min(dur, max(0.15, float(a_salida(sig)) + max(0.0, t0 + dur - sig) - float(a_salida(t0))))
        x = sample(name)[int(start * SR):]
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        mezcla(x, t0, g)

    # el motor: solo en tres momentos (motores()), más bajo mientras habla Javi. Antes y después, nada: el bucle no tiene costura
    nE = int(round(END_S * SR)); t = np.arange(nE) / SR
    habla = np.zeros(nE)
    for l in LINES_S: habla = np.maximum(habla, sm(t, l["start"] - 0.15, l["start"] + 0.05) * (1 - sm(t, l["end"] + 0.05, l["end"] + 0.35)))
    mezcla(motores(T_, Z, nE, habla), 0.0, salida=True)

    # 1 · «trece kilos»: «12,7 KG» se escribe con luz en el suelo; «mil caballos»: el contador sube y el disco se embala
    put("robot_neuronas/monta", T_["motor"] + 0.12, 0.6, 0.20, 0.2)          # «motor»: el motor abierto se cierra de golpe (main.js: M.motor + 0,10)
    put("robot_neuronas/dibujo", T_["trece"] + 0.02, 1.1, 0.14, 0.3)
    put("gta6/contador", T_["mil"] + 0.02, 1.2, 0.13, 0.3)
    # 2 · el disco sube a la báscula y se posa en su plato (dir2.js: ARRANCA 4,55 · POSA 5,45)
    put("cerradura/whoosh", 4.50, 0.5, 0.07, 0.2)
    put("cerradura/clunk", 5.44, 0.4, 0.10, 0.2)
    #     el V16 cae en la báscula (golpe grave y resonancia de metal); el disco sale despedido y vuelve; «252 KG»; llueven 20 discos
    put("cerradura/whoosh", Z["golpe_v16"] - 0.32, 0.4, 0.08, 0.15)
    put("robo_banco/hormigon", Z["golpe_v16"], 0.8, 0.50, 0.3)
    put("cerradura/metal", Z["golpe_v16"] + 0.01, 1.2, 0.16, 0.5)
    put("tapas/vuela", Z["golpe_v16"] + 0.05, 0.6, 0.10, 0.2)
    put("cerradura/clunk", Z["golpe_v16"] + 0.70, 0.5, 0.16, 0.2)
    put("lanzamiento/cifra", T_["bugatti"] + 0.02, 0.4, 0.12, 0.15)
    a, d, k = Z["discos"]; rng = np.random.default_rng(20)
    for i in range(k):
        ti = a + d * (i / (k - 1)) ** 0.85
        put("economia/moneda_sola", ti, 0.13, 0.20 + 0.04 * (i == k - 1), 0.06, rate=0.72 + 0.12 * rng.random())
    put("cerradura/alineado", a + d + 0.04, 0.7, 0.14, 0.3)                   # el brazo queda recto
    # 3 · se levanta la puerta de acero, se abre y la cámara la cruza (corte en la oscuridad)
    put("economia/whoosh_largo", T_["truco"] - 0.05, 0.9, 0.10, 0.3)
    put("robo_banco/puerta", T_["abrir"] - 0.05, 2.0, 0.30, 0.5)
    put("cerradura/zambullida", T_["puerta3"] + 0.55, 0.8, 0.16, 0.3)
    # 4 · dentro: el motor despiezado; la luz corre bobina a bobina; «y los imanes»: la cámara se va atrás y arriba (el motor entero) y los
    #     imanes persiguen a la luz
    put("robot_neuronas/despiece", T_["dentro"] - 0.02, 1.0, 0.20, 0.3)
    put("economia/linea", T_["bobinas"] + 0.02, 0.6, 0.08, 0.2)
    a, d, k = Z["bobinas"]
    for i in range(k):
        mezcla(bobina(170 + 9 * i, seed=i), a + d * i / k, 0.11)
    put("quimica/encendido", Z["bobinas"][0] - 0.05, 1.2, 0.10, 0.4)
    put("cerradura/whoosh_largo", T_["imanes4"] - 0.30, 0.9, 0.05, 0.3)     # la cámara se aleja (main.js: 17,62 → 18,5)
    put("economia/linea", T_["imanes4"] + 0.02, 0.6, 0.08, 0.2)
    put("robo_banco/linea", T_["persiguen"] - 0.05, 1.0, 0.14, 0.4)
    # 5 · se cierra (clac) y llega el motor normal; rayos X; cota «r»; la cota se hace puerta; la flecha empuja junto a las bisagras:
    #     cruje y apenas se mueve; el medidor al rojo
    put("robot_neuronas/monta", 20.99, 0.6, 0.20, 0.2)                         # clac del disco al cerrarse (dir5.js: TCLAC = 21,00)
    put("cerradura/whoosh", T_["normal"] - 0.05, 0.5, 0.07, 0.2)
    put("medicina/negatoscopio", T_["tiene"] + 0.02, 0.8, 0.16, 0.3)
    put("robo_banco/regla", T_["eje"] + 0.02, 0.6, 0.14, 0.2)
    put("medicina/whoosh_largo", T_["puerta5"] - 0.1, 0.9, 0.07, 0.3)
    put("avion/flecha", T_["bisagras"] - 0.20, 0.5, 0.12, 0.15)
    put("lanzamiento/tension", T_["bisagras"] + 0.02, 1.3, 0.20, 0.4)
    put("tapas/medidor", T_["bisagras"] + 0.15, 1.0, 0.14, 0.3)
    # 6 · la flecha va al pomo: la puerta se abre de golpe y no para de girar hasta hacerse un plato; cota «R»; el disco se embala
    put("avion/flecha", T_["empuja"] + 0.02, 0.5, 0.12, 0.15)
    put("cerradura/puerta_vuela", T_["pomo"] + 0.02, 1.2, 0.30, 0.4)
    a6 = T_["pomo"] + 0.45; d6 = T_["plato"] + 0.3 - a6; pg = puerta_gira(d6); tg = np.arange(len(pg)) / SR
    mezcla(pg * (1 - sm(tg, d6 - 0.5, d6)), a6, 0.18)
    put("robo_banco/regla", T_["borde"] + 0.02, 0.6, 0.14, 0.2)
    put("cerradura/alineado", T_["plato"] + 0.02, 0.7, 0.14, 0.3)
    put("robot_neuronas/monta", T_["plato"] + 0.94, 0.6, 0.22, 0.2)          # el motor se cierra de golpe sobre el plato (dir6.js: T.clac ≈ 31,20)
    # 7 · el coche se dibuja con luz y se vuelve de cristal; salen los tres discos y encajan; «1.169 CV»; el coche arranca hacia la cámara
    put("robot_neuronas/dibujo", T_["coche"] + 0.02, 1.1, 0.14, 0.3)
    put("ade/holograma", T_["coche"] + 0.55, 0.9, 0.12, 0.3)
    a, d, k = Z["tres"]
    for i in range(k):
        put("tapas/vuela", a + d * i, 0.5, 0.10, 0.15, rate=1.0 + 0.08 * i)
        put("cerradura/clunk", a + d * i + 0.5, 0.5, 0.18, 0.2)
    put("gta6/contador", a + d * (k - 1) + 0.55, 1.2, 0.12, 0.3)
    put("cerradura/whoosh_largo", Z["arranca"] + 0.35, 1.1, 0.18, 0.4)
    # 8 · la cámara se mete en el motor de atrás y acaba a ras del disco (el fotograma 0)
    put("cerradura/zambullida", Z["dentro"] - 0.05, 0.8, 0.14, 0.3)
    put("robot_neuronas/despiece", Z["dentro"] + 0.48, 0.9, 0.12, 0.3)       # el motor suelto se abre (coche.js: T.suelta + 0,40) → fotograma 0
    sfx.write(path, out[:nE], drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "motor_disco.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]})")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    voz = voz_seguida()                                               # la voz ya en el tiempo del vídeo montado (sin parones)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", voz, "-i", sfxp, "-filter_complex", AFILTRO,
           "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", os.environ.get("PRESET", "medium"), "-crf", "20", "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart", dst]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(int(os.environ.get("PROCS", 4)), initializer=init) as pool:
        for buf in pool.imap(compose, range(N_S), chunksize=8):
            ff.stdin.write(buf)
    ff.stdin.close()
    ff.wait()
    print("vídeo →", dst)


AFILTRO = ("[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];"
           "[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.9dB,alimiter=limit=0.89:level=false[a]")


def solo_audio(dst=os.path.join(ROOT, "out", "audio_prueba.wav")):
    """Voz + efectos sin imagen, con la misma cadena que el vídeo (para escuchar y medir antes de tener fotogramas)."""
    sfxp = os.path.join(ROOT, "out", "sfx.wav"); sfx_track(sfxp)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-t", f"{END_S:.3f}", "-i", "anullsrc=r=48000:cl=stereo", "-i", voz_seguida(), "-i", sfxp,
                    "-filter_complex", AFILTRO.replace("duration=first", "duration=longest") + ";[a]atrim=0:" + f"{END_S:.3f}" + "[b]",
                    "-map", "[b]", dst], check=True)
    print("audio →", dst)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        init()
        os.makedirs(os.path.join(ROOT, "out", "ctest"), exist_ok=True)
        for t in [float(x) for x in sys.argv[2:]]:
            fr = np.frombuffer(compose(int(round(t * FPS))), np.uint8).reshape(H, W, 3)
            cv2.imwrite(os.path.join(ROOT, "out", "ctest", f"c{t:05.2f}.jpg"), fr)
    elif len(sys.argv) > 1 and sys.argv[1] == "--sfx":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfx_track(os.path.join(ROOT, "out", "sfx.wav")); print({k: round(v, 2) for k, v in times().items()})
    elif len(sys.argv) > 1 and sys.argv[1] == "--audio":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        solo_audio()
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
