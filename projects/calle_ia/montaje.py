"""«La IA en la calle» (Granada): el MONTAJE completo de las entrevistas, ≈ 78 s en vertical 1080 × 1920 a 60 fps.

Javi (15-12-2026): «quiero que dure entorno a 1 minuto 1,30… realmente perfecto, con efectos de vídeo, mostrando cosas por pantalla,
buena edición que solo salga lo más importante y las frases clave de la gente, y con ímpetu y marcándolo, cuando sea algo importante que
en el vídeo se note; empezar con fondo gris diciendo la frase más importante del vídeo».

Orden (ver PIEZAS):
  1. corto en GRIS: el cocinero, «Lo que hacen las manos no lo hace la IA» (la frase del vídeo), en letras grandes;
  2. la presentación de Javi en color (out/presentacion.mp4, de compose_presentacion.py: GRANADA e IA detrás de él y las miniaturas);
  3. pregunta 1, EDUCACIÓN: dos chicos que dicen que la mejora → el señor de la chaqueta de punto, «es un atraso»;
  4. pregunta 2, TRABAJO: «es una pregunta alucinante» → «va a afectar totalmente» (Excel, PDF) → «depende del uso» →
     «muchísimos trabajos… van a ser sustituidos» → el cocinero: informática sí, la cocina no: «lo que hacen las manos…» (otra vez en gris);
  5. pregunta 3, UN CONSEJO para la gente mayor: «que se lancen», «una biblioteca interactiva en la palma de la mano»;
  6. cierre: todas las caras y «¿Y TÚ QUÉ OPINAS?».
Cómo se edita:
  · cortes en los silencios: el micro inalámbrico deja silencio digital (−80 dB) entre frases, así que cada corte se ajusta solo al
    principio y al final de la voz (ajusta_inicio / ajusta_fin) con 30 ms antes y 60 ms después; los tramos duran fotogramas enteros;
  · encuadre por persona: su cabeza en un fotograma de referencia (GENTE, en unidades de un fotograma de 720 × 1280) y el movimiento de
    la cámara (Lucas-Kanade + semejanza con RANSAC, out/mov_*.npy) para seguirla; cortes dentro de la misma persona con el encuadre
    alternado (1,0 / 1,12) para que el salto no se note; entre personas un barrido con desenfoque de movimiento y «whoosh»;
  · «marcar» lo importante: golpe de zoom con temblor y golpe grave, sellos (MEJORA / ATRASO), palabra enorme (TOTALMENTE), emojis de
    Noto en color con borde blanco, oficios que se vuelven robots en «sustituidos», etiqueta «Trabaja en cocina»;
  · subtítulos palabra a palabra en Impact 96 (contorno 8) en y = 1430, como la presentación; palabras clave en amarillo, verde o rojo;
    la tarjeta de cada pregunta muestra la pregunta palabra a palabra (y entonces no hay subtítulo: el texto ya está en pantalla);
  · voz: cada pieza igualada (las preguntas llegan más fuertes), filtro de graves, compresión suave, −15 LUFS con loudnorm lineal en
    dos pasadas y limitador (level=0); efectos de la biblioteca del canal en assets/sfx, uno por suceso, sin música.
Las grabaciones NO se suben al repo (raw/ en .gitignore). Si Javi manda los originales (1080 × 1920), basta con dejarlos en raw/ con el
mismo nombre: el encuadre va en unidades de 720 de ancho y los tiempos no cambian.

    python3 montaje.py --cortes            (lista de cortes → out/cortes.txt y audio → out/montaje_audio.wav)
    python3 montaje.py --test t1 t2 …      (fotogramas sueltos del montaje → out/mtest/)
    python3 montaje.py                     (vídeo completo, en 4 procesos → out/calle_ia.mp4)
"""
import difflib
import glob
import json
import os
import re
import subprocess
import sys
from functools import lru_cache

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.fin_draw import blend, clamp, eback, eio, eo, font, hex_bgr, paste, rotated  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402

FPS, W, H, SR = 60, 1080, 1920, 48000
OUT = os.path.join(ROOT, "out")
SFXD = os.path.join(ROOT, "assets", "sfx")
ANTON = os.path.join(ROOT, "..", "..", "engine", "fonts", "Anton-Regular.woff")
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
GO, WH, VERDE, ROJO, TINTA = "#FFD54A", "#F2F4F6", "#3DDC84", "#FF4F4F", "#15181C"
COLOR = {"*": GO, "+": VERDE, "!": ROJO}
SUB_Y = 1430

# ------------------------------------------------------------------------------------------------------------------ personas
# La cabeza de cada persona en un fotograma de referencia (segundo t de su grabación), en unidades de un fotograma de 720 × 1280;
# «cabeza»: su ancho (con el pelo o la gorra); «mira»: hacia dónde mira (−1 izquierda, +1 derecha: se le deja aire por ese lado).
GENTE = {
    "cocinero": dict(clip="IMG_9064", t=16.0, x=215, y=585, cabeza=110, mira=1),
    "javi64": dict(clip="IMG_9064", t=16.0, x=455, y=600, cabeza=95, mira=-1),
    "barba": dict(clip="IMG_9066", t=10.6, x=487, y=552, cabeza=110, mira=-1),
    "barba2": dict(clip="IMG_9067", t=53.0, x=510, y=535, cabeza=110, mira=-1),
    "gris": dict(clip="IMG_9060", t=6.5, x=500, y=553, cabeza=95, mira=-1),
    "gorra": dict(clip="IMG_9060", t=12.6, x=150, y=598, cabeza=95, mira=1),
    "cardigan": dict(clip="IMG_9061", t=15.5, x=100, y=492, cabeza=105, mira=1),
    "chaqueta": dict(clip="IMG_9062", t=23.2, x=337, y=532, cabeza=80, mira=1),
}

# ------------------------------------------------------------------------------------------------------------------ las piezas
# tramos: trozos de la grabación (segundos), pegados uno tras otro (cortes en salto); cada tramo se ajusta solo a la voz salvo «fijo».
# texto: lo que se dice (corregido), «|» separa los trozos de subtítulo; *palabra* amarilla, +palabra+ verde, !palabra! roja.
# efectos: (tipo, palabra donde ocurre, datos…); la palabra puede llevar «#2» (la segunda vez que aparece).
PIEZAS = [
    dict(id="frio", clip="IMG_9064", tramos=[(23.70, 25.55, dict(b=25.62))], quien="cocinero", zoom=[1.10], gris=True, subs=False,
         texto="Lo que hacen las *manos* no lo hace la *IA*.",
         efectos=[("frase", None), ("punch", "ia", 0.10, 0.6)]),
    dict(id="presentacion", video=os.path.join(OUT, "presentacion.mp4"), dur=4.00),
    dict(id="p1", clip="IMG_9061", tramos=[(1.20, 4.10)], plano="ancho", pregunta=(1, "EDUCACIÓN"),
         texto="¿Crees que la IA está mejorando la educación de los jóvenes?"),
    dict(id="gris", clip="IMG_9060", tramos=[(5.44, 8.56)], quien="gris", entrada="barrido",
         texto="Yo creo que | por supuesto | está +mejorando+ | la educación | de los jóvenes.",
         efectos=[("punch", "supuesto", 0.08, 0.45), ("sello", "mejorando", "MEJORA", VERDE)]),
    dict(id="gorra", clip="IMG_9060", tramos=[(14.16, 17.44, dict(a=14.17))], quien="gorra", entrada="barrido",
         texto="Te sirve para | bastantes cosas | y sobre todo | para *facilitarte* | *tareas*.",
         efectos=[("emoji", "tareas", "📚", (790, 560))]),
    dict(id="cardigan", clip="IMG_9061", tramos=[(12.88, 14.30), (15.04, 16.70), (17.44, 22.40),
                                                    (29.27, 31.20, dict(a=29.27, b=31.06))],
         quien="cardigan", entrada="barrido",
         texto="Pero luego, claro, | estamos | recurriendo | a la IA para | *cualquier* *cosa* | que en teoría | hemos sabido | "
               "hacer siempre, | cosas *básicas*. | Es un… | es un !atraso! | al final.",
         efectos=[("punch", "atraso", 0.12, 0.9), ("sello", "atraso", "ATRASO", ROJO)]),
    dict(id="p2", clip="IMG_9064", tramos=[(0.00, 2.55, dict(a=0.0, b=2.56))], plano="ancho", pregunta=(2, "TRABAJO"),
         texto="¿Crees que la inteligencia artificial va a afectar el futuro laboral de los jóvenes?"),
    dict(id="wow", clip="IMG_9066", tramos=[(9.36, 12.56)], quien="barba", entrada="barrido",
         texto="Vale, | es una pregunta | *alucinante*.",
         efectos=[("punch", "alucinante", 0.12, 0.9), ("emoji", "alucinante", "🤯", (800, 470))]),
    dict(id="chaqueta", clip="IMG_9062", tramos=[(22.52, 24.12), (24.84, 26.84, dict(b=27.00)), (28.04, 29.24)], quien="chaqueta", entrada="barrido",
         texto="Sí, | va a afectar | *totalmente*. | Por ejemplo, | de hacer un *Excel*, | un *PDF* | o lo que sea.",
         efectos=[("palabra", "totalmente", "TOTALMENTE", GO), ("punch", "totalmente", 0.10, 0.5),
                  ("emoji", "excel", "📊", (300, 520)), ("emoji", "pdf", "📄", (780, 520))]),
    dict(id="trabajos", clip="IMG_9066", tramos=[(69.45, 73.05), (73.93, 75.05), (78.09, 80.57)], quien="barba",
         entrada="barrido",
         texto="El impacto laboral | es *impresionante*, | es decir, | hay *muchísimos* | *trabajos* | que se están | previendo | "
               "de que van a ser | !sustituidos!.",
         efectos=[("punch", "impresionante", 0.08, 0.5), ("oficios", "muchísimos", "sustituidos")]),
    dict(id="cocinero", clip="IMG_9064", tramos=[(15.04, 18.00), (18.16, 22.48, dict(b=22.76)), (23.70, 25.55, dict(b=25.62))],
         quien="cocinero", zoom=[1.0, 1.12, 1.22], entrada="barrido", gris_desde="lo",
         texto="Sobre todo | a los que trabajen | a nivel *informático*. | En mi caso | yo trabajo | en *cocina*, | entonces | "
               "me puede ayudar | en parte, | pero al final… | Lo que hacen las *manos* no lo hace la *IA*.",
         efectos=[("emoji", "informático", "💻", (790, 520)), ("etiqueta", "cocina", "👨‍🍳", "Trabaja en cocina"),
                  ("frase", "lo"), ("punch", "ia", 0.10, 0.6)]),
    dict(id="p3", clip="IMG_9067", tramos=[(46.67, 50.27, dict(b=50.25))], plano="ancho", pregunta=(3, "UN CONSEJO"),
         texto="Un consejo para aquella gente más mayor que le tiene miedo a la IA…"),
    dict(id="lancen", clip="IMG_9067", tramos=[(52.51, 54.35, dict(b=54.12)), (55.79, 61.90, dict(b=61.72, fin=0.03)),
                                                  (63.07, 65.23, dict(b=65.01))],
         quien="barba2", entrada="barrido",
         texto="Uf, | que se *lancen*. | Una de las cosas | más chulas | que tiene la IA | es que es tener | en la mano, | "
               "en la *palma* | de la mano | una *biblioteca* | *interactiva*.",
         efectos=[("punch", "lancen", 0.10, 0.5), ("emoji", "lancen", "🚀", (800, 480)), ("emoji", "palma", "📱", (300, 520)),
                  ("emoji", "biblioteca", "📚", (780, 500))]),
    dict(id="boton", clip="IMG_9067", tramos=[(87.34, 89.65, dict(b=89.58)), (89.80, 90.90, dict(a=89.96, b=90.80))], quien="barba2", zoom=[1.12, 1.0],
         texto="Abrir, | darle a un botón | y ponerse a hablar | con esa *biblioteca*.",
         efectos=[("emoji", "hablar", "💬", (790, 500))]),
    dict(id="final", dur=2.60),
]


# ------------------------------------------------------------------------------------------------------------------ fuentes
def fuente(clip):
    return glob.glob(os.path.join(ROOT, "raw", clip + ".*"))[0]


@lru_cache(None)
def tam(clip):
    """Tamaño con el que sale decodificada (el iPhone graba en horizontal y marca el giro): (ancho, alto)."""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation",
                        "-of", "json", fuente(clip)], capture_output=True, text=True)
    s = json.loads(r.stdout)["streams"][0]
    rot = next((int(d.get("rotation", 0)) for d in s.get("side_data_list", []) if "rotation" in d), 0)
    return (s["height"], s["width"]) if abs(rot) % 180 == 90 else (s["width"], s["height"])


@lru_cache(None)
def audio(clip):
    """La voz de la grabación entera, mono a 48 kHz (float32)."""
    x = subprocess.run(["ffmpeg", "-v", "error", "-i", fuente(clip), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       capture_output=True).stdout
    return np.frombuffer(x, np.float32).copy()


@lru_cache(None)
def energia(clip):
    """dB por ventanas de 10 ms."""
    x = audio(clip)
    n = SR // 100
    k = len(x) // n
    return 20 * np.log10(np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1)) + 1e-9)


@lru_cache(None)
def perfil(clip):
    """La energía suavizada (30 ms) con el suelo de ruido y el nivel alto de la voz de alrededor (percentiles 10 y 90 en ±1,5 s):
    en la calle el suelo va de −90 dB (el micro corta el ruido entre frases) a −28 dB (9060, con tráfico)."""
    e = np.convolve(energia(clip), np.ones(3) / 3, mode="same")
    n = len(e)
    idx = np.arange(0, n, 10)
    fl = np.array([np.percentile(e[max(0, i - 150):i + 150], 10) for i in idx])
    hi = np.array([np.percentile(e[max(0, i - 150):i + 150], 90) for i in idx])
    suelo = np.interp(np.arange(n), idx, fl)
    alto = np.interp(np.arange(n), idx, hi)
    return e, suelo + 0.55 * (alto - suelo), suelo + 6          # energía, umbral de voz, umbral de hueco


def inicio_real(clip, s):
    """El reconocedor adelanta la primera palabra después de una pausa (hasta 0,5 s): si en «s» no hay voz, la palabra empieza
    en la primera subida de después; si la hay, en la última subida de justo antes (o en «s»)."""
    e, voz, hueco = perfil(clip)
    i = int(round(s * 100))
    if e[i] < hueco[i] or e[i] < voz[i] - 6:
        for f in range(i, min(len(e), i + 70)):
            if e[f] > voz[f]:
                return f / 100
        return s
    for f in range(i, max(1, i - 15), -1):
        if e[f - 1] < hueco[f - 1]:
            return f / 100
    return s


def corte_entrada(clip, s):
    """Dónde entra un tramo que empieza en una palabra que arranca en «s»: 30 ms antes, o en el punto más flojo justo antes si la
    palabra anterior acaba encima."""
    e, voz, hueco = perfil(clip)
    i = int(round(s * 100))
    if (e[max(0, i - 4):i] < voz[max(0, i - 4):i]).all():
        return max(0.0, s - 0.03)
    lo = max(0, i - 10)
    return (lo + int(np.argmin(e[lo:i + 1]))) / 100


def corte_salida(clip, s_ult, s_sig):
    """Dónde sale un tramo cuya última palabra empieza en «s_ult» (la siguiente que oyó el reconocedor, en «s_sig»): 90 ms después
    del primer hueco de voz de al menos 0,12 s (el reconocedor a veces no oye un «eh» o una frase entera: no vale fiarse de «s_sig»);
    si no hay hueco antes de la siguiente palabra, en el punto más flojo entre las dos."""
    e, voz, hueco = perfil(clip)
    i0, i1 = int(round((s_ult + 0.15) * 100)), int(round(min(s_sig, s_ult + 2.5) * 100))
    run = 0
    for f in range(i0, i1):
        run = run + 1 if e[f] < voz[f] else 0
        if run >= 12:
            o = f - run + 1
            return min(o / 100 + 0.09, s_sig - 0.03)
    lo = max(i0, i1 - 30)
    return (lo + int(np.argmin(e[lo:i1 + 1]))) / 100


# ------------------------------------------------------------------------------------------------------------------ la línea de tiempo
def limpia(texto):
    """Las palabras sin marcas: [(palabra, color o None, empieza trozo de subtítulo)]."""
    out, nuevo = [], True
    for tok in texto.split():
        if tok == "|":
            nuevo = True
            continue
        col = None
        m = re.match(r"^([¿¡]*)([*+!])(.+?)\2([.,…?!:;]*)$", tok)
        if m:
            col = COLOR[m.group(2)]
            tok = m.group(1) + m.group(3) + m.group(4)
        out.append((tok, col, nuevo))
        nuevo = False
    return out


@lru_cache(None)
def asr(clip):
    return json.load(open(os.path.join(OUT, "asr", f"{clip}.json"), encoding="utf-8"))


def alinea(palabras, oidas):
    """Pone a cada palabra del texto el segundo (de salida) de la palabra que oyó el reconocedor; las que no casan, repartidas."""
    a = [norm(p) for p, _, _ in palabras]
    b = [norm(w["w"]) for w in oidas]
    t = [None] * len(a)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            t[blk.a + k] = (oidas[blk.b + k]["s"], oidas[blk.b + k]["e"])
    # sin pareja: entre la anterior y la siguiente
    for i in range(len(t)):
        if t[i] is None:
            j0 = next((j for j in range(i - 1, -1, -1) if t[j] is not None), None)
            j1 = next((j for j in range(i + 1, len(t)) if t[j] is not None), None)
            s0 = t[j0][1] if j0 is not None else (oidas[0]["s"] if oidas else 0)
            s1 = t[j1][0] if j1 is not None else (oidas[-1]["e"] if oidas else s0 + 0.3)
            n = (j1 if j1 is not None else len(t)) - (j0 if j0 is not None else -1)
            k = i - (j0 if j0 is not None else -1)
            s = s0 + (s1 - s0) * k / n
            t[i] = (s, s + max(0.08, (s1 - s0) / n))
    return t


def construye():
    """La línea de tiempo: cada pieza con sus tramos (de la primera a la última palabra que oyó el reconocedor entre «a» y «b»),
    cortados en los huecos de la voz, y en qué segundo de salida cae cada palabra."""
    t, lin = 0.0, []
    for P in PIEZAS:
        P = dict(P)
        P["t0"] = t
        if "clip" in P:
            c, W_ = P["clip"], asr(P["clip"])
            trs, oidas = [], []
            for tr in P["tramos"]:
                a, b = tr[0], tr[1]
                opc = tr[2] if len(tr) > 2 and isinstance(tr[2], dict) else {}
                ks = [k for k, w in enumerate(W_) if a - 0.05 <= w["start"] < b - 0.04]
                k0, k1 = ks[0], ks[-1]
                starts = {k: inicio_real(c, W_[k]["start"]) for k in range(max(0, k0 - 1), min(len(W_), k1 + 2))}
                a2 = opc.get("a", corte_entrada(c, starts[k0]))
                s_sig = starts.get(k1 + 1, starts[k1] + 2.0)
                b2 = opc.get("b", corte_salida(c, starts[k1], s_sig))
                n = int(round((b2 - a2) * FPS))
                trs.append(dict(a=a2, b=a2 + n / FPS, n=n, o=t, k0=k0, k1=k1, fin=opc.get("fin", 0.005)))
                for k in range(k0, k1 + 1):
                    s = starts[k] + 0.03                         # (la palabra se ve justo cuando suena)
                    oidas.append(dict(w=W_[k]["w"], s=t + max(0.0, s - a2), e=t + min(n / FPS, max(W_[k]["end"], s + 0.1) - a2)))
                t += n / FPS
            P["trs"] = trs
            pal = limpia(P["texto"])
            tiempos = alinea(pal, oidas)
            P["palabras"] = [dict(w=p, col=c_, nuevo=nv, s=s, e=e) for (p, c_, nv), (s, e) in zip(pal, tiempos)]
            for w0, w1 in zip(P["palabras"], P["palabras"][1:]):      # siempre en orden (el reconocedor a veces cruza dos)
                w1["s"] = max(w1["s"], w0["s"] + 0.06)
                w1["e"] = max(w1["e"], w1["s"] + 0.08)
        else:
            t += P["dur"]
        P["t1"] = t
        lin.append(P)
    return lin


LIN = construye()
DUR = LIN[-1]["t1"]
NFR = int(round(DUR * FPS))
PIEZA = {P["id"]: P for P in LIN}


def palabra(P, ref):
    """La palabra «ref» (sin tildes ni signos; «#2» = la segunda vez) de la pieza P."""
    ref, k = (ref.split("#") + ["1"])[:2]
    hits = [w for w in P["palabras"] if norm(w["w"]) == norm(ref)]
    return hits[int(k) - 1]


def tramo_de(P, t):
    for k, tr in enumerate(P["trs"]):
        if tr["o"] <= t < tr["o"] + tr["n"] / FPS + 1e-9:
            return k, tr
    return len(P["trs"]) - 1, P["trs"][-1]


# ------------------------------------------------------------------------------------------------------------------ audio
def pico(f):
    """Segundo en que el efecto suena más fuerte (para que caiga justo en el suceso)."""
    x = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(SFXD, f), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       capture_output=True).stdout
    x = np.frombuffer(x, np.float32)
    n = SR // 100
    k = len(x) // n
    return float(np.argmax((x[:k * n].reshape(k, n) ** 2).mean(1))) / 100


def sfx_lista():
    """(archivo, segundo de salida del pico, ganancia) de cada suceso."""
    L = []
    for P in LIN:
        if P["id"] == "presentacion":
            L.append(("whoosh_largo.mp3", P["t0"] - 0.06, 0.55))                 # del gris al color (acaba antes del «Hoy»)
        if P.get("entrada") == "barrido":
            L.append(("whoosh.mp3", P["t0"], 0.30))
        if P.get("pregunta"):
            L.append(("pregunta.mp3", P["t0"] + 0.12, 0.40))
        if P["id"] == "final":
            L.append(("titulo.mp3", P["t0"] + 0.30, 0.45))
        for ef in P.get("efectos", []):
            tipo = ef[0]
            if tipo == "punch":
                w = palabra(P, ef[1])
                L.append(("impacto.mp3", w["s"], 0.55 if P.get("gris") or P["id"] == "cocinero" else 0.40))
            elif tipo == "sello":
                L.append(("sello.mp3", palabra(P, ef[1])["s"] + 0.10, 1.6))
            elif tipo == "emoji":
                L.append(("pop.mp3", palabra(P, ef[1])["s"] + 0.05, 0.9))
            elif tipo == "etiqueta":
                L.append(("tarjeta.mp3", palabra(P, ef[1])["s"], 1.4))
            elif tipo == "oficios":
                L.append(("pop.mp3", palabra(P, ef[1])["s"] + 0.05, 0.8))
                L.append(("glitch.mp3", palabra(P, ef[2])["s"] + 0.15, 0.30))
    return L


def voz_pieza(P):
    """Las muestras de voz de la pieza tal como van en la salida (con 5 ms de rampa en cada corte para que no chasquee)."""
    x = audio(P["clip"])
    partes = []
    for tr in P["trs"]:
        i0 = int(round(tr["a"] * SR))
        n = tr["n"] * SR // FPS
        y = np.zeros(n, np.float32)
        seg = x[i0:i0 + n]
        y[:len(seg)] = seg
        r, r2 = int(0.005 * SR), int(tr["fin"] * SR)
        y[:r] *= np.linspace(0, 1, r, dtype=np.float32)
        y[-r2:] *= np.linspace(1, 0, r2, dtype=np.float32)
        partes.append(y)
    return np.concatenate(partes)


def nivel(y):
    """Nivel de la voz (dB RMS de las ventanas con voz)."""
    n = SR // 100
    k = len(y) // n
    d = 20 * np.log10(np.sqrt((y[:k * n].reshape(k, n) ** 2).mean(1)) + 1e-9)
    v = d[d > -45]
    return 10 * np.log10(np.mean(10 ** (v / 10))) if len(v) else -30.0


VOZ_FX = "highpass=f=80,acompressor=threshold=-24dB:ratio=2.5:attack=5:release=90:makeup=2"


def ffaudio(args, data=None):
    return subprocess.run(["ffmpeg", "-v", "error", "-y", *args], input=data, capture_output=True)


def loud(path, af=""):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", (af + "," if af else "") +
                        "loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    return json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr).group(0))


def mezcla():
    """La pista de sonido entera → out/montaje_audio.wav (estéreo 48 kHz, −15 LUFS)."""
    n = int(round(DUR * SR))
    voz = np.zeros(n, np.float32)
    for P in LIN:
        if "clip" not in P:
            continue
        y = voz_pieza(P)
        g = 10 ** ((-20.0 - nivel(y)) / 20)                    # todas las piezas al mismo nivel (−20 dB RMS de voz)
        i0 = int(round(P["t0"] * SR))
        voz[i0:i0 + len(y)] += y * min(g, 6.0)
    tmp = os.path.join(OUT, "tmp_voz.wav")
    ffaudio(["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_f32le", tmp], voz.tobytes())
    m = loud(tmp, VOZ_FX)
    gain = -15.0 - float(m["input_i"])                           # la voz procesada a −15 LUFS (lineal)
    r = ffaudio(["-i", tmp, "-af", f"{VOZ_FX},volume={gain:.2f}dB", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"])
    mix = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
    mix = np.pad(mix, ((0, max(0, n - len(mix))), (0, 0)))[:n]
    # la presentación ya viene mezclada (voz a −15 LUFS con su «whoosh» y su golpe)
    P = PIEZA["presentacion"]
    if os.path.exists(P["video"]):
        r = ffaudio(["-i", P["video"], "-vn", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"])
        pa = np.frombuffer(r.stdout, np.float32).reshape(-1, 2)
        i0 = int(round(P["t0"] * SR))
        k = min(len(pa), int(round(P["dur"] * SR)))
        mix[i0:i0 + k] += pa[:k]
    else:
        print("OJO: falta out/presentacion.mp4 (compose_presentacion.py): el audio va sin la presentación")
    for f, tp, g in sfx_lista():
        r = ffaudio(["-i", os.path.join(SFXD, f), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"])
        s = np.frombuffer(r.stdout, np.float32).reshape(-1, 2) * g
        i0 = int(round((tp - pico(f)) * SR))
        if i0 < 0:
            s, i0 = s[-i0:], 0
        k = min(len(s), n - i0)
        if k > 0:
            mix[i0:i0 + k] += s[:k]
    tmp2 = os.path.join(OUT, "tmp_mix.wav")
    ffaudio(["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", tmp2], mix.tobytes())
    m = loud(tmp2)
    ln = (f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    dst = os.path.join(OUT, "montaje_audio.wav")
    ffaudio(["-i", tmp2, "-af", f"{ln},alimiter=limit=0.84:level=0:attack=2:release=60,aresample={SR}", "-c:a", "pcm_s16le", dst])
    os.remove(tmp)
    os.remove(tmp2)
    return dst


def cortes():
    os.makedirs(OUT, exist_ok=True)
    L = []
    for P in LIN:
        L.append(f"{P['t0']:6.2f}–{P['t1']:6.2f}  {P['id']}")
        for tr in P.get("trs", []):
            ws = " ".join(w["w"] for w in asr(P["clip"])[tr["k0"]:tr["k1"] + 1])
            L.append(f"        {P['clip']} {tr['a']:6.2f}–{tr['b']:6.2f} ({tr['n']} fot., salida {tr['o']:6.2f})  «{ws}»")
        if "palabras" in P:
            L.append("        " + " ".join(f"{w['w']}@{w['s']:.2f}" for w in P["palabras"]))
    L.append(f"total {DUR:.2f} s ({NFR} fotogramas)")
    open(os.path.join(OUT, "cortes.txt"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("\n".join(L))


def verifica():
    """Vuelve a pasar el reconocedor por cada tramo YA CORTADO: si se come una palabra o mete una de más, se ve aquí."""
    import sherpa_onnx
    M = os.environ.get("PARAKEET", "/tmp/claude-0/s/680080819533/scratchpad/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8")
    rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{M}/encoder.int8.onnx", decoder=f"{M}/decoder.int8.onnx",
                                                        joiner=f"{M}/joiner.int8.onnx", tokens=f"{M}/tokens.txt",
                                                        model_type="nemo_transducer", num_threads=4)
    for P in LIN:
        for tr in P.get("trs", []):
            x = audio(P["clip"])[int(round(tr["a"] * SR)):int(round(tr["b"] * SR))]
            x16 = cv2.resize(x[None, :], (int(len(x) / 3), 1), interpolation=cv2.INTER_AREA)[0]
            st = rec.create_stream()
            st.accept_waveform(16000, np.concatenate([np.zeros(4000, np.float32), x16, np.zeros(4000, np.float32)]))
            rec.decode_stream(st)
            quiere = " ".join(w["w"] for w in asr(P["clip"])[tr["k0"]:tr["k1"] + 1])
            print(f"{P['id']:9s} {tr['a']:6.2f}–{tr['b']:6.2f}  oye: «{st.result.text.strip()}»\n{'':26s}debe: «{quiere}»")


if __name__ == "__main__" and "--verifica" in sys.argv:
    verifica()

if __name__ == "__main__" and "--cortes" in sys.argv:
    cortes()
    print("audio →", mezcla())
