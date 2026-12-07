"""Compone «El ascensor de Otis»: fotogramas 3D (out/frames a 60 fps; la vista previa, out/prev a 30) + subtítulos palabra a palabra en
Impact + la voz de Javi (ElevenLabs, ajustada con ajustar_voz.py) + efectos, uno por suceso y cortados cuando el suceso termina. Sin música.
Los instantes salen de la voz (tiempos.json): son las mismas marcas que web/historia.js.

Efectos: de la biblioteca del canal (projects/*/assets/sfx) y, lo que no está en ella (la multitud de 1854 que murmura y aplaude, la cuerda
que cruje y se parte), SINTETIZADO aquí como en «Intento 200»: la clave de ElevenLabs del entorno sigue sin llegar a «xi-api-key» (7-12: 401
«Neither authorization header nor xi-api-key»), así que no se pueden generar efectos nuevos. Los de la biblioteca con «multitud» son figuritas
que corretean (ade/multitud), no gente.

    python3 compose_ascensor.py [--test t1 t2 …] [--sfx]      (FRAMES_DIR=out/prev FPS_IN=30 para la vista previa)
"""
import json
import os
import re
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np
from scipy import signal

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.fin_draw import prog, hex_bgr  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402

FPS, W, H = int(os.environ.get("FPS_IN", 60)), 1080, 1920
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
_HJS = open(os.path.join(ROOT, "web", "historia.js"), encoding="utf-8").read()
END = float(re.search(r"export const FIN = ([\d.]+);", _HJS).group(1))          # = FIN de web/historia.js (lo escribe marcas.py)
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


def plano(nombre):
    """(a, b) del plano en segundos del vídeo, de web/historia.js."""
    m = re.search(r"\{ a: ([\d.]+), b: (FIN|[\d.]+), pieza: '\w+', nombre: '" + nombre + "'", _HJS)
    return float(m.group(1)), (END if m.group(2) == "FIN" else float(m.group(2)))


# ---------------------------------------------------------------- subtítulos (Impact; la palabra clave en amarillo)
GO, WH = "#FFD54A", "#F2F4F6"
_K = {1: {"hombre": GO, "corten": GO, "cuerda": GO},
      2: {"mata": GO, "todos": GO},
      3: {"antes": GO, "camas": GO, "Elisha": GO, "Otis": GO, "cuerda": GO},
      4: {"rompía": GO, "caía": GO},
      5: {"freno": GO, "muelle": GO, "garras": GO},
      6: {"rompe": GO, "golpe": GO, "dientes": GO},
      7: {"1854": GO, "cortan": GO, "para": GO},
      9: {"Hoy": GO, "cables": GO, "solo": GO},
      10: {"todos": GO, "Otis": GO, "cuñas": GO, "paracaídas": GO},
      11: {"Mándaselo": GO, "miedo": GO}}
KEY = {li: {norm(w): c for w, c in d.items()} for li, d in _K.items()}
SUBS = None
SUB_Y0 = int(os.environ.get("SUB_Y0", 1430))     # en el tercio de abajo: los rótulos de la escena van arriba y la pieza en el centro


def compose(fi):
    t = fi / FPS
    img = cv2.imread(os.path.join(FRAMES, f"f{fi:05d}.jpg"))
    if img is None and os.environ.get("TEST_FONDO"): img = np.full((H, W, 3), 40, np.uint8)     # (solo --test sin fotogramas)
    if img.shape[1] != W: img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    img = img.astype(np.float32) / 255
    SUBS.draw(img, t, 1 - prog(t, END - 0.45, 0.3))              # el último subtítulo se va antes del último fotograma (bucle)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS
    SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=96, style="accent", accent=hex_bgr(WH), stroke=8, face="impact")
    # la frase de Otis («Todo a salvo, caballeros. Todo a salvo») ya sale escrita en el aire, palabra a palabra, con letra de la época
    # (web/palacio.js, plano «salvo»): sin subtítulo abajo, para no leerla dos veces a la vez (como la cita de Tesla del Niágara)
    a, b = at("Todo", 8), LINES[7]["words"][-1]["end"]
    SUBS.chunks = [c for c in SUBS.chunks if not (a <= c["words"][0]["start"] <= b)]
    # «1854.» también: el plano «desenlace» lo escribe arriba («NUEVA YORK · 1854») mientras se oye
    SUBS.chunks = [c for c in SUBS.chunks if norm(c["words"][0]["w"]) != norm("1854")]


# ---------------------------------------------------------------- efectos sintetizados (lo que no está en la biblioteca)
SR = 48000
RNG = np.random.default_rng(1854)


def T(n): return np.arange(n) / SR
def env(n, a=0.002, d=0.1): t = T(n); return np.minimum(1, t / max(a, 1e-5)) * np.exp(-t / d)
def bp(x, f1, f2, o=2): sos = signal.butter(o, [f1, f2], "bandpass", fs=SR, output="sos"); return signal.sosfilt(sos, x)
def lp(x, f, o=2): sos = signal.butter(o, f, "lowpass", fs=SR, output="sos"); return signal.sosfilt(sos, x)
def hp(x, f, o=2): sos = signal.butter(o, f, "highpass", fs=SR, output="sos"); return signal.sosfilt(sos, x)
def dsin(f, tau, n, ph=0.0): t = T(n); return np.sin(2 * np.pi * f * t + ph) * np.exp(-t / tau)
def lento(x, k=2): return signal.resample_poly(x, k, 1)            # cámara lenta: más largo y más grave


def fade(x, fi=0.004, fo=0.05):
    x = x.copy(); a = min(len(x), int(fi * SR)); b = min(len(x), int(fo * SR))
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[len(x) - b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


def sala(x, rt=1.8, seco=0.55, seed=7):
    """Reverberación de una sala grande de hierro y cristal: ruido que decae (rt = tiempo en caer 60 dB), un poco más oscuro al final."""
    r = np.random.default_rng(seed); n = int(rt * SR); t = T(n)
    ir = r.standard_normal(n) * np.exp(-6.9 * t / rt); ir = lp(ir, 5200); ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    w = signal.fftconvolve(x, ir); w = np.pad(w, (0, max(0, len(x) + n - len(w))))[: len(x) + n]; w /= np.abs(w).max() + 1e-9
    return np.concatenate([x / (np.abs(x).max() + 1e-9), np.zeros(n)]) * seco + w * (1 - seco)


def norma(x, pico=0.5): return x / (np.abs(x).max() + 1e-9) * pico


def rumor(dur, voces=34, seed=3, fi=0.4, fo=0.5):
    """Multitud de 1854 murmurando en el palacio: cada voz, sílabas (tren de pulsos a su tono, filtrado por dos formantes que cambian en cada
    sílaba) con pausas; todas juntas, lejos (sin agudos) y con la sala. fi/fo: entrada y salida (0 = sin fundido, para cortar trozos)."""
    r = np.random.default_rng(seed); n = int(dur * SR); y = np.zeros(n)
    for v in range(voces):
        f0 = r.uniform(95, 150) if r.random() < 0.6 else r.uniform(170, 245)
        g = r.uniform(0.35, 1.0); k = r.uniform(-0.3, 0.6)
        while k < dur:
            sd = r.uniform(0.09, 0.24); m = int(sd * SR); s = int(k * SR)
            if s >= n: break
            tt = T(m); ph = np.cumsum(f0 * (1 + 0.04 * np.sin(2 * np.pi * r.uniform(3, 6) * tt)) / SR)
            src = (np.mod(ph, 1.0) < 0.12).astype(float) + r.standard_normal(m) * 0.08         # pulsos glotales + un poco de aire
            f1, f2 = r.uniform(300, 800), r.uniform(900, 2300)
            syl = bp(src, f1 * 0.8, f1 * 1.25) + 0.6 * bp(src, f2 * 0.85, f2 * 1.18)
            syl *= np.sin(np.pi * np.arange(m) / m) ** 1.5 * g * r.uniform(0.5, 1.0)
            if s < 0: syl = syl[-s:]; s = 0
            e = min(n, s + len(syl)); y[s:e] += syl[: e - s]
            k += sd + (r.uniform(0.02, 0.12) if r.random() < 0.8 else r.uniform(0.35, 0.9))    # entre sílabas / entre frases
    y = lp(hp(y, 160), 2600)
    return fade(norma(sala(y, 1.9, 0.5)[:n]), fi, fo)


def aplausos(dur, gente=140, seed=11):
    """Aplausos de una multitud en la sala: cada persona da palmadas (ráfaga de ruido de 4–8 ms con su propio color) a su ritmo."""
    r = np.random.default_rng(seed); n = int(dur * SR); y = np.zeros(n)
    m = int(0.05 * SR)
    for p in range(gente):
        f = r.uniform(700, 2600); per = r.uniform(0.17, 0.27); k = r.uniform(0.0, 0.55) + r.uniform(0, per)
        clap = bp(r.standard_normal(m), f * 0.6, min(f * 2.4, 9000)) * env(m, 0.0004, r.uniform(0.007, 0.016))
        g = r.uniform(0.3, 1.0)
        while k < dur:
            s = int(k * SR)
            if s >= n - m: break
            y[s:s + m] += clap * g * r.uniform(0.7, 1.1)
            k += per * r.uniform(0.9, 1.1)
    y = sala(hp(y, 300), 1.6, 0.6)[:n]
    a = np.minimum(1, T(n) / 0.5) * np.clip((dur - T(n)) / 0.9, 0, 1)
    return norma(y * a)


def cruje(dur, k0=25, k1=55, seed=5, forma=True):
    """Cuerda gruesa de cáñamo que cruje bajo el peso (fricción a tirones: pulsos que pasan por las resonancias de la cuerda y la polea).
    forma=False: sin crecer ni apagarse (una tira continua para cortar trozos)."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = T(n)
    rate = k0 + (k1 - k0) * (0.5 + 0.5 * np.sin(2 * np.pi * t / dur * 1.3 + r.uniform(0, 6)))
    ph = np.cumsum(rate / SR); imp = np.zeros(n); idx = np.flatnonzero(np.diff(np.floor(ph)) > 0)
    imp[idx] = r.uniform(0.4, 1.0, len(idx))
    ir_n = int(0.06 * SR); ir = sum(dsin(f * r.uniform(0.95, 1.05), d, ir_n) * a for f, d, a in [(230, 0.03, 1.0), (610, 0.018, 0.6), (1450, 0.008, 0.35)])
    y = signal.fftconvolve(imp, ir)[:n] + bp(r.standard_normal(n), 1500, 4500) * 0.03
    tirones = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * t * 0.9 + 1))
    if not forma: return norma(y * tirones)
    return fade(norma(y * np.clip(np.sin(np.pi * t / dur), 0, 1) ** 0.8 * tirones), 0.05, 0.2)


def deshilacha(dur=0.5, pops=7, seed=8):
    """Las fibras de la cuerda que saltan una a una antes de romperse: chasquidos secos y finos."""
    r = np.random.default_rng(seed); n = int(dur * SR); y = np.zeros(n); m = int(0.02 * SR)
    for k in np.sort(r.uniform(0, dur * 0.95, pops)) ** 1.0:
        s = int(k * SR); c = hp(r.standard_normal(m), 1800) * env(m, 0.0002, r.uniform(0.002, 0.005)) * r.uniform(0.4, 1.0)
        y[s:s + m] += c[: n - s]
    return norma(y)


def chasquido(seed=9):
    """La cuerda que se parte: un crac seco y grave + el latigazo de los dos trozos."""
    r = np.random.default_rng(seed); n = int(0.6 * SR)
    y = r.standard_normal(n) * env(n, 0.0002, 0.012) * 1.0 + (dsin(120, 0.05, n) * 0.6 + dsin(310, 0.03, n) * 0.4) * env(n, 0.0005, 1)
    w = int(0.22 * SR); s = int(0.02 * SR)
    sw = bp(r.standard_normal(w), 600, 5000) * np.sin(np.linspace(0, np.pi, w)) ** 2 * 0.45
    y[s:s + w] += sw
    return fade(norma(y), 0.0003, 0.12)


def lentitud(dur):
    """Cámara lenta: un rumor grave que respira (el aire «espeso» del gancho)."""
    n = int(dur * SR); t = T(n); f = 70 * np.exp(-t / (dur * 0.6)) + 38
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + lp(RNG.standard_normal(n), 300) * 0.9
    return fade(norma(y * (0.6 + 0.4 * np.sin(np.pi * t / dur))), 0.3, 0.4)


def cama_palacio(dur, seed=3):
    """El palacio a cámara lenta (el gancho y el plano final del bucle): la multitud que murmura, la cuerda que cruje y el aire espeso, todo a
    media velocidad, en UNA tira continua sin fundidos. El gancho usa su final y el plano final el trozo justo anterior: así el último
    fotograma → el primero suena sin costura (y el primer fotograma ya está sonando, sin entrar de cero)."""
    n = int(dur * SR); r = np.random.default_rng(seed + 100); t = T(n)
    g = lento(rumor(dur / 2 + 0.6, seed=seed, fi=0, fo=0), 2)[:n]
    c = lento(cruje(dur / 2 + 0.3, 18, 40, seed=seed + 2, forma=False), 2)[:n]
    aire = lp(r.standard_normal(n), 300); aire = norma(aire * (0.75 + 0.25 * np.sin(2 * np.pi * t / 2.6)))   # respira, no se apaga
    hum = np.sin(2 * np.pi * 41 * t) * 0.3
    return 0.16 * g + 0.10 * c + 0.10 * norma(aire + hum)


# ---------------------------------------------------------------- efectos de la biblioteca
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
    """Las marcas de web/historia.js (segundos absolutos de cada palabra; marcas.py las escribe allí desde tiempos.json)."""
    k = lambda w, li, n=1: at(w, li, n)
    return dict(hombre=k("hombre", 1), corten=k("corten", 1), cuerda1=k("cuerda", 1),
                sale=k("sale", 2), mata=k("mata", 2), todos2=k("todos", 2),
                dos=k("Dos", 3), anos=k("años", 3), antes=k("antes", 3), fabrica=k("fábrica", 3), camas=k("camas", 3), elisha=k("Elisha", 3),
                subir=k("subir", 3), maquinas=k("máquinas", 3), cuerda3=k("cuerda", 3),
                cuerda4=k("cuerda", 4), rompia=k("rompía", 4), todo4=k("todo", 4), caia=k("caía", 4),
                invento=k("inventó", 5), freno=k("freno", 5), cuerda5=k("cuerda", 5), tira=k("tira", 5), muelle5=k("muelle", 5), curva=k("curva", 5),
                esconde=k("esconde", 5), garras5=k("garras", 5),
                cuerda6=k("cuerda", 6), rompe=k("rompe", 6), estira=k("estira", 6), golpe=k("golpe", 6), garras6=k("garras", 6), clavan=k("clavan", 6),
                dientes=k("dientes", 6), guias6=k("guías", 6),
                anio=k("1854", 7), ahora=k("Ahora", 7), cortan=k("cortan", 7), cuerda7=k("cuerda", 7), plataforma=k("plataforma", 7), cae=k("cae", 7),
                centimetros=k("centímetros", 7), para=k("para", 7),
                todo8=k("Todo", 8), caballeros=k("caballeros", 8), todo8b=k("Todo", 8, 2),
                hoy=k("Hoy", 9), ascensor9=k("ascensor", 9), cables=k("cables", 9), cada=k("cada", 9), solo=k("solo", 9),
                rompieran=k("rompieran", 10), todos10=k("todos", 10), idea=k("idea", 10), otis10=k("Otis", 10), cunas=k("cuñas", 10),
                muerden=k("muerden", 10), guias10=k("guías", 10), paracaidas=k("paracaídas", 10),
                mandaselo=k("Mándaselo", 11), miedo=k("miedo", 11))


def sfx_track(path):
    from engine import sfx
    out = np.zeros(int((END + 1) * SR))
    T_ = times()

    def mezcla(x, t0, g=1.0):
        sfx.mix(out, x, max(0.0, t0), g)

    def put(name, t0, dur, g=1.0, fade_=0.08, start=0.0, rate=1.0):
        x = sample(name)[int(start * SR):]
        if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)   # (>1: más agudo y más corto; <1: más grave)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        mezcla(x, t0, g)

    # 1–2 EL GANCHO (palacio, a cámara lenta): la multitud murmura (grave, lenta), la cuerda cruje, el aire espeso; en «todos» se congela
    tc = T_["todos2"] + 0.03                                                    # el filo toca la cuerda
    fa = plano("final")[0]; L = END - (fa + 0.05)                               # el plano final suena con el trozo justo anterior (bucle)
    pre = L + 0.8; cama = cama_palacio(pre + tc + 0.1); p = int(pre * SR)
    mezcla(fade(cama[p: p + int(tc * SR)], 0.0, 0.06), 0.0)                     # arranca ya sonando: el primer fotograma está en marcha
    mezcla(fade(cama[p - int(L * SR): p], 0.3, 0.0), fa + 0.05)                 # …y el último fotograma acaba justo donde empieza el primero
    mezcla(lentitud(tc) * 0.5, 0.0, 0.10)                                       # el aire se espesa hasta el congelado
    put("lanzamiento/tension", T_["corten"] - 0.05, 1.4, 0.22, 0.35, rate=0.8)    # «corten»: el hacha empieza a bajar
    put("cerradura/whoosh_largo", T_["sale"] - 0.1, 1.2, 0.14, 0.4, rate=0.75)   # efecto vértigo: el suelo se hunde
    put("gafas/congelar", tc - 0.06, 1.2, 0.34, 0.4)                              # «todos»: el filo toca la cuerda… y se congela (silencio)
    # 3 «Dos años antes» (rebobinado con el contador) → la fábrica de camas
    put("promo_web/rebobina", T_["dos"] - 0.02, 1.2, 0.26, 0.3)
    put("lanzamiento/cifra", T_["antes"], 0.5, 0.16, 0.15)                        # 1852
    put("quimica/fabrica", T_["fabrica"] - 0.04, 1.6, 0.12, 0.5)                  # la nave: vapor y máquinas
    put("lanzamiento/tap", T_["elisha"] + 0.02, 0.06, 0.14, 0.03)                 # «• ELISHA OTIS»
    mezcla(cruje(1.7, 30, 60, seed=12), T_["subir"] - 0.05, 0.16)                 # la máquina sube colgada: la cuerda cruje
    # 4 «Y si la cuerda se rompía, todo caía.»
    mezcla(deshilacha(0.5, 7, seed=8), T_["cuerda4"] + 0.02, 0.16)                # los cabos se deshilachan
    mezcla(chasquido(9), T_["rompia"] - 0.02, 0.36)                               # y se parte
    put("lanzamiento/cae", T_["todo4"] - 0.12, 0.6, 0.16, 0.2)                    # la plataforma cae por el hueco
    put("robo_banco/rotura", T_["caia"] + 0.08, 1.2, 0.36, 0.3)                   # se estrella: tablas y trozos
    # 5 «Así que inventó un freno: …» (estudio blanco)
    put("economia/humo", T_["invento"] - 0.55, 1.0, 0.12, 0.4)                    # el polvo se despeja
    put("gafas/cierre", T_["invento"] - 0.05, 0.8, 0.14, 0.2)                     # las piezas se montan solas
    mezcla(cruje(0.9, 40, 70, seed=21), T_["tira"] - 0.04, 0.14)                  # la cuerda tira
    put("cerradura/flex", T_["curva"] - 0.06, 0.9, 0.12, 0.3, rate=0.8)          # el muelle se curva (acero que se dobla)
    put("cerradura/resbalon", T_["esconde"] + 0.1, 0.6, 0.18, 0.15)               # las garras se esconden
    # 6 «Si la cuerda se rompe, el muelle se estira de golpe… y las garras se clavan en los dientes de las guías.»
    mezcla(chasquido(31), T_["rompe"] - 0.02, 0.30)
    put("cerradura/muelles", T_["golpe"] - 0.12, 0.6, 0.26, 0.15, rate=0.8)       # el muelle se endereza de golpe
    put("cerradura/clunk", T_["clavan"] + 0.06, 0.6, 0.32, 0.2)                   # la garra entra en el diente
    put("gafas/aire", T_["guias6"] + 0.25, 0.8, 0.10, 0.4)                        # la cámara se mete en lo oscuro
    # 7 «1854. Ahora sí: cortan la cuerda… la plataforma cae unos centímetros… y se para.» (vuelve el palacio, sin congelar)
    pa, pb = plano("desenlace")
    mezcla(fade(rumor(T_["cortan"] - pa + 0.2, seed=41), 0.25, 0.25), pa + 0.1, 0.10)     # la multitud, en vilo
    put("lanzamiento/cifra", T_["anio"] + 0.05, 0.5, 0.14, 0.15)                  # «NUEVA YORK · 1854»
    mezcla(cruje(T_["cortan"] - T_["ahora"] + 0.1, 20, 45, seed=42), T_["ahora"] - 0.1, 0.12)   # la cuerda tensa
    put("lanzamiento/mazo", T_["cortan"] + 0.04, 0.8, 0.34, 0.3)                  # el hacha corta
    mezcla(chasquido(43), T_["cuerda7"] - 0.02, 0.26)                              # la cuerda se separa y sale disparada hacia arriba
    mezcla(lentitud(T_["para"] - T_["plataforma"] + 0.3), T_["plataforma"] - 0.1, 0.12)   # cámara lenta: la plataforma baja
    put("cerradura/muelles", T_["cae"] + 0.1, 0.6, 0.2, 0.15, rate=0.7)           # el muelle se endereza, las garras saltan
    put("cerradura/clunk", T_["para"] - 0.02, 0.6, 0.42, 0.25, rate=0.85)         # «y se para»: golpe seco
    # 8 «Todo a salvo, caballeros. Todo a salvo» (después de un instante de silencio: la gente estalla)
    mezcla(aplausos(T_["hoy"] - T_["caballeros"] - 0.2, 150, seed=11), T_["caballeros"] - 0.1, 0.20)
    put("cerradura/zambullida", T_["hoy"] - 0.55, 0.8, 0.16, 0.25)               # la cámara baja por la guía a lo oscuro
    # 9 «Hoy tu ascensor cuelga de varios cables, y cada uno podría sostenerlo él solo.» (el hueco de hoy)
    put("ade/ascensor", T_["hoy"] + 0.05, 1.6, 0.08, 0.6, start=0.2)              # zumbido del hueco
    put("lanzamiento/cifra", T_["cables"], 0.5, 0.16, 0.15)                       # «× 6»
    put("gafas/aire", T_["cada"] + 0.1, 0.9, 0.12, 0.4)                           # cinco cables se desvanecen
    # 10 «Y si se rompieran todos… lleva la idea de Otis: unas cuñas que muerden las guías. Se llama paracaídas.»
    put("cerradura/acero", T_["rompieran"] - 0.02, 0.7, 0.34, 0.25)               # los seis cables se parten
    put("lanzamiento/cae", T_["todos10"] - 0.1, 0.8, 0.18, 0.3)                   # la cabina cae
    put("magisterio/peonza", T_["idea"] - 0.15, T_["otis10"] - T_["idea"] + 0.3, 0.14, 0.1, rate=1.5)   # el limitador gira cada vez más
    put("cerradura/bloqueo", T_["otis10"] + 0.1, 0.8, 0.22, 0.2)                  # …y se bloquea
    put("cerradura/rasca", T_["cunas"] + 0.1, 0.7, 0.20, 0.2)                     # las cuñas suben y aprietan la guía
    put("promo_web/frenazo", T_["guias10"] - 0.02, 0.6, 0.32, 0.2)                # la cabina se para
    put("gafas/impacto", T_["paracaidas"] - 0.02, 0.8, 0.22, 0.3)                 # «• PARACAÍDAS»
    # 11 «Mándaselo a quien sube andando por miedo al ascensor.» → la cabina sube a lo oscuro → el palacio (bucle)
    put("ade/ascensor", T_["mandaselo"] + 0.05, 1.5, 0.10, 0.5, start=0.2)
    # (el plano final, el palacio otra vez, ya suena arriba con la misma tira que el gancho)
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


def main(dst=os.path.join(ROOT, "out", "ascensor.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]})")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", AUDIO, "-i", sfxp, "-filter_complex",
           "[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.6dB,alimiter=limit=0.89:level=false[a]",
           "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", os.environ.get("PRESET", "medium"), "-crf", "20", "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart", dst]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(int(os.environ.get("PROCS", 4)), initializer=init) as pool:
        for buf in pool.imap(compose, range(N), chunksize=8):
            ff.stdin.write(buf)
    ff.stdin.close()
    ff.wait()
    print("vídeo →", dst)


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
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
